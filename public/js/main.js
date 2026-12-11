document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('[data-site-toggle]').forEach(button => {
        const target = document.querySelector(button.dataset.siteToggle);
        if (!target) return;
        button.addEventListener('click', () => {
            const expanded = target.classList.toggle('show');
            button.setAttribute('aria-expanded', String(expanded));
        });
    });

    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    const registerForm = document.getElementById('registerForm');
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
});

async function postJson(url, data) {
    const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        credentials: 'same-origin',
        body: JSON.stringify(data)
    });
    const payload = await response.json().catch(() => ({error: 'Sunucudan geçersiz yanıt alındı'}));
    if (!response.ok) throw new Error(payload.error || 'İşlem tamamlanamadı');
    return payload;
}

async function loadCsrfToken() {
    const response = await fetch('../../auth/session.php', {credentials: 'same-origin'});
    if (!response.ok) throw new Error('Oturum oluşturulamadı');
    const session = await response.json();
    return session.csrf_token;
}

async function handleLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
        const csrfToken = await loadCsrfToken();
        const data = Object.fromEntries(new FormData(form));
        data.csrf_token = csrfToken;
        const result = await postJson('../../auth/login.php', data);
        window.location.assign(result.redirect);
    } catch (error) {
        showFormError(form, error.message);
    } finally {
        submit.disabled = false;
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
        const csrfToken = await loadCsrfToken();
        const data = Object.fromEntries(new FormData(form));
        data.confirm_password = data.confirmPassword || data.confirm_password;
        data.csrf_token = csrfToken;
        const result = await postJson('../../auth/register.php', data);
        showFormSuccess(form, 'Kayıt oluşturuldu. Giriş sayfasına yönlendiriliyorsunuz.');
        setTimeout(() => window.location.assign('../../public/auth/login.html'), 900);
    } catch (error) {
        showFormError(form, error.message);
    } finally {
        submit.disabled = false;
    }
}

function showFormError(form, message) {
    let box = form.querySelector('.form-error');
    if (!box) {
        box = document.createElement('div');
        box.className = 'form-error';
        form.prepend(box);
    }
    box.textContent = message;
    box.setAttribute('role', 'alert');
}

function showFormSuccess(form, message) {
    let box = form.querySelector('.form-success');
    if (!box) {
        box = document.createElement('div');
        box.className = 'form-success';
        form.prepend(box);
    }
    box.textContent = message;
} 