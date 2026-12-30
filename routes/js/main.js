"use strict";

(() => {
  const root = document.documentElement;

  function apiBase() {
    return (root.dataset.apiBase || "/api").replace(/\/+$/, "");
  }

  function getCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta?.getAttribute("content") || "";
  }

  async function request(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const headers = new Headers(options.headers || {});
    headers.set("Accept", "application/json");

    if (options.body !== undefined) {
      if (typeof options.body === "object" && !(options.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
        options.body = JSON.stringify(options.body);
      }
    }

    const csrfToken = getCsrfToken();
    if (method !== "GET" && method !== "HEAD" && csrfToken) {
      headers.set("X-CSRF-TOKEN", csrfToken);
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), options.timeout || 15000);

    try {
      const response = await fetch(`${apiBase()}${path}`, {
        method,
        credentials: "same-origin",
        headers,
        body: options.body,
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        const message =
          typeof payload === "object" && payload && "message" in payload
            ? payload.message
            : `API isteği başarısız oldu (${response.status})`;
        const error = new Error(message);
        error.status = response.status;
        error.payload = payload;
        throw error;
      }

      return payload;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function adminLogin(credentials) {
    return request("/admin/login", {
      method: "POST",
      body: credentials,
    });
  }

  async function getAdminDestinations() {
    return request("/admin/destinations");
  }

  async function getAdminTours() {
    return request("/admin/tours");
  }

  async function getAdminReservations() {
    return request("/admin/reservations");
  }

  async function getAdminInquiries() {
    return request("/admin/inquiries");
  }

  function setStatus(element, message, kind = "success") {
    if (!element) return;
    element.textContent = message;
    element.className = `api-status ${kind}`;
  }

  function initializeApiForms() {
    document.querySelectorAll("[data-api-form]").forEach(form => {
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const action = form.dataset.apiForm;
        const status = document.querySelector(form.dataset.statusTarget || ".api-status");
        const submit = form.querySelector('[type="submit"]');
        submit?.setAttribute("disabled", "");
        setStatus(status, "İstek gönderiliyor...", "warning");

        try {
          const data = Object.fromEntries(new FormData(form));
          let payload;

          if (action === "login") payload = await adminLogin(data);
          else throw new Error(`Desteklenmeyen API formu: ${action}`);

          setStatus(status, "Giriş başarılı.", "success");
          form.dispatchEvent(new CustomEvent("api:success", {
            bubbles: true,
            detail: payload,
          }));
        } catch (error) {
          setStatus(status, error.message || "İstek başarısız oldu.", "error");
          form.dispatchEvent(new CustomEvent("api:error", {
            bubbles: true,
            detail: error,
          }));
        } finally {
          submit?.removeAttribute("disabled");
        }
      });
    });
  }

  function initializeApiPanels() {
    document.querySelectorAll("[data-api-endpoint]").forEach(button => {
      button.addEventListener("click", async () => {
        const target = document.querySelector(button.dataset.apiTarget);
        const status = document.querySelector(button.dataset.statusTarget || ".api-status");
        if (!target) return;

        setStatus(status, "Veriler yükleniyor...", "warning");
        button.disabled = true;

        try {
          const path = button.dataset.apiEndpoint;
          const payload = await request(path);
          target.textContent = JSON.stringify(payload, null, 2);
          setStatus(status, "Veriler güncellendi.", "success");
        } catch (error) {
          setStatus(status, error.message || "Veriler yüklenemedi.", "error");
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  const apiClient = {
    request,
    adminLogin,
    getAdminDestinations,
    getAdminTours,
    getAdminReservations,
    getAdminInquiries,
  };

  window.NexaApi = apiClient;
  initializeApiForms();
  initializeApiPanels();
})();
