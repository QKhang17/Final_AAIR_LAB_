/* Read the saved language before the document can paint. */
(() => {
  'use strict';
  try {
    if (localStorage.getItem('aair:language') !== 'vi') return;
    document.documentElement.lang = 'vi';
    document.documentElement.classList.add('aair-language-pending');
    // Reveal the page if the translation script fails to load.
    window.setTimeout(() => document.documentElement.classList.remove('aair-language-pending'), 5000);
  } catch { /* Storage may be unavailable. */ }
})();
