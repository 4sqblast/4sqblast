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
  questionResults?: {
    questionId: string;
    type: "objective" | "theory";
    correct: boolean;
    score: number;
    maxScore: number;
    // The user's own answer (never the correct answer). Stored so the
    // student/admin can review what was selected or submitted.
    selectedOptionIds?: string[];
    submittedAnswer?: string;
  }[];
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
    // Per-question review for ClassEvaluation items (correct/incorrect only,
    // never the correct answers themselves).
    questionResults: [
      {
        questionId: { type: String, required: true },
        type: { type: String, enum: ["objective", "theory"], required: true },
        correct: { type: Boolean, required: true },
        score: { type: Number, required: true },
        maxScore: { type: Number, required: true },
        selectedOptionIds: [{ type: String }],
        submittedAnswer: { type: String },
      },
    ],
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
