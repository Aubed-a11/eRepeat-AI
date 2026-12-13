import { t, COL } from './i18n.js';
import PROG from './programme.json';
/* Classes, matières et sujets de travail : ils suivent le programme officiel du Bénin (programme.json), du CP à la Terminale,
   pour toutes les séries. Chaque sujet garde sa source et son niveau de vérification (officiel, manuel, à vérifier).
   L'élève peut aussi écrire son propre sujet ou coller son cours. */

export const GRADES = [
  { id: 'cp', name: 'CP', cycle: 'Primaire' }, { id: 'ce1', name: 'CE1', cycle: 'Primaire' }, { id: 'ce2', name: 'CE2', cycle: 'Primaire' },
  { id: 'cm1', name: 'CM1', cycle: 'Primaire' }, { id: 'cm2', name: 'CM2', cycle: 'Primaire' },
  { id: '6e', name: '6e', cycle: 'Collège' }, { id: '5e', name: '5e', cycle: 'Collège' }, { id: '4e', name: '4e', cycle: 'Collège' }, { id: '3e', name: '3e', cycle: 'Collège' },
  { id: '2nde', name: '2nde', cycle: 'Lycée' }, { id: '1re', name: '1ère', cycle: 'Lycée' }, { id: 'tle', name: 'Terminale', cycle: 'Lycée' }
];
export const gradeName = id => { const g = GRADES.find(x => x.id === id); return g ? t(g.name) : ''; };
export const gradeLabel = id => { const g = GRADES.find(x => x.id === id); return g ? (g.id === 'tle' ? t('Terminale') : t('classe de ') + t(g.name)) : ''; };

export const SUBJECTS = [
  { id: 'm', name: 'Mathématiques', ic: 'M' },
  { id: 'f', name: 'Français', ic: 'F' },
  { id: 'n', name: 'Éducation scientifique et technologique', ic: 'S' },
  { id: 'o', name: 'Éducation sociale', ic: 'H' },
  { id: 'c', name: 'Physique-Chimie', ic: 'P' },
  { id: 'v', name: 'SVT', ic: 'V' },
  { id: 'a', name: 'Anglais', ic: 'A' },
  { id: 'h', name: 'Histoire-Géographie', ic: 'H' },
  { id: 'p', name: 'Philosophie', ic: 'Φ' },
  { id: 'e', name: 'Économie', ic: 'É' },
  { id: 't', name: 'Enseignements techniques', ic: 'T' },
  /* Ancienne matière regroupée, gardée pour les données existantes : le programme sépare maintenant PCT et SVT. */
  { id: 's', name: 'Sciences physiques et SVT', ic: 'S' }
];

/* Séries du lycée béninois : générales (A1, A2, B, C, D) et techniques (E, EA, F1 à F4, G1 à G3). Obligatoire en 1ère et en Terminale, facultative en 2nde. */
export const SERIES = PROG.series.map(x => ({ id: x.id, name: x.name, type: x.type }));
export const serieName = id => { const x = SERIES.find(v => v.id === id); return x ? x.id + COL + t(x.name) : ''; };
export const serieMode = grade => grade === '1re' || grade === 'tle' ? 'required' : grade === '2nde' ? 'optional' : 'none';
export const subjById = id => SUBJECTS.find(s => s.id === id) || null;
export const subjByName = n => SUBJECTS.find(s => s.name === n) || null;

/* Programme : sources et niveau de vérification de chaque entrée. */
export const PROGRAMME_SOURCES = PROG.sources;
export const PROGRAMME_VERSION = PROG.version;

const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const LEGACY_IC = { m_eq: 'x', m_calc: 'a', m_pyth: '△', f_fig: 'F', f_conj: 'C' };

/* Un sujet par notion du programme. Une même notion présente dans plusieurs séries ne donne qu'un sujet (séries réunies). */
export const TOPICS = [];
const SEEN = {};
PROG.entries.forEach(en => {
  const s = subjById(en.s);
  if (!s) return;
  en.sa.forEach(([saTitle, items]) => items.forEach(it => {
    const o = typeof it === 'string' ? { n: it } : it;
    const id = o.id || en.g + '_' + en.s + '_' + slug(o.n);
    const prev = SEEN[id];
    if (prev) { prev.series = prev.series && en.series ? [...new Set(prev.series.concat(en.series))] : null; return; }
    const tp = { id, grade: en.g, subj: s.id, subjName: s.name, name: o.n, ic: LEGACY_IC[id] || s.ic, gen: o.gen || null, series: en.series ? en.series.slice() : null, sa: saTitle, status: en.status, src: en.src };
    SEEN[id] = tp; TOPICS.push(tp);
  }));
});

/* serie non fourni : tous les sujets de la classe. serie fourni (ou null si l'élève n'en a pas) : seulement ceux de sa série. */
const inSerie = (t, serie) => serie === undefined || !t.series || (!!serie && t.series.includes(serie));
export const topicsFor = (grade, subj, serie) => TOPICS.filter(t => t.grade === grade && t.subj === subj && inSerie(t, serie));
export const topicsOfGrade = (grade, serie) => TOPICS.filter(t => t.grade === grade && inSerie(t, serie));
export const subjectsFor = (grade, serie) => SUBJECTS.filter(s => topicsFor(grade, s.id, serie).length);

/* Sujet libre : l'élève écrit son propre sujet. Une seule maîtrise par matière. */
export const freeId = subj => 'libre_' + subj;
const BY_ID = {};
TOPICS.forEach(t => { BY_ID[t.id] = t; });
export function CHN(id) {
  if (BY_ID[id]) return BY_ID[id];
  const m = /^libre_([mfsahcvpenot])$/.exec(id || '');
  if (m) { const s = subjById(m[1]); return { id, grade: null, subj: m[1], subjName: s.name, name: 'Autre sujet (' + s.name + ')', ic: s.ic, gen: null }; }
  return { id, grade: null, subj: '', subjName: '', name: String(id || ''), ic: '•', gen: null };
}
