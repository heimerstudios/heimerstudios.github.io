import { build } from "vite";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

await build({
  root: resolve("studio"),
  base: "/admin/",
  mode: "cloud",
  configFile: false,
  envDir: false,
  publicDir: false,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": resolve("src") } },
  build: {
    outDir: resolve("dist/client/admin"),
    emptyOutDir: true,
    assetsDir: "editor-assets",
    rollupOptions: { input: [resolve("studio/index.html"), resolve("studio/preview.html")] },
  },
});
