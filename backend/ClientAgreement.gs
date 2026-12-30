// Standalone Google Apps Script, separate from hiring. See CLIENT_AGREEMENT_SETUP.md.
// Only doPost and the static readiness check are exposed over HTTP. No private review URLs.
var CLIENT_TERMS_VERSION_ = '1.1'
var ADVANCE_WINDOW_DAYS_ = 3
var STUDIO_NAME_ = 'Heimer Studios'
var SHEET_NAME_ = 'Agreements'
var TZ_ = 'Asia/Kolkata'
var SERVICES_ = ['3D Animation', 'VFX', 'Motion Graphic', 'Brand Identity', 'Graphic Designing', 'Video Editing', 'Web Development']
var ACTIONS_ = ['Confirm order', 'Request changes', 'Decline order', 'Confirm advance', 'Mark lapsed', 'Retry failed email']
var FEE_ = 'Fee (INR, excl GST)'
var SCOPE_ = 'Deliverables / monthly scope'
var HEADERS_ = [
  'Ref', 'Status', 'Review action', 'Client note', 'Client', 'Project / brand', FEE_, 'Type',
  'Submitted', 'Contact', 'Email', 'Phone', 'Client kind', 'Address', 'GST', 'Services', 'Quote ref',
  'Start date', 'Delivery date', SCOPE_, 'Brief link', 'Min term (months)', 'Revision rounds',
  'Extra round / overage', 'Turnaround', 'Response time', 'Native files', 'Gen AI', 'Portfolio use',
  'Special requests', 'Signed by', 'Designation', 'Terms version', 'Consent', 'Email verified',
  'Advance amount (INR)', 'Accepted on', 'Advance due by', 'Advance received on', 'Lapse alert sent',
  'Studio email', 'Client copy', 'Decision email', 'Action log', 'Browser', 'Request ID', 'Original order', 'Order integrity'
]
var COL_ = {}
HEADERS_.forEach(function (h, i) { COL_[h] = i + 1 })

function setup() {
  var p = PropertiesService.getScriptProperties()
  var owner = Session.getEffectiveUser().getEmail().toLowerCase()
  if (owner !== 'contact.heimer.studios@gmail.com' || (p.getProperty('OWNER') && p.getProperty('OWNER') !== owner)) throw Error('Use the original Google account.')
  var ss = p.getProperty('SHEET_ID') ? SpreadsheetApp.openById(p.getProperty('SHEET_ID')) :
    SpreadsheetApp.create('Heimer Studios - Client Agreements', 500, HEADERS_.length)
  var sh = ss.getSheetByName(SHEET_NAME_) || ss.getSheets()[0]
  if (sh.getLastRow() && sh.getRange(1, 1, 1, HEADERS_.length).getValues()[0].join('|') !== HEADERS_.join('|'))
    throw Error('Header mismatch. Do not reuse a different spreadsheet.')
  p.setProperties({SHEET_ID: ss.getId(), OWNER: owner})
  if (!p.getProperty('VERIFY_KEY')) p.setProperty('VERIFY_KEY', Utilities.getUuid() + Utilities.getUuid())
  ss.setSpreadsheetTimeZone(TZ_)
  sh.setName(SHEET_NAME_)
  sh.getRange(1, 1, 1, HEADERS_.length).setValues([HEADERS_]).setFontWeight('bold').setBackground('#e9edf2').setWrap(true)
  sh.setRowHeight(1, 42)
  sh.setFrozenRows(1)
  sh.setFrozenColumns(1)
  sh.setColumnWidths(1, HEADERS_.length, 180)
  ;[1, 2, 3, 4, 5, 6, 9, 11, 14, 20, 30, 34, 44].forEach(function(c) { sh.setColumnWidth(c, c === 20 || c === 44 ? 380 : 235) })
  sh.getRange(1, 3).setNote('Choose an action only after checking the signed copy against your quote. Confirm order sends written acceptance. Open emails do not change the order.')
  sh.getRange(1, 4).setNote('Optional message to the client. Add before choosing an action. Required when requesting changes. Keep bank details in your invoice.')
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), HEADERS_.length).createFilter()
  sh.hideColumns(COL_['Request ID'], 3)
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (['reviewEdit_', 'dailyCheck_', 'retryCopies_'].indexOf(t.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(t)
  })
  ScriptApp.newTrigger('reviewEdit_').forSpreadsheet(ss).onEdit().create()
  ScriptApp.newTrigger('dailyCheck_').timeBased().everyDays(1).atHour(9).inTimezone(TZ_).create()
  ScriptApp.newTrigger('retryCopies_').timeBased().everyMinutes(15).create()
  Logger.log(ss.getUrl())
}

