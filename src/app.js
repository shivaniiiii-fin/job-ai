const express=require("express") //Brings the Express library into this file.


const app=express() //Express itself is actually a function and hence by calling,we get our own server.

app.use(express.json()) //Middleware->Whenever JSON comes,convert it(req.body) into a JavaScript object.

//Require all the routes here
const authRouter=require("./routes/auth.routes")
//Using all the routes here
app.use("/api/auth",authRouter)


module.exports=app