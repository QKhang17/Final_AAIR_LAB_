// Isolated Chrome DevTools Protocol audit. Set AUDIT_PASSWORD and AUDIT_PROFILE_DIR.
import { spawn } from 'node:child_process';
import { readdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
const root=resolve(import.meta.dirname,'../..'), base='http://localhost:5174';
const password=process.env.AUDIT_PASSWORD, profile=process.env.AUDIT_PROFILE_DIR;
if(!password||!profile) throw Error('Set AUDIT_PASSWORD and AUDIT_PROFILE_DIR');
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-address=127.0.0.1','--remote-debugging-port=19229',
  '--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket,seq=0,events=[], pending=new Map(), current='startup';
const results=[];
const roleDirs={ADMIN:'Admin',MANAGER:'Manager',USER:'User/Basic',AI_LABELER:'User/AILabeling',
  MANUAL_LABELER:'User/ManualLabeling',REVIEWER:'User/ManualReview',RESULT_ANALYST:'User/ResultAnalysis',TERMINOLOGY:'User/Terminology'};
const usernames={ADMIN:'qa_admin',MANAGER:'qa_manager',USER:'qa_user',AI_LABELER:'qa_ai_labeler',
  MANUAL_LABELER:'qa_manual_labeler',REVIEWER:'qa_reviewer',RESULT_ANALYST:'qa_result_analyst',TERMINOLOGY:'qa_terminology'};
function safeUrl(url){try{return new URL(url).pathname}catch{return String(url||'').slice(0,100)}}
async function command(method,params={}){
  const id=++seq;
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},15000);
    pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});
    socket.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw Error('Browser evaluation failed');return r.result.value;}
