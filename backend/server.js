'use strict';
/*
 * eRepeat AI : serveur des comptes.
 * - inscription (élève, parent, répétiteur) avec code à 6 chiffres envoyé par e-mail
 * - connexion par e-mail et mot de passe, jeton de session
 * - liaison parent/répétiteur avec un élève grâce à son matricule
 * - matricule pour chaque utilisateur, suivi des résultats, cours et exercices du répétiteur, travail en ligne, messagerie
 * Le serveur sert aussi l'application (dossier ../public).
 */
const express = require('express');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);
const AI = require('./ai');
const I18N = require('./i18n');

/* Lecture facultative du fichier .env (sans dépendance) */
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(l => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !l.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* pas de .env */ }

const PROD = process.env.NODE_ENV === 'production';
const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, '..', 'public');
const ALLOWED_RAW = (process.env.ALLOWED_ORIGIN || '').split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean);
/* ALLOWED_ORIGIN=* : n'importe quelle application (site, mobile) peut appeler l'API. Sans danger ici : l'accès se fait par jeton dans l'en-tête, jamais par cookie. */
const ALLOW_ANY = ALLOWED_RAW.includes('*');
const ALLOWED_ORIGINS = ALLOWED_RAW.filter(x => x !== '*');
const CODE_TTL = 10 * 60 * 1000;
const RESEND_GAP = (+process.env.RESEND_GAP_SECONDS || 30) * 1000;
const SESSION_TTL = 30 * 24 * 3600 * 1000;
/* Identifiant d'un sujet de travail (ex. m_eq, 6e_m_fractions). La liste des sujets est dans l'application : le serveur vérifie seulement la forme. */
const TOPIC_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const isTopic = k => typeof k === 'string' && TOPIC_RE.test(k);
const ROLES = ['student', 'parent', 'tutor'];

/* ---------- Configuration ---------- */
let SECRET = process.env.APP_SECRET || '';
if (PROD && SECRET.length < 24) {
  console.error('APP_SECRET manquant ou trop court (24 caractères minimum). Voir le fichier LISEZMOI.');
  process.exit(1);
}
if (!SECRET) SECRET = 'secret-de-developpement-a-ne-pas-utiliser-en-production';

/* Adresse officielle d'eRepeat AI : expéditeur par défaut de tous les e-mails (codes de connexion, avis à l'équipe…)
   et adresse de réponse. Modifiable par CONTACT_EMAIL et MAIL_FROM dans le .env. */
const CONTACT_EMAIL = (process.env.CONTACT_EMAIL || 'contact@e-repeat-ai.com').trim();
function buildMailer() {
  const official = 'eRepeat AI <' + CONTACT_EMAIL + '>';
  // Gmail n'accepte d'envoyer qu'au nom du compte Gmail lui-même : dans ce seul cas, l'expéditeur par défaut reste l'adresse Gmail.
  const gmailOnly = !process.env.BREVO_API_KEY && !process.env.SMTP_HOST && process.env.GMAIL_USER;
  const from = process.env.MAIL_FROM || (gmailOnly ? 'eRepeat AI <' + process.env.GMAIL_USER + '>' : official);
  if (process.env.BREVO_API_KEY) {
    /* Envoi par HTTPS (port 443) : fonctionne sur les hébergeurs qui bloquent les ports SMTP (Render gratuit, par exemple). */
    const url = process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email';
    const t = {
      async sendMail({ from, to, subject, text, html, replyTo }) {
        const m = /^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/.exec(from);
        const sender = m ? { name: (m[1] || '').trim() || 'eRepeat AI', email: m[2].trim() } : { name: 'eRepeat AI', email: String(from).trim() };
        const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
        try {
          const r = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ sender, to: [{ email: to }], ...(replyTo ? { replyTo: { email: replyTo } } : {}), subject, textContent: text, htmlContent: html }) });
          if (!r.ok) throw new Error('Brevo a refusé l’envoi (HTTP ' + r.status + ') : ' + (await r.text()).slice(0, 200));
        } finally { clearTimeout(tm); }
      }
    };
    return { t, from, mode: 'brevo' };
  }
  if (process.env.SMTP_HOST) {
    const o = { host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, secure: process.env.SMTP_SECURE === 'true' };
    if (process.env.SMTP_USER) o.auth = { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' };
    if (process.env.SMTP_INSECURE === '1') { o.ignoreTLS = true; o.tls = { rejectUnauthorized: false }; }
    return { t: nodemailer.createTransport(o), from, mode: 'smtp' };
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') } });
    return { t, from, mode: 'gmail' };
  }
  if (PROD && process.env.MAIL_MODE !== 'console') {
    console.error('Aucune messagerie configurée. Renseignez BREVO_API_KEY (recommandé en ligne) ou GMAIL_USER et GMAIL_APP_PASSWORD (voir LISEZMOI).');
    process.exit(1);
  }
  return { t: null, from, mode: 'console' };
}
const MAIL = buildMailer();

/* ---------- Base de données (PostgreSQL ou fichier JSON en développement) ---------- */
const { createStore, emptyDb } = require('./store');
const store = createStore(process.env, DATA_DIR);
if (PROD && store.kind === 'json') console.warn('ATTENTION : aucune base PostgreSQL (DATABASE_URL). Les données sont dans un fichier : à éviter en production.');
let db = emptyDb();
let dirty = false, timer = null, flushing = Promise.resolve();
function save() {
  dirty = true;
  if (timer) return;
  timer = setTimeout(() => { flush().catch(e => console.error('Écriture en base impossible :', e.message)); }, 200);
}
function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!dirty) return flushing;
  dirty = false;
  flushing = flushing.then(() => store.flush(db)).catch(e => { dirty = true; throw e; });
  return flushing;
}
async function shutdown() {
  try { await flush(); await store.close(); } catch (e) { console.error(e.message); }
  process.exit(0);
}
['SIGINT', 'SIGTERM'].forEach(sg => process.on(sg, shutdown));

/* ---------- Utilitaires ---------- */
const now = () => Date.now();
const lower = s => String(s || '').trim().toLowerCase();
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const validEmail = e => e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const hmac = s => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const mask = e => { const [u, d] = e.split('@'); return u.slice(0, 2) + '***@' + d; };
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!u && !!u.verified && ADMIN_EMAILS.includes(u.email);
const needAdmin = (req, res, next) => isAdmin(req.user) ? next() : fail(res, 403, 'admin', 'Réservé à l’équipe eRepeat AI.');
const pub = u => { const o = { id: u.id, role: u.role, name: u.name, email: u.email, matricule: u.matricule }; if (u.role === 'student') { o.grade = u.grade || null; o.serie = u.serie || null; o.project = u.project || null; o.aiPact = hasPact(u); }
  o.lang = u.lang || 'fr'; if (isAdmin(u)) o.admin = true; return o; };
const byEmail = e => Object.values(db.users).find(u => u.email === e);

async function hashPw(pw) { const salt = crypto.randomBytes(16); const k = await scrypt(pw, salt, 64); return salt.toString('hex') + ':' + k.toString('hex'); }
async function checkPw(pw, stored) {
  const [s, h] = String(stored || '0:0').split(':');
  const k = await scrypt(pw, Buffer.from(s, 'hex'), 64);
  return safeEq(k.toString('hex'), h);
}
const DUMMY = '00000000000000000000000000000000:' + '0'.repeat(128);

const hits = new Map();
function limit(key, max, ms) {
  const t = now(), h = hits.get(key);
  if (!h || t > h.reset) { hits.set(key, { n: 1, reset: t + ms }); return true; }
  h.n++;
  return h.n <= max;
}
setInterval(() => { const t = now(); for (const [k, v] of hits) if (t > v.reset) hits.delete(k); for (const [k, v] of Object.entries(db.sessions)) if (t > v.exp) delete db.sessions[k]; }, 10 * 60 * 1000).unref();

const LINK_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PFX = { student: 'EL', parent: 'PA', tutor: 'RE' };
function newMatricule(role) {
  for (;;) {
    let c = '';
    for (let i = 0; i < 8; i++) c += LINK_ALPHA[crypto.randomInt(LINK_ALPHA.length)];
    c = PFX[role] + '-' + c.slice(0, 4) + '-' + c.slice(4);
    if (!Object.values(db.users).some(u => u.matricule === c)) return c;
  }
}
function ensureMat(u) { if (!u.matricule || !u.matricule.startsWith(PFX[u.role] + '-')) u.matricule = newMatricule(u.role); }

