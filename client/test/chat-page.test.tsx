// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ChatPage from "../src/pages/ChatPage";

const { auth, socket } = vi.hoisted(() => ({
  auth: {
    token: "chat-token",
    user: null as { id: number; email: string } | null,
  },
  socket: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

vi.mock("../src/context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("socket.io-client", () => ({ io: () => socket }));
vi.mock("react-router-dom", () => ({ useParams: () => ({ id: "12" }) }));

const fetchMock = vi.fn<typeof fetch>();
const savedMessage = {
  id: 8,
  email: "tenant@example.com",
  sender_id: 42,
  text: "Когда можно посмотреть квартиру?",
};
const events = ["receive_message", "online_users", "user_typing"];

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { id: 42, email: savedMessage.email };
  fetchMock.mockReset().mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function renderChat() {
  await act(async () => root.render(<ChatPage />));
}

function emissions(event: string) {
  return socket.emit.mock.calls.filter(([name]) => name === event);
}

async function submitMessage() {
  const input = container.querySelector("input")!;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, savedMessage.text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => container.querySelector("button")!.click());
  return input;
}

it("loads and displays room history with exactly one authenticated request", async () => {
  fetchMock.mockResolvedValueOnce(Response.json([savedMessage]));
  await renderChat();
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/\/messages\/12$/),
    { headers: { Authorization: "Bearer chat-token" } },
  );
  expect(container.textContent).toContain(savedMessage.text);
});

it("joins the selected room exactly once", async () => {
  await renderChat();
  expect(emissions("join_room")).toEqual([["join_room", "12"]]);
});

it("registers the current user exactly once", async () => {
  await renderChat();
  expect(emissions("register_user")).toEqual([["register_user", 42]]);
});

it("does not register an absent user", async () => {
  auth.user = null;
  await renderChat();
  expect(emissions("register_user")).toHaveLength(0);
  expect(emissions("join_room")).toHaveLength(1);
});

it("subscribes exactly once to each chat event", async () => {
  await renderChat();
  expect(socket.on.mock.calls).toEqual(
    events.map((event) => [event, expect.any(Function)]),
  );
});

it("unsubscribes exactly once from each event when the chat closes", async () => {
  await renderChat();
  expect(socket.off).not.toHaveBeenCalled();
  await act(async () => root.render(null));
  expect(socket.off.mock.calls).toEqual(events.map((event) => [event]));
});

it("saves once and broadcasts once after the response is decoded", async () => {
  const decode = vi.fn(async () => {
    expect(emissions("send_message")).toHaveLength(0);
    return savedMessage;
  });
  await renderChat();
  fetchMock.mockClear().mockResolvedValueOnce({ json: decode } as unknown as Response);
  const input = await submitMessage();

  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/\/messages$/),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer chat-token" },
      body: JSON.stringify({ apartmentId: 12, text: savedMessage.text }),
    },
  );
  expect(decode).toHaveBeenCalledTimes(1);
  expect(emissions("send_message")).toEqual([
    ["send_message", { ...savedMessage, room: "12" }],
  ]);
  expect(input.value).toBe("");
});

it("makes one save attempt and emits nothing when the request rejects", async () => {
  const failure = new Error("network unavailable");
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  await renderChat();
  fetchMock.mockClear().mockRejectedValueOnce(failure);
  const input = await submitMessage();

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(emissions("send_message")).toHaveLength(0);
  expect(input.value).toBe(savedMessage.text);
  expect(log).toHaveBeenCalledExactlyOnceWith(failure);
});
