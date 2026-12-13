(() => {
    'use strict';
    const level = Number(document.documentElement.dataset.extraLevel || 1);
    const root = document.documentElement;
    const $ = (s, ctx = document) => ctx.querySelector(s);
    const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    const reduced = matchMedia('(prefers-reduced-motion:reduce)');
    const active = () => root.classList.contains('motion-on') && !reduced.matches;
    const canPoint = e => active() && fine.matches && e.pointerType === 'mouse';
    const running = new Set(), cleanup = new Set();
    const easing = 'cubic-bezier(.16,1,.3,1)';
    let observer;
    function animate(el, frames, options) {
        if (!active() || !el.animate)
            return;
        const a = el.animate(frames, { duration: 600, easing, fill: 'none', ...options });
        running.add(a);
        a.onfinish = a.oncancel = () => running.delete(a);
        return a;
    }
    function watch(el, fn) {
        if (observer) {
            el.extraReveal = fn;
            observer.observe(el);
        }
        else if (active())
            fn();
    }
    if ('IntersectionObserver' in window)
        observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting && active()) {
                    observer.unobserve(entry.target);
                    entry.target.extraReveal?.();
                }
            }
        }, { threshold: .12 });
    const revealItems = [];
    function once(el, fn) {
        revealItems.push([el, fn]);
        watch(el, () => {
            if (el.extraPlayed)
                return;
            el.extraPlayed = true;
            fn();
        });
    }
    const magnets = $$('.button,.theme');
    for (const el of magnets) {
        el.classList.add('extra-magnetic');
        const reset = () => {
            el.style.removeProperty('--mag-x');
            el.style.removeProperty('--mag-y');
        };
        cleanup.add(reset);
        el.addEventListener('pointermove', e => {
            if (!canPoint(e))
                return;
            const r = el.getBoundingClientRect();
            el.style.setProperty('--mag-x', `${Math.max(-10, Math.min(10, (e.clientX - r.left - r.width / 2) * .17))}px`);
            el.style.setProperty('--mag-y', `${Math.max(-7, Math.min(7, (e.clientY - r.top - r.height / 2) * .20))}px`);
        });
        el.addEventListener('pointerleave', reset);
        el.addEventListener('blur', reset);
    }
    $$('.image-zoom').forEach(el => once(el, () => animate(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 950, delay: 180, fill: 'backwards' })));
    $$('.tile,.interest-card,.content-card,.feature-copy,.contact-card,.contact-form,.sport-feature').forEach(el => once(el, () => {
        [...el.children].filter(x => !x.matches('input,textarea,label,.form-note,#form-status')).forEach((child, i) => animate(child, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 530, delay: 110 + Math.min(i, 5) * 80, fill: 'backwards' }));
    }));
    $$('nav a > span:nth-child(2),.footer a,.side-contact').forEach(el => el.classList.add('extra-underline'));
    $$('.contact-link').forEach(el => el.classList.add('extra-underline-block'));
    let ring, ringX = -100, ringY = -100, targetX = -100, targetY = -100, cursorFrame = 0;
    const interactive = 'a,button,input,textarea,select,[tabindex]';
    function hideCursor() {
        if (ring)
            ring.classList.remove('extra-visible', 'extra-hot');
        if (cursorFrame)
            cancelAnimationFrame(cursorFrame);
        cursorFrame = 0;
    }
    if (level >= 2) {
        const scrambleTargets = $$('.nav-label,.hero h1 > span');
        for (const el of scrambleTargets) {
            const text = el.textContent.normalize('NFC');
            if (!text.trim())
                continue;
            const letters = typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter('vi', { granularity: 'grapheme' }).segment(text), x => x.segment) : Array.from(text);
            const wrap = document.createElement('span');
            wrap.className = 'extra-scramble';
            const original = document.createElement('span');
            original.className = 'extra-scramble-original';
            original.textContent = text;
            const visual = document.createElement('span');
            visual.className = 'extra-scramble-visual';
            visual.setAttribute('aria-hidden', 'true');
            wrap.append(original, visual);
            el.replaceChildren(wrap);
            let raf = 0;
            const stop = () => {
                cancelAnimationFrame(raf);
                raf = 0;
                wrap.classList.remove('extra-scrambling');
                visual.textContent = '';
            };
            cleanup.add(stop);
            const play = () => {
                if (!active())
                    return;
                stop();
                const start = performance.now(), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*+';
                wrap.classList.add('extra-scrambling');
                let last = 0;
                function frame(now) {
                    if (!active()) {
                        stop();
                        return;
                    }
                    const t = (now - start) / 650;
                    if (t >= 1) {
                        stop();
                        return;
                    }
                    if (now - last > 42) {
                        last = now;
                        visual.textContent = Array.from(letters, (ch, i) => /\s|[./]/.test(ch) || i < Math.floor(t * letters.length) ? ch : chars[Math.floor(Math.random() * chars.length)]).join('');
                    }
                    raf = requestAnimationFrame(frame);
                }
                raf = requestAnimationFrame(frame);
            };
            once(el, play);
            el.addEventListener('pointerenter', e => {
                if (canPoint(e))
                    play();
            });
        }
        ring = document.createElement('div');
        ring.className = 'extra-cursor';
        ring.setAttribute('aria-hidden', 'true');
        document.body.append(ring);
        cleanup.add(hideCursor);
        function track() {
            cursorFrame = 0;
            if (!active() || !fine.matches || !ring.classList.contains('extra-visible'))
                return;
            ringX += (targetX - ringX) * .28;
            ringY += (targetY - ringY) * .28;
            ring.style.transform = `translate(${ringX}px,${ringY}px) translate(-50%,-50%)`;
            if (Math.abs(targetX - ringX) + Math.abs(targetY - ringY) > .4)
                cursorFrame = requestAnimationFrame(track);
        }
        document.addEventListener('pointermove', e => {
            if (!canPoint(e) || $('dialog[open]')) {
                hideCursor();
                return;
            }
            targetX = e.clientX;
            targetY = e.clientY;
            if (!ring.classList.contains('extra-visible')) {
                ringX = targetX;
                ringY = targetY;
                ring.style.transform = `translate(${ringX}px,${ringY}px) translate(-50%,-50%)`;
            }
            ring.classList.add('extra-visible');
            ring.classList.toggle('extra-hot', !!e.target.closest?.(interactive));
            if (!cursorFrame)
                cursorFrame = requestAnimationFrame(track);
        }, { passive: true });
        document.documentElement.addEventListener('pointerleave', hideCursor);
        window.addEventListener('blur', hideCursor);
        fine.addEventListener('change', hideCursor);
        const art = $('.hero-art');
        if (art) {
            const shape = document.createElement('span');
            shape.className = 'extra-morph';
            art.prepend(shape);
        }
        $$('.button,.theme,.menu-toggle').forEach(el => el.addEventListener('pointerup', () => animate(el, [{ scale: '.96' }, { scale: '1.045', offset: .45 }, { scale: '1' }], { duration: 420, easing: 'ease-out' })));
    }
    if (level >= 3) {
        const caption = $('.art-bottom > span:first-child');
        if (caption) {
            const text = caption.textContent;
            caption.classList.add('extra-marquee');
            const original = document.createElement('span');
            original.className = 'extra-marquee-original';
            original.textContent = text;
            const track = document.createElement('span');
            track.className = 'extra-marquee-track';
            track.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 4; i++) {
                const s = document.createElement('span');
                s.textContent = text + ' ✦';
                track.append(s);
            }
            caption.setAttribute('aria-label', text);
            caption.replaceChildren(original, track);
        }
        const effects = new Set();
        cleanup.add(() => {
            for (const el of effects)
                el.remove();
            effects.clear();
        });
        function effect(cls, x, y, frames, duration) {
            if (!active() || effects.size >= 16)
                return;
            const el = document.createElement('span');
            el.className = cls;
            el.setAttribute('aria-hidden', 'true');
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            document.body.append(el);
            effects.add(el);
            const a = animate(el, frames, { duration });
            const remove = () => {
                effects.delete(el);
                running.delete(a);
                el.remove();
            };
            if (a) {
                a.onfinish = a.oncancel = remove;
            }
            else
                remove();
        }
        let last = 0, px = -100, py = -100;
        document.addEventListener('pointermove', e => {
            if (!canPoint(e) || $('dialog[open]'))
                return;
            const now = performance.now();
            if (now - last < 65 || Math.hypot(e.clientX - px, e.clientY - py) < 10)
                return;
            last = now;
            px = e.clientX;
            py = e.clientY;
            effect('extra-particle', px, py, [{ opacity: .48, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,12px) scale(.2)' }], 480);
        }, { passive: true });
        document.addEventListener('pointerdown', e => {
            if (!active() || $('dialog[open]') || !e.target.closest?.('button,a'))
                return;
            effect('extra-ripple', e.clientX, e.clientY, [{ opacity: .8, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(4.8)' }], 420);
        }, { passive: true });
        const number = $('.top-index');
        if (number) {
            const text = number.textContent, match = text.match(/^(\d+)\s*—\s*(\d+)$/);
            if (match) {
                const end = Number(match[1]), total = match[2];
                number.setAttribute('aria-label', text);
                let raf = 0;
                const reset = () => {
                    cancelAnimationFrame(raf);
                    raf = 0;
                    number.textContent = text;
                };
                cleanup.add(reset);
                once(number, () => {
                    const start = performance.now();
                    function count(now) {
                        if (!active()) {
                            reset();
                            return;
                        }
                        const t = Math.min(1, (now - start) / 650);
                        number.textContent = String(Math.round(end * (1 - Math.pow(1 - t, 2)))).padStart(2, '0') + ' — ' + total;
                        if (t < 1)
                            raf = requestAnimationFrame(count);
                        else
                            reset();
                    }
                    raf = requestAnimationFrame(count);
                });
            }
        }
    }
    const sync = () => {
        if (!active()) {
            for (const a of running)
                a.cancel();
            running.clear();
            for (const fn of cleanup)
                fn();
        }
        else {
            for (const [el, fn] of revealItems) {
                if (!el.extraPlayed)
                    watch(el, () => {
                        if (el.extraPlayed)
                            return;
                        el.extraPlayed = true;
                        fn();
                    });
            }
        }
    };
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
    reduced.addEventListener('change', sync);
})();
