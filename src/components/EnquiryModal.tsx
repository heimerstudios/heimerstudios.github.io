import * as React from "react"
import { sendEnquiry } from "@/lib/hire-api"
import "./pricing.css"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export type Picked = { key: string; category: string; tier: string; price: string }
type EKey = "name" | "phone" | "email"

/* ---------- enquiry window ---------- */

export default function EnquiryModal({ picked, onRemove, onClose, email }: { picked: Picked[]; onRemove: (k: string) => void; onClose: () => void; email: string }) {
  const [v, setV] = React.useState({ name: "", phone: "", email: "", message: "", website: "" })
  const [errors, setErrors] = React.useState<Partial<Record<EKey, string>>>({})
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [sent, setSent] = React.useState(false)
  const boxRef = React.useRef<HTMLDivElement | null>(null)

  // the window owns the screen: freeze the page behind it, close on Escape
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", k)
    boxRef.current?.focus()
    return () => {
      window.removeEventListener("keydown", k)
      document.body.style.overflow = prev
    }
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

  // opens Gmail's compose window in a new tab, already filled in (works even when the computer has no mail app set up)
  const mailFallback = () => {
    const body = [
      "Name: " + v.name,
      "Phone: " + v.phone,
      "",
      "Selected packages:",
      ...(picked.length ? picked.map((p) => "- " + p.category + " / " + p.tier + " (" + p.price + ")") : ["- (none)"]),
      "",
      v.message,
    ].join("\n")
    return "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(email) + "&su=" + encodeURIComponent("Enquiry from the website") + "&body=" + encodeURIComponent(body)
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
                <a className="hs-hire-link" href={mailFallback()} target="_blank" rel="noreferrer noopener">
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

