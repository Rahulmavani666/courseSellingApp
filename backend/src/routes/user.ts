import {Router} from "express";
import bcrypt from "bcrypt";
import {User} from "../models/User.js";
import {Purchase} from "../models/Purchase.js";
import express from "express";
import {z} from "zod";
import Jwt from "jsonwebtoken";
import {authenticateUser} from "../middlewares/auth.js";

const app = express();

const userRouter=Router();
app.use(express.json());

const signupSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().max(254).email(),
    password: z.string().min(8).refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must be at most 72 UTF-8 bytes"
    )
});

const signinSchema = z.object({
    email: z.string().trim().toLowerCase().max(254).email(),
    password: z.string().min(1)
});

userRouter.post("/signup",async (req,res)=>{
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

     //hash the password using bcrypt
     const hashedPassword = await bcrypt.hash(password, 10);

    //store the user in the database
    try{
        await User.create({
            name:name,
            email:email,
            passwordHash:hashedPassword
        })
    }catch(error){
        console.error("Error creating user:", error);
        return res.status(500).json({
                message:"Error creating user"
        })
    }

    res.status(201).json({
        message:"User signed up successfully"
    })
})

userRouter.post("/signin",async (req,res)=>{
    const parsedBody = signinSchema.safeParse(req.body);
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

    // Find the user by email
    const user = await User.findOne({
        email :email,
        passwordHash: { $exists: true } // Ensure the passwordHash field exists
    }).select("+passwordHash");

    if(user && typeof user.passwordHash === "string"){
        // Compare the provided password with the stored hash
        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({
                message:"Invalid credentials"
            })
        }
        const userJwtSecret = process.env.JWT_SECRET_FOR_USERS;
        const adminJwtSecret = process.env.JWT_SECRET_FOR_ADMIN;
        if (!userJwtSecret || !adminJwtSecret || userJwtSecret === adminJwtSecret) {
            console.error("User and admin JWT secrets must be configured and distinct");
            return res.status(500).json({
                message:"Authentication is not configured correctly"
            });
        }

        const token=Jwt.sign({userId:user._id, role:"user"},userJwtSecret,{expiresIn:"1h"});
        //cookies based auth in future
        return res.json({
            message:"User signed in successfully",
            token:token
        })
    }else{
        return res.status(401).json({
            message:"Invalid credentials"
        })
    }

})

// Lists completed purchases for the authenticated user with the associated course details.
userRouter.get("/purchased/courses",authenticateUser,async (req,res)=>{
    if (req.auth?.role !== "user") {
        return res.status(401).json({message:"User authentication is required"});
    }

    try {
        const purchases = await Purchase.find({
            userId:req.auth.userId,
            status:"completed"
        })
            .select("courseId amountInMinorUnits currency status paidAt createdAt")
            .populate("courseId", "title description imageId priceInMinorUnits currency")
            .sort({createdAt:-1});

        return res.json({purchases});
    } catch (error) {
        console.error("Error retrieving purchased courses:", error);
        return res.status(500).json({message:"Unable to retrieve purchased courses"});
    }
});


export{userRouter};