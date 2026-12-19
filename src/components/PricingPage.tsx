import * as React from "react"
import { ScrambleText } from "./ScrambleText"
import { GmailMark, PhoneMark } from "./BrandMarks"
import { STUDIO_PHONE, priceLabel, type Tier } from "./pricing-data"
import EnquiryModal, { type Picked } from "./EnquiryModal"
import { site, type Catalog } from "../content/catalog"
import "./pricing.css"

const BRAND = "HEIMER STUDIOS"


function TierCard({ t, level, on, onToggle }: { t: Tier; level: 0 | 1 | 2; on: boolean; onToggle: () => void }) {
  return (
    <article
      className={"hs-pr-card hs-pr-l" + level + (on ? " hs-pr-on" : "")}
      role="checkbox"
      aria-checked={on}
      aria-label={t.name + ", " + priceLabel(t)}
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault()
          onToggle()
        }
      }}
    >
      <span className="hs-pr-pick" aria-hidden="true">
        {on ? "✓ Selected" : "+ Select"}
      </span>
      <span className="hs-pr-tier">{t.name}</span>
      <div className="hs-pr-price">
        {t.from && <small>{t.from}</small>}
        <div className="hs-pr-amount">
          <b>{t.amount}</b>
          {t.unit && <i>{t.unit}</i>}
        </div>
        {t.tag && <span className="hs-pr-tag">{t.tag}</span>}
      </div>
      <ul>
        {t.features.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>
    </article>
  )
}

/* ---------- page ---------- */

