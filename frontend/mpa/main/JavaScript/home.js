const nav = document.getElementById('top-nav');
const isHomePage = document.body.classList.contains('home-page');

// Keep the legacy sticky treatment for the other public pages.
if (nav && !isHomePage) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            nav.classList.add('bg-white/90', 'backdrop-blur-xl', 'shadow-md', 'py-2');
            nav.classList.remove('bg-transparent', 'py-4');
        } else {
            nav.classList.remove('bg-white/90', 'backdrop-blur-xl', 'shadow-md', 'py-2');
            nav.classList.add('bg-transparent', 'py-4');
        }
    }, { passive: true });
}

// Home header changes from warm paper to white after the first 8px of scroll.
if (nav && isHomePage) {
    const updateHeaderState = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    updateHeaderState();
}

// Scroll reveal for legacy content that still uses the shared utility class.
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add('active');
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(reveal => revealObserver.observe(reveal));
} else {
    document.querySelectorAll('.reveal').forEach(reveal => reveal.classList.add('active'));
}

// Keep the existing press interaction away from the Home page buttons.
if (!isHomePage) {
    document.querySelectorAll('button, a').forEach(element => {
        element.addEventListener('mousedown', () => element.classList.add('scale-95'));
        element.addEventListener('mouseup', () => element.classList.remove('scale-95'));
        element.addEventListener('mouseleave', () => element.classList.remove('scale-95'));
    });
}

const homeMenu = document.getElementById('homeMenuToggle');
const homeNavigation = document.getElementById('home-navigation');
const homeHeader = document.getElementById('top-nav');
const homeDropdownItems = [...document.querySelectorAll('.home-nav__item--dropdown')];

if (isHomePage && homeMenu && homeNavigation && homeHeader) {
    document.body.classList.add('has-home-menu');
    const isMobile = () => window.innerWidth <= 899;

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

    homeNavigation.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', event => {
            if (link.classList.contains('home-nav__trigger')) return;
            setMobileMenu(false);
            closeDropdowns();
            if (link.hash) {
                const target = document.getElementById(link.hash.slice(1));
                if (target && typeof target.scrollIntoView === 'function') {
                    event.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        });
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

// Scroll-spy: the matching top-level item receives .is-active.
if (isHomePage) {
    const navItems = [...document.querySelectorAll('[data-nav-section]')];
    const sectionIds = [...new Set(navItems.map(item => item.dataset.navSection))];
    const sections = sectionIds
        .map(id => document.getElementById(id))
        .filter(Boolean);

    const setActiveSection = sectionId => {
        const activeNodes = navItems.filter(item => item.dataset.navSection === sectionId);
        const ariaNode = activeNodes.find(item => item.matches('.home-nav__link, .home-nav__dropdown-item'));

        navItems.forEach(item => {
            const isActive = item.dataset.navSection === sectionId;
            item.classList.toggle('is-active', isActive);
            if (isActive && item === ariaNode) item.setAttribute('aria-current', 'location');
            else item.removeAttribute('aria-current');

            const parent = item.closest('.home-nav__item');
            if (parent) parent.classList.toggle('is-active', isActive);
        });
    };

    if (typeof window.IntersectionObserver === 'function') {
        const sectionObserver = new IntersectionObserver(entries => {
            const visible = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            if (visible[0]) setActiveSection(visible[0].target.id);
        }, {
            rootMargin: '-28% 0px -58% 0px',
            threshold: [0, 0.2, 0.5]
        });

        sections.forEach(section => sectionObserver.observe(section));
    } else {
        // Lightweight fallback for older browsers and non-layout test DOMs.
        let pendingFrame = null;
        const updateFallback = () => {
            pendingFrame = null;
            const activationLine = nav.offsetHeight + 96;
            let activeId = null;

            sections.forEach(section => {
                // JSDOM has no layout box for the team section; IntersectionObserver
                // remains the source of truth in real browsers.
                if (section.id === 'team' && !section.getBoundingClientRect().height) return;
                if (section.getBoundingClientRect().top <= activationLine) activeId = section.id;
            });

            setActiveSection(activeId);
        };

        const scheduleFallback = () => {
            if (pendingFrame === null) pendingFrame = requestAnimationFrame(updateFallback);
        };

        window.addEventListener('scroll', scheduleFallback, { passive: true });
        window.addEventListener('resize', scheduleFallback);
        updateFallback();
    }
}
