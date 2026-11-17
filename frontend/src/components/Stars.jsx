import React from 'react';
import { isEn, t, tf } from '../lib/i18n.js';

const num = v => (isEn ? String(v) : String(v).replace('.', ','));
export const reviewsLabel = n => (n === 1 ? t('1 avis') : tf('{0} avis', n));

/* Étoiles en lecture seule : value de 0 à 5 (arrondi à l'étoile). */
export function Stars({ value, n, showText = true }) {
  const v = value === null || value === undefined ? 0 : Math.round(value);
  const label = value === null || value === undefined ? t('Pas encore d’avis') : tf('{0} sur 5, {1}', num(value), reviewsLabel(n));
  return (
    <span className="stars" role="img" aria-label={label}>
      <span className="starrow" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= v ? 'on' : ''}>★</i>)}</span>
      {showText ? <small>{value === null || value === undefined ? t('Pas encore d’avis') : num(value) + ' · ' + reviewsLabel(n)}</small> : null}
    </span>
  );
}

/* Choix d'une note : cinq boutons, accessibles au clavier et au lecteur d'écran. */
export function StarInput({ value, onChange }) {
  return (
    <div className="starinput" role="radiogroup" aria-label={t('Ta note')}>
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button" role="radio" aria-checked={value === i} data-a="star" data-v={i} className={i <= value ? 'on' : ''}
          aria-label={i === 1 ? t('1 étoile') : tf('{0} étoiles', i)} onClick={() => onChange(i)}>★</button>
      ))}
    </div>
  );
}
