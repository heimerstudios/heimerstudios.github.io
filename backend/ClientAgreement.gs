/**
 * Heimer Studios: Client Service Agreement backend (Google Apps Script web app).
 *
 * What it does
 *  1. Receives the signed order from the website page (POST action "client_submit"), validates it, saves it in a Google Sheet
 *     and emails (a) the studio inbox with a private review link and (b) the client a confirmation.
 *  2. The review link opens a small admin page where a founder can Accept, Decline, mark "Advance received", or mark "Lapsed".
 *     Accept emails the client the invoice details and the advance due date (3 Working Days). "Advance received" emails
 *     the client that the advance has arrived.
 *  3. A daily trigger emails the studio when an advance window has ended without payment.
 *
 * It is a SEPARATE Apps Script project from the freelancer hiring backend, so nothing there is touched.
 * Setup steps: backend/CLIENT_AGREEMENT_SETUP.md.
 * Secrets (admin key, payment details) live in Script properties and never in the website repo.
 */

var CLIENT_TERMS_VERSION_ = '1.1'
var ADVANCE_WINDOW_DAYS_ = 3
var STUDIO_NAME_ = 'Heimer Studios'
var SHEET_NAME_ = 'Agreements'
var TZ_ = 'Asia/Kolkata'
var SERVICES_ = ['3D Animation', 'VFX', 'Motion Graphic', 'Brand Identity', 'Graphic Designing', 'Video Editing', 'Web Development']
var MAX_PER_EMAIL_PER_HOUR_ = 3
var MAX_PER_DAY_ = 40

var HEADERS_ = [
  'Ref', 'Submitted', 'Status', 'Type', 'Client', 'Client kind', 'Project / brand', 'Fee (INR, excl GST)',
  'Contact', 'Email', 'Phone', 'Address', 'GST', 'Services', 'Quote ref', 'Start date', 'Delivery date',
  'Revision rounds', 'Min term (months)', 'Deliverables / monthly scope', 'Brief link', 'Native files', 'Gen AI', 'Portfolio use',
  'Special requests', 'Signed by', 'Designation', 'Terms version', 'Browser', 'Accepted on', 'Advance due by', 'Advance amount (INR)',
  'Advance received on', 'Lapse alert sent', 'Notes',
]
var COL_ = {}
HEADERS_.forEach(function (h, i) { COL_[h] = i + 1 })

/* ------------------------------------------------------------------ setup (run once from the editor) */

function setup() {
  var props = PropertiesService.getScriptProperties()
  if (!props.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create(STUDIO_NAME_ + ' - Client Agreements')
    var sh = ss.getSheets()[0]
    sh.setName(SHEET_NAME_)
    sh.getRange(1, 1, 1, HEADERS_.length).setValues([HEADERS_]).setFontWeight('bold')
    sh.setFrozenRows(1)
    props.setProperty('SHEET_ID', ss.getId())
    Logger.log('Created sheet: ' + ss.getUrl())
  }
  if (!props.getProperty('ADMIN_KEY')) props.setProperty('ADMIN_KEY', Utilities.getUuid() + Utilities.getUuid())
  if (!props.getProperty('PAYMENT_DETAILS'))
    props.setProperty('PAYMENT_DETAILS', 'REPLACE ME: write your bank account / UPI details here (shown in the acceptance email). Accept is blocked until you change this.')
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyCheck_') ScriptApp.deleteTrigger(t) })
  ScriptApp.newTrigger('dailyCheck_').timeBased().everyDays(1).atHour(9).inTimezone(TZ_).create()
  Logger.log('Setup done. Next: Project Settings > Script properties > edit PAYMENT_DETAILS, then Deploy > New deployment > Web app.')
}

/** Run from the editor to try the whole flow with a dummy order. It emails the studio inbox only. */
function testSubmit() {
  var me = studioEmail_()
  var today = todayIST_()
  var r = handleSubmit_({
    action: 'client_submit', engagement: 'short', clientKind: 'Business', legalName: 'TEST Client Pvt Ltd',
    address: '1 Test Street, Test City, UP 201301', gst: '', contactName: 'Test Person', contactEmail: me, contactPhone: '+91 90000 00000',
    signatoryName: 'Test Person', signatoryDesignation: 'Director', services: ['Video Editing'], fee: 12000, quoteRef: 'TEST',
    startDate: today, brief: '', nativeFiles: 'No', generativeAi: 'Allowed', portfolioUse: 'Allowed', specialRequests: 'Test order, ignore.',
    projectName: 'Test project', deliverables: '1 test video', deliveryDate: addWorkingDays_(today, 10), revisionRounds: 2,
    brandName: '', monthlyScope: '', minTermMonths: 0, termsVersion: CLIENT_TERMS_VERSION_, userAgent: 'Apps Script editor', website: '',
  })
  Logger.log(JSON.stringify(r))
}

