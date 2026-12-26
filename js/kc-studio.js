/* =========================================================
   kc-studio.js — v211 (26 déc. 2026) : STUDIO, les prompts prêts et personnalisables (écran prompts)
   - T = les modèles. {id, cat, ic, n (nom), d (phrase), o:[réglages], b(v) → texte du prompt, to (où va la réponse), need (fichiers à joindre)}
       to : 'qcm' (cours), 'annale' (annale), 'cards' | 'map' | 'fiche' | 'course' | 'cases' (fenêtre de l'Atelier IA, étape « coller »), '' (on lit la réponse sur le site de l'IA)
   - O = les réglages communs (surlignage, nombre, niveau, langue, pages, demande libre…). Ajouter un réglage = une ligne dans O + son texte dans le modèle.
   - Les formats de réponse sont ceux que le site sait lire : QCM = parseQCM ; flashcards, carte, fiche, cours, cas = KIA.prompt (atelier-ia.js).
   - Réglages retenus : kp_studio {modèle:{réglage:valeur}}. « Garder dans mes prompts » = prompts[] avec k2:{t,v} (rouvert avec les mêmes réglages).
   API : kcStudioOpen(id, valeurs?), kcStudioPaste(to), kcStudioText(id, valeurs?) (tests).
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d;}catch(e){return d;}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const nid=()=>typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pl=(n,s)=>n+' '+s+(n>1?'s':'');

/* ───────── Réglages : [titre, valeur de départ, choix, aide] ───────── */
const LG=[['','Comme le document'],['français','Français'],['espagnol','Español'],['anglais','English'],['portugais','Português'],['italien','Italiano']];
const O={
  hl:['Ce que l’IA prend','all',[['all','Tout le document'],['more','Surtout le surligné'],['only','Seulement le surligné'],['not','Seulement le non surligné']]],
  hlq:['Questions à prendre','all',[['all','Toutes'],['only','Seulement les surlignées'],['not','Seulement les non surlignées']]],
  n:['Combien de questions','30',[['10','10'],['20','20'],['30','30'],['50','50'],['max','Tout le cours']]],
  nc:['Combien de cartes','all',[['15','15'],['30','30'],['50','50'],['all','Tout le cours']]],
  nk:['Combien de cas','5',[['3','3'],['5','5'],['8','8'],['10','10']]],
  kind:['Genre de questions','mix',[['mix','Mélange'],['def','Connaissances'],['cas','Cas concrets'],['num','Chiffres et dates'],['neg','Trouve l’erreur']]],
  dif:['Difficulté','exam',[['easy','Facile'],['exam','Comme à l’examen'],['hard','Difficile, avec pièges']]],
  ex:['Explication','short',[['short','Courte'],['long','Détaillée'],['no','Aucune']]],
  key:['La bonne réponse est','hl',[['hl','Surlignée'],['bold','En gras ou en couleur'],['sign','Marquée d’un signe'],['grid','Dans une grille à part'],['none','Pas indiquée']]],
  sim:['Elles ressemblent','style',[['style','Même style, autres notions'],['same','Mêmes notions, autres mots'],['var','Presque pareilles, un détail change']]],
  size:['Taille','auto',[['court','L’essentiel'],['auto','Normale'],['detail','Très détaillée']]],
  long:['Longueur','full',[['synth','1 à 2 pages'],['full','Complète']]],
  cc:['Genre de cartes','mix',[['mix','Mélange'],['def','Définitions'],['num','Chiffres et dates'],['why','Pourquoi et comment'],['cmp','Différences']]],
  st:['Je suis','inter',[['debutant','Débutant'],['inter','Au milieu du cours'],['avance','Prêt pour l’examen']]],
  who:['L’IA','ask',[['ask','M’interroge et corrige'],['hint','Me donne des indices'],['jury','Joue le jury']]],
  how:['Avec','ex',[['ex','Des exemples de la vie'],['steps','Étape par étape'],['short','Le plus court possible']]],
  lang:['Langue','',LG]
};
const HLP='Regarde l’image des pages, pas seulement le texte : un passage surligné a un fond de couleur (jaune, vert, rose, bleu…). Un texte seulement en gras, souligné ou écrit en couleur n’est pas surligné.';
const HL={all:'',
  more:`Le document contient des passages surlignés. Ce sont les plus importants pour moi : consacre-leur environ 70 % du résultat, puis complète avec le reste. ${HLP}`,
  only:`Utilise uniquement les passages surlignés. Le reste sert seulement à comprendre leur sens. ${HLP} Si tu ne vois aucun surlignage, dis-le en une phrase et arrête-toi : n’en invente pas.`,
  not:`Je connais déjà les passages surlignés. Utilise uniquement ce qui n’est pas surligné. ${HLP}`};
