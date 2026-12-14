import { t, tf } from '../lib/i18n.js';
/* Contenu pédagogique : chapitres, leçons et générateurs d'exercices (niveau 3e, Bénin). */
var MINUS = '\u2212';
var rnd=function(a,b){return Math.floor(Math.random()*(b-a+1))+a;};
var pick=function(a){return a[Math.floor(Math.random()*a.length)];};
var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;};
var num=function(n){var r=Math.round(n*10)/10;return (r<0?MINUS:'')+String(Math.abs(r)).replace('.',',');};
var sg=function(n){return n<0?' '+MINUS+' '+Math.abs(n):' + '+n;};
var xt=function(a){return a===1?'x':a===-1?MINUS+'x':(a<0?MINUS+Math.abs(a):a)+'x';};


/* ---------- Contenu pédagogique ---------- */
var TAGS={methode:t('Erreur de méthode'),calcul:t('Erreur de calcul'),signe:t('Erreur de signe'),oubli:t('Étape oubliée'),notion:t('Notion à revoir')};
var LESSONS={
 m_eq:{title:t('Isoler l’inconnue dans une équation'),p:[t('Une équation est une égalité qui contient une valeur inconnue, souvent notée x. Pour la trouver, on fait la même opération des deux côtés de l’égalité.'),t('On annule ce qui accompagne x avec l’opération inverse : le contraire de + est −, le contraire de × est ÷.')],ex:['x + 3 = 7',t('x + 3 − 3 = 7 − 3'),'x = 4'],steps:[t('Lis l’équation en entier.'),t('Repère l’inconnue et ce qui l’accompagne.'),t('Choisis l’opération inverse.'),t('Fais-la des deux côtés.'),t('Vérifie en remplaçant x par ta valeur.')]},
 m_calc:{title:t('Réduire et développer'),p:[t('Réduire, c’est regrouper les termes semblables : 3x + 2x = 5x. On additionne les coefficients, x reste x.'),t('Développer, c’est distribuer : k(x + m) = kx + km. Le facteur multiplie chaque terme de la parenthèse.')],ex:['3(x + 4)','3 × x + 3 × 4','3x + 12'],steps:[t('Repère les termes semblables.'),t('Additionne leurs coefficients.'),t('Pour développer, multiplie chaque terme de la parenthèse.'),t('Fais attention aux signes.'),t('Vérifie avec une valeur de x, par exemple x = 1.')]},
 m_pyth:{title:t('Le théorème de Pythagore'),p:[t('Dans un triangle rectangle, le carré de l’hypoténuse est égal à la somme des carrés des deux autres côtés. L’hypoténuse est le côté en face de l’angle droit, le plus long.'),t('Si BC est l’hypoténuse : BC² = AB² + AC².')],ex:[t('AB = 3 et AC = 4'),t('BC² = 3² + 4² = 9 + 16 = 25'),t('BC = 5')],steps:[t('Repère l’angle droit et l’hypoténuse.'),t('Écris la relation de Pythagore.'),t('Remplace par les valeurs.'),t('Calcule, puis prends la racine carrée si on cherche une longueur.'),t('Vérifie que l’hypoténuse reste le plus long côté.')]},
 f_fig:{title:t('Reconnaître les figures de style'),p:[t('La comparaison rapproche deux éléments avec un mot de comparaison (comme, pareil à). La métaphore fait le même rapprochement sans ce mot.'),t('La personnification donne des actions humaines à une chose. L’hyperbole exagère. L’antithèse oppose deux idées.')],ex:[t('Ses yeux brillent comme des étoiles : comparaison'),t('Cet homme est un lion : métaphore'),t('La mer caresse le sable : personnification')],steps:[t('Cherche un mot de comparaison.'),t('Demande-toi si une chose agit comme une personne.'),t('Repère une exagération.'),t('Repère deux idées opposées.')]},
 f_conj:{title:t('Choisir le bon temps'),p:[t('Le mot qui indique le moment (hier, demain, quand j’étais petit, si…) aide à choisir le temps.'),t('Passé composé pour une action finie, imparfait pour une habitude passée, futur pour demain, conditionnel après « si » à l’imparfait, subjonctif après « il faut que ».')],ex:[t('Hier, nous sommes allés au marché : passé composé'),t('Demain, tu finiras : futur'),t('Il faut que tu fasses : subjonctif')],steps:[t('Repère l’indicateur de temps.'),t('Identifie le sujet.'),t('Choisis le temps.'),t('Accorde le verbe avec le sujet.')]}
};

