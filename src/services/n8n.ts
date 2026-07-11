import { SuggestedActionItem } from "../types";
const backendBaseUrl = "";

// Use backend proxy to avoid browser CORS/network issues. Backend route: /api/n8n/suggest
const N8N_PROXY = backendBaseUrl + "/api/n8n/suggest";

export type PayloadAgenda = {
  id?: string;
  title: string;
  comments?: string;
  discussion?: string;
  responses?: string;
  resolution?: string;
};

export type PayloadDocument = {
  id?: string;
  title: string;
  description?: string;
};

export type MeetingPayload = {
  title?: string;
  startTime?: string | null;
  endTime?: string | null;
  venue?: string;
  reference?: string;
  summary?: string;
  attendees?: { id: string; name: string }[];
  groupIds?: string[];
  groups?: { id: string; name: string }[];
  agendas?: PayloadAgenda[];
  documents?: PayloadDocument[];
};

export async function suggestActionItemsForMeeting(
  meeting: MeetingPayload,
  options?: {
    signal?: AbortSignal;
    timeoutMs?: number;
    onItem?: (item: SuggestedActionItem) => void; // 👈 callback for each item
  },
): Promise<SuggestedActionItem[]> {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  console.log("Calling the backend n8n proxy");
  const resp = await fetch(`${N8N_PROXY}`, {
    method: "POST",
    headers,
    body: JSON.stringify(meeting),
    signal: options?.signal,
  });
  console.log("The response from the backend n8n proxy is this", resp);
  if (!resp.body) {
    console.error("No response body from /suggest");
    return [];
  }

  const reader = resp.body.getReader();
  console.log("The reader from the backend n8n proxy is this", reader);
  const decoder = new TextDecoder();
  console.log("The decoder from the backend n8n proxy is this", decoder);
  let buffer = "";
  const collected: SuggestedActionItem[] = [];

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    buffer += chunk;

    // Handle SSE messages
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      if (!part.startsWith("data:")) continue;
      const data = part.replace(/^data:\s*/, "").trim();
      if (data === "[DONE]") continue;

      try {
        console.log("the data from backend is this", data);
        const parsed = JSON.parse(data) as SuggestedActionItem;
        // basic validation: skip empty descriptions
        console.log("the parsed is this", parsed);
        if (
          !parsed ||
          !parsed.description ||
          !String(parsed.description).trim()
        ) {
          // Surface backend errors (e.g. 503 busy) sent as SSE data frames
          if ((parsed as any)?.error) {
            throw new Error((parsed as any).error as string);
          }
          continue;
        }
        collected.push(parsed);
        if (options?.onItem) options.onItem(parsed);
      } catch (error) {
        // ignore invalid json fragment for this event
        console.log("the error in frontend parsing is this", error);
      }
    }
  }

  return collected;
}
