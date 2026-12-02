import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

function publicUser(user) {
  return { _id: user._id, name: user.name, email: user.email };
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};
    if (!hasText(name) || !hasText(email) || !hasText(password)) {
      return res.status(400).json({ error: { message: "name, email and password are required" } });
    }
    if (password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ error: { message: "Password must be at least 6 characters and at most 72 bytes" } });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: normalizedEmail, passwordHash });
    res.status(201).json(publicUser(user));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: "Invalid registration data" } });
    }
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    const invalid = () => res.status(401).json({ error: { message: "Invalid email or password" } });
    if (!hasText(email) || !hasText(password) || Buffer.byteLength(password, "utf8") > 72) {
      return invalid();
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return invalid();
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ error: { message: "Unauthorized" } });
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
}
