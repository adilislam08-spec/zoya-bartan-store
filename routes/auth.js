import {Router} from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Owner from "../models/Owner.js";
const router=Router();

// Simple login rate limit: max 10 attempts per IP per 15 minutes
const loginAttempts=new Map();
const loginRateLimit=(req,res,next)=>{
 const now=Date.now(),windowMs=15*60*1000,max=10;
 const hits=(loginAttempts.get(req.ip)||[]).filter(ts=>now-ts<windowMs);
 if(hits.length>=max)return res.status(429).json({message:"Too many login attempts. Please try again after 15 minutes."});
 hits.push(now);loginAttempts.set(req.ip,hits);next();
};

router.post("/login",loginRateLimit,async(req,res)=>{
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