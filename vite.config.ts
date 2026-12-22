import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig(({ mode }) => ({
  base: "./",
  worker: { format: "es" },
  plugins: [
    mode !== "native" && {
      name: "production-csp",
      apply: "build",
      transformIndexHtml(html) {
        return html.replace(
          "<head>",
          `<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'">`,
        );
      },
    },
    react(),
    tailwind(),
    mode !== "native" &&
      VitePWA({
        injectRegister: false,
        registerType: "prompt",
        manifest: {
          name: "Veloa Office",
          short_name: "Veloa",
          lang: "pt-BR",
          theme_color: "#5545df",
          background_color: "#f8f9fc",
          icons: [{ src: "veloa.svg", sizes: "any", type: "image/svg+xml" }],
        },
        workbox: {
          globPatterns: ["**/*.{html,css,js,svg,ttf,woff2,webmanifest}"],
          clientsClaim: true,
        },
      }),
  ],
}));
