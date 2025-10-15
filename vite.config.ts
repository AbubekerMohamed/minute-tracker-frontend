import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ["lucide-react"],
  },
  server: {
    host: true,
    proxy: {
      // If backend is HTTPS with self-signed cert during dev, use:
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
        secure: false, // allow self-signed when proxying in Node
      },
    },
  },
});
