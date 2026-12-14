'use strict';
/*
 * Référentiel béninois d'eRepeat AI.
 *
 * Ce n'est PAS un entraînement du modèle : c'est un texte de référence, vérifié et relisible,
 * que le serveur ajoute aux consignes données à l'IA (exercices, vérification, coach).
 * Il fixe le cadre du système éducatif du Bénin, des repères géographiques et historiques sûrs,
 * et des consignes de contexte par matière (exemples locaux, noms, monnaie, vocabulaire).
 *
 * Règles de rédaction de ce fichier :
 * - uniquement des faits stables et largement établis (aucun chiffre qui change chaque année) ;
 * - aucun extrait de manuel, de sujet d'examen ou d'œuvre protégée : l'IA invente ses propres textes ;
 * - les sources consultées sont listées dans SOURCES, pour que n'importe quel enseignant puisse relire ;
 * - tout ce qui n'est pas ici, l'IA doit le considérer comme « à ne pas affirmer » si elle n'en est pas sûre.
 *
 * À faire relire par un enseignant béninois avant de s'en servir comme programme officiel.
 */

const SOURCES = [
  ['Structure du système éducatif (primaire 6 ans, collège 4 ans, lycée 3 ans, CEP, BEPC, baccalauréat)', 'https://aacrao.org/edge/country/benin', 'AACRAO EDGE'],
  ['Baccalauréat : épreuves sur les programmes officiels des classes terminales, séries', 'https://sgg.gouv.bj/doc/decret-2002-097/download', 'Secrétariat général du gouvernement du Bénin, décret 2002-097'],
  ['Programmes par compétences (APC) au primaire et au secondaire', 'https://webarchive.unesco.org/web/20200330094018/http://www.ibe.unesco.org/sites/default/files/Benin.pdf', 'UNESCO-BIE, Bénin'],
  ['Liste officielle des manuels scolaires autorisés (MESTFP, 2020)', 'https://www.les4verites.bj/wp-content/uploads/manuel-scolaires.pdf', 'MESTFP, arrêté 2020'],
  ['Départements du Bénin et chefs-lieux (préfets, 2016 puis reconduits)', 'https://beninwebtv.bj/benin-liste-des-12-nouveaux-prefets-et-des-chefs-lieux-de-departements/', 'Bénin Web TV'],
  ['Organisation territoriale : 12 départements, 77 communes', 'https://en.wikipedia.org/wiki/Departments_of_Benin', 'Wikipédia'],
  ['Transition primaire-collège, arithmétique et algèbre au Bénin', 'https://revues.ulaval.ca/ojs/index.php/rqdm/article/download/53830/1857', 'Revue québécoise de didactique des mathématiques, 2022']
];

/* Cadre général, valable pour toutes les matières. */
const GENERAL = [
  'Cadre béninois :',
  '- école primaire de six classes (CI, CP, CE1, CE2, CM1, CM2) qui mène au CEP ; collège de quatre classes (6e, 5e, 4e, 3e) qui mène au BEPC ; lycée de trois classes (2nde, 1ère, Terminale) qui mène au baccalauréat ; séries générales A1, A2, B, C, D (choisies pour la 1ère et la Terminale) et séries techniques (E, F, G, non traitées ici) ;',
  '- les programmes officiels sont écrits par compétences (approche par compétences) : privilégie des situations concrètes où l’élève mobilise ce qu’il sait, plutôt que des questions de pure récitation ;',
  '- la monnaie est le franc CFA (F CFA) ; écris les nombres à la française (virgule décimale, espace pour les milliers : 12 500 F) ;',
  '- noms de personnes à utiliser dans les énoncés : Koffi, Adjovi, Sènami, Codjo, Fifamè, Dossou, Moussa, Rachida, Armand, Bénédicte ;',
  '- lieux et décors vrais et simples : marché de Dantokpa à Cotonou, Porto-Novo, Abomey-Calavi, Parakou, Natitingou, Ouidah, zémidjan (moto-taxi), bol de maïs, tas de tomates, igname, manioc, gari, haricot, ananas, coton, noix de cajou ;',
  '- ne copie jamais un manuel, un sujet d’examen existant ou un texte d’auteur : invente tes propres énoncés, dans le style des exercices de classe ou d’examen ;',
  '- règle d’or : n’énonce aucun fait béninois (date, nom, lieu, chiffre) dont tu n’es pas certain ; en cas de doute, pose une autre question.'
].join('\n');

