import { useCallback, useState, useRef, useEffect } from "react";
import {
  FEATURED_NAME,
  type Asset,
  type Catalog,
  type Device,
  type Slot,
} from "../src/content/catalog";
export const online = import.meta.env.MODE === "cloud";
export type Workspace = {
  revision: string;
  draft: Catalog;
  applied: Catalog;
  backups: string[];
  conflict: boolean;
};
export type Edit = (recipe: (data: Catalog) => void) => void;

export async function request<T>(path: string, data?: object): Promise<T> {
  if (online) return (await (await import("./cloud")).cloudRequest(path, data)) as T;
  const file = data instanceof Blob;
  const headers: Record<string, string> = { "X-Heimer-Studio": "local" };
  if (data) headers["Content-Type"] = file ? data.type : "application/json";
  const r = await fetch(
    "/api/" + path,
    data ? { method: "POST", headers, body: file ? data : JSON.stringify(data) } : { headers },
  );
  const value = await r.json();
  if (!r.ok) throw new Error(value.error || "Unable to save edits.");
  return value;
}

export function editable(data: Catalog, gallery: string, device: Device) {
  const g = data.galleries[gallery]!;
  if (device === "mobile") return (g.mobile ??= structuredClone(g.desktop));
  return g.desktop;
}

export function move(slots: Slot[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= slots.length || to >= slots.length) return;
  slots.splice(to, 0, ...slots.splice(from, 1));
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function appliedMedia(draft: Catalog) {
  const used = new Set(
    Object.values(draft.galleries).flatMap((g) =>
      [...g.desktop, ...(g.mobile ?? [])].map((s) => s.id),
    ),
  );
  return draft.media.filter((m) => used.has(m.id));
}

export function differences(draft: Catalog, site: Catalog) {
  const changes: string[] = [];
  for (const name of Object.keys(draft.galleries)) {
    const a = draft.galleries[name]!,
      b = site.galleries[name]!;
    for (const where of ["desktop", "mobile"] as const) {
      if (!same(a[where], b[where]))
        changes.push(
          name +
            " · " +
            (where === "mobile" ? "Mobile" : "Desktop") +
            " · " +
            (a[where]?.length ?? "Linked to desktop") +
            (a[where] ? " assets" : ""),
        );
    }
  }
  if (!same(draft.layout, site.layout)) changes.push(FEATURED_NAME + " · Grid settings");
  const used = appliedMedia(draft);
  const fresh = used.filter((m) => !site.media.some((v) => v.id === m.id));
  if (fresh.length)
    changes.push(fresh.length + " new gallery " + (fresh.length === 1 ? "file" : "files"));
  for (const m of used) {
    const before = site.media.find((v) => v.id === m.id);
    if (before && !same(before, m)) changes.push("Asset · " + m.title);
  }
  draft.pricing.forEach((c, i) =>
    c.tiers.forEach((t, j) => {
      const before = site.pricing[i]!.tiers[j]!;
      if (!same(before, t))
        changes.push(
          c.chip +
            " · " +
            t.name +
            (before.amount === t.amount ? "" : " · " + before.amount + " → " + t.amount),
        );
    }),
  );
  if (!same(draft.notes, site.notes)) changes.push("Pricing · Good to know");
  return changes;
}

export function useWorkspace(initial: Workspace) {
  const [remote, setRemote] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const past = useRef<Catalog[]>([]),
    future = useRef<Catalog[]>([]);
  const saving = useRef(false);
  const dirty = !same(remote.draft, draft);
  const edit: Edit = (recipe) => {
    const next = structuredClone(draft);
    recipe(next);
    if (same(next, draft)) return;
    past.current = [...past.current.slice(-39), draft];
    future.current = [];
    setFailure("");
    setDraft(next);
  };
  const undo = (redo = false) => {
    const [source, target] = redo ? [future, past] : [past, future];
    const previous = source.current.pop();
    if (previous) {
      target.current.push(draft);
      setFailure("");
      setDraft(previous);
    }
  };
  const sync = useCallback(
    async (kind: "draft" | "apply" | "restore" | "reset" = "draft", name?: string) => {
      if (saving.current) return false;
      saving.current = true;
      setBusy(true);
      try {
        const updated = await request<Workspace>(kind, {
          revision: remote.revision,
          ...(kind === "draft" ? { draft } : {}),
          name,
        });
        if (kind === "restore" || kind === "reset") {
          past.current = [...past.current, draft];
          future.current = [];
          setDraft(updated.draft);
        }
        if (kind === "apply" && online) setDraft(updated.draft);
        setRemote(updated);
        setFailure("");
        return true;
      } catch (e) {
        setFailure((e as Error).message);
        return false;
      } finally {
        saving.current = false;
        setBusy(false);
      }
    },
    [draft, remote],
  );
  useEffect(() => {
    if (busy || !dirty || failure || remote.conflict) return;
    const timer = setTimeout(() => void sync(), 350);
    return () => clearTimeout(timer);
  }, [busy, dirty, failure, remote, sync]);
  // Accept changes from the paired device only while idle. A dirty local
  // draft, open dialog, or active drag always wins over an incoming refresh.
  useEffect(() => {
    if (dirty || busy || failure || remote.conflict) return;
    let cancelled = false,
      polling = false;
    const idle = () =>
      !cancelled &&
      !document.hidden &&
      !saving.current &&
      !document.querySelector(
        "dialog[open], .drag-ghost, input:focus, select:focus, textarea:focus",
      );
    const check = async () => {
      if (polling || !idle()) return;
      polling = true;
      try {
        const current = await request<{ revision: string }>("revision");
        if (current.revision !== remote.revision && idle()) {
          const updated = await request<Workspace>("workspace");
          if (idle()) {
            past.current = [];
            future.current = [];
            setRemote(updated);
            setDraft(updated.draft);
          }
        }
      } catch {
        // A short network interruption must never clear the local draft.
      } finally {
        polling = false;
      }
    };
    const timer = setInterval(check, online ? 20000 : 4000);
    window.addEventListener("focus", check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [dirty, busy, failure, remote]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return {
    draft,
    remote,
    edit,
    undo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    busy,
    dirty,
    sync,
    failure,
  };
}

export const ACCEPT = "image/jpeg,image/webp,image/png,video/mp4,video/webm";
const send = async (file: Blob) => (await request<{ src: string }>("upload", file)).src;
function waitFor(el: HTMLVideoElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(false), 18000);
    function finish(ok: boolean) {
      clearTimeout(timer);
      el.onloadeddata = null;
      el.onseeked = null;
      el.onerror = null;
      if (ok) resolve();
      else reject(new Error("Could not decode this video. Try an H.264 MP4."));
    }
    if (event === "loadeddata") el.onloadeddata = () => finish(true);
    else el.onseeked = () => finish(true);
    el.onerror = () => finish(false);
  });
}
export async function ingest(file: File): Promise<Asset> {
  if (!ACCEPT.split(",").includes(file.type) || file.size > (online ? 50 : 95) * 1024 * 1024)
    throw new Error("Choose a JPG, PNG, WebP, MP4 or WebM up to " + (online ? 50 : 95) + " MB.");
  const video = file.type.startsWith("video/");
  const url = URL.createObjectURL(file);
  let w = 0,
    h = 0,
    poster: string | undefined;
  const clip = document.createElement("video");
  try {
    if (video) {
      clip.muted = true;
      clip.playsInline = true;
      clip.preload = "auto";
      const ready = waitFor(clip, "loadeddata");
      clip.src = url;
      await ready;
      w = clip.videoWidth;
      h = clip.videoHeight;
      if (Number.isFinite(clip.duration) && clip.duration > 0.1) {
        const sought = waitFor(clip, "seeked");
        clip.currentTime = Math.min(1, clip.duration * 0.25);
        await sought;
      }
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 1000 / Math.max(w, h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.getContext("2d")!.drawImage(clip, 0, 0, canvas.width, canvas.height);
      const cover = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.84));
      if (!cover) throw new Error("Could not generate a video cover.");
      poster = await send(cover);
    } else {
      const img = new Image();
      img.src = url;
      await img.decode();
      w = img.naturalWidth;
      h = img.naturalHeight;
    }
    if (!w || !h) throw new Error("Media has no visible frame.");
    const src = await send(file);
    return {
      id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join(""),
      src,
      type: video ? "video" : "image",
      title:
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim()
          .slice(0, 120) || "Untitled",
      aspect: w / h > 1.1 ? "landscape" : w / h < 0.91 ? "portrait" : "square",
      ...(poster ? { poster } : {}),
    };
  } finally {
    clip.removeAttribute("src");
    clip.load();
    URL.revokeObjectURL(url);
  }
}
