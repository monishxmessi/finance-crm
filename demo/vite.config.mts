import tailwind from "@tailwindcss/postcss";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Single-file demo build: the whole app (all pages) in one HTML file, no server needed.
export default defineConfig({
  root: r("."),
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: [
      { find: "next/link", replacement: r("./shims/link.tsx") },
      { find: "next/navigation", replacement: r("./shims/navigation.ts") },
      { find: "@", replacement: r("../src") },
    ],
  },
  define: { "process.env.NEXT_PUBLIC_DEMO": JSON.stringify("1") },
  build: { outDir: r("../dist-demo"), emptyOutDir: true },
  css: { postcss: { plugins: [tailwind()] } },
  logLevel: "warn",
});
