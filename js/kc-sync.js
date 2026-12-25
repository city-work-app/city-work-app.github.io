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
const SKIP=/^(sp_|sb-|kineplus-auth|kp_sync_|kc_lang|__|lswt-|kp_k121_hint|kcu_resume_tmp|kp_k177_hint|kp_mes)|_m$/;
const QUIET=/^(kp_music)$/;   /* réécrites à chaque ouverture (heure dedans) : reçues sans recharger la page */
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
   kcu_maps_del = cartes supprimées exprès {id: date} ; kp_sync_alien = cartes d'un autre compte utilisé avant sur cet appareil {id: compte}. */
const MAPX=/^kcu_map_/,J=(k,d)=>{try{const v=LS.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const mapGone=(m,del)=>(+del[m.id]||0)>=(+m.updated||0)&&!!del[m.id];
function mMaps(a,b,mine){
  const del=J('kcu_maps_del',{})||{},al=J('kp_sync_alien',{})||{},L=new Map(),o=[],seen=new Set();
  (Array.isArray(a)?a:[]).forEach(m=>{if(m&&m.id&&!al[m.id])L.set(m.id,m);});
  b.forEach(m=>{if(!m||!m.id||seen.has(m.id))return;seen.add(m.id);const x=L.get(m.id);let w=m;
    if(x){const t=(+x.updated||0)-(+m.updated||0);w=x.rec&&!m.rec?m:m.rec&&!x.rec?x:t>0||(t===0&&mine)?x:m;}
    if(!mapGone(w,del))o.push(w);});
  const plus=[];L.forEach((m,id)=>{if(!seen.has(id)&&!mapGone(m,del))plus.push(m);});
  return plus.concat(o);
}
function putKeep(k,v){applying=true;try{LS.setItem(k,JSON.stringify(v));}finally{applying=false;}}
function mapsLive(){try{if(W.KM&&W.KM.reindex)W.KM.reindex();}catch(e){}}
const MERGE={kcu_sujets:mSujI,kcu_s:mStats,kcu_daily:mDaily,kcu_dkind:mKind,kcu_weekly_h:mMap,kcu_career:mCar,kp_pdf_del:mMap,kcu_an:mAn,kcu_maps_del:mMap};   /* kp_pdf_del : modifications de PDF supprimées (kc-pdfsync.js), réunies */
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
async function ungz(blob,z){if(!z)return blob.text();return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text();}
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
    if(v.length<INLINE)return {k,v,sha:h,size:v.length,deleted:false,old:M.kp[k]?[M.kp[k]]:[],kp:null};
    const z=await gz(v),p=`${uid}/k/${await keyId(k)}.${h.slice(0,12)}${z.z?'.gz':'.txt'}`;
    if(M.kp[k]!==p)await up(p,z.b);
    return {k,v:'\u0001F:'+JSON.stringify({p,z:z.z}),sha:h,size:v.length,deleted:false,old:M.kp[k]&&M.kp[k]!==p?[M.kp[k]]:[],kp:p};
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
async function push(){
  const c=sb(),u=me();if(!c||!u||!linked()||M.uid!==u.id)return false;
  const keys=Object.keys(DIRTY).filter(k=>pulledOnce||!(BOOT[k]||MERGE[k]));if(!keys.length)return true;
  const big=keys.filter(k=>k.startsWith('idb|')),small=keys.filter(k=>!k.startsWith('idb|'));
  let n=0;
  for(const grp of [small,big]){
    for(let i=0;i<grp.length;i+=(grp===big?1:25)){
      const part=grp.slice(i,i+(grp===big?1:25)),built=[];
      for(const k of part){const ts=DIRTY[k];try{const r=await buildRow(k,u.id);built.push({k,ts,r});}catch(e){if(tooBig(e))status('err','L’espace en ligne est plein ou le fichier est trop gros');throw e;}}
      const rows=built.filter(x=>x.r&&!x.r.skip).map(x=>({user_id:u.id,k:x.k,v:x.r.v,sha:x.r.sha,size:x.r.size||0,deleted:!!x.r.deleted,dev:DEV}));
      if(rows.length){const {data,error}=await c.from(TABLE).upsert(rows,{onConflict:'user_id,k'}).select('k,updated_at');if(error)throw error;
        (data||[]).forEach(d=>{M.seen[d.k]=d.updated_at;});}
      const trash=[];
      built.forEach(({k,ts,r})=>{
        if(r){if(!r.skip){M.sh[k]=r.sha;trash.push(...(r.old||[]));}
          if(k.startsWith('idb|')){if(r.deleted){delete M.rec[k];delete M.fp[k];}else{M.rec[k]=r.recN;M.fp[k]=r.fpN;}}
          else{if(r.deleted)delete M.kp[k];else if(!r.skip)M.kp[k]=r.kp;}}
        if(DIRTY[k]===ts)delete DIRTY[k];n++;});
      saveDirty();saveMeta();rmPaths(trash);
      if(stopped)return false;
    }
  }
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
let pulling=0;
async function pull(all){pulling++;const lost=[];
  try{return await pull0(all,lost);}
  finally{pulling--;
    if(lost.length){let t=J('kcu_maps_trash',[]);if(!Array.isArray(t))t=[];const add=lost.filter(x=>!t.some(y=>y&&y.m&&y.m.id===x.m.id));
      if(add.length)try{putKeep('kcu_maps_trash',add.concat(t).slice(0,40));DIRTY.kcu_maps_trash=Date.now();saveDirty();}catch(e){}}
    mapsLive();}
}
async function pull0(all,lost){
  const c=sb(),u=me();if(!c||!u||!linked()||M.uid!==u.id)return 0;
  let since=all?'1970-01-01T00:00:00Z':new Date(Math.max(0,tms(M.cur)-120000)).toISOString();
  let changed=0,fail=false,max=M.cur||since;
  for(let page=0;page<200;page++){
    const {data,error}=await c.from(TABLE).select('k,v,sha,size,deleted,dev,updated_at').gt('updated_at',since).order('updated_at',{ascending:true}).limit(200);
    if(error)throw error;const L=data||[];
    for(const r of L){
      since=r.updated_at;
      if(M.seen[r.k]===r.updated_at){if(tms(r.updated_at)>tms(max))max=r.updated_at;continue;}
      if((r.dev===DEV&&!all)||(r.sha&&M.sh[r.k]===r.sha)){if(DIRTY[r.k])continue;M.seen[r.k]=r.updated_at;M.sh[r.k]=r.sha;if(tms(r.updated_at)>tms(max))max=r.updated_at;continue;}
      if(r.k==='kcu_maps'){                     /* v203 : listes de cartes réunies, jamais remplacées */
        const done=()=>{M.seen[r.k]=r.updated_at;M.sh[r.k]=r.sha;if(tms(r.updated_at)>tms(max))max=r.updated_at;};
        if(r.deleted||r.v==null){done();continue;}
        let rv=r.v,kp=null,R=null;
        try{if(rv.startsWith('\u0001F:')){const o=JSON.parse(rv.slice(3));rv=await ungz(await down(o.p),o.z);kp=o.p;}}catch(e){console.warn('[sync] cartes',e);fail=true;continue;}
        try{R=JSON.parse(rv);}catch(e){}
        if(Array.isArray(R)){
          let lv=null;try{lv=LS.getItem(r.k);}catch(e){}
          const out=mMaps(J(r.k,[]),R,!!DIRTY[r.k]&&!BOOT[r.k]),sv=JSON.stringify(out);
          if(sv!==lv){putKeep(r.k,out);mapsLive();}
          if(kp)M.kp[r.k]=kp;else delete M.kp[r.k];delete BOOT[r.k];
          if(sv!==rv)DIRTY[r.k]=Date.now();else delete DIRTY[r.k];saveDirty();done();continue;
        }
      }
      const mg=MERGE[r.k]||(SUJ.test(r.k)?mSujA:null);
      if(mg&&!r.deleted&&typeof r.v==='string'&&!r.v.startsWith('\u0001F:')){
        let lv=null,L=null,R=null;try{lv=LS.getItem(r.k);}catch(e){}
        try{R=JSON.parse(r.v);}catch(e){}try{L=lv?JSON.parse(lv):null;}catch(e){}
        if(R&&typeof R==='object'&&!Array.isArray(R)){
          const out=L&&typeof L==='object'&&!Array.isArray(L)?mg(L,R):R,sv=JSON.stringify(out);
          if(sv!==lv){applying=true;try{LS.setItem(r.k,sv);}finally{applying=false;}live(r.k,out);liveUI();}   /* sans recharger la page */
          M.seen[r.k]=r.updated_at;M.sh[r.k]=r.sha;
          if(sv!==r.v)DIRTY[r.k]=Date.now();else delete DIRTY[r.k];saveDirty();
          if(tms(r.updated_at)>tms(max))max=r.updated_at;continue;
        }
      }
      if(DIRTY[r.k]){
        if(!BOOT[r.k])continue;                                   /* changé ici par toi, pas encore envoyé : celui d'ici gagne */
        delete DIRTY[r.k];delete BOOT[r.k];saveDirty();           /* écrit tout seul à l'ouverture : celui du compte gagne */
      }
      if(r.deleted&&MAPX.test(r.k))mapLeave(r.k.slice(8),lost);
      try{if(await applyRow(r)&&!QUIET.test(r.k))changed++;M.seen[r.k]=r.updated_at;M.sh[r.k]=r.sha;if(tms(r.updated_at)>tms(max))max=r.updated_at;}
      catch(e){console.warn('[sync] réception',r.k,e);fail=true;}
    }
    saveMeta();
    if(L.length<200)break;
  }
  if(!fail)M.cur=max;M.last=Date.now();saveMeta();
  return changed;
}

/* ── 5. boucle ── */
let lastPull=0,lastInput=Date.now(),setupMissing=false;
['pointerdown','keydown','wheel','touchstart'].forEach(e=>D.addEventListener(e,()=>{lastInput=Date.now();if(e!=='wheel')acted=true;},{passive:true,capture:true}));
const busyScreen=()=>{const s=D.body&&D.body.dataset.screen;return s==='quiz'||s==='sujet'||D.body.classList.contains('kst-on')||!!D.getElementById('ca-viewer')||!!D.getElementById('knt-w')||!!D.querySelector('.kc-dlg-bg.open')||!!D.querySelector('.modal.open,.modal-overlay.open');};
async function run(opt){
  opt=opt||{};if(busy||stopped||setupMissing)return;const u=me();if(!u||!linked()||M.uid!==u.id)return;
  busy=true;
  try{
    const wantPull=opt.pull||!pulledOnce||(Date.now()-lastPull>85000&&Date.now()-lastInput>25000);
    let n=0;
    if(wantPull&&(!busyScreen()||!pulledOnce)){       /* v137 : on reçoit AVANT d'envoyer */
      lastPull=Date.now();n=await pull(false);
      if(!pulledOnce){pulledOnce=true;for(const k in BOOT)delete BOOT[k];}
    }
    if(Object.keys(DIRTY).length){status('busy','Envoi de tes changements…');await push();}
    if(n&&busyScreen()){banner();n=0;}
    {
      if(n){let t=0;try{t=+sessionStorage.getItem('kp_sync_rl')||0;}catch(e){}
        if(Date.now()-t>60000){try{sessionStorage.setItem('kp_sync_rl',Date.now());}catch(e){}reloadWith('Tes données ont été mises à jour depuis ton autre appareil…');return;}
        banner();}   /* déjà rechargé il y a moins d'une minute : on propose seulement (jamais de boucle) */
    }
    status('ok');
  }catch(e){console.warn('[sync]',e);
    if(/kp_sync|relation|schema cache|not exist|Bucket not found/i.test(String(e&&(e.message||e.error)||e))){setupMissing=true;status('setup');}
    else status('err',/fetch|network|Load failed/i.test(String(e&&e.message))?'Pas de connexion : ça repartira tout seul':'Erreur : '+((e&&e.message)||e));
    schedule(30000);}
  finally{busy=false;}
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
    if(!count){
      M=fresh(u.id);saveMeta();
      (await allIdbKeys()).concat(allLocalKeys()).forEach(k=>{DIRTY[k]=Date.now();});saveDirty();
      notify('Tes données sont envoyées dans ton compte : tu les retrouveras sur tous tes appareils','ok');
      run();return;
    }
    if(!hasLocal()){await takeAccount(u,!other);return;}
    choose(u,count,lastAt);
  }catch(e){console.warn('[sync] liaison',e);status('err',(e&&e.message)||String(e));}
  finally{linking=false;}
}
async function takeAccount(u,keepLocalOnly){
  M=fresh(u.id);saveMeta();
  status('busy','Réception de tes données…');
  const ov=D.createElement('div');ov.className='ksy-over';ov.innerHTML='<div><span class="ms">cloud_download</span><b>Je récupère les données de ton compte…</b><small>Les PDF peuvent prendre un peu de temps.</small></div>';D.body.appendChild(ov);
  try{
    const R=await remoteKeys();
    await pull(true);
    if(keepLocalOnly){const al=J('kp_sync_alien',{})||{};(await allIdbKeys()).concat(allLocalKeys()).forEach(k=>{if(!R.has(k)&&!(MAPX.test(k)&&al[k.slice(8)]))DIRTY[k]=Date.now();});saveDirty();await push();}
  }catch(e){ov.remove();throw e;}
  reloadWith('C’est prêt : ce sont maintenant les données de ton compte');
}
/* v203 : « Les données de cet appareil » remplace le compte : les cartes mentales du compte vont d'abord dans « Anciennes cartes » (60 jours) */
async function keepMaps(){
  const {data,error}=await sb().from(TABLE).select('k,v').eq('deleted',false).like('k','kcu_map%').limit(1000);if(error)throw error;
  const V={},txt=async v=>{if(v&&v.startsWith('\u0001F:')){const o=JSON.parse(v.slice(3));return ungz(await down(o.p),o.z);}return v;};
  for(const r of data||[])if((MAPX.test(r.k)&&LS.getItem(r.k)==null)||r.k==='kcu_maps'||r.k==='kcu_maps_trash')try{V[r.k]=JSON.parse(await txt(r.v));}catch(e){if(!(e instanceof SyntaxError))throw e;}
  const t=J('kcu_maps_trash',[])||[],have=new Set(t.map(x=>x&&x.m&&x.m.id)),ix=Array.isArray(V.kcu_maps)?V.kcu_maps:[],add=[];
  Object.keys(V).filter(k=>MAPX.test(k)).forEach(k=>{const id=k.slice(8),d=V[k];if(have.has(id)||!d||!Array.isArray(d.items)||!d.items.length)return;have.add(id);
    const root=d.items.find(i=>i&&i.k==='node'&&!i.p);add.push({m:ix.find(m=>m&&m.id===id)||{id,name:String(root&&root.t||'Carte').slice(0,80),n:d.items.filter(i=>i&&i.k==='node').length},d,at:Date.now()});});
  (Array.isArray(V.kcu_maps_trash)?V.kcu_maps_trash:[]).forEach(x=>{if(x&&x.m&&!have.has(x.m.id)){have.add(x.m.id);add.push(x);}});
  if(add.length)putKeep('kcu_maps_trash',add.concat(t));
}
async function giveDevice(u){
  await keepMaps();
  wr('kp_sync_alien',{});
  M=fresh(u.id);saveMeta();
  const R=await remoteKeys();const mine=(await allIdbKeys()).concat(allLocalKeys());
  mine.forEach(k=>{DIRTY[k]=Date.now();});R.forEach(k=>{if(!mine.includes(k))DIRTY[k]=Date.now();});   /* absent d'ici = effacé du compte */
  M.cur=new Date().toISOString();saveDirty();saveMeta();
  notify('Les données de cet appareil remplacent celles du compte (envoi en cours)','ok');run();
}
function choose(u,count,lastAt){
  if(!W.kcDlg)return;
  const when=lastAt?new Date(lastAt).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'}):'';
  const dlg=W.kcDlg({icon:'devices',title:'Mêmes données sur tous tes appareils',sub:'Ton compte a déjà des données'+(when?' (dernier changement le '+when+')':''),
    body:`<p class="ksy-p">Cet appareil a aussi ses propres données. Lesquelles veux-tu garder ? Ensuite, tout restera pareil partout.</p>
      <button type="button" class="ksy-ch" data-c="acc"><span class="ms">cloud_download</span><span><b>Les données de mon compte</b><small>Recommandé si tu as travaillé sur un autre appareil. Ce qui n’existe qu’ici (réglages…) est gardé.</small></span></button>
      <button type="button" class="ksy-ch" data-c="dev"><span class="ms">cloud_upload</span><span><b>Les données de cet appareil</b><small>Elles remplacent celles du compte, sur tous tes appareils.</small></span></button>
      <button type="button" class="ksy-bk" data-c="bk"><span class="ms">download</span>D’abord télécharger une sauvegarde de cet appareil</button>`,
    foot:'<button class="btn btn-g" data-x>Plus tard</button>',
    onOpen:bg=>bg.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c;
      if(k==='bk'){if(typeof W.exportData==='function')W.exportData();return;}
      dlg.close();
      try{if(k==='acc')await takeAccount(u,true);
        else{const ok=W.kcConfirm?await W.kcConfirm('Remplacer les données du compte par celles de cet appareil ? Ce que tu as fait sur tes autres appareils sera remplacé.',{danger:true,ok:'Remplacer'}):true;if(ok)await giveDevice(u);else choose(u,count,lastAt);}}
      catch(err){notify('Synchronisation impossible : '+((err&&err.message)||err),'err');}})});
}
D.addEventListener('kc-auth',e=>{
  const u=e.detail&&e.detail.user;
  if(!u){stopped=true;status('off');return;}
  stopped=false;setupMissing=false;
  if(M&&M.uid===u.id){run({pull:true});return;}
  const other=!!(M&&M.uid&&M.uid!==u.id);
  if(other){                                                   /* autre compte que la dernière fois : on repart de zéro */
    const al=J('kp_sync_alien',{})||{};allLocalKeys().forEach(k=>{if(MAPX.test(k)&&M.sh&&M.sh[k])al[k.slice(8)]=M.uid;});   /* v203 : ses cartes restent à lui */
    Object.keys(al).forEach(i=>{if(al[i]===u.id)delete al[i];});wr('kp_sync_alien',al);
    DIRTY={};saveDirty();}
  link(u,other);
});

