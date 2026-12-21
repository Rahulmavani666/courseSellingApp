import {Router} from "express";
import bcrypt from "bcrypt";
import Jwt from "jsonwebtoken";
import {z} from "zod";
import {Admin} from "../models/Admin.js";

const adminRouter=Router();

const signupSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().max(254).email(),
    password: z.string().min(8).refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must be at most 72 UTF-8 bytes"
    )
});

const loginSchema = z.object({
    email: z.string().trim().toLowerCase().max(254).email(),
    password: z.string().min(1)
});

adminRouter.post("/signup",async (req,res)=>{
    const parsedBody = signupSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({
            message: "Invalid request body",
            errors: parsedBody.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const {name,email,password} = parsedBody.data;
    const passwordHash = await bcrypt.hash(password, 10);

    try {
        await Admin.create({name,email,passwordHash});
    } catch (error) {
        console.error("Error creating admin:", error);
        return res.status(500).json({
            message:"Error creating admin"
        });
    }

    return res.status(201).json({
        message:"Admin signed up successfully"
    });
});

adminRouter.post("/login",async (req,res)=>{
    const parsedBody = loginSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({
            message: "Invalid request body",
            errors: parsedBody.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const {email,password} = parsedBody.data;
    const admin = await Admin.findOne({
        email,
        passwordHash: {$exists:true}
    }).select("+passwordHash");

    if (!admin || typeof admin.passwordHash !== "string") {
        return res.status(401).json({
            message:"Invalid credentials"
        });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);
    if (!isMatch) {
        return res.status(401).json({
            message:"Invalid credentials"
        });
    }

    const adminJwtSecret = process.env.JWT_SECRET_FOR_ADMIN;
    const userJwtSecret = process.env.JWT_SECRET_FOR_USERS;
    if (!adminJwtSecret || !userJwtSecret || adminJwtSecret === userJwtSecret) {
        console.error("User and admin JWT secrets must be configured and distinct");
        return res.status(500).json({
            message:"Authentication is not configured correctly"
        });
    }

    const token = Jwt.sign({adminId:admin._id, role:"admin"},adminJwtSecret,{expiresIn:"1h"});
    return res.json({
        message:"Admin signed in successfully",
        token
    });
});

adminRouter.post("/courses",(_req,res)=>{
    res.status(501).json({
        message:"Course creation is not implemented yet"
    })
})

adminRouter.delete("/courses/:courseId",(_req,res)=>{
    res.status(501).json({
        message:"Course deletion is not implemented yet"
    })
})

adminRouter.get("/courses/:courseId/content",(_req,res)=>{
    res.status(501).json({
        message:"Course content retrieval is not implemented yet"
    })
})

adminRouter.post("/courses/:courseId/content",(_req,res)=>{
    res.status(501).json({
        message:"Course content creation is not implemented yet"
    })
})

adminRouter.put("/courses/:courseId/content",(_req,res)=>{
    res.status(501).json({
        message:"Course content update is not implemented yet"
    })
})

export {adminRouter};
