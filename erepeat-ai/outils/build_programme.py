# Génère frontend/src/lib/programme.json : programme béninois CP -> Terminale, toutes séries.
# status : "officiel" = relevé dans un document du ministère (IGP, DIP) ; "manuel" = titres des SA relevés
# dans un manuel béninois agréé ; "a_verifier" = reconstitué, à faire relire par un enseignant.
import json, sys

SOURCES = {
    "igp-maths-2526": {"titre": "Fiches de suivi de la progression 2025-2026, Mathématiques (Inspection générale pédagogique, MESTFP)", "url": "https://fr.scribd.com/document/918536496/1re-C-Fiche-de-Suivi-de-Progression-25-26", "type": "officiel"},
    "igp-maths-2425": {"titre": "Fiches de suivi de la progression 2024-2025, Mathématiques (Inspection générale pédagogique, MESTFP)", "url": "https://fr.scribd.com/document/803588745/TleA1-FICHE-DE-SUIVI-DE-PROGRESSION-2024-2025", "type": "officiel"},
    "dip-svt-td-2011": {"titre": "Guide SVT Terminale D, version révisée (Direction de l'inspection pédagogique, Porto-Novo, 2011)", "url": "https://educmaster.bj/perso/files/GP/ESG/PROGR-et-GUIDES-SVT/GUIDES/Guide-revise-TD.pdf", "type": "officiel"},
    "guide-svt-6e": {"titre": "Guide SVT 6e, planification des situations d'apprentissage (MESFTPRIJ)", "url": "https://labosciences.wordpress.com/wp-content/uploads/2018/06/guide-svt-6c3a8me.doc", "type": "officiel"},
    "guide-pct-3e": {"titre": "Guide PCT 3e révisé (août 2016)", "url": "https://labosciences.wordpress.com/wp-content/uploads/2018/06/guide_3c3a8me_rc3a9visc3a9_relu_aoc3bbt-2016.pdf", "type": "officiel"},
    "eveil-pct-3e": {"titre": "PCT 3e, Collection l'Éveil (SA au programme)", "url": "https://ledefiscad.com/pct-3eme-collection-l-eveil.html", "type": "manuel"},
    "eveil-pct-1re": {"titre": "PCT 1re C, D et E, Collection l'Éveil (SA au programme)", "url": "https://ledefiscad.com/pct-1ere-c-d-e-collection-l-eveil.html", "type": "manuel"},
    "eveil-pct-tle": {"titre": "PCT Terminales C, D et E, Collection l'Éveil (SA au programme)", "url": "https://ledefiscad.com/pct-eveil-tle-cde.html", "type": "manuel"},
    "series-bac": {"titre": "Séries du baccalauréat (décret 2002-097 ; communiqué du MESRS du 18 août 2026)", "url": "https://www.gouv.bj/doc/1035/download", "type": "officiel"},
    "reconstitue": {"titre": "Reconstitué par l'équipe eRepeat AI à partir des programmes par compétences du Bénin, à faire relire par un enseignant", "url": "", "type": "a_verifier"},
}

E = []  # entrées
def add(g, s, sa, series=None, src="reconstitue", status="a_verifier"):
    E.append({"g": g, "s": s, "series": series, "src": src, "status": status, "sa": sa})

GEN = ["A1", "A2", "B", "C", "D"]
TECH_I = ["E", "F1", "F2", "F3", "F4"]
TECH_G = ["G1", "G2", "G3"]

# ---------------- PRIMAIRE (MEMP, nouveaux programmes d'études) ----------------
# Matières : Français, Mathématiques, Éducation scientifique et technologique (n), Éducation sociale (o).
add("cp", "m", [
    ["Nombres et calcul", ["Les nombres jusqu'à 100 : lire, écrire, comparer", {"n": "Additionner", "gen": "add"}, {"n": "Soustraire", "gen": "sub"}, "Le double et la moitié"]],
    ["Espace et mesures", ["Se repérer dans l'espace", "Les formes : carré, rectangle, triangle, cercle", "Mesurer des longueurs", "La monnaie : pièces et billets en F CFA"]]])
add("cp", "f", [
    ["Communication orale", ["Se présenter et saluer", "Raconter un événement de sa vie"]],
    ["Lecture et écriture", ["Les sons et les lettres", "Lire des syllabes", "Lire des mots et de petites phrases", "Copier et écrire des mots", "Écrire une phrase simple"]]])
add("cp", "n", [["Le corps et le milieu", ["Le corps humain et les cinq sens", "L'hygiène du corps", "Les animaux de mon milieu", "Les plantes de mon milieu", "L'eau dans la vie de tous les jours"]]])
add("cp", "o", [["Vivre ensemble", ["Ma famille", "Mon école et les règles de vie", "Mon quartier, mon village", "Les jours de la semaine et les mois"]]])

