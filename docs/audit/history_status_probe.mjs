// Run only against the disposable local audit backend with available seed accounts.
import assert from 'node:assert/strict'

if (process.env.AAIR_FIXES_ISOLATED !== 'yes' || !process.env.AUDIT_PASSWORD) throw Error('Isolated audit environment required')
const base = 'http://127.0.0.1:18089/api'
class Client {
  cookies = new Map()
  async call(path, method = 'GET', body) {
    if (method !== 'GET' && !this.cookies.has('XSRF-TOKEN')) await this.call('/auth/csrf')
    const headers = { Cookie: [...this.cookies].map(([k,v]) => `${k}=${v}`).join('; ') }
    if (method !== 'GET') headers['X-XSRF-TOKEN'] = this.cookies.get('XSRF-TOKEN')
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
    const response = await fetch(base + path, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined })
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';',1)[0], at = pair.indexOf('=')
      this.cookies.set(pair.slice(0,at),pair.slice(at+1))
    }
    const result = await response.json().catch(() => null)
    assert.ok(response.ok, `${method} ${path} returned ${response.status}`)
    return result?.data
  }
  async login(username) {
    await this.call('/auth/login','POST',{username,password:process.env.AUDIT_PASSWORD})
    return this
  }
}
function pdf() {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>','<< /Length 0 >>\nstream\n\nendstream']
  let text = '%PDF-1.4\n', offsets = []
  objects.forEach((obj,i) => { offsets.push(Buffer.byteLength(text)); text += `${i+1} 0 obj\n${obj}\nendobj\n` })
  const xref = Buffer.byteLength(text)
  text += `xref\n0 5\n0000000000 65535 f \n${offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Blob([text],{type:'application/pdf'})
}
const manager = await new Client().login('local_manager')
const users = await manager.call('/assignees')
const id = name => users.find(user=>user.username===name).id
const form = new FormData()
form.append('metadata',new Blob([JSON.stringify({title:'History audit PDF',documentType:'PDF'})],{type:'application/json'}))
form.append('file',pdf(),'history.pdf')
const doc = await manager.call('/documents','POST',form)
const session = await manager.call('/sessions','POST',{
  name:'History audit '+Date.now(),sessionType:'MANUAL',assistanceMode:'NONE',
  dueAt:new Date(Date.now()+86400000).toISOString().slice(0,19),documents:[doc.id],
  manualLabelerIds:[id('local_manual_labeler'),id('local_manual_labeler_2')],reviewerId:id('local_reviewer')
})
const labeler = await new Client().login('local_manual_labeler')
const list = () => labeler.call(`/tasks?type=MANUAL&sessionId=${session.id}`)
const task = (await list())[0]
assert.equal(task.status,'PENDING')
assert.equal(task.has_saved_work,false)
await labeler.call(`/tasks/${task.id}/manual-draft`,'PUT',{
  revision:0,labels:[{labelName:'Revenue',labelValue:'42',sourcePage:1}]
})
const saved = (await list())[0]
assert.equal(saved.status,'IN_PROGRESS')
assert.equal(saved.has_saved_work,true)
assert.ok(saved.last_activity_at)
console.log('PASS: pending → in progress on save; history returns saved work and activity')
