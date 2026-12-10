document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.querySelector(".menu-toggle");
    const navLinks = document.querySelector(".nav-links");
    if (menuButton && navLinks) {
        menuButton.addEventListener("click", () => {
            const open = navLinks.classList.toggle("open");
            menuButton.setAttribute("aria-expanded", String(open));
            document.body.classList.toggle("menu-open", open);
        });
        navLinks.addEventListener("click", () => {
            navLinks.classList.remove("open");
            menuButton.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");
        });
    }

    const observer = "IntersectionObserver" in window
        ? new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        }), { threshold: .12 })
        : null;
    document.querySelectorAll(".reveal").forEach(el => observer ? observer.observe(el) : el.classList.add("visible"));

    document.querySelectorAll("[data-password-toggle]").forEach(button => {
        button.addEventListener("click", () => {
            const input = button.parentElement.querySelector("input");
            const showing = input.type === "text";
            input.type = showing ? "password" : "text";
            button.textContent = showing ? "Göster" : "Gizle";
            button.setAttribute("aria-label", showing ? "Şifreyi göster" : "Şifreyi gizle");
        });
    });

    const loginForm = document.querySelector("#loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", event => {
            event.preventDefault();
            const email = loginForm.elements.email.value.trim();
            const password = loginForm.elements.password.value;
            const error = document.querySelector("#loginError");
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
                error.textContent = "Geçerli bir e-posta ve en az 6 karakterlik şifre girin.";
                error.style.display = "block";
                return;
            }
            sessionStorage.setItem("nexa-demo-user", email);
            window.location.href = "admin.html";
        });
    }

    const registerForm = document.querySelector("#registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", event => {
            event.preventDefault();
            const data = new FormData(registerForm);
            const error = document.querySelector("#registerError");
            const success = document.querySelector("#registerSuccess");
            if (String(data.get("fullname")).trim().length < 3) {
                error.textContent = "Lütfen adınızı ve soyadınızı girin.";
                return;
            }
            if (String(data.get("password")).length < 8) {
                error.textContent = "Şifreniz en az 8 karakter olmalıdır.";
                return;
            }
            if (data.get("password") !== data.get("confirm_password")) {
                error.textContent = "Şifreler eşleşmiyor.";
                return;
            }
            error.textContent = "";
            success.style.display = "block";
            setTimeout(() => window.location.href = "login.html", 900);
        });
    }

    const contactForm = document.querySelector("#contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", event => {
            event.preventDefault();
            const data = new FormData(contactForm);
            const error = document.querySelector("#contactError");
            const success = document.querySelector("#contactSuccess");
            const message = String(data.get("message")).trim();
            if (message.length < 10) {
                error.textContent = "Mesajınız en az 10 karakter olmalıdır.";
                success.style.display = "none";
                return;
            }
            error.textContent = "";
            success.style.display = "block";
            contactForm.reset();
        });
    }

    document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
});
