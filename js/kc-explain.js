/* ═════ v130 : « Expliquer » — une IA gratuite explique un mot / un passage du cours ═════
   Où : barre de sélection du PDF (Cours ↔ Annales et panneau cours du QCM, kc-pdf-lecteur.js `selBar` → data-sa="ex")
        + bouton dans la petite fenêtre de traduction (kc-pdf-lecteur.js `trPop` → data-tp="ex").
   API : window.kcExplain({term, ctx, course, question, rect}) — term = mots choisis, ctx = texte du cours autour,
         rect = {left,top,right,bottom} de la sélection (pour placer la fenêtre).
   IA (toujours gratuite), dans l'ordre :
     1. Gemini (clé gratuite Google, `KAI` de ai-gemini.js), réponse qui s'écrit au fur et à mesure ;
     2. IA intégrée du navigateur (Chrome, `LanguageModel`, hors ligne) ;
     3. sinon / en cas d'erreur : définition Wikipédia + boutons « Activer l'IA gratuite » et « Demander à ChatGPT / Gemini / Claude »
        (la question est copiée, on la colle sur le site).
   On peut poser d'autres questions sur le même passage (l'IA garde la conversation).
   v211 : un long passage ou une page = une image (capture) + son texte ; réponse point par point (o.page). La fenêtre s'agrandit par ses
   bords et ses coins (sizer, kp_kex_pos {l,t,w,h}) ; double-clic sur le titre = taille et place d'origine.
   Fenêtre #kex (classes .kex-*), translate="no" (le site traduit ne touche pas à la réponse de l'IA). */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=t=>window.KAI&&KAI.md?KAI.md(t):esc(t).replace(/\n/g,'<br>');
const note=(m,k)=>{try{typeof notify==='function'&&notify(m,k||'ok');}catch(e){}};

/* langue de la réponse = langue du site */
function lang(){const c=(window.kcLang&&kcLang.get&&kcLang.get())||'fr';return c;}
function langName(c){try{return new Intl.DisplayNames(['fr'],{type:'language'}).of(c)||'français';}catch(e){return 'français';}}
function prof(){let p='';try{p=localStorage.getItem('kp_prof')||'';p=JSON.parse(p);}catch(e){}
  return ({kine:'kinésithérapie',med:'médecine',dent:'dentaire',veto:'vétérinaire',pharma:'pharmacie',sf:'maïeutique',infi:'soins infirmiers',ergo:'ergothérapie',ortho:'orthophonie',psychomot:'psychomotricité',podo:'podologie',osteo:'ostéopathie'})[p]||'santé';}

/* ── v130 : réglages de la réponse (bouton « tune » de la fenêtre), gardés dans kp_kex ── */
const PARTS=[['sens','Le sens','Ce que ça veut dire, en une ou deux phrases claires.'],
  ['ref','À quoi ça renvoie ici','À quoi ça fait référence ICI, dans ce passage précis du cours (le sens dans ce contexte, et à quoi renvoient les mots comme « il », « celui-ci », « ce dernier », « cette structure »…).'],
  ['ex','Un exemple','Un exemple concret (un patient, une situation clinique, un geste de kiné / de soin).'],
  ['astuce','Une astuce pour retenir','Une astuce courte pour le retenir.'],
  ['trad','La traduction','La traduction du mot / passage en français, en espagnol et en anglais (une ligne chacun).']];
const LENS=[['tres','Résumé','40 mots au maximum : un vrai résumé en 1 ou 2 phrases, sans titres ni liste numérotée.'],
  ['court','Court','110 mots au maximum.'],
  ['long','Détaillé','250 mots au maximum, avec plus de détails et d’explications.']];
const PRESETS=[['resume','Résumé',{len:'tres',parts:['sens','ref']}],['normal','Normal',{len:'court',parts:['sens','ref','astuce']}],
  ['exemples','Exemples',{len:'court',parts:['ref','ex']}],['detail','Détaillé',{len:'long',parts:['sens','ref','ex','astuce']}]];
const DEF={duo:true,len:'court',parts:['sens','ref','astuce'],lang:'site',speed:'fast',perso:''};
const ALANG=[['fr','Français'],['es','Español'],['en','English'],['pt','Português'],['it','Italiano'],['de','Deutsch'],['ar','العربية']];
function cfg(){let c=null;try{c=JSON.parse(localStorage.getItem('kp_kex')||'null');}catch(e){}c=Object.assign({},DEF,c||{});if(!Array.isArray(c.parts))c.parts=DEF.parts.slice();return c;}
function cfgSave(c){try{localStorage.setItem('kp_kex',JSON.stringify(c));}catch(e){}}
/* v224 : juste le nom de chaque langue ; celle du site est en tête (et suit le site s'il change de langue : c.lang='site') */
function langs(){const s=lang(),L=ALANG.slice(),i=L.findIndex(x=>x[0]===s);let x;if(i>=0)x=L.splice(i,1)[0];else{let n=s;try{n=new Intl.DisplayNames([s],{type:'language'}).of(s);}catch(e){}x=[s,n.replace(/^./,c=>c.toUpperCase())];}return [x,...L];}
function ansLang(){const c=cfg();return c.lang&&c.lang!=='site'?c.lang:lang();}

