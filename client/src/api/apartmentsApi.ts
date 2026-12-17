import { apiFetch } from "./api";

export async function getApartments(query: string) {
  return apiFetch(`/apartments${query}`);
}

export async function getApartment(id: string) {
  return apiFetch(`/apartments/${id}`);
}

export async function incrementViews(id: string) {
  await apiFetch(`/apartments/${id}/view`, {
    method: "POST",
  });
}

export async function deleteApartment(id: number) {
  return apiFetch(`/apartments/${id}`, {
    method: "DELETE",
  });
}

export async function loadApartments(params: string) {
  return apiFetch(`/apartments${params}`);
}
