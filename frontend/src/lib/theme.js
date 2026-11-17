/* Thème : automatique (suit l'appareil), clair ou sombre. Le choix est gardé sur l'appareil.
   data-theme sur <html> vaut toujours "light" ou "dark" ; le même calcul est fait dans index.html avant l'affichage, pour éviter un flash. */
const KEY = 'erepeat_theme';
export const THEMES = [['auto', 'Automatique'], ['light', 'Clair'], ['dark', 'Sombre']];
export function getPref() {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark') return v; } catch (e) { /* stockage indisponible */ }
  return 'auto';
}
const mq = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : { matches: false });
export const resolve = pref => (pref === 'dark' || (pref === 'auto' && mq().matches) ? 'dark' : 'light');
export function applyTheme() {
  const th = resolve(getPref());
  document.documentElement.setAttribute('data-theme', th);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', th === 'dark' ? '#0b1226' : '#0c51dd');
  return th;
}
export function setPref(p) {
  try { if (p === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch (e) { /* stockage indisponible */ }
  return applyTheme();
}
export function watchSystem() {
  const q = mq();
  if (q.addEventListener) q.addEventListener('change', () => { if (getPref() === 'auto') applyTheme(); });
}
