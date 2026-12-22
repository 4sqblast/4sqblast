import { Router } from "express";

import * as studentController from "../controllers/student.controller";

const router = Router();

router.post("/create", studentController.createStudent);
router.get("/teachers", studentController.listTeachers);
router.post(
  "/evaluation-retake-request",
  studentController.requestEvaluationRetake,
);

export default router;
