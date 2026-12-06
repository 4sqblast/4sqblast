import { Router } from "express";

import * as studentController from "../controllers/student.controller";

const router = Router();

router.post("/create", studentController.createStudent);

export default router;
