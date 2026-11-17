import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAiOn } from '../lib/exo.js';
import { gradeName, serieMode, serieName } from '../lib/catalog.js';
import { GradeSelect } from '../components/Focus.jsx';
import { ROLE_LABEL } from '../lib/format.js';
import { useAuth, useToast } from '../context/App.jsx';
import { useStudent } from '../context/Student.jsx';
import { ConfirmButton } from '../components/ui.jsx';
import { t, tf } from '../lib/i18n.js';
import Prefs from '../components/Prefs.jsx';
import { LegalLinks } from './Legal.jsx';

let deferred = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('erepeat-install')); });
  window.addEventListener('appinstalled', () => { deferred = null; window.dispatchEvent(new Event('erepeat-install')); });
}
function useInstall() {
  const [can, setCan] = useState(!!deferred);
  useEffect(() => { const f = () => setCan(!!deferred); window.addEventListener('erepeat-install', f); f(); return () => window.removeEventListener('erepeat-install', f); }, []);
  return [can, async () => { if (!deferred) return; const d = deferred; deferred = null; setCan(false); d.prompt(); try { await d.userChoice; } catch (e) { /* ignoré */ } }];
}

function ProjectCard({ user, refreshMe, toast }) {
  const pr = user.project || {};
  const [goal, setGoal] = useState(pr.goal || '');
  const [why, setWhy] = useState(pr.why || '');
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try { await api('PUT', '/project', { goal, why }); await refreshMe(); toast(goal.trim() ? t('Projet enregistré.') : t('Projet effacé.')); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <div className="card" id="project"><h2>{t('Mon projet')}</h2>
      <p className="sub">{t('Ce que tu veux devenir ou réussir. Ton coach s’en sert pour te motiver, et tes parents et répétiteurs liés le voient.')}</p>
      <div className="field"><label htmlFor="pj-goal">{t('Mon objectif')}</label><input className="in" id="pj-goal" maxLength={120} placeholder={t('Ex. : devenir infirmière, réussir le BEPC')} value={goal} onChange={e => setGoal(e.target.value)} /></div>
      <div className="field"><label htmlFor="pj-why">{t('Pourquoi c’est important pour moi (facultatif)')}</label><textarea className="in" id="pj-why" rows={3} maxLength={240} value={why} onChange={e => setWhy(e.target.value)} /></div>
      <button className="btn block" data-a="project-save" disabled={busy} onClick={save}>{t('Enregistrer mon projet')}</button>
    </div>
  );
}

function ResetResults() {
  const { reset } = useStudent();
  const toast = useToast();
  return <ConfirmButton className="btn ghost" label={t("Effacer mes résultats")} confirmLabel={t("Confirmer l’effacement")} data-a="reset" onConfirm={() => { reset(); toast(t('Résultats effacés.')); }} />;
}

/* Changer de classe (et de série au lycée). Enregistre dès que le choix est complet. */
function ClassEditor({ user, setGrade, toast, done }) {
  const [g, setG] = useState(user.grade || '');
  const [sr, setSr] = useState(user.serie || '');
  async function save(grade, serie) {
    try { await setGrade(grade, serie); toast(tf("Classe mise à jour : {0}{1}.", gradeName(grade), serie ? t(', série ') + serie : '')); done(); } catch (e) { toast(e.message); }
  }
  function pickGrade(v) {
    setG(v);
    const m = serieMode(v);
    if (m === 'none') { setSr(''); save(v, ''); } else if (m === 'optional') save(v, sr); else if (sr) save(v, sr);
  }
  return <GradeSelect id="pf-grade" label={t("Ma classe")} value={g} onChange={pickGrade} serie={sr} onSerie={v => { setSr(v); save(g, v); }} />;
}

