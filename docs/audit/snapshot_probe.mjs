// Smoke-test the separate Admin submission against its own backend on the QA cluster.
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD||!process.env.AUDIT_PROFILE_DIR)throw Error('Isolated audit required');
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=19233','--user-data-dir='+process.env.AUDIT_PROFILE_DIR,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=n=>new Promise(r=>setTimeout(r,n));let socket,seq=0;const pending=new Map(),results=[],events=[];
try{
 let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch('http://127.0.0.1:19233/json/list')).json();break}catch{await sleep(200)}}
 if(!tabs)throw Error('Chrome unavailable');socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)events.push({status:m.params.response.status,path:new URL(m.params.response.url).pathname});};
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
 await cmd('Network.enable');const nav=async p=>{await cmd('Page.navigate',{url:'http://localhost:5176'+p});await sleep(1200)};
 const evaluate=async expression=>(await cmd('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 await nav('/main/HTML/Home/signIn.html');
 await evaluate(`document.querySelector('#username').value='qa_admin';document.querySelector('#password').value=${JSON.stringify(process.env.AUDIT_PASSWORD)};document.querySelector('#loginForm').requestSubmit()`);await sleep(1800);
 results.push({check:'login',role:await evaluate(`JSON.parse(sessionStorage.getItem('aair_user')||'null')?.role||null`)});
 for(const page of ['Dashboard','ManagerManagement','PermissionManagement','LogView','SystemMonitoring']){
  const path='/main/HTML/Admin/'+page+'.html';await nav(path);
  results.push({check:'navigation',requested:path,...await evaluate(`({path:location.pathname,visibleControls:[...document.querySelectorAll('button,input,select,a')].filter(e=>e.getClientRects().length).length})`)});
 }
 await writeFile(resolve(import.meta.dirname,'snapshot-results.json'),JSON.stringify({results,events},null,2));console.log(JSON.stringify({results,events:events.length}));
}finally{socket?.close();chrome.kill();}
