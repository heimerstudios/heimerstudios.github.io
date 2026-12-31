import * as React from "react"
import { SERVICES } from "./services"
import { site, type Catalog } from "../content/catalog"
import { priceLabel } from "./pricing-data"
import { ScrambleText } from "./ScrambleText"
import { CLIENT_HIGHLIGHTS, COMMON_TERMS, LONG_TERMS, SHORT_TERMS } from "./client-terms"
import { AgreementReader } from "./AgreementReader"
import { CLIENT_TERMS_VERSION } from "@/lib/client-config"
import { clientApiConfigured, requestClientCode, submitClientAgreement, type ClientSubmission } from "@/lib/client-api"
import { ADVANCE_WINDOW_DAYS, inr, scheduleFor, type EngagementType } from "@/lib/client-schedule"
import { readOffer, submitOffer, type ClientOffer } from "@/lib/client-offer"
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
  if (!Number.isInteger(amount) || amount < 400 || amount > 10000000)
    return "Enter a whole rupee amount from ₹400 to ₹1,00,00,000, excluding GST."
  return undefined
}
const EMAIL_RE = /^[a-z0-9_+.%'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i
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
  extraRate: string
  turnaround: string
  responseTime: string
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
  extraRate: "",
  turnaround: "",
  responseTime: "",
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
  if (!EMAIL_RE.test(v.contactEmail.trim()) || /\.\.|^\.|\.@/.test(v.contactEmail.trim())) e.contactEmail = "Enter a valid email address."
  const digits = v.contactPhone.replace(/\D/g, "")
  if (!/^[+()\-\s\d]{8,24}$/.test(v.contactPhone.trim()) || digits.length < 8) e.contactPhone = "Enter a valid phone / WhatsApp number."
  if (v.services.length === 0) e.services = "Choose at least one service."
  const invalidAmount = feeError(v.fee)
  if (invalidAmount) e.fee = invalidAmount
  if (!v.startDate) e.startDate = "Choose the date you would like work to start."
  else if (v.startDate < today) e.startDate = "The start date can’t be in the past."
  if (v.brief.trim() && (!isUrl(v.brief) || normaliseUrl(v.brief).length > 300)) e.brief = "Enter a valid link, or leave this empty."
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

type Tab = "key" | "common" | "short" | "long"

function Terms({ type, tab, setTab }: { type: EngagementType | ""; tab: Tab; setTab: (t: Tab) => void }) {
  return <AgreementReader<Tab> prefix="ca" active={tab} select={setTab} version={CLIENT_TERMS_VERSION}
    points={clientApiConfigured() ? CLIENT_HIGHLIGHTS.map(p => p.title === "Written acceptance" ? {
      ...p, text: "Verify your email and sign the order request. A booking requires our written acceptance. Indian law applies, with the dispute process in Clause 22.",
    } : p) : CLIENT_HIGHLIGHTS} tabs={[
      { id: "key", label: "Key points" },
      { id: "common", label: "Master terms", doc: COMMON_TERMS },
      { id: "short", label: "Short-term" + (type === "short" ? " ✓" : ""), doc: SHORT_TERMS },
      { id: "long", label: "Retainer" + (type === "long" ? " ✓" : ""), doc: LONG_TERMS },
    ]} />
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

function PackageRates({ catalog }: { catalog: Catalog }) {
  return (
    <details className="hs-ca-rates">
      <summary>Package rates and additional charges</summary>
      <p>Indicative rates before applicable GST. The written order confirms scope, units, fees and included files. Later price changes do not affect accepted orders.</p>
      {catalog.pricing.map(category => (
        <div key={category.id}>
          <h4>{category.title}</h4>
          <dl>
            {category.tiers.map((tier, i) => (
              <div key={i}><dt>{tier.name}</dt><dd>{priceLabel(tier)}</dd></div>
            ))}
          </dl>
        </div>
      ))}
      <h4>Additional charges</h4>
      <p>Extra revision rounds follow the quote, or 15% of the affected deliverable’s fee per round. Rush work adds 25% of affected fees. We confirm charges in writing first.</p>
      <p>Restart after a pause may cost up to 10% of unpaid fees. Keeping finished work out of the studio portfolio may cost up to 20% by agreement. Overdue amounts carry 1.5% per month calculated daily under Clause 5.4.</p>
      {catalog.notes.find(n => n.title === "Web Development")?.points.map((point, i) => <p key={i}>{point}</p>)}
    </details>
  )
}

type ClientProps = { onClose: () => void; catalog?: Catalog; invitation?: string | null }
export default function ClientAgreement(props: ClientProps) {
  const token = props.invitation
  const [offer,setOffer]=React.useState<ClientOffer|null>(null)
  const [problem,setProblem]=React.useState("")
  React.useEffect(()=>{
    if(token==null)return
    let active=true
    void readOffer(token).then(result=>{
      if(!active)return
      if(result.ok)setOffer(result.data)
      else setProblem(result.error)
    })
    return ()=>{active=false}
  },[token])
  if(token!=null&&!offer)return <div className="hs-ca-wait" role="dialog" aria-label="Client agreement">
    <div><h2>Heimer Studios</h2>
    <p role={problem?"alert":"status"}>{problem||"Opening your agreement…"}</p>
    {problem&&<StudioEmail/>}
    <button type="button" onClick={props.onClose}>Back to site</button></div>
  </div>
  return <OrderForm {...props} offer={offer}/>
}

function OrderForm({ onClose, catalog = site, invitation, offer }: ClientProps & {offer:ClientOffer|null}) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const dialogRef = React.useRef<HTMLDialogElement>(null)
  const signing = clientApiConfigured()
  const [feeBlurred, setFeeBlurred] = React.useState(false)
  const [type, setType] = React.useState<EngagementType | "">(()=>offer?.type ?? readPlan())
  const [tab, setTab] = React.useState<Tab>(type || "key")
  const [v, setV] = React.useState<V>(()=>offer?{
    ...EMPTY, fee:String(offer.fee), services:[offer.service], quoteRef:offer.reference,
    monthlyScope:offer.type==="long"?offer.scope:"",deliverables:offer.type==="short"?offer.scope:"",
    projectName:offer.project, specialRequests:offer.special,revisionRounds:String(offer.rounds),
  }:EMPTY)
  const [okTerms, setOkTerms] = React.useState(false)
  const [okAuth, setOkAuth] = React.useState(false)
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [doneRef, setDoneRef] = React.useState("")
  const [challenge, setChallenge] = React.useState("")
  const [code, setCode] = React.useState("")
  const [copySent, setCopySent] = React.useState(false)
  const [resendIn, setResendIn] = React.useState(0)
  const verification = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (resendIn <= 0 || doneRef) return
    const timer = window.setTimeout(() => setResendIn(t => Math.max(0, t - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn, doneRef])
  const [touched, setTouched] = React.useState(false)

  const errors: Errors = React.useMemo(() => (tried && type ? validate(type, v) : {}), [tried, type, v])
  const fee = parseFee(v.fee)
  const invalidFee = feeError(v.fee)
  const showFeeError = errors.fee || (feeBlurred && v.fee.trim() ? invalidFee : undefined)
  const schedule = type && !invalidFee ? scheduleFor(type, fee) : []

  const change = (patch: Partial<V>) => {
    if (patch.contactEmail !== undefined && patch.contactEmail !== v.contactEmail) {
      setChallenge("")
      setCode("")
      setResendIn(0)
    }
    if (patch.clientKind && patch.clientKind !== v.clientKind) {
      setOkAuth(false)
      setOkTerms(false)
      patch = { ...patch, signatoryName: "", signatoryDesignation: "" }
    }
    setV((s) => ({ ...s, ...patch }))
    if (signing) setTouched(true)
    setServerError("")
  }
  const text = (k: keyof V) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change({ [k]: e.target.value } as Partial<V>)
  const toggleService = (s: string) => change({ services: v.services.includes(s) ? v.services.filter((x) => x !== s) : [...v.services, s] })

  const quotes = React.useRef<Partial<Record<EngagementType, Pick<V, "fee" | "quoteRef" | "revisionRounds" | "extraRate" | "turnaround" | "responseTime">>>>({})
  const pickType = (t: EngagementType) => {
    if (type === t) return
    setType(t)
    setCode("")
    setTab(t)
    setTried(false)
    setFeeBlurred(false)
    setServerError("")
    setOkTerms(false)
    setOkAuth(false)
    if (type) quotes.current[type] = { fee: v.fee, quoteRef: v.quoteRef, revisionRounds: v.revisionRounds, extraRate: v.extraRate, turnaround: v.turnaround, responseTime: v.responseTime }
    const quote = quotes.current[t] ?? { fee: "", quoteRef: "", revisionRounds: "2", extraRate: "", turnaround: "", responseTime: "" }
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

  const sendCode = async () => {
    if (busy || resendIn > 0 || !signing) return
    setServerError("")
    setBusy(true)
    try {
      const result = await requestClientCode(v.contactEmail.trim().toLowerCase(), v.website)
      if (!result.ok) setServerError(result.error)
      else if (result.data?.challenge) {
        setChallenge(result.data.challenge)
        setCode("")
        setResendIn(60)
        window.requestAnimationFrame(() => verification.current?.focus())
      } else setServerError("We could not send a code. Please try again or email the studio.")
    } catch {
      setServerError("We could not send a code. Please try again or email the studio.")
    } finally { setBusy(false) }
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!signing || !type || !ready || busy || doneRef) return
    setTried(true)
    setServerError("")
    const e = validate(type, v)
    if (Object.keys(e).length) {
      window.requestAnimationFrame(() => {
        const first = rootRef.current?.querySelector<HTMLElement>(".hs-hire-bad")
        const group = first?.closest("details")
        if (group) group.open = true
        first?.querySelector<HTMLElement>("input, select, textarea, button")?.focus({ preventScroll: true })
        first?.scrollIntoView?.({ block: "center" })
      })
      return
    }
    if (!challenge) return sendCode()
    if (!/^\d{6}$/.test(code)) {
      setServerError("Enter the six-digit code from your email.")
      verification.current?.focus()
      return
    }
    const short = type === "short"
    const body: ClientSubmission = {
      challenge, code, termsAccepted: okTerms, authorityConfirmed: okAuth,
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
      revisionRounds: Number(v.revisionRounds),
      extraRate: v.extraRate.trim(),
      turnaround: short ? "" : v.turnaround.trim(),
      responseTime: short ? "" : v.responseTime.trim(),
      brandName: short ? "" : v.brandName.trim(),
      monthlyScope: short ? "" : v.monthlyScope.trim(),
      minTermMonths: short ? 0 : Number(v.minTermMonths),
      website: v.website,
    }
    setBusy(true)
    try {
      const r = invitation && offer ? await submitOffer(invitation,body) : await submitClientAgreement(body)
      if (!r.ok) setServerError(r.error)
      else if (r.data?.ref) {
        setCopySent(r.data.copySent)
        setCode("")
        setChallenge("")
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
          {!doneRef && <nav className="hs-ca-jumps" aria-label="Agreement sections">
            <button type="button" onClick={() => jump("ca-s1")}>Project</button>
            <button type="button" onClick={() => jump("ca-s2")}>Terms</button>
            {type && <button type="button" onClick={() => jump("ca-s3")}>{signing ? "Details" : "Preview"}</button>}
          </nav>}
          <button type="button" className="hs-sc-btn" onClick={requestClose} aria-label="Close agreement">
            Close ✕
          </button>
        </div>

        {doneRef ? (
          <div className="hs-ca-main">
            <div className="hs-hire-center hs-ca-done">
              <div className="hs-hire-tick" aria-hidden="true">✓</div>
              <h3 className="hs-hire-h">Agreement sent</h3>
              <p>Thank you, {v.contactName.trim() || "and welcome"}. We have your {type === "short" ? "project" : "retainer"} order and acceptance record.</p>
              <div className="hs-ca-ref" aria-label="Reference number">{doneRef}</div>
              <p className="hs-hire-fine">{copySent ? <>We sent your details and the applicable terms to {v.contactEmail.trim()}. Check your spam folder too.</> : <>Your order is saved. The email copy is pending. Please keep this reference and contact the studio if it doesn't arrive. Do not resubmit.</>}</p>
              <ol className="hs-ca-next" style={{ marginTop: 26, textAlign: "left" }}>
                <li><b>We review</b>We check your order against our quote and reply by email.</li>
                <li><b>If approved</b>We’ll email written acceptance and send your invoice separately.</li>
                <li><b>You pay the advance</b>Within {ADVANCE_WINDOW_DAYS} Working Days of our acceptance.</li>
                <li><b>Work starts</b>On the booked date after acceptance, cleared advance and complete materials.</li>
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
                <p>{offer ? "Review your studio quote and the terms below, then complete your details and verify your email to sign." : "Choose your project type, review the terms, then fill in your details, verify your email and sign."}</p>
              ) : (
                <p className="hs-ca-notice">Online signing is currently unavailable. To sign, email the studio. <StudioEmail /></p>
              )}
            </header>

            <div className="hs-ca-main" inert={busy}>
              <section className="hs-ca-sec" aria-labelledby="ca-s1">
                {offer ? <>
                  <SectionHead no="01" title="Your agreement" />
                  <div className="hs-ca-offer">
                    <div className="hs-ca-offer-id">{typeLabel} · {offer.reference}</div>
                    <h3>{offer.project || "Monthly scope"}</h3>
                    <p>{offer.scope}</p>
                    <div className="hs-ca-offer-fee">
                      <strong>{inr(offer.fee)}</strong> {offer.type==="long"?"first month":"project fee"} · before applicable GST
                    </div>
                    {offer.special && <><h3>Order-specific terms</h3><p>{offer.special}</p></>}
                    <small>{offer.type==="long"?"Standard 3-month minimum term · ":""}{offer.rounds} revision rounds per deliverable</small>
                  </div>
                </> : <>
                <SectionHead no="01" title="Choose your work" />
                <div className="hs-ca-types" role="radiogroup" aria-labelledby="ca-s1">
                  <button type="button" role="radio" aria-checked={type === "short"} tabIndex={type === "long" ? -1 : 0} onKeyDown={(e) => moveChoice(e, 0)} className={"hs-ca-type" + (type === "short" ? " hs-on" : "")} onClick={() => pickType("short")}>
                    <span className="hs-ca-pick" aria-hidden="true">{type === "short" ? "✓" : ""}</span>
                    <h3>Short-term project</h3>
                    <p>One project with a delivery date.</p>
                    <span className="hs-ca-basis">30–50% advance</span>
                  </button>
                  <button type="button" role="radio" aria-checked={type === "long"} tabIndex={type === "long" ? 0 : -1} onKeyDown={(e) => moveChoice(e, 1)} className={"hs-ca-type" + (type === "long" ? " hs-on" : "")} onClick={() => pickType("long")}>
                    <span className="hs-ca-pick" aria-hidden="true">{type === "long" ? "✓" : ""}</span>
                    <h3>Long-term retainer</h3>
                    <p>Ongoing work with a monthly scope.</p>
                    <span className="hs-ca-basis">Monthly in advance</span>
                  </button>
                </div>
                </>}
              </section>

              <section className="hs-ca-sec" aria-labelledby="ca-s2">
                <SectionHead no="02" title="Read the terms" sub="Read the master terms together with your project or retainer terms." />
                {type && <button className="hs-ca-jump" type="button" onClick={() => jump("ca-s3")}>{signing ? "Go to your details" : "Preview payments"} ↓</button>}
                <Terms type={type} tab={tab} setTab={setTab} />
                {!offer && <PackageRates catalog={catalog} />}
              </section>

              {!type ? (
                <button className="hs-ca-jump" type="button" onClick={() => jump("ca-s1")}>↑ Choose your type of work to continue</button>
              ) : (
                <form className="hs-ca-form" onSubmit={submit} noValidate>
                  <section className="hs-ca-sec" aria-labelledby="ca-s3" style={{ paddingBottom: 0 }}>
                    <SectionHead no="03" title={signing ? "Your details" : "Order preview"}
                      sub={typeLabel + (signing ? ". Match the details to your quote." : ". Enter your quoted fee to preview payments. Nothing is saved or sent.")} />
                    <div className="hs-ca-quote">
                        <Field id="ca-fee" label={type === "short" ? "Project fee from our quote" : offer ? "First month’s fee" : "Monthly fee from our quote"} error={showFeeError} hint="In rupees, excluding GST.">
                          <div className="hs-ca-money">
                            <span aria-hidden="true">₹</span>
                            <input id="ca-fee" readOnly={!!offer} inputMode="numeric" placeholder="Enter amount" value={v.fee} onChange={text("fee")} onBlur={() => setFeeBlurred(true)}
                              aria-describedby="ca-fee-help" aria-invalid={!!showFeeError} />
                          </div>
                        </Field>
                      <div className="hs-ca-due" aria-live="polite">
                        <span>{type === "short" ? "Advance due" : "First month"}</span>
                        <strong>{schedule[0] ? inr(schedule[0].amount) : "—"}</strong>
                      </div>
                    </div>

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
                        <Field id="ca-email" label="Contact email" error={errors.contactEmail} hint="We’ll send a verification code, your agreement copy and updates here.">
                          <input id="ca-email" type="email" autoComplete="email" value={v.contactEmail} onChange={text("contactEmail")} maxLength={120} />
                        </Field>
                        <Field id="ca-phone" label="Phone / WhatsApp number" error={errors.contactPhone}>
                          <input id="ca-phone" type="tel" autoComplete="tel" value={v.contactPhone} onChange={text("contactPhone")} maxLength={24} />
                        </Field>
                      </div>
                    </fieldset>}

                    <details className="hs-ca-optional" open={signing || undefined}>
                      <summary>{signing ? "Project details and preferences" : "Plan your brief (optional)"}</summary>
                    <fieldset className="hs-ca-group">
                      <legend>{type === "short" ? "Your project" : "Your retainer"}</legend>
                      <div className="hs-hire-grid">
                        {type === "short" ? (
                          <>
                            <Field id="ca-proj" label="Project name" error={errors.projectName}>
                              <input id="ca-proj" readOnly={!!offer} value={v.projectName} onChange={text("projectName")} maxLength={120} />
                            </Field>
                            <Field id="ca-deliv" label="What you want delivered" error={errors.deliverables} className="hs-ca-full" hint="For example: 1 promo video, 60 seconds, 1080p MP4.">
                              <textarea id="ca-deliv" readOnly={!!offer} rows={3} value={v.deliverables} onChange={text("deliverables")} maxLength={800} />
                            </Field>
                          </>
                        ) : (
                          <>
                            <Field id="ca-brand" label="Brand or business name" error={errors.brandName}>
                              <input id="ca-brand" value={v.brandName} onChange={text("brandName")} maxLength={120} />
                            </Field>
                            <Field id="ca-term" label="Minimum term">
                              <select id="ca-term" disabled={!!offer} value={v.minTermMonths} onChange={text("minTermMonths")}>
                                <option value="3">3 months (standard)</option>
                                <option value="6">6 months</option>
                                <option value="12">12 months</option>
                              </select>
                            </Field>
                            <Field id="ca-scope" label="What you need each month" error={errors.monthlyScope} className="hs-ca-full" hint={offer?"As specified by the studio in this order.":"For example: 4 reels, 8 social designs and 1 explainer animation."}>
                              <textarea id="ca-scope" readOnly={!!offer} rows={3} value={v.monthlyScope} onChange={text("monthlyScope")} maxLength={800} />
                            </Field>
                          </>
                        )}

                        <Field id="ca-rounds" label="Revision rounds in our quote">
                          <select id="ca-rounds" disabled={!!offer} value={v.revisionRounds} onChange={text("revisionRounds")}>
                            {[2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>{n} rounds{n === 2 ? " (standard)" : ""}</option>
                            ))}
                          </select>
                        </Field>
                        <Field id="ca-extra" label="Extra round or overage rate" optional hint="Use your written quote. Clause 4.4 covers extra rounds where no rate was quoted.">
                          <input id="ca-extra" value={v.extraRate} onChange={text("extraRate")} maxLength={160} />
                        </Field>
                        {type === "long" && <>
                          <Field id="ca-turn" label="Turnaround by deliverable" optional hint="Confirm this in the written order before acceptance.">
                            <input id="ca-turn" value={v.turnaround} onChange={text("turnaround")} maxLength={200} />
                          </Field>
                          <Field id="ca-response" label="Response time" optional hint="Default is one Working Day.">
                            <input id="ca-response" value={v.responseTime} onChange={text("responseTime")} maxLength={80} />
                          </Field>
                        </>}
                        {offer ? <div className="hs-hire-field hs-ca-full"><label>Service category</label><p className="hs-hire-fine">{offer.service} · All services in the written scope above are included.</p></div> : <div className={"hs-hire-field hs-ca-full hs-ca-chipsbox" + (errors.services ? " hs-hire-bad" : "")} role="group" aria-labelledby="ca-svc-l">
                          <label id="ca-svc-l">Services</label>
                          <div className="hs-ca-chips">
                            {[...SERVICES, { title: "Web Development" }].map((s) => (
                              <button key={s.title} type="button" aria-pressed={v.services.includes(s.title)} onClick={() => toggleService(s.title)}>
                                {s.title}
                              </button>
                            ))}
                          </div>
                          {errors.services && <small className="hs-hire-err" role="alert">✕ {errors.services}</small>}
                        </div>}

                        <Field id="ca-quote" label="Quote reference" optional hint="If our quote had a number or date.">
                          <input id="ca-quote" readOnly={!!offer} value={v.quoteRef} onChange={text("quoteRef")} maxLength={60} />
                        </Field>
                        <Field id="ca-start" label="Preferred start date" error={errors.startDate} hint="Confirm the booked date, advance and complete brief before kick-off.">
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

                    </details>
                    <details className="hs-ca-optional" open={signing || undefined}>
                      <summary>Files, AI and portfolio permissions{!signing && " (optional)"}</summary>
                    <fieldset className="hs-ca-group">
                      <legend>Options</legend>
                      <Choice
                        legend="Do you need any additional native files?"
                        name="ca-native"
                        value={v.nativeFiles}
                        onChange={(x) => change({ nativeFiles: x })}
                        options={[{ value: "No", label: "No additional files" }, { value: "Yes", label: "Yes, quote extra files" }]}
                        hint="Your included files stay included. Graphic Design Advanced and Premium include source files. Extra files need a separate quote (Clause 9.3)."
                      />
                      <Choice
                        legend="Can we use AI-assisted tools?"
                        name="ca-ai"
                        value={v.generativeAi}
                        onChange={(x) => change({ generativeAi: x })}
                        options={[{ value: "Allowed", label: "Allowed" }, { value: "Not allowed", label: "Not allowed" }]}
                        hint="Choose “Not allowed” to exclude generative AI from deliverables. File uploads require separate checks under Clause 10.3."
                      />
                      <Choice
                        legend="Can we show the finished work in our portfolio?"
                        name="ca-port"
                        value={v.portfolioUse}
                        onChange={(x) => change({ portfolioUse: x })}
                        options={[{ value: "Allowed", label: "Allowed, after you release it" }, { value: "Not allowed", label: "Keep it private" }]}
                        hint="Keeping work private can carry a confidentiality premium (Clause 11.2)."
                      />
                      {!offer && <Field id="ca-special" label="Anything else we should know" optional className="" >
                        <textarea id="ca-special" rows={3} value={v.specialRequests} onChange={text("specialRequests")} maxLength={800} />
                      </Field>}
                    </fieldset>
                    </details>
                  </section>

                  <section className="hs-ca-sec" aria-labelledby="ca-s4" style={{ paddingTop: 10 }}>
                    <SectionHead no="04" title="Payment and next steps" sub={"Your advance is due within " + ADVANCE_WINDOW_DAYS + " Working Days of written acceptance. Amounts exclude GST."} />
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
                      <p className="hs-ca-empty">{v.fee.trim() ? invalidFee : "Your payment schedule will appear here."}</p>
                    )}
                    {offer?.special && <p className="hs-ca-signed-terms">{offer.special}</p>}
                    <ol className="hs-ca-next" style={{ marginTop: 22 }}>
                      <li><b>{signing ? "You send this" : "Contact the studio"}</b>{signing ? "We record your submission. Any required signatures follow separately." : "Email us to arrange signing."}</li>
                      <li><b>Studio review</b>We check it against our quote and reply by email.</li>
                      <li><b>You pay the advance</b>Within {ADVANCE_WINDOW_DAYS} Working Days of our acceptance.</li>
                      <li><b>Work starts</b>On the booked date after acceptance, cleared advance and complete materials.</li>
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
                            and the {type === "short" ? "Short-term" : "Long-term"} Terms.{offer && <> I also accept the scope, fees and order-specific terms of quote {offer.reference}.</>}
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
                        <Field id="ca-sig" label="E-signature for the order request (full name)" error={errors.signatoryName}>
                          <input id="ca-sig" autoComplete="name" value={v.signatoryName} onChange={text("signatoryName")} maxLength={80} placeholder={v.contactName} />
                        </Field>
                        {v.clientKind === "Business" && (
                          <Field id="ca-desig" label="Your designation" error={errors.signatoryDesignation}>
                            <input id="ca-desig" value={v.signatoryDesignation} onChange={text("signatoryDesignation")} maxLength={80} placeholder="Director, Owner, Marketing Head…" />
                          </Field>
                        )}
                        {challenge ? <>
                          <p role="status" className="hs-hire-fine">Check {v.contactEmail.trim()} for a six-digit code. It expires in 10 minutes.</p>
                          <Field id="ca-code" label="Email verification code">
                            <input id="ca-code" ref={verification} inputMode="numeric" autoComplete="one-time-code" placeholder="6 digits" maxLength={6}
                              value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, "")); setServerError("") }} />
                          </Field>
                          <button type="button" className="hs-hire-link hs-ca-resend" disabled={busy || resendIn > 0} onClick={sendCode}>
                            {resendIn > 0 ? "Resend in " + resendIn + "s" : "Send another code"}
                          </button>
                        </> : <p className="hs-hire-fine">We’ll verify your email first. You can review the order before signing.</p>}
                        <button type="submit" className="hs-hire-primary" disabled={!ready || busy || (!!challenge && code.length !== 6)}>
                          {busy ? "Sending…" : challenge ? "Sign & send to Heimer Studios" : "Send verification code →"}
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
                    <p className="hs-hire-fine">When you sign, we store your order, typed signature, date, time and browser details in a private Google Sheet. You and the studio receive copies by email. Your request is pending until we confirm it in writing. Questions? <StudioEmail /></p>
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
