import mongoose, { Schema, Document } from "mongoose";

export interface IAdmin extends Document {
  password: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const adminSchema = new Schema<IAdmin>(
  {
    password: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

const Admin = mongoose.model<IAdmin>("Admin", adminSchema);

export default Admin;
