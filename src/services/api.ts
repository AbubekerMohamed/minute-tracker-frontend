import axios from "axios";

const backendBaseUrl = "";

export const api = axios.create({
  baseURL: backendBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Small fetch wrapper that attaches Authorization header when token exists
export async function authFetch(input: RequestInfo, init?: RequestInit) {
  const token = localStorage.getItem("token");
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(init && init.headers ? (init.headers as Record<string, string>) : {}),
  };
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let url: RequestInfo = input;
  if (typeof input === "string") {
    const isAbsolute = /^https?:\/\//i.test(input);
    url = isAbsolute ? input : backendBaseUrl + input;
  }
  const response = await fetch(url, {
    ...init,
    headers,
  });
  return response;
}

// Attendance helpers
export const getAttendance = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/attendance`).then((r) => r.json());

export const initAttendance = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/attendance/init`, {
    method: "POST",
  }).then((r) => r.json());

export const markAttendance = async (
  meetingId: string,
  userId: string,
  body: {
    status?: "present" | "absent" | "late" | "excused";
    checkIn?: boolean;
    checkOut?: boolean;
    notes?: string;
    source?: string;
  }
) =>
  authFetch(`/api/meetings/${meetingId}/attendance/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(async (r) => {
    const data = await r.json().catch(() => null);
    if (!r.ok) {
      const message =
        (data && (data.message as string)) || "Attendance update failed";
      throw new Error(message);
    }
    return data;
  });
