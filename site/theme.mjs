import fs from 'node:fs';

export const themeScript = `<script>${fs.readFileSync(new URL('./theme.js', import.meta.url), 'utf8')}</script>`;

const modes = [
  ['system', 'System', 'Sistema', '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/>'],
  ['light', 'Light', 'Claro', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'],
  ['dark', 'Dark', 'Oscuro', '<path d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/>']
];

export function themeSwitch(lang) {
  const es = lang === 'es';
  return `<div class="theme-switch" role="radiogroup" aria-label="${es ? 'Tema' : 'Theme'}">
    ${modes.map(([mode, english, spanish, icon]) => {
      const label = es ? spanish : english;
      return `<label title="${label}">
        <input type="radio" name="theme" value="${mode}" aria-label="${label}" autocomplete="off"${mode === 'system' ? ' checked' : ''}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>
      </label>`;
    }).join('')}
  </div>`;
}
