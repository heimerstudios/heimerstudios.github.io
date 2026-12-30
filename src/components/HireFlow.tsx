import * as React from "react"
import { AGREEMENT, PAYMENT, HIGHLIGHTS } from "./legal-terms"
import { AgreementReader } from "./AgreementReader"
import { ScrambleText } from "./ScrambleText"
import { ROLES, TERMS_VERSION } from "@/lib/hire-config"
import {
  acceptTerms,
  applyForWork,
  clearTokenFromUrl,
  completeProfile,
  getSession,
  type HubLinks,
  type OnboardingSession,
} from "@/lib/hire-api"
import "./hire.css"

/* ---------- small helpers ---------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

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
const isHttps = (s: string) => /^https:\/\//i.test(s)

type ApplyKey = "fullName" | "email" | "age" | "role" | "portfolio" | "social"
type ProfileKey = "phone" | "cityState" | "skills" | "years" | "publicUsername" | "availability" | "shortFilm"
type Errors<K extends string> = Partial<Record<K, string>>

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

// Back keeps the current in-memory draft. Only the final step sends data.
function FlowActions({ second, back, busy, submit }: {
  second: boolean; back: () => void; busy: boolean; submit: string
}) {
  return <div className="hs-flow-actions">
    {second
      ? <button type="button" className="hs-hire-ghost" onClick={back} disabled={busy}>← Back</button>
      : <span>Step 1 of 2</span>}
    <button type="submit" className="hs-hire-primary" disabled={busy}>
      {busy ? "Saving…" : second ? submit : "Continue →"}
    </button>
  </div>
}

function focusProblem(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    const field = form.querySelector<HTMLElement>(".hs-hire-bad input, .hs-hire-bad select, .hs-hire-bad textarea")
    field?.focus({ preventScroll: true })
    field?.scrollIntoView?.({ block: "center" })
  })
}

function StepHeader({ text, intro }: { text: string; intro: string }) {
  const title = React.useRef<HTMLHeadingElement>(null)
  React.useLayoutEffect(() => {
    const box = title.current?.closest(".hs-flow-scroll")
    if (box) box.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [text])
  return <div className="hs-flow-head">
    <h3 className="hs-hire-h" tabIndex={-1} ref={title} aria-label={text}>
      {text.split(" ").map((word, i) => <React.Fragment key={word + i}>
        {i > 0 && " "}<ScrambleText text={word.toUpperCase()} reveal="intro" duration={850 + i * 70} />
      </React.Fragment>)}
    </h3>
    <p className="hs-hire-lead">{intro}</p>
  </div>
}

function Steps({ at }: { at: 1 | 2 | 3 }) {
  const items = ["Agreement", "Profile", "Workspace"]
  return (
    <ol className="hs-hire-steps" aria-label="Onboarding progress">
      {items.map((t, i) => (
        <li key={t} className={i + 1 === at ? "hs-on" : i + 1 < at ? "hs-done" : ""} aria-current={i + 1 === at ? "step" : undefined}>
          <span>{i + 1 < at ? "✓" : i + 1}</span>
          {t}
        </li>
      ))}
    </ol>
  )
}

/* ---------- Stage 1: application ---------- */

