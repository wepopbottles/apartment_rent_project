import { apiFetch } from "./api";
import type { Apartment } from "../types/Apartment";

export async function getFavorites(): Promise<Apartment[]> {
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
