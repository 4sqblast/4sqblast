import { Types } from "mongoose";

import Student from "../models/student.model";
import Topic from "../models/attendance/topic.model";
import ClassEvaluation from "../models/assessment/class.evaluation.model";
import StudentProgress from "../models/attendance/student.progress.model";
import Class from "../models/attendance/class.model";
import Teacher from "../models/attendance/teacher.model";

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
  | {
      type: "completed";
      message: string;
    }
  | {
      type: "error";
      message: string;
    };

export const getNextClass = async (
  phone: string,
): Promise<ProgressResponse> => {
  // 1. Find student using phone number
  const student = await Student.findOne({ phone }).select("_id");

  if (!student) {
    return {
      type: "error",
      message: "Student not found",
    };
  }

  // 2. Get all completed progress records
  const studentProgress = await StudentProgress.find({
    student: student._id,
    completed: true,
  })
    .populate<{ item: { position: number } | null }>("item", "position")
    .lean();

  // 3. Get all topics and class evaluations
  const populateClass = {
    path: "class",
    select: "title teachers",
    populate: {
      path: "teachers",
      select: "name image",
    },
  };

  const [topics, evaluations] = await Promise.all([
    Topic.find()
      .select("_id title position class")
      .populate<{
        class: ClassInfo | null;
      }>(populateClass)
      .lean(),

    ClassEvaluation.find()
      .select("_id title position class")
      .populate<{
        class: ClassInfo | null;
      }>(populateClass)
      .lean(),
  ]);

  // 4. Combine topics and evaluations into one ordered list
  const curriculum: ProgressItem[] = [
    ...topics
      .filter((topic) => topic.class !== null)
      .map((topic) => ({
        type: "topic" as const,
        id: topic._id.toString(),
        name: topic.title,
        position: topic.position,
        class: topic.class as ClassInfo,
      })),

    ...evaluations
      .filter((evaluation) => evaluation.class !== null)
      .map((evaluation) => ({
        type: "test" as const,
        id: evaluation._id.toString(),
        name: evaluation.title,
        position: evaluation.position,
        class: evaluation.class as ClassInfo,
      })),
  ].sort((a, b) => a.position - b.position);

  // 5. Check if curriculum exists
  if (!curriculum.length) {
    return {
      type: "completed",
      message: "No curriculum available",
    };
  }

  // 6. If student has no progress, return first item
  if (!studentProgress.length) {
    return curriculum[0]!;
  }

  // 7. Find the highest position in student's progress
  const highestPosition = studentProgress.reduce((highest, progress) => {
    const item = progress.item;

    if (!item) return highest;

    return Math.max(highest, item.position);
  }, 0);

  // 8. Find the next available item
  const nextItem = curriculum.find((item) => item.position > highestPosition);

  // 9. Return next item or completion
  if (!nextItem) {
    return {
      type: "completed",
      message: "You have completed the curriculum",
    };
  }

  return nextItem;
};

interface CreateStudentProgressData {
  studentPhoneNumber: string;
  itemId: string;
  completed: boolean;
}

export const createStudentProgress = async (
  data: CreateStudentProgressData,
) => {
  // 1. Find student
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");

  if (!student) {
    throw new Error("Student not found");
  }

  // 2. Check whether item is a Topic
  let itemType: "Topic" | "ClassEvaluation" | null = null;

  const topic = await Topic.findById(data.itemId).select("_id");

  if (topic) {
    itemType = "Topic";
  } else {
    // 3. Check whether item is a ClassEvaluation
    const evaluation = await ClassEvaluation.findById(data.itemId).select(
      "_id",
    );

    if (evaluation) {
      itemType = "ClassEvaluation";
    }
  }

  if (!itemType) {
    throw new Error("Topic or evaluation not found");
  }

  const update = data.completed
    ? {
        $set: {
          completed: true,
          completedAt: new Date(),
        },
      }
    : {
        $set: {
          completed: false,
        },
        $unset: {
          completedAt: 1,
        },
      };
  // 4. Create progress
  const progress = await StudentProgress.findOneAndUpdate(
    {
      student: student._id,
      item: data.itemId,
      itemType,
    },
    update,
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return progress;
};

export const getStudentFullRecord = async (studentPhoneNumber: string) => {
  // 1. Find student
  const existingStudent = await Student.findOne({
    phone: studentPhoneNumber,
  }).lean();

  if (!existingStudent) {
    throw new Error("A student with this phone number doesn't exist");
  }

  // 2. Fetch all topics, evaluations and student progress
  const populateClass = {
    path: "class",
    select: "title teachers",
    populate: {
      path: "teachers",
      select: "name image",
    },
  };

  const [topics, evaluations, progress] = await Promise.all([
    Topic.find()
      .select("_id title position class")
      .populate(populateClass)
      .lean(),

    ClassEvaluation.find()
      .select("_id title position class")
      .populate(populateClass)
      .lean(),

    StudentProgress.find({
      student: existingStudent._id,
    })
      .select("_id item itemType completed completedAt")
      .lean(),
  ]);

  // 3. Map student progress for easy lookup
  const progressMap = new Map(
    progress.map((record) => [
      `${record.itemType}:${record.item.toString()}`,
      record,
    ]),
  );

  // 4. Combine topics and evaluations
  const curriculum = [
    ...topics
      .filter((topic) => topic.class)
      .map((topic) => {
        const studentProgress = progressMap.get(
          `Topic:${topic._id.toString()}`,
        );

        return {
          type: "topic" as const,
          _id: topic._id,
          name: topic.title,
          position: topic.position,
          class: topic.class,
          completed: studentProgress?.completed ?? false,
          studentProgress: studentProgress
            ? {
                _id: studentProgress._id,
                completed: studentProgress.completed,
                completedAt: studentProgress.completedAt,
              }
            : null,
        };
      }),

    ...evaluations
      .filter((evaluation) => evaluation.class)
      .map((evaluation) => {
        const studentProgress = progressMap.get(
          `ClassEvaluation:${evaluation._id.toString()}`,
        );

        return {
          type: "test" as const,
          _id: evaluation._id,
          name: evaluation.title,
          position: evaluation.position,
          class: evaluation.class,
          completed: studentProgress?.completed ?? false,
          studentProgress: studentProgress
            ? {
                _id: studentProgress._id,
                completed: studentProgress.completed,
                completedAt: studentProgress.completedAt,
              }
            : null,
        };
      }),
  ].sort((a, b) => a.position - b.position);

  // 5. Return complete student record
  return {
    student: existingStudent,
    curriculum,
  };
};

interface UpdateStudentProgressData {
  studentPhoneNumber: string;
  progress: {
    progressId: string;
    completed: boolean;
  }[];
}

export const updateStudentProgress = async (
  data: UpdateStudentProgressData,
) => {
  const student = await Student.findOne({
    phone: data.studentPhoneNumber,
  }).select("_id");

  if (!student) {
    throw new Error("Student not found");
  }

  const updates = data.progress.map(({ progressId, completed }) => ({
    updateOne: {
      filter: {
        _id: progressId,
        student: student._id,
        itemType: "Topic" as const,
      },
      update: completed
        ? {
            $set: {
              completed: true,
              completedAt: new Date(),
            },
          }
        : {
            $set: { completed: false },
            $unset: { completedAt: 1 },
          },
    },
  }));

  const result = await StudentProgress.bulkWrite(updates);

  return {
    message: "Student progress updated successfully",
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
  };
};
