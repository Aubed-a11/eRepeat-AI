import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { GRADES, gradeName } from '../lib/catalog.js';
import { fdate } from '../lib/format.js';
import { getLang, t, tf, LQ, RQ } from '../lib/i18n.js';
import { useAuth, useToast } from '../context/App.jsx';
import { ConfirmButton } from '../components/ui.jsx';
import { StarInput, Stars } from '../components/Stars.jsx';

export const DIR_SUBJECTS = ['Mathématiques', 'Français', 'Physique-Chimie', 'SVT', 'Anglais', 'Histoire-Géographie', 'Philosophie', 'Économie', 'Éducation scientifique et technologique', 'Éducation sociale', 'Enseignements techniques', 'Sciences physiques et SVT'];
export const MODE_LABEL = { home: t('À domicile'), online: t('En ligne') };
const money = n => new Intl.NumberFormat(getLang() === 'en' ? 'en-GB' : 'fr-FR').format(n);
export const priceText = p => (p === null || p === undefined ? t('Tarif à convenir') : money(p) + ' FCFA / h');
export const yearsText = y => (y === null || y === undefined ? '' : y === 0 ? t('Débutant') : y === 1 ? t('1 an d’expérience') : tf('{0} ans d’expérience', y));
const levelsText = l => (l || []).map(gradeName).join(', ');
const subjectsText = s => (s || []).map(x => t(x)).join(', ');
const REQ_STATUS = { new: [t('En attente'), 'todo'], accepted: [t('Acceptée'), 'ok'], declined: [t('Refusée'), 'late'] };

function TutorCard({ x, onOpen }) {
  return (
    <div className="card tcard">
      <div className="kidhead"><span className="ic">{x.name.charAt(0).toUpperCase()}</span>
        <div><b>{x.name}</b><Stars value={x.rating.avg} n={x.rating.n} /></div>
      </div>
      <p className="tline"><b>{t('Matières')}</b> {subjectsText(x.subjects)}</p>
      <p className="tline"><b>{t('Classes')}</b> {levelsText(x.levels)}</p>
      <p className="tline">{x.city} · {x.modes.map(m => MODE_LABEL[m]).join(', ')} · {priceText(x.price)}{x.years !== null && x.years !== undefined ? ' · ' + yearsText(x.years) : ''}</p>
      <button className="btn ghost block" data-a="tutor-open" data-id={x.id} onClick={() => onOpen(x.id)}>{t('Voir le profil')}</button>
    </div>
  );
}

function MyRequests({ list, reload }) {
  const toast = useToast();
  const nav = useNavigate();
  if (!list.length) return null;
  return (
    <div className="card"><h2>{t('Mes demandes')}</h2>
      {list.map(r => {
        const st = REQ_STATUS[r.status];
        return (
          <div className="row2" key={r.id}>
            <div className="grow"><b>{r.tutor ? r.tutor.name : ''}</b>
              <small>{fdate(r.at)}{r.child ? ' · ' + r.child : ''}{r.subject ? ' · ' + t(r.subject) : ''}</small>
              {r.reply ? <small>{LQ}{r.reply}{RQ}</small> : null}
            </div>
            <span className={'st ' + st[1]}>{st[0]}</span>
            {r.status === 'accepted' && r.tutor ? <button className="btn ghost sm" data-a="req-msg" onClick={() => nav('/messages/' + r.tutor.id)}>{t('Écrire')}</button> : null}
            <ConfirmButton label={t('Annuler')} confirmLabel={t('Confirmer')} data-a="req-del" onConfirm={async () => { try { await api('DELETE', '/requests/' + r.id); toast(t('Demande retirée.')); } catch (e) { toast(e.message); } reload(); }} />
          </div>
        );
      })}
    </div>
  );
}

