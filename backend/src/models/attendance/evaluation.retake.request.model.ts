import mongoose, { Schema, Document, Types } from "mongoose";

export type RetakeStatus = "pending" | "approved" | "rejected";

export interface IEvaluationRetakeRequest extends Document {
  student: Types.ObjectId;
  evaluation: Types.ObjectId;
  date: Date;
  status: RetakeStatus;
  reviewedBy?: Types.ObjectId | undefined;
  reviewedAt?: Date;
}

const evaluationRetakeRequestSchema = new Schema<IEvaluationRetakeRequest>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    evaluation: {
      type: Schema.Types.ObjectId,
      ref: "ClassEvaluation",
      required: true,
    },
    date: {
      type: Date,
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

evaluationRetakeRequestSchema.index(
  { student: 1, evaluation: 1 },
  { unique: true },
);

const EvaluationRetakeRequest = mongoose.model<IEvaluationRetakeRequest>(
  "EvaluationRetakeRequest",
  evaluationRetakeRequestSchema,
);

export default EvaluationRetakeRequest;
