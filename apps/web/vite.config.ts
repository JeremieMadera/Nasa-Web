import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // The lazily loaded three.js chunk (Solar System page only) is ~970 kB on its own.
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 5173,
    // The browser only talks to our API; the NASA key stays on the server.
    proxy: { "/api": process.env.API_URL ?? "http://localhost:3000" },
  },
});
