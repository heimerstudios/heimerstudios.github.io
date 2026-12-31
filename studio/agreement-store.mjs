// This store is deliberately independent of the portfolio's draft and publish paths.
import { readFileSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { error } from "./storage.mjs";
import { book, prepareSave } from "../backend/agreement-workspace/validation.mjs";

export function createAgreementStore(root) {
  const dir = join(root, ".studio"),
    file = join(dir, "agreements.json");
  function read() {
    try {
      return book.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (e) {
      if (e.code === "ENOENT") return null;
      throw error("Cannot read private agreements. Check the local file before editing.", 500);
    }
  }
  function save(input) {
    const current = read();
    const { data, json } = prepareSave(input, current);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const tmp = file + "." + randomUUID() + ".tmp";
    try {
      writeFileSync(tmp, json, { flag: "wx", mode: 0o600 });
      renameSync(tmp, file);
    } catch (err) {
      try {
        unlinkSync(tmp);
      } catch {}
      throw err;
    }
    return data;
  }
  return { read, save };
}
