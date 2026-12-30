# Client Service Agreement: backend setup (about 10 minutes, one time)

Online signing is disabled. Use the dated order and email workflow. For a future activation, configure the `HOLIDAYS_IST` Script Property with the agreed holiday dates in `YYYY-MM-DD` format, separated by commas, including dates in the next year. Share this calendar with each order. Match `CLIENT_TERMS_VERSION_` to the site version before accepting submissions. Archive the signed versions and obtain any required assignment signatures separately.

When enabled, the page on the site (`/#client-agreement`) sends each signed order to a small Google Apps Script web app. It saves the order in
a Google Sheet, emails the studio inbox a private review link, and emails the client a confirmation. This is a **separate**
Apps Script project from the freelancer hiring one, so nothing there changes.

## 1. Create the script (from contact.heimer.studios@gmail.com)
1. Log in as `contact.heimer.studios@gmail.com`, open https://script.google.com and click **New project**. Name it `Heimer Client Agreements`.
2. Delete the sample code and paste the whole of `backend/ClientAgreement.gs`. Save.
3. In the function dropdown pick **setup** and press **Run**. Allow the permissions (it needs Sheets, Mail and triggers).
   This creates the sheet "Heimer Studios - Client Agreements", the secret admin key, and a daily 9 AM check.

## 2. Add your payment details
Project Settings (gear icon) > **Script properties** > edit `PAYMENT_DETAILS` and write your bank account / UPI details exactly as you want
the client to see them. The **Accept** button stays blocked until you change this. These details are never in the website code.

## 3. Test it before going live
Run **testSubmit** from the editor. It creates a dummy order and emails the studio inbox. Open the "Review and accept" link in
that email, press Accept, and check the second email. Delete the TEST row in the sheet afterwards.

## 4. Deploy
**Deploy > New deployment > Web app**. Execute as **Me**, who has access: **Anyone**. Copy the URL that ends with `/exec`.
Open `src/lib/client-config.ts` in the website repo and paste it into `CLIENT_API_URL`. Commit and push.
Until it is pasted, the page opens but says online signing is not open yet.

If you change `ClientAgreement.gs` later, use **Deploy > Manage deployments > Edit > New version** (the URL stays the same).

## 5. Send the link to a client
- General: `https://heimerstudios.github.io/#client-agreement`
- Short-term pre-selected: `https://heimerstudios.github.io/?plan=short#client-agreement`
- Long-term pre-selected: `https://heimerstudios.github.io/?plan=long#client-agreement`

## What happens after the client signs
1. You get an email "New client order CSA-...". Check the fee against your quote, then press **Review and accept**.
2. **Accept** emails the client the advance amount, your payment details and the due date (3 Working Days, excluding Sundays and dates in HOLIDAYS_IST).
3. When the money arrives, open the same link again and press **Advance received**. Confirm the booked date, required files, access and advance before starting.
4. If the window passes unpaid, you get an email the next morning. You can mark the order **Lapsed** (the client is told).

Keep the review links private. Anyone with one can accept or decline that order. To invalidate every old link, change the `ADMIN_KEY` script property.

## Keeping things in sync
- Agreement text: `src/components/client-terms.ts` (bump `CLIENT_TERMS_VERSION` in `src/lib/client-config.ts` and `CLIENT_TERMS_VERSION_` in the script when you change it).
- Payment slabs: `src/lib/client-schedule.ts` and `scheduleFor_()` in `ClientAgreement.gs` must always match Clause 5.1.
