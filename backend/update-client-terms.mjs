// Run from the repo root before deploying a new terms version. Keep past snapshots for retries.
import { readFileSync, writeFileSync } from "node:fs"
import ts from "typescript"
import { runInNewContext } from "node:vm"
const file = "backend/ClientAgreement.gs"
const source = readFileSync("src/components/client-terms.ts", "utf8")
const code = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText
const docs = runInNewContext(code + "\n;exports", {exports: {}})
function render(doc) {
  return [doc.title, doc.subtitle, ...doc.blocks.map(b => {
    if (b.t === "table") return [b.head, ...b.rows].map(row => row.join("  |  ")).join("\n")
    if (b.t === "ul") return b.items.map(s => "• " + s).join("\n")
    return b.text
  })].join("\n\n")
}
const text = readFileSync(file,"utf8")
const version = text.match(/var CLIENT_TERMS_VERSION_ = '([^']+)'/)[1]
const marker = "// Versioned snapshots for email attachments. Update with node backend/update-client-terms.mjs\nvar TERMS_SNAPSHOTS_ = "
const [base, prev] = text.split(marker)
const known = JSON.parse(prev || "{}")
const next = {}
for (const doc of [docs.COMMON_TERMS, docs.SHORT_TERMS, docs.LONG_TERMS]) {
  if (!doc.subtitle.includes("Version " + version)) throw Error("Terms version mismatch")
  next[doc.id] = render(doc)
}
if (known[version] && JSON.stringify(known[version]) !== JSON.stringify(next)) throw Error("Already released. Bump the terms version first.")
known[version] = next
writeFileSync(file, base.trimEnd() + "\n\n" + marker + JSON.stringify(known, null, 2) + "\n")
