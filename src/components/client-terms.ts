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
  { title: "Before work starts", text: "Pay the advance within 3 Working Days of written acceptance. We confirm the start once the booked date, payment, brief and files are in place." },
  { title: "Clear payment steps", text: "One-time projects use 50 / 50 below ₹10,000, 40 / 60 from ₹10,000 to ₹49,999 and 30 / 40 / 30 from ₹50,000. Retainers are paid monthly in advance." },
  { title: "Revisions included", text: "Two revision rounds are included unless your order says otherwise. A change of concept or scope is a Change Request with a revised fee." },
  { title: "Rights and files", text: "Payment for the project or month unlocks final work under Clauses 9 and 15. Included source files follow your package and order. Third-party licences apply." },
  { title: "Our tools stay ours", text: "Studio software, Blender addons, rigs and templates remain the Studio’s. You get a licence to use them as part of your deliverables." },
  { title: "Fair cancellation", text: "If you cancel before kick-off we keep 10% of the advance received. After kick-off, 30%, 70% or 100% of the fee depending on the stage. Retainers need 30 days’ notice after the minimum term." },
  { title: "Confidential", text: "Your files, unreleased work and pricing stay confidential for three years after the agreement ends, longer for trade secrets. We show finished work in our portfolio only after you release it." },
  { title: "Written acceptance", text: "Email the studio to arrange signing. A payment preview places no order. Indian law applies, with the dispute process in Clause 22." },
]

