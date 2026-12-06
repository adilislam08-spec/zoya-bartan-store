import jwt from "jsonwebtoken";
export default function auth(req,res,next){
 const token=req.headers.authorization?.replace("Bearer ","");
 if(!token)return res.status(401).json({message:"Authentication required"});
 try{req.owner=jwt.verify(token,process.env.JWT_SECRET);next()}
 catch(e){res.status(401).json({message:"Invalid or expired token"})}
}