import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { api, downloadFile } from '../lib/api.js';
import { useWorks, worksStore } from '../lib/data.js';
import { fdate, ftime } from '../lib/format.js';
import { useAuth, useToast } from '../context/App.jsx';
import { Banner, FileField, IcCheck, KindIc, Ring } from '../components/ui.jsx';
import { t, tf } from '../lib/i18n.js';
import AiPact from '../components/AiPact.jsx';

const L = 'ABCD';
const due = w => (w.due ? t(' · pour le ') + fdate(w.due + 'T12:00:00') : '');

export function SubStatus({ w }) {
  if (w.kind === 'cours') return <span className="kindtag">Cours</span>;
  const s = w.sub;
  if (!s) return <span className="st todo">À faire</span>;
  if (s.validated) return <span className="st ok">{s.total ? s.score + ' / ' + s.total : t('Vu')}</span>;
  return <span className="st todo">Envoyé</span>;
}

export function FileLine({ id, name, label = t('Document'), fallback = 'document' }) {
  const toast = useToast();
  return (
    <div className="fileline">
      <span className="sm2">{label} : {name || ''}</span>
      <button className="btn ghost sm" data-a="dlfile" onClick={() => downloadFile(id, name || fallback).catch(e => toast((e && e.message) || t('Téléchargement impossible.')))}>Télécharger</button>
    </div>
  );
}

export function ContentsCard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [works] = useWorks();
  if (works === null) return <div className="card" style={{ marginTop: 14 }}><h2>Cours et exercices de mon répétiteur</h2><p className="sub">Chargement…</p></div>;
  if (!works.length) return <div className="card" style={{ marginTop: 14 }}><h2>Cours et exercices de mon répétiteur</h2><p className="sub">Rien pour le moment. Donne ton matricule <b>{user.matricule || ''}</b> à ton répétiteur : ses cours et exercices apparaîtront ici.</p></div>;
  return (
    <div className="card" style={{ marginTop: 14 }}><h2>Cours et exercices de mon répétiteur</h2>
      {works.map(w => (
        <button key={w.id} className="chrow" data-a="openwork" onClick={() => nav('/cours/' + w.id)}>
          <KindIc kind={w.kind} />
          <span className="tx"><b>{w.title}</b><small>{w.subject} · {w.tutor ? w.tutor.name : ''}{due(w)}</small></span>
          <SubStatus w={w} />
        </button>
      ))}
    </div>
  );
}

export function TodoCard() {
  const nav = useNavigate();
  const [works] = useWorks();
  const p = (works || []).filter(w => w.kind === 'exercice' && !w.sub);
  if (!p.length) return null;
  return (
    <div className="card"><h2>Exercices à faire</h2>
      {p.slice(0, 3).map(w => (
        <div className="row2" key={w.id}>
          <div className="grow"><b>{w.title}</b><small>{w.subject} · {w.tutor ? w.tutor.name : ''}{due(w)}</small></div>
          <button className="btn sm" data-a="openwork" onClick={() => nav('/cours/' + w.id)}>Ouvrir</button>
        </div>
      ))}
    </div>
  );
}

/* Cours ou exercice ouvert par l'élève : il essaie seul, dit où il bloque, peut demander un indice si son répétiteur l'autorise.
   Le score et la correction n'arrivent qu'après la validation du répétiteur. */
