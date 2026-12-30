import { site, type Catalog } from "./catalog";

// Only upgrade exact copies of pre-v1.1 defaults. Preserve custom text and all
// admin prices, gallery data and drafts. Reading does not write to the server.
const defaults = new Map<string, string>([
  ["50% advance to begin work, balance on delivery.", site.notes[0]!.points[0]!],
  ["Prices shown are starting prices. Select the packages you like and send us an enquiry for an exact quote.", site.notes[0]!.points[2]!],
  ["Rates are per minute of video. Advanced and Premium packages add effects, motion graphics and sound design on top of the basic edit.", site.notes[1]!.points[0]!],
  ["Basic includes 2 revision rounds and delivery within 24–48 hours.", site.notes[3]!.points[1]!],
  ["Advanced includes editable source files. Premium includes all source files with full usage rights.", site.notes[3]!.points[2]!],
  ["Website maintenance plans available from ₹2,000–5,000/month.", site.notes[4]!.points[1]!],
  ["Delivery within 24–48 hours", site.pricing[3]!.tiers[0]!.features[5]!],
  ["All source files with full usage rights", site.pricing[3]!.tiers[2]!.features[7]!],
  ["Delivery in 5–7 working days", site.pricing[4]!.tiers[0]!.features[6]!],
]);

export function currentPricing(data: Catalog) {
  const upgrade = (s: string) => defaults.get(s) ?? s;
  return {
    notes: data.notes.map(n => ({ ...n, points: n.points.map(upgrade) })),
    pricing: data.pricing.map(c => ({
      ...c,
      tiers: c.tiers.map(t => ({ ...t, features: t.features.map(upgrade) })),
    })),
  };
}
