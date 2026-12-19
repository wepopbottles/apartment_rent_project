import { SERVER_URL } from "../config";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { Apartment } from "../types/Apartment";

type User = {
  id: number;
  email: string;
};

function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);

  const [myApartments, setMyApartments] = useState<Apartment[]>([]);

  const [favoritesCount, setFavoritesCount] = useState(0);

  const [totalViews, setTotalViews] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    loadProfile();
    loadMyApartments();
    loadFavorites();
  }, []);

  async function loadProfile() {
    try {
      const response = await fetch(`${SERVER_URL}/profile`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      setUser(data);
    } catch (error) {
      console.log(error);
    }
  }

  async function loadMyApartments() {
    try {
      const response = await fetch(`${SERVER_URL}/my-apartments`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      setMyApartments(data);

      const views = data.reduce(
        (sum: number, apartment: Apartment) => sum + (apartment.views || 0),
        0,
      );

      setTotalViews(views);
    } catch (error) {
      console.log(error);
    }
  }

  async function loadFavorites() {
    try {
      const response = await fetch(`${SERVER_URL}/favorites`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await response.json();

      setFavoritesCount(data.length);
    } catch (error) {
      console.log(error);
    }
  }

  return (
    <div
      style={{
        padding: 40,
        maxWidth: 900,
        margin: "0 auto",
      }}
    >
      <h1>Профиль</h1>

      {user && (
        <>
          <p>
            <strong>ID:</strong> {user.id}
          </p>

          <p>
            <strong>Email:</strong> {user.email}
          </p>
        </>
      )}

      <hr />

      <h2>Статистика</h2>

      <p>Моих объявлений: {myApartments.length}</p>

      <p>Всего просмотров: {totalViews}</p>

      <p>Избранных квартир: {favoritesCount}</p>

      <button onClick={() => navigate("/favorites")}>Открыть избранное</button>

      <button onClick={() => navigate("/create-apartment")}>
        + Разместить объявление
      </button>

      <hr />

      <h2>Мои объявления</h2>

      {myApartments.length === 0 && <p>У вас пока нет объявлений</p>}

      {myApartments.map((apt) => (
        <div
          key={apt.id}
          onClick={() => navigate(`/apartment/${apt.id}`)}
          style={{
            border: "1px solid #ccc",
            borderRadius: 10,
            padding: 15,
            marginBottom: 15,
            cursor: "pointer",
          }}
        >
          <h3>{apt.title}</h3>

          <p>{apt.price} ₽</p>
        </div>
      ))}
    </div>
  );
}

export default ProfilePage;