add("ce1", "m", [
    ["Nombres et calcul", ["Les nombres jusqu'à 1 000", {"n": "Addition posée", "gen": "add"}, {"n": "Soustraction posée", "gen": "sub"}, {"n": "Tables de multiplication", "gen": "mul"}, "Problèmes simples de la vie courante"]],
    ["Espace et mesures", ["Lignes droites et lignes courbes", "Carré, rectangle et triangle", "Mesures de longueur (m, cm)", "Lire l'heure"]]])
add("ce1", "f", [
    ["Lecture", ["Lire un texte court", "Comprendre un texte : qui, où, quand"]],
    ["Fonctionnement de la langue", ["Le nom et l'article", "Le verbe et le sujet", "Le présent des verbes du 1er groupe", "La phrase : majuscule et point"]],
    ["Écriture", ["Dictée de mots", "Écrire deux ou trois phrases sur une image"]]])
add("ce1", "n", [["Le vivant et la matière", ["L'alimentation et l'hygiène", "Les êtres vivants et les objets", "L'eau et ses états", "Les saisons au Bénin", "Les objets techniques de la maison"]]])
add("ce1", "o", [["Histoire, géographie, civisme", ["Hier, aujourd'hui, demain", "L'école et la commune", "Les métiers de mon milieu", "Se repérer sur un plan", "Le Bénin, mon pays : drapeau et hymne"]]])

add("ce2", "m", [
    ["Nombres et calcul", ["Les nombres jusqu'à 10 000", {"n": "Multiplication posée", "gen": "mul"}, {"n": "La division simple", "gen": "div"}, "Les fractions simples (demi, tiers, quart)"]],
    ["Grandeurs et géométrie", ["Mesures de masse et de capacité", "Le périmètre", "Angle droit, carré et rectangle", "Problèmes avec la monnaie (F CFA)"]]])
add("ce2", "f", [
    ["Lecture et compréhension", ["Lire et comprendre un récit", "Le vocabulaire : synonymes et contraires"]],
    ["Fonctionnement de la langue", ["Le groupe nominal", "Passé, présent, futur", "L'accord du sujet et du verbe", "Les homophones (a/à, et/est, son/sont)"]],
    ["Production d'écrit", ["Écrire un court récit", "Écrire une lettre simple"]]])
add("ce2", "n", [["Sciences et technologie", ["L'alimentation et la santé", "Les animaux et leur milieu", "La germination des plantes", "L'air et l'eau", "Les états de la matière", "Les outils et les machines simples"]]])
add("ce2", "o", [["Histoire, géographie, civisme", ["Les repères du temps : la frise", "Le département où j'habite", "Les villes et villages du Bénin", "Les cartes et les plans", "Les droits et devoirs de l'enfant"]]])

add("cm1", "m", [
    ["Nombres et calcul", ["Les grands nombres", {"n": "Les quatre opérations", "gen": "ops"}, "La division euclidienne", "Les fractions", "Les nombres décimaux", "Proportionnalité"]],
    ["Grandeurs et géométrie", ["Aires et périmètres", "Les droites parallèles et perpendiculaires", "Les polygones", "Durées et mesures du temps"]]])
add("cm1", "f", [
    ["Lecture", ["Lire et comprendre un texte", "Le conte africain"]],
    ["Fonctionnement de la langue", ["Sujet, verbe et compléments", "Passé composé et imparfait", "Les accords dans le groupe nominal", "Les homophones grammaticaux"]],
    ["Production d'écrit", ["Écrire un récit", "Décrire une personne ou un lieu"]]])
add("cm1", "n", [["Sciences et technologie", ["La respiration", "La digestion", "Le cycle de l'eau", "Les plantes et la germination", "Les états de la matière", "L'électricité simple : la pile et l'ampoule"]]])
add("cm1", "o", [["Histoire", ["Les royaumes du Bénin précolonial (Danhomè, Porto-Novo, Nikki)", "La traite négrière"]], ["Géographie", ["Le relief et le climat du Bénin", "Les cours d'eau du Bénin", "Lire une carte"]], ["Éducation civique", ["La commune et le maire", "Le respect du bien public"]]])
add("cm1", "a", [["English (écoles qui l'enseignent)", ["Salutations et présentations", "Les nombres et les couleurs", "Ma famille et mon école"]]])

add("cm2", "m", [
    ["Nombres et calcul", ["Opérations sur les décimaux", "Les fractions", "Proportionnalité et pourcentages", "Échelles et vitesses"]],
    ["Grandeurs et géométrie", ["Aires et volumes", "Les angles et les triangles", "Le cercle", "Problèmes du CEP"]]])
