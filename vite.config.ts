/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // GitHub Pages publica la app en https://chechis.github.io/CursoFHA/
  base: "/CursoFHA/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Supervisor Estructural · FHA",
        short_name: "Supervisor",
        description: "Simuladores ¿Qué pasaría si…?, asistente de decisión y listas de verificación para inspectores de campo.",
        lang: "es-GT",
        theme_color: "#2E3A46",
        background_color: "#F4F5F6",
        display: "standalone",
        start_url: ".",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  test: {
    // En Windows, VS Code abre la carpeta como "c:\" y Vitest carga dos copias de sí mismo
    // con los pools "forks"/"threads". "vmThreads" evita el problema.
    pool: "vmThreads",
  },
});
