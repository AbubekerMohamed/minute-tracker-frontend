import axios from "axios";

const backendBaseUrl =
  import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

export const api = axios.create({
  baseURL: backendBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

// Small fetch wrapper that attaches Authorization header when token exists
export async function authFetch(input: RequestInfo, init?: RequestInit) {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {
    ...(init && init.headers ? (init.headers as Record<string, string>) : {}),
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const response = await fetch(
    typeof input === "string" ? backendBaseUrl + input : input,
    {
      ...init,
      headers,
    }
  );
  return response;
}
