import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/App.jsx';
import { getLang, setLang, t, tf, LQ, RQ } from '../lib/i18n.js';
import { dictateDigits, dictateEmail, norm, parseCommand, pickOption } from '../lib/voicecmd.js';

/* Kiosque vocal : une personne qui ne peut pas lire l'écran dit ce qu'elle veut faire ; l'assistant lit les pages à voix haute,
   énumère les boutons avec un numéro, appuie dessus, écrit sous la dictée et change de page.
   Il s'appuie sur la voix et la reconnaissance vocale du navigateur (Web Speech API). Rien n'est installé. */

const KEY = 'erepeat_voice';
const stored = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
const store = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* stockage indisponible */ } };
const getSR = () => (typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null);
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const tag = () => (getLang() === 'en' ? 'en-GB' : 'fr-FR');

const IcMic = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M9 21h6" /></svg>;

function kindOf(el) {
  if (el.tagName === 'SELECT') return 'select';
  if (el.tagName === 'TEXTAREA') return 'field';
  if (el.tagName === 'INPUT') return ['checkbox', 'radio'].includes(el.type) ? 'check' : ['button', 'submit', 'reset', 'image'].includes(el.type) ? 'button' : 'field';
  return 'button';
}
function labelOf(el) {
  const aria = el.getAttribute('aria-label');
  if (aria && aria.trim()) return clean(aria);
  if (el.id) { const l = document.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]'); if (l) return clean(l.textContent); }
  const wrap = el.closest('label');
  if (wrap && kindOf(el) !== 'button') return clean(wrap.textContent);
  const k = kindOf(el);
  if (k === 'button') return clean(el.textContent) || clean(el.getAttribute('title')) || clean(el.getAttribute('data-a')) || '';
  return clean(el.getAttribute('placeholder')) || clean(el.getAttribute('title')) || clean(el.name) || el.type || '';
}
const on = el => el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-current') === 'page' || (el.type === 'checkbox' && el.checked) || el.classList.contains('on');

/* Les boutons de la page, dans l'ordre : contenu, puis navigation, puis en-tête. */
function collect() {
  const out = [], seen = new Set();
  ['main', 'tabs', 'top'].forEach(id => {
    const root = document.getElementById(id);
    if (!root) return;
    root.querySelectorAll('button, a[href], input:not([type=hidden]):not([type=file]), select, textarea').forEach(el => {
      if (seen.has(el) || el.disabled || el.closest('[aria-hidden="true"]') || !el.getClientRects().length) return;
      const label = labelOf(el);
      if (!label) return;
      seen.add(el);
      out.push({ el, label, kind: kindOf(el), area: id });
    });
  });
  return out;
}
function suffix(c) {
  if (c.kind === 'field') return t(', champ à remplir');
  if (c.kind === 'select') return t(', liste à choix');
  if (c.kind === 'check') return c.el.checked ? t(', case cochée') : t(', case à cocher');
  return on(c.el) ? t(', sélectionné') : '';
}
const setValue = (el, v) => {
  const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
};
const pageTitle = () => { const h = document.querySelector('#main h1'); return (h ? clean(h.textContent) : clean(document.title)).replace(/[.!?:;]+$/, ''); };
const pageLines = () => { const m = document.getElementById('main'); return m ? m.innerText.split('\n').map(clean).filter(Boolean) : []; };
function submitButton(from) {
  const scope = (from && from.closest('form')) || document.getElementById('main');
  if (!scope) return null;
  const all = [...scope.querySelectorAll('button')].filter(b => !b.disabled && b.getClientRects().length);
  return all.find(b => b.type === 'submit') || all.find(b => b.classList.contains('big')) || all.find(b => b.classList.contains('btn') && !b.classList.contains('ghost') && !b.classList.contains('sm')) || null;
}

