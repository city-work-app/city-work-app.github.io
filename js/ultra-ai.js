/* =========================================================
   ultra-ai.js — Apprentissage Ultra avec une vraie IA (15 nov. 2026)
   Remplace la discussion simulée d'app.js. IA = Gemini (gratuit, clé partagée, voir ai-gemini.js).
   v211 : refait. 1. Préparation : PDF déposé ou déjà sur le site (_k98.library), pages ou thème (from / to, toc), fiche + QCM, « Sans document » ;
      méthode, niveau, langue (kp_ultra_*) ; « Reprendre une séance » (base IndexedDB « kineplus-ultra », 6 dernières, PDF compris).
   2. Séance : cours à gauche (.ul-doc : page, zoom, séparateur kp_ul_split, cadre à la souris → Expliquer / Quiz / Traduire / Question, « Expliquer cette page » :
      l'image part à l'IA), discussion à droite ; U.log = messages {w,t,img,th,qa}, contents() = ce qui part à l'IA ; plan de la séance + partie en cours, score, bilan.
      Blocs dans les réponses : ```plan```, ```step```, ```quiz```, ```suggestions```, ```flashcards``` ; renvois [p. 4] cliquables.
      Google surchargé → KFAST.groq prend le relais (si clé).
   v213 : docParts() = la 1re réponse part avec le texte des pages, le PDF complet est envoyé une seule fois (KAI.upload) pour la suite.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(name,def){try{const v=eval(name);return v===undefined?def:v;}catch(e){return def;}}
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

const LANGS=[['Français','fr'],['Español','es'],['English','en'],['Português','pt'],['Italiano','it'],['Deutsch','de'],['العربية','ar'],['Català','ca']];
const MODES={
  interactive:{ic:'quiz',t:'Interactif',d:'Il t’interroge sur tes points faibles, une question à la fois, et t’explique chaque erreur',
    p:'MÉTHODE « interactive » : c’est une séance de révision active. S’il y a une liste « QUESTIONS PRIORITAIRES » dans le document, commence par ces notions (ce sont celles que l’étudiant rate ou oublie le plus selon l’algorithme de répétition espacée). Pose UN quiz à la fois (reformule, ne recopie pas mot pour mot les QCM), attends la réponse, corrige en expliquant le mécanisme (pourquoi c’est juste, pourquoi les autres options sont fausses), puis enchaîne. Varie les formes (QCM, cas clinique court, question ouverte « explique-moi… »). Tous les 5 quiz, fais un mini-bilan (ce qui est acquis, ce qui reste à revoir).'},
  teach:{ic:'school',t:'Très éducatif',d:'Il t’explique tout le cours en profondeur, comme un prof, avant de vérifier',
    p:'MÉTHODE « très éducative » : tu es un professeur qui fait un vrai cours. Explique chaque partie en profondeur, en partant des bases : définitions, mécanismes pas à pas, schémas décrits en texte ou tableaux, moyens mnémotechniques, liens avec la pratique clinique, pièges classiques d’examen. Insiste davantage sur les notions des « QUESTIONS PRIORITAIRES » s’il y en a. Une partie par message ; termine chaque partie par UN quiz de vérification et attends la réponse avant de continuer.'},
  guided:{ic:'route',t:'Explication guidée',d:'Le cours partie par partie, avec un quiz à chaque étape',
    p:'MÉTHODE « explication guidée » : explique la partie 1 clairement (définitions, mécanismes, liens avec la clinique kiné). Avance partie par partie. À la fin de chaque partie, pose UN quiz et attends la réponse de l’étudiant avant de passer à la suite.'},
  socratic:{ic:'psychology_alt',t:'Socratique',d:'L’IA te pose des questions pour que tu trouves toi-même',
    p:'MÉTHODE « socratique » : ne donne pas directement les réponses. Pose des questions courtes qui amènent l’étudiant à trouver lui-même, donne des indices progressifs, et n’explique complètement que s’il bloque après deux essais. Commence par lui demander ce qu’il sait déjà du sujet principal du document.'},
  summary:{ic:'summarize',t:'Résumé + quiz',d:'L’essentiel à retenir pour l’examen, puis 5 questions',
    p:'MÉTHODE « résumé + quiz » : fais d’abord un résumé structuré et complet de tout le document (l’essentiel pour l’examen : définitions, chiffres, classifications, pièges classiques), puis enchaîne 5 quiz, un seul par message, en attendant chaque réponse.'},
  free:{ic:'forum',t:'Questions libres',d:'Tu demandes, elle répond, sur ton cours',
    p:'MÉTHODE « questions libres » : présente le document en 3 lignes (sujet, grandes parties), puis réponds précisément aux questions de l’étudiant en t’appuyant sur le document.'}
};
const LEVELS={debutant:'débutant (explique simplement, sans jargon non défini)',inter:'intermédiaire (étudiant en kiné de 2e-3e année)',avance:'avancé (niveau examen final, précis et technique)'};
const QUICK=[
  ['Plus simple','sentiment_satisfied','Explique-moi ça plus simplement, avec une image ou une analogie.'],
  ['Exemple clinique','stethoscope','Donne-moi un exemple clinique concret en kiné (cas patient) pour ce point.'],
  ['Quiz','quiz','Pose-moi un quiz sur ce qu’on vient de voir.'],
  ['Résumé','summarize','Fais-moi un résumé court de ce qu’on a vu jusqu’ici (points clés à retenir).'],
  ['Flashcards','style','Crée-moi des flashcards sur ce qu’on vient de voir.'],
  ['Suite','arrow_forward','On passe à la suite.']
];

const U={view:'setup',src:null,log:[],plan:[],step:0,end:false,sc:{ok:0,n:0},doc:null,id:'',busy:false,ctrl:null,pdfOpen:true,obs:null,pdf:null,smart:false};
/* v214 : matière d'où l'on vient (« Ultra » dans la page d'une matière) : cours proposés et séances à reprendre = cette matière seulement */
let SC=null;
const folderOf=id=>(G('folders',[])||[]).find(f=>f.id===id);
/* un PDF des « Cours reliés » / « Mes PDF » appartient à la matière s'il est rangé dans un dossier du même nom, ou si son nom contient celui de la matière */
function inScope(x){if(!SC)return true;if(x.fid)return x.fid===SC.fid;const f=folderOf(SC.fid);if(!f)return false;const w=s=>nrm(s).replace(/[^a-z0-9]+/g,' ').trim(),N=w(f.name);if(!N)return false;
  if(x.pid)try{const D=JSON.parse(localStorage.getItem('kp_ah_dirs')||'{}'),M=JSON.parse(localStorage.getItem('kp_ah_dirmap')||'{}'),d=[].concat(D.cours||[],D.pdf||[]).find(z=>z.id===M[x.pid]);if(d&&w(d.name)===N)return true;}catch(e){}
  const has=(a,b)=>(' '+a+' ').includes(' '+b+' ');return has(w(x.n),N);}
/* matière d'une séance gardée : notée depuis v214, sinon retrouvée par le cours ou le nom du document */
function fidOf(o){if(o.fid)return o.fid;const C=G('courses',[])||[],s=o.src||{};if(s.courseId){const c=C.find(x=>x.id===s.courseId);return c?c.folderId:'';}
  if(s.kind==='folder'){const v=String(s.scope||s.val||'');if(v.startsWith('f:'))return v.slice(2);const z=v.startsWith('s:')&&(G('subFolders',[])||[]).find(x=>x.id===v.slice(2));return z?z.folderId:'';}return '';}
const set=()=>({lang:LS('kp_ultra_lang','Français'),mode:U.smart?LS('kp_smart_mode','interactive'):LS('kp_ultra_mode','guided'),level:LS('kp_ultra_level','inter')});
const PROF_TXT={kine:['kinésithérapie, physiothérapie','en kiné'],med:['médecine','en médecine'],dent:['chirurgie dentaire, odontologie','en dentaire'],veto:['médecine vétérinaire','vétérinaire'],inf:['soins infirmiers (IFSI)','en soins infirmiers'],pharma:['pharmacie','en pharmacie'],sf:['maïeutique (sage-femme)','en maïeutique'],psy:['psychologie','en psychologie'],droit:['droit','en droit'],prepa:['classes préparatoires scientifiques et école d’ingénieurs (maths, physique, chimie, SI)','en prépa'],eco:['économie, gestion et commerce','en éco-gestion'],lettres:['lettres, langues et sciences humaines','en lettres'],sciences:['sciences (biologie, chimie, physique, maths)','en sciences'],info:['informatique','en informatique'],lycee:['programme du lycée et du baccalauréat','au lycée'],autre:['ses études','dans ses études']};
const prof=()=>PROF_TXT[LS('kp_prof','kine')]||PROF_TXT.kine;

function sysPrompt(){
  const s=set(),m=MODES[s.mode]||MODES.guided;
  const pdf=U.src&&U.src.kind==='pdf';
  const P=prof();
  return `Tu es « Ultra », un professeur particulier expert en ${P[0]}${/^(kine|med|dent|veto|inf|pharma|sf|psy)$/.test(LS('kp_prof','kine'))?' et sciences de la santé (anatomie, physiologie, neurologie, biomécanique, pathologies, pharmacologie…)':''}. Tu aides un étudiant ${P[1]} à vraiment comprendre son cours.
LANGUE : réponds TOUJOURS en ${s.lang}, même si le document est dans une autre langue (traduis ; garde entre parenthèses le terme du document quand c’est utile pour l’examen).
NIVEAU : ${LEVELS[s.level]||LEVELS.inter}.
${m.p}
RÈGLES :
- Appuie-toi d’abord sur le document fourni.${pdf?' Cite les pages ainsi : [p. 4] (ou [p. 4-5]).':''} Si tu ajoutes une information qui n’est pas dans le document, signale-le par « (hors cours) ».
- Messages courts et aérés : titres ###, listes, **gras** pour les mots-clés, tableaux si utile. Une seule notion à la fois, pas de pavés.
- Donne des exemples cliniques concrets (${P[1]}) quand ça aide à comprendre.
${s.mode==='free'||s.mode==='interactive'||(U.src&&U.src.kind==='none')?'':`- Dans ton PREMIER message, donne le plan de la séance dans ce bloc (4 à 12 parties qui couvrent TOUT le document dans l’ordre, une par ligne, titre court${pdf?' puis les pages entre crochets':''}), sans le réécrire ailleurs, puis commence tout de suite la partie 1 :
\`\`\`plan
Titre de la partie 1${pdf?' [p. 1-4]':''}
Titre de la partie 2${pdf?' [p. 5-9]':''}
\`\`\`
- Chaque fois que tu passes à une autre partie du plan, écris son numéro dans ce bloc (« fin » quand tout est vu) :
\`\`\`step
2
\`\`\`
`}- Si une image est jointe, c’est un passage du cours choisi par l’étudiant : explique tout ce qu’elle montre (texte, tableau, schéma, photo), point par point, avec des mots simples.
- Pour vérifier la compréhension, utilise ce bloc (JSON valide, une seule question, 3 à 5 options, "answer" = index de la bonne option à partir de 0) :
\`\`\`quiz
{"q":"…","options":["…","…","…","…"],"answer":0,"why":"explication courte de la bonne réponse"}
\`\`\`
- Termine CHAQUE message par 2 à 4 réponses rapides que l’étudiant pourrait t’envoyer (courtes, dans la langue choisie) :
\`\`\`suggestions
…
…
\`\`\`
- Si l’étudiant demande des flashcards, donne-les dans ce bloc (8 à 15 cartes, recto court, verso précis) :
\`\`\`flashcards
[{"recto":"…","verso":"…"}]
\`\`\`
- Quand l’étudiant répond à un quiz, corrige avec bienveillance, explique pourquoi, puis continue.
- L’étudiant peut à tout moment changer sa demande (plus d’explications, plus de questions, un autre cours du dossier, une autre langue, plus simple, plus court…) : adapte-toi immédiatement, sans recommencer depuis le début.`;
}

