import {Router} from "express";
import bcrypt from "bcrypt";
import Jwt from "jsonwebtoken";
import {isValidObjectId} from "mongoose";
import {z} from "zod";
import {Admin} from "../models/Admin.js";
import {Course} from "../models/Course.js";
import {CourseContent} from "../models/CourseContent.js";
import {Purchase} from "../models/Purchase.js";
import {authenticateAdmin} from "../middlewares/auth.js";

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

const courseSchema = z.object({
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().max(5000),
    imageId: z.string().trim().min(1).max(512),
    priceInMinorUnits: z.number().int().min(0).refine(Number.isSafeInteger),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/).transform((currency) => currency.toUpperCase()),
    isPublished: z.boolean().optional().default(false)
});

const courseContentSchema = z.object({
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional(),
    content: z.string().trim().optional(),
    videoUrl: z.string().trim().optional(),
    position: z.number().int().min(0).refine(Number.isSafeInteger)
});

const courseContentUpdateSchema = courseContentSchema.partial().refine(
    (content) => Object.keys(content).length > 0,
    "At least one content field must be provided"
);

function isDuplicateKeyError(error: unknown): boolean {
    return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

// Validates admin signup details, hashes the password, and creates an admin account.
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

// Verifies admin credentials and returns an admin-role JWT.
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




// Creates a course owned by the authenticated admin using validated course details.
adminRouter.post("/courses",authenticateAdmin,async (req,res)=>{
    if (req.auth?.role !== "admin") {
        return res.status(401).json({message:"Admin authentication is required"});
    }
    const adminId = req.auth.adminId;

    const parsedBody = courseSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({
            message:"Invalid request body",
            errors:parsedBody.error.issues.map((issue) => ({
                field:issue.path.join("."),
                message:issue.message
            }))
        });
    }

    try {
        const course = await Course.create({
            ...parsedBody.data,
            adminId
        });
        return res.status(201).json({course});
    } catch (error) {
        console.error("Error creating course:", error);
        return res.status(500).json({message:"Error creating course"});
    }
});

// Deletes an admin-owned course and its lessons and purchases in one transaction.
adminRouter.delete("/courses/:courseId",authenticateAdmin,async (req,res)=>{
    if (req.auth?.role !== "admin") {
        return res.status(401).json({message:"Admin authentication is required"});
    }
    const adminId = req.auth.adminId;

    const {courseId} = req.params;
    if (typeof courseId !== "string" || !isValidObjectId(courseId)) {
        return res.status(400).json({message:"Invalid course ID"});
    }

    const session = await Course.startSession();
    let deleted = false;
    try {
        await session.withTransaction(async ()=>{
            deleted = false;
            const course = await Course.findOne({_id:courseId, adminId}).session(session);
            if (!course) {
                return;
            }

            await Purchase.deleteMany({courseId}, {session});
            await CourseContent.deleteMany({courseId}, {session});
            const result = await Course.deleteOne({_id:courseId, adminId}, {session});
            deleted = result.deletedCount === 1;
        });
    } catch (error) {
        console.error("Error deleting course and related records:", error);
        return res.status(500).json({message:"Error deleting course"});
    } finally {
        await session.endSession();
    }

    if (!deleted) {
        return res.status(404).json({message:"Course not found"});
    }

    return res.status(204).end();
});

// Lists lessons, ordered by position, for a course owned by the authenticated admin.
adminRouter.get("/courses/:courseId/content",authenticateAdmin,async (req,res)=>{
    if (req.auth?.role !== "admin") {
        return res.status(401).json({message:"Admin authentication is required"});
    }
    const adminId = req.auth.adminId;

    const {courseId} = req.params;
    if (typeof courseId !== "string" || !isValidObjectId(courseId)) {
        return res.status(400).json({message:"Invalid course ID"});
    }

    const course = await Course.exists({_id:courseId, adminId});
    if (!course) {
        return res.status(404).json({message:"Course not found"});
    }

    const contents = await CourseContent.find({courseId}).sort({position:1});
    return res.json({contents});
});

// Adds a validated lesson to an admin-owned course, rejecting duplicate positions.
adminRouter.post("/courses/:courseId/content",authenticateAdmin,async (req,res)=>{
    if (req.auth?.role !== "admin") {
        return res.status(401).json({message:"Admin authentication is required"});
    }
    const adminId = req.auth.adminId;

    const {courseId} = req.params;
    if (typeof courseId !== "string" || !isValidObjectId(courseId)) {
        return res.status(400).json({message:"Invalid course ID"});
    }

    const parsedBody = courseContentSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({
            message:"Invalid request body",
            errors:parsedBody.error.issues.map((issue) => ({
                field:issue.path.join("."),
                message:issue.message
            }))
        });
    }

    const course = await Course.exists({_id:courseId, adminId});
    if (!course) {
        return res.status(404).json({message:"Course not found"});
    }

    try {
        const {title,description,content:lessonContent,videoUrl,position} = parsedBody.data;
        const content = await CourseContent.create({
            title,
            position,
            courseId,
            ...(description === undefined ? {} : {description}),
            ...(lessonContent === undefined ? {} : {content:lessonContent}),
            ...(videoUrl === undefined ? {} : {videoUrl})
        });
        return res.status(201).json({content});
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return res.status(409).json({message:"A lesson already exists at that position"});
        }
        console.error("Error creating course content:", error);
        return res.status(500).json({message:"Error creating course content"});
    }
});

// Updates a lesson only when it belongs to the specified course owned by this admin.
adminRouter.put("/courses/:courseId/content/:contentId",authenticateAdmin,async (req,res)=>{
    if (req.auth?.role !== "admin") {
        return res.status(401).json({message:"Admin authentication is required"});
    }
    const adminId = req.auth.adminId;

    const {courseId,contentId} = req.params;
    if (typeof courseId !== "string" || !isValidObjectId(courseId)
        || typeof contentId !== "string" || !isValidObjectId(contentId)) {
        return res.status(400).json({message:"Invalid course or content ID"});
    }

    const parsedBody = courseContentUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({
            message:"Invalid request body",
            errors:parsedBody.error.issues.map((issue) => ({
                field:issue.path.join("."),
                message:issue.message
            }))
        });
    }

    const course = await Course.exists({_id:courseId, adminId});
    if (!course) {
        return res.status(404).json({message:"Course not found"});
    }

    try {
        const content = await CourseContent.findOneAndUpdate(
            {_id:contentId, courseId},
            {$set:parsedBody.data},
            {new:true, runValidators:true}
        );
        if (!content) {
            return res.status(404).json({message:"Course content not found"});
        }
        return res.json({content});
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return res.status(409).json({message:"A lesson already exists at that position"});
        }
        console.error("Error updating course content:", error);
        return res.status(500).json({message:"Error updating course content"});
    }
});

export {adminRouter};
