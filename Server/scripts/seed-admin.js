import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User, nextId } from "../src/models.js";

if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error("Run with ADMIN_EMAIL and ADMIN_PASSWORD set for this command.");
}

await mongoose.connect(process.env.MONGODB_URI);
const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
const adminData = { name: process.env.ADMIN_NAME?.trim() || "Aapno Rajasthan Admin", email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: "Admin" };
const existing = await User.findOne({ email }).select("+password");
if (existing) await User.updateOne({ _id: existing._id }, { $set: adminData });
else await User.create({ id: await nextId("User"), ...adminData });
await mongoose.disconnect();
console.log(`Admin account is ready for ${email}.`);
