import { createHash, randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { z } from "zod";

const text = z.string().max(500);
const required = z
  .string()
  .max(120)
  .refine((v) => v.trim().length > 0);
const id = z.string().regex(/^[a-z0-9-]{1,64}$/);
const aspect = z.enum(["portrait", "square", "landscape"]);
const file = z
  .string()
  .max(350)
  .regex(/^\/(work|__l5e)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(png|webp|jpg|jpeg|mp4|webm)$/);
const asset = z.strictObject({
  id,
  type: z.enum(["image", "video"]),
  title: required,
  aspect,
  src: file,
  poster: file.optional(),
  drive: z
    .string()
    .max(400)
    .regex(/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view(?:\?usp=drivesdk)?$/)
    .optional(),
});
const slots = z
  .array(
    z.strictObject({
      id,
      size: z.number().int().min(50).max(100).optional(),
      height: z.number().int().min(50).max(175).optional(),
      wide: z.boolean().optional(),
      focusX: z.number().int().min(0).max(100).optional(),
      focusY: z.number().int().min(0).max(100).optional(),
      aspect: aspect.optional(),
      fit: z.enum(["cover", "contain"]).optional(),
    }),
  )
  .max(1000);
const tier = z.strictObject({
  name: required,
  from: text,
  amount: required,
  unit: text.optional(),
  tag: text.optional(),
  features: z.array(text).min(1).max(45),
});
const layout = (min, max) =>
  z.strictObject({
    columns: z.number().int().min(min).max(max),
    gap: z.number().int().min(0).max(36),
  });
const schema = z.strictObject({
  version: z.literal(1),
  media: z.array(asset).max(2000),
  galleries: z.record(required, z.strictObject({ desktop: slots, mobile: slots.nullable() })),
  layout: z.strictObject({ desktop: layout(1, 4), mobile: layout(0, 2) }),
  pricing: z
    .array(
      z.strictObject({
        id,
        no: text,
        title: required,
        chip: required,
        sub: text,
        tiers: z.array(tier).length(3),
      }),
    )
    .length(5),
  notes: z
    .array(z.strictObject({ title: required, points: z.array(text).min(1).max(45) }))
    .length(5),
});
export const formats = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
export const limit = 95 * 1024 * 1024;
export function error(message, status = 400) {
  return Object.assign(new Error(message), { status });
}
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (value) => JSON.stringify(value, null, 2) + "\n";
function atomic(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = path + "." + randomUUID() + ".tmp";
  writeFileSync(tmp, data, { flag: "wx", mode: 0o600 });
  renameSync(tmp, path);
}

export function createStore(root) {
  const base = join(root, ".studio"),
    staging = join(base, "uploads"),
    draftPath = join(base, "draft.json");
  const sitePath = join(root, "src/content/site.json"),
    history = join(base, "history");
  const readSite = () => JSON.parse(readFileSync(sitePath, "utf8"));
  const original = readSite();
  const diskPath = (src) => join(root, "public", src);
  const privatePath = (src) => join(staging, src.slice("/work/uploads/".length));
  function mediaPath(src) {
    if (!file.safeParse(src).success) throw error("Invalid media path.");
    if (src.startsWith("/work/uploads/") && existsSync(privatePath(src))) return privatePath(src);
    return diskPath(src);
  }
  function validate(data) {
    const checked = schema.safeParse(data);
    if (!checked.success)
      throw error(
        "Check " +
          checked.error.issues[0].path.join(" / ") +
          ". " +
          checked.error.issues[0].message,
      );
    const ids = new Set(data.media.map((m) => m.id));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (
      ids.size !== data.media.length ||
      new Set(data.media.map((m) => m.src)).size !== data.media.length
    )
      throw error("Duplicate media.");
    if (
      !same(Object.keys(data.galleries).sort(), Object.keys(original.galleries).sort()) ||
      !same(
        data.pricing.map((p) => p.id),
        original.pricing.map((p) => p.id),
      )
    )
      throw error("Invalid gallery or pricing group.");
    for (const group of Object.values(data.galleries)) {
      for (const slots of [group.desktop, group.mobile || []]) {
        if (
          new Set(slots.map((s) => s.id)).size !== slots.length ||
          slots.some((s) => !ids.has(s.id))
        )
          throw error("Check the items in each gallery.");
      }
    }
    for (const m of data.media) {
      if (
        /\.(mp4|webm)$/.test(m.src) !== (m.type === "video") ||
        (m.poster && /\.(mp4|webm)$/.test(m.poster))
      )
        throw error("Incorrect media type.");
      for (const src of [m.src, m.poster].filter(Boolean)) {
        if (!existsSync(mediaPath(src))) throw error("Missing file for " + m.title + ".");
      }
    }
    return data;
  }
  function upload(bytes, mime) {
    const ext = formats[mime];
    if (!ext || bytes.length < 12 || bytes.length > limit)
      throw error("Use a supported photo or video up to 95 MB.");
    const hex = bytes.subarray(0, 8).toString("hex");
    const valid = {
      jpg: hex.startsWith("ffd8ff"),
      png: hex === "89504e470d0a1a0a",
      webp: bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
      mp4: bytes.toString("ascii", 4, 8) === "ftyp",
      webm: hex.startsWith("1a45dfa3"),
    };
    if (!valid[ext]) throw error("This file does not match its format.");
    const src = "/work/uploads/" + digest(bytes) + "." + ext;
    if (!existsSync(mediaPath(src))) atomic(privatePath(src), bytes);
    return { src };
  }
  function state() {
    const applied = readSite(),
      stored = existsSync(draftPath) ? JSON.parse(readFileSync(draftPath, "utf8")) : null;
    const hash = digest(json(applied));
    const changed = stored && stored.base !== hash;
    return {
      applied,
      draft: stored?.draft ?? applied,
      revision: digest(hash + json(stored)),
      conflict: Boolean(changed),
      backups: existsSync(history)
        ? readdirSync(history)
            .filter((x) => /^\d+\.json$/.test(x))
            .sort()
            .reverse()
            .slice(0, 12)
        : [],
    };
  }
  function update(kind, input) {
    const current = state();
    if (input.revision !== current.revision)
      throw error("Another tab or phone saved edits. Reload to get the latest draft.", 409);
    let { draft, applied } = current;
    if (current.conflict && kind !== "reset")
      throw error("Site files changed. Reload the site version before editing.", 409);
    if (kind === "draft") draft = validate(input.draft);
    else if (kind === "reset") draft = applied;
    else if (kind === "restore") {
      if (!current.backups.includes(input.name)) throw error("Unknown version.");
      draft = validate(JSON.parse(readFileSync(join(history, input.name), "utf8")));
    } else if (kind === "apply") {
      validate(draft);
      const ids = new Set(
        Object.values(draft.galleries).flatMap((g) =>
          [...g.desktop, ...(g.mobile ?? [])].map((s) => s.id),
        ),
      );
      const next = { ...draft, media: draft.media.filter((m) => ids.has(m.id)) };
      const target = join(root, "public/work/uploads");
      // Only assets used by a gallery go into the build. Originals are never deleted.
      for (const m of next.media)
        for (const src of [m.src, m.poster].filter(Boolean)) {
          if (!src.startsWith("/work/uploads/") || existsSync(diskPath(src))) continue;
          mkdirSync(target, { recursive: true });
          copyFileSync(mediaPath(src), diskPath(src), constants.COPYFILE_EXCL);
        }
      if (json(next) !== json(applied)) {
        atomic(join(history, Date.now() + ".json"), json(applied));
        atomic(sitePath, json(next));
        applied = next;
      }
    } else throw error("Unknown operation.", 404);
    atomic(draftPath, json({ base: digest(json(applied)), draft }));
    return state();
  }
  validate(original);
  return { mediaPath, upload, state, update };
}
