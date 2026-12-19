import { test } from "node:test";
import assert from "node:assert/strict";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createStore } from "./storage.mjs";

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "heimer-studio-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "src/content/site.json");
  mkdirSync(dirname(path), { recursive: true });
  copyFileSync("src/content/site.json", path);
  const catalog = readJSON(path);
  const output = (src) => join(dir, "public", src);
  for (const asset of catalog.media) {
    for (const src of [asset.src, asset.poster].filter(Boolean)) {
      mkdirSync(dirname(output(src)), { recursive: true });
      if (!existsSync(output(src))) symlinkSync(resolve("public" + src), output(src));
    }
  }
  return { store: createStore(dir), dir, path, catalog, output };
}
const sample = (name) => readFileSync("public/work/featured/" + name);

test("real photo and video stay private until apply, with mobile-only order, cover, prices and recovery", (t) => {
  const { store, dir, path, catalog, output } = fixture(t);
  const photo = sample("gaming-mouse.webp"),
    video = sample("redbull.mp4");
  const image = store.upload(photo, "image/webp").src;
  const clip = store.upload(video, "video/mp4").src;
  const cover = store.upload(sample("redbull-cover.webp"), "image/webp").src;
  const unused = store.upload(sample("showreel-cover.webp"), "image/webp").src;
  assert.equal(store.upload(photo, "image/webp").src, image);
  const { revision, draft } = store.state();
  draft.media.push(
    { id: "new-photo", src: image, aspect: "square", type: "image", title: "Mouse" },
    { id: "new-video", src: clip, poster: cover, aspect: "portrait", type: "video", title: "Can" },
    { id: "private", src: unused, aspect: "portrait", type: "image", title: "Private" },
  );
  const gallery = draft.galleries["Featured Work"];
  gallery.mobile = [{ id: "new-photo", fit: "contain" }, { id: "new-video" }, ...gallery.desktop];
  draft.pricing[0].tiers[0].amount = "₹499";
  const saved = store.update("draft", { revision, draft });
  assert.deepEqual(createStore(dir).state().draft, draft);
  assert.deepEqual(readJSON(path), catalog);
  for (const src of [image, clip, cover, unused]) assert.equal(existsSync(output(src)), false);
  assert.throws(() => store.update("apply", { revision }), { status: 409 });
  const applied = store.update("apply", { revision: saved.revision });
  const result = readJSON(path);
  assert.deepEqual(
    result.galleries["Featured Work"].desktop,
    catalog.galleries["Featured Work"].desktop,
  );
  assert.equal(result.galleries["Featured Work"].mobile[0].id, "new-photo");
  assert.equal(result.pricing[0].tiers[0].amount, "₹499");
  assert.deepEqual(readFileSync(output(image)), photo);
  assert.deepEqual(readFileSync(output(clip)), video);
  assert.deepEqual(readFileSync(output(cover)), sample("redbull-cover.webp"));
  assert.equal(existsSync(output(unused)), false);
  assert.equal(
    result.media.some((m) => m.id === "private"),
    false,
  );
  assert.equal(applied.backups.length, 1);
  const restored = store.update("restore", {
    revision: applied.revision,
    name: applied.backups[0],
  });
  assert.deepEqual(restored.draft, catalog);
  assert.deepEqual(readJSON(path), result);
  store.update("apply", { revision: restored.revision });
  assert.deepEqual(readJSON(path), catalog);
});

test("rejects unsafe or malformed files and unknown gallery items", (t) => {
  const { store } = fixture(t);
  const { revision, draft } = store.state();
  assert.throws(() => store.upload(sample("redbull.mp4"), "image/webp"), { status: 400 });
  assert.throws(() => store.upload(sample("redbull.mp4"), "image/svg+xml"), { status: 400 });
  assert.throws(() => store.mediaPath("/work/../../studio/server.mjs"), { status: 400 });
  assert.throws(() => store.update("restore", { revision, name: "../draft.json" }), {
    status: 400,
  });
  draft.galleries["Featured Work"].desktop.push({ id: "missing" });
  assert.throws(() => store.update("draft", { revision, draft }), { status: 400 });
  assert.equal(store.state().revision, revision);
});

test("detects independent file changes and can reload without overwriting them", (t) => {
  const { store, path, catalog } = fixture(t);
  const { revision, draft } = store.state();
  draft.layout.mobile.gap = 12;
  store.update("draft", { revision, draft });
  catalog.layout.desktop.gap = 19;
  writeFileSync(path, JSON.stringify(catalog));
  const other = store.state();
  assert.equal(other.conflict, true);
  assert.throws(() => store.update("apply", { revision: other.revision }), { status: 409 });
  assert.deepEqual(store.update("reset", { revision: other.revision }).draft, catalog);
});
