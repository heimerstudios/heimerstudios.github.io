/*
 * Text shown in the onboarding "Agreement" reader. Based on:
 *   - Heimer Studios — Freelancer Onboarding Agreement & Studio Guidelines (Pre-Registration Edition): Parts 1–5
 *     (Part 6 = the profile form, Part 7 = the acceptance step; both are built into the flow itself)
 *   - Heimer Studios — Freelancer Payment Policy
 *
 * v1.2 aligns new Work Orders with Client v1.1. Retainer slabs reset monthly.
 * Earlier agreements remain in force for already accepted Work Orders.
 * Obtain professional review before use.
 *
 * Edit the text here, then bump TERMS_VERSION in src/lib/hire-config.ts.
 */

export type Block =
  | { t: "p"; text: string }
  | { t: "h"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] }

export type Doc = { id: string; title: string; subtitle: string; blocks: Block[] }

export const HIGHLIGHTS: { title: string; text: string }[] = [
  { title: "Independent contractor", text: "You are a freelancer, not an employee. No salary, PF, ESI or fixed hours." },
  { title: "Payment in rupees", text: "Your Work Order states your payout. The balance normally follows acceptance and Client payment. Mandatory deadlines take priority." },
  { title: "Rights and payment", text: "Paid contributions transfer to the Studio. An interim project licence protects delivery while payment is pending." },
  { title: "Strict NDA", text: "Client files, unreleased projects and prices are confidential. Never post them or upload them to unapproved tools." },
  { title: "Client relationships", text: "Do not bypass active Orders. Report direct project approaches within 24 hours. Clause 10 limits misuse of confidential information." },
  { title: "Owner-only software", text: "Studio software and Blender addons are built only by the owners. Freelancers have no role in them or claim to them." },
  { title: "Short film is optional", text: "The Studio's own short film is unpaid, credit-based and needs a separate signed agreement." },
]

