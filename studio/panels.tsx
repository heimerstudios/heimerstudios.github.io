import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Maximize2,
  Minimize2,
  Image as Photo,
  Monitor,
  Smartphone,
  X,
  FileClock,
  RotateCcw,
  UploadCloud,
  Search,
  SquarePlay,
} from "lucide-react";
import {
  type Asset,
  type Device,
  type Catalog,
  type Slot,
  FEATURED_NAME,
} from "../src/content/catalog";
import { assetUrl } from "../src/lib/asset-url";
import { online, editable, move, ingest, ACCEPT, type Edit, type Workspace } from "./editor";

export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="modal-inner">
        <div className="dlg-title">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Devices({ device, setDevice }: { device: Device; setDevice: (d: Device) => void }) {
  return (
    <div className="seg" aria-label="Layout to edit">
      <button aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>
        <Monitor />
        Desktop
      </button>
      <button aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>
        <Smartphone />
        Mobile
      </button>
    </div>
  );
}
export function Thumb({ asset }: { asset: Asset }) {
  return asset.type === "image" || asset.poster ? (
    <img
      draggable={false}
      decoding="async"
      loading="lazy"
      src={assetUrl(asset.poster || asset.src)}
      alt=""
    />
  ) : (
    <video muted playsInline preload="metadata" src={assetUrl(asset.src)} />
  );
}
export function Preview({
  width,
  setWidth,
  draft,
  device,
  page,
  close,
}: {
  width: number;
  setWidth: (n: number) => void;
  draft: Catalog;
  device: Device;
  page: string;
  close: () => void;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const view = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(0);
  const [jump, setJump] = useState(false);
  const [full, maximize] = useState(false);
  const height =
    width <= 430 ? (width === 320 ? 568 : width === 390 ? 844 : 932) : width === 768 ? 1024 : 850;
  const href =
    (online ? "/admin/" : "/") + "preview.html?page=" + encodeURIComponent(jump ? "Home" : page);
  const sizes = device === "mobile" ? [320, 390, 430, 768] : [1024, 1280, 1440];
  useEffect(() => {
    const node = view.current!;
    const observer = new ResizeObserver(([entry]) => {
      if (entry)
        setScale(
          Math.min(
            1,
            (entry.contentRect.width - 4) / width,
            (entry.contentRect.height - 4) / height,
          ),
        );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, height]);
  useEffect(() => {
    const send = () =>
      ref.current?.contentWindow?.postMessage(
        {
          type: "studio-preview",
          draft: online
            ? {
                ...draft,
                media: draft.media.map((a) => ({
                  ...a,
                  src: assetUrl(a.src),
                  ...(a.poster ? { poster: assetUrl(a.poster) } : {}),
                })),
              }
            : draft,
        },
        location.origin,
      );
    const ready = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === ref.current?.contentWindow &&
        e.data?.type === "preview-ready"
      )
        send();
    };
    window.addEventListener("message", ready);
    send();
    return () => window.removeEventListener("message", ready);
  }, [draft]);
  return (
    <aside className={full ? "preview expanded" : "preview"}>
      <div className="preview-nav">
        <strong>Site preview</strong>
        <select
          aria-label="Preview width"
          value={width}
          onChange={(e) => setWidth(+e.target.value)}
        >
          {sizes.map((w) => (
            <option key={w} value={w}>
              {w} px
            </option>
          ))}
        </select>
        <button
          className="icon"
          aria-label={full ? "Shrink preview" : "Expand preview"}
          onClick={() => maximize(!full)}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
        <button className="icon" aria-label="Close preview" onClick={close}>
          <X />
        </button>
      </div>
      <div className="stage" ref={view}>
        <div className="screen" style={{ width: width * scale, height: height * scale }}>
          <iframe
            ref={ref}
            src={href}
            title="Website preview"
            style={{ width, height, transform: "scale(" + scale + ")" }}
          />
        </div>
      </div>
      <div className="preview-foot">
        {page !== "Home" && (
          <button className="plain" onClick={() => setJump(!jump)}>
            {jump ? "Back to section" : "View from top"}
            <ArrowUpRight />
          </button>
        )}
        <span>
          {width} × {height}
        </span>
      </div>
    </aside>
  );
}

export function UploadDialog({
  destination,
  done,
  close,
}: {
  destination: string;
  done: (assets: Asset[]) => void;
  close: () => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState("");
  const [problem, setProblem] = useState("");
  const pick = useRef<HTMLInputElement>(null);
  const add = (list: FileList | null) => {
    if (list) {
      setFiles((old) => [...old, ...Array.from(list)]);
      setProblem("");
    }
  };
  async function upload() {
    const items: Asset[] = [];
    try {
      for (const file of files) {
        setProgress(items.length + 1 + " / " + files.length + " · " + file.name);
        items.push(await ingest(file));
      }
      done(items);
    } catch (e) {
      setProblem((e as Error).message);
      setProgress("");
    }
  }
  return (
    <Dialog
      title="Upload media"
      close={() => {
        if (!progress) close();
      }}
    >
      <div className="dlg-body">
        <p>
          Adding to <b>{destination}</b>
        </p>
        <button
          className="drop"
          disabled={!!progress}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            add(e.dataTransfer.files);
          }}
          onClick={() => pick.current?.click()}
        >
          <UploadCloud />
          <strong>Drop files or browse</strong>
          <small>JPG, PNG, WebP, MP4 or WebM · Up to {online ? 50 : 95} MB each</small>
        </button>
        <input
          type="file"
          ref={pick}
          hidden
          multiple
          accept={ACCEPT}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
        <p>
          Video covers are generated automatically.{" "}
          {online
            ? "Uploads stay private until you publish them in a gallery."
            : "Files are saved to the Mac."}
        </p>
        {files.map((f, i) => (
          <div className="file-row" key={i}>
            {f.type.startsWith("video") ? <SquarePlay /> : <Photo />}
            <span>{f.name}</span>
            <small>{(f.size / 1048576).toFixed(1)} MB</small>
            <button
              className="icon"
              disabled={!!progress}
              aria-label={"Remove " + f.name}
              onClick={() => setFiles(files.filter((_, n) => n !== i))}
            >
              <X />
            </button>
          </div>
        ))}
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {progress && <p role="status">Processing {progress}</p>}
      </div>
      <div className="dlg-foot">
        <button className="secondary" disabled={!!progress} onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={!files.length || !!progress}
          onClick={() => void upload()}
        >
          {progress ? "Uploading…" : "Upload" + (files.length ? " " + files.length : "")}
        </button>
      </div>
    </Dialog>
  );
}

