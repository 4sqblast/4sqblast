import mongoose, { Schema, Document } from "mongoose";

export interface IStudent extends Document {
  firstname: string;
  surname: string;
  phone: string;
  email: string;
  address: string;
  dob: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const studentSchema = new Schema<IStudent>(
  {
    firstname: {
      type: String,
      trim: true,
    },
    surname: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    email: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    dob: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true },
);

const Student = mongoose.model<IStudent>("Student", studentSchema);

export default Student;
