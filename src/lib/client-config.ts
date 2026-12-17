/**
 * Client Service Agreement config.
 *
 * CLIENT_API_URL: paste the Google Apps Script "Web app" URL (ends with /exec) after deploying
 * backend/ClientAgreement.gs from contact.heimer.studios@gmail.com. Leave it empty until then: the page
 * opens, but submitting shows "not open yet" instead of failing. It is a public endpoint by design;
 * the admin key and payment details live in Apps Script "Script properties", never in this repo.
 *
 * CLIENT_TERMS_VERSION: bump this whenever the text in components/client-terms.ts changes, so every
 * acceptance records exactly which version the client agreed to.
 */
export const CLIENT_API_URL = ""

export const CLIENT_TERMS_VERSION = "1.0"
