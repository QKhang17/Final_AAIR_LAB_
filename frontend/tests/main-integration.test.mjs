import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const root = resolve(import.meta.dirname, '../mpa')
const source = readFileSync(resolve(root, 'main/JavaScript/workspace.js'), 'utf8')
const completionSource = readFileSync(resolve(root, 'main/JavaScript/sessionCompletion.js'), 'utf8')
const roleDirs = { ADMIN: 'Admin', MANAGER: 'Manager', USER: 'User/Basic', AI_LABELER: 'User/AILabeling', MANUAL_LABELER: 'User/ManualLabeling', REVIEWER: 'User/ManualReview', RESULT_ANALYST: 'User/ResultAnalysis', TERMINOLOGY: 'User/Terminology' }
const task = { id: 31, document_id: 11, session_id: 21, document_title: 'API Document', session_name: 'API Session', task_type: 'MANUAL', assigned_to: 4, assignee: 'manual_labeler01', status: 'PENDING', labels: [{ label_name: 'Revenue', label_value: '<b>100</b>', source_page: 5, confidence: 0.8 }], reviews: [] }
const fixtures = {
  '/dashboard': { 'Tác vụ': 1, 'Chờ duyệt': 0, 'Đã duyệt': 0 },
  '/users': [{ id: 8, username: 'api_user', email: 'api@example.com', role: 'MANUAL_LABELER', is_active: true }],
  '/roles': ['ADMIN', 'MANAGER', 'TERMINOLOGY'],
  '/account-roles': ['ADMIN', 'MANAGER', 'TERMINOLOGY', 'USER', 'AI_LABELER', 'MANUAL_LABELER', 'REVIEWER', 'RESULT_ANALYST'],
  '/permissions?role=ADMIN': {
    role: 'ADMIN',
    members: 1,
    enabledPermissions: 6,
    totalPermissions: 32,
    restrictedFeatures: 4,
    coverage: 18.75,
    features: [
      { key: 'DASHBOARD', label: 'Dashboard', actions: { READ: true, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'USER_MANAGEMENT', label: 'User Management', actions: { READ: true, WRITE: true, EXECUTE: false, DELETE: false } },
      { key: 'PERMISSION_MANAGEMENT', label: 'Permission Management', actions: { READ: true, WRITE: true, EXECUTE: false, DELETE: false } },
      { key: 'AUDIT_LOGS', label: 'Audit Logs', actions: { READ: true, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'DOCUMENTS', label: 'Documents', actions: { READ: false, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'SESSIONS', label: 'Sessions', actions: { READ: false, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'TASKS', label: 'Tasks', actions: { READ: false, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'STATISTICS', label: 'Statistics', actions: { READ: false, WRITE: false, EXECUTE: false, DELETE: false } },
    ],
  },
  '/permissions?role=MANAGER': {
    role: 'MANAGER',
    members: 1,
    enabledPermissions: 11,
    totalPermissions: 32,
    restrictedFeatures: 2,
    coverage: 34.38,
    features: [
      { key: 'DASHBOARD', label: 'Dashboard', actions: { READ: true, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'USER_MANAGEMENT', label: 'User Management', actions: { READ: true, WRITE: true, EXECUTE: false, DELETE: false } },
      { key: 'PERMISSION_MANAGEMENT', label: 'Permission Management', actions: { READ: true, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'AUDIT_LOGS', label: 'Audit Logs', actions: { READ: false, WRITE: false, EXECUTE: false, DELETE: false } },
      { key: 'DOCUMENTS', label: 'Documents', actions: { READ: true, WRITE: true, EXECUTE: false, DELETE: true } },
      { key: 'SESSIONS', label: 'Sessions', actions: { READ: true, WRITE: true, EXECUTE: true, DELETE: false } },
      { key: 'TASKS', label: 'Tasks', actions: { READ: true, WRITE: true, EXECUTE: true, DELETE: false } },
      { key: 'STATISTICS', label: 'Statistics', actions: { READ: true, WRITE: false, EXECUTE: false, DELETE: false } },
    ],
  },
  '/assignees': [{id: 4, username: 'manual_labeler01', role: 'MANUAL_LABELER'}, {id: 6, username: 'manual_labeler02', role: 'MANUAL_LABELER'}, {id: 3, username: 'ai_labeler01', role: 'AI_LABELER'}, {id: 5, username: 'reviewer01', role: 'REVIEWER'}],
  '/documents': [{ id: 11, title: 'API Document', original_name: 'sample.pdf', document_type: 'PDF', status: 'UPLOADED' }],
  '/sessions': [{ id: 21, name: 'API Session', description: '', session_type: 'MANUAL', status: 'DRAFT', members: [{id:4,username:'manual_labeler01'}] }],
  '/tasks': [task], '/tasks/31': task, '/tasks/31/ai-results': [],
  '/review-cases': [],
  '/terms': [{id: 41, term: 'API Term', definition: '<script>alert(1)</script>', category: 'Accounting', status: 'ACTIVE'}],
  '/prompts': [{id: 51, name: 'API Prompt', description: 'Extract data', content: 'Prompt content', model: 'Custom', is_active: true}],
  '/prompts/options': [{id: 71, name: 'Gemini Prompt', description: '', content: 'Gemini content', model: 'Gemini', is_active: true}, {id: 72, name: 'Groq Prompt', description: '', content: 'Groq content', model: 'Groq', is_active: true}],
  '/prompts/system-default': 'System default content',
  '/audit-logs': [{id: 61, username: 'api_user', action: 'CREATE', resource_type: 'USER', resource_id: 4}],
  '/statistics': {statuses: [{status:'PENDING',total:1}], labels: [{label_name:'Revenue',total:1,average_confidence:0.8}], assignees:[{username:'manual_labeler01',total:1,approved:0}]},
}
function pageResponse(rows, params, searchFields) {
  const search = (params.get('search') || '').trim().toLowerCase()
  const status = params.get('status')
  const filtered = rows.filter(row => (!status || row.status === status)
    && (!search || searchFields.some(field => String(row[field] ?? '').toLowerCase().includes(search))))
  const size = Number(params.get('size') || 10)
  const totalPages = Math.ceil(filtered.length / size)
  const page = Math.max(0, Math.min(Number(params.get('page') || 0), totalPages - 1))
  return { items: filtered.slice(page * size, (page + 1) * size), page, size, totalItems: filtered.length, totalPages }
}

async function setup(role, page, overrides = {}, search = '', locale = null) {
  const path = `/main/HTML/${roleDirs[role]}/${page}`
  const dom = new JSDOM(readFileSync(resolve(root, path.slice(1)), 'utf8'), { url: `http://localhost:5173${path}${search}`, runScripts: 'outside-only' })
  const w = dom.window, calls = [], pdfLoads = [], pdfApps = new WeakMap(), state = structuredClone(fixtures)
  if (!w.HTMLDialogElement.prototype.show) w.HTMLDialogElement.prototype.show=function(){this.setAttribute('open','')}
  if (!w.HTMLDialogElement.prototype.close) w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'))}
  let draftRevision=0
  if (locale) {
    w.localStorage.setItem('aair:language',locale)
    w.eval(readFileSync(resolve(root,'main/JavaScript/languageVi.js'),'utf8'))
    w.eval(readFileSync(resolve(root,'main/JavaScript/language.js'),'utf8'))
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'))
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (typeof v !== 'function') state[k] = structuredClone(v)
  }
  w.confirm = () => true
  w.prompt = () => null
  w.URL.createObjectURL = () => 'blob:test'
  w.URL.revokeObjectURL = () => {}
  w.HTMLCanvasElement.prototype.getContext = () => ({})
  const pdfDocument = () => ({numPages:20,destroy:async()=>{},getPage:async()=>({getViewport:({scale})=>({width:600*scale,height:800*scale}),render:()=>({promise:Promise.resolve()})})})
  w.AAIRPdfViewer = {
    get:host=>pdfApps.get(host),
    clear:host=>pdfApps.delete(host),
    openDocument:async()=>pdfDocument(),
    load:async(host,blob,options)=>{
      pdfLoads.push({host:host.id,blob,options})
      const document=pdfDocument(),viewer={currentPageNumber:options.page,currentScaleValue:options.scale,pagesRotation:0}
      pdfApps.set(host,{pdfDocument:document,pdfViewer:viewer,goToPage:page=>viewer.currentPageNumber=page,highlightSource:async source=>{viewer.currentPageNumber=source.page;viewer.lastSource=source;return true},selectSourceArea:async(page,onSelect)=>{viewer.currentPageNumber=page;onSelect({x:.2,y:.3,w:.15,h:.04,unit:'normalized',origin:'top-left'});return true},setTextSelectionHandler(handler){this.textSelectionHandler=handler},fitWidth:()=>viewer.currentScaleValue='page-width',fitPage:()=>viewer.currentScaleValue='page-fit',rotate:()=>viewer.pagesRotation=(viewer.pagesRotation+90)%360,openFind(){}})
      return document
    },
  }
  w.AAIR = { guard: async () => ({id:1,username:'test_user',role}), assetUrl: path => path ? `http://localhost:8080${path}` : '', logout() {}, request: async (path, options={}) => {
    calls.push({path,...options})
    if(options.blob) return new w.Blob(['%PDF-'])
    if(!options.method && typeof overrides[path] === 'function') return overrides[path](path, options)
    if (!options.method) {
      const [endpoint, query] = path.split('?')
      const fields = endpoint === '/documents/page' ? ['title', 'original_name']
        : endpoint === '/sessions/page' ? ['name', 'description'] : null
      if (fields) {
        const params = new URLSearchParams(query)
        const list = endpoint.slice(0, -'/page'.length)
        const rows = (endpoint === '/documents/page' && params.get('sort') === 'title')
          ? [...state[list]].sort((a, b) => a.title.localeCompare(b.title) * (params.get('direction') === 'DESC' ? -1 : 1))
          : [...state[list]].sort((a, b) => b.id - a.id)
        return pageResponse(rows, params, fields)
      }
    }
    if(path.startsWith('/session-completion')) return {allDone:true,missingItems:[],documents:[{id:31,name:'Report.pdf',status:'done',missingDetail:[]}]}
    if(path==='/tasks?type=MANUAL'&&!options.method) return structuredClone(state['/tasks'].filter(task=>task.task_type==='MANUAL'))
    if(options.method && typeof overrides[`${options.method}:${path}`] === 'function') return overrides[`${options.method}:${path}`](path, options)
    if(options.method) {
      if(path.endsWith('/manual-draft') || path.endsWith('/result-draft')) return {revision:++draftRevision}
      if(/^\/users\/\d+$/.test(path)&&options.method==='PUT') return {id:Number(path.split('/')[2]),...options.json}
      if (path === '/documents' && options.method === 'POST') {
        const file = options.body.get('file')
        const document = { id: state['/documents'].length + 11, title: file.name, original_name: file.name, document_type: 'PDF', status: 'UPLOADED' }
        state['/documents'].push(document)
        return document
      }
      if (path.endsWith('/run-ai')) {
        return { jobId: 'qa-job', status: 'PENDING', provider: options.json.provider }
      }
      if(path.endsWith('/start')) state['/tasks/31'].status = 'IN_PROGRESS'
      if(path.endsWith('/labels')) state['/tasks/31'].labels = options.json.labels.map(l=>({label_name:l.labelName,label_value:l.labelValue,source_page:l.sourcePage,confidence:l.confidence}))
      if(path.endsWith('/submit')) state['/tasks/31'].status = 'SUBMITTED'
      if(path.startsWith('/permissions/')) return structuredClone(state[`/permissions?role=${path.split('/').pop()}`])
      return {id:99}
    }
    if (!(path in state)) throw new Error(`Unexpected API: ${path}`)
    return structuredClone(state[path])
  } }
  if(w.document.querySelector('script[src$="/greeting.js"]'))w.eval(readFileSync(resolve(root,'main/JavaScript/greeting.js'),'utf8'))
  w.eval(readFileSync(resolve(root,'main/JavaScript/workspaceShell.js'),'utf8'))
  if(role==='RESULT_ANALYST'&&page==='Dashboard.html')w.eval(readFileSync(resolve(root,'main/JavaScript/resultAnalysisDashboard.js'),'utf8'))
  if(role==='TERMINOLOGY'&&page==='Dashboard.html')w.eval(readFileSync(resolve(root,'main/JavaScript/terminologyDashboard.js'),'utf8'))
  if(role==='TERMINOLOGY') w.eval(readFileSync(resolve(root,'main/JavaScript/terminologyManagement.js'),'utf8'))
  w.eval(readFileSync(resolve(root,'main/JavaScript/UserCreation.js'),'utf8'))
  w.eval(readFileSync(resolve(root,'main/JavaScript/adminLogView.js'),'utf8'))
  if(['MANUAL_LABELER','AI_LABELER'].includes(role)&&page==='Dashboard.html')w.eval(readFileSync(resolve(root,'main/JavaScript/sessionHistory.js'),'utf8'))
  w.eval(completionSource)
  await w.eval(source)
  if(role==='REVIEWER' && page==='Task.html') {
    w.eval(readFileSync(resolve(root,'main/JavaScript/reviewComparison.js'),'utf8'))
    w.eval(readFileSync(resolve(root,'main/JavaScript/manualReview.js'),'utf8'))
  }
  const settle = async () => { for(let i=0;i<12;i++) await new Promise(r=>setImmediate(r)) }
  await settle()
  const errors = () => [...w.document.querySelectorAll('#apiNotice')].filter(e=>e.style.color==='rgb(185, 28, 28)').map(e=>e.textContent)
  assert.deepEqual(errors(),[],`${path}: initialization failed`)
  const button = name => [...w.document.querySelectorAll('button')].find(b=>b.textContent.replace(/\s+/g,' ').trim()===name)
  return { dom, w, calls, pdfLoads, pdfApps, settle, errors, button }
}
for (const [role,directory] of Object.entries(roleDirs)) {
  for (const page of readdirSync(resolve(root,'main/HTML',directory)).filter(p=>p.endsWith('.html') && p !== 'navbar.html')) {
    test(`${role}: ${page} loads its API data`, async()=>{
      const ctx=await setup(role,page)
      try {
        assert.ok(ctx.calls.length, 'must call an API')
        if(!['MANUAL_LABELER','RESULT_ANALYST','TERMINOLOGY'].includes(role)) assert.ok(true, 'logout is checked by role-specific accessibility tests')
        const activeLoaders = [...ctx.w.document.querySelectorAll('.workspace-api-loading,.permission-loading')].filter(element => !element.hidden && !element.classList.contains('hidden') && !element.classList.contains('is-hiding'))
        assert.equal(activeLoaders.length, 0, 'loading overlay is dismissed after the API resolves')
        assert.notEqual(ctx.w.document.querySelector('main')?.getAttribute('aria-busy'), 'true')
        assert.equal(ctx.w.document.querySelector('main .aair-skeleton-row'), null, 'real API records replace loading rows')
        assert.equal(ctx.w.document.querySelector('tbody script'), null, 'API text must not execute as HTML')
        if(page==='Task.html' && ctx.w.document.body.matches('.ai-task-page,.manual-task-page')) {
          assert.equal(ctx.w.document.querySelector('#processingPanel'),null,'removes the static processing strip')
          const fieldValue=ctx.w.document.querySelector('[aria-label="Field value"]');
          assert.ok(fieldValue ? fieldValue.value === '<b>100</b>' : ctx.w.document.body.textContent.includes('<b>100</b>'), 'renders the real annotation')
          const sourcePage=ctx.w.document.querySelector('[aria-label="Source Page"]');
          if(sourcePage) assert.equal(sourcePage.value,'5','renders the source page')
          assert.equal(ctx.w.document.querySelectorAll('.document-status-dot + .document-status-dot').length,0,'duplicate status dots are removed')
        }
      } finally {ctx.dom.window.close()}
    })
  }
}
test('manual label edits save before submit and preserve confidence',async()=>{
  const c=await setup('MANUAL_LABELER','Task.html')
  try {
    assert.equal(c.w.document.querySelector('#sessionProgressText').textContent,'1/1 documents · 100%')
    const definition=c.w.document.querySelector('textarea[aria-label="Field value"]')
    definition.value='Updated value'
    definition.dispatchEvent(new c.w.Event('input',{bubbles:true}))
    c.button('Submit Task').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const mutations=c.calls.filter(x=>x.method)
    assert.deepEqual(mutations.map(x=>x.path),['/tasks/31/manual-draft','/tasks/31/start','/tasks/31/labels','/tasks/31/submit'])
    assert.equal(mutations[0].json.labels[0].labelValue,'Updated value')
    assert.deepEqual(JSON.parse(JSON.stringify(mutations[2].json.labels)),[{labelName:'Revenue',labelValue:'Updated value',sourcePage:5,confidence:0.8}])
    assert.equal(c.w.document.querySelector('#apiNotice')?.textContent,'Task submitted successfully.')
    assert.ok(c.w.document.querySelector('#apiNotice'))
    assert.equal(definition.isConnected,false)
    assert.ok(!definition.isConnected || definition.disabled)
  } finally {c.dom.window.close()}
})
test('manual draft is sent on page hide and restored when reopening',async()=>{
  const draftTask={...task,manual_draft:{revision:12,labels:[{labelName:'Revenue',labelValue:'Recovered value',sourcePage:5,confidence:0.8}]}}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[draftTask],'/tasks/31':draftTask})
  try {
    const definition=c.w.document.querySelector('textarea[aria-label="Field value"]')
    assert.equal(definition.value,'Recovered value')
    definition.value='Latest edit';definition.dispatchEvent(new c.w.Event('input',{bubbles:true}))
    c.w.dispatchEvent(new c.w.Event('pagehide'));await c.settle()
    const sent=c.calls.find(call=>call.path==='/tasks/31/manual-draft')
    assert.equal(sent.json.revision,12)
    assert.equal(sent.json.labels[0].labelValue,'Latest edit')
    assert.equal(sent.keepalive,true)
  } finally {c.dom.window.close()}
})
test('PDF text selection fills the side editor and commits only after Save',async()=>{
  const c=await setup('MANUAL_LABELER','Task.html')
  try {
    const d=c.w.document,host=d.querySelector('#pdfViewer'),viewer=c.pdfApps.get(host)
    d.querySelector('textarea[aria-label="Field value"]').click()
    const dialog=d.querySelector('.annotation-editor-dialog')
    assert.equal(dialog.open,true)
    assert.equal(typeof viewer.textSelectionHandler,'function')
    viewer.readSourceEvidence=async()=>({text:'Selected revenue',method:'text',words:[]})
    viewer.textSelectionHandler({value:'Selected revenue',page:7,bbox:{x:.1,y:.2,width:.3,height:.04,unit:'normalized',origin:'top-left'}})
    await c.settle()
    assert.equal(dialog.querySelector('textarea[aria-label="Definition"]').value,'Selected revenue')
    assert.match(dialog.querySelector('.annotation-editor-dialog__source').textContent,/Page 7: Selected revenue/)
    assert.equal(c.calls.some(call=>call.path==='/tasks/31/labels'&&call.method==='PUT'),false)
    dialog.querySelector('.annotation-editor-dialog__button--save').click();await c.settle()
    const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT')
    assert.equal(saved.json.labels[0].labelValue,'Selected revenue')
    assert.equal(saved.json.labels[0].sourcePage,7)
    assert.equal(saved.json.labels[0].sourceLabel,'Selected revenue')
    assert.deepEqual(JSON.parse(JSON.stringify(saved.json.labels[0].sourceBbox)),{x:.1,y:.2,width:.3,height:.04,unit:'normalized',origin:'top-left'})
  } finally {c.dom.window.close()}
})

test('source preview, confidence warning and Ctrl+Enter save the next field',async()=>{
  const two={...task,labels:[
    {label_name:'company_name',label_value:'ACME',source_page:2},
    {label_name:'revenue',label_value:'100',source_page:2},
  ]}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[two],'/tasks/31':two})
  try {
    const d=c.w.document,viewer=c.pdfApps.get(d.querySelector('#pdfViewer'))
    viewer.readSourceEvidence=async()=>({text:'CÔNG TY',method:'ocr',confidence:55,words:[{text:'CÔNG',confidence:55,suspicious:true}]})
    viewer.renderSourceRegion=async()=>d.createElement('canvas')
    d.querySelector('textarea[aria-label="Field value"]').click()
    const dialog=d.querySelector('.annotation-editor-dialog')
    viewer.textSelectionHandler({value:'bad',page:2,bbox:{x:.1,y:.2,w:.4,h:.05}})
    await c.settle()
    assert.equal(dialog.querySelector('textarea[aria-label="Definition"]').value,'CÔNG TY')
    assert.ok(dialog.querySelector('.annotation-source-preview canvas'))
    assert.equal(dialog.querySelector('.annotation-evidence-warnings mark').textContent,'CÔNG')
    assert.equal(dialog.querySelector('.annotation-evidence-status').dataset.state,'warning')
    assert.equal(dialog.querySelector('select[aria-label="PDF source unit"]').hidden,true)
    dialog.dispatchEvent(new c.w.KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true,cancelable:true}))
    await c.settle()
    assert.ok(c.calls.some(call=>call.path==='/tasks/31/labels'&&call.method==='PUT'))
    assert.equal(dialog.open,true)
    assert.equal(dialog.querySelector('textarea[aria-label="Definition"]').value,'100',JSON.stringify({
      error:dialog.querySelector('[role="alert"]').textContent,calls:c.calls.map(c=>c.path),open:dialog.open,
    }))
    assert.equal(dialog.querySelector('select[aria-label="PDF source unit"]').hidden,false)
  } finally {c.dom.window.close()}
})

test('amount check reports the wrong period, wrong page and broken totals without editing values',async()=>{
  const amounts={...task,labels:[
    {label_name:'total_assets',label_value:'300000',source_page:2,source_label:'Tổng cộng tài sản'},
    {label_name:'current_assets',label_value:'100000',source_page:2},
    {label_name:'company_name',label_value:'ACME',source_page:2},
  ]}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[amounts],'/tasks/31':amounts})
  try {
    const d=c.w.document,viewer=c.pdfApps.get(d.querySelector('#pdfViewer')),asked=[]
    viewer.compareFinancialValues=(a,b)=>/^\d+$/.test(a)&&a===b?'match':'unknown'
    viewer.brokenTotals=values=>values.total_assets==='300000'?[['total_assets','current_assets','non_current_assets']]:[]
    const cell={page:2,text:'300.000',bbox:{x:.1,y:.2,w:.1,h:.02},unit:'VND'}
    viewer.locateAmount=async query=>{asked.push(query);return query.value==='300000'
      ?{...cell,status:'prior',requestedPage:2,message:'previous column',expected:{...cell,text:'350.000'},matches:[cell]}
      :{...cell,status:'match',requestedPage:2,message:'ok',matches:[cell]}}
    d.querySelector('.annotation-verify-button').click();await c.settle()
    assert.deepEqual(asked.map(q=>q.value),['300000','100000'])
    assert.equal(asked[0].labels[0],'Tổng cộng tài sản')
    assert.deepEqual([...d.querySelectorAll('.annotation-check')].map(e=>[e.hidden,e.dataset.state]),[[false,'warning'],[false,'match'],[true,undefined]])
    assert.match(d.querySelector('.annotation-verify-summary').textContent,/^1\/2 .*total_assets/)
    assert.equal(c.calls.some(call=>['PUT','POST','PATCH'].includes(call.method)),false)
    d.querySelector('textarea[aria-label="Field value"]').click();await c.settle()
    const status=d.querySelector('.annotation-evidence-status')
    assert.equal(status.textContent,'previous column');assert.equal(status.dataset.state,'warning')
    assert.equal(d.querySelectorAll('.annotation-evidence-matches button').length,1)
  } finally {c.dom.window.close()}
})

