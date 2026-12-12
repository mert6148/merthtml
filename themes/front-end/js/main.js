(() => {
    'use strict';

    const menuSelector = '[data-menu-toggle]';
    const tabSelector = '[data-tab]';

    function getTarget(control) {
        const id = control.getAttribute('aria-controls');
        return id ? document.getElementById(id) : null;
    }

    function setMenuState(button, expanded) {
        const panel = getTarget(button);
        if (!panel) return;

        button.setAttribute('aria-expanded', String(expanded));
        panel.classList.toggle('is-open', expanded);
    }

    function closeMenus(except) {
        document.querySelectorAll(menuSelector).forEach(button => {
            if (button !== except && button.getAttribute('aria-expanded') === 'true') {
                setMenuState(button, false);
            }
        });
    }

    function activateTab(tab, focus = false) {
        const group = tab.closest('[data-tabs]');
        if (!group) return;

        const tabs = [...group.querySelectorAll(tabSelector)];
        tabs.forEach(item => {
            const selected = item === tab;
            const panel = getTarget(item);

            item.setAttribute('role', 'tab');
            item.setAttribute('aria-selected', String(selected));
            item.setAttribute('tabindex', selected ? '0' : '-1');
            item.classList.toggle('is-active', selected);

            if (panel) {
                panel.hidden = !selected;
                panel.setAttribute('role', 'tabpanel');
                panel.setAttribute('aria-labelledby', item.id);
            }
        });

        if (focus) tab.focus();
    }

    function initializeTabs() {
        document.querySelectorAll('[data-tabs]').forEach(group => {
            const tabs = [...group.querySelectorAll(tabSelector)];
            if (!tabs.length) return;

            const selected = tabs.find(tab => tab.getAttribute('aria-selected') === 'true')
                || tabs.find(tab => tab.classList.contains('is-active'))
                || tabs[0];
            activateTab(selected);
        });
    }

    function updateField(field, showValidity) {
        const valid = field.checkValidity();
        const shouldShow = showValidity || field.dataset.touched === 'true';
        field.classList.toggle('is-invalid', shouldShow && !valid);

        if (shouldShow) {
            field.setAttribute('aria-invalid', String(!valid));
        } else {
            field.removeAttribute('aria-invalid');
        }

        return valid;
    }

    function initializeForms() {
        document.querySelectorAll('form[data-validate]').forEach(form => {
            const fields = [...form.querySelectorAll('input, select, textarea')]
                .filter(field => !['submit', 'button', 'reset'].includes(field.type));

            fields.forEach(field => {
                field.addEventListener('blur', () => {
                    field.dataset.touched = 'true';
                    updateField(field, false);
                });
                field.addEventListener('input', () => updateField(field, false));
                field.addEventListener('change', () => updateField(field, false));
            });

            form.addEventListener('invalid', event => {
                if (!fields.includes(event.target)) return;
                event.target.dataset.touched = 'true';
                updateField(event.target, true);
            }, true);

            form.addEventListener('submit', event => {
                const valid = fields.reduce((allValid, field) => {
                    field.dataset.touched = 'true';
                    return updateField(field, true) && allValid;
                }, true);
                if (!valid) {
                    event.preventDefault();
                    form.reportValidity();
                }
            });
        });
    }

    function handleClick(event) {
        const origin = event.target;
        if (!origin || typeof origin.closest !== 'function') return;

        const menuButton = origin.closest(menuSelector);
        if (menuButton) {
            const panel = getTarget(menuButton);
            if (!panel) return;

            const expanded = menuButton.getAttribute('aria-expanded') === 'true';
            closeMenus(menuButton);
            setMenuState(menuButton, !expanded);
            return;
        }

        const tab = origin.closest(tabSelector);
        if (tab && tab.closest('[data-tabs]')) {
            activateTab(tab, true);
            return;
        }

        const disclosureButton = origin.closest('[data-disclosure-toggle]');
        if (disclosureButton) {
            const panel = getTarget(disclosureButton);
            if (!panel) return;

            const expanded = disclosureButton.getAttribute('aria-expanded') === 'true';
            const group = disclosureButton.closest('[data-disclosure-group="single"]');
            if (group) {
                group.querySelectorAll('[data-disclosure-toggle]').forEach(otherButton => {
                    if (otherButton !== disclosureButton) {
                        const otherPanel = getTarget(otherButton);
                        otherButton.setAttribute('aria-expanded', 'false');
                        if (otherPanel) otherPanel.hidden = true;
                    }
                });
            }

            disclosureButton.setAttribute('aria-expanded', String(!expanded));
            panel.hidden = expanded;
            return;
        }

        const dismissButton = origin.closest('[data-dismiss]');
        if (dismissButton) {
            const target = getTarget(dismissButton);
            if (target) target.hidden = true;
        }
    }

    function handleKeydown(event) {
        const origin = event.target;
        if (!origin || typeof origin.closest !== 'function') return;

        if (event.key === 'Escape') {
            const expandedButton = [...document.querySelectorAll(menuSelector)]
                .find(button => button.getAttribute('aria-expanded') === 'true');
            if (expandedButton) {
                setMenuState(expandedButton, false);
                expandedButton.focus();
            }
            return;
        }

        const tab = origin.closest(tabSelector);
        const group = tab && tab.closest('[data-tabs]');
        if (!group) return;

        const tabs = [...group.querySelectorAll(tabSelector)];
        const index = tabs.indexOf(tab);
        let nextIndex;

        if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else return;

        event.preventDefault();
        activateTab(tabs[nextIndex], true);
    }

    function handleOutsideClick(event) {
        const origin = event.target;
        if (!origin || typeof origin.closest !== 'function') return;

        document.querySelectorAll(`${menuSelector}[aria-expanded="true"]`).forEach(button => {
            const panel = getTarget(button);
            if (!button.contains(origin) && (!panel || !panel.contains(origin))) {
                setMenuState(button, false);
            }
        });
    }

    function initialize() {
        initializeTabs();
        initializeForms();

        document.querySelectorAll(menuSelector).forEach(button => {
            if (!button.hasAttribute('aria-expanded')) {
                button.setAttribute('aria-expanded', 'false');
            }
            setMenuState(button, button.getAttribute('aria-expanded') === 'true');
        });

        document.querySelectorAll('[data-disclosure-toggle]').forEach(button => {
            const panel = getTarget(button);
            if (!panel) return;

            const expanded = button.getAttribute('aria-expanded') === 'true'
                || (!button.hasAttribute('aria-expanded') && !panel.hidden);
            button.setAttribute('aria-expanded', String(expanded));
            panel.hidden = !expanded;
        });

        document.querySelectorAll('[data-year]').forEach(element => {
            element.textContent = String(new Date().getFullYear());
        });

        document.addEventListener('click', handleClick);
        document.addEventListener('click', handleOutsideClick);
        document.addEventListener('keydown', handleKeydown);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else {
        initialize();
    }
})();