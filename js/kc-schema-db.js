/* kc-schema-db.js — v192 : mémoire des « schémas à compléter » (base kine-schemas, synchronisée par kc-sync.js).
   Les écrans sont dans kc-schema.js (groupe KLazy « schema »). Schéma :
   {id,name,courseId,img:ArrayBuffer,mt,w,h,L:[{id,x,y,w,h,t,ai}],by:'ia'|'main',at,up,stat:{n,last,best,L:{id:[ok,ko,dernier]}}, wd:[mots lus {t,x,y,w,h}], src:{k,p,r} : document, page et cadre d'où il vient (kc-schema-cours.js)}
   x,y,w,h = fractions de l'image ; w=0 → un simple point ; t vide → seulement caché, pas de question ; « a / b » → deux réponses acceptées. */
(function(){
'use strict';
const W=window,DB='kine-schemas',SN='schemas';let P=null,C=null;
const db=()=>P||(P=new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(SN))r.result.createObjectStore(SN,{keyPath:'id'});};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();P=null;};res(r.result);};r.onerror=()=>{P=null;rej(r.error);};}));
const run=async(m,f)=>{const d=await db();return new Promise((res,rej)=>{const t=d.transaction(SN,m),q=f(t.objectStore(SN));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error);});};
const tell=()=>{C=null;document.dispatchEvent(new CustomEvent('kc-schema'));};
const api={
  get:id=>run('readonly',s=>s.get(id)),
  all:async()=>(await run('readonly',s=>s.getAll())||[]).sort((a,b)=>(b.up||b.at||0)-(a.up||a.at||0)),
  put:async s=>{await run('readwrite',o=>o.put(s));tell();return s;},
  del:async id=>{await run('readwrite',o=>o.delete(id));tell();},
  ofCourses:async S=>(await api.all()).filter(s=>s.courseId&&S.has(s.courseId)),
  asks:s=>s.L.filter(l=>(l.t||'').trim()),
  play:(id,o)=>W.KNeed('schema').then(()=>W.kcSchemaPlay(id,o)),
  close:()=>{if(P)P.then(d=>d.close(),()=>{});P=null;}
};
W.kcSchema=api;
})();
