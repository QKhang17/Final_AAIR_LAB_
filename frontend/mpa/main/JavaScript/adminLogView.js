const logDrawer = document.getElementById('detail-drawer');
const logOverlay = document.getElementById('drawer-overlay');
let logDrawerOpener;

function openDrawer(opener) {
    logDrawerOpener = opener;
    logOverlay.classList.remove('hidden');
    logDrawer.inert = false;
    logDrawer.classList.add('open');
    logDrawer.querySelector('[aria-label="Close log details"]').focus();
}

function closeDrawer() {
    logDrawer.classList.remove('open');
    logDrawer.inert = true;
    logOverlay.classList.add('hidden');
    logDrawerOpener?.focus();
}

document.addEventListener('keydown', event => {
    if (!logDrawer?.classList.contains('open')) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
    }
    if (event.key !== 'Tab') return;
    const controls = [...logDrawer.querySelectorAll('button:not(:disabled)')];
    const target = event.shiftKey ? controls.at(-1) : controls[0];
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (document.activeElement === edge || !logDrawer.contains(document.activeElement)) {
        event.preventDefault();
        target?.focus();
    }
});
