/* Commandes vocales : analyse d'une phrase dite en français ou en anglais (fonctions pures, sans navigateur).
   Les deux langues sont reconnues en même temps : beaucoup d'utilisateurs mélangent. */

export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9@. ]+/g, ' ').replace(/\s+/g, ' ').trim();

const UNITS = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
  one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, to: 2, too: 2, for: 4 };
const TENS = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/* Nombre dit ou écrit en chiffres, de 0 à 99 ; renvoie null si la phrase n'est pas un nombre. */
export function parseNumber(str) {
  const s = norm(str).replace(/\b(et|and)\b/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (/^\d{1,3}$/.test(s)) return +s;
  const w = s.split(' ');
  let total = 0, i = 0, any = false;
  while (i < w.length) {
    const a = w[i], b = w[i + 1], c = w[i + 2];
    if (a === 'quatre' && (b === 'vingt' || b === 'vingts')) { total += 80; i += 2; any = true; if (UNITS[w[i]] !== undefined && UNITS[w[i]] !== 0 && UNITS[w[i]] < 20) { total += UNITS[w[i]]; i++; } continue; }
    if (a === 'soixante' && UNITS[b] >= 10 && UNITS[b] <= 16) { total += 60 + UNITS[b]; i += 2; any = true; continue; }
    if (a === 'soixante' && b === 'dix' && c === 'sept') { total += 77; i += 3; any = true; continue; }
    if (TENS[a] !== undefined) { total += TENS[a]; i++; any = true; continue; }
    if (UNITS[a] !== undefined) { total += UNITS[a]; i++; any = true; continue; }
    if (a === 'dix' && b === 'sept') { total += 17; i += 2; any = true; continue; }
    if (a === 'dix' && b === 'huit') { total += 18; i += 2; any = true; continue; }
    if (a === 'dix' && b === 'neuf') { total += 19; i += 2; any = true; continue; }
    return null;
  }
  return any ? total : null;
}

/* Un numéro de contrôle, avec ou sans mot d'introduction (« numéro 3 », « appuie sur trois », « press 4 »). */
const PRESS = /^(?:(?:le |la |l )?(?:numero|number|option|bouton|button|choix|choice|ligne|line|item|element)|(?:appuie|appuyez|clique|cliquez|touche|ouvre|ouvrez|choisis|choisissez|selectionne|va|press|click|tap|choose|select|open|pick)(?: sur| on)?(?: le| la| l| the)?(?: (?:numero|number|option|bouton|button))?)? ?(.+)$/;

const TARGETS = [
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:accueil|home|menu principal|main menu|home page|page d accueil)$/, 'home'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:exercices?|exercises?|entrainement|practice|training)$/, 'train'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:coach|assistant|ask the coach)$/, 'coach'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:resultats?|results?|progres|progress|statistiques|statistics)$/, 'results'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:profil|profile|compte|account|parametres|settings)$/, 'profile'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:messages?|messagerie|mail|mails|inbox)$/, 'messages'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:enfants?|children|kids|eleves?|students?)$/, 'kids'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche |chercher |cherche |trouver |trouve |find |search )?(?:a |au |aux |to |the |mes |my |les |le |la |l |un |a )*(?:repetiteurs?|tutors?|annuaire|directory)$/, 'tutors'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:contenus?|cours|contents?|lessons?|works?|travaux)$/, 'works'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l |l espace |espace )*(?:equipe|team|admin|administration)$/, 'team'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche )?(?:a |au |aux |to |the |mes |my |les |le |la |l )*(?:connexion|se connecter|connecte moi|connectez moi|login|log in|sign in)$/, 'login'],
  [/^(?:aller |va |ouvre |ouvrir |go to |open |show |montre |affiche |creer |cree |create |make )?(?:a |au |aux |to |the |mes |my |les |le |la |l |un |une )*(?:inscription|s inscrire|compte|nouveau compte|sign up|register|account|create account)$/, 'signup']
];

