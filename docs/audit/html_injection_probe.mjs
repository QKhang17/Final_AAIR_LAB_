// Harmless HTML marker only. Run exclusively against the disposable QA cluster.
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD||!process.env.AUDIT_PROFILE_DIR)throw Error('Isolated audit required');
const base='http://127.0.0.1:18080/api',sleep=n=>new Promise(r=>setTimeout(r,n));
async function call(jar,method,path,body){
 const headers={};if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
 if(method!=='GET'){headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN')||'');if(!(body instanceof FormData))headers['Content-Type']='application/json';}
 const res=await fetch(base+path,{method,headers,body:body instanceof FormData?body:body===undefined?undefined:JSON.stringify(body)});
 for(const c of res.headers.getSetCookie()){const p=c.split(';',1)[0],i=p.indexOf('=');if(i>0)jar.set(p.slice(0,i),p.slice(i+1));}
 const data=await res.json();if(!res.ok)throw Error(method+' '+path+' '+res.status+' '+(data.message||''));return data.data??data;
}
async function login(username){const jar=new Map();await call(jar,'GET','/auth/csrf');return [jar,await call(jar,'POST','/auth/login',{username,password:process.env.AUDIT_PASSWORD})];}
const [admin]=await login('qa_admin');await call(admin,'POST','/qa/cleanup');
const [manager]=await login('qa_manager');const [,ai]=await login('qa_ai_labeler');const [,analyst]=await login('qa_result_analyst');
const marker='<span id="audit-injected-marker">QA marker</span>';
const stream='BT /F1 12 Tf 72 720 Td (QA marker) Tj ET';
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
let pdf='%PDF-1.4\n';const offsets=[];objects.forEach((o,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=Buffer.byteLength(pdf);pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
const form=new FormData();form.set('metadata',new Blob([JSON.stringify({title:marker,documentType:'PDF'})],{type:'application/json'}),'metadata.json');
form.set('file',new Blob([pdf],{type:'application/pdf'}),'audit.pdf');
const doc=await call(manager,'POST','/documents',form);
await call(manager,'POST','/sessions',{name:'QA marker session',sessionType:'AI',dueAt:new Date(Date.now()+86400000).toISOString().slice(0,19),documents:[doc.id],aiLabelerId:ai.user.id,analystId:analyst.user.id,assistanceMode:'AI_ASSISTED'});
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=19231','--user-data-dir='+process.env.AUDIT_PROFILE_DIR,'about:blank'],{windowsHide:true,stdio:'ignore'});
let socket,seq=0;const pending=new Map();
try{
 let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch('http://127.0.0.1:19231/json/list')).json();break}catch{await sleep(200)}}
 if(!tabs)throw Error('Chrome unavailable');socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result)}};
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
 await cmd('Page.navigate',{url:'http://localhost:5174/main/HTML/Home/signIn.html'});await sleep(1500);
 await cmd('Runtime.evaluate',{expression:`document.querySelector('#username').value='qa_ai_labeler';document.querySelector('#password').value=${JSON.stringify(process.env.AUDIT_PASSWORD)};document.querySelector('#loginForm').requestSubmit()`});await sleep(1800);
 await cmd('Page.navigate',{url:'http://localhost:5174/main/HTML/User/AILabeling/Dashboard.html'});await sleep(2500);
 const r=await cmd('Runtime.evaluate',{expression:`({markerPresent:!!document.querySelector('#audit-injected-marker'),literalTextPresent:document.body.textContent.includes('<span id="audit-injected-marker">QA marker</span>'),historyLoaded:!!document.querySelector('#manualSessionList'),path:location.pathname})`,returnByValue:true});
 await writeFile(resolve(import.meta.dirname,'html-injection-results.json'),JSON.stringify(r.result.value,null,2));console.log(JSON.stringify(r.result.value));
}finally{socket?.close();chrome.kill();await call(admin,'POST','/qa/cleanup');}
