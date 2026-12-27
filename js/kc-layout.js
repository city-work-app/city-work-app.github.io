/* =========================================================
   kc-layout.js — Personnalisation de la mise en page (v66, 16 nov. 2026)
   Panneau à droite (kcLayoutOpen('home'|'nav'|'bar')), les changements s'appliquent en direct.
   - Accueil : ordre des cadres (glisser), taille Petit / Large / Toute la largeur, cacher.
       → #kh-grid .kh-blk[data-blk] (order + data-size + hidden)
   - Menu de gauche : côté gauche / droite (body.kc-nav-right), catégories renommables, ajout / suppression,
       rubriques déplaçables d'une catégorie à l'autre, rubriques cachées.  → .dl-nav reconstruit
   - Barre du bas (téléphone) : ordre des 5 boutons.
   v206 : panneau = kcLayoutOpen('short'|'nav'|'top'|'bar') ; l'accueil = kcHomeEdit().
   Stockage : kp_layout2 = {home:[{id,size,hide,w,h}], homeGap, homeMax, nav:{side, groups:[{label,items:[data-nav]}], hidden:[]}, bar:[id], top:{items:[id], off:[id]}}
   v69 (16 nov. 2026) :
   - cadres de l'accueil redimensionnables à la souris en mode édition (bord droit = largeur sur 12 colonnes → w,
     bord bas = hauteur mini en px → h, coin = les deux ; double-clic sur un bord = taille automatique) ;
     espace entre les cadres (homeGap) et largeur de la page (homeMax) réglables (bouton « Espaces »).
   - barre du haut personnalisable (comme la barre des menus d'un Mac) : boutons d'origine [data-tb], raccourcis vers
     les rubriques du menu (n:<data-nav>), actions (a:…), infos en direct (w:streak, w:goal, w:clock, w:date, w:wx).
     En mode édition : pastille « − » pour enlever, glisser pour changer l'ordre, bouton « + » pour ajouter.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* v69 : la clé « kp_layout » était aussi écrite par ui.js (applyLayout('a') à chaque démarrage) → la mise en page
   personnalisée était effacée à chaque rechargement. Nouvelle clé kp_layout2 (l'ancienne est reprise si elle est lisible). */
const KEY='kp_layout2',OLD_KEY='kp_layout';
const load=()=>{
  try{const v=localStorage.getItem(KEY);if(v){const o=JSON.parse(v);if(o&&typeof o==='object')return o;}}catch(e){}
  try{const o=JSON.parse(localStorage.getItem(OLD_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}
};
/* v70 : chaque changement est daté (kp_layout2_at) et envoyé dans le compte (kc-polish.js → kcLayoutPush), pour retrouver la même mise en page sur tous les appareils */
const save=o=>{try{localStorage.setItem(KEY,JSON.stringify(o));localStorage.setItem(KEY+'_at',String(Date.now()));}catch(e){}try{if(window.kcLayoutPush)window.kcLayoutPush();}catch(e){}};

/* ───────── Accueil ───────── */
const BLOCKS=[
  {id:'goal',n:'Objectif du jour',ic:'flag',size:'L'},
  {id:'progress',n:'Progression & série',ic:'trending_up',size:'S'},
  {id:'modes',n:'Raccourcis',ic:'bolt',size:'F'},
  {id:'activity',n:'Activité',ic:'bar_chart',size:'L'},
  {id:'weak',n:'À renforcer',ic:'my_location',size:'S'},
  {id:'agenda',n:'Prochaines révisions',ic:'event_upcoming',size:'L'},
  {id:'city',n:'Ma ville',ic:'location_city',size:'S'},
  {id:'quote',n:'Citation',ic:'format_quote',size:'F'}
];
const SIZES=[['S','Petit'],['L','Large'],['F','Toute la largeur']];
function homeCfg(){
  const saved=(load().home||[]).filter(x=>BLOCKS.some(b=>b.id===x.id));
  const out=saved.map(x=>{
    const o={id:x.id,size:['S','L','F'].includes(x.size)?x.size:BLOCKS.find(b=>b.id===x.id).size,hide:!!x.hide};
    const w=Math.round(+x.w),h=Math.round(+x.h);
    if(w>=3&&w<=12)o.w=w;          /* largeur libre : nombre de colonnes sur 12 */
    if(h>=60&&h<=2400)o.h=h;       /* hauteur mini libre, en px */
    return o;});
  BLOCKS.forEach(b=>{if(!out.some(x=>x.id===b.id))out.push({id:b.id,size:b.size,hide:false});});
  return out;
}
function applyHome(){
  const g=$('kh-grid');if(!g)return;
  homeCfg().forEach((c,i)=>{
    const el=g.querySelector(`.kh-blk[data-blk="${c.id}"]`);if(!el)return;
    el.style.order=i;el.dataset.size=c.size;
    if(c.w){el.dataset.w=c.w;el.style.setProperty('--kh-w',c.w);}else{delete el.dataset.w;el.style.removeProperty('--kh-w');}
    if(c.h){el.dataset.h=c.h;el.style.setProperty('--kh-h',c.h+'px');}else{delete el.dataset.h;el.style.removeProperty('--kh-h');}
    if(c.hide)el.setAttribute('hidden','');else el.removeAttribute('hidden');
  });
  const o=load(),gap=+o.homeGap,max=+o.homeMax,kh=g.closest('.kh');
  g.style.gap=gap>=4&&gap<=60?gap+'px':'';
  if(kh)kh.style.maxWidth=max>=800?(max>=MAXW?'none':max+'px'):'';
  fitSoon(30);
}
const MAXW=2000;/* curseur « largeur de la page » au maximum = toute la largeur de l'écran */
/* v73 (18 nov. 2026) : quand un cadre a une hauteur choisie plus petite que son contenu, le contenu RÉTRÉCIT pour tenir
   (zoom posé sur chaque enfant direct, recherche par dichotomie entre 45 % et 100 %), au lieu d'être coupé.
   Appelé par applyHome, pendant le redimensionnement (rzFrame), au changement de contenu (MutationObserver) et de fenêtre. */
const FIT_SKIP='.kh-ecover,.kh-rz,.kh-modes-edit';
function fitBlk(el){
  if(!el)return;
  const kids=[...el.children].filter(k=>!k.matches(FIT_SKIP));
  kids.forEach(k=>{if(k.style.zoom)k.style.zoom='';});
  el.classList.remove('kh-fit');
  if(innerWidth<640||!(el.dataset.h||el.style.height)||el.hasAttribute('hidden'))return;
  const over=()=>el.scrollHeight>el.clientHeight+1;
  if(!over())return;
  let lo=.45,hi=1;
  for(let i=0;i<7;i++){const m=(lo+hi)/2;kids.forEach(k=>{k.style.zoom=m;});if(over())hi=m;else lo=m;}
  kids.forEach(k=>{k.style.zoom=lo.toFixed(3);});
  el.classList.add('kh-fit');
}
let fitT=0;
function fitAll(){fitT=0;const g=$('kh-grid');if(!g)return;FITTING=true;g.querySelectorAll(':scope>.kh-blk').forEach(fitBlk);setTimeout(()=>{FITTING=false;},0);}
let FITTING=false;
function fitSoon(d){if(fitT)return;/* une seule mise à l'échelle en attente (le contenu de l'accueil change souvent) */fitT=setTimeout(fitAll,d==null?120:d);}
window.kcHomeFit=fitAll;
(function(){
  const go=()=>{
    const g=$('kh-grid');if(!g){setTimeout(go,800);return;}
    try{new MutationObserver(()=>{if(!FITTING&&!RZ)fitSoon();}).observe(g,{childList:true,subtree:true,characterData:true});}catch(e){}
    window.addEventListener('resize',()=>fitSoon(200));
    fitSoon(400);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else setTimeout(go,0);
})();

/* ───────── Menu de gauche ───────── */
let NAV0=null;/* état d'origine lu dans la page */
function readNav(){
  if(NAV0)return NAV0;
  const nav=document.querySelector('#desktop-left .dl-nav');if(!nav)return null;
  const items={},groups=[];let cur=null;
  [...nav.children].forEach(el=>{
    if(el.classList.contains('kh-nav-label')){cur={label:el.textContent.trim(),items:[]};groups.push(cur);}
    else if(el.matches('a[data-nav]')){
      const k=el.dataset.nav,ic=(el.querySelector('.ms')||{}).textContent||'circle';
      const txt=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
      items[k]={el,ic,n:txt||k};
      if(!cur){cur={label:'',items:[]};groups.push(cur);}
      cur.items.push(k);
    }
  });
  NAV0={items,groups};
  return NAV0;
}
/* v214 : toute page ou tout mode du catalogue des raccourcis (kc-shortcuts.js) peut aussi être mis dans le menu : id « x:<id> » */
const NAVX={},nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const XSKIP=/^(annales|fc|qcm|modes|matieres|agenda|planning|partiels|social|city|house|mindmap|outils)$/;
const navCat=()=>window.kcShortcuts?window.kcShortcuts.CAT.filter(c=>!XSKIP.test(c.id)):[];
function navItem(k){
  const n0=readNav();if(!n0)return null;if(n0.items[k])return n0.items[k];if(NAVX[k])return NAVX[k];
  const c=k.startsWith('x:')&&navCat().find(x=>'x:'+x.id===k);if(!c)return null;
  const el=document.createElement('a');el.dataset.nav=k;el.tabIndex=0;el.setAttribute('role','button');el.innerHTML=`<span class="ms">${esc(c.ic)}</span>${esc(c.n)}`;
  const go=()=>{if(!EDIT)try{c.go();}catch(e){console.warn('[menu]',e);}};el.addEventListener('click',go);el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go();}});
  return NAVX[k]={el,ic:c.ic,n:c.n,x:1};
}
function navCfg(){
  const n0=readNav();if(!n0)return null;
  const s=load().nav||{};
  const base=Object.keys(n0.items),known={has:k=>!!n0.items[k]||(String(k).startsWith('x:')&&!!navItem(k))};
  let groups=Array.isArray(s.groups)&&s.groups.length?s.groups.map(g=>({label:String(g.label||''),items:(g.items||[]).filter(k=>known.has(k))})):n0.groups.map(g=>({label:g.label,items:g.items.slice()}));
  /* v101 : menu rangé avant l'arrivée de la page QCM → la rubrique Réviser prend le nouvel ordre (une fois ; ensuite on respecte le rangement de l'étudiant) */
  if(known.has('qcm-hub')&&!groups.some(g=>g.items.includes('qcm-hub'))){const W=n0.groups[0].items.slice();groups.forEach(g=>{g.items=g.items.filter(k=>!W.includes(k));});const t=groups.find(g=>g.label===n0.groups[0].label)||groups[0];t.items=W.concat(t.items);}
  const seen=new Set();groups.forEach(g=>{g.items=g.items.filter(k=>!seen.has(k)&&seen.add(k));});
  const miss=base.filter(k=>!seen.has(k));
  if(miss.length){if(!groups.length)groups.push({label:'',items:[]});groups[groups.length-1].items.push(...miss);}
  return {side:s.side==='right'?'right':'left',groups,hidden:(s.hidden||[]).filter(k=>known.has(k))};
}
function applyNav(){
  const n0=readNav(),c=navCfg();if(!n0||!c)return;
  const nav=document.querySelector('#desktop-left .dl-nav');
  document.body.classList.toggle('kc-nav-right',c.side==='right');
  nav.querySelectorAll('.kh-nav-label,.k214-ng,.k215-lo,a[data-nav^="x:"]').forEach(l=>l.remove());
  const search=nav.querySelector('.kh-search'),div=nav.querySelector('.dl-divider');
  const frag=document.createDocumentFragment();let seen=false;   /* k215-gap : premier élément d'un groupe, sauf le tout premier */
  if(search)frag.appendChild(search);
  c.groups.forEach((g,gi)=>{
    const vis=g.items.filter(k=>!c.hidden.includes(k));
    if(!vis.length&&!EDIT){if(!g.items.length)return;}   /* une catégorie dont tout est enlevé n'affiche plus son titre */
    if(EDIT||(g.label&&vis.length)){const l=document.createElement('div');l.className='kh-nav-label';l.dataset.g=gi;l.textContent=g.label;frag.appendChild(l);}
    g.items.forEach(k=>{const it=navItem(k);if(!it)return;it.el.hidden=c.hidden.includes(k);it.el.classList.toggle('k215-gap',seen&&k===vis[0]);frag.appendChild(it.el);});if(vis.length)seen=true;
  });
  if(div)frag.appendChild(div);
  nav.appendChild(frag);
}