function doGet() {
  return json_({service: 'heimer-client', version: CLIENT_TERMS_VERSION_, ready: !!PropertiesService.getScriptProperties().getProperty('SHEET_ID')})
}
function doPost(e) {
  try {
    var body = e && e.postData && e.postData.contents
    if (!body || body.length > 18000) return json_(fail_('Check the form and try again.'))
    var d = JSON.parse(body)
    if (!d || d.website || d.termsVersion !== CLIENT_TERMS_VERSION_) return json_(fail_('Please reload and review the current agreement.'))
    if (d.action === 'client_code') return json_(issueCode_(d))
    if (d.action === 'client_submit') return json_(handleSubmit_(d, false))
    return json_(fail_('Unknown request.'))
  } catch (err) {
    return json_(fail_('We could not confirm the result. Check your email before retrying or contact the studio.'))
  }
}
function fail_(error) { return { ok: false, error: error } }
function locked_(fn) {
  var lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try { return fn() } finally { lock.releaseLock() }
}
function tag_(s) {
  return 'hs_' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, PropertiesService.getScriptProperties().getProperty('VERIFY_KEY')))
}
function emailValid_(s) {
  return typeof s === 'string' && s.length <= 120 && /^[a-z0-9_+.%'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(s) && !/\.\.|^\.|\.@/.test(s)
}
function issueCode_(d) {
  var email = String(d.contactEmail || '').trim().toLowerCase()
  if (!emailValid_(email)) return fail_('Enter one valid email address.')
  return locked_(function() {
    var cache = CacheService.getScriptCache()
    var mailbox = email.replace(/^([^@]+)@googlemail[.]com$/, '$1@gmail.com')
    if (mailbox.endsWith('@gmail.com')) mailbox = mailbox.split('@')[0].split('+')[0].replace(/[.]/g, '') + '@gmail.com'
    var key = 'send:' + tag_(mailbox)
    var hour = Number(cache.get(key) || 0), dayKey = 'sent:' + todayIST_()
    var props = PropertiesService.getScriptProperties(), count = Number(props.getProperty(dayKey) || 0)
    if (cache.get('wait:' + key) || hour >= 3 || count >= 30 || MailApp.getRemainingDailyQuota() < 6)
      return fail_('Please wait before requesting another code. If you need help, contact the studio.')
    var challenge = Utilities.getUuid()
    var code = String(parseInt(Utilities.getUuid().slice(0, 8), 16) % 1000000).padStart(6, '0')
    var state = { hash: tag_(challenge + ':' + email + ':' + code), tries: 0, expires: Date.now() + 600000 }
    cache.put('code:' + challenge, JSON.stringify(state), 600)
    cache.put('wait:' + key, '1', 60)
    cache.put(key, String(hour + 1), 3600)
    props.setProperty(dayKey, String(count + 1))
    if (!count) props.getKeys().filter(function(k) { return k.indexOf('sent:') === 0 && k !== dayKey }).forEach(function(k) { props.deleteProperty(k) })
    MailApp.sendEmail({ to: email, name: STUDIO_NAME_, subject: 'Verify your email for Heimer Studios',
      body: 'Your agreement verification code is ' + code + '. It expires in 10 minutes. Enter it only on heimerstudios.github.io. Do not share it. If you did not request it, ignore this message. No order has been placed.' })
    return { ok: true, data: { challenge: challenge } }
  })
}
function verified_(d, email) {
  var cache = CacheService.getScriptCache(), key = 'code:' + d.challenge
  var state = JSON.parse(cache.get(key) || 'null')
  if (!state || state.expires <= Date.now() || state.tries >= 5) return false
  if (state.hash === tag_(d.challenge + ':' + email + ':' + d.code)) return true
  state.tries++
  cache.put(key, JSON.stringify(state), 600)
  return false
}
function handleSubmit_(d, test) {
  if (d.website || d.termsAccepted !== true || d.authorityConfirmed !== true) return fail_('Confirm both statements before signing.')
  if (typeof d.challenge !== 'string' || !/^[a-f0-9-]{36}$/i.test(d.challenge) || typeof d.code !== 'string' || !/^\d{6}$/.test(d.code)) return fail_('Enter the six-digit email code.')
  if (!['Business','Individual'].includes(d.clientKind) || !['Yes','No'].includes(d.nativeFiles) ||
      !['Allowed','Not allowed'].includes(d.generativeAi) || !['Allowed','Not allowed'].includes(d.portfolioUse))
    return fail_('Check your client type and permissions.')
  var v = clean_(d)
  if (v.error) return fail_(v.error)
  if (test && v.contactEmail !== studioEmail_().toLowerCase()) return fail_('Test recipient must be the studio.')
  var id = tag_(JSON.stringify([d.challenge, d.code, v]))
  var saved = locked_(function() {
    var sh = sheet_()
    var existing = find_(sh, 'Request ID', id)
    if (existing) return {ok: true, data: {ref: existing.Ref, copySent: existing['Client copy'] === 'Sent'}}
    if (!test && !verified_(d, v.contactEmail)) return fail_('Incorrect or expired code. Check the email address or request another code.')
    if (sh.getRange(1, 1, 1, HEADERS_.length).getValues()[0].join('|') !== HEADERS_.join('|')) throw Error('Unexpected sheet headers.')
    var ref = (test ? 'TEST-' : 'CSA-') + Utilities.getUuid().slice(0, 13).replace('-', '').toUpperCase()
    var rec = newOrder_(v, ref, !!test)
    rec['Request ID'] = id
    rec['Original order'] = JSON.stringify(rec)
    rec['Order integrity'] = tag_(rec['Original order'])
    rec.Status = test ? 'Test only' : 'Pending review'
    rec['Studio email'] = rec['Client copy'] = 'Queued'
    var row = sh.getLastRow() + 1
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100)
    var range = sh.getRange(row, 1, 1, HEADERS_.length)
    range.setNumberFormat('@').setVerticalAlignment('top').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP)
    range.setValues([HEADERS_.map(function(h) { return cell_(rec[h] == null ? '' : rec[h]) })])
    sh.getRange(row, COL_[FEE_]).setNumberFormat('"₹"#,##0')
    sh.getRange(row, COL_['Advance amount (INR)']).setNumberFormat('"₹"#,##0')
    sh.getRange(row, COL_['Review action']).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ACTIONS_, true).setAllowInvalid(false).build())
    sh.getRange(row, COL_.Status).setBackground(test ? '#e9edf2' : '#fff1cf')
    sh.setRowHeight(row, 38)
    SpreadsheetApp.flush()
    CacheService.getScriptCache().remove('code:' + d.challenge)
    return { ok: true, data: { ref: ref, copySent: false }, fresh: true }
  })
  if (saved.fresh) {
    delete saved.fresh
    try { saved.data.copySent = deliverCopies_(saved.data.ref) } catch (_) { /* Sheet is authoritative. Retry trigger recovers. */ }
  }
  return saved
}

function newOrder_(v, ref, test) {
  var short = v.engagement === 'short'
  return {
    Ref: ref, Submitted: Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm:ss') + ' IST',
    Type: short ? 'Short-term project' : 'Long-term retainer', Client: v.legalName, 'Client kind': v.clientKind,
    'Project / brand': short ? v.projectName : v.brandName, 'Fee (INR, excl GST)': v.fee,
    Contact: v.contactName, Email: v.contactEmail, Phone: v.contactPhone, Address: v.address, GST: v.gst,
    Services: v.services.join(', '), 'Quote ref': v.quoteRef, 'Start date': v.startDate, 'Delivery date': v.deliveryDate,
    'Revision rounds': v.revisionRounds, 'Min term (months)': short ? '' : v.minTermMonths,
    'Deliverables / monthly scope': short ? v.deliverables : v.monthlyScope, 'Brief link': v.brief,
    'Native files': v.nativeFiles === 'Yes' ? 'Included files + quote requested for extras' : 'Files included in the package or order',
    'Gen AI': v.generativeAi, 'Portfolio use': v.portfolioUse, 'Special requests': v.specialRequests,
    'Extra round / overage': v.extraRate, Turnaround: v.turnaround, 'Response time': v.responseTime,
    'Signed by': v.signatoryName, Designation: v.signatoryDesignation,
    'Terms version': v.termsVersion, Browser: v.userAgent, 'Email verified': test ? 'Studio test only' : 'Yes',
    Consent: test ? 'Test only. No agreement.' : 'Accepted the master and ' + (short ? 'short-term' : 'retainer') +
      ' terms. Confirmed accurate details and ' + (v.clientKind === 'Business' ? 'authority to sign.' : 'age 18 or older.'),
    'Advance amount (INR)': scheduleFor_(v.engagement, v.fee)[0].amount
  }
}

