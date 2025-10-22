import { User, Group, SuggestedActionItem } from "../types";
import axios from "axios";
import { authFetch } from "./api";
const backendBaseUrl = "";

// Use backend proxy to avoid browser CORS/network issues. Backend route: /api/n8n/suggest
const N8N_PROXY = backendBaseUrl + "/api/n8n/suggest";

type RawSuggestion = {
  meetingId?: string;
  description: string;
  assignees: { id: string; name: string }[];
  deadline: string;
  priority: "low" | "medium" | "high" | "critical";
};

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

async function fetchGroupsFromBackend(): Promise<Group[]> {
  try {
    const r = await authFetch("/api/groups");
    if (!r.ok) {
      // console.error("Failed to fetch groups from backend:", r.status);
      return [];
    }
    const data = (await r.json()) as Group[];
    return Array.isArray(data) ? data : [];
  } catch {
    // console.error("Failed to fetch groups from backend", err);
    return [];
  }
}

/**
 * Build payload expected by n8n, expand groups to user id+name.
 * Returns an array of suggested items from n8n.
 */
export async function suggestActionItemsForMeeting(
  meeting: MeetingPayload,
  options?: { signal?: AbortSignal; timeoutMs?: number }
): Promise<SuggestedActionItem[]> {
  const payload: MeetingPayload = {
    title: meeting.title,
    startTime: meeting.startTime ?? null,
    endTime: meeting.endTime ?? null,
    venue: meeting.venue,
    reference: meeting.reference,
    summary: meeting.summary,
    attendees: meeting.attendees ?? [],
    groupIds: meeting.groupIds,
    groups: meeting.groups,
    agendas: meeting.agendas,
    documents: meeting.documents,
  };

  const groupIds: string[] = [];
  if (Array.isArray(meeting.groupIds) && meeting.groupIds.length)
    groupIds.push(...meeting.groupIds);
  if (Array.isArray(meeting.groups) && meeting.groups.length)
    meeting.groups.forEach(
      (g) =>
        g &&
        (g as { id?: string }).id &&
        groupIds.push((g as { id: string }).id)
    );

  if (groupIds.length) {
    const groups = await fetchGroupsFromBackend();
    const userMap = new Map<string, { id: string; name: string }>();
    groups.forEach((g: Group) => {
      if (!g || !g.id || !Array.isArray(g.users)) return;
      if (!groupIds.includes(g.id)) return;
      g.users.forEach((u: User) => {
        if (u && u.id) userMap.set(u.id, { id: u.id, name: u.name });
      });
    });

    // Merge attendees + group users (remove duplicates)
    const merged = new Map<string, { id: string; name: string }>();
    (payload.attendees ?? []).forEach((a) => {
      if (a && a.id) merged.set(a.id, { id: a.id, name: a.name });
    });
    Array.from(userMap.values()).forEach((u) => merged.set(u.id, u));
    payload.attendees = Array.from(merged.values());
  }
  // console.log("Sending payload to n8n:", payload);
  // Use axios with timeout and handle network/CORS errors gracefully
  let axiosRespData: unknown = null;
  try {
    // console.log("Sending request to n8n proxy:", payload);
    const r = await axios.post(N8N_PROXY, payload, {
      signal: options?.signal,
      timeout: options?.timeoutMs,
    });
    axiosRespData = r.data;
    // console.log("n8n proxy status:", r.status);
    // console.log("n8n proxy response body (data):", axiosRespData);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (err: any) {
    // Improve logging for network/CORS errors
    if (axios.isCancel && axios.isCancel(err)) {
      // console.warn("n8n suggestion request was cancelled");
      return [];
    }
    // console.error("Failed to call n8n webhook via proxy", err?.message || err);
    if (err?.config) console.error("axios config:", err.config);
    if (err?.request)
      // console.error(
      //   "axios request made but no response (possible CORS or network):",
      //   err.request
      // );
      return [];
  }

  if (!axiosRespData) return [];

  const raw: RawSuggestion[] = Array.isArray(axiosRespData)
    ? (axiosRespData as RawSuggestion[])
    : ([axiosRespData] as RawSuggestion[]);

  return raw.map((r) => ({
    meetingId: r.meetingId,
    description: r.description,
    assignees: r.assignees || [],
    deadline: r.deadline,
    priority: r.priority,
  }));
}
