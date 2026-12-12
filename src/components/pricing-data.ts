/*
 * Pricing page content. Copied from "HEIMER STUDIOS — CREATIVE SERVICES & PRICING".
 * Edit prices / features here only; the page layout reads this file.
 */

/** Studio phone number shown on the pricing page contact card, e.g. "+91 98765 43210". Leave "" to hide the phone card. */
export const STUDIO_PHONE: string = "080178 45508"

export type Tier = {
  name: string
  /** small label above the price, e.g. "Starting at". Empty for custom quotes. */
  from: string
  amount: string
  /** e.g. "/min", "/design", "per project" */
  unit?: string
  /** extra tag next to the price, e.g. "Custom Quote" */
  tag?: string
  features: string[]
}

export type Category = { id: string; no: string; title: string; chip: string; sub: string; tiers: Tier[] }

export const CATEGORIES: Category[] = [
  {
    id: "short-form",
    no: "01",
    title: "Short-Form Video Editing",
    chip: "Short-Form",
    sub: "Instagram Reels • YouTube Shorts • Promotional Videos",
    tiers: [
      { name: "Basic Package", from: "Starting at", amount: "₹400", unit: "/min", features: ["Basic video cuts and trimming", "Simple captions and subtitles", "Basic transitions", "Clean editing and sequencing"] },
      { name: "Advanced Package", from: "Starting at", amount: "₹700–1,200", unit: "/min", features: ["Animated and creative captions", "Creative transitions", "Sound effects (SFX)", "Engaging pacing", "Basic motion graphics", "Visual effects and overlays"] },
      { name: "Premium Package", from: "Starting at", amount: "₹1,500–3,000", unit: "/min", features: ["High-retention editing", "Advanced motion graphics", "Custom animations", "Professional sound design", "Cinematic effects and transitions", "Advanced visual storytelling", "Premium editing style"] },
    ],
  },
  {
    id: "long-form",
    no: "02",
    title: "Long-Form Video Editing",
    chip: "Long-Form",
    sub: "YouTube Videos • Documentaries • Educational Videos • Podcasts",
    tiers: [
      { name: "Basic Package", from: "Starting at", amount: "₹600", unit: "/min", features: ["Basic cuts and trimming", "Simple transitions", "Basic subtitles", "Clean video sequencing"] },
      { name: "Advanced Package", from: "Starting at", amount: "₹1,000–1,500", unit: "/min", features: ["Animated captions", "B-roll integration", "Sound effects and sound design", "Creative transitions", "Basic motion graphics", "Engaging storytelling and pacing"] },
      { name: "Premium Package", from: "Starting at", amount: "₹2,000–3,500", unit: "/min", features: ["Advanced storytelling", "High-quality B-roll integration", "Custom motion graphics", "Professional animations", "Cinematic effects", "Advanced sound design", "High-end visual presentation"] },
    ],
  },
  {
    id: "3d-animation",
    no: "03",
    title: "3D Animation & Blender Production",
    chip: "3D Animation",
    sub: "3D Animation • Product Visualisation • Cinematic Scenes • Motion Design",
    tiers: [
      { name: "Basic 3D Production", from: "Starting at", amount: "₹3,000+", features: ["Basic 3D modelling", "Simple animations", "Basic lighting and rendering", "Simple camera movements"] },
      { name: "Advanced 3D Production", from: "Starting at", amount: "₹4,000–5,000+", features: ["Detailed 3D modelling", "High-quality animations", "Realistic lighting and rendering", "Professional camera movements", "Advanced materials and textures", "Cinematic presentation"] },
      { name: "Premium 3D Production", from: "", amount: "Custom Quote", features: ["Complex 3D environments", "Advanced modelling and simulations", "Custom assets and animations", "High-end visual effects", "Photorealistic rendering", "Professional cinematic production"] },
    ],
  },
  {
    id: "graphic-design",
    no: "04",
    title: "Graphic Designing",
    chip: "Graphic Design",
    sub: "Logo Design • Brand Identity • Social Media Creatives • Marketing Collateral",
    tiers: [
      { name: "Basic Package", from: "Starting at", amount: "₹500–1,000", unit: "/design", features: ["Social media posts, stories, banners & thumbnails", "Clean, professional layouts", "Brand-consistent colours and fonts", "2 revision rounds", "High-resolution exports (PNG/JPG/PDF)", "Delivery within 24–48 hours"] },
      { name: "Advanced Package", from: "Starting at", amount: "₹3,000–8,000", unit: "/design", features: ["Logo design with multiple concepts", "Carousels, posters, flyers & brochures", "High-converting ad creatives", "Custom illustrations and iconography", "Creative typography and compositions", "Print-ready and digital formats", "Editable source files included"] },
      { name: "Premium Package", from: "Starting at", amount: "₹25,000–75,000+", unit: "per project", features: ["Complete brand identity system", "Logo suite + brand guidelines", "Brand strategy and visual direction", "Packaging and label design", "Full marketing collateral suite", "Pitch decks and company profiles", "Dedicated designer & priority delivery", "All source files with full usage rights"] },
    ],
  },
  {
    id: "web-development",
    no: "05",
    title: "Web Development",
    chip: "Web Development",
    sub: "Business Websites • Landing Pages • E-Commerce • Web Applications",
    tiers: [
      { name: "Basic Package", from: "Starting at", amount: "₹10,000–20,000", features: ["1–5 page responsive website", "Clean, template-based professional design", "Mobile and tablet optimised", "Contact form & WhatsApp integration", "Basic SEO setup", "Social media integration", "Delivery in 5–7 working days"] },
      { name: "Advanced Package", from: "Starting at", amount: "₹30,000–70,000", features: ["Custom-designed website (up to 10–15 pages)", "CMS setup — client can self-edit content", "Smooth animations & interactive UI", "Speed and SEO-optimised structure", "Blog, booking or lead-generation features", "Analytics & security setup", "3 months free support"] },
      { name: "Premium Package", from: "Starting at", amount: "₹80,000–2,00,000+", tag: "Custom Quote", features: ["Fully custom websites, e-commerce & web applications", "Custom UI/UX design & prototyping", "Payment gateway & user account systems", "Admin panels, dashboards & API integrations", "Advanced security & performance optimisation", "Scalable architecture built for growth", "Priority support & maintenance"] },
    ],
  },
]