export default function Voice() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [enabled, setEnabled] = useState(stored());
  const [armed, setArmed] = useState(false);
  const [host, setHost] = useState(null); // le bouton « Mode vocal » vit dans l’en-tête, pour ne jamais masquer un bouton de la page
  useEffect(() => { const h = document.querySelector('#top .hright'); if (h !== host) setHost(h); });
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [said, setSaid] = useState('');
  const [note, setNote] = useState('');
  const [list, setList] = useState(null);
  const R = useRef({ rec: null, token: 0, speaking: false, want: false, snap: [], chunk: { kind: '', lines: [], i: 0 }, dict: null, last: '', log: [], enabled: false, armed: false, path: '' });
  const U = useRef({ user, nav, logout });
  U.current = { user, nav, logout };
  const supportRec = !!getSR(), supportTts = typeof window !== 'undefined' && !!window.speechSynthesis;

  /* ----- Parole ----- */
  const stopRec = useCallback(() => { const r = R.current; if (r.rec) { const x = r.rec; r.rec = null; try { x.onend = null; x.abort(); } catch (e) { /* déjà arrêtée */ } } }, []);
  const startRec = useCallback(() => {
    const r = R.current, SR = getSR();
    if (!SR || r.rec || !r.want || !r.enabled || r.speaking) return;
    const x = new SR();
    x.lang = tag(); x.continuous = false; x.interimResults = false; x.maxAlternatives = 1;
    x.onresult = e => { const res = e.results[e.results.length - 1]; if (res && res[0]) handle(res[0].transcript); };
    x.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { r.want = false; setListening(false); setNote(t('Le micro est refusé. Autorisez-le dans les réglages du navigateur, puis touchez le bouton micro.')); }
      else if (e.error === 'network') { setNote(t('La reconnaissance vocale a besoin d’une connexion Internet.')); }
    };
    x.onend = () => { r.rec = null; if (r.want && r.enabled && !r.speaking) setTimeout(startRec, 350); };
    r.rec = x;
    try { x.start(); setListening(true); } catch (e) { r.rec = null; }
  }, []);
  const say = useCallback(text => {
    const r = R.current, synth = window.speechSynthesis;
    r.last = text; r.log.push(text); setSaid(text);
    if (!synth) return Promise.resolve();
    const my = ++r.token;
    synth.cancel(); stopRec(); r.speaking = true;
    const parts = String(text).match(/[^.!?:;]+[.!?:;]*\s*/g) || [text];
    const chunks = []; let cur = '';
    parts.forEach(p => { if ((cur + p).length > 170 && cur) { chunks.push(cur); cur = p; } else cur += p; });
    if (cur.trim()) chunks.push(cur);
    return new Promise(done => {
      let i = 0;
      const next = () => {
        if (my !== r.token) { done(); return; }
        if (i >= chunks.length) { r.speaking = false; done(); if (r.want && r.enabled) setTimeout(startRec, 250); return; }
        const u = new window.SpeechSynthesisUtterance(chunks[i++]);
        u.lang = tag(); u.rate = .95;
        const v = (synth.getVoices ? synth.getVoices() : []).find(x => x.lang && x.lang.toLowerCase().startsWith(getLang()));
        if (v) u.voice = v;
        u.onend = next; u.onerror = next;
        synth.speak(u);
      };
      next();
    });
  }, [startRec, stopRec]);
  const hush = () => { const r = R.current; r.token++; r.speaking = false; try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* rien */ } if (r.want && r.enabled) setTimeout(startRec, 250); };

  /* ----- Lecture par morceaux ----- */
  const readChunk = useCallback(kind => {
    const r = R.current, c = r.chunk;
    if (c.i >= c.lines.length) { say(kind === 'options' ? t('Fin de la liste des options.') : t('Fin de la page.')); return; }
    let out = '', n = 0;
    while (c.i < c.lines.length && n < (kind === 'options' ? 8 : 7) && out.length < 420) { out += c.lines[c.i++] + (kind === 'options' ? '. ' : '. '); n++; }
    say(out + (c.i < c.lines.length ? t('Dites « suite » pour continuer.') : kind === 'options' ? t('C’est tout. Dites « numéro » suivi du chiffre pour agir.') : t('Fin de la page.')));
  }, [say]);
  const readPage = useCallback(() => { const r = R.current; r.chunk = { kind: 'read', lines: pageLines(), i: 0 }; if (!r.chunk.lines.length) { say(t('Cette page est vide.')); return; } readChunk('read'); }, [say, readChunk]);
  const readOptions = useCallback(() => {
    const r = R.current; r.snap = collect();
    setList(r.snap.map((c, i) => ({ n: i + 1, label: c.label + suffix(c) })));
    if (!r.snap.length) { say(t('Il n’y a aucune action sur cette page.')); return; }
    r.chunk = { kind: 'options', lines: r.snap.map((c, i) => (i + 1) + ', ' + c.label + suffix(c)), i: 0 };
    readChunk('options');
  }, [say, readChunk]);

  /* ----- Actions ----- */
  const endDict = () => { R.current.dict = null; };
  const startDict = useCallback((c, n) => {
    const r = R.current, el = c.el;
    try { el.scrollIntoView({ block: 'center' }); el.focus(); } catch (e) { /* ignoré */ }
    if (c.kind === 'select') {
      const opts = [...el.options].map(o => clean(o.textContent));
      r.dict = { el, kind: 'select', opts, n };
      say(tf('Liste « {0} ». ', c.label) + opts.map((o, i) => (i + 1) + ', ' + o).join('. ') + '. ' + t('Dites le numéro ou le nom de votre choix.'));
      return;
    }
    r.dict = { el, kind: 'field', n };
    const pw = el.type === 'password';
    say(tf('Champ « {0} ». ', c.label) + (el.value && !pw ? tf('Il contient : {0}. ', el.value) : '') + (pw ? t('Attention : on peut vous entendre. Préférez le clavier pour un mot de passe. ') : '') + t('Dites le texte à écrire, « efface » pour vider, « suivant » pour le champ suivant, « valider » pour envoyer, ou « annuler ».'));
  }, [say]);
  const press = useCallback(n => {
    const r = R.current;
    if (!r.snap.length || r.snap.some(c => !c.el.isConnected)) r.snap = collect();
    const c = r.snap[n - 1];
    if (!c) { say(tf('Il n’y a pas de numéro {0}. Dites « options » pour entendre la liste.', n)); return; }
    if (c.kind === 'field' || c.kind === 'select') { startDict(c, n); return; }
    endDict();
    const lab = c.label;
    c.el.click();
    r.snap = [];
    setTimeout(() => { if (R.current.path === window.location.pathname && !R.current.log[R.current.log.length - 1].startsWith(lab)) say(tf('{0} : fait.', lab)); }, 450);
  }, [say, startDict]);
  const nextField = useCallback(() => {
    const r = R.current, d = r.dict;
    r.snap = collect();
    const idx = d ? r.snap.findIndex(c => c.el === d.el) : -1;
    const k = r.snap.findIndex((c, i) => i > idx && (c.kind === 'field' || c.kind === 'select') && c.area === 'main');
    if (k < 0) { say(t('C’est le dernier champ. Dites « valider » pour envoyer, ou « options ».')); return; }
    startDict(r.snap[k], k + 1);
  }, [say, startDict]);
  const route = to => {
    const u = U.current.user, role = u && u.role;
    const map = {
      home: u ? '/accueil' : '/bienvenue', login: u ? null : '/connexion', signup: u ? null : '/inscription', profile: u ? '/profil' : null, messages: u ? '/messages' : null,
      train: role === 'student' ? '/exercices' : null, coach: role === 'student' ? '/coach' : null, results: role === 'student' ? '/resultats' : null,
      kids: role === 'parent' || role === 'tutor' ? '/enfants' : null, tutors: role === 'parent' ? '/repetiteurs' : role === 'tutor' ? '/annuaire' : null,
      works: role === 'tutor' ? '/contenus' : null, team: u && u.admin ? '/equipe' : null
    };
    return map[to] || null;
  };
  const submit = useCallback(() => {
    const r = R.current, b = submitButton(r.dict && r.dict.el);
    endDict();
    if (!b) { say(t('Je ne trouve pas de bouton pour valider. Dites « options ».')); return; }
    const lab = clean(b.textContent);
    b.click(); r.snap = [];
    setTimeout(() => { if (R.current.path === window.location.pathname) say(tf('{0} : fait.', lab)); }, 450);
  }, [say]);

  const dictation = useCallback(text => {
    const r = R.current, d = r.dict;
    if (!d.el.isConnected) { r.dict = null; return false; }
    const lit = text.match(/^(?:ecris|ecrire|write|type|dicte|dictate)\s+(.+)$/i);
    const c = lit ? { cmd: 'unknown' } : parseCommand(text);
    const body = lit ? lit[1] : text.trim();
    if (c.cmd === 'cancel') { endDict(); say(t('D’accord, j’arrête la saisie.')); return true; }
    if (c.cmd === 'submit') { submit(); return true; }
    if (c.cmd === 'next') { nextField(); return true; }
    if (c.cmd === 'stop') { hush(); return true; }
    if (c.cmd === 'repeat') { say(r.last); return true; }
    if (c.cmd === 'clear' && d.kind === 'field') { setValue(d.el, ''); say(t('Champ vidé.')); return true; }
    if (['quit', 'help', 'options', 'back', 'go', 'read', 'logout', 'lang', 'where'].includes(c.cmd) && !lit) { endDict(); return false; }
    if (d.kind === 'select') {
      const i = pickOption(body, d.opts);
      if (i < 0) { say(t('Je n’ai pas compris le choix. Dites un numéro de la liste.')); return true; }
      setValue(d.el, d.el.options[i].value); endDict();
      say(tf('Choix : {0}. Dites « suivant » pour le champ suivant.', d.opts[i]));
      return true;
    }
    const el = d.el, pw = el.type === 'password';
    const numeric = el.inputMode === 'numeric' || /one-time|postal/.test(el.autocomplete || '');
    let v = el.type === 'email' || /mail/i.test(el.id + el.name + el.autocomplete) ? dictateEmail(body) : numeric ? dictateDigits(body) : body.replace(/[.]$/, '');
    if (el.tagName === 'TEXTAREA' && el.value) v = el.value.replace(/\s+$/, '') + ' ' + v;
    if (el.maxLength > 0) v = v.slice(0, el.maxLength);
    setValue(el, v);
    say((pw ? tf('Mot de passe enregistré, {0} caractères. ', v.length) : tf('J’ai écrit : {0}. ', v)) + t('Dites « valider » pour envoyer, « suivant » pour le champ suivant, ou redites pour corriger.'));
    return true;
  }, [say, submit, nextField]);

  const HELP = () => t('Voici ce que vous pouvez dire. « Options » : j’énumère les boutons de la page avec un numéro. « Numéro trois » : j’appuie sur le bouton 3 ; si c’est un champ, j’écris ce que vous dites. « Lis la page » : je lis le contenu, et « suite » pour continuer. « Répète » : je répète. « Retour », « Accueil », « Exercices », « Coach », « Résultats », « Messages », « Profil » : je change de page. « Réponse B » : je choisis une réponse d’exercice. « Valider » : j’envoie. « En anglais » ou « en français » : je change de langue. « Stop » : je me tais. « Quitte le mode vocal » : je m’arrête.');
  const announce = useCallback((first) => {
    const n = collect().length;
    say((first ? t('Bienvenue sur eRepeat AI. Mode vocal activé. ') : '') + tf('Page : {0}. {1} actions disponibles. ', pageTitle(), n) + t('Dites « options », « lis la page » ou « aide ».'));
  }, [say]);

  const quit = useCallback(() => {
    const r = R.current;
    r.want = false; r.enabled = false; endDict(); stopRec(); setListening(false); setEnabled(false); setArmed(false); setList(null); store(false);
    r.token++; try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* rien */ }
  }, [stopRec]);

  const dispatch = useCallback(c => {
    const r = R.current, { nav: go, logout: out, user: u } = U.current;
    switch (c.cmd) {
      case 'none': return;
      case 'help': say(HELP()); return;
      case 'stop': hush(); return;
      case 'quit': say(t('Mode vocal désactivé. Touchez le bouton Mode vocal pour le rallumer.')).then(quit); setTimeout(quit, 4500); return;
      case 'repeat': say(r.last || t('Je n’ai encore rien dit.')); return;
      case 'more': if (r.chunk.lines.length) readChunk(r.chunk.kind); else readPage(); return;
      case 'where': say(tf('Vous êtes sur la page : {0}.', pageTitle())); return;
      case 'read': readPage(); return;
      case 'options': readOptions(); return;
      case 'press': press(c.n); return;
      case 'choice': {
        const opts = [...document.querySelectorAll('#main .opt')].filter(b => !b.disabled && b.getClientRects().length);
        const b = opts[c.idx];
        if (!b) { say(t('Il n’y a pas de réponse à choisir sur cette page. Dites « options ».')); return; }
        const lab = clean(b.textContent); b.click(); r.snap = [];
        say(tf('Vous avez choisi : {0}.', lab) + ' ' + t('Dites « valider » ou « suivant » pour continuer.'));
        return;
      }
      case 'go': {
        const p = route(c.to);
        if (!p) { say(t('Cette page n’est pas disponible avec votre compte.')); return; }
        endDict(); r.snap = []; go(p); return;
      }
      case 'back': endDict(); r.snap = []; if (window.history.state && window.history.state.idx > 0) go(-1); else go(u ? '/accueil' : '/bienvenue'); return;
      case 'submit': submit(); return;
      case 'next': {
        const b = [...document.querySelectorAll('#main button')].find(x => !x.disabled && x.getClientRects().length && /^(suivant|next|continuer|continue|question suivante|next question)/i.test(clean(x.textContent)));
        if (b) { b.click(); r.snap = []; return; }
        say(t('Il n’y a pas de bouton « suivant » ici. Dites « options ».')); return;
      }
      case 'scroll': { const m = document.getElementById('main'); if (m) m.scrollBy({ top: c.dir * Math.round(m.clientHeight * .8), behavior: 'smooth' }); return; }
      case 'clear': say(t('Aucun champ n’est en cours de saisie. Dites « numéro » suivi du chiffre d’un champ.')); return;
      case 'cancel': return;
      case 'logout': say(t('Déconnexion.')).then(() => { out(); go('/bienvenue'); }); return;
      case 'lang': {
        if (c.v === getLang()) { say(c.v === 'en' ? t('La langue est déjà l’anglais.') : t('La langue est déjà le français.')); return; }
        say(c.v === 'en' ? 'Switching to English. Touch the screen to resume the voice mode.' : 'Passage en français. Touchez l’écran pour reprendre le mode vocal.').then(async () => {
          if (u) { try { await api('PUT', '/lang', { lang: c.v }); } catch (e) { /* hors connexion */ } }
          setLang(c.v);
        });
        return;
      }
      default: say(tf('Je n’ai pas compris : {0}. Dites « aide » pour connaître les commandes.', LQ + (c.text || '') + RQ));
    }
  }, [say, readChunk, readPage, readOptions, press, submit, quit]);

  function handle(text) {
    const r = R.current;
    if (!r.enabled || !r.armed || !String(text || '').trim()) return;
    setHeard(String(text).trim());
    if (r.dict && dictation(String(text))) return;
    dispatch(parseCommand(text));
  }

  /* ----- Mise en marche ----- */
  const arm = useCallback(() => {
    const r = R.current;
    r.armed = true; r.enabled = true; r.want = true; setArmed(true); setEnabled(true); store(true); setNote('');
    announce(true);
    if (!supportRec) setNote(t('Ce navigateur ne comprend pas la voix : utilisez les boutons du panneau ou essayez Chrome ou Edge.'));
    startRec();
  }, [announce, startRec, supportRec]);
  const enable = () => { R.current.enabled = true; arm(); };
  const toggleMic = () => {
    const r = R.current;
    if (r.want) { r.want = false; stopRec(); setListening(false); } else { r.want = true; setNote(''); startRec(); }
  };

  useEffect(() => { R.current.enabled = enabled; }, [enabled]);
  /* Après un rechargement, le navigateur interdit de parler sans geste de l'utilisateur : on attend un toucher ou une touche. */
  useEffect(() => {
    if (!enabled || armed) return undefined;
    const f = e => { if (e.target && e.target.closest && e.target.closest('#voice')) return; arm(); };
    window.addEventListener('keydown', f, { once: true });
    return () => window.removeEventListener('keydown', f);
  }, [enabled, armed, arm]);
  /* Annonce de la page à chaque changement d'écran. */
  useEffect(() => {
    const r = R.current;
    if (r.path === loc.pathname) return undefined;
    const first = !r.path; r.path = loc.pathname;
    if (first || !r.armed || !r.enabled) return undefined;
    r.snap = []; setList(null);
    const h = setTimeout(() => { if (R.current.path === loc.pathname) { announce(false); } }, 700);
    return () => clearTimeout(h);
  }, [loc.pathname, announce]);
  useEffect(() => { window.__voice = { say: handle, log: R.current.log, state: () => ({ enabled: R.current.enabled, armed: R.current.armed, dict: !!R.current.dict }), controls: () => collect().map(c => c.label) }; });
  useEffect(() => () => { stopRec(); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* rien */ } }, [stopRec]);

  return (
    <div id="voice" className={enabled ? 'on' : ''}>
      {!enabled ? (
        (() => {
          const fab = <button className={'voicefab' + (host ? ' inhead' : '')} data-a="voice-on" onClick={enable} aria-label={t('Activer le mode vocal pour les personnes malvoyantes')} title={t('Mode vocal')}><IcMic /><span>{t('Mode vocal')}</span></button>;
          return host ? createPortal(fab, host) : fab;
        })()
      ) : !armed ? (
        <button className="voicewake" data-a="voice-wake" onClick={arm}><IcMic /><span>{t('Touchez ici ou appuyez sur une touche pour activer la voix')}</span></button>
      ) : (
        <div className="voicebar" role="group" aria-label={t('Assistant vocal')}>
          <div className="vcap" data-a="voice-caption">
            {heard ? <div className="vheard"><small>{t('Entendu')}</small> {LQ}{heard}{RQ}</div> : null}
            <div className="vsaid">{said}</div>
            {note ? <div className="vnote" role="status">{note}</div> : null}
          </div>
          {list ? (
            <ol className="vlist" id="voice-list">{list.map(x => <li key={x.n}><button data-a="voice-item" data-n={x.n} onClick={() => press(x.n)}><b>{x.n}</b> {x.label}</button></li>)}</ol>
          ) : null}
          <div className="vbtns">
            {supportRec ? <button className={'vmic' + (listening ? ' live' : '')} data-a="voice-mic" aria-pressed={listening} onClick={toggleMic}><IcMic /><span>{listening ? t('J’écoute') : t('Micro éteint')}</span></button> : null}
            <button data-a="voice-read" onClick={readPage}>{t('Lire la page')}</button>
            <button data-a="voice-options" onClick={readOptions}>{t('Options')}</button>
            <button data-a="voice-help" onClick={() => say(HELP())}>{t('Aide')}</button>
            <button data-a="voice-off" onClick={() => say(t('Mode vocal désactivé.')).then(quit)}>{t('Quitter')}</button>
          </div>
          {!supportTts ? <div className="vnote">{t('Ce navigateur ne sait pas lire à voix haute. Les textes restent affichés ici.')}</div> : null}
        </div>
      )}
    </div>
  );
}
