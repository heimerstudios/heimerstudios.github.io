import { useCallback, useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHJKMNOPQRSTUVWXYZ023456789#@$%&*+?";
const NARROW_GLYPHS = "IL1!|/:;.";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const SIMPLE_VIEW = "(pointer: coarse), (max-width: 860px), (max-height: 560px)";

// Keep the intro within the wordmark’s fixed letter widths and tight line spacing.
function introPool(ch: string) {
  if (ch === "I") return "I1!:.";
  if (ch === "E" || ch === "T") return "EFLJTZ7";
  if (ch === "M") return "AKMNWXY4#%&";
  return "BCDEFGHJOPRSTUZ02356789+?";
}

// Keep prerender and hydration identical until the first random flip.
function initialGlyph(ch: string, index: number) {
  const pool = introPool(ch);
  return pool[(ch.charCodeAt(0) + index * 7) % pool.length];
}

function clearProximitySlot(slot: HTMLElement) {
  if (slot.dataset["active"] === "near") {
    slot.removeAttribute("data-active");
    const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
    if (glyph) {
      glyph.removeAttribute("data-tone");
      glyph.textContent = slot.dataset["original"] ?? "";
    }
  }
  slot.removeAttribute("data-near");
  delete slot.dataset["nearX"];
  delete slot.dataset["nearY"];
  slot.style.removeProperty("--near-x");
  slot.style.removeProperty("--near-y");
  slot.style.removeProperty("--near-r");
  slot.style.removeProperty("--near-sx");
  slot.style.removeProperty("--near-sy");
}

/** Fixed-width letters reveal smoothly, then react individually to a nearby fine pointer. */
/** `radius` (px) sets how far from the cursor letters react; by default it follows the text height (110-200px). */
export function ScrambleText({ text, duration = 1100, reveal = "visible", scrambleOnHover = true, trigger = 0, radius: radiusProp }: { text: string; duration?: number; reveal?: "intro" | "visible"; scrambleOnHover?: boolean; trigger?: number; radius?: number }) {
  const intro = reveal === "intro";
  const skipReveal = intro ? REDUCED_MOTION : `${REDUCED_MOTION}, ${SIMPLE_VIEW}`;
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const proximityFrame = useRef(0);
  const observer = useRef<IntersectionObserver | null>(null);
  const cycle = useRef(0);
  const pointer = useRef({ x: -9999, y: -9999 });
  const lastProximityFlip = useRef(0);

  const clearProximity = useCallback(() => {
    ref.current?.querySelectorAll<HTMLElement>(".scramble-slot[data-near]").forEach(clearProximitySlot);
  }, []);

  const stopProximity = useCallback(() => {
    cancelAnimationFrame(proximityFrame.current);
    proximityFrame.current = 0;
    clearProximity();
  }, [clearProximity]);

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    stopProximity();
    ref.current?.querySelectorAll<HTMLElement>(".scramble-slot").forEach((slot) => {
      slot.removeAttribute("data-active");
      const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
      if (glyph) {
        glyph.removeAttribute("data-tone");
        glyph.textContent = slot.dataset["original"] ?? "";
      }
    });
  }, [stopProximity]);

  const run = useCallback(() => {
    observer.current?.disconnect();
    stopProximity();
    if (matchMedia(skipReveal).matches) {
      reset();
      return;
    }
    // Let an active reveal finish instead of snapping back to random letters on re-entry.
    if (frame.current || !ref.current) return;
    const slots = [...ref.current.querySelectorAll<HTMLElement>(".scramble-slot")];
    const threshold = intro ? 0 : Number.parseFloat(getComputedStyle(ref.current).fontSize) * 0.34;
    const widths = intro ? [] : slots.map(slot => slot.getBoundingClientRect().width);
    const letters = slots.flatMap((slot, i) => {
      const original = slot.dataset["original"] ?? "";
      const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
      if (!glyph || original.trim() === "") return [];
      const pool = intro ? introPool(original) : (widths[i] ?? 0) < threshold ? NARROW_GLYPHS : GLYPHS;
      glyph.dataset["tone"] = String((i + cycle.current) % 4);
      slot.dataset["active"] = "reveal";
      return [{ slot, glyph, original, pool, locked: false, lockAt: 0.16 + (i / Math.max(1, slots.length - 1)) * 0.60 }];
    });
    cycle.current += 1;
    const start = performance.now();
    const total = Math.max(500, duration);
    let lastFlip = -Infinity;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / total);
      const flip = now - lastFlip >= 42 + progress * progress * 65;
      if (flip) lastFlip = now;
      letters.forEach((letter) => {
        if (letter.locked) return;
        if (progress >= letter.lockAt) {
          letter.locked = true;
          // Keep the outgoing glyph while it fades, revealing the white original underneath.
          letter.slot.removeAttribute("data-active");
          letter.glyph.removeAttribute("data-tone");
        } else if (flip) {
          letter.glyph.textContent = letter.pool[Math.floor(Math.random() * letter.pool.length)] ?? letter.original;
        }
      });
      if (progress < 1) frame.current = requestAnimationFrame(step);
      else reset();
    };
    frame.current = requestAnimationFrame(step);
  }, [duration, intro, reset, skipReveal, stopProximity]);

  const proximityTick = useCallback((now: number) => {
    proximityFrame.current = 0;
    const root = ref.current;
    if (!root || frame.current || !scrambleOnHover || matchMedia(REDUCED_MOTION).matches) {
      clearProximity();
      return;
    }
    const rootBox = root.getBoundingClientRect();
    const radius = radiusProp ?? Math.min(200, Math.max(110, rootBox.height * 1.2));
    const { x, y } = pointer.current;
    if (x < rootBox.left - radius || x > rootBox.right + radius || y < rootBox.top - radius || y > rootBox.bottom + radius) {
      clearProximity();
      return;
    }

    const flip = now - lastProximityFlip.current > 52;
    if (flip) lastProximityFlip.current = now;
    let anyNear = false;
    const threshold = Number.parseFloat(getComputedStyle(root).fontSize) * 0.34;
    const slots = Array.from(root.querySelectorAll<HTMLElement>(".scramble-slot"));
    const bounds = slots.map(slot => slot.getBoundingClientRect());
    slots.forEach((slot, i) => {
      const original = slot.dataset["original"] ?? "";
      const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
      if (!glyph || original.trim() === "") return;
      const box = bounds[i];
      if (!box) return;
      const oldX = Number(slot.dataset["nearX"] ?? 0);
      const oldY = Number(slot.dataset["nearY"] ?? 0);
      const cx = box.left + box.width / 2 - oldX;
      const cy = box.top + box.height / 2 - oldY;
      const dx = x - cx;
      const dy = y - cy;
      const distance = Math.hypot(dx, dy);
      if (distance >= radius) {
        clearProximitySlot(slot);
        return;
      }

      anyNear = true;
      const influence = 1 - distance / radius;
      const eased = influence * influence * (3 - 2 * influence);
      const wave = Math.sin(now * 0.012 + i * 0.9);
      const nearX = (-dx / Math.max(24, distance)) * eased * 11;
      const nearY = -eased * (11 + 4 * Math.sin(now * 0.01 + i * 0.75));
      slot.dataset["active"] = "near";
      slot.dataset["near"] = "true";
      slot.dataset["nearX"] = nearX.toFixed(2);
      slot.dataset["nearY"] = nearY.toFixed(2);
      slot.style.setProperty("--near-x", `${nearX.toFixed(2)}px`);
      slot.style.setProperty("--near-y", `${nearY.toFixed(2)}px`);
      slot.style.setProperty("--near-r", `${((dx / radius) * eased * 12).toFixed(2)}deg`);
      slot.style.setProperty("--near-sx", (1 + eased * (0.16 + wave * 0.05)).toFixed(3));
      slot.style.setProperty("--near-sy", (1 + eased * (-0.08 + wave * 0.06)).toFixed(3));
      glyph.dataset["tone"] = String((i + Math.floor(now / 180)) % 4);
      if (influence > 0.58 && flip) {
        const narrow = box.width < threshold;
        const pool = narrow ? NARROW_GLYPHS : GLYPHS;
        glyph.textContent = pool[Math.floor(Math.random() * pool.length)] ?? original;
      } else if (influence <= 0.58) {
        glyph.textContent = original;
      }
    });
    if (anyNear) proximityFrame.current = requestAnimationFrame(proximityTick);
  }, [clearProximity, scrambleOnHover, radiusProp]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motion = matchMedia(skipReveal);
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const simpleView = matchMedia(SIMPLE_VIEW);
    if (intro) {
      run();
      el.removeAttribute("data-intro");
    } else if (!motion.matches && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting) run();
      });
      observer.current = io;
      io.observe(el);
    }
    const onMotionChange = () => {
      if (motion.matches) {
        observer.current?.disconnect();
        reset();
      }
    };
    const onVisibility = () => { if (document.hidden) reset(); };
    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || simpleView.matches || motion.matches || !scrambleOnHover) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      if (!proximityFrame.current && !frame.current) proximityFrame.current = requestAnimationFrame(proximityTick);
    };
    simpleView.addEventListener("change", stopProximity);
    motion.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibility);
    if (scrambleOnHover && finePointer.matches) window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", stopProximity);
    window.addEventListener("blur", reset);
    return () => {
      observer.current?.disconnect();
      observer.current = null;
      reset();
      simpleView.removeEventListener("change", stopProximity);
      motion.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", stopProximity);
      window.removeEventListener("blur", reset);
    };
  }, [text, intro, skipReveal, run, reset, proximityTick, scrambleOnHover, stopProximity]);

  useEffect(() => {
    if (trigger > 0) {
      // A shared section entry supersedes any individual scroll reveal still in progress.
      reset();
      run();
    }
  }, [trigger, run, reset]);

  return (
    <span ref={ref} aria-label={text} data-intro={intro ? "" : undefined} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
      <span aria-hidden="true">
        {[...text].map((ch, i) => (
          <span key={i} className="scramble-slot" data-original={ch === " " ? "\u00a0" : ch}>
            <span className="scramble-original">{ch === " " ? "\u00a0" : ch}</span>
            <span className="scramble-glyph">{ch === " " ? "\u00a0" : intro ? initialGlyph(ch, i) : ch}</span>
          </span>
        ))}
      </span>
    </span>
  );
}
