# eRepeat AI : mise en ligne (Vercel + Render + Neon)

**Finalité.** eRepeat AI aide l'élève entre deux séances de répétition et permet au parent de suivre le travail donné par le répétiteur. Elle ne remplace pas le répétiteur : c'est lui qui donne le travail, le corrige et décide de l'aide de l'IA. Cette phrase figure sur l'écran d'accueil ; l'onglet « Finalité » du classeur de l'enquête la confronte aux réponses.

Ce dossier contient deux parties :

- `frontend/` : l'application (React + Vite), installable sur téléphone et sur PC (PWA). Hébergée sur **Vercel**.
- `backend/` : le serveur (comptes, codes par e-mail, matricules, cours, exercices, messages). Hébergé sur **Render**, avec la base de données **Neon** (PostgreSQL) et l'envoi des e-mails par **Brevo**.

Pourquoi trois services : Vercel héberge très bien l'application, mais pas un serveur qui garde des données. Le serveur va donc ailleurs, et la base de données à part, pour que rien ne se perde quand le serveur redémarre.

Tout est gratuit pour démarrer. Prévoyez 45 minutes la première fois.

---

## 1. Mettre le code sur GitHub

1. Créez un compte sur github.com, puis un dépôt **privé** nommé `erepeat-ai`.
2. Envoyez-y le contenu de ce dossier tel quel (`backend/`, `frontend/`, `render.yaml`, `.gitignore`).
3. Vérifiez que le fichier `backend/.env` n'apparaît **pas** sur GitHub. Il contient des secrets, le `.gitignore` fourni l'exclut. S'il apparaît, supprimez-le du dépôt tout de suite.

## 2. La base de données : Neon

1. Créez un compte sur neon.tech, puis un projet (région la plus proche, par exemple Europe).
2. Sur la page du projet, copiez la **Connection string** (elle commence par `postgresql://`). Gardez-la : c'est `DATABASE_URL`.

## 3. L'envoi des e-mails : contact@e-repeat-ai.com par Brevo

