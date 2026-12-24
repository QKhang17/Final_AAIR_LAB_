import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const root=resolve(import.meta.dirname,'../mpa')
const read=file=>readFileSync(resolve(root,file),'utf8')
const roles={ADMIN:'Admin',MANAGER:'Manager',USER:'User/Basic',MANUAL_LABELER:'User/ManualLabeling',AI_LABELER:'User/AILabeling',REVIEWER:'User/ManualReview',RESULT_ANALYST:'User/ResultAnalysis',TERMINOLOGY:'User/Terminology'}
const fixedTime=new Date(2026,10,28,12,0,0).getTime()
const tasks=[
  {id:1,status:'PENDING',session_id:21,created_at:'2026-11-28T09:00:00',due_at:'2026-11-27T12:00:00'},
  {id:2,status:'IN_PROGRESS',session_id:'21',created_at:'2026-11-27T10:00:00',due_at:'2026-12-01T12:00:00'},
  {id:3,status:'SUBMITTED',session_id:22,created_at:'2026-11-28T10:00:00',due_at:'2026-11-27T12:00:00'},
  {id:4,status:'APPROVED',session_id:22,created_at:'2026-10-01T10:00:00',updated_at:'2026-11-28T11:00:00',due_at:'2026-11-27T12:00:00'},
  {id:5,status:'REJECTED',session_id:23,created_at:'2026-11-28T11:00:00',due_at:'2026-11-27T12:00:00'},
  {id:6,status:'APPROVED',session_id:23,created_at:'2026-11-20T10:00:00',due_at:'2026-11-27T12:00:00'},
].map(row=>({...row,document_title:`Report ${row.id}`,session_name:`Session ${row.session_id}`,task_type:'AI',assignee:'labeler.one',labels:[]}))
const terms=[
  {id:41,term:'Revenue',status:'ACTIVE',category:'Performance',updated_at:'2026-11-28T10:00:00'},
  {id:42,term:'Equity',status:'INACTIVE',category:'Position',updated_at:'2026-11-20T10:00:00'},
  {id:43,term:'Profit',status:'ACTIVE',category:'Performance',created_at:'2026-11-25T10:00:00'},
  {id:44,term:'Future entry',status:'INACTIVE',category:'',updated_at:'2026-11-29T10:00:00'},
]
const audit=[
  {id:9,action:'LOGIN_FAILED',created_at:'2026-11-28T10:00:00'},
  {id:8,action:'LOCK',created_at:'2026-11-27T13:00:00'},
  {id:7,action:'LOGIN_FAILED',created_at:'2026-11-26T11:00:00'},
  {id:6,action:'CREATE',created_at:'2026-11-28T10:30:00'},
].map(row=>({...row,username:'operator',resource_type:'USER',resource_id:2}))
const settle=async()=>{for(let i=0;i<12;i++)await new Promise(resolve=>setImmediate(resolve))}

async function setup(role,overrides={},locale='en') {
  const file=`main/HTML/${roles[role]}/Dashboard.html`
  const dom=new JSDOM(read(file),{url:`http://localhost:5173/${file}`,runScripts:'outside-only'}),w=dom.window,calls=[],counts=new Map()
  const NativeDate=w.Date
  w.Date=class extends NativeDate {constructor(...args){super(...(args.length?args:[fixedTime]))}static now(){return fixedTime}}
  const fixtures={
    '/dashboard':role==='ADMIN'?{Unrelated:999,'Nhật ký':208,'Đang hoạt động':7,'Tài khoản':9}:role==='TERMINOLOGY'?{Categories:2,'In Use':2,Terms:4}:{Unrelated:999,'Đã duyệt':2,'Chờ duyệt':1,'Tác vụ':6},
    '/tasks':tasks,'/terms':terms,'/audit-logs':audit,'/statistics':{},
    '/review-cases':[{id:71,status:'PENDING'},{id:72,status:'IN_PROGRESS'},{id:73,status:'COMPLETED'}],
    ...overrides,
  }
  w.confirm=()=>true
  w.AAIR={guard:async()=>({id:11,role,username:'dashboard.tester'}),logout(){},request:async(path,options={})=>{
    calls.push({path,...options});const base=path.split('?')[0],key=Object.hasOwn(fixtures,path)?path:base
    const count=(counts.get(key)||0)+1;counts.set(key,count)
    if(Object.hasOwn(fixtures,key)){const value=fixtures[key];return typeof value==='function'?value(count,path):structuredClone(value)}
    if(/^\/tasks\/\d+$/.test(base))return {...tasks.find(task=>task.id===Number(base.split('/').pop())),labels:[]}
    throw new Error(`Unexpected dashboard request: ${path}`)
  }}
  if(locale==='vi') {
    w.localStorage.setItem('aair:language','vi')
    w.sessionStorage.setItem('aair_user',JSON.stringify({role,username:'dashboard.tester'}))
    w.eval(read('main/JavaScript/languageVi.js'))
    w.eval(read('main/JavaScript/language.js'))
  }
  if(read(file).includes('JavaScript/greeting.js'))w.eval(read('main/JavaScript/greeting.js'))
  if(['MANUAL_LABELER','AI_LABELER'].includes(role))w.eval(read('main/JavaScript/sessionHistory.js'))
  w.eval(read('main/JavaScript/workspaceShell.js'))
  if(role==='RESULT_ANALYST')w.eval(read('main/JavaScript/resultAnalysisDashboard.js'))
  if(role==='TERMINOLOGY')w.eval(read('main/JavaScript/terminologyDashboard.js'))
  await w.eval(read('main/JavaScript/workspace.js'));await settle()
  assert.equal(w.document.querySelector('.workspace-api-error'),null,'Dashboard must finish rendering')
  return {w,calls,counts,text:selector=>w.document.querySelector(selector)?.textContent.trim(),settle}
}
function cardValues(c,selector,value){return [...c.w.document.querySelectorAll(selector)].map(card=>card.querySelector(value).textContent.trim())}

