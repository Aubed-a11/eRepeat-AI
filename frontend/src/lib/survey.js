/* Les trois questionnaires de l'enquête (parents, élèves, répétiteurs). Rédigés en français pour le public béninois.
   Types : one (choix unique), multi (cases), select (liste), text (réponse courte), para (paragraphe), grid (grille). */
const VILLES = ['Cotonou', 'Abomey-Calavi', 'Porto-Novo', 'Parakou', 'Autre ville du Bénin'];
const MATIERES = ['Mathématiques', 'Français', 'Sciences physiques et SVT', 'Anglais', 'Histoire-Géographie', 'Philosophie', 'Autre'];
const UTILE = ['Pas utile', 'Peu utile', 'Utile', 'Très utile'];
const NUM = ['Smartphone', 'Téléphone simple', 'Ordinateur', 'Tablette'];

const P_DIFF = ['Trouver un répétiteur de confiance', 'Savoir s’il est vraiment compétent (diplôme, expérience)', 'Absences ou retards du répétiteur', 'Ne pas savoir ce qui est fait pendant les séances', 'Ne pas savoir si mon enfant progresse', 'Mon enfant ne fait pas les exercices entre les séances', 'Prix trop élevé', 'Frais de transport ou distance', 'Qualité très différente d’un répétiteur à l’autre', 'Peu de communication avec le répétiteur', 'Sécurité de l’enfant', 'Difficulté à changer de répétiteur', 'Aucune difficulté', 'Autre'];
const T_DIFF = ['Trouver de nouveaux élèves', 'Paiements en retard ou impayés', 'Annulations de dernière minute', 'Préparer les exercices (manque de temps)', 'Corriger les exercices', 'Suivre la progression de plusieurs élèves', 'Mauvaise communication avec les parents', 'L’élève ne travaille pas entre les séances', 'Déplacements et transport', 'Manque de livres ou d’anciens sujets', 'Ne pas être reconnu comme sérieux par les familles', 'Concurrence sur les prix', 'Aucune difficulté', 'Autre'];
const without = l => l.filter(x => x !== 'Aucune difficulté');