/* ───────── Préparation (v211 : refaite) ───────── */
const pgs=n=>n+' page'+(n>1?'s':'');
const rng=()=>U.src&&U.src.kind==='pdf'&&U.pdf&&U.src.from?[U.src.from,U.src.to]:null;
const hero=(k,t,back)=>`<div class="hub-header kc-pagehead k176-h"><button class="hub-back" onclick="showScreen('${back}')" aria-label="Retour"><span class="ms">arrow_back</span></button><div class="k176-ht"><p class="hub-kicker">${k}</p><h1 class="hub-title">${t}</h1></div></div>`;
/* tout ce qui est déjà sur le site : PDF (Mes PDF, cours reliés, PDF rangés dans un cours) puis fiches et QCM */
const LB={list:null,q:'',busy:false};
async function lib(){
  if(LB.busy)return;LB.busy=true;
  try{await KNeed('pdf');let L=[];for(let i=0;i<20&&!(window._k98&&window._k98.library);i++)await new Promise(r=>setTimeout(r,100));
    if(window._k98)L=(await window._k98.library()).map(x=>({g:x.g,n:x.n,m:x.m,ic:x.m==='annale'?'history_edu':'picture_as_pdf',fid:x.fid,cidp:x.cid,pid:x.pid,get:x.get}));
    const C=G('courses',[])||[],Q=G('questions',[])||[],qn={};Q.forEach(q=>{qn[q.courseId]=(qn[q.courseId]||0)+1;});
    (G('folders',[])||[]).filter(f=>!f.isAnnale&&f.type!=='annales').forEach(f=>C.filter(c=>c.folderId===f.id).forEach(c=>{let fi=false;try{const x=typeof getFiche==='function'&&getFiche(c.id);fi=!!(x&&x.content);}catch(e){}
      if(fi||qn[c.id])L.push({g:'Fiches et QCM · '+f.name,n:c.name,m:[fi?'fiche':'',qn[c.id]?qn[c.id]+' QCM':''].filter(Boolean).join(' + '),ic:'menu_book',cid:c.id,fid:f.id});}));
    LB.list=L;}catch(e){console.warn('[ultra] bibliothèque',e);LB.list=LB.list||[];}
  LB.busy=false;drawLib();
}
const nrm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function drawLib(){
  const b=$('ul-lib');if(!b)return;
  if(!LB.list){b.innerHTML='<p class="ul-lib-e">Recherche de tes cours…</p>';return;}
  if(SC&&!LB.list.some(inScope)){b.innerHTML='<p class="ul-lib-e">Aucun document pour « '+esc(SC.name)+' » pour l’instant. Dépose le PDF juste au-dessus, ou affiche tous tes cours.</p>';return;}
  if(!LB.list.length){b.innerHTML='<p class="ul-lib-e">Rien pour l’instant. Dépose ton premier PDF juste au-dessus.</p>';return;}
  const q=nrm(LB.q);let g='',h='';
  LB.list.forEach((x,i)=>{if(!inScope(x))return;if(q&&!nrm(x.n+' '+x.g).includes(q))return;if(x.g!==g){g=x.g;h+=`<h4>${esc(g)}</h4>`;}h+=`<button type="button" data-l="${i}"><span class="ms">${x.ic}</span><b translate="no">${esc(x.n)}</b><small>${esc(x.m||'')}</small></button>`;});
  b.innerHTML=h||'<p class="ul-lib-e">Aucun cours avec ce mot.</p>';
}
function srcCard(){
  const s=U.src;if(!s||s.kind==='folder'||s.kind==='none')return '';
  const pdf=s.kind==='pdf',N=s.pages||0,T=s.toc||[];
  return `<div class="ul-src">
    <div class="ul-src-h">${pdf?'<canvas id="ul-thumb" aria-hidden="true"></canvas>':'<span class="ul-src-ic"><span class="ms">menu_book</span></span>'}
      <div><b translate="no">${esc(s.name)}</b><small>${pdf?`${pgs(N)} · ${(s.size/1048576).toFixed(1).replace('.',',')} Mo`:esc(s.info||'')}</small>
      <button type="button" class="ul-link" onclick="uaClearSrc()">Changer de cours</button></div></div>
    ${pdf&&N>1?`<div class="ul-rg"><span class="ua-lbl">Quelles pages ?</span><div class="ul-rg-r">
      ${T.length>1?`<select class="fi" aria-label="Thème" onchange="uaTheme(this.value)"><option value="">Tout le document</option>${T.map((t,i)=>`<option value="${i}"${t.p===s.from&&t.b===s.to?' selected':''}>${esc(t.t)} (p. ${t.p}${t.b>t.p?'–'+t.b:''})</option>`).join('')}</select>`:''}
      <label>De<input class="fi" type="number" min="1" max="${N}" value="${s.from}" onchange="uaRange(this.value,null)"></label><label>à<input class="fi" type="number" min="1" max="${N}" value="${s.to}" onchange="uaRange(null,this.value)"></label></div>
      ${s.to-s.from+1>80?'<p class="ul-tip"><span class="ms">lightbulb</span>Ce document est long. Un thème ou 10 à 40 pages à la fois : les explications seront bien plus précises.</p>':''}</div>`:''}
  </div>`;
}
const ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<1?'aujourd’hui':d<2?'hier':`il y a ${d} jours`;};
function saved(){
  const b=$('ul-saved');if(!b)return;
  dbAll().then(A=>{if(!$('ul-saved'))return;let L=A.sort((a,b)=>b.at-a.at);if(SC)L=L.filter(x=>fidOf(x)===SC.fid||!fidOf(x)&&inScope({n:x.src&&x.src.name||''}));b.hidden=!L.length;
    b.innerHTML=L.length?`<h2>Reprendre une séance${SC?` · <span translate="no">${esc(SC.name)}</span>`:''}</h2><div class="ul-sv">${L.slice(0,6).map(x=>`<div class="ul-svc"><button type="button" onclick="uaResume('${esc(x.id)}')"><b translate="no">${esc(x.src.name)}</b><small>${[x.plan&&x.plan.length?`Partie ${Math.min((x.step||0)+1,x.plan.length)} sur ${x.plan.length}`:'',x.sc&&x.sc.n?`${x.sc.ok}/${x.sc.n} au quiz`:'',ago(x.at)].filter(Boolean).join(' · ')}</small><i style="--p:${x.plan&&x.plan.length?Math.round(((x.step||0)+(x.end?1:0))/x.plan.length*100):0}%"></i></button><button type="button" class="ul-svx" onclick="uaForget('${esc(x.id)}')" aria-label="Supprimer cette séance" title="Supprimer cette séance"><span class="ms">close</span></button></div>`).join('')}</div>`:'';
  }).catch(()=>{b.hidden=true;});
}
const howCard=(s,langKnown,order,n)=>`<section class="ua-card">
        <h3><span class="ua-n">2</span>${n}</h3>
        <div class="ua-lbl">Méthode</div>
        <div class="ua-modes">${order.map(k=>{const m=MODES[k];return `<button type="button" class="ua-mode${s.mode===k?' on':''}" aria-pressed="${s.mode===k}" onclick="uaSet('mode','${k}')"><span class="ms">${m.ic}</span><b>${m.t}</b><small>${m.d}</small></button>`;}).join('')}</div>
        <div class="ua-lbl">Niveau</div>
        <div class="kp-seg">${[['debutant','Débutant'],['inter','Intermédiaire'],['avance','Avancé']].map(([k,t])=>`<button class="kp-seg-b${s.level===k?' active':''}" onclick="uaSet('level','${k}')">${t}</button>`).join('')}</div>
        <div class="ua-lbl">Langue des explications</div>
        <div class="ua-chips">${LANGS.map(([n])=>`<button class="ua-chip${s.lang===n?' on':''}" translate="no" onclick="uaSet('lang','${n}')">${n}</button>`).join('')}<button class="ua-chip${langKnown?'':' on'}" onclick="uaOtherLang()">${langKnown?'Autre…':esc(s.lang)}</button></div>
      </section>`;