test('Vietnamese greeting includes the username on every dashboard that shows one',async()=>{
  for(const [role,selector] of [
    ['ADMIN','[data-greeting]'],['MANAGER','[data-greeting]'],
    ['MANUAL_LABELER','[data-greeting]'],['AI_LABELER','[data-greeting]'],
    ['REVIEWER','[data-greeting]'],['RESULT_ANALYST','#analystTitle'],
    ['TERMINOLOGY','[data-greeting]'],
  ]) {
    const c=await setup(role,{},'vi')
    try {assert.equal(c.text(selector),'Chào buổi sáng, dashboard.tester',role)}
    finally {c.w.AAIRLanguage.destroy();c.w.close()}
  }
})

test('Admin cards use named API fields even when JSON order changes and limit alerts to 24 hours',async()=>{
  const c=await setup('ADMIN')
  try {
    assert.equal(c.text('[data-dashboard-metric="accounts"]'),'9')
    assert.equal(c.text('[data-dashboard-metric="activeAccounts"]'),'7')
    assert.equal(c.text('[data-dashboard-metric="auditEvents"]'),'208')
    assert.equal(c.text('[data-security-count]'),'2')
    assert.equal(c.text('.admin-security-card .admin-kpi-trend'),'Last 24 hours')
    const filter=c.w.document.querySelector('#adminAuditAction');filter.value='CREATE';filter.dispatchEvent(new c.w.Event('change'))
    assert.equal(c.w.document.querySelectorAll('tbody tr').length,1)
    assert.equal(c.text('[data-security-count]'),'2','Table search must not change the security total')
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.w.close()}
})

test('Admin checks later audit pages before reporting no security alerts',async()=>{
  const first=Array.from({length:100},(_,i)=>({id:200-i,action:'CREATE',created_at:'2026-11-28T10:00:00'}))
  const c=await setup('ADMIN',{'/audit-logs':first,'/audit-logs?page=1':[{id:100,action:'LOCK',created_at:'2026-11-27T14:00:00'},{id:99,action:'LOCK',created_at:'2026-11-26T10:00:00'}]})
  try {
    assert.equal(c.text('[data-security-count]'),'1')
    assert.ok(c.calls.some(call=>call.path==='/audit-logs?page=1'))
  } finally {c.w.close()}
})

test('Admin reports unavailable rather than zero when audit pagination fails',async()=>{
  const c=await setup('ADMIN',{'/audit-logs':Array.from({length:100},(_,id)=>({id,action:'CREATE',created_at:'2026-11-28T10:00:00'})),'/audit-logs?page=1':()=>{throw new Error('Page unavailable')}})
  try {assert.equal(c.text('[data-security-count]'),'—');assert.equal(c.text('.admin-security-state'),'Unavailable')}finally{c.w.close()}
})

test('Manager cards count all task states and refresh with new API data',async()=>{
  const c=await setup('MANAGER',{'/tasks':count=>structuredClone(count===1?tasks:[tasks[2]])})
  try {
    assert.deepEqual(['total','pending','approved','progress'].map(key=>c.text(`[data-manager-stat="${key}"]`)),['6','1','2','1'])
    assert.equal(c.text('[data-manager-stat="approved"] + .manager-kpi-sub strong'),'33% of total tasks')
    c.w.document.querySelector('#managerRefresh').click();await c.settle()
    assert.deepEqual(['total','pending','approved','progress'].map(key=>c.text(`[data-manager-stat="${key}"]`)),['1','1','0','0'])
  } finally {c.w.close()}
})