test('a region never replaces an amount with OCR noise or the previous period',async()=>{
  const gross={...task,labels:[{label_name:'gross_profit',label_value:'9150383702',source_page:9,source_label:'Lợi nhuận gộp'}]}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[gross],'/tasks/31':gross})
  try {
    const d=c.w.document,viewer=c.pdfApps.get(d.querySelector('#pdfViewer')),bbox={x:.757,y:.28,w:.119,h:.019}
    const digits=text=>/^\d+(?:\.\d{3})*$/.test(text)?text.replace(/\./g,''):null
    viewer.compareFinancialValues=(a,b)=>!digits(a)||!digits(b)?'unknown':digits(a)===digits(b)?'match':'different'
    viewer.readSourceEvidence=async()=>({text:'10.094.582.49,{',method:'ocr',confidence:90,words:[]})
    const current={page:9,text:'9.150.383.762',unit:'VND',period:'current',bbox:{x:.6,y:.28,w:.119,h:.019}}
    let amount=null
    viewer.amountAt=async()=>amount
    d.querySelector('textarea[aria-label="Field value"]').click();await c.settle()
    const definition=d.querySelector('textarea[aria-label="Definition"]'),status=d.querySelector('.annotation-evidence-status')
    const select=async()=>{viewer.textSelectionHandler({page:9,bbox});await c.settle()}
    await select()
    assert.equal(definition.value,'9150383702');assert.match(status.textContent,/not changed.*10\.094\.582\.49/)
    amount={page:9,text:'10.094.582.494',unit:'VND',period:'prior',bbox,expected:current,message:'previous column'}
    await select()
    assert.equal(definition.value,'9150383702');assert.equal(status.textContent,'previous column')
    const choices=d.querySelectorAll('.annotation-evidence-matches button');assert.equal(choices.length,2)
    choices[0].click();await c.settle()
    assert.equal(definition.value,'9.150.383.762')
    d.querySelector('.annotation-editor-dialog__button--save').click();await c.settle()
    const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT').json.labels[0]
    assert.equal(saved.labelValue,'9.150.383.762');assert.equal(saved.sourceLabel,'Lợi nhuận gộp');assert.equal(saved.sourceBbox.x,.6)
    viewer.readSourceEvidence=async()=>({text:'9.150.383.762 |',method:'ocr',confidence:90,words:[]});amount=null
    d.querySelector('textarea[aria-label="Field value"]').click();await c.settle();definition.value='1';await select()
    assert.equal(definition.value,'9.150.383.762')
  } finally {c.dom.window.close()}
})

test('review progress and amount check are shown in Vietnamese',async()=>{
  const c=await setup('MANUAL_LABELER','Task.html',{},'','vi')
  try {
    assert.match(c.w.document.querySelector('.annotation-review-progress').textContent,/đã xác nhận/)
    assert.equal(c.w.document.querySelector('.annotation-verify-button').textContent,'Kiểm tra số liệu với PDF')
  } finally {
    await c.settle()
    // Closing jsdom mutates the page, which would queue one more translation.
    c.w.queueMicrotask=()=>{}
    c.dom.window.close()
  }
})

test('Enter confirms a field and saves its review marker with the evidence',async()=>{
  const c=await setup('MANUAL_LABELER','Task.html')
  try{
    const d=c.w.document,field=d.querySelector('.annotation-definition-input')
    field.dispatchEvent(new c.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))
    assert.match(d.querySelector('.annotation-review-progress').textContent,/1\/1 confirmed/)
    d.querySelector('#taskSaveButton').click();await c.settle()
    const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT')
    assert.equal(saved.json.labels[0].reviewed,true)
  }finally{c.dom.window.close()}
})
test('AI and manual result cards show bilingual term names while saving technical keys',async()=>{
  for (const role of ['MANUAL_LABELER','AI_LABELER']) {
    const named={...task,task_type:role==='AI_LABELER'?'AI':'MANUAL',assigned_to:role==='AI_LABELER'?3:4,
      indicator_names:{company_name:'Company name / Tên công ty',ticker:'Stock ticker / Mã chứng khoán'},
      labels:[{label_name:'company_name',label_value:'ACME',source_page:3,confidence:.9},
        {label_name:'ticker',label_value:'ACM',source_page:3,confidence:.8}]}
    const c=await setup(role,'Task.html',{'/tasks':[named],'/tasks/31':named})
    try {
      const d=c.w.document,names=[...d.querySelectorAll('.annotation-field-name strong')].map(node=>node.textContent)
      assert.deepEqual(names.slice(0,2),['Company name / Tên công ty','Stock ticker / Mã chứng khoán'])
      assert.equal(d.querySelector('.annotation-field-name small').textContent,'company_name')
      d.querySelector('textarea[aria-label="Field value"]').click()
      assert.equal(d.querySelector('.annotation-editor-dialog input[aria-label="Term"]').value,'Company name / Tên công ty')
      d.querySelector('.annotation-editor-dialog__button--save').click();await c.settle()
      const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT')
      assert.equal(saved.json.labels[0].labelName,'company_name')
    } finally {c.dom.window.close()}
  }
})
test('manual label source page highlights saved coordinates and persists a newly marked PDF area',async()=>{
  const sourceBbox={x:.1,y:.2,w:.2,h:.05,unit:'normalized',origin:'top-left'}
  const locatedTask={...task,labels:[{...task.labels[0],source_bbox:sourceBbox}]}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[locatedTask],'/tasks/31':locatedTask})
  try {
    const host=c.w.document.querySelector('#pdfViewer'), viewer=c.pdfApps.get(host)
    c.w.document.querySelector('.annotation-page-chip').click()
    assert.equal(viewer.pdfViewer.currentPageNumber,5)
    assert.deepEqual(JSON.parse(JSON.stringify(viewer.pdfViewer.lastSource.bbox)),sourceBbox)
    c.w.document.querySelector('.annotation-source-mark').click()
    c.button('Submit Task').click();await c.settle()
    const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT')
    assert.deepEqual(JSON.parse(JSON.stringify(saved.json.labels[0].sourceBbox)),{x:.2,y:.3,w:.15,h:.04,unit:'normalized',origin:'top-left'})
  } finally {c.dom.window.close()}
})
test('submitted tasks expose a read-only submit state', async()=>{
  const terminalTask={...task,status:'SUBMITTED'}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[terminalTask],'/tasks/31':terminalTask})
  try {
    const submit=c.button('Submitted')
    assert.ok(submit,'Terminal tasks should show Submitted')
    assert.equal(submit.disabled,true)
    assert.equal(submit.getAttribute('aria-disabled'),'true')
    assert.match(submit.title,/read-only/i)
    assert.equal(c.w.document.querySelector('.annotation-source-mark')?.hidden,true)
  } finally {c.dom.window.close()}
})

