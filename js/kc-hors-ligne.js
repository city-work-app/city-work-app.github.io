/* =========================================================
   kc-hors-ligne.js — « Garder hors ligne » (v216, 27 déc. 2026)
   Un cours gardé s'ouvre sans internet : ses questions, sa fiche, son PDF et ses images, et le site lui-même.
     kcOffline(id | [ids])   garder (ou, si tout l'est déjà, proposer d'arrêter)
     kcOffHas(id)            ce cours est gardé ?
     kcOffItem(ids)          ligne de menu ⋯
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
const all=()=>G('courses')||[],kept=()=>J('kp_hl',{}),has=id=>!!kept()[id];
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
  if(!can()){say(location.protocol==='file:'?'Ouvert depuis ton ordinateur, le site marche déjà sans internet':'Ce navigateur ne permet pas de garder un cours hors ligne','err');return;}
  if(navigator.onLine===false){say('Il faut internet pour préparer un cours hors ligne','err');return;}
  if(RUN)return RUN;
  const o=kept();ids.forEach(id=>o[id]=Date.now());SS('kp_hl',JSON.stringify(o));
  PCT=0;paint();
  RUN=(async()=>{
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(e){}
    let R=null;
    try{R=await fill(p=>{const v=Math.round(p*100);if(v!==PCT){PCT=v;paint();}});}
    catch(e){console.warn('[hors ligne]',e);const plein=/quota/i.test((e&&e.name)+' '+(e&&e.message));
      const k=kept();ids.forEach(id=>delete k[id]);SS('kp_hl',JSON.stringify(k));say(plein?'Plus assez de place sur cet appareil':'La préparation n’a pas pu se finir : réessaie','err');return;}
    finally{PCT=-1;}
    if(R.miss.length){const k=kept();ids.forEach(id=>delete k[id]);SS('kp_hl',JSON.stringify(k));say('Connexion trop faible : le cours n’est pas encore gardé. Réessaie.','err');return;}
    /* le PDF est-il bien arrivé sur CET appareil ? */
    const names=J('kp_study_names',{}),no=[];
    for(const id of ids){let ok=true;try{if(W.kcStudyHas&&await W.kcStudyHas(id)){const r=await W.kcStudyRec(id);ok=!!(r&&r.buf&&(r.buf.byteLength||r.buf.size));}else ok=!names[id];}catch(e){ok=false;}if(!ok)no.push(id);}
    const c=all().find(x=>x.id===ids[0]);
    if(no.length)say(no.length===1?'Cours gardé, mais son PDF n’est pas encore sur cet appareil : ouvre-le une fois avec internet':no.length+' PDF ne sont pas encore sur cet appareil : ouvre-les une fois avec internet','err');
    else say(ids.length>1?ids.length+' cours gardés hors ligne':'« '+(c?c.name:'Cours')+' » s’ouvrira sans internet');
  })().finally(()=>{RUN=null;paint();redraw();});
  return RUN;
}
async function drop(ids,quiet){
  const o=kept();ids.forEach(id=>delete o[id]);
  if(Object.keys(o).length)SS('kp_hl',JSON.stringify(o));else{SS('kp_hl',null);SS('kp_hl_sig',null);try{await caches.delete(BOX);}catch(e){}}
  paint();redraw();if(!quiet)say('Ce n’est plus gardé hors ligne');
}
function redraw(){if(D.body.dataset.screen==='qcm-hub'&&W.kcQcmRender){const y=scrollY;W.kcQcmRender();scrollTo(0,y);}}
W.kcOffHas=has;
W.kcOffline=async function(x){
  const ids=(Array.isArray(x)?x:[x]).filter(Boolean);if(!ids.length)return;
  if(RUN){say('Préparation en cours : '+Math.max(0,PCT)+' %');return;}
  if(!ids.every(has))return keep(ids);
  if(await W.kcConfirm(ids.length>1?'Ne plus garder ces cours hors ligne ? Ils restent dans tes matières.':'Ne plus garder ce cours hors ligne ? Il reste dans tes matières.',{ok:'Ne plus garder',icon:'offline_pin'}))drop(ids);
};
W.kcOffItem=x=>{const ids=[].concat(x),on=ids.length&&ids.every(has);return ['offline_pin',on?'Ne plus garder hors ligne':'Garder hors ligne',()=>W.kcOffline(ids)];};

