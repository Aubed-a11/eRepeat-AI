'use strict';
/*
 * Programme officiel du Bénin (CP à Terminale, séries générales et techniques) pour l'IA d'eRepeat AI.
 *
 * Ce n'est pas un ré-entraînement du modèle : à chaque demande (exercices, coach, indices, vérification),
 * le serveur ajoute aux consignes le programme de la classe, de la série et de la matière de l'élève,
 * pour que l'IA reste dans ce qui est enseigné, avec le vocabulaire des situations d'apprentissage (SA).
 *
 * Source unique : frontend/src/lib/programme.json (le même fichier sert au catalogue de l'application).
 * Chaque entrée porte sa source et son niveau de vérification (officiel, manuel, a_verifier).
 */
const fs = require('fs');
const path = require('path');

function loadData() {
  const tries = [process.env.PROGRAMME_FILE, path.join(__dirname, '..', 'frontend', 'src', 'lib', 'programme.json'), path.join(__dirname, 'programme.json')].filter(Boolean);
  for (const f of tries) {
    try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* fichier suivant */ }
  }
  console.warn('Programme béninois introuvable : l’IA fonctionnera sans le référentiel des programmes.');
  return { subjects: {}, series: [], sources: {}, entries: [] };
}
const DATA = loadData();

/* Séries : [id, nom] (générales puis techniques). Valeur de secours si le fichier manque. */
const SERIES = DATA.series.length ? DATA.series.map(s => [s.id, s.name]) : [
  ['A1', 'Lettres et langues'], ['A2', 'Lettres et sciences humaines'], ['B', 'Sciences économiques et sociales'],
  ['C', 'Mathématiques et sciences physiques'], ['D', 'Sciences de la vie et de la terre']
];
const SUBJECT_NAMES = Object.values(DATA.subjects);

/* Nom de matière (tel qu'envoyé par l'application) vers les codes du programme. */
function codes(subject) {
  if (subject === 'Sciences physiques et SVT') return ['c', 'v', 'n'];
  return Object.keys(DATA.subjects).filter(k => DATA.subjects[k] === subject);
}
const strip = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const inSerie = (e, serie) => !e.series || !serie || e.series.includes(serie);

/* Entrées du programme pour une classe, une matière et une série (sans série : toutes les séries de la classe). */
function entries(grade, subject, serie) {
  const cs = codes(subject);
  return DATA.entries.filter(e => e.g === grade && cs.includes(e.s) && inSerie(e, serie));
}

/* Texte prêt à insérer dans les consignes de l'IA (borné en taille). */
function context(o, budget) {
  const list = entries(o.grade, o.subject, o.serie);
  if (!list.length) return '';
  const max = budget || 1600, topic = strip(o.topic);
  const lines = [], seen = new Set();
  let current = '';
  list.forEach(e => e.sa.forEach(([title, items]) => {
    const names = items.map(x => typeof x === 'string' ? x : x.n);
    const key = title + '|' + names.join(',');
    if (seen.has(key)) return;
    seen.add(key);
    if (topic && names.some(n => strip(n) === topic || (topic.length > 5 && strip(n).includes(topic)))) current = title;
    lines.push('- ' + title + ' : ' + names.join(' ; ') + (e.status === 'a_verifier' ? ' (indicatif)' : ''));
  }));
  let txt = '';
  for (const l of lines) { if (txt.length + l.length > max) { txt += '- …'; break; } txt += l + '\n'; }
  return [
    'Programme scolaire du Bénin (programmes officiels) pour cette classe' + (o.serie ? ' et cette série' : '') + ' (situations d’apprentissage et notions au programme) :',
    txt.trimEnd(),
    current ? 'Le sujet de l’élève fait partie de la situation d’apprentissage « ' + current + ' ».' : '',
    'Reste dans ce programme : n’utilise pas de notion d’une classe supérieure ni d’une autre série ; si l’élève demande quelque chose hors programme, réponds simplement et dis-lui que ce n’est pas au programme de sa classe. Les lignes « indicatif » sont à confirmer : en cas de doute, suis le cours collé par l’élève ou son répétiteur.'
  ].filter(Boolean).join('\n');
}

/* Résumé pour l'API publique (sans le détail des notions). */
function summary() {
  const st = {};
  DATA.entries.forEach(e => { st[e.status] = (st[e.status] || 0) + 1; });
  return { version: DATA.version || null, entries: DATA.entries.length, status: st, series: SERIES.map(s => s[0]) };
}

module.exports = { DATA, SERIES, SUBJECT_NAMES, entries, context, summary, codes };
