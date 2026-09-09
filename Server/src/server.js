import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import mongoose from "mongoose";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { uploadToR2 } from "./r2.js";
import { AuditLog, Category, LiveTvSchedule, LiveTvSettings, Message, News, Notification, PasswordResetOtp, SetupState, SiteSettings, StaticPage, User, Video, nextId } from "./models.js";

for (const name of ["MONGODB_URI", "JWT_SECRET"]) if (!process.env[name]) throw new Error(name + " is required. Copy .env.example to .env and configure it.");
const isProduction = process.env.NODE_ENV === "production";
if (isProduction && !process.env.CLIENT_ORIGINS) throw new Error("CLIENT_ORIGINS is required in production.");
// The Website dev server uses port 8080, while the Admin panel uses 8081.
// Keep these local origins available even if an older .env file has not yet
// been updated, so the public site can always read its local API during dev.
const localDevelopmentOrigins = ["http://localhost:8080", "http://localhost:8081", "http://localhost:8082"];
const configuredOrigins = (process.env.CLIENT_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean);
const allowedOrigins = new Set(isProduction ? configuredOrigins : [...localDevelopmentOrigins, ...configuredOrigins]);
const COOKIE_NAME = "aapno_admin_session";
const cookieOptions = (req, includeMaxAge = true) => ({
  httpOnly: true,
  // Live traffic reaches the API through Cloudflare/reverse proxies. Checking
  // the forwarded protocol prevents browsers from rejecting a production
  // cookie when NODE_ENV was accidentally left as development.
  secure: isProduction || req.secure || req.get("x-forwarded-proto") === "https",
  sameSite: "lax",
  path: "/",
  ...(includeMaxAge ? { maxAge: 8 * 60 * 60 * 1000 } : {}),
});
const DEFAULT_CATEGORIES = ["Rajasthan", "National", "Politics", "Sports", "Entertainment", "Technology", "International", "Jobs"];
const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, fieldSize: 10 * 1024 * 1024, fields: 20, parts: 25 }, fileFilter: (_req, file, done) => done(null, file.mimetype.startsWith("image/")) });
const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin(origin, done) { if (!origin || allowedOrigins.has(origin)) return done(null, true); return done(new Error("Origin is not allowed by CORS.")); }, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(uploadsDir)); // Existing legacy files only. New uploads go to R2.
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many login attempts. Please try again later." } });
const setupLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many setup attempts. Please try again later." } });
const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many reset requests. Please try again later." } });

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const modelById = (Model, id) => Model.findOne({ id: Number(id) });
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, profilePic: user.profilePic, createdAt: user.createdAt });
const storeImage = (file, prefix) => uploadToR2({ body: file.buffer, contentType: file.mimetype, originalName: file.originalname, prefix });
const singleton = (Model, defaults = {}) => Model.findOneAndUpdate({ id: 1 }, { $setOnInsert: { id: 1, ...defaults } }, { new: true, upsert: true, setDefaultsOnInsert: true });
const upsertSingleton = (Model, payload) => Model.findOneAndUpdate({ id: 1 }, { $set: { ...payload, id: 1 } }, { new: true, upsert: true, setDefaultsOnInsert: true });
const escapeRegex = (value) => value.replace(/[|\\{}()[\]^$+*?.-]/g, "\\$&");
const cachePublic = (res, maxAge = 30) => res.set("Cache-Control", `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=60`);
const FULL_ADMIN_ROLES = ["Admin", "Developer"];
const USER_ROLES = new Set(["Admin", "Developer", "Editor"]);

async function audit(req, action, resource, resourceId, details) {
  if (!req.auth) return;
  const actor = await modelById(User, req.auth.id);
  await AuditLog.create({
    id: await nextId("AuditLog"), actorId: req.auth.id, actorEmail: actor?.email || "", actorRole: req.auth.role,
    action, resource, resourceId: resourceId == null ? undefined : Number(resourceId), details,
  });
}

