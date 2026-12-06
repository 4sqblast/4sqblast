import mongoose, { Schema, Document, Types } from "mongoose";

export interface IClassEvaluation extends Document {
  title: string;
  position: number;
  open: boolean;
  class: Types.ObjectId;
}

const classEvaluationSchema = new Schema<IClassEvaluation>({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  position: {
    type: Number,
    required: true,
    min: [1, "Position must be a positive number"],
    validate: {
      validator: Number.isInteger,
      message: "Position must be a whole number",
    },
  },
  open: {
    type: Boolean,
    default: false,
  },
  class: {
    type: Schema.Types.ObjectId,
    ref: "Class",
    required: true,
  },
});

const ClassEvaluation = mongoose.model<IClassEvaluation>(
  "ClassEvaluation",
  classEvaluationSchema,
);

export default ClassEvaluation;
