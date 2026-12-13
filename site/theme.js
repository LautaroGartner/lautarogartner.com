// Inlined before the first visible element so a saved choice applies on first paint.
(() => {
  const key = 'lg-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const browserColor = document.querySelector('meta[name="theme-color"]');
  const lightColor = getComputedStyle(root).getPropertyValue('--bg').trim();
  let choice = 'system';

  function currentTheme() {
    if (choice !== 'system') return choice;
    return system.matches ? 'dark' : 'light';
  }

  function render() {
    root.dataset.theme = currentTheme();
    browserColor.content = root.dataset.theme === 'dark' ? '#151517' : lightColor;
    const selected = document.querySelector('.theme-switch input[value="' + choice + '"]');
    if (selected) selected.checked = true;
  }

  let fadeTimer;
  function apply() {
    const previous = root.dataset.theme;
    if (previous && previous !== currentTheme() && motion.matches) {
      if (document.querySelector('.mast') && matchMedia('(max-width: 720px)').matches) {
        root.classList.add('changing-theme');
        clearTimeout(fadeTimer);
        fadeTimer = setTimeout(() => root.classList.remove('changing-theme'), 200);
      } else if (document.startViewTransition) {
        document.startViewTransition(render);
        return;
      }
    }
    render();
  }

  function restore() {
    try {
      const saved = localStorage.getItem(key);
      choice = saved === 'dark' || saved === 'light' ? saved : 'system';
    } catch { /* Keep the current choice when storage is unavailable. */ }
    apply();
  }

  restore();
  document.addEventListener('DOMContentLoaded', apply, {once:true});
  system.addEventListener('change', apply);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => { if (!event.key || event.key === key) restore(); });
  document.addEventListener('change', event => {
    if (!event.target.matches('.theme-switch input')) return;
    choice = event.target.value;
    apply();
    try {
      if (choice === 'system') localStorage.removeItem(key);
      else localStorage.setItem(key, choice);
    } catch { /* The choice still applies to this page. */ }
  });
})();
