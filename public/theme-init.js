// Applies the saved theme before first paint (no flash).
// Kept as a file, not inline, so the Content-Security-Policy can use script-src 'self'.
(function() {
  document.documentElement.setAttribute('data-theme', 'light');
})();