function system(o){
  o=o||(S&&S.o)||{};
  const c=cfg(),L=langName(ansLang());
  /* v135 : « Traduire » une zone entourée à la souris (tableau, schéma, encadré…) */
  if(o.mode==='tr')return `Tu traduis des morceaux de cours de santé (${prof()}) pour un étudiant. Traduis en ${L} TOUT le texte qu'on te donne (ou tout le texte visible sur l'image jointe), fidèlement, sans rien expliquer ni ajouter.
Garde la mise en forme : un tableau reste un tableau Markdown (mêmes lignes et colonnes), une liste reste une liste, les titres restent des titres, les chiffres et unités ne changent pas.
Garde les termes médicaux exacts. Pas d'introduction. Si on te pose ensuite une question, réponds-y simplement en ${L}.`;
  const perso=c.perso&&c.perso.trim()?`\nConsignes personnelles de l'étudiant (à respecter en priorité) : ${c.perso.trim().slice(0,600)}`:'';
  /* v142 : une question de l'annale (bouton « Expliquer » sur la question) */
  /* v232 : question du QCM pas encore corrigée : on aide à comprendre, sans donner la réponse */
  if(o.mode==='q'&&o.hint)return `Tu es un professeur bienveillant qui aide un étudiant en ${prof()} devant une question d'examen (QCM) à laquelle il n'a PAS ENCORE répondu.
Réponds en ${L}, très simplement, comme à un ami. Donne UNIQUEMENT ces parties, dans cet ordre, avec un petit titre en gras :
1. **La question** : ce qu'on te demande vraiment, en une ou deux phrases courtes (signale-le si elle est à la négative).
2. **Les mots à connaître** : les termes difficiles de la question et des propositions, chacun en quelques mots.
3. **Pour réfléchir** : l'idée du cours à avoir en tête.
IMPORTANT : ne dis pas quelle proposition est la bonne, n'en élimine aucune et ne le laisse pas deviner. S'il demande la réponse, dis-lui de répondre d'abord.
Longueur : 110 mots au maximum. N'invente rien. Pas d'introduction. Markdown simple.`+perso;
  if(o.mode==='q')return `Tu es un professeur bienveillant qui aide un étudiant en ${prof()} à comprendre une question d'examen (QCM).
Réponds en ${L}, très simplement, comme à un ami. Donne UNIQUEMENT ces parties, dans cet ordre, avec un petit titre en gras :
1. **La question** : ce qu'on demande vraiment, en une phrase courte et simple (le mot difficile expliqué entre parenthèses s'il y en a un).
2. **La réponse** : la bonne réponse et pourquoi elle est juste (attention aux questions à la négative : « incorrecta », « falsa », « excepto », « fausse »… : la réponse à cocher est alors l'affirmation fausse ; dis-le clairement).
3. **Les autres** : une ligne très courte par autre proposition, pour dire pourquoi ce n'est pas elle.
4. **À retenir** : une phrase ou une astuce.
Longueur : ${c.len==='tres'?'90 mots au maximum':c.len==='long'?'300 mots au maximum':'170 mots au maximum'}.
Appuie-toi d'abord sur le passage du cours s'il est donné. La réponse marquée « ✓ » vient de l'annale : si elle te paraît fausse, dis-le en une phrase sans la changer. N'invente rien. Pas d'introduction. Markdown simple.`+perso;
  /* v176 : un tableau entier → toutes les colonnes, une par une */
  if(o.table)return `Tu es un professeur bienveillant qui aide un étudiant en ${prof()} à comprendre un TABLEAU de son cours.
Le tableau est donné en Markdown, avec ses vraies lignes et colonnes. Réponds en ${L}, très simplement, comme à un ami. Donne UNIQUEMENT ces parties, dans cet ordre, avec un petit titre en gras :
1. **Ce que montre le tableau** : une phrase (ce que comparent les colonnes et les lignes).
2. **Colonne par colonne** (ou ligne par ligne si c'est plus logique) : une puce pour CHACUNE, sans en oublier aucune, avec son nom en gras, ce qu'elle contient et pourquoi en quelques mots.
3. **Ce qui est commun, ce qui change** : ce qui revient dans plusieurs colonnes, et ce qui n'existe que dans une seule (c'est ce qui tombe à l'examen).
4. **À retenir** : une phrase ou une astuce.
Écris les abréviations en entier la première fois. Une case vide veut dire « rien dans le tableau » : ne la remplis pas. N'attribue jamais à une colonne une valeur d'une autre. N'invente rien.
Longueur : ${c.len==='tres'?'100 mots au maximum':c.len==='long'?'380 mots au maximum':'220 mots au maximum'}. Pas d'introduction. Markdown simple.
Pour les questions suivantes, reste sur ce tableau (la longueur peut changer si on te le demande).`+perso;
  /* v211 : une page ou un long passage, envoyé en image comme une capture d'écran */
  if(o.page)return `Tu es un professeur bienveillant. Un étudiant en ${prof()} t'envoie la CAPTURE D'ÉCRAN d'une partie de son cours (image jointe, avec le texte lu dessus pour t'aider). Explique-lui ce qu'il voit, en ${L}, très simplement, comme à un ami.
Donne UNIQUEMENT ces parties, dans cet ordre :
1. **En bref** : une phrase qui dit de quoi parle la capture.
2. **Point par point** : reprends TOUS les points de l'image dans l'ordre (chaque puce, titre, ligne de tableau ou partie d'un schéma, photo comprise si elle sert). Pour chacun, une puce : l'idée en quelques mots en **gras**, puis l'explication avec des mots simples (pourquoi, ce que ça change pour le patient). N'en oublie aucun, ne recopie pas le texte.
3. **À retenir** : 2 ou 3 choses qui tombent à l'examen, ou une astuce.
Écris les abréviations en entier la première fois. Va à la ligne entre chaque point. N'invente rien.
Longueur : ${c.len==='tres'?'130 mots au maximum':c.len==='long'?'550 mots au maximum':'320 mots au maximum'}. Pas d'introduction. Markdown simple.
Pour les questions suivantes, reste sur cette capture (la longueur peut changer si on te le demande).`+perso;
  let parts=PARTS.filter(p=>c.parts.includes(p[0]));if(!parts.length)parts=PARTS.slice(0,2);
  const len=(LENS.find(l=>l[0]===c.len)||LENS[1])[2];
  let s=`Tu es un professeur bienveillant qui aide un étudiant en ${prof()} à comprendre son cours.
On te donne un mot ou un passage qu'il ne comprend pas, avec le texte du cours autour.
Réponds en ${L}, très simplement, comme à un ami. Donne UNIQUEMENT ${parts.length>1?'ces parties, dans cet ordre':'ceci'} :
${parts.map((p,i)=>(parts.length>1?(i+1)+'. ':'- ')+p[2]).join('\n')}
Si c'est une abréviation ou un sigle, donne la forme complète.
Si on t'envoie une IMAGE (morceau de la page du cours : tableau, schéma, radio, graphique), lis-la attentivement : dis ce qu'elle montre, puis explique-la (pour un tableau : ce que comparent les lignes et les colonnes, et les valeurs importantes à retenir).
Longueur : ${len}
Pas d'introduction ni de formule de politesse. Markdown simple : **gras** pour les mots importants.
N'invente rien : si le texte ne suffit pas pour savoir à quoi ça renvoie, dis-le et donne le sens le plus probable en médecine / santé.
Pour les questions suivantes, reste sur ce passage du cours (la longueur peut changer si on te le demande).`;
  /* v219 : mots choisis dans une question du QCM pas encore corrigée */
  if(o.hint)s+=`\nIMPORTANT : le passage vient d'une question de QCM à laquelle l'étudiant n'a PAS ENCORE répondu. Explique le mot ou le passage, mais ne dis pas quelle proposition est la bonne, n'en élimine aucune et ne le laisse pas deviner. S'il demande la réponse, dis-lui de répondre d'abord.`;
  return s+perso;
}
function firstMsg(o){
  let s='';
  if(o.mode==='q')return (o.course?`Cours : ${o.course}\n`:'')+(o.ctx?`Passage du cours relié à cette question :\n"""\n${o.ctx}\n"""\n\n`:'')+`Question de l'annale :\n${o.term}\n\nExplique-moi cette question.`;
  if(o.page)return (o.course?`Cours : ${o.course}\n`:'')+(o.question?`Question du QCM que je suis en train de faire : ${o.question}\n`:'')+`\n[Texte lu dans la zone]\n${o.term}\n\nVoici une capture de mon cours (image jointe). Explique-la-moi point par point.`;
  if(o.table)return (o.course?`Cours : ${o.course}\n`:'')+(o.question?`Question du QCM que je suis en train de faire : ${o.question}\n`:'')+(o.ctx?`\nTexte de la page autour :\n"""\n${o.ctx}\n"""\n`:'')+`\nVoici le tableau de mon cours :\n\n${o.term}\n\nExplique-moi tout ce tableau.`;
  /* v142 : zone entourée qui contient du vrai texte (tableau, question…) : envoyée en texte, la réponse arrive tout de suite */
  if(o.zone)return (o.course?`Cours : ${o.course}\n`:'')+(o.question?`Question du QCM que je suis en train de faire : ${o.question}\n`:'')+(o.ctx?`\nTexte de la page autour :\n"""\n${o.ctx}\n"""\n`:'')+`\nVoici une zone de la page que j'ai entourée (si c'est un tableau, les colonnes peuvent être à la suite) :\n"""\n${o.term}\n"""\nExplique-moi ce qu'elle dit et ce que je dois en comprendre. Si c'est une question de QCM, dis la bonne réponse et pourquoi les autres sont fausses.`;
  if(o.mode==='tr'){if(o.img)return (o.ctx?`Texte lu dans la zone (peut aider) :\n"""\n${o.ctx}\n"""\n\n`:'')+'Traduis tout le texte de cette zone de mon cours (image jointe).';
    return `Traduis ce morceau de mon cours :\n"""\n${o.term}\n"""`;}
  if(o.img){if(o.course)s+=`Cours : ${o.course}\n`;if(o.question)s+=`Question du QCM que je suis en train de faire : ${o.question}\n`;
    if(o.ctx)s+=`\nTexte de la page autour :\n"""\n${o.ctx}\n"""\n`;
    return s+`\nVoici une zone de mon cours (image jointe${o.term&&o.term!=='Zone choisie'?' : '+o.term:''}). Explique-moi ce qu'elle montre et ce que je dois en comprendre.`;}
  if(o.course)s+=`Cours : ${o.course}\n`;
  if(o.question)s+=`Question du QCM que je suis en train de faire : ${o.question}\n`;
  if(o.ctx&&o.ctx.replace(/\s+/g,' ').trim()!==o.term.trim())s+=`\nTexte du cours autour :\n"""\n${o.ctx}\n"""\n`;
  if(o.term.split(/\s+/).length>30)return s+`\nVoici le passage que j'ai choisi :\n"""\n${o.term}\n"""\nExplique-le-moi EN ENTIER, du début à la fin, sans oublier d'idée importante.`;
  s+=`\nJe ne comprends pas : « ${o.term} ». Ça veut dire quoi, et ça fait référence à quoi ici ?`;
  return s;
}

/* ── état de la fenêtre ── */
let S=null;   /* {o, msgs:[{role,text}], eng, ctl, ses, busy} */
const CACHE=new Map();   /* même question, mêmes réglages → réponse tout de suite */

const CHIPS=[['simple','Plus simple','Explique-le encore plus simplement, avec des mots de tous les jours.'],
  ['ex','Un exemple','Donne-moi un exemple concret (un patient, une situation clinique, un geste).'],
  ['mem','Pour retenir','Donne-moi une astuce courte pour le retenir.'],
  ['tr','Traduction','Traduis ce mot / ce passage en français, en espagnol et en anglais, en une ligne chacun.']];

