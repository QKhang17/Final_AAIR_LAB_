/* English is the source language. Keep translations local; no third-party service sees page data. */
(() => {
  'use strict';
  const key = 'aair:language';
  let language = 'en';
  try { language = localStorage.getItem(key) === 'vi' ? 'vi' : 'en'; } catch { /* Storage may be unavailable. */ }
  document.documentElement.lang = language;

  const vi = window.AAIRVietnamese || {};
  const lowerVi = Object.fromEntries(Object.entries(vi).map(([source, target]) => [source.toLocaleLowerCase(), target]));
  const protectedTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'SVG']);
  const attributes = ['placeholder', 'title', 'aria-label', 'alt'];
  let scheduled = false;
  let destroyed = false;

  function translate(value) {
    if (language !== 'vi' || !value) return value;
    const trimmed = value.trim();
    if (!trimmed) return value;
    let translated = vi[trimmed] || vi[trimmed.replace(/\s+/g, ' ')];
    if (!translated) {
      const greeting = trimmed.match(/^(Good (?:Morning|Afternoon|Evening))(,?)(?:\s+(.+))?$/);
      if (greeting) {
        const prefix = vi[greeting[1]];
        if (prefix) translated = `${prefix}${greeting[2]}${greeting[3] ? ` ${greeting[3]}` : ''}`;
      }
    }
    if (!translated && /^Search (.+) pages…$/.test(trimmed)) {
      const role = trimmed.match(/^Search (.+) pages…$/)[1];
      translated = `Tìm trang của ${lowerVi[role.toLocaleLowerCase()] || role}…`;
    }
    if (!translated && /^Request failed \((\d+)\)\.$/.test(trimmed)) {
      translated = `Yêu cầu thất bại (${trimmed.match(/\d+/)[0]}).`;
    }
    return translated ? value.replace(trimmed, translated) : value;
  }

  function excluded(element) {
    return element?.closest?.('[data-no-translate], [contenteditable="true"], script, style, noscript, code, pre, textarea, svg');
  }

  function translateTree(root) {
    if (language !== 'vi' || !root) return;
    const parent = root.nodeType === Node.DOCUMENT_NODE ? root.documentElement : root;
    if (!parent || excluded(parent.nodeType === Node.ELEMENT_NODE ? parent : parent.parentElement)) return;
    if (parent.nodeType === Node.TEXT_NODE) {
      const translated = translate(parent.nodeValue);
      if (translated !== parent.nodeValue) parent.nodeValue = translated;
      return;
    }
    const nodes = [parent, ...(parent.querySelectorAll?.('*') || [])];
    for (const element of nodes) {
      if (element.nodeType !== Node.ELEMENT_NODE || protectedTags.has(element.tagName) || excluded(element)) continue;
      for (const attribute of attributes) {
        const value = element.getAttribute(attribute);
        if (value) {
          const translated = translate(value);
          if (translated !== value) element.setAttribute(attribute, translated);
        }
      }
      for (const child of element.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) translateTree(child);
      }
    }
  }

  function flag(code) {
    const image = document.createElement('img');
    image.className = 'aair-language-flag';
    image.src = `/resource/icon/flags/${code}.svg`;
    image.alt = '';
    image.width = 22;
    image.height = 22;
    image.setAttribute('aria-hidden', 'true');
    return image;
  }

  function option(code, label) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'aair-language-option';
    item.setAttribute('role', 'menuitemradio');
    item.setAttribute('aria-checked', String(language === code));
    item.lang = code;
    const copy = document.createElement('span');
    copy.textContent = label;
    item.append(flag(code), copy);
    item.addEventListener('click', () => {
      if (language === code) return;
      try { localStorage.setItem(key, code); } catch { /* The current page can still switch. */ }
      location.reload();
    });
    return item;
  }

  function mountButton() {
    if (document.querySelector('.aair-language')) return;
    const homeActions = document.querySelector('.home-header__actions');
    const workspaceSearch = document.querySelector('.aair-ws-top-actions .aair-ws-search-button');
    const container = document.createElement('div');
    container.className = 'aair-language';
    if (!homeActions && !workspaceSearch) container.classList.add('aair-language--floating');
    const trigger = document.createElement('button');
    trigger.className = 'aair-language-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', language === 'vi' ? 'Chọn ngôn ngữ' : 'Choose language');
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    const current = document.createElement('span');
    current.className = 'aair-language-current';
    current.textContent = language === 'vi' ? 'VI' : 'EN';
    const chevron = document.createElement('span');
    chevron.className = 'aair-language-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    const chevronIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevronIcon.setAttribute('viewBox', '0 0 16 16');
    const chevronPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    chevronPath.setAttribute('d', 'm3.5 6 4.5 4 4.5-4');
    chevronIcon.append(chevronPath);
    chevron.append(chevronIcon);
    trigger.append(flag(language), current, chevron);
    const menu = document.createElement('div');
    menu.className = 'aair-language-menu';
    menu.id = 'aair-language-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', language === 'vi' ? 'Ngôn ngữ' : 'Language');
    menu.hidden = true;
    menu.append(option('en', 'English'), option('vi', 'Tiếng Việt'));
    trigger.setAttribute('aria-controls', menu.id);
    const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    trigger.addEventListener('click', () => {
      menu.hidden = !menu.hidden;
      trigger.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) menu.querySelector('[aria-checked="true"]')?.focus();
    });
    container.addEventListener('keydown', event => {
      if (event.key === 'Escape') { close(); trigger.focus(); }
    });
    document.addEventListener('click', event => { if (!container.contains(event.target)) close(); });
    container.append(trigger, menu);
    if (homeActions) homeActions.insertBefore(container, homeActions.querySelector('.home-header__signin'));
    else if (workspaceSearch) workspaceSearch.after(container);
    else document.body.append(container);
  }

  function refresh() {
    scheduled = false;
    if (destroyed) return;
    mountButton();
    translateTree(document.body);
    if (language === 'vi') {
      const title = translate(document.title);
      if (title !== document.title) document.title = title;
    }
  }

  function schedule() {
    if (scheduled || destroyed) return;
    scheduled = true;
    queueMicrotask(refresh);
  }

  const observer = new MutationObserver(schedule);
  window.AAIRLanguage = { get: () => language, t: translate, destroy: () => { destroyed = true; observer.disconnect(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh, { once: true });
  else refresh();
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
})();