function original_(row) {
  if (tag_(row['Original order']) !== row['Order integrity']) throw Error('Check the original order.')
  var original = JSON.parse(row['Original order'])
  if (original.Ref !== row.Ref || original.Email !== row.Email || original['Request ID'] !== row['Request ID'] ||
      !emailValid_(original.Email) || (original.Ref.indexOf('TEST-') === 0 && original.Email !== studioEmail_()))
    throw Error('Order data changed. Review the original submission.')
  return original
}
function copyText_(r) {
  var terms = TERMS_SNAPSHOTS_[r['Terms version']]
  if (!terms) throw Error('Matching terms are missing.')
  var short = r.Type === 'Short-term project'
  var schedule = scheduleFor_(short ? 'short' : 'long', +r[FEE_])
  return [
    STUDIO_NAME_ + '  /  Client Service Agreement  /  v' + r['Terms version'],
    r.Ref + '  •  ' + r.Submitted,
    r.Ref.indexOf('TEST-') === 0 ? 'TEST ONLY — No agreement or payment.' : 'Client submission. The studio confirms acceptance separately in writing.',
    'ORDER DETAILS',
    HEADERS_.filter(function(h) { return h !== 'Request ID' && h !== 'Browser' && h !== 'Ref' && h !== 'Submitted' && r[h] !== undefined && r[h] !== '' })
      .map(function(h) { return h + ' — ' + (h === FEE_ || h === 'Advance amount (INR)' ? inr_(r[h]) : r[h]) }).join('\n'),
    'PAYMENT SCHEDULE  /  BEFORE APPLICABLE GST',
    schedule.map(function(s) { return s.label + ' (' + s.percent + '%) — ' + inr_(s.amount) + '. ' + s.when }).join('\n'),
    'The studio will check the quote and order details first. No advance is due on submission.',
    terms.common, short ? terms.short : terms.long
  ].join('\n\n')
}
function attachment_(r) {
  var text = copyText_(r)
  try {
    var html = '<!doctype html><html><head><meta charset="UTF-8"><style>@page{margin:19mm}body{font:11pt/1.5 Arial,sans-serif;color:#1a1a1a}h2{font-size:15pt;page-break-after:avoid}p{overflow-wrap:anywhere}</style></head><body>' +
      text.split('\n\n').map(function(part, i) {
        var tag = (i === 0 || i === 3 || i === 5 || /^((Master Terms|Short-term Project Terms|Long-term Retainer Terms)|\d+([.]\d+)?[.]? [A-Z][^.!?]{1,65}$)/.test(part)) ? 'h2' : 'p'
        return '<' + tag + '>' + esc_(part).replace(/\n/g, '<br>') + '</' + tag + '>'
      }).join('') + '</body></html>'
    return Utilities.newBlob(html, 'text/html', r.Ref + '.html').getAs('application/pdf').setName(r.Ref + '.pdf')
  } catch (_) {
    return Utilities.newBlob(text, 'text/plain', r.Ref + '.txt')
  }
}
function mail_(address, subject, message, attachment, privateUrl) {
  var html = '<div style="max-width:600px;font:16px/1.6 Arial,sans-serif;color:#191919"><div style="padding:20px;background:#111;color:#fff;letter-spacing:2px"><b>HEIMER STUDIOS</b></div>' +
    '<p>' + esc_(message).replace(/\n/g, '<br>') + '</p>' +
    (privateUrl ? '<p><a style="display:inline-block;padding:12px 20px;background:#111;color:white;border-radius:24px;text-decoration:none" href="' + esc_(privateUrl) + '">Review in private Sheet →</a></p>' : '') +
    '<p style="color:#666">Heimer Studios<br>' + esc_(studioEmail_()) + '</p></div>'
  var msg = { to: address, name: STUDIO_NAME_, replyTo: studioEmail_(), subject: subject,
    body: message + (privateUrl ? '\n\n' + privateUrl : '') + '\n\n' + STUDIO_NAME_ + '\n' + studioEmail_(), htmlBody: html }
  if (attachment) msg.attachments = [attachment]
  MailApp.sendEmail(msg)
}
function reviewUrl_(sh, row) {
  return sh.getParent().getUrl().split('#')[0] + '#gid=' + sh.getSheetId() + '&range=A' + row + ':D' + row
}
function deliverCopies_(ref, manual) {
  return locked_(function() {
    var sh = sheet_(), row = find_(sh, 'Ref', ref)
    if (!row) throw Error('Missing record')
    var r = original_(row)
    var file, test = ref.indexOf('TEST-') === 0
    var summary = r.Type + ' • ' + inr_(r[FEE_]) + ' before GST\n' + r.Client + ' / ' + r['Project / brand'] + '\n' + r.Services
    var pre = test ? 'STUDIO TEST ONLY — no action or payment.\n\n' : ''
    ;['Studio email', 'Client copy'].forEach(function(k) {
      if (row[k] === 'Sent' || (!manual && row[k] === 'Needs retry')) return
      var studio = k === 'Studio email'
      var attempts = Number(String(row[k]).split(' ')[1]) || 0
      try {
        if (!file) file = attachment_(r)
        if (studio) {
          mail_(studioEmail_(), 'Review client agreement • ' + ref,
            pre + summary + '\n\n' + r.Contact + ' • ' + r.Email + ' • ' + r.Phone +
            '\nSigned by ' + r['Signed by'] + ' on ' + r.Submitted +
            '\n\nRead the attached order and terms. Check the reference, client, scope, fee and dates against your quote. In the private Sheet, enter any note in column D first. Then choose Confirm order, Request changes or Decline order in column C. Confirm order sends written acceptance. Send the invoice separately.',
            file, reviewUrl_(sh, row._row))
        } else {
          mail_(r.Email, 'Your agreement copy • ' + ref,
            pre + 'We received your signed request. Your reference is ' + ref + '.\n\n' + summary +
            '\n\nThe attachment includes your submitted details, typed signature, payment schedule and applicable terms (v' + r['Terms version'] +
            '). Please keep this copy. Reply if anything needs correcting.\n\nWe will check your request against the quote and confirm our decision by email. Please wait for written acceptance and an invoice before paying.', file)
        }
        row[k] = 'Sent'
      } catch (_) {
        row[k] = attempts >= 2 ? 'Needs retry' : 'Retry ' + (attempts + 1)
      }
      put_(sh, row, k, row[k])
      SpreadsheetApp.flush()
    })
    return row['Client copy'] === 'Sent'
  })
}
function retryCopies_() {
  var sh = sheet_()
  if (sh.getLastRow() < 2) return
  var count = sh.getLastRow() - 1
  var refs = sh.getRange(2, 1, count, 1).getValues()
  var pending = sh.getRange(2, COL_['Studio email'], count, 2).getValues()
  var handled = 0
  for (var i = 0; i < count && handled < 8; i++) {
    if (!pending[i].some(function(v) {return /^(Queued|Retry [12])$/.test(v)})) continue
    try { deliverCopies_(refs[i][0]) } catch (_) { console.error('Check copy delivery at row ' + (i + 2)) }
    handled++
  }
}
function decision_(row, action, note, today) {
  var r = original_(row), pending = row.Status === 'Pending review', accepted = row.Status === 'Awaiting advance'
  var extra = note ? '\n\nStudio note\n' + note : ''
  if (pending && action === 'Confirm order') {
    var due = addWorkingDays_(today, ADVANCE_WINDOW_DAYS_)
    return {status: 'Awaiting advance', date: today, due: due, title: 'Order confirmed',
      text: 'Heimer Studios accepts your order ' + r.Ref + ' on ' + today + ' (IST). Please keep your original submission with this confirmation.' +
        '\n\nAdvance before applicable GST — ' + inr_(r['Advance amount (INR)']) + '\nDue by ' + due +
        ' (3 Working Days). We will send an invoice with payment instructions separately. Use only the account on that invoice. Work starts once the advance clears, materials are ready and the booked date arrives.' + extra}
  }
  if (pending && action === 'Request changes') {
    if (!note) throw Error('Add the requested changes to Client note first.')
    return {status:'Changes requested', title:'Changes requested', text:'Please review the notes below. Your order has not been accepted. Reply to discuss, then submit a corrected order for review.' + extra}
  }
  if (pending && action === 'Decline order') return {status:'Declined',title:'Order update',text:'We cannot accept this order as submitted. No payment is due.' + extra}
  if (accepted && action === 'Confirm advance') return {status:'Advance received', received:today, title:'Advance received',text:'We have received your advance. We will confirm kick-off once the booked date and materials are in place.' + extra}
  if (accepted && action === 'Mark lapsed' && row['Advance due by'] && today > row['Advance due by'])
    return {status:'Lapsed',title:'Order lapsed',text:'The advance window ended without payment and the slot was released. No charge applies. Contact us if you would like to rebook.' + extra}
  throw Error('Action unavailable for this status or payment date.')
}
function reviewEdit_(e) {
  var rg = e && e.range
  if (!rg || rg.getColumn() !== COL_['Review action'] || rg.getRow() < 2 || rg.getNumRows() !== 1 || rg.getNumColumns() !== 1 ||
      ACTIONS_.indexOf(e.value) === -1 || e.source.getId() !== PropertiesService.getScriptProperties().getProperty('SHEET_ID') ||
      rg.getSheet().getName() !== SHEET_NAME_) return
  var actor = (e.user && e.user.getEmail()) || Session.getActiveUser().getEmail()
  if (!actor || actor.toLowerCase() !== studioEmail_()) return
  var sh = rg.getSheet(), retry
  locked_(function() {
    if (rg.getValue() !== e.value || sh.getRange(1, 1, 1, HEADERS_.length).getValues()[0].join('|') !== HEADERS_.join('|')) return
    var row = rowRecord_(sh, rg.getRow())
    var log = function(message) {
      put_(sh, row, 'Action log', (String(row['Action log'] || '') + '\n' + Utilities.formatDate(new Date(), TZ_, 'yyyy-MM-dd HH:mm:ss') + ' IST · ' + message).trim().slice(-12000))
      rg.setNote(message)
    }
    try {
      if (e.value === 'Retry failed email') { retry = row.Ref; return }
      var note = String(row['Client note'] || '').trim()
      if (note.length > 600) throw Error('Client note must be 600 characters or less.')
      var r = original_(row)
      if (r.Ref.indexOf('TEST-') === 0) { log('Studio test passed. No client decision or payment.'); return }
      if (Object.keys(r).some(function(k) {
        var displayed = String(row[k])
        return displayed !== String(r[k]) && displayed !== String(cell_(r[k]))
      })) throw Error('Order details changed. Check the original copy.')
      var result = decision_(row, e.value, note, todayIST_())
      try { mail_(r.Email, result.title + ' • ' + r.Ref, result.text) }
      catch (_) {
        put_(sh, row, 'Decision email', 'Failed')
        log('Email failed. Status unchanged. Choose the same decision again after checking delivery.')
        return
      }
      put_(sh, row, 'Status', result.status)
      if (result.date) put_(sh, row, 'Accepted on', result.date)
      if (result.due) put_(sh, row, 'Advance due by', result.due)
      if (result.received) put_(sh, row, 'Advance received on', result.received)
      put_(sh, row, 'Decision email', 'Sent')
      log(e.value + ' · sent' + (note ? ' · ' + note : ''))
      sh.getRange(row._row, COL_.Status).setBackground(result.status === 'Awaiting advance' || result.received ? '#dff4e6' : '#e9edf2')
      sh.getRange(row._row, COL_['Client note']).clearContent()
    } catch (err) { log('No action. ' + err.message) }
    finally { rg.clearContent(); SpreadsheetApp.flush() }
  })
  if (retry) deliverCopies_(retry, true)
}
function dailyCheck_() {
  var sh = sheet_(), today = todayIST_()
  if (sh.getLastRow() < 2) return
  var states = sh.getRange(2, COL_.Status, sh.getLastRow()-1, 1).getValues()
  states.forEach(function(s, i) {
    if (s[0] !== 'Awaiting advance') return
    var row = rowRecord_(sh, i+2)
    if (row['Advance due by'] && row['Advance due by'] < today && !row['Lapse alert sent']) {
      mail_(studioEmail_(), 'Check the advance • ' + row.Ref, 'Review whether the payment arrived before taking any action. No status was changed.', null, reviewUrl_(sh, i+2))
      put_(sh, row, 'Lapse alert sent', today)
    }
  })
}
function put_(sh, row, name, value) { sh.getRange(row._row, COL_[name]).setValue(cell_(value)) }
function find_(sh, name, value) {
  var count = sh.getLastRow()-1
  if (count < 1) return null
  var cell = sh.getRange(2, COL_[name], count, 1).createTextFinder(value).useRegularExpression(false).matchEntireCell(true).matchCase(true).findNext()
  return cell ? rowRecord_(sh, cell.getRow()) : null
}
/* ------------------------------------------------------------------ validation */

