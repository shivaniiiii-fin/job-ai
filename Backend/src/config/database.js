const mongoose = require("mongoose")

async function connectToDB() {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI environment variable is not set")
    }
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log("Connected to Database")
    } catch (err) {
        console.error("Database connection error:", err.message)
        throw err
    }
}

module.exports = connectToDB