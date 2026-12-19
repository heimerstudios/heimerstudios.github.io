// Store this existing large film in transport-sized pieces, and serve a single
// byte-identical, fast-start MP4. Stop the build if a piece is missing or damaged.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const digest = "f7ba477c8545a7fab12396cd046f5ff766bb51e01d2edeae9cd662d7b7a8e17e";
const target = "public/work/uploads/" + digest + ".mp4";
const hash = (b) => createHash("sha256").update(b).digest("hex");
if (!existsSync(target)) {
  const pieces = Array.from({ length: 20 }, (_, i) =>
    readFileSync("media/featured-crumbox/" + String(i).padStart(3, "0") + ".part"),
  );
  const film = Buffer.concat(pieces);
  if (hash(film) !== digest) throw new Error("Crumbox Christmas did not match the original video.");
  mkdirSync("public/work/uploads", { recursive: true });
  writeFileSync(target, film, { flag: "wx" });
} else if (hash(readFileSync(target)) !== digest) throw new Error("Unexpected video at " + target);
