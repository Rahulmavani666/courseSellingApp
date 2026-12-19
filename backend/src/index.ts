import express from "express";
import {connectDB} from "./db.js";
import {userRouter} from "./routes/user.js";
import {courseRouter} from "./routes/course.js";
import {adminRouter} from "./routes/admin.js";


const app=express();

app.use(express.json());



app.use("/api/v1/users",userRouter);
app.use("/api/v1/course",courseRouter);
app.use("/api/v1/admin",adminRouter);

await connectDB();

app.listen(3000, () => {
  console.log("Server listening at http://localhost:3000");
});