export function Directory() {
  const nav = useNavigate();
  const [f, setF] = useState({ subject: '', grade: '', city: '', mode: '', q: '', sort: 'rating' });
  const [res, setRes] = useState(null);
  const [reqs, setReqs] = useState([]);
  const seq = useRef(0);
  const set = (k, v) => setF(o => ({ ...o, [k]: v }));
  const loadReqs = () => api('GET', '/requests').then(r => setReqs(r.requests), () => {});
  useEffect(() => { loadReqs(); }, []);
  useEffect(() => {
    const me = ++seq.current;
    const h = setTimeout(() => {
      const q = Object.keys(f).filter(k => f[k]).map(k => k + '=' + encodeURIComponent(f[k])).join('&');
      api('GET', '/tutors' + (q ? '?' + q : '')).then(r => { if (me === seq.current) setRes(r); }, () => { if (me === seq.current) setRes({ total: 0, tutors: [], error: true }); });
    }, f.q || f.city ? 300 : 0);
    return () => clearTimeout(h);
  }, [f]);
  return (
    <>
      <h1>{t('Trouver un répétiteur')}</h1>
      <p className="sub">{t('Les répétiteurs de cette liste ont été validés par l’équipe eRepeat AI. Choisissez selon la matière, la classe et la ville, lisez les avis des autres parents, puis envoyez une demande.')}</p>
      <MyRequests list={reqs} reload={loadReqs} />
      <div className="card">
        <div className="field"><label htmlFor="d-q">{t('Rechercher')}</label><input className="in" id="d-q" type="search" value={f.q} onChange={e => set('q', e.target.value)} placeholder={t('Nom, mot du profil…')} autoComplete="off" /></div>
        <div className="grid2">
          <div className="field"><label htmlFor="d-sub">{t('Matière')}</label>
            <select className="in" id="d-sub" value={f.subject} onChange={e => set('subject', e.target.value)}><option value="">{t('Toutes')}</option>{DIR_SUBJECTS.map(x => <option key={x} value={x}>{t(x)}</option>)}</select></div>
          <div className="field"><label htmlFor="d-gr">{t('Classe')}</label>
            <select className="in" id="d-gr" value={f.grade} onChange={e => set('grade', e.target.value)}><option value="">{t('Toutes')}</option>{GRADES.map(g => <option key={g.id} value={g.id}>{gradeName(g.id)}</option>)}</select></div>
          <div className="field"><label htmlFor="d-city">{t('Ville')}</label><input className="in" id="d-city" value={f.city} onChange={e => set('city', e.target.value)} placeholder="Cotonou" autoComplete="off" /></div>
          <div className="field"><label htmlFor="d-mode">{t('Lieu')}</label>
            <select className="in" id="d-mode" value={f.mode} onChange={e => set('mode', e.target.value)}><option value="">{t('Peu importe')}</option><option value="home">{t('À domicile')}</option><option value="online">{t('En ligne')}</option></select></div>
        </div>
        <div className="field"><label htmlFor="d-sort">{t('Trier par')}</label>
          <select className="in" id="d-sort" value={f.sort} onChange={e => set('sort', e.target.value)}><option value="rating">{t('Meilleures notes')}</option><option value="price">{t('Prix croissant')}</option><option value="experience">{t('Expérience')}</option></select></div>
      </div>
      {res === null ? <div className="card"><p className="sub">{t('Chargement…')}</p></div>
        : res.error ? <div className="card"><p className="sub">{t('Impossible de charger la liste. Vérifie ta connexion.')}</p></div>
        : !res.tutors.length ? <div className="card" id="d-empty"><p>{t('Aucun répétiteur ne correspond pour le moment. Essayez avec moins de filtres : la liste grandit à mesure que l’équipe valide de nouveaux profils.')}</p></div>
        : <><p className="sub" id="d-count">{res.total === 1 ? t('1 répétiteur') : tf('{0} répétiteurs', res.total)}</p>{res.tutors.map(x => <TutorCard key={x.id} x={x} onOpen={id => nav('/repetiteurs/' + id)} />)}</>}
    </>
  );
}

