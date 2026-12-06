import mongoose from "mongoose";
// Allowed photo sources: an uploaded photo (/api/images/<id>) or an external https/http image link
const imageOk=v=>/^https?:\/\/\S+$/i.test(v)||/^\/api\/images\/[a-f0-9]{24}$/i.test(v);
const productSchema=new mongoose.Schema({
 name:{type:String,required:true,trim:true},description:{type:String,default:""},
 mrp:{type:Number,default:0,min:0},                    // printed price (shown cut)
 price:{type:Number,required:true,min:0},              // discounted / selling price (what the customer pays)
 images:{type:[String],default:[],validate:[
  {validator:a=>a.length<=5,message:"Maximum 5 photos allowed"},
  {validator:a=>a.every(imageOk),message:"One of the photo links is invalid"}]},
 image:{type:String,default:""},                       // legacy single-image field (old products)
 stock:{type:Number,default:0,min:0},createdAt:{type:Date,default:Date.now}
});
export default mongoose.model("Product",productSchema);
