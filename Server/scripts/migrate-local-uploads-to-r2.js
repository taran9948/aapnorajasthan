import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { uploadToR2 } from "../src/r2.js";
import { News, SiteSettings } from "../src/models.js";

const uploadsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI);
const files = await fs.readdir(uploadsDirectory, { withFileTypes: true });
const urls = new Map();
for (const file of files) {
  if (!file.isFile()) continue;
  const body = await fs.readFile(path.join(uploadsDirectory, file.name));
  const image = await uploadToR2({ body, originalName: file.name, prefix: "legacy-local-uploads" });
  urls.set(file.name, image.url);
}

const migratedUrl = (value) => {
  if (!value || !value.includes("/uploads/")) return undefined;
  return urls.get(path.basename(new URL(value, "http://localhost").pathname));
};
let updatedRecords = 0;
for (const news of await News.find()) {
  const url = migratedUrl(news.imageUrl);
  if (url) { news.imageUrl = url; await news.save(); updatedRecords += 1; }
}
const settings = await SiteSettings.findOne({ id: 1 });
const logoUrl = migratedUrl(settings?.logoUrl);
if (settings && logoUrl) { settings.logoUrl = logoUrl; await settings.save(); updatedRecords += 1; }
await mongoose.disconnect();
console.log(`${urls.size} local file(s) copied to R2 and ${updatedRecords} database URL(s) updated. Local files were not deleted.`);
