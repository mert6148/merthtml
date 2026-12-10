document.addEventListener('DOMContentLoaded', function() {
    fetch('../../auth/session.php', {credentials: 'same-origin'})
        .then(response => response.ok ? response.json() : Promise.reject())
        .then(session => {
            if (!session.authenticated || session.user.role !== 'admin') {
                window.location.replace('../../public/auth/login.html');
                return;
            }
            loadAdminData(session.csrf_token);
        })
        .catch(() => window.location.replace('../../public/auth/login.html'));

    // Sidebar Toggle
    const sidebarCollapse = document.getElementById('sidebarCollapse');
    const sidebar = document.getElementById('sidebar');
    
    if (sidebarCollapse) {
        sidebarCollapse.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });

        async function loadAdminData(csrfToken) {
            const [statsResponse, usersResponse] = await Promise.all([
                fetch('../../auth/api.php?action=stats', {credentials: 'same-origin'}),
                fetch('../../auth/api.php?action=users', {credentials: 'same-origin'})
            ]);
            if (!statsResponse.ok || !usersResponse.ok) return;
            const stats = await statsResponse.json();
            const data = await usersResponse.json();
            document.querySelectorAll('[data-admin-stat]').forEach(element => {
                element.textContent = stats[element.dataset.adminStat];
            });
        }
    }

    // Sales Chart
    const salesCtx = document.getElementById('salesChart');
    if (salesCtx) {
        new Chart(salesCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Sales',
                    data: [30, 45, 35, 50, 40, 60],
                    borderColor: '#5e72e4',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // Traffic Chart
    const trafficCtx = document.getElementById('trafficChart');
    if (trafficCtx) {
        new Chart(trafficCtx, {
            type: 'doughnut',
            data: {
                labels: ['Direct', 'Organic', 'Referral'],
                datasets: [{
                    data: [40, 35, 25],
                    backgroundColor: ['#5e72e4', '#2dce89', '#11cdef']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}); 