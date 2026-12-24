// Direct navigation checks in a fresh isolated Chrome profile.
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD||!process.env.AUDIT_PROFILE_DIR)throw Error('Isolated audit required');
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=19232','--user-data-dir='+process.env.AUDIT_PROFILE_DIR,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=n=>new Promise(r=>setTimeout(r,n));let socket,seq=0;const pending=new Map(),results=[];
try{
 let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch('http://127.0.0.1:19232/json/list')).json();break}catch{await sleep(200)}}
 if(!tabs)throw Error('Chrome unavailable');socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result)}};
 const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
 const nav=async path=>{await cmd('Page.navigate',{url:'http://localhost:5174'+path});await sleep(1600)};
 const state=async()=> (await cmd('Runtime.evaluate',{expression:`({path:location.pathname,role:JSON.parse(sessionStorage.getItem('aair_user')||'null')?.role||null})`,returnByValue:true})).result.value;
 await nav('/main/HTML/Admin/ManagerManagement.html');results.push({actor:'GUEST',requested:'Admin/ManagerManagement',...await state()});
 await nav('/main/HTML/Home/signIn.html');
 await cmd('Runtime.evaluate',{expression:`document.querySelector('#username').value='qa_user';document.querySelector('#password').value=${JSON.stringify(process.env.AUDIT_PASSWORD)};document.querySelector('#loginForm').requestSubmit()`});await sleep(1800);
 for(const path of ['/main/HTML/Admin/ManagerManagement.html','/main/HTML/Manager/Session.html','/main/HTML/User/ManualLabeling/Task.html?id=999999']){
  await nav(path);results.push({actor:'USER',requested:path,...await state()});
 }
 await writeFile(resolve(import.meta.dirname,'route-guard-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{socket?.close();chrome.kill();}
