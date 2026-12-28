"use strict";

const themePresets = {
  nexa: {
    colors: {
      primary: "#28735d",
      secondary: "#59a886",
      background: "#f4f7f2",
      text: "#18352e",
    },
    fonts: {
      heading: 'Aptos, "Segoe UI", system-ui, sans-serif',
      body: 'Aptos, "Segoe UI", system-ui, sans-serif',
    },
  },
};

function applyTheme(root, preset) {
  if (!root || !preset?.colors || !preset?.fonts) {
    throw new TypeError("A root element and complete theme preset are required");
  }

  const style = root.style;
  style.setProperty("--theme-primary", preset.colors.primary);
  style.setProperty("--theme-secondary", preset.colors.secondary);
  style.setProperty("--theme-background", preset.colors.background);
  style.setProperty("--theme-text", preset.colors.text);
  style.setProperty("--theme-heading-font", preset.fonts.heading);
  style.setProperty("--theme-body-font", preset.fonts.body);
}

function filterThemes(category) {
  const cards = document.querySelectorAll("[data-theme-category]");
  cards.forEach(card => {
    card.hidden = category !== "all" && card.dataset.themeCategory !== category;
  });
}

function initializeThemeFilters() {
  const filters = [...document.querySelectorAll("[data-theme-filter]")];
  filters.forEach(button => {
    button.addEventListener("click", () => {
      filters.forEach(item => {
        const selected = item === button;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      filterThemes(button.dataset.themeFilter);
    });
  });
}

function initializeThemeDialog() {
  const dialog = document.getElementById("themeDialog");
  const title = document.getElementById("themeDialogTitle");
  const closeButton = dialog?.querySelector(".dialog-close");
  if (!dialog || !title) return;

  document.querySelectorAll("[data-theme-name]").forEach(button => {
    button.addEventListener("click", () => {
      title.textContent = button.dataset.themeName || "Tema";
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    });
  });

  closeButton?.addEventListener("click", () => {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  });

  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialog.open && typeof dialog.close === "function") {
      dialog.close();
    }
  });
}

function initializeThemes() {
  applyTheme(document.documentElement, themePresets.nexa);
  initializeThemeFilters();
  initializeThemeDialog();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeThemes, { once: true });
} else {
  initializeThemes();
}

if (typeof window !== "undefined") {
  window.NexaThemes = {
    presets: themePresets,
    applyTheme,
    filterThemes,
  };
}

  document.documentElement.style.setProperty('--color-primary', theme.colors.primary);
  document.documentElement.style.setProperty('--color-secondary', theme.colors.secondary);
  document.documentElement.style.setProperty('--color-background', theme.colors.background);
  document.documentElement.style.setProperty('--color-text', theme.colors.text);
  document.documentElement.style.setProperty('--font-heading', theme.fonts.heading);
  document.documentElement.style.setProperty('--font-body', theme.fonts.body);


applyTheme(theme);