const CHIPS_TR=[['xp','Explique-le','Maintenant, explique-moi simplement ce que ce passage veut dire et ce que je dois en retenir.'],
  ['simple','Plus simple','Reformule cette traduction avec des mots plus simples.'],
  ['mem','Pour retenir','Donne-moi une astuce courte pour retenir ce passage.']];
function norm(o){
  o=Object.assign({term:'',ctx:'',course:'',question:'',rect:null,box:null},o||{});
  if(o.img&&!o.term)o.term='Zone choisie';
  o.term=o.page?String(o.term||'').replace(/[ \t]+/g,' ').trim().slice(0,7000):(o.mode==='tr'||o.mode==='q'||o.zone||o.table)&&!o.img?String(o.term||'').replace(/[ \t]+/g,' ').trim().slice(0,o.table?6000:3000):String(o.term||'').replace(/\s+/g,' ').trim().slice(0,3000);if(!o.term)return null;
  o.ctx=String(o.ctx||'').replace(/[ \t]+/g,' ').trim().slice(0,2600);
  return o;
}
/* ── v176 : un tableau choisi à la souris est remis en lignes et colonnes AVANT de partir à l'IA.
   Avant : les mots étaient lus ligne après ligne (toutes les colonnes mélangées) et coupés à 400 lettres → réponse vague.
   W = mots {t,x0,x1,y0,y1} (fractions de page), ar = largeur / hauteur de la page. null = ce n'est pas un tableau. */
function tableText(W,ar){
  W=(W||[]).filter(w=>w&&String(w.t||'').trim());if(W.length<4)return null;ar=ar||.75;
  const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1],h=med(W.map(w=>w.y1-w.y0));if(!(h>0))return null;
  const cy=w=>(w.y0+w.y1)/2,gx=.95*h/ar,L=[];
  W.slice().sort((a,b)=>cy(a)-cy(b)).forEach(w=>{const l=L[L.length-1];if(l&&Math.abs(cy(w)-l.c)<.45*h)l.w.push(w);else L.push({c:cy(w),w:[w]});});
  const sg=[];
  L.forEach((l,i)=>{l.w.sort((a,b)=>a.x0-b.x0);let s=null,n=0;l.w.forEach(w=>{if(s&&w.x0-s.x1<gx){s.t+=' '+w.t;s.x1=Math.max(s.x1,w.x1);s.y0=Math.min(s.y0,w.y0);s.y1=Math.max(s.y1,w.y1);}else{s={t:w.t,x0:w.x0,x1:w.x1,y0:w.y0,y1:w.y1,li:i};sg.push(s);n++;}});l.n=n;});
  /* puce ou numéro seul devant une phrase : pas une colonne */
  for(let i=sg.length-2;i>=0;i--){const a=sg[i],b=sg[i+1];if(a.li===b.li&&/^([^\p{L}\p{N}]{1,2}|\d{1,2}[.)]|[a-z][.)])$/iu.test(a.t)){b.t=a.t+' '+b.t;b.x0=a.x0;sg.splice(i,1);L[a.li].n--;}}
  const multi=sg.filter(s=>L[s.li].n>1);if(new Set(multi.map(s=>s.li)).size<2)return null;
  /* colonnes = bandes verticales où tombent les morceaux ; un titre très large ne compte pas */
  const bands=src=>{const C=[];src.slice().sort((a,b)=>a.x0-b.x0).forEach(s=>{const c=C[C.length-1];if(c&&s.x0<c.x1-.002)c.x1=Math.max(c.x1,s.x1);else C.push({x0:s.x0,x1:s.x1});});return C;};
  const mw=Math.max(...L.map(l=>l.n)),full=bands(sg.filter(s=>L[s.li].n===mw)),all=bands(multi),C=all.length>=2&&all.length>=full.length?all:full;
  if(C.length<2||C.length>14)return null;
  const wc=med(multi.map(s=>s.t.split(/\s+/).length));if(C.length===2&&wc>=6)return null;   /* texte sur deux colonnes, pas un tableau */
  const free=[],col=C.map(()=>[]);
  sg.forEach(s=>{const hit=C.map((c,i)=>[Math.min(c.x1,s.x1)-Math.max(c.x0,s.x0),i]).filter(z=>z[0]>.004);
    if(hit.length>1&&L[s.li].n===1){free.push(s);return;}
    const m=(s.x0+s.x1)/2;const i=hit.length?hit.sort((a,b)=>b[0]-a[0])[0][1]:C.map((c,k)=>[Math.abs((c.x0+c.x1)/2-m),k]).sort((a,b)=>a[0]-b[0])[0][1];col[i].push(s);});
  C.forEach((c,i)=>col[i].forEach(s=>{c.x0=Math.min(c.x0,s.x0);c.x1=Math.max(c.x1,s.x1);}));   /* largeur réelle, lignes seules comprises */
  if(col.filter(c=>c.length).length<2)return null;
  const build=(lim)=>{
    const B=[];col.forEach((ss,c)=>{let b=null;ss.sort((a,z)=>a.y0-z.y0).forEach(s=>{if(b&&cy(s)-b.lc<lim*h){b.t+=(/-$/.test(b.t)?'':' ')+s.t;b.y1=Math.max(b.y1,s.y1);b.lc=cy(s);}else{b={c,t:s.t,y0:s.y0,y1:s.y1,lc:cy(s)};B.push(b);}});});
    const R=[];B.sort((a,z)=>(a.y1-a.y0)-(z.y1-z.y0)||a.y0-z.y0).forEach(b=>{
      const hit=R.filter(r=>Math.min(r.y1,b.y1)-Math.max(r.y0,b.y0)>.3*h);
      if(!hit.length){const r={y0:b.y0,y1:b.y1,k:[]};r.k[b.c]=b.t;R.push(r);return;}
      hit.forEach(r=>{r.k[b.c]=r.k[b.c]?r.k[b.c]+' '+b.t:b.t;});
      if(hit.length===1){hit[0].y0=Math.min(hit[0].y0,b.y0);hit[0].y1=Math.max(hit[0].y1,b.y1);}});
    return R.sort((a,z)=>a.y0-z.y0);};
  let R=build(1.75);
  if(R.length<3&&L.length>=4)R=build(0);   /* lignes serrées : une ligne de texte = une ligne du tableau */
  if(R.length<2)return null;
  const cl=t=>String(t||'').replace(/\|/g,'/').replace(/\s+/g,' ').trim(),row=r=>'| '+C.map((_,i)=>cl(r.k[i])).join(' | ')+' |';
  const y0=R[0].y0,up=free.filter(s=>s.y1<=y0+h).map(s=>s.t).join(' '),dn=free.filter(s=>s.y1>y0+h).map(s=>s.t).join(' ');
  const head=C.map((_,i)=>cl(R[0].k[i])).filter(Boolean);
  return {C,R:R.map(r=>({y0:r.y0,y1:r.y1})),h,md:(up?up+'\n\n':'')+[row(R[0]),'|'+C.map(()=>'---').join('|')+'|'].concat(R.slice(1).map(row)).join('\n')+(dn?'\n\n'+dn:''),cols:C.length,rows:R.length,head,show:'Tableau : '+(head.length>1?head.join(' · '):C.length+' colonnes, '+R.length+' lignes')};
}
const ckOf=(msgs,o)=>system(o)+'\u0001'+msgs.map(m=>m.role+':'+m.text+(m.img?':'+m.img.length+m.img.slice(-40):'')).join('\u0001');
/* v137 : l'IA démarre AVANT le clic — dès que la souris arrive sur « Expliquer » / « Traduire » (≈ 0,3 à 1 s gagnées).
   Seulement les IA avec clé (Gemini, Groq) ; la réponse qui arrive est reprise telle quelle au clic, sinon jetée après 20 s. */