/* ------------------------------------------------------------------ web app entry points */

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    if (d.action === 'client_submit') return json_(handleSubmit_(d))
    return json_({ ok: false, error: 'Unknown action.' })
  } catch (err) {
    console.error(err && err.stack ? err.stack : err)
    return json_({ ok: false, error: 'Something went wrong on our side. Please try again, or email ' + studioEmail_() + '.' })
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {}
  if (p.a === 'review' && p.ref) {
    if (!sigOk_(p.ref, p.sig)) return text_('This link is invalid.')
    return reviewPage_(p.ref, p.sig)
  }
  return text_(STUDIO_NAME_ + ' client agreements: online.')
}

/* ------------------------------------------------------------------ submit */

function handleSubmit_(d) {
  if (d.website) return { ok: true, data: { ref: 'CSA-0000' } } // honeypot: pretend success, save nothing
  var v = clean_(d)
  if (v.error) return { ok: false, error: v.error }

  var cache = CacheService.getScriptCache()
  var hourKey = 'h:' + v.contactEmail
  var dayKey = 'd:' + todayIST_()
  var perEmail = Number(cache.get(hourKey) || 0)
  var perDay = Number(cache.get(dayKey) || 0)
  if (perEmail >= MAX_PER_EMAIL_PER_HOUR_ || perDay >= MAX_PER_DAY_)
    return { ok: false, error: 'Too many submissions right now. Please try again later, or email ' + studioEmail_() + '.' }

  var lock = LockService.getScriptLock()
  lock.waitLock(20000)
  var ref
  try {
    var sh = sheet_()
    var n = Math.max(0, sh.getLastRow() - 1) + 1
    ref = 'CSA-' + Utilities.formatDate(new Date(), TZ_, 'yyMM') + '-' + ('000' + n).slice(-4)
    var row = new Array(HEADERS_.length).fill('')
    var set = function (h, val) { row[COL_[h] - 1] = cell_(val) }
    set('Ref', ref)
    set('Submitted', Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm:ss') + ' IST')
    set('Status', 'Submitted')
    set('Type', v.engagement === 'short' ? 'Short-term project' : 'Long-term retainer')
    set('Client', v.legalName); set('Client kind', v.clientKind)
    set('Project / brand', v.engagement === 'short' ? v.projectName : v.brandName)
    set('Fee (INR, excl GST)', v.fee)
    set('Contact', v.contactName); set('Email', v.contactEmail); set('Phone', v.contactPhone); set('Address', v.address); set('GST', v.gst)
    set('Services', v.services.join(', ')); set('Quote ref', v.quoteRef); set('Start date', v.startDate); set('Delivery date', v.deliveryDate)
    set('Revision rounds', v.revisionRounds || ''); set('Min term (months)', v.minTermMonths || '')
    set('Deliverables / monthly scope', v.engagement === 'short' ? v.deliverables : v.monthlyScope)
    set('Brief link', v.brief); set('Native files', v.nativeFiles === 'Yes' ? 'Included files + request for a quote on extras' : 'All files included in package or order'); set('Gen AI', v.generativeAi); set('Portfolio use', v.portfolioUse)
    set('Special requests', v.specialRequests); set('Signed by', v.signatoryName); set('Designation', v.signatoryDesignation)
    set('Terms version', v.termsVersion); set('Browser', v.userAgent)
    sh.appendRow(row)
  } finally {
    lock.releaseLock()
  }
  cache.put(hourKey, String(perEmail + 1), 3600)
  cache.put(dayKey, String(perDay + 1), 86400)

  var rec = recordFor_(ref)
  try { mailStudioNew_(rec) } catch (err) { console.error('studio mail failed', err) }
  try { mailClientReceived_(rec) } catch (err) { console.error('client mail failed', err) }
  return { ok: true, data: { ref: ref } }
}

/* ------------------------------------------------------------------ admin page + actions */

function reviewPage_(ref, sig) {
  var rec = recordFor_(ref)
  if (!rec) return text_('Order not found.')
  var status = rec.Status
  var buttons = ''
  if (status === 'Submitted')
    buttons = btn_('accept', 'Accept and send invoice details', true) + btn_('decline', 'Decline', false)
  else if (status === 'Accepted - awaiting advance')
    buttons = btn_('advance_received', 'Confirm advance received', true) + btn_('lapse', 'Mark as lapsed', false)
  var rows = ['Ref', 'Submitted', 'Status', 'Type', 'Client', 'Client kind', 'Project / brand', 'Fee (INR, excl GST)', 'Contact', 'Email', 'Phone', 'Address', 'GST',
    'Services', 'Quote ref', 'Start date', 'Delivery date', 'Revision rounds', 'Min term (months)', 'Deliverables / monthly scope', 'Brief link',
    'Native files', 'Gen AI', 'Portfolio use', 'Special requests', 'Signed by', 'Designation', 'Terms version', 'Advance due by', 'Advance amount (INR)', 'Advance received on']
  var table = rows.filter(function (h) { return rec[h] !== '' && rec[h] !== undefined }).map(function (h) {
    return '<tr><th>' + esc_(h) + '</th><td>' + esc_(String(rec[h])) + '</td></tr>'
  }).join('')
  var html =
    '<!doctype html><html><head><base target="_top"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    'body{margin:0;background:#000;color:#f2f2f2;font:15px/1.5 system-ui,sans-serif;padding:24px}main{max-width:760px;margin:0 auto}' +
    'h1{font-size:24px;margin:0 0 4px}p.s{color:#9a9a9a;margin:0 0 20px}table{width:100%;border-collapse:collapse;margin-bottom:22px}' +
    'th,td{border:1px solid #333;padding:8px 10px;text-align:left;vertical-align:top;word-break:break-word}th{width:34%;background:#111;font-weight:600}' +
    'button{font:inherit;font-weight:600;padding:12px 20px;border-radius:999px;border:1px solid #fff;margin:0 10px 10px 0;cursor:pointer;background:#000;color:#fff}' +
    'button.p{background:#fff;color:#000}button:disabled{opacity:.5}textarea{width:100%;box-sizing:border-box;background:#0b0b0b;color:#fff;border:1px solid #444;border-radius:8px;padding:10px;font:inherit;margin-bottom:14px}' +
    '#out{padding:14px;border:1px solid #fff;border-radius:10px;display:none;white-space:pre-wrap}</style></head><body><main>' +
    '<h1>' + esc_(ref) + '</h1><p class="s">Client Service Agreement order. Status: <b>' + esc_(status) + '</b></p><table>' + table + '</table>' +
    (buttons ? '<label for="note">Optional note to the client (included in the email)</label><textarea id="note" rows="3" maxlength="600"></textarea>' + buttons : '') +
    '<div id="out"></div><script>' +
    'function go(a,b){var n=document.getElementById("note");var bs=document.querySelectorAll("button");bs.forEach(function(x){x.disabled=true});' +
    'google.script.run.withSuccessHandler(function(m){var o=document.getElementById("out");o.style.display="block";o.textContent=m}).' +
    'withFailureHandler(function(e){bs.forEach(function(x){x.disabled=false});alert("Failed: "+e.message)}).adminAction(' + JSON.stringify(ref) + ',a,' + JSON.stringify(sig) + ',n?n.value:"")}' +
    '</script></main></body></html>'
  return HtmlService.createHtmlOutput(html).setTitle(ref + ' - ' + STUDIO_NAME_).addMetaTag('viewport', 'width=device-width, initial-scale=1')
}

function btn_(action, label, primary) {
  return '<button class="' + (primary ? 'p' : '') + '" onclick="go(' + "'" + action + "'" + ')">' + esc_(label) + '</button>'
}

/** Called from the review page (google.script.run). Verifies the signed link again before doing anything. */
function adminAction(ref, action, sig, note) {
  if (!sigOk_(ref, sig)) throw new Error('Invalid link.')
  note = String(note || '').slice(0, 600)
  var lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    var rec = recordFor_(ref)
    if (!rec) throw new Error('Order not found.')
    var sh = sheet_()
    var put = function (h, val) { sh.getRange(rec._row, COL_[h]).setValue(cell_(val)) }
    var today = todayIST_()

    if (action === 'accept') {
      if (rec.Status !== 'Submitted') throw new Error('This order is already ' + rec.Status + '.')
      var pay = PropertiesService.getScriptProperties().getProperty('PAYMENT_DETAILS') || ''
      if (!pay || pay.indexOf('REPLACE ME') === 0) throw new Error('Set PAYMENT_DETAILS in Script properties first, then try again.')
      var type = rec.Type === 'Short-term project' ? 'short' : 'long'
      var sched = scheduleFor_(type, Number(rec['Fee (INR, excl GST)']))
      var due = addWorkingDays_(today, ADVANCE_WINDOW_DAYS_)
      put('Status', 'Accepted - awaiting advance'); put('Accepted on', today); put('Advance due by', due); put('Advance amount (INR)', sched[0].amount)
      rec = recordFor_(ref)
      mailClientAccepted_(rec, sched, due, pay, note)
      return 'Accepted. The client has been emailed the advance details (' + inr_(sched[0].amount) + ' + GST, due by ' + due + ').\n\n' +
        'Next for the studio: create the project in Notion (template "New Client Project", Status = Lead), make the Drive folder "' + rec.Client + ' - ' + rec['Project / brand'] + '", and link both. ' +
        'When the money arrives, open this link again and press "Advance received".'
    }
    if (action === 'decline') {
      if (rec.Status !== 'Submitted') throw new Error('This order is already ' + rec.Status + '.')
      put('Status', 'Declined')
      mailClientSimple_(rec, 'About your order ' + ref, 'Thank you for your interest in ' + STUDIO_NAME_ + '. We are unable to take up this order as submitted.' + (note ? '\n\n' + note : '') + '\n\nYou are welcome to reply to this email to discuss it.')
      return 'Declined. The client has been emailed.'
    }
    if (action === 'advance_received') {
      if (rec.Status !== 'Accepted - awaiting advance') throw new Error('This order is ' + rec.Status + ', not waiting for an advance.')
      put('Status', 'Active'); put('Advance received on', today)
      mailClientSimple_(rec, 'Advance received (' + ref + ')',
        'We have received your advance for ' + rec['Project / brand'] + '. Thank you. We will confirm kick-off once the booked date and materials are in place.\n\nOur project lead will contact you on this email address (and WhatsApp if you prefer) with the next steps. Please keep your brief and files ready if you have not shared them yet.' + (note ? '\n\n' + note : ''))
      return 'Marked as Active. Confirm the brief, access and booked start date before kick-off.\n\nNext: move the Notion project from Lead to Briefing, share the Drive folder with the right freelancers (Viewer on Brief and RawAssets, Editor on WIP), and create the tasks.'
    }
    if (action === 'lapse') {
      if (!rec['Advance due by'] || today <= rec['Advance due by']) throw new Error('The advance window has not ended.')
      if (rec.Status !== 'Accepted - awaiting advance') throw new Error('This order is ' + rec.Status + ', not waiting for an advance.')
      put('Status', 'Lapsed')
      mailClientSimple_(rec, 'Your order ' + ref + ' has lapsed',
        'We did not receive the advance within the ' + ADVANCE_WINDOW_DAYS_ + ' Working Days allowed, so we have released the slot we reserved and this order has lapsed under Clause 5.2 of the agreement. No charge applies.\n\nIf you would still like to go ahead, reply to this email and we will check our schedule and send a fresh invoice.' + (note ? '\n\n' + note : ''))
      return 'Marked as lapsed. The client has been emailed.'
    }
    throw new Error('Unknown action.')
  } finally {
    lock.releaseLock()
  }
}

/** Daily: tell the studio about orders whose advance window has ended without payment. */
function dailyCheck_() {
  var sh = sheet_()
  var last = sh.getLastRow()
  if (last < 2) return
  var today = todayIST_()
  var overdue = []
  for (var r = 2; r <= last; r++) {
    var rec = rowRecord_(sh, r)
    if (rec.Status === 'Accepted - awaiting advance' && rec['Advance due by'] && String(rec['Advance due by']) < today && !rec['Lapse alert sent']) {
      overdue.push(rec)
      sh.getRange(r, COL_['Lapse alert sent']).setValue('yes ' + today)
    }
  }
  if (!overdue.length) return
  var body = overdue.map(function (o) {
    return '<p><b>' + esc_(o.Ref) + '</b> ' + esc_(o.Client) + ' (' + esc_(o['Project / brand']) + '): advance of ' + inr_(o['Advance amount (INR)']) + ' was due by ' + esc_(String(o['Advance due by'])) +
      '. <a href="' + reviewUrl_(o.Ref) + '">Open</a> to mark it received or lapsed.</p>'
  }).join('')
  MailApp.sendEmail({ to: studioEmail_(), subject: 'Advance window ended: ' + overdue.length + ' order(s) unpaid', htmlBody: body, body: 'Open the Client Agreements sheet: some advances are overdue.', name: STUDIO_NAME_ + ' system' })
}

/* ------------------------------------------------------------------ emails */

function mailStudioNew_(rec) {
  var url = reviewUrl_(rec.Ref)
  var body =
    '<p><b>New client order ' + esc_(rec.Ref) + '</b></p>' +
    '<p>' + esc_(rec.Type) + ' &middot; ' + esc_(rec.Client) + ' &middot; ' + esc_(rec['Project / brand']) + ' &middot; ' + inr_(rec['Fee (INR, excl GST)']) + ' excl GST</p>' +
    '<p>Contact: ' + esc_(rec.Contact) + ', ' + esc_(rec.Email) + ', ' + esc_(rec.Phone) + '<br>Services: ' + esc_(rec.Services) + '<br>Start: ' + esc_(String(rec['Start date'])) +
    (rec['Delivery date'] ? '<br>Deliver by: ' + esc_(String(rec['Delivery date'])) : '') + '<br>Signed by: ' + esc_(rec['Signed by']) + (rec.Designation ? ' (' + esc_(rec.Designation) + ')' : '') + '</p>' +
    '<p><b>Check the fee against your quote</b> before accepting.</p>' +
    '<p><a href="' + url + '" style="display:inline-block;padding:12px 20px;background:#000;color:#fff;border-radius:999px;text-decoration:none">Review and accept</a></p>' +
    '<p style="color:#777;font-size:12px">This link is private to the founders. Do not forward it.</p>'
  MailApp.sendEmail({ to: studioEmail_(), subject: 'New client order ' + rec.Ref + ': ' + rec.Client + ' (' + rec.Type + ')', htmlBody: body, body: 'New client order ' + rec.Ref + '. Review: ' + url, name: STUDIO_NAME_ + ' system', replyTo: rec.Email })
}

function mailClientReceived_(rec) {
  mailClientSimple_(rec, 'We received your order ' + rec.Ref,
    'Thank you, ' + rec.Contact + '. We have received your ' + (rec.Type === 'Short-term project' ? 'project' : 'retainer') + ' order (' + rec.Ref + ') for ' + rec['Project / brand'] + ', signed by ' + rec['Signed by'] + '.\n\n' +
    'What happens next:\n1. We review it against our quote and reply by email.\n2. When we accept it, you get the invoice details. The advance is due within ' + ADVANCE_WINDOW_DAYS_ + ' Working Days of our acceptance.\n3. Work starts on the booked date after acceptance, cleared advance and complete materials.\n\n' +
    'Your acceptance of the Client Service Agreement (version ' + rec['Terms version'] + ') is recorded with the date and time. Reply to this email if anything above is wrong.')
}

function mailClientAccepted_(rec, sched, due, pay, note) {
  var lines = sched.map(function (s) { return ' - ' + s.label + (s.percent < 100 ? ' (' + s.percent + '%)' : '') + ': ' + inr_(s.amount) + ' + GST. ' + s.when })
  var text =
    'Good news, ' + rec.Contact + ': we have accepted your order ' + rec.Ref + ' for ' + rec['Project / brand'] + '.\n\n' +
    'Advance to pay now: ' + inr_(sched[0].amount) + ' + GST (if applicable).\nPlease pay by: ' + due + ' (' + ADVANCE_WINDOW_DAYS_ + ' Working Days). Work starts on the booked date after acceptance, cleared advance and complete materials.\n\n' +
    'Payment details:\n' + pay + '\n\nUse ' + rec.Ref + ' as the payment reference, and reply with the payment screenshot or UTR number.\n\n' +
    'Full payment schedule (excluding GST):\n' + lines.join('\n') + '\n\n' +
    'If the advance is not received by ' + due + ', the order lapses and the slot we reserved is released (Clause 5.2).' + (note ? '\n\n' + note : '')
  mailClientSimple_(rec, 'Order accepted. Advance due by ' + due + ' (' + rec.Ref + ')', text)
}

function mailClientSimple_(rec, subject, text) {
  var html = '<div style="font:15px/1.6 system-ui,sans-serif;color:#111">' + esc_(text).replace(/\n/g, '<br>') +
    '<p style="margin-top:24px;color:#555">Heimer Studios<br>' + esc_(studioEmail_()) + '</p></div>'
  MailApp.sendEmail({ to: rec.Email, subject: subject, body: text + '\n\nHeimer Studios\n' + studioEmail_(), htmlBody: html, name: STUDIO_NAME_, replyTo: studioEmail_() })
}

/* ------------------------------------------------------------------ validation */

function clean_(d) {
  var s = function (x, max) { return String(x == null ? '' : x).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) }
  var v = {
    engagement: d.engagement === 'long' ? 'long' : d.engagement === 'short' ? 'short' : '',
    clientKind: d.clientKind === 'Individual' ? 'Individual' : 'Business',
    legalName: s(d.legalName, 120), address: s(d.address, 400), gst: s(d.gst, 15).toUpperCase(),
    contactName: s(d.contactName, 80), contactEmail: s(d.contactEmail, 120).toLowerCase(), contactPhone: s(d.contactPhone, 24),
    signatoryName: s(d.signatoryName, 80), signatoryDesignation: s(d.signatoryDesignation, 80),
    services: (Array.isArray(d.services) ? d.services : []).filter(function (x) { return SERVICES_.indexOf(x) >= 0 }),
    fee: Number(d.fee), quoteRef: s(d.quoteRef, 60), startDate: s(d.startDate, 10), deliveryDate: s(d.deliveryDate, 10), brief: s(d.brief, 300),
    nativeFiles: d.nativeFiles === 'Yes' ? 'Yes' : 'No', generativeAi: d.generativeAi === 'Not allowed' ? 'Not allowed' : 'Allowed',
    portfolioUse: d.portfolioUse === 'Not allowed' ? 'Not allowed' : 'Allowed', specialRequests: s(d.specialRequests, 800),
    projectName: s(d.projectName, 120), deliverables: s(d.deliverables, 800), revisionRounds: Number(d.revisionRounds) || 0,
    brandName: s(d.brandName, 120), monthlyScope: s(d.monthlyScope, 800), minTermMonths: Number(d.minTermMonths) || 0,
    termsVersion: s(d.termsVersion, 20), userAgent: s(d.userAgent, 300),
  }
  var bad = function (m) { return { error: m } }
  var date = /^\d{4}-\d{2}-\d{2}$/
  if (!v.engagement) return bad('Choose short-term or long-term.')
  if (v.legalName.length < 2 || v.address.length < 10) return bad('Please complete the client name and address.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.contactEmail)) return bad('Enter a valid email address.')
  if (!/^[+()\-\s\d]{8,24}$/.test(v.contactPhone)) return bad('Enter a valid phone number.')
  if (v.contactName.length < 2 || v.signatoryName.length < 2) return bad('Please enter the contact and signature names.')
  if (v.clientKind === 'Business' && v.signatoryDesignation.length < 2) return bad('Please enter your designation.')
  if (v.gst && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.gst)) return bad('Check the GST number.')
  if (!v.services.length) return bad('Choose at least one service.')
  if (v.termsVersion !== CLIENT_TERMS_VERSION_) return bad('Please reload and review the latest terms.')
  if (!Number.isInteger(v.revisionRounds) || v.revisionRounds < 2 || v.revisionRounds > 5) return bad('Revision rounds must be between 2 and 5.')
  // Store these on existing sheets too. Preserve the old column positions.
  v.specialRequests = [
    s(d.extraRate, 160) && 'Extra round / overage — ' + s(d.extraRate, 160),
    v.engagement === 'long' && s(d.turnaround, 200) && 'Turnaround — ' + s(d.turnaround, 200),
    v.engagement === 'long' && 'Response — ' + (s(d.responseTime, 80) || '1 Working Day'),
    v.specialRequests
  ].filter(Boolean).join('\n')
  if (!Number.isInteger(v.fee) || v.fee < 400 || v.fee > 10000000) return bad('Enter the fee from our quote.')
  if (!date.test(v.startDate) || v.startDate < todayIST_()) return bad('Choose a start date that is today or later.')
  if (v.engagement === 'short') {
    if (v.projectName.length < 2 || v.deliverables.length < 5) return bad('Please describe the project and deliverables.')
    if (!date.test(v.deliveryDate) || v.deliveryDate < v.startDate) return bad('Choose a delivery date on or after the start date.')
    v.brandName = ''; v.monthlyScope = ''; v.minTermMonths = 0
  } else {
    if (v.brandName.length < 2 || v.monthlyScope.length < 10) return bad('Please describe the brand and the monthly scope.')
    if ([3, 6, 12].indexOf(v.minTermMonths) < 0) return bad('Choose a minimum term of 3, 6 or 12 months.')
    v.projectName = ''; v.deliverables = ''; v.deliveryDate = ''
  }
  if (v.brief && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(v.brief)) return bad('Check the brief link.')
  return v
}

