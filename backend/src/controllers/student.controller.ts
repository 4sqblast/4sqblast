import { Request, Response, NextFunction } from "express";

import { createStudentSchema } from "../validators/student.validator";

import * as studentService from "../services/student.service";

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

