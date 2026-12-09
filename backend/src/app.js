import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event-routes.js";
import authRoutes from "./routes/auth-routes.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    student: "2416501044",
  });
});

app.use("/events", eventRoutes);
app.use("/auth", authRoutes);

app.use((req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = status === 500 ? "Server error" : err.message;

  if (status === 500) {
    console.error(`İstek işlenemedi (${err.name})`);
  }

  res.status(status).json({ error: { message } });
});

export default app;
