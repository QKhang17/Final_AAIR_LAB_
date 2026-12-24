// Valid permission and password round trips in the disposable audit environment.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD)throw Error('Isolated audit required');
const base='http://127.0.0.1:18080/api',out=[];
async function call(jar,method,path,body,expected=200){
 if(!jar.has('XSRF-TOKEN')&&method!=='GET')await call(jar,'GET','/auth/csrf');
 const headers={};if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
 if(method!=='GET'){headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN')||'');if(!(body instanceof FormData))headers['Content-Type']='application/json';}
 const r=await fetch(base+path,{method,headers,body:body instanceof FormData?body:body===undefined?undefined:JSON.stringify(body)});
 for(const c of r.headers.getSetCookie()){const p=c.split(';',1)[0],i=p.indexOf('=');if(i>0)jar.set(p.slice(0,i),p.slice(i+1));}
 const data=await r.json().catch(()=>null);const pass=r.status===expected;
 out.push({method,path,status:r.status,expected,pass});if(!pass)throw Error(method+' '+path+' '+r.status);return data?.data??data;
}
async function login(username){const jar=new Map();const data=await call(jar,'POST','/auth/login',{username,password:process.env.AUDIT_PASSWORD});return [jar,data.user];}
try{
 const [admin]=await login('qa_admin'),[manager,managerUser]=await login('qa_manager'),[user]=await login('qa_user');
 const perms=await call(admin,'GET','/permissions?role=MANAGER');
 const feature=perms.features.find(f=>f.key==='DOCUMENTS');const original=feature.actions.READ;
 try{
  await call(admin,'PUT','/permissions/MANAGER',{permissions:[{feature:'DOCUMENTS',action:'READ',enabled:false}]});
  await call(manager,'GET','/documents',undefined,403);
 }finally{await call(admin,'PUT','/permissions/MANAGER',{permissions:[{feature:'DOCUMENTS',action:'READ',enabled:original}]});}
 await call(manager,'GET','/documents');
 const personal=await call(admin,'GET','/permissions/users/'+managerUser.id);
 const inherited=personal.features.find(f=>f.key==='DOCUMENTS').actions.READ.overrideEnabled;
 try{
  await call(admin,'PUT','/permissions/users/'+managerUser.id,{permissions:[{feature:'DOCUMENTS',action:'READ',enabled:false}]});
  await call(manager,'GET','/documents',undefined,403);
 }finally{await call(admin,'PUT','/permissions/users/'+managerUser.id,{permissions:[{feature:'DOCUMENTS',action:'READ',enabled:inherited??null}]});}
 await call(manager,'GET','/documents');
 const next=randomBytes(16).toString('hex');
 await call(user,'PUT','/profile/password',{currentPassword:process.env.AUDIT_PASSWORD,newPassword:next});
 try{await call(new Map(),'POST','/auth/login',{username:'qa_user',password:next});}
 finally{await call(user,'PUT','/profile/password',{currentPassword:next,newPassword:process.env.AUDIT_PASSWORD});}
 await call(new Map(),'POST','/auth/login',{username:'qa_user',password:process.env.AUDIT_PASSWORD});
 const [ai,aiUser]=await login('qa_ai_labeler'),[,analyst]=await login('qa_result_analyst');
 const stream='BT /F1 12 Tf 72 720 Td (QA workflow) Tj ET';
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let pdf='%PDF-1.4\n';const offsets=[];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=Buffer.byteLength(pdf);pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 const form=new FormData();form.set('metadata',new Blob([JSON.stringify({title:'QA time tracking',documentType:'PDF'})],{type:'application/json'}),'metadata.json');form.set('file',new Blob([pdf],{type:'application/pdf'}),'audit.pdf');
 const doc=await call(manager,'POST','/documents',form,201);let session;
 const sessionDelete=personal.features.find(f=>f.key==='SESSIONS').actions.DELETE.overrideEnabled;
 const documentDelete=personal.features.find(f=>f.key==='DOCUMENTS').actions.DELETE.overrideEnabled;
 try{
  session=await call(manager,'POST','/sessions',{name:'QA tracking',sessionType:'AI',dueAt:new Date(Date.now()+86400000).toISOString().slice(0,19),documents:[doc.id],aiLabelerId:aiUser.id,analystId:analyst.id,assistanceMode:'AI_ASSISTED'},201);
  await call(manager,'PUT','/sessions/'+session.id+'/members',{userIds:[aiUser.id,analyst.id]},409);
  const tasks=await call(manager,'GET','/tasks?sessionId='+session.id);
  const entry=await call(ai,'POST','/work-time/start',{taskId:tasks[0].id},201);
  await call(ai,'POST','/work-time/'+entry.id+'/heartbeat');
  await call(ai,'POST','/work-time/'+entry.id+'/stop',{reason:'MANUAL'});
 }finally{
  await call(admin,'PUT','/permissions/users/'+managerUser.id,{permissions:[{feature:'SESSIONS',action:'DELETE',enabled:true},{feature:'DOCUMENTS',action:'DELETE',enabled:true}]});
  try{if(session)await call(manager,'DELETE','/sessions/'+session.id);await call(manager,'DELETE','/documents/'+doc.id);}
  finally{await call(admin,'PUT','/permissions/users/'+managerUser.id,{permissions:[{feature:'SESSIONS',action:'DELETE',enabled:sessionDelete??null},{feature:'DOCUMENTS',action:'DELETE',enabled:documentDelete??null}]});}
 }
}finally{await writeFile(resolve(import.meta.dirname,'permissions-workflow-results.json'),JSON.stringify(out,null,2));console.log('Permission/password checks',out.length,'failures',out.filter(x=>!x.pass).length);}