export type NoteGroup = { title: string; points: string[] }

export const NOTE_GROUPS: NoteGroup[] = [
  {
    title: "All projects",
    points: [
      "50% advance to begin work, balance on delivery.",
      "Final pricing depends on project complexity, scope, number of designs/pages, raw footage, production requirements and delivery timeline.",
      "Prices shown are starting prices. Select the packages you like and send us an enquiry for an exact quote.",
    ],
  },
  {
    title: "Video Editing",
    points: [
      "Rates are per minute of video. Advanced and Premium packages add effects, motion graphics and sound design on top of the basic edit.",
      "Where a range is shown, the final rate depends on the amount of raw footage, the editing style and the delivery timeline.",
      "Need both a short-form and a long-form edit? Select both packages and send one enquiry.",
    ],
  },
  {
    title: "3D Animation",
    points: [
      "Basic and Advanced prices are starting prices and grow with scene complexity, number of models and render quality.",
      "Premium 3D Production is always a custom quote. Tell us about your scene and we will price it for you.",
    ],
  },
  {
    title: "Graphic Design",
    points: [
      "Basic and Advanced prices are per design; Premium is per project.",
      "Basic includes 2 revision rounds and delivery within 24–48 hours.",
      "Advanced includes editable source files. Premium includes all source files with full usage rights.",
    ],
  },
  {
    title: "Web Development",
    points: [
      "Domain, hosting, premium themes/plugins and third-party licenses are charged separately at actuals.",
      "Website maintenance plans available from ₹2,000–5,000/month.",
    ],
  },
]

/** one-line price text, used in the enquiry window and the email */
export const priceLabel = (t: Tier) => [t.from, t.amount + (t.unit ?? ""), t.tag ? "(" + t.tag + ")" : ""].filter(Boolean).join(" ")
