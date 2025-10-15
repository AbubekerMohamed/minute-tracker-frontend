import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const target = env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  return {
    plugins: [react()],
    optimizeDeps: {
      exclude: ["lucide-react"],
    },
    server: {
      host: true,
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
          secure: false, // allow self-signed when proxying in Node
        },
      },
    },
  };
});