Tous les e-mails de la plateforme (codes de connexion, nouveau code, avis de l'équipe aux répétiteurs) partent de **contact@e-repeat-ai.com**, qui est aussi l'adresse de réponse. C'est la valeur par défaut dans le code (`CONTACT_EMAIL`) : rien à écrire dans `MAIL_FROM`. L'envoi passe par Brevo, par HTTPS, ce qui fonctionne partout (VPS, Render).

1. Créez un compte sur brevo.com (gratuit, 300 e-mails par jour).
2. Menu **Expéditeurs, domaines et IP**, onglet **Domaines** : ajoutez `e-repeat-ai.com`. Brevo donne 3 ou 4 enregistrements DNS (code Brevo, DKIM, DMARC, SPF) : ajoutez-les chez le registraire du domaine, puis cliquez sur **Authentifier**.
3. Onglet **Expéditeurs** : ajoutez `eRepeat AI` avec l'adresse `contact@e-repeat-ai.com`.
4. Menu **SMTP et API**, onglet **Clés API** : créez une clé. C'est `BREVO_API_KEY`.
5. Pour **recevoir** les réponses à contact@e-repeat-ai.com, il faut aussi une boîte ou un renvoi (par exemple ImprovMX vers une adresse Gmail, ou Zoho Mail) avec ses enregistrements MX. Il ne doit exister qu'**un seul** enregistrement SPF : fusionnez les « include » (exemple : `v=spf1 include:spf.brevo.com include:spf.improvmx.com ~all`).

Contrôle : `https://VOTRE-API/api/health` doit afficher `"mail":"brevo"` et `"sender":"contact@e-repeat-ai.com"`.

Gmail ne peut pas envoyer au nom de contact@e-repeat-ai.com. Si seules les variables `GMAIL_USER` et `GMAIL_APP_PASSWORD` sont présentes, les e-mails partent de l'adresse Gmail : à n'utiliser qu'en dépannage.

## 4. Le serveur : Render

1. Créez un compte sur render.com, puis **New** > **Blueprint**, choisissez votre dépôt. Render lit `render.yaml`.
2. Renseignez les variables demandées :
   - `DATABASE_URL` : la chaîne Neon (étape 2)
   - `BREVO_API_KEY` : la clé Brevo (étape 3)
   - `ALLOWED_ORIGIN` : laissez vide pour l'instant, vous la remplirez à l'étape 6
   - `APP_SECRET` est généré automatiquement.
3. Lancez le déploiement. Quand c'est fini, ouvrez `https://VOTRE-SERVEUR.onrender.com/api/health` : vous devez voir `"ok":true`, `"mail":"brevo"` et `"sender":"contact@e-repeat-ai.com"`. Notez l'adresse du serveur.

Offre gratuite : le serveur s'endort après 15 minutes sans visite et met environ une minute à se réveiller. La première connexion après une pause est donc lente. L'offre payante supprime ce défaut.

## 5. L'application : Vercel

1. Créez un compte sur vercel.com, puis **Add New** > **Project**, choisissez votre dépôt.
2. **Root Directory** : `frontend`. Vercel reconnaît Vite tout seul.
3. **Environment Variables** : `VITE_API_BASE` = l'adresse du serveur Render, sans barre finale (par exemple `https://erepeat-api.onrender.com`).
4. **Deploy**. Vous obtenez une adresse du type `https://erepeat-ai.vercel.app`.

## 6. Relier les deux

Retournez sur Render, ouvrez votre service, **Environment**, et mettez `ALLOWED_ORIGIN` = l'adresse Vercel (par exemple `https://erepeat-ai.vercel.app`, sans barre finale). Enregistrez : le serveur redémarre. Sans cette étape, l'application s'affiche mais ne peut pas parler au serveur.

## 7. Tester

Ouvrez l'adresse Vercel, créez un compte élève avec votre adresse e-mail, recevez le code, entrez-le. Créez ensuite un compte répétiteur dans un autre navigateur et liez l'élève avec son matricule.

## 8. Installer sur téléphone et sur PC

- **Android (Chrome)** : menu des trois points, **Installer l'application**. Le bouton **Installer** apparaît aussi dans l'onglet Profil.
- **iPhone (Safari)** : bouton Partager, **Sur l'écran d'accueil**.
- **PC (Chrome ou Edge)** : icône d'installation à droite de la barre d'adresse, ou bouton **Installer** dans l'onglet Profil.

---

## Utilisation en local (facultatif)

Serveur : dans `backend/`, `npm install`, puis `npm start` (le fichier `.env` fourni sert pour le local). Application : dans `frontend/`, `npm install`, puis `npm run dev`, avec `VITE_API_BASE=http://localhost:3000` dans un fichier `frontend/.env.local` et `ALLOWED_ORIGIN=http://localhost:5173` côté serveur.

Tests du serveur : `npm test` dans `backend/`.

## Sécurité : à faire maintenant

- Le mot de passe d'application Gmail a été écrit dans une conversation. **Révoquez-le** sur myaccount.google.com/apppasswords. Avec Brevo, vous n'en avez plus besoin ; supprimez aussi la ligne `GMAIL_APP_PASSWORD` du fichier `backend/.env`.
- Ne publiez jamais `backend/.env`.
- Notez l'adresse e-mail et le mot de passe de chaque service (GitHub, Vercel, Render, Neon, Brevo) dans un endroit sûr.

## Classes, matières, sujets et IA

- À l'inscription, l'élève choisit sa classe (CP à Terminale) ; il peut la changer dans son profil. Les sujets proposés dépendent de la classe.
- Dans « Exercices », l'élève choisit une matière (Mathématiques, Français, Sciences physiques et SVT, Anglais, Histoire-Géographie), puis un sujet de sa classe ou écrit le sien. Une zone facultative « Mon cours » permet de coller son cours.
- La liste des sujets est une proposition courante par classe, **pas le programme officiel béninois mot pour mot** : à faire relire par un enseignant, puis à corriger dans `frontend/src/lib/catalog.js`.
- **Sans clé IA** : les exercices de calcul de base (CP à CM1) et ceux de 3e (équations, calcul littéral, Pythagore, figures de style, conjugaison) sont générés localement et sont exacts. Les autres sujets affichent « exercices IA bientôt ». Le coach donne des conseils de méthode et ne lit pas le cours collé.
- **Avec clé IA** : le serveur fait écrire les exercices par Claude, puis les fait résoudre une seconde fois par un appel indépendant ; seuls les exercices dont les deux réponses concordent sont montrés. Le cours collé sert de base aux exercices et au coach. Ce contrôle réduit beaucoup les erreurs mais ne les supprime pas : l'élève est invité à vérifier avec son répétiteur.
- Activer l'IA sur le VPS : `nano /opt/erepeat/app/backend/.env`, puis ajouter soit `AI_PROVIDER=gemini` et `GEMINI_API_KEY=...` (clé gratuite sur aistudio.google.com, quota quotidien limité), soit `ANTHROPIC_API_KEY=...` (payant), puis `systemctl restart erepeat`. `/api/health` indique `aiProvider`. Chaque demande d'exercices coûte deux appels, chaque message du coach un appel. `AI_DAILY_CAP` limite le nombre d'appels par jour.
- Le cours collé n'est pas enregistré par eRepeat AI : il est envoyé au service d'IA au moment de la demande.

## Contexte béninois de l'IA (référentiel)

- L'IA n'est **pas entraînée** sur des données d'Internet : le modèle de Claude ne peut pas être modifié depuis eRepeat AI, et copier des manuels ou des sujets d'examen protégés poserait un problème de droits. À la place, le serveur ajoute à chaque demande un **référentiel béninois** écrit et relisible : `backend/benin.js`.
- Il contient : le cadre scolaire (primaire, collège, lycée, CEP, BEPC, baccalauréat, approche par compétences), des repères vérifiés (pays voisins, capitale, 12 départements et chefs-lieux, Dahomey, indépendance du 1er août 1960, climat, productions), des consignes par matière (marché, F CFA, zémidjan, paludisme, noms et lieux du Bénin, etc.) et la liste des sources consultées (`SOURCES`).
- Le correcteur indépendant reçoit les mêmes repères : une question qui les contredit est rejetée, et un fait béninois qu'il ne peut pas confirmer fait aussi rejeter la question.
- Limites : ce n'est pas le programme officiel mot pour mot (les programmes détaillés par classe n'ont pas été trouvés en accès libre) ; les chefs-lieux sont à confirmer (des sources plus anciennes en citent d'autres pour l'Atlantique, les Collines, le Plateau et le Couffo) ; **faites relire `backend/benin.js` par un enseignant béninois**, puis corrigez-le au besoin.
- Pour aller plus loin, avec vos propres sources (programmes officiels, manuels dont vous avez les droits, cours de vos répétiteurs) : ajouter leurs extraits dans ce fichier ou une banque de questions relue par des enseignants.

