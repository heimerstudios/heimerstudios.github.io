import { createServer } from "node:http";
import { randomBytes, randomInt } from "node:crypto";
import { networkInterfaces } from "node:os";
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { error } from "./storage.mjs";

const privateIP = (s) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s);
export function candidates() {
  return Object.entries(networkInterfaces())
    .filter(([name]) => /^(en|eth|wl)/.test(name))
    .flatMap(([, list]) => list || [])
    .filter((a) => a.family === "IPv4" && !a.internal && privateIP(a.address));
}
function subnet(address, mask) {
  const bytes = mask.split(".");
  return address
    .split(".")
    .map((n, i) => Number(n) & Number(bytes[i]))
    .join(".");
}
export function sameNetwork(ip, network) {
  return privateIP(ip) && subnet(ip, network.netmask) === subnet(network.address, network.netmask);
}
// npm on this Mac includes the MIT-licensed QR encoder. Manual pairing also
// works with other Node installations. No pairing data goes to a QR service.
export function qrMatrix(value) {
  try {
    const resolve = createRequire(realpathSync(process.env.npm_execpath || process.execPath));
    const QR = resolve("qrcode-terminal/vendor/QRCode");
    const qr = new QR(-1, 0);
    qr.addData(value);
    qr.make();
    return qr.modules.map((row) => row.map(Number).join(""));
  } catch {
    return [];
  }
}
export function createPhoneAccess(
  handle,
  { networks = candidates, allow = sameNetwork, clock = Date.now } = {},
) {
  let live = null;
  let starting = false;
  function stop() {
    const previous = live;
    live = null;
    if (previous) {
      clearTimeout(previous.timer);
      previous.server.close();
      previous.server.closeAllConnections();
    }
  }
  function arm(entry, ms) {
    clearTimeout(entry.timer);
    entry.expires = clock() + ms;
    entry.timer = setTimeout(() => {
      if (live === entry) stop();
    }, ms);
    entry.timer.unref();
  }
  function active() {
    if (live && clock() >= live.expires) stop();
    return live;
  }
  function status() {
    const entry = active();
    const addresses = networks().map((n) => n.address);
    if (!entry) return { state: "off", addresses };
    if (entry.session)
      return { state: "connected", addresses, expires: entry.expires, url: entry.origin };
    return {
      state: "waiting",
      addresses,
      expires: entry.expires,
      url: entry.origin,
      code: entry.code,
      qr: entry.qr,
    };
  }
  async function start(ip, port) {
    if (active() || starting) throw error("Phone access is already on. Stop it first.", 409);
    const network = networks().find((n) => n.address === ip);
    if (!network) throw error("Connect this Mac to your home Wi-Fi, then reopen Phone access.");
    const entry = {
      code: String(randomInt(10000000, 100000000)),
      ticket: randomBytes(24).toString("base64url"),
      tries: 0,
    };
    const server = createServer((req, res) => {
      if (entry !== active() || !allow(req.socket.remoteAddress, network)) {
        res.writeHead(403);
        return res.end();
      }
      return handle(req, res, entry.origin, true);
    });
    entry.server = server;
    starting = true;
    try {
      await new Promise((resolve, reject) => {
        server.once("error", () =>
          reject(
            error("Cannot open this network address. Check local network access on your Mac."),
          ),
        );
        server.listen(port, ip, resolve);
      });
      entry.origin = "http://" + ip + ":" + server.address().port;
      entry.qr = qrMatrix(entry.origin + "/#pair=" + entry.ticket);
      live = entry;
      arm(entry, 5 * 60 * 1000);
      return status();
    } finally {
      starting = false;
    }
  }
  function join(input) {
    const entry = active();
    if (!entry || entry.tries >= 5 || entry.session)
      throw error("Pairing has closed. Start again on the Mac.", 403);
    if (typeof input !== "string" || (input !== entry.ticket && input !== entry.code)) {
      if (++entry.tries >= 5) {
        entry.code = entry.ticket = null;
        setTimeout(() => {
          if (live === entry) stop();
        }, 100).unref();
        throw error("Too many attempts. Start a new code on the Mac.", 429);
      }
      throw error("Incorrect code. Check the code shown on your Mac.", 403);
    }
    entry.ticket = entry.code = entry.qr = null;
    entry.session = randomBytes(32).toString("hex");
    arm(entry, 2 * 60 * 60 * 1000);
    return "heimer_phone=" + entry.session + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=7200";
  }
  function authorized(req) {
    const entry = active();
    return Boolean(
      entry?.session &&
      (req.headers.cookie || "").split(/;\s*/).includes("heimer_phone=" + entry.session),
    );
  }
  return { status, start, stop, join, authorized };
}
