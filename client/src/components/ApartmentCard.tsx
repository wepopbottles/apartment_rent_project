import { SERVER_URL } from "../config";

type Apartment = {
  id: number;
  title: string;
  price: number;
  image: string | null;
  owner_id: number;
  views: number;
};

type Props = {
  apartment: Apartment;
  user: any;
  favorites: number[];

  onOpen: () => void;
  onDelete: () => void;

  onAddFavorite: () => void;
  onRemoveFavorite: () => void;
};

function ApartmentCard({
  apartment,
  user,
  favorites,
  onOpen,
  onDelete,
  onAddFavorite,
  onRemoveFavorite,
}: Props) {
  return (
    <div
      onClick={onOpen}
      style={{
        padding: 10,
        marginBottom: 10,
        border: "1px solid #ccc",
        borderRadius: 8,
        cursor: "pointer",
      }}
    >
      <h3>{apartment.title}</h3>

      {apartment.image && (
        <img
          src={`${SERVER_URL}${apartment.image}`}
          alt={apartment.title}
          style={{
            width: "100%",
            height: 200,
            objectFit: "cover",
          }}
        />
      )}

      <p>{apartment.price} ₽</p>

      <p>👁 {apartment.views}</p>

      {user && (
        <button
          onClick={(e) => {
            e.stopPropagation();

            if (favorites.includes(apartment.id)) {
              onRemoveFavorite();
            } else {
              onAddFavorite();
            }
          }}
        >
          {favorites.includes(apartment.id) ? "❤️ Добавлено" : "🤍 В избранное"}
        </button>
      )}

      {user?.id === apartment.owner_id && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          Удалить
        </button>
      )}
    </div>
  );
}

export default ApartmentCard;
