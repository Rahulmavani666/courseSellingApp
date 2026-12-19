import router from "express";

const courseRouter=router();



courseRouter.post("/purchase",(req,res)=>{
    res.json({
        message:"courses purchaseroute"
    })
})

courseRouter.get("/preview",(req,res)=>{
    res.json({
        message:"all courses is visible to all users"
    })
})

export {courseRouter};