/* ───────── Éléments à afficher ou cacher (v84, 21 nov. 2026) ─────────
   « Je veux pouvoir supprimer la barre de recherche, la barre de niveau, la carte de profil, le logo… » :
   kp_layout2.show = {clé: 0 caché | 1 affiché} → classes kc-no-<clé> sur body ; kp_layout2.brand = texte du logo. */
const SHOWS=[
  ['logo','Logo (en haut à gauche)','apps','Le logo et le nom du site'],
  ['logoimg','Image du logo','image','Garder seulement le nom, sans l’image'],
  ['prof','Carte de profil','account_circle','Ta photo, ton prénom et ta série dans le menu'],
  ['lvl','Barre de niveau','military_tech','Niveau et XP sous ta carte de profil'],
  ['search','Barre de recherche','search','« Rechercher » en haut du menu (la touche / marche toujours)'],
  ['labels','Titres des catégories du menu','label','Réviser, Organiser, Communauté…'],
  ['hello','Date et salutation de l’accueil','waving_hand','« Vendredi 20 novembre · Bonsoir … »'],
  ['chips','Pastilles série et XP de l’accueil','local_fire_department','En haut à droite de l’accueil'],
  ['bell','Cloche des notifications','notifications','En haut à droite de l’accueil']
];
/* v215 : « tout est collé dans le menu » : les titres Réviser, Organiser… avaient été éteints dans « Éléments » sans que rien ne le montre.
   Éteints avant la v215 (pas de lb215) = affichés de nouveau, sans rien réécrire. Éteints depuis : un espace reste entre les groupes (.k215-gap)
   et le mode modification les montre barrés, avec « Afficher » (.k215-lo) */
/* v216 : « ya plus le profil » : même histoire pour la carte de profil et la barre de niveau. Un « − » touché par erreur les enlevait sans rien laisser.
   Enlevées avant la v216 (pas de el216) = affichées de nouveau. Depuis : en modification, une ligne « Profil caché · Afficher » reste à leur place, et l'avis propose « Remettre ». */
const EL216=['prof','lvl'];
/* v217 : « ya plus le bonsoir » : pareil pour la salutation de l'accueil (éteinte avant la v217, sans el217 = de nouveau affichée).
   Et tout ce qui est caché (logo, salutation, pastilles, cloche…) laisse sa place marquée en mode modification : LO, un clic = remis. */
function showOn(k){const l=load(),o=l.show||{};return o[k]!==0||(k==='labels'&&!l.lb215)||(!l.el216&&EL216.includes(k))||(k==='hello'&&!l.el217);}
function elSet(k,on){
  const o=load(),s=Object.assign({},o.show||{});
  if(!o.el216){EL216.forEach(x=>{if(s[x]===0)delete s[x];});o.el216=1;}
  if(!o.el217){if(s.hello===0)delete s.hello;o.el217=1;}
  s[k]=on?1:0;o.show=s;if(k==='labels')o.lb215=1;save(o);applyShow();
}
function applyShow(){
  const B=document.body;if(!B)return;SHOWS.forEach(([k])=>B.classList.toggle('kc-no-'+k,!showOn(k)));
  const sp=document.querySelector('.topbar .logo>span');if(sp){const t=(load().brand||'').trim();
    if(t){if(sp.dataset.brand!==t){sp.textContent=t;sp.dataset.brand=t;}}else if(sp.dataset.brand){sp.innerHTML='City <em>Work</em>';delete sp.dataset.brand;}}
}
/* ───────── Barre du bas (téléphone) ───────── */
function barItems(){return [...document.querySelectorAll('.bnav > .ni')].map(b=>({id:b.id,ic:(b.querySelector('.ms')||{}).textContent||'',n:[...b.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()}));}
function barCfg(){const all=barItems().map(b=>b.id),s=(load().bar||[]).filter(id=>all.includes(id));all.forEach(id=>{if(!s.includes(id))s.push(id);});return s;}
function applyBar(){barCfg().forEach((id,i)=>{const b=$(id);if(b)b.style.order=i;});}

/* ───────── Barre du haut (v69) ───────── */
const TB=[
  {id:'level',n:'Niveau et XP',ic:'military_tech'},
  {id:'pomo',n:'Pomodoro',ic:'timer'},
  {id:'mus',n:'Musique (tes playlists)',ic:'queue_music'},
  {id:'amb',n:'Sons d’ambiance',ic:'graphic_eq'},
  {id:'theme',n:'Apparence du site',ic:'palette'},
  {id:'search',n:'Recherche',ic:'search'},
  {id:'voice',n:'Commander à la voix',ic:'mic'},
  {id:'profil',n:'Mon profil',ic:'person'},
  {id:'keys',n:'Raccourcis clavier',ic:'keyboard'},
  {id:'stats',n:'Statistiques',ic:'bar_chart'},
  {id:'manage',n:'Paramètres',ic:'settings'},
  {id:'collapse',n:'Masquer le menu',ic:'left_panel_close'}
];
const TB_ACT=[
  {id:'a:full',n:'Plein écran',ic:'fullscreen'},
  {id:'a:edit',n:'Personnaliser la page',ic:'dashboard_customize'},
  {id:'a:simple',n:'Mode simple',ic:'filter_center_focus'},
  {id:'a:help',n:'Aide',ic:'help'}
];
const TB_WID=[
  {id:'w:streak',n:'Série (jours d’affilée)',ic:'local_fire_department'},
  {id:'w:goal',n:'Objectif du jour',ic:'flag'},
  {id:'w:clock',n:'Heure',ic:'schedule'},
  {id:'w:date',n:'Date',ic:'calendar_today'},
  {id:'w:wx',n:'Météo',ic:'partly_cloudy_day'}
];
/* v223 : ordre de départ. « Mode simple » et « Plein écran » sont dans la barre dès le début (avant : à ajouter soi-même) ; enlevés = gardés dans off comme les autres */
const TB_DEF=['level','pomo','mus','amb','theme','search','voice','profil','keys','stats','a:simple','a:full','manage','collapse'];
/* rangé dans « Plus d'outils » en ce moment (mode simple, téléphone) : la modification montre exactement la même barre que d'habitude */
const tbHid=id=>!!(window.kcSimple&&window.kcSimple.hides('top',id));
const TB_MAX=16;
const tbFr=()=>document.querySelector('.topbar .fr');
function tbCat(){
  const m={};
  TB.forEach(b=>{m[b.id]=Object.assign({kind:'base'},b);});
  const n0=readNav();
  if(n0)Object.keys(n0.items).forEach(k=>{m['n:'+k]={id:'n:'+k,n:n0.items[k].n,ic:n0.items[k].ic,kind:'nav'};});
  TB_ACT.forEach(a=>{m[a.id]=Object.assign({kind:'act'},a);});
  TB_WID.forEach(w=>{m[w.id]=Object.assign({kind:'wid'},w);});
  return m;
}
function topCfg(){
  const cat=tbCat(),s=load().top||{};
  const items=(Array.isArray(s.items)?s.items:[]).filter((id,i,a)=>cat[id]&&a.indexOf(id)===i);
  const off=(Array.isArray(s.off)?s.off:[]).filter(id=>TB_DEF.includes(id)&&!items.includes(id));
  /* v73 : un bouton d'origine ajouté plus tard (ex. Sons d'ambiance) se place après son voisin d'origine, pas tout au bout */
  TB_DEF.forEach((id,bi)=>{if(items.includes(id)||off.includes(id))return;const prev=TB_DEF.slice(0,bi).reverse().find(p=>items.includes(p));items.splice(prev?items.indexOf(prev)+1:items.length,0,id);});
  return {items,off};
}
function tbEl(id){const fr=tbFr();return fr?[...fr.querySelectorAll('[data-tb]')].find(x=>x.dataset.tb===id)||null:null;}
function tbMake(d){
  const b=document.createElement('button');b.type='button';b.dataset.tb=d.id;b.dataset.tooltip=d.n;b.setAttribute('aria-label',d.n);
  if(d.kind==='wid'){b.className='kc-tb-w';b.innerHTML=`<span class="ms">${esc(d.ic)}</span><b></b>`;}
  else{b.className='ib kc-tb-x';b.innerHTML=`<span class="ms">${esc(d.ic)}</span>`;}
  return b;
}
function applyTop(){
  const fr=tbFr();if(!fr)return;
  const c=topCfg(),cat=tbCat();
  fr.querySelectorAll('[data-tb]').forEach(el=>{const id=el.dataset.tb;if(!TB.some(b=>b.id===id)&&!c.items.includes(id))el.remove();});
  c.items.forEach((id,i)=>{
    let el=tbEl(id);
    if(!el){if(TB.some(b=>b.id===id))return;el=tbMake(cat[id]);fr.appendChild(el);}
    el.classList.remove('kc-tb-off');el.style.order=i+1;
  });
  c.off.forEach(id=>{const el=tbEl(id);if(el)el.classList.add('kc-tb-off');});
  /* le minuteur Pomodoro et le chrono du quiz restent à côté du bouton Pomodoro */
  const po=c.items.indexOf('pomo');
  ['topbar-timer','pomo-topbar-chip'].forEach(x=>{const el=$(x);if(el)el.style.order=po>=0?po+1:0;});
  tbWidgets();if(window.kcSimple&&window.kcSimple.mark)window.kcSimple.mark();
}
const WX_IC=(code,day)=>code==null?'partly_cloudy_day':code>=95?'thunderstorm':((code>=71&&code<=77)||code===85||code===86)?'weather_snowy':((code>=51&&code<=67)||(code>=80&&code<=82))?'rainy':(code===45||code===48)?'foggy':code===3?'cloud':(code===1||code===2)?'partly_cloudy_day':day===0?'bedtime':'sunny';
function tbWidgets(){
  const fr=tbFr();if(!fr)return;
  fr.querySelectorAll('.kc-tb-w').forEach(el=>{
    const id=el.dataset.tb,b=el.querySelector('b'),ic=el.querySelector('.ms');let t='',i='';
    try{
      if(id==='w:streak'){const n=window.khStreaks?window.khStreaks().cur:0;t=n+' j';}
      else if(id==='w:goal'){let d=0,g=10;try{d=getTodayQ();}catch(e){}try{g=dailyGoal||10;}catch(e){}t=d+' / '+g;i=d>=g?'task_alt':'flag';el.classList.toggle('ok',d>=g);}
      else if(id==='w:clock'){t=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});}
      else if(id==='w:date'){t=new Date().toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'');}
      else if(id==='w:wx'){const w=window.kcWxInfo?window.kcWxInfo():null,c=w&&w.loc&&w.cache&&w.cache.lat===w.loc.lat?w.cache:null;
        if(c&&c.t!=null){t=Math.round(c.t)+' °C';i=WX_IC(c.code,c.day);el.dataset.tooltip='Météo · '+(w.loc.name||'ma ville');}
        else{t=w&&w.loc?'…':'Météo';i='partly_cloudy_day';el.dataset.tooltip=w&&w.loc?'Météo':'Choisir ma ville';}}
    }catch(e){}
    if(b&&b.textContent!==t)b.textContent=t;
    if(i&&ic&&ic.textContent!==i)ic.textContent=i;
  });
}
function tbRun(id){
  if(id.startsWith('n:')){const n0=readNav(),it=n0&&n0.items[id.slice(2)];if(it)it.el.click();return;}
  if(id==='a:full'){
    const d=document,el=d.documentElement,on=d.fullscreenElement||d.webkitFullscreenElement;
    if(!on&&window.kcFsSoft&&window.kcFsSoft()){if(window.kcFsSoftTip)window.kcFsSoftTip();return;}
    try{if(on)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else{const p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(p&&p.catch)p.catch(()=>{});}}catch(e){if(typeof showNotif==='function')showNotif('Le navigateur a refusé le plein écran','err');}
    return;
  }
  if(id==='a:edit'){window.kcHomeEdit(true);return;}
  if(id==='a:simple'){if(window.kcSimple)window.kcSimple.menu(tbEl(id));return;}
  if(id==='a:help'){showScreen('aide');return;}
  if(id==='w:streak'){if(typeof showScreen==='function')showScreen('stats');return;}
  if(id==='w:goal'){if(window.kcGoalDialog)window.kcGoalDialog();return;}
  if(id==='w:clock'||id==='w:date'){if(typeof showScreen==='function')showScreen('agenda');return;}
  if(id==='w:wx'){if(window.kcWeatherSetup)window.kcWeatherSetup();return;}
}
document.addEventListener('click',e=>{
  if(EDIT)return;
  const b=e.target.closest&&e.target.closest('.topbar .fr .kc-tb-x,.topbar .fr .kc-tb-w');
  if(b)tbRun(b.dataset.tb);
});
document.addEventListener('fullscreenchange',()=>{const el=tbEl('a:full'),ic=el&&el.querySelector('.ms');if(ic)ic.textContent=document.fullscreenElement?'fullscreen_exit':'fullscreen';});
setInterval(()=>{if(!document.hidden)tbWidgets();},20000);
function tbAdd(id){
  const c=topCfg(),cat=tbCat(),pin=c.items.includes(id)&&tbHid(id);if(!cat[id]||c.items.includes(id)&&!pin)return false;
  if(pin)c.items=c.items.filter(x=>x!==id);
  if(c.items.filter(x=>!tbHid(x)).length>=TB_MAX){if(typeof showNotif==='function')showNotif('La barre est pleine : enlève d’abord un bouton','err');return false;}
  const last=c.items[c.items.length-1];
  if(last==='collapse')c.items.splice(c.items.length-1,0,id);else c.items.push(id);
  c.off=c.off.filter(x=>x!==id);
  const o=load();o.top=c;save(o);if(tbHid(id))window.kcSimple.pin('top',id,true);applyTop();
  if(id==='w:wx'&&window.kcWxInfo&&!window.kcWxInfo().loc&&window.kcWeatherSetup&&!EDIT)window.kcWeatherSetup();
  return true;
}
function tbRemove(id){
  const c=topCfg();if(!c.items.includes(id))return;
  const S=window.kcSimple,it=S&&S.on()&&id.indexOf(':')<0?id:'';
  if(it){S.pin('top',it,false);if(tbHid(it)){applyTop();return;}}   /* un bouton épinglé retourne dans « Plus d'outils » */
  c.items=c.items.filter(x=>x!==id);
  if(TB_DEF.includes(id))c.off.push(id);
  const o=load();o.top=c;save(o);applyTop();
}

