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
  }
): Promise<SuggestedActionItem[]> {
  const resp = await fetch(`${N8N_PROXY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(meeting),
    signal: options?.signal,
  });

  if (!resp.body) {
    console.error("No response body from /suggest");
    return [];
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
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
        const cleaned = data
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .replace(/\\n/g, "")
          .replace(/\r/g, "")
          .trim();
        const parsed = JSON.parse(cleaned) as SuggestedActionItem;
        // basic validation: skip empty descriptions
        if (
          !parsed ||
          !parsed.description ||
          !String(parsed.description).trim()
        ) {
          continue;
        }
        collected.push(parsed);
        if (options?.onItem) options.onItem(parsed);
      } catch {
        // ignore invalid json fragment for this event
      }
    }
  }

  return collected;
}
