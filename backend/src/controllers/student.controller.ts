import { Request, Response, NextFunction } from "express";

import { createStudentSchema } from "../validators/student.validator";

import * as studentService from "../services/student.service";
import * as studentProgressService from "../services/student.progress.services";

export const createStudent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const validatedData = createStudentSchema.parse(req.body);

    const student = await studentService.createStudent(validatedData);

    res.status(201).json({
      message: "Student created successfully",
      data: student,
    });
  } catch (err) {
    next(err);
  }
};

export const listTeachers = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const teachers = await studentService.listTeachers();

    return res.status(200).json({
      message: "Teachers retrieved successfully",
      data: teachers,
    });
  } catch (err) {
    next(err);
  }
};

export const requestEvaluationRetake = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { studentPhoneNumber, evaluationId } = req.body || {};

    if (!studentPhoneNumber || !evaluationId) {
      return res.status(400).json({
        message: "Student phone number and evaluation ID are required",
      });
    }

    const retakeRequest =
      await studentProgressService.requestEvaluationRetake(
        studentPhoneNumber,
        evaluationId,
      );

    return res.status(201).json({
      message: "Evaluation retake request created successfully",
      data: retakeRequest,
    });
  } catch (err) {
    next(err);
  }
};

