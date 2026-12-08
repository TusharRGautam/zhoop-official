(function () {
    'use strict';

    const prefersReducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGSAP = typeof window.gsap !== 'undefined';
    const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined';

    // ── STICKY TOP LOCK ON LOAD ──
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }

    if (!window.location.hash) {
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, 0);
    }

    window.addEventListener('load', () => {
        if (!window.location.hash) {
            document.documentElement.style.scrollBehavior = 'auto';
            window.scrollTo(0, 0);
            setTimeout(() => {
                document.documentElement.style.scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
            }, 100);
        } else {
            document.documentElement.style.scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
        }
    });

    // ── TOAST NOTIFICATION HELPER ──
    function showToast(message, iconClass = 'fas fa-check-circle') {
        let toast = document.getElementById('zhoop-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'zhoop-toast';
            toast.className = 'zhoop-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<i class="${iconClass}" style="color:var(--cyan);"></i><span></span>`;
        toast.querySelector('span').textContent = message;
        toast.classList.add('show');
        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 3200);
    }

    // ── AUTO-UPDATE COPYRIGHT YEAR ──
    const currentYear = String(new Date().getFullYear());
    document.querySelectorAll('.js-year').forEach(el => {
        el.textContent = currentYear;
    });

    // ── 3D ROLL-TEXT LINK SETUP ──
    document.querySelectorAll('.footer-links a').forEach(link => {
        const txt = link.textContent.trim();
        link.classList.add('roll-link');
        link.innerHTML = `
            <span class="roll-wrapper">
                <span class="roll-original">${txt}</span>
                <span class="roll-hover">${txt}</span>
            </span>
        `;
    });

    // ── SCROLL PROGRESS BAR, NAV STATE & BACK-TO-TOP ──
    const mainNav = document.getElementById('main-nav');
    let progressBar = document.querySelector('.scroll-progress-bar');
    if (!progressBar) {
        progressBar = document.createElement('div');
        progressBar.className = 'scroll-progress-bar';
        document.body.prepend(progressBar);
    }

    let backToTop = document.getElementById('backToTop');
    if (!backToTop) {
        backToTop = document.createElement('button');
        backToTop.id = 'backToTop';
        backToTop.className = 'back-to-top';
        backToTop.type = 'button';
        backToTop.setAttribute('aria-label', 'Back to top');
        backToTop.innerHTML = '<i class="fas fa-arrow-up"></i>';
        document.body.appendChild(backToTop);
    }
    backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });

    function updateScrollUI() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
        progressBar.style.width = pct + '%';

        if (mainNav) {
            mainNav.classList.toggle('scrolled', scrollTop > 40);
        }
        backToTop.classList.toggle('visible', scrollTop > 500);
    }
    window.addEventListener('scroll', updateScrollUI, { passive: true });
    updateScrollUI();

    // ── PARTICLE CANVAS (3D Liquid Silver Wave Mesh) ──
    const canvas = document.getElementById('particle-canvas');
    if (canvas && canvas.getContext) {
        const ctx = canvas.getContext('2d');
        let W = 0;
        let H = 0;
        let dpr = 1;
        let time = 0;
        let rafId = null;
        let cols = 30;
        let rows = 26;
        let spacing = 46;

        const focalLength = 420;
        let angleX = 0.52;
        let angleY = 0.42;
        let targetAngleX = 0.52;
        let targetAngleY = 0.42;

        let targetMouseX = 0;
        let targetMouseY = 0;
        let curMouseX = 0;
        let curMouseY = 0;

        function resizeCanvas() {
            W = window.innerWidth;
            H = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.floor(W * dpr);
            canvas.height = Math.floor(H * dpr);
            canvas.style.width = W + 'px';
            canvas.style.height = H + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const isMobile = W < 768;
            cols = isMobile ? 16 : 30;
            rows = isMobile ? 16 : 26;
            spacing = isMobile ? 54 : 46;
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        function updatePointerWave(clientX, clientY) {
            targetMouseX = (clientX / Math.max(1, W)) * 2 - 1;
            targetMouseY = (clientY / Math.max(1, H)) * 2 - 1;
            targetAngleY = 0.42 + targetMouseX * 0.14;
            targetAngleX = 0.52 + targetMouseY * 0.14;
        }

        document.addEventListener('mousemove', e => {
            updatePointerWave(e.clientX, e.clientY);
        }, { passive: true });

        document.addEventListener('touchmove', e => {
            if (e.touches && e.touches[0]) {
                updatePointerWave(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });

        window.addEventListener('scroll', () => {
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const scrolled = window.scrollY / maxScroll;
            targetAngleY = 0.42 + targetMouseX * 0.14 + scrolled * 0.48;
        }, { passive: true });

        function project3D(x, y, z) {
            const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
            const x1 = x * cosY - z * sinY;
            const z1 = x * sinY + z * cosY;

            const cosX = Math.cos(angleX), sinX = Math.sin(angleX);
            const y2 = y * cosX - z1 * sinX;
            const z2 = y * sinX + z1 * cosX;

            const zPos = z2 + 820;
            if (zPos <= 10) return null;

            const scale = focalLength / zPos;
            return {
                x: W / 2 + x1 * scale,
                y: H / 2 + y2 * scale,
                depth: zPos,
                scale: scale,
                crest: Math.max(0, Math.min(1, (26 - y) / 56))
            };
        }

        function drawMeshFrame() {
            ctx.clearRect(0, 0, W, H);
            time += 0.022;

            curMouseX += (targetMouseX - curMouseX) * 0.07;
            curMouseY += (targetMouseY - curMouseY) * 0.07;
            angleX += (targetAngleX - angleX) * 0.07;
            angleY += (targetAngleY - angleY) * 0.07;

            const projectedPoints = [];

            for (let c = 0; c < cols; c++) {
                projectedPoints[c] = [];
                for (let r = 0; r < rows; r++) {
                    const x = (c - cols / 2) * spacing;
                    const z = (r - rows / 2) * spacing;

                    const distFromCenter = Math.sqrt(x * x + z * z);
                    const wave1 = Math.sin(distFromCenter * 0.011 - time * 1.45) * 30;
                    const wave2 = Math.cos(x * 0.0085 + time * 1.1) * Math.sin(z * 0.0085 + time * 0.9) * 18;
                    const wave3 = Math.sin((x + z) * 0.006 - time) * 8;

                    const mouseDistX = x - curMouseX * 280;
                    const mouseDistZ = z - curMouseY * 280;
                    const mouseDist = Math.sqrt(mouseDistX * mouseDistX + mouseDistZ * mouseDistZ);
                    const mouseFactor = Math.max(0, 160 - mouseDist) / 160;
                    const mouseRipple = Math.sin(mouseDist * 0.048 - time * 3.8) * 34 * mouseFactor;

                    projectedPoints[c][r] = project3D(x, wave1 + wave2 + wave3 + mouseRipple, z);
                }
            }

            ctx.lineWidth = 0.72;
            for (let c = 0; c < cols; c++) {
                for (let r = 0; r < rows; r++) {
                    const p = projectedPoints[c][r];
                    if (!p) continue;

                    const baseAlpha = Math.min(0.22, p.scale * 0.16) * (1 - (p.depth - 400) / 920);
                    if (baseAlpha <= 0) continue;

                    const crestAlpha = baseAlpha * (0.55 + p.crest * 0.95);

                    if (c < cols - 1) {
                        const pRight = projectedPoints[c + 1][r];
                        if (pRight) {
                            ctx.strokeStyle = `rgba(241, 245, 249, ${crestAlpha})`;
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(pRight.x, pRight.y);
                            ctx.stroke();
                        }
                    }

                    if (r < rows - 1) {
                        const pBottom = projectedPoints[c][r + 1];
                        if (pBottom) {
                            ctx.strokeStyle = `rgba(148, 163, 184, ${baseAlpha * 0.85})`;
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(pBottom.x, pBottom.y);
                            ctx.stroke();
                        }
                    }
                }
            }

            for (let c = 0; c < cols; c += 2) {
                for (let r = 0; r < rows; r += 2) {
                    const p = projectedPoints[c][r];
                    if (!p) continue;

                    const depthFade = 1 - (p.depth - 400) / 920;
                    if (depthFade <= 0) continue;

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.scale * (0.7 + p.crest * 0.65), 0, Math.PI * 2);
                    ctx.fillStyle = p.crest > 0.55
                        ? `rgba(255, 255, 255, ${0.52 * depthFade})`
                        : `rgba(203, 213, 225, ${0.32 * depthFade})`;
                    ctx.fill();
                }
            }
        }

        let lastFrameTime = 0;
        function animateCanvas(now) {
            const minFrameInterval = W < 768 ? 33 : 0; // ~30fps cap on mobile for battery & smoothness
            if (!document.hidden && (!lastFrameTime || now - lastFrameTime >= minFrameInterval)) {
                lastFrameTime = now;
                drawMeshFrame();
            }
            rafId = requestAnimationFrame(animateCanvas);
        }

        if (prefersReducedMotion) {
            drawMeshFrame();
        } else {
            animateCanvas();
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                } else if (!document.hidden && !rafId) {
                    animateCanvas();
                }
            });
        }
    }

    // ── PREMIUM HACKER TEXT DECRYPTION SCRAMBLER ──
    const scrambleLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+-/<>[]{}';

    function scramble(element) {
        if (prefersReducedMotion) return;
        if (element.classList.contains('no-scramble')) return;
        if (element.classList.contains('scrambling')) return;
        element.classList.add('scrambling');

        const originalText = element.getAttribute('data-value') || element.innerText;
        if (!element.getAttribute('data-value')) {
            element.setAttribute('data-value', originalText);
        }

        let iteration = 0;
        const interval = setInterval(() => {
            element.textContent = originalText
                .split('')
                .map((char, index) => {
                    if (char === ' ' || char === '\n' || char === '\r') return char;
                    if (index < iteration) return originalText[index];
                    return scrambleLetters[Math.floor(Math.random() * scrambleLetters.length)];
                })
                .join('');

            if (iteration >= originalText.length) {
                clearInterval(interval);
                element.textContent = originalText;
                element.classList.remove('scrambling');
            }
            iteration += 1 / 3;
        }, 25);
    }

    document.querySelectorAll('.section-title, .section-label, .contact-mega, .hp-kicker, .hp-scramble, .footer-links a').forEach(el => {
        el.addEventListener('mouseenter', () => {
            const original = el.querySelector('.roll-original');
            const hover = el.querySelector('.roll-hover');
            if (original && hover) {
                scramble(original);
                scramble(hover);
            } else {
                scramble(el);
            }
        });
    });

    if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    scramble(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        document.querySelectorAll('.section-title, .section-label, .contact-mega, .hp-kicker, .hp-scramble').forEach(el => {
            observer.observe(el);
        });
    }

    // ── DESKTOP CURSOR AURA RING ──
    if (!prefersReducedMotion && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        const aura = document.createElement('div');
        aura.className = 'cursor-aura';
        document.body.appendChild(aura);

        let ax = -100, ay = -100, tx = -100, ty = -100;
        let auraRaf = null;

        const moveAura = () => {
            ax += (tx - ax) * 0.22;
            ay += (ty - ay) * 0.22;
            aura.style.transform = `translate(${ax}px, ${ay}px) translate(-50%, -50%)`;
            if (Math.abs(tx - ax) < 0.25 && Math.abs(ty - ay) < 0.25) {
                auraRaf = null;
                return;
            }
            auraRaf = requestAnimationFrame(moveAura);
        };

        document.addEventListener('mousemove', e => {
            tx = e.clientX;
            ty = e.clientY;
            if (!aura.classList.contains('active')) {
                ax = tx; ay = ty;
                aura.classList.add('active');
            }
            if (!auraRaf) auraRaf = requestAnimationFrame(moveAura);
            const interactive = e.target.closest('a, button, .hp-work-card, .hp-service-card, .hp-app-strip, .hp-team-card, .hp-mini-proof, .s-card, .w-card');
            aura.classList.toggle('hovering', Boolean(interactive));
        }, { passive: true });

        document.addEventListener('mouseleave', () => {
            aura.classList.remove('active');
        });
    }

    // ── 3D PARALLAX TILT & MOUSE SPOTLIGHT ON CARDS (DESKTOP FINE POINTER) ──
    if (hasGSAP && !prefersReducedMotion && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        document.querySelectorAll('.s-card, .w-card, .hp-work-card, .hp-service-card, .hp-app-strip, .hp-team-card, .hp-mini-proof, .hp-hero-board').forEach(card => {
            const isSmallCard = card.classList.contains('hp-mini-proof') || card.classList.contains('hp-hero-board');
            const maxTilt = isSmallCard ? 6 : 10;

            card.addEventListener('mousemove', e => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;

                card.style.setProperty('--mx', (x * 100) + '%');
                card.style.setProperty('--my', (y * 100) + '%');

                gsap.to(card, {
                    rotationX: (y - 0.5) * -maxTilt,
                    rotationY: (x - 0.5) * maxTilt,
                    transformPerspective: 1100,
                    z: isSmallCard ? 6 : 12,
                    duration: 0.35,
                    ease: 'power2.out',
                    overwrite: 'auto'
                });
            });

            card.addEventListener('mouseleave', () => {
                gsap.to(card, {
                    rotationX: 0,
                    rotationY: 0,
                    z: 0,
                    duration: 0.65,
                    ease: 'power3.out',
                    overwrite: 'auto'
                });
            });
        });
    }

    // ── MAGNETIC BUTTON INTERACTIONS (OPTIMIZED) ──
    if (hasGSAP && !prefersReducedMotion) {
        const magneticEls = Array.from(
            document.querySelectorAll('.btn-primary, .btn-ghost, .nav-cta, .contact-chip, .nav-logo')
        );
        const displacedEls = new Set();

        document.addEventListener('mousemove', e => {
            if (window.innerWidth <= 768 || magneticEls.length === 0) return;

            magneticEls.forEach(el => {
                const rect = el.getBoundingClientRect();
                const elX = rect.left + rect.width / 2;
                const elY = rect.top + rect.height / 2;
                const dx = e.clientX - elX;
                const dy = e.clientY - elY;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 75) {
                    displacedEls.add(el);
                    gsap.to(el, {
                        x: dx * 0.35,
                        y: dy * 0.35,
                        duration: 0.35,
                        ease: 'power2.out',
                        overwrite: 'auto'
                    });
                } else if (displacedEls.has(el)) {
                    displacedEls.delete(el);
                    gsap.to(el, {
                        x: 0,
                        y: 0,
                        duration: 0.65,
                        ease: 'elastic.out(1.1, 0.45)',
                        overwrite: 'auto'
                    });
                }
            });
        }, { passive: true });
    }

    // ── GSAP & SCROLLTRIGGER ANIMATIONS ──
    if (hasGSAP && hasScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);

        if (!prefersReducedMotion) {
            gsap.to('.glow-1', {
                x: '45vw',
                y: '50vh',
                opacity: 0.22,
                duration: 1,
                scrollTrigger: {
                    trigger: 'body',
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: 1.2
                }
            });
            gsap.to('.glow-2', {
                x: '-45vw',
                y: '-55vh',
                opacity: 0.22,
                duration: 1,
                scrollTrigger: {
                    trigger: 'body',
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: 1.2
                }
            });

            gsap.utils.toArray('.reveal-wipe').forEach(el => {
                gsap.to(el, {
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
                    duration: 1.2,
                    ease: 'power3.inOut',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none reverse'
                    }
                });
            });

            if (document.getElementById('hero-pill') && document.getElementById('hero-h1')) {
                gsap.timeline({ delay: 0.2 })
                    .to('#hero-pill', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' })
                    .fromTo('#hero-h1 .word-inner',
                        { y: '105%', opacity: 0 },
                        { y: '0%', opacity: 1, duration: 1.0, stagger: 0.14, ease: 'expo.out' },
                        '-=0.35')
                    .to('#hero-sub', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
                    .to('#hero-stats', { opacity: 1, duration: 0.55, ease: 'power2.out' }, '-=0.45')
                    .to('#hero-btns', { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' }, '-=0.45')
                    .to('#scroll-ind', { opacity: 1, duration: 0.45 }, '-=0.2');
            } else if (document.querySelector('.hp-hero')) {
                gsap.timeline({ delay: 0.1 })
                    .from('.hp-pill', { opacity: 0, y: 14, duration: 0.5, ease: 'power3.out' })
                    .from('.hp-h1', { opacity: 0, y: 24, duration: 0.7, ease: 'expo.out' }, '-=0.3')
                    .from('.hp-hero-desc', { opacity: 0, y: 16, duration: 0.55, ease: 'power3.out' }, '-=0.4')
                    .from('.hp-hero-actions > *', { opacity: 0, y: 14, stagger: 0.1, duration: 0.5, ease: 'power3.out' }, '-=0.35')
                    .from('.hp-metrics-row > div', { opacity: 0, y: 12, stagger: 0.08, duration: 0.45, ease: 'power2.out' }, '-=0.3')
                    .from('.hp-hero-board', { opacity: 0, scale: 0.96, y: 20, duration: 0.75, ease: 'expo.out' }, '-=0.6');
            }

            // Staggered Scroll Reveals for Compact Studio Grids
            const staggerGroups = [
                '.hp-clients-row > *',
                '.hp-work-grid > *',
                '.hp-apps-row > *',
                '.hp-services-growth > *',
                '.hp-services-grid > *',
                '.hp-pillars-grid > *',
                '.hp-team-grid > *'
            ];
            staggerGroups.forEach(selector => {
                const els = gsap.utils.toArray(selector);
                if (els.length > 0) {
                    gsap.from(els, {
                        opacity: 0,
                        y: 22,
                        scale: 0.98,
                        duration: 0.55,
                        stagger: 0.06,
                        ease: 'power3.out',
                        clearProps: 'transform',
                        scrollTrigger: {
                            trigger: els[0].parentElement,
                            start: 'top 90%',
                            once: true
                        }
                    });
                }
            });

            gsap.utils.toArray('.hp-ai-studio, .hp-spotlight, .hp-arcade-bar, .hp-contact-form').forEach(el => {
                gsap.from(el, {
                    opacity: 0,
                    y: 26,
                    duration: 0.7,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        once: true
                    }
                });
            });

            gsap.utils.toArray('.reveal-up').forEach(el => {
                gsap.fromTo(el, { opacity: 0, y: 40 }, {
                    opacity: 1, y: 0, duration: 0.85,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none reverse'
                    }
                });
            });

            gsap.utils.toArray('.reveal-left').forEach(el => {
                gsap.fromTo(el, { opacity: 0, x: -40 }, {
                    opacity: 1, x: 0, duration: 0.85,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none reverse'
                    }
                });
            });

            gsap.utils.toArray('.reveal-right').forEach(el => {
                gsap.fromTo(el, { opacity: 0, x: 40 }, {
                    opacity: 1, x: 0, duration: 0.85,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 88%',
                        toggleActions: 'play none none reverse'
                    }
                });
            });
        } else {
            document.querySelectorAll('.reveal-wipe').forEach(el => {
                el.style.clipPath = 'polygon(0 0, 100% 0, 100% 100%, 0 100%)';
            });
        }

        const heroEl = document.getElementById('hero');
        const heroH1 = document.getElementById('hero-h1');
        if (heroEl && heroH1 && !prefersReducedMotion) {
            heroEl.addEventListener('mousemove', e => {
                const { clientX: x, clientY: y, currentTarget: el } = e;
                const { width: W, height: H, left, top } = el.getBoundingClientRect();
                const rx = ((y - top) / H - 0.5) * -10;
                const ry = ((x - left) / W - 0.5) * 10;
                gsap.to(heroH1, {
                    rotationX: rx, rotationY: ry,
                    transformPerspective: 900,
                    duration: 0.6,
                    ease: 'power2.out'
                });
            }, { passive: true });
            heroEl.addEventListener('mouseleave', () => {
                gsap.to(heroH1, { rotationX: 0, rotationY: 0, duration: 1, ease: 'elastic.out(1,0.5)' });
            });
        }

        if (document.getElementById('hero-stats') || document.querySelector('.hp-metrics-row')) {
            const animateCounter = (el, target, suffix = '+', prefix = '') => {
                gsap.fromTo(el, { innerText: 0 }, {
                    innerText: target,
                    duration: prefersReducedMotion ? 0.01 : 1.6,
                    ease: 'power2.out',
                    snap: { innerText: 1 },
                    onUpdate() { el.innerText = prefix + Math.floor(el.innerText) + suffix; }
                });
            };

            document.querySelectorAll('.stat-number').forEach(el => {
                ScrollTrigger.create({
                    trigger: el,
                    start: 'top 90%',
                    once: true,
                    onEnter() {
                        const sfx = el.dataset.count == 100 ? '%' : '+';
                        animateCounter(el, parseInt(el.dataset.count, 10), sfx);
                    }
                });
            });

            document.querySelectorAll('.hp-metric-val[data-count]').forEach(el => {
                const target = parseInt(el.dataset.count, 10);
                const suffix = el.dataset.suffix || '';
                const prefix = el.dataset.prefix || '';
                animateCounter(el, target, suffix, prefix);
            });
        }
    }

    // ── INTERACTIVE CARDS (WORK, APPS, SERVICES) + KEYBOARD ACCESSIBILITY ──
    function bindCardNavigation(selector, ignoreSelector) {
        document.querySelectorAll(selector).forEach(card => {
            const openUrl = () => {
                const url = card.getAttribute('data-url');
                if (url) {
                    window.open(url, '_blank', 'noopener,noreferrer');
                }
            };

            card.addEventListener('click', e => {
                if (ignoreSelector && e.target.closest(ignoreSelector)) return;
                openUrl();
            });

            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openUrl();
                }
            });
        });
    }

    bindCardNavigation('.w-card, .hp-work-card', '.w-link, .w-link-btn, .hp-work-link');
    bindCardNavigation('.app-card, .hp-app-strip', 'a');

    // ── WORK SECTION CATEGORY FILTER ──
    const workFilterBtns = Array.from(document.querySelectorAll('.hp-work-filter-btn'));
    const workItems = Array.from(document.querySelectorAll('[data-work-cat]'));
    const workGridEl = document.getElementById('hpWorkGrid');
    const appsRowEl = document.getElementById('apps');
    if (workFilterBtns.length > 0 && workItems.length > 0) {
        workFilterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.getAttribute('data-work-filter') || 'all';
                workFilterBtns.forEach(b => b.classList.toggle('active', b === btn));

                const visibleEls = [];
                let webVisibleCount = 0;
                let appVisibleCount = 0;

                workItems.forEach(item => {
                    const cat = item.getAttribute('data-work-cat');
                    const show = filter === 'all' || cat === filter;
                    item.style.display = show ? '' : 'none';
                    if (show) {
                        visibleEls.push(item);
                        if (item.classList.contains('hp-work-card')) webVisibleCount++;
                        if (item.classList.contains('hp-app-strip')) appVisibleCount++;
                    }
                });

                if (workGridEl) workGridEl.style.display = webVisibleCount > 0 ? '' : 'none';
                if (appsRowEl) {
                    appsRowEl.style.display = appVisibleCount > 0 ? '' : 'none';
                    appsRowEl.style.marginTop = webVisibleCount > 0 ? '14px' : '0';
                }

                if (hasGSAP && !prefersReducedMotion && visibleEls.length > 0) {
                    gsap.fromTo(visibleEls,
                        { opacity: 0, y: 14, scale: 0.97 },
                        { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.05, ease: 'power2.out', clearProps: 'transform' }
                    );
                }
            });
        });
    }

    // Shared helper to pre-select a service and scroll smoothly to inquiry form
    function inquireAboutService(serviceVal) {
        const selectEl = document.getElementById('cf-service');
        const contactEl = document.getElementById('contact');
        const nameEl = document.getElementById('cf-name');

        if (selectEl && serviceVal) {
            const matchedOption = Array.from(selectEl.options).find(opt => opt.value === serviceVal);
            if (matchedOption) {
                selectEl.value = serviceVal;
            }
        }
        if (contactEl) {
            const navHeight = 76;
            const pos = contactEl.getBoundingClientRect().top + window.pageYOffset - navHeight;
            window.scrollTo({ top: pos, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            setTimeout(() => {
                if (nameEl) nameEl.focus({ preventScroll: true });
            }, 600);
        }
        if (serviceVal) {
            showToast(`Selected "${serviceVal}" — tell us about your project!`);
        }
    }

    // Service cards: click to pre-fill contact form and scroll smoothly
    document.querySelectorAll('.s-card[data-service], .hp-service-card[data-service]').forEach(card => {
        const handleSelect = (e) => {
            if (e) e.stopPropagation();
            inquireAboutService(card.getAttribute('data-service'));
        };

        card.addEventListener('click', handleSelect);
        card.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelect(e);
            }
        });
    });

    // ── STICKY SPLIT-SCREEN SERVICES SCROLL STORY ──
    function initServicesScrollStory() {
        const storyRoot = document.getElementById('servicesScrollStory');
        if (!storyRoot) return;

        const stepCards = Array.from(storyRoot.querySelectorAll('.hp-story-card[data-story-step]'));
        const stagePanels = Array.from(storyRoot.querySelectorAll('[data-stage-panel]'));
        const stageDots = Array.from(storyRoot.querySelectorAll('[data-stage-dot]'));
        const stagePathEl = document.getElementById('storyStagePath');
        const stageFrameEl = storyRoot.querySelector('.hp-stage-frame');
        const stageCtaBtn = document.getElementById('storyStageCta');
        const prevBtn = document.getElementById('storyPrevBtn');
        const nextBtn = document.getElementById('storyNextBtn');

        const meta = [
            { path: 'zhoop.in / 01 · website-development', cta: 'Start Website Development', service: 'Website Development' },
            { path: 'zhoop.in / 02 · mobile-app-builds', cta: 'Start App Development', service: 'App Development' },
            { path: 'zhoop.in / 03 · ai-calling-agents', cta: 'Build My AI Calling Agent', service: 'Customized AI Calling Agent' },
            { path: 'zhoop.in / 04 · custom-crm-ai-voice', cta: 'Build Custom CRM + AI', service: 'Custom CRM with AI Calling Agent' }
        ];

        let activeStep = 0;

        function setActiveStep(idx, scrollIntoView = false) {
            const clamped = Math.max(0, Math.min(stepCards.length - 1, idx));
            activeStep = clamped;

            stepCards.forEach((c, i) => c.classList.toggle('is-active', i === clamped));
            stagePanels.forEach((p, i) => p.classList.toggle('is-active', i === clamped));
            stageDots.forEach((d, i) => d.classList.toggle('is-active', i === clamped));
            if (stageFrameEl) stageFrameEl.setAttribute('data-active-step', String(clamped));

            const info = meta[clamped] || meta[0];
            if (stagePathEl) stagePathEl.textContent = info.path;
            if (stageCtaBtn) {
                const span = stageCtaBtn.querySelector('span');
                if (span) span.textContent = info.cta;
                stageCtaBtn.setAttribute('data-service', info.service);
            }

            if (scrollIntoView && stepCards[clamped]) {
                const targetTop = stepCards[clamped].getBoundingClientRect().top + window.pageYOffset - 115;
                window.scrollTo({ top: targetTop, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            }
        }

        // Scroll-driven synchronization on desktop
        let scrollRaf = null;
        function syncStoryOnScroll() {
            scrollRaf = null;
            if (window.innerWidth <= 900) return;

            const focusY = window.innerHeight * 0.42;
            let bestIdx = activeStep;
            let bestDist = Infinity;

            stepCards.forEach((card, i) => {
                const rect = card.getBoundingClientRect();
                const center = rect.top + rect.height / 2;
                const dist = Math.abs(center - focusY);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestIdx = i;
                }
            });

            if (bestIdx !== activeStep) {
                setActiveStep(bestIdx, false);
            }
        }

        window.addEventListener('scroll', () => {
            if (!scrollRaf) {
                scrollRaf = requestAnimationFrame(syncStoryOnScroll);
            }
        }, { passive: true });

        stepCards.forEach((card, i) => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('[data-service]')) return;
                setActiveStep(i, false);
            });
        });

        stageDots.forEach((dot, i) => {
            dot.addEventListener('click', () => setActiveStep(i, true));
        });

        prevBtn?.addEventListener('click', () => setActiveStep(activeStep - 1, true));
        nextBtn?.addEventListener('click', () => setActiveStep(activeStep + 1, true));
        stageCtaBtn?.addEventListener('click', () => {
            const svc = stageCtaBtn.getAttribute('data-service') || meta[activeStep].service;
            inquireAboutService(svc);
        });

        setActiveStep(0, false);
    }

    initServicesScrollStory();

    // ── INTERACTIVE CAPABILITY SPOTLIGHT TABS + AUTO-CYCLE PROGRESS ──
    const tabBtns = Array.from(document.querySelectorAll('.hp-tab-btn'));
    const tabPanels = Array.from(document.querySelectorAll('.hp-tab-panel'));
    const spotlightEl = document.querySelector('.hp-spotlight');
    const tabProgress = document.querySelector('.hp-tab-progress');
    if (tabBtns.length > 0 && tabPanels.length > 0) {
        let currentIdx = 0;
        let cycleTimer = null;
        let isPaused = false;

        const restartProgress = () => {
            if (!tabProgress || prefersReducedMotion) return;
            tabProgress.style.transition = 'none';
            tabProgress.style.width = '0%';
            void tabProgress.offsetWidth;
            tabProgress.style.transition = 'width 5.5s linear';
            tabProgress.style.width = '100%';
        };

        const activateTab = (btn) => {
            currentIdx = tabBtns.indexOf(btn);
            const targetId = btn.getAttribute('data-tab');
            tabBtns.forEach(b => {
                const isTarget = b === btn;
                b.classList.toggle('active', isTarget);
                b.setAttribute('aria-selected', String(isTarget));
            });
            tabPanels.forEach(p => {
                p.classList.toggle('active', p.id === targetId);
            });
            restartProgress();
        };

        const startCycle = () => {
            if (prefersReducedMotion) return;
            clearInterval(cycleTimer);
            restartProgress();
            cycleTimer = setInterval(() => {
                if (!isPaused && !document.hidden) {
                    const next = (currentIdx + 1) % tabBtns.length;
                    activateTab(tabBtns[next]);
                }
            }, 5500);
        };

        if (spotlightEl) {
            spotlightEl.addEventListener('mouseenter', () => {
                isPaused = true;
                if (tabProgress) tabProgress.style.width = '0%';
            });
            spotlightEl.addEventListener('mouseleave', () => {
                isPaused = false;
                restartProgress();
            });
        }

        tabBtns.forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                activateTab(btn);
                startCycle();
            });
            btn.addEventListener('keydown', e => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const nextIdx = e.key === 'ArrowRight'
                        ? (idx + 1) % tabBtns.length
                        : (idx - 1 + tabBtns.length) % tabBtns.length;
                    tabBtns[nextIdx].focus();
                    activateTab(tabBtns[nextIdx]);
                    startCycle();
                }
            });
        });

        startCycle();
    }

    // ── MOBILE NAV DRAWER ──
    const toggle = document.getElementById('mobileToggle');
    const drawer = document.getElementById('mobileDrawer');
    const overlay = document.getElementById('mobileOverlay');

    if (toggle && drawer && overlay) {
        const openDrawer = () => {
            drawer.classList.add('open');
            overlay.classList.add('open');
            toggle.classList.add('open');
            toggle.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
        };
        const closeDrawer = () => {
            drawer.classList.remove('open');
            overlay.classList.remove('open');
            toggle.classList.remove('open');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
        };

        toggle.addEventListener('click', () => {
            drawer.classList.contains('open') ? closeDrawer() : openDrawer();
        });
        toggle.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                drawer.classList.contains('open') ? closeDrawer() : openDrawer();
            }
        });
        overlay.addEventListener('click', closeDrawer);
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && drawer.classList.contains('open')) {
                closeDrawer();
            }
        });
        drawer.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', closeDrawer);
        });
    }

    // ── GROWTH JOURNEY TIMELINE ──
    function initGrowthJourney() {
        if (!hasScrollTrigger) return;
        const progressLine = document.getElementById('journey-progress-line');
        const progressDot = document.getElementById('journey-progress-dot');
        if (!progressLine || !progressDot) return;

        const milestones = [
            { id: 'ms-1', cardId: 'fc-1', pbId: 'pb-1', color: '#00f5ff' },
            { id: 'ms-2', cardId: 'fc-2', pbId: 'pb-2', color: '#a855f7' },
            { id: 'ms-3', cardId: 'fc-3', pbId: 'pb-3', color: '#22c55e' },
            { id: 'ms-4', cardId: 'fc-4', pbId: 'pb-4', color: '#ec4899' },
            { id: 'ms-5', cardId: 'fc-5', pbId: 'pb-5', color: '#fbbf24' }
        ];

        let maxProgress = 0;
        ScrollTrigger.create({
            trigger: '#process',
            start: 'top 75%',
            end: 'bottom 25%',
            onUpdate(self) {
                const progress = self.progress;
                if (progress > maxProgress) {
                    maxProgress = progress;
                    progressLine.style.height = `${maxProgress * 100}%`;
                    progressDot.style.top = `${maxProgress * 100}%`;
                    progressDot.style.opacity = maxProgress > 0.01 && maxProgress < 0.99 ? '1' : '0';

                    let activeColor = '#00f5ff';
                    const thresholds = [0.05, 0.28, 0.52, 0.75, 0.95];
                    thresholds.forEach((th, idx) => {
                        if (maxProgress >= th) activeColor = milestones[idx].color;
                    });
                    progressDot.style.backgroundColor = activeColor;
                    progressDot.style.boxShadow = `0 0 20px ${activeColor}`;
                }
            }
        });

        milestones.forEach(m => {
            const item = document.getElementById(m.id);
            if (!item) return;

            const iconWrap = item.querySelector('.ms-icon-wrap');
            const icon = item.querySelector('i');
            const card = document.getElementById(m.cardId);
            const pb = document.getElementById(m.pbId);

            ScrollTrigger.create({
                trigger: item,
                start: 'top 85%',
                once: true,
                onEnter() {
                    if (iconWrap) {
                        iconWrap.style.borderColor = m.color;
                        iconWrap.style.boxShadow = `0 0 30px ${m.color}80`;
                        iconWrap.style.background = m.color;
                    }
                    if (icon) icon.style.color = '#030507';
                    if (card) card.classList.add('ms-card-visible');
                    if (pb) pb.classList.add('pb-active');
                }
            });
        });

        if (hasGSAP && !prefersReducedMotion) {
            ScrollTrigger.create({
                trigger: '#ms-5',
                start: 'top 80%',
                once: true,
                onEnter() {
                    const finalIcon = document.getElementById('ms-final-icon');
                    if (finalIcon) {
                        gsap.fromTo(finalIcon,
                            { rotation: -15, scale: 0.8 },
                            { rotation: 0, scale: 1, duration: 1.2, ease: 'elastic.out(1.2, 0.5)' }
                        );
                    }
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGrowthJourney);
    } else {
        initGrowthJourney();
    }

    window.addEventListener('load', () => {
        if (hasScrollTrigger) {
            ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
        }
    });

    // ── INTERACTIVE AI CALLING AGENT + CUSTOM CRM SIMULATOR ──
    function initAICallSimulator() {
        const root = document.getElementById('aiStudioRoot');
        const feed = document.getElementById('aiTranscriptFeed');
        if (!root || !feed) return;

        const callerTitle = document.getElementById('aiCallerTitle');
        const callerSub = document.getElementById('aiCallerSub');
        const callTimerEl = document.getElementById('aiCallTimer');
        const waveStatus = document.getElementById('aiWaveStatus');
        const leadNameEl = document.getElementById('crmLeadName');
        const statusBadge = document.getElementById('crmStatusBadge');
        const scoreValEl = document.getElementById('crmScoreVal');
        const scoreBarEl = document.getElementById('crmScoreBar');
        const intentValEl = document.getElementById('crmIntentVal');
        const slotValEl = document.getElementById('crmSlotVal');
        const langValEl = document.getElementById('crmLanguageVal');
        const followupValEl = document.getElementById('crmFollowupVal');
        const summaryEl = document.getElementById('crmSummaryText');

        const btnVoice = document.getElementById('aiVoiceToggle');
        const btnPause = document.getElementById('aiPauseToggle');
        const btnReplay = document.getElementById('aiReplayBtn');
        const btnCta = document.getElementById('aiDemoCta');
        const scenarioBtns = Array.from(document.querySelectorAll('.hp-ai-scenario-btn'));

        const scenarios = {
            realEstate: {
                callerTitle: 'Zhoop AI Agent · Priya',
                callerSub: 'Real Estate Outbound · Hinglish + English',
                leadName: 'Lead #ZH-408 · Rohan Sharma',
                language: 'Hinglish (Auto-Detect)',
                steps: [
                    {
                        role: 'ai',
                        sender: 'AI Agent · Priya',
                        text: 'Namaste Rohan ji! Main Zhoop Realty se bol rahi hoon — aapne 2BHK Thane project ke liye inquire kiya tha. Kya aap Sunday site visit book karna chahenge?',
                        status: 'Dialing...',
                        statusClass: '',
                        score: 28,
                        intent: 'Checking interest',
                        slot: 'Pending',
                        followup: 'Listening...',
                        summary: '<strong>AI Summary:</strong> Call connected with Rohan Sharma. Pitching Thane 2BHK site visit.'
                    },
                    {
                        role: 'user',
                        sender: 'Caller · Rohan',
                        text: 'Haan, Sunday morning 11 AM chalega. Budget around 1.15 Cr hai.',
                        status: 'Qualifying',
                        statusClass: 'is-qualified',
                        score: 74,
                        intent: 'High · 2BHK Buyer',
                        slot: '₹1.15 Cr · Sun 11 AM',
                        followup: 'Extracting budget & slot',
                        summary: '<strong>AI Summary:</strong> Confirmed ₹1.15 Cr budget & Sunday 11 AM availability.'
                    },
                    {
                        role: 'ai',
                        sender: 'AI Agent · Priya',
                        text: 'Perfect Rohan ji! Maine aapka Sunday 11 AM VIP visit confirm kar diya hai aur WhatsApp par location pin bhej di hai.',
                        status: 'Booked & Synced',
                        statusClass: 'is-booked',
                        score: 94,
                        intent: 'Hot Lead · Site Visit',
                        slot: 'Sun, 11:00 AM (₹1.15 Cr)',
                        followup: 'WhatsApp Pin + Sales Alert',
                        summary: '<strong>AI Summary:</strong> Site visit confirmed for Sunday 11 AM. Auto-logged in CRM & assigned to Senior Closer.'
                    }
                ]
            },
            clinic: {
                callerTitle: 'Zhoop AI Agent · Aarav',
                callerSub: 'Clinic Inbound Reception · 24/7 Voice',
                leadName: 'Patient #CL-192 · Neha Verma',
                language: 'English + Hindi',
                steps: [
                    {
                        role: 'user',
                        sender: 'Patient · Neha',
                        text: 'Hi, I need to book a dental consultation tomorrow evening around 6 PM.',
                        status: 'Inbound Live',
                        statusClass: '',
                        score: 36,
                        intent: 'Dental Consultation',
                        slot: 'Checking 6 PM...',
                        followup: 'Checking doctor calendar',
                        summary: '<strong>AI Summary:</strong> Inbound patient requesting dental consultation tomorrow evening.'
                    },
                    {
                        role: 'ai',
                        sender: 'AI Agent · Aarav',
                        text: 'Sure Neha! Dr. Mehta has an open slot at 6:15 PM tomorrow. Should I lock that in and send your confirmation?',
                        status: 'Qualifying',
                        statusClass: 'is-qualified',
                        score: 78,
                        intent: 'Appointment · Dr. Mehta',
                        slot: 'Tomorrow · 6:15 PM',
                        followup: 'Awaiting patient confirm',
                        summary: '<strong>AI Summary:</strong> Offered Dr. Mehta 6:15 PM slot from live CRM calendar.'
                    },
                    {
                        role: 'user',
                        sender: 'Patient · Neha',
                        text: 'Yes, please book 6:15 PM. Thank you!',
                        status: 'Booked & Synced',
                        statusClass: 'is-booked',
                        score: 96,
                        intent: 'Confirmed Patient',
                        slot: 'Tomorrow · 6:15 PM',
                        followup: 'Calendar + SMS Reminder',
                        summary: '<strong>AI Summary:</strong> 6:15 PM slot locked in Clinic CRM. Automated WhatsApp & SMS reminder scheduled.'
                    }
                ]
            },
            ecommerce: {
                callerTitle: 'Zhoop AI Agent · Kavya',
                callerSub: 'COD Order Verification · D2C Store',
                leadName: 'Order #LS-8841 · Aman Patel',
                language: 'Hindi + English',
                steps: [
                    {
                        role: 'ai',
                        sender: 'AI Agent · Kavya',
                        text: 'Hi Aman! Lunar Steps se order #8841 (₹2,499 COD) confirm karne ke liye call kiya hai. Kya aap delivery address verify karenge?',
                        status: 'Verifying COD',
                        statusClass: '',
                        score: 40,
                        intent: 'COD Verification',
                        slot: '₹2,499 · Order #8841',
                        followup: 'Address check in progress',
                        summary: '<strong>AI Summary:</strong> Outbound COD verification call initiated for Order #LS-8841.'
                    },
                    {
                        role: 'user',
                        sender: 'Customer · Aman',
                        text: 'Haan address Andheri West sahi hai, bas evening 5 PM ke baad deliver karna.',
                        status: 'Verified',
                        statusClass: 'is-qualified',
                        score: 84,
                        intent: 'Verified COD Order',
                        slot: 'Andheri W · After 5 PM',
                        followup: 'Updating courier note',
                        summary: '<strong>AI Summary:</strong> Address verified. Customer requested post-5 PM delivery window.'
                    },
                    {
                        role: 'ai',
                        sender: 'AI Agent · Kavya',
                        text: 'Done Aman! Post-5 PM delivery note update ho gaya hai. Aapko tracking link WhatsApp par mil jayega.',
                        status: 'Dispatch Ready',
                        statusClass: 'is-booked',
                        score: 98,
                        intent: 'RTO Risk Prevented',
                        slot: 'Verified · Post 5 PM',
                        followup: 'Courier Tag + WA Tracking',
                        summary: '<strong>AI Summary:</strong> Order marked Dispatch Ready in Custom CRM with delivery slot tag.'
                    }
                ]
            }
        };

        let currentKey = 'realEstate';
        let stepIdx = 0;
        let seconds = 0;
        let isPaused = false;
        let voiceEnabled = false;
        let stepTimer = null;
        let clockTimer = null;
        let hasStarted = false;

        const supportsSpeech = 'speechSynthesis' in window;
        if (!supportsSpeech && btnVoice) {
            btnVoice.style.display = 'none';
        }

        function stopSpeech() {
            if (supportsSpeech) {
                window.speechSynthesis.cancel();
            }
        }

        function speakLine(text, role) {
            if (!voiceEnabled || !supportsSpeech || isPaused) return;
            stopSpeech();
            const utter = new SpeechSynthesisUtterance(text);
            utter.rate = 1.04;
            utter.pitch = role === 'ai' ? 1.08 : 0.92;
            utter.lang = 'en-IN';
            window.speechSynthesis.speak(utter);
        }

        function flashField(el) {
            if (!el) return;
            const box = el.closest('.hp-crm-field');
            if (!box) return;
            box.classList.remove('flash');
            void box.offsetWidth;
            box.classList.add('flash');
        }

        function updateTimerDisplay() {
            if (!callTimerEl) return;
            const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
            const secs = String(seconds % 60).padStart(2, '0');
            callTimerEl.textContent = `${mins}:${secs}`;
        }

        function applyStep(step) {
            const bubble = document.createElement('div');
            bubble.className = `hp-msg-bubble ${step.role}`;
            const sender = document.createElement('span');
            sender.className = 'hp-msg-sender';
            sender.style.color = step.role === 'ai' ? 'var(--cyan)' : '#c084fc';
            sender.textContent = step.sender;
            const body = document.createElement('div');
            body.textContent = step.text;
            bubble.appendChild(sender);
            bubble.appendChild(body);
            feed.appendChild(bubble);
            feed.scrollTop = feed.scrollHeight;

            if (waveStatus) {
                waveStatus.textContent = step.role === 'ai' ? '● AI Speaking' : '● Caller Speaking';
                waveStatus.style.color = step.role === 'ai' ? 'var(--cyan)' : '#c084fc';
            }

            if (statusBadge) {
                statusBadge.className = 'hp-crm-status' + (step.statusClass ? ` ${step.statusClass}` : '');
                statusBadge.textContent = step.status;
            }
            if (scoreValEl) scoreValEl.textContent = `${step.score} / 100`;
            if (scoreBarEl) scoreBarEl.style.width = `${step.score}%`;
            if (intentValEl) { intentValEl.textContent = step.intent; flashField(intentValEl); }
            if (slotValEl) { slotValEl.textContent = step.slot; flashField(slotValEl); }
            if (followupValEl) { followupValEl.textContent = step.followup; flashField(followupValEl); }
            if (summaryEl) summaryEl.innerHTML = step.summary;

            speakLine(step.text, step.role);
        }

        function scheduleNextStep() {
            clearTimeout(stepTimer);
            if (isPaused) return;

            const scen = scenarios[currentKey];
            if (stepIdx < scen.steps.length) {
                const delay = stepIdx === 0 ? 350 : 2800;
                stepTimer = setTimeout(() => {
                    if (isPaused) return;
                    applyStep(scen.steps[stepIdx]);
                    stepIdx++;
                    scheduleNextStep();
                }, delay);
            } else {
                if (waveStatus) {
                    waveStatus.textContent = '✓ Synced to CRM';
                    waveStatus.style.color = '#22c55e';
                }
                stepTimer = setTimeout(() => {
                    if (!isPaused) startScenario(currentKey);
                }, 4800);
            }
        }

        function startScenario(key) {
            currentKey = scenarios[key] ? key : 'realEstate';
            const scen = scenarios[currentKey];
            clearTimeout(stepTimer);
            stopSpeech();

            stepIdx = 0;
            seconds = 0;
            updateTimerDisplay();
            feed.innerHTML = '';

            if (callerTitle) callerTitle.textContent = scen.callerTitle;
            if (callerSub) callerSub.textContent = scen.callerSub;
            if (leadNameEl) leadNameEl.textContent = scen.leadName;
            if (langValEl) langValEl.textContent = scen.language;
            if (statusBadge) {
                statusBadge.className = 'hp-crm-status';
                statusBadge.textContent = 'Connecting...';
            }
            if (scoreValEl) scoreValEl.textContent = '10 / 100';
            if (scoreBarEl) scoreBarEl.style.width = '10%';
            if (intentValEl) intentValEl.textContent = 'Listening...';
            if (slotValEl) slotValEl.textContent = 'Pending';
            if (followupValEl) followupValEl.textContent = 'Awaiting outcome';
            if (summaryEl) summaryEl.innerHTML = '<strong>AI Summary:</strong> Connecting call and capturing live caller intent...';

            scenarioBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-ai-scenario') === currentKey));

            clearInterval(clockTimer);
            clockTimer = setInterval(() => {
                if (!isPaused && !document.hidden) {
                    seconds++;
                    updateTimerDisplay();
                }
            }, 1000);

            if (!isPaused) {
                scheduleNextStep();
            }
        }

        scenarioBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                isPaused = false;
                root.classList.remove('is-paused');
                if (btnPause) btnPause.innerHTML = '<i class="fas fa-pause"></i> <span>Pause</span>';
                startScenario(btn.getAttribute('data-ai-scenario'));
            });
        });

        if (btnPause) {
            btnPause.addEventListener('click', () => {
                isPaused = !isPaused;
                root.classList.toggle('is-paused', isPaused);
                btnPause.classList.toggle('active', isPaused);
                btnPause.innerHTML = isPaused
                    ? '<i class="fas fa-play"></i> <span>Resume</span>'
                    : '<i class="fas fa-pause"></i> <span>Pause</span>';
                if (isPaused) {
                    clearTimeout(stepTimer);
                    stopSpeech();
                } else {
                    scheduleNextStep();
                }
            });
        }

        if (btnReplay) {
            btnReplay.addEventListener('click', () => {
                isPaused = false;
                root.classList.remove('is-paused');
                if (btnPause) {
                    btnPause.classList.remove('active');
                    btnPause.innerHTML = '<i class="fas fa-pause"></i> <span>Pause</span>';
                }
                startScenario(currentKey);
            });
        }

        if (btnVoice && supportsSpeech) {
            btnVoice.addEventListener('click', () => {
                voiceEnabled = !voiceEnabled;
                btnVoice.classList.toggle('active', voiceEnabled);
                btnVoice.innerHTML = voiceEnabled
                    ? '<i class="fas fa-volume-up"></i> <span>Voice On</span>'
                    : '<i class="fas fa-volume-mute"></i> <span>Voice Off</span>';
                if (!voiceEnabled) {
                    stopSpeech();
                } else {
                    showToast('Voice playback enabled — replaying call audio!', 'fas fa-volume-up');
                    startScenario(currentKey);
                }
            });
        }

        if (btnCta) {
            btnCta.addEventListener('click', () => {
                const selectEl = document.getElementById('cf-service');
                const contactEl = document.getElementById('contact');
                const nameEl = document.getElementById('cf-name');
                if (selectEl) {
                    const opt = Array.from(selectEl.options).find(o => o.value === 'Custom CRM with AI Calling Agent');
                    if (opt) selectEl.value = opt.value;
                }
                if (contactEl) {
                    const pos = contactEl.getBoundingClientRect().top + window.pageYOffset - 76;
                    window.scrollTo({ top: pos, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                    setTimeout(() => { if (nameEl) nameEl.focus({ preventScroll: true }); }, 600);
                }
                showToast('Selected "Custom CRM with AI Calling Agent"!', 'fas fa-bolt');
            });
        }

        if ('IntersectionObserver' in window) {
            const simObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !hasStarted) {
                        hasStarted = true;
                        startScenario(currentKey);
                    }
                });
            }, { threshold: 0.2 });
            simObserver.observe(root);
        } else {
            startScenario(currentKey);
        }
    }

    initAICallSimulator();

    // ── CONTACT FORM HANDLER (WHATSAPP & EMAIL) ──
    const contactForm = document.getElementById('zhoop-contact-form');
    if (contactForm) {
        const readFormValues = () => {
            const nameEl = document.getElementById('cf-name');
            const contactEl = document.getElementById('cf-contact');
            const serviceEl = document.getElementById('cf-service');
            const messageEl = document.getElementById('cf-message');

            const name = nameEl ? nameEl.value.trim() : '';
            const contactInfo = contactEl ? contactEl.value.trim() : '';
            const service = serviceEl ? serviceEl.value : 'General Inquiry';
            const message = messageEl ? messageEl.value.trim() : '';

            if (!name || !contactInfo) {
                if (!name && nameEl) nameEl.focus();
                else if (contactEl) contactEl.focus();
                showToast('Please enter your name and contact details.', 'fas fa-exclamation-circle');
                return null;
            }
            return { name, contactInfo, service, message };
        };

        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const vals = readFormValues();
            if (!vals) return;

            const text = `Hi Zhoop Team! 👋\n\n*Name:* ${vals.name}\n*Contact:* ${vals.contactInfo}\n*Service Needed:* ${vals.service}\n*Project Details:* ${vals.message || 'N/A'}`;
            const waUrl = `https://wa.me/918169151456?text=${encodeURIComponent(text)}`;
            window.open(waUrl, '_blank', 'noopener,noreferrer');
            showToast('Opening WhatsApp with your project brief!', 'fab fa-whatsapp');
        });

        const btnEmail = document.getElementById('btn-submit-email');
        if (btnEmail) {
            btnEmail.addEventListener('click', function () {
                const vals = readFormValues();
                if (!vals) return;

                const subject = `New Inquiry from ${vals.name} - Zhoop`;
                const body = `Hi Zhoop Team,\n\nName: ${vals.name}\nContact: ${vals.contactInfo}\nService Required: ${vals.service}\nMessage:\n${vals.message || 'N/A'}`;
                const mailtoUrl = `mailto:tushargautam@zhoop.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                window.location.href = mailtoUrl;
                showToast('Launching email app — or email tushargautam@zhoop.in directly.', 'fas fa-envelope');
            });
        }
    }

    // ── SMOOTH SCROLL HANDLER FOR ANCHOR LINKS ──
    document.querySelectorAll('a[href^="#"], .mob-link[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (!targetId || targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const navHeight = 90;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - navHeight;
                window.scrollTo({
                    top: targetPosition,
                    behavior: prefersReducedMotion ? 'auto' : 'smooth'
                });
            }
        });
    });

    // ── ACTIVE SECTION HIGHLIGHT IN NAV ──
    const navAnchors = Array.from(document.querySelectorAll('#main-nav .nav-links a[href^="#"]'));
    if (navAnchors.length > 0 && 'IntersectionObserver' in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const id = '#' + entry.target.id;
                    navAnchors.forEach(a => {
                        a.classList.toggle('active-nav', a.getAttribute('href') === id);
                    });
                }
            });
        }, { rootMargin: '-40% 0px -50% 0px' });

        navAnchors.forEach(a => {
            const sec = document.querySelector(a.getAttribute('href'));
            if (sec) sectionObserver.observe(sec);
        });
    }
})();
