import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const target = env.VITE_BACKEND_BASE_URL || "http://localhost:4000";
  const appwriteEndpoint = env.VITE_APPWRITE_ENDPOINT || "";
  const imgSrc = appwriteEndpoint 
    ? `'self' data: blob: ${appwriteEndpoint}` 
    : "'self' data: blob:";
  const cspHeader =
    `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src ${imgSrc} https://appwrite.zamzambank.local; connect-src 'self' https://*.appwrite.io https://appwrite.zamzambank.local https://www.google-analytics.com ws: wss: http://localhost:4000 https://minutetracker-backend.zamzambank.local;`;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "react-is": mode === "production"
          ? "react-is/cjs/react-is.production.min.js"
          : "react-is/cjs/react-is.development.js",
      },
      dedupe: ["react", "react-dom"],
    },
    optimizeDeps: {
      include: ["react-is"],
      exclude: ["lucide-react"],
    },
    server: {
      host: true,
      watch: {
        usePolling: true,
        interval: 1000,
      },
      headers: {
        "Content-Security-Policy": cspHeader,
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-XSS-Protection": "1; mode=block",
        Server: "", // Overwrites the default 'Vite' header
        "Access-Control-Allow-Origin":
          env.VITE_FRONTEND_URL || "http://localhost:5173",
      },
      cors: {
        origin: [env.VITE_FRONTEND_URL || "http://localhost:5173"],
        credentials: false,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      },
      allowedHosts: [env.VITE_FRONTEND_URL || "http://localhost:5173"],
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    preview: {
      host: true,
      port: 5173,
      headers: {
        "Content-Security-Policy": cspHeader,
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-XSS-Protection": "1; mode=block",
        Server: "", // Hides the default 'Vite/x.x.x' header
        "Access-Control-Allow-Origin":
          env.VITE_FRONTEND_URL || "http://localhost:5173",
      },
      cors: {
        origin: [env.VITE_FRONTEND_URL || "http://localhost:5173"],
        credentials: false,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      },
      allowedHosts: [
        env.VITE_FRONTEND_URL
          ? env.VITE_FRONTEND_URL.replace(/^https?:\/\//, "").split(":")[0]
          : "localhost",
      ],
    },
  };
});
