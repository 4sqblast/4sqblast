
import mongoose, { Schema, Types } from "mongoose";

export interface IStudentProgress {
    student: Types.ObjectId;
    item: Types.ObjectId;
    itemType: "Topic" | "ClassEvaluation";
    completed: boolean;
    completedAt?: Date | undefined;
    evaluationPassed?: boolean;
    evaluationScore: number;
}

const studentProgressSchema = new Schema<IStudentProgress>({
    student: {
        type: Schema.Types.ObjectId,
        ref: "Student",
        required: true,
    },

    item: {
        type: Schema.Types.ObjectId,
        refPath: "itemType",
        required: true,
    },

    itemType: {
        type: String,
        enum: ["Topic", "ClassEvaluation"],
        required: true,
    },

    completed: {
        type: Boolean,
        default: false,
    },

    completedAt: {
        type: Date,
    },

    evaluationPassed: {
        type: Boolean,
        default: false,
    },

    evaluationScore: {
        type: Number,
    }
});

// Automatically manage completion date
studentProgressSchema.pre("save", function () {
    if (this.completed && !this.completedAt) {
        this.completedAt = new Date();
    }

    if (!this.completed) {
        this.completedAt = undefined;
    }
});

// Prevent duplicate progress records
studentProgressSchema.index(
    { student: 1, item: 1, itemType: 1 },
    { unique: true }
);

const StudentProgress = mongoose.model<IStudentProgress>(
    "StudentProgress",
    studentProgressSchema
);

export default StudentProgress;
