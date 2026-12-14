'use strict';
/* Langues du serveur : français (par défaut) et anglais. La langue vient de l'en-tête X-Lang envoyé par l'application. */

const norm = v => (String(v || '').toLowerCase().startsWith('en') ? 'en' : 'fr');

/* Messages d'erreur : le français est la clé, l'anglais la valeur. */
const EN = {
  'Coche la charte pour l’accepter.': 'Tick the charter to accept it.',
  'Avant d’utiliser l’IA, lis et accepte la charte du bon usage de l’IA (onglet Coach).': 'Before using the AI, read and accept the charter for using AI well (Coach tab).',
  'Écrivez votre propre commentaire avant de valider (10 lettres au moins) : ce qui est compris, ce qui est à reprendre.': 'Write your own comment before validating (at least 10 letters): what is understood, what needs work.',
  'Enquête introuvable.': 'Survey not found.',
  'Accepte d’abord de participer à l’enquête.': 'First agree to take part in the survey.',
  'Réponds à au moins une question.': 'Answer at least one question.',
  'Accepte d’abord d’être contacté pour le lancement.': 'First agree to be contacted about the launch.',
  'Écris une adresse e-mail ou un numéro WhatsApp valide.': 'Write a valid e-mail address or WhatsApp number.',
  'Contact introuvable.': 'Contact not found.',
  'Décris ton projet en quelques mots (3 lettres au moins).': 'Describe your goal in a few words (at least 3 letters).',
  'Trop de messages. Réessaie plus tard.': 'Too many messages. Try again later.',
  'Écris ton nom (2 lettres au moins).': 'Write your name (at least 2 letters).',
  'Écris ton message (10 lettres au moins).': 'Write your message (at least 10 letters).',
  'Message introuvable.': 'Message not found.',
  'Réservé à l’équipe eRepeat AI.': 'Reserved for the eRepeat AI team.',
  'Profil incomplet : complète les champs demandés.': 'Incomplete profile: fill in the required fields.',
  'Ta demande est déjà en cours d’examen.': 'Your application is already being reviewed.',
  'Ton profil est déjà publié dans l’annuaire.': 'Your profile is already published in the directory.',
  'Répétiteur introuvable.': 'Tutor not found.',
  'Tu ne peux noter que le répétiteur d’un de tes enfants.': 'You can only rate a tutor who works with one of your children.',
  'Choisis une note de 1 à 5 étoiles.': 'Choose a rating from 1 to 5 stars.',
  'Avis introuvable.': 'Review not found.',
  'Décris ton besoin en quelques mots (10 lettres au moins).': 'Describe what you need in a few words (at least 10 letters).',
  'Tu as déjà une demande en attente auprès de ce répétiteur.': 'You already have a pending request with this tutor.',
  'Ce répétiteur n’est pas disponible dans l’annuaire.': 'This tutor is not available in the directory.',
  'Demande introuvable.': 'Request not found.',
  'Cette demande a déjà reçu une réponse.': 'This request has already been answered.',
  'Candidature introuvable.': 'Application not found.',
  'Explique ta décision au répétiteur (5 lettres au moins).': 'Explain your decision to the tutor (at least 5 letters).',
  'Choisis : accepter ou refuser.': 'Choose: accept or decline.',
  'Trop de demandes aujourd’hui. Réessaie demain.': 'Too many requests today. Try again tomorrow.',
  'Accepte les conditions pour créer ton compte.': 'Accept the terms to create your account.',
  'Action non autorisée pour ce type de compte.': 'This action is not allowed for this type of account.',
  'Adresse e-mail invalide.': 'Invalid e-mail address.',
  'Ajoute un texte, un document ou des questions.': 'Add some text, a document or questions.',
  'Aucun élève lié. Ajoute d’abord un élève avec son matricule.': 'No student linked yet. First add a student with their registration number.',
  'Ce code a expiré. Demande un nouveau code.': 'This code has expired. Request a new one.',
  'Cet élève est déjà dans ta liste.': 'This student is already in your list.',
  'Cet élève n’est pas dans ta liste.': 'This student is not in your list.',
  'Cette adresse e-mail a déjà un compte. Connecte-toi.': 'This e-mail address already has an account. Log in.',
  'Chapitre invalide.': 'Invalid topic.',
  'Chaque question doit avoir un énoncé, 2 à 4 réponses et une bonne réponse.': 'Each question needs a statement, 2 to 4 answers and one correct answer.',
  'Choisis : cours ou exercice.': 'Choose: lesson or exercise.',
  'Choisis d’abord ta classe.': 'First choose your class.',
  'Choisis ta classe.': 'Choose your class.',
  'Choisis ta série.': 'Choose your stream.',
  'Choisis ton type de compte.': 'Choose your account type.',
  'Code incorrect ou expiré. Demande un nouveau code.': 'Incorrect or expired code. Request a new one.',
  'Connexion requise.': 'Please log in.',
  'Contenu introuvable.': 'Content not found.',
  'Devoir introuvable.': 'Assignment not found.',
  'Document introuvable.': 'Document not found.',
  'Donne un titre (2 lettres au moins).': 'Give a title (at least 2 letters).',
  'E-mail ou mot de passe incorrect.': 'Incorrect e-mail or password.',
  'Erreur du serveur. Réessaie dans un instant.': 'Server error. Try again in a moment.',
  'Exercice introuvable.': 'Exercise not found.',
  'Indique le sujet à travailler.': 'Say which topic to work on.',
  'Introuvable.': 'Not found.',
  'Le mot de passe doit contenir au moins 8 caractères.': 'The password must have at least 8 characters.',
  'Liaison introuvable.': 'Link not found.',
  'L’e-mail n’a pas pu être envoyé. Réessaie dans un instant.': 'The e-mail could not be sent. Try again in a moment.',
  'L’e-mail n’a pas pu être envoyé. Vérifie l’adresse et réessaie.': 'The e-mail could not be sent. Check the address and try again.',
  'Matière invalide.': 'Invalid subject.',
  'Matricule introuvable. Vérifie-le avec l’élève (format EL-XXXX-XXXX).': 'Registration number not found. Check it with the student (format EL-XXXX-XXXX).',
  'Mot de passe incorrect.': 'Incorrect password.',
  'Réponds à toutes les questions.': 'Answer all the questions.',
  'Session expirée. Reconnecte-toi.': 'Session expired. Log in again.',
  'Seul un de tes parents, ou le répétiteur lui-même, peut retirer un répétiteur.': 'Only one of your parents, or the tutor themself, can remove a tutor.',
  'Seule la personne concernée peut se retirer.': 'Only the person concerned can remove themself.',
  'Ton compte n’est pas encore validé. Entre le code reçu par e-mail.': 'Your account is not validated yet. Enter the code received by e-mail.',
  'Travail introuvable.': 'Work not found.',
  'Trop de demandes. Réessaie plus tard.': 'Too many requests. Try again later.',
  'Trop de messages. Réessaie plus tard.': 'Too many messages. Try again later.',
  'Trop de tentatives. Réessaie dans quelques minutes.': 'Too many attempts. Try again in a few minutes.',
  'Trop de tentatives. Réessaie plus tard.': 'Too many attempts. Try again later.',
  'Trop d’essais. Demande un nouveau code.': 'Too many tries. Request a new code.',
  'Réponds à toutes les questions, ou indique où tu bloques.': 'Answer every question, or say where you are stuck.',
  'Ton répétiteur a déjà validé ce travail. Demande-lui de le rouvrir si tu dois le refaire.': 'Your tutor has already validated this work. Ask them to reopen it if you need to redo it.',
  'Explique en quelques mots comment tu as fait (10 lettres au moins).': 'Explain in a few words how you did it (at least 10 letters).',
  'Ton répétiteur n’a pas autorisé l’aide de l’IA sur cet exercice.': 'Your tutor has not allowed AI help on this exercise.',
  'Ce travail est déjà validé par ton répétiteur.': 'This work is already validated by your tutor.',
  'Écris ce que tu ne comprends pas.': 'Write what you do not understand.',
  'Tu as déjà demandé beaucoup d’indices sur cet exercice. Écris où tu bloques et laisse ton répétiteur t’aider.': 'You have already asked for many hints on this exercise. Write where you are stuck and let your tutor help you.',
  'Choix d’aide invalide.': 'Invalid help choice.',
  'Tu as beaucoup travaillé avec l’IA. Reprends dans un moment.': 'You have used the AI a lot. Come back in a while.',
  'Vous ne pouvez pas écrire à cette personne.': 'You cannot write to this person.',
  'Écris ta question.': 'Write your question.',
  'Écris ta réponse ou dépose ton travail.': 'Write your answer or upload your work.',
  'Écris ton message.': 'Write your message.',
  'Écris ton prénom (2 lettres au moins).': 'Write your first name (at least 2 letters).',
  'Élève introuvable dans ta liste.': 'Student not found in your list.',
  'L’IA n’est pas encore activée sur le serveur.': 'The AI is not enabled on the server yet.',
  'L’IA est très sollicitée. Réessaie dans une minute.': 'The AI is very busy. Try again in a minute.',
  'L’IA est mal configurée sur le serveur.': 'The AI is misconfigured on the server.'
};
/* Messages avec un nombre : motif français, gabarit anglais. */
const PAT = [
  [/^Code incorrect\. Il te reste (\d+) essais?\.$/, (m) => 'Incorrect code. You have ' + m[1] + ' ' + (m[1] === '1' ? 'try' : 'tries') + ' left.'],
  [/^Cet élève est déjà suivi par (\d+) parents : c’est le maximum\.$/, (m) => 'This student is already followed by ' + m[1] + ' parents: that is the maximum.'],
  [/^Cet élève a déjà (\d+) répétiteurs : c’est le maximum\.$/, (m) => 'This student already has ' + m[1] + ' tutors: that is the maximum.']
];

