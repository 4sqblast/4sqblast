import { Types } from "mongoose";
import Student from "../models/student.model";
import Topic from "../models/attendance/topic.model";
import ClassEvaluation from "../models/assessment/class.evaluation.model";
import StudentProgress from "../models/attendance/student.progress.model";
import Teacher from "../models/attendance/teacher.model";
import AttendanceLock from "../models/attendance/attendance.lock.model";
import ClassAttendance from "../models/attendance/class.attendance.model";
import AttendanceRequest from "../models/attendance/attendance.request.model";
import EvaluationRetakeRequest from "../models/attendance/evaluation.retake.request.model";
import {
  CreateStudentProgressData,
  UpdateStudentProgressData,
} from "../validators/student.progress.validator";

interface TeacherInfo {
  _id: Types.ObjectId;
  name: string;
  image?: string;
}
interface ClassInfo {
  _id: Types.ObjectId;
  title: string;
  teachers: TeacherInfo[];
}
interface ProgressItem {
  type: "topic" | "test";
  id: string;
  name: string;
  position: number;
  class: ClassInfo;
}
type ProgressResponse =
  | ProgressItem
  | { type: "completed"; message: string }
  | { type: "error"; message: string };

const classPopulate = {
  path: "class",
  select: "title teachers",
  populate: { path: "teachers", select: "name image" },
};

export const getNextClass = async (
  phone: string,
): Promise<ProgressResponse> => {
  const student = await Student.findOne({ phone }).select("_id");
  if (!student) return { type: "error", message: "Student not found" };

  const completedProgress = await StudentProgress.find({
    student: student._id,
    completed: true,
  })
    .populate<{ item: { position: number } | null }>("item", "position")
    .lean();

  const [topics, evaluations] = await Promise.all([
    Topic.find()
      .select("_id title position class")
      .populate(classPopulate)
      .lean(),
    ClassEvaluation.find()
      .select("_id title position class")
      .populate(classPopulate)
      .lean(),
  ]);

  const curriculum: ProgressItem[] = [
    ...topics
      .filter((item) => item.class)
      .map((item) => ({
        type: "topic" as const,
        id: item._id.toString(),
        name: item.title,
        position: item.position,
        class: item.class as unknown as ClassInfo,
      })),
    ...evaluations
      .filter((item) => item.class)
      .map((item) => ({
        type: "test" as const,
        id: item._id.toString(),
        name: item.title,
        position: item.position,
        class: item.class as unknown as ClassInfo,
      })),
  ].sort((a, b) => a.position - b.position);

  if (!curriculum.length) {
    return { type: "completed", message: "No curriculum available" };
  }
  if (!completedProgress.length) return curriculum[0]!;

  const highestPosition = completedProgress.reduce((highest, record) => {
    return record.item ? Math.max(highest, record.item.position) : highest;
  }, 0);

  const next = curriculum.find((item) => item.position > highestPosition);
  return (
    next ?? {
      type: "completed",
      message: "You have completed the curriculum",
    }
  );
};

const startOfDay = (d: Date = new Date()) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
};

const waveFor = (d: Date = new Date()): "first" | "second" => {
  // First service = before noon, second service = noon or later.
  return d.getHours() < 12 ? "first" : "second";
};

export const createStudentProgress = async (
  data: CreateStudentProgressData,
) => {
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");
  if (!student) throw new Error("Student not found");

  // This endpoint records topic attendance only. Evaluations are completed
  // exclusively by the scoring endpoint.
  const topic = await Topic.findById(data.itemId).select("_id class");
  if (!topic) {
    const evaluationExists = await ClassEvaluation.exists({ _id: data.itemId });
    if (evaluationExists) {
      throw new Error(
        "Evaluations must be completed through the scoring endpoint",
      );
    }
    throw new Error("Topic not found");
  }

  const topicWithClass = await Topic.findById(data.itemId)
    .populate<{ class: { _id: Types.ObjectId; title: string } | null }>(
      "class",
      "_id title",
    )
    .select("class");
  const classId = topicWithClass?.class?._id;
  if (!classId) {
    throw new Error("Topic is not assigned to a class");
  }

  const today = startOfDay();
  const wave = waveFor();

  // Attendance lock: when locked, no new attendance may be recorded unless the
  // student already has an approved request for this class/date/wave.
  const lock = await AttendanceLock.findOne().lean();
  const isLocked = lock?.isLocked === true;

  let approvedRequest: any = null;
  if (isLocked) {
    approvedRequest = await AttendanceRequest.findOne({
      student: student._id,
      class: classId,
      date: today,
      wave,
      status: "approved",
    }).lean();
    if (!approvedRequest) {
      throw new Error(
        "Attendance is currently locked. Please contact an admin to unlock it.",
      );
    }
  }

  // One class per Sunday per wave: if the student already attended a class
  // today in this wave, this is an extra attempt that needs admin approval.
  const alreadyAttended = await StudentProgress.exists({
    student: student._id,
    itemType: "Topic",
    completed: true,
    completedAt: {
      $gte: today,
      $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
    },
  });

  let teacherObjectId: Types.ObjectId | undefined;

  if (data.completed) {
    if (!data.teacherId || !Types.ObjectId.isValid(data.teacherId)) {
      throw new Error("A valid teacher is required to record topic attendance");
    }

    const teacher = await Teacher.findById(data.teacherId).select("_id");

    // Any existing teacher may be selected. This allows a student to record
    // attendance with a teacher outside their own class in rare cases.
    if (!teacher) {
      throw new Error("Selected teacher not found");
    }
    teacherObjectId = teacher._id;
  }

  // If this is an extra attempt (already attended today this wave) and there is
  // no approved request, create a pending request and refuse to record.
  if (data.completed && alreadyAttended && !approvedRequest) {
    const existingRequest = await AttendanceRequest.findOne({
      student: student._id,
      class: classId,
      date: today,
      wave,
    });

    if (!existingRequest) {
      await AttendanceRequest.create({
        student: student._id,
        class: classId,
        date: today,
        wave,
        status: "pending",
      });
    }

    throw new Error(
      "You have already attended a class today. An admin approval request has been created for this additional class.",
    );
  }

  const update = data.completed
    ? {
        $set: {
          completed: true,
          completedAt: new Date(),
          teacher: teacherObjectId,
        },
      }
    : {
        $set: { completed: false },
        $unset: { completedAt: 1, teacher: 1 },
      };

  const progress = await StudentProgress.findOneAndUpdate(
    {
      student: student._id,
      item: data.itemId,
      itemType: "Topic",
    },
    update,
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  ).populate("teacher", "name image");

  // Record aggregate class attendance for stats (only on fresh completion).
  if (data.completed && !alreadyAttended && !approvedRequest) {
    await ClassAttendance.findOneAndUpdate(
      { class: classId, date: today, wave },
      {
        $setOnInsert: { class: classId, date: today, wave },
        $inc: { studentCount: 1 },
        $addToSet: { students: student._id },
        $set: { teacher: teacherObjectId },
      },
      { upsert: true, new: true },
    );
  }

  return progress;
};