const PRE=new Map();
function prefetch(o){
  try{
    o=norm(o);if(!o||o.img)return;
    const msgs=[{role:'user',text:firstMsg(o),img:''}],ck=ckOf(msgs,o);
    if(CACHE.has(ck)||PRE.has(ck))return;
    const L=engines({msgs,o}).filter(x=>x.name!=='IA sans clé');if(!L.length)return;
    const P={full:'',eng:'',subs:new Set(),ctls:[],used:false};
    P.p=new Promise((res,rej)=>{let win=null,left=L.length;const errs=[];
      L.forEach(x=>{const c=new AbortController();P.ctls.push(c);
        x.run(c.signal,full=>{if(!win){win=x;P.eng=x.name;P.ctls.forEach(cc=>{if(cc!==c)try{cc.abort();}catch(_){}});}if(win===x){P.full=full;P.subs.forEach(f=>{try{f(full);}catch(_){}});}},()=>{})
          .then(full=>{if(!win&&full){win=x;P.eng=x.name;}if(win===x){res(full);return;}if(--left<=0&&!win)rej(errs[0]||new Error('Aucune réponse'));},
                e=>{if(win===x){rej(e);return;}errs.push(e);if(--left<=0&&!win)rej(errs.find(z=>z&&z.name!=='AbortError')||e);});});});
    P.p.then(full=>{if(full){CACHE.set(ck,full);keep();}},()=>{});
    P.p.catch(()=>{}).finally(()=>setTimeout(()=>{if(PRE.get(ck)===P)PRE.delete(ck);},30000));
    PRE.set(ck,P);
    setTimeout(()=>{if(!P.used&&PRE.get(ck)===P){P.ctls.forEach(c=>{try{c.abort();}catch(_){}});PRE.delete(ck);}},20000);
  }catch(e){}
}
/* v137 : explications gardées d'une visite à l'autre (60 dernières) → le même mot s'explique instantanément */
const KCACHE='kp_kex_cache';
try{const o=JSON.parse(localStorage.getItem(KCACHE)||'null');if(o&&Array.isArray(o))o.forEach(([k,v])=>{if(k&&v)CACHE.set(k,v);});}catch(e){}
let keepT=0;function keep(){clearTimeout(keepT);keepT=setTimeout(()=>{try{localStorage.setItem(KCACHE,JSON.stringify([...CACHE.entries()].slice(-160)));}catch(e){}},800);}
/* v209 : le passage est écrit en entier (il défile s'il est long) ; très long = coupé entre deux mots, jamais dedans */
const cutW=t=>t.length>900?t.slice(0,900).replace(/\s+\S*$/,'')+'…':t;
/* v209 : la fenêtre s'ouvre là où on l'a laissée la dernière fois (kp_kex_pos) ; double-clic sur son titre = à nouveau à côté du texte */
function posGet(){try{const p=JSON.parse(localStorage.getItem('kp_kex_pos')||'null');return p&&(p.l>=0&&p.t>=0||p.w)?p:null;}catch(e){return null;}}
function posKeep(p){const r=p.getBoundingClientRect();try{localStorage.setItem('kp_kex_pos',JSON.stringify(Object.assign({l:Math.round(r.left),t:Math.round(r.top)},p._sz||{})));}catch(e){}}
function posPut(p){
  const q=posGet();if(!q||innerWidth<640)return false;const size=()=>{if(q.w)sized(p,q.w,q.h);};if(!(q.l>=0))return false;const old=p.style.cssText;size();const w=p.offsetWidth,l=Math.max(0,Math.min(q.l,innerWidth-w-8)),t=Math.max(0,Math.min(q.t,innerHeight-(p._sz?p._sz.h+8:230)));
  if(wins().some(x=>x!==p&&x._mv&&Math.abs(x.getBoundingClientRect().left-l)<60&&Math.abs(x.getBoundingClientRect().top-t)<60)){p._sz=null;p.classList.remove('kex-sz');p.style.cssText=old;return false;}   /* une fenêtre est déjà à cette place */
  p._mv=true;Object.assign(p.style,{left:l+'px',top:t+'px',right:'auto',bottom:'auto'});fit(p);return true;
}
function open(o){
  o=norm(o);if(!o)return;
  /* v138 : plusieurs explications côte à côte (réglage « nw ») ; au-delà, la plus ancienne laisse sa place */
  {const mx=innerWidth<640?1:Math.max(1,Math.min(4,cfg().nw||2));const W=wins();while(W.length>=mx)closeW(W.shift());}
  const p=D.createElement('div');p.id='kex';p.className='kex k91-pop';p.setAttribute('translate','no');p.setAttribute('role','dialog');p.setAttribute('aria-label','Explication');
  p.innerHTML=`<div class="kex-h" title="Glisser pour déplacer, tirer un bord ou un coin pour agrandir. Double-clic : taille et place d’origine"><span class="ms kex-ic">${o.mode==='tr'?'translate':'psychology_alt'}</span><b>${o.mode==='tr'?'Traduire':o.mode==='q'&&o.label?'Expliquer '+esc(o.label):'Expliquer'}</b><span class="kex-eng"></span><span style="flex:1"></span>
      ${o.img?'':`<button class="k91-x kex-fb${window.KFAST&&KFAST.hasKey()?' kex-fon':''}" data-kx="fast" title="IA ultra-rapide (Groq, gratuite) : réponses presque instantanées"><span class="ms">bolt</span></button>`}
      <button class="k91-x" data-kx="set" title="Régler les réponses (résumé, exemples, longueur, langue…)"><span class="ms">tune</span></button>
      <button class="k91-x" data-kx="copy" title="Copier l’explication"><span class="ms">content_copy</span></button>
      <button class="k91-x" data-kx="x" title="Fermer (Échap)"><span class="ms">close</span></button></div>
    ${o.img?`<div class="kex-term kex-img" data-kx="zoom" title="Clique pour agrandir ou réduire l’image"><img src="${o.img}" alt="Image envoyée à l’IA"><span class="ms">zoom_in</span></div>`:`<div class="kex-term">« ${esc(cutW(o.show||o.term))} »</div>`}
    <div class="kex-body"></div>
    <div class="kex-chips">${(o.mode==='tr'?CHIPS_TR:CHIPS).map(c=>`<button data-kc="${c[0]}">${c[1]}</button>`).join('')}</div>
    <form class="kex-f"><input class="kex-in" type="text" placeholder="Une autre question sur ce passage…" autocomplete="off" spellcheck="true"><button class="kex-go" type="submit" title="Demander"><span class="ms">arrow_upward</span></button></form>`;
  D.body.appendChild(p);if(o.img)p.classList.add('kex-pg');sizer(p);
  S={o,msgs:[],eng:'',ctl:null,ses:null,busy:false,el:p};p._kx=S;
  /* chaque fenêtre garde sa propre conversation : S = celle qu'on est en train de toucher */
  ['pointerdown','click','submit','input','change','keydown','focusin'].forEach(t=>p.addEventListener(t,()=>{if(p._kx)S=p._kx;},true));
  p.addEventListener('pointerdown',()=>{wins().forEach(w=>w.classList.toggle('kex-top',w===p));},true);
  if(!posPut(p))place(p,o.rect);tile();
  p.addEventListener('pointerdown',e=>e.stopPropagation());
  p.addEventListener('mousedown',e=>e.stopPropagation());
  p.addEventListener('click',onClick);
  p.querySelector('.kex-f').addEventListener('submit',e=>{e.preventDefault();const i=p.querySelector('.kex-in'),v=i.value.trim();if(!v||S.busy)return;i.value='';ask(v);});
  p.querySelector('.kex-in').addEventListener('keydown',e=>e.stopPropagation());
  p.querySelector('.kex-body').addEventListener('wheel',()=>{if(p._kx)p._kx.up=true;},{passive:true});
  drag(p);
  ask(firstMsg(o),true,'',o.img||'');
}
const wins=()=>[...D.querySelectorAll('.kex')];
const live=me=>!!me&&me.el._kx===me&&me.el.isConnected;
function closeW(p){
  const me=p&&p._kx;if(me){try{me.ctl&&me.ctl.abort();}catch(e){}try{me.ctl2&&me.ctl2.abort();}catch(e){}try{me.ses&&me.ses.destroy&&me.ses.destroy();}catch(e){}p._kx=null;}
  if(p)p.remove();const W=wins();S=W.length?W[W.length-1]._kx:null;tile();
}
function close(){wins().forEach(closeW);}
/* v138 : partage de la place — 2, 3 ou 4 fenêtres rangées côte à côte en bas, sans cacher toute la page.
   Une fenêtre déplacée à la main (p._mv) reste où on l'a mise ; seule sa hauteur est limitée. */
