import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const root = resolve(import.meta.dirname, '../mpa')
const read = file => readFileSync(resolve(root, file), 'utf8')
const source = read('main/JavaScript/workspaceShell.js')
const directories = { ADMIN: 'Admin', MANAGER: 'Manager', USER: 'User/Basic', AI_LABELER: 'User/AILabeling', MANUAL_LABELER: 'User/ManualLabeling', REVIEWER: 'User/ManualReview', RESULT_ANALYST: 'User/ResultAnalysis', TERMINOLOGY: 'User/Terminology' }
const settle = () => new Promise(resolve => setTimeout(resolve, 15))
function setup(role = 'MANAGER', page = 'Dashboard.html', width = 1440, stored) {
  const file = `main/HTML/${directories[role]}/${page}`
  const dom = new JSDOM(read(file), { url: `http://localhost:5173/${file}`, runScripts: 'outside-only' })
  const w = dom.window
  Object.defineProperty(w, 'innerWidth', { value: width, writable: true })
  if (stored) w.localStorage.setItem('aair:workspace:sidebar', stored)
  const calls = []
  w.AAIR = { request: (...args) => { calls.push(args); throw new Error('The shell must not request business data') }, guard: () => { calls.push('guard'); throw new Error('The shell must reuse the page identity') }, logout: () => calls.push('logout') }
  w.confirm = () => true
  w.eval(source)
  return { dom, w, calls }
}

for (const [role, directory] of Object.entries(directories)) {
  test(`${role}: all existing pages mount one role-scoped shell without API calls`, async () => {
    for (const page of readdirSync(resolve(root, 'main/HTML', directory)).filter(file => file.endsWith('.html') && file !== 'navbar.html' && !(role === 'ADMIN' && file === 'Task.html'))) {
      const { w, calls } = setup(role, page)
      try {
        w.AAIRWorkspaceShell.mount({ role, username: 'Researcher <b>01</b>' })
        w.eval(source)
        await settle()
        assert.equal(w.document.querySelectorAll('#aair-workspace-shell').length, 1, page)
        assert.equal(w.document.querySelector('.aair-ws-menu-name').textContent, 'Researcher <b>01</b>')
        assert.equal(w.document.querySelector('.aair-ws-menu-name b'), null)
        const links = [...w.document.querySelectorAll('.aair-ws-navigation a')]
        assert.ok(links.length)
        assert.ok(links.every(link => link.pathname.startsWith(`/main/HTML/${directory}/`)))
        assert.equal(links.some(link => link.pathname.endsWith('SystemMonitoring.html')), false)
        if (page !== 'SystemMonitoring.html') assert.equal(links.filter(link => link.getAttribute('aria-current') === 'page').length, 1)
        assert.deepEqual(calls, [])
      } finally { w.close() }
    }
  })
}

test('command menu searches role pages, wraps selection and restores a draft field focus', () => {
  const { w, calls } = setup()
  try {
    const draft = w.document.createElement('input'); draft.value = 'Keep this unsaved draft'; w.document.querySelector('main').append(draft); draft.focus()
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }))
    const backdrop = w.document.querySelector('.aair-ws-command-backdrop')
    const input = backdrop.querySelector('input')
    assert.equal(backdrop.hidden, false)
    assert.equal(w.document.activeElement, input)
    input.value = 'sess'; input.dispatchEvent(new w.Event('input', { bubbles: true }))
    assert.equal(backdrop.querySelectorAll('a').length, 1)
    assert.equal(backdrop.querySelector('a').textContent, 'Sessions')
    input.value = ''; input.dispatchEvent(new w.Event('input', { bubbles: true }))
    input.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    assert.equal(backdrop.querySelector('.is-selected').textContent, 'Statistics')
    input.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    assert.equal(backdrop.hidden, true)
    assert.equal(w.document.activeElement, draft)
    assert.equal(draft.value, 'Keep this unsaved draft')
    assert.deepEqual(calls, [])
  } finally { w.close() }
})

