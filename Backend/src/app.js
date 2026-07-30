const express=require("express") //Brings the Express library into this file from node-modules.Later on we would need to call this to use 
const  cors=require("cors")
const cookieParser=require("cookie-parser") //Express can convert string of cookies into an object


const app=express() //Express itself is actually a function and hence by calling,we get our own server.

app.use(express.json()) //Middleware->Whenever JSON comes,convert it(req.body) into a JavaScript object.
app.use(cookieParser())
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))

//Require all the routes here
const authRouter=require("./routes/auth.routes")
const interviewRouter=require("./routes/interview.routes")
//Using all the routes here
app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)


module.exports=app