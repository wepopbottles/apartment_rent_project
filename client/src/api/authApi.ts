import { apiFetch } from "./api";

export async function login(
  email: string,
  password: string
) {
  const response =
    await apiFetch(
      "/login",
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

  return response.json();
}

export async function register(
  email: string,
  password: string
) {
  const response =
    await apiFetch(
      "/register",
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

  return response.json();
}

