import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM, VirtualConsole } from 'jsdom'

const root = resolve(import.meta.dirname, '../mpa')
const read = path => readFileSync(resolve(root, path), 'utf8')
const catalog = read('main/JavaScript/languageVi.js')
const language = read('main/JavaScript/language.js')
const preload = read('main/JavaScript/languagePreload.js')
const shell = read('main/JavaScript/workspaceShell.js')
const settle = () => new Promise(resolve => setTimeout(resolve, 10))

function page(path, locale = 'en') {
  const virtualConsole = new VirtualConsole()
  const dom = new JSDOM(read(path), {
    url: `http://localhost:5173/${path}`,
    runScripts: 'outside-only',
    virtualConsole,
  })
  const { window } = dom
  window.localStorage.setItem('aair:language', locale)
  window.eval(catalog)
  return { dom, window }
}

test('Home keeps the language menu at the right edge and remembers the choice', async () => {
  const { dom, window } = page('main/HTML/Home/home.html')
  try {
    window.eval(language)
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'))
    const selector = window.document.querySelector('.home-header__actions .aair-language')
    assert.ok(selector)
    assert.equal(selector.parentElement.lastElementChild, selector)
    assert.equal(selector.parentElement.querySelectorAll('a[href="signIn.html"]').length, 1)
    assert.equal(selector.parentElement.querySelector('.home-workspace-button').textContent.trim(), 'Open workspace')
    selector.querySelector('.aair-language-trigger').click()
    assert.equal(selector.querySelector('.aair-language-menu').hidden, false)
    selector.querySelector('[lang="vi"]').click()
    assert.equal(window.localStorage.getItem('aair:language'), 'vi')
    await settle()
  } finally { window.AAIRLanguage?.destroy(); dom.window.close() }
})

test('Vietnamese survives a fresh page load and translates dynamic workspace labels', async () => {
  const { dom, window } = page('main/HTML/Admin/Dashboard.html', 'vi')
  try {
    window.eval(shell)
    window.eval(language)
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'))
    await settle()
    const search = window.document.querySelector('.aair-ws-search-button')
    const selector = window.document.querySelector('.aair-ws-top-actions .aair-language')
    assert.ok(selector)
    assert.equal(selector.parentElement.lastElementChild, selector)
    assert.equal(window.document.documentElement.lang, 'vi')
    assert.equal(search.querySelector('span').textContent, 'Tìm trang…')
    search.click()
    const query = window.document.querySelector('.aair-ws-command-search input')
    query.value = 'quyền'
    query.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    assert.match(window.document.querySelector('.aair-ws-command-results').textContent, /Quyền hạn/)
    const error = window.document.createElement('p')
    error.textContent = 'Incorrect username or password'
    window.document.body.append(error)
    await settle()
    assert.equal(error.textContent, 'Tên đăng nhập hoặc mật khẩu không đúng')
    const greeting = window.document.createElement('h1')
    window.document.body.append(greeting)
    for (const [source, expected] of [
      ['Good Morning, admin01', 'Chào buổi sáng, admin01'],
      ['Good Afternoon, admin01', 'Chào buổi chiều, admin01'],
      ['Good Evening, admin01', 'Chào buổi tối, admin01'],
    ]) {
      greeting.textContent = source
      await settle()
      assert.equal(greeting.textContent, expected)
    }
    selector.querySelector('.aair-language-trigger').click()
    selector.querySelector('[lang="en"]').click()
    assert.equal(window.localStorage.getItem('aair:language'), 'en')
    await settle()
  } finally { window.AAIRLanguage?.destroy(); dom.window.close() }
})

test('English remains the default without a stored preference', () => {
  const { dom, window } = page('main/HTML/Home/signIn.html')
  try {
    window.localStorage.removeItem('aair:language')
    window.eval(language)
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'))
    assert.equal(window.document.documentElement.lang, 'en')
    assert.equal(window.document.querySelector('#loginTitle').textContent, 'Welcome back')
  } finally { window.AAIRLanguage?.destroy(); dom.window.close() }
})

test('Manager documents waits for Vietnamese translation before becoming visible', () => {
  const { dom, window } = page('main/HTML/Manager/DocumentManagement.html', 'vi')
  try {
    window.eval(preload)
    assert.equal(window.document.documentElement.lang, 'vi')
    assert.ok(window.document.documentElement.classList.contains('aair-language-pending'))
    window.eval(language)
    window.document.dispatchEvent(new window.Event('DOMContentLoaded'))
    assert.ok(!window.document.documentElement.classList.contains('aair-language-pending'))
    assert.equal(window.document.title, 'Quản lý tài liệu')
  } finally { window.AAIRLanguage?.destroy(); dom.window.close() }
})

test('Manager documents is never held when English is selected', () => {
  const { dom, window } = page('main/HTML/Manager/DocumentManagement.html', 'en')
  try {
    window.eval(preload)
    assert.ok(!window.document.documentElement.classList.contains('aair-language-pending'))
  } finally { dom.window.close() }
})
