import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AgreementManager from "../../studio/agreement-manager";
import {
  seed,
  newDraft,
  documents,
  duplicate,
  nextDraft,
  nextVersion,
  latest,
  setChange,
  uid,
  standardSchedule,
  problem,
  validBlock,
} from "../../studio/agreements";
import { request } from "../../studio/editor";
const loadStore = async () => {
  // Node handles the private file. Use a temporary directory, never the real draft path.
  const storeModule = "../../studio/agreement-store.mjs";
  const { createAgreementStore } = await import(storeModule);
  const root = mkdtempSync(join(tmpdir(), "heimer-qa-"));
  folders.push(root);
  return { store: createAgreementStore(root), root };
};
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
const folders: string[] = [];
vi.mock("../../studio/editor", () => ({ request: vi.fn() }));
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  vi.resetAllMocks();
  history.replaceState(null, "", "/");
  for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true });
});
it("uses all five studio documents, preserving a private copy on disk", async () => {
  const b = seed(),
    { store, root } = await loadStore();
  expect(b.versions).toHaveLength(5);
  expect(b.versions.flatMap((v) => v.doc.blocks).every(validBlock)).toBe(true);
  expect(store.read()).toBeNull();
  const draft = { ...newDraft(b), name: "QA client", fee: "53000" };
  const updated = store.save(nextDraft(b, draft));
  expect(updated.revision).toBe(1);
  expect(store.read()).toEqual(updated);
  expect(statSync(join(root, ".studio/agreements.json")).mode & 0o777).toBe(0o600);
  expect(existsSync(join(root, "public"))).toBe(false);
  expect(existsSync(join(root, "src"))).toBe(false);
  expect(() => store.save(b)).toThrow(/Another tab/);
  expect(() => store.save({ ...updated, drafts: [] })).toThrow(/preserved/);
  const replacement = structuredClone(updated);
  replacement.versions[0].doc.title = "Changed history";
  expect(() => store.save(replacement)).toThrow(/preserved/);
  expect(store.read()).toEqual(updated);
});
it("isolates simultaneous standard and custom agreements and pins their versions", async () => {
  const { store } = await loadStore();
  const b = seed(),
    master = latest(b, "common").doc;
  const a = { ...newDraft(b), name: "A", fee: "53000" };
  const d = { ...newDraft(b), name: "B", fee: "8000", type: "long" as const };
  const extras = [{ id: uid(), title: "Sample", body: "B only" }];
  const custom = setChange({ ...d, extras }, master, 0, { t: "p", text: "Custom text" });
  const initial = store.save(nextDraft(nextDraft(b, a), custom));
  expect(documents(initial, a).map((doc) => doc.id)).toEqual(["common", "short"]);
  expect(documents(initial, custom).map((doc) => doc.id)).toEqual(["common", "long"]);
  expect(documents(initial, a)[0]).toEqual(master);
  expect(documents(initial, custom)[0]!.blocks[0]).toEqual({ t: "p", text: "Custom text" });
  expect(standardSchedule(initial, a)?.map((x) => x.amount)).toEqual([15900, 21200, 15900]);
  expect(standardSchedule(initial, d)?.map((x) => x.amount)).toEqual([8000]);
  expect(standardSchedule(initial, custom)).toBeNull();
  const revised = store.save(
    nextVersion(initial, { ...master, title: "New private version" }, "QA update"),
  );
  expect(documents(revised, a)[0]!.title).toBe(master.title);
  expect(documents(revised, newDraft(revised))[0]!.title).toBe("New private version");
  const restored = setChange(custom, master, 0, master.blocks[0]!);
  expect(restored.changes).toEqual({});
  expect(restored.extras).toEqual(extras);
  const copy = duplicate(revised, custom);
  expect(copy).toMatchObject({ name: "", email: "", changes: {}, extras: [], fee: "" });
  expect(copy.id).not.toBe(custom.id);
  expect(a.id).not.toBe(d.id);
  expect(() =>
    store.save(nextDraft(revised, { ...a, pinned: { ...a.pinned, common: 2 } })),
  ).toThrow(/preserved/);
  expect(() =>
    store.save(nextDraft(revised, { ...a, changes: { "long-1": { t: "p", text: "Invalid" } } })),
  ).toThrow(/Check/);
});
it("rejects blank or incomplete edits", () => {
  const b = seed(),
    d = { ...newDraft(b), project: "Sample" };
  expect(problem(b, newDraft(b))).toMatch(/client name/);
  expect(problem(b, { ...d, fee: "0" })).toMatch(/fee/);
  expect(problem(b, { ...d, email: "missing-domain" })).toMatch(/email/);
  expect(problem(b, { ...d, extras: [{ id: uid(), title: "Term", body: " " }] })).toMatch(
    /extra term/,
  );
  expect(problem(b, { ...d, changes: { "common-0": { t: "p", text: " " } } })).toMatch(
    /empty clause/,
  );
});
const button = (name: string | RegExp) => {
  const b = [...document.querySelectorAll("button")].find((x) => {
    const text = (x.getAttribute("aria-label") || x.textContent || "").trim();
    return typeof name === "string" ? name === text : name.test(text);
  });
  if (!b) throw Error("Button not found " + name);
  return b;
};
const click = async (name: string | RegExp) => act(async () => button(name).click());
const field = (label: string) =>
  [...document.querySelectorAll("label")]
    .find((l) => l.textContent?.startsWith(label))!
    .querySelector<HTMLInputElement | HTMLTextAreaElement>("input,textarea")!;
