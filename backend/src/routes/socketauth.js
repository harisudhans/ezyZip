import jwt from "jsonwebtoken";
import User from "../models/User.js";


const socketAuth = async (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token || !process.env.JWT_SECRET) {
        return next(new Error("Authentication error"));
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.id).select("name email role");
        if (!user) {
            return next(new Error("Authentication error"));
        }

        socket.data.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };
        next();
    } catch {
        next(new Error("Authentication error"));
    }
};
export default socketAuth;