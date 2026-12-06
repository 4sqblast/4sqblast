import {Router} from "express"

import * as studentProgressControllers from "../controllers/student.progress.controller"

const router = Router()

router.post("/get/nextclass", studentProgressControllers.getNextClass )
router.post("/create", studentProgressControllers.createStudentProgress )
router.get("/get", studentProgressControllers.getStudentFullRecord )
router.put("/update", studentProgressControllers.updateStudentProgress )

export default router