function mk(o){
 var seen={};seen[o.correct]=1;var W=[];
 o.wrongs.forEach(function(w){if(!seen[w.t]){seen[w.t]=1;W.push(w);}});
 var k=1;while(W.length<3&&o.filler){var fv=o.filler(k++);if(!seen[fv]){seen[fv]=1;W.push({t:fv,tag:'calcul',why:t('Vérifie ton calcul ligne par ligne.')});}if(k>12)break;}
 var all=shuffle([{t:o.correct,tag:null,why:''}].concat(W.slice(0,3)));
 return {chap:o.chap,level:o.level,q:o.q,sub:o.sub||'',opts:all.map(function(x){return x.t;}),ans:all.map(function(x){return x.tag===null;}).indexOf(true),tags:all.map(function(x){return x.tag;}),whys:all.map(function(x){return x.why;}),hints:o.hints,expl:o.expl,meta:o.meta||null};
}
var X=function(n){return 'x = '+num(n);};

function genEq(level){
 var v,b,c,a,d,q,wr,hints,expl,meta,type=level===1?pick(['p','m']):level===2?pick(['a','ab']):'abc';
 if(type==='p'){v=rnd(2,12);b=rnd(2,12);c=v+b;q='x + '+b+' = '+c;meta={a:1,b:b,c:c,d:0,v:v,l:'x',r:0};
  wr=[{t:X(c+b),tag:'methode',why:tf("Tu as ajouté {0} alors qu’il faut le retirer des deux côtés.", b)},{t:X(b-c),tag:'signe',why:tf("Tu as inversé les nombres : on calcule {0} {1} {2}, pas {3} {4} {5}.", c, MINUS, b, b, MINUS, c)},{t:X(c),tag:'oubli',why:tf("Tu as recopié le second membre sans isoler x : il reste à retirer {0}.", b)}];
  hints=[t('Repère ce qui est ajouté à x. Pour laisser x seul, il faut annuler cette opération.'),tf("Pour annuler « + {0} », retire {1} des deux côtés de l’égalité.", b, b),tf("Première étape : x + {0} {1} {2} = {3} {4} {5}. Calcule ensuite {6} {7} {8}.", b, MINUS, b, c, MINUS, b, c, MINUS, b)];
  expl=tf("On retire {0} des deux côtés : x = {1} {2} {3} = {4}. Vérification : {5} + {6} = {7}.", b, c, MINUS, b, v, v, b, c);}
 else if(type==='m'){v=rnd(8,18);b=rnd(2,7);c=v-b;q='x '+MINUS+' '+b+' = '+c;meta={a:1,b:-b,c:c,d:0,v:v};
  wr=[{t:X(c-b),tag:'methode',why:tf("Tu as retiré {0} une seconde fois : pour annuler « {1} {2} », on ajoute {3}.", b, MINUS, b, b)},{t:X(b-c),tag:'signe',why:t('Tu as inversé les nombres de la soustraction.')},{t:X(c),tag:'oubli',why:tf("Il reste à ajouter {0} des deux côtés pour isoler x.", b)}];
  hints=[t('Repère ce qui est retiré à x. Quelle opération l’annule ?'),tf("Pour annuler « {0} {1} », ajoute {2} des deux côtés.", MINUS, b, b),tf("Première étape : x {0} {1} + {2} = {3} + {4}. Calcule {5} + {6}.", MINUS, b, b, c, b, c, b)];
  expl=tf("On ajoute {0} des deux côtés : x = {1} + {2} = {3}. Vérification : {4} {5} {6} = {7}.", b, c, b, v, v, MINUS, b, c);}
 else if(type==='a'){a=rnd(2,9);v=rnd(2,12);c=a*v;q=a+'x = '+c;meta={a:a,b:0,c:c,d:0,v:v};
  wr=[{t:X(c*a),tag:'methode',why:tf("Tu as multiplié par {0} : pour annuler une multiplication, on divise.", a)},{t:X(c-a),tag:'methode',why:tf("Tu as soustrait {0} : {1}x signifie {2} fois x, il faut diviser par {3}.", a, a, a, a)},{t:X(c+a),tag:'methode',why:tf("Tu as additionné {0} : il faut diviser par {1}.", a, a)}];
  hints=[t('Ici, x est multiplié par un nombre. Quelle opération annule une multiplication ?'),tf(" Divise les deux côtés par {0}.", a),tf("Première étape : {0}x ÷ {1} = {2} ÷ {3}. Calcule {4} ÷ {5}.", a, a, c, a, c, a)];
  hints[1]=hints[1].trim();
  expl=tf("On divise par {0} des deux côtés : x = {1} ÷ {2} = {3}. Vérification : {4} × {5} = {6}.", a, c, a, v, a, v, c);}
 else if(type==='ab'){a=rnd(2,6);v=rnd(2,9);b=rnd(1,9);c=a*v+b;q=a+'x + '+b+' = '+c;meta={a:a,b:b,c:c,d:0,v:v};
  wr=[{t:X(c-b),tag:'oubli',why:tf("Tu as retiré {0} mais tu as oublié de diviser par {1}.", b, a)},{t:X((c+b)/a),tag:'signe',why:tf("Tu as ajouté {0} au lieu de le retirer.", b)},{t:X(c/a-b),tag:'methode',why:tf("Il faut d’abord retirer {0}, puis diviser le résultat par {1}. Tu as divisé en premier.", b, a)}];
  hints=[tf("Il y a deux opérations autour de x. On les annule dans l’ordre inverse : d’abord le + {0}, ensuite la multiplication.", b),tf("Retire {0} des deux côtés : {1}x = {2} {3} {4}.", b, a, c, MINUS, b),tf("Il reste {0}x = {1}. Divise maintenant par {2}.", a, c-b, a)];
  expl=tf("On retire {0} : {1}x = {2}. On divise par {3} : x = {4}. Vérification : {5} × {6} + {7} = {8}.", b, a, c-b, a, v, a, v, b, c);}
 else{c=rnd(1,4);a=c+rnd(2,5);v=rnd(2,8);b=rnd(1,9);d=(a-c)*v+b;
  q=xt(a)+sg(b)+' = '+xt(c)+sg(d);meta={a:a,b:b,c:c,d:d,v:v};
  wr=[{t:X((d+b)/(a-c)),tag:'signe',why:tf("Tu as ajouté {0} au lieu de le passer de l’autre côté en le retirant.", b)},{t:X((d-b)/(a+c)),tag:'methode',why:tf("Pour regrouper les x, on retire {0}x des deux côtés, on n’additionne pas {1} et {2}.", c, c, a)},{t:X((b-d)/(a-c)),tag:'signe',why:tf("Tu as inversé le signe du second membre : on calcule {0} {1} {2}.", d, MINUS, b)}];
  hints=[t('Il y a des x des deux côtés. Commence par les regrouper du même côté.'),tf("Retire {0}x des deux côtés, puis retire {1} des deux côtés.", c, b),tf("Tu obtiens {0}x = {1} {2} {3}. Calcule le second membre puis divise par {4}.", a-c, d, MINUS, b, a-c)];
  expl=tf("On regroupe : {0}x = {1} {2} {3} = {4}. Donc x = {5}. Vérification : {6} = {7}.", a-c, d, MINUS, b, d-b, v, a*v+b, c*v+d);}
 return mk({chap:'m_eq',level:level,q:q,sub:t('Résous l’équation.'),correct:X(v),wrongs:wr,filler:function(k){return X(v+(k%2?k:-k));},hints:hints,expl:expl,meta:meta});
}
function genCalc(level){
 var q,correct,wr,hints,expl,sub='',a,b,k,m,p,r;
 if(level===1){a=rnd(2,9);b=rnd(2,9);q=xt(a)+' + '+xt(b);sub=t('Réduis l’expression.');correct=(a+b)+'x';
  wr=[{t:(a+b)+'x²',tag:'notion',why:t('On additionne seulement les coefficients : x reste x, il ne devient pas x².')},{t:(a*b)+'x',tag:'methode',why:t('Tu as multiplié les coefficients : on les additionne.')},{t:(a+b)+'x + '+(a+b),tag:'notion',why:t('Il n’y a qu’un seul type de terme ici : le résultat est un seul terme en x.')}];
  hints=[t('Les deux termes sont semblables : ils contiennent tous les deux x.'),t('On additionne les coefficients et on garde x.'),tf("Calcule {0} + {1} puis écris x derrière.", a, b)];
  expl=tf("{0}x + {1}x = ({2} + {3})x = {4}x. Vérification avec x = 1 : {5} + {6} = {7}.", a, b, a, b, a+b, a, b, a+b);}
 else if(level===2){k=rnd(2,9);m=rnd(2,9);var neg=Math.random()<.4;
  q=k+'(x '+(neg?MINUS:'+')+' '+m+')';sub=t('Développe l’expression.');
  correct=k+'x '+(neg?MINUS:'+')+' '+(k*m);
  wr=[{t:k+'x '+(neg?MINUS:'+')+' '+m,tag:'oubli',why:tf("Tu as oublié de multiplier le second terme par {0}.", k)},{t:'x '+(neg?MINUS:'+')+' '+(k*m),tag:'oubli',why:tf("Tu as oublié de multiplier x par {0}.", k)},{t:neg?k+'x + '+(k*m):k+'x '+MINUS+' '+(k*m),tag:'signe',why:t('Le signe à l’intérieur de la parenthèse reste le même après distribution.')}];
  hints=[t('Le nombre devant la parenthèse multiplie chaque terme à l’intérieur.'),tf("Écris : {0} × x puis {1} × {2}, en gardant le signe.", k, k, m),tf("Calcule {0} × {1}.", k, m)];
  expl=k+'(x '+(neg?MINUS:'+')+' '+m+') = '+k+'x '+(neg?MINUS:'+')+' '+k+' × '+m+' = '+correct+'. Vérification avec x = 1 : '+k*(neg?1-m:1+m)+' = '+(neg?k-k*m:k+k*m)+'.';}
 else{p=rnd(1,6);r=rnd(2,7);q='(x + '+p+')(x + '+r+')';sub=t('Développe puis réduis.');
  correct=tf("x² + {0}x + {1}", p+r, p*r);
  wr=[{t:t('x² + ')+(p*r),tag:'oubli',why:tf("Tu as oublié les termes croisés : x × {0} et {1} × x.", r, p)},{t:tf("x² + {0}x + {1}", p+r, p+r),tag:'calcul',why:tf("Le dernier terme est un produit : {0} × {1}, pas une somme.", p, r)},{t:tf("x² + {0}x + {1}", p*r, p+r),tag:'methode',why:tf("Les rôles sont inversés : les x s’additionnent ({0} + {1}), les nombres se multiplient.", p, r)}];
  hints=[t('Chaque terme de la première parenthèse multiplie chaque terme de la seconde : il y a quatre produits.'),tf("x × x, x × {0}, {1} × x, {2} × {3}.", r, p, p, r),tf("Regroupe les deux termes en x : {0}x + {1}x.", r, p)];
  expl=tf("(x + {0})(x + {1}) = x² + {2}x + {3}x + {4} = {5}. Vérification avec x = 1 : {6} = {7}.", p, r, r, p, p*r, correct, (1+p)*(1+r), 1+p+r+p*r);}
 return mk({chap:'m_calc',level:level,q:q,sub:sub,correct:correct,wrongs:wr,filler:function(k2){return correct+' '+(k2%2?'+':MINUS)+' '+k2;},hints:hints,expl:expl});
}
var TRI=[[3,4,5],[5,12,13],[8,15,17],[6,8,10],[9,12,15],[7,24,25],[20,21,29],[12,16,20]];
function genPyth(level){
 var tri=pick(TRI),a=tri[0],b=tri[1],c=tri[2],q,sub,correct,wr,hints,expl;
 if(level<3){if(Math.random()<.5){var s=a;a=b;b=s;}
  q=tf("Le triangle ABC est rectangle en A. AB = {0} cm et AC = {1} cm.", a, b);sub=t('Calcule BC.');correct=c+' cm';
  wr=[{t:(a+b)+' cm',tag:'methode',why:t('Tu as additionné les côtés : il faut additionner leurs carrés.')},{t:(a*a+b*b)+' cm',tag:'oubli',why:tf("Tu as oublié la racine carrée : BC² = {0}, donc BC est la racine de ce nombre.", a*a+b*b)},{t:(c-1)+' cm',tag:'calcul',why:t('Vérifie le calcul de BC² puis sa racine carrée.')}];
  hints=[t('Repère l’hypoténuse : le côté en face de l’angle droit. Ici, c’est BC.'),t('Écris BC² = AB² + AC².'),tf("BC² = {0}² + {1}² = {2} + {3}. Cherche le nombre dont le carré vaut {4}.", a, b, a*a, b*b, a*a+b*b)];
  expl=tf("BC² = AB² + AC² = {0}² + {1}² = {2}, donc BC = {3} cm.", a, b, a*a+b*b, c);}
 else{q=tf("Le triangle ABC est rectangle en A. BC = {0} cm et AB = {1} cm.", c, a);sub=t('Calcule AC.');correct=b+' cm';
  wr=[{t:(c-a)+' cm',tag:'methode',why:t('Tu as soustrait les longueurs : il faut soustraire les carrés.')},{t:(c*c-a*a)+' cm',tag:'oubli',why:tf("Tu as oublié la racine carrée : AC² = {0}.", c*c-a*a)},{t:(c+a)+' cm',tag:'notion',why:t('Un côté de l’angle droit est plus court que l’hypoténuse.')}];
  hints=[t('BC est l’hypoténuse : c’est le plus grand côté. On cherche un côté de l’angle droit.'),tf("Écris AC² = BC² {0} AB².", MINUS),tf("AC² = {0}² {1} {2}² = {3} {4} {5}. Cherche la racine carrée.", c, MINUS, a, c*c, MINUS, a*a)];
  expl=tf("AC² = BC² {0} AB² = {1} {2} {3} = {4}, donc AC = {5} cm.", MINUS, c*c, MINUS, a*a, b*b, b);}
 return mk({chap:'m_pyth',level:level,q:q,sub:sub,correct:correct,wrongs:wr,filler:function(k){return (c+k)+' cm';},hints:hints,expl:expl});
}
var FIG=[
 [1,t('Ses yeux brillent comme des étoiles.'),'comparaison',[t('métaphore'),'personnification',t('antithèse')],t('Cherche un mot qui rapproche deux choses.'),t('Ici, « comme » relie les yeux et les étoiles : c’est un mot de comparaison.')],
 [1,t('Cet homme est un lion au combat.'),t('métaphore'),['comparaison','hyperbole',t('antithèse')],t('Y a-t-il un mot de comparaison (comme, pareil à) ?'),t('Le rapprochement est direct, sans mot de comparaison : c’est une métaphore.')],
 [2,t('La mer caressait doucement le sable.'),'personnification',['comparaison',t('métaphore'),t('antithèse')],t('Qui fait l’action de caresser d’habitude ?'),t('Caresser est une action humaine donnée à la mer : personnification.')],
 [2,t('J’ai attendu une éternité devant la porte.'),'hyperbole',['comparaison','personnification',t('antithèse')],t('L’attente a-t-elle vraiment duré une éternité ?'),t('Le mot « éternité » exagère la durée : hyperbole.')],
 [3,t('Il est petit par la taille, mais grand par le cœur.'),t('antithèse'),['hyperbole','comparaison','personnification'],t('Cherche deux idées contraires dans la phrase.'),t('« petit » et « grand » s’opposent : antithèse.')],
 [3,t('Pauvre en argent, riche en bonté, il partageait tout.'),t('antithèse'),[t('métaphore'),'hyperbole','comparaison'],t('Quels mots s’opposent dans la phrase ?'),t('« pauvre » et « riche » s’opposent : antithèse.')]
];
var CON=[
 [1,t('Hier, nous ____ (aller) au marché.'),t('sommes allés'),['allons','irons','allions'],t('Le mot « hier » indique une action passée et terminée.'),t('Action finie dans le passé : passé composé, « nous sommes allés ».')],
 [1,t('Demain, tu ____ (finir) tes devoirs.'),'finiras',['finis','as fini','finissais'],t('Le mot « demain » indique le futur.'),t('Après « demain », on emploie le futur : « tu finiras ».')],
 [2,t('Quand j’étais petit, je ____ (jouer) dehors chaque jour.'),'jouais',[t('ai joué'),'jouerai','joue'],t('« Chaque jour » exprime une habitude dans le passé.'),t('Une habitude passée se met à l’imparfait : « je jouais ».')],
 [2,t('Si j’avais le temps, je ____ (venir) te voir.'),'viendrais',['viendrai','viens','venais'],t('Après « si » à l’imparfait, quel temps exprime ce qui pourrait arriver ?'),t('« Si » + imparfait appelle le conditionnel : « je viendrais ».')],
 [3,t('Il faut que tu ____ (faire) tes devoirs.'),'fasses',['fais','feras','ferais'],t('Après « il faut que », on utilise un mode particulier.'),t('« Il faut que » est suivi du subjonctif : « que tu fasses ».')],
 [3,t('Les élèves ____ (écrire) une dictée hier soir.'),t('ont écrit'),[t('écrivent'),t('écriront'),t('auraient écrit')],t('« Hier soir » : l’action est passée et terminée.'),t('Action terminée dans le passé : passé composé, « ont écrit ».')]
];
function genStatic(bank,chap,level,why){
 var pool=bank.filter(function(r){return r[0]===level;});if(!pool.length)pool=bank;
 var r=pick(pool);
 var wr=r[3].map(function(t){return {t:t,tag:'notion',why:why};});
 return mk({chap:chap,level:level,q:r[1],sub:chap==='f_fig'?t('Quelle est la figure de style ?'):t('Choisis la bonne forme.'),correct:r[2],wrongs:wr,hints:[r[4],t('Rappelle-toi la leçon : ')+(chap==='f_fig'?t('comparaison avec « comme », métaphore sans mot de comparaison.'):t('l’indicateur de temps guide le choix.')),r[5].split(':')[0]+'…'],expl:r[5]});
}