function tr(msg, lang) {
  if (lang !== 'en' || typeof msg !== 'string') return msg;
  if (EN[msg]) return EN[msg];
  for (const [re, f] of PAT) { const m = msg.match(re); if (m) return f(m); }
  return msg;
}

/* E-mail de code (validation du compte ou nouveau mot de passe). */
function codeMail(lang, o) {
  const { name, code, reset, tu } = o;
  if (lang === 'en') {
    const what = reset ? 'change your password' : 'validate your account';
    const ignore = reset ? 'If you did not ask for this, ignore this message: your password will not change.' : 'If you did not create an account, ignore this message.';
    return {
      subject: 'Your eRepeat AI code: ' + code,
      lines: ['Hello ' + name + ',', '', 'Here is your code to ' + what + ' on eRepeat AI:', '', '    ' + code, '', 'It is valid for 10 minutes.', ignore, '', 'The eRepeat AI team'],
      hello: 'Hello', intro: 'Here is your code to ' + what + ':', valid: 'It is valid for 10 minutes.', ignore, tagline: 'Learn • Practise • Succeed'
    };
  }
  const what = reset ? (tu ? 'changer ton mot de passe' : 'changer votre mot de passe') : (tu ? 'valider ton compte' : 'valider votre compte');
  const ignore = reset ? (tu ? 'Si tu n’as rien demandé, ignore ce message : ton mot de passe ne change pas.' : 'Si vous n’avez rien demandé, ignorez ce message : votre mot de passe ne change pas.') : (tu ? 'Si tu n’as pas créé de compte, ignore ce message.' : 'Si vous n’avez pas créé de compte, ignorez ce message.');
  return {
    subject: (tu ? 'Ton code eRepeat AI : ' : 'Votre code eRepeat AI : ') + code,
    lines: ['Bonjour ' + name + ',', '', (tu ? 'Voici ton code pour ' : 'Voici votre code pour ') + what + ' sur eRepeat AI :', '', '    ' + code, '', 'Il est valable 10 minutes.', ignore, '', 'L’équipe eRepeat AI'],
    hello: 'Bonjour', intro: (tu ? 'Voici ton code pour ' : 'Voici votre code pour ') + what + ' :', valid: 'Il est valable 10 minutes.', ignore, tagline: 'Apprendre • Répéter • Réussir'
  };
}