function ReviewBox({ tid, mine, onDone }) {
  const toast = useToast();
  const [stars, setStars] = useState(mine ? mine.stars : 0);
  const [text, setText] = useState(mine ? mine.text : '');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!stars) { toast(t('Choisis une note de 1 à 5 étoiles.')); return; }
    setBusy(true);
    try { await api('POST', '/tutors/' + tid + '/review', { stars, text }); toast(t('Merci, ton avis est enregistré.')); onDone(); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <div className="card"><h2>{mine ? t('Mon avis') : t('Donner mon avis')}</h2>
      <p className="sub">{t('Vous pouvez noter ce répétiteur parce que votre enfant travaille avec lui. Un seul avis par parent, modifiable à tout moment.')}</p>
      <StarInput value={stars} onChange={setStars} />
      <div className="field" style={{ marginTop: 10 }}><label htmlFor="rv-t">{t('Commentaire (facultatif)')}</label><textarea className="in" id="rv-t" rows={3} maxLength={500} value={text} onChange={e => setText(e.target.value)} /></div>
      <button className="btn block" data-a="review-save" disabled={busy} onClick={save}>{mine ? t('Modifier mon avis') : t('Publier mon avis')}</button>
      {mine ? <div style={{ marginTop: 8 }}><ConfirmButton label={t('Retirer mon avis')} confirmLabel={t('Confirmer')} data-a="review-del" onConfirm={async () => { try { await api('DELETE', '/tutors/' + tid + '/review'); toast(t('Avis retiré.')); onDone(); } catch (e) { toast(e.message); } }} /></div> : null}
    </div>
  );
}

