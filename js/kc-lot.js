/* =========================================================
   kc-lot.js — « Plusieurs documents » : une seule consigne pour 8 PDF (22 déc. 2026)
   Demande : garder ma consigne du Studio, joindre plusieurs documents d'un coup, choisir pour chaque thème le nombre
   et le genre de questions, ou un nombre automatique selon les pages (coefficient au choix).
   kcLotOpen({src, dest}) ouvre la fenêtre #kc-dlg.klt-dlg en 3 étapes :
     1 Documents  : consigne (prompts du Studio), PDF / PPTX / DOCX → pages comptées ici, rien n'est envoyé ;
                    nombre = pages × coefficient, borné par « au moins » / « au plus » (auto), ou écrit à la main ;
                    « Séparer par thème » : un gros PDF devient un document par Tema (readCourse + kcTocDetect).
     2 Envoyer    : consigne + PLAN (build), à copier, puis les fichiers à joindre soi-même sur le site de l'IA.
     3 Ranger     : réponse collée en une ou plusieurs fois (read), lue par parseQCM, rangée grâce aux lignes
                    « === DOC n : nom === » ; compteur reçu / demandé, demande du reste (missing), un cours par document.
   Stockage : kp_lot (lot en cours, avec les questions déjà reçues), kp_lot_cfg (coefficient, au moins, au plus).
   v198 (24 déc. 2026) : kcLotDl = même calcul et même consigne depuis « Télécharger / extraire » (kc-pdf-outils.js) ;
     titres reconnus par numéro de Tema ou par nom (nameIdx) ; kcLotOpen({step:3}) et kcLotOpen({text}) = ranger directement.
   Script classique. Styles : kc-lot.css.
   ========================================================= */
(function(){
'use strict';
const D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d;}catch(e){return d;}};
const JS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const nid=()=>typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

/* ───────── Données ───────── */
const KIND=[
  ['','Comme ma consigne',''],
  ['def','Connaissances','questions directes de connaissance (définitions, structures, mécanismes)'],
  ['cas','Cas cliniques','cas cliniques et mises en situation courtes'],
  ['mix','Moitié cas, moitié cours','environ la moitié de cas cliniques, l’autre moitié de questions directes'],
  ['num','Chiffres et valeurs','valeurs, chiffres, normes, classifications et stades à connaître'],
  ['dif','Difficiles, avec pièges','questions difficiles, qui jouent sur les confusions classiques'],
  ['exa','Comme à l’examen','les notions les plus susceptibles de tomber à l’examen'],
  ['own','Autre, je l’écris…','']
];
const CFG0={coef:.5,min:15,max:0};
const cfg=()=>Object.assign({},CFG0,J('kp_lot_cfg',{}));
let L=null,FILES=new Map(),W=null,saveT=0;   /* L : le lot ; FILES : id du document → fichier (seulement en mémoire) */
const blank=()=>({v:1,step:1,src:'',docs:[],dest:'',got:{},last:'',sent:0});
function load(){const l=J('kp_lot',null);return l&&Array.isArray(l.docs)?Object.assign(blank(),l):blank();}
function save(now){clearTimeout(saveT);const f=()=>JS('kp_lot',L&&(L.docs.length||L.src)?L:null);if(now)f();else saveT=setTimeout(f,350);}
function auto(d){const c=cfg();if(!d.pages)return Math.max(1,c.min||10);let n=Math.ceil(d.pages*c.coef-1e-9);if(c.min)n=Math.max(n,c.min);if(c.max)n=Math.min(n,Math.max(c.max,1));return Math.max(1,n);}
const want=d=>d.n==null?auto(d):d.n;
const total=()=>L.docs.reduce((s,d)=>s+want(d),0);
const got=d=>L.got[d.id]||[];
const studio=()=>(G('prompts',[])||[]).filter(p=>p&&String(p.content||'').trim());
const files=()=>[...new Set(L.docs.map(d=>d.file).filter(Boolean))];

/* ───────── La consigne ───────── */
const DEF=`Tu es un professeur expert. À partir des documents joints, écris des questions de QCM, dans la même langue que chaque document.

Règles :
- Une seule bonne réponse par question, 4 propositions A, B, C, D de longueur proche.
- Mauvaises réponses plausibles (confusions classiques), jamais « toutes les réponses » ni « aucune ».
- Seulement les notions importantes du cours ; place la bonne réponse au hasard (pas toujours B).
- Après chaque question, une explication courte qui justifie la bonne réponse, avec la page entre parenthèses.`;
/* ═════ v231 : la consigne du site se règle ═════
   window.kcSiteCw : {set, cfg, text, panel}. Choix gardés : kp_cw {hl, dif, gen, opt, exp, lang, plus}. Panneau posé sous la tuile « Consigne du site » (kcPromptTiles, kc-menus.js), dans
   « Télécharger / extraire » et dans « QCM de plusieurs documents ». Sans réglage, le texte est celui d'avant (DEF). */
const SW=[
  ['hl','Quoi cibler',[['','Tout le cours'],['plus','Surtout mes surlignages'],['only','Seulement mes surlignages'],['no','Ignorer les surlignages']]],
  ['gen','Genre',[['','Un peu de tout'],['def','Connaissances'],['cas','Cas cliniques'],['mix','Moitié cas, moitié cours'],['num','Chiffres et valeurs']]],
  ['dif','Difficulté',[['','Normale'],['fac','Facile'],['dif','Difficile, avec pièges'],['exa','Comme à l’examen']]],
  ['opt','Réponses proposées',[['3','3'],['','4'],['5','5']]],
  ['exp','Explication',[['','Courte'],['long','Détaillée'],['src','Phrase du cours']]],
  ['lang','Langue',[['','Celle du cours'],['français','Français'],['espagnol','Espagnol'],['anglais','Anglais']]]
];
const cw=()=>{const o=J('kp_cw',{}),r={plus:String(o.plus||'')};SW.forEach(([k,,V])=>{r[k]=V.some(v=>v[0]===o[k])?o[k]:'';});return r;},cwN=()=>{const c=cw();return SW.filter(([k])=>c[k]).length+(c.plus.trim()?1:0);};
const HLT={plus:'- Les passages surlignés ou annotés dans les documents sont les plus importants : au moins les trois quarts des questions portent dessus. Le reste vient des autres notions importantes.',
  only:'- Fais des questions seulement sur les passages surlignés ou annotés (toutes les couleurs). Le texte autour sert à comprendre, jamais à poser une question. S’il y a trop peu de surlignages pour le nombre demandé, dis-le en une ligne et arrête-toi : n’invente rien.',
  no:'- Ne tiens aucun compte des surlignages, des couleurs ni des notes écrites sur les pages : choisis les questions d’après le contenu du cours seulement.'};
