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
<<<<<<< HEAD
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
