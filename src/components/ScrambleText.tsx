import { useCallback, useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHJKMNOPQRSTUVWXYZ023456789#@$%&*+?";
const NARROW_GLYPHS = "IL1!|/:;.";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const SIMPLE_VIEW = "(pointer: coarse), (max-width: 860px), (max-height: 560px)";

// Keep each reveal glyph inside the original letter’s slot in Big Shoulders Display.
function revealPool(ch: string) {
  if (ch === "I") return "I1!:.";
  if ("EFLT".includes(ch)) return "EFLJTZ7";
  if (ch === "M" || ch === "W") return "AKMNWXY4#%&";
  return "BCDEFGHJOPRSTUZ02356789+?";
}

// Keep prerender and hydration identical until the first random flip.
function initialGlyph(ch: string, index: number) {
  const pool = revealPool(ch);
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

// Direct touch uses the same fixed letter slots as the desktop effect. Measure once
// per gesture so moving a finger never forces a layout read on each frame.
function bindTouchScramble(el: HTMLElement, stopMouse: () => void, radius?: number) {
  const motion = matchMedia(REDUCED_MOTION);
  const heading = el.closest("h1, h2") ?? el;
  let cancel: (() => void) | undefined;

  function start(event: PointerEvent) {
    if (event.pointerType !== "touch" || !event.isPrimary || motion.matches) return;
    cancel?.();
    stopMouse();
    // A single heading can span several ScrambleText words or lines.
    const slots = [...heading.querySelectorAll<HTMLElement>(".scramble-touch .scramble-slot")];
    const letters = slots.flatMap((slot) => {
      const original = slot.dataset["original"] ?? "";
      const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
      if (!glyph || !original.trim()) return [];
      const box = slot.getBoundingClientRect();
      const pool = revealPool(original).replace(original, "");
      const restore = () => {
        if (slot.dataset["active"] !== "touch") return;
        slot.removeAttribute("data-active");
        glyph.removeAttribute("data-tone");
        glyph.textContent = original;
      };
      return [{ slot, glyph, original, box, pool, restore }];
    });
    const reach = radius ?? Math.min(90, Math.max(42, el.getBoundingClientRect().height * 0.76));
    const id = event.pointerId;
    const started = performance.now();
    let x = event.clientX, y = event.clientY;
    let frame = 0, lastFlip = -Infinity;
    let released = false;

    const listeners = new AbortController();
    const options = { passive: true, signal: listeners.signal };
    function stop() {
      listeners.abort();
      cancelAnimationFrame(frame);
      for (const letter of letters) letter.restore();
      cancel = undefined;
    }
    function tick(now: number) {
      // Keep quick taps visible briefly. A scroll cancellation always stops immediately.
      if (released && now - started >= 150) return stop();
      if (now - lastFlip >= 56) {
        lastFlip = now;
        for (const [i, { slot, glyph, original, box, pool, restore }] of letters.entries()) {
          // Never interrupt an opening or scroll reveal.
          if (slot.dataset["active"] === "reveal") continue;
          const dx = Math.max(box.left - x, 0, x - box.right);
          const dy = Math.max(box.top - y, 0, y - box.bottom);
          const distance = Math.hypot(dx, dy);
          if (distance > reach) { restore(); continue; }
          if (slot.dataset["active"] !== "touch") slot.dataset["active"] = "touch";
          glyph.dataset["tone"] = String((i + Math.floor(now / 180)) % 4);
          glyph.textContent = distance < reach * 0.65
            ? pool[Math.floor(Math.random() * pool.length)] ?? original
            : original;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function move(e: PointerEvent) {
      if (released || e.pointerId !== id) return;
      x = e.clientX;
      y = e.clientY;
    }
    function end(e: PointerEvent) {
      if (e.pointerId !== id) return;
      if (e.type === "pointercancel" || performance.now() - started >= 150) stop();
      else released = true;
    }
    cancel = stop;
    // The next contact (including a second finger for zoom) ends this gesture.
    window.addEventListener("pointerdown", stop, { ...options, capture: true });
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", end, options);
    window.addEventListener("pointercancel", end, options);
    window.addEventListener("blur", stop, options);
    window.addEventListener("resize", stop, options);
    document.addEventListener("visibilitychange", stop, options);
    motion.addEventListener("change", stop, options);
    frame = requestAnimationFrame(tick);
  }

  el.addEventListener("pointerdown", start, { passive: true });
  return () => {
    cancel?.();
    el.removeEventListener("pointerdown", start);
  };
}

/** Fixed-width letters reveal smoothly, then react to a nearby cursor or direct touch. */
/** `radius` (px) sets how far from the cursor letters react; by default it follows the text height (110-200px). */
export function ScrambleText({ text, duration = 1100, reveal = "visible", scrambleOnHover = true, trigger = 0, radius: radiusProp }: { text: string; duration?: number; reveal?: "intro" | "visible" | "scroll"; scrambleOnHover?: boolean; trigger?: number; radius?: number }) {
  const intro = reveal === "intro";
  const onScroll = reveal === "scroll";
  const fixedSlots = intro || onScroll;
  const skipReveal = fixedSlots ? REDUCED_MOTION : `${REDUCED_MOTION}, ${SIMPLE_VIEW}`;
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
    if (!onScroll) observer.current?.disconnect();
    stopProximity();
    if (matchMedia(skipReveal).matches) {
      reset();
      return;
    }
    // Let an active reveal finish instead of snapping back to random letters on re-entry.
    if (frame.current || !ref.current) return;
    const slots = [...ref.current.querySelectorAll<HTMLElement>(".scramble-slot")];
    const threshold = fixedSlots ? 0 : Number.parseFloat(getComputedStyle(ref.current).fontSize) * 0.34;
    const widths = fixedSlots ? [] : slots.map(slot => slot.getBoundingClientRect().width);
    const letters = slots.flatMap((slot, i) => {
      const original = slot.dataset["original"] ?? "";
      const glyph = slot.querySelector<HTMLElement>(".scramble-glyph");
      if (!glyph || original.trim() === "") return [];
      const pool = fixedSlots ? revealPool(original) : (widths[i] ?? 0) < threshold ? NARROW_GLYPHS : GLYPHS;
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
  }, [duration, fixedSlots, onScroll, reset, skipReveal, stopProximity]);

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
    } else if ((onScroll || !motion.matches) && "IntersectionObserver" in window) {
      // Only re-arm after a full exit, so a small scroll at the edge cannot restart the effect.
      let played = false;
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            played = false;
            if (onScroll && frame.current) reset();
          } else if (!played && !motion.matches && (!onScroll || entry.intersectionRatio >= 0.5)) {
            played = true;
            run();
          }
        }
      }, { threshold: onScroll ? [0, 0.5] : 0 });
      observer.current = io;
      io.observe(el);
    }
    const onMotionChange = () => {
      if (motion.matches) {
        if (!onScroll) observer.current?.disconnect();
        reset();
      }
    };
    const onVisibility = () => { if (document.hidden) reset(); };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !finePointer.matches || simpleView.matches || motion.matches || !scrambleOnHover) return;
      pointer.current = { x: event.clientX, y: event.clientY };
      if (!proximityFrame.current && !frame.current) proximityFrame.current = requestAnimationFrame(proximityTick);
    };
    const unbindTouch = scrambleOnHover ? bindTouchScramble(el, stopProximity, radiusProp) : undefined;
    simpleView.addEventListener("change", stopProximity);
    motion.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibility);
    if (scrambleOnHover && finePointer.matches) window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", stopProximity);
    window.addEventListener("blur", reset);
    return () => {
      observer.current?.disconnect();
      observer.current = null;
      unbindTouch?.();
      reset();
      simpleView.removeEventListener("change", stopProximity);
      motion.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", stopProximity);
      window.removeEventListener("blur", reset);
    };
  }, [text, intro, onScroll, skipReveal, run, reset, proximityTick, scrambleOnHover, stopProximity, radiusProp]);

  useEffect(() => {
    if (trigger > 0) {
      // A shared section entry supersedes any individual scroll reveal still in progress.
      reset();
      run();
    }
  }, [trigger, run, reset]);

  return (
    <span ref={ref} className={scrambleOnHover ? "scramble-touch" : undefined} aria-label={text} data-intro={intro ? "" : undefined} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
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
