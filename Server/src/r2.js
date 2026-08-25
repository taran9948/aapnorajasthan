import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const requiredR2Variables = ["R2_BUCKET_NAME", "R2_S3_ENDPOINT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PUBLIC_BASE_URL"];

export function assertR2Configuration() {
  const missing = requiredR2Variables.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Cloudflare R2 is not configured. Missing: ${missing.join(", ")}`);
}

function r2Client() {
  assertR2Configuration();
  return new S3Client({
    region: "auto",
    endpoint: process.env.R2_S3_ENDPOINT,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  });
}

function publicUrl(key) {
  const configuredBaseUrl = process.env.R2_PUBLIC_BASE_URL.trim().replace(/\/$/, "");
  const baseUrl = /^https?:\/\//i.test(configuredBaseUrl) ? configuredBaseUrl : `https://${configuredBaseUrl}`;
  return `${baseUrl}/${key}`;
}

export async function uploadToR2({ body, contentType, originalName, prefix = "uploads" }) {
  const extension = path.extname(originalName || "").toLowerCase();
  const key = `${prefix}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}${extension}`;
  await r2Client().send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
    Body: body,
    ContentType: contentType || "application/octet-stream",
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return { key, url: publicUrl(key) };
}
