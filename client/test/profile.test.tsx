// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import ProfilePage from "../src/pages/ProfilePage";

vi.mock("../src/context/AuthContext", () => ({
  useAuth: () => ({ user: { id: 42, email: "tenant@example.test" } }),
}));
vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));

it("shows the signed-in user and loads only the profile collections", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const fetchMock = vi.fn(async (url: string) => {
    switch (new URL(url).pathname) {
      case "/my-apartments":
        return Response.json([{ id: 1, title: "Квартира", views: 7 }]);
      case "/favorites":
        return Response.json([{ id: 2 }]);
      default:
        return new Response("Not found", { status: 404 });
    }
  });
  vi.stubGlobal("fetch", fetchMock);
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () => root.render(<ProfilePage />));
    expect(container.textContent).toContain("ID: 42");
    expect(container.textContent).toContain("tenant@example.test");
    expect(container.textContent).toContain("Всего просмотров: 7");
    expect(container.textContent).toContain("Избранных квартир: 1");
    expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname).sort())
      .toEqual(["/favorites", "/my-apartments"]);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
