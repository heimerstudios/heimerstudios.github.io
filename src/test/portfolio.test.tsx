import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import HeimerStudios from "@/components/HeimerStudios";
import { FEATURED, SERVICE_WORKS, type Media } from "@/components/works";
import { assetUrl } from "@/lib/asset-url";
import { FEATURED_NAME, site, resolveGalleries } from "@/content/catalog";
import { differences, editable, move } from "../../studio/editor";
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

function setMotion(mode: string) {
  vi.useFakeTimers();
  const match = window.matchMedia;
  vi.stubGlobal("matchMedia", (query: string) => ({
    ...match(query),
    matches:
      (mode === "mobile" && query.includes("pointer: coarse")) ||
      (mode === "reduced motion" && query.includes("prefers-reduced-motion: reduce")),
  }));
}

it.each(["desktop", "mobile", "reduced motion"])("handles the opening title on %s", (mode) => {
  setMotion(mode);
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

it.each(["mobile", "desktop", "reduced motion"])("reveals sections on scroll in %s", (mode) => {
  setMotion(mode);
  const visibility = new Map<Element, (ratio: number) => void>();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        visibility.set(target, (ratio) => {
          const entry = { target, intersectionRatio: ratio, isIntersecting: ratio > 0 };
          this.callback(
            [entry as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
        });
      }
      disconnect() {}
    },
  );
  act(() => root.render(<HeimerStudios key={mode} />));
  for (const title of ["OUR SERVICES", "FEATURED WORK"]) {
    const heading = host.querySelector(`h2 [aria-label="${title}"]`)!;
    const show = visibility.get(heading)!;
    const active = () => heading.querySelectorAll('[data-active="reveal"]').length;
    show(0.1);
    expect(active()).toBe(0);
    show(0.8);
    if (mode === "reduced motion") {
      expect(active()).toBe(0);
      continue;
    }
    expect(active()).toBe(title.replace(" ", "").length);
    act(() => vi.advanceTimersByTime(1500));
    expect(active()).toBe(0);
    show(0.2);
    show(1);
    expect(active()).toBe(0);
    show(0);
    show(1);
    expect(active()).toBeGreaterThan(0);
    show(0);
    expect(active()).toBe(0);
  }
});

function finger(target: EventTarget, kind: string, x: number, id = 1, primary = true) {
  const event = new MouseEvent(kind, { bubbles: true, cancelable: true, clientX: x, clientY: 24 });
  Object.assign(event, { pointerType: "touch", isPrimary: primary, pointerId: id });
  act(() => {
    target.dispatchEvent(event);
  });
  expect(event.defaultPrevented).toBe(false);
}

function touchHeading(mode = "mobile") {
  setMotion(mode);
  act(() => root.render(<HeimerStudios key={"finger-" + mode} />));
  act(() => vi.advanceTimersByTime(1800));
  const heading = host.querySelector('h1[aria-label="HEIMER STUDIOS"]')!;
  const slots = Array.from(heading.querySelectorAll<HTMLElement>(".scramble-slot"));
  slots.forEach((slot, i) => {
    const rect = slot.getBoundingClientRect();
    slot.getBoundingClientRect = () => ({
      ...rect, left: i * 30, right: i * 30 + 28, width: 28, bottom: 48, height: 48,
    });
  });
  const active = () => heading.querySelectorAll('[data-active="touch"]');
  const glyphs = () =>
    Array.from(heading.querySelectorAll(".scramble-glyph"), (n) => n.textContent).join("");
  return { slots, active, glyphs };
}

it("tracks one finger across the heading and restores only the letters it changed", () => {
  const { slots, active, glyphs } = touchHeading();
  finger(slots[0]!, "pointerdown", 15);
  act(() => vi.advanceTimersByTime(80));
  expect(active().length).toBeGreaterThan(0);
  expect(slots[0]).toHaveAttribute("data-active", "touch");
  expect(glyphs()[0]).not.toBe("H");
  expect(glyphs().slice(-7)).toBe("STUDIOS");
  finger(window, "pointermove", 375);
  act(() => vi.advanceTimersByTime(96));
  expect(glyphs().slice(0, 6)).toBe("HEIMER");
  expect(slots[12]).toHaveAttribute("data-active", "touch");
  finger(window, "pointerup", 375);
  expect(active()).toHaveLength(0);
  expect(glyphs()).toBe("HEIMERSTUDIOS");
});

it("gives short taps feedback but cancels immediately on scroll or multi-touch", () => {
  const { slots, active, glyphs } = touchHeading();
  finger(slots[1]!, "pointerdown", 45);
  finger(window, "pointerup", 45);
  act(() => vi.advanceTimersByTime(48));
  expect(active().length).toBeGreaterThan(0);
  act(() => vi.advanceTimersByTime(160));
  expect(active()).toHaveLength(0);
  finger(slots[1]!, "pointerdown", 45);
  act(() => vi.advanceTimersByTime(48));
  finger(window, "pointercancel", 45);
  expect(active()).toHaveLength(0);
  finger(slots[2]!, "pointerdown", 75);
  act(() => vi.advanceTimersByTime(48));
  finger(slots[4]!, "pointerdown", 135, 2, false);
  act(() => vi.advanceTimersByTime(100));
  expect(active()).toHaveLength(0);
  expect(glyphs()).toBe("HEIMERSTUDIOS");
});

it("keeps touch feedback off when reduced motion is requested", () => {
  const { slots, active, glyphs } = touchHeading("reduced motion");
  finger(slots[0]!, "pointerdown", 15);
  act(() => vi.advanceTimersByTime(80));
  expect(active()).toHaveLength(0);
  expect(glyphs()).toBe("HEIMERSTUDIOS");
});

it("lights the mobile paragraph word by word and reverses when scrolling back", () => {
  setMotion("mobile");
  act(() => root.render(<HeimerStudios key="paragraph" />));
  const section = host.querySelector<HTMLElement>(".hs-manifesto")!;
  const words = Array.from(section.querySelectorAll<HTMLElement>(".hs-word"));
  const rect = section.getBoundingClientRect();
  const scrollTo = (top: number) => {
    section.getBoundingClientRect = () => ({ ...rect, top, height: innerHeight * 2.4 });
    window.dispatchEvent(new Event("scroll"));
    act(() => vi.advanceTimersByTime(32));
    return words.map((word) => Number(word.style.opacity));
  };
  expect(scrollTo(innerHeight).every((opacity) => opacity === 0.26)).toBe(true);
  const middle = scrollTo(-innerHeight * 0.55);
  expect(middle[0]).toBe(1);
  expect(middle.at(-1)).toBe(0.26);
  expect(scrollTo(-innerHeight * 1.4).every((opacity) => opacity === 1)).toBe(true);
  expect(scrollTo(-innerHeight * 0.55)).toEqual(middle);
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

it("previews independent phone order and framing and can relink it to desktop", () => {
  const draft = structuredClone(site);
  const gallery = draft.galleries[FEATURED_NAME]!;
  const [one, two] = draft.media;
  gallery.desktop = [{ id: one!.id }, { id: two!.id }];
  gallery.mobile = null;
  const phone = editable(draft, FEATURED_NAME, "mobile");
  move(phone, 0, 1);
  phone[0]!.aspect = "square";
  phone[0]!.fit = "contain";
  expect(resolveGalleries(draft, "desktop")[FEATURED_NAME]![0]!.id).toBe(one!.id);
  expect(differences(draft, site).join(" ")).toContain("Mobile");
  const match = window.matchMedia;
  vi.stubGlobal("matchMedia", (query: string) => ({
    ...match(query),
    matches: query === "(max-width: 860px)",
  }));
  act(() => root.render(<HeimerStudios key="phone-preview" catalog={draft} />));
  const first = host.querySelector(".hs-tile")!;
  expect(first.getAttribute("aria-label")).toBe("Open " + two!.title);
  expect(first.classList.contains("hs-square")).toBe(true);
  expect(first.querySelector<HTMLElement>("img,video")!.style.objectFit).toBe("contain");
  gallery.mobile = null;
  expect(resolveGalleries(draft, "mobile")[FEATURED_NAME]).toEqual(
    resolveGalleries(draft, "desktop")[FEATURED_NAME],
  );
});

it("uses the edited price on both the pricing sheet and the enquiry", () => {
  const draft = structuredClone(site);
  draft.pricing[0]!.tiers[0]!.amount = "₹4,567";
  expect(differences(draft, site).join(" ")).toContain("₹4,567");
  act(() => root.render(<HeimerStudios catalog={draft} />));
  click(".hs-menu-btn");
  click('.hs-mobmenu [href="#pricing"]');
  expect(host.querySelector(".hs-pr-card")?.textContent).toContain("₹4,567");
  click(".hs-pr-card");
  click(".hs-pr-traybtn");
  expect(host.querySelector(".hs-pr-ebox")?.textContent).toContain("₹4,567");
  click(".hs-hire-x");
  window.history.replaceState(null, "", "/");
  click(".hs-pr-close");
});
