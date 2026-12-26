import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const root = resolve(import.meta.dirname, '../mpa')
const source = readFileSync(resolve(root, 'main/JavaScript/api.js'), 'utf8')

function load(fetch) {
  const dom = new JSDOM('', {
    url: 'http://localhost:5173/main/HTML/User/AILabeling/Task.html',
    runScripts: 'outside-only',
  })
  dom.window.Headers = Headers
  dom.window.fetch = fetch
  dom.window.eval(source)
  return dom
}

test('state-changing requests use credentials and CSRF without bearer storage', async () => {
  const calls = []
  const dom = load(async (url, init = {}) => {
    calls.push([url, init])
    if (url.endsWith('/auth/csrf')) return { ok: true, status: 200, json: async () => ({ token: 'csrf-token' }) }
    return { ok: true, status: 200, json: async () => ({ success: true, data: { saved: true } }) }
  })

  dom.window.AAIR.saveSession('must-not-be-stored', { id: 1, role: 'ADMIN' })
  assert.deepEqual(await dom.window.AAIR.request('/tasks/1/submit', { method: 'POST' }), { saved: true })
  assert.equal(dom.window.sessionStorage.getItem('aair_access_token'), null)
  assert.equal(dom.window.localStorage.getItem('aair_access_token'), null)
  assert.equal(calls[1][1].credentials, 'include')
  assert.equal(calls[1][1].headers.get('X-XSRF-TOKEN'), 'csrf-token')
  dom.window.close()
})

test('an API 401 clears cached user state and redirects to login', async () => {
  const dom = load(async (url) => {
    if (url.endsWith('/auth/csrf')) return { ok: true, status: 200, json: async () => ({ token: 'csrf-token' }) }
    return { ok: false, status: 401, json: async () => ({ message: 'Unauthorized' }) }
  })
  dom.window.sessionStorage.setItem('aair_user', JSON.stringify({ id: 1, role: 'ADMIN' }))
  await assert.rejects(dom.window.AAIR.request('/documents/1/file', { blob: true }), /Unauthorized/)
  assert.equal(dom.window.sessionStorage.getItem('aair_user'), null)
  dom.window.close()
})

test('guard validates the HttpOnly-cookie session before allowing a role page', async () => {
  const paths = []
  const dom = load(async (url, init = {}) => {
    paths.push(new URL(url).pathname)
    assert.equal(init.credentials, 'include')
    return { ok: true, status: 200, json: async () => ({ success: true, data: { id: 7, username: 'ai_labeler01', role: 'AI_LABELER' } }) }
  })
  const user = await dom.window.AAIR.guard()
  assert.equal(user.role, 'AI_LABELER')
  assert.deepEqual(paths, ['/api/auth/me'])
  dom.window.close()
})

test('saveSession keeps only routing metadata in sessionStorage', () => {
  const dom = load(async () => ({ ok: true, status: 200, json: async () => ({}) }))
  dom.window.AAIR.saveSession('signed-token', { id: 2, username: 'reviewer01', role: 'REVIEWER' })
  assert.equal(dom.window.sessionStorage.getItem('aair_access_token'), null)
  assert.equal(dom.window.localStorage.getItem('aair_access_token'), null)
  assert.deepEqual(JSON.parse(dom.window.sessionStorage.getItem('aair_user')), {
    id: 2, username: 'reviewer01', role: 'REVIEWER',
  })
  assert.equal(dom.window.localStorage.getItem('aair_user'), null)
  dom.window.close()
})

test('a temporary password sends the user to the change-password page', async () => {
  const dom = load(async () => ({ ok: true, status: 200, json: async () => ({ data: { id: 7, role: 'AI_LABELER', mustChangePassword: true } }) }))
  assert.equal(await dom.window.AAIR.guard(), null, 'Role pages must not start loading')
  dom.window.close()
})

test('the change-password page checks the confirmation, saves and reports server errors', async () => {
  const html = readFileSync(resolve(root, 'main/HTML/Home/changePassword.html'), 'utf8')
  const dom = new JSDOM(html, { url: 'http://localhost:5173/main/HTML/Home/changePassword.html', runScripts: 'outside-only' })
  const w = dom.window, calls = []
  const settle = () => new Promise(done => setTimeout(done, 5))
  let saved = null
  w.AAIR = {
    homes: {}, home: role => `#${role}`, logout() {}, saveSession: (_token, user) => { saved = user },
    request: async (path, options) => {
      if (path === '/auth/me') return { role: 'REVIEWER', mustChangePassword: true }
      calls.push([path, options.method, { ...options.json }])
      if (calls.length === 1) throw new Error('The current password is incorrect')
      return { user: { role: 'REVIEWER' } }
    },
  }
  w.eval(readFileSync(resolve(root, 'main/JavaScript/changePassword.js'), 'utf8'))
  await settle()
  const field = id => w.document.getElementById(id), error = field('loginError')
  assert.match(field('changePasswordIntro').textContent, /temporary password/)
  const submit = async () => { field('changePasswordForm').dispatchEvent(new w.Event('submit', { cancelable: true })); await settle() }
  field('currentPassword').value = 'old-pass-1'; field('newPassword').value = 'new-pass-1'; field('confirmPassword').value = 'other'
  await submit()
  assert.equal(calls.length, 0); assert.match(error.textContent, /do not match/)
  field('confirmPassword').value = 'new-pass-1'
  await submit()
  assert.match(error.textContent, /incorrect/); assert.equal(w.location.hash, '')
  await submit()
  assert.deepEqual(calls[1], ['/profile/password', 'PUT', { currentPassword: 'old-pass-1', newPassword: 'new-pass-1' }])
  assert.equal(saved.role, 'REVIEWER'); assert.equal(w.location.hash, '#REVIEWER')
  dom.window.close()
})
