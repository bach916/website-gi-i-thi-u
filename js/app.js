const root = document.documentElement,
    theme = document.querySelector('.theme');

function applyTheme(value) {
    root.dataset.theme = value;
    theme.setAttribute('aria-pressed', String(value === 'dark'));
    theme.querySelector('.theme-text').textContent = value === 'dark' ? 'Giao diện sáng' : 'Giao diện tối';
}

let saved;
try {
    saved = localStorage.getItem('bach-editorial-theme');
} catch {}

applyTheme(saved === 'dark' ? 'dark' : 'light');

theme.addEventListener('click', () => {
    const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(value);

    try {
        localStorage.setItem('bach-editorial-theme', value);
    } catch {}
});

const menu = document.querySelector('.menu-toggle'),
    navigation = document.querySelector('#navigation');

function closeMenu() {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
    const open = navigation.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
});

navigation.querySelectorAll('nav a').forEach(a => {
    a.addEventListener('click', closeMenu);
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeMenu();
    }
});

document.querySelectorAll('[data-year]').forEach(x => {
    x.textContent = new Date().getFullYear();
});

const form = document.querySelector('#contact-form');

if (form) {
    form.addEventListener('submit', e => {
        e.preventDefault();
        const data = new FormData(form);
        const subject = encodeURIComponent(
            String(data.get('subject') || '').trim() || 'Lời nhắn từ ' + data.get('name')
        );
        const body = encodeURIComponent(
            'Họ và tên: ' + data.get('name') +
            '\n\n' + data.get('message') +
            '\n\nEmail phản hồi: ' + data.get('email')
        );

        document.querySelector('#form-status').textContent = 'Nếu ứng dụng email không mở, hãy kiểm tra cài đặt email mặc định.';
        location.href = 'mailto:phambachdz2005@gmail.com?subject=' + subject + '&body=' + body;
    });
}