export function Picker({
  media,
  add,
  close,
}: {
  media: Asset[];
  add: (items: Asset[]) => void;
  close: () => void;
}) {
  const [selected, set] = useState<Asset[]>([]);
  const [filter, search] = useState("");
  const filtered = media.filter((a) => a.title.toLowerCase().includes(filter.toLowerCase()));
  return (
    <Dialog title="Add from library" wide close={close}>
      <div className="dlg-body">
        <label className="search">
          <Search />
          <input
            type="search"
            placeholder="Find photos and videos"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {!filtered.length && <p>No matching assets available to add.</p>}
        <div className="chooser">
          {filtered.map((a) => {
            const active = selected.includes(a);
            return (
              <button
                key={a.id}
                aria-pressed={active}
                onClick={() => set(active ? selected.filter((v) => v !== a) : [...selected, a])}
              >
                <Thumb asset={a} />
                <span>{a.title}</span>
                {active && (
                  <b>
                    <Check />
                  </b>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="dlg-foot">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={!selected.length} onClick={() => add(selected)}>
          Add selected ({selected.length})
        </button>
      </div>
    </Dialog>
  );
}

type AssetProps = {
  item: Asset;
  gallery: string | null;
  slot: Slot | undefined;
  device: Device;
  edit: Edit;
  index: number;
  count: number;
  close: () => void;
};
export function AssetDialog({
  item,
  gallery,
  slot,
  device,
  edit,
  index,
  count,
  close,
}: AssetProps) {
  const [title, setTitle] = useState(item.title);
  const [poster, setPoster] = useState(item.poster);
  const [at, setAt] = useState(String(index + 1));
  const [aspect, setAspect] = useState(slot?.aspect || item.aspect);
  const [fit, setFit] = useState(slot?.fit ?? "cover");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [remove, confirm] = useState(false);
  const cover = async (file: File) => {
    setBusy(true);
    setProblem("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose a photo.");
      setPoster((await ingest(file)).src);
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  function save() {
    edit((data) => {
      const a = data.media.find((m) => m.id === item.id)!;
      a.title = title.trim();
      if (poster) a.poster = poster;
      if (
        gallery &&
        (aspect !== (slot?.aspect ?? item.aspect) ||
          fit !== (slot?.fit ?? "cover") ||
          +at !== index + 1)
      ) {
        const slots = editable(data, gallery, device);
        const target = slots[index]!;
        if (aspect === a.aspect) delete target.aspect;
        else target.aspect = aspect;
        if (fit === "cover") delete target.fit;
        else target.fit = fit;
        move(slots, index, +at - 1);
      }
    });
    close();
  }
  return (
    <Dialog title={item.type === "image" ? "Edit photo" : "Edit video"} close={close}>
      <div className="dlg-body">
        <div className="player">
          {item.type === "image" ? (
            <img src={assetUrl(item.src)} alt={item.title} />
          ) : (
            <video
              controls
              playsInline
              preload="metadata"
              src={assetUrl(item.src)}
              poster={poster ? assetUrl(poster) : undefined}
            />
          )}
        </div>
        <label>
          Title <small>Shared across galleries</small>
          <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </label>
        {item.type === "video" && (
          <div className="poster">
            {poster && <img src={assetUrl(poster)} alt="Current cover" />}
            <label className="secondary">
              {busy ? "Uploading…" : "Change cover"}
              <input
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  if (e.target.files?.[0]) void cover(e.target.files[0]);
                }}
              />
            </label>
          </div>
        )}
        {problem && (
          <p role="alert" className="problem">
            {problem}
          </p>
        )}
        {gallery && (
          <>
            <p className="rule">
              <b>{gallery}</b> · {device} arrangement
            </p>
            <div className="form-grid">
              <label>
                Position
                <input
                  type="number"
                  min={1}
                  max={count}
                  value={at}
                  onChange={(e) => setAt(e.target.value)}
                />
              </label>
              <label>
                Frame
                <select
                  value={aspect}
                  onChange={(e) => setAspect(e.target.value as Asset["aspect"])}
                >
                  <option value="landscape">Landscape</option>
                  <option value="portrait">Portrait</option>
                  <option value="square">Square</option>
                </select>
              </label>
              <label>
                Image fit
                <select value={fit} onChange={(e) => setFit(e.target.value as "cover" | "contain")}>
                  <option value="cover">Fill frame</option>
                  <option value="contain">Show full</option>
                </select>
              </label>
            </div>
            {remove ? <p>Remove from this layout? The file will stay in your library.</p> : null}
          </>
        )}
      </div>
      <div className="dlg-foot">
        {gallery && (
          <button
            className="plain warn"
            onClick={() => {
              if (!remove) return confirm(true);
              edit((data) => {
                editable(data, gallery, device).splice(index, 1);
              });
              close();
            }}
          >
            {remove ? "Confirm removal" : "Remove from gallery"}
          </button>
        )}
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          disabled={
            busy ||
            !title.trim() ||
            !!(gallery && (!Number.isInteger(+at) || +at < 1 || +at > count))
          }
          onClick={save}
        >
          Save
        </button>
      </div>
    </Dialog>
  );
}

export function LayoutDialog({
  device,
  layout,
  edit,
  close,
}: {
  device: Device;
  layout: Catalog["layout"];
  edit: Edit;
  close: () => void;
}) {
  const [v, set] = useState(layout[device]);
  return (
    <Dialog title="Featured work layout" close={close}>
      <div className="dlg-body">
        <p>
          Change the {device} grid. Items fill the shortest column in order, starting at the top
          left.
        </p>
        <label>
          Columns
          <select value={v.columns} onChange={(e) => set({ ...v, columns: +e.target.value })}>
            {(device === "mobile" ? [0, 1, 2] : [1, 2, 3, 4]).map((n) => (
              <option key={n} value={n}>
                {n || "Auto · 1 on phones, 2 on tablets"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Spacing · {v.gap} px
          <input
            type="range"
            min={0}
            max={36}
            value={v.gap}
            onChange={(e) => set({ ...v, gap: +e.target.value })}
          />
        </label>
      </div>
      <div className="dlg-foot">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button
          className="primary"
          onClick={() => {
            edit((c) => {
              c.layout[device] = v;
            });
            close();
          }}
        >
          Save layout
        </button>
      </div>
    </Dialog>
  );
}

export function History({
  workspace,
  restore,
  close,
}: {
  workspace: Workspace;
  restore: (id: string) => void;
  close: () => void;
}) {
  return (
    <Dialog title={online ? "Published versions" : "Local history"} close={close}>
      <div className="dlg-body">
        <p>
          Restore a previous version as a draft.{" "}
          {online
            ? "Review and publish to make it live."
            : "Your current site files stay unchanged until you review and apply it."}
        </p>
        {workspace.backups.map((name) => (
          <button key={name} className="history-row" onClick={() => restore(name)}>
            <FileClock />
            {new Date(Number(name.split(".")[0])).toLocaleString("en-IN")}
            <RotateCcw />
          </button>
        ))}
        {!workspace.backups.length && (
          <p>
            No previous versions yet.{" "}
            {online
              ? "Publishing saves up to 12 previous versions."
              : "Each local update creates a backup."}
          </p>
        )}
      </div>
      <div className="dlg-foot">
        <button className="secondary" onClick={close}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
