/* kc-parametres.js — v141 (12 déc. 2026)
   1. Paramètres rangés en onglets (Général, Apparence, Fond d'écran, Accueil et menus, QCM, Sons et musique, Clavier, Mes données, Mes questions)
      + recherche d'un réglage. Les cartes existantes ne sont pas réécrites : chacune reçoit data-st="onglet(s)" (TAG), le CSS montre celles de l'onglet.
      Ouvrir un onglet depuis ailleurs : kcSettings('sound').
   2. Annales reliées à un cours : tests (voir plus bas). */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const notif=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,' ');

/* ═════════ 1. Paramètres en onglets ═════════ */
const TABS=[['gen','person','Général','Profil, filière, langue'],
  ['look','palette','Affichage du site','Couleurs, fond, accueil'],
  ['qcm','quiz','QCM','Affichage et réponses'],
  ['sound','volume_up','Sons et musique','Clics, voix, Spotify'],
  ['keys','keyboard','Clavier','Tes raccourcis'],
  ['data','database','Mes données','Sauvegarde et imports'],
  ['qs','list_alt','Mes questions','Cours et questions'],
  ['help','help','Aide','Mode d’emploi et avis']];
/* v205 : couleurs, fond d'écran et accueil réunis dans « Affichage du site » (trois pastilles en haut) ; kcSettings('wall') et ('home') marchent toujours */
const SUB=[['look','palette','Couleurs et texte'],['wall','wallpaper','Fond d’écran'],['home','dashboard_customize','Accueil et menus']];
const isSub=t=>SUB.some(x=>x[0]===t),known=t=>isSub(t)||TABS.some(x=>x[0]===t);
/* [ce qu'on cherche dans la carte, onglets, ordre, demi-largeur] */
const TAG=[['#k177-set','gen home',0],['#kacc-card','gen look',2.5],['#mg-firstname','gen',1],['#kp-prof-grid','gen',2],['#klg-list,#klg-card','gen',3],['#goal-input-mg','gen',4,1],['[onclick*="openExamManager"]','gen',5,1],
  ['#mg-theme-grid','look wall',2],['#brightness-slider','look',3],['#kc-look-card','wall',1],
  ['#k205-mep','home',1],['#k89-set-card','home',2],['#k210-swc','home',3],['#k141-qcm','qcm',1],['#k141-qcm2','qcm',2],
  ['#kp-sound-body','sound',1],['#k141-voice','sound',3],['#kp-spotify-toggle','sound',2],['#kp-keys-body,#kp-keys-card','keys',1],
  ['[onclick*="exportData"]','data',1],['#k141-sync','data',2],['#khl-card','data',2],['#ksf-card','data',2,1],['[onclick*="kcImportOpen"]','data',3,1],['[onclick*="modal-notion"]','data',4,1],['[onclick*="resetStats"]','data',5,1],['[onclick*="clearAll"]','data',6,1],['#klg-acc','data',7]];
let TAB='gen',Q='';
const card=(id,ic,t,d,body)=>{const c=D.createElement('div');c.className='settings-card';c.id=id;
  c.innerHTML=`<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">${ic}</span><div><div class="settings-card-title">${t}</div><div class="settings-card-desc">${d}</div></div></div>${body}`;return c;};
