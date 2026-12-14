/* Préparation d'une évaluation : interrogation, devoir, composition ou examen.
   L'élève indique la matière, la date et les notions. L'application calcule son niveau de préparation à partir de sa maîtrise,
   et propose un plan jour par jour jusqu'à la date. Le plan automatique se recalcule à chaque séance (il suit le niveau réel) ;
   le coach (IA) peut aussi préparer un plan personnalisé, enregistré avec l'évaluation. */
import { CHN, freeId, subjById } from './catalog.js';
import { P } from './student.js';
import { t, tf, isEn, COL } from './i18n.js';

const pad = n => (n < 10 ? '0' : '') + n;
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const todayIso = () => iso(new Date());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const EXAM_NAME = { cm2: 'CEP', '3e': 'BEPC', tle: 'BAC' };
export const KINDS = [
  { id: 'interro', name: 'Interrogation', min: 15 },
  { id: 'devoir', name: 'Devoir', min: 20 },
  { id: 'compo', name: 'Composition', min: 30 },
  { id: 'examen', name: 'Examen', min: 40 }
];
export const kindName = (kind, grade) => kind === 'examen' && EXAM_NAME[grade] ? EXAM_NAME[grade] : t((KINDS.find(k => k.id === kind) || KINDS[0]).name);
const CYCLE = { cp: .6, ce1: .6, ce2: .6, cm1: .7, cm2: .8, '6e': 1, '5e': 1, '4e': 1, '3e': 1.1, '2nde': 1.2, '1re': 1.3, tle: 1.4 };
const minutes = (exam, grade, f) => Math.max(10, Math.round(((KINDS.find(k => k.id === exam.kind) || KINDS[0]).min * (CYCLE[grade] || 1) * (f || 1)) / 5) * 5);

/* Nom affiché d'une notion : nom du programme, ou texte écrit par l'élève pour « autre notion ». */
export const notionName = (exam, id) => (id === freeId(exam.subj) ? exam.extra || CHN(id).name : t(CHN(id).name));

export function when(date) {
  const n = daysBetween(todayIso(), date);
  if (n < 0) return t('passée');
  if (n === 0) return t('aujourd’hui');
  if (n === 1) return t('demain');
  return isEn ? 'in ' + n + ' days' : 'dans ' + n + ' jours';
}

/* Niveau de préparation : moyenne de la maîtrise des notions (une notion jamais travaillée compte 0). */
export function readiness(s, exam) {
  const ids = exam.chaps || [];
  if (!ids.length) return { pct: null, seen: 0, total: 0 };
  const v = ids.map(id => P(s, id));
  return { pct: Math.round(100 * v.reduce((a, b) => a + (b || 0), 0) / ids.length), seen: v.filter(x => x !== null).length, total: ids.length };
}
export function readyLabel(r) {
  if (!r || r.pct === null) return { k: 'info', text: t('Ajoute les notions à préparer.') };
  if (r.seen < r.total) return { k: 'info', text: t('Commence par le diagnostic des notions jamais travaillées.') };
  if (r.pct >= 75) return { k: 'ok', text: t('Tu es prêt. Garde le rythme jusqu’au jour J.') };
  if (r.pct >= 55) return { k: 'mid', text: t('Presque prêt : renforce les notions encore fragiles.') };
  if (r.pct >= 30) return { k: 'mid', text: t('En bonne voie : continue ton plan chaque jour.') };
  return { k: 'bad', text: t('Il reste du travail : suis ton plan dès aujourd’hui.') };
}

export const ACTS = {
  diagnostic: { name: 'Diagnostic', tip: 'Réponds sans aide : le résultat montre ce que tu sais déjà.' },
  seance: { name: 'Séance guidée', tip: 'Relis la leçon, puis fais les exercices avec les indices si tu bloques.' },
  entrainement: { name: 'Entraînement', tip: 'Fais les exercices sans regarder ton cours, comme le jour de l’évaluation.' },
  revision: { name: 'Révision mélangée', tip: 'Plusieurs notions à la suite : c’est ce qui fixe le mieux ce que tu as appris.' },
  blanc: { name: 'Évaluation blanche', tip: 'Toutes les notions, sans indice et sans cours, en conditions réelles.' },
  repos: { name: 'Relecture légère', tip: 'Relis tes fiches et dors bien. Pas de nouvelle notion aujourd’hui.' }
};
export const actName = a => t((ACTS[a] || ACTS.seance).name);

