// Cross-role workflow on the isolated PostgreSQL instance. AI outputs are fixtures.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
if(process.env.AUDIT_ISOLATED!=='yes'||!process.env.AUDIT_PASSWORD)throw Error('Isolated audit only');
const base='http://127.0.0.1:18080/api',root=resolve(import.meta.dirname,'../..'), out=[], jars={};
async function call(role,method,path,body,expected=200,form){
  const jar=jars[role]??=new Map(), headers={};
  if(!['GET','HEAD'].includes(method)&&!jar.has('XSRF-TOKEN'))await call(role,'GET','/auth/csrf');
  if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');
  if(!['GET','HEAD'].includes(method))headers['X-XSRF-TOKEN']=decodeURIComponent(jar.get('XSRF-TOKEN')||'');
  if(body!==undefined)headers['Content-Type']='application/json';
  const res=await fetch(base+path,{method,headers,body:form??(body===undefined?undefined:JSON.stringify(body))});
  for(const c of res.headers.getSetCookie()){const pair=c.split(';',1)[0],i=pair.indexOf('=');if(i>0)jar.set(pair.slice(0,i),pair.slice(i+1));}
  const text=await res.text();let json;try{json=JSON.parse(text)}catch{}
  const pass=Array.isArray(expected)?expected.includes(res.status):res.status===expected;
  out.push({role,method,path,status:res.status,expected,pass});
  if(!pass)throw Error(method+' '+path+' returned '+res.status);
  return json?.data??json??text;
}
function pdf(){
  const stream='BT /F1 12 Tf 72 720 Td (QA financial report 2025 Revenue 125000) Tj ET';
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
  let s='%PDF-1.4\n',offs=[0];objs.forEach((o,i)=>{offs.push(Buffer.byteLength(s));s+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const x=Buffer.byteLength(s);s+='xref\n0 6\n0000000000 65535 f \n'+offs.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
  return Buffer.from(s+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n');
}
const roles={MANAGER:'qa_manager',M1:'qa_manual_labeler',M2:'qa_manual_2',REVIEWER:'qa_reviewer',
  AI:'qa_ai_labeler',ANALYST:'qa_result_analyst',USER:'qa_user'};
const ids={};
const labels=Object.entries({company_name:'QA Company',industry:'Manufacturing',report_period:'Q1',report_year:'2025',revenue:'125000'})
  .map(([labelName,labelValue])=>({labelName,labelValue,sourcePage:1,confidence:1}));
function fixtureSql(sql){
  // This binary is pinned to the disposable cluster, never the default PostgreSQL port.
  execFileSync('C:/Program Files/PostgreSQL/18/bin/psql.exe',['-h','127.0.0.1','-p','55439','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],
    {input:sql,stdio:['pipe','pipe','pipe']});
}
try{
  await call('ADMIN','POST','/auth/login',{username:'qa_admin',password:process.env.AUDIT_PASSWORD});
  await call('ADMIN','POST','/qa/cleanup');
  for(const [role,username] of Object.entries(roles)){
    const data=await call(role,'POST','/auth/login',{username,password:process.env.AUDIT_PASSWORD});ids[role]=data.user.id;
  }
  const form=new FormData();form.set('metadata',new Blob([JSON.stringify({title:'qa_e2e_audit_report',documentType:'PDF'})],{type:'application/json'}),'metadata.json');
  form.set('file',new Blob([pdf()],{type:'application/pdf'}),'qa_e2e_audit.pdf');
  const doc=await call('MANAGER','POST','/documents',undefined,201,form);
  await call('MANAGER','PUT','/documents/'+doc.id,{title:'qa_e2e_audit_report_updated',documentType:'PDF'});
  const file=await call('MANAGER','GET','/documents/'+doc.id+'/file');
  out.push({role:'MANAGER',name:'PDF persisted and downloaded',pass:typeof file==='string'&&file.startsWith('%PDF')});
  await call('USER','GET','/documents/'+doc.id+'/file',undefined,[403,404]);
  await call('MANAGER','GET','/documents/page?page=0&size=1&search=qa_e2e_audit');
  await call('MANAGER','GET','/documents/page?page=-1&size=0',undefined,400);
  const due=new Date(Date.now()+3*86400000).toISOString().slice(0,19);
  const manual=await call('MANAGER','POST','/sessions',{name:'qa_e2e_audit_manual',sessionType:'MANUAL',dueAt:due,
    documents:[doc.id],manualLabelerIds:[ids.M1,ids.M2],reviewerId:ids.REVIEWER,assistanceMode:'NONE'},201);
  const ai=await call('MANAGER','POST','/sessions',{name:'qa_e2e_audit_ai',sessionType:'AI',dueAt:due,
    documents:[doc.id],aiLabelerId:ids.AI,analystId:ids.ANALYST,assistanceMode:'AI_ASSISTED'},201);
  out.push({role:'MANAGER',name:'session starts active',pass:manual.status==='ACTIVE'&&ai.status==='ACTIVE'});
  await call('MANAGER','PATCH','/sessions/'+manual.id+'/status',{status:'ACTIVE'},409);
  await call('MANAGER','GET','/sessions/page?page=0&size=10&search=qa_e2e_audit');
  const jobs=await call('MANAGER','GET','/sessions/'+manual.id+'/manual-ai');
  out.push({role:'MANAGER',name:'manual AI job created',pass:Array.isArray(jobs)&&jobs.length===1});
  const tasks=await call('MANAGER','GET','/tasks?sessionId='+manual.id);
  const t1=tasks.find(t=>Number(t.assigned_to)===ids.M1), t2=tasks.find(t=>Number(t.assigned_to)===ids.M2);
  if(!t1||!t2)throw Error('Manual assignments missing');
  await call('M1','POST','/tasks/'+t1.id+'/start',undefined,409);
  // Simulate a completed external provider job for downstream-only verification.
  const fixture=labels.map(l=>({indicator_name:l.labelName,indicator_value:l.labelValue,source_page:1}));
  const escaped=JSON.stringify(fixture).replaceAll("'","''");
  fixtureSql('UPDATE manual_session_ai_jobs SET status=\'COMPLETED\', result_labels=\''+escaped+
    '\'::jsonb, result_model=\'AUDIT_FIXTURE\', error_message=NULL WHERE session_id='+Number(manual.id)+' AND document_id='+Number(doc.id)+';');
  out.push({name:'external AI replaced by database fixture',fixture:true});
  await call('M1','GET','/tasks/'+t2.id,undefined,403);
  for(const [role,t,values] of [['M1',t1,labels],['M2',t2,labels.map(l=>l.labelName==='revenue'?{...l,labelValue:'126000'}:l)]]){
    await call(role,'POST','/tasks/'+t.id+'/start');
    const draft=await call(role,'PUT','/tasks/'+t.id+'/manual-draft',{revision:0,labels:values});
    const reopened=await call(role,'GET','/tasks/'+t.id);
    out.push({role,name:'draft restored',pass:Number(reopened.manual_draft?.revision)===Number(draft.revision)});
    await call(role,'PUT','/tasks/'+t.id+'/labels',{labels:values});
    const saved=await call(role,'GET','/tasks/'+t.id);
    out.push({role,name:'labels persisted',pass:saved.labels?.length===values.length});
    await call(role,'POST','/tasks/'+t.id+'/submit');
  }
  const review=await call('MANAGER','POST','/review-cases',{leftTaskId:t1.id,rightTaskId:t2.id,assignedTo:ids.REVIEWER,dueAt:due},201);
  const detail=await call('REVIEWER','GET','/review-cases/'+review.id);
  for(const field of detail.fields.filter(f=>f.comparisonType!=='EXACT')){
    await call('REVIEWER','PUT','/review-cases/'+review.id+'/fields/'+encodeURIComponent(field.fieldKey),
      {selectedSource:'RIGHT',finalValue:String(field.right.label_value),finalSourcePage:1,feedback:'QA audit'});
  }
  await call('REVIEWER','POST','/review-cases/'+review.id+'/complete');
  await call('M1','GET','/tasks/'+t1.id);
  const aiTasks=await call('MANAGER','GET','/tasks?sessionId='+ai.id), at=aiTasks.find(t=>t.task_type==='AI');
  if(!at)throw Error('AI assignment missing');
  const manualResult=await call('ANALYST','GET','/tasks/'+at.id+'/manual-results');
  out.push({role:'ANALYST',name:'reviewed manual result visible',pass:manualResult.state==='AVAILABLE'&&manualResult.labels.some(l=>l.label_value==='126000')});
  // No provider calls. Two fixture runs allow the analyst comparison UI/API to be tested.
  const run1=randomUUID(),run2=randomUUID(),aiUser=Number(ids.AI),taskId=Number(at.id),docId=Number(doc.id);
  fixtureSql('UPDATE ai_extraction_jobs SET status=\'COMPLETED\', error_message=NULL WHERE task_id='+taskId+';'+
    [run1,run2].map((run,i)=>'INSERT INTO ai_labeler_results(run_id,task_id,document_id,provider,model,indicator_name,indicator_value,source_page,created_by,created_by_username) VALUES (\''+run+'\','+taskId+','+docId+',\'Gemini\',\'AUDIT_FIXTURE\',\'revenue\',\''+(i?'126000':'125000')+'\',1,'+aiUser+',\'qa_ai_labeler\');').join(''));
  await call('AI','POST','/tasks/'+taskId+'/start');
  await call('AI','PUT','/tasks/'+taskId+'/labels',{labels});
  await call('AI','POST','/tasks/'+taskId+'/submit');
  await call('ANALYST','GET','/tasks/'+taskId+'/ai-results');
  await call('ANALYST','PUT','/analysis/tasks/'+taskId+'/fields/REVENUE',{note:'QA comparison',redoConfirmed:false});
  await call('ANALYST','POST','/analysis/complete',{sessionId:ai.id});
  await call('MANAGER','GET','/session-completion?sessionId='+manual.id,undefined,403);
  await call('MANAGER','PATCH','/sessions/'+manual.id+'/status',{status:'CLOSED'});
  await call('MANAGER','GET','/sessions');
}catch(e){out.push({name:'workflow stopped',pass:false,error:e.message});}
await writeFile(resolve(root,'docs/audit/cross-role-results.json'),JSON.stringify(out,null,2));
console.log('Cross-role records',out.length,'failures',out.filter(x=>x.pass===false).length);
