import mongoose, { Schema, Document, Types } from "mongoose";

export interface ITheoryQuestion extends Document {
  question: string;
  acceptableAnswers: string[];
  submittedAnswer?: string;
  classEvaluation: Types.ObjectId;
}

const theoryQuestionSchema = new Schema<ITheoryQuestion>(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    acceptableAnswers: {
      type: [String],
      required: true,
    },
    submittedAnswer: {
      type: String,
      trim: true,
    },
    classEvaluation: {
      type: Schema.Types.ObjectId,
      ref: "ClassEvaluation",
      required: true,
    },
  },
  { timestamps: true },
);

const TheoryQuestion = mongoose.model<ITheoryQuestion>(
  "TheoryQuestion",
  theoryQuestionSchema,
);

export default TheoryQuestion;
