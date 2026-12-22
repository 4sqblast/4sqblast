import mongoose, { Schema, Document, Types } from "mongoose";

export interface IAttendanceLock extends Document {
  isLocked: boolean;
  updatedBy?: Types.ObjectId | undefined;
}

const attendanceLockSchema = new Schema<IAttendanceLock>(
  {
    isLocked: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  { timestamps: true },
);

const AttendanceLock = mongoose.model<IAttendanceLock>(
  "AttendanceLock",
  attendanceLockSchema,
);

export default AttendanceLock;
