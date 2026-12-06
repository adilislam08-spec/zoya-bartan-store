import mongoose from "mongoose";
const ownerSchema=new mongoose.Schema({email:{type:String,required:true,unique:true},password:{type:String,required:true}});
export default mongoose.model("Owner",ownerSchema);