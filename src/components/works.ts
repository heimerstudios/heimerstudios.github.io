import { FEATURED_NAME, resolveGalleries, site } from "../content/catalog";

/** Portfolio media is served from public/work or the local CDN mirror.
 * The viewer links to the original Drive file when available. */
export type Media = import("../content/layout").Frame & {
  type: "image" | "video";
  src: string;
  title: string;
  aspect: "landscape" | "portrait" | "square";
  poster?: string;
  drive?: string;
  fit?: "cover" | "contain";
};

const { [FEATURED_NAME]: featured, ...services } = resolveGalleries(site, "desktop");
export const FEATURED: Media[] = featured ?? [];
export const SERVICE_WORKS: Record<string, Media[]> = services;