async function navigate(path){await command('Page.navigate',{url:base+path});await sleep(1400);}
async function files(dir){let out=[];for(const e of await readdir(dir,{withFileTypes:true})){
  const p=resolve(dir,e.name);if(e.isDirectory())out.push(...await files(p));else if(e.name.endsWith('.html'))out.push(p);
}return out;}
try{
  let targets;
  for(let i=0;i<40;i++){try{targets=await (await fetch('http://127.0.0.1:19229/json/list')).json();break}catch{await sleep(300)}}
  if(!targets)throw Error('Chrome debugging endpoint unavailable');
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
  socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);
    if(p)m.error?p.reject(Error(m.error.message)):p.resolve(m.result);return;}
    if(m.method==='Runtime.exceptionThrown')events.push({page:current,type:'exception',detail:m.params.exceptionDetails.text});
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')events.push({page:current,type:'console',path:safeUrl(m.params.entry.url||''),line:m.params.entry.lineNumber,detail:String(m.params.entry.text).slice(0,450)});
    if(m.method==='Network.requestWillBeSent'&&['POST','PUT','PATCH','DELETE'].includes(m.params.request.method))
      events.push({page:current,type:'write-request',method:m.params.request.method,path:safeUrl(m.params.request.url)});
    if(m.method==='Network.responseReceived'&&m.params.response.status>=400)events.push({page:current,type:'http',status:m.params.response.status,path:safeUrl(m.params.response.url)});
    if(m.method==='Network.loadingFailed'&&!m.params.canceled)events.push({page:current,type:'network',detail:m.params.errorText});
  };
  for(const m of ['Page.enable','Runtime.enable','Log.enable','Network.enable'])await command(m);
  const all=await files(resolve(root,'frontend/mpa/main/HTML'));
  for(const [role,dir] of Object.entries({GUEST:'Home',...roleDirs})){
    current=role+'/login';
    if(role!=='GUEST'){
      await navigate('/main/HTML/Home/signIn.html');
      await evaluate(`document.querySelector('#username').value=${JSON.stringify(usernames[role])};
        document.querySelector('#password').value=${JSON.stringify(password)};
        document.querySelector('#loginForm').requestSubmit(); true`);
      await sleep(1800);
      const logged=await evaluate('JSON.parse(sessionStorage.getItem("aair_user")||"null")?.role');
      results.push({role,check:'UI login',pass:logged===role,observedRole:logged||null});
      if(logged!==role)continue;
    }
    for(const file of all.filter(p=>relative(resolve(root,'frontend/mpa/main/HTML'),p).replaceAll('\\','/').startsWith(dir+'/'))){
      const path='/main/HTML/'+relative(resolve(root,'frontend/mpa/main/HTML'),file).replaceAll('\\','/');
      if(path.endsWith('/navbar.html')){results.push({role,path,check:'fragment',blocked:'HTML fragment, no standalone route'});continue;}
      current=role+path;
      try{
        await navigate(path);
        const info=await evaluate(`({path:location.pathname,title:document.title,
          controls:[...document.querySelectorAll('button,select,input,textarea,[role=tab],dialog')].filter(e=>e.getClientRects().length).length,
          controlList:[...document.querySelectorAll('button,select,input,textarea,[role=tab],dialog')].filter(e=>e.getClientRects().length).map(e=>({
            tag:e.tagName,id:e.id||null,label:(e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('placeholder')||e.innerText||'').trim().slice(0,80),disabled:!!e.disabled})),
          forms:document.forms.length,body:document.body.innerText.slice(0,100)})`);
        const redirect=path==='/main/HTML/Admin/Task.html'&&info.path==='/main/HTML/Admin/Dashboard.html';
        results.push({role,requestedPath:path,check:'UI navigation',pass:(info.path===path||redirect)&&info.controls>0,...info});
        const safe=await evaluate(`(()=>{const b=[...document.querySelectorAll('button,[role=tab]')].find(e=>e.getClientRects().length&&!e.disabled&&/^(filter|search|next|previous|show password|hide password)$/i.test((e.getAttribute('aria-label')||e.innerText).trim()));if(!b)return null;const label=b.getAttribute('aria-label')||b.innerText;b.click();return label})()`);
        if(safe)results.push({role,path,check:'safe UI click',label:safe,pass:true});
        const filter=await evaluate(`(()=>{const e=[...document.querySelectorAll('input')].find(e=>e.getClientRects().length&&!e.disabled&&(/search/i.test(e.placeholder||'')||e.type==='search'));
          if(!e)return null;const original=e.value;e.value='QA audit';e.dispatchEvent(new Event('input',{bubbles:true}));
          e.value=original;e.dispatchEvent(new Event('input',{bubbles:true}));return e.placeholder||e.id||'search';})()`);
        if(filter)results.push({role,path,check:'search input and reset',label:filter,pass:true});
        const select=await evaluate(`(()=>{const e=[...document.querySelectorAll('select')].find(e=>e.getClientRects().length&&!e.disabled&&e.options.length>1);
          if(!e)return null;const i=e.selectedIndex;e.selectedIndex=(i+1)%e.options.length;e.dispatchEvent(new Event('change',{bubbles:true}));
          e.selectedIndex=i;e.dispatchEvent(new Event('change',{bubbles:true}));return e.id||'select';})()`);
        if(select)results.push({role,path,check:'select and restore',label:select,pass:true});
        const modalLabels={
          '/main/HTML/Admin/ManagerManagement.html':'New',
          '/main/HTML/Manager/UserManagement.html':'New User',
          '/main/HTML/Manager/Session.html':'New Session',
          '/main/HTML/Manager/DocumentManagement.html':'Upload Document',
          '/main/HTML/User/AILabeling/Prompt.html':'New Prompt',
          '/main/HTML/User/Terminology/BaseManagement.html':'New term'
        };
        const label=modalLabels[path];
        if(label){
          if(path==='/main/HTML/Manager/DocumentManagement.html'){
            const opened=await evaluate(`(()=>{const input=document.querySelector('#documentInput'),button=document.querySelector('#uploadDocumentsButton');
              let invoked=false;const original=input.click;input.click=()=>{invoked=true};button.click();input.click=original;return invoked;})()`);
            results.push({role,path,check:'open file chooser',label,pass:opened});
            continue;
          }
          const clicked=await evaluate(`(()=>{const label=${JSON.stringify(label)};
            const b=[...document.querySelectorAll('button')].find(e=>e.getClientRects().length&&!e.disabled&&
              (e.innerText||'').toLowerCase().includes(label.toLowerCase()));if(!b)return false;b.click();return true;})()`);
          await sleep(400);
          const opened=await evaluate(`(()=>{const m=document.querySelector('#modalOverlay');return m?(!m.classList.contains('hidden')&&!!m.getClientRects().length):!!document.querySelector('#termFormTitle');})()`);
          results.push({role,path,check:'open create form',label,pass:clicked&&opened});
          if(clicked&&opened&&label!=='New term'){
            await evaluate(`(()=>{const m=document.querySelector('#modalOverlay');const b=[...m.querySelectorAll('button')].find(e=>/cancel|close/i.test((e.getAttribute('aria-label')||e.innerText||'')));
              if(b)b.click();else if(window.toggleModal)window.toggleModal();return true;})()`);
          }
        }
      }catch(e){results.push({role,path,check:'UI navigation',pass:false,error:String(e.message)});}
    }
  }
  await writeFile(resolve(root,'docs/audit/browser-results.json'),JSON.stringify({results,events},null,2));
  console.log('Browser checks',results.length,'events',events.length,'failed',results.filter(r=>r.pass===false).length);
}finally{socket?.close();chrome.kill();}
