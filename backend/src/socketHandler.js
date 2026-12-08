import mongoose from "mongoose";
import Message from "./models/Message.js";
import Workspace from "./models/Workspace.js";
import logger from "./config/logger.js";

const socketHandler = (io) => {
    const emitOnlineMembers = async (workspaceId) => {
        try {
            const sockets = await io.in(workspaceId).fetchSockets();
            const membersById = new Map();

            for (const connectedSocket of sockets) {
                const user = connectedSocket.data.user;
                if (user) {
                    membersById.set(user.id, {
                        id: user.id,
                        name: user.name
                    });
                }
            }

            io.to(workspaceId).emit("workspace:onlineMembers", {
                workspaceId,
                members: Array.from(membersById.values())
            });
        } catch (error) {
            logger.error("Could not update online workspace members:", error);
        }
    };

    io.on("connection", (socket) => {
        const respond = (callback, response) => {
            if (typeof callback === "function") {
                callback(response);
            }
        };

        socket.on("workspace:join", async (payload = {}, callback) => {
            const workspaceId = String(payload.workspaceId || "");
            if (!mongoose.isValidObjectId(workspaceId)) {
                return respond(callback, { error: "Invalid workspace" });
            }

            try {
                const workspace = await Workspace.findOne({
                    _id: workspaceId,
                    members: socket.data.user.id
                }).select("_id members");

                if (!workspace) {
                    return respond(callback, {
                        error: "You are not a member of this workspace"
                    });
                }

                const previousWorkspaceId = socket.data.workspaceId;
                if (previousWorkspaceId && previousWorkspaceId !== workspaceId) {
                    socket.to(previousWorkspaceId).emit("workspace:typing", {
                        userId: socket.data.user.id,
                        name: socket.data.user.name,
                        isTyping: false
                    });
                    await socket.leave(previousWorkspaceId);
                    await emitOnlineMembers(previousWorkspaceId);
                }

                await socket.join(workspaceId);
                socket.data.workspaceId = workspaceId;
                await emitOnlineMembers(workspaceId);
                respond(callback, {
                    ok: true,
                    memberCount: workspace.members.length
                });
            } catch (error) {
                logger.error("Could not join workspace discussion:", error);
                respond(callback, { error: "Unable to join workspace discussion" });
            }
        });

        socket.on("workspace:sendMessage", async (payload = {}, callback) => {
            const workspaceId = String(payload.workspaceId || "");
            const text = typeof payload.message === "string"
                ? payload.message.trim()
                : "";

            if (!mongoose.isValidObjectId(workspaceId) || !text || text.length > 2000) {
                return respond(callback, {
                    error: "Message must contain 1 to 2000 characters"
                });
            }
            if (socket.data.workspaceId !== workspaceId) {
                return respond(callback, {
                    error: "Join this workspace before sending a message"
                });
            }

            try {
                const workspace = await Workspace.findOne({
                    _id: workspaceId,
                    members: socket.data.user.id
                }).select("_id");

                if (!workspace) {
                    return respond(callback, {
                        error: "You are not a member of this workspace"
                    });
                }

                const savedMessage = await Message.create({
                    workspaceId: workspace._id,
                    senderId: socket.data.user.id,
                    message: text
                });
                const message = await Message.findById(savedMessage._id)
                    .populate("senderId", "name");
                const response = {
                    _id: message._id.toString(),
                    workspaceId: message.workspaceId.toString(),
                    senderId: message.senderId._id.toString(),
                    senderName: message.senderId.name,
                    message: message.message,
                    createdAt: message.createdAt,
                    updatedAt: message.updatedAt
                };

                io.to(workspaceId).emit("workspace:message", response);
                respond(callback, { ok: true, message: response });
            } catch (error) {
                logger.error("Could not send workspace message:", error);
                respond(callback, { error: "Unable to send message" });
            }
        });

        socket.on("workspace:typing", async (payload = {}) => {
            const workspaceId = String(payload.workspaceId || "");
            if (
                socket.data.workspaceId !== workspaceId ||
                !mongoose.isValidObjectId(workspaceId)
            ) {
                return;
            }

            try {
                const isMember = await Workspace.exists({
                    _id: workspaceId,
                    members: socket.data.user.id
                });
                if (!isMember) {
                    return;
                }

                socket.to(workspaceId).emit("workspace:typing", {
                    userId: socket.data.user.id,
                    name: socket.data.user.name,
                    isTyping: Boolean(payload.isTyping)
                });
            } catch (error) {
                logger.error("Could not update workspace typing status:", error);
            }
        });

        socket.on("workspace:leave", async () => {
            const workspaceId = socket.data.workspaceId;
            if (!workspaceId) {
                return;
            }

            socket.to(workspaceId).emit("workspace:typing", {
                userId: socket.data.user.id,
                name: socket.data.user.name,
                isTyping: false
            });
            await socket.leave(workspaceId);
            delete socket.data.workspaceId;
            await emitOnlineMembers(workspaceId);
        });

        socket.on("disconnect", () => {
            const workspaceId = socket.data.workspaceId;
            if (workspaceId) {
                socket.to(workspaceId).emit("workspace:typing", {
                    userId: socket.data.user.id,
                    name: socket.data.user.name,
                    isTyping: false
                });
                emitOnlineMembers(workspaceId);
            }
        });
    });
};

export default socketHandler;
