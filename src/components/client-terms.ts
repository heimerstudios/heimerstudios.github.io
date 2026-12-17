/*
 * Text shown on the Client Service Agreement page. Mirrors the master copy (the "Heimer Studios - Client Service Agreement" doc):
 *   COMMON_TERMS = Master Terms that apply to every job (Clauses 1 to 4, 5.2 to 5.8, 7, 8.3 to 8.5, 9 to 24)
 *   SHORT_TERMS  = Clause 5.1 (payment schedule) and Clause 8.1 (cancellation) for one-time projects, plus the Project Order
 *   LONG_TERMS   = Clause 6 (retainers) and Clause 8.2 (ending a retainer), plus the Retainer Order
 * Clause numbers match the master copy, so cross-references still work.
 * Edit the text here, then bump CLIENT_TERMS_VERSION in src/lib/client-config.ts.
 */
import type { Block, Doc } from "./legal-terms"

const p = (text: string): Block => ({ t: "p", text })
const h = (text: string): Block => ({ t: "h", text })

export const CLIENT_HIGHLIGHTS: { title: string; text: string }[] = [
  { title: "Advance first", text: "Work starts once your advance reaches our account. You get 3 Working Days after we accept your order to pay it." },
  { title: "Clear payment steps", text: "Short projects: 50 / 50 below ₹10,000, 40 / 60 up to ₹49,999, and 30 / 40 / 30 from ₹50,000. Retainers: each month in advance." },
  { title: "Revisions included", text: "Two revision rounds are included unless your order says otherwise. A change of concept or scope is a Change Request with a revised fee." },
  { title: "You own the final work", text: "Once you have paid in full, the rights in the final deliverables are yours. Project files are included only if your order says so." },
  { title: "Our tools stay ours", text: "Studio software, Blender addons, rigs and templates remain the Studio’s. You get a licence to use them as part of your deliverables." },
  { title: "Fair cancellation", text: "If you cancel a project you pay for the work done: 30%, 70% or 100% of the fee depending on the stage. Retainers need 30 days’ notice after the minimum term." },
  { title: "Confidential", text: "Your files, unreleased work and pricing stay confidential for three years. We show finished work in our portfolio only after you release it." },
  { title: "Indian law, signed online", text: "This agreement is under Indian law, with the courts at Shamli, Uttar Pradesh. You accept it online by typing your name." },
]

