import type { CSSProperties } from "react";
import type { Media } from "../components/works";
import type { Catalog, Device } from "./catalog";

export type Frame = {
  size?: number;
  height?: number;
  wide?: boolean;
  focusX?: number;
  focusY?: number;
};
export type Grid = { columns: number; width: number; gap: number; feature: boolean };

// Work in the same reference viewport in the editor and on the website.
// Scaling the complete board preserves the gaps and reading order at every width.
export function gridFor(
  layout: Catalog["layout"],
  device: Device,
  feature: boolean,
  count: number,
  tablet = false,
): Grid {
  const settings = layout[device];
  const small = device === "mobile";
  const width = small ? (tablet ? 720 : 342) : 1230;
  if (feature)
    return { feature, width, columns: settings.columns || (tablet ? 2 : 1), gap: settings.gap };
  const columns = Math.min(Math.max(1, count), small ? 2 : 3);
  return { feature, width: Math.min(width, columns * 320), columns, gap: 14 };
}

export function calculateBoard(items: Media[], grid: Grid) {
  const { columns, width, gap, feature } = grid;
  const unit = (width - (columns - 1) * gap) / columns;
  const bottoms = Array<number>(columns).fill(0);
  const rects = items.map((item) => {
    const wide = item.wide && columns > 1;
    const top = wide ? Math.max(...bottoms) : Math.min(...bottoms);
    const col = wide ? 0 : bottoms.indexOf(top);
    const lane = wide ? width : unit;
    const w = lane * ((item.size ?? 100) / 100);
    const ratio =
      item.aspect === "square"
        ? 1
        : item.aspect === "portrait"
          ? feature
            ? 16 / 9
            : 4 / 3
          : feature
            ? 9 / 16
            : 3 / 4;
    const h = (w * ratio * (item.height ?? 100)) / 100;
    const left = col * (unit + gap) + (lane - w) / 2;
    if (wide) bottoms.fill(top + h + gap);
    else bottoms[col] = top + h + gap;
    return { left, top, w, h };
  });
  const height = Math.max(0, ...bottoms) - (items.length ? gap : 0);
  const style: CSSProperties = {
    position: "relative",
    display: "block",
    aspectRatio: height ? width + " / " + height : "auto",
  };
  const cells = rects.map(({ left, top, w, h }): CSSProperties => ({
    position: "absolute",
    left: (left / width) * 100 + "%",
    top: (top / height) * 100 + "%",
    width: (w / width) * 100 + "%",
    height: (h / height) * 100 + "%",
  }));
  return { style, cells, rects, height };
}

export function framing(m: Media): CSSProperties {
  return {
    objectFit: m.fit ?? "cover",
    objectPosition: (m.focusX ?? 50) + "% " + (m.focusY ?? 50) + "%",
  };
}
