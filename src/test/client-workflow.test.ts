import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { createHmac, randomUUID } from "node:crypto"
import { expect, it } from "vitest"
import { COMMON_TERMS, SHORT_TERMS, LONG_TERMS } from "../components/client-terms"

const gs = readFileSync("backend/ClientAgreement.gs", "utf8")
const owner = "contact.heimer.studios@gmail.com"
function fixture() {
  const out: { to: string; body: string; htmlBody: string; attachments: {html:string}[] }[] = []
  const cache = new Map<string,string>()
  const props:Record<string,string> = {OWNER:owner, SHEET_ID:"private", VERIFY_KEY:randomUUID()}
  const rows:unknown[][] = []
  let failing = ""
  const range = (row:number,col:number,n=1,width=1):any => {
    const rg = {
      getRow:()=>row, getColumn:()=>col, getSheet:()=>sheet, getNumRows:()=>n, getNumColumns:()=>width,
      getValue:()=>rows[row-1]![col-1], getValues:()=>rows.slice(row-1,row-1+n).map(r=>r.slice(col-1,col-1+width)),
      setValue:(x:unknown)=> {rows[row-1]![col-1]=x}, setValues:(x:unknown[][])=>{rows[row-1]=x[0]!},
      clearContent:()=>{rows[row-1]![col-1]=""}, setNote:()=>rg, setNumberFormat:()=>rg, setVerticalAlignment:()=>rg,
      setWrapStrategy:()=>rg, setDataValidation:()=>rg, setBackground:()=>rg,
      createTextFinder:(x:string)=>{
        const f = {useRegularExpression:()=>f,matchEntireCell:()=>f,matchCase:()=>f,findNext:()=>{
          const i=rows.findIndex(r=>r[col-1]===x)
          return i<0 ? null : range(i+1,col)
        }}
        return f
      },
    }
    return rg
  }
  const sheet = {getName:()=>"Agreements",getParent:()=>({getUrl:()=>"https://docs.google.com/private"}),getSheetId:()=>0,
    getLastRow:()=>rows.length,getMaxRows:()=>500,getRange:range,setRowHeight:()=>{}}
  const rules = { requireValueInList:()=>rules,setAllowInvalid:()=>rules,build:()=>rules }
  const api = runInNewContext(gs + "\n;({HEADERS_,COL_,issueCode_,handleSubmit_,reviewEdit_,retryCopies_,testSubmit,copyText_,doPost,original_,rowRecord_})", {
    PropertiesService:{getScriptProperties:()=>({getProperty:(key:string)=>props[key],setProperty:(k:string,v:string)=>{props[k]=v},getKeys:()=>Object.keys(props)})},
    CacheService:{getScriptCache:()=>({put:cache.set.bind(cache),get:cache.get.bind(cache),remove:cache.delete.bind(cache)})},
    LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
    SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),newDataValidation:()=>rules,WrapStrategy:{CLIP:1},flush:()=>{}},
    MailApp:{sendEmail:(m:typeof out[number])=>{if(m.to===failing) throw Error("test");out.push(m)},getRemainingDailyQuota:()=>90},
    Utilities:{getUuid:randomUUID,formatDate:(date:Date,zone:string)=>zone==="UTC"?date.toISOString().slice(0,10):"2026-12-30",
      computeHmacSha256Signature:(s:string,key:string)=>createHmac("sha256",key).update(s).digest("base64url"),base64EncodeWebSafe:(s:string)=>s,
      newBlob:(html:string)=>({getAs:()=>({setName:()=>({html})})})},
    Logger:{log:()=>{}}, ContentService:{createTextOutput:(t:string)=>({setMimeType:()=>JSON.parse(t)}),MimeType:{JSON:"JSON"}},
  })
  rows.push(api.HEADERS_)
  const edit=(value:string,who=owner)=>{
    const r=range(2,3)
    r.setValue(value)
    api.reviewEdit_({range:r,value,source:{getId:()=>"private"},user:{getEmail:()=>who}})
  }
  const client = "sample@example.org"
  const order = (plan="short")=>{
    const email=client
    const challenge=api.issueCode_({contactEmail:email}).data.challenge
    const code=out[0]!.body.match(/\d{6}/)![0]
    return {action:"client_submit",engagement:plan, clientKind:"Business",legalName:"Sample & Co", address:"Address for a mock order",
      contactName:"Example Name",contactEmail:email, contactPhone:"+91 90000 00000",signatoryName:"A Client",
      signatoryDesignation:"Owner",services:["Video Editing"],fee:12000,startDate:"2027-01-02",nativeFiles:"No",
      generativeAi:"Not allowed",portfolioUse:"Not allowed",specialRequests:"=example()",projectName:"Test <only>",
      deliverables:"Mock film",deliveryDate:"2027-01-17",revisionRounds:2,brandName:"A brand",monthlyScope:"One video every month",
      minTermMonths:3,termsVersion:"1.1",termsAccepted:true,authorityConfirmed:true,challenge,code}
  }
  return {api,rows,out,edit,order,client,record:()=>api.rowRecord_(sheet,2),fail:(to:string)=>{failing=to}}
}
it.each(["short","long"])("archives the %s submission and only the applicable terms, once",plan=>{
  const f=fixture(), d=f.order(plan)
  const submit=()=>f.api.doPost({postData:{contents:JSON.stringify(d)}})
  const r=submit()
  expect(r.ok).toBe(true)
  expect(submit().data.ref).toBe(r.data.ref)
  expect(f.rows).toHaveLength(2)
  expect(f.record()["Special requests"]).toBe("'=example()")
  expect(f.out.map(m=>m.to)).toEqual([f.client,owner,f.client])
  expect(f.out[1]!.body).toContain("docs.google.com/private")
  expect(f.out[2]!.body).not.toContain("docs.google.com")
  const copy=f.api.copyText_(f.api.original_(f.record()))
  for (const doc of [COMMON_TERMS,plan==="short"?SHORT_TERMS:LONG_TERMS]) {
    for (const b of doc.blocks) {
      const values=b.t==="table"?[...b.head,...b.rows.flat()]:b.t==="ul"?b.items:[b.text]
      for(const s of values) expect(copy).toContain(s)
    }
  }
  expect(copy).not.toContain((plan==="short"?LONG_TERMS:SHORT_TERMS).subtitle)
  expect(copy).toContain(d.signatoryName)
  expect(f.out[2]!.attachments[0]!.html).toContain("Sample &amp; Co")
  expect(f.out[2]!.attachments[0]!.html).not.toContain("docs.google.com/private")
  expect(f.api.handleSubmit_({...d,fee:13000},false).ok).toBe(false)
})
it("rejects wrong email, missing consent, stale terms and malformed dates",()=>{
  const f=fixture(), d=f.order()
  for (const patch of [{contactEmail:"other@example.com"},{termsAccepted:false},{authorityConfirmed:false},{termsVersion:"1.0"},{startDate:"2027-02-31"},{website:"spam"},{code:"no"}]) {
    expect(f.api.handleSubmit_({...d,...patch},false).ok).toBe(false)
  }
  expect(f.rows).toHaveLength(1)
  expect(f.out).toHaveLength(1)
})
it("requires private Sheet review and sends acceptance only once",()=>{
  const f=fixture()
  f.api.handleSubmit_(f.order(),false)
  f.edit("Confirm order","other@example.com")
  expect(f.record().Status).toBe("Pending review")
  f.edit("Confirm order")
  f.edit("Confirm order")
  expect(f.record().Status).toBe("Awaiting advance")
  expect(f.out).toHaveLength(4)
  expect(f.out[3]!.body).toContain("₹4,800")
  f.edit("Confirm advance")
  expect(f.record().Status).toBe("Advance received")
})
it("retries only unsent copies and leaves an unsuccessful confirmation pending",()=>{
  const f=fixture(),d=f.order()
  f.fail(f.client)
  expect(f.api.handleSubmit_(d,false).data.copySent).toBe(false)
  f.edit("Confirm order")
  expect(f.record().Status).toBe("Pending review")
  f.fail("")
  f.api.retryCopies_()
  expect(f.out.map(m=>m.to)).toEqual([f.client,owner,f.client])
  f.edit("Decline order")
  expect(f.record().Status).toBe("Declined")
})
it("keeps test messages inside the studio and never confirms a test row",()=>{
  const f=fixture()
  f.api.testSubmit()
  f.edit("Confirm order")
  expect(f.record().Status).toBe("Test only")
  expect(f.out.map(m=>m.to)).toEqual([owner,owner])
})

it("includes the custom scope, fee terms and reference in the private record and agreement copy",()=>{
  const f=fixture()
  const order={...f.order("long"),quoteRef:"HS-SAMPLE",monthlyScope:"Brand content management and editing",specialRequests:"Fees for month three require written agreement.",fee:4200}
  const result=f.api.handleSubmit_(order,false)
  expect(result.ok).toBe(true)
  const saved=f.record()
  expect(saved["Advance amount (INR)"]).toBe(4200)
  for(const text of [order.quoteRef,order.monthlyScope,order.specialRequests]){
    expect(saved["Original order"]).toContain(text)
    expect(f.out.some(mail=>mail.attachments?.some(a=>a.html.includes(text)))).toBe(true)
  }
})
