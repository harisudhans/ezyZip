
import { io } from "socket.io-client";

const socketUrl = (
  import.meta.env.VITE_SOCKET_URL || "https://ezyzip.onrender.com"
).replace(/\/$/, "");

const socket = io(socketUrl, {
    autoConnect: false
});

export default socket;
