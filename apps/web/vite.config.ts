import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The browser only talks to our API; the NASA key stays on the server.
    proxy: { "/api": process.env.API_URL ?? "http://localhost:3000" },
  },
});