const aiPill=()=>`<button class="ua-aist" onclick="KAI.openKeyDialog().then(()=>uaRender())">${window.KAI&&KAI.hasKey()?'<span class="ua-dot on"></span>IA gratuite Gemini activée':'<span class="ua-dot"></span>IA gratuite à activer (2 min)'}<span class="ms">chevron_right</span></button>`;
function renderSetup(){
  const root=$('ua-root');if(!root)return;
  U.view='setup';document.body.classList.remove('ul-on');
  if(window.KAI&&KAI.warm)KAI.warm();if(window.KFAST&&KFAST.warm)KFAST.warm();   /* v213 : connexion à l'IA prête avant de commencer */
  const s=set(),src=U.src,langKnown=LANGS.some(l=>l[0]===s.lang),y=scrollY,ly=$('ul-lib')?$('ul-lib').scrollTop:0;
  root.className='ua ua-v-setup';
  if(U.smart){root.innerHTML=smartSetupHTML(s,langKnown);return;}
  const card=srcCard(),r=rng(),sum=src&&card?[src.name,r&&(r[0]>1||r[1]<src.pages)?`p. ${r[0]} à ${r[1]}`:'',(MODES[s.mode]||MODES.guided).t,s.lang].filter(Boolean).join(' · '):'';
  root.innerHTML=`
  <div class="ua-setup">
    ${hero('Ton prof particulier','Apprentissage Ultra',SC?'matiere':'outils')}
    ${SC?`<div class="k214-sc"><span class="ms">school</span><p>Seulement <b translate="no">${esc(SC.name)}</b></p><button type="button" onclick="uaScopeOff()">Voir toutes mes matières</button></div>`:''}
    <section id="ul-saved" hidden></section>
    <div class="ua-grid">
      <section class="ua-card">
        <h3><span class="ua-n">1</span>Ton cours</h3>
        ${card||`<div class="ua-drop" id="ua-drop" role="button" tabindex="0" onclick="document.getElementById('ua-file').click()">
            <span class="ua-drop-ic"><span class="ms">upload_file</span></span><b>Dépose ton cours</b><small>PDF, Word ou PowerPoint. Ou clique pour le choisir.</small></div>
          <div class="ul-lh"><span class="ua-lbl">Ou un cours déjà sur le site</span><label class="ul-lq"><span class="ms">search</span><input type="search" placeholder="Rechercher" aria-label="Rechercher un cours" value="${esc(LB.q)}" oninput="uaLibQ(this.value)"></label></div>
          <div class="ul-lib" id="ul-lib"></div>`}
        <input type="file" id="ua-file" accept="${window.kcDoc?kcDoc.accept:'application/pdf'}" hidden onchange="uaPickFile(this.files[0]);this.value=''">
      </section>
      ${howCard(s,langKnown,['guided','teach','interactive','socratic','summary','free'],'Comment tu veux apprendre')}
    </div>
    <div class="ua-go-row">
      ${aiPill()}<span class="ua-flex ul-sum" translate="no">${esc(sum)}</span>
      <button class="btn btn-g" onclick="uaStart(true)"><span class="ms">forum</span>Sans document</button>
      <button class="btn btn-p ua-go" onclick="uaStart()"${card?'':' disabled'}>Commencer<span class="ms">arrow_forward</span></button>
    </div>
  </div>`;
  scrollTo(0,y);
  const dz=$('ua-drop');
  if(dz){
    ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over');}));
    ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,()=>dz.classList.remove('over')));
    dz.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f)uaPickFile(f);});
    dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dz.click();}});
    const lb=$('ul-lib');drawLib();lb.scrollTop=ly;if(!LB.list||Date.now()-(LB.at||0)>4000){LB.at=Date.now();lib();}
    lb.addEventListener('click',async e=>{const b=e.target.closest('[data-l]');if(!b||b.classList.contains('busy'))return;const x=LB.list[+b.dataset.l];if(x.cid){uaPickCourse(x.cid);return;}pickFid=x.fid||(SC&&SC.fid)||'';
      b.classList.add('busy');try{const sr=await x.get();if(!sr)throw new Error('PDF introuvable');await usePdf(sr.buf,x.n,sr);}catch(err){console.warn('[ultra]',err);showNotif('Impossible d’ouvrir ce PDF','err');b.classList.remove('busy');}});
  }
  const th=$('ul-thumb');if(th&&U.pdf)U.pdf.getPage(src.from||1).then(p=>{const v=p.getViewport({scale:1}),vp=p.getViewport({scale:220/v.width});th.width=vp.width;th.height=vp.height;return p.render({canvasContext:th.getContext('2d'),viewport:vp}).promise;}).catch(()=>{});
  saved();
}
window.uaLibQ=v=>{LB.q=v;drawLib();};
window.uaRange=function(a,b){const s=U.src;if(!s||!s.pages)return;const cl=v=>Math.max(1,Math.min(s.pages,Math.round(+v)||1));if(a!=null){s.from=cl(a);if(s.to<s.from)s.to=s.from;}if(b!=null){s.to=cl(b);if(s.from>s.to)s.from=s.to;}renderSetup();};
window.uaTheme=function(i){const s=U.src;if(!s)return;const t=i===''?null:s.toc[+i];s.from=t?t.p:1;s.to=t?t.b:s.pages;renderSetup();};
window.uaSet=function(k,v){SS((U.smart&&k==='mode'?'kp_smart_':'kp_ultra_')+k,v);if(U.view==='setup')renderSetup();else syncBar();};