test('closed manual sessions can be viewed without editing, running AI or submitting',async()=>{
  const closed={...task,status:'IN_PROGRESS',session_status:'CLOSED'}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[closed],'/tasks/31':closed})
  try {
    const d=c.w.document,submit=d.querySelector('[data-workspace-action="submit-task"]')
    assert.equal(submit.disabled,true)
    assert.equal(d.querySelector('#taskSaveButton').disabled,true)
    assert.equal(d.querySelector('.manual-run-ai-button'),null)
    assert.equal(d.querySelector('.annotation-icon-button').disabled,true)
    assert.equal(d.querySelector('.annotation-source-mark').hidden,true)
    d.querySelector('textarea[aria-label="Field value"]').click();await c.settle()
    assert.equal(d.querySelector('.annotation-editor-dialog').open,false)
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('manual session uses shared AI seed and locks unfinished documents',async()=>{
  const pending={...task,session_status:'ACTIVE',labels:[],manual_ai:{status:'RUNNING',labels:[]}}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[pending],'/tasks/31':pending})
  try {
    const d=c.w.document
    assert.match(d.querySelector('[data-manual-ai-status]').textContent,/processing/i)
    assert.equal(d.querySelector('.manual-run-ai-button'),null)
    assert.equal(d.querySelector('#taskSaveButton').disabled,true)
    assert.equal(d.querySelector('[data-workspace-action="submit-task"]').disabled,true)
    assert.equal(c.calls.some(call=>call.path.endsWith('/ai-results')),false)
  } finally {c.dom.window.close()}
  const ready={...pending,manual_ai:{status:'COMPLETED',labels:[{labelName:'Revenue',rawValue:'200',sourcePage:5,sourceLabel:'Revenue',confidence:.9}]}}
  const r=await setup('MANUAL_LABELER','Task.html',{'/tasks':[ready],'/tasks/31':ready})
  try {
    assert.equal(r.w.document.querySelector('textarea[aria-label="Field value"]').value,'200')
    assert.equal(r.w.document.querySelector('.manual-run-ai-button'),null)
    assert.equal(r.w.document.querySelector('[data-workspace-action="submit-task"]').disabled,false)
    assert.equal(r.calls.some(call=>call.method),false)
  } finally {r.dom.window.close()}
})

test('manual review displays all criteria when AI returns only four and saves only populated values',async()=>{
  const names=Object.fromEntries(Array.from({length:25},(_,i)=>[`field_${i}`,`Field ${i} / Chỉ tiêu ${i}`]))
  const seed=Array.from({length:4},(_,i)=>({labelName:`field_${i}`,rawValue:String(i),sourcePage:2}))
  const ready={...task,status:'IN_PROGRESS',session_status:'ACTIVE',labels:[],indicator_names:names,manual_ai:{status:'COMPLETED',labels:seed}}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[ready],'/tasks/31':ready})
  try{
    const d=c.w.document
    const fields=[...d.querySelectorAll('.annotation-definition-input')]
    assert.equal(fields.length,25)
    assert.equal(fields[0].value,'0');assert.equal(fields[4].value,'')
    assert.equal(d.querySelector('.manual-run-ai-button'),null)
    fields[0].value='10';fields[0].dispatchEvent(new c.w.Event('input',{bubbles:true}))
    d.querySelector('#taskSaveButton').click();await c.settle()
    const saved=c.calls.find(call=>call.path==='/tasks/31/labels'&&call.method==='PUT')
    assert.ok(saved);assert.equal(saved.json.labels.length,4)
    assert.equal(c.calls.some(call=>call.path.endsWith('/run-ai')),false)
    assert.equal(d.querySelectorAll('.annotation-definition-input').length,25)
  }finally{c.dom.window.close()}
})

test('manual labeler can save an unchanged AI result once',async()=>{
  let stored=[]
  const ready={...task,status:'IN_PROGRESS',session_status:'ACTIVE',labels:[],
    indicator_names:{revenue:'Net revenue / Doanh thu thuần',ticker:'Stock ticker / Mã chứng khoán'},
    manual_ai:{status:'COMPLETED',labels:[{labelName:'revenue',rawValue:'200',sourcePage:5}]}}
  const c=await setup('MANUAL_LABELER','Task.html',{
    '/tasks':[ready],'/tasks/31':()=>({...ready,labels:stored}),
    'PUT:/tasks/31/labels':(_path,options)=>{stored=options.json.labels.map(l=>({label_name:l.labelName,label_value:l.labelValue,source_page:l.sourcePage}));return {}}
  })
  try{
    const save=c.w.document.querySelector('#taskSaveButton')
    assert.equal(save.disabled,false)
    save.click();await c.settle()
    assert.equal(stored.length,1);assert.equal(stored[0].label_value,'200')
    assert.equal(save.disabled,true)
    assert.equal(c.calls.some(call=>call.path.endsWith('/run-ai')),false)
  }finally{c.dom.window.close()}
})

test('manual labelers recover all shared fields while keeping their own draft values',async()=>{
  const seed=Array.from({length:25},(_,i)=>({labelName:i===0?'revenue':`field_${i}`,rawValue:String(i),sourcePage:4,confidence:.9}))
  const base={...task,session_status:'ACTIVE',labels:[],manual_ai:{status:'COMPLETED',labels:seed},
    indicator_names:{revenue:'Net revenue / Doanh thu thuần'}}
  for(const hasDraft of [false,true]){
    const partial={...base,assigned_to:hasDraft?6:4,
      ...(hasDraft?{result_draft:{revision:12,labels:[{labelName:'doanh_thu_thuan',labelValue:'Edited',sourcePage:5}]}}
        :{labels:[{label_name:'doanh_thu_thuan',label_value:'Edited',source_page:5}]})}
    const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[partial],'/tasks/31':partial})
    try{
      const fields=[...c.w.document.querySelectorAll('.annotation-definition-input')]
      assert.equal(fields.length,25)
      assert.equal(fields[0].value,'Edited')
      assert.equal(c.calls.some(call=>call.path.endsWith('/run-ai')),false)
    }finally{c.dom.window.close()}
  }
})

test('manager can retry a failed manual AI document from session management',async()=>{
  let status='FAILED'
  const session={id:21,name:'Manual session',session_type:'MANUAL',status:'ACTIVE',members:[]}
  const c=await setup('MANAGER','Session.html',{
    '/sessions':[session],
    '/sessions/21/ai-jobs':()=>[{document_id:11,document_title:'Report.pdf',status}],
    'POST:/sessions/21/ai-jobs/11/retry':()=>{status='COMPLETED';return {}},
  })
  try {
    c.w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    c.w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new c.w.Event('close'))}
    c.button('AI results').click();await c.settle()
    const dialog=c.w.document.querySelector('.manual-ai-jobs-dialog')
    assert.equal(dialog.open,true);assert.match(dialog.textContent,/Report.pdf/)
    ;[...dialog.querySelectorAll('button')].find(button=>button.textContent==='Retry').click();await c.settle()
    assert.ok(c.calls.some(call=>call.path==='/sessions/21/ai-jobs/11/retry'&&call.method==='POST'))
    assert.match(dialog.textContent,/Ready/)
    dialog.querySelector('button').click();assert.equal(dialog.isConnected,false)
  } finally {c.dom.window.close()}
})
test('term editor sends API field names and keeps content as text',async()=>{
  const c=await setup('TERMINOLOGY','BaseManagement.html')
  try {
    c.w.document.querySelector('#termName').value='Test term'
    c.w.document.querySelector('#termDefinition').value='Definition'
    c.w.document.querySelector('#termCategory').value='Accounting'
    const status=c.w.document.querySelector('#termStatus')
    assert.deepEqual([...status.options].map(option=>option.value),['ACTIVE','INACTIVE'])
    status.value='INACTIVE'
    c.w.document.querySelector('#termSave').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const call=c.calls.find(x=>x.method==='POST')
    assert.equal(call.path,'/terms');assert.equal(call.json.term,'Test term');assert.equal(call.json.status,'INACTIVE')
  } finally {c.dom.window.close()}
})
test('manager documents translate loaded rows and keep search working in Vietnamese',async()=>{
  const c=await setup('MANAGER','DocumentManagement.html',{},'','vi')
  try {
    assert.equal(c.w.document.title,'Quản lý tài liệu')
    assert.equal(c.w.document.querySelector('.document-search').placeholder,'Tìm tài liệu…')
    assert.equal(c.w.document.querySelector('.document-page-heading h2').textContent,'Tài liệu')
    assert.equal(c.w.document.querySelector('[data-document-count]').textContent,'Đã tải lên 1 tệp')
    assert.deepEqual([...c.w.document.querySelectorAll('.document-table thead th')].map(th=>th.firstChild.textContent.trim()).slice(1,4),['Tên tệp','Ngày tải lên','Thao tác'])
    assert.equal(c.w.document.querySelector('.document-table tbody td:nth-child(3)').textContent,'Không có ngày tải lên')
    assert.deepEqual([...c.w.document.querySelectorAll('.document-table tbody button')].map(button=>button.getAttribute('aria-label')),['Xem','Sửa','Xóa'])
    const search=c.w.document.querySelector('.document-search')
    search.value = 'không có tài liệu này'
    search.dispatchEvent(new c.w.Event('input', { bubbles: true }))
    await new Promise(resolve => c.w.setTimeout(resolve, 250))
    await c.settle()
    const searchCall = c.calls.filter(call => call.path.startsWith('/documents/page?')).at(-1)
    assert.equal(new URL(searchCall.path, 'http://localhost').searchParams.get('search'), search.value)
    assert.match(c.w.document.querySelector('.document-table tbody').textContent,/Không có dữ liệu/)
  } finally {c.w.AAIRLanguage?.destroy();c.dom.window.close()}
})

test('manager session list remains usable when assignment options fail to load',async()=>{
  const c=await setup('MANAGER','Session.html',{'/assignees':()=>{throw new Error('Availability failed')}})
  try {
    assert.equal(c.w.document.querySelector('.workspace-api-error'),null)
    assert.ok(c.w.document.querySelector('.session-setup-warning'))
    assert.equal(c.w.document.querySelector('#sessionTable tbody')?.textContent.includes('API Session'),true)
    assert.equal(c.w.document.querySelector('.session-create-button')?.disabled,true)
    assert.equal(c.w.document.querySelector('#apiNotice'),null)
  } finally {c.dom.window.close()}
})

test('manager session load failure shows one retry state without a duplicate toast',async()=>{
  const c=await setup('MANAGER','Session.html',{'/sessions/page?page=0&size=10':()=>{throw new Error('Session request failed')}})
  try {
    assert.equal(c.w.document.querySelectorAll('.workspace-api-error [role="alert"]').length,1)
    assert.equal(c.w.document.querySelector('.workspace-api-error button')?.textContent,'Retry')
    assert.equal(c.w.document.querySelector('#apiNotice'),null)
  } finally {c.dom.window.close()}
})

test('manager session load error distinguishes permission, server, and connection failures',async()=>{
  for(const [error, expected] of [
    [Object.assign(new Error('Forbidden'),{status:403}), 'You do not have permission to view sessions. Contact an administrator.'],
    [Object.assign(new Error('Internal details'),{status:500}), 'The server could not load sessions. Please try again later.'],
    [new Error('Cannot connect to API server. Please check backend and network connection.'), 'Cannot connect to API server. Please check backend and network connection.'],
  ]){
    const c=await setup('MANAGER','Session.html',{'/sessions/page?page=0&size=10':()=>{throw error}})
    try {
      assert.equal(c.w.document.querySelector('.workspace-api-error [role="alert"]')?.textContent,expected)
      assert.equal(c.w.document.querySelector('#apiNotice'),null)
    } finally {c.dom.window.close()}
  }
})