export default function PricingPage({ email, onClose, catalog = site }: { email: string; onClose: () => void; catalog?: Catalog }) {
  const { pricing: categories, notes } = catalog
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [active, setActive] = React.useState(categories[0]?.id ?? "")
  const [selected, setSelected] = React.useState<string[]>([])
  const [enqOpen, setEnqOpen] = React.useState(false)
  const enqRef = React.useRef(false)
  enqRef.current = enqOpen

  // everything that is picked, in page order, so the enquiry lists it sensibly
  const picked: Picked[] = React.useMemo(() => {
    const out: Picked[] = []
    for (const c of categories)
      c.tiers.forEach((t, i) => {
        const key = c.id + ":" + i
        if (selected.includes(key)) out.push({ key, category: c.title, tier: t.name, price: priceLabel(t) })
      })
    return out
  }, [selected, categories])

  const toggle = (key: string) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]))
  const closeEnq = React.useCallback(() => setEnqOpen(false), [])

  // lock page scroll behind, close on Escape (unless the enquiry window is open), focus the sheet for keyboard scrolling
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && !enqRef.current && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", k)
    ref.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener("keydown", k)
      document.body.style.overflow = prev
    }
  }, [onClose])

  // reveal sections as they scroll in
  React.useEffect(() => {
    const root = ref.current
    if (!root) return
    const els = Array.from(root.querySelectorAll<HTMLElement>(".hs-pr-reveal"))
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("hs-pr-seen"))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("hs-pr-seen")
            io.unobserve(en.target)
          }
        })
      },
      { root, threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // keep the category chips in sync with where you are
  const onScroll = React.useCallback(() => {
    const root = ref.current
    if (!root) return
    let cur = categories[0]?.id ?? ""
    for (const c of categories) {
      const el = root.querySelector<HTMLElement>("#pr-" + c.id)
      if (el && el.offsetTop - 200 <= root.scrollTop) cur = c.id
    }
    setActive(cur)
  }, [categories])

  const jump = (id: string) => {
    const root = ref.current
    const el = root?.querySelector<HTMLElement>("#pr-" + id)
    if (root && el) root.scrollTo({ top: el.offsetTop - 90, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  const phoneHref = STUDIO_PHONE ? "tel:" + STUDIO_PHONE.replace(/[^\d+]/g, "") : ""
  const openEnq = (e: React.MouseEvent) => {
    e.preventDefault()
    setEnqOpen(true)
  }

  return (
    <div className="hs-pr-shell" role="dialog" aria-modal="true" aria-label="Pricing">
    <div className={"hs-pr" + (enqOpen ? " hs-pr-locked" : "")} ref={ref} tabIndex={-1} onScroll={onScroll}>
      <div className="hs-pr-bar">
        <button type="button" className="hs-logo hs-pr-brand" onClick={onClose} aria-label="Back to home">
          {BRAND}
        </button>
        <nav className="hs-pr-chips" aria-label="Pricing categories">
          {categories.map((c) => (
            <button key={c.id} type="button" className={c.id === active ? "hs-on" : ""} onClick={() => jump(c.id)}>
              {c.chip}
            </button>
          ))}
        </nav>
        <button type="button" className="hs-sc-btn hs-pr-close" onClick={onClose}>
          Close ✕
        </button>
      </div>

      <header className="hs-head hs-pr-hero">
        <h1 className="hs-display hs-h2">
          <ScrambleText text="PRICING" duration={1400} />
        </h1>
        <p>Clear starting prices for every kind of work we make. Tap the cards you like, then send us an enquiry. Final quote depends on scope.</p>
      </header>

      {categories.map((c) => (
        <section key={c.id} id={"pr-" + c.id} className="hs-pr-sec hs-pr-reveal">
          <header className="hs-pr-sechead">
            <span className="hs-pr-no" aria-hidden="true">
              {c.no}
            </span>
            <h2 className="hs-display">{c.title}</h2>
            <p>{c.sub}</p>
          </header>
          <div className="hs-pr-grid">
            {c.tiers.map((t, i) => (
              <TierCard key={i} t={t} level={Math.min(i, 2) as 0 | 1 | 2} on={selected.includes(c.id + ":" + i)} onToggle={() => toggle(c.id + ":" + i)} />
            ))}
          </div>
        </section>
      ))}

      <section className="hs-pr-notes hs-pr-reveal">
        <h2 className="hs-display">
          <ScrambleText text="GOOD TO KNOW" duration={1200} />
        </h2>
        <div className="hs-pr-ngrid">
          {notes.map((g) => (
            <div className="hs-pr-ngroup" key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.points.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="hs-pr-contact hs-in hs-pr-reveal">
        <header className="hs-head">
          <h2 className="hs-display hs-h2">
            <ScrambleText text="GET IN TOUCH" duration={1400} />
          </h2>
          <p>Have a project in mind? Let&rsquo;s talk.</p>
        </header>
        <div className="hs-people">
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={"mailto:" + email} onClick={openEnq} aria-label="Send an enquiry by email">
              <GmailMark />
            </a>
            <h3>Gmail</h3>
            <p>{picked.length ? picked.length + (picked.length === 1 ? " package" : " packages") + " selected. Click to send an enquiry" : "Projects, quotes & questions"}</p>
            <div className="hs-plinks">
              <a className="hs-mailto" href={"mailto:" + email} onClick={openEnq}>
                {email}
              </a>
            </div>
          </div>
          {phoneHref && (
            <div className="hs-person">
              <a className="hs-avatar hs-avatar-social" href={phoneHref} aria-label={"Call " + STUDIO_PHONE}>
                <PhoneMark />
              </a>
              <h3>Phone</h3>
              <p>Talk to us directly</p>
              <div className="hs-plinks">
                <a href={phoneHref}>{STUDIO_PHONE}</a>
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="hs-pr-foot">&copy; 2026 {BRAND} | All Rights Reserved.</footer>
    </div>

      {picked.length > 0 && !enqOpen && (
        <div className="hs-pr-tray" role="status">
          <span>
            <b>{picked.length}</b> selected
          </span>
          <button type="button" className="hs-pr-traybtn" onClick={() => setEnqOpen(true)}>
            Send enquiry →
          </button>
          <button type="button" className="hs-pr-trayclear" onClick={() => setSelected([])} aria-label="Clear selection">
            Clear
          </button>
        </div>
      )}

      {enqOpen && <EnquiryModal picked={picked} onRemove={toggle} onClose={closeEnq} email={email} />}
      </div>
  )
}