/* Plan automatique : du jour présent à la veille de l'évaluation (21 jours au plus).
   Les notions jamais évaluées passent d'abord par un diagnostic, puis la plus faible est travaillée chaque jour,
   avec une révision mélangée tous les quatre jours et une évaluation blanche la veille. */
export function localPlan(s, exam, grade) {
  const today = todayIso(), left = daysBetween(today, exam.date), ids = (exam.chaps || []).slice();
  if (left < 0 || !ids.length) return [];
  if (left === 0) return [{ d: today, chaps: ids.slice(0, 3), act: 'repos', min: minutes(exam, grade, .5), tip: t(ACTS.repos.tip) }];
  const sim = {}; ids.forEach(id => { sim[id] = P(s, id); });
  const n = Math.min(left, 21), out = [];
  let last = null;
  for (let i = 0; i < n; i++) {
    const d = addDays(today, i);
    if (i === left - 1 && left > 1) { out.push({ d, chaps: ids.slice(0, 8), act: 'blanc', min: minutes(exam, grade, 1.3), tip: t(ACTS.blanc.tip) }); continue; }
    const never = ids.filter(id => sim[id] === null);
    if (never.length) {
      const pick = never.slice(0, 4);
      pick.forEach(id => { sim[id] = .4; });
      out.push({ d, chaps: pick, act: 'diagnostic', min: minutes(exam, grade, .8), tip: t(ACTS.diagnostic.tip) });
      continue;
    }
    const order = ids.slice().sort((a, b) => sim[a] - sim[b]);
    if (i % 4 === 3 && ids.length > 1) {
      const pick = order.slice(0, 3);
      pick.forEach(id => { sim[id] = Math.min(1, sim[id] + .05); });
      out.push({ d, chaps: pick, act: 'revision', min: minutes(exam, grade), tip: t(ACTS.revision.tip) });
      continue;
    }
    const w = order.find(id => id !== last) || order[0];
    const act = sim[w] < .6 ? 'seance' : 'entrainement';
    sim[w] = sim[w] + (1 - sim[w]) * .25; last = w;
    out.push({ d, chaps: [w], act, min: minutes(exam, grade), tip: t(ACTS[act].tip) });
  }
  return out;
}

/* Plan affiché : celui du coach s'il couvre encore des jours à venir, sinon le plan automatique. */
export function activePlan(s, exam, grade) {
  const today = todayIso();
  if (exam.coach && exam.coach.days) {
    const days = exam.coach.days.filter(d => d.d >= today && d.d < exam.date);
    if (days.length) return { src: 'coach', days };
  }
  return { src: 'auto', days: localPlan(s, exam, grade) };
}

/* Une journée du plan est faite si l'élève a travaillé l'une de ses notions ce jour-là. */
export function dayDone(s, day) {
  return s.hist.some(h => iso(new Date(h.t)) === day.d && day.chaps.includes(h.chap));
}

/* Paramètres de séance pour une journée du plan (null pour une relecture sans exercice). */
export function sessionFor(exam, day) {
  const free = freeId(exam.subj);
  /* « Autre notion » en premier : la séance lui donne le nom écrit par l'élève (et son cours). */
  const ids = day.chaps.filter(Boolean).sort((a, b) => (a === free ? -1 : b === free ? 1 : 0));
  if (!ids.length) return null;
  const one = ids[0];
  const extra = { subj: exam.subj, topicName: one === free ? exam.extra || '' : '', course: exam.course || '', back: '/preparation/' + exam.id };
  if (day.act === 'seance') return { mode: 'guided', chap: one, extra };
  if (day.act === 'entrainement') return { mode: 'free', chap: one, extra };
  if (ids.length === 1 && (day.act === 'revision' || day.act === 'repos')) return { mode: 'free', chap: one, extra };
  return { mode: 'diag', chap: one, extra: { ...extra, diag: ids } };
}

export function topErrors(s) {
  const c = {};
  s.hist.slice(-40).forEach(h => { if (h.tag) c[h.tag] = (c[h.tag] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3);
}

export const nextExam = list => (list || []).filter(e => e.date >= todayIso()).sort((a, b) => (a.date < b.date ? -1 : 1))[0] || null;
export const subjNameOf = exam => { const x = subjById(exam.subj); return x ? t(x.name) : ''; };
export const examTitle = (exam, grade) => kindName(exam.kind, grade) + (isEn ? ' in ' : ' de ') + subjNameOf(exam) + (exam.title ? COL + exam.title : '');
export { tf };
