
import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import morgan from "morgan";
import { Server } from "socket.io";
import http from "http";

import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import workspaceRouter from "./routes/workspace.js";
import socketHandler from "./socketHandler.js";
import socketAuth from "./routes/socketauth.js";
import logger from "./config/logger.js";

const app = express();
const server = http.createServer(app);

const allowedOrigins = (
    process.env.CLIENT_URL ||
    "http://localhost:5173,https://ezy-zip-black.vercel.app"
)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const isAllowedOrigin = (origin) =>
    !origin ||
    allowedOrigins.includes(origin) ||
    /^https:\/\/([a-z0-9-]+\.)*vercel\.app$/i.test(origin);

// Socket.IO configuration
const io = new Server(server, {
    cors: {
        origin: (origin, callback) =>
            callback(null, isAllowedOrigin(origin)),
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

io.use(socketAuth);
socketHandler(io);

app.set("io", io);

// Logging
app.use(
    morgan("combined", {
        stream: {
            write: (message) => logger.http(message.trim())
        }
    })
);

// Middleware
app.use(express.json());

app.use(cors({
    origin: (origin, callback) => {
        callback(null, isAllowedOrigin(origin));
    }
}));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        application: "PulseWorks AI",
        status: "running",
        socketIO: "enabled",
        database: mongoose.connection.readyState === 1
            ? "connected"
            : "disconnected"
    });
});

// API routes
app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/users", userRouter);
app.use("/api/workspaces", workspaceRouter);

// Home route
app.get("/", (req, res) => {
    res.json({
        name: "PulseWorks AI",
        message: "Welcome to PulseWorks AI API",
        socketIO: "enabled"
    });
});

// MongoDB connection
const mongoUri = process.env.MONGODB_URI;

const port = Number(process.env.PORT) || 3000;

if (!mongoUri) {
    console.error("ERROR: MONGODB_URI environment variable is missing.");
    process.exit(1);
}

mongoose.connect(mongoUri)
    .then(() => {
        console.log("MongoDB connected successfully.");

        server.listen(port, "0.0.0.0", () => {
            console.log(`API server running on port ${port}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Error:", error);
        process.exit(1);
    });