const DFT={fac:'- Niveau facile : une seule notion par question, les idées de base du cours.',dif:'- Niveau difficile : joue sur les confusions classiques et les détails qui changent la réponse, sans jamais être ambigu.',exa:'- Écris comme à l’examen : les notions les plus susceptibles de tomber, avec le style et la précision d’un vrai sujet.'};
function siteText(){
  const c=cw(),n=+c.opt||4,LT='ABCDE'.slice(0,n).split('').join(', ').replace(/, (.)$/,' et $1'),gen=c.gen&&(KIND.find(k=>k[0]===c.gen)||[])[2];if(!cwN())return DEF;
  return `Tu es un professeur expert. À partir des documents joints, écris des questions de QCM, ${c.lang?'en '+c.lang+' (même si le document est dans une autre langue ; garde entre parenthèses les termes techniques du document)':'dans la même langue que chaque document'}.

Règles :
- Une seule bonne réponse par question, ${n} propositions ${LT} de longueur proche.
- Mauvaises réponses plausibles (confusions classiques), jamais « toutes les réponses » ni « aucune ».
- ${c.hl==='only'?'Place':'Seulement les notions importantes du cours ; place'} la bonne réponse au hasard (pas toujours B).
${[HLT[c.hl],gen&&'- Genre de questions : '+gen+'.',DFT[c.dif]].filter(Boolean).map(x=>x+'\n').join('')}- Après chaque question, ${c.exp==='long'?'une explication détaillée (3 à 5 phrases) : pourquoi la bonne réponse est juste et pourquoi chacune des autres est fausse, avec la page entre parenthèses.':c.exp==='src'?'une explication : la phrase exacte du cours qui donne la réponse, entre guillemets, avec la page entre parenthèses.':'une explication courte qui justifie la bonne réponse, avec la page entre parenthèses.'}${c.plus.trim()?'\n- '+c.plus.trim().replace(/\s*\n+\s*/g,'\n- '):''}`;
}
const fmtN=()=>{const n=+cw().opt||4;return n===4?FMT:n===3?FMT.replace('\nD. Proposition',''):FMT.replace('D. Proposition','D. Proposition\nE. Proposition');};
let CWM=0;   /* « Plus de réglages » ouvert */
function cwPanel(box){
  const c=cw(),more=CWM||SW.slice(3).some(([k])=>c[k]);box.className='k231-cw';box.innerHTML=(more?SW:SW.slice(0,3)).map(([k,t,V])=>`<div class="k231-cr"><span id="k231-${k}">${t}</span><div role="radiogroup" aria-labelledby="k231-${k}">${V.map(v=>`<button type="button" role="radio" aria-checked="${c[k]===v[0]}" data-cw="${k}" data-cv="${esc(v[0])}">${v[1]}</button>`).join('')}</div></div>`).join('')
    +(more?'':'<p class="k231-cf"><button type="button" class="k212-nl" data-cwm>Plus de réglages</button></p>')+`<label class="k231-ct"><span>Ajouter une demande</span><input type="text" data-cwp maxlength="400" autocomplete="off" placeholder="Ex. : insiste sur les innervations" value="${esc(c.plus)}"></label><p class="k231-cf"><button type="button" class="k212-nl" data-cws>Voir la consigne</button>${cwN()?'<button type="button" class="k212-nl" data-cwr>Remettre comme au départ</button>':''}</p><textarea class="k231-cv" readonly spellcheck="false" hidden aria-label="Texte de la consigne du site"></textarea>`;
  const put=o=>{JS('kp_cw',Object.assign(J('kp_cw',{}),o));const t=box.querySelector('.k231-cv');if(!t.hidden)t.value=siteText();box.dispatchEvent(new CustomEvent('kc-cw',{bubbles:true}));};
  if(box._cw)return;box._cw=1;
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
    if(b.dataset.cw){const k=b.dataset.cw;put({[k]:b.dataset.cv});const v=!box.querySelector('.k231-cv').hidden;cwPanel(box);if(v){const t=box.querySelector('.k231-cv');t.hidden=false;t.value=siteText();}const f=box.querySelector(`[data-cw="${k}"][aria-checked=true]`);if(f)f.focus({preventScroll:true});}
    else if(b.dataset.cwm!=null){CWM=1;cwPanel(box);const f=box.querySelector('[data-cw=opt]');if(f)f.focus({preventScroll:true});}
    else if(b.dataset.cwr!=null){JS('kp_cw',null);CWM=0;cwPanel(box);put({});}
    else if(b.dataset.cws!=null){const t=box.querySelector('.k231-cv');t.hidden=!t.hidden;t.value=siteText();b.textContent=t.hidden?'Voir la consigne':'Cacher la consigne';}});
  box.addEventListener('input',e=>{if(e.target.dataset.cwp!=null)put({plus:e.target.value});});
  box.addEventListener('keydown',e=>{if(!/^Arrow/.test(e.key)||!e.target.dataset.cw)return;const B=[...e.target.parentElement.children],i=B.indexOf(e.target);e.preventDefault();e.stopPropagation();B[(i+(/Right|Down/.test(e.key)?1:-1)+B.length)%B.length].click();});
}
window.kcSiteCw={cfg:cw,text:siteText,panel:cwPanel,n:cwN};
const FMT=`Écris le résultat en texte brut dans un bloc de code, exactement sous cette forme (une ligne vide entre deux questions) :
1. Texte de la question ?
A. Proposition
B. Proposition
C. Proposition
D. Proposition
Réponse correcte : B
Feedback : Explication courte`;
function base(){const p=L.src&&studio().find(x=>String(x.id||x.name)===String(L.src));let t=p?String(p.content):siteText();
  t=t.replace(/\s*\[\s*(?:COLLEZ?|INS[ÉE]REZ?|METS?|METTEZ)\b[^\]]*\]\s*$/i,'').trim();
  return /r[ée]ponse\s*correcte\s*:/i.test(t)?t:t+'\n\n'+(p?FMT:fmtN());}
function kindOf(d){if(d.kind==='own')return (d.note||'').trim();const k=KIND.find(x=>x[0]===d.kind);return k?k[2]:'';}
const head=(d,i)=>`=== DOC ${i+1} : ${d.name} ===`;
function where(d){return (d.file?`fichier « ${d.file} »`:'')+(d.a?`${d.file?', ':''}seulement les pages ${d.a} à ${d.b} du fichier`:d.pages?`${d.file?' ':''}(${pl(d.pages,'page')})`:'');}
function build(){
  const n=L.docs.length;
  return `Je te joins ${n>1?n+' documents':'un document'}. À la fin de ce message, un PLAN donne le nombre et le genre de questions pour chacun : il remplace tout autre nombre de questions écrit dans la consigne.

———— CONSIGNE ————
${base()}

———— PLAN ————
${L.docs.map((d,i)=>{const k=kindOf(d),w=where(d);return `DOC ${i+1} : ${d.name}${w?'\n- Source : '+w:''}\n- Nombre de questions : exactement ${want(d)}${k?'\n- Genre de questions : '+k:''}`;}).join('\n\n')}

Total : ${pl(total(),'question')}.

———— COMMENT RÉPONDRE ————
- Traite tous les documents, un par un, dans l’ordre du plan. N’en saute aucun et ne réduis aucun nombre.
- Les questions d’un document viennent seulement de ce document et couvrent tout son contenu, du début à la fin.
- Avant les questions de chaque document, écris cette ligne, seule et sans la changer (exemple pour le premier) :
${head(L.docs[0]||{name:''},0)}
- Recommence la numérotation à 1 pour chaque document.
- Garde les mots « Réponse correcte : » et « Feedback : » en français, même si les questions sont dans une autre langue.
- Si tout ne tient pas dans une seule réponse, arrête-toi à la fin d’une question et écris SUITE. Quand je répondrai « continue », réécris la ligne === DOC … === du document en cours et reprends à la question suivante, sans rien répéter.
- N’ajoute ni introduction, ni commentaire, ni résumé.`;
}
function missing(){return L.docs.map((d,i)=>({d,i,g:got(d).length,w:want(d)})).filter(x=>x.g<x.w);}
function askRest(){
  const M=missing();
  return `Il manque des questions. Garde exactement la même consigne, le même format et les mêmes documents, et écris seulement ceci, sans répéter une question déjà donnée :

${M.map(x=>{const k=kindOf(x.d);return `${head(x.d,x.i)}\n${x.g?`encore ${pl(x.w-x.g,'question')}, numérotées de ${x.g+1} à ${x.w}`:pl(x.w,'question')+', numérotées à partir de 1'}${x.d.a?` (pages ${x.d.a} à ${x.d.b})`:''}${k?` ; genre : ${k}`:''}`;}).join('\n\n')}

Écris la ligne === DOC … === avant les questions de chaque document. Si tout ne tient pas, écris SUITE et attends que je réponde « continue ».`;
}