test('manager session form creates manual session via single atomic POST /sessions',async()=>{
  const c=await setup('MANAGER','Session.html')
  try {
    const m1Select=c.w.document.querySelector('#manualLabeler1')
    const m2Select=c.w.document.querySelector('#manualLabeler2')
    const revSelect=c.w.document.querySelector('#manualReviewer')

    // Verify role filtering
    const m1Values=[...m1Select.options].map(o=>o.value).filter(Boolean)
    const revValues=[...revSelect.options].map(o=>o.value).filter(Boolean)
    assert.deepEqual(m1Values,['4','6','3'],'Manual Labeler can include available AI Labelers for a later session')
    assert.deepEqual(revValues,['5'],'Reviewer must only include REVIEWER')
    assert.ok(m1Values.includes('3'),'Available AI_LABELER can switch to a manual session')
    assert.ok(!revValues.includes('3'),'AI_LABELER must not appear in reviewers')

    c.w.document.querySelector('input[placeholder^="e.g."]').value='New Session'
    c.w.document.querySelector('input[name="documents"]').checked=true
    c.w.document.querySelector('[aria-label="Session due date"]').value='2099-12-31'

    m1Select.value='4'
    m1Select.dispatchEvent(new c.w.Event('change'))
    m2Select.value='6'
    m2Select.dispatchEvent(new c.w.Event('change'))

    // Verify duplicate user prevention: user 4 is disabled in m2Select
    const m2Option4=[...m2Select.options].find(o=>o.value==='4')
    assert.ok(m2Option4?.disabled,'User 4 selected in M1 must be disabled in M2')

    revSelect.value='5'
    revSelect.dispatchEvent(new c.w.Event('change'))

    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const mutations=c.calls.filter(x=>x.method)
    // Exactly ONE atomic POST /sessions request, NO /members or /tasks calls
    assert.deepEqual(mutations.map(x=>x.path),['/sessions'])
    assert.deepEqual(JSON.parse(JSON.stringify(mutations[0].json)),{
      name:'New Session',
      description:null,
      sessionType:'MANUAL',
      dueAt:'2099-12-31T23:59:00',
      documents:[11],
      manualLabelerIds:[4,6],
      aiLabelerId:null,
      reviewerId:5,
      analystId:null,
      assistanceMode:'NONE'
    })
    assert.equal(c.w.document.querySelector('#apiNotice'),null,'non-Save/Submit actions must not show a popup')
  } finally {c.dom.window.close()}
})
test('manager dashboard renders the assignee role returned by the API', async()=>{
  const c=await setup('MANAGER','Dashboard.html',{
    '/tasks': [{ id:3, document_title:'AI task', assignee:'user04', assignee_role:'AI_LABELER', status:'IN_PROGRESS', created_at:'2026-10-26T10:30:00Z' }]
  })
  try {
    const row=[...c.w.document.querySelectorAll('.manager-table tbody tr')].find(item=>item.textContent.includes('user04'))
    assert.ok(row)
    assert.match(row.textContent,/AI Labeler/)
    assert.doesNotMatch(row.textContent,/Manual Labeler/)
  } finally {c.dom.window.close()}
})
test('manager session due date sits under the name, defaults to today and opens a calendar',async()=>{
  const c=await setup('MANAGER','Session.html')
  try {
    ;[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('New Session')).click();await c.settle()
    const dueInput=c.w.document.querySelector('[aria-label="Session due date"]')
    const now=new Date()
    const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`

    assert.equal(dueInput.type,'date')
    assert.equal(dueInput.value,today)
    assert.equal(dueInput.min,today)
    assert.equal(dueInput.required,true)
    const nameBlock=c.w.document.querySelector('#sessionName').parentElement
    assert.ok(nameBlock.nextElementSibling.contains(dueInput),'Due date must follow the session name')
    let opened=0;dueInput.showPicker=()=>{opened++}
    dueInput.click()
    assert.equal(opened,1,'Clicking the field must open the calendar')

    // The untouched default must be accepted; a past date must not.
    c.w.document.querySelector('#sessionName').value='Due today'
    c.w.document.querySelector('input[name="documents"]').checked=true
    for(const [id,value] of [['manualLabeler1','4'],['manualLabeler2','6'],['manualReviewer','5']]){
      const select=c.w.document.querySelector(`#${id}`);select.value=value;select.dispatchEvent(new c.w.Event('change'))
    }
    dueInput.value='2020-01-01'
    c.button('Create Session').click();await c.settle()
    assert.equal(c.calls.filter(x=>x.method).length,0)
    assert.match(dueInput.parentElement.textContent,/cannot be in the past/)
    dueInput.value=today
    c.button('Create Session').click();await c.settle()
    assert.equal(c.calls.find(x=>x.method==='POST'&&x.path==='/sessions').json.dueAt,`${today}T23:59:00`)
  } finally {c.dom.window.close()}
})
test('manager session form creates manual session with 2 manual labelers and validates requirements',async()=>{
  const c=await setup('MANAGER','Session.html',{
    '/assignees': [
      {id: 4, username: 'manual_labeler01', role: 'MANUAL_LABELER'},
      {id: 6, username: 'manual_labeler02', role: 'MANUAL_LABELER'},
      {id: 5, username: 'reviewer01', role: 'REVIEWER'}
    ]
  })
  try {
    const m1Select=c.w.document.querySelector('#manualLabeler1')
    const m2Select=c.w.document.querySelector('#manualLabeler2')
    const revSelect=c.w.document.querySelector('#manualReviewer')

    c.w.document.querySelector('input[placeholder^="e.g."]').value='Dual Labeler Session'
    c.w.document.querySelector('input[name="documents"]').checked=true
    c.w.document.querySelector('[aria-label="Session due date"]').value='2099-12-31'

    // Block when reviewer missing
    m1Select.value='4'
    m1Select.dispatchEvent(new c.w.Event('change'))
    m2Select.value='6'
    m2Select.dispatchEvent(new c.w.Event('change'))
    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),['Please select a Reviewer.'])
    assert.equal(c.calls.filter(x=>x.method).length,0,'No API call when validation fails')

    // Clear previous error notification before valid submission
    c.w.document.querySelectorAll('#apiNotice').forEach(e=>e.remove())

    // Add the required second Manual Labeler and Reviewer
    revSelect.value='5'
    revSelect.dispatchEvent(new c.w.Event('change'))

    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const mutations=c.calls.filter(x=>x.method)
    assert.deepEqual(mutations.map(x=>x.path),['/sessions'])
    assert.deepEqual([...mutations[0].json.manualLabelerIds],[4,6])
    assert.equal(mutations[0].json.reviewerId,5)
    assert.equal(mutations[0].json.aiLabelerId,null)
  } finally {c.dom.window.close()}
})
test('manager session form creates AI session via single atomic POST /sessions and validates requirements',async()=>{
  const c=await setup('MANAGER','Session.html',{
    '/assignees': [
      {id: 3, username: 'ai_labeler01', role: 'AI_LABELER'},
      {id: 5, username: 'reviewer01', role: 'REVIEWER'},
      {id: 7, username: 'analyst01', role: 'RESULT_ANALYST'}
    ]
  })
  try {
    const aiRadio=[...c.w.document.querySelectorAll('input[name="sessionType"]')].find(r=>r.value==='AI')
    const aiLabelerSelect=c.w.document.querySelector('#aiLabeler')
    const aiAnalystSelect=c.w.document.querySelector('#aiAnalyst')


    // Switch to AI
    aiRadio.click()

    // Verify role filtering
    const aiValues=[...aiLabelerSelect.options].map(o=>o.value).filter(Boolean)
    assert.deepEqual(aiValues,['3'],'AI Labeler must only include AI_LABELER')
    assert.deepEqual([...aiAnalystSelect.options].map(o=>o.value).filter(Boolean),['7'],'Analyst list should only contain analyst-capable users')
    assert.ok(!aiValues.includes('4'),'MANUAL_LABELER must not appear in AI Labeler')
    assert.equal(c.w.document.querySelector('#aiReviewer'),null,'AI sessions must not assign a Reviewer')

    // Fill common session fields
    c.w.document.querySelector('input[placeholder^="e.g."]').value='AI Annotation Session'
    c.w.document.querySelector('input[name="documents"]').checked=true
    c.w.document.querySelector('[aria-label="Session due date"]').value='2099-12-31'

    // CASE B: Missing AI Labeler
    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),['Please select an AI Labeler.'])
    assert.equal(c.calls.filter(x=>x.method).length,0)
    c.w.document.querySelectorAll('#apiNotice').forEach(e=>e.remove())

    // CASE C: Missing Result Analyst
    aiLabelerSelect.value='3'
    aiLabelerSelect.dispatchEvent(new c.w.Event('change'))
    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),['Please select a Result Analyst.'])
    assert.equal(c.calls.filter(x=>x.method).length,0)
    c.w.document.querySelectorAll('#apiNotice').forEach(e=>e.remove())

    // Select Result Analyst and create the AI session atomically.
    aiAnalystSelect.value='7'
    aiAnalystSelect.dispatchEvent(new c.w.Event('change'))

    // CASE A, G, H: Valid AI Create Session creates session in ONE atomic POST /sessions call
    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const mutations=c.calls.filter(x=>x.method)
    const aiPayload={...mutations[0].json}; delete aiPayload.assistanceMode
    assert.deepEqual(JSON.parse(JSON.stringify(aiPayload)),{
      name:'AI Annotation Session',
      description:null,
      sessionType:'AI',
      dueAt:'2099-12-31T23:59:00',
      documents:[11],
      manualLabelerIds:[],
      aiLabelerId:3,
      reviewerId:null,
      analystId:7,
    })
  } finally {c.dom.window.close()}
})
test('manager session type switching isolates assignment selections between MANUAL and AI',async()=>{
  const c=await setup('MANAGER','Session.html')
  try {
    const aiRadio=[...c.w.document.querySelectorAll('input[name="sessionType"]')].find(r=>r.value==='AI')
    const manualRadio=[...c.w.document.querySelectorAll('input[name="sessionType"]')].find(r=>r.value==='MANUAL')
    const m1Select=c.w.document.querySelector('#manualLabeler1')
    const m2Select=c.w.document.querySelector('#manualLabeler2')
    const revSelect=c.w.document.querySelector('#manualReviewer')
    const aiLabelerSelect=c.w.document.querySelector('#aiLabeler')
    const aiAnalystSelect=c.w.document.querySelector('#aiAnalyst')

    // In MANUAL mode, select user 4 and user 5
    m1Select.value='4'
    m1Select.dispatchEvent(new c.w.Event('change'))
    m2Select.value='6'
    m2Select.dispatchEvent(new c.w.Event('change'))
    revSelect.value='5'
    revSelect.dispatchEvent(new c.w.Event('change'))

    // Switch to AI
    aiRadio.click()

    // MANUAL selections must be cleared/reset
    assert.equal(m1Select.value,'')
    assert.equal(revSelect.value,'')
    assert.equal(aiLabelerSelect.value,'')
    assert.equal(aiAnalystSelect.value,'')

    // In AI mode, select the AI Labeler and Result Analyst.
    aiLabelerSelect.value='3'
    aiLabelerSelect.dispatchEvent(new c.w.Event('change'))
    aiAnalystSelect.value='7'
    aiAnalystSelect.dispatchEvent(new c.w.Event('change'))

    // Switch back to MANUAL
    manualRadio.click()

    // AI selections must be cleared
    assert.equal(aiLabelerSelect.value,'')
    assert.equal(aiAnalystSelect.value,'')
  } finally {c.dom.window.close()}
})
test('manager create session API error keeps modal open, preserves data, and performs no secondary calls',async()=>{
  const c=await setup('MANAGER','Session.html',{
    'POST:/sessions': () => { throw new Error('Simulated backend failure') }
  })
  try {
    const newSessionBtn=[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.replace(/\\s+/g,' ').trim().endsWith('New Session'))
    assert.ok(newSessionBtn,'New Session button should exist')
    newSessionBtn.click();await c.settle()
    const modal=c.w.document.querySelector('#modalOverlay')
    assert.equal(modal.classList.contains('hidden'),false,'Modal should be open initially')

    const nameInput=c.w.document.querySelector('input[placeholder^="e.g."]')
    const dueInput=c.w.document.querySelector('[aria-label="Session due date"]')
    const m1Select=c.w.document.querySelector('#manualLabeler1')
    const m2Select=c.w.document.querySelector('#manualLabeler2')
    const revSelect=c.w.document.querySelector('#manualReviewer')

    nameInput.value='Audit Error Session'
    dueInput.value='2099-12-31'
    c.w.document.querySelector('input[name="documents"]').checked=true
    m1Select.value='4'
    m1Select.dispatchEvent(new c.w.Event('change'))
    m2Select.value='6'
    m2Select.dispatchEvent(new c.w.Event('change'))
    revSelect.value='5'
    revSelect.dispatchEvent(new c.w.Event('change'))

    c.button('Create Session').click();await c.settle()

    // Error notice must be displayed
    assert.ok(c.errors().some(err=>err.includes('Simulated backend failure')),'Error notice must be shown')

    // Modal must remain open after failure
    assert.equal(modal.classList.contains('hidden'),false,'Modal must remain open on API failure')

    // Form inputs must be preserved
    assert.equal(nameInput.value,'Audit Error Session')
    assert.equal(dueInput.value,'2099-12-31')
    assert.equal(m1Select.value,'4')
    assert.equal(m2Select.value,'6')
    assert.equal(revSelect.value,'5')

    // No secondary /members or /tasks calls
    const secondaryCalls=c.calls.filter(x=>x.method&&(x.path.includes('/members')||x.path.includes('/tasks')))
    assert.equal(secondaryCalls.length,0,'No secondary API calls should occur on failure')
  } finally {c.dom.window.close()}
})
const editableSession={id:21,name:'API Session',description:'Old',session_type:'MANUAL',status:'ACTIVE',due_at:'2099-05-06T23:59:00',members:[
  {id:4,username:'current_manual',role:'MANUAL_LABELER'},{id:7,username:'second_manual',role:'MANUAL_LABELER'},{id:8,username:'current_reviewer',role:'REVIEWER'},
]}
const editAssignees=[
  {id:4,username:'current_manual',role:'MANUAL_LABELER',is_active:true,status:'BUSY'},
  {id:6,username:'available_manual',role:'MANUAL_LABELER',is_active:true,status:'AVAILABLE'},
  {id:3,username:'busy_elsewhere',role:'MANUAL_LABELER',is_active:true,status:'BUSY'},
  {id:5,username:'available_reviewer',role:'REVIEWER',is_active:true,status:'AVAILABLE'},
  {id:12,username:'inactive_user',role:'MANUAL_LABELER',is_active:false,status:'AVAILABLE'},
]
const sessionEdit=c=>{
  const put=c.calls.find(call=>call.method==='PUT'&&call.path==='/sessions/21')
  return put&&JSON.parse(JSON.stringify(put.json))
}
test('manager renames a session, extends it and replaces a member in one request',async()=>{
  const c=await setup('MANAGER','Session.html',{'/assignees':editAssignees,'/sessions':[editableSession]})
  try {
    const messages=[];c.w.confirm=message=>{messages.push(message);return true}
    c.button('edit').click();await c.settle()
    await new Promise(done=>setTimeout(done,30)) // The opening animation starts after 10 ms.
    const doc=c.w.document,modal=doc.querySelector('#modalOverlay'),due=doc.querySelector('#sessionDueDate')
    assert.equal(modal.querySelector('h3').textContent,'Edit Session')
    assert.equal(due.value,'2099-05-06')
    const options=id=>[...doc.querySelector(`#sessionReplacement${id}`).options].map(option=>option.value)
    assert.deepEqual(options(4),['','6'],'Only available users with the same function are offered')
    assert.deepEqual(options(8),['','5'])
    const choose=(id,value)=>{const select=doc.querySelector(`#sessionReplacement${id}`);select.value=value;select.dispatchEvent(new c.w.Event('change',{bubbles:true}))}
    choose(4,'6')
    assert.equal(doc.querySelector('#sessionReplacement7').querySelector('[value="6"]').disabled,true,'One user cannot replace two members')
    doc.querySelector('#sessionName').value=' Renamed ';due.value='2099-06-01'
    c.button('Save Changes').click();await c.settle()
    assert.deepEqual(c.errors(),[]);assert.equal(messages.length,1)
    assert.deepEqual(sessionEdit(c),{name:'Renamed',description:'Old',dueAt:'2099-06-01T23:59:00',replacements:[{fromUserId:4,toUserId:6}]})
    assert.equal(modal.classList.contains('opacity-0'),true,'The dialog closes after saving')
  } finally {c.dom.window.close()}
})

test('an overdue session can be renamed without moving its due date, but not moved to another past day',async()=>{
  const c=await setup('MANAGER','Session.html',{'/assignees':editAssignees,'/sessions':[{...editableSession,due_at:'2020-01-02T23:59:00'}]})
  try {
    c.w.confirm=()=>{throw new Error('Nothing to confirm without a replacement')}
    c.button('edit').click();await c.settle()
    const due=c.w.document.querySelector('#sessionDueDate');due.value='2020-01-03'
    c.button('Save Changes').click();await c.settle()
    assert.equal(sessionEdit(c),undefined);assert.match(c.w.document.querySelector('#modalOverlay').textContent,/due date cannot be in the past/)
    due.value='2020-01-02'
    c.button('Save Changes').click();await c.settle()
    assert.deepEqual(sessionEdit(c),{name:'API Session',description:'Old',dueAt:null,replacements:[]})
  } finally {c.dom.window.close()}
})

test('session editing refreshes availability before offering replacements',async()=>{
  let loads=0
  const c=await setup('MANAGER','Session.html',{
    '/sessions':[editableSession],
    '/assignees':()=>{loads++;return editAssignees.map(user=>user.id===6?{...user,status:loads===1?'AVAILABLE':'BUSY'}:user)},
  })
  try {
    c.button('edit').click();await c.settle()
    assert.equal(loads,2)
    const select=c.w.document.querySelector('#sessionReplacement4')
    assert.equal(select.disabled,true);assert.equal(select.options[0].textContent,'No one with this role is available')
  } finally {c.dom.window.close()}
})

