import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { seedEvents } from "./data/seed-events.js";
import { User } from "./models/user-model.js";

try {
  await connectDatabase();
  await User.init();
  const user = new User({
    name: "Seed Kullanıcısı",
    email: "seed@example.com",
    passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
  });
  const events = seedEvents.map((event) => ({ ...event, owner: user._id }));
  await user.validate();
  await Promise.all(events.map((event) => new Event(event).validate()));
  await Event.deleteMany({});
  await User.deleteMany({});
  await user.save();
  const created = await Event.insertMany(events);
  console.log(`1 seed kullanıcısı ve ${created.length} etkinlik eklendi`);
} catch (err) {
  console.error(`Seed tamamlanamadı (${err.name}). Veritabanı ayarlarını ve örnek verileri kontrol edin.`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
