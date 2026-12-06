import { Request, Response, NextFunction } from "express";
import * as classEvaluationService from "../services/class.evaluation.service";

export const getClassEvaluation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const evaluationId = String(req.query.evaluationId || "");
    
    const evaluation =
      await classEvaluationService.getClassEvaluation(evaluationId);

    return res.status(200).json({
      message: "Class evaluation retrieved successfully",
      data: evaluation,
    });
  } catch (err) {
    next(err);
  }
};

export const scoreClassEvaluation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await classEvaluationService.scoreClassEvaluation(req.body);

    return res.status(200).json({
      message: "Class evaluation scored successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};
