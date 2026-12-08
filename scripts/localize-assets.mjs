// Downloads every Lovable-hosted media file (/__l5e/assets-v1/...) used by the site into public/, so the site
// no longer depends on Lovable's storage and works on GitHub Pages.
//
//   node scripts/localize-assets.mjs https://YOUR-SITE.lovable.app
//
// Use the URL of your published (public) Lovable site. Files already in public/ are skipped, so it is safe to re-run.
import { readdir, readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join, dirname } from "node:path";

const site = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(site)) {
  console.error("Usage: node scripts/localize-assets.mjs https://your-site.lovable.app");
  process.exit(1);
}

const RE = /\/__l5e\/assets-v1\/[0-9a-fA-F-]+\/[^"'`\s)\\]+/g;
const urls = new Set();
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (/\.(tsx?|css)$/.test(e.name)) for (const m of (await readFile(p, "utf8")).matchAll(RE)) urls.add(m[0]);
  }
}
await walk("src");
console.log(`${urls.size} media files referenced in src/`);

const exists = (p) => access(p).then(() => true, () => false);
let ok = 0, skipped = 0;
const failed = [];
for (const u of urls) {
  const dest = join("public", decodeURI(u));
  if (await exists(dest)) { skipped++; continue; }
  try {
    const res = await fetch(site + u);
    if (!res.ok) throw new Error("HTTP " + res.status);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    ok++;
    console.log("saved  " + u);
  } catch (err) {
    failed.push(u + "  (" + err.message + ")");
    console.log("FAILED " + u + "  (" + err.message + ")");
  }
}
console.log(`\ndone: ${ok} downloaded, ${skipped} already there, ${failed.length} failed`);
if (failed.length) process.exit(2);