function ApplyForm({ onClose }: { onClose: () => void }) {
  const [v, setV] = React.useState({ fullName: "", email: "", age: "", role: "", portfolio: "", social: "", website: "" })
  const [errors, setErrors] = React.useState<Errors<ApplyKey>>({})
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [done, setDone] = React.useState(false)
  const [work, setWork] = React.useState(false)
  const check = React.useCallback((x: typeof v): Errors<ApplyKey> => {
    const e: Errors<ApplyKey> = {}
    if (x.fullName.trim().length < 2) e.fullName = "Please enter your full name."
    if (!EMAIL_RE.test(x.email.trim())) e.email = "Enter a valid email address."
    const age = Number(x.age)
    if (x.age.trim() === "" || !Number.isFinite(age) || !Number.isInteger(age)) e.age = "Enter your age as a whole number."
    else if (age < 18) e.age = "Applicants must be at least 18."
    else if (age > 100) e.age = "Please enter a valid age."
    if (!x.role) e.role = "Choose your primary role."
    if (!isUrl(x.portfolio)) e.portfolio = "Enter a valid link (Drive, YouTube, Behance, ArtStation…)."
    if (x.social.trim().length < 2) e.social = "Add your Instagram or other social handle / link."
    return e
  }, [])

  const set = (k: keyof typeof v) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const next = { ...v, [k]: ev.target.value }
    setV(next)
    if (tried) setErrors(check(next))
  }


  const submit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    setTried(true)
    setServerError("")
    const e = check(v)
    setErrors(e)
    if (busy) return
    if (!work && !e.fullName && !e.email && !e.age) {
      setTried(false)
      setErrors({})
      setWork(true)
      return
    }
    if (Object.keys(e).length) { focusProblem(ev.currentTarget); return }
    setBusy(true)
    const r = await applyForWork({
      fullName: v.fullName.trim(),
      email: v.email.trim().toLowerCase(),
      age: Number(v.age),
      role: v.role,
      portfolio: normaliseUrl(v.portfolio),
      social: v.social.trim(),
      website: v.website,
    })
    setBusy(false)
    if (r.ok) setDone(true)
    else setServerError(r.error)
  }

  if (done)
    return (
      <div className="hs-hire-center">
        <div className="hs-hire-tick" aria-hidden="true">✓</div>
        <StepHeader text="Application received" intro="Our team will review your portfolio and email you soon." />
        <p className="hs-hire-fine">Keep an eye on your inbox (and spam folder) for a mail from contact.heimer.studios@gmail.com.</p>
        <button type="button" className="hs-hire-primary" onClick={onClose}>Back to site</button>
      </div>
    )

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} data-dirty={Object.values(v).some(Boolean)}>
      <StepHeader text={work ? "Your work" : "Get hired"} intro={work
        ? "Choose your main role and share a portfolio our team can open."
        : "Apply to the Heimer Studios freelancer network. We’ll send our decision by email."} />
      <div className="hs-hire-grid">
        {!work ? <>
        <Field id="hh-name" label="Full name" error={errors.fullName}>
          <input placeholder="First and last name" id="hh-name" autoComplete="name" value={v.fullName} onChange={set("fullName")} maxLength={80} required />
        </Field>
        <Field id="hh-email" label="Email address" error={errors.email}>
          <input placeholder="you@example.com" id="hh-email" type="email" autoComplete="email" value={v.email} onChange={set("email")} maxLength={120} required />
        </Field>
        <Field id="hh-age" label="Age" error={errors.age} hint="You must be 18 or older to apply.">
          <input id="hh-age" placeholder="Age in years" type="number" inputMode="numeric" min={0} max={100} value={v.age} onChange={set("age")} required />
        </Field>
        </> : <>
        <Field id="hh-role" label="Primary role" error={errors.role}>
          <select id="hh-role" value={v.role} onChange={set("role")} required>
            <option value="">Select your role</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Field>
        <Field id="hh-portfolio" label="Portfolio link" error={errors.portfolio} hint="Drive, YouTube, Behance, ArtStation or similar.">
          <input id="hh-portfolio" inputMode="url" autoComplete="url" placeholder="https://" value={v.portfolio} onChange={set("portfolio")} maxLength={300} required />
        </Field>
        <Field id="hh-social" label="Instagram / social handle" error={errors.social}>
          <input id="hh-social" placeholder="@yourhandle or profile link" value={v.social} onChange={set("social")} maxLength={200} required />
        </Field>
        </>}
      </div>

      {/* honeypot: real people never see or fill this */}
      <div className="hs-hire-hp" aria-hidden="true">
        <label htmlFor="hh-web">Website</label>
        <input id="hh-web" tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
      </div>

      {serverError && (
        <p className="hs-hire-block" role="alert">
          {serverError}
        </p>
      )}

      <FlowActions second={work} busy={busy} submit="Submit application"
        back={() => { setErrors({}); setTried(false); setServerError(""); setWork(false) }} />
    </form>
  )
}

/* ---------- Stages 3–4: onboarding ---------- */

