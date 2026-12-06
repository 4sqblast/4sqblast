import path from "path";
import * as XLSX from "xlsx";

import Student from "../models/student.model";
import mongoose, { Types } from "mongoose";

interface ExcelStudent {
  firstname?: string;
  surname?: string;
  phone?: string | number;
  email?: string;
  address?: string;
  dob?: string | number;
  status?: string;
}

const normalizePhone = (value: string | number): string => {
  let phone = String(value).trim().replace(/\s+/g, "");

  // Add leading zero to 10-digit Nigerian numbers.
  if (/^\d{10}$/.test(phone)) {
    phone = `0${phone}`;
  }

  return phone;
};

const splitName = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/);

  if (parts.length === 1) {
    return {
      firstname: parts[0],
      surname: "",
    };
  }

  return {
    firstname: parts.slice(0, -1).join(" "),
    surname: parts[parts.length - 1],
  };
};

const seedStudents = async (): Promise<Map<string, Types.ObjectId>> => {

  const filePath = path.resolve(process.cwd(), "students.xlsx");

  const workbook = XLSX.readFile(filePath);

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error("The Excel workbook contains no worksheets.");
  }

  const sheet = workbook.Sheets[firstSheetName];

  if (!sheet) {
    throw new Error(`Worksheet "${firstSheetName}" could not be found.`);
  }

  const rows = XLSX.utils.sheet_to_json<ExcelStudent>(sheet, {
    defval: "",
    raw: false,
  });

  const studentMap = new Map<string, Types.ObjectId>();

  for (const [index, row] of rows.entries()) {
    try {
      const fullName = String(row.firstname ?? "").trim();

      if (!fullName) {
        throw new Error("Firstname is missing");
      }

      if (!row.phone) {
        throw new Error("Phone number is missing");
      }

      if (!row.dob) {
        throw new Error("DOB is missing");
      }

      const names = splitName(fullName);

      const surname = String(row.surname ?? "").trim() || names.surname;

      const phone = normalizePhone(row.phone);

      const email = String(row.email ?? "")
        .trim()
        .toLowerCase();

      const status = String(row.status ?? "").trim() || "Student";

      const studentData = {
        firstname: String(row.surname ?? "").trim()
          ? fullName
          : names.firstname,
        surname,
        phone,
        dob: String(row.dob).trim(),
        status,
        address: String(row.address ?? "").trim(),
        ...(email ? { email } : {}),
      };

      const update: Record<string, unknown> = {
        $set: studentData,
      };

      // Remove email if the Excel cell is empty.
      if (!email) {
        update.$unset = { email: 1 };
      }

      const doc = await Student.findOneAndUpdate({ phone }, update, {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      });

      if (!doc) {
        throw new Error(`Failed to seed student: ${phone}`);
      }

      studentMap.set(phone, doc._id);

      console.log(`Imported: ${studentData.firstname} (${phone})`);
    } catch (error) {
      console.error(`Row ${index + 2} failed:`, error);
    }
  }

  console.log(`\nSuccessfully imported ${studentMap.size} students.`);

  return studentMap;
};

export default seedStudents;

