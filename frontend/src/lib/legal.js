/* Pages Confidentialité et Conditions : décrivent ce que fait réellement la plateforme.
   Texte rédigé pour eRepeat AI ; à faire relire par un juriste avant ouverture au public. */
export const LEGAL_DATE = '30/11/2026';

const PRIVACY_FR = [
  ['Qui est responsable', ['eRepeat AI est exploitée par son équipe. Pour toute question sur vos données, utilisez la page « Nous écrire » ou écrivez à contact@e-repeat-ai.com.']],
  ['Ce que nous enregistrons', [
    'Votre prénom, votre adresse e-mail, votre mot de passe (conservé sous forme chiffrée, jamais en clair), votre type de compte (élève, parent, répétiteur), votre langue et, pour un élève, sa classe et sa série.',
    'Pour un élève : ses résultats, son avancement, ses devoirs rendus, la date à laquelle il a accepté la charte du bon usage de l’IA et, s’il le renseigne, son projet de vie.',
    'Les liaisons entre comptes, les messages échangés entre personnes liées, les cours et exercices publiés par les répétiteurs (avec leurs documents), les profils d’annuaire, les avis et les demandes de contact.',
    'Les messages envoyés à l’équipe par la page « Nous écrire ».',
  ]],
  ['À quoi cela sert', ['À faire fonctionner votre compte, à vous envoyer vos codes et avis par e-mail, à adapter les exercices et à permettre le suivi par les parents et les répétiteurs que vous avez liés. Nous ne vendons pas vos données et n’affichons aucune publicité.']],
  ['Qui voit quoi', [
    'L’élève voit ses propres données. Un parent ou un répétiteur ne voit que les élèves qui lui ont donné leur matricule, et l’élève ou son parent peut retirer cet accès à tout moment.',
    'Un parent voit les cours, exercices, devoirs, dates limites, alertes et résultats de son enfant, ainsi que son projet de vie. Un répétiteur voit les résultats et le projet des élèves qu’il suit.',
    'Dans l’annuaire, seuls les parents connectés voient les profils validés (nom, présentation, matières, classes, ville, tarif, diplôme, avis). Le numéro et l’e-mail d’un parent ne sont jamais communiqués à un répétiteur : les échanges passent par la messagerie de la plateforme, après acceptation de la demande.',
    'Les échanges avec le coach sont gardés sur l’appareil de l’élève.',
  ]],
  ['Intelligence artificielle', [
    'Quand l’IA est activée, la question de l’élève, les derniers messages, la classe, la série, le cours collé et le projet de vie sont envoyés au service d’IA (Anthropic) pour produire la réponse. eRepeat AI ne conserve pas ces échanges côté serveur. Ces traitements peuvent avoir lieu hors du Bénin, notamment aux États-Unis.',
    'Ne partagez pas d’informations sensibles (adresse, santé, mots de passe) dans le coach ou dans un cours collé.',
  ]],
  ['Mode vocal', ['Le mode vocal utilise la voix et la reconnaissance vocale de votre navigateur. Selon le navigateur, l’audio peut être envoyé à son éditeur pour être transcrit. eRepeat AI ne reçoit pas l’audio, seulement le texte reconnu quand vous validez un champ.']],
  ['Enquête', ['L’enquête (parents, élèves, répétiteurs) est anonyme : on ne demande ni nom ni établissement, et les réponses sont enregistrées sur le serveur d’eRepeat AI. Si vous laissez un contact pour être prévenu du lancement, il est gardé dans une liste séparée, jamais reliée à vos réponses, et supprimé sur simple demande. Aucun contact n’est demandé aux élèves mineurs.']],
  ['Mineurs', ['Un élève mineur doit s’inscrire avec l’accord d’un parent ou tuteur. Un parent peut demander l’accès, la correction ou la suppression des données de son enfant.']],
  ['Conservation et suppression', [
    'Vos données sont gardées tant que votre compte existe. « Supprimer mon compte » (dans le profil) efface le compte, les résultats, les liaisons et, pour un répétiteur, son profil d’annuaire, ses avis et ses demandes. Un élève peut aussi effacer ses seuls résultats.',
    'Les messages envoyés à l’équipe sont gardés le temps de les traiter, puis supprimés sur demande.',
  ]],
  ['Vos droits', ['Vous pouvez demander l’accès à vos données, leur correction, leur suppression ou vous opposer à leur usage, par la page « Nous écrire » en indiquant l’adresse e-mail du compte. Vous pouvez aussi saisir l’Autorité de protection des données personnelles (APDP) du Bénin.']],
  ['Sécurité, cookies et stockage', ['La connexion est chiffrée (HTTPS) et l’accès dépend du rôle. L’application ne pose aucun cookie publicitaire : elle garde sur votre appareil, dans son stockage local, votre session, votre langue, votre apparence et votre progression.']],
];
const PRIVACY_EN = [
  ['Who is responsible', ['eRepeat AI is run by its team. For any question about your data, use the “Write to us” page or write to contact@e-repeat-ai.com.']],
  ['What we store', [
    'Your first name, e-mail address, password (stored in encrypted form, never in clear), account type (student, parent, tutor), language and, for a student, class and track.',
    'For a student: results, progress, handed-in assignments, the date they accepted the charter for using AI well and, if they fill it in, their life project.',
    'Links between accounts, messages between linked people, courses and exercises published by tutors (with their documents), directory profiles, reviews and contact requests.',
    'Messages sent to the team through the “Write to us” page.',
  ]],
  ['What it is used for', ['To run your account, send you your codes and notices by e-mail, adapt exercises and let the parents and tutors you linked follow progress. We do not sell your data and show no advertising.']],
  ['Who sees what', [
    'A student sees their own data. A parent or tutor only sees the students who gave them their registration number, and the student or their parent can withdraw that access at any time.',
    'A parent sees their child’s courses, exercises, assignments, due dates, alerts and results, as well as their life project. A tutor sees the results and project of the students they follow.',
    'In the directory, only logged-in parents see validated profiles (name, presentation, subjects, classes, city, rate, degree, reviews). A parent’s phone number and e-mail are never given to a tutor: conversations go through the platform’s messaging, once the request is accepted.',
    'Conversations with the coach are kept on the student’s device.',
  ]],
  ['Artificial intelligence', [
    'When AI is turned on, the student’s question, the latest messages, class, track, pasted course and life project are sent to the AI service (Anthropic) to produce the answer. eRepeat AI does not keep these exchanges on its server. This processing may take place outside Benin, notably in the United States.',
    'Do not share sensitive information (address, health, passwords) in the coach or in a pasted course.',
  ]],
  ['Voice mode', ['Voice mode uses your browser’s speech and speech recognition. Depending on the browser, audio may be sent to its vendor to be transcribed. eRepeat AI does not receive the audio, only the recognised text when you confirm a field.']],
  ['Survey', ['The survey (parents, students, tutors) is anonymous: no name or school is asked, and answers are stored on eRepeat AI’s server. If you leave a contact to be told about the launch, it is kept in a separate list, never linked to your answers, and deleted on simple request. No contact is asked from minor students.']],
  ['Minors', ['A minor student must sign up with the agreement of a parent or guardian. A parent can ask for access to, correction of or deletion of their child’s data.']],
  ['Retention and deletion', [
    'Your data is kept as long as your account exists. “Delete my account” (in the profile) erases the account, results, links and, for a tutor, their directory profile, reviews and requests. A student can also erase only their results.',
    'Messages sent to the team are kept while they are handled, then deleted on request.',
  ]],
  ['Your rights', ['You can ask for access to your data, its correction or deletion, or object to its use, through the “Write to us” page, giving the account’s e-mail address. You can also contact Benin’s data protection authority (APDP).']],
  ['Security, cookies and storage', ['The connection is encrypted (HTTPS) and access depends on the role. The app sets no advertising cookies: it keeps your session, language, appearance and progress on your device, in local storage.']],
];

