import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import { loadChatHistory, saveChatMessage } from "../api/chatApi";
import {
  broadcastChatMessage,
  notifyChatTyping,
  subscribeToChat,
} from "../api/chatSocket";
import type { ChatMessage } from "../types/ChatMessage";

function ChatPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const userId = user?.id;

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [text, setText] = useState("");

  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  const [typingUser, setTypingUser] = useState("");

  useEffect(() => {
    if (!id || !token) return;

    let active = true;
    loadChatHistory(id, token)
      .then((data) => {
        if (active) setMessages(data);
      })
      .catch((err) => console.log(err));

    const unsubscribe = subscribeToChat(id, userId, {
      onMessage: (message) => setMessages((prev) => [...prev, message]),
      onOnlineUsers: setOnlineUsers,
      onTyping: ({ email }) => {
        setTypingUser(email);
        setTimeout(() => setTypingUser(""), 2000);
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [id, token, userId]);

  async function sendMessage() {
    if (!text || !token || !id) return;

    try {
      const message = await saveChatMessage(id, token, text);
      broadcastChatMessage(id, message);
      setText("");
    } catch (error) {
      console.log(error);
    }
  }

  return (
    <div style={{ padding: 40 }}>
      <h1>Чат</h1>

      <div
        style={{
          border: "1px solid #ccc",
          borderRadius: 20,
          padding: 20,
          height: 400,
          overflowY: "auto",
          marginBottom: 20,
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              marginBottom: 20,
            }}
          >
            <strong>
              {msg.email}

              {onlineUsers.includes(String(msg.sender_id)) && " 🟢"}
            </strong>

            <p>{msg.text}</p>
          </div>
        ))}
      </div>

      {typingUser && <p>{typingUser} печатает...</p>}

      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);

          if (!user) return;

          notifyChatTyping(id, user.email);
        }}
        placeholder="Сообщение"
      />

      <button onClick={sendMessage}>Отправить</button>
    </div>
  );
}

export default ChatPage;
