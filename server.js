import "dotenv/config"; // MUST BE THE FIRST LINE
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import propertyRoutes from "./routes/propertyRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";

import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

connectDB();

const app = express();

// ---------- CORS ----------
// CRITICAL: origin must be protocol-qualified (https://... not ...)
const allowedOrigin = process.env.CLIENT_URL;
if (!allowedOrigin || !/^https?:\/\//.test(allowedOrigin)) {
  console.error(
    `❌ CLIENT_URL must be protocol-qualified (http:// or https://). Got: "${allowedOrigin}"`
  );
  process.exit(1);
}

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

// ---------- Security Headers (CSP dev/prod split) ----------
const isProd = process.env.NODE_ENV === "production";

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          // Only allow eval in dev (Next.js HMR / Framer Motion dev)
          ...(isProd ? [] : ["'unsafe-eval'"]),
        ],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: [
          "'self'",
          "data:",
          "https://*.r2.dev",          // Cloudflare R2 public dev URL
          "https://*.cloudflarestorage.com",
          "https://images.unsplash.com", // if you use stock placeholders
          "https://*",                  // relax for now; tighten later to your domain(s)
        ],
        connectSrc: [
          "'self'",
          allowedOrigin,
          "https://api.brevo.com",
        ],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow R2 images
  })
);

// ---------- Parsers & Logging ----------
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(isProd ? "combined" : "dev"));

// ---------- Routes ----------
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/contact", contactRoutes);

// ---------- Error Handling ----------
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});