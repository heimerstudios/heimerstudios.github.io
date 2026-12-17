import * as React from "react"
import { ScrambleText } from "./ScrambleText"
import { GmailMark, InstagramMark, LinkedInMark, PhoneMark, XMark } from "./BrandMarks"
import { SOFTWARE } from "./SoftwareMarks"
import { SERVICES, EMPTY_WORK_QUOTE } from "./services"
import HireModal from "./HireFlow"
import PricingPage from "./PricingPage"
import EnquiryModal from "./EnquiryModal"
import ClientAgreement from "./ClientAgreement"
import { STUDIO_PHONE } from "./pricing-data"
import { readTokenFromUrl } from "@/lib/hire-api"
import "./heimer.css"

/*
 * HEIMER STUDIOS — built on the Crimson Reach template (MIT, Kedhareswer Naidu).
 * Sections: hero (gray) → manifesto → our services → featured work (grid) → contact → closing card.
 *
 * The four template pictures (hero plate, two hands, closing picture) are still loaded from the template's
 * site. To self-host them, download hero / hand-top / hand-bottom / statue (.webp) into /public/assets/
 * and set TEMPLATE_ASSETS to `${import.meta.env.BASE_URL}assets/`.
 */
const TEMPLATE_ASSETS = "https://kedhar-components.pages.dev/crimson-reach-template/"

const BRAND = "HEIMER STUDIOS"
const EMAIL = "contact.heimer.studios@gmail.com"
const INSTAGRAM_URL = "https://www.instagram.com/heimer.studios/"
const INSTAGRAM_HANDLE = "@heimer.studios"
const LINKEDIN_URL = "https://www.linkedin.com/in/heimer-studios-7aa03b455/"
const X_URL = "https://x.com/HeimerStudios"

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** how lit word i of n is (0 dim → 1 full) when the manifesto has revealed fraction r */
const wordLevel = (i: number, n: number, r: number) => clamp(r * (n + 4) - i, 0, 1)

import { FEATURED, SERVICE_WORKS, type Media } from "./works"
import { assetUrl } from "@/lib/asset-url"

function Thumb({ m }: { m: Media }) {
  return m.type === "image" || m.poster ? <img src={assetUrl(m.poster ?? m.src)} alt="" loading="lazy" /> : <video src={assetUrl(m.src)} muted playsInline preload="metadata" />
}

/** Full-size viewer. The page behind stays visible but strongly blurred. */
function Lightbox({ m, onClose }: { m: Media; onClose: () => void }) {
  const [failed, setFailed] = React.useState(false)
  return (
    <div className="hs-lb" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <button type="button" className="hs-sc-btn hs-lb-close" onClick={(e) => { e.stopPropagation(); onClose() }}>Close ✕</button>
      <div className={"hs-lb-media hs-lb-" + m.aspect} onClick={(e) => e.stopPropagation()}>
        {failed ? (
          <div className="hs-lb-fail">This file can&rsquo;t play here.</div>
        ) : m.type === "image" ? (
          <img src={assetUrl(m.src)} alt={m.title} onError={() => setFailed(true)} />
        ) : (
          <video src={assetUrl(m.src)} poster={m.poster ? assetUrl(m.poster) : undefined} controls autoPlay playsInline onError={() => setFailed(true)} />
        )}
        <p>
          {m.title}
          {m.drive && (
            <> · <a href={m.drive} target="_blank" rel="noreferrer">Open in Google Drive ↗</a></>
          )}
        </p>
      </div>
    </div>
  )
}

function Showcase({ title, onClose }: { title: string; onClose: () => void }) {
  const items = SERVICE_WORKS[title] ?? []
  const [open, setOpen] = React.useState<number | null>(null)
  const openRef = React.useRef(open)
  openRef.current = open
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (openRef.current !== null) setOpen(null)
      else onClose()
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", k)
    return () => {
      window.removeEventListener("keydown", k)
      document.body.style.overflow = prev
    }
  }, [onClose])
  const cols = Math.min(Math.max(items.length, 1), 3)
  const m = open !== null ? items[open] : null
  return (
    <div className="hs-sc-back" onClick={onClose}>
      <div className="hs-sc-box" role="dialog" aria-modal="true" aria-label={title + " works"} style={{ width: `min(94vw, ${cols * 320 + 64}px)` }} onClick={(e) => e.stopPropagation()}>
        <div className="hs-sc-top">
          <button type="button" className="hs-sc-btn" onClick={onClose}>← Back</button>
          <h3>{title}</h3>
        </div>
        {items.length === 0 ? (
          <p className="hs-sc-empty">{EMPTY_WORK_QUOTE}</p>
        ) : <div className="hs-sc-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {items.map((it, i) => (
            <button type="button" key={i} className={"hs-sc-item hs-" + it.aspect} onClick={() => setOpen(i)} aria-label={"Open " + it.title}>
              <Thumb m={it} />
              {it.type === "video" && <span className="hs-sc-play" aria-hidden="true">▶</span>}
            </button>
          ))}
        </div>}
      </div>
      {m && <Lightbox m={m} onClose={() => setOpen(null)} />}
    </div>
  )
}

