import {model, Schema} from "mongoose";

const courseSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 160
        },
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 5000
        },
        imageId: {
            type: String,
            required: true,
            trim: true,
            maxlength: 512
        },
        priceInMinorUnits: {
            type: Number,
            required: true,
            min: 0,
            validate: Number.isSafeInteger
        },
        currency: {
            type: String,
            required: true,
            uppercase: true,
            match: /^[A-Z]{3}$/
        },
        adminId: {
            type: Schema.Types.ObjectId,
            ref: "Admin",
            required: true
        },
        isPublished: {
            type: Boolean,
            default: false
        }
    },
    {timestamps: true}
);

courseSchema.index({adminId: 1, createdAt: -1});

export const Course = model("Course", courseSchema);
