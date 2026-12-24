// Invalid-input authorization sweep. Only use against the disposable audit backend.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD)throw Error('Isolated audit authorization required');
const base='http://127.0.0.1:18080/api',root=resolve(import.meta.dirname,'../..');
const roles={ADMIN:'qa_admin',MANAGER:'qa_manager',USER:'qa_user',MANUAL_LABELER:'qa_manual_labeler',
 AI_LABELER:'qa_ai_labeler',REVIEWER:'qa_reviewer',RESULT_ANALYST:'qa_result_analyst',TERMINOLOGY:'qa_terminology'};
const routes=[...(await readFile(resolve(root,'docs/audit/SYSTEM_AUDIT_INVENTORY.md'),'utf8')).matchAll(/^\| (POST|PUT|PATCH|DELETE) \| `\/api([^`]+)` \|/gm)];
const out=[];
async function send(jar,method,path,body){
 const headers={};if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
 if(method!=='GET'){headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN')||'');headers['Content-Type']='application/json';}
 const res=await fetch(base+path,{method,headers,body:method==='GET'?undefined:JSON.stringify(body??{}),signal:AbortSignal.timeout(15000)});
 for(const c of res.headers.getSetCookie()){const p=c.split(';',1)[0],i=p.indexOf('=');if(i>0)jar.set(p.slice(0,i),p.slice(i+1));}
 await res.arrayBuffer();return res.status;
}
for(const [role,username] of Object.entries(roles)){
 const jar=new Map();await send(jar,'GET','/auth/csrf');
 const login=await send(jar,'POST','/auth/login',{username,password:process.env.AUDIT_PASSWORD});
 if(login!==200)throw Error('Login failed for '+role+': '+login);
 for(const [,method,template] of routes){
   if(template.startsWith('/auth/')||template.startsWith('/qa/'))continue;
   const path=template.replace(/\{([^}]+)\}/g,(_,k)=>k==='jobId'?'00000000-0000-4000-8000-000000000001':k==='role'?'ADMIN':k==='fieldKey'?'REVENUE':'999999');
   try{out.push({role,method,template,status:await send(jar,method,path,{})});}
   catch(e){out.push({role,method,template,status:0,error:e.message});}
 }
}
await writeFile(resolve(import.meta.dirname,'mutation-results.json'),JSON.stringify(out,null,2));
console.log('Invalid input observations',out.length,'server errors',out.filter(x=>x.status>=500||x.status===0).length,'2xx',out.filter(x=>x.status>=200&&x.status<300).length);
