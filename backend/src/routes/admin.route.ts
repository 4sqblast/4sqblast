import { Router } from "express";
import * as adminController from "../controllers/admin.controller";
import { requireAdmin } from "../middleware/admin.middleware";

const router = Router();

router.post("/login", adminController.loginAdmin);
router.get("/verify", requireAdmin, adminController.verifyAdmin);

// Attendance lock
router.get("/attendance/lock", adminController.getAttendanceLockStatus);
router.post("/attendance/lock", requireAdmin, adminController.toggleAttendanceLock);

// Attendance stats
router.get("/attendance/stats", requireAdmin, adminController.getAttendanceStats);

// Evaluation lock/unlock
router.post("/evaluation/:id/lock", requireAdmin, adminController.toggleEvaluationLock);
router.get("/evaluation/:id", requireAdmin, adminController.getEvaluationWithAnswers);
router.get("/evaluations", requireAdmin, adminController.getAllEvaluations);
router.get(
  "/student-test-sheet/:studentId/:evaluationId",
  requireAdmin,
  adminController.getStudentTestSheet,
);

// Students
router.get("/students", requireAdmin, adminController.getAllStudents);

// Attendance requests (extra attempts)
router.get("/attendance-requests", requireAdmin, adminController.getAttendanceRequests);
router.post(
  "/attendance-requests/:id/resolve",
  requireAdmin,
  adminController.resolveAttendanceRequest,
);

// Evaluation retake requests
router.get("/evaluation-retake-requests", requireAdmin, adminController.getEvaluationRetakeRequests);
router.post(
  "/evaluation-retake-requests/:id/resolve",
  requireAdmin,
  adminController.resolveEvaluationRetakeRequest,
);

export default router;
