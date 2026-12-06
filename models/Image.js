import mongoose from "mongoose";
const imageSchema=new mongoose.Schema({
 data:{type:Buffer,required:true},
 contentType:{type:String,required:true},
 createdAt:{type:Date,default:Date.now}
});
export default mongoose.model("Image",imageSchema);
