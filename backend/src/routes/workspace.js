import { Router } from "express";
import mongoose from "mongoose";
import authenticate from "../middleware/authenticate.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import logger from "../config/logger.js";

const router = Router();

router.use(authenticate);

const workspaceResponse = (workspace) => ({
    _id: workspace._id.toString(),
    name: workspace.name,
    description: workspace.description,
    ownerId: workspace.ownerId?._id
        ? workspace.ownerId._id.toString()
        : workspace.ownerId.toString(),
    members: (workspace.members || []).map((member) => (
        member._id
            ? {
                id: member._id.toString(),
                name: member.name,
                email: member.email
            }
            : { id: member.toString() }
    )),
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt
});

const messageResponse = (message) => ({
    _id: message._id.toString(),
    workspaceId: message.workspaceId.toString(),
    senderId: message.senderId?._id
        ? message.senderId._id.toString()
        : message.senderId.toString(),
    senderName: message.senderId?.name || "Workspace member",
    message: message.message,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt
});

const findMemberWorkspace = (workspaceId, userId) => {
    if (!mongoose.isValidObjectId(workspaceId)) {
        return null;
    }

    return Workspace.findOne({
        _id: workspaceId,
        members: userId
    });
};

router.get("/", async (req, res) => {
    try {
        const workspaces = await Workspace.find({ members: req.user.id })
            .populate("ownerId", "name email")
            .populate("members", "name email")
            .sort({ updatedAt: -1 });

        res.json(workspaces.map(workspaceResponse));
    } catch (error) {
        logger.error("Could not load workspaces:", error);
        res.status(500).json({ message: "Unable to load workspaces" });
    }
});

router.post("/", async (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const description = typeof req.body.description === "string"
        ? req.body.description.trim()
        : "";

    if (!name) {
        return res.status(400).json({ message: "Workspace name is required" });
    }

    try {
        const workspace = await Workspace.create({
            name,
            description,
            ownerId: req.user.id,
            members: [req.user.id]
        });

        await workspace.populate("members", "name email");
        await workspace.populate("ownerId", "name email");
        res.status(201).json(workspaceResponse(workspace));
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        logger.error("Could not create workspace:", error);
        res.status(500).json({ message: "Unable to create workspace" });
    }
});

router.get("/:workspaceId/messages", async (req, res) => {
    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        const requestedLimit = Number.parseInt(req.query.limit, 10);
        const limit = Number.isFinite(requestedLimit)
            ? Math.min(Math.max(requestedLimit, 1), 100)
            : 100;
        const messages = await Message.find({ workspaceId: workspace._id })
            .populate("senderId", "name")
            .sort({ createdAt: -1 })
            .limit(limit);

        res.json(messages.reverse().map(messageResponse));
    } catch (error) {
        logger.error("Could not load discussion messages:", error);
        res.status(500).json({ message: "Unable to load discussion messages" });
    }
});

router.delete("/:workspaceId/messages/:messageId", async (req, res) => {
    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        if (!mongoose.isValidObjectId(req.params.messageId)) {
            return res.status(404).json({ message: "Message not found" });
        }

        const message = await Message.findOne({
            _id: req.params.messageId,
            workspaceId: workspace._id
        });

        if (!message) {
            return res.status(404).json({ message: "Message not found" });
        }

        if (message.senderId.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You can only delete your own messages"
            });
        }

        await message.deleteOne();
        req.app.get("io")
            .to(workspace._id.toString())
            .emit("workspace:messageDeleted", {
                workspaceId: workspace._id.toString(),
                messageId: message._id.toString()
            });

        res.json({ message: "Message deleted" });
    } catch (error) {
        logger.error("Could not delete discussion message:", error);
        res.status(500).json({ message: "Unable to delete message" });
    }
});

router.post("/:workspaceId/members", async (req, res) => {
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
        return res.status(400).json({ message: "Member email is required" });
    }

    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        if (workspace.ownerId.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the workspace owner can add members"
            });
        }

        const user = await User.findOne({ email }).select("_id");
        if (!user) {
            return res.status(404).json({
                message: "No registered user found with that email"
            });
        }

        await Workspace.updateOne(
            { _id: workspace._id },
            { $addToSet: { members: user._id } }
        );

        const updatedWorkspace = await Workspace.findById(workspace._id)
            .populate("ownerId", "name email")
            .populate("members", "name email");

        res.json(workspaceResponse(updatedWorkspace));
    } catch (error) {
        logger.error("Could not add workspace member:", error);
        res.status(500).json({ message: "Unable to add workspace member" });
    }
});

router.get("/:workspaceId", async (req, res) => {
    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        await workspace.populate("ownerId", "name email");
        await workspace.populate("members", "name email");
        res.json(workspaceResponse(workspace));
    } catch (error) {
        logger.error("Could not load workspace:", error);
        res.status(500).json({ message: "Unable to load workspace" });
    }
});

router.put("/:workspaceId", async (req, res) => {
    const updates = {};
    if (req.body.name !== undefined) {
        if (typeof req.body.name !== "string" || !req.body.name.trim()) {
            return res.status(400).json({ message: "Workspace name is required" });
        }
        updates.name = req.body.name.trim();
    }
    if (req.body.description !== undefined) {
        if (typeof req.body.description !== "string") {
            return res.status(400).json({ message: "Invalid workspace description" });
        }
        updates.description = req.body.description.trim();
    }

    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }
        if (workspace.ownerId.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the workspace owner can update this workspace"
            });
        }

        Object.assign(workspace, updates);
        await workspace.save();
        await workspace.populate("ownerId", "name email");
        await workspace.populate("members", "name email");
        res.json(workspaceResponse(workspace));
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        logger.error("Could not update workspace:", error);
        res.status(500).json({ message: "Unable to update workspace" });
    }
});

router.delete("/:workspaceId", async (req, res) => {
    try {
        const workspace = await findMemberWorkspace(
            req.params.workspaceId,
            req.user.id
        );

        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }
        if (workspace.ownerId.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the workspace owner can delete this workspace"
            });
        }

        await Message.deleteMany({ workspaceId: workspace._id });
        await workspace.deleteOne();
        res.json({ message: "Workspace deleted successfully" });
    } catch (error) {
        logger.error("Could not delete workspace:", error);
        res.status(500).json({ message: "Unable to delete workspace" });
    }
});

export default router;
