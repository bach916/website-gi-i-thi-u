(() => {
    'use strict';

    const root = document.documentElement;
    const $ = (s, scope = document) => scope.querySelector(s);
    const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    let enabled = false, observer;
    const running = new Set();

    const progress = document.createElement('div');
    progress.className = 'motion-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<span></span>';
    document.body.append(progress);

    const topButton = document.createElement('button');
    topButton.className = 'back-top';
    topButton.type = 'button';
    topButton.textContent = '↑';
    topButton.setAttribute('aria-label', 'Về đầu trang');
    document.body.append(topButton);

    topButton.addEventListener('click', () => window.scrollTo({
        top: 0,
        behavior: enabled ? 'smooth' : 'instant'
    }));

    let tick = false;

    function updateScroll() {
        const max = root.scrollHeight - innerHeight;
        progress.firstElementChild.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
        topButton.classList.toggle('visible', scrollY > 380);
        tick = false;
    }

    function onScroll() {
        if (!tick) {
            tick = true;
            requestAnimationFrame(updateScroll);
        }
    }

    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    updateScroll();

    function animate(el, frames, options) {
        if (!enabled || !el.animate) return;

        const anim = el.animate(frames, {
            fill: 'none',
            easing: 'cubic-bezier(.16,1,.3,1)',
            ...options
        });
        running.add(anim);
        const clean = () => running.delete(anim);
        anim.onfinish = clean;
        anim.oncancel = clean;
    }

    const rise = [
        { opacity: 0, transform: 'translateY(22px)' },
        { opacity: 1, transform: 'none' }
    ];

    const sweep = [
        { opacity: 0, clipPath: 'inset(-12% -4% 112% -4%)', transform: 'translateY(16px)' },
        { opacity: 1, clipPath: 'inset(-12% -4% -15% -4%)', transform: 'none' }
    ];

    const groups = [
        '.tile',
        '.interest-card',
        '.content-card',
        '.feature figure',
        '.feature-copy',
        '.gallery figure',
        '.sport-feature',
        '.contact-card',
        '.contact-form',
        '.section-head',
        '.about-strip',
        '.footer',
        '.schedule-wrap'
    ];

    function observe() {
        if (!('IntersectionObserver' in window)) return;

        observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                observer.unobserve(entry.target);
                const siblings = entry.target.parentElement;
                const index = [...siblings.children].indexOf(entry.target);
                animate(entry.target, rise, {
                    duration: 680,
                    delay: Math.min(index, 3) * 90,
                    fill: 'backwards'
                });
            });
        }, { threshold: .08 });

        $$(groups.join(',')).forEach(el => observer.observe(el));
    }

    function entrance() {
        const parts = $$('.hero-copy > *, .page-heading > *');
        parts.forEach((el, i) => animate(el, el.matches('h1') ? sweep : rise, {
            duration: 850,
            delay: Math.min(i, 5) * 100 + 90,
            fill: 'backwards'
        }));

        const art = $('.hero-art');
        if (art) animate(art, [
            { clipPath: 'inset(0 100% 0 0)' },
            { clipPath: 'inset(-12% -4% -15% -4%)' }
        ], {
            duration: 900,
            delay: 170,
            fill: 'backwards'
        });

        $$('nav a').forEach((el, i) => animate(el, [
            { opacity: 0, transform: 'translateX(-12px)' },
            { opacity: 1, transform: 'none' }
        ], {
            duration: 520,
            delay: i * 60,
            fill: 'backwards'
        }));
    }

    function setMotion(value, intro = false) {
        enabled = value && !media.matches;
        root.classList.toggle('motion-on', enabled);
        root.classList.toggle('motion-disabled', !enabled);

        if (observer) {
            observer.disconnect();
            observer = null;
        }

        running.forEach(a => a.cancel());
        running.clear();
        if (!enabled) return;

        observe();
        if (intro) entrance();
    }

    media.addEventListener('change', () => setMotion(true));
    setMotion(true, true);

    addEventListener('pageshow', e => {
        if (e.persisted) updateScroll();
    });

    const art = $('.hero-art');
    if (art) {
        const glow = document.createElement('span');
        glow.className = 'art-glow';
        art.prepend(glow);
    }

    $$('.hero-art,.tile,.content-card,.interest-card').forEach(el => {
        el.addEventListener('pointermove', e => {
            if (!enabled || !fine.matches || e.pointerType !== 'mouse') return;

            const r = el.getBoundingClientRect();
            const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
                  y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));

            el.style.setProperty('--px', `${x * 100}%`);
            el.style.setProperty('--py', `${y * 100}%`);
            el.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
            el.style.setProperty('--ry', `${(x - .5) * 7}deg`);
            el.style.setProperty('--mx', `${(x - .5) * 25}px`);
            el.style.setProperty('--my', `${(y - .5) * 25}px`);
        });

        el.addEventListener('pointerleave', () =>
            ['--px', '--py', '--rx', '--ry', '--mx', '--my'].forEach(prop => el.style.removeProperty(prop))
        );
    });

    const photos = $$('.feature figure img,.gallery figure img');
    if (photos.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
        const dialog = document.createElement('dialog');
        dialog.className = 'gallery-dialog';
        dialog.setAttribute('aria-label', 'Xem ảnh trường học');
        dialog.innerHTML = '<img alt=""><div class="dialog-bar"><span></span><button type="button" aria-label="Đóng ảnh">Đóng ×</button></div>';
        document.body.append(dialog);

        const large = $('img', dialog), caption = $('.dialog-bar span', dialog);
        let trigger;

        photos.forEach(img => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'image-zoom';
            button.setAttribute('aria-label', 'Phóng to: ' + img.alt);
            img.before(button);
            button.append(img);

            button.addEventListener('click', () => {
                trigger = button;
                large.src = img.currentSrc || img.src;
                large.alt = img.alt;
                caption.textContent = img.alt;
                dialog.showModal();
            });
        });

        $('button', dialog).addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', e => {
            if (e.target === dialog) {
                const r = dialog.getBoundingClientRect();
                if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
            }
        });

        dialog.addEventListener('close', () => {
            if (trigger) trigger.focus({ preventScroll: true });
        });
    }
})();
