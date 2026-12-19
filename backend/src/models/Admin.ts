import {model, Schema} from "mongoose";

const adminSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254,
            match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            unique: true
        },
        passwordHash: {
            type: String,
            required: true,
            select: false
        }
    },
    {
        timestamps: true,
        toJSON: {
            transform(_document, returned) {
                const {passwordHash: _passwordHash, ...safeReturned} = returned;
                return safeReturned;
            }
        }
    }
);

export const Admin = model("Admin", adminSchema);
