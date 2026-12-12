import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { initDatabase } from "./db.js";
import publicRoutes from "./routes/public.js";
import adminRoutes from "./routes/admin.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.set("trust proxy", 1);

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));

app.get("/", (_req, res) => {
  res.json({ service: "brandknew-backend", ok: true });
});

app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, _req, res, _next) => {
  const status = err.status || 400;
  res.status(status).json({ error: err.message || "Server error" });
});

async function start() {
  try {
    await initDatabase();
    app.listen(port, () => {
      console.log(`Brandknew backend listening on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start Brandknew backend:", error.message);
    process.exit(1);
  }
}

start();
