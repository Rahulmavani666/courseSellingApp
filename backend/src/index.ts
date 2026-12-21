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

const port = Number(process.env.API_PORT ?? 4000);

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});