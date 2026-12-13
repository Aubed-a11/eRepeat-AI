'use strict';
/*
 * Base de connaissances d'eRepeat AI : notes de référence (formules, méthodes, faits) par matière et par classe.
 *
 * Ce que c'est, honnêtement : le modèle Claude n'est pas ré-entraîné. On lui fournit, à chaque demande, les notes
 * pertinentes (récupération par mots-clés) afin qu'il vérifie ses calculs et reste dans le programme.
 * Les notes ci-dessous sont rédigées avec nos propres mots à partir de connaissances scolaires courantes
 * (mathématiques, physique-chimie, SVT, langues). Rien n'est copié depuis un site.
 *
 * Pour l'agrandir : déposer des fichiers .json dans le dossier KNOWLEDGE_DIR (par défaut data/knowledge), chacun
 * contenant un tableau de notes { id, subjects, from, to, keys, text }. Seules des sources dont la licence
 * le permet doivent y être reprises (voir SOURCES), et le texte doit rester reformulé et court.
 */
const fs = require('fs');
const path = require('path');

const ORDER = ['cp', 'ce1', 'ce2', 'cm1', 'cm2', '6e', '5e', '4e', '3e', '2nde', '1re', 'tle'];
const M = 'maths', P = 'pc', S = 'svt', F = 'fr', E = 'en', PH = 'philo', EC = 'eco';