add("cm2", "f", [
    ["Lecture", ["Lire et comprendre un texte", "Le texte documentaire"]],
    ["Fonctionnement de la langue", ["Conjugaison : présent, futur, passé composé, imparfait", "Les compléments du verbe", "La phrase simple et la phrase complexe", "L'accord du participe passé", "Orthographe d'usage"]],
    ["Production d'écrit", ["Rédaction : raconter", "Rédaction : décrire", "Écrire une lettre"]]])
add("cm2", "n", [["Sciences et technologie", ["Le corps humain : circulation du sang", "La reproduction des plantes", "Le paludisme et sa prévention", "La Terre et le Soleil", "Les sources d'énergie", "L'environnement et l'hygiène"]]])
add("cm2", "o", [["Histoire", ["La colonisation du Dahomey", "L'indépendance du Dahomey (1960)", "Le Bénin depuis 1990 : la démocratie"]], ["Géographie", ["Le Bénin et ses départements", "Les activités économiques du Bénin", "L'Afrique : relief et climats", "Continents et océans"]], ["Éducation civique", ["La Constitution et les institutions", "Les droits de l'homme"]]])
add("cm2", "a", [["English (écoles qui l'enseignent)", ["Phrases simples (I am, I have)", "Les jours et les mois", "Ma journée"]]])

# ---------------- COLLÈGE ----------------
# Mathématiques : relevé des fiches IGP 2025-2026 (6e, 5e, 3e) ; 4e reconstituée.
add("6e", "m", [
    ["Configurations de l'espace", ["Cube et pavé droit", "Cône de révolution", "Sphère"]],
    ["Configurations du plan", ["Droites du plan", "Segments de droites", "Cercles", "Angles", "Triangles", "Parallélogramme"]],
    ["Nombres et calcul", ["Entiers naturels", "Nombres décimaux arithmétiques", "Calcul littéral"]],
    ["Applications du plan", ["Figures symétriques par rapport à une droite", "Figures symétriques par rapport à un point", "Glissement"]],
    ["Organisation des données", ["Proportionnalité", "Statistique"]]], src="igp-maths-2526", status="officiel")
add("5e", "m", [
    ["Configurations de l'espace", ["Prisme droit", "Division dans IN", "Nombres premiers", "Puissances", "PGCD et PPCM"]],
    ["Configurations du plan", ["Distance", "Angles", "Triangles", "Cercle", "Parallélogramme et polygones particuliers", "Nombres décimaux relatifs", "Fractions"]],
    ["Applications du plan", ["Figures symétriques par rapport à une droite", "Figures symétriques par rapport à un point", "Glissement"]],
    ["Organisation des données", ["Équations", "Proportionnalité"]]], src="igp-maths-2526", status="officiel")
add("4e", "m", [
    ["Configurations de l'espace", ["Pyramide et cône", "Sections de solides"]],
    ["Configurations du plan", [{"n": "Théorème de Pythagore", "gen": "pyth"}, "Droites remarquables du triangle", "Cercle et tangente", "Vecteurs et translation"]],
    ["Nombres et calcul", ["Nombres rationnels", "Puissances", {"n": "Calcul littéral : développer et réduire", "gen": "calc"}, {"n": "Équations du premier degré", "gen": "eq"}]],
    ["Organisation des données", ["Proportionnalité et pourcentages", "Statistique"]]])
add("3e", "m", [
    ["Triangles", ["Nombres réels", "Valeur absolue", "Trigonométrie", "Propriété de Thalès et sa réciproque", "Triangles semblables", {"n": "Triangle rectangle et théorème de Pythagore", "id": "m_pyth"}, "Angles et cercles"]],
    ["Configurations de l'espace", ["Cône de révolution", "Sections planes"]],
    ["Calcul littéral", [{"n": "Calcul littéral : polynômes", "id": "m_calc"}, "Équations de droite", {"n": "Équations et inéquations", "id": "m_eq"}, "Somme de deux vecteurs", "Produit d'un vecteur par un nombre réel", "Calcul sur les coordonnées de vecteurs"]],
    ["Organisation des données", ["Applications affines", "Applications linéaires", "Statistiques"]]], src="igp-maths-2526", status="officiel")

# PCT (physique, chimie et technologie)
add("6e", "c", [
    ["La matière", ["Les états de la matière", "Masse et volume", "Mélanges et séparation (décantation, filtration)"]],
    ["Énergie et électricité", ["Le circuit électrique simple", "Sources de lumière et ombres"]],
    ["Technologie", ["Les objets techniques simples"]]])
