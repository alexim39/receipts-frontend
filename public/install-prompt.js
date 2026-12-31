/*
 * Captures the browser's install prompt as early as possible (before Angular boots) so the
 * branded Download app buttons can open the native install dialog.
 * Kept as an external same-origin file so it complies with the app's strict CSP (script-src 'self').
 */
(function () {
  window.__roInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    window.__roInstallPrompt = event;
    try {
      window.dispatchEvent(new CustomEvent('ro-installprompt-ready'));
    } catch (e) {
      /* older browsers */
    }
  });
  window.addEventListener('appinstalled', function () {
    window.__roInstallPrompt = null;
  });
})();
