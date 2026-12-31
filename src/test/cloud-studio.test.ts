import { beforeEach, expect, it, vi } from "vitest";
import { site, FEATURED_NAME } from "../content/catalog";
import { catalogFrom, publishedRoot } from "../content/hosting";
import { cloudRequest, clearEditor } from "../../studio/cloud";
import { editable, type Workspace } from "../../studio/editor";
import { mediaAliases } from "../lib/asset-url";

const api = vi.hoisted(() => ({
  read: vi.fn(),
  invoke: vi.fn(),
  write: vi.fn(),
  copy: vi.fn(),
  sign: vi.fn(),
  buckets: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: () => api.read(table),
        single: () => api.read(table),
      };
      return query;
    },
    rpc: api.write,
    functions: { invoke: api.invoke },
    storage: {
      listBuckets: api.buckets,
      from: () => ({ copy: api.copy, createSignedUrls: api.sign }),
    },
  }),
}));
beforeEach(() => {
  clearEditor();
  vi.resetAllMocks();
  api.read.mockImplementation((t: string) => ({
    data: t === "heimer_edits" ? { revision: "one", draft: null, history: [] } : { content: site },
  }));
  api.buckets.mockResolvedValue({ data: [{ name: "heimer-draft" }, { name: "heimer-public" }] });
  api.copy.mockResolvedValue({ error: null });
  api.write.mockResolvedValue({ data: "two", error: null });
});
it("keeps private keys, expired URL aliases and unknown hosts out of published media", () => {
  const album = structuredClone(site);
  expect(catalogFrom(album)).toEqual(site);
  const key = "a".repeat(64) + ".jpg";
  album.media[0]!.src = "draft:" + key;
  expect(() => catalogFrom(album)).toThrow();
  expect(catalogFrom(album, true).media[0]!.src).toBe("draft:" + key);
  album.media[0]!.src = publishedRoot + key;
  expect(catalogFrom(album)).toEqual(album);
  for (const src of [
    "https://example.org/x.png",
    publishedRoot + key + "?token=expired",
    "/work/../x.mp4",
  ]) {
    album.media[0]!.src = src;
    expect(() => catalogFrom(album, true)).toThrow();
  }
});
it("denies a signed-in account with no row access", async () => {
  api.read.mockResolvedValueOnce({ data: null });
  await expect(cloudRequest("workspace")).rejects.toThrow("editor access");
  expect(api.write).not.toHaveBeenCalled();
});
it("saves prices and mobile order as a draft until publish and omits unused uploads", async () => {
  const current = (await cloudRequest("workspace")) as Workspace;
  const draft = structuredClone(current.draft);
  const mobile = editable(draft, FEATURED_NAME, "mobile");
  mobile.reverse();
  draft.pricing[0]!.tiers[0]!.amount = "₹550";
  const key = "b".repeat(64) + ".webp";
  draft.media[0]!.poster = "draft:" + key;
  draft.media.push({
    ...draft.media[0]!,
    id: "private-1",
    src: "draft:" + "c".repeat(64) + ".mp4",
  });
  const saved = (await cloudRequest("draft", { revision: current.revision, draft })) as Workspace;
  expect(saved.applied).toEqual(site);
  expect(api.write).toHaveBeenCalledWith(
    "heimer_write",
    expect.objectContaining({ publication: null, expected: "one" }),
  );
  expect(api.copy).not.toHaveBeenCalled();
  await expect(cloudRequest("apply", { revision: "one" })).rejects.toThrow("another device");
  const latest = (await cloudRequest("apply", { revision: saved.revision })) as Workspace;
  expect(latest.applied.galleries[FEATURED_NAME]!.desktop).toEqual(
    site.galleries[FEATURED_NAME]!.desktop,
  );
  expect(latest.applied.galleries[FEATURED_NAME]!.mobile).toEqual(mobile);
  expect(latest.applied.pricing[0]!.tiers[0]!.amount).toBe("₹550");
  expect(api.copy).toHaveBeenCalledTimes(1);
  expect(latest.applied.media[0]!.poster).toBe(publishedRoot + key);
  expect(JSON.stringify(latest.applied)).not.toContain("draft:");
  expect(latest.draft.media.at(-1)!.id).toBe("private-1");
});
it("does not publish a broken gallery when a copy fails", async () => {
  const current = (await cloudRequest("workspace")) as Workspace;
  const draft = structuredClone(current.draft);
  draft.media[0]!.poster = "draft:" + "d".repeat(64) + ".jpg";
  await cloudRequest("draft", { revision: "one", draft });
  api.copy.mockResolvedValueOnce({ error: Error("copy failed") });
  await expect(cloudRequest("apply", { revision: "two" })).rejects.toThrow("copy failed");
  expect(api.write).toHaveBeenCalledTimes(1);
  mediaAliases.set("draft:test", "signed");
  clearEditor();
  expect(mediaAliases.size).toBe(0);
});

it("uses the separate private function for agreements without sending data to the site", async () => {
  const draft = { revision: 1, drafts: [], versions: [] };
  api.invoke
    .mockResolvedValueOnce({ data: { workspace: null } })
    .mockResolvedValueOnce({ data: { workspace: draft } });
  expect(await cloudRequest("agreements")).toBeNull();
  expect(await cloudRequest("agreements", draft)).toEqual(draft);
  expect(api.invoke).toHaveBeenNthCalledWith(1, "agreement-workspace", {
    body: { action: "read" },
  });
  expect(api.invoke).toHaveBeenNthCalledWith(2, "agreement-workspace", {
    body: { action: "save", workspace: draft },
  });
  expect(api.write).not.toHaveBeenCalled();
  expect(api.copy).not.toHaveBeenCalled();
  expect(api.buckets).not.toHaveBeenCalled();
});
it("does not treat an unavailable cloud workspace as an empty book", async () => {
  api.invoke.mockResolvedValueOnce({ data: null, error: new Error("offline") });
  await expect(cloudRequest("agreements")).rejects.toThrow("private agreements");
  api.invoke.mockResolvedValueOnce({ data: {} });
  await expect(cloudRequest("agreements")).rejects.toThrow("Incomplete");
  api.invoke.mockResolvedValueOnce({
    error: { context: Response.json({ error: "Another device saved first." }, { status: 409 }) },
  });
  await expect(cloudRequest("agreements", {})).rejects.toThrow("Another device");
  expect(api.write).not.toHaveBeenCalled();
});