async function saveWithId(Model, payload) {
  const data = { ...payload };
  if (data.id) { const existing = await Model.findOne({ id: Number(data.id) }); if (existing) { existing.set(data); return existing.save(); } }
  delete data.id;
  return Model.create({ ...data, id: await nextId(Model.modelName) });
}
async function requireAuth(req, res, next) {
  const token = req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: "Authentication required." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await modelById(User, payload.id);
    if (!user || user.role !== payload.role) {
      res.clearCookie(COOKIE_NAME, cookieOptions(req, false));
      return res.status(401).json({ error: "Session is invalid. Please log in again." });
    }
    req.auth = { id: user.id, role: user.role };
    return next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please log in again." });
  }
}
const allowRoles = (...roles) => (req, res, next) => roles.includes(req.auth.role) ? next() : res.status(403).json({ error: "You do not have permission for this action." });
const adminOnly = [requireAuth, allowRoles(...FULL_ADMIN_ROLES)];
const editorOrAdmin = [requireAuth, allowRoles(...FULL_ADMIN_ROLES, "Editor")];

app.get("/health", (_req, res) => res.json({ status: "ok", database: "mongodb" }));

// Public APIs: drafts are never returned to the website.
app.get("/api/news/all", asyncRoute(async (_req, res) => { cachePublic(res); res.json(await News.find({ status: "Published" }).sort({ id: -1 })); }));
app.get("/api/news/category/:category", asyncRoute(async (req, res) => { cachePublic(res); res.json(await News.find({ category: req.params.category, status: "Published" }).sort({ id: -1 })); }));
app.get("/api/news/:idOrSlug", asyncRoute(async (req, res) => {
  const key = req.params.idOrSlug;
  const news = /^\d+$/.test(key) ? await News.findOne({ id: Number(key), status: "Published" }) : await News.findOne({ urlSlug: key, status: "Published" });
  if (!news) return res.sendStatus(404);
  cachePublic(res, 60); res.json(news);
}));
app.get("/api/categories/all", asyncRoute(async (_req, res) => { cachePublic(res, 300); res.json(await Category.find().sort({ id: 1 })); }));
app.get("/api/videos/all", asyncRoute(async (_req, res) => { cachePublic(res); res.json(await Video.find().sort({ id: -1 })); }));
app.get("/api/videos/:id", asyncRoute(async (req, res) => { const item = await modelById(Video, req.params.id); if (!item) return res.sendStatus(404); cachePublic(res, 60); res.json(item); }));
app.post("/api/messages/add", asyncRoute(async (req, res) => res.status(201).json(await saveWithId(Message, req.body))));
app.get("/api/settings/current", asyncRoute(async (_req, res) => { cachePublic(res, 300); res.json(await singleton(SiteSettings)); }));
app.get("/api/pages/current", asyncRoute(async (_req, res) => { cachePublic(res, 300); res.json(await singleton(StaticPage)); }));
app.get("/api/livetv/current", asyncRoute(async (_req, res) => { cachePublic(res, 30); res.json(await singleton(LiveTvSettings, { status: "INACTIVE" })); }));
app.get("/api/livetv/schedule/all", asyncRoute(async (_req, res) => { cachePublic(res, 300); res.json(await LiveTvSchedule.find().sort({ id: 1 })); }));

async function login(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = await User.findOne({ email }).select("+password");
  if (!user || !password) return res.status(401).json({ error: "Invalid email or password." });
  const valid = user.password.startsWith("$2") ? await bcrypt.compare(password, user.password) : user.password === password;
  if (!valid) return res.status(401).json({ error: "Invalid email or password." });
  if (!user.password.startsWith("$2")) { user.password = await bcrypt.hash(password, 12); await user.save(); }
  return issueSession(user, req, res);
}
function issueSession(user, req, res) {
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "8h" });
  return res.cookie(COOKIE_NAME, token, cookieOptions(req)).json({ user: publicUser(user) });
}

