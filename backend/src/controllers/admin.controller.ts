import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import Admin from "../models/admin.model";
import AttendanceLock from "../models/attendance/attendance.lock.model";
import ClassAttendance from "../models/attendance/class.attendance.model";
import AttendanceRequest from "../models/attendance/attendance.request.model";
import Student from "../models/student.model";
import StudentProgress from "../models/attendance/student.progress.model";
import ClassEvaluation from "../models/assessment/class.evaluation.model";
import Class from "../models/attendance/class.model";
import Teacher from "../models/attendance/teacher.model";
import Topic from "../models/attendance/topic.model";
import EvaluationRetakeRequest from "../models/attendance/evaluation.retake.request.model";
import ObjectiveQuestion from "../models/assessment/objective.question.model";
import Option from "../models/assessment/option.model";
import TheoryQuestion from "../models/assessment/theory.question.model";
import { loginAdmin as serviceLoginAdmin } from "../services/admin.service";

interface AuthRequest extends Request {
  adminId?: Types.ObjectId;
}

const startOfDay = (d: Date = new Date()) => {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const loginAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { password } = req.body || {};
    if (!password) {
      return res.status(400).json({ message: "Password is required" });
    }

    const { admin, token } = await serviceLoginAdmin(password);

    return res.status(200).json({
      message: "Admin logged in successfully",
      data: { admin, token },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  return res.status(200).json({
    message: "Admin session is valid",
    data: { adminId: req.adminId },
  });
};

export const toggleAttendanceLock = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { isLocked } = req.body || {};

    const lock = await AttendanceLock.findOne();
    if (!lock) {
      await AttendanceLock.create({
        isLocked: isLocked === true,
        updatedBy: req.adminId,
      });
    } else {
      lock.isLocked = isLocked === true;
      lock.updatedBy = req.adminId;
      await lock.save();
    }

    return res.status(200).json({
      message: `Attendance ${isLocked === true ? "locked" : "unlocked"}`,
    });
  } catch (err) {
    next(err);
  }
};

