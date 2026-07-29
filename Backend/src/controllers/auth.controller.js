const userModel=require("../models/user.model")
const bcrypt=require ("bcryptjs")
const jwt=require("jsonwebtoken")
const tokenBlacklistModel=require("../models/blacklist.model")

/**
 * @name registerUserController
 * @description Register a new user
 * @access Public
 */
async function registerUserController(req,res){
    console.log(req);
    const { username,email,password} =req.body //js object destructuring

    if(!username || !email || !password){
        return res.status(400).json({
            message:"Please provide Username,email and password"
        })
    }
    const isUserAlreadyExists=await userModel.findOne({
        $or:[ {username}, {email}]
    })
    if(isUserAlreadyExists){
        return res.status(400).json({
            message:"Account already exists with this Username or email address"
        })
    }
    const hash=await bcrypt.hash(password,10)

    const user=await userModel.create({ //create() first creates a Mongoose document and saves it there.
        username,
        email,
        password:hash
    })
    const token=jwt.sign( //id is automatically created with MongoDB
        {id:user._id, username:user.username}, //payload(ony encoded,not encrypted)
        process.env.JWT_SECRET, //secret
        { expiresIn: "1d"} //options
    )

    res.cookie("token", token, { httpOnly: true, sameSite: "none", secure: true })

    res.status(201).json({
        message:"User registered successfully",
        user:{
            id:user._id,
            username:user.username,
            email:user.email
        }
    })
}
async function loginUserController(req,res){
    const{ email,password }=req.body
    const user=await userModel.findOne({ email })
    if(!user){
        return res.status(400).json({
            message:"Invalid email or password"
        })
    }
    const isPasswordValid= await bcrypt.compare(password,user.password)
    if(!isPasswordValid){
        return res.status(400).json({
            message:" Invalid email or password"
        })
    }
    const token=jwt.sign(
        {id:user._id, username:user.username},
        process.env.JWT_SECRET,
        { expiresIn: "1d"}
    )
    res.cookie("token", token, { httpOnly: true, sameSite: "none", secure: true })
    res.status(200).json({
        message:"User loggedIn successfully.",
        user:{
            id:user._id,
            username:user.username,
            email:user.email
        }
    })
}
async function logoutUserController(req,res){
    const token=req.cookies.token

    if(token){
    await tokenBlacklistModel.create({ token })
    }
    res.clearCookie("token")
    res.status(200).json({
        message:"User logged out successfully."
    })
}
async function getMeController(req,res){
    const user=await userModel.findById(req.user.id)
    res.status(200).json({
        message:"User details fetched successfully",
        user:{
            id:user._id,
            username:user.username,
            email:user.email
        }
    })
}
module.exports={
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}