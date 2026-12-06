import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import imageRoutes from "./routes/images.js";

dotenv.config();
const app=express();
const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname,"public")));
app.use("/api/auth",authRoutes);
app.use("/api/products",productRoutes);
app.use("/api/orders",orderRoutes);
app.use("/api/images",imageRoutes);

app.get("/api/health",(req,res)=>res.json({ok:true,message:"API is running"}));

// JSON error reply (e.g. photo too large)
app.use((err,req,res,next)=>res.status(err.status||500).json({message:err.type==="entity.too.large"?"Photo is too large":(err.message||"Server error")}));

const port=process.env.PORT||5000;
mongoose.connect(process.env.MONGODB_URI)
  .then(()=>app.listen(port,()=>console.log(`Server running on ${port}`)))
  .catch(err=>{console.error("MongoDB connection failed:",err.message);process.exit(1)});
