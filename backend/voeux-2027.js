'use strict';
/*
 * Envoi de la carte de vœux 2027 à tous les comptes validés d'eRepeat AI.
 *
 *   node voeux-2027.js --liste                 affiche le nombre de destinataires, n'envoie rien
 *   node voeux-2027.js --test adresse@mail.com envoie un seul exemplaire à cette adresse
 *   node voeux-2027.js --envoyer               envoie à tous les comptes validés
 *
 * Lit la même configuration que le serveur (.env) et la même base, en lecture seule.
 * Les adresses déjà servies sont notées dans voeux-2027-envoyes.json : relancer la commande
 * reprend là où elle s'est arrêtée, sans envoyer deux fois.
 */
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(l => {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l);
    if (m && !l.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* pas de .env */ }

const { createStore } = require('./store');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CONTACT = (process.env.CONTACT_EMAIL || 'contact@e-repeat-ai.com').trim();
const FROM = process.env.MAIL_FROM || ('eRepeat AI <' + CONTACT + '>');
const SITE = process.env.PUBLIC_URL || 'https://e-repeat-ai.com';
const IMAGE = path.join(__dirname, 'voeux-2027-erepeat.png');
const JOURNAL = path.join(__dirname, 'voeux-2027-envoyes.json');
const PAUSE_MS = 1500;

const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const prenom = n => String(n || '').trim().split(/\s+/)[0] || '';

function message(u) {
  const en = u.lang === 'en';
  const tu = u.role === 'student' && !en;
  const nom = prenom(u.name);
  const subject = en ? 'Happy New Year 2027 from eRepeat AI' : 'Bonne année 2027 de la part d’eRepeat AI';
  const hello = en ? 'Hello' : 'Bonjour';
  const corps = en
    ? ['The whole eRepeat AI team wishes you a happy new year, full of success, progress and good grades.', 'Thank you for learning, supporting and revising with us. In 2027, we keep going together.']
    : tu
      ? ['Toute l’équipe d’eRepeat AI te souhaite une bonne et heureuse année 2027 : de la réussite, des progrès et de belles notes.', 'Merci de réviser avec nous. En 2027, on continue ensemble : ton coach t’attend pour la reprise.']
      : ['Toute l’équipe d’eRepeat AI vous souhaite une bonne et heureuse année 2027 : santé, réussite et de beaux progrès pour vos enfants et vos élèves.', 'Merci de votre confiance. En 2027, on continue ensemble.'];
  const bouton = en ? 'Open eRepeat AI' : 'Ouvrir eRepeat AI';
  const signature = en ? 'The eRepeat AI team' : 'L’équipe eRepeat AI';
  const text = [hello + (nom ? ' ' + nom : '') + ',', '', ...corps, '', SITE, '', signature].join('\n');
  const html =
    '<meta charset="utf-8"><div style="background:#eef3fc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f1e45">' +
    '<div style="max-width:560px;margin:auto;background:#ffffff;border-radius:16px;overflow:hidden">' +
    '<img src="cid:voeux2027" alt="Bonne année 2027, eRepeat AI" width="560" style="display:block;width:100%;height:auto;border:0">' +
    '<div style="padding:26px 28px 30px">' +
    '<p style="margin:0 0 14px;font-size:16px">' + hello + (nom ? ' ' + esc(nom) : '') + ',</p>' +
    corps.map(p => '<p style="margin:0 0 14px;font-size:16px;line-height:1.55">' + p + '</p>').join('') +
    '<p style="margin:22px 0 22px"><a href="' + SITE + '" style="background:#0c51dd;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;display:inline-block">' + bouton + '</a></p>' +
    '<p style="margin:0;font-size:15px">' + signature + '</p>' +
    '<p style="margin:4px 0 0;font-size:13px;color:#5b6a90">' + CONTACT + '</p>' +
    '</div></div></div>';
  return { subject, text, html };
}

function transport() {
  if (process.env.SMTP_HOST) {
    const o = { host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, secure: process.env.SMTP_SECURE === 'true' };
    if (process.env.SMTP_USER) o.auth = { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' };
    return nodemailer.createTransport(o);
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') } });
  }
  console.error('Aucune messagerie SMTP dans le .env (SMTP_HOST ou GMAIL_USER). Rien n’a été envoyé.');
  process.exit(1);
}

async function envoyer(t, u) {
  const m = message(u);
  await t.sendMail({ from: FROM, replyTo: CONTACT, to: u.email, subject: m.subject, text: m.text, html: m.html,
    attachments: [{ filename: 'voeux-2027-erepeat.png', path: IMAGE, cid: 'voeux2027' }] });
}

(async () => {
  const mode = process.argv[2];
  if (!['--liste', '--test', '--envoyer'].includes(mode)) {
    console.log('Usage : node voeux-2027.js --liste | --test adresse@mail.com | --envoyer');
    process.exit(1);
  }
  if (!fs.existsSync(IMAGE)) { console.error('Image introuvable : ' + IMAGE); process.exit(1); }

  if (mode === '--test') {
    const to = process.argv[3];
    if (!to || !to.includes('@')) { console.error('Indique l’adresse de test : node voeux-2027.js --test adresse@mail.com'); process.exit(1); }
    await envoyer(transport(), { email: to, name: 'Hortice', role: 'parent', lang: 'fr' });
    console.log('Exemplaire de test envoyé à ' + to);
    return;
  }

  const store = createStore(process.env, DATA_DIR);
  const db = await store.load();
  const vus = new Set();
  const liste = Object.values(db.users).filter(u => {
    const e = String(u.email || '').trim().toLowerCase();
    if (!u.verified || !e.includes('@') || vus.has(e)) return false;
    vus.add(e); return true;
  });
  const parRole = liste.reduce((a, u) => (a[u.role || 'sans rôle'] = (a[u.role || 'sans rôle'] || 0) + 1, a), {});
  const deja = fs.existsSync(JOURNAL) ? new Set(JSON.parse(fs.readFileSync(JOURNAL, 'utf8'))) : new Set();
  const reste = liste.filter(u => !deja.has(u.email.trim().toLowerCase()));

  console.log('Comptes validés : ' + liste.length + ' (' + Object.entries(parRole).map(([r, n]) => r + ' ' + n).join(', ') + ')');
  console.log('Déjà servis : ' + deja.size + ' ; à envoyer : ' + reste.length);
  if (mode === '--liste') { if (store.close) await store.close(); return; }

  const t = transport();
  let ok = 0, ko = 0;
  for (const u of reste) {
    const e = u.email.trim().toLowerCase();
    try {
      await envoyer(t, u);
      deja.add(e); fs.writeFileSync(JOURNAL, JSON.stringify([...deja], null, 1));
      ok++; console.log('ok  ' + e);
    } catch (err) { ko++; console.log('ÉCHEC  ' + e + ' : ' + err.message); }
    await new Promise(r => setTimeout(r, PAUSE_MS));
  }
  console.log('Terminé : ' + ok + ' envoyés, ' + ko + ' échecs. Relance --envoyer pour réessayer les échecs.');
  if (store.close) await store.close();
  process.exit(0);
})().catch(e => { console.error('Erreur : ' + e.message); process.exit(1); });
