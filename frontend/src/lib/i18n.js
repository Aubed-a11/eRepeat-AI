/* Langues de l'interface : français (par défaut au Bénin) et anglais.
   Le texte source de l'application est en français ; en anglais, t() cherche la traduction dans lib/en.js
   (clé = texte français sans les espaces de début et de fin) et renvoie le texte tel quel s'il n'en existe pas.
   Changer de langue recharge la page : tout, y compris les constantes de modules, est alors recalculé dans la bonne langue. */
import { EN } from './en.js';

const KEY = 'erepeat_lang';
function detect() {
  try { const v = localStorage.getItem(KEY); if (v === 'fr' || v === 'en') return v; } catch (e) { /* stockage indisponible */ }
  const n = String((typeof navigator !== 'undefined' && navigator.language) || 'fr').toLowerCase();
  return n.startsWith('en') ? 'en' : 'fr';
}
const LANG = detect();
if (typeof document !== 'undefined') document.documentElement.lang = LANG;

export const LANGS = [['fr', 'Français'], ['en', 'English']];
export const getLang = () => LANG;
export const isEn = LANG === 'en';
export const LQ = isEn ? '“' : '« ';
export const RQ = isEn ? '”' : ' »';
export const COL = isEn ? ': ' : ' : ';
export const plural = (n, one, many) => (n > 1 ? many : one);
export function setLang(l) {
  if (l !== 'fr' && l !== 'en') return;
  try { localStorage.setItem(KEY, l); } catch (e) { /* stockage indisponible */ }
  location.reload();
}

/* Textes composés par le code à partir d'un nom du catalogue : « Autre sujet (Mathématiques) ». */
function pat(k) {
  const m = /^Autre sujet \((.+)\)$/.exec(k);
  if (m) return 'Other topic (' + (EN[m[1]] || m[1]) + ')';
  return undefined;
}

/* Traduit un texte français. Les espaces autour du texte sont conservés. */
export function t(s) {
  if (LANG !== 'en' || typeof s !== 'string') return s;
  const k = s.trim();
  if (!k) return s;
  let v = EN[k];
  if (v === undefined) { v = pat(k); if (v === undefined) return s; }
  const i = s.indexOf(k);
  return s.slice(0, i) + v + s.slice(i + k.length);
}

/* Texte à trous : le modèle français contient {0}, {1}… ; en anglais, le modèle traduit remplace le modèle français.
   Les valeurs textuelles (noms de sujets, de classes…) sont traduites à leur tour. */
export function tf(tpl, ...a) {
  return t(tpl).replace(/\{(\d+)\}/g, (m, i) => { const v = a[+i]; return typeof v === 'string' ? t(v) : v; });
}
