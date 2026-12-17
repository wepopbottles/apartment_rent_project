import { apiFetch } from "./api";

export async function getFavorites() {
  return apiFetch("/favorites");
}

export async function addFavorite(apartmentId: number) {
  return apiFetch(`/favorites/${apartmentId}`, {
    method: "POST",
  });
}

export async function removeFavorite(apartmentId: number) {
  return apiFetch(`/favorites/${apartmentId}`, {
    method: "DELETE",
  });
}
