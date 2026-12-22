import mongoose, {Schema, Document} from "mongoose";

export interface ITeacher extends Document {
    name: string;
    image?: string;
}

const teacherSchema = new Schema<ITeacher>({
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true,
    },
    image: {
        type: String,
        trim: true
    }
})

const Teacher = mongoose.model<ITeacher>("Teacher", teacherSchema)

export default Teacher