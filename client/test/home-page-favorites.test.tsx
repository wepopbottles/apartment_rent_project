// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "../src/pages/HomePage";

vi.mock("react-leaflet", () => ({
  MapContainer: () => null,
  TileLayer: () => null,
  Marker: () => null,
  Popup: () => null,
  useMapEvents: () => null,
  useMap: () => null,
}));

vi.mock("../src/context/AuthContext", () => {
  const user = { id: 42 };
  return { useAuth: () => ({ user }) };
});

vi.mock("react-router-dom", () => ({ useNavigate: () => () => {} }));

const apartments = [
  { id: 1, title: "Первая квартира", price: 2000, views: 0 },
  { id: 2, title: "Вторая квартира", price: 3000, views: 0 },
];

describe("HomePage favorites", () => {
  let container: HTMLDivElement;
  let root: Root;
  let allowMutation: boolean;
  let requests: Array<{ method: string; path: string; authorization: string | null }>;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    localStorage.setItem("token", "test-token");
    allowMutation = true;
    requests = [];
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal("fetch", vi.fn(async (url: string, options: RequestInit = {}) => {
      const { pathname: path } = new URL(url);
      const method = options.method ?? "GET";
      if (path === "/apartments") return Response.json(apartments);

      requests.push({
        method,
        path,
        authorization: new Headers(options.headers).get("Authorization"),
      });
      if (method === "GET" && path === "/favorites") {
        return Response.json([apartments[0]]);
      }
      if ((method === "POST" || method === "DELETE") && path.startsWith("/favorites/")) {
        return allowMutation
          ? Response.json({ message: "OK" })
          : Response.json({ error: "Server error" }, { status: 500 });
      }
      throw new Error(`Unexpected request: ${method} ${path}`);
    }));
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function favoriteButtons() {
    return [...container.querySelectorAll("button")];
  }

  function labels() {
    return favoriteButtons().map((button) => button.textContent);
  }

  it("loads favorites, adds an apartment and removes a favorite", async () => {
    await act(async () => root.render(<HomePage />));
    expect(labels()).toEqual(["❤️ Добавлено", "🤍 В избранное"]);

    await act(async () => favoriteButtons()[1].click());
    expect(labels()).toEqual(["❤️ Добавлено", "❤️ Добавлено"]);

    await act(async () => favoriteButtons()[0].click());
    expect(labels()).toEqual(["🤍 В избранное", "❤️ Добавлено"]);
    expect(requests).toEqual([
      { method: "GET", path: "/favorites", authorization: "Bearer test-token" },
      { method: "POST", path: "/favorites/2", authorization: "Bearer test-token" },
      { method: "DELETE", path: "/favorites/1", authorization: "Bearer test-token" },
    ]);
  });

  it("keeps the existing labels when adding or removing a favorite fails", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    await act(async () => root.render(<HomePage />));
    allowMutation = false;

    await act(async () => favoriteButtons()[1].click());
    expect(labels()).toEqual(["❤️ Добавлено", "🤍 В избранное"]);

    await act(async () => favoriteButtons()[0].click());
    expect(labels()).toEqual(["❤️ Добавлено", "🤍 В избранное"]);
  });
});
