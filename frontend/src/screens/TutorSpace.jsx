import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { GRADES, gradeName } from '../lib/catalog.js';
import { fdate } from '../lib/format.js';
import { t, tf, LQ, RQ } from '../lib/i18n.js';
import { useAuth, useToast } from '../context/App.jsx';
import { ConfirmButton } from '../components/ui.jsx';
import { Stars } from '../components/Stars.jsx';
import { DIR_SUBJECTS, MODE_LABEL } from './Directory.jsx';

const EMPTY = { bio: '', subjects: [], levels: [], city: '', modes: [], price: '', years: '', diploma: '', charter: false };
const toggle = (arr, v) => (arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);
const CRIT = {
  bio: t('Une présentation d’au moins 30 lettres'), subjects: t('Au moins une matière'), levels: t('Au moins une classe'), city: t('Votre ville'),
  modes: t('Au moins un lieu de cours'), diploma: t('Votre diplôme ou votre parcours'), years: t('Vos années d’expérience'), charter: t('L’acceptation de la charte')
};

function Chips({ list, value, onChange, label, id }) {
  return (
    <div className="chips" role="group" aria-label={label} id={id}>
      {list.map(([k, name]) => <button key={k} type="button" className={'chip' + (value.includes(k) ? ' on' : '')} data-a="chip" data-v={k} aria-pressed={value.includes(k)} onClick={() => onChange(toggle(value, k))}>{name}</button>)}
    </div>
  );
}

function Inbox({ onChange }) {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [reply, setReply] = useState({});
  const load = () => api('GET', '/requests').then(r => setList(r.requests), () => setList([]));
  useEffect(() => { load(); }, []);
  async function answer(r, decision) {
    try { await api('POST', '/requests/' + r.id + '/answer', { decision, reply: reply[r.id] || '' }); toast(decision === 'accept' ? t('Demande acceptée : vous pouvez écrire au parent dans Messages.') : t('Demande refusée.')); load(); onChange(); } catch (e) { toast(e.message); }
  }
  if (list === null) return null;
  return (
    <div className="card" id="inbox"><h2>{t('Demandes des parents')}</h2>
      {!list.length ? <p className="sub">{t('Aucune demande pour le moment. Elles apparaissent ici quand votre profil est publié dans l’annuaire.')}</p> : list.map(r => (
        <div className="req" key={r.id}>
          <div className="rvh"><b>{r.parent ? r.parent.name : ''}</b><small>{fdate(r.at)}{r.child ? ' · ' + r.child : ''}{r.grade ? ' · ' + gradeName(r.grade) : ''}{r.subject ? ' · ' + t(r.subject) : ''}{r.mode ? ' · ' + MODE_LABEL[r.mode] : ''}</small></div>
          <p style={{ whiteSpace: 'pre-wrap' }}>{r.message}</p>
          {r.status === 'new' ? (
            <>
              <div className="field"><label htmlFor={'rp-' + r.id}>{t('Votre réponse (facultatif)')}</label><input className="in" id={'rp-' + r.id} maxLength={400} value={reply[r.id] || ''} onChange={e => setReply({ ...reply, [r.id]: e.target.value })} placeholder={t('Jours et horaires possibles…')} /></div>
              <div className="btnrow"><button className="btn" data-a="req-accept" onClick={() => answer(r, 'accept')}>{t('Accepter')}</button><button className="btn ghost" data-a="req-decline" onClick={() => answer(r, 'decline')}>{t('Refuser')}</button></div>
            </>
          ) : <p className="sub">{r.status === 'accepted' ? t('Vous avez accepté cette demande.') : t('Vous avez refusé cette demande.')}{r.reply ? ' ' + LQ + r.reply + RQ : ''}</p>}
        </div>
      ))}
    </div>
  );
}

