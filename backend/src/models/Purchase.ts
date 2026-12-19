import {model, Schema} from "mongoose";

const purchaseSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        courseId: {
            type: Schema.Types.ObjectId,
            ref: "Course",
            required: true
        },
        amountInMinorUnits: {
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
        status: {
            type: String,
            enum: ["pending", "completed", "failed", "refunded"],
            default: "pending",
            required: true
        },
        paymentReference: {
            type: String,
            trim: true
        },
        paidAt: {
            type: Date
        }
    },
    {timestamps: true}
);

purchaseSchema.index({userId: 1, createdAt: -1});
purchaseSchema.index({courseId: 1});

export const Purchase = model("Purchase", purchaseSchema);