/* ───── affichage : page d'un cours + Paramètres ───── */
const btn=id=>{const on=has(id),b=PCT>=0;return `<span class="ms">offline_pin</span><span>${b&&on?'Préparation… '+PCT+' %':on?'Gardé hors ligne':'Garder hors ligne'}</span>`;};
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
  const o=kept(),L=all().filter(x=>o[x.id]),F=G('folders')||[],rest=all().filter(x=>!x.demo&&!o[x.id]),ok=can();
  c.querySelector('.khl-body').innerHTML=!ok?'<p class="khl-0">Disponible sur le site en ligne, avec un navigateur récent.</p>':
    `${L.length?`<ul class="khl-l">${L.map(x=>{const f=F.find(y=>y.id===x.folderId);return `<li><span class="ms">offline_pin</span><span><b translate="no">${esc(x.name)}</b>${f?`<small translate="no">${esc(f.name)}</small>`:''}</span><button type="button" class="btn btn-g btn-sm" data-khlx="${esc(x.id)}">Retirer</button></li>`;}).join('')}</ul>`:'<p class="khl-0">Aucun cours gardé. Ouvre un cours et clique sur « Garder hors ligne », ou garde tout d’un coup.</p>'}
     <div class="k141-bt">${rest.length?`<button type="button" class="btn btn-g btn-sm" data-khla="all"${PCT>=0?' disabled':''}><span class="ms">offline_pin</span>${PCT>=0?'Préparation… '+PCT+' %':L.length?'Garder aussi les autres ('+rest.length+')':'Tout garder hors ligne'}</button>`:''}${L.length&&SZ?`<span class="khl-sz">${mo(SZ)} pour le site, en plus de tes PDF</span>`:''}</div>`;
}
function build(){
  const p=D.getElementById('mg-panel-settings');if(!p||D.getElementById('khl-card'))return;
  const c=D.createElement('div');c.className='settings-card';c.id='khl-card';
  c.innerHTML='<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">offline_pin</span><div><div class="settings-card-title">Cours hors ligne</div><div class="settings-card-desc">Révise dans le train ou en amphi, sans internet, sur cet appareil</div></div></div><div class="khl-body"></div>';
  c.addEventListener('click',e=>{const x=e.target.closest('[data-khlx]');if(x){drop([x.dataset.khlx],1);return;}
    if(e.target.closest('[data-khla]'))keep(all().filter(y=>!y.demo).map(y=>y.id));});
  p.append(c);card(c);
}
const later=()=>{if(D.body.dataset.screen==='manage'){build();const c=D.getElementById('khl-card');if(c){card(c);if(Object.keys(kept()).length)used().then(n=>{SZ=n;card(c);});}}else if(D.body.dataset.screen==='course')try{head();}catch(e){}};
{let last='';new MutationObserver(()=>{const s=D.body.dataset.screen;if(s!==last){last=s;setTimeout(later,60);}}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});}

/* ───── réseau perdu / revenu, copie remise à jour après une nouvelle version ───── */
let off=false;
addEventListener('offline',()=>{off=true;D.documentElement.classList.add('kc-off');say(Object.keys(kept()).length?'Hors connexion : tes cours gardés marchent, tes réponses seront envoyées plus tard':'Hors connexion : tes réponses sont gardées ici');});
addEventListener('online',()=>{D.documentElement.classList.remove('kc-off');if(off)say('Connexion revenue');off=false;});
if(navigator.onLine===false)D.documentElement.classList.add('kc-off');
setTimeout(()=>{
  if(!can()||navigator.onLine===false||RUN)return;
  const k=kept(),ids=Object.keys(k),C=all();if(!ids.length)return;
  const gone=ids.filter(id=>C.length&&!C.some(c=>c.id===id));if(gone.length){drop(gone,1);if(gone.length===ids.length)return;}
  if(localStorage.getItem('kp_hl_sig')!==hash([...siteFiles()].join('|')))fill().catch(()=>{});
},25000);
W._kcOff={siteFiles,cssFiles,courseImages,fill,kept,BOX};
})();
