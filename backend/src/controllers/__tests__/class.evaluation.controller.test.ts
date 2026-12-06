
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../services/class.evaluation.service", () => ({
  getClassEvaluation: vi.fn(),
  scoreClassEvaluation: vi.fn(),
}));

import * as service from "../../services/class.evaluation.service";

import {
  getClassEvaluation,
  scoreClassEvaluation,
} from "../class.evaluation.controller";

describe("Class Evaluation Controller", () => {
  const res: any = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };

  const next = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should retrieve an evaluation", async () => {
    const evaluation = { title: "Faith Assessment" };

    vi.mocked(service.getClassEvaluation).mockResolvedValue(
      evaluation as any,
    );

    await getClassEvaluation(
      { body: { evaluationId: "evaluation123" } } as any,
      res,
      next,
    );

    expect(service.getClassEvaluation).toHaveBeenCalledWith(
      "evaluation123",
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Class evaluation retrieved successfully",
      data: evaluation,
    });
  });

  it("should score an evaluation", async () => {
    const result = {
      score: { earned: 3, maximum: 3, percentage: 100 },
      passed: true,
    };

    vi.mocked(service.scoreClassEvaluation).mockResolvedValue(
      result as any,
    );

    const req: any = {
      body: { evaluationId: "evaluation123" },
    };

    await scoreClassEvaluation(req, res, next);

    expect(service.scoreClassEvaluation).toHaveBeenCalledWith(req.body);
    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      message: "Class evaluation scored successfully",
      data: result,
    });
  });

  it("should pass errors to next", async () => {
    const error = new Error("Evaluation not found");

    vi.mocked(service.getClassEvaluation).mockRejectedValue(error);

    await getClassEvaluation(
      { body: { evaluationId: "invalid" } } as any,
      res,
      next,
    );

    expect(next).toHaveBeenCalledWith(error);
  });
});
