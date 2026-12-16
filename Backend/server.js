// server.js
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import cors from "cors";
import bcrypt from "bcrypt";
import productRoutes from "./routes/productRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { sql } from "./config/db.js";
import { aj } from "./lib/arcjet.js";
import { attachCurrentUser } from "./middleware/authMiddleware.js";
import { runMigrations } from "./config/migrations.js";
import { errorHandler } from "./lib/http.js";
import { LOCAL_UPLOAD_DIR, usesLocalUploads } from "./middleware/upload.js";

dotenv.config();
const app = express();
app.set("trust proxy", true);
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "1mb" }));

const allowedOrigins = [
  "http://localhost:5173",
  "https://fira-6ihp.onrender.com",
  process.env.FRONTEND_URL, // Allow dynamic frontend URL from env
].filter(Boolean); // Remove undefined values

console.log("Allowed CORS origins:", allowedOrigins);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        // Respond without CORS headers (browser blocks it) instead of a 500.
        console.log(`CORS blocked origin: ${origin}`);
        callback(null, false);
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: false, // Allow images to be loaded cross-origin
  })
);
app.use(morgan("dev"));

// Health check endpoints - BEFORE Arcjet to avoid rate limiting
app.get("/", (req, res) => {
  res.json({ 
    status: "ok", 
    message: "Fira API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV 
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

// Images are stored on Cloudinary. In local development without Cloudinary
// credentials they are stored on disk and served from here instead.
if (usesLocalUploads) {
  app.use("/uploads", express.static(LOCAL_UPLOAD_DIR, { maxAge: "7d" }));
}

// Arcjet rate-limiting / bot-protection middleware
app.use(async (req, res, next) => {
  try {
    const decision = await aj.protect(req, {
      requested: 1,
    });

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        res.status(429).json({ error: "Too Many Requests" });
      } else if (decision.reason.isBot()) {
        res.status(403).json({ error: "Bot access denied" });
      } else {
        res.status(403).json({ error: "Forbidden" });
      }
      return;
    }

    if (
      decision.results.some(
        (result) => result.reason.isBot() && result.reason.isSpoofed()
      )
    ) {
      res.status(403).json({ error: "Spoofed bot detected" });
      return;
    }

    next();
  } catch (error) {
    console.log("Arcjet error", error);
    next(error);
  }
});

app.use(attachCurrentUser);
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/messages", messageRoutes);

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
    method: req.method,
  });
});

// Global error handler: consistent { success: false, message } responses
app.use(errorHandler);

async function seedAdmin() {
  const adminName = process.env.ADMIN_NAME || "System Admin";
  const adminPhone = process.env.ADMIN_PHONE || "+251900000000";
  const adminUsername = process.env.ADMIN_USERNAME || "system-admin";
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    if (process.env.NODE_ENV === "production") {
      console.warn("⚠ ADMIN_PASSWORD is not set; skipping default admin creation.");
      return;
    }
    console.warn("⚠ ADMIN_PASSWORD is not set; using the development default 'admin123'.");
  }
  const hashedAdminPassword = await bcrypt.hash(adminPassword || "admin123", 10);

  await sql`
    INSERT INTO users (username, full_name, phone_number, password, role)
    VALUES (${adminUsername}, ${adminName}, ${adminPhone}, ${hashedAdminPassword}, 'admin')
    ON CONFLICT (phone_number) DO NOTHING
  `;

  console.log("Database initialized successfully");
  console.log(`Default admin phone: ${adminPhone}`);
}

async function initDB() {
  try {
    console.log("Starting database initialization...");
    await runMigrations();
    console.log("Migrations completed successfully");
    await seedAdmin();
    console.log("Database initialization completed");
  } catch (error) {
    console.error("Error initDB:", error);
    console.error("Stack trace:", error.stack);
    // Don't throw - let the server start even if DB init fails
    // This allows health checks to work
  }
}

// Start server immediately, run DB init in background
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`Frontend URL: ${process.env.FRONTEND_URL || 'Not set'}`);
  
  // Initialize database after server starts
  initDB().catch(err => {
    console.error("Failed to initialize database:", err);
  });
});
