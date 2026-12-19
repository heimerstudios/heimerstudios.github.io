import { useState } from "react";
import { Check, PencilLine, ListChecks } from "lucide-react";
import type { Catalog } from "../src/content/catalog";
import type { Edit } from "./editor";
import { Dialog } from "./panels";

const lines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export function Pricing({
  draft,
  edit,
  category,
  setCategory,
}: {
  draft: Catalog;
  edit: Edit;
  category: number;
  setCategory: (n: number) => void;
}) {
  const [level, setLevel] = useState<number | null>(null);
  const [noteIndex, setNoteIndex] = useState<number | null>(null);
  const showNotes = noteIndex !== null;
  const group = draft.pricing[category]!;
  const [form, set] = useState(group.tiers[0]!);
  const [list, setList] = useState("");
  const start = (n: number, notes: number | null = null) => {
    const t = group.tiers[n]!;
    set(t);
    setNoteIndex(notes);
    setList((notes !== null ? draft.notes[notes]!.points : t.features).join("\n"));
    setLevel(n);
  };
  function save() {
    if (level === null) return;
    edit((data) => {
      if (noteIndex !== null) data.notes[noteIndex]!.points = lines(list);
      else {
        const result = {
          ...form,
          name: form.name.trim(),
          amount: form.amount.trim(),
          features: lines(list),
        };
        if (!result.unit) delete result.unit;
        if (!result.tag) delete result.tag;
        data.pricing[category]!.tiers[level] = result;
      }
    });
    setLevel(null);
  }
  const valid =
    (showNotes || (form.name.trim() && form.amount.trim())) &&
    lines(list).length > 0 &&
    lines(list).length <= 45 &&
    lines(list).every((l) => l.length <= 500);
  return (
    <div className="rates">
      <div className="chips">
        {draft.pricing.map((c, i) => (
          <button key={c.id} aria-pressed={category === i} onClick={() => setCategory(i)}>
            {c.chip}
          </button>
        ))}
      </div>
      <h2>{group.title}</h2>
      <p>{group.sub}</p>
      <div className="prices">
        {group.tiers.map((t, n) => (
          <article key={n}>
            <div className="price-top">
              <h3>{t.name}</h3>
              <button className="icon" aria-label={"Edit " + t.name} onClick={() => start(n)}>
                <PencilLine />
              </button>
            </div>
            <small>{t.from || "By enquiry"}</small>
            <div className="amount">
              <b>{t.amount}</b> {t.unit}
            </div>
            {t.tag && <small>{t.tag}</small>}
            <ul>
              {t.features.map((s, i) => (
                <li key={i}>
                  <Check />
                  {s}
                </li>
              ))}
            </ul>
            <button className="secondary" onClick={() => start(n)}>
              Edit package
            </button>
          </article>
        ))}
      </div>
      {[0, Math.max(1, category)].map((note) => {
        const section = draft.notes[note]!;
        return (
          <div className="notes" key={section.title}>
            <div className="price-top">
              <h3>
                <ListChecks /> {section.title}
              </h3>
              <button
                className="secondary"
                aria-label={"Edit notes for " + section.title}
                onClick={() => start(0, note)}
              >
                Edit notes
              </button>
            </div>
            {section.points.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
        );
      })}
      {level !== null && (
        <Dialog title={showNotes ? "Edit notes" : "Edit package"} close={() => setLevel(null)}>
          <div className="dlg-body">
            {showNotes ? (
              <p>{draft.notes[noteIndex]!.title}</p>
            ) : (
              <>
                <p>{group.title}</p>
                <label>
                  Package name
                  <input
                    maxLength={100}
                    value={form.name}
                    onChange={(e) => set({ ...form, name: e.target.value })}
                  />
                </label>
                <div className="form-grid two">
                  <label>
                    Price or range
                    <input
                      placeholder="₹1,500–3,000"
                      value={form.amount}
                      maxLength={36}
                      onChange={(e) => set({ ...form, amount: e.target.value })}
                    />
                  </label>
                  <label>
                    Unit
                    <input
                      value={form.unit ?? ""}
                      maxLength={24}
                      placeholder="/min"
                      onChange={(e) => set({ ...form, unit: e.target.value })}
                    />
                  </label>
                  <label>
                    Price label
                    <input
                      value={form.from}
                      placeholder="Starting at"
                      maxLength={50}
                      onChange={(e) => set({ ...form, from: e.target.value })}
                    />
                  </label>
                  <label>
                    Optional tag
                    <input
                      placeholder="Custom Quote"
                      maxLength={50}
                      value={form.tag ?? ""}
                      onChange={(e) => set({ ...form, tag: e.target.value })}
                    />
                  </label>
                </div>
              </>
            )}
            <label>
              {showNotes ? "Notes" : "Features"} <small>One per line</small>
              <textarea rows={7} value={list} onChange={(e) => setList(e.target.value)} />
            </label>
            {!valid && (
              <p className="problem">
                Check required fields and enter 1–45 lines of up to 500 characters each.
              </p>
            )}
          </div>
          <div className="dlg-foot">
            <button className="secondary" onClick={() => setLevel(null)}>
              Cancel
            </button>
            <button className="primary" disabled={!valid} onClick={save}>
              Save changes
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