const TERMS_FR = [
  ['Ce qu’est eRepeat AI', ['eRepeat AI aide les élèves à réviser, permet aux parents de suivre leur enfant et aide les parents à trouver un répétiteur. Le service est gratuit à ce jour ; tout changement serait annoncé avant d’entrer en vigueur.']],
  ['Votre compte', ['Donnez des informations exactes, protégez votre mot de passe et ne partagez pas votre compte. Un élève mineur s’inscrit avec l’accord d’un parent ou tuteur. L’équipe peut suspendre ou supprimer un compte en cas d’usage abusif, de harcèlement ou de contournement des protections.']],
  ['L’IA et ses limites', [
    'Le coach et les exercices générés par l’IA sont une aide à la révision. Ils peuvent contenir des erreurs. Ils ne remplacent ni un enseignant ni un manuel, et aucun résultat scolaire n’est garanti. En cas de doute, vérifiez avec votre répétiteur ou votre enseignant.',
    'Utilisez le coach pour comprendre, pas pour faire à votre place un devoir ou un examen noté.',
  ]],
  ['Les répétiteurs et l’annuaire', [
    'Les répétiteurs sont des personnes indépendantes. eRepeat AI met en relation mais n’est pas leur employeur et n’est pas partie au contrat entre une famille et un répétiteur : le prix, le lieu et les horaires se conviennent directement.',
    'La validation par l’équipe vérifie la cohérence d’un profil (présentation, matières, diplôme déclaré). Elle ne garantit ni l’exactitude des diplômes ni la qualité des cours. Les répétiteurs sont responsables des contenus qu’ils publient.',
    'Les avis sont réservés aux parents dont l’enfant travaille avec le répétiteur. Ils doivent être honnêtes et respectueux ; l’équipe peut retirer un avis ou un profil contraire à ces règles.',
  ]],
  ['Contact entre personnes', ['N’utilisez la messagerie que pour des échanges liés au soutien scolaire. Ne communiquez pas d’informations bancaires ou de mots de passe.']],
  ['Disponibilité et responsabilité', ['Le service est fourni en l’état et peut être interrompu pour maintenance. Dans la limite de la loi, eRepeat AI n’est pas responsable des dommages indirects ni des décisions prises uniquement sur la base d’une réponse de l’IA.']],
  ['Droit applicable et contact', ['Ces conditions sont régies par le droit béninois. Pour toute question ou réclamation, utilisez la page « Nous écrire » ou écrivez à contact@e-repeat-ai.com.']],
];
const TERMS_EN = [
  ['What eRepeat AI is', ['eRepeat AI helps students revise, lets parents follow their child and helps parents find a tutor. The service is free for now; any change would be announced before it takes effect.']],
  ['Your account', ['Give accurate information, protect your password and do not share your account. A minor student signs up with the agreement of a parent or guardian. The team may suspend or delete an account in case of abuse, harassment or circumvention of protections.']],
  ['AI and its limits', [
    'The coach and the AI-generated exercises are a revision aid. They may contain errors. They replace neither a teacher nor a textbook, and no school result is guaranteed. If in doubt, check with your tutor or teacher.',
    'Use the coach to understand, not to do a graded assignment or exam for you.',
  ]],
  ['Tutors and the directory', [
    'Tutors are independent people. eRepeat AI connects people but is not their employer and is not a party to the contract between a family and a tutor: price, place and schedule are agreed directly.',
    'Team validation checks that a profile is consistent (presentation, subjects, declared degree). It does not guarantee the accuracy of degrees or the quality of lessons. Tutors are responsible for the content they publish.',
    'Reviews are reserved for parents whose child works with the tutor. They must be honest and respectful; the team may remove a review or a profile that breaks these rules.',
  ]],
  ['Contact between people', ['Use the messaging only for exchanges related to school support. Do not share banking details or passwords.']],
  ['Availability and liability', ['The service is provided as is and may be interrupted for maintenance. To the extent permitted by law, eRepeat AI is not liable for indirect damage or for decisions taken solely on the basis of an AI answer.']],
  ['Applicable law and contact', ['These terms are governed by Beninese law. For any question or complaint, use the “Write to us” page or write to contact@e-repeat-ai.com.']],
];
/* Bon usage de l'IA : réponse aux retours critiques n° 3 (élèves qui copient) et n° 4 (enseignants qui délèguent). */
export const AI_PACT_FR = [
  'J’essaie seul d’abord, avant de demander de l’aide.',
  'L’IA me donne des pistes. Je ne recopie jamais une réponse que je ne sais pas expliquer.',
  'Si je bloque, je le dis : c’est ce qui aide mon répétiteur à savoir quoi reprendre avec moi.',
  'Je dois pouvoir expliquer chaque réponse avec mes mots : mon répétiteur peut me le demander en séance.',
  'L’IA peut se tromper : je vérifie avec mon cours et avec mon répétiteur.',
];
export const AI_PACT_EN = [
  'I try on my own first, before asking for help.',
  'The AI gives me leads. I never copy an answer I cannot explain.',
  'If I am stuck, I say so: that is what helps my tutor know what to go over with me.',
  'I must be able to explain every answer in my own words: my tutor may ask me to during a lesson.',
  'The AI can be wrong: I check with my course and with my tutor.',
];
const AIUSE_FR = [
  ['Pourquoi cette page', ['Un exercice sert d’abord à voir ce que l’élève a compris et où il bloque. Si l’IA fait le travail à sa place, ni l’élève ni son répétiteur ne le savent, et l’élève trébuche ensuite en classe ou à l’examen. De même, un répétiteur qui confierait ses sujets et ses corrections à une IA perdrait ce qui fait sa valeur : connaître son élève. eRepeat AI est conçue pour aider entre les séances, pas pour remplacer le travail de l’élève ni celui du répétiteur.']],
  ['La charte de l’élève', AI_PACT_FR.map((x, i) => (i + 1) + '. ' + x).concat('L’élève accepte cette charte avant d’utiliser le coach ou les indices de l’IA.')],
  ['Ce que fait la plateforme', [
    'Sur les exercices du répétiteur, l’IA donne des indices, jamais la réponse, et au plus 10 par exercice. Le répétiteur voit chaque indice demandé.',
    'Par défaut, l’élève explique sa démarche avec ses mots avant d’envoyer. Il ne voit ni sa note ni la correction avant la validation du répétiteur.',
    'En validant, le répétiteur peut marquer les questions que l’élève devra expliquer à l’oral à la prochaine séance. L’élève et ses parents le voient.',
    'Le coach de révision guide et explique la méthode sur un autre exemple ; il ne donne pas la réponse finale d’un exercice.',
  ]],
  ['Pour le répétiteur', [
    'Vous rédigez vous-même vos cours, vos sujets et vos corrections. eRepeat AI ne fabrique pas de sujets et ne corrige pas à votre place : les questions et les bonnes réponses sont les vôtres.',
    'Quand il y a quelque chose à reprendre (travail écrit, réponse fausse, blocage), vous validez avec votre propre commentaire. C’est ce commentaire que l’élève et sa famille attendent de vous.',
    'Choisissez pour chaque exercice l’aide de l’IA qui convient : aucune aide, indices seulement, ou correction après votre validation.',
    'Si une réponse juste semble copiée, demandez à l’élève de l’expliquer en séance : c’est le meilleur contrôle.',
  ]],
  ['Pour le parent', ['Demandez à votre enfant d’expliquer un exercice plutôt que de regarder seulement la note. La note n’apparaît qu’après la validation du répétiteur, avec les questions qu’il devra expliquer en séance.']],
  ['Limite', ['Ces règles réduisent le risque de copie dans eRepeat AI. Elles ne peuvent pas empêcher un élève d’utiliser une autre application : c’est l’explication orale en séance qui montre ce qu’il a vraiment compris.']],
];
const AIUSE_EN = [
  ['Why this page', ['An exercise is first a way to see what the student has understood and where they are stuck. If the AI does the work for them, neither the student nor the tutor knows it, and the student then stumbles in class or in the exam. Likewise, a tutor who handed their exercises and corrections over to an AI would lose what makes them valuable: knowing their student. eRepeat AI is designed to help between lessons, not to replace the student’s work or the tutor’s.']],
  ['The student charter', AI_PACT_EN.map((x, i) => (i + 1) + '. ' + x).concat('The student accepts this charter before using the coach or AI hints.')],
  ['What the platform does', [
    'On the tutor’s exercises, the AI gives hints, never the answer, and at most 10 per exercise. The tutor sees every hint requested.',
    'By default, the student explains their method in their own words before sending. They see neither their mark nor the correction before the tutor validates.',
    'When validating, the tutor can mark the questions the student will have to explain orally at the next lesson. The student and their parents see this.',
    'The revision coach guides and explains the method on another example; it does not give the final answer to an exercise.',
  ]],
  ['For tutors', [
    'You write your own lessons, exercises and corrections. eRepeat AI does not create exercises or correct work for you: the questions and the right answers are yours.',
    'When there is something to go over (written work, a wrong answer, a stuck point), you validate with your own comment. That comment is what the student and their family expect from you.',
    'For each exercise, choose the AI help that fits: no help, hints only, or correction after your validation.',
    'If a right answer looks copied, ask the student to explain it in the lesson: that is the best check.',
  ]],
  ['For parents', ['Ask your child to explain an exercise rather than only looking at the mark. The mark appears only after the tutor validates, together with the questions your child will have to explain in the lesson.']],
  ['Limit', ['These rules reduce the risk of copying inside eRepeat AI. They cannot stop a student from using another app: explaining out loud in the lesson is what shows what they have really understood.']],
];
export const LEGAL = { privacy: { fr: PRIVACY_FR, en: PRIVACY_EN }, terms: { fr: TERMS_FR, en: TERMS_EN }, aiuse: { fr: AIUSE_FR, en: AIUSE_EN } };