## Langue et apparence

- Le français et l'anglais sont disponibles partout (accueil, inscription, profil, e-mails, messages d'erreur du serveur). Le choix se fait sur l'écran d'accueil ou dans le profil ; changer de langue recharge la page.
- Trois apparences : clair, sombre, automatique (suit le téléphone). Le choix est gardé sur l'appareil.
- Les traductions anglaises sont dans `frontend/src/lib/en.js` (clé : le texte français) et `backend/i18n.js`. **Elles sont à faire relire par un anglophone.** Les exercices de grammaire française restent volontairement en français, et les contenus écrits par les utilisateurs ne sont pas traduits.

## Annuaire des répétiteurs, avis et suivi par le parent

- **Annuaire** : un parent (onglet « Répétiteurs ») cherche par matière, classe, ville, lieu des cours et prix, voit le profil, les avis, puis envoie une **demande de contact**. Le numéro et l'e-mail du parent ne sont jamais montrés : si le répétiteur accepte, les deux s'écrivent dans « Messages ».
- **Répétiteur** : dans l'onglet « Annuaire », il remplit son profil public (présentation, matières, classes, ville, lieux, tarif, diplôme, expérience, charte) puis demande la validation. Il peut suivre des élèves **sans aucune validation** (matricule de l'élève) : la validation ne sert qu'à figurer dans l'annuaire.
- **Validation par l'équipe** : les comptes dont l'e-mail figure dans `ADMIN_EMAILS` (séparés par des virgules) voient « Espace Équipe » dans leur profil. Ils publient ou refusent (motif obligatoire) ; le répétiteur reçoit un e-mail. Sur le VPS : `nano /opt/erepeat/app/backend/.env`, ajouter `ADMIN_EMAILS=votre@email.com`, puis `systemctl restart erepeat`. Le compte doit déjà exister et être validé.
- **Avis** : seul un parent dont l'enfant est lié au répétiteur peut le noter (1 à 5 étoiles, commentaire facultatif, un avis par parent, modifiable).
- **Suivi par le parent** : l'onglet « Mes enfants » montre les cours, exercices et devoirs du répétiteur avec leur date limite, l'état « fait / pas encore rendu » et ouvre le contenu. Des **alertes** signalent un exercice en retard ou une inactivité de plus de 4 jours. Elles apparaissent dans l'application ; il n'y a pas encore de résumé envoyé par e-mail.