test('Manager Today uses the calendar day instead of a rolling 24-hour window',async()=>{
  const c=await setup('MANAGER')
  try {
    const filter=c.w.document.querySelector('#managerTimeFilter');filter.append(new c.w.Option('Today','today'));filter.value='today';filter.dispatchEvent(new c.w.Event('change'))
    assert.deepEqual(['total','pending','approved','progress'].map(key=>c.text(`[data-manager-stat="${key}"]`)),['3','1','0','0'])
  } finally {c.w.close()}
})

test('Basic User counts assigned work without adding editing actions',async()=>{
  const c=await setup('USER')
  try {assert.deepEqual(['userTotalTasks','userPendingTasks','userSubmittedTasks','userApprovedTasks'].map(id=>c.text(`#${id}`)),['6','3','1','2']);assert.equal(c.w.document.querySelectorAll('main button').length,0)}finally{c.w.close()}
})

test('Manual Labeler counts all assigned manual sessions',async()=>{
  const c=await setup('MANUAL_LABELER',{'/tasks':tasks.map(row=>({...row,task_type:'MANUAL'}))})
  try {
    assert.deepEqual(['assignedSessionsValue','pendingTasksValue','submittedTasksValue','completedTasksValue','overallProgressValue'].map(id=>c.text(`#${id}`)),['3','3','1','2','33%'])
    assert.equal(c.w.document.querySelector('#overallProgressBar').style.width,'33%')
    assert.equal(c.w.document.querySelectorAll('#manualSessionList tbody tr').length,3)
    assert.equal(c.w.document.querySelector('.task-dashboard-session'),null)
  } finally {c.w.close()}
})

test('Manual Labeler with approved work does not claim there are no assigned tasks',async()=>{
  const c=await setup('MANUAL_LABELER',{'/tasks':[tasks[3],tasks[5]].map(row=>({...row,task_type:'MANUAL'}))})
  try {assert.equal(c.text('#overallProgressValue'),'100%');assert.equal(c.text('#manualWorkList'),'No work needs your attention.')}finally{c.w.close()}
})

test('Manual dashboard groups history, filters documents and excludes closed work',async()=>{
  const rows=[
    {id:11,document_id:1,document_title:'<img src=x>',session_id:1,session_name:'<script>bad</script>',session_status:'CLOSED',session_started_at:'2026-11-01T09:00:00',status:'REJECTED',task_type:'MANUAL'},
    {id:12,document_id:2,document_title:'Report B',session_id:2,session_name:'Current',session_status:'ACTIVE',session_started_at:'2026-12-01T09:00:00',status:'IN_PROGRESS',task_type:'MANUAL',last_activity_at:'2026-12-03T09:00:00'},
    {id:13,document_id:3,document_title:'Report C',session_id:2,session_name:'Current',session_status:'ACTIVE',session_started_at:'2026-12-01T09:00:00',status:'SUBMITTED',task_type:'MANUAL'},
    {id:14,document_id:4,document_title:'Report D',session_id:2,session_name:'Current',session_status:'ACTIVE',session_started_at:'2026-12-01T09:00:00',status:'PENDING',task_type:'AI'},
  ]
  const c=await setup('MANUAL_LABELER',{'/tasks':rows})
  try {
    const d=c.w.document, dialog=d.querySelector('#manualSessionDialog')
    dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false;dialog.dispatchEvent(new c.w.Event('close'))}
    assert.deepEqual([...d.querySelectorAll('#manualWorkList tbody a')].map(a=>a.getAttribute('href')),['Task.html?id=12'])
    assert.deepEqual([...d.querySelectorAll('#manualSessionList tbody tr td:first-child')].map(n=>n.textContent),['Current','<script>bad</script>'])
    assert.equal(d.querySelector('#manualSessionList script'),null)
    const opener=d.querySelector('#manualSessionList button');opener.click()
    assert.equal(dialog.open,true);assert.equal(d.querySelector('#manualSessionTitle').textContent,'Session: Current')
    const filter=key=>d.querySelector(`[data-filter="${key}"]`).click()
    filter('SUBMITTED');assert.equal(d.querySelector('[data-history-documents] tbody a').getAttribute('href'),'Task.html?id=13')
    filter('IN_PROGRESS');assert.equal(d.querySelector('[data-history-documents] tbody a').getAttribute('href'),'Task.html?id=12')
    assert.equal(d.querySelector('[data-history-documents] tbody a').textContent,'Continue')
    assert.equal(d.querySelector('[data-history-filters] [data-filter="IN_PROGRESS"]').getAttribute('aria-pressed'),'true')
    d.querySelector('[data-close-history]').click();assert.equal(dialog.open,false)
    assert.equal(d.activeElement,opener)
  } finally {c.w.close()}
})

