// Preserve catalog and source URLs. Only these six graphics have a smaller web copy.
const webCopies = new Map([
  ["/work/graphic/firstlight.png", "/work/graphic/firstlight.webp"],
  ["/work/graphic/jokkihaveli.png", "/work/graphic/jokkihaveli.webp"],
  ["/work/graphic/mrbeast1.png", "/work/graphic/mrbeast1.webp"],
  ["/work/graphic/prime-banner.png", "/work/graphic/prime-banner.webp"],
  ["/work/graphic/pubg-poster.png", "/work/graphic/pubg-poster.webp"],
  ["/work/graphic/xsuit.png", "/work/graphic/xsuit.webp"],
]);

/** Prefix local paths with the deployment base for GitHub Pages project sites. */
export const mediaAliases = new Map<string, string>();
export function assetUrl(url: string): string {
  if (url.startsWith("draft:")) return mediaAliases.get(url) ?? "";
  if (!url.startsWith("/")) return url;
  return (
    (import.meta.env.MODE === "cloud" ? "/" : import.meta.env.BASE_URL) +
    (webCopies.get(url) ?? url).slice(1)
  );
}
