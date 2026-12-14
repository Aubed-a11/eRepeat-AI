import React from 'react';
import { P } from '../lib/student.js';
import { t } from '../lib/i18n.js';

import { BarChart3, BookOpen, CalendarCheck, Check, Clock, FileText, Home, Mail, MessageCircle, NotebookPen, PencilLine, Search, Target, User, Users } from 'lucide-react';

/* Icônes : jeu lucide-react, trait de 1,9, couleur héritée du texte. */
const I = C => function Icon(p) { return <C aria-hidden="true" strokeWidth={1.9} {...p} />; };
export const IcTarget = I(Target);
export const IcCal = I(CalendarCheck);
export const IcBars = I(BarChart3);
export const IcCheck = I(Check);
export const IcClock = I(Clock);
export const IcPeople = I(Users);
export const IcMail = I(Mail);
export const IcCourse = I(BookOpen);
export const IcExercise = I(PencilLine);
const ti = C => <C aria-hidden="true" strokeWidth={1.9} />;
export const TAB_ICONS = { home: ti(Home), train: ti(NotebookPen), coach: ti(MessageCircle), prog: ti(BarChart3), me: ti(User), dir: ti(Search), works: ti(FileText), kids: ti(Users) };
/* Pastille d'un contenu du répétiteur : livre pour un cours, crayon pour un exercice. */
export const KindIc = ({ kind }) => <span className={'ic kind ' + (kind === 'cours' ? 'k-c' : 'k-e')}>{kind === 'cours' ? <IcCourse /> : <IcExercise />}</span>;

export const Tile = ({ icon, value, label }) => (
  <div className="stat">{icon}<strong>{value}</strong><span>{label}</span></div>
);

export function Ring({ p, size, sub }) {
  const c = 2 * Math.PI * 42, v = p === null || p === undefined ? 0 : p;
  return (
    <div className={'ring' + (size < 90 ? ' sm' : '')} role="img" aria-label={p === null || p === undefined ? t('Pas encore de résultat') : p + ' pour cent'} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="none" style={{ stroke: 'var(--track)' }} strokeWidth="10" />
        {v > 0 && <circle cx="50" cy="50" r="42" fill="none" stroke="#22a55a" strokeWidth="10" strokeLinecap="round" strokeDasharray={(c * v / 100).toFixed(1) + ' ' + c.toFixed(1)} transform="rotate(-90 50 50)" />}
      </svg>
      <div className="rv"><b>{p === null || p === undefined ? '0%' : p + '%'}</b>{sub ? <small>{sub}</small> : null}</div>
    </div>
  );
}

export function Banner({ p }) {
  const k = p === null || p === undefined ? ['info', t('Fais ton diagnostic pour démarrer.')] : p >= 70 ? ['ok', t('Excellent travail !')] : p >= 45 ? ['mid', t('Bonne progression, continue !')] : ['mid', t('Chaque exercice te fait avancer.')];
  return <div className={'banner ' + k[0]}><IcCheck /><span>{k[1]}</span></div>;
}

export function MastBar({ value }) {
  const v = typeof value === 'number' ? Math.round(value * 100) : 0;
  return <div className={'bar ' + (typeof value !== 'number' ? '' : value < .45 ? 'bad' : value < .7 ? 'warn' : '')}><i style={{ width: v + '%' }} /></div>;
}

/* Liste de sujets avec maîtrise. aiOn : l'IA du serveur est activée (sert à signaler les sujets sans exercices prêts). */
export function TopicRows({ list, s, onPick, sel, aiOn, hasLocal }) {
  return list.map(c => {
    const p = P(s, c.id);
    const note = p === null ? t(' · pas encore évalué') : '';
    const src = hasLocal ? (hasLocal(c.id) ? '' : aiOn === false ? t(' · exercices IA bientôt') : '') : '';
    return (
      <button key={c.id} className={'chrow' + (sel === c.id ? ' sel' : '')} data-a="guided" data-c={c.id} aria-pressed={sel === c.id} onClick={() => onPick(c)}>
        <span className="ic">{c.ic}</span>
        <span className="tx"><b>{c.name}</b><small>{c.subjName}{note}{src}</small><MastBar value={p === null ? undefined : p} /></span>
        <span className="pct">{p === null ? '0%' : Math.round(p * 100) + '%'}</span>
      </button>
    );
  });
}

export const Eyebrow = ({ children }) => <div className="eyebrow">{children}</div>;

/* Bouton à double validation (suppression, retrait) : un premier appui arme, le second confirme. */
export function ConfirmButton({ label, confirmLabel, onConfirm, className = 'btn ghost sm', ...rest }) {
  const [armed, setArmed] = React.useState(false);
  React.useEffect(() => { if (!armed) return undefined; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return (
    <button className={className + (armed ? ' danger' : '')} {...rest} onClick={() => { if (!armed) { setArmed(true); return; } setArmed(false); onConfirm(); }}>
      {armed ? confirmLabel : label}
    </button>
  );
}

export function FileField({ id, label, file, onFile, onError }) {
  const [name, setName] = React.useState(file ? file.name : '');
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <label className="filebtn">
        <input className="vh" type="file" id={id} accept="application/pdf,image/png,image/jpeg,image/webp"
          onChange={async e => {
            const f = e.target.files && e.target.files[0];
            if (!f) { onFile(null); setName(''); return; }
            try { const x = await (await import('../lib/api.js')).readFile(f); onFile(x); setName(x.name + ' (' + Math.max(1, Math.round(x.size / 1024)) + t(' Ko)')); }
            catch (er) { onError(er.message); e.target.value = ''; }
          }} />
        <span className="btn ghost sm">Choisir un fichier</span>
      </label>
      <span className="sm2" id={id + '-n'}>{name || t('Aucun fichier choisi')} · PDF, PNG, JPEG ou WEBP, 3 Mo maximum</span>
    </div>
  );
}
