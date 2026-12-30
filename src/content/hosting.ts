import { site, type Catalog } from "./catalog";
import { currentPricing } from "./legacy-pricing";

export const host = "https://yhuhfpqtareenaxildur.supabase.co";
export const publishable = "sb_publishable_d2uAB-zk0WgIrzRiiX_vEw_5GRJHRfN";
export const publishedRoot = host + "/storage/v1/object/public/heimer-public/";
export const keyPattern = /^[a-f0-9]{64}\.(?:webp|jpg|png|mp4|webm)$/;

// JSONB normalizes object keys. Restore the site's gallery order and compare
// records independently of the order in which a browser created their keys.
export function catalogFrom(raw: unknown, allowPrivate = false): Catalog {
  const data = raw as Catalog;
  const validPath = (path: string) =>
    typeof path === "string" &&
    (/^\/(work|__l5e)\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|png|webp|jpeg|mp4|webm)$/.test(path) ||
      (path.startsWith(publishedRoot) && keyPattern.test(path.slice(publishedRoot.length))) ||
      (allowPrivate && path.startsWith("draft:") && keyPattern.test(path.slice(6))));
  const invalid = () => {
    throw new Error("Invalid studio catalog.");
  };
  if (
    !data ||
    data.version !== 1 ||
    !Array.isArray(data.media) ||
    !data.layout?.desktop ||
    !data.layout.mobile ||
    !Array.isArray(data.pricing) ||
    data.pricing.length !== site.pricing.length ||
    !Array.isArray(data.notes) ||
    data.notes.length !== site.notes.length
  )
    invalid();
  const ids = new Set<string>();
  for (const a of data.media) {
    if (
      !a.id ||
      ids.has(a.id) ||
      !validPath(a.src) ||
      (a.poster && !validPath(a.poster)) ||
      (a.drive &&
        !/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view(?:\?usp=drivesdk)?$/.test(
          a.drive,
        )) ||
      !["video", "image"].includes(a.type) ||
      typeof a.title !== "string"
    )
      invalid();
    ids.add(a.id);
  }
  for (const [i, c] of data.pricing.entries()) {
    if (
      c.id !== site.pricing[i]?.id ||
      !Array.isArray(c.tiers) ||
      c.tiers.length !== 3 ||
      c.tiers.some((t) => typeof t.amount !== "string" || !Array.isArray(t.features))
    )
      invalid();
  }
  if (data.notes.some((n) => !Array.isArray(n.points))) invalid();
  const galleries = Object.fromEntries(
    Object.keys(site.galleries).map((name) => {
      const g = data.galleries[name]!;
      for (const slots of [g.desktop, g.mobile ?? g.desktop]) {
        if (!Array.isArray(slots) || slots.some((s) => !ids.has(s.id))) invalid();
      }
      return [name, g];
    }),
  );
  return { ...data, ...currentPricing(data), galleries };
}