app.get("/api/auth/setup-status", asyncRoute(async (_req, res) => {
  const hasAdmin = Boolean(await User.exists({ role: "Admin" }));
  await SetupState.findOneAndUpdate(
    { id: 1 },
    { $set: { adminRegistered: hasAdmin }, ...(hasAdmin ? { $setOnInsert: { id: 1 } } : { $unset: { registeredAt: "" } }) },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  res.json({ needsSetup: !hasAdmin });
}));

app.post("/api/auth/setup", setupLimiter, asyncRoute(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (name.length < 2) return res.status(400).json({ error: "Name must contain at least 2 characters." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (password.length < 12) return res.status(400).json({ error: "Password must be at least 12 characters." });
  if (await User.exists({ role: "Admin" })) return res.status(409).json({ error: "An admin account is already registered. Please log in." });

  const lock = await SetupState.findOneAndUpdate(
    { id: 1, adminRegistered: false },
    { $set: { adminRegistered: true, registeredAt: new Date() } },
    { new: true },
  );
  if (!lock) return res.status(409).json({ error: "Initial admin setup has already been completed." });
  try {
    const user = await User.create({ id: await nextId("User"), name, email, password: await bcrypt.hash(password, 12), role: "Admin" });
    await AuditLog.create({ id: await nextId("AuditLog"), actorId: user.id, actorEmail: user.email, actorRole: user.role, action: "INITIAL_ADMIN_SETUP", resource: "User", resourceId: user.id, details: "Primary admin account created" });
    return issueSession(user, req, res);
  } catch (error) {
    await SetupState.updateOne({ id: 1 }, { $set: { adminRegistered: false }, $unset: { registeredAt: "" } });
    throw error;
  }
}));
app.post("/api/users/login", authLimiter, asyncRoute(login));
app.post("/api/auth/login", authLimiter, asyncRoute(login));
app.post("/api/auth/logout", requireAuth, (req, res) => res.clearCookie(COOKIE_NAME, cookieOptions(req, false)).sendStatus(204));
app.get("/api/auth/session", requireAuth, asyncRoute(async (req, res) => { const user = await modelById(User, req.auth.id); if (!user) return res.status(401).json({ error: "Session is invalid." }); res.json({ user: publicUser(user) }); }));
app.post("/api/users/forgot-password", resetLimiter, asyncRoute(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user) return res.send("If the account exists, an OTP will be sent.");
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return res.status(503).json({ error: "Email service is not configured." });
  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: Number(process.env.SMTP_PORT || 587) === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await PasswordResetOtp.deleteMany({ email });
  await PasswordResetOtp.create({ email, otpHash: await bcrypt.hash(otp, 12), expiresAt });
  try {
    await transporter.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: email, subject: "Apno Rajasthan password reset OTP", text: `Your Apno Rajasthan password reset OTP is: ${otp}\n\nThis OTP expires in 10 minutes. Do not share it with anyone.` });
  } catch (error) {
    await PasswordResetOtp.deleteMany({ email });
    throw error;
  }
  res.send("If the account exists, an OTP will be sent.");
}));
app.post("/api/users/reset-password", resetLimiter, asyncRoute(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase(), nextPassword = String(req.body.newPassword || ""), otp = String(req.body.otp || "");
  const entry = await PasswordResetOtp.findOne({ email }).sort({ createdAt: -1 });
  if (!entry || entry.expiresAt < new Date() || nextPassword.length < 12) return res.status(400).json({ error: "Invalid OTP or password. Password must be at least 12 characters." });
  if (entry.attempts >= 5 || !(await bcrypt.compare(otp, entry.otpHash))) {
    await PasswordResetOtp.updateOne({ _id: entry._id }, { $inc: { attempts: 1 } });
    return res.status(400).json({ error: "Invalid OTP or password. Password must be at least 12 characters." });
  }
  await User.updateOne({ email }, { $set: { password: await bcrypt.hash(nextPassword, 12) } });
  await PasswordResetOtp.deleteMany({ email });
  await AuditLog.create({ id: await nextId("AuditLog"), action: "PASSWORD_RESET", resource: "User", details: `Password reset requested for ${email}` });
  res.send("Password reset successful.");
}));

