import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import logger from "./config/logger.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import timelineRoutes from "./routes/timelineRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import startKeepAliveJob from "./jobs/keepAlive.js";
import startReminderJob from "./jobs/reminderJob.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({path: path.join(process.cwd(), '.env')})

const app = express();
app.set("trust proxy", 1);

const normalizeOrigin = (origin = "") => origin.trim().replace(/\/+$/, "");
const defaultDevOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const configuredOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
const allowedOrigins = process.env.NODE_ENV === "production"
    ? configuredOrigins
    : [...new Set([...configuredOrigins, ...defaultDevOrigins.map(normalizeOrigin)])];

app.use(
    cors({
        origin: (origin, callback) => {
            const normalizedOrigin = normalizeOrigin(origin);

            if (!origin || allowedOrigins.includes(normalizedOrigin)) {
                return callback(null, true);
            }

            logger.error("CORS blocked request", {
                origin,
                allowedOrigins,
            });
            return callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
        credentials: true
    })
);

connectDB();

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(express.json());
app.use(cookieParser());

app.use((req, res, next) => {
    const startedAt = Date.now();

    logger.info(`${req.method} ${req.url}`, {
        method: req.method,
        url: req.originalUrl,
        origin: req.get("origin") || null,
        ip: req.ip,
    });

    res.on("finish", () => {
        if (res.statusCode < 400) {
            return;
        }

        const level = res.statusCode >= 500 ? "error" : "warn";
        logger.log(level, "Request completed with error status", {
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            origin: req.get("origin") || null,
            ip: req.ip,
            userId: req.user?._id?.toString?.() || req.user?.id || null,
            durationMs: Date.now() - startedAt,
        });
    });

    next();
});

// Health check endpoint (for external uptime monitors and Render health checks)
app.get(["/api/health", "/health"], (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is healthy",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/timeline', timelineRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Global error handler — catches any unhandled errors and returns structured JSON
app.use((err, req, res, _next) => {
    logger.error("Unhandled error", {
        method: req.method,
        url: req.originalUrl,
        error: err.message,
        stack: err.stack,
        ip: req.ip,
    });

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        statusCode,
        message: err.message || "Internal Server Error",
    });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    logger.info(`Server running on PORT: ${PORT}`);
    startKeepAliveJob();
    startReminderJob();
});