const MANIFESTO =
  "Our goal is to turn your ideas into unmistakable reality, giving you space to lead the story while we build the visual world around it. From rough concept to final execution, we make sure the result hits with clarity."

function Roll({ children }: { children: React.ReactNode }) {
  return (
    <span className="hs-roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  )
}

export default function HeimerStudios() {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const [clock, setClock] = React.useState("")
  const [showcase, setShowcase] = React.useState<string | null>(null)
  const closeShowcase = React.useCallback(() => setShowcase(null), [])
  const [featOpen, setFeatOpen] = React.useState<number | null>(null)
  const closeFeat = React.useCallback(() => setFeatOpen(null), [])
  // "Get Hired" flow: a valid ?onboard_token=... in the URL opens the onboarding card straight away
  const [hireOpen, setHireOpen] = React.useState(false)
  const [hireToken, setHireToken] = React.useState("")
  const closeHire = React.useCallback(() => setHireOpen(false), [])
  const finishHire = React.useCallback(() => setHireToken(""), [])
  // Pricing page: full-screen sheet, linkable as /#pricing (back button closes it)
  // mobile menu (the desktop links are hidden below 860px)
  const [menuOpen, setMenuOpen] = React.useState(false)
  // homepage Gmail card: opens the enquiry window (a plain mailto link does nothing on computers without a mail app)
  const [enqOpen, setEnqOpen] = React.useState(false)
  const closeEnq = React.useCallback(() => setEnqOpen(false), [])
  const openEnq = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setEnqOpen(true)
  }, [])
  React.useEffect(() => {
    if (!menuOpen) return
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    const away = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.(".hs-nav")) setMenuOpen(false)
    }
    const resize = () => window.innerWidth > 860 && setMenuOpen(false)
    window.addEventListener("keydown", key)
    document.addEventListener("pointerdown", away)
    window.addEventListener("resize", resize)
    return () => {
      window.removeEventListener("keydown", key)
      document.removeEventListener("pointerdown", away)
      window.removeEventListener("resize", resize)
    }
  }, [menuOpen])
  const [pricingOpen, setPricingOpen] = React.useState(false)
  const openPricing = React.useCallback((e?: React.MouseEvent) => {
    e?.preventDefault()
    setPricingOpen(true)
    if (window.location.hash !== "#pricing") window.history.pushState({ pricing: true }, "", "#pricing")
  }, [])
  const closePricing = React.useCallback(() => {
    setPricingOpen(false)
    if (window.location.hash === "#pricing") {
      if ((window.history.state as { pricing?: boolean } | null)?.pricing) window.history.back()
      else window.history.replaceState(null, "", window.location.pathname + window.location.search)
    }
  }, [])
  React.useEffect(() => {
    const sync = () => setPricingOpen(window.location.hash === "#pricing")
    sync()
    window.addEventListener("popstate", sync)
    window.addEventListener("hashchange", sync)
    return () => {
      window.removeEventListener("popstate", sync)
      window.removeEventListener("hashchange", sync)
    }
  }, [])
  // Client Service Agreement: full-screen page behind the private link /#client-agreement (sent to clients, not in the menu)
  const [agreementOpen, setAgreementOpen] = React.useState(false)
  const closeAgreement = React.useCallback(() => {
    setAgreementOpen(false)
    if (window.location.hash === "#client-agreement") window.history.replaceState(null, "", window.location.pathname + window.location.search)
  }, [])
  React.useEffect(() => {
    const sync = () => setAgreementOpen(window.location.hash === "#client-agreement")
    sync()
    window.addEventListener("popstate", sync)
    window.addEventListener("hashchange", sync)
    return () => {
      window.removeEventListener("popstate", sync)
      window.removeEventListener("hashchange", sync)
    }
  }, [])
  React.useEffect(() => {
    const t = readTokenFromUrl()
    if (t) {
      setHireToken(t)
      setHireOpen(true)
    }
  }, [])
  React.useEffect(() => {
    if (featOpen === null) return
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFeatOpen(null)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", k)
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev }
  }, [featOpen])
  const tpl = (id: string) => TEMPLATE_ASSETS + id + ".webp"
  const words = React.useMemo(() => MANIFESTO.split(" "), [])

  React.useEffect(() => {
    const f = () => {
      try {
        setClock(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }))
      } catch {
        setClock("")
      }
    }
    f()
    const t = window.setInterval(f, 15000)
    return () => window.clearInterval(t)
  }, [])

  // scroll choreography: one rAF per scroll, writing straight to the DOM
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const $ = (s: string) => root.querySelector<HTMLElement>(s)
    const $$ = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))
    const nav = $(".hs-nav"),
      hero = $(".hs-hero"),
      hands = $$(".hs-hand"),
      manifesto = $(".hs-manifesto"),
      wordEls = $$(".hs-word"),
      contact = $(".hs-contact"),
      cta = $(".hs-cta"),
      ctaImg = $(".hs-cta-img"),
      ctaText = $(".hs-cta-text")
    let raf = 0
    const tick = () => {
      raf = 0
      const vh = window.innerHeight
      const rootTop = root.getBoundingClientRect().top
      if (nav && hero) {
        const pill = -rootTop > hero.offsetHeight * 0.72
        nav.classList.toggle("hs-pill", pill)
        nav.style.marginTop = pill ? "0px" : Math.min(0, rootTop) + "px"
      }
      if (hero && !reduced) {
        const s = clamp(-rootTop / hero.offsetHeight)
        hands.forEach((h, i) => (h.style.translate = (i ? 1 : -1) * 40 * s + "px " + (i ? 1 : -1) * 60 * s + "px"))
      }
      if (manifesto) {
        const r = manifesto.getBoundingClientRect()
        const rev = reduced ? 1 : clamp((vh * 0.25 - r.top) / (r.height - vh * 0.6))
        wordEls.forEach((w, i) => (w.style.opacity = String(0.26 + 0.74 * wordLevel(i, wordEls.length, rev))))
      }
      if (contact) {
        const r = contact.getBoundingClientRect()
        const p = reduced ? 1 : clamp((vh - r.top) / (vh * 0.9))
        contact.classList.toggle("hs-in", p > 0.35)
      }
      if (cta && ctaImg && ctaText) {
        const r = cta.getBoundingClientRect()
        const p = reduced ? 1 : easeOut(clamp((vh - r.top) / (vh * 0.85)))
        cta.style.transform = "scale(" + mix(0.9, 1, p) + ")"
        cta.style.borderRadius = mix(24, 0, p) + "px"
        ctaImg.style.transform = "scale(" + mix(1.18, 1, p) + ")"
        ctaText.style.filter = "blur(" + mix(14, 0, seg(p, 0.35, 1)) + "px)"
        ctaText.style.opacity = String(mix(0, 1, seg(p, 0.3, 0.9)))
      }
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    tick()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
      cancelAnimationFrame(raf)
    }
  }, [])

  const go = (sel: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    const el = rootRef.current?.querySelector(sel)
    if (el) el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  return (
    <div ref={rootRef} className="hs-root">
      <div className="hs-navwrap">
        <nav className="hs-nav" aria-label="Main">
          <a className="hs-logo" href="#" onClick={go(".hs-hero")}>
            {BRAND}
          </a>
          <div className="hs-links">
            <a href="#" onClick={go(".hs-services")}>
              <Roll>Services</Roll>
            </a>
            <a href="#" onClick={go(".hs-feat")}>
              <Roll>Featured Work</Roll>
            </a>
            <a href="#pricing" onClick={openPricing}>
              <Roll>Pricing</Roll>
            </a>
            <a href="#" onClick={go(".hs-contact")}>
              <Roll>Contact</Roll>
            </a>
          </div>
          <button type="button" className="hs-menu-btn" aria-label="Menu" aria-expanded={menuOpen} aria-controls="hs-mobmenu" onClick={() => setMenuOpen((o) => !o)}>
            <i />
            <i />
            <i />
          </button>
          <button type="button" className={"hs-hire-btn" + (hireToken ? " hs-hire-pulse" : "")} onClick={() => { setMenuOpen(false); setHireOpen(true) }}>
            <Roll>
              {hireToken ? (
                <>
                  <span className="hs-hl">Complete Onboarding</span>
                  <span className="hs-hs">Onboarding</span>
                </>
              ) : (
                "Get Hired"
              )}
            </Roll>
          </button>
          {menuOpen && (
            <div className="hs-mobmenu" id="hs-mobmenu">
              <a href="#" onClick={(e) => { setMenuOpen(false); go(".hs-services")(e) }}>Services</a>
              <a href="#" onClick={(e) => { setMenuOpen(false); go(".hs-feat")(e) }}>Featured Work</a>
              <a href="#pricing" onClick={(e) => { setMenuOpen(false); openPricing(e) }}>Pricing</a>
              <a href="#" onClick={(e) => { setMenuOpen(false); go(".hs-contact")(e) }}>Contact</a>
            </div>
          )}
        </nav>
      </div>

      {/* 1 — hero (gray) */}
      <section className="hs-hero" style={{ height: "100svh" }}>
        <div className="hs-hero-card">
          <div className="hs-hero-art">
            <img className="hs-hero-plate" src={tpl("hero")} alt="" width={1536} height={1024} />
            <span className="hs-hero-glow" />
            <img className="hs-hand hs-hand-top" src={tpl("hand-top")} alt="" width={500} height={400} />
            <img className="hs-hand hs-hand-bottom" src={tpl("hand-bottom")} alt="" width={516} height={444} />
          </div>
          <div className="hs-hero-copy">
            <h1 className="hs-display" aria-label={BRAND}>
              <span className="hs-line">
                <ScrambleText text="HEIMER" duration={1400} />
              </span>
              <span className="hs-line">
                <ScrambleText text="STUDIOS" duration={1600} />
              </span>
            </h1>
          </div>
          <div className="hs-hero-foot">
            <span>{clock || " "}</span>
            <span className="hs-explore" aria-hidden="true">
              <span>Scroll to Explore</span>
              <span>Scroll to Explore</span>
            </span>
            <span>IND, IST</span>
          </div>
        </div>
      </section>

      {/* 2 — manifesto */}
      <section className="hs-manifesto hs-dots">
        <div className="hs-mstage">
          <p className="hs-mtext" aria-label={MANIFESTO}>
            {words.map((w, i) => (
              <span key={i} className="hs-word" aria-hidden="true">
                {w}{" "}
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* 2b — software marquee */}
      <section className="hs-tools" id="tools" aria-labelledby="hs-tools-title">
        <p id="hs-tools-title" className="hs-tools-label">Tools we work with</p>
        <ul className="hs-sr">
          {SOFTWARE.map((t) => (
            <li key={t.name}>{t.name}</li>
          ))}
        </ul>
        <div className="hs-marquee" aria-hidden="true">
          <div className="hs-mtrack">
            {[0, 1, 2, 3].map((k) => (
              <div className="hs-mset" key={k}>
                {SOFTWARE.map((t) => (
                  <span className="hs-tool" key={t.name}>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d={t.path} />
                    </svg>
                    {t.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 — our services */}
      <section className="hs-services">
        <header className="hs-head">
          <h2 className="hs-display hs-h2">
            <ScrambleText text="OUR SERVICES" duration={1400} />
          </h2>
          <p>Here&rsquo;s what we provide</p>
        </header>
        <div className="hs-rows">
          {SERVICES.map((s) => (
            <article key={s.title} className="hs-row">
              <h3>{s.title}</h3>
              <ul>
                {s.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {(() => {
                const items = SERVICE_WORKS[s.title] ?? []
                return (
                  <button type="button" className={"hs-wbox" + (items.length === 0 ? " hs-wbox-empty" : "")} onClick={() => setShowcase(s.title)} aria-label={"View " + s.title + " works"}>
                    {items.length === 0 ? <span className="hs-wquote">{EMPTY_WORK_QUOTE}</span> : <><span className="hs-wstack">
                      {items.slice(0, 3).map((m, i) => (
                        <span key={i} className={"hs-wcard hs-wc" + i}><Thumb m={m} /></span>
                      ))}
                    </span>
                    <span className="hs-wmeta">
                      <b>View Works →</b>
                    </span></>}
                  </button>
                )
              })()}
            </article>
          ))}
        </div>
      </section>

      {showcase && <Showcase title={showcase} onClose={closeShowcase} />}
      {enqOpen && !pricingOpen && <EnquiryModal picked={[]} onRemove={() => {}} onClose={closeEnq} email={EMAIL} />}
      {pricingOpen && <PricingPage email={EMAIL} onClose={closePricing} />}
      {agreementOpen && <ClientAgreement onClose={closeAgreement} />}
      {hireOpen && <HireModal token={hireToken} onClose={closeHire} onFinished={finishHire} />}

      {/* 4 — featured work: everything in one grid */}
      <section className="hs-feat">
        <header className="hs-head">
          <h2 className="hs-display hs-h2">
            <ScrambleText text="FEATURED WORK" duration={1400} />
          </h2>
          <p>A look at what we&rsquo;ve made</p>
        </header>
        <div className="hs-grid">
          {FEATURED.map((w, i) => (
            <button type="button" key={w.src} className={"hs-tile hs-" + w.aspect} onClick={() => setFeatOpen(i)} aria-label={"Open " + w.title}>
              <Thumb m={w} />
              {w.type === "video" && <span className="hs-sc-play" aria-hidden="true">▶</span>}
              <span className="hs-tcap">
                <b>{w.title}</b>
              </span>
            </button>
          ))}
        </div>
        {featOpen !== null && FEATURED[featOpen] && <Lightbox m={FEATURED[featOpen]} onClose={closeFeat} />}
      </section>

      {/* 5 — contact */}
      <section className="hs-contact">
        <header className="hs-head">
          <h2 className="hs-display hs-h2">
            <ScrambleText text="GET IN TOUCH" duration={1400} />
          </h2>
          <p>Have a project in mind? Let&rsquo;s talk.</p>
        </header>
        <div className="hs-people">
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={"mailto:" + EMAIL} onClick={openEnq} aria-label={"Email " + EMAIL}>
              <GmailMark />
            </a>
            <h3>Gmail</h3>
            <p>Projects, quotes &amp; questions</p>
            <div className="hs-plinks">
              <a className="hs-mailto" href={"mailto:" + EMAIL} onClick={openEnq}>
                {EMAIL}
              </a>
            </div>
          </div>
          {STUDIO_PHONE && (
            <div className="hs-person">
              <a className="hs-avatar hs-avatar-social" href={"tel:" + STUDIO_PHONE.replace(/[^\d+]/g, "")} aria-label={"Call " + STUDIO_PHONE}>
                <PhoneMark />
              </a>
              <h3>Phone</h3>
              <p>Talk to us directly</p>
              <div className="hs-plinks">
                <a href={"tel:" + STUDIO_PHONE.replace(/[^\d+]/g, "")}>{STUDIO_PHONE}</a>
              </div>
            </div>
          )}
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Heimer Studios on Instagram">
              <InstagramMark />
            </a>
            <h3>Instagram</h3>
            <p>Reels, breaks &amp; behind the scenes</p>
            <div className="hs-plinks">
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                {INSTAGRAM_HANDLE}
              </a>
            </div>
          </div>
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={LINKEDIN_URL} target="_blank" rel="noreferrer" aria-label="Heimer Studios on LinkedIn">
              <LinkedInMark />
            </a>
            <h3>LinkedIn</h3>
            <p>Connections &amp; collaborations</p>
            <div className="hs-plinks">
              <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">Heimer Studios</a>
            </div>
          </div>
          <div className="hs-person">
            <a className="hs-avatar hs-avatar-social" href={X_URL} target="_blank" rel="noreferrer" aria-label="Heimer Studios on X">
              <XMark />
            </a>
            <h3>X</h3>
            <p>Updates &amp; conversations</p>
            <div className="hs-plinks">
              <a href={X_URL} target="_blank" rel="noreferrer">@HeimerStudios</a>
            </div>
          </div>
        </div>
      </section>

      {/* 6 — closing card */}
      <section className="hs-ctawrap">
        <div className="hs-cta">
          <img className="hs-cta-img" src={tpl("statue")} alt="" loading="lazy" width={1536} height={1024} />
          <span className="hs-cta-tint" />
          <div className="hs-cta-text">
            <h2 className="hs-display hs-origin-wordmark" aria-label="Oppenheimer Studios">
              <span className="hs-origin-soft" aria-hidden="true">Oppen</span><span className="hs-origin-sharp" aria-hidden="true">heimer</span><span className="hs-origin-suffix" aria-hidden="true">studios</span>
            </h2>
            <p className="hs-origin-caption">Origin of Heimer — inspired by J. Robert Oppenheimer.</p>
          </div>
          <footer className="hs-foot">
            <span>&copy; 2026 {BRAND} | All Rights Reserved.</span>
          </footer>
        </div>
      </section>
    </div>
  )
}
