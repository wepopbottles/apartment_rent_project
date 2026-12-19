export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL?.trim().replace(/\/+$/, "") ||
  "http://127.0.0.1:5001";