/* ------------------------------------------------------------------ payment schedule (keep in sync with src/lib/client-schedule.ts) */

function scheduleFor_(type, fee) {
  fee = Math.round(fee)
  var split = function (parts) {
    var used = 0
    return parts.map(function (p, i) {
      var last = i === parts.length - 1
      var amount = last ? fee - used : Math.round(fee * p[1] / 100)
      used += amount
      return { label: p[0], percent: p[1], amount: amount, when: p[2] }
    })
  }
  if (type === 'long') return [{ label: "First month's fee", percent: 100, amount: fee, when: 'In advance, within the Advance Window. Later months: invoiced on the 1st, due by the 5th.' }]
  if (fee < 10000) return split([['Advance', 50, 'Before work starts'], ['Final payment', 50, 'Before final files are released']])
  if (fee < 50000) return split([['Advance', 40, 'Before work starts'], ['Final payment', 60, 'Before final files are released']])
  return split([['Advance', 30, 'Before work starts'], ['First draft', 40, 'When the first draft is shared'], ['Final payment', 30, 'Before final files are released']])
}

/* ------------------------------------------------------------------ helpers */

function sheet_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')).getSheetByName(SHEET_NAME_) }
function studioEmail_() { return Session.getEffectiveUser().getEmail() }
function todayIST_() { return Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd') }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
function text_(t) { return ContentService.createTextOutput(t) }
function inr_(n) {
  var s = String(Math.round(Number(n) || 0))
  var tail = s.slice(-3), head = s.slice(0, -3)
  return '\u20B9' + (head ? head.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + tail
}
function esc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') }
/** Stops a cell that starts with = + - @ from being run as a formula in Sheets. */
function cell_(x) { return typeof x === 'string' && /^[=+\-@]/.test(x) ? "'" + x : x }

/** Match the IST closure calendar shared with the Order. */
function addWorkingDays_(dateStr, n) {
  var closures = (PropertiesService.getScriptProperties().getProperty('HOLIDAYS_IST') || '').split(/[\s,]+/)
  var d = new Date(dateStr + 'T12:00:00Z')
  while (n > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (d.getUTCDay() !== 0 && closures.indexOf(d.toISOString().slice(0, 10)) === -1) n--
  }
  return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd')
}

function sig_(ref) {
  var key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY')
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(ref, key)).replace(/=+$/, '')
}
function sigOk_(ref, sig) {
  if (!ref || !sig) return false
  var a = sig_(String(ref)), b = String(sig)
  if (a.length !== b.length) return false
  var diff = 0
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
function reviewUrl_(ref) {
  var base = PropertiesService.getScriptProperties().getProperty('WEB_APP_URL') || ScriptApp.getService().getUrl()
  return base + '?a=review&ref=' + encodeURIComponent(ref) + '&sig=' + sig_(ref)
}

function rowRecord_(sh, r) {
  var vals = sh.getRange(r, 1, 1, HEADERS_.length).getValues()[0]
  var rec = { _row: r }
  HEADERS_.forEach(function (h, i) { rec[h] = vals[i] instanceof Date ? Utilities.formatDate(vals[i], TZ_, 'yyyy-MM-dd') : vals[i] })
  return rec
}
function recordFor_(ref) {
  var sh = sheet_()
  var last = sh.getLastRow()
  if (last < 2) return null
  var refs = sh.getRange(2, COL_['Ref'], last - 1, 1).getValues()
  for (var i = 0; i < refs.length; i++) if (refs[i][0] === ref) return rowRecord_(sh, i + 2)
  return null
}
