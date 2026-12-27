/* =========================================================
   kc-lien.js — v192 (24 déc. 2026) : PARTAGER PAR LIEN
   Un lien = une copie complète de ce qu'on partage. Celui qui l'ouvre n'a pas besoin de compte et travaille avec LES MÊMES outils :
   même QCM, même PDF avec les surlignages, même cours relié à l'annale, mêmes cartes.
   - kcLienShare({kind,id})  fenêtre « Partager par lien » (sans argument : choisir quoi). kind = course | subject | annale | linked | pdf | fc | map | schema
   - kcLienMine()            mes liens : ouvertures, notes, couper un lien
   - page ouverte avec ?l=<nom du lien>  → écran d'accueil du lien (land), téléchargement, rangement (unpack), puis ouverture dans le bon outil
   Paquet (pack / unpackBytes) : [1 octet compressé ?][taille du JSON][JSON][taille de chaque fichier][fichiers] ; morceaux de 40 Mo.
   Tous les identifiants sont refaits à l'arrivée (plant). Jamais envoyé : réponses, stats, favoris, clés.
   Serveur : supabase/liens.sql (à lancer une fois). Voir docs/partage-lien.md.
   ========================================================= */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const pl=(n,s,p)=>Number(n||0).toLocaleString('fr-FR')+' '+(n>1?(p||s+'s'):s);
const mo=b=>b>=1e6?(b/1e6).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(b/1e3))+' Ko';
const cfg=()=>W.KINE_CONFIG||{};
const PART=40*1024*1024,MAX=120*1024*1024;
const KN={course:['Cours et QCM','menu_book'],qcm:['QCM','quiz'],subject:['Matière','folder'],annale:['Annale','history_edu'],linked:['Cours relié à une annale','auto_stories'],pdf:['PDF','picture_as_pdf'],fc:['Flashcards','style'],map:['Carte mentale','account_tree'],schema:['Schéma à compléter','image_search']};

/* ───────── serveur ───────── */
const ERR={not_authenticated:'Connecte-toi pour créer un lien.',lien_too_big:'C’est trop lourd pour un lien (120 Mo au plus). Enlève le PDF.',too_many_links:'Tu as beaucoup de liens. Coupe ceux qui ne servent plus.',lien_full:'Tes liens prennent déjà 300 Mo. Coupe ceux qui ne servent plus.',
  not_found:'Ce lien n’existe pas ou a été coupé.',lien_dead:'Ce lien a expiré ou a été coupé.',missing_name:'Écris ton prénom.',too_many_scores:'Le classement de ce lien est plein.',too_many_reports:'Trop de signalements pour le moment. Réessaie plus tard.',lien_incomplete:'L’envoi a été coupé. Réessaie.'};
function err(e){const m=String((e&&(e.message||e.error))||e||'');const k=Object.keys(ERR).find(x=>m.includes(x));if(k){const x=new Error(ERR[k]);x.code=k;return x;}
  if((e&&e.code==='PGRST202')||/schema cache|Could not find the function|Bucket not found/i.test(m)){const x=new Error('Le partage par lien n’est pas encore activé sur le serveur.');x.missing=1;return x;}
  return new Error(/fetch|network|load failed/i.test(m)?'Pas de connexion Internet.':m||'Erreur du serveur');}