/* Repères sûrs utilisés surtout en histoire-géographie, et par le correcteur. */
const REPERES = [
  'Repères vérifiés :',
  '- le Bénin est un pays d’Afrique de l’Ouest bordé par le Togo à l’ouest, le Nigeria à l’est, le Burkina Faso et le Niger au nord, et l’océan Atlantique (golfe de Guinée) au sud ; langue officielle : le français ;',
  '- capitale : Porto-Novo ; Cotonou est la grande ville du littoral, siège des institutions et capitale économique ; port autonome de Cotonou ;',
  '- 12 départements, 77 communes ; départements et chefs-lieux : Alibori (Kandi), Atacora (Natitingou), Atlantique (Allada), Borgou (Parakou), Collines (Dassa-Zoumè), Couffo (Aplahoué), Donga (Djougou), Littoral (Cotonou), Mono (Lokossa), Ouémé (Porto-Novo), Plateau (Pobè), Zou (Abomey) ; ne pose pas de question sur un chef-lieu hors de cette liste ;',
  '- ancien royaume du Dahomey, avec Abomey pour capitale historique ; rois d’Abomey connus : Houégbadja, Ghézo, Béhanzin ; Ouidah est liée à l’histoire de la traite négrière (Route des esclaves, Porte du Non-Retour) ;',
  '- colonisation française puis indépendance le 1er août 1960 (le pays s’appelait alors Dahomey) ; le nom Bénin date de 1975 ;',
  '- climat : sud avec deux saisons des pluies, nord avec une seule saison des pluies et un vent sec, l’harmattan, en saison sèche ;',
  '- cours d’eau et lieux : fleuves Ouémé et Mono, lac Nokoué et la cité lacustre de Ganvié, parc national de la Pendjari ;',
  '- économie : agriculture (coton, noix de cajou, ananas, maïs, igname, manioc), commerce, port de Cotonou ;',
  '- langues nationales très parlées : fon, yoruba, goun, mina, bariba, dendi.'
].join('\n');