function tile(){
  const W=wins().filter(p=>!p.classList.contains('kex-sheet'));if(!W.length)return;
  if(W.length===1){const p=W[0];if(p.classList.contains('kex-tl')){p.classList.remove('kex-tl','kex-sm');if(!p._sz)p.style.width=p.style.maxHeight='';if(!p._mv){p.style.top=p.style.bottom='';place(p,p._kx&&p._kx.o.rect);}fit(p);}return;}
  const A=W.filter(p=>!p._mv);W.forEach(p=>{p.classList.add('kex-tl');if(p._mv&&!p._sz){p.style.maxHeight='46vh';fit(p);}});if(!A.length)return;
  const bx=A.map(p=>p._kx&&p._kx.o.box).filter(Boolean).pop(),g=10;
  let L=8,Rr=innerWidth-8;if(bx&&bx.right-bx.left>=560){L=bx.left+8;Rr=bx.right-8;}
  const n=A.length,per=Math.max(1,Math.min(n,Math.floor((Rr-L+g)/(270+g)))),rows=Math.ceil(n/per);
  const w=Math.min(400,Math.floor((Rr-L-g*(per-1))/per)),hm=Math.floor(Math.min(innerHeight*(rows>1?.36:.48),rows>1?300:420));
  A.forEach((p,i)=>{const c=i%per,rw=Math.floor(i/per),inRow=Math.min(per,n-rw*per),tw=inRow*w+(inRow-1)*g;
    p.classList.toggle('kex-sm',w<340);p.style.width=w+'px';p.style.maxHeight=hm+'px';p.style.top='auto';
    p.style.left=Math.round(L+(Rr-L-tw)/2+c*(w+g))+'px';p.style.bottom=(12+(rows-1-rw)*(hm+g))+'px';});
}
/* v167 : juste à côté de la question / du mot — dessous, sinon au-dessus, sinon collée sur le côté (avant : à l'autre bout de l'écran) */
function paneOf(r){
  const cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2;
  for(const id of ['ca-scroll-annale','ca-scroll-course']){const e=D.getElementById(id);if(!e)continue;const b=e.getBoundingClientRect();if(b.width>80&&b.height>80&&cx>=b.left&&cx<=b.right&&cy>=b.top-60&&cy<=b.bottom+60)return b;}
  return null;
}
function place(p,r){
  if(innerWidth<640){p.classList.add('kex-sheet');return;}
  r=r||{left:innerWidth/2,right:innerWidth/2,top:innerHeight/3,bottom:innerHeight/3};
  const o=S&&S.o||{},w=p.offsetWidth,hMax=Math.min(o.page||o.img?700:580,innerHeight*(o.page||o.img?.84:.76)),NEED=Math.min(o.page||o.img?460:330,innerHeight*.55),pn=paneOf(r),bx=o.box||pn,g=8;
  const T0=Math.max(56,pn?pn.top+4:0),B0=innerHeight-10,top=Math.max(T0,Math.min(r.top,B0)),bot=Math.min(B0,Math.max(r.bottom,T0)),L0=bx&&bx.right-bx.left>=w+16?Math.max(8,bx.left+8):8,R0=bx&&bx.right-bx.left>=w+16?Math.min(innerWidth-8,bx.right-8):innerWidth-8;
  /* cadre large (une question) : alignée à droite, sous les boutons ; un mot : centrée dessus */
  const x=Math.max(L0,Math.min(r.right-r.left>w?r.right-w:(r.left+r.right)/2-w/2,R0-w)),below=B0-bot-g,above=top-g-T0,st=p.style,put=(l,t,b,h)=>{st.left=Math.round(l)+'px';st.right='auto';st.top=t==null?'auto':Math.round(t)+'px';st.bottom=b==null?'':Math.round(b)+'px';st.maxHeight=Math.round(Math.min(hMax,h))+'px';};
  if(below>=NEED){put(x,bot+g,null,below);return;}
  if(above>=NEED){put(x,null,innerHeight-top+g,above);return;}
  const y=Math.max(T0,Math.min(r.top,B0-hMax));
  if(r.right+g+w<=innerWidth-8){put(r.right+g,y,null,B0-y);return;}
  if(r.left-g-w>=8){put(r.left-g-w,y,null,B0-y);return;}
  /* pas la place à côté : par-dessus, mais jamais une fenêtre écrasée (v211) */
  if(below>=above)put(x,Math.max(T0,B0-Math.max(below,NEED+60)),null,Math.max(below,NEED+60));else put(x,T0,null,Math.max(above,NEED+60));
}
function fit(p){
  if(p&&p._sz&&!p.classList.contains('kex-sheet')){const r=p.getBoundingClientRect();if(r.bottom>innerHeight-4)p.style.top=Math.round(Math.max(4,innerHeight-8-r.height))+'px';if(r.right>innerWidth-4)p.style.left=Math.round(Math.max(4,innerWidth-8-r.width))+'px';return;}
  if(p&&p._mv&&!p.classList.contains('kex-sheet')){const t=p.getBoundingClientRect().top,h=innerHeight-8-t;if(h<200)p.style.top=Math.max(8,innerHeight-208)+'px';p.style.maxHeight=Math.round(Math.min(700,Math.max(200,h),p.classList.contains('kex-tl')?innerHeight*.46:1e4))+'px';return;}   /* v209 : posée à la main = elle ne bouge plus, c'est sa hauteur qui s'adapte */
  if(!p||p.classList.contains('kex-sheet')||(p.classList.contains('kex-tl')&&!p._mv))return;const b=p.getBoundingClientRect();if(b.bottom>innerHeight-8)p.style.top=Math.round(Math.max(8,innerHeight-8-b.height))+'px';}
