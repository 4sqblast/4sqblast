import mongoose, { Schema, Document, Types } from "mongoose";

export type AttendanceWave = "first" | "second";

export interface IClassAttendance extends Document {
  class: Types.ObjectId;
  date: Date;
  wave: AttendanceWave;
  studentCount: number;
  students: Types.ObjectId[];
  teachers: Types.ObjectId[];
}

const classAttendanceSchema = new Schema<IClassAttendance>(
  {
    class: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    wave: {
      type: String,
      enum: ["first", "second"],
      required: true,
    },
    studentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    students: [
      {
        type: Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
    teachers: [
      {
        type: Schema.Types.ObjectId,
        ref: "Teacher",
      },
    ],
  },
  { timestamps: true },
);

classAttendanceSchema.index(
  { class: 1, date: 1, wave: 1 },
  { unique: true },
);

const ClassAttendance = mongoose.model<IClassAttendance>(
  "ClassAttendance",
  classAttendanceSchema,
);

export default ClassAttendance;
