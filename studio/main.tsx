import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Box,
  Check,
  ChevronRight,
  CirclePlay,
  Eye,
  Film,
  FileSignature,
  GalleryVerticalEnd,
  Grid2X2,
  HardDrive,
  Cloud,
  LogOut,
  History as HistoryIcon,
  Image as Photo,
  Images,
  Layers3,
  List,
  Menu,
  PanelLeft,
  PencilLine,
  PenTool,
  Plus,
  Redo2,
  Search,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tags,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import "@fontsource/inter/400";
import "@fontsource/inter/500";
import "@fontsource/inter/600";
import "@fontsource/big-shoulders-display/900";
import "./editor.css";
import "./board.css";
import { type Asset, type Device, FEATURED_NAME, placements } from "../src/content/catalog";
import { Board } from "./board";
import { PhoneAccess } from "./phone";
import { online, differences, editable, request, useWorkspace, type Workspace } from "./editor";
import {
  AssetDialog,
  Devices,
  Dialog,
  History,
  LayoutDialog,
  Picker,
  Preview,
  Thumb,
  UploadDialog,
} from "./panels";
import { Pricing } from "./pricing";

const AgreementManager = lazy(() => import("./agreement-manager"));
const AGREEMENTS = "Agreements";
const ALL = "Asset library",
  PRICES = "Pricing";
const icons = [Star, Film, Box, Sparkles, Layers3, PenTool, Shapes];
type Panel =
  "upload" | "pick" | "layout" | "review" | "match" | "reset" | "history" | "about" | null;