/* Consignes propres à chaque matière. */
const MATIERES = {
  'Mathématiques': [
    'Mathématiques :',
    '- problèmes à partir de la vie réelle : achats au marché en F CFA, rendu de monnaie, mesures de tissu (pagne), de grain (bol), de longueur, trajets en zémidjan ou en taxi, partage d’une récolte, calcul de pourcentages (remise, intérêt simple) ;',
    '- pièces et billets courants de F CFA (5, 10, 25, 50, 100, 250, 500 F ; billets de 1 000, 2 000, 5 000, 10 000 F) pour les petites classes ;',
    '- vocabulaire et notations des programmes francophones : droite, demi-droite, segment, théorème de Pythagore, proportionnalité, équation, unités du système métrique (m, km, L, kg, g) ;',
    '- nombres réalistes et calculs qui tombent juste dans les classes de l’école primaire ; vérifie chaque résultat avant de l’écrire.'
  ].join('\n'),
  'Français': [
    'Français :',
    '- grammaire, conjugaison, orthographe, vocabulaire, compréhension : écris toi-même de courtes phrases et de courts textes originaux situés au Bénin (marché, école, village, famille, fête) ;',
    '- ne cite pas de passage d’œuvre ni de dictée officielle ; tu peux nommer un auteur béninois ou africain francophone seulement si tu es certain, sans reproduire son texte ;',
    '- une seule bonne réponse indiscutable : pas de question d’opinion, pas d’accord litigieux ; respecte l’orthographe française standard, accents compris ;',
    '- en conjugaison, précise toujours le temps et la personne demandés.'
  ].join('\n'),
  'Sciences physiques et SVT': [
    'Sciences physiques et SVT :',
    '- contextes locaux : paludisme (moustique anophèle, moustiquaire), eau potable et hygiène des mains, choléra, alimentation et fruits locaux, culture du maïs ou du coton, énergie solaire, électricité, pluie et saisons ;',
    '- distingue clairement les faits scientifiques établis des croyances ; une seule bonne réponse scientifiquement exacte ;',
    '- unités du système international et conversions soignées (m, s, kg, L, °C) ; calculs vérifiés ;',
    '- aucune expérience dangereuse conseillée.'
  ].join('\n'),
  'Physique-Chimie': [
    'Physique-Chimie :',
    '- exercices à données chiffrées avec unités du système international ; vérifie chaque calcul, y compris les puissances de dix et les chiffres significatifs ;',
    '- contextes locaux possibles : énergie solaire, batteries, eau potable, engrais et sols agricoles, combustibles ; une seule réponse scientifiquement exacte ;',
    '- ne propose aucune manipulation dangereuse.'
  ].join('\n'),
  'SVT': [
    'SVT (sciences de la vie et de la Terre) :',
    '- raisonnement à partir de documents décrits en texte (résultats, tableaux simples) ; faits biologiques et géologiques établis seulement ;',
    '- contextes locaux : paludisme, nutrition, agriculture (maïs, coton, manioc), santé publique, environnement et climat du Bénin ;',
    '- une seule réponse exacte ; distingue fait, hypothèse et croyance.'
  ].join('\n'),
  'Philosophie': [
    'Philosophie (Terminale) :',
    '- notions classiques : conscience, liberté, travail, État et justice, vérité, langage, art, science, morale ;',
    '- pose des questions de compréhension à une seule bonne réponse (définition d’une notion, distinction conceptuelle, auteur et thèse seulement si tu es certain) ; pas de question d’opinion ;',
    '- ne cite un philosophe que si tu es certain de sa thèse ; jamais de citation textuelle d’une œuvre.'
  ].join('\n'),
  'Économie': [
    'Économie (série B) :',
    '- notions : besoins, production, consommation, revenus, monnaie, banques, marché et prix, croissance, commerce international, développement ;',
    '- exemples de l’économie béninoise (marché, coton, port de Cotonou, commerce avec le Nigeria, F CFA) sans chiffres d’actualité ; définitions précises, calculs exacts (pourcentages, taux de croissance) ;',
    '- une seule bonne réponse indiscutable.'
  ].join('\n'),
  'Anglais': [
    'Anglais :',
    '- anglais correct, simple et courant ; mets le vocabulaire dans des scènes béninoises (market, school, family, Cotonou, Benin) ;',
    '- aux petites classes, reste sur le vocabulaire de base (salutations, nombres, couleurs, famille, objets de la classe) ;',
    '- les consignes peuvent être en français ; une seule réponse grammaticalement correcte ; évite les pièges d’usage qui font débat.'
  ].join('\n'),
  'Éducation scientifique et technologique': [
    'Éducation scientifique et technologique (primaire) :',
    '- observation du milieu de l’enfant : corps humain, hygiène, animaux et plantes du Bénin, eau, air, objets techniques de la maison ;',
    '- phrases très courtes, une seule notion par question, aucune expérience dangereuse ; santé : paludisme, eau potable, lavage des mains.'
  ].join('\n'),
  'Éducation sociale': [
    'Éducation sociale (primaire : histoire, géographie, éducation civique) :',
    '- partir de la vie de l’enfant (famille, école, quartier, commune) puis le département, le Bénin, l’Afrique ;',
    '- dates et noms seulement s’ils figurent dans les repères vérifiés ; civisme : droits et devoirs de l’enfant, règles de vie, symboles de la République (drapeau vert, jaune, rouge ; hymne national « L’Aube nouvelle »).'
  ].join('\n'),
  'Enseignements techniques': [
    'Enseignements techniques (séries E, F et G) :',
    '- questions concrètes liées à l’atelier, au chantier ou à l’entreprise ; unités et normes exactes ; calculs vérifiés ;',
    '- si une notion propre à la spécialité est incertaine, appuie-toi sur le cours de l’élève ou pose une question de compréhension plutôt qu’un fait douteux.'
  ].join('\n'),
  'Histoire-Géographie': [
    'Histoire-Géographie :',
    '- cadre d’abord national et régional : Bénin, Afrique de l’Ouest, puis monde ; utilise les repères vérifiés ci-dessus ;',
    '- n’avance une date ou un nom propre que s’il figure dans les repères vérifiés ou que tu es certain ; sinon pose une question sur la compréhension (cause, conséquence, localisation) ;',
    '- présente les périodes difficiles (traite négrière, colonisation) de façon factuelle et respectueuse ;',
    '- les cartes et paysages : relief, climat, cours d’eau, productions, population ; pas de chiffre de population ou de production qui change d’une année à l’autre.'
  ].join('\n')
};