add("5e", "c", [
    ["La matière", ["L'air et sa composition", "Les combustions", "Mesure des températures"]],
    ["Électricité et mécanique", ["Conducteurs et isolants", "Forces et mouvements simples"]],
    ["Technologie", ["Initiation au dessin technique"]]])
add("4e", "c", [
    ["La matière", ["Atomes et molécules", "Les réactions chimiques"]],
    ["Électricité", ["Tension et intensité électriques", "La résistance électrique"]],
    ["Mécanique et optique", ["Poids et masse", "Propagation et réflexion de la lumière"]]])
add("3e", "c", [
    ["Équilibre d'un solide et conversion d'énergie", ["Forces et équilibre d'un solide", "Travail et puissance mécaniques", "Énergie mécanique et conversions"]],
    ["Quelques réactions chimiques en solution aqueuse", ["Solutions aqueuses : concentration, dilution", "Acides, bases et pH", "Réaction entre un acide et une base"]],
    ["L'énergie électrique, un besoin indispensable", ["Puissance et énergie électriques", "Installation électrique domestique et sécurité"]],
    ["Fabrication d'un détecteur de courant électrique et d'un électrolyseur", ["Électroaimant", "Électrolyse"]],
    ["Combustion complète de quelques hydrocarbures et réaction de polymérisation", ["Pétrole et gaz naturel", "Combustion des alcanes", "Matières plastiques"]],
    ["L'optique au service de l'homme", ["Les lentilles", "Formation des images", "L'œil et ses défauts"]]], src="eveil-pct-3e", status="manuel")

# SVT
add("6e", "v", [
    ["Alimentation et besoins nutritionnels de l'homme", ["Les aliments et leurs constituants", "Les besoins nutritionnels", "Conservation et transformation des aliments"]],
    ["Comportements alimentaires chez les animaux", ["Régimes alimentaires des animaux", "Chaînes alimentaires"]],
    ["Diversité et unité des phénomènes respiratoires chez les êtres vivants", ["La respiration chez l'homme", "La respiration chez les animaux et les plantes"]]], src="guide-svt-6e", status="officiel")
add("5e", "v", [
    ["Nutrition des plantes vertes", ["Besoins nutritifs des plantes", "La photosynthèse (initiation)"]],
    ["Reproduction", ["Reproduction des plantes à fleurs", "Reproduction chez les animaux"]],
    ["Nutrition chez l'homme", ["La digestion", "La circulation sanguine"]]])
add("4e", "v", [
    ["Reproduction humaine", ["Puberté et organes reproducteurs", "Fécondation et grossesse"]],
    ["Relation de l'organisme avec son milieu", ["Le système nerveux", "Les organes des sens"]],
    ["Santé et environnement", ["Le paludisme et les maladies hydriques", "Le sol et l'agriculture"]]])
add("3e", "v", [
    ["Transmission des caractères héréditaires", ["Chromosomes et gènes", "Hérédité humaine"]],
    ["Défense de l'organisme", ["Immunité", "Maladies infectieuses, VIH et sida"]],
    ["La Terre et ses ressources", ["Roches et sols du Bénin", "Gestion de l'environnement"]]])

# Français collège
for g, items in {
    "6e": [["Lecture", ["Le conte", "Le récit", "La poésie"]], ["Fonctionnement de la langue", ["Nature et fonction des mots", "Le groupe nominal", "Présent, imparfait et passé simple"]], ["Expression écrite", ["Raconter une histoire", "Décrire un lieu"]]],
    "5e": [["Lecture", ["Le texte narratif", "Le texte descriptif", "La poésie"]], ["Fonctionnement de la langue", ["Les classes grammaticales", "Les fonctions dans la phrase", "Les temps du passé"]], ["Expression écrite", ["Le portrait", "La lettre"]]],
    "4e": [["Lecture", ["Le texte argumentatif", "Le théâtre", "La nouvelle"]], ["Fonctionnement de la langue", ["Les propositions subordonnées", "Subjonctif et conditionnel", "Le discours rapporté"]], ["Expression écrite", ["Donner son avis et le justifier", "Le dialogue"]]],
    "3e": [["Lecture", ["Le texte argumentatif", "Le roman africain"]], ["Fonctionnement de la langue", [{"n": "Figures de style", "id": "f_fig"}, {"n": "Conjugaison", "id": "f_conj"}, "La phrase complexe"]], ["Expression écrite", ["Le résumé de texte", "La rédaction argumentative (BEPC)"]]],
}.items():
    add(g, "f", items)