/* [id, matières, classe de début, classe de fin, mots-clés, note] */
const BUILTIN = [
  ['m-fractions', [M], 'cm1', '4e', ['fraction', 'numerateur', 'denominateur', 'simplifier', 'pgcd', 'quotient'],
    'Fractions : pour additionner ou soustraire, mettre au même dénominateur (a/b + c/b = (a+c)/b). Multiplier : numérateur×numérateur, dénominateur×dénominateur. Diviser par une fraction = multiplier par son inverse. Simplifier = diviser en haut et en bas par le même nombre (le PGCD donne la forme irréductible). Comparer : même dénominateur, ou écriture décimale.'],
  ['m-prop', [M], 'cm2', '3e', ['proportionnalite', 'pourcentage', 'prix', 'remise', 'reduction', 'augmentation', 'vitesse', 'echelle', 'produit en croix', 'taux'],
    'Proportionnalité : deux grandeurs sont proportionnelles si on passe de l’une à l’autre en multipliant par un même coefficient. Produit en croix : a/b = c/d donne a×d = b×c. Pourcentage : p % de x = x×p/100. Augmentation de p % : multiplier par 1 + p/100 ; baisse de p % : multiplier par 1 − p/100. Vitesse v = d/t ; pour passer de km/h à m/s, diviser par 3,6.'],
  ['m-equation1', [M], '5e', '2nde', ['equation', 'inconnue', 'inequation', 'resoudre', 'premier degre', 'systeme'],
    'Équation du premier degré : faire les mêmes opérations des deux côtés pour isoler x (ax + b = c donne x = (c − b)/a, avec a ≠ 0), puis vérifier en remplaçant. Inéquation : même méthode, mais le sens de l’inégalité change quand on multiplie ou divise par un nombre négatif. Système de deux équations : substitution ou combinaison linéaire.'],
  ['m-calcul-litteral', [M], '4e', '2nde', ['developper', 'factoriser', 'identite', 'remarquable', 'litteral', 'carre'],
    'Calcul littéral : k(a + b) = ka + kb. Identités remarquables : (a + b)² = a² + 2ab + b² ; (a − b)² = a² − 2ab + b² ; a² − b² = (a − b)(a + b). Factoriser = chercher un facteur commun ou reconnaître une identité. Erreur fréquente : (a + b)² n’est pas a² + b².'],
  ['m-puissances', [M], '4e', '2nde', ['puissance', 'racine', 'exposant', 'notation scientifique', 'carre', 'radical'],
    'Puissances : aᵐ × aⁿ = aᵐ⁺ⁿ ; aᵐ / aⁿ = aᵐ⁻ⁿ ; (aᵐ)ⁿ = aᵐⁿ ; a⁰ = 1 ; a⁻ⁿ = 1/aⁿ ; (ab)ⁿ = aⁿbⁿ. Racines : √(ab) = √a × √b ; √(a/b) = √a/√b ; √(a²) = |a|. Notation scientifique : a × 10ⁿ avec 1 ≤ a < 10.'],
  ['m-arith', [M], 'cm1', '3e', ['diviseur', 'multiple', 'premier', 'division euclidienne', 'divisibilite', 'ppcm', 'pgcd', 'reste'],
    'Arithmétique : division euclidienne a = bq + r avec 0 ≤ r < b. Critères : divisible par 2 (dernier chiffre pair), 3 (somme des chiffres divisible par 3), 5 (finit par 0 ou 5), 9 (somme des chiffres divisible par 9), 10 (finit par 0). PGCD : plus grand diviseur commun (algorithme d’Euclide) ; PPCM : plus petit multiple commun. Nombre premier : exactement deux diviseurs (1 et lui-même) ; 1 n’est pas premier.'],
  ['m-pythagore', [M], '4e', '3e', ['pythagore', 'triangle rectangle', 'hypotenuse', 'thales', 'trigonometrie', 'cosinus', 'sinus', 'tangente', 'parallele'],
    'Triangle rectangle : Pythagore a² + b² = c² (c hypoténuse) ; sa réciproque sert à prouver qu’un triangle est rectangle. Trigonométrie : cos = côté adjacent / hypoténuse ; sin = côté opposé / hypoténuse ; tan = opposé / adjacent. Thalès (droites parallèles) : AM/AB = AN/AC = MN/BC ; la réciproque sert à prouver que deux droites sont parallèles.'],
  ['m-mesures', [M], 'cm1', '3e', ['aire', 'perimetre', 'volume', 'cercle', 'disque', 'cylindre', 'cube', 'pave', 'sphere', 'cone', 'surface', 'unite'],
    'Aires : rectangle L×l ; triangle b×h/2 ; trapèze (B+b)×h/2 ; disque πr². Périmètre du cercle 2πr. Volumes : cube a³ ; pavé L×l×h ; prisme et cylindre aire de base × hauteur (cylindre πr²h) ; cône et pyramide un tiers de aire de base × hauteur ; sphère 4/3 πr³. Conversions : 1 m² = 100 dm² ; 1 m³ = 1000 L ; 1 dm³ = 1 L.'],
  ['m-stats', [M], 'cm2', 'tle', ['moyenne', 'mediane', 'mode', 'etendue', 'frequence', 'effectif', 'quartile', 'statistique', 'ecart', 'variance'],
    'Statistiques : moyenne = somme des valeurs / effectif total (pondérée par les effectifs). Médiane : valeur qui partage la série ordonnée en deux moitiés. Mode : valeur d’effectif le plus grand. Étendue = max − min. Fréquence = effectif / effectif total (somme = 1 ou 100 %). Écart type σ = racine de la variance ; variance = moyenne des carrés moins carré de la moyenne.'],
  ['m-proba', [M], '4e', 'tle', ['probabilite', 'evenement', 'hasard', 'tirage', 'urne', 'independant', 'conditionnelle'],
    'Probabilités : P(A) = nombre de cas favorables / nombre de cas possibles (cas équiprobables), avec 0 ≤ P ≤ 1. Événement contraire : P(Ā) = 1 − P(A). P(A ∪ B) = P(A) + P(B) − P(A ∩ B). Indépendants : P(A ∩ B) = P(A)×P(B). Conditionnelle : P(A|B) = P(A ∩ B)/P(B). Arbre pondéré : on multiplie le long d’une branche, on additionne les branches.'],
  ['m-denombrement', [M], '1re', 'tle', ['denombrement', 'arrangement', 'combinaison', 'factorielle', 'permutation', 'binome'],
    'Dénombrement : n! = n×(n−1)×…×1 ; permutations de n objets : n! ; arrangements (ordre compte) A(n,p) = n!/(n−p)! ; combinaisons (ordre ne compte pas) C(n,p) = n!/(p!(n−p)!) ; C(n,p) = C(n,n−p). Binôme : (a+b)ⁿ = somme de C(n,k) aⁿ⁻ᵏ bᵏ.'],
  ['m-fonctions', [M], '3e', '2nde', ['fonction', 'affine', 'lineaire', 'droite', 'coefficient directeur', 'graphique', 'image', 'antecedent', 'pente'],
    'Fonctions : f(x) = ax est linéaire (proportionnalité) ; f(x) = ax + b est affine, sa représentation est une droite de coefficient directeur a (pente) et d’ordonnée à l’origine b. Coefficient directeur entre A et B : a = (yB − yA)/(xB − xA). Image de x : f(x) ; antécédent de y : résoudre f(x) = y.'],
  ['m-second-degre', [M], '1re', 'tle', ['second degre', 'trinome', 'discriminant', 'racine', 'parabole', 'ax2', 'delta', 'quadratique'],
    'Second degré ax² + bx + c = 0 (a ≠ 0) : Δ = b² − 4ac. Si Δ > 0, deux solutions (−b ± √Δ)/(2a) ; si Δ = 0, une solution −b/(2a) ; si Δ < 0, aucune solution réelle. Somme des racines −b/a, produit c/a. Le trinôme a le signe de a à l’extérieur des racines et le signe contraire entre elles. Sommet de la parabole : x = −b/(2a).'],
  ['m-geometrie-analytique', [M], '3e', 'tle', ['vecteur', 'repere', 'milieu', 'distance', 'colineaire', 'equation de droite', 'coordonnees', 'barycentre'],
    'Géométrie analytique : AB = √((xB − xA)² + (yB − yA)²) ; milieu de [AB] : ((xA + xB)/2 ; (yA + yB)/2) ; vecteur AB = (xB − xA ; yB − yA). Deux vecteurs (x ; y) et (x’ ; y’) sont colinéaires si xy’ − x’y = 0. Équation de droite : y = mx + p, ou ax + by + c = 0 de vecteur directeur (−b ; a).'],
  ['m-trigo', [M], '2nde', 'tle', ['cercle trigonometrique', 'radian', 'cos', 'sin', 'tan', 'angle', 'trigonometrie'],
    'Trigonométrie : cos²x + sin²x = 1 ; tan x = sin x / cos x. π rad = 180°. Valeurs usuelles : cos et sin de 0, π/6, π/4, π/3, π/2 valent (1 ; 0), (√3/2 ; 1/2), (√2/2 ; √2/2), (1/2 ; √3/2), (0 ; 1). cos(a+b) = cos a cos b − sin a sin b ; sin(a+b) = sin a cos b + cos a sin b ; cos 2a = 2cos²a − 1.'],
  ['m-suites', [M], '1re', 'tle', ['suite', 'arithmetique', 'geometrique', 'raison', 'terme general', 'recurrence', 'convergence'],
    'Suites : arithmétique uₙ = u₀ + nr, somme des n premiers termes = n×(premier + dernier)/2. Géométrique uₙ = u₀ qⁿ, somme u₀(1 − qⁿ)/(1 − q) si q ≠ 1. Une suite géométrique converge vers 0 si |q| < 1. Raisonnement par récurrence : initialisation, hérédité, conclusion.'],
  ['m-derivation', [M], '1re', 'tle', ['derive', 'derivation', 'tangente', 'variation', 'extremum', 'maximum', 'minimum', 'f prime'],
    'Dérivées : (xⁿ)’ = nxⁿ⁻¹ ; (u + v)’ = u’ + v’ ; (uv)’ = u’v + uv’ ; (u/v)’ = (u’v − uv’)/v² ; (eˣ)’ = eˣ ; (ln x)’ = 1/x ; (sin x)’ = cos x ; (cos x)’ = −sin x ; (u(ax+b))’ = a u’(ax+b). Tangente en a : y = f’(a)(x − a) + f(a). Si f’ > 0 sur un intervalle, f est croissante ; si f’ < 0, décroissante ; un extremum local apparaît quand f’ s’annule en changeant de signe.'],
  ['m-limites', [M], 'tle', 'tle', ['limite', 'asymptote', 'continuite', 'infini', 'croissance comparee', 'forme indeterminee', 'theoreme des valeurs intermediaires'],
    'Limites : formes indéterminées ∞ − ∞, 0×∞, ∞/∞, 0/0 (factoriser, multiplier par la quantité conjuguée, mettre le terme dominant en facteur). Croissances comparées : eˣ/xⁿ tend vers +∞ ; ln x / x tend vers 0 quand x tend vers +∞ ; x ln x tend vers 0 en 0⁺. Asymptote verticale x = a si la limite en a est infinie ; horizontale y = l si la limite en l’infini est l. Théorème des valeurs intermédiaires : f continue sur [a ; b], k entre f(a) et f(b), alors f(x) = k a au moins une solution.'],
  ['m-exp-ln', [M], 'tle', 'tle', ['logarithme', 'exponentielle', 'ln', 'exp', 'e^x'],
    'Logarithme et exponentielle : ln(ab) = ln a + ln b ; ln(a/b) = ln a − ln b ; ln(aⁿ) = n ln a ; ln est définie pour x > 0 ; ln(eˣ) = x ; e^(a+b) = eᵃ eᵇ ; eˣ > 0 pour tout x ; ln x = y équivaut à x = eʸ.'],
  ['m-integrales', [M], 'tle', 'tle', ['integrale', 'primitive', 'aire sous la courbe', 'integration'],
    'Primitives : ∫xⁿ dx = xⁿ⁺¹/(n+1) + C (n ≠ −1) ; ∫(1/x) dx = ln|x| + C ; ∫eˣ dx = eˣ + C. Intégrale : ∫ₐᵇ f = F(b) − F(a) avec F primitive de f. Pour f ≥ 0 sur [a ; b], l’intégrale est l’aire entre la courbe et l’axe des abscisses. Intégration par parties : ∫u’v = [uv] − ∫uv’.'],
  ['m-complexes', [M], 'tle', 'tle', ['complexe', 'module', 'argument', 'conjugue', 'partie imaginaire', 'i2'],
    'Nombres complexes : i² = −1 ; z = a + ib ; conjugué z̄ = a − ib ; module |z| = √(a² + b²) ; z z̄ = |z|². Forme trigonométrique z = r(cos θ + i sin θ) avec r = |z| et θ argument. Produit : on multiplie les modules et on additionne les arguments. Équation az² + bz + c = 0 avec Δ < 0 : z = (−b ± i√(−Δ))/(2a).'],

  ['p-mouvement', [P], '4e', 'tle', ['vitesse', 'mouvement', 'acceleration', 'mrua', 'mru', 'trajectoire', 'distance', 'duree'],
    'Mouvement : vitesse moyenne v = d/t ; 1 m/s = 3,6 km/h. Mouvement rectiligne uniformément varié : v = v₀ + at ; x = x₀ + v₀t + ½at² ; v² − v₀² = 2a(x − x₀). Chute libre sans frottement : a = g ≈ 9,8 m/s² (souvent arrondi à 10 dans les exercices).'],
  ['p-forces', [P], '3e', 'tle', ['force', 'poids', 'masse', 'newton', 'gravite', 'principe', 'inertie', 'action reaction', 'dynamometre'],
    'Forces : le poids P = mg (P en newtons, m en kg, g ≈ 9,8 N/kg) ; la masse (kg) ne change pas avec le lieu, le poids oui. Deuxième loi de Newton : la somme des forces = m × a. Principe d’inertie : si la somme des forces est nulle, le mouvement du centre d’inertie est rectiligne uniforme (ou au repos). Action-réaction : A exerce sur B une force opposée à celle de B sur A.'],
  ['p-electricite', [P], '4e', 'tle', ['circuit', 'tension', 'intensite', 'resistance', 'ohm', 'serie', 'derivation', 'puissance', 'energie electrique', 'courant', 'volt', 'ampere', 'kwh'],
    'Électricité : loi d’Ohm U = R×I (U en volts, I en ampères, R en ohms). Série : même intensité, tensions qui s’additionnent, R = R₁ + R₂. Dérivation : même tension, intensités qui s’additionnent, 1/R = 1/R₁ + 1/R₂. Puissance P = U×I ; énergie E = P×t (en kWh : puissance en kW, durée en heures). Effet Joule Q = R I² t. Loi des nœuds : somme des courants entrants = somme des sortants.'],
  ['p-energie', [P], '3e', 'tle', ['energie', 'cinetique', 'potentielle', 'travail', 'puissance', 'conservation', 'joule', 'watt'],
    'Énergie : énergie cinétique Ec = ½mv² ; énergie potentielle de pesanteur Ep = mgh ; en l’absence de frottements, Ec + Ep se conserve. Travail d’une force constante W = F×d×cos α ; puissance P = W/t (watts). Rendement = énergie utile / énergie reçue (toujours inférieur à 1).'],
  ['p-optique', [P], '4e', 'tle', ['lumiere', 'reflexion', 'refraction', 'lentille', 'miroir', 'prisme', 'image', 'optique', 'foyer'],
    'Optique : la lumière se propage en ligne droite ; célérité dans le vide c ≈ 3×10⁸ m/s. Réflexion : angle d’incidence = angle de réflexion. Réfraction : n₁ sin i₁ = n₂ sin i₂. Lentille mince convergente : 1/OA’ − 1/OA = 1/f’ (mesures algébriques) ; grandissement γ = OA’/OA.'],
  ['p-ondes', [P], '2nde', 'tle', ['onde', 'son', 'frequence', 'longueur d onde', 'periode', 'vibration'],
    'Ondes : v = λ × f = λ / T (λ longueur d’onde en m, f fréquence en Hz, T période en s ; f = 1/T). Le son se propage dans l’air à environ 340 m/s mais pas dans le vide ; la lumière si.'],
  ['p-matiere', [P], '6e', '3e', ['masse volumique', 'etat', 'fusion', 'ebullition', 'melange', 'filtration', 'decantation', 'distillation', 'solide', 'liquide', 'gaz', 'densite'],
    'Matière : trois états (solide, liquide, gaz) ; changements d’état : fusion, solidification, vaporisation, condensation, sublimation. Masse volumique ρ = m/V (eau : 1 g/cm³ = 1 kg/L). Séparer un mélange : filtration (solide dans liquide), décantation (liquides non miscibles), distillation (liquides de températures d’ébullition différentes). L’eau pure bout à 100 °C et fond à 0 °C à pression normale.'],
  ['p-atome', [P], '3e', 'tle', ['atome', 'electron', 'proton', 'neutron', 'ion', 'noyau', 'tableau periodique', 'configuration', 'liaison', 'molecule', 'numero atomique'],
    'Atome : noyau (Z protons, A − Z neutrons) et Z électrons autour ; A = nombre de nucléons. Un atome est neutre ; un ion a un excès (anion) ou un défaut (cation) d’électrons. Répartition électronique : K (2 électrons max), L (8), M (18). Règle de l’octet / du duet. Liaison covalente : mise en commun d’une paire d’électrons.'],
  ['p-mole', [P], '2nde', 'tle', ['mole', 'quantite de matiere', 'concentration', 'dilution', 'masse molaire', 'solution', 'avogadro', 'gaz parfait'],
    'Quantité de matière : n = m/M (M masse molaire en g/mol) ; n = N/Nₐ avec Nₐ ≈ 6,02×10²³ mol⁻¹ ; gaz : n = V/Vₘ (Vₘ ≈ 24 L/mol à 20 °C), et PV = nRT. Concentration molaire C = n/V (mol/L). Dilution : C₁V₁ = C₂V₂. Réaction chimique : on équilibre les équations pour conserver chaque élément ; les coefficients donnent les proportions en moles, pas en masses.'],
  ['p-acide-base', [P], '1re', 'tle', ['acide', 'base', 'ph', 'dosage', 'titrage', 'equivalence', 'indicateur colore', 'neutralisation'],
    'Acides et bases : pH = −log[H₃O⁺] ; pH < 7 acide, 7 neutre, > 7 basique (à 25 °C). Acide fort : pH = −log C. Dosage acide-base : à l’équivalence, n(acide) = n(base) apportés dans les proportions de l’équation, soit Cₐ Vₐ = C_b V_b pour une réaction 1 pour 1.'],
  ['p-redox', [P], '1re', 'tle', ['oxydation', 'reduction', 'oxydoreduction', 'couple', 'pile', 'electrolyse', 'oxydant', 'reducteur', 'rouille'],
    'Oxydoréduction : un oxydant capte des électrons, un réducteur en cède ; couple Ox/Red avec demi-équation Ox + ne⁻ = Red. Dans une pile, l’oxydation a lieu à l’anode (pôle −), la réduction à la cathode (pôle +). Corrosion du fer : réaction avec le dioxygène et l’eau, formation de rouille.'],
  ['p-organique', [P], '1re', 'tle', ['alcane', 'alcool', 'acide carboxylique', 'ester', 'esterification', 'organique', 'hydrocarbure', 'formule brute'],
    'Chimie organique : alcanes CₙH₂ₙ₊₂ (méthane, éthane, propane, butane…) ; alcools R–OH ; acides carboxyliques R–COOH ; esters R–COO–R’. Estérification : acide + alcool = ester + eau, réaction lente et limitée. La combustion complète d’un hydrocarbure donne du dioxyde de carbone et de l’eau.'],
  ['p-radioactivite', [P], 'tle', 'tle', ['radioactivite', 'desintegration', 'demi-vie', 'noyau', 'fission', 'fusion nucleaire'],
    'Radioactivité : lois de conservation du nombre de masse A et du numéro atomique Z. Désintégration α émet un noyau d’hélium, β⁻ un électron. Loi de décroissance N(t) = N₀ e^(−λt) ; demi-vie t½ = ln 2 / λ ; après n demi-vies, il reste N₀/2ⁿ noyaux.'],

  ['s-nutrition', [S], '6e', '3e', ['digestion', 'aliment', 'nutriment', 'intestin', 'estomac', 'absorption', 'nutrition', 'alimentation'],
    'Digestion : les aliments sont transformés en nutriments (glucose, acides aminés, acides gras) par les enzymes digestives ; l’absorption se fait surtout dans l’intestin grêle, grâce aux villosités. Aliments bâtisseurs (protéines), énergétiques (glucides, lipides) et protecteurs (vitamines, sels minéraux, eau).'],
  ['s-respiration-circulation', [S], '6e', '3e', ['respiration', 'sang', 'coeur', 'poumon', 'circulation', 'globule', 'artere', 'veine', 'hematie'],
    'Respiration et circulation : dans les poumons, le sang se charge en dioxygène et rejette du dioxyde de carbone. Le cœur a quatre cavités et assure une double circulation (pulmonaire et générale). Le sang contient globules rouges (transport de O₂), globules blancs (défense), plaquettes (coagulation) et plasma. Les artères quittent le cœur, les veines y reviennent.'],
  ['s-reproduction', [S], '4e', '3e', ['reproduction', 'fecondation', 'puberte', 'ovule', 'spermatozoide', 'grossesse', 'contraception', 'ist', 'vih', 'sida'],
    'Reproduction humaine : la fécondation est la rencontre d’un spermatozoïde et d’un ovule ; l’œuf se développe dans l’utérus. À la puberté, les hormones sexuelles déclenchent les caractères sexuels secondaires. Prévention des IST et du VIH/sida : le préservatif protège ; le VIH se transmet par le sang, les rapports non protégés et de la mère à l’enfant, pas par un simple contact.'],
  ['s-paludisme', [S], '6e', '2nde', ['paludisme', 'moustique', 'anophele', 'plasmodium', 'moustiquaire', 'malaria', 'fievre'],
    'Paludisme : maladie parasitaire causée par Plasmodium, transmise par la piqûre de l’anophèle femelle. Symptômes : fièvre, frissons, maux de tête ; en cas de fièvre, aller au centre de santé pour un test et un traitement. Prévention : moustiquaire imprégnée, assainissement (supprimer les eaux stagnantes), protection des femmes enceintes et des enfants.'],
  ['s-photosynthese', [S], '6e', 'tle', ['photosynthese', 'chlorophylle', 'plante', 'feuille', 'respiration cellulaire', 'glucose', 'stomate'],
    'Photosynthèse : en présence de lumière et de chlorophylle, la plante fabrique des glucides à partir de CO₂ et d’eau et libère du dioxygène : 6 CO₂ + 6 H₂O + énergie lumineuse donne C₆H₁₂O₆ + 6 O₂. Les plantes respirent aussi, jour et nuit. La sève brute (eau et sels minéraux) monte par le xylème, la sève élaborée (sucres) circule par le phloème.'],
  ['s-genetique', [S], '3e', 'tle', ['genetique', 'allele', 'dominant', 'recessif', 'mendel', 'heterozygote', 'homozygote', 'genotype', 'phenotype', 'croisement', 'echiquier', 'gene', 'adn', 'groupe sanguin'],
    'Génétique : un gène existe sous plusieurs allèles ; un individu a deux allèles par gène. Génotype (allèles) et phénotype (caractère observé). L’allèle dominant s’exprime même à l’état hétérozygote ; le récessif seulement à l’état homozygote. Première loi de Mendel : croiser deux lignées pures différentes donne une F1 uniforme. Deuxième loi : F1 × F1 donne 3/4 dominant et 1/4 récessif pour un gène dominant/récessif. Échiquier de croisement pour compter les combinaisons. Groupes sanguins ABO : A et B sont codominants, O est récessif.'],
  ['s-cellule', [S], '4e', 'tle', ['cellule', 'noyau', 'membrane', 'mitose', 'meiose', 'chromosome', 'division cellulaire', 'adn'],
    'Cellule : membrane, cytoplasme, noyau (qui porte l’ADN organisé en chromosomes). La mitose donne deux cellules identiques à la cellule mère (2n chromosomes) ; la méiose donne quatre cellules à n chromosomes (gamètes). La fécondation rétablit 2n. L’espèce humaine a 46 chromosomes (23 paires).'],
  ['s-immunite', [S], '3e', 'tle', ['immunite', 'anticorps', 'antigene', 'lymphocyte', 'vaccin', 'microbe', 'defense', 'serum'],
    'Immunité : un antigène est reconnu comme étranger par les lymphocytes ; les lymphocytes B produisent des anticorps spécifiques, les lymphocytes T tuent les cellules infectées. La vaccination injecte un antigène atténué ou inactivé pour créer une mémoire immunitaire (prévention). Un sérum apporte directement des anticorps (soin immédiat).'],
  ['s-ecologie', [S], '6e', 'tle', ['ecosysteme', 'chaine alimentaire', 'producteur', 'consommateur', 'decomposeur', 'biotope', 'biocenose', 'environnement', 'sol', 'erosion', 'pollution'],
    'Écologie : un écosystème = biotope (milieu) + biocénose (êtres vivants). Chaîne alimentaire : producteurs (plantes), consommateurs (herbivores puis carnivores), décomposeurs. Le sens de la flèche va de la proie vers le prédateur. À chaque maillon, une grande partie de l’énergie est perdue. Le sol se dégrade par érosion, déboisement et surcultures ; on le protège par reboisement et rotation des cultures.'],
  ['s-neurone-hormones', [S], '3e', 'tle', ['neurone', 'reflexe', 'nerf', 'hormone', 'insuline', 'diabete', 'glycemie', 'cerveau', 'arc reflexe'],
    'Système nerveux : le message nerveux circule le long des neurones (influx) ; arc réflexe : récepteur, nerf sensitif, centre nerveux (moelle épinière), nerf moteur, effecteur ; le réflexe est involontaire et rapide. Hormones : messagers chimiques portés par le sang. Glycémie : l’insuline la fait baisser, le glucagon la fait monter ; le diabète est un déséquilibre de la glycémie.'],
  ['s-geologie', [S], '5e', 'tle', ['roche', 'volcan', 'seisme', 'tectonique', 'plaque', 'sedimentaire', 'magmatique', 'metamorphique', 'fossile', 'erosion'],
    'Géologie : trois familles de roches : magmatiques (refroidissement du magma, granite, basalte), sédimentaires (dépôts, calcaire, grès) et métamorphiques (transformation sous pression et température). Tectonique des plaques : la lithosphère est découpée en plaques mobiles ; volcans et séismes se concentrent aux limites de plaques. Les fossiles renseignent sur l’âge des couches (la couche la plus basse est la plus ancienne, sauf bouleversement).'],

  ['e-tenses', [E], '6e', 'tle', ['present simple', 'present continuous', 'past simple', 'present perfect', 'tense', 'verb', 'future', 'will', 'going to', 'irregular'],
    'Temps de l’anglais : présent simple (habitudes, vérités ; he/she/it + s : she works) ; présent continu be + verbe-ing (action en cours) ; prétérit (passé terminé, -ed ou forme irrégulière : went, saw, did) ; present perfect have/has + participe passé (lien avec le présent : I have lived here for 3 years) ; futur will (décision, prédiction) et be going to (projet, preuve). Négation et question au présent et au prétérit avec do/does/did.'],
  ['e-grammar', [E], '6e', 'tle', ['conditional', 'if', 'modal', 'must', 'should', 'can', 'comparative', 'superlative', 'article', 'preposition', 'passive', 'reported speech'],
    'Grammaire de l’anglais : comparatif (taller than, more interesting than) et superlatif (the tallest, the most interesting). Modaux (can, must, should, may) suivis de l’infinitif sans to. Conditionnel : type 1 if + présent, will + base ; type 2 if + prétérit, would + base ; type 3 if + past perfect, would have + participe passé. Passif be + participe passé. Discours rapporté : décalage des temps (present devient past).'],

  ['f-accords', [F], 'cm1', 'tle', ['participe passe', 'accord', 'sujet', 'cod', 'pluriel', 'feminin', 'avoir', 'etre', 'homophone'],
    'Accords en français : le participe passé employé avec être s’accorde avec le sujet ; avec avoir, il s’accorde avec le COD placé avant le verbe (les fleurs que j’ai cueillies), sinon il reste invariable. Verbe conjugué : s’accorde avec son sujet. Homophones courants : a / à, et / est, on / ont, son / sont, ce / se, ces / ses.'],
  ['f-conjugaison', [F], 'ce1', '3e', ['conjugaison', 'imparfait', 'passe compose', 'futur', 'conditionnel', 'subjonctif', 'passe simple', 'temps', 'groupe'],
    'Conjugaison : trois groupes (1er : -er ; 2e : -ir avec -issant ; 3e : le reste). Imparfait : radical de nous + -ais, -ais, -ait, -ions, -iez, -aient. Futur : infinitif + -ai, -as, -a, -ons, -ez, -ont. Conditionnel présent : infinitif + terminaisons de l’imparfait. Passé composé : auxiliaire être ou avoir au présent + participe passé.'],
  ['f-methode-ecrits', [F], '3e', 'tle', ['dissertation', 'commentaire', 'resume', 'contraction', 'argumentation', 'redaction', 'introduction', 'plan', 'texte'],
    'Méthode des écrits : introduction (accroche, présentation du sujet, problématique, annonce du plan), développement en parties ordonnées (idée, explication, exemple), conclusion (bilan puis ouverture). Contraction de texte : garder les idées essentielles, reformuler, respecter le nombre de mots. Texte argumentatif : thèse, arguments, exemples, connecteurs logiques (d’abord, en effet, cependant, donc).'],
  ['f-figures', [F], '4e', 'tle', ['figure de style', 'metaphore', 'comparaison', 'personnification', 'hyperbole', 'antithese', 'litote', 'euphemisme', 'oxymore'],
    'Figures de style : comparaison (mot comparatif : comme, tel), métaphore (sans outil de comparaison), personnification (qualité humaine donnée à une chose), hyperbole (exagération), antithèse (opposition de deux idées), litote (dire peu pour suggérer beaucoup), euphémisme (adoucir), oxymore (deux mots contraires réunis).'],

  ['ph-methode', [PH], 'tle', 'tle', ['dissertation', 'philosophie', 'problematique', 'notion', 'explication de texte', 'concept', 'sujet'],
    'Philosophie, méthode : dissertation = analyser les termes du sujet, formuler une problématique, construire un plan (souvent thèse, antithèse, dépassement) avec des arguments appuyés sur des références (auteurs, exemples). Explication de texte : dégager la thèse, suivre la structure, expliquer les concepts, discuter. Définir les notions avant d’argumenter ; éviter le simple catalogue d’opinions.'],

  ['ec-bases', [EC], '1re', 'tle', ['offre', 'demande', 'prix', 'marche', 'inflation', 'pib', 'croissance', 'chomage', 'taux', 'consommation', 'production', 'epargne'],
    'Économie : loi de l’offre et de la demande : si le prix monte, la demande baisse et l’offre augmente ; le prix d’équilibre égalise offre et demande. Taux de croissance = (valeur finale − valeur initiale)/valeur initiale × 100. Inflation : hausse générale et durable des prix. PIB : valeur de la production de richesses d’un pays sur une période. Taux de chômage = chômeurs / population active × 100.']
];