export const COMMON_TERMS: Doc = {
  id: "common",
  title: "Master Terms",
  subtitle: "Apply to every job · Version 1.0",
  blocks: [
    p("These Master Terms apply to every job you do with the Studio. Read them together with the terms for your engagement type: the Short-term Terms for a one-time project, or the Long-term Terms for an ongoing retainer. Clauses 5.1 and 8.1 are in the Short-term Terms. Clauses 6 and 8.2 are in the Long-term Terms. If your Order and these Master Terms differ, the Order applies for that job only."),
    p("The “Studio” is Heimer Studios, a creative studio in the process of being legally registered, acting through its founders Ayush Kashyap and Tanmay (together, the “Signatory”). The “Client” is the person or business named in the form on this page."),

    h("1. Definitions"),
    p("1.1 “Services” means the creative work described in an Order, such as video editing, 3D animation, VFX, motion graphics, brand identity and graphic design."),
    p("1.2 “Deliverables” means the final output the Order says the Studio will hand over (for example a rendered video, a logo pack or a set of designs)."),
    p("1.3 “Client Materials” means all footage, files, logos, scripts, music, fonts, data and information the Client or its representatives give the Studio."),
    p("1.4 “Studio Materials” means the Studio’s pre-existing and background material: tools, software, Blender addons, rigs, templates, presets, plugins, scripts, techniques and know-how, and anything the Studio creates outside an Order."),
    p("1.5 “Fees” means the amounts payable under an Order. All Fees are in Indian Rupees (INR) and exclude GST and other taxes unless the Order says otherwise."),
    p("1.6 “Working Day” means Monday to Saturday, excluding public holidays in India."),
    p("1.7 “Revision” means a change within the approved scope and approved direction. A change of concept, script, style or scope is a Change Request under Clause 7, not a Revision."),

    h("2. Services and Orders"),
    p("2.1 The Studio will provide the Services described in each Order. No work starts until both sides have agreed an Order (the Client submits the Order through the Studio’s website or in writing, and the Studio accepts it in writing; an Order binds only once the Studio has accepted it) and any advance due under it has been received."),
    p("2.2 The Studio will perform the Services with reasonable skill and care, in a professional manner, to the standard of a competent professional studio."),
    p("2.3 The Studio decides how the Services are carried out, including which team members or freelancers work on them, provided the result meets the Order."),
    p("2.4 This Agreement does not oblige the Client to give the Studio any minimum amount of work, except under a Retainer Order for its stated term."),

    h("3. Client Responsibilities"),
    p("3.1 The Client will give a clear written brief, and all Client Materials in usable formats, before the start date in the Order. The Client will name one person who can give approvals on its behalf (the “Approver”). The Studio may rely on the Approver’s instructions."),
    p("3.2 The Client will give feedback and approvals within the times in Clause 4. Timelines in the Order assume the Client meets them."),
    p("3.3 The Client confirms that it owns, or has the right to use, all Client Materials, and that using them for the Services will not infringe anyone’s rights or break any law. This includes music, stock, fonts, logos, photographs and the likeness of any person in the materials."),
    p("3.4 The Client is responsible for how it uses the Deliverables, including legal and advertising compliance in the places where it publishes them."),

    h("4. Timelines, Feedback, Revisions and Approval"),
    p("4.1 Dates in an Order are targets based on the Client giving materials and feedback on time. If the Client is late, the dates move by the same number of days, and the Studio may reschedule the work to its next available slot."),
    p("4.2 Each Order includes the number of Revision rounds it states. If it states none, two (2) rounds are included. One round means one consolidated set of feedback from the Approver."),
    p("4.3 The Client will give feedback on each draft within 5 Working Days of receiving it. If the Client gives no feedback within that time, the Studio may send a reminder. If there is still no feedback 3 Working Days after the reminder, the draft or Deliverable is treated as approved."),
    p("4.4 Extra Revision rounds, and work outside the approved scope, are charged at the rate in the Order. If the Order states no rate, each extra round is charged at 15% of the Fee for the affected Deliverable. The Studio will confirm the charge in writing before starting extra work."),
    p("4.5 If the Client pauses a project, or does not give required materials or feedback for 30 days, the Studio may treat the project as paused. Restarting needs a new slot, and the Studio may charge a restart fee of up to 10% of the unpaid Fees to cover rescheduling."),
    p("4.6 Rush work. If the Client asks to shorten the timeline, the Studio may accept at a rush charge of 25% of the affected Fees, to be agreed in writing first."),

    h("5. Fees and Payment"),
    p("5.1 The payment schedule for short-term projects is in the Short-term Terms. The monthly Fee timing for retainers is in Clause 6.2 of the Long-term Terms."),
    p("5.2 Invoices. The Studio will send an invoice for each payment. Invoices are payable within 7 days of the invoice date, except that the advance is payable within 3 Working Days of the Studio accepting the Order (the “Advance Window”). The Studio starts work as soon as the advance reaches its account in cleared funds. If the advance is not received within the Advance Window, the Studio may release the slot it reserved, and the Order lapses unless the Studio extends the window in writing. A lapsed Order creates no liability for either side. Payment is made by bank transfer or UPI to the account shown on the invoice."),
    p("5.3 Release of files. Until the Fees are paid in full, the Studio may share only watermarked or low-resolution previews. Final, unwatermarked Deliverables and any source files are released only after full payment is received in cleared funds."),
    p("5.4 Late payment. If a payment is more than 7 days overdue, the Studio may pause all work and the Client’s timelines move accordingly. Overdue amounts carry a late fee of 1.5% per month (counted per day), from the due date until paid. The Parties agree this is a reasonable estimate of the Studio’s loss from late payment and not a penalty."),
    p("5.5 Taxes. The Client will pay GST at the applicable rate on top of the Fees. If the law requires the Client to deduct tax at source (TDS), the Client will deduct only the amount required, deposit it on time, and give the Studio the TDS certificate within the legal deadline. If the Client does not give the certificate, the Studio may recover the amount from the Client."),
    p("5.6 No set-off. The Client will not withhold or reduce any payment because of a claim it has against the Studio, unless the Studio has agreed in writing. Genuine quality complaints are handled under Clause 16."),
    p("5.7 Expenses. Costs that the Studio buys specially for the Client (stock footage, licensed music, paid fonts, paid plugins, render farm time, travel) are not part of the Fees unless the Order says so. The Studio will get the Client’s approval before spending, and the Client will reimburse them at cost."),
    p("5.8 Advances. Advances are credited against the Fees. Except as stated in Clause 8, advances are non-refundable because the Studio reserves its team and pays freelancers from them."),

    h("6. Long-Term Engagements (Retainers)"),
    p("Clause 6 is in the Long-term Terms. It applies only if you choose a long-term retainer."),

    h("7. Change Requests"),
    p("7.1 Any change to the scope, Deliverables, timeline or Fee needs a Change Request. The Studio will reply with the effect on cost and time within 2 Working Days."),
    p("7.2 A Change Request applies only once the Client has approved it in writing (email or message is enough). Work done on a Change Request without written approval is not owed, but the Studio may choose to do small changes without charge as a goodwill gesture, and doing so does not create any right."),

    h("8. Cancellation and Termination"),
    p("8.1 Cancelling a short-term project is covered in the Short-term Terms. 8.2 Ending a retainer is covered in the Long-term Terms."),
    p("8.3 Termination for cause. Either side may end this Agreement or an Order immediately by written notice if the other side (a) commits a material breach and does not fix it within 10 days of written notice, (b) becomes insolvent or stops carrying on business, or (c) commits fraud or serious misconduct. The Studio may also end an Order immediately if the Client is abusive or threatening towards the Studio’s team, or asks the Studio to do something illegal."),
    p("8.4 Consequences. On any termination: (a) the Client pays all Fees earned and expenses incurred up to the end date; (b) the Studio hands over the work completed and paid for, under Clause 9; (c) each side returns or deletes the other’s confidential materials on request; and (d) Clauses 5, 8, 9, 10, 12, 15, 17, 18, 22 and 23 continue."),
    p("8.5 Pausing. The Studio may pause the Services under Clauses 4.5 and 5.4 without this counting as a breach by the Studio."),

    h("9. Intellectual Property in the Deliverables"),
    p("9.1 Transfer on payment. On receipt of full payment of the Fees for an Order, the Studio assigns to the Client all rights, title and interest that the Studio holds, including copyright, in the final Deliverables created for that Order, under Sections 18 and 19 of the Copyright Act, 1957. The assignment covers all media and formats, worldwide, for the full term of copyright. Until full payment, the Studio keeps all rights, and the Client has only a limited licence to review the work and no licence to publish or use it commercially."),
    p("9.2 Partial work. If an Order ends early, the Client receives the assignment only for the work it has paid for under Clause 8, and only the version the Studio hands over."),
    p("9.3 Source and project files. The assignment covers the final Deliverables only. Native project files (for example Blender, After Effects, Premiere, Photoshop or Illustrator files), rigs, layers and working files are included only if the Order says so. If the Order does not say so, the Studio keeps the project files and may hand them over at an extra fee agreed in writing."),
    p("9.4 Client Materials. The Client keeps all rights in Client Materials. The Client gives the Studio a non-exclusive, royalty-free licence to use Client Materials only to provide the Services and, if Clause 11 allows, to show the finished work."),
    p("9.5 Studio Materials. The Studio keeps all rights in Studio Materials, including any part of them that is embedded in the Deliverables. The Studio gives the Client a perpetual, worldwide, non-exclusive, royalty-free licence to use that embedded material as part of the Deliverables, but not on its own, and not to resell or sublicense it separately."),
    p("9.6 Studio software and tools. The Studio’s software, Blender addons and creative tools are not part of the Services. Nothing in this Agreement gives the Client any right in them, in their source code or in any output that is only a tool or template."),
    p("9.7 Third-party licences. Where a Deliverable includes third-party material (stock, music, fonts, plugins), the Client may use it only under that third party’s licence terms, which the Studio will tell the Client about on request. Licences bought by the Studio for a specific project cover that project only unless the licence or Order says otherwise."),
    p("9.8 Moral rights and credit. To the extent the law allows, the Client may edit and adapt the Deliverables. The Studio’s credit rights are in Clause 11."),

    h("10. Originality, AI and Licensed Assets"),
    p("10.1 The Studio will create the Deliverables using its own skill and properly licensed tools and assets, and will not knowingly use pirated or unlicensed material."),
    p("10.2 Generative AI. The Studio may use AI-assisted tools for ideas, previews, cleanup and some production steps unless the Client forbids it in the Order. If the Client forbids it, the Studio will not use generative AI to create any part of the Deliverable. The Client understands that purely AI-generated material may have limited or no copyright protection, and the Studio makes no promise about that."),
    p("10.3 The Studio will not upload the Client’s confidential materials to any AI service or cloud tool unless the Client has approved it, or the tool is one the Studio has told the Client it uses and which does not train on user data."),

    h("11. Credit and Portfolio Use"),
    p("11.1 After the Client has released the work publicly, the Studio may show the finished work in its portfolio, website, social media and showreels, and may describe the project and the Client’s name and logo in a factual way (“Work done for [Client]”)."),
    p("11.2 The Studio will not show unreleased work or confidential information. If the Client needs the work kept off the Studio’s portfolio, it must say so in the Order before the start date. The Studio may charge a confidentiality premium of up to 20% of the Fee for such work, which the Studio will agree with the Client in writing."),
    p("11.3 The Client will try to credit the Studio (for example “Created by Heimer Studios”) in the description or credits of published Deliverables where this is normal, but a missing credit is not a breach."),

    h("12. Confidentiality"),
    p("12.1 “Confidential Information” means non-public information that one side (the “Discloser”) gives the other (the “Recipient”) for the Services, including unreleased products, campaigns, Client Materials, pricing, the terms of this Agreement and, for the Studio, its tools and methods."),
    p("12.2 The Recipient will keep Confidential Information secret, use it only for the Services or this Agreement, protect it with reasonable care, and share it only with people who need it and are bound by confidentiality, including the Studio’s team members and freelancers."),
    p("12.3 This does not cover information that is public through no fault of the Recipient, was already known to the Recipient, was independently developed, or must be disclosed by law (in which case the Recipient will, where allowed, tell the Discloser first)."),
    p("12.4 This Clause continues for three years after the Agreement ends, and for as long as the information stays a trade secret."),

    h("13. Freelancers and Subcontracting"),
    p("13.1 The Studio works with a network of freelance artists and editors. The Client agrees that the Studio may use them to provide the Services."),
    p("13.2 The Studio remains responsible to the Client for the Services. Every freelancer is bound by written confidentiality and IP terms with the Studio that are no less protective than this Agreement."),
    p("13.3 The Client will not contact the Studio’s freelancers directly about the Services, price or payment, except through the Studio, unless the Studio has asked it to."),

    h("14. Studio Team and Freelancers: Non-Solicitation"),
    p("14.1 During this Agreement and for 12 months after it ends, the Client will not directly or indirectly hire, engage or make an offer to any Studio team member or freelancer who worked on the Client’s Services, other than through the Studio."),
    p("14.2 If the Client breaches Clause 14.1, it will pay the Studio a one-time placement fee of ₹50,000 per person. The Parties agree this is a reasonable estimate of the Studio’s loss (recruitment, training and lost work) and not a penalty, under Section 74 of the Indian Contract Act, 1872."),
    p("14.3 General job advertisements not aimed at the Studio’s people do not breach this Clause."),

    h("15. Warranties and Disclaimers"),
    p("15.1 The Studio warrants that (a) it has the right to enter into this Agreement and to assign the rights it holds under Clause 9, and (b) to the best of its knowledge, the Deliverables, apart from Client Materials, do not infringe third-party rights. Rights of the Studio’s freelancers pass to the Studio when they are paid under their own agreements, and the Studio will make those payments on time. Any such rights the Studio acquires later in the final Deliverables pass to the Client automatically when the Studio acquires them."),
    p("15.2 The Client warrants that it has the right to enter into this Agreement and that Clause 3.3 is true."),
    p("15.3 The Studio does not promise any commercial result from the Deliverables, such as views, followers, sales, leads or awards, because these depend on factors beyond the Studio’s control."),
    p("15.4 Except as stated in this Agreement, the Studio gives no other warranty, to the extent the law allows."),

    h("16. Quality Complaints"),
    p("16.1 If the Client believes a Deliverable does not match the Order, the Client will tell the Studio in writing within 15 days of delivery, explaining how it differs from the Order and the approved drafts."),
    p("16.2 If the Deliverable does not match the Order, the Studio will fix it at no charge within a reasonable time. This is the Client’s main remedy for quality issues."),
    p("16.3 Deliverables the Client approved, or is treated as having approved under Clause 4.3, are treated as matching the Order, except for hidden technical defects that the Client reports within the 15 days."),

    h("17. Indemnity"),
    p("17.1 The Client will defend and compensate the Studio for any loss, claim or cost (including reasonable legal fees) arising from (a) Client Materials, including a claim that they infringe someone’s rights, (b) the Client’s use of the Deliverables in breach of this Agreement or the law, or (c) any instructions the Client gave that required the Studio to use third-party material."),
    p("17.2 The Studio will defend and compensate the Client for any loss, claim or cost (including reasonable legal fees) arising from a claim that the original work the Studio created for the Deliverables, apart from Client Materials, third-party materials the Client asked for, and changes the Client made, infringes someone’s copyright. This is subject to Clause 18."),
    p("17.3 The party claiming must give prompt written notice, let the other side lead the defence, and give reasonable help at the other side’s cost."),

    h("18. Limitation of Liability"),
    p("18.1 Neither side is liable for indirect or consequential loss, or for loss of profit, revenue, goodwill or business opportunity."),
    p("18.2 The Studio’s total liability to the Client under or relating to an Order is limited to the Fees the Client has paid for that Order (for a Retainer Order, the Fees paid in the 3 months before the claim arose)."),
    p("18.3 These limits do not apply to fraud, wilful misconduct, the Client’s duty to pay Fees, a breach of Clause 12 (Confidentiality) or Clause 14, or anything else that cannot be limited by law."),

    h("19. Force Majeure"),
    p("19.1 Neither side is in breach for a delay or failure caused by events beyond its reasonable control, such as natural disaster, fire, epidemic, war, government action, power or internet failure, or failure of a major cloud service. The side affected will tell the other promptly and try to limit the delay."),
    p("19.2 If the event lasts more than 45 days, either side may end the affected Order. The Client pays for work done up to that date, and the Studio refunds any advance that is more than that amount."),
    p("19.3 This Clause does not excuse a late payment of money already due."),

    h("20. Data Protection"),
    p("20.1 Each side will handle personal data it receives from the other in line with the Digital Personal Data Protection Act, 2023, and will use it only for the purpose of this Agreement."),
    p("20.2 If Client Materials contain personal data (such as faces or voices), the Client confirms it has the consent or lawful basis to give it to the Studio, and the Studio will use it only as instructed for the Services."),

    h("21. Interim Status and Transfer to the Registered Entity"),
    p("21.1 The Studio is not yet a registered legal entity. Until it is registered, the Signatory signs as founders on behalf of the Studio."),
    p("21.2 When the Studio is registered (as an LLP, partnership firm or other entity), all rights and obligations of the Studio under this Agreement and every Order pass automatically to that entity. The Client consents in advance to this transfer. The Studio will tell the Client in writing within 7 days of registration and give the new legal name, address, PAN and GST details for invoices."),
    p("21.3 After registration the Studio may ask the Client to sign a short confirmation or the registered entity’s updated terms. Existing Orders continue on their current terms unless both sides agree otherwise."),
    p("21.4 Fees for work started before registration remain payable on the same terms. The Client will pay invoices in the name of the registered entity once the Studio notifies it."),

    h("22. Governing Law and Disputes"),
    p("22.1 This Agreement is governed by the laws of India, including the Indian Contract Act, 1872, the Copyright Act, 1957 and the Information Technology Act, 2000."),
    p("22.2 The Parties will first try to resolve any dispute in good faith through discussion between the founders and the Client’s senior person for 15 days after written notice of the dispute."),
    p("22.3 If the dispute is not resolved, the courts at Shamli, Uttar Pradesh, India have exclusive jurisdiction. Either side may go to court at any time for urgent relief to protect confidential information or intellectual property."),
    p("22.4 The Studio may recover unpaid undisputed Fees, late fees and reasonable costs of recovery from the Client."),

    h("23. Notices and Electronic Signing"),
    p("23.1 Notices under this Agreement may be given by email or by a message in the channel the Parties normally use for the project. Emails to the Studio go to contact.heimer.studios@gmail.com. Emails to the Client go to the address in this Agreement or its latest Order. A notice sent by email is treated as received on the next Working Day."),
    p("23.2 This Agreement and each Order may be signed electronically. Electronic records and signatures are valid under the Information Technology Act, 2000. The Client may accept online through the secure link and form the Studio provides, by completing the details, ticking the acceptance boxes and typing the full name of its authorised signatory, who confirms they have authority to bind the Client. The Studio keeps a record of the acceptance (name, email, date, time and browser details), and that record is valid evidence of acceptance. The Studio will arrange stamping as required by the stamp law applicable in Uttar Pradesh."),

    h("24. General"),
    p("24.1 Entire agreement. This Agreement and its Orders are the whole agreement on their subject and replace earlier discussions, quotes and proposals. Changes must be in writing and agreed by both sides."),
    p("24.2 Assignment. The Client may not assign this Agreement without the Studio’s written consent. The Studio may assign it to the registered entity under Clause 21, or to a successor business with notice to the Client."),
    p("24.3 Relationship. The Studio is an independent contractor. Nothing here creates employment, partnership or agency."),
    p("24.4 Severability. If any part is invalid, the rest remains in force."),
    p("24.5 No waiver. A delay in using a right is not a waiver of it."),
    p("24.6 Counterparts. This Agreement may be signed in counterparts, including electronically."),
    p("24.7 Independent advice. The Client confirms it has read and understood this Agreement and has had the chance to take independent legal advice."),
  ],
}

