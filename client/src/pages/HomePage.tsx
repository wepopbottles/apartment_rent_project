import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useRef, useState, useEffect } from "react";
import type { Map } from "leaflet";

import ApartmentCard from "../components/ApartmentCard";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import type { Apartment } from "../types/Apartment";
import { loadApartments } from "../api/apartmentsApi";
import "./HomePage.css";

/* ================= MAP EVENTS ================= */

function MapEvents({ setBounds }: any) {
  useMapEvents({
    moveend: (e) => setBounds(e.target.getBounds()),
    zoomend: (e) => setBounds(e.target.getBounds()),
  });

  return null;
}

function InitBounds({ setBounds }: any) {
  const map = useMap();

  useEffect(() => {
    setBounds(map.getBounds());
  }, [map, setBounds]);

  return null;
}

/* ================= PAGE ================= */

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const mapRef = useRef<Map | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [rooms, setRooms] = useState("");

  const [bounds, setBounds] = useState<any>(null);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [selectedApartment, setSelectedApartment] = useState<Apartment | null>(
    null,
  );

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

        let boundsQuery = "";

        if (bounds) {
          boundsQuery =
            `&north=${bounds.getNorth()}` +
            `&south=${bounds.getSouth()}` +
            `&east=${bounds.getEast()}` +
            `&west=${bounds.getWest()}`;
        }

        const data = await loadApartments(
          `?search=${search}&minPrice=${minPrice}&maxPrice=${maxPrice}&rooms=${rooms}&page=${page}${boundsQuery}`,
        );

        if (data.length === 0) setHasMore(false);

        if (page === 1) {
          setApartments(data);
        } else {
          setApartments((prev) => {
            const merged = [...prev, ...data];
            return merged.filter(
              (a, i, self) => i === self.findIndex((x) => x.id === a.id),
            );
          });
        }
      } catch (e) {
        console.log(e);
        setError("Ошибка загрузки");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [search, minPrice, maxPrice, rooms, page, bounds]);

  /* ================= INIT BOUNDS ================= */

  useEffect(() => {
    setPage(1);
    setHasMore(true);
  }, [search, minPrice, maxPrice, rooms, bounds]);

  /* ================= SELECTED APARTMENT ================= */

  useEffect(() => {
    if (selectedApartment) {
      mapRef.current?.flyTo([selectedApartment.lat, selectedApartment.lng]);
    }
  }, [selectedApartment]);

  /* ================= SCROLL ================= */

  useEffect(() => {
    function handleScroll() {
      const bottom =
        window.innerHeight + window.scrollY >= document.body.offsetHeight - 200;

      if (bottom && !loading && hasMore) {
        setPage((p) => p + 1);
      }
    }

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loading, hasMore]);

  useEffect(() => {
    if (!user) return;

    async function loadFavorites() {
      try {
        const res = await fetch("http://127.0.0.1:5001/favorites", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        const data = await res.json();

        setFavorites(data.map((a: any) => a.id));

        console.log("FAVORITES RAW:", data);
      } catch (e) {
        console.log(e);
      }
    }

    loadFavorites();
  }, [user]);

  async function addToFavorites(apartmentId: number) {
    await fetch(`http://127.0.0.1:5001/favorites/${apartmentId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    setFavorites((prev) => [...prev, apartmentId]);
  }

  async function removeFromFavorites(apartmentId: number) {
    await fetch(`http://127.0.0.1:5001/favorites/${apartmentId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    setFavorites((prev) => prev.filter((id) => id !== apartmentId));
  }

  /* ================= UI ================= */

  return (
    <div className="page-wrapper page">
      {/* LEFT PANEL */}
      <div className="sidebar">
        <h3>Фильтры</h3>

        <input
          className="input"
          placeholder="Поиск"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <input
          className="input"
          placeholder="Цена от"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />

        <input
          className="input"
          placeholder="Цена до"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />

        <input
          className="input"
          placeholder="Комнат"
          value={rooms}
          onChange={(e) => setRooms(e.target.value)}
        />

        <hr />

        {loading && <p>Загрузка...</p>}
        {error && <p className="error">{error}</p>}

        <h3>Квартиры</h3>

        {apartments.map((apt) => (
          <ApartmentCard
            key={apt.id}
            apartment={apt}
            user={user}
            favorites={favorites}
            onOpen={() => {
              setSelectedApartment(apt);
              navigate(`/apartment/${apt.id}`);
            }}
            onDelete={() => {}}
            onAddFavorite={() => addToFavorites(apt.id)}
            onRemoveFavorite={() => removeFromFavorites(apt.id)}
          />
        ))}
      </div>

      {/* MAP */}
      <div className="map">
        <MapContainer
          center={[55.7558, 37.6173]}
          zoom={10}
          style={{ height: "100%", width: "100%" }}
          ref={mapRef}
        >
          <InitBounds setBounds={setBounds} />
          <MapEvents setBounds={setBounds} />

          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {apartments.map((apt) => (
            <Marker
              key={apt.id}
              position={[apt.lat, apt.lng]}
              eventHandlers={{
                click: () => {
                  setSelectedApartment(apt);
                  navigate(`/apartment/${apt.id}`);
                },
              }}
            >
              <Popup>
                <b>{apt.title}</b>
                <p>{apt.price} ₽</p>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default HomePage;
