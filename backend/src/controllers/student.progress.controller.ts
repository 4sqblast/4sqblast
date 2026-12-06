import { Request, Response, NextFunction } from "express";

import { createStudentProgressSchema } from "../validators/student.progress.validator";

import * as studentProgressService from "../services/student.progress.services";

export const getNextClass = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { phone } = req.body;

    const progress = await studentProgressService.getNextClass(phone);

    if (progress.type === "error") {
      return res.status(404).json({
        message: progress.message,
      });
    }

    return res.status(200).json({
      data: progress,
    });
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

    const studentProgress =
      await studentProgressService.createStudentProgress(validatedData);

    return res.status(201).json({
      message: "Student progress created successfully",
      data: studentProgress,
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
    const { studentPhoneNumber } = req.body;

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
    const result = await studentProgressService.updateStudentProgress(
      req.body,
    );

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