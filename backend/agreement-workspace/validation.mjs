import { isDeepStrictEqual } from "node:util";
import { makeOffer } from "./offer.mjs";
import { z } from "zod";

const id = z.string().regex(/^[0-9a-f]{32}$/);
const text = z
  .string()
  .max(16000)
  .refine((s) => s.trim().length > 0);
const field = z.string().max(300);
const title = field.refine((s) => s.trim().length > 0);
const rev = z.number().int().positive();
const keys = ["common", "short", "long", "agreement", "payment"];
const cells = z.array(text).min(1).max(20);
const block = z
  .discriminatedUnion("t", [
    z.strictObject({ t: z.literal("p"), text }),
    z.strictObject({ t: z.literal("h"), text: title }),
    z.strictObject({ t: z.literal("ul"), items: z.array(text).min(1).max(100) }),
    z.strictObject({ t: z.literal("table"), head: cells, rows: z.array(cells).min(1).max(100) }),
  ])
  .refine((b) => b.t !== "table" || b.rows.every((row) => row.length === b.head.length));
const version = z.strictObject({
  doc: z.strictObject({
    id: z.enum(keys),
    title,
    subtitle: field,
    blocks: z.array(block).min(1).max(600),
  }),
  number: rev,
  date: z.union([z.iso.datetime(), z.literal("")]),
  note: field,
});
const draft = z
  .strictObject({
    id,
    date: z.iso.datetime(),
    archived: z.boolean(),
    invite: id.optional(),
    name: field,
    company: field,
    email: field.regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/),
    project: field,
    service: field,
    scope: z.string().max(16000),
    timeline: field,
    revisions: field,
    type: z.enum(["short", "long"]),
    fee: z.string().regex(/^$|^[1-9]\d{0,8}$/),
    pinned: z.strictObject({ common: rev, short: rev, long: rev }),
    changes: z.record(z.string().regex(/^(common|short|long)-(0|[1-9]\d{0,2})$/), block),
    extras: z.array(z.strictObject({ id, title, body: text })).max(100),
  })
  .refine((d) => !!(d.project.trim() || d.name.trim()));
export const book = z
  .strictObject({
    revision: z.number().int().nonnegative(),
    versions: z.array(version).min(keys.length).max(1000),
    drafts: z.array(draft).max(3000),
  })
  .refine((data) => {
    const versions = new Map();
    for (const { doc, number } of data.versions) {
      const k = doc.id + "-" + number;
      if (versions.has(k) || (number > 1 && !versions.has(doc.id + "-" + (number - 1))))
        return false;
      versions.set(k, doc);
    }
    if (!keys.every((k) => versions.has(k + "-1"))) return false;
    const seen = new Set();
    for (const d of data.drafts) {
      if (seen.has(d.id) || new Set(d.extras.map((x) => x.id)).size !== d.extras.length)
        return false;
      seen.add(d.id);
      for (const [key, n] of Object.entries(d.pinned))
        if (!versions.has(key + "-" + n)) return false;
      for (const [k, value] of Object.entries(d.changes)) {
        const [key, i] = k.split("-");
        if (key !== "common" && key !== d.type) return false;
        if (versions.get(key + "-" + d.pinned[key]).blocks[i]?.t !== value.t) return false;
      }
    }
    return true;
  });

export const maxBytes = 8 * 1024 * 1024;
export class AgreementError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export function prepareSave(input, current) {
  const parsed = book.safeParse(input);
  if (!parsed.success)
    throw new AgreementError("Check the document fields and template references before saving.");
  const data = parsed.data;
  if (data.revision !== (current?.revision ?? 0))
    throw new AgreementError(
      "Another tab saved first. Copy any unsaved text, then reload to get the latest version.",
      409,
    );
  const issued = new Set();
  const previous = new Map(
    (current?.drafts ?? []).filter((d) => d.invite).map((d) => [d.invite, d]),
  );
  for (const d of data.drafts) {
    if (!d.invite) continue;
    if (d.archived || d.invite === d.id || issued.has(d.invite))
      throw new AgreementError("Use a separate client link for each active draft.");
    issued.add(d.invite);
    const old = previous.get(d.invite);
    if (old && !isDeepStrictEqual(old, d))
      throw new AgreementError("Revoke the existing link before changing the agreement.", 409);
    const check = makeOffer(d);
    if (check.error) throw new AgreementError(check.error);
  }
  if (current) {
    const pins = new Map(data.drafts.map((d) => [d.id, d.pinned]));
    if (
      !isDeepStrictEqual(current.versions, data.versions.slice(0, current.versions.length)) ||
      current.drafts.some((d) => !isDeepStrictEqual(d.pinned, pins.get(d.id)))
    )
      throw new AgreementError(
        "Existing template versions and draft references must be preserved.",
        409,
      );
  }
  data.revision++;
  const json = JSON.stringify(data);
  if (new TextEncoder().encode(json).length > maxBytes)
    throw new AgreementError(
      "The private workspace has reached 8 MB. Existing drafts are unchanged.",
      413,
    );
  return { data, json };
}
