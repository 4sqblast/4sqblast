import mongoose, { Schema, Types } from "mongoose";
import { ZodUndefined } from "zod";

export interface IStudentProgress {
  student: Types.ObjectId;
  item: Types.ObjectId;
  itemType: "Topic" | "ClassEvaluation";
  teacher?: Types.ObjectId | undefined;
  completed: boolean;
  completedAt?: Date | undefined;
  evaluationPassed?: boolean;
  evaluationScore?: number;
}

const studentProgressSchema = new Schema<IStudentProgress>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    item: {
      type: Schema.Types.ObjectId,
      refPath: "itemType",
      required: true,
    },
    itemType: {
      type: String,
      enum: ["Topic", "ClassEvaluation"],
      required: true,
    },
    // Only applicable to Topic progress. The teacher who actually taught it.
    teacher: {
      type: Schema.Types.ObjectId,
      ref: "Teacher",
      required: function (this: IStudentProgress) {
        return this.itemType === "Topic" && this.completed;
      },
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
    evaluationPassed: {
      type: Boolean,
      default: false,
    },
    evaluationScore: {
      type: Number,
      min: 0,
    },
  },
  { timestamps: true },
);

studentProgressSchema.pre("save", function () {
  if (this.completed && !this.completedAt) this.completedAt = new Date();
  if (!this.completed) this.completedAt = undefined;
});

// A completed topic attendance must identify the teacher who taught it.
studentProgressSchema.pre("validate", function () {
  if (this.itemType === "ClassEvaluation") this.teacher = undefined;
  if (this.itemType === "Topic" && !this.completed) this.teacher = undefined;
});

studentProgressSchema.index(
  { student: 1, item: 1, itemType: 1 },
  { unique: true },
);

const StudentProgress = mongoose.model<IStudentProgress>(
  "StudentProgress",
  studentProgressSchema,
);

export default StudentProgress;