function clean_(d) {
  var limits = {legalName:120,address:400,gst:15,contactName:80,contactPhone:24,signatoryName:80,signatoryDesignation:80,
    quoteRef:60,startDate:10,deliveryDate:10,brief:300,specialRequests:800,projectName:120,deliverables:800,
    brandName:120,monthlyScope:800,extraRate:160,turnaround:200,responseTime:80}
  if (Object.keys(limits).some(function(k) { return d[k] != null && (typeof d[k] !== 'string' || d[k].trim().length > limits[k]) }))
    return { error: 'A field exceeds the allowed length. Check the brief link and order details.' }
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
  var date = {test: function(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(s) && isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s
  }}
  if (!v.engagement) return bad('Choose short-term or long-term.')
  if (v.legalName.length < 2 || v.address.length < 10) return bad('Please complete the client name and address.')
  if (!emailValid_(v.contactEmail) || v.contactEmail !== String(d.contactEmail).trim().toLowerCase()) return bad('Enter a valid email address.')
  if (v.contactPhone.replace(/\D/g,'').length < 8 || !/^[+()\-\s\d]{8,24}$/.test(v.contactPhone)) return bad('Enter a valid phone number.')
  if (v.contactName.length < 2 || v.signatoryName.length < 2) return bad('Please enter the contact and signature names.')
  if (v.clientKind === 'Business' && v.signatoryDesignation.length < 2) return bad('Please enter your designation.')
  if (v.gst && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.gst)) return bad('Check the GST number.')
  if (!v.services.length || v.services.length !== d.services.length || v.services.length > SERVICES_.length) return bad('Choose at least one service.')
  if (v.termsVersion !== CLIENT_TERMS_VERSION_) return bad('Please reload and review the latest terms.')
  if (!Number.isInteger(v.revisionRounds) || v.revisionRounds < 2 || v.revisionRounds > 5) return bad('Revision rounds must be between 2 and 5.')
  v.extraRate = s(d.extraRate, 160)
  v.turnaround = v.engagement === 'long' ? s(d.turnaround, 200) : ''
  v.responseTime = v.engagement === 'long' ? s(d.responseTime, 80) || '1 Working Day' : ''
  if (v.clientKind === 'Individual') v.signatoryDesignation = ''
  if (typeof d.fee !== 'number' || !Number.isInteger(v.fee) || v.fee < 400 || v.fee > 10000000) return bad('Enter the fee from our quote.')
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
function studioEmail_() {
  var email = PropertiesService.getScriptProperties().getProperty('OWNER')
  if (email !== 'contact.heimer.studios@gmail.com') throw Error('Run setup as the studio first.')
  return email
}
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

