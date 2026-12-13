document.addEventListener('DOMContentLoaded', async () => {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    try {
        const response = await fetch('../../../auth/api.php?action=users', {credentials: 'same-origin'});
        if (!response.ok) throw new Error('Kullanıcılar yüklenemedi');
        const {users} = await response.json();
        tbody.innerHTML = users.map(user => `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="rounded-circle me-3 d-grid place-items-center bg-light" style="width:40px;height:40px">${escapeHtml(user.fullname).charAt(0).toUpperCase()}</div>
                        <div><h6 class="mb-0">${escapeHtml(user.fullname)}</h6><p class="text-sm mb-0">${escapeHtml(user.email)}</p></div>
                    </div>
                </td>
                <td>${escapeHtml(user.role)}</td>
                <td><span class="badge ${Number(user.is_active) ? 'bg-success' : 'bg-secondary'}">${Number(user.is_active) ? 'Aktif' : 'Pasif'}</span></td>
                <td>${escapeHtml(user.created_at || '-')}</td>
                <td><button class="btn btn-sm btn-danger" data-toggle-user="${Number(user.id)}">${Number(user.is_active) ? 'Pasifleştir' : 'Aktifleştir'}</button></td>
            </tr>`).join('');
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
    }

    tbody.addEventListener('click', async event => {
        const button = event.target.closest('[data-toggle-user]');
        if (!button) return;
        const session = await fetch('../../../auth/session.php', {credentials: 'same-origin'}).then(r => r.json());
        const response = await fetch('../../../auth/api.php?action=toggle', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': session.csrf_token},
            body: JSON.stringify({id: Number(button.dataset.toggleUser)})
        });
        if (response.ok) window.location.reload();
    });

    const addForm = document.getElementById('addUserForm');
    if (addForm) {
        addForm.addEventListener('submit', async event => {
            event.preventDefault();
            const data = Object.fromEntries(new FormData(addForm));
            data.fullname = data.fullname || data.name;
            const session = await fetch('../../../auth/session.php', {credentials: 'same-origin'}).then(r => r.json());
            const response = await fetch('../../../auth/api.php?action=create', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': session.csrf_token},
                body: JSON.stringify(data)
            });
            const payload = await response.json();
            if (!response.ok) {
                alert(payload.error || 'Kullanıcı oluşturulamadı');
                return;
            }
            window.location.reload();
        });
    }
});

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[character]));
}
