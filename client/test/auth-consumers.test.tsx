// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Navbar from "../src/components/Navbar";
import ChatPage from "../src/pages/ChatPage";

const { auth, socket } = vi.hoisted(() => ({
  auth: {
    user: null as { id: number; email: string } | null,
    token: null as string | null,
    logout: vi.fn(),
  },
  socket: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

vi.mock("../src/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("socket.io-client", () => ({ io: () => socket }));
vi.mock("react-router-dom", () => ({
  Link: () => null,
  useParams: () => ({ id: "12" }),
}));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  auth.user = null;
  auth.token = null;
  socket.emit.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("registers notifications when a user logs in after Navbar mounts", async () => {
  await act(async () => root.render(<Navbar />));
  expect(socket.emit).not.toHaveBeenCalled();

  auth.user = { id: 42, email: "user@example.com" };
  auth.token = "context-token";
  await act(async () => root.render(<Navbar />));

  expect(socket.emit).toHaveBeenCalledWith("register_user", 42);
});

it("loads chat history with the token and user from context", async () => {
  auth.user = { id: 42, email: "user@example.com" };
  auth.token = "context-token";
  localStorage.setItem("token", "old-token");
  localStorage.setItem("user", JSON.stringify({ id: 7 }));
  const fetchMock = vi.fn(async () => Response.json([]));
  vi.stubGlobal("fetch", fetchMock);

  await act(async () => root.render(<ChatPage />));

  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining("/messages/12"),
    { headers: { Authorization: "Bearer context-token" } },
  );
  expect(socket.emit).toHaveBeenCalledWith("register_user", 42);
});