export const SHORT_TERMS: Doc = {
  id: "short",
  title: "Short-term Project Terms",
  subtitle: "For a one-time project · Version 1.0",
  blocks: [
    p("These terms apply when you choose a short-term project. They add to the Master Terms. The form on this page is your Project Order. It binds both sides once the Studio accepts it."),

    h("5.1 Payment schedule for short-term projects"),
    p("Unless the Project Order says otherwise, the following applies. Amounts exclude GST. Your advance is due within 3 Working Days of the Studio accepting your Order, and work starts as soon as it reaches the Studio’s account."),
    {
      t: "table",
      head: ["Project Fee", "Payment schedule"],
      rows: [
        ["Below ₹10,000", "50% advance before work starts; 50% before final files are released"],
        ["₹10,000 to ₹49,999", "40% advance before work starts; 60% before final files are released"],
        ["₹50,000 and above", "30% advance before work starts; 40% when the first draft is shared; 30% before final files are released"],
      ],
    },
    p("Final, unwatermarked files and any source files are released only after full payment (Clause 5.3). The Studio will send an invoice for each payment, and invoices are payable within 7 days (Clause 5.2)."),

    h("8.1 Cancellation of a project by the Client"),
    p("If the Client cancels a Project Order, the Client pays for the work done, as follows (percentages are of the total project Fee):"),
    {
      t: "table",
      head: ["Stage when cancelled", "Client pays"],
      rows: [
        ["Before the start date", "Refund of advance, less 10% as an admin and booking charge"],
        ["After the start date, before the first draft", "30%"],
        ["After the first draft, before final delivery", "70%"],
        ["After final delivery or approval", "100%"],
      ],
    },
    p("Any advance already paid is adjusted against the amount due. If the advance is more than the amount due, the Studio refunds the difference within 14 days, but only after the Client has returned or deleted unpaid-for work. If the amount due is more than the advance, the Client pays the difference within 7 days of the Studio’s invoice. The Studio keeps the right to charge for third-party costs already committed under Clause 5.7."),

    h("What your Project Order contains"),
    ul(["Project name, services and deliverables with formats", "Brief and references", "Start date and delivery date", "Included Revision rounds (two, unless stated) and the rate for extra rounds", "Project Fee excluding GST, and the payment schedule above", "Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio", "The Client’s Approver and any special terms"]),
  ],
}

