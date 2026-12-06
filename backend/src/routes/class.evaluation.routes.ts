import { Router } from "express";
import {
  getClassEvaluation,
  scoreClassEvaluation,
} from "../controllers/class.evaluation.controller";

const router = Router();

router.get("/get", getClassEvaluation);
router.post("/score", scoreClassEvaluation);

export default router;