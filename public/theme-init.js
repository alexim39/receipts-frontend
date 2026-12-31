/*
 * Applies the saved frontend theme before first paint so users who explicitly chose dark
 * never see a light flash. Light is the default; the OS prefers-color-scheme setting is
 * deliberately ignored. Loaded before the Angular stylesheet (CSP-safe external same-origin file).
 */
(function () {
  try {
    var dark = localStorage.getItem('ro_theme') === 'dark';
    var root = document.documentElement;
    if (dark) {
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
    } else {
      root.removeAttribute('data-theme');
      root.style.colorScheme = 'light';
    }
  } catch (e) {
    /* storage unavailable: keep the default light theme */
  }
})();
