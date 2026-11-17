import React, { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { SURVEYS, SURVEY_KINDS, allQuestions } from '../lib/survey.js';
import { LegalLinks } from './Legal.jsx';

/* Enquête publique : sans compte, sans nom. Les contacts vont dans une liste d'attente séparée. */
export function SurveyHub() {
  const nav = useNavigate();
  return (
    <div className="survey" data-page="survey-hub">
      <h1>Enquête eRepeat AI</h1>
      <p className="sub">Aidez-nous à construire une plateforme utile pour la répétition à domicile au Bénin. Choisissez le questionnaire qui vous correspond : 5 à 7 minutes, sans nom.</p>
      {SURVEY_KINDS.map(k => (
        <button key={k} className="card survey-pick" data-a="survey-pick" data-v={k} onClick={() => nav('/enquete/' + k)}><b>{SURVEYS[k].label}</b><small>{SURVEYS[k].title} · {SURVEYS[k].time}</small></button>
      ))}
      <LegalLinks />
    </div>
  );
}

function Question({ q, n, value, onChange, bad }) {
  const set = v => onChange(q.id, v);
  const arr = Array.isArray(value) ? value : [];
  return (
    <div className={'card sq' + (bad ? ' bad' : '')} id={'sq-' + q.id} data-q={q.id}>
      <label className="sqlabel" htmlFor={q.type === 'select' || q.type === 'text' || q.type === 'para' ? 'f-' + q.id : undefined}><span className="sqn">{n}.</span> {q.label}{q.opt ? <small> (facultative)</small> : null}</label>
      {q.type === 'one' ? q.options.map(o => <label className="check" key={o}><input type="radio" name={q.id} checked={value === o} onChange={() => set(o)} /><span>{o}</span></label>) : null}
      {q.type === 'multi' ? q.options.map(o => <label className="check" key={o}><input type="checkbox" checked={arr.includes(o)} onChange={e => set(e.target.checked ? (q.max && arr.length >= q.max ? arr : [...arr, o]) : arr.filter(x => x !== o))} /><span>{o}</span></label>) : null}
      {q.type === 'multi' && q.max ? <small className="note">{arr.length} sur {q.max} au maximum</small> : null}
      {q.type === 'select' ? <select className="in" id={'f-' + q.id} value={value || ''} onChange={e => set(e.target.value)}><option value="">Choisir…</option>{q.options.map(o => <option key={o} value={o}>{o}</option>)}</select> : null}
      {q.type === 'text' ? <input className="in" id={'f-' + q.id} maxLength={200} value={value || ''} onChange={e => set(e.target.value)} /> : null}
      {q.type === 'para' ? <textarea className="in" id={'f-' + q.id} rows={4} maxLength={1000} value={value || ''} onChange={e => set(e.target.value)} /> : null}
      {q.type === 'grid' ? q.rows.map(r => (
        <div className="grow2" key={r} role="group" aria-label={r}>
          <b>{r}</b>
          <div className="chips">{q.cols.map(c => <button key={c} type="button" className={'chip' + ((value || {})[r] === c ? ' on' : '')} aria-pressed={(value || {})[r] === c} onClick={() => set({ ...(value || {}), [r]: c })}>{c}</button>)}</div>
        </div>
      )) : null}
    </div>
  );
}

const missing = (q, v) => {
  if (q.opt) return false;
  if (q.type === 'multi') return !(Array.isArray(v) && v.length);
  if (q.type === 'grid') return !(v && q.rows.every(r => v[r]));
  return !(typeof v === 'string' && v.trim());
};

function Waitlist({ kind }) {
  const [contact, setContact] = useState('');
  const [ok, setOk] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    if (busy) return; setErr(''); setBusy(true);
    try { await api('POST', '/waitlist', { kind, contact, consent: ok }); setDone(true); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  if (kind === 'student') return <div className="card"><h2>Être prévenu du lancement</h2><p>Demande à un parent de laisser son contact dans le questionnaire des parents. On ne demande aucun contact aux élèves.</p></div>;
  if (done) return <div className="card" id="wl-ok"><h2>C’est noté</h2><p>Nous vous préviendrons du lancement, et seulement pour cela.</p></div>;
  return (
    <div className="card" id="waitlist"><h2>Être prévenu du lancement (facultatif)</h2>
      <p className="sub">Ce contact est enregistré à part : il n’est jamais relié à vos réponses.</p>
      <div className="field"><label htmlFor="wl-contact">Adresse e-mail ou numéro WhatsApp</label><input className="in" id="wl-contact" maxLength={80} value={contact} onChange={e => setContact(e.target.value)} /></div>
      <label className="check"><input type="checkbox" id="wl-ok" checked={ok} onChange={e => setOk(e.target.checked)} /><span>J’accepte d’être contacté pour le lancement uniquement.</span></label>
      <div id="au-err" className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
      <button className="btn block" data-a="wl-send" disabled={busy} onClick={send}>Me prévenir</button>
    </div>
  );
}

export function Survey() {
  const { kind } = useParams();
  const S = SURVEYS[kind];
  const nav = useNavigate();
  const [a, setA] = useState({});
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState('');
  const [bad, setBad] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (!S) return <Navigate to="/enquete" replace />;
  const qs = allQuestions(kind), gate = S.gate, screened = a[gate.q] === gate.end;
  const set = (id, v) => { setA(x => ({ ...x, [id]: v })); setBad(''); setErr(''); };
  async function send() {
    if (busy) return;
    if (!consent) { setErr(S.minor ? 'Coche la case : tu as 18 ans ou plus, ou un parent est d’accord.' : 'Coche la case pour participer.'); document.getElementById('consent-box')?.scrollIntoView({ block: 'center' }); return; }
    const todo = screened ? qs.filter(q => q.id === gate.q) : qs;
    const first = todo.find(q => missing(q, a[q.id]));
    if (first) { setBad(first.id); setErr('Il manque une réponse (question ' + (qs.indexOf(first) + 1) + ').'); document.getElementById('sq-' + first.id)?.scrollIntoView({ block: 'center' }); return; }
    const answers = {}; todo.forEach(q => { if (a[q.id] !== undefined && a[q.id] !== '') answers[q.id] = a[q.id]; });
    setBusy(true); setErr('');
    try { await api('POST', '/survey/' + kind, { consent: true, screened, answers }); setSent(true); window.scrollTo(0, 0); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  if (sent) return <div className="survey" data-page="survey-done"><h1>Merci !</h1><div className="card" id="survey-ok"><p>{screened ? 'Cette enquête s’adresse surtout aux personnes qui ont déjà eu un répétiteur. Merci d’avoir répondu quand même.' : 'Vos réponses sont enregistrées. Elles nous aident à construire une plateforme vraiment utile.'}</p></div>{screened ? null : <Waitlist kind={kind} />}<button className="btn ghost block" data-a="survey-other" onClick={() => nav('/enquete')}>Voir les autres questionnaires</button></div>;
  return (
    <div className="survey" data-page={'survey-' + kind}>
      <h1>{S.title}</h1>
      <p className="note">Durée : {S.time}. Participation libre, sans nom.</p>
      <div className="card">{S.intro.map((p, i) => <p key={i}>{p}</p>)}
        <p className="note">Les réponses servent uniquement à améliorer le projet. Elles sont enregistrées sur le serveur d’eRepeat AI, ne sont ni vendues ni publiées avec votre identité. Voir la page Confidentialité.</p>
        <label className="check" id="consent-box"><input type="checkbox" id="sv-consent" checked={consent} onChange={e => { setConsent(e.target.checked); setErr(''); }} /><span>{S.minor ? 'J’ai 18 ans ou plus, ou un parent est d’accord pour que je réponde. J’accepte que mes réponses servent à améliorer le projet.' : 'J’accepte de participer et que mes réponses servent à améliorer le projet.'}</span></label>
      </div>
      {S.sections.map((s, si) => {
        const idx = id => qs.findIndex(q => q.id === id) + 1;
        if (screened && si > 0) return null;
        return (
          <section key={s.title}>
            <h2 className="sqsec">{s.title}</h2>
            {s.note ? <p className="note">{s.note}</p> : null}
            {s.qs.filter(q => !screened || q.id === gate.q).map(q => <Question key={q.id} q={q} n={idx(q.id)} value={a[q.id]} onChange={set} bad={bad === q.id} />)}
          </section>
        );
      })}
      {screened ? <p className="note">Cette enquête s’adresse aux personnes qui ont déjà eu un répétiteur. Vous pouvez envoyer cette réponse : elle nous est utile aussi.</p> : null}
      <div id="au-err" className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
      <button className="btn big block" data-a="survey-send" disabled={busy} onClick={send}>Envoyer mes réponses</button>
      <LegalLinks />
    </div>
  );
}
