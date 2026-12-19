import { createFileRoute } from "@tanstack/react-router";
import "@fontsource/big-shoulders-display/700";
import "@fontsource/big-shoulders-display/800";
import "@fontsource/inter/400";
import "@fontsource/inter/500";
import "@fontsource/inter/600";
import interRegular from "@fontsource/inter/files/inter-latin-400-normal.woff2?url";
import OnlinePortfolio from "@/content/OnlinePortfolio";

const TITLE = "HEIMER STUDIOS — 3D Animation, VFX & Motion Design";
const DESC =
  "HEIMER STUDIOS: 3D animation, VFX, motion graphics, brand identity, graphic design and video editing.";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "preload", href: interRegular, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
    ],
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: "HEIMER STUDIOS" },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://kedhar-components.pages.dev/crimson-reach-template/hero.webp" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://kedhar-components.pages.dev/crimson-reach-template/hero.webp" },
    ],
  }),
  component: OnlinePortfolio,
});