/* v211 : agrandir ou réduire par un bord ou un coin */
function sized(p,w,h){w=Math.max(300,Math.min(w,innerWidth-16));h=Math.max(260,Math.min(h,innerHeight-16));p._sz={w:Math.round(w),h:Math.round(h)};p.classList.add('kex-sz');p.style.width=p._sz.w+'px';p.style.height=p._sz.h+'px';p.style.maxHeight='none';}
function sizer(p){
  ['n','s','w','e','nw','ne','sw','se'].forEach(d=>{const h=D.createElement('i');h.className='kex-rz kex-rz-'+d;h.dataset.d=d;p.appendChild(h);let st=null;
    h.addEventListener('pointerdown',e=>{if(p.classList.contains('kex-sheet')||e.button)return;const r=p.getBoundingClientRect();st={id:e.pointerId,x:e.clientX,y:e.clientY,l:r.left,t:r.top,r:r.right,b:r.bottom};h.setPointerCapture(e.pointerId);e.preventDefault();p.classList.add('kex-rzing');});
    h.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;let {l,t,r,b}=st;
      if(!p._mv){p._mv=true;p.style.bottom='';p.classList.remove('kex-tl','kex-sm');}
      if(d.includes('w'))l=Math.max(4,Math.min(l+dx,r-300));if(d.includes('e'))r=Math.min(innerWidth-4,Math.max(r+dx,l+300));
      if(d.includes('n'))t=Math.max(4,Math.min(t+dy,b-260));if(d.includes('s'))b=Math.min(innerHeight-4,Math.max(b+dy,t+260));
      sized(p,r-l,b-t);p.style.left=Math.round(l)+'px';p.style.top=Math.round(t)+'px';p.style.right='auto';});
    const end=e=>{if(st&&e.pointerId===st.id){st=null;p.classList.remove('kex-rzing');if(p._sz){posKeep(p);tile();}}};h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
  });
}
function drag(p){
  const h=p.querySelector('.kex-h');let st=null;
  h.addEventListener('pointerdown',e=>{if(e.target.closest('button')||p.classList.contains('kex-sheet'))return;const r=p.getBoundingClientRect();st={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId,x0:e.clientX,y0:e.clientY};h.setPointerCapture(e.pointerId);e.preventDefault();});
  h.addEventListener('pointermove',e=>{if(!st||e.pointerId!==st.id)return;if(!st.on){if(Math.abs(e.clientX-st.x0)+Math.abs(e.clientY-st.y0)<5)return;st.on=true;if(!p._mv){p._mv=true;p.style.bottom='';if(!p._sz)p.style.maxHeight='';tile();}}p.style.left=Math.round(Math.max(0,Math.min(e.clientX-st.x,innerWidth-80)))+'px';p.style.top=Math.round(Math.max(0,Math.min(e.clientY-st.y,innerHeight-40)))+'px';});
  const end=e=>{if(st&&e.pointerId===st.id){if(st.on){fit(p);posKeep(p);}st=null;}};h.addEventListener('pointerup',end);
  h.addEventListener('dblclick',e=>{if(e.target.closest('button')||p.classList.contains('kex-sheet'))return;try{localStorage.removeItem('kp_kex_pos');}catch(_){}p._mv=false;p._sz=null;p.classList.remove('kex-sz');p.style.width=p.style.height=p.style.top=p.style.bottom=p.style.maxHeight='';S=p._kx||S;place(p,p._kx&&p._kx.o.rect);tile();note('Taille et place d’origine : la fenêtre s’ouvrira à côté du texte');});h.addEventListener('pointercancel',end);
}
function onClick(e){
  const k2=e.target.closest('[data-k2]');
  if(k2){const tw=k2.closest('.kex-a')&&k2.closest('.kex-a')._tw;if(!tw)return;tw.sel=+k2.dataset.k2;if(tw.sel&&tw.run&&tw.st!=='ok'&&tw.st!=='run')tw.run();twDraw(tw);fit(S.el);return;}
  const x=e.target.closest('[data-kx]');
  if(x){const a=x.dataset.kx;
    if(a==='x'){closeW(S.el);return;}
    if(a==='set'){setToggle();return;}
    if(a==='zoom'){const z=x.classList.toggle('big');x.querySelector('.ms').textContent=z?'zoom_out':'zoom_in';fit(S.el);return;}
    if(a==='apply'){setToggle(false);redo();return;}
    if(a==='reset'){cfgSave(Object.assign({},DEF));setDraw();return;}
    if(a==='copy'){const tw=S.tw,t=tw&&tw.sel&&tw.txt?tw.txt:lastAnswer();if(t&&navigator.clipboard)navigator.clipboard.writeText(t).then(()=>note('Explication copiée')).catch(()=>{});return;}
    if(a==='key'){keyThenRetry();return;}
    if(a==='fast'){fastThenRetry();return;}
    if(a==='retry'){retry();return;}
    if(a==='gpt'||a==='gem'||a==='cl'){relay(a);return;}
    return;}
  const c=e.target.closest('[data-kc]');
  if(c&&!S.busy){const k=(S.o.mode==='tr'?CHIPS_TR:CHIPS).find(z=>z[0]===c.dataset.kc);if(k)ask(k[2],false,k[1]);}
}
/* panneau de réglages (remplace la conversation tant qu'il est ouvert) */
function setToggle(on){
  if(!S)return;const p=S.el;on=on==null?!p.classList.contains('kex-setting'):on;
  p.classList.toggle('kex-setting',on);let box=p.querySelector('.kex-set');
  if(!on){if(box)box.remove();return;}
  if(!box){box=D.createElement('div');box.className='kex-set';p.querySelector('.kex-term').after(box);
    box.addEventListener('click',setClick);box.addEventListener('change',setChange);
    box.addEventListener('input',e=>{if(e.target.matches('.kex-perso')){const c=cfg();c.perso=e.target.value;cfgSave(c);}});
    box.addEventListener('keydown',e=>e.stopPropagation());}
  setDraw();
}
function setDraw(){
  const box=S&&S.el.querySelector('.kex-set');if(!box)return;const c=cfg();
  const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  const pr=PRESETS.find(z=>z[2].len===c.len&&same(z[2].parts,c.parts));
  box.innerHTML=`<div class="kex-lab">Style en un clic</div>
    <div class="kex-seg">${PRESETS.map(z=>`<button data-ks="preset" data-v="${z[0]}" class="${pr&&pr[0]===z[0]?'on':''}">${z[1]}</button>`).join('')}</div>
    <div class="kex-lab">Longueur</div>
    <div class="kex-seg">${LENS.map(l=>`<button data-ks="len" data-v="${l[0]}" class="${c.len===l[0]?'on':''}">${l[0]==='tres'?'Très court':l[1]}</button>`).join('')}</div>
    <div class="kex-lab">Dans la réponse</div>
    <div class="kex-tg">${PARTS.map(x=>`<button data-ks="part" data-v="${x[0]}" class="${c.parts.includes(x[0])?'on':''}"><span class="ms">${c.parts.includes(x[0])?'check_box':'check_box_outline_blank'}</span>${x[1]}</button>`).join('')}</div>
    <div class="kex-lab">Vitesse</div>
    <div class="kex-seg"><button data-ks="speed" data-v="fast" class="${c.speed!=='smart'?'on':''}"><span class="ms">bolt</span>Rapide</button><button data-ks="speed" data-v="smart" class="${c.speed==='smart'?'on':''}"><span class="ms">psychology</span>Plus réfléchie</button></div>
    <div class="kex-fast">${window.KFAST&&KFAST.hasKey()?'<span class="ms">bolt</span><span>IA ultra-rapide <b>activée</b> (Groq)</span><button data-kx="fast">Gérer</button>':'<span class="ms">bolt</span><span>Réponses presque instantanées avec l’IA ultra-rapide <b>Groq</b> (gratuite)</span><button class="kex-pri" data-kx="fast">Activer</button>'}</div>
    <div class="kex-lab">Qui répond</div>
    <div class="kex-seg"><button data-ks="duo" data-v="1" class="${c.duo!==false?'on':''}" title="Groq et Gemini expliquent tous les deux : tu passes de l’un à l’autre">Les 2 IA</button><button data-ks="duo" data-v="0" class="${c.duo===false?'on':''}">La plus rapide</button></div>
    ${c.duo!==false&&!duo()?`<div class="kex-fast"><span class="ms">key</span><span>Pour avoir les deux avis, active aussi <b>${window.KAI&&KAI.hasKey()?'Groq':'Gemini'}</b> (gratuit)</span><button data-kx="${window.KAI&&KAI.hasKey()?'fast':'key'}">Activer</button></div>`:''}
    <div class="kex-lab">Fenêtres côte à côte</div>
    <div class="kex-seg">${[1,2,3,4].map(n=>`<button data-ks="nw" data-v="${n}" class="${(c.nw||2)===n?'on':''}">${n}</button>`).join('')}</div>
    <div class="kex-lab">Langue de la réponse</div>
    <select class="kex-sel">${langs().map(l=>`<option value="${l[0]}"${ansLang()===l[0]?' selected':''}>${esc(l[1])}</option>`).join('')}</select>
    <div class="kex-lab">Mes consignes <small>(facultatif)</small></div>
    <textarea class="kex-perso" rows="2" placeholder="Ex. : fais un petit tableau, compare avec ce qu’on voit en France, mets des émojis…">${esc(c.perso||'')}</textarea>
    <div class="kex-acts"><button data-kx="reset"><span class="ms">restart_alt</span>Par défaut</button><span style="flex:1"></span><button class="kex-pri" data-kx="apply"><span class="ms">refresh</span>Réexpliquer</button></div>`;
}
function setClick(e){
  const b=e.target.closest('[data-ks]');if(!b)return;const c=cfg(),v=b.dataset.v;
  if(b.dataset.ks==='preset'){const z=PRESETS.find(x=>x[0]===v);if(z){c.len=z[2].len;c.parts=z[2].parts.slice();}}
  else if(b.dataset.ks==='len')c.len=v;
  else if(b.dataset.ks==='speed')c.speed=v;
  else if(b.dataset.ks==='nw')c.nw=+v;
  else if(b.dataset.ks==='duo')c.duo=v==='1';
  else if(b.dataset.ks==='part'){c.parts=c.parts.includes(v)?c.parts.filter(x=>x!==v):PARTS.map(x=>x[0]).filter(x=>x===v||c.parts.includes(x));if(!c.parts.length)c.parts=[v];}
  cfgSave(c);setDraw();
}
function setChange(e){if(e.target.matches('.kex-sel')){const c=cfg();c.lang=e.target.value===lang()?'site':e.target.value;cfgSave(c);}}
/* réexpliquer le même passage avec les nouveaux réglages (la conversation repart de zéro) */
function redo(){
  if(!S)return;try{S.ctl&&S.ctl.abort();}catch(e){}try{S.ses&&S.ses.destroy&&S.ses.destroy();}catch(e){}
  S={o:S.o,msgs:[],eng:'',ctl:null,ses:null,busy:false,el:S.el};S.el._kx=S;   /* nouvel état : une réponse encore en route ne s'écrit plus ici */
  busy(S,false);S.el.querySelector('.kex-body').innerHTML='';setEng(S,'');
  ask(firstMsg(S.o),true,'',S.o.img||'');
}
function lastAnswer(){if(!S)return '';for(let i=S.msgs.length-1;i>=0;i--)if(S.msgs[i].role==='model')return S.msgs[i].text;return '';}

/* ── affichage de la conversation ── */
function turn(me,label){
  const b=me.el.querySelector('.kex-body');
  if(label){const q=D.createElement('div');q.className='kex-q';q.textContent=label;b.appendChild(q);}
  const a=D.createElement('div');a.className='kex-a';a.innerHTML='<span class="kex-dots"><i></i><i></i><i></i></span>';b.appendChild(a);
  b.scrollTop=b.scrollHeight;return a;
}
function setEng(me,t){if(!me)return;me.eng=t;const e=me.el.querySelector('.kex-eng');if(e)e.textContent=t?'· '+t:'';}
function busy(me,on){me.busy=on;me.el.classList.toggle('kex-busy',on);}