test('History reflects saved work, rejection reasons and status-specific actions',async()=>{
  const rows=[
    {id:21,document_id:1,document_title:'Saved',session_id:4,session_name:'Report',session_status:'ACTIVE',assignee:'labeler',status:'PENDING',has_saved_work:true,task_type:'MANUAL',last_activity_at:'2026-12-01T09:00:00'},
    {id:22,document_id:2,document_title:'Returned',session_id:4,session_name:'Report',session_status:'ACTIVE',status:'REJECTED',rejection_reason:'<b>Check source</b>',task_type:'MANUAL'},
    {id:23,document_id:3,document_title:'New',session_id:4,session_name:'Report',session_status:'ACTIVE',status:'PENDING',task_type:'MANUAL'},
    {id:24,document_id:4,document_title:'Done',session_id:5,session_name:'Closed',session_status:'CLOSED',status:'APPROVED',task_type:'MANUAL'},
  ]
  const c=await setup('MANUAL_LABELER',{'/tasks':rows})
  try {
    const d=c.w.document, dialog=d.querySelector('#manualSessionDialog')
    dialog.showModal=function(){this.open=true}
    const buttons=[...d.querySelectorAll('#manualSessionList button')]
    buttons.find(b=>b.closest('tr').textContent.includes('Report')).click()
    assert.equal(dialog.querySelector('progress').max,3)
    assert.ok(dialog.textContent.includes('labeler'))
    assert.equal(dialog.querySelector('[data-filter="IN_PROGRESS"]').textContent,'In progress 1')
    assert.equal(dialog.querySelector('[data-filter="APPROVED"]').classList.contains('is-zero'),true)
    dialog.querySelector('[data-filter="REJECTED"]').click()
    assert.equal(dialog.querySelector('[data-history-documents] a').textContent,'Revise')
    assert.ok(dialog.querySelector('.manual-rejection-reason').textContent.includes('<b>Check source</b>'))
    assert.equal(dialog.querySelector('.manual-rejection-reason b'),null)
    dialog.querySelector('[data-filter="PENDING"]').click()
    assert.equal(dialog.querySelector('[data-history-documents] a').textContent,'Start')
    assert.ok(dialog.querySelector('[data-history-documents]').textContent.includes('Not edited yet'))
  } finally {c.w.close()}
})

test('AI Labeler overview includes every assigned session and opens its document history',async()=>{
  const c=await setup('AI_LABELER')
  try {
    assert.deepEqual(['#assignedSessionsValue','#pendingTasksValue','#submittedTasksValue','#completedTasksValue'].map(c.text),['3','3','1','2'])
    const d=c.w.document
    assert.equal(d.querySelectorAll('#manualSessionList tbody tr').length,3)
    const dialog=d.querySelector('#manualSessionDialog')
    dialog.showModal=function(){this.open=true}
    d.querySelector('#manualSessionList button').click()
    assert.equal(dialog.open,true)
    assert.equal(dialog.querySelectorAll('[data-history-documents] tbody tr').length,2)
    assert.equal(c.calls.some(call=>call.method),false,'Viewing history must not start AI')
  } finally {c.w.close()}
})

test('Reviewer counts review cases instead of the two source tasks in each comparison',async()=>{
  const c=await setup('REVIEWER')
  try {
    assert.deepEqual(cardValues(c,'.review-dashboard-kpi','h3'),['2','1','1','—','—'])
    assert.deepEqual(cardValues(c,'.review-dashboard-kpi','p').slice(0,3),['Pending Reviews','Completed Reviews','Returned Tasks'])
    const range=[...c.w.document.querySelectorAll('button')].find(button=>button.textContent==='All Time');assert.ok(range?.disabled)
  } finally {c.w.close()}
})

test('Result Analyst counts the 30 creation dates consistently with API statistics and excludes rejected overdue work',async()=>{
  const c=await setup('RESULT_ANALYST')
  try {
    assert.deepEqual(['metricTotalTasks','metricSubmitted','metricApproved','metricOverdue'].map(id=>c.text(`#${id}`)),['5','1','1','2'])
    const request=c.calls.find(call=>call.path.startsWith('/statistics?'))
    assert.equal(new URL(request.path,'http://localhost').searchParams.get('from'),'2026-10-30T00:00:00')
    assert.equal(c.w.document.querySelector('#metricTotalTasks').parentElement.querySelector('p').textContent,'Total Tasks')
  } finally {c.w.close()}
})

