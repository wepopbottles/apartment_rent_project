// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";

const { io } = vi.hoisted(() => ({ io: vi.fn() }));
vi.mock("socket.io-client", () => ({ io }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  io.mockClear();
});

it.each([
  ["", "http://127.0.0.1:5001"],
  ["https://api.example.test/", "https://api.example.test"],
])("uses one HTTP and Socket.IO address for config %j", async (setting, origin) => {
  vi.resetModules();
  vi.stubEnv("VITE_SERVER_URL", setting);
  const fetchMock = vi.fn(async () => Response.json([]));
  vi.stubGlobal("fetch", fetchMock);

  const { apiFetch } = await import("../src/api/api");
  await import("../src/components/Navbar");
  await import("../src/pages/ChatPage");
  await apiFetch("/apartments");

  expect(fetchMock).toHaveBeenCalledWith(
    `${origin}/apartments`,
    expect.any(Object),
  );
  expect(io.mock.calls).toEqual([[origin], [origin]]);
});
