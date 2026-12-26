/* Shared presentation shell. Authentication and all business requests stay with the page controllers. */
(() => {
  'use strict';
  const body = document.body;
  if (!body?.classList.contains('aair-workspace') || window.AAIRWorkspaceShell) return;

  const roles = {
    ADMIN: { label: 'Administrator', area: 'Control center', directory: 'Admin', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['ManagerManagement.html', 'Users', 'users'], ['PermissionManagement.html', 'Permissions', 'shield'], ['LogView.html', 'Audit logs', 'activity']] },
    MANAGER: { label: 'Manager', area: 'Operations', directory: 'Manager', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['DocumentManagement.html', 'Documents', 'document'], ['Session.html', 'Sessions', 'layers'], ['UserManagement.html', 'Team', 'users'], ['PermissionManagement.html', 'Permissions', 'shield'], ['Statistics.html', 'Statistics', 'chart']] },
    USER: { label: 'Basic User', area: 'My workspace', directory: 'User/Basic', pages: [['Dashboard.html', 'My workspace', 'dashboard']] },
    MANUAL_LABELER: { label: 'Manual Labeler', area: 'Labeling workspace', directory: 'User/ManualLabeling', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['ViewAll.html', 'My tasks', 'list'], ['Task.html', 'Working session', 'edit']] },
    AI_LABELER: { label: 'AI Labeler', area: 'AI workspace', directory: 'User/AILabeling', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['ViewAll.html', 'My tasks', 'list'], ['Task.html', 'AI extraction', 'sparkles'], ['Prompt.html', 'Prompts', 'code']] },
    REVIEWER: { label: 'Reviewer', area: 'Review workspace', directory: 'User/ManualReview', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['ViewAll.html', 'Review queue', 'list'], ['Task.html', 'Review', 'check']] },
    RESULT_ANALYST: { label: 'Result Analyst', area: 'Analysis workspace', directory: 'User/ResultAnalysis', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['ViewAll.html', 'Task list', 'list'], ['Task.html', 'Result analysis', 'chart']] },
    TERMINOLOGY: { label: 'Terminology User', area: 'Knowledge base', directory: 'User/Terminology', pages: [['Dashboard.html', 'Overview', 'dashboard'], ['BaseManagement.html', 'Terminology', 'book']] },
  };
  const icons = {
    dashboard: ['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
    shield: ['m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7l8-4Z', 'm8 12 3 3 5-6'],
    activity: ['M3 12h4l3-8 4 16 3-8h4'],
    document: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z', 'M14 2v6h6M8 13h8M8 17h6'],
    layers: ['m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5'],
    chart: ['M3 3v18h18M8 16v-5M13 16V7M18 16v-8'],
    list: ['M9 6h12M9 12h12M9 18h12M3 6h.01M3 12h.01M3 18h.01'],
    edit: ['m16 3 5 5-12 12-6 1 1-6L16 3ZM13 6l5 5'],
    sparkles: ['m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3ZM21 2v4M19 4h4'],
    code: ['m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'],
    check: ['M21 11v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12', 'm9 11 3 3L22 4'],
    book: ['M12 6c-3-3-7-3-10-2v16c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2ZM12 6v16'],
    search: ['M21 21l-4.5-4.5', 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z'],
    sidebar: ['M3 3h18v18H3zM9 3v18M5.5 7h1M5.5 11h1'],
    chevron: ['m9 6 6 6-6 6'],
    down: ['m6 9 6 6 6-6'],
    close: ['m6 6 12 12M6 18 18 6'],
    more: ['M5 12h.01M12 12h.01M19 12h.01'],
    key: ['M15 7a5 5 0 1 1-4.6 7L8 16.4V19H5v-3l5.1-5.1A5 5 0 0 1 15 7ZM16 11h.01'],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9'],
    sun: ['M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'],
    moon: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z'],
  };
  const roleKey = body.dataset.workspaceRole;
  const role = roles[roleKey];
  if (!role) return;
  const filename = location.pathname.split('/').pop();
  const task = filename === 'Task.html';
  const active = role.pages.find(page => page[0] === filename);
  const pageTitle = active?.[1] || 'System monitoring';
  const storageKey = `aair:workspace:sidebar${task ? ':task' : ''}`;
  const themeStorageKey = 'aair:workspace:theme';
  let collapsed = task;
  let darkTheme = false;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) collapsed = saved === 'collapsed';
    darkTheme = localStorage.getItem(themeStorageKey) === 'dark';
  } catch { /* Browser storage is optional. */ }
  body.classList.toggle('aair-ws-collapsed', collapsed);
  body.classList.toggle('aair-ws-task', task);
  body.classList.toggle('aair-ws-dark', darkTheme);

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(key, value);
    svg.classList.add('aair-ws-icon');
    for (const d of icons[name] || icons.document) { const path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('d', d); svg.append(path); }
    return svg;
  }
  function button(text, name, className = 'aair-ws-icon-button') {
    const element = node('button', className);
    element.type = 'button';
    element.setAttribute('aria-label', text);
    element.title = text;
    if (name) element.append(icon(name));
    return element;
  }
  function link(page, className) {
    const element = node('a', className);
    element.href = `/main/HTML/${role.directory}/${page[0]}`;
    element.append(icon(page[2]), node('span', 'aair-ws-link-label', page[1]));
    element.title = page[1];
    if (page[0] === filename) { element.classList.add('is-active'); element.setAttribute('aria-current', 'page'); }
    return element;
  }

  const shell = node('div', 'aair-ws-shell');
  shell.id = 'aair-workspace-shell';
  const sidebar = node('aside', 'aair-ws-sidebar');
  sidebar.setAttribute('aria-label', `${role.label} navigation`);
  const brand = node('a', 'aair-ws-brand');
  brand.href = `/main/HTML/${role.directory}/Dashboard.html`;
  brand.setAttribute('aria-label', 'KDAI workspace');
  const logo = node('img'); logo.src = '/resource/icon/brand/logo-kdai-mark.svg'; logo.alt = ''; logo.width = 40; logo.height = 44;
  const brandCopy = node('span', 'aair-ws-brand-copy'); brandCopy.append(node('strong', '', 'KDAI'), node('small', '', 'RESEARCH OPERATIONS'));
  brand.append(logo, brandCopy);
  const nav = node('nav', 'aair-ws-navigation'); nav.id = 'aair-ws-navigation'; nav.setAttribute('aria-label', 'Workspace navigation');
  role.pages.forEach(page => nav.append(link(page, 'aair-ws-nav-link')));
  const sidebarBottom = node('div', 'aair-ws-sidebar-bottom');
  const identity = node('div', 'aair-ws-identity');
  const avatar = node('span', 'aair-ws-avatar', '—'); avatar.setAttribute('aria-hidden', 'true');
  const identityCopy = node('span', 'aair-ws-identity-copy');
  identityCopy.append(node('b', 'aair-ws-user-name', 'Workspace'), node('small', '', role.label));
  identity.append(avatar, identityCopy);
  sidebarBottom.append(identity, node('p', 'aair-ws-sidebar-caption', 'Human expertise. Better AI data.'));
  sidebar.append(brand, node('div', 'aair-ws-navigation-label', role.area), nav, sidebarBottom);

  const topbar = node('header', 'aair-ws-topbar');
  const toggle = button('Collapse sidebar', 'sidebar'); toggle.setAttribute('aria-controls', nav.id);
  const crumb = node('div', 'aair-ws-breadcrumb'); crumb.append(node('span', 'aair-ws-context', role.area), icon('chevron'), node('strong', '', pageTitle));
  const topActions = node('div', 'aair-ws-top-actions');
  const documentsToggle = button('Open task documents', 'document'); documentsToggle.classList.add('aair-ws-documents-toggle'); documentsToggle.hidden = !task; documentsToggle.setAttribute('aria-expanded', 'false');
  const search = button('Find a page', 'search', 'aair-ws-search-button'); search.append(node('span', '', 'Find a page…'), node('kbd', '', /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'));
  const themeToggle = button('Switch to dark theme', darkTheme ? 'sun' : 'moon', 'aair-ws-icon-button aair-ws-theme-toggle');
  const account = button('Open account menu', null, 'aair-ws-account-toggle');
  const topAvatar = node('span', 'aair-ws-avatar', '—'); topAvatar.setAttribute('aria-hidden', 'true');
  account.append(topAvatar, node('span', 'aair-ws-account-name', 'Account'), icon('down'));
  account.setAttribute('aria-expanded', 'false'); account.setAttribute('aria-haspopup', 'menu'); account.setAttribute('aria-controls', 'aair-ws-account-menu');
  topActions.append(documentsToggle, search, themeToggle, account); topbar.append(toggle, crumb, topActions);

  const accountMenu = node('div', 'aair-ws-account-menu'); accountMenu.id = 'aair-ws-account-menu'; accountMenu.hidden = true; accountMenu.setAttribute('role', 'menu'); accountMenu.setAttribute('aria-label', 'Account');
  const menuIdentity = node('div', 'aair-ws-menu-identity'); menuIdentity.append(node('b', 'aair-ws-menu-name', 'Account'), node('small', '', role.label));
  const guide = button('Guidelines', 'book', 'aair-ws-menu-item'); guide.append(node('span', '', 'Guidelines')); guide.setAttribute('role', 'menuitem'); guide.hidden = true;
  guide.dataset.wsGuidelines = '';
  const password = node('a', 'aair-ws-menu-item'); password.href = '/main/HTML/Home/changePassword.html'; password.append(icon('key'), node('span', '', 'Change password')); password.setAttribute('role', 'menuitem');
  const logout = button('Log out', 'logout', 'aair-ws-menu-item'); logout.append(node('span', '', 'Log out')); logout.setAttribute('role', 'menuitem');
  accountMenu.append(menuIdentity, guide, password, logout);

  const bottom = node('nav', 'aair-ws-bottom-nav'); bottom.setAttribute('aria-label', 'Mobile workspace navigation');
  role.pages.slice(0, 4).forEach(page => bottom.append(link(page, 'aair-ws-bottom-link')));
  const more = button('More navigation', 'more', 'aair-ws-bottom-link'); more.append(node('span', '', 'More')); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-controls', 'aair-ws-more'); bottom.append(more);
  more.classList.toggle('is-active', role.pages.findIndex(page => page[0] === filename) >= 4);
  const morePanel = node('div', 'aair-ws-more-panel'); morePanel.id = 'aair-ws-more'; morePanel.hidden = true; morePanel.setAttribute('role', 'dialog'); morePanel.setAttribute('aria-modal', 'true'); morePanel.setAttribute('aria-labelledby', 'aair-ws-more-title');
  const moreHeading = node('div', 'aair-ws-dialog-heading'); const moreTitle = node('h2', '', role.area); moreTitle.id = 'aair-ws-more-title'; const moreClose = button('Close navigation', 'close'); moreHeading.append(moreTitle, moreClose);
  morePanel.append(moreHeading, ...role.pages.map(page => link(page, 'aair-ws-more-link')));
  const backdrop = button('Close navigation overlay', null, 'aair-ws-backdrop'); backdrop.hidden = true; backdrop.tabIndex = -1;

  const command = node('div', 'aair-ws-command-backdrop'); command.hidden = true;
  const dialog = node('section', 'aair-ws-command'); dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-labelledby', 'aair-ws-command-title');
  const commandHeading = node('div', 'aair-ws-dialog-heading'); const commandTitle = node('h2', '', 'Go to a page'); commandTitle.id = 'aair-ws-command-title'; const commandClose = button('Close page search', 'close'); commandHeading.append(commandTitle, commandClose);
  const searchRow = node('div', 'aair-ws-command-search'); const input = node('input'); input.type = 'search'; input.placeholder = `Search ${role.label.toLowerCase()} pages…`; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Search workspace pages'); input.setAttribute('aria-controls', 'aair-ws-command-results');
  searchRow.append(icon('search'), input);
  const results = node('div', 'aair-ws-command-results'); results.id = 'aair-ws-command-results';
  const commandHelp = node('p', 'aair-ws-command-help', '↑ ↓ to navigate · Enter to open · Esc to close');
  dialog.append(commandHeading, searchRow, results, commandHelp); command.append(dialog);
  const skip = node('a', 'aair-ws-skip', 'Skip to content'); skip.href = '#aair-workspace-content';
  shell.append(skip, sidebar, topbar, accountMenu, bottom, backdrop, morePanel, command);
  body.prepend(shell);
  let commandIndex = 0;
  let commandTrigger = search;
  let accountOpen = false;
  let activeDialog = null;
  let dialogTrigger = null;
  const dialogs = new WeakSet();
  document.addEventListener('click', event => {
    if (!activeDialog) dialogTrigger = event.target.closest?.('button,a') || document.activeElement;
  }, true);

  function closeAccount(restoreFocus = false) {
    accountMenu.hidden = true; accountOpen = false; account.setAttribute('aria-expanded', 'false');
    if (restoreFocus) account.focus();
  }
  function closeNavigation(restoreFocus = false) {
    const mobile = !morePanel.hidden;
    morePanel.hidden = true; backdrop.hidden = true; body.classList.remove('aair-ws-tablet-open', 'aair-ws-documents-open');
    more.setAttribute('aria-expanded', 'false'); documentsToggle.setAttribute('aria-expanded', 'false');
    syncToggle();
    if (restoreFocus) (mobile ? more : toggle).focus();
  }
  function syncToggle() {
    const expanded = window.innerWidth < 1200 ? body.classList.contains('aair-ws-tablet-open') : !body.classList.contains('aair-ws-collapsed');
    toggle.setAttribute('aria-expanded', String(expanded)); toggle.setAttribute('aria-label', expanded ? 'Collapse sidebar' : 'Expand sidebar'); toggle.title = toggle.getAttribute('aria-label');
  }
  function openMore() {
    closeAccount(); morePanel.hidden = false; backdrop.hidden = false; more.setAttribute('aria-expanded', 'true'); moreClose.focus();
  }
  function syncThemeToggle() {
    const label = darkTheme ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('aria-pressed', String(darkTheme));
    themeToggle.title = label;
    themeToggle.replaceChildren(icon(darkTheme ? 'sun' : 'moon'));
  }
  syncThemeToggle();
  themeToggle.addEventListener('click', () => {
    darkTheme = body.classList.toggle('aair-ws-dark');
    try { localStorage.setItem(themeStorageKey, darkTheme ? 'dark' : 'light'); } catch { /* Optional preference. */ }
    syncThemeToggle();
  });
  toggle.addEventListener('click', () => {
    if (window.innerWidth < 768) { openMore(); return; }
    if (window.innerWidth < 1200) { const open = body.classList.toggle('aair-ws-tablet-open'); backdrop.hidden = !open; }
    else { collapsed = body.classList.toggle('aair-ws-collapsed'); try { localStorage.setItem(storageKey, collapsed ? 'collapsed' : 'expanded'); } catch { /* Optional preference. */ } }
    syncToggle(); window.dispatchEvent(new Event('resize'));
  });
  more.addEventListener('click', () => morePanel.hidden ? openMore() : closeNavigation(true));
  moreClose.addEventListener('click', () => closeNavigation(true)); backdrop.addEventListener('click', () => closeNavigation(true));
  documentsToggle.addEventListener('click', () => { const open = body.classList.toggle('aair-ws-documents-open'); documentsToggle.setAttribute('aria-expanded', String(open)); backdrop.hidden = !open; });
  account.addEventListener('click', () => {
    accountOpen = !accountOpen; accountMenu.hidden = !accountOpen; account.setAttribute('aria-expanded', String(accountOpen));
    guide.hidden = !window.AAIRGuidelineModal;
    if (accountOpen) (guide.hidden ? password : guide).focus();
  });
  guide.addEventListener('click', () => {
    closeAccount();
    window.AAIRGuidelineModal?.init();
    document.querySelector('[data-guideline-trigger]')?.click();
  });
  logout.addEventListener('click', () => { if (window.confirm(window.AAIRLanguage?.t('Are you sure you want to log out?') || 'Are you sure you want to log out?')) window.AAIR?.logout(); });
  document.addEventListener('click', event => { if (accountOpen && !account.contains(event.target) && !accountMenu.contains(event.target)) closeAccount(); });
  function renderCommands() {
    const query = input.value.trim().toLocaleLowerCase();
    const pages = role.pages.filter(page =>
      page[1].toLocaleLowerCase().includes(query) ||
      (window.AAIRLanguage?.t(page[1]) || '').toLocaleLowerCase().includes(query));
    results.replaceChildren();
    pages.forEach(page => results.append(link(page, 'aair-ws-command-result')));
    if (!pages.length) results.append(node('p', 'aair-ws-command-empty', 'No matching pages. Try another name.'));
    commandIndex = 0; highlightCommand();
  }
  function highlightCommand() {
    const links = [...results.querySelectorAll('a')];
    links.forEach((item, index) => { item.classList.toggle('is-selected', index === commandIndex); item.tabIndex = index === commandIndex ? 0 : -1; });
  }
  function openCommand(trigger = search) {
    commandTrigger = trigger instanceof HTMLElement ? trigger : search;
    closeAccount(); closeNavigation(); command.hidden = false; body.classList.add('aair-ws-command-open'); input.value = ''; renderCommands(); input.focus();
  }
  function closeCommand() { command.hidden = true; body.classList.remove('aair-ws-command-open'); commandTrigger?.focus(); }
  search.addEventListener('click', () => openCommand(search)); commandClose.addEventListener('click', closeCommand);
  command.addEventListener('click', event => { if (event.target === command) closeCommand(); });
  input.addEventListener('input', renderCommands);
  function trapFocus(event, container) {
    if (event.key !== 'Tab') return;
    const elements = [...container.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(item => !item.hidden && !item.disabled && !item.closest('[hidden],.hidden'));
    if (!elements.length) return;
    const first = elements[0], last = elements[elements.length - 1];
    if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); event.stopImmediatePropagation(); command.hidden ? openCommand(document.activeElement) : closeCommand(); return; }
    if (!command.hidden) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeCommand(); return; }
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); const count = results.querySelectorAll('a').length; if (count) commandIndex = (commandIndex + (event.key === 'ArrowDown' ? 1 : -1) + count) % count; highlightCommand(); }
      if (event.key === 'Enter' && document.activeElement === input) { event.preventDefault(); results.querySelectorAll('a')[commandIndex]?.click(); }
      trapFocus(event, dialog); return;
    }
    if (!morePanel.hidden) { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeNavigation(true); } else trapFocus(event, morePanel); return; }
    if (accountOpen) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); closeAccount(true); }
      else if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); const items = [...accountMenu.querySelectorAll('button')].filter(item => !item.hidden); const current = items.indexOf(document.activeElement); items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); }
      else if (event.key === 'Tab') closeAccount();
    }
    if (activeDialog) {
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation();
        if (activeDialog.id === 'modalOverlay' && typeof window.toggleModal === 'function') window.toggleModal();
        else activeDialog.querySelector('#permissionModalClose')?.click();
      } else trapFocus(event, activeDialog);
      return;
    }
    if (event.key === 'Escape' && (body.classList.contains('aair-ws-documents-open') || body.classList.contains('aair-ws-tablet-open'))) { event.preventDefault(); closeNavigation(); documentsToggle.focus(); }
  }, true);
  window.addEventListener('resize', syncToggle);
  syncToggle();

  const descriptions = {
    ADMIN: 'Manage access, monitor activity, and keep research operations running smoothly.',
    MANAGER: 'Coordinate your team, documents, and research sessions.',
    USER: 'An overview of the tasks and sessions assigned to you.',
    MANUAL_LABELER: 'Bring your expertise to accurate, consistent research data.',
    AI_LABELER: 'Manage extraction tasks and validate AI-generated results.',
    REVIEWER: 'Review assignments and resolve differences with confidence.',
    RESULT_ANALYST: 'Explore results and compare the quality of research data.',
    TERMINOLOGY: 'Maintain a consistent, searchable terminology base.',
  };
  const filterIds = ['taskSessionFilter', 'taskStatusFilter', 'sessionFilter', 'statusFilter', 'adminAuditUser', 'adminAuditAction'];
  let decoratePending = false;
  function decorate() {
    decoratePending = false;
    const main = document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'aair-workspace-content';
      skip.href = `#${main.id}`;
      main.setAttribute('tabindex', '-1');
      if (!task && !main.querySelector('h1,.aair-ws-page-heading,[data-workspace-page-title]') && !(filename === 'Dashboard.html' && main.querySelector('h2,[data-greeting]')) && !document.querySelector('body > header:not([data-workspace-legacy-navigation]) :is(h1,h2)')) {
        const heading = node('div', 'aair-ws-page-heading'); heading.append(node('p', 'aair-ws-eyebrow', role.area), node('h1', '', pageTitle), node('p', '', descriptions[roleKey])); main.prepend(heading);
      }
      main.querySelectorAll('table').forEach(table => {
        table.classList.add('aair-ws-data-table');
        const parent = table.parentElement;
        if (parent && parent !== main && !parent.matches('td,th')) parent.classList.add('aair-ws-table-scroll');
      });
    }
    document.querySelectorAll('#modalOverlay,#permissionModal').forEach(overlay => {
      if (dialogs.has(overlay)) return;
      dialogs.add(overlay);
      const content = overlay.querySelector('#modalContent') || overlay.firstElementChild;
      if (content) {
        content.setAttribute('role', 'dialog'); content.setAttribute('aria-modal', 'true'); content.tabIndex = -1;
        const title = content.querySelector('h2,h3');
        if (title) { if (!title.id) title.id = `${overlay.id}-title`; content.setAttribute('aria-labelledby', title.id); }
      }
      const sync = () => {
        const open = !overlay.hidden && !overlay.classList.contains('hidden');
        if (open) {
          activeDialog = overlay;
          if (!overlay.contains(document.activeElement)) (overlay.querySelector('input:not([type="hidden"]):not(:disabled),textarea:not(:disabled),select:not(:disabled),button:not(:disabled)') || content)?.focus();
        } else if (activeDialog === overlay) {
          activeDialog = null;
          if (dialogTrigger?.isConnected) dialogTrigger.focus();
        }
      };
      new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['class', 'hidden'] });
      sync();
    });
    document.querySelectorAll('body > header:not([data-workspace-legacy-navigation])').forEach(header => {
      header.classList.add('aair-ws-pagebar');
      // Legacy headers have page-specific !important offsets for the old top navigation.
      if (!task) header.style.setProperty('top', '0px', 'important');
    });
    if (task) {
      const pdfPanels = [...document.querySelectorAll('.workspace-pdf-pane,.pdf-panel,.ra-pdf-panel')];
      const resultPanels = [...document.querySelectorAll('.workspace-data-pane,.comparison-panel,.ra-ai-column')];
      if (pdfPanels.length && resultPanels.length && !document.querySelector('.aair-ws-task-tabs')) {
        const tabs = node('div', 'aair-ws-task-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Workspace view');
        [['pdf', 'PDF document', pdfPanels], ['results', roleKey === 'MANUAL_LABELER' ? 'Annotations' : 'Results', resultPanels]].forEach(([view, label, panels]) => {
          const tab = button(label, null, 'aair-ws-task-tab'); tab.textContent = label; tab.dataset.view = view;
          panels.forEach((panel, index) => { if (!panel.id) panel.id = `aair-ws-${view}-${index}`; }); tab.setAttribute('aria-controls', panels.map(panel => panel.id).join(' ')); tab.setAttribute('aria-pressed', String(view === 'results'));
          tab.addEventListener('click', () => { body.dataset.workspaceView = view; tabs.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === tab))); window.dispatchEvent(new Event('resize')); }); tabs.append(tab);
        });
        body.dataset.workspaceView = 'results'; main?.before(tabs);
      }
      const docs = document.querySelector('body > aside:not([data-workspace-legacy-navigation]),#raDocuments');
      if (docs) { if (!docs.id) docs.id = 'aair-ws-task-documents'; documentsToggle.setAttribute('aria-controls', docs.id); docs.classList.add('aair-ws-task-documents'); }
    }
    const filters = filterIds.map(id => document.getElementById(id)).filter(Boolean);
    filters.forEach(select => {
      if (select.dataset.workspaceFilterBound) return;
      select.dataset.workspaceFilterBound = 'true'; select.addEventListener('change', paintFilters);
    });
    paintFilters();
  }
  function paintFilters() {
    const filters = filterIds.map(id => document.getElementById(id)).filter(select => select?.value && select.selectedIndex > 0);
    let chips = document.querySelector('.aair-ws-active-filters');
    if (!chips && filters.length) { const table = document.querySelector('main table'); if (!table) return; chips = node('div', 'aair-ws-active-filters'); chips.setAttribute('aria-label', 'Active filters'); table.closest('.aair-ws-table-scroll')?.before(chips); }
    if (!chips) return;
    const signature = filters.map(select => `${select.id}:${select.value}:${select.selectedOptions?.[0]?.textContent}`).join('|');
    if (chips.dataset.signature === signature) return;
    chips.dataset.signature = signature; chips.replaceChildren(); chips.hidden = filters.length === 0;
    filters.forEach(select => { const chip = button(`Clear filter: ${select.selectedOptions[0].textContent}`, null, 'aair-ws-filter-chip'); chip.append(node('span', '', select.selectedOptions[0].textContent), icon('close')); chip.addEventListener('click', () => { select.selectedIndex = 0; select.dispatchEvent(new Event('change', { bubbles: true })); }); chips.append(chip); });
  }
  function mount(user) {
    if (!user || user.role !== roleKey) return;
    const username = String(user.username || user.email || 'User');
    shell.querySelectorAll('.aair-ws-user-name,.aair-ws-account-name,.aair-ws-menu-name').forEach(item => item.textContent = username);
    shell.querySelectorAll('.aair-ws-avatar').forEach(item => item.textContent = username.slice(0, 2).toUpperCase());
    decorate();
  }
  window.AAIRWorkspaceShell = { mount, ready: Promise.resolve(), roleLabel: value => roles[value]?.label || 'User' };
  const observer = new MutationObserver(records => {
    if (decoratePending || records.every(record => shell.contains(record.target) || record.target.closest?.('.aair-ws-page-heading,.aair-ws-active-filters,.aair-ws-task-tabs'))) return;
    decoratePending = true; (window.requestAnimationFrame || (callback => setTimeout(callback, 0)))(decorate);
  });
  observer.observe(body, { childList: true, subtree: true });
  // Run after the existing controllers have selected their initial document and table anchors.
  setTimeout(decorate, 0);
})();