/* ───────── Révision intelligente (v63) : un dossier entier + l'algorithme d'oubli ───────── */
function folderOptions(cur){
  const F=(G('folders',[])||[]).filter(f=>!f.isAnnale&&f.type!=='annales'),C=G('courses',[])||[],SF=G('subFolders',[])||[];
  const arch=fid=>{try{return typeof isFolderArchived==='function'&&isFolderArchived(fid);}catch(e){return false;}};
  const opt=(v,t)=>`<option value="${v}"${v===cur?' selected':''}>${esc(t)}</option>`;
  let h=opt('all','Toutes mes matières (questions prioritaires)');
  [...F].sort((a,b)=>arch(a.id)-arch(b.id)).forEach(f=>{
    const n=C.filter(c=>c.folderId===f.id).length;if(!n)return;
    const sfs=SF.filter(x=>x.folderId===f.id);
    h+=`<optgroup label="${esc(f.name)}${arch(f.id)?' (terminée)':''}">`+opt('f:'+f.id,f.name+' · toute la matière · '+n+' cours')+
      sfs.map(sf=>{const S=sfDeep(sf.id),k=C.filter(c=>S.includes(c.subFolderId)).length;return k?opt('s:'+sf.id,'Dossier « '+sf.name+' » · '+k+' cours'):'';}).join('')+'</optgroup>';
  });
  return h;
}
function smartSetupHTML(s,langKnown){
  const src=U.src&&U.src.kind==='folder'?U.src:null;
  const order=['interactive','teach','guided','socratic','summary','free'];
  return `
  <div class="ua-setup">
    <div class="ua-hero">
      <div class="hub-header kc-pagehead k176-h"><button class="hub-back" onclick="showScreen('modes-hub')" aria-label="Retour"><span class="ms">arrow_back</span></button><div class="k176-ht"><p class="hub-kicker">Ton dossier, expliqué ou en quiz</p><h1 class="hub-title">Révision intelligente</h1></div></div>
      <p>Choisis une matière ou un dossier : l’IA part de tes questions les plus fragiles (algorithme d’oubli), t’interroge de façon interactive ou t’explique le cours comme un prof. Tu peux lui écrire à tout moment pour changer ta demande, dans la langue que tu veux.</p>
    </div>
    <div class="ua-grid">
      <section class="ua-card">
        <h3><span class="ua-n">1</span>Ton dossier</h3>
        <label class="ua-lbl" for="ua-folder">Matière ou dossier</label>
        <select class="fi" id="ua-folder" onchange="uaPickFolder(this.value)"><option value="">Choisir…</option>${folderOptions(src?src.scope:'')}</select>
        ${src?`<div class="ua-file ua-file-c"><span class="ua-file-ic"><span class="ms">${src.scope==='all'?'apps':src.scope[0]==='f'?'school':'folder'}</span></span><div><b>${esc(src.name)}</b><small>${esc(src.info||'')}</small></div><button class="ib" title="Retirer" onclick="uaClearSrc()"><span class="ms">close</span></button></div>`:''}
        ${src&&src.prio&&src.prio.length?`<div class="ua-lbl">À retravailler en priorité</div><ul class="ua-prio">${src.prio.slice(0,4).map(x=>`<li><i style="background:${x.d==='hard'?'var(--error)':x.d==='medium'?'var(--gold,#e8930c)':'var(--on-sv)'}"></i>${esc(String(x.q.question).slice(0,90))}${x.q.question.length>90?'…':''}</li>`).join('')}</ul>`:''}
        <div class="ua-or"><span>ou</span></div>
        <div class="ua-alt">
          <button class="btn btn-g btn-sm" onclick="startSmartQCM()"><span class="ms">checklist</span>QCM classique (sans IA)</button>
          <button class="btn btn-g btn-sm" onclick="uaSmartOff()"><span class="ms">picture_as_pdf</span>Envoyer un PDF</button>
        </div>
      </section>
      <section class="ua-card">
        <h3><span class="ua-n">2</span>Comment tu veux réviser</h3>
        <div class="ua-lbl">Méthode</div>
        <div class="ua-modes">${order.map(k=>{const m=MODES[k];return `<button class="ua-mode${s.mode===k?' on':''}${k==='interactive'||k==='teach'?' ua-mode-top':''}" onclick="uaSet('mode','${k}')"><span class="ms">${m.ic}</span><b>${m.t}</b><small>${m.d}</small></button>`;}).join('')}</div>
        <div class="ua-lbl">Langue de la réponse</div>
        <div class="ua-chips">${LANGS.map(([n])=>`<button class="ua-chip${s.lang===n?' on':''}" onclick="uaSet('lang','${n}')">${n}</button>`).join('')}<button class="ua-chip${langKnown?'':' on'}" onclick="uaOtherLang()">${langKnown?'Autre…':esc(s.lang)}</button></div>
        <div class="ua-lbl">Niveau</div>
        <div class="kp-seg">${[['debutant','Débutant'],['inter','Intermédiaire'],['avance','Avancé']].map(([k,t])=>`<button class="kp-seg-b${s.level===k?' active':''}" onclick="uaSet('level','${k}')">${t}</button>`).join('')}</div>
      </section>
    </div>
    <div class="ua-go-row">
      <button class="ua-aist" onclick="KAI.openKeyDialog().then(()=>uaRender())">${window.KAI&&KAI.hasKey()?'<span class="ua-dot on"></span>IA gratuite Gemini activée':'<span class="ua-dot"></span>IA gratuite à activer (2 min)'}<span class="ms">chevron_right</span></button>
      <span class="ua-flex"></span>
      <button class="btn btn-p ua-go" onclick="uaStart()"${src?'':' disabled'}>Commencer<span class="ms">arrow_forward</span></button>
    </div>
  </div>`;
}
const MAX_DOC=260000; // ≈ 65 000 tokens : le dossier est renvoyé à chaque message (limite gratuite de Gemini par minute)
window.uaPickFolder=function(val){
  if(!val){if(U.src&&U.src.kind==='folder'){U.src=null;renderSetup();}return;}
  const F=G('folders',[])||[],SF=G('subFolders',[])||[],C=G('courses',[])||[],Q=G('questions',[])||[];
  let cs=[],name='';
  if(val==='all'){cs=C.filter(c=>{const f=F.find(x=>x.id===c.folderId);return f&&f.type!=='annales'&&!f.isAnnale&&!(typeof isFolderArchived==='function'&&isFolderArchived(f.id));});name='Toutes mes matières';}
  else if(val[0]==='f'){const f=F.find(x=>x.id===val.slice(2));if(!f)return;cs=C.filter(c=>c.folderId===f.id);name=f.name;}
  else{const sf=SF.find(x=>x.id===val.slice(2));if(!sf)return;const S=sfDeep(sf.id);cs=C.filter(c=>S.includes(c.subFolderId));const f=F.find(x=>x.id===sf.folderId);name=(f?f.name+' › ':'')+sf.name;}
  const ids=new Set(cs.map(c=>c.id));
  const bo=id=>{try{return typeof isBoycotted==='function'&&isBoycotted(id);}catch(e){return false;}};
  const qs=Q.filter(q=>ids.has(q.courseId)&&!bo(q.id));
  if(!qs.length){showNotif('Pas encore de questions dans '+(val==='all'?'tes matières':'ce dossier'),'err');return;}
  // Priorités : même calcul que l'ancienne révision intelligente (oubli + taux d'erreur)
  let prio=[];
  try{prio=(typeof computeSrsCandidates==='function'?computeSrsCandidates(100000):[]).filter(x=>ids.has(x.q.courseId)&&!bo(x.q.id)).slice(0,val==='all'?60:30);}catch(e){}
  prio.forEach(x=>{try{x.d=getDiff(x.q.id);}catch(e){x.d='new';}});
  const L='ABCDEFGH',cname={};cs.forEach(c=>cname[c.id]=c.name);
  const fmtQ=(q,i)=>{const ok=Array.isArray(q.correct)?q.correct:[q.correct];
    return (i+1)+'. '+q.question+'\n'+(q.answers||[]).map((a,j)=>'  '+L[j]+') '+a+(ok.includes(j)?'  ← bonne réponse':'')).join('\n')+(q.expl?'\n  Explication : '+q.expl:'');};
  let txt=(val==='all'?'RÉVISION DE TOUTES MES MATIÈRES':'DOSSIER : '+name)+' ('+cs.length+' cours, '+qs.length+' QCM)\n';
  if(prio.length)txt+='\n=== QUESTIONS PRIORITAIRES (algorithme d’oubli : ratées souvent ou pas revues depuis longtemps) ===\n'+prio.map((x,i)=>{
    const when=x.attempts===0?'jamais faite':x.daysSince>=2?'vue il y a '+Math.round(x.daysSince)+' j':'vue récemment';
    return fmtQ(x.q,i)+'\n  [cours : '+(cname[x.q.courseId]||'?')+' · '+(x.attempts?Math.round(x.errRate*100)+' % d’erreurs sur '+x.attempts+' essai'+(x.attempts>1?'s':'')+' · ':'')+when+']';
  }).join('\n\n')+'\n';
  let cut=false;
  if(val!=='all'){
    for(const c of cs){
      if(txt.length>MAX_DOC){cut=true;break;}
      let fiche='';try{const fx=typeof getFiche==='function'?getFiche(c.id):null;fiche=fx&&fx.content?String(fx.content):'';}catch(e){}
      const cq=qs.filter(q=>q.courseId===c.id);
      if(!fiche&&!cq.length)continue;
      txt+='\n\n##### COURS : '+c.name+' #####\n';
      if(fiche)txt+='--- Fiche ---\n'+fiche.slice(0,25000)+'\n';
      if(cq.length)txt+='--- QCM ('+cq.length+') ---\n'+cq.map(fmtQ).join('\n\n');
    }
    if(txt.length>MAX_DOC){txt=txt.slice(0,MAX_DOC);cut=true;}
    if(cut)txt+='\n\n(… le reste du dossier n’a pas été envoyé : il est trop long. Si l’étudiant parle d’un cours absent, dis-lui de choisir un dossier plus petit.)';
  }
  const nh=prio.filter(x=>x.d==='hard').length;
  U.pdf=null;
  U.src={kind:'folder',scope:val,name,prio,text:txt,
    info:cs.length+' cours · '+qs.length+' QCM'+(prio.length?' · '+prio.length+' prioritaires'+(nh?' dont '+nh+' difficiles':''):'')+(cut?' · dossier très long : début seulement':'')};
  renderSetup();
};
window.uaSmart=function(scope){
  U.smart=true;U._entering=true;
  if(U.view==='conv'){if(U.ctrl)U.ctrl.abort();doKeep();U.view='setup';}
  U.src=null;
  if(typeof showScreen==='function')showScreen('ultra');
  U._entering=false;
  if(scope)uaPickFolder(scope);else renderSetup();
};
window.uaSmartOff=function(){U.smart=false;U.src=null;renderSetup();};
function hookSmart(){
  const cur=window.startSmartReview;
  if(cur&&cur._ua)return;
  if(typeof cur==='function'&&!window.startSmartQCM)window.startSmartQCM=cur;
  const w=function(){uaSmart();};w._ua=true;
  window.startSmartReview=w;
}
if(!window.startSmartQCM)window.startSmartQCM=function(){
  const items=typeof computeSrsCandidates==='function'?computeSrsCandidates(10):[];
  if(!items.length){showNotif('Aucune question à réviser','info');return;}
  launchS(items.map(i=>i.q),'Révision intelligente',false,false,false,false,false);
};
hookSmart();
window.addEventListener('load',hookSmart);
window.uaOtherLang=async function(){
  const v=await kcPrompt('Dans quelle langue veux-tu les explications ?',set().lang);
  if(v&&v.trim())uaSet('lang',v.trim().slice(0,30));
};
window.uaClearSrc=function(){U.src=null;U.pdf=null;renderSetup();};
/* un PDF choisi (fichier ou déjà sur le site) : pages, thèmes trouvés, tout le document par défaut */
let pickFid='';
async function usePdf(buf,name,sr){
  await KNeed('pdf');
  const d=await pdfjsLib.getDocument({data:buf.slice(0)}).promise,n=d.numPages;let T=[];
  try{const K=window._k90;let t=sr&&sr.segs&&sr.segs.length&&window.kcStudyToc?await window.kcStudyToc(d,sr.segs,sr.pages):K&&K.outline?await K.outline(d):null;
    t=(t||[]).filter(x=>x&&x.p>=1&&x.p<=n&&!x.flat);if(t.length>1&&t.length<=80&&t.length<n*.6&&t.filter(x=>/^(diaposit|slide|page|p[áa]gina|folie)/i.test(x.title||x.label||'')).length<t.length/2)T=t.map((x,i)=>({t:String(x.title&&x.label&&x.title!==x.label?x.label+' · '+x.title:x.title||x.label||'Partie '+(i+1)).slice(0,80),p:x.p,b:Math.max(x.p,t[i+1]?t[i+1].p-1:n)}));}catch(e){}
  const fid=pickFid;pickFid='';U.pdf=d;U.src={kind:'pdf',fid:fid||(SC?SC.fid:''),name:String(name).replace(/\.pdf$/i,''),size:buf.byteLength,pages:n,buf,toc:T,from:1,to:n};
  renderSetup();
}
window.uaPickFile=async function(f){
  if(!f)return;if(window.kcDoc&&kcDoc.is(f)){f=(await kcDoc.pdf([f]))[0];if(!f)return;}
  if(f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)){showNotif('Choisis un PDF, un Word ou un PowerPoint','err');return;}
  if(f.size>120*1024*1024){showNotif('PDF trop gros (120 Mo max)','err');return;}
  try{await usePdf(await f.arrayBuffer(),f.name);}catch(e){console.warn('[ultra]',e);showNotif('Impossible de lire ce PDF','err');}
};
window.uaPickCourse=function(cid){
  const c=(G('courses',[])||[]).find(x=>x.id===cid);if(!c)return;
  const qs=(G('questions',[])||[]).filter(q=>q.courseId===cid);
  let fiche='';try{const fx=typeof getFiche==='function'?getFiche(cid):null;fiche=fx&&fx.content?String(fx.content):'';}catch(e){}
  const L='ABCDEFGH';
  let txt='COURS : '+c.name+'\n';
  if(fiche)txt+='\n=== FICHE DE COURS ===\n'+fiche.slice(0,200000)+'\n';
  if(qs.length)txt+='\n=== QCM DU COURS ('+qs.length+') ===\n'+qs.slice(0,400).map((q,i)=>{
    const ok=Array.isArray(q.correct)?q.correct:[q.correct];
    return (i+1)+'. '+q.question+'\n'+(q.answers||[]).map((a,j)=>'  '+L[j]+') '+a+(ok.includes(j)?'  ← bonne réponse':'')).join('\n')+(q.expl?'\n  Explication : '+q.expl:'');
  }).join('\n\n');
  if(!fiche&&!qs.length){showNotif('Ce cours n’a ni fiche ni QCM : dépose plutôt le PDF','err');return;}
  U.pdf=null;
  U.src={kind:'course',courseId:cid,name:c.name,info:(fiche?'fiche + ':'')+qs.length+' QCM',text:txt};
  renderSetup();
};

/* ───────── Séances gardées (v211) : base « kineplus-ultra », les 6 dernières, PDF compris ───────── */
let DBP=null;
const db=()=>DBP||(DBP=new Promise((ok,no)=>{const r=indexedDB.open('kineplus-ultra',1);r.onupgradeneeded=()=>{r.result.createObjectStore('s',{keyPath:'id'});r.result.createObjectStore('f');};r.onsuccess=()=>ok(r.result);r.onerror=()=>{DBP=null;no(r.error);};}));
const tx=async(st,m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction(st,m),r=f(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error);});};
const dbAll=()=>tx('s','readonly',s=>s.getAll());
let svT=0;
function keep(now){clearTimeout(svT);svT=setTimeout(doKeep,now?0:500);}
async function doKeep(){
  if(!U.src||U.src.kind==='none'||!U.id||U.log.length<2)return;
  try{const s=U.src,o={id:U.id,at:Date.now(),fid:s.fid||fidOf({src:s}),src:Object.assign({},s,{buf:null,prio:null}),log:U.log.map(x=>Object.assign({},x,{img:x.th||''})),plan:U.plan,step:U.step,end:U.end,sc:U.sc,smart:U.smart,mode:set().mode,pg:CP};
    await tx('s','readwrite',x=>x.put(o));if(s.kind==='pdf'&&s.buf&&U.fid!==U.id){U.fid=U.id;await tx('f','readwrite',x=>x.put(s.buf,U.id));}
    const L=(await dbAll()).sort((a,b)=>b.at-a.at);for(const x of L.filter(x=>L.filter(y=>(y.fid||'')===(x.fid||'')&&y.at>x.at).length>=6).concat(L.slice(18))){await tx('s','readwrite',z=>z.delete(x.id));await tx('f','readwrite',z=>z.delete(x.id));}
  }catch(e){console.warn('[ultra] séance non gardée',e);}
}
window.uaForget=async id=>{try{await tx('s','readwrite',s=>s.delete(id));await tx('f','readwrite',s=>s.delete(id));}catch(e){}saved();};
window.uaResume=async function(id){
  const o=await tx('s','readonly',s=>s.get(id)).catch(()=>null);if(!o){showNotif('Séance introuvable','err');return;}
  U.src=o.src;U.pdf=null;U.smart=!!o.smart;
  if(o.src.kind==='pdf'){const buf=await tx('f','readonly',s=>s.get(id)).catch(()=>null);if(!buf){showNotif('Le PDF de cette séance n’est plus là : choisis-le à nouveau','err');return;}
    try{await KNeed('pdf');U.src.buf=buf;U.pdf=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;}catch(e){showNotif('Impossible de lire ce PDF','err');return;}}
  U.id=U.fid=id;U.log=o.log||[];U.plan=o.plan||[];U.step=o.step||0;U.end=!!o.end;U.sc=o.sc||{ok:0,n:0};U.doc=U.up=null;if(o.mode)SS(U.smart?'kp_smart_mode':'kp_ultra_mode',o.mode);
  renderConv();
  U.log.forEach((x,i)=>{if(x.w==='me')addMsg('me',x.t,x.img,i);else{const m=addMsg('ai','',null,i);renderAI(m,x.t,true,i<U.log.length-1);}});
  if(o.pg>1&&U.pdf&&U.pdfOpen)setTimeout(()=>uaGoPage(o.pg,1),500);
  const l=U.log[U.log.length-1];if(l&&l.w==='me')reply();
};