const logged=()=>!!(W.kcSb&&W.kcSb()&&W.kcSbUser&&W.kcSbUser());
async function rpc(fn,args){
  if(logged()){const {data,error}=await W.kcSb().rpc(fn,args||{});if(error)throw err(error);return data;}
  const c=cfg();if(!c.supabaseUrl)throw new Error('Pas de connexion au serveur.');let r,j;
  try{r=await fetch(c.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:c.supabaseAnonKey},body:JSON.stringify(args||{})});j=await r.json().catch(()=>null);}catch(e){throw err(e);}
  if(!r.ok)throw err(j||{message:'Erreur '+r.status});return j;
}
W.kcLienRpc=rpc;W.kcLienLogged=logged;   /* repris par kc-chantier.js */
const linkOf=id=>(/^https?:$/.test(location.protocol)&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?location.origin+location.pathname.replace(/index\.html$/,''):'https://city-work-app.github.io/')+'?l='+id;
function newId(){const A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789',b=crypto.getRandomValues(new Uint8Array(66));let s='';for(const x of b){if(x<228)s+=A[x%57];if(s.length===22)break;}return s.length===22?s:newId();}

/* ───────── paquet ───────── */
async function gz(u8,dir){const S=dir?W.DecompressionStream:W.CompressionStream;const st=new Blob([u8]).stream().pipeThrough(new S('gzip'));return new Uint8Array(await new Response(st).arrayBuffer());}
async function pack(data){
  const bufs=[],wait=[],seen=new Map();
  const put=(u8,t,x)=>{const o={$b:-1,t};if(x)o.x=x;wait.push((async()=>{const b=u8 instanceof Promise?new Uint8Array(await u8):u8;let h='';try{h=b.length+':'+[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].join(',');}catch(e){h='n'+bufs.length+Math.random();}
    if(!seen.has(h)){seen.set(h,bufs.length);bufs.push(b);}o.$b=seen.get(h);})());return o;};
  const enc=v=>{
    if(v==null||typeof v!=='object')return typeof v==='function'?undefined:v;
    if(v instanceof ArrayBuffer)return put(new Uint8Array(v),'ab');
    if(ArrayBuffer.isView(v))return put(new Uint8Array(v.buffer,v.byteOffset,v.byteLength),v.constructor.name);
    if(v instanceof Blob)return put(v.arrayBuffer(),'blob',v.type);
    if(v instanceof Date)return v.toISOString();
    if(v instanceof Map)return {$m:[...v].map(enc)};if(v instanceof Set)return {$s:[...v].map(enc)};
    if(Array.isArray(v))return v.map(enc);
    const o={};for(const k in v)if(k[0]!=='_'&&v[k]!==undefined)o[k]=enc(v[k]);return o;
  };
  const tree=enc(data);await Promise.all(wait);
  let js=new TextEncoder().encode(JSON.stringify(tree)),z=0;if(W.CompressionStream){js=await gz(js);z=1;}
  const hd=new Uint8Array(9+4*bufs.length),dv=new DataView(hd.buffer);hd[0]=z;dv.setUint32(1,js.length);dv.setUint32(5,bufs.length);bufs.forEach((b,i)=>dv.setUint32(9+4*i,b.length));
  return new Blob([hd,js,...bufs],{type:'application/octet-stream'});
}
async function unpackBytes(ab){
  const dv=new DataView(ab),z=dv.getUint8(0),nj=dv.getUint32(1),nb=dv.getUint32(5);let p=9+4*nb;
  let js=new Uint8Array(ab,p,nj);p+=nj;if(z){if(!W.DecompressionStream)throw new Error('Ton navigateur est trop ancien. Mets-le à jour ou essaie avec Chrome.');js=await gz(js,1);}
  const B=[];for(let i=0;i<nb;i++){const n=dv.getUint32(9+4*i);B.push([p,n]);p+=n;}if(p>ab.byteLength)throw new Error('Le téléchargement est incomplet. Réessaie.');
  const dec=v=>{
    if(v==null||typeof v!=='object')return v;
    if(Array.isArray(v))return v.map(dec);
    if(typeof v.$b==='number'){const [o,n]=B[v.$b],c=ab.slice(o,o+n);if(v.t==='ab')return c;if(v.t==='blob')return new Blob([c],{type:v.x||''});const T=W[v.t];return T&&T.BYTES_PER_ELEMENT?new T(c):c;}
    if(v.$m)return new Map(v.$m.map(dec));if(v.$s)return new Set(v.$s.map(dec));
    const o={};for(const k in v)if(k!=='__proto__')o[k]=dec(v[k]);return o;
  };
  return dec(JSON.parse(new TextDecoder().decode(js)));
}

/* ───────── rassembler ce qu'on partage ───────── */
const cut=(o,keys)=>{const c=Object.assign({},o);keys.forEach(k=>delete c[k]);return c;};
const boy=q=>typeof isBoycotted==='function'&&isBoycotted(q.id);
const isAnn=f=>!!f&&(f.type==='annales'||f.isAnnale);
async function projOf(id){await KNeed('pdf');const P=await W._caEngine.dbGet(id);if(!P)return null;
  const c=Object.assign({},P);['updated','links0','fin','done'].forEach(k=>delete c[k]);c.qs=(P.qs||[]).map(q=>cut(q,['fav']));return c;}
async function addCourses(d,cs){
  const ids=new Set(cs.map(c=>c.id)),pj=new Set();
  for(const c of cs){
    d.courses.push(cut(c,['fav','lien','nostat','sharedFrom','sharedBy','demo']));
    const f=typeof getFiche==='function'&&getFiche(c.id);if(f&&f.content)d.fiches.push({courseId:c.id,content:f.content});
    if(W.kcStudyHas&&await W.kcStudyHas(c.id)){
      if(c.caId){if(!pj.has(c.caId)){pj.add(c.caId);const P=await projOf(c.caId).catch(()=>null);if(P)d.projects.push(P);}}
      const r=await W.kcStudyRec(c.id).catch(()=>null);
      if(r&&!r.virt){let st=[];try{st=JSON.parse(LS('kp_k94_st_'+c.id,'[]'))||[];}catch(e){}d.studies.push(Object.assign({},r,{st}));}
    }
  }
  questions.filter(q=>ids.has(q.courseId)&&!boy(q)).forEach(q=>d.questions.push(cut(q,['fav'])));
  flashcards.filter(x=>ids.has(x.courseId)).forEach(x=>d.flashcards.push({courseId:x.courseId,term:x.term,definition:x.definition,keywords:x.keywords||[],imageQ:x.imageQ,imageA:x.imageA}));
}
const card0=c=>Object.assign(cut(c,['fav','questionId']),{questionId:null,state:'toExplain',masteryLevel:0,nextReview:null,lastReview:null});
/* → {title, d:contenu, meta:ce qui s'affiche avant d'ouvrir} */
async function gather(kind,id){
  const d={v:1,kind,folders:[],subs:[],courses:[],questions:[],fiches:[],flashcards:[],decks:[],cards:[],maps:[],projects:[],studies:[],schemas:[]};let title='';
  if(kind==='course'){
    const c=courses.find(x=>x.id===id);if(!c)throw new Error('Ce cours n’existe plus.');title=c.name;
    const f=folders.find(x=>x.id===c.folderId);if(f)d.folders.push(cut(f,['lien']));await addCourses(d,[c]);
  }else if(kind==='sub'){   /* un dossier d'une matière */
    const s=subFolders.find(x=>x.id===id),f=s&&folders.find(x=>x.id===s.folderId);if(!f)throw new Error('Ce dossier n’existe plus.');title=s.name;d.kind='subject';
    d.folders.push(Object.assign(cut(f,['lien']),{name:s.name}));const In=sfDeep(id);await addCourses(d,courses.filter(c=>In.includes(c.subFolderId)));In.slice(1).forEach(i=>{const z=cut(subFolders.find(x=>x.id===i),['lien','fav']);if(z.pa===id)delete z.pa;d.subs.push(z);});d.courses.forEach(c=>{if(c.subFolderId===id)c.subFolderId=null;});
  }else if(kind==='subject'||kind==='annale'){
    const f=folders.find(x=>x.id===id);if(!f)throw new Error('Ce dossier n’existe plus.');title=f.name;d.folders.push(cut(f,['lien','annaleGroup']));
    subFolders.filter(s=>s.folderId===id).forEach(s=>d.subs.push(cut(s,['lien'])));await addCourses(d,courses.filter(c=>c.folderId===id));
  }else if(kind==='linked'||kind==='pdf'){
    const P=await projOf(id);if(!P)throw new Error('Ce document n’existe plus.');title=P.name||P.courseName||'Cours';d.projects.push(P);
  }else if(kind==='fc'){
    const none=id==='__none__',all=[];if(!none){all.push(id);for(let i=0;i<all.length;i++)conceptFolders.forEach(f=>{if(f.parentId===all[i]&&!all.includes(f.id))all.push(f.id);});}
    if(none){title='Flashcards';d.decks.push({id,name:'Flashcards'});}else{all.forEach(x=>{const f=conceptFolders.find(y=>y.id===x);if(f)d.decks.push(cut(f,['fin','lien','sharedFrom']));});if(!d.decks.length)throw new Error('Ce paquet n’existe plus.');title=d.decks[0].name;}
    concepts.filter(c=>none?!c.folderId||!conceptFolders.some(f=>f.id===c.folderId):all.includes(c.folderId)).forEach(c=>{if(c.term||c.imageQ)d.cards.push(Object.assign(card0(c),none?{folderId:id}:{}));});
  }else if(kind==='map'){
    const m=(ls('kcu_maps',[])||[]).find(x=>x.id===id),x=ls('kcu_map_'+id,null);if(!m||!x)throw new Error('Cette carte n’existe plus.');title=m.name||'Carte mentale';d.maps.push({m:{id,name:title,n:m.n||0},d:x});
  }else if(kind==='schema'){const s=W.kcSchema&&await W.kcSchema.get(id);if(!s)throw new Error('Ce schéma n’existe plus.');title=s.name;d.schemas.push(s);}
  if(kind!=='schema'&&W.kcSchema){const C=new Set(d.courses.map(c=>c.id));if(C.size)for(const s of await W.kcSchema.ofCourses(C))d.schemas.push(s);}
  const empty=!d.questions.length&&!d.fiches.length&&!d.flashcards.length&&!d.cards.length&&!d.maps.length&&!d.projects.length&&!d.studies.length&&!d.schemas.length;
  if(empty)throw new Error('C’est vide : il n’y a rien à partager.');
  return {title:String(title||'Sans titre').slice(0,160),d};
}
const sizeB=x=>x?(x.byteLength||0):0;
const pdfBytes=d=>d.projects.reduce((t,P)=>t+sizeB(P.course)+sizeB(P.annale),0)+d.studies.reduce((t,r)=>t+sizeB(r.buf),0);
const annots=d=>d.projects.reduce((t,P)=>t+(((P.ed||{}).course||[]).length+((P.ed||{}).annale||[]).length),0)+d.studies.reduce((t,r)=>t+(r.st||[]).length,0);
function metaOf(d,prof){
  const P=d.projects[0],m={q:d.questions.length||(P&&d.kind==='linked'?(P.qs||[]).length:0),c:d.courses.length,fc:d.flashcards.length+d.cards.length,fi:d.fiches.length,pdf:d.studies.length+d.projects.reduce((n,P)=>n+(P.course?1:0)+(P.annale?1:0),0),map:d.maps.reduce((n,x)=>n+((x.d.items||[]).filter(i=>i&&i.k==='node').length),0),sc:d.schemas.length,an:annots(d)};
  Object.keys(m).forEach(k=>{if(!m[k])delete m[k];});
  if(d.courses.length>1)m.L=d.courses.slice(0,5).map(c=>String(c.name).slice(0,60));
  if(d.kind!=='course'&&d.folders[0]&&d.folders[0].name)m.f=String(d.folders[0].name).slice(0,60);else if(d.folders[0])m.f=String(d.folders[0].name).slice(0,60);
  if(prof)m.prof=prof;return m;
}
/* ma note sur ce QCM : dernière réponse de chaque question, si au moins 8 sur 10 sont faites */
function myScore(d){const L=d.questions.map(q=>diffData[q.id]).filter(x=>x&&x.attempts);if(d.questions.length<3||L.length<d.questions.length*.8)return null;return {ok:L.filter(x=>x.lastCorrect===true).length,total:L.length};}

/* ───────── ranger ce qu'on reçoit ───────── */
const nid=()=>uid();
function idb(name,store){return new Promise((res,rej)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store,{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbPut(name,store,o){const d=await idb(name,store);return new Promise((res,rej)=>{const t=d.transaction(store,'readwrite');t.objectStore(store).put(o);t.oncomplete=()=>{d.close();res();};t.onerror=t.onabort=()=>{d.close();rej(t.error||new Error('La mémoire du navigateur est pleine.'));};});}
/* déjà reçu ? → de quoi le rouvrir */
async function have(id){
  const c=courses.filter(x=>x.lien===id),f=folders.find(x=>x.lien===id),cf=conceptFolders.find(x=>x.lien===id),m=(ls('kcu_maps',[])||[]).find(x=>x.lien===id);
  let P=null;const J=recv()[id];if(J&&J.pj){try{await KNeed('pdf');P=await W._caEngine.dbGet(J.pj);}catch(e){}}
  const s=W.kcSchema&&J&&J.sc&&await W.kcSchema.get(J.sc);
  if(J&&(c.length||f||cf||m||P||s))return Object.assign({},J);return null;
}
const recv=()=>{try{return JSON.parse(LS('kp_liens_recus','{}'))||{};}catch(e){return {};}};
async function plant(card,d){
  const L=card.id,M=new Map(),mp=(o,k)=>{if(o==null)return null;if(!M.has(o))M.set(o,nid());return M.get(o);},out={kind:d.kind,at:Date.now(),t:card.title,by:nameOf(card.owner)};
  /* 1. les PDF d'abord : si la mémoire est pleine, rien n'est à moitié rangé */
  if(d.projects.length){await KNeed('pdf');for(const P of d.projects){const old=P.id;P.id=mp(old);P.lien=L;P.created=P.updated=Date.now();if(P.name==null)P.name=card.title;await W._caEngine.dbPut(P);if(!out.pj)out.pj=P.id;}try{if(W.kcAhTouch)W.kcAhTouch();}catch(e){}}
  /* 2. dossiers, cours, questions */
  const F=d.folders[0];let fold=null;
  if(F){
    const same=d.kind==='course'&&folders.find(x=>String(x.name).toLowerCase()===String(F.name).toLowerCase()&&isAnn(x)===isAnn(F));
    if(same){fold=same;M.set(F.id,same.id);}
    else{fold=Object.assign({},F,{id:mp(F.id)});if(d.kind!=='course')fold.lien=L;
      if(folders.some(x=>x.name===fold.name&&isAnn(x)===isAnn(fold)))fold.name=`${fold.name} (${out.by})`;if(fold.caId)fold.caId=mp(fold.caId);folders.push(fold);}
    out.f=fold.id;
  }
  d.subs.forEach(s=>subFolders.push(Object.assign({},s,{id:mp(s.id),folderId:mp(s.folderId)},s.pa?{pa:mp(s.pa)}:null)));
  if(d.courses.length&&!fold){fold={id:nid(),name:'Reçu par lien',color:typeof PAL!=='undefined'?PAL[0]:'#5B8DEF'};folders.push(fold);}
  const subs=new Set(d.subs.map(s=>s.id));
  d.courses.forEach(c=>{const x=Object.assign({},c,{id:mp(c.id),folderId:fold.id,subFolderId:c.subFolderId&&subs.has(c.subFolderId)?mp(c.subFolderId):null,lien:L});if(x.caId){if(M.has(x.caId))x.caId=M.get(x.caId);else delete x.caId;}courses.push(x);if(!out.c)out.c=x.id;});
  d.questions.forEach(q=>{if(!q||!Array.isArray(q.answers)||!M.has(q.courseId))return;questions.push(Object.assign({},q,{id:mp(q.id),courseId:M.get(q.courseId)}));});
  d.fiches.forEach(x=>{if(M.has(x.courseId)&&typeof saveFiche==='function')saveFiche(M.get(x.courseId),String(x.content));});
  const by=new Map();d.flashcards.forEach(x=>{const c=M.get(x.courseId);if(!c||!x.term)return;if(!by.has(c))by.set(c,[]);by.get(c).push(x);});
  by.forEach((l,c)=>{if(typeof addFlashcards==='function')addFlashcards(c,l.map(x=>{const y=Object.assign({},x);delete y.courseId;return y;}));});
  /* 3. flashcards */
  d.decks.forEach((f,i)=>{const x=Object.assign({},f,{id:mp(f.id),collapsed:false});if(x.parentId&&d.decks.some(y=>y.id===x.parentId))x.parentId=mp(x.parentId);else delete x.parentId;if(!i){x.lien=L;out.cf=x.id;if(conceptFolders.some(y=>y.name===x.name))x.name=`${x.name} (${out.by})`;}conceptFolders.push(x);});
  d.cards.forEach(c=>concepts.push(Object.assign({},c,{id:nid(),folderId:M.get(c.folderId)||out.cf,createdAt:new Date().toISOString()})));
  saveAll();
  /* 4. PDF des cours du QCM : passages reliés aux nouvelles questions */
  const rl=o=>{const r={};for(const k in o||{})if(M.has(k))r[M.get(k)]=o[k];return r;};
  for(const r of d.studies){const c=M.get(r.id);if(!c||!r.buf)continue;const st=r.st||[],o=Object.assign({},r,{id:c,links:rl(r.links),ai:rl(r.ai),at:Date.now()});delete o.st;
    if(W._kstDebug)await W._kstDebug.savePdf(c,o.name||'cours.pdf',o.buf,{segs:o.segs,pages:o.pages,quiet:1});await idbPut('kineplus-study','pdfs',o);if(st.length)SS('kp_k94_st_'+c,JSON.stringify(st));}
  /* 5. cartes mentales, schémas */
  if(d.maps.length){await KNeed('map');for(const x of d.maps){const id=W.KM.createBoard(String(x.m.name||card.title),x.d.items||[],{style:false});if(!id)throw new Error('La mémoire du navigateur est pleine.');
    const t=W.KM.metaOf(id);if(t){t.lien=L;W.KM.saveIndex();}const cur=ls('kcu_map_'+id,null)||{};localStorage.setItem('kcu_map_'+id,JSON.stringify(Object.assign({},x.d,{v:cur.v||4,items:cur.items||x.d.items,view:null})));if(!out.m)out.m=id;}}
  if(W.kcSchema)for(const s of d.schemas){const id=nid();await W.kcSchema.put(Object.assign({},s,{id,courseId:M.get(s.courseId)||null,lien:L,stat:null,at:Date.now()}));if(!out.sc)out.sc=id;}
  out.n=d.questions.length;
  const R=recv();R[L]=out;SS('kp_liens_recus',JSON.stringify(R));
  const pf=(card.meta||{}).prof;if(pf&&!LS('kp_prof','')&&(W.KC_PROFS||{})[pf]&&typeof W.kcSetProf==='function')try{W.kcSetProf(pf);}catch(e){}
  SS('kp_onb','1');   /* la personne est déjà en train de travailler : pas de visite guidée par-dessus */
  return out;
}
/* ouvre le contenu dans le vrai outil */
async function openIt(o){
  const go=(f,c)=>{(0,eval)('curF='+JSON.stringify(f||null)+';curC='+JSON.stringify(c||null)+';curSF=null;');};
  if(o.kind==='course'){const c=courses.find(x=>x.id===o.c);go(c&&c.folderId,o.c);openCourse(o.c);
    const qs=questions.filter(q=>q.courseId===o.c&&!isBoycotted(q.id)),st=qs.some(q=>diffData[q.id]&&diffData[q.id].attempts);
    /* première ouverture d'un petit QCM : on commence tout de suite ; sinon la fenêtre habituelle */
    if(!qs.length)return;if(st||qs.length>40){setTimeout(()=>startCourse(),250);return;}
    setTimeout(()=>{try{(0,eval)("rBack='course'");}catch(e){}launchS(W.kcOrder?W.kcOrder(qs):qs,c.name,false,false,false,false,isAnn(folders.find(f=>f.id===c.folderId)));},250);}
  else if(o.kind==='subject'){go(o.f);if(typeof openFolder==='function')openFolder(o.f);else showScreen('matiere');}
  else if(o.kind==='annale'){go(o.f);showScreen('annales-hub');W._matiereSource='annales-hub';setTimeout(()=>startMatiere(),250);}
  else if(o.kind==='linked'||o.kind==='pdf'){await KNeed('pdf');showScreen(o.kind==='pdf'?'pdf-hub':'annales-hub');W.coursAnnalesView(o.pj);}
  else if(o.kind==='fc'){if(typeof openAllFlashcards==='function')openAllFlashcards();else showScreen('all-flashcards');setTimeout(()=>afcOpenView(o.cf),80);}
  else if(o.kind==='map'){await KNeed('map');showScreen('mindmap');W.openMM(o.m);}
  else if(o.kind==='schema')W.kcSchema.play(o.sc);
}

/* ───────── écran du lien ───────── */
const nameOf=p=>(p&&(p.display_name||p.username))||'Quelqu’un';
const face=(p,s)=>{try{return typeof gamAvatarSVG==='function'?gamAvatarSVG(p&&p.avatar,s):'';}catch(e){return '';}};
function whatIs(m){const L=[];if(m.q)L.push(['quiz',pl(m.q,'question')]);if(m.c>1)L.push(['menu_book',pl(m.c,'cours','cours')]);if(m.pdf)L.push(['picture_as_pdf',m.pdf+' PDF']);if(m.fc)L.push(['style',pl(m.fc,'flashcard')]);if(m.fi)L.push(['article',m.fi>1?pl(m.fi,'fiche'):'1 fiche']);if(m.map)L.push(['account_tree',pl(m.map,'idée')]);if(m.sc)L.push(['image_search',pl(m.sc,'schéma')]);if(m.an)L.push(['ink_highlighter',pl(m.an,'annotation')]);return L;}
const TIPS={
  q:[['menu_book','Touche le livre en haut','pour ouvrir le cours à côté de la question'],['lightbulb','Sélectionne un mot','et touche « Expliquer » : l’IA te l’explique'],['event_repeat','Tes erreurs reviennent','au bon moment, toutes seules']],
  l:[['ads_click','Touche un passage coloré','pour voir la question d’annale qui tombe dessus'],['format_ink_highlighter','Plus c’est rouge, plus ça tombe','jaune une fois, rouge très souvent'],['lightbulb','Sélectionne un mot','et touche « Expliquer » ou « Traduire »']],
  p:[['ink_highlighter','Surligne, écris, dessine','directement sur le PDF'],['lightbulb','Sélectionne un mot','et touche « Expliquer » ou « Traduire »'],['view_module','Déplace les pages','ou combine plusieurs PDF']],
  f:[['touch_app','Touche la carte','pour voir la réponse'],['event_repeat','Dis si tu savais','la carte revient au bon moment'],['keyboard','Mode écriture et association','pour changer']],
  m:[['pan_tool','Déplace et agrandis','les idées comme tu veux'],['visibility_off','« Réviser » cache les idées','et tu les retrouves'],['palette','Change les couleurs','sans toucher à la carte de l’autre']],
  s:[['edit','Écris le nom','de chaque légende cachée'],['drag_indicator','Ou fais glisser','les étiquettes à leur place'],['add_photo_alternate','Crée les tiens','avec tes propres schémas']]};
const tipsOf=(k,m)=>{const T=TIPS[{linked:'l',pdf:'p',fc:'f',map:'m',schema:'s'}[k]||'q'];return T===TIPS.q&&!m.pdf?[['translate','Traduis une question','en un clic, dans ta langue'],...T.slice(1)]:T;};
const GO={course:'Commencer le QCM',subject:'Ouvrir la matière',annale:'Commencer l’annale',linked:'Ouvrir le cours',pdf:'Ouvrir le PDF',fc:'Voir les cartes',map:'Ouvrir la carte',schema:'Commencer'};
const inApp=/FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Messenger/i.test(navigator.userAgent);
let LAND=null;
function shell(){let o=$('kln');if(!o){o=D.createElement('div');o.id='kln';o.className='kln';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Contenu partagé');D.body.appendChild(o);D.documentElement.classList.add('kln-on');}return o;}
function leave(){const o=$('kln');if(o)o.remove();D.documentElement.classList.remove('kln-on');W._kcLien=0;try{const u=new URL(location.href);u.searchParams.delete('l');history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(e){}}
async function land(id){
  W._kcLien=1;const o=shell();
  o.innerHTML='<div class="kln-c"><div class="lb-loading"><div class="house-spinner"></div></div></div>';
  let c;try{c=await rpc('lien_get',{p_id:id,p_open:!recv()[id]});}
  catch(e){o.innerHTML=`<div class="kln-c kln-ko">${ic('link_off')}<h1>${e.code?'Ce lien ne marche plus':'Impossible d’ouvrir ce lien'}</h1><p>${esc(e.message)}</p><div class="kln-b">${e.code?'':'<button type="button" class="btn btn-g" data-kln="again">Réessayer</button>'}<button type="button" class="btn btn-p" data-kln="home">Aller sur City Work</button></div></div>`;o.onclick=ev=>{const b=ev.target.closest('[data-kln]');if(!b)return;if(b.dataset.kln==='again')land(id);else leave();};return;}
  const m=c.meta||{},old=await have(id).catch(()=>null);LAND={c,old,res:null};
  const w=whatIs(m),who=nameOf(c.owner);
  o.innerHTML=`<div class="kln-c"><div class="kln-w"><span class="kln-av">${face(c.owner,56)}</span><p><b translate="no">${esc(who)}</b> ${c.mine?'(toi) partage':'t’envoie'}</p></div>
    <h1 translate="no">${esc(c.title)}</h1><p class="kln-k">${ic(KN[c.kind][1])}${KN[c.kind][0]}${m.f&&c.kind!=='subject'&&c.kind!=='annale'&&m.f!==c.title?` · <span translate="no">${esc(m.f)}</span>`:''}</p>
    <ul class="kln-l">${w.map(x=>`<li>${ic(x[0])}${x[1]}</li>`).join('')}</ul>
    ${m.L?`<p class="kln-s" translate="no">${m.L.map(esc).join(' · ')}${m.c>m.L.length?' …':''}</p>`:''}
    <div class="kln-z"><button type="button" class="btn btn-p kln-go" data-kln="go">${old?'Reprendre':'Ouvrir'}</button><p class="kln-n">${old?'Tu l’as déjà reçu : tes réponses sont gardées.':`Gratuit et sans compte${c.size>3e6?' · '+mo(c.size)+' à télécharger':''}`}</p></div>
    ${inApp?`<div class="kln-hint">${ic('open_in_browser')}<span>Tu es dans une autre appli. Pour garder tes réponses, ouvre ce lien dans Safari ou Chrome.</span><button type="button" class="btn btn-g btn-sm" data-kln="copy">Copier le lien</button></div>`
      :innerWidth<700&&/linked|pdf|map/.test(c.kind)?`<div class="kln-hint">${ic('computer')}<span>Plus confortable sur un ordinateur.</span><button type="button" class="btn btn-g btn-sm" data-kln="copy">Copier le lien</button></div>`:''}
    <footer><span>City Work, pour réviser toutes les études</span>${c.mine?'':'<button type="button" data-kln="flag">Signaler</button>'}</footer></div>`;
  const b=o.querySelector('.kln-go');b.focus({preventScroll:true});
  o.onclick=async ev=>{const t=ev.target.closest('[data-kln]');if(!t)return;const k=t.dataset.kln;
    if(k==='copy'){copy(linkOf(id));return;}
    if(k==='flag'){flag(c);return;}
    if(k==='home'){leave();return;}
    if(k==='acc'){leave();if(typeof socialOpenAuth==='function')socialOpenAuth('signup');return;}
    if(k==='start'){const r=LAND.res;leave();await openIt(r);return;}
    if(k==='go'){if(LAND.old){const r=LAND.old;leave();await openIt(r);return;}await fetchIt(id,c);}};
}
async function fetchIt(id,c){
  const o=$('kln'),z=o.querySelector('.kln-z');
  z.innerHTML=`<div class="kln-pg" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="kln-n">Téléchargement…</p>`;
  const h=o.querySelector('.kln-hint');if(h)h.remove();
  const l=o.querySelector('.kln-l'),tp=D.createElement('div');tp.className='kln-t';tp.innerHTML=`<h2>Tu as les mêmes outils que <span translate="no">${esc(nameOf(c.owner))}</span></h2>`+tipsOf(c.kind,c.meta||{}).map(t=>`<div>${ic(t[0])}<p><b>${t[1]}</b>${t[2]}</p></div>`).join('');z.before(tp);
  const sm=o.querySelector('.kln-s');if(sm)sm.remove();
  const bar=z.querySelector('i'),pg=z.querySelector('.kln-pg'),set=p=>{bar.style.width=p+'%';pg.setAttribute('aria-valuenow',Math.round(p));};
  try{
    const parts=[];let got=0;
    for(let i=0;i<c.parts;i++){
      const r=await fetch(cfg().supabaseUrl+'/storage/v1/object/public/kp-liens/'+id+'/'+i).catch(e=>{throw err(e);});if(!r.ok)throw new Error(r.status===429||r.status===402?'Le serveur a trop de demandes en ce moment. Réessaie plus tard.':'Le fichier est introuvable.');
      if(r.body){const rd=r.body.getReader();for(;;){const {value,done}=await rd.read();if(done)break;parts.push(value);got+=value.length;set(Math.min(92,got/Math.max(1,c.size)*92));}}else parts.push(new Uint8Array(await r.arrayBuffer()));
    }
    z.querySelector('.kln-n').textContent='Rangement…';set(94);
    const d=await unpackBytes(await new Blob(parts).arrayBuffer());
    if(!d||d.v!==1||!KN[d.kind])throw new Error('Ce lien vient d’une version plus récente. Recharge la page.');
    ['folders','subs','courses','questions','fiches','flashcards','decks','cards','maps','projects','studies','schemas'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[];});
    if(d.studies.length||d.projects.length)await KNeed('pdf');
    LAND.res=await plant(c,d);set(100);
    z.innerHTML=`<button type="button" class="btn btn-p kln-go" data-kln="start">${GO[c.kind]||'Commencer'}</button><p class="kln-n">${logged()?'C’est rangé dans tes cours.':'C’est rangé sur cet appareil. Avec un <button type="button" data-kln="acc">compte gratuit</button>, tu le retrouves partout.'}</p>`;z.querySelector('.kln-go').focus({preventScroll:true});
    if(typeof renderHome==='function')try{renderHome();}catch(e){}
  }catch(e){console.warn('[lien]',e);z.innerHTML=`<p class="kln-er" role="alert">${esc(e.message||'Ça n’a pas marché.')}</p><button type="button" class="btn btn-p kln-go" data-kln="go">Réessayer</button>`;tp.remove();}
}
const FL={copyright:'Partagé sans l’accord de l’auteur',personal:'Données d’un patient ou d’une personne',offensive:'Contenu choquant',spam:'Publicité ou arnaque',wrong:'Contenu faux ou dangereux',other:'Autre raison'};
function flag(c){W.kcDlg({title:'Signaler ce lien',icon:'flag',body:`<div class="kln-fl">${Object.keys(FL).map((k,i)=>`<label><input type="radio" name="klnf" value="${k}"${i?'':' checked'}><span>${FL[k]}</span></label>`).join('')}<textarea class="fi" rows="2" maxlength="1000" placeholder="Précise si tu veux"></textarea></div>`,
  foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Signaler</button>',onOpen(b){b.classList.add('kc-dlg-small');},onOk(b){rpc('lien_report',{p_id:c.id,p_reason:b.querySelector('[name=klnf]:checked').value,p_details:b.querySelector('textarea').value.trim()}).then(()=>say('Merci, c’est signalé'),e=>say(e.message,'err'));}});}

/* ───────── notes entre amis (fin d'un QCM reçu ou envoyé) ───────── */
const whoId=()=>{let w=LS('kp_lien_moi','');if(!w){w=newId();SS('kp_lien_moi',w);}return w;};
const myName=()=>{const p=typeof socialProfile==='function'&&socialProfile();return (p&&(p.display_name||p.username))||LS('kp_firstname','')||LS('kp_lien_nom','');};
const board=(L,mine)=>`<ol class="kln-bd">${L.slice(0,8).map((s,i)=>`<li class="${s.owner?'ow':''}"><em>${i+1}</em><b translate="no">${esc(s.name)}</b><span>${s.ok}/${s.total}</span><strong>${Math.round(s.ok/s.total*100)} %</strong>${mine&&s.who?`<button type="button" data-klsd="${esc(s.who)}" title="Enlever" aria-label="Enlever ${esc(s.name)}">${ic('close')}</button>`:''}</li>`).join('')}</ol>`;
let LINKS=null;   /* mes liens : pour que l'auteur ait aussi le classement à la fin de son QCM */
function sentOf(cs){const S=(()=>{try{return JSON.parse(LS('kp_liens_faits','{}'))||{};}catch(e){return {};}})();for(const id in S){const x=S[id];if(x.exp<Date.now())continue;if(x.k==='course'&&cs.size===1&&cs.has(x.id))return id;if((x.k==='annale'||x.k==='subject')){const F=new Set(courses.filter(c=>c.folderId===x.id).map(c=>c.id));if([...cs].every(c=>F.has(c)))return id;}}return null;}
async function after(s){
  const qs=s.qs.filter(Boolean),cs=new Set(qs.map(q=>q.courseId));if(!cs.size||!qs.length)return;
  const L=new Set([...cs].map(c=>(courses.find(x=>x.id===c)||{}).lien||'')),got=L.size===1&&[...L][0]||null,id=got||sentOf(cs);if(!id)return;
  const R=recv()[id],tot=got?(R&&R.n)||questions.filter(q=>cs.has(q.courseId)).length:questions.filter(q=>cs.has(q.courseId)).length,ok=s.correct,n=qs.length,full=n>=Math.min(20,Math.ceil(tot*.8));
  const host=$('screen-results');if(!host)return;const old=$('kln-res');if(old)old.remove();
  const el=D.createElement('section');el.id='kln-res';el.className='kln-res';
  const at=host.querySelector('.kr-hero-card');
  el.innerHTML='<div class="lb-loading"><div class="house-spinner"></div></div>';
  if(at)at.after(el);else host.appendChild(el);
  let B;try{B=await rpc('lien_scores',{p_id:id});}catch(e){el.remove();return;}
  const by=got&&R?R.by:'',nm=myName(),draw=(B,done)=>{el.innerHTML=`<header>${ic('leaderboard')}<h3>${by?`Classement de <span translate="no">${esc(by)}</span>`:'Classement de ton lien'}</h3></header>
    ${B.length?board(B):'<p class="kln-p">Personne n’a encore mis sa note. Sois le premier.</p>'}
    ${done?'':full?`<form class="kln-sf"><label for="kln-nm">Ajouter ma note, <b>${ok}/${n}</b></label><input class="fi" id="kln-nm" maxlength="24" autocomplete="given-name" placeholder="Ton prénom" value="${esc(nm)}" required><button class="btn btn-p" type="submit">Ajouter</button></form>`:`<p class="kln-p">Fais au moins ${Math.min(20,Math.ceil(tot*.8))} questions d’un coup pour entrer dans le classement.</p>`}
    ${got&&!logged()?`<p class="kln-p kln-ac">${ic('cloud_done')}<span>Sans compte, ta progression reste sur cet appareil.</span><button type="button" class="btn btn-g btn-sm" data-klna>Créer un compte gratuit</button></p>`:''}`;};
  draw(B);
  el.onsubmit=async e=>{e.preventDefault();const b=el.querySelector('[type=submit]'),v=el.querySelector('#kln-nm').value.trim();if(!v)return;b.disabled=true;SS('kp_lien_nom',v);
    try{draw(await rpc('lien_score',{p_id:id,p_who:whoId(),p_name:v,p_ok:ok,p_total:n}),1);say('Ta note est dans le classement');}catch(x){say(x.message,'err');b.disabled=false;}};
  el.onclick=e=>{if(e.target.closest('[data-klna]')&&typeof socialOpenAuth==='function')socialOpenAuth('signup');};
}
function hookEnd(){
  if(typeof W.endSession!=='function'||W.endSession._kln)return;const f=W.endSession;
  W.endSession=function(){let s=null;try{if(session&&session.qs&&!session.career)s={qs:session.qs.slice(),correct:session.correct};}catch(e){}const r=f.apply(this,arguments);const o=$('kln-res');if(o)o.remove();if(s)setTimeout(()=>after(s).catch(()=>{}),350);return r;};
  W.endSession._kln=1;
}

/* ───────── créer un lien ───────── */
async function copy(t,q){try{await navigator.clipboard.writeText(t);say(q?'Lien prêt et copié':'Lien copié');return true;}catch(e){if(q)return false;const a=D.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';D.body.appendChild(a);a.select();let k=false;try{k=D.execCommand('copy');}catch(x){}a.remove();say(k?'Lien copié':'Copie le lien à la main',k?'ok':'info');return k;}}
async function needLogin(){
  try{if(typeof socialInit==='function')await socialInit();}catch(e){}
  if(logged())return true;
  if(await kcConfirm('Il faut un compte pour créer un lien ? Il est gratuit. Ceux qui ouvrent ton lien n’en ont pas besoin.',{ok:'Me connecter ou créer un compte',icon:'link',danger:false})&&typeof socialOpenAuth==='function')socialOpenAuth('signup');
  return false;
}
async function send(X,o,prog){
  const d=X.d,c=Object.assign({},d);
  if(!o.pdf){c.studies=[];if(d.kind!=='linked'&&d.kind!=='pdf'){c.projects=[];c.courses=d.courses.map(x=>cut(x,['caId']));c.folders=d.folders.map(f=>cut(f,['caId','caKey']));}}
  if(!o.ann){c.projects=c.projects.map(P=>Object.assign({},P,{ed:{course:[],annale:[]}}));c.studies=c.studies.map(r=>Object.assign({},r,{st:[]}));}
  prog(4,'Préparation…');const blob=await pack(c);
  if(blob.size>MAX)throw err({message:'lien_too_big'});
  const id=newId(),n=Math.ceil(blob.size/PART),sb=W.kcSb();
  await rpc('lien_create',{p_id:id,p_kind:d.kind,p_title:X.title,p_meta:metaOf(c,LS('kp_prof','').replace(/"/g,'')),p_size:blob.size,p_days:o.days});
  try{
    for(let i=0;i<n;i++){prog(8+i/n*84,n>1?`Envoi ${i+1} sur ${n}…`:'Envoi…');
      const {error}=await sb.storage.from('kp-liens').upload(id+'/'+i,blob.slice(i*PART,(i+1)*PART,'application/octet-stream'),{contentType:'application/octet-stream',cacheControl:'3600',upsert:false});if(error)throw err(error);}
    prog(95,'Presque fini…');const card=await rpc('lien_ready',{p_id:id,p_parts:n});
    if(o.score)await rpc('lien_score',{p_id:id,p_who:whoId(),p_name:(myName()||'Moi').slice(0,24),p_ok:o.score.ok,p_total:o.score.total}).catch(()=>{});
    let S={};try{S=JSON.parse(LS('kp_liens_faits','{}'))||{};}catch(e){}S[id]={k:d.kind,id:o.id,exp:Date.parse(card.expires_at)};SS('kp_liens_faits',JSON.stringify(S));
    return card;
  }catch(e){kill(id,n).catch(()=>{});throw e;}
}
async function kill(id,n){const B=W.kcSb().storage.from('kp-liens');await B.remove(Array.from({length:Math.max(1,n)},(_,i)=>id+'/'+i));await rpc('lien_delete',{p_id:id});let S={};try{S=JSON.parse(LS('kp_liens_faits','{}'))||{};}catch(e){}delete S[id];SS('kp_liens_faits',JSON.stringify(S));}
let QRP=null;
function qr(t){if(!QRP)QRP=new Promise((res,rej)=>{const s=D.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';s.onload=()=>res(W.qrcode);s.onerror=()=>{QRP=null;rej(new Error('Pas de connexion Internet.'));};D.head.appendChild(s);});
  return QRP.then(Q=>{const q=Q(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:6,margin:12,scalable:true});});}
function shareRow(url,title){return `<div class="kln-u"><input class="fi" readonly value="${esc(url)}" aria-label="Lien" onfocus="this.select()"><button type="button" class="btn btn-p" data-klc>${ic('content_copy')}Copier</button></div>
  <div class="kln-sh">${navigator.share?`<button type="button" class="btn btn-g" data-klsh>${ic('ios_share')}Partager…</button>`:''}<a class="btn btn-g" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(title+' '+url)}">${ic('chat')}WhatsApp</a><a class="btn btn-g" href="mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}">${ic('mail')}E-mail</a><button type="button" class="btn btn-g" data-klq>${ic('qr_code_2')}QR code</button></div><div class="kln-qr" hidden></div>`;}
function shareClicks(box,url,title){box.addEventListener('click',async e=>{
  if(e.target.closest('[data-klc]'))copy(url);
  else if(e.target.closest('[data-klsh]'))navigator.share({title:'City Work',text:title,url}).catch(()=>{});
  else if(e.target.closest('[data-klq]')){const q=box.querySelector('.kln-qr');if(!q.hidden){q.hidden=true;return;}q.hidden=false;q.innerHTML='<div class="house-spinner"></div>';try{q.innerHTML=await qr(url)+'<p>À montrer en classe : les autres le scannent avec leur téléphone.</p>';}catch(x){q.textContent=x.message;}}});}
W.kcLienShare=async function(o){
  if(!o||!o.kind){pick();return;}
  if(!await needLogin())return;
  let X;W.kcDlg({title:'Partager par lien',icon:'link',body:'<div class="lb-loading"><div class="house-spinner"></div></div>',foot:'<button class="btn btn-g" data-x>Fermer</button>',onOpen(b){b.classList.add('kln-dlg');}});
  const bg=[...D.querySelectorAll('.kln-dlg')].pop();if(!bg)return;const body=bg.querySelector('.kc-dlg-b'),foot=bg.querySelector('.kc-dlg-f');
  try{X=await gather(o.kind,o.id);}catch(e){body.innerHTML=`<p class="kln-er">${esc(e.message)}</p>`;return;}
  const pb=pdfBytes(X.d),an=annots(X.d),fix=o.kind==='linked'||o.kind==='pdf',sc=myScore(X.d),w=whatIs(metaOf(X.d));
  body.innerHTML=`<div class="kln-sum"><span class="k178-sq">${ic(KN[X.d.kind][1])}</span><div><b translate="no">${esc(X.title)}</b><small>${w.map(x=>x[1]).join(' · ')}</small></div></div>
    <p class="kln-p">La personne qui ouvre le lien voit la même chose que toi, avec les mêmes outils, sans créer de compte. Tes réponses et tes statistiques ne partent pas.</p>
    <div class="kln-o">
      ${pb&&!fix?`<label><input type="checkbox" name="pdf" checked><span>Avec le PDF du cours <small>${mo(pb)}</small></span></label>`:''}
      ${an?`<label><input type="checkbox" name="ann" checked><span>Avec mes surlignages, notes et images <small>${an}</small></span></label>`:''}
      ${sc?`<label><input type="checkbox" name="sc" checked><span>Mettre ma note dans le classement <small>${sc.ok}/${sc.total}</small></span></label>`:''}
      <label class="kln-dy"><span>Le lien marche pendant</span><select class="fi" name="days"><option value="7">7 jours</option><option value="30">30 jours</option><option value="90" selected>3 mois</option><option value="365">1 an</option></select></label>
    </div>
    ${pb?`<p class="kln-ri">${ic('info')}<span>Le PDF d’un prof lui appartient. Envoie-le à ta promo, pas sur un site public.</span></p>`:''}<div class="kln-zz"></div>`;
  foot.innerHTML='<button class="btn btn-g" data-klmine>Mes liens</button><button class="btn btn-p" data-klmk>Créer le lien</button>';
  const val=n=>{const i=body.querySelector(`[name=${n}]`);return i?i.checked:n==='pdf'?fix||!pb:n==='ann';};
  foot.onclick=async e=>{
    if(e.target.closest('[data-klmine]')){shut(bg);W.kcLienMine();return;}
    if(!e.target.closest('[data-klmk]'))return;const b=e.target.closest('[data-klmk]');b.disabled=true;const z=body.querySelector('.kln-zz');z.innerHTML='<div class="kln-pg"><i></i></div><p class="kln-n"></p>';
    const prog=(p,t)=>{const i=z.querySelector('i');if(i){i.style.width=p+'%';z.querySelector('.kln-n').textContent=t;}};
    try{const c=await send(X,{id:o.id,pdf:val('pdf'),ann:val('ann'),score:sc&&val('sc')?sc:null,days:+body.querySelector('[name=days]').value},prog);const url=linkOf(c.id);
      body.innerHTML=`<div class="kln-ok">${ic('check_circle')}<b>Ton lien est prêt</b><small>Il marche jusqu’au ${new Date(c.expires_at).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}. Tu peux le couper quand tu veux.</small></div>`+shareRow(url,X.title);
      shareClicks(body,url,X.title);foot.innerHTML='<button class="btn btn-g" data-klmine>Mes liens</button><button class="btn btn-p" data-klend>Terminé</button>';foot.querySelector('[data-klend]').onclick=()=>shut(bg);copy(url,1);
    }catch(x){console.warn('[lien]',x);z.innerHTML=`<p class="kln-er" role="alert">${esc(x.message)}</p>`;b.disabled=false;}
  };
};
function shut(bg){const x=bg.querySelector('.kc-dlg-x,[data-x]');if(x)x.click();else bg.remove();}
/* choisir quoi partager */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
async function items(t){
  const cnt={};questions.forEach(q=>{cnt[q.courseId]=(cnt[q.courseId]||0)+1;});const fo=id=>folders.find(f=>f.id===id);
  if(t==='course')return courses.filter(c=>!isAnn(fo(c.folderId))).map(c=>({k:'course',id:c.id,n:c.name,s:((fo(c.folderId)||{}).name||'')+' · '+pl(cnt[c.id]||0,'question')}));
  if(t==='subject')return folders.filter(f=>!isAnn(f)).map(f=>{const L=courses.filter(c=>c.folderId===f.id);return {k:'subject',id:f.id,n:f.name,s:pl(L.length,'cours','cours')+' · '+pl(L.reduce((n,c)=>n+(cnt[c.id]||0),0),'question')};});
  if(t==='annale')return folders.filter(isAnn).map(f=>({k:'annale',id:f.id,n:f.name,s:pl(courses.filter(c=>c.folderId===f.id).reduce((n,c)=>n+(cnt[c.id]||0),0),'question')}));
  if(t==='linked'){await KNeed('pdf');return (await W._caEngine.dbAll()).filter(P=>P.course).map(P=>({k:P.solo?'pdf':'linked',id:P.id,n:P.name||P.courseName,s:P.solo?'PDF · '+mo(sizeB(P.course)):`Cours + annale · ${pl((P.qs||[]).length,'question')}`}));}
  if(t==='fc')return conceptFolders.map(f=>({k:'fc',id:f.id,n:f.name,s:pl(concepts.filter(c=>c.folderId===f.id).length,'carte')}));
  if(t==='map')return (ls('kcu_maps',[])||[]).map(m=>({k:'map',id:m.id,n:m.name,s:pl(m.n||0,'idée')}));
  if(t==='schema')return W.kcSchema?(await W.kcSchema.all()).map(s=>({k:'schema',id:s.id,n:s.name,s:pl(s.L.length,'légende')})):[];
  return [];
}
const TABS=[['course','Cours et QCM'],['linked','Cours reliés et PDF'],['annale','Annales'],['subject','Matières'],['fc','Flashcards'],['map','Cartes mentales'],['schema','Schémas']];
function pick(){
  let t='course',L=[];
  W.kcDlg({title:'Partager par lien',icon:'link',body:`<div class="kln-tb" role="tablist">${TABS.map(x=>`<button type="button" role="tab" data-klt="${x[0]}">${x[1]}</button>`).join('')}</div><input class="fi kln-q" type="search" placeholder="Chercher" aria-label="Chercher"><div class="kln-pk"></div>`,foot:'<button class="btn btn-g" data-klmine>Mes liens</button><button class="btn btn-g" data-x>Fermer</button>',
    onOpen(bg){bg.classList.add('kln-dlg');const bx=bg.querySelector('.kln-pk'),q=bg.querySelector('.kln-q');
      const draw=()=>{const v=norm(q.value),R=L.filter(x=>!v||norm(x.n+' '+x.s).includes(v));bx.innerHTML=R.length?R.slice(0,150).map(x=>`<button type="button" data-klp="${esc(x.k)}|${esc(x.id)}">${ic(KN[x.k][1])}<span><b translate="no">${esc(x.n)}</b><small>${esc(x.s)}</small></span>${ic('chevron_right')}</button>`).join(''):'<p class="kln-p">Rien ici.</p>';};
      const load=async k=>{t=k;bg.querySelectorAll('[data-klt]').forEach(b=>{b.classList.toggle('on',b.dataset.klt===k);b.setAttribute('aria-selected',b.dataset.klt===k);});bx.innerHTML='<div class="lb-loading"><div class="house-spinner"></div></div>';let r=[];try{r=await items(k);}catch(e){}if(t!==k)return;L=r;draw();};
      q.oninput=draw;load(t);
      bg.addEventListener('click',e=>{const a=e.target.closest('[data-klt]'),p=e.target.closest('[data-klp]');if(a)load(a.dataset.klt);else if(p){const [k,...i]=p.dataset.klp.split('|');shut(bg);W.kcLienShare({kind:k,id:i.join('|')});}else if(e.target.closest('[data-klmine]')){shut(bg);W.kcLienMine();}});}});
}
/* mes liens */
W.kcLienMine=async function(){
  if(!await needLogin())return;
  W.kcDlg({title:'Mes liens',icon:'link',body:'<div class="kln-my"><div class="lb-loading"><div class="house-spinner"></div></div></div>',foot:'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-klnew>Nouveau lien</button>',
    async onOpen(bg){bg.classList.add('kln-dlg');const bx=bg.querySelector('.kln-my');
      const draw=async()=>{try{LINKS=await rpc('lien_mine');}catch(e){bx.innerHTML=`<p class="kln-er">${esc(e.message)}</p>`;return;}
        /* les liens expirés libèrent leur place tout seuls */
        for(const l of LINKS.filter(l=>Date.parse(l.expires_at)<Date.now()-7*864e5||(!l.ready&&Date.parse(l.created_at)<Date.now()-36e5)))kill(l.id,l.parts||3).catch(()=>{});
        bx.innerHTML=LINKS.length?LINKS.map(l=>{const dead=Date.parse(l.expires_at)<Date.now();return `<article data-id="${esc(l.id)}" class="${dead||l.blocked?'off':''}"><div class="kln-mh">${ic((KN[l.kind]||KN.course)[1])}<div><b translate="no">${esc(l.title)}</b><small>${l.blocked?'Coupé après un signalement':dead?'Expiré':!l.ready?'Envoi non terminé':`${l.opens?pl(l.opens,'ouverture'):'Pas encore ouvert'} · jusqu’au ${new Date(l.expires_at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${mo(l.size)}`}</small></div>
          ${dead||l.blocked||!l.ready?'':`<button type="button" class="btn btn-g btn-sm" data-klact="copy">${ic('content_copy')}Copier</button>`}${l.scores?`<button type="button" class="btn btn-g btn-sm" data-klact="sc">${ic('leaderboard')}${pl(l.scores,'note')}</button>`:''}<button type="button" class="kln-x" data-klact="cut" title="Couper ce lien" aria-label="Couper ce lien">${ic('link_off')}</button></div><div class="kln-ms" hidden></div></article>`;}).join(''):'<p class="kln-p">Tu n’as pas encore de lien. Partage un QCM : tu verras ici combien de fois il a été ouvert.</p>';};
      draw();
      bg.addEventListener('click',async e=>{if(e.target.closest('[data-klnew]')){shut(bg);pick();return;}
        const a=e.target.closest('article');if(!a)return;const id=a.dataset.id,l=LINKS.find(x=>x.id===id),b=e.target.closest('[data-klact]'),dl=e.target.closest('[data-klsd]'),ms=a.querySelector('.kln-ms');
        if(dl){try{await rpc('lien_score_del',{p_id:id,p_who:dl.dataset.klsd});ms.innerHTML=board(await rpc('lien_scores',{p_id:id}),1);}catch(x){say(x.message,'err');}return;}
        if(!b)return;const k=b.dataset.klact;
        if(k==='copy')copy(linkOf(id));
        else if(k==='sc'){ms.hidden=!ms.hidden;if(!ms.hidden)try{ms.innerHTML=board(await rpc('lien_scores',{p_id:id}),1);}catch(x){ms.textContent=x.message;}}
        else if(k==='cut'&&await kcConfirm(`Couper le lien « ${l.title} » ? Il ne marchera plus. Ceux qui l’ont déjà ouvert gardent leur copie.`,{ok:'Couper le lien',danger:true,icon:'link_off'})){try{await kill(id,l.parts||3);say('Lien coupé');}catch(x){say(x.message,'err');}W.kcLienMine();}});}});
};
/* effacer tous mes fichiers de liens (Supprimer mon compte) */
W.kcLienWipe=async()=>{if(!logged())return;let L=[];try{L=await rpc('lien_mine');}catch(e){return;}for(const l of L)try{await kill(l.id,l.parts||3);}catch(e){}};

/* ───────── entrées : « Partager par lien » dans les menus ⋯ ───────── */
const item=(kind,id)=>['link','Partager par lien',()=>W.kcLienShare({kind,id})];
W.kcLienItem=item;
W._kcLienT={pack,unpackBytes,gather,plant,openIt,land,metaOf,recv,send,after};

/* ───────── démarrage ───────── */
/* v216 : ?duel=CODE → le duel en direct d'un ami (kc-duel.js), une fois connecté */
{const C=new URLSearchParams(location.search).get('duel');if(C&&/^[A-Za-z0-9]{6}$/.test(C)){try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}let n=0;const t=setInterval(()=>{if(++n>600){clearInterval(t);return;}if(!(window.kcHasAccount&&window.kcHasAccount())||!window.kcDuelJoin)return;clearInterval(t);window.kcDuelJoin(C);},500);}}
const Q=new URLSearchParams(location.search).get('l');
if(Q&&/^[A-Za-z0-9_-]{20,40}$/.test(Q))land(Q);
/* v212 : ?promo=<annale de la promo> (kc-promo.js) */
{const P=new URLSearchParams(location.search).get('promo');if(P&&/^[0-9a-f-]{36}$/i.test(P)){try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}let n=0;const t=setInterval(()=>{if(!(W.kcPromo&&typeof showScreen==='function')&&n++<40)return;if(W.kcSbUser&&!W.kcSbUser()&&n++<12)return;clearInterval(t);if(W.kcPromo)W.kcPromo(P);},250);}}
hookEnd();setTimeout(hookEnd,1500);
})();
