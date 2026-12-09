const nav = document.getElementById('top-nav');
const homeHeader = nav?.matches('.home-header') ? nav : null;
const isHomePage = Boolean(document.querySelector('main .home-hero'));

if (nav) {
    const updateHeaderState = homeHeader
        ? () => nav.classList.toggle('is-scrolled', window.scrollY > 8)
        : () => {
            const scrolled = window.scrollY > 50;
            ['bg-white/90', 'backdrop-blur-xl', 'shadow-md', 'py-2'].forEach(name => nav.classList.toggle(name, scrolled));
            ['bg-transparent', 'py-4'].forEach(name => nav.classList.toggle(name, !scrolled));
        };
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    updateHeaderState();
}

const homeMenu = document.getElementById('homeMenuToggle');
const homeNavigation = document.getElementById('home-navigation');
const homeDropdownItems = [...document.querySelectorAll('.home-nav__item--dropdown')];

if (homeMenu && homeNavigation && homeHeader) {
    document.body.classList.add('has-home-menu');
    const isMobile = () => window.innerWidth <= 1199;

    const setDropdown = (item, open) => {
        const trigger = item.querySelector('.home-nav__trigger');
        if (!trigger) return;
        item.classList.toggle('is-open', open);
        trigger.setAttribute('aria-expanded', String(open));
    };

    const closeDropdowns = (except = null) => {
        homeDropdownItems.forEach(item => {
            if (item !== except) setDropdown(item, false);
        });
    };

    const setMobileMenu = (open) => {
        homeHeader.classList.toggle('is-menu-open', open);
        homeMenu.setAttribute('aria-expanded', String(open));
        homeMenu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        document.body.classList.toggle('home-nav-lock', open);
        if (!open) closeDropdowns();
    };

    homeDropdownItems.forEach(item => {
        const trigger = item.querySelector('.home-nav__trigger');
        const panel = item.querySelector('.home-nav__dropdown');
        if (!trigger || !panel) return;

        // CSS handles hover/focus-within; JS mirrors that state to aria-expanded.
        item.addEventListener('mouseenter', () => {
            if (!isMobile()) {
                closeDropdowns(item);
                setDropdown(item, true);
            }
        });

        item.addEventListener('mouseleave', () => {
            if (!item.contains(document.activeElement)) setDropdown(item, false);
        });

        item.addEventListener('focusin', () => {
            if (!isMobile()) {
                closeDropdowns(item);
                setDropdown(item, true);
            }
        });

        item.addEventListener('focusout', () => {
            window.setTimeout(() => {
                if (!item.contains(document.activeElement)) setDropdown(item, false);
            }, 0);
        });

        trigger.addEventListener('click', event => {
            event.preventDefault();
            const willOpen = !item.classList.contains('is-open');
            closeDropdowns(item);
            setDropdown(item, willOpen);
        });

        trigger.addEventListener('keydown', event => {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                closeDropdowns(item);
                setDropdown(item, true);
                panel.querySelector('a')?.focus();
            }

            if (event.key === 'Escape') {
                event.preventDefault();
                setDropdown(item, false);
                trigger.focus();
            }
        });
    });

    homeMenu.addEventListener('click', () => {
        setMobileMenu(!homeHeader.classList.contains('is-menu-open'));
    });

    homeNavigation.addEventListener('click', event => {
        if (event.target.closest('a')) setMobileMenu(false);
    });

    document.addEventListener('click', event => {
        if (!homeHeader.contains(event.target)) {
            setMobileMenu(false);
            closeDropdowns();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;

        const openItem = homeDropdownItems.find(item => item.classList.contains('is-open'));
        if (openItem) {
            const trigger = openItem.querySelector('.home-nav__trigger');
            setDropdown(openItem, false);
            trigger?.focus();
            return;
        }

        if (homeHeader.classList.contains('is-menu-open')) {
            setMobileMenu(false);
            homeMenu.focus();
        }
    });

    window.addEventListener('resize', () => {
        if (!isMobile()) setMobileMenu(false);
    });
}

const homeYear = document.getElementById('homeYear');
if (homeYear) homeYear.textContent = String(new Date().getFullYear());

// Keep the active link aligned with the current section in either scroll direction.
if (homeHeader && isHomePage) {
    const navItems = [...homeHeader.querySelectorAll('[data-nav-section]')];
    const sectionIds = new Set(navItems.map(item => item.dataset.navSection));
    const sections = [...document.querySelectorAll('main section[id]')]
        .filter(section => sectionIds.has(section.id));
    let activeSection;
    let pendingFrame = null;

    const updateActiveSection = () => {
        pendingFrame = null;
        const activationLine = homeHeader.offsetHeight + 96;
        const current = sections.findLast(section => {
            const box = section.getBoundingClientRect();
            return box.height !== 0 && box.top <= activationLine;
        })?.id;

        if (current === activeSection) return;
        activeSection = current;
        const activeNodes = navItems.filter(item => item.dataset.navSection === current);
        const currentLink = activeNodes.find(item => item.matches('a'));

        navItems.forEach(item => {
            item.classList.toggle('is-active', activeNodes.includes(item));
            if (item === currentLink) item.setAttribute('aria-current', 'location');
            else item.removeAttribute('aria-current');
        });
        homeDropdownItems.forEach(item => {
            item.classList.toggle('is-active', activeNodes.some(node => item.contains(node)));
        });
    };

    const scheduleUpdate = () => {
        if (pendingFrame === null) pendingFrame = requestAnimationFrame(updateActiveSection);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    updateActiveSection();
}