test('command dialog traps keyboard focus and reports no matches without business requests', () => {
  const { w, calls } = setup('ADMIN')
  try {
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'K', metaKey: true, bubbles: true, cancelable: true }))
    const dialog = w.document.querySelector('.aair-ws-command')
    const input = dialog.querySelector('input')
    const last = dialog.querySelector('a:last-of-type'); last.focus()
    last.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    assert.equal(w.document.activeElement, dialog.querySelector('button'))
    input.value = 'not a real page'; input.dispatchEvent(new w.Event('input'))
    assert.equal(dialog.querySelectorAll('a').length, 0)
    assert.match(dialog.querySelector('.aair-ws-command-empty').textContent, /No matching pages/)
    assert.deepEqual(calls, [])
  } finally { w.close() }
})

test('desktop sidebar preference persists and task pages default to a compact rail', () => {
  const { w } = setup('MANAGER', 'Dashboard.html', 1440, 'collapsed')
  try {
    assert.ok(w.document.body.classList.contains('aair-ws-collapsed'))
    w.document.querySelector('.aair-ws-topbar > button').click()
    assert.equal(w.document.body.classList.contains('aair-ws-collapsed'), false)
    assert.equal(w.localStorage.getItem('aair:workspace:sidebar'), 'expanded')
  } finally { w.close() }
  const task = setup('AI_LABELER', 'Task.html')
  try { assert.ok(task.w.document.body.classList.contains('aair-ws-collapsed')) } finally { task.w.close() }
})

test('mobile More contains all role destinations and Escape restores the trigger', () => {
  const { w } = setup('MANAGER', 'Statistics.html', 390)
  try {
    assert.equal(w.document.querySelectorAll('.aair-ws-bottom-nav a').length, 4)
    const more = w.document.querySelector('.aair-ws-bottom-nav button')
    more.click()
    const panel = w.document.getElementById(more.getAttribute('aria-controls'))
    assert.equal(panel.hidden, false)
    assert.equal(panel.querySelectorAll('a').length, 6)
    assert.ok(panel.querySelector('a[href$="PermissionManagement.html"]'))
    assert.equal(panel.querySelector('[aria-current="page"]').textContent, 'Statistics')
    panel.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    assert.equal(panel.hidden, true)
    assert.equal(w.document.activeElement, more)
  } finally { w.close() }
})

test('account menu renders authenticated identity and delegates logout to the existing API client', () => {
  const { w, calls } = setup('USER')
  try {
    w.AAIRWorkspaceShell.mount({ role: 'USER', username: 'researcher01' })
    const trigger = w.document.querySelector('.aair-ws-account-toggle')
    trigger.click()
    const menu = w.document.querySelector('.aair-ws-account-menu')
    assert.equal(menu.hidden, false)
    assert.equal(menu.querySelector('b').textContent, 'researcher01')
    menu.querySelector('[aria-label="Log out"]').click()
    assert.deepEqual(calls, ['logout'])
    trigger.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    assert.equal(menu.hidden, true)
    assert.equal(w.document.activeElement, trigger)
    assert.equal(w.document.querySelector('.aair-ws-navigation').children.length, 1, 'Basic User stays read-only with its existing destination')
  } finally { w.close() }
})

test('shell survives a failed page render and does not intercept an existing model selector', async () => {
  const { w } = setup('AI_LABELER', 'Task.html')
  try {
    const model = w.document.querySelector('header select')
    assert.ok(model)
    assert.equal(model.closest('#aair-workspace-shell'), null)
    w.document.querySelector('main').replaceChildren(w.document.createTextNode('Unable to load data.'))
    await settle()
    assert.ok(w.document.querySelector('.aair-ws-navigation'))
    w.document.querySelector('.aair-ws-search-button').click()
    assert.equal(w.document.querySelector('.aair-ws-command-backdrop').hidden, false)
  } finally { w.close() }
})

test('filter chips reset the existing select through its original change event', async () => {
  const { w, calls } = setup('MANUAL_LABELER', 'ViewAll.html')
  try {
    const select = w.document.getElementById('taskStatusFilter')
    select.replaceChildren(new w.Option('All statuses', ''), new w.Option('In progress', 'IN_PROGRESS'))
    let changed = 0; select.addEventListener('change', () => changed++)
    w.AAIRWorkspaceShell.mount({ role: 'MANUAL_LABELER', username: 'Labeler' })
    select.selectedIndex = 1; select.dispatchEvent(new w.Event('change', { bubbles: true }))
    await settle()
    const chip = w.document.querySelector('.aair-ws-filter-chip')
    assert.ok(chip)
    chip.click()
    assert.equal(select.value, '')
    assert.equal(changed, 2)
    assert.deepEqual(calls, [])
  } finally { w.close() }
})