app.get("/api/admin/news/all/paged", ...editorOrAdmin, asyncRoute(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 0, 0), size = Math.min(Math.max(Number(req.query.size) || 10, 1), 100), totalElements = await News.countDocuments(), content = await News.find().sort({ id: -1 }).skip(page * size).limit(size), totalPages = Math.ceil(totalElements / size);
  res.json({ content, totalElements, totalPages, size, number: page, first: page === 0, last: page + 1 >= totalPages, empty: content.length === 0 });
}));
app.get("/api/admin/news/:id", ...editorOrAdmin, asyncRoute(async (req, res) => { const item = await modelById(News, req.params.id); if (!item) return res.sendStatus(404); res.json(item); }));
app.post("/api/admin/news/add", ...editorOrAdmin, upload.single("image"), asyncRoute(async (req, res) => { const news = JSON.parse(req.body.news || "{}"); if (req.file) news.imageUrl = (await storeImage(req.file, "news")).url; news.updatedAt = new Date(); res.json(await saveWithId(News, news)); }));
app.delete("/api/admin/news/delete/:id", ...editorOrAdmin, asyncRoute(async (req, res) => { await News.deleteOne({ id: Number(req.params.id) }); res.send("News Deleted Successfully!"); }));
app.post("/api/admin/upload/editor-image", ...editorOrAdmin, upload.single("upload"), asyncRoute(async (req, res) => { if (!req.file) return res.status(400).json({ uploaded: 0, error: { message: "Upload failed" } }); const image = await storeImage(req.file, "editor"); res.json({ uploaded: 1, fileName: image.key, url: image.url }); }));
app.get("/api/public/news/:id", ...editorOrAdmin, asyncRoute(async (req, res) => { const item = await modelById(News, req.params.id); if (!item) return res.sendStatus(404); res.json(item); }));

