import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  server: {
    // Для запуска без Docker: API работает в соседнем терминале.
    proxy: { "/api": "http://127.0.0.1:8000" },
  },
});
