import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  CirclePlay,
  GripVertical,
  Minus,
  Plus,
  PencilLine,
  SlidersHorizontal,
  RotateCcw,
  X,
} from "lucide-react";
import { calculateBoard, framing, gridFor } from "../src/content/layout";
import {
  FEATURED_NAME,
  placements,
  type Asset,
  type Catalog,
  type Device,
  type Slot,
} from "../src/content/catalog";
import { assetUrl } from "../src/lib/asset-url";
import { editable, move, type Edit } from "./editor";

type Props = {
  tablet: boolean;
  data: Catalog;
  edit: Edit;
  page: string;
  device: Device;
  list: boolean;
  assets: Asset[];
  select: (id: string) => void;
};
type Drag = {
  pointer: number;
  source: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  dest: number;
  scroller: HTMLElement;
  frame: number;
};
const num = (i: number) => String(i + 1).padStart(2, "0");
function Range({
  label,
  value,
  change,
  min,
  max,
  step = 5,
}: {
  label: string;
  value: number;
  change: (value: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="frame-range">
      <span>
        {label}
        <b>{value}%</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
}
function BoardImage({ asset }: { asset: Asset }) {
  return asset.poster || asset.type === "image" ? (
    <img
      src={assetUrl(asset.poster ?? asset.src)}
      alt=""
      draggable={false}
      loading="lazy"
      style={framing(asset)}
    />
  ) : (
    <video src={assetUrl(asset.src)} muted playsInline preload="metadata" style={framing(asset)} />
  );
}
export function Board({ data, edit, page, device, list, assets, select, tablet }: Props) {
  const assigned = placements(data.galleries[page]!, device);
  const items = assets.map((a, i) => ({ ...a, ...assigned[i] }));
  const grid = gridFor(data.layout, device, page === FEATURED_NAME, items.length, tablet);
  const geometry = calculateBoard(items, grid);
  const [chosen, choose] = useState("");
  const [tools, expand] = useState(false);
  const [ghost, showGhost] = useState<{ source: number; dest: number } | null>(null);
  const [zoom, setZoom] = useState(100);
  const ghostRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const ignore = useRef(false);
  const index = Math.max(
    0,
    items.findIndex((a) => a.id === chosen),
  );
  const current = items[index]!;
  const height = current.height ?? 100;
  function update(changes: Partial<Slot>, reset = false) {
    edit((c) => {
      const slots = editable(c, page, device);
      const prev = slots[index]!;
      const result: Slot = reset ? { id: prev.id } : { ...prev, ...changes };
      if (result.size === 100) delete result.size;
      if (result.height === 100) delete result.height;
      if (!result.wide) delete result.wide;
      if (result.focusX === 50) delete result.focusX;
      if (result.focusY === 50) delete result.focusY;
      if (result.fit === "cover") delete result.fit;
      if (result.aspect === assets[index]?.aspect) delete result.aspect;
      slots[index] = result;
    });
  }
  function reveal(i: number) {
    requestAnimationFrame(() => {
      const node = board.current?.querySelector<HTMLElement>('[data-slot="' + i + '"]');
      const area = node?.closest<HTMLElement>(".content");
      if (!area || !node || !dock.current) return;
      const rect = node.getBoundingClientRect();
      const top =
        Math.max(area.getBoundingClientRect().top, dock.current.getBoundingClientRect().bottom) +
        10;
      const bottom = area.getBoundingClientRect().bottom - 14;
      if (rect.top < top || rect.top > bottom - 64 || rect.bottom > bottom)
        area.scrollTop += rect.top - top;
    });
  }
  function reorder(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    choose(items[from]!.id);
    edit((c) => move(editable(c, page, device), from, to));
    reveal(to);
  }
  function cancel() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    showGhost(null);
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cancel();
        expand(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      if (drag.current) cancelAnimationFrame(drag.current.frame);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", key);
    };
  }, []);
  function start(e: PointerEvent<HTMLElement>, source: number) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return;
    const scroller = e.currentTarget.closest<HTMLElement>(".content");
    if (!scroller) return;
    ignore.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointer: e.pointerId,
      source,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false,
      dest: source,
      scroller,
      frame: 0,
    };
  }
  function hit(d: Drag) {
    const el = document.elementFromPoint(d.x, d.y)?.closest<HTMLElement>("[data-slot]");
    return el && board.current?.contains(el) ? Number(el.dataset["slot"]) : -1;
  }
  function tick() {
    const d = drag.current;
    if (!d?.active) return;
    const area = d.scroller.getBoundingClientRect();
    const upper = dock.current?.getBoundingClientRect().bottom ?? area.top;
    const dy =
      d.y > area.bottom - 56
        ? Math.min(22, (d.y - area.bottom + 56) * 0.4)
        : d.y < upper + 55
          ? -Math.min(22, (upper + 55 - d.y) * 0.4)
          : 0;
    if (dy) d.scroller.scrollTop += dy;
    const dest = hit(d);
    if (dest !== d.dest) {
      d.dest = dest;
      showGhost({ source: d.source, dest });
    }
    if (ghostRef.current)
      ghostRef.current.style.transform =
        "translate3d(" +
        Math.max(6, Math.min(window.innerWidth - 165, d.x - 72)) +
        "px," +
        Math.max(6, d.y - 69) +
        "px,0)";
    d.frame = requestAnimationFrame(tick);
  }
  function track(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    d.x = e.clientX;
    d.y = e.clientY;
    if (!d.active && Math.hypot(d.x - d.startX, d.y - d.startY) > 6) {
      d.active = true;
      ignore.current = true;
      choose(items[d.source]!.id);
      showGhost({ source: d.source, dest: d.source });
      tick();
    }
  }
  function drop(e: PointerEvent) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (d.active) {
      d.x = e.clientX;
      d.y = e.clientY;
      reorder(d.source, hit(d));
      setTimeout(() => {
        ignore.current = false;
      }, 0);
    }
    cancel();
  }
  const toolbarSize = (by: number) => {
    update({ height: Math.min(175, Math.max(50, height + by)) });
    reveal(index);
  };
  return (
    <div className="arranger">
      <div className="dock" ref={dock}>
        <div className="arrange-bar">
          <div className="chosen-name">
            <span>{num(index)}</span>
            <strong>{current.title}</strong>
          </div>
          <div className="dock-group">
            <button
              aria-label="Move earlier"
              title="Move earlier"
              disabled={index === 0}
              onClick={() => reorder(index, index - 1)}
            >
              <ArrowLeft />
            </button>
            <label className="place-select" title="Move to position">
              <ArrowUpDown />
              <span>
                {index + 1} / {items.length}
              </span>
              <select
                aria-label="Move to position"
                value={index}
                onChange={(e) => reorder(index, +e.target.value)}
              >
                {items.map((m, i) => (
                  <option value={i} key={m.id}>
                    {num(i)} · {m.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              aria-label="Move later"
              title="Move later"
              disabled={index === items.length - 1}
              onClick={() => reorder(index, index + 1)}
            >
              <ArrowRight />
            </button>
          </div>
          <div className="dock-group quick-size">
            <button
              aria-label="Decrease frame height"
              title="Decrease height"
              disabled={height <= 50}
              onClick={() => toolbarSize(-10)}
            >
              <Minus />
            </button>
            <button
              title="Reset height"
              aria-label="Reset frame height"
              onClick={() => update({ height: 100 })}
            >
              {height}%
            </button>
            <button
              aria-label="Increase frame height"
              title="Increase height"
              disabled={height >= 175}
              onClick={() => toolbarSize(10)}
            >
              <Plus />
            </button>
          </div>
          <button
            className="dock-button"
            aria-label="Resize and crop"
            aria-expanded={tools}
            onClick={() => {
              expand(!tools);
              reveal(index);
            }}
          >
            <SlidersHorizontal />
            <span>Resize</span>
          </button>
          <button
            className="dock-button edit-button"
            aria-label={"Edit " + current.title}
            onClick={() => select(current.id)}
          >
            <PencilLine />
            <span>Edit</span>
          </button>
        </div>
        {tools && (
          <div className="frame-settings">
            <div className="frame-modes">
              <select
                aria-label="Frame shape"
                value={current.aspect}
                onChange={(e) => update({ aspect: e.target.value as Asset["aspect"] })}
              >
                <option value="portrait">Portrait</option>
                <option value="square">Square</option>
                <option value="landscape">Landscape</option>
              </select>
              <select
                aria-label="Image fit"
                value={current.fit ?? "cover"}
                onChange={(e) => update({ fit: e.target.value as "cover" | "contain" })}
              >
                <option value="cover">Fill frame</option>
                <option value="contain">Show full</option>
              </select>
              {grid.columns > 1 && (
                <button
                  aria-pressed={!!current.wide}
                  onClick={() => {
                    update({ wide: !current.wide });
                    reveal(index);
                  }}
                >
                  Full row
                </button>
              )}
              <button title="Reset frame" aria-label="Reset frame" onClick={() => update({}, true)}>
                <RotateCcw />
              </button>
              <button aria-label="Close frame controls" onClick={() => expand(false)}>
                <X />
              </button>
            </div>
            <div className="ranges">
              <Range
                label="Width"
                value={current.size ?? 100}
                min={50}
                max={100}
                change={(size) => update({ size })}
              />
              <Range
                label="Height"
                value={height}
                min={50}
                max={175}
                change={(height) => update({ height })}
              />
              {current.fit !== "contain" && (
                <>
                  <Range
                    label="Focus X"
                    value={current.focusX ?? 50}
                    min={0}
                    max={100}
                    change={(focusX) => update({ focusX })}
                  />
                  <Range
                    label="Focus Y"
                    value={current.focusY ?? 50}
                    min={0}
                    max={100}
                    change={(focusY) => update({ focusY })}
                  />
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="board-caption">
        <span>
          <GripVertical />
          Drag a number to move · Tap a tile to select
        </span>
        {!list && (
          <label>
            View
            <select
              aria-label="Editor zoom"
              value={zoom}
              onChange={(e) => setZoom(+e.target.value)}
            >
              {[50, 75, 100].map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className={"board-wrap" + (list ? " compact" : "")}>
        <div
          ref={board}
          className={"asset-board " + (list ? "rows" : "visual")}
          style={
            list
              ? {}
              : {
                  ...geometry.style,
                  width: zoom + "%",
                  maxWidth: device === "mobile" ? (grid.width * zoom) / 100 + "px" : undefined,
                }
          }
          onPointerMove={track}
          onPointerUp={drop}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {items.map((item, i) => (
            <article
              key={item.id}
              data-slot={i}
              className={
                "board-item" +
                (index === i ? " selected" : "") +
                (ghost?.dest === i ? " drop-here" : "") +
                (ghost?.source === i ? " moving" : "")
              }
              style={list ? {} : geometry.cells[i]}
            >
              <button
                className="work-image"
                aria-label={"Select " + item.title}
                aria-pressed={index === i}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse") start(e, i);
                }}
                onClick={() => {
                  if (!ignore.current) choose(item.id);
                }}
                onDoubleClick={() => select(item.id)}
              >
                <BoardImage asset={item} />
                <span className="board-label">
                  {item.type === "video" && <CirclePlay />}
                  <strong>{item.title}</strong>
                </span>
              </button>
              <button
                className="drag-handle"
                aria-label={"Move " + item.title}
                onPointerDown={(e) => start(e, i)}
                onKeyDown={(e) => {
                  if (["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(e.key)) {
                    e.preventDefault();
                    reorder(i, i + (/Left|Up/.test(e.key) ? -1 : 1));
                  }
                }}
                onClick={() => {
                  if (!ignore.current) choose(item.id);
                }}
              >
                <GripVertical />
                {num(i)}
              </button>
              <button
                className="board-edit"
                aria-label={"Open details for " + item.title}
                onClick={() => {
                  choose(item.id);
                  select(item.id);
                }}
              >
                <PencilLine />
              </button>
            </article>
          ))}
        </div>
      </div>
      {ghost &&
        createPortal(
          <div className="drag-ghost" ref={ghostRef}>
            {num(ghost.source)} → {ghost.dest < 0 ? "Cancel" : num(ghost.dest)}
          </div>,
          document.body,
        )}
    </div>
  );
}
