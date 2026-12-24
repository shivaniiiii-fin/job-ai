const express = require("express") //Brings the Express library into this file from node-modules.Later on we would need to call this to use 
const cors = require("cors")
const cookieParser = require("cookie-parser") //Express can convert string of cookies into an object
const fs = require("fs")
const path = require("path")
const multer = require("multer")

const app = express() //Express itself is actually a function and hence by calling,we get our own server.

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

app.use(express.json()) //Middleware->Whenever JSON comes,convert it(req.body) into a JavaScript object.
app.use(cookieParser())

const corsOptionsDelegate = (req, callback) => {
    const origin = req.header("Origin")
    let isSameOrigin = false
    if (origin) {
        try {
            isSameOrigin = new URL(origin).host === req.header("Host")
        } catch {
            isSameOrigin = false
        }
    }
    if (!origin || isSameOrigin || allowedOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true })
    }
    return callback(new Error("Not allowed by CORS"))
}

app.use("/api", cors(corsOptionsDelegate))

//Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" })
})

//Require all the routes here
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")
//Using all the routes here
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

//Serve built frontend when deployed as a single web service
const frontendDist = path.join(__dirname, "../../Frontend/dist")
if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist))
    app.get(/^(?!\/api).*/, (req, res) => {
        res.sendFile("index.html", { root: frontendDist })
    })
}

//Global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err)
    }
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            message: err.code === "LIMIT_FILE_SIZE"
                ? "Uploaded file is too large. Maximum size is 5MB."
                : err.message
        })
    }
    if (err.message === "Only PDF files are supported for resume upload.") {
        return res.status(400).json({ message: err.message })
    }
    if (err.name === "CastError") {
        return res.status(400).json({ message: "Invalid resource identifier." })
    }
    if (err.code === 11000) {
        return res.status(409).json({ message: "Account already exists with this username or email address." })
    }
    if (err.message === "Not allowed by CORS") {
        return res.status(403).json({ message: err.message })
    }
    console.error("Unhandled server error:", err)
    return res.status(500).json({
        message: "Internal server error."
    })
})

module.exports = app