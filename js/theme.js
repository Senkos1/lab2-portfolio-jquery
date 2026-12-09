(() => {
  const key = 'portfolio-theme';
  const preferred = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  let selection;

  try {
    const stored = localStorage.getItem(key);
    if (stored === 'light' || stored === 'dark') selection = stored;
  } catch {
    // Theme controls still work in browsers that block local storage.
  }

  function applyTheme() {
    const dark = (selection || (preferred.matches ? 'dark' : 'light')) === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.getElementById('theme-toggle')?.setAttribute('aria-pressed', String(dark));
    const icon = document.getElementById('theme-icon');
    if (icon) icon.textContent = dark ? '☀' : '☾';
  }

  applyTheme();
  preferred.addEventListener('change', applyTheme);
  document.addEventListener('DOMContentLoaded', function () {
    applyTheme();
    document.getElementById('theme-toggle').addEventListener('click', function () {
      selection = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(key, selection);
      } catch {
        // Keep the selection for the current page.
      }
      applyTheme();
    });
  });
})();