export default function Profile() {
  const { user, linked, refreshMe, logout, deleteAccount, setGrade } = useAuth();
  const nav = useNavigate();
  const aiOn = useAiOn();
  const [chg, setChg] = useState(false);
  const toast = useToast();
  const [canInstall, install] = useInstall();
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { refreshMe(); }, [refreshMe]);
  const r = user.role, stu = r === 'student';

  const copy = () => {
    const c = user.matricule; if (!c) return;
    try { navigator.clipboard.writeText(c).then(() => toast(t('Matricule copié.')), () => toast(t('Matricule : ') + c)); } catch (e) { toast(t('Matricule : ') + c); }
  };
  async function remove() {
    if (busy) return;
    setBusy(true); setErr('');
    try { await deleteAccount(pw); toast(t('Compte supprimé.')); return; }
    catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <>
      <div className="eyebrow">Compte</div><h1>Mon profil</h1>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="row2"><div className="grow"><b>{user.name}</b><small>{user.email}</small></div><span className="pill">{ROLE_LABEL[r]}</span></div>
        {stu ? (
          <>
            <div className="row2"><div className="grow"><b>Classe</b><small>{(gradeName(user.grade) || t('Non choisie')) + (user.serie ? t(' · série ') + serieName(user.serie) : '')}</small></div><button className="btn ghost sm" data-a="grade-edit" onClick={() => setChg(v => !v)}>{chg ? t('Fermer') : t('Changer')}</button></div>
            {chg ? <ClassEditor user={user} setGrade={setGrade} toast={toast} done={() => setChg(false)} /> : null}
            <div className="row2"><div><b>Sans Internet</b><small>Les exercices préparés sans IA restent disponibles hors connexion.</small></div></div>
            <div className="row2"><div><b>Tuteur IA</b><small>{aiOn === null ? t('Vérification…') : aiOn ? t('IA activée : exercices vérifiés et coach') : t('Pas encore activée : réponses de base seulement')}</small></div></div>
          </>
        ) : null}
        {canInstall ? <div className="row2"><div><b>Installer l’application</b><small>Ajoute eRepeat AI à l’écran d’accueil ou au bureau.</small></div><button className="btn sm" data-a="install" onClick={install}>Installer</button></div> : null}
      </div>
      {stu ? <ProjectCard key={(user.project && user.project.at) || 0} user={user} refreshMe={refreshMe} toast={toast} /> : null}
      <div className="card"><h2>Langue et apparence</h2><Prefs /></div>
      {user.admin ? <div className="card"><h2>{t('Espace Équipe')}</h2><p className="sub">{t('Examiner les candidatures des répétiteurs pour l’annuaire.')}</p><button className="btn block" data-a="team" onClick={() => nav('/equipe')}>{t('Ouvrir l’espace Équipe')}</button></div> : null}
      <div className="card"><h2>Mon matricule</h2>
        <p className="sub">{stu ? t('Ton matricule t’identifie sur la plateforme. Donne-le à tes parents (2 au maximum) et à tes répétiteurs (6 au maximum) : avec lui, ils peuvent suivre tes progrès. Tu peux retirer un parent à tout moment. Un répétiteur ne peut être retiré que par un de tes parents ou par lui-même.') : t('Votre matricule vous identifie sur la plateforme.')}</p>
        <div className="linkcode" aria-label="Matricule">{user.matricule || '…'}</div>
        <button className="btn ghost sm" data-a="copy" onClick={copy}>Copier le matricule</button>
        {stu ? (linked.length ? linked.map(l => (
          <div className="row2" key={l.linkId}>
            <div className="grow"><b>{l.name}</b><small>{l.role === 'parent' ? t('Parent') : t('Répétiteur')} · {l.matricule || ''}</small></div>
            {l.role === 'parent' ? <button className="btn ghost sm" data-a="unlink" onClick={async () => { try { await api('DELETE', '/link/' + l.linkId); toast(t('Liaison retirée.')); } catch (e) { toast(e.message); } refreshMe(); }}>Retirer</button> : <span className="pill">Géré par tes parents</span>}
          </div>
        )) : <p className="note">Aucun accès pour le moment.</p>) : null}
      </div>
      <div className="card"><h2>Confidentialité</h2>
        <p className="sub">{stu ? t('Tes résultats ne sont visibles que par toi et par les personnes que tu as liées à ton compte. Les échanges avec le coach sont gardés sur cet appareil. Quand l’IA est activée, ta question (et ton cours si tu l’as collé) est envoyée au service d’IA pour te répondre ; eRepeat AI ne les conserve pas.') : t('Vous ne voyez que les élèves qui vous ont donné leur code de liaison. Chacun peut retirer cet accès à tout moment.')}</p>
        <div className="actions col">
          <LegalLinks />
          <button className="btn ghost" data-a="logout" onClick={logout}>Se déconnecter</button>
          {stu ? <ResetResults /> : null}
          <button className="btn ghost" data-a="delacc" onClick={() => setDel(true)}>Supprimer mon compte</button>
        </div>
      </div>
      {del ? (
        <div className="card"><h2>Supprimer mon compte</h2>
          <p className="sub">Cette action est définitive : le compte, les résultats et les liaisons sont effacés.</p>
          <div className="field"><label htmlFor="dp">Mot de passe</label><input className="in" id="dp" type="password" autoFocus autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') remove(); }} /></div>
          <div id="au-err" className={"err" + (err ? " on" : "")} role="alert">{err}</div>
          <button className="btn danger block" data-a="delacc2" disabled={busy} onClick={remove}>Supprimer définitivement</button>
          <button className="btn ghost block" style={{ marginTop: 8 }} data-a="delcancel" onClick={() => { setDel(false); setPw(''); setErr(''); }}>Annuler</button>
        </div>
      ) : null}
    </>
  );
}
