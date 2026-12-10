/**
 * Hiring flow config.
 *
 * HIRE_API_URL: paste the Google Apps Script "Web app" URL here after deploying backend/Code.gs
 * from contact.heimer.studios@gmail.com (it ends with /exec). It is a public endpoint by design;
 * all secrets (admin signing key, invite links) live in Apps Script "Script properties", never in this repo.
 *
 * TERMS_VERSION: bump this whenever the text in legal-terms.ts changes, so each acceptance
 * records exactly which version the freelancer agreed to.
 */
export const HIRE_API_URL = "https://script.google.com/macros/s/AKfycby29wqocnC6ByNq2laKnbkVuw2QLvaFsZ2DQshJJmdBsXb443KS-HxZdib2pd_q0OzA/exec";

export const TERMS_VERSION = "1.0"

export const ROLES = ["Video Editor", "3D Artist", "VFX Artist", "Motion Designer", "Graphic Designer", "Other"] as const
