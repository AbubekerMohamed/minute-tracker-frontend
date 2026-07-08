/**
 * FEAT-10: MinuteTack Service Worker
 * Provides offline support by caching the app shell and API responses.
 * Strategy:
 *   - App shell (HTML/JS/CSS/fonts): Cache-First
 *   - API GET requests: Network-First with cache fallback
 *   - Non-GET requests: Network-only
 */

const CACHE_NAME = "minutetack-v1";
const API_CACHE_NAME = "minutetack-api-v1";

// App shell assets to pre-cache on install
const PRECACHE_URLS = ["/", "/index.html", "/manifest.json"];

// ─── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
  self.skipWaiting();
});

// ─── Activate ─────────────────────────────────────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== API_CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
  self.clients.claim();
});

// ─── Fetch ────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET, non-http(s), and SSE requests
  if (request.method !== "GET") return;
  if (!url.protocol.startsWith("http")) return;
  if (url.pathname.startsWith("/api/sse")) return; // never cache SSE

  // API calls: Network-First, cache fallback
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(networkFirstApi(request));
    return;
  }

  // App shell: Cache-First
  event.respondWith(cacheFirstShell(request));
});

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE_NAME);
  try {
    const response = await fetch(request.clone());
    if (response.ok) {
      // Only cache successful GET responses
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Network failed — return cached version if available
    const cached = await cache.match(request);
    if (cached) return cached;
    // Return offline JSON stub
    return new Response(
      JSON.stringify({ offline: true, message: "You are offline" }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}

async function cacheFirstShell(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request.clone());
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    // For navigation requests, return the cached index.html for SPA routing
    if (request.mode === "navigate") {
      const fallback = await cache.match("/index.html");
      if (fallback) return fallback;
    }
    throw new Error("Network error and no cache available");
  }
}