function RequestBox({ tutor, onDone }) {
  const toast = useToast();
  const [v, setV] = useState({ child: '', subject: tutor.subjects[0] || '', grade: '', mode: tutor.modes[0] || '', message: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  async function send() {
    setBusy(true); setErr('');
    try { await api('POST', '/tutors/' + tutor.id + '/request', v); toast(t('Demande envoyée. Le répétiteur vous répondra ici.')); onDone(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <div className="card"><h2>{t('Contacter ce répétiteur')}</h2>
      <p className="sub">{t('Votre demande arrive dans l’application du répétiteur. Votre numéro et votre e-mail ne sont pas communiqués : si le répétiteur accepte, vous pourrez vous écrire dans l’onglet Messages.')}</p>
      <div className="field"><label htmlFor="rq-child">{t('Prénom de l’enfant (facultatif)')}</label><input className="in" id="rq-child" maxLength={40} value={v.child} onChange={e => set('child', e.target.value)} autoComplete="off" /></div>
      <div className="grid2">
        <div className="field"><label htmlFor="rq-sub">{t('Matière')}</label><select className="in" id="rq-sub" value={v.subject} onChange={e => set('subject', e.target.value)}>{tutor.subjects.map(x => <option key={x} value={x}>{t(x)}</option>)}</select></div>
        <div className="field"><label htmlFor="rq-gr">{t('Classe')}</label><select className="in" id="rq-gr" value={v.grade} onChange={e => set('grade', e.target.value)}><option value="">{t('Choisir')}</option>{tutor.levels.map(g => <option key={g} value={g}>{gradeName(g)}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="rq-mode">{t('Lieu des cours')}</label><select className="in" id="rq-mode" value={v.mode} onChange={e => set('mode', e.target.value)}>{tutor.modes.map(m => <option key={m} value={m}>{MODE_LABEL[m]}</option>)}</select></div>
      <div className="field"><label htmlFor="rq-msg">{t('Votre besoin')}</label><textarea className="in" id="rq-msg" rows={4} maxLength={600} value={v.message} onChange={e => set('message', e.target.value)} placeholder={t('Classe, difficultés, jours possibles…')} /></div>
      <div className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
      <button className="btn big block" data-a="request-send" disabled={busy} onClick={send}>{t('Envoyer la demande')}</button>
    </div>
  );
}

export function TutorPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [gone, setGone] = useState(false);
  const toast = useToast();
  const load = () => api('GET', '/tutors/' + id).then(setD, e => { toast(e.message); setGone(true); });
  useEffect(() => { load(); }, [id]);
  const back = <button className="backlink" data-a="dir-back" onClick={() => { if (window.history.state && window.history.state.idx > 0) nav(-1); else nav('/repetiteurs', { replace: true }); }}>{t('Retour')}</button>;
  if (gone) return <>{back}<div className="card"><p>{t('Ce répétiteur n’est pas disponible.')}</p></div></>;
  if (!d) return <>{back}<div className="card"><p className="sub">{t('Chargement…')}</p></div></>;
  const x = d.tutor, par = user.role === 'parent';
  const rq = d.myRequest;
  return (
    <>
      {back}
      <div className="kidhead" style={{ marginBottom: 8 }}><span className="ic">{x.name.charAt(0).toUpperCase()}</span><div><h1 style={{ margin: 0 }}>{x.name}</h1><Stars value={x.rating.avg} n={x.rating.n} /></div></div>
      <div className="card">
        <p style={{ whiteSpace: 'pre-wrap' }}>{x.bio}</p>
        <p className="tline"><b>{t('Matières')}</b> {subjectsText(x.subjects)}</p>
        <p className="tline"><b>{t('Classes')}</b> {levelsText(x.levels)}</p>
        <p className="tline"><b>{t('Ville')}</b> {x.city} · {x.modes.map(m => MODE_LABEL[m]).join(', ')}</p>
        <p className="tline"><b>{t('Tarif')}</b> {priceText(x.price)}</p>
        <p className="tline"><b>{t('Parcours')}</b> {x.diploma}{x.years !== null && x.years !== undefined ? ' · ' + yearsText(x.years) : ''}</p>
        {x.listed ? <span className="tag">{t('Profil validé par l’équipe eRepeat AI')}</span> : <span className="tag">{t('Répétiteur de votre enfant, non listé dans l’annuaire')}</span>}
      </div>
      {par && x.listed ? (rq && rq.status === 'new'
        ? <div className="card" id="rq-pending"><h2>{t('Demande envoyée')}</h2><p className="sub">{t('Le répétiteur n’a pas encore répondu. Vous serez prévenu par e-mail.')}</p></div>
        : <>{rq && rq.status === 'accepted' ? <div className="card" id="rq-accepted"><h2>{t('Demande acceptée')}</h2>{rq.reply ? <p>{LQ}{rq.reply}{RQ}</p> : null}<button className="btn block" data-a="req-msg" onClick={() => nav('/messages/' + x.id)}>{t('Écrire au répétiteur')}</button></div> : null}
          {rq && rq.status === 'declined' ? <div className="card"><p className="sub">{t('Sa dernière réponse : il ne peut pas prendre votre demande pour le moment.')}</p></div> : null}
          {!(rq && rq.status === 'accepted') ? <RequestBox tutor={x} onDone={load} /> : null}</>) : null}
      {par && d.canReview ? <ReviewBox key={d.myReview ? 'm' : 'n'} tid={x.id} mine={d.myReview} onDone={load} /> : null}
      <div className="card"><h2>{t('Avis des parents')}</h2>
        {d.reviews.length ? d.reviews.map(r => (
          <div className="rv" key={r.id}>
            <div className="rvh"><b>{r.parent}</b><Stars value={r.stars} n={1} showText={false} /><small>{fdate(r.at)}{r.edited ? ' · ' + t('modifié') : ''}</small></div>
            {r.text ? <p>{r.text}</p> : null}
          </div>
        )) : <p className="sub">{t('Aucun avis pour le moment. Seuls les parents dont l’enfant travaille avec ce répétiteur peuvent le noter.')}</p>}
      </div>
    </>
  );
}