async function ask(text,first,label,img){
  if(!S)return;const me=S;
  me.up=false;me.msgs.push({role:'user',text,img:img||''});
  const a=turn(me,first?'':(label||text));busy(me,true);
  const ck=ckOf(me.msgs,me.o),tw=me.tw={a,ck,main:'',who:'',oth:'',txt:'',st:'',sel:0,run:null};a._tw=tw;
  const show=t=>{if(!live(me))return;tw.main=t;twDraw(tw);fit(me.el);const b=me.el.querySelector('.kex-body');if(first){if(!me.up)b.scrollTop=0;}else if(!me.up&&b.scrollHeight-b.scrollTop-b.clientHeight<120)b.scrollTop=Math.min(b.scrollHeight,a.offsetTop-b.offsetTop-30);};
  let out=null,err=null;
  if(CACHE.has(ck)){out=CACHE.get(ck);tw.who=CACHE.get(ck+WHO)||'';tw.lazy=true;setEng(me,'déjà expliqué');}
  else if(PRE.has(ck)){   /* v137 : réponse déjà en route depuis le survol du bouton */
    const P=PRE.get(ck);P.used=true;if(P.full)show(P.full);if(P.eng)setEng(me,P.eng+', gratuit');
    const sub=t=>{show(t);if(P.eng)setEng(me,P.eng+', gratuit');};P.subs.add(sub);
    me.ctl={abort(){P.ctls.forEach(c=>{try{c.abort();}catch(_){}});}};
    try{out=await P.p;}catch(e){out=null;}P.subs.delete(sub);PRE.delete(ck);tw.who=P.eng;
    if(!live(me))return;
  }
  /* v135 : COURSE entre les IA gratuites — Groq (ultra-rapide), Gemini, et l'IA sans clé (Pollinations) partent
     ensemble ; la première qui écrit gagne, les autres sont coupées. Avant : l'une après l'autre (jusqu'à 30 s). */
  if(!out){
    try{out=await race(me,show,a);}
    catch(e){if(e&&e.name==='AbortError')return;err=e;out=null;}
  }
  /* dernier recours : IA intégrée du navigateur */
  if(!out&&live(me)&&!img){
    try{out=await browserAI(me,text,show);if(out&&live(me))setEng(me,'IA du navigateur, gratuite');}catch(e){if(!err)err=e;out=null;}
  }
  if(!live(me))return;
  busy(me,false);
  if(out){const M=me.msgs.slice();CACHE.set(ck,out);if(tw.who)CACHE.set(ck+WHO,tw.who);while(CACHE.size>200)CACHE.delete(CACHE.keys().next().value);keep();me.msgs.push({role:'model',text:out});show(out);second(me,tw,M);return;}
  me.msgs.pop();   /* la question reste à poser (bouton Réessayer / copier vers un autre site) */
  me.pending={text,first,label,img};
  await noAI(me,a,err,first);
}
/* ── v142 : l'avis des DEUX IA (Groq et Gemini) sur le même passage, dans deux petits onglets au-dessus de la réponse ── */
const WHO='\u0002qui',ALT='\u0002alt',BIG=/^(Gemini|Groq)$/;
const duo=()=>cfg().duo!==false&&!!(window.KAI&&KAI.hasKey())&&!!(window.KFAST&&KFAST.hasKey());
function twDraw(tw){
  const tabs=tw.oth?`<div class="kex-two">${[tw.who||'1re réponse',tw.oth].map((n,i)=>`<button type="button" data-k2="${i}" class="${tw.sel===i?'on':''}"><span class="ms">${/Groq/.test(n)?'bolt':'auto_awesome'}</span>${esc(n)}${i&&tw.st==='run'?'<i></i>':''}</button>`).join('')}</div>`:'';
  const t=tw.sel?tw.txt:tw.main;
  tw.a.innerHTML=tabs+(t?md(t):tw.sel&&tw.st==='err'?`<span class="kex-wait">${esc(tw.oth)} n’a pas répondu cette fois. Clique encore sur son nom pour réessayer.</span>`:'<span class="kex-dots"><i></i><i></i><i></i></span>');
}
function second(me,tw,M){
  if(!tw.a||tw.st==='ok'||tw.st==='run')return;
  if(!duo()||me.o.mode==='tr'||M.some(m=>m.img))return;
  const L=engines({msgs:M,o:me.o}).filter(x=>BIG.test(x.name)),x=L.find(y=>y.name!==(tw.who||'Groq'));if(!x)return;
  tw.oth=x.name;
  const go=()=>{if(tw.st==='run'||tw.st==='ok')return;
    if(CACHE.has(tw.ck+ALT)){tw.txt=CACHE.get(tw.ck+ALT);tw.st='ok';twDraw(tw);return;}
    tw.st='run';tw.txt='';twDraw(tw);const c=new AbortController();me.ctl2=c;
    x.run(c.signal,full=>{if(!live(me))return;tw.txt=full;if(tw.sel)twDraw(tw);},()=>{}).then(full=>{if(!full)throw new Error('vide');tw.txt=full;tw.st='ok';CACHE.set(tw.ck+ALT,full);keep();if(live(me)){twDraw(tw);fit(me.el);}},()=>{tw.st='err';if(live(me))twDraw(tw);});};
  tw.run=go;
  if(tw.lazy&&!CACHE.has(tw.ck+ALT)){twDraw(tw);return;}   /* réponse déjà gardée : la 2e IA n'est appelée que si on clique */
  go();
}
/* les moteurs de la course */
function engines(me){
  const hasImg=me.msgs.some(m=>m.img),gem=!!(window.KAI&&KAI.hasKey()),gq=!!(window.KFAST&&KFAST.hasKey());
  const textMsgs=me.msgs.map(m=>({role:m.role,text:m.text}));
  const zoneText=/\[Texte lu dans la zone\]/.test((me.msgs[0]&&me.msgs[0].text)||'')&&!(me.o.page&&String(me.o.term).split(/\s+/).length<12);
  const L=[],sys=system(me.o);
  if(gem)L.push({name:'Gemini',delay:0,run:(signal,onText,onStatus)=>KAI.stream({system:sys,contents:me.msgs.map(m=>({role:m.role,parts:[{text:m.text}].concat(m.img?[{inlineData:{mimeType:(m.img.match(/^data:([^;]+)/)||[])[1]||'image/jpeg',data:m.img.split(',')[1]}}]:[])})),temperature:.4,fast:cfg().speed!=='smart',signal,onText,onStatus})});
  /* une image → Gemini ; sans sa clé, l'IA sans clé reçoit le texte lu dans la zone */
  /* v224 : Groq ne répond pas aux images → il n'est plus appelé ni affiché dès qu'il y en a une */
  if(gq&&!hasImg)L.push({name:'Groq',delay:0,run:(signal,onText)=>KFAST.groq({system:sys,msgs:textMsgs,signal,onText,maxTokens:me.o.page?2200:cfg().len==='long'||me.o.mode==='tr'||me.o.table?1600:900})});
  if(hasImg&&(gem||!zoneText))return L;
  if(window.KFAST)L.push({name:'IA sans clé',delay:(gem||gq)?2600:0,run:(signal,onText)=>KFAST.free({system:sys+(hasImg?'\nIMPORTANT : l’image ne t’a pas été transmise. Appuie-toi UNIQUEMENT sur le texte lu donné par l’étudiant, n’invente rien de ce que l’image pourrait montrer ; si le texte est insuffisant, dis-le.':''),msgs:textMsgs,signal,onText})});
  return L;
}
function race(me,show,a){
  const L=engines(me);
  if(!L.length)return Promise.reject(Object.assign(new Error('Aucune IA'),{kind:window.KAI&&KAI.hasKey()?'other':'nokey'}));
  return new Promise((resolve,reject)=>{
    let win=null,over=false,left=L.length;const errs=[],ctls=new Map(),timers=[];
    const fin=(v,e)=>{if(over)return;over=true;timers.forEach(clearTimeout);ctls.forEach((c,x)=>{if(x!==win)try{c.abort();}catch(_){}});v!=null?resolve(v):reject(e);};
    me.ctl={abort(){ctls.forEach(c=>{try{c.abort();}catch(_){}});const e=new Error('aborted');e.name='AbortError';fin(null,e);}};
    const startNow=()=>{timers.forEach(clearTimeout);L.forEach(x=>{if(!x.on)start(x);});};
    const start=x=>{if(over||win||x.on)return;x.on=true;const c=new AbortController();ctls.set(x,c);
      x.run(c.signal,full=>{if(over||!live(me))return;if(!win){win=x;if(me.tw)me.tw.who=x.name;setEng(me,x.name+', gratuit');ctls.forEach((cc,y)=>{if(y!==x)try{cc.abort();}catch(_){}});timers.forEach(clearTimeout);}if(win===x)show(full);},
        s=>{if(s&&live(me)&&!win&&!a.textContent.trim())a.innerHTML=`<span class="kex-wait">${esc(s)}</span>`;})
       .then(full=>{if(over)return;if(!win&&full){win=x;if(me.tw)me.tw.who=x.name;setEng(me,x.name+', gratuit');}if(win===x){fin(full);return;}left--;if(!left&&!win)fin(null,errs[0]||new Error('Aucune réponse'));},
             e=>{if(over)return;if(win===x){fin(null,e);return;}if(!(e&&e.name==='AbortError'))errs.push(e);left--;
               if(!left&&!win){const k=errs.find(z=>z&&z.kind==='key');fin(null,k||errs.find(z=>z&&z.kind!=='nokey')||errs[0]);}else if(!win)startNow();});};
    L.forEach(x=>{if(x.delay)timers.push(setTimeout(()=>start(x),x.delay));else start(x);});
  });
}
async function retry(){if(!S||!S.pending||S.busy)return;const p=S.pending;S.pending=null;const a=S.el.querySelector('.kex-body .kex-a:last-child');if(a){const q=a.previousElementSibling;a.remove();if(q&&q.classList.contains('kex-q'))q.remove();}ask(p.text,p.first,p.label,p.img);}
async function fastThenRetry(){if(!window.KFAST||!S)return;const me=S;me.el.style.visibility='hidden';
  let ok=false;try{ok=await KFAST.openKeyDialog();}catch(e){}
  if(!live(me))return;me.el.style.visibility='';S=me;fastBtn();setDraw();if(ok&&KFAST.hasKey()){if(S.pending)retry();else note('IA ultra-rapide activée : la prochaine explication sera instantanée');}}