function Onboarding({ token, onFinished, onClose }: { token: string; onFinished: () => void; onClose: () => void }) {
  type View = "loading" | "invalid" | "terms" | "profile" | "hub"
  const [view, setView] = React.useState<View>("loading")
  const [session, setSession] = React.useState<OnboardingSession | null>(null)
  const [invalidMsg, setInvalidMsg] = React.useState("")
  const [links, setLinks] = React.useState<HubLinks | null>(null)
  const [mailed, setMailed] = React.useState(true)

  React.useEffect(() => {
    let live = true
    getSession(token).then((r) => {
      if (!live) return
      if (r.ok) {
        setSession(r.data)
        setView(r.data.stage)
      } else {
        setInvalidMsg(r.error)
        setView("invalid")
      }
    })
    return () => {
      live = false
    }
  }, [token])

  if (view === "loading")
    return (
      <div className="hs-hire-center">
        <p className="hs-hire-fine">Checking your invite…</p>
      </div>
    )

  if (view === "invalid")
    return (
      <div className="hs-hire-center">
        <h3 className="hs-hire-h">This link can&rsquo;t be used</h3>
        <p>{invalidMsg || "The onboarding link is invalid, has expired, or has already been used."}</p>
        <p className="hs-hire-fine">If you think this is a mistake, write to contact.heimer.studios@gmail.com and we&rsquo;ll sort it out.</p>
        <button type="button" className="hs-hire-primary" onClick={() => { clearTokenFromUrl(); onFinished(); onClose() }}>
          Back to site
        </button>
      </div>
    )

  const name = session?.fullName ?? ""

  if (view === "terms")
    return <Terms token={token} name={name} onDone={() => setView("profile")} />

  if (view === "profile")
    return (
      <Profile
        token={token}
        name={name}
        onDone={(l, m) => {
          setLinks(l)
          setMailed(m)
          setView("hub")
          clearTokenFromUrl()
          onFinished()
        }}
      />
    )

  return <Hub name={name} links={links} mailed={mailed} onClose={onClose} />
}

type TermsTab = "key" | "agreement" | "payment"

function Terms({ token, name, onDone }: { token: string; name: string; onDone: () => void }) {
  const [tab, setTab] = React.useState<TermsTab>("key")
  const [sig, setSig] = React.useState("")
  const [okAgr, setOkAgr] = React.useState(false)
  const [okPay, setOkPay] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState("")
  function read(id: TermsTab) {
    setTab(id)
    const button = document.getElementById("editor-tab-" + id)
    button?.focus({ preventScroll: true })
    button?.scrollIntoView?.({ block: "start" })
  }

  const sigOk = sig.trim().length >= 2
  const ready = okAgr && okPay && sigOk
  const submit = async () => {
    setErr("")
    if (!ready || busy) return
    setBusy(true)
    const r = await acceptTerms(token, sig.trim())
    setBusy(false)
    if (r.ok) onDone()
    else setErr(r.error)
  }

  return (
    <div className="hs-hire-terms" aria-busy={busy} data-dirty={!!sig || okAgr || okPay}>
      <Steps at={1} />
      <StepHeader text="Studio agreement" intro={"Welcome, " + name + ". Review the agreement and payment policy before accepting."} />
      <AgreementReader<TermsTab> prefix="editor" active={tab} select={setTab} version={TERMS_VERSION}
        points={HIGHLIGHTS} tabs={[
          { id: "key", label: "Key points" },
          { id: "agreement", label: "Agreement", doc: AGREEMENT },
          { id: "payment", label: "Payment policy", doc: PAYMENT },
        ]} />
      <h4 className="hs-flow-subhead">Confirm &amp; continue</h4>

      <div className="hs-hire-accept">
        <div className="hs-hire-checks">
          <div className="hs-flow-consent">
            <label className="hs-hire-check">
              <input type="checkbox" checked={okAgr} disabled={busy} onChange={e => setOkAgr(e.target.checked)} />
              <span>I’m at least 18 and have read and accept the Freelancer Onboarding Agreement &amp; Studio Guidelines.</span>
            </label>
            <button type="button" className="hs-hire-link" onClick={() => read("agreement")}>Read agreement ↑</button>
          </div>
          <div className="hs-flow-consent">
            <label className="hs-hire-check">
              <input type="checkbox" checked={okPay} disabled={busy} onChange={e => setOkPay(e.target.checked)} />
              <span>I have read and accept the Freelancer Payment Policy.</span>
            </label>
            <button type="button" className="hs-hire-link" onClick={() => read("payment")}>Read payment policy ↑</button>
          </div>
        </div>
        <div className="hs-hire-sign">
          <Field id="hh-sig" label="Full name for acceptance" hint="Tick both boxes and enter your full name.">
            <input id="hh-sig" disabled={busy} autoComplete="name" value={sig} onChange={(e) => setSig(e.target.value)} maxLength={80} placeholder={name} />
          </Field>
          <button type="button" className="hs-hire-primary" disabled={!ready || busy} onClick={submit}>
            {busy ? "Saving…" : "Accept & continue"}
          </button>
        </div>
      </div>
      <p className="hs-hire-fine">We record your acceptance with the date and time. We arrange any additional signatures separately.</p>
      {err && (
        <p className="hs-hire-block" role="alert">
          {err}
        </p>
      )}
    </div>
  )
}

