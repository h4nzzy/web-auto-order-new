/**
 * script.js  -  Entry point
 * Theme toggle + initApp
 * Warna teks otomatis via CSS variables di tailwind.css
 */

import { initApp } from "./source/index.js";

function $(s) { return document.querySelector(s); }

const MOON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none">
  <path d="M21 13.2A8.4 8.4 0 0 1 10.8 3a7.3 7.3 0 1 0 10.2 10.2Z"
    stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
</svg>`;

const SUN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none">
  <circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.7"/>
  <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"
    stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
</svg>`;

/**
 * setTheme  -  mengatur dark/light mode + update icon
 * CSS variables di tailwind.css otomatis menyesuaikan warna teks
 * sehingga teks selalu kontras dengan background.
 */
function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem("theme", theme);
  const icon = $("#themeIcon");
  if (icon) icon.innerHTML = isDark ? MOON : SUN;
}

function initTheme() {
  const saved = localStorage.getItem("theme") || "dark";
  setTheme(saved);
  $("#themeToggle")?.addEventListener("click", () => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  });
}

// Tambah CSS class untuk modal-confirm-box (dynamic element)
const confirmStyle = document.createElement("style");
confirmStyle.textContent = `
  .modal-confirm-box {
    background: var(--modal-card-bg);
    border: 1px solid var(--modal-bd);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    animation: slideUpBox .22s cubic-bezier(0.16,1,0.3,1);
  }
`;
document.head.appendChild(confirmStyle);

initTheme();
initApp();
