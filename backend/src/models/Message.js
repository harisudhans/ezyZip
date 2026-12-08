import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
        index: true
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 2000
    }
}, {
    timestamps: true
});

messageSchema.index({ workspaceId: 1, createdAt: -1 });

const Message = mongoose.model("Message", messageSchema, "messages");

export default Message;
