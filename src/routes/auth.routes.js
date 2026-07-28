const {Router}=require('express')  //{} helps in destructuring in J.S.similar to express.Router
const authController=require("../controllers/auth.controller")
const authMiddleware=require("../middlewares/auth.middleware")

const authRouter=Router()
/**
 * @route POST/api/auth/register
 * @description Register a new user
 * @access Public
 */
authRouter.post("/register",authController.registerUserController)
/**
 * @route POST/api/auth/login
 * @description Login user with email and password
 * @access public
 */
authRouter.post("/login",authController.loginUserController)
/**
 * @route GET/api/auth/logout
 * @description Clear token from user cookie and blaclist  the token
 * @access public
 */
authRouter.get("/logout",authController.logoutUserController)
/**
 * @route GET/api/auth/get-me
 * @description Get the current logged in user details
 * @access private
 */
authRouter.get("/get-me",authMiddleware.authUser,authController.getMeController)

module.exports=authRouter