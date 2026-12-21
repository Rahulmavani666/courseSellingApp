import {config} from "dotenv";
import {connect} from "mongoose";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {env} from "node:process";

const envPath = resolve(dirname(fileURLToPath(import.meta.url)), "../.env");
config({path: envPath});


 async function connectDB(): Promise<void> {
    const mongoUri = env.MONGODB_URI?.trim();

    if (!mongoUri) {
        throw new Error("MONGODB_URI is missing. Add it to backend/.env.");
    }

    await connect(mongoUri);
    console.log("Connected to MongoDB");
}

export {connectDB};