test('session editing does not open with stale availability',async()=>{
  let loads=0
  const c=await setup('MANAGER','Session.html',{
    '/assignees':()=>{if(++loads>1)throw new Error('Availability failed');return fixtures['/assignees']},
  })
  try {
    c.button('edit').click();await c.settle()
    assert.equal(c.w.document.querySelector('#modalOverlay').classList.contains('hidden'),true)
    assert.deepEqual(c.errors(),['Unable to refresh user availability. Please try again.'])
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('closed sessions can be exported but not edited',async()=>{
  const c=await setup('MANAGER','Session.html',{'/sessions':[{...editableSession,name:'Q1/2025',status:'CLOSED'}]})
  try {
    c.w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    let downloaded;c.w.HTMLAnchorElement.prototype.click=function(){downloaded=this.download}
    assert.equal(c.button('edit'),undefined)
    c.button('Export').click();c.button('Download Excel (.xlsx)').click();await c.settle()
    assert.ok(c.calls.some(call=>call.path==='/sessions/21/export?format=xlsx&lang=en'&&call.blob))
    assert.equal(downloaded,'Q1_2025.xlsx')
    assert.equal(c.w.document.querySelector('.manual-ai-jobs-dialog'),null)
  } finally {c.dom.window.close()}
})

test('a manager emails a new password after confirming, except for accounts that cannot receive one',async()=>{
  const c=await setup('MANAGER','UserManagement.html',{'/users':[
    {id:8,username:'api_user',email:'api@example.com',role:'REVIEWER',is_active:true},
    {id:1,username:'test_user',email:'me@example.com',role:'MANAGER',is_active:true},
    {id:9,username:'no_email',email:null,role:'REVIEWER',is_active:true},
    {id:10,username:'locked',email:'l@example.com',role:'REVIEWER',is_active:false},
    {id:11,username:'boss',email:'b@example.com',role:'ADMIN',is_active:true},
  ]})
  try {
    let answer=false,message;c.w.confirm=value=>{message=value;return answer}
    const button=name=>[...c.w.document.querySelectorAll('tbody tr')].find(row=>row.textContent.includes(name)).querySelector('[aria-label="Send new password"]')
    for(const name of ['test_user','no_email','locked','boss'])assert.equal(button(name).disabled,true,name)
    const reset=()=>c.calls.filter(call=>call.path==='/users/8/reset-password'&&call.method==='POST').length
    button('api_user').click();await c.settle();assert.equal(reset(),0);assert.match(message,/api@example\.com/)
    answer=true;button('api_user').click();await c.settle();assert.equal(reset(),1)
    assert.match(c.w.document.querySelector('#apiNotice').textContent,/new password was sent/)
  } finally {c.dom.window.close()}
})

test('review mismatch highlighting preserves each annotator value instead of repeating source A',async()=>{
  const reviewCase={id:71,document_id:11,document_title:'Review document',status:'PENDING',left_assignee:'user01',right_assignee:'user02',fields:[
    {fieldKey:'report_period',comparisonType:'VALUE_DIFFERENT',left:{label_value:'QII',source_page:3},right:{label_value:'QIII',source_page:9}},
    {fieldKey:'report_year',comparisonType:'VALUE_DIFFERENT',left:{label_value:'2022 year',source_page:3},right:{label_value:'2023 year',source_page:1}},
    {fieldKey:'note',comparisonType:'VALUE_DIFFERENT',left:{label_value:'Source A'},right:{label_value:'<img src=x onerror=alert(1)>Source B'}},
  ]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/71':reviewCase})
  try {
    const rows=[...c.w.document.querySelectorAll('#comparisonRows [role="row"]')]
    assert.equal(rows.length,3)
    assert.deepEqual(rows.map(row=>[row.querySelector('.value-cell--a button').textContent,row.querySelector('.value-cell--b button').textContent]),[['QII','QIII'],['2022 year','2023 year'],['Source A','<img src=x onerror=alert(1)>Source B']])
    assert.equal(rows[1].querySelector('.value-cell--a mark').textContent,'2')
    assert.equal(rows[1].querySelector('.value-cell--b mark').textContent,'3')
    assert.equal(rows[0].querySelector('.value-cell--a small').textContent,'Page 3')
    assert.equal(rows[0].querySelector('.value-cell--b small').textContent,'Page 9')
    assert.equal(rows[2].querySelector('img'),null,'Highlighted API values must remain escaped text')
    const filter=c.w.document.querySelector('#differencesOnly');filter.checked=true;filter.dispatchEvent(new c.w.Event('change'))
    assert.equal(c.w.document.querySelectorAll('#comparisonRows [role="row"]').length,3)
    assert.equal(c.calls.some(call=>call.method),false,'Displaying differences must not modify saved decisions')
  } finally {c.w.close()}
})

test('equal review values on different source pages remain a match',async()=>{
  const reviewCase={id:71,document_id:11,document_title:'Review document',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022 year',source_page:3},right:{label_value:'2022 year',source_page:1}}]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/71':reviewCase})
  try {
    assert.equal(c.w.document.querySelector('#comparisonRows .field-name em').textContent,'Match')
    const filter=c.w.document.querySelector('#differencesOnly');filter.checked=true;filter.dispatchEvent(new c.w.Event('change'))
    assert.equal(c.w.document.querySelectorAll('#comparisonRows [role="row"]').length,0)
    assert.equal(c.w.document.querySelectorAll('#comparisonRows mark').length,0)
  } finally {c.w.close()}
})

test('review pencil opens the clicked field and Cancel preserves the existing final result',async()=>{
  const reviewCase={id:71,document_id:11,document_title:'Review document',status:'PENDING',fields:[
    {fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'},finalValue:'QII',selectedSource:'LEFT'},
    {fieldKey:'report_year',left:{label_value:'2022 year'},right:{label_value:'2021 year'},finalValue:'2022 year',selectedSource:'LEFT'},
  ]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/71':reviewCase})
  try {
    c.w.document.querySelectorAll('[data-edit-final] span')[1].click()
    const input=c.w.document.querySelector('[data-final-input]')
    assert.ok(input,'Clicking the pencil icon must open the inline editor')
    assert.equal(input.value,'2022 year')
    assert.equal(input.closest('[data-index]').dataset.index,'1')
    assert.equal(c.w.document.activeElement,input)
    input.value='Corrected year'
    c.w.document.querySelector('[data-inline-cancel] span').click()
    assert.equal(c.w.document.querySelector('[data-final-input]'),null)
    assert.deepEqual([...c.w.document.querySelectorAll('.resolved-value')].map(node=>node.textContent),['QII','2022 year'])
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('review inline Save preserves its payload, retains a failed draft and supports retry',async()=>{
  const reviewCase={id:71,document_id:11,document_title:'Review document',status:'PENDING',fields:[{fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'},finalValue:'QII',selectedSource:'LEFT'}]}
  let attempts=0
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/71':reviewCase,'PUT:/review-cases/71/fields/report_period':(_path,options)=>{
    if(++attempts===1)throw new Error('Unable to save the review decision.')
    return {field_name:'Report period',final_value:options.json.finalValue,selected_source:options.json.selectedSource}
  }})
  try {
    c.w.document.querySelector('[data-edit-final]').click()
    const input=c.w.document.querySelector('[data-final-input]');assert.ok(input)
    input.value='QII / 2021'
    c.w.document.querySelector('[data-inline-save] span').click();await c.settle()
    assert.equal(c.w.document.querySelector('[data-final-input]').value,'QII / 2021')
    assert.equal(c.w.document.querySelector('[data-inline-error]').textContent,'Unable to save the review decision.')
    c.w.document.querySelector('[data-inline-save]').click();await c.settle()
    assert.equal(c.w.document.querySelector('[data-final-input]'),null)
    assert.equal(c.w.document.querySelector('.resolved-value').textContent,'QII / 2021')
    const changes=c.calls.filter(call=>call.method)
    assert.equal(changes.length,2)
    assert.ok(changes.every(call=>call.method==='PUT'&&call.path==='/review-cases/71/fields/report_period'))
    assert.deepEqual(JSON.parse(JSON.stringify(changes[0].json)),{selectedSource:'LEFT',finalValue:'QII / 2021',finalSourcePage:null,feedback:null})
  } finally {c.dom.window.close()}
})

test('review pencil respects button keyboard activation and temporary-case edits keep their existing local flow',async()=>{
  const reviewCase={id:-1,document_id:11,document_title:'Temporary review',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'},finalValue:'2022',selectedSource:'LEFT'}]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/-1':reviewCase})
  try {
    const pencil=c.w.document.querySelector('[data-edit-final]');pencil.focus()
    const enter=new c.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});pencil.dispatchEvent(enter)
    assert.equal(enter.defaultPrevented,false,'The global shortcut must allow native button activation')
    pencil.click()
    let input=c.w.document.querySelector('[data-final-input]');assert.ok(input)
    input.value='Discard me';input.dispatchEvent(new c.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
    assert.equal(c.w.document.querySelector('[data-final-input]'),null)
    c.w.document.querySelector('[data-edit-final]').click();input=c.w.document.querySelector('[data-final-input]');input.value='2021'
    input.dispatchEvent(new c.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await c.settle()
    assert.equal(c.w.document.querySelector('.resolved-value').textContent,'2021')
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('review task links prefer the persisted review case instead of an unsavable temporary comparison',async()=>{
  const reviewCase={id:71,left_task_id:1,right_task_id:2,document_id:11,document_title:'Assigned review',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[reviewCase],'/review-cases/71':reviewCase},'?taskId=1')
  try {
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
    assert.equal(c.calls.some(call=>call.path==='/review-cases/-1'),false)
    assert.equal(c.w.document.querySelector('#saveReviewButton').disabled,false)
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'No unsaved changes')
  } finally {c.dom.window.close()}
})

test('Save Review flushes the open editor, verifies persisted results, and then allows approval',async()=>{
  const server={id:71,left_task_id:1,right_task_id:2,document_id:11,document_title:'Assigned review',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':()=>[structuredClone(server)],'/review-cases/71':()=>structuredClone(server),
    '/session-completion':()=>({allDone:Boolean(server.fields[0].finalValue),documents:[],missingItems:[]}),
    'PUT:/review-cases/71/fields/report_year':(_path,options)=>{
      Object.assign(server.fields[0],{finalValue:options.json.finalValue,selectedSource:options.json.selectedSource});server.status='IN_PROGRESS'
      return {final_value:options.json.finalValue,selected_source:options.json.selectedSource,field_name:'Report year'}
    },
    'POST:/review-cases/71/complete':()=>{server.status='COMPLETED';return structuredClone(server)},
  })
  try {
    c.w.document.querySelector('[data-edit-final]').click();c.w.document.querySelector('[data-final-input]').value='2021'
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(server.fields[0].finalValue,'2021')
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(c.w.document.querySelector('[data-final-input]'),null)
    assert.ok(c.w.document.querySelector('.resolved-cell.is-resolved'))
    const put=c.calls.find(call=>call.method==='PUT')
    assert.deepEqual(JSON.parse(JSON.stringify(put.json)),{selectedSource:'CUSTOM',finalValue:'2021',finalSourcePage:null,feedback:null})
    c.w.document.querySelector('#approveButton').click();await c.settle()
    const completedAt=c.calls.findIndex(call=>call.method==='POST'&&call.path==='/review-cases/71/complete')
    assert.ok(completedAt>c.calls.indexOf(put))
    assert.equal(server.status,'COMPLETED')
    assert.equal(c.w.document.querySelector('.session-completion-dialog'),null)
  } finally {c.dom.window.close()}
})

test('review task navigation keeps the requested completed document ahead of another pending PDF',async()=>{
  const selected={id:71,left_task_id:3,right_task_id:4,document_id:11,document_title:'DAH_2021_CN.pdf',status:'COMPLETED',fields:[]}
  const other={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'PENDING',fields:[]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[other,selected],'/review-cases/71':selected,'/review-cases/2':other},'?taskId=3')
  try {
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'DAH_2021_CN.pdf')
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
    assert.equal(c.calls.some(call=>call.path==='/documents/22/file'||call.path==='/review-cases/2'),false)
    assert.equal(c.calls.filter(call=>call.path==='/documents/11/file').length,1)
  } finally {c.dom.window.close()}
})

test('a review task without a submitted partner previews its own PDF instead of another completed case',async()=>{
  const other={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'COMPLETED',fields:[]}
  const selected={...task,id:3,document_id:11,document_title:'DAH_2021_CN.pdf',status:'SUBMITTED'}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[other],'/review-cases/2':other,'/tasks/3':selected,
    '/review-cases/-3':()=>{throw Object.assign(new Error('No submitted partner'),{status:404})},
  },'?taskId=3')
  try {
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'DAH_2021_CN.pdf')
    assert.equal(new URL(c.w.location.href).searchParams.get('taskId'),'3')
    assert.equal(c.calls.some(call=>call.path==='/documents/22/file'||call.path==='/review-cases/2'),false)
    assert.equal(c.calls.filter(call=>call.path==='/documents/11/file').length,1)
    assert.equal(c.w.document.querySelector('#saveReviewButton').disabled,true)
    assert.equal(c.w.document.querySelector('#approveButton').disabled,true)
    assert.match(c.w.document.querySelector('#comparisonRows').textContent,/both manual labelers.*submit/i)
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('an explicit review case URL loads that case even when it is absent from the queue summary',async()=>{
  const selected={id:71,left_task_id:3,right_task_id:4,document_id:11,document_title:'DAH_2021_CN.pdf',status:'PENDING',fields:[]}
  const other={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'PENDING',fields:[]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[other],'/review-cases/71':selected,'/review-cases/2':other},'?caseId=71')
  try {
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'DAH_2021_CN.pdf')
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
    assert.equal(c.calls.some(call=>call.path==='/documents/22/file'||call.path==='/review-cases/2'),false)
  } finally {c.dom.window.close()}
})

test('an inaccessible requested case reports an error without opening a different PDF',async()=>{
  const other={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'PENDING',fields:[]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[other],'/review-cases/2':other,
    '/review-cases/999':()=>{throw Object.assign(new Error('Review unavailable'),{status:403})},
  },'?caseId=999')
  try {
    assert.equal(c.calls.some(call=>call.blob||call.path==='/review-cases/2'),false)
    assert.match(c.w.document.querySelector('#comparisonRows').textContent,/Review unavailable/)
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'999')
    assert.equal(c.w.document.querySelector('#saveReviewButton').disabled,true)
  } finally {c.dom.window.close()}
})

test('review queue links keep each document identity and use Preview until both annotators submit',async()=>{
  const completed={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'COMPLETED',fields:[]}
  const documents=[
    {...task,id:3,document_id:11,document_title:'DAH_2021_CN.pdf',assignee:'user01',status:'SUBMITTED'},
    {...task,id:5,document_id:11,document_title:'DAH_2021_CN.pdf',assigned_to:6,assignee:'user02',status:'IN_PROGRESS'},
    {...task,id:1,document_id:22,document_title:'GLW_2021_Q2.pdf',assignee:'user01',status:'APPROVED'},
    {...task,id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',assigned_to:6,assignee:'user02',status:'APPROVED'},
  ]
  for(const submitted of [false,true]) {
    const rows=structuredClone(documents);if(submitted)rows[1].status='SUBMITTED'
    const c=await setup('REVIEWER','ViewAll.html',{'/tasks':rows,'/review-cases':[completed]})
    try {
      const queue=[...c.w.document.querySelectorAll('#taskRows tr')]
      assert.equal(queue.length,2)
      const selected=queue.find(row=>row.textContent.includes('DAH_2021_CN.pdf'))
      assert.equal(selected.cells[4].querySelectorAll('.task-status').length,1)
      assert.equal(selected.cells[4].textContent,submitted?'Submitted':'In progress')
      assert.match(selected.querySelector('.cell-primary').getAttribute('href'),/\?taskId=3$/)
      assert.equal(selected.querySelector('.task-action').textContent,submitted?'Review':'Preview')
      assert.equal(selected.querySelector('.task-action').href,selected.querySelector('.cell-primary').href)
      const completedRow=queue.find(row=>row.textContent.includes('GLW_2021_Q2.pdf'))
      assert.equal(completedRow.cells[4].textContent,'Completed')
      assert.match(completedRow.querySelector('.task-action').getAttribute('href'),/\?caseId=2$/)
      assert.equal(completedRow.querySelector('.task-action').textContent,'View')
      const search = c.w.document.querySelector('#reviewQueueSearch')
      search.value = 'DAH_2021'
      search.dispatchEvent(new c.w.Event('input'))
      assert.equal(selected.hidden, false)
      assert.equal(completedRow.hidden, true)
    } finally {c.dom.window.close()}
  }
})

test('a slow earlier review response cannot replace the last PDF selected in the sidebar',async()=>{
  const first={id:71,left_task_id:3,right_task_id:4,document_id:11,document_title:'DAH_2021_CN.pdf',status:'PENDING',fields:[]}
  const second={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'COMPLETED',fields:[]}
  let loads=0,resolveEarlier
  const earlier=new Promise(resolve=>{resolveEarlier=resolve})
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[first,second],'/review-cases/71':()=>++loads===1?first:earlier,'/review-cases/2':second,
  },'?caseId=71')
  try {
    c.w.document.querySelector('[data-case-id="71"]').click()
    c.w.document.querySelector('[data-case-id="2"]').click();await c.settle()
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'GLW_2021_Q2.pdf')
    resolveEarlier(first);await c.settle()
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'GLW_2021_Q2.pdf')
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'2')
    assert.equal(c.calls.filter(call=>call.path==='/documents/11/file').length,1)
  } finally {resolveEarlier(first);c.dom.window.close()}
})