/* ---------- Calcul de base (primaire) : générateurs exacts, sans IA ---------- */
var fm=function(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');};
var ADD={cp:[10,20,30],ce1:[30,70,100],ce2:[100,400,1000],cm1:[1000,5000,10000],cm2:[10000,30000,100000]};
var MUL={cp:[[2,3,2,3],[2,5,2,4],[2,5,2,5]],ce1:[[2,5,2,5],[2,9,2,5],[2,9,2,9]],ce2:[[2,9,2,9],[11,30,2,9],[11,60,2,9]],cm1:[[11,60,2,9],[11,99,2,9],[11,99,6,19]],cm2:[[11,99,2,9],[11,99,11,30],[101,300,11,30]]};
var QMAX={cp:[5,9,10],ce1:[5,9,10],ce2:[9,12,20],cm1:[30,90,150],cm2:[60,200,500]};
function genArith(kind,grade,level,chap){
 if(kind==='ops')kind=pick(['add','sub','mul','div']);
 var a,b,r,q,sub=t('Choisis le résultat.'),wr,hints,expl,mx=(ADD[grade]||ADD.cm1)[level-1];
 if(kind==='add'){a=rnd(Math.ceil(mx/5)+1,mx);b=rnd(1,mx);r=a+b;q=tf("Calcule : {0} + {1}", fm(a), fm(b));
  wr=[{t:fm(r+10),tag:'calcul',why:t('Une retenue est de trop : refais l’addition colonne par colonne.')},{t:fm(r-10),tag:'calcul',why:t('Une retenue a été oubliée : refais l’addition colonne par colonne.')},{t:fm(r+1),tag:'calcul',why:t('Petite erreur de calcul : vérifie les unités.')},{t:fm(Math.abs(a-b)),tag:'methode',why:t('Tu as soustrait : ici il faut additionner.')}];
  hints=[t('Additionne d’abord les unités, puis les dizaines, puis les centaines.'),t('Si les unités dépassent 9, écris le chiffre des unités et retiens 1 dizaine.'),tf("Vérifie en retirant {0} du résultat : tu dois retrouver {1}.", fm(b), fm(a))];
  expl=fm(a)+' + '+fm(b)+' = '+fm(r)+'. Vérification : '+fm(r)+' − '+fm(b)+' = '+fm(a)+'.';}
 else if(kind==='sub'){a=rnd(Math.ceil(mx/2),mx);b=rnd(1,a-1);r=a-b;q=tf("Calcule : {0} − {1}", fm(a), fm(b));
  wr=[{t:fm(r+10),tag:'calcul',why:t('Une retenue a été mal gérée : refais la soustraction colonne par colonne.')},{t:fm(Math.max(0,r-10)),tag:'calcul',why:t('Une retenue a été comptée deux fois : vérifie les dizaines.')},{t:fm(r+1),tag:'calcul',why:t('Petite erreur de calcul : vérifie les unités.')},{t:fm(a+b),tag:'methode',why:t('Tu as additionné : ici il faut soustraire.')}];
  hints=[t('Retire le petit nombre du grand nombre en commençant par les unités.'),t('Si tu ne peux pas retirer, prends une dizaine au chiffre de gauche.'),tf("Vérifie : ton résultat + {0} doit redonner {1}.", fm(b), fm(a))];
  expl=fm(a)+' − '+fm(b)+' = '+fm(r)+'. Vérification : '+fm(r)+' + '+fm(b)+' = '+fm(a)+'.';}
 else if(kind==='mul'){var R=(MUL[grade]||MUL.cm1)[level-1];a=rnd(R[0],R[1]);b=rnd(R[2],R[3]);if(grade==='ce1'&&level===1)a=pick([2,3,4,5]);r=a*b;q=tf("Calcule : {0} × {1}", fm(a), fm(b));
  wr=[{t:fm(a+b),tag:'methode',why:t('Tu as additionné : ici il faut multiplier.')},{t:fm(r+a),tag:'calcul',why:tf("Tu as ajouté {0} de trop : compte bien {1} fois {2}.", fm(a), b, fm(a))},{t:fm(r-b),tag:'calcul',why:t('Un produit est faux : revois ta table de multiplication.')},{t:fm(r+10),tag:'calcul',why:t('Une retenue est de trop : vérifie chaque produit.')}];
  hints=[tf("Multiplier, c’est additionner {0} plusieurs fois : {1} fois.", fm(a), b),tf("Décompose {0} en dizaines et unités, puis multiplie chaque partie par {1}.", fm(a), b),t('Additionne ensuite les résultats des deux parties.')];
  expl=fm(a)+' × '+fm(b)+' = '+fm(r)+'. Vérification : '+fm(r)+' ÷ '+fm(b)+' = '+fm(a)+'.';}
 else{b=rnd(2,Math.min(9,level+5));var qm=(QMAX[grade]||QMAX.cm1)[level-1];r=rnd(2,qm);a=b*r;q=tf("Calcule : {0} ÷ {1}", fm(a), fm(b));
  wr=[{t:fm(r+1),tag:'calcul',why:tf("Vérifie avec la table de {0} : {1} × {2} ne donne pas {3}.", b, b, fm(r+1), fm(a))},{t:fm(Math.max(1,r-1)),tag:'calcul',why:tf("Vérifie avec la table de {0} : {1} × {2} ne donne pas {3}.", b, b, fm(Math.max(1,r-1)), fm(a))},{t:fm(a-b),tag:'methode',why:t('Tu as soustrait : ici il faut diviser.')},{t:fm(a*b),tag:'methode',why:t('Tu as multiplié : ici il faut diviser.')}];
  hints=[tf("Cherche combien de fois {0} entre dans {1}.", b, fm(a)),tf("Utilise la table de {0} : quel nombre multiplié par {1} donne {2} ?", b, b, fm(a)),t('Vérifie avec une multiplication.')];
  expl=fm(a)+' ÷ '+fm(b)+' = '+fm(r)+', car '+fm(b)+' × '+fm(r)+' = '+fm(a)+'.';}
 wr=wr.filter(function(w){return w.t.charAt(0)!=='-';});
 return mk({chap:chap,level:level,q:q,sub:sub,correct:fm(r),wrongs:wr,filler:function(k){return fm(r+k+1);},hints:hints,expl:expl});
}
var GEN_BY_CODE={eq:genEq,calc:genCalc,pyth:genPyth};
/* Générateur local pour un sujet du catalogue, ou null s'il n'y en a pas (l'IA prend alors le relais). */
function localFor(t){
 if(!t)return null;
 if(LESSONS[t.id]||t.id==='f_fig'||t.id==='f_conj')return function(lv){var g=gen(t.id,lv);return g;};
 if(GEN_BY_CODE[t.gen])return function(lv){var g=GEN_BY_CODE[t.gen](Math.max(1,Math.min(3,lv)));g.chap=t.id;return g;};
 if(t.gen==='add'||t.gen==='sub'||t.gen==='mul'||t.gen==='div'||t.gen==='ops')return function(lv){return genArith(t.gen,t.grade,Math.max(1,Math.min(3,lv)),t.id);};
 return null;
}
function gen(chap,level){
 level=Math.max(1,Math.min(3,level));
 if(chap==='m_eq')return genEq(level);
 if(chap==='m_calc')return genCalc(level);
 if(chap==='m_pyth')return genPyth(level);
 if(chap==='f_fig')return genStatic(FIG,chap,level,t('Cette figure ne correspond pas : relis la définition de chaque figure.'));
 return genStatic(CON,chap,level,t('Ce temps ne correspond pas à l’indicateur de la phrase.'));
}


export { TAGS, LESSONS, gen, num, mk, localFor };
