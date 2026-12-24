const mongoose=require('mongoose')

//Schema ->This creates the structure of documents that will be stored in MongoDB. Think of a schema as a blueprint.
const blacklistTokenSchema=new mongoose.Schema({
    token:{
        type:String,
        required:[true,"Token is required to be added in blacklist" ]
    },
    createdAt:{
        type:Date,
        default:Date.now,
        expires:"1d"
    }
})
const tokenBlacklistModel=mongoose.model("blacklistTokens",blacklistTokenSchema)

module.exports= tokenBlacklistModel