function applyAll(){try{applyShow();}catch(e){console.warn('[layout] éléments',e);}try{applyHome();}catch(e){console.warn('[layout] accueil',e);}try{applyNav();}catch(e){console.warn('[layout] menu',e);}try{applyBar();}catch(e){}try{applyTop();}catch(e){console.warn('[layout] barre du haut',e);}}
window.kcLayoutApply=applyAll;

/* ───────── Glisser pour réordonner (souris + doigt) ───────── */
function sortable(root,onDrop){
  let drag=null;
  const move=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    e.preventDefault();
    drag.item.style.top=(e.clientY-drag.dy)+'px';
    const el=document.elementFromPoint(e.clientX,e.clientY);if(!el)return;
    const over=el.closest('.kl-item'),list=el.closest('.kl-list');
    if(over&&root.contains(over)&&over.parentElement.dataset.list===drag.kind){const rr=over.getBoundingClientRect();if(e.clientY<rr.top+rr.height/2)over.before(drag.ph);else over.after(drag.ph);}
    else if(list&&root.contains(list)&&list.dataset.list===drag.kind&&!list.querySelector('.kl-item')){const em=list.querySelector('.kl-empty');if(em)em.remove();list.appendChild(drag.ph);}
  };
  const end=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const {item,ph}=drag;drag=null;
    window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
    item.classList.remove('kl-drag');item.style.cssText='';
    ph.replaceWith(item);
    onDrop();
  };
  root.addEventListener('pointerdown',e=>{
    const h=e.target.closest('.kl-grip');if(!h||!root.contains(h))return;
    const item=h.closest('.kl-item');if(!item)return;
    e.preventDefault();
    const r=item.getBoundingClientRect();
    const ph=document.createElement('div');ph.className='kl-ph';ph.style.height=r.height+'px';
    drag={item,dy:e.clientY-r.top,ph,id:e.pointerId,kind:item.parentElement.dataset.list};
    item.after(ph);
    item.classList.add('kl-drag');Object.assign(item.style,{width:r.width+'px',left:r.left+'px',top:r.top+'px'});
    document.body.appendChild(item);
    window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  });
}

/* ───────── v207 : revenir en arrière ─────────
   « Je ne peux pas remettre comme avant » : tant que le panneau ou le mode édition est ouvert, chaque changement (d'où qu'il vienne : raccourcis, menu, barre, cadres)
   est comparé à l'état d'avant → Annuler / Rétablir (Cmd+Z, Cmd+Maj+Z), « Tout annuler » = comme à l'ouverture.
   Les 6 dernières mises en page sont gardées (kp_layout_prev) → « Mises en page d'avant ». */
const SNAP=[KEY,'kp_simple_keep','kp_simple'],PREV='kp_layout_prev';
const H={on:false,un:[],re:[],last:'',base:''};
const snap=()=>JSON.stringify(SNAP.map(k=>{try{return localStorage.getItem(k);}catch(e){return null;}}));
function prevs(){try{const a=JSON.parse(localStorage.getItem(PREV)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function hStart(){if(H.on)return;H.on=true;H.un=[];H.re=[];H.last=H.base=snap();hBtns();}
function hSeen(){if(!H.on)return;const c=snap();if(c===H.last)return;H.un.push(H.last);if(H.un.length>60)H.un.shift();H.re=[];H.last=c;hBtns();}
const hSoon=()=>{if(H.on){setTimeout(hSeen,0);setTimeout(hSeen,220);}};
['click','change','pointerup','keyup'].forEach(t=>document.addEventListener(t,hSoon,true));
function hEnd(){if(!H.on)return;hSeen();H.on=false;if(snap()!==H.base){const L=prevs().filter(x=>x.s!==H.base);L.unshift({at:Date.now(),s:H.base});try{localStorage.setItem(PREV,JSON.stringify(L.slice(0,6)));}catch(e){}}hBtns();}
function hPut(s){
  const a=JSON.parse(s);SNAP.forEach((k,i)=>{try{if(a[i]==null)localStorage.removeItem(k);else localStorage.setItem(k,a[i]);}catch(e){}});
  save(load());H.last=snap();   /* date + envoi dans le compte */
  document.body.classList.remove('kc-nav-right');applyAll();if(window.kcShortcutsRender)window.kcShortcutsRender();if(window.kcSimple&&window.kcSimple.redo)window.kcSimple.redo();
  const p=$('kl-panel');if(p&&p.classList.contains('open'))draw();if(EDIT)decorate();fitSoon(60);hBtns();
}
function undo(){hSeen();if(!H.un.length)return;H.re.push(H.last);const re=H.re;hPut(H.un.pop());H.re=re;hBtns();}
function redo(){if(!H.re.length)return;H.un.push(H.last);hPut(H.re.pop());hBtns();}
function undoAll(){hSeen();if(H.last===H.base)return;H.un.push(H.last);H.re=[];hPut(H.base);if(typeof showNotif==='function')showNotif('Tout est comme avant tes changements','ok');}
function hBtns(){document.querySelectorAll('[data-h7]').forEach(b=>{const k=b.dataset.h7;b.disabled=k==='un'?!H.un.length:k==='re'?!H.re.length:k==='all'?H.last===H.base:!prevs().length;});}
const h7=(k,ic,t)=>`<button type="button" class="k207-u" data-h7="${k}" title="${t}" aria-label="${t}"><span class="ms">${ic}</span></button>`;
const H7=()=>`<span class="k207-us">${h7('un','undo','Annuler le dernier changement (Cmd+Z)')}${h7('re','redo','Rétablir (Cmd+Maj+Z)')}${h7('prev','history','Revenir à une mise en page d’avant')}</span>`;
function prevPop(btn){
  if($('k207-prev')){closePop();return;}hSeen();
  const L=prevs(),d=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  popAt('k207-prev',btn,`<div class="kh-epop-h"><b>Remettre comme avant</b></div>
    ${H.on&&H.last!==H.base?'<button type="button" class="kh-epop-i" data-h7p="base"><span class="ms">undo</span><span>Avant mes changements d’aujourd’hui</span></button>':''}
    ${L.map((x,i)=>`<button type="button" class="kh-epop-i" data-h7p="${i}"><span class="ms">history</span><span>Avant le ${d(x.at)}</span></button>`).join('')}`,btn.getBoundingClientRect().top>innerHeight/2);
}
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-h7p]'),b=e.target.closest('[data-h7]');if(!p&&!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(p){const k=p.dataset.h7p;closePop();if(k==='base')undoAll();else{const x=prevs()[+k];if(x){hSeen();H.un.push(H.last);H.re=[];hPut(x.s);if(typeof showNotif==='function')showNotif('Mise en page remise. « Annuler » pour revenir','ok');}}return;}
  const k=b.dataset.h7;if(k==='un')undo();else if(k==='re')redo();else if(k==='all')undoAll();else prevPop(b);
},true);
document.addEventListener('pointerdown',e=>{const p=$('k207-prev');if(p&&!p.contains(e.target)&&!e.target.closest('[data-h7="prev"]'))closePop();},true);
document.addEventListener('keydown',e=>{if(!H.on||!(e.metaKey||e.ctrlKey)||String(e.key).toLowerCase()!=='z'||/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||'')&&e.target.type!=='checkbox')return;e.preventDefault();e.stopPropagation();if(e.shiftKey)redo();else undo();},true);

