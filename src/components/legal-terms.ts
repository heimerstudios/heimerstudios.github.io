/*
 * Text shown in the onboarding "Agreement" reader. Based on:
 *   - Heimer Studios — Freelancer Onboarding Agreement & Studio Guidelines (Pre-Registration Edition): Parts 1–5
 *     (Part 6 = the profile form, Part 7 = the acceptance step; both are built into the flow itself)
 *   - Heimer Studios — Freelancer Payment Policy
 *
 * v1.1: every placeholder is filled in. Changes: payouts now follow the Client's payment (Payment Policy §6),
 * "usable" work is defined with a written assessment (Clause 5.4), unearned advances are adjusted (Clause 5.5),
 * direct Client dealing is an immediate-termination breach (Clauses 10.4 and 16.2), and the team-project pool cap
 * is explicit (Payment Policy §5). The advocate review is still pending.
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
  { title: "Clear pay, in rupees", text: "Your exact payout is written in every Work Order. You are paid within 7 days after final acceptance and after the Studio receives the Client's payment." },
  { title: "100% IP on payment", text: "Once you are paid in full, the Studio (and our client) owns the work you create for paid projects." },
  { title: "Strict NDA", text: "Client files, unreleased projects and prices are confidential. Never post them or upload them to unapproved tools." },
  { title: "12-month non-solicitation", text: "For 12 months after working with us, don't take our clients directly. Send their enquiries to us." },
  { title: "Owner-only software", text: "Studio software and Blender addons are built only by the owners. Freelancers have no role in them or claim to them." },
  { title: "Short film is optional", text: "The Studio's own short film is unpaid, credit-based and needs a separate signed agreement." },
]

export const AGREEMENT: Doc = {
  id: "agreement",
  title: "Freelancer Onboarding Agreement & Studio Guidelines",
  subtitle: "Pre-Registration Edition · Version 1.1",
  blocks: [
    { t: "p", text: "Read Parts 1 to 5, complete your profile after accepting, and accept below. Payments are explained in the separate Freelancer Payment Policy, which forms part of this Agreement." },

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
        "You are paid as set out in the Freelancer Payment Policy, after your deliverables are accepted and the Studio has received the Client’s payment. Tax (TDS) may be deducted where the law requires.",
        "Once you are paid in full, the Studio (and our client) owns the work you create for paid projects.",
        "Client files, unreleased projects and prices are strictly confidential. Do not post them or upload them to unapproved tools.",
        "For 12 months after working with us, do not take our clients directly. Send their enquiries to us. While you are on one of our projects, do not deal with the Client behind our back.",
        "You may show our work in your portfolio only after we approve it and the work has been publicly released.",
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
    { t: "p", text: "1.2 When the Studio is registered (as an LLP, partnership firm or other entity), all rights and obligations of the Studio under this Agreement pass automatically to that entity. The Freelancer consents in advance to this transfer and agrees that the registered entity then replaces the Signatory as “the Studio”. The Studio will inform the Freelancer within 7 days of registration." },
    { t: "p", text: "1.3 After registration the Studio will ask the Freelancer to sign the registered entity’s Master Freelancer Terms & Conditions. The Freelancer agrees to review and sign them within 14 days to keep receiving new Work Orders. Work Orders already accepted continue under this Agreement unless both sides agree otherwise." },

    { t: "h", text: "2. Eligibility and Information" },
    { t: "p", text: "2.1 The Freelancer confirms that they are at least 18 years old and competent to contract under the Indian Contract Act, 1872, and that every detail given in the onboarding profile is true." },
    { t: "p", text: "2.2 The Freelancer provides their own equipment, software licences, internet and workspace." },

    { t: "h", text: "3. Independent Contractor Status" },
    { t: "p", text: "3.1 The Freelancer is an independent contractor. Nothing here creates employment, partnership, joint venture or agency, and the Freelancer has no authority to bind the Studio or speak to Clients on its behalf." },
    { t: "p", text: "3.2 The Freelancer is not entitled to salary, provident fund, ESI, gratuity, bonus, leave or insurance, and is responsible for their own taxes and registrations (including GST where applicable)." },

    { t: "h", text: "4. Work Orders, Deadlines and Revisions" },
    { t: "p", text: "4.1 The Studio may offer work through a Work Order (a written message on Slack, Notion, Discord or email stating the project, deliverables, deadline, revision rounds, the rate for any extra revision round, and fee). The Freelancer is free to accept or decline. Once accepted, it binds both sides." },
    { t: "p", text: "4.2 The Studio is not obliged to offer any minimum amount of work." },
    { t: "p", text: "4.3 Time is of the essence. Deliverables must be sent through the channel and in the formats the Studio asks for, with complete, organised project files." },
    { t: "p", text: "4.4 Each Work Order includes the stated revision rounds (two, if not stated). Revisions mean changes within the approved scope. A change of scope needs a revised Work Order and fee." },
    { t: "p", text: "4.5 If the Freelancer expects to miss a deadline, they must tell the Studio at once and, where possible, at least 24 hours in advance. Only a written confirmation from the Studio extends a deadline." },

    { t: "h", text: "5. Missed Deadlines and Non-Responsiveness" },
    { t: "p", text: "5.1 If the Freelancer misses a deadline without notice, or does not respond for more than 48 hours during an active Work Order, the Studio may by written notice reassign all or part of the work and require all work-in-progress files within 24 hours." },
    { t: "p", text: "5.2 The Freelancer is then paid only for the portion delivered and usable, as assessed under Clause 5.4. The Studio may also set off the reasonable extra cost of completing or redoing the work, and any documented Client refund or penalty directly caused by the delay, up to the fee for that Work Order. The Parties agree this is reasonable compensation under Section 74 of the Indian Contract Act, 1872, and not a penalty." },
    { t: "p", text: "5.3 Illness, emergencies and force majeure are treated fairly if the Freelancer informs the Studio promptly with reasonable proof, and no set-off under Clause 5.2 applies in that case. Clauses 5.4 and 5.5 still apply." },
    { t: "p", text: "5.4 “Usable” means work that the Studio, or another artist, can pick up and finish without redoing it. The Studio checks these points: (a) the work follows the Work Order, the brief and the approved references for the stage reached; (b) the project files are organised and complete, with all textures, footage, fonts and linked libraries included, nothing missing when the file is opened, and files named as in Part 4.4; (c) the work is in the formats and software version the Work Order asks for; and (d) there is no unresolved licence problem under Clause 8." },
    { t: "p", text: "Within 2 working days after the Studio receives the work-in-progress files, the Studio will record a written assessment and send it to the Freelancer. The assessment is a checklist marking each point above as pass or fail with a short reason, and it states the share of the Work Order’s deliverables or milestones that counts as usable. The Freelancer may reply in writing within 3 working days, and the Studio will confirm or correct the assessment within 2 working days after that reply. Payment under Clause 5.2 follows the final assessment. If a failed point can be fixed quickly, the Studio may fix it and deduct only the reasonable cost of the fix, shown in the assessment, instead of treating the work as unusable. If the Freelancer does not hand over the files, the Studio assesses only what it already holds in the shared project folder." },
    { t: "p", text: "5.5 If the Freelancer has already received more than the amount due for the usable portion (for example an advance), the Freelancer will refund the difference within 7 days of written notice, and the Studio may set it off against any other amount it owes the Freelancer. An advance is not taken back for any other reason, including late payment or default by the Client." },

    { t: "h", text: "6. Payment" },
    { t: "p", text: "6.1 Fees, the Studio’s share, payment timelines, tax treatment and cancellation payouts are set out in the Freelancer Payment Policy, which forms part of this Agreement." },
    { t: "p", text: "6.2 Payment is made only to a bank account or UPI ID in the Freelancer’s own name. The Studio deducts tax at source where the law requires and provides the certificate." },

    { t: "h", text: "7. Intellectual Property in Paid Work" },
    { t: "p", text: "7.1 On receipt of full payment of the fee due for a Work Order (where a Work Order ends early, the amount payable under Clauses 5 and 16.3 and the Payment Policy), the Freelancer irrevocably assigns to the Studio all rights, title and interest, including copyright, in everything created under that Work Order that has been paid for, including edits, models, textures, rigs, animations, VFX, renders and project files, under Sections 18 and 19 of the Copyright Act, 1957. Until payment, the Studio has a non-exclusive licence to use the work for that project." },
    { t: "p", text: "7.2 The assignment covers all rights under Section 14 of the Copyright Act, 1957, in all media and formats, worldwide, for the full term of copyright, including the right to modify, sublicense and transfer to the Client. The Parties agree that Section 19(5) and 19(6) defaults do not apply and that the assignment will not lapse for non-exercise under Section 19(4)." },
    { t: "p", text: "7.3 To the extent the law allows, the Freelancer waives moral rights claims under Section 57 of the Copyright Act, 1957, over modification or non-credit of the work, unless the Work Order promises credit." },
    { t: "p", text: "7.4 The Freelancer keeps their own Pre-Existing Materials and grants the Studio a perpetual, worldwide, royalty-free, sublicensable licence to use any such materials embedded in the delivered work." },

    { t: "h", text: "8. Originality, Licences and AI" },
    { t: "p", text: "8.1 All work must be original and must use only properly licensed software, plugins, fonts, music, stock and assets. Pirated or unlicensed material is not allowed." },
    { t: "p", text: "8.2 Generative AI may not be used to create any part of a deliverable without approval from the Studio, and never where a Client prohibits it." },
    { t: "p", text: "8.3 The Freelancer will tell the Studio about any third-party asset used and its licence, and will indemnify the Studio for loss caused by infringing material they supplied or used." },

    { t: "h", text: "9. Confidentiality" },
    { t: "p", text: "9.1 Confidential Information includes Client files, raw footage, 3D assets, scripts, pricing and rates, client lists, unreleased projects, the contents of Slack, Notion and Discord, Studio software and the terms of this Agreement." },
    { t: "p", text: "9.2 The Freelancer will use it only for the Work Order and will not disclose it. The Freelancer will not post, tease or share any Client material or unreleased Studio project on social media, and will not upload any of it to a third-party server, cloud service or AI tool the Studio has not approved." },
    { t: "p", text: "9.3 The Freelancer will keep it secure, report any leak within 24 hours, and return or delete it within 7 days of the Studio’s request or when the engagement ends." },
    { t: "p", text: "9.4 This does not cover information that is public through no fault of the Freelancer, was independently developed, or must be disclosed by law. This Clause continues for five years after the engagement ends, and for as long as Client Materials and trade secrets stay confidential." },

    { t: "h", text: "10. Non-Solicitation of Clients" },
    { t: "p", text: "10.1 While this Agreement is in force and for 12 months after it ends or after the last Work Order, the Freelancer will not, directly or indirectly, (a) solicit or accept paid work for similar services from any Client or prospect introduced by the Studio or learned of through the Studio, other than through the Studio; (b) induce a Client to end or reduce its relationship with the Studio; or (c) use Confidential Information to approach a Client." },
    { t: "p", text: "10.2 If a Client approaches the Freelancer directly, the Freelancer will refer the enquiry to the Studio. This Clause does not restrict work for people with no connection to the Studio, or clients the Freelancer disclosed in the onboarding profile." },
    { t: "p", text: "10.3 The Parties agree this restriction is reasonable and protects the Studio’s goodwill and confidential information. If any part is held unenforceable, it will be limited as far as needed and the rest continues." },
    { t: "p", text: "10.4 While a Work Order is active, the Freelancer must not (a) contact a Client about the project, price, payment or future work unless the Studio has asked them to; (b) offer a Client a discount or a separate deal; or (c) accept any payment or other benefit from a Client for Studio work. This is a serious breach and the Studio may act on it at once under Clause 16.2. A Client’s approach that the Freelancer did not encourage is not a breach if the Freelancer tells the Studio within 24 hours, as Clause 10.2 requires." },

    { t: "h", text: "11. Portfolio and Showreel Use" },
    { t: "p", text: "11.1 The Freelancer may show Studio or Client work in a portfolio, showreel, website or social post only if (a) the Studio has approved it in writing and (b) the work has been publicly released by the Studio or the Client." },
    { t: "p", text: "11.2 Approved work must be credited as “Work done for Heimer Studios”. Unreleased work and Confidential Information may never be shown. The Studio can withdraw approval if a Client objects, and the Freelancer will remove the work within 48 hours." },
    { t: "p", text: "11.3 The Freelancer may give the Studio permission to showcase their best work on its website piece by piece. The Studio will not do so without that permission, and will identify the Freelancer only by their public username (given in the onboarding profile), never by their real name. For the Studio’s own short films and internal work, the Studio will credit the Freelancer and mention their name and role." },

    { t: "h", text: "12. Studio Software and Products" },
    { t: "p", text: "12.1 The Studio’s software, Blender addons and tools are developed only by the Studio’s owners. Freelancers have no role in development, no access to source code and no right or claim in any such product." },
    { t: "p", text: "12.2 Any feedback or ideas the Freelancer gives about these products are assigned to the Studio without payment. The Freelancer will not use Confidential Information to build a competing product." },

    { t: "h", text: "13. Optional Unpaid Short Film Programme" },
    { t: "p", text: "13.1 The Studio may invite freelancers to join an internal short film that is unpaid and credit-based. Joining is voluntary and requires a separate signed Unpaid Creative Collaboration & IP Assignment Agreement. Nothing in this Agreement obliges the Freelancer to join, and paid Client work always has priority over it." },

    { t: "h", text: "14. Conduct" },
    { t: "p", text: "14.1 The Freelancer will behave respectfully, will not harass or discriminate against anyone, will not plagiarise, and will not misrepresent themselves or the Studio." },

    { t: "h", text: "15. Personal Data" },
    { t: "p", text: "15.1 The Studio collects only the information needed for engagement, payment and tax compliance, and handles it in line with the Digital Personal Data Protection Act, 2023. The Freelancer consents to this. The Studio does not need an Aadhaar copy, and PAN and bank or UPI details are collected only when the first payment is due." },
    { t: "p", text: "15.2 Where Client Materials contain personal data (such as faces or voices), the Freelancer will treat it as confidential and use it only as instructed." },

    { t: "h", text: "16. Term and Termination" },
    { t: "p", text: "16.1 This Agreement continues until terminated. Either side may end it on 7 days’ written notice (a Slack or email message is enough). Active Work Orders continue unless both sides agree otherwise." },
    { t: "p", text: "16.2 The Studio may end this Agreement or any Work Order immediately, by written notice (a Slack or email message is enough), for breach of Clauses 8 to 12 (including direct dealing with a Client under Clause 10.4), misrepresentation, infringement, misconduct or repeated missed deadlines. If the Studio suspects such a breach, it may suspend the Freelancer’s access to project files and Studio channels at once while it checks, and will tell the Freelancer the reason in writing within 2 working days." },
    { t: "p", text: "16.3 On ending, the Freelancer hands over all work-in-progress and Client Materials, and the Studio pays for delivered and accepted work, or for the usable portion assessed under Clause 5.4, adjusted under Clause 5. Clauses 5, 7 to 12, 17 and 18 continue after termination." },

    { t: "h", text: "17. Liability" },
    { t: "p", text: "17.1 The Studio’s total liability to the Freelancer under a Work Order is limited to the unpaid fee for it, and neither side is liable for indirect loss." },

    { t: "h", text: "18. Governing Law and Disputes" },
    { t: "p", text: "18.1 This Agreement is governed by the laws of India, including the Indian Contract Act, 1872 and the Copyright Act, 1957. The Parties will first try to resolve a dispute in good faith for 15 days after written notice. After that, the courts at Shamli, Uttar Pradesh, India have exclusive jurisdiction." },

    { t: "h", text: "19. Electronic Acceptance and Stamping" },
    { t: "p", text: "19.1 This Agreement may be accepted and signed electronically, and electronic records and signatures are valid under the Information Technology Act, 2000. The Freelancer agrees to accept and sign through the secure onboarding link the Studio provides, by ticking the acceptance boxes and typing their full name, so that the assignment in Clause 7 is in signed writing. The Studio will arrange stamping as required by the stamp law applicable in Uttar Pradesh." },

    { t: "h", text: "20. General" },
    { t: "p", text: "20.1 This Agreement, the Freelancer Payment Policy and each Work Order are the entire agreement on their subject and replace earlier understandings. Changes must be in writing. The Freelancer may not assign or subcontract work without written consent. If any provision is invalid, the rest remains in force." },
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
        "Credit. Released work can go into your portfolio after approval.",
      ],
    },
    { t: "h", text: "4.3 Communication rules" },
    {
      t: "ul",
      items: [
        "Check Slack at least once every 6 hours during an active project.",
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
        "Keep project files organised, with all textures, footage and linked libraries included.",
        "Deliver both the final render and the native project files unless the Work Order says otherwise.",
        "Keep backups until the Studio confirms final acceptance.",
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
    { t: "p", text: "The Studio’s own short film is optional, unpaid and credit-based. Joining gets you end-credits and social tags, and you can use it in your showreel after release. The Studio owns the film. It needs a separate signed agreement." },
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
  subtitle: "Version 1.1 · Forms part of the Freelancer Onboarding Agreement",
  blocks: [
    { t: "h", text: "1. The Simple Version" },
    {
      t: "ul",
      items: [
        "The Client pays the Studio. The Studio keeps a share, and you receive the rest.",
        "The Studio’s share depends on the size of the project, using the slabs in Section 3.",
        "You see your exact payout in rupees in the Work Order before you accept any project.",
        "You are paid into your own bank account or UPI within 7 days after the later of Final Acceptance of your work and the Studio receiving the Client’s payment for it (Section 6).",
        "The Studio’s own short film is unpaid and is covered by its own agreement.",
      ],
    },

    { t: "h", text: "2. Key Terms" },
    {
      t: "ul",
      items: [
        "Project Value: the amount agreed with the Client for the project, excluding GST.",
        "Studio Share: the part of the Project Value the Studio keeps.",
        "Freelancer Pool: the Project Value minus the Studio Share. On a team project, the Work Order divides it between the freelancers.",
        "Final Acceptance: the Studio confirms in writing, or the Client approves, your final delivery. The Studio will confirm or send feedback within 3 working days of delivery.",
        "Client Payment Received: the Client’s money has reached the Studio’s bank account in cleared funds.",
      ],
    },

    { t: "h", text: "3. Studio Share Slabs" },
    { t: "p", text: "The Studio Share is worked out in slabs, like income-tax slabs. Each portion of the Project Value has its own rate, so a bigger project never pays you less than a smaller one. The slabs are applied once, to the whole Project Value, even when several freelancers share the Freelancer Pool." },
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
    { t: "p", text: "If the Studio later gives the Client a discount, the Studio bears it. Your payout stays as written in the Work Order." },

    { t: "h", text: "4. What the Studio Share Covers" },
    { t: "p", text: "The Studio Share pays for finding and winning the Client, briefs and Client communication, project management and reviews, quality control, software and tool costs, bank and payment fees, the Studio’s tax and compliance costs, and the cost of chasing Clients who pay late. Apart from the items in Section 8, nothing else is taken out of your payout." },

    { t: "h", text: "5. Team Projects" },
    { t: "p", text: "When several freelancers work on one project, the Work Order lists each person’s role and rupee amount." },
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
        "Project Value below ₹10,000: one payment within 7 days after the later of Final Acceptance and Client Payment Received for the full project.",
        "Project Value of ₹10,000 or more: 30% of your payout within 3 working days after the later of kick-off and Client Payment Received for the Client’s advance. The balance is paid within 7 days after the later of Final Acceptance and Client Payment Received for the Client’s final payment.",
        "If the Client pays only part of what is due, you receive your proportionate share of each amount the Studio receives, within 7 days of receiving it, until your payout is complete. Any amount already paid to you counts towards your payout.",
        "The Studio will chase the Client and will tell you on request whether the Client’s payment has arrived. If more than 30 days pass after Final Acceptance without the Client’s full payment, the Studio will send you a written status update every 7 days until it is settled.",
        "An advance already paid to you is not taken back because the Client pays late or defaults. It is adjusted only if the work is not delivered, under Section 8.",
        "Payment is in INR, by bank transfer or UPI, to an account in your own name.",
      ],
    },

    { t: "h", text: "7. Cancellations and Scope Changes" },
    { t: "p", text: "If the Client or the Studio cancels a project for a reason that is not your fault, you are paid for the work done:" },
    {
      t: "table",
      head: ["Stage when the project is cancelled", "Your payout"],
      rows: [
        ["After kick-off, before the first draft", "25%"],
        ["After the first draft, before final delivery", "60%"],
        ["After final delivery", "100%"],
      ],
    },
    { t: "p", text: "This table does not apply if you cancel or withdraw from a project yourself, or if the Studio ends a Work Order for your breach. In those cases Clauses 5 and 16 of the Agreement apply." },
    { t: "p", text: "Cancellation payouts are paid within 7 days after the cancellation is confirmed in writing. If the Client is the one cancelling and has not yet paid for the work done, the Studio pays you within 7 days after it receives that payment. An advance already paid to you is not taken back because of a cancellation that is not your fault." },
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
        "Short film and Studio own project: unpaid and voluntary, and covered by a separate agreement.",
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
        "Why does the Studio Share rise on bigger projects? Larger projects need more Client management, more reviews and carry more risk. Because the rates apply by slab, you always earn more on a bigger project.",
        "Do I need a GST number? Only if you are required to register, or choose to. If not, mention that on your invoice.",
        "What if the Client pays late? You are paid within 7 days after the Studio receives the Client’s payment (and after Final Acceptance). On projects of ₹10,000 or more your 30% advance does not wait for the final payment. The Studio will chase the Client and keep you updated.",
      ],
    },
  ],
}
