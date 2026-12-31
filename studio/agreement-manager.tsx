import { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  Copy,
  Eye,
  FileText,
  FilePenLine,
  CalendarDays,
  Wallet,
  UserRound,
  LockKeyhole,
  Menu,
  PanelLeft,
  Plus,
  Search,
  PenLine,
} from "lucide-react";
import type { Doc } from "../src/components/legal-terms";
import { request } from "./editor";
import { ClientForm, TemplateForm, type Step } from "./agreement-forms";
import { DocumentPreview } from "./agreement-document";
import {
  duplicate,
  hasCustom,
  labels,
  latest,
  newDraft,
  nextDraft,
  nextVersion,
  originals,
  problem,
  seed,
  validBlock,
  uid,
  when,
  privateLocation,
  type Book,
  type Draft,
} from "./agreements";
import "./agreements.css";

const symbols = [FileText, FilePenLine, CalendarDays, UserRound, Wallet];
type Editor = { kind: "draft"; draft: Draft } | { kind: "template"; doc: Doc };
type Props = {
  cloudMode?: boolean;
  menu: () => void;
  onState: (v: "clean" | "dirty" | "saving") => void;
};
function IntroArt() {
  return (
    <svg className="ag-art" viewBox="0 0 250 155" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ag-sheet" x2=".9" y2="1">
          <stop stopColor="#454545" />
          <stop offset="1" stopColor="#111" />
        </linearGradient>
        <linearGradient id="ag-ink">
          <stop stopColor="#777" />
          <stop offset=".6" stopColor="#fff" />
          <stop offset="1" stopColor="#555" />
        </linearGradient>
      </defs>
      <g transform="rotate(-13 116 77)" stroke="#454545">
        <rect x="73" y="21" width="82" height="111" rx="6" fill="#171717" />
        <path d="M85 43h50M85 53h37M85 63h50" />
      </g>
      <g transform="rotate(8 129 77)">
        <rect x="91" y="16" width="83" height="116" rx="5" fill="url(#ag-sheet)" stroke="#888" />
        <path d="M103 28h4v5h4v-5h4v14h-4v-6h-4v6h-4z" fill="#eee" />
        <path d="M103 55h58M103 62h50M103 69h58M103 76h38M103 115h58" stroke="#898989" />
        <path d="M104 109q34-38 16-11t4 2q12-12 7 0t18-3" stroke="white" strokeWidth="1.4" />
      </g>
      <g transform="rotate(38 167 92)">
        <path d="M162 44q5-7 10 0v56l-5 16-5-16z" fill="url(#ag-ink)" />
        <path d="M162 54h10M162 98h10" stroke="#151515" strokeWidth="2" />
      </g>
    </svg>
  );
}
function Home({
  book,
  edit,
  archive,
  busy,
}: {
  book: Book;
  edit: (s: Editor) => void;
  archive: (d: Draft) => void;
  busy: boolean;
}) {
  const [archived, view] = useState(false);
  const [search, query] = useState("");
  const drafts = book.drafts.filter((d) => d.archived === archived);
  const visible = drafts.filter((d) =>
    [d.name, d.email, d.company, d.project, d.id, d.service]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  function create(type: Draft["type"]) {
    edit({ kind: "draft", draft: { ...newDraft(book), type } });
  }
  return (
    <div className="ag-home">
      <div className="ag-title">
        <div>
          <h1>Agreements</h1>
          <p>Manage client drafts and studio templates.</p>
        </div>
        <button className="primary" onClick={() => create("short")} disabled={busy}>
          <Plus />
          New agreement
        </button>
      </div>
      <div className="ag-columns">
        <section className="ag-list">
          <div className="ag-tabs">
            {[false, true].map((a) => (
              <button
                key={String(a)}
                aria-pressed={a === archived}
                onClick={() => {
                  view(a);
                  query("");
                }}
              >
                {a ? "Archive" : "Client drafts"}
                <span>{book.drafts.filter((x) => x.archived === a).length}</span>
              </button>
            ))}
          </div>
          {drafts.length > 0 && (
            <label className="ag-search">
              <Search />
              <input
                aria-label="Search drafts"
                placeholder="Search by client or project"
                type="search"
                value={search}
                onChange={(e) => query(e.target.value)}
              />
            </label>
          )}
          {!drafts.length && !archived ? (
            <div className="ag-start">
              <IntroArt />
              <h2>Create your first agreement</h2>
              <p>
                Choose an order type. Start with the studio terms and tailor a copy for each client.
              </p>
              <div className="ag-options">
                {(["short", "long"] as const).map((t) => (
                  <button key={t} className="secondary" onClick={() => create(t)}>
                    {labels[t]}
                    <ArrowUpRight />
                  </button>
                ))}
              </div>
            </div>
          ) : !visible.length ? (
            <div className="ag-start">
              <Archive />
              <h2>{drafts.length ? "No matching drafts" : "Archive is empty"}</h2>
              <p>
                {drafts.length ? "Try a different search." : "Archived drafts will appear here."}
              </p>
            </div>
          ) : (
            visible.map((d) => (
              <div className="ag-draft" key={d.id}>
                <button
                  className="ag-open"
                  disabled={busy || archived}
                  onClick={() => edit({ kind: "draft", draft: d })}
                >
                  <strong>{d.project || d.name}</strong>
                  <span>
                    {[d.name || d.company, labels[d.type], hasCustom(d) ? "Custom" : "Standard"]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <small>
                    {when(d.date)} · {d.id.slice(0, 8).toUpperCase()}
                  </small>
                </button>
                {!archived && (
                  <button
                    className="icon"
                    title="Reuse this template for another client"
                    aria-label="Reuse template for another client"
                    disabled={busy}
                    onClick={() => edit({ kind: "draft", draft: duplicate(book, d) })}
                  >
                    <Copy />
                  </button>
                )}
                <button
                  className="icon"
                  disabled={busy}
                  title={archived ? "Restore draft" : "Archive draft"}
                  aria-label={archived ? "Restore draft" : "Archive draft"}
                  onClick={() => archive(d)}
                >
                  {archived ? <ArchiveRestore /> : <Archive />}
                </button>
              </div>
            ))
          )}
        </section>
        <section className="ag-library">
          <div className="ag-row">
            <h2>Templates</h2>
            <small>{originals.length} documents</small>
          </div>
          {originals.map(({ id }, i) => {
            const version = latest(book, id),
              Icon = symbols[i]!;
            return (
              <div key={id}>
                {(i === 0 || i === 3) && (
                  <h4>{i === 0 ? "Client agreements" : "Editor onboarding"}</h4>
                )}
                <button
                  className="ag-template"
                  disabled={busy}
                  onClick={() => edit({ kind: "template", doc: version.doc })}
                >
                  <span className="ag-symbol">
                    <Icon />
                  </span>
                  <span>
                    {labels[id]}
                    <small>
                      R{version.number} ·{" "}
                      {version.date ? "Updated " + when(version.date) : "Studio original"}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              </div>
            );
          })}
        </section>
      </div>
      <div className="ag-note">
        <LockKeyhole />
        <p>
          Private workspace. Saving here won’t publish terms, send emails or change signed
          agreements.
        </p>
      </div>
    </div>
  );
}
export default function AgreementManager({ menu, onState, cloudMode = false }: Props) {
  const [book, load] = useState<Book | null>(null);
  const [editor, open] = useState<Editor | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState("");
  const [step, setStep] = useState<Step>("Details");
  const [preview, show] = useState(false);
  const [anchor, point] = useState({ key: "" });
  const [message, notify] = useState("");
  const [reload, retry] = useState(0);
  const saving = useRef(false);
  const originalDraft = useRef<Draft | null>(null);
  const draft = editor?.kind === "draft" ? editor.draft : null;
  const doc = editor?.kind === "template" ? editor.doc : null;
  const existing = book && draft ? book.drafts.find((d) => d.id === draft.id) : undefined;
  const base = book && doc ? latest(book, doc.id) : undefined;
  const privateTerms = draft && (draft.pinned["common"] !== 1 || draft.pinned[draft.type] !== 1);
  const clauseEdits = draft && Object.keys(draft.changes).length > 0;
  const edited = doc
    ? JSON.stringify(doc) !== JSON.stringify(base?.doc)
    : draft
      ? JSON.stringify(draft) !== JSON.stringify(existing ?? originalDraft.current)
      : false;
  const dirty = edited || !!note;
  useEffect(() => {
    let cancelled = false;
    request<Book | null>("agreements")
      .then((data) => {
        if (cancelled) return;
        const initial = data ?? seed();
        load(initial);
        const id = location.hash.split("/")[1];
        if (id) {
          const saved = initial.drafts.find((d) => d.id === id && !d.archived);
          if (saved) open({ kind: "draft", draft: saved });
          else {
            warn("This draft was archived or is unavailable in this workspace.");
            history.replaceState(null, "", privateLocation());
          }
        }
      })
      .catch((e) => {
        if (!cancelled) warn(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [reload]);
  useEffect(() => {
    onState(busy ? "saving" : dirty ? "dirty" : "clean");
    if (!dirty && !busy) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, busy, onState]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notify(""), 3200);
    return () => clearTimeout(t);
  }, [message]);
  function start(next: Editor | null) {
    if (busy || (dirty && !window.confirm("Discard unsaved agreement changes?"))) return;
    originalDraft.current = next?.kind === "draft" ? next.draft : null;
    history.replaceState(
      null,
      "",
      privateLocation(originalDraft.current?.date ? originalDraft.current : undefined),
    );
    open(next);
    warn("");
    notify("");
    setNote("");
    show(false);
    setStep("Details");
    point({ key: "" });
  }
  async function persist(data: Book, success: string, leave = false) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    warn("");
    try {
      const updated = await request<Book>("agreements", data);
      load(updated);
      if (leave) {
        open(null);
        setNote("");
        show(false);
      } else if (draft) {
        open({ kind: "draft", draft: updated.drafts.find((d) => d.id === draft.id)! });
        history.replaceState(null, "", privateLocation(draft));
      }
      notify(success);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Unable to save. Please retry.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  function usePublished() {
    if (!draft || !privateTerms || clauseEdits || busy || (existing && dirty)) return;
    // A saved draft keeps its original references. Only a fresh copy may change them.
    const signing = {
      ...draft,
      id: existing ? uid() : draft.id,
      date: "",
      invite: undefined,
      pinned: { common: 1, short: 1, long: 1 },
    };
    if (existing) {
      history.replaceState(null, "", privateLocation());
      originalDraft.current = null;
    }
    open({ kind: "draft", draft: signing });
    setStep("Details");
    point({ key: "" });
    warn("");
    notify("Published terms v1.1 selected. Review and save before sharing.");
  }
  function link(create: boolean) {
    if (!existing || !book || busy || dirty || !cloudMode) return;
    const updated = { ...existing, invite: create ? uid() : undefined };
    void persist(nextDraft(book, updated), create ? "Client link ready" : "Client link revoked");
  }
  function save() {
    if (!book || busy) return;
    if (draft) {
      const msg = problem(book, draft);
      if (msg) {
        warn(msg);
        show(false);
        return;
      }
      if (
        draft.invite &&
        !window.confirm(
          "Saving edits revokes the existing client link. Create a new link after saving. Continue?",
        )
      )
        return;
      void persist(
        nextDraft(book, { ...draft, invite: undefined }),
        cloudMode ? "Draft saved privately in the cloud" : "Draft saved on this Mac",
      );
    } else if (doc && base) {
      if (!doc.title.trim() || !doc.blocks.every(validBlock)) {
        warn("Complete the title and empty template fields before saving.");
        show(false);
        return;
      }
      if (!edited) {
        warn("Change the document before creating a version.");
        return;
      }
      void persist(
        nextVersion(book, doc, note),
        "Saved " + labels[doc.id] + " R" + (base.number + 1),
        true,
      );
    }
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (editor && edited && !busy) save();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  function focus(key: string) {
    point((old) => (old.key === key ? old : { key }));
  }
  return (
    <div className="work ag">
      <header className="toolbar">
        <button className="icon open-menu" aria-label="Open navigation" onClick={menu}>
          <Menu />
        </button>
        {editor ? (
          <button
            className="ag-back"
            aria-label="Agreements"
            disabled={busy}
            onClick={() => start(null)}
          >
            <ArrowLeft />
            Agreements
          </button>
        ) : (
          <div className="crumb">
            <PanelLeft />
            Workspace <ChevronRight />
            <b>Agreements</b>
          </div>
        )}
        <div className="ag-status" role="status">
          <LockKeyhole />
          {busy
            ? "Saving…"
            : dirty
              ? "Unsaved changes"
              : cloudMode
                ? "Private · Cloud"
                : "Private · On this Mac"}
        </div>
        {editor && (
          <>
            <button
              className="secondary ag-toggle"
              onClick={() => {
                show(!preview);
                point({ key: "" });
              }}
            >
              {preview ? (
                <>
                  <PenLine />
                  Edit
                </>
              ) : (
                <>
                  <Eye />
                  Preview
                </>
              )}
            </button>
            <button
              className="primary"
              disabled={busy || (!edited && (!!existing || !!doc))}
              onClick={save}
            >
              <Check />
              {doc ? "Save version" : "Save draft"}
            </button>
          </>
        )}
      </header>
      <main className={"ag-main" + (editor ? " ag-editing" : "") + (preview ? " ag-view" : "")}>
        {!!error && (
          <div className="ag-error" role="alert">
            <CircleAlert />
            {error}
            {!book && (
              <button
                onClick={() => {
                  warn("");
                  retry((x) => x + 1);
                }}
              >
                Retry
              </button>
            )}
          </div>
        )}
        {book ? (
          editor ? (
            <div className="ag-split">
              <div className="ag-editor">
                <div className="ag-editor-title">
                  <h1>{doc ? labels[doc.id] : existing ? "Edit agreement" : "New agreement"}</h1>
                  <small>
                    {busy ? "Saving · " : dirty ? "Unsaved · " : ""}
                    {base
                      ? "Private template · R" + base.number
                      : hasCustom(draft!)
                        ? "Custom agreement"
                        : "Standard agreement"}
                  </small>
                  {existing && (
                    <span
                      className="ag-ref"
                      title="Private admin bookmark. Do not share with a client."
                    >
                      {" "}
                      · {existing.id.slice(0, 8).toUpperCase()}
                    </span>
                  )}
                </div>
                {cloudMode && draft && (privateTerms || clauseEdits) && (
                  <section className="ag-share" aria-label="Signing terms">
                    {clauseEdits ? (
                      <small>
                        For signing, move any clause changes to Extra terms and restore the original
                        clauses.
                      </small>
                    ) : (
                      <>
                        <small>
                          Private templates are for review. Client links use published terms v1.1.
                          Your details and extra terms will carry over.
                        </small>
                        {existing && dirty ? (
                          <small>Save changes before making a signing copy.</small>
                        ) : (
                          <div>
                            <button className="secondary" disabled={busy} onClick={usePublished}>
                              {existing
                                ? "Make a copy with published terms"
                                : "Use published terms for signing"}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </section>
                )}
                {cloudMode && existing && !dirty && !privateTerms && !clauseEdits && (
                  <section className="ag-share" aria-label="Share agreement">
                    {existing.invite ? (
                      <ClientLink token={existing.invite} busy={busy} revoke={() => link(false)} />
                    ) : (
                      <>
                        <p>
                          Anyone with this link can read the scope, fee and extra terms. Clients
                          fill in their own details and verify their email.
                        </p>
                        <button className="secondary" disabled={busy} onClick={() => link(true)}>
                          Create client link <ArrowUpRight />
                        </button>
                      </>
                    )}
                  </section>
                )}
                <fieldset disabled={busy} className="ag-form">
                  {draft && (
                    <ClientForm
                      draft={draft}
                      book={book}
                      step={step}
                      setStep={setStep}
                      change={(value) => {
                        open({ kind: "draft", draft: value });
                        warn("");
                      }}
                      focus={focus}
                    />
                  )}
                  {doc && (
                    <TemplateForm
                      book={book}
                      doc={doc}
                      update={(value) => {
                        open({ kind: "template", doc: value });
                        warn("");
                      }}
                      note={note}
                      setNote={setNote}
                      focus={focus}
                    />
                  )}
                </fieldset>
              </div>
              <DocumentPreview
                {...(draft ? { draft } : { doc: doc! })}
                book={book}
                anchor={anchor}
              />
            </div>
          ) : (
            <Home
              book={book}
              busy={busy}
              edit={start}
              archive={(d) => {
                if (d.invite && !window.confirm("Archive this draft and revoke its client link?"))
                  return;
                void persist(
                  nextDraft(book, { ...d, invite: undefined, archived: !d.archived }),
                  d.archived ? "Draft restored" : "Draft archived",
                );
              }}
            />
          )
        ) : !error ? (
          <p className="ag-home">Opening private agreements…</p>
        ) : null}
      </main>
      {message && (
        <div role="status" className="toast">
          <Check />
          {message}
        </div>
      )}
    </div>
  );
}

function ClientLink({ token, revoke, busy }: { token: string; revoke: () => void; busy: boolean }) {
  const url = "https://heimerstudios.github.io/#client-agreement/" + token;
  const [label, setLabel] = useState("Copy client link");
  const field = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={field}
        aria-label="Client signing link"
        value={url}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <div>
        <button
          className="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setLabel("Copied");
            } catch {
              field.current?.select();
              setLabel("Select and copy");
            }
          }}
        >
          <Copy />
          {label}
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open
        </a>
        <button
          disabled={busy}
          onClick={() => {
            if (window.confirm("Revoke this link? The signed order, if any, will stay unchanged."))
              revoke();
          }}
        >
          Revoke
        </button>
      </div>
    </>
  );
}
