import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { gradeName } from '../lib/catalog.js';
import { fdate } from '../lib/format.js';
import { t, tf } from '../lib/i18n.js';
import { useToast } from '../context/App.jsx';
import { Stars } from '../components/Stars.jsx';
import { MODE_LABEL, priceText, yearsText } from './Directory.jsx';
import { SURVEYS, SURVEY_KINDS, allQuestions } from '../lib/survey.js';

const FILTERS = [['pending', t('À examiner')], ['approved', t('Publiés')], ['rejected', t('Refusés')]];
const KIND = { parent: t('Parent'), tutor: t('Répétiteur'), other: t('Autre') };

function Contacts() {
  const toast = useToast();
  const [st, setSt] = useState('new');
  const [d, setD] = useState(null);
  const load = s => api('GET', '/admin/contacts?status=' + s).then(setD, e => toast(e.message));
  useEffect(() => { setD(null); load(st); }, [st]);
  async function mark(c, status) { try { await api('POST', '/admin/contacts/' + c.id + '/status', { status }); load(st); } catch (e) { toast(e.message); } }
  return (
    <>
      <div className="chips" role="group" aria-label={t('Statut')}>
        {[['new', t('Nouveaux')], ['done', t('Traités')]].map(([k, n]) => <button key={k} className={'chip' + (st === k ? ' on' : '')} data-a="contact-filter" data-v={k} aria-pressed={st === k} onClick={() => setSt(k)}>{n}{d ? ' (' + d.counts[k] + ')' : ''}</button>)}
      </div>
      {d === null ? <div className="card"><p className="sub">{t('Chargement…')}</p></div>
        : !d.contacts.length ? <div className="card" id="contacts-empty"><p>{t('Aucun message dans cette liste.')}</p></div>
        : d.contacts.map(c => (
          <div className="card contact" key={c.id} data-id={c.id}>
            <div className="kidhead"><span className="ic">{c.name.charAt(0).toUpperCase()}</span><div><b>{c.name}</b><small>{KIND[c.kind]} · {fdate(c.at)}</small><small><a href={'mailto:' + c.email}>{c.email}</a>{c.phone ? ' · ' + c.phone : ''}</small></div></div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{c.message}</p>
            <button className="btn ghost sm" data-a="contact-mark" onClick={() => mark(c, c.status === 'new' ? 'done' : 'new')}>{c.status === 'new' ? t('Marquer comme traité') : t('Remettre dans les nouveaux')}</button>
          </div>
        ))}
    </>
  );
}

function Application({ a, onDecide }) {
  const toast = useToast();
  const p = a.profile;
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  async function decide(decision) {
    if (decision === 'reject' && reason.trim().length < 5) { toast(t('Explique ta décision au répétiteur (5 lettres au moins).')); return; }
    setBusy(true);
    try { await api('POST', '/admin/applications/' + a.id + '/decide', { decision, reason }); toast(decision === 'approve' ? t('Profil publié.') : t('Candidature refusée.')); onDecide(); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <div className="card app" data-id={a.id}>
      <div className="kidhead"><span className="ic">{a.name.charAt(0).toUpperCase()}</span><div><b>{a.name}</b><small>{a.email} · {a.matricule}</small><small>{tf('Inscrit le {0} · {1} élève(s) suivi(s)', fdate(a.since), a.students)}</small></div></div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{p.bio}</p>
      <p className="tline"><b>{t('Matières')}</b> {(p.subjects || []).map(x => t(x)).join(', ')}</p>
      <p className="tline"><b>{t('Classes')}</b> {(p.levels || []).map(gradeName).join(', ')}</p>
      <p className="tline"><b>{t('Ville')}</b> {p.city} · {(p.modes || []).map(m => MODE_LABEL[m]).join(', ')} · {priceText(p.price)}</p>
      <p className="tline"><b>{t('Parcours')}</b> {p.diploma}{p.years !== null && p.years !== undefined ? ' · ' + yearsText(p.years) : ''}</p>
      {a.rating.n ? <Stars value={a.rating.avg} n={a.rating.n} /> : null}
      {p.listing === 'rejected' && p.reason ? <p className="note warn">{t('Motif donné : ')}{p.reason}</p> : null}
      <div className="field" style={{ marginTop: 10 }}><label htmlFor={'ar-' + a.id}>{t('Motif (obligatoire pour un refus)')}</label><input className="in" id={'ar-' + a.id} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} /></div>
      <div className="btnrow">
        {p.listing !== 'approved' ? <button className="btn" data-a="approve" disabled={busy} onClick={() => decide('approve')}>{t('Publier le profil')}</button> : null}
        {p.listing !== 'rejected' ? <button className="btn ghost" data-a="reject" disabled={busy} onClick={() => decide('reject')}>{p.listing === 'approved' ? t('Retirer de l’annuaire') : t('Refuser')}</button> : null}
      </div>
    </div>
  );
}

