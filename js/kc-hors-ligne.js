/* =========================================================
   kc-hors-ligne.js — « Garder hors ligne » (v216, 27 déc. 2026)
   Un cours gardé s'ouvre sans internet : ses questions, sa fiche, son PDF et ses images, et le site lui-même.
     kcOffline(id | [ids])   garder (ou, si tout l'est déjà, proposer d'arrêter)
     kcOffHas(id)            ce cours est gardé ?
     kcOffItem(ids)          ligne de menu ⋯ « Télécharger hors ligne »
     kcOffTag(ids)           petite icône « téléchargé » (carte ou dossier, si tout son contenu l'est)
   v227 : dossiers entiers (matière, dossier d'une matière, dossier d'annales, de cours reliés, de PDF) et documents seuls.
   Un document de « Mes PDF » / « Cours reliés » = « p:idProjet » (rangé dans l'appareil, IndexedDB « kineplus-cours-annales »), sa valeur = son nom.
   Les questions, fiches et PDF sont déjà rangés dans l'appareil (KStore, IndexedDB « kineplus-study »). Ce qui manquait :
   les fichiers du site (scripts, styles, police, lecteur de PDF) et les images prises sur internet. Ils vont dans le cache
   « kc-hors-ligne », que service-worker.js ne vide jamais et où il cherche dès que le réseau manque.
   Nouvelle version du site : la copie est refaite toute seule, 25 s après l'ouverture (kp_hl_sig = la liste gardée).
   Réglage propre à l'appareil : kp_hl {idCours: date} (jamais envoyé, SKIP de kc-sync.js).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,BOX='kc-hors-ligne';
const J=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}};
const SS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const G=n=>{try{return (0,eval)(n);}catch(e){return null;}};   /* listes « let » de data.js */
const all=()=>G('courses')||[],kept=()=>J('kp_hl',{}),has=id=>!!kept()[id],isP=id=>/^p:/.test(id);
const pName=id=>{const A=W.kcAhData?W.kcAhData():null,x=A&&[].concat(A.pdf||[],A.cours||[]).find(y=>'p:'+y.id===id);return x?x.name:'Document';};
const hasPdf=id=>new Promise(res=>{const r=indexedDB.open('kineplus-cours-annales');r.onerror=()=>res(false);r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('projets')){d.close();res(false);return;}const q=d.transaction('projets','readonly').objectStore('projets').get(id);q.onsuccess=()=>{const P=q.result;d.close();res(!!(P&&P.course&&(P.course.byteLength||P.course.size)));};q.onerror=()=>{d.close();res(false);};};});
const can=()=>'caches' in W&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol);
const abs=u=>new URL(u,D.baseURI).href;
const mo=b=>b>=1e6?(b/1e6).toFixed(b>=1e7?0:1).replace('.',',')+' Mo':Math.max(1,Math.round(b/1e3))+' Ko';
let RUN=null,PCT=-1;

