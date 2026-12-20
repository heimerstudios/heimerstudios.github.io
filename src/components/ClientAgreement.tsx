import * as React from "react"
import { SERVICES } from "./services"
import { ScrambleText } from "./ScrambleText"
import { CLIENT_HIGHLIGHTS, COMMON_TERMS, LONG_TERMS, SHORT_TERMS } from "./client-terms"
import type { Block, Doc } from "./legal-terms"
import { CLIENT_TERMS_VERSION } from "@/lib/client-config"
import { clientApiConfigured, submitClientAgreement, type ClientSubmission } from "@/lib/client-api"
import { ADVANCE_WINDOW_DAYS, inr, scheduleFor, type EngagementType } from "@/lib/client-schedule"
import "./hire.css"
import "./client-agreement.css"

/*
 * Client Service Agreement page: pick short-term or long-term, read the terms, fill in the order, accept with a typed
 * name. The studio gets an email with the details, accepts it, and the client then has 3 Working Days to pay the advance.
 * Opened from the link  /#client-agreement  (optionally  /?plan=short  or  /?plan=long  to pre-select the type).
 * Uses the same look as the Pricing sheet and the Get Hired form (hire.css classes).
 */

const BRAND = "HEIMER STUDIOS"
const STUDIO_EMAIL = "contact.heimer.studios@gmail.com"

function StudioEmail() {
  return <a className="hs-ca-email" href={"mailto:" + STUDIO_EMAIL}>{STUDIO_EMAIL}</a>
}

// Keep formatted rupee amounts intact, and never turn a decimal into a larger fee.
function parseFee(raw: string) {
  const value = raw.trim().replace(/^₹\s*/, "")
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.0{1,2})?$/.test(value)) return NaN
  return Number(value.replaceAll(",", ""))
}

function feeError(raw: string) {
  const amount = parseFee(raw)
  if (!Number.isInteger(amount) || amount < 500 || amount > 10000000)
    return "Enter a whole rupee amount from ₹500 to ₹1,00,00,000, excluding GST."
  return undefined
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

const normaliseUrl = (s: string) => {
  const v = s.trim()
  return /^https?:\/\//i.test(v) ? v : "https://" + v
}
const isUrl = (s: string) => {
  try {
    const u = new URL(normaliseUrl(s))
    return u.hostname.includes(".") && !/\s/.test(s.trim())
  } catch {
    return false
  }
}
const todayISO = () => {
  // The order processor validates dates using the studio's calendar in India.
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date())
}

type V = {
  clientKind: "Business" | "Individual"
  legalName: string
  address: string
  gst: string
  contactName: string
  contactEmail: string
  contactPhone: string
  services: string[]
  fee: string
  quoteRef: string
  startDate: string
  brief: string
  nativeFiles: "Yes" | "No"
  generativeAi: "Allowed" | "Not allowed"
  portfolioUse: "Allowed" | "Not allowed"
  specialRequests: string
  projectName: string
  deliverables: string
  deliveryDate: string
  revisionRounds: string
  brandName: string
  monthlyScope: string
  minTermMonths: string
  signatoryName: string
  signatoryDesignation: string
  website: string
}
type Key = keyof V | "accept"
type Errors = Partial<Record<Key, string>>

const EMPTY: V = {
  clientKind: "Business",
  legalName: "",
  address: "",
  gst: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  services: [],
  fee: "",
  quoteRef: "",
  startDate: "",
  brief: "",
  nativeFiles: "No",
  generativeAi: "Allowed",
  portfolioUse: "Allowed",
  specialRequests: "",
  projectName: "",
  deliverables: "",
  deliveryDate: "",
  revisionRounds: "2",
  brandName: "",
  monthlyScope: "",
  minTermMonths: "3",
  signatoryName: "",
  signatoryDesignation: "",
  website: "",
}

