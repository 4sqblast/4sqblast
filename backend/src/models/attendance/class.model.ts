import mongoose, { Schema, Document, Types } from "mongoose";

interface IClass extends Document {
  title: string;
  position: number;
  teachers: Types.ObjectId[];
}

const classSchema = new Schema<IClass>({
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
  teachers: [
    {
      type: Schema.Types.ObjectId,
      ref: "Teacher",
    },
  ],
});

const Class = mongoose.model<IClass>("Class", classSchema);

export default Class;