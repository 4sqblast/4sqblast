import { Request, Response, NextFunction } from "express";
import {
  createStudentProgressSchema,
  updateStudentProgressSchema,
} from "../validators/student.progress.validator";
import * as studentProgressService from "../services/student.progress.services";

export const getNextClass = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const phone = String(req.body.phone || "").trim();
    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    const progress = await studentProgressService.getNextClass(phone);
    if (progress.type === "error") {
      return res.status(404).json({ message: progress.message });
    }
    return res.status(200).json({ data: progress });
  } catch (err) {
    next(err);
  }
};

export const createStudentProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = createStudentProgressSchema.parse(req.body);
    const result =
      await studentProgressService.createStudentProgress(validatedData);

    if ((result as any).requestCreated) {
      return res.status(202).json({
        message: (result as any).message,
        data: { requestCreated: true },
      });
    }

    return res.status(201).json({
      message: "Student progress created successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const getStudentFullRecord = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const studentPhoneNumber = String(
      req.query.studentPhoneNumber || "",
    ).trim();

    if (!studentPhoneNumber) {
      return res.status(400).json({
        message: "Student phone number is required",
      });
    }

    const studentRecord =
      await studentProgressService.getStudentFullRecord(studentPhoneNumber);

    return res.status(200).json({
      message: "Student record retrieved successfully",
      data: studentRecord,
    });
  } catch (err) {
    next(err);
  }
};

export const updateStudentProgress = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = updateStudentProgressSchema.parse(req.body);
    const result =
      await studentProgressService.updateStudentProgress(validatedData);

    return res.status(200).json({
      message: result.message,
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      },
    });
  } catch (err) {
    next(err);
  }
};
