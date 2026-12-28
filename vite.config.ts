// Static build for GitHub Pages (and any plain file host). Output: dist/client (index.html + assets + public/).
// SITE_BASE is "/" for a domain root (user.github.io or a custom domain) and "/repo-name/" for a project site;
// the GitHub workflow sets it automatically.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // No server bundle: GitHub Pages only serves static files.
  nitro: false,
  vite: { base: process.env["SITE_BASE"] || "/" },
  tanstackStart: {
    // Server entry stays our SSR error wrapper (src/server.ts), used only while prerendering.
    server: { entry: "server" },
    // Render the page to a complete index.html at build time.
    prerender: {
      enabled: true,
      crawlLinks: true,
      filter: ({ path }: { path: string }) => !path.endsWith(".dmg"),
    },
  },
});
