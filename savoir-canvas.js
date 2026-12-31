(function () {
    'use strict';

    const parameters = {
        size: 40,
        radius: 1.5,
        proximity: 125,
        growth: 40,
        ease: 0.08
    };

    class Circle {
        constructor(radius, x, y) {
            this._radius = radius;
            this.radius = radius;
            this.growthValue = 0;
            this.x = x;
            this.y = y;
        }

        draw(context, ease) {
            const target = this._radius + this.growthValue;
            this.radius += (target - this.radius) * ease;
            const r = this.radius;
            context.moveTo(this.x + r, this.y);
            context.arc(this.x, this.y, r, 0, Math.PI * 2);
            return Math.abs(target - this.radius);
        }

        setGrowth(value) {
            this.growthValue = value;
        }
    }

    function mapValue(value, min1, max1, min2, max2) {
        return min2 + ((value - min1) / (max1 - min1)) * (max2 - min2);
    }

    function initSavoirCanvas() {
        const canvas = document.getElementById('savoir-canvas');
        const section = document.getElementById('savoir');
        const container = document.getElementById('savoirScrollContainer');
        if (!canvas || !container) return;

        const context = canvas.getContext('2d');
        if (!context) return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const maxDist = parameters.radius + parameters.proximity;
        const maxDistSq = maxDist * maxDist;

        let circles = [];
        let viewWidth = window.innerWidth;
        let viewHeight = window.innerHeight;
        let isSectionLocked = false;
        let isSectionNear = false;
        let rafId = null;
        let resizeTimer = null;
        let lastActiveIndex = -1;

        const items = [
            document.getElementById('item1'),
            document.getElementById('item2'),
            document.getElementById('item3'),
            document.getElementById('item4')
        ];

        function buildCircles() {
            circles = [];
            const { size, radius } = parameters;
            const columns = Math.ceil(viewWidth / size) + 1;
            const rows = Math.ceil(viewHeight / size) + 1;
            const amount = columns * rows;
            for (let i = 0; i < amount; i++) {
                const column = i % columns;
                const row = Math.floor(i / columns);
                circles.push(new Circle(radius, size * column, size * row));
            }
        }

        function drawFrame() {
            context.fillStyle = '#111111';
            context.fillRect(0, 0, viewWidth, viewHeight);

            context.beginPath();
            context.fillStyle = '#ADADAD';

            let maxDelta = 0;
            for (let i = 0; i < circles.length; i++) {
                const c = circles[i];
                if (!isSectionLocked) {
                    c.setGrowth(0);
                }
                const delta = c.draw(context, parameters.ease);
                if (delta > maxDelta) maxDelta = delta;
            }
            context.fill();
            return maxDelta;
        }

        function stopLoop() {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        function loop() {
            if (prefersReducedMotion || document.hidden) {
                rafId = null;
                return;
            }
            const maxDelta = drawFrame();
            if (!isSectionLocked && maxDelta <= 0.05) {
                // Snap cleanly to base radius and stop RAF until needed
                for (let i = 0; i < circles.length; i++) {
                    circles[i].radius = circles[i]._radius;
                    circles[i].growthValue = 0;
                }
                drawFrame();
                rafId = null;
                return;
            }
            if (!isSectionNear && maxDelta <= 0.05) {
                rafId = null;
                return;
            }
            rafId = requestAnimationFrame(loop);
        }

        function wakeLoop() {
            if (prefersReducedMotion) {
                drawFrame();
                return;
            }
            if (rafId === null && !document.hidden) {
                rafId = requestAnimationFrame(loop);
            }
        }

        function resizeCanvas() {
            viewWidth = window.innerWidth;
            viewHeight = window.innerHeight;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(viewWidth * dpr);
            canvas.height = Math.round(viewHeight * dpr);
            canvas.style.width = `${viewWidth}px`;
            canvas.style.height = `${viewHeight}px`;
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            buildCircles();
            drawFrame();
            if (isSectionNear || isSectionLocked) {
                wakeLoop();
            }
        }

        function handleResize() {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(resizeCanvas, 150);
        }

        function handleMouseMove(event) {
            if (!isSectionLocked || prefersReducedMotion) return;
            const mx = event.clientX;
            const my = event.clientY;
            const { radius, proximity, growth } = parameters;

            for (let i = 0; i < circles.length; i++) {
                const c = circles[i];
                const dx = c.x - mx;
                const dy = c.y - my;
                const distSq = dx * dx + dy * dy;
                if (distSq < maxDistSq) {
                    const distance = Math.sqrt(distSq);
                    let d = mapValue(distance, radius, radius + proximity, growth, 0);
                    if (d < 0) d = 0;
                    c.setGrowth(d);
                } else if (c.growthValue !== 0) {
                    c.setGrowth(0);
                }
            }
            wakeLoop();
        }

        function updateScrollState() {
            const rect = container.getBoundingClientRect();
            const vh = window.innerHeight;
            const totalScrollDistance = rect.height - vh;
            const scrolledDistance = -rect.top;

            let progress = totalScrollDistance > 0 ? scrolledDistance / totalScrollDistance : 0;
            if (progress < 0) progress = 0;
            if (progress > 1) progress = 1;

            const wasLocked = isSectionLocked;
            isSectionLocked = rect.top <= 0 && rect.bottom >= vh;
            if (isSectionLocked && !wasLocked) {
                wakeLoop();
            } else if (!isSectionLocked && wasLocked) {
                wakeLoop();
            }

            let activeIndex;
            if (progress < 0.25) activeIndex = 0;
            else if (progress < 0.5) activeIndex = 1;
            else if (progress < 0.75) activeIndex = 2;
            else activeIndex = 3;

            if (activeIndex !== lastActiveIndex) {
                lastActiveIndex = activeIndex;
                items.forEach((item, index) => {
                    if (!item) return;
                    item.classList.remove('active', 'prev', 'next');
                    if (index === activeIndex) {
                        item.classList.add('active');
                    } else if (index === activeIndex - 1) {
                        item.classList.add('prev');
                    } else if (index === activeIndex + 1) {
                        item.classList.add('next');
                    }
                });
            }
        }

        if (section && 'IntersectionObserver' in window) {
            const io = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        isSectionNear = entry.isIntersecting;
                        if (isSectionNear) {
                            wakeLoop();
                        }
                    });
                },
                { rootMargin: '200px 0px' }
            );
            io.observe(section);
        } else {
            isSectionNear = true;
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopLoop();
            } else if (isSectionNear || isSectionLocked) {
                wakeLoop();
            }
        });

        window.addEventListener('resize', handleResize, { passive: true });
        if (!prefersReducedMotion) {
            window.addEventListener('mousemove', handleMouseMove, { passive: true });
        }

        if (window.myrLenis && typeof window.myrLenis.on === 'function') {
            window.myrLenis.on('scroll', updateScrollState);
        } else {
            window.addEventListener('scroll', updateScrollState, { passive: true });
        }

        resizeCanvas();
        updateScrollState();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSavoirCanvas);
    } else {
        initSavoirCanvas();
    }
})();