/* Avis par e-mail : nouvelle candidature, décision, demande de contact, réponse. kind : apply | approved | rejected | request | answer */
function noticeMail(lang, kind, o) {
  const en = lang === 'en', n = o.name || '';
  const L = {
    apply: en ? ['New tutor application on eRepeat AI', ['A tutor asks to be listed in the directory: ' + n + '.', 'Open the Team space in the app to review the profile.']]
              : ['Nouvelle candidature de répétiteur sur eRepeat AI', ['Un répétiteur demande à figurer dans l’annuaire : ' + n + '.', 'Ouvrez l’espace Équipe de l’application pour examiner le profil.']],
    approved: en ? ['Your profile is now in the eRepeat AI directory', ['Hello ' + n + ',', '', 'Good news: the team validated your profile. Parents can now find you in the directory and send you requests.', '', 'The eRepeat AI team']]
                 : ['Votre profil est publié dans l’annuaire eRepeat AI', ['Bonjour ' + n + ',', '', 'Bonne nouvelle : l’équipe a validé votre profil. Les parents peuvent maintenant vous trouver dans l’annuaire et vous envoyer des demandes.', '', 'L’équipe eRepeat AI']],
    rejected: en ? ['About your eRepeat AI directory application', ['Hello ' + n + ',', '', 'Your profile could not be published for now. Reason given by the team:', '', '    ' + (o.reason || ''), '', 'You can improve your profile and apply again. Your work with your own students is not affected.', '', 'The eRepeat AI team']]
                 : ['À propos de votre candidature à l’annuaire eRepeat AI', ['Bonjour ' + n + ',', '', 'Votre profil n’a pas pu être publié pour le moment. Motif indiqué par l’équipe :', '', '    ' + (o.reason || ''), '', 'Vous pouvez améliorer votre profil et candidater à nouveau. Votre travail avec vos propres élèves n’est pas concerné.', '', 'L’équipe eRepeat AI']],
    request: en ? ['New request from a parent on eRepeat AI', ['Hello ' + n + ',', '', 'A parent sent you a request through the directory. Log in to read it and answer.', '', 'The eRepeat AI team']]
                : ['Nouvelle demande d’un parent sur eRepeat AI', ['Bonjour ' + n + ',', '', 'Un parent vous a envoyé une demande par l’annuaire. Connectez-vous pour la lire et y répondre.', '', 'L’équipe eRepeat AI']],
    answer: en ? ['A tutor answered your request on eRepeat AI', ['Hello ' + n + ',', '', 'Tutor ' + (o.tutor || '') + ' ' + (o.accepted ? 'accepted your request. You can now write to them in the Messages tab.' : 'cannot take your request for now. You can look at other tutors in the directory.'), '', 'The eRepeat AI team']]
                : ['Un répétiteur a répondu à votre demande sur eRepeat AI', ['Bonjour ' + n + ',', '', 'Le répétiteur ' + (o.tutor || '') + (o.accepted ? ' a accepté votre demande. Vous pouvez maintenant lui écrire dans l’onglet Messages.' : ' ne peut pas prendre votre demande pour le moment. Vous pouvez consulter d’autres répétiteurs dans l’annuaire.'), '', 'L’équipe eRepeat AI']]
  }[kind];
  return { subject: L[0], lines: L[1] };
}

module.exports = { norm, tr, codeMail, noticeMail };