const lang=(v,w)=>v.lang?`Écris ${w||'tout le contenu'} en ${v.lang}, même si le document est dans une autre langue ; garde le terme d’origine entre parenthèses quand il est utile.`:`Écris ${w||'tout le contenu'} dans la langue du document.`;
const li=L=>L.filter(Boolean).map(x=>'- '+x).join('\n');
const mine=v=>[v.pages&&`Travaille seulement sur : ${v.pages}. Ignore le reste du document.`,v.more&&`Demande particulière, à respecter en priorité : ${v.more}`];
const FILE='Si tu ne vois aucun fichier joint, réponds seulement « Joins ton document puis renvoie ce message. » et arrête-toi.';
const FMT=(v,o)=>`FORMAT DE LA RÉPONSE
Texte brut dans un seul bloc de code, exactement sous cette forme, avec une ligne vide entre deux questions :
1. Texte de la question ?
A. Proposition
B. Proposition
C. Proposition
D. Proposition
Réponse correcte : B${v.ex==='no'?'':`\nFeedback : ${v.ex==='long'?'pourquoi c’est la bonne réponse, puis pourquoi chaque autre proposition est fausse (p. 12)':'une phrase qui justifie la bonne réponse (p. 12)'}`}
${li(['Garde les mots « Réponse correcte : »'+(v.ex==='no'?'':' et « Feedback : »')+' en français, même si les questions sont dans une autre langue.',v.ex!=='no'&&'Le feedback tient sur une seule ligne.',o&&o.keep,'Si tout ne tient pas dans une réponse, arrête-toi à la fin d’une question et écris SUITE. Quand je réponds « continue », reprends à la question suivante sans rien répéter.','Aucune introduction, aucun commentaire.'])}`;
const KQ={mix:'Mélange : définitions, mécanismes, classifications, chiffres importants, et environ une question sur cinq sous forme de mise en situation.',def:'Questions directes de connaissance : définitions, structures, mécanismes, classifications.',cas:'Mises en situation courtes (2 à 4 lignes), puis une question sur la décision ou le raisonnement.',num:'Chiffres, dates, valeurs normales, durées, stades et seuils à connaître.',neg:'Trois propositions justes et une fausse : la question demande de trouver la fausse, et le mot « fausse » est écrit dans la question.'};
const DF={easy:'Difficulté : facile. Une notion à la fois, formulée clairement, avec de mauvaises réponses qu’on élimine si on a compris le cours.',exam:'Difficulté : niveau examen. Les mauvaises réponses viennent des confusions que font vraiment les étudiants.',hard:'Difficulté : élevée. Joue sur les détails, les exceptions et les notions proches, mais chaque question garde une seule réponse incontestable.'};
/* Atelier IA : même consigne que le reste du site, plus mes demandes juste avant le format */
function kia(kind,v,o){
  let t=window.KIA.prompt(Object.assign({kind,src:'pdf',lang:v.lang?{français:'Français',espagnol:'Español',anglais:'English',portugais:'Português',italien:'Italiano'}[v.lang]:'Celle du document',level:v.st||'inter'},o));
  t=t.replace(/^LANGUE : écris tout le contenu en Celle du document[^\n]*/m,'LANGUE : écris tout le contenu dans la langue du document.');
  const L=[HL[v.hl],...(o.add||[]),...mine(v)].filter(Boolean);if(!L.length)return t;
  const m='MES DEMANDES (elles passent avant les règles générales)\n'+li(L)+'\n\n',i=t.lastIndexOf('FORMAT DE LA RÉPONSE');return i<0?t+'\n\n'+m:t.slice(0,i)+m+t.slice(i);
}

