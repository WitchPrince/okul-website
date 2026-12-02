import mongoose from "mongoose";
import jwt from "jsonwebtoken";

export function auth(req, res, next) {
  const header = req.headers.authorization;
  const match = typeof header === "string" && /^Bearer ([^\s]+)$/.exec(header);
  if (!match) return res.status(401).json({ error: { message: "Unauthorized" } });

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (
      typeof payload !== "object" ||
      typeof payload.sub !== "string" ||
      !mongoose.isValidObjectId(payload.sub)
    ) {
      return res.status(401).json({ error: { message: "Unauthorized" } });
    }
  } catch {
    return res.status(401).json({ error: { message: "Unauthorized" } });
  }
  req.user = { id: payload.sub };
  next();
}
