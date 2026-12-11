document.addEventListener("DOMContentLoaded", () => {
    const articles = [...document.querySelectorAll("[data-article]")];
    const filters = [...document.querySelectorAll("[data-filter]")];
    const search = document.querySelector("#blog-search");
    const resultCount = document.querySelector("#blog-result-count");
    const emptyState = document.querySelector("#blog-empty");
    const loadMore = document.querySelector("#blog-load-more");
    const dialog = document.querySelector("#article-dialog");
    let activeCategory = "all";
    let visibleCount = 6;

    function renderArticles() {
        const query = search.value.trim().toLocaleLowerCase("tr");
        const matching = articles.filter(article => {
            const categoryMatches = activeCategory === "all" || article.dataset.category === activeCategory;
            const textMatches = !query || article.textContent.toLocaleLowerCase("tr").includes(query);
            return categoryMatches && textMatches;
        });

        articles.forEach(article => {
            article.hidden = true;
        });
        matching.slice(0, visibleCount).forEach(article => {
            article.hidden = false;
        });

        resultCount.textContent = `${matching.length} yazı`;
        emptyState.hidden = matching.length > 0;
        loadMore.hidden = matching.length <= visibleCount;
    }

    filters.forEach(button => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.filter;
            visibleCount = 6;
            filters.forEach(filter => {
                const selected = filter === button;
                filter.classList.toggle("is-active", selected);
                filter.setAttribute("aria-pressed", String(selected));
            });
            renderArticles();
        });
    });

    search.addEventListener("input", () => {
        visibleCount = 6;
        renderArticles();
    });

    loadMore.addEventListener("click", () => {
        visibleCount += 3;
        renderArticles();
    });

    function showPreview(button) {
        document.querySelector("#dialog-title").textContent = button.dataset.previewTitle;
        document.querySelector("#dialog-category").textContent = button.dataset.previewCategory;
        document.querySelector("#dialog-time").textContent = button.dataset.previewTime;
        document.querySelector("#dialog-text").textContent = button.dataset.previewText;
        dialog.showModal();
    }

    document.querySelectorAll("[data-preview-title]").forEach(button => {
        button.addEventListener("click", () => showPreview(button));
    });

    document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const target = event.target;
            if (target instanceof HTMLElement && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName))) return;
            event.preventDefault();
            search.focus();
        }
    });

    const newsletter = document.querySelector("#newsletter-form");
    newsletter.addEventListener("submit", event => {
        event.preventDefault();
        const status = document.querySelector("#newsletter-status");
        status.textContent = "E-posta adresiniz doğrulandı. Bülten gönderimi için sunucu bağlantısı gerekir.";
        status.classList.add("is-success");
        newsletter.reset();
    });

    document.querySelector("[data-current-year]").textContent = new Date().getFullYear();
    renderArticles();
});
