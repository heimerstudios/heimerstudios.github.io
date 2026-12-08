/** Media URLs in works.ts start with "/". On a GitHub Pages project site (user.github.io/repo/) the site lives under a
 * sub-path, so prefix the build's base. At the root ("/") this returns the URL unchanged. */
export const assetUrl = (u: string): string => (u.startsWith("/") ? import.meta.env.BASE_URL + u.slice(1) : u);
