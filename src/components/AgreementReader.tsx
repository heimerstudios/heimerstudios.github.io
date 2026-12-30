import * as React from "react"
import type { Block, Doc } from "./legal-terms"
import "./agreement-reader.css"

type Chapter = { title: string; blocks: Block[] }
type ReaderTab<T> = { id: T; label: string; doc?: Doc }

// Only group headings for navigation. The contents stay in the versioned terms files.
const outline: Record<string, Record<number, string>> = {
  common: {
    1: "Scope and responsibilities", 4: "Deadlines, revisions and approval",
    5: "Payment, changes and cancellation", 9: "Ownership, AI and portfolio use",
    12: "Confidentiality and the studio team", 15: "Quality, warranties and liability",
    20: "Data, disputes and signing",
  },
  agreement: {
    1: "Working with the studio", 4: "Work orders, deadlines and payment",
    7: "Ownership, licences and AI", 9: "Confidentiality, clients and credit",
    12: "Studio projects and conduct", 15: "Privacy, termination and disputes",
  },
  payment: {
    1: "How payment works", 3: "Rates, examples and team shares", 6: "Payment dates and cancellations",
    8: "Adjustments, tax and invoicing", 11: "Payment issues and common questions",
  },
}

function chapters(doc: Doc) {
  const result: Chapter[] = []
  let current: Chapter | undefined
  for (const block of doc.blocks) {
    if (block.t === "h") {
      const number = /^(\d+)\.\s/.exec(block.text)
      const own = doc.id === "short" || doc.id === "long" || block.text.startsWith("Part ")
      const title = own ? block.text : number && outline[doc.id]?.[Number(number[1])]
      if (title) {
        current = { title, blocks: [] }
        result.push(current)
        if (own) continue
      }
    }
    if (!current) {
      current = { title: "About these terms", blocks: [] }
      result.push(current)
    }
    current.blocks.push(block)
  }
  return result
}

function highlight(text: string, query: string) {
  if (!query) return text
  const parts = text.split(new RegExp("(" + query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"))
  return parts.map((s, i) => i % 2 ? <mark key={i}>{s}</mark> : s)
}

function Content({ block: b, query }: { block: Block; query: string }) {
  const paint = (s: string) => highlight(s, query)
  if (b.t === "h") return <h5>{paint(b.text)}</h5>
  if (b.t === "p") return <p>{paint(b.text)}</p>
  if (b.t === "ul") return <ul>{b.items.map((item, i) => <li key={i}>{paint(item)}</li>)}</ul>
  return (
    <table>
      <thead><tr>{b.head.map((title, i) => <th scope="col" key={i}>{paint(title)}</th>)}</tr></thead>
      <tbody>{b.rows.map((row, i) => (
        <tr key={i}>{row.map((value, j) => <td data-label={b.head[j]} key={j}>{paint(value)}</td>)}</tr>
      ))}</tbody>
    </table>
  )
}

function ChapterList({ doc }: { doc: Doc }) {
  const [search, setSearch] = React.useState("")
  const [expanded, setExpanded] = React.useState<number[]>([])
  const input = React.useRef<HTMLInputElement>(null)
  const prefix = React.useId()
  const sections = React.useMemo(() => chapters(doc), [doc])
  const query = search.trim().toLowerCase()
  const visible = sections.map((section, index) => ({ ...section, index })).filter(section =>
    !query || section.title.toLowerCase().includes(query) || section.blocks.some(b => {
      const values = b.t === "table" ? [...b.head, ...b.rows.flat()] : b.t === "ul" ? b.items : [b.text]
      return values.some(s => s.toLowerCase().includes(query))
    })
  )
  const all = expanded.length === sections.length
  return (
    <article className="hs-paper">
      <div className="hs-reading-tools">
        <label>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" /></svg>
          <input ref={input} type="search" value={search} maxLength={90} onChange={e => setSearch(e.target.value)}
            aria-label={"Search in " + doc.title} placeholder="Find a clause" />
        </label>
        {query ? <button type="button" onClick={() => { setSearch(""); input.current?.focus() }}>Clear search</button> :
          <button type="button" onClick={() => setExpanded(all ? [] : sections.map((_, i) => i))}>{all ? "Collapse all" : "Expand all"}</button>}
      </div>
      <div className="hs-paper-caption" role="status">{query
        ? visible.length ? visible.length + " matching section" + (visible.length === 1 ? "" : "s") : "No matches. Try a different word."
        : doc.title + " · " + visible.length + " sections"}</div>
      {visible.map(({ title, blocks, index }) => {
        const open = !!query || expanded.includes(index)
        const id = prefix + "-" + index
        return <section className="hs-chapter" key={index}>
          <h4>{query ? <span>{highlight(title, query)}</span> :
            <button type="button" aria-expanded={open} aria-controls={id}
              onClick={() => setExpanded(prev => open ? prev.filter(i => i !== index) : [...prev, index])}>
              {title}<span aria-hidden="true">{open ? "−" : "+"}</span>
            </button>}</h4>
          <div className="hs-chapter-body" id={id} hidden={!open}>
            {blocks.map((b, i) => <Content key={i} block={b} query={query} />)}
          </div>
        </section>
      })}
    </article>
  )
}

export function AgreementReader<T extends string>({ prefix, tabs, active, select, points, version }: {
  prefix: string; tabs: ReaderTab<T>[]; active: T; select: (tab: T) => void
  points: { title: string; text: string }[]; version: string
}) {
  const [large, setLarge] = React.useState(false)
  const tabBar = React.useRef<HTMLDivElement>(null)
  const doc = tabs.find(t => t.id === active)?.doc
  const id = prefix + "-document"
  function open(index: number) {
    const target = tabs[index]!
    select(target.id)
    const button = tabBar.current?.querySelectorAll("button")[index]
    button?.focus({ preventScroll: true })
    button?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }
  function move(e: React.KeyboardEvent, i: number) {
    const n = tabs.length
    const next = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    open(next)
  }
  return <div className={"hs-reading" + (large ? " hs-reading-large" : "")}>
    <div ref={tabBar} role="tablist" aria-label="Agreement documents" className="hs-doc-tabs">
      {tabs.map((t, i) =>
        <button key={t.id} type="button" role="tab" id={prefix + "-tab-" + t.id} aria-controls={id}
          aria-selected={active === t.id} tabIndex={active === t.id ? 0 : -1} onKeyDown={e => move(e, i)}
          onClick={() => select(t.id)}>{t.label}</button>)}
    </div>
    <div className="hs-read-actions">
      <span>Version {version}</span>
      <button type="button" aria-pressed={large} onClick={() => setLarge(v => !v)}>{large ? "Standard text" : "Larger text"}</button>
    </div>
    <div id={id} role="tabpanel" aria-labelledby={prefix + "-tab-" + active} tabIndex={0}>
      {doc ? <ChapterList key={doc.id} doc={doc} /> :
        <dl className="hs-key-terms">{points.map(p =>
          <div key={p.title}><dt>{p.title}</dt><dd>{p.text}</dd></div>
        )}</dl>}
    </div>
    <div className="hs-read-actions">
      {doc ? <button type="button" onClick={() => open(0)}>Key points ↑</button> :
        <button type="button" onClick={() => open(1)}>Read {tabs[1]!.label} →</button>}
    </div>
  </div>
}
