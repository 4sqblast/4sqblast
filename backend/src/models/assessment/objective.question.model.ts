import mongoose, { Schema, Document, Types } from "mongoose";

export interface IObjectiveQuestion extends Document {
  question: string;
  classEvaluation: Types.ObjectId;
}

const objectiveQuestionSchema = new Schema<IObjectiveQuestion>({
  question: {
    type: String,
    required: true,
    trim: true,
  },
  classEvaluation: {
    type: Schema.Types.ObjectId,
    ref: "ClassEvaluation",
    required: true,
  },
});

const ObjectiveQuestion = mongoose.model<IObjectiveQuestion>(
  "ObjectiveQuestion",
  objectiveQuestionSchema,
);

export default ObjectiveQuestion;