/* Renvoie { cmd, ... } : help, stop, quit, repeat, more, read, where, options, press, choice, go, back, submit, scroll, lang, logout, clear, cancel, next, unknown. */
export function parseCommand(text) {
  const s = norm(text);
  if (!s) return { cmd: 'none' };
  let m;
  if (/^(?:aide|aide moi|help|help me|commandes|que puis je dire|what can i say|quelles sont les commandes|instructions)$/.test(s)) return { cmd: 'help' };
  if (/^(?:quitte|quitter|ferme|fermer|desactive|desactiver|arrete le mode vocal|arreter le mode vocal|quit|exit|close|turn off|disable|stop voice|leave)(?: (?:le |la |l |the )?(?:mode vocal|mode voix|assistant vocal|assistant|kiosque|voix|voice|voice mode|voice assistant))?$/.test(s) || /^(?:arrete le mode vocal|arrete l assistant|desactive le mode vocal|quitte le mode vocal|turn off voice mode|exit voice mode)$/.test(s)) return { cmd: 'quit' };
  if (/^(?:stop|arrete|arrete toi|tais toi|silence|pause|chut|shut up|be quiet|stop talking|stop reading)$/.test(s)) return { cmd: 'stop' };
  if (/^(?:repete|repeter|repetez|encore|encore une fois|repeat|say again|again|say that again|pardon)$/.test(s)) return { cmd: 'repeat' };
  if (/^(?:suite|la suite|lire la suite|continue|continuer|poursuis|keep going|keep reading|read more|more|go on)$/.test(s)) return { cmd: 'more' };
  if (/^(?:ou suis je|ou je suis|quelle page|c est quoi cette page|where am i|which page|what page)$/.test(s)) return { cmd: 'where' };
  if (/^(?:lis|lire|lis moi|lisez|lis la page|lire la page|lis l ecran|lire l ecran|lis le contenu|lis tout|read|read page|read the page|read screen|read the screen|read it|read all|read to me)$/.test(s)) return { cmd: 'read' };
  if (/^(?:options|les options|actions|les actions|boutons|les boutons|que puis je faire|qu est ce que je peux faire|liste|liste les options|lis les options|menu|what can i do|buttons|list|list options|list the options|read options|read the options|controls)$/.test(s)) return { cmd: 'options' };
  if (/^(?:deconnexion|deconnecte moi|me deconnecter|se deconnecter|deconnecte|log out|logout|sign out|log me out)$/.test(s)) return { cmd: 'logout' };
  if (/^(?:retour|reviens|reviens en arriere|revenir|page precedente|precedent|back|go back|previous page|previous)$/.test(s)) return { cmd: 'back' };
  if (/^(?:efface|effacer|vide|vider|supprime|clear|delete|erase|clear field|efface tout)$/.test(s)) return { cmd: 'clear' };
  if (/^(?:annule|annuler|cancel|never mind|laisse|oublie)$/.test(s)) return { cmd: 'cancel' };
  if (/^(?:champ suivant|suivant|next field|next|question suivante|next question|continuer|passer|passe)$/.test(s)) return { cmd: 'next' };
  if (/^(?:valide|valider|validez|envoie|envoyer|envoyez|confirme|confirmer|soumets|soumettre|enregistre|enregistrer|ok|okay|submit|send|confirm|save|validate|done|c est bon|termine|terminer)$/.test(s)) return { cmd: 'submit' };
  if (/^(?:descends|descendre|plus bas|en bas|scroll down|down|page down|go down)$/.test(s)) return { cmd: 'scroll', dir: 1 };
  if (/^(?:monte|monter|plus haut|en haut|scroll up|up|page up|go up)$/.test(s)) return { cmd: 'scroll', dir: -1 };
  if ((m = s.match(/^(?:en |in |passe en |passer en |parle en |parler en |switch to |speak |change to |change la langue en |langue )?(anglais|english|francais|french)$/))) return { cmd: 'lang', v: /^(?:anglais|english)$/.test(m[1]) ? 'en' : 'fr' };
  if ((m = s.match(/^(?:reponse|answer|choix|choice|lettre|letter) ([abcd])$/))) return { cmd: 'choice', idx: 'abcd'.indexOf(m[1]) };
  if ((m = s.match(/^(?:reponse|answer|choix|choice) (.+)$/)) && parseNumber(m[1]) !== null) return { cmd: 'choice', idx: parseNumber(m[1]) - 1 };
  for (const [re, to] of TARGETS) if (re.test(s)) return { cmd: 'go', to };
  if ((m = s.match(PRESS))) { const n = parseNumber(m[1]); if (n !== null) return { cmd: 'press', n }; }
  return { cmd: 'unknown', text: String(text || '').trim() };
}

/* ---- Dictée dans un champ ---- */
const DIGITS = { zero: '0', un: '1', une: '1', deux: '2', trois: '3', quatre: '4', cinq: '5', six: '6', sept: '7', huit: '8', neuf: '9', one: '1', two: '2', three: '3', four: '4', five: '5', seven: '7', eight: '8', nine: '9', to: '2', too: '2', for: '4' };
export function dictateEmail(text) {
  const w = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean)
    .map(x => (DIGITS[x] !== undefined && !['to', 'too', 'for'].includes(x) ? DIGITS[x] : x));
  let s = ' ' + w.join(' ') + ' ';
  s = s.replace(/ (arobase|arrobase|at sign|at) /g, '@').replace(/ (point|dot|period) /g, '.').replace(/ (tiret du bas|underscore|tiret bas) /g, '_').replace(/ (tiret|dash|hyphen|minus) /g, '-');
  s = s.replace(/ (arobase|arrobase|at sign|at) /g, '@').replace(/ (point|dot|period) /g, '.');
  return s.replace(/\s+/g, '').replace(/@+/g, '@');
}
export function dictateDigits(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[\s,.-]+/).map(w => DIGITS[w] !== undefined ? DIGITS[w] : /^\d+$/.test(w) ? w : '').join('');
}
/* Un mot dit pour choisir dans une liste : un numéro, ou un morceau du libellé. Renvoie l'indice ou -1. */
export function pickOption(text, labels) {
  const n = parseNumber(String(text).replace(/^(?:numero|number|option|choix|choice) /i, ''));
  if (n !== null && n >= 1 && n <= labels.length) return n - 1;
  const s = norm(text);
  if (!s) return -1;
  const L = labels.map(norm);
  let i = L.findIndex(x => x === s); if (i >= 0) return i;
  i = L.findIndex(x => x && (x.includes(s) || s.includes(x))); return i;
}
