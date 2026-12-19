import {Router} from "express";

const adminRouter=Router();

adminRouter.post("/signup",(_req,res)=>{
    res.status(501).json({
        message:"Admin signup is not implemented yet"
    })
})

adminRouter.post("/login",(_req,res)=>{
    res.status(501).json({
        message:"Admin login is not implemented yet"
    })
})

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

adminRouter.patch("/courses/:courseId/content",(_req,res)=>{
    res.status(501).json({
        message:"Course content update is not implemented yet"
    })
})

export {adminRouter};
