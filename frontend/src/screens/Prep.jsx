import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Circle, Compass, Plus, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';
import { freeId, gradeName, subjById, subjectsFor, topicsFor } from '../lib/catalog.js';
import { P } from '../lib/student.js';
import { fdate } from '../lib/format.js';
import {
  ACTS, KINDS, actName, activePlan, addDays, dayDone, daysBetween, examTitle, kindName, newId, notionName,
  readiness, readyLabel, sessionFor, subjNameOf, todayIso, topErrors, when
} from '../lib/prep.js';
import { useAiOn } from '../lib/exo.js';
import { useAuth, useToast } from '../context/App.jsx';
import { useStudent } from '../context/Student.jsx';
import { ConfirmButton, MastBar, Ring } from '../components/ui.jsx';
import { SubjectChips } from '../components/Focus.jsx';
import AiPact from '../components/AiPact.jsx';
import { t, tf, isEn } from '../lib/i18n.js';

const Ic = C => function Icon(p) { return <C aria-hidden="true" strokeWidth={1.9} {...p} />; };
const IcPlus = Ic(Plus), IcDate = Ic(CalendarClock), IcDone = Ic(CheckCircle2), IcTodo = Ic(Circle), IcCoach = Ic(Sparkles), IcPlan = Ic(Compass);
const dayLabel = d => { const n = daysBetween(todayIso(), d); return n === 0 ? t('Aujourd’hui') : n === 1 ? t('Demain') : cap(new Date(d + 'T12:00:00').toLocaleDateString(isEn ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })); };
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);

function useStartPlan() {
  const nav = useNavigate();
  return (exam, day) => { const s = sessionFor(exam, day); if (s) nav('/exercices/seance', { state: { mode: s.mode, chap: s.chap, ...s.extra } }); };
}

/* Carte compacte : accueil et liste. */
export function ExamCard({ exam, onOpen }) {
  const { S } = useStudent();
  const { user } = useAuth();
  const r = readiness(S, exam);
  return (
    <button className="examcard" data-a="exam-open" data-id={exam.id} onClick={onOpen}>
      <span className="examdate"><IcDate /><b>{when(exam.date)}</b><small>{fdate(exam.date + 'T12:00:00')}</small></span>
      <span className="grow">
        <b>{examTitle(exam, user.grade)}</b>
        <small>{tf('{0} notion(s) · préparation {1} %', r.total, r.pct === null ? 0 : r.pct)}</small>
        <MastBar value={r.pct === null ? undefined : r.pct / 100} />
      </span>
    </button>
  );
}

/* Carte de l'accueil : prochaine évaluation et tâche du jour, ou invitation à en ajouter une. */
export function NextExamCard() {
  const { S } = useStudent();
  const { user } = useAuth();
  const nav = useNavigate();
  const start = useStartPlan();
  const list = (S.exams || []).filter(e => e.date >= todayIso()).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!list.length) {
    return (
      <div className="card prepcta">
        <h2>Une interro, un devoir ou un examen bientôt ?</h2>
        <p className="sub">Indique la date et les notions : tu verras ton niveau de préparation et ton coach te proposera un plan jour par jour.</p>
        <button className="btn block" data-a="prep-new" onClick={() => nav('/preparation/nouvelle')}><IcPlus />Préparer une évaluation</button>
      </div>
    );
  }
  const e = list[0], r = readiness(S, e), plan = activePlan(S, e, user.grade), today = plan.days.find(d => d.d === todayIso());
  const done = today ? dayDone(S, today) : false;
  return (
    <div className="card prepnext">
      <div className="prephead">
        <div className="grow"><small>{t('Prochaine évaluation')} · {when(e.date)}</small><b>{examTitle(e, user.grade)}</b></div>
        <Ring p={r.pct} size={64} sub="" />
      </div>
      {today ? (
        <div className={'todaybox' + (done ? ' done' : '')}>
          {done ? <IcDone /> : <IcTodo />}
          <div className="grow"><b>{t('Aujourd’hui')} : {actName(today.act)}</b><small>{today.chaps.map(id => notionName(e, id)).join(', ') || today.tip} · {today.min} min</small></div>
          {sessionFor(e, today) && !done ? <button className="btn sm" data-a="prep-today" onClick={() => start(e, today)}>Commencer</button> : null}
        </div>
      ) : null}
      <div className="row">
        <button className="btn ghost sm" data-a="prep-open" onClick={() => nav('/preparation/' + e.id)}>Voir mon plan</button>
        {list.length > 1 ? <button className="btn ghost sm" data-a="prep-list" onClick={() => nav('/preparation')}>{tf('Toutes mes évaluations ({0})', list.length)}</button> : null}
      </div>
    </div>
  );
}

