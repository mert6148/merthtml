"use strict";

class ApiForm {
  constructor(form) {
    this.form = form;
    this.submitButton = form.querySelector('[type="submit"]');
    this.errorContainer = form.querySelector(".error-container");
    this.successContainer = form.querySelector(".success-container");
    this.form.addEventListener("submit", event => this.handleSubmit(event));
  }

  apiBase() {
    return (document.documentElement.dataset.apiBase || "/api").replace(/\/+$/, "");
  }

  csrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.content || "";
  }

  showError(message) {
    if (this.successContainer) this.successContainer.textContent = "";
    if (this.errorContainer) {
      this.errorContainer.textContent = message;
      this.errorContainer.hidden = false;
    }
  }

  showSuccess(message) {
    if (this.errorContainer) {
      this.errorContainer.textContent = "";
      this.errorContainer.hidden = true;
    }
    if (this.successContainer) {
      this.successContainer.textContent = message;
      this.successContainer.hidden = false;
    }
  }

  async handleSubmit(event) {
    event.preventDefault();
    const method = (this.form.method || "POST").toUpperCase();
    const action = this.form.getAttribute("action") || "";
    const submitLabel = this.submitButton?.textContent;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    this.submitButton?.setAttribute("disabled", "");
    if (this.submitButton) this.submitButton.textContent = "Gönderiliyor...";

    try {
      const formData = new FormData(this.form);
      const payload = Object.fromEntries(formData.entries());
      const headers = new Headers({
        Accept: "application/json",
        "Content-Type": "application/json",
      });

      const csrfToken = this.csrfToken();
      if (csrfToken) headers.set("X-CSRF-TOKEN", csrfToken);

      const url = action.startsWith("http")
        ? action
        : `${this.apiBase()}${action.startsWith("/") ? action : `/${action}`}`;
      const response = await fetch(url, {
        method,
        credentials: "same-origin",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      const result = contentType.includes("application/json")
        ? await response.json()
        : await response.text();
      if (!response.ok) {
        const message = typeof result === "object" && result?.message
          ? result.message
          : `API isteği başarısız oldu (${response.status})`;
        throw new Error(message);
      }

      this.showSuccess(
        typeof result === "object" && result?.message
          ? result.message
          : "Form başarıyla gönderildi."
      );
      this.form.dispatchEvent(new CustomEvent("api:success", {
        bubbles: true,
        detail: result,
      }));
    } catch (error) {
      const message = error.name === "AbortError"
        ? "İstek zaman aşımına uğradı."
        : error.message || "Form gönderilirken bir hata oluştu.";
      this.showError(message);
      this.form.dispatchEvent(new CustomEvent("api:error", {
        bubbles: true,
        detail: error,
      }));
    } finally {
      window.clearTimeout(timeoutId);
      this.submitButton?.removeAttribute("disabled");
      if (this.submitButton && submitLabel) this.submitButton.textContent = submitLabel;
    }
  }
}

function initializeApiForms() {
  document.querySelectorAll("[data-api-form]").forEach(form => new ApiForm(form));
}

function initializeRouteNavigation() {
  const links = [...document.querySelectorAll("[data-route-link]")]
    .filter(link => link instanceof HTMLAnchorElement);
  links.forEach(link => {
    link.addEventListener("click", event => {
      const target = link.dataset.routeLink;
      if (!target) return;
      event.preventDefault();
      window.location.assign(target);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initializeApiForms();
  initializeRouteNavigation();
});

window.NexaRouteScripts = {
  ApiForm,
  initializeApiForms,
  initializeRouteNavigation,
};