/* ───────── Panneau ───────── */
/* v206 (26 déc. 2026) : « 3 menus plus simples » → un seul panneau, trois pages identiques (Raccourcis, Menu, Boutons du haut) : une ligne = une icône,
   un nom, un interrupteur ; ce qui est allumé en haut, le reste dessous, les réglages rares repliés. Il s'ouvre sous la barre du haut, qui reste visible.
   L'accueil se modifie de nouveau directement sur la page (kcHomeEdit), comme avant la v205. */
const isPhone=()=>!!(window.kcPhone&&window.kcPhone());
const TITLES={short:['Mes raccourcis','Les boutons de ton accueil, 8 au maximum'],nav:['Menu de gauche','Éteins les pages qui ne te servent pas'],top:['Boutons du haut','En haut à droite de l’écran'],bar:['Barre du bas','Glisse pour changer l’ordre des boutons'],home:['Mon accueil','La taille et la place des cadres']};
const KS=()=>window.kcSimple||{hides:()=>false,pin(){}};
/* une ligne : poignée si elle peut bouger, icône, nom, interrupteur */
const swRow=(kind,id,ic,n,on,o)=>`<div class="kl-item k6-i${on?'':' off'}" data-id="${esc(id)}">${o&&o.grip?`<button class="kl-grip" aria-label="Déplacer ${esc(n)}"><span class="ms">drag_indicator</span></button>`:''}<span class="ms k6-ic">${esc(ic)}</span><b>${esc(n)}</b>${o&&o.fix?'<small>toujours là</small>':`<label class="kp-switch"><input type="checkbox" data-sw="${kind}"${on?' checked':''}${o&&o.dis?' disabled':''} aria-label="Afficher ${esc(n)}"><span></span></label>`}</div>`;
const card6=(h,list,g)=>`<div class="kl-list k6-l"${list?` data-list="${list}"`:''}${g!=null?` data-g="${g}"`:''}>${h}</div>`;
const more6=(k,t,h)=>`<details class="k6-more" data-more="${k}"${OPEN6[k]?' open':''}><summary>${t}<span class="ms">expand_more</span></summary><div>${h}</div></details>`;
const OPEN6={};
let tab='nav';
function panel(){
  let p=$('kl-panel');if(p)return p;
  p=document.createElement('aside');p.id='kl-panel';p.className='kl-panel';p.setAttribute('aria-label','Personnaliser la mise en page');
  p.innerHTML=`<header class="kl-h"><div><b class="k6-h1"></b><small class="k6-h2"></small></div><button class="kl-x" data-a="close" aria-label="Fermer"><span class="ms">close</span></button></header>
    <nav class="k6-tabs" aria-label="Ce que tu règles"><button type="button" data-t="short">Raccourcis</button><button type="button" data-t="nav">Menu</button><button type="button" data-t="bar">Barre du bas</button><button type="button" data-t="top">Boutons du haut</button></nav>
    <div class="kl-body" id="kl-body"></div>
    <footer class="kl-f">${H7()}<button class="k6-reset" data-a="reset">Remettre comme au début</button><span style="flex:1"></span><button class="btn btn-p" data-a="close">Terminé</button></footer>`;
  document.body.appendChild(p);
  p.addEventListener('click',onClick);
  p.addEventListener('input',onInput);
  p.addEventListener('change',onInput);
  p.addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.more)OPEN6[e.target.dataset.more]=e.target.open;},true);
  sortable(p,onSorted);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&p.classList.contains('open')&&!document.querySelector('.kc-dlg-bg'))close();});
  return p;
}
const sideOk=()=>{const s=$('desktop-left');return !!s&&s.getBoundingClientRect().width>60&&getComputedStyle(s).visibility!=='hidden';};
/* montre d'un éclat la partie demandée depuis les Paramètres */
function spot(t){
  const el=t==='nav'?document.querySelector('#desktop-left .dl-nav'):t==='top'?tbFr():t==='short'?document.querySelector('#kh-grid .kh-blk-modes,#kh-grid .kh-blk[data-blk="modes"]'):null;
  if(t==='els')setTimeout(()=>{const b=document.querySelector('#kh-etool [data-e="els"]');if(b)elsPop(b);},350);
  if(el)setTimeout(()=>{if(t==='short')el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('k214-spot');setTimeout(()=>el.classList.remove('k214-spot'),1500);},300);
}
function open(t){
  if(t==='els'){OPEN6.els=1;t='nav';}
  if(!isPhone()&&(sideOk()||t!=='nav')){kcHomeEdit(true);spot(t);return;}   /* v214 : sur ordinateur, tout se règle directement sur la page (plus de panneau à interrupteurs) */
  tab=TITLES[t]?t:'home';if(tab==='nav'&&isPhone())tab='bar';
  const p=panel();
  if((tab==='home'||tab==='short')&&document.body.dataset.screen!=='home'&&typeof showScreen==='function')showScreen('home');
  const tb=document.querySelector('header.topbar'),r=tb&&!isPhone()?tb.getBoundingClientRect():null;p.style.top=r&&r.top>=0&&r.bottom<120?Math.round(r.bottom)+'px':'';
  hStart();draw();hBtns();requestAnimationFrame(()=>p.classList.add('open'));document.body.classList.add('kl-open');
}
function close(keep){const p=$('kl-panel');if(p)p.classList.remove('open');document.body.classList.remove('kl-open');if(!EDIT&&keep!==1)hEnd();closePop();}
window.kcLayoutOpen=open;window.kcLayoutClose=close;
function draw(){
  const p=panel(),b=$('kl-body'),T=TITLES[tab],sc=b.scrollTop,same=b.dataset.tab===tab;b.dataset.tab=tab;
  p.querySelector('.k6-h1').textContent=T[0];p.querySelector('.k6-h2').textContent=T[1];
  const ph=isPhone();p.querySelector('.k6-tabs').hidden=tab==='home';
  p.querySelectorAll('.k6-tabs button').forEach(x=>{x.hidden=x.dataset.t===(ph?'nav':'bar');x.classList.toggle('on',x.dataset.t===tab);x.setAttribute('aria-current',x.dataset.t===tab);});
  b.innerHTML=(tab==='home'?homeUI:tab==='nav'?navUI:tab==='top'?topUI:tab==='bar'?barUI:shortUI)();
  b.scrollTop=same?sc:0;
}
function shortUI(){
  const K=window.kcShortcuts;if(!K)return '';const L=K.cfg(),full=L.length>=K.MAX,by=id=>K.CAT.find(c=>c.id===id);
  return `<div class="k6-t">Sur ton accueil</div>${card6(L.map(id=>{const c=by(id);return swRow('short',id,c.ic,c.n,true,{grip:1});}).join('')||'<p class="k6-0">Aucun raccourci. Allumes-en un dessous.</p>','short')}
    ${full?'<p class="k6-note">Tu en as déjà 8 : éteins-en un pour en ajouter un autre.</p>':''}
    ${[...new Set(K.CAT.map(c=>c.grp))].map(g=>{const A=K.CAT.filter(c=>c.grp===g&&!L.includes(c.id));return A.length?`<div class="k6-t">${g}</div>${card6(A.map(c=>swRow('short',c.id,c.ic,c.n,false,{dis:full})).join(''))}`:'';}).join('')}`;
}
/* bouton de la barre réellement visible : dans la barre, et pas rangé par le mode simple */
const topOn=(c,id)=>c.items.includes(id)&&!KS().hides('top',id);
function topUI(){
  const c=topCfg(),cat=tbCat(),on=c.items.filter(id=>topOn(c,id)),free=Object.keys(cat).map(k=>cat[k]).filter(d=>!on.includes(d.id));
  const grp=arr=>card6(arr.map(d=>swRow('top',d.id,d.ic,d.n,false)).join(''));
  const A=free.filter(d=>d.kind==='base'||d.kind==='act'),W=free.filter(d=>d.kind==='wid'),N=free.filter(d=>d.kind==='nav');
  return `<div class="k6-t">Dans la barre</div>${card6(on.map(id=>swRow('top',id,cat[id].ic,cat[id].n,true,{grip:1})).join('')||'<p class="k6-0">La barre est vide.</p>','top')}
    ${A.length?`<div class="k6-t">Boutons à ajouter</div>${grp(A)}`:''}${W.length?`<div class="k6-t">Infos en direct</div>${grp(W)}`:''}${N.length?more6('pages','Raccourcis vers une page',grp(N)):''}`;
}
function homeUI(){
  const c=homeCfg();
  const mini=c.filter(x=>!x.hide).map(x=>{const B=BLOCKS.find(b=>b.id===x.id);return `<i class="kl-mini-${x.size}" title="${esc(B.n)}"><span class="ms">${B.ic}</span></i>`;}).join('');
  return `<button class="btn btn-p kl-direct" data-a="direct"><span class="ms">open_with</span>Déplacer les cadres directement sur l’accueil</button>
    <p class="kl-hint">Sur l’accueil, tu peux aussi <b>tirer le bord d’un cadre</b> pour régler sa largeur et sa hauteur à la souris. Ou ici : attrape un cadre par la poignée <span class="ms">drag_indicator</span> pour changer sa place, choisis sa taille ou cache-le avec l’œil.</p>
    <div class="kl-mini" aria-hidden="true">${mini}</div>
    <div class="kl-list" data-list="home">${c.map(x=>{const B=BLOCKS.find(b=>b.id===x.id);return `<div class="kl-item${x.hide?' off':''}" data-id="${x.id}">
      <button class="kl-grip" aria-label="Déplacer"><span class="ms">drag_indicator</span></button>
      <span class="kl-ic"><span class="ms">${B.ic}</span></span>
      <div class="kl-main"><b>${esc(B.n)}</b>${x.id==='modes'?'<button class="kl-pick" data-a="modes"><span class="ms">tune</span>Choisir les raccourcis (0 à 8)</button>':''}<div class="kl-seg">${SIZES.map(([v,l])=>`<button class="${x.size===v&&!x.w?'on':''}" data-a="size" data-v="${v}">${l}</button>`).join('')}${x.w?`<i class="kl-wtag" title="Largeur réglée à la souris">${x.w}/12</i>`:''}</div></div>
      <button class="kl-eye" data-a="hide" title="${x.hide?'Afficher':'Cacher'}"><span class="ms">${x.hide?'visibility_off':'visibility'}</span></button></div>`;}).join('')}</div>
    <div class="kl-sep"></div>
    <button class="kl-link" data-a="wx"><span class="ms">partly_cloudy_day</span><span><b>Météo de ma ville</b><small>Le vrai ciel et le vrai temps de chez toi sur la carte « Ma ville »</small></span><span class="ms">chevron_right</span></button>
    <button class="kl-link" data-a="mat"><span class="ms">folder_open</span><span><b>Ordre de mes matières</b><small>Dans « Mes matières », attrape la poignée d’une matière pour la déplacer</small></span><span class="ms">chevron_right</span></button>`;
}
const navOn=(c,k)=>!c.hidden.includes(k)&&!KS().hides('nav',k);
function navUI(){
  const c=navCfg(),n0=readNav();if(!c)return '<p class="k6-0">Menu introuvable.</p>';const o=load();
  return c.groups.map((g,gi)=>`<div class="k6-t">${esc(g.label||'Sans titre')}</div>${card6(g.items.map(k=>swRow('nav',k,n0.items[k].ic,n0.items[k].n,navOn(c,k),{grip:1,fix:k==='home'})).join(''),'nav',gi)}`).join('')
    +more6('els','Logo, profil, recherche',card6(SHOWS.map(([k,n,ic])=>swRow('els',k,ic,n,showOn(k))).join(''))
      +`<label class="k6-f"><span>Nom à côté du logo</span><input class="fi kl-brand" maxlength="24" placeholder="City Work" value="${esc(o.brand||'')}"></label>`)
    +more6('cat','Côté du menu et noms des catégories',`<div class="k6-side"><button type="button" class="${c.side==='left'?'on':''}" data-a="side" data-v="left"><span class="ms">left_panel_open</span>À gauche</button><button type="button" class="${c.side==='right'?'on':''}" data-a="side" data-v="right"><span class="ms">right_panel_open</span>À droite</button></div>
      ${c.groups.map((g,gi)=>`<div class="k6-n"><input class="fi kl-gname" data-g="${gi}" value="${esc(g.label)}" maxlength="30" placeholder="Sans titre" aria-label="Nom de la catégorie">${g.items.length?'':`<button type="button" class="kl-eye" data-a="delg" data-g="${gi}" aria-label="Supprimer cette catégorie vide" title="Supprimer cette catégorie vide"><span class="ms">delete</span></button>`}</div>`).join('')}
      <button type="button" class="btn btn-g btn-sm" data-a="addg"><span class="ms">add</span>Ajouter une catégorie</button>`);
}
function barUI(){
  const all=barItems();
  return card6(barCfg().map(id=>all.find(x=>x.id===id)).filter(Boolean).map(b=>swRow('bar',b.id,b.ic,b.n,true,{grip:1}).replace(/<label.*<\/label>/,'')).join(''),'bar');
}
function setCfg(part,val){const o=load();o[part]=val;save(o);applyAll();}
function onSorted(){
  const p=$('kl-panel'),ids=q=>[...p.querySelectorAll(q+' .kl-item')].map(x=>x.dataset.id);
  if(tab==='home'){const c=homeCfg();setCfg('home',ids('[data-list="home"]').map(id=>c.find(x=>x.id===id)));draw();}
  else if(tab==='short'){window.kcShortcuts.set(ids('[data-list="short"]'));draw();}
  else if(tab==='nav'){const c=navCfg();c.groups.forEach((g,gi)=>{g.items=ids(`[data-list="nav"][data-g="${gi}"]`);});setCfg('nav',c);draw();}
  else if(tab==='top'){const c=topCfg(),L=ids('[data-list="top"]');let i=0;c.items=c.items.map(id=>topOn(c,id)?L[i++]:id);setCfg('top',c);}   /* les boutons rangés par le mode simple gardent leur place */
  else setCfg('bar',ids('[data-list="bar"]'));
}
function onSwitch(kind,id,on){
  if(kind==='short'){const K=window.kcShortcuts,L=K.cfg().filter(x=>x!==id);if(on)L.push(id);K.set(L);}
  else if(kind==='nav'){const c=navCfg();c.hidden=c.hidden.filter(k=>k!==id);if(!on)c.hidden.push(id);setCfg('nav',c);KS().pin('nav',id,on);}
  else if(kind==='top'){const c=topCfg();if(!on)tbRemove(id);else if(!c.items.includes(id))tbAdd(id);KS().pin('top',id,on);applyTop();}
  else if(kind==='els'){elSet(id,on);applyAll();}
}
function onInput(e){
  const sw=e.target.closest('[data-sw]');
  if(sw){if(e.type!=='change')return;const it=sw.closest('.kl-item');
    onSwitch(sw.dataset.sw,it.dataset.id,sw.checked);it.classList.toggle('off',!sw.checked);
    if(sw.dataset.sw==='short'||sw.dataset.sw==='top')setTimeout(draw,170);   /* le temps de voir l'interrupteur glisser, puis la ligne change de place */
    return;}
  const br=e.target.closest('.kl-brand');if(br){const o=load();o.brand=br.value.slice(0,24);save(o);applyShow();return;}
  const n=e.target.closest('.kl-gname');if(!n)return;
  const c=navCfg();const g=c.groups[+n.dataset.g];if(!g)return;g.label=n.value.slice(0,30);setCfg('nav',c);
}
function onClick(e){
  const b=e.target.closest('[data-a],[data-t]');if(!b)return;
  if(b.dataset.t){tab=b.dataset.t;draw();if(tab==='short'&&document.body.dataset.screen!=='home'&&typeof showScreen==='function')showScreen('home');return;}
  const a=b.dataset.a,item=b.closest('.kl-item'),id=item&&item.dataset.id;
  if(a==='close'){close();return;}
  if(a==='direct'){kcHomeEdit(true);return;}
  if(a==='modes'){if(window.kcShortcutsPick)kcShortcutsPick();return;}
  if(a==='size'||a==='hide'){const c=homeCfg(),x=c.find(y=>y.id===id);if(!x)return;if(a==='size'){x.size=b.dataset.v;delete x.w;}else x.hide=!x.hide;setCfg('home',c);draw();return;}
  if(a==='side'){const c=navCfg();c.side=b.dataset.v;setCfg('nav',c);draw();return;}
  if(a==='addg'){const c=navCfg();c.groups.push({label:'Nouvelle catégorie',items:[]});setCfg('nav',c);OPEN6.cat=1;draw();const ins=$('kl-panel').querySelectorAll('.kl-gname');const last=ins[ins.length-1];if(last){last.focus();last.select();}return;}
  if(a==='delg'){const c=navCfg();c.groups.splice(+b.dataset.g,1);setCfg('nav',c);draw();return;}
  if(a==='wx'){if(window.kcWeatherSetup)kcWeatherSetup();return;}
  if(a==='mat'){close();if(typeof showScreen==='function')showScreen('matieres-hub');return;}
  if(a==='reset'){
    const o=load();
    if(tab==='short')delete o.modes;else if(tab==='home'){delete o.home;delete o.homeGap;delete o.homeMax;}else if(tab==='nav'){delete o.nav;delete o.show;delete o.brand;}else if(tab==='top')delete o.top;else delete o.bar;
    save(o);if(tab==='short'&&window.kcShortcutsRender)window.kcShortcutsRender();
    if(tab==='nav'){document.body.classList.remove('kc-nav-right');}
    if(tab==='bar')document.querySelectorAll('.bnav > .ni').forEach(x=>x.style.order='');
    applyAll();draw();
    if(typeof showNotif==='function')showNotif('Mise en page d’origine remise. « Annuler » pour revenir','ok');
  }
}