function rowRecord_(sh, r) {
  var vals = sh.getRange(r, 1, 1, HEADERS_.length).getValues()[0]
  var rec = { _row: r }
  HEADERS_.forEach(function (h, i) { rec[h] = vals[i] instanceof Date ? Utilities.formatDate(vals[i], TZ_, 'yyyy-MM-dd') : vals[i] })
  return rec
}
// Editor-only. Recheck delivery on the latest studio test without duplicating a signed order.
function recheckTest() {
  var sh = sheet_()
  if (sh.getLastRow() < 2) throw Error('First run testSubmit.')
  var row = rowRecord_(sh, sh.getLastRow())
  var record = original_(row)
  if (row.Status !== 'Test only' || !/^TEST-/.test(row.Ref) || record.Email !== studioEmail_() || record['Email verified'] !== 'Studio test only') throw Error('The last row must be a studio test.')
  put_(sh, row, 'Studio email', 'Queued')
  put_(sh, row, 'Client copy', 'Queued')
  SpreadsheetApp.flush()
  deliverCopies_(row.Ref)
  var result = find_(sh, 'Ref', row.Ref)
  Logger.log(row.Ref + ' / studio ' + result['Studio email'] + ' / client ' + result['Client copy'])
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
    brandName: '', monthlyScope: '', minTermMonths: 0, termsVersion: CLIENT_TERMS_VERSION_, userAgent: 'Apps Script editor', website: '', challenge: Utilities.getUuid(), code: '000000',
    termsAccepted: true, authorityConfirmed: true,
  }, true)
  if (!r.ok) throw Error(r.error)
  var check = find_(sheet_(), 'Ref', r.data.ref)
  Logger.log(r.data.ref + ' / studio ' + check['Studio email'] + ' / client ' + check['Client copy'])
  Logger.log(reviewUrl_(sheet_(), check._row))
}

