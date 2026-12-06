import {Router} from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Owner from "../models/Owner.js";
const router=Router();

router.post("/login",async(req,res)=>{
 try{
  const {email,password}=req.body;
  if(!email||!password)return res.status(400).json({message:"Email and password required"});
  let owner=await Owner.findOne({email});
  if(!owner){
   if(email!==process.env.OWNER_EMAIL||password!==process.env.OWNER_PASSWORD)
    return res.status(401).json({message:"Invalid credentials"});
   owner=await Owner.create({email,password:await bcrypt.hash(password,12)});
  }
  if(!(await bcrypt.compare(password,owner.password)))return res.status(401).json({message:"Invalid credentials"});
  const token=jwt.sign({id:owner._id,email:owner.email},process.env.JWT_SECRET,{expiresIn:"1d"});
  res.json({token,email:owner.email});
 }catch(e){res.status(500).json({message:"Login failed"})}
});
export default router;