/* ───────── Mode édition directement sur la page (v67) ─────────
   kcHomeEdit() : les cadres de l'accueil et les rubriques du menu s'attrapent à la souris (ou au doigt). */
let EDIT=false,DG=null;
function blkName(id){const B=BLOCKS.find(b=>b.id===id);return B?B.n:id;}
function decorate(){
  const g=$('kh-grid');if(!g)return;
  homeCfg().forEach(c=>{
    const el=g.querySelector(`.kh-blk[data-blk="${c.id}"]`);if(!el)return;
    el.removeAttribute('hidden');el.classList.toggle('kh-off',c.hide);
    let cv=el.querySelector(':scope>.kh-ecover');
    if(!cv){cv=document.createElement('div');cv.className='kh-ecover';el.appendChild(cv);}
    cv.innerHTML=`<div class="kh-ebar"><span class="kh-egrip"><span class="ms">drag_indicator</span><b>${esc(blkName(c.id))}</b></span>
      <span class="kh-eseg">${SIZES.map(([v,l])=>`<button type="button" class="${c.size===v&&!c.w?'on':''}" data-e="size" data-v="${v}" title="${l}">${v==='S'?'Petit':v==='L'?'Large':'Plein'}</button>`).join('')}</span>
      <button type="button" class="kh-eeye" data-e="hide" title="${c.hide?'Afficher':'Cacher'}"><span class="ms">${c.hide?'visibility_off':'visibility'}</span></button></div>
      ${c.hide?'<span class="kh-ehid">Caché</span>':''}
      <i class="kh-rz kh-rz-e" data-rz="e" title="Tire pour régler la largeur (double-clic : taille d’origine)"></i>
      <i class="kh-rz kh-rz-s" data-rz="s" title="Tire pour régler la hauteur (double-clic : hauteur automatique)"></i>
      <i class="kh-rz kh-rz-se" data-rz="se" title="Tire pour régler la largeur et la hauteur"></i>`;
  });
  decorateTop();
  decorateNav();decorateModes();
}
/* v214 : le menu de gauche se modifie sur lui-même : tout tremble, « − » enlève, « + » à côté de Réviser, Organiser… ajoute, on glisse, on touche un titre pour le renommer */
const RM=(e,t)=>`<span class="k214-rm" role="button" tabindex="0" data-e="${e}" title="${esc(t)}" aria-label="${esc(t)}"><span class="ms">remove</span></span>`;
const badge=(el,e,t,k)=>{if(!el||el.querySelector(':scope>.k214-rm'))return;el.classList.add('k214-j');if(!el.style.getPropertyValue('--jd'))el.style.setProperty('--jd',(-Math.random()*.3).toFixed(2)+'s');el.insertAdjacentHTML('beforeend',RM(e,t));if(k)el.lastElementChild.dataset.k=k;};
function decorateNav(){
  const nav=document.querySelector('#desktop-left .dl-nav'),c=navCfg();if(!nav||!c)return;
  nav.querySelectorAll('a[data-nav]').forEach(x=>{const k=x.dataset.nav,it=navItem(k);x.classList.add('kh-navdrag');x.hidden=!navOn(c,k);if(k!=='home')badge(x,'navrm','Enlever « '+(it?it.n:k)+' » du menu');else{x.classList.add('k214-j');}});
  nav.querySelectorAll('.kh-nav-label').forEach(l=>{if(l.querySelector('.k214-add'))return;const g=c.groups[+l.dataset.g]||{label:'',items:[]},n=g.label||'Sans titre';
    l.innerHTML=`<button type="button" class="k214-nm" data-e="navname" title="Renommer">${esc(n)}<span class="ms">edit</span></button>${g.items.some(k=>navOn(c,k))?'':`<button type="button" class="k214-add del" data-e="navdelg" title="Supprimer cette catégorie vide" aria-label="Supprimer la catégorie ${esc(n)}"><span class="ms">delete</span></button>`}<button type="button" class="k214-add" data-e="navadd" title="Ajouter dans ${esc(n)}" aria-label="Ajouter une page dans ${esc(n)}"><span class="ms">add</span></button>`;});
  const L=document.querySelector('#desktop-left'),qs=s=>document.querySelector(s),HA='#screen-home .kh-head-actions';
  [['labels','Titres cachés',b=>{const l=nav.querySelector('.kh-nav-label');if(l)l.before(b);}],['prof','Profil caché',b=>L.querySelector('.dl-user-info').after(b)],['lvl','Niveau caché',b=>L.querySelector('.dl-xp').after(b)],['search','Recherche cachée',b=>nav.prepend(b)],
   ['logo','Logo caché',b=>qs('.topbar .logo').after(b)],['logoimg','Image du logo cachée',b=>showOn('logo')&&qs('.topbar .logo').after(b)],['hello','Salutation cachée',b=>qs('#screen-home .kh-head>div').after(b)],['chips','Série et XP cachés',b=>qs(HA).prepend(b)],['bell','Cloche cachée',b=>qs(HA).prepend(b)]].forEach(([k,t,put])=>{
    const lo=qs(`.k215-lo[data-id="${k}"]`);if(showOn(k)){if(lo)lo.remove();return;}if(lo)return;
    const b=document.createElement('button');b.type='button';b.className='k215-lo';b.dataset.e='elput';b.dataset.id=k;b.innerHTML=`<span class="ms">visibility_off</span><span>${t}</span><b>Afficher</b>`;try{put(b);}catch(e){}});
  elsBtn();
  if(!nav.querySelector('.k214-ng')){const b=document.createElement('button');b.type='button';b.className='k214-ng';b.dataset.e='navnew';b.innerHTML='<span class="ms">add</span>Nouvelle catégorie';nav.appendChild(b);}
  [['search','.dl-nav>.kh-search','la recherche'],['prof','.dl-user-info','la carte de profil'],['lvl','.dl-xp','la barre de niveau']].forEach(([k,s,t])=>{const el=document.querySelector('#desktop-left '+s);if(el&&showOn(k))badge(el,'elrm','Enlever '+t,k);});
  if(showOn('logo'))badge(document.querySelector('.topbar .logo'),'elrm','Enlever le logo','logo');
  if(showOn('hello'))badge(document.querySelector('#screen-home .kh-title'),'elrm','Enlever la salutation','hello');
}
/* barre du bas : « Éléments » devient « Enlevés (2) » dès que quelque chose est caché */
function elsBtn(){const b=document.querySelector('#kh-etool [data-e="els"]');if(!b)return;const n=SHOWS.filter(s=>!showOn(s[0])).length;b.classList.toggle('k217-lo',!!n);b.innerHTML=n?`<span class="ms">visibility</span>Remettre (${n})`:'<span class="ms">category</span>Éléments';}
/* message avec un bouton « Remettre » : l'élément revient en un clic */
function undoTip(k){const S=SHOWS.find(x=>x[0]===k);let e=$('k214-tt');if(e)e.remove();e=document.createElement('div');e.id='k214-tt';e.className='k214-tt k217-tt';e.setAttribute('role','status');
  e.innerHTML=`<span class="ms">visibility_off</span><span><b>${esc(S?S[1].replace(/ \(.*/,''):'Élément')}</b> : enlevé</span><button type="button" data-e="elput" data-id="${k}">Remettre</button>`;document.body.appendChild(e);setTimeout(()=>e.remove(),9000);}