/* ───────── Les modèles ───────── */
const CATS=[['qcm','QCM'],['annale','Annales'],['card','Flashcards'],['map','Cartes mentales'],['learn','Fiches et cours'],['talk','Discuter avec l’IA']];
const T=[
  {id:'qcm',cat:'qcm',ic:'quiz',n:'QCM sur un cours',d:'Des questions avec la bonne réponse et l’explication.',need:'ton cours',to:'qcm',o:['hl','n','kind','dif','ex','lang'],b:v=>`Tu es un professeur qui prépare un QCM d’entraînement à partir du cours que je te joins. ${FILE}

AVANT D’ÉCRIRE (sans l’afficher)
Lis tout le document, tableaux et schémas compris. Fais la liste des notions qu’un examinateur peut demander, puis répartis les questions sur toutes les parties.

RÈGLES
${li([v.n==='max'?'Écris autant de questions qu’il en faut pour couvrir tout le contenu, au moins 25.':`Écris exactement ${v.n} questions.`,HL[v.hl],KQ[v.kind],DF[v.dif],'Quatre propositions A, B, C, D de longueur proche, une seule bonne. Jamais « toutes les réponses » ni « aucune ».','Répartis la bonne réponse au hasard entre A, B, C et D.','Chaque question se comprend sans le document. Pas de doublon.','Uniquement ce qui est écrit dans le document : si une information manque, n’invente pas.',lang(v,'les questions'),...mine(v)])}

${FMT(v)}`},
  {id:'trap',cat:'qcm',ic:'psychology_alt',n:'QCM sur mes erreurs',d:'Tu colles tes erreurs, l’IA te réinterroge dessus autrement.',need:'la liste de tes erreurs (et ton cours si tu l’as)',to:'qcm',o:['n','dif','ex','lang'],v:{n:'20',ex:'long'},b:v=>`Voici des questions que j’ai ratées, collées à la fin de ce message ou jointes en fichier. Si un cours est aussi joint, il fait foi.

TÂCHE
${li(['Trouve, pour chaque erreur, la notion que je n’ai pas comprise ou la confusion que j’ai faite.',v.n==='max'?'Écris deux ou trois nouvelles questions par notion.':`Écris ${v.n} nouvelles questions réparties sur ces notions, les plus ratées d’abord.`,'Ne recopie pas les anciennes questions : change l’angle (définition, mise en situation, comparaison).','Quatre propositions, une seule bonne. Remets parmi les mauvaises réponses celle que j’avais choisie, quand elle est connue.',DF[v.dif],lang(v,'les questions'),...mine(v)])}

${FMT(v)}

MES ERREURS
[COLLE ICI LES QUESTIONS RATÉES]`},
  {id:'annale',cat:'annale',ic:'assignment',n:'Transformer une annale en QCM',d:'Les vraies questions, mot pour mot, avec la bonne réponse.',need:'l’annale (PDF ou photos)',to:'annale',o:['hlq','key','ex','lang'],b:v=>`Je te joins une annale. Recopie ses questions pour que je puisse m’entraîner dessus. ${FILE}

RÈGLES
${li([{all:'Prends toutes les questions, dans l’ordre, sans en sauter.',only:`Prends seulement les questions dont l’énoncé ou le numéro est surligné. ${HLP}`,not:`Prends seulement les questions dont l’énoncé n’est pas surligné. ${HLP}`}[v.hlq],'Recopie l’énoncé et les propositions mot pour mot. Corrige seulement les fautes de lecture évidentes dues au scan (mots coupés, lettres mélangées).','Garde le numéro d’origine et le nombre de propositions de l’annale.',{hl:`La bonne réponse est la proposition surlignée. ${HLP}`,bold:'La bonne réponse est la proposition écrite en gras ou dans une autre couleur que les autres.',sign:'La bonne réponse est marquée par un signe (astérisque, croix, coche, rond ou trait).',grid:'Les bonnes réponses sont dans une grille ou une liste à part, souvent à la fin : relie chaque numéro à sa lettre.',none:'Les bonnes réponses ne sont pas indiquées. Trouve-les avec mon cours s’il est joint, sinon avec les connaissances de référence.'}[v.key],v.ex==='no'?(v.key==='none'?'Si tu n’es pas sûr d’une réponse, ajoute sous elle la ligne « Feedback : réponse à vérifier ».':'Si la bonne réponse n’est pas lisible, ajoute sous elle la ligne « Feedback : réponse à vérifier ».'):'Si tu n’es pas sûr d’une réponse, commence son feedback par « À vérifier : ».','Une question annulée est ignorée. Une question avec une image garde la mention [image] dans son énoncé.',v.lang&&lang(v,'les questions et les propositions'),...mine(v)])}

${FMT(v,{keep:'Mets autant de propositions que dans l’annale (3, 4 ou 5).'})}`},
  {id:'sim',cat:'annale',ic:'content_copy',n:'Nouvel examen dans le même style',d:'Des questions inédites qui imitent l’annale.',need:'l’annale et ton cours',to:'qcm',o:['n','sim','hlq','ex','lang'],b:v=>`Je te joins une annale et, si possible, mon cours. Écris un nouvel examen qui lui ressemble. ${FILE}

AVANT D’ÉCRIRE (sans l’afficher)
Étudie l’annale : longueur des énoncés, vocabulaire, genre de pièges, part de questions directes et de mises en situation, thèmes les plus demandés.

RÈGLES
${li([v.n==='max'?'Écris autant de questions que dans l’annale.':`Écris ${v.n} questions.`,{style:'Garde le style et la difficulté de l’annale, mais interroge sur des notions du cours qu’elle n’a pas demandées.',same:'Interroge sur les mêmes notions que l’annale, avec d’autres mots et un autre angle.',var:'Pars de chaque question de l’annale et change un détail (valeur, situation, négation) qui change la bonne réponse.'}[v.sim],{all:'',only:`Inspire-toi seulement des questions surlignées de l’annale. ${HLP}`,not:`Inspire-toi seulement des questions non surlignées de l’annale. ${HLP}`}[v.hlq],'Garde la même répartition entre les thèmes que l’annale.','Quatre propositions, une seule bonne, vérifiée dans le cours. Ne recopie aucune question existante.',lang(v,'les questions'),...mine(v)])}

${FMT(v)}`},
  {id:'top',cat:'annale',ic:'leaderboard',n:'Ce qui tombe le plus souvent',d:'L’IA compare tes annales et classe les thèmes à revoir.',need:'plusieurs annales',to:'',o:['hlq','lang'],b:v=>`Je te joins plusieurs annales de la même matière. Aide-moi à décider quoi réviser en premier. ${FILE}

TÂCHE
${li(['Classe chaque question dans un thème. Une question = un seul thème.',{all:'',only:`Compte seulement les questions surlignées. ${HLP}`,not:`Compte seulement les questions non surlignées. ${HLP}`}[v.hlq],'Compte vraiment les questions, ne fais pas d’estimation.',lang(v,'la réponse'),...mine(v)])}

RÉPONDS AVEC
1. Un tableau trié du plus au moins demandé : thème, nombre de questions, années où il est tombé, exemple de question.
2. Les questions ou notions qui reviennent presque à l’identique d’une année à l’autre.
3. Les 5 thèmes à revoir d’abord, avec ce qu’il faut savoir par cœur pour chacun.
4. Les thèmes jamais ou presque jamais demandés.
Termine par le nombre total de questions comptées par annale, pour que je puisse vérifier.`},
  {id:'fix',cat:'annale',ic:'fact_check',n:'Corriger une annale avec mon cours',d:'Chaque réponse justifiée, avec la page du cours.',need:'l’annale et ton cours',to:'annale',o:['hlq','ex','lang'],v:{ex:'long'},b:v=>`Je te joins une annale et mon cours. Trouve la bonne réponse de chaque question dans le cours et justifie-la. ${FILE}

RÈGLES
${li([{all:'Traite toutes les questions, dans l’ordre.',only:`Traite seulement les questions surlignées. ${HLP}`,not:`Traite seulement les questions non surlignées. ${HLP}`}[v.hlq],'Recopie l’énoncé et les propositions mot pour mot, avec leur numéro.','Le cours fait foi. Donne la page exacte où se trouve la réponse.','Si l’annale indique une réponse différente de celle du cours, garde celle du cours et commence le feedback par « Désaccord avec l’annale : ».','Si le cours n’en parle pas, commence le feedback par « Hors cours : ».',v.lang&&lang(v,'les questions et les explications'),...mine(v)])}

${FMT(v,{keep:'Mets autant de propositions que dans l’annale (3, 4 ou 5).'})}`},
  {id:'cards',cat:'card',ic:'style',n:'Flashcards',d:'Question au recto, réponse courte au verso.',need:'ton cours',to:'cards',o:['hl','nc','cc','st','lang'],b:v=>kia('cards',v,{opt:v.nc,add:[{mix:'',def:'Seulement des définitions et du vocabulaire : le terme d’un côté, sa définition de l’autre.',num:'Seulement des chiffres, dates, valeurs normales, durées, stades et seuils.',why:'Seulement des questions « pourquoi » et « comment » : causes, mécanismes, conséquences.',cmp:'Seulement des différences entre deux notions proches qu’on confond.'}[v.cc]]})},
  {id:'voc',cat:'card',ic:'translate',n:'Vocabulaire à traduire',d:'Les mots importants du document, dans deux langues.',need:'ton document',to:'cards',o:['hl','nc','lang'],v:{lang:'français'},b:v=>kia('cards',Object.assign({},v,{lang:''}),{opt:v.nc,add:[`Fais des cartes de vocabulaire : au recto, le mot ou l’expression tel qu’il est écrit dans le document (avec son article) ; au verso, sa traduction en ${v.lang||'français'}, puis une très courte phrase d’exemple dans la langue du document.`,'Choisis les mots utiles pour comprendre la matière, pas les mots courants.']})},
  {id:'map',cat:'map',ic:'account_tree',n:'Carte mentale',d:'Le plan du cours en branches, ouvert dans ton tableau blanc.',need:'ton cours',to:'map',o:['hl','size','st','lang'],b:v=>kia('map',v,{opt:v.size})},
  {id:'mapcmp',cat:'map',ic:'compare_arrows',n:'Carte pour comparer',d:'Les ressemblances et les différences entre des notions proches.',need:'ton cours',to:'map',o:['hl','size','lang'],ask:'Notions à comparer',v:{size:'court'},b:v=>kia('map',v,{opt:v.size,add:[`Compare ${v.q?v.q:'les notions du document qu’on confond le plus'} : une branche par notion, avec les mêmes critères dans le même ordre (définition, causes, signes ou caractéristiques, exemples), puis une branche « Points communs » et une branche « Comment ne pas les confondre ».`]})},
  {id:'mapann',cat:'map',ic:'hub',n:'Carte de ce qui tombe à l’examen',d:'Seulement les idées demandées dans tes annales.',need:'ton cours et tes annales',to:'map',o:['hlq','size','lang'],b:v=>kia('map',v,{opt:v.size,add:['Les fichiers joints contiennent un cours et des annales. Garde seulement les idées du cours qui répondent à une question d’annale.',{all:'',only:`Ne tiens compte que des questions d’annale surlignées. ${HLP}`,not:`Ne tiens compte que des questions d’annale non surlignées. ${HLP}`}[v.hlq],'Mets les thèmes les plus demandés en premier et écris (x3) à la fin d’une idée demandée trois fois.']})},
  {id:'fiche',cat:'learn',ic:'description',n:'Fiche de révision',d:'Une fiche claire, avec les pièges et l’essentiel à la fin.',need:'ton cours',to:'fiche',o:['hl','long','st','lang'],b:v=>kia('fiche',v,{opt:v.long})},
  {id:'course',cat:'learn',ic:'school',n:'Cours interactif',d:'Le cours en étapes courtes, avec des questions à chaque étape.',need:'ton cours',to:'course',o:['hl','size','st','lang'],b:v=>kia('course',v,{opt:v.size==='detail'?'detail':v.size})},
  {id:'cases',cat:'learn',ic:'clinical_notes',n:'Cas pratiques corrigés',d:'Des situations concrètes façon examen, avec la correction.',need:'ton cours',to:'cases',o:['hl','nk','st','lang'],b:v=>kia('cases',v,{opt:v.nk})},
  {id:'table',cat:'learn',ic:'table',n:'Tableau comparatif',d:'Tout ce qui se ressemble, dans un seul tableau.',need:'ton cours',to:'fiche',o:['hl','lang'],ask:'Notions à comparer',b:v=>`À partir du document joint, fais les tableaux comparatifs utiles pour réviser. ${FILE}

RÈGLES
${li([v.q?`Compare : ${v.q}.`:'Trouve les notions proches qu’on peut confondre et fais un tableau par groupe de notions.',HL[v.hl],'Une colonne par notion, une ligne par critère. Cellules courtes : 2 à 10 mots.','Écris en gras la ligne qui permet de les distinguer à coup sûr.','Sous chaque tableau, une phrase « Pour ne pas confondre : … ».','Uniquement ce qui est dans le document ; une case sans information contient « — ».',lang(v),...mine(v)])}

FORMAT DE LA RÉPONSE
Un seul bloc de code \`\`\`markdown, avec un titre # puis les tableaux. Rien avant, rien après.`},
  {id:'mnemo',cat:'learn',ic:'lightbulb',n:'Moyens de s’en souvenir',d:'Des phrases, images et astuces pour les listes difficiles.',need:'ton cours',to:'fiche',o:['hl','lang'],b:v=>`À partir du document joint, trouve ce qui est difficile à retenir (listes, chiffres, classifications, noms proches) et donne-moi un moyen de m’en souvenir. ${FILE}

RÈGLES
${li([HL[v.hl],'10 à 20 éléments, les plus utiles pour l’examen d’abord.','Pour chacun : ce qu’il faut retenir, l’astuce (phrase, sigle, image ou petite histoire), puis comment l’astuce redonne l’information, lettre par lettre si c’est un sigle.','Vérifie que l’astuce redonne exactement l’information, dans le bon ordre. Si tu n’en trouves pas de bonne, ne mets pas l’élément.','Si une astuce classique existe déjà pour ce sujet, donne-la.',lang(v),...mine(v)])}

FORMAT DE LA RÉPONSE
Un seul bloc de code \`\`\`markdown : un titre #, puis un titre ## par élément. Rien avant, rien après.`},
  {id:'trad',cat:'learn',ic:'g_translate',n:'Traduire mon cours',d:'Une traduction fidèle, avec les termes techniques gardés.',need:'ton cours',to:'fiche',o:['hl','lang'],v:{lang:'français'},b:v=>`Traduis en ${v.lang||'français'} le document joint. ${FILE}

RÈGLES
${li([HL[v.hl],'Traduis tout, sans résumer ni ajouter. Garde les titres, les listes et les tableaux.','Pour chaque terme technique, écris le terme d’origine entre parenthèses la première fois.','Garde les chiffres, unités, sigles et noms propres.','Un passage illisible devient [illisible].',...mine(v)])}

FORMAT DE LA RÉPONSE
Un seul bloc de code \`\`\`markdown. Si tout ne tient pas, arrête-toi à la fin d’une partie et écris SUITE ; quand je réponds « continue », reprends exactement là.`},
  {id:'prof',cat:'talk',ic:'record_voice_over',n:'Explique-moi ce cours',d:'L’IA explique petit à petit et vérifie que tu as compris.',need:'ton cours',to:'',o:['hl','how','st','lang'],b:v=>`Tu es mon professeur particulier. Explique-moi le document joint en discutant avec moi. ${FILE}

COMMENT FAIRE
${li(['Commence par me donner le plan en 3 à 6 parties et demande-moi par laquelle commencer.','Explique une seule idée par message, en 150 mots au plus, puis pose-moi une question pour vérifier que j’ai compris. Attends ma réponse avant de continuer.','Si je me trompe, dis-le clairement, explique où est l’erreur, puis repose la question autrement.',{ex:'Illustre chaque idée avec un exemple concret de la vie de tous les jours.',steps:'Décompose chaque mécanisme étape par étape : ce qui se passe, pourquoi, ce que ça entraîne.',short:'Va au plus court : une phrase pour l’idée, une phrase pour l’exemple.'}[v.how],{debutant:'Je découvre le sujet : définis chaque mot technique avant de l’utiliser.',inter:'Je connais les bases : insiste sur les liens entre les notions.',avance:'Je révise pour l’examen : insiste sur les détails, les exceptions et les pièges.'}[v.st],HL[v.hl],'Reste fidèle au document. Si tu ajoutes une information qui n’y est pas, signale-le.',v.lang?`Parle-moi en ${v.lang}.`:'Parle-moi dans la langue où je t’écris.',...mine(v)])}`},
  {id:'oral',cat:'talk',ic:'forum',n:'Interroge-moi',d:'Des questions une par une, corrigées tout de suite.',need:'ton cours',to:'',o:['who','hl','dif','lang'],b:v=>`Interroge-moi sur le document joint pour préparer mon examen. ${FILE}

COMMENT FAIRE
${li(['Pose une seule question à la fois et attends ma réponse. Ne donne jamais la réponse avant que j’aie essayé.',{ask:'Après chaque réponse : ce qui est juste, ce qui manque, ce qui est faux, puis la réponse complète en 3 lignes au plus.',hint:'Si je me trompe ou si j’hésite, donne d’abord un indice. Donne la réponse seulement après deux essais.',jury:'Joue le jury d’un oral : ton neutre, questions de relance, sans dire tout de suite si c’est juste. Garde ta correction complète pour la fin.'}[v.who],DF[v.dif].replace('chaque question garde une seule réponse incontestable','reste juste'),HL[v.hl],'Alterne questions courtes et questions de raisonnement. Reviens plus tard sur ce que j’ai raté.','Au bout de 10 questions, ou si j’écris « bilan » : une note sur 10, mes points forts, les 3 notions à revoir et les pages à relire.',v.lang?`Parle-moi en ${v.lang}.`:'Parle-moi dans la langue où je t’écris.',...mine(v),'Commence maintenant par la première question.'])}`},
  {id:'redac',cat:'talk',ic:'edit_note',n:'Corrige ma réponse rédigée',d:'Une note, ce qui manque, et une version améliorée.',need:'le sujet, ta réponse et ton cours',to:'',o:['dif','lang'],b:v=>`Voici un sujet et ma réponse, collés à la fin de ce message ou joints. Mon cours est joint si je l’ai. Corrige-moi comme un examinateur juste mais exigeant.

RÉPONDS AVEC
1. Une note sur 10 et la raison en une phrase.
2. Un tableau : ce qui était attendu, si je l’ai dit (oui, en partie, non), où le revoir dans le cours.
3. Mes erreurs, chacune corrigée.
4. Les 3 changements qui me feraient gagner le plus de points.
5. Ma réponse améliorée, en gardant mes idées et mon style, sans rien ajouter qui ne soit pas dans le cours.
${li([{easy:'Sois encourageant : ne relève que les erreurs importantes.',exam:'Note comme à un vrai examen.',hard:'Sois sévère : relève aussi les imprécisions et les tournures vagues.'}[v.dif],v.lang?`Réponds en ${v.lang}.`:'Réponds dans la langue de ma réponse.',...mine(v)])}

SUJET
[COLLE LE SUJET ICI]

MA RÉPONSE
[COLLE TA RÉPONSE ICI]`}
];
const byId=id=>T.find(t=>t.id===id);
const val=(t,x)=>{const s=J('kp_studio',{})[t.id]||{},v={};t.o.forEach(k=>{const c=O[k];let z=x&&x[k]!=null?x[k]:s[k]!=null?s[k]:t.v&&t.v[k]!=null?t.v[k]:c[1];if(!c[2].some(y=>y[0]===String(z)))z=c[1];v[k]=String(z);});['pages','more','q'].forEach(k=>{v[k]=x&&x[k]||'';});return v;};
const text=(t,v)=>t.b(v).replace(/\n{3,}/g,'\n\n').trim();
window.kcStudioText=(id,x)=>{const t=byId(id);return t?text(t,val(t,x)):'';};
window.kcStudioList=()=>T.map(t=>({id:t.id,o:t.o,to:t.to}));

