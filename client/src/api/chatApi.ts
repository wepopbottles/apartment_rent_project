import { SERVER_URL } from "../config";
import type { ChatMessage } from "../types/ChatMessage";

export async function loadChatHistory(
  room: string,
  token: string,
): Promise<ChatMessage[]> {
  const response = await fetch(`${SERVER_URL}/messages/${room}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.json();
}

export async function saveChatMessage(
  room: string,
  token: string,
  text: string,
): Promise<ChatMessage> {
  const response = await fetch(`${SERVER_URL}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ apartmentId: Number(room), text }),
  });
  return response.json();
}