/* ───────── Lire la réponse ───────── */
const QST=/^\W{0,4}(?:\d+\s*[.)]|question\s*\d+|q\s*\d+\s*[.):-])/i;
const THW='TH[EÈ]ME|TEMA|CHAPITRE|CHAPTER|CAP[IÍ]TULO|UNIDAD|UNIT|LECCI[OÓ]N|LE[CÇ]ON|BLOQUE|PARTIE';
const HRE=new RegExp('^([\\s#=*_\\-–—>\\[(«"\']*)(DOC(?:UMENT)?|'+THW+')\\s*(?:n\\s*[°º]\\s*)?(\\d{1,3})(?!\\d)\\s*(.*)$','i');
/* « (20 questions) », « — 20 preguntas » en fin de titre ne font pas partie du nom */
const trimT=s=>s.replace(/[\s=*_#\])»"']+$/,'').replace(/^[\s:=|.)\]\-–—*_·•]+/,'').replace(/\s*[(\[·:,\-–—]*\s*\d+\s*(?:questions?|preguntas?)\s*[)\]]*$/i,'').trim();
/* titre d'un document : {w: mot, n: numéro, nm: nom}. next = les 3 lignes non vides d'après */
function titleOf(line,next,known){
  const m=line.match(HRE),q=(next||[]).some(x=>QST.test(x));if(line.length>220)return null;
  if(m){const doc=/^doc/i.test(m[2]);
    if(doc?!/[#=*\[]/.test(m[1])&&!q:!(q||(next||[]).some(x=>/^\W*DOC\b/i.test(x)))||(!doc&&!/[#=*\[]/.test(m[1])&&!QST.test(next[0]||'')))return null;   /* « Tema 3 … » au milieu d'une explication */
    return {doc,w:m[2],n:+m[3],nm:trimT(m[4])};}
  /* titre sans numéro (« ## Obstrucción Urinaria »), juste avant une question */
  if(/^\s*(?:#{1,6}\s|={2,}|\*\*)/.test(line)&&QST.test((next||[])[0]||'')&&!QST.test(line)&&!/r[ée]ponse|respuesta|feedback|explica/i.test(line)){const t=trimT(line.replace(/^[\s#=*_]+/,''));if(norm(t).length>5)return {t:1,nm:t};}
  /* même chose sans aucun signe : seulement si la ligne entière est la fin du nom d'un document */
  if(known&&line.length<120&&QST.test((next||[])[0]||'')&&!QST.test(line)){const nm=trimT(line),k=norm(nm);if(k.length>5&&L.docs.some(d=>norm(d.name)===k||norm(d.name).endsWith(' '+k)))return {t:1,nm};}
  return null;
}
/* de quel document parle ce titre ? nom exact, puis numéro de Tema (deux fois le même numéro : le nom tranche), puis nom seul */
function nameIdx(h){
  const N=L.docs.map(d=>norm(d.name)),nm=norm(h.nm),full=h.w&&!h.doc?norm(h.w+' '+h.n+' '+h.nm):nm;
  if(!nm&&(h.doc||h.t))return -1;
  let k=N.findIndex(x=>x&&(x===nm||x===full));if(k>=0)return k;
  const t=h.t?null:h.doc?numIn(h.nm):h.n;
  if(t!=null){const C=N.map((x,i)=>i).filter(i=>numIn(L.docs[i].name)===t);if(C.length===1)return C[0];
    if(C.length){const W=full.split(' ').filter(w=>w.length>3),sc=i=>W.filter(w=>N[i].includes(w)).length;return C.sort((a,b)=>sc(b)-sc(a)||a-b)[0];}}
  if(nm.length>5){const C=N.map((x,i)=>i).filter(i=>N[i].endsWith(' '+nm)||(N[i].length>5&&nm.endsWith(' '+N[i])));if(C.length===1)return C[0];}
  return -1;
}
function headOf(line,next){
  const h=titleOf(line,next,true);if(!h)return null;
  if(h.doc&&!h.nm)return L.docs[h.n-1]?h.n-1:null;
  const k=nameIdx(h);if(k>=0)return k;
  return h.doc&&L.docs[h.n-1]?h.n-1:null;
}
const nextOf=(A,k)=>{const o=[];for(let j=k+1;j<A.length&&j<k+9&&o.length<3;j++)if(A[j].trim())o.push(A[j].trim());return o;};
function chunks(text){
  let t=String(text||'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ');
  if(/r[ée]ponse\s*correcte|respuesta\s*correcta|bonne\s*r[ée]ponse/i.test(t))t=t.replace(/\*\*/g,'');
  const A=t.split('\n').filter(l=>!/^\s*(```|~~~)/.test(l)),out=[{i:null,l:[]}];
  A.forEach((l,k)=>{const h=headOf(l.trim(),nextOf(A,k));if(h!=null)out.push({i:h,l:[]});else if(!/^\W*(suite|continue)\W*$/i.test(l))out[out.length-1].l.push(l);});
  return out.map(c=>({i:c.i,l:c.l,q:c.l.length?parseQCM(c.l.join('\n')):[]})).filter(c=>c.q.length);
}
const firstNo=c=>{for(const l of c.l){const m=l.trim().match(/^\W{0,3}(?:question\s*|q\s*)?(\d+)\s*[.):-]/i);if(m)return +m[1];}return 0;};
/* → {add, dup, guess, by} ; range les questions dans L.got */
function read(text){
  if(/————\s*PLAN\s*————/.test(text))return {err:'C’est ta consigne, pas la réponse de l’IA. Copie ce que l’IA a écrit.'};
  const C=chunks(text),R={add:0,dup:0,guess:false};
  if(!C.length)return {err:'Aucune question reconnue. Il faut un numéro devant chaque question, A. B. C. D. devant les propositions et « Réponse correcte : B ».'};
  const put=(d,qs)=>{const g=L.got[d.id]||(L.got[d.id]=[]),S=new Set(g.map(q=>norm(q.question+' '+q.answers.join(' '))));
    qs.forEach(q=>{const k=norm(q.question+' '+q.answers.join(' '));if(S.has(k)){R.dup++;return;}S.add(k);
      /* question coupée en fin de réponse, redonnée en entier dans la suite : la version complète la remplace */
      const j=g.findIndex(x=>(x.noKey||q.noKey)&&norm(x.question)===norm(q.question));
      if(j>=0){if(g[j].noKey&&!q.noKey)g[j]=q;R.dup++;return;}
      g.push(q);R.add++;});L.last=d.id;};
  C.forEach(c=>{
    if(c.i!=null){put(L.docs[c.i],c.q);if(L.docs[c.i].txt)L.docs[c.i].n=got(L.docs[c.i]).length;return;}
    if(L.docs.length===1){put(L.docs[0],c.q);return;}
    const li=L.docs.findIndex(d=>d.id===L.last);
    if(li>=0){   /* suite sans titre : le document en cours, ou le suivant s'il est complet et que ça repart à 1 */
      const nx=L.docs[li+1],full=got(L.docs[li]).length>=want(L.docs[li]);
      if(full&&nx&&firstNo(c)<=1){R.guess=true;put(nx,c.q);}else put(L.docs[li],c.q);return;}
    /* aucun titre du tout : la numérotation qui repart, sinon les nombres demandés */
    R.guess=true;const P=[[]];let prev=0;
    c.l.forEach(l=>{const m=l.trim().match(/^(?:question\s*|q\s*)?(\d+)\s*[.):-]\s+\S/i);if(m){const n=+m[1];if(n<=prev&&n===1)P.push([]);prev=n;}P[P.length-1].push(l);});
    const S=P.map(x=>parseQCM(x.join('\n'))).filter(x=>x.length);
    if(S.length>1&&S.length<=L.docs.length){S.forEach((q,k)=>put(L.docs[k],q));return;}
    let k=0;L.docs.forEach((d,j)=>{const n=j===L.docs.length-1?c.q.length-k:want(d),q=c.q.slice(k,k+n);k+=n;if(q.length)put(d,q);});
  });
  return R;
}

/* ───────── Lire les fichiers (nombre de pages seulement) ───────── */
const cleanName=f=>f.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)||'Document';
async function countPages(f){
  if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){
    if(typeof pdfjsLib==='undefined')throw new Error('lecteur PDF absent');
    const task=pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}),pdf=await task.promise,n=pdf.numPages;try{await task.destroy();}catch(e){}return n;}
  if(/\.(pptx|docx)$/i.test(f.name))await KNeed('zip').catch(()=>{});
  if(/\.(pptx|docx)$/i.test(f.name)&&window.JSZip){
    const z=await window.JSZip.loadAsync(f),s=Object.keys(z.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x)).length;if(s)return s;
    const a=z.file('docProps/app.xml'),x=a?await a.async('string'):'',m=x.match(/<Pages>(\d+)<\/Pages>/);return m?+m[1]:0;}
  return 0;
}
async function addFiles(list){
  const F=[...list].filter(f=>/\.(pdf|pptx|docx|txt)$/i.test(f.name)||f.type==='application/pdf');
  if(!F.length){notify('Choisis des PDF, PowerPoint (.pptx) ou Word (.docx)','err');return;}
  F.sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}));
  const N=[];
  F.forEach(f=>{if(L.docs.some(d=>d.file===f.name)){const d=L.docs.find(x=>x.file===f.name);FILES.set(d.id,f);return;}   /* déjà là : on retrouve juste le fichier */
    const d={id:nid(),name:cleanName(f.name),file:f.name,pages:0,n:null,kind:'',note:'',dest:'',wait:1};L.docs.push(d);FILES.set(d.id,f);N.push([d,f]);});
  draw();
  for(const [d,f] of N){try{d.pages=await countPages(f);}catch(e){console.warn('[lot] pages',f.name,e);}
    if(!d.pages)d.ask=1;delete d.wait;if(W&&L.docs.includes(d))refresh(d);}
  save();
}
async function splitThemes(d,btn){
  const f=FILES.get(d.id);if(!f){notify('Redépose ce PDF : le site doit le relire pour trouver les thèmes','err');return;}
  btn.disabled=true;btn.classList.add('busy');
  try{
    const R=await window._caEngine.readCourse(new Uint8Array(await f.arrayBuffer()));if(window._caEngine.addContext)window._caEngine.addContext(R.segs,R.pages);
    const n=R.pages.length,T=(window.kcTocDetect(R.segs,R.pages,n)||[]).filter(t=>!t.flat);
    if(T.length<2){notify('Je n’ai pas trouvé plusieurs thèmes dans ce PDF','err');return;}
    const i=L.docs.indexOf(d);if(i<0)return;
    const N=T.map((t,k)=>{const a=t.p,b=T[k+1]?Math.max(t.p,T[k+1].p-1):n,x={id:nid(),name:[t.label,t.title].filter(Boolean).join(' · ').slice(0,90),file:d.file,a,b,pages:b-a+1,n:null,kind:d.kind,note:d.note,dest:''};FILES.set(x.id,f);return x;});
    L.docs.splice(i,1,...N);delete L.got[d.id];save();draw();notify(`${N.length} thèmes trouvés dans ce PDF`,'ok');
  }catch(e){console.error('[lot] thèmes',e);notify('Lecture impossible : '+(e&&e.message||e),'err');}
  finally{btn.disabled=false;btn.classList.remove('busy');}
}

/* ───────── Fenêtre ───────── */
const el=s=>W&&W.el.querySelector(s);
window.kcLotOpen=function(o){
  o=o||{};L=load();L.msg='';
  if(o.src!=null)L.src=o.src;
  if(L.src&&!studio().some(p=>p.id===L.src))L.src='';
  if(!L.src&&!L.docs.length){const P=studio();if(P.length)L.src=P[0].id;}
  if(o.dest&&!Object.keys(L.got).length)L.dest=o.dest;
  if(o.step&&L.docs.length)L.step=o.step;
  if(o.text)fromText(o.text);
  if(!L.docs.length)L.step=1;
  const op=()=>{W=window.kcDlg({title:'QCM de plusieurs documents',sub:'Une seule consigne, et le bon nombre de questions pour chaque document',icon:'library_add',
    body:'<div class="klt"></div>',foot:'<div class="klt-f"></div>',
    onOpen(bg){bg.classList.add('klt-dlg');bg.querySelector('.kc-dlg-b').insertAdjacentHTML('beforebegin','<nav class="imp3-tabs klt-tabs"></nav>');},
    onClose(){save(true);W=null;}});
    bind(W.el);draw();if(o.text)take(o.text);};
  /* venir d'une autre fenêtre maison : la laisser se fermer */
  if(D.getElementById('kc-dlg'))setTimeout(op,200);else op();
};
/* réponse collée ailleurs (« Importer des QCM ») : ses titres deviennent des documents si le lot en cours ne les connaît pas */
function fromText(text){
  const A=String(text).replace(/\r\n?/g,'\n').split('\n'),T=[],S=new Set();
  A.forEach((l,k)=>{const h=titleOf(l.trim(),nextOf(A,k));if(!h)return;const n=h.doc?h.nm||'Document '+h.n:h.t?h.nm:h.w[0].toUpperCase()+h.w.slice(1).toLowerCase()+' '+h.n+(h.nm?' · '+h.nm:'');
    if(!S.has(norm(n))){S.add(norm(n));T.push({h,n});}});
  if(!T.length)return;
  /* même numéro mais autre titre (« Tema 1 » de deux blocs) = un autre thème */
  const known=h=>{const k=h.doc&&!h.nm?(L.docs[h.n-1]?h.n-1:-1):nameIdx(h);if(k<0)return false;const N=norm(L.docs[k].name),W=norm(h.nm).split(' ').filter(w=>w.length>3&&!/^(tema|theme|chapitre|chapter|capitulo|unidad|unit|leccion|lecon|bloque|partie)$/.test(w));return !W.length||W.filter(w=>N.includes(w)).length>W.length*.6;};
  if(!T.some(x=>known(x.h)))L=Object.assign(blank(),{src:L.src,dest:L.dest});
  T.forEach(x=>{if(!known(x.h))L.docs.push({id:nid(),name:x.n.slice(0,90),file:'',pages:0,n:null,kind:'',note:'',dest:'',txt:1});});
  L.step=3;L.one=0;   /* on vient de demander à séparer les thèmes */
}
const STEP=['Documents','Envoyer à l’IA','Ranger les QCM'];
function draw(){
  if(!W)return;const b=el('.klt'),n=L.docs.length;if(L.step>1&&!n)L.step=1;
  el('.klt-tabs').innerHTML=STEP.map((t,i)=>`<button type="button" data-l="step" data-v="${i+1}" class="${L.step===i+1?'on':''}"${i&&!n?' disabled':''}>${i+1}. ${t}</button>`).join('');
  const y=el('.kc-dlg-b').scrollTop,same=b.dataset.s==L.step;b.dataset.s=L.step;
  b.innerHTML=[v1,v2,v3][L.step-1]();{const x=b.querySelector('#klt-src');if(x&&window.kcPromptTiles)window.kcPromptTiles(x,{row:x.closest('.klt-row')});}foot();el('.kc-dlg-b').scrollTop=same?y:0;
}
const num=(f,v,lab,ph)=>`<input class="klt-n" type="text" inputmode="numeric" data-no-step data-f="${f}" value="${v||''}" placeholder="${ph||''}" aria-label="${lab}" autocomplete="off">`;
const coefT=()=>String(+cfg().coef.toFixed(2)).replace('.',',');
function example(){const c=cfg();return [25,60,100].map(p=>`${p} pages → <b>${auto({pages:p})}</b>`).join(' · ')+(c.max&&c.min>c.max?' (« au plus » l’emporte)':'');}
function v1(){
  const P=studio(),c=cfg(),n=L.docs.length;
  return `<div class="klt-row"><label for="klt-src">Ma consigne</label><select id="klt-src" class="fi" translate="no">${P.map(p=>`<option value="${esc(p.id)}"${p.id===L.src?' selected':''}>${esc(p.name||'Sans titre')}</option>`).join('')}<option value=""${L.src?'':' selected'}>Consigne du site</option></select></div>
    <section class="klt-auto" aria-label="Nombre de questions automatique">
      <div class="klt-c"><label for="klt-coef">Questions par page</label><input id="klt-coef" type="range" class="kc-range" min="0.1" max="2" step="0.05" value="${c.coef}" data-no-step><output>× ${coefT()}</output></div>
      <div class="klt-m"><label>Au moins ${num('min',c.min,'Au moins, par document','0')}</label><label>Au plus ${num('max',c.max,'Au plus, par document','∞')}</label><span>questions par document</span></div>
      <p class="klt-ex">${example()}</p>
    </section>
    <button type="button" class="klt-drop${n?' sm':''}" data-l="file">${ic('upload_file')}<span><b>${n?'Ajouter d’autres documents':'Choisis tous tes documents'}</b>${n?'':'<small>PDF, PowerPoint ou Word, ou glisse-les ici. Ils restent sur ton appareil : le site compte seulement les pages.</small>'}</span></button>
    ${n?`<div class="klt-l">${L.docs.map(row).join('')}</div>`:''}
    <button type="button" class="klt-lk" data-l="man">${ic('add')}Ajouter un thème sans fichier</button>`;
}
function row(d,i){
  const w=want(d),a=d.n==null;
  return `<article class="klt-d" data-id="${d.id}"><em>${i+1}</em>
    <div class="klt-t"><input class="klt-nm" data-f="name" value="${esc(d.name)}" maxlength="90" aria-label="Nom du thème" translate="no" autocomplete="off">
      <small>${d.wait?'Lecture…':d.a?`Pages ${d.a} à ${d.b} · ${pl(d.pages,'page')}`:d.file&&!d.ask?pl(d.pages,'page'):`<label>${num('pages',d.pages,'Nombre de pages','?')} pages</label>`}${d.file&&!d.a&&d.pages>=90&&FILES.has(d.id)?`<button type="button" data-l="split" title="Un document par thème trouvé dans ce PDF">${ic('call_split')}Séparer par thème</button>`:''}</small></div>
    <div class="klt-k"><select class="fi" data-f="kind" aria-label="Genre de questions">${KIND.map(k=>`<option value="${k[0]}"${k[0]===d.kind?' selected':''}>${k[1]}</option>`).join('')}</select>${d.kind==='own'?`<input class="fi" data-f="note" value="${esc(d.note)}" maxlength="240" placeholder="Ex. : surtout l’innervation" aria-label="Genre de questions, avec tes mots" autocomplete="off">`:''}</div>
    <div class="klt-q"><span class="klt-s"><button type="button" data-l="dec" aria-label="Moins de questions">${ic('remove')}</button>${num('n',w,'Nombre de questions')}<button type="button" data-l="inc" aria-label="Plus de questions">${ic('add')}</button></span>
      ${a?'<small>automatique</small>':'<button type="button" class="klt-lk" data-l="auto">remettre auto</button>'}</div>
    <button type="button" class="klt-x" data-l="del" aria-label="Enlever ce document" title="Enlever ce document">${ic('close')}</button></article>`;
}
/* une seule ligne redessinée : le curseur ne saute pas ailleurs */
function refresh(d){const r=d&&el(`.klt-d[data-id="${d.id}"]`);if(r)r.outerHTML=row(d,L.docs.indexOf(d));foot();}
function autos(){L.docs.forEach(d=>{if(d.n!=null)return;const i=el(`.klt-d[data-id="${d.id}"] [data-f="n"]`);if(i)i.value=want(d);});const x=el('.klt-ex'),o=el('.klt-c output');if(x)x.innerHTML=example();if(o)o.textContent='× '+coefT();foot();}
function v2(){
  const F=files(),n=total();
  return `<div class="imp3-st"><i>1</i><div><b>Copie la consigne</b><small>Ta consigne, plus le plan : ${pl(L.docs.length,'document')}, ${pl(n,'question')}.</small>
      <div class="imp3-ai"><button type="button" class="btn btn-p" data-l="copy">${ic('content_copy')}Copier la consigne</button></div>
      <details class="imp3-det"><summary>Voir le texte${ic('expand_more')}</summary><textarea class="fi" readonly spellcheck="false" translate="no" id="klt-txt">${esc(build())}</textarea></details></div></div>
    <div class="imp3-st"><i>2</i><div><b>Ouvre ton IA, joins tes fichiers, colle la consigne</b>
      <div class="imp3-ai"><a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a></div>
      ${F.length?`<ul class="klt-fl" translate="no">${F.map(f=>`<li>${ic('description')}${esc(f)}</li>`).join('')}</ul>`:''}
      ${F.length>10?`<p class="klt-w">${ic('info')}Tu as ${F.length} fichiers. Si ton IA en refuse une partie, joins-les en deux messages et colle la consigne dans le dernier.</p>`:''}</div></div>
    <div class="imp3-st"><i>3</i><div><b>Copie sa réponse et reviens ici</b><small>${n>50?'C’est long : l’IA s’arrêtera sûrement en route. Réponds-lui « continue » et colle chaque morceau ici, le site les remet ensemble.':'Le site range chaque question dans le bon thème.'}</small></div></div>`;
}
/* où ranger : f:<matière>, s:<sous-dossier>, new */
function destOpts(){
  const F=(G('folders',[])||[]).filter(f=>f.type!=='annales'&&!f.isAnnale),S=G('subFolders',[])||[];
  return F.map(f=>`<option value="f:${esc(f.id)}"${L.dest==='f:'+f.id?' selected':''}>${esc(f.name)}</option>`+S.filter(s=>s.folderId===f.id).map(s=>`<option value="s:${esc(s.id)}"${L.dest==='s:'+s.id?' selected':''}>${esc(f.name)} › ${esc(s.name)}</option>`).join('')).join('');
}
function place(){const [k,id]=[L.dest.slice(0,1),L.dest.slice(2)];
  if(k==='s'){const s=(G('subFolders',[])||[]).find(x=>x.id===id);if(s)return {f:s.folderId,s:s.id};}
  if(k==='f'&&(G('folders',[])||[]).some(x=>x.id===id))return {f:id,s:null};return null;}
function coursesHere(){const p=place();return p?(G('courses',[])||[]).filter(c=>c.folderId===p.f&&(!p.s||c.subFolderId===p.s)):[];}
/* même nom, ou même numéro de thème, qu'un cours déjà là */
const numIn=s=>{const m=norm(s).match(/^(?:tema|theme|chapitre|chapter|cours|unidad|unit|capitulo|lecon|leccion|bloque|partie|t)?\s*(\d{1,2})\b/);return m?+m[1]:null;};
function destOf(d,C){
  if(d.dest==='new')return '';
  if(d.dest&&C.some(c=>c.id===d.dest))return d.dest;
  const e=C.find(c=>norm(c.name)===norm(d.name));if(e)return e.id;
  const k=numIn(d.name),m=k==null?[]:C.filter(c=>numIn(c.name)===k);return m.length===1&&L.docs.filter(x=>numIn(x.name)===k).length===1?m[0].id:'';
}
/* v199 : un cours par thème, ou toutes les questions dans un seul cours (choix gardé pour la fois d'après : kp_lot_cfg.one) */
const isOne=()=>L.docs.length>1&&!!(L.one==null?cfg().one:L.one);
function oneName(){if(L.oneName!=null)return L.oneName;const F=files();return (L.newf||(F.length===1?cleanName(F[0]):'')||'Tous les thèmes').slice(0,90);}
function v3(){
  if(!L.dest||(L.dest!=='new'&&!place())){const f=(G('folders',[])||[]).find(x=>x.id===G('curF',null)&&x.type!=='annales'&&!x.isAnnale);L.dest=f?'f:'+f.id:'new';}   /* la matière ouverte en dernier, sinon une nouvelle */
  const one=isOne(),C=coursesHere(),any=L.docs.some(d=>got(d).length),M=any?missing():[],nk=L.docs.reduce((s,d)=>s+got(d).filter(q=>q.noKey).length,0);
  return `<textarea id="klt-in" class="fi klt-in${any?' sm':''}" spellcheck="false" placeholder="${any?'Colle ici la suite de la réponse…':'Colle ici toute la réponse de l’IA (Ctrl / ⌘ + V)'}"></textarea>
    <p class="klt-msg" role="status">${L.msg||''}</p>
    <div class="klt-row"><label for="klt-dest">Ranger dans</label><select id="klt-dest" class="fi" translate="no">${destOpts()}<option value="new"${L.dest==='new'?' selected':''}>+ Nouvelle matière</option></select>${L.dest==='new'?`<input id="klt-newf" class="fi" maxlength="60" placeholder="Nom de la matière" value="${esc(L.newf||'')}" autocomplete="off">`:''}</div>
    ${L.docs.length>1?`<div class="klt-row klt-how"><label id="klt-hl">Cours</label><div class="imp3-seg" role="radiogroup" aria-labelledby="klt-hl">${[[0,'Un cours par thème'],[1,'Tout dans un seul cours']].map(([v,t])=>`<button type="button" role="radio" aria-checked="${one===!!v}" class="${one===!!v?'on':''}" data-l="how" data-v="${v}">${t}</button>`).join('')}</div></div>`:''}
    ${one?`<div class="klt-row"><label for="klt-one">Dans le cours</label><select id="klt-one" class="fi" translate="no"><option value="new">+ Nouveau cours</option>${C.map(c=>`<option value="${esc(c.id)}"${c.id===L.oneDest?' selected':''}>${esc(c.name)}</option>`).join('')}</select>${C.some(c=>c.id===L.oneDest)?'':`<input id="klt-onen" class="fi" maxlength="90" aria-label="Nom du cours" placeholder="Nom du cours" value="${esc(oneName())}" translate="no" autocomplete="off">`}</div>`:''}
    <div class="klt-l${one?' one':''}">${L.docs.map((d,i)=>{const g=got(d),w=want(d),t=destOf(d,C),st=!g.length?'no':g.length<w?'mi':'ok';
      return `<article class="klt-r ${st}" data-id="${d.id}"><details${g.length?'':' class="none"'}><summary><em>${i+1}</em><span class="klt-t"><b translate="no">${esc(d.name)}</b><small>${ic(st==='ok'?'check_circle':st==='mi'?'timelapse':'radio_button_unchecked')}${g.length} / ${w} questions</small></span>${g.length?ic('expand_more'):''}</summary>
        ${g.length?`<ol translate="no">${g.map(q=>`<li><b>${esc(q.question)}</b><small class="${q.noKey?'bad':''}">${q.noKey?'Bonne réponse non trouvée (A par défaut)':esc(q.answers[q.correct]||'')}</small></li>`).join('')}</ol>`:''}</details>
        ${one?'':`<select class="fi" data-f="dest" aria-label="Cours où ranger ces questions" translate="no"><option value="new">Nouveau cours</option>${C.map(c=>`<option value="${esc(c.id)}"${c.id===t?' selected':''}>${esc(c.name)}</option>`).join('')}</select>`}</article>`;}).join('')}</div>
    ${nk?`<p class="klt-w">${ic('error')}${pl(nk,'question')} sans bonne réponse lisible : à corriger après l’import.</p>`:''}
    ${M.length?`<div class="klt-miss"><span>Il manque ${pl(M.reduce((s,x)=>s+x.w-x.g,0),'question')} dans ${pl(M.length,'document')}.</span><button type="button" class="btn btn-g" data-l="rest">${ic('content_copy')}Copier la demande du reste</button></div>`:''}
    ${any?`<button type="button" class="klt-lk" data-l="clear">${ic('restart_alt')}Effacer les réponses collées</button>`:''}`;
}
function foot(){
  const f=el('.klt-f');if(!f)return;const n=L.docs.length,pg=L.docs.reduce((s,d)=>s+(d.pages||0),0),g=L.docs.reduce((s,d)=>s+got(d).length,0);
  f.innerHTML=(L.step===3?`<span class="klt-tot">${g?`<b>${g}</b> / ${total()} reçues`:''}</span>`:`<span class="klt-tot">${n?`<b>${pl(total(),'question')}</b> · ${pl(n,'document')}${pg?` · ${pl(pg,'page')}`:''}`:''}</span>`)
    +(L.step===1?`${n?'<button type="button" class="btn btn-g" data-l="reset">Tout vider</button>':''}<button type="button" class="btn btn-p" data-l="step" data-v="2"${n&&!L.docs.some(d=>d.wait)?'':' disabled'}>Continuer</button>`
     :L.step===2?'<button type="button" class="btn btn-p" data-l="step" data-v="3">J’ai la réponse</button>'
     :g?`<button type="button" class="btn btn-p" data-l="go">Importer ${pl(g,'question')}</button>`:`<button type="button" class="btn btn-p" data-l="paste">${ic('content_paste')}Coller la réponse</button>`);
}

/* ───────── Actions ───────── */
async function copy(t,b,done){
  let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch(e){const a=D.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';D.body.appendChild(a);a.select();try{ok=D.execCommand('copy');}catch(x){}a.remove();}
  if(!ok){notify('Copie impossible : ouvre « Voir le texte » et copie-le à la main','err');return;}
  notify(done,'ok');if(b&&b.isConnected){const o=b.innerHTML;b.innerHTML=ic('check')+'Copié';setTimeout(()=>{if(b.isConnected)b.innerHTML=o;},1800);}
}
function take(text){
  if(!String(text||'').trim())return;const R=read(text);
  L.msg=R.err?`<span class="bad">${ic('error')}${esc(R.err)}</span>`:`<span class="ok">${ic('check')}${R.add?pl(R.add,'question ajoutée','questions ajoutées'):'Rien de nouveau'}${R.dup?`, ${pl(R.dup,'déjà là','déjà là')}`:''}</span>${R.guess?`<span class="mid">${ic('info')}L’IA n’a pas écrit tous les titres des documents : vérifie que les questions sont dans le bon thème.</span>`:''}`;
  save();const v=R.err?text:'';draw();const i=el('#klt-in');if(i)i.value=v;
}
function go(){
  const A=L.docs.filter(d=>got(d).length);if(!A.length)return;
  const cs=G('courses',null),qs=G('questions',null),fs=G('folders',null);if(!cs||!qs||!fs)return;
  let P=place(),nf=null;
  if(!P){const nm=(L.newf||'').trim();if(!nm){notify('Donne un nom à la nouvelle matière','err');const i=el('#klt-newf');if(i)i.focus();return;}nf={id:nid(),name:nm,color:'#2B5CFF'};P={f:nf.id,s:null};}
  const C=nf?[]:coursesHere(),nc=[],nq=[],one=isOne();let oc=one&&C.some(c=>c.id===L.oneDest)?L.oneDest:'';
  if(one&&!oc){const nm=oneName().trim();if(!nm){notify('Donne un nom au cours','err');const i=el('#klt-onen');if(i)i.focus();return;}oc=nid();nc.push({id:oc,folderId:P.f,subFolderId:P.s,name:nm});}
  A.forEach(d=>{let c=one?oc:destOf(d,C);if(!c){c=nid();nc.push({id:c,folderId:P.f,subFolderId:P.s,name:d.name.trim()||'Document'});}
    got(d).forEach(q=>nq.push({id:nid(),courseId:c,question:q.question,answers:q.answers,correct:q.correct,expl:q.expl||''}));});
  if(nf)fs.push(nf);cs.push(...nc);qs.push(...nq);
  if(typeof saveAll==='function'&&saveAll({quiet:true})===false){   /* mémoire pleine : on ne garde rien à moitié */
    [[fs,nf?[nf]:[]],[cs,nc],[qs,nq]].forEach(([a,b])=>{const S=new Set(b.map(x=>x.id));for(let i=a.length-1;i>=0;i--)if(S.has(a[i].id))a.splice(i,1);});
    saveAll({quiet:true});L.msg=`<span class="bad">${ic('error')}La mémoire du navigateur est pleine : rien n’a été importé.</span>`;draw();return;}
  L=Object.assign(blank(),{src:L.src});FILES.clear();W.close();save(true);
  notify(`${pl(nq.length,'question importée','questions importées')} dans ${pl(one?1:A.length,'cours','cours')}`,'ok');
  if(D.body.dataset.screen==='quiz'||D.body.classList.contains('kst-on')&&!D.getElementById('ca-viewer'))return;   /* pendant un QCM : on ne quitte pas la page */
  if(D.getElementById('ca-viewer')&&window._caEngine)window._caEngine.closeViewer(true);
  if(P.s&&typeof openSubFolder==='function'){try{curF=P.f;}catch(e){}openSubFolder(P.s);}else if(typeof openFolder==='function')openFolder(P.f);
}
const intOf=v=>{const m=String(v).match(/\d+/);return m?Math.min(9999,+m[0]):null;};
function bind(bg){
  const docOf=t=>{const a=t.closest('[data-id]');return a&&L.docs.find(d=>d.id===a.dataset.id);};
  bg.addEventListener('click',async e=>{const b=e.target.closest('[data-l]');if(!b||b.disabled)return;const a=b.dataset.l,d=docOf(b);
    if(a==='step'){L.step=+b.dataset.v;save();draw();}
    else if(a==='file'){const i=D.createElement('input');i.type='file';i.multiple=true;i.accept='.pdf,.pptx,.docx,application/pdf';i.onchange=()=>addFiles(i.files);i.click();}
    else if(a==='man'){const x={id:nid(),name:'Thème '+(L.docs.length+1),file:'',pages:0,n:null,kind:'',note:'',dest:''};L.docs.push(x);save();draw();const i=el(`.klt-d[data-id="${x.id}"] .klt-nm`);if(i){i.focus();i.select();}}
    else if(a==='split')splitThemes(d,b);
    else if(a==='dec'||a==='inc'){d.n=Math.max(1,want(d)+(a==='inc'?1:-1));save();refresh(d);const x=el(`.klt-d[data-id="${d.id}"] [data-l="${a}"]`);if(x)x.focus();}
    else if(a==='auto'){d.n=null;save();refresh(d);}
    else if(a==='del'){L.docs=L.docs.filter(x=>x!==d);delete L.got[d.id];FILES.delete(d.id);save();draw();}
    else if(a==='reset'){L=Object.assign(blank(),{src:L.src,dest:L.dest});FILES.clear();save();draw();}
    else if(a==='copy'){L.sent=1;save();copy(build(),b,'Consigne copiée : joins tes fichiers dans l’IA et colle-la');}
    else if(a==='rest')copy(askRest(),b,'Demande copiée : colle-la dans la même conversation');
    else if(a==='paste'){let t='';try{t=await navigator.clipboard.readText();}catch(x){}if(!W)return;if(t.trim())take(t);else{const i=el('#klt-in');if(i)i.focus();notify('Colle la réponse ici (Ctrl / ⌘ + V)','ok');}}
    else if(a==='how'){L.one=+b.dataset.v;const c=cfg();c.one=L.one;JS('kp_lot_cfg',c);save();draw();const x=el(`[data-l="how"][data-v="${L.one}"]`);if(x)x.focus();}
    else if(a==='clear'){L.got={};L.last='';L.msg='';save();draw();}
    else if(a==='go')go();
  });
  bg.addEventListener('input',e=>{const t=e.target,f=t.dataset.f,d=docOf(t);
    if(t.id==='klt-coef'){const c=cfg();c.coef=+t.value;JS('kp_lot_cfg',c);autos();}
    else if(f==='min'||f==='max'){const c=cfg();c[f]=intOf(t.value)||0;JS('kp_lot_cfg',c);autos();}
    else if(t.id==='klt-newf'){L.newf=t.value;save();}
    else if(t.id==='klt-onen'){L.oneName=t.value;save();}
    else if(d&&f==='name'){d.name=t.value;save();}
    else if(d&&f==='note'){d.note=t.value;save();}
    else if(d&&f==='pages'){d.pages=intOf(t.value)||0;save();autos();}
    else if(d&&f==='n'){const v=intOf(t.value);if(v){d.n=v;save();foot();}}});
  bg.addEventListener('change',e=>{const t=e.target,f=t.dataset.f,d=docOf(t);
    if(t.id==='klt-src'){L.src=t.value;save();}
    else if(t.id==='klt-dest'){L.dest=t.value;L.docs.forEach(x=>x.dest='');L.oneDest='';save();draw();const i=el('#klt-newf');if(i)i.focus();}
    else if(t.id==='klt-one'){L.oneDest=t.value==='new'?'':t.value;save();draw();}
    else if(t.id==='klt-in'){if(t.value.trim())take(t.value);}
    else if(d&&f==='kind'){d.kind=t.value;save();refresh(d);if(d.kind==='own'){const i=el(`.klt-d[data-id="${d.id}"] [data-f="note"]`);if(i)i.focus();}}
    else if(d&&f==='name'){if(!t.value.trim()){d.name=d.file?cleanName(d.file):'Thème';t.value=d.name;save();}}
    else if(d&&f==='n')refresh(d);
    else if(d&&f==='dest'){d.dest=t.value;save();}});
  bg.addEventListener('paste',e=>{if(e.target.id!=='klt-in')return;const t=e.clipboardData&&e.clipboardData.getData('text');if(!t||!t.trim())return;e.preventDefault();take(t);});
  ['dragover','dragleave','drop'].forEach(k=>bg.addEventListener(k,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();e.stopPropagation();
    const z=el('.klt-drop');if(z)z.classList.toggle('over',k==='dragover');if(k==='drop'&&L.step===1)addFiles(e.dataTransfer.files);}));
}

/* ───────── Portes d'entrée ───────── */
/* Studio : en-tête + chaque consigne */
function studioBtns(){
  const h=D.querySelector('#screen-prompts .k176-h');
  if(h&&!window.kcStudioOpen&&!h.querySelector('.klt-open')){const b=D.createElement('button');b.type='button';b.className='btn btn-sm btn-g klt-open';b.innerHTML=ic('library_add')+' Plusieurs documents';b.onclick=()=>window.kcLotOpen();h.insertBefore(b,h.querySelector('.btn-p'));}
  D.querySelectorAll('#prompts-list .k176-pr').forEach(t=>{const a=t.querySelector('.k176-pa'),c=a&&a.querySelector('[onclick^="copyPrompt"]');if(!c||a.querySelector('.klt-one'))return;
    const id=(c.getAttribute('onclick').match(/'([^']+)'/)||[])[1],b=D.createElement('button');b.type='button';b.className='btn btn-sm btn-g klt-one';b.innerHTML=ic('library_add')+' Avec plusieurs documents';b.onclick=()=>window.kcLotOpen({src:id});c.after(b);});
}
const rp=window.renderPrompts;if(typeof rp==='function')window.renderPrompts=function(){const r=rp.apply(this,arguments);studioBtns();return r;};
studioBtns();
/* fenêtre « Importer des QCM » → « Créer avec une IA » */
const ip=D.getElementById('imp2-prompt');
if(ip)new MutationObserver(()=>{if(!ip.firstChild||ip.querySelector('.klt-imp'))return;
  ip.insertAdjacentHTML('beforeend',`<button type="button" class="imp3-hint klt-imp">${ic('library_add')}<span><b>Plusieurs documents à la fois ?</b>Une seule consigne, et le nombre de questions de chacun</span>${ic('chevron_right')}</button>`);}).observe(ip,{childList:true});
D.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('.klt-imp'))return;
  const c=(G('courses',[])||[]).find(x=>x.id===G('curC',null)),src=localStorage.getItem('kp_imp_psrc')||'';
  if(typeof closeModal==='function')closeModal('modal-import');
  window.kcLotOpen(Object.assign({dest:c?(c.subFolderId?'s:'+c.subFolderId:'f:'+c.folderId):''},src?{src}:{}));});
/* v198 : le même calcul et la même consigne, depuis « Télécharger / extraire » (kc-pdf-outils.js) */
const keyD=d=>[norm(d.name),d.pages||0].join('|');
window.kcLotDl={
  cfg,set(o){JS('kp_lot_cfg',Object.assign(cfg(),o));},auto:pages=>auto({pages}),
  state(){const l=load();return {docs:l.dl?l.docs.length:0,got:Object.keys(l.got).reduce((s,k)=>s+l.got[k].length,0)};},
  /* questions déjà collées qui ne sont pas dans ces thèmes : elles seraient perdues */
  lost(docs){const l=load(),K=new Set(docs.map(keyD));return l.docs.reduce((s,d)=>s+(K.has(keyD(d))?0:(l.got[d.id]||[]).length),0);},
  make({src,docs,dest,newf}){const o=load(),g={};
    const N=docs.map(d=>{const x=o.docs.find(y=>keyD(y)===keyD(d)),id=x?x.id:nid();if(x&&o.got[id])g[id]=o.got[id];return Object.assign({id,file:'',n:null,kind:'',note:'',dest:''},d);});
    const keep=Object.keys(g).length&&o.dest;
    L=Object.assign(blank(),{step:3,src:src||'',docs:N,dest:keep?o.dest:dest||'',newf:keep?o.newf||'':newf||'',got:g,sent:1,dl:1});save(true);return build();}
};
window._kcLot={get L(){return L;},set L(v){L=v;},blank,build,read,askRest,auto,addFiles,draw};
})();
