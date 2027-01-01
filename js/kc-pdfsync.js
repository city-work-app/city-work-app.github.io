/* kc-pdfsync.js — v158 (14 déc. 2026) : UN MÊME COURS = LES MÊMES MODIFICATIONS PARTOUT
   Images, textes, surlignages, notes… ajoutés sur un PDF apparaissent sur tous les PDF de l'appli qui ont LA MÊME PAGE :
   cours reliés (P.ed.course), leurs annales (P.ed.annale), « Mes PDF », PDF rangés dans un cours du QCM (kp_k94_st_<cours>).
   - Mêmes pages = même fichier, sinon même texte page par page (v3 / v4 du même cours, un Tema découpé, un PDF combiné…).
   - On FUSIONNE au lieu de recopier : chaque modification garde sa date (o.m) ; la plus récente gagne ;
     ce qui est supprimé est noté dans kp_pdf_del {id:date} pour ne pas revenir.
   - v219 : un PDF téléchargé depuis le site (« … (modifié).pdf ») contient déjà ces modifications, imprimées dans ses pages : elles n'y sont plus
     redessinées par-dessus (écriture doublée). kp_pdf_bk = { empreinte du PDF : [ids imprimés] }, rempli au téléchargement (printed, kc-pdf-outils.js)
     et, pour les anciens fichiers, en retrouvant le texte ajouté dans la page à la même place (findPrinted). Propre à l'appareil (pas synchronisé).
   Utilisé par kc-pdf-lecteur.js (éditeur), cours-annales.js (ouverture, enregistrement), kc-study.js, kc-lecteur-annale.js. Voir docs/cours-annales.md § v158. */
(function(){
'use strict';
const TK='kp_pdf_del',STK='kp_k94_st_',DBS={ca:['kineplus-cours-annales','projets'],st:['kineplus-study','pdfs']};
const jget=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const jset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
const G=(k,d)=>{try{const v=(0,eval)(k);return v===undefined?d:v;}catch(e){return d;}};
const pause=()=>new Promise(r=>setTimeout(r,0));

/* ── bases ── */
function odb(k){return new Promise(res=>{let r;try{r=indexedDB.open(DBS[k][0]);}catch(e){res(null);return;}
  r.onupgradeneeded=()=>{try{r.transaction.abort();}catch(e){}};r.onerror=()=>res(null);
  r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains(DBS[k][1])){d.close();res(null);return;}res(d);};});}
async function rd(k,fn){const d=await odb(k);if(!d)return null;return new Promise(res=>{let o=null;const t=d.transaction(DBS[k][1],'readonly'),q=fn(t.objectStore(DBS[k][1]));q.onsuccess=()=>{o=q.result;};t.oncomplete=()=>{d.close();res(o);};t.onerror=t.onabort=()=>{d.close();res(null);};});}
const one=(k,id)=>rd(k,s=>s.get(id));
/* lire → changer → écrire dans la même transaction : rien ne peut s'intercaler */
async function edit(k,id,fn){const d=await odb(k);if(!d)return false;return new Promise((res,rej)=>{let w=false;const t=d.transaction(DBS[k][1],'readwrite'),s=t.objectStore(DBS[k][1]),q=s.get(id);
  q.onsuccess=()=>{const o=q.result;if(o&&fn(o)){w=true;s.put(o);}};t.oncomplete=()=>{d.close();res(w);};t.onerror=t.onabort=()=>{d.close();rej(t.error||new Error('écriture impossible'));};});}