function validate(type: EngagementType, v: V): Errors {
  const e: Errors = {}
  const today = todayISO()
  if (v.legalName.trim().length < 2) e.legalName = "Enter the full legal name of the business or person."
  if (v.address.trim().length < 10) e.address = "Enter the full address, with city, state and PIN code."
  if (v.gst.trim() && !GST_RE.test(v.gst.trim().toUpperCase())) e.gst = "That doesn’t look like a valid 15-character GST number. Leave it empty if you don’t have one."
  if (v.contactName.trim().length < 2) e.contactName = "Enter the name of the person who will approve work."
  if (!EMAIL_RE.test(v.contactEmail.trim())) e.contactEmail = "Enter a valid email address."
  const digits = v.contactPhone.replace(/\D/g, "")
  if (!/^[+()\-\s\d]{8,24}$/.test(v.contactPhone.trim()) || digits.length < 8) e.contactPhone = "Enter a valid phone / WhatsApp number."
  if (v.services.length === 0) e.services = "Choose at least one service."
  const invalidAmount = feeError(v.fee)
  if (invalidAmount) e.fee = invalidAmount
  if (!v.startDate) e.startDate = "Choose the date you would like work to start."
  else if (v.startDate < today) e.startDate = "The start date can’t be in the past."
  if (v.brief.trim() && !isUrl(v.brief)) e.brief = "Enter a valid link, or leave this empty."
  if (type === "short") {
    if (v.projectName.trim().length < 2) e.projectName = "Enter a name for the project."
    if (v.deliverables.trim().length < 5) e.deliverables = "Describe what you want delivered, with formats if you know them."
    if (!v.deliveryDate) e.deliveryDate = "Choose the date you need the final delivery by."
    else if (v.startDate && v.deliveryDate < v.startDate) e.deliveryDate = "The delivery date must be on or after the start date."
  } else {
    if (v.brandName.trim().length < 2) e.brandName = "Enter the brand or business name."
    if (v.monthlyScope.trim().length < 10) e.monthlyScope = "Describe what you need each month (for example: 4 reels and 8 designs)."
  }
  if (v.signatoryName.trim().length < 2) e.signatoryName = "Type your full name to sign."
  if (v.clientKind === "Business" && v.signatoryDesignation.trim().length < 2) e.signatoryDesignation = "Enter your designation (for example Director or Owner)."
  return e
}

function Field(props: { id: string; label: string; error?: string | undefined; hint?: string | undefined; optional?: boolean | undefined; className?: string | undefined; children: React.ReactNode }) {
  const description = props.error || props.hint ? props.id + "-help" : undefined
  const field = React.isValidElement<{ id?: string; "aria-describedby"?: string | undefined; "aria-invalid"?: boolean }>(props.children) && props.children.props.id === props.id
    ? React.cloneElement(props.children, { "aria-describedby": description, "aria-invalid": !!props.error })
    : props.children
  return (
    <div className={"hs-hire-field" + (props.error ? " hs-hire-bad" : "") + (props.className ? " " + props.className : "")}>
      <label htmlFor={props.id}>
        {props.label}
        {props.optional && <em> · optional</em>}
      </label>
      {field}
      {props.hint && !props.error && <small id={description}>{props.hint}</small>}
      {props.error && (
        <small id={description} className="hs-hire-err" role="alert">
          ✕ {props.error}
        </small>
      )}
    </div>
  )
}

function Choice<T extends string>(props: { legend: string; name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; hint?: string }) {
  return (
    <fieldset className="hs-hire-radio">
      <legend>{props.legend}</legend>
      {props.options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={props.name} checked={props.value === o.value} onChange={() => props.onChange(o.value)} /> {o.label}
        </label>
      ))}
      {props.hint && <small className="hs-hire-fine" style={{ width: "100%" }}>{props.hint}</small>}
    </fieldset>
  )
}

