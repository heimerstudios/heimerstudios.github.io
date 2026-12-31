import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, FilePenLine } from "lucide-react";
import type { Doc } from "../src/components/legal-terms";
import { SERVICES } from "../src/components/services";
import { ClauseEditor } from "./agreement-document";
import {
  amended,
  labels,
  latest,
  pinned,
  setChange,
  uid,
  when,
  type Draft,
  type Book,
  type Extra,
} from "./agreements";

type Focus = (key: string) => void;
export type Step = "Details" | "Clauses" | "Extra terms";
export function ClientForm({
  draft: d,
  book,
  change,
  focus,
  step,
  setStep,
}: {
  draft: Draft;
  book: Book;
  change: (d: Draft) => void;
  focus: Focus;
  step: Step;
  setStep: (s: Step) => void;
}) {
  const [part, pick] = useState("common");
  const apply = (fields: Partial<Draft>) => change({ ...d, ...fields });
  const source = pinned(book, d, part);
  function switchType(type: Draft["type"]) {
    if (type === d.type) return;
    const active = Object.entries(d.changes).filter(([k]) => k.startsWith("common-"));
    if (
      active.length !== Object.keys(d.changes).length &&
      !window.confirm(
        "Changing the order type removes edits to " +
          labels[d.type] +
          " for this draft. Master edits and extra terms will stay. Continue?",
      )
    )
      return;
    pick("common");
    apply({ type, changes: Object.fromEntries(active) });
  }
  function extra(i: number, patch: Partial<Extra>) {
    apply({ extras: d.extras.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  }
  function move(i: number, dir: number) {
    const extras = d.extras.slice();
    extras.splice(i + dir, 0, ...extras.splice(i, 1));
    apply({ extras });
  }
  function add() {
    const id = uid();
    apply({ extras: [...d.extras, { id, title: "", body: "" }] });
    requestAnimationFrame(() => document.getElementById("term-" + id)?.focus());
  }
  function field(
    key: "name" | "company" | "email" | "project" | "timeline" | "revisions" | "fee",
    label: string,
    placeholder: string,
  ) {
    return (
      <label>
        {label}
        <input
          value={d[key]}
          autoComplete="off"
          type={key === "email" ? "email" : "text"}
          inputMode={key === "fee" ? "numeric" : undefined}
          maxLength={key === "fee" ? 9 : 300}
          placeholder={placeholder}
          onChange={(e) => {
            const value = e.target.value;
            if (key !== "fee" || /^\d*$/.test(value)) apply({ [key]: value });
          }}
        />
      </label>
    );
  }
  return (
    <>
      <div className="ag-tabs">
        {(["Details", "Clauses", "Extra terms"] as const).map((s) => (
          <button
            key={s}
            aria-pressed={step === s}
            onClick={() => {
              setStep(s);
              focus(s === "Details" ? "" : s === "Clauses" ? part : "extras");
            }}
          >
            {s}
            {s === "Extra terms" && d.extras.length > 0 && <span>{d.extras.length}</span>}
            {s === "Clauses" && Object.keys(d.changes).length > 0 && (
              <span>{Object.keys(d.changes).length}</span>
            )}
          </button>
        ))}
      </div>
      <div className="ag-fields" key={step}>
        {step === "Details" ? (
          <>
            <div className="ag-pair">
              {field("name", "Client name", "Full name")}
              {field("company", "Company", "Optional")}
            </div>
            {field("email", "Client email", "name@company.com")}
            <hr />
            {field("project", "Project name", "e.g. Product launch film")}
            <div className="ag-pair">
              <label>
                Order type
                <select
                  value={d.type}
                  onChange={(e) => switchType(e.target.value as Draft["type"])}
                >
                  <option value="short">One-time project</option>
                  <option value="long">Monthly retainer</option>
                </select>
              </label>
              <label>
                Service
                <select value={d.service} onChange={(e) => apply({ service: e.target.value })}>
                  <option value="">Choose service</option>
                  {[
                    ...SERVICES.map((x) => x.title),
                    "Web Development",
                    "Maintenance",
                    "Multiple services",
                    "Other",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Scope and deliverables
              <textarea
                rows={4}
                value={d.scope}
                maxLength={16000}
                placeholder="Include all services, deliverables and exclusions"
                onChange={(e) => apply({ scope: e.target.value })}
              />
            </label>
            <div className="ag-pair">
              {field(
                "fee",
                d.type === "short" ? "Fee (₹ excl. GST)" : "First month (₹ excl. GST)",
                "Whole rupees",
              )}
              {field("revisions", "Revisions", "2–5 rounds")}
            </div>
            {field("timeline", "Timeline", "Start date, milestones and delivery")}
            <p>
              Use Extra terms for fee changes in later months. Includes master terms R
              {d.pinned["common"]} and {labels[d.type]?.toLowerCase()} terms R{d.pinned[d.type]}.
              You can save a partial draft.
            </p>
            <button
              className="secondary"
              onClick={() => {
                setStep("Clauses");
                focus(part);
              }}
            >
              Review included clauses
            </button>
          </>
        ) : step === "Clauses" ? (
          <>
            <div className="ag-notice">
              <FilePenLine />
              <p>
                Changes here apply only to this client. Restore any edited block to use its original
                wording.
              </p>
            </div>
            <label>
              Included document
              <select
                value={part}
                onChange={(e) => {
                  pick(e.target.value);
                  focus(e.target.value);
                }}
              >
                {["common", d.type].map((id) => (
                  <option key={id} value={id}>
                    {labels[id]} · R{d.pinned[id]}
                  </option>
                ))}
              </select>
            </label>
            <ClauseEditor
              key={part}
              doc={amended(source, d)}
              base={source}
              replace={(i, b) => change(setChange(d, source, i, b))}
              focusBlock={(i) => focus(part + "-" + i)}
            />
          </>
        ) : (
          <>
            <div>
              <h2>Additional terms</h2>
              <p>
                These appear with the order and its included clauses in one document. Reference a
                clause number if a term replaces it.
              </p>
            </div>
            {d.extras.map((x, i) => (
              <div className="ag-extra" key={x.id} onFocus={() => focus(x.id)}>
                <div className="ag-row">
                  <strong>Term {String(i + 1).padStart(2, "0")}</strong>
                  <button
                    className="icon"
                    aria-label={"Move term " + (i + 1) + " up"}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Move term " + (i + 1) + " down"}
                    disabled={i === d.extras.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Remove term " + (i + 1)}
                    onClick={() => {
                      if (
                        (!x.body && !x.title) ||
                        window.confirm("Remove this extra term from the draft?")
                      )
                        apply({ extras: d.extras.filter((_, j) => i !== j) });
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
                <label>
                  Term title
                  <input
                    id={"term-" + x.id}
                    value={x.title}
                    maxLength={300}
                    placeholder="e.g. Portfolio embargo"
                    onChange={(e) => extra(i, { title: e.target.value })}
                  />
                </label>
                <label>
                  Wording
                  <textarea
                    rows={5}
                    value={x.body}
                    maxLength={16000}
                    placeholder="Write the agreed condition for this project"
                    onChange={(e) => extra(i, { body: e.target.value })}
                  />
                </label>
              </div>
            ))}
            <button disabled={d.extras.length >= 100} className="secondary" onClick={add}>
              <Plus />
              Add extra term
            </button>
          </>
        )}
      </div>
    </>
  );
}
export function TemplateForm({
  book,
  doc,
  update,
  note,
  setNote,
  focus,
}: {
  book: Book;
  doc: Doc;
  update: (d: Doc) => void;
  note: string;
  setNote: (s: string) => void;
  focus: Focus;
}) {
  const [history, toggle] = useState(false);
  const current = latest(book, doc.id);
  const revisions = book.versions.filter((v) => v.doc.id === doc.id).reverse();
  return (
    <>
      <div className="ag-tabs">
        <button aria-pressed={!history} onClick={() => toggle(false)}>
          Edit template
        </button>
        <button aria-pressed={history} onClick={() => toggle(true)}>
          Version history <span>{revisions.length}</span>
        </button>
      </div>
      <div className="ag-fields">
        {history ? (
          <>
            <p>
              Restore a copy, review it, then save as a new version. Drafts already created will
              keep their original versions.
            </p>
            {revisions.map((v) => (
              <div className="ag-version" key={v.number}>
                <small>
                  R{v.number} · {v.date ? when(v.date) : "Studio original"}
                  {v === current ? " · Current" : ""}
                </small>
                <h3>{v.note}</h3>
                <button
                  className="ag-text"
                  onClick={() => {
                    if (
                      JSON.stringify(current.doc) !== JSON.stringify(doc) &&
                      !window.confirm("Replace unsaved edits with this version?")
                    )
                      return;
                    update(structuredClone(v.doc));
                    setNote(v === current ? "" : "Restored R" + v.number);
                    toggle(false);
                    focus("");
                  }}
                >
                  <RotateCcw />
                  {v === current ? "Reset working copy" : "Load version for review"}
                </button>
              </div>
            ))}
          </>
        ) : (
          <>
            <p>
              Saving a version updates the private template for future drafts. It does not publish
              terms or change existing orders.
            </p>
            <label>
              Document title
              <input
                value={doc.title}
                maxLength={300}
                onChange={(e) => update({ ...doc, title: e.target.value })}
              />
            </label>
            <label>
              Subtitle
              <input
                value={doc.subtitle}
                maxLength={300}
                onChange={(e) => update({ ...doc, subtitle: e.target.value })}
              />
            </label>
            <label>
              Version note
              <input
                value={note}
                maxLength={300}
                placeholder="What changed? (optional)"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <hr />
            <ClauseEditor
              doc={doc}
              base={null}
              replace={(i, b) =>
                update({ ...doc, blocks: doc.blocks.map((x, k) => (k === i ? b : x)) })
              }
              restructure={update}
              focusBlock={(i) => focus(doc.id + "-" + i)}
            />
          </>
        )}
      </div>
    </>
  );
}
