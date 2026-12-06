import { Types } from "mongoose";
import Student from "../models/student.model";
import Topic from "../models/attendance/topic.model";
import ClassEvaluation from "../models/assessment/class.evaluation.model";
import StudentProgress from "../models/attendance/student.progress.model";
import Teacher from "../models/attendance/teacher.model";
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

export const createStudentProgress = async (
  data: CreateStudentProgressData,
) => {
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");
  if (!student) throw new Error("Student not found");

  // This endpoint records topic attendance only. Evaluations are completed
  // exclusively by the scoreClassEvaluation endpoint.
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

  let teacherObjectId: Types.ObjectId | undefined;

  if (data.completed) {
    if (!data.teacherId || !Types.ObjectId.isValid(data.teacherId)) {
      throw new Error("A valid teacher is required to record topic attendance");
    }

    const topicWithClass = await Topic.findById(data.itemId)
      .populate<{
        class: { teachers: Types.ObjectId[] } | null;
      }>("class", "teachers")
      .select("class");
    const assignedTeacherIds = topicWithClass?.class?.teachers ?? [];

    const teacher = await Teacher.findOne({
      $and: [{ _id: data.teacherId }, { _id: { $in: assignedTeacherIds } }],
    }).select("_id");

    // Verify membership against the topic's class (rather than trusting the client).
    if (!teacher) {
      throw new Error("Selected teacher is not assigned to this topic's class");
    }
    teacherObjectId = teacher._id;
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

  return StudentProgress.findOneAndUpdate(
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
        "_id item itemType teacher completed completedAt evaluationPassed evaluationScore",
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