test('Result Analyst excludes the prior calendar day, future dates and missing dates from a 30-day range',async()=>{
  const c=await setup('RESULT_ANALYST',{'/tasks':[
    {...tasks[0],created_at:'2026-10-30T00:00:00'},
    {...tasks[1],created_at:'2026-10-29T23:59:59'},
    {...tasks[2],created_at:'2026-11-28T13:00:00'},
    {...tasks[3],created_at:null,updated_at:'2026-11-28T10:00:00'},
  ]})
  try {assert.equal(c.text('#metricTotalTasks'),'1')}finally{c.w.close()}
})

test('Result Analyst dashboard uses statistics totals and exposes an all-time range',async()=>{
  const c=await setup('RESULT_ANALYST',{'/statistics':{
    statuses:[{status:'SUBMITTED',total:2},{status:'APPROVED',total:1}],
    overdueTasks:[{id:1}],
    userProductivity:[{username:'user04',completed_tasks:1,overdue_tasks:1}],
  }})
  try {
    assert.deepEqual(['metricTotalTasks','metricSubmitted','metricApproved','metricOverdue'].map(id=>c.text(`#${id}`)),['3','2','1','1'])
    assert.equal(c.w.document.querySelector('#analystRangeSelect option[value="all"]')?.textContent,'All time')
    assert.equal(c.text('#userProductivity'),'user0411')
  } finally {c.w.close()}
})

test('Terminology cards use summary keys and only past updates within seven days',async()=>{
  const c=await setup('TERMINOLOGY')
  try {
    assert.deepEqual(['terminologyTotalTerms','terminologyCategoryCount','terminologyUpdatedCount','terminologyInactiveCount'].map(id=>c.text(`#${id}`)),['4','2','2','2'])
    const select=c.w.document.querySelector('#dashboardRange');assert.equal(select.options.length,1);assert.equal(select.selectedOptions[0].textContent,'All Time')
  } finally {c.w.close()}
})

test('Result Analyst refresh failure clears stale numbers instead of reporting the previous totals',async()=>{
  const c=await setup('RESULT_ANALYST',{'/tasks':count=>{if(count>1)throw new Error('Tasks unavailable');return structuredClone(tasks)}})
  try {
    c.w.document.querySelector('#analystRefresh').click();await c.settle()
    assert.deepEqual(['metricTotalTasks','metricSubmitted','metricApproved','metricOverdue'].map(id=>c.text(`#${id}`)),['—','—','—','—'])
    assert.equal(c.w.document.querySelector('#overdueMetric').classList.contains('is-alert'),false)
  } finally {c.w.close()}
})

test('all eight dashboards show zero for empty data and no fabricated accuracy or time',async()=>{
  for(const role of Object.keys(roles)){
    const c=await setup(role,{'/dashboard':role==='ADMIN'?{'Tài khoản':0,'Đang hoạt động':0,'Nhật ký':0}:{Terms:0,Categories:0,'In Use':0},'/tasks':[],'/terms':[],'/audit-logs':[],'/review-cases':[]})
    try {
      const selectors={ADMIN:['[data-dashboard-metric="accounts"]','[data-dashboard-metric="activeAccounts"]','[data-dashboard-metric="auditEvents"]','[data-security-count]'],MANAGER:['[data-manager-stat="total"]'],USER:['#userTotalTasks'],MANUAL_LABELER:['#assignedSessionsValue','#pendingTasksValue','#submittedTasksValue','#completedTasksValue'],AI_LABELER:['#assignedSessionsValue','#pendingTasksValue','#submittedTasksValue','#completedTasksValue'],REVIEWER:['.review-dashboard-kpi h3'],RESULT_ANALYST:['#metricTotalTasks','#metricSubmitted','#metricApproved','#metricOverdue'],TERMINOLOGY:['#terminologyTotalTerms','#terminologyCategoryCount','#terminologyUpdatedCount','#terminologyInactiveCount']}
      selectors[role].forEach(selector=>assert.equal(c.text(selector),'0',`${role}: ${selector}`))
      if(role==='MANUAL_LABELER')assert.equal(c.text('#overallProgressValue'),'0%')
      if(role==='REVIEWER')assert.deepEqual(cardValues(c,'.review-dashboard-kpi','h3'),['0','0','0','—','—'])
    } finally {c.w.close()}
  }
})