/* ───────── La fenêtre d'un modèle ───────── */
const AIS=[['https://gemini.google.com/app','Gemini'],['https://chatgpt.com/','ChatGPT'],['https://claude.ai/new','Claude']];
const TO={qcm:'Ranger les questions',annale:'Créer l’annale',cards:'Ranger les flashcards',map:'Ouvrir la carte',fiche:'Ranger la fiche',course:'Ouvrir le cours',cases:'Ouvrir les cas'};
window.kcStudioOpen=function(id,x,pid){
  const t=byId(id);if(!t)return;const v=val(t,x);let own=null;
  const seg=k=>{const c=O[k];return `<div class="kst2-o"><span id="kst2-${k}">${c[0]}</span><div class="kst2-c" role="radiogroup" aria-labelledby="kst2-${k}">${c[2].map(([a,l])=>`<button type="button" role="radio" aria-checked="${v[k]===a}" data-o="${k}" data-v="${esc(a)}">${l}</button>`).join('')}</div></div>`;};
  const dl=window.kcDlg({title:t.n,sub:'À joindre : '+t.need,icon:t.ic,
    body:`<div class="kst2"><div class="kst2-l">${t.o.map(seg).join('')}${t.ask?`<label class="kst2-o"><span>${t.ask}</span><input class="fi" data-t="q" maxlength="200" placeholder="Laisse vide pour que l’IA choisisse"></label>`:''}
      <label class="kst2-o"><span>Pages ou thème</span><input class="fi" data-t="pages" maxlength="160" placeholder="Ex. pages 12 à 40, ou Tema 3"></label>
      <label class="kst2-o"><span>Autre demande</span><textarea class="fi" data-t="more" rows="2" maxlength="600" placeholder="Ex. insiste sur les muscles de l’épaule"></textarea></label></div>
      <div class="kst2-r"><div class="kst2-rh"><b>Ton prompt</b><button type="button" class="ul-link" data-s="reset" hidden>Reprendre le texte d’origine</button></div><textarea id="kst2-tx" class="fi" spellcheck="false" aria-label="Texte du prompt" translate="no"></textarea><p class="kst2-tip" hidden>${ic('info')}Si l’IA ne voit pas tes couleurs, envoie-lui des captures d’écran des pages.</p></div></div>`,
    foot:`<button type="button" class="btn btn-g" data-s="keep">${ic('bookmark_add')}<span>${pid?'Mettre à jour':'Garder'}</span></button><span class="kst2-fx"></span>${t.to?`<button type="button" class="btn btn-g" data-s="paste">${ic('content_paste')}<span>J’ai la réponse</span></button>`:''}<button type="button" class="btn btn-p" data-s="copy">${ic('content_copy')}<span>Copier le prompt</span></button>`,
    onOpen(bg){bg.classList.add('kst2-dlg');
      const tx=bg.querySelector('#kst2-tx'),tip=bg.querySelector('.kst2-tip'),rs=bg.querySelector('[data-s=reset]');
      const draw=()=>{tip.hidden=!((v.hl&&v.hl!=='all')||(v.hlq&&v.hlq!=='all')||v.key==='hl');rs.hidden=own==null;if(own==null)tx.value=text(t,v);};
      ['pages','more','q'].forEach(k=>{const i=bg.querySelector(`[data-t="${k}"]`);if(i)i.value=v[k]||'';});if(x&&x.own){own=x.own;tx.value=own;}draw();
      bg.addEventListener('click',async e=>{const b=e.target.closest('[data-o],[data-s]');if(!b)return;
        if(b.dataset.o){const k=b.dataset.o;v[k]=b.dataset.v;b.parentNode.querySelectorAll('button').forEach(y=>y.setAttribute('aria-checked',String(y===b)));const s=J('kp_studio',{});s[t.id]=Object.fromEntries(t.o.map(z=>[z,v[z]]));localStorage.setItem('kp_studio',JSON.stringify(s));
          if(own!=null){own=null;notify('Prompt refait avec tes réglages');}draw();return;}
        const a=b.dataset.s;
        if(a==='reset'){own=null;draw();}
        else if(a==='copy'){copy(tx).then(ok=>{if(!ok)return;let n=bg.querySelector('.kst2-go');if(!n){n=document.createElement('div');n.className='kst2-go';bg.querySelector('.kc-dlg-f').before(n);}
          n.innerHTML=`<span>${ic('check_circle')}Copié. Colle-le dans ton IA et joins ${esc(t.need)}.</span><div>${AIS.map(([u,l])=>`<a href="${u}" target="_blank" rel="noopener">${l}${ic('open_in_new')}</a>`).join('')}</div>`;});}
        else if(a==='paste'){dl.close();setTimeout(()=>window.kcStudioPaste(t.to),220);}
        else if(a==='keep')keep();
      });
      async function keep(){const P=G('prompts',null);if(!Array.isArray(P))return;const ex=pid&&P.find(p=>p.id===pid),k2={t:t.id,v:Object.assign({},v,own!=null?{own}:{})};
        if(ex){ex.content=tx.value;ex.k2=k2;}else{const n=await window.kcPromptIn(bg,t.n);if(n==null)return;P.unshift({id:nid(),name:n,content:tx.value,createdAt:new Date().toISOString(),k2});}
        if(typeof saveAll==='function')saveAll();if(typeof renderPrompts==='function')renderPrompts();notify(ex?'Prompt mis à jour':'Gardé dans « Mes prompts »');}
      bg.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.t;if(k){v[k]=e.target.value.trim();draw();}else if(e.target===tx){own=tx.value;rs.hidden=false;}});
    }});
};
/* nom du prompt, demandé dans la fenêtre même (une seule fenêtre maison à la fois) */
window.kcPromptIn=(bg,def)=>new Promise(res=>{let r=bg.querySelector('.kst2-nm');if(r)r.remove();r=D.createElement('form');r.className='kst2-nm';r.innerHTML=`<label>Nom du prompt<input class="fi" maxlength="60" value="${esc(def)}"></label><button type="submit" class="btn btn-p">Garder</button><button type="button" class="btn btn-g">Annuler</button>`;
  bg.querySelector('.kc-dlg-f').before(r);const i=r.querySelector('input'),end=x=>{r.remove();res(x);};i.focus();i.select();r.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();end(i.value.trim()||def);});r.querySelector('.btn-g').onclick=e=>{e.stopPropagation();end(null);};});
