import mongoose, { Schema, Document, Types } from "mongoose";

export type AttendanceWave = "first" | "second";
export type RequestStatus = "pending" | "approved" | "rejected";

export interface IAttendanceRequest extends Document {
  student: Types.ObjectId;
  class: Types.ObjectId;
  item?: Types.ObjectId | undefined;
  teacher?: Types.ObjectId | undefined;
  date: Date;
  wave: AttendanceWave;
  status: RequestStatus;
  reviewedBy?: Types.ObjectId | undefined;
  reviewedAt?: Date;
}

const attendanceRequestSchema = new Schema<IAttendanceRequest>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    class: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    item: {
      type: Schema.Types.ObjectId,
      ref: "Topic",
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: "Teacher",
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
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
    reviewedAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

attendanceRequestSchema.index({ student: 1, date: 1, wave: 1, status: 1 });

const AttendanceRequest = mongoose.model<IAttendanceRequest>(
  "AttendanceRequest",
  attendanceRequestSchema,
);

export default AttendanceRequest;