# Anglais collège
for g, items in {
    "6e": [["Communication", ["Greetings and introductions", "Numbers, days and months", "The family", "The classroom"]], ["Grammar", ["To be and to have", "The simple present"]]],
    "5e": [["Communication", ["Describing people and places", "Daily routine", "At the market"]], ["Grammar", ["Present simple and present continuous", "Regular verbs in the past", "Prepositions of place"]]],
    "4e": [["Communication", ["Health and hygiene", "Holidays and festivals in Benin"]], ["Grammar", ["Past simple and past continuous", "The future (will, going to)", "Comparatives and superlatives", "Modal verbs"]]],
    "3e": [["Communication", ["Reading comprehension", "Writing a letter or an essay"]], ["Grammar", ["The present perfect", "Conditional sentences", "The passive voice", "Reported speech"]]],
}.items():
    add(g, "a", items)

# Histoire-Géographie collège
for g, items in {
    "6e": [["Histoire", ["Les sources de l'histoire", "La préhistoire", "L'Égypte ancienne"]], ["Géographie", ["La Terre dans le système solaire", "Cartes et orientation", "Le relief et le climat du Bénin"]]],
    "5e": [["Histoire", ["Les empires du Soudan occidental (Ghana, Mali, Songhaï)", "Les royaumes du Bénin précolonial"]], ["Géographie", ["Les grands climats et les milieux naturels", "La population mondiale"]]],
    "4e": [["Histoire", ["La traite négrière", "Les grandes découvertes", "Les révolutions du XVIIIe siècle"]], ["Géographie", ["Les ressources et activités économiques de l'Afrique", "Transports et échanges dans le monde"]]],
    "3e": [["Histoire", ["La Première Guerre mondiale", "La Seconde Guerre mondiale", "La décolonisation et les indépendances", "Le Bénin depuis l'indépendance"]], ["Géographie", ["La géographie du Bénin", "La CEDEAO et l'Union africaine"]]],
}.items():
    add(g, "h", items)

# ---------------- LYCÉE ----------------
# Mathématiques (fiches IGP)
add("2nde", "m", [
    ["Configurations de l'espace", ["Représentation dans le plan d'objets de l'espace", "Positions relatives de droites et de plans", "Étude du parallélisme de droites et plans", "La sphère"]],
    ["Organisation des données", ["Calculs dans IR", "Généralités sur les fonctions", "Applications", "Étude de quelques fonctions", "Équations et inéquations dans IR", "Polynômes et fractions rationnelles", "Statistique"]],
    ["Lieux géométriques dans le plan", ["Vecteurs du plan", "Droites dans le plan", "Homothétie", "Symétries et translation", "Angles inscrits", "Angles orientés", "Trigonométrie", "Produit scalaire dans le plan", "Rotation", "Équation cartésienne d'un cercle"]]],
    series=["C", "D", "E", "F1", "F2", "F3", "F4"], src="igp-maths-2526", status="officiel")
add("2nde", "m", [
    ["Organisation des données", ["Proportionnalité", "Fonction numérique d'une variable réelle : généralités", "Notion de suites numériques", "Dénombrement"]],
    ["Nombres et équations", ["Nombres réels et calculs dans IR", "Équations et inéquations du premier degré", "Systèmes d'équations linéaires dans IR × IR", "Étude et représentation graphique de fonctions"]]],
    series=["A1", "A2", "B", "G1", "G2", "G3"], src="igp-maths-2526", status="officiel")
add("1re", "m", [
    ["Configurations de l'espace", ["Droites et plans orthogonaux", "Projections orthogonales", "Vecteurs de l'espace", "Produit scalaire dans l'espace", "Géométrie analytique de l'espace"]],
    ["Organisation des données", ["Équations et inéquations dans IR", "Statistique", "Dénombrement", "Fonctions et applications", "Limites et continuité", "Dérivation", "Primitives", "Suites numériques"]],
    ["Lieux géométriques dans le plan", ["Angles orientés et angles associés", "Formules d'addition et de transformation", "Fonctions circulaires", "Équations et inéquations trigonométriques", "Barycentre", "Orthogonalité, droite et cercle dans le plan", "Transformations du plan et isométries"]]],
    series=["C", "E"], src="igp-maths-2526", status="officiel")
add("1re", "m", [
    ["Configurations de l'espace", ["Droites et plans orthogonaux", "Projections orthogonales", "Vecteurs de l'espace"]],
    ["Organisation des données", ["Équations et inéquations dans IR", "Systèmes linéaires", "Statistique", "Dénombrement", "Fonctions numériques d'une variable réelle", "Limites et continuité", "Dérivation", "Primitives", "Suites numériques"]],
    ["Lieux géométriques dans le plan", ["Angles orientés et angles associés", "Formules d'addition et de transformation", "Équations et inéquations trigonométriques", "Barycentre", "Transformations du plan et isométries"]]],
    series=["D", "F1", "F2", "F3", "F4"], src="igp-maths-2526", status="officiel")