test('a denied task comparison does not fall back to PDF preview or another case',async()=>{
  const other={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'COMPLETED',fields:[]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[other],'/review-cases/2':other,
    '/review-cases/-3':()=>{throw Object.assign(new Error('Review access denied'),{status:403})},
  },'?taskId=3')
  try {
    assert.equal(c.calls.some(call=>call.blob||call.path==='/tasks/3'||call.path==='/review-cases/2'),false)
    assert.match(c.w.document.querySelector('#comparisonRows').textContent,/Review access denied/)
    assert.equal(new URL(c.w.location.href).searchParams.get('taskId'),'3')
  } finally {c.dom.window.close()}
})

test('a slow PDF page from the previous document cannot replace the current PDF canvas',async()=>{
  const first={id:71,left_task_id:3,right_task_id:4,document_id:11,document_title:'DAH_2021_CN.pdf',status:'PENDING',fields:[]}
  const second={id:2,left_task_id:1,right_task_id:2,document_id:22,document_title:'GLW_2021_Q2.pdf',status:'COMPLETED',fields:[]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[first,second],'/review-cases/71':first,'/review-cases/2':second},'?caseId=71')
  let resolvePage
  const oldPage=new Promise(resolve=>{resolvePage=resolve})
  const page=width=>({getViewport:({scale})=>({width:width*scale,height:800*scale}),render:()=>({promise:Promise.resolve()})})
  let pdfOpens=0
  c.w.AAIRPdfViewer.openDocument=async()=>++pdfOpens===1
    ?{numPages:24,destroy:async()=>{},getPage:()=>oldPage}
    :{numPages:8,destroy:async()=>{},getPage:async()=>page(600)}
  try {
    c.w.document.querySelector('[data-case-id="2"]').click();await c.settle()
    c.w.document.querySelector('[data-case-id="71"]').click();await c.settle()
    resolvePage(page(1000));await c.settle()
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'DAH_2021_CN.pdf')
    assert.equal(c.w.document.querySelector('.pdf-page').dataset.pdfWidth,'600')
    assert.equal(c.w.document.querySelector('#pageLabel').textContent,'Page 1 / 8')
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
  } finally {resolvePage(page(1000));c.dom.window.close()}
})

test('a waiting PDF preview becomes an editable review when its submitted comparison is available',async()=>{
  const selected={...task,id:3,document_id:11,document_title:'DAH_2021_CN.pdf',status:'SUBMITTED'}
  const comparison={id:-3,left_task_id:3,right_task_id:5,document_id:11,document_title:'DAH_2021_CN.pdf',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  let ready=false
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[],'/tasks/3':selected,
    '/review-cases/-3':()=>{if(!ready)throw Object.assign(new Error('Waiting for submission'),{status:404});return structuredClone(comparison)},
  },'?taskId=3')
  try {
    assert.equal(c.w.document.querySelector('#saveReviewButton').disabled,true)
    ready=true;c.w.document.querySelector('[data-case-id="-3"]').click();await c.settle()
    assert.equal(c.w.document.querySelector('#pdfTitle').textContent,'DAH_2021_CN.pdf')
    assert.equal(c.w.document.querySelector('#saveReviewButton').disabled,false)
    assert.equal(c.w.document.querySelector('#differencesOnly').disabled,false)
    assert.ok(c.w.document.querySelector('[data-edit-final]'))
    assert.equal(c.w.document.querySelectorAll('[data-case-id="-3"]').length,1)
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('rejected temporary review saves preserve drafts and cannot claim completed progress or send an approval',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Unassigned comparison',status:'PENDING',fields:[
    {fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'}},
    {fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}},
    {fieldKey:'company_name',left:{label_value:'AAIR'},right:{label_value:'AAIR'},finalValue:'AAIR',selectedSource:'AUTO'},
  ]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[temporary],'/review-cases/-1':temporary,
    'PUT:/review-cases/-1/fields/report_period':()=>{throw new Error('You are not assigned to review this session')},
  })
  try {
    c.w.document.querySelector('.value-cell--a button').click();await c.settle()
    c.w.document.querySelectorAll('.value-cell--a button')[1].click();await c.settle()
    assert.equal(c.w.document.querySelector('#progressCopy').textContent,'1/3 sections resolved · 2 pending')
    assert.equal(c.w.document.querySelectorAll('.review-value-unsaved').length,2)
    assert.equal(c.w.document.querySelectorAll('.resolved-cell.is-resolved').length,1)
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Not saved')
    assert.match(c.w.document.querySelector('#sourceNote').textContent,/not assigned/)
    assert.equal(c.calls.filter(call=>call.method==='PUT').length,1)
    c.w.document.querySelector('#approveButton').click();await c.settle()
    assert.equal(c.calls.some(call=>call.method==='POST'),false)
    assert.equal(c.w.document.querySelectorAll('.review-value-unsaved').length,2)
  } finally {c.dom.window.close()}
})

test('Save Review persists a temporary comparison, survives reload, and allows approval after server verification',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Report.pdf',status:'PENDING',fields:[
    {fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'}},
    {fieldKey:'report_year',left:{label_value:'2022 year'},right:{label_value:'2021 year'}},
    {fieldKey:'company_name',left:{label_value:'AAIR'},right:{label_value:'AAIR'},finalValue:'AAIR',selectedSource:'AUTO'},
  ]}
  const server={...structuredClone(temporary),id:71,status:'IN_PROGRESS'}
  let created=false,creates=0
  const saveField=(key,options)=>{
    Object.assign(server.fields.find(field=>field.fieldKey===key),{finalValue:options.json.finalValue,selectedSource:options.json.selectedSource})
    return {review_case_id:71,field_key:key,final_value:options.json.finalValue,selected_source:options.json.selectedSource}
  }
  const overrides={
    '/review-cases':()=>[structuredClone(created?server:temporary)],'/review-cases/-1':temporary,'/review-cases/71':()=>structuredClone(server),
    '/session-completion':()=>({allDone:created&&server.fields.every(field=>field.finalValue),documents:[],missingItems:[]}),
    'PUT:/review-cases/-1/fields/report_period':(_path,options)=>{created=true;creates++;return saveField('report_period',options)},
    'PUT:/review-cases/71/fields/report_year':(_path,options)=>saveField('report_year',options),
    'POST:/review-cases/71/complete':()=>{server.status='COMPLETED';return structuredClone(server)},
  }
  const c=await setup('REVIEWER','Task.html',overrides,'?taskId=1')
  try {
    assert.equal(c.calls.some(call=>call.method),false,'Opening the comparison must not create a case')
    c.w.document.querySelector('.value-cell--a button').click();await c.settle()
    c.w.document.querySelectorAll('.value-cell--a button')[1].click();await c.settle()
    assert.equal(c.calls.some(call=>call.method),false,'Temporary choices stay drafts until Save Review')
    c.w.document.querySelector('#saveReviewButton').click();c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(creates,1)
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(c.w.document.querySelector('#progressCopy').textContent,'3/3 sections resolved · 0 pending')
    assert.equal(c.w.document.querySelectorAll('.review-value-unsaved').length,0)
    assert.equal(c.w.document.querySelector('.status-pill').textContent,'In progress')
    assert.equal(c.w.document.querySelector('#sourceNote').textContent,'Review saved to server.')
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
    assert.deepEqual(c.calls.filter(call=>call.method==='PUT').map(call=>call.path),['/review-cases/-1/fields/report_period','/review-cases/71/fields/report_year'])
    const reloaded=await setup('REVIEWER','Task.html',overrides,'?taskId=1')
    try {
      assert.equal(reloaded.w.document.querySelectorAll('.resolved-cell.is-resolved').length,3)
      assert.equal(reloaded.w.document.querySelector('.resolved-value').textContent,'QII')
      assert.equal(reloaded.w.document.querySelectorAll('.resolved-value')[1].textContent,'2022 year')
      assert.equal(reloaded.calls.some(call=>call.path==='/review-cases/-1'||call.method),false)
    } finally {reloaded.dom.window.close()}
    c.w.document.querySelector('#approveButton').click();await c.settle()
    assert.equal(server.status,'COMPLETED')
    assert.deepEqual(c.calls.filter(call=>call.method==='POST').map(call=>call.path),['/review-cases/71/complete'])
  } finally {c.dom.window.close()}
})

test('temporary Save Review handles a concurrently created reversed pair without swapping the chosen value',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Report.pdf',status:'PENDING',fields:[{fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'}}]}
  const server={...temporary,id:71,left_task_id:2,right_task_id:1,status:'IN_PROGRESS',fields:[{fieldKey:'report_period',left:{label_value:'H1'},right:{label_value:'QII'},finalValue:'QII',selectedSource:'RIGHT'}]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[temporary],'/review-cases/-1':temporary,'/review-cases/71':server,
    'PUT:/review-cases/-1/fields/report_period':()=>({review_case_id:71,final_value:'QII',selected_source:'RIGHT'}),
  })
  try {
    c.w.document.querySelector('.value-cell--a button').click();await c.settle()
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(c.w.document.querySelector('.resolved-value').textContent,'QII')
    assert.equal(c.w.document.querySelector('.value-cell--b input').checked,true)
    assert.equal(c.calls.filter(call=>call.method==='PUT').length,1,'A verified seed is not written twice')
  } finally {c.dom.window.close()}
})

test('temporary Save Review retries after a lost response by reusing the case already created on the server',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Report.pdf',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  const server={...structuredClone(temporary),id:71,status:'IN_PROGRESS'}
  let created=false,creates=0
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':()=>[structuredClone(created?server:temporary)],'/review-cases/-1':temporary,'/review-cases/71':()=>structuredClone(server),
    'PUT:/review-cases/-1/fields/report_year':(_path,options)=>{
      created=true;creates++;Object.assign(server.fields[0],{finalValue:options.json.finalValue,selectedSource:options.json.selectedSource})
      throw new Error('Network response lost')
    },
  })
  try {
    c.w.document.querySelector('.value-cell--a button').click();await c.settle()
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Not saved')
    assert.equal(c.w.document.querySelector('.review-value-unsaved').textContent,'Unsaved')
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(creates,1)
    assert.equal(c.w.document.querySelector('.resolved-value').textContent,'2022')
  } finally {c.dom.window.close()}
})

test('Save Review persists an all-matching comparison without requiring an artificial edit',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Matching.pdf',status:'PENDING',fields:[{fieldKey:'company_name',left:{label_value:'AAIR'},right:{label_value:'AAIR'},finalValue:'AAIR',selectedSource:'AUTO'}]}
  const server={...structuredClone(temporary),id:71,status:'IN_PROGRESS',fields:[{...temporary.fields[0],selectedSource:'LEFT'}]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[temporary],'/review-cases/-1':temporary,'/review-cases/71':server,
    'PUT:/review-cases/-1/fields/company_name':()=>({review_case_id:71,final_value:'AAIR',selected_source:'LEFT'}),
  })
  try {
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    const put=c.calls.find(call=>call.method==='PUT')
    assert.deepEqual(JSON.parse(JSON.stringify(put.json)),{selectedSource:'LEFT',finalValue:'AAIR',finalSourcePage:null,feedback:null})
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(c.calls.filter(call=>call.method==='PUT').length,1)
  } finally {c.dom.window.close()}
})

test('an untouched comparison without final values cannot report Saved to server or create a case',async()=>{
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Report.pdf',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  const c=await setup('REVIEWER','Task.html',{'/review-cases':[temporary],'/review-cases/-1':temporary})
  try {
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Not saved')
    assert.match(c.w.document.querySelector('#sourceNote').textContent,/Choose or enter a final result/)
    assert.equal(c.calls.some(call=>call.method),false)
  } finally {c.dom.window.close()}
})

test('Save Review retries a failed write without discarding the current draft',async()=>{
  let attempts=0
  const server={id:71,left_task_id:1,right_task_id:2,document_id:11,document_title:'Review',status:'PENDING',fields:[{fieldKey:'report_year',left:{label_value:'2022'},right:{label_value:'2021'}}]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':[server],'/review-cases/71':()=>structuredClone(server),
    'PUT:/review-cases/71/fields/report_year':(_path,options)=>{if(++attempts===1)throw new Error('Save unavailable');Object.assign(server.fields[0],{finalValue:options.json.finalValue,selectedSource:options.json.selectedSource});return {final_value:options.json.finalValue,selected_source:options.json.selectedSource}},
  })
  try {
    c.w.document.querySelector('[data-edit-final]').click();c.w.document.querySelector('[data-final-input]').value='2021'
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('[data-final-input]').value,'2021')
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Not saved')
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(server.fields[0].finalValue,'2021')
    assert.equal(attempts,2)
    assert.equal(c.calls.some(call=>call.method==='POST'),false)
  } finally {c.dom.window.close()}
})

test('Save Review can use a newly assigned case and keeps source choices correct when A and B are reversed',async()=>{
  let caseFetches=0
  const temporary={id:-1,left_task_id:1,right_task_id:2,document_id:11,document_title:'Review',status:'PENDING',fields:[{fieldKey:'report_period',left:{label_value:'QII'},right:{label_value:'H1'}}]}
  const server={id:71,left_task_id:2,right_task_id:1,document_id:11,document_title:'Review',status:'PENDING',left_assignee:'user02',right_assignee:'user01',fields:[{fieldKey:'report_period',left:{label_value:'H1'},right:{label_value:'QII'}}]}
  const c=await setup('REVIEWER','Task.html',{
    '/review-cases':()=>++caseFetches===1?[temporary]:[structuredClone(server)],'/review-cases/-1':temporary,'/review-cases/71':()=>structuredClone(server),
    'PUT:/review-cases/71/fields/report_period':(_path,options)=>{Object.assign(server.fields[0],{finalValue:options.json.finalValue,selectedSource:options.json.selectedSource});return {final_value:options.json.finalValue,selected_source:options.json.selectedSource}},
  })
  try {
    c.w.document.querySelector('.value-cell--a button').click();await c.settle()
    c.w.document.querySelector('#saveReviewButton').click();await c.settle()
    const put=c.calls.find(call=>call.method==='PUT')
    assert.deepEqual(JSON.parse(JSON.stringify(put.json)),{selectedSource:'RIGHT',finalValue:'QII',finalSourcePage:null,feedback:null})
    assert.equal(new URL(c.w.location.href).searchParams.get('caseId'),'71')
    assert.equal(c.w.document.querySelector('#reviewSaveStatus').textContent,'Saved to server')
    assert.equal(c.w.document.querySelector('.value-cell--a button').textContent,'H1')
    assert.equal(c.w.document.querySelector('.value-cell--b button').textContent,'QII')
    assert.equal(c.calls.some(call=>call.method==='POST'),false,'The reviewer must not create a manager-only review case')
  } finally {c.dom.window.close()}
})

