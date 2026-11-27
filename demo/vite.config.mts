import tailwind from "@tailwindcss/postcss";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Adds the install-as-app tags (manifest, icons) to the web build only. */
const pwaTags = (): Plugin => ({
  name: "pwa-tags",
  transformIndexHtml: () => [
    { tag: "link", attrs: { rel: "manifest", href: "/manifest.webmanifest" }, injectTo: "head" },
    { tag: "link", attrs: { rel: "icon", type: "image/png", href: "/favicon.png" }, injectTo: "head" },
    { tag: "link", attrs: { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" }, injectTo: "head" },
    { tag: "meta", attrs: { name: "theme-color", content: "#0f1f4b" }, injectTo: "head" },
    { tag: "meta", attrs: { name: "apple-mobile-web-app-capable", content: "yes" }, injectTo: "head" },
  ],
});

/**
 * Two builds of the same app (all pages, browser-only data):
 *  - `vite build --mode web`  → dist-web/  for Cloudflare (or any static host): map previews and print on
 *  - default                  → dist-demo/ one self-contained HTML file for the claude.ai demo page
 */
export default defineConfig(({ mode }) => {
  const web = mode === "web";
  return {
    root: r("."),
    publicDir: web ? r("./public") : false,
    plugins: [react(), ...(web ? [pwaTags()] : [viteSingleFile()])],
    resolve: {
      alias: [
        { find: "next/link", replacement: r("./shims/link.tsx") },
        { find: "next/navigation", replacement: r("./shims/navigation.ts") },
        { find: "@", replacement: r("../src") },
      ],
    },
    define: { "process.env.NEXT_PUBLIC_DEMO": JSON.stringify(web ? "0" : "1") },
    css: { postcss: { plugins: [tailwind()] } },
    build: { outDir: r(web ? "../dist-web" : "../dist-demo"), emptyOutDir: true, chunkSizeWarningLimit: 1500 },
    logLevel: "warn",
  };
});
