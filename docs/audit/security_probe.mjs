// Security probes for the disposable audit instance only.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD)throw Error('Isolated audit only');
const base='http://127.0.0.1:18080/api', out=[], password=process.env.AUDIT_PASSWORD;
async function request(method,path,jar,body,csrf=true){
  const headers={};if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
  if(csrf&&method!=='GET'&&jar.has('XSRF-TOKEN'))headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN'));
  if(body!==undefined&&!(body instanceof FormData))headers['Content-Type']='application/json';
  const res=await fetch(base+path,{method,headers,body:body===undefined?undefined:body instanceof FormData?body:JSON.stringify(body)});
  const cookies=res.headers.getSetCookie();
  for(const c of cookies){const pair=c.split(';',1)[0],i=pair.indexOf('=');if(i>0)jar.set(pair.slice(0,i),pair.slice(i+1));}
  await res.arrayBuffer();return {status:res.status,cookies};
}
function record(name,status,expected){out.push({name,status,expected,pass:Array.isArray(expected)?expected.includes(status):status===expected});}
const guest=new Map();
record('guest GET protected', (await request('GET','/users',guest)).status,401);
await request('GET','/auth/csrf',guest);
record('CSRF missing on login',(await request('POST','/auth/login',guest,{username:'qa_user',password},false)).status,403);
const user=new Map();await request('GET','/auth/csrf',user);
let login=await request('POST','/auth/login',user,{username:'qa_user',password});
record('user login',login.status,200);
out.push({name:'access cookie flags',pass:login.cookies.some(c=>c.startsWith('AAIR_ACCESS=')&&/HttpOnly/i.test(c)&&/SameSite=Lax/i.test(c)),
  secureFlag:login.cookies.some(c=>c.startsWith('AAIR_ACCESS=')&&/;\s*Secure/i.test(c))});
record('low role permission update',(await request('PUT','/permissions/ADMIN',user,{permissions:[]})).status,403);
record('low role account update',(await request('PUT','/users/1',user,{role:'USER',active:false})).status,403);
record('CSRF missing on protected write',(await request('POST','/auth/logout',user,undefined,false)).status,403);
const stolen=new Map(user);
record('logout',(await request('POST','/auth/logout',user)).status,204);
record('revoked cookie rejected',(await request('GET','/auth/me',stolen)).status,401);
const manager=new Map();await request('GET','/auth/csrf',manager);
record('manager login',(await request('POST','/auth/login',manager,{username:'qa_manager',password})).status,200);
const invalid=new FormData();invalid.set('metadata',new Blob([JSON.stringify({title:'qa_invalid',documentType:'PDF'})],{type:'application/json'}),'metadata.json');
invalid.set('file',new Blob(['not a PDF'],{type:'application/pdf'}),'fake.pdf');
record('invalid PDF magic',(await request('POST','/documents',manager,invalid)).status,400);
const attempts=[];
for(let i=0;i<65;i++){
  const r=await request('POST','/auth/login',manager,{username:'qa_manager',password});
  attempts.push(r.status);if(r.status===429)break;
}
out.push({name:'valid logins before IP throttle',statuses:attempts.reduce((m,s)=>(m[s]=(m[s]||0)+1,m),{}),
  pass:!attempts.includes(429),expected:'successful logins should not exhaust a failed-attempt limit'});
await writeFile(resolve(import.meta.dirname,'security-results.json'),JSON.stringify(out,null,2));
console.log('Security probes',out.length,'failures',out.filter(x=>!x.pass).length);