## Base de connaissances de l'IA

- Claude n'est pas réentraîné : le modèle ne peut pas l'être depuis la plateforme. À la place, `backend/knowledge.js` fournit à chaque demande des **repères de cours par matière et par classe** (53 fiches écrites avec nos propres mots) choisis par mots-clés, en plus du référentiel béninois.
- Pour l'enrichir : déposer des fichiers `.json` dans le dossier `knowledge/` du dossier de données (ou celui indiqué par `KNOWLEDGE_DIR`), puis redémarrer le serveur. Chaque fichier contient une liste de notes : `{ "id": "m-thales", "subjects": ["maths"], "from": "4e", "to": "3e", "keys": ["thales", "parallele"], "text": "Théorème de Thalès : ..." }`. Matières possibles : `maths`, `pc`, `svt`, `fr`, `en`, `philo`, `eco`. Classes : `cp, ce1, ce2, cm1, cm2, 6e, 5e, 4e, 3e, 2nde, 1re, tle`. Les mots-clés sont écrits sans accents ni majuscules ; le texte est limité à 1200 caractères.
- Sources libres à privilégier (vérifier la licence et citer l'auteur) : OpenStax (CC BY), LibreTexts, Wikiversité et Wikibooks (CC BY-SA), Khan Academy et MIT OpenCourseWare (CC BY-NC-SA, usage non commercial), programmes officiels. Ne copiez pas de manuels ni de sujets d'examen protégés.
- Les exercices restent contrôlés par un second appel indépendant ; une relecture par des enseignants béninois reste indispensable.

## Mode vocal (personnes malvoyantes ou qui ne savent pas lire)

- Un bouton micro dans l'en-tête active le **kiosque vocal**, en français et en anglais : l'assistant lit chaque page, énumère les boutons avec un numéro (« options », « numéro 3 »), écrit sous la dictée (nom, e-mail, code à 6 chiffres), change de page (« accueil », « exercices », « retour »), choisit une réponse d'exercice (« réponse B »), change de langue et se désactive (« quitte le mode vocal »). « Aide » donne la liste des commandes.
- Il utilise la voix et la reconnaissance vocale **du navigateur** (Chrome, Edge, Safari ; pas de reconnaissance sous Firefox) et demande Internet : le navigateur peut envoyer l'audio à son éditeur. Le micro doit être autorisé ; l'en-tête `Permissions-Policy` de `frontend/vercel.json` l'autorise.
- Après chaque rechargement de page, il faut **un toucher ou une touche** pour réactiver la voix (règle des navigateurs).
- Les langues locales du Bénin ne sont pas prises en charge. Préférez le clavier pour un mot de passe (il n'est jamais relu à voix haute).
- **Non testé avec de vrais accents ni avec des personnes malvoyantes** : à essayer avec elles avant de le présenter comme fiable.

## Projet de vie, pages légales et contact

- **Projet de vie** : l'élève écrit ce qu'il veut devenir ou réussir (profil, carte « Mon projet »). Il s'affiche sur son accueil, le coach s'en sert en une phrase pour le motiver, et les parents et répétiteurs liés le voient sur sa fiche. L'élève peut l'effacer à tout moment.
- **Confidentialité** et **Conditions d'utilisation** : pages publiques (liens sur l'accueil, l'inscription et le profil), en français et en anglais, rédigées d'après ce que fait réellement la plateforme (données enregistrées, qui voit quoi, IA et Anthropic, mode vocal, mineurs, suppression). **À faire relire par un juriste** avant l'ouverture au public ; le texte est dans `frontend/src/lib/legal.js`.
- **Nous écrire** (`/contact`) : formulaire public pour parents, répétiteurs et autres questions. Les messages arrivent dans l'Espace Équipe, onglet « Messages reçus » (à marquer « traité »). Il n'y a pas d'e-mail automatique à l'équipe : consultez cet onglet régulièrement. Limite : 5 messages par heure et par adresse IP (`CONTACT_PER_HOUR`).
- Volontairement **pas** inclus : tout ce qui concerne les établissements scolaires (la plateforme est dédiée à la répétition à domicile), abonnements payants et paiement Mobile Money.

## Règles de liaison

- Un élève est suivi par 2 parents au maximum et 6 répétiteurs au maximum. Un parent ou un répétiteur peut suivre autant d'élèves qu'il veut.
- Un élève ne peut pas retirer son répétiteur. Un répétiteur est retiré par un parent de l'élève, ou par lui-même. L'élève peut retirer un parent. Un parent ou un répétiteur peut toujours se retirer lui-même.
- Si un élève n'a aucun parent lié, seul le répétiteur peut mettre fin à sa propre liaison.

## Limites à connaître

- Un seul serveur à la fois (Render ou VPS) : le serveur garde ses données en mémoire et les écrit en base juste après chaque changement. Ne le dupliquez pas.
- Mise en page adaptée à l'écran : téléphone (onglets en bas), tablette (toute la largeur, contenu centré), ordinateur à partir de 1024 px (navigation à gauche, accueil en deux colonnes, trois au-delà de 1400 px). Les règles sont à la fin de `frontend/src/styles.css`.
- L'envoi par Gmail n'a pas pu être essayé depuis l'environnement de développement ; l'envoi par Brevo a été testé contre un serveur simulé, pas contre le vrai Brevo. Le premier essai réel est l'étape 7.
- L'IA (exercices générés et coach) est prête mais **éteinte tant qu'aucune clé (`GEMINI_API_KEY` ou `ANTHROPIC_API_KEY`) n'est renseignée** dans `backend/.env`. Voir la section suivante.

## La suite : Spring Boot et application mobile

Le serveur actuel est en Node.js (testé de bout en bout). Pour passer à Spring Boot, il faudra réécrire les mêmes routes `/api/...` : l'application React n'aura pas à changer. L'application mobile (Android et iPhone) pourra ensuite réutiliser ce même serveur.

## Enquête de lancement (parents, élèves, répétiteurs)

Trois questionnaires publics, sans compte, pour recueillir les difficultés de la répétition à domicile avant le lancement :

- `/enquete` : page de choix ; `/enquete/parent`, `/enquete/student`, `/enquete/tutor` : les trois questionnaires.
- Anonyme : ni nom ni établissement. Un accord de participation est obligatoire (pour les élèves : 18 ans ou accord d’un parent). La première question filtre les personnes sans expérience de répétiteur : elles envoient une seule réponse, comptée à part.
- Après l’envoi, les parents et répétiteurs peuvent laisser un contact pour être prévenus du lancement. Ce contact va dans une liste d’attente séparée, jamais reliée aux réponses. Aucun contact n’est demandé aux élèves.
- Résultats : espace Équipe, onglet « Enquête » (compteurs, barres par question, réponses libres, export CSV pour Excel, liste d’attente avec suppression sur demande). Il faut que votre e-mail soit dans `ADMIN_EMAILS`.
- Limite d’envois par adresse IP : variable `SURVEY_PER_HOUR` (défaut raisonnable). Pas d’alerte e-mail à chaque réponse.
- Sous 30 réponses par questionnaire, ce sont des impressions, pas des statistiques : l’échantillon dépend de qui vous partagez le lien.

## Aide de l'IA réglée par le répétiteur (devoirs en ligne)

L'apprentissage est un processus : un exercice sert d'abord au répétiteur à voir où l'élève a compris et où il bloque. La plateforme est donc conçue pour que l'IA n'efface pas ce diagnostic.

- **Réglage par exercice** (à la création, et modifiable ensuite dans le détail de l'exercice) : « Aucune aide » (l'élève travaille seul), « Indices seulement » (valeur par défaut : l'IA donne des pistes, jamais la réponse) ou « Correction après validation » (indices, puis bonnes réponses et explications une fois que le répétiteur a validé). Option : exiger que l'élève explique sa démarche avant d'envoyer.
- **Côté élève** : il essaie seul, peut cocher « Je bloque sur cette question » et écrire où, puis envoie. Il ne voit ni son score ni la correction avant la validation du répétiteur. Il peut modifier son travail tant que le répétiteur n'a pas validé.
- **Indices de l'IA** (`POST /api/works/:id/hint`) : refusés si le répétiteur a choisi « Aucune aide » ; l'IA reçoit la question mais jamais la bonne réponse ni l'explication ; un garde-fou remplace toute réponse qui reprendrait la bonne option mot pour mot ; 10 indices maximum par exercice ; chaque demande est enregistrée et visible du répétiteur.
- **Côté répétiteur** : pour chaque travail, il voit les réponses, les questions où l'élève a dit bloquer (avec sa phrase), son explication, les indices demandés et le nombre de tentatives, puis clique « Valider et libérer le résultat » (ou « Rouvrir » pour faire refaire). Le nombre de travaux « à valider » apparaît dans la liste.
- **Parents** : ils voient la note seulement une fois le travail validé.
- **Travaux rendus avant cette version** : considérés comme déjà validés au démarrage du serveur (rien ne disparaît chez l'élève).
- L'IA de révision libre (onglet Coach et séances guidées) ne donne plus la réponse finale d'un exercice : elle guide, explique la méthode sur un autre exemple et demande à l'élève de refaire.
- Limite à connaître : ces règles réduisent le risque que l'élève copie la réponse de l'IA, elles ne l'empêchent pas s'il utilise une autre application.

## Bon usage de l'IA (retours critiques n° 3 et n° 4)

- **Charte de l'élève** : avant d'utiliser le coach ou les indices, l'élève lit et accepte cinq règles (essayer seul d'abord, ne jamais recopier une réponse qu'il ne sait pas expliquer, dire où il bloque, pouvoir expliquer chaque réponse en séance, vérifier avec son répétiteur). Le serveur refuse le coach et les indices tant qu'elle n'est pas acceptée (`PUT /api/ai-pact`). La date d'acceptation est enregistrée sur le compte.
- **Page publique « Bon usage de l'IA »** (`/bon-usage-ia`, français et anglais), liée en bas de l'accueil, du profil et de l'enquête. Texte dans `frontend/src/lib/legal.js`.
- **Explication de la démarche** : désormais demandée par défaut sur chaque nouvel exercice ; le répétiteur peut la retirer.
- **À expliquer en séance** : en validant, le répétiteur coche les questions (ou le travail entier) que l'élève devra expliquer à l'oral à la prochaine séance. L'élève le voit avec son résultat, le parent voit le nombre de questions concernées. C'est le contrôle qui marche aussi quand l'élève a utilisé une autre application.
- **Pas de délégation par le répétiteur** : la plateforme n'a aucune fonction qui fabrique des sujets ou corrige à la place du répétiteur ; les questions et bonnes réponses sont les siennes. Quand il y a quelque chose à reprendre (travail écrit, réponse fausse, blocage), il ne peut valider qu'avec son propre commentaire (10 lettres au moins). La charte de l'annuaire inclut l'engagement de rédiger soi-même ses sujets et ses corrections. Toute future fonction d'IA pour le répétiteur devra garder sa relecture et sa signature.
- Limite : un commentaire obligatoire n'empêche pas un commentaire écrit par une autre IA ; la charte et l'avis des parents restent les garde-fous.

## Programme béninois (CP à Terminale, toutes séries)

L'IA suit le programme du Bénin : `frontend/src/lib/programme.json` décrit, pour chaque classe, matière et série (A1, A2, B, C, D, E, EA, F1 à F4, G1 à G3), les situations d'apprentissage et leurs notions, avec leur source et leur niveau de vérification. Le serveur l'ajoute aux consignes de l'IA (`backend/programme.js`) et l'application en tire les sujets proposés. Les nouvelles matières du primaire (Éducation scientifique et technologique, Éducation sociale) et des séries techniques (Enseignements techniques) sont gérées. Détail, sources et priorités de relecture : `PROGRAMME.md`. Contrôle : `https://VOTRE-API/api/programme`.

## Préparer une évaluation (interrogation, devoir, composition, examen)

L'élève ajoute une évaluation depuis l'accueil (« Préparer une évaluation ») ou depuis « Résultats ». Il choisit le type (interrogation, devoir, composition, ou examen : CEP en CM2, BEPC en 3e, BAC en Terminale), la date, la matière et les notions du programme de sa classe. Il peut aussi écrire d'autres notions annoncées par le professeur et coller son cours.

Le niveau de préparation est la moyenne de la maîtrise des notions choisies (une notion jamais travaillée compte zéro). Il monte à chaque exercice réussi.

Le plan automatique va du jour présent à la veille de l'évaluation (21 jours au plus). Les notions jamais évaluées passent d'abord par un diagnostic. Ensuite, la notion la plus faible est travaillée chaque jour (séance guidée sous 60 %, entraînement au-dessus), avec une révision mélangée tous les quatre jours et une évaluation blanche sans indice la veille. Ce plan se recalcule après chaque séance. Il fonctionne sans IA.

Avec l'IA activée, le bouton « Demander un plan personnalisé à mon coach » appelle `POST /api/prep/plan`. Le coach reçoit le type d'évaluation, le nombre de jours, le niveau de chaque notion, les erreurs fréquentes et le programme de la classe, puis renvoie un plan jour par jour avec un conseil par jour et des conseils pour le jour J. Le serveur ne garde que les notions de la liste et borne les durées. La charte du bon usage de l'IA doit être acceptée. Limite : 12 plans par heure et par élève.

Les évaluations sont enregistrées avec la progression de l'élève (`PUT /api/progress`, champ `exams`). Le parent et le répétiteur voient les évaluations à venir et le niveau de préparation dans la fiche de l'élève, sans le cours collé.

## Design (v11)

Une seule police, Manrope (variable, chiffres tabulaires), à la place de Poppins et Nunito Sans. Neutres froids, cartes plates à filet fin sans ombre, rayons courts (16 px pour les cartes, 10 px pour les boutons et les champs). Le bleu royal reste la couleur d'action, le marine sert à la structure et aux sélections, l'or du logo est réservé à la progression et au coach. En-tête et barre d'onglets translucides. Le tableau de l'accueil n'a plus d'ornement et affiche la date du jour. Sur ordinateur, la page d'une évaluation passe sur deux colonnes (niveau et notions à gauche, plan à droite). Les règles sont regroupées à la fin de `frontend/src/styles.css` (bloc « Design v11 »).