function copy(tx){const old=()=>{tx.focus();tx.select();let ok=false;try{ok=D.execCommand('copy');}catch(e){}if(!ok)notify('Copie refusée : sélectionne le texte et copie-le','err');return ok;};
  return navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(tx.value).then(()=>true,old):Promise.resolve(old());}

/* ───────── Ranger la réponse ───────── */
window.kcStudioPaste=function(to){
  if(to!=='qcm'&&to!=='annale'){window.kiaNew(to,{step:3});return;}
  const F=(G('folders',[])||[]).filter(f=>f.type!=='annales'&&!f.isAnnale&&!(typeof isFolderArchived==='function'&&isFolderArchived(f.id))),C=G('courses',[])||[],ann=to==='annale';let Q=[];
  const cs=f=>C.filter(c=>c.folderId===f),f0=(F.find(f=>f.id===G('curF',null))||F[0]||{}).id||'';
  const dl=window.kcDlg({title:ann?'Créer l’annale':'Ranger les questions',icon:'content_paste',body:`<div class="kst2-p"><textarea class="fi" rows="8" spellcheck="false" placeholder="Colle ici toute la réponse de l’IA" aria-label="Réponse de l’IA" translate="no"></textarea><p class="kst2-m" role="status"></p>
    ${ann?`<label>Nom de l’annale<input class="fi" data-n maxlength="90" placeholder="Anatomie, juin 2026"></label>`:`<div class="kp5-2 kst2-d"><label>Matière<select class="fi" data-f translate="no">${F.map(f=>`<option value="${esc(f.id)}"${f.id===f0?' selected':''}>${esc(f.name)}</option>`).join('')}<option value="">+ Nouvelle matière</option></select></label><label>Cours<select class="fi" data-c translate="no"></select></label></div><label data-nf hidden>Nom de la nouvelle matière<input class="fi" data-n maxlength="60"></label><label data-nc hidden>Nom du nouveau cours<input class="fi" data-k maxlength="90" placeholder="Tema 1"></label>`}</div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok disabled>'+(ann?'Créer l’annale':'Ranger')+'</button>',
    onOpen(bg){bg.classList.add('kp5-dlg');const ta=bg.querySelector('textarea'),m=bg.querySelector('.kst2-m'),ok=bg.querySelector('[data-ok]'),f=bg.querySelector('[data-f]'),c=bg.querySelector('[data-c]');
      const cl=()=>{if(!f)return;c.innerHTML=(f.value?cs(f.value):[]).map(x=>`<option value="${esc(x.id)}"${x.id===G('curC',null)?' selected':''}>${esc(x.name)}</option>`).join('')+'<option value="">+ Nouveau cours</option>';nn();},nn=()=>{if(!f)return;bg.querySelector('[data-nf]').hidden=!!f.value;bg.querySelector('[data-nc]').hidden=!!c.value;};
      if(f){f.onchange=cl;c.onchange=nn;cl();}
      const rd=()=>{const v=ta.value.replace(/^\s*```.*$/gm,'').replace(/^\s*SUITE\s*$/gm,'');try{Q=v.trim()?parseQCM(v).filter(q=>q.answers&&q.answers.filter(Boolean).length>1):[];}catch(e){Q=[];}
        const w=Q.filter(q=>/^(à vérifier|réponse à vérifier|hors cours|désaccord)/i.test(q.expl||'')).length;ok.disabled=!Q.length;m.className='kst2-m'+(Q.length?' ok':v.trim()?' bad':'');m.textContent=Q.length?`${pl(Q.length,'question')} trouvée${Q.length>1?'s':''}${w?` · ${w} à vérifier`:''}. Réponse coupée ? Écris « continue » à l’IA et colle la suite à la fin.`:v.trim()?'Je ne trouve pas de questions. Copie toute la réponse, avec les lignes « Réponse correcte : ».':'';};
      ta.addEventListener('input',rd);setTimeout(()=>ta.focus(),60);},
    onOk(bg){if(!Q.length)return false;const g=s=>{const i=bg.querySelector(s);return i?i.value.trim():'';},nF=G('folders',null),nC=G('courses',null),nQ=G('questions',null);let fid,cid,name;
      if(ann){name=g('[data-n]')||'Annale';fid=nid();cid=nid();nF.push({id:fid,name,color:'#5B8DEF',icon:'📄',isAnnale:true});nC.push({id:cid,folderId:fid,subFolderId:null,name});}
      else{fid=g('[data-f]');if(!fid){fid=nid();nF.push({id:fid,name:g('[data-n]')||'Nouvelle matière',color:'#5B8DEF'});}cid=g('[data-c]');if(!cid){cid=nid();nC.push({id:cid,folderId:fid,subFolderId:null,name:g('[data-k]')||'Nouveau cours'});}name=(nC.find(c=>c.id===cid)||{}).name;}
      Q.forEach(q=>nQ.push({id:nid(),courseId:cid,question:q.question,answers:q.answers,correct:q.correct,expl:q.expl||''}));
      if(typeof saveAll==='function'&&saveAll()===false){notify('Mémoire pleine : rien n’a été rangé','err');return false;}
      notify(`${pl(Q.length,'question')} dans « ${name} »`);setTimeout(()=>{if(ann){showScreen('annales-hub');if(window.kcAhGo)window.kcAhGo('annales');}else openCourse(cid);},200);}});
};