/* ── empreintes ── */
const bytes=b=>b instanceof ArrayBuffer?new Uint8Array(b):ArrayBuffer.isView(b)?new Uint8Array(b.buffer,b.byteOffset,b.byteLength):null;
function hash(b){const u=bytes(b);if(!u||!u.length)return '';let h=2166136261;const n=u.length,st=Math.max(1,Math.floor(n/16384));for(let i=0;i<n;i+=st)h=Math.imul(h^u[i],16777619);for(let i=Math.max(0,n-2048);i<n;i++)h=Math.imul(h^u[i],16777619);return n+':'+(h>>>0).toString(36);}
/* une page = ses mots, sans ordre ni accents (deux lectures du même PDF ne coupent pas les lignes pareil) */
function pageWords(segs,n){const W=Array.from({length:n},()=>new Set());(segs||[]).forEach(s=>{if(!s||!s.p||s.p>n||s.user||s.mine||s.ocr)return;String(s.t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().split(/[^a-z0-9]+/).forEach(w=>{if(w.length>1)W[s.p-1].add(w);});});return W.map(w=>{const a=[...w].sort();return {a,s:a.join(' ')};});}
const nPages=(pages,segs)=>(pages&&pages.length)||(segs||[]).reduce((a,s)=>Math.max(a,s.p||0),0);
const own=segs=>(segs||[]).reduce((n,s)=>n+(s&&!s.user&&!s.mine&&!s.ocr?1:0),0);
let IX=null,IXP=null,VER=0;const MC=new Map();
function put(key,k,id,doc,buf,segs,pages,up,x){const n=nPages(pages,segs);
  IX.set(key,Object.assign({key,k,id,doc,h:hash(buf),n,ns:own(segs),pg:doc==='annale'?null:pageWords(segs,n),R:(pages||[]).map(p=>p&&p.h?p.w/p.h:0),up:up||0,v:++VER},x));}
function addP(P){if(P.course)put('ca:'+P.id+':course','ca',P.id,'course',P.course,P.segs,P.pages,P.updated,{nm:P.courseName||P.name});else IX.delete('ca:'+P.id+':course');
  if(P.annale)put('ca:'+P.id+':annale','ca',P.id,'annale',P.annale,null,null,P.updated);else IX.delete('ca:'+P.id+':annale');}
const addS=r=>{if(r&&r.buf&&!r.virt)put('st:'+r.id,'st',r.id,'study',r.buf,r.segs,r.pages,0,{from:r.from||null});};
/* liste de tous les PDF de l'appli : un à la fois (fichiers lourds), une seule fois par visite */
function index(){
  if(!IXP)IXP=(async()=>{IX=new Map();
    for(const id of await rd('ca',s=>s.getAllKeys())||[]){const P=await one('ca',id);if(P)try{addP(P);}catch(e){console.warn('[pdfsync]',e);}await pause();}
    for(const id of await rd('st',s=>s.getAllKeys())||[]){if(String(id).startsWith('cal:'))continue;const r=await one('st',id);if(r)try{addS(r);}catch(e){console.warn('[pdfsync]',e);}await pause();}
  })();
  return IXP;
}
/* appelés à chaque enregistrement d'un PDF : la liste reste à jour */
function touch(P){if(!IX||!P||!P.id)return;const a=IX.get('ca:'+P.id+':course');if(a)a.up=P.updated||a.up;
  const same=(d,b,ns)=>{const e=IX.get('ca:'+P.id+':'+d);return !b?!e:!!e&&(ns==null||e.ns===ns)&&e.h===hash(b);};
  if(!same('course',P.course,own(P.segs))||!same('annale',P.annale))addP(P);}
function touchS(r){if(IX&&r&&!r.virt){const e=IX.get('st:'+r.id);if(!e||e.ns!==own(r.segs)||e.h!==hash(r.buf))addS(r);}}
function gone(k,id){if(IX)[...IX.keys()].forEach(x=>{if(x===k+':'+id||x.startsWith(k+':'+id+':'))IX.delete(x);});}

/* ── quelle page de A = quelle page de B ? → {f:p→q, i:q→p} (0 = pas la même) ou null ── */
const ID={f:p=>p,i:p=>p,id:1};
const txt=x=>x.s.length>=20;
function sim(a,b){if(a.s===b.s)return 1;const S=a.S||(a.S=new Set(a.a));let n=0;b.a.forEach(w=>{if(S.has(w))n++;});return n/(a.a.length+b.a.length-n||1);}
function calc(A,B){
  if(A.h&&A.h===B.h)return ID;
  if(!A.pg||!B.pg||!A.n||!B.n)return null;
  const uq=L=>{const m=new Map();L.forEach((x,i)=>{if(txt(x))m.set(x.s,m.has(x.s)?-1:i);});return m;};
  const ua=uq(A.pg),ub=uq(B.pg),F=new Int32Array(A.n+1),I=new Int32Array(B.n+1);let c=0;
  const rat=(i,j)=>!A.R[i]||!B.R[j]||Math.abs(A.R[i]/B.R[j]-1)<.03;
  const set=(i,j)=>{F[i+1]=j+1;I[j+1]=i+1;};
  ua.forEach((i,s)=>{if(i<0)return;const j=ub.get(s);if(j==null||j<0||!rat(i,j))return;set(i,j);c++;});
  const T=Math.min(A.pg.filter(txt).length,B.pg.filter(txt).length);
  if(!c||(c<3&&c<T*.5)){   /* Tema découpé sans texte (scan) : pages écrites dans la fiche */
    const X=A.from?[A,B,0]:B.from?[B,A,1]:null;if(X&&X[0].from.name&&X[0].from.name===X[1].nm&&X[0].n===X[0].from.b-X[0].from.a+1){const o=X[0].from.a-1,n=X[0].n,up=p=>p>=1&&p<=n?p+o:0,dn=p=>p>o&&p<=o+n?p-o:0;return X[2]?{f:dn,i:up}:{f:up,i:dn};}
    return null;}
  /* pages presque pareilles (ou sans texte) : rangées comme leurs voisines */
  const nx=new Int32Array(A.n+1);let b=0;for(let i=A.n;i>=1;i--){nx[i]=b;if(F[i])b=i;}
  let a=0;const base=F.slice();
  for(let i=1;i<=A.n;i++){if(base[i]){a=i;continue;}const z=nx[i],O=[];if(a)O.push(base[a]-a);if(z&&!O.includes(base[z]-z))O.push(base[z]-z);
    for(const o of O){const j=i+o;if(j<1||j>B.n||I[j]||!rat(i-1,j-1))continue;const x=A.pg[i-1],y=B.pg[j-1],few=x.a.length<4&&y.a.length<4;
      if(few?(O.length===1&&(a&&z||A.n===B.n)):sim(x,y)>=.6){set(i-1,j-1);break;}}}
  return {f:p=>F[p]||0,i:q=>I[q]||0,c};
}
function mapOf(A,B){
  const sw=A.key>B.key,x=sw?B:A,y=sw?A:B,k=x.key+'|'+x.v+'|'+y.key+'|'+y.v;
  if(!MC.has(k))MC.set(k,calc(x,y));const m=MC.get(k);return m&&sw?{f:m.i,i:m.f,id:m.id}:m;
}

/* ── dates et suppressions ── */
const tombs=()=>jget(TK,{})||{};
const sig=o=>JSON.stringify(o,(k,v)=>k==='m'||k[0]==='_'?undefined:k==='src'&&typeof v==='string'&&v.length>400?v.length+v.slice(200,260)+v.slice(-80):v);
/* même dessin, au même endroit, sous un autre nom (PDF combiné ou réorganisé) */
const same=o=>{const c=Object.assign({},o);delete c.id;delete c.p;delete c.g;if(o.g)c.G=1;return sig(Object.keys(c).sort().reduce((a,k)=>(a[k]=c[k],a),{}));};
const clone=o=>{const c=JSON.parse(JSON.stringify(o));Object.keys(c).forEach(k=>{if(k[0]==='_')delete c[k];});return c;};
const snapOf=L=>new Map(L.map(o=>[o.id,sig(o)]));
const listOf=(V,doc)=>{const P=V.P;P.ed=P.ed||{course:[],annale:[]};return P.ed[doc]=P.ed[doc]||[];};
function snap(V,doc){(V._sn=V._sn||{})[doc]=snapOf(listOf(V,doc));}
/* compare avec la dernière fois : ce qui a changé prend la date d'aujourd'hui, ce qui a disparu est noté comme supprimé */
function stamp(V,doc){
  const S=V._sn&&V._sn[doc],L=listOf(V,doc);if(!S){snap(V,doc);return false;}
  const N=new Map(),now=Date.now();let T=null,ch=false;
  L.forEach(o=>{const s=sig(o);N.set(o.id,s);if(S.get(o.id)!==s){if(!T)T=tombs();o.m=Math.max(now,(T[o.id]||0)+1);ch=true;}});
  let d=false;S.forEach((s,id)=>{if(!N.has(id)){if(!T)T=tombs();T[id]=now;d=ch=true;}});
  if(d){const K=Object.keys(T);if(K.length>1500)K.sort((a,b)=>T[a]-T[b]).slice(0,K.length-1200).forEach(k=>delete T[k]);jset(TK,T);}
  V._sn[doc]=N;return ch;
}

/* ── v219 : modifications déjà imprimées dans un PDF ── */
const BK='kp_pdf_bk',NOP=new Set(),bkOf=h=>{const L=h&&(jget(BK,{})||{})[h];return Array.isArray(L)&&L.length?new Set(L):NOP;};
function bkAdd(h,ids){if(!h||!ids.length)return;const o=jget(BK,{})||{},s=new Set((o[h]||[]).concat(ids));delete o[h];o[h]=[...s].slice(-4000);const k=Object.keys(o);k.slice(0,Math.max(0,k.length-60)).forEach(x=>delete o[x]);jset(BK,o);}
/* textes ajoutés (pas ceux qui remplacent un texte du PDF : ils ont leur cache) qu'on retrouve écrits dans la page, au même endroit */
const letters=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const line1=o=>{const L=String(o.text||'').split('\n'),i=L.findIndex(l=>letters(l));return i<0?null:{i,t:letters(L[i])};};
async function findPrinted(V,doc,A,L){
  L=L.filter(o=>o.t==='tx'&&!o.g&&!o.bg&&line1(o));if(!L.length||typeof pdfjsLib==='undefined')return [];
  const done=V._bkT=V._bkT||new Map(),N=L.filter(o=>done.get(doc+o.id)!==o.p+o.text+o.x+o.y);if(!N.length)return [];
  let pdf=V.pdf&&V.pdf[doc],mine=null;const out=[],T=new Map();
  try{
    if(!pdf){const P=await one(A.k,A.id),b=P&&bytes(A.k==='ca'?P[A.doc]:P.buf);if(!b)return [];pdf=mine=await pdfjsLib.getDocument({data:b.slice(0)}).promise;}
    for(const o of N){if(o.p>pdf.numPages)continue;let P=T.get(o.p);
      if(!P){const pg=await pdf.getPage(o.p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();P={H:vp.height,I:tc.items.filter(i=>i.str&&i.str.trim()).map(i=>{const q=vp.convertToViewportPoint(i.transform[4],i.transform[5]);return {t:letters(i.str),x:q[0]/vp.width,y:q[1]/vp.height};})};T.set(o.p,P);}
      done.set(doc+o.id,o.p+o.text+o.x+o.y);
      /* même calcul que txImg (kc-pdf-outils.js) : la ligne écrite en invisible sous l'image du texte */
      const l=line1(o),lh=o.lh||o.fs*1.25,y=o.y+(o.lh?0:o.fs*.06)+(l.i+.5)*lh+o.fs*.34,z=P.I.filter(i=>Math.abs(i.y-y)<o.fs*.45&&i.x>o.x-.012&&i.x<o.x+o.w+.02).sort((a,b)=>a.x-b.x);
      if(z.length&&Math.abs(z[0].x-o.x)<.02){const s=z.map(i=>i.t).join('');if(s&&(l.t.startsWith(s)||s.startsWith(l.t)))out.push(o.id);}}
  }catch(e){console.warn('[pdfsync] déjà imprimé',e);}
  if(mine)try{mine.destroy();}catch(e){}
  return out;
}
/* ── fusion ──
   cur = liste de A (modifiée sur place : les objets en cours d'édition restent les mêmes) ; O = [{list,f,i,win,only}] */
function merge(cur,O,bk){
  bk=bk||NOP;const T=tombs(),dead=o=>bk.has(o.id)||T[o.id]&&T[o.id]>=(o.m||1),M=new Map(),C=new Map(),GT=new Map(),pages=new Set();
  const reg=o=>{M.set(o.id,o);C.set(o.p+same(o),o);if(o.g)GT.set(o.g+o.t+o.p,o);};
  for(let i=cur.length-1;i>=0;i--)if(dead(cur[i])){pages.add(cur[i].p);cur.splice(i,1);}
  cur.forEach(reg);
  const repl=(t,o,p)=>{if(sig(Object.assign({},o,{id:t.id,p,g:t.g}))!==sig(t)){const id=t.id,g=t.g;pages.add(t.p);Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,clone(o),{id,p});if(g)t.g=g;else if(o.g)t.g=o.g;pages.add(p);}else if(o.m&&!t.m)t.m=o.m;};
  O.forEach(B=>{B.as=new Map();const gm=new Map();
    (B.list||[]).forEach(o=>{const p=o&&o.id&&B.i(o.p);if(!p||dead(o))return;
      let t=M.get(o.id);
      if(!t){t=C.get(p+same(o));if(t&&o.g&&t.g)gm.set(o.g,t.g);if(!t&&o.g&&gm.has(o.g))t=GT.get(gm.get(o.g)+o.t+p);if(t)B.as.set(o.id,t.id);}
      if(t){if((o.m||0)>(t.m||0)||(o.m||0)===(t.m||0)&&B.win)repl(t,o,p);return;}
      if(B.only&&!B.only(o))return;
      const c=clone(o);c.p=p;if(c.g&&gm.has(c.g))c.g=gm.get(c.g);cur.push(c);reg(c);pages.add(p);});});
  return {M,pages,dead,gone:o=>T[o.id]&&T[o.id]>=(o.m||1)};
}
/* ce que doit contenir l'autre PDF (garde ses pages à lui telles quelles) ; null = déjà pareil */
function spread(list,B,R,cur){
  const out=[],seen=new Set();let ch=false;
  /* bk = déjà imprimées dans CE PDF ; R.bk = dans celui qui est ouvert (elles restent chez les autres) */
  const bk=B.bk||NOP;list.forEach(o=>{if(bk.has(o.id)||R.gone(o)){ch=true;return;}const id=B.as&&B.as.get(o.id)||o.id,t=B.i(o.p)&&R.M.get(id);
    if(!t){out.push(o);return;}if(seen.has(id)){ch=true;return;}seen.add(id);const q=B.f(t.p);if(!q){ch=true;return;}
    const c=Object.assign(clone(t),{p:q});if(sig(c)!==sig(o)||(c.m||0)!==(o.m||0))ch=true;out.push(c);});
  cur.forEach(t=>{if(seen.has(t.id)||bk.has(t.id))return;const q=B.f(t.p);if(!q||out.some(o=>o.id===t.id))return;out.push(Object.assign(clone(t),{p:q}));ch=true;});
  return ch?out:null;
}

/* ── un document et tous ceux qui ont les mêmes pages ── */
const stList=cid=>{const L=jget(STK+cid,null);return Array.isArray(L)?L:[];};
async function others(A,self,first){
  const O=[],LK=jget('kp_k121_link',{})||{};
  /* avant la v158, ces copies du QCM étaient des reflets : on n'en reprend que ce qui a pu se perdre (images, notes, textes ajoutés) */
  const only=cid=>LK[cid]&&LK[cid].m?o=>o.m||o.t==='img'&&!o.g||o.t==='note'||o.t==='tx'&&!o.g:null;
  /* cours d'une annale ouverts dans le QCM : leurs anciennes copies locales */
  const virt=(id,m)=>(G('courses',[])||[]).forEach(c=>{if(c.caId!==id||IX.has('st:'+c.id))return;const L=stList(c.id);if(L.length)O.push({cid:c.id,virt:1,f:m.f,i:m.i,list:L,up:-1,only:only(c.id)});});
  for(const B of [...IX.values()]){
    if(B.key===A.key&&!self)continue;const m=B.key===A.key?ID:mapOf(A,B);if(!m)continue;
    if(B.k==='ca'){const P=await one('ca',B.id);if(!P)continue;O.push({B,bk:bkOf(B.h),f:m.f,i:m.i,list:(P.ed||{})[B.doc]||[],win:A.k==='st'||(P.updated||0)>(A.up||0)&&B.key!==A.key,up:P.updated||0});
      if(B.doc==='course')virt(B.id,m);}
    else O.push({B,bk:bkOf(B.h),cid:B.id,f:m.f,i:m.i,list:stList(B.id),up:0,only:only(B.id)});
  }
  if(A.k==='ca'&&A.doc==='course'&&!self)virt(A.id,ID);
  if(first&&A.k==='ca'&&!self){const P=await one('ca',A.id);if(P)O.push({ro:1,f:ID.f,i:ID.i,list:(P.ed||{})[A.doc]||[],up:1e15});}   /* modifié dans le QCM juste avant d'ouvrir ici */
  return O.sort((a,b)=>b.up-a.up);
}
/* V, doc : document ouvert (liste en mémoire) ; key : sa fiche ; self : sa fiche est aussi à écrire (cours d'une annale ouvert dans le QCM) */
async function run(V,doc,key,self,paint){
  await index();const A=IX.get(key);if(!A)return 0;
  const H=V._h=V._h||{},first=!H[doc];if(first)H[doc]=A.h;else if(H[doc]!==A.h)return 0;   /* pages réorganisées entre-temps : ce document n'est plus celui-là */
  const O=await others(A,self,first);stamp(V,doc);
  {const C=listOf(V,doc).slice();O.forEach(X=>(X.list||[]).forEach(o=>{const p=o&&o.id&&o.t==='tx'&&X.i(o.p);if(p)C.push(Object.assign({},o,{p}));}));bkAdd(A.h,await findPrinted(V,doc,A,C));}
  const bk=bkOf(A.h);if(!O.length&&!listOf(V,doc).some(o=>bk.has(o.id)))return 0;
  stamp(V,doc);   /* ce qui a bougé pendant la lecture de la page */
  const cur=listOf(V,doc),had=new Set(cur.map(o=>o.id)),R=merge(cur,O,bk);snap(V,doc);
  if(R.pages.size&&paint)try{paint(R.pages,cur.filter(o=>!had.has(o.id)));}catch(e){console.warn('[pdfsync] affichage',e);}
  let n=0;
  for(const X of O){
    if(X.ro)continue;
    if(X.cid){const L=stList(X.cid);if(X.virt){if(L.length)jset(STK+X.cid,[]);continue;}const r=spread(L,X,R,cur);if(r){jset(STK+X.cid,r);n++;}continue;}
    /* même projet ouvert en mémoire (cours et annale d'un même projet) : pas touché ici */
    if(!self&&X.B.id===A.id&&X.B.k===A.k)continue;
    if(!spread(X.list,X,R,cur))continue;
    if(await edit('ca',X.B.id,P=>{P.ed=P.ed||{course:[],annale:[]};const r=spread(P.ed[X.B.doc]||[],X,R,cur);if(!r)return false;P.ed[X.B.doc]=r;P.updated=Date.now();return true;}))n++;
  }
  return n;
}
let Q=Promise.resolve();
const queue=fn=>{const p=Q.then(fn);Q=p.catch(e=>console.warn('[pdfsync]',e));return p;};
/* document fermé (lecteur d'annale…) : on met d'abord sa fiche à jour */
const heal=(id,doc)=>queue(async()=>{await index();const key='ca:'+id+':'+(doc||'course'),A=IX.get(key);if(!A)return null;const P=await one('ca',id);if(!P)return null;
  const V={P:{id,ed:{[A.doc]:((P.ed||{})[A.doc]||[]).map(clone)}}};snap(V,A.doc);await run(V,A.doc,key,true,null);return V.P.ed[A.doc];});
/* PDF fabriqué par « Télécharger » : ce qui vient d'être imprimé dedans (les notes restent des notes) */
const printed=(buf,L)=>{try{bkAdd(hash(buf),L.filter(o=>o&&o.id&&o.t!=='note').map(o=>o.id));}catch(e){}};
window._kcPS={edit,idle:()=>queue(async()=>{}),printed,snap,stamp,heal,touch,touchS,gone,run:(V,doc,key,self,paint)=>queue(()=>run(V,doc,key,self,paint)),
  links:async key=>{await index();const A=IX.get(key);return A?[...IX.values()].filter(B=>B!==A&&mapOf(A,B)):[];},_t:{index,get IX(){return IX;},mapOf,merge,spread}};
})();
