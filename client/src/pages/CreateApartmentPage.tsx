import { SERVER_URL } from "../config";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function CreateApartmentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [rooms, setRooms] = useState("");
  const [area, setArea] = useState("");
  const [floor, setFloor] = useState("");
  const [image, setImage] = useState<File | null>(null);

  async function getCoordinates(address: string) {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`,
    );
    const data = await res.json();

    if (!data.length) return null;

    return {
      lat: Number(data[0].lat),
      lng: Number(data[0].lon),
    };
  }

  async function handleSubmit() {
    if (!title || !price || !address) return;

    const coords = await getCoordinates(address);
    if (!coords) {
      alert("Адрес не найден");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("price", price);
    formData.append("address", address);
    formData.append("description", description);
    formData.append("rooms", rooms);
    formData.append("area", area);
    formData.append("floor", floor);
    formData.append("lat", String(coords.lat));
    formData.append("lng", String(coords.lng));

    if (image) formData.append("image", image);

    const res = await fetch(`${SERVER_URL}/apartments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: formData,
    });

    if (res.ok) {
      alert("Объявление создано");
      navigate("/my-apartments");
    } else {
      alert("Ошибка при создании");
    }
  }

  return (
    <div style={{ padding: 50 }}>
      <h2>Разместить объявление</h2>

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Название"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Цена"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <br />
      <br />

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Адрес"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
      <br />
      <br />

      <textarea
        placeholder="Описание"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <br />
      <br />

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Комнаты"
        value={rooms}
        onChange={(e) => setRooms(e.target.value)}
      />
      <br />
      <br />

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Площадь м²"
        value={area}
        onChange={(e) => setArea(e.target.value)}
      />
      <br />
      <br />

      <input
        className="w-full mb-2 p-2 border rounded-lg focus:outline-none focus:ring"
        placeholder="Этаж"
        value={floor}
        onChange={(e) => setFloor(e.target.value)}
      />
      <br />
      <br />

      <input
        className="w-full mb-2"
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (e.target.files?.[0]) {
            setImage(e.target.files[0]);
          }
        }}
      />

      <br />
      <br />

      <button onClick={handleSubmit}>Опубликовать</button>
    </div>
  );
}
