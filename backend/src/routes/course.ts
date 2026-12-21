import {Router} from "express";
import {isValidObjectId} from "mongoose";
import {z} from "zod";
import {Course} from "../models/Course.js";
import {CourseContent} from "../models/CourseContent.js";
import {Purchase} from "../models/Purchase.js";
import {authenticateUser} from "../middlewares/auth.js";

const courseRouter=Router();

const purchaseSchema = z.object({
    courseId: z.string().refine(isValidObjectId, "Invalid course ID")
});

// Lists published courses using only fields intended for the public catalog.
courseRouter.get("/preview",async (_req,res)=>{
    try {
        const courses = await Course.find({isPublished:true})
            .select("title description imageId priceInMinorUnits currency createdAt")
            .sort({createdAt:-1});
        return res.json({courses});
    } catch (error) {
        console.error("Error retrieving published courses:", error);
        return res.status(500).json({message:"Unable to retrieve courses"});
    }
});

// Returns course details and lessons only to the authenticated user with a completed purchase.
courseRouter.get("/:courseId/content",authenticateUser,async (req,res)=>{
    if (req.auth?.role !== "user") {
        return res.status(401).json({message:"User authentication is required"});
    }

    const {courseId} = req.params;
    if (typeof courseId !== "string" || !isValidObjectId(courseId)) {
        return res.status(400).json({message:"Invalid course ID"});
    }

    try {
        const purchase = await Purchase.exists({
            userId:req.auth.userId,
            courseId,
            status:"completed"
        });
        if (!purchase) {
            return res.status(403).json({
                message:"A completed purchase is required to access this course"
            });
        }

        const course = await Course.findById(courseId)
            .select("title description imageId priceInMinorUnits currency");
        if (!course) {
            return res.status(404).json({message:"Course not found"});
        }

        const contents = await CourseContent.find({courseId}).sort({position:1});
        return res.json({course, contents});
    } catch (error) {
        console.error("Error retrieving purchased course:", error);
        return res.status(500).json({message:"Unable to retrieve purchased course"});
    }
});

// Creates a pending purchase for an authenticated user and a published course.
// courseRouter.post("/purchase",authenticateUser,async (req,res)=>{
//     if (req.auth?.role !== "user") {
//         return res.status(401).json({message:"User authentication is required"});
//     }

//     const parsedBody = purchaseSchema.safeParse(req.body);
//     if (!parsedBody.success) {
//         return res.status(400).json({
//             message:"Invalid request body",
//             errors:parsedBody.error.issues.map((issue) => ({
//                 field:issue.path.join("."),
//                 message:issue.message
//             }))
//         });
//     }

//     const {courseId} = parsedBody.data;
//     try {
//         const course = await Course.findOne({_id:courseId, isPublished:true})
//             .select("priceInMinorUnits currency");
//         if (!course) {
//             return res.status(404).json({message:"Published course not found"});
//         }

//         const existingPurchase = await Purchase.findOne({
//             userId:req.auth.userId,
//             courseId,
//             status:{$in:["pending","completed"]}
//         }).select("status");
//         if (existingPurchase) {
//             return res.status(409).json({
//                 message:existingPurchase.status === "completed"
//                     ? "Course has already been purchased"
//                     : "A purchase is already pending for this course"
//             });
//         }

//         const purchase = await Purchase.create({
//             userId:req.auth.userId,
//             courseId,
//             amountInMinorUnits:course.priceInMinorUnits,
//             currency:course.currency,
//             status:"pending"
//         });
//         return res.status(201).json({
//             message:"Purchase created and awaiting payment",
//             purchase
//         });
//     } catch (error) {
//         console.error("Error creating purchase:", error);
//         return res.status(500).json({message:"Unable to create purchase"});
//     }
// });

export {courseRouter};