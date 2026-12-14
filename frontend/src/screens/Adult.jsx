import React, { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { TAGS } from '../lib/content.js';
import { CHN, gradeName } from '../lib/catalog.js';
import { kidsStore, useKids } from '../lib/data.js';
import { ago, fdate } from '../lib/format.js';
import { gpOf } from '../lib/student.js';
import { useAuth, useToast } from '../context/App.jsx';
import { ConfirmButton, IcBars, IcCal, IcPeople, IcTarget, Ring, Tile } from '../components/ui.jsx';
import { t, tf, LQ, RQ } from '../lib/i18n.js';
import { FileLine } from './Works.jsx';
import { KidExams } from './Prep.jsx';

const weakest = m => { let b = null; Object.keys(m || {}).forEach(id => { const v = m[id]; if (typeof v === 'number' && (b === null || v < b.v)) b = { c: CHN(id), v }; }); return b; };
const masteryList = m => Object.keys(m || {}).filter(id => typeof m[id] === 'number').map(id => ({ c: CHN(id), v: m[id] })).sort((a, b) => a.v - b.v);
function advice(k) {
  const s = k.summary, w = weakest(s.mastery), tg = Object.keys(s.errors).sort((a, b) => s.errors[b] - s.errors[a])[0];
  if (s.empty || !w) return k.name + t(' n’a pas encore fait de diagnostic. Invitez-le à commencer par un diagnostic dans la matière de son choix.');
  return tf("Priorité pour {0} : « {1} » ({2} % maîtrisé).", k.name, w.c.name, Math.round(w.v * 100)) + (tg ? ' ' + tf("Les erreurs les plus fréquentes sont de type « {0} ».", TAGS[tg].toLowerCase()) : '') + ' ' + t('Trois séances de 15 minutes par semaine suffisent pour progresser.');
}
const VBar = ({ v }) => <div className={'bar ' + (typeof v !== 'number' ? '' : v < .45 ? 'bad' : v < .7 ? 'warn' : '')}><i style={{ width: Math.round((v || 0) * 100) + '%' }} /></div>;


/* Alertes du parent : travail non rendu, échéances proches, inactivité. Phrases complètes pour que la traduction reste juste. */
function alertText(a, name) {
  const D = x => fdate(x + 'T12:00:00');
  if (a.type === 'work_late') return tf('{0} : l’exercice {1} devait être rendu le {2}.', name, LQ + a.title + RQ, D(a.due));
  if (a.type === 'work_soon') return tf('{0} : l’exercice {1} est à rendre le {2}.', name, LQ + a.title + RQ, D(a.due));
  if (a.type === 'assignment_late') return a.due ? tf('{0} : le devoir {1} devait être fait pour le {2}.', name, LQ + CHN(a.chap).name + RQ, D(a.due)) : tf('{0} : le devoir {1} n’est toujours pas fait depuis {2} jours.', name, LQ + CHN(a.chap).name + RQ, Math.max(1, Math.floor((Date.now() - a.since) / 864e5)));
  if (a.type === 'assignment_soon') return tf('{0} : le devoir {1} est à faire pour le {2}.', name, LQ + CHN(a.chap).name + RQ, D(a.due));
  return a.never ? tf('{0} n’a encore fait aucun exercice sur la plateforme.', name) : tf('{0} n’a fait aucun exercice depuis {1} jours.', name, a.days);
}
export const alertsOf = kids => (kids || []).flatMap(k => (k.alerts || []).map(a => ({ a, k })));
function AlertList({ items, onOpen }) {
  return (
    <ul className="alerts" id="alerts">
      {items.map(({ a, k }, i) => (
        <li key={i} className={'al ' + a.level}>
          <span className="dot" aria-hidden="true" />
          <span className="grow">{alertText(a, k.name)}</span>
          {onOpen ? <button className="btn ghost sm" data-a="alert-open" onClick={() => onOpen(k)}>{t('Voir')}</button> : null}
        </li>
      ))}
    </ul>
  );
}

function KidCard({ k, detail, onDetail }) {
  const s = k.summary, g = gpOf(s.mastery);
  return (
    <div className="card">
      <div className="kidhead"><span className="ic">{k.name.charAt(0).toUpperCase()}</span><div><b>{k.name}</b><small className="mat">{k.matricule || ''}{k.grade ? ' · ' + gradeName(k.grade) + (k.serie ? t(' série ') + k.serie : '') : ''}</small><small>Dernière activité : {ago(s.last)}</small></div><Ring p={g} size={64} sub="" /></div>
      {k.project ? <p className="tline projline" data-k="project"><b>{t('Projet de l’élève')}</b><span>{k.project.goal}{k.project.why ? ' (' + k.project.why + ')' : ''}</span></p> : null}
      <div className="stats" style={{ marginBottom: 10 }}>
        <Tile icon={<IcTarget />} value={s.rate === null ? '0%' : s.rate + '%'} label={t("Taux de réussite")} />
        <Tile icon={<IcCal />} value={s.week} label={t("Séances (7 j)")} />
        <Tile icon={<IcBars />} value={s.exercises} label={t("Exercices")} />
      </div>
      <KidExams exams={s.exams} mastery={s.mastery} grade={k.grade} />
      {detail ? null : <><p className="sub">{advice(k)}</p><button className="btn ghost block" data-a="kid" data-go="kids" onClick={onDetail}>Voir le détail</button></>}
    </div>
  );
}

function LinkCard({ onLinked }) {
  const { user } = useAuth();
  const toast = useToast();
  const [v, setV] = useState('');
  const [busy, setBusy] = useState(false);
  const par = user.role === 'parent';
  async function link() {
    const m = v.trim();
    if (!m) { toast(t('Entre le code de liaison.')); return; }
    if (busy) return;
    setBusy(true);
    try { const r = await api('POST', '/link', { matricule: m }); setV(''); await kidsStore.load(true); onLinked(); toast(r.student + t(' a été ajouté.')); }
    catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <div className="card"><h2>{par ? t('Ajouter un enfant') : t('Ajouter un élève')}</h2>
      <p className="sub">{par ? t('Demandez à votre enfant son matricule : il se trouve dans son profil, sur son application.') : t('Demandez à l’élève son matricule : il se trouve dans son profil, sur son application.')}</p>
      <div className="field"><label htmlFor="lk">{par ? t('Matricule de l’enfant') : t('Matricule de l’élève')}</label>
        <input className="in" id="lk" value={v} onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') link(); }} placeholder="EL-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" maxLength={12} />
      </div>
      <button className="btn block" data-a="link" disabled={busy} onClick={link}>{par ? t('Lier cet enfant') : t('Lier cet élève')}</button>
    </div>
  );
}

export function AdultHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [kids] = useKids();
  const par = user.role === 'parent';
  const h = <><h1>Bonjour, {user.name} !</h1><p className="sub">{par ? t('Suivez les progrès de vos enfants, étape par étape.') : t('Suivez vos élèves et donnez-leur des devoirs ciblés.')}</p></>;
  if (kids === null) return <>{h}<div className="card"><p className="sub">Chargement…</p></div></>;
  if (!kids.length) return <>{h}<div className="card" style={{ marginTop: 14 }}><p>{par ? t('Vous n’avez encore lié aucun enfant.') : t('Vous n’avez encore lié aucun élève.')}</p></div><LinkCard onLinked={() => {}} /></>;
  let wk = 0, pd = 0; const rs = [];
  kids.forEach(k => { wk += k.summary.week; if (k.summary.rate !== null) rs.push(k.summary.rate); (k.assignments || []).forEach(a => { if (!a.doneAt) pd++; }); });
  const ar = rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) + '%' : '0%';
  return (
    <>
      <section className="board" aria-label={t('Mon tableau')}>
        <div className="boardhead">{h}</div>
        <div className="stats">
          <Tile icon={<IcPeople />} value={kids.length} label={par ? t('Enfants suivis') : t('Élèves suivis')} />
          {par ? <Tile icon={<IcCal />} value={wk} label={t("Séances (7 j)")} /> : <Tile icon={<IcCal />} value={pd} label={t("Devoirs en attente")} />}
          <Tile icon={<IcTarget />} value={ar} label={t("Réussite moyenne")} />
        </div>
      </section>
      {alertsOf(kids).length ? <div className="card alertcard"><h2>{par ? t('À surveiller chez vos enfants') : t('À surveiller chez vos élèves')}</h2><AlertList items={alertsOf(kids).slice(0, 8)} onOpen={k => nav('/enfants', { state: { sel: kids.indexOf(k) } })} /></div>
        : <div className="card" id="noalert"><p className="sub">{par ? t('Aucune alerte : le travail de vos enfants est à jour.') : t('Aucune alerte : le travail de vos élèves est à jour.')}</p></div>}
      {par ? <button className="btn ghost block" style={{ marginBottom: 14 }} data-a="find-tutor" onClick={() => nav('/repetiteurs')}>{t('Trouver un répétiteur')}</button> : null}
      <div className={kids.length > 1 ? 'dash' : ''}>{kids.map((k, i) => <KidCard key={k.studentId} k={k} detail={false} onDetail={() => nav('/enfants', { state: { sel: i } })} />)}</div>
    </>
  );
}