app.post("/api/categories/add", ...adminOnly, asyncRoute(async (req, res) => res.status(201).json(await saveWithId(Category, req.body))));
app.delete("/api/categories/delete/:id", ...adminOnly, asyncRoute(async (req, res) => { await Category.deleteOne({ id: Number(req.params.id) }); res.send("Category Deleted!"); }));
app.post("/api/videos/add", ...editorOrAdmin, asyncRoute(async (req, res) => res.status(201).json(await saveWithId(Video, req.body))));
app.delete("/api/videos/delete/:id", ...editorOrAdmin, asyncRoute(async (req, res) => { await Video.deleteOne({ id: Number(req.params.id) }); res.send("Video Deleted!"); }));
app.get("/api/users/all", ...adminOnly, asyncRoute(async (_req, res) => res.json((await User.find().sort({ id: -1 })).map(publicUser))));
app.get("/api/users/:id", ...adminOnly, asyncRoute(async (req, res) => { const user = await modelById(User, req.params.id); if (!user) return res.sendStatus(404); res.json(publicUser(user)); }));
app.post("/api/users/add", ...adminOnly, asyncRoute(async (req, res) => {
  const id = Number(req.body.id) || undefined;
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const role = String(req.body.role || "Editor");
  const password = String(req.body.password || "");
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Enter a valid name and email address." });
  if (!USER_ROLES.has(role)) return res.status(400).json({ error: "Invalid user role." });
  if (!id && password.length < 12) return res.status(400).json({ error: "Password must be at least 12 characters." });
  if (id && password && password.length < 12) return res.status(400).json({ error: "Password must be at least 12 characters." });
  const payload = { name, email, role };
  let user;
  if (id) {
    user = await modelById(User, id);
    if (!user) return res.sendStatus(404);
    user.set(payload);
    if (password) user.password = await bcrypt.hash(password, 12);
    await user.save();
    await audit(req, "USER_UPDATED", "User", user.id, `Updated ${user.email}`);
  } else {
    user = await User.create({ id: await nextId("User"), ...payload, password: await bcrypt.hash(password, 12) });
    await audit(req, "USER_CREATED", "User", user.id, `Created ${role} account for ${user.email}`);
  }
  res.status(id ? 200 : 201).json(publicUser(user));
}));
app.delete("/api/users/delete/:id", ...adminOnly, asyncRoute(async (req, res) => { const id = Number(req.params.id); if (id === req.auth.id) return res.status(400).json({ error: "You cannot delete your own account." }); const user = await modelById(User, id); await User.deleteOne({ id }); await audit(req, "USER_DELETED", "User", id, user ? `Deleted ${user.email}` : "Deleted user"); res.send("User Deleted Successfully!"); }));
app.get("/api/audit-logs/all", ...adminOnly, asyncRoute(async (_req, res) => res.json(await AuditLog.find().sort({ id: -1 }).limit(250))));
app.get("/api/messages/all", ...adminOnly, asyncRoute(async (_req, res) => res.json(await Message.find().sort({ id: -1 }))));
app.put("/api/messages/read/:id", ...adminOnly, asyncRoute(async (req, res) => { await Message.updateOne({ id: Number(req.params.id) }, { $set: { isRead: true } }); res.sendStatus(200); }));
app.delete("/api/messages/delete/:id", ...adminOnly, asyncRoute(async (req, res) => { await Message.deleteOne({ id: Number(req.params.id) }); res.send("Message Deleted!"); }));
app.get("/api/notifications/all", ...adminOnly, asyncRoute(async (_req, res) => res.json(await Notification.find().sort({ id: -1 }))));
app.post("/api/notifications/send", ...adminOnly, asyncRoute(async (req, res) => res.status(201).json(await saveWithId(Notification, { ...req.body, recipients: await User.countDocuments() }))));
app.post("/api/settings/update", ...adminOnly, asyncRoute(async (req, res) => { const settings = await upsertSingleton(SiteSettings, req.body); await audit(req, "SETTINGS_UPDATED", "SiteSettings", 1, "Updated site settings"); res.json(settings); }));
app.post("/api/settings/upload-logo", ...adminOnly, upload.single("image"), asyncRoute(async (req, res) => { if (!req.file) return res.status(400).send(""); res.send((await storeImage(req.file, "logos")).url); }));
app.post("/api/pages/update", ...adminOnly, asyncRoute(async (req, res) => { const page = await upsertSingleton(StaticPage, req.body); await audit(req, "PAGES_UPDATED", "StaticPage", 1, "Updated static pages"); res.json(page); }));
app.post("/api/livetv/update", ...adminOnly, asyncRoute(async (req, res) => { const liveTv = await upsertSingleton(LiveTvSettings, req.body); await audit(req, "LIVE_TV_UPDATED", "LiveTvSettings", 1, "Updated Live TV settings"); res.json(liveTv); }));
app.post("/api/livetv/schedule/add", ...adminOnly, asyncRoute(async (req, res) => res.status(201).json(await saveWithId(LiveTvSchedule, req.body))));
app.delete("/api/livetv/schedule/delete/:id", ...adminOnly, asyncRoute(async (req, res) => { await LiveTvSchedule.deleteOne({ id: Number(req.params.id) }); res.sendStatus(200); }));
app.get("/api/search", ...adminOnly, asyncRoute(async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (!query) return res.json({ users: [], articles: [], videos: [], messages: [] });
  const pattern = new RegExp(escapeRegex(query), "i");
  const [users, articles, videos, messages] = await Promise.all([User.find({ $or: [{ name: pattern }, { email: pattern }] }), News.find({ $or: [{ title: pattern }, { category: pattern }, { author: pattern }] }), Video.find({ $or: [{ title: pattern }, { category: pattern }] }), Message.find({ $or: [{ name: pattern }, { subject: pattern }, { email: pattern }] })]);
  res.json({ users: users.map(publicUser), articles, videos, messages });
}));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.message });
  if (err instanceof mongoose.Error.ValidationError) return res.status(400).json({ error: err.message });
  if (err.code === 11000) return res.status(409).json({ error: "A record with this value already exists." });
  if (err.message === "Origin is not allowed by CORS.") return res.status(403).json({ error: err.message });
  console.error("API error:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

const port = Number(process.env.PORT || 8085);
mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15_000 }).then(async () => {
  if (await Category.countDocuments() === 0) for (const name of DEFAULT_CATEGORIES) await Category.create({ id: await nextId("Category"), name, description: "" });
  const malformedUrls = await News.find({ imageUrl: { $regex: /^[^:/]+\.[^/]+\// } });
  for (const article of malformedUrls) { article.imageUrl = "https://" + article.imageUrl; await article.save(); }
  const hasAdmin = Boolean(await User.exists({ role: "Admin" }));
  await SetupState.findOneAndUpdate({ id: 1 }, { $set: { adminRegistered: hasAdmin }, ...(hasAdmin ? {} : { $unset: { registeredAt: "" } }) }, { upsert: true, new: true, setDefaultsOnInsert: true });
  app.listen(port, () => console.log("Aapno Rajasthan Mongo API running at http://localhost:" + port));
}).catch((error) => { console.error("MongoDB connection failed:", error.message); process.exit(1); });
