import { SERVER_URL } from "../config";

import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import type { Apartment } from "../types/Apartment";

import {
  getFavorites,
  removeFavorite as removeFavoriteApi,
} from "../api/favoritesApi";

function FavoritesPage() {
  const [apartments, setApartments] = useState<Apartment[]>([]);

  const navigate = useNavigate();

  useEffect(() => {
    async function loadFavorites() {
      try {
        const data = await getFavorites();

        setApartments(data);
      } catch (error) {
        console.log(error);
      }
    }

    loadFavorites();
  }, []);

  async function removeFavorite(apartmentId: number) {
    try {
      await removeFavoriteApi(apartmentId);

      setApartments(apartments.filter((apt) => apt.id !== apartmentId));
    } catch (error) {
      console.log(error);
    }
  }

  return (
    <div style={{ padding: 100 }}>
      <h1>Избранное</h1>

      {apartments.map((apt) => (
        <div
          key={apt.id}
          onClick={() => navigate(`/apartment/${apt.id}`)}
          style={{
            border: "1px solid #ccc",
            borderRadius: 20,
            padding: 20,
            marginBottom: 20,
            cursor: "pointer",
          }}
        >
          {apt.image && (
            <img
              src={`${SERVER_URL}${apt.image}`}
              alt={apt.title}
              style={{
                width: 300,
                height: 200,
                objectFit: "cover",
                borderRadius: 20,
              }}
            />
          )}

          <h2>{apt.title}</h2>

          <p>{apt.price} ₽</p>

          <button
            onClick={(e) => {
              e.stopPropagation();

              removeFavorite(apt.id);
            }}
          >
            Удалить из избранного
          </button>
        </div>
      ))}
    </div>
  );
}

export default FavoritesPage;