const SOURCES = [
  { name: 'OpenStax', license: 'CC BY 4.0', note: 'manuels de mathématiques, physique, chimie, biologie (en anglais) ; attribution obligatoire' },
  { name: 'LibreTexts', license: 'selon le livre (souvent CC BY ou CC BY-NC-SA)', note: 'vérifier la licence de chaque ouvrage' },
  { name: 'Wikiversité et Wikibooks (français)', license: 'CC BY-SA', note: 'cours en français ; partage à l’identique' },
  { name: 'Khan Academy', license: 'CC BY-NC-SA', note: 'usage non commercial seulement' },
  { name: 'MIT OpenCourseWare', license: 'CC BY-NC-SA', note: 'niveau supérieur, usage non commercial seulement' },
  { name: 'Programmes officiels béninois', license: 'à vérifier auprès du ministère', note: 'référence de contenu ; ne pas recopier les textes' }
];

const strip = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const gi = g => ORDER.indexOf(g);

/* Matière de l'application vers les domaines de la base */
function domains(subject) {
  const s = strip(subject);
  if (s.startsWith('math')) return [M];
  if (s.includes('physique') && s.includes('svt')) return [P, S];
  if (s.includes('scientifique et technologique')) return [P, S];
  if (s.includes('physique') || s.includes('chimie')) return [P];
  if (s.includes('svt') || s.includes('vie et de la terre') || s.includes('biologie')) return [S];
  if (s.startsWith('fran')) return [F];
  if (s.startsWith('angl')) return [E];
  if (s.startsWith('philo')) return [PH];
  if (s.startsWith('econ')) return [EC];
  return [];
}

