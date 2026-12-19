import { describe, it, expect } from "vitest";
import { FEATURED_NAME, resolveGalleries, site } from "../content/catalog";
import { calculateBoard, framing, gridFor } from "../content/layout";
import { editable, move } from "../../studio/editor";

describe("gallery geometry", () => {
  it("places the first row left to right and gives the next item the first free space", () => {
    const items = resolveGalleries(site, "desktop")[FEATURED_NAME]!.slice(0, 4);
    const grid = gridFor(site.layout, "desktop", true, 4);
    grid.columns = 3;
    const { rects } = calculateBoard(
      items.map((m, i) => ({
        ...m,
        aspect: i === 1 ? "landscape" : "portrait",
        height: 100,
        size: 100,
        wide: false,
      })),
      grid,
    );
    expect(rects.slice(0, 3).map((r) => r.top)).toEqual([0, 0, 0]);
    expect(rects[1]!.left).toBeGreaterThan(rects[0]!.left);
    expect(rects[2]!.left).toBeGreaterThan(rects[1]!.left);
    expect(rects[3]!.left).toBe(rects[1]!.left);
    expect(rects[3]!.top).toBeCloseTo(rects[1]!.h + grid.gap);
  });
  it("keeps crop, size, height and full-row changes on a moved mobile asset only", () => {
    const draft = structuredClone(site);
    const collection = draft.galleries[FEATURED_NAME]!;
    collection.mobile = null;
    const desktop = structuredClone(collection.desktop);
    const mobile = editable(draft, FEATURED_NAME, "mobile");
    Object.assign(mobile[0]!, {
      size: 80,
      height: 120,
      wide: true,
      focusX: 35,
      focusY: 75,
      aspect: "square",
    });
    move(mobile, 0, 2);
    const items = resolveGalleries(draft, "mobile")[FEATURED_NAME]!;
    const grid = gridFor(draft.layout, "mobile", true, items.length);
    grid.columns = 2;
    const { rects } = calculateBoard(items, grid);
    expect(framing(items[2]!)).toMatchObject({ objectPosition: "35% 75%" });
    expect(rects[2]!.w).toBeCloseTo(grid.width * 0.8);
    expect(rects[2]!.h).toBeCloseTo(grid.width * 0.8 * 1.2);
    expect(collection.desktop).toEqual(desktop);
  });
  it("has no overlapping or clipped cards at all supported column counts", () => {
    const items = resolveGalleries(site, "desktop")[FEATURED_NAME]!.map((asset, i) => ({
      ...asset,
      size: 50 + (i % 6) * 10,
      height: 50 + (i % 6) * 25,
      wide: i % 7 === 0,
    }));
    for (const columns of [1, 2, 3, 4]) {
      for (const gap of [0, 14, 36]) {
        const grid = { width: columns > 2 ? 1230 : 342, columns, gap, feature: columns % 2 === 0 };
        const { height, rects } = calculateBoard(items, grid);
        const eps = 0.00001;
        for (const [i, a] of rects.entries()) {
          expect(a.left).toBeGreaterThanOrEqual(0);
          expect(a.left + a.w).toBeLessThanOrEqual(grid.width + eps);
          expect(a.top + a.h).toBeLessThanOrEqual(height + eps);
          for (const b of rects.slice(i + 1)) {
            expect(a.top).toBeLessThanOrEqual(b.top + eps);
            expect(
              a.left + a.w + gap <= b.left + eps ||
                b.left + b.w + gap <= a.left + eps ||
                a.top + a.h + gap <= b.top + eps,
            ).toBe(true);
          }
        }
      }
    }
  });
  it("uses one mobile column and two tablet columns on auto", () => {
    const layout = structuredClone(site.layout);
    layout.mobile.columns = 0;
    expect(gridFor(layout, "mobile", true, 17).columns).toBe(1);
    expect(gridFor(layout, "mobile", true, 17, true).columns).toBe(2);
  });
});
