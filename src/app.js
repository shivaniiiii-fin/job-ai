const express=require("express") //Brings the Express library into this file from node-modules
                                 //Later on we would need to call this to use it
const cookieParser=require("cookie-parser") //Express can convert string of cookies into an object


const app=express() //Express itself is actually a function and hence by calling,we get our own server.

app.use(express.json()) //Middleware->Whenever JSON comes,convert it(req.body) into a JavaScript object.
app.use(cookieParser())

//Require all the routes here
const authRouter=require("./routes/auth.routes")
//Using all the routes here
app.use("/api/auth",authRouter)


module.exports=app