add("1re", "m", [
    ["Organisation des données", ["Équations du second degré", "Somme et produit des racines", "Équations et inéquations bicarrées", "Inéquations du second degré", "Systèmes d'équations et d'inéquations linéaires", "Suites arithmétiques", "Suites géométriques", "Statistique", "Dénombrement"]],
    ["Fonctions", ["Fonctions numériques d'une variable réelle", "Limite et continuité", "Dérivation", "Étude de fonctions polynômes", "Étude de fonctions homographiques"]]],
    series=["A1", "A2", "B"], src="igp-maths-2526", status="officiel")
add("tle", "m", [
    ["Configurations de l'espace", ["Calcul vectoriel dans l'espace", "Applications de l'espace"]],
    ["Organisation des données", ["Systèmes d'équations linéaires", "Arithmétique", "Nombres complexes", "Limites et continuité", "Dérivation et étude de fonctions", "Compléments sur les primitives", "Fonction logarithme népérien", "Fonction exponentielle", "Fonctions exponentielles et puissances", "Calcul intégral", "Équations différentielles linéaires", "Probabilités", "Suites numériques"]],
    ["Lieux géométriques dans le plan", ["Isométries du plan", "Applications affines", "Similitudes", "Coniques"]]],
    series=["C", "E"], src="igp-maths-2526", status="officiel")
add("tle", "m", [
    ["Organisation des données", ["Nombres complexes", "Limites et continuité", "Dérivation et étude de fonctions", "Fonction logarithme népérien", "Fonction exponentielle", "Calcul intégral", "Équations différentielles", "Suites numériques", "Probabilités", "Statistique à deux variables"]],
    ["Géométrie", ["Géométrie dans l'espace", "Transformations du plan"]]],
    series=["D", "F1", "F2", "F3", "F4"])
add("tle", "m", [
    ["Fonctions", ["Généralités sur les fonctions", "Limite et continuité", "Dérivation", "Fonctions polynômes", "Fonctions homographiques", "Problèmes conduisant à l'étude d'une fonction"]],
    ["Organisation des données", ["Entiers naturels", "Équations, inéquations et systèmes", "Suites numériques", "Probabilités"]]],
    series=["A1"], src="igp-maths-2425", status="officiel")
add("tle", "m", [
    ["Fonctions", ["Étude de fonctions", "Logarithme et exponentielle", "Problèmes économiques conduisant à une fonction"]],
    ["Organisation des données", ["Suites arithmétiques et géométriques", "Statistique à deux variables", "Probabilités", "Pourcentages et intérêts"]]],
    series=["A2", "B"])
add("tle", "m", [
    ["Mathématiques générales et appliquées", ["Fonctions et graphiques", "Suites et intérêts composés", "Mathématiques financières : annuités, emprunts", "Statistique", "Probabilités"]]],
    series=TECH_G)

# PCT lycée
add("2nde", "c", [
    ["Mouvement et forces", ["Mouvement d'un point : repère, vitesse", "Les forces et l'équilibre"]],
    ["Structure de la matière", ["L'atome et la classification périodique", "Les liaisons chimiques", "La mole et la quantité de matière", "Les solutions"]],
    ["Électricité", ["Dipôles et loi d'Ohm", "Puissance et énergie électriques"]]],
    series=["C", "D"] + TECH_I)
add("1re", "c", [
    ["L'énergie mécanique au service du développement", ["Travail et puissance d'une force", "Énergie cinétique", "Énergie potentielle et énergie mécanique"]],
    ["Étude de quelques composés organiques et leurs propriétés", ["Alcanes, alcènes et alcynes", "Composés aromatiques", "Alcools"]],
    ["Réalisation d'une source de tension électrique", ["Générateurs et récepteurs", "Condensateurs", "Amplificateur opérationnel"]],
    ["Réactions d'oxydoréduction", ["Oxydants et réducteurs", "Piles et électrolyse"]],
    ["Température et chaleur", ["Température et dilatation", "Quantité de chaleur et calorimétrie"]],
    ["Vibrations, propagation et interférences", ["Phénomènes vibratoires", "Propagation des ondes", "Interférences"]]],
    series=["C", "D", "E"], src="eveil-pct-1re", status="manuel")
