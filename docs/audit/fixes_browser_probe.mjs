// Browser checks against the isolated backend and the freshly built frontend.
import { createServer, request } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep, join } from 'node:path'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'

if (process.env.AAIR_FIXES_ISOLATED !== 'yes' || !process.env.AUDIT_PASSWORD || !process.env.AUDIT_BUILD) throw Error('Isolated audit environment required')
const build = resolve(process.env.AUDIT_BUILD)
const headersFile = await readFile(join(build,'mpa','_headers'),'utf8')
const csp = headersFile.split(/\r?\n/).find(line => line.trim().startsWith('Content-Security-Policy:')).trim().slice('Content-Security-Policy:'.length).trim()
function serve(kind, port) {
  const root = join(build,kind === 'react' ? 'react-v3' : kind)
  const server = createServer(async (req,res) => {
    if(req.url.startsWith('/api/')) {
      const upstream=request({hostname:'127.0.0.1',port:18089,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:18089'}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)})
      upstream.on('error',()=>{res.writeHead(502);res.end()});req.pipe(upstream);return
    }
    try {
      let path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
      if(path!==root&&!path.startsWith(root+sep))throw Error('invalid path')
      let data
      try { data=await readFile(path) } catch { path=join(root,'index.html');data=await readFile(path) }
      const type=({'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[extname(path)]||'application/octet-stream'
      res.writeHead(200,{'Content-Type':type,...(kind==='mpa'?{'Content-Security-Policy':csp}:{})});res.end(data)
    } catch { res.writeHead(404);res.end() }
  })
  return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>resolve(server))})
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let servers=[], chrome, socket, sequence=0
const pending=new Map(), cspErrors=[], requests=[]
try {
  servers.push(await serve('mpa',5173));servers.push(await serve('react',5174))
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--host-resolver-rules=MAP localhost 127.0.0.1','--remote-debugging-address=127.0.0.1','--remote-debugging-port=19239',`--user-data-dir=${process.env.AUDIT_PROFILE_DIR}`,'about:blank'],{windowsHide:true,stdio:'ignore'})
  let tabs
  for(let i=0;i<50;i++){try{tabs=await(await fetch('http://127.0.0.1:19239/json/list')).json();break}catch{await sleep(200)}}
  assert.ok(tabs,'Chrome started')
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
  await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j})
  socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(p)m.error?p.reject(m.error):p.resolve(m.result);return}
    if(m.method==='Log.entryAdded'&&/content security policy|refused to (execute|load|apply)/i.test(m.params.entry.text))cspErrors.push(m.params.entry.text.slice(0,250))
    if(m.method==='Network.responseReceived'&&m.params.response.url.includes('/api/auth/'))requests.push({path:new URL(m.params.response.url).pathname,status:m.params.response.status})
  }
  const cmd=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},15000);pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}))})
  const evaluate=async expression=>{const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser evaluation failed');return r.result.value}
  async function until(expression){for(let i=0;i<60;i++){try{if(await evaluate(expression))return}catch{}await sleep(250)}throw Error('Browser condition timed out: '+expression+'; '+JSON.stringify(await evaluate(`({path:location.pathname,error:document.querySelector('#loginError')?.textContent})`))+'; '+JSON.stringify(requests.slice(-8)))}
  for(const domain of ['Page.enable','Runtime.enable','Log.enable','Network.enable'])await cmd(domain)
  await cmd('Page.navigate',{url:'http://localhost:5174/login'})
  await until(`!!document.querySelector('#loginForm')`)
  await evaluate(`(()=>{for(const [id,value] of Object.entries({username:'local_manager',password:${JSON.stringify(process.env.AUDIT_PASSWORD)}})){const e=document.getElementById(id);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('#loginForm').requestSubmit();return true})()`)
  await until(`location.pathname==='/manager' && document.body.innerText.includes('Manager')`)
  await cmd('Page.reload');await until(`location.pathname==='/manager' && document.body.innerText.includes('Manager')`)
  await evaluate(`(()=>{window.confirm=()=>true;[...document.querySelectorAll('button')].find(b=>b.innerText.includes('Log out')).click();return true})()`)
  await until(`location.pathname==='/login' && !!document.querySelector('#loginForm')`)
  for(let i=0;i<40&&!requests.some(r=>r.path.endsWith('/auth/logout')&&r.status===204);i++)await sleep(250)
  assert.ok(requests.some(r=>r.path.endsWith('/auth/login')&&r.status===200),'login succeeded')
  assert.ok(requests.some(r=>r.path.endsWith('/auth/me')&&r.status===200),'reload restored session')
  assert.ok(requests.some(r=>r.path.endsWith('/auth/logout')&&r.status===204),'logout succeeded')
  await cmd('Page.navigate',{url:'http://localhost:5173/main/HTML/Home/signIn.html'})
  await until(`!!document.querySelector('#loginForm') && typeof window.togglePassword==='function'`)
  await evaluate(`(()=>{for(const [id,value] of Object.entries({username:'local_manager',password:${JSON.stringify(process.env.AUDIT_PASSWORD)}})){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelector('#loginForm').requestSubmit();return true})()`)
  await until(`location.pathname.includes('/Manager/Dashboard.html')`)
  await cmd('Page.navigate',{url:'http://localhost:5173/main/HTML/Manager/PermissionManagement.html'})
  await until(`document.querySelectorAll('#permissionRoleList [data-role]').length===8`)
  await evaluate(`document.querySelector('[data-role="REVIEWER"]').click()`)
  await until(`document.querySelector('#permissionTitle')?.textContent.includes('Reviewer')`)
  assert.ok(await evaluate(`document.querySelector('#permissionUserTab').hidden && document.querySelector('#permissionToolbarSave').disabled`),'manager permissions are read-only')
  await evaluate(`AAIR.logout()`)
  await until(`location.pathname.includes('/Home/signIn.html')`)
  for(const path of ['/main/HTML/Home/service.html','/main/HTML/User/Basic/Dashboard.html','/main/HTML/User/Terminology/Dashboard.html','/main/HTML/User/Terminology/BaseManagement.html']){
    await cmd('Page.navigate',{url:'http://localhost:5173'+path});await sleep(1200)
  }
  assert.deepEqual(cspErrors,[],'CSP errors')
  console.log(JSON.stringify({react:'login, reload and logout passed',manager:'eight roles and read-only permissions passed',csp:'four production pages passed',requests},null,2))
} finally { socket?.close();chrome?.kill();for(const server of servers){server.closeAllConnections();server.close()} }
