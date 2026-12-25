import { io } from "socket.io-client";
import { SERVER_URL } from "../config";
import type { ChatMessage } from "../types/ChatMessage";

const socket = io(SERVER_URL);

interface ChatListeners {
  onMessage: (message: ChatMessage) => void;
  onOnlineUsers: (users: string[]) => void;
  onTyping: (data: { email: string }) => void;
}

export function subscribeToChat(
  room: string,
  userId: number | undefined,
  listeners: ChatListeners,
): () => void {
  socket.emit("join_room", room);
  if (userId != null) {
    socket.emit("register_user", userId);
  }

  socket.on("receive_message", listeners.onMessage);
  socket.on("online_users", listeners.onOnlineUsers);
  socket.on("user_typing", listeners.onTyping);

  return () => {
    socket.off("receive_message");
    socket.off("online_users");
    socket.off("user_typing");
  };
}

export function broadcastChatMessage(room: string, message: ChatMessage) {
  socket.emit("send_message", { ...message, room });
}

export function notifyChatTyping(room: string | undefined, email: string) {
  socket.emit("typing", { room, email });
}
