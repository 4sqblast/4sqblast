
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../validators/student.validator", () => ({
  createStudentSchema: {
    parse: vi.fn((data) => data),
  },
}));

vi.mock("../../services/student.service", () => ({
  createStudent: vi.fn(),
}));

import * as studentService from "../../services/student.service";
import { createStudent } from "../student.controller";

describe("Student Controller", () => {
  const res: any = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };

  const next = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a student and return 201", async () => {
    const student = {
      _id: "student123",
      firstname: "David",
      lastname: "James",
    };

    vi.mocked(studentService.createStudent).mockResolvedValue(student as any);

    const req: any = {
      body: {
        firstname: "David",
        lastname: "James",
      },
    };

    await createStudent(req, res, next);

    expect(studentService.createStudent).toHaveBeenCalledWith(req.body);

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: "Student created successfully",
      data: student,
    });

    expect(next).not.toHaveBeenCalled();
  });

  it("should pass errors to next", async () => {
    const error = new Error("Something went wrong");

    vi.mocked(studentService.createStudent).mockRejectedValue(error);

    const req: any = {
      body: {
        firstname: "David",
      },
    };

    await createStudent(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
  });
});
