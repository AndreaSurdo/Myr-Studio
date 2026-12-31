(function () {
    'use strict';

    const FALLBACK_IMG_SVG =
        'data:image/svg+xml;charset=UTF-8,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">' +
                '<rect width="400" height="500" fill="#1a1a1a"/>' +
                '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
                'fill="#888888" font-family="Inter, sans-serif" font-size="14" letter-spacing="2">IMAGE UNAVAILABLE</text>' +
            '</svg>'
        );

    function safeGetStorage(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function safeSetStorage(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (e) {
            // Ignore storage quota or privacy mode errors
        }
    }

    function normalizeImage(src) {
        if (typeof window.normalizeProductImage === 'function') {
            return window.normalizeProductImage(src);
        }
        if (typeof src !== 'string') return '';
        return src.replace(/^(assets\/(?:bag-\d+|hero|sustainability-hero))\.png$/i, '$1.webp');
    }

    window.getCartItems = function () {
        const raw = safeGetStorage('myr_cart_items');
        if (!raw) return [];
        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.map((item) => {
                if (!item || typeof item !== 'object') return item;
                return Object.assign({}, item, {
                    image: normalizeImage(item.image)
                });
            });
        } catch (e) {
            return [];
        }
    };

    window.saveCartItems = function (items) {
        const safeItems = Array.isArray(items) ? items : [];
        safeSetStorage('myr_cart_items', JSON.stringify(safeItems));
        safeSetStorage('myr_cart_count', String(safeItems.length));
    };

    window.updateCartCount = function () {
        const count = window.getCartItems().length;
        const cartCountEl = document.getElementById('cart-count');
        const cartCountMenuEl = document.getElementById('cart-count-menu');
        if (cartCountEl) cartCountEl.textContent = String(count);
        if (cartCountMenuEl) cartCountMenuEl.textContent = String(count);
    };

    window.addToCartItem = function (id, title, price, image) {
        const catalog = window.MYR_PRODUCTS || {};
        const fallback = catalog[String(id)];
        const entry = {
            id: String(id),
            title: title || (fallback ? fallback.title : 'Product'),
            price: price || (fallback ? fallback.price : '€ 0.00'),
            image: normalizeImage(image || (fallback ? fallback.webp : ''))
        };
        const cartItems = window.getCartItems();
        cartItems.push(entry);
        window.saveCartItems(cartItems);
        window.updateCartCount();
    };

    // Global image error fallback (captures failures without inline onerror)
    document.addEventListener(
        'error',
        (event) => {
            const target = event.target;
            if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
                target.dataset.fallbackApplied = '1';
                target.style.backgroundColor = '#1a1a1a';
                target.src = FALLBACK_IMG_SVG;
            }
        },
        true
    );

    document.addEventListener('DOMContentLoaded', () => {
        const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const prefersReducedMotion = reducedMotionQuery.matches;

        // 0. Accessible Hero Title Letter Split
        const heroTitle = document.querySelector('.hero-title');
        if (heroTitle) {
            const text = heroTitle.textContent;
            heroTitle.setAttribute('aria-label', text);
            heroTitle.textContent = '';
            const frag = document.createDocumentFragment();
            Array.from(text).forEach((char, index) => {
                const span = document.createElement('span');
                span.textContent = char;
                span.className = 'title-letter';
                span.setAttribute('aria-hidden', 'true');
                if (!prefersReducedMotion) {
                    span.style.transitionDelay = `${0.3 + index * 0.05}s`;
                }
                frag.appendChild(span);
            });
            heroTitle.appendChild(frag);
        }

        // 1. Trigger initial reveal animation cleanly after paint
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                document.body.classList.remove('is-loading');
                document.body.classList.add('loaded');
            });
        });

        // 2. Initialize Lenis (skip if user prefers reduced motion)
        let lenis = null;
        let lenisRafId = null;

        function startLenisRaf() {
            if (!lenis || lenisRafId !== null || document.hidden) return;
            const raf = (time) => {
                if (document.hidden) {
                    lenisRafId = null;
                    return;
                }
                lenis.raf(time);
                lenisRafId = requestAnimationFrame(raf);
            };
            lenisRafId = requestAnimationFrame(raf);
        }

        function stopLenisRaf() {
            if (lenisRafId !== null) {
                cancelAnimationFrame(lenisRafId);
                lenisRafId = null;
            }
        }

        if (!prefersReducedMotion && typeof window.Lenis !== 'undefined') {
            try {
                lenis = new window.Lenis({
                    orientation: 'vertical',
                    smoothWheel: true,
                    syncTouch: false,
                    touchMultiplier: 2,
                    duration: 1.2,
                    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
                });
                window.myrLenis = lenis;
                startLenisRaf();
                document.addEventListener('visibilitychange', () => {
                    if (document.hidden) {
                        stopLenisRaf();
                    } else {
                        startLenisRaf();
                    }
                });
            } catch (e) {
                window.myrLenis = null;
            }
        }

        // 3. Accessible Menu Controller
        const menuContainer = document.querySelector('.menu-container');
        const menuTrigger = document.getElementById('menu-trigger');
        const menuDropdown = document.getElementById('menu-dropdown');
        const menuLinks = document.querySelectorAll('.menu-link');

        function setMenuState(isOpen, restoreFocus) {
            if (!menuContainer) return;
            menuContainer.classList.toggle('active', isOpen);
            if (menuTrigger) {
                menuTrigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                menuTrigger.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
            }
            if (menuDropdown) {
                menuDropdown.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
            }
            if (!isOpen && restoreFocus && menuTrigger) {
                menuTrigger.focus();
            }
        }

        if (menuTrigger) {
            menuTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = menuContainer ? !menuContainer.classList.contains('active') : false;
                setMenuState(isOpen, false);
            });
        }

        document.addEventListener('click', (e) => {
            if (
                menuContainer &&
                menuContainer.classList.contains('active') &&
                !menuContainer.contains(e.target)
            ) {
                setMenuState(false, false);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (
                e.key === 'Escape' &&
                menuContainer &&
                menuContainer.classList.contains('active')
            ) {
                setMenuState(false, true);
            }
        });

        menuLinks.forEach((link) => {
            link.addEventListener('click', () => {
                setMenuState(false, false);
            });
        });

        // 4. Cart Sync & Delegated Actions
        window.updateCartCount();
        window.addEventListener('storage', (e) => {
            if (e.key === 'myr_cart_items' || e.key === 'myr_cart_count') {
                window.updateCartCount();
            }
        });

        function triggerBlobAnimation(btn) {
            if (!btn) return;
            const duration = parseInt(btn.dataset.blobDuration, 10) || 3000;
            if (btn._blobTimer) {
                clearTimeout(btn._blobTimer);
            }
            btn.classList.add('active');
            btn._blobTimer = setTimeout(() => {
                btn.classList.remove('active');
                btn._blobTimer = null;
            }, duration);
        }

        document.addEventListener('click', (e) => {
            const addBtn = e.target.closest('[data-add-to-cart]');
            if (addBtn) {
                e.stopPropagation();
                const productId = addBtn.getAttribute('data-add-to-cart');
                window.addToCartItem(productId);
                triggerBlobAnimation(addBtn);
                return;
            }

            const blobBtn = e.target.closest('.blob-btn');
            if (blobBtn) {
                triggerBlobAnimation(blobBtn);
            }
        });

        // 5. Scroll Animations (cached DOM refs, GPU transforms, passive listener)
        const heritageBg = document.querySelector('.heritage-bg');
        const heritageSection = document.querySelector('.heritage-section');
        const heroImg = document.getElementById('hero-img');

        function updateAnimations(lenisEvent) {
            if (prefersReducedMotion) return;
            const viewportHeight = window.innerHeight;
            const scrollY =
                lenisEvent && typeof lenisEvent.scroll === 'number'
                    ? lenisEvent.scroll
                    : window.scrollY || window.pageYOffset || 0;

            if (heroImg && scrollY <= viewportHeight * 1.2) {
                heroImg.style.transform = `translate3d(0, ${scrollY * 0.5}px, 0)`;
            }

            if (heritageBg && heritageSection) {
                const rect = heritageSection.getBoundingClientRect();
                if (rect.top < viewportHeight && rect.bottom > 0) {
                    const progress = (viewportHeight - rect.top) / (viewportHeight + rect.height);
                    const yPos = -10 + progress * 20;
                    heritageBg.style.transform = `translate3d(0, ${yPos}%, 0)`;
                }
            }
        }

        if (lenis) {
            lenis.on('scroll', updateAnimations);
        } else {
            window.addEventListener('scroll', () => updateAnimations(), { passive: true });
            window.addEventListener('resize', () => updateAnimations(), { passive: true });
        }
        updateAnimations();

        // 6. Header Color Logic
        const header = document.querySelector('.site-header');
        const sections = document.querySelectorAll('section[data-theme]');
        if (header && sections.length > 0 && 'IntersectionObserver' in window) {
            const headerObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            const theme = entry.target.getAttribute('data-theme');
                            header.classList.toggle('light-theme-active', theme === 'light');
                        }
                    });
                },
                { rootMargin: '-10% 0px -80% 0px' }
            );
            sections.forEach((sec) => headerObserver.observe(sec));
        }

        // 7. Reveal On Scroll (unobserve after first reveal)
        const revealEls = document.querySelectorAll('.reveal-on-scroll, .scrub-slide-up');
        if (revealEls.length > 0) {
            if ('IntersectionObserver' in window && !prefersReducedMotion) {
                const revealObserver = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (entry.isIntersecting) {
                                entry.target.classList.add('active-scroll');
                                revealObserver.unobserve(entry.target);
                            }
                        });
                    },
                    { threshold: 0.1 }
                );
                revealEls.forEach((el) => revealObserver.observe(el));
            } else {
                revealEls.forEach((el) => el.classList.add('active-scroll'));
            }
        }

        // 8. Smooth Anchor Links
        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', function (e) {
                const targetId = this.getAttribute('href');
                if (!targetId || targetId === '#') {
                    e.preventDefault();
                    return;
                }
                const target = document.querySelector(targetId);
                if (!target) return;
                e.preventDefault();
                if (lenis) {
                    lenis.scrollTo(target);
                } else {
                    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                }
            });
        });
    });
})();
