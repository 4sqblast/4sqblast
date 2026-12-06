import Student from "../models/student.model";

import { CreateStudentData } from "../validators/student.validator";

export const createStudent = async (data: CreateStudentData) => {
  const existingStudent = await Student.findOne({ phone: data.phone });

  if (existingStudent) {
    throw new Error("A student with this phone number already exists");
  }

  try {
    const student = await Student.create(data);
    return student;
  } catch (error: any) {
    if (error.code === 11000 && error.keyPattern?.phone) {
      throw new Error("A student with this phone number already exists");
    }

    throw error;
  }
};
