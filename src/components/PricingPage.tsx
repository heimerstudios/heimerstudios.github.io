import * as React from "react"
import { ScrambleText } from "./ScrambleText"
import { GmailMark, PhoneMark } from "./BrandMarks"
import { CATEGORIES, NOTE_GROUPS, STUDIO_PHONE, priceLabel, type Tier } from "./pricing-data"
import { sendEnquiry } from "@/lib/hire-api"
import "./pricing.css"

const BRAND = "HEIMER STUDIOS"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Picked = { key: string; category: string; tier: string; price: string }
type EKey = "name" | "phone" | "email"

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
        {t.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </article>
  )
}

/* ---------- enquiry window ---------- */

function EnquiryModal({ picked, onRemove, onClose, email }: { picked: Picked[]; onRemove: (k: string) => void; onClose: () => void; email: string }) {
  const [v, setV] = React.useState({ name: "", phone: "", email: "", message: "", website: "" })
  const [errors, setErrors] = React.useState<Partial<Record<EKey, string>>>({})
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [sent, setSent] = React.useState(false)
  const boxRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    boxRef.current?.focus()
    return () => window.removeEventListener("keydown", k)
  }, [onClose])

  const check = (x: typeof v) => {
    const e: Partial<Record<EKey, string>> = {}
    if (x.name.trim().length < 2) e.name = "Please enter your name."
    if (!/^[+()\-\s\d]{8,20}$/.test(x.phone.trim()) || x.phone.replace(/\D/g, "").length < 8) e.phone = "Enter a valid phone number."
    if (!EMAIL_RE.test(x.email.trim())) e.email = "Enter a valid email so we can reply."
    return e
  }
  const set = (k: keyof typeof v) => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...v, [k]: ev.target.value }
    setV(next)
    if (tried) setErrors(check(next))
  }

  const mailtoFallback = () => {
    const body = [
      "Name: " + v.name,
      "Phone: " + v.phone,
      "",
      "Selected packages:",
      ...(picked.length ? picked.map((p) => "- " + p.category + " / " + p.tier + " (" + p.price + ")") : ["- (none)"]),
      "",
      v.message,
    ].join("\n")
    return "mailto:" + email + "?subject=" + encodeURIComponent("Pricing enquiry") + "&body=" + encodeURIComponent(body)
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setTried(true)
    setServerError("")
    const e = check(v)
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const r = await sendEnquiry({
      name: v.name.trim(),
      phone: v.phone.trim(),
      email: v.email.trim().toLowerCase(),
      message: v.message.trim(),
      items: picked.map((p) => ({ category: p.category, tier: p.tier, price: p.price })),
      website: v.website,
    })
    setBusy(false)
    if (r.ok) setSent(true)
    else setServerError(r.error)
  }

  return (
    <div className="hs-pr-eback">
      <div className="hs-pr-ebox" ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Send an enquiry">
        <button type="button" className="hs-hire-x" onClick={onClose} aria-label="Close">
          ✕
        </button>
        {sent ? (
          <div className="hs-hire-center">
            <div className="hs-hire-tick" aria-hidden="true">
              ✓
            </div>
            <h3 className="hs-hire-h">Enquiry sent!</h3>
            <p>Thanks, {v.name.trim()}. We have your details and will get back to you soon.</p>
            <button type="button" className="hs-hire-primary" onClick={onClose}>
              Back to pricing
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h3 className="hs-hire-h hs-pr-eh">Send an enquiry</h3>
            <p className="hs-hire-lead">Tell us who you are and which packages you like. It goes straight to our contact inbox.</p>

            <div className="hs-pr-sel">
              <span className="hs-pr-sellabel">Selected packages</span>
              {picked.length === 0 ? (
                <p className="hs-pr-selnone">Nothing selected yet. Close this window and tap any pricing card to select it, or just write your requirement below.</p>
              ) : (
                <ul>
                  {picked.map((p) => (
                    <li key={p.key}>
                      <span>
                        <b>{p.category}</b>
                        <em>
                          {p.tier} · {p.price}
                        </em>
                      </span>
                      <button type="button" onClick={() => onRemove(p.key)} aria-label={"Remove " + p.category + " " + p.tier}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="hs-hire-grid">
              <div className={"hs-hire-field" + (errors.name ? " hs-hire-bad" : "")}>
                <label htmlFor="pe-name">Your name</label>
                <input id="pe-name" autoComplete="name" value={v.name} onChange={set("name")} maxLength={80} />
                {errors.name && (
                  <small className="hs-hire-err" role="alert">
                    ✕ {errors.name}
                  </small>
                )}
              </div>
              <div className={"hs-hire-field" + (errors.phone ? " hs-hire-bad" : "")}>
                <label htmlFor="pe-phone">Phone number</label>
                <input id="pe-phone" type="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} maxLength={24} />
                {errors.phone && (
                  <small className="hs-hire-err" role="alert">
                    ✕ {errors.phone}
                  </small>
                )}
              </div>
            </div>
            <div className={"hs-hire-field" + (errors.email ? " hs-hire-bad" : "")}>
              <label htmlFor="pe-email">Your email</label>
              <input id="pe-email" type="email" autoComplete="email" value={v.email} onChange={set("email")} maxLength={120} />
              {errors.email && (
                <small className="hs-hire-err" role="alert">
                  ✕ {errors.email}
                </small>
              )}
            </div>
            <div className="hs-hire-field" style={{ marginTop: 14 }}>
              <label htmlFor="pe-msg">
                Message <em>· optional</em>
              </label>
              <textarea id="pe-msg" rows={3} value={v.message} onChange={set("message")} maxLength={1200} placeholder="Tell us about your project, timeline or footage." />
            </div>
            <div className="hs-hire-hp" aria-hidden="true">
              <label htmlFor="pe-web">Website</label>
              <input id="pe-web" tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
            </div>

            {serverError && (
              <p className="hs-hire-block" role="alert">
                {serverError}{" "}
                <a className="hs-hire-link" href={mailtoFallback()}>
                  Email us directly instead
                </a>
              </p>
            )}
            <button type="submit" className="hs-hire-primary" disabled={busy}>
              {busy ? "Sending…" : "Send"}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

/* ---------- page ---------- */

export default function PricingPage({ email, onClose }: { email: string; onClose: () => void }) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [active, setActive] = React.useState(CATEGORIES[0]?.id ?? "")
  const [selected, setSelected] = React.useState<string[]>([])
  const [enqOpen, setEnqOpen] = React.useState(false)
  const enqRef = React.useRef(false)
  enqRef.current = enqOpen

  // everything that is picked, in page order, so the enquiry lists it sensibly
  const picked: Picked[] = React.useMemo(() => {
    const out: Picked[] = []
    for (const c of CATEGORIES)
      c.tiers.forEach((t, i) => {
        const key = c.id + ":" + i
        if (selected.includes(key)) out.push({ key, category: c.title, tier: t.name, price: priceLabel(t) })
      })
    return out
  }, [selected])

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
  const openEnq = (e: React.MouseEvent) => {
    e.preventDefault()
    setEnqOpen(true)
  }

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
        <p>Clear starting prices for every kind of work we make. Tap the cards you like, then send us an enquiry. Final quote depends on scope.</p>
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
              <TierCard key={t.name} t={t} level={Math.min(i, 2) as 0 | 1 | 2} on={selected.includes(c.id + ":" + i)} onToggle={() => toggle(c.id + ":" + i)} />
            ))}
          </div>
        </section>
      ))}

      <section className="hs-pr-notes hs-pr-reveal">
        <h2 className="hs-display">
          <ScrambleText text="GOOD TO KNOW" duration={1200} />
        </h2>
        <div className="hs-pr-ngrid">
          {NOTE_GROUPS.map((g) => (
            <div className="hs-pr-ngroup" key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.points.map((p) => (
                  <li key={p}>{p}</li>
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