const csvCell = v => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
function download(name, rows) {
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(csvCell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const flat = v => (v === undefined ? '' : Array.isArray(v) ? v.join(' | ') : typeof v === 'object' ? Object.keys(v).map(k => k + ' : ' + v[k]).join(' | ') : v);

function Bars({ items, total }) {
  return items.map(([name, n]) => (
    <div className="barrow" key={name}><span className="barname">{name}</span><span className="bar"><i style={{ width: (total ? Math.round(100 * n / total) : 0) + '%' }} /></span><span className="barn">{n}{total ? ' · ' + Math.round(100 * n / total) + ' %' : ''}</span></div>
  ));
}

function QuestionResult({ q, n, responses }) {
  const got = responses.filter(r => r.answers[q.id] !== undefined), total = got.length;
  return (
    <div className="card qres" data-q={q.id}>
      <b>{n}. {q.label}</b><small className="note">{total} réponse(s)</small>
      {q.type === 'one' || q.type === 'select' ? <Bars total={total} items={q.options.map(o => [o, got.filter(r => r.answers[q.id] === o).length])} /> : null}
      {q.type === 'multi' ? <Bars total={total} items={q.options.map(o => [o, got.filter(r => (r.answers[q.id] || []).includes(o)).length])} /> : null}
      {q.type === 'grid' ? q.rows.map(row => (
        <div key={row} className="gridres"><small>{row}</small><Bars total={total} items={q.cols.map(c => [c, got.filter(r => (r.answers[q.id] || {})[row] === c).length])} /></div>
      )) : null}
      {q.type === 'text' || q.type === 'para' ? <ul className="open">{got.slice(0, 100).map((r, i) => <li key={i}>{r.answers[q.id]}</li>)}</ul> : null}
    </div>
  );
}

function SurveyAdmin() {
  const toast = useToast();
  const [kind, setKind] = useState('parent');
  const [d, setD] = useState(null);
  const [wl, setWl] = useState(null);
  const load = k => api('GET', '/admin/survey?kind=' + k).then(setD, e => toast(e.message));
  const loadWl = () => api('GET', '/admin/waitlist').then(x => setWl(x.waitlist), e => toast(e.message));
  useEffect(() => { setD(null); load(kind); }, [kind]);
  useEffect(() => { loadWl(); }, []);
  const S = SURVEYS[kind], qs = allQuestions(kind);
  const real = d ? d.responses.filter(r => !r.screened) : [];
  function exportCsv() {
    const rows = [['Date', 'Filtre (sans expérience)', ...qs.map((q, i) => (i + 1) + '. ' + q.label)]];
    d.responses.forEach(r => rows.push([new Date(r.at).toISOString().slice(0, 16).replace('T', ' '), r.screened ? 'oui' : 'non', ...qs.map(q => flat(r.answers[q.id]))]));
    download('enquete_' + kind + '.csv', rows);
  }
  async function drop(w) { try { await api('DELETE', '/admin/waitlist/' + w.id); loadWl(); } catch (e) { toast(e.message); } }
  const LBL = { parent: t('Parents'), student: t('Élèves'), tutor: t('Répétiteurs') };
  return (
    <>
      <p className="sub">Lien à partager : <b>/enquete</b> (page de choix), ou <b>/enquete/parent</b>, <b>/enquete/student</b>, <b>/enquete/tutor</b>. Les réponses sont anonymes.</p>
      <div className="chips" role="group" aria-label={t('Section')}>
        {SURVEY_KINDS.map(k => <button key={k} className={'chip' + (kind === k ? ' on' : '')} data-a="survey-kind" data-v={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{LBL[k]}{d ? ' (' + d.counts[k] + ')' : ''}</button>)}
      </div>
      {d === null ? <div className="card"><p className="sub">{t('Chargement…')}</p></div> : (
        <>
          <div className="card" id="survey-sum"><b>{S.title}</b>
            <p>{d.responses.length} réponse(s) au total, dont {real.length} de personnes avec une expérience et {d.responses.length - real.length} sans expérience (filtre).</p>
            {d.responses.length < 30 ? <p className="note">Moins de 30 réponses : ce sont des impressions, pas encore des tendances.</p> : null}
            <button className="btn ghost sm" data-a="survey-csv" disabled={!d.responses.length} onClick={exportCsv}>Télécharger en CSV (Excel)</button>
          </div>
          {real.length ? qs.map((q, i) => <QuestionResult key={q.id} q={q} n={i + 1} responses={q.id === S.gate.q ? d.responses : real} />) : <div className="card" id="survey-empty"><p>Aucune réponse pour le moment.</p></div>}
        </>
      )}
      <div className="card" id="wl-list"><h2>Liste d’attente (contacts pour le lancement)</h2>
        {wl === null ? <p className="sub">{t('Chargement…')}</p> : !wl.length ? <p>Aucun contact pour le moment.</p> : (
          <>
            {wl.map(w => <div className="row2" key={w.id} data-id={w.id}><div className="grow"><b>{w.contact}</b><small>{LBL[w.kind]} · {fdate(w.at)}</small></div><button className="btn ghost sm" data-a="wl-del" onClick={() => drop(w)}>Supprimer</button></div>)}
            <button className="btn ghost sm" data-a="wl-csv" onClick={() => download('liste_attente.csv', [['Date', 'Public', 'Contact'], ...wl.map(w => [new Date(w.at).toISOString().slice(0, 10), LBL[w.kind], w.contact])])}>Télécharger en CSV</button>
          </>
        )}
      </div>
    </>
  );
}

export default function Team() {
  const nav = useNavigate();
  const [tab, setTab] = useState('apps');
  const [st, setSt] = useState('pending');
  const [d, setD] = useState(null);
  const [denied, setDenied] = useState(false);
  const load = s => api('GET', '/admin/applications?status=' + s).then(setD, () => setDenied(true));
  useEffect(() => { setD(null); load(st); }, [st]);
  if (denied) return <><h1>{t('Espace Équipe')}</h1><div className="card"><p>{t('Réservé à l’équipe eRepeat AI.')}</p></div></>;
  return (
    <>
      <button className="backlink" data-a="team-back" onClick={() => nav('/accueil')}>{t('Accueil')}</button>
      <h1>{t('Espace Équipe')}</h1>
      <div className="chips" role="group" aria-label={t('Section')}>
        <button className={'chip' + (tab === 'apps' ? ' on' : '')} data-a="team-tab" data-v="apps" aria-pressed={tab === 'apps'} onClick={() => setTab('apps')}>{t('Répétiteurs')}</button>
        <button className={'chip' + (tab === 'contacts' ? ' on' : '')} data-a="team-tab" data-v="contacts" aria-pressed={tab === 'contacts'} onClick={() => setTab('contacts')}>{t('Messages reçus')}</button>
        <button className={'chip' + (tab === 'survey' ? ' on' : '')} data-a="team-tab" data-v="survey" aria-pressed={tab === 'survey'} onClick={() => setTab('survey')}>Enquête</button>
      </div>
      {tab === 'survey' ? <SurveyAdmin /> : tab === 'contacts' ? <Contacts /> : <>
      <p className="sub">{t('Examinez les candidatures des répétiteurs qui veulent figurer dans l’annuaire. Vérifiez la cohérence du profil, du diplôme et de la présentation avant de publier.')}</p>
      <div className="chips" role="group" aria-label={t('Statut')}>
        {FILTERS.map(([k, name]) => <button key={k} className={'chip' + (st === k ? ' on' : '')} data-a="team-filter" data-v={k} aria-pressed={st === k} onClick={() => { if (k === st) load(k); else setSt(k); }}>{name}{d ? ' (' + d.counts[k] + ')' : ''}</button>)}
      </div>
      {d === null ? <div className="card"><p className="sub">{t('Chargement…')}</p></div>
        : !d.applications.length ? <div className="card" id="team-empty"><p>{t('Aucune candidature dans cette liste.')}</p></div>
        : d.applications.map(a => <Application key={a.id} a={a} onDecide={() => load(st)} />)}
      </>}
    </>
  );
}
