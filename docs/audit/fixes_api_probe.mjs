// Run only against the disposable local audit database and backend.
import assert from 'node:assert/strict'

if (process.env.AAIR_FIXES_ISOLATED !== 'yes' || !process.env.AUDIT_PASSWORD) throw Error('Isolated audit credentials required')
const base = 'http://127.0.0.1:18089/api'
const results = []
const runId = Date.now()
class Client {
  cookies = new Map()
  async call(path, method = 'GET', body, csrf = true) {
    if (method !== 'GET' && csrf && !this.cookies.has('XSRF-TOKEN')) await this.call('/auth/csrf')
    const headers = { Cookie: [...this.cookies].map(([k,v]) => `${k}=${v}`).join('; ') }
    if (method !== 'GET' && csrf) headers['X-XSRF-TOKEN'] = this.cookies.get('XSRF-TOKEN')
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
    const response = await fetch(base + path, { method, headers, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) })
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';', 1)[0], at = pair.indexOf('=')
      this.cookies.set(pair.slice(0, at), pair.slice(at + 1))
    }
    return { status: response.status, data: await response.json().catch(() => null) }
  }
  async login(username) {
    const r = await this.call('/auth/login', 'POST', { username, password: process.env.AUDIT_PASSWORD })
    assert.equal(r.status, 200, `login ${username}`)
    return this
  }
}
function check(name, actual, expected) { assert.equal(actual, expected, name); results.push({ check: name, status: actual }) }
function pdf() {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>','<< /Length 0 >>\nstream\n\nendstream']
  let text = '%PDF-1.4\n', offsets = [0]
  objects.forEach((obj, i) => { offsets.push(Buffer.byteLength(text)); text += `${i+1} 0 obj\n${obj}\nendobj\n` })
  const xref = Buffer.byteLength(text)
  text += `xref\n0 5\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Blob([text], { type: 'application/pdf' })
}
const guest = new Client()
check('guest permission matrix', (await guest.call('/permissions?role=ADMIN')).status, 401)
check('missing CSRF on login', (await guest.call('/auth/login','POST',{username:'local_user',password:process.env.AUDIT_PASSWORD},false)).status,403)
const manager = await new Client().login('local_manager')
const low = await new Client().login('local_user')
check('user denied admin matrix', (await low.call('/permissions?role=ADMIN')).status,403)
check('manager reads admin matrix', (await manager.call('/permissions?role=ADMIN')).status,200)
const reviewerMatrix = await manager.call('/permissions?role=REVIEWER')
check('manager reads reviewer matrix', reviewerMatrix.status,200)
assert.equal(reviewerMatrix.data.data.readOnly,true)
assert.equal(reviewerMatrix.data.data.scope,'ASSIGNED_WORKFLOW')
assert.ok(reviewerMatrix.data.data.features.some(f=>f.key==='TASKS' && f.actions.READ))
check('manager cannot edit matrix', (await manager.call('/permissions/ADMIN','PUT',{permissions:[]})).status,403)
const roles = (await manager.call('/assignees')).data.data
const id = name => { const user = roles.find(u => u.username === name); assert.ok(user, `missing ${name}`); return user.id }
const form = new FormData()
form.append('metadata', new Blob([JSON.stringify({title:'Audit PDF',documentType:'PDF'})], {type:'application/json'}))
form.append('file', pdf(), 'audit.pdf')
const uploaded = await manager.call('/documents','POST',form)
check('upload fixture', uploaded.status,201)
const doc = uploaded.data.data.id
async function session(mode, labelers, reviewer) {
  const r = await manager.call('/sessions','POST',{name:`Audit ${mode} ${runId}`,sessionType:'MANUAL',dueAt:new Date(Date.now()+86400000).toISOString().slice(0,19),documents:[doc],manualLabelerIds:labelers.map(id),reviewerId:id(reviewer),assistanceMode:mode})
  if (r.status !== 201) throw Error(`Create ${mode}: HTTP ${r.status} ${JSON.stringify(r.data)}`)
  check(`create ${mode}`,r.status,201)
  const tasks = (await manager.call(`/tasks?sessionId=${r.data.data.id}&type=MANUAL`)).data.data
  assert.equal(tasks.length,2)
  return {session:r.data.data.id,tasks}
}
const none = await session('NONE',['local_manual_labeler','local_manual_labeler_2'],'local_reviewer')
assert.equal((await manager.call(`/sessions/${none.session}/manual-ai`)).data.data.length,0)
for (const task of none.tasks) {
  const name = roles.find(u => u.id === task.assigned_to).username
  const client = await new Client().login(name)
  check(`start NONE ${name}`,(await client.call(`/tasks/${task.id}/start`,'POST')).status,200)
}
const assisted = await session('AI_ASSISTED',['audit_manual_3','audit_manual_4'],'audit_reviewer_2')
const labeler = await new Client().login('audit_manual_3')
const task = assisted.tasks.find(t => t.assigned_to === id('audit_manual_3'))
check('assisted start blocked before AI', (await labeler.call(`/tasks/${task.id}/start`,'POST')).status,409)
let job
for (let i=0;i<30;i++) {
  job=(await manager.call(`/sessions/${assisted.session}/manual-ai`)).data.data[0]
  if (job.status==='FAILED') break
  await new Promise(r=>setTimeout(r,1000))
}
assert.equal(job.status,'FAILED','AI without credentials fails locally')
const switchPath=`/sessions/${assisted.session}/manual-ai/${doc}/switch-to-manual`
check('labeler cannot switch', (await labeler.call(switchPath,'POST',{reason:'test'})).status,403)
check('manager switches failed document', (await manager.call(switchPath,'POST',{reason:'AI unavailable'})).status,200)
check('retry after switch denied', (await manager.call(`/sessions/${assisted.session}/manual-ai/${doc}/retry`,'POST')).status,409)
check('start after switch', (await labeler.call(`/tasks/${task.id}/start`,'POST')).status,200)
for(let i=0;i<62;i++) assert.equal((await manager.call('/auth/login','POST',{username:'local_manager',password:process.env.AUDIT_PASSWORD})).status,200)
results.push({check:'62 valid logins on same IP',status:200})
const bad = new Client()
const invalidUser = 'audit_invalid_' + Date.now()
for(let i=0;i<10;i++) assert.equal((await bad.call('/auth/login','POST',{username:invalidUser,password:'incorrect'})).status,401)
check('failed login limit', (await bad.call('/auth/login','POST',{username:invalidUser,password:'incorrect'})).status,429)
console.log(JSON.stringify(results,null,2))
