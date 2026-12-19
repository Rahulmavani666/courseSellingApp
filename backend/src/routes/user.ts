import {Router} from "express";

const userRouter=Router();


userRouter.post("/signup",(req,res)=>{
    res.json({
        message:"signup route"
    })
})

userRouter.post("/signin",(req,res)=>{
    res.json({
        message:"signin route"
    })
})

userRouter.get("/purchased/courses",(req,res)=>{
    res.json({
        message:"purchesed courses by user "
    })
})

export {userRouter};