import express,{Router} from "express";
import mongoose from "mongoose";
import Image from "../models/Image.js";
import auth from "../middleware/auth.js";
const router=Router();

// Detect the real file type from its first bytes (do not trust the client's header)
function detectType(b){
 if(b.length>12&&b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF)return "image/jpeg";
 if(b.length>12&&b.slice(0,8).equals(Buffer.from([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A])))return "image/png";
 if(b.length>12&&b.slice(0,4).toString()==="RIFF"&&b.slice(8,12).toString()==="WEBP")return "image/webp";
 return null;
}

// Owner uploads one photo (raw image bytes in the body). The browser already shrinks it to ~1200px JPEG.
router.post("/",auth,express.raw({type:"image/*",limit:"4mb"}),async(req,res)=>{
 try{
  const buf=req.body;
  if(!Buffer.isBuffer(buf)||!buf.length)return res.status(400).json({message:"No image received"});
  const contentType=detectType(buf);
  if(!contentType)return res.status(400).json({message:"Only JPG, PNG or WebP photos are allowed"});
  const img=await Image.create({data:buf,contentType});
  res.status(201).json({url:`/api/images/${img._id}`});
 }catch(e){res.status(500).json({message:"Photo upload failed"})}
});

// Public: customers load product photos from here
router.get("/:id",async(req,res)=>{
 try{
  if(!mongoose.isValidObjectId(req.params.id))return res.status(404).end();
  const img=await Image.findById(req.params.id);
  if(!img)return res.status(404).end();
  res.set({"Content-Type":img.contentType,"Cache-Control":"public, max-age=31536000, immutable","X-Content-Type-Options":"nosniff"});
  res.send(img.data);
 }catch(e){res.status(404).end()}
});
export default router;