export function App({ initial }: { initial: Workspace }) {
  const { draft, remote, edit, undo, canUndo, canRedo, busy, dirty, sync, failure } =
    useWorkspace(initial);
  const [page, go] = useState(
    /^#agreements(?:\/[a-f0-9]{32})?$/.test(location.hash) ? AGREEMENTS : FEATURED_NAME,
  );
  const agreements = page === AGREEMENTS;
  const [agreementState, setAgreementState] = useState<"clean" | "dirty" | "saving">("clean");
  const [query, search] = useState("");
  const [filter, setFilter] = useState("all");
  const [device, setDevice] = useState<Device>(() =>
    window.matchMedia("(max-width: 720px)").matches ? "mobile" : "desktop",
  );
  const [preview, toggle] = useState(false);
  const [widths, setWidths] = useState({ desktop: 1280, mobile: 390 });
  const [list, setList] = useState(false);
  const [drawer, openDrawer] = useState(false);
  const [panel, open] = useState<Panel>(null);
  const [selection, select] = useState("");
  const [category, setCategory] = useState(0);
  const [toast, notify] = useState("");

  const gallery = draft.galleries[page];
  const slots = gallery ? placements(gallery, device) : [];
  const library = page === ALL,
    pricing = page === PRICES;
  const pool = new Map(draft.media.map((m) => [m.id, m]));
  const items = gallery ? slots.map((s) => pool.get(s.id)!) : draft.media;
  const shown = library
    ? items.filter(
        (a) =>
          (filter === "all" || filter === a.type) &&
          a.title.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : items;
  const videoCount = items.filter((m) => m.type === "video").length;
  const selected = pool.get(selection);
  const index = slots.findIndex((s) => s.id === selection);
  const changed = differences(draft, remote.applied);
  const unlocked = !busy && !dirty && !remote.conflict;
  const nav = (name: string) => {
    if (agreements && name !== AGREEMENTS) {
      if (agreementState === "saving") return;
      if (
        agreementState === "dirty" &&
        !window.confirm("Leave without saving your agreement edits?")
      )
        return;
      setAgreementState("clean");
      history.replaceState(null, "", location.pathname + location.search);
    }
    if (name === AGREEMENTS && !agreements) {
      toggle(false);
      history.replaceState(null, "", "#agreements");
    }
    go(name);
    openDrawer(false);
    document.querySelector(".content")?.scrollTo(0, 0);
  };
  const close = () => open(null);
  const keyPage = pricing ? "pricing/" + draft.pricing[category]!.id : library ? "Home" : page;
  function add(files: Asset[]) {
    let total = 0;
    edit((c) => {
      for (const asset of files) {
        let known = c.media.find((m) => m.src === asset.src);
        if (!known) {
          known = asset;
          c.media.unshift(asset);
          if (!gallery) total++;
        }
        if (gallery) {
          const g = c.galleries[page]!;
          if ((g[device] ?? g.desktop).some((x) => x.id === known!.id)) continue;
          editable(c, page, device).push({ id: known.id });
          total++;
        }
      }
    });
    close();
    search("");
    setFilter("all");
    notify(
      total
        ? "Added " + total + (total === 1 ? " asset" : " assets") + " to " + page
        : "Already in " + page,
    );
    if (gallery && total)
      requestAnimationFrame(() => {
        const el = document.querySelector(".content");
        if (el) el.scrollTo(0, el.scrollHeight);
      });
  }
  useEffect(() => {
    if (!toast) return;
    const handle = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(handle);
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        openDrawer(false);
        return;
      }
      if (
        e.target instanceof HTMLElement &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
      )
        return;
      if (agreements || panel || selected) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo(e.shiftKey);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) void sync();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const deviceChange = (d: Device) => {
    setDevice(d);
    if ((gallery || pricing) && d === "mobile" && window.innerWidth > 1000) toggle(true);
  };
  return (
    <div className={"shell" + (drawer ? " show-menu" : "") + (preview ? " previewing" : "")}>
      {drawer && (
        <button
          aria-label="Dismiss navigation"
          className="shade"
          onClick={() => openDrawer(false)}
        />
      )}
      <aside className="sidebar">
        <div className="brand">
          <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M5 2h8v11h6V2h8v28h-8V19h-6v11H5z"
              transform="skewX(-9) translate(2 0)"
              fill="currentColor"
            />
          </svg>
          <strong>HEIMER STUDIOS</strong>
          <button
            className="icon hide-menu"
            aria-label="Close navigation"
            onClick={() => openDrawer(false)}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Studio">
          <h4>Workspace</h4>
          <button aria-current={library ? "page" : undefined} onClick={() => nav(ALL)}>
            <Images />
            {ALL}
            <span>{draft.media.length}</span>
          </button>
          <button aria-current={pricing ? "page" : undefined} onClick={() => nav(PRICES)}>
            <Tags />
            {PRICES}
          </button>
          <button aria-current={agreements ? "page" : undefined} onClick={() => nav(AGREEMENTS)}>
            <FileSignature />
            {AGREEMENTS}
          </button>
          <h4>Galleries</h4>
          {Object.entries(draft.galleries).map(([name, g], i) => {
            const Icon = icons[i] || GalleryVerticalEnd;
            return (
              <button
                key={name}
                onClick={() => nav(name)}
                aria-current={page === name ? "page" : undefined}
              >
                <Icon />
                {name}
                <span>{placements(g, device).length}</span>
              </button>
            );
          })}
        </nav>
        <div className="side-end">
          {online ? (
            <button
              disabled={busy || dirty || agreementState === "saving"}
              onClick={async () => {
                if (
                  agreementState === "dirty" &&
                  !window.confirm("Sign out and discard unsaved agreement changes?")
                )
                  return;
                const { cloud } = await import("./cloud");
                const { error } = await cloud.auth.signOut({ scope: "local" });
                if (error) notify("Sign out failed. Please retry.");
              }}
            >
              <LogOut />
              Sign out
            </button>
          ) : (
            <PhoneAccess />
          )}
          {!agreements && (
            <button onClick={() => open("history")}>
              <HistoryIcon />
              Version history
            </button>
          )}
          <button className="mac" onClick={() => open("about")}>
            <span className="local-icon">{online ? <Cloud /> : <HardDrive />}</span>
            <span>
              <strong>{online ? "Cloud workspace" : "Local workspace"}</strong>
              <small>{online ? "Private drafts" : "Saved on your Mac"}</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      {agreements ? (
        <Suspense fallback={<div className="toolbar">Loading agreements…</div>}>
          <AgreementManager
            cloudMode={online}
            menu={() => openDrawer(true)}
            onState={setAgreementState}
          />
        </Suspense>
      ) : (
        <div className="work">
          <header className="toolbar">
            <button
              aria-label="Open navigation"
              className="icon open-menu"
              onClick={() => openDrawer(true)}
            >
              <Menu />
            </button>
            <div className="crumb">
              <PanelLeft />
              Site editor <ChevronRight /> <b>{gallery ? "Galleries" : page}</b>
            </div>
            <div className={"saved" + (failure ? " unsaved" : "")}>
              <i />
              {failure
                ? "Not saved"
                : busy || dirty
                  ? "Saving…"
                  : remote.conflict
                    ? "Conflict"
                    : changed.length || remote.draft.media.length !== remote.applied.media.length
                      ? "Draft saved"
                      : online
                        ? "In sync"
                        : "On your Mac"}
            </div>
            <div className="history">
              <button
                className="icon"
                title="Undo (⌘Z)"
                aria-label="Undo"
                disabled={!canUndo}
                onClick={() => undo()}
              >
                <Undo2 />
              </button>
              <button
                className="icon"
                title="Redo (⇧⌘Z)"
                aria-label="Redo"
                disabled={!canRedo}
                onClick={() => undo(true)}
              >
                <Redo2 />
              </button>
            </div>
            <button
              className="secondary preview-btn"
              aria-label="Preview"
              aria-pressed={preview}
              onClick={() => toggle(!preview)}
            >
              <Eye />
              Preview
            </button>
            <button className="review" onClick={() => open("review")}>
              Review{changed.length > 0 && <span>{changed.length}</span>}
              <ArrowUpRight />
            </button>
          </header>
          <div className="workspace">
            <main className="content">
              <div className="inside">
                {(failure || remote.conflict) && (
                  <div className="error" role="alert">
                    {failure || "Your site files changed outside the editor."}
                    <button
                      className="plain"
                      onClick={() => (remote.conflict ? open("reset") : void sync())}
                    >
                      {remote.conflict ? "Reset draft" : "Retry"}
                    </button>
                  </div>
                )}
                <div className="page-title">
                  <div>
                    <h1>{page}</h1>
                    <p>
                      {pricing ? "5 services · 15 packages" : items.length + " assets"}
                      {!pricing && (
                        <>
                          <span>·</span>
                          {videoCount} videos<span>·</span>
                          {items.length - videoCount} photos
                        </>
                      )}
                    </p>
                  </div>
                  {!pricing && (
                    <div className="actions">
                      {gallery && (
                        <button className="secondary" onClick={() => open("pick")}>
                          <Plus />
                          From library
                        </button>
                      )}
                      <button className="primary" onClick={() => open("upload")}>
                        <Upload />
                        Upload
                      </button>
                    </div>
                  )}
                  {pricing && <Devices device={device} setDevice={deviceChange} />}
                </div>
                {pricing ? (
                  <Pricing
                    draft={draft}
                    edit={edit}
                    category={category}
                    setCategory={setCategory}
                  />
                ) : (
                  <>
                    <div className="tools">
                      {gallery ? (
                        <Devices device={device} setDevice={deviceChange} />
                      ) : (
                        <>
                          <label className="search">
                            <Search />
                            <input
                              value={query}
                              onChange={(e) => search(e.target.value)}
                              type="search"
                              placeholder="Search assets"
                            />
                          </label>
                          <select
                            value={filter}
                            aria-label="Media type"
                            onChange={(e) => setFilter(e.target.value)}
                          >
                            <option value="all">All media</option>
                            <option value="image">Photos</option>
                            <option value="video">Videos</option>
                          </select>
                        </>
                      )}
                      <div className="spacer" />
                      {page === FEATURED_NAME && (
                        <button
                          className="plain layout-button"
                          aria-label="Layout"
                          onClick={() => open("layout")}
                        >
                          <SlidersHorizontal />
                          Layout
                        </button>
                      )}
                      <div className="seg views">
                        <button
                          title="Grid view"
                          aria-label="Grid view"
                          aria-pressed={!list}
                          onClick={() => setList(false)}
                        >
                          <Grid2X2 />
                        </button>
                        <button
                          title="List view"
                          aria-label="List view"
                          aria-pressed={list}
                          onClick={() => setList(true)}
                        >
                          <List />
                        </button>
                      </div>
                    </div>
                    {gallery && device === "mobile" && (
                      <div className="linked">
                        {gallery.mobile === null ? (
                          "Linked to desktop. Editing here creates a mobile layout."
                        ) : (
                          <>
                            Custom mobile layout
                            <button className="plain" onClick={() => open("match")}>
                              <Undo2 />
                              Match desktop
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {gallery && items.length > 0 && (
                      <Board
                        key={page + device}
                        tablet={device === "mobile" && preview && widths.mobile === 768}
                        data={draft}
                        assets={items}
                        device={device}
                        page={page}
                        list={list}
                        edit={edit}
                        select={select}
                      />
                    )}
                    {library && (
                      <div className={list ? "media-list" : "media-grid"}>
                        {shown.map((m) => (
                          <article key={m.id} className="tile">
                            <button
                              className="media-open"
                              onClick={() => select(m.id)}
                              aria-label={"Edit " + m.title}
                            >
                              <div className="cover">
                                <Thumb asset={m} />
                                <span className="kind">
                                  {m.type === "video" ? <CirclePlay /> : <Photo />}
                                </span>
                              </div>
                              <div className="meta">
                                <strong>{m.title}</strong>
                                <small>
                                  {m.type === "video" ? "Video" : "Photo"} · {m.aspect}
                                </small>
                                <PencilLine className="pen" />
                              </div>
                            </button>
                          </article>
                        ))}
                      </div>
                    )}
                    {shown.length === 0 && (
                      <div className="empty">
                        <Images />
                        <h2>{library ? "No matching media" : "No work here yet"}</h2>
                        <p>
                          {library
                            ? "Try a different search or filter."
                            : "Upload a file or add a project from your library."}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </main>
            {preview && (
              <Preview
                key={device + keyPage}
                width={widths[device]}
                setWidth={(value) => setWidths((prev) => ({ ...prev, [device]: value }))}
                draft={draft}
                device={device}
                page={keyPage}
                close={() => toggle(false)}
              />
            )}
          </div>
        </div>
      )}
      {selected && (
        <AssetDialog
          item={selected}
          gallery={gallery ? page : null}
          slot={slots[index]}
          device={device}
          edit={edit}
          index={index}
          count={slots.length}
          close={() => select("")}
        />
      )}
      {panel === "upload" && (
        <UploadDialog
          destination={gallery ? page + " · " + device : ALL}
          done={add}
          close={close}
        />
      )}
      {panel === "pick" && (
        <Picker
          media={draft.media.filter((m) => !slots.some((s) => s.id === m.id))}
          add={add}
          close={close}
        />
      )}
      {panel === "layout" && (
        <LayoutDialog device={device} layout={draft.layout} edit={edit} close={close} />
      )}
      {panel === "match" && (
        <Dialog title="Match desktop?" close={close}>
          <div className="dlg-body">
            <p>
              The mobile arrangement for {page} will follow the desktop version again. Other
              galleries are unchanged.
            </p>
          </div>
          <div className="dlg-foot">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                edit((c) => {
                  c.galleries[page]!.mobile = null;
                });
                close();
              }}
            >
              Match desktop
            </button>
          </div>
        </Dialog>
      )}
      {panel === "about" && (
        <Dialog title={online ? "Cloud workspace" : "Local workspace"} close={close}>
          <div className="dlg-body">
            <p>
              {online
                ? "Edits are saved privately in the cloud."
                : "Edits are saved as a private draft on your Mac."}{" "}
              Preview shows the draft at the width you choose.
            </p>
            <p>
              Desktop edits also update linked mobile galleries. Mobile edits create a separate
              order, crop and selection for that gallery. Titles, video covers and prices are
              shared.
            </p>
            <p>
              {online
                ? "Review the changes and choose Publish to update the public website."
                : "Review and apply to update the local website files. Publishing online is separate."}
            </p>
          </div>
          <div className="dlg-foot">
            <button className="primary" onClick={close}>
              Got it
            </button>
          </div>
        </Dialog>
      )}
      {panel === "history" && (
        <History
          workspace={remote}
          close={close}
          restore={async (name) => {
            if (unlocked && (await sync("restore", name))) {
              notify("Version restored as a draft");
              close();
            } else if (!unlocked) notify("Wait for the current draft to save");
          }}
        />
      )}
      {panel === "review" && (
        <Dialog
          title="Review changes"
          close={() => {
            if (!busy) close();
          }}
        >
          <div className="dlg-body">
            <p>
              {changed.length
                ? online
                  ? "Publish these changes to heimerstudios.github.io? Visitors will see them the next time they load the site."
                  : "Apply these changes to your local website files. A backup of the previous version will be kept."
                : "No site changes to apply. Unassigned uploads stay in your private library."}
            </p>
            {changed.map((s, i) => (
              <div className="change" key={i}>
                <Check />
                {s}
              </div>
            ))}
            <div className="local-note">
              {online ? <Cloud /> : <HardDrive />}
              {online
                ? "Only items in a gallery will be public. Previous versions are available in Version history."
                : "Local only. Your live website will stay unchanged."}
            </div>
            {failure && <p className="problem">{failure}</p>}
          </div>
          <div className="dlg-foot">
            {changed.length > 0 && (
              <button className="plain warn" disabled={busy} onClick={() => open("reset")}>
                Discard draft
              </button>
            )}
            <button className="secondary" disabled={busy} onClick={close}>
              Back
            </button>
            <button
              className="primary"
              disabled={!unlocked || !changed.length}
              onClick={async () => {
                if (await sync("apply")) {
                  close();
                  notify(
                    online
                      ? "Published to heimerstudios.github.io"
                      : "Local site updated. Live site unchanged.",
                  );
                }
              }}
            >
              {online ? (busy ? "Publishing…" : "Publish") : "Apply locally"}
            </button>
          </div>
        </Dialog>
      )}
      {panel === "reset" && (
        <Dialog title="Discard current draft?" close={close}>
          <div className="dlg-body">
            <p>
              Reload the last applied site version. Unassigned uploads will leave the library. You
              can undo this until you reload the editor.
            </p>
          </div>
          <div className="dlg-foot">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await sync("reset")) close();
              }}
            >
              Discard draft
            </button>
          </div>
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          <Check />
          {toast}
        </div>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("editor")!);
if (online) {
  void import("./session")
    .then(({ Session }) => root.render(<Session>{(initial) => <App initial={initial} />}</Session>))
    .catch(() =>
      root.render(
        <div className="error">
          Unable to start Studio. <button onClick={() => location.reload()}>Reload</button>
        </div>,
      ),
    );
} else
  request<Workspace>("workspace")
    .then((data) => root.render(<App initial={data} />))
    .catch((e) =>
      root.render(
        <div className="error">
          Could not load the local workspace. {e.message}
          <button onClick={() => location.reload()}>Retry</button>
        </div>,
      ),
    );
