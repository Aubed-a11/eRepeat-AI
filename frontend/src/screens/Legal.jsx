import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { isEn, t } from '../lib/i18n.js';
import { LEGAL, LEGAL_DATE } from '../lib/legal.js';
import { useAuth } from '../context/App.jsx';

/* Pages publiques : accessibles avec ou sans compte. */
function Back() {
  const nav = useNavigate(), { user } = useAuth();
  return <button className="backlink" data-a="legal-back" onClick={() => nav(user ? '/profil' : '/bienvenue')}>{user ? t('Profil') : t('Accueil')}</button>;
}

function LegalPage({ kind, title }) {
  const secs = LEGAL[kind][isEn ? 'en' : 'fr'];
  const nav = useNavigate();
  return (
    <div className="legal" data-page={kind}>
      <Back />
      <h1>{title}</h1>
      <p className="note">{isEn ? 'Version of ' : 'Version du '}{LEGAL_DATE}</p>
      {secs.map(([h, ps]) => (
        <section className="card" key={h}><h2 translate="no">{h}</h2>{ps.map((p, i) => <p key={i} translate="no">{p}</p>)}</section>
      ))}
      <button className="btn ghost block" data-a="legal-contact" onClick={() => nav('/contact')}>{t('Nous écrire')}</button>
    </div>
  );
}
export const Privacy = () => <LegalPage kind="privacy" title={t('Confidentialité')} />;
export const Terms = () => <LegalPage kind="terms" title={t('Conditions d’utilisation')} />;
export const AiUse = () => <LegalPage kind="aiuse" title={t('Bon usage de l’IA')} />;

const KINDS = [['parent', t('Un parent')], ['tutor', t('Un répétiteur')], ['other', t('Autre')]];

export function Contact() {
  const { user } = useAuth();
  const [f, setF] = useState(() => ({ kind: user ? (user.role === 'parent' ? 'parent' : user.role === 'tutor' ? 'tutor' : 'other') : 'other', name: user ? user.name : '', email: user ? user.email : '', phone: '', message: '' }));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  async function send() {
    if (busy) return; setErr(''); setBusy(true);
    try { await api('POST', '/contact', f); setSent(true); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  if (sent) return <><Back /><h1>{t('Nous écrire')}</h1><div className="card" id="contact-ok"><h2>{t('Message envoyé')}</h2><p>{t('Merci. L’équipe eRepeat AI vous répondra à l’adresse e-mail indiquée.')}</p></div></>;
  return (
    <>
      <Back />
      <h1>{t('Nous écrire')}</h1>
      <p className="sub">{t('Parent, répétiteur ou simple question : écrivez à l’équipe eRepeat AI. Nous répondons par e-mail.')}</p>
      <p className="sub">{t('Vous pouvez aussi écrire directement à')} <a href="mailto:contact@e-repeat-ai.com" translate="no">contact@e-repeat-ai.com</a>.</p>
      <div className="card">
        <div className="field"><label id="ct-kind">{t('Vous êtes')}</label>
          <div className="chips" role="group" aria-labelledby="ct-kind">{KINDS.map(([k, n]) => <button key={k} type="button" className={'chip' + (f.kind === k ? ' on' : '')} data-a="ct-kind" data-v={k} aria-pressed={f.kind === k} onClick={() => setF(x => ({ ...x, kind: k }))}>{n}</button>)}</div>
        </div>
        <div className="field"><label htmlFor="ct-name">{t('Votre nom')}</label><input className="in" id="ct-name" maxLength={60} autoComplete="name" value={f.name} onChange={set('name')} /></div>
        <div className="field"><label htmlFor="ct-email">{t('Adresse e-mail')}</label><input className="in" id="ct-email" type="email" autoComplete="email" inputMode="email" value={f.email} onChange={set('email')} /></div>
        <div className="field"><label htmlFor="ct-phone">{t('Téléphone (facultatif)')}</label><input className="in" id="ct-phone" type="tel" autoComplete="tel" maxLength={30} value={f.phone} onChange={set('phone')} /></div>
        <div className="field"><label htmlFor="ct-message">{t('Votre message')}</label><textarea className="in" id="ct-message" rows={5} maxLength={1000} value={f.message} onChange={set('message')} /></div>
        <div id="au-err" className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
        <button className="btn block" data-a="contact-send" disabled={busy} onClick={send}>{t('Envoyer le message')}</button>
        <p className="note">{t('Ces informations servent uniquement à vous répondre. Voir la page Confidentialité.')}</p>
      </div>
    </>
  );
}

/* Liens vers les pages légales, à placer en bas d'un écran. */
export function LegalLinks() {
  const nav = useNavigate();
  return (
    <p className="legalinks">
      <button type="button" className="backlink" data-a="go" data-v="privacy" onClick={() => nav('/confidentialite')}>{t('Confidentialité')}</button>
      <button type="button" className="backlink" data-a="go" data-v="terms" onClick={() => nav('/conditions')}>{t('Conditions')}</button>
      <button type="button" className="backlink" data-a="go" data-v="aiuse" onClick={() => nav('/bon-usage-ia')}>{t('Bon usage de l’IA')}</button>
      <button type="button" className="backlink" data-a="go" data-v="contact" onClick={() => nav('/contact')}>{t('Nous écrire')}</button>
    </p>
  );
}
