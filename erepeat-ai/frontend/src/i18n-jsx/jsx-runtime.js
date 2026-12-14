/* Enveloppe du runtime JSX de React : en anglais, traduit le texte des éléments HTML (enfants et attributs placeholder, aria-label, title, alt).
   Le texte vient du dictionnaire de lib/en.js ; ce qui n'y figure pas reste inchangé. */
import * as R from 'react/jsx-runtime';
import { t, getLang } from '../lib/i18n.js';

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'label'];
export function tx(props) {
  if (getLang() !== 'en' || !props || props.translate === 'no') return props;
  let out = props;
  const c = props.children;
  if (typeof c === 'string') {
    const n = t(c);
    if (n !== c) out = { ...props, children: n };
  } else if (Array.isArray(c)) {
    let changed = false;
    const a = c.map(x => { if (typeof x === 'string') { const n = t(x); if (n !== x) { changed = true; return n; } } return x; });
    if (changed) out = { ...props, children: a };
  }
  for (const k of ATTRS) {
    if (typeof props[k] === 'string') {
      const n = t(props[k]);
      if (n !== props[k]) { if (out === props) out = { ...props }; out[k] = n; }
    }
  }
  return out;
}
export const Fragment = R.Fragment;
export const jsx = (type, props, key) => R.jsx(type, typeof type === 'string' ? tx(props) : props, key);
export const jsxs = (type, props, key) => R.jsxs(type, typeof type === 'string' ? tx(props) : props, key);
