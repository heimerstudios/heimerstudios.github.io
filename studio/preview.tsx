import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "@fontsource/big-shoulders-display/700";
import "@fontsource/big-shoulders-display/800";
import "@fontsource/inter/400";
import "@fontsource/inter/500";
import "@fontsource/inter/600";
import "../src/styles.css";
import HeimerStudios from "../src/components/HeimerStudios";
import { FEATURED_NAME, type Catalog } from "../src/content/catalog";

const page = new URLSearchParams(location.search).get("page") || "Home";
const pricing = page.startsWith("pricing/");
if (pricing) history.replaceState(null, "", "#pricing");

export function Site({ draft }: { draft: Catalog }) {
  useEffect(() => {
    // The pricing sheet mounts after the page reads its URL hash.
    let observer: MutationObserver | undefined;
    const frame = requestAnimationFrame(() => {
      if (pricing) {
        const jump = () => {
          const container = document.querySelector<HTMLElement>(".hs-pr");
          const section = document.getElementById("pr-" + page.slice(8));
          if (!container || !section) return false;
          container.scrollTop = section.offsetTop - 112;
          observer?.disconnect();
          return true;
        };
        if (!jump()) {
          observer = new MutationObserver(jump);
          observer.observe(document.body, { subtree: true, childList: true });
        }
      } else if (page === FEATURED_NAME) {
        const section = document.querySelector<HTMLElement>(".hs-feat .hs-head");
        if (section) {
          const offset = window.innerWidth <= 860 ? 96 : 120;
          const align = () =>
            window.scrollTo(0, window.scrollY + section.getBoundingClientRect().top - offset);
          align();
          const initial = window.scrollY;
          void document.fonts.ready.then(() => {
            if (section.isConnected && Math.abs(window.scrollY - initial) < 8) align();
          });
        }
      } else if (page !== "Home") {
        const target = document.querySelector<HTMLButtonElement>(
          '[aria-label="View ' + page + ' works"]',
        );
        target?.scrollIntoView({ block: "center" });
        target?.click();
      }
    });
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return <HeimerStudios catalog={draft} />;
}

export function Preview() {
  const [draft, setDraft] = useState<Catalog | null>(null);
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.origin === location.origin && e.source === parent && e.data?.type === "studio-preview")
        setDraft(e.data.draft);
    };
    window.addEventListener("message", receive);
    parent.postMessage({ type: "preview-ready" }, location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  return draft ? <Site draft={draft} /> : null;
}
document.addEventListener(
  "submit",
  (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    if ((e.target as Element).closest('a[href^="http"],a[href^="mailto:"],a[href^="tel:"]'))
      e.preventDefault();
  },
  true,
);
createRoot(document.getElementById("preview")!).render(<Preview />);
