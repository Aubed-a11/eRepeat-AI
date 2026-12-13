# Programme béninois utilisé par l'IA

eRepeat AI ne ré-entraîne pas le modèle Claude : à chaque demande (exercices, coach, indices), le serveur ajoute aux consignes le programme de la classe, de la série et de la matière de l'élève (`backend/programme.js`). Le même fichier (`frontend/src/lib/programme.json`) fournit les sujets proposés dans l'application. Modifier ce fichier suffit pour corriger le programme partout (puis `vercel --prod` pour le front et un redémarrage du service pour le serveur).

Niveaux de vérification :

- **officiel** : relevé dans un document du ministère (fiches de suivi de la progression de l'Inspection générale pédagogique, guides de la Direction de l'inspection pédagogique) ;
- **manuel agréé** : titres des situations d'apprentissage relevés dans un manuel béninois ;
- **à vérifier** : reconstitué à partir des programmes par compétences ; l'IA le traite comme indicatif. À faire relire par un enseignant, matière par matière.

## Sources

- Fiches de suivi de la progression 2025-2026, Mathématiques (Inspection générale pédagogique, MESTFP) : https://fr.scribd.com/document/918536496/1re-C-Fiche-de-Suivi-de-Progression-25-26
- Fiches de suivi de la progression 2024-2025, Mathématiques (Inspection générale pédagogique, MESTFP) : https://fr.scribd.com/document/803588745/TleA1-FICHE-DE-SUIVI-DE-PROGRESSION-2024-2025
- Guide SVT Terminale D, version révisée (Direction de l'inspection pédagogique, Porto-Novo, 2011) : https://educmaster.bj/perso/files/GP/ESG/PROGR-et-GUIDES-SVT/GUIDES/Guide-revise-TD.pdf
- Guide SVT 6e, planification des situations d'apprentissage (MESFTPRIJ) : https://labosciences.wordpress.com/wp-content/uploads/2018/06/guide-svt-6c3a8me.doc
- Guide PCT 3e révisé (août 2016) : https://labosciences.wordpress.com/wp-content/uploads/2018/06/guide_3c3a8me_rc3a9visc3a9_relu_aoc3bbt-2016.pdf
- PCT 3e, Collection l'Éveil (SA au programme) : https://ledefiscad.com/pct-3eme-collection-l-eveil.html
- PCT 1re C, D et E, Collection l'Éveil (SA au programme) : https://ledefiscad.com/pct-1ere-c-d-e-collection-l-eveil.html
- PCT Terminales C, D et E, Collection l'Éveil (SA au programme) : https://ledefiscad.com/pct-eveil-tle-cde.html
- Séries du baccalauréat (décret 2002-097 ; communiqué du MESRS du 18 août 2026) : https://www.gouv.bj/doc/1035/download
- Reconstitué par l'équipe eRepeat AI à partir des programmes par compétences du Bénin, à faire relire par un enseignant

## Couverture

| Classe | Matière | Séries | Vérification | Source |
|---|---|---|---|---|
| CP | Mathématiques | toutes | à vérifier | reconstitue |
| CP | Français | toutes | à vérifier | reconstitue |
| CP | Éducation scientifique et technologique | toutes | à vérifier | reconstitue |
| CP | Éducation sociale | toutes | à vérifier | reconstitue |
| CE1 | Mathématiques | toutes | à vérifier | reconstitue |
| CE1 | Français | toutes | à vérifier | reconstitue |
| CE1 | Éducation scientifique et technologique | toutes | à vérifier | reconstitue |
| CE1 | Éducation sociale | toutes | à vérifier | reconstitue |
| CE2 | Mathématiques | toutes | à vérifier | reconstitue |
| CE2 | Français | toutes | à vérifier | reconstitue |
| CE2 | Éducation scientifique et technologique | toutes | à vérifier | reconstitue |
| CE2 | Éducation sociale | toutes | à vérifier | reconstitue |
| CM1 | Mathématiques | toutes | à vérifier | reconstitue |
| CM1 | Français | toutes | à vérifier | reconstitue |
| CM1 | Éducation scientifique et technologique | toutes | à vérifier | reconstitue |
| CM1 | Éducation sociale | toutes | à vérifier | reconstitue |
| CM1 | Anglais | toutes | à vérifier | reconstitue |
| CM2 | Mathématiques | toutes | à vérifier | reconstitue |
| CM2 | Français | toutes | à vérifier | reconstitue |
| CM2 | Éducation scientifique et technologique | toutes | à vérifier | reconstitue |
| CM2 | Éducation sociale | toutes | à vérifier | reconstitue |
| CM2 | Anglais | toutes | à vérifier | reconstitue |
| 6e | Mathématiques | toutes | officiel | igp-maths-2526 |
| 5e | Mathématiques | toutes | officiel | igp-maths-2526 |
| 4e | Mathématiques | toutes | à vérifier | reconstitue |
| 3e | Mathématiques | toutes | officiel | igp-maths-2526 |
| 6e | Physique-Chimie | toutes | à vérifier | reconstitue |
| 5e | Physique-Chimie | toutes | à vérifier | reconstitue |
| 4e | Physique-Chimie | toutes | à vérifier | reconstitue |
| 3e | Physique-Chimie | toutes | manuel agréé | eveil-pct-3e |
| 6e | SVT | toutes | officiel | guide-svt-6e |
| 5e | SVT | toutes | à vérifier | reconstitue |
| 4e | SVT | toutes | à vérifier | reconstitue |
| 3e | SVT | toutes | à vérifier | reconstitue |
| 6e | Français | toutes | à vérifier | reconstitue |
| 5e | Français | toutes | à vérifier | reconstitue |
| 4e | Français | toutes | à vérifier | reconstitue |
| 3e | Français | toutes | à vérifier | reconstitue |
| 6e | Anglais | toutes | à vérifier | reconstitue |
| 5e | Anglais | toutes | à vérifier | reconstitue |
| 4e | Anglais | toutes | à vérifier | reconstitue |
| 3e | Anglais | toutes | à vérifier | reconstitue |
| 6e | Histoire-Géographie | toutes | à vérifier | reconstitue |
| 5e | Histoire-Géographie | toutes | à vérifier | reconstitue |
| 4e | Histoire-Géographie | toutes | à vérifier | reconstitue |
| 3e | Histoire-Géographie | toutes | à vérifier | reconstitue |
| 2nde | Mathématiques | C, D, E, F1, F2, F3, F4 | officiel | igp-maths-2526 |
| 2nde | Mathématiques | A1, A2, B, G1, G2, G3 | officiel | igp-maths-2526 |
| 1re | Mathématiques | C, E | officiel | igp-maths-2526 |
| 1re | Mathématiques | D, F1, F2, F3, F4 | officiel | igp-maths-2526 |
| 1re | Mathématiques | A1, A2, B | officiel | igp-maths-2526 |
| Terminale | Mathématiques | C, E | officiel | igp-maths-2526 |
| Terminale | Mathématiques | D, F1, F2, F3, F4 | à vérifier | reconstitue |
| Terminale | Mathématiques | A1 | officiel | igp-maths-2425 |
| Terminale | Mathématiques | A2, B | à vérifier | reconstitue |
| Terminale | Mathématiques | G1, G2, G3 | à vérifier | reconstitue |
| 2nde | Physique-Chimie | C, D, E, F1, F2, F3, F4 | à vérifier | reconstitue |
| 1re | Physique-Chimie | C, D, E | manuel agréé | eveil-pct-1re |
| Terminale | Physique-Chimie | C, D, E | manuel agréé | eveil-pct-tle |
| 2nde | SVT | A1, A2, B, C, D | à vérifier | reconstitue |
| 1re | SVT | C, D | à vérifier | reconstitue |
| Terminale | SVT | D | officiel | dip-svt-td-2011 |
| Terminale | SVT | C | à vérifier | reconstitue |
| 2nde | Français | toutes | à vérifier | reconstitue |
| 1re | Français | toutes | à vérifier | reconstitue |
| Terminale | Français | toutes | à vérifier | reconstitue |
| 2nde | Anglais | toutes | à vérifier | reconstitue |
| 1re | Anglais | toutes | à vérifier | reconstitue |
| Terminale | Anglais | toutes | à vérifier | reconstitue |
| 2nde | Histoire-Géographie | A1, A2, B, C, D, G1, G2, G3 | à vérifier | reconstitue |
| 1re | Histoire-Géographie | A1, A2, B, C, D, G1, G2, G3 | à vérifier | reconstitue |
| Terminale | Histoire-Géographie | A1, A2, B, C, D, G1, G2, G3 | à vérifier | reconstitue |
| Terminale | Philosophie | toutes | à vérifier | reconstitue |
| 2nde | Économie | B | à vérifier | reconstitue |
| 1re | Économie | B, G1, G2, G3 | à vérifier | reconstitue |
| Terminale | Économie | B, G1, G2, G3 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | E | à vérifier | reconstitue |
| 1re | Enseignements techniques | E | à vérifier | reconstitue |
| Terminale | Enseignements techniques | E | à vérifier | reconstitue |
| 2nde | Enseignements techniques | F1 | à vérifier | reconstitue |
| 1re | Enseignements techniques | F1 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | F1 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | F2 | à vérifier | reconstitue |
| 1re | Enseignements techniques | F2 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | F2 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | F3 | à vérifier | reconstitue |
| 1re | Enseignements techniques | F3 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | F3 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | F4 | à vérifier | reconstitue |
| 1re | Enseignements techniques | F4 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | F4 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | G1 | à vérifier | reconstitue |
| 1re | Enseignements techniques | G1 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | G1 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | G2 | à vérifier | reconstitue |
| 1re | Enseignements techniques | G2 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | G2 | à vérifier | reconstitue |
| 2nde | Enseignements techniques | G3 | à vérifier | reconstitue |
| 1re | Enseignements techniques | G3 | à vérifier | reconstitue |
| Terminale | Enseignements techniques | G3 | à vérifier | reconstitue |

## Pour compléter

Priorités de relecture : français, anglais, histoire-géographie, SVT et PCT du collège et de la 2nde, programmes du primaire, mathématiques de 4e, 2nde A1, 1re A1, Tle D et Tle A2-B, enseignements de spécialité des séries E, F et G, et l'intitulé exact de la série EA. Pour chaque entrée, remplacer les notions par celles du programme officiel et passer `status` à `officiel` avec la source.