const sw=(k,on,t,d)=>`<label class="k141-sw"><span><b>${t}</b>${d?`<small>${d}</small>`:''}</span><span class="kp-switch"><input type="checkbox" data-k141="${k}"${on?' checked':''}><span></span></span></label>`;
const VW=[['one','crop_portrait','Une par une'],['grid','grid_view','Réponses en grille'],['list','view_agenda','Liste à faire défiler'],['sheet','assignment','Feuille d’examen']];
function build(){
  const p=$('mg-panel-settings');if(!p||$('k141-qcm'))return;
  p.append(
    card('k141-qcm','quiz','Affichage des QCM','Comment les questions apparaissent quand tu révises',`<div class="k141-vw"></div><div class="k145-host"></div>`),
    card('k141-qcm2','tune','Pendant un QCM','Ce qui se passe quand tu réponds',`<div class="k141-sws"></div>
      <div class="k141-bt"><button type="button" class="btn btn-g btn-sm" data-k141b="qbar"><span class="ms">toolbar</span>Barre du haut du QCM</button><button type="button" class="btn btn-g btn-sm" data-k141b="keys"><span class="ms">keyboard</span>Touches pour répondre</button></div>`),
    card('k141-voice','record_voice_over','Voix et ambiance','La voix qui lit tes questions et tes cours, et les sons de fond (pluie, café, feu…)',
      `<div class="k141-bt"><button type="button" class="btn btn-g btn-sm" data-k141b="voice"><span class="ms">record_voice_over</span>Choisir la voix</button><button type="button" class="btn btn-g btn-sm" data-k141b="amb"><span class="ms">graphic_eq</span>Sons d’ambiance</button></div>`),
    card('k210-swc','swipe_left','Revenir avec deux doigts','Sur un pavé tactile, glisse de côté pour revenir à la page d’avant, puis dans l’autre sens pour y retourner',
      `<div class="k141-bt k210-sws">${[['low','Grand geste'],['mid','Petit geste'],['off','Désactivé']].map(x=>`<button type="button" class="btn btn-g btn-sm" data-k210w="${x[0]}">${x[1]}</button>`).join('')}</div>`),
    card('k141-sync','devices','Mes appareils','Les mêmes données sur ton ordinateur, ton téléphone et ta tablette, avec ton compte',
      `<div class="k141-bt"><button type="button" class="btn btn-g btn-sm" data-k141b="sync"><span class="ms">sync</span>Synchronisation</button></div>`),
    card('ksf-card','history','Sauvegardes automatiques','Un cours, des flashcards ou une carte a disparu ? Retrouve-les ici',
      `<div class="k141-bt"><button type="button" class="btn btn-g btn-sm" onclick="kcSafeOpen()"><span class="ms">history</span>Voir les sauvegardes</button></div>`));
  p.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.k141;if(!k)return;const v=e.target.checked;
    if(k==='buddy'){if(window.kcBuddySet)window.kcBuddySet(v);else SS('kp_buddy',v?'1':'0');}
    else if(k==='auto')SS('kp_study_auto',v?'1':'0');});
  p.addEventListener('click',e=>{
    const w=e.target.closest('[data-k210w]');if(w){SS('kp_swipe',w.dataset.k210w);paint();return;}
    const v=e.target.closest('[data-k141v]');if(v){if(window.kcQView)window.kcQView.set(v.dataset.k141v);else SS('kp_qview',v.dataset.k141v);paint();return;}
    const b=e.target.closest('[data-k141b]');if(!b)return;const a=b.dataset.k141b;e.stopPropagation();
    if(a==='qbar'&&window.kcQbarMenu)window.kcQbarMenu(b);
    else if(a==='keys'){SS('kp_keys_tab','quiz');go('keys');}
    else if(a==='voice'&&window.kcSay)window.kcSay.menu(b,(D.documentElement.lang||'fr').slice(0,2));
    else if(a==='amb'&&window.kcAmbOpen)window.kcAmbOpen({currentTarget:b,stopPropagation(){}});
    else if(a==='sync'&&window.kcSyncOpen)window.kcSyncOpen();});
}
function paint(){
  const w=D.querySelector('#k141-qcm .k141-vw');if(!w)return;const v=LS(window.kcPhone&&kcPhone()?'kp_qview_m':'kp_qview','one');
  w.innerHTML=VW.map(x=>`<button type="button" class="k141-v${x[0]===v?' on':''}" data-k141v="${x[0]}" aria-pressed="${x[0]===v}"><span class="k141-pv ${x[0]}"><i></i><i></i><i></i><i></i><i></i></span><b>${x[2]}</b></button>`).join('');
  D.querySelectorAll('[data-k210w]').forEach(b=>{const on=b.dataset.k210w===LS('kp_swipe','low');b.classList.toggle('btn-p',on);b.classList.toggle('btn-g',!on);b.setAttribute('aria-pressed',on);});
  const wh=D.querySelector('#k141-qcm .k145-host');if(wh&&window.kcQView&&window.kcQView.whenHTML)wh.innerHTML=window.kcQView.whenHTML();
  D.querySelector('#k141-qcm2 .k141-sws').innerHTML=sw('auto',LS('kp_study_auto','1')!=='0','Le cours suit mes réponses','Après chaque réponse, le PDF à côté va au passage qui répond')
    +sw('buddy',LS('kp_buddy','1')!=='0','Mon personnage réagit','Il fête tes bonnes réponses et t’encourage');
}
function tag(){
  const p=$('mg-panel-settings');if(!p)return;
  for(const c of p.children){if(!c.classList.contains('settings-card'))continue;
    const t=TAG.find(x=>c.matches(x[0])||c.querySelector(x[0]));
    const st=t?t[1]:'gen';if(c.dataset.st!==st){c.dataset.st=st;c.style.order=t?t[2]:90;if(t&&t[3])c.dataset.half='1';}}
}
function nav(){
  const s=$('screen-manage');if(!s)return null;let n=$('k141-nav');if(n)return n;
  const w=s.querySelector('.wrap'),tabs=s.querySelector('.mg-tabs'),a=$('mg-panel-settings'),b=$('mg-panel-questions');if(!w||!tabs||!a||!b)return null;
  s.classList.add('k141');const g=D.createElement('div');g.className='k141-g';n=D.createElement('nav');n.id='k141-nav';n.setAttribute('aria-label','Réglages');
  n.innerHTML=`<label class="k141-s"><span class="ms">search</span><input type="search" placeholder="Chercher un réglage" aria-label="Chercher un réglage" autocomplete="off"></label>
    <div class="k141-l" role="tablist">${TABS.map(t=>`<button type="button" role="tab" data-t141="${t[0]}"><span class="ms">${t[1]}</span><span><b>${t[2]}</b><small>${t[3]}</small></span></button>`).join('')}</div>`;
  const m=D.createElement('div');m.className='k141-m';m.innerHTML=`<div class="k205-sub" role="tablist" aria-label="Affichage du site" hidden>${SUB.map(t=>`<button type="button" role="tab" data-t141="${t[0]}"><span class="ms">${t[1]}</span>${t[2]}</button>`).join('')}</div>`+'<div class="k141-none" hidden><span class="ms">search_off</span>Aucun réglage avec ce mot</div>';
  tabs.before(g);g.append(n,m);m.append(a,b);tabs.hidden=true;tabs.style.display='none';
  g.addEventListener('click',e=>{const b=e.target.closest('[data-t141]');if(b)go(b.dataset.t141,true);});
  const inp=n.querySelector('input');inp.addEventListener('input',()=>{Q=inp.value;find();});
  inp.addEventListener('keydown',e=>{if(e.key==='Escape'&&Q){e.stopPropagation();inp.value=Q='';find();}});
  build();tag();new MutationObserver(tag).observe(a,{childList:true});
  return n;
}
/* mots qui ne sont pas écrits dans la carte mais qu'on taperait */
const SYN={'#kacc-card':'dyslexie dyslexique handicap malvoyant vue lecteur ecran accessible opendyslexic clavier','#k210-swc':'pave tactile trackpad geste retour doigts sensibilite','#mg-theme-grid':'theme sombre clair nuit couleur police taille zoom interface animation','#kc-look-card':'photo image background saison noel','#klg-card':'langue traduction anglais espagnol','#k89-set-card':'fullscreen plein ecran','#kp-sound-body':'bruit volume muet','#k141-sync':'compte telephone cloud','#khl-card':'offline avion train connexion internet telecharger','#ksf-card':'backup perdu retrouver restaurer recuperer disparu','#kp-keys-body':'touche raccourci','[onclick*="exportData"]':'backup fichier telecharger','#k141-qcm2':'cours pdf personnage mascotte','#k141-voice':'lire voix haute audio pluie','#mg-firstname':'nom prenom promo','[onclick*="kcHomeEdit"]':'menu barre meteo raccourcis cadre widget'};
function find(){
  const p=$('mg-panel-settings'),q=norm(Q).trim();if(!p)return;p.classList.toggle('k141-q',!!q);let n=0;
  if(!q){for(const c of p.children)c.classList.remove('k141-hit');show();return;}
  const sb0=D.querySelector('.k205-sub');if(sb0)sb0.hidden=true;
  const W=q.split(/\s+/);$('mg-panel-questions').style.display='none';p.style.display='';
  for(const c of p.children){let t=c.textContent;for(const k in SYN)if(c.matches(k)||c.querySelector(k))t+=' '+SYN[k];t=norm(t);const ok=W.every(w=>t.includes(w));c.classList.toggle('k141-hit',ok);if(ok)n++;}
  D.querySelector('.k141-none').hidden=n>0;D.querySelectorAll('#k141-nav [data-t141]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-selected','false');});
}
function show(){
  const p=$('mg-panel-settings'),q=$('mg-panel-questions');if(!p||!nav())return;
  D.querySelector('.k141-none').hidden=true;
  p.dataset.tab=TAB;p.style.display=TAB==='qs'?'none':'';q.style.display=TAB==='qs'?'':'none';
  const sb=D.querySelector('.k205-sub');if(sb){sb.hidden=!isSub(TAB);sb.querySelectorAll('button').forEach(b=>{const on=b.dataset.t141===TAB;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});}
  D.querySelectorAll('#k141-nav [data-t141]').forEach(b=>{const on=b.dataset.t141===(isSub(TAB)?'look':TAB);b.classList.toggle('on',on);b.setAttribute('aria-selected',on);
    if(on){const l=b.parentNode;if(l.scrollWidth>l.clientWidth)l.scrollTo({left:b.offsetLeft-l.clientWidth/2+b.offsetWidth/2,behavior:'smooth'});}});
  paint();
  if(TAB==='keys'&&typeof window.kcKeysRender==='function')window.kcKeysRender();
  if(TAB==='data'&&window.kcStorageLine)window.kcStorageLine();
}
D.addEventListener('kc-qview',()=>{if($('k141-qcm'))paint();});
let OLD=null;
function go(t,top){
  if(t==='help'){if(typeof showScreen==='function')showScreen('aide');return;}
  TAB=known(t)?t:'gen';const i=D.querySelector('#k141-nav input');if(i&&i.value){i.value='';}if(Q){Q='';const p=$('mg-panel-settings');p.classList.remove('k141-q');}
  if(OLD)OLD(TAB==='qs'?'questions':'settings');show();
  if(top){const s=$('screen-manage'),g=s.querySelector('.k141-g');if(g.getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'instant'});}
}
function start(){
  if(!nav())return;
  if(typeof window.mgSwitchTab==='function'&&!window.mgSwitchTab._141){OLD=window.mgSwitchTab;const f=t=>go(t==='questions'?'qs':TAB==='qs'?'gen':TAB);f._141=true;window.mgSwitchTab=f;}
  const oa=window.openAppearanceSettings;
  if(oa&&!oa._141){const f=function(){if(typeof showScreen==='function')showScreen('manage');go('look');if(typeof _renderMgThemeGrid==='function')_renderMgThemeGrid();window.scrollTo(0,0);};f._141=true;window.openAppearanceSettings=f;}
  go(TAB);
}
window.kcSettings=function(t){if(typeof showScreen==='function')showScreen('manage');start();go(t||'gen');window.scrollTo(0,0);};
start();setTimeout(start,1200);

