import { test } from "node:test";
import assert from "node:assert/strict";
import { authorize, handler } from "../backend/agreement-workspace/handler.mjs";

const origin = "https://heimerstudios.github.io";
function call(serve, body = { action: "read" }, headers = {}, method = "POST") {
  return serve(
    new Request("https://example.invalid/functions/v1/agreement-workspace", {
      method,
      headers: {
        origin,
        authorization: "Bearer test-owner",
        "content-type": "application/json",
        ...headers,
      },
      body: method === "POST" ? JSON.stringify(body) : null,
    }),
  );
}
function example() {
  return {
    revision: 0,
    drafts: [],
    versions: ["common", "short", "long", "agreement", "payment"].map((id) => ({
      doc: { id, title: id, subtitle: "", blocks: [{ t: "p", text: "Private test wording" }] },
      number: 1,
      date: "",
      note: "Test",
    })),
  };
}
function fixture() {
  const rows = new Map();
  let bucket = null;
  const objects = {
    list: async () => ({
      data: [...rows.keys()]
        .sort()
        .reverse()
        .map((name) => ({ name }))
        .slice(0, 1),
    }),
    download: async (name) => ({ data: new Blob([rows.get(name)]) }),
    upload: async (name, bytes, opts) => {
      assert.equal(opts.upsert, false);
      if (rows.has(name)) return { error: { statusCode: "409" } };
      rows.set(name, bytes);
      return { error: null };
    },
    remove: async (paths) => {
      for (const name of paths) rows.delete(name);
      return { error: null };
    },
  };
  const api = {
    getBucket: async () => (bucket ? { data: bucket } : { error: { statusCode: "404" } }),
    createBucket: async (id, opts) => {
      assert.equal(id, "heimer-agreements-v1");
      assert.equal(opts.public, false);
      bucket = { id, ...opts };
      return { data: bucket };
    },
    from: (id) => {
      assert.equal(id, bucket.id);
      return objects;
    },
  };
  const serve = handler({ owner: async (t) => t === "test-owner", storage: () => api });
  return { rows, api, serve, objects };
}
test("the caller must have confirmed identity and access to the private owner row", async () => {
  const client = { auth: { getUser: async () => ({ data: { user: {} } }) } };
  assert.equal(await authorize(client, "test"), false);
  client.auth.getUser = async () => ({ data: { user: { email_confirmed_at: "confirmed" } } });
  let row = null;
  client.from = (table) => {
    assert.equal(table, "heimer_edits");
    return {
      select(field) {
        assert.equal(field, "id");
        return this;
      },
      eq(k, v) {
        assert.equal(k, "id");
        assert.equal(v, 1);
        return this;
      },
      maybeSingle: async () => ({ data: row }),
    };
  };
  assert.equal(await authorize(client, "test"), false);
  row = { id: 1 };
  assert.equal(await authorize(client, "test"), true);
});
test("preflight, unauthenticated and non-owner requests never touch storage", async () => {
  let count = 0;
  const serve = handler({ owner: async () => false, storage: () => count++ });
  const cors = await call(serve, undefined, {}, "OPTIONS");
  assert.equal(cors.status, 204);
  assert.equal(cors.headers.get("access-control-allow-origin"), origin);
  assert.equal((await call(serve, undefined, { authorization: "" })).status, 401);
  assert.equal((await call(serve)).status, 403);
  assert.equal((await call(serve, { action: "save", workspace: example() })).status, 403);
  assert.equal((await call(serve, undefined, { origin: "https://example.invalid" })).status, 403);
  assert.equal(count, 0);
});
test("private revisions persist, reject stale updates and keep template history", async () => {
  const { serve, rows } = fixture();
  const read = await call(serve);
  assert.deepEqual(await read.json(), { workspace: null });
  assert.equal(read.headers.get("cache-control"), "private, no-store");
  const save = (workspace) => call(serve, { action: "save", workspace });
  const first = await save(example());
  assert.equal(first.status, 200);
  const current = (await first.json()).workspace;
  assert.equal(current.revision, 1);
  assert.deepEqual((await (await call(serve)).json()).workspace, current);
  assert.equal((await save(example())).status, 409);
  const invalid = structuredClone(current);
  invalid.versions[0].doc.title = "rewritten";
  assert.equal((await save(invalid)).status, 409);
  assert.equal((await save({ ...current, versions: [] })).status, 400);
  assert.equal((await save(current)).status, 200);
  assert.equal((await save({ ...current, revision: 2 })).status, 200);
  assert.deepEqual([...rows.keys()], ["rev-000000000002.json", "rev-000000000003.json"]);
});
test("two writers targeting the same revision get one success, one conflict", async () => {
  const { serve, rows } = fixture();
  const body = { action: "save", workspace: example() };
  const results = await Promise.all([call(serve, body), call(serve, body)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(rows.size, 1);
});
test("never store a draft in a public bucket or fall back to blank after a read failure", async () => {
  const { serve, api, objects } = fixture();
  const get = api.getBucket;
  api.getBucket = async () => ({ data: { id: "heimer-agreements-v1", public: true } });
  assert.equal((await call(serve, { action: "save", workspace: example() })).status, 503);
  api.getBucket = get;
  objects.list = async () => ({ error: new Error("Private diagnostic message") });
  const reply = await call(serve);
  assert.equal(reply.status, 503);
  assert.doesNotMatch(await reply.text(), /diagnostic/);
});
