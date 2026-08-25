import "dotenv/config";
import mysql from "mysql2/promise";
import mongoose from "mongoose";
import { Category, Counter, LiveTv, LiveTvSchedule, LiveTvSettings, Message, News, Notification, Reader, SiteSettings, StaticPage, User, Video } from "../src/models.js";

if (!process.env.MONGODB_URI || !process.env.MYSQL_URL) throw new Error("Set MONGODB_URI and MYSQL_URL in Server/.env before running this script.");
const connection = await mysql.createConnection(process.env.MYSQL_URL);
await mongoose.connect(process.env.MONGODB_URI);
const tables = [["categories", Category], ["news_articles", News], ["videos", Video], ["users", User], ["readers", Reader], ["messages", Message], ["notifications", Notification], ["live_tv", LiveTv], ["live_tv_schedule", LiveTvSchedule], ["live_tv_settings", LiveTvSettings], ["site_settings", SiteSettings], ["static_pages", StaticPage]];
for (const [table, Model] of tables) {
  try {
    const [rows] = await connection.query(`SELECT * FROM \`${table}\``);
    for (const row of rows) await Model.updateOne({ id: row.id }, { $set: row }, { upsert: true });
    const maxId = rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0);
    if (maxId) await Counter.findByIdAndUpdate(Model.modelName, { $max: { sequence: maxId } }, { upsert: true });
    console.log(`${table}: ${rows.length} records migrated`);
  } catch (error) { console.warn(`${table}: skipped (${error.message})`); }
}
await connection.end();
await mongoose.disconnect();
