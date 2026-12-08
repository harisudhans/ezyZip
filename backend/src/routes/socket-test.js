import http from "http";
import { Server } from "socket.io";
import logger from "../config/logger.js";

const server = http.createServer();

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});
io.on("connection", (socket) => {
  logger.info(`A User Connected: ${socket.id}`);

  socket.on("disconnect", () => {
    logger.info(`A User Disconnected: ${socket.id}`);
  });
});
server.listen(3001, () => {
  logger.info("Socket server is running on port 3001");
});