function HintBox({ w, q, idx, onUsed }) {
  const toast = useToast();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    const m = msg.trim();
    if (!m || busy) return;
    const next = thread.concat({ role: 'user', content: m }).slice(-6);
    setThread(next); setMsg(''); setBusy(true);
    try { const r = await api('POST', '/works/' + w.id + '/hint', { q: idx, messages: next }); setThread(x => x.concat({ role: 'assistant', content: r.text }).slice(-6)); if (onUsed) onUsed(); }
    catch (e) { toast(e.message); setThread(x => x.slice(0, -1)); setMsg(m); }
    setBusy(false);
  }
  if (!open) return <button type="button" className="btn ghost sm" data-a="whint-open" data-q={idx} onClick={() => setOpen(true)}>Demander un indice</button>;
  if (!user.aiPact) return <AiPact compact />;
  return (
    <div className="hintbox" data-q={idx}>
      {thread.map((m, i) => <div key={i} className={'hmsg ' + m.role}>{m.content}</div>)}
      <div className="field"><label htmlFor={'wh' + idx}>Qu’est-ce que tu ne comprends pas ?</label><input className="in" id={'wh' + idx} maxLength={300} value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send(); }} /></div>
      <button type="button" className="btn sm" data-a="whint-send" data-q={idx} disabled={busy} onClick={send}>Envoyer</button>
      <p className="note">L’IA te donne des pistes, jamais la réponse. Ton répétiteur voit les indices que tu demandes.</p>
    </div>
  );
}