function Profile({ token, name, onDone }: { token: string; name: string; onDone: (l: HubLinks, mailed: boolean) => void }) {
  const [v, setV] = React.useState({
    phone: "",
    cityState: "",
    skills: "",
    years: "",
    publicUsername: "",
    availability: "",
    existingClients: "",
    shortFilm: "" as "" | "Yes" | "No",
  })
  const [errors, setErrors] = React.useState<Errors<ProfileKey>>({})
  const [tried, setTried] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [serverError, setServerError] = React.useState("")
  const [preferences, setPreferences] = React.useState(false)
  const check = React.useCallback((x: typeof v): Errors<ProfileKey> => {
    const e: Errors<ProfileKey> = {}
    const digits = x.phone.replace(/\D/g, "")
    if (!/^[+()\-\s\d]{8,20}$/.test(x.phone.trim()) || digits.length < 8) e.phone = "Enter a valid phone / WhatsApp number."
    if (x.cityState.trim().length < 3) e.cityState = "Enter your city and state."
    if (x.skills.trim().length < 2) e.skills = "List your main software and skills."
    const yrs = Number(x.years)
    if (x.years.trim() === "" || !Number.isFinite(yrs) || yrs < 0 || yrs > 60) e.years = "Enter your years of experience (0–60)."
    if (x.publicUsername.trim().length < 2) e.publicUsername = "Enter the public username we can credit."
    if (x.availability.trim().length < 3) e.availability = "Tell us your weekly hours and time zone."
    if (!x.shortFilm) e.shortFilm = "Please choose Yes or No."
    return e
  }, [])

  const set = (k: keyof typeof v) => (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...v, [k]: ev.target.value }
    setV(next)
    if (tried) setErrors(check(next))
  }

  const submit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    setTried(true)
    setServerError("")
    const e = check(v)
    setErrors(e)
    if (busy) return
    if (!preferences && !e.phone && !e.cityState && !e.skills && !e.years) {
      setTried(false)
      setErrors({})
      setPreferences(true)
      return
    }
    if (Object.keys(e).length) { focusProblem(ev.currentTarget); return }
    setBusy(true)
    const r = await completeProfile(token, {
      phone: v.phone.trim(),
      cityState: v.cityState.trim(),
      skills: v.skills.trim(),
      yearsExperience: Number(v.years),
      publicUsername: v.publicUsername.trim(),
      availability: v.availability.trim(),
      existingClients: v.existingClients.trim(),
      shortFilm: v.shortFilm as "Yes" | "No",
    })
    setBusy(false)
    if (r.ok) onDone(r.data.links, r.data.mailed !== false)
    else setServerError(r.error)
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={busy} data-dirty={Object.values(v).some(Boolean)}>
      <Steps at={2} />
      <StepHeader text={preferences ? "Work preferences" : "Your profile"} intro={preferences
        ? "Choose your public credit and tell us when you’re available."
        : "Thanks, " + name + ". Your agreement is recorded. Add your contact details and skills."} />
      {!preferences ? <>
      <p className="hs-hire-note">Keep PAN, Aadhaar and payment details out of this form.</p>
      <div className="hs-hire-grid">
        <Field id="hp-phone" label="Phone / WhatsApp number" error={errors.phone}>
          <input id="hp-phone" type="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} maxLength={24} />
        </Field>
        <Field id="hp-city" label="City & state" error={errors.cityState}>
          <input id="hp-city" autoComplete="address-level2" placeholder="e.g. Meerut, Uttar Pradesh" value={v.cityState} onChange={set("cityState")} maxLength={80} />
        </Field>
        <Field id="hp-skills" label="Primary software & skills" error={errors.skills} hint="Comma separated, e.g. Blender, After Effects, DaVinci Resolve.">
          <input id="hp-skills" value={v.skills} onChange={set("skills")} maxLength={240} />
        </Field>
        <Field id="hp-years" label="Years of experience" error={errors.years}>
          <input id="hp-years" type="number" inputMode="decimal" min={0} max={60} step="0.5" value={v.years} onChange={set("years")} />
        </Field>
      </div>
      </> : <>
      <div className="hs-hire-grid">
        <Field id="hp-user" label="Public credit name" error={errors.publicUsername} hint="We only ever show this, never your real name, when featuring your work.">
          <input id="hp-user" value={v.publicUsername} onChange={set("publicUsername")} maxLength={120} />
        </Field>
        <Field id="hp-avail" label="Weekly hours and time zone" error={errors.availability}>
          <input id="hp-avail" placeholder="e.g. 25 hrs/week · IST (UTC+5:30)" value={v.availability} onChange={set("availability")} maxLength={120} />
        </Field>
      </div>

      <Field id="hp-clients" label="Existing client relationships" optional hint="Share only permitted details. You can also confirm exceptions separately in writing under Clause 10.2.">
        <textarea id="hp-clients" rows={3} value={v.existingClients} onChange={set("existingClients")} maxLength={800} />
      </Field>

      <fieldset className={"hs-hire-radio" + (errors.shortFilm ? " hs-hire-bad" : "")}>
        <legend>Interested in the optional unpaid short film programme?</legend>
        <p className="hs-hire-fine">This records interest only. Participation requires a separate agreement.</p>
        <label>
          <input type="radio" name="sf" checked={v.shortFilm === "Yes"} onChange={() => { const n = { ...v, shortFilm: "Yes" as const }; setV(n); if (tried) setErrors(check(n)) }} /> Yes
        </label>
        <label>
          <input type="radio" name="sf" checked={v.shortFilm === "No"} onChange={() => { const n = { ...v, shortFilm: "No" as const }; setV(n); if (tried) setErrors(check(n)) }} /> No
        </label>
        {errors.shortFilm && (
          <small className="hs-hire-err" role="alert">
            ✕ {errors.shortFilm}
          </small>
        )}
      </fieldset>
      </>}
      {serverError && (
        <p className="hs-hire-block" role="alert">
          {serverError}
        </p>
      )}
      <FlowActions second={preferences} busy={busy} submit="Finish onboarding"
        back={() => { setErrors({}); setTried(false); setServerError(""); setPreferences(false) }} />
    </form>
  )
}

