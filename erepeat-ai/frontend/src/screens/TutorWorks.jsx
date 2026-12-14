import React, { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { CHN, SUBJECTS as CAT_SUBJECTS, gradeName, topicsOfGrade } from '../lib/catalog.js';
import { kidsStore, useKids, useWorks, worksStore } from '../lib/data.js';
import { fdate } from '../lib/format.js';
import { useToast } from '../context/App.jsx';
import { ConfirmButton, FileField, IcCheck, KindIc } from '../components/ui.jsx';
import { FileLine } from './Works.jsx';
import { t, tf } from '../lib/i18n.js';

const L = 'ABCD';
const SUBJECTS = ['Mathématiques', 'Français', 'Physique-Chimie', 'SVT', 'Anglais', 'Histoire-Géographie', 'Philosophie', 'Économie', 'Éducation scientifique et technologique', 'Éducation sociale', 'Enseignements techniques', 'Sciences physiques et SVT', 'Autre'];
const kindLabel = k => (k === 'cours' ? t('Cours') : t('Exercice'));
const newBld = () => ({ kind: 'cours', title: '', subject: 'Mathématiques', body: '', due: '', ids: null, qs: [], file: null, aiMode: 'hints', needExplain: true });
const MODES = [
  ['none', 'Aucune aide', 'L’élève travaille seul. Il peut écrire où il bloque.'],
  ['hints', 'Indices seulement', 'L’IA donne des pistes, jamais la réponse. Vous voyez chaque indice demandé. Le résultat n’apparaît qu’après votre validation.'],
  ['after', 'Correction après validation', 'Indices pendant le travail, puis les bonnes réponses et explications une fois que vous avez validé.']
];
export function AiPicker({ mode, explain, onMode, onExplain, noLabel }) {
  return (
    <div className="field" id="aipick">{noLabel ? null : <label>Aide de l’IA pour cet exercice</label>}
      <div className="chips" role="group" aria-label="Aide de l’IA">
        {MODES.map(m => <button key={m[0]} type="button" className={'chip' + (mode === m[0] ? ' on' : '')} data-a="aimode" data-v={m[0]} aria-pressed={mode === m[0]} onClick={() => onMode(m[0])}>{m[1]}</button>)}
      </div>
      <p className="note">{(MODES.find(m => m[0] === mode) || MODES[1])[2]}</p>
      <label className="check"><input type="checkbox" data-a="needexplain" checked={!!explain} onChange={e => onExplain(e.target.checked)} /><span>Demander à l’élève d’expliquer sa démarche avant d’envoyer</span></label>
    </div>
  );
}

function Builder({ kids, onClose, onDone }) {
  const toast = useToast();
  const [b, setB] = useState(newBld);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setB(x => ({ ...x, [k]: v }));
  const ids = b.ids || kids.map(k => k.studentId);
  const setQ = (i, patch) => setB(x => ({ ...x, qs: x.qs.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const setOpt = (i, o, v) => setB(x => ({ ...x, qs: x.qs.map((q, j) => (j === i ? { ...q, opts: q.opts.map((t, k) => (k === o ? v : t)) } : q)) }));
  const toggle = id => set('ids', ids.includes(id) ? ids.filter(x => x !== id) : ids.concat(id));

  async function publish() {
    if (busy) return;
    setErr('');
    if (!ids.length) { setErr(t('Choisis au moins un élève.')); return; }
    const p = { kind: b.kind, title: b.title, subject: b.subject, body: b.body, due: b.due || undefined, studentIds: ids };
    if (b.kind === 'exercice') { p.questions = b.qs.map(q => ({ q: q.q, opts: q.opts, ans: q.ans, expl: q.expl })); p.aiMode = b.aiMode; p.needExplain = b.needExplain; }
    if (b.file) p.file = { name: b.file.name, data: b.file.data };
    setBusy(true);
    try { await api('POST', '/works', p); await worksStore.load(true); toast(t('Publié : vos élèves peuvent travailler en ligne.')); onDone(); }
    catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <div className="card" style={{ marginTop: 14 }}><h2>Nouveau contenu</h2>
      <div className="chips" role="group" aria-label="Type de contenu">
        {['cours', 'exercice'].map(k => <button key={k} type="button" className={'chip' + (b.kind === k ? ' on' : '')} data-a="bkind" data-k={k} aria-pressed={b.kind === k} onClick={() => set('kind', k)}>{kindLabel(k)}</button>)}
      </div>
      <div className="field"><label htmlFor="b-title">Titre</label><input className="in" id="b-title" maxLength={120} value={b.title} onChange={e => set('title', e.target.value)} placeholder="Ex. Théorème de Pythagore" /></div>
      <div className="field"><label htmlFor="b-sub">Matière</label><select className="in" id="b-sub" value={b.subject} onChange={e => set('subject', e.target.value)}>{SUBJECTS.map(x => <option key={x}>{x}</option>)}</select></div>
      <div className="field"><label htmlFor="b-body">{b.kind === 'cours' ? t('Contenu du cours') : t('Consigne de l’exercice')}</label><textarea className="in" id="b-body" rows={6} maxLength={8000} value={b.body} onChange={e => set('body', e.target.value)} placeholder={b.kind === 'cours' ? t('Écrivez ici votre leçon, avec des exemples.') : t('Écrivez ici l’énoncé.')} /></div>
      <FileField id="bfile" label={t("Document à joindre (facultatif)")} file={b.file} onFile={f => set('file', f)} onError={m => toast(m)} />
      <div className="field"><label htmlFor="b-due">Pour le (facultatif)</label><input className="in" type="date" id="b-due" value={b.due} onChange={e => set('due', e.target.value)} /></div>
      <div className="field"><label>Destinataires</label>
        {kids.map(k => <label className="check" key={k.studentId}><input type="checkbox" data-a="btarget" checked={ids.includes(k.studentId)} onChange={() => toggle(k.studentId)} /><span>{k.name} <small>{k.matricule || ''}</small></span></label>)}
      </div>
      {b.kind === 'exercice' ? <AiPicker mode={b.aiMode} explain={b.needExplain} onMode={v => set('aiMode', v)} onExplain={v => set('needExplain', v)} /> : null}
      {b.kind === 'exercice' ? (
        <>
          <h2 style={{ marginTop: 6 }}>Questions à choix (correction automatique)</h2>
          <p className="sub">Touchez la lettre de la bonne réponse. Sans question, l’élève répond par écrit ou dépose une photo de son travail.</p>
          <p className="note">Rédigez vous-même vos questions et vos bonnes réponses : ce sont elles qui montrent ce que votre élève a compris. eRepeat AI ne fabrique pas de sujets à votre place.</p>
          {b.qs.map((q, i) => (
            <div className="qb" key={i}>
              <div className="field"><label htmlFor={'bq' + i + 'q'}>Question {i + 1}</label><textarea className="in" id={'bq' + i + 'q'} rows={2} maxLength={300} value={q.q} onChange={e => setQ(i, { q: e.target.value })} /></div>
              {[0, 1, 2, 3].map(o => (
                <div className="optrow" key={o}>
                  <button type="button" className={'radio' + (q.ans === o ? ' on' : '')} data-a="bans" data-q={i} data-o={o} aria-pressed={q.ans === o} aria-label={t('Bonne réponse : ') + L[o]} onClick={() => setQ(i, { ans: o })}>{q.ans === o ? <IcCheck /> : L[o]}</button>
                  <input className="in" id={'bq' + i + 'o' + o} maxLength={120} placeholder={t('Réponse ') + L[o] + (o > 1 ? ' (facultative)' : '')} value={q.opts[o] || ''} onChange={e => setOpt(i, o, e.target.value)} />
                </div>
              ))}
              <div className="field"><label htmlFor={'bq' + i + 'e'}>Explication (facultative)</label><input className="in" id={'bq' + i + 'e'} maxLength={300} value={q.expl || ''} onChange={e => setQ(i, { expl: e.target.value })} /></div>
              <button type="button" className="btn ghost sm" data-a="bqdel" data-q={i} onClick={() => setB(x => ({ ...x, qs: x.qs.filter((_, j) => j !== i) }))}>Supprimer cette question</button>
            </div>
          ))}
          <button type="button" className="btn ghost block" data-a="bqadd" onClick={() => { if (b.qs.length >= 20) { toast('20 questions au maximum.'); return; } setB(x => ({ ...x, qs: x.qs.concat({ q: '', opts: ['', '', '', ''], ans: 0, expl: '' }) })); }}>+ Ajouter une question</button>
        </>
      ) : null}
      <div id="bld-err" className={"err" + (err ? " on" : "")} role="alert">{err}</div>
      <div className="actions"><button className="btn ghost" data-a="bcancel" onClick={onClose}>Annuler</button><button className="btn" data-a="bpub" disabled={busy} onClick={publish}>Publier</button></div>
    </div>
  );
}

function Assign({ kids, reload }) {
  const toast = useToast();
  const [si, setSi] = useState(0);
  const [chap, setChap] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const k = kids[si] || kids[0];
  const list = topicsOfGrade((k && k.grade) || '3e', k && k.grade ? (k.serie || null) : undefined);
  const chapOk = list.some(t => t.id === chap) ? chap : (list[0] && list[0].id) || '';
  async function assign() {
    if (!k || busy) return;
    setBusy(true);
    try { await api('POST', '/assign', { studentId: k.studentId, chap: chapOk, note }); setNote(''); await reload(); toast(tf("Devoir envoyé à {0}.", k.name)); }
    catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <>
      <div className="card" style={{ marginTop: 0 }}><h2>Donner un sujet à réviser</h2><p className="sub" style={{ margin: 0 }}>Donnez un sujet de la classe de l’élève : il apparaît sur l’accueil de l’élève, avec la séance guidée de l’IA.</p></div>
      <div className="card"><h2>Choisir le sujet</h2>
        <div className="field"><label htmlFor="tk-st">Élève</label><select className="in" id="tk-st" value={si} onChange={e => setSi(+e.target.value)}>{kids.map((x, i) => <option key={x.studentId} value={i}>{x.name}{x.grade ? ' (' + gradeName(x.grade) + ')' : ''}</option>)}</select></div>
        <div className="field"><label htmlFor="tk-ch">Sujet</label><select className="in" id="tk-ch" value={chapOk} onChange={e => setChap(e.target.value)}>{CAT_SUBJECTS.map(sj => { const l = list.filter(t => t.subj === sj.id); return l.length ? <optgroup key={sj.id} label={sj.name}>{l.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup> : null; })}</select></div>
        <div className="field"><label htmlFor="tk-nt">Consigne (facultatif)</label><input className="in" id="tk-nt" maxLength={200} value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') assign(); }} placeholder="Ex. À finir avant jeudi" /></div>
        <button className="btn block" data-a="assign" disabled={busy} onClick={assign}>Donner le devoir</button>
      </div>
      {kids.map(x => {
        const l = (x.assignments || []).slice().reverse();
        if (!l.length) return null;
        return (
          <div className="card" key={x.studentId}><h2>{x.name}</h2>
            {l.map(a => (
              <div className="row2" key={a.id}>
                <div className="grow"><b>{CHN(a.chap).name}</b><small>{a.note ? a.note + ' · ' : ''}{new Date(a.at).toLocaleDateString('fr-FR')}</small></div>
                <span className={'st ' + (a.doneAt ? 'ok' : 'todo')}>{a.doneAt ? t('Fait') : t('À faire')}</span>
                <ConfirmButton label="×" confirmLabel={t("Sûr ?")} aria-label="Supprimer le devoir" data-a="delasg" onConfirm={async () => { try { await api('DELETE', '/assignments/' + a.id); } catch (e) { toast(e.message); } reload(); }} />
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

export function TutorWorks() {
  const nav = useNavigate();
  const [kids, reloadKids] = useKids();
  const [works] = useWorks();
  const [open, setOpen] = useState(false);
  const h = <><h1>Contenus</h1><p className="sub">Publiez des cours et des exercices : vos élèves y travaillent en ligne.</p></>;
  if (kids === null) return <>{h}<div className="card"><p className="sub">Chargement…</p></div></>;
  if (!kids.length) return <>{h}<div className="card" style={{ marginTop: 14 }}><p>Ajoutez d’abord un élève avec son matricule, dans l’onglet « Mes élèves ».</p></div></>;
  return (
    <>
      {h}
      {open ? <Builder kids={kids} onClose={() => setOpen(false)} onDone={() => setOpen(false)} /> : <button className="btn big block" style={{ margin: '14px 0' }} data-a="bopen" onClick={() => setOpen(true)}>+ Nouveau cours ou exercice</button>}
      <div className="card"><h2>Mes contenus</h2>
        {works === null ? <p className="sub">Chargement…</p> : works.length ? works.map(w => (
          <button key={w.id} className="chrow" data-a="openwork" onClick={() => nav('/contenus/' + w.id)}>
            <KindIc kind={w.kind} />
            <span className="tx"><b>{w.title}</b><small>{kindLabel(w.kind)} · {w.subject} · {w.targets.map(t => t.name).join(', ')}{w.kind === 'exercice' ? t(' · rendus : ') + w.done + ' / ' + w.targets.length : ''}</small></span>
            {w.toReview ? <span className="st todo">{tf('{0} à valider', w.toReview)}</span> : w.kind === 'exercice' && w.done ? <span className="st ok">{t('À jour')}</span> : null}
          </button>
        )) : <p className="sub">Aucun contenu publié pour le moment.</p>}
      </div>
      <Assign kids={kids} reload={reloadKids} />
    </>
  );
}

/* Il y a quelque chose à reprendre : travail écrit, réponse fausse ou blocage. Le serveur exige alors un commentaire du répétiteur (retour n° 4). */
const toRevisit = (s, w) => {
  const qs = w.questions || [];
  if (!qs.length) return true;
  return (s.stuck || []).length > 0 || qs.some((q, i) => !s.results[i].ok);
};

function Feedback({ s, w, onSent }) {
  const toast = useToast();
  const qs = w.questions || [];
  const [v, setV] = useState(s.feedback ? s.feedback.text : '');
  const [oral, setOral] = useState(() => s.oral || []);
  const need = toRevisit(s, w);
  const call = async (body, msg) => { try { await api('POST', '/submissions/' + s.id + '/validate', body); toast(msg); onSent(); } catch (e) { toast(e.message); } };
  const flip = i => setOral(o => (o.includes(i) ? o.filter(x => x !== i) : o.concat(i).sort((a, b) => a - b)));
  return (
    <>
      <div className="field" style={{ marginTop: 8 }}><label htmlFor={'fb-' + s.id}>{need ? t('Votre commentaire (obligatoire pour valider)') : t('Votre commentaire')}</label><textarea className="in" id={'fb-' + s.id} rows={2} maxLength={600} value={v} onChange={e => setV(e.target.value)} placeholder={t('Ce qui est compris, ce qui est à reprendre, avec vos mots.')} /></div>
      {!s.validated ? (
        <div className="field"><label>{t('À faire expliquer à l’oral à la prochaine séance (facultatif)')}</label>
          {qs.length
            ? <div className="chips" role="group" aria-label={t('Questions à expliquer en séance')}>{qs.map((q, i) => <button key={i} type="button" className={'chip' + (oral.includes(i) ? ' on' : '')} data-a="oral" data-q={i} aria-pressed={oral.includes(i)} onClick={() => flip(i)}>{t('Question') + ' ' + (i + 1)}</button>)}</div>
            : <label className="check"><input type="checkbox" data-a="oral" checked={oral.includes(-1)} onChange={() => flip(-1)} /><span>{t('Lui demander d’expliquer ce travail en séance')}</span></label>}
          <p className="note">{t('Utile si une réponse juste semble copiée : l’élève et ses parents verront ce qui sera demandé.')}</p>
        </div>
      ) : (s.oral || []).length ? <p className="sm2">{t('À expliquer en séance : ')}{s.oral[0] === -1 ? t('tout le travail') : s.oral.map(i => i + 1).join(', ')}</p> : null}
      <div className="actions">
        {s.validated
          ? <button className="btn ghost sm" data-a="reopen" onClick={() => call({ on: false }, t('Travail rouvert : l’élève peut le refaire.'))}>Rouvrir pour que l’élève le refasse</button>
          : <button className="btn sm" data-a="validate" onClick={() => { if (need && v.trim().length < 10) { toast(t('Écrivez votre propre commentaire avant de valider (10 lettres au moins) : ce qui est compris, ce qui est à reprendre.')); return; } call({ text: v, oral }, t('Validé : l’élève voit maintenant son résultat.')); }}>Valider et libérer le résultat</button>}
        <button className="btn ghost sm" data-a="fbsend" onClick={async () => { try { await api('POST', '/submissions/' + s.id + '/feedback', { text: v }); toast(t('Commentaire envoyé.')); onSent(); } catch (e) { toast(e.message); } }}>Envoyer le commentaire</button>
      </div>
    </>
  );
}

/* Ce que le répétiteur doit voir pour savoir quoi reprendre : réponses, blocages écrits, explication, indices demandés, tentatives. */
function Trace({ s, w }) {
  const qs = w.questions || [];
  const stuckBy = {}; (s.stuck || []).forEach(x => { stuckBy[x.q] = x.note; });
  const hintBy = {}; (s.hints || []).forEach(h => { const k = h.q === null ? 'x' : h.q; hintBy[k] = (hintBy[k] || []).concat(h.ask); });
  return (
    <div className="trace" data-k={s.id}>
      {qs.length ? <div className="sm2" style={{ margin: '6px 0' }}>{t('Questions à reprendre : ')}{qs.map((q, i) => ((s.results[i].blocked || !s.results[i].ok || stuckBy[i] !== undefined) ? i + 1 : null)).filter(Boolean).join(', ') || t('aucune')}</div> : null}
      {qs.map((q, i) => {
        const r = s.results[i], hs = hintBy[i] || [];
        const flag = r.blocked ? t('bloqué') : r.ok ? t('juste') : t('faux');
        return (
          <div className="tq" key={i} data-q={i}>
            <div><b>{i + 1}.</b> {q.q} <span className={'st ' + (r.ok ? 'ok' : 'todo')}>{flag}</span></div>
            <div className="sm2">{r.blocked ? t('Pas de réponse') : t('Réponse de l’élève : ') + L[r.mine] + ' · ' + (q.opts[r.mine] || '')}{r.ok ? '' : t(' · bonne réponse : ') + L[r.ans] + ' · ' + (q.opts[r.ans] || '')}</div>
            {stuckBy[i] ? <div className="tnote">{t('Où il bloque : ')}{stuckBy[i]}</div> : null}
            {hs.length ? <div className="sm2">{t('Indices demandés (')}{hs.length}{t(') : ')}{hs.join(' / ')}</div> : null}
          </div>
        );
      })}
      {(hintBy.x || []).length ? <div className="sm2">{t('Indices demandés : ')}{hintBy.x.join(' / ')}</div> : null}
      {s.explain ? <div className="tnote"><b>{t('Explication de l’élève : ')}</b>{s.explain}</div> : null}
      <div className="sm2">{t('Tentatives : ')}{s.attempts} · {t('indices : ')}{(s.hints || []).length}</div>
    </div>
  );
}

function ModeCard({ w, onChanged }) {
  const toast = useToast();
  const save = async patch => { try { await api('PUT', '/works/' + w.id + '/settings', patch); onChanged(); } catch (e) { toast(e.message); } };
  return <div className="card" id="modecard"><h2>Aide de l’IA pour cet exercice</h2><AiPicker noLabel mode={w.aiMode} explain={w.needExplain} onMode={v => save({ aiMode: v })} onExplain={v => save({ needExplain: v })} /></div>;
}

export function TutorWorkDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [WK, setWK] = useState(null);
  const [gone, setGone] = useState(false);
  const load = React.useCallback(() => api('GET', '/works/' + id).then(setWK, e => { toast(e.message); setGone(true); }), [id, toast]);
  React.useEffect(() => { load(); }, [load]);
  if (gone) return <Navigate to="/contenus" replace />;
  const back = <button className="backlink" data-a="closework" onClick={() => nav('/contenus')}>Contenus</button>;
  if (!WK) return <>{back}<div className="card"><p className="sub">Chargement…</p></div></>;
  const w = WK.work;
  return (
    <>
      {back}
      <span className={'kindtag' + (w.kind === 'exercice' ? ' ex' : '')}>{kindLabel(w.kind)}</span>
      <h1 style={{ marginTop: 8 }}>{w.title}</h1>
      <p className="sub">{w.subject}{w.due ? t(' · pour le ') + fdate(w.due + 'T12:00:00') : ''} · {w.targets.map(t => t.name).join(', ')}</p>
      {w.body || w.hasFile ? <div className="card">{w.body ? <div className="pre">{w.body}</div> : null}{w.hasFile ? <FileLine id={w.fileId} name={w.fileName} /> : null}</div> : null}
      {w.questions.length ? (
        <div className="card"><h2>Questions</h2>
          {w.questions.map((q, i) => (
            <div className="resq" key={i}><div className="q2">{i + 1}. {q.q}</div>
              <div className="opts">{q.opts.map((o, j) => <div key={j} className={'opt' + (j === q.ans ? ' good' : '')}><b>{L[j]}</b><span>{o}</span></div>)}</div>
            </div>
          ))}
        </div>
      ) : null}
      {w.kind === 'exercice' ? <ModeCard w={w} onChanged={load} /> : null}
      {w.kind === 'exercice' ? (
        <div className="card"><h2>Travaux rendus ({w.submissions.length} / {w.targets.length})</h2>
          {w.targets.map(tg => {
            const s = w.submissions.find(x => x.student && x.student.id === tg.id);
            if (!s) return <div className="row2" key={tg.id}><div className="grow"><b>{tg.name}</b><small>{tg.matricule || ''}</small></div><span className="st todo">Pas rendu</span></div>;
            return (
              <div key={tg.id} style={{ borderTop: '1px solid var(--line)', padding: '12px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <div><b>{tg.name}</b><div className="sm2">{tg.matricule || ''} · rendu le {fdate(s.at)} · essai {s.attempts}</div></div>
                  <span className={'st ' + (s.validated ? 'ok' : 'todo')}>{(s.total ? s.score + ' / ' + s.total + ' · ' : '') + (s.validated ? t('validé') : t('à valider'))}</span>
                </div>
                <Trace s={s} w={w} />
                {s.text ? <div className="pre" style={{ margin: '8px 0' }}>{s.text}</div> : null}
                {s.hasFile ? <FileLine id={s.fileId} name={s.fileName} label={t("Fichier")} fallback="travail" /> : null}
                <Feedback s={s} w={w} onSent={load} />
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="card">
        <ConfirmButton label={t("Supprimer ce contenu")} confirmLabel={t("Confirmer la suppression")} data-a="delwork" onConfirm={async () => { try { await api('DELETE', '/works/' + w.id); toast(t('Contenu supprimé.')); } catch (e) { toast(e.message); } worksStore.load(true); nav('/contenus'); }} />
      </div>
    </>
  );
}