function Reader({ doc }: { doc: Doc }) {
  return (
    <article className="hs-hire-doc">
      <h4>{doc.title}</h4>
      <p className="hs-hire-docsub">{doc.subtitle}</p>
      {doc.blocks.map((b: Block, i) => {
        if (b.t === "h") return <h5 key={i}>{b.text}</h5>
        if (b.t === "p") return <p key={i}>{b.text}</p>
        if (b.t === "ul")
          return (
            <ul key={i}>
              {b.items.map((it, j) => (
                <li key={j}>{it}</li>
              ))}
            </ul>
          )
        return (
          <div className="hs-hire-tablewrap" key={i}>
            <table>
              <thead>
                <tr>
                  {b.head.map((hd) => (
                    <th key={hd} scope="col">{hd}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) => (
                      <td key={ci} data-label={b.head[ci]}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
    </article>
  )
}

type Tab = "key" | "common" | "short" | "long"

function Terms({ type, tab, setTab }: { type: EngagementType | ""; tab: Tab; setTab: (t: Tab) => void }) {
  const readerRef = React.useRef<HTMLDivElement | null>(null)
  const [prog, setProg] = React.useState(0)
  const measure = React.useCallback(() => {
    const el = readerRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    setProg(max > 4 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 1)
  }, [])
  React.useLayoutEffect(() => {
    const reader = readerRef.current
    if (!reader) return
    reader.scrollTop = 0
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(reader)
    if (reader.firstElementChild) observer.observe(reader.firstElementChild)
    return () => observer.disconnect()
  }, [tab, measure])

  const tabs: { id: Tab; label: string }[] = [
    { id: "key", label: "Key points" },
    { id: "common", label: "Master Terms" },
    { id: "short", label: "Short-term Terms" + (type === "short" ? " ✓" : "") },
    { id: "long", label: "Long-term Terms" + (type === "long" ? " ✓" : "") },
  ]
  function moveTab(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = choiceIndex(e, index, tabs.length)
    if (next === null) return
    setTab(tabs[next]!.id)
    e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus()
  }
  const doc = tab === "common" ? COMMON_TERMS : tab === "short" ? SHORT_TERMS : LONG_TERMS
  return (
    <div className="hs-ca-terms">
      <div className="hs-hire-tabs" role="tablist" aria-label="Agreement documents">
        {tabs.map((t, i) => (
          <button key={t.id} id={"ca-tab-" + t.id} type="button" role="tab" aria-selected={tab === t.id}
            aria-controls="ca-document" tabIndex={tab === t.id ? 0 : -1} onKeyDown={(e) => moveTab(e, i)}
            className={tab === t.id ? "hs-on" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="hs-hire-readerwrap">
        <div className="hs-hire-prog" aria-hidden="true">
          <i style={{ width: Math.round(prog * 100) + "%" }} />
        </div>
        <div className="hs-hire-reader" id="ca-document" role="tabpanel" aria-labelledby={"ca-tab-" + tab} ref={readerRef} onScroll={measure} tabIndex={0}>
          {tab === "key" ? (
            <div className="hs-hire-doc">
              <h4>Key points</h4>
              <p className="hs-hire-docsub">Read the Master Terms and the terms for your type of work for the full agreement.</p>
              <ul className="hs-hire-keys">
                {CLIENT_HIGHLIGHTS.map((h) => (
                  <li key={h.title}>
                    <b>{h.title}</b>
                    <span>{h.text}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="hs-hire-ghost" onClick={() => { setTab("common"); document.getElementById("ca-tab-common")?.focus() }}>
                Read the Master Terms →
              </button>
            </div>
          ) : (
            <Reader doc={doc} />
          )}
        </div>
      </div>
      <p className="hs-hire-fine">Version {CLIENT_TERMS_VERSION}. The Master Terms apply to every job. Your engagement type adds its own terms.</p>
    </div>
  )
}

function choiceIndex(e: React.KeyboardEvent, current: number, count: number) {
  let next: number
  switch (e.key) {
    case "Home": next = 0; break
    case "End": next = count - 1; break
    case "ArrowRight": case "ArrowDown": next = (current + 1) % count; break
    case "ArrowLeft": case "ArrowUp": next = (current + count - 1) % count; break
    default: return null
  }
  e.preventDefault()
  return next
}

function SectionHead({ no, title, sub }: { no: string; title: string; sub?: string }) {
  return (
    <header className="hs-ca-sechead">
      <span className="hs-ca-no" aria-hidden="true">
        {no}
      </span>
      <h2 id={"ca-s" + Number(no)} tabIndex={-1}>{title}</h2>
      {sub && <p>{sub}</p>}
    </header>
  )
}

const readPlan = (): EngagementType | "" => {
  if (typeof window === "undefined") return ""
  const p = new URLSearchParams(window.location.search).get("plan")
  return p === "short" || p === "long" ? p : ""
}

export default function ClientAgreement({ onClose }: { onClose: () => void }) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const signing = clientApiConfigured()
  const [feeBlurred, setFeeBlurred] = React.useState(false)
  const [type, setType] = React.useState<EngagementType | "">(readPlan)
  const [tab, setTab] = React.useState<Tab>(type || "key")
  const [v, setV] = React.useState<V>(EMPTY)
  const [okTerms, setOkTerms] = React.useState(false)
  const [okAuth, setOkAuth] = React.useState(false)
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [doneRef, setDoneRef] = React.useState("")
  const [touched, setTouched] = React.useState(false)

  const errors: Errors = React.useMemo(() => (tried && type ? validate(type, v) : {}), [tried, type, v])
  const fee = parseFee(v.fee)
  const invalidFee = feeError(v.fee)
  const showFeeError = errors.fee || (feeBlurred && v.fee.trim() ? invalidFee : undefined)
  const schedule = type && !invalidFee ? scheduleFor(type, fee) : []

  const change = (patch: Partial<V>) => {
    if (patch.clientKind && patch.clientKind !== v.clientKind) {
      setOkAuth(false)
      setOkTerms(false)
      patch = { ...patch, signatoryName: "", signatoryDesignation: "" }
    }
    setV((s) => ({ ...s, ...patch }))
    setTouched(true)
    setServerError("")
  }
  const text = (k: keyof V) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change({ [k]: e.target.value } as Partial<V>)
  const toggleService = (s: string) => change({ services: v.services.includes(s) ? v.services.filter((x) => x !== s) : [...v.services, s] })

  const quotes = React.useRef<Partial<Record<EngagementType, Pick<V, "fee" | "quoteRef">>>>({})
  const pickType = (t: EngagementType) => {
    if (type === t) return
    setType(t)
    setTab(t)
    setTried(false)
    setFeeBlurred(false)
    setServerError("")
    setOkTerms(false)
    setOkAuth(false)
    if (type) quotes.current[type] = { fee: v.fee, quoteRef: v.quoteRef }
    const quote = quotes.current[t] ?? { fee: "", quoteRef: "" }
    setV((s) => ({ ...s, ...quote, signatoryName: "", signatoryDesignation: "" }))
  }
  function moveChoice(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = choiceIndex(e, index, 2)
    if (next === null) return
    pickType(next === 0 ? "short" : "long")
    e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus()
  }
  function jump(id: string) {
    const target = rootRef.current?.querySelector<HTMLElement>("#" + id)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView?.({ block: "start" })
  }

  const requestClose = () => {
    if (busy || (touched && !doneRef && !window.confirm("Close this page? The details you entered will be lost."))) return
    onClose()
  }
  React.useLayoutEffect(() => {
    const dialog = dialogRef.current
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialog?.showModal?.()
    rootRef.current?.focus({ preventScroll: true })
    return () => {
      dialog?.close?.()
      document.body.style.overflow = prev
    }
  }, [])
  React.useEffect(() => {
    if (!touched || doneRef) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [touched, doneRef])

  const ready = okTerms && okAuth && v.signatoryName.trim().length >= 2

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!signing || !type || !ready || busy || doneRef) return
    setTried(true)
    setServerError("")
    const e = validate(type, v)
    if (Object.keys(e).length) {
      window.requestAnimationFrame(() => {
        const first = rootRef.current?.querySelector<HTMLElement>(".hs-hire-bad")
        first?.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true })
        first?.scrollIntoView?.({ block: "center" })
      })
      return
    }
    const short = type === "short"
    const body: ClientSubmission = {
      engagement: type,
      clientKind: v.clientKind,
      legalName: v.legalName.trim(),
      address: v.address.trim(),
      gst: v.gst.trim().toUpperCase(),
      contactName: v.contactName.trim(),
      contactEmail: v.contactEmail.trim().toLowerCase(),
      contactPhone: v.contactPhone.trim(),
      signatoryName: v.signatoryName.trim(),
      signatoryDesignation: v.clientKind === "Business" ? v.signatoryDesignation.trim() : "",
      services: v.services,
      fee: Math.round(fee),
      quoteRef: v.quoteRef.trim(),
      startDate: v.startDate,
      brief: v.brief.trim() ? normaliseUrl(v.brief) : "",
      nativeFiles: v.nativeFiles,
      generativeAi: v.generativeAi,
      portfolioUse: v.portfolioUse,
      specialRequests: v.specialRequests.trim(),
      projectName: short ? v.projectName.trim() : "",
      deliverables: short ? v.deliverables.trim() : "",
      deliveryDate: short ? v.deliveryDate : "",
      revisionRounds: short ? Number(v.revisionRounds) : 0,
      brandName: short ? "" : v.brandName.trim(),
      monthlyScope: short ? "" : v.monthlyScope.trim(),
      minTermMonths: short ? 0 : Number(v.minTermMonths),
      website: v.website,
    }
    setBusy(true)
    try {
      const r = await submitClientAgreement(body)
      if (!r.ok) setServerError(r.error)
      else if (r.data?.ref) {
        setDoneRef(r.data.ref)
        rootRef.current?.focus({ preventScroll: true })
        if (rootRef.current) rootRef.current.scrollTop = 0
      } else setServerError("No reference received. Please check with the studio before trying again.")
    } catch {
      setServerError("We couldn’t confirm your submission. Please check with the studio before trying again.")
    } finally {
      setBusy(false)
    }
  }

  const typeLabel = type === "short" ? "Short-term project" : "Long-term retainer"

  return (
    <dialog className="hs-ca-shell" ref={dialogRef} aria-label="Client Service Agreement"
      onCancel={(e) => { e.preventDefault(); requestClose() }}>
      <div className="hs-ca" ref={rootRef} tabIndex={-1}>
        <div className="hs-ca-bar">
          <button type="button" className="hs-logo hs-ca-brand" onClick={requestClose} aria-label="Back to home">
            {BRAND}
          </button>
          <button type="button" className="hs-sc-btn" onClick={requestClose}>
            Close ✕
          </button>
        </div>

        {doneRef ? (
          <div className="hs-ca-main">
            <div className="hs-hire-center hs-ca-done">
              <div className="hs-hire-tick" aria-hidden="true">✓</div>
              <h3 className="hs-hire-h">Agreement sent</h3>
              <p>Thank you, {v.contactName.trim() || "and welcome"}. We have your {type === "short" ? "project" : "retainer"} order and signed acceptance.</p>
              <div className="hs-ca-ref" aria-label="Reference number">{doneRef}</div>
              <p className="hs-hire-fine">Quote this reference if you write to us. A confirmation is on its way to {v.contactEmail.trim()}. Check spam too.</p>
              <ol className="hs-ca-next" style={{ marginTop: 26, textAlign: "left" }}>
                <li><b>We review</b>We check your order against our quote and reply by email.</li>
                <li><b>We accept</b>You get our acceptance and the invoice for your advance.</li>
                <li><b>You pay the advance</b>Within {ADVANCE_WINDOW_DAYS} Working Days of our acceptance.</li>
                <li><b>Work starts</b>As soon as the advance reaches our account.</li>
              </ol>
              <button type="button" className="hs-hire-primary" onClick={onClose}>Back to site</button>
            </div>
          </div>
        ) : (
          <>
            <header className="hs-head hs-ca-hero">
              <h1 className="hs-display" aria-label="Client Service Agreement">
                <ScrambleText text="CLIENT" reveal="intro" duration={1200} />{" "}
                <ScrambleText text="SERVICE" reveal="intro" duration={1300} />{" "}
                <ScrambleText text="AGREEMENT" reveal="intro" duration={1400} />
              </h1>
              {signing ? (
                <p>Choose your project type, review the terms, then fill in your order and sign.</p>
              ) : (
                <p className="hs-ca-notice">Online signing is currently unavailable. To sign, email the studio.<br /><StudioEmail /></p>
              )}
            </header>

            <div className="hs-ca-main" inert={busy}>
              <section className="hs-ca-sec" aria-labelledby="ca-s1">
                <SectionHead no="01" title="Choose your work" sub="One-time job or ongoing monthly work? Each has its own terms and payment steps." />
                <div className="hs-ca-types" role="radiogroup" aria-labelledby="ca-s1">
                  <button type="button" role="radio" aria-checked={type === "short"} tabIndex={type === "long" ? -1 : 0} onKeyDown={(e) => moveChoice(e, 0)} className={"hs-ca-type" + (type === "short" ? " hs-on" : "")} onClick={() => pickType("short")}>
                    <span className="hs-ca-pick" aria-hidden="true">{type === "short" ? "✓ Selected" : "+ Select"}</span>
                    <h3>Short-term project</h3>
                    <p>A single piece of work with a deadline: a video, an animation, a logo or a set of designs.</p>
                    <ul>
                      <li>Advance of 30% to 50%, the rest as work is delivered</li>
                      <li>Two revision rounds included</li>
                      <li>Pay for work done if you cancel</li>
                    </ul>
                  </button>
                  <button type="button" role="radio" aria-checked={type === "long"} tabIndex={type === "long" ? 0 : -1} onKeyDown={(e) => moveChoice(e, 1)} className={"hs-ca-type" + (type === "long" ? " hs-on" : "")} onClick={() => pickType("long")}>
                    <span className="hs-ca-pick" aria-hidden="true">{type === "long" ? "✓ Selected" : "+ Select"}</span>
                    <h3>Long-term retainer</h3>
                    <p>Ongoing monthly work for a brand: regular reels, designs, motion graphics and more.</p>
                    <ul>
                      <li>Fixed monthly fee, paid in advance</li>
                      <li>Minimum 3 months, then 30 days’ notice</li>
                      <li>Priority scheduling for your brand</li>
                    </ul>
                  </button>
                </div>
              </section>

              <section className="hs-ca-sec" aria-labelledby="ca-s2">
                <SectionHead no="02" title="Read the terms" sub="The Master Terms apply to everything. Your engagement type adds its own terms." />
                {type && <button className="hs-ca-jump" type="button" onClick={() => jump("ca-s3")}>{signing ? "Go to your details" : "Go to order preview"} ↓</button>}
                <Terms type={type} tab={tab} setTab={setTab} />
              </section>

              {!type ? (
                <button className="hs-ca-jump" type="button" onClick={() => jump("ca-s1")}>↑ Choose your type of work to continue</button>
              ) : (
                <form className="hs-ca-form" onSubmit={submit} noValidate>
                  <section className="hs-ca-sec" aria-labelledby="ca-s3" style={{ paddingBottom: 0 }}>
                    <SectionHead no="03" title={signing ? "Your details" : "Order preview"}
                      sub={typeLabel + (signing ? ". Check that your order matches the quote we sent you." : ". Try your quoted fee to see the payment schedule. Nothing you enter here is saved or sent.")} />

                    {signing && <fieldset className="hs-ca-group">
                      <legend>About you</legend>
                      <div className="hs-hire-grid">
                        <Field id="ca-kind" label="You are">
                          <select id="ca-kind" value={v.clientKind} onChange={text("clientKind")}>
                            <option value="Business">A business or organisation</option>
                            <option value="Individual">An individual</option>
                          </select>
                        </Field>
                        <Field id="ca-name" label={v.clientKind === "Business" ? "Legal business name" : "Full legal name"} error={errors.legalName}>
                          <input id="ca-name" autoComplete={v.clientKind === "Business" ? "organization" : "name"} value={v.legalName} onChange={text("legalName")} maxLength={120} />
                        </Field>
                        <Field id="ca-addr" label="Address" error={errors.address} className="hs-ca-full" hint="Used on invoices. Include city, state and PIN code.">
                          <textarea id="ca-addr" rows={3} autoComplete="street-address" value={v.address} onChange={text("address")} maxLength={400} />
                        </Field>
                        <Field id="ca-gst" label="GST number" optional error={errors.gst} hint="If you have one, we add it to your invoices.">
                          <input id="ca-gst" value={v.gst} onChange={text("gst")} maxLength={15} autoCapitalize="characters" />
                        </Field>
                        <Field id="ca-cname" label="Contact person (approves our work)" error={errors.contactName}>
                          <input id="ca-cname" autoComplete="name" value={v.contactName} onChange={text("contactName")} maxLength={80} />
                        </Field>
                        <Field id="ca-email" label="Contact email" error={errors.contactEmail} hint="We send the invoice and updates here.">
                          <input id="ca-email" type="email" autoComplete="email" value={v.contactEmail} onChange={text("contactEmail")} maxLength={120} />
                        </Field>
                        <Field id="ca-phone" label="Phone / WhatsApp number" error={errors.contactPhone}>
                          <input id="ca-phone" type="tel" autoComplete="tel" value={v.contactPhone} onChange={text("contactPhone")} maxLength={24} />
                        </Field>
                      </div>
                    </fieldset>}

                    <fieldset className="hs-ca-group">
                      <legend>{type === "short" ? "Your project" : "Your retainer"}</legend>
                      <div className="hs-hire-grid">
                        {type === "short" ? (
                          <>
                            <Field id="ca-proj" label="Project name" error={errors.projectName}>
                              <input id="ca-proj" value={v.projectName} onChange={text("projectName")} maxLength={120} />
                            </Field>
                            <Field id="ca-rounds" label="Revision rounds in our quote">
                              <select id="ca-rounds" value={v.revisionRounds} onChange={text("revisionRounds")}>
                                {[2, 3, 4, 5].map((n) => (
                                  <option key={n} value={n}>{n} rounds{n === 2 ? " (standard)" : ""}</option>
                                ))}
                              </select>
                            </Field>
                            <Field id="ca-deliv" label="What you want delivered" error={errors.deliverables} className="hs-ca-full" hint="For example: 1 promo video, 60 seconds, 1080p MP4.">
                              <textarea id="ca-deliv" rows={3} value={v.deliverables} onChange={text("deliverables")} maxLength={800} />
                            </Field>
                          </>
                        ) : (
                          <>
                            <Field id="ca-brand" label="Brand or business name" error={errors.brandName}>
                              <input id="ca-brand" value={v.brandName} onChange={text("brandName")} maxLength={120} />
                            </Field>
                            <Field id="ca-term" label="Minimum term">
                              <select id="ca-term" value={v.minTermMonths} onChange={text("minTermMonths")}>
                                <option value="3">3 months (standard)</option>
                                <option value="6">6 months</option>
                                <option value="12">12 months</option>
                              </select>
                            </Field>
                            <Field id="ca-scope" label="What you need each month" error={errors.monthlyScope} className="hs-ca-full" hint="For example: 4 reels, 8 social designs and 1 explainer animation.">
                              <textarea id="ca-scope" rows={3} value={v.monthlyScope} onChange={text("monthlyScope")} maxLength={800} />
                            </Field>
                          </>
                        )}

                        <div className={"hs-hire-field hs-ca-full hs-ca-chipsbox" + (errors.services ? " hs-hire-bad" : "")} role="group" aria-labelledby="ca-svc-l">
                          <label id="ca-svc-l">Services</label>
                          <div className="hs-ca-chips">
                            {SERVICES.map((s) => (
                              <button key={s.title} type="button" aria-pressed={v.services.includes(s.title)} onClick={() => toggleService(s.title)}>
                                {s.title}
                              </button>
                            ))}
                          </div>
                          {errors.services && <small className="hs-hire-err" role="alert">✕ {errors.services}</small>}
                        </div>

                        <Field id="ca-fee" label={type === "short" ? "Project fee from our quote" : "Monthly fee from our quote"} error={showFeeError} hint="In rupees, excluding GST. We check it against our quote before accepting.">
                          <div className="hs-ca-money">
                            <span aria-hidden="true">₹</span>
                            <input id="ca-fee" inputMode="numeric" value={v.fee} onChange={text("fee")} onBlur={() => setFeeBlurred(true)}
                              aria-describedby="ca-fee-help" aria-invalid={!!showFeeError} />
                          </div>
                        </Field>
                        <Field id="ca-quote" label="Quote reference" optional hint="If our quote had a number or date.">
                          <input id="ca-quote" value={v.quoteRef} onChange={text("quoteRef")} maxLength={60} />
                        </Field>
                        <Field id="ca-start" label="Preferred start date" error={errors.startDate} hint="Work starts after your advance reaches us.">
                          <input id="ca-start" type="date" min={todayISO()} value={v.startDate} onChange={text("startDate")} />
                        </Field>
                        {type === "short" && (
                          <Field id="ca-end" label="Final delivery needed by" error={errors.deliveryDate}>
                            <input id="ca-end" type="date" min={v.startDate || todayISO()} value={v.deliveryDate} onChange={text("deliveryDate")} />
                          </Field>
                        )}
                        <Field id="ca-brief" label="Brief or reference link" optional error={errors.brief} hint="A Drive, Notion or Docs link with your brief.">
                          <input id="ca-brief" inputMode="url" placeholder="https://" value={v.brief} onChange={text("brief")} maxLength={300} />
                        </Field>
                      </div>
                    </fieldset>

                    <fieldset className="hs-ca-group">
                      <legend>Options</legend>
                      <Choice
                        legend="Do you want the native project files?"
                        name="ca-native"
                        value={v.nativeFiles}
                        onChange={(x) => change({ nativeFiles: x })}
                        options={[{ value: "No", label: "No, final files only" }, { value: "Yes", label: "Yes, include project files" }]}
                        hint="Project files are included only if you choose yes, and may carry an extra fee (Clause 9.3)."
                      />
                      <Choice
                        legend="Can we use AI-assisted tools?"
                        name="ca-ai"
                        value={v.generativeAi}
                        onChange={(x) => change({ generativeAi: x })}
                        options={[{ value: "Allowed", label: "Allowed" }, { value: "Not allowed", label: "Not allowed" }]}
                        hint="We use them for ideas, previews and cleanup. Choose “Not allowed” and no generative AI goes into your deliverables (Clause 10.2)."
                      />
                      <Choice
                        legend="Can we show the finished work in our portfolio?"
                        name="ca-port"
                        value={v.portfolioUse}
                        onChange={(x) => change({ portfolioUse: x })}
                        options={[{ value: "Allowed", label: "Allowed, after you release it" }, { value: "Not allowed", label: "Keep it private" }]}
                        hint="Keeping work private can carry a confidentiality premium (Clause 11.2)."
                      />
                      <Field id="ca-special" label="Anything else we should know" optional className="" >
                        <textarea id="ca-special" rows={3} value={v.specialRequests} onChange={text("specialRequests")} maxLength={800} />
                      </Field>
                    </fieldset>
                  </section>

                  <section className="hs-ca-sec" aria-labelledby="ca-s4" style={{ paddingTop: 10 }}>
                    <SectionHead no="04" title="Payment and next steps" sub={"Amounts exclude GST. Your advance is due within " + ADVANCE_WINDOW_DAYS + " Working Days after we accept your order."} />
                    {schedule.length > 0 ? (
                      <div className="hs-ca-sched hs-ca-tablewrap">
                        <table>
                          <thead>
                            <tr><th scope="col">Payment</th><th scope="col">Amount</th><th scope="col">When</th></tr>
                          </thead>
                          <tbody>
                            {schedule.map((s) => (
                              <tr key={s.label}>
                                <td data-label="Payment">{s.label}{type === "short" ? " · " + s.percent + "%" : ""}</td>
                                <td data-label="Amount">{inr(s.amount)}</td>
                                <td data-label="When">{s.when}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="hs-hire-note" style={{ marginTop: 0 }}>{v.fee.trim() ? invalidFee : "Enter your fee above to see your payment schedule."}</p>
                    )}
                    <ol className="hs-ca-next" style={{ marginTop: 22 }}>
                      <li><b>{signing ? "You send this" : "Contact the studio"}</b>{signing ? "Signed with your typed name." : "Email us to arrange signing."}</li>
                      <li><b>We review and accept</b>We check it against our quote and reply by email.</li>
                      <li><b>You pay the advance</b>Within {ADVANCE_WINDOW_DAYS} Working Days of our acceptance.</li>
                      <li><b>Work starts</b>As soon as the advance reaches our account.</li>
                    </ol>
                  </section>

                  {signing ? <section className="hs-ca-sec" aria-labelledby="ca-s5" style={{ paddingTop: 10 }}>
                    <SectionHead no="05" title="Accept and sign" />
                    <div className="hs-ca-accept">
                      <div className="hs-hire-checks">
                        <label className="hs-hire-check">
                          <input type="checkbox" checked={okTerms} onChange={(e) => { setOkTerms(e.target.checked); setTouched(true) }} />
                          <span>
                            I have read and accept the Client Service Agreement (Version {CLIENT_TERMS_VERSION}): the{" "}
                            <button type="button" className="hs-hire-link" onClick={() => { setTab("common"); jump("ca-tab-common") }}>Master Terms</button>{" "}
                            and the {type === "short" ? "Short-term" : "Long-term"} Terms.
                          </span>
                        </label>
                        <label className="hs-hire-check">
                          <input type="checkbox" checked={okAuth} onChange={(e) => { setOkAuth(e.target.checked); setTouched(true) }} />
                          <span>
                            {v.clientKind === "Business" ? "I am authorised to sign for this business, and the details above are correct." : "I am 18 or older, and the details above are correct."}
                          </span>
                        </label>
                      </div>
                      <div className="hs-hire-sign">
                        <Field id="ca-sig" label="Type your full name as your e-signature" error={errors.signatoryName}>
                          <input id="ca-sig" autoComplete="name" value={v.signatoryName} onChange={text("signatoryName")} maxLength={80} placeholder={v.contactName} />
                        </Field>
                        {v.clientKind === "Business" && (
                          <Field id="ca-desig" label="Your designation" error={errors.signatoryDesignation}>
                            <input id="ca-desig" value={v.signatoryDesignation} onChange={text("signatoryDesignation")} maxLength={80} placeholder="Director, Owner, Marketing Head…" />
                          </Field>
                        )}
                        <button type="submit" className="hs-hire-primary" disabled={!ready || busy}>
                          {busy ? "Sending…" : "Sign & send to Heimer Studios"}
                        </button>
                      </div>
                    </div>

                    {/* honeypot: real people never see or fill this */}
                    <div className="hs-hire-hp" aria-hidden="true">
                      <label htmlFor="ca-web">Website</label>
                      <input id="ca-web" tabIndex={-1} autoComplete="off" value={v.website} onChange={text("website")} />
                    </div>

                    {tried && Object.keys(errors).length > 0 && (
                      <p className="hs-hire-block" role="alert">Some details need your attention. They are marked above.</p>
                    )}
                    {serverError && <p className="hs-hire-block" role="alert">{serverError}</p>}
                    <p className="hs-hire-fine">Your acceptance is recorded with the date, time and browser details. We reply to {v.contactEmail.trim() || "your email"} from contact.heimer.studios@gmail.com.</p>
                  </section> : (
                    <div className="hs-ca-contact">
                      <p>Ready to arrange signing? Email the studio with your quote reference.</p>
                      <StudioEmail />
                    </div>
                  )}
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
