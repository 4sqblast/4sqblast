import mongoose, { Schema, Document, Types } from "mongoose";

export interface IOption extends Document {
  text: string;
  isCorrect: boolean;
  selected: boolean;
  objectiveQuestion: Types.ObjectId;
}

const optionSchema = new Schema<IOption>({
  text: {
    type: String,
    required: true,
    trim: true,
  },
  isCorrect: {
    type: Boolean,
    default: false,
  },
  selected: {
    type: Boolean,
    default: false,
  },
  objectiveQuestion: {
    type: Schema.Types.ObjectId,
    ref: "ObjectiveQuestion",
    required: true,
  }
});

const Option = mongoose.model<IOption>("Option", optionSchema)

export default Option