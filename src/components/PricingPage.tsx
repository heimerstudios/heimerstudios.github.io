import * as React from "react"
import { ScrambleText } from "./ScrambleText"
import { GmailMark, PhoneMark } from "./BrandMarks"
import { CATEGORIES, NOTES, STUDIO_PHONE, type Tier } from "./pricing-data"
import "./pricing.css"

const BRAND = "HEIMER STUDIOS"

function TierCard({ t, level }: { t: Tier; level: 0 | 1 | 2 }) {
  return (
    <article className={"hs-pr-card hs-pr-l" + level}>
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
        {t.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </article>
  )
}

export default function PricingPage({ email, onClose }: { email: string; onClose: () => void }) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [active, setActive] = React.useState(CATEGORIES[0]?.id ?? "")

  // lock page scroll behind, close on Escape, focus the sheet for keyboard scrolling
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", k)
    ref.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener("keydown", k)
      document.body.style.overflow = prev
    }
  }, [onClose])

  // reveal sections as they scroll in + keep the category chips in sync with where you are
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
      { root, threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const onScroll = React.useCallback(() => {
    const root = ref.current
    if (!root) return
    let cur = CATEGORIES[0]?.id ?? ""
    for (const c of CATEGORIES) {
      const el = root.querySelector<HTMLElement>("#pr-" + c.id)
      if (el && el.offsetTop - 200 <= root.scrollTop) cur = c.id
    }
    setActive(cur)
  }, [])

  const jump = (id: string) => {
    const root = ref.current
    const el = root?.querySelector<HTMLElement>("#pr-" + id)
    if (root && el) root.scrollTo({ top: el.offsetTop - 90, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  const phoneHref = STUDIO_PHONE ? "tel:" + STUDIO_PHONE.replace(/[^\d+]/g, "") : ""

  return (
    <div className="hs-pr" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Pricing" onScroll={onScroll}>
      <div className="hs-pr-bar">
        <button type="button" className="hs-logo hs-pr-brand" onClick={onClose} aria-label="Back to home">
          {BRAND}
        </button>
        <nav className="hs-pr-chips" aria-label="Pricing categories">
          {CATEGORIES.map((c) => (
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
        <p>Clear starting prices for every kind of work we make. Final quote depends on scope.</p>
      </header>

      {CATEGORIES.map((c) => (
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
              <TierCard key={t.name} t={t} level={Math.min(i, 2) as 0 | 1 | 2} />
            ))}
          </div>
        </section>
      ))}

      <section className="hs-pr-notes hs-pr-reveal">
        <h2 className="hs-display">Good to know</h2>
        <ol>
          {NOTES.map((n, i) => (
            <li key={n}>
              <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              {n}
            </li>
          ))}
        </ol>
      </section>

      <section className="hs-pr-contact hs-in hs-pr-reveal">
        <header className="hs-head">
          <h2 className="hs-display hs-h2">GET IN TOUCH</h2>
          <p>Have a project in mind? Let&rsquo;s talk.</p>
        </header>
        <div className="hs-people">
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={"mailto:" + email} aria-label={"Email " + email}>
              <GmailMark />
            </a>
            <h3>Gmail</h3>
            <p>Projects, quotes &amp; questions</p>
            <div className="hs-plinks">
              <a className="hs-mailto" href={"mailto:" + email}>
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
  )
}