export default function TutorSpace() {
  const toast = useToast();
  const { refreshMe, refreshUnread } = useAuth();
  const [d, setD] = useState(null);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const load = () => api('GET', '/tutor/profile').then(r => {
    setD(r);
    if (r.profile) setF({ bio: r.profile.bio || '', subjects: r.profile.subjects || [], levels: r.profile.levels || [], city: r.profile.city || '', modes: r.profile.modes || [], price: r.profile.price === null || r.profile.price === undefined ? '' : String(r.profile.price), years: r.profile.years === null || r.profile.years === undefined ? '' : String(r.profile.years), diploma: r.profile.diploma || '', charter: !!r.profile.charter });
  }, e => toast(e.message));
  useEffect(() => { load(); }, []);
  const set = (k, v) => setF(o => ({ ...o, [k]: v }));
  if (!d) return <><h1>{t('Mon profil public')}</h1><div className="card"><p className="sub">{t('Chargement…')}</p></div></>;
  const p = d.profile, status = p ? p.listing : 'none';
  const body = () => ({ ...f, price: f.price === '' ? null : +f.price, years: f.years === '' ? null : +f.years });
  async function save(quiet) {
    setBusy(true);
    try { const r = await api('PUT', '/tutor/profile', body()); setD({ ...d, profile: r.profile, missing: r.missing }); if (!quiet) toast(t('Profil enregistré.')); return true; } catch (e) { toast(e.message); return false; } finally { setBusy(false); }
  }
  async function apply() {
    if (!(await save(true))) return;
    setBusy(true);
    try { await api('POST', '/tutor/apply'); toast(t('Candidature envoyée à l’équipe.')); await load(); refreshMe(); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  const missing = [];
  if (f.bio.trim().length < 30) missing.push('bio');
  if (!f.subjects.length) missing.push('subjects');
  if (!f.levels.length) missing.push('levels');
  if (!f.city.trim()) missing.push('city');
  if (!f.modes.length) missing.push('modes');
  if (!f.diploma.trim()) missing.push('diploma');
  if (f.years === '') missing.push('years');
  if (!f.charter) missing.push('charter');
  return (
    <>
      <h1>{t('Mon profil public')}</h1>
      <div className="card" id="listing">
        <h2>{status === 'approved' ? t('Votre profil est publié') : status === 'pending' ? t('Candidature en cours d’examen') : status === 'rejected' ? t('Candidature refusée') : t('Être recommandé aux parents')}</h2>
        <p className="sub">
          {status === 'approved' ? t('Les parents peuvent vous trouver dans l’annuaire et vous envoyer des demandes.')
            : status === 'pending' ? t('L’équipe examine votre profil. Vous recevrez un e-mail avec sa décision.')
            : status === 'rejected' ? t('L’équipe n’a pas pu publier votre profil pour le moment. Corrigez-le puis redemandez la validation.')
            : t('Vous avez déjà un élève à suivre ? Aucune validation n’est nécessaire : ajoutez-le avec son matricule. La validation par l’équipe sert seulement à apparaître dans l’annuaire et à être recommandé.')}
        </p>
        {status === 'rejected' && p.reason ? <p className="note warn" id="reason">{t('Motif de l’équipe : ')}{p.reason}</p> : null}
        <div className="row2"><span>{d.rating.n ? <Stars value={d.rating.avg} n={d.rating.n} /> : <small>{t('Pas encore d’avis')}</small>}</span><small>{d.students === 1 ? t('1 élève suivi') : tf('{0} élèves suivis', d.students)}</small></div>
      </div>
      <div className="card"><h2>{t('Informations du profil')}</h2>
        <div className="field"><label htmlFor="pf-bio">{t('Présentation')}</label><textarea className="in" id="pf-bio" rows={4} maxLength={600} value={f.bio} onChange={e => set('bio', e.target.value)} placeholder={t('Votre méthode, vos résultats, les élèves que vous aidez…')} /></div>
        <div className="field"><label>{t('Matières enseignées')}</label><Chips id="pf-sub" label={t('Matières enseignées')} list={DIR_SUBJECTS.map(x => [x, t(x)])} value={f.subjects} onChange={v => set('subjects', v)} /></div>
        <div className="field"><label>{t('Classes')}</label><Chips id="pf-lv" label={t('Classes')} list={GRADES.map(g => [g.id, gradeName(g.id)])} value={f.levels} onChange={v => set('levels', v)} /></div>
        <div className="grid2">
          <div className="field"><label htmlFor="pf-city">{t('Ville')}</label><input className="in" id="pf-city" maxLength={60} value={f.city} onChange={e => set('city', e.target.value)} /></div>
          <div className="field"><label htmlFor="pf-years">{t('Années d’expérience')}</label><input className="in" id="pf-years" type="number" inputMode="numeric" min="0" max="60" value={f.years} onChange={e => set('years', e.target.value)} /></div>
        </div>
        <div className="field"><label>{t('Lieu des cours')}</label><Chips id="pf-mode" label={t('Lieu des cours')} list={[['home', t('À domicile')], ['online', t('En ligne')]]} value={f.modes} onChange={v => set('modes', v)} /></div>
        <div className="field"><label htmlFor="pf-price">{t('Tarif par heure en FCFA (facultatif)')}</label><input className="in" id="pf-price" type="number" inputMode="numeric" min="0" max="200000" value={f.price} onChange={e => set('price', e.target.value)} /></div>
        <div className="field"><label htmlFor="pf-dip">{t('Diplôme ou parcours')}</label><input className="in" id="pf-dip" maxLength={120} value={f.diploma} onChange={e => set('diploma', e.target.value)} placeholder={t('Ex. : Licence de mathématiques, enseignant au collège')} /></div>
        <label className="check" htmlFor="pf-ch"><input type="checkbox" id="pf-ch" checked={f.charter} onChange={e => set('charter', e.target.checked)} /><span>{t('Je m’engage à donner des informations exactes, à respecter les élèves et leurs familles, à convenir clairement des tarifs avec les parents, à rédiger moi-même mes sujets et mes corrections sans les confier à une IA, et à signaler tout problème à l’équipe.')}</span></label>
        <button className="btn block" data-a="profile-save" disabled={busy} onClick={() => save(false)}>{t('Enregistrer le profil')}</button>
      </div>
      {status === 'none' || status === 'rejected' ? (
        <div className="card" id="criteria"><h2>{t('Critères de l’équipe')}</h2>
          <ul className="crit">{Object.keys(CRIT).map(k => <li key={k} className={missing.includes(k) ? '' : 'ok'}><span aria-hidden="true">{missing.includes(k) ? '○' : '●'}</span> {CRIT[k]}<span className="vh">{missing.includes(k) ? t(' : à compléter') : t(' : fait')}</span></li>)}</ul>
          <button className="btn big block" data-a="apply" disabled={busy || missing.length > 0} onClick={apply}>{t('Demander la validation')}</button>
        </div>
      ) : (
        <div className="card"><ConfirmButton label={status === 'pending' ? t('Retirer ma candidature') : t('Retirer mon profil de l’annuaire')} confirmLabel={t('Confirmer')} data-a="unlist" onConfirm={async () => { try { await api('DELETE', '/tutor/apply'); toast(t('Profil retiré de l’annuaire.')); load(); refreshMe(); } catch (e) { toast(e.message); } }} /></div>
      )}
      <Inbox onChange={refreshUnread} />
    </>
  );
}