/* ═════════ 2. Annales reliées à un cours → page Annales ═════════
   kcAnnLinked() : annales des projets Cours ↔ Annales qui ne sont pas encore des annales (une seule ligne si le même PDF est relié à plusieurs cours).
   kcAnnRead(id) : ouvre l'annale en PDF. kcAnnTest(id) : crée (une fois) le dossier d'annale avec ses questions, rangées par thème, puis ouvre « Réviser ».
   folder.caId / course.caId / question.ca = lien vers le projet, la page et le passage du cours (voir recGet dans kc-study.js). */
const GV=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const tkey=s=>String(s||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50);
const E=()=>window._caEngine;
/* v144 : cours relié d'une annale = projet encore là (même id, sinon même PDF d'annale) ; undefined tant que la bibliothèque n'est pas lue */
const libOf=()=>{const X=window.kcAhData?window.kcAhData():null;return X&&X.ready?X.cours:null;};
window.kcAnnCourse=function(f){
  if(!f||!f.caId)return null;const L=libOf();if(!L)return undefined;
  const P=L.filter(p=>p.ann&&(p.id===f.caId||(f.caKey&&p.ak===f.caKey)));if(!P.length)return null;
  return {id:(P.find(p=>p.id===f.caId)||P[0]).id,name:P.map(p=>p.name).join(', ')};
};
/* le cours relié a été supprimé puis refait : l'annale (et ses questions) passe sur le nouveau projet, sans deuxième carte */
function relink(f,x){
  const old=f.caId;f.caId=x.id;f.caKey=x.ak;const by=new Map(x.tq||[]),C=new Set();
  (GV('courses',[])||[]).forEach(c=>{if(c.folderId===f.id&&c.caId&&c.caId===old){c.caId=x.id;C.add(c.id);}});
  (GV('questions',[])||[]).forEach(q=>{if(C.has(q.courseId)&&q.ca){const i=by.get(tkey(q.question));if(i)q.ca=i;else delete q.ca;}});
  if(typeof saveAll==='function')saveAll();
}
function folderFor(x){
  const L=libOf(),gone=g=>!!(g.caId&&L&&!L.some(p=>p.id===g.caId));
  const F=(GV('folders',[])||[]).filter(f=>f.isAnnale);let f=F.find(f=>f.caId===x.id)||F.find(f=>f.caKey&&f.caKey===x.ak);if(f){if(f.caId!==x.id&&gone(f))relink(f,x);return f;}
  if(!x.tx||x.tx.length<3)return null;
  /* annale déjà importée à part : même questions → on relie, sans doublon */
  const cs=GV('courses',[])||[],qs=GV('questions',[])||[];
  for(const g of F){if(g.caId&&!gone(g))continue;const C=new Set(cs.filter(c=>c.folderId===g.id).map(c=>c.id)),T=new Set(qs.filter(q=>C.has(q.courseId)).map(q=>tkey(q.question)));
    if(T.size&&x.tx.filter(t=>T.has(t)).length>=x.tx.length*.6){relink(g,x);return g;}}
  return null;
}
window.kcAnnLinked=function(){
  const A=window.kcAhData?window.kcAhData().cours:[],by=new Map(),M=window.kcAnnMeta?window.kcAnnMeta():{};   /* v143 : nom, couleur, dossier choisis (kp_ann_lk) */
  A.forEach(x=>{if(!x.ann||!x.nq||folderFor(x))return;const o=by.get(x.ak);if(o){o.cours+=', '+x.name;o.ids.push(x.id);if(x.nk>o.nk){o.nk=x.nk;o.id=x.id;}}else{const m=M[x.ak]||{};if(!m.h)by.set(x.ak,{id:x.id,ak:x.ak,ids:[x.id],name:m.n||x.an,col:m.c||'',g:m.g,cours:x.name,nq:x.nq,nk:x.nk,keys:(x.tq||[]).map(a=>a[0])});}});
  return [...by.values()];
};
window.kcAnnRead=async function(id){
  if(typeof window.coursAnnalesView!=='function')return;await window.coursAnnalesView(id);
  for(let i=0;i<60;i++){const v=D.querySelector('#ca-viewer'),m=v&&v.querySelector('.ca-dmax[data-d="annale"]'),b=v&&v.querySelector('.ca-seg-doc [data-d="annale"]');
    if(m&&m.offsetParent){await new Promise(r=>setTimeout(r,250));if(!/close/.test(m.textContent))m.click();return;}   /* deux documents côte à côte : l'annale en grand */
    if(b&&b.offsetParent){b.click();return;}
    await new Promise(r=>setTimeout(r,60));}
};
const txt=a=>String(a&&typeof a==='object'?a.text:a==null?'':a).trim();
const usable=P=>{const seen=new Set();return (P.qs||[]).filter(q=>{if(q.dup||!(q.correct>=0)||(q.answers||[]).length<2||!String(q.text||'').trim()||q.correct>=q.answers.length)return false;const k=tkey(q.text)+'|'+tkey(txt(q.answers[q.correct]));if(seen.has(k))return false;seen.add(k);return true;});};
/* v169 : annale déjà dans « Annales » mais créée quand la lecture s'arrêtait à Q999 → les questions suivantes y sont ajoutées, une seule fois (f.n4), dans le même thème */
function more(P,f){
  if(!P||P.annV!==5||!f||f.n4||!(P.qs||[]).some(q=>+q.num>999))return 0;
  const F=GV('folders',null),C=GV('courses',null),Q=GV('questions',null);if(!F||!C||!Q)return 0;
  const mine=C.filter(c=>c.folderId===f.id),ids=new Set(mine.map(c=>c.id)),old=Q.filter(q=>ids.has(q.courseId)),ca=new Set(old.map(q=>q.ca).filter(Boolean)),K=q=>tkey(q.question||q.text)+'|'+tkey(txt(q.answers[q.correct])),ks=new Set(old.filter(q=>q.answers&&q.correct>=0).map(K));
  const sq=q=>q.secO!=null?q.secO:q.sec,by=new Map(P.qs.map(q=>[q.id,q])),vote=new Map();
  old.forEach(q=>{const p=q.ca&&by.get(q.ca);if(!p)return;const s=sq(p),m=vote.get(s)||new Map();m.set(q.courseId,(m.get(q.courseId)||0)+1);vote.set(s,m);});
  const cid=s=>{const m=vote.get(s);if(m)return [...m].sort((a,b)=>b[1]-a[1])[0][0];
    const sc=(P.secs||[]).find(x=>x.i===s),name=sc?String(sc.title||('Thème '+s)).slice(0,120):'Autres questions';let c=mine.length===1&&!sc?mine[0]:mine.find(c=>c.name===name);
    if(!c){c={id:uid(),folderId:f.id,subFolderId:null,name,caId:P.id};C.push(c);mine.push(c);}vote.set(s,new Map([[c.id,1]]));return c.id;};
  let n=0;usable(P).forEach(q=>{if(!(+q.num>999)||ca.has(q.id)||ks.has(K(q)))return;const nid='a4'+f.id+q.id;if(Q.some(x=>x.id===nid))return;
    Q.push({id:nid,courseId:cid(sq(q)),question:String(q.text).trim(),answers:q.answers.map(txt),correct:q.correct,expl:q.expl||'',ca:q.id});n++;});
  f.n4=1;try{const R=JSON.parse(localStorage.getItem('kp_ann_rem')||'{}');delete R[P.id];localStorage.setItem('kp_ann_rem',JSON.stringify(R));}catch(e){}
  if(typeof saveAll==='function')saveAll();
  if(n)notif(`« ${f.name} » : ${n} question${n>1?'s':''} ajoutée${n>1?'s':''} (après Q999)`,'ok');
  return n;
}
window.kcAnnMore=P=>{const f=(GV('folders',[])||[]).find(f=>f.isAnnale&&f.caId===P.id);return f?more(P,f):0;};
async function convert(id){
  await KNeed('pdf');   /* v182 */
  const P=await E().dbGet(id);if(!P){notif('Cette annale est introuvable','err');return null;}
  if(E().annOld&&E().annOld(P)&&P.annV===4){notif('Je lis la fin de l’annale (questions après Q999)…');try{await E().annGrow(P);}catch(e){console.warn('[annale] fin',e);}}
  const x={id:P.id,ak:(P.annaleName||'')+'|'+(P.annale?P.annale.byteLength:0),tq:(P.qs||[]).filter(q=>!q.dup).map(q=>[tkey(q.text),q.id]),tx:(P.qs||[]).slice(0,60).map(q=>tkey(q.text))},ex=folderFor(x);if(ex){more(P,ex);return ex;}
  /* v143 : annale reliée avant la lecture des thèmes → relue ici (sans l'enregistrer : le lecteur le fera) */
  if(!(P.annV>=4)&&!(P.secs&&P.secs.length)&&E().annUpgrade)try{await E().annUpgrade(P);}catch(e){console.warn('[annale] relecture',e);}
  const ok=usable(P);
  const all=(P.qs||[]).filter(q=>!q.dup).length;
  if(!ok.length){
    const y=await kcConfirm('Cette annale ne dit pas quelles sont les bonnes réponses, donc je ne peux pas te corriger. Je peux l’ouvrir dans l’import : tu choisis les bonnes réponses, ou l’IA gratuite les trouve pour toi.',{ok:'Trouver les réponses'});
    if(y&&P.annale&&window.annaleImportOpen)window.annaleImportOpen(new File([P.annale],P.annaleName||'Annale.pdf',{type:'application/pdf'}));
    return null;}
  const F=GV('folders',null),C=GV('courses',null),Q=GV('questions',null);if(!F||!C||!Q)return null;
  const mt=(window.kcAnnMeta?window.kcAnnMeta():{})[x.ak]||{};
  const name=mt.n||String(P.annaleName||P.name||'Annale').replace(/\.pdf$/i,'').replace(/_+/g,' ').trim()||'Annale',fid=uid();
  F.push(Object.assign({id:fid,name,color:mt.c||'#5B8DEF',icon:'📄',isAnnale:true,caId:P.id,caKey:x.ak},mt.c?{kcol:1}:{},mt.g!=null?{annaleGroup:mt.g}:{}));
  if(mt.d){const ar=GV('archivedFolders',null);if(ar)ar[fid]=new Date().toISOString();}   /* v182 : déjà faite → le reste */
  const sq=q=>q.secO!=null?q.secO:q.sec;   /* v143 : thème corrigé à la main d'abord */
  const secs=(P.secs||[]).filter(s=>ok.some(q=>sq(q)===s.i)),th=secs.length>1,cid=new Map();
  const course=(k,n)=>{if(!cid.has(k)){const c={id:uid(),folderId:fid,subFolderId:null,name:n,caId:P.id};C.push(c);cid.set(k,c.id);}return cid.get(k);};
  if(th)secs.forEach(s=>course(s.i,String(s.title||('Thème '+s.i)).slice(0,120)));
  ok.forEach(q=>{const s=th&&secs.find(s=>s.i===sq(q)),nid=uid();if(q.fav){const fv=GV('favoritedQuestions',null);if(fv)fv[nid]=true;}Q.push({id:nid,courseId:s?course(s.i):course('',th?'Autres questions':name),question:String(q.text).trim(),answers:q.answers.map(txt),correct:q.correct,expl:q.expl||'',ca:q.id});});
  if(typeof saveAll==='function')saveAll();
  notif(`« ${name} » est dans tes annales : ${ok.length} question${ok.length>1?'s':''}${all>ok.length?` (${all-ok.length} sans bonne réponse connue, laissée${all-ok.length>1?'s':''} de côté)`:''}`,'ok');
  return F.find(f=>f.id===fid);
}
window.kcAnnConvert=convert;
let busy=false;
window.kcAnnTest=async function(id){
  if(busy)return;busy=true;
  try{const f=await convert(id);if(!f)return;
    if(D.body.dataset.screen==='annales-hub'&&typeof window.renderAnnalesHub==='function')window.renderAnnalesHub();
    (0,eval)('curF='+JSON.stringify(f.id)+';curSF=null;');window._matiereSource='annales-hub';startMatiere();
  }finally{busy=false;}
};
})();