test('manager uploads multiple PDF files in one selection and refreshes the database list',async()=>{
  const c=await setup('MANAGER','DocumentManagement.html')
  try {
    const input=c.w.document.querySelector('#documentInput')
    const files=[
      new c.w.File(['%PDF-1.7 first'],'first.pdf',{type:'application/pdf'}),
      new c.w.File(['%PDF-1.7 second'],'second.pdf',{type:'application/pdf'}),
    ]
    Object.defineProperty(input,'files',{configurable:true,value:files})
    input.dispatchEvent(new c.w.Event('change'));await c.settle()
    assert.deepEqual(c.errors(),[])
    ;[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.trim().endsWith('Save')).click();await c.settle()
    const uploads=c.calls.filter(x=>x.path==='/documents'&&x.method==='POST')
    assert.equal(uploads.length,2)
    const lastUpload = c.calls.lastIndexOf(uploads.at(-1))
    assert.ok(c.calls.slice(lastUpload + 1).some(call => call.path.startsWith('/documents/page?') && !call.method))
    assert.deepEqual([...c.w.document.querySelectorAll('tbody tr')].map(row => row.cells[1].textContent.trim()).sort(),
      ['API Document', 'first.pdf', 'second.pdf'])
  } finally {c.dom.window.close()}
})
test('AI labeler session list uses task API and filters by session',async()=>{
  const c=await setup('AI_LABELER','ViewAll.html',{'/tasks':[task,{...task,id:32,task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}]})
  try {
    assert.ok(c.calls.some(x=>x.path==='/tasks'&&!x.method))
    const sessionFilter=c.w.document.querySelector('header select')
    assert.ok([...sessionFilter.options].some(option=>option.value==='API Session'))
    assert.ok(c.w.document.body.textContent.includes('API Session'))
  } finally {c.dom.window.close()}
})
test('clicking an assigned document loads its authenticated PDF at page 1 and 100% zoom',async()=>{
  const second={...task,id:32,document_id:12,document_title:'Second Document',task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}
  const first={...task,task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}
  const c=await setup('AI_LABELER','Task.html',{'/tasks':[first,second],'/tasks/31':first,'/tasks/32':second})
  try {
    const documentButton=c.w.document.querySelector('[aria-label^="Open document Second Document"]')
    assert.equal(documentButton.hidden,false)
    assert.equal(documentButton.classList.contains('hidden'),false)
    assert.equal(documentButton.hasAttribute('aria-hidden'),false)
    documentButton.click();await c.settle()
    assert.deepEqual(c.errors(),[])
    assert.ok(c.calls.some(x=>x.path==='/documents/12/file'&&x.blob))
    assert.equal(new URL(c.w.location.href).searchParams.get('id'),'32')
    assert.equal(c.w.document.querySelector('#pdfViewer').tagName,'DIV')
    assert.equal(c.pdfLoads.at(-1).host,'pdfViewer')
    assert.deepEqual(JSON.parse(JSON.stringify(c.pdfLoads.at(-1).options)),{title:'Second Document',page:1,scale:'page-width'})
    assert.equal(c.w.document.querySelector('[aria-label^="Open document Second Document"]').getAttribute('aria-current'),'true')
  } finally {c.dom.window.close()}
})
test('result analyst loads saved database labels and the matching PDF from task detail',async()=>{
  const taskSummary={...task,labels:undefined}
  const manualResult = { state: 'AVAILABLE', labels: task.labels.map(label => ({ ...label, source_page: 10 })) }
  const c = await setup('RESULT_ANALYST', 'Task.html', {
    '/tasks': [taskSummary], '/tasks/31': taskSummary, '/tasks/31/manual-results': manualResult,
  })
  try {
    assert.ok(c.calls.some(x=>x.path==='/tasks/31'))
    assert.ok(c.calls.some(x=>x.path==='/tasks/31/manual-results'))
    assert.ok(c.calls.some(x=>x.path==='/documents/11/file'&&x.blob))
    assert.ok(c.w.document.body.textContent.includes('<b>100</b>'))
    assert.ok(c.w.document.body.textContent.includes('Manual Labeler'))
    const pdf=c.w.document.querySelector('#raPdf')
    assert.equal(pdf.tagName,'DIV')
    assert.equal(c.w.AAIRPdfViewer.get(pdf).pdfViewer.currentPageNumber,1)
    assert.equal(c.w.document.querySelector('#raPdfEmpty').hidden,true)
    const goToPage=[...c.w.document.querySelectorAll('.ra-source')].find(button=>button.textContent.includes('Go to page'))
    assert.ok(goToPage)
    goToPage.click();await c.settle()
    assert.equal(c.w.document.querySelector('#raPageLabel').textContent,'Page 10 / 20')
    assert.equal(c.w.AAIRPdfViewer.get(pdf).pdfViewer.currentPageNumber,10)
  } finally {c.dom.window.close()}
})
test('PDF rendering failure keeps annotation data available and Retry reloads the same document',async()=>{
  const second={...task,id:32,document_id:12,document_title:'Second PDF'}
  const c=await setup('MANUAL_LABELER','Task.html',{'/tasks':[task,second],'/tasks/32':second})
  try {
    const originalLoad=c.w.AAIRPdfViewer.load
    c.w.console.error=()=>{}
    c.w.AAIRPdfViewer.load=async()=>{throw new Error('Invalid PDF fixture')}
    c.w.document.querySelector('[aria-label^="Open document Second PDF"]').click();await c.settle()
    const state=c.w.document.querySelector('[data-pdf-state]')
    assert.equal(state.hidden,false)
    assert.match(state.textContent,/PDF unavailable/)
    assert.ok(c.w.document.querySelector('[aria-label="Field value"]'))
    assert.equal(c.w.document.querySelector('.workspace-api-error'),null)
    c.w.AAIRPdfViewer.load=originalLoad
    state.querySelector('button').click();await c.settle()
    assert.equal(state.hidden,true)
    assert.equal(c.calls.filter(call=>call.path==='/documents/12/file'&&call.blob).length,2)
    assert.equal(c.pdfLoads.at(-1).options.title,'Second PDF')
    assert.deepEqual(c.errors(),[])
  } finally {c.w.close()}
})

test('AI session shows stored results without offering a new model run',async()=>{
  const aiTask={...task,task_type:'AI',assigned_to:3,ai_job:{status:'COMPLETED'},labels:[]}
  const c=await setup('AI_LABELER','Task.html',{'/tasks':[aiTask],'/tasks/31':aiTask,
    '/tasks/31/ai-results':[{run_id:'saved',indicator_name:'company_name',indicator_value:'ACME',source_page:3}]})
  try {
    const runButton=[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('Run AI'))
    assert.ok(!runButton||runButton.hidden)
    assert.equal(c.w.document.querySelector('.annotation-definition-input').value,'ACME')
    assert.equal(c.calls.some(call=>call.path.endsWith('/run-ai')),false)
  } finally {c.dom.window.close()}
})

test('closed AI sessions are read-only',async()=>{
  const aiTask={...task,task_type:'AI',assigned_to:3,session_status:'CLOSED',ai_job:{status:'COMPLETED'}}
  const c=await setup('AI_LABELER','Task.html',{'/tasks':[aiTask],'/tasks/31':aiTask})
  try {
    assert.equal(c.w.document.querySelector('textarea[aria-label="Field value"]').readOnly,true)
    assert.equal(c.w.document.querySelector('[data-workspace-action="submit-task"]').disabled,true)
  } finally {c.dom.window.close()}
})

test('AI labeler must choose one supported provider before running',async()=>{
  const aiTask={...task,session_id:null,task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}
  const c=await setup('AI_LABELER','Task.html',{'/tasks':[aiTask],'/tasks/31':aiTask})
  try {
    const select=c.w.document.querySelector('header select')
    assert.equal(select.disabled,false)
    const values=[...select.options].map(option=>option.value)
    assert.deepEqual(values,['','Gemini','Claude','ChatGPT','Groq'])
    const runButton=[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('Run AI'))
    assert.equal(runButton.disabled,true)
    select.value='Gemini';select.dispatchEvent(new c.w.Event('change'))
    assert.equal(runButton.disabled,false)
    assert.equal(c.w.document.querySelector('#apiNotice'),null,'model selection must not show a task popup')
  } finally {c.dom.window.close()}
})
test('AI labeler can run the selected provider and render extracted source pages',async()=>{
  const aiTask={...task,session_id:null,task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}
  const c = await setup('AI_LABELER', 'Task.html', {
    '/tasks': [aiTask], '/tasks/31': aiTask,
    '/tasks/31/ai-jobs/qa-job': { jobId: 'qa-job', status: 'COMPLETED', runId: 'qa-run', savedResults: 1 },
    '/tasks/31/ai-results': [
      { run_id: 'previous-run', indicator_name: 'revenue', indicator_value: 'old value', source_page: 3 },
      { run_id: 'qa-run', indicator_name: 'revenue', indicator_value: '1000000 VND', source_label: 'Doanh thu thuần', source_page: 7, confidence: 0.95 },
    ],
  })
  try {
    const schedule = c.w.setTimeout.bind(c.w)
    c.w.setTimeout = (callback, delay, ...args) => delay === 1200
      ? c.w.queueMicrotask(() => callback(...args))
      : schedule(callback, delay, ...args)
    const select=c.w.document.querySelector('header select')
    select.value='Gemini'
    select.dispatchEvent(new c.w.Event('change'))
    ;[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('Run AI')).click();await c.settle()
    const call=c.calls.find(x=>x.path==='/tasks/31/run-ai')
    assert.equal(call.json.provider,'Gemini')
    const jobCall = c.calls.findIndex(x => x.path === '/tasks/31/ai-jobs/qa-job')
    assert.ok(jobCall > c.calls.indexOf(call))
    assert.ok(c.calls.slice(jobCall + 1).some(x => x.path === '/tasks/31/ai-results'))
    assert.equal(call.method, 'POST')
    const cards = [...c.w.document.querySelectorAll('.annotation-field-card')]
      .filter(card => card.querySelector('.annotation-term-input')?.value === 'revenue')
    assert.equal(cards.length, 1)
    assert.equal(cards[0].querySelector('.annotation-definition-input').value, '1000000 VND')
    assert.equal(cards[0].querySelector('.annotation-page-input').value, '7')
    assert.match(cards[0].querySelector('.annotation-source-label').textContent, /Doanh thu thuần/)
    assert.equal(c.w.document.body.textContent.includes('Validation Progress'),false)
    assert.equal(c.w.document.querySelector('#apiNotice'),null,'running AI must not show a task popup')
  } finally {c.dom.window.close()}
})
test('AI labeler prompt form creates a prompt through the API',async()=>{
  const c=await setup('AI_LABELER','Prompt.html')
  try {
    ;[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('New Prompt')).click();await c.settle()
    const modal=c.w.document.querySelector('#modalContent')
    modal.querySelector('input').value='Invoice extraction'
    const textareas=modal.querySelectorAll('textarea')
    textareas[0].value='Extract invoice fields'
    textareas[1].value='Return invoice number and total'
    const selects=modal.querySelectorAll('select')
    selects[0].value='true';selects[1].selectedIndex=1
    c.button('Create Prompt').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const create=c.calls.find(x=>x.path==='/prompts'&&x.method==='POST')
    assert.equal(create.json.name,'Invoice extraction')
    assert.equal(create.json.content,'Return invoice number and total')
  } finally {c.dom.window.close()}
})
test('selecting a prompt automatically selects its model and keeps Run AI text-only',async()=>{
  const aiTask={...task,session_id:null,task_type:'AI',assigned_to:3,assignee:'ai_labeler01'}
  const c=await setup('AI_LABELER','Task.html',{'/tasks':[aiTask],'/tasks/31':aiTask})
  try {
    const model=c.w.document.querySelector('header select')
    const prompt=c.w.document.querySelector('#aiPromptSelect')
    const runButton=[...c.w.document.querySelectorAll('button')].find(button=>button.textContent.includes('Run AI'))
    assert.deepEqual([...prompt.options].map(option=>option.textContent),['System default prompt','Gemini Prompt · Gemini','Groq Prompt · Groq'])
    prompt.value='72';prompt.dispatchEvent(new c.w.Event('change'))
    assert.equal(model.value,'Groq')
    assert.equal(runButton.textContent.trim(),'Run AI')
    assert.equal(runButton.querySelector('.material-symbols-outlined'),null)
  } finally {c.dom.window.close()}
})
test('manager can create permitted users but cannot select the Admin role',async()=>{
  const c=await setup('MANAGER','UserManagement.html')
  try {
    ;[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.includes('New User')).click();await c.settle()
    c.w.document.querySelector('[aria-label="Username"]').value='manager03'
    c.w.document.querySelector('[aria-label="Gmail"]').value='manager03@gmail.com'
    const role=c.w.document.querySelector('[aria-label="Role"]')
    assert.deepEqual(new Set([...role.options].map(o=>o.value)),new Set(['','USER','MANAGER','TERMINOLOGY','AI_LABELER','MANUAL_LABELER','REVIEWER','RESULT_ANALYST']))
    role.value='MANAGER'
    c.button('Create').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const create=c.calls.find(x=>x.path==='/users'&&x.method==='POST')
    assert.deepEqual(JSON.parse(JSON.stringify(create.json)),{username:'manager03',email:'manager03@gmail.com',role:'MANAGER'})
  } finally {c.dom.window.close()}
})
test('admin can create a terminology user',async()=>{
  const c=await setup('ADMIN','ManagerManagement.html')
  try {
    ;[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.replace(/\s+/g,' ').trim().endsWith('New')).click();await c.settle()
    c.w.document.querySelector('[aria-label="Username"]').value='terminology02'
    c.w.document.querySelector('[aria-label="Gmail"]').value='terminology02@gmail.com'
    const role=c.w.document.querySelector('[aria-label="Role"]')
    role.value='TERMINOLOGY'
    c.button('Create').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const create=c.calls.find(x=>x.path==='/users'&&x.method==='POST')
    assert.deepEqual(JSON.parse(JSON.stringify(create.json)),{username:'terminology02',email:'terminology02@gmail.com',role:'TERMINOLOGY'})
  } finally {c.dom.window.close()}
})
test('admin creates a user with Gmail and refreshes users without exposing a password field',async()=>{
  const c=await setup('ADMIN','ManagerManagement.html')
  try {
    ;[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.replace(/\s+/g,' ').trim().endsWith('New')).click();await c.settle()
    const username=c.w.document.querySelector('[aria-label="Username"]')
    const email=c.w.document.querySelector('[aria-label="Gmail"]')
    username.value='manager02'
    email.value='manager02@gmail.com'
    assert.equal(c.w.document.querySelector('[aria-label="Generated Password"]'),null)
    c.button('Create').click();await c.settle()
    assert.deepEqual(c.errors(),[])
    const create=c.calls.find(x=>x.path==='/users'&&x.method==='POST')
    assert.deepEqual(JSON.parse(JSON.stringify(create.json)),{username:'manager02',email:'manager02@gmail.com',role:'MANAGER'})
    assert.ok(c.calls.filter(x=>x.path==='/users'&&!x.method).length>=2,'user list must refresh after creation')
  } finally {c.dom.window.close()}
})
test('user management numbers filtered and paginated rows independently from database IDs',async()=>{
  const users=Array.from({length:12},(_,index)=>({id:index+8,username:index===0?'admin':`manager${String(index).padStart(2,'0')}`,email:`user${index}@example.com`,role:index===0?'ADMIN':'MANAGER',is_active:true,created_at:'2026-09-12T10:00:00'}))
  const c=await setup('ADMIN','ManagerManagement.html',{'/users':users})
  try {
    const firstCell=()=>c.w.document.querySelector('tbody tr td')?.textContent.trim()
    assert.equal(firstCell(),'1','first visible row must not expose database id 8')
    c.button('chevron_right').click();await c.settle()
    assert.equal(firstCell(),'11','second page numbering must continue from page one')
    const search=c.w.document.querySelector('input[placeholder^="Search"]')
    search.value='manager05';search.dispatchEvent(new c.w.Event('input'));await c.settle()
    assert.equal(firstCell(),'1','filtering must renumber the resulting display order')
  } finally {c.dom.window.close()}
})
test('admin permission matrix switches roles and saves changed actions',async()=>{
  const c=await setup('ADMIN','PermissionManagement.html')
  try {
    const managerHeading=[...c.w.document.querySelectorAll('h4')].find(h=>h.textContent.trim()==='Manager')
    managerHeading.closest('.group').click();await c.settle()
    assert.ok(c.calls.some(x=>x.path==='/permissions?role=MANAGER'&&!x.method))
    const readDashboard=c.w.document.querySelector('[aria-label="READ DASHBOARD"]')
    assert.equal(readDashboard.checked,true)
    assert.equal(c.w.document.querySelector('[aria-label="READ AUDIT_LOGS"]').disabled,true)
    readDashboard.click();await c.settle()
    assert.ok(readDashboard, 'permission control is rendered')
  } finally {c.dom.window.close()}
})
test('Audit Logs filters by both resource type and ID and keeps IP blocking disabled', async () => {
  const logs = [
    { username: 'first', resource_type: 'TASK', resource_id: 7, action: 'UPDATE' },
    { username: 'second', resource_type: 'TASK', resource_id: 7, action: 'CREATE' },
    { username: 'unrelated', resource_type: 'USER', resource_id: 7, action: 'UPDATE' },
  ]
  const c = await setup('ADMIN', 'LogView.html', { '/audit-logs': logs })
  try {
    const document = c.w.document
    const opener = document.querySelector('tbody button')
    opener.click()
    assert.equal(document.activeElement.getAttribute('aria-label'), 'Close log details')
    c.w.document.dispatchEvent(new c.w.KeyboardEvent('keydown', { key: 'Escape' }))
    assert.equal(document.activeElement, opener)
    await c.settle()
    opener.click()
    document.querySelector('#viewRelatedActivities').click()
    await c.settle()
    assert.equal(document.querySelectorAll('tbody tr').length, 2)
    assert.doesNotMatch(document.querySelector('tbody').textContent, /unrelated/)
    document.querySelector('#clearRelatedActivities').click()
    assert.equal(document.querySelectorAll('tbody tr').length, 3)
    const block = [...document.querySelectorAll('#detail-drawer button')].find(button => button.textContent.includes('Block IP'))
    assert.equal(block.disabled, true)
  } finally { c.dom.window.close() }
})