/* ───────── La page Studio ───────── */
let CAT='';
function gallery(){
  const l=$('prompts-list');if(!l)return;let g=$('kst2-g');if(!g){g=D.createElement('section');g.id='kst2-g';l.before(g);g.addEventListener('click',e=>{const c=e.target.closest('[data-cat]'),t=e.target.closest('[data-tp]');if(t)window.kcStudioOpen(t.dataset.tp);else if(c){CAT=c.dataset.cat;gallery();}});}
  g.innerHTML=`<div class="kst2-cats" role="group" aria-label="Catégorie">${[['','Tout']].concat(CATS).map(([k,n])=>`<button type="button" data-cat="${k}" aria-pressed="${CAT===k}">${n}</button>`).join('')}</div>${CATS.filter(c=>!CAT||c[0]===CAT).map(([k,n])=>`<h2 class="k176-sec">${n}</h2><div class="kst2-gr">${T.filter(t=>t.cat===k).map(t=>`<button type="button" class="kst2-t" data-tp="${t.id}">${ic(t.ic)}<span><b>${t.n}</b><small>${t.d}</small></span></button>`).join('')}${k==='qcm'?`<button type="button" class="kst2-t" onclick="kcLotOpen()">${ic('library_add')}<span><b>QCM de plusieurs documents</b><small>Un seul prompt, et le nombre de questions de chaque thème.</small></span></button>`:''}</div>`).join('')}<h2 class="k176-sec kst2-mine">Mes prompts <small>${(G('prompts',[])||[]).length||''}</small></h2>`;
}
const rp=window.renderPrompts;if(typeof rp==='function')window.renderPrompts=function(){const r=rp.apply(this,arguments);gallery();
  const e=D.querySelector('#prompts-list .k176-empty');if(e)e.innerHTML=ic('bookmark')+'<b>Rien pour l’instant</b><p>Ouvre un modèle et touche « Garder dans mes prompts », ou écris le tien avec « Nouveau prompt ».</p>';return r;};
const ep=window.editPrompt;if(typeof ep==='function')window.editPrompt=function(id){const p=(G('prompts',[])||[]).find(x=>x.id===id);if(p&&p.k2&&byId(p.k2.t)){window.kcStudioOpen(p.k2.t,p.k2.v,id);return;}return ep.apply(this,arguments);};
if(D.body.dataset.screen==='prompts')window.renderPrompts();
})();
