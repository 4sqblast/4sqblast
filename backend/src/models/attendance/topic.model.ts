import mongoose, { Schema, Document, Types } from "mongoose";

interface ITopic extends Document {
  title: string;
  position: number;
  class: Types.ObjectId
}

const topicSchema = new Schema<ITopic>(
  {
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
    class: {
        type: Schema.Types.ObjectId,
        ref: "Class",
        required: true,
    }
  },
  { timestamps: true },
);



const Topic = mongoose.model<ITopic>("Topic", topicSchema);

export default Topic;