export const SURVEYS = {
  parent: {
    label: 'Parents', title: 'Enquête pour les parents d’élèves', time: '5 à 7 minutes', gate: { q: 'q1', end: 'Non, jamais' },
    intro: ['Nous construisons eRepeat AI, une plateforme gratuite pour aider les cours de répétition à domicile au Bénin. Le répétiteur donne ses cours et devoirs, l’élève s’entraîne avec une aide numérique, et le parent peut suivre le travail de son enfant et trouver un bon répétiteur. Rien ne remplace le répétiteur : l’outil est là pour l’aider.', 'Avant de la lancer, nous voulons d’abord vous écouter : quelles difficultés rencontrez-vous dans la répétition à domicile, et qu’est-ce qui vous aiderait vraiment ?'],
    sections: [
      { title: 'Vous et votre enfant', qs: [
        { id: 'q1', type: 'one', label: 'Un de vos enfants a-t-il déjà eu un répétiteur à domicile ?', options: ['Oui, en ce moment', 'Oui, par le passé', 'Non, jamais'] },
        { id: 'q2', type: 'select', label: 'Dans quelle ville habitez-vous ?', options: [...VILLES, 'En dehors du Bénin'] },
        { id: 'q3', type: 'multi', label: 'Quel niveau suit (ou suivait) l’enfant avec un répétiteur ?', options: ['Primaire (CP à CM2)', 'Collège (6e à 3e)', 'Lycée (2nde à Terminale)'] }] },
      { title: 'La répétition aujourd’hui', qs: [
        { id: 'q4', type: 'multi', label: 'Dans quelles matières ?', options: MATIERES },
        { id: 'q5', type: 'one', label: 'Combien de séances par semaine ?', options: ['1', '2 à 3', '4 ou plus'] },
        { id: 'q6', type: 'one', label: 'Combien dépensez-vous par mois pour la répétition (tous enfants et répétiteurs confondus) ?', options: ['Moins de 10 000 FCFA', '10 000 à 25 000 FCFA', '25 000 à 50 000 FCFA', 'Plus de 50 000 FCFA', 'Je préfère ne pas répondre'] },
        { id: 'q7', type: 'multi', label: 'Comment avez-vous trouvé votre répétiteur ?', options: ['Bouche-à-oreille (famille, amis, voisins)', 'Un enseignant connu', 'Groupe WhatsApp ou réseaux sociaux', 'Annonce', 'Autre'] },
        { id: 'q8', type: 'multi', label: 'Où se passent les séances ?', options: ['À la maison', 'Chez le répétiteur', 'En ligne'] }] },
      { title: 'Les difficultés', qs: [
        { id: 'q9', type: 'multi', label: 'Quelles difficultés avez-vous rencontrées ? Cochez tout ce qui vous est arrivé.', options: P_DIFF },
        { id: 'q10', type: 'select', label: 'Laquelle est la plus grave pour vous ?', options: without(P_DIFF) },
        { id: 'q11', type: 'para', opt: true, label: 'Racontez en quelques lignes une expérience (bonne ou mauvaise) avec un répétiteur.' },
        { id: 'q12', type: 'multi', label: 'Comment savez-vous si votre enfant progresse grâce à la répétition ?', options: ['Je regarde son cahier', 'Ses notes à l’école', 'Le répétiteur me le dit', 'Je ne le sais pas vraiment', 'Autre'] },
        { id: 'q13', type: 'one', label: 'À quelle fréquence parlez-vous au répétiteur du travail de votre enfant ?', options: ['Jamais', 'Une fois par mois', 'Chaque semaine', 'Après chaque séance'] },
        { id: 'q14', type: 'one', label: 'Votre enfant oublie-t-il de faire le travail donné par le répétiteur ?', options: ['Jamais', 'Parfois', 'Souvent', 'Je ne sais pas'] }] },
      { title: 'Le numérique', qs: [
        { id: 'q15', type: 'one', label: 'Quel appareil utilisez-vous le plus ?', options: NUM },
        { id: 'q16', type: 'one', label: 'Votre enfant peut-il utiliser un appareil pour étudier ?', options: ['Oui, le sien', 'Oui, partagé avec la famille', 'Non'] },
        { id: 'q17', type: 'one', label: 'Comment vous connectez-vous à Internet ?', options: ['Données mobiles seulement', 'Wi-Fi à la maison', 'Les deux', 'Rarement'] },
        { id: 'q18', type: 'one', label: 'Utilisez-vous WhatsApp ?', options: ['Tous les jours', 'De temps en temps', 'Jamais'] }] },
      { title: 'L’idée', note: 'Imaginez une application gratuite où le répétiteur met les cours et les devoirs de votre enfant, où votre enfant s’entraîne avec des exercices corrigés, où vous voyez son travail, et où vous pouvez chercher un répétiteur et lire l’avis d’autres parents.', qs: [
        { id: 'q19', type: 'grid', label: 'Pour chaque fonction, est-ce utile pour vous ?', rows: ['Voir les cours, exercices et devoirs donnés', 'Être prévenu si mon enfant n’a pas fait son travail', 'Trouver un répétiteur selon la matière, la classe et la ville', 'Lire les avis d’autres parents', 'Donner mon avis sur le répétiteur', 'Exercices avec correction expliquée', 'Mode vocal pour lire à voix haute'], cols: UTILE },
        { id: 'q20', type: 'multi', label: 'Qu’est-ce qui vous inquiéterait ?', options: ['Les données de mon enfant', 'L’IA peut se tromper', 'Le répétiteur serait remplacé', 'Trop de temps devant l’écran', 'Le coût des données', 'Je ne saurais pas l’utiliser', 'Des avis pas fiables', 'Rien de particulier'] },
        { id: 'q21', type: 'multi', max: 2, label: 'Qu’est-ce qui vous aiderait le plus à choisir un répétiteur ? Deux réponses au maximum.', options: ['Diplôme vérifié', 'Avis d’autres parents', 'Première séance d’essai gratuite', 'Recommandation d’une personne connue', 'Tarif affiché', 'Disponibilités affichées'] },
        { id: 'q22', type: 'one', label: 'Seriez-vous prêt à l’essayer gratuitement ?', options: ['Oui, dès que possible', 'Oui, si mon répétiteur l’utilise', 'Peut-être', 'Non'] },
        { id: 'q23', type: 'text', opt: true, label: 'Si « peut-être » ou « non », pourquoi ?' }] }
    ]
  },
  student: {
    label: 'Élèves', title: 'Enquête pour les élèves', time: '5 minutes', gate: { q: 'q1', end: 'Non, jamais' }, minor: true,
    intro: ['Nous construisons eRepeat AI, une plateforme gratuite pour aider les cours de répétition. Ton répétiteur y met tes devoirs, tu t’entraînes avec des exercices corrigés et un coach qui explique, et tes parents peuvent voir ton travail. Rien ne remplace ton répétiteur.', 'Dis-nous ce qui t’aide et ce qui te gêne dans tes cours. Il n’y a pas de bonne ou de mauvaise réponse. On ne te demande pas ton nom.'],
    sections: [
      { title: 'Toi', qs: [
        { id: 'q1', type: 'one', label: 'As-tu déjà eu des cours de répétition avec un répétiteur ?', options: ['Oui, en ce moment', 'Oui, avant', 'Non, jamais'] },
        { id: 'q2', type: 'select', label: 'Dans quelle classe es-tu ?', options: ['CM1-CM2', '6e', '5e', '4e', '3e', '2nde', '1ère', 'Terminale'] },
        { id: 'q3', type: 'select', label: 'Dans quelle ville habites-tu ?', options: VILLES },
        { id: 'q4', type: 'multi', max: 3, label: 'Dans quelles matières as-tu le plus de mal ? Trois réponses au maximum.', options: MATIERES }] },
      { title: 'Tes cours de répétition', qs: [
        { id: 'q5', type: 'one', label: 'Combien de séances as-tu par semaine ?', options: ['1', '2 à 3', '4 ou plus'] },
        { id: 'q6', type: 'multi', label: 'Comment se passent les séances ? Coche ce qui est vrai pour toi.', options: ['Je comprends mieux qu’en classe', 'Le répétiteur va trop vite', 'Je n’ose pas poser mes questions', 'On fait surtout des exercices', 'On revoit surtout le cours', 'Je suis fatigué(e) à cette heure', 'Je m’ennuie', 'Ça m’aide à avoir de meilleures notes'] },
        { id: 'q7', type: 'multi', label: 'Quelles difficultés as-tu ?', options: ['Je ne comprends pas les explications', 'Je n’ai pas d’exercices entre les séances', 'J’oublie ce qu’on a vu', 'Je n’ai pas de correction expliquée', 'Le répétiteur est en retard ou absent', 'J’ai trop de travail', 'Je ne sais pas par où commencer pour réviser seul(e)', 'Il n’y a pas de calme à la maison', 'Je n’ai pas de livres ni d’anciens sujets', 'Autre'] },
        { id: 'q8', type: 'multi', label: 'Quand tu fais seul(e) un exercice et que tu bloques, que fais-tu ?', options: ['J’attends la prochaine séance', 'Je demande à un camarade', 'Je demande à un parent, un frère ou une sœur', 'Je cherche sur Internet', 'J’utilise une IA (comme ChatGPT)', 'J’abandonne'] },
        { id: 'q9', type: 'para', opt: true, label: 'Qu’est-ce qui t’aiderait le plus à mieux apprendre ?' }] },
      { title: 'Téléphone et Internet', qs: [
        { id: 'q10', type: 'one', label: 'Quel appareil utilises-tu pour étudier ?', options: ['Mon téléphone', 'Le téléphone d’un parent', 'Un ordinateur ou une tablette', 'Aucun'] },
        { id: 'q11', type: 'one', label: 'Comment te connectes-tu à Internet ?', options: ['Données mobiles seulement', 'Wi-Fi à la maison', 'Les deux', 'Rarement'] },
        { id: 'q12', type: 'one', label: 'As-tu déjà utilisé une IA pour tes devoirs ?', options: ['Oui, souvent', 'Oui, parfois', 'Non'] }] },
      { title: 'L’idée', note: 'Imagine une application gratuite où ton répétiteur met tes devoirs, où tu t’entraînes avec des exercices corrigés et un coach qui explique, et où tes parents peuvent voir ton travail.', qs: [
        { id: 'q13', type: 'grid', label: 'Pour chaque fonction, est-ce utile pour toi ?', rows: ['Exercices corrigés et expliqués', 'Un coach qui explique quand je bloque', 'Un rappel de mes devoirs', 'Réviser pour le BEPC ou le BAC', 'Écouter la page à voix haute', 'Voir mes progrès par matière'], cols: UTILE },
        { id: 'q14', type: 'one', label: 'Est-ce que ça te dérangerait que tes parents voient tes résultats ?', options: ['Non', 'Un peu', 'Oui'] },
        { id: 'q15', type: 'multi', label: 'Qu’est-ce qui te ferait arrêter de l’utiliser ?', options: ['Trop de données Internet', 'Trop compliqué', 'Des réponses fausses', 'Ennuyeux', 'Mes parents surveillent trop', 'Mon répétiteur ne l’utilise pas'] },
        { id: 'q16', type: 'one', label: 'Aimerais-tu l’essayer ?', options: ['Oui', 'Peut-être', 'Non'] },
        { id: 'q17', type: 'text', opt: true, label: 'Si « peut-être » ou « non », pourquoi ?' }] }
    ]
  },
  tutor: {
    label: 'Répétiteurs', title: 'Enquête pour les répétiteurs (enseignants)', time: '5 à 7 minutes', gate: { q: 'q1', end: 'Non, jamais' },
    intro: ['Nous construisons eRepeat AI, une plateforme gratuite qui aide le répétiteur : cours et devoirs au même endroit, élèves suivis ensemble, et parents qui peuvent vous trouver. Elle ne remplace personne : elle fait gagner du temps.', 'Avant de la lancer, nous voulons connaître vos vraies difficultés. Il n’y a pas de bonne ou de mauvaise réponse. On ne vous demande ni votre nom ni votre établissement.'],
    sections: [
      { title: 'Votre activité', qs: [
        { id: 'q1', type: 'one', label: 'Donnez-vous des cours de répétition à domicile ?', options: ['Oui, actuellement', 'Oui, par le passé', 'Non, jamais'] },
        { id: 'q2', type: 'one', label: 'Quel est votre statut ?', options: ['Enseignant en poste', 'Étudiant', 'Diplômé sans emploi fixe', 'Autre'] },
        { id: 'q3', type: 'one', label: 'Depuis combien de temps donnez-vous des cours de répétition ?', options: ['Moins d’un an', '1 à 3 ans', '4 à 10 ans', 'Plus de 10 ans'] },
        { id: 'q4', type: 'multi', label: 'Quelles matières enseignez-vous ?', options: MATIERES },
        { id: 'q5', type: 'multi', label: 'Quels niveaux ?', options: ['Primaire', 'Collège', 'Lycée'] },
        { id: 'q6', type: 'select', label: 'Dans quelle ville travaillez-vous ?', options: VILLES },
        { id: 'q7', type: 'one', label: 'Combien d’élèves suivez-vous en ce moment ?', options: ['1 à 2', '3 à 5', '6 à 10', 'Plus de 10'] },
        { id: 'q8', type: 'multi', label: 'Où donnez-vous les cours ?', options: ['Chez l’élève', 'Chez moi', 'En ligne'] }] },
      { title: 'Les difficultés', qs: [
        { id: 'q9', type: 'multi', label: 'Comment trouvez-vous vos élèves ?', options: ['Bouche-à-oreille', 'Mes élèves ou collègues', 'Groupes WhatsApp ou réseaux sociaux', 'Annonces', 'Autre'] },
        { id: 'q10', type: 'multi', label: 'Quelles difficultés rencontrez-vous ? Cochez tout ce qui vous arrive.', options: T_DIFF },
        { id: 'q11', type: 'select', label: 'Laquelle est la plus pénible ?', options: without(T_DIFF) },
        { id: 'q12', type: 'one', label: 'Combien d’heures par semaine passez-vous à préparer et corriger, en dehors des séances ?', options: ['Moins de 2 h', '2 à 5 h', '5 à 10 h', 'Plus de 10 h'] },
        { id: 'q13', type: 'multi', label: 'Comment gardez-vous la trace du travail de chaque élève ?', options: ['Cahier', 'Messages WhatsApp', 'Fichier sur téléphone ou ordinateur', 'Dans ma tête', 'Je ne garde pas de trace'] },
        { id: 'q14', type: 'multi', label: 'Comment informez-vous les parents des progrès ?', options: ['Appel', 'Message WhatsApp', 'Chaque fin de séance en personne', 'Rarement', 'Jamais'] },
        { id: 'q15', type: 'para', opt: true, label: 'Racontez en quelques lignes ce qui vous fait perdre le plus de temps ou d’argent.' }] },
      { title: 'Le numérique', qs: [
        { id: 'q16', type: 'multi', label: 'Quels appareils utilisez-vous ?', options: NUM },
        { id: 'q17', type: 'multi', label: 'Utilisez-vous déjà des outils numériques pour vos cours ?', options: ['WhatsApp', 'Documents Word ou PDF', 'Vidéos ou sites de cours', 'Une IA (comme ChatGPT)', 'Aucun'] }] },
      { title: 'L’idée', note: 'Imaginez une plateforme gratuite où vous publiez vos cours et devoirs, où l’élève s’entraîne avec une aide numérique entre vos séances, où vous suivez tous vos élèves au même endroit, et où des parents peuvent vous trouver. Elle ne remplace pas le répétiteur : elle lui fait gagner du temps.', qs: [
        { id: 'q18', type: 'grid', label: 'Pour chaque fonction, est-ce utile pour vous ?', rows: ['Publier cours et devoirs avec date limite', 'Voir ce que l’élève a fait et ses erreurs', 'Exercices corrigés pour l’élève entre les séances', 'Être trouvé par des parents dans un annuaire', 'Messagerie avec les parents', 'Recevoir des avis de parents'], cols: UTILE },
        { id: 'q19', type: 'multi', label: 'Qu’est-ce qui vous inquiéterait ?', options: ['Que l’IA me remplace', 'Que des parents me jugent par des avis', 'Que mon travail soit surveillé', 'Perdre du temps à apprendre l’outil', 'Le coût des données', 'Que des élèves se passent de moi', 'Rien de particulier'] },
        { id: 'q20', type: 'one', label: 'Pour figurer dans l’annuaire, l’équipe vérifierait votre profil (présentation, matières, diplôme déclaré). Qu’en pensez-vous ?', options: ['C’est normal et rassurant', 'Acceptable si c’est rapide', 'Je n’aime pas ça'] },
        { id: 'q21', type: 'one', label: 'Seriez-vous prêt à l’essayer gratuitement avec un de vos élèves ?', options: ['Oui, dès que possible', 'Peut-être', 'Non'] }] }
    ]
  }
};
export const SURVEY_KINDS = Object.keys(SURVEYS);
export const allQuestions = k => SURVEYS[k].sections.flatMap(s => s.qs);