export function PrepList() {
  const { S } = useStudent();
  const { user } = useAuth();
  const nav = useNavigate();
  const all = (S.exams || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  const next = all.filter(e => e.date >= todayIso()), past = all.filter(e => e.date < todayIso()).reverse();
  return (
    <>
      <h1>Préparer une évaluation</h1>
      <p className="sub"><span className="gradetag">{gradeName(user.grade)}</span>Interrogation, devoir, composition ou examen : ajoute la date et les notions, puis suis ton plan de préparation.</p>
      <button className="btn big block" style={{ margin: '14px 0' }} data-a="prep-new" onClick={() => nav('/preparation/nouvelle')}><IcPlus />Ajouter une évaluation</button>
      <div className="card"><h2>À venir</h2>
        {next.length ? next.map(e => <ExamCard key={e.id} exam={e} onOpen={() => nav('/preparation/' + e.id)} />) : <p className="sub">Aucune évaluation prévue pour le moment.</p>}
      </div>
      {past.length ? (
        <div className="card"><h2>Passées</h2>
          {past.slice(0, 10).map(e => <ExamCard key={e.id} exam={e} onOpen={() => nav('/preparation/' + e.id)} />)}
        </div>
      ) : null}
    </>
  );
}

/* Ajout ou modification d'une évaluation. */
export function PrepEdit() {
  const { id } = useParams();
  const { S, update } = useStudent();
  const { user } = useAuth();
  const nav = useNavigate();
  const old = id ? (S.exams || []).find(e => e.id === id) : null;
  const subs = subjectsFor(user.grade, user.serie || null);
  const [kind, setKind] = useState(old ? old.kind : 'interro');
  const [subj, setSubj] = useState(old ? old.subj : subs[0].id);
  const [date, setDate] = useState(old ? old.date : addDays(todayIso(), 7));
  const [title, setTitle] = useState(old ? old.title : '');
  const [chaps, setChaps] = useState(old ? old.chaps.filter(c => !c.startsWith('libre_')) : []);
  const [extra, setExtra] = useState(old ? old.extra : '');
  const [course, setCourse] = useState(old ? old.course || '' : '');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const list = topicsFor(user.grade, subj, user.serie || null);
  const norm = x => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const shown = q.trim() ? list.filter(x => norm(t(x.name) + ' ' + (x.sa || '')).includes(norm(q.trim()))) : list;
  const groups = useMemo(() => { const g = []; shown.forEach(x => { const last = g[g.length - 1]; if (last && last.sa === x.sa) last.items.push(x); else g.push({ sa: x.sa, items: [x] }); }); return g; }, [shown]);
  const toggle = cid => setChaps(c => (c.includes(cid) ? c.filter(x => x !== cid) : c.length >= 14 ? c : c.concat(cid)));
  function save() {
    setErr('');
    if (!date || date < todayIso()) { setErr(t('Choisis une date à partir d’aujourd’hui.')); return; }
    if (daysBetween(todayIso(), date) > 120) { setErr(t('Choisis une date dans les quatre prochains mois.')); return; }
    const ids = chaps.slice();
    if (extra.trim()) ids.push(freeId(subj));
    if (!ids.length) { setErr(t('Choisis au moins une notion, ou écris celles que le professeur a annoncées.')); return; }
    const same = old && old.subj === subj && old.date === date && old.chaps.join() === ids.join() && old.extra === extra.trim();
    const e = { id: old ? old.id : newId(), kind, subj, date, title: title.trim().slice(0, 80), chaps: ids, extra: extra.trim().slice(0, 200), course: course.slice(0, 3000), at: old ? old.at : Date.now(), ...(old && old.coach && same ? { coach: old.coach } : {}) };
    update(s => { s.exams = (s.exams || []).filter(x => x.id !== e.id).concat(e); return s; });
    nav('/preparation/' + e.id, { replace: true });
  }
  return (
    <>
      <h1>{old ? t('Modifier l’évaluation') : t('Nouvelle évaluation')}</h1>
      <p className="sub">Ton coach s’en sert pour mesurer ta préparation et organiser tes révisions.</p>
      <div className="card" style={{ marginTop: 14 }}>
        <h2>1. Le type</h2>
        <div className="chips" role="group" aria-label={t('Type d’évaluation')}>
          {KINDS.map(k => <button key={k.id} type="button" className={'chip' + (kind === k.id ? ' on' : '')} data-a="kind" data-k={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{kindName(k.id, user.grade)}</button>)}
        </div>
        <div className="field" style={{ marginTop: 10 }}>
          <label htmlFor="ex-date">Date</label>
          <input className="in" id="ex-date" type="date" min={todayIso()} value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ex-title">Intitulé (facultatif)</label>
          <input className="in" id="ex-title" maxLength={80} placeholder="Par exemple : chapitre 3, premier trimestre…" value={title} onChange={e => setTitle(e.target.value)} />
        </div>
      </div>
      <div className="card">
        <h2>2. La matière</h2>
        <SubjectChips list={subs} value={subj} onPick={v => { if (v !== subj) { setSubj(v); setChaps([]); setQ(''); } }} />
      </div>
      <div className="card">
        <h2>3. Les notions à préparer</h2>
        <p className="sub">{chaps.length ? tf('{0} notion(s) choisie(s).', chaps.length) : t('Coche les notions annoncées par ton professeur.')}</p>
        {list.length > 8 ? <input className="in" id="ex-search" style={{ margin: '8px 0' }} placeholder="Chercher une notion" value={q} onChange={e => setQ(e.target.value)} aria-label="Chercher une notion" /> : null}
        <div className="notionlist">
          {groups.map((g, i) => (
            <div key={i} className="notiongroup">
              {g.items.map(x => {
                const on = chaps.includes(x.id), p = P(S, x.id);
                return (
                  <label key={x.id} className={'notion' + (on ? ' on' : '')}>
                    <input type="checkbox" checked={on} data-a="notion" data-c={x.id} onChange={() => toggle(x.id)} />
                    <span className="grow">{t(x.name)}</span>
                    <small>{p === null ? t('non évaluée') : Math.round(p * 100) + ' %'}</small>
                  </label>
                );
              })}
            </div>
          ))}
          {!shown.length ? <p className="sub">Aucune notion ne correspond.</p> : null}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="ex-extra">Autres notions annoncées (facultatif)</label>
          <input className="in" id="ex-extra" maxLength={200} placeholder="Écris-les comme le professeur les a dites" value={extra} onChange={e => setExtra(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ex-course">Ton cours ou les consignes du professeur (facultatif)</label>
          <textarea className="in" id="ex-course" rows={4} maxLength={3000} placeholder="Le coach et les exercices s’appuieront dessus." value={course} onChange={e => setCourse(e.target.value)} />
        </div>
      </div>
      <div id="ex-err" className={'err' + (err ? ' on' : '')} role="alert">{err}</div>
      <button className="btn big block" data-a="exam-save" onClick={save}>{old ? t('Enregistrer') : t('Créer mon plan de préparation')}</button>
      <button className="btn ghost block" style={{ marginTop: 8 }} data-a="exam-cancel" onClick={() => nav(old ? '/preparation/' + old.id : '/preparation')}>Annuler</button>
    </>
  );
}

export function PrepDetail() {
  const { id } = useParams();
  const { S, update } = useStudent();
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const aiOn = useAiOn();
  const start = useStartPlan();
  const [busy, setBusy] = useState(false);
  const [pact, setPact] = useState(false);
  const e = (S.exams || []).find(x => x.id === id);
  if (!e) return (<><h1>Évaluation introuvable</h1><button className="btn" onClick={() => nav('/preparation')}>Mes évaluations</button></>);
  const r = readiness(S, e), lab = readyLabel(r), left = daysBetween(todayIso(), e.date);
  const plan = activePlan(S, e, user.grade), today = todayIso();
  const notions = e.chaps.map(cid => ({ id: cid, name: notionName(e, cid), p: P(S, cid) })).sort((a, b) => (a.p === null ? -1 : b.p === null ? 1 : a.p - b.p));

  async function askPlan() {
    if (!user.aiPact) { setPact(true); return; }
    if (left < 1) { toast(t('L’évaluation a lieu aujourd’hui : relis tes fiches, pas de nouveau plan.')); return; }
    setBusy(true);
    try {
      const subject = (subjById(e.subj) || {}).name;
      const res = await api('POST', '/prep/plan', { kind: e.kind, subject, date: e.date, today, title: e.title, extra: e.extra, course: e.course || '', errors: topErrors(S), notions: e.chaps.map(cid => ({ name: notionName(e, cid), pct: P(S, cid) === null ? null : Math.round(P(S, cid) * 100) })) });
      const byName = {}; e.chaps.forEach(cid => { byName[notionName(e, cid)] = cid; });
      const coach = { from: today, at: Date.now(), resume: res.resume || '', tips: res.tips || [], days: (res.days || []).map(d => ({ d: addDays(today, d.day - 1), chaps: (d.notions || []).map(n => byName[n]).filter(Boolean), act: d.act, min: d.min, tip: d.tip })) };
      update(s => { s.exams = s.exams.map(x => (x.id === e.id ? { ...x, coach } : x)); return s; });
      toast(t('Ton coach a préparé ton plan.'));
    } catch (err) { toast(err.message); }
    setBusy(false);
  }
  function reviseWithCoach() {
    const names = e.chaps.map(cid => notionName(e, cid)).join(', ').slice(0, 100);
    update(s => { s.focus = { subj: e.subj, tid: '', topic: names, course: (e.course || s.focus.course || '').slice(0, 6000) }; return s; });
    nav('/coach');
  }
  const remove = () => { update(s => { s.exams = s.exams.filter(x => x.id !== e.id); return s; }); nav('/preparation', { replace: true }); };
  const stale = plan.src === 'coach' && e.coach && daysBetween(e.coach.from, today) >= 4;

  return (
    <>
      <div className="exhead"><button className="back" data-a="prep-back" onClick={() => nav('/preparation')}>Retour</button><h2>{kindName(e.kind, user.grade)}</h2></div>
      <h1 style={{ marginTop: 10 }}>{examTitle(e, user.grade)}</h1>
      <p className="sub"><IcDate style={{ width: 15, height: 15, verticalAlign: '-2px' }} /> {fdate(e.date + 'T12:00:00')} · {when(e.date)}</p>

      <div className="prepgrid"><div className="prepcol">
      <div className="card res" style={{ marginTop: 14 }}>
        <h2>Mon niveau de préparation</h2>
        <Ring p={r.pct} size={150} sub={t('prêt')} />
        <div className={'banner ' + lab.k}><span>{lab.text}</span></div>
        <p className="note">{tf('{0} notion(s) sur {1} déjà évaluée(s). Le niveau monte à chaque exercice réussi.', r.seen, r.total)}</p>
      </div>

      <div className="card"><h2>Mes notions</h2>
        {notions.map(n => (
          <div key={n.id} className="notionrow">
            <div className="grow"><b>{n.name}</b><small>{n.p === null ? t('jamais évaluée') : tf('maîtrisée à {0} %', Math.round(n.p * 100))}</small><MastBar value={n.p === null ? undefined : n.p} /></div>
            <button className="btn ghost sm" data-a="notion-train" data-c={n.id} onClick={() => start(e, { chaps: [n.id], act: n.p === null ? 'diagnostic' : n.p < .6 ? 'seance' : 'entrainement' })}>{n.p === null ? t('Évaluer') : t('Travailler')}</button>
          </div>
        ))}
      </div>

      </div><div className="prepcol">
      {left >= 0 ? (
        <div className="card point" id="prep-plan">
          <h2><IcPlan style={{ width: 18, height: 18, verticalAlign: '-3px', marginRight: 6 }} />Mon plan de préparation</h2>
          <p className="sub">{plan.src === 'coach' ? tf('Plan préparé par ton coach le {0}.', fdate(e.coach.at)) : t('Plan automatique : il s’adapte à ton niveau après chaque séance.')}</p>
          {plan.src === 'coach' && e.coach.resume ? <div className="bubble-q">{e.coach.resume}</div> : null}
          <ol className="prepdays">
            {plan.days.map(d => {
              const done = dayDone(S, d), isToday = d.d === today, s = sessionFor(e, d);
              return (
                <li key={d.d} className={(isToday ? 'today ' : '') + (done ? 'done' : '')}>
                  <span className="pd-ic">{done ? <IcDone /> : <IcTodo />}</span>
                  <div className="grow">
                    <small>{dayLabel(d.d)} · {d.min} min</small>
                    <b>{actName(d.act)}</b>
                    {d.chaps.length ? <span className="pd-n">{d.chaps.map(cid => notionName(e, cid)).join(', ')}</span> : null}
                    {d.tip ? <span className="pd-tip">{d.tip}</span> : null}
                  </div>
                  {isToday && s ? <button className="btn sm" data-a="plan-start" onClick={() => start(e, d)}>{done ? t('Refaire') : t('Commencer')}</button> : null}
                </li>
              );
            })}
            <li className="examday"><span className="pd-ic"><IcDate /></span><div className="grow"><small>{dayLabel(e.date)}</small><b>{tf('Jour J : {0}', kindName(e.kind, user.grade))}</b><span className="pd-tip">{t(ACTS.repos.tip)}</span></div></li>
          </ol>
          {plan.src === 'coach' && e.coach.tips && e.coach.tips.length ? (
            <div className="preptips"><b>Les conseils de ton coach pour le jour J</b><ul>{e.coach.tips.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          ) : null}
          {pact && !user.aiPact ? <AiPact onDone={() => setPact(false)} /> : null}
          {aiOn ? (
            <button className="btn gold block" style={{ marginTop: 12 }} data-a="prep-coach" disabled={busy || left < 1} onClick={askPlan}>
              <IcCoach />{busy ? t('Ton coach prépare ton plan…') : plan.src === 'coach' ? (stale ? t('Actualiser le plan avec mon coach') : t('Refaire le plan avec mon coach')) : t('Demander un plan personnalisé à mon coach')}
            </button>
          ) : aiOn === false ? <p className="note">Le plan personnalisé du coach arrivera dès que l’IA sera activée. Le plan automatique fonctionne déjà.</p> : null}
        </div>
      ) : (
        <div className="card"><h2>Évaluation passée</h2><p className="sub">Tu peux la garder pour mémoire ou la supprimer.</p></div>
      )}

      <div className="card coach">
        <h2>Réviser avec mon coach</h2>
        <p className="sub">Pose tes questions sur ces notions : ton coach t’explique avec des indices, sans faire le travail à ta place.</p>
        <button className="btn" data-a="prep-chat" onClick={reviseWithCoach}>Ouvrir le coach sur cette évaluation</button>
      </div>

      </div></div>
      <div className="row" style={{ marginTop: 6 }}>
        <button className="btn ghost sm" data-a="exam-edit" onClick={() => nav('/preparation/' + e.id + '/modifier')}>Modifier</button>
        <ConfirmButton label={t('Supprimer')} confirmLabel={t('Confirmer la suppression')} data-a="exam-del" onConfirm={remove} />
      </div>
    </>
  );
}

/* Évaluations à venir d'un élève, vues par le parent ou le répétiteur (niveau calculé avec la maîtrise transmise). */
export function KidExams({ exams, mastery, grade }) {
  if (!exams || !exams.length) return null;
  const S = { mastery: mastery || {} };
  return (
    <div className="kidexams" data-k="exams">
      <b>{t('Évaluations à venir')}</b>
      {exams.map(e => {
        const r = readiness(S, e);
        return (
          <div key={e.id} className="kidexam">
            <span className="grow">{examTitle(e, grade)}<small>{fdate(e.date + 'T12:00:00')} · {when(e.date)}{e.plan ? t(' · plan du coach') : ''}</small></span>
            <span className="pct">{(r.pct === null ? 0 : r.pct) + ' %'}</span>
          </div>
        );
      })}
    </div>
  );
}