export function StudentWork() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [WK, setWK] = useState(null);
  const [gone, setGone] = useState(false);
  const [ans, setAns] = useState([]);
  const [notes, setNotes] = useState({});
  const [explain, setExplain] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [retry, setRetry] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const prefill = sub => {
    if (!sub) return;
    if (sub.text) setText(sub.text);
    setExplain(sub.explain || '');
    if (sub.results) setAns(sub.results.map(r => r.mine));
    const n = {}; (sub.stuck || []).forEach(x => { if (x.note) n[x.q] = x.note; }); setNotes(n);
  };
  useEffect(() => {
    let off = false;
    api('GET', '/works/' + id).then(r => { if (off) return; setWK(r); prefill(r.sub); }, e => { if (!off) { toast(e.message); setGone(true); } });
    return () => { off = true; };
  }, [id, toast]);

  if (gone) return <Navigate to="/exercices" replace />;
  const back = <button className="backlink" data-a="closework" onClick={() => nav('/exercices')}>Exercices</button>;
  if (!WK) return <>{back}<div className="card"><p className="sub">Chargement…</p></div></>;

  const w = WK.work, s = WK.sub, q = w.questions || [], showRes = s && !retry, mode = w.aiMode || 'hints';
  const setA = (i, v) => setAns(a => { const n = a.slice(); n[i] = v; return n; });
  async function submit() {
    if (busy) return;
    const body = { text };
    if (q.length) {
      for (let i = 0; i < q.length; i++) if (ans[i] === undefined) { toast(t('Réponds à toutes les questions, ou indique où tu bloques.')); return; }
      body.answers = ans.slice(0, q.length);
      body.stuck = Object.keys(notes).filter(k => notes[k] && notes[k].trim()).map(k => ({ q: +k, note: notes[k] }));
    }
    if (w.needExplain && explain.trim().length < 10) { toast(t('Explique en quelques mots comment tu as fait (10 lettres au moins).')); return; }
    body.explain = explain;
    if (file) body.file = { name: file.name, data: file.data };
    setBusy(true); setErr('');
    try {
      const r = await api('POST', '/submit/' + w.id, body);
      setWK({ ...WK, sub: r.sub }); setRetry(false); setFile(null);
      worksStore.load(true);
      toast(t('Travail envoyé à ton répétiteur.'));
    } catch (e) { toast(e.message); setErr(e.message); }
    setBusy(false);
  }
  const explainField = (
    <div className="field"><label htmlFor="wexplain">{w.needExplain ? t('Explique comment tu as fait (obligatoire)') : t('Explique comment tu as fait (facultatif)')}</label>
      <textarea className="in" id="wexplain" rows={3} maxLength={600} value={explain} onChange={e => setExplain(e.target.value)} placeholder={t('Avec tes mots : par quoi as-tu commencé ? Qu’est-ce qui t’a posé problème ?')} /></div>
  );
  const sentBox = (
    <div className="card" id="w-sent"><h2>Travail envoyé</h2>
      <p className="sub">Le {fdate(s && s.at)} à {ftime(s && s.at)}. Ton répétiteur va le regarder avec tes blocages. {mode === 'after' ? t('Tu verras la correction après sa validation.') : t('Tu verras ton résultat après sa validation.')}</p>
    </div>
  );

  return (
    <>
      {back}
      <span className={'kindtag' + (w.kind === 'exercice' ? ' ex' : '')}>{w.kind === 'cours' ? t('Cours') : t('Exercice')}</span>
      <h1 style={{ marginTop: 8 }}>{w.title}</h1>
      <p className="sub">{w.subject} · {w.tutor ? w.tutor.name : ''}{w.tutor && w.tutor.matricule ? ' (' + w.tutor.matricule + ')' : ''}{due(w)}</p>
      {w.body || w.hasFile ? <div className="card">{w.body ? <div className="pre">{w.body}</div> : null}{w.hasFile ? <FileLine id={w.fileId} name={w.fileName} /> : null}</div> : null}
      {w.kind === 'exercice' && !showRes ? (
        <div className="card" id="w-rule"><p className="sub" style={{ margin: 0 }}>
          {t('Essaie seul d’abord. Si tu bloques, dis-le : ce n’est pas une faute, c’est ce qui aide ton répétiteur à savoir quoi reprendre avec toi.')}{' '}
          {mode === 'none' ? t('Pour cet exercice, ton répétiteur a choisi : pas d’aide de l’IA.') : t('Si tu veux, tu peux demander un indice à l’IA : elle ne donne jamais la réponse.')}
        </p></div>
      ) : null}
      {w.kind === 'cours' ? null : q.length ? (
        showRes ? (
          <>
            {!s.validated ? (
              <>
                {sentBox}
                {q.map((qq, i) => {
                  const r = s.results[i], st = (s.stuck || []).find(x => x.q === i);
                  return (
                    <div className="card resq" key={i}>
                      <div className="q2">{i + 1}. {qq.q}</div>
                      <p className="sub" style={{ margin: '4px 0' }}>{r.blocked ? t('Tu as indiqué que tu bloquais.') : t('Ta réponse : ') + L[r.mine] + ' · ' + (qq.opts[r.mine] || '')}</p>
                      {st && st.note ? <p className="note">{t('Ton message : ')}{st.note}</p> : null}
                    </div>
                  );
                })}
                {s.explain ? <div className="card"><h2>Ton explication</h2><div className="pre">{s.explain}</div></div> : null}
                <button className="btn ghost block" data-a="wretry" onClick={() => { setRetry(true); prefill(s); }}>Modifier mon travail</button>
              </>
            ) : (
              <>
                <div className="card res"><h2>Ton résultat</h2><Ring p={s.total ? Math.round(100 * s.score / s.total) : 0} size={130} sub={s.score + ' / ' + s.total} /><Banner p={s.total ? Math.round(100 * s.score / s.total) : 0} />
                  {mode !== 'after' ? <p className="note" style={{ textAlign: 'center' }}>{t('Ton répétiteur va reprendre avec toi ce qui n’allait pas.')}</p> : null}</div>
                {q.map((qq, i) => {
                  const r = s.results[i];
                  return (
                    <div className="card resq" key={i}>
                      <div className="q2">{i + 1}. {qq.q}</div>
                      {r.blocked ? <p className="sub" style={{ margin: '4px 0' }}>{t('Tu avais indiqué que tu bloquais ici.')}</p> : null}
                      <div className="opts">
                        {qq.opts.map((o, j) => <div key={j} className={'opt' + (r.ans !== undefined ? (j === r.ans ? ' good' : j === r.mine && !r.ok ? ' bad' : '') : (j === r.mine ? (r.ok ? ' good' : ' bad') : ''))}><b>{L[j]}</b><span>{o}</span><i className="ck"><IcCheck /></i></div>)}
                      </div>
                      {r.expl ? <div className={'fb ' + (r.ok ? 'ok' : 'hint')}><b>{r.ok ? t('Exact !') : t('Explication')}</b>{r.expl}</div> : null}
                    </div>
                  );
                })}
              </>
            )}
          </>
        ) : (
          <>
            {q.map((qq, i) => (
              <div className="card resq" key={i} id={'wq' + i}>
                <div className="q2">{i + 1}. {qq.q}</div>
                <div className="opts">
                  {qq.opts.map((o, j) => (
                    <button key={j} className={'opt' + (ans[i] === j ? ' sel' : '')} data-a="wans" data-q={i} data-o={j} aria-pressed={ans[i] === j} onClick={() => setA(i, j)}>
                      <b>{L[j]}</b><span>{o}</span><i className="ck"><IcCheck /></i>
                    </button>
                  ))}
                </div>
                <div className="chips" style={{ marginTop: 8 }}><button type="button" className={'chip' + (ans[i] === -1 ? ' on' : '')} data-a="wstuck" data-q={i} aria-pressed={ans[i] === -1} onClick={() => setA(i, ans[i] === -1 ? undefined : -1)}>Je bloque sur cette question</button></div>
                {ans[i] === -1 || notes[i] ? <div className="field"><label htmlFor={'wn' + i}>Où est-ce que tu bloques ?</label><input className="in" id={'wn' + i} maxLength={200} value={notes[i] || ''} onChange={e => setNotes(n => ({ ...n, [i]: e.target.value }))} placeholder={t('Ex. : je ne sais pas par où commencer')} /></div> : null}
                {mode !== 'none' && w.ai ? <div style={{ marginTop: 8 }}><HintBox w={w} q={qq} idx={i} /></div> : null}
              </div>
            ))}
            <div className="card">{explainField}</div>
            <button className="btn big block" data-a="wsubmit" disabled={busy} onClick={submit}>Envoyer mes réponses</button>
          </>
        )
      ) : showRes ? (
        <>
          <div className="card"><h2>Ton travail a été rendu</h2><p className="sub">Le {fdate(s.at)} à {ftime(s.at)}.{s.validated ? t(' Ton répétiteur l’a vu.') : t(' Ton répétiteur va le regarder.')}</p>
            {s.text ? <div className="pre">{s.text}</div> : null}
            {s.hasFile ? <FileLine id={s.fileId} name={s.fileName} label={t("Fichier")} fallback="travail" /> : null}
            {s.explain ? <><h2 style={{ marginTop: 12 }}>Ton explication</h2><div className="pre">{s.explain}</div></> : null}
          </div>
          {!s.validated ? <button className="btn ghost block" data-a="wretry" onClick={() => { setRetry(true); prefill(s); }}>Modifier mon travail</button> : null}
        </>
      ) : (
        <div className="card"><h2>Ma réponse</h2>
          <div className="field"><label htmlFor="wtext">Écris ta réponse</label><textarea className="in" id="wtext" maxLength={3000} rows={6} value={text} onChange={e => setText(e.target.value)} /></div>
          <FileField id="wfile" label={t("Ou dépose une photo ou un PDF de ton travail")} file={file} onFile={setFile} onError={m => toast(m)} />
          {explainField}
          {mode !== 'none' && w.ai ? <div style={{ marginBottom: 8 }}><HintBox w={w} q={null} idx={null} /></div> : null}
          <div id="w-err" className={"err" + (err ? " on" : "")} role="alert">{err}</div>
          <button className="btn big block" data-a="wsubmit" disabled={busy} onClick={submit}>Envoyer mon travail</button>
        </div>
      )}
      {s && s.validated && (s.oral || []).length ? (
        <div className="card" id="w-oral"><h2>À expliquer en séance</h2>
          <p className="sub" style={{ margin: 0 }}>{s.oral[0] === -1 ? t('À la prochaine séance, ton répétiteur te demandera d’expliquer ton travail avec tes mots.') : tf('À la prochaine séance, ton répétiteur te demandera d’expliquer avec tes mots : {0}.', s.oral.map(i => t('question') + ' ' + (i + 1)).join(', '))} {t('Prépare-toi : relis ta démarche et ce qui t’a bloqué.')}</p>
        </div>
      ) : null}
      {s && s.feedback ? <div className="fb ok" role="status"><b>Commentaire de {w.tutor ? w.tutor.name : t('ton répétiteur')}</b>{s.feedback.text}</div> : null}
      {s && showRes ? <p className="note">Essai n° {s.attempts}.</p> : null}
    </>
  );
}