add("tle", "c", [
    ["Champs de forces et interactions", ["Lois de Newton", "Mouvement dans le champ de pesanteur", "Mouvement d'une particule chargée dans un champ électrique ou magnétique", "Satellites et gravitation", "Induction électromagnétique"]],
    ["Chimie des solutions aqueuses", ["pH, acides et bases forts et faibles", "Dosages acido-basiques", "Solutions tampons", "Cinétique chimique"]],
    ["Les oscillations mécaniques et électriques", ["Pendule élastique et pendule simple", "Circuits LC et RLC", "Oscillations forcées"]],
    ["Chimie organique", ["Alcools, aldéhydes et cétones", "Acides carboxyliques et esters", "Amines et acides α-aminés"]],
    ["L'optique", ["Nature ondulatoire de la lumière", "Interférences lumineuses", "Effet photoélectrique"]],
    ["Physique atomique et nucléaire", ["Niveaux d'énergie de l'atome", "Radioactivité", "Fission et fusion"]]],
    series=["C", "D", "E"], src="eveil-pct-tle", status="manuel")

# SVT lycée
add("2nde", "v", [
    ["La cellule", ["Organisation de la cellule", "Diversité des cellules"]],
    ["Nutrition et santé", ["Digestion et absorption", "Équilibre alimentaire"]],
    ["Reproduction", ["Reproduction sexuée", "Reproduction asexuée"]],
    ["La Terre et l'environnement", ["Les écosystèmes", "Structure du globe terrestre"]]],
    series=["A1", "A2", "B", "C", "D"])
add("1re", "v", [
    ["Communication dans l'organisme", ["Le système nerveux", "Le muscle et le mouvement"]],
    ["Énergie et vie", ["Respiration cellulaire et fermentation", "La photosynthèse"]],
    ["Géologie", ["Tectonique des plaques", "Roches et cycle des roches"]]],
    series=["C", "D"])
add("tle", "v", [
    ["L'information génétique : nature, localisation et mécanisme de transmission", ["ADN, gène, locus et allèles", "Transcription, traduction et code génétique", "Mitose et réplication de l'ADN", "Méiose, fécondation et brassage génétique", "Génétique humaine et caryotypes"]],
    ["La sauvegarde de l'intégrité de l'organisme par les réactions immunitaires", ["Le soi et le non-soi", "Réponses immunitaires", "Le VIH et le sida"]],
    ["La transmission des messages dans l'organisme", ["Message nerveux", "Message hormonal et régulations"]],
    ["La reproduction humaine : contraception et procréation", ["Régulation hormonale de la reproduction", "Contraception et procréation médicalement assistée"]]],
    series=["D"], src="dip-svt-td-2011", status="officiel")
add("tle", "v", [
    ["L'information génétique", ["ADN et expression des gènes", "Méiose et brassage génétique"]],
    ["Immunité et communication", ["Réponses immunitaires", "Message nerveux et hormonal"]]],
    series=["C"])

# Français lycée (toutes séries)
add("2nde", "f", [["Lecture méthodique et littérature", ["Le roman et le texte narratif", "Le théâtre", "La poésie"]], ["Méthodes", ["L'étude de texte", "Le résumé de texte", "Initiation à la dissertation"]], ["Langue", ["La phrase complexe", "Les registres et figures de style"]]])
add("1re", f"f", [["Littérature", ["Le roman africain et français", "Le théâtre", "La poésie", "L'argumentation"]], ["Méthodes", ["Le commentaire de texte", "La dissertation", "Le résumé et la discussion"]]])
add("tle", "f", [["Littérature", ["Les œuvres au programme", "Le roman africain", "La poésie"]], ["Méthodes du baccalauréat", ["Le commentaire composé", "La dissertation littéraire", "Le résumé et la discussion"]]])

# Anglais lycée
add("2nde", "a", [["Themes", ["Education and youth", "Health", "Environment"]], ["Skills", ["Reading comprehension", "Writing a short essay", "Tenses review"]]])
add("1re", "a", [["Themes", ["Culture and traditions", "Work and jobs", "Technology"]], ["Skills", ["Reading comprehension", "Essay writing", "Reported speech and passive voice"]]])
add("tle", "a", [["Themes", ["Democracy and human rights", "Development and globalisation", "Science and technology"]], ["Skills", ["Reading comprehension (bac)", "Essay writing (bac)", "Grammar review"]]])

# Histoire-Géographie lycée
HG = GEN + TECH_G
add("2nde", "h", [["Histoire", ["L'Afrique précoloniale", "Les grandes découvertes et la traite", "La révolution industrielle"]], ["Géographie", ["La population mondiale", "Les grands ensembles géographiques", "Ressources et développement"]]], series=HG)
add("1re", "h", [["Histoire", ["La colonisation de l'Afrique", "La Première Guerre mondiale", "La crise de 1929 et les totalitarismes", "La Seconde Guerre mondiale"]], ["Géographie", ["L'Afrique de l'Ouest", "Le développement et ses inégalités"]]], series=HG)
add("tle", "h", [["Histoire", ["Le monde depuis 1945 et la guerre froide", "La décolonisation et les indépendances africaines", "Le Bénin de 1960 à la Conférence nationale de 1990", "La démocratie au Bénin depuis 1990"]], ["Géographie", ["La mondialisation", "Les grandes puissances économiques", "CEDEAO, UEMOA et Union africaine", "Le développement durable"]]], series=HG)

