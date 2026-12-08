import jwt from "jsonwebtoken";
import User from "../models/User.js";
import logger from "../config/logger.js";

const authenticate = async (req, res, next) => {
    const authorization = req.get("authorization") || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Authentication required" });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({ message: "JWT secret is not configured" });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    try {
        const user = await User.findById(payload.id).select("name email role");
        if (!user) {
            return res.status(401).json({ message: "User account not found" });
        }

        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };
        next();
    } catch (error) {
        logger.error("Authentication lookup failed:", error);
        res.status(500).json({ message: "Unable to authenticate user" });
    }
};

export default authenticate;
