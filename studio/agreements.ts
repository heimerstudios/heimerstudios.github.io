import { COMMON_TERMS, SHORT_TERMS, LONG_TERMS } from "../src/components/client-terms";
import { AGREEMENT, PAYMENT, type Block, type Doc } from "../src/components/legal-terms";
import { type EngagementType, scheduleFor } from "../src/lib/client-schedule";

export const originals = [COMMON_TERMS, SHORT_TERMS, LONG_TERMS, AGREEMENT, PAYMENT];
export const labels: Record<string, string> = {
  common: "Master terms",
  short: "One-time project",
  long: "Monthly retainer",
  agreement: "Editor onboarding",
  payment: "Editor payment policy",
};
export type Version = { doc: Doc; number: number; date: string; note: string };
export type Extra = { id: string; title: string; body: string };
export type Draft = {
  id: string;
  date: string;
  archived: boolean;
  invite?: string | undefined;
  name: string;
  company: string;
  email: string;
  project: string;
  service: string;
  type: EngagementType;
  scope: string;
  fee: string;
  timeline: string;
  revisions: string;
  pinned: Record<string, number>;
  changes: Record<string, Block>;
  extras: Extra[];
};
export type Book = { revision: number; versions: Version[]; drafts: Draft[] };
export function seed(): Book {
  return {
    revision: 0,
    versions: originals.map((doc) => ({
      doc: structuredClone(doc),
      number: 1,
      date: "",
      note: "Original studio copy",
    })),
    drafts: [],
  };
}
export function uid() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
export function latest(book: Book, id: string) {
  return book.versions
    .slice()
    .reverse()
    .find((v) => v.doc.id === id)!;
}
export function newDraft(book: Book): Draft {
  return {
    id: uid(),
    date: "",
    archived: false,
    name: "",
    company: "",
    email: "",
    project: "",
    service: "",
    type: "short",
    scope: "",
    fee: "",
    timeline: "",
    revisions: "",
    pinned: Object.fromEntries(
      ["common", "short", "long"].map((id) => [id, latest(book, id).number]),
    ),
    changes: {},
    extras: [],
  };
}
export function duplicate(book: Book, draft: Draft): Draft {
  // Cross-client copies keep the standard template versions only. All free text
  // (including private amendments and scope) must be entered for the new client.
  return {
    ...newDraft(book),
    type: draft.type,
    service: draft.service,
    pinned: { ...draft.pinned },
  };
}
export function pinned(book: Book, draft: Draft, id: string) {
  return book.versions.find((v) => v.doc.id === id && v.number === draft.pinned[id])!.doc;
}
export function amended(original: Doc, draft: Draft): Doc {
  return {
    ...original,
    blocks: original.blocks.map((block, i) => draft.changes[original.id + "-" + i] ?? block),
  };
}
export function setChange(draft: Draft, original: Doc, i: number, value: Block): Draft {
  const changes = { ...draft.changes },
    key = original.id + "-" + i;
  if (JSON.stringify(value) === JSON.stringify(original.blocks[i])) delete changes[key];
  else changes[key] = value;
  return { ...draft, changes };
}
export function documents(book: Book, draft: Draft) {
  return ["common", draft.type].map((id) => amended(pinned(book, draft, id), draft));
}
export function hasCustom(draft: Draft) {
  return (
    draft.extras.length > 0 ||
    Object.keys(draft.changes).some(
      (k) => k.startsWith("common-") || k.startsWith(draft.type + "-"),
    )
  );
}
export function standardSchedule(book: Book, draft: Draft) {
  if (hasCustom(draft) || draft.pinned["common"] !== 1 || draft.pinned[draft.type] !== 1)
    return null;
  return scheduleFor(draft.type, Number(draft.fee));
}
export function chapters(doc: Doc) {
  const headings = doc.blocks.flatMap((b, i) => (b.t === "h" ? [{ start: i, title: b.text }] : []));
  if (headings[0]?.start !== 0) headings.unshift({ start: 0, title: "Introduction" });
  return headings.map((h, i) => ({ ...h, end: headings[i + 1]?.start ?? doc.blocks.length }));
}
export function validBlock(b: Block) {
  const values =
    b.t === "table" ? [...b.head, ...b.rows.flat()] : b.t === "ul" ? b.items : [b.text];
  return values.every((s) => s.trim().length > 0);
}
export function problem(book: Book, draft: Draft) {
  if (!draft.name.trim() && !draft.project.trim())
    return "Add a client name or a project name to save this draft.";
  if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email))
    return "Check the client email in Details.";
  if (draft.fee && !/^[1-9]\d{0,8}$/.test(draft.fee))
    return "Use a positive fee in whole rupees, up to nine digits.";
  if (draft.extras.some((x) => !x.title.trim() || !x.body.trim()))
    return "Fill in both fields for each extra term or remove the empty term.";
  for (const id of ["common", draft.type]) {
    const doc = amended(pinned(book, draft, id), draft);
    for (const c of chapters(doc))
      if (!doc.blocks.slice(c.start, c.end).every(validBlock))
        return (
          "Complete the empty clause in " +
          labels[id] +
          " · " +
          (c.title || "Untitled section") +
          "."
        );
  }
  return "";
}
export function nextDraft(book: Book, draft: Draft): Book {
  return {
    ...book,
    drafts: [
      { ...draft, date: new Date().toISOString() },
      ...book.drafts.filter((x) => x.id !== draft.id),
    ],
  };
}
export function nextVersion(book: Book, doc: Doc, note: string): Book {
  const version = {
    doc,
    number: latest(book, doc.id).number + 1,
    note: note.trim() || "Edited template",
    date: new Date().toISOString(),
  };
  return { ...book, versions: [...book.versions, version] };
}

export const when = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export function privateLocation(draft?: Draft) {
  return "#agreements" + (draft ? "/" + draft.id : "");
}
