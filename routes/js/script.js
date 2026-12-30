const api_base = () => {
  const base = window.location.origin;
  const path = "/api";
  return `${base}${path}`;
}

document.addEventListener("DOMContentLoaded", () => {
  initializeApiForms(api_base());
});

 async function request(url, options = {}) {
   options.signal = controller.signal;
    const controller = new AbortController();
   options.signal = controller.signal;
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
   options.signal = controller.signal;
 }