export function Kids() {
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const [kids, reload] = useKids();
  const [sel, setSel] = useState((loc.state && loc.state.sel) || 0);
  const par = user.role === 'parent', word = par ? t('Retirer cet enfant') : t('Retirer cet élève');
  const h = <h1>{par ? t('Mes enfants') : t('Mes élèves')}</h1>;
  if (kids === null) return <>{h}<div className="card"><p className="sub">Chargement…</p></div></>;
  const idx = Math.max(0, Math.min(sel, kids.length - 1));
  const k = kids[idx];
  let body = null;
  if (k) {
    const s = k.summary;
    const ek = Object.keys(s.errors).sort((a, b) => s.errors[b] - s.errors[a]), mx = ek.length ? s.errors[ek[0]] : 1;
    body = (
      <>
        {kids.length > 1 ? <div className="chips">{kids.map((x, i) => <button key={x.studentId} className={'chip' + (i === idx ? ' on' : '')} data-a="kid" aria-pressed={i === idx} onClick={() => setSel(i)}>{x.name}</button>)}</div> : null}
        {(k.alerts || []).length ? <div className="card alertcard"><h2>{t('Alertes')}</h2><AlertList items={k.alerts.map(a => ({ a, k }))} /></div> : null}
        <KidCard k={k} detail />
        <div className="card"><h2>Maîtrise par sujet</h2>
          {masteryList(s.mastery).length ? masteryList(s.mastery).map(({ c, v }) => (
            <div key={c.id} style={{ margin: '10px 0' }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 8 }}><b>{c.name}</b><span>{Math.round(v * 100) + '%'}</span></div><small style={{ color: 'var(--muted)', fontSize: 11.5 }}>{c.subjName}</small><VBar v={v} /></div>
          )) : <p className="sub">Aucun sujet évalué pour le moment.</p>}
        </div>
        <div className="card"><h2>Cours et exercices du répétiteur</h2>
          {(k.works || []).length ? k.works.map(w => (
            <div className="row2" key={w.id}>
              <div className="grow"><b>{w.title}</b><small>{w.kind === 'cours' ? t('Cours') : t('Exercice')} · {w.tutor}{w.due ? t(' · pour le ') + fdate(w.due + 'T12:00:00') : ''}{w.oral ? t(' · à expliquer en séance : ') + w.oral : ''}</small></div>
              {w.kind === 'cours' ? <span className="kindtag">Cours</span> : w.done ? (w.score !== null && w.score !== undefined ? <span className="st ok">{w.total ? w.score + ' / ' + w.total : t('Rendu')}{!par && !w.validated ? t(' · à valider') : ''}</span> : <span className="st todo">{t('Envoyé')}</span>) : <span className="st todo">À faire</span>}
              {par ? <button className="btn ghost sm" data-a="pwork" data-id={w.id} onClick={() => nav('/enfants/travail/' + w.id)}>{t('Ouvrir')}</button> : null}
            </div>
          )) : <p className="sub">Aucun cours ni exercice publié pour le moment.</p>}
        </div>
        {(k.assignments || []).length ? (
          <div className="card"><h2>{t('Devoirs donnés')}</h2>
            {k.assignments.map(a => (
              <div className="row2" key={a.id}>
                <div className="grow"><b>{CHN(a.chap).name}</b><small>{a.tutor ? a.tutor + ' · ' : ''}{a.due ? t('pour le ') + fdate(a.due + 'T12:00:00') : fdate(a.at)}{a.note ? ' · ' + a.note : ''}</small></div>
                {a.doneAt ? <span className="st ok">{t('Fait')}</span> : <span className="st todo">{t('À faire')}</span>}
              </div>
            ))}
          </div>
        ) : null}
        <div className="card"><h2>Types d’erreurs repérés</h2>
          {ek.length ? ek.map(t => <div className="errrow" key={t}><span>{TAGS[t]}</span><div className="bar"><i style={{ width: Math.round(s.errors[t] / mx * 100) + '%' }} /></div><b>{s.errors[t]}</b></div>) : <p className="sub">Aucune erreur enregistrée pour le moment.</p>}
        </div>
        <div className="card point"><h2>Conseil</h2><p>{advice(k)}</p><span className="tag">Conseil automatique selon les résultats</span></div>
        {par ? (
          <div className="card"><h2>Répétiteurs de {k.name}</h2>
            {(k.tutors || []).length ? k.tutors.map(tu => (
              <div className="row2" key={tu.linkId}>
                <div className="grow"><b>{tu.name}</b><small>Répétiteur · {tu.matricule || ''}</small></div>
                {tu.id ? <button className="btn ghost sm" data-a="tutor-profile" data-id={tu.id} onClick={() => nav('/repetiteurs/' + tu.id)}>{t('Profil et avis')}</button> : null}
                <ConfirmButton label={t("Retirer")} confirmLabel={t("Confirmer")} data-a="unlink-tutor" onConfirm={async () => { try { await api('DELETE', '/link/' + tu.linkId); toast(t('Répétiteur retiré.')); } catch (e) { toast(e.message); } reload(true); }} />
              </div>
            )) : <p className="sub">Aucun répétiteur lié pour le moment.</p>}
            <p className="note">Seuls les parents (2 au maximum par élève) ou le répétiteur lui-même peuvent retirer un répétiteur. Un élève peut avoir 6 répétiteurs au maximum.</p>
          </div>
        ) : null}
        <div className="card">
          <ConfirmButton label={word} confirmLabel={t("Confirmer le retrait")} data-a="unlink" onConfirm={async () => { try { await api('DELETE', '/link/' + k.linkId); toast(t('Liaison retirée.')); } catch (e) { toast(e.message); } setSel(0); reload(); }} />
        </div>
      </>
    );
  }
  return <>{h}{body}<LinkCard onLinked={() => setSel(9999)} /></>;
}