// Versioned snapshots for email attachments. Update with node backend/update-client-terms.mjs
var TERMS_SNAPSHOTS_ = {
  "1.1": {
    "common": "Master Terms\n\nApply to every job · Version 1.1\n\nThese Master Terms apply together with the Short-term Terms for a single project or the Long-term Terms for a monthly retainer. The written Order includes the accepted quote, its package description and any signed schedules identified by date and reference. For this job only, agreed written changes prevail over the Order, then the engagement-specific terms, then these Master Terms. Any departure from an included package benefit must be expressly agreed. Existing accepted Orders keep their terms unless both parties agree to an amendment.\n\nHeimer Studios (the “Studio”) acts through its founders Ayush Kashyap and Tanmay (together, the “Signatory”) until registration. The “Client” is the person or business in the Order. Record the contracting parties’ full legal names, addresses, authorised signatories and notice emails on the Order.\n\n1. Definitions\n\n1.1 “Services” means the creative, web development or maintenance work described in an Order, including video editing, 3D animation, VFX, motion graphics, brand identity and graphic design.\n\n1.2 “Deliverables” means the final output the Order says the Studio will hand over (for example a rendered video, a logo pack or a set of designs).\n\n1.3 “Client Materials” means all footage, files, logos, scripts, music, fonts, data and information the Client or its representatives give the Studio.\n\n1.4 “Studio Materials” means the Studio’s pre-existing and background material: tools, software, Blender addons, rigs, templates, presets, plugins, scripts, techniques and know-how, and anything the Studio creates outside an Order.\n\n1.5 “Fees” means the amounts payable under an Order. All Fees are in Indian Rupees (INR) and exclude GST and other taxes unless the Order says otherwise.\n\n1.6 “Working Day” means Monday to Saturday in India (IST), excluding applicable public holidays listed in the calendar shared with the Order. Other days are calendar days. Count periods from the following day.\n\n1.7 “Revision” means a change within the approved scope and approved direction. A change of concept, script, style or scope is a Change Request under Clause 7, not a Revision.\n\n2. Services and Orders\n\n2.1 A Client proposes an Order in writing. The Studio accepts the agreed version in writing. A website payment preview is only an estimate. Kick-off and delivery time start on the latest of written acceptance, receipt of the required advance, receipt of the agreed usable materials and access, and the booked start date. The Studio confirms kick-off and any revised dates in writing.\n\n2.2 The Studio will perform the Services with reasonable skill and care, in a professional manner, to the standard of a competent professional studio.\n\n2.3 The Studio decides how the Services are carried out, including which team members or freelancers work on them, provided the result meets the Order.\n\n2.4 Only the accepted scope is committed. A retainer reserves the agreed monthly capacity for its stated term.\n\n2.5 Package rates. The Studio quotes short-form and long-form video per finished minute. The Order records duration, versions and rounding. A 3D quote states scene complexity, models, render quality and animation length. Premium 3D needs a custom quote. Graphic Design Basic and Advanced are per design and Premium is per project. Website packages are per project. The Order states each item’s quantity, unit rate, allocated Fee, file formats, deadlines, references and included support. Later price changes do not change accepted Orders.\n\n2.6 Graphic Design Basic includes two rounds and delivery within 24–48 hours from kick-off, subject to Clause 4. Advanced includes the editable source files and Premium includes all project-specific source files and commercial rights in the original work. No second source-file charge applies. Third-party licences and background tools remain subject to Clause 9.\n\n2.7 Websites. Specify pages, integrations, supported browsers and devices, staging tests, launch approval, code and repository handover, hosting, domain ownership, credentials, backup owner and maintenance dates. The Studio will transfer agreed access securely and remove unneeded access at handover. List open-source and third-party conditions and renewal costs. Hosting, domains, themes and plugins follow Clause 5.7.\n\n2.8 Web Basic includes delivery in 5–7 Working Days from kick-off. Advanced includes three months of support from launch at no extra charge for setup questions and fixes within scope. Premium includes priority support and maintenance for the period and service levels stated in the Order. State support channels, response times, scope and end date before acceptance. New features and optional maintenance require a separate quote. No charge applies twice for included support.\n\n3. Client Responsibilities\n\n3.1 The Client will give a clear written brief, and all Client Materials in usable formats, before the start date in the Order. The Client will name one person who can give approvals on its behalf (the “Approver”). The Studio may rely on the Approver’s instructions.\n\n3.2 The Client will give feedback and approvals within the times in Clause 4. Timelines in the Order assume the Client meets them.\n\n3.3 The Client confirms that it owns, or has the right to use, all Client Materials, and that using them for the Services will not infringe anyone’s rights or break any law. This includes music, stock, fonts, logos, photographs and the likeness of any person in the materials.\n\n3.4 The Client is responsible for how it uses the Deliverables, including legal and advertising compliance in the places where it publishes them.\n\n4. Timelines, Feedback, Revisions and Approval\n\n4.1 Dates in an Order are targets based on the Client giving materials and feedback on time. If the Client is late, the dates move by the same number of days, and the Studio may reschedule the work to its next available slot.\n\n4.2 Each Deliverable includes two (2) rounds unless the Order expressly gives a different number or a shared allowance. One round means one consolidated set of feedback from the Approver.\n\n4.3 The Approver has 5 Working Days from receipt to respond to each identified version. The Studio may then send a written reminder naming that version and the effect of silence. After another 3 Working Days from receipt of the reminder without feedback, only that version and stage are approved. Draft approval never counts as final approval. Final approval requires an expressly labelled final preview of all agreed outputs and either written acceptance or this same reminder process.\n\n4.4 If the Order gives no rate, an additional in-scope round costs 15% of the affected Deliverable’s allocated Fee. For a bundle without allocated prices, agree a rupee amount first. Changes of scope follow Clause 7. Correcting a failure to meet the Order under Clause 16 is free and uses no revision round.\n\n4.5 If the Client requests a pause, or required Client input remains missing for 30 days without deemed approval under Clause 4.3, the Studio may treat the project as paused. Restarting needs a new slot, and the Studio may charge a restart fee of up to 10% of the unpaid Fees to cover rescheduling.\n\n4.6 Rush work. If the Client asks to shorten the timeline, the Studio may accept at a rush charge of 25% of the affected Fees, to be agreed in writing first.\n\n5. Fees and Payment\n\n5.1 The payment schedule for short-term projects is in the Short-term Terms. The monthly Fee timing for retainers is in Clause 6.2 of the Long-term Terms.\n\n5.2 The Studio invoices each instalment. Pay by bank transfer or UPI to the account on the invoice within 7 calendar days of the invoice date, except where Clause 6.2 sets a monthly due date. The initial advance is due within 3 Working Days of the Studio accepting the Order (the “Advance Window”). If it is unpaid then, the Studio may release the slot and the Order lapses without liability unless extended in writing. Kick-off follows Clause 2.1.\n\n5.3 The Studio may share watermarked, staging or low-resolution previews for review. It releases clean final files and agreed source files after full payment for that project or retainer month, subject to Clause 9. Future months do not delay a paid month. For early closure use Clauses 8 and 9.2.\n\n5.4 Late payment. If a payment is more than 7 days overdue, the Studio may pause all work and the Client’s timelines move accordingly. Overdue amounts carry a late fee of 1.5% per month (counted per day), from the due date until paid. The Parties agree this is a reasonable estimate of the Studio’s loss from late payment and not a penalty.\n\n5.5 GST is extra where legally applicable unless expressly included in the Order. The Client may withhold only TDS required by law, must deposit it on time and supply the certificate by the legal deadline. Count lawful withholding supported by a written deduction statement towards payment for release and rights while the certificate is pending. Reconcile against the certificate or tax credit and correct any shortfall without double recovery. The cash portion must clear.\n\n5.6 No set-off. The Client will not withhold or reduce any payment because of a claim it has against the Studio, unless the Studio has agreed in writing. Genuine quality complaints are handled under Clause 16.\n\n5.7 Expenses. Costs that the Studio buys specially for the Client (stock footage, licensed music, paid fonts, paid plugins, render farm time, travel) are not part of the Fees unless the Order says so. The Studio will get the Client’s approval before spending, and the Client will reimburse them at cost.\n\n5.8 Advances. Advances are credited against the Fees. Except as stated in Clauses 8 and 19 or required by law, advances are non-refundable because the Studio reserves its team and pays freelancers from them.\n\n6. Long-Term Engagements (Retainers)\n\nClause 6 is in the Long-term Terms. It applies only if you choose a long-term retainer.\n\n7. Change Requests\n\n7.1 Any change to the scope, Deliverables, timeline or Fee needs a Change Request. The Studio will reply with the effect on cost and time within 2 Working Days.\n\n7.2 A Change Request applies only once the Client has approved it in writing (email or message is enough). Work done on a Change Request without written approval is not owed, but the Studio may choose to do small changes without charge as a goodwill gesture, and doing so does not create any right.\n\n8. Cancellation and Termination\n\n8.1 Cancelling a short-term project is covered in the Short-term Terms. 8.2 Ending a retainer is covered in the Long-term Terms.\n\n8.3 Termination for cause. Either side may end this Agreement or an Order immediately by written notice if the other side (a) commits a material breach and does not fix it within 10 days of written notice, (b) becomes insolvent or stops carrying on business, or (c) commits fraud or serious misconduct. The Studio may also end an Order immediately if the Client is abusive or threatening towards the Studio’s team, or asks the Studio to do something illegal.\n\n8.4 At termination calculate earned Fees once using the applicable schedule, credit payments and pay approved costs. Clause 19.2 controls force majeure. Clause 8.3 applies to breach instead of voluntary cancellation charges. If the Studio stops without Client fault, charge only for conforming work handed over and approved non-recoverable costs, and refund any excess within 14 days. Identify the paid versions and hand them over under Clause 9. Return or delete confidential materials under Clause 20. Ending one Order does not end unrelated Orders. Clauses 5, 8–12, 14–18, 20, 22 and 23 continue as needed for accrued rights, claims and the periods stated in them.\n\n8.5 Pausing. The Studio may pause the Services under Clauses 4.5 and 5.4 without this counting as a breach by the Studio.\n\n9. Intellectual Property in the Deliverables\n\n9.1 On full payment for the project or relevant retainer month, the Studio assigns to the Client the copyright it holds in the identified final Deliverables for that period, worldwide for the full copyright term, in all covered media including print, web, social media, broadcast and advertising. The Fee includes consideration for these rights, subject to mandatory author rights. The parties agree that non-use for a year does not cause lapse under section 19(4). Clause 15.1 covers later rights. Before payment, the Client may only review the work privately. Clauses 9.3–9.8 govern exclusions.\n\n9.2 Partial work. If an Order ends early, the Client receives the assignment only for the work it has paid for under Clause 8, and only the version the Studio hands over.\n\n9.3 Native files, layers, code and repositories are included where the package or Order provides them. Otherwise the Studio keeps working files and may quote separately. The handover list identifies versions, any access needed to reopen the project, dependencies and permitted substitutes. Paying for a file does not transfer ownership of third-party material or the Studio’s background tools.\n\n9.4 Client Materials. The Client keeps all rights in Client Materials. The Client gives the Studio a non-exclusive, royalty-free licence to use Client Materials only to provide the Services and, if Clause 11 allows, to show the finished work.\n\n9.5 Studio Materials. The Studio keeps all rights in Studio Materials, including any part of them that is embedded in the Deliverables. The Studio gives the Client a perpetual, worldwide, non-exclusive, royalty-free licence to use that embedded material as part of the Deliverables, but not on its own, and not to resell or sublicense it separately.\n\n9.6 Studio software and tools. The Studio’s software, Blender addons and creative tools are not part of the Services. Nothing in this Agreement gives the Client any right in them, in their source code or in any output that is only a tool or template.\n\n9.7 The Studio will list third-party and pre-existing materials before delivery, including licence scope, attribution, expiry, channel limits, renewal costs and any Client purchase needed. Obtain approval before incurring costs. Supply only redistributable files. For restricted fonts, music, models or plugins, agree licensed access or a rendered, outlined or other usable substitute. Project licences cover only that project unless explicitly broader.\n\n9.8 Moral rights and credit. To the extent the law allows, the Client may edit and adapt the Deliverables. The Studio’s credit rights are in Clause 11.\n\n10. Originality, AI and Licensed Assets\n\n10.1 The Studio will create the Deliverables using its team’s skill and properly licensed tools and assets, and will not knowingly use pirated or unlicensed material.\n\n10.2 Generative AI. The Studio may use AI-assisted tools for ideas, previews, cleanup and some production steps unless the Client forbids it in the Order. If the Client forbids it, the Studio will not use generative AI to create any part of the Deliverable. The Client understands that purely AI-generated material may have limited or no copyright protection, and the Studio makes no promise about that.\n\n10.3 AI permission does not authorise uploading Client files. For any confidential material, including footage and voices, the Studio and its team may use a storage, transcription or AI service only if the Client approved that use or the Studio disclosed the tool and its use to the Client and it does not train on user data. Record permitted tools, restrictions and deletion instructions in the brief. A stricter Client restriction always controls.\n\n11. Credit and Portfolio Use\n\n11.1 After the Client has publicly released the finished work, the Studio may show it and factual project credits in its portfolio and showreels, subject to the Order, Clause 11.2 and third-party permissions. Individual freelancers need separate written Client and Studio permission for the version, channels and credit. The Studio will require removal of a freelancer post within 48 hours if permission is withdrawn.\n\n11.2 The Studio will not show unreleased work or confidential information. If the Client needs the work kept off the Studio’s portfolio, it must say so in the Order before the start date. The Studio may charge a confidentiality premium of up to 20% of the Fee for such work, which the Studio will agree with the Client in writing.\n\n11.3 The Client will try to credit the Studio (for example “Created by Heimer Studios”) in the description or credits of published Deliverables where this is normal, but a missing credit is not a breach.\n\n12. Confidentiality\n\n12.1 “Confidential Information” means non-public information that one side (the “Discloser”) gives the other (the “Recipient”) for the Services, including unreleased products, campaigns, Client Materials, pricing, the terms of this Agreement and, for the Studio, its tools and methods.\n\n12.2 The Recipient will keep Confidential Information secret, use it only for the Services or this Agreement, protect it with reasonable care, and share it only with people who need it and are bound by confidentiality, including the Studio’s team members and freelancers.\n\n12.3 This does not cover information that is public through no fault of the Recipient, was already known to the Recipient, was independently developed, or must be disclosed by law (in which case the Recipient will, where allowed, tell the Discloser first).\n\n12.4 This Clause continues for three years after the Agreement ends, and for as long as the information stays a trade secret.\n\n13. Freelancers and Subcontracting\n\n13.1 The Studio works with a network of freelance artists and editors. The Client agrees that the Studio may use them to provide the Services.\n\n13.2 The Studio remains responsible to the Client for the Services. Every freelancer is bound by written confidentiality and IP terms with the Studio that are no less protective than this Agreement.\n\n13.3 The Client will not contact the Studio’s freelancers directly about the Services, price or payment, except through the Studio, unless the Studio has asked it to.\n\n14. Studio Team and Freelancers: Non-Solicitation\n\n14.1 During an active Order the Client will not deliberately bypass the Studio to divert that work to its team. During the engagement and for 12 months after the last affected Order ends, the Client will not misuse confidential contacts, pricing or project information to target contributors on that Order for diversion. The confidentiality obligations in Clause 12 continue independently.\n\n14.2 For a proven breach of this Clause the Studio may seek reasonable compensation for direct loss, supported by records, up to ₹50,000 per affected person and subject to applicable law. There is no automatic placement charge or double recovery.\n\n14.3 General recruitment, independently established relationships, unsolicited approaches and lawful work outside this restriction remain open. No restriction applies to the extent it would unlawfully restrain a profession, trade or business.\n\n15. Warranties and Disclaimers\n\n15.1 The Studio warrants its authority to contract and assign its rights and, to its knowledge, the originality or proper licensing of its own contributions. The Studio will pay contributors on time under their terms. Before commercial release it will obtain their rights or a written interim licence covering the paid Client’s use, adaptation and publication, including through platforms and production partners. Later-acquired rights in paid Deliverables pass to the Client on acquisition. For unpaid Deliverables Clause 9.1 still applies. The Studio will sign further required transfer records.\n\n15.2 The Client warrants that it has the right to enter into this Agreement and that Clause 3.3 is true.\n\n15.3 The Studio does not promise any commercial result from the Deliverables, such as views, followers, sales, leads or awards, because these depend on factors beyond the Studio’s control.\n\n15.4 Except as stated in this Agreement, the Studio gives no other warranty, to the extent the law allows.\n\n16. Quality Complaints\n\n16.1 If the Client believes a Deliverable does not match the Order, the Client will tell the Studio in writing within 15 days of delivery, explaining how it differs from the Order and the approved drafts.\n\n16.2 The Studio will correct a verified mismatch with the Order free of charge, confirm a repair date within 2 Working Days of receiving the details and complete the fix within a reasonable time. New creative instructions follow Clauses 4 and 7. Longer package support and mandatory remedies remain available.\n\n16.3 Deliverables the Client approved, or is treated as having approved under Clause 4.3, are treated as matching the Order, except for hidden technical defects that the Client reports within the 15 days.\n\n17. Indemnity\n\n17.1 The Client will defend and compensate the Studio for any loss, claim or cost (including reasonable legal fees) arising from (a) Client Materials, including a claim that they infringe someone’s rights, (b) the Client’s use of the Deliverables in breach of this Agreement or the law, or (c) any instructions the Client gave that required the Studio to use third-party material.\n\n17.2 The Studio will defend and compensate the Client for any loss, claim or cost (including reasonable legal fees) arising from a claim that the original work the Studio created for the Deliverables, apart from Client Materials, third-party materials the Client asked for, and changes the Client made, infringes someone’s copyright. This is subject to Clause 18.\n\n17.3 The party claiming must give prompt written notice, let the other side lead the defence, and give reasonable help at the other side’s cost.\n\n18. Limitation of Liability\n\n18.1 Neither side is liable for indirect or consequential loss, or for loss of profit, revenue, goodwill or business opportunity.\n\n18.2 The Studio’s total liability to the Client under or relating to an Order is limited to the Fees the Client has paid for that Order (for a Retainer Order, the Fees paid in the 3 months before the claim arose).\n\n18.3 These limits do not apply to fraud, wilful misconduct, the Client’s duty to pay Fees, a breach of Clause 12 (Confidentiality) or Clause 14, or anything else that cannot be limited by law.\n\n19. Force Majeure\n\n19.1 Neither side is in breach for a delay or failure caused by events beyond its reasonable control, such as natural disaster, fire, epidemic, war, government action, power or internet failure, or failure of a major cloud service. The side affected will tell the other promptly and try to limit the delay.\n\n19.2 If the event lasts more than 45 days, either side may end the affected Order. The Client pays for work done up to that date, and the Studio refunds any advance that is more than that amount.\n\n19.3 This Clause does not excuse a late payment of money already due.\n\n20. Data Protection\n\n20.1 Each side will handle personal data it receives from the other in line with the Digital Personal Data Protection Act, 2023, and will use it only for the purpose of this Agreement.\n\n20.2 The Client confirms a lawful basis for providing personal data, including faces and voices. The Studio uses it only as instructed, limits access to the project team and revokes access when no longer needed. On discovering suspected exposure it will contain it, notify the affected Client without undue delay and cooperate on evidence and required notifications. Earlier mandatory deadlines apply.\n\n20.3 At handover the Client downloads and backs up delivered files. The Order records archive and restoration arrangements. By default the Studio keeps a working copy for the 15-day correction window, then deletes Client files within 7 days unless continued support or agreed retention requires them. Honour earlier return or deletion requests within 7 days. Isolate required legal records and expire inaccessible backups on the stated backup cycle. Confirm deletion on request. If restoration is possible, quote any fee before work. Covered fixes remain free.\n\n21. Interim Status and Transfer to the Registered Entity\n\n21.1 The Studio is not yet a registered legal entity. Until it is registered, the Signatory signs as founders on behalf of the Studio.\n\n21.2 On registration, the Studio will notify the Client within 7 days and provide the new legal name, address and applicable tax details. Record the transition, effective date, billing instructions, rights and liabilities in writing with the required parties and consents. The original parties remain responsible until a valid transfer takes effect.\n\n21.3 After registration the Studio may ask the Client to sign a short confirmation or the registered entity’s updated terms. Existing Orders continue on their current terms unless both sides agree otherwise.\n\n21.4 Accrued Fees and protections remain unchanged. Pay the new entity only after the effective transfer and verified billing notice.\n\n22. Governing Law and Disputes\n\n22.1 This Agreement is governed by the laws of India, including the Indian Contract Act, 1872, the Copyright Act, 1957 and the Information Technology Act, 2000.\n\n22.2 The Parties will first try to resolve any dispute in good faith through discussion between the founders and the Client’s senior person for 15 days after written notice of the dispute.\n\n22.3 If the dispute is not resolved, the courts at Shamli, Uttar Pradesh, India have exclusive jurisdiction. Either side may go to court at any time for urgent relief to protect confidential information or intellectual property.\n\n22.4 The Studio may recover unpaid undisputed Fees, late fees and reasonable costs of recovery from the Client.\n\n23. Notices and Electronic Signing\n\n23.1 Notices under this Agreement may be given by email or by a message in the channel the Parties normally use for the project. Emails to the Studio go to contact.heimer.studios@gmail.com. Emails to the Client go to the address in this Agreement or its latest Order. A notice sent by email is treated as received on the next Working Day.\n\n23.2 The parties keep the accepted Order, incorporated quote, dated terms, changes and approval records. They may sign on paper or by a legally effective electronic method. The authorised rights holder or its authorised agent signs the assignment identifying the works, rights, consideration, territory and duration. The Studio will arrange applicable stamping. A typed name or payment preview alone does not replace any required signature. Where enabled, an online submission records the proposed Order, name, email, time, terms version and browser details. The Studio still accepts in writing.\n\n24. General\n\n24.1 The accepted Order, incorporated documents, terms and agreed changes under the priority stated above replace earlier discussions. Both sides must agree changes in writing.\n\n24.2 Assignment. The Client may not assign this Agreement without the Studio’s written consent. The Studio may transfer it under Clause 21 or to a successor on written notice with any consents required by law.\n\n24.3 Relationship. The Studio is an independent contractor. Nothing here creates employment, partnership or agency.\n\n24.4 Severability. If any part is invalid, the rest remains in force.\n\n24.5 No waiver. A delay in using a right is not a waiver of it.\n\n24.6 Counterparts. This Agreement may be signed in counterparts, including electronically.\n\n24.7 Independent advice. The Client confirms it has read and understood this Agreement and has had the chance to take independent legal advice.",
    "short": "Short-term Project Terms\n\nFor a one-time project · Version 1.1\n\nFor one-time work, attach the agreed quote and scope to the Project Order. The Studio accepts it in writing. A fee preview does not place an order.\n\n5.1 Payment schedule for short-term projects\n\nUnless the Project Order expressly states otherwise, these instalments apply to the total Fee excluding GST. Pay the advance within 3 Working Days of acceptance. Kick-off follows Clause 2.1.\n\nProject Fee  |  Payment schedule\nBelow ₹10,000  |  50% advance before work starts; 50% before final files are released\n₹10,000 to ₹49,999  |  40% advance before work starts; 60% before final files are released\n₹50,000 and above  |  30% advance before work starts; 40% when the first draft is shared; 30% before final files are released\n\nFinal files follow Clause 5.3. Clause 5.2 sets invoice deadlines. Round instalments to the nearest rupee and place any rounding difference in the last instalment.\n\n8.1 Cancellation of a project by the Client\n\nIf the Client cancels a Project Order, the Client pays for the work done, as follows (percentages are of the total project Fee):\n\nStage when cancelled  |  Client pays\nBefore kick-off  |  10% of the advance actually received for booking and administration, with the rest refunded\nFrom kick-off until the first draft is shared  |  30%\nFirst draft shared, before final approval or delivery  |  70%\nFinal approval under Clause 4.3 or final delivery  |  100%\n\nApply only the highest stage reached on voluntary Client cancellation. Draft approval alone stays at 70%. Credit all payments once. The Studio refunds excess within 14 days of cancellation. The Client must stop using and return or delete unpaid versions promptly. Any shortfall is payable within 7 days of invoice. Add only approved, committed and non-recoverable external costs under Clause 5.7. An unpaid lapsed Order under Clause 5.2 incurs no charge.\n\nWhat your Project Order contains\n\n• Project name, services and deliverables with formats\n• Brief and references\n• Start date and delivery date\n• Included Revision rounds (two, unless stated) and the rate for extra rounds\n• Project Fee excluding GST, and the payment schedule above\n• Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio\n• The Client’s Approver and any special terms",
    "long": "Long-term Retainer Terms\n\nFor ongoing monthly work · Version 1.1\n\nAttach the approved monthly scope, service levels and quote to the Retainer Order. The Studio accepts it in writing. A fee preview does not reserve a slot.\n\n6. Long-Term Engagements (Retainers)\n\n6.1 For ongoing work, the Parties agree a Retainer Order. The Retainer Order states the monthly scope (for example, a number of videos, designs or animation seconds), the monthly Fee, the minimum term and the contact people.\n\n6.2 The first month is payable in full within the Advance Window under Clause 5.2. Kick-off follows Clause 2.1. Later months are invoiced by the 1st and payable in advance by the 5th, overriding the general seven-day invoice term. If unpaid by the 5th, the Studio may pause that month. Clause 5.4 governs late charges. State any partial first month and its Fee in the Order.\n\n6.3 Minimum term. The Retainer Order has a minimum term (default 3 months). After that it renews month to month until either side ends it under Clause 8.2.\n\n6.4 Monthly scope. The monthly Fee covers the scope in the Retainer Order. Unused scope does not carry forward unless the Order says so, except that the Studio will carry forward up to one month’s unused scope if the Studio caused the delay. Work above the monthly scope is a Change Request and is charged separately at the rates in the Order.\n\n6.5 Planning. The Client will send its monthly requests by the 25th of the previous month. The Studio will plan its team around them. Requests made later are accepted on a best-efforts basis and may take longer.\n\n6.6 Set turnaround by deliverable and the response time (default one Working Day). Time runs from receipt of complete materials and cleared advance for the relevant period, subject to Clauses 2.1 and 4. The stated revision allowance applies per deliverable unless the Order expressly pools it.\n\n6.7 Priority. Retainer Clients receive priority scheduling over one-off projects of similar size, but the Studio is not required to keep any person exclusively available to the Client.\n\n6.8 After six months the Studio may propose a Fee change at least 30 days in advance. If the Client declines by written notice before the change takes effect, it may end on that date without further minimum-term or notice charges. Agreed work to that date remains payable.\n\n6.9 Non-exclusivity. Neither side is exclusive. The Studio may work for other Clients, but will not knowingly work on a project directly competing with the Client’s live campaign for the same product during a Retainer Order without telling the Client first. The Studio never uses one Client’s confidential material for another.\n\n6.10 Brand assets. In a Retainer Order, the Client may give the Studio brand guidelines, logos and style references. The Studio will keep them confidential and use them only for the Client’s work.\n\n6.11 Clauses 5.2–5.8 apply subject to Clause 6.2. For payment, release and rights each calendar month stands alone. Record any carried work against its original paid month without double billing.\n\n8.2 Ending a retainer\n\nAfter the minimum term either side may end with 30 days’ written notice. Except for Clauses 6.8, 8.3 and 19.2, early voluntary Client exit requires the unpaid minimum-term Fees. Credit all prior payments. Do not bill covered work or reserved months twice. Pro-rate a partial final month outside the minimum term by calendar days unless agreed otherwise. Record what will be finished, agree the value of any separately approved work in progress by completed stage, and refund any net overpayment within 14 days.\n\nWhat your Retainer Order contains\n\n• Brand or business name and start date\n• Minimum term (3 months by default)\n• Monthly scope, and the rates for work above scope\n• Monthly Fee excluding GST, invoiced on the 1st and due by the 5th\n• Included Revision rounds, turnaround times and response time\n• Whether native project files are included, whether generative AI is allowed, and whether the Studio may show the work in its portfolio\n• The Client’s Approver and any special terms"
  }
}
