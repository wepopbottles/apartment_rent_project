import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { io } from "socket.io-client";
import { useEffect, useState } from "react";

const socket = io("http://127.0.0.1:5001");

function Navbar() {
  const [notifications, setNotifications] = useState<
    { message: string; apartmentId: number }[]
  >([]);
  const { token, user, logout } = useAuth();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    let user = null;

    try {
      user =
        storedUser && storedUser !== "undefined"
          ? JSON.parse(storedUser)
          : null;
    } catch {
      user = null;
    }

    if (user) {
      socket.emit("register_user", user.id);
    }

    const handler = (data: any) => {
      setNotifications((prev) => [
        ...prev,
        {
          message: data.message,
          apartmentId: data.apartmentId, // 👈 важно
        },
      ]);
    };

    socket.on("new_notification", handler);

    return () => {
      socket.off("new_notification", handler);
    };
  }, []);
  return (
    <div
      style={{
        height: 70,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 110px",
        borderBottom: "1px solid #ddd",
      }}
    >
      <h2>Apartment Rent</h2>

      <div style={{ display: "flex", gap: 20 }}>
        <Link to="/">Главная</Link>

        {!token ? (
          <>
            <Link to="/login">Login</Link>

            <Link to="/register">Register</Link>
          </>
        ) : (
          <>
            <Link to="/profile">Мой профиль</Link>

            <Link to="/my-apartments">Мои объявления</Link>

            <Link to="/favorites">Избранное</Link>

            <span>{user?.email}</span>

            <Link to="/messages">Сообщения</Link>

            <div style={{ position: "relative" }}>
              🔔
              {notifications.length > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -5,
                    right: -10,
                    background: "red",
                    color: "white",
                    borderRadius: "50%",
                    fontSize: 12,
                    padding: "2px 6px",
                  }}
                >
                  {notifications.length}
                </span>
              )}
            </div>

            <button onClick={logout}>Logout</button>
          </>
        )}
      </div>
    </div>
  );
}

export default Navbar;
