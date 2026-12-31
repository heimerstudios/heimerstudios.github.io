import { createAgreementStore } from "./agreement-store.mjs";
import { createPhoneAccess } from "./pairing.mjs";
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { extname, join } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createStore, error, formats, limit } from "./storage.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const ui = join(root, ".studio/ui");
const store = createStore(root);
const agreements = createAgreementStore(root);
const port = Number(process.env.STUDIO_PORT || 47831);
const host = "127.0.0.1:" + port;
const origin = "http://" + host;
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".jpeg": "image/jpeg",
  ...Object.fromEntries(Object.entries(formats).map(([type, ext]) => ["." + ext, type])),
};
const buildOnly = process.argv.includes("--build-only");
if (process.argv.includes("--open") && !buildOnly) {
  // A second double-click should reuse the current editor without rebuilding it.
  const active = await fetch(origin + "/api/workspace", {
    headers: { "X-Heimer-Studio": "local" },
    signal: AbortSignal.timeout(1500),
  })
    .then(async (r) => r.ok && (await r.json()).draft?.version === 1)
    .catch(() => false);
  if (active) {
    const { execFileSync } = await import("node:child_process");
    execFileSync("open", [origin]);
    process.exit(0);
  }
}
await build({
  root: join(root, "studio"),
  configFile: false,
  envDir: false,
  publicDir: false,
  logLevel: "warn",
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "local-security-headers",
      transformIndexHtml(html) {
        // Local responses already carry the local server's own policy.
        return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/gi, "");
      },
    },
  ],
  resolve: { alias: { "@": join(root, "src") } },
  build: {
    outDir: ui,
    emptyOutDir: !buildOnly,
    assetsDir: "editor-assets",
    rollupOptions: { input: [join(root, "studio/index.html"), join(root, "studio/preview.html")] },
  },
});

function sendFile(req, res, path) {
  const size = statSync(path).size;
  const type = mime[extname(path)];
  if (!type) throw error("Unknown file.", 404);
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes" };
  let start = 0,
    end = size - 1;
  if (req.headers.range) {
    const parts = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if (parts) {
      start = Number(parts[1]);
      end = parts[2] ? Math.min(end, Number(parts[2])) : end;
    }
    if (!parts || start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size });
      return res.end();
    }
    headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
  }
  res.writeHead(req.headers.range ? 206 : 200, { ...headers, "Content-Length": end - start + 1 });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(path, { start, end });
  res.on("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
}
async function body(req, max) {
  if (Number(req.headers["content-length"]) > max) throw error("Upload exceeds size limit.", 413);
  const parts = [];
  let length = 0;
  for await (const part of req) {
    length += part.length;
    if (length > max) throw error("Upload exceeds size limit.", 413);
    parts.push(part);
  }
  return Buffer.concat(parts);
}
const phones = createPhoneAccess(handle);
const server = createServer((req, res) => handle(req, res, origin, false));
async function handle(req, res, expected, phone) {
  const respond = (code, data) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' blob: data: https://kedhar-components.pages.dev; media-src 'self' blob:; font-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; object-src 'none'; form-action 'none'",
  );
  try {
    if (
      req.headers.host !== expected.slice(7) ||
      (req.headers.origin && req.headers.origin !== expected)
    )
      throw error("Use the private studio URL.", 403);
    const url = new URL(req.url, expected);
    const path = url.pathname;
    if (phone && !phones.authorized(req)) {
      if (req.method === "GET" && (path === "/" || path === "/pair.js"))
        return sendFile(req, res, join(root, "studio", path === "/" ? "pair.html" : "pair.js"));
      if (
        path === "/api/join" &&
        req.method === "POST" &&
        req.headers.origin === expected &&
        req.headers["x-heimer-studio"] === "local" &&
        req.headers["content-type"] === "application/json"
      ) {
        const { code } = JSON.parse((await body(req, 1024)).toString());
        res.setHeader("Set-Cookie", phones.join(code));
        return respond(200, { ok: true });
      }
      return respond(401, { error: "Pair again from Phone access on the Mac." });
    }
    if (path.startsWith("/api/")) {
      if (req.headers["x-heimer-studio"] !== "local") throw error("Use the editor.", 403);
      if (req.method === "GET" && path === "/api/agreements")
        return respond(200, agreements.read());
      if (req.method === "GET" && !phone && path === "/api/phone")
        return respond(200, phones.status());
      if (req.method === "GET" && path === "/api/revision")
        return respond(200, { revision: store.state().revision });
      if (req.method === "GET" && path === "/api/workspace") return respond(200, store.state());
      if (req.method !== "POST" || req.headers.origin !== expected)
        throw error("Local editor required.", 403);
      if (path === "/api/upload")
        return respond(201, store.upload(await body(req, limit), req.headers["content-type"]));
      if (req.headers["content-type"] !== "application/json") throw error("JSON required.");
      if (path === "/api/agreements")
        return respond(
          200,
          agreements.save(JSON.parse((await body(req, 8 * 1024 * 1024)).toString())),
        );
      const input = JSON.parse((await body(req, 3 * 1024 * 1024)).toString());
      if (!phone && path === "/api/phone/start")
        return respond(200, await phones.start(input.address, port));
      if (!phone && path === "/api/phone/stop") {
        phones.stop();
        return respond(200, phones.status());
      }
      if (phone && path.startsWith("/api/phone"))
        throw error("Only the Mac can manage devices.", 403);
      return respond(200, store.update(path.slice(5), input));
    }
    if (!["GET", "HEAD"].includes(req.method)) throw error("Invalid request.", 405);
    if (path === "/" || path === "/preview.html" || /^\/editor-assets\/[\w.-]+$/.test(path))
      return sendFile(req, res, join(ui, path === "/" ? "index.html" : path));
    if (path.startsWith("/work/") || path.startsWith("/__l5e/"))
      return sendFile(req, res, store.mediaPath(path));
    res.writeHead(404);
    res.end();
  } catch (e) {
    if (res.headersSent) return res.destroy();
    if (e.code === "ENOENT") return respond(404, { error: "File not found." });
    if (e instanceof SyntaxError) return respond(400, { error: "Invalid data." });
    if (!e.status) console.error(e);
    respond(e.status || 500, {
      error: e.status ? e.message : "Could not write the workspace. Check the studio terminal.",
    });
  }
}
server.on("error", (err) => {
  console.error(err.code === "EADDRINUSE" ? "Studio may already be open at " + origin : err);
  process.exitCode = 1;
});
if (!buildOnly)
  server.listen(port, "127.0.0.1", () => {
    console.log("Heimer Studio   " + origin + "   •   Local only. Press Control+C to stop.");
    if (process.argv.includes("--open"))
      import("node:child_process").then(({ execFile }) => execFile("open", [origin]));
  });