/* ── 7. état visible (menu du profil + fenêtre) ── */
let ST={s:'off',m:''};
function status(s,m){ST={s,m:m||''};const el=D.getElementById('ksy-row-sub');if(el)el.textContent=label();const ic=D.getElementById('ksy-row-ic');if(ic)ic.textContent=icon();
  const dl=D.getElementById('ksy-dlg-st');if(dl)dl.innerHTML=stHTML();}
const ago=t=>{if(!t)return 'jamais';const s=Math.round((Date.now()-t)/1000);if(s<60)return 'à l’instant';const m=Math.round(s/60);if(m<60)return 'il y a '+m+' min';const h=Math.round(m/60);if(h<24)return 'il y a '+h+' h';return new Date(t).toLocaleDateString('fr-FR');};
function label(){if(ST.s==='busy')return ST.m||'Synchronisation…';if(ST.s==='setup')return 'À activer (une étape dans Supabase)';if(ST.s==='err')return ST.m||'Erreur';if(!me())return 'Connecte-toi pour l’activer';
  const n=Object.keys(DIRTY).length;return n?n+' changement'+(n>1?'s':'')+' à envoyer':'À jour · '+ago(M&&M.last);}
const icon=()=>ST.s==='busy'?'sync':ST.s==='err'||ST.s==='setup'?'sync_problem':me()?'cloud_done':'cloud_off';
function stHTML(){return `<span class="ms ${ST.s==='busy'?'ksy-spin':''}">${icon()}</span><span>${esc(label())}</span>`;}
W.kcSyncRow=()=>`<button onclick="_gamCloseMenu&&_gamCloseMenu();kcSyncOpen()"><span class="ms" id="ksy-row-ic">${icon()}</span><span><b>Synchronisation</b><small id="ksy-row-sub">${esc(label())}</small></span></button>`;
W.kcSyncOpen=function(){
  if(!W.kcDlg)return;
  const u=me();
  W.kcDlg({icon:'devices',title:'Mêmes données sur tous tes appareils',sub:u?'Compte : '+(u.email||''):'Avec ton compte City Work',
    body:u?`<div class="ksy-st" id="ksy-dlg-st">${stHTML()}</div>
      <p class="ksy-p">Tout ce que tu fais ici (cours, dossiers, questions, statistiques, flashcards, PDF, ville…) est rangé dans ton compte. Connecte-toi avec le même compte sur ton téléphone ou un autre ordinateur : tu retrouves tout. Les changements arrivent en quelques secondes, et quand tu reviens sur l’appli.</p>
      ${setupMissing?'<p class="ksy-warn"><span class="ms">info</span>Il reste une étape à faire une seule fois dans Supabase (fichier <b>supabase/sync.sql</b>).</p>':''}
      <p class="ksy-p ksy-s">Tes données ne sont visibles que par toi. Les PDF très lourds peuvent mettre un moment à arriver sur un nouvel appareil.</p>`
      :`<p class="ksy-p">Connecte-toi (ou crée un compte) : tes données seront rangées dans ton compte et pareilles sur ton téléphone et tous tes ordinateurs.</p>`,
    foot:u?'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-now><span class="ms">sync</span>Synchroniser maintenant</button>':'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-in>Se connecter</button>',
    onOpen:bg=>bg.addEventListener('click',e=>{
      if(e.target.closest('[data-now]')){setupMissing=false;if(!linked()||M.uid!==u.id)link(u);else run({pull:true});}
      if(e.target.closest('[data-in]')&&typeof W.socialOpenAuth==='function'){bg.querySelector('[data-x]').click();W.socialOpenAuth('login');}})});
};
W._kcSync={get M(){return M;},get DIRTY(){return DIRTY;},run,push,pull,link,DEV,get pulling(){return pulling>0;},mark(k){if(!linked()||freeze||(M.sh&&M.sh[k]))return;DIRTY[k]=Date.now();saveDirty();schedule(6000);},_mMaps:mMaps,status:()=>ST};
})();
