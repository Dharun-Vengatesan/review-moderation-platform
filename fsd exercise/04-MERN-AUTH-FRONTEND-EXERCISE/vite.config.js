import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backend = "https://YOUR-BACKEND.onrender.com";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: backend,
        changeOrigin: true
      }
    }
  }
});
