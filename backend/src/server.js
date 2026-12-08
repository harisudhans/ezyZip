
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

// Socket.IO configuration
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

io.use(socketAuth);
socketHandler(io);

app.set("io", io);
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
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        application: "PulseWorks AI",
        status: "running",
        socketIO: "enabled"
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
const mongoUri =
    process.env.MONGODB_URI ||
    "mongodb://localhost:27017/Pulseworksai";

const port = Number(process.env.PORT) || 3000;

mongoose.connect(mongoUri)
    .then(() => {
        server.listen(port, () => {
            logger.info(
                `MongoDB connected; API and Socket.IO running at http://localhost:${port}`
            );
        });
    })
    .catch((error) => {
        logger.error(
            "Could not start the application:",
            error.message
        );

        process.exit(1);
    });