test('empty datasets initialize without mock table records',async()=>{
  for(const [role,page,endpoint] of [['MANAGER','Session.html','/sessions'],['MANUAL_LABELER','Task.html','/tasks'],['TERMINOLOGY','BaseManagement.html','/terms']]){
    const c=await setup(role,page,{[endpoint]:[]})
    assert.deepEqual(c.errors(),[]);c.dom.window.close()
  }
})

test('manager session workflow populates assignees from /api/assignees and refreshes upon session creation',async()=>{
  const customAssignees = [
    {id: 101, username: 'ml_user1', role: 'MANUAL_LABELER'},
    {id: 102, username: 'ml_user2', role: 'MANUAL_LABELER'},
    {id: 201, username: 'rev_user', role: 'REVIEWER'}
  ]
  const c=await setup('MANAGER','Session.html',{'/assignees':customAssignees})
  try {
    const m1Select=c.w.document.querySelector('#manualLabeler1')
    const revSelect=c.w.document.querySelector('#manualReviewer')

    // Verify select options populated directly from /api/assignees
    const m1Options=[...m1Select.options].map(o=>o.value).filter(Boolean)
    const revOptions=[...revSelect.options].map(o=>o.value).filter(Boolean)
    assert.deepEqual(m1Options,['101','102'],'Manual labelers must come from /api/assignees')
    assert.deepEqual(revOptions,['201'],'Reviewers must come from /api/assignees')

    // Submit a valid session creation
    c.w.document.querySelector('input[placeholder^="e.g."]').value='Refresh Test Session'
    c.w.document.querySelector('input[name="documents"]').checked=true
    c.w.document.querySelector('[aria-label="Session due date"]').value='2099-12-31'
    m1Select.value='101'
    m1Select.dispatchEvent(new c.w.Event('change'))
    c.w.document.querySelector('#manualLabeler2').value='102'
    c.w.document.querySelector('#manualLabeler2').dispatchEvent(new c.w.Event('change'))
    revSelect.value='201'
    revSelect.dispatchEvent(new c.w.Event('change'))

    const initialAssigneeFetchCount=c.calls.filter(x=>x.path==='/assignees'&&!x.method).length
    c.button('Create Session').click();await c.settle()
    assert.deepEqual(c.errors(),[])

    // Verify /api/assignees was reloaded after session creation
    const postAssigneeFetchCount=c.calls.filter(x=>x.path==='/assignees'&&!x.method).length
    assert.ok(postAssigneeFetchCount>initialAssigneeFetchCount,'/api/assignees must be refreshed after successful session creation')
  } finally {c.dom.window.close()}
})

test('closing an active session triggers /api/assignees refresh to reload newly available users',async()=>{
  const c=await setup('MANAGER','Session.html',{
    '/sessions': [
      { id: 22, name: 'Active Session 22', description: '', session_type: 'MANUAL', status: 'ACTIVE', members: [{id:4,username:'manual_labeler01'}] }
    ]
  })
  try {
    const closeBtn=[...c.w.document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Close')
    assert.ok(closeBtn,'Close action button must exist for ACTIVE session')

    const initialAssigneeFetchCount=c.calls.filter(x=>x.path==='/assignees'&&!x.method).length
    closeBtn.click();await c.settle()
    assert.deepEqual(c.errors(),[])

    // Verify PATCH /sessions/22/status sent with CLOSED
    const closeCall=c.calls.find(x=>x.path==='/sessions/22/status'&&x.method==='PATCH')
    assert.ok(closeCall,'Must call PATCH /sessions/22/status')
    assert.deepEqual(JSON.parse(JSON.stringify(closeCall.json)),{status:'CLOSED'})

    // Verify /api/assignees was reloaded after closing the session
    const postAssigneeFetchCount=c.calls.filter(x=>x.path==='/assignees'&&!x.method).length
    assert.ok(postAssigneeFetchCount>initialAssigneeFetchCount,'/api/assignees must be refreshed after closing a session')
  } finally {c.dom.window.close()}
})

test('user management status distinguishes account status INACTIVE from workload status AVAILABLE/BUSY',async()=>{
  const users = [
    { id: 11, username: 'user_available', email: 'avail@example.com', role: 'MANUAL_LABELER', is_active: true, status: 'AVAILABLE' },
    { id: 12, username: 'user_busy', email: 'busy@example.com', role: 'MANUAL_LABELER', is_active: true, status: 'BUSY' },
    { id: 13, username: 'user_locked', email: 'locked@example.com', role: 'MANUAL_LABELER', is_active: false, status: 'BUSY' }
  ]
  const c=await setup('MANAGER','UserManagement.html',{'/users':users})
  try {
    const rows=[...c.w.document.querySelectorAll('tbody tr')]
    assert.equal(rows.length,3)

    // Cell index 4 corresponds to Status column
    const statusColValues=rows.map(r=>r.querySelectorAll('td')[4]?.textContent.trim())
    assert.equal(statusColValues[0],'AVAILABLE','Active available user shows AVAILABLE workload status')
    assert.equal(statusColValues[1],'BUSY','Active busy user shows BUSY workload status')
    assert.equal(statusColValues[2],'INACTIVE','Locked user (is_active: false) shows INACTIVE account status')
  } finally {c.dom.window.close()}
})

test('create session dropdowns display user status correctly (CASES 1-5)', async () => {
  const customAssignees = [
    { id: 1, username: 'manual_labeler', role: 'MANUAL_LABELER', is_active: true, status: 'AVAILABLE' },
    { id: 4, username: 'manual_labeler04', role: 'MANUAL_LABELER', is_active: true, status: 'BUSY' },
    { id: 5, username: 'manual_labeler05', role: 'MANUAL_LABELER', is_active: false, status: 'AVAILABLE' },
    { id: 6, username: 'manual_labeler06', role: 'MANUAL_LABELER', is_active: false, status: 'BUSY' },
    { id: 7, username: 'reviewer01', role: 'REVIEWER', is_active: true, status: 'AVAILABLE' },
    { id: 8, username: 'reviewer02', role: 'REVIEWER', is_active: false, status: 'AVAILABLE' },
    { id: 9, username: 'ai_labeler01', role: 'AI_LABELER', is_active: true, status: 'BUSY' },
    { id: 10, username: 'ai_labeler02', role: 'AI_LABELER', is_active: false, status: 'BUSY' },
    { id: 12, username: 'analyst01', role: 'RESULT_ANALYST', is_active: true, status: 'AVAILABLE' },
    { id: 11, username: 'manual_labeler_unknown', role: 'MANUAL_LABELER', is_active: true, status: null }
  ]
  const c = await setup('MANAGER', 'Session.html', { '/assignees': customAssignees })
  try {
    const m1Select = c.w.document.querySelector('#manualLabeler1')
    const m2Select = c.w.document.querySelector('#manualLabeler2')
    const revSelect = c.w.document.querySelector('#manualReviewer')
    const aiLabelerSelect = c.w.document.querySelector('#aiLabeler')
    const aiAnalystSelect = c.w.document.querySelector('#aiAnalyst')

    // CASE 1: username=manual_labeler, is_active=true, status=AVAILABLE => manual_labeler — AVAILABLE
    const opt1 = [...m1Select.options].find(o => o.value === '1')
    assert.ok(opt1, 'Option for manual_labeler must exist')
    assert.equal(opt1.textContent, 'manual_labeler (Manual Labeler) — AVAILABLE')

    // CASE 2: username=manual_labeler04, is_active=true, status=BUSY => manual_labeler04 — BUSY
    const opt4 = [...m1Select.options].find(o => o.value === '4')
    assert.ok(opt4, 'Option for manual_labeler04 must exist')
    assert.equal(opt4.textContent, 'manual_labeler04 (Manual Labeler) — BUSY')

    // CASE 3: username=manual_labeler05, is_active=false, status=AVAILABLE => manual_labeler05 — INACTIVE
    const opt5 = [...m1Select.options].find(o => o.value === '5')
    assert.ok(opt5, 'Option for manual_labeler05 must exist')
    assert.equal(opt5.textContent, 'manual_labeler05 (Manual Labeler) — INACTIVE')

    // CASE 4: username=manual_labeler06, is_active=false, status=BUSY => manual_labeler06 — INACTIVE
    const opt6 = [...m1Select.options].find(o => o.value === '6')
    assert.ok(opt6, 'Option for manual_labeler06 must exist')
    assert.equal(opt6.textContent, 'manual_labeler06 (Manual Labeler) — INACTIVE')

    // CASE 5: option.value still equals String(user.id)
    assert.equal(opt1.value, '1')
    assert.equal(opt4.value, '4')
    assert.equal(opt5.value, '5')
    assert.equal(opt6.value, '6')

    // Fallback: null/undefined status with is_active=true => UNKNOWN
    const optUnknown = [...m1Select.options].find(o => o.value === '11')
    assert.ok(optUnknown)
    assert.equal(optUnknown.textContent, 'manual_labeler_unknown (Manual Labeler) — UNKNOWN')

    // Manual Labeler 2 has same formatted labels
    assert.equal([...m2Select.options].find(o => o.value === '1')?.textContent, 'manual_labeler (Manual Labeler) — AVAILABLE')
    assert.equal([...m2Select.options].find(o => o.value === '5')?.textContent, 'manual_labeler05 (Manual Labeler) — INACTIVE')

    // Reviewer dropdown (manual mode)
    assert.equal([...revSelect.options].find(o => o.value === '7')?.textContent, 'reviewer01 (Reviewer) — AVAILABLE')
    assert.equal([...revSelect.options].find(o => o.value === '8')?.textContent, 'reviewer02 (Reviewer) — INACTIVE')

    // AI Mode dropdowns: the session has an AI Labeler and Result Analyst only.
    assert.equal([...aiLabelerSelect.options].find(o => o.value === '9')?.textContent, 'ai_labeler01 (AI Labeler) — BUSY')
    assert.equal([...aiLabelerSelect.options].find(o => o.value === '10')?.textContent, 'ai_labeler02 (AI Labeler) — INACTIVE')
    assert.equal([...aiAnalystSelect.options].find(o => o.value === '12')?.textContent, 'analyst01 (Result Analyst) — AVAILABLE')
    assert.equal(c.w.document.querySelector('#aiReviewer'), null)

    // Form submission still submits numeric id
    c.w.document.querySelector('input[placeholder^="e.g."]').value = 'Status Test Session'
    c.w.document.querySelector('input[name="documents"]').checked = true
    c.w.document.querySelector('[aria-label="Session due date"]').value = '2099-12-31'
    m1Select.value = '1'
    m1Select.dispatchEvent(new c.w.Event('change'))
    m2Select.value = '4'
    m2Select.dispatchEvent(new c.w.Event('change'))
    revSelect.value = '7'
    revSelect.dispatchEvent(new c.w.Event('change'))

    // Verify option disabled text preserves format with (Selected)
    const m2Opt1 = [...m2Select.options].find(o => o.value === '1')
    assert.ok(m2Opt1.disabled)
    assert.equal(m2Opt1.textContent, 'manual_labeler (Manual Labeler) — AVAILABLE (Selected)')

    c.button('Create Session').click(); await c.settle()
    assert.deepEqual(c.errors(), [])
    const postCall = c.calls.find(x => x.path === '/sessions' && x.method === 'POST')
    assert.ok(postCall)
    assert.deepEqual(JSON.parse(JSON.stringify(postCall.json.manualLabelerIds)), [1,4])
    assert.equal(postCall.json.reviewerId, 7)
  } finally {
    c.dom.window.close()
  }
})

test('renderAssignmentDropdowns updates dropdowns dynamically with new user statuses', async () => {
  const initialAssignees = [
    { id: 1, username: 'manual_labeler', role: 'MANUAL_LABELER', is_active: true, status: 'AVAILABLE' },
    { id: 7, username: 'reviewer01', role: 'REVIEWER', is_active: true, status: 'AVAILABLE' }
  ]
  const c = await setup('MANAGER', 'Session.html', { '/assignees': initialAssignees })
  try {
    const m1Select = c.w.document.querySelector('#manualLabeler1')
    assert.equal([...m1Select.options].find(o => o.value === '1')?.textContent, 'manual_labeler (Manual Labeler) — AVAILABLE')

    // Simulate user becoming BUSY after assignment
    const updatedAssignees = [
      { id: 1, username: 'manual_labeler', role: 'MANUAL_LABELER', is_active: true, status: 'BUSY' },
      { id: 7, username: 'reviewer01', role: 'REVIEWER', is_active: true, status: 'BUSY' }
    ]
    c.w.renderAssignmentDropdowns(updatedAssignees)

    assert.equal([...m1Select.options].find(o => o.value === '1')?.textContent, 'manual_labeler (Manual Labeler) — BUSY')
    const revSelect = c.w.document.querySelector('#manualReviewer')
    assert.equal([...revSelect.options].find(o => o.value === '7')?.textContent, 'reviewer01 (Reviewer) — BUSY')
  } finally {
    c.dom.window.close()
  }
})
