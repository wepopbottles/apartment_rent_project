import { SERVER_URL } from "../config";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import { getApartment, incrementViews } from "../api/apartmentsApi";
import type { Apartment } from "../types/Apartment";

function ApartmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [apartment, setApartment] = useState<Apartment | null>(null);

  useEffect(() => {
    async function loadApartment() {
      await incrementViews(id!);

      const data = await getApartment(id!);

      setApartment(data);
    }

    loadApartment();
  }, [id]);

  if (!apartment) {
    return <h1>Loading...</h1>;
  }

  return (
    <div
      style={{
        maxWidth: 1000,
        margin: "0 auto",
        padding: 40,
      }}
    >
      <h1
        style={{
          marginBottom: 20,
        }}
      >
        {apartment.title}
      </h1>

      {apartment.image && (
        <img
          src={`${SERVER_URL}${apartment.image}`}
          alt={apartment.title}
          style={{
            width: "100%",
            height: 500,
            objectFit: "cover",
            borderRadius: 20,
            marginBottom: 30,
          }}
        />
      )}

      <h2
        style={{
          marginBottom: 20,
        }}
      >
        {apartment.price} ₽
      </h2>

      <button
        onClick={() => navigate(`/chat/${apartment.id}`)}
        style={{
          padding: "10px 20px",
          borderRadius: 10,
          border: "none",
          cursor: "pointer",
          marginBottom: 30,
        }}
      >
        Написать
      </button>

      <div
        style={{
          padding: 20,
          border: "1px solid #ddd",
          borderRadius: 20,
        }}
      >
        <h3>Информация</h3>

        <p>
          Адрес:
          {apartment.address}
        </p>

        <p>
          Комнат:
          {apartment.rooms}
        </p>

        <p>
          Площадь:
          {apartment.area} м²
        </p>

        <p>
          Этаж:
          {apartment.floor}
        </p>

        <p>Описание:</p>

        <p>{apartment.description}</p>

        <p>
          ID квартиры:
          {apartment.id}
        </p>

        <p>
          Координаты:
          {apartment.lat}, {apartment.lng}
        </p>

        <p>
          Владелец:
          {apartment.owner_id}
        </p>

        <p>👁 Просмотров: {apartment.views}</p>
      </div>
    </div>
  );
}

export default ApartmentPage;
