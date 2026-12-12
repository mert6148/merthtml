document.addEventListener('DOMContentLoaded', () => {
    const search = document.getElementById('docsSearch');
    const sections = [...document.querySelectorAll('[data-doc-section]')];
    const links = [...document.querySelectorAll('.doc-nav a[href^="#"]')];
    const emptyMessage = document.getElementById('searchEmpty');
    const sidebar = document.getElementById('docsSidebar');
    const menuToggle = document.getElementById('menuToggle');
    const backdrop = document.getElementById('sidebarBackdrop');

    function normalize(value) {
        return value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function filterSections() {
        const query = normalize(search.value.trim());
        let visibleCount = 0;

        sections.forEach(section => {
            const matches = !query || normalize(section.textContent).includes(query);
            section.hidden = !matches;
            const link = links.find(item => item.hash === `#${section.id}`);
            if (link) link.hidden = !matches;
            if (matches) visibleCount += 1;
        });

        emptyMessage.hidden = visibleCount > 0;
    }

    function closeMenu() {
        sidebar.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Dokümantasyon menüsünü aç');
        backdrop.hidden = true;
    }

    search.addEventListener('input', filterSections);
    search.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            search.value = '';
            filterSections();
            search.blur();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
            event.preventDefault();
            search.focus();
        }
        if (event.key === 'Escape') closeMenu();
    });

    menuToggle.addEventListener('click', () => {
        const isOpen = sidebar.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Dokümantasyon menüsünü kapat' : 'Dokümantasyon menüsünü aç');
        backdrop.hidden = !isOpen;
    });
    backdrop.addEventListener('click', closeMenu);
    links.forEach(link => link.addEventListener('click', closeMenu));

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                links.forEach(link => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
            });
        }, {rootMargin: '-15% 0px -72% 0px'});
        sections.forEach(section => observer.observe(section));
    }

    document.querySelectorAll('[data-copy]').forEach(button => {
        button.addEventListener('click', async () => {
            const code = button.closest('.code-block').querySelector('code').textContent;
            try {
                await navigator.clipboard.writeText(code);
                button.textContent = 'kopyalandı';
            } catch {
                button.textContent = 'kopyalanamadı';
                button.setAttribute('aria-label', 'Kod panoya kopyalanamadı');
            }
            button.disabled = true;
            window.setTimeout(() => {
                button.textContent = 'kopyala';
                button.disabled = false;
                button.removeAttribute('aria-label');
            }, 1600);
        });
    });
});
