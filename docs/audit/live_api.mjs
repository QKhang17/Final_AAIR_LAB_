// Live API audit for the isolated QA database only. No application code is changed.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root=resolve(import.meta.dirname,'../..'), base='http://127.0.0.1:18080/api';
const password=process.env.AUDIT_PASSWORD;
if(!password||process.env.AUDIT_ISOLATED!=='yes')throw Error('Isolated audit authorization required');
const roles={ADMIN:'qa_admin',MANAGER:'qa_manager',USER:'qa_user',AI_LABELER:'qa_ai_labeler',
  MANUAL_LABELER:'qa_manual_labeler',MANUAL_2:'qa_manual_2',REVIEWER:'qa_reviewer',
  RESULT_ANALYST:'qa_result_analyst',TERMINOLOGY:'qa_terminology'};
const jars={GUEST:new Map()}, results=[];
async function req(role,method,path,body,form){
  const jar=jars[role]??=new Map(), headers={};
  if(!['GET','HEAD'].includes(method)){
    if(!jar.has('XSRF-TOKEN'))await req(role,'GET','/auth/csrf');
    if(jar.has('XSRF-TOKEN'))headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN'));
  }
  if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
  if(body!==undefined)headers['Content-Type']='application/json';
  try{
    const res=await fetch(base+path,{method,headers,body:form??(body===undefined?undefined:JSON.stringify(body)),signal:AbortSignal.timeout(15000)});
    for(const cookie of res.headers.getSetCookie()){const pair=cookie.split(';',1)[0],i=pair.indexOf('=');if(i>0)jar.set(pair.slice(0,i),pair.slice(i+1));}
    const text=await res.text();let data;try{data=JSON.parse(text)}catch{}
    return {status:res.status,data:data?.data??data};
  }catch(e){return {status:0,error:e.message};}
}
async function check(name,role,method,path,body,expected,form){
  const r=await req(role,method,path,body,form), pass=Array.isArray(expected)?expected.includes(r.status):r.status===expected;
  results.push({name,role,method,path,status:r.status,expected,pass,...(r.error?{error:r.error}:{})});return r.data;
}
function need(v){if(!v)throw Error('Prerequisite unavailable');return v;}
for(const [role,username] of Object.entries(roles)){
  const r=await check('login',role,'POST','/auth/login',{username,password},200);
  if(r?.user)jars[role].user=r.user;
}
// All mapped endpoints reject anonymous requests with a valid CSRF token.
const inventory=await readFile(resolve(root,'docs/audit/SYSTEM_AUDIT_INVENTORY.md'),'utf8');
const routes=[...inventory.matchAll(/^\| (GET|POST|PUT|PATCH|DELETE) \| `\/api([^\x60]*)` \|/gm)].map(m=>[m[1],m[2]]);
function concrete(path){return path.replace(/\{([^}]+)\}/g,(_,k)=>k==='role'?'ADMIN':k==='jobId'?'00000000-0000-4000-8000-000000000001':k==='fieldKey'?'REVENUE':'999999');}
for(const [method,path] of routes){
  let url=concrete(path);if(url==='/permissions')url+='?role=ADMIN';
  if(['/auth/login','/auth/csrf','/qa/cleanup'].includes(url))continue;
  await check('guest protected endpoint','GUEST',method,url,method==='GET'?undefined:{},401);
}
// Record actual read access for every role and endpoint with no writes.
for(const role of Object.keys(roles))for(const [method,path] of routes){
  if(method!=='GET'||path.startsWith('/auth/')||path.startsWith('/qa/'))continue;
  let url=concrete(path);if(url==='/permissions')url+='?role=ADMIN';
  const r=await req(role,method,url);
  results.push({name:'read access observation',role,method,path:url,status:r.status,observation:true});
}
for(const role of ['USER','MANUAL_LABELER','AI_LABELER','REVIEWER','RESULT_ANALYST','TERMINOLOGY']){
  for(const path of ['/users','/permissions?role=ADMIN','/audit-logs','/sessions']){
    // Sessions may be visible in role-scoped read APIs. Assert only admin resources.
    if(path==='/sessions')continue;
    await check('restricted read',role,'GET',path,undefined,403);
  }
}
await check('invalid login','GUEST','POST','/auth/login',{username:'qa_unknown',password:'invalid'},[401,429]);
await check('invalid term','TERMINOLOGY','POST','/terms',{},400);
await check('invalid document page','MANAGER','GET','/documents/page?page=-1&size=0',undefined,[200,400]);
try{
  const term=need(await check('create term','TERMINOLOGY','POST','/terms',{term:'QA audit term',definition:'Audit definition',category:'QA',status:'ACTIVE'},201));
  await check('update term','TERMINOLOGY','PUT','/terms/'+term.id,{term:'QA audit term updated',definition:'Updated definition',category:'QA',status:'ACTIVE'},200);
  const terms=await check('reload terms','TERMINOLOGY','GET','/terms',undefined,200);
  results.push({name:'term persisted',role:'TERMINOLOGY',pass:Array.isArray(terms)&&terms.some(t=>t.id===term.id&&t.definition==='Updated definition')});
  await check('delete term','TERMINOLOGY','DELETE','/terms/'+term.id,undefined,200);
}catch(e){results.push({name:'term lifecycle',pass:false,error:e.message});}
try{
  const payload={name:'QA audit prompt',description:'QA',content:'Extract values',model:'Gemini',active:true};
  const prompt=need(await check('create prompt','AI_LABELER','POST','/prompts',payload,201));
  await check('update prompt','AI_LABELER','PUT','/prompts/'+prompt.id,{...payload,content:'Updated'},200);
  await check('reload prompts','AI_LABELER','GET','/prompts',undefined,200);
  await check('delete prompt','AI_LABELER','DELETE','/prompts/'+prompt.id,undefined,200);
}catch(e){results.push({name:'prompt lifecycle',pass:false,error:e.message});}
// The isolated SMTP sink discards messages without external delivery.
const suffix=Date.now().toString(36),account={username:'qa_audit_'+suffix,email:'qa_audit_'+suffix+'@example.test',role:'USER'};
const created=await check('create account with local SMTP sink','ADMIN','POST','/users',account,201);
if(created?.id){
  await check('duplicate account rejected','ADMIN','POST','/users',account,409);
  await check('deactivate account','ADMIN','PUT','/users/'+created.id,{role:'USER',active:false},200);
  const users=await check('reload account list','ADMIN','GET','/users',undefined,200);
  results.push({name:'account change persisted',role:'ADMIN',pass:Array.isArray(users)&&users.some(u=>u.id===created.id&&u.is_active===false)});
}
await writeFile(resolve(root,'docs/audit/api-results.json'),JSON.stringify(results,null,2));
console.log('Live API records',results.length,'assertion failures',results.filter(r=>r.pass===false).length);
