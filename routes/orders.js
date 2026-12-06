import {Router} from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import auth from "../middleware/auth.js";
const router=Router();

router.get("/",auth,async(req,res)=>res.json(await Order.find().sort({createdAt:-1})));

router.post("/",async(req,res)=>{
 try{
  const {customerName,phone,address,items}=req.body;
  if(!customerName||!phone||!address||!items?.length)return res.status(400).json({message:"Customer and order details required"});
  const ids=items.map(x=>x.productId);
  const products=await Product.find({_id:{$in:ids}});
  let total=0, clean=[];
  for(const item of items){
   const p=products.find(x=>String(x._id)===String(item.productId));
   const qty=Number(item.quantity);
   if(!p||qty<1||qty>p.stock)return res.status(400).json({message:`Invalid stock for ${item.productId}`});
   total+=p.price*qty;
   clean.push({productId:p._id,name:p.name,price:p.price,quantity:qty});
  }
  for(const item of clean)await Product.findByIdAndUpdate(item.productId,{$inc:{stock:-item.quantity}});
  res.status(201).json(await Order.create({customerName,phone,address,items:clean,total}));
 }catch(e){res.status(400).json({message:e.message})}
});
router.patch("/:id/status",auth,async(req,res)=>{
 const allowed=["Pending","Confirmed","Shipped","Delivered","Cancelled"];
 if(!allowed.includes(req.body.status))return res.status(400).json({message:"Invalid status"});
 const order=await Order.findByIdAndUpdate(req.params.id,{status:req.body.status},{new:true});
 res.json(order);
});
export default router;