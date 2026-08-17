import mongoose, { mongo } from "mongoose";
import config from "../config/config.js";


async function connectDB() {

    try {
        await mongoose.connect(config.MONGO_URI);
        console.log("Connected to MongoDb");
        
    } catch (err) {
        console.log("Failed to connect to MongoDB", err)
    }
}

export default connectDB;