export const AGREEMENT: Doc = {
  id: "agreement",
  title: "Freelancer Onboarding Agreement & Studio Guidelines",
  subtitle: "Pre-Registration Edition · Version 1.2",
  blocks: [
    { t: "p", text: "Read both documents before accepting. Complete the onboarding profile and record any existing client relationships before your first assignment. Version 1.2 applies to new Work Orders accepted under it. Existing accepted Work Orders keep their terms unless both sides agree in writing." },

    { t: "h", text: "Part 1 — Welcome to Heimer Studios" },
    { t: "p", text: "Heimer Studios is a creative studio offering video editing, 3D animation, VFX, motion graphics, brand identity and graphic design. We work with a distributed network of freelance artists and editors. We run our work through Slack (deadlines, announcements and progress), Discord (live chat and streaming) and Notion (briefs and tasks)." },
    { t: "p", text: "About 80% of our focus is closing and delivering paid client projects, and about 20% is building the Studio’s brand and its own assets. Paid client work always comes first." },
    { t: "p", text: "The Studio is being set up and is in the process of being legally registered. Until that happens, Part 3 is the binding agreement between you and the Studio. After registration we will move everyone to the registered entity’s formal agreement (see Clause 1 and Part 4)." },

    { t: "h", text: "Part 2 — Key Terms in Plain Language" },
    { t: "p", text: "This is a summary to help you understand Part 3. If this summary and Part 3 differ, Part 3 applies." },
    {
      t: "ul",
      items: [
        "You are an independent freelancer, not an employee. There is no salary, PF, ESI or fixed working hours.",
        "You work only on projects you accept through a Work Order. We do not guarantee any amount of work.",
        "Deadlines matter. Tell us early if you will be late. If you disappear without notice, we can reassign the work and adjust your payment.",
        "Your balance normally follows acceptance and Client payment. Mandatory payment deadlines always apply. See Payment Policy Sections 6–9 for advances, partial payments, cancellation and deductions.",
        "Full payment transfers the rights in your paid work to the Studio, subject to Clause 7. You keep pre-existing materials. The Studio can deliver the agreed rights to a paying Client.",
        "Client files, unreleased projects and prices are strictly confidential. Do not post them or upload them to unapproved tools.",
        "Do not bypass the Studio on active jobs or use confidential information to divert work. Forward direct project approaches within 24 hours. See Clause 10 for the limited 12-month protection and exceptions.",
        "Use Client work publicly only after Client release and specific written permission from the Client and Studio.",
        "Our software and Blender addons are built only by the Studio’s owners. Freelancers have no role in them and no claim to them.",
        "The Studio’s own short film is optional, unpaid and credit-based. It needs a separate signed agreement.",
        "You must be 18 or older.",
      ],
    },

    { t: "h", text: "Part 3 — Terms of Engagement" },
    { t: "p", text: "This Agreement is between Heimer Studios, a creative studio in the process of being legally registered (the “Studio”), acting through its founders, Ayush Kashyap and Tanmay (together, the “Signatory”), and the person whose details are given in the onboarding profile (the “Freelancer”). It takes effect on the date of acceptance." },
    { t: "p", text: "In this Agreement: “Parties” means the Studio and the Freelancer. “Client” means any person or business for whom the Studio does, or is pitching for, paid work. “Client Materials” means all files, footage, assets, scripts and information that a Client or the Studio gives the Freelancer for a project. “Pre-Existing Materials” means material the Freelancer created before, and outside, a Work Order. “Work Order” has the meaning in Clause 4.1. Words such as Project Value, Studio Share and Final Acceptance have the meaning given in the Freelancer Payment Policy." },

    { t: "h", text: "1. Interim Status and Transfer to the Registered Entity" },
    { t: "p", text: "1.1 The Studio is not yet a registered legal entity. Until it is registered, the Signatory signs this Agreement as founders on behalf of the Studio." },
    { t: "p", text: "1.2 The Studio will notify the Freelancer within 7 days of registration. Document the new entity, effective date, billing, rights, obligations, accrued payments and any required consents in writing. The original parties remain responsible until a valid transfer takes effect." },
    { t: "p", text: "1.3 After registration the Studio will ask the Freelancer to sign the registered entity’s Master Freelancer Terms & Conditions. The Freelancer agrees to review and sign them within 14 days to keep receiving new Work Orders. Work Orders already accepted continue under this Agreement unless both sides agree otherwise." },

    { t: "h", text: "2. Eligibility and Information" },
    { t: "p", text: "2.1 The Freelancer confirms that they are at least 18 years old and competent to contract under the Indian Contract Act, 1872, and that every detail given in the onboarding profile is true." },
    { t: "p", text: "2.2 The Freelancer provides their own equipment, software licences, internet and workspace." },

    { t: "h", text: "3. Independent Contractor Status" },
    { t: "p", text: "3.1 The Freelancer is an independent contractor. Nothing here creates employment, partnership, joint venture or agency, and the Freelancer has no authority to bind the Studio or speak to Clients on its behalf." },
    { t: "p", text: "3.2 The Freelancer is not entitled to salary, provident fund, ESI, gratuity, bonus, leave or insurance, and is responsible for their own taxes and registrations (including GST where applicable)." },

    { t: "h", text: "4. Work Orders, Deadlines and Revisions" },
    { t: "p", text: "4.1 Each Work Order is a written offer on Slack, Notion, Discord or email. It binds both parties when accepted. The Freelancer may decline. Match it to the Client Order by project ID and, for retainers, month. List the role, paid amount, output count, formats, versions, references, included source files, milestones, feedback rounds, extra rates, approved tools, release limits, support window and authorised contact. Keep individual payouts private." },
    { t: "p", text: "4.1A For Client work the Studio confirms kick-off after written Client acceptance, the required cleared advance, usable materials and the booked start date. Do not begin before confirmation. Working Days are Monday to Saturday in IST excluding the shared holiday calendar. Other days are calendar days. Count periods from the following day." },
    { t: "p", text: "4.2 The Studio is not obliged to offer any minimum amount of work." },
    { t: "p", text: "4.3 Meet confirmed deadlines and supply final renders and organised editable files to the Studio in the agreed formats and channel, subject to the licence exceptions in Clause 8.1. The Studio decides what passes to the Client under its package and Order." },
    { t: "p", text: "4.4 Include two revision rounds per Deliverable unless the Work Order specifies a different allowance. One round means one consolidated set from the authorised approver through the Studio. New scope, concept or extra rounds require the agreed change, fee and dates in writing before work. The Studio obtains Client approval first or funds the change itself." },
    { t: "p", text: "4.4A For 15 days from Client delivery, correct verifiable technical defects you caused within scope at no extra charge. This does not consume revisions. The Studio records the delivery date and agrees a latest coverage date in the Work Order before acceptance. A delayed launch cannot extend that date without written agreement. Acknowledge a report within one Working Day and agree a repair date. If unavailable, promptly provide the files for a replacement. Longer included support or paid maintenance must be agreed separately." },
    { t: "p", text: "4.5 Report risks immediately, where possible 24 hours ahead. The Studio will confirm pauses, revised deadlines and restart dates in writing. Client or Studio delays move the affected deadline by at least the delay. No delay deduction applies to those days. Confirm availability before rescheduling. Agree rush work and any extra payment before starting." },

    { t: "h", text: "5. Missed Deadlines and Non-Responsiveness" },
    { t: "p", text: "5.1 If the Freelancer misses a deadline without notice, or does not respond for more than 48 hours during an active Work Order, the Studio may by written notice reassign all or part of the work and require all work-in-progress files within 24 hours." },
    { t: "p", text: "5.2 The Freelancer is then paid only for the portion delivered and usable, as assessed under Clause 5.4. The Studio may also set off the reasonable extra cost of completing or redoing the work, and any documented Client refund or penalty directly caused by the delay, up to the fee for that Work Order. The Parties agree this is reasonable compensation under Section 74 of the Indian Contract Act, 1872, and not a penalty." },
    { t: "p", text: "5.3 Illness, emergencies and force majeure are treated fairly if the Freelancer informs the Studio promptly with reasonable proof, and no set-off under Clause 5.2 applies in that case. Clauses 5.4 and 5.5 still apply." },
    { t: "p", text: "5.4 “Usable” means work that the Studio, or another artist, can pick up and finish without redoing it. The Studio checks these points: (a) the work follows the Work Order, the brief and the approved references for the stage reached; (b) the project files are organised and complete, with permitted linked files and approved substitutes under Clause 8.1, and files named as in Part 4.4; (c) the work is in the formats and software version the Work Order asks for; and (d) there is no unresolved licence problem under Clause 8." },
    { t: "p", text: "Within 2 working days after the Studio receives the work-in-progress files, the Studio will record a written assessment and send it to the Freelancer. The assessment is a checklist marking each point above as pass or fail with a short reason, and it states the share of the Work Order’s deliverables or milestones that counts as usable. The Freelancer may reply in writing within 3 working days, and the Studio will confirm or correct the assessment within 2 working days after that reply. Payment under Clause 5.2 follows the final assessment. If a failed point can be fixed quickly, the Studio may fix it and deduct only the reasonable cost of the fix, shown in the assessment, instead of treating the work as unusable. If the Freelancer does not hand over the files, the Studio assesses only what it already holds in the shared project folder." },
    { t: "p", text: "5.5 For withdrawal, breach or a failure assessed under this clause, refund only the documented unearned advance after the final assessment. The Studio may set it off once against amounts owed and will give a written statement. Any balance is due within 7 days of notice. A protected advance is never reclaimed because of Client default, delay or no-fault cancellation under Payment Policy Section 7." },

    { t: "h", text: "6. Payment" },
    { t: "p", text: "6.1 Fees, the Studio’s share, payment timelines, tax treatment and cancellation payouts are set out in the Freelancer Payment Policy, which forms part of this Agreement." },
    { t: "p", text: "6.2 Payment is made only to a bank account or UPI ID in the Freelancer’s own name. The Studio deducts tax at source where the law requires and provides the certificate." },

    { t: "h", text: "7. Intellectual Property in Paid Work" },
    { t: "p", text: "7.1 On full payment of the amount due for the Work Order, the Freelancer assigns to the Studio the copyright and transferable rights in the identified paid contributions, including edits, designs, models, rigs, textures, renders, animation, project-specific code and working files. For early closure identify the paid versions and apply Clauses 5 and 16 and the Payment Policy. The agreed fee includes consideration for the transfer, subject to mandatory rights and royalties." },
    { t: "p", text: "7.1A Until assignment, the Freelancer grants a non-exclusive worldwide licence to the Studio to use, review, adapt and finish the work for that project, including through authorised replacement artists. Once the Client has paid for the relevant version, project or month, the Studio may sublicense the agreed commercial use, adaptation and publication to the Client, including via platforms and production partners, pending assignment. This does not waive payment or extend its deadline. Background and third-party licence restrictions still apply." },
    { t: "p", text: "7.2 The assignment covers all rights under Section 14 of the Copyright Act, 1957, in all media and formats, worldwide, for the full term of copyright, including the right to modify, sublicense and transfer to the Client. The Parties agree that Section 19(5) and 19(6) defaults do not apply and that the assignment will not lapse for non-exercise under Section 19(4)." },
    { t: "p", text: "7.3 To the extent the law allows, the Freelancer waives moral rights claims under Section 57 of the Copyright Act, 1957, over modification or non-credit of the work, unless the Work Order promises credit." },
    { t: "p", text: "7.4 The Freelancer keeps their own Pre-Existing Materials and grants the Studio a perpetual, worldwide, royalty-free, sublicensable licence to use any such materials embedded in the delivered work." },

    { t: "h", text: "8. Originality, Licences and AI" },
    { t: "p", text: "8.1 Use original work and properly licensed software, plugins, fonts, music, models, stock and code. Supply licence evidence, usage limits, expiry and attribution. For restricted source assets provide approved licensed links, outlined or rendered substitutes and instructions for reopening the files. Never redistribute restricted material. Approved alternatives count as complete under Clauses 4 and 5." },
    { t: "p", text: "8.2 Generative AI may not be used to create any part of a deliverable without approval from the Studio, and never where a Client prohibits it." },
    { t: "p", text: "8.3 The Freelancer will tell the Studio about any third-party asset used and its licence, and will indemnify the Studio for loss caused by infringing material they supplied or used." },

    { t: "h", text: "9. Confidentiality" },
    { t: "p", text: "9.1 Confidential Information includes Client files, raw footage, 3D assets, scripts, pricing and rates, client lists, unreleased projects, the contents of Slack, Notion and Discord, Studio software and the terms of this Agreement." },
    { t: "p", text: "9.2 Use confidential information only for the Work Order. Never post unreleased material or upload files to tools outside the job’s written list, including transcription, storage and AI services. The Studio first checks Client permission or disclosed non-training use and all stricter Client instructions. Permission to use a tool does not by itself authorise a particular upload." },
    { t: "p", text: "9.3 Limit access to authorised people and secure each transfer. Contain any suspected leak, preserve evidence and alert the Studio immediately, within 24 hours at the latest or sooner where required. Cooperate on investigation and notices. Return or delete local and shared copies within 7 days of a Studio request or the end of that assignment, whichever is earlier. Confirm completion, isolate mandatory records and expire restricted backups on the agreed cycle. Obtain fresh controlled access if a correction needs it." },
    { t: "p", text: "9.4 This does not cover information that is public through no fault of the Freelancer, was independently developed, or must be disclosed by law. This Clause continues for five years after the engagement ends, and for as long as Client Materials and trade secrets stay confidential." },

    { t: "h", text: "10. Non-Solicitation of Clients" },
    { t: "p", text: "10.1 Do not deliberately bypass the Studio on an active Work Order. During the engagement and for 12 months after your last affected Work Order ends, do not misuse confidential contacts, briefs or pricing to divert that Client’s work. Clause 9 continues independently. This does not prevent lawful work or general marketing." },
    { t: "p", text: "10.2 Forward direct approaches about Studio projects to the Studio within 24 hours. An unsolicited approach alone is not a breach. Existing independent clients and unrelated work remain open. Record existing relationships in the onboarding profile or a dated written list acknowledged by both parties before taking an affected assignment. Limit disclosure to information you may share." },
    { t: "p", text: "10.3 These protections apply only to the extent permitted by law. A general advertisement, an independently obtained opportunity or accepting work without diversion or misuse after an Order ends is outside the restriction." },
    { t: "p", text: "10.4 While a Work Order is active, the Freelancer must not (a) contact a Client about the project, price, payment or future work unless the Studio has asked them to; (b) offer a Client a discount or a separate deal; or (c) accept any payment or other benefit from a Client for Studio work. This is a serious breach and the Studio may act on it at once under Clause 16.2. A Client’s approach that the Freelancer did not encourage is not a breach if the Freelancer tells the Studio within 24 hours, as Clause 10.2 requires." },

    { t: "h", text: "11. Portfolio and Showreel Use" },
    { t: "p", text: "11.1 For Client work, wait until the Client releases it publicly. Obtain written Client and Studio permission for the exact cut, channel and credit before posting. A private Order or third-party restriction takes priority. For Studio-only work follow its separate release and written permissions." },
    { t: "p", text: "11.2 Credit approved work as “Work done for Heimer Studios” unless another credit was agreed. Never disclose confidential information. Remove the work within 48 hours of notice if permission is withdrawn." },
    { t: "p", text: "11.3 The Freelancer may give the Studio permission to showcase their best work on its website piece by piece. The Studio will not do so without that permission, and will identify the Freelancer only by their public username (given in the onboarding profile), never by their real name. For the Studio’s own short films and internal work, the Studio will credit the Freelancer and mention their name and role." },

    { t: "h", text: "12. Studio Software and Products" },
    { t: "p", text: "12.1 This restriction concerns the Studio’s own products, not Client web builds under a Work Order. The Studio’s software, Blender addons and tools are developed only by the Studio’s owners. Freelancers have no role in development, no access to source code and no right or claim in any such product." },
    { t: "p", text: "12.2 Any feedback or ideas the Freelancer gives about these products are assigned to the Studio without payment. The Freelancer will not use Confidential Information to build a competing product." },

    { t: "h", text: "13. Optional Unpaid Short Film Programme" },
    { t: "p", text: "13.1 The Studio may invite freelancers to join an internal short film that is unpaid and credit-based. Joining is voluntary and requires a separate signed Unpaid Creative Collaboration & IP Assignment Agreement. Nothing in this Agreement obliges the Freelancer to join, and paid Client work always has priority over it." },

    { t: "h", text: "14. Conduct" },
    { t: "p", text: "14.1 The Freelancer will behave respectfully, will not harass or discriminate against anyone, will not plagiarise, and will not misrepresent themselves or the Studio." },

    { t: "h", text: "15. Personal Data" },
    { t: "p", text: "15.1 The Studio collects only the information needed for engagement, payment and tax compliance, and handles it in line with the Digital Personal Data Protection Act, 2023. The Freelancer consents to this. The Studio does not need an Aadhaar copy, and PAN and bank or UPI details are collected only when the first payment is due." },
    { t: "p", text: "15.2 Where Client Materials contain personal data (such as faces or voices), the Freelancer will treat it as confidential and use it only as instructed." },

    { t: "h", text: "16. Term and Termination" },
    { t: "p", text: "16.1 Either party may end the agreement with 7 days’ written notice. Accepted Work Orders continue unless agreed otherwise or ended under Clauses 5, 16.2 or Payment Policy Section 7. The Studio will identify any cancelled Order and its stop date in writing. Stop new work then, secure the handover and record the stage reached." },
    { t: "p", text: "16.2 The Studio may end this Agreement or any Work Order immediately, by written notice (a Slack or email message is enough), for breach of Clauses 8 to 12 (including direct dealing with a Client under Clause 10.4), misrepresentation, infringement, misconduct or repeated missed deadlines. If the Studio suspects such a breach, it may suspend the Freelancer’s access to project files and Studio channels at once while it checks, and will tell the Freelancer the reason in writing within 2 working days." },
    { t: "p", text: "16.3 On ending, hand over all work in progress and Client Materials securely. For fault or withdrawal apply the usable-work assessment under Clause 5. For other cancellations apply Payment Policy Section 7. Clauses 5–12 and 15–20 and accrued payment rights continue as needed for the stated periods, payment, corrections and handover." },

    { t: "h", text: "17. Liability" },
    { t: "p", text: "17.1 Except for mandatory rights, fraud and wilful misconduct, the Studio’s liability to the Freelancer under a Work Order is limited to its unpaid fee and neither side is liable for indirect loss. Each side must promptly report claims and cooperate in defence and mitigation. No incident creates an automatic deduction. Only Payment Policy Section 8 adjustments apply." },

    { t: "h", text: "18. Governing Law and Disputes" },
    { t: "p", text: "18.1 This Agreement is governed by the laws of India, including the Indian Contract Act, 1872 and the Copyright Act, 1957. The Parties will first try to resolve a dispute in good faith for 15 days after written notice. After that, the courts at Shamli, Uttar Pradesh, India have exclusive jurisdiction where competent, subject to mandatory forums and urgent protective relief." },

    { t: "h", text: "19. Electronic Acceptance and Stamping" },
    { t: "p", text: "19.1 The Freelancer may record acceptance through the onboarding link. Keep the accepted versions, name, date, Work Orders, amendments and payment evidence. Identify works, versions, rights, territory, term and consideration in the signed record. Each assigning rights holder or authorised agent signs the assignment on paper or by a legally effective electronic method. A typed name alone does not replace a required signature. The Studio arranges applicable stamping." },

    { t: "h", text: "20. General" },
    { t: "p", text: "20.1 Both parties must agree changes in writing. Specific signed amendments prevail, then the accepted Work Order for its scope, fee and timing, then the Payment Policy for money and this Agreement for other matters. Preserve mandatory law and express Client protections. The Freelancer may not assign or subcontract work without written consent. If a provision is invalid the remainder still applies." },
    { t: "p", text: "20.2 The Freelancer confirms that they have read and understood this Agreement and have had the chance to take independent advice." },
    { t: "p", text: "20.3 Wherever this Agreement or the Payment Policy asks for written notice or a written message, a message on Slack or Notion, or an email, is enough. Emails to the Studio go to contact.heimer.studios@gmail.com, and emails to the Freelancer go to the address given in the onboarding profile." },

    { t: "h", text: "Part 4 — Studio Guidelines: How We Work Now and After Registration" },
    { t: "h", text: "4.1 Our registration plan" },
    { t: "p", text: "We are registering the Studio as a legal entity. When that happens you will see these changes:" },
    {
      t: "ul",
      items: [
        "Your Work Orders and agreements will be in the name of the registered entity.",
        "You will be asked to sign the registered entity’s Master Freelancer Terms & Conditions.",
        "Payments will come from the Studio’s business bank account.",
        "We will need your PAN for tax deduction. If you are GST-registered, you will send GST invoices.",
        "We will issue TDS certificates where tax is deducted.",
        "Your credits, rates and project history stay with you.",
      ],
    },
    { t: "h", text: "4.2 How a project runs" },
    {
      t: "ul",
      items: [
        "Brief. The Studio shares the brief and Work Order on Notion or Slack.",
        "Accept. You accept or decline within 24 hours.",
        "Kick-off. You get files, references, deadline and revision rules.",
        "Check-ins. You post short progress updates on Slack at the points agreed in the Work Order.",
        "Review. The Studio reviews and sends feedback.",
        "Revisions. You make the included revision rounds.",
        "Delivery. You send final renders and organised project files.",
        "Payment. You are paid as per the Payment Policy.",
        "Credit. Follow Clause 11 for release and written permission from both the Client and the Studio.",
      ],
    },
    { t: "h", text: "4.3 Communication rules" },
    {
      t: "ul",
      items: [
        "Agree check-in hours in the Work Order and check Slack at least every 6 hours during agreed availability. No continuous on-call duty is assumed.",
        "Report problems early. A late warning is better than silence.",
        "Do not contact Clients directly unless the Studio asks you to.",
        "Use Slack and Notion for deadlines and progress, and Discord for live chat and streaming.",
      ],
    },
    { t: "h", text: "4.4 File and delivery standards" },
    {
      t: "ul",
      items: [
        "Name files clearly with project, version and date.",
        "Include all permitted linked files and provide licence records and approved alternatives for restricted assets.",
        "Deliver both the final render and the native project files unless the Work Order says otherwise.",
        "Keep secure backups through handover subject to Clause 9.3. The Studio retains the agreed correction copy.",
      ],
    },
    { t: "h", text: "4.5 Quality" },
    { t: "p", text: "Work should match the brief and the agreed references, be technically clean, and be ready to deliver without hidden fixes. If the brief is unclear, ask before you start." },
    { t: "h", text: "4.6 Tools and licences" },
    { t: "p", text: "Use legally licensed software and assets only. Free assets are allowed only if their licence allows commercial use. Tell us what you used." },
    { t: "h", text: "4.7 Security" },
    { t: "p", text: "Keep Client files on your own device or storage the Studio has approved, use strong passwords and two-factor login, and never share your Studio accounts." },
    { t: "h", text: "4.8 Credits and growth" },
    { t: "p", text: "With your permission, we may showcase your best work on our website and social media, and we will show only your work and skill, never your real name. In the Studio’s own short films and internal work, you get full credit with your name and role. Freelancers who deliver well and on time may be invited to a core group with first access to new projects. This is an intention, not a promise." },
    { t: "h", text: "4.9 Short film programme" },
    { t: "p", text: "The optional unpaid short film requires a separate signed agreement on rights, credit, release and permitted showreel use. An expression of interest is not consent to unpaid work." },
    { t: "h", text: "4.10 Studio software" },
    { t: "p", text: "The Studio will also build and sell its own Blender addons and creative tools. Only the Studio’s owners work on these. They are not freelancer projects." },
    { t: "h", text: "4.11 Code of conduct" },
    { t: "p", text: "Be respectful, give credit to others, don’t copy other artists’ work, and keep Studio matters inside the Studio." },
    { t: "h", text: "4.12 If something goes wrong" },
    { t: "p", text: "Tell the Studio on Slack or email as soon as you can. For a payment issue, follow the process in the Payment Policy. For anything else, the Studio will reply within 3 working days. If it cannot be resolved, Clause 18 applies." },

    { t: "h", text: "Part 5 — What We Promise You" },
    {
      t: "ul",
      items: [
        "Clear Work Orders before you start.",
        "Fair, on-time payment as set out in the Payment Policy.",
        "Credit where it is due.",
        "Respect for your time and for your own work.",
        "No pressure to work for free. The short film is always your choice.",
      ],
    },
  ],
}