/* les raccourcis de l'accueil : pareil, sur les boutons eux-mêmes */
function decorateModes(){
  const box=document.querySelector('#kh-grid .kh-modes'),K=window.kcShortcuts;if(!box||!K)return;const L=K.cfg();
  box.querySelectorAll('.kh-mode[data-ksc]').forEach(t=>{const c=K.CAT.find(x=>x.id===t.dataset.ksc);badge(t,'modrm','Enlever « '+(c?c.n:'')+' »');});
  if(L.length<K.MAX&&!box.querySelector('.k214-ma')){const o=box.querySelector('[data-ksc-add]');if(o)o.remove();box.insertAdjacentHTML('beforeend','<button type="button" class="kh-mode kh-mode-add k214-ma" data-e="modadd"><span class="ms">add</span><span>Ajouter</span></button>');}
}
const popI=(e,id,ic,n,p)=>`<button type="button" class="kh-epop-i" data-e="${e}" data-id="${esc(id)}"><span class="ms">${esc(ic)}</span><span>${esc(n)}</span><span class="ms kh-epop-p">${p||'add'}</span></button>`;
let NG=0;
function navPop(b){
  const l=b.closest('.kh-nav-label'),c=navCfg(),n0=readNav();if(!l||!c)return;NG=+l.dataset.g;const inn=new Set([].concat(...c.groups.map(g=>g.items)));
  const A=Object.keys(n0.items).filter(k=>!navOn(c,k)),X=navCat().filter(x=>!inn.has('x:'+x.id)||c.hidden.includes('x:'+x.id)),G=[...new Set(X.map(x=>x.grp))];
  popAt('k214-np',b,`<div class="kh-epop-h"><b>Ajouter dans ${esc((c.groups[NG]||{}).label||'ce groupe')}</b></div><div class="kh-epop-s">${A.length?`<div class="kh-epop-t">Pages enlevées</div>${A.map(k=>popI('navput',k,n0.items[k].ic,n0.items[k].n)).join('')}`:''}${G.map(g=>`<div class="kh-epop-t">${esc(g)}</div>${X.filter(x=>x.grp===g).map(x=>popI('navput','x:'+x.id,x.ic,x.n)).join('')}`).join('')}</div>`,false);
}
function modPop(b){
  const K=window.kcShortcuts,L=K.cfg(),X=K.CAT.filter(c=>!L.includes(c.id));
  popAt('k214-mp',b,`<div class="kh-epop-h"><b>Ajouter un raccourci</b><small>${L.length} / ${K.MAX}</small></div><div class="kh-epop-s">${[...new Set(X.map(x=>x.grp))].map(g=>`<div class="kh-epop-t">${esc(g)}</div>${X.filter(x=>x.grp===g).map(x=>popI('modput',x.id,x.ic,x.n)).join('')}`).join('')}</div>`,false);
}
/* « Éléments » : logo, titres, salutation… et le côté du menu */
function elsPop(b){
  const on=SHOWS.filter(s=>showOn(s[0])),off=SHOWS.filter(s=>!showOn(s[0])),c=navCfg();
  popAt('k214-ep',b,`<div class="kh-epop-h"><b>Éléments de la page</b></div><div class="kh-epop-s">
    ${off.length?`<div class="kh-epop-t">Enlevés, touche pour remettre</div>${off.map(s=>popI('elput',s[0],s[2],s[1])).join('')}`:''}
    <div class="kh-epop-t">Affichés, touche pour enlever</div>${on.map(s=>popI('elrm',s[0],s[2],s[1],'remove')).join('')}
    <div class="kh-epop-t">Le menu</div>${popI('navside','',c&&c.side==='right'?'left_panel_open':'right_panel_open',c&&c.side==='right'?'Mettre le menu à gauche':'Mettre le menu à droite','swap_horiz')}
    <label class="kh-epop-r"><span>Nom à côté du logo</span><input class="fi k214-br" maxlength="24" placeholder="City Work" value="${esc(load().brand||'')}"></label></div>`,true)
    .addEventListener('input',e=>{if(e.target.matches('.k214-br')){const o=load();o.brand=e.target.value.slice(0,24);save(o);applyShow();}});
}
/* une chose s'en va : elle rétrécit, puis le reste se resserre */
function gone(el,f){if(!el||matchMedia('(prefers-reduced-motion:reduce)').matches||document.body.classList.contains('kc-calm')){f();return;}el.classList.add('k214-out');setTimeout(()=>{el.classList.remove('k214-out');f();},170);}
const reNav=c=>{setCfg('nav',c);decorateNav();};
function navEdit(a,b){
  const c=navCfg();if(!c)return;const l=b.closest('.kh-nav-label'),gi=l?+l.dataset.g:-1;
  if(a==='navrm'){const el=b.closest('a[data-nav]'),k=el.dataset.nav;gone(el,()=>{const c=navCfg();if(k.startsWith('x:')){c.groups.forEach(g=>{g.items=g.items.filter(x=>x!==k);});c.hidden=c.hidden.filter(x=>x!==k);}else{if(!c.hidden.includes(k))c.hidden.push(k);KS().pin('nav',k,false);}reNav(c);});}
  else if(a==='navadd'){if($('k214-np')&&NG===gi)closePop();else navPop(b);}
  else if(a==='navput'){const k=b.dataset.id,g=c.groups[NG]||c.groups[0];c.groups.forEach(x=>{x.items=x.items.filter(y=>y!==k);});g.items.push(k);c.hidden=c.hidden.filter(x=>x!==k);closePop();reNav(c);KS().pin('nav',k,true);decorateNav();
    const n=document.querySelector(`#desktop-left a[data-nav="${k}"]`);if(n){n.scrollIntoView({block:'nearest'});n.classList.add('k214-new');setTimeout(()=>n.classList.remove('k214-new'),500);}}
  else if(a==='navnew'){c.groups.push({label:'Nouvelle catégorie',items:[]});reNav(c);const L=document.querySelectorAll('#desktop-left .k214-nm');if(L.length)navName(L[L.length-1]);}
  else if(a==='navdelg'){const g=c.groups.splice(gi,1)[0];if(g&&g.items.length){if(!c.groups.length)c.groups.push({label:'',items:[]});c.groups[Math.max(0,gi-1)].items.push(...g.items);}reNav(c);}
  else if(a==='navside'){c.side=c.side==='right'?'left':'right';closePop();reNav(c);}
  else if(a==='navname')navName(b);
}
function navName(b){
  const l=b.closest('.kh-nav-label'),gi=+l.dataset.g,c=navCfg(),i=document.createElement('input');i.className='k214-in';i.maxLength=30;i.value=(c.groups[gi]||{}).label||'';i.placeholder='Sans titre';i.setAttribute('aria-label','Nom de la catégorie');b.replaceWith(i);i.focus();i.select();
  let ok=0;const end=sv=>{if(ok)return;ok=1;const c2=navCfg();if(sv&&c2.groups[gi])c2.groups[gi].label=i.value.trim();reNav(c2);};
  i.addEventListener('blur',()=>end(1));i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')i.blur();else if(e.key==='Escape')end(0);});
}
function undecorate(){
  document.querySelectorAll('.kh-ecover').forEach(x=>x.remove());
  document.querySelectorAll('.kh-blk.kh-off,.dl-nav a.kh-off').forEach(x=>x.classList.remove('kh-off'));
  document.querySelectorAll('.k214-rm,.k214-ng,.k214-ma,.k215-lo').forEach(x=>x.remove());document.querySelectorAll('.k214-j').forEach(x=>x.classList.remove('k214-j'));if(window.kcShortcutsRender)window.kcShortcutsRender();
  document.querySelectorAll('.kh-navdrag').forEach(x=>x.classList.remove('kh-navdrag'));
  undecorateTop();closePop();
  applyAll();
}
/* barre du haut en mode édition : pastille « − » sur chaque bouton, bouton « + » pour ajouter */
function decorateTop(){
  const fr=tbFr();if(!fr)return;
  fr.classList.add('kc-tb-edit');
  fr.querySelectorAll('[data-tb]').forEach(el=>{
    if(el.querySelector(':scope>.kc-tb-rm'))return;
    const m=document.createElement('span');m.className='kc-tb-rm';m.dataset.e='tbrm';m.title='Enlever de la barre';m.innerHTML='<span class="ms">remove</span>';
    el.appendChild(m);
  });
  if(!fr.querySelector('.kc-tb-add')){
    const a=document.createElement('button');a.type='button';a.className='ib kc-tb-add';a.dataset.e='tbadd';a.dataset.tooltip='Ajouter à la barre';a.setAttribute('aria-label','Ajouter à la barre');a.innerHTML='<span class="ms">add</span>';
    fr.appendChild(a);
  }
}
function undecorateTop(){
  const fr=tbFr();if(!fr)return;
  fr.classList.remove('kc-tb-edit');
  fr.querySelectorAll('.kc-tb-rm,.kc-tb-add').forEach(x=>x.remove());
}
/* petites fenêtres du mode édition : « Ajouter à la barre » et « Espaces » */
function closePop(){document.querySelectorAll('.kh-epop').forEach(x=>x.remove());}
function popAt(id,anchor,html,above){
  closePop();
  const p=document.createElement('div');p.id=id;p.className='kh-epop';p.innerHTML=html;document.body.appendChild(p);
  const r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  const left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));
  p.style.left=left+'px';
  p.style.top=(above?Math.max(10,r.top-h-10):Math.min(innerHeight-h-10,r.bottom+10))+'px';
  return p;
}
function tbPop(){
  const a=document.querySelector('.kc-tb-add');if(!a)return;
  const c=topCfg(),cat=tbCat(),ph=!!(window.kcSimple&&window.kcSimple.phone()),free=Object.keys(cat).map(k=>cat[k]).filter(d=>!c.items.includes(d.id)||tbHid(d.id)&&!ph),base=d=>TB_DEF.includes(d.id);
  const grp=(t,arr)=>arr.length?`<div class="kh-epop-t">${t}</div>${arr.map(d=>`<button type="button" class="kh-epop-i" data-e="tbput" data-id="${esc(d.id)}"><span class="ms">${esc(d.ic)}</span><span>${esc(d.n)}</span><span class="ms kh-epop-p">add</span></button>`).join('')}`:'';
  popAt('kc-tb-pop',a,`<div class="kh-epop-h"><b>Ajouter à la barre</b><small>${c.items.filter(x=>!tbHid(x)).length} / ${TB_MAX} places</small></div><div class="kh-epop-s">${free.length?grp('Rangés dans « Plus d’outils »',free.filter(d=>base(d)&&c.items.includes(d.id)))+grp('Enlevés',free.filter(d=>base(d)&&!c.items.includes(d.id)))+grp('Infos en direct',free.filter(d=>d.kind==='wid'))+grp('Raccourcis',free.filter(d=>!base(d)&&(d.kind==='nav'||d.kind==='act'))):'<p class="kh-epop-e">Tout est déjà dans la barre.</p>'}${innerWidth<=640?'<p class="kh-epop-e">Sur téléphone, la barre est trop petite : les raccourcis et les infos ajoutés s’affichent sur ordinateur et tablette.</p>':''}</div>`,false);
}
function spacePop(btn){
  const o=load(),g=$('kh-grid'),gap=+o.homeGap||Math.round(parseFloat(getComputedStyle(g).columnGap)||20),max=+o.homeMax||1192;
  const lbl=v=>v>=MAXW?'Tout l’écran':v+' px';
  const p=popAt('kh-space-pop',btn,`<div class="kh-epop-h"><b>Espaces et largeur</b></div>
    <label class="kh-epop-r"><span>Espace entre les cadres<b id="kh-sp-gv">${gap} px</b></span><input type="range" class="kc-range" id="kh-sp-gap" min="4" max="48" step="2" value="${gap}"></label>
    <label class="kh-epop-r"><span>Largeur de la page<b id="kh-sp-mv">${lbl(max)}</b></span><input type="range" class="kc-range" id="kh-sp-max" min="900" max="${MAXW}" step="20" value="${Math.min(MAXW,max)}"></label>
    <button type="button" class="kh-epop-i" data-e="spreset"><span class="ms">restart_alt</span><span>Remettre les espaces d’origine</span></button>`,true);
  p.addEventListener('input',e=>{
    const o2=load();
    if(e.target.id==='kh-sp-gap'){o2.homeGap=+e.target.value;$('kh-sp-gv').textContent=o2.homeGap+' px';}
    if(e.target.id==='kh-sp-max'){o2.homeMax=+e.target.value;$('kh-sp-mv').textContent=lbl(o2.homeMax);}
    save(o2);applyHome();
  });
}
function toolbar(on){
  let t=$('kh-etool');
  if(!on){if(t)t.remove();return;}
  if(!t){t=document.createElement('div');t.id='kh-etool';t.className='kh-etool';document.body.appendChild(t);}
  t.innerHTML=`<span class="ms">open_with</span><span class="kh-etool-t"><b>Modifie ton affichage</b><small>« − » enlève, « + » ajoute, glisse pour déplacer</small></span>
    ${H7()}
    <button type="button" class="btn btn-g" data-e="space"><span class="ms">straighten</span>Espaces</button>
    <button type="button" class="btn btn-g" data-e="els"><span class="ms">category</span>Éléments</button>
    <button type="button" class="btn btn-g" data-e="reset"><span class="ms">restart_alt</span>Comme au début</button>
    <button type="button" class="btn btn-p" data-e="done"><span class="ms">check</span>Terminé</button>`;elsBtn();
}
window.kcHomeEdit=function(on){
  on=on===undefined?!EDIT:!!on;
  if(on===EDIT){if(on)decorate();return;}
  EDIT=on;document.body.classList.toggle('kh-editing',on);
  document.querySelectorAll('#screen-home .kh-head-actions [onclick*="kcHomeEdit"]').forEach(b=>{b.setAttribute('aria-pressed',on?'true':'false');b.title=on?'Terminer : revenir à la page normale':'Déplacer les cadres';b.setAttribute('aria-label',on?'Terminer la modification':'Personnaliser l’accueil');});
  if(on){if(document.body.dataset.screen!=='home'&&typeof showScreen==='function')showScreen('home');hStart();close(1);applyNav();decorate();toolbar(true);hBtns();}
  else{undecorate();toolbar(false);close();}
  fitSoon(260);
};
function ghostOf(el,e){
  const r=el.getBoundingClientRect(),gh=el.cloneNode(true);
  gh.classList.add('kh-ghost');gh.removeAttribute('id');gh.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  Object.assign(gh.style,{width:r.width+'px',height:r.height+'px',left:r.left+'px',top:r.top+'px'});
  document.body.appendChild(gh);
  return {gh,dx:e.clientX-r.left,dy:e.clientY-r.top};
}
/* redimensionner un cadre à la souris : bord droit = largeur (colonnes sur 12), bord bas = hauteur mini */
let RZ=null;
function rzTip(e,txt){
  let t=$('kh-rz-tip');if(!t){t=document.createElement('div');t.id='kh-rz-tip';t.className='kh-rz-tip';document.body.appendChild(t);}
  t.textContent=txt;t.style.left=Math.min(innerWidth-170,e.clientX+16)+'px';t.style.top=Math.min(innerHeight-40,e.clientY+16)+'px';
}
/* v70 (16 nov. 2026) : le cadre suit la souris au pixel près pendant tout le geste (taille en px posée sur le cadre,
   une image par rafraîchissement, aucun enregistrement ni recalcul de la grille en route — avant, la grille était
   recalculée à chaque mouvement et le cadre sautait d'une ligne à l'autre). La taille « aimantée » sur les colonnes
   n'est appliquée qu'au relâchement, avec une petite transition. */
