
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../validators/student.progress.validator", () => ({
  createStudentProgressSchema: {
    parse: vi.fn((data) => data),
  },
}));

vi.mock("../../services/student.progress.services", () => ({
  getNextClass: vi.fn(),
  createStudentProgress: vi.fn(),
  getStudentFullRecord: vi.fn(),
  updateStudentProgress: vi.fn(),
}));

import * as service from "../../services/student.progress.services";

import {
  getNextClass,
  createStudentProgress,
  getStudentFullRecord,
  updateStudentProgress,
} from "../student.progress.controller";

describe("Student Progress Controller", () => {
  const res: any = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };

  const next = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return the next class", async () => {
    const progress = {
      type: "topic",
      name: "Faith",
    };

    vi.mocked(service.getNextClass).mockResolvedValue(progress as any);

    await getNextClass(
      { body: { phone: "08012345678" } } as any,
      res,
      next,
    );

    expect(service.getNextClass).toHaveBeenCalledWith("08012345678");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ data: progress });
  });

  it("should return 404 when next class service returns an error", async () => {
    vi.mocked(service.getNextClass).mockResolvedValue({
      type: "error",
      message: "Student not found",
    } as any);

    await getNextClass(
      { body: { phone: "08000000000" } } as any,
      res,
      next,
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      message: "Student not found",
    });
  });

  it("should create student progress", async () => {
    const progress = { completed: true };

    vi.mocked(service.createStudentProgress).mockResolvedValue(progress as any);

    const req: any = { body: { itemId: "topic123", completed: true } };

    await createStudentProgress(req, res, next);

    expect(service.createStudentProgress).toHaveBeenCalledWith(req.body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Student progress created successfully",
      data: progress,
    });
  });

  it("should retrieve a student's full record", async () => {
    const record = { student: {}, curriculum: [] };

    vi.mocked(service.getStudentFullRecord).mockResolvedValue(record as any);

    await getStudentFullRecord(
      { body: { studentPhoneNumber: "08012345678" } } as any,
      res,
      next,
    );

    expect(service.getStudentFullRecord).toHaveBeenCalledWith(
      "08012345678",
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Student record retrieved successfully",
      data: record,
    });
  });

  it("should update student progress", async () => {
    const result = {
      message: "Student progress updated successfully",
      matchedCount: 2,
      modifiedCount: 2,
    };

    vi.mocked(service.updateStudentProgress).mockResolvedValue(result);

    const req: any = { body: { progress: [] } };

    await updateStudentProgress(req, res, next);

    expect(service.updateStudentProgress).toHaveBeenCalledWith(req.body);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: result.message,
      data: {
        matchedCount: 2,
        modifiedCount: 2,
      },
    });
  });

  it("should pass service errors to next", async () => {
    const error = new Error("Student not found");

    vi.mocked(service.getStudentFullRecord).mockRejectedValue(error);

    await getStudentFullRecord(
      { body: { studentPhoneNumber: "08000000000" } } as any,
      res,
      next,
    );

    expect(next).toHaveBeenCalledWith(error);
  });
});
