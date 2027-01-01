/* kc-sync.js — v124 (9 déc. 2026) : MÊMES DONNÉES SUR TOUS LES APPAREILS
   Quand on est connecté à son compte, tout ce que l'appli range sur l'appareil est aussi rangé dans le compte
   (Supabase : table kp_sync + espace de fichiers privé « kp-sync », voir supabase/sync.sql) :
   - les clés de localStorage (questions, dossiers, réglages, XP, ville…), sauf jetons et cache ;
   - les bases IndexedDB des PDF : Cours ↔ Annales / Mes PDF, PDF des cours du QCM, enregistrements audio.
   Envoi : chaque modification marque la donnée « à envoyer » (kp_sync_dirty), envoyée ≈ 6 s plus tard.
   Réception : à l'ouverture, au retour sur l'onglet et toutes les 90 s (si on ne fait rien), seulement ce qui a changé.
   Une donnée reçue d'un autre appareil remplace celle d'ici ; la page se recharge alors (sauf pendant un QCM).
   Gros contenus (≥ 60 000 caractères) : compressés dans l'espace de fichiers ; PDF découpés en morceaux de 20 Mo,
   rangés par empreinte (le même PDF n'est envoyé qu'une fois). Voir docs/stockage.md § v124. */
(function(){
'use strict';
const D=document,W=window;let LS;try{LS=W.localStorage;}catch(e){return;}
const SP=Storage.prototype,OS=W.IDBObjectStore&&IDBObjectStore.prototype;
const TABLE='kp_sync',BUCKET='kp-sync',INLINE=60000,CHUNK=20*1024*1024;
const SKIP=/^(sp_|sb-|kineplus-auth|kp_sync_|kc_lang|__|lswt-|kp_k121_hint|kcu_resume_tmp|kp_safe|kp_broken_|kp_k177_hint|kp_mes|kp_music_tt|kp_hl|kp_pdf_bk|kp_mic$|kp_sp_likes$)|_m$/;
const QUIET=/^(kp_music(_l|_pl)?|kp_quote)$/;   /* réécrites à chaque ouverture (heure dedans) : reçues sans recharger la page */
const SDB={'kineplus-cours-annales':{v:1,s:'projets'},'kineplus-study':{v:1,s:'pdfs'},'kineplus_audio':{v:1,s:'blobs'},'kine-sujets':{v:1,s:'sujets'},'kine-schemas':{v:1,s:'schemas'},'kine-notes':{v:1,s:'notes'}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof W.showNotif==='function')W.showNotif(m,t||'ok');};

/* ── petites mémoires de la synchro (jamais synchronisées elles-mêmes) ── */
const _set=SP.setItem,_rem=SP.removeItem;
const rd=(k,d)=>{try{const v=SP.getItem.call(LS,k);return v?JSON.parse(v):d;}catch(e){return d;}};
const wr=(k,v)=>{try{_set.call(LS,k,JSON.stringify(v));}catch(e){}};
let DEV=null;try{DEV=SP.getItem.call(LS,'kp_sync_dev');}catch(e){}
if(!DEV){DEV='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);try{_set.call(LS,'kp_sync_dev',DEV);}catch(e){}}
let M=rd('kp_sync_meta',null);           /* {uid,cur,seen:{k:date},sh:{k:sha},rec:{k:{chemin:{sha,fp}}},fp:{k:{champ:{h,p}}},kp:{k:chemin},last,at} */
let DIRTY=rd('kp_sync_dirty',{});
let BINS=new Set(rd('kp_sync_bins',[]));
const fresh=uid=>({uid,cur:'1970-01-01T00:00:00Z',seen:{},sh:{},rec:{},fp:{},kp:{},last:0,at:Date.now()});
let mT=null,dT=null;
W.addEventListener('storage',e=>{if(e.key!=='kp_sync_dirty'||!e.newValue)return;try{const o=JSON.parse(e.newValue);let n=0;for(const k in o)if(!DIRTY[k]&&!(CLR[k]>=o[k])){DIRTY[k]=o[k];n=1;}if(n)schedule(9000);}catch(x){}});   /* v204 */
function saveMeta(){clearTimeout(mT);mT=setTimeout(()=>wr('kp_sync_meta',M),300);}
function saveDirty(){clearTimeout(dT);dT=setTimeout(()=>wr('kp_sync_dirty',DIRTY),200);}
function saveBins(){wr('kp_sync_bins',[...BINS].slice(-3000));}
const linked=()=>!!(M&&M.uid);
let freeze=false,applying=false;
/* v137 : compteurs (objectif du jour, stats, jours, semaines) FUSIONNÉS entre appareils au lieu d'être écrasés.
   Avant : à l'ouverture, un appareil remettait son « objectif du jour » à 0 (nouveau jour pour lui) et l'ENVOYAIT
   avant d'avoir reçu les données de l'autre appareil → 110 questions sur le Mac, 0/30 sur le PC.
   Maintenant : on reçoit d'abord, puis on envoie ; les compteurs gardent le plus grand des deux. */
const mx=(a,b)=>Math.max(+a||0,+b||0);
const dOf=s=>{const t=Date.parse(s||'');return isNaN(t)?0:t;};
function mArr(a,b){if(!Array.isArray(a))return Array.isArray(b)?b.slice():a;if(!Array.isArray(b))return a.slice();const n=Math.max(a.length,b.length),o=[];for(let i=0;i<n;i++)o.push(typeof a[i]==='number'||typeof b[i]==='number'?mx(a[i],b[i]):(a[i]!==undefined?a[i]:b[i]));return o;}
function mStats(a,b){
  const o=Object.assign({},b,a);
  for(const k of Object.keys(o)){if(typeof a[k]==='number'&&typeof b[k]==='number')o[k]=mx(a[k],b[k]);else if(Array.isArray(a[k])||Array.isArray(b[k]))o[k]=mArr(a[k],b[k]);}
  const ta=dOf(a.todayDate),tb=dOf(b.todayDate);
  if(ta===tb){o.todayQ=mx(a.todayQ,b.todayQ);o.todaySecs=mx(a.todaySecs,b.todaySecs);}
  else{const w=ta>tb?a:b;o.todayDate=w.todayDate;o.todayQ=+w.todayQ||0;o.todaySecs=+w.todaySecs||0;}
  if(dOf(b.lastDate)>dOf(a.lastDate))o.lastDate=b.lastDate;
  return o;
}
function mMap(a,b){const o=Object.assign({},b,a);for(const k of Object.keys(o)){if(typeof a[k]==='number'&&typeof b[k]==='number')o[k]=k[0]==='_'?Math.min(a[k],b[k]):mx(a[k],b[k]);else if(Array.isArray(a[k])||Array.isArray(b[k]))o[k]=mArr(a[k],b[k]);}return o;}
/* v142 : carrière — l'échelon le plus haut gagne, les examens des deux appareils sont réunis, le rangement du dernier appareil utilisé est gardé */
function mCar(a,b){const o=Object.assign({},b,a);for(const p of Object.keys(o)){const x=a[p],y=b[p];if(!x||!y||typeof x!=='object'||typeof y!=='object')continue;const n=(+x.ts||0)>=(+y.ts||0)?x:y,h=new Map();(y.h||[]).concat(x.h||[]).forEach(e=>e&&h.set(e.at,e));
  o[p]=Object.assign({},n,{lv:mx(x.lv,y.lv),ok:mx(x.ok,y.ok),tot:mx(x.tot,y.tot),h:[...h.values()].sort((u,v)=>u.at-v.at).slice(-40),ts:mx(x.ts,y.ts)});}return o;}
/* v143 : détail par jour (annales, flashcards…) : le plus grand des deux, type par type */
function mKind(a,b){const o=Object.assign({},b,a);for(const k of Object.keys(o))if(a[k]&&b[k]){const x=cut(a[k],b[k],()=>'a'),y=cut(b[k],a[k],()=>'a');o[k]=mMap(x,y);}return o;}
/* v148 : questions sans réponse enlevées d'un compteur (clés « _… », négatives, voir kcFixBlank dans data.js). Un appareil qui ne l'a pas encore fait a l'ancien chiffre, trop grand : on lui enlève la même chose avant de comparer */
function cut(x,y,key){let o=x;for(const m of Object.keys(y))if(m[0]==='_'&&x[m]===undefined){if(o===x)o=Object.assign({},x);const d=key(m);o[m]=y[m];if(o[d]>0)o[d]=Math.max(0,o[d]+y[m]);}return o;}
const dayOf=m=>m.slice(m.indexOf('@')+1);
function mDaily(a,b){return mMap(cut(a,b,dayOf),cut(b,a,dayOf));}
/* v179 : sujets d'examen (kc-sujet.js). Liste : réunie, le plus récent par sujet ; réponses (une clé par sujet) : la plus récente, question par question */
function mSujI(a,b){const o=Object.assign({},a);Object.keys(b||{}).forEach(k=>{if(!o[k]||(b[k].u||0)>(o[k].u||0))o[k]=b[k];});return o;}
function mSujA(a,b){const n=(a.at||0)>=(b.at||0),A=n?a:b,B=n?b:a,q=Object.assign({},B.q),d=z=>Math.max(z.at||0,z.t||0);Object.keys(A.q||{}).forEach(k=>{const v=q[k];if(!v||d(A.q[k])>=d(v))q[k]=A.q[k];});return Object.assign({},B,A,{q});}
/* v192 : journal de « Mon année » (kc-an.js) : jour → appareil → compteurs ; pour chaque appareil, le plus rempli gagne */
function mAn(a,b){const o=Object.assign({},b,a);for(const k of Object.keys(o))if(a[k]&&b[k]){const d=Object.assign({},b[k],a[k]);for(const v of Object.keys(d))if(a[k][v]&&b[k][v])d[v]=(+a[k][v].n||0)>=(+b[k][v].n||0)?a[k][v]:b[k][v];o[k]=d;}return o;}
const SUJ=/^kcu_suj:/;
/* v203 : cartes mentales. Avant : la liste (kcu_maps) d'un appareil REMPLAÇAIT celle de l'autre, et se connecter avec un appareil
   qui n'avait que des cartes (aucun cours) les faisait disparaître. Maintenant les listes sont réunies, carte par carte.
   kcu_maps_del = cartes supprimées exprès {id: date} */
const MAPX=/^kcu_map_/,J=(k,d)=>{try{const v=LS.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const mapGone=(m,del)=>(+del[m.id]||0)>=(+m.updated||0)&&!!del[m.id];
function mMaps(a,b,mine){
  const del=J('kcu_maps_del',{})||{},L=new Map(),o=[],seen=new Set();
  (Array.isArray(a)?a:[]).forEach(m=>{if(m&&m.id)L.set(m.id,m);});
  b.forEach(m=>{if(!m||!m.id||seen.has(m.id))return;seen.add(m.id);const x=L.get(m.id);let w=m;
    if(x){const t=(+x.updated||0)-(+m.updated||0);w=x.rec&&!m.rec?m:m.rec&&!x.rec?x:t>0||(t===0&&mine)?x:m;}
    if(!mapGone(w,del))o.push(w);});
  const plus=[];L.forEach((m,id)=>{if(!seen.has(id)&&!mapGone(m,del))plus.push(m);});
  return plus.concat(o);
}
/* v204 (26 déc. 2026) : PLUS AUCUNE LISTE REMPLACÉE EN ENTIER (cours, dossiers, questions, flashcards, fiches, annales, partiels, statistiques…).
   Toute liste d'objets avec un `id` (ou `ts`) est réunie élément par élément, en comparant avec la dernière version commune (kp_sync_b_<clé> = {id: empreinte}) :
   ajouté d'un côté → gardé ; supprimé d'un côté et pas touché de l'autre → supprimé ; supprimé ici mais modifié là-bas → gardé ;
   modifié des deux côtés → le plus récent. Sans version commune (1re connexion) : on garde tout. Marche aussi pour toute nouvelle liste ajoutée au site. */
const OBJ=/^(kcu_diff|kcu_qstats|kcu_fc_spaced|kcu_fav|kcu_boycott|kcu_archived|kcu_kc|kcu_img_prog|kp_plans|kp_rp_log|kp_rp_st|kp_rp_x|kp_rp_xt|kp_pdf_kind|kp_resumes|kp_ah_done|kp_favs|kp_ann_lk|kp_exo_lv|kp_exo_h|kp_exo_cit|kp_exo_cits|kp_copies|kp_papiers|kp_palais|kcu_qhl|kp_ui)$/;
const NOLIST=/^(kcu_city$|kcu_resume$|kcu_maps$|kcu_maps_trash$|kcu_map_|kimg_)/;
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const idOf=x=>isO(x)?(x.id!=null?String(x.id):x.ts!=null?'t'+x.ts:null):null;
function kindOf(k,v){if(NOLIST.test(k)||MERGE[k]||SUJ.test(k))return '';if(Array.isArray(v)){const S=new Set();for(const x of v){const i=idOf(x);if(i==null||S.has(i))return '';S.add(i);}return 'L';}return isO(v)&&OBJ.test(k)?'O':'';}
const itemsOf=v=>Array.isArray(v)?new Map(v.map(x=>[idOf(x),x])):new Map(Object.entries(v||{}));
function hs(x){const t=JSON.stringify(x)||'';let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return ((a>>>0).toString(36)+(b>>>0).toString(36));}
const bKey=k=>'kp_sync_b_'+k;
function setBase(k,v){if(!kindOf(k,v))return;const o={};itemsOf(v).forEach((x,i)=>{o[i]=hs(x);});wr(bKey(k),o);}
const whenOf=x=>{if(!isO(x))return 0;let m=0;for(const p of ['updated','updatedAt','lastAskedAt','lastAt','at','lastReview','ts','savedAt']){const v=x[p],n=typeof v==='number'?v:typeof v==='string'?dOf(v):0;if(n>m)m=n;}return m;};
function merge3(k,L,R,B,gone){
  const a=itemsOf(L),b=itemsOf(R),o=new Map();
  a.forEach((x,i)=>{
    if(b.has(i)){const y=b.get(i),hx=hs(x),hy=hs(y);if(hx===hy||(B&&B[i]===hy)){o.set(i,x);return;}if(B&&B[i]===hx){o.set(i,y);return;}
      const d=whenOf(x)-whenOf(y);o.set(i,d>0?x:d<0?y:B?x:y);return;}
    if(!B||!(i in B)||hs(x)!==B[i])o.set(i,x);else gone.set(i,x);});
  b.forEach((y,i)=>{if(!a.has(i)&&(!B||!(i in B)||hs(y)!==B[i]))o.set(i,y);});
  if(!Array.isArray(R))return Object.fromEntries(o);
  const out=[...o.values()];if(k==='kcu_sh')out.sort((x,y)=>(x.ts||0)-(y.ts||0));return out;
}
/* un dossier supprimé ailleurs alors qu'un cours y a été ajouté ici : le dossier revient, sinon le cours serait introuvable */
const PAR=[['kcu_q','kcu_c','courseId'],['kcu_c','kcu_sf','subFolderId'],['kcu_c','kcu_f','folderId'],['kcu_sf','kcu_f','folderId'],['kcu_concepts','kcu_cfol','folderId'],['kcu_flashcards','kcu_cfol','folderId']];
function parents(G){for(const [kid,par,f] of PAR){const g=G[par];if(!g||!g.size)continue;const P=J(par,[]),K=J(kid,[]);if(!Array.isArray(P)||!Array.isArray(K))continue;
  const need=new Set();K.forEach(x=>{if(x&&g.has(String(x[f])))need.add(String(x[f]));});P.forEach(x=>need.delete(String(x.id)));if(!need.size)continue;
  need.forEach(i=>P.push(g.get(i)));putKeep(par,P);memo(par);DIRTY[par]=Date.now();saveDirty();}}
const memo=k=>{try{return !!(W.kcMemReload&&W.kcMemReload(k));}catch(e){return false;}};
const inMem=k=>!!(W.kcMemHas&&W.kcMemHas(k));
async function textOf(r){let v=r.v,p=null;if(v.startsWith('\u0001F:')){const o=JSON.parse(v.slice(3));p=o.p;v=await ungz(await down(o.p),o.z);}return {v,p};}
const safe=why=>W.kcSafe&&W.kcSafe.snap?W.kcSafe.snap(why,{force:1}):Promise.resolve(null);
function putKeep(k,v){applying=true;try{LS.setItem(k,JSON.stringify(v));}finally{applying=false;}}
function mapsLive(){try{if(W.KM&&W.KM.reindex)W.KM.reindex();}catch(e){}}
/* v214 : citations déjà passées, réunies */
function mCit(a,b){if((+a.g||0)!==(+b.g||0))return (+a.g||0)>(+b.g||0)?a:b;const n=(+a.t||0)>=(+b.t||0)?a:b,s=new Set([].concat(a.s||[],b.s||[]));return {g:+a.g||0,c:s.has(n.c)?'':n.c,t:n.t,s:[...s]};}
const MERGE={kp_quote:mCit,kcu_sujets:mSujI,kcu_s:mStats,kcu_daily:mDaily,kcu_dkind:mKind,kcu_weekly_h:mMap,kcu_career:mCar,kp_pdf_del:mMap,kcu_an:mAn,kcu_maps_del:mMap};   /* kp_pdf_del : modifications de PDF supprimées (kc-pdfsync.js), réunies */
const LIVE={kcu_s:'stats',kcu_daily:'dailyCounts',kcu_dkind:'dailyKinds',kcu_weekly_h:'weeklyHistory'};
/* met aussi à jour la variable déjà en mémoire (data.js), sinon le prochain saveAll() réécrirait l'ancienne valeur */
function live(k,o){try{const g=(0,eval)(LIVE[k]);if(g&&typeof g==='object'){for(const x of Object.keys(g))if(!(x in o))delete g[x];Object.assign(g,o);}}catch(e){}}
let liveT=0;function liveUI(){clearTimeout(liveT);liveT=setTimeout(()=>{try{const sc=D.body&&D.body.dataset.screen;if((!sc||sc==='home')&&typeof W.renderHome==='function')W.renderHome();}catch(e){}},300);}
let pulledOnce=false,acted=false;const BOOT={};
/* une seule fois : renvoyer les compteurs d'ici pour que l'autre appareil les fusionne (réparation du 0/30) */
try{if(M&&M.uid&&!SP.getItem.call(LS,'kp_sync_v137')){Object.keys(MERGE).forEach(k=>{if(M.sh)delete M.sh[k];DIRTY[k]=Date.now();});wr('kp_sync_meta',M);wr('kp_sync_dirty',DIRTY);_set.call(LS,'kp_sync_v137','1');}}catch(e){}   /* BOOT : écrit par l'appli à l'ouverture, avant toute réception et tout clic */

/* ── 1. repérer chaque modification ── */
function dirty(k){if(freeze||!linked())return;if(!pulledOnce&&!acted)BOOT[k]=1;DIRTY[k]=Date.now();saveDirty();schedule(6000);}
SP.setItem=function(k,v){
  if(this!==LS||applying||!linked())return _set.call(this,k,v);
  k=String(k);if(SKIP.test(k))return _set.call(this,k,v);
  if(freeze)return;                       /* page en train de se recharger avec les données du compte : on n'écrase rien */
  let old=null;try{old=SP.getItem.call(LS,k);}catch(e){}
  const r=_set.call(this,k,v);
  if(old!==String(v))dirty(k);
  return r;
};
SP.removeItem=function(k){
  if(this!==LS||applying||!linked())return _rem.call(this,k);
  k=String(k);if(SKIP.test(k))return _rem.call(this,k);
  if(freeze)return;
  let had=false;try{had=SP.getItem.call(LS,k)!=null;}catch(e){}
  const r=_rem.call(this,k);if(had)dirty(k);return r;
};
const idbName=(db,st,key)=>'idb|'+db+'|'+st+'|'+JSON.stringify(key);
function idbParse(k){const a=k.indexOf('|'),b=k.indexOf('|',a+1),c=k.indexOf('|',b+1);return {db:k.slice(a+1,b),st:k.slice(b+1,c),key:JSON.parse(k.slice(c+1))};}
let _put=null,_add=null,_del=null;
if(OS){
  _put=OS.put;_add=OS.add;_del=OS.delete;
  const hook=(store,val,key)=>{
    if(!linked())return;
    try{const db=store.transaction.db.name,S=SDB[db];if(!S||store.name!==S.s)return;
      let k=key;if(k===undefined&&typeof store.keyPath==='string'&&val)k=val[store.keyPath];
      if(k==null||(typeof k==='object'&&!Array.isArray(k)))return;
      const n=idbName(db,store.name,k);store.transaction.addEventListener('complete',()=>dirty(n));}catch(e){}
  };
  OS.put=function(v,k){const r=_put.apply(this,arguments);hook(this,v,k);return r;};
  OS.add=function(v,k){const r=_add.apply(this,arguments);hook(this,v,k);return r;};
  OS.delete=function(k){const r=_del.apply(this,arguments);hook(this,null,k);return r;};
}

/* ── outils ── */
const sb=()=>(typeof W.kcSb==='function'?W.kcSb():null);
const me=()=>(typeof W.kcSbUser==='function'?W.kcSbUser():null);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const sha=async buf=>hex(await crypto.subtle.digest('SHA-256',buf));
const shaT=s=>sha(new TextEncoder().encode(s));
async function fpOf(buf){const u=new Uint8Array(buf),n=u.length;if(n<=262144)return n+':'+(await sha(u)).slice(0,16);
  const s=new Uint8Array(196608);s.set(u.subarray(0,65536),0);s.set(u.subarray((n>>1)-32768,(n>>1)+32768),65536);s.set(u.subarray(n-65536),131072);return n+':'+(await sha(s)).slice(0,16);}
async function gz(str){if(!W.CompressionStream)return {b:new Blob([str],{type:'text/plain'}),z:0};
  return {b:await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).blob(),z:1};}
async function ungz(blob,z){if(!z)return blob.text();
  if(!W.DecompressionStream){const F=await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/+esm');return new TextDecoder().decode(F.gunzipSync(new Uint8Array(await blob.arrayBuffer())));}   /* v231 : iPhone avant iOS 16.4 */
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();}
const isBin=v=>v instanceof ArrayBuffer||ArrayBuffer.isView(v)||(typeof Blob!=='undefined'&&v instanceof Blob);
const isPlain=v=>v&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
function open(db,create){return new Promise((res,rej)=>{const S=SDB[db];let r;try{r=create?indexedDB.open(db,S.v):indexedDB.open(db);}catch(e){rej(e);return;}
  let made=false;
  r.onupgradeneeded=()=>{if(!create&&r.oldVersion===0){made=true;try{r.transaction.abort();}catch(e){}return;}
    const d=r.result;if(!d.objectStoreNames.contains(S.s))d.createObjectStore(S.s,{keyPath:'id'});};
  r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains(S.s)){d.close();if(create){rej(new Error('base '+db+' sans magasin'));}else res(null);return;}res(d);};
  r.onerror=()=>{if(made)res(null);else rej(r.error);};r.onblocked=()=>rej(new Error('base occupée'));});}
async function idbDo(db,mode,fn,create){const d=await open(db,create);if(!d)return undefined;const S=SDB[db];
  return new Promise((res,rej)=>{const t=d.transaction(S.s,mode),s=t.objectStore(S.s);let out;const q=fn(s);if(q)q.onsuccess=()=>{out=q.result;};
    t.oncomplete=()=>{d.close();res(out);};t.onerror=t.onabort=()=>{d.close();rej(t.error||new Error('IndexedDB'));};});}
const tooBig=e=>/exceeded|too large|payload|413/i.test(String(e&&(e.message||e.error||e.statusCode)||e));
async function up(path,blob,noOver){
  const {error}=await sb().storage.from(BUCKET).upload(path,blob,{upsert:!noOver,contentType:'application/octet-stream',cacheControl:'0'});
  if(error){if(noOver&&(String(error.statusCode)==='409'||/exist|duplicate/i.test(error.message||'')))return;throw error;}
}
async function down(path){const {data,error}=await sb().storage.from(BUCKET).download(path);if(error)throw error;return data;}
async function rmPaths(L){L=L.filter(Boolean);if(!L.length)return;try{await sb().storage.from(BUCKET).remove(L);}catch(e){}}
const tms=t=>{if(!t)return 0;const m=String(t).replace(/(\.\d{3})\d+/,'$1').replace(' ','T');const v=Date.parse(m);return isNaN(v)?0:v;};   /* dates du serveur (microsecondes) */
const keyId=async k=>(await shaT(k)).slice(0,24);

/* ── 2. préparer une donnée pour l'envoi ── */
async function walk(v,path,R,NR,bins){
  if(isBin(v)){
    let buf,t='ab',mt='',nm='';
    if(v instanceof ArrayBuffer)buf=v;
    else if(ArrayBuffer.isView(v)){t=v.constructor.name;buf=v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength);}
    else{t='blob';mt=v.type||'';nm=v.name||'';buf=await v.arrayBuffer();}
    const fp=await fpOf(buf),o=R[path];const h=o&&o.fp===fp&&o.sha?o.sha:await sha(buf);
    NR[path]={sha:h,fp};bins.push({h,buf});
    const r={$bin:h,n:buf.byteLength,t};if(mt)r.mt=mt;if(nm)r.nm=nm;return r;
  }
  if(Array.isArray(v)){const o=new Array(v.length);for(let i=0;i<v.length;i++)o[i]=await walk(v[i],path+'/'+i,R,NR,bins);return o;}
  if(v instanceof Date)return {$date:v.toISOString()};
  if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))o[k]=await walk(v[k],path+'/'+k,R,NR,bins);return o;}
  return v;
}
async function sendBin(uid,b){
  if(BINS.has(b.h))return;const n=Math.max(1,Math.ceil(b.buf.byteLength/CHUNK));
  for(let i=0;i<n;i++){status('busy','Envoi d’un PDF ('+Math.round(b.buf.byteLength/1e6)+' Mo)'+(n>1?' · '+(i+1)+'/'+n:'')+'…');
    await up(`${uid}/b/${b.h}.${i}`,new Blob([b.buf.slice(i*CHUNK,(i+1)*CHUNK)]),true);}
  BINS.add(b.h);saveBins();
}
async function buildRow(k,uid,trash){
  if(!k.startsWith('idb|')){
    let v=null;try{v=LS.getItem(k);}catch(e){}
    if(v==null)return {k,v:null,sha:null,size:0,deleted:true,old:M.kp[k]?[M.kp[k]]:[],kp:null};
    const h=await shaT(v);if(M.sh[k]===h&&!trash)return null;
    if(v.length<INLINE)return {k,raw:v,v,sha:h,size:v.length,deleted:false,old:M.kp[k]?[M.kp[k]]:[],kp:null};
    const z=await gz(v),p=`${uid}/k/${await keyId(k)}.${h.slice(0,12)}${z.z?'.gz':'.txt'}`;
    if(M.kp[k]!==p)await up(p,z.b);
    return {k,raw:v,v:'\u0001F:'+JSON.stringify({p,z:z.z}),sha:h,size:v.length,deleted:false,old:M.kp[k]&&M.kp[k]!==p?[M.kp[k]]:[],kp:p};
  }
  const I=idbParse(k);if(!SDB[I.db])return null;
  let rec;try{rec=await idbDo(I.db,'readonly',s=>s.get(I.key));}catch(e){rec=undefined;}
  const oldF=M.fp[k]||{};
  if(rec==null)return {k,v:null,sha:null,size:0,deleted:true,old:Object.values(oldF).map(x=>x.p),fpN:{},recN:{}};
  const R=M.rec[k]||{},NR={},bins=[];
  const wrap=!isPlain(rec);const S=await walk(wrap?{$:rec}:rec,'',R,NR,bins);
  const desc={w:wrap?1:0,f:{}},fpN={};let size=0;const kid=await keyId(k);
  for(const f of Object.keys(S)){const s=JSON.stringify(S[f]);if(s===undefined)continue;size+=s.length;
    if(s.length<INLINE){desc.f[f]={i:S[f]};continue;}
    const h=(await shaT(s)).slice(0,16),o=oldF[f];let p=o&&o.h===h?o.p:null;
    if(!p){const z=await gz(s);p=`${uid}/r/${kid}/${(await keyId(f)).slice(0,10)}.${h}${z.z?'.gz':'.txt'}`;await up(p,z.b);}
    desc.f[f]={p,h,z:/\.gz$/.test(p)?1:0};fpN[f]={h,p};}
  for(const b of bins){await sendBin(uid,b);size+=b.buf.byteLength;}
  const v=JSON.stringify(desc),h=await shaT(v);
  const old=Object.keys(oldF).filter(f=>!fpN[f]||fpN[f].p!==oldF[f].p).map(f=>oldF[f].p);
  if(M.sh[k]===h&&!trash)return {skip:1,k,fpN,recN:NR};
  return {k,v,sha:h,size,deleted:false,old,fpN,recN:NR};
}