const TECH = 'série technique : relie les notions aux métiers et aux ateliers (machines, chantiers, entreprises) ; précision du vocabulaire technique et des unités ; ';
const SERIES_CTX = {
  E: 'Série E (mathématiques et techniques) : ' + TECH + 'en mathématiques et en physique, même exigence de rigueur qu’en série C.',
  EA: 'Série EA (série technique) : ' + TECH + 'reste prudent sur le contenu propre à la spécialité et appuie-toi sur le cours de l’élève.',
  F1: 'Série F1 (construction mécanique) : ' + TECH + 'dessin industriel, fabrication et résistance des matériaux.',
  F2: 'Série F2 (électronique) : ' + TECH + 'électronique analogique et numérique, mesures.',
  F3: 'Série F3 (électrotechnique) : ' + TECH + 'courant alternatif, machines électriques, installations et sécurité électrique.',
  F4: 'Série F4 (génie civil) : ' + TECH + 'bâtiment, topographie, béton armé et matériaux.',
  G1: 'Série G1 (techniques administratives) : ' + TECH + 'secrétariat, communication professionnelle, droit ; exemples d’entreprises et d’administrations béninoises sans chiffres d’actualité.',
  G2: 'Série G2 (techniques quantitatives de gestion) : ' + TECH + 'comptabilité générale et analytique, mathématiques financières ; calculs exacts en F CFA.',
  G3: 'Série G3 (techniques commerciales) : ' + TECH + 'marketing, vente, gestion commerciale ; exemples du commerce béninois (marchés, boutiques, port de Cotonou).',
  A1: 'Série A1 (lettres et langues) : l’élève est littéraire ; les mathématiques restent accessibles, le raisonnement s’appuie sur des situations concrètes ; en français, anglais, histoire-géographie et philosophie, exige la précision des idées, du vocabulaire et de l’argumentation.',
  A2: 'Série A2 (lettres et sciences humaines) : l’élève est littéraire ; les mathématiques restent accessibles ; en histoire-géographie, français et philosophie, exige l’analyse de documents, la cause et la conséquence, la rigueur de l’argumentation.',
  B: 'Série B (sciences économiques et sociales) : l’élève travaille l’économie et les chiffres ; en mathématiques privilégie pourcentages, fonctions, suites, statistiques et probabilités appliqués à l’économie (prix, intérêts, production, budget en F CFA) ; en économie, vocabulaire précis et exemples de l’économie béninoise.',
  C: 'Série C (mathématiques et sciences physiques) : l’élève est scientifique et vise l’abstraction ; en mathématiques et en physique-chimie exige le formalisme, la démonstration, les calculs soignés et les unités ; niveau soutenu.',
  D: 'Série D (sciences de la vie et de la terre) : l’élève est scientifique ; en SVT privilégie l’analyse de documents (schémas, tableaux, résultats d’expériences) et le raisonnement expérimental ; en mathématiques et physique-chimie, niveau solide mais appliqué.'
};

const CYCLES = {
  primaire: 'Niveau primaire : phrases très courtes, un seul concept par question, nombres petits, vocabulaire de tous les jours.',
  'collège': 'Niveau collège : vocabulaire scolaire, raisonnement en deux ou trois étapes au plus, préparer au BEPC sans imiter un sujet existant.',
  'lycée': 'Niveau lycée : rigueur du vocabulaire, raisonnement en plusieurs étapes, préparer au baccalauréat sans imiter un sujet existant.'
};

/* Texte de référence pour une classe (cycle) et une matière. La matière peut être absente. */
function context(cycle, subject, serie) {
  const parts = [GENERAL];
  if (CYCLES[cycle]) parts.push(CYCLES[cycle]);
  if (cycle === 'lycée' && SERIES_CTX[serie]) parts.push(SERIES_CTX[serie]);
  if (MATIERES[subject]) parts.push(MATIERES[subject]);
  if (subject === 'Histoire-Géographie' || subject === 'Éducation sociale' || subject === 'Français' || subject === 'Économie' || !subject) parts.push(REPERES);
  return parts.join('\n\n');
}

module.exports = { SOURCES, GENERAL, REPERES, MATIERES, CYCLES, SERIES_CTX, context };