function enter(label: string, value: string) {
  const el = field(label);
  const proto =
    el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function setup(cloudMode = false) {
  const { store } = await loadStore();
  vi.mocked(request).mockImplementation(async (path, data) => {
    if (path !== "agreements") throw Error("Unexpected request to " + path);
    return data ? store.save(data) : store.read();
  });
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () =>
    root!.render(<AgreementManager cloudMode={cloudMode} menu={() => {}} onState={() => {}} />),
  );
  expect(document.body).toHaveTextContent("New agreement");
  return store;
}
it("saves and reopens a client-specific clause together with an extra term", async () => {
  const store = await setup();
  await click("New agreement");
  enter("Client name", "QA Client");
  enter("Project name", "Only in private preview");
  await click("Clauses");
  enter("Paragraph", "Only this client can see this wording.");
  expect(button("Restore original")).toBeVisible();
  await click("Extra terms");
  await click("Add extra term");
  enter("Term title", "Sample title");
  enter("Wording", "Additional client condition");
  await click("Save draft");
  expect(document.body).toHaveTextContent("Draft saved on this Mac");
  expect(location.hash).toBe("#agreements/" + store.read().drafts[0].id);
  act(() => root!.unmount());
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => root!.render(<AgreementManager menu={() => {}} onState={() => {}} />));
  expect(field("Client name")).toHaveValue("QA Client");
  await click("Agreements");
  expect(location.hash).toBe("#agreements");
  await click(/Only in private preview/);
  const preview = document.querySelector(".ag-paper");
  expect(preview).toHaveTextContent("Only this client can see this wording.");
  expect(preview).toHaveTextContent("Additional client condition");
  expect(store.read().drafts).toHaveLength(1);
  await click("Agreements");
  await click("Archive draft");
  expect(store.read().drafts[0].archived).toBe(true);
  await click(/Archive *1/i);
  await click("Restore draft");
  expect(store.read().drafts[0].archived).toBe(false);
});
it("edits editor policy and restores an older copy as a new version", async () => {
  const store = await setup();
  await click(/Editor payment policy/);
  enter("Document title", "Private policy revision");
  enter("Version note", "QA revision");
  await click("Save version");
  expect(document.body).toHaveTextContent("Saved Editor payment policy R2");
  await click(/Editor payment policy/);
  await click(/Version history/);
  await click("Load version for review");
  await click("Save version");
  expect(document.body).toHaveTextContent("Saved Editor payment policy R3");
  expect(latest(store.read(), "payment").doc).toEqual(latest(seed(), "payment").doc);
});
it("keeps unsaved input on a conflict and never uses the publish API", async () => {
  const store = await setup();
  await click("Monthly retainer");
  enter("Client name", "Unsaved test name");
  store.save(seed());
  await click("Save draft");
  expect(document.querySelector('[role="alert"]')).toHaveTextContent("Another tab");
  expect(field("Client name")).toHaveValue("Unsaved test name");
  expect(vi.mocked(request).mock.calls.every(([path]) => path === "agreements")).toBe(true);
});

it("searches clause text and restores a per-client change", async () => {
  await setup();
  await click("New agreement");
  await click("Clauses");
  const search = document.querySelector<HTMLInputElement>('[aria-label="Find a clause"]')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      search,
      "confidentiality",
    );
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await click(/12. Confidentiality/);
  const original = field("Paragraph").value;
  enter("Paragraph", "Private adjustment");
  await click("Restore original");
  expect(field("Paragraph").value).toBe(original);
  expect(document.body).toHaveTextContent("Standard agreement");
});

it("creates a distinct client link after saving and revokes it without losing the draft", async () => {
  const store = await setup(true);
  await click("Monthly retainer");
  enter("Project name", "Private project label");
  enter("Scope and deliverables", "Editing and channel management");
  enter("First month", "6200");
  const service = [...document.querySelectorAll("select")].find((el) =>
    el.textContent?.includes("Video Editing"),
  )!;
  act(() => {
    service.value = "Video Editing";
    service.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await click("Save draft");
  await click("Create client link");
  const first = store.read().drafts[0];
  expect(first.invite).toMatch(/^[a-f0-9]{32}$/);
  expect(first.invite).not.toBe(first.id);
  expect(document.querySelector('[aria-label="Client signing link"]')).toHaveValue(
    "https://heimerstudios.github.io/#client-agreement/" + first.invite,
  );
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  try {
    await click("Revoke");
  } finally {
    confirm.mockRestore();
  }
  expect(store.read().drafts[0].invite).toBeUndefined();
  await click("Create client link");
  expect(store.read().drafts[0].invite).not.toBe(first.invite);
});

it("offers published signing terms without replacing a private revision or a saved draft", async () => {
  const store = await setup(true);
  await click(/Master terms/i);
  enter("Document title", "Studio private revision");
  await click("Save version");
  await click("Monthly retainer");
  enter("Project name", "Custom order");
  enter("First month", "4200");
  await click("Use published terms for signing");
  expect(field("First month")).toHaveValue("4200");
  await click("Save draft");
  expect(store.read().drafts[0].pinned["common"]).toBe(1);
  expect(button("Create client link")).toBeVisible();
  await click("Agreements");
  await click("New agreement");
  enter("Project name", "Saved private order");
  await click("Save draft");
  const prior = store.read().drafts[0];
  expect(prior.pinned["common"]).toBe(2);
  await click("Make a copy with published terms");
  expect(field("Project name")).toHaveValue("Saved private order");
  await click("Save draft");
  const saved = store.read();
  expect(saved.drafts[0].id).not.toBe(prior.id);
  expect(saved.drafts[0].pinned["common"]).toBe(1);
  expect(saved.drafts[1]).toEqual(prior);
  expect(latest(saved, "common").doc.title).toBe("Studio private revision");
});