function Hub({ name, links, mailed, onClose }: { name: string; links: HubLinks | null; mailed: boolean; onClose: () => void }) {
  const cards: { key: keyof HubLinks; title: string; text: string; cta: string }[] = [
    { key: "slack", title: "Slack", text: "Official announcements, Work Orders and daily project updates.", cta: "Join Slack" },
    { key: "notion", title: "Notion", text: "Briefs, deadlines, SOPs and asset links.", cta: "Open Notion" },
    { key: "discord", title: "Discord", text: "Live meetings, voice chats, co-working and Blender / editing streams.", cta: "Join Discord" },
  ]
  return (
    <div>
      <Steps at={3} />
      <StepHeader text="Your workspace" intro={"You’re in, " + name + ". Join the team using the links below."} />

      <p className="hs-hire-note">
        <b>Join all 3 workspaces to complete your team setup.</b> Remember: official tasks and deadlines live only on Slack &amp; Notion.
      </p>

      <div className="hs-hire-hub">
        {cards.map((c) => {
          const href = links?.[c.key] ?? ""
          return (
            <div className="hs-hire-hubcard" key={c.key}>
              <h4>{c.title}</h4>
              <p>{c.text}</p>
              {isHttps(href) ? (
                <a className="hs-hire-primary" href={href} target="_blank" rel="noreferrer noopener">
                  {c.cta} ↗
                </a>
              ) : (
                <span className="hs-hire-fine">Invite link will be sent to you by email.</span>
              )}
            </div>
          )
        })}
      </div>

      <p className="hs-hire-fine">{mailed ? "A copy of these links has been emailed to you. " : ""}This page won&rsquo;t show them again, so keep the email or join now.</p>
      <button type="button" className="hs-hire-ghost" onClick={onClose}>
        Close
      </button>
    </div>
  )
}

/* ---------- modal shell ---------- */

export default function HireModal({ token, onClose, onFinished }: { token: string; onClose: () => void; onFinished: () => void }) {
  const box = React.useRef<HTMLDialogElement>(null)
  const [startToken] = React.useState(token)
  function close() {
    if (box.current?.querySelector('[aria-busy="true"]')) return
    if (box.current?.querySelector('[data-dirty="true"]') && !window.confirm("Close and discard unsaved details?")) return
    onClose()
  }
  React.useLayoutEffect(() => {
    const dialog = box.current
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialog?.showModal?.()
    return () => {
      dialog?.close?.()
      document.body.style.overflow = prev
    }
  }, [])

  return (
    <dialog ref={box} className="hs-flow" aria-label={startToken ? "Complete your onboarding" : "Get Hired"}
      onCancel={e => { e.preventDefault(); close() }}>
      <div className="hs-flow-bar">
        <span className="hs-logo">Heimer Studios</span>
        <button type="button" className="hs-sc-btn" onClick={close} aria-label="Close">Close ✕</button>
      </div>
      <div className="hs-flow-scroll">
        <div className="hs-flow-page">
          {startToken ? <Onboarding token={startToken} onFinished={onFinished} onClose={onClose} /> : <ApplyForm onClose={onClose} />}
        </div>
      </div>
    </dialog>
  )
}
