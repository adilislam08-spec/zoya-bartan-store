import {Router} from "express";
import Product from "../models/Product.js";
import Image from "../models/Image.js";
import auth from "../middleware/auth.js";
const router=Router();

// Old products only had `image` and no `mrp`; present them in the new shape.
function present(doc){
 const p=doc.toObject();
 p.images=p.images?.length?p.images:(p.image?[p.image]:[]);
 p.image=p.images[0]||"";
 if(!(p.mrp>p.price))p.mrp=p.price; // no discount -> MRP equals price
 return p;
}

// Only accept known fields and check the price rules
function readBody(b,{requirePhotos}){
 const mrp=Number(b.mrp),price=Number(b.price),stock=Number(b.stock??0);
 const images=Array.isArray(b.images)?b.images.map(x=>String(x).trim()).filter(Boolean):[];
 if(!String(b.name||"").trim())throw new Error("Product name is required");
 if(!Number.isFinite(mrp)||mrp<=0)throw new Error("Enter a valid MRP");
 if(!Number.isFinite(price)||price<0)throw new Error("Enter a valid discounted price");
 if(price>mrp)throw new Error("Discounted price cannot be more than MRP");
 if(!Number.isFinite(stock)||stock<0)throw new Error("Enter a valid stock quantity");
 if(requirePhotos&&images.length<2)throw new Error("Please add at least 2 photos");
 return {name:String(b.name).trim(),description:String(b.description||"").trim(),mrp,price,stock,images,image:images[0]||""};
}

router.get("/",async(req,res)=>{const list=await Product.find().sort({createdAt:-1});res.json(list.map(present))});

router.post("/",auth,async(req,res)=>{
 try{res.status(201).json(present(await Product.create(readBody(req.body,{requirePhotos:true}))))}
 catch(e){res.status(400).json({message:e.message})}
});

router.put("/:id",auth,async(req,res)=>{
 try{
  const p=await Product.findByIdAndUpdate(req.params.id,readBody(req.body,{requirePhotos:true}),{new:true,runValidators:true});
  if(!p)return res.status(404).json({message:"Product not found"});
  res.json(present(p));
 }catch(e){res.status(400).json({message:e.message})}
});

router.delete("/:id",auth,async(req,res)=>{
 const p=await Product.findByIdAndDelete(req.params.id);
 if(p){ // also remove this product's uploaded photos so the database does not fill up
  const ids=[...(p.images||[]),p.image].map(u=>/^\/api\/images\/([a-f0-9]{24})$/i.exec(u||"")?.[1]).filter(Boolean);
  if(ids.length)await Image.deleteMany({_id:{$in:ids}});
 }
 res.json({message:"Product deleted"});
});
export default router;