test('mobile workspace tabs retain annotation drafts and describe the controlled panels', () => {
  const { w, calls } = setup('MANUAL_LABELER', 'Task.html', 390)
  try {
    const main = w.document.querySelector('main')
    main.children[0].classList.add('workspace-pdf-pane')
    main.children[1].classList.add('workspace-data-pane')
    const draft = w.document.createElement('textarea'); draft.value = 'Preserve my annotation'; main.children[1].append(draft)
    w.AAIRWorkspaceShell.mount({ role: 'MANUAL_LABELER', username: 'Labeler' })
    const tabs = [...w.document.querySelectorAll('.aair-ws-task-tabs button')]
    assert.equal(tabs.length, 2)
    tabs.forEach(tab => tab.getAttribute('aria-controls').split(' ').forEach(id => assert.ok(w.document.getElementById(id))))
    tabs[0].click(); assert.equal(w.document.body.dataset.workspaceView, 'pdf')
    tabs[1].click(); assert.equal(w.document.body.dataset.workspaceView, 'results')
    assert.equal(draft.value, 'Preserve my annotation')
    assert.deepEqual(calls, [])
  } finally { w.close() }
})

test('existing create dialog traps focus and Escape closes it through its original handler', async () => {
  const { w } = setup('MANAGER', 'Session.html')
  try {
    w.AAIRWorkspaceShell.mount({ role: 'MANAGER', username: 'Manager' })
    const overlay = w.document.getElementById('modalOverlay')
    w.toggleModal = () => overlay.classList.toggle('hidden')
    const opener = w.document.createElement('button'); opener.textContent = 'Create session'; opener.addEventListener('click', () => w.toggleModal()); w.document.querySelector('main').append(opener)
    opener.focus(); opener.click(); await settle()
    assert.equal(overlay.classList.contains('hidden'), false)
    assert.ok(overlay.contains(w.document.activeElement))
    assert.equal(overlay.querySelector('#modalContent').getAttribute('role'), 'dialog')
    const focusable = [...overlay.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(item => !item.hidden && !item.disabled && !item.closest('[hidden],.hidden'))
    focusable[focusable.length - 1].focus()
    w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    assert.equal(w.document.activeElement, focusable[0])
    w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await settle()
    assert.equal(overlay.classList.contains('hidden'), true)
    assert.equal(w.document.activeElement, opener)
  } finally { w.close() }
})

test('account guidelines reuse the existing modal and restore the visible account trigger', () => {
  const { w, calls } = setup('RESULT_ANALYST', 'Task.html')
  try {
    w.eval(read('main/JavaScript/guidelineModal.js'))
    const account = w.document.querySelector('.aair-ws-account-toggle'); account.click()
    w.document.querySelector('[data-ws-guidelines]').click()
    const modal = w.document.querySelector('.guideline-modal')
    assert.equal(modal.hidden, false)
    assert.equal(w.document.querySelector('.aair-ws-account-menu').hidden, true)
    modal.querySelector('[data-guide-close]').click()
    assert.equal(modal.hidden, true)
    assert.equal(w.document.activeElement, account)
    assert.deepEqual(calls, [])
  } finally { w.close() }
})

test('workspace theme toggle switches between Light Ice and Dark Obsidian and persists preference without API calls', () => {
  const { w, calls } = setup('ADMIN', 'Dashboard.html')
  try {
    const toggle = w.document.querySelector('.aair-ws-theme-toggle')
    assert.ok(toggle)
    assert.equal(w.document.body.classList.contains('aair-ws-dark'), false)
    assert.equal(toggle.getAttribute('aria-pressed'), 'false')
    toggle.click()
    assert.equal(w.document.body.classList.contains('aair-ws-dark'), true)
    assert.equal(toggle.getAttribute('aria-pressed'), 'true')
    assert.equal(w.localStorage.getItem('aair:workspace:theme'), 'dark')
    toggle.click()
    assert.equal(w.document.body.classList.contains('aair-ws-dark'), false)
    assert.equal(w.localStorage.getItem('aair:workspace:theme'), 'light')
    assert.deepEqual(calls, [])
  } finally { w.close() }
})