/* ───────── Discussion ───────── */
/* v213 : ne plus attendre l'envoi du PDF. Petit PDF : envoyé tel quel. Sinon la 1re réponse part tout de suite avec le TEXTE des pages (lu sur l'appareil),
   pendant que le PDF complet (schémas compris) est envoyé une seule fois chez Google : dès le message suivant, l'IA l'a en entier. */
const srcKey=s=>[U.id,s.name,s.from,s.to].join('|');
async function docBuf(s){
  if(!(s.from>1||s.to<s.pages))return s.buf;
  try{const {PDFDocument}=await window._k96.pdfLib(),a=await PDFDocument.load(s.buf.slice(0),{ignoreEncryption:true}),b=await PDFDocument.create();(await b.copyPages(a,Array.from({length:s.to-s.from+1},(_,i)=>s.from-1+i))).forEach(p=>b.addPage(p));return (await b.save()).buffer;}
  catch(e){console.warn('[ultra] extrait impossible',e);return null;}
}
/* le texte des pages, 6 à la fois ; e = assez de texte pour commencer (un scan n'en a pas) */
async function docText(s){
  const n=s.to-s.from+1,T=[];let k=0;await Promise.all(Array.from({length:6},async()=>{while(k<n){const i=k++;try{const c=await (await U.pdf.getPage(s.from+i)).getTextContent();T[i]=c.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();}catch(e){T[i]='';}}}));
  let t='';for(let i=0;i<n&&t.length<260000;i++)t+=`\n[p. ${s.from+i}]\n${T[i]}`;return {t,ok:T.join('').length>n*180};
}
async function docParts(){
  if(U.doc)return U.doc;const s=U.src;
  if(s.kind==='course'||s.kind==='folder')return U.doc=[{text:s.text}];
  if(s.kind!=='pdf')return U.doc=[];
  const key=srcKey(s),part=s.from>1||s.to<s.pages,here=()=>U.src===s&&srcKey(s)===key;
  const cite={text:'Document : « '+s.name+' ».'+(part?`\nCe document est un extrait : sa 1re page est la page ${s.from} du cours, sa dernière la page ${s.to}. Pour citer une page, utilise TOUJOURS le numéro du cours (page de l’extrait + ${s.from-1}).`:'')};
  const txt=d=>[{text:'Document « '+s.name+' » (texte de chaque page, sans les images) :\n'+d.t}];
  if(U.up&&U.up.key===key){if(U.up.txt)return U.up.txt;return U.up.p;}
  const X=U.up={key,txt:null};
  X.p=(async()=>{
    const small=async b=>{const p=await KAI.pdfPart(new File([b],s.name+'.pdf',{type:'application/pdf'}));return [p.part,cite];};
    const full=(async()=>{const b=await docBuf(s);if(!b)return null;if(b.byteLength<300*1024)return small(b);
      try{if(b.byteLength<=50*1024*1024)return [await KAI.upload(b,s.name),cite];}catch(e){if(e&&e.kind==='key')throw e;console.warn('[ultra] envoi du PDF',e);}
      return b.byteLength<=14*1024*1024?small(b):null;})();
    full.then(d=>{if(d&&here())U.doc=d;},()=>{});
    const fast=docText(s).then(d=>{X.t=d;if(!d.ok)return full.then(f=>f||txt(d));return Promise.race([full,new Promise(r=>setTimeout(r,250))]).then(f=>f||txt(d));});
    const d=await Promise.race([full.then(f=>f||new Promise(()=>{}),()=>new Promise(()=>{})),fast]);X.txt=d;full.then(f=>{if(!f&&here())U.doc=X.t?txt(X.t):d;},()=>{if(here())U.doc=X.t?txt(X.t):d;});return d;
  })();
  X.p.catch(()=>{if(U.up===X)U.up=null;});return X.p;
}
window.uaStart=async function(blank){
  if(!window.KAI){showNotif('Module IA non chargé : recharge la page','err');return;}
  if(blank===true)U.src={kind:'none',name:'Discussion libre'};
  if(!U.src){showNotif('Choisis d’abord ton cours','err');return;}
  if(!(await KAI.ensureKey())){renderSetup();return;}
  U.id='u'+Date.now().toString(36);U.log=[];U.plan=[];U.step=0;U.end=false;U.sc={ok:0,n:0};U.doc=U.up=null;
  renderConv();
  say(U.src.kind==='none'?'On commence ?':U.src.kind==='folder'?'Révision de « '+U.src.name+' » · '+(MODES[set().mode]||MODES.guided).t:'C’est parti avec « '+U.src.name+' »');
};
window.uaBack=function(){if(U.ctrl)U.ctrl.abort();if(U.obs)U.obs.disconnect();doKeep().finally(()=>{U.src=U.src&&U.src.kind==='none'?null:U.src;renderSetup();});};
window.uaRestart=async function(){if(U.log.length>2&&!(await kcConfirm('Recommencer cette séance depuis le début ?\nLa discussion actuelle sera effacée.',{ok:'Recommencer'})))return;if(U.busy&&U.ctrl)U.ctrl.abort();const old=U.id;setTimeout(()=>{if(old)uaForget(old);uaStart(U.src&&U.src.kind==='none');},60);};
const small=()=>innerWidth<=1000;
window.uaTogglePdf=function(){U.pdfOpen=!U.pdfOpen;const r=$('ua-root');if(r)r.classList.toggle('ua-nopdf',!U.pdfOpen);pdfBtn();if(U.pdfOpen)refit();};
function pdfBtn(){const b=$('ua-pdfbtn');if(b){b.setAttribute('aria-pressed',U.pdfOpen);b.innerHTML=`<span class="ms">${small()?(U.pdfOpen?'forum':'menu_book'):U.pdfOpen?'left_panel_close':'left_panel_open'}</span><span>${small()?(U.pdfOpen?'Discussion':'Cours'):U.pdfOpen?'Masquer le cours':'Voir le cours'}</span>`;}}
function syncBar(){
  const s=set(),i=$('ua-doc-info');
  if(i){const r=rng();i.textContent=[r?(r[0]>1||r[1]<U.src.pages?`pages ${r[0]} à ${r[1]}`:pgs(U.src.pages)):'',U.sc.n?`quiz : ${U.sc.ok}/${U.sc.n}`:''].filter(Boolean).join(' · ')||(MODES[s.mode]||MODES.guided).t;}
  const p=$('ul-plan');if(!p)return;const n=U.plan.length;p.hidden=!n;if(!n)return;
  p.innerHTML=`<button type="button" class="ul-pb" aria-expanded="${!!U.po}" onclick="uaPlan()"><span class="ms">${U.end?'task_alt':'checklist'}</span><span class="ul-pt"><b>${U.end?'Cours terminé':`Partie ${U.step+1} sur ${n}`}</b><span translate="no">${U.end?'':esc(U.plan[U.step])}</span></span><span class="ul-pp">${U.plan.map((x,k)=>`<i class="${U.end||k<U.step?'ok':k===U.step?'on':''}"></i>`).join('')}</span><span class="ms">${U.po?'expand_less':'expand_more'}</span></button>
    ${U.po?`<div class="ul-pl" translate="no">${U.plan.map((x,k)=>`<button type="button" class="${U.end||k<U.step?'ok':k===U.step?'on':''}" onclick="uaPart(${k})"><span class="n">${U.end||k<U.step?'<span class="ms">check</span>':k+1}</span>${esc(x)}</button>`).join('')}<button type="button" class="bil" onclick="uaBilan()"><span class="ms">flag</span><span translate="yes">Faire le bilan maintenant</span></button></div>`:''}`;
}
window.uaPlan=()=>{U.po=!U.po;syncBar();};
window.uaPart=k=>{U.po=false;syncBar();if(!U.busy)say(`Va à la partie ${k+1} : « ${U.plan[k]} ».`);};
window.uaBilan=()=>{U.po=false;syncBar();if(U.busy)return;const L=U.log.filter(x=>x.w==='me'&&/✗$/.test(x.t)).length;say(`Fais mon bilan de séance : ce que je maîtrise, ce que je dois revoir (avec les pages), et 3 conseils précis pour l’examen.${U.sc.n?` J’ai eu ${U.sc.ok} bonnes réponses sur ${U.sc.n}${L?`, ${L} erreur${L>1?'s':''} à analyser`:''}.`:''} Termine par des flashcards sur mes points faibles.`);};
function renderConv(){
  const root=$('ua-root');if(!root)return;
  U.view='conv';U.po=false;if(document.body.dataset.screen==='ultra')document.body.classList.add('ul-on');
  const hasPdf=!!(U.src&&U.src.kind==='pdf'&&U.pdf),s=set();if(small())U.pdfOpen=false;
  root.className='ua ua-v-conv ul'+(hasPdf?' ua-haspdf':'')+(hasPdf&&!U.pdfOpen?' ua-nopdf':'');root.style.setProperty('--ul-l',Math.max(28,Math.min(66,+LS('kp_ul_split','50')||50))+'%');
  root.innerHTML=`
  <header class="ua-bar">
    <button class="ib" title="Quitter la séance (elle est gardée)" aria-label="Quitter la séance" onclick="uaBack()"><span class="ms">arrow_back</span></button>
    <div class="ua-doc"><b translate="no">${esc(U.src.name)}</b><small id="ua-doc-info"></small></div>
    <span class="ua-flex"></span>
    <select class="ua-mini" aria-label="Méthode" title="Méthode" onchange="uaSet('mode',this.value);uaModeSwitched(this.value)">${Object.entries(MODES).map(([k,m])=>`<option value="${k}"${k===s.mode?' selected':''}>${esc(m.t)}</option>`).join('')}</select>
    <select class="ua-mini" translate="no" aria-label="Langue" title="Langue" onchange="uaSet('lang',this.value)">${[...new Set([s.lang,...LANGS.map(l=>l[0])])].map(n=>`<option${n===s.lang?' selected':''}>${esc(n)}</option>`).join('')}</select>
    ${hasPdf?'<button class="btn btn-g btn-sm" id="ua-pdfbtn" onclick="uaTogglePdf()"></button>':''}
    <button class="ib" title="Recommencer la séance" aria-label="Recommencer la séance" onclick="uaRestart()"><span class="ms">restart_alt</span></button>
  </header>
  <div class="ua-body">
    ${hasPdf?`<aside class="ul-doc" aria-label="Ton cours"><div class="ul-tb"><button type="button" class="ib" onclick="uaStep(-1)" aria-label="Page précédente"><span class="ms">keyboard_arrow_up</span></button><button type="button" class="ib" onclick="uaStep(1)" aria-label="Page suivante"><span class="ms">keyboard_arrow_down</span></button>
      <label class="ul-pn"><input id="ul-p" inputmode="numeric" value="${U.src.from}" aria-label="Aller à la page" onchange="uaGoPage(+this.value||1)">/ ${U.src.pages}</label><span class="ua-flex"></span>
      <button type="button" class="ib" onclick="uaZoom(-1)" aria-label="Dézoomer"><span class="ms">remove</span></button><button type="button" class="ul-z" id="ul-z" onclick="uaZoom(0)" title="Ajuster à la largeur">100 %</button><button type="button" class="ib" onclick="uaZoom(1)" aria-label="Zoomer"><span class="ms">add</span></button>
      <button type="button" class="ul-xp" title="Expliquer cette page" onclick="uaExplainPage()"><span class="ms">auto_awesome</span><span>Expliquer cette page</span></button></div>
      <div class="ul-pages" id="ua-pdf" tabindex="0"></div><p class="ul-dh">Trace un cadre sur la page pour poser une question sur ce passage</p></aside><div class="ul-split" role="separator" aria-orientation="vertical" aria-label="Largeur du cours" tabindex="0"></div>`:''}
    <section class="ua-chat"><div class="ul-plan" id="ul-plan" hidden></div>
      <div class="ua-thread" id="ua-thread" aria-live="polite"></div>
      <div class="ua-quick" id="ua-quick">${QUICK.map(([t,ic],i)=>`<button class="ua-qb" onclick="uaQuick(${i})"><span class="ms">${ic}</span>${t}</button>`).join('')}</div>
      <div class="ua-composer">
        <textarea id="ua-input" rows="1" placeholder="Pose une question ou réponds…" aria-label="Ton message" oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,160)+'px'" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();uaSend();}"></textarea>
        <button class="ua-send" id="ua-send" onclick="uaSend()" aria-label="Envoyer"><span class="ms">arrow_upward</span></button>
      </div>
      <p class="ua-hint">L’IA peut se tromper : vérifie avec ton cours</p>
    </section>
  </div>`;
  pdfBtn();syncBar();
  if(hasPdf){Z=1;buildPdf();split(root.querySelector('.ul-split'));}
}
function split(h){
  let on=false;const body=h.parentNode,root=$('ua-root'),put=x=>{const v=Math.max(28,Math.min(66,x));root.style.setProperty('--ul-l',v+'%');SS('kp_ul_split',v.toFixed(1));};
  h.addEventListener('pointerdown',e=>{on=true;h.setPointerCapture(e.pointerId);h.classList.add('on');e.preventDefault();});
  h.addEventListener('pointermove',e=>{if(!on)return;const r=body.getBoundingClientRect();put((e.clientX-r.left)/r.width*100);});
  const end=()=>{if(on){on=false;h.classList.remove('on');refit();}};h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
  h.addEventListener('keydown',e=>{const d=e.key==='ArrowLeft'?-3:e.key==='ArrowRight'?3:0;if(d){e.preventDefault();put(parseFloat(root.style.getPropertyValue('--ul-l'))+d);refit();}});
  h.addEventListener('dblclick',()=>{put(50);refit();});
}

