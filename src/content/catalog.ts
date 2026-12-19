import fromDisk from "./site.json";
import type { Category, NoteGroup } from "../components/pricing-data";
import type { Media } from "../components/works";

export const FEATURED_NAME = "Featured Work";
export type Device = "desktop" | "mobile";
export type Asset = Media & { id: string };
export type Slot = import("./layout").Frame & {
  id: string;
  aspect?: Media["aspect"];
  fit?: "cover" | "contain";
};
export type Gallery = { desktop: Slot[]; mobile: Slot[] | null };
export type Catalog = {
  version: 1;
  media: Asset[];
  galleries: Record<string, Gallery>;
  layout: Record<Device, { columns: number; gap: number }>;
  pricing: Category[];
  notes: NoteGroup[];
};

export const site = fromDisk as unknown as Catalog;

export function placements(gallery: Gallery, device: Device): Slot[] {
  return gallery[device] ?? gallery.desktop;
}

export function resolveGalleries(data: Catalog, device: Device): Record<string, Asset[]> {
  const assets = new Map(data.media.map((asset) => [asset.id, asset]));
  return Object.fromEntries(
    Object.entries(data.galleries).map(([name, gallery]) => [
      name,
      placements(gallery, device).flatMap((slot) => {
        const asset = assets.get(slot.id);
        return asset ? [{ ...asset, ...slot }] : [];
      }),
    ]),
  );
}