export const COMMON_TERMS: Doc = {
  id: "common",
  title: "Master Terms",
  subtitle: "Apply to every job · Version 1.1",
  blocks: [
    p("These Master Terms apply together with the Short-term Terms for a single project or the Long-term Terms for a monthly retainer. The written Order includes the accepted quote, its package description and any signed schedules identified by date and reference. For this job only, agreed written changes prevail over the Order, then the engagement-specific terms, then these Master Terms. Any departure from an included package benefit must be expressly agreed. Existing accepted Orders keep their terms unless both parties agree to an amendment."),
    p("Heimer Studios (the “Studio”) acts through its founders Ayush Kashyap and Tanmay (together, the “Signatory”) until registration. The “Client” is the person or business in the Order. Record the contracting parties’ full legal names, addresses, authorised signatories and notice emails on the Order."),

    h("1. Definitions"),
    p("1.1 “Services” means the creative, web development or maintenance work described in an Order, including video editing, 3D animation, VFX, motion graphics, brand identity and graphic design."),
    p("1.2 “Deliverables” means the final output the Order says the Studio will hand over (for example a rendered video, a logo pack or a set of designs)."),
    p("1.3 “Client Materials” means all footage, files, logos, scripts, music, fonts, data and information the Client or its representatives give the Studio."),
    p("1.4 “Studio Materials” means the Studio’s pre-existing and background material: tools, software, Blender addons, rigs, templates, presets, plugins, scripts, techniques and know-how, and anything the Studio creates outside an Order."),
    p("1.5 “Fees” means the amounts payable under an Order. All Fees are in Indian Rupees (INR) and exclude GST and other taxes unless the Order says otherwise."),
    p("1.6 “Working Day” means Monday to Saturday in India (IST), excluding applicable public holidays listed in the calendar shared with the Order. Other days are calendar days. Count periods from the following day."),
    p("1.7 “Revision” means a change within the approved scope and approved direction. A change of concept, script, style or scope is a Change Request under Clause 7, not a Revision."),

    h("2. Services and Orders"),
    p("2.1 A Client proposes an Order in writing. The Studio accepts the agreed version in writing. A website payment preview is only an estimate. Kick-off and delivery time start on the latest of written acceptance, receipt of the required advance, receipt of the agreed usable materials and access, and the booked start date. The Studio confirms kick-off and any revised dates in writing."),
    p("2.2 The Studio will perform the Services with reasonable skill and care, in a professional manner, to the standard of a competent professional studio."),
    p("2.3 The Studio decides how the Services are carried out, including which team members or freelancers work on them, provided the result meets the Order."),
    p("2.4 Only the accepted scope is committed. A retainer reserves the agreed monthly capacity for its stated term."),
    p("2.5 Package rates. The Studio quotes short-form and long-form video per finished minute. The Order records duration, versions and rounding. A 3D quote states scene complexity, models, render quality and animation length. Premium 3D needs a custom quote. Graphic Design Basic and Advanced are per design and Premium is per project. Website packages are per project. The Order states each item’s quantity, unit rate, allocated Fee, file formats, deadlines, references and included support. Later price changes do not change accepted Orders."),
    p("2.6 Graphic Design Basic includes two rounds and delivery within 24–48 hours from kick-off, subject to Clause 4. Advanced includes the editable source files and Premium includes all project-specific source files and commercial rights in the original work. No second source-file charge applies. Third-party licences and background tools remain subject to Clause 9."),
    p("2.7 Websites. Specify pages, integrations, supported browsers and devices, staging tests, launch approval, code and repository handover, hosting, domain ownership, credentials, backup owner and maintenance dates. The Studio will transfer agreed access securely and remove unneeded access at handover. List open-source and third-party conditions and renewal costs. Hosting, domains, themes and plugins follow Clause 5.7."),
    p("2.8 Web Basic includes delivery in 5–7 Working Days from kick-off. Advanced includes three months of support from launch at no extra charge for setup questions and fixes within scope. Premium includes priority support and maintenance for the period and service levels stated in the Order. State support channels, response times, scope and end date before acceptance. New features and optional maintenance require a separate quote. No charge applies twice for included support."),

    h("3. Client Responsibilities"),
    p("3.1 The Client will give a clear written brief, and all Client Materials in usable formats, before the start date in the Order. The Client will name one person who can give approvals on its behalf (the “Approver”). The Studio may rely on the Approver’s instructions."),
    p("3.2 The Client will give feedback and approvals within the times in Clause 4. Timelines in the Order assume the Client meets them."),
    p("3.3 The Client confirms that it owns, or has the right to use, all Client Materials, and that using them for the Services will not infringe anyone’s rights or break any law. This includes music, stock, fonts, logos, photographs and the likeness of any person in the materials."),
    p("3.4 The Client is responsible for how it uses the Deliverables, including legal and advertising compliance in the places where it publishes them."),

    h("4. Timelines, Feedback, Revisions and Approval"),
    p("4.1 Dates in an Order are targets based on the Client giving materials and feedback on time. If the Client is late, the dates move by the same number of days, and the Studio may reschedule the work to its next available slot."),
    p("4.2 Each Deliverable includes two (2) rounds unless the Order expressly gives a different number or a shared allowance. One round means one consolidated set of feedback from the Approver."),
    p("4.3 The Approver has 5 Working Days from receipt to respond to each identified version. The Studio may then send a written reminder naming that version and the effect of silence. After another 3 Working Days from receipt of the reminder without feedback, only that version and stage are approved. Draft approval never counts as final approval. Final approval requires an expressly labelled final preview of all agreed outputs and either written acceptance or this same reminder process."),
    p("4.4 If the Order gives no rate, an additional in-scope round costs 15% of the affected Deliverable’s allocated Fee. For a bundle without allocated prices, agree a rupee amount first. Changes of scope follow Clause 7. Correcting a failure to meet the Order under Clause 16 is free and uses no revision round."),
    p("4.5 If the Client requests a pause, or required Client input remains missing for 30 days without deemed approval under Clause 4.3, the Studio may treat the project as paused. Restarting needs a new slot, and the Studio may charge a restart fee of up to 10% of the unpaid Fees to cover rescheduling."),
    p("4.6 Rush work. If the Client asks to shorten the timeline, the Studio may accept at a rush charge of 25% of the affected Fees, to be agreed in writing first."),

    h("5. Fees and Payment"),
    p("5.1 The payment schedule for short-term projects is in the Short-term Terms. The monthly Fee timing for retainers is in Clause 6.2 of the Long-term Terms."),
    p("5.2 The Studio invoices each instalment. Pay by bank transfer or UPI to the account on the invoice within 7 calendar days of the invoice date, except where Clause 6.2 sets a monthly due date. The initial advance is due within 3 Working Days of the Studio accepting the Order (the “Advance Window”). If it is unpaid then, the Studio may release the slot and the Order lapses without liability unless extended in writing. Kick-off follows Clause 2.1."),
    p("5.3 The Studio may share watermarked, staging or low-resolution previews for review. It releases clean final files and agreed source files after full payment for that project or retainer month, subject to Clause 9. Future months do not delay a paid month. For early closure use Clauses 8 and 9.2."),
    p("5.4 Late payment. If a payment is more than 7 days overdue, the Studio may pause all work and the Client’s timelines move accordingly. Overdue amounts carry a late fee of 1.5% per month (counted per day), from the due date until paid. The Parties agree this is a reasonable estimate of the Studio’s loss from late payment and not a penalty."),
    p("5.5 GST is extra where legally applicable unless expressly included in the Order. The Client may withhold only TDS required by law, must deposit it on time and supply the certificate by the legal deadline. Count lawful withholding supported by a written deduction statement towards payment for release and rights while the certificate is pending. Reconcile against the certificate or tax credit and correct any shortfall without double recovery. The cash portion must clear."),
    p("5.6 No set-off. The Client will not withhold or reduce any payment because of a claim it has against the Studio, unless the Studio has agreed in writing. Genuine quality complaints are handled under Clause 16."),
    p("5.7 Expenses. Costs that the Studio buys specially for the Client (stock footage, licensed music, paid fonts, paid plugins, render farm time, travel) are not part of the Fees unless the Order says so. The Studio will get the Client’s approval before spending, and the Client will reimburse them at cost."),
    p("5.8 Advances. Advances are credited against the Fees. Except as stated in Clauses 8 and 19 or required by law, advances are non-refundable because the Studio reserves its team and pays freelancers from them."),

    h("6. Long-Term Engagements (Retainers)"),
    p("Clause 6 is in the Long-term Terms. It applies only if you choose a long-term retainer."),

    h("7. Change Requests"),
    p("7.1 Any change to the scope, Deliverables, timeline or Fee needs a Change Request. The Studio will reply with the effect on cost and time within 2 Working Days."),
    p("7.2 A Change Request applies only once the Client has approved it in writing (email or message is enough). Work done on a Change Request without written approval is not owed, but the Studio may choose to do small changes without charge as a goodwill gesture, and doing so does not create any right."),

    h("8. Cancellation and Termination"),
    p("8.1 Cancelling a short-term project is covered in the Short-term Terms. 8.2 Ending a retainer is covered in the Long-term Terms."),
    p("8.3 Termination for cause. Either side may end this Agreement or an Order immediately by written notice if the other side (a) commits a material breach and does not fix it within 10 days of written notice, (b) becomes insolvent or stops carrying on business, or (c) commits fraud or serious misconduct. The Studio may also end an Order immediately if the Client is abusive or threatening towards the Studio’s team, or asks the Studio to do something illegal."),
    p("8.4 At termination calculate earned Fees once using the applicable schedule, credit payments and pay approved costs. Clause 19.2 controls force majeure. Clause 8.3 applies to breach instead of voluntary cancellation charges. If the Studio stops without Client fault, charge only for conforming work handed over and approved non-recoverable costs, and refund any excess within 14 days. Identify the paid versions and hand them over under Clause 9. Return or delete confidential materials under Clause 20. Ending one Order does not end unrelated Orders. Clauses 5, 8–12, 14–18, 20, 22 and 23 continue as needed for accrued rights, claims and the periods stated in them."),
    p("8.5 Pausing. The Studio may pause the Services under Clauses 4.5 and 5.4 without this counting as a breach by the Studio."),

    h("9. Intellectual Property in the Deliverables"),
    p("9.1 On full payment for the project or relevant retainer month, the Studio assigns to the Client the copyright it holds in the identified final Deliverables for that period, worldwide for the full copyright term, in all covered media including print, web, social media, broadcast and advertising. The Fee includes consideration for these rights, subject to mandatory author rights. The parties agree that non-use for a year does not cause lapse under section 19(4). Clause 15.1 covers later rights. Before payment, the Client may only review the work privately. Clauses 9.3–9.8 govern exclusions."),
    p("9.2 Partial work. If an Order ends early, the Client receives the assignment only for the work it has paid for under Clause 8, and only the version the Studio hands over."),
    p("9.3 Native files, layers, code and repositories are included where the package or Order provides them. Otherwise the Studio keeps working files and may quote separately. The handover list identifies versions, any access needed to reopen the project, dependencies and permitted substitutes. Paying for a file does not transfer ownership of third-party material or the Studio’s background tools."),
    p("9.4 Client Materials. The Client keeps all rights in Client Materials. The Client gives the Studio a non-exclusive, royalty-free licence to use Client Materials only to provide the Services and, if Clause 11 allows, to show the finished work."),
    p("9.5 Studio Materials. The Studio keeps all rights in Studio Materials, including any part of them that is embedded in the Deliverables. The Studio gives the Client a perpetual, worldwide, non-exclusive, royalty-free licence to use that embedded material as part of the Deliverables, but not on its own, and not to resell or sublicense it separately."),
    p("9.6 Studio software and tools. The Studio’s software, Blender addons and creative tools are not part of the Services. Nothing in this Agreement gives the Client any right in them, in their source code or in any output that is only a tool or template."),
    p("9.7 The Studio will list third-party and pre-existing materials before delivery, including licence scope, attribution, expiry, channel limits, renewal costs and any Client purchase needed. Obtain approval before incurring costs. Supply only redistributable files. For restricted fonts, music, models or plugins, agree licensed access or a rendered, outlined or other usable substitute. Project licences cover only that project unless explicitly broader."),
    p("9.8 Moral rights and credit. To the extent the law allows, the Client may edit and adapt the Deliverables. The Studio’s credit rights are in Clause 11."),

    h("10. Originality, AI and Licensed Assets"),
    p("10.1 The Studio will create the Deliverables using its team’s skill and properly licensed tools and assets, and will not knowingly use pirated or unlicensed material."),
    p("10.2 Generative AI. The Studio may use AI-assisted tools for ideas, previews, cleanup and some production steps unless the Client forbids it in the Order. If the Client forbids it, the Studio will not use generative AI to create any part of the Deliverable. The Client understands that purely AI-generated material may have limited or no copyright protection, and the Studio makes no promise about that."),
    p("10.3 AI permission does not authorise uploading Client files. For any confidential material, including footage and voices, the Studio and its team may use a storage, transcription or AI service only if the Client approved that use or the Studio disclosed the tool and its use to the Client and it does not train on user data. Record permitted tools, restrictions and deletion instructions in the brief. A stricter Client restriction always controls."),

    h("11. Credit and Portfolio Use"),
    p("11.1 After the Client has publicly released the finished work, the Studio may show it and factual project credits in its portfolio and showreels, subject to the Order, Clause 11.2 and third-party permissions. Individual freelancers need separate written Client and Studio permission for the version, channels and credit. The Studio will require removal of a freelancer post within 48 hours if permission is withdrawn."),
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
    p("14.1 During an active Order the Client will not deliberately bypass the Studio to divert that work to its team. During the engagement and for 12 months after the last affected Order ends, the Client will not misuse confidential contacts, pricing or project information to target contributors on that Order for diversion. The confidentiality obligations in Clause 12 continue independently."),
    p("14.2 For a proven breach of this Clause the Studio may seek reasonable compensation for direct loss, supported by records, up to ₹50,000 per affected person and subject to applicable law. There is no automatic placement charge or double recovery."),
    p("14.3 General recruitment, independently established relationships, unsolicited approaches and lawful work outside this restriction remain open. No restriction applies to the extent it would unlawfully restrain a profession, trade or business."),

    h("15. Warranties and Disclaimers"),
    p("15.1 The Studio warrants its authority to contract and assign its rights and, to its knowledge, the originality or proper licensing of its own contributions. The Studio will pay contributors on time under their terms. Before commercial release it will obtain their rights or a written interim licence covering the paid Client’s use, adaptation and publication, including through platforms and production partners. Later-acquired rights in paid Deliverables pass to the Client on acquisition. For unpaid Deliverables Clause 9.1 still applies. The Studio will sign further required transfer records."),
    p("15.2 The Client warrants that it has the right to enter into this Agreement and that Clause 3.3 is true."),
    p("15.3 The Studio does not promise any commercial result from the Deliverables, such as views, followers, sales, leads or awards, because these depend on factors beyond the Studio’s control."),
    p("15.4 Except as stated in this Agreement, the Studio gives no other warranty, to the extent the law allows."),

    h("16. Quality Complaints"),
    p("16.1 If the Client believes a Deliverable does not match the Order, the Client will tell the Studio in writing within 15 days of delivery, explaining how it differs from the Order and the approved drafts."),
    p("16.2 The Studio will correct a verified mismatch with the Order free of charge, confirm a repair date within 2 Working Days of receiving the details and complete the fix within a reasonable time. New creative instructions follow Clauses 4 and 7. Longer package support and mandatory remedies remain available."),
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
    p("20.2 The Client confirms a lawful basis for providing personal data, including faces and voices. The Studio uses it only as instructed, limits access to the project team and revokes access when no longer needed. On discovering suspected exposure it will contain it, notify the affected Client without undue delay and cooperate on evidence and required notifications. Earlier mandatory deadlines apply."),
    p("20.3 At handover the Client downloads and backs up delivered files. The Order records archive and restoration arrangements. By default the Studio keeps a working copy for the 15-day correction window, then deletes Client files within 7 days unless continued support or agreed retention requires them. Honour earlier return or deletion requests within 7 days. Isolate required legal records and expire inaccessible backups on the stated backup cycle. Confirm deletion on request. If restoration is possible, quote any fee before work. Covered fixes remain free."),

    h("21. Interim Status and Transfer to the Registered Entity"),
    p("21.1 The Studio is not yet a registered legal entity. Until it is registered, the Signatory signs as founders on behalf of the Studio."),
    p("21.2 On registration, the Studio will notify the Client within 7 days and provide the new legal name, address and applicable tax details. Record the transition, effective date, billing instructions, rights and liabilities in writing with the required parties and consents. The original parties remain responsible until a valid transfer takes effect."),
    p("21.3 After registration the Studio may ask the Client to sign a short confirmation or the registered entity’s updated terms. Existing Orders continue on their current terms unless both sides agree otherwise."),
    p("21.4 Accrued Fees and protections remain unchanged. Pay the new entity only after the effective transfer and verified billing notice."),

    h("22. Governing Law and Disputes"),
    p("22.1 This Agreement is governed by the laws of India, including the Indian Contract Act, 1872, the Copyright Act, 1957 and the Information Technology Act, 2000."),
    p("22.2 The Parties will first try to resolve any dispute in good faith through discussion between the founders and the Client’s senior person for 15 days after written notice of the dispute."),
    p("22.3 If the dispute is not resolved, the courts at Shamli, Uttar Pradesh, India have exclusive jurisdiction. Either side may go to court at any time for urgent relief to protect confidential information or intellectual property."),
    p("22.4 The Studio may recover unpaid undisputed Fees, late fees and reasonable costs of recovery from the Client."),

    h("23. Notices and Electronic Signing"),
    p("23.1 Notices under this Agreement may be given by email or by a message in the channel the Parties normally use for the project. Emails to the Studio go to contact.heimer.studios@gmail.com. Emails to the Client go to the address in this Agreement or its latest Order. A notice sent by email is treated as received on the next Working Day."),
    p("23.2 The parties keep the accepted Order, incorporated quote, dated terms, changes and approval records. They may sign on paper or by a legally effective electronic method. The authorised rights holder or its authorised agent signs the assignment identifying the works, rights, consideration, territory and duration. The Studio will arrange applicable stamping. A typed name or payment preview alone does not replace any required signature. Where enabled, an online submission records the proposed Order, name, email, time, terms version and browser details. The Studio still accepts in writing."),

    h("24. General"),
    p("24.1 The accepted Order, incorporated documents, terms and agreed changes under the priority stated above replace earlier discussions. Both sides must agree changes in writing."),
    p("24.2 Assignment. The Client may not assign this Agreement without the Studio’s written consent. The Studio may transfer it under Clause 21 or to a successor on written notice with any consents required by law."),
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
  subtitle: "For a one-time project · Version 1.1",
  blocks: [
    p("For one-time work, attach the agreed quote and scope to the Project Order. The Studio accepts it in writing. A fee preview does not place an order."),

    h("5.1 Payment schedule for short-term projects"),
    p("Unless the Project Order expressly states otherwise, these instalments apply to the total Fee excluding GST. Pay the advance within 3 Working Days of acceptance. Kick-off follows Clause 2.1."),
    {
      t: "table",
      head: ["Project Fee", "Payment schedule"],
      rows: [
        ["Below ₹10,000", "50% advance before work starts; 50% before final files are released"],
        ["₹10,000 to ₹49,999", "40% advance before work starts; 60% before final files are released"],
        ["₹50,000 and above", "30% advance before work starts; 40% when the first draft is shared; 30% before final files are released"],
      ],
    },
    p("Final files follow Clause 5.3. Clause 5.2 sets invoice deadlines. Round instalments to the nearest rupee and place any rounding difference in the last instalment."),

    h("8.1 Cancellation of a project by the Client"),
    p("If the Client cancels a Project Order, the Client pays for the work done, as follows (percentages are of the total project Fee):"),
    {
      t: "table",
      head: ["Stage when cancelled", "Client pays"],
      rows: [
        ["Before kick-off", "10% of the advance actually received for booking and administration, with the rest refunded"],
        ["From kick-off until the first draft is shared", "30%"],
        ["First draft shared, before final approval or delivery", "70%"],
        ["Final approval under Clause 4.3 or final delivery", "100%"],
      ],
    },
    p("Apply only the highest stage reached on voluntary Client cancellation. Draft approval alone stays at 70%. Credit all payments once. The Studio refunds excess within 14 days of cancellation. The Client must stop using and return or delete unpaid versions promptly. Any shortfall is payable within 7 days of invoice. Add only approved, committed and non-recoverable external costs under Clause 5.7. An unpaid lapsed Order under Clause 5.2 incurs no charge."),

    h("What your Project Order contains"),
    ul(["Project name, services and deliverables with formats", "Brief and references", "Start date and delivery date", "Included Revision rounds (two, unless stated) and the rate for extra rounds", "Project Fee excluding GST, and the payment schedule above", "Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio", "The Client’s Approver and any special terms"]),
  ],
}

export const LONG_TERMS: Doc = {
  id: "long",
  title: "Long-term Retainer Terms",
  subtitle: "For ongoing monthly work · Version 1.1",
  blocks: [
    p("Attach the approved monthly scope, service levels and quote to the Retainer Order. The Studio accepts it in writing. A fee preview does not reserve a slot."),

    h("6. Long-Term Engagements (Retainers)"),
    p("6.1 For ongoing work, the Parties agree a Retainer Order. The Retainer Order states the monthly scope (for example, a number of videos, designs or animation seconds), the monthly Fee, the minimum term and the contact people."),
    p("6.2 The first month is payable in full within the Advance Window under Clause 5.2. Kick-off follows Clause 2.1. Later months are invoiced by the 1st and payable in advance by the 5th, overriding the general seven-day invoice term. If unpaid by the 5th, the Studio may pause that month. Clause 5.4 governs late charges. State any partial first month and its Fee in the Order."),
    p("6.3 Minimum term. The Retainer Order has a minimum term (default 3 months). After that it renews month to month until either side ends it under Clause 8.2."),
    p("6.4 Monthly scope. The monthly Fee covers the scope in the Retainer Order. Unused scope does not carry forward unless the Order says so, except that the Studio will carry forward up to one month’s unused scope if the Studio caused the delay. Work above the monthly scope is a Change Request and is charged separately at the rates in the Order."),
    p("6.5 Planning. The Client will send its monthly requests by the 25th of the previous month. The Studio will plan its team around them. Requests made later are accepted on a best-efforts basis and may take longer."),
    p("6.6 Set turnaround by deliverable and the response time (default one Working Day). Time runs from receipt of complete materials and cleared advance for the relevant period, subject to Clauses 2.1 and 4. The stated revision allowance applies per deliverable unless the Order expressly pools it."),
    p("6.7 Priority. Retainer Clients receive priority scheduling over one-off projects of similar size, but the Studio is not required to keep any person exclusively available to the Client."),
    p("6.8 After six months the Studio may propose a Fee change at least 30 days in advance. If the Client declines by written notice before the change takes effect, it may end on that date without further minimum-term or notice charges. Agreed work to that date remains payable."),
    p("6.9 Non-exclusivity. Neither side is exclusive. The Studio may work for other Clients, but will not knowingly work on a project directly competing with the Client’s live campaign for the same product during a Retainer Order without telling the Client first. The Studio never uses one Client’s confidential material for another."),
    p("6.10 Brand assets. In a Retainer Order, the Client may give the Studio brand guidelines, logos and style references. The Studio will keep them confidential and use them only for the Client’s work."),
    p("6.11 Clauses 5.2–5.8 apply subject to Clause 6.2. For payment, release and rights each calendar month stands alone. Record any carried work against its original paid month without double billing."),

    h("8.2 Ending a retainer"),
    p("After the minimum term either side may end with 30 days’ written notice. Except for Clauses 6.8, 8.3 and 19.2, early voluntary Client exit requires the unpaid minimum-term Fees. Credit all prior payments. Do not bill covered work or reserved months twice. Pro-rate a partial final month outside the minimum term by calendar days unless agreed otherwise. Record what will be finished, agree the value of any separately approved work in progress by completed stage, and refund any net overpayment within 14 days."),

    h("What your Retainer Order contains"),
    ul(["Brand or business name and start date", "Minimum term (3 months by default)", "Monthly scope, and the rates for work above scope", "Monthly Fee excluding GST, invoiced on the 1st and due by the 5th", "Included Revision rounds, turnaround times and response time", "Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio", "The Client’s Approver and any special terms"]),
  ],
}

function ul(items: string[]): Block {
  return { t: "ul", items }
}
