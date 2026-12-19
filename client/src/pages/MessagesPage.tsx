import { SERVER_URL } from "../config";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type Dialog = {
  apartment_id: number;
  apartment_title: string;
  last_message: string;
  created_at: string;
  with_user: string;
};

function MessagesPage() {
  const navigate = useNavigate();
  const [dialogs, setDialogs] = useState<Dialog[]>([]);

  useEffect(() => {
    fetch(`${SERVER_URL}/dialogs`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setDialogs(data);
      })
      .catch(console.log);
  }, []);

  return (
    <div style={{ padding: 40 }}>
      <h1>Сообщения</h1>

      {dialogs.map((dialog) => (
        <div
          key={dialog.apartment_id}
          onClick={() => navigate(`/chat/${dialog.apartment_id}`)}
          style={{
            border: "1px solid #ccc",
            padding: 15,
            marginBottom: 10,
            borderRadius: 10,
            cursor: "pointer",
          }}
        >
          <div>
            <b>{dialog.apartment_title}</b>
            <p style={{ fontSize: 12, opacity: 0.7 }}>{dialog.last_message}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default MessagesPage;
