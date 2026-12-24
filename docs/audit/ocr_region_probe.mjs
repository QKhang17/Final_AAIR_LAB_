// Browser-only OCR verification against a freshly built local frontend.
// Set AUDIT_BUILD to the build directory and CHROME_PATH if Chrome is elsewhere.
import { createServer } from 'node:http'
import { readFile, mkdtemp } from 'node:fs/promises'
import { resolve, extname, sep, join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'

if (!process.env.AUDIT_BUILD) throw Error('Set AUDIT_BUILD to the frontend build directory')
const root=resolve(process.env.AUDIT_BUILD)
const headers=await readFile(join(root,'_headers'),'utf8')
const csp=headers.split(/\r?\n/).find(line=>line.trim().startsWith('Content-Security-Policy:')).trim().slice('Content-Security-Policy:'.length).trim()
const server=createServer(async(req,res)=>{
  try {
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
    if(path!==root&&!path.startsWith(root+sep))throw Error('Invalid path')
    res.setHeader('Content-Security-Policy',csp)
    if(path===root){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><body></body></html>');return}
    const types={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.gz':'application/gzip'}
    res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream')
    res.end(await readFile(path))
  }catch{res.statusCode=404;res.end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const profile=await mkdtemp(join(tmpdir(),'aair-ocr-chrome-'))
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new','--no-first-run','--disable-gpu','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let ws
try {
  let port
  for(let i=0;i<100;i++){try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break}catch{await sleep(200)}}
  assert.ok(port,'Chrome started')
  const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
  let seq=0
  const pending=new Map()
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(!m.id)return;const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result)}
  const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})
  await cmd('Page.enable');await cmd('Runtime.enable')
  await cmd('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`})
  await sleep(700)
  async function verify() {
    const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=500
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1400,500)
    ctx.fillStyle='black';ctx.font='bold 46px Arial';ctx.fillText('CÔNG TY CỔ PHẦN ĐÔNG Á',55,145)
    ctx.font='32px Arial';ctx.fillText('Báo cáo tài chính',55,225)
    const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.95).split(',')[1]),c=>c.charCodeAt(0))
    const enc=s=>new TextEncoder().encode(s),chunks=[],offsets=[0]
    let length=0
    const add=data=>{const bytes=typeof data==='string'?enc(data):data;chunks.push(bytes);length+=bytes.length}
    const obj=(id,body)=>{offsets[id]=length;add(`${id} 0 obj\n`);add(body);add('\nendobj\n')}
    add('%PDF-1.4\n')
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
    obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
    obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 700 250] /Resources << /XObject << /Im 4 0 R >> /Font << /F1 5 0 R >> >> /Contents 6 0 R >>')
    offsets[4]=length;add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1400 /Height 500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);add(jpeg);add('\nendstream\nendobj\n')
    obj(5,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    const stream='q 700 0 0 250 0 0 cm /Im Do Q\nBT /F1 22 Tf 3 Tr 27 177 Td (CONG TY CP BAo Bi RI,qU NU6C 860) Tj ET'
    obj(6,`<< /Length ${enc(stream).length} >>\nstream\n${stream}\nendstream`)
    const xref=length;add('xref\n0 7\n0000000000 65535 f \n')
    for(const offset of offsets.slice(1))add(String(offset).padStart(10,'0')+' 00000 n \n')
    add(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
    const data=new Uint8Array(length);let pos=0;for(const chunk of chunks){data.set(chunk,pos);pos+=chunk.length}
    const host=document.createElement('div');host.style.cssText='width:900px;height:700px';document.body.append(host)
    const {mount}=await import('/resource/pdfjs/workspace-viewer.mjs')
    const viewer=await mount(host);await viewer.load(data)
    const box={x:.02,y:.12,w:.95,h:.28,unit:'normalized',origin:'top-left'}
    const result=await viewer.readSourceEvidence(1,box)
    const preview=await viewer.renderSourceRegion(1,box)
    return {method:result.method,text:result.text,confidence:result.confidence,words:result.words,preview:[preview.width,preview.height]}
  }
  const result=await cmd('Runtime.evaluate',{expression:`(${verify.toString()})()`,awaitPromise:true,returnByValue:true,timeout:120000})
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||'Browser probe failed')
  const data=result.result.value
  assert.equal(data.method,'ocr','corrupt hidden text must fall back to OCR')
  assert.ok(data.preview[0]>0&&data.preview[1]>0)
  assert.match(data.text,/C[ÔO]NG/i,'Vietnamese text is recognized')
  assert.doesNotMatch(data.text,/báo cáo tài chính/i,'adjacent line is excluded')
  assert.ok(data.words.some(word=>word.suspicious),'missing accents are flagged even with high OCR confidence')
  console.log(JSON.stringify(data,null,2))
  await Promise.race([cmd('Browser.close').catch(()=>{}),sleep(1000)])
} finally {ws?.close();chrome.kill();server.closeAllConnections();server.close()}
