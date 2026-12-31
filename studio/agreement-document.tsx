import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  RotateCcw,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Doc, Block } from "../src/components/legal-terms";
import { inr } from "../src/lib/client-schedule";
import { chapters, documents, labels, standardSchedule, type Book, type Draft } from "./agreements";

function BlockEditor({ block, update }: { block: Block; update: (value: Block) => void }) {
  if (block.t === "p" || block.t === "h")
    return (
      <label>
        {block.t === "p" ? "Paragraph" : "Heading"}
        <textarea
          rows={block.t === "p" ? Math.min(12, Math.max(3, Math.ceil(block.text.length / 49))) : 2}
          maxLength={block.t === "p" ? 16000 : 300}
          value={block.text}
          onChange={(e) => update({ ...block, text: e.target.value })}
        />
      </label>
    );
  if (block.t === "ul")
    return (
      <div className="ag-stack">
        {block.items.map((item, i) => (
          <div key={i} className="ag-inline">
            <label>
              List item {i + 1}
              <textarea
                rows={3}
                value={item}
                maxLength={16000}
                onChange={(e) =>
                  update({
                    ...block,
                    items: block.items.map((s, k) => (k === i ? e.target.value : s)),
                  })
                }
              />
            </label>
            <button
              className="icon"
              aria-label={"Remove item " + (i + 1)}
              disabled={block.items.length === 1}
              onClick={() => update({ ...block, items: block.items.filter((_, k) => k !== i) })}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <button
          className="secondary"
          disabled={block.items.length >= 100}
          onClick={() => update({ ...block, items: [...block.items, ""] })}
        >
          <Plus /> Add list item
        </button>
      </div>
    );
  return (
    <div className="ag-stack">
      {[block.head, ...block.rows].map((row, i) => (
        <fieldset className="ag-table-fields" key={i}>
          <legend>{i ? "Row " + i : "Column titles"}</legend>
          {row.map((cell, j) => (
            <label key={j}>
              {i ? block.head[j] : "Column " + (j + 1)}
              <textarea
                rows={Math.min(8, Math.max(2, Math.ceil(cell.length / 44)))}
                maxLength={16000}
                value={cell}
                onChange={(e) => {
                  const next = structuredClone(block);
                  (i ? next.rows[i - 1]! : next.head)[j] = e.target.value;
                  update(next);
                }}
              />
            </label>
          ))}
          {i > 0 && (
            <button
              className="ag-text"
              disabled={block.rows.length < 2}
              onClick={() => update({ ...block, rows: block.rows.filter((_, k) => k !== i - 1) })}
            >
              Remove row {i}
            </button>
          )}
        </fieldset>
      ))}
      <button
        className="secondary"
        disabled={block.rows.length >= 100}
        onClick={() => update({ ...block, rows: [...block.rows, block.head.map(() => "")] })}
      >
        <Plus />
        Add table row
      </button>
    </div>
  );
}

type ClauseProps = {
  doc: Doc;
  base: Doc | null;
  replace: (i: number, b: Block) => void;
  restructure?: (doc: Doc) => void;
  focusBlock: (i: number) => void;
};
export function ClauseEditor({ doc, base, replace, restructure, focusBlock }: ClauseProps) {
  const [section, select] = useState(0);
  const [query, search] = useState("");
  const [target, editNew] = useState<number | null>(null);
  const chapterBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (target === null) return;
    const area = chapterBar.current?.parentElement?.querySelector<HTMLTextAreaElement>(
      '[data-edit-block="' + target + '"] textarea',
    );
    area?.focus();
    editNew(null);
  }, [target]);
  const groups = chapters(doc);
  const term = query.trim().toLowerCase();
  const matches = term
    ? groups.filter((g) =>
        doc.blocks
          .slice(g.start, g.end)
          .some((b) => JSON.stringify(b).toLowerCase().includes(term)),
      )
    : [];
  const pos = Math.min(section, groups.length - 1);
  const group = groups[pos]!;
  function jump(to: number) {
    search("");
    select(to);
    chapterBar.current?.scrollIntoView?.({ block: "nearest" });
    focusBlock(groups[to]!.start);
  }
  function insert(heading: boolean) {
    if (!restructure) return;
    const blocks = doc.blocks.slice();
    if (heading) blocks.push({ t: "h", text: "New section" }, { t: "p", text: "" });
    else blocks.splice(group.end, 0, { t: "p", text: "" });
    restructure({ ...doc, blocks });
    if (heading) select(groups.length);
    editNew(heading ? doc.blocks.length : group.end);
    focusBlock(heading ? doc.blocks.length : group.end);
  }
  return (
    <>
      <div className="ag-find">
        <input
          type="search"
          aria-label="Find a clause"
          placeholder="Find a clause by number or wording"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {term && (
          <div className="ag-results">
            {matches.length ? (
              matches.map((g) => (
                <button key={g.start} onClick={() => jump(groups.indexOf(g))}>
                  {g.title || "Untitled section"}
                  <ChevronRight />
                </button>
              ))
            ) : (
              <p>No matching sections in this document.</p>
            )}
          </div>
        )}
      </div>
      <div className="ag-inline ag-chapters" ref={chapterBar}>
        <label>
          Section {pos + 1} of {groups.length}
          <select value={pos} onChange={(e) => jump(Number(e.target.value))}>
            {groups.map((x, i) => (
              <option key={x.start} value={i}>
                {x.title || "Untitled section"}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary"
          aria-label="Previous section"
          disabled={pos === 0}
          onClick={() => jump(pos - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="secondary"
          aria-label="Next section"
          disabled={pos === groups.length - 1}
          onClick={() => jump(pos + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      {doc.blocks.slice(group.start, group.end).map((block, j) => {
        const i = group.start + j,
          original = base?.blocks[i],
          changed = original && JSON.stringify(original) !== JSON.stringify(block);
        return (
          <div className="ag-block-edit" key={i} data-edit-block={i} onFocus={() => focusBlock(i)}>
            {changed && original && (
              <div className="ag-compare">
                <details>
                  <summary>View original</summary>
                  <BlockView block={original} />
                </details>
                <button className="ag-text" onClick={() => replace(i, original)}>
                  <RotateCcw /> Restore original
                </button>
              </div>
            )}
            <BlockEditor block={block} update={(b) => replace(i, b)} />
            {restructure && doc.blocks.length > 1 && (
              <div className="ag-block-tools">
                {([-1, 1] as const).map((dir) => (
                  <button
                    key={dir}
                    className="icon"
                    aria-label={(dir < 0 ? "Move block up " : "Move block down ") + (i + 1)}
                    disabled={i + dir < 0 || i + dir >= doc.blocks.length}
                    onClick={() => {
                      const blocks = doc.blocks.slice();
                      blocks.splice(i, 1);
                      blocks.splice(i + dir, 0, block);
                      const next = { ...doc, blocks };
                      restructure(next);
                      select(
                        chapters(next).findIndex((g) => g.start <= i + dir && i + dir < g.end),
                      );
                      focusBlock(i + dir);
                    }}
                  >
                    {dir === 1 ? <ArrowDown /> : <ArrowUp />}
                  </button>
                ))}
                <button
                  className="ag-text"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Remove this block from the working template? Saved versions will be kept.",
                      )
                    ) {
                      restructure({ ...doc, blocks: doc.blocks.filter((_, k) => k !== i) });
                    }
                  }}
                >
                  <Trash2 /> Remove block
                </button>
              </div>
            )}
          </div>
        );
      })}
      {restructure && (
        <div className="ag-inline">
          <button
            className="secondary"
            disabled={doc.blocks.length >= 600}
            onClick={() => insert(false)}
          >
            <Plus />
            Paragraph
          </button>
          <button
            className="secondary"
            disabled={doc.blocks.length >= 599}
            onClick={() => insert(true)}
          >
            <Plus />
            New section
          </button>
        </div>
      )}
    </>
  );
}
function BlockView({ block }: { block: Block }) {
  if (block.t === "h") return <h3>{block.text}</h3>;
  if (block.t === "p") return <p>{block.text}</p>;
  if (block.t === "ul")
    return (
      <ul>
        {block.items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    );
  return (
    <div className="ag-scrolltable">
      <table>
        <thead>
          <tr>
            {block.head.map((s, i) => (
              <th key={i}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>
              {row.map((s, j) => (
                <td key={j}>{s}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Order({ draft, book }: { draft: Draft; book: Book }) {
  const schedule = standardSchedule(book, draft),
    retainer = draft.type === "long";
  return (
    <>
      <h2>Client Service Agreement</h2>
      <p className="ag-sub">
        {labels[draft.type]} · Draft {draft.id.slice(0, 8).toUpperCase()}
      </p>
      <dl>
        {[
          ["Client", draft.name],
          ["Company", draft.company],
          ["Contact", draft.email],
          ["Project", draft.project],
          ["Service", draft.service],
          ["Timeline", draft.timeline],
          ["Revisions", draft.revisions],
          [
            retainer ? "Monthly fee" : "Project fee",
            draft.fee ? inr(Number(draft.fee)) + " excl. GST" : "",
          ],
        ].map(([k, v]) =>
          v ? (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {!draft.project && !draft.name && (
        <p className="ag-helper">Your client and project details will appear here.</p>
      )}
      {draft.scope && (
        <>
          <h3>Scope and deliverables</h3>
          <p>{draft.scope}</p>
        </>
      )}
      {draft.fee && (
        <div className="ag-payment">
          {schedule ? (
            <>
              <b>Standard payment schedule</b>
              {schedule.map((x) => (
                <div key={x.label}>
                  <span>
                    {x.label} · {x.percent}%
                  </span>
                  <strong>{inr(x.amount)}</strong>
                </div>
              ))}
            </>
          ) : (
            <p>Terms have been edited. Review the payment clauses before quoting instalments.</p>
          )}
        </div>
      )}
      {draft.extras.length > 0 && (
        <section data-anchor="extras">
          <h2>Additional terms</h2>
          {draft.extras.map((x, i) => (
            <div key={x.id} data-anchor={x.id}>
              <h3>
                {i + 1}. {x.title || "Untitled term"}
              </h3>
              <p>{x.body}</p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
export function DocumentPreview({
  draft,
  book,
  doc,
  anchor,
}: {
  draft?: Draft;
  book: Book;
  doc?: Doc;
  anchor: { key: string };
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const all = draft ? documents(book, draft) : doc ? [doc] : [];
  useEffect(() => {
    const box = scroll.current;
    if (!box) return;
    const el = Array.from(box.querySelectorAll<HTMLElement>("[data-anchor]")).find(
      (node) => node.dataset["anchor"] === anchor.key,
    );
    box.scrollTop = el
      ? box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 30
      : 0;
  }, [anchor]);
  return (
    <aside aria-label="Document preview" className="ag-preview">
      <header>
        <span>Document preview</span>
        <button
          onClick={() => {
            if (scroll.current) scroll.current.scrollTop = 0;
          }}
        >
          Back to top <ArrowUp />
        </button>
      </header>
      <div className="ag-paper-wrap" ref={scroll}>
        <article className="ag-paper">
          <div className="ag-imprint">
            <b>HEIMER STUDIOS</b>
            <span>PRIVATE DRAFT</span>
          </div>
          {draft && <Order draft={draft} book={book} />}
          {all.map((d) => (
            <section key={d.id} data-anchor={d.id}>
              <h2>{d.title}</h2>
              <p className="ag-sub">
                {d.subtitle}
                {draft ? " · Template R" + draft.pinned[d.id] : ""}
              </p>
              {d.blocks.map((b, i) => (
                <div
                  key={i}
                  data-anchor={d.id + "-" + i}
                  className={draft?.changes[d.id + "-" + i] ? "ag-edited" : ""}
                >
                  <BlockView block={b} />
                </div>
              ))}
            </section>
          ))}
          <footer>For studio review only · Unsigned</footer>
        </article>
      </div>
    </aside>
  );
}