function rzStart(e,h){
  const el=h.closest('.kh-blk'),g=$('kh-grid');if(!el||!g||RZ)return;
  e.preventDefault();
  const cs=getComputedStyle(g),gap=parseFloat(cs.columnGap)||0,cols=cs.gridTemplateColumns.split(' ').filter(Boolean).length||1;
  const gr=g.getBoundingClientRect(),colW=(gr.width-gap*(cols-1))/cols;
  const epad=parseFloat(getComputedStyle(el).getPropertyValue('--kh-epad'))||0;
  const r=el.getBoundingClientRect(),dir=h.dataset.rz;
  RZ={el,id:e.pointerId,dir,gap,cols,colW,epad,blk:el.dataset.blk,g,
    ox:e.clientX-r.right,oy:e.clientY-r.bottom,x:e.clientX,y:e.clientY,
    minW:Math.min(r.width,3*colW+2*gap),n:null,h:null,auto:false,raf:0,moved:false};
  /* le cadre est figé à sa taille actuelle, en pixels : il ne dépend plus de la grille pendant le geste */
  el.style.transition='none';
  if(dir!=='s'&&cols===12){el.style.width=r.width+'px';el.style.justifySelf='start';el.style.maxWidth='none';}
  if(dir!=='e'){el.style.alignSelf='start';el.style.height=r.height+'px';el.style.minHeight='0';}
  h.classList.add('on');el.classList.add('kh-rzing');document.body.classList.add('kh-resizing','kh-rzdir-'+dir);   /* surtout pas « kh-rz-e » : c'est la classe des poignées (largeur 16 px) → toute la page rétrécissait */
  if(cols===12&&dir!=='s'){g.classList.add('kh-cols');g.style.setProperty('--kh-colw',colW+'px');g.style.setProperty('--kh-colg',gap+'px');}
  try{h.setPointerCapture(e.pointerId);}catch(_){}
  window.addEventListener('pointermove',rzMove,{passive:false});window.addEventListener('pointerup',rzEnd);window.addEventListener('pointercancel',rzEnd);
}
function rzFrame(){
  const d=RZ;if(!d)return;d.raf=0;
  const el=d.el,r=el.getBoundingClientRect(),gr=d.g.getBoundingClientRect(),tip=[];
  if(d.dir!=='s'&&d.cols===12){
    const want=d.x-d.ox-r.left,w=Math.max(d.minW,Math.min(gr.right-r.left,want));
    el.style.width=w+'px';
    d.n=want>gr.right-r.left+48?12:Math.max(3,Math.min(12,Math.round((w+d.gap)/(d.colW+d.gap))));
    tip.push(d.n===12?'Toute la largeur':'Largeur '+d.n+' / 12');
  }
  if(d.dir!=='e'){
    /* v72 : vraie hauteur (avant : hauteur MINI → impossible de faire plus petit que le contenu, le cadre
       « revenait » à sa taille au lâcher). Le contenu s'adapte (CSS @container) et défile si besoin. */
    const hh=Math.max(90+d.epad,Math.min(2400,d.y-d.oy-r.top));
    el.style.height=hh+'px';
    d.auto=false;d.h=hh;
    tip.push('Hauteur '+Math.round(hh-d.epad)+' px');
  }
  fitBlk(el);
  rzTip({clientX:d.x,clientY:d.y},tip.join(' · '));
}
function rzMove(e){
  if(!RZ||e.pointerId!==RZ.id)return;
  e.preventDefault();
  RZ.x=e.clientX;RZ.y=e.clientY;RZ.moved=true;
  if(!RZ.raf)RZ.raf=requestAnimationFrame(rzFrame);
}
function rzEnd(e){
  if(!RZ||e.pointerId!==RZ.id)return;
  if(RZ.raf){cancelAnimationFrame(RZ.raf);}
  if(RZ.moved)rzFrame();
  const d=RZ;RZ=null;
  window.removeEventListener('pointermove',rzMove);window.removeEventListener('pointerup',rzEnd);window.removeEventListener('pointercancel',rzEnd);
  document.body.classList.remove('kh-resizing','kh-rzdir-e','kh-rzdir-s','kh-rzdir-se');
  const t=$('kh-rz-tip');if(t)t.remove();
  const el=d.el;
  if(d.moved){
    const c=homeCfg(),x=c.find(y=>y.id===d.blk);
    if(x){
      if(d.n!=null){x.size=d.n<=5?'S':d.n<=9?'L':'F';if(d.n===4||d.n===8||d.n===12)delete x.w;else x.w=d.n;}
      if(d.h!=null){if(d.auto)delete x.h;else x.h=Math.max(90,Math.round(d.h-d.epad));}
      const o=load();o.home=c;save(o);
    }
  }
  const fin=()=>{
    ['width','maxWidth','justifySelf','alignSelf','minHeight','height','transition'].forEach(k=>{el.style[k]='';});
    el.classList.remove('kh-rzing');d.g.classList.remove('kh-cols');
    applyHome();decorate();
  };
  if(d.moved&&d.n!=null){
    /* glisse en douceur jusqu'à la largeur aimantée, puis la grille reprend la main */
    el.style.transition='width .16s cubic-bezier(.2,.8,.2,1)';
    el.style.width=(d.n*d.colW+(d.n-1)*d.gap)+'px';
    setTimeout(fin,180);
  }else fin();
}
function onEditDown(e){
  if(!EDIT||e.button>0)return;
  const rz=e.target.closest('.kh-rz');
  if(rz){rzStart(e,rz);return;}
  if(e.target.closest('[data-e]')||e.target.closest('.kh-epop'))return;
  const cv=e.target.closest('.kh-ecover'),nav=e.target.closest('#desktop-left .dl-nav a.kh-navdrag'),tb=e.target.closest('.topbar .fr.kc-tb-edit [data-tb]'),md=e.target.closest('#kh-grid .kh-mode[data-ksc]');
  const el=md||(cv?cv.parentElement:(nav||tb));if(!el)return;
  e.preventDefault();
  const g=ghostOf(el,e);
  if(tb)g.gh.classList.add('kc-tb-ghost');
  DG={el,kind:md?'mode':cv?'home':nav?'nav':'top',...g,id:e.pointerId,last:''};
  el.classList.add('kh-dragging');document.body.classList.add('kh-grabbing');
  window.addEventListener('pointermove',onEditMove,{passive:false});window.addEventListener('pointerup',onEditUp);window.addEventListener('pointercancel',onEditUp);
}
function onEditMove(e){
  if(!DG||e.pointerId!==DG.id)return;
  e.preventDefault();
  DG.gh.style.left=(e.clientX-DG.dx)+'px';DG.gh.style.top=(e.clientY-DG.dy)+'px';
  const under=document.elementFromPoint(e.clientX,e.clientY);if(!under)return;
  if(DG.kind==='home'){
    const t=under.closest('.kh-blk');if(!t||t===DG.el||!t.closest('#kh-grid'))return;
    const r=t.getBoundingClientRect(),gw=$('kh-grid').getBoundingClientRect().width;
    const after=r.width>gw*.6?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2;
    const key=t.dataset.blk+(after?'>':'<');if(key===DG.last)return;DG.last=key;
    const c=homeCfg(),me=c.findIndex(x=>x.id===DG.el.dataset.blk);const [m]=c.splice(me,1);
    let ti=c.findIndex(x=>x.id===t.dataset.blk);c.splice(after?ti+1:ti,0,m);
    const o=load();o.home=c;save(o);applyHome();decorate();
  }else if(DG.kind==='mode'){
    const t=under.closest('#kh-grid .kh-mode[data-ksc]');if(!t||t===DG.el)return;
    const r=t.getBoundingClientRect(),after=e.clientX>r.left+r.width/2,key=t.dataset.ksc+(after?'>':'<');if(key===DG.last)return;DG.last=key;
    if(after)t.after(DG.el);else t.before(DG.el);
  }else if(DG.kind==='top'){
    /* tirée loin sous la barre = enlevée au lâcher (comme sur Mac) */
    const bar=document.querySelector('.topbar'),out=bar&&e.clientY>bar.getBoundingClientRect().bottom+70;
    DG.out=!!out;DG.gh.classList.toggle('kc-tb-out',DG.out);
    if(out)return;
    const t=under.closest('.topbar .fr [data-tb]');if(!t||t===DG.el)return;
    const r=t.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;
    const key=t.dataset.tb+(after?'>':'<');if(key===DG.last)return;DG.last=key;
    const c=topCfg(),me=c.items.indexOf(DG.el.dataset.tb);if(me<0)return;
    const [m]=c.items.splice(me,1);const ti=c.items.indexOf(t.dataset.tb);if(ti<0)return;
    c.items.splice(after?ti+1:ti,0,m);
    const o=load();o.top=c;save(o);applyTop();
  }else{
    const t=under.closest('#desktop-left .dl-nav a[data-nav], #desktop-left .dl-nav .kh-nav-label');if(!t||t===DG.el)return;
    const r=t.getBoundingClientRect(),after=e.clientY>r.top+r.height/2||t.classList.contains('kh-nav-label');
    const key=(t.dataset.nav||'g'+t.dataset.g)+(after?'>':'<');if(key===DG.last)return;DG.last=key;
    if(after)t.after(DG.el);else t.before(DG.el);
  }
}
function onEditUp(e){
  if(!DG||e.pointerId!==DG.id)return;
  const d=DG;DG=null;
  window.removeEventListener('pointermove',onEditMove);window.removeEventListener('pointerup',onEditUp);window.removeEventListener('pointercancel',onEditUp);
  d.gh.remove();d.el.classList.remove('kh-dragging');document.body.classList.remove('kh-grabbing');
  if(d.kind==='top'&&d.el.dataset.tb==='a:edit'&&!d.last&&!d.out){kcHomeEdit(false);return;}   /* v224 : re-clic sur « Personnaliser la page » = fini */
  if(d.kind==='top'&&d.out){tbRemove(d.el.dataset.tb);decorateTop();if(typeof showNotif==='function')showNotif('Enlevé de la barre · le bouton + permet de le remettre','ok');}
  if(d.kind==='nav'){
    const c=navCfg(),groups=c.groups.map(g=>({label:g.label,items:[]}));let cur=groups[0];
    [...document.querySelectorAll('#desktop-left .dl-nav > *')].forEach(x=>{
      if(x.classList.contains('kh-nav-label'))cur=groups[+x.dataset.g]||cur;
      else if(x.matches('a[data-nav]')&&cur)cur.items.push(x.dataset.nav);
    });
    c.groups=groups;const o=load();o.nav=c;save(o);applyNav();decorate();
  }
  if(d.kind==='mode'){const L=[...document.querySelectorAll('#kh-grid .kh-mode[data-ksc]')].map(x=>x.dataset.ksc);if(window.kcShortcuts)window.kcShortcuts.set(L);decorate();}
}
document.addEventListener('pointerdown',onEditDown,true);
document.addEventListener('click',e=>{
  if(!EDIT)return;
  const b=e.target.closest('[data-e]');
  if(b){
    e.preventDefault();e.stopPropagation();
    const a=b.dataset.e,blk=b.closest('.kh-blk');
    if(a!=='tbadd'&&a!=='tbput'&&a!=='space'&&a!=='spreset'&&a!=='els'&&a!=='elput'&&a!=='elrm'&&!/^(nav|mod)/.test(a))closePop();
    if(a==='size'||a==='hide'){const c=homeCfg(),x=c.find(y=>y.id===blk.dataset.blk);if(!x)return;if(a==='size'){x.size=b.dataset.v;delete x.w;}else x.hide=!x.hide;const o=load();o.home=c;save(o);applyHome();decorate();}
    else if(a==='modes'||a==='modadd'){const m=document.querySelector('#kh-grid .k214-ma')||b;if($('k214-mp'))closePop();else modPop(m);}
    else if(a==='modrm'){const t=b.closest('[data-ksc]'),K=window.kcShortcuts;closePop();if(t)gone(t,()=>{K.set(K.cfg().filter(x=>x!==t.dataset.ksc));decorateModes();});}
    else if(a==='modput'){const K=window.kcShortcuts;K.set(K.cfg().concat(b.dataset.id));decorateModes();closePop();if(K.cfg().length<K.MAX){const m=document.querySelector('#kh-grid .k214-ma');if(m)modPop(m);}}
    else if(/^nav/.test(a))navEdit(a,b);
    else if(a==='els'){if($('k214-ep'))closePop();else elsPop(b);}
    else if(a==='elrm'||a==='elput'){const k=b.dataset.k||b.dataset.id,pop=!!b.closest('.kh-epop'),sh=a==='elput';elSet(k,sh);decorateNav();if(pop)elsPop(document.querySelector('#kh-etool [data-e="els"]'));else if(!sh)undoTip(k);if(sh){const t=$('k214-tt');if(t)t.remove();}}
    else if(a==='done')kcHomeEdit(false);
    else if(a==='more'){kcHomeEdit(false);open(isPhone()?'bar':'nav');}
    else if(a==='reset'){const o=load();delete o.home;delete o.homeGap;delete o.homeMax;delete o.nav;delete o.top;delete o.show;delete o.brand;delete o.modes;save(o);document.body.classList.remove('kc-nav-right');if(window.kcShortcutsRender)window.kcShortcutsRender();applyAll();decorate();if(typeof showNotif==='function')showNotif('Mise en page d’origine remise. « Annuler » pour revenir','ok');}
    else if(a==='tbrm'){const it=b.closest('[data-tb]');if(it){tbRemove(it.dataset.tb);decorateTop();}}
    else if(a==='tbadd'){if($('kc-tb-pop'))closePop();else tbPop();}
    else if(a==='tbput'){if(tbAdd(b.dataset.id)){decorateTop();tbPop();}}
    else if(a==='space'){if($('kh-space-pop'))closePop();else spacePop(b);}
    else if(a==='spreset'){const o=load();delete o.homeGap;delete o.homeMax;save(o);applyHome();spacePop(document.querySelector('#kh-etool [data-e="space"]'));}
    return;
  }
  if(!e.target.closest('.kh-epop'))closePop();
  if(e.target.closest('.kh-ecover')||e.target.closest('#desktop-left')||e.target.closest('.topbar')){e.preventDefault();e.stopPropagation();}
},true);
/* double-clic sur un bord : retour à la taille automatique */
document.addEventListener('dblclick',e=>{
  if(!EDIT)return;
  const h=e.target.closest('.kh-rz');if(!h)return;
  e.preventDefault();e.stopPropagation();
  const blk=h.closest('.kh-blk'),c=homeCfg(),x=c.find(y=>y.id===blk.dataset.blk);if(!x)return;
  if(h.dataset.rz!=='s'){delete x.w;const B=BLOCKS.find(b=>b.id===x.id);if(B)x.size=B.size;}
  if(h.dataset.rz!=='e')delete x.h;
  const o=load();o.home=c;save(o);applyHome();decorate();
},true);
document.addEventListener('keydown',e=>{if(EDIT&&e.key==='Escape'&&document.querySelector('.kh-epop')){e.preventDefault();e.stopImmediatePropagation();closePop();return;}if(EDIT&&e.key==='Enter'&&e.target.matches&&e.target.matches('.k214-rm')){e.preventDefault();e.target.click();return;}if(EDIT&&e.key==='Escape'){e.preventDefault();kcHomeEdit(false);}});

/* ───────── Démarrage ───────── */
window.kcLayoutApplyAll=function(){try{applyAll();if(EDIT)decorate();}catch(e){}};
function start(){
  readNav();applyAll();
  const orig=window.showScreen;
  if(typeof orig==='function'&&!orig._kcl){
    const w=function(id){if(EDIT&&id!=='home')kcHomeEdit(false);const r=orig.apply(this,arguments);if(id==='home')try{applyHome();if(EDIT)decorate();}catch(e){}try{tbWidgets();}catch(e){}return r;};
    w._kcl=true;Object.keys(orig).forEach(k=>{try{w[k]=orig[k];}catch(e){}});window.showScreen=w;
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