export const getStudentFullRecord = async (studentPhoneNumber: string) => {
  const student = await Student.findOne({ phone: studentPhoneNumber }).lean();
  if (!student)
    throw new Error("A student with this phone number doesn't exist");

  const [topics, evaluations, progress] = await Promise.all([
    Topic.find()
      .select("_id title position class")
      .populate(classPopulate)
      .lean(),
    ClassEvaluation.find()
      .select("_id title position class")
      .populate(classPopulate)
      .lean(),
    StudentProgress.find({ student: student._id })
      .select(
        "_id item itemType teacher completed completedAt evaluationPassed evaluationScore questionResults",
      )
      .populate("teacher", "name image")
      .lean(),
  ]);

  const progressMap = new Map(
    progress.map((record) => [
      `${record.itemType}:${record.item.toString()}`,
      record,
    ]),
  );

  const curriculum = [
    ...topics
      .filter((item) => item.class)
      .map((item) => {
        const record = progressMap.get(`Topic:${item._id.toString()}`);
        return {
          type: "topic" as const,
          _id: item._id,
          name: item.title,
          position: item.position,
          class: item.class,
          completed: record?.completed ?? false,
          studentProgress: record
            ? {
                _id: record._id,
                completed: record.completed,
                completedAt: record.completedAt,
                teacher: record.teacher ?? null,
              }
            : null,
        };
      }),
    ...evaluations
      .filter((item) => item.class)
      .map((item) => {
        const record = progressMap.get(
          `ClassEvaluation:${item._id.toString()}`,
        );
        return {
          type: "test" as const,
          _id: item._id,
          name: item.title,
          position: item.position,
          class: item.class,
          completed: record?.completed ?? false,
          studentProgress: record
            ? {
                _id: record._id,
                completed: record.completed,
                completedAt: record.completedAt,
                evaluationPassed: record.evaluationPassed,
                evaluationScore: record.evaluationScore,
                questionResults: record.questionResults ?? null,
              }
            : null,
        };
      }),
  ].sort((a, b) => a.position - b.position);

  return { student, curriculum };
};

export const updateStudentProgress = async (
  data: UpdateStudentProgressData,
) => {
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");
  if (!student) throw new Error("Student not found");

  // Student corrections are restricted to existing Topic attendance.
  const updates = data.progress.map(({ progressId, completed }) => ({
    updateOne: {
      filter: {
        _id: progressId,
        student: student._id,
        itemType: "Topic" as const,
      },
      update: completed
        ? { $set: { completed: true, completedAt: new Date() } }
        : { $set: { completed: false }, $unset: { completedAt: 1 } },
    },
  }));

  const result = await StudentProgress.bulkWrite(updates);
  return {
    message: "Student progress updated successfully",
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
  };
};

export const requestEvaluationRetake = async (
  studentPhoneNumber: string,
  evaluationId: string,
) => {
  const student = await Student.findOne({
    phone: studentPhoneNumber,
  }).select("_id");
  if (!student) throw new Error("Student not found");

  const evaluation = await ClassEvaluation.findById(evaluationId).select(
    "_id title",
  );
  if (!evaluation) throw new Error("Evaluation not found");

  // Only allow a retake request if the student already has an attempt.
  const existingAttempt = await StudentProgress.findOne({
    student: student._id,
    item: evaluationId,
    itemType: "ClassEvaluation",
  }).lean();

  if (!existingAttempt) {
    throw new Error("You have not attempted this evaluation yet.");
  }

  // Avoid duplicate pending requests.
  const existing = await EvaluationRetakeRequest.findOne({
    student: student._id,
    evaluation: evaluationId,
  });

  if (existing) {
    throw new Error("A retake request for this evaluation already exists.");
  }

  const retakeRequest = await EvaluationRetakeRequest.create({
    student: student._id,
    evaluation: evaluationId,
    date: new Date(),
    status: "pending",
  });

  return retakeRequest;
};
