import {model, Schema} from "mongoose";

const courseContentSchema = new Schema(
    {
        courseId: {
            type: Schema.Types.ObjectId,
            ref: "Course",
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 160
        },
        description: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },
        content: {
            type: String,
            trim: true,
            default: ""
        },
        videoUrl: {
            type: String,
            trim: true
        },
        position: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isSafeInteger
        }
    },
    {timestamps: true}
);

courseContentSchema.index({courseId: 1, position: 1}, {unique: true});

export const CourseContent = model("CourseContent", courseContentSchema);
