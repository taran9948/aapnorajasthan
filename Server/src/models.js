import mongoose from "mongoose";

const { Schema } = mongoose;

const counterSchema = new Schema({ _id: String, sequence: { type: Number, default: 0 } }, { versionKey: false });
export const Counter = mongoose.model("Counter", counterSchema);

export async function nextId(name) {
  const counter = await Counter.findByIdAndUpdate(name, { $inc: { sequence: 1 } }, { new: true, upsert: true });
  return counter.sequence;
}

const apiOptions = {
  versionKey: false,
  toJSON: {
    transform: (_doc, ret) => {
      delete ret._id;
      return ret;
    },
  },
};

const withNumericId = (definition, options = {}) => new Schema({ id: { type: Number, unique: true, index: true }, ...definition }, { ...apiOptions, ...options });

export const User = mongoose.model("User", withNumericId({
  name: String, email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }, role: { type: String, default: "Editor" }, profilePic: String,
  createdAt: { type: Date, default: Date.now },
}));

// A singleton lock for the initial owner account. It makes the public setup
// endpoint available only until the very first Admin account is created.
export const SetupState = mongoose.model("SetupState", new Schema({
  id: { type: Number, default: 1, unique: true },
  adminRegistered: { type: Boolean, default: false },
  registeredAt: Date,
}, apiOptions));

// Only a bcrypt hash of the short-lived OTP is retained. MongoDB's TTL index
// removes it automatically once it expires.
export const PasswordResetOtp = mongoose.model("PasswordResetOtp", new Schema({
  email: { type: String, required: true, lowercase: true, trim: true, index: true },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  createdAt: { type: Date, default: Date.now },
}, apiOptions));

// Records sensitive administration events without ever recording passwords,
// OTPs, or session tokens.
export const AuditLog = mongoose.model("AuditLog", withNumericId({
  actorId: Number,
  actorEmail: String,
  actorRole: String,
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: Number,
  details: String,
  createdAt: { type: Date, default: Date.now },
}));

// The legacy Spring project did not expose Reader endpoints, but its table can
// still be migrated so no existing database structure is left behind.
export const Reader = mongoose.model("Reader", withNumericId({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, createdAt: { type: Date, default: Date.now },
}));

export const Category = mongoose.model("Category", withNumericId({ name: { type: String, required: true, unique: true, trim: true }, description: String }));
export const News = mongoose.model("News", withNumericId({
  title: { type: String, required: true, maxlength: 500 }, content: { type: String, required: true }, category: { type: String, required: true },
  author: String, imageUrl: String, status: { type: String, default: "Draft" }, urlSlug: { type: String, index: true }, subCategory: String,
  metaTitle: String, keywords: String, metaDesc: String, publishType: String, scheduleTime: String, isBreaking: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }, updatedAt: { type: Date, default: Date.now },
}));
export const Video = mongoose.model("Video", withNumericId({ title: { type: String, required: true }, url: { type: String, required: true }, category: String, description: String, thumb: String }));
export const Message = mongoose.model("Message", withNumericId({ name: { type: String, required: true }, email: { type: String, required: true }, subject: String, message: { type: String, required: true }, createdAt: { type: Date, default: Date.now }, isRead: { type: Boolean, default: false } }));
export const Notification = mongoose.model("Notification", withNumericId({ title: { type: String, required: true }, message: { type: String, required: true }, recipients: { type: Number, default: 0 }, sentAt: { type: Date, default: Date.now } }));
export const LiveTvSchedule = mongoose.model("LiveTvSchedule", withNumericId({ time: String, showName: String, description: String }));
// Legacy model retained for one-time data migration; the running application
// uses LiveTvSettings, which is the model referenced by the old controller.
export const LiveTv = mongoose.model("LiveTv", withNumericId({ channelName: String, streamUrl: String, status: String }));

export const SiteSettings = mongoose.model("SiteSettings", new Schema({
  id: { type: Number, default: 1, unique: true }, siteName: { type: String, default: "APNO RAJASTHAN" }, tagline: { type: String, default: "राजस्थान की आवाज़" }, logoUrl: { type: String, default: "" }, contactEmail: { type: String, default: "contact@apnorajasthan.com" },
  primaryColor: { type: String, default: "#dc2626" }, accentColor: { type: String, default: "#f59e0b" }, darkModeDefault: { type: Boolean, default: false }, facebook: { type: String, default: "" }, twitter: { type: String, default: "" }, youtube: { type: String, default: "" }, instagram: { type: String, default: "" }, langHindi: { type: Boolean, default: true }, langEnglish: { type: Boolean, default: false }, langRajasthani: { type: Boolean, default: false },
}, apiOptions));

export const StaticPage = mongoose.model("StaticPage", new Schema({
  id: { type: Number, default: 1, unique: true }, aboutContent: { type: String, default: "APNO RAJASTHAN राजस्थान का अग्रणी हिंदी न्यूज़ पोर्टल है..." }, privacyContent: { type: String, default: "गोपनीयता नीति: हम आपकी निजी जानकारी की सुरक्षा..." }, termsContent: { type: String, default: "उपयोग की शर्तें: इस वेबसाइट का उपयोग करके..." },
}, apiOptions));

export const LiveTvSettings = mongoose.model("LiveTvSettings", new Schema({
  id: { type: Number, default: 1, unique: true }, channelName: String, streamUrl: String, status: { type: String, default: "INACTIVE" }, streamTitle: String, live: { type: Boolean, default: false },
}, apiOptions));
