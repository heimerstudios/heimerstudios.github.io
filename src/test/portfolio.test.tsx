import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import HeimerStudios from "@/components/HeimerStudios";
import { FEATURED, SERVICE_WORKS, type Media } from "@/components/works";
import { assetUrl } from "@/lib/asset-url";
import { SOFTWARE } from "@/components/SoftwareMarks";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(<HeimerStudios />));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function click(selector: string) {
  const el = host.querySelector<HTMLElement>(selector);
  expect(el, selector).toBeTruthy();
  act(() => el!.click());
}

it.each(["desktop", "mobile", "reduced motion"])("handles the opening title on %s", (mode) => {
  vi.useFakeTimers();
  const match = window.matchMedia;
  vi.stubGlobal("matchMedia", (query: string) => ({
    ...match(query),
    matches:
      (mode === "mobile" && query.includes("pointer: coarse")) ||
      (mode === "reduced motion" && query.includes("prefers-reduced-motion: reduce")),
  }));
  act(() => root.render(<HeimerStudios key={mode} />));
  const title = host.querySelector('h1[aria-label="HEIMER STUDIOS"]')!;
  const active = () => title.querySelectorAll('[data-active="reveal"]');
  const letters = (selector: string) =>
    Array.from(title.querySelectorAll(selector), (el) => el.textContent).join("");
  expect(letters(".scramble-original")).toBe("HEIMERSTUDIOS");
  if (mode === "reduced motion") {
    expect(active()).toHaveLength(0);
    return;
  }
  expect(active()).toHaveLength(13);
  act(() => vi.advanceTimersByTime(700));
  expect(active().length).toBeGreaterThan(0);
  expect(active().length).toBeLessThan(13);
  act(() => vi.advanceTimersByTime(1000));
  expect(active()).toHaveLength(0);
  expect(letters(".scramble-glyph")).toBe("HEIMERSTUDIOS");
  click(".hs-menu-btn");
  expect(active()).toHaveLength(0);
});

it("uses the same tools for the scrolling strip and accessible list", () => {
  const tools = SOFTWARE.map((item) => item.name);
  expect(tools).not.toContain("Canva");
  const labels = (selector: string) =>
    Array.from(host.querySelectorAll(selector), (el) => el.textContent);
  expect(labels("#tools li")).toEqual(tools);
  expect(labels("#tools .hs-mset:first-child .hs-tool")).toEqual(tools);
});

it("closes the mobile menu on home and opens the pricing and enquiry sheets", () => {
  click(".hs-menu-btn");
  expect(host.querySelector(".hs-menu-btn")?.getAttribute("aria-expanded")).toBe("true");
  const scroll = vi.fn();
  Object.defineProperty(host.querySelector(".hs-hero"), "scrollIntoView", { value: scroll });
  click(".hs-nav .hs-logo");
  expect(scroll).toHaveBeenCalled();
  expect(host.querySelector(".hs-mobmenu")).toBeNull();
  click(".hs-menu-btn");
  click('.hs-mobmenu [href="#pricing"]');
  expect(host.querySelector(".hs-mobmenu")).toBeNull();
  click(".hs-pr-card");
  click(".hs-pr-traybtn");
  expect(host.querySelector(".hs-pr-ebox")).toBeTruthy();
  click(".hs-hire-x");
  expect(host.querySelector(".hs-pr-ebox")).toBeNull();
  window.history.replaceState(null, "", "/");
  click(".hs-pr-close");
  expect(document.body.style.overflow).toBe("");
});

it("keeps every preview and lightbox connected to its file", () => {
  function checkCards(selector: string, media: Media[]) {
    const cards = host.querySelectorAll<HTMLElement>(selector);
    expect(cards.length).toBe(media.length);
    cards.forEach((card, i) => {
      const item = media[i]!;
      const preview = assetUrl(item.poster ?? item.src);
      const source = assetUrl(item.src);
      expect(card.querySelector("img")?.getAttribute("src")).toBe(preview);
      expect(existsSync("public" + preview), preview).toBe(true);
      expect(existsSync("public" + source), source).toBe(true);
      act(() => card.click());
      const tag = item.type === "image" ? "img" : "video";
      expect(host.querySelector(".hs-lb-media " + tag)?.getAttribute("src")).toBe(source);
      click(".hs-lb-close");
      expect(host.querySelector(".hs-lb")).toBeNull();
    });
  }
  checkCards(".hs-tile", FEATURED);
  for (const [title, works] of Object.entries(SERVICE_WORKS)) {
    click('[aria-label="View ' + title + ' works"]');
    checkCards(".hs-sc-item", works);
    click(".hs-sc-top button");
  }
  expect(document.body.style.overflow).toBe("");
});

it("serves smaller graphic copies and leaves other URLs unchanged", () => {
  const graphics = SERVICE_WORKS["Graphic Designing"]!.filter((m) =>
    m.src.startsWith("/work/graphic/"),
  );
  expect(graphics).toHaveLength(6);
  graphics.forEach(({ src }) => expect(assetUrl(src)).toBe(src.replace(/\.png$/, ".webp")));
  expect(assetUrl("/work/graphic/other.png")).toBe("/work/graphic/other.png");
  expect(assetUrl("https://example.org/a.png")).toBe("https://example.org/a.png");
});
