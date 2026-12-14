import { t, getLang } from './i18n.js';
const LOC = getLang() === 'en' ? 'en-GB' : 'fr-FR';
export const fdate = x => new Date(x).toLocaleDateString(LOC);
export const ftime = x => new Date(x).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
export const ago = x => {
  if (!x) return t('aucune activité');
  const d = Math.floor((Date.now() - x) / 864e5);
  return d <= 0 ? t('aujourd’hui') : d === 1 ? t('hier') : (getLang() === 'en' ? d + ' days ago' : 'il y a ' + d + ' jours');
};
export const ROLE_LABEL = { student: t('Élève'), parent: t('Parent'), tutor: t('Répétiteur') };
export const maskEmail = e => { const [u, d] = String(e).split('@'); return (u || '').slice(0, 2) + '***@' + (d || ''); };
