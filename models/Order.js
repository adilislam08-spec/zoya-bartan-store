import mongoose from "mongoose";
const orderSchema=new mongoose.Schema({
 customerName:{type:String,required:true},phone:{type:String,required:true},
 address:{type:String,required:true},
 items:[{productId:mongoose.Schema.Types.ObjectId,name:String,price:Number,quantity:Number}],
 total:{type:Number,required:true},status:{type:String,enum:["Pending","Confirmed","Shipped","Delivered","Cancelled"],default:"Pending"},
 createdAt:{type:Date,default:Date.now}
});
export default mongoose.model("Order",orderSchema);