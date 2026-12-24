// Serve a temporary prototype build with an isolated API proxy and exercise login in Chrome.
import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { spawn } from 'node:child_process';
const dir=resolve(process.env.AUDIT_REACT_BUILD||'.');
if(!process.env.AUDIT_PASSWORD||!process.env.AUDIT_PROFILE_DIR||!process.env.AUDIT_REACT_BUILD)throw Error('Missing audit environment');
const events=[];
const server=createServer(async(req,res)=>{
  if(req.url.startsWith('/api/')){
    const headers={...req.headers,host:'127.0.0.1:18080'};delete headers.origin;
    const upstream=request({hostname:'127.0.0.1',port:18080,path:req.url,method:req.method,headers},r=>{
      events.push({method:req.method,path:req.url.split('?')[0],status:r.statusCode});res.writeHead(r.statusCode,r.headers);r.pipe(res);
    });upstream.on('error',()=>{res.writeHead(502);res.end()});req.pipe(upstream);return;
  }
  try{
    const path=resolve(dir,'.'+decodeURIComponent(req.url.split('?')[0]));
    if(path!==dir&&!path.startsWith(dir+sep))throw Error();
    let file=path;let data;try{data=await readFile(file)}catch{file=resolve(dir,'index.html');data=await readFile(file)}
    res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'})[extname(file)]||'application/octet-stream'});res.end(data);
  }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(5175,'127.0.0.1',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=19230','--user-data-dir='+process.env.AUDIT_PROFILE_DIR,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=n=>new Promise(r=>setTimeout(r,n));let socket,seq=0;const pending=new Map();
try{
  let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch('http://127.0.0.1:19230/json/list')).json();break}catch{await sleep(200)}}
  if(!tabs)throw Error('Chrome unavailable');socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
  socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result)}};
  const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
  await cmd('Page.navigate',{url:'http://127.0.0.1:5175/login'});await sleep(1800);
  await cmd('Runtime.evaluate',{expression:`(()=>{for(const [id,value] of Object.entries({username:'qa_user',password:${JSON.stringify(process.env.AUDIT_PASSWORD)}})){const e=document.getElementById(id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('#loginForm').requestSubmit();})()`});
  await sleep(1800);
  const ui=await cmd('Runtime.evaluate',{expression:`({path:location.pathname,error:document.querySelector('[role=alert]')?.textContent||null})`,returnByValue:true});
  const result={requests:events,ui:ui.result.value};
  await (await import('node:fs/promises')).writeFile(resolve(import.meta.dirname,'prototype-results.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
}finally{socket?.close();chrome.kill();server.close()}