/* ---------- E-mail ---------- */
async function sendCode(u, code, reset) {
  const m = I18N.codeMail(u.lang === 'en' ? 'en' : 'fr', { name: u.name, code, reset, tu: u.role === 'student' });
  const subject = m.subject, text = m.lines.join('\n');
  const html = '<div style="font-family:Arial,sans-serif;color:#0f1e45;max-width:480px;margin:auto;padding:24px">' +
    '<h2 style="color:#02215a;margin:0 0 4px">eRepeat <span style="color:#609dee">AI</span></h2>' +
    '<p style="color:#5b6a90;margin:0 0 20px;font-style:italic">' + m.tagline + '</p>' +
    '<p>' + m.hello + ' ' + esc(u.name) + ',</p>' +
    '<p>' + m.intro + '</p>' +
    '<p style="font-size:34px;letter-spacing:8px;font-weight:700;background:#e3ebfd;border-radius:12px;padding:14px 0;text-align:center;color:#0c51dd">' + code + '</p>' +
    '<p>' + m.valid + '</p>' +
    '<p style="color:#5b6a90;font-size:13px">' + m.ignore + '</p></div>';
  if (!MAIL.t) { console.log('[e-mail simulé] à ' + u.email + ' : ' + subject); return; }
  await MAIL.t.sendMail({ from: MAIL.from, replyTo: CONTACT_EMAIL, to: u.email, subject, text, html });
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

async function issueCode(u, reset) {
  const key = reset ? 'reset:' + u.id : u.id;
  const c = db.codes[key];
  const t = now();
  if (c && t - c.sent < RESEND_GAP) return { wait: Math.ceil((RESEND_GAP - (t - c.sent)) / 1000) };
  const hourStart = t - 3600 * 1000;
  const recent = (c && c.log ? c.log : []).filter(x => x > hourStart);
  if (recent.length >= 5) return { wait: 600 };
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  recent.push(t);
  db.codes[key] = { hash: hmac(key + ':' + code), exp: t + CODE_TTL, attempts: 0, sent: t, log: recent };
  save();
  try { await sendCode(u, code, reset); } catch (e) {
    console.error('Échec d’envoi de l’e-mail :', e.message);
    delete db.codes[key]; save();
    return { fail: true };
  }
  return { ok: true };
}

/* ---------- Application Express ---------- */
const app = express();
app.use((req, res, next) => { req.lang = I18N.norm(req.get('x-lang')); req.langGiven = !!req.get('x-lang'); next(); });

app.set('trust proxy', 1);
app.disable('x-powered-by');
const BIG = ['/api/works', '/api/submit'];
app.use(BIG, (req, res, next) => (req.method === 'POST' && !req.headers.authorization ? res.status(401).json({ error: 'auth', message: I18N.tr('Connexion requise.', req.lang) }) : next()), express.json({ limit: '6mb' }));
app.use(express.json({ limit: '60kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'" + (ALLOWED_ORIGINS.length ? ' ' + ALLOWED_ORIGINS.join(' ') : '') + "; frame-ancestors 'none'");
  if (req.headers.origin && (ALLOW_ANY || ALLOWED_ORIGINS.includes(req.headers.origin))) {
    res.setHeader('Access-Control-Allow-Origin', ALLOW_ANY ? '*' : req.headers.origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Lang');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
/* Langue de la requête : en-tête X-Lang (fr par défaut). */
const fail = (res, status, error, message) => res.status(status).json({ error, message: I18N.tr(message, res.req && res.req.lang) });
const ip = req => req.ip || 'x';

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
  const s = tok && db.sessions[sha(tok)];
  if (!s || now() > s.exp || !db.users[s.userId]) return fail(res, 401, 'auth', 'Session expirée. Reconnecte-toi.');
  req.user = db.users[s.userId]; req.tokenHash = sha(tok);
  next();
}
const need = role => (req, res, next) => req.user.role === role || (Array.isArray(role) && role.includes(req.user.role)) ? next() : fail(res, 403, 'role', 'Action non autorisée pour ce type de compte.');
const wrap = fn => (req, res) => Promise.resolve(fn(req, res)).catch(e => { console.error(e); fail(res, 500, 'server', 'Erreur du serveur. Réessaie dans un instant.'); });

function newSession(u) {
  const tok = crypto.randomBytes(32).toString('base64url');
  db.sessions[sha(tok)] = { userId: u.id, exp: now() + SESSION_TTL };
  save();
  return tok;
}

/* Programme béninois utilisé par l'IA : résumé public (version, nombre d'entrées, niveau de vérification, séries). */
app.get('/api/programme', (req, res) => res.json(AI.programme.summary()));
app.get('/api/health', (req, res) => res.json({ ok: true, mail: MAIL.mode, sender: (/<([^>]+)>/.exec(MAIL.from) || [0, MAIL.from])[1], ai: AI.enabled(), aiProvider: AI.enabled() ? AI.provider() : null }));

app.post('/api/signup', wrap(async (req, res) => {
  if (!limit('su:' + ip(req), +process.env.SIGNUP_PER_HOUR || 20, 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  const b = req.body || {};
  const role = b.role, email = lower(b.email), name = clean(b.name, 40), pw = String(b.password || '');
  if (!ROLES.includes(role)) return fail(res, 400, 'role', 'Choisis ton type de compte.');
  if (name.length < 2) return fail(res, 400, 'name', 'Écris ton prénom (2 lettres au moins).');
  if (!validEmail(email)) return fail(res, 400, 'email', 'Adresse e-mail invalide.');
  if (role === 'student' && !AI.validGrade(b.grade)) return fail(res, 400, 'grade', 'Choisis ta classe.');
  const sc = role === 'student' ? AI.checkSerie(b.grade, b.serie) : { ok: true, serie: null };
  if (!sc.ok) return fail(res, 400, 'serie', 'Choisis ta série.');
  if (pw.length < 8 || pw.length > 72) return fail(res, 400, 'password', 'Le mot de passe doit contenir au moins 8 caractères.');
  if (b.consent !== true) return fail(res, 400, 'consent', 'Accepte les conditions pour créer ton compte.');
  let u = byEmail(email);
  if (u && u.verified) return fail(res, 409, 'email_used', 'Cette adresse e-mail a déjà un compte. Connecte-toi.');
  if (!u) { u = { id: crypto.randomUUID(), email, createdAt: now(), verified: false }; db.users[u.id] = u; }
  u.role = role; u.name = name; u.passHash = await hashPw(pw); u.lang = req.lang;
  if (role === 'student') { u.grade = b.grade; if (sc.serie) u.serie = sc.serie; else delete u.serie; } else { delete u.grade; delete u.serie; }
  ensureMat(u);
  save();
  const r = await issueCode(u);
  if (r.fail) return fail(res, 502, 'mail_failed', 'L’e-mail n’a pas pu être envoyé. Vérifie l’adresse et réessaie.');
  if (r.wait) return res.json({ ok: true, email: mask(email), wait: r.wait });
  res.json({ ok: true, email: mask(email), wait: RESEND_GAP / 1000 });
}));

app.post('/api/resend', wrap(async (req, res) => {
  const email = lower((req.body || {}).email);
  if (!limit('rs:' + ip(req), 20, 3600e3)) return fail(res, 429, 'rate', 'Trop de demandes. Réessaie plus tard.');
  const u = byEmail(email);
  if (u && !u.verified) {
    if (req.langGiven) u.lang = req.lang;
    const r = await issueCode(u);
    if (r.fail) return fail(res, 502, 'mail_failed', 'L’e-mail n’a pas pu être envoyé. Réessaie dans un instant.');
    if (r.wait) return res.json({ ok: true, wait: r.wait });
  }
  res.json({ ok: true, wait: RESEND_GAP / 1000 });
}));

app.post('/api/verify', wrap(async (req, res) => {
  if (!limit('vf:' + ip(req), 40, 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  const email = lower((req.body || {}).email), code = String((req.body || {}).code || '').replace(/\D/g, '');
  const u = byEmail(email), c = u && db.codes[u.id];
  if (!u || !c) return fail(res, 400, 'invalid_code', 'Code incorrect ou expiré. Demande un nouveau code.');
  if (now() > c.exp) { delete db.codes[u.id]; save(); return fail(res, 400, 'expired', 'Ce code a expiré. Demande un nouveau code.'); }
  c.attempts++;
  if (c.attempts > 5) { delete db.codes[u.id]; save(); return fail(res, 429, 'too_many', 'Trop d’essais. Demande un nouveau code.'); }
  if (code.length !== 6 || !safeEq(hmac(u.id + ':' + code), c.hash)) { save(); return fail(res, 400, 'invalid_code', 'Code incorrect. Il te reste ' + (5 - c.attempts) + ' essai' + (5 - c.attempts > 1 ? 's' : '') + '.'); }
  u.verified = true; delete db.codes[u.id]; save();
  res.json({ token: newSession(u), user: pub(u) });
}));

/* ----- Mot de passe oublié : code par e-mail, puis nouveau mot de passe ----- */
app.post('/api/forgot', wrap(async (req, res) => {
  const email = lower((req.body || {}).email);
  if (!limit('fg:' + ip(req), 15, 3600e3) || !limit('fe:' + email, 5, 3600e3)) return fail(res, 429, 'rate', 'Trop de demandes. Réessaie plus tard.');
  const u = byEmail(email);
  if (u && u.verified) {
    if (req.langGiven) u.lang = req.lang;
    const r = await issueCode(u, true);
    if (r.fail) return fail(res, 502, 'mail_failed', 'L’e-mail n’a pas pu être envoyé. Réessaie dans un instant.');
  }
  res.json({ ok: true, email: validEmail(email) ? mask(email) : '', wait: RESEND_GAP / 1000 });
}));

app.post('/api/reset', wrap(async (req, res) => {
  if (!limit('rp:' + ip(req), 40, 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  const b = req.body || {}, email = lower(b.email), code = String(b.code || '').replace(/\D/g, ''), pw = String(b.password || '');
  const u = byEmail(email), key = u && 'reset:' + u.id, c = u && db.codes[key];
  if (!u || !c || !u.verified) return fail(res, 400, 'invalid_code', 'Code incorrect ou expiré. Demande un nouveau code.');
  if (now() > c.exp) { delete db.codes[key]; save(); return fail(res, 400, 'expired', 'Ce code a expiré. Demande un nouveau code.'); }
  c.attempts++;
  if (c.attempts > 5) { delete db.codes[key]; save(); return fail(res, 429, 'too_many', 'Trop d’essais. Demande un nouveau code.'); }
  if (code.length !== 6 || !safeEq(hmac(key + ':' + code), c.hash)) { save(); return fail(res, 400, 'invalid_code', 'Code incorrect. Il te reste ' + (5 - c.attempts) + ' essai' + (5 - c.attempts > 1 ? 's' : '') + '.'); }
  if (pw.length < 8 || pw.length > 72) return fail(res, 400, 'password', 'Le mot de passe doit contenir au moins 8 caractères.');
  u.passHash = await hashPw(pw);
  delete db.codes[key];
  for (const [k, ss] of Object.entries(db.sessions)) if (ss.userId === u.id) delete db.sessions[k];
  save();
  res.json({ token: newSession(u), user: pub(u) });
}));

app.post('/api/login', wrap(async (req, res) => {
  const email = lower((req.body || {}).email), pw = String((req.body || {}).password || '');
  if (!limit('li:' + ip(req), 40, 900e3) || !limit('le:' + email, 10, 900e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie dans quelques minutes.');
  const u = byEmail(email);
  const ok = await checkPw(pw, u ? u.passHash : DUMMY);
  if (!u || !ok) return fail(res, 401, 'login', 'E-mail ou mot de passe incorrect.');
  if (!u.verified) return fail(res, 403, 'unverified', 'Ton compte n’est pas encore validé. Entre le code reçu par e-mail.');
  res.json({ token: newSession(u), user: pub(u) });
}));

app.post('/api/logout', auth, (req, res) => { delete db.sessions[req.tokenHash]; save(); res.json({ ok: true }); });

function linkedAdults(studentId) {
  return db.links.filter(l => l.studentId === studentId).map(l => { const a = db.users[l.adultId]; return a ? { linkId: l.id, name: a.name, role: a.role, matricule: a.matricule } : null; }).filter(Boolean);
}
app.get('/api/me', auth, (req, res) => {
  const u = req.user, out = { user: pub(u) };
  if (u.role === 'student') out.linked = linkedAdults(u.id);
  if (u.role === 'tutor') { const p = db.tutorProfiles[u.id]; out.listing = p ? p.listing : 'none'; }
  res.json(out);
});

app.put('/api/lang', auth, (req, res) => { req.user.lang = I18N.norm((req.body || {}).lang); save(); res.json({ user: pub(req.user) }); });
app.put('/api/me', auth, need('student'), (req, res) => {
  const g = (req.body || {}).grade;
  if (!AI.validGrade(g)) return fail(res, 400, 'grade', 'Choisis ta classe.');
  const sc = AI.checkSerie(g, (req.body || {}).serie);
  if (!sc.ok) return fail(res, 400, 'serie', 'Choisis ta série.');
  req.user.grade = g;
  if (sc.serie) req.user.serie = sc.serie; else delete req.user.serie;
  save();
  res.json({ user: pub(req.user) });
});

/* Charte du bon usage de l'IA : l'élève l'accepte avant d'utiliser le coach ou les indices (retour critique n° 3). */
const AI_PACT_VERSION = 1;
const hasPact = u => !!u.aiPact && u.aiPact.v === AI_PACT_VERSION;
app.put('/api/ai-pact', auth, need('student'), (req, res) => {
  if ((req.body || {}).accept !== true) return fail(res, 400, 'ai_pact', 'Coche la charte pour l’accepter.');
  req.user.aiPact = { v: AI_PACT_VERSION, at: now() }; save();
  res.json({ user: pub(req.user) });
});
function pactGate(req, res) {
  if (hasPact(req.user)) return true;
  fail(res, 403, 'ai_pact', 'Avant d’utiliser l’IA, lis et accepte la charte du bon usage de l’IA (onglet Coach).');
  return false;
}

/* Projet de vie : ce que l'élève veut devenir ou réussir. Il motive le coach et est visible des adultes liés. */
app.put('/api/project', auth, need('student'), (req, res) => {
  const b = req.body || {}, goal = clean(b.goal, 120), why = clean(b.why, 240);
  if (!goal) { delete req.user.project; save(); return res.json({ user: pub(req.user) }); }
  if (goal.length < 3) return fail(res, 400, 'goal', 'Décris ton projet en quelques mots (3 lettres au moins).');
  req.user.project = { goal, why, at: now() }; save();
  res.json({ user: pub(req.user) });
});

app.delete('/api/me', auth, wrap(async (req, res) => {
  const u = req.user;
  if (!(await checkPw(String((req.body || {}).password || ''), u.passHash))) return fail(res, 401, 'login', 'Mot de passe incorrect.');
  db.links = db.links.filter(l => l.studentId !== u.id && l.adultId !== u.id);
  db.assignments = db.assignments.filter(a => a.studentId !== u.id && a.tutorId !== u.id);
  purgeUserContent(u);
  delete db.progress[u.id]; delete db.codes[u.id]; delete db.tutorProfiles[u.id];
  db.reviews = db.reviews.filter(r => r.tutorId !== u.id && r.parentId !== u.id);
  db.requests = db.requests.filter(r => r.tutorId !== u.id && r.parentId !== u.id);
  for (const [k, s] of Object.entries(db.sessions)) if (s.userId === u.id) delete db.sessions[k];
  delete db.users[u.id]; save();
  res.json({ ok: true });
}));

/* ----- Résultats de l'élève ----- */
function sanitizeProgress(b) {
  const out = { mastery: {}, hist: [], done: [], updatedAt: now() };
  const m = (b && b.mastery) || {};
  Object.keys(m).slice(0, 400).forEach(k => { const v = +m[k]; if (isTopic(k) && isFinite(v) && m[k] !== null && m[k] !== undefined && m[k] !== '') out.mastery[k] = Math.max(0, Math.min(1, v)); });
  (Array.isArray(b && b.hist) ? b.hist.slice(-200) : []).forEach(h => {
    if (h && isTopic(h.chap) && isFinite(+h.t)) out.hist.push({ t: +h.t, chap: h.chap, ok: !!h.ok, first: h.first === undefined ? undefined : !!h.first, tag: ['methode', 'calcul', 'signe', 'oubli', 'notion'].includes(h.tag) ? h.tag : null });
  });
  (Array.isArray(b && b.done) ? b.done.slice(-60) : []).forEach(t => { if (isFinite(+t)) out.done.push(+t); });
  out.exams = cleanExams(b && b.exams);
  return out;
}
/* Évaluations que l'élève prépare (interrogation, devoir, composition, examen) et plan du coach. */
const EXAM_KINDS = ['interro', 'devoir', 'compo', 'examen'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function cleanExams(list) {
  const out = [];
  (Array.isArray(list) ? list.slice(0, 30) : []).forEach(e => {
    if (!e || typeof e !== 'object' || !/^[a-z0-9]{4,16}$/.test(e.id) || !EXAM_KINDS.includes(e.kind) || !DAY_RE.test(e.date) || !/^[mfsahcvpenot]$/.test(e.subj)) return;
    const x = { id: e.id, kind: e.kind, subj: e.subj, date: e.date, title: AI.str(e.title, 80), chaps: (Array.isArray(e.chaps) ? e.chaps : []).filter(isTopic).slice(0, 15), extra: AI.str(e.extra, 200), course: AI.str(e.course, 3000), at: isFinite(+e.at) ? +e.at : now() };
    const c = e.coach;
    if (c && typeof c === 'object' && DAY_RE.test(c.from) && Array.isArray(c.days)) {
      x.coach = {
        from: c.from, at: isFinite(+c.at) ? +c.at : now(), resume: AI.str(c.resume, 500),
        days: c.days.slice(0, 21).filter(d => d && DAY_RE.test(d.d)).map(d => ({ d: d.d, chaps: (Array.isArray(d.chaps) ? d.chaps : []).filter(isTopic).slice(0, 6), act: AI.PREP_ACTS.includes(d.act) ? d.act : 'seance', min: Math.max(5, Math.min(90, Math.round(+d.min) || 20)), tip: AI.str(d.tip, 240) })),
        tips: (Array.isArray(c.tips) ? c.tips : []).map(v => AI.str(v, 200)).filter(Boolean).slice(0, 5)
      };
    }
    out.push(x);
  });
  return out;
}
app.put('/api/progress', auth, need('student'), (req, res) => { db.progress[req.user.id] = sanitizeProgress(req.body); save(); res.json({ ok: true }); });
app.get('/api/progress', auth, need('student'), (req, res) => res.json(db.progress[req.user.id] || null));

/* ----- IA : exercices vérifiés et coach (clé ANTHROPIC_API_KEY sur le serveur) ----- */
const AI_MSG = {
  ai_off: 'L’IA n’est pas encore activée sur le serveur.',
  ai_busy: 'L’IA est très sollicitée. Réessaie dans une minute.',
  ai_key: 'L’IA est mal configurée sur le serveur.',
  ai_unreachable: 'L’IA ne répond pas. Réessaie dans un instant.',
  ai_http: 'L’IA a refusé la demande. Réessaie dans un instant.',
  ai_failed: 'Je n’ai pas réussi à préparer des exercices sûrs pour ce sujet. Essaie de reformuler le sujet ou réessaie.'
};
function aiFail(res, e) {
  if (!(e instanceof AI.AIError)) throw e;
  if (e.code !== 'ai_off') console.error('[IA]', e.code, e.message);
  return fail(res, e.code === 'ai_off' || e.code === 'ai_key' ? 503 : e.code === 'ai_busy' ? 429 : 502, e.code, AI_MSG[e.code] || AI_MSG.ai_http);
}
function aiGate(req, res, key, max, calls) {
  if (!AI.enabled()) { fail(res, 503, 'ai_off', AI_MSG.ai_off); return false; }
  if (!limit(key + req.user.id, max, 3600e3)) { fail(res, 429, 'rate', 'Tu as beaucoup travaillé avec l’IA. Reprends dans un moment.'); return false; }
  if (!AI.budget(calls)) { fail(res, 429, 'ai_busy', AI_MSG.ai_busy); return false; }
  return true;
}
const SUBJECT_LIST = AI.SUBJECTS;
const courseText = v => AI.str(v, 6000);

app.post('/api/exercises', auth, need('student'), wrap(async (req, res) => {
  const b = req.body || {};
  const grade = AI.validGrade(b.grade) ? b.grade : req.user.grade;
  if (!AI.validGrade(grade)) return fail(res, 400, 'grade', 'Choisis d’abord ta classe.');
  if (!SUBJECT_LIST.includes(b.subject)) return fail(res, 400, 'subject', 'Matière invalide.');
  const topic = AI.str(b.topic, 100);
  if (topic.length < 2) return fail(res, 400, 'topic', 'Indique le sujet à travailler.');
  const level = Math.max(1, Math.min(3, Math.round(+b.level) || 2)), n = Math.max(1, Math.min(8, Math.round(+b.n) || 5));
  if (!aiGate(req, res, 'ex:', 30, 2)) return;
  try { res.json(await AI.exercises({ lang: req.lang, grade, serie: AI.serieMode(grade) === 'none' ? null : req.user.serie || null, subject: b.subject, topic, level, n, course: courseText(b.course) })); }
  catch (e) { aiFail(res, e); }
}));

/* Plan de préparation d'une évaluation, préparé par l'IA. Le plan revient à l'élève, qui l'enregistre avec ses évaluations. */
app.post('/api/prep/plan', auth, need('student'), wrap(async (req, res) => {
  const b = req.body || {};
  const grade = req.user.grade;
  if (!AI.validGrade(grade)) return fail(res, 400, 'grade', 'Choisis d’abord ta classe.');
  if (!EXAM_KINDS.includes(b.kind)) return fail(res, 400, 'kind', 'Type d’évaluation invalide.');
  if (!SUBJECT_LIST.includes(b.subject)) return fail(res, 400, 'subject', 'Matière invalide.');
  if (!DAY_RE.test(b.date) || !DAY_RE.test(b.today)) return fail(res, 400, 'date', 'Date invalide.');
  const left = Math.round((Date.parse(b.date + 'T12:00:00Z') - Date.parse(b.today + 'T12:00:00Z')) / 864e5);
  if (!(left >= 1 && left <= 120)) return fail(res, 400, 'date', 'L’évaluation doit avoir lieu dans les 120 prochains jours, après aujourd’hui.');
  const notions = (Array.isArray(b.notions) ? b.notions : []).slice(0, 15).map(n => ({ name: AI.str(n && n.name, 100), pct: n && typeof n.pct === 'number' && isFinite(n.pct) ? Math.max(0, Math.min(100, Math.round(n.pct))) : null })).filter(n => n.name.length >= 2);
  if (!notions.length) return fail(res, 400, 'notions', 'Choisis au moins une notion à préparer.');
  if (!pactGate(req, res)) return;
  if (!aiGate(req, res, 'pp:', 12, 1)) return;
  const errors = (Array.isArray(b.errors) ? b.errors : []).filter(x => ['methode', 'calcul', 'signe', 'oubli', 'notion'].includes(x)).slice(0, 3);
  try {
    res.json(await AI.prepPlan({ lang: req.lang, grade, serie: AI.serieMode(grade) === 'none' ? null : req.user.serie || null, kind: b.kind, subject: b.subject, title: AI.str(b.title, 80), left, days: left, notions, extra: AI.str(b.extra, 200), course: AI.str(b.course, 3000), errors }));
  } catch (e) { aiFail(res, e); }
}));

app.post('/api/coach', auth, need('student'), wrap(async (req, res) => {
  const b = req.body || {};
  const messages = AI.cleanMessages(b.messages);
  if (!messages.length) return fail(res, 400, 'messages', 'Écris ta question.');
  const grade = AI.validGrade(b.grade) ? b.grade : req.user.grade;
  if (!pactGate(req, res)) return;
  if (!aiGate(req, res, 'co:', 80, 1)) return;
  try {
    const text = await AI.coach({ lang: req.lang, name: req.user.name, grade, serie: AI.serieMode(grade) === 'none' ? null : req.user.serie || null, project: req.user.project || null, subject: SUBJECT_LIST.includes(b.subject) ? b.subject : '', topic: AI.str(b.topic, 100), course: courseText(b.course), messages });
    res.json({ text });
  } catch (e) { aiFail(res, e); }
}));

function summarize(p) {
  if (!p) return { empty: true, exams: [], mastery: {}, rate: null, exercises: 0, sessions: 0, week: 0, last: null, errors: {} };
  const firsts = p.hist.filter(h => h.first !== undefined), errors = {};
  p.hist.slice(-40).forEach(h => { if (h.tag) errors[h.tag] = (errors[h.tag] || 0) + 1; });
  const lim = now() - 7 * 864e5;
  const today = new Date(now() - 864e5).toISOString().slice(0, 10);
  const exams = (p.exams || []).filter(e => e.date >= today).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 5).map(e => ({ id: e.id, kind: e.kind, subj: e.subj, date: e.date, title: e.title, chaps: e.chaps, extra: e.extra, plan: !!e.coach }));
  return { empty: false, exams, mastery: p.mastery, rate: firsts.length ? Math.round(100 * firsts.filter(h => h.first).length / firsts.length) : null, exercises: p.hist.length, sessions: p.done.length, week: p.done.filter(t => t > lim).length, last: p.hist.length ? p.hist[p.hist.length - 1].t : (p.done.length ? p.done[p.done.length - 1] : null), errors };
}

/* ----- Liaison parent / répétiteur avec un élève ----- */
const MAX_PARENTS = 2, MAX_TUTORS = 6;   // par élève ; un parent ou un répétiteur peut suivre autant d'élèves qu'il veut
app.post('/api/link', auth, need(['parent', 'tutor']), (req, res) => {
  if (!limit('lk:' + req.user.id, 15, 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  let raw = String((req.body || {}).matricule || (req.body || {}).code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.length === 10 && raw.startsWith('EL')) raw = raw.slice(2);
  const code = 'EL-' + raw.slice(0, 4) + '-' + raw.slice(4);
  const s = raw.length === 8 && Object.values(db.users).find(u => u.role === 'student' && u.verified && u.matricule === code);
  if (!s) return fail(res, 404, 'code', 'Matricule introuvable. Vérifie-le avec l’élève (format EL-XXXX-XXXX).');
  if (db.links.some(l => l.studentId === s.id && l.adultId === req.user.id)) return fail(res, 409, 'exists', 'Cet élève est déjà dans ta liste.');
  const same = db.links.filter(l => l.studentId === s.id && (db.users[l.adultId] || {}).role === req.user.role).length;
  if (req.user.role === 'parent' && same >= MAX_PARENTS) return fail(res, 409, 'full', 'Cet élève est déjà suivi par ' + MAX_PARENTS + ' parents : c’est le maximum.');
  if (req.user.role === 'tutor' && same >= MAX_TUTORS) return fail(res, 409, 'full', 'Cet élève a déjà ' + MAX_TUTORS + ' répétiteurs : c’est le maximum.');
  db.links.push({ id: crypto.randomUUID(), studentId: s.id, adultId: req.user.id, at: now() });
  save();
  res.json({ ok: true, student: s.name });
});
app.delete('/api/link/:id', auth, (req, res) => {
  const i = db.links.findIndex(l => l.id === req.params.id && (l.studentId === req.user.id || l.adultId === req.user.id || (req.user.role === 'parent' && db.links.some(x => x.adultId === req.user.id && x.studentId === l.studentId))));
  if (i < 0) return fail(res, 404, 'link', 'Liaison introuvable.');
  const l = db.links[i], who = (db.users[l.adultId] || {}).role;
  /* Qui peut retirer qui : un adulte se retire lui-même ; l'élève retire un parent mais jamais un répétiteur ; un parent retire un répétiteur de son enfant. */
  const allowed = l.adultId === req.user.id || (req.user.role === 'student' && who === 'parent') || (req.user.role === 'parent' && who === 'tutor');
  if (!allowed) return fail(res, 403, 'forbidden', req.user.role === 'student' ? 'Seul un de tes parents, ou le répétiteur lui-même, peut retirer un répétiteur.' : 'Seule la personne concernée peut se retirer.');
  db.links.splice(i, 1);
  db.assignments = db.assignments.filter(a => !(a.studentId === l.studentId && a.tutorId === l.adultId));
  dropStudentFromTutor(l.adultId, l.studentId);
  save(); res.json({ ok: true });
});
/* ----- Suivi par le parent : alertes (travail non rendu, échéances, inactivité) ----- */
const beninToday = () => new Date(now() + 3600e3).toISOString().slice(0, 10);   // le Bénin est à UTC+1
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const IDLE_DAYS = 4;
function alertsFor(s, tid, summary, linkedAt) {
  const today = beninToday(), soon = addDays(today, 2), out = [];
  db.works.filter(w => w.kind === 'exercice' && w.studentIds.includes(s.id) && (!tid || w.tutorId === tid) && w.due).forEach(w => {
    if (subOf(w.id, s.id)) return;
    if (w.due < today) out.push({ type: 'work_late', level: 'high', id: w.id, title: w.title, kind: w.kind, due: w.due });
    else if (w.due <= soon) out.push({ type: 'work_soon', level: 'info', id: w.id, title: w.title, kind: w.kind, due: w.due });
  });
  db.assignments.filter(a => a.studentId === s.id && !a.doneAt && (!tid || a.tutorId === tid)).forEach(a => {
    if (a.due ? a.due < today : now() - a.at > 3 * 864e5) out.push({ type: 'assignment_late', level: 'high', id: a.id, chap: a.chap, due: a.due || null, since: a.at });
    else if (a.due && a.due <= soon) out.push({ type: 'assignment_soon', level: 'info', id: a.id, chap: a.chap, due: a.due });
  });
  const last = summary && summary.last ? summary.last : 0, idle = Math.floor((now() - (last || linkedAt || now())) / 864e5);
  if (idle >= IDLE_DAYS) out.push({ type: 'inactive', level: idle >= 7 ? 'high' : 'warn', days: idle, never: !last });
  const rank = { high: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}
app.get('/api/children', auth, need(['parent', 'tutor']), (req, res) => {
  const list = db.links.filter(l => l.adultId === req.user.id).map(l => {
    const s = db.users[l.studentId]; if (!s) return null;
    const o = { linkId: l.id, studentId: s.id, name: s.name, summary: summarize(db.progress[s.id]) };
    o.matricule = s.matricule; o.grade = s.grade || null; o.serie = s.serie || null; o.project = s.project || null;
    o.works = worksFor(s.id, req.user.role === 'tutor' ? req.user.id : null);
    o.alerts = alertsFor(s, req.user.role === 'tutor' ? req.user.id : null, o.summary, l.at);
    if (req.user.role === 'parent') o.assignments = db.assignments.filter(a => a.studentId === s.id).sort((a, b) => b.at - a.at).slice(0, 30).map(a => ({ id: a.id, chap: a.chap, note: a.note, at: a.at, doneAt: a.doneAt, due: a.due || null, tutor: (db.users[a.tutorId] || {}).name || '' }));
    if (req.user.role === 'parent') o.tutors = db.links.filter(x => x.studentId === s.id && (db.users[x.adultId] || {}).role === 'tutor').map(x => ({ linkId: x.id, id: x.adultId, name: db.users[x.adultId].name, matricule: db.users[x.adultId].matricule }));
    if (req.user.role === 'tutor') o.assignments = db.assignments.filter(a => a.tutorId === req.user.id && a.studentId === s.id).map(a => ({ id: a.id, chap: a.chap, note: a.note, at: a.at, doneAt: a.doneAt, due: a.due || null }));
    return o;
  }).filter(Boolean);
  res.json({ children: list });
});

/* ----- Devoirs du répétiteur ----- */
app.post('/api/assign', auth, need('tutor'), (req, res) => {
  const b = req.body || {};
  if (!isTopic(b.chap)) return fail(res, 400, 'chap', 'Chapitre invalide.');
  if (!db.links.some(l => l.adultId === req.user.id && l.studentId === b.studentId)) return fail(res, 403, 'link', 'Cet élève n’est pas dans ta liste.');
  const a = { id: crypto.randomUUID(), tutorId: req.user.id, studentId: b.studentId, chap: b.chap, note: clean(b.note, 200), at: now(), doneAt: null, due: /^\d{4}-\d{2}-\d{2}$/.test(b.due || '') ? b.due : null };
  db.assignments.push(a); save();
  res.json({ ok: true, id: a.id });
});
app.delete('/api/assignments/:id', auth, need('tutor'), (req, res) => {
  const n = db.assignments.length;
  db.assignments = db.assignments.filter(a => !(a.id === req.params.id && a.tutorId === req.user.id));
  save(); res.json({ ok: db.assignments.length < n });
});
app.get('/api/assignments', auth, need('student'), (req, res) => {
  res.json({ assignments: db.assignments.filter(a => a.studentId === req.user.id).map(a => ({ id: a.id, chap: a.chap, note: a.note, at: a.at, doneAt: a.doneAt, due: a.due || null, tutor: (db.users[a.tutorId] || {}).name || '' })) });
});
app.post('/api/assignments/:id/done', auth, need('student'), (req, res) => {
  const a = db.assignments.find(x => x.id === req.params.id && x.studentId === req.user.id);
  if (!a) return fail(res, 404, 'assignment', 'Devoir introuvable.');
  if (!a.doneAt) { a.doneAt = now(); save(); }
  res.json({ ok: true });
});


/* ----- Contenus du répétiteur : cours, exercices, travail en ligne ----- */
const MAX_FILE = 3 * 1024 * 1024;
function sniff(b) {
  if (b.slice(0, 4).toString('latin1') === '%PDF') return 'application/pdf';
  if (b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}
function saveFile(f) {
  if (!f || !f.data) return null;
  const buf = Buffer.from(String(f.data).replace(/^data:[^,]*,/, ''), 'base64');
  if (!buf.length) return null;
  if (buf.length > MAX_FILE) throw 'Fichier trop lourd (3 Mo maximum).';
  const mime = sniff(buf);
  if (!mime) throw 'Format non accepté : PDF, PNG, JPEG ou WEBP.';
  const id = crypto.randomUUID();
  store.putFile(id, mime, buf);
  return { id, name: clean(f.name, 80) || 'document', mime, size: buf.length };
}
const rmFile = f => { if (f) store.delFile(f.id); };
const studentsOf = tid => db.links.filter(l => l.adultId === tid).map(l => l.studentId);
const person = id => { const u = db.users[id]; return u ? { id: u.id, name: u.name, matricule: u.matricule, role: u.role } : null; };
const subOf = (wid, sid) => db.submissions.find(x => x.workId === wid && x.studentId === sid);
const AIMODES = ['none', 'hints', 'after'];
const modeOf = w => (AIMODES.includes(w.aiMode) ? w.aiMode : 'hints');   // par défaut : indices seulement, la correction attend le répétiteur
const subSummary = s => (s ? { score: s.validatedAt ? s.score : null, total: s.total, at: s.at, hasText: !!s.text, hasFile: !!s.file, feedback: !!s.feedback, validated: !!s.validatedAt } : null);
function dropStudentFromTutor(tid, sid) {
  db.works.forEach(w => { if (w.tutorId === tid && w.studentIds.includes(sid)) { w.studentIds = w.studentIds.filter(x => x !== sid); db.submissions.filter(x => x.workId === w.id && x.studentId === sid).forEach(x => rmFile(x.file)); db.submissions = db.submissions.filter(x => !(x.workId === w.id && x.studentId === sid)); db.hints = db.hints.filter(h => !(h.workId === w.id && h.studentId === sid)); } });
  db.works = db.works.filter(w => { if (w.studentIds.length) return true; rmFile(w.file); db.submissions.filter(x => x.workId === w.id).forEach(x => rmFile(x.file)); db.submissions = db.submissions.filter(x => x.workId !== w.id); db.hints = db.hints.filter(h => h.workId !== w.id); return false; });
}
function purgeUserContent(u) {
  db.works.filter(w => w.tutorId === u.id).forEach(w => { rmFile(w.file); db.submissions.filter(x => x.workId === w.id).forEach(x => rmFile(x.file)); db.submissions = db.submissions.filter(x => x.workId !== w.id); db.hints = db.hints.filter(h => h.workId !== w.id); });
  db.works = db.works.filter(w => w.tutorId !== u.id);
  db.hints = db.hints.filter(h => h.studentId !== u.id);
  db.submissions.filter(x => x.studentId === u.id).forEach(x => rmFile(x.file));
  db.submissions = db.submissions.filter(x => x.studentId !== u.id);
  db.works.forEach(w => { w.studentIds = w.studentIds.filter(x => x !== u.id); });
  db.messages = db.messages.filter(m => m.from !== u.id && m.to !== u.id);
}
function worksFor(sid, tid) {
  return db.works.filter(w => w.studentIds.includes(sid) && (!tid || w.tutorId === tid)).sort((a, b) => b.at - a.at).slice(0, 20).map(w => {
    const s = subOf(w.id, sid);
    const see = !!s && (!!tid || !!s.validatedAt);
    return { id: w.id, kind: w.kind, title: w.title, subject: w.subject, tutor: (db.users[w.tutorId] || {}).name || '', at: w.at, due: w.due, done: !!s, score: see ? s.score : null, total: s ? s.total : null, validated: !!s && !!s.validatedAt, stuck: s ? (s.stuck || []).length : 0, oral: s && s.validatedAt ? (s.oral || []).length : 0 };
  });
}
function cleanQuestions(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const q of arr.slice(0, 20)) {
    const text = clean(q && q.q, 300), raw = Array.isArray(q && q.opts) ? q.opts.slice(0, 4).map(o => clean(o, 120)) : [];
    const ans = +(q && q.ans);
    if (text.length < 2 || !Number.isInteger(ans) || ans < 0 || ans >= raw.length || !raw[ans]) return null;
    const map = [], opts = [];
    raw.forEach((o, i) => { if (o) { map[i] = opts.length; opts.push(o); } });
    if (opts.length < 2) return null;
    out.push({ q: text, opts, ans: map[ans], expl: clean(q.expl, 300) });
  }
  return out;
}
const bodyText = s => String(s || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
const fileErr = (res, e) => (typeof e === 'string' ? fail(res, 400, 'file', e) : null);

app.post('/api/works', auth, need('tutor'), wrap(async (req, res) => {
  const b = req.body || {};
  if (!['cours', 'exercice'].includes(b.kind)) return fail(res, 400, 'kind', 'Choisis : cours ou exercice.');
  const title = clean(b.title, 120);
  if (title.length < 2) return fail(res, 400, 'title', 'Donne un titre (2 lettres au moins).');
  let questions = [];
  if (b.kind === 'exercice' && Array.isArray(b.questions) && b.questions.length) {
    questions = cleanQuestions(b.questions);
    if (!questions) return fail(res, 400, 'questions', 'Chaque question doit avoir un énoncé, 2 à 4 réponses et une bonne réponse.');
  }
  const mine = studentsOf(req.user.id);
  let ids = mine;
  if (Array.isArray(b.studentIds) && b.studentIds.length) { ids = b.studentIds.filter(id => mine.includes(id)); if (!ids.length) return fail(res, 400, 'students', 'Élève introuvable dans ta liste.'); }
  if (!ids.length) return fail(res, 400, 'students', 'Aucun élève lié. Ajoute d’abord un élève avec son matricule.');
  let file = null;
  try { file = saveFile(b.file); } catch (e) { const r = fileErr(res, e); if (r) return r; throw e; }
  const body = bodyText(b.body).slice(0, 8000);
  if (!body && !file && !questions.length) return fail(res, 400, 'empty', 'Ajoute un texte, un document ou des questions.');
  const w = { id: crypto.randomUUID(), tutorId: req.user.id, kind: b.kind, title, subject: clean(b.subject, 40) || 'Autre', body, questions, file, studentIds: ids, due: /^\d{4}-\d{2}-\d{2}$/.test(b.due || '') ? b.due : null, at: now(), aiMode: AIMODES.includes(b.aiMode) ? b.aiMode : 'hints', needExplain: b.needExplain !== false };
  db.works.push(w); save();
  res.json({ ok: true, id: w.id });
}));

app.get('/api/works', auth, need(['tutor', 'student']), (req, res) => {
  const u = req.user;
  if (u.role === 'tutor') {
    return res.json({ works: db.works.filter(w => w.tutorId === u.id).sort((a, b) => b.at - a.at).map(w => ({ id: w.id, kind: w.kind, title: w.title, subject: w.subject, at: w.at, due: w.due, hasFile: !!w.file, qCount: w.questions.length, targets: w.studentIds.map(person).filter(Boolean), done: db.submissions.filter(s => s.workId === w.id).length, toReview: db.submissions.filter(s => s.workId === w.id && !s.validatedAt).length, aiMode: modeOf(w) })) });
  }
  res.json({ works: db.works.filter(w => w.studentIds.includes(u.id)).sort((a, b) => b.at - a.at).map(w => ({ id: w.id, kind: w.kind, title: w.title, subject: w.subject, tutor: person(w.tutorId), at: w.at, due: w.due, hasFile: !!w.file, qCount: w.questions.length, aiMode: modeOf(w), sub: subSummary(subOf(w.id, u.id)) })) });
});

/* Ce que chacun voit d'un travail rendu. L'élève ne voit son score et sa correction qu'après la validation du répétiteur ;
   les bonnes réponses et explications n'apparaissent que si le répétiteur a choisi « correction après validation ». */
function subFull(s, w, viewer) {
  if (!s) return null;
  const tutor = viewer === 'tutor', rel = tutor || !!s.validatedAt, mode = modeOf(w);
  const o = { id: s.id, total: s.total, text: s.text, hasFile: !!s.file, fileName: s.file && s.file.name, at: s.at, attempts: s.attempts, feedback: s.feedback, validated: !!s.validatedAt, validatedAt: s.validatedAt || null, explain: s.explain || '', stuck: s.stuck || [], oral: s.validatedAt ? s.oral || [] : [] };
  if (rel) o.score = s.score;
  if (w.questions.length) {
    o.results = w.questions.map((q, i) => {
      const r = { mine: s.answers[i], blocked: s.answers[i] === -1 };
      if (rel) r.ok = s.answers[i] === q.ans;
      if (tutor || (s.validatedAt && mode === 'after')) { r.ans = q.ans; r.expl = q.expl; }
      return r;
    });
  }
  if (tutor) {
    o.oral = s.oral || [];
    o.log = s.log || [];
    o.hints = db.hints.filter(h => h.workId === w.id && h.studentId === s.studentId).map(h => ({ q: h.q, ask: h.ask, at: h.at }));
  }
  return o;
}
app.get('/api/works/:id', auth, need(['tutor', 'student', 'parent']), (req, res) => {
  const w = db.works.find(x => x.id === req.params.id), u = req.user;
  const kids = u.role === 'parent' && w ? studentsOf(u.id).filter(id => w.studentIds.includes(id)) : [];
  if (!w || (u.role === 'tutor' ? w.tutorId !== u.id : u.role === 'parent' ? !kids.length : !w.studentIds.includes(u.id))) return fail(res, 404, 'work', 'Contenu introuvable.');
  const base = { id: w.id, kind: w.kind, title: w.title, subject: w.subject, body: w.body, due: w.due, at: w.at, hasFile: !!w.file, fileId: w.file && w.file.id, fileName: w.file && w.file.name, tutor: person(w.tutorId) };
  if (u.role === 'tutor') {
    base.questions = w.questions; base.aiMode = modeOf(w); base.needExplain = !!w.needExplain;
    base.targets = w.studentIds.map(person).filter(Boolean);
    base.submissions = db.submissions.filter(s => s.workId === w.id).map(s => Object.assign(subFull(s, w, 'tutor'), { student: person(s.studentId), fileId: s.file && s.file.id }));
    return res.json({ work: base });
  }
  base.questions = w.questions.map(q => ({ q: q.q, opts: q.opts }));
  base.aiMode = modeOf(w); base.needExplain = !!w.needExplain; base.ai = AI.enabled();
  if (u.role === 'parent') { base.children = kids.map(id => Object.assign({ student: person(id) }, { sub: subSummary(subOf(w.id, id)) })); return res.json({ work: base }); }
  const s = subOf(w.id, u.id), sf = subFull(s, w, 'student');
  if (sf && s.file) sf.fileId = s.file.id;
  res.json({ work: base, sub: sf });
});

app.post('/api/submit/:id', auth, need('student'), wrap(async (req, res) => {
  const w = db.works.find(x => x.id === req.params.id && x.studentIds.includes(req.user.id));
  if (!w || w.kind !== 'exercice') return fail(res, 404, 'work', 'Exercice introuvable.');
  const b = req.body || {}, q = w.questions;
  const prev = subOf(w.id, req.user.id);
  if (prev && prev.validatedAt) return fail(res, 409, 'validated', 'Ton répétiteur a déjà validé ce travail. Demande-lui de le rouvrir si tu dois le refaire.');
  let answers = [], score = null, total = null;
  if (q.length) {
    answers = Array.isArray(b.answers) ? b.answers : [];
    if (answers.length !== q.length || answers.some(x => !Number.isInteger(x) || x < -1 || x > 3)) return fail(res, 400, 'answers', 'Réponds à toutes les questions, ou indique où tu bloques.');
    score = q.reduce((n, qq, i) => n + (answers[i] === qq.ans ? 1 : 0), 0); total = q.length;
  }
  const stuck = (Array.isArray(b.stuck) ? b.stuck : []).slice(0, 20).map(x => ({ q: Math.round(+(x && x.q)), note: clean(x && x.note, 200) })).filter(x => Number.isInteger(x.q) && x.q >= 0 && x.q < Math.max(q.length, 1));
  answers.forEach((a, i) => { if (a === -1 && !stuck.some(x => x.q === i)) stuck.push({ q: i, note: '' }); });
  const explain = clean(b.explain, 600);
  if (w.needExplain && explain.length < 10) return fail(res, 400, 'explain', 'Explique en quelques mots comment tu as fait (10 lettres au moins).');
  const text = bodyText(b.text).slice(0, 3000);
  let file = null;
  try { file = saveFile(b.file); } catch (e) { const r = fileErr(res, e); if (r) return r; throw e; }
  if (!q.length && !text && !file) return fail(res, 400, 'empty', 'Écris ta réponse ou dépose ton travail.');
  let s = prev;
  if (!s) { s = { id: crypto.randomUUID(), workId: w.id, studentId: req.user.id, attempts: 0, feedback: null, v2: true, validatedAt: null, log: [] }; db.submissions.push(s); }
  if (file) { rmFile(s.file); s.file = file; }
  Object.assign(s, { answers, score, total, text, stuck, explain, at: now(), attempts: s.attempts + 1 });
  s.log = (s.log || []).concat({ at: s.at, answers, stuck: stuck.length }).slice(-10);
  save();
  res.json({ ok: true, sub: subFull(s, w, 'student') });
}));

/* Indice de l'IA sur un exercice du répétiteur : seulement si le répétiteur l'autorise, jamais la réponse, et chaque demande est visible pour lui. */
const MAX_HINTS_PER_WORK = 10;
app.post('/api/works/:id/hint', auth, need('student'), wrap(async (req, res) => {
  const w = db.works.find(x => x.id === req.params.id && x.studentIds.includes(req.user.id));
  if (!w || w.kind !== 'exercice') return fail(res, 404, 'work', 'Exercice introuvable.');
  if (modeOf(w) === 'none') return fail(res, 403, 'ai_denied', 'Ton répétiteur n’a pas autorisé l’aide de l’IA sur cet exercice.');
  const sub = subOf(w.id, req.user.id);
  if (sub && sub.validatedAt) return fail(res, 409, 'validated', 'Ce travail est déjà validé par ton répétiteur.');
  const b = req.body || {}, messages = AI.cleanMessages(b.messages);
  if (!messages.length) return fail(res, 400, 'messages', 'Écris ce que tu ne comprends pas.');
  const qi = Number.isInteger(b.q) && b.q >= 0 && b.q < w.questions.length ? b.q : null;
  const used = db.hints.filter(h => h.workId === w.id && h.studentId === req.user.id).length;
  if (used >= MAX_HINTS_PER_WORK) return fail(res, 429, 'hints_max', 'Tu as déjà demandé beaucoup d’indices sur cet exercice. Écris où tu bloques et laisse ton répétiteur t’aider.');
  if (!pactGate(req, res)) return;
  if (!aiGate(req, res, 'hn:', 40, 1)) return;
  const g = AI.validGrade(req.user.grade) ? req.user.grade : null;
  const qq = qi === null ? null : w.questions[qi];
  try {
    let text = await AI.hint({ lang: req.lang, name: req.user.name, grade: g, serie: AI.serieMode(g) === 'none' ? null : req.user.serie || null, subject: w.subject, title: w.title, consigne: w.body, question: qq ? { q: qq.q, opts: qq.opts } : null, messages });
    // Garde-fou : si la réponse reprend mot pour mot la bonne réponse, on ne l'envoie pas.
    const leaks = (qq ? [qq] : w.questions).some(x => { const c = String(x.opts[x.ans] || '').toLowerCase(); return c.length >= 6 && text.toLowerCase().includes(c) && !String(x.q).toLowerCase().includes(c); });
    if (leaks) text = 'Je préfère ne pas te donner la réponse : relis la question et dis-moi comment tu commencerais. Si tu bloques, note à quelle étape, ton répétiteur t’aidera.';
    db.hints.push({ id: crypto.randomUUID(), workId: w.id, studentId: req.user.id, q: qi, ask: clean(messages[messages.length - 1].content, 200), at: now() });
    save();
    res.json({ text, left: MAX_HINTS_PER_WORK - used - 1 });
  } catch (e) { aiFail(res, e); }
}));

app.post('/api/submissions/:id/feedback', auth, need('tutor'), (req, res) => {
  const s = db.submissions.find(x => x.id === req.params.id), w = s && db.works.find(x => x.id === s.workId && x.tutorId === req.user.id);
  if (!w) return fail(res, 404, 'sub', 'Travail introuvable.');
  const t = clean(String((req.body || {}).text || ''), 600);
  s.feedback = t ? { text: t, at: now() } : null; save();
  res.json({ ok: true });
});
/* Il y a quelque chose à reprendre : travail écrit ou déposé, réponse fausse, question bloquée. */
function needsComment(s, w) {
  if (!w.questions.length) return true;
  if ((s.stuck || []).length) return true;
  return w.questions.some((q, i) => s.answers[i] !== q.ans);
}
/* Questions que l'élève devra expliquer à l'oral à la prochaine séance (-1 : le travail entier). */
function cleanOral(v, w) {
  if (!Array.isArray(v)) return [];
  const n = w.questions.length, out = [];
  v.slice(0, 20).forEach(x => { const i = Math.round(+x); if (Number.isInteger(i) && (n ? i >= 0 && i < n : i === -1) && !out.includes(i)) out.push(i); });
  return out.sort((a, b) => a - b);
}
app.post('/api/submissions/:id/validate', auth, need('tutor'), (req, res) => {
  const s = db.submissions.find(x => x.id === req.params.id), w = s && db.works.find(x => x.id === s.workId && x.tutorId === req.user.id);
  if (!w) return fail(res, 404, 'sub', 'Travail introuvable.');
  const b = req.body || {};
  const fb = 'text' in b ? clean(String(b.text || ''), 600) : (s.feedback ? s.feedback.text : '');
  if (b.on !== false) {
    // Retour critique n° 4 : la correction reste celle du répétiteur. Dès qu'il y a quelque chose à reprendre
    // (travail écrit, réponse fausse, blocage), il valide avec son propre commentaire.
    if (needsComment(s, w) && fb.length < 10) return fail(res, 400, 'feedback', 'Écrivez votre propre commentaire avant de valider (10 lettres au moins) : ce qui est compris, ce qui est à reprendre.');
    if ('oral' in b) s.oral = cleanOral(b.oral, w);
  }
  if ('text' in b) s.feedback = fb ? { text: fb, at: now() } : null;
  s.validatedAt = b.on === false ? null : (s.validatedAt || now()); save();
  res.json({ ok: true, validated: !!s.validatedAt });
});
app.put('/api/works/:id/settings', auth, need('tutor'), (req, res) => {
  const w = db.works.find(x => x.id === req.params.id && x.tutorId === req.user.id);
  if (!w || w.kind !== 'exercice') return fail(res, 404, 'work', 'Exercice introuvable.');
  const b = req.body || {};
  if ('aiMode' in b) { if (!AIMODES.includes(b.aiMode)) return fail(res, 400, 'aiMode', 'Choix d’aide invalide.'); w.aiMode = b.aiMode; }
  if ('needExplain' in b) w.needExplain = b.needExplain === true;
  save(); res.json({ ok: true, aiMode: modeOf(w), needExplain: !!w.needExplain });
});
app.delete('/api/works/:id', auth, need('tutor'), (req, res) => {
  const w = db.works.find(x => x.id === req.params.id && x.tutorId === req.user.id);
  if (!w) return fail(res, 404, 'work', 'Contenu introuvable.');
  rmFile(w.file); db.submissions.filter(x => x.workId === w.id).forEach(x => rmFile(x.file));
  db.submissions = db.submissions.filter(x => x.workId !== w.id); db.hints = db.hints.filter(h => h.workId !== w.id); db.works = db.works.filter(x => x !== w); save();
  res.json({ ok: true });
});
app.get('/api/files/:id', auth, wrap(async (req, res) => {
  const id = req.params.id, u = req.user;
  let f = null, ok = false;
  const w = db.works.find(x => x.file && x.file.id === id);
  if (w) { f = w.file; ok = u.id === w.tutorId || w.studentIds.includes(u.id) || (u.role === 'parent' && studentsOf(u.id).some(k => w.studentIds.includes(k))); }
  else {
    const s = db.submissions.find(x => x.file && x.file.id === id), sw = s && db.works.find(x => x.id === s.workId);
    if (s) { f = s.file; ok = u.id === s.studentId || (sw && u.id === sw.tutorId) || (u.role === 'parent' && studentsOf(u.id).includes(s.studentId)); }
  }
  if (!f || !ok || !/^[0-9a-f-]{36}$/.test(id)) return fail(res, 404, 'file', 'Document introuvable.');
  res.setHeader('Content-Type', f.mime);
  res.setHeader('Content-Disposition', "attachment; filename*=UTF-8''" + encodeURIComponent(f.name));
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
  const blob = await store.getFile(id);
  if (!blob) return fail(res, 404, 'file', 'Document introuvable.');
  res.setHeader('Content-Length', blob.buf.length);
  res.end(blob.buf);
}));

/* ----- Messagerie : répétiteur, élève, parent ----- */
function contactIds(u) {
  const set = new Set(), L = db.links, role = id => (db.users[id] || {}).role;
  if (u.role === 'student') L.filter(l => l.studentId === u.id && role(l.adultId) === 'tutor').forEach(l => set.add(l.adultId));
  else if (u.role === 'tutor') { const mine = studentsOf(u.id); mine.forEach(id => set.add(id)); L.filter(l => mine.includes(l.studentId) && role(l.adultId) === 'parent').forEach(l => set.add(l.adultId)); }
  else { const kids = studentsOf(u.id); L.filter(l => kids.includes(l.studentId) && role(l.adultId) === 'tutor').forEach(l => set.add(l.adultId)); }
  db.requests.filter(r => r.status === 'accepted' && (r.parentId === u.id || r.tutorId === u.id)).forEach(r => set.add(r.parentId === u.id ? r.tutorId : r.parentId));
  set.delete(u.id);
  return [...set].filter(id => db.users[id]);
}
const thread = (a, b) => db.messages.filter(m => (m.from === a && m.to === b) || (m.from === b && m.to === a));
app.get('/api/threads', auth, (req, res) => {
  const me = req.user.id;
  const list = contactIds(req.user).map(id => {
    const t = thread(me, id), last = t[t.length - 1];
    return { user: person(id), last: last ? { text: last.text.slice(0, 80), at: last.at, mine: last.from === me } : null, unread: t.filter(m => m.to === me && !m.read).length };
  }).sort((a, b) => ((b.last || {}).at || 0) - ((a.last || {}).at || 0));
  res.json({ threads: list });
});
app.get('/api/unread', auth, (req, res) => res.json({ n: db.messages.filter(m => m.to === req.user.id && !m.read).length, requests: req.user.role === 'tutor' ? db.requests.filter(r => r.tutorId === req.user.id && r.status === 'new').length : 0 }));
app.get('/api/messages/:uid', auth, (req, res) => {
  if (!contactIds(req.user).includes(req.params.uid)) return fail(res, 403, 'contact', 'Vous ne pouvez pas écrire à cette personne.');
  const t = thread(req.user.id, req.params.uid);
  let ch = false; t.forEach(m => { if (m.to === req.user.id && !m.read) { m.read = true; ch = true; } });
  if (ch) save();
  res.json({ with: person(req.params.uid), messages: t.slice(-200).map(m => ({ id: m.id, text: m.text, at: m.at, mine: m.from === req.user.id })) });
});
app.post('/api/messages', auth, (req, res) => {
  const b = req.body || {}, text = bodyText(b.text).slice(0, 1000);
  if (!limit('msg:' + req.user.id, 80, 3600e3)) return fail(res, 429, 'rate', 'Trop de messages. Réessaie plus tard.');
  if (!contactIds(req.user).includes(b.to)) return fail(res, 403, 'contact', 'Vous ne pouvez pas écrire à cette personne.');
  if (!text) return fail(res, 400, 'empty', 'Écris ton message.');
  db.messages.push({ id: crypto.randomUUID(), from: req.user.id, to: b.to, text, at: now(), read: false });
  if (db.messages.length > 20000) db.messages = db.messages.slice(-15000);
  save(); res.json({ ok: true });
});

/* ===== Répétiteurs : profil public, validation par l'équipe, annuaire, avis, demandes de contact ===== */
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const uniq = a => [...new Set(a)];
const MODES = ['home', 'online'];
const firstName = n => String(n || '').split(' ')[0];

/* Envoi d'un avis par e-mail. N'échoue jamais : l'action de l'utilisateur ne dépend pas de l'e-mail. */
async function notify(to, lang, kind, o) {
  try {
    const m = I18N.noticeMail(lang === 'en' ? 'en' : 'fr', kind, o || {});
    if (!MAIL.t) { console.log('[e-mail simulé] à ' + to + ' : ' + m.subject); return; }
    const html = '<div style="font-family:Arial,sans-serif;color:#0f1e45;max-width:480px;margin:auto;padding:24px"><h2 style="color:#02215a;margin:0 0 16px">eRepeat <span style="color:#609dee">AI</span></h2>' + m.lines.map(l => '<p>' + esc(l) + '</p>').join('') + '</div>';
    await MAIL.t.sendMail({ from: MAIL.from, replyTo: CONTACT_EMAIL, to, subject: m.subject, text: m.lines.join('\n'), html });
  } catch (e) { console.error('Avis par e-mail non envoyé :', e.message); }
}

function cleanProfile(b) {
  const int = (v, lo, hi) => { const n = Math.round(+v); return v !== '' && v !== null && v !== undefined && isFinite(n) && n >= lo && n <= hi ? n : null; };
  return {
    bio: clean(b.bio, 600),
    subjects: uniq((Array.isArray(b.subjects) ? b.subjects : []).filter(s => AI.SUBJECTS.includes(s))).slice(0, 8),
    levels: uniq((Array.isArray(b.levels) ? b.levels : []).filter(g => AI.validGrade(g))).slice(0, 12),
    city: clean(b.city, 60),
    modes: uniq((Array.isArray(b.modes) ? b.modes : []).filter(m => MODES.includes(m))),
    price: int(b.price, 0, 200000),     // francs CFA par heure
    years: int(b.years, 0, 60),
    diploma: clean(b.diploma, 120),
    charter: b.charter === true
  };
}
/* Critères de l'équipe : ce qu'il faut renseigner avant de demander à figurer dans l'annuaire. */
function missingProfile(p) {
  const m = [];
  if (!p || (p.bio || '').length < 30) m.push('bio');
  if (!p || !p.subjects.length) m.push('subjects');
  if (!p || !p.levels.length) m.push('levels');
  if (!p || !p.city) m.push('city');
  if (!p || !p.modes.length) m.push('modes');
  if (!p || !p.diploma) m.push('diploma');
  if (!p || p.years === null || p.years === undefined) m.push('years');
  if (!p || !p.charter) m.push('charter');
  return m;
}
const ratingOf = tid => { const r = db.reviews.filter(x => x.tutorId === tid); return { n: r.length, avg: r.length ? Math.round(r.reduce((s, x) => s + x.stars, 0) / r.length * 10) / 10 : null }; };
const profileOf = tid => db.tutorProfiles[tid] || null;
const isListed = tid => { const p = profileOf(tid); return !!p && p.listing === 'approved' && !!db.users[tid] && db.users[tid].role === 'tutor'; };
function pubTutor(tid) {
  const u = db.users[tid], p = profileOf(tid);
  return { id: tid, name: u.name, bio: p.bio, subjects: p.subjects, levels: p.levels, city: p.city, modes: p.modes, price: p.price, years: p.years, diploma: p.diploma, rating: ratingOf(tid) };
}
const parentOfTutor = (pid, tid) => { const kids = studentsOf(pid); return db.links.some(l => l.adultId === tid && kids.includes(l.studentId)); };
const needParent = (req, res, next) => req.user.role === 'parent' || isAdmin(req.user) ? next() : fail(res, 403, 'role', 'Action non autorisée pour ce type de compte.');

app.get('/api/tutor/profile', auth, need('tutor'), (req, res) => {
  const p = profileOf(req.user.id);
  res.json({ profile: p, missing: missingProfile(p), rating: ratingOf(req.user.id), students: studentsOf(req.user.id).length, pendingRequests: db.requests.filter(r => r.tutorId === req.user.id && r.status === 'new').length });
});
app.put('/api/tutor/profile', auth, need('tutor'), (req, res) => {
  const old = profileOf(req.user.id) || { listing: 'none' };
  const p = Object.assign({}, old, cleanProfile(req.body || {}), { updatedAt: now() });
  if (p.listing === 'approved' && missingProfile(p).length) return fail(res, 400, 'incomplete', 'Profil incomplet : complète les champs demandés.');
  db.tutorProfiles[req.user.id] = p; save();
  res.json({ profile: p, missing: missingProfile(p) });
});
app.post('/api/tutor/apply', auth, need('tutor'), wrap(async (req, res) => {
  const p = profileOf(req.user.id);
  if (missingProfile(p).length) return fail(res, 400, 'incomplete', 'Profil incomplet : complète les champs demandés.');
  if (p.listing === 'pending') return fail(res, 409, 'pending', 'Ta demande est déjà en cours d’examen.');
  if (p.listing === 'approved') return fail(res, 409, 'approved', 'Ton profil est déjà publié dans l’annuaire.');
  if (!limit('ap:' + req.user.id, 5, 24 * 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  p.listing = 'pending'; p.appliedAt = now(); p.reason = ''; delete p.decidedAt; save();
  ADMIN_EMAILS.forEach(a => notify(a, 'fr', 'apply', { name: req.user.name }));
  res.json({ ok: true, profile: p });
}));
app.delete('/api/tutor/apply', auth, need('tutor'), (req, res) => {
  const p = profileOf(req.user.id);
  if (p && p.listing !== 'none') { p.listing = 'none'; delete p.appliedAt; save(); }
  res.json({ ok: true, profile: p });
});

/* ----- Annuaire ----- */
app.get('/api/tutors', auth, needParent, (req, res) => {
  const q = req.query || {};
  const subject = AI.SUBJECTS.includes(q.subject) ? q.subject : '', grade = AI.validGrade(q.grade) ? q.grade : '';
  const city = fold(clean(q.city, 60)), mode = MODES.includes(q.mode) ? q.mode : '', text = fold(clean(q.q, 60));
  let list = Object.keys(db.tutorProfiles).filter(isListed).map(pubTutor).filter(t =>
    (!subject || t.subjects.includes(subject)) && (!grade || t.levels.includes(grade)) && (!mode || t.modes.includes(mode)) &&
    (!city || fold(t.city).includes(city)) && (!text || fold([t.name, t.bio, t.subjects.join(' '), t.diploma].join(' ')).includes(text)));
  const sort = q.sort === 'price' ? 'price' : q.sort === 'experience' ? 'experience' : 'rating';
  list.sort((a, b) => sort === 'price' ? (a.price === null) - (b.price === null) || a.price - b.price
    : sort === 'experience' ? (b.years || 0) - (a.years || 0)
    : (b.rating.avg || 0) - (a.rating.avg || 0) || b.rating.n - a.rating.n || a.name.localeCompare(b.name));
  const total = list.length, off = Math.max(0, parseInt(q.offset, 10) || 0);
  res.json({ total, tutors: list.slice(off, off + 30) });
});
app.get('/api/tutors/:id', auth, needParent, (req, res) => {
  const tid = req.params.id, u = db.users[tid];
  if (!u || u.role !== 'tutor' || !profileOf(tid) || !(isListed(tid) || isAdmin(req.user) || parentOfTutor(req.user.id, tid))) return fail(res, 404, 'tutor', 'Répétiteur introuvable.');
  const revs = db.reviews.filter(r => r.tutorId === tid).sort((a, b) => b.at - a.at);
  const mine = revs.find(r => r.parentId === req.user.id) || null;
  const rq = db.requests.filter(r => r.tutorId === tid && r.parentId === req.user.id).sort((a, b) => b.at - a.at)[0] || null;
  res.json({
    tutor: Object.assign(pubTutor(tid), { listed: isListed(tid) }),
    reviews: revs.slice(0, 30).map(r => ({ id: r.id, stars: r.stars, text: r.text, at: r.at, edited: !!r.edited, parent: firstName((db.users[r.parentId] || {}).name), mine: r.parentId === req.user.id })),
    canReview: req.user.role === 'parent' && parentOfTutor(req.user.id, tid),
    myReview: mine && { stars: mine.stars, text: mine.text },
    myRequest: rq && { id: rq.id, status: rq.status, at: rq.at, reply: rq.reply }
  });
});

/* ----- Avis : seulement les parents dont l'enfant travaille avec ce répétiteur ----- */
app.post('/api/tutors/:id/review', auth, need('parent'), (req, res) => {
  const tid = req.params.id, b = req.body || {};
  if (!db.users[tid] || db.users[tid].role !== 'tutor') return fail(res, 404, 'tutor', 'Répétiteur introuvable.');
  if (!parentOfTutor(req.user.id, tid)) return fail(res, 403, 'review', 'Tu ne peux noter que le répétiteur d’un de tes enfants.');
  const stars = +b.stars;
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail(res, 400, 'stars', 'Choisis une note de 1 à 5 étoiles.');
  if (!limit('rv:' + req.user.id, 20, 3600e3)) return fail(res, 429, 'rate', 'Trop de tentatives. Réessaie plus tard.');
  const text = clean(b.text, 500);
  let r = db.reviews.find(x => x.tutorId === tid && x.parentId === req.user.id);
  if (r) { r.stars = stars; r.text = text; r.edited = true; r.at = now(); }
  else { r = { id: crypto.randomUUID(), tutorId: tid, parentId: req.user.id, stars, text, at: now() }; db.reviews.push(r); }
  save();
  res.json({ ok: true, rating: ratingOf(tid) });
});
app.delete('/api/tutors/:id/review', auth, need('parent'), (req, res) => {
  const n = db.reviews.length;
  db.reviews = db.reviews.filter(x => !(x.tutorId === req.params.id && x.parentId === req.user.id));
  if (db.reviews.length === n) return fail(res, 404, 'review', 'Avis introuvable.');
  save(); res.json({ ok: true, rating: ratingOf(req.params.id) });
});

/* ----- Demandes de contact (le numéro et l'e-mail ne sont jamais montrés : on passe par la messagerie) ----- */
app.post('/api/tutors/:id/request', auth, need('parent'), (req, res) => {
  const tid = req.params.id, b = req.body || {};
  if (!isListed(tid)) return fail(res, 404, 'tutor', 'Ce répétiteur n’est pas disponible dans l’annuaire.');
  const message = clean(b.message, 600);
  if (message.length < 10) return fail(res, 400, 'message', 'Décris ton besoin en quelques mots (10 lettres au moins).');
  if (db.requests.some(r => r.tutorId === tid && r.parentId === req.user.id && r.status === 'new')) return fail(res, 409, 'exists', 'Tu as déjà une demande en attente auprès de ce répétiteur.');
  if (!limit('rq:' + req.user.id, 6, 24 * 3600e3)) return fail(res, 429, 'rate', 'Trop de demandes aujourd’hui. Réessaie demain.');
  const r = {
    id: crypto.randomUUID(), tutorId: tid, parentId: req.user.id, message, status: 'new', reply: '', at: now(), answeredAt: null,
    subject: AI.SUBJECTS.includes(b.subject) ? b.subject : '', grade: AI.validGrade(b.grade) ? b.grade : '', mode: MODES.includes(b.mode) ? b.mode : '', child: clean(b.child, 40)
  };
  db.requests.push(r); save();
  const t = db.users[tid]; notify(t.email, t.lang, 'request', { name: t.name });
  res.json({ ok: true, id: r.id });
});
function pubRequest(r, viewer) {
  const o = { id: r.id, status: r.status, message: r.message, reply: r.reply, at: r.at, answeredAt: r.answeredAt, subject: r.subject, grade: r.grade, mode: r.mode, child: r.child };
  if (viewer.role === 'tutor') o.parent = person(r.parentId); else o.tutor = person(r.tutorId);
  return o;
}
app.get('/api/requests', auth, need(['parent', 'tutor']), (req, res) => {
  const mine = req.user.role === 'tutor' ? db.requests.filter(r => r.tutorId === req.user.id) : db.requests.filter(r => r.parentId === req.user.id);
  res.json({ requests: mine.sort((a, b) => b.at - a.at).slice(0, 100).map(r => pubRequest(r, req.user)) });
});
app.post('/api/requests/:id/answer', auth, need('tutor'), (req, res) => {
  const r = db.requests.find(x => x.id === req.params.id && x.tutorId === req.user.id), b = req.body || {};
  if (!r) return fail(res, 404, 'request', 'Demande introuvable.');
  if (r.status !== 'new') return fail(res, 409, 'answered', 'Cette demande a déjà reçu une réponse.');
  if (!['accept', 'decline'].includes(b.decision)) return fail(res, 400, 'decision', 'Choisis : accepter ou refuser.');
  r.status = b.decision === 'accept' ? 'accepted' : 'declined'; r.reply = clean(b.reply, 400); r.answeredAt = now(); save();
  const p = db.users[r.parentId]; if (p) notify(p.email, p.lang, 'answer', { name: p.name, tutor: req.user.name, accepted: r.status === 'accepted' });
  res.json({ ok: true, status: r.status });
});
app.delete('/api/requests/:id', auth, need('parent'), (req, res) => {
  const n = db.requests.length;
  db.requests = db.requests.filter(x => !(x.id === req.params.id && x.parentId === req.user.id));
  if (db.requests.length === n) return fail(res, 404, 'request', 'Demande introuvable.');
  save(); res.json({ ok: true });
});

/* ----- Espace Équipe : examen des candidatures (comptes listés dans ADMIN_EMAILS) ----- */
app.get('/api/admin/applications', auth, needAdmin, (req, res) => {
  const want = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
  const counts = { pending: 0, approved: 0, rejected: 0 };
  const all = Object.entries(db.tutorProfiles).filter(([id, p]) => db.users[id] && counts[p.listing] !== undefined && ++counts[p.listing]);
  const list = all.filter(([, p]) => p.listing === want).sort((a, b) => (a[1].appliedAt || 0) - (b[1].appliedAt || 0)).map(([id, p]) => {
    const u = db.users[id];
    return { id, name: u.name, email: u.email, matricule: u.matricule, since: u.createdAt, students: studentsOf(id).length, profile: p, rating: ratingOf(id) };
  });
  res.json({ counts, applications: list });
});
app.post('/api/admin/applications/:id/decide', auth, needAdmin, (req, res) => {
  const tid = req.params.id, p = profileOf(tid), u = db.users[tid], b = req.body || {};
  if (!p || !u || u.role !== 'tutor' || p.listing === 'none') return fail(res, 404, 'application', 'Candidature introuvable.');
  if (!['approve', 'reject'].includes(b.decision)) return fail(res, 400, 'decision', 'Choisis : accepter ou refuser.');
  const reason = clean(b.reason, 300);
  if (b.decision === 'reject' && reason.length < 5) return fail(res, 400, 'reason', 'Explique ta décision au répétiteur (5 lettres au moins).');
  p.listing = b.decision === 'approve' ? 'approved' : 'rejected'; p.reason = b.decision === 'reject' ? reason : ''; p.decidedAt = now(); p.decidedBy = req.user.id; save();
  notify(u.email, u.lang, p.listing, { name: u.name, reason });
  res.json({ ok: true, listing: p.listing });
});

/* ----- Contact avec l'équipe (parents, répétiteurs, autres) : formulaire public ----- */
const CONTACT_KINDS = ['parent', 'tutor', 'other'];
app.post('/api/contact', wrap(async (req, res) => {
  if (!limit('ct:' + ip(req), +process.env.CONTACT_PER_HOUR || 5, 3600e3)) return fail(res, 429, 'rate', 'Trop de messages. Réessaie plus tard.');
  const b = req.body || {}, kind = CONTACT_KINDS.includes(b.kind) ? b.kind : 'other';
  const name = clean(b.name, 60), email = lower(b.email), message = clean(b.message, 1000);
  const phone = clean(b.phone, 30);
  if (name.length < 2) return fail(res, 400, 'name', 'Écris ton nom (2 lettres au moins).');
  if (!validEmail(email)) return fail(res, 400, 'email', 'Adresse e-mail invalide.');
  if (message.length < 10) return fail(res, 400, 'message', 'Écris ton message (10 lettres au moins).');
  const dup = db.contacts.find(c => c.email === email && c.message === message && now() - c.at < 864e5);
  if (!dup) {
    db.contacts.push({ id: crypto.randomUUID(), kind, name, email, phone, message, status: 'new', at: now(), lang: I18N.norm(req.lang) });
    if (db.contacts.length > 2000) db.contacts.splice(0, db.contacts.length - 2000);
    save();
  }
  res.json({ ok: true });
}));
app.get('/api/admin/contacts', auth, needAdmin, (req, res) => {
  const want = ['new', 'done'].includes(req.query.status) ? req.query.status : 'new';
  const counts = { new: db.contacts.filter(c => c.status === 'new').length, done: db.contacts.filter(c => c.status === 'done').length };
  res.json({ counts, contacts: db.contacts.filter(c => c.status === want).sort((a, b) => b.at - a.at).slice(0, 200) });
});
app.post('/api/admin/contacts/:id/status', auth, needAdmin, (req, res) => {
  const c = db.contacts.find(x => x.id === req.params.id);
  if (!c) return fail(res, 404, 'contact', 'Message introuvable.');
  c.status = (req.body || {}).status === 'new' ? 'new' : 'done'; save(); res.json({ ok: true, status: c.status });
});

/* ----- Enquête (parents, élèves, répétiteurs) : réponses anonymes ; les contacts vont dans une liste d'attente séparée ----- */
const SURVEY_KINDS = ['parent', 'student', 'tutor'];
function cleanAnswers(a) {
  const out = {};
  if (!a || typeof a !== 'object' || Array.isArray(a)) return out;
  for (const k of Object.keys(a).slice(0, 60)) {
    if (!/^q\d{1,2}$/.test(k)) continue;
    const v = a[k];
    if (typeof v === 'string') { const c = clean(v, 1000); if (c) out[k] = c; }
    else if (Array.isArray(v)) { const c = v.slice(0, 30).map(x => clean(x, 160)).filter(Boolean); if (c.length) out[k] = c; }
    else if (v && typeof v === 'object') { const o = {}; Object.keys(v).slice(0, 12).forEach(r => { const c = clean(v[r], 60); if (c) o[clean(r, 100)] = c; }); if (Object.keys(o).length) out[k] = o; }
  }
  return out;
}
app.post('/api/survey/:kind', wrap(async (req, res) => {
  if (!limit('sv:' + ip(req), +process.env.SURVEY_PER_HOUR || 60, 3600e3)) return fail(res, 429, 'rate', 'Trop de messages. Réessaie plus tard.');
  const kind = req.params.kind, b = req.body || {};
  if (!SURVEY_KINDS.includes(kind)) return fail(res, 404, 'kind', 'Enquête introuvable.');
  if (b.consent !== true) return fail(res, 400, 'consent', 'Accepte d’abord de participer à l’enquête.');
  const answers = cleanAnswers(b.answers);
  if (!Object.keys(answers).length) return fail(res, 400, 'answers', 'Réponds à au moins une question.');
  db.surveys.push({ id: crypto.randomUUID(), kind, answers, screened: b.screened === true, at: now() });
  if (db.surveys.length > 5000) db.surveys.splice(0, db.surveys.length - 5000);
  save(); res.json({ ok: true });
}));
app.post('/api/waitlist', wrap(async (req, res) => {
  if (!limit('wl:' + ip(req), +process.env.SURVEY_PER_HOUR || 60, 3600e3)) return fail(res, 429, 'rate', 'Trop de messages. Réessaie plus tard.');
  const b = req.body || {}, kind = SURVEY_KINDS.includes(b.kind) ? b.kind : 'parent', contact = clean(b.contact, 80);
  if (b.consent !== true) return fail(res, 400, 'consent', 'Accepte d’abord d’être contacté pour le lancement.');
  if (!(validEmail(lower(contact)) || /^\+?[\d][\d\s.()-]{6,24}$/.test(contact))) return fail(res, 400, 'contact', 'Écris une adresse e-mail ou un numéro WhatsApp valide.');
  if (!db.waitlist.some(w => w.contact.toLowerCase() === contact.toLowerCase())) {
    db.waitlist.push({ id: crypto.randomUUID(), kind, contact, at: now() });
    if (db.waitlist.length > 5000) db.waitlist.splice(0, db.waitlist.length - 5000);
    save();
  }
  res.json({ ok: true });
}));
app.get('/api/admin/survey', auth, needAdmin, (req, res) => {
  const kind = SURVEY_KINDS.includes(req.query.kind) ? req.query.kind : 'parent';
  const counts = {}; SURVEY_KINDS.forEach(k => { counts[k] = db.surveys.filter(r => r.kind === k).length; });
  res.json({ counts, responses: db.surveys.filter(r => r.kind === kind).sort((a, b) => b.at - a.at).slice(0, 2000).map(r => ({ id: r.id, at: r.at, screened: !!r.screened, answers: r.answers })) });
});
app.get('/api/admin/waitlist', auth, needAdmin, (req, res) => res.json({ waitlist: db.waitlist.slice().sort((a, b) => b.at - a.at) }));
app.delete('/api/admin/waitlist/:id', auth, needAdmin, (req, res) => {
  const n = db.waitlist.length; db.waitlist = db.waitlist.filter(w => w.id !== req.params.id);
  if (db.waitlist.length === n) return fail(res, 404, 'waitlist', 'Contact introuvable.');
  save(); res.json({ ok: true });
});

app.use('/api', (req, res) => fail(res, 404, 'notfound', 'Introuvable.'));

/* ----- Application statique ----- */
if (fs.existsSync(path.join(PUBLIC_DIR, 'index.html'))) {
  app.use(express.static(PUBLIC_DIR, {
    setHeaders: (res, p) => { if (/(index\.html|sw\.js|manifest\.webmanifest)$/.test(p)) res.setHeader('Cache-Control', 'no-cache'); }
  }));
  app.use((req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
} else {
  app.use((req, res) => fail(res, 404, 'notfound', 'Introuvable.'));
}

async function init() {
  db = Object.assign(emptyDb(), await store.load());
  Object.values(db.users).forEach(u => { if (u.role) ensureMat(u); });
  // Travaux rendus avant l'arrivée de la validation par le répétiteur : considérés comme déjà validés (rien ne disparaît chez l'élève).
  db.submissions.forEach(s => { if (!s.v2) { s.v2 = true; if (!s.validatedAt) s.validatedAt = s.at; } });
  dirty = true; await flush();
  return db;
}
function start(port) {
  const p = port === undefined ? PORT : port;
  return init().then(() => app.listen(p, () => console.log('eRepeat AI : http://localhost:' + p + ' (messagerie : ' + MAIL.mode + ', base : ' + store.kind + ')')));
}
if (require.main === module) start().catch(e => { console.error('Démarrage impossible :', e.message); process.exit(1); });
module.exports = { app, start, flush, init };