/* Cours ou exercice d'un enfant, en lecture seule pour le parent (sans les bonnes réponses). */
export function ParentWork() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [gone, setGone] = useState(false);
  React.useEffect(() => { api('GET', '/works/' + id).then(r => setD(r.work), e => { toast(e.message); setGone(true); }); }, [id, toast]);
  const back = <button className="backlink" data-a="pwork-back" onClick={() => nav('/enfants')}>{t('Mes enfants')}</button>;
  if (gone) return <>{back}<div className="card"><p>{t('Contenu introuvable.')}</p></div></>;
  if (!d) return <>{back}<div className="card"><p className="sub">{t('Chargement…')}</p></div></>;
  const L = ['A', 'B', 'C', 'D'];
  return (
    <>
      {back}
      <span className={'kindtag' + (d.kind === 'exercice' ? ' ex' : '')}>{d.kind === 'cours' ? t('Cours') : t('Exercice')}</span>
      <h1 style={{ marginTop: 8 }}>{d.title}</h1>
      <p className="sub">{d.subject} · {d.tutor ? d.tutor.name : ''}{d.due ? t(' · pour le ') + fdate(d.due + 'T12:00:00') : ''}</p>
      {d.body || d.hasFile ? <div className="card">{d.body ? <div className="pre">{d.body}</div> : null}{d.hasFile ? <FileLine id={d.fileId} name={d.fileName} /> : null}</div> : null}
      {(d.questions || []).length ? (
        <div className="card"><h2>{t('Questions')}</h2>
          {d.questions.map((q, i) => <div className="resq" key={i}><div className="q2">{i + 1}. {q.q}</div><div className="opts">{q.opts.map((o, j) => <div className="opt" key={j}><b>{L[j]}</b><span>{o}</span></div>)}</div></div>)}
        </div>
      ) : null}
      {d.kind === 'exercice' ? (
        <div className="card"><h2>{t('Où en est votre enfant')}</h2>
          {(d.children || []).map(c => (
            <div className="row2" key={c.student.id}><div className="grow"><b>{c.student.name}</b>{c.sub ? <small>{fdate(c.sub.at)}</small> : null}</div>
              {c.sub ? (c.sub.score !== null && c.sub.score !== undefined ? <span className="st ok">{c.sub.total ? c.sub.score + ' / ' + c.sub.total : t('Rendu')}</span> : <span className="st todo">{t('Envoyé, pas encore validé par le répétiteur')}</span>) : <span className="st todo">{t('Pas encore rendu')}</span>}</div>
          ))}
        </div>
      ) : null}
    </>
  );
}