export const getAttendanceStats = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const [classAttendances, students, teachers, classes] = await Promise.all([
      ClassAttendance.find()
        .populate("class", "title")
        .populate("teachers", "name image")
        .sort({ date: -1, wave: 1 })
        .lean(),
      Student.countDocuments(),
      Teacher.countDocuments(),
      Class.find().select("_id title").lean(),
    ]);

    // Group attendance records by date (Sunday), then by teacher within each date.
    const byDateMap = new Map<
      string,
      {
        date: string;
        total: number;
        byTeacher: Map<
          string,
          {
            teacherId: string;
            teacherName: string | null;
            teacherImage: string | undefined;
            studentCount: number;
            classes: Array<{
              classId: string;
              classTitle: string;
              studentCount: number;
            }>;
          }
        >;
      }
    >();

    for (const record of classAttendances) {
      const dateStr = new Date(record.date)
        .toISOString()
        .split("T")[0] as string;
      const classId = (record.class as any)?._id?.toString() || "";
      const classTitle = (record.class as any)?.title || "Unknown";
      const recordTeachers: any[] = record.teachers || [];
      const studentCount = record.studentCount || 0;

      if (!byDateMap.has(dateStr)) {
        byDateMap.set(dateStr, {
          date: dateStr,
          total: 0,
          byTeacher: new Map(),
        });
      }
      const dateEntry = byDateMap.get(dateStr)!;
      dateEntry.total += studentCount;

      // Distribute studentCount across teachers for this record.
      const perTeacher = recordTeachers.length
        ? Math.floor(studentCount / recordTeachers.length)
        : 0;
      const remainder = recordTeachers.length
        ? studentCount % recordTeachers.length
        : 0;

      recordTeachers.forEach((t, idx) => {
        const teacherId = t._id?.toString() || "unassigned";
        const teacherName = t.name || null;
        const teacherImage = t.image;
        let share = perTeacher + (idx < remainder ? 1 : 0);

        if (!dateEntry.byTeacher.has(teacherId)) {
          dateEntry.byTeacher.set(teacherId, {
            teacherId,
            teacherName,
            teacherImage,
            studentCount: 0,
            classes: [],
          });
        }
        const teacherEntry = dateEntry.byTeacher.get(teacherId)!;
        teacherEntry.studentCount += share;

        const classEntry = teacherEntry.classes.find(
          (c) => c.classId === classId,
        );
        if (classEntry) {
          classEntry.studentCount += share;
        } else {
          teacherEntry.classes.push({
            classId,
            classTitle,
            studentCount: share,
          });
        }
      });
    }

    const byDate = Array.from(byDateMap.values()).map((d) => ({
      ...d,
      byTeacher: Array.from(d.byTeacher.values()),
    }));

    const totalStudents = students;
    const totalTeachers = teachers;

    return res.status(200).json({
      message: "Attendance stats retrieved",
      data: {
        totalStudents,
        totalTeachers,
        totalClasses: classes.length,
        byDate,
        records: classAttendances,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const toggleEvaluationLock = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { open } = req.body || {};

    const evaluation = await ClassEvaluation.findById(id);
    if (!evaluation) {
      return res.status(404).json({ message: "Evaluation not found" });
    }

    evaluation.open = open === true;
    await evaluation.save();

    return res.status(200).json({
      message: `Evaluation ${evaluation.open ? "unlocked" : "locked"}`,
      data: { id: evaluation._id, open: evaluation.open },
    });
  } catch (err) {
    next(err);
  }
};

export const getEvaluationWithAnswers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const evaluation = await ClassEvaluation.findById(id)
      .select("title position open class")
      .populate({ path: "class", select: "title" })
      .lean();

    if (!evaluation) {
      return res.status(404).json({ message: "Evaluation not found" });
    }

    const objectiveQuestions = (await (ObjectiveQuestion as any)
      .find({ classEvaluation: id })
      .select("_id question")
      .lean()) as any[];

    const options = (await (Option as any)
      .find({
        objectiveQuestion: { $in: objectiveQuestions.map((q) => q._id) },
      })
      .select("_id text objectiveQuestion isCorrect")
      .lean()) as any[];

    const questionsWithOptions = objectiveQuestions.map((question) => ({
      ...question,
      options: options.filter(
        (option) =>
          option.objectiveQuestion.toString() === question._id.toString(),
      ),
    }));

    const theoryQuestions = (await (TheoryQuestion as any)
      .find({ classEvaluation: id })
      .select("_id question acceptableAnswers")
      .lean()) as any[];

    return res.status(200).json({
      message: "Evaluation with answers retrieved",
      data: {
        evaluation,
        objectiveQuestions: questionsWithOptions,
        theoryQuestions,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getStudentTestSheet = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { studentId: rawStudentId, evaluationId: rawEvaluationId } =
      req.params;

    // itemId may arrive as a populated object or as a plain string ID.
    const studentId = (rawStudentId as any)?._id ?? rawStudentId;
    const evaluationId = (rawEvaluationId as any)?._id ?? rawEvaluationId;

    const student = await Student.findById(studentId).select(
      "firstname surname phone",
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const evaluation = await ClassEvaluation.findById(evaluationId)
      .select("title position open class")
      .populate({ path: "class", select: "title" })
      .lean();

    if (!evaluation) {
      return res.status(404).json({ message: "Evaluation not found" });
    }

    const progress = (await (StudentProgress as any)
      .findOne({
        student: studentId,
        item: evaluationId,
        itemType: "ClassEvaluation",
      })
      .select("evaluationPassed evaluationScore questionResults completedAt")
      .lean()) as any;

    const objectiveQuestions = (await (ObjectiveQuestion as any)
      .find({ classEvaluation: evaluationId })
      .select("_id question")
      .lean()) as any[];

    const options = (await (Option as any)
      .find({
        objectiveQuestion: { $in: objectiveQuestions.map((q) => q._id) },
      })
      .select("_id text objectiveQuestion isCorrect")
      .lean()) as any[];

    const questionsWithOptions = objectiveQuestions.map((question) => {
      const questionOptions = options.filter(
        (option) =>
          option.objectiveQuestion.toString() === question._id.toString(),
      );
      const studentResult = (progress?.questionResults as any[])?.find(
        (r) =>
          String(r.questionId) === String(question._id) &&
          r.type === "objective",
      );
      return {
        ...question,
        options: questionOptions.map((o) => ({
          ...o,
          isCorrect: o.isCorrect,
          selected:
            studentResult?.selectedOptionIds?.includes(String(o._id)) || false,
        })),
        studentSelectedOptionIds: studentResult?.selectedOptionIds || [],
        studentCorrect: studentResult?.correct || false,
        studentScore: studentResult?.score || 0,
      };
    });

    const theoryQuestions = (await (TheoryQuestion as any)
      .find({ classEvaluation: evaluationId })
      .select("_id question acceptableAnswers")
      .lean()) as any[];

    const theoryWithResults = theoryQuestions.map((question) => {
      const studentResult = (progress?.questionResults as any[])?.find(
        (r) =>
          String(r.questionId) === String(question._id) && r.type === "theory",
      );
      return {
        ...question,
        studentAnswer: studentResult?.submittedAnswer || "",
        studentCorrect: studentResult?.correct || false,
        studentScore: studentResult?.score || 0,
      };
    });

    return res.status(200).json({
      message: "Student test sheet retrieved",
      data: {
        student: {
          id: student._id,
          firstname: student.firstname,
          surname: student.surname,
          phone: student.phone,
        },
        evaluation: {
          id: evaluation._id,
          title: evaluation.title,
          class: evaluation.class,
        },
        score: progress
          ? {
              earned: progress.evaluationScore,
              passed: progress.evaluationPassed,
              completedAt: progress.completedAt,
            }
          : null,
        objectiveQuestions: questionsWithOptions,
        theoryQuestions: theoryWithResults,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getAllEvaluations = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const evaluations = await (ClassEvaluation as any)
      .find()
      .select("title position open class")
      .populate({ path: "class", select: "title" })
      .lean()
      .sort({ position: 1 });

    return res.status(200).json({
      message: "Evaluations retrieved",
      data: evaluations,
    });
  } catch (err) {
    next(err);
  }
};

export const getAllStudents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search = String(req.query.search || "").trim();

    const searchFilter: any = {};
    if (search) {
      searchFilter.$or = [
        { firstname: { $regex: search, $options: "i" } },
        { surname: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const students = await Student.find(searchFilter)
      .select("firstname surname phone email address dob status createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const studentIds = students.map((s) => s._id);

    // Batch fetch all topic progress for these students (last attendance per student).
    const allProgress = await StudentProgress.find({
      student: { $in: studentIds },
      itemType: "Topic",
      completed: true,
    })
      .sort({ completedAt: -1 })
      .populate("teacher", "name")
      .populate({
        path: "item",
        select: "title class",
        populate: { path: "class", select: "title" },
      })
      .lean();

    // Group progress by student, keep the most recent per student.
    const progressByStudent = new Map<string, any>();
    for (const record of allProgress) {
      const sid = record.student.toString();
      if (!progressByStudent.has(sid)) {
        progressByStudent.set(sid, record);
      }
    }

    // Batch fetch all test progress for these students.
    const allTests = await StudentProgress.find({
      student: { $in: studentIds },
      itemType: "ClassEvaluation",
    })
      .sort({ completedAt: -1 })
      .populate({
        path: "item",
        select: "title class",
        populate: { path: "class", select: "title" },
      })
      .lean();

    const testsByStudent = new Map<string, any>();
    for (const record of allTests) {
      const sid = record.student.toString();
      if (!testsByStudent.has(sid)) {
        testsByStudent.set(sid, record);
      }
    }

    const enriched = students.map((student) => {
      const progress = progressByStudent.get(student._id.toString());
      const latestTest = testsByStudent.get(student._id.toString());

      return {
        ...student,
        lastAttendance: progress
          ? {
              completed: progress.completed,
              completedAt: progress.completedAt,
              teacher: progress.teacher,
              itemId: progress.item,
              itemTitle: (progress.item as any)?.title || null,
              classTitle: ((progress.item as any)?.class as any)?.title || null,
            }
          : null,
        latestTest: latestTest
          ? {
              id: latestTest._id,
              itemId: latestTest.item,
              evaluationTitle: (latestTest.item as any)?.title || null,
              classTitle:
                ((latestTest.item as any)?.class as any)?.title || null,
              evaluationPassed: latestTest.evaluationPassed,
              evaluationScore: latestTest.evaluationScore,
              questionResults: latestTest.questionResults,
            }
          : null,
      };
    });

    // Sort by most recent last attendance date, then by createdAt.
    enriched.sort((a: any, b: any) => {
      const aDate = a.lastAttendance?.completedAt
        ? new Date(a.lastAttendance.completedAt).getTime()
        : 0;
      const bDate = b.lastAttendance?.completedAt
        ? new Date(b.lastAttendance.completedAt).getTime()
        : 0;
      return bDate - aDate;
    });

    return res.status(200).json({
      message: "Students retrieved",
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
};

export const getAttendanceRequests = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requests = await AttendanceRequest.find()
      .populate("student", "firstname surname phone")
      .populate("class", "title")
      .populate("item", "title")
      .populate("reviewedBy", "_id")
      .populate("teacher", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Attendance requests retrieved",
      data: requests,
    });
  } catch (err) {
    next(err);
  }
};

export const resolveAttendanceRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const request = await AttendanceRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    const previousStatus = request.status;
    request.status = status as "approved" | "rejected";
    request.reviewedBy = req.adminId;
    request.reviewedAt = new Date();
    await request.save();

    // When approved, create the student's progress record for the requested topic.
    if (
      status === "approved" &&
      previousStatus !== "approved" &&
      request.item
    ) {
      const student = await Student.findById(request.student).select("_id");
      const topic = await Topic.findById(request.item).select("_id class");
      const classId = topic?.class;

      if (student && classId) {
        const today = new Date(request.date);
        today.setHours(0, 0, 0, 0);

        await StudentProgress.findOneAndUpdate(
          {
            student: student._id,
            item: request.item,
            itemType: "Topic",
          },
          {
            $set: {
              completed: true,
              completedAt: request.reviewedAt ?? new Date(),
              teacher: request.teacher,
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
          },
        );

        await ClassAttendance.findOneAndUpdate(
          { class: classId, date: today, wave: request.wave },
          {
            $setOnInsert: { class: classId, date: today, wave: request.wave },
            $inc: { studentCount: 1 },
            $addToSet: { students: student._id, teachers: request.teacher },
          },
          { upsert: true, new: true },
        );
      }
    }

    return res.status(200).json({
      message: `Attendance request ${status}`,
      data: request,
    });
  } catch (err) {
    next(err);
  }
};

export const getAttendanceLockStatus = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const lock = await AttendanceLock.findOne().lean();
    return res.status(200).json({
      message: "Attendance lock status retrieved",
      data: { isLocked: lock?.isLocked === false ? false : true },
    });
  } catch (err) {
    next(err);
  }
};

export const getEvaluationRetakeRequests = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requests = await EvaluationRetakeRequest.find()
      .populate("student", "firstname surname phone")
      .populate("evaluation", "title class")
      .populate("reviewedBy", "_id")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      message: "Evaluation retake requests retrieved",
      data: requests,
    });
  } catch (err) {
    next(err);
  }
};

export const resolveEvaluationRetakeRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const request = await EvaluationRetakeRequest.findById(id);
    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    request.status = status as "approved" | "rejected";
    request.reviewedBy = req.adminId;
    request.reviewedAt = new Date();
    await request.save();

    return res.status(200).json({
      message: `Evaluation retake request ${status}`,
      data: request,
    });
  } catch (err) {
    next(err);
  }
};
