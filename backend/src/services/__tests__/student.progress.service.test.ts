
import { describe, it, expect, beforeEach } from "vitest";
import { Types } from "mongoose";

import Student from "../../models/student.model";
import Teacher from "../../models/attendance/teacher.model";
import Class from "../../models/attendance/class.model";
import Topic from "../../models/attendance/topic.model";
import ClassEvaluation from "../../models/assessment/class.evaluation.model";
import StudentProgress from "../../models/attendance/student.progress.model";

import {
  getNextClass,
  createStudentProgress,
  getStudentFullRecord,
  updateStudentProgress,
} from "../student.progress.services";

describe("Student Progress Service", () => {
  let studentId: Types.ObjectId;
  let topicId: Types.ObjectId;
  let evaluationId: Types.ObjectId;
  let secondTopicId: Types.ObjectId;

  const phone = "08012345678";

  beforeEach(async () => {
    const student = await Student.create({
      firstname: "David",
      lastname: "James",
      phone,
      address: "Lagos",
      dob: new Date("2010-05-15"),
      status: "active",
    });

    studentId = student._id;

    const teacher = await Teacher.create({
      name: "John Doe",
      image: "https://example.com/john.jpg",
    });

    const classDoc = await Class.create({
      title: "Junior Class",
      position: 1,
      teachers: [teacher._id],
    });

    const topic = await Topic.create({
      title: "Faith",
      position: 1,
      class: classDoc._id,
    });

    topicId = topic._id;

    const secondTopic = await Topic.create({
      title: "Prayer",
      position: 2,
      class: classDoc._id,
    });

    secondTopicId = secondTopic._id;

    const evaluation = await ClassEvaluation.create({
      title: "Faith Assessment",
      position: 3,
      class: classDoc._id,
      open: false,
    });

    evaluationId = evaluation._id;
  });

  describe("getNextClass", () => {
    it("should return an error when student doesn't exist", async () => {
      const result = await getNextClass("08000000000");

      expect(result).toEqual({
        type: "error",
        message: "Student not found",
      });
    });

    it("should return the first curriculum item for a new student", async () => {
      const result = await getNextClass(phone);

      expect(result.type).toBe("topic");

      if (result.type === "topic") {
        expect(result.name).toBe("Faith");
      }
    });

    it("should return the next item after completed progress", async () => {
      await StudentProgress.create({
        student: studentId,
        item: topicId,
        itemType: "Topic",
        completed: true,
      });

      const result = await getNextClass(phone);

      expect(result.type).toBe("topic");

      if (result.type === "topic") {
        expect(result.name).toBe("Prayer");
      }
    });

    it("should return completed when all curriculum items are completed", async () => {
      await StudentProgress.create([
        {
          student: studentId,
          item: topicId,
          itemType: "Topic",
          completed: true,
        },
        {
          student: studentId,
          item: secondTopicId,
          itemType: "Topic",
          completed: true,
        },
        {
          student: studentId,
          item: evaluationId,
          itemType: "ClassEvaluation",
          completed: true,
        },
      ]);

      const result = await getNextClass(phone);

      expect(result).toEqual({
        type: "completed",
        message: "You have completed the curriculum",
      });
    });
  });

  describe("createStudentProgress", () => {
    it("should create progress for a topic", async () => {
      const result = await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: topicId.toString(),
        completed: true,
      });

      expect(result).toBeDefined();
      expect(result?.itemType).toBe("Topic");
      expect(result?.completed).toBe(true);
      expect(result?.completedAt).toBeDefined();
    });

    it("should create progress for an evaluation", async () => {
      const result = await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: evaluationId.toString(),
        completed: false,
      });

      expect(result?.itemType).toBe("ClassEvaluation");
      expect(result?.completed).toBe(false);
    });

    it("should reject an unknown student", async () => {
      await expect(
        createStudentProgress({
          studentPhoneNumber: "08000000000",
          itemId: topicId.toString(),
          completed: true,
        }),
      ).rejects.toThrow("Student not found");
    });

    it("should reject an unknown item", async () => {
      await expect(
        createStudentProgress({
          studentPhoneNumber: phone,
          itemId: new Types.ObjectId().toString(),
          completed: true,
        }),
      ).rejects.toThrow("Topic or evaluation not found");
    });

    it("should allow existing progress to be unchecked", async () => {
      await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: topicId.toString(),
        completed: true,
      });

      const result = await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: topicId.toString(),
        completed: false,
      });

      expect(result?.completed).toBe(false);
      expect(result?.completedAt).toBeUndefined();
    });

    it("should not create duplicate progress records", async () => {
      await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: topicId.toString(),
        completed: true,
      });

      await createStudentProgress({
        studentPhoneNumber: phone,
        itemId: topicId.toString(),
        completed: false,
      });

      const count = await StudentProgress.countDocuments({
        student: studentId,
        item: topicId,
        itemType: "Topic",
      });

      expect(count).toBe(1);
    });
  });

  describe("getStudentFullRecord", () => {
    it("should return the student and complete curriculum", async () => {
      const result = await getStudentFullRecord(phone);

      expect(result.student.phone).toBe(phone);
      expect(result.curriculum).toHaveLength(3);
      expect(result.curriculum[0]?.name).toBe("Faith");
      expect(result.curriculum[0]?.completed).toBe(false);
    });

    it("should include existing progress in the curriculum", async () => {
      await StudentProgress.create({
        student: studentId,
        item: topicId,
        itemType: "Topic",
        completed: true,
      });

      const result = await getStudentFullRecord(phone);

      const faith = result.curriculum.find(
        (item) => item._id.toString() === topicId.toString(),
      );

      expect(faith?.completed).toBe(true);
      expect(faith?.studentProgress).not.toBeNull();
    });

    it("should reject a student who doesn't exist", async () => {
      await expect(
        getStudentFullRecord("08000000000"),
      ).rejects.toThrow(
        "A student with this phone number doesn't exist",
      );
    });
  });

  describe("updateStudentProgress", () => {
    it("should update multiple progress records independently", async () => {
      const first = await StudentProgress.create({
        student: studentId,
        item: topicId,
        itemType: "Topic",
        completed: false,
      });

      const second = await StudentProgress.create({
        student: studentId,
        item: secondTopicId,
        itemType: "Topic",
        completed: false,
      });

      const result = await updateStudentProgress({
        studentPhoneNumber: phone,
        progress: [
          {
            progressId: first._id.toString(),
            completed: true,
          },
          {
            progressId: second._id.toString(),
            completed: false,
          },
        ],
      });

      expect(result.matchedCount).toBe(2);

      const updatedFirst = await StudentProgress.findById(first._id);
      const updatedSecond = await StudentProgress.findById(second._id);

      expect(updatedFirst?.completed).toBe(true);
      expect(updatedSecond?.completed).toBe(false);
    });

    it("should reject an unknown student", async () => {
      await expect(
        updateStudentProgress({
          studentPhoneNumber: "08000000000",
          progress: [],
        }),
      ).rejects.toThrow("Student not found");
    });

    it("should not update another student's progress", async () => {
      const otherStudent = await Student.create({
        firstname: "Jane",
        lastname: "Doe",
        phone: "08099999999",
        address: "Lekki",
        dob: new Date("2010-01-01"),
        status: "active",
      });

      const progress = await StudentProgress.create({
        student: otherStudent._id,
        item: topicId,
        itemType: "Topic",
        completed: false,
      });

      const result = await updateStudentProgress({
        studentPhoneNumber: phone,
        progress: [
          {
            progressId: progress._id.toString(),
            completed: true,
          },
        ],
      });

      expect(result.matchedCount).toBe(0);

      const unchanged = await StudentProgress.findById(progress._id);

      expect(unchanged?.completed).toBe(false);
    });
  });
});