/* ───── ce que le site a besoin d'avoir sous la main ───── */
const NET=/^(mesure|notes|oral|annee|promo|duel|coursia)$/;   /* outils qui ont de toute façon besoin d'internet */
function siteFiles(){
  const U=new Set([abs('./')]);
  (W.KCORE||[]).forEach(u=>U.add(abs(u)));
  const g=W.KFiles?W.KFiles():{};
  for(const n in g)if(!NET.test(n))g[n].forEach(u=>U.add(abs(u)));
  D.querySelectorAll('link[rel=stylesheet],link[rel=icon],link[rel=preload][as=font]').forEach(l=>{if(l.href)U.add(l.href);});
  /* scripts et images écrits directement dans la page (kstore.js, logo…) */
  D.querySelectorAll('script[src],img[src]').forEach(x=>{const u=x.src;if(u.startsWith(location.origin+'/')&&!/[?&]r=\d/.test(u))U.add(u);});
  ['js/pdf.worker.min.js','site.webmanifest','https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'].forEach(u=>U.add(abs(u)));
  (W._kcMathFiles||[]).forEach(u=>U.add(u));
  if(D.body.dataset.font==='dys')['400','700'].forEach(w=>U.add('https://cdn.jsdelivr.net/npm/@fontsource/opendyslexic@5.2.5/files/opendyslexic-latin-'+w+'-normal.woff2'));
  const l=D.documentElement.lang;if(l&&l!=='fr'){U.add(abs('lang/'+l+'.json?v=2'));U.add(abs('lang/es.json?v=2'));}
  return U;
}
/* polices et images citées dans un style ; les polices Google : seulement celles qui servent, en lettres latines */
function cssFiles(txt,url){
  const out=[];
  if(/fonts\.googleapis/.test(url)){
    const use=new Set(['geist']);try{D.fonts.forEach(f=>{if(f.status==='loaded')use.add(f.family.replace(/["']/g,'').toLowerCase());});}catch(e){}
    for(const m of txt.matchAll(/\/\*\s*(latin(?:-ext)?)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)){const f=/font-family:\s*['"]?([^;'"]+)/.exec(m[2]),u=/url\(([^)]+)\)/.exec(m[2]);if(f&&u&&use.has(f[1].trim().toLowerCase()))out.push(u[1].replace(/["']/g,''));}
    return out;
  }
  for(const m of txt.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)){const u=m[1];if(/^(data:|#|blob:)/.test(u)||/\.(ttf|woff)(\?|$)/.test(u))continue;try{out.push(new URL(u,url).href);}catch(e){}}
  return out;
}
/* images d'un cours prises sur internet (celles ajoutées par l'étudiant sont déjà dans l'appareil) */
function courseImages(ids){
  const S=new Set(ids),U=new Set(),
    eat=o=>{const t=typeof o==='string'?o:JSON.stringify(o)||'';if(!/https?:/.test(t))return;
      for(const m of t.matchAll(/https?:\/\/[^\s"'<>\\)]+?\.(?:png|jpe?g|gif|webp|svg|avif)(?:\?[^\s"'<>\\)]*)?/gi))U.add(m[0]);
      for(const m of t.matchAll(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g))U.add(m[1]);
      for(const m of t.matchAll(/<img[^>]+src=\\?["'](https?:\/\/[^"'\\]+)/gi))U.add(m[1]);};
  (G('questions')||[]).forEach(q=>{if(S.has(q.courseId))eat(q);});
  (G('fiches')||[]).forEach(f=>{if(S.has(f.courseId))eat(f);});
  (G('flashcards')||[]).forEach(c=>{if(S.has(c.courseId))eat(c);});
  return U;
}
async function put(box,u){
  const old=await box.match(u);if(old)return old;
  let r=await caches.match(u);
  if(!r){
    try{r=await fetch(u,{mode:u.startsWith(location.origin)?'same-origin':'cors',credentials:'omit'});}
    catch(e){if(u.startsWith(location.origin))throw e;r=await fetch(u,{mode:'no-cors',credentials:'omit'});}
  }
  if(!r||!(r.ok||r.type==='opaque'))throw new Error((r&&r.status)+' '+u);
  await box.put(u,r.clone());return r;
}
/* copie tout ; onP(0…1) ; rend les adresses impossibles à prendre */
async function fill(onP){
  const box=await caches.open(BOX),site=siteFiles(),sig=[...site].join('|'),pics=courseImages(Object.keys(kept()));
  const Q=[...site,...pics],seen=new Set(Q),bad=[];let n=0;
  const work=async()=>{while(Q.length){const u=Q.shift();
    try{const r=await put(box,u);if(/\.css(\?|$)|googleapis\.com\/css/.test(u))for(const x of cssFiles(await r.clone().text(),u))if(!seen.has(x)&&!/opendyslexic/.test(x)){seen.add(x);Q.push(x);}}
    catch(e){bad.push(u);}
    n++;if(onP)onP(Math.min(.99,n/seen.size));}};
  await Promise.all(Array.from({length:6},work));
  for(const k of await box.keys())if(!seen.has(k.url))await box.delete(k);
  /* un fichier du site manque : on réessaiera à la prochaine ouverture */
  const miss=bad.filter(u=>site.has(u)&&u.startsWith(location.origin));
  SS('kp_hl_sig',miss.length?null:hash(sig));
  return {bad,miss};
}
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36);}

/* ───── le bouton ───── */
async function keep(ids){
  if(!can()){say(location.protocol==='file:'?'Ouvert depuis ton ordinateur, le site marche déjà sans internet':'Ce navigateur ne permet pas de télécharger hors ligne','err');return;}
  if(navigator.onLine===false){say('Il faut internet pour télécharger. Fais-le avant de partir.','err');return;}
  if(RUN)return RUN;
  const o=kept();ids.forEach(id=>o[id]=isP(id)?pName(id):Date.now());SS('kp_hl',JSON.stringify(o));
  PCT=0;paint();
  RUN=(async()=>{
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(e){}
    let R=null;
    try{R=await fill(p=>{const v=Math.round(p*100);if(v!==PCT){PCT=v;paint();}});}
    catch(e){console.warn('[hors ligne]',e);const plein=/quota/i.test((e&&e.name)+' '+(e&&e.message));
      const k=kept();ids.forEach(id=>delete k[id]);SS('kp_hl',JSON.stringify(k));say(plein?'Plus assez de place sur cet appareil':'La préparation n’a pas pu se finir : réessaie','err');return;}
    finally{PCT=-1;}
    if(R.miss.length){const k=kept();ids.forEach(id=>delete k[id]);SS('kp_hl',JSON.stringify(k));say('Connexion trop faible : le téléchargement n’est pas fini. Réessaie.','err');return;}
    /* le PDF est-il bien arrivé sur CET appareil ? */
    const names=J('kp_study_names',{}),no=[];
    for(const id of ids){let ok=true;try{if(isP(id))ok=await hasPdf(id.slice(2));else if(W.kcStudyHas&&await W.kcStudyHas(id)){const r=await W.kcStudyRec(id);ok=!!(r&&r.buf&&(r.buf.byteLength||r.buf.size));}else ok=!names[id];}catch(e){ok=false;}if(!ok)no.push(id);}
    const c=all().find(x=>x.id===ids[0]),nm=isP(ids[0])?kept()[ids[0]]:c?c.name:'Cours';
    if(no.length)say(no.length===1?'Téléchargé, mais un PDF n’est pas encore sur cet appareil : ouvre-le une fois avec internet':no.length+' PDF ne sont pas encore sur cet appareil : ouvre-les une fois avec internet','err');
    else say(ids.length>1?'Tout est téléchargé : ça marche sans internet':'« '+nm+' » s’ouvrira sans internet');
  })().finally(()=>{RUN=null;paint();redraw();});
  return RUN;
}
async function drop(ids,quiet){
  const o=kept();ids.forEach(id=>delete o[id]);
  if(Object.keys(o).length)SS('kp_hl',JSON.stringify(o));else{SS('kp_hl',null);SS('kp_hl_sig',null);try{await caches.delete(BOX);}catch(e){}}
  paint();redraw();if(!quiet)say('Téléchargement supprimé');
}
function redraw(){if(/^(annales|pdf)-hub$/.test(D.body.dataset.screen)&&W.renderAnnalesHub){const y=scrollY;W.renderAnnalesHub();scrollTo(0,y);}else if(D.body.dataset.screen==='qcm-hub'&&W.kcQcmRender){const y=scrollY;W.kcQcmRender();scrollTo(0,y);}}
W.kcOffHas=has;
W.kcOffline=async function(x){
  const ids=(Array.isArray(x)?x:[x]).filter(Boolean);if(!ids.length)return;
  if(RUN){say('Téléchargement en cours : '+Math.max(0,PCT)+' %');return;}
  if(!ids.every(has)){say('Téléchargement…');return keep(ids);}
  if(await W.kcConfirm(ids.length>1?'Supprimer le téléchargement ? Tout reste à sa place dans City Work, il faudra juste internet.':'Supprimer le téléchargement ? Il reste à sa place dans City Work, il faudra juste internet.',{ok:'Supprimer le téléchargement',icon:'offline_pin'}))drop(ids);
};
W.kcOffItem=x=>{const ids=[].concat(x).filter(Boolean),on=ids.length&&ids.every(has),k=ids.filter(has).length;return [on?'offline_pin':'download_for_offline',PCT>=0?'Téléchargement… '+PCT+' %':on?'Supprimer le téléchargement':k?'Télécharger le reste hors ligne':'Télécharger hors ligne',()=>ids.length?W.kcOffline(ids):say('Ce dossier est vide','err')];};
W.kcOffTag=x=>{const ids=[].concat(x).filter(Boolean);return ids.length&&ids.every(has)?'<span class="ms khl-i" role="img" aria-label="Téléchargé" title="Téléchargé : marche sans internet">offline_pin</span>':'';};
/* tout ce que contient un dossier de matière, sous-dossiers compris */
W.kcOffSub=id=>{const S=new Set(typeof sfDeep==='function'?sfDeep(id):[id]);return all().filter(c=>S.has(c.subFolderId)).map(c=>c.id);};
/* annales : une annale en questions = ses cours ; une annale reliée = son document */
W.kcOffAnn=L=>[].concat(L).flatMap(id=>/^ca:/.test(id)?['p:'+id.slice(3)]:all().filter(c=>c.folderId===id).map(c=>c.id));

/* ───── affichage : page d'un cours + Paramètres ───── */
const btn=id=>{const on=has(id),b=PCT>=0;return `<span class="ms">${on?'offline_pin':'download_for_offline'}</span><span>${b&&on?'Téléchargement… '+PCT+' %':on?'Téléchargé':'Télécharger hors ligne'}</span>`;};
function paint(){
  D.querySelectorAll('[data-khl]').forEach(b=>{b.innerHTML=btn(b.dataset.khl);b.classList.toggle('on',has(b.dataset.khl)&&PCT<0);b.disabled=PCT>=0;});
  const c=D.getElementById('khl-card');if(c)card(c);
}
function head(){
  const h=D.querySelector('#course-hdr .kf-title-row'),s=h&&h.querySelector('.kf-share'),id=G('curC');if(!h||!id||h.querySelector('[data-khl]')||!can())return;
  const b=D.createElement('button');b.type='button';b.className='btn btn-sm btn-g khl-b';b.dataset.khl=id;b.title='Questions, fiche, PDF et images, sans internet';b.onclick=()=>W.kcOffline(b.dataset.khl);
  h.insertBefore(b,s||null);paint();
}
{const f=W.renderCourse;if(typeof f==='function')W.renderCourse=function(){const r=f.apply(this,arguments);try{head();}catch(e){}return r;};}
async function used(){let n=0;try{const b=await caches.open(BOX);for(const k of await b.keys()){const r=await b.match(k),h=r&&r.headers.get('content-length');n+=h?+h:r&&r.type!=='opaque'?(await r.clone().blob()).size:0;}}catch(e){}return n;}
let SZ=null;
function card(c){
  const o=kept(),L=all().filter(x=>o[x.id]).concat(Object.keys(o).filter(isP).map(id=>({id,name:o[id],doc:1}))),F=G('folders')||[],rest=all().filter(x=>!x.demo&&!o[x.id]),ok=can();
  c.querySelector('.khl-body').innerHTML=!ok?'<p class="khl-0">Disponible sur le site en ligne, avec un navigateur récent.</p>':
    `${L.length?`<ul class="khl-l">${L.map(x=>{const f=F.find(y=>y.id===x.folderId);return `<li><span class="ms">offline_pin</span><span><b translate="no">${esc(x.name)}</b>${f?`<small translate="no">${esc(f.name)}</small>`:x.doc?'<small>Document</small>':''}</span><button type="button" class="btn btn-g btn-sm" data-khlx="${esc(x.id)}">Retirer</button></li>`;}).join('')}</ul>`:''}
     ${rest.length||!L.length?`<ul><li class="kmd-r"><span class="ms" aria-hidden="true">offline_pin</span><span class="kmd-t"><b>${L.length?'Télécharger aussi les autres cours':'Télécharger tous mes cours'}</b><small>${PCT>=0?'Téléchargement… '+PCT+' %':L.length?rest.length+' cours en plus':'Ou un seul cours, dossier ou document : son menu « … », puis « Télécharger hors ligne »'}</small></span><button type="button" class="btn btn-g btn-sm" data-khla="all"${PCT>=0||!rest.length?' disabled':''}>${PCT>=0?PCT+' %':'Tout télécharger'}</button></li></ul>`:''}${L.length&&SZ?`<p class="khl-sz">${mo(SZ)} pour le site, en plus de tes PDF</p>`:''}`;
}
function build(){   /* v217 : la rubrique est dessinée par kc-mes-donnees.js */
  const c=D.getElementById('khl-card');if(!c||c._khl)return;c._khl=1;
  c.addEventListener('click',e=>{const x=e.target.closest('[data-khlx]');if(x){drop([x.dataset.khlx],1);return;}
    if(e.target.closest('[data-khla]'))keep(all().filter(y=>!y.demo).map(y=>y.id));});
  card(c);
}
const later=()=>{if(D.body.dataset.screen==='manage'){build();const c=D.getElementById('khl-card');if(c){card(c);if(Object.keys(kept()).length)used().then(n=>{SZ=n;card(c);});}}else if(D.body.dataset.screen==='course')try{head();}catch(e){}};
{let last='';new MutationObserver(()=>{const s=D.body.dataset.screen;if(s!==last){last=s;setTimeout(later,60);}}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});}

/* ───── réseau perdu / revenu, copie remise à jour après une nouvelle version ───── */
let off=false;
addEventListener('offline',()=>{off=true;D.documentElement.classList.add('kc-off');say(Object.keys(kept()).length?'Hors connexion : tout ce que tu as téléchargé marche, tes réponses seront envoyées plus tard':'Hors connexion : tes réponses sont gardées ici');});
addEventListener('online',()=>{D.documentElement.classList.remove('kc-off');if(off)say('Connexion revenue');off=false;});
if(navigator.onLine===false)D.documentElement.classList.add('kc-off');
setTimeout(()=>{
  if(!can()||navigator.onLine===false||RUN)return;
  const k=kept(),ids=Object.keys(k),C=all();if(!ids.length)return;
  const gone=ids.filter(id=>!isP(id)&&C.length&&!C.some(c=>c.id===id));if(gone.length){drop(gone,1);if(gone.length===ids.length)return;}
  if(localStorage.getItem('kp_hl_sig')!==hash([...siteFiles()].join('|')))fill().catch(()=>{});
},25000);
W._kcOff={build,siteFiles,cssFiles,courseImages,fill,kept,BOX};
})();