/* ── 3. envoyer ── */
let sT=null,busy=false,stopped=false;
function schedule(ms){clearTimeout(sT);sT=setTimeout(()=>run(),ms||6000);}
/* v204 : juste avant d'envoyer, on regarde si un autre appareil a changé la même donnée : si oui, on réunit d'abord */
async function catchUp(part){
  const wait=new Set(),c=sb();
  const {data,error}=await c.from(TABLE).select('k,updated_at').in('k',part);if(error)throw error;
  const late=(data||[]).filter(x=>M.seen[x.k]!==x.updated_at).map(x=>x.k);if(!late.length)return wait;
  const x=await c.from(TABLE).select('k,v,sha,size,deleted,dev,updated_at').in('k',late);if(x.error)throw x.error;
  const X=ctxNew(false,busyScreen());for(const r of x.data||[]){await rowIn(r,X);if(X.wait.has(r.k))wait.add(r.k);}
  await ctxEnd(X);if(X.changed)late0+=X.changed;return wait;
}
let late0=0,softOnce=false;const CLR={};
async function push(){
  const c=sb(),u=me();if(!c||!u||!linked()||M.uid!==u.id)return false;
  const keys=Object.keys(DIRTY).filter(k=>pulledOnce||!(BOOT[k]||(MERGE[k]&&!softOnce)));const BAD=M.bad||(M.bad={});if(!keys.length)return true;
  const big=keys.filter(k=>k.startsWith('idb|')),small=keys.filter(k=>!k.startsWith('idb|'));
  let n=0,bad=null,row=0;                /* v204 : un fichier impossible à envoyer (PDF trop gros…) ne bloque plus tout le reste ; il est retenté la fois suivante */
  for(const grp of [small,big]){
    for(let i=0;i<grp.length;i+=(grp===big?1:25)){
      let part=grp.slice(i,i+(grp===big?1:25));const built=[];
      if(grp===small){const wait=await catchUp(part);part=part.filter(k=>!wait.has(k)&&DIRTY[k]);if(!part.length)continue;}
      for(const k of part){const ts=DIRTY[k];try{const r=await buildRow(k,u.id);built.push({k,ts,r});row=0;delete BAD[k];}catch(e){console.warn('[sync] envoi',k,e);bad=bad||e;if(k.startsWith('idb|'))BAD[k]={big:tooBig(e)?1:0,at:Date.now(),nm:await docName(k)};if(++row>=3&&!tooBig(e)){i=1e9;break;}}}
      const rows=built.filter(x=>x.r&&!x.r.skip).map(x=>({user_id:u.id,k:x.k,v:x.r.v,sha:x.r.sha,size:x.r.size||0,deleted:!!x.r.deleted,dev:DEV}));
      if(rows.length){const {data,error}=await c.from(TABLE).upsert(rows,{onConflict:'user_id,k'}).select('k,updated_at');if(error)throw error;
        (data||[]).forEach(d=>{M.seen[d.k]=d.updated_at;});}
      const trash=[];
      built.forEach(({k,ts,r})=>{
        if(r){if(!r.skip){M.sh[k]=r.sha;trash.push(...(r.old||[]));}
          if(k.startsWith('idb|')){if(r.deleted){delete M.rec[k];delete M.fp[k];}else{M.rec[k]=r.recN;M.fp[k]=r.fpN;}}
          else{if(r.deleted)delete M.kp[k];else if(!r.skip)M.kp[k]=r.kp;if(r.raw!=null&&/^[\[{]/.test(r.raw))try{setBase(k,JSON.parse(r.raw));}catch(e){}}}
        if(DIRTY[k]===ts){delete DIRTY[k];CLR[k]=ts;}n++;});
      saveDirty();saveMeta();rmPaths(trash);
      if(stopped)return false;
    }
  }
  Object.keys(BAD).forEach(k=>{if(!DIRTY[k])delete BAD[k];});tellBad();
  if(bad)throw tooBig(bad)?new Error('l’espace en ligne est plein ou un fichier est trop gros, mais le reste est bien envoyé'):bad;
  return true;
}

/* ── 4. recevoir ── */
async function applyRow(r){
  const k=r.k;
  if(!k.startsWith('idb|')){
    if(r.deleted){applying=true;try{LS.removeItem(k);}finally{applying=false;}delete M.kp[k];return true;}
    let v=r.v;if(v==null)return false;
    if(v.startsWith('\u0001F:')){const o=JSON.parse(v.slice(3));v=await ungz(await down(o.p),o.z);M.kp[k]=o.p;}else delete M.kp[k];
    applying=true;try{LS.setItem(k,v);}finally{applying=false;}return true;
  }
  const I=idbParse(k);if(!SDB[I.db])return false;
  if(r.deleted){await idbDo(I.db,'readwrite',s=>_del.call(s,I.key),true);delete M.rec[k];delete M.fp[k];return true;}
  const desc=JSON.parse(r.v),S={},fpN={};
  for(const f of Object.keys(desc.f)){const x=desc.f[f];if('i' in x)S[f]=x.i;else{S[f]=JSON.parse(await ungz(await down(x.p),x.z));fpN[f]={h:x.h,p:x.p};}}
  /* le même PDF déjà présent ici (même empreinte) est gardé : rien à télécharger */
  let local;try{local=await idbDo(I.db,'readonly',s=>s.get(I.key));}catch(e){}
  const R=M.rec[k]||{},NR={};
  const at=(o,path)=>{let x=desc.w?{$:o}:o;for(const p of path.split('/').slice(1)){if(x==null)return undefined;x=x[p];}return x;};
  async function back(v,path){
    if(v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.$bin==='string'){
      let buf=null;const lv=local!=null?at(local,path):undefined;
      if(lv!=null&&isBin(lv)&&R[path]&&R[path].sha===v.$bin){buf=lv instanceof ArrayBuffer?lv:ArrayBuffer.isView(lv)?lv.buffer.slice(lv.byteOffset,lv.byteOffset+lv.byteLength):await lv.arrayBuffer();}
      if(!buf){const n=Math.max(1,Math.ceil(v.n/CHUNK)),parts=[];
        for(let i=0;i<n;i++){status('busy','Réception d’un PDF ('+Math.round(v.n/1e6)+' Mo)'+(n>1?' · '+(i+1)+'/'+n:'')+'…');parts.push(await down(`${M.uid}/b/${v.$bin}.${i}`));}
        buf=await new Blob(parts).arrayBuffer();BINS.add(v.$bin);}
      NR[path]={sha:v.$bin,fp:await fpOf(buf)};
      if(v.t==='blob')return new Blob([buf],{type:v.mt||''});
      if(v.t&&v.t!=='ab'&&typeof W[v.t]==='function')return new W[v.t](buf);
      return buf;
    }
    if(v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.$date==='string'&&Object.keys(v).length===1)return new Date(v.$date);
    if(Array.isArray(v)){const o=new Array(v.length);for(let i=0;i<v.length;i++)o[i]=await back(v[i],path+'/'+i);return o;}
    if(v&&typeof v==='object'){const o={};for(const q of Object.keys(v))o[q]=await back(v[q],path+'/'+q);return o;}
    return v;
  }
  const full=await back(S,'');const rec=desc.w?full.$:full;
  await idbDo(I.db,'readwrite',s=>_put.call(s,rec),true);
  M.rec[k]=NR;M.fp[k]=fpN;saveBins();return true;
}
/* v203 : contenu d'une carte effacé du compte sans que la carte ait été supprimée exprès (« Les données de cet appareil » choisi ailleurs) :
   elle part dans « Anciennes cartes » (60 jours) au lieu de disparaître */
function mapLeave(id,lost){
  const ix=J('kcu_maps',[]);if(!Array.isArray(ix))return;const i=ix.findIndex(m=>m&&m.id===id);if(i<0)return;
  const m=ix[i],d=J('kcu_map_'+id,null);if(d&&!mapGone(m,J('kcu_maps_del',{})||{}))lost.push({m,d,at:Date.now()});
  ix.splice(i,1);putKeep('kcu_maps',ix);DIRTY.kcu_maps=Date.now();saveDirty();mapsLive();
}
/* ── v231 : les documents (PDF, annales, sujets, sons) arrivent À PART ──
   Avant : tout arrivait à la suite, par date. Sur un téléphone, un gros PDF interrompu (écran éteint, page quittée, mémoire pleine) bloquait tout ce qui venait après :
   les matières « faites », les dossiers et les autres annales n'arrivaient jamais. Maintenant : d'abord tout le reste (quelques secondes), puis les documents
   un par un, du plus petit au plus gros, pendant qu'on se sert du site. M.want = {clé: {at, n: essais, s: poids, nm: nom}} est gardé : on reprend où on en était.
   Un document qui échoue 3 fois est mis de côté (bouton « Réessayer ») et ne bloque plus les autres. */
const wantN=()=>M&&M.want?Object.keys(M.want).length:0;
const KIND={'kineplus-cours-annales':'un PDF','kineplus-study':'le PDF d’un cours','kineplus_audio':'un enregistrement','kine-sujets':'un sujet','kine-schemas':'un schéma','kine-notes':'une note'};
function nameIn(k,v){let n='';try{const f=JSON.parse(v).f||{};n=f.name&&f.name.i||f.title&&f.title.i||f.nm&&f.nm.i||'';}catch(e){}if(!n)try{const I=idbParse(k),c=(J('kcu_c',[])||[]).find(x=>x&&x.id===I.key);n=c?c.name:KIND[I.db]||'';}catch(e){}return String(n||'un document').slice(0,60);}
async function docName(k){try{const I=idbParse(k),r=await idbDo(I.db,'readonly',s=>s.get(I.key)),c=(J('kcu_c',[])||[]).find(x=>x&&x.id===I.key);return String(r&&(r.name||r.title)||c&&c.name||KIND[I.db]||'un document').slice(0,60);}catch(e){return 'un document';}}
function want(k,r,nm){const W0=M.want||(M.want={}),o=W0[k];if(!o||o.at!==r.updated_at)W0[k]={at:r.updated_at,n:0,s:+r.size||0,nm:nm||o&&o.nm||nameIn(k,r.v)};}
/* true = document noté pour plus tard */
function later(r,X){
  const k=r.k;if(!k.startsWith('idb|'))return false;
  if(r.deleted||M.seen[k]===r.updated_at||(r.dev===DEV&&!X.all)||(r.sha&&M.sh[k]===r.sha)){if(M.want)delete M.want[k];return false;}
  if(!SDB[idbParse(k).db])return false;
  if(DIRTY[k]){if(!BOOT[k])return false;delete DIRTY[k];delete BOOT[k];saveDirty();}
  want(k,r);if(tms(r.updated_at)>tms(X.max))X.max=r.updated_at;return true;
}
let docB=false,docT=0,docHid=false,touchT=0,wake=null;
const docTouch=ms=>{clearTimeout(touchT);touchT=setTimeout(()=>{try{D.dispatchEvent(new CustomEvent('kc-docs'));if(W.kcAhTouch)W.kcAhTouch();}catch(e){}},ms);};
const netErr=e=>navigator.onLine===false||/fetch|network|Load failed|timeout|aborted/i.test(String(e&&(e.message||e.name)||e));
async function docs(){
  if(docB||stopped||setupMissing||freeze||!linked())return;const u=me();if(!u||M.uid!==u.id||!wantN())return;
  const wait=new Set(),next=()=>Object.keys(M.want).filter(k=>M.want[k].n<3&&!wait.has(k)).sort((a,b)=>M.want[a].n-M.want[b].n||M.want[a].s-M.want[b].s)[0];
  if(!next()){docUI();return;}
  docB=true;docT=Math.max(docT,wantN());let k,upd=0;
  try{if(navigator.wakeLock&&!wake&&matchMedia('(pointer:coarse)').matches)wake=await navigator.wakeLock.request('screen');}catch(e){}   /* le téléphone ne s'éteint pas pendant la réception */
  try{while((k=next())){
    if(stopped||freeze||!linked()||M.uid!==u.id)break;
    if(DIRTY[k]&&!BOOT[k]){delete M.want[k];saveMeta();continue;}            /* modifié ici entre-temps : celui d'ici gagne, comme avant */
    const I=idbParse(k),w=M.want[k];let had=false;try{had=(await idbDo(I.db,'readonly',s=>s.count(I.key)))>0;}catch(e){}
    if(had&&busyScreen()){wait.add(k);continue;}                             /* peut-être ouvert en ce moment */
    w.n++;clearTimeout(mT);wr('kp_sync_meta',M);docUI(w.nm);                 /* noté AVANT : si le téléphone ferme la page au milieu, l'essai compte */
    try{
      const {data,error}=await sb().from(TABLE).select('k,v,sha,size,deleted,dev,updated_at').in('k',[k]);if(error)throw error;
      const r=data&&data[0];if(r&&(await applyRow(r))){M.seen[k]=r.updated_at;M.sh[k]=r.sha;delete DIRTY[k];delete BOOT[k];saveDirty();if(had)upd++;}
      delete M.want[k];saveMeta();docTouch(wantN()?4000:300);
    }catch(e){console.warn('[sync] document',w.nm,e);if(netErr(e)){w.n=Math.max(0,w.n-1);saveMeta();setTimeout(docs,30000);break;}w.e=String(e&&e.message||e).slice(0,90);saveMeta();}
  }}finally{docB=false;try{if(wake){wake.release();wake=null;}}catch(e){}docUI();if(ST.s==='busy')status('ok');}
  if(upd&&D.getElementById('kst'))banner();
}
function docUI(nm){
  const n=wantN(),dead=n?Object.keys(M.want).filter(k=>M.want[k].n>=3):[];let el=D.getElementById('ksy-doc');
  if(!n){docHid=false;if(el){el.remove();notify(docT>1?`Tes ${docT} documents sont arrivés`:'Ton document est arrivé','ok');}docT=0;return;}
  if(!docB&&dead.length<n||docHid)return;
  if(!el){el=D.createElement('div');el.id='ksy-doc';el.className='ksy-ban ksy-doc';el.setAttribute('role','status');D.body.appendChild(el);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-kd]');if(!b)return;if(b.dataset.kd==='x'){docHid=true;el.remove();}else{Object.values(M.want).forEach(w=>{w.n=0;});saveMeta();docs();}});}
  const T=Math.max(docT,n);
  el.innerHTML=docB?`<span class="ms ksy-spin">sync</span><span class="ksy-dt"><b>Tes documents arrivent · ${Math.min(T,T-n+1)} sur ${T}</b><small translate="no">${esc(nm||'')}</small><i><u style="width:${Math.round((T-n)/T*100)}%"></u></i></span><button type="button" class="ksy-dx" data-kd="x" aria-label="Cacher"><span class="ms">close</span></button>`
    :`<span class="ms">sync_problem</span><span class="ksy-dt"><b>${n>1?n+' documents ne sont pas arrivés':'Un document n’est pas arrivé'}</b><small translate="no">${esc(dead.map(k=>M.want[k].nm).join(', ').slice(0,90))}</small></span><button type="button" class="btn btn-p btn-sm" data-kd="r">Réessayer</button><button type="button" class="ksy-dx" data-kd="x" aria-label="Cacher"><span class="ms">close</span></button>`;
}
/* un document d'ici que le compte n'a pas pu prendre : on le dit (une fois par jour), au lieu de le cacher dans une fenêtre */
function tellBad(){const L=Object.values(M.bad||{});if(!L.length)return;const d=new Date().toDateString();if(rd('kp_sync_bad',{}).d===d)return;wr('kp_sync_bad',{d});
  notify(`Pas encore dans ton compte : ${L.map(x=>x.nm).slice(0,3).join(', ')}${L.length>3?'…':''}${L.some(x=>x.big)?' (trop lourd ou espace en ligne plein)':''}`,'err');}
/* une fois par jour et par appareil (et avec « Synchroniser maintenant ») : on compare la liste d'ici et celle du compte.
   Jamais envoyé → envoyé ; document du compte absent d'ici → demandé. Une donnée supprimée exprès a une ligne « supprimée » : on n'y touche pas. */
async function audit(){
  const c=sb(),all=new Map();let from=0;
  for(;;){const {data,error}=await c.from(TABLE).select('k,deleted,size,updated_at').order('k',{ascending:true}).range(from,from+999);if(error)throw error;(data||[]).forEach(r=>all.set(r.k,r));if(!data||data.length<1000)break;from+=1000;}
  const ids=new Set();for(const db of Object.keys(SDB))((await idbDo(db,'readonly',s=>s.getAllKeys()))||[]).forEach(k=>ids.add(idbName(db,SDB[db].s,k)));
  let n=0;[...ids].concat(allLocalKeys()).forEach(k=>{if(!all.has(k)&&!DIRTY[k]){DIRTY[k]=Date.now();n++;}});
  all.forEach((r,k)=>{if(!k.startsWith('idb|')||r.deleted||ids.has(k)||DIRTY[k]||M.want&&M.want[k]||!SDB[idbParse(k).db])return;delete M.seen[k];delete M.sh[k];want(k,r);});
  if(n)saveDirty();M.aud=Date.now();saveMeta();return n;
}
let pulling=0;
/* soft = l'appli est occupée (QCM, lecteur…) ou vient d'être rechargée : on ne reçoit que ce qui peut se mettre à jour sans recharger la page */
const ctxNew=(all,soft)=>({all:!!all,soft:!!soft,changed:0,fail:false,max:M.cur||'1970-01-01T00:00:00Z',lost:[],gone:{},saved:false,wait:new Set()});
async function ctxEnd(X){
  if(X.lost.length){let t=J('kcu_maps_trash',[]);if(!Array.isArray(t))t=[];const add=X.lost.filter(x=>!t.some(y=>y&&y.m&&y.m.id===x.m.id));
    if(add.length)try{putKeep('kcu_maps_trash',add.concat(t).slice(0,40));DIRTY.kcu_maps_trash=Date.now();saveDirty();}catch(e){}}
  let n=0;['kcu_c','kcu_q','kcu_concepts','kcu_flashcards','kcu_fiches'].forEach(k=>{if(X.gone[k])n+=X.gone[k].size;});
  if(n>=5&&W.kcSafe&&W.kcSafe.gone)W.kcSafe.gone(n);                /* beaucoup d'éléments enlevés d'un coup par un autre appareil : on le dit */
  parents(X.gone);mapsLive();liveUI();
}
async function rowIn(r,X){
  const k=r.k,top=()=>{if(tms(r.updated_at)>tms(X.max))X.max=r.updated_at;},done=()=>{M.seen[k]=r.updated_at;M.sh[k]=r.sha;top();};
  if(M.seen[k]===r.updated_at){top();return;}
  if((r.dev===DEV&&!X.all)||(r.sha&&M.sh[k]===r.sha)){if(DIRTY[k]){if(r.sha&&M.sh[k]===r.sha)M.seen[k]=r.updated_at;return;}done();return;}
  if(k==='kcu_maps'){                     /* v203 : listes de cartes réunies, jamais remplacées */
    if(r.deleted||r.v==null){done();return;}
    let T=null,R=null;try{T=await textOf(r);}catch(e){console.warn('[sync] cartes',e);X.fail=true;return;}
    try{R=JSON.parse(T.v);}catch(e){}
    if(Array.isArray(R)){
      let lv=null;try{lv=LS.getItem(k);}catch(e){}
      const out=mMaps(J(k,[]),R,!!DIRTY[k]&&!BOOT[k]),sv=JSON.stringify(out);
      if(sv!==lv){putKeep(k,out);mapsLive();}
      if(T.p)M.kp[k]=T.p;else delete M.kp[k];delete BOOT[k];
      if(sv!==T.v)DIRTY[k]=Date.now();else delete DIRTY[k];saveDirty();done();return;
    }
  }
  const mg=MERGE[k]||(SUJ.test(k)?mSujA:null);
  if(mg&&!r.deleted&&typeof r.v==='string'){
    let R=null,T=null;try{T=await textOf(r);}catch(e){X.fail=true;return;}
    try{R=JSON.parse(T.v);}catch(e){}
    if(isO(R)){
      let lv=null,L=null;try{lv=LS.getItem(k);L=lv?JSON.parse(lv):null;}catch(e){}
      const out=isO(L)?mg(L,R):R,sv=JSON.stringify(out);
      if(sv!==lv){applying=true;try{LS.setItem(k,sv);}finally{applying=false;}live(k,out);liveUI();}   /* sans recharger la page */
      if(T.p)M.kp[k]=T.p;else delete M.kp[k];
      if(sv!==T.v)DIRTY[k]=Date.now();else delete DIRTY[k];saveDirty();done();return;
    }
  }
  if(X.soft&&!inMem(k)&&!QUIET.test(k)){X.fail=true;X.wait.add(k);return;}          /* plus tard, quand la page pourra se recharger */
  /* v204 : listes réunies */
  if(!r.deleted&&typeof r.v==='string'&&!k.startsWith('idb|')&&!NOLIST.test(k)){
    let T=null,R=null;try{T=await textOf(r);}catch(e){console.warn('[sync] réception',k,e);X.fail=true;return;}
    try{R=/^[\[{]/.test(T.v)?JSON.parse(T.v):null;}catch(e){}
    if(R&&kindOf(k,R)){
      const calc=async()=>{let lv=null,L=null;try{lv=LS.getItem(k);L=lv?JSON.parse(lv):null;}catch(e){}
        const gone=new Map();if(!L||kindOf(k,L)!==kindOf(k,R))return lv&&lv.length>4?null:{lv,sv:T.v,gone};
        if(M.sh[k]&&await shaT(lv)===M.sh[k]&&LS.getItem(k)===lv){const b=itemsOf(R);itemsOf(L).forEach((x,i)=>{if(!b.has(i))gone.set(i,x);});return {lv,sv:T.v,gone};}
        lv=LS.getItem(k);L=JSON.parse(lv);return {lv,sv:JSON.stringify(merge3(k,L,R,J(bKey(k),null),gone)),gone};};
      let c=await calc();
      if(c&&c.gone.size&&!X.saved){X.saved=true;try{await safe('sync');}catch(e){}c=await calc();}
      if(c){
        if(c.sv!==c.lv){applying=true;try{LS.setItem(k,c.sv);}finally{applying=false;}memo(k);X.changed++;}
        if(c.gone.size)X.gone[k]=c.gone;
        if(T.p)M.kp[k]=T.p;else delete M.kp[k];delete BOOT[k];setBase(k,R);
        if(c.sv!==T.v)DIRTY[k]=Date.now();else delete DIRTY[k];saveDirty();done();return;
      }
    }
  }
  if(X.all&&!X.other&&(k==='kcu_gam'||k==='kcu_city')&&!r.deleted&&typeof r.v==='string'){   /* 1re connexion : le niveau et la ville les plus avancés gagnent */
    try{const R=JSON.parse((await textOf(r)).v),L=J(k,null);if(L&&R&&(k==='kcu_gam'?(+L.xp||0)>(+R.xp||0):JSON.stringify(L).length>JSON.stringify(R).length)){M.seen[k]=r.updated_at;DIRTY[k]=Date.now();saveDirty();top();return;}}catch(e){}
  }
  if(DIRTY[k]){
    if(!BOOT[k])return;                                       /* changé ici par toi, pas encore envoyé : celui d'ici gagne */
    delete DIRTY[k];delete BOOT[k];saveDirty();               /* écrit tout seul à l'ouverture : celui du compte gagne */
  }
  if(r.deleted&&MAPX.test(k))mapLeave(k.slice(8),X.lost);
  if(r.deleted&&!k.startsWith('idb|')&&!X.saved&&kindOf(k,J(k,null))&&(LS.getItem(k)||'').length>4){X.saved=true;try{await safe('sync');}catch(e){}}
  try{if(await applyRow(r)){if(!QUIET.test(k))X.changed++;memo(k);}done();}
  catch(e){console.warn('[sync] réception',k,e);X.fail=true;}
}
async function pull(all,soft,other){
  const c=sb(),u=me();if(!c||!u||!linked()||M.uid!==u.id)return 0;
  const X=ctxNew(all,soft);X.other=!!other;pulling++;
  try{
    let since=all?'1970-01-01T00:00:00Z':new Date(Math.max(0,tms(M.cur)-120000)).toISOString();
    for(let page=0;page<200;page++){
      const {data,error}=await c.from(TABLE).select('k,v,sha,size,deleted,dev,updated_at').gt('updated_at',since).order('updated_at',{ascending:true}).limit(200);
      if(error)throw error;const L=data||[];
      for(const r of L){since=r.updated_at;if(!later(r,X))await rowIn(r,X);}
      saveMeta();
      if(L.length<200)break;
    }
    if(!X.fail)M.cur=X.max;M.last=Date.now();saveMeta();
  }finally{pulling--;await ctxEnd(X);}
  pull.wait=X.wait.size;return X.changed;
}

/* ── 5. boucle ── */
let lastPull=0,lastInput=Date.now(),setupMissing=false;
['pointerdown','keydown','wheel','touchstart'].forEach(e=>D.addEventListener(e,()=>{lastInput=Date.now();if(e!=='wheel')acted=true;},{passive:true,capture:true}));
const busyScreen=()=>{const s=D.body&&D.body.dataset.screen;return s==='quiz'||s==='sujet'||D.body.classList.contains('kst-on')||!!D.getElementById('ca-viewer')||!!D.getElementById('knt-w')||!!D.querySelector('.kc-dlg-bg.open')||!!D.querySelector('.modal.open,.modal-overlay.open');};
async function run(opt){
  opt=opt||{};if(busy||stopped||setupMissing)return;const u=me();if(!u||!linked()||M.uid!==u.id)return;
  busy=true;
  try{
    let rl=0;try{rl=+sessionStorage.getItem('kp_sync_rl')||0;}catch(e){}
    const soft=busyScreen()||Date.now()-rl<60000;                     /* v204 : pas de rechargement possible → réception « douce » */
    const idle=Date.now()-lastPull>85000;
    const wantPull=!pulledOnce&&(!lastPull||idle)||(!busyScreen()&&(opt.pull||(idle&&Date.now()-lastInput>25000)));
    let n=0;late0=0;
    if(wantPull){                                                     /* v137 : on reçoit AVANT d'envoyer */
      lastPull=Date.now();n=await pull(false,soft);softOnce=true;
      if(!pulledOnce&&!pull.wait){pulledOnce=true;for(const k in BOOT)delete BOOT[k];}
    }
    const go=n&&!soft&&!busyScreen();if(go)freeze=true;               /* la page va se recharger : rien d'ancien ne doit être réécrit */
    if(!go&&pulledOnce&&(opt.audit||Date.now()-(M.aud||0)>864e5))try{await audit();}catch(e){console.warn('[sync] vérification',e);}
    if(Object.keys(DIRTY).length){status('busy','Envoi de tes changements…');await push();}
    if(go){try{sessionStorage.setItem('kp_sync_rl',Date.now());}catch(e){}reloadWith('Tes données ont été mises à jour depuis ton autre appareil…');return;}
    if(n||late0||pull.wait)banner();
    status('ok');
  }catch(e){console.warn('[sync]',e);
    if(freeze){reloadWith('Mise à jour…');return;}
    if(/kp_sync|relation|schema cache|not exist|Bucket not found/i.test(String(e&&(e.message||e.error)||e))){setupMissing=true;status('setup');}
    else status('err',/fetch|network|Load failed/i.test(String(e&&e.message))?'Pas de connexion : ça repartira tout seul':'Erreur : '+((e&&e.message)||e));
    schedule(30000);}
  finally{busy=false;}
  if(!freeze)docs();
  if(Object.keys(DIRTY).length)schedule(6000);
}
function banner(){if(D.getElementById('ksy-ban'))return;const b=D.createElement('div');b.id='ksy-ban';b.className='ksy-ban';
  b.innerHTML='<span class="ms">sync</span><span>Des changements faits sur ton autre appareil sont arrivés.</span><button type="button" class="btn btn-p btn-sm">Actualiser</button>';
  b.querySelector('button').onclick=()=>reloadWith('Mise à jour…');D.body.appendChild(b);}
function reloadWith(msg){
  freeze=true;
  const o=D.createElement('div');o.className='ksy-over';o.innerHTML=`<div><span class="ms">sync</span><b>${esc(msg)}</b></div>`;D.body.appendChild(o);
  setTimeout(()=>{try{if(W.KStore&&W.KStore.reload)W.KStore.reload();else location.reload();}catch(e){location.reload();}},700);
}
setInterval(()=>{if(D.visibilityState==='visible')run();},30000);
D.addEventListener('visibilitychange',()=>{if(D.visibilityState==='visible'){if(Date.now()-lastPull>15000)run({pull:true});}else if(Object.keys(DIRTY).length)run();});
W.addEventListener('online',()=>{setupMissing=false;run({pull:true});});

/* ── 6. première connexion sur cet appareil ── */
/* v203 : « cet appareil a ses propres données ? » Le cours d'exemple (c.demo, ajouté tout seul à la 1re visite) ne compte pas : un appareil neuf
   prend directement les données du compte (avant : on lui demandait, et « cet appareil » remplaçait tout le compte par du vide).
   Flashcards, fiches et concepts comptent (avant : remplacés sans rien demander). Les cartes mentales sont réunies, donc rien à demander. */
function hasLocal(){
  for(const k of ['kcu_q','kcu_flashcards','kcu_fiches','kcu_concepts']){let v=null;try{v=LS.getItem(k);}catch(e){}if(v&&v.startsWith('\u0001'))return true;}   /* ancienne valeur compressée : forcément de vraies données */
  const C=J('kcu_c',[])||[],demo=new Set((Array.isArray(C)?C:[]).filter(c=>c&&c.demo).map(c=>c.id));if(Array.isArray(C)&&C.some(c=>c&&!c.demo))return true;
  const Q=J('kcu_q',[])||[];if(Array.isArray(Q)&&(Q.some(q=>q&&!demo.has(q.courseId))||Q.length>10*Math.max(1,demo.size)))return true;
  return ['kcu_flashcards','kcu_fiches','kcu_concepts'].some(k=>{const v=J(k,null);return Array.isArray(v)?v.some(x=>x&&!demo.has(x.courseId)):!!v&&Object.keys(v).some(x=>!demo.has(x));});
}
const allLocalKeys0=()=>{try{return W.KStore&&W.KStore.keys?W.KStore.keys():Object.keys(LS);}catch(e){return Object.keys(LS);}};
function allLocalKeys(){let ks=[];try{ks=W.KStore&&W.KStore.keys?W.KStore.keys():Object.keys(LS);}catch(e){ks=Object.keys(LS);}return ks.filter(k=>!SKIP.test(k));}
async function allIdbKeys(){const out=[];for(const db of Object.keys(SDB)){try{const ks=await idbDo(db,'readonly',s=>s.getAllKeys());(ks||[]).forEach(k=>out.push(idbName(db,SDB[db].s,k)));}catch(e){}}return out;}
async function remoteKeys(){const c=sb(),out=new Set();let from=0;for(;;){const {data,error}=await c.from(TABLE).select('k').eq('deleted',false).range(from,from+999);if(error)throw error;(data||[]).forEach(r=>out.add(r.k));if(!data||data.length<1000)break;from+=1000;}return out;}
let linking=false;
async function link(u,other){
  if(linking)return;linking=true;
  try{
    const c=sb();
    const {count,error}=await c.from(TABLE).select('k',{count:'exact',head:true}).eq('deleted',false);
    if(error){if(/kp_sync|relation|schema cache|not exist/i.test(error.message||'')){setupMissing=true;status('setup');}else status('err',error.message);return;}
    let lastAt=null;if(count){const r=await c.from(TABLE).select('updated_at').order('updated_at',{ascending:false}).limit(1);lastAt=r.data&&r.data[0]&&r.data[0].updated_at;}
    if(!count&&!(other&&hasLocal())){
      M=fresh(u.id);saveMeta();
      (await allIdbKeys()).concat(allLocalKeys()).forEach(k=>{DIRTY[k]=Date.now();});saveDirty();
      notify('Tes données sont envoyées dans ton compte : tu les retrouveras sur tous tes appareils','ok');
      run();return;
    }
    if(!hasLocal()){await takeAccount(u,!other,other);return;}
    choose(u,count,lastAt,other);
  }catch(e){console.warn('[sync] liaison',e);status('err',(e&&e.message)||String(e));}
  finally{linking=false;}
}
/* le cours d'exemple jamais touché ne doit pas s'ajouter à un vrai compte */
function dropDemo(){
  const C=J('kcu_c',[]),Q=J('kcu_q',[]),F=J('kcu_f',[]);if(![C,Q,F].every(Array.isArray))return;
  const D1=C.filter(c=>c&&c.demo&&Q.filter(q=>q&&q.courseId===c.id).length<=10);if(!D1.length)return;
  const ids=new Set(D1.map(c=>c.id)),C2=C.filter(c=>c&&!ids.has(c.id)),fo=new Set(D1.map(c=>c.folderId).filter(f=>!C2.some(c=>c.folderId===f)));
  putKeep('kcu_c',C2);putKeep('kcu_q',Q.filter(q=>q&&!ids.has(q.courseId)));putKeep('kcu_f',F.filter(f=>f&&!fo.has(f.id)));
  const X=J('kcu_fiches',[]);if(Array.isArray(X))putKeep('kcu_fiches',X.filter(x=>x&&!ids.has(x.courseId)));
  ['kcu_c','kcu_q','kcu_f','kcu_fiches'].forEach(memo);
}
/* keep = réunir avec ce qui est ici ; sinon (« seulement mon compte ») les cours d'ici restent dans les sauvegardes automatiques (kc-safe.js) */
async function takeAccount(u,keep,other){
  await safe('compte');
  if(!keep&&hasLocal()&&!(W.kcSafe&&(await W.kcSafe.has())))throw new Error('la sauvegarde de cet appareil n’a pas pu être faite, rien n’a été changé');
  const ov=D.createElement('div');ov.className='ksy-over';ov.innerHTML='<div><span class="ms">cloud_download</span><b>Je récupère les données de ton compte…</b><small>Tes PDF arriveront juste après, pendant que tu te sers du site.</small></div>';D.body.appendChild(ov);
  let wiped=false;
  try{
    status('busy','Réception de tes données…');
    const R=await remoteKeys(),old=M,m0=me();if(!m0||m0.id!==u.id)throw new Error('la connexion au compte a changé, rien n’a été modifié');
    if(keep&&R.has('kcu_c'))dropDemo();
    M=fresh(u.id);DIRTY={};allLocalKeys0().filter(k=>k.startsWith('kp_sync_b_')).forEach(k=>_rem.call(LS,k));
    if(keep){(await allIdbKeys()).concat(allLocalKeys()).forEach(k=>{if(!R.has(k))DIRTY[k]=Date.now();});}   /* noté AVANT de recevoir : rien n'est oublié si la page est fermée au milieu */
    else{wiped=true;W._kpImporting=true;applying=true;try{allLocalKeys().filter(k=>/^(kcu_|kimg_)/.test(k)&&!/_key$/.test(k)).forEach(k=>LS.removeItem(k));}finally{applying=false;}
      if(other&&old&&old.rec)for(const k of Object.keys(old.rec)){if(!R.has(k))try{const I=idbParse(k);await idbDo(I.db,'readwrite',s=>_del.call(s,I.key));}catch(e){}}}   /* PDF déjà rangés dans l'autre compte */
    saveDirty();saveMeta();
    await pull(true,false,other);pulledOnce=true;
    clearTimeout(mT);wr('kp_sync_meta',M);
    if(Object.keys(DIRTY).length)try{await push();}catch(e){console.warn('[sync] envoi',e);}
  }catch(e){
    /* déjà vidé puis coupure : on recharge tout de suite (la page a encore les anciens cours en mémoire) et la réception reprend toute seule */
    if(wiped){saveMeta();reloadWith('Connexion coupée : la réception va reprendre…');return;}
    ov.remove();W._kpImporting=false;throw e;}
  reloadWith(keep?'C’est prêt : tout est réuni':'C’est prêt : ce sont maintenant les données de ton compte');
}
function choose(u,count,lastAt,other){
  if(!W.kcDlg)return;
  const when=lastAt?new Date(lastAt).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'}):'';
  const A=`<button type="button" class="ksy-ch" data-c="all"><span class="ms">merge</span><span><b>Tout réunir</b><small>${other?'Ajoute à ce compte ce qui est sur cet appareil. À éviter si ce sont les cours de quelqu’un d’autre.':'Recommandé. Les cours, flashcards et cartes d’ici s’ajoutent à ceux du compte. Rien n’est perdu.'}</small></span></button>`,
    B=`<button type="button" class="ksy-ch" data-c="acc"><span class="ms">cloud_download</span><span><b>Seulement les données de mon compte</b><small>${other?'Recommandé si cet appareil sert à plusieurs personnes. ':'Si les cours d’ici ne sont pas à toi. '}Ce qui est ici reste dans les sauvegardes automatiques.</small></span></button>`;
  const dlg=W.kcDlg({icon:'devices',title:'Mêmes données sur tous tes appareils',sub:count?'Ton compte a déjà des données'+(when?' (dernier changement le '+when+')':''):'Ton compte est encore vide',
    body:`<p class="ksy-p">${other?'Un autre compte a servi sur cet appareil. Que veux-tu faire de ses données ?':'Cet appareil a aussi ses propres données. Que veux-tu en faire ?'}</p>${other?B+A:A+B}
      <button type="button" class="ksy-bk" data-c="bk"><span class="ms">download</span>D’abord télécharger une sauvegarde de cet appareil</button>`,
    foot:'<button class="btn btn-g" data-x>Plus tard</button>',
    onOpen:bg=>bg.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c;
      if(k==='bk'){if(typeof W.exportData==='function')W.exportData();return;}
      dlg.close();
      try{await takeAccount(u,k==='all',other);}
      catch(err){notify('Synchronisation impossible : '+((err&&err.message)||err),'err');}})});
}
D.addEventListener('kc-auth',e=>{
  const u=e.detail&&e.detail.user;
  if(!u){stopped=true;status('off');return;}
  stopped=false;setupMissing=false;
  if(M&&M.uid===u.id){run({pull:true});return;}
  const other=!!(M&&M.uid&&M.uid!==u.id);
  if(other){DIRTY={};saveDirty();}                             /* autre compte que la dernière fois : on repart de zéro */
  link(u,other);
});

/* ── 7. état visible (menu du profil + fenêtre) ── */
let ST={s:'off',m:''};
function status(s,m){ST={s,m:m||''};try{D.dispatchEvent(new CustomEvent('kc-sync'));}catch(e){}const el=D.getElementById('ksy-row-sub');if(el)el.textContent=label();const ic=D.getElementById('ksy-row-ic');if(ic)ic.textContent=icon();
  const dl=D.getElementById('ksy-dlg-st');if(dl)dl.innerHTML=stHTML();}
const ago=t=>{if(!t)return 'jamais';const s=Math.round((Date.now()-t)/1000);if(s<60)return 'à l’instant';const m=Math.round(s/60);if(m<60)return 'il y a '+m+' min';const h=Math.round(m/60);if(h<24)return 'il y a '+h+' h';return new Date(t).toLocaleDateString('fr-FR');};
function label(){if(ST.s==='busy')return ST.m||'Synchronisation…';if(ST.s==='setup')return 'À activer (une étape dans Supabase)';if(ST.s==='err')return ST.m||'Erreur';if(!me())return 'Connecte-toi pour l’activer';
  const w=wantN();if(w)return w+' document'+(w>1?'s':'')+' à recevoir';
  const n=Object.keys(DIRTY).length;return n?n+' changement'+(n>1?'s':'')+' à envoyer':'À jour · '+ago(M&&M.last);}
const icon=()=>ST.s==='busy'?'sync':ST.s==='err'||ST.s==='setup'?'sync_problem':me()?'cloud_done':'cloud_off';
function stHTML(){return `<span class="ms ${ST.s==='busy'?'ksy-spin':''}">${icon()}</span><span>${esc(label())}</span>`;}
W.kcSyncRow=()=>`<button onclick="_gamCloseMenu&&_gamCloseMenu();kcSyncOpen()"><span class="ms" id="ksy-row-ic">${icon()}</span><span><b>Synchronisation</b><small id="ksy-row-sub">${esc(label())}</small></span></button>`;
/* les documents qui manquent, dans un sens ou dans l'autre */
function docList(){const A=M&&M.want?Object.values(M.want):[],B=M&&M.bad?Object.values(M.bad):[],li=(L,t,i)=>L.length?`<div class="ksy-warn"><span class="ms">${i}</span><span><b>${t}</b><br><span translate="no">${esc(L.map(x=>x.nm).slice(0,8).join(' · '))}${L.length>8?'…':''}</span></span></div>`:'';
  return `<div class="ksy-dls">${li(A,A.length>1?A.length+' documents pas encore reçus ici':'1 document pas encore reçu ici','cloud_download')}${li(B,B.length>1?B.length+' documents pas encore dans ton compte':'1 document pas encore dans ton compte','cloud_off')}</div>`;}
W.kcSyncOpen=function(){
  if(!W.kcDlg)return;
  const u=me();
  W.kcDlg({icon:'devices',title:'Mêmes données sur tous tes appareils',sub:u?'Compte : '+(u.email||''):'Avec ton compte City Work',
    body:u?`<div class="ksy-st" id="ksy-dlg-st">${stHTML()}</div>
      <p class="ksy-p">Tout ce que tu fais ici (cours, dossiers, questions, statistiques, flashcards, PDF, ville…) est rangé dans ton compte. Connecte-toi avec le même compte sur ton téléphone ou un autre ordinateur : tu retrouves tout. Les changements arrivent en quelques secondes, et quand tu reviens sur l’appli.</p>
      ${setupMissing?'<p class="ksy-warn"><span class="ms">info</span>Il reste une étape à faire une seule fois dans Supabase (fichier <b>supabase/sync.sql</b>).</p>':''}
      <p class="ksy-p ksy-s">Tes données ne sont visibles que par toi. Sur un nouvel appareil, tes cours et tes matières arrivent en premier, puis tes PDF un par un.</p>${docList()}`
      :`<p class="ksy-p">Connecte-toi (ou crée un compte) : tes données seront rangées dans ton compte et pareilles sur ton téléphone et tous tes ordinateurs.</p>`,
    foot:(W.kcSafeOpen?'<button class="btn btn-g" data-safe><span class="ms">history</span>Sauvegardes</button>':'')+(u?'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-now><span class="ms">sync</span>Synchroniser maintenant</button>':'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-in>Se connecter</button>'),
    onOpen:bg=>bg.addEventListener('click',e=>{
      if(e.target.closest('[data-safe]')){W.kcSafeOpen();return;}
      if(e.target.closest('[data-now]')){setupMissing=false;if(!linked()||M.uid!==u.id)link(u);else{if(M.want)Object.values(M.want).forEach(w=>{w.n=0;});docHid=false;run({pull:true,audit:true});}}
      if(e.target.closest('[data-in]')&&typeof W.socialOpenAuth==='function'){bg.querySelector('[data-x]').click();W.socialOpenAuth('login');}})});
};
W._kcSync={docs,audit,get M(){return M;},get DIRTY(){return DIRTY;},run,push,pull,link,DEV,get pulling(){return pulling>0;},mark(k){if(!linked()||freeze||(M.sh&&M.sh[k]))return;DIRTY[k]=Date.now();saveDirty();schedule(6000);},_mMaps:mMaps,_merge3:merge3,hasLocal,get last(){return M&&M.last;},status:()=>ST,label:()=>label()};
})();