export const LONG_TERMS: Doc = {
  id: "long",
  title: "Long-term Retainer Terms",
  subtitle: "For ongoing monthly work · Version 1.0",
  blocks: [
    p("These terms apply when you choose a long-term retainer for a brand or business. They add to the Master Terms. The form on this page is your Retainer Order. It binds both sides once the Studio accepts it."),

    h("6. Long-Term Engagements (Retainers)"),
    p("6.1 For ongoing work, the Parties agree a Retainer Order. The Retainer Order states the monthly scope (for example, a number of videos, designs or animation seconds), the monthly Fee, the minimum term and the contact people."),
    p("6.2 Monthly Fee. The monthly Fee is invoiced on or before the 1st of each month and is payable in advance by the 5th. If payment is not received by the 5th, the Studio may pause work for that month until it is received, and Clause 5.4 applies. The first month’s Fee is payable within the Advance Window under Clause 5.2, and work starts when it is received."),
    p("6.3 Minimum term. The Retainer Order has a minimum term (default 3 months). After that it renews month to month until either side ends it under Clause 8.2."),
    p("6.4 Monthly scope. The monthly Fee covers the scope in the Retainer Order. Unused scope does not carry forward unless the Order says so, except that the Studio will carry forward up to one month’s unused scope if the Studio caused the delay. Work above the monthly scope is a Change Request and is charged separately at the rates in the Order."),
    p("6.5 Planning. The Client will send its monthly requests by the 25th of the previous month. The Studio will plan its team around them. Requests made later are accepted on a best-efforts basis and may take longer."),
    p("6.6 Turnaround. Each Retainer Order states a standard turnaround for each type of work and a response time for messages (default: reply within 1 Working Day). Turnaround times run from the day the Studio has received complete materials."),
    p("6.7 Priority. Retainer Clients receive priority scheduling over one-off projects of similar size, but the Studio is not required to keep any person exclusively available to the Client."),
    p("6.8 Fee review. After the first 6 months, the Studio may revise the monthly Fee by giving at least 30 days’ written notice. If the Client does not accept the new Fee, it may end the Retainer Order before the new Fee starts, by notice under Clause 8.2."),
    p("6.9 Non-exclusivity. Neither side is exclusive. The Studio may work for other Clients, but will not knowingly work on a project directly competing with the Client’s live campaign for the same product during a Retainer Order without telling the Client first. The Studio never uses one Client’s confidential material for another."),
    p("6.10 Brand assets. In a Retainer Order, the Client may give the Studio brand guidelines, logos and style references. The Studio will keep them confidential and use them only for the Client’s work."),
    p("6.11 General payment terms. Clauses 5.2 to 5.8 (invoices, release of files, late payment, taxes, no set-off, expenses and advances) apply to a Retainer Order as well. The monthly Fee timing in Clause 6.2 replaces the schedule in Clause 5.1."),

    h("8.2 Ending a retainer"),
    p("After the minimum term, either side may end a Retainer Order by giving 30 days’ written notice. If the Client ends it during the minimum term, the Client pays the remaining Fees for the minimum term. The Client pays for all work done up to the end date, and any work in progress is either finished and paid for, or paid for in proportion to the stage reached."),

    h("What your Retainer Order contains"),
    ul(["Brand or business name and start date", "Minimum term (3 months by default)", "Monthly scope, and the rates for work above scope", "Monthly Fee excluding GST, invoiced on the 1st and due by the 5th", "Included Revision rounds, turnaround times and response time", "Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio", "The Client’s Approver and any special terms"]),
  ],
}

function ul(items: string[]): Block {
  return { t: "ul", items }
}