function fastBtn(){const b=S&&S.el.querySelector('[data-kx="fast"].k91-x');if(b)b.classList.toggle('kex-fon',!!(window.KFAST&&KFAST.hasKey()));}
async function keyThenRetry(){if(!window.KAI||!S)return;const me=S;me.el.style.visibility='hidden';   /* la fenêtre de la clé (z-index 9800) passe devant */
  let ok=false;try{ok=await KAI.openKeyDialog();}catch(e){}
  if(!live(me))return;me.el.style.visibility='';S=me;if(ok&&KAI.hasKey()){setDraw();if(S.pending)retry();}}

/* IA intégrée de Chrome (gratuite, hors ligne) : la session garde la conversation */
async function browserAI(me,text,show){
  const LM=window.LanguageModel||(window.ai&&window.ai.languageModel);if(!LM)return null;
  if(!me.ses){
    const av=LM.availability?await LM.availability():((await LM.capabilities()).available);
    if(!/^(available|readily)$/.test(String(av)))return null;
    const init={initialPrompts:[{role:'system',content:system(me.o)}]};
    try{me.ses=await LM.create(Object.assign({expectedOutputs:[{type:'text',languages:[ansLang()]}]},init));}
    catch(e){me.ses=await LM.create(init);}
    if(!live(me)){try{me.ses.destroy();}catch(e){}return null;}
  }
  let full='';
  if(me.ses.promptStreaming){
    const st=me.ses.promptStreaming(text);
    for await(const ch of st){if(!live(me))return null;const c=String(ch);full=c.startsWith(full)&&full?c:full+c;show(full);}
  }else{full=String(await me.ses.prompt(text)||'');}
  return full.trim()||null;
}

/* pas d'IA disponible (ou erreur) : définition Wikipédia + comment avoir une vraie explication, gratuite */
async function noAI(me,a,err,first){
  const noKey=!(window.KAI&&KAI.hasKey()),bad=err&&err.kind==='key'&&!/Groq/.test(err.message||''),badG=err&&err.kind==='key'&&/Groq/.test(err.message||'');
  const noFast=!me.o.img&&!(window.KFAST&&KFAST.hasKey());   /* v224 : Groq ne lit pas les images : on ne le propose pas */
  const why=badG?'Ta clé Groq est refusée : remets-en une (c’est gratuit).':bad?'Ta clé Google gratuite est refusée : remets-en une (c’est gratuit).'
    :noKey?'Pour que l’IA t’explique ce passage, active l’IA gratuite de Google (une seule fois, 1 minute, sans carte bancaire).'
    :esc((err&&err.message)||'L’IA n’a pas pu répondre.');
  a.innerHTML=`<div class="kex-no"><span class="ms">info</span><div>${why}</div></div>
    <div class="kex-acts">${noFast||badG?'<button class="kex-pri" data-kx="fast"><span class="ms">bolt</span>Activer l’IA ultra-rapide</button>':''}${noKey||bad?'<button class="'+(noFast?'':'kex-pri')+'" data-kx="key"><span class="ms">key</span>Activer Gemini</button>':''}<button data-kx="retry"><span class="ms">refresh</span>Réessayer</button></div>
    <div class="kex-or">ou copie la question et colle-la sur :</div>
    <div class="kex-acts"><button data-kx="gpt">ChatGPT</button><button data-kx="gem">Gemini</button><button data-kx="cl">Claude</button></div>
    <div class="kex-wiki"></div>`;
  setEng(me,'');fit(me.el);
  if(first&&!me.o.img&&me.o.mode!=='tr'&&me.o.term.split(/\s+/).length<=5){
    const w=await wiki(me.o.term);const box=a.querySelector('.kex-wiki');
    if(w&&box&&box.isConnected)box.innerHTML=`<div class="kex-wt"><span class="ms">menu_book</span>Wikipédia (définition générale, pas liée à ton cours)</div><div>${esc(w.t)}</div>`;
  }
}
async function wiki(term){
  const t=String(term||'').trim().replace(/[«»"“”.,;:!?()]/g,'').trim();if(!t||t.length>80)return null;
  const title=t.charAt(0).toUpperCase()+t.slice(1);
  const L=[...new Set([lang(),'fr','es','en'])];
  for(const l of L){
    try{
      const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),5000);
      const r=await fetch(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`,{signal:ctl.signal});clearTimeout(tm);
      if(!r.ok)continue;const j=await r.json();
      if(j.type!=='standard'||!j.extract)continue;
      const s=j.extract.split(/(?<=[.!?])\s+/).slice(0,3).join(' ');if(s.length>20)return {t:s,l};
    }catch(e){}
  }
  return null;
}
/* copier toute la question (consignes + passage + conversation) puis ouvrir le site choisi */
async function relay(k){
  if(!S)return;
  const msgs=S.msgs.slice();if(S.pending)msgs.push({role:'user',text:S.pending.text});
  const txt=system()+'\n\n'+msgs.map(m=>(m.role==='model'?'Réponse : ':'')+m.text).join('\n\n');
  let ok=false;try{await navigator.clipboard.writeText(txt);ok=true;}catch(e){}
  const url={gpt:'https://chatgpt.com/',gem:'https://gemini.google.com/app',cl:'https://claude.ai/new'}[k];
  window.open(url,'_blank','noopener');
  note(ok?'Question copiée : colle-la sur le site (Ctrl + V ou ⌘ + V)':'Copie impossible : sélectionne le texte à la main',ok?'ok':'warn');
}

D.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('kex')){const t=e.target;if(t&&t.closest&&t.closest('.kai-dlg-bg'))return;const W=wins();closeW(W[W.length-1]);e.stopPropagation();}},true);
addEventListener('resize',()=>{if(wins().length>1){if(innerWidth>=640){wins().forEach(p=>{p._mv=false;posPut(p);});tile();return;}while(wins().length>1)closeW(wins()[0]);}const p=$('kex');if(!p)return;p.classList.toggle('kex-sheet',innerWidth<640);if(innerWidth>=640){const r=p.getBoundingClientRect();if(r.right>innerWidth||r.bottom>innerHeight){if(!p._mv||!posPut(p))place(p,null);}}});

window.kcExplain=open;
window.kcExplain.close=close;
window.kcExplain.prefetch=prefetch;
window.kcTableText=tableText;
window._kexDbg={system,firstMsg,state:()=>S,wiki};
})();