export const PAYMENT: Doc = {
  id: "payment",
  title: "Freelancer Payment Policy",
  subtitle: "Version 1.2 · Forms part of the Freelancer Onboarding Agreement",
  blocks: [
    { t: "h", text: "1. The Simple Version" },
    {
      t: "ul",
      items: [
        "The Client pays the Studio. The Studio keeps a share and the freelancer pool receives the balance, split by role on team jobs.",
        "The Studio’s share depends on the size of the project, using the slabs in Section 3.",
        "You see your exact payout in rupees in the Work Order before you accept any project.",
        "The balance is normally due within 7 days after both Final Acceptance and Client payment. Section 6 covers advances, part payments and mandatory deadlines. Section 7 governs cancellations.",
        "The optional short film requires its own signed agreement. Other internal work follows Section 12.",
      ],
    },

    { t: "h", text: "2. Key Terms" },
    {
      t: "ul",
      items: [
        "Project Value is the agreed Client service fee excluding GST and approved at-cost reimbursements. Combine all packages in a single project once. Use each retainer month as a separate project, combining that month’s services and approved additions once. Do not re-count carried work, unrelated projects or a buyout for unused future capacity.",
        "Studio Share: the part of the Project Value the Studio keeps.",
        "Freelancer Pool: the Project Value minus the Studio Share. On a team project the Studio allocates it between the freelancers and records each share.",
        "Final Acceptance occurs when the Studio confirms final work in writing or the Client approves the final version, including deemed final approval under the Client Order. Earlier draft sign-off never suffices. Within 3 Working Days of delivery the Studio confirms acceptance or gives specific feedback. Covered technical corrections do not reopen accepted amounts.",
        "Client Payment Received means cleared service fees credited to the Studio for that job or month, including lawful Client TDS evidenced by a deduction statement pending the certificate. Count a verified withholding once. Exclude GST and at-cost expenses. The Studio reconciles tax evidence without reducing the agreed freelancer payout for a Client shortfall.",
      ],
    },

    { t: "h", text: "3. Studio Share Slabs" },
    { t: "p", text: "The Studio Share is worked out in slabs, like income-tax slabs. Each portion of the Project Value has its own rate, so a bigger project increases the total pool. The slabs are applied once, to the whole Project Value, even when several freelancers share the Freelancer Pool." },
    {
      t: "table",
      head: ["Portion of Project Value", "Studio Share", "Freelancer Pool"],
      rows: [
        ["First ₹5,000", "20%", "80%"],
        ["₹5,001 to ₹10,000", "30%", "70%"],
        ["Above ₹10,000", "40%", "60%"],
      ],
    },
    { t: "p", text: "How ₹16,000 is worked out: 20% of the first ₹5,000 (₹1,000), plus 30% of the next ₹5,000 (₹1,500), plus 40% of the remaining ₹6,000 (₹2,400), which makes a Studio Share of ₹4,900." },
    { t: "p", text: "Worked examples:" },
    {
      t: "table",
      head: ["Project Value", "Studio Share", "Freelancer Pool", "Studio share overall"],
      rows: [
        ["₹5,000", "₹1,000", "₹4,000", "20%"],
        ["₹10,000", "₹2,500", "₹7,500", "25%"],
        ["₹16,000", "₹4,900", "₹11,100", "30.6%"],
        ["₹20,000", "₹6,500", "₹13,500", "32.5%"],
        ["₹40,000", "₹14,500", "₹25,500", "36.25%"],
      ],
    },
    { t: "p", text: "A later Studio discount does not reduce the agreed freelancer amount. Keep accepted allocations when the scope grows and record any additions before extra work. Rush, revision, restart and other approved service charges enter the same fee base once. State the share for the affected Freelancer and any extra costs in the revised Work Order. The Studio funds any goodwill work it authorises without billing the Client." },
    { t: "p", text: "Monthly example. A ₹20,000 monthly retainer yields a pool of ₹13,500 each month, or ₹40,500 over three complete paid months before team allocation and individual deductions. Never apply the slabs to the three-month total." },

    { t: "h", text: "4. What the Studio Share Covers" },
    { t: "p", text: "The Studio Share pays for finding and winning the Client, briefs and Client communication, project management and reviews, quality control, software and tool costs, bank and payment fees, the Studio’s tax and compliance costs, and the cost of chasing Clients who pay late. Apart from the items in Section 8, nothing else is taken out of your payout." },

    { t: "h", text: "5. Team Projects" },
    { t: "p", text: "For team projects, the Studio keeps a private allocation record. Each person receives their own role and exact amount." },
    {
      t: "ul",
      items: [
        "The Freelancer Pool is a hard cap. The total of all amounts on a Work Order, including any minimum fee or bonus the Studio chooses to offer, can never be more than the Freelancer Pool.",
        "The Studio decides the team size. It will not split the Pool into amounts too small to be worth the work. Each person sees their own rupee amount before accepting and is free to decline (Clause 4.1 of the Agreement).",
        "If someone leaves a team project, the Studio may reassign their unpaid amount, adjusted under Clause 5 of the Agreement. The total still never goes above the Pool.",
      ],
    },

    { t: "h", text: "6. When You Are Paid" },
    {
      t: "ul",
      items: [
        "Legal priority. Client payment is a condition of ordinary payout only where lawful. Every mandatory payment deadline, interest right and statutory remedy prevails over this Policy, including Sections 6 and 7, and any Work Order or general dispute clause. Record supplier status and supply, acceptance and objection dates. Where the MSMED Act applies, pay by its statutory deadline regardless of Client receipts. A written payment period cannot exceed 45 days from statutory acceptance or deemed acceptance. Without an agreed written period, pay before the statutory appointed day. Do not extend a deadline by delaying internal review.",
        "Below ₹10,000 of Project Value, pay once within 7 calendar days after the later of Final Acceptance and full Client payment for the project or month, subject to the partial-default rule below.",
        "At ₹10,000 or more, pay 30% of the agreed freelancer amount within 3 Working Days after both confirmed kick-off and receipt of the Client advance for that project or month. Pay the balance within 7 calendar days after both Final Acceptance and full Client payment for that period. Prepayment alone does not make all work complete.",
        "Scheduled Client instalments are not partial default. If the final invoice is overdue after Final Acceptance, pay the cumulative share within 7 days of the later of acceptance and default, then within 7 days of each further receipt. Multiply the agreed payout by cleared service fees divided by Project Value, capped at 100%, then subtract prior payouts once. Pay only a positive difference. Delay or default never requires return of a protected advance.",
        "The Studio follows up overdue amounts and supplies a receipt and payout statement on request. If unpaid 30 days after Final Acceptance, send written updates every 7 days until resolved. Where permitted, the unpaid balance waits for the Client’s payment. No blanket 30-day payment guarantee applies. Pay undisputed amounts when due.",
        "An advance already paid to you is not taken back because the Client pays late or defaults. It is adjusted only if the work is not delivered, under Section 8.",
        "Payment is in INR, by bank transfer or UPI, to an account in your own name.",
      ],
    },

    { t: "h", text: "7. Cancellations and Scope Changes" },
    { t: "p", text: "On no-fault cancellation the Studio confirms the stop date, stage and files in writing. Use the following percentage of your agreed fee for the affected project or month. Before confirmed kick-off no stage fee is earned. Pay separately authorised preparation at its agreed rate. A Client invoice and an editor payout have different bases." },
    {
      t: "table",
      head: ["Stage when the project is cancelled", "Your payout"],
      rows: [
        ["After kick-off, before the first draft is shared", "25%, subject to the protected advance"],
        ["First draft shared, before final approval or delivery", "60%"],
        ["After final approval or final delivery", "100%"],
      ],
    },
    { t: "p", text: "This table does not apply if you cancel or withdraw from a project yourself, or if the Studio ends a Work Order for your breach. In those cases Clauses 5 and 16 of the Agreement apply." },
    { t: "p", text: "For no-fault cancellation, the total due is the higher of the stage amount and the protected advance already paid. Credit payments once. With ₹13,500 agreed and a ₹4,050 advance, the early-stage amount is ₹3,375. The editor keeps ₹4,050 with no additional payout or clawback." },
    { t: "p", text: "For Studio cancellation, settle the unpaid amount within 7 calendar days of written cancellation. For Client cancellation, pay within 7 days of the later of written confirmation and receipt of the applicable Client cancellation amount, subject to Section 6’s legal priority. Credit funds already held. Allocate partial receipts proportionately against the agreed cancellation amount, deduct prior payouts once and report outstanding amounts every 7 days after day 30. Do not treat an unallocated client refund as freelancer fault." },
    { t: "p", text: "If the scope grows, the Studio will send a new or revised Work Order with a new amount before you do the extra work. Revision rounds beyond those in the Work Order are paid at the per-round rate written in the Work Order, or as agreed in writing before you start the extra round. The Studio will not ask for an extra round without confirming the rate." },

    { t: "h", text: "8. Adjustments and Deductions" },
    { t: "p", text: "Only these can reduce your payout:" },
    {
      t: "ul",
      items: [
        "Tax at source (TDS) where the law requires it (Section 9).",
        "Missed deadlines: payment for the usable part delivered, as assessed in writing under Clause 5.4 of the Agreement, and a set-off of the reasonable extra cost of completing the work and any documented Client refund or penalty caused by the delay, up to the fee for that Work Order (Clause 5 of the Agreement).",
        "Work that does not meet the brief after the included revisions: payment for the usable part, as assessed under Clause 5.4 of the Agreement, with a written explanation.",
        "An advance that is more than the usable work is worth: the difference is refunded or set off (Clause 5.5 of the Agreement).",
        "Unlicensed or infringing material you supplied: recovery of the resulting loss (Clause 8.3 of the Agreement).",
      ],
    },
    { t: "p", text: "Before paying, the Studio will explain any adjustment to you in writing, with figures." },

    { t: "h", text: "9. Taxes" },
    {
      t: "ul",
      items: [
        "TDS: the Studio deducts tax at source under the income-tax law in force and gives you a TDS certificate. If you do not give a PAN, tax may be deducted at a higher rate.",
        "GST: if you are registered for GST, add GST to your invoice at the applicable rate. If you are not registered, say so on your invoice.",
        "Your own tax: you are responsible for your own income tax and filings.",
      ],
    },

    { t: "h", text: "10. How to Get Paid" },
    {
      t: "ul",
      items: [
        "When your first payment is due, send your PAN and your bank account or UPI ID in your own name. Send these only by the private channel the Studio tells you, never in a public chat.",
        "Send a simple invoice with your name, PAN, address, project name, Work Order number, amount, bank or UPI details, and GST number if you have one. If you do not have an invoice, the Studio can prepare a payment advice for you.",
        "The Studio pays you and sends a confirmation message showing the amount, any deduction and the reason for it.",
      ],
    },

    { t: "h", text: "11. If There Is a Payment Problem" },
    { t: "p", text: "Tell the Studio on Slack or email within 7 days of the payment date. The Studio will reply within 3 working days and correct any error within 7 days. If it cannot be resolved, Clause 18 of the Agreement applies." },

    { t: "h", text: "12. Other Points" },
    {
      t: "ul",
      items: [
        "Only the optional short film under a separate signed collaboration agreement is unpaid under this programme. Other internal creative work requires its own written scope, fee and payment date and does not depend on Client receipts.",
        "Studio software: the Studio’s software and addons are not freelancer projects and carry no payout.",
        "Changes to this Policy: the Studio will give 15 days’ written notice. A change applies only to Work Orders issued after it. Accepted Work Orders keep their figures.",
        "After registration: payments will come from the registered entity’s business account, and this Policy continues.",
        "If this Policy and a Work Order differ on the rupee amount, the Work Order applies.",
      ],
    },

    { t: "h", text: "13. Quick Answers" },
    {
      t: "ul",
      items: [
        "Will I know my payout before I start? Yes. It is in the Work Order in rupees.",
        "Why does the Studio Share rise on bigger projects? Larger projects need more Client management, more reviews and carry more risk. Slabs increase the overall pool. Your individual share depends on the agreed team allocation.",
        "Do I need a GST number? Only if you are required to register, or choose to. If not, mention that on your invoice.",
        "If the Client pays late, the unpaid balance usually waits for collection. The advance, overdue part payments and earlier mandatory deadlines follow Section 6. Cancellations follow Section 7.",
      ],
    },
  ],
}
