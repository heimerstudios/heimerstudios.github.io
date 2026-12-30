# Heimer Studios client agreements

Use a dedicated standalone Apps Script project in the studio contact account. Keep the project and the spreadsheet private. Never add another editor. The hiring backend is independent.

## Set up or update

1. Run `node backend/update-client-terms.mjs` at the repository root. The order receipt includes a snapshot of the master terms and the single applicable supplement. For changes to the terms, bump the terms version in the site config, documents and script. Preserve snapshots for previous versions.
2. Paste the complete `backend/ClientAgreement.gs` in the studio's standalone Apps Script project. Run `setup` from its editor, grant permissions for the studio account, and open the logged Sheet link. Confirm that sharing is Restricted, with the studio as sole owner. Re-running setup reuses the Sheet and recreates the three project triggers.
3. In script properties, keep `HOLIDAYS_IST` in sync with the holiday dates provided with orders. Use comma-separated YYYY-MM-DD dates and include the following year. The calculator skips those dates and Sundays. Check the resulting deadline against the order at review. Without that list it skips Sundays only. Do not put payment credentials in the script. Issue invoices separately.
4. Run `testSubmit` once and check the TEST row, review email and client attachment in the studio inbox. Both messages go only to the owner. TEST rows cannot be accepted. Selecting an action on a TEST row should record a test result in the action log.
5. Deploy as a Web app, execute as the owner, access Anyone. Only the readiness response and client submission endpoints are public. For updates, edit the existing deployment and select a new version. Test the deployed endpoint and verify client email delivery before enabling the site with its /exec URL in `src/lib/client-config.ts`. To pause intake clear that URL and archive the web app deployment.
6. Run the agreement and payment tests and production build before publishing. Keep the acceptance record and dated quote with the approved scope. Arrange any additional signatures separately.

## Review an order

- Open the studio email and read the attachment. Check the reference in the Sheet in case it was sorted. Verify the contact, dates, quote, scope, permissions, fee and payment schedule. The client's typed name and email verification record are included. No studio decision is made when anyone opens an email.
- Only edit **Client note** (D, optional, shared with the client) and **Review action** (C). Enter the note first. Select **Confirm order** to send written acceptance and the advance deadline. Send the actual invoice separately. Select **Request changes** with a note to ask for a corrected submission, or **Decline order**. Never edit the signed details in place.
- Only after checking actual payment, select **Confirm advance**. Check materials and booking before kick-off. The reminder for an overdue advance never cancels a booking. **Mark lapsed** is available after the deadline.
- The edit trigger checks the Google account and rejects anonymous or other-account edits. If an action does not clear, check trigger authorisation and identity before retrying. Check **Action log** and **Decision email** after a decision. If a decision email failed and no message was sent, choose the same action again. Decisions are never automatically retried.
- The two initial emails have separate statuses. Queued or failed copies retry every 15 minutes up to three attempts in total. Choose **Retry failed email** for any remaining missing copy. A Sent status means Google accepted the send request. Check for bounces. If PDF generation fails the same details and terms are attached as UTF-8 text.
- The verification code expires after 10 minutes or five failed entries. Requests are limited by mailbox and daily quota. A retry with the same code and identical request returns the saved reference without resending copies. No code is recorded in a spreadsheet or URL. Avoid sorting or moving rows while reviewing, and never share the Sheet with clients.
