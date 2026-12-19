import { test } from "node:test";
import assert from "node:assert/strict";
import { createPhoneAccess, sameNetwork } from "./pairing.mjs";

test("LAN access is restricted to the selected private subnet", () => {
  const nic = { address: "192.168.1.42", netmask: "255.255.255.0" };
  assert.equal(sameNetwork("192.168.1.37", nic), true);
  for (const ip of ["192.168.2.37", "127.0.0.1", "8.8.8.8", "::1"])
    assert.equal(sameNetwork(ip, nic), false);
});
function setup(t) {
  let now = Date.now();
  const access = createPhoneAccess(
    (req, res, origin, phone) => {
      res.end(phone && access.authorized(req) ? "paired" : "locked");
    },
    {
      networks: () => [{ address: "127.0.0.1" }],
      allow: (ip) => ip === "127.0.0.1",
      clock: () => now,
    },
  );
  t.after(() => access.stop());
  return {
    access,
    start: () => access.start("127.0.0.1", 0),
    advance: (seconds) => {
      now += seconds * 1000;
    },
  };
}

test("one-time pairing, individual session, revocation and expiry", async (t) => {
  const { access, start, advance } = setup(t);
  assert.equal(access.status().state, "off");
  await assert.rejects(access.start("0.0.0.0", 0), { status: 400 });
  const { url, code } = await start();
  assert.equal(await (await fetch(url)).text(), "locked");
  assert.equal(access.status().state, "waiting");
  assert.match(code, /^[0-9]{8}$/);
  assert.throws(() => access.join(""), { status: 403 });
  const cookie = access.join(code).split(";")[0];
  assert.throws(() => access.join(code), { status: 403 });
  assert.equal(access.status().code, undefined);
  assert.equal(await (await fetch(url, { headers: { cookie } })).text(), "paired");
  assert.equal(await (await fetch(url)).text(), "locked");
  advance(7201);
  assert.equal(access.status().state, "off");
  assert.equal(access.authorized({ headers: { cookie } }), false);
  await start();
  assert.equal(access.authorized({ headers: { cookie } }), false);
  access.stop();
  assert.equal(access.status().state, "off");
});

test("an unclaimed code expires and a failed pairing cannot keep retrying", async (t) => {
  const { access, start, advance } = setup(t);
  const first = await start();
  advance(301);
  assert.throws(() => access.join(first.code), { status: 403 });
  const fresh = await start();
  for (let n = 0; n < 4; n++) assert.throws(() => access.join("bad"), { status: 403 });
  assert.throws(() => access.join("bad"), { status: 429 });
  assert.throws(() => access.join(fresh.code), { status: 403 });
  assert.throws(() => access.join(null), { status: 403 });
});