# Philosophie (Terminale, toutes séries)
add("tle", "p", [["L'homme et la culture", ["La conscience", "Le langage", "L'art", "Le travail"]], ["La connaissance", ["La vérité", "La science"]], ["L'action", ["La liberté", "L'État et la justice", "La morale"]]])

# Économie (série B ; G pour la gestion)
add("2nde", "e", [["Initiation à l'économie", ["Besoins et biens économiques", "Les agents économiques", "La production"]]], series=["B"])
add("1re", "e", [["Économie générale", ["Besoins, biens et production", "La consommation", "Les revenus", "La monnaie", "Les entreprises"]]], series=["B"] + TECH_G)
add("tle", "e", [["Économie générale", ["Le marché et les prix", "La croissance économique", "Le commerce international", "Les banques et le crédit", "L'État et l'économie", "Le développement"]]], series=["B"] + TECH_G)

# Enseignements de spécialité des séries techniques (t)
SPEC = {
    "E": [["Sciences et techniques industrielles", ["Dessin technique et construction mécanique", "Résistance des matériaux", "Automatismes", "Électricité industrielle"]]],
    "F1": [["Construction mécanique", ["Dessin industriel", "Technologie de fabrication", "Résistance des matériaux", "Mécanique appliquée"]]],
    "F2": [["Électronique", ["Électronique analogique", "Logique combinatoire et séquentielle", "Mesures électroniques", "Télécommunications"]]],
    "F3": [["Électrotechnique", ["Circuits en courant alternatif", "Transformateurs et machines électriques", "Installations électriques", "Schémas et normes"]]],
    "F4": [["Génie civil", ["Dessin du bâtiment", "Topographie", "Résistance des matériaux", "Béton armé", "Matériaux de construction"]]],
    "G1": [["Techniques administratives", ["Secrétariat et bureautique", "Communication professionnelle", "Organisation administrative", "Droit"]]],
    "G2": [["Techniques quantitatives de gestion", ["Comptabilité générale", "Comptabilité analytique", "Mathématiques financières", "Droit et économie d'entreprise"]]],
    "G3": [["Techniques commerciales", ["Marketing", "Vente et négociation", "Gestion commerciale", "Droit commercial"]]],
}
for ser, sa in SPEC.items():
    for g in ["2nde", "1re", "tle"]:
        add(g, "t", sa, series=[ser])

SERIES = [
    {"id": "A1", "name": "Lettres et langues", "type": "general"},
    {"id": "A2", "name": "Lettres et sciences humaines", "type": "general"},
    {"id": "B", "name": "Sciences économiques et sociales", "type": "general"},
    {"id": "C", "name": "Mathématiques et sciences physiques", "type": "general"},
    {"id": "D", "name": "Sciences de la vie et de la terre", "type": "general"},
    {"id": "E", "name": "Mathématiques et techniques", "type": "technique"},
    {"id": "EA", "name": "Série technique EA", "type": "technique"},
    {"id": "F1", "name": "Construction mécanique", "type": "technique"},
    {"id": "F2", "name": "Électronique", "type": "technique"},
    {"id": "F3", "name": "Électrotechnique", "type": "technique"},
    {"id": "F4", "name": "Génie civil", "type": "technique"},
    {"id": "G1", "name": "Techniques administratives", "type": "technique"},
    {"id": "G2", "name": "Techniques quantitatives de gestion", "type": "technique"},
    {"id": "G3", "name": "Techniques commerciales", "type": "technique"},
]
SUBJECTS = {"m": "Mathématiques", "f": "Français", "a": "Anglais", "h": "Histoire-Géographie", "c": "Physique-Chimie", "v": "SVT", "p": "Philosophie", "e": "Économie", "n": "Éducation scientifique et technologique", "o": "Éducation sociale", "t": "Enseignements techniques"}

out = {"version": "2026-12-13", "note": "Programme béninois du CP à la Terminale, toutes séries. Chaque entrée indique sa source et son niveau de vérification : officiel, manuel ou a_verifier.", "subjects": SUBJECTS, "series": SERIES, "sources": SOURCES, "entries": E}
json.dump(out, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
st = {}
for e in E: st[e["status"]] = st.get(e["status"], 0) + 1
print(len(E), "entrées", st, sum(len(x[1]) for e in E for x in e["sa"]), "notions")