function load(dir) {
  const list = BUILTIN.map(([id, subjects, from, to, keys, text]) => ({ id, subjects, from, to, keys, text }));
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.json')) continue;
      let arr; try { arr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { console.error('Base de connaissances : fichier ignoré (' + f + ')'); continue; }
      (Array.isArray(arr) ? arr : []).forEach(x => {
        if (!x || typeof x.id !== 'string' || typeof x.text !== 'string' || !Array.isArray(x.subjects) || !Array.isArray(x.keys)) return;
        if (list.some(y => y.id === x.id)) return;
        list.push({ id: x.id.slice(0, 60), subjects: x.subjects.filter(s => typeof s === 'string'), from: ORDER.includes(x.from) ? x.from : 'cp', to: ORDER.includes(x.to) ? x.to : 'tle', keys: x.keys.filter(k => typeof k === 'string').slice(0, 20), text: x.text.slice(0, 1200) });
      });
    }
  } catch (e) { /* pas de dossier : seules les notes intégrées servent */ }
  return list.map(n => Object.assign(n, { k: n.keys.map(strip).filter(Boolean) }));
}
let NOTES = load(process.env.KNOWLEDGE_DIR || path.join(process.env.DATA_DIR || path.join(__dirname, 'data'), 'knowledge'));
const reload = dir => { NOTES = load(dir); return NOTES.length; };

/* Notes les plus utiles pour une demande : { grade, subject, text } ; renvoie un texte prêt à insérer (ou une chaîne vide). */
function relevant(o, max, budget) {
  const q = ' ' + strip(o.text) + ' ', ds = domains(o.subject), g = gi(o.grade);
  if (!ds.length || q.trim().length < 2) return [];
  const scored = [];
  for (const n of NOTES) {
    if (!n.subjects.some(s => ds.includes(s))) continue;
    if (g >= 0 && (g < gi(n.from) || g > gi(n.to))) continue;
    let sc = 0;
    for (const k of n.k) if (q.includes(k.length < 4 ? ' ' + k + ' ' : k)) sc += k.length > 5 ? 3 : 2;
    if (sc > 0) scored.push([sc, n]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  const out = []; let used = 0;
  for (const [, n] of scored.slice(0, max || 4)) { if (used + n.text.length > (budget || 2200)) continue; out.push(n); used += n.text.length; }
  return out;
}
function context(o, max, budget) {
  const list = relevant(o, max, budget);
  return list.length ? list.map(n => '- ' + n.text).join('\n') : '';
}

module.exports = { context, relevant, reload, SOURCES, count: () => NOTES.length };
