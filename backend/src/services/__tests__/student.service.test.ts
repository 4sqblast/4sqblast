
import { describe, it, expect } from "vitest";

import Student from "../../models/student.model";
import { createStudent } from "../student.service";

describe("Student Service", () => {
  const studentData = {
    firstname: "David",
    lastname: "James",
    phone: "08012345678",
    address: "Lekki, Lagos",
    dob: new Date("2010-05-15"),
    status: "active",
  };

  describe("createStudent", () => {
    it("should create a student successfully", async () => {
      const student = await createStudent(studentData);

      expect(student).toBeDefined();
      expect(student.firstname).toBe("David");
      expect(student.phone).toBe(studentData.phone);

      const savedStudent = await Student.findOne({
        phone: studentData.phone,
      });

      expect(savedStudent).not.toBeNull();
    });

    it("should reject duplicate phone numbers", async () => {
      await Student.create(studentData);

      await expect(
        createStudent(studentData),
      ).rejects.toThrow(
        "A student with this phone number already exists",
      );
    });

    it("should handle duplicate key errors", async () => {
      await Student.create(studentData);

      const duplicateData = {
        ...studentData,
        firstname: "Another",
        phone: studentData.phone,
      };

      await expect(
        createStudent(duplicateData),
      ).rejects.toThrow(
        "A student with this phone number already exists",
      );
    });
  });
});