/* ───────── Le cours à gauche : pages nettes, zoom, cadre à la souris ───────── */
let Z=1,CP=1,fitT=0;
const pageEls=()=>[...document.querySelectorAll('#ua-pdf .ul-page')];
async function buildPdf(){
  const box=$('ua-pdf'),pdf=U.pdf,s=U.src;if(!box||!pdf)return;
  if(U.obs)U.obs.disconnect();
  const v=(await pdf.getPage(s.from)).getViewport({scale:1});if($('ua-pdf')!==box)return;
  U.obs=new IntersectionObserver(E=>E.forEach(en=>{if(en.isIntersecting)renderPage(en.target);else drop(en.target);}),{root:box,rootMargin:'900px 0px'});
  box.innerHTML='';
  for(let i=s.from;i<=s.to;i++){const d=document.createElement('div');d.className='ul-page';d.dataset.p=i;d.style.setProperty('--r',(v.height/v.width).toFixed(4));d.setAttribute('aria-label','Page '+i);box.appendChild(d);U.obs.observe(d);}
  let t=0;box.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(cur,60);},{passive:true});zone(box);CP=s.from;
}
function cur(){const b=$('ua-pdf');if(!b)return;const m=b.getBoundingClientRect(),y=m.top+m.height*.4;let c=null;for(const e of pageEls()){const r=e.getBoundingClientRect();if(r.top<=y)c=e;else break;}if(c){CP=+c.dataset.p;const i=$('ul-p');if(i&&document.activeElement!==i)i.value=CP;}}
function drop(el){if(el.dataset.done&&!el._run){el.innerHTML='';delete el.dataset.done;}}
async function renderPage(el){
  const w=el.clientWidth;if(!w||el.dataset.done===String(w)||el._run)return;el._run=true;
  try{const p=await U.pdf.getPage(+el.dataset.p),v0=p.getViewport({scale:1});el.style.setProperty('--r',(v0.height/v0.width).toFixed(4));
    const k=Math.min(2,Math.max(1.5,devicePixelRatio||1)),vp=p.getViewport({scale:w/v0.width*k}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;el.querySelectorAll('canvas').forEach(x=>x.remove());el.prepend(cv);el.dataset.done=String(w);
  }catch(e){console.warn('[ultra] page',e);}finally{el._run=false;}
}
function refit(){clearTimeout(fitT);fitT=setTimeout(()=>{const b=$('ua-pdf');if(!b)return;const r=b.getBoundingClientRect();pageEls().forEach(e=>{const q=e.getBoundingClientRect();if(q.bottom>r.top-900&&q.top<r.bottom+900)renderPage(e);});},140);}
addEventListener('resize',()=>{if(U.view==='conv'){pdfBtn();refit();}});
window.uaZoom=function(d){const b=$('ua-pdf');if(!b)return;const c=CP;Z=d?Math.max(.6,Math.min(3,+(Z+d*.2).toFixed(2))):1;b.style.setProperty('--z',Z);$('ul-z').textContent=Math.round(Z*100)+' %';const e=b.querySelector(`[data-p="${c}"]`);if(e)b.scrollTop=e.offsetTop-12;refit();};
window.uaStep=d=>uaGoPage(CP+d,1);
window.uaGoPage=function(n,quiet){
  const s=U.src;if(!s||!s.pages)return;n=Math.max(s.from,Math.min(s.to,n));
  if(!U.pdfOpen)uaTogglePdf();
  const b=$('ua-pdf'),el=b&&b.querySelector(`.ul-page[data-p="${n}"]`);if(!el)return;
  b.scrollTo({top:el.offsetTop-12,behavior:Math.abs(n-CP)>4?'auto':'smooth'});CP=n;const i=$('ul-p');if(i)i.value=n;
  if(!quiet){el.classList.remove('fl');void el.offsetWidth;el.classList.add('fl');}
};
/* image d'une page ou d'un cadre [x0,y0,x1,y1] (0 à 1), prête pour l'IA + vignette pour la discussion */
async function shot(n,z){
  const p=await U.pdf.getPage(n),v=p.getViewport({scale:1}),k=Math.min(3,(z?1500/((z[2]-z[0])*v.width):1400/v.width)),vp=p.getViewport({scale:Math.max(1,k)}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  const r=z||[0,0,1,1],o=document.createElement('canvas');o.width=Math.max(8,(r[2]-r[0])*c.width);o.height=Math.max(8,(r[3]-r[1])*c.height);o.getContext('2d').drawImage(c,-r[0]*c.width,-r[1]*c.height);
  const f=Math.min(1,360/Math.max(o.width,o.height)),t=document.createElement('canvas');t.width=o.width*f;t.height=o.height*f;t.getContext('2d').drawImage(o,0,0,t.width,t.height);
  return {img:o.toDataURL('image/jpeg',.86),th:t.toDataURL('image/jpeg',.8)};
}
const closeCh=()=>{if(small()&&U.pdfOpen)uaTogglePdf();};
async function sayShot(t,n,z){if(U.busy)return;try{const s=await shot(n,z);closeCh();say(t,s);}catch(e){closeCh();say(t);}}
window.uaExplainPage=function(n){n=n||CP;sayShot(`Explique-moi la page ${n}, point par point : tous les éléments, les images et les tableaux aussi.`,n);};
function zone(box){
  let st=null,fr=null;const off=()=>{box.querySelectorAll('.ul-fr').forEach(x=>x.remove());document.querySelectorAll('.ul-za').forEach(x=>x.remove());};
  box.addEventListener('pointerdown',e=>{if(e.target.closest('.ul-za'))return;off();if(e.button||e.pointerType==='touch')return;const pg=e.target.closest('.ul-page');if(!pg)return;const r=pg.getBoundingClientRect();st={pg,r,x:e.clientX,y:e.clientY};box.setPointerCapture(e.pointerId);e.preventDefault();box.focus({preventScroll:true});});
  box.addEventListener('pointermove',e=>{if(!st)return;const {r}=st,X=Math.max(r.left,Math.min(r.right,e.clientX)),Y=Math.max(r.top,Math.min(r.bottom,e.clientY));if(!fr){if(Math.abs(X-st.x)+Math.abs(Y-st.y)<8)return;fr=document.createElement('div');fr.className='ul-fr';st.pg.appendChild(fr);}
    st.z=[Math.min(X,st.x)-r.left,Math.min(Y,st.y)-r.top,Math.max(X,st.x)-r.left,Math.max(Y,st.y)-r.top].map((v,i)=>v/(i%2?r.height:r.width));fr.style.cssText=`left:${st.z[0]*100}%;top:${st.z[1]*100}%;width:${(st.z[2]-st.z[0])*100}%;height:${(st.z[3]-st.z[1])*100}%`;});
  const end=()=>{if(!st)return;const s=st,f=fr;st=fr=null;if(!f)return;if((s.z[2]-s.z[0])*s.r.width<14||(s.z[3]-s.z[1])*s.r.height<10){f.remove();return;}
    const n=+s.pg.dataset.p,b=document.createElement('div');b.className='ul-za';b.innerHTML=[['Expliquer','auto_awesome'],['Quiz','quiz'],['Traduire','translate'],['Poser une question','chat']].map(([t,i],k)=>`<button type="button" data-k="${k}"><span class="ms">${i}</span>${t}</button>`).join('');document.body.appendChild(b);
    const r=f.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';b.style.top=(r.bottom+h+12<innerHeight?r.bottom+8:Math.max(8,r.top-h-8))+'px';
    b.addEventListener('click',async e=>{const k=e.target.closest('[data-k]');if(!k)return;off();const i=+k.dataset.k,P=['Explique-moi ce passage','Pose-moi un quiz sur ce passage','Traduis ce passage, puis explique-le en une phrase'][i];if(i<3){sayShot(`${P} (page ${n}).`,n,s.z);return;}
      try{U.att=Object.assign(await shot(n,s.z),{n});att();closeCh();const t=$('ua-input');if(t)t.focus();}catch(x){}});};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);box.addEventListener('scroll',()=>document.querySelectorAll('.ul-za').forEach(x=>x.remove()),{passive:true});
  box.addEventListener('keydown',e=>{if(e.key==='Escape')off();});
}
function att(){const c=document.querySelector('.ul .ua-composer');if(!c)return;c.querySelectorAll('.ul-att').forEach(x=>x.remove());if(!U.att)return;const d=document.createElement('div');d.className='ul-att';d.innerHTML=`<img src="${U.att.th}" alt="Passage de la page ${U.att.n}"><button type="button" aria-label="Retirer l’image"><span class="ms">close</span></button>`;d.querySelector('button').onclick=()=>{U.att=null;att();};c.prepend(d);}

/* ───────── Messages ───────── */
function thread(){return $('ua-thread');}
function scrollEnd(force){const t=thread();if(!t)return;if(force||t.scrollHeight-t.scrollTop-t.clientHeight<160)t.scrollTop=t.scrollHeight;}
function addMsg(who,text,img,i){
  const t=thread();if(!t)return null;
  const m=document.createElement('div');m.className='ua-msg ua-'+who;if(i!=null)m.dataset.i=i;
  m.innerHTML=who==='ai'?`<span class="ua-av"><span class="ms">auto_awesome</span></span><div class="ua-bub" translate="no"></div>`:`<div class="ua-bub" translate="no">${img?`<img src="${img}" alt="Passage du cours">`:''}${esc(text).replace(/\n/g,'<br>')}</div>`;
  t.appendChild(m);scrollEnd(true);
  return m;
}
const SPECIAL=/```(quiz|suggestions|flashcards|plan|step)\s*\n([\s\S]*?)```/g;
function pageRefs(html){
  if(!(U.src&&U.src.kind==='pdf'&&U.pdf))return html;
  return html.replace(/\[(?:p\.|pp?\.|page|pág\.|pag\.)\s*(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?\]/gi,(all,a,b)=>+a<U.src.from||+a>U.src.to?`p. ${a}`:`<button class="ua-pref" onclick="uaGoPage(${a})"><span class="ms">description</span>p. ${a}${b?'–'+b:''}</button>`);
}
function readPlan(blocks){
  let ch=false;blocks.forEach(b=>{
    if(b.kind==='plan'){const L=b.inner.split('\n').map(x=>x.replace(/^[-*•\s]*(\d+[.)]\s*)?/,'').replace(/\*\*/g,'').trim()).filter(Boolean).slice(0,30);if(L.length>1){U.plan=L;U.step=0;U.end=false;ch=true;}}
    if(b.kind==='step'&&U.plan.length){if(/fin|end|termin/i.test(b.inner)){U.end=true;U.step=U.plan.length-1;}else{const n=parseInt(b.inner,10);if(n>=1&&n<=U.plan.length){U.step=n-1;U.end=false;}}ch=true;}});
  if(ch)syncBar();
}
function renderAI(m,text,final,old){
  const bub=m.querySelector('.ua-bub');if(!bub)return;
  const blocks=[];
  let body=text.replace(SPECIAL,(all,kind,inner)=>{blocks.push({kind,inner:inner.trim()});return '\n\n%%UA'+(blocks.length-1)+'%%\n\n';});
  let pending='';
  const open=body.match(/```(quiz|suggestions|flashcards|plan|step)[\s\S]*$/);
  if(open){body=body.slice(0,open.index);pending=open[1];}
  let html=pageRefs(KAI.md(body));
  html=html.replace(/<p>%%UA(\d+)%%<\/p>|%%UA(\d+)%%/g,(all,a,b)=>{const bl=blocks[+(a||b)];return bl?blockHTML(bl,final):'';});
  if(pending==='quiz'||pending==='flashcards')html+=`<div class="ua-prep"><span class="ms">hourglass_top</span>${pending==='quiz'?'Préparation d’une question…':'Préparation des flashcards…'}</div>`;
  bub.innerHTML=html||'<div class="ua-typing"><i></i><i></i><i></i></div>';
  if(!final)return;
  if(window.kcMath)try{window.kcMath(bub);}catch(e){}
  if(!old)readPlan(blocks);
  document.querySelectorAll('#ua-thread .ua-sugg').forEach(x=>x.remove());
  if(!old){const sg=blocks.filter(b=>b.kind==='suggestions').map(b=>b.inner.split('\n').map(x=>x.replace(/^[-*•\d.)\s]+/,'').trim()).filter(Boolean)).flat().slice(0,4);
    if(sg.length){const d=document.createElement('div');d.className='ua-sugg';d.setAttribute('translate','no');d.innerHTML=sg.map(x=>`<button>${esc(x)}</button>`).join('');d.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>say(sg[i]));m.appendChild(d);}}
  const plain=text.replace(SPECIAL,'').trim();
  if(plain.length>60&&!m.querySelector('.ul-ma')){const a=document.createElement('div');a.className='ul-ma';a.innerHTML=`<button type="button" title="Copier" aria-label="Copier"><span class="ms">content_copy</span></button><button type="button" title="Refaire cette réponse" aria-label="Refaire cette réponse"><span class="ms">refresh</span></button>`;
    const [c,r]=a.children;c.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(plain).then(()=>showNotif('Réponse copiée','ok')).catch(()=>{});
    r.onclick=()=>{const i=+m.dataset.i;if(U.busy||!(i>0)||i!==U.log.length-1){showNotif('Seule la dernière réponse peut être refaite','info');return;}U.log.pop();m.remove();reply();};bub.after(a);}
  const x=U.log[+m.dataset.i]||{};
  m.querySelectorAll('.ua-quiz').forEach((q,k)=>bindQuiz(q,k,x));
  m.querySelectorAll('.ua-fcs').forEach(bindFcs);
}
function parseJSON(s){try{return JSON.parse(s);}catch(e){const m=s.match(/[\[{][\s\S]*[\]}]/);if(m){try{return JSON.parse(m[0]);}catch(e2){}}return null;}}
function blockHTML(bl,final){
  if(bl.kind==='suggestions'||bl.kind==='step')return '';
  if(bl.kind==='plan'){const L=bl.inner.split('\n').map(x=>x.replace(/^[-*•\s]*(\d+[.)]\s*)?/,'').trim()).filter(Boolean);return L.length?`<div class="ul-pc"><div class="ua-quiz-h"><span class="ms">checklist</span>Plan de la séance</div><ol>${L.map(x=>`<li>${pageRefs(esc(x.replace(/\*\*/g,'')))}</li>`).join('')}</ol></div>`:'';}
  const j=parseJSON(bl.inner);
  if(bl.kind==='quiz'){
    if(!j||!j.q||!Array.isArray(j.options))return '';
    const L='ABCDEFGH';
    return `<div class="ua-quiz" data-a="${+j.answer||0}" data-why="${esc(j.why||'')}">
      <div class="ua-quiz-h"><span class="ms">quiz</span>Question</div>
      <div class="ua-quiz-q">${pageRefs(KAI.md(j.q).replace(/^<p>|<\/p>$/g,''))}</div>
      <div class="ua-quiz-o">${j.options.map((o,i)=>`<button data-i="${i}"${final?'':' disabled'}><span class="l">${L[i]}</span><span class="t">${esc(o)}</span></button>`).join('')}</div>
      <div class="ua-quiz-why" hidden></div></div>`;
  }
  if(bl.kind==='flashcards'){
    const arr=Array.isArray(j)?j.filter(x=>x&&(x.recto||x.term)&&(x.verso||x.definition)):[];
    if(!arr.length)return '';
    const cf=G('conceptFolders',[])||[];
    return `<div class="ua-fcs" data-cards="${esc(JSON.stringify(arr.map(x=>({r:String(x.recto||x.term),v:String(x.verso||x.definition)}))))}">
      <div class="ua-quiz-h"><span class="ms">style</span>${arr.length} flashcards</div>
      <div class="ua-fcs-l">${arr.slice(0,30).map(x=>`<div><b>${esc(x.recto||x.term)}</b><span>${esc(x.verso||x.definition)}</span></div>`).join('')}</div>
      <div class="ua-fcs-b"><select class="fi" aria-label="Dossier"><option value="__new">Nouveau dossier « ${esc((U.src&&U.src.name||'Ultra').slice(0,40))} »</option>${cf.map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join('')}<option value="">Sans dossier</option></select><button class="btn btn-p btn-sm"${final?'':' disabled'}><span class="ms">add</span>Ajouter à mes flashcards</button></div></div>`;
  }
  return '';
}
/* x.qa[k] = réponse donnée (gardée avec la séance) */
function bindQuiz(q,k,x){
  if(q.dataset.bound)return;q.dataset.bound='1';
  const ans=+q.dataset.a,btns=[...q.querySelectorAll('.ua-quiz-o button')];
  const show=i=>{q.dataset.done='1';btns.forEach(b=>{b.disabled=true;const n=+b.dataset.i;if(n===ans)b.classList.add('ok');else if(n===i)b.classList.add('ko');});
    const w=q.querySelector('.ua-quiz-why');w.hidden=false;w.className='ua-quiz-why '+(i===ans?'ok':'ko');w.innerHTML=`<b>${i===ans?'Bonne réponse !':'Pas tout à fait.'}</b> ${esc(q.dataset.why||'')}`;};
  if(x.qa&&x.qa[k]!=null){show(x.qa[k]);return;}
  btns.forEach(b=>{b.disabled=false;
    b.onclick=()=>{
      if(q.dataset.done||U.busy)return;const i=+b.dataset.i,ok=i===ans;show(i);(x.qa=x.qa||{})[k]=i;U.sc.n++;if(ok){U.sc.ok++;xp();}syncBar();keep();
      const tx=t=>t.querySelector('.t').textContent;
      setTimeout(()=>say(ok?`J’ai répondu « ${tx(b)} » : c’est juste ✓`:`J’ai répondu « ${tx(b)} », mais la bonne réponse était « ${btns[ans]?tx(btns[ans]):'?'} » ✗`),700);
    };
  });
}
function xp(){
  try{
    const k='kp_ultra_xp_'+new Date().toISOString().slice(0,10),n=+LS(k,'0');
    if(n>=60||typeof gamAward!=='function')return;
    gamAward(3,'bonus');SS(k,String(n+3));
  }catch(e){}
}
function bindFcs(box){
  if(box.dataset.bound)return;box.dataset.bound='1';
  const btn=box.querySelector('button'),sel=box.querySelector('select');
  btn.disabled=false;
  btn.onclick=()=>{
    const cards=parseJSON(box.dataset.cards)||[];
    const list=G('concepts',null),cf=G('conceptFolders',null);
    if(!list||!cards.length){showNotif('Impossible d’ajouter les cartes','err');return;}
    let fid=sel.value||null;
    if(fid==='__new'&&cf){fid=(typeof uid==='function'?uid():Date.now().toString(36));cf.push({id:fid,name:(U.src&&U.src.name||'Apprentissage Ultra').replace(/\.pdf$/i,'').slice(0,60),color:'#8B5CF6'});}
    const now=new Date().toISOString();
    cards.forEach(x=>list.push({id:typeof uid==='function'?uid():Math.random().toString(36).slice(2),term:x.r,questionId:null,state:'toExplain',definition:x.v,keywords:[],masteryLevel:0,nextReview:null,lastReview:null,createdAt:now,folderId:fid}));
    try{saveAll();}catch(e){}
    btn.disabled=true;sel.disabled=true;btn.innerHTML='<span class="ms">check</span>Ajoutées';
    showNotif(cards.length+' flashcards ajoutées','ok');
  };
}
window.uaModeSwitched=function(k){const m=MODES[k];if(m&&!U.busy)say('Change de méthode : passe en mode « '+m.t+' » à partir de maintenant.');};
window.uaQuick=function(i){const q=QUICK[i];if(q)say(q[2]);};
window.uaSend=function(){
  const ta=$('ua-input');if(!ta)return;
  if(U.busy){if(U.ctrl)U.ctrl.abort();return;}
  const t=ta.value.trim()||(U.att?'Explique-moi ce passage.':'');if(!t)return;
  ta.value='';ta.style.height='auto';const a=U.att;U.att=null;att();
  say(a?`${t} (page ${a.n})`:t,a);
};
/* s = {img, th} : passage du cours joint */
function say(t,s){
  if(U.busy)return;
  document.querySelectorAll('#ua-thread .ua-sugg').forEach(x=>x.remove());
  U.log.push({w:'me',t,img:s?s.img:'',th:s?s.th:''});addMsg('me',t,s?s.th:'',U.log.length-1);keep();
  reply();
}
/* ce qui part à l'IA : le cours, le début, puis les 40 derniers messages ; seule la dernière image est renvoyée */
async function contents(){
  const D=await docParts(),intro=U.src.kind==='none'?'Bonjour ! Présente-toi en deux phrases et demande-moi sur quoi je veux travailler.':U.src.kind==='folder'?'Voici mon dossier de révision. Commence selon la méthode choisie.':'Voici mon cours. Commence.';
  const out=[{role:'user',parts:[...D,{text:intro}]}];let L=U.log.slice(1);if(L.length>41){L=L.slice(-40);if(L[0].w==='me')L.shift();if(U.plan.length)out[0].parts.push({text:'Plan déjà donné : '+U.plan.map((x,i)=>`${i+1}. ${x}`).join(' ; ')+`. On en est à la partie ${U.step+1}.`});}
  L.forEach((x,i)=>{const P=[{text:x.t}];if(x.img&&i===L.length-1)P.push({inlineData:{mimeType:'image/jpeg',data:x.img.split(',')[1]}});out.push({role:x.w==='me'?'user':'model',parts:P});});
  return out;
}
function setBusy(b){
  U.busy=b;
  const s=$('ua-send');if(s){s.classList.toggle('stop',b);s.innerHTML=`<span class="ms">${b?'stop':'arrow_upward'}</span>`;s.setAttribute('aria-label',b?'Arrêter':'Envoyer');}
  document.querySelectorAll('#ua-quick button').forEach(x=>x.disabled=b);
}
async function reply(re){
  const m=addMsg('ai');if(!m)return;const sid=U.id;
  const bub=m.querySelector('.ua-bub');bub.innerHTML='<div class="ua-typing"><i></i><i></i><i></i></div>';
  setBusy(true);
  const ctl=U.ctrl=new AbortController();
  let raf=0,last='';const st=t=>{const ty=m.querySelector('.ua-typing');if(!ty)return;let e=m.querySelector('.ua-status');if(!t){if(e)e.remove();return;}if(!e){e=document.createElement('div');e.className='ua-status';ty.after(e);}e.textContent=t;};
  const done=t=>{if(U.id!==sid)return;U.log.push({w:'ai',t});m.dataset.i=U.log.length-1;renderAI(m,t,true);scrollEnd();keep();};
  const onText=t=>{last=t;if(!raf)raf=requestAnimationFrame(()=>{raf=0;renderAI(m,last,false);scrollEnd();});};
  try{
    if(!U.doc&&U.src.kind==='pdf')st('Lecture de ton cours…');
    const C=await contents();if(ctl.signal.aborted)throw Object.assign(new Error('stop'),{name:'AbortError'});st('');
    let full='';
    try{full=await KAI.stream({system:sysPrompt(),contents:C,signal:ctl.signal,temperature:.55,gap:3000,onText,onStatus:st});}
    catch(e){
      if(e&&e.kind==='file'&&!re&&!last){(C[0].parts||[]).forEach(KAI.upForget);U.doc=U.up=null;m.remove();setBusy(false);U.ctrl=null;return reply(true);}   /* PDF plus chez Google : renvoyé */
      /* Google surchargé : l'IA ultra-rapide (Groq) prend le relais si sa clé est là, avec le texte des pages en cours */
      if(last||!window.KFAST||!KFAST.hasKey()||!/^(busy|rate|daily)$/.test(e&&e.kind||''))throw e;
      st('Une autre IA prend le relais…');let ctx='';if(U.pdf)for(let i=Math.max(U.src.from,CP-2);i<=Math.min(U.src.to,CP+4);i++){const c=await (await U.pdf.getPage(i)).getTextContent();ctx+=`\n[p. ${i}]\n`+c.items.map(x=>x.str).join(' ');}else ctx=String(U.src.text||'').slice(0,16000);
      full=await KFAST.groq({system:sysPrompt()+(ctx?'\n\nEXTRAIT DU COURS (pages en cours) :\n'+ctx.slice(0,16000):''),msgs:U.log.slice(-8).map(x=>({role:x.w==='me'?'user':'model',text:x.t,img:x.w==='me'&&x.img&&x===U.log[U.log.length-1]?x.img:undefined})),signal:ctl.signal,onText,maxTokens:1800});}
    if(raf)cancelAnimationFrame(raf);
    done(full);
  }catch(e){
    if(raf)cancelAnimationFrame(raf);
    if(e&&e.name==='AbortError'){if(last)done(last+'\n\n*(réponse arrêtée)*');else m.remove();}
    else{
      console.warn('[ultra]',e);bub.innerHTML='';if(last){renderAI(m,last,false);}
      const err=document.createElement('div');err.className='ua-err';
      /* v71 : si Google est surchargé, on propose aussi l'Atelier IA (copier-coller vers ChatGPT / Gemini / Claude, sans clé) */
      const alt=(e.kind==='busy'||e.kind==='rate'||e.kind==='daily')?'<button class="btn btn-g btn-sm ua-alt" type="button"><span class="ms">content_paste</span>Avec ChatGPT (copier-coller)</button>':'';
      err.innerHTML=`<span class="ms">error</span><span>${esc(e.message||'Erreur')}</span>${e.kind==='key'?'<button class="btn btn-g btn-sm">Changer la clé</button>':'<button class="btn btn-g btn-sm">Réessayer</button>'}${alt}`;
      bub.appendChild(err);
      const ab=err.querySelector('.ua-alt');if(ab)ab.onclick=()=>{if(typeof showScreen==='function')showScreen('atelier');};
      err.querySelector('button').onclick=()=>{m.remove();if(e.kind==='key')KAI.openKeyDialog().then(ok=>{if(ok)reply();});else reply();};
    }
  }finally{if(U.ctrl===ctl){U.ctrl=null;setBusy(false);}}
}

/* ───────── Entrée ───────── */
window.initUltraScreen=function(){
  const root=$('ua-root');if(!root)return;
  const keepSmart=U._entering;if(U._entering)U._entering=false;
  else if(SC&&!U._sc&&U.view!=='conv'){SC=null;U.src=null;}   /* arrivée par le menu ou les outils : toutes les matières */
  if(U.view!=='conv'&&U.smart&&!keepSmart){U.smart=false;if(U.src&&U.src.kind==='folder')U.src=null;} // arrivée par Outils → Apprentissage Ultra normal
  if(U.view==='conv'&&U.src&&thread()){document.body.classList.add('ul-on');refit();return;} // on reprend la discussion en cours
  renderSetup();
};
window.uaScopeOff=()=>{SC=null;LB.q='';renderSetup();};
/* v214 : « Ultra » depuis une matière {fid} ou un cours {cid} : le PDF du cours s'il est là (sur les bonnes pages), sinon sa fiche et ses QCM */
window.uaFor=async function(o){
  o=o||{};const c=o.cid&&(G('courses',[])||[]).find(x=>x.id===o.cid),f=folderOf(o.fid||c&&c.folderId);
  if(U.view==='conv'){if(U.ctrl)U.ctrl.abort();await doKeep();U.view='setup';document.body.classList.remove('ul-on');}
  SC=f?{fid:f.id,name:f.name}:null;U.smart=false;U.src=null;U.pdf=null;LB.q='';LB.at=0;U._sc=1;showScreen('ultra');U._sc=0;
  if(!c)return;
  const run=++forN,ok=()=>run===forN&&U.view==='setup'&&SC&&SC.fid===f.id&&!U.src;
  try{if(window.kcStudyHas&&await window.kcStudyHas(c.id)){await KNeed('pdf');const r=await window.kcStudyRec(c.id);if(r&&r.buf&&ok()){pickFid=c.folderId;
    const buf=r.buf.buffer?r.buf.buffer.slice(r.buf.byteOffset,r.buf.byteOffset+r.buf.byteLength):r.buf;await usePdf(buf,c.name,r);if(!U.src||run!==forN)return;U.src.courseId=c.id;
    /* PDF de toute la matière : on se place sur les pages de ce thème */
    if(U.src.toc.length>1&&window.kcThemePages){const sib=(G('courses',[])||[]).filter(x=>x.folderId===c.folderId),R=window.kcThemePages(U.src.toc.map(t=>({label:t.t.split(' · ')[0],title:t.t.split(' · ')[1]||t.t,p:t.p,b:t.b})),sib.map(x=>({id:x.id,name:x.name,pages:r.by&&r.by[x.id]||[]})))[c.id];if(R){U.src.from=R.a;U.src.to=Math.min(U.src.pages,R.b);}}
    renderSetup();return;}}}catch(e){console.warn('[ultra]',e);}
  if(!ok())return;
  let fi='';try{const x=typeof getFiche==='function'&&getFiche(c.id);fi=x&&x.content;}catch(e){}
  if(fi||(G('questions',[])||[]).some(q=>q.courseId===c.id))window.uaPickCourse(c.id);
  else{showNotif(`« ${c.name} » n’a pas encore de contenu : choisis ou dépose son PDF`,'info');}
};
let forN=0;
window.uaRender=function(){if(U.view==='setup')renderSetup();};
// anciens noms (boutons éventuels)
window.ultraReset=function(){U.src=null;renderSetup();};
})();
