(() => {
  function init(root = document) {
    root.querySelectorAll('.manual-navbar').forEach(header => {
      if (header.dataset.mobileNavigationReady === 'true') return;
      const nav = header.querySelector('.manual-navbar__nav');
      if (!nav) return;

      const menu = document.createElement('button');
      menu.type = 'button';
      menu.className = 'manual-navbar__menu aair-navbar__menu';
      menu.setAttribute('aria-label', 'Open navigation');
      menu.setAttribute('aria-expanded', 'false');
      const navId = nav.id || `mobile-nav-${Math.random().toString(36).slice(2, 9)}`;
      nav.id = navId;
      menu.setAttribute('aria-controls', navId);
      menu.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">menu</span>';

      const brand = header.querySelector('.manual-navbar__brand');
      brand?.insertAdjacentElement('afterend', menu);
      const close = () => {
        header.classList.remove('is-menu-open');
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'Open navigation');
      };
      menu.addEventListener('click', () => {
        const open = header.classList.toggle('is-menu-open');
        menu.setAttribute('aria-expanded', String(open));
        menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      });
      menu.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
          menu.focus();
        }
      });
      nav.querySelectorAll('a').forEach(link => link.addEventListener('click', close));
      header.dataset.mobileNavigationReady = 'true';
    });
  }

  window.AAIRMobileNavigation = { init };
  init();
})();
