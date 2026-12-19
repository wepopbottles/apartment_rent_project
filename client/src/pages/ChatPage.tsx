import { SERVER_URL } from "../config";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const socket = io(SERVER_URL);

function ChatPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const userId = user?.id;

  const [messages, setMessages] = useState<any[]>([]);

  const [text, setText] = useState("");

  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  const [typingUser, setTypingUser] = useState("");

  useEffect(() => {
    if (!id || !token) return;

    let active = true;
    fetch(`${SERVER_URL}/messages/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (active) setMessages(data);
      })
      .catch((err) => console.log(err));

    socket.emit("join_room", String(id));

    if (userId != null) {
      socket.emit("register_user", userId);
    }

    socket.on("receive_message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    socket.on("online_users", (users) => {
      setOnlineUsers(users);
    });

    socket.on("user_typing", (data) => {
      setTypingUser(data.email);

      setTimeout(() => {
        setTypingUser("");
      }, 2000);
    });

    return () => {
      active = false;
      socket.off("receive_message");
      socket.off("online_users");
      socket.off("user_typing");
    };
  }, [id, token, userId]);

  async function sendMessage() {
    if (!text || !token || !id) return;

    try {
      const response = await fetch(`${SERVER_URL}/messages`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          apartmentId: Number(id),
          text,
        }),
      });

      const data = await response.json();

      socket.emit("send_message", {
        ...data,
        room: id,
      });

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

          socket.emit("typing", {
            room: id,
            email: user.email,
          });
        }}
        placeholder="Сообщение"
      />

      <button onClick={sendMessage}>Отправить</button>
    </div>
  );
}

export default ChatPage;
