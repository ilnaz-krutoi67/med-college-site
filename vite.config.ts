import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  build: { assetsInlineLimit: 0 },
  server: {
    proxy: { "^/(data\\.json|api/|media/|attachments/|documents/[0-9]+/download/)": "http://127.0.0.1:8001" },
  },
  plugins: [react(), tailwindcss()],
});
