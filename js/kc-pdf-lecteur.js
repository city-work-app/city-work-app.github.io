/* ═══════════════════════════════════════════════════════════════════════════
   kc-pdf-lecteur.js — « Cours ↔ Annales, en mieux » (v91, 1er déc. 2026)
   Dans le lecteur Cours ↔ Annales (cours-annales.js, window._caApi) :
   1. AMBIANCE comme dans le QCM : musique (kc-music.js), sons d'ambiance (kc-ambiance.js), Spotify (#sp-topbar déplacé
      dans l'en-tête), minuteur de lecture, lecture de nuit (pages en sombre).
   2. TRADUCTION : tout le cours et/ou toute l'annale dans n'importe quelle langue (texte traduit posé à la place du texte
      d'origine, mêmes couleurs, surlignages gardés) ; ou seulement une sélection (glisser = sélection bleue → « Traduire »),
      une phrase au survol (option). Traduction par paragraphes entiers
      (pas ligne par ligne), lettres abîmées du PDF réparées (« ParEcipación » → « Participación »), Google Traduction ou
      Gemini (clé de l'utilisateur, encore plus juste). Cache IndexedDB « kineplus-v91 ».
   3. MODIFIER LE PDF (comme un éditeur de PDF) : surligner, gras, souligner, barrer, effacer des mots, remplacer un texte,
      écrire, stylo, notes, images (fichier, coller une capture, glisser-déposer, clic droit), agrandir une image ou une zone,
      déplacer / redimensionner, gomme, annuler / rétablir. Rangé dans le projet (P.ed = {course:[…], annale:[…]}).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const API=()=>window._caApi||null;
/* v94 : le même éditeur marche dans le lecteur Cours ↔ Annales (#ca-viewer, documents « course » / « annale »)
   ET dans le panneau « cours à côté » du QCM (#kst de kc-study.js, document « study ») */
const VV=()=>{const a=API();if(a&&a.V&&$('ca-viewer'))return a.V;return studyV();};
const PGSEL='#ca-viewer .ca-page,#kst .kst-pg';
const pageOf=t=>t&&t.closest?t.closest(PGSEL):null;
function pageEl(doc,p){return D.querySelector(doc==='study'?`#kst .kst-pg[data-p="${p}"]`:`#ca-pages-${doc} .ca-page[data-p="${p}"]`);}
function pagesOf(doc){return D.querySelectorAll(doc==='study'?'#kst .kst-pg':`#ca-pages-${doc} .ca-page`);}
const HOST=()=>$('ca-viewer')||(D.body.classList.contains('kst-on')?$('kst'):null);
const scrollerOf=doc=>doc==='study'?$('kst-sc'):$('ca-scroll-'+doc);
function htoast(m,ms){const a=API();if($('ca-viewer')&&a&&a.toast)a.toast(m,null,ms||2600);else if(typeof showNotif==='function')showNotif(m,'ok');}
/* ── panneau du QCM : un « V » minimal (P.ed.study = mes modifications de ce PDF, rangées par cours) ── */
let SV=null,SVT=null;
function studyV(){
  const S=window._kstDebug&&window._kstDebug.ST;
  if(!S||!S.cid||!S.pdf||!D.body.classList.contains('kst-on')||!$('kst'))return null;
  if(!SV||SV.cid!==S.cid||SV.rec!==S.rec){SV={cid:S.cid,rec:S.rec,P:{id:'kst:'+S.cid,ed:{study:S.rec&&S.rec.ed?JSON.parse(JSON.stringify(S.rec.ed)):stLoad(S.cid)},segs:[],hist:[]},pdf:{}};}
  if(!SV.lk&&S.rec&&S.rec.segs){SV.lk=1;lkStart(SV);}
  SV.pdf.study=S.pdf;return SV;
}
/* v158 : le même cours partage ses modifications partout (cours reliés, annales, Mes PDF, PDF du QCM), page par page → moteur kc-pdfsync.js (window._kcPS) */
const PS=()=>window._kcPS;
const psKey=V=>V.rec.virt?'ca:'+V.rec.ca+':course':'st:'+V.cid;
/* modifications arrivées d'un autre document : on les montre, et « Annuler » ne les enlève pas */
function psPaint(V,doc){return (pages,add)=>{
  if(add.length)[ED.undo,ED.redo].forEach(S=>S.forEach(h=>{if(h.doc!==doc)return;const L=unsnap(h.list),I=new Set(L.map(o=>o.id));h.list=snap(L.concat(add.filter(o=>!I.has(o.id))));}));
  if(doc==='study')stLocal(V);else{const a=API();if(a&&a.V===V)a.saveSoon();}
  if(VV()!==V)return;const eo=ED.editId&&edList(doc).find(o=>o.id===ED.editId);
  pages.forEach(p=>{if(!eo||eo.p!==p)edDrawPage(doc,p);});try{edTbState();}catch(e){}
};}
function psRun(V,doc){if(!PS())return Promise.resolve();return PS().run(V,doc,doc==='study'?psKey(V):'ca:'+V.P.id+':'+doc,doc==='study'&&!!V.rec.virt,psPaint(V,doc));}
/* un autre document s'ouvre : « Annuler » et la sélection ne concernent plus le précédent */
function edFresh(){ED.undo=[];ED.redo=[];ED.selId=null;ED.editId=null;ED.obPush=null;}
function lkStart(V){edFresh();if(!PS())return;PS().snap(V,'study');psRun(V,'study').catch(e=>console.warn('[v158] lien',e));}
/* ouverture dans Cours ↔ Annales / Mes PDF (cours-annales.js) */
window.kcPdfOpened=V=>{edFresh();if(!PS()||!V||!V.P)return;if(LKV.size)lkFlush();const L=['course','annale'].filter(d=>V.P[d]);L.forEach(d=>PS().snap(V,d));setTimeout(()=>L.forEach(d=>psRun(V,d).catch(e=>console.warn('[v158] lien',e))),350);};
let LKT=null;const LKV=new Map();
/* après une modification : on date ce qui a changé, puis les autres documents suivent (≈ 1 s) */
function lkSave(V,docs){if(!PS()||!V)return;let ch=false;docs.forEach(d=>{if(PS().stamp(V,d)){ch=true;const S=LKV.get(V)||new Set();S.add(d);LKV.set(V,S);}});
  if(!ch&&!LKV.size)return;clearTimeout(LKT);LKT=setTimeout(lkFlush,900);}
function lkFlush(){clearTimeout(LKT);const L=[...LKV];LKV.clear();L.forEach(([V,S])=>S.forEach(d=>psRun(V,d).catch(e=>{console.warn('[v158] enregistrement',e);if(d==='study')stLocal(V,true);notify('Enregistrement impossible : mémoire pleine ?','err');})));}
D.addEventListener('visibilitychange',()=>{if(D.hidden&&LKV.size)lkFlush();});
function stLoad(cid){
  const k='kp_k94_st_'+cid;let L=null;try{const v=localStorage.getItem(k);if(v)L=JSON.parse(v);}catch(e){}
  if(Array.isArray(L))return L;
  /* première fois : les annotations faites avec l'ancien outil du QCM (kc-v89) sont reprises */
  let old=[];try{old=(JSON.parse(localStorage.getItem('kp_study_ann')||'{}')||{})[cid]||[];}catch(e){}
  const nr=r=>[Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])];
  const out=[];old.forEach(a=>{try{const o={id:a.id||('m'+Math.random().toString(36).slice(2,9)),p:a.p};
    if(a.t==='hl')Object.assign(o,{t:'hl',rects:[nr(a.r)],c:a.c,o:a.o!=null?a.o:.45});
    else if(a.t==='b')Object.assign(o,{t:'bd',rects:[nr(a.r)]});
    else if(a.t==='u')Object.assign(o,{t:'ul',rects:[nr(a.r)],c:a.c});
    else if(a.t==='box'){const r=nr(a.r);Object.assign(o,{t:'pen',pts:[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]],[r[0],r[1]]],c:a.c,w:.0025});}
    else if(a.t==='pen')Object.assign(o,{t:'pen',pts:a.pts,c:a.c,w:((a.w||2)+1)/1000});
    else if(a.t==='note')Object.assign(o,{t:'note',x:a.r[0],y:a.r[1],text:a.txt||'',c:a.c});
    else return;out.push(o);}catch(e){}});
  return out;
}
function stSave(){clearTimeout(SVT);const V=SV;if(!V)return;lkSave(V,['study']);if(V.rec&&V.rec.virt)V.rec.ed=V.P.ed.study;SVT=setTimeout(()=>stLocal(V),300);}
/* cours d'une annale (V.rec.virt) : rangé directement dans le projet, pas de copie ici */
function stLocal(V,force){if(V.rec&&V.rec.virt&&!force&&PS())return;try{localStorage.setItem('kp_k94_st_'+V.cid,JSON.stringify(V.P.ed.study||[]));}catch(e){notify('Enregistrement impossible : mémoire pleine ?','err');}}
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ───────────── petite base IndexedDB (cache des traductions) ───────────── */
let dbP=null;
function db(){if(!dbP)dbP=new Promise((res,rej)=>{try{const r=indexedDB.open('kineplus-v91',1);r.onupgradeneeded=()=>{r.result.createObjectStore('tr');};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});return dbP;}
async function idbGetMany(keys){try{const d=await db();return await new Promise(res=>{const t=d.transaction('tr'),s=t.objectStore('tr'),out=new Array(keys.length);let n=keys.length;if(!n)res(out);keys.forEach((k,i)=>{const r=s.get(k);r.onsuccess=()=>{out[i]=r.result;if(!--n)res(out);};r.onerror=()=>{if(!--n)res(out);};});});}catch(e){return new Array(keys.length);}}
async function idbPutMany(pairs){try{const d=await db();const t=d.transaction('tr','readwrite'),s=t.objectStore('tr');pairs.forEach(([k,v])=>s.put(v,k));}catch(e){}}

/* ═════════════════════ 0. Le texte des pages (mots, lignes, paragraphes) ═════════════════════ */
/* lettres abîmées par certaines polices (ligature « ti » mal codée) : « ParEcipación », « conHnúa », « ar}culo », « garanMa » */
function fixText(s){
  return String(s||'').replace(/([a-záéíóúüñ])([}])(?=[a-záéíóúüñ])/g,'$1tí')
    .replace(/([a-záéíóúüñ])M(?=[a-záéíóúüñ])/g,'$1tí')
    .replace(/([a-záéíóúüñ])([ECH])(?=[a-záéíóúüñ]{1,})/g,'$1ti')
    .replace(/\b([ECJZX])(empos?|enen?|pos?|enden?)\b/g,(m,a,b)=>'ti'+b)
    /* v225 : autres codages de « ti » / « tí » : « sensiJvo », « audiZvo », « es\\mulos », « esXmulos » */
    .replace(/([a-záéíóúüñ]*[a-záéíóúüñ]{2})[JZX\\](?=([a-záéíóúüñ]+))/g,(m,a,b)=>a+(/^(mulos?)$/.test(b)&&/es$/.test(a)||/^culos?$/.test(b)&&/ar$/.test(a)||/^as?$/.test(b)&&/(?:pa|garan)$/.test(a)?'tí':'ti'))
    .replace(/\s+/g,' ').trim();
}
const MC=D.createElement('canvas').getContext('2d');
/* v93 : la vraie police du PDF (pdf.js l'ajoute à la page sous son nom interne « g_d0_f3 ») — mesures exactes des mots, même police pour la traduction */
const FOK=new Set();
function fontOk(fn){
  if(!fn)return false;if(FOK.has(fn))return true;
  try{const s='mwiI10 .,ABCabcé';MC.font='40px monospace';const a=MC.measureText(s).width;MC.font=`40px "${fn}", monospace`;const b=MC.measureText(s).width;if(Math.abs(a-b)>.5){FOK.add(fn);return true;}}catch(e){}
  return false;
}
/* la police du PDF a-t-elle toutes les lettres de ce texte ? (les polices des PDF sont souvent réduites aux lettres utilisées) */
const COV=new Map();
function covers(fn,txt){
  if(!fontOk(fn))return false;let m=COV.get(fn);if(!m){m=new Map();COV.set(fn,m);}
  for(const ch of new Set(String(txt).replace(/\s/g,''))){let ok=m.get(ch);
    if(ok==null){MC.font=`40px "${fn}", monospace`;const a=MC.measureText(ch).width;MC.font=`40px "${fn}", serif`;const b=MC.measureText(ch).width;ok=Math.abs(a-b)<.02;m.set(ch,ok);}
    if(!ok)return false;}
  return true;
}
const BULT=/^([•▪◦●○■□►▶✓✔➢➤→·*❖\-–—o]|\(?\d{1,2}[.)]|[a-h]\))$/;
/* v101 : traits et bords de cases dessinés dans la page (tableaux) : v = [x,y0,y1,trait], h = [y,x0,x1], en fractions de la page */
async function pageRules(page,vp){
  const O=pdfjsLib.OPS,U=pdfjsLib.Util,R={v:[],h:[]},ol=await page.getOperatorList().catch(()=>null);if(!ol)return R;
  const W=vp.width,H=vp.height,st=[];let m=vp.transform.slice(),segs=[];
  const FILL=[O.fill,O.eoFill,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke],STRK=[O.stroke,O.closeStroke,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke];
  const poly=P=>{if(P.length<2)return;const q=P.map(a=>U.applyTransform(a,m)),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),bb=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];segs.push({q,bb});};
  const paint=strk=>{segs.forEach(({q,bb})=>{const w=bb[2]-bb[0],h=bb[3]-bb[1];
      if(w<3.2&&h>5){R.v.push([(bb[0]+bb[2])/2/W,bb[1]/H,bb[3]/H,1]);return;}if(h<3.2&&w>8){R.h.push([(bb[1]+bb[3])/2/H,bb[0]/W,bb[2]/W]);return;}
      for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);
        if(dx<1&&dy>5)R.v.push([(a[0]+b[0])/2/W,Math.min(a[1],b[1])/H,Math.max(a[1],b[1])/H,strk?1:0]);else if(dy<1&&dx>8)R.h.push([(a[1]+b[1])/2/H,Math.min(a[0],b[0])/W,Math.max(a[0],b[0])/W]);}});};
  ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
    if(fn===O.save)st.push(m.slice());else if(fn===O.restore){const z=st.pop();if(z)m=z;}
    else if(fn===O.transform)m=U.transform(m,a);
    else if(fn===O.paintFormXObjectBegin){st.push(m.slice());if(a&&Array.isArray(a[0])&&a[0].length===6)m=U.transform(m,a[0]);}
    else if(fn===O.paintFormXObjectEnd){const z=st.pop();if(z)m=z;}
    else if(fn===O.constructPath&&a&&Array.isArray(a[0])){const c=a[1];let k=0,P=[];
      a[0].forEach(o=>{if(o===O.rectangle){const [x,y,w,h]=[c[k],c[k+1],c[k+2],c[k+3]];k+=4;poly(P);P=[];poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]);}
        else if(o===O.moveTo){poly(P);P=[[c[k],c[k+1]]];k+=2;}else if(o===O.lineTo){P.push([c[k],c[k+1]]);k+=2;}
        else if(o===O.closePath){if(P.length)P.push(P[0].slice());}
        else{const n=o===O.curveTo?6:o===O.curveTo2||o===O.curveTo3?4:0;k+=n;poly(P);P=n?[[c[k-2],c[k-1]]]:[];}});poly(P);}
    else if(FILL.includes(fn)||STRK.includes(fn)){paint(STRK.includes(fn));segs=[];}
    else if(fn===O.endPath)segs=[];
  });
  return R;
}
/* v190 : texte INVISIBLE — le prof a collé une image par-dessus d'anciennes phrases : elles restent dans le PDF, on ne les voit plus.
   Avant : la souris visait ces phrases et « Traduire » posait leur traduction sur l'image. Rend {hid : éléments cachés, zones : images qui les cachent}. */
async function hidText(page,vp,items){
  const O=pdfjsLib.OPS,U=pdfjsLib.Util,none={hid:new Set(),zones:[]},ol=await page.getOperatorList().catch(()=>null);if(!ol)return none;
  const IM=[O.paintImageXObject,O.paintInlineImageXObject,O.paintJpegXObject];if(!ol.fnArray.some(f=>IM.includes(f)))return none;
  const st=[],tx=[],im=[],W=vp.width,H=vp.height;let g={m:vp.transform.slice(),clip:[0,0,W,H],a:1,fs:1,cs:0,ws:0,ld:0,md:0},path=null,tm=[1,0,0,1,0,0],x=0,y=0,lx=0,ly=0;
  const bb=(P,M)=>{const q=P.map(a=>U.applyTransform(a,M)),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];},cut=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  const mv=(a,b)=>{x=lx+=a;y=ly+=b;},show=(L,i)=>{const q=U.applyTransform([x,y],U.transform(g.m,tm));tx.push({x:q[0],y:q[1],i,md:g.md});
    (L||[]).forEach(c=>{if(typeof c==='number')x-=c*g.fs/1000;else if(c)x+=(c.width||0)*g.fs/1000+g.cs+(c.isSpace?g.ws:0);});};
  const pop=()=>{const z=st.pop();if(z)g=z;},push=()=>st.push(Object.assign({},g));
  ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
    if(fn===O.save)push();else if(fn===O.restore)pop();else if(fn===O.transform)g.m=U.transform(g.m,a);
    else if(fn===O.paintFormXObjectBegin){push();if(a&&Array.isArray(a[0])&&a[0].length===6)g.m=U.transform(g.m,a[0]);if(a&&a[1]){const q=a[1];g.clip=cut(g.clip,bb([[q[0],q[1]],[q[2],q[3]],[q[0],q[3]],[q[2],q[1]]],g.m));}}
    else if(fn===O.paintFormXObjectEnd)pop();
    else if(fn===O.setGState)(a[0]||[]).forEach(([k,v])=>{if(k==='ca')g.a=v;else if(k==='BM')g.bm=v&&v!=='source-over'&&v!=='Normal';else if(k==='SMask')g.sm=!!v;});
    else if(fn===O.setFont)g.fs=a[1];else if(fn===O.setCharSpacing)g.cs=a[0];else if(fn===O.setWordSpacing)g.ws=a[0];else if(fn===O.setLeading)g.ld=-a[0];else if(fn===O.setTextRenderingMode)g.md=a[0];
    else if(fn===O.beginText){tm=[1,0,0,1,0,0];x=y=lx=ly=0;}else if(fn===O.setTextMatrix){tm=a.slice();x=y=lx=ly=0;}
    else if(fn===O.moveText)mv(a[0],a[1]);else if(fn===O.setLeadingMoveText){g.ld=a[1];mv(a[0],a[1]);}else if(fn===O.nextLine)mv(0,g.ld);
    else if(fn===O.showText||fn===O.showSpacedText)show(a[0],i);
    else if(fn===O.constructPath&&a){const P=[],c=a[1];let k=0;(a[0]||[]).forEach(o=>{if(o===O.rectangle){P.push([c[k],c[k+1]],[c[k]+c[k+2],c[k+1]+c[k+3]],[c[k],c[k+1]+c[k+3]],[c[k]+c[k+2],c[k+1]]);k+=4;}
      else{const n=o===O.moveTo||o===O.lineTo?2:o===O.curveTo?6:o===O.curveTo2||o===O.curveTo3?4:0;for(let z=0;z<n;z+=2)P.push([c[k+z],c[k+z+1]]);k+=n;}});path=P.length?bb(P,g.m):null;}
    else if((fn===O.clip||fn===O.eoClip)&&path)g.clip=cut(g.clip,path);
    else if(IM.includes(fn)&&g.a>.97&&!g.bm&&!g.sm&&Math.abs(g.m[1])+Math.abs(g.m[2])<1){const f=bb([[0,0],[1,0],[0,1],[1,1]],g.m);im.push({i,f,fx:g.m[0]<0,fy:g.m[3]>0,b:cut(f,g.clip),o:a[0]});}
  });
  if(!im.length||!tx.length)return none;
  /* image vraiment opaque à cet endroit ? (une image détourée laisse voir le texte dessous) */
  const data=o=>{if(o&&typeof o==='object')return o;try{return (String(o).startsWith('g_')?page.commonObjs:page.objs).get(o);}catch(e){return null;}};
  const solidAt=(q,b)=>{const d=data(q.o);if(!d||!d.data)return false;if(d.kind!==3)return true;let n=0,k=0;
    for(let u=0;u<12;u++)for(let v=0;v<5;v++){let X=(b[0]+(b[2]-b[0])*(u+.5)/12-q.f[0])/(q.f[2]-q.f[0]),Y=(b[1]+(b[3]-b[1])*(v+.5)/5-q.f[1])/(q.f[3]-q.f[1]);if(q.fx)X=1-X;if(q.fy)Y=1-Y;
      const j=(Math.min(d.height-1,Math.max(0,Math.floor(Y*d.height)))*d.width+Math.min(d.width-1,Math.max(0,Math.floor(X*d.width))))*4+3;n++;if(d.data[j]>235)k++;}return k/n>.95;};
  const by=new Map();
  items.forEach(t=>{const b=[t.x,t.y-t.h*.7,t.x+t.w,t.y],c=im.filter(q=>q.b[0]<=b[0]+1&&q.b[2]>=b[2]-1&&q.b[1]<=b[1]+1&&q.b[3]>=b[3]-1);if(!c.length)return;
    const S=tx.filter(o=>Math.abs(o.y-t.y)<1.2&&o.x>t.x-1.5&&o.x<t.x+Math.max(t.w-.5,1));if(!S.length||S.some(o=>o.md===3||o.md===7))return;   /* mode 3 = texte de reconnaissance d'un scan : utile, on le garde */
    const last=Math.max(...S.map(o=>o.i)),q=c.find(z=>z.i>last&&solidAt(z,b));if(q){if(!by.has(q))by.set(q,[]);by.get(q).push(t);}});
  const R={hid:new Set(),zones:[]};
  by.forEach((L,q)=>{if((q.b[2]-q.b[0])*(q.b[3]-q.b[1])>W*H*.86&&L.length>7)return;   /* scan de toute la page posé sur son texte reconnu : ce texte est le bon */
    L.forEach(t=>R.hid.add(t));R.zones.push([q.b[0]/W,q.b[1]/H,q.b[2]/W,q.b[3]/H].map(v=>clamp(v,0,1)));});
  return R;
}
/* v101 : où couper une rangée en cases : un trait entre deux mots, ou une colonne qui revient à la même place sur les rangées voisines */
async function colCuts(rows,page,vp,W,H){
  const cuts=new Set(),A=[],pre=new Map();
  rows.forEach(r=>{r.w.sort((a,b)=>a.x0-b.x0);r.w.forEach((w,k)=>{if(!k)return;const a=r.w[k-1],g=(w.x0-a.x1)*W,fs=Math.min(a.h,w.h)*H;pre.set(w,g/fs);if(g>fs*.42&&g<fs*9&&!(k===1&&BULT.test(a.t.trim())&&g<fs*2.2))A.push({r,k,a,w,g,fs});});});
  if(!A.length)return {cuts,RU:null};
  const RU=await pageRules(page,vp);
  A.forEach(o=>{const {r,a,w,g,fs}=o,t=r.bl-o.w.h*.3;
    if(RU.v.some(v=>v[0]>a.x1-.0008&&v[0]<w.x0+.0008&&v[1]<t&&v[2]>t&&(v[3]||g>fs*.8))){cuts.add(w);return;}
    if(g<fs*.95)return;
    const same=rows.some(q=>q!==r&&Math.abs(q.bl-r.bl)<r.h*10&&q.w.some((z,i)=>Math.abs(z.x0-w.x0)*W<1.8&&(i?pre.get(z)>=.95:Math.abs(q.bl-r.bl)<r.h*2.4)));
    if(same)cuts.add(w);});
  return {cuts,RU};
}
const TXT=new Map();   /* clé doc:page → {words,lines,blocks} */
let PDFN=0;
function tkeyOf(V,doc,p){const pdf=V&&V.pdf&&V.pdf[doc];const did=pdf?(pdf._k94id||(pdf._k94id='d'+(++PDFN))):'x';return V.P.id+':'+doc+':'+did+':'+p;}
const TXTR=new Map();  /* v92 : mêmes données, déjà prêtes (lecture immédiate, sans attendre) */
/* v136 : mots écrits DANS les images (tableau en photo, schéma, titre dessiné) → lus gratuitement par Tesseract
   quand on passe la souris / appuie dessus ; ensuite on peut les sélectionner, surligner, traduire, remplacer comme du vrai texte */
const OCRI=new Map(),OCRB=new Set(),OCRS=new WeakMap();let OCRW=null,OCRN=0;
function ocrWorker(){
  if(!OCRW)OCRW=(async()=>{
    if(!window.Tesseract)await new Promise((ok,ko)=>{const s=D.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>ko(new Error('net'));D.head.appendChild(s);});
    return await window.Tesseract.createWorker(['spa','fra'],1);
  })().catch(e=>{OCRW=null;throw e;});
  return OCRW;
}
const inZ=(w,r)=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;return cx>r[0]&&cx<r[2]&&cy>r[1]&&cy<r[3];};
/* images de la page sans (presque) aucun vrai mot dedans */
/* v210 : mots d'un cadre à traduire. Avant : le milieu de la ligne devait être dedans, donc une ligne coupée par le bord du cadre restait en espagnol
   (« Ac anticanales… » oublié, « presinápticos » traduit). Maintenant : ligne touchée = prise, et une case ou un petit paragraphe entamé est pris en entier. */
function zoneWords(T,r,doc,X){
  const S=new Set(T.words.filter(w=>{const h=w.y1-w.y0,l=w.x1-w.x0;return Math.min(w.y1,r[3])-Math.max(w.y0,r[1])>=h*.25&&Math.min(w.x1,r[2])-Math.max(w.x0,r[0])>=l*.3;}).map(w=>w.i));
  if(S.size)splitBlocks(T,X,doc).forEach(b=>{const W=b.lines.flatMap(l=>l.w||[]),n=W.filter(w=>S.has(w.i)).length;if(n&&n<W.length&&(n/W.length>=.4||(b.lines.length<=4&&W.length<=16)))W.forEach(w=>S.add(w.i));});
  return T.words.filter(w=>S.has(w.i));
}
async function ocrZones(doc,p){
  const T=await pageText(doc,p);if(!T)return [];
  if(!T.words.length)return [[0,0,1,1]];   /* page scannée */
  const cv=r=>T.hid.some(z=>z.every((v,i)=>Math.abs(v-r[i])<.01)),big=r=>(r[2]-r[0])*(r[3]-r[1])>.12;   /* v190 : image qui cache un vieux texte, ou grande image avec 2-3 étiquettes posées dessus → lue aussi */
  return (await pageImgs(doc,p)).filter(r=>!r.mask&&(r[2]-r[0])>.06&&(r[3]-r[1])>.025&&(cv(r)||T.words.filter(w=>!w.ocr&&inZ(w,r)).length<(big(r)?12:3))).slice(0,8);
}
function ocrSoon(el,pt){
  if(!el||!pt)return;clearTimeout(OCRS.get(el));
  OCRS.set(el,setTimeout(async()=>{
    const doc=el.dataset.doc||'study',p=+el.dataset.p,Z=await ocrZones(doc,p);
    const z=Z.filter(r=>pt.x>=r[0]&&pt.x<=r[2]&&pt.y>=r[1]&&pt.y<=r[3]).sort((a,b)=>(a[2]-a[0])*(a[3]-a[1])-(b[2]-b[0])*(b[3]-b[1]))[0];
    if(z)ocrPage(el,[z]);   /* v142 : seulement l'image sous la souris (avant : toutes celles de la page, une par une) */
  },220));
}
/* v202 : lignes écrites dans les images d'une page du cours (panneau du QCM), pour la recherche du passage → [{t,r}] ; null = pas possible maintenant, [] = rien à lire */
window.kcOcrStudy=async p=>{
  const V=studyV();if(!V||!V.pdf||!V.pdf.study||VV()!==V&&$('ca-viewer'))return null;const pdf=V.pdf.study,el=pageEl('study',p);if(!el)return null;
  const Z=(await ocrZones('study',p)).filter(r=>(r[2]-r[0])*(r[3]-r[1])>.05).slice(0,3);if(!Z.length)return [];
  el._ocrQ=1;try{await ocrPage(el,Z);}finally{el._ocrQ=0;}
  const V2=studyV();if(!V2||V2.pdf.study!==pdf)return null;
  const vp=(await pdf.getPage(p)).getViewport({scale:1}),W=vp.width,H=vp.height,its=(OCRI.get(tkeyOf(V,'study',p))||[]).slice(),L=[];
  if(!its.length&&!OCRB.size)return null;
  its.sort((a,b)=>a.y-b.y||a.x-b.x).forEach(o=>{let l=null;for(let k=L.length-1;k>=0&&k>L.length-10;k--)if(Math.abs(L[k].y-o.y)<Math.min(L[k].h,o.h)*.5){l=L[k];break;}if(l)l.w.push(o);else L.push({y:o.y,h:o.h,w:[o]});});
  const out=[];L.forEach(l=>{l.w.sort((a,b)=>a.x-b.x);let c=null;l.w.forEach(o=>{if(c&&o.x-(c[c.length-1].x+c[c.length-1].w)<l.h*1.7)c.push(o);else out.push(c=[o]);});});
  const hs=out.map(c=>c[0].h).sort((a,b)=>a-b),hm=hs[hs.length>>1]||10;
  return out.map(c=>{const t=c.map(o=>o.s).join(' ').replace(/^[^\p{L}\d(¿¡<>]+/u,'').trim(),e=c[c.length-1],h0=Math.max(...c.map(o=>o.h)),h=Math.abs(h0-hm)<hm*.3?hm:h0;
    return {t,r:[c[0].x/W,(c[0].y-h*.86)/H,(e.x+e.w)/W,(c[0].y+h*.24)/H].map(v=>+v.toFixed(4))};}).filter(l=>(l.t.match(/\p{L}/gu)||[]).length>=3);
};
const OCRP=new Map();   /* lectures en cours : clé de la zone → promesse */
function ocrPage(el,Z){
  const V=VV(),doc=el.dataset.doc||'study',p=+el.dataset.p;if(!V||!V.pdf[doc]||!Z.length)return Promise.resolve();
  const key=tkeyOf(V,doc,p),zk=r=>key+'#'+r.map(v=>v.toFixed(3)).join(),todo=Z.filter(r=>!OCRB.has(zk(r))),wait=Z.map(r=>OCRP.get(zk(r))).filter(Boolean);
  if(todo.length){todo.forEach(r=>OCRB.add(zk(r)));const pr=ocrPage1(el,todo,V,doc,p,key).catch(()=>{todo.forEach(r=>OCRB.delete(zk(r)));}).finally(()=>todo.forEach(r=>OCRP.delete(zk(r))));todo.forEach(r=>OCRP.set(zk(r),pr));wait.push(pr);}
  return Promise.all(wait);
}
/* v190 : image préparée pour la lecture — surligneur → blanc, traits longs et fins (mots soulignés, cadres) effacés.
   Avant : les phrases surlignées ou soulignées d'une diapo en image n'étaient pas lues (4 lignes sur 9). */
function ocrClean(c){
  const x=c.getContext('2d'),W=c.width,H=c.height,I=x.getImageData(0,0,W,H),d=I.data,min=60,th=7;
  for(let i=0;i<d.length;i+=4){const m=Math.max(d[i],d[i+1],d[i+2]),l=.3*d[i]+.59*d[i+1]+.11*d[i+2];d[i]=d[i+1]=d[i+2]=m>215&&l>140?255:l;}
  const G=new Uint8Array(W*H);for(let i=0;i<G.length;i++)G[i]=d[i*4]<150?1:0;
  for(let Y=0;Y<H;Y++)for(let X=0,a=-1;X<=W;X++){const on=X<W&&G[Y*W+X];if(on){if(a<0)a=X;continue;}
    if(a>=0&&X-a>min){let thin=0;for(let k=1;k<8;k++){const q=a+Math.floor((X-a)*k/8);let n=1;for(let y=Y-1;y>=0&&n<=th&&G[y*W+q];y--)n++;for(let y=Y+1;y<H&&n<=th&&G[y*W+q];y++)n++;if(n<=th)thin++;}   /* bande foncée épaisse (fond de titre) = gardée */
      if(thin>=4)for(let k=a;k<X;k++){const j=(Y*W+k)*4;d[j]=d[j+1]=d[j+2]=255;}}a=-1;}
  x.putImageData(I,0,0);
}
/* v211 : ligne d'écriture de chaque mot d'une image, d'après son encre et ses lettres. Avant : la moyenne donnée par Tesseract pour toute la ligne,
   fausse quand il réunit deux cases d'un tableau → le carré bleu descendait trop bas (« CLONUS »). */
function ocrBase(ws){
  const E=ws.map(o=>{const t=o.text.trim(),H=o.bbox.y1-o.bbox.y0,up=/[ÀÁÂÄÇÈÉÊËÌÍÎÏÑÒÓÔÖÙÚÛÜ]/.test(t)?.92:/[A-Z0-9bdfhklßáéíóúàèìòùâêîôûäëïöüñ()[\]{}\/|!?¡¿%&]/.test(t)?.73:/[tij]/.test(t)?.66:.53,dn=/[gjpqyçÇQ()[\]{}|]/.test(t)?.21:/[,;¿¡]/.test(t)?.13:0,em=H/(up+dn);return {em,b:o.bbox.y1-dn*em};});
  const md=a=>a.slice().sort((p,q)=>p-q)[a.length>>1],m=md(E.map(e=>e.b)),em=md(E.map(e=>e.em));
  return E.map(e=>Math.abs(e.b-m)<em*.3?m:e.b);
}
/* v228 : tableau aux cases de couleur → chaque case est remise en « noir sur blanc » avant la lecture. Avant : seule la colonne grise était lue ;
   le texte blanc sur bleu ou violet, à droite, n'était pas vu (donc pas surlignable). Une case = une zone d'une seule couleur, à peu près rectangulaire. */
function ocrFlat(c){
  const x=c.getContext('2d'),W=c.width,H=c.height,I=x.getImageData(0,0,W,H),d=I.data,T=8,gw=Math.floor(W/T),gh=Math.floor(H/T);if(gw<6||gh<3)return 0;
  const C=new Int32Array(gw*gh).fill(-1);
  for(let v=0;v<gh;v++)for(let u=0;u<gw;u++){const m=new Map();let bk=-1,bn=0;for(let y=1;y<T;y+=2)for(let z=1;z<T;z+=2){const i=((v*T+y)*W+u*T+z)*4,k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|d[i+2]>>4,n=(m.get(k)||0)+1;m.set(k,n);if(n>bn){bn=n;bk=k;}}if(bn>=9)C[v*gw+u]=bk;}
  const near=(a,b)=>Math.abs((a>>8)-(b>>8))<=1&&Math.abs((a>>4&15)-(b>>4&15))<=1&&Math.abs((a&15)-(b&15))<=1,L=new Uint8Array(gw*gh);let n=0;
  for(let s=0;s<C.length;s++){if(L[s]||C[s]<0)continue;const k0=C[s];L[s]=1;const q=[s];let u0=gw,u1=0,v0=gh,v1=0;
    for(let i=0;i<q.length;i++){const t=q[i],u=t%gw,v=(t-u)/gw;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
      [[u-1,v],[u+1,v],[u,v-1],[u,v+1]].forEach(([a,b])=>{if(a<0||b<0||a>=gw||b>=gh)return;const j=b*gw+a;if(!L[j]&&C[j]>=0&&near(C[j],k0)){L[j]=1;q.push(j);}});}
    const w=u1-u0+1,h=v1-v0+1;if(w<5||h<2||q.length<w*h*.5)continue;
    /* couleur exacte du fond ; blanc ou presque = rien à faire */
    const S=[[],[],[]];for(let i=0;i<q.length;i+=Math.max(1,q.length>>7)){const u=q[i]%gw,v=(q[i]-u)/gw,j=((v*T+1)*W+u*T+1)*4;for(let z=0;z<3;z++)S[z].push(d[j+z]);}
    const bg=S.map(a=>a.sort((p,r)=>p-r)[a.length>>1]);if(.3*bg[0]+.59*bg[1]+.11*bg[2]>225)continue;
    const X0=u0*T,X1=Math.min(W,(u1+1)*T),Y0=v0*T,Y1=Math.min(H,(v1+1)*T),D=new Uint16Array((X1-X0)*(Y1-Y0)),hs=new Uint32Array(766);let on=0,o=0;
    for(let y=Y0;y<Y1;y++)for(let z=X0;z<X1;z++){const i=(y*W+z)*4,e=Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2]);D[o++]=e;if(e>60){on++;hs[e]++;}}
    if(on<D.length*.004||on>D.length*.45)continue;let a=on*.2,top=765;while(top>60&&(a-=hs[top])>0)top--;   /* vide, ou photo / dessin : on n'y touche pas */
    o=0;for(let y=Y0;y<Y1;y++)for(let z=X0;z<X1;z++){const i=(y*W+z)*4,g=Math.round(255*(1-clamp((D[o++]-24)/(top*.85-24),0,1)));d[i]=d[i+1]=d[i+2]=g;}
    /* bords de la case : trait, ombre ou filet blanc devenus noirs, et reste de couleur juste dehors → blanc (sinon lus « ls », « | ») */
    const w0=X1-X0,h0=Y1-Y0,wc=z=>{for(let y=Y0;y<Y1;y++){const i=(y*W+z)*4;d[i]=d[i+1]=d[i+2]=255;}},wr=y=>{for(let z=X0;z<X1;z++){const i=(y*W+z)*4;d[i]=d[i+1]=d[i+2]=255;}};
    const fc=z=>{let k=0;for(let y=0;y<h0;y++)if(D[y*w0+z]>60)k++;return k>h0*.4;},fr=y=>{let k=0;for(let z=0;z<w0;z++)if(D[y*w0+z]>60)k++;return k>w0*.4;};
    for(let k=0;k<T+2;k++){if(fc(k))wc(X0+k);if(fc(w0-1-k))wc(X1-1-k);if(fr(k))wr(Y0+k);if(fr(h0-1-k))wr(Y1-1-k);}
    for(let y=Math.max(0,Y0-T);y<Math.min(H,Y1+T);y++)for(let z=Math.max(0,X0-T);z<Math.min(W,X1+T);z++){if(y>=Y0&&y<Y1&&z>=X0&&z<X1){z=X1-1;continue;}const i=(y*W+z)*4;if(Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2])<=60)d[i]=d[i+1]=d[i+2]=255;}
    n++;}
  if(n)x.putImageData(I,0,0);return n;
}
window.kcOcrFlat=ocrFlat;
window.kcOcrClean=ocrClean;   /* v207 : aussi utilisé par kc-ocr.js */
async function ocrPage1(el,Z,V,doc,p,key){
  el.classList.add('k136-ocr');
  try{
    const page=await V.pdf[doc].getPage(p),vp1=page.getViewport({scale:1}),sc=Math.min(3.2,Math.max(1.6,2200/vp1.width)),vp=page.getViewport({scale:sc});
    const cv=D.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
    const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:ctx,viewport:vp,intent:'print',annotationMode:0}).promise;   /* v228 : sans les surlignages et cadres posés sur le PDF (ils gênaient la lecture) */
    const wk=await ocrWorker(),items=[];
    /* v190 : les vrais mots posés sur l'image sont effacés avant la lecture (« reflejo.De » lu d'un bloc) */
    {const T0=await pageText(doc,p),w=cv.width,h=cv.height;(T0?T0.words:[]).forEach(o=>{if(o.ocr)return;const x=Math.floor(o.x0*w),y=Math.floor(o.y0*h),d=ctx.getImageData(clamp(x,0,w-1),clamp(y,0,h-1),1,1).data;ctx.fillStyle=`rgb(${d[0]},${d[1]},${d[2]})`;ctx.fillRect(x,y,Math.ceil((o.x1-o.x0)*w),Math.ceil((o.y1-o.y0)*h));});}
    for(const r of Z){
      const x=Math.max(0,Math.floor(r[0]*cv.width)),y=Math.max(0,Math.floor(r[1]*cv.height)),cw=Math.min(cv.width-x,Math.ceil((r[2]-r[0])*cv.width)),ch=Math.min(cv.height-y,Math.ceil((r[3]-r[1])*cv.height));
      if(cw<24||ch<14)continue;
      const c2=D.createElement('canvas');c2.width=cw;c2.height=ch;c2.getContext('2d').drawImage(cv,x,y,cw,ch,0,0,cw,ch);
      /* v190 : deux lectures — image nettoyée, mots dispersés (phrases soulignées, surlignées) ; puis image d'origine (petites légendes d'un schéma). Page scannée : une seule, comme un texte. */
      const full=cw*ch>cv.width*cv.height*.9,read=async m=>{await wk.setParameters({tessedit_pageseg_mode:m});const {data}=await wk.recognize(c2,{},{blocks:true,text:true});return data.lines||(data.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(g=>g.lines||[]));};
      const okW=o=>{const t=(o.text||'').trim();return t&&/[\p{L}\d]/u.test(t)&&o.confidence>(full?(t.length<3?78:52):t.length<3?88:t.length<5?80:52);};
      ocrFlat(c2);const B=full?null:await read('3');ocrClean(c2);let L=await read(full?'3':'11');
      if(B){const hit=(a,b)=>{const x=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),y=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);return x>1&&y>Math.min(a.y1-a.y0,b.y1-b.y0)*.4;};
        const A=L.flatMap(l=>(l.words||[]).filter(okW)),off=new Set(),add=new Set();
        B.forEach(l=>(l.words||[]).filter(okW).forEach(o=>{const h=A.filter(a=>hit(a.bbox,o.bbox)),w=h.reduce((n,a)=>n+a.bbox.x1-a.bbox.x0,0);if(!h.length)add.add(o);else if(o.confidence>70&&w<(o.bbox.x1-o.bbox.x0)*.75){h.forEach(a=>off.add(a));add.add(o);}}));
        L=L.map(l=>Object.assign({},l,{words:(l.words||[]).filter(o=>!off.has(o))})).concat(B.map(l=>Object.assign({},l,{words:(l.words||[]).filter(o=>add.has(o))})));}
      L.forEach(l=>{
        const ws=(l.words||[]).filter(okW);if(!ws.length)return;
        const hs=ws.map(o=>o.bbox.y1-o.bbox.y0).sort((a,b)=>a-b),hm=hs[hs.length>>1]*1.15,es=ws.map(o=>{MC.font='100px Arial, sans-serif';return (o.bbox.x1-o.bbox.x0)/(MC.measureText(o.text.trim()).width||1)*100;}).sort((a,b)=>a-b),h=Math.max(6,Math.min(hm,es[es.length>>1]*1.04)),BL=ocrBase(ws);
        ws.forEach((o,k)=>items.push({s:o.text.trim(),i0:(y+o.bbox.y0)/sc,i1:(y+o.bbox.y1)/sc,x:(x+o.bbox.x0)/sc,y:(y+BL[k])/sc,w:(o.bbox.x1-o.bbox.x0)/sc,h:h/sc,f:'Arial, sans-serif',fn:null,sb:true,ocr:1}));
      });
    }
    /* un mot déjà écrit en vrai dans le PDF (titre au-dessus d'une image…) n'est pas ajouté une 2e fois */
    {const T0=await pageText(doc,p),W=vp1.width,H=vp1.height,P=T0?T0.words.filter(w=>!w.ocr):[];
      for(let k=items.length-1;k>=0;k--){const o=items[k],b=[o.x/W,(o.y-o.h*.86)/H,(o.x+o.w)/W,(o.y+o.h*.24)/H],a=(b[2]-b[0])*(b[3]-b[1])||1e-9;
        if(P.some(w=>{const ix=Math.min(b[2],w.x1)-Math.max(b[0],w.x0),iy=Math.min(b[3],w.y1)-Math.max(b[1],w.y0);return ix>0&&iy>0&&ix*iy>a*.3;}))items.splice(k,1);}}
    if(items.length){try{localStorage.setItem('kp_ocr_used','1');}catch(e){}const was=(OCRI.get(key)||[]).filter(o=>!items.some(n=>Math.abs(n.x-o.x)<3&&Math.abs(n.y-o.y)<4));OCRI.set(key,was.concat(items));TXT.delete(key);TXTR.delete(key);
      if(!el._ocrQ&&OCRN++<2)htoast('Mots de l’image reconnus : tu peux les sélectionner, surligner ou traduire',3200);
      el.classList.add('k136-ocrok');setTimeout(()=>el.classList.remove('k136-ocrok'),1600);
      if(TDon(doc))tdPage(el);}
  }
  finally{el.classList.remove('k136-ocr');}
}
async function pageText(doc,p){
  const V=VV();if(!V)return null;
  const pdf=V.pdf[doc];if(!pdf)return null;
  /* v94 : la clé dépend du PDF ouvert (les noms de polices « g_d7_f4 » changent à chaque ouverture : avec l'ancien nom, le gras était perdu) */
  const key=tkeyOf(V,doc,p);
  if(TXT.has(key)){const R0=TXTR.get(key);if(!(R0&&R0.miss&&R0.miss.some(fontOk)))return TXT.get(key);TXT.delete(key);TXTR.delete(key);}   /* v93 : police du PDF arrivée depuis → mots remesurés */
  const prom=(async()=>{
    const page=await pdf.getPage(p),vp=page.getViewport({scale:1}),tc=await page.getTextContent();if(window.kcPolice)await window.kcPolice.fix(page,tc,true);if(window._caEngine&&window._caEngine.invFix)await window._caEngine.invFix(page,tc,vp);   /* v228 */
    const W=vp.width,H=vp.height,items=[];let sp=null;   /* v96 : vraie espace écrite dans le PDF → les deux mots ne sont jamais recollés */
    for(const it of tc.items){
      if(it.str&&!it.str.trim()){sp=(it.width||0)>.8?it.transform[5]:null;continue;}
      if(!it.str)continue;const sb=sp!=null&&Math.abs(sp-it.transform[5])<2;sp=/\s$/.test(it.str)?it.transform[5]:null;
      const t=pdfjsLib.Util.transform(vp.transform,it.transform),h=Math.hypot(t[2],t[3])||Math.hypot(t[0],t[1])||8;
      if(Math.abs(t[1])>Math.abs(t[0])*.3)continue;   /* texte vertical : ignoré */
      const w=(it.width||0)*(vp.scale||1)||h*it.str.length*.5;
      items.push({s:it.str,x:t[4],y:t[5],w,h,f:(tc.styles[it.fontName]||{}).fontFamily||'sans-serif',fn:it.fontName,sb});
    }
    const HD=items.length?await hidText(page,vp,items).catch(e=>{console.warn('[v190]',e);return null;}):null;if(HD&&HD.hid.size)for(let k=items.length-1;k>=0;k--)if(HD.hid.has(items[k]))items.splice(k,1);
    (OCRI.get(key)||[]).forEach(o=>items.push(o));   /* v136 : mots lus dans les images (Tesseract) */
    /* mots, avec une largeur mesurée (proportionnelle) */
    const words=[],miss=new Set();
    items.forEach(it=>{
      const emb=fontOk(it.fn);if(!emb&&it.fn)miss.add(it.fn);
      MC.font=`${Math.max(4,Math.round(it.h*2)/2)}px ${emb?`"${it.fn}", `:''}${it.f}`;const tot=MC.measureText(it.s).width||1,k=it.w/tot;let x=it.x;
      const parts=it.s.split(/(\s+)/);let sb=it.sb;
      parts.forEach(pt=>{const w=MC.measureText(pt).width*k;if(pt&&!pt.trim())sb=true;if(pt.trim())words.push({sb:sb&&!(sb=false),t:pt,x0:x/W,y0:(it.y-it.h*.86)/H,x1:(x+w)/W,y1:(it.y+it.h*.24)/H,h:it.h/H,bl:it.y/H,fn:it.fn,ocr:it.ocr||0,i0:it.i0/H,i1:it.i1/H});x+=w;});
    });
    /* lignes : même hauteur de base (v92 : rangées d'abord, puis coupées aux grands écarts — une puce un peu plus basse reste avec son texte) */
    words.sort((a,b)=>a.bl-b.bl||a.x0-b.x0);
    const rows=[];
    words.forEach(w=>{const r=rows.find(r=>Math.abs(r.bl-w.bl)<r.h*.45);if(r)r.w.push(w);else rows.push({bl:w.bl,h:w.h,w:[w]});});
    const lines=[],{cuts,RU}=await colCuts(rows,page,vp,W,H);
    rows.forEach(r=>{r.w.sort((a,b)=>a.x0-b.x0);let cur=null;
      r.w.forEach(w=>{
        if(cur&&!cuts.has(w)){const lw=cur.w[cur.w.length-1],gap=(w.x0-cur.x1)*W,fs=Math.min(lw.h,w.h)*H,bu=cur.w.length===1&&BULT.test(cur.w[0].t.trim()),rt=Math.max(lw.h,w.h)/Math.min(lw.h,w.h);
          /* v96 : un gros numéro à côté d'un petit texte, ou une autre police après un vrai écart = deux cases différentes (tableaux) */
          const cut=!bu&&((rt>1.45&&gap>fs*.5)||(w.fn!==lw.fn&&gap>fs*.95));
          if(!cut&&gap<fs*2.6||(cur.w.length===1&&BULT.test(cur.w[0].t.trim())&&gap<fs*9)){cur.w.push(w);cur.x1=Math.max(cur.x1,w.x1);cur.y0=Math.min(cur.y0,w.y0);cur.y1=Math.max(cur.y1,w.y1);return;}}
        cur={w:[w],x0:w.x0,x1:w.x1,y0:w.y0,y1:w.y1,bl:w.bl,h:w.h};lines.push(cur);});});
    /* morceaux collés (« transici » + « ó » + « n ») → un seul mot */
    lines.forEach(l=>{l.w.sort((a,b)=>a.x0-b.x0);const m=[];
      l.w.forEach(w=>{const z=m[m.length-1];if(z&&!w.sb&&(w.x0-z.x1)*W<Math.max(.6,l.h*H*.12)&&!/[,;:.!?)\]]$/.test(z.t)&&!/^[•▪◦●(\[]/.test(w.t)){z.t+=w.t;z.x1=Math.max(z.x1,w.x1);z.y0=Math.min(z.y0,w.y0);z.y1=Math.max(z.y1,w.y1);if(w.ocr&&z.ocr){z.i0=Math.min(z.i0,w.i0);z.i1=Math.max(z.i1,w.i1);}}else m.push(Object.assign({},w));});
      l.w=m;l.t=m.map(w=>w.t).join(' ');});
    lines.sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
    /* ordre de lecture des mots (pour la sélection) */
    const flat=[];lines.forEach((l,li)=>l.w.forEach(w=>{w.li=li;w.i=flat.length;flat.push(w);}));
    /* paragraphes : lignes qui se suivent (même colonne, écart normal, même taille) */
    const RXB=/^\s*([•▪◦●○■□►▶✓✔➢➤→\-–—·*❖]|\(?\d{1,2}[.)]|[a-h]\)|o(?=\s))\s+/;
    lines.forEach(l=>{const w0=l.w[0],t0=w0.t.trim(),gap=l.w.length>1?(l.w[1].x0-w0.x1)*W:0,fs=l.h*H;
      l.bul=l.w.length>1&&BULT.test(t0)&&gap>fs*(/^[o\-–—]$/.test(t0)?.55:.15);l.tx0=l.bul?l.w[1].x0:l.x0;});
    const isB=l=>RXB.test(l.t)&&(l.bul||!/^\s*[o\-–—]\s/.test(l.t));
    /* v94 : police principale de chaque ligne (sans la puce) — un titre en gras n'est plus collé au paragraphe d'avant */
    lines.forEach(l=>{const c=new Map();l.w.forEach((w,k)=>{if(k===0&&l.bul)return;if(w.fn)c.set(w.fn,(c.get(w.fn)||0)+w.t.length);});l.fn=[...c.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||null;});
    const blocks=[],bOf=new Map();
    lines.forEach((l,li)=>{
      /* v92 : plus strict — titre « … : » fermé, ligne courte = fin de paragraphe, retrait différent = autre paragraphe */
      const low=/^[a-záéíóúñüàèçâêîôû(«"¿¡]/.test(l.t);
      /* v94 : seulement la ligne juste au-dessus (dans la même colonne) peut continuer — avant, le 1er paragraphe trouvé gagnait
         (« Transverso del abdomen » + la ligne suivante se collaient au paragraphe « Inervación » → texte traduit superposé) */
      let z=null;for(let k=li-1;k>=0;k--){const c=lines[k];if(c.y1<=l.y0+c.h*.35&&c.x0<l.x1&&c.x1>l.x0&&(!z||c.y1>z.y1+.001))z=c;if(z&&c.y1<z.y0-.05)break;}
      const b=z&&bOf.get(z);
      let ok=!!b&&b.lines[b.lines.length-1]===z;
      if(ok){const gap=l.y0-z.y1;
        if(b.closed||!(gap>-z.h*.3&&gap<Math.max(z.h,l.h)*.95&&Math.abs(l.h-z.h)<z.h*.22&&l.x0<z.x1&&l.x1>z.x0)||isB(l))ok=false;
        else if(RU&&RU.h.some(q=>q[0]>z.bl&&q[0]<l.bl-l.h*.45&&q[1]<Math.min(z.x1,l.x1)-.004&&q[2]>Math.max(z.x0,l.x0)+.004))ok=false;   /* v101 : trait de tableau entre les deux lignes */
        else if(/:\s*$/.test(z.t)&&!low)ok=false;
        else if(!low&&l.fn&&z.fn&&l.fn!==z.fn)ok=false;   /* autre police (titre en gras…) = autre paragraphe */
        else{const f0=b.lines[0],al=Math.abs(l.x0-z.x0)<.02||Math.abs(l.x0-z.tx0)<.02||(f0.w[1]&&Math.abs(l.x0-f0.w[1].x0)<.02)||(low&&Math.abs(l.x0-b.x0)<.06);
          if(!al)ok=false;else if(!low&&l.x1>z.x1+.08)ok=false;}}
      if(ok){b.lines.push(l);b.x0=Math.min(b.x0,l.x0);b.x1=Math.max(b.x1,l.x1);b.y1=Math.max(b.y1,l.y1);bOf.set(l,b);}
      else{const nb={lines:[l],x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1,h:l.h};blocks.push(nb);bOf.set(l,nb);}
    });
    blocks.forEach(b=>{let s='';b.lines.forEach(l=>{s=!s?l.t:/[a-záéíóúñ]-$/i.test(s)?s.slice(0,-1)+l.t:s+' '+l.t;});b.raw=s;b.t=fixText(s);});
    const R={words:flat,lines,blocks:blocks.filter(b=>b.t.length>1),W,H,miss:[...miss],hid:HD?HD.zones:[]};TXTR.set(key,R);return R;
  })();
  TXT.set(key,prom);
  return prom;
}

/* ═════════════════════ 1. Traduction ═════════════════════ */
const LANGS=[['fr','Français'],['es','Español'],['en','English'],['pt','Português'],['it','Italiano'],['de','Deutsch'],['ar','العربية (arabe)'],['nl','Nederlands'],['ca','Català'],['eu','Euskara (basque)'],['gl','Galego'],['ro','Română'],['pl','Polski'],['tr','Türkçe'],['ru','Русский (russe)'],['uk','Українська (ukrainien)'],['zh-CN','中文 (chinois)'],['ja','日本語 (japonais)'],['ko','한국어 (coréen)'],['hi','हिन्दी (hindi)'],['bn','বাংলা (bengali)'],['ur','اردو (ourdou)'],['fa','فارسی (persan)'],['he','עברית (hébreu)'],['el','Ελληνικά (grec)'],['sv','Svenska'],['no','Norsk'],['da','Dansk'],['fi','Suomi'],['cs','Čeština'],['sk','Slovenčina'],['hu','Magyar'],['bg','Български (bulgare)'],['sr','Српски (serbe)'],['hr','Hrvatski'],['sl','Slovenščina'],['sq','Shqip (albanais)'],['lt','Lietuvių'],['lv','Latviešu'],['et','Eesti'],['vi','Tiếng Việt'],['th','ไทย (thaï)'],['id','Bahasa Indonesia'],['ms','Bahasa Melayu'],['tl','Filipino'],['sw','Kiswahili'],['am','አማርኛ (amharique)'],['yo','Yorùbá'],['wo','Wolof'],['ber','Tamazight (berbère)'],['hy','Հայերեն (arménien)'],['ka','ქართული (géorgien)'],['az','Azərbaycan'],['kk','Қазақ'],['uz','Oʻzbek'],['ta','தமிழ் (tamoul)'],['te','తెలుగు (télougou)'],['pa','ਪੰਜਾਬੀ (pendjabi)'],['ht','Kreyòl ayisyen'],['la','Latina']];
const LN=c=>(LANGS.find(l=>l[0]===c)||[c,c])[1];
const TRS={lang:LS('kp_k91_lang','fr'),eng:LS('kp_k91_eng','google'),hover:(()=>{try{if(!localStorage.getItem('kp_v132_hv')){localStorage.setItem('kp_v132_hv','1');localStorage.setItem('kp_k91_hover','0');}}catch(e){}return LS('kp_k91_hover','0')==='1';})()};   /* v132 : la traduction au survol est remise sur « non » une fois (elle se déclenchait en sélectionnant) */
function hkey(to,s,eng){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (eng==='gemini'?'g:':'2:')+to+':'+h.toString(36)+':'+s.length;}
const MEM=new Map();
/* v210 : langue d'une page, d'après ses petits mots. Google la devine case par case et se trompe sur les textes courts
   (« Ac anticanales de Ca++ » pris pour du français → pas traduit) : on lui donne alors la langue de la page. */
const STOP={es:'el los las del y con por para una más es son que en se su al lo como años sueño también según',fr:'le les des du et avec par pour une plus est sont que dans se sa au ce comme ans aussi selon qui sur',en:'the of and with by for a more is are that in to its at as years also from on which',pt:'o os as do da e com por para uma mais é são que em se sua ao não anos também',it:'il lo gli della del e con per una più è sono che in si sua al non anni anche',de:'der die das und mit von für eine ist sind dass im zu nicht auch auf den',ca:'el els les del i amb per una més és són que en es seva al anys també'};
const STP=Object.fromEntries(Object.entries(STOP).map(([k,v])=>[k,new Set(v.split(' '))])),DLG=new Map();
function langOfWords(W){const c={};let n=0;for(const w of W){const t=w.toLowerCase().replace(/[^\p{L}]+/gu,'');if(!t)continue;n++;for(const k in STP)if(STP[k].has(t))c[k]=(c[k]||0)+1;if(/ñ|ción$|ciones$/.test(t))c.es=(c.es||0)+1.2;if(/tion$/.test(t)&&!/ción/.test(t)){c.fr=(c.fr||0)+.4;c.en=(c.en||0)+.4;}if(/ção$|ções$/.test(t))c.pt=(c.pt||0)+1.2;}
  const o=Object.entries(c).sort((a,b)=>b[1]-a[1]);return o.length&&o[0][1]>=3&&(!o[1]||o[0][1]>=o[1][1]*1.25)?o[0][0]:'';}
function pageLang(T,doc){const V=VV(),k=(V&&V.P&&V.P.id||'')+doc;if(T._lg==null)T._lg=langOfWords(T.words.map(w=>w.t));if(T._lg){const m=DLG.get(k)||{};m[T._lg]=(m[T._lg]||0)+T.words.length;DLG.set(k,m);return T._lg;}
  const m=DLG.get(k);if(m)return Object.entries(m).sort((a,b)=>b[1]-a[1])[0][0];
  /* page presque sans phrases (tableau) : on regarde les autres pages déjà lues du même document */
  const W=[];for(const [q,t] of TXTR){if(t&&t.words&&String(q).includes(V&&V.P&&V.P.id||'\u0000'))W.push(...t.words.map(w=>w.t));if(W.length>4000)break;}return W.length?langOfWords(W):'';}
/* v210 : mots seuls d'un tableau que Google traduit mal sans la phrase autour (« Pupilas » → « Élèves », « ROT » → « POURRIR ») */
const GLO={es:{fr:(()=>{const o={};('rot=ROT;pupila=pupille;pupilas=pupilles;decremento=décrément;incremento=incrément;reposo=repos;sueño=sommeil;autonómico=autonome;autonómica=autonome;debilidad=faiblesse;mejora=amélioration;empeora=aggravation;frec=fréq.;alta frecuencia=haute fréquence;baja frecuencia=basse fréquence;musc proximal=muscles proximaux;musc distal=muscles distaux;del tumor=de la tumeur;soporte vital=assistance vitale;marcha=marche;fuerza=force;sensibilidad=sensibilité;reflejos=réflexes;clínica=signes cliniques;tratamiento=traitement;pronóstico=pronostic;pruebas=examens;varón=homme;varones=hommes;mujer=femme;mujeres=femmes;lactante=nourrisson;lactantes=nourrissons;acv=AVC;tac=TDM;rm=IRM;rmn=IRM;tce=TCE;lcr=LCR;pic=PIC;emg=EMG;eng=ENG;snc=SNC;snp=SNP;hta=HTA;epoc=BPCO;mmii=MI;mmss=MS;miembros inferiores=membres inférieurs;miembros superiores=membres supérieurs;dolor=douleur;tono=tonus;tos=toux;esputo=crachats;rodilla=genou;cadera=hanche;hombro=épaule;tobillo=cheville;codo=coude;muñeca=poignet;rótula=rotule;sí=oui;no=non;leve=léger;grave=grave;aguda=aiguë;agudo=aigu;crónica=chronique;crónico=chronique;derecha=droite;izquierda=gauche;vejiga=vessie;llenado=remplissage;vaciado=vidange;micción=miction;urgencia=urgence').split(';').forEach(p=>{const [a,b]=p.split('=');o[a]=b;});return o;})()}};
function gloss(t,from,to){const G=(GLO[from]||{})[to];if(!G||t.length>46)return null;const one=s=>{const m=s.match(/^(\s*)(.*?)([\s.:;]*)$/),k=m[2].toLowerCase();if(!Object.prototype.hasOwnProperty.call(G,k))return null;let v=G[k];if(m[2].length>1&&m[2]===m[2].toUpperCase())v=v.toUpperCase();else if(/^\p{Lu}/u.test(m[2]))v=v[0].toUpperCase()+v.slice(1);return m[1]+v+m[3];};
  const w=one(t);if(w!=null)return w;const P=t.split(/(,\s*)/);if(P.length<3)return null;const o=P.map((x,i)=>i%2?x:one(x));return o.some(x=>x==null)?null:o.join('');}
async function gtx(text,to,from){
  const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl='+(from||'auto')+'&tl='+encodeURIComponent(to)+'&dt=t&q='+encodeURIComponent(text));
  if(!r.ok)throw new Error('google '+r.status);const j=await r.json();
  return {t:(j[0]||[]).map(x=>x&&x[0]||'').join(''),from:j[2]||''};
}
/* v96 : beaucoup plus rapide — jusqu'à 120 paragraphes par appel (POST), plusieurs appels en même temps, balises de style gardées par Google */
const gEsc=t=>String(t).split(/(<\/?a(?:\s+i=\d+)?>)/).map((x,i)=>i%2?x:x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join('');
let GBACK=0;
async function gtxPost(texts,to,from,LG){
  const r=await fetch('https://translate.googleapis.com/translate_a/t?client=gtx&sl='+(from||'auto')+'&tl='+encodeURIComponent(to)+'&format=html',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:texts.map(t=>'q='+encodeURIComponent(gEsc(t))).join('&')});
  if(!r.ok){if(r.status===429)GBACK=Date.now()+20000;throw new Error('google '+r.status);}
  let j=await r.json();if(texts.length===1&&Array.isArray(j)&&typeof j[0]==='string')j=[j];
  if(!Array.isArray(j)||j.length!==texts.length)throw new Error('google réponse');
  if(LG)j.forEach((x,k)=>{LG[k]=Array.isArray(x)?x[1]:'';});
  return j.map((x,k)=>{const t=Array.isArray(x)?x[0]:x;return /<a i=\d+>/.test(texts[k])?t:unEnt(String(t).replace(/<\/?[a-z][^>]*>/gi,''));});
}
async function gtxOld(texts,to){
  const out=new Array(texts.length);let i=0;
  while(i<texts.length){
    let j=i,len=0;const grp=[];
    while(j<texts.length&&grp.length<24){const e=encodeURIComponent(texts[j]).length+6;if(grp.length&&len+e>6800)break;grp.push(texts[j]);len+=e;j++;}
    let ok=false;
    if(grp.length>1){try{const g=await gtx(grp.join('\n\n'),to);const parts=g.t.split(/\n\s*\n/).map(x=>x.trim());if(parts.length===grp.length){parts.forEach((t,k)=>out[i+k]=t);ok=true;}}catch(e){}}
    if(!ok){await Promise.all(grp.map(async(t,k)=>{try{out[i+k]=(await gtx(t,to)).t;}catch(e){out[i+k]=null;}}));}
    i=j;
  }
  return out;
}
async function pool(list,n,fn){let k=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(k<list.length){const i=k++;await fn(list[i],i);}}));}
/* v210 : abréviations de cours écrites en entier avant d'être traduites (« Ac anticanales » = anticuerpos, pas un sigle) */
const ABR=t=>t.replace(/\bAc(?=\.? anti)\.?/g,'Anticuerpos').replace(/\bMusc\b\.?/g,'Músculos').replace(/\bfrec\b\.?/g,'frecuente');
async function gtxMany(texts,to,from){
  if(from==='es'&&to!=='es')texts=texts.map(ABR);
  const out=new Array(texts.length),ch=[];let cur=null;
  texts.forEach((t,i)=>{const l=t.length+4;if(!cur||cur.ix.length>=120||cur.len+l>9000){cur={ix:[],len:0};ch.push(cur);}cur.ix.push(i);cur.len+=l;});
  await pool(ch,4,async c=>{const T=c.ix.map(i=>texts[i]),LG=[];let r=null;
    if(Date.now()>GBACK){try{r=await gtxPost(T,to,null,LG);}catch(e){}}
    if(!r)r=await gtxOld(T,to).catch(()=>T.map(()=>null));
    c.ix.forEach((i,k)=>{out[i]=r[k];});
    /* v210 : langue mal devinée → on redemande ces cases-là avec la langue de la page */
    if(from&&from!==to){const same=(a,b)=>a.replace(/<[^>]*>|\s/g,'').toLowerCase()===String(b||'').replace(/<[^>]*>|\s/g,'').toLowerCase(),R=T.map((t,k)=>k).filter(k=>r[k]!=null&&/\p{L}{3}/u.test(T[k])&&T[k].length<90&&(same(T[k],r[k])||(LG[k]&&LG[k]!==from&&LG[k]!=='gl'&&LG[k]!=='ca'&&LG[k]!==to&&T[k].length<40)));
      if(R.length)try{const z=await gtxPost(R.map(k=>T[k]),to,from);R.forEach((k,n)=>{if(z[n])out[c.ix[k]]=z[n];});}catch(e){}}});
  /* v210 : rien ne reste en route. Google refuse parfois quand on demande beaucoup d'un coup : on patiente et on redemande seulement ce qui manque */
  for(let n=0;n<3;n++){const M=out.map((t,i)=>t==null&&texts[i]?i:-1).filter(i=>i>=0);if(!M.length||!navigator.onLine)break;await new Promise(r=>setTimeout(r,[500,1500,3500][n]));
    let g=null;try{g=n?await gtxAlt(M.map(i=>texts[i]),to,from):await gtxPost(M.map(i=>texts[i]),to);}catch(e){}if(!g)g=await gtxOld(M.map(i=>texts[i]),to).catch(()=>[]);M.forEach((i,k)=>{if(g[k]!=null)out[i]=g[k];});}
  return out;
}
/* 2e adresse de Google, quand la première refuse */
async function gtxAlt(texts,to,from){const r=await fetch('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl='+(from||'auto')+'&tl='+encodeURIComponent(to)+'&'+texts.map(t=>'q='+encodeURIComponent(t.replace(/<[^>]*>/g,''))).join('&'));if(!r.ok)throw new Error('google '+r.status);const j=await r.json();if(!Array.isArray(j)||j.length!==texts.length)throw new Error('google réponse');return j.map(x=>Array.isArray(x)?x[0]:x);}
let GEM_MODEL=null,GEM_T=1,GEM_OFF=0;
async function gemModel(key){
  if(GEM_MODEL)return GEM_MODEL;
  try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key='+encodeURIComponent(key));const j=await r.json();
    const ok=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/',''));
    const v=n=>parseFloat(n.split('-')[1])||0;
    /* v96 : la version « flash-lite » d'abord : 2 à 4 × plus rapide pour traduire */
    const lite=ok.filter(n=>/^gemini-[\d.]+-flash-lite$/.test(n)).sort((a,b)=>v(b)-v(a)),fl=ok.filter(n=>/^gemini-[\d.]+-flash$/.test(n)).sort((a,b)=>v(b)-v(a));
    GEM_MODEL=lite[0]||fl[0]||'gemini-2.5-flash-lite';}catch(e){GEM_MODEL='gemini-2.5-flash-lite';}
  return GEM_MODEL;
}
async function gemCall(key,model,grp,to,ctx){
  const prompt=`Tu es un traducteur médical professionnel. Traduis en ${LN(to)} les passages suivants, tirés ${ctx||'d’un cours'} pour des étudiants en kinésithérapie / santé.
Règles : sens exact et naturel (pas de mot à mot), terminologie médicale correcte dans la langue cible, garde les nombres, dates, sigles, noms propres et la ponctuation utile ; un passage déjà dans la langue cible reste tel quel ; si un mot du PDF est abîmé, devine le mot correct.
Certains passages contiennent des balises <a i=0>…</a> qui marquent des mots en couleur / gras : garde EXACTEMENT ces balises autour des mots traduits correspondants.
Réponds UNIQUEMENT avec un tableau JSON de ${grp.length} chaînes, dans le même ordre.
${JSON.stringify(grp)}`;
  const go=async think=>{const ac=new AbortController(),to2=setTimeout(()=>ac.abort(),25000);
    try{const gc={temperature:.1,responseMimeType:'application/json'};if(think)gc.thinkingConfig={thinkingBudget:0};
      return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:gc})});}finally{clearTimeout(to2);}};
  let r=await go(GEM_T);if(r.status===400&&GEM_T){GEM_T=0;r=await go(0);}
  if(!r.ok){if(r.status===429)GEM_OFF=Date.now()+30000;throw new Error('gemini '+r.status);}
  const j=await r.json(),txt=((j.candidates||[])[0]||{}).content?.parts?.map(p=>p.text).join('')||'[]';
  let arr=[];try{arr=JSON.parse(txt);}catch(e){const m=txt.match(/\[[\s\S]*\]/);arr=m?JSON.parse(m[0]):[];}
  if(arr.length!==grp.length)throw new Error('gemini réponse incomplète');
  return arr.map(x=>typeof x==='string'?x:null);
}
async function gemMany(texts,to,ctx){
  const key=LS('kcu_gemini_key','');if(!key)throw new Error('pas de clé Gemini');
  if(Date.now()<GEM_OFF)throw new Error('limite Gemini, réessai dans un instant');
  const model=await gemModel(key),out=new Array(texts.length),ch=[];let err=null;
  for(let i=0;i<texts.length;i+=22)ch.push(i);
  await pool(ch,3,async i=>{const grp=texts.slice(i,i+22);try{(await gemCall(key,model,grp,to,ctx)).forEach((t,k)=>{out[i+k]=t;});}catch(e){err=e;}});
  if(out.every(t=>t==null)&&err)throw err;
  return out;
}
/* traduit une liste de textes (cache mémoire + IndexedDB) ; un texte déjà en route n'est pas redemandé */
const PEND=new Map();
async function cached(src,keys){
  const out=new Array(src.length);keys.forEach((k,i)=>{if(!src[i]){out[i]='';return;}if(MEM.has(k))out[i]=MEM.get(k);});
  const miss=keys.map((k,i)=>out[i]==null?i:-1).filter(i=>i>=0);
  if(miss.length){const got=await idbGetMany(miss.map(i=>keys[i]));miss.forEach((i,k)=>{if(got[k]!=null&&!(got[k]===src[i]&&/\p{L}{3}/u.test(src[i]))){out[i]=got[k];MEM.set(keys[i],got[k]);}});}
  return out;
}
async function trCached(texts,to,eng){const src=texts.map(t=>fixText(t));return cached(src,src.map(s=>hkey(to,s,eng||'google')));}
async function translate(texts,to,opt){
  opt=opt||{};const eng=opt.eng||TRS.eng;
  const src=texts.map(t=>fixText(t)),keys=src.map(s=>hkey(to,s,eng)),out=await cached(src,keys);
  const need=[],wait=[],seen=new Map();
  keys.forEach((k,i)=>{if(out[i]!=null)return;if(PEND.has(k))wait.push(i);else if(seen.has(k))wait.push(i);else{seen.set(k,i);need.push(i);}});
  if(need.length){
    const job=(async()=>{
      let res=null;
      if(eng==='gemini'){try{res=await gemMany(need.map(i=>src[i]),to,opt.ctx);}catch(e){console.warn('[v91] gemini',e);if(!opt.quiet)notify('Gemini indisponible ('+e.message+') : Google Traduction utilisé','err');}}
      const real=new Array(need.length).fill(true);
      if(!res)res=new Array(need.length).fill(null);
      const bad=res.map((t,k)=>t==null?k:-1).filter(k=>k>=0);
      if(bad.length){const g=eng==='gemini'?await translate(bad.map(k=>src[need[k]]),to,{eng:'google',quiet:true,from:opt.from}):await gtxMany(bad.map(k=>src[need[k]]),to,opt.from);bad.forEach((k,z)=>{res[k]=g[z];if(eng==='gemini')real[k]=false;});}
      const put=[];need.forEach((i,k)=>{const t=res[k];if(t!=null){out[i]=t;if(real[k]){MEM.set(keys[i],t);put.push([keys[i],t]);}}});
      if(put.length)idbPutMany(put);
      return new Map(need.map((i,k)=>[keys[i],res[k]]));
    })();
    need.forEach(i=>PEND.set(keys[i],job));
    try{await job;}finally{need.forEach(i=>{if(PEND.get(keys[i])===job)PEND.delete(keys[i]);});}
    wait.forEach(i=>{if(seen.has(keys[i]))out[i]=out[seen.get(keys[i])];});
  }
  for(const i of wait){if(out[i]!=null)continue;const j=PEND.get(keys[i]);if(j){try{out[i]=(await j).get(keys[i]);}catch(e){}}if(out[i]==null&&MEM.has(keys[i]))out[i]=MEM.get(keys[i]);}
  return out;
}
/* un mot : les autres sens possibles (dictionnaire de Google) */
async function wordInfo(w,to){
  try{const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(to)+'&dt=t&dt=bd&q='+encodeURIComponent(w));const j=await r.json();
    return {t:(j[0]||[]).map(x=>x&&x[0]||'').join(''),from:j[2]||'',alts:(j[1]||[]).map(g=>({pos:g[0],w:(g[1]||[]).slice(0,6)}))};}catch(e){return null;}
}
window.kcTranslateHQ=translate;

/* ── traduction du document entier : texte traduit posé sur la page ── */
const TD={};   /* état par projet : {course:bool, annale:bool, lang} */
function tdState(){const V=VV();if(!V)return null;const id=V.P.id;if(!TD[id])TD[id]=Object.assign({course:false,annale:false,lang:TRS.lang},J('kp_k91_td',{})[id]||{});return TD[id];}
function tdSave(){const V=VV();if(!V)return;const all=J('kp_k91_td',{});all[V.P.id]=tdState();SS('kp_k91_td',JSON.stringify(all));}
function sampleColors(cv,b){
  try{
    const x=Math.floor(b.x0*cv.width),y=Math.floor(b.y0*cv.height),w=Math.max(2,Math.ceil((b.x1-b.x0)*cv.width)),h=Math.max(2,Math.ceil((b.y1-b.y0)*cv.height));
    const d=cv.getContext('2d').getImageData(x,y,w,h).data;const st=Math.max(1,Math.floor(d.length/4/1600));
    const px=[];for(let i=0;i<d.length;i+=4*st)px.push([d[i],d[i+1],d[i+2]]);
    const lum=c=>.299*c[0]+.587*c[1]+.114*c[2];
    px.sort((a,b)=>lum(b)-lum(a));
    const bgs=px.slice(0,Math.max(1,Math.floor(px.length*.35)));const bg=[0,1,2].map(k=>Math.round(bgs.reduce((s,c)=>s+c[k],0)/bgs.length));
    const dist=c=>Math.abs(c[0]-bg[0])+Math.abs(c[1]-bg[1])+Math.abs(c[2]-bg[2]);
    const ink=px.filter(c=>dist(c)>120);let fg=[30,30,34];
    if(ink.length){ink.sort((a,b)=>dist(b)-dist(a));const top=ink.slice(0,Math.max(1,Math.floor(ink.length*.4)));fg=[0,1,2].map(k=>Math.round(top.reduce((s,c)=>s+c[k],0)/top.length));}
    return {bg:`rgb(${bg})`,fg:`rgb(${fg})`};
  }catch(e){return {bg:'#fff',fg:'#222'};}
}
/* ═════ v92 : traduction « même format » — chaque mot garde sa couleur, son gras, son surlignage, la police d'origine ═════ */
const FONTS=new Map();
function fontInfo(page,fn){
  if(!fn)return null;if(FONTS.has(fn))return FONTS.get(fn);
  let o=null;
  try{if(page&&page.commonObjs&&page.commonObjs.has(fn)){const F=page.commonObjs.get(fn),nm=String(F.name||'').replace(/^[A-Z]{6}\+/,'');
    o={fam:nm.split(/[-,]/)[0].replace(/(MT|PS|Std|Pro)$/,''),bold:!!F.bold||!!F.black||/bold|black|heavy|semibold|demi/i.test(nm),it:!!F.italic||/italic|oblique/i.test(nm),serif:/times|serif|garamond|georgia|cambria|minion|palatino|book ?antiqua/i.test(nm)&&!/sans/i.test(nm)};}}catch(e){}
  if(o)FONTS.set(fn,o);return o;
}
const FAM={dejavusans:"'DejaVu Sans',Verdana",dejavuserif:"'DejaVu Serif',Georgia",calibri:"Calibri,Carlito",cambria:"Cambria,Caladea",arial:"Arial,Arimo",helvetica:"'Helvetica Neue',Helvetica,Arial",timesnewroman:"'Times New Roman',Tinos,Times",times:"'Times New Roman',Tinos,Times",verdana:"Verdana",tahoma:"Tahoma",georgia:"Georgia",garamond:"Garamond,'EB Garamond'",segoeui:"'Segoe UI'",candara:"Candara",centurygothic:"'Century Gothic'",trebuchet:"'Trebuchet MS'",opensans:"'Open Sans'",roboto:"Roboto",lato:"Lato"};
function famCss(f){
  const n=gName(f&&f.fam)||(f&&f.fam)||'',k=n.toLowerCase().replace(/[^a-z]/g,''),hit=Object.keys(FAM).find(x=>k.startsWith(x));
  const base=hit?FAM[hit]:(n?`'${n.replace(/['"]/g,'')}'`:'');
  return (base?base+',':'')+(f&&f.serif?"Georgia,'Times New Roman',serif":"'Segoe UI','Helvetica Neue',Arial,sans-serif");
}
/* v101 : beaucoup de cours sont écrits avec des polices Google (Poppins, Montserrat…) → la vraie police est chargée quand on modifie leur texte */
const GF=['Poppins','Montserrat','Open Sans','Roboto','Roboto Condensed','Lato','Raleway','Nunito','Nunito Sans','Inter','Source Sans 3','Ubuntu','Oswald','Merriweather','Playfair Display','PT Sans','PT Serif','Noto Sans','Noto Serif','Work Sans','Quicksand','Mulish','Rubik','DM Sans','Barlow','Josefin Sans','Comfortaa','League Spartan','Manrope','Karla','Cabin','Titillium Web','Fira Sans','Exo 2','Dosis','Anton','Bebas Neue','Lora','Crimson Text','EB Garamond','Libre Baskerville','Libre Franklin','Archivo','Public Sans','Plus Jakarta Sans','Outfit','Sora','Urbanist','Red Hat Display','Figtree','Lexend','Maven Pro','Asap','Varela Round','Heebo','IBM Plex Sans','Arimo','Tinos','Carlito','Caladea','Roboto Slab','Bitter','Space Grotesk','Jost','Hind','Kanit','Prompt','Overpass','Assistant','Catamaran','Questrial','Barlow Condensed','PT Sans Narrow','Arvo','Zilla Slab','Cormorant Garamond','Source Serif 4','Alegreya Sans','Albert Sans','Be Vietnam Pro','Gelasio','Cousine','Signika','Abhaya Libre','Archivo Narrow','Schibsted Grotesk','Hanken Grotesk','Onest','Instrument Sans','Geist','Didact Gothic','Tenor Sans','Fredoka','Baloo 2','Abril Fatface','DM Serif Display','Yanone Kaffeesatz','Encode Sans','Mukta','Oxygen','Cairo','Tajawal','Sarabun','Merriweather Sans','Alegreya','Vollkorn','Cardo','Spectral','Domine','Noticia Text','Caveat','Pacifico','Atkinson Hyperlegible'];
const GFK=new Map(GF.map(n=>[n.toLowerCase().replace(/[^a-z0-9]/g,''),n]));GFK.set('sourcesanspro','Source Sans 3');
const GFP=new Map();
function gName(n){const k=String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');return GFK.get(k)||GFK.get(k.replace(/(roman|regular|medium|semibold|extrabold|bold|light|thin|black|italic|vf|variable)+$/,''))||null;}
function gFont(fam){
  const m=String(fam||'').split(',').map(s=>gName(s.replace(/['"]/g,'').trim())).find(Boolean);if(!m)return Promise.resolve();
  /* v174 : une police sans italique ou sans gras refuse l'adresse complète → on essaie plus simple (avant : elle n'était jamais chargée) */
  if(!GFP.has(m))GFP.set(m,new Promise(res=>{const V=[':ital,wght@0,400;0,700;1,400;1,700',':wght@400;700',''];let k=/^(Anton|Bebas Neue|Varela Round|Questrial|Abril Fatface|Pacifico|Didact Gothic|Tenor Sans)$/.test(m)?2:/^(Oswald|Quicksand|Comfortaa|League Spartan|Dosis|Manrope|Outfit|Sora|Lexend|Maven Pro|Heebo)$/.test(m)?1:0;
    (function go(){const l=D.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+m.replace(/ /g,'+')+V[k]+'&display=swap';
    l.onload=()=>Promise.all([400,700].map(w=>D.fonts.load(`${w} 16px "${m}"`).catch(()=>{}))).then(()=>res());l.onerror=()=>{l.remove();if(++k<V.length)go();else res();};D.head.appendChild(l);})();}));
  return GFP.get(m);
}
/* v174 : la police d'un morceau de page, même si le PDF cache son nom (« 9 », « 11 »… → Inter) : js/kc-fonts.js la reconnaît à la largeur de ses lettres. null = vraiment inconnue */
const FCLN={Carlito:'calibri',Arimo:'arial',Tinos:'timesnewroman',Caladea:'cambria'},SERF=/serif|slab|times|tinos|caladea|georgia|gelasio|garamond|merriweather$|playfair|lora|crimson|baskerville|bitter|arvo|abhaya|alegreya$|vollkorn|cardo|spectral|domine|noticia|abril/i;
function famOf(f,fn){
  const n=String(f&&f.fam||'').toLowerCase().replace(/[^a-z]/g,'');
  if(n&&(gName(f.fam)||Object.keys(FAM).some(x=>n.startsWith(x))))return famCss(f).replace(/"/g,"'");
  const r=window.kcFontId?window.kcFontId(fn,f?!!f.bold:null):null;if(!r)return null;
  if(FCLN[r.n])return FAM[FCLN[r.n]]+(SERF.test(r.n)?',serif':',sans-serif');
  return `'${r.n}',`+(SERF.test(r.n)?"Georgia,'Times New Roman',serif":r.n==='Cousine'?"'Courier New',monospace":"'Helvetica Neue',Arial,sans-serif");
}
/* police de chaque paragraphe ; un inconnu prend celle qui domine la page */
function groupFams(el,G){
  const c=new Map();G.forEach(g=>{g._fam=famOf(g.fn&&g.fnf||g.font,g.fn);g._fx=!!g._fam;if(g._fam)c.set(g._fam,(c.get(g._fam)||0)+g.runs.reduce((a,r)=>a+r.t.length,0));});
  const top=[...c.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0];let dv=null;
  G.forEach(g=>{if(!g._fam)g._fam=top||(dv=dv||docFont(el,G));});
  return [...new Set(G.map(g=>g._fam))];
}
let WEBF=false;
function webFonts(){if(WEBF)return;WEBF=true;try{const l=D.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Caladea:ital,wght@0,400;0,700;1,400&display=swap';D.head.appendChild(l);}catch(e){}}
/* pixels de la page dessinée (lus une seule fois par rendu) */
function pxData(cv){
  if(cv._k91px&&cv._k91px.w===cv.width&&cv._k91px.h===cv.height)return cv._k91px;
  let d=null;try{d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;}catch(e){}
  cv._k91px={d,w:cv.width,h:cv.height};return cv._k91px;
}
const q4=c=>(c[0]>>4)<<8|(c[1]>>4)<<4|(c[2]>>4);
const dst=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
const lumi=c=>.299*c[0]+.587*c[1]+.114*c[2];
const rgb=c=>`rgb(${c[0]},${c[1]},${c[2]})`;
const isDark=c=>{const mx=Math.max(c[0],c[1],c[2]),mn=Math.min(c[0],c[1],c[2]);return mx<125&&mx-mn<50;};
function boxPx(X,x0,y0,x1,y1,max){
  if(!X||!X.d)return [];
  const W=X.w,H=X.h,a=Math.max(0,Math.floor(x0*W)),b=Math.min(W-1,Math.ceil(x1*W)),c=Math.max(0,Math.floor(y0*H)),e=Math.min(H-1,Math.ceil(y1*H));
  const n=(b-a+1)*(e-c+1);if(n<=0||b<a||e<c)return [];
  const st=Math.max(1,Math.round(Math.sqrt(n/(max||500)))),out=[];
  for(let y=c;y<=e;y+=st)for(let x=a;x<=b;x+=st){const i=(y*W+x)*4;out.push([X.d[i],X.d[i+1],X.d[i+2]]);}
  return out;
}
function modeColor(px){
  const m=new Map();let best=null,bn=0;
  px.forEach(c=>{const k=q4(c);let o=m.get(k);if(!o){o={n:0,s:[0,0,0]};m.set(k,o);}o.n++;o.s[0]+=c[0];o.s[1]+=c[1];o.s[2]+=c[2];if(o.n>bn){bn=o.n;best=o;}});
  const c=best?best.s.map(v=>Math.round(v/best.n)):[255,255,255];c.share=best&&px.length?bn/px.length:0;return c;
}
function inkColor(px,bg){
  const ink=px.filter(c=>dst(c,bg)>110);if(ink.length<2)return null;
  ink.sort((a,b)=>dst(b,bg)-dst(a,bg));const top=ink.slice(0,Math.max(1,Math.ceil(ink.length*.35)));
  return [0,1,2].map(k=>Math.round(top.reduce((s,c)=>s+c[k],0)/top.length));
}
function ringBg(X,r){
  const mx=.012,my=.006,px=[].concat(boxPx(X,r[0]-mx,r[1]-my,r[2]+mx,r[1]-.0015,160),boxPx(X,r[0]-mx,r[3]+.0015,r[2]+mx,r[3]+my,160),boxPx(X,r[0]-mx,r[1],r[0]-.003,r[3],80),boxPx(X,r[2]+.003,r[1],r[2]+mx,r[3],80));
  return px.length?modeColor(px):[255,255,255];
}
const hexA=(c,o)=>{const m=String(c||'').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);return m?`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${o==null?.45:o})`:c;};
const inR=(r,x,y)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
/* style de chaque mot de la page : couleur, gras, italique, surlignage du PDF, mes modifications, passage coloré du cours */
async function wordStyles(el,doc,p,T,skip){
  const cv=el.querySelector('canvas');if(!cv||!cv.width)return null;
  const X=pxData(cv),V=VV();let page=null;try{page=await V.pdf[doc].getPage(p);}catch(e){}
  const ed=edList(doc).filter(o=>o.p===p&&o.rects&&!(skip&&skip.has(o.id)));
  const shown=new Set([...el.querySelectorAll('.ca-ov .ca-mk[data-s]')].map(m=>m.dataset.s));
  const segs=doc==='course'?(V.P.segs||[]).filter(s=>s.p===p&&shown.has(String(s.id))&&s.r):[];
  /* v94 : gras « dessiné » (PowerPoint épaissit les lettres sans police grasse) → lu sur l'image : traits nettement plus épais que la moyenne de la page */
  const SW=T.words.map(w=>/[\p{L}]{3}/u.test(w.t)?strokeW(X,w):0),sws=SW.filter(v=>v>0).sort((a,b)=>a-b),swMed=sws.length>=8?sws[sws.length>>1]:0,FB=fontBold(page,T,SW);
  return T.words.map((w,wi)=>{
    const hh=w.y1-w.y0,px=boxPx(X,w.x0-.001,w.y0+hh*.04,w.x1+.001,w.y1-hh*.04,280);
    /* fond du mot : une couleur sombre n'est un vrai fond (pastille « Q008 », titre en bandeau) que si elle occupe plus de la moitié du mot ; sinon c'est l'encre d'un petit mot */
    let bg=modeColor(px);if((isDark(bg)||lumi(bg)<110)&&bg.share<.5)bg=null;
    let fg=bg?inkColor(px,bg):null;const f=fontInfo(page,w.fn);if(fg&&w.fn&&window.kcPolice)fg=window.kcPolice.col(w.fn,fg)||fg;   /* v235 : la couleur écrite dans le PDF */
    const st={bg,fg,b:!!(f&&f.bold),i:!!(f&&f.it),f};
    if(FB.has(w.fn))st.b=st.b||FB.get(w.fn);
    else if(!st.b&&swMed&&SW[wi]>swMed*1.36){st.b=true;st.pb=true;}
    const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;
    ed.forEach(o=>{if(!o.rects.some(r=>inR(r,cx,cy)))return;
      if(o.t==='hl'){st.eh=hexA(o.c,Math.min(1,(o.o||.45)*1.8));st.ec=o.c;}else if(o.t==='bd'){st.b=true;st.eb=true;}else if(o.t==='ul')st.u=o.c||'#d32f2f';else if(o.t==='st')st.s=o.c||'#d32f2f';else if(o.t==='wo')st.wo=1;});
    const sg=segs.find(s=>s.r.some(r=>inR(r,cx,cy)));if(sg)st.sg=String(sg.id);
    if(!st.eh&&!st.sg&&el._anh){const a=el._anh.find(q=>q.r.some(r=>inR(r,cx,cy)));if(a){st.eh=hexA(a.c,+D.documentElement.style.getPropertyValue('--kp-hl')||.81);st.ec=a.c;}}
    return st;
  });
}
/* v231 : police « variable » (DM Sans, Inter…) imprimée depuis un site : le gras, le moyen et le normal portent le MÊME nom dans le PDF → « Études de kinésithérapie » perdait son gras un mot sur deux.
   Chaque police est jugée en entier : ses traits sont-ils plus épais que ceux de la police la plus utilisée du même nom ? */
function fontBold(page,T,SW){
  const G=new Map(),out=new Map();T.words.forEach((w,i)=>{const f=w.fn&&fontInfo(page,w.fn);if(!f||!f.fam)return;const k=f.fam+(f.it?'|i':'');if(!G.has(k))G.set(k,new Map());const m=G.get(k);if(!m.has(w.fn))m.set(w.fn,{n:0,s:[],b:f.bold});const z=m.get(w.fn);z.n+=w.t.length;if(SW[i]>0)z.s.push(SW[i]);});
  G.forEach(m=>{const A=[...m.entries()].map(([fn,z])=>({fn,n:z.n,b:z.b,v:z.s.sort((a,b)=>a-b)[z.s.length>>1]||0})).filter(z=>z.v);if(A.length<2||A.some(z=>z.b))return;const r=A.reduce((a,b)=>b.n>a.n?b:a);A.forEach(z=>out.set(z.fn,z.v>r.v*1.2));});
  return out;
}
/* v231 : « 3ᵉ », « m² » : la petite lettre en haut est un mot à part dans le PDF → elle disparaissait quand on modifiait la phrase */
const SUPC={0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹',e:'ᵉ',r:'ʳ',o:'º',a:'ª',s:'ˢ',t:'ᵗ',h:'ʰ',n:'ⁿ',d:'ᵈ',m:'ᵐ','+':'⁺','-':'⁻','−':'⁻'};
/* v231 : lettres écartées d'un titre (« F O R M A T I O N ») : l'écart est gardé quand on modifie le titre (o.ls, en em) */
function spOf(T,ws){const w=ws.reduce((a,b)=>b.t.length>a.t.length?b:a,ws[0]);if(!w||w.t.length<4||w.ocr||!w.fn||!fontOk(w.fn))return 0;
  MC.font=`100px "${w.fn}"`;const n=MC.measureText(w.t).width/100,r=(w.x1-w.x0)*T.W/(w.h*T.H),v=(r-n)/w.t.length;return v>.02&&v<.5?+v.toFixed(3):0;}
function supsOf(T,ws){const S=new Set(ws),k0=T.H/T.W;return T.words.filter(w=>!S.has(w)&&w.t.trim().length<=3&&[...w.t.trim()].every(c=>SUPC[c])).map(w=>({w,k:ws.find(k=>w.h<k.h*.8&&Math.abs(w.x0-k.x1)<k.h*k0*.3&&w.bl<k.bl-k.h*.12&&w.bl>k.y0)})).filter(z=>z.k);}
function strokeW(X,w){
  if(!X||!X.d)return 0;
  const W=X.w,H=X.h,hh=w.y1-w.y0,a=Math.max(0,Math.floor(w.x0*W)),b=Math.min(W-1,Math.ceil(w.x1*W)),y0=Math.floor((w.y0+hh*.4)*H),y1=Math.min(H-1,Math.ceil((w.y0+hh*.72)*H));
  if(b-a<6||y1<=y0||hh*H<6)return 0;
  const bg=modeColor(boxPx(X,w.x0,w.y0,w.x1,w.y1,200));let ink=0,runs=0;
  for(let y=y0;y<=y1;y++){let on=false;for(let x=a;x<=b;x++){const i=(y*W+x)*4,d=Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2]);if(d>210){ink++;if(!on){runs++;on=true;}}else on=false;}}
  return runs>4?ink/runs/(hh*H):0;
}
const hlOf=(st,cover)=>st.bg&&cover&&dst(st.bg,cover)>48?st.bg:null;
function sameSt(a,b,cover){
  if(a.b!==b.b||a.i!==b.i||(a.eh||'')!==(b.eh||'')||(a.u||'')!==(b.u||'')||(a.s||'')!==(b.s||'')||(a.sg||'')!==(b.sg||''))return false;
  const fa=a.fg&&(!isDark(a.fg)||(a.bg&&lumi(a.bg)<110))?a.fg:null,fb=b.fg&&(!isDark(b.fg)||(b.bg&&lumi(b.bg)<110))?b.fg:null;
  if(!!fa!==!!fb||(fa&&dst(fa,fb)>95))return false;
  const ha=hlOf(a,cover),hb=hlOf(b,cover);
  if(!!ha!==!!hb||(ha&&dst(ha,hb)>70))return false;
  return true;
}
const BUL=/^([•▪◦●○■□►▶✓✔➢➤→·*❖✗✘□■]|\(?\d{1,2}[.)]|[a-h]\)|[IVX]{1,4}\.)$/,BUL2=/^[-–—o]$/;
/* un groupe de mots (paragraphe, ou morceau sélectionné) → morceaux de même style + ce qu'il faut traduire */
/* v235 : une vraie fin de ligne du document (le mot suivant aurait tenu, ou un nouveau titre en gras commence) reste une fin de ligne quand on modifie */
const NLC='\ue0ff',NLR=/ ?\ue0ff/g;
function newLn(T,S,B,k){const w=B[k],v=B[k-1],mx=Math.max(...B.map(q=>q.x1));if(/[a-záéíóúñü]-$/i.test(v.t))return false;if(v.x1+(w.x1-w.x0)+w.h*T.H/T.W*.3<mx-.004)return true;const b=q=>{const s=S[q.i]||{};return !!(s.b||s.eb);};return b(w)&&!b(v)&&/^[\p{Lu}¿¡]/u.test(w.t);}
function prepGroup(T,ws,S,X,o){
  if(!ws.length)return null;
  let bullet=null;
  if(ws.length>1){const w0=ws[0],w1=ws[1],t=w0.t.trim(),gap=(w1.x0-w0.x1)*T.W,fs=w0.h*T.H;
    if((BUL.test(t)&&gap>fs*.2)||(BUL2.test(t)&&gap>fs*.55&&w1.li===w0.li))bullet=w0;}
  const body=ws.filter(w=>w!==bullet&&!(S[w.i]&&S[w.i].wo));if(!body.length)return null;
  const r=[Math.min(...body.map(w=>w.x0)),Math.min(...body.map(w=>w.y0)),Math.max(...body.map(w=>w.x1)),Math.max(...body.map(w=>w.y1))];
  const cover=ringBg(X,r);
  const runs=[];
  body.forEach((w,k)=>{let st=S[w.i]||{},t=w.t;const nx=body[k+1];
    const z=runs[runs.length-1];if(z&&!/[\p{L}\p{N}]/u.test(t))st=Object.assign({},st,{fg:z.st.fg});   /* v235 : « : » seul, trop petit pour lire sa couleur : celle du mot d'avant */
    if(o&&o.nl&&z&&body[k-1].li!==w.li&&newLn(T,S,body,k))t=NLC+t;
    if(z&&sameSt(z.st,st,cover)){z.t=z.join?z.t+t:z.t+' '+t;z.n++;}else runs.push({t,st,join:false,fn:w.fn,n:1});
    const last=runs[runs.length-1];last.join=!!(nx&&nx.li!==w.li&&/[a-záéíóúñü]-$/i.test(t));if(last.join)last.t=last.t.slice(0,-1);
  });
  runs.forEach(x=>{x.t=fixText(x.t);});
  const src=runs.length===1?runs[0].t:runs.map((x,i)=>`<a i=${i}>${x.t}</a>`).join(' ');
  /* taille, interligne, couleur du texte normal */
  const hs=body.map(w=>w.h).sort((a,b)=>a-b),h=hs[hs.length>>1];
  const bls=[...new Set(body.map(w=>w.li))].map(li=>T.lines[li]&&T.lines[li].bl).filter(v=>v!=null).sort((a,b)=>a-b);
  const pitch=bls.length>1?(bls[bls.length-1]-bls[0])/(bls.length-1):h*1.22;
  const darks=body.map(w=>S[w.i]&&S[w.i].fg).filter(c=>c&&isDark(c));
  const ink=darks.length?darks.reduce((m,c)=>lumi(c)<lumi(m)?c:m,darks[0]):[28,28,30];
  const fonts=body.map(w=>S[w.i]&&S[w.i].f).filter(Boolean);
  /* police la plus fréquente du groupe (texte normal) */
  const fc=new Map();body.forEach(w=>{if(w.fn)fc.set(w.fn,(fc.get(w.fn)||0)+1);});const fn=[...fc.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]||null;
  /* v167 : ce qui est écrit à gauche de la 1re ligne (« Q244 », « 2) ») et que le cadre de la traduction va cacher */
  const W=new Set(body),b0=body[0],lead=b0.x0-r[0]>.004?T.words.filter(w=>!W.has(w)&&w.x0>=r[0]-.004&&w.x1<=b0.x0+.002&&Math.abs((w.y0+w.y1)-(b0.y0+b0.y1))<b0.h*.8).map(w=>({t:w.t,x:w.x0,fg:S[w.i]&&S[w.i].fg,b:S[w.i]&&(S[w.i].b||S[w.i].eb)})):[];
  const bl0=(T.lines[body[0].li]||{}).bl;const fnw=fn&&body.find(w=>w.fn===fn),fnf=fnw&&S[fnw.i]&&S[fnw.i].f||null;   /* v174 : infos de la police la plus fréquente (pas celle du 1er mot) */
  return {runs,src,r,cover,h,pitch,ink,font:fonts[0]||null,fn,fnf,bl0,nLines:bls.length||1,ocr:body.filter(w=>w.ocr).length>body.length/2,bullet,lead,ind:Math.max(0,body[0].x0-r[0]),wi:ws.map(w=>w.i)};
}
function unEnt(s){return String(s).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'");}
function parseTags(out,n){
  const re=/<a\s*i\s*=\s*"?(\d+)"?\s*>([\s\S]*?)<\/a\s*>/gi,parts=[],seen=new Set();let m,last=0;
  while((m=re.exec(out))){const pre=out.slice(last,m.index);if(pre.replace(/<\/?a[^>]*>/gi,'').trim())parts.push({i:-1,t:pre});else if(/\s/.test(pre)&&parts.length)parts.push({i:-1,t:' ',sp:1});const i=+m[1];if(i>=n)return null;seen.add(i);parts.push({i,t:m[2]});last=re.lastIndex;}
  const tail=out.slice(last);if(tail.replace(/<\/?a[^>]*>/gi,'').trim())parts.push({i:-1,t:tail});
  if(seen.size<Math.max(1,Math.ceil(n*.6)))return null;
  parts.forEach(x=>{x.t=unEnt(x.t.replace(/<\/?a[^>]*>/gi,''));});
  /* un espace manquant entre deux morceaux (« alcool(alcoolisme ») est remis */
  for(let k=1;k<parts.length;k++){const a=parts[k-1].t,b=parts[k].t;if(a&&b&&!/\s$/.test(a)&&!/^\s/.test(b)&&/[\p{L}\p{N})\].,;:!?»]$/u.test(a)&&/^[\p{L}\p{N}(«\[]/u.test(b))parts[k].t=' '+b;}
  return parts;
}
/* traduit des groupes en gardant les morceaux de style */
const GPL=g=>g.runs.map(x=>x.t).join(' ').replace(/\s+/g,' ').trim();
/* v96 : ce qui est déjà prêt (préparé d'avance) → affiché tout de suite, sans attendre Internet. Renvoie le nombre de paragraphes prêts */
async function groupsReady(G,to,eng){
  const a=await trCached(G.map(g=>g.src),to,eng),b=await trCached(G.map(GPL),to,'google');let full=0,some=0;
  G.forEach((g,k)=>{g.parts=null;{const z=g.from&&g.runs.length===1?gloss(g.src,g.from,to):null;if(z!=null){g.parts=[{i:0,t:z}];full++;some++;return;}}
    if(a[k]!=null){const P=g.runs.length===1?[{i:0,t:unEnt(a[k])}]:parseTags(a[k],g.runs.length);if(P){g.parts=P;full++;some++;return;}}
    if(b[k]!=null){g.parts=[{i:0,t:unEnt(b[k])}];some++;}});
  return {full,some};
}
async function translateGroups(G,to,ctx,eng){
  const from=(G[0]||{}).from||'',GL=G.map(g=>g.runs.length===1&&from?gloss(g.src,from,to):null),ask=G.map((g,k)=>k).filter(k=>GL[k]==null),got=ask.length?await translate(ask.map(k=>G[k].src),to,{ctx,quiet:true,eng,from}):[],out=GL.slice();ask.forEach((k,n)=>{out[k]=got[n];});
  const redo=[];
  G.forEach((g,k)=>{const t=out[k];
    if(GL[k]!=null){g.parts=[{i:0,t}];return;}
    if(t==null){g.parts=null;return;}
    if(g.runs.length===1){g.parts=[{i:0,t:unEnt(t)}];return;}
    const P=parseTags(t,g.runs.length);if(P)g.parts=P;else redo.push(g);});
  if(redo.length){   /* balises perdues : chaque morceau traduit à part (moins fluide, mais les couleurs restent) */
    const flat=[];redo.forEach(g=>g.runs.forEach(r=>flat.push(r.t)));
    const tr=await translate(flat,to,{ctx,quiet:true,eng,from});let n=0;
    redo.forEach(g=>{g.parts=g.runs.map((r,i)=>({i,t:(i?' ':'')+(tr[n++]||r.t)}));});
  }
  return G;
}
/* v167 : UNE seule écriture pour tout un document traduit (avant : la police du PDF quand elle avait toutes les lettres, une autre sinon → deux écritures mélangées).
   = la police la plus utilisée du document, en version complète (les polices rangées dans un PDF n'ont souvent pas les accents). */
const DOCF=new Map(),FULL="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789éèêàçùôîïÉ’'«»(),.;:!?-–";
function dejavu(){if(D.getElementById('k167-dv'))return;const s=D.createElement('style'),u='https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/';s.id='k167-dv';
  s.textContent=[['DejaVu Sans','DejaVuSans',400,'normal'],['DejaVu Sans','DejaVuSans-Bold',700,'normal'],['DejaVu Sans','DejaVuSans-Oblique',400,'italic'],['DejaVu Serif','DejaVuSerif',400,'normal'],['DejaVu Serif','DejaVuSerif-Bold',700,'normal']].map(f=>`@font-face{font-family:'${f[0]}';src:local('${f[1]}'),url(${u}${f[1]}.ttf) format('truetype');font-weight:${f[2]};font-style:${f[3]};font-display:swap}`).join('');D.head.appendChild(s);}
/* la police arrive d'Internet : une fois là, la page traduite est redessinée (sinon les tailles sont calculées avec une autre écriture) */
const FRD=new Map();
function fontReady(r){
  let o=FRD.get(r);if(o)return o;o={ok:false};FRD.set(r,o);const dv=/dejavu (sans|serif)/i.exec(r);if(dv)dejavu();
  const p=dv?Promise.all([400,700].map(w=>D.fonts.load(`${w} 16px "DejaVu ${dv[1][0].toUpperCase()+dv[1].slice(1).toLowerCase()}"`).catch(()=>{}))):gFont(r);
  o.p=Promise.race([p,new Promise(f=>setTimeout(f,8000))]).then(()=>{o.ok=true;});return o;
}
function docFont(el,G){
  const V=VV(),doc=el.dataset.doc,key=(V&&V.P&&V.P.id||'')+'|'+doc+'|'+(el.closest('#kst')?'k':'');if(DOCF.has(key))return DOCF.get(key);
  const c=new Map();let tot=0;G.forEach(g=>{const n=g.runs.reduce((a,r)=>a+r.t.length,0);if(!g.font||!g.font.fam)return;const k=famCss(g.font),o=c.get(k)||{n:0,g};o.n+=n;tot+=n;c.set(k,o);});
  const top=[...c.values()].sort((a,b)=>b.n-a.n)[0],f=top?top.g.font:(G.find(g=>g.font)||{}).font,css=famCss(f);
  const n=String(f&&f.fam||'').toLowerCase().replace(/[^a-z]/g,''),known=!!gName(f&&f.fam)||Object.keys(FAM).some(x=>n.startsWith(x));
  const r=(!known&&top&&top.g.fn&&covers(top.g.fn,FULL)?`'${top.g.fn}',`:'')+css.replace(/"/g,"'");
  fontReady(r);
  if(top&&tot>120)DOCF.set(key,r);   /* trop peu de texte pour décider : on regardera encore à la page suivante */
  return r;
}
function partHtml(t,st,g,run){
  let css='';const cl=['k91-r'];
  if(st.fg&&(!isDark(st.fg)||(st.bg&&lumi(st.bg)<110)))css+=`color:${rgb(st.fg)};`;
  if(st.b||st.eb||st.pb)css+='font-weight:700;';if(st.i)css+='font-style:italic;';   /* v167 : même police partout, seul le gras / l'italique change */
  const hl=hlOf(st,g.cover);if(hl){css+=`background-color:${rgb(hl)};`;cl.push('k91-rh');}
  if(st.eh){css+=`background-color:${st.eh};`;cl.push('k91-rh');}
  const dec=[];if(st.u)dec.push('underline');if(st.s)dec.push('line-through');
  if(dec.length)css+=`text-decoration:${dec.join(' ')} ${st.s||st.u} 2px;text-underline-offset:2px;`;
  if(st.sg){cl.push('k91-sg');}
  if((st.sg||st.eh)&&g.cover&&lumi(g.cover)<110&&!hl)cl.push('k174-dk');   /* v174 : texte clair sur fond foncé, puis surligné en jaune → écrit en noir, comme dans la page d'origine (avant : blanc sur jaune, illisible) */
  return `<span class="${cl.join(' ')}"${st.sg?` data-s="${esc(st.sg)}"`:''}${css?` style="${css}"`:''}>${esc(t)}</span>`;
}
/* v93 : un trait horizontal dessiné entre deux lignes (tableau) = deux paragraphes différents (avant : cellules de lignes différentes fusionnées) */
function ruleBetween(X,a,b,bg){
  if(!X||!X.d)return false;const y0=a.y1,y1=b.y0;if(y1<=y0+.0005)return false;
  const x0=Math.max(a.x0,b.x0),x1=Math.min(a.x1,b.x1);if(x1-x0<.02)return false;
  const W=X.w,H=X.h,ya=Math.floor(y0*H),yb=Math.ceil(y1*H),xa=Math.floor(x0*W),xb=Math.ceil(x1*W);
  for(let y=ya;y<=yb;y++){let n=0,k=0;for(let x=xa;x<=xb;x+=2){const i=(y*W+x)*4;k++;if(Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])>90)n++;}if(k&&n/k>.8)return true;}
  return false;
}
function splitBlocks(T,X,doc){
  const out0=splitBlocks0(T,X);if(doc!=='annale')return out0;
  /* v134 : annale — une réponse = un bloc (avant : « C … ⏎ D … » traduits ensemble → réponses collées sur une ligne),
     la lettre A/B/C… et le numéro Q017 restent ceux du PDF (Google faisait « A » → « À »), la ligne « Cours : p. 31 » n'est pas traduite (« Parcours ») */
  /* v174 : lettres dans leur propre colonne (« A) » à gauche, la réponse à droite) : la lettre n'est jamais traduite (« A) » → « UN) ») et chaque réponse reste en face de la sienne */
  const LT=T.lines.filter(l=>l.w&&l.w.length===1&&/^[A-Ha-h][.)]$/.test(l.w[0].t.trim())),isL=l=>LT.includes(l),face=l=>LT.some(k=>k.x1<=l.x0+.002&&l.x0-k.x1<.07&&Math.abs((k.y0+k.y1)-(l.y0+l.y1))<(l.y1-l.y0)*.9);
  const res=[];
  out0.forEach(b=>{let cur=[];const flush=()=>{if(cur.length)res.push({lines:cur});cur=[];};
    b.lines.forEach(l=>{const ws=l.w||[],t0=((ws[0]&&ws[0].t)||'').trim(),txt=ws.map(w=>w.t).join(' ').trim();
      if(/^(📖\s*)?(Cours|Curso|Course)\s*:/i.test(txt)||(t0==='📖'&&/^(Cours|Curso|Course)$/i.test(((ws[1]&&ws[1].t)||'').trim()))){flush();return;}
      if(ws.length>1&&(/^[A-H][.)]?$/.test(t0)||/^Q\d{2,4}$/i.test(t0))){flush();cur.push(Object.assign({},l,{w:ws.slice(1)}));return;}
      if(ws.length===1&&(/^Q\d{2,4}$/i.test(t0)||isL(l))){flush();return;}
      if(LT.length&&face(l))flush();
      cur.push(l);});
    flush();});
  return res;
}
function splitBlocks0(T,X){
  const bg=X&&X.d?modeColor(boxPx(X,.02,.02,.98,.98,900)):null,out=[];
  T.blocks.forEach(b=>{if(!bg||b.lines.length<2){out.push(b);return;}let cur=[];
    /* v174 : « VPP : 91 % » ⏎ « VPN : 50 % » = une ligne chacun (avant : recollés à la suite dans la traduction) */
    const lb=t=>/^\p{Lu}[\p{L}\d.\-]{0,14}(?: [\p{L}\d]{1,12})?\s?:\s*\S/u.test(t),lt=l=>(l.w||[]).map(w=>w.t).join(' ').trim(),cut=i=>{const a=lt(b.lines[i-1]),c=lt(b.lines[i]);return lb(c)&&(/[.;!?%)]$/.test(a)||lb(a)&&a.length<40);};
    b.lines.forEach((l,i)=>{if(i&&(cut(i)||ruleBetween(X,b.lines[i-1],l,bg))){out.push({lines:cur});cur=[];}cur.push(l);});out.push(cur.length===b.lines.length?b:{lines:cur});});
  return out;
}
/* place place à droite (ligne seule) : jusqu'au prochain dessin / texte */
function roomRight(X,T,g){
  const r=g.r;let lim=.955;
  T.lines.forEach(l=>{if(l.x0>r[2]+.004&&l.y1>r[1]+.002&&l.y0<r[3]-.002)lim=Math.min(lim,l.x0-.012);});
  let x=r[2]+.004;
  while(x<lim){const px=boxPx(X,x,r[1],Math.min(lim,x+.012),r[3],60);if(px.some(c=>dst(c,g.cover)>60)){lim=x-.006;break;}x+=.012;}
  return Math.max(r[2],lim);
}
/* v208 : petit blanc entre ce texte et le mot suivant de la même ligne (« Varones > 40 años ») : un mot traduit plus long peut s'en servir */
function wordRoom(X,T,g){
  const r=g.r,m=(r[1]+r[3])/2;let lim=.97;T.words.forEach(w=>{if(w.x0>r[2]+.0005&&w.y0<m&&w.y1>m)lim=Math.min(lim,w.x0-.005);});
  if(!X||!X.d)return Math.max(r[2],lim);
  /* un trait de tableau, même très fin, arrête la case */
  const st=1/X.w;for(let x=r[2]+st*2;x<lim;x+=st){const c=boxPx(X,x,r[1],x+st,r[3],60);if(c.filter(k=>dst(k,g.cover)>22).length>c.length*.6||c.some(k=>dst(k,g.cover)>90)){lim=x-st*2;break;}}
  return Math.max(r[2],lim);
}
/* v174 : place libre SOUS un paragraphe (jusqu'au prochain texte ou dessin) : une traduction plus longue prend une ligne de plus au lieu de rapetisser */
function roomDown(X,T,g,x1){
  const r=g.r;let lim=Math.min(.985,r[3]+g.pitch*2.2);
  T.lines.forEach(l=>{if(l.y0>r[3]-.002&&l.x0<x1&&l.x1>r[0])lim=Math.min(lim,l.y0-g.h*.12);});
  if(!X||!X.d)return r[3];const st=Math.max(.0015,1/X.h);
  for(let y=r[3]+st;y<lim;y+=st){const px=boxPx(X,r[0],y,x1,Math.min(1,y+st),160);if(px.some(c=>dst(c,g.cover)>40)){lim=y-g.h*.2;break;}}
  return Math.max(r[3],lim);
}
/* v208 : l'apparition en fondu ne joue qu'une fois (avant : chaque surlignage la rejouait → toute la traduction clignotait) */
function inEnd(l){clearTimeout(l._inT);l._inT=setTimeout(()=>l.classList.remove('k91-in'),600);}
/* dessine les groupes traduits dans un calque de la page */
function drawGroups(el,lay,G,T,X,cls,force){
  const PW=el.clientWidth,PH=el.clientHeight;let h='';const dk=el.dataset.doc+':'+el.dataset.p+':',FMS=groupFams(el,G);
  G.forEach((g,gi)=>{
    if(!g.parts)return;
    const txt=g.parts.map(x=>x.t).join('').trim(),orig=g.runs.map(x=>x.t).join(' ').trim();
    if(!txt||(txt===orig&&!force))return;
    const fam=g._fam;
    const hasHl=g.runs.some(x=>hlOf(x.st,g.cover)||x.st.eh);
    const px=hasHl?.006:.0028,py=.0018;
    /* v93 : une ligne seule prend la hauteur de sa ligne (avant : interligne trop grand → le texte était rapetissé de ~10 %) */
    const fs=Math.max(6,g.h*PH*(g._fx?1:.98)),lh=g.nLines>1?Math.max(fs*1.05,g.pitch*PH):Math.max(fs*1.02,(g.r[3]-g.r[1])*PH);
    const room=g.nLines===1?roomRight(X,T,g):Math.min(roomRight(X,T,g),g.r[2]+.012),dn=g.ocr?0:Math.max(0,(roomDown(X,T,g,room)-g.r[3])*PH);
    const parts=g.parts.map((x,k)=>{if(x.sp)return ' ';const st=x.i>=0?g.runs[x.i].st:(g.runs[Math.max(0,(g.parts[k-1]||{}).i||0)]||g.runs[0]).st;const run=x.i>=0?g.runs[x.i]:null;return partHtml(x.t,st,g,run);}).join('');
    /* v167 : « Q244 », « 2) » caché sous le cadre (2e ligne qui revient au bord) → réécrit à sa place */
const bl=(g.lead||[]).map(w=>`<span class="k167-bl" style="left:${((w.x-g.r[0]+px)*PW).toFixed(1)}px;${w.fg?`color:${rgb(w.fg)};`:''}${w.b?'font-weight:700':''}">${esc(w.t)}</span>`).join('');
    h+=`<div class="${cls}${g.ocr?' k142-oc':''}${cls==='k91-tb-b'&&TDH.has(dk+gi)?' k93-off':''}" data-g="${gi}" data-dn="${dn.toFixed(1)}" style="left:${((g.r[0]-px)*100).toFixed(3)}%;top:${((g.r[1]-py)*100).toFixed(3)}%;min-width:${((g.r[2]-g.r[0]+2*px)*100).toFixed(3)}%;max-width:${((room-g.r[0]+2*px)*100).toFixed(3)}%;height:${((g.r[3]-g.r[1]+2*py)*100).toFixed(3)}%;padding:${(py*PH).toFixed(1)}px ${(px*PW).toFixed(1)}px;background:${rgb(g.cover)};color:${rgb(g.ink)};font-family:${fam};font-size:${fs.toFixed(1)}px;line-height:${lh.toFixed(1)}px${g.ind>.004?`;text-indent:${(g.ind*PW).toFixed(1)}px`:''}">${bl}${parts}</div>`;
  });
  const FR=FMS.map(fontReady).filter(f=>!f.ok),tk=lay._dk=(lay._dk||0)+1;if(FR.length)Promise.all(FR.map(f=>f.p)).then(()=>{if(lay._dk===tk&&lay.isConnected){drawGroups(el,lay,G,T,X,cls,force);sgSync(el);}});
  lay.innerHTML=h;lay._G=G;
  /* le texte traduit est souvent plus long : on rapetisse un peu, jamais coupé (au pire le cadre grandit) */
  lay.querySelectorAll('.'+cls).forEach(d=>{
    let fs=parseFloat(d.style.fontSize),lh=parseFloat(d.style.lineHeight);const f0=fs;let k=0;
    const oc=d.classList.contains('k142-oc'),lim=oc?.4:.66,kx=oc?22:14,dn=+d.dataset.dn||0;   /* v142 : mots d'une image → jamais coupés ni les uns sur les autres */
    /* v208 : un mot n'est jamais coupé en deux (« Homme / s »). Mot plus large que sa case : lettres un peu plus petites, puis case un peu plus large. */
    let wk=1;if(!oc&&d.scrollWidth>d.clientWidth){const g=G[+d.dataset.g],pr=parseFloat(d.style.paddingRight)||0,nd=d.scrollWidth+pr+1,wr=(wordRoom(X,T,g)-parseFloat(d.style.left)/100)*PW;
      if(wr>d.offsetWidth)d.style.maxWidth=Math.min(nd,wr).toFixed(1)+'px';if(wr<nd&&wr>d.offsetWidth-pr*2)d.style.paddingRight='1px';
      while(d.scrollWidth>d.clientWidth&&wk>.62){wk*=.96;fs=f0*wk;d.style.fontSize=fs.toFixed(1)+'px';}
      if(d.scrollWidth>d.clientWidth){if(d.scrollWidth<d.clientWidth*1.5)d.style.maxWidth=(d.scrollWidth+parseFloat(d.style.paddingRight||0)+2)+'px';else d.style.overflowWrap='anywhere';}}
    if(dn>lh*.6&&d.scrollHeight>d.clientHeight+1){const h0=d.offsetHeight;d.style.height=Math.min(h0+dn,d.scrollHeight+1)+'px';}   /* v174 : une ligne de plus s'il y a la place dessous, plutôt que des lettres plus petites */
    while((d.scrollHeight>d.clientHeight+1||(oc&&d.scrollWidth>d.clientWidth+1))&&fs>f0*lim&&k<kx){fs*=.95;lh*=.96;d.style.fontSize=fs.toFixed(1)+'px';d.style.lineHeight=lh.toFixed(1)+'px';k++;}
    d._f=[f0,fs,lh,oc,wk<1];
  });
  /* v167 : textes de même taille au départ → même taille à l'arrivée (un paragraphe un peu plus long ne change plus la taille pour lui tout seul) */
  const BX=[...lay.querySelectorAll('.'+cls)].filter(d=>d._f&&!d._f[3]&&!d._f[4]);   /* celui rapetissé pour un mot trop large ne rapetisse pas toute la page */
  BX.forEach(d=>{const k=BX.filter(x=>Math.abs(x._f[0]-d._f[0])<=d._f[0]*.06).reduce((m,x)=>Math.min(m,Math.max(.84,x._f[1]/x._f[0])),1),[f0,fs,lh]=d._f;if(fs>f0*k*1.005){const q=f0*k/fs;d.style.fontSize=(f0*k).toFixed(1)+'px';d.style.lineHeight=(lh*Math.max(q,.9)).toFixed(1)+'px';}});
  lay.querySelectorAll('.'+cls).forEach(d=>{const f=d._f;if(!f)return;if(f[1]<f[0]*.8)d.style.letterSpacing='-.01em';if(d.scrollHeight>d.clientHeight+1){d.style.height='auto';d.style.minHeight='0';}});
  /* v174 : la 1re ligne traduite est posée exactement sur la ligne du PDF (avant : un peu plus bas dans les textes aérés) */
  lay.querySelectorAll('.'+cls).forEach(d=>{const g=G[+d.dataset.g],bl=g&&g.bl0;if(bl==null||g.ocr)return;
    const fs=parseFloat(d.style.fontSize),lh=parseFloat(d.style.lineHeight),pt=parseFloat(d.style.paddingTop)||0,t0=parseFloat(d.style.top)/100*PH;MC.font=`${fs}px ${g._fam}`;const m=MC.measureText('x');if(!(m.fontBoundingBoxAscent>0))return;
    const up=t0+pt+(lh-m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2+m.fontBoundingBoxAscent-bl*PH;if(Math.abs(up)<.4||Math.abs(up)>lh)return;
    if(up<0){d.style.paddingTop=(pt-up).toFixed(1)+'px';if(d.style.height!=='auto')d.style.height=(d.offsetHeight-up).toFixed(1)+'px';}
    else{const h=d.offsetHeight,c=d.style.backgroundColor;d.style.top=((t0-up)/PH*100).toFixed(3)+'%';d.style.background=`linear-gradient(${c},${c}) 0 ${up.toFixed(1)}px/100% 100% no-repeat`;if(d.style.height!=='auto')d.style.height=(h+up).toFixed(1)+'px';}});
  if(lay._aft)lay._aft();
}
/* couleurs des passages du cours (1×, 2×, 3×+) recopiées sur le texte traduit ; les cadres d'origine deviennent invisibles (mais cliquables) */
function sgSync(el){
  const lay=el.querySelectorAll('.k91-tr .k91-tb-b,.k91-ts .k91-ts-b');
  const boxes=[];lay.forEach(d=>{if(d.closest('.k91-tr')&&!d.closest('.k91-trd'))return;if(d.classList.contains('k93-off')||d.closest('.k91-tsg.k91-off'))return;boxes.push(d.getBoundingClientRect());});
  el.querySelectorAll('.k91-sg').forEach(s=>{const mk=el.querySelector(`.ca-ov .ca-mk[data-s="${CSS.escape(s.dataset.s)}"]`);
    const keep=['k91-r','k91-sg'].concat(s.classList.contains('k91-rh')?['k91-rh']:[],s.classList.contains('k174-dk')?['k174-dk']:[]);
    s.className=keep.concat(mk?(mk.className.match(/\bca-c\d\b|\bunsure\b|\bsel\b|\buser\b/g)||[]):['k91-sgoff']).join(' ');});
  /* v172 : page sans traduction → rien à cacher, aucune mesure (avant : chaque surlignage de chaque page mesuré à chaque clic) */
  if(!boxes.length){el.querySelectorAll('.k91-trx').forEach(m=>m.classList.remove('k91-trx'));return;}
  el.querySelectorAll('.ca-ov .ca-mk, .k140-an>i, .k91-ed .k93-hlg>i, .k91-ed .k91-ul, .k91-ed .k91-st, .k91-ed .k91-bdh').forEach(m=>{
    const r=m.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    m.classList.toggle('k91-trx',boxes.some(b=>cx>=b.left-2&&cx<=b.right+2&&cy>=b.top-2&&cy<=b.bottom+2));});
  inkFix(el);
}
/* v231 : L'ÉCRITURE D'UN TEXTE TRADUIT SE LIT TOUJOURS. La couleur vient du PDF (blanc, orange…), mais le fond a pu changer : passage colorié, surlignage de l'étudiant, question choisie
   (blanc sur jaune, orange sur rouge → on ne voyait plus rien). On mesure le vrai contraste de chaque morceau avec ce qu'il a derrière lui ; trop faible ET moins bon que dans le PDF → même
   teinte, foncée ou éclaircie jusqu'à ce qu'elle se lise. Le blanc d'une case de couleur sans surlignage reste blanc. */
const cNum=c=>(String(c||'').match(/[\d.]+/g)||[]).map(Number),lin=v=>(v/=255)<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4),rlum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
const contrast=(a,b)=>{const x=rlum(a),y=rlum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
function readInk(ink,bg,min){
  if(contrast(ink,bg)>=min)return ink;const D0=[20,21,26],to=contrast(D0,bg)>=contrast([255,255,255],bg)?D0:[255,255,255];if(Math.max(...ink)-Math.min(...ink)<24)return to;   /* blanc, gris, noir : franchement noir ou blanc */
  for(let k=.15;k<1;k+=.1){const c=ink.map((v,i)=>Math.round(v+(to[i]-v)*k));if(contrast(c,bg)>=min)return c;}return to;
}
function inkFix(el){
  const S=[...el.querySelectorAll('.k91-tr .k91-r,.k91-ts .k91-r')];if(!S.length)return;
  S.forEach(s=>{if(s._ink){s.style.removeProperty('color');if(s._ink!=='-')s.style.color=s._ink;s._ink='';}});
  /* couleurs posées PAR-DESSUS la traduction (surligneur qui dépasse du cadre) : elles se multiplient avec ce qu'il y a dessous */
  const O=[...el.querySelectorAll('.k91-ed .k93-hlg>i:not(.k91-trx),.k140-an>i:not(.k91-trx),.ca-ov .ca-mk:not(.k91-trx):not(.k225-lt)')].map(x=>{const c=hlSeen(x,el);return c&&{c,r:x.getBoundingClientRect()};}).filter(Boolean),W=[];
  S.forEach(s=>{const d=s.closest('.k91-tb-b,.k91-ts-b');if(!d||d.classList.contains('k93-off')||d.closest('.k91-off'))return;
    const base=cNum(d.style.background||d.style.backgroundColor).slice(0,3);if(base.length<3)return;const cs=getComputedStyle(s),ink=cNum(cs.color).slice(0,3);if(ink.length<3)return;
    const b=cNum(cs.backgroundColor),al=b.length>3?b[3]:b.length?1:0;let bg=base.map((v,i)=>al?v+(b[i]-v)*al:v),k2=ink;
    const r=s.getBoundingClientRect(),ar=r.width*r.height;if(!ar)return;
    O.forEach(o=>{const w=Math.min(r.right,o.r.right)-Math.max(r.left,o.r.left),h=Math.min(r.bottom,o.r.bottom)-Math.max(r.top,o.r.top);if(w>0&&h>0&&w*h>ar*.25){bg=bg.map((v,i)=>v*o.c[i]/255);k2=k2.map((v,i)=>v*o.c[i]/255);}});
    const now=contrast(k2,bg),was=contrast(ink,base);if(now>=3.2||now>=was*.85&&now>1.6)return;W.push([s,readInk(ink,bg,4.6)]);});
  W.forEach(([s,c])=>{s._ink=s.style.color||'-';s.style.setProperty('color',rgb(c),'important');});
}
function segSig(el){return [...el.querySelectorAll('.ca-ov .ca-mk[data-s]')].map(m=>m.dataset.s).filter((v,i,a)=>a.indexOf(v)===i).join(',');}
function edSig(doc,p){return edList(doc).filter(o=>o.p===p&&o.rects).map(o=>o.id).join(',');}
async function tdPage(el){
  const V=VV();if(!V||!el)return;
  const doc=el.dataset.doc||(el.classList.contains('kst-pg')?'study':''),p=+el.dataset.p,S=tdState();let lay=el.querySelector('.k91-tr');
  if(!lay){if(!S||!S[doc])return;lay=D.createElement('div');lay.className='k91-tr';const o2=el.querySelector('.k91-ed');if(o2)o2.before(lay);else el.appendChild(lay);}
  if(!S||!S[doc]){if(lay.childElementCount){lay.innerHTML='';sgSync(el);}lay.dataset.k='';return;}
  const cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width||cv._busy||!cv._k93ok)return;   /* v167 : _k93ok = page vraiment peinte (toile vide → bandes noires) ; l'événement « rendered » rappelle tdPage. v140 : page pas encore dessinée → pas de lecture des couleurs (titres devenus noirs) */
  const eng=TRS.eng,key=S.lang+':'+eng+':'+cv.width+':'+segSig(el)+':'+edSig(doc,p)+':'+(OCRI.get(tkeyOf(V,doc,p))||[]).length;   /* v190 : + mots lus dans les images (avant : lus mais jamais ajoutés à la page traduite) */
  if(lay.dataset.k===key)return;
  lay.dataset.k=key;
  const T=await pageText(doc,p);if(!T)return;if(T.hid.length)ocrPage(el,T.hid);   /* v190 : page traduite en entier → les phrases de l'image qui cache l'ancien texte sont lues puis traduites aussi (ocrPage1 rappelle tdPage) */
  if(!T.blocks.length)return;
  webFonts();tdPrefetch();
  const St=await wordStyles(el,doc,p,T);if(!St){lay.dataset.k='';return;}
  const X=pxData(cv);
  const G=splitBlocks(T,X,doc).map(b=>prepGroup(T,b.lines.flatMap(l=>l.w),St,X)).filter(Boolean),lg0=pageLang(T,doc);G.forEach(g=>{g.from=lg0;});
  const live=()=>VV()&&S[doc]&&lay.dataset.k===key&&el.isConnected;
  const draw=()=>{lay._G=G;drawGroups(el,lay,G,T,X,'k91-tb-b');sgSync(el);};
  const first=!lay.childElementCount;
  const rd=await groupsReady(G,S.lang,eng);if(!live())return;
  if(rd.some){draw();if(first){lay.classList.remove('k91-in');void lay.offsetWidth;lay.classList.add('k91-in');inEnd(lay);}}
  if(rd.full===G.length)return;
  const ctx=doc==='annale'?'d’une annale (questions d’examen)':'d’un cours';
  if(!rd.some)el.classList.add('k91-trwait');
  try{
    /* Gemini choisi : la version Google s'affiche d'abord (tout de suite), puis Gemini la remplace dès qu'il a fini */
    if(eng==='gemini'&&rd.some<G.length){await translateGroups(G,S.lang,ctx,'google');if(!live()){el.classList.remove('k91-trwait');return;}draw();el.classList.remove('k91-trwait');}
    const G2=G.map(g=>g.parts);
    await translateGroups(G,S.lang,ctx,eng);G.forEach((g,i)=>{if(!g.parts)g.parts=G2[i];});
  }catch(e){el.classList.remove('k91-trwait');if(!rd.some)lay.dataset.k='';return;}
  el.classList.remove('k91-trwait');
  if(!live())return;
  if(G.every(g=>!g.parts)){lay.dataset.k='';return;}
  draw();
  if(first&&!rd.some){lay.classList.remove('k91-in');void lay.offsetWidth;lay.classList.add('k91-in');inEnd(lay);}
}
/* les passages changent (clic, ajout, retrait) → couleurs recopiées, ou page retraduite si besoin */
let SGT=null;
/* v173 : la sélection de la souris qui apparaît / disparaît ne change rien à la page */
function selMut(m){if(m.type!=='childList')return false;const c=n=>n.nodeType===1&&n.classList.contains('k91-sel');return m.target.classList&&m.target.classList.contains('k91-sel')||[...m.addedNodes,...m.removedNodes].every(c);}
new MutationObserver(ms=>{
  const pages=new Set();ms.forEach(m=>{const t=m.target;if(selMut(m))return;if(t.classList&&(t.classList.contains('ca-ov')||t.classList.contains('k91-ed'))){const el=pageOf(t);if(el)pages.add(el);}});
  if(!pages.size)return;clearTimeout(SGT);SGT=setTimeout(()=>pages.forEach(el=>{if(!el.isConnected)return;sgSync(el);const S=tdState();if(S&&S[el.dataset.doc||'study'])tdPage(el);}),60);
}).observe(D.body,{childList:true,subtree:true});
function tdRefresh(doc){if(window.kcAnnVue)setTimeout(window.kcAnnVue.sync,0);pagesOf(doc).forEach(el=>{const lay=el.querySelector('.k91-tr');if(lay)lay.dataset.k='';if(el.dataset.r||el.dataset.done)tdPage(el);});tdUi();}
/* v96 : pages préparées d'avance — d'abord celles autour de ce que tu lis (les suivantes en priorité), par paquets, plusieurs à la fois.
   Les textes sont coupés exactement comme à l'affichage : la page arrive déjà traduite. */
let PRE=null,PREQ=false;const PREDONE=new Set();
function plainGroups(T){return T.blocks.map(b=>{const ws=b.lines.flatMap(l=>l.w);let k=0;
  if(ws.length>1){const t=ws[0].t.trim(),gap=(ws[1].x0-ws[0].x1)*T.W,fs=ws[0].h*T.H;if((BUL.test(t)&&gap>fs*.2)||(BUL2.test(t)&&gap>fs*.55&&ws[1].li===ws[0].li))k=1;}
  let s='',join=false;ws.slice(k).forEach((w,i,a)=>{const nx=a[i+1],cut=!!(nx&&nx.li!==w.li&&/[a-záéíóúñü]-$/i.test(w.t)),t=cut?w.t.slice(0,-1):w.t;s=!s?t:join?s+t:s+' '+t;join=cut;});return fixText(s);}).filter(t=>t&&/\p{L}/u.test(t));}
function curP(doc){const sc=scrollerOf(doc);if(!sc)return 1;const y=sc.getBoundingClientRect().top+sc.clientHeight/3,L=doc==='study'?D.querySelectorAll('#kst .kst-pg:not(.kst-off)'):pagesOf(doc);let lo=0,hi=L.length-1;if(hi<0)return 1;while(lo<hi){const m=(lo+hi)>>1;if(L[m].getBoundingClientRect().bottom>y)hi=m;else lo=m+1;}return +L[lo].dataset.p;}
async function tdPrefetch(){
  const V=VV(),S=tdState();if(!V||!S)return;if(PRE){PREQ=true;return;}PRE=true;PREQ=false;
  const pid=V.P.id,alive=()=>{const v=VV();return v&&v.P.id===pid;};
  try{for(const doc of ['course','annale','study']){if(!S[doc]||!V.pdf[doc]||!pagesOf(doc).length)continue;
    const n=V.pdf[doc].numPages,c=curP(doc),far=n<=120?n:40,pk=p=>tkeyOf(V,doc,p)+':'+S.lang;
    const todo=[];for(let p=1;p<=n;p++){const d=p>=c?p-c:(c-p)*2.5;if(d<=far&&!PREDONE.has(pk(p)))todo.push([d,p]);}
    todo.sort((a,b)=>a[0]-b[0]);const ch=[];for(let i=0,z=3;i<todo.length;i+=z,z=Math.min(10,z+3))ch.push(todo.slice(i,i+z).map(x=>x[1]));   /* petits paquets d'abord : les 1ʳᵉˢ pages arrivent très vite */
    let stop=false;
    await pool(ch,3,async ps=>{if(stop||!alive()||!S[doc])return;if(PREQ&&Math.abs(curP(doc)-c)>12){stop=true;return;}
      const tx=[];for(const p of ps){const T=await pageText(doc,p).catch(()=>null);if(T)tx.push(...plainGroups(T));}
      if(tx.length){const r=await translate(tx,S.lang,{quiet:true,eng:'google'}).catch(()=>null);if(!r||r.filter(x=>x==null).length>r.length*.3){stop=true;return;}}
      ps.forEach(p=>PREDONE.add(pk(p)));});
  }}finally{PRE=null;if(PREQ){PREQ=false;setTimeout(tdPrefetch,60);}}
}
function tdUi(){
  const V=VV(),S=tdState();if(!V||!S)return;
  if(V===SV){const b=$('k96-trb');if(b)b.classList.toggle('on',!!S.study);const sc=$('kst-sc');if(sc)sc.classList.toggle('k91-trd',!!S.study);
    let c=$('k96-trchip');if(S.study&&!c){c=D.createElement('button');c.id='k96-trchip';c.type='button';const top=D.querySelector('#kst .k96-top');if(top)top.after(c);c.addEventListener('click',e=>{e.stopPropagation();const s=tdState();s.study=false;tdSave();tdRefresh('study');});}
    if(c){if(S.study)c.innerHTML=`<span class="ms">translate</span>Traduit en ${esc(LN(S.lang).replace(/\s*\(.*\)/,''))} · <b>Voir l’original</b>`;else c.remove();}
    return;}
  const b=$('k91-trb');if(b)b.classList.toggle('on',!!(S.course||S.annale));
  ['course','annale'].forEach(d=>{const sc=$('ca-scroll-'+d);if(sc)sc.classList.toggle('k91-trd',!!S[d]);});
  let chip=$('k91-trchip');
  if(S.course||S.annale){
    if(!chip){chip=D.createElement('button');chip.id='k91-trchip';chip.type='button';const top=D.querySelector('#ca-viewer .ca-top');if(top)top.appendChild(chip);chip.addEventListener('click',()=>{const s=tdState();const was={course:s.course,annale:s.annale};s.course=false;s.annale=false;s._was=was;tdSave();tdRefresh('course');tdRefresh('annale');tdUi();});}
    chip.innerHTML=`<span class="ms">translate</span>${esc(LN(S.lang).replace(/\s*\(.*\)/,''))} · <b>Voir l’original</b>`;
  }else if(chip)chip.remove();
}

/* ── menu « Traduire » ── */
function favLangs(cur){let a=J('kp_k98_langs',null);a=(Array.isArray(a)&&a.length?a:['fr','es','en','pt']).filter((c,i,r)=>LANGS.some(l=>l[0]===c)&&r.indexOf(c)===i);if(cur&&!a.includes(cur))a.push(cur);return a;}
function trMenu(btn){
  const old=D.querySelector('.k91-trm');if(old){old.remove();return;}
  const S=tdState();if(!S)return;const st=VV()===SV,solo=!st&&!!VV().P.solo,any=()=>st?S.study:S.course||S.annale,ref=()=>{if(st)tdRefresh('study');else{tdRefresh('course');tdRefresh('annale');}};
  const m=D.createElement('div');m.className='k91-trm k91-pop';
  const hasKey=!!LS('kcu_gemini_key','');
  m.innerHTML=`<div class="k91-ph"><span class="ms">translate</span>Traduire</div>
    <div class="k98-lgs"></div>
    <label class="k91-lab">Traduire tout le document</label>
    ${st?`<button class="k98-trgo${S.study?' on':''}" data-td="study"><span class="ms">${S.study?'undo':'translate'}</span>${S.study?'Revenir à l’original':'Traduire tout le cours'}</button>`:solo?`<button class="k98-trgo${S.course?' on':''}" data-td="course"><span class="ms">${S.course?'undo':'translate'}</span>${S.course?'Revenir à l’original':'Traduire tout le document'}</button>`:`<div class="k91-tg k98-tg">
      <button data-td="course" class="${S.course?'on':''}"><span class="ms">menu_book</span>Le cours</button>
      <button data-td="annale" class="${S.annale?'on':''}"><span class="ms">quiz</span>L’annale</button>
      <button data-td="both" class="${S.course&&S.annale?'on':''}"><span class="ms">done_all</span>Les deux</button>
    </div>`}
    ${any()&&!st&&!solo?'<button class="k91-wide" data-td="off"><span class="ms">undo</span>Revenir à l’original</button>':''}
    <label class="k91-lab">Qualité</label>
    <div class="k91-tg k91-eng">
      <button data-eng="google" class="${TRS.eng!=='gemini'?'on':''}"><b>Google</b><small>rapide, gratuit</small></button>
      <button data-eng="gemini" class="${TRS.eng==='gemini'?'on':''}"${hasKey?'':' title="Colle ta clé Gemini (gratuite) dans Cours ↔ Annales ou l’Atelier IA"'}><b>Gemini</b><small>${hasKey?'vocabulaire médical':'il faut ta clé Gemini'}</small></button>
    </div>
    <label class="k91-lab">Juste un morceau</label>
    <div class="k98-tips">
      <div><span class="ms">text_select_start</span>Un passage : glisse dessus, puis « Traduire »</div>
      <div><span class="ms">ads_click</span>Un mot : clic droit dessus</div>
      <label class="k93-tipsw"><span class="ms">mouse</span><span>La phrase sous la souris</span><input type="checkbox" data-hv ${TRS.hover?'checked':''}><i class="k93-sw2"></i></label>
    </div>`;
  D.body.appendChild(m);place(m,btn);
  /* v98 : tes langues en un clic (4 au départ), « Ajouter » ouvre la liste complète à la place du reste du menu */
  const lgDraw=()=>{const F=favLangs(S.lang);m.querySelector('.k98-lgs').innerHTML=F.map(c=>`<button data-l="${c}" class="${c===S.lang?'on':''}">${esc(LN(c).replace(/\s*\(.*\)/,''))}${F.length>2&&c!==S.lang?'<i class="ms" data-lx title="Enlever de ma liste">close</i>':''}</button>`).join('')+'<button class="add" data-ladd title="Ajouter une autre langue"><span class="ms">add</span>Autre</button>';};
  lgDraw();place(m,btn);
  const pick=c=>{TRS.lang=c;SS('kp_k91_lang',c);S.lang=c;tdSave();lgDraw();if(any()){ref();tdPrefetch();}};
  const addOpen=()=>{const F=favLangs(S.lang),b=D.createElement('div');b.className='k98-ladd';
    b.innerHTML=`<div class="k91-ph"><button data-lback aria-label="Retour"><span class="ms">arrow_back</span></button>Ajouter une langue</div><input type="search" placeholder="Chercher une langue…" class="k91-lq"><div class="k91-ll">${LANGS.filter(l=>!F.includes(l[0])).map(l=>`<button data-lnew="${l[0]}">${esc(l[1])}</button>`).join('')}</div>`;
    m.style.height=m.offsetHeight+'px';m.appendChild(b);const q=b.querySelector('.k91-lq');q.focus();
    q.addEventListener('input',()=>{const v=q.value.toLowerCase();b.querySelectorAll('[data-lnew]').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(v)||x.dataset.lnew.includes(v)?'':'none');});};
  const addClose=()=>{const b=m.querySelector('.k98-ladd');if(b)b.remove();m.style.height='';};
  m.addEventListener('click',e=>{
    if(e.target.closest('[data-ladd]')){addOpen();return;}
    if(e.target.closest('[data-lback]')){addClose();return;}
    const nw=e.target.closest('[data-lnew]');if(nw){SS('kp_k98_langs',JSON.stringify(favLangs(S.lang).concat(nw.dataset.lnew)));addClose();pick(nw.dataset.lnew);place(m,btn);return;}
    const l=e.target.closest('[data-l]');if(l){if(e.target.closest('[data-lx]')){SS('kp_k98_langs',JSON.stringify(favLangs(S.lang).filter(c=>c!==l.dataset.l)));lgDraw();return;}pick(l.dataset.l);return;}
    const t=e.target.closest('[data-td]');if(t){const v=t.dataset.td;
      if(v==='off'){S.course=S.annale=S.study=false;}else if(v==='both'){const on=!(S.course&&S.annale);S.course=S.annale=on;}else S[v]=!S[v];
      tdSave();ref();m.remove();if(any()){tdPrefetch();htoast(`Traduction en ${LN(S.lang).replace(/\s*\(.*\)/,'')} : ${solo?'document':st?'cours':S.course&&S.annale?'cours et annale':S.course?'cours':'annale'}`);}return;}
    const g=e.target.closest('[data-eng]');if(g){if(g.dataset.eng==='gemini'&&!LS('kcu_gemini_key','')){askGemKey().then(ok=>{if(ok){TRS.eng='gemini';SS('kp_k91_eng','gemini');m.remove();ref();}});return;}
      TRS.eng=g.dataset.eng;SS('kp_k91_eng',TRS.eng);m.querySelectorAll('[data-eng]').forEach(b=>b.classList.toggle('on',b===g));ref();return;}
  });
  m.querySelector('[data-hv]').addEventListener('change',e=>{TRS.hover=e.target.checked;SS('kp_k91_hover',TRS.hover?'1':'0');});
  outsideClose(m,btn);
}
async function askGemKey(){
  if(typeof kcPrompt!=='function')return false;
  const k=await kcPrompt('Colle ta clé Gemini (gratuite sur aistudio.google.com → « Get API key »)','',{ok:'Enregistrer',icon:'key'});
  if(k&&String(k).trim().length>20){SS('kcu_gemini_key',String(k).trim());return true;}return false;
}
function place(m,btn){
  const r=btn.getBoundingClientRect();
  m.style.top=Math.round(Math.min(r.bottom+8,innerHeight-m.offsetHeight-10))+'px';
  m.style.left=Math.round(clamp(r.right-m.offsetWidth,8,innerWidth-m.offsetWidth-8))+'px';
}
function outsideClose(m,btn,cb){setTimeout(()=>D.addEventListener('pointerdown',function f(e){if(!m.isConnected){D.removeEventListener('pointerdown',f,true);return;}if(m.contains(e.target)||(btn&&btn.contains(e.target))||(e.target.closest&&e.target.closest('.ksy-m,.kc-dlg-bg')))return;m.remove();D.removeEventListener('pointerdown',f,true);if(cb)cb();},true),0);}

/* ═════════════════════ 2. Sélection de texte (bleue) + barre d'actions ═════════════════════ */
const SEL={tt:null,on:false,el:null,doc:null,p:0,i0:-1,i1:-1,T:null,rect:null,words:[]};
const tkey=el=>{const V=VV();return V?tkeyOf(V,el.dataset.doc,+el.dataset.p):'';};
function wordAt(T,x,y){
  let best=-1,bd=1e9,bt=1e9;
  T.words.forEach((w,i)=>{const dx=x<w.x0?w.x0-x:x>w.x1?x-w.x1:0,dy=y<w.y0?w.y0-y:y>w.y1?y-w.y1:0;const d=dx*1.6+dy*3,t=Math.abs(y-(w.y0+w.y1)/2);if(d<bd||(d===bd&&t<bt)){bd=d;bt=t;best=i;}});   /* v166 : deux lignes serrées qui se touchent → la plus proche de la souris */
  return {i:best,d:bd};
}
/* ═════ v166 (20 déc. 2026) : exactement ce qui est sous la souris ═════
   Avant : une large marge autour des mots (2 % de la page), et le plus PETIT texte de la zone gagnait, pas celui sous la souris (≈ 1 position sur 5 fausse sur une page dense).
   Distances en points de la page (mêmes unités en largeur et en hauteur). */
/* ligne visée ; ref = ligne de départ (pendant un glissé : on reste dans sa colonne tant que la souris n'est pas SUR une autre ligne) */
function lineAim(T,x,y,ref){
  let best=null,bd=1e9;
  T.lines.forEach(l=>{if(!l.w.length)return;const dx=(x<l.x0?l.x0-x:x>l.x1?x-l.x1:0)*T.W,dy=(y<l.y0?l.y0-y:y>l.y1?y-l.y1:0)*T.H,m=Math.abs(y-(l.y0+l.y1)/2)*T.H*.01;
    const d=(!dx&&!dy?0:dy?dy*3+dx*.5:dx*.05)+m+(ref&&(dx||dy)&&(l.x1<ref.x0-.01||l.x0>ref.x1+.01)?40:0);if(d<bd){bd=d;best=l;}});
  return best;
}
/* bord d'une sélection sur une ligne : le mot touché ; entre deux mots, celui du côté choisi (jamais un mot que la souris n'a pas touché) */
function edgeWord(l,x,start){
  const W=l.w,k=W.findIndex(w=>x>=w.x0&&x<=w.x1);if(k>=0)return W[k].i;
  if(start)return (W.find(w=>w.x0>x)||W[W.length-1]).i;
  const B=W.filter(w=>w.x1<x);return (B[B.length-1]||W[0]).i;
}
/* mots entre le point d'appui (l0, x0) et la souris (x, y)
   v167 : une ligne n'est prise que si la souris l'a vraiment atteinte (avant : la plus proche, même encore loin dessous) */
function lineReach(T,l0,x,y){
  const on=T.lines.filter(l=>l.w.length&&x>=l.x0&&x<=l.x1&&y>=l.y0&&y<=l.y1);if(on.length)return lineAim({lines:on,W:T.W,H:T.H},x,y);
  const dn=y>=(l0.y0+l0.y1)/2,C=T.lines.filter(l=>l===l0||l.w.length&&l.x1>=l0.x0-.01&&l.x0<=l0.x1+.01&&(dn?l.y0<=y&&l.y0>=l0.y0-.002:l.y1>=y&&l.y1<=l0.y1+.002));
  return lineAim({lines:C,W:T.W,H:T.H},x,y,l0);
}
/* v176 : dans un tableau, glisser vers une AUTRE colonne prend toutes les cases entre le départ et la souris (avant : la sélection restait dans la colonne de départ).
   null = pas un tableau, ou la souris est encore dans la même colonne → sélection de texte normale. */
function tblWords(T,l0,x0,x,y){
  if(typeof window.kcTableText!=='function')return null;const n=T.words.length;
  if(!T._tb||T._tb.n!==n){let t=null;try{t=window.kcTableText(T.words,T.W/T.H);}catch(e){}T._tb={n,t};}
  const t=T._tb.t;if(!t)return null;const C=t.C,R=t.R,h=t.h,cy=(l0.y0+l0.y1)/2;
  const top=R[0].y0,bot=R[R.length-1].y1;if(cy<top-h*.3||cy>bot+h*.3||y<top-h*2.5||y>bot+h*4)return null;
  const col=v=>{for(let i=0;i<C.length-1;i++)if(v<(C[i].x1+C[i+1].x0)/2)return i;return C.length-1;};
  if(col(l0.x0+.002)!==col(l0.x1-.002))return null;   /* phrase sur toute la largeur */
  if(T.lines.some(l=>l!==l0&&l.w.length&&y>=l.y0&&y<=l.y1&&x>=l.x0&&x<=l.x1&&col(l.x0+.002)!==col(l.x1-.002)))return null;
  /* v233 : une colonne n'est prise que si la souris a vraiment touché un de ses mots (avant : dépasser le bord de la case de quelques pixels prenait aussi la case d'à côté) */
  const qa=Math.min(cy,y),qb=Math.max(cy,y),xa=Math.min(x0,x),xb=Math.max(x0,x),K0=R.filter(r=>r.y1>=qa&&r.y0<=qb),hit=new Set();
  T.words.forEach(w=>{const my=(w.y0+w.y1)/2;if(w.x1>=xa&&w.x0<=xb&&K0.some(r=>my>=r.y0-h*.2&&my<=r.y1+h*.2))hit.add(col((w.x0+w.x1)/2));});
  if(hit.size<2)return null;const c0=Math.min(...hit),c1=Math.max(...hit),lo=c0?(C[c0-1].x1+C[c0].x0)/2:C[0].x0-.02,hi=c1<C.length-1?(C[c1].x1+C[c1+1].x0)/2:C[c1].x1+.02;
  const ya=Math.min(cy,y),yb=Math.max(cy,y),K=R.filter(r=>r.y1>=ya&&r.y0<=yb);if(!K.length)return null;
  const y0=Math.min(...K.map(r=>r.y0))-h*.2,y1=Math.max(...K.map(r=>r.y1))+h*.2;
  const W=T.words.filter(w=>{const mx=(w.x0+w.x1)/2,my=(w.y0+w.y1)/2;return mx>=lo&&mx<=hi&&my>=y0&&my<=y1;});return W.length?W:null;
}
function dragWords(T,l0,x0,x,y){
  if(!l0)return [];const tw=tblWords(T,l0,x0,x,y);if(tw)return tw;const l1=lineReach(T,l0,x,y);if(!l1)return [];
  const a=T.lines.indexOf(l0),b=T.lines.indexOf(l1),fw=a===b?x>=x0:b>a;
  const i=edgeWord(l0,x0,fw),j=edgeWord(l1,x,!fw);
  return fw?(i<=j?wordsBetween(T,i,j):[]):(j<=i?wordsBetween(T,j,i):[]);
}
/* paragraphe sous la souris (le plus proche, à un cheveu près) */
function lineGap(T,l,x,y){const dx=(x<l.x0?l.x0-x:x>l.x1?x-l.x1:0)*T.W,dy=(y<l.y0?l.y0-y:y>l.y1?y-l.y1:0)*T.H;return Math.hypot(dx,dy)+Math.abs(y-(l.y0+l.y1)/2)*T.H*.001;}
function blockAim(T,x,y,strict){   /* v167 : strict = la souris est sur une ligne (traduction au survol), sinon dans le paragraphe */
  if(!T)return null;let best=null,bd=1e9;
  T.blocks.forEach(b=>{if(x<b.x0-.004||x>b.x1+.004||y<b.y0-.003||y>b.y1+.003)return;const d=Math.min(...b.lines.map(l=>lineGap(T,l,x,y)));if(d<bd){bd=d;best=b;}});
  return best&&(!strict||bd<=best.lines[0].h*T.H*.35)?best:null;
}
/* le mot précis sous la souris, marqué d'un trait fin quand un outil est en main → on voit ce qu'on va toucher avant de cliquer */
let WMK=null;
/* v174 : mots d'un cadre traduit, là où on les VOIT (avant : la place des mots espagnols cachés dessous → deux moitiés de mots en bleu) */
function trToks(el,d){
  const k=el.clientWidth+':'+d.style.cssText;if(d._tk&&d._tk.k===k)return d._tk;
  const pr=el.getBoundingClientRect(),K=txToks(d).filter(t=>t.R.length).map(t=>({R:t.R,F:t.R.map(r=>[(r.left-pr.left)/pr.width,(r.top-pr.top)/pr.height,(r.right-pr.left)/pr.width,(r.bottom-pr.top)/pr.height])}));
  const t=[];(function w(x){for(const c of x.childNodes){if(c.nodeType===3){for(const m of c.data.matchAll(/\S+/g))t.push(m[0]);}else if(c.nodeType===1)w(c);}})(d);K.forEach((q,i)=>{q.t=t[i]||'';});return d._tk={k,K};
}
const trTok=(K,x,y,k)=>{let b=-1,bd=1e9;K.forEach((t,i)=>t.F.forEach(r=>{const dx=(x<r[0]?r[0]-x:x>r[2]?x-r[2]:0)*k,dy=y<r[1]?r[1]-y:y>r[3]?y-r[3]:0,q=dx+dy*3;if(q<bd){bd=q;b=i;}}));return b;};
/* mots traduits du mot a au mot b → rectangles (un par ligne), texte, et les mots du PDF qui correspondent (à peu près la même place dans la phrase) */
function trPick(el,d,T,a,b){
  const {K}=trToks(el,d),i0=Math.min(a,b),i1=Math.max(a,b),L=[];
  K.slice(i0,i1+1).flatMap(t=>t.F).forEach(r=>{const m=(r[1]+r[3])/2,l=L.find(q=>m>q[1]&&m<q[3]);if(l){l[0]=Math.min(l[0],r[0]);l[2]=Math.max(l[2],r[2]);}else L.push(r.slice());});
  const lay=d.parentNode,g=lay&&lay._G&&lay._G[+d.dataset.g],W=g?g.wi.map(i=>T.words[i]).filter(w=>w&&w!==g.bullet):[],n=K.length;
  const o0=Math.min(W.length-1,Math.round(i0/n*W.length)),o1=Math.max(o0+1,Math.round((i1+1)/n*W.length));
  return {tt:{t:K.slice(i0,i1+1).map(t=>t.t).join(' '),R:L.map(r=>[r[0]-.0015,r[1],r[2]+.0015,r[3]]),d,g:+d.dataset.g,a:i0,b:i1},ws:W.slice(o0,o1)};
}
/* v209 : mot (x0,x1,y0,y1) choisi par un cadre r = au moins 35 % de sa largeur dedans : jamais un morceau de mot, jamais un mot oublié parce que le cadre s'arrête au milieu */
const inZone=(r,x0,y0,x1,y1)=>{const cy=(y0+y1)/2;return cy>=r[1]&&cy<=r[3]&&(Math.min(x1,r[2])-Math.max(x0,r[0]))>=(x1-x0)*.35;};
/* v209 : texte VU dans un cadre quand la page est traduite (avant : les mots d'origine cachés dessous, donc une autre phrase, coupée). null = rien de traduit ici */
function seenText(el,T,r){
  const pr=el.getBoundingClientRect(),W=[];if(!pr.width)return null;
  const fr=d=>{const b=d.getBoundingClientRect();return [(b.left-pr.left)/pr.width,(b.top-pr.top)/pr.height,(b.right-pr.left)/pr.width,(b.bottom-pr.top)/pr.height];};
  const B=[...el.querySelectorAll('.k91-ts-b,.k91-tb-b')].filter(d=>!d.classList.contains('k93-off')&&!d.closest('.k91-off')&&d.offsetWidth).map(d=>({d,b:fr(d)}));
  const on=B.filter(({b})=>b[2]>r[0]&&b[0]<r[2]&&b[3]>r[1]&&b[1]<r[3]);if(!on.length)return null;let n=0;
  on.forEach(({d})=>trToks(el,d).K.forEach(t=>{const f=t.F.find(q=>inZone(r,...q));if(f){W.push({t:t.t,b:f});n++;}}));if(!n)return null;
  T&&T.words.forEach(w=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;if(inZone(r,w.x0,w.y0,w.x1,w.y1)&&!B.some(({b})=>cx>=b[0]&&cx<=b[2]&&cy>=b[1]&&cy<=b[3]))W.push({t:w.t,b:[w.x0,w.y0,w.x1,w.y1]});});
  const L=[];W.sort((a,b)=>a.b[1]-b.b[1]).forEach(w=>{const m=(w.b[1]+w.b[3])/2,l=L.find(l=>m>l.y0&&m<l.y1);if(l)l.w.push(w);else L.push({y0:w.b[1],y1:w.b[3],w:[w]});});
  return L.map(l=>l.w.sort((a,b)=>a.b[0]-b.b[0]).map(w=>w.t).join(' ')).join('\n');
}
/* mot affiché sous la souris (traduit s'il l'est) → sélection prête pour « Expliquer » */
function seenWord(el,T,x,y,cx,cy){const d=trBox(el,cx,cy);if(!d)return null;const b=el.getBoundingClientRect(),i=trTok(trToks(el,d).K,x,y,b.width/b.height);return i<0?null:trPick(el,d,T,i,i);}
function wordMark(el,T,x,y){
  if(T&&!PD&&ED.on&&!ED.editId){const b=el.getBoundingClientRect(),d=trBox(el,b.left+x*b.width,b.top+y*b.height);
    if(d){const {K}=trToks(el,d),i=trTok(K,x,y,b.width/b.height),r=i>=0&&K[i].F.find(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]),lay=el.querySelector('.k91-ed');
      if(!r||!lay){if(WMK)WMK.style.display='none';return;}
      if(!WMK||WMK.parentNode!==lay){if(WMK)WMK.remove();WMK=D.createElement('div');WMK.className='k166-w';lay.appendChild(WMK);}
      WMK.style.cssText=pos([r[0]-.001,r[1],r[2]+.001,r[3]])+';--c:'+(ED.on&&ED.tool==='hl'?ED.c:'#2f7bff');return;}}
  let w=null;if(T&&!PD&&ED.on&&!ED.editId){const l=lineAim(T,x,y);if(l&&lineGap(T,l,x,y)<l.h*T.H*.12)w=l.w.find(q=>x>=q.x0&&x<=q.x1)||null;}
  if(!w){if(WMK)WMK.style.display='none';return;}
  const lay=el.querySelector('.k91-ed');if(!lay)return;
  if(!WMK||WMK.parentNode!==lay){if(WMK)WMK.remove();WMK=D.createElement('div');WMK.className='k166-w';lay.appendChild(WMK);}
  const R=lineRects(T,[w])[0];WMK.style.cssText=pos(R)+';--c:'+(ED.on&&ED.tool==='hl'?ED.c:'#2f7bff');
}
/* v93 : un appui dans la marge, à hauteur d'une ligne de texte, part quand même de cette ligne (avant : cadre libre → mots oubliés) */
function lineAt(T,y){let best=null,bd=1e9;T.lines.forEach(l=>{const d=y<l.y0?l.y0-y:y>l.y1?y-l.y1:0;if(d<bd){bd=d;best=l;}});return bd<.0035?best:null;}
/* v167 : le mot sous la souris, ou juste contre elle. Lecture : il faut toucher le texte (≈ 1/5 de lettre de marge).
   wide (surligneur, gras, souligné, barré, doigt) : jusqu'à une lettre à côté. Plus loin = -1 : on trace un cadre exactement là où est la souris. */
function nearWord(T,x,y,wide){
  if(!T||!T.words||!T.words.length)return -1;
  const l=lineAim(T,x,y);if(!l)return -1;const h=l.h*T.H,mx=h*(wide===2?3:wide?.9:.2),my=h*(wide===2?.75:wide?.3:.06);
  if((x<l.x0?l.x0-x:x>l.x1?x-l.x1:0)*T.W>mx||(y<l.y0?l.y0-y:y>l.y1?y-l.y1:0)*T.H>my)return -1;
  const i=wordOnLine(T,l,x);if(i<0)return -1;const w=T.words[i],d=(x<w.x0?w.x0-x:x>w.x1?x-w.x1:0)*T.W;
  return d<=Math.max(mx,h*.6)?i:-1;   /* grand blanc au milieu d'une ligne (tableau, colonnes) : rien */
}
/* v174 : dans une question d'annale, la souris attrape le texte même un peu à côté (entre deux lignes, au bout d'une ligne) */
const aimW=(el,x,y,touch)=>{if(el.dataset.doc==='annale'){const b=[...el.querySelectorAll('.ca-ov .ca-qz')].some(z=>{const r=stR(z);return x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];});if(b)return 2;}return touch||(ED.on&&TXTOOL.includes(ED.tool));};
function wordOnLine(T,l,x){let best=-1,bd=1e9;l.w.forEach(w=>{const d=x<w.x0?w.x0-x:x>w.x1?x-w.x1:0;if(d<bd){bd=d;best=w.i;}});return best;}
/* v93 : mots entre deux mots, dans la même colonne (une page à deux colonnes ne mélange plus les colonnes) */
/* v135 : texte des mots dont le centre est dans le cadre r = [x0,y0,x1,y1] */
function rectText(T,r){if(!T||!T.words||!r)return '';let li=null,o='';T.words.forEach(w=>{if(!inZone(r,w.x0,w.y0,w.x1,w.y1))return;o+=(li===null?'':w.li!==li?'\n':' ')+w.t;li=w.li;});return fixText(o);}
function wordsBetween(T,a,b){
  if(a<0||b<0)return [];const i0=Math.min(a,b),i1=Math.max(a,b),A=T.words[i0],B=T.words[i1],la=T.lines[A.li],lb=T.lines[B.li];
  const c0=Math.min(la.x0,lb.x0)-.02,c1=Math.max(la.x1,lb.x1)+.02;
  return T.words.slice(i0,i1+1).filter(w=>{if(w.off||w.gi!==A.gi)return w===B&&!w.off;const l=T.lines[w.li];return w===A||w===B||(l.x1>c0&&l.x0<c1);});
}
/* rectangles d'un groupe de mots : un par ligne, même hauteur sur toute la ligne, jamais deux bandes l'une sur l'autre */
function lineRects(T,ws){
  const by=new Map();
  ws.forEach(w=>{const r=by.get(w.li);if(r){r.x0=Math.min(r.x0,w.x0);r.x1=Math.max(r.x1,w.x1);r.h=Math.max(r.h,w.h);if(w.ocr&&r.i1){r.i0=Math.min(r.i0,w.i0);r.i1=Math.max(r.i1,w.i1);}else r.i0=r.i1=0;}else by.set(w.li,{x0:w.x0,x1:w.x1,h:w.h,bl:w.bl,i0:w.ocr&&w.i0||0,i1:w.ocr&&w.i1||0});});
  const k=T.H/T.W;
  const out=[...by.entries()].map(([li,r])=>{const l=T.lines[li],bl=l&&l.bl!=null?l.bl:r.bl,h=r.h;
    /* v211 : mots d'une image : l'encre vraiment mesurée, plus une petite marge égale en haut et en bas */
    if(r.i0<r.i1){const L=(l&&l.w||[]).filter(w=>w.i0<w.i1&&w.x1>r.x0-h*k*12&&w.x0<r.x1+h*k*12);let a=Math.min(r.i0,...L.map(w=>w.i0)),b=Math.max(r.i1,...L.map(w=>w.i1));if(b-a>(r.i1-r.i0)*1.7){a=r.i0;b=r.i1;}const g=Math.max(.0015,(b-a)*.13);return [r.x0-h*.12*k,a-g,r.x1+h*.12*k,b+g];}
    return [r.x0-h*.12*k,bl-h*.93,r.x1+h*.12*k,bl+h*.27];}).sort((a,b)=>a[1]-b[1]);
  for(let i=1;i<out.length;i++){const a=out[i-1],b=out[i];if(b[1]<a[3]&&b[0]<a[2]&&b[2]>a[0]){const m=(a[3]+b[1])/2;a[3]=m;b[1]=m;}}
  return out.map(r=>r.map(v=>clamp(v,0,1)));
}
/* v132 : sur un passage traduit, le texte affiché n'a pas la place des mots d'origine → on prend les lignes du texte traduit */
function trFix(el,rects){
  if(!el||!rects||!rects.length)return rects;
  const bs=[...el.querySelectorAll('.k91-ts-b,.k91-tb-b')].filter(d=>!d.classList.contains('k93-off')&&!d.closest('.k91-off')&&d.offsetWidth);
  if(!bs.length)return rects;
  const pr=el.getBoundingClientRect();if(!pr.width||!pr.height)return rects;
  const fr=b=>[(b.left-pr.left)/pr.width,(b.top-pr.top)/pr.height,(b.right-pr.left)/pr.width,(b.bottom-pr.top)/pr.height];
  const out=[],used=new Set();
  rects.forEach(r=>{
    const cy=(r[1]+r[3])/2;
    const hit=bs.filter(d=>{const b=fr(d.getBoundingClientRect());return cy>=b[1]-.004&&cy<=b[3]+.004&&r[2]>b[0]&&r[0]<b[2];});
    if(!hit.length){out.push(r);return;}
    hit.forEach(d=>{if(used.has(d))return;used.add(d);
      const rg=D.createRange();rg.selectNodeContents(d);const L=[];
      [...rg.getClientRects()].forEach(c=>{if(c.width<1||c.height<1)return;const m=c.top+c.height/2;let a=L.find(x=>m>x[1]&&m<x[3]);
        if(!a)L.push([c.left,c.top,c.right,c.bottom]);else{a[0]=Math.min(a[0],c.left);a[1]=Math.min(a[1],c.top);a[2]=Math.max(a[2],c.right);a[3]=Math.max(a[3],c.bottom);}});
      if(!L.length)L.push([...[d.getBoundingClientRect()].map(b=>[b.left,b.top,b.right,b.bottom])[0]]);
      L.forEach(a=>{const f=fr({left:a[0],top:a[1],right:a[2],bottom:a[3]});out.push([f[0]-.002,f[1],f[2]+.002,f[3]].map(v=>clamp(v,0,1)));});
    });
  });
  return out;
}
function selRects(words){
  if(SEL.tx&&words===SEL.words)return SEL.tx.R;
  if(SEL.tt&&words===SEL.words)return SEL.tt.R;
  const T=SEL.T||(SEL.el&&TXTR.get(tkey(SEL.el)));
  if(T&&words.length)return trFix(SEL.el,lineRects(T,words));
  const by=new Map();words.forEach(w=>{const k=w.li;const r=by.get(k);if(r){r[0]=Math.min(r[0],w.x0);r[1]=Math.min(r[1],w.y0);r[2]=Math.max(r[2],w.x1);r[3]=Math.max(r[3],w.y1);}else by.set(k,[w.x0,w.y0,w.x1,w.y1]);});
  return [...by.values()];
}
/* v173 (21 déc. 2026) : la sélection garde les mêmes morceaux et ne fait que les déplacer.
   Avant : tout était effacé et recréé à chaque mouvement de souris → le navigateur recalculait toutes les pages (≈ 14 ms à chaque fois sur 61 pages). */
let SELB=null;
function selDraw(){
  const lay=SEL.el&&SEL.el.querySelector('.k91-ed');
  if(!lay||(!SEL.rect&&!SEL.words.length)){D.querySelectorAll('.k91-sel').forEach(x=>x.remove());SELB=null;return;}
  if(!SELB||SELB.parentNode!==lay){D.querySelectorAll('.k91-sel').forEach(x=>x.remove());SELB=D.createElement('div');SELB.innerHTML='<i hidden></i>'.repeat(6);SELB.className='k91-sel';lay.appendChild(SELB);}
  const cl='k91-sel'+(SEL.rect?' k135-zone':'');if(SELB.className!==cl)SELB.className=cl;
  D.querySelectorAll('.k232-far').forEach(x=>x.remove());if(SEL.far)SEL.far.pages.forEach(z=>{const l=z.el!==SEL.el&&z.el.querySelector('.k91-ed');if(!l)return;const d=D.createElement('div');d.className='k91-sel k135-zone k232-far';d.innerHTML=`<i style="${pos(z.r)}"></i>`;l.appendChild(d);});
  const R=SEL.rect?[SEL.rect]:selRects(SEL.words),K=SELB.children;
  while(K.length<R.length)SELB.insertAdjacentHTML('beforeend','<i hidden></i>'.repeat(6));
  for(let k=0;k<K.length;k++){const r=R[k],x=K[k];if(!r){if(!x.hidden)x.hidden=true;continue;}const c=pos(r);if(x._c!==c){x._c=c;x.style.cssText=c;}if(x.hidden)x.hidden=false;}
}
/* le cadre pendant qu'on le trace : posé au-dessus du document (rien n'est recalculé dans les pages), exactement au pixel de la souris */
let LBX=null;
function liveBox(el,r,b){
  if(!LBX){const sc=scrollerOf(el.dataset.doc),q=(sc||D.documentElement).getBoundingClientRect(),w=D.createElement('div');w.className='k173-live';
    w.style.cssText=`left:${q.left}px;top:${q.top}px;width:${sc?sc.clientWidth:innerWidth}px;height:${sc?sc.clientHeight:innerHeight}px`;
    w.innerHTML='<i></i>';D.body.appendChild(w);LBX={w,i:w.firstChild,l:sc?q.left:0,t:sc?q.top:0};}
  const x=b.left+r[0]*b.width-LBX.l,y=b.top+r[1]*b.height-LBX.t,st=LBX.i.style;
  st.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;st.width=((r[2]-r[0])*b.width).toFixed(1)+'px';st.height=((r[3]-r[1])*b.height).toFixed(1)+'px';
}
/* v232 : le cadre continue sur la page suivante (ou d'avant). r = cadre en fractions de la page de départ, sans limite en hauteur ; pages = sa part sur chaque page */
function farRect(el,x0,y0,e){
  const b=el.getBoundingClientRect(),y=(e.clientY-b.top)/b.height,x=clamp((e.clientX-b.left)/b.width,0,1);if(y>=-.004&&y<=1.004)return null;
  const r=[Math.min(x0,x),Math.min(y0,y),Math.max(x0,x),Math.max(y0,y)],q={l:b.left+r[0]*b.width,t:b.top+r[1]*b.height,r:b.left+r[2]*b.width,b:b.top+r[3]*b.height},pages=[];
  [...el.parentNode.children].forEach(p=>{if(!p.classList.contains(el.classList[0])||!p.dataset.p)return;const k=p.getBoundingClientRect(),w=Math.min(q.r,k.right)-Math.max(q.l,k.left),h=Math.min(q.b,k.bottom)-Math.max(q.t,k.top);if(w<6||h<8)return;
    pages.push({el:p,r:[(Math.max(q.l,k.left)-k.left)/k.width,(Math.max(q.t,k.top)-k.top)/k.height,(Math.min(q.r,k.right)-k.left)/k.width,(Math.min(q.b,k.bottom)-k.top)/k.height]});});
  return {r,pages:pages.length>1?pages:null};
}
function liveEnd(){if(LBX){LBX.w.remove();LBX=null;}}
function selClear(){SEL.tt=null;SEL.far=null;SEL.tx=null;SEL.el=null;SEL.words=[];SEL.rect=null;SEL.T=null;SEL.at=null;selDraw();const b=$('k91-selbar');if(b)b.remove();const t=$('k91-trpop');if(t)t.remove();}
function selText(){if(SEL.tt)return SEL.tt.t;return fixText(SEL.words.map(w=>w.t).join(' '));}
const wc=w=>[(w.x0+w.x1)/2,(w.y0+w.y1)/2];
const hitW=(o,w)=>{const [cx,cy]=wc(w);return o.rects.some(r=>inR(r,cx,cy));};
/* quels effets couvrent déjà tous les mots choisis (pour proposer « enlever ») */
function covState(el,ws){
  const doc=el.dataset.doc,p=+el.dataset.p,L=edList(doc).filter(o=>o.p===p&&o.rects&&!o.zone),st={};
  ['hl','bd','ul','st'].forEach(t=>{const ms=L.filter(o=>o.t===t);st[t]=!!(ws.length&&ms.length&&ws.every(w=>ms.some(o=>hitW(o,w))));});
  return st;
}
/* v94 : couleurs simples, comme dans le QCM — 5 couleurs dans la barre + bouton palette (18 couleurs, « autre couleur », intensité / épaisseur).
   Avant : couleurs pastel + « à moi » + sélecteur du système qui s'ouvrait dans le coin de l'écran. */
const PALH=[['#ffd43b','Jaune'],['#ffe066','Jaune pâle'],['#ffa94d','Orange'],['#ff8787','Rouge'],['#f783ac','Rose'],['#e599f7','Mauve'],['#b197fc','Violet'],['#748ffc','Indigo'],['#74c0fc','Bleu'],['#66d9e8','Turquoise'],['#63e6be','Menthe'],['#69db7c','Vert'],['#a9e34b','Vert pomme'],['#d8f5a2','Vert pâle'],['#ced4da','Gris'],['#868e96','Gris foncé'],['#212529','Noir'],['#c92a2a','Rouge foncé']];
const PALI=[['#212529','Noir'],['#495057','Gris foncé'],['#868e96','Gris'],['#c92a2a','Rouge foncé'],['#e03131','Rouge'],['#f76707','Orange'],['#f59f00','Jaune foncé'],['#2f9e44','Vert'],['#087f5b','Vert sapin'],['#0c8599','Turquoise'],['#1c7ed6','Bleu'],['#1864ab','Bleu foncé'],['#3b5bdb','Indigo'],['#7048e8','Violet'],['#ae3ec9','Mauve'],['#d6336c','Rose'],['#862e9c','Prune'],['#ffffff','Blanc']];
const RECD={hl:['#ffe066','#69db7c','#74c0fc','#f783ac','#ffa94d'],ink:['#212529','#e03131','#1c7ed6','#2f9e44','#7048e8']};
const ceq=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
function REC(kind){const a=J('kp_k94_rec_'+kind,null);return Array.isArray(a)&&a.length?a.slice(0,5):RECD[kind].slice();}
function recAdd(kind,c){const a=REC(kind);if(a.some(x=>ceq(x,c)))return;a.unshift(c);SS('kp_k94_rec_'+kind,JSON.stringify(a.slice(0,5)));}
function cName(c){const f=PALH.concat(PALI).find(x=>ceq(x[0],c));return f?f[1]:(CNAME[String(c).toLowerCase()]||'Ma couleur');}
function swatchHtml(kind,cur,attr){
  const on=c=>cur&&ceq(cur,c)?' on':'';
  let list=kind==='note'?NOTEC.slice():REC(kind);if(cur&&!list.some(c=>ceq(c,cur)))list=[cur].concat(list.slice(0,4));   /* la couleur en cours est toujours visible */
  return `<span class="k93-sw${kind==='ink'?' ink':''}">${list.map(c=>`<i ${attr}="${c}" class="k93-c${on(c)}" style="--c:${c}" title="${esc(cName(c))}"></i>`).join('')}<button type="button" class="k94-palb" data-cpal="${kind}" title="Plus de couleurs${kind==='hl'?', intensité':''}"><span class="ms">palette</span></button></span>`;
}
/* la palette (petite fenêtre) : grille de couleurs + autre couleur + intensité (surligneur) / épaisseur (stylo) */
function palPop(anchor,kind,cur,cb,opt){
  opt=opt||{};
  const old=D.querySelector('.k94-pal');if(old){const same=old._a===anchor||(old._kind===kind&&anchor&&anchor.closest&&old._from===(anchor.closest('#k91-edtb,#k91-selbar,#k93-obar')||{}).id);old.remove();if(same)return;}
  const m=D.createElement('div');m.className='k90-pal k94-pal';m._a=anchor;m._kind=kind;m._from=(anchor&&anchor.closest&&(anchor.closest('#k91-edtb,#k91-selbar,#k93-obar')||{}).id)||'';
  let col=cur;
  const G=kind==='ink'?PALI:PALH;
  const draw=()=>{
    const extra=(kind==='note'?NOTEC:REC(kind)).filter(c=>!G.some(x=>ceq(x[0],c)));
    m.innerHTML=`<div class="k90-pal-h">${kind==='ink'?'Couleur de l’encre':kind==='note'?'Couleur de la note':'Couleur du surligneur'}</div>
      <div class="k90-pal-g">${G.map(([c,n])=>`<button type="button" class="k89-ac${ceq(col,c)?' on':''}" data-pc="${c}" title="${esc(n)}" style="--c:${c}"></button>`).join('')}
        ${extra.map(c=>`<button type="button" class="k89-ac${ceq(col,c)?' on':''}" data-pc="${c}" title="Ma couleur" style="--c:${c}"></button>`).join('')}
        <label class="k90-cc" title="Choisir n’importe quelle couleur"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(col||'')?col:'#ffd43b'}"><span class="ms">colorize</span></label></div>
      ${opt.onInt?`<div class="k90-pal-h">Intensité <b>${Math.round(opt.o*100)} %</b></div>
      <div class="k90-op"><span>Clair</span><input type="range" min="15" max="95" step="1" value="${Math.round(opt.o*100)}" data-op><span>Foncé</span></div>
      <div class="k90-op-q">${[[.3,'Léger'],[.45,'Normal'],[.65,'Marqué'],[.85,'Fort']].map(([v,l])=>`<button type="button" data-opv="${v}" class="${Math.abs(opt.o-v)<.03?'on':''}">${l}</button>`).join('')}</div>
      <div class="k90-prev"><span>Aperçu : </span><mark style="--c:${col};--o:${opt.o}">Músculos respiratorios</mark></div>`:''}
      ${opt.onW?`<div class="k90-pal-h">Épaisseur du trait</div>
      <div class="k90-op-q k90-w">${[[.002,'Fin'],[.0035,'Moyen'],[.006,'Épais']].map(([v,l])=>`<button type="button" data-w="${v}" class="${Math.abs(opt.w-v)<.0005?'on':''}"><i style="height:${Math.round(v*900)}px;background:${col}"></i>${l}</button>`).join('')}</div>`:''}`;
  };
  draw();D.body.appendChild(m);
  const r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:innerHeight/2,width:0};
  const up=r.top>innerHeight*.55;
  m.style.top=Math.round(up?Math.max(8,r.top-m.offsetHeight-10):Math.min(r.bottom+10,innerHeight-m.offsetHeight-8))+'px';
  m.style.left=Math.round(clamp(r.left+r.width/2-m.offsetWidth/2,8,innerWidth-m.offsetWidth-8))+'px';
  const pick=c=>{col=c;if(kind!=='note')recAdd(kind,c);cb(c);if(opt.closeOnPick){m.remove();return;}draw();};
  m.addEventListener('pointerdown',e=>{e.stopPropagation();if(!e.target.closest('input'))e.preventDefault();});
  m.addEventListener('click',e=>{e.stopPropagation();
    const c=e.target.closest('[data-pc]');if(c){pick(c.dataset.pc);return;}
    const v=e.target.closest('[data-opv]');if(v&&opt.onInt){opt.o=+v.dataset.opv;opt.onInt(opt.o);draw();return;}
    const w=e.target.closest('[data-w]');if(w&&opt.onW){opt.w=+w.dataset.w;opt.onW(opt.w);draw();}});
  m.addEventListener('input',e=>{
    if(e.target.matches('[data-op]')&&opt.onInt){opt.o=+e.target.value/100;opt.onInt(opt.o);const h=m.querySelector('.k90-pal-h b');if(h)h.textContent=e.target.value+' %';const mk=m.querySelector('.k90-prev mark');if(mk)mk.style.setProperty('--o',opt.o);m.querySelectorAll('[data-opv]').forEach(b=>b.classList.toggle('on',Math.abs(opt.o-b.dataset.opv)<.03));}});
  m.addEventListener('change',e=>{if(e.target.type==='color')pick(e.target.value);});
  /* clic ailleurs = fermée (le bouton palette, lui, ouvre / ferme) */
  setTimeout(()=>D.addEventListener('pointerdown',function f(e){if(!m.isConnected){D.removeEventListener('pointerdown',f,true);return;}if(m.contains(e.target)||(e.target.closest&&e.target.closest('.k94-palb')))return;m.remove();D.removeEventListener('pointerdown',f,true);},true),0);
}
D.addEventListener('keydown',e=>{if(e.key==='Escape'){const p=D.querySelector('.k94-pal');if(p){p.remove();e.stopPropagation();}}},true);
/* v173 : petite barre. Dedans : Traduire, Expliquer, les couleurs, et UNE case qui retient le dernier outil utilisé.
   Tout le reste est rangé dans « … », avec son nom écrit. Elle s'ouvre du côté où la souris s'est arrêtée et suit le document. */
const SBT={copy:['content_copy','Copier'],bd:['format_bold','Gras'],ul:['format_underlined','Souligner'],st:['strikethrough_s','Barrer'],rp:['edit_note','Remplacer le texte'],wo:['ink_eraser','Cacher'],note:['sticky_note_2','Ajouter une note'],zoom:['zoom_out_map','Agrandir en image']};
const SBO={bd:'Enlever le gras',ul:'Ne plus souligner',st:'Ne plus barrer'};
/* v227 : « Remplacer le texte » et « Cacher » changent le document : seulement en mode « Modifier » */
const sbList=txt=>(txt?['copy','rp','note','wo']:['zoom','note','wo']).filter(a=>(ED.on&&!SEL.tx)||(a!=='rp'&&a!=='wo'));
/* couleur déjà posée sur tous les mots choisis (null si plusieurs) */
function hlNow(el,ws){if(SEL.tx)return txState(SEL.tx).c;const ms=edList(el.dataset.doc).filter(o=>o.p===+el.dataset.p&&o.t==='hl'&&o.rects&&!o.zone&&ws.some(w=>hitW(o,w)));return ms.length&&ms.every(m=>ceq(m.c,ms[0].c))?ms[0].c:null;}
function selBar(){
  let b=$('k91-selbar');if(b)b.remove();
  if(!SEL.el||(!SEL.words.length&&!SEL.rect))return;
  b=D.createElement('div');b.id='k91-selbar';b.className='k91-selbar k173-sb';
  const txt=!!SEL.words.length,st=SEL.tx?txState(SEL.tx):txt?covState(SEL.el,SEL.words):{},doc=SEL.el.dataset.doc,S=tdState(),kL=txt?'kp_sb_tx':'kp_sb_zn';
  const tdOn=!SEL.tx&&!!(S&&S[doc]),tsHit=txt&&!SEL.tx&&tsAt(SEL.el,SEL.words).length,cur=st.hl?hlNow(SEL.el,SEL.words):null;
  const all=(txt?['st']:[]).concat(sbList(txt));let last=LS(kL,all.includes('copy')?'copy':'zoom');if(!all.includes(last))last=all[0];
  const nm=a=>st[a]?SBO[a]:SBT[a][1],bt=(a,ic,tip,c)=>`<button type="button" data-sa="${a}" class="${c||''}" data-tip="${tip}" aria-label="${tip}"><span class="ms">${ic}</span></button>`;
  const row=(at,ic,t,c)=>`<button type="button" ${at} class="k173-r ${c||''}"><span class="ms">${ic}</span><span>${t}</span></button>`;
  let cols=REC('hl');if(cur&&!cols.some(c=>ceq(c,cur)))cols=[cur].concat(cols.slice(0,4));
  const orig=tsHit?bt('tsx','undo','Remettre l’original','k93-orig'):tdOn&&txt?bt('tdo','visibility','Original ici','k93-orig'):'';
  b.innerHTML=(orig||bt(txt?'tr':'ztr','translate','Traduire','k173-tr'))+bt(txt?'ex':'zex','psychology_alt','Expliquer','k173-ex')+(txt?(window.kcFxFind&&window.kcFxFind(selText())?bt('fx','function','Formule vivante'):''):bt('zsc','image_search','Schéma à compléter')+(window.kcMaths&&window.kcMaths()?bt('zfx','function','Formule vivante'):''))
    +`<span class="k91-sep"></span><span class="k173-cs">${cols.map(c=>{const on=cur&&ceq(c,cur),t=on?'Enlever le surlignage':esc(cName(c));return `<button type="button" data-sc="${c}" class="k173-c${on?' on':''}" style="--c:${c}" data-tip="${t}" aria-label="${t}">${on?'<span class="ms">close</span>':''}</button>`;}).join('')}</span><span class="k91-sep"></span>`
    +(txt?['bd','ul'].map(a=>bt(a,SBT[a][0],nm(a),st[a]?'k93-on':'')).join('')+'<span class="k91-sep"></span>':'')   /* v227 : gras et souligner toujours là, sans ouvrir « … » */
    +bt(last,SBT[last][0],nm(last),st[last]?'k93-on':'')+`<button type="button" data-sbm data-tip="Plus d’outils" aria-label="Plus d’outils" aria-expanded="false"><span class="ms">more_horiz</span></button>
    <div class="k173-m" hidden>${orig?row('data-sa="tr"','translate',tsHit?'Traduire à nouveau':'Traduire'):''}${(txt?['st']:[]).concat(sbList(txt)).map(a=>row(`data-sa="${a}"`,SBT[a][0],nm(a),st[a]?'k93-on':'')).join('')}
      ${row('data-sbp','palette','Autre couleur')}${st.hl&&!cur?row('data-sa="hlx"','format_color_reset','Enlever le surlignage'):''}</div>`;
  if(SEL.far)b.querySelectorAll('[data-sa]:not([data-sa="ztr"]):not([data-sa="zex"]),[data-sbm],.k91-sep:last-of-type').forEach(x=>x.remove());   /* v232 : sur plusieurs pages : traduire, expliquer, surligner */
  D.body.appendChild(b);
  {const exb=b.querySelector('[data-sa="ex"]');if(exb){const go=()=>{try{if(SEL.el&&SEL.words.length)exWords(SEL.el,SEL.T||TXTR.get(tkey(SEL.el)),SEL.words,true);}catch(e){}};exb.addEventListener('pointerenter',go,{once:true});exb.addEventListener('pointerdown',go,{once:true});}}   /* v137 : l'IA démarre dès le survol */
  /* v209 : mots déjà surlignés DANS le PDF → on peut enlever cette couleur aussi */
  if(txt&&!st.hl&&!SEL.tx){const el0=SEL.el,R0=selRects(SEL.words);natIn(doc,+el0.dataset.p,R0).then(F=>{const c=b.querySelector('.k173-cs');if(!F.length&&!refIn(el0,R0).length||!b.isConnected||!c||b.querySelector('[data-sa="hlx"]')||natAll(el0))return;c.insertAdjacentHTML('beforebegin',bt('hlx','format_color_reset','Enlever le surlignage'));selPlace();}).catch(()=>{});}
  if(txt&&!orig&&!SEL.tt&&!SEL.tx)trWarm(SEL.el,SEL.words.map(w=>w.i));
  if(window.KAI&&KAI.warm&&KAI.hasKey&&KAI.hasKey())KAI.warm();if(window.KFAST)KFAST.warm();   /* v132 : connexion à l'IA préparée → « Expliquer » répond plus vite */
  selPlace();
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{e.stopPropagation();
    if(e.target.closest('[data-sbm]')){sbMenu(b);return;}
    if(e.target.closest('[data-sbp]')){sbMenu(b,false);palPop(b.querySelector('[data-sbm]'),'hl',ED.c,c=>{ED.c=c;SS('kp_k91_c',c);selAct('hl',c);},{closeOnPick:true});return;}
    const sc=e.target.closest('[data-sc]');if(sc){ED.c=sc.dataset.sc;SS('kp_k91_c',ED.c);selAct('hl',ED.c);return;}
    const a=e.target.closest('[data-sa]');if(!a)return;if(SBT[a.dataset.sa]&&!['bd','ul'].includes(a.dataset.sa))SS(kL,a.dataset.sa);selAct(a.dataset.sa);});
}
function sbMenu(b,on){
  const m=b.querySelector('.k173-m');if(!m)return;if(on==null)on=m.hidden;m.hidden=!on;b.classList.toggle('open',on);b.querySelector('[data-sbm]').setAttribute('aria-expanded',on);if(!on)return;
  const r=b.getBoundingClientRect(),h=m.offsetHeight+8,dn=innerHeight-r.bottom>=h+6,up=r.top>=h+6;
  m.classList.toggle('up',b.classList.contains('dn')?!dn&&up:up||!dn);   /* du côté libre : jamais sur les mots choisis s'il y a la place */
}
/* près de l'endroit où la souris s'est arrêtée, sans cacher les mots choisis */
function selPlace(){
  const b=$('k91-selbar');if(!b||!SEL.el)return;
  const R=SEL.far?[SEL.far.r]:SEL.rect?[SEL.rect]:selRects(SEL.words);if(!R.length)return;
  const pr=SEL.el.getBoundingClientRect(),X=f=>pr.left+f*pr.width,Y=f=>pr.top+f*pr.height;
  const top=Y(Math.min(...R.map(r=>r[1]))),bot=Y(Math.max(...R.map(r=>r[3]))),l=X(Math.min(...R.map(r=>r[0]))),r=X(Math.max(...R.map(r=>r[2])));
  const sc=scrollerOf(SEL.el.dataset.doc),sr=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight,left:0,right:innerWidth},dh=sc&&sc.querySelector('.ca-dh');
  const y0=Math.max(8,sr.top+6,dh&&dh.offsetHeight?dh.getBoundingClientRect().bottom+6:0),y1=Math.min(innerHeight-8,sr.bottom-6),w=b.offsetWidth,h=b.offsetHeight,g=8;
  if(bot<y0-4||top>y1+4){b.style.visibility='hidden';return;}b.style.visibility='';
  const at=SEL.at,ax=at?X(at.x):(l+r)/2,ay=at?Y(at.y):top,okU=top-h-g>=y0,okD=bot+g+h<=y1;
  const dn=okD&&(!okU||(bot-top>90&&ay>(top+bot)/2));
  let y=dn?bot+g:okU?top-h-g:clamp(ay+14,y0,y1-h);
  let x0=Math.max(8,sr.left+6),x1=Math.min(innerWidth-8,sr.right-6);if(x1-x0<w){x0=8;x1=innerWidth-8;}
  b.classList.toggle('dn',dn);b.style.top=Math.round(y)+'px';b.style.left=Math.round(clamp(clamp(ax,l,r)-w/2,x0,Math.max(x0,x1-w)))+'px';
}
let SPR=0,TPR=0;
D.addEventListener('scroll',()=>{
  if(PD&&PD.moved&&PD.le&&(PD.k==='rect'||PD.k==='txt')){if(!MVR&&!DSC){MVE=PD.le;MVR=requestAnimationFrame(moveNow);}return;}   /* v235 : jamais à la place d'un vrai mouvement en attente (la souris semblait coincée et la page défilait seule) */   /* molette pendant qu'on trace : le cadre continue jusqu'à la souris */
  if($('k91-tsbar')&&!TPR)TPR=requestAnimationFrame(()=>{TPR=0;tsPlace();});
  if(SEL.el&&!SPR&&$('k91-selbar'))SPR=requestAnimationFrame(()=>{SPR=0;selPlace();});
},{capture:true,passive:true});
/* ajoute un effet (surligner, gras, souligner, barrer) sur des mots ; s'il couvre déjà tout → il s'enlève (comme Ctrl + B) */
function applyMark(el,type,ws,c,o){
  const doc=el.dataset.doc,p=+el.dataset.p,T=SEL.T||TXTR.get(tkey(el));if(!T||!ws.length)return null;
  if(type==='bd'&&ws.some(w=>w.gi!=null)){htoast('Le gras n’est pas possible sur une photo déplacée. Le surligneur, si.');return null;}
  edPush(doc);
  const set=new Set(ws.map(w=>w.i));
  const same=edList(doc).filter(m=>m.p===p&&m.t===type&&m.rects&&!m.zone);
  const over=same.filter(m=>ws.some(w=>hitW(m,w)));
  const covered=ws.every(w=>over.some(m=>hitW(m,w)));
  const off=covered&&(type!=='hl'||!c||over.every(m=>String(m.c||'').toLowerCase()===String(c).toLowerCase()));
  /* les mots choisis sont retirés des anciens effets (ils sont coupés, pas effacés en entier) */
  over.forEach(m=>{const mw=T.words.filter(w=>hitW(m,w));const rest=mw.filter(w=>!set.has(w.i));if(rest.length)m.rects=lineRects(T,rest);else m._del=1;});
  VV().P.ed[doc]=edList(doc).filter(m=>!m._del);
  let made=null;
  if(!off){made={id:uid(),t:type,p,rects:type==='hl'&&!SEL.tt?trFix(el,lineRects(T,ws)):lineRects(T,ws),tw:1};if(type==='hl'){made.c=c||ED.c;made.o=o||ED.o;}else if(type!=='bd')made.c=c||ED.cl;attOn(doc,made);edList(doc).push(made);if(SEL.tt&&SEL.tt.g!=null){const bx=SEL.tt.d.closest('.k91-tsg'),it=bx&&TS.find(t=>t.id===bx.dataset.ts);if(it)(it.mk=it.mk||[]).push({id:made.id,g:SEL.tt.g,a:SEL.tt.a,b:SEL.tt.b});}ED.lastMk={doc,id:made.id,t:Date.now()};}
  edSave();edDrawPage(doc,p);
  if(off&&type==='hl')natOff(doc,p,lineRects(T,ws));   /* v209 */
  if(off&&type==='hl'){refTell(el,lineRects(T,ws),refOff(el,lineRects(T,ws),over[0]&&over[0].c));return made;}
  if(off)etoast(type==='hl'?'Surlignage enlevé':type==='bd'?'Gras enlevé':type==='ul'?'Soulignement enlevé':'Texte plus barré');
  return made;
}
async function selAct(a,c){
  if(!SEL.el)return;
  if(SEL.far){const L=SEL.far.pages;selClear();   /* v232 */
    if(a==='zex'){if(window.kcZoneMulti)window.kcZoneMulti(L,'ex');return;}
    for(const z of L){if(a==='ztr'){zoneTr(z.el,z.r);continue;}SEL.el=z.el;SEL.rect=z.r;SEL.words=[];await selAct(a,c);}return;}
  const el=SEL.el,doc=el.dataset.doc,p=+el.dataset.p,R=SEL.rect?[SEL.rect]:selRects(SEL.words),txt=selText(),ws=SEL.words.slice();
  if(SEL.tx&&['hl','hlx','bd','ul','st'].includes(a)){const X=SEL.tx;   /* v227 : mots d'un texte ajouté */
    if(a==='hlx'){edPush(doc);txFmt(X.o,null,P=>P.forEach(r=>{delete r.h;delete r.hc;}),[X.a,X.b]);edSave();edDrawPage(doc,p);}else{if(c)ED.c=c;txTool(doc,X.o,null,[X.a,X.b],a);}if(a==='bd'||a==='ul'){selDraw();selBar();}else selClear();return;}
  if(a==='tr'&&(SEL.tx||ws.some(w=>w.gi!=null))){trPop(txt,el.querySelector('.k91-sel i')||el,true);return;}   /* mots d'une photo déplacée : traduction dans la bulle */
  if(a==='tr'){trSel();return;}
  if(a==='ex'){exWords(el,SEL.T||TXTR.get(tkey(el)),SEL.words);selClear();return;}
  /* v135 : zone entourée à la souris → l'IA l'explique / la traduit (kc-clic-droit.js) */
  if(a==='fx'||a==='zfx'){const r=SEL.rect,t=a==='fx'?window.kcFxFind(txt):'',b=el.getBoundingClientRect(),z=r||R.reduce((q,k)=>[Math.min(q[0],k[0]),Math.min(q[1],k[1]),Math.max(q[2],k[2]),Math.max(q[3],k[3])]);selClear();fxOpen(el,z,t);return;}   /* v212 */
  if(a==='zsc'){const r=SEL.rect;selClear();if(r&&window.kcSchemaZone)window.kcSchemaZone(el,r);return;}   /* v192 */
  if(a==='zex'||a==='ztr'){const r=SEL.rect;selClear();if(r&&a==='ztr'){zoneTr(el,r);return;}if(r&&window.kcZoneDo)window.kcZoneDo(el,r,'ex');return;}
  if(a==='more'){palPop($('k91-selbar'),'hl',ED.c,col=>{ED.c=col;SS('kp_k91_c',col);selAct('hl',col);},{closeOnPick:true});return;}
  if(a==='copy'){try{await navigator.clipboard.writeText(txt);notify('Texte copié','ok');}catch(e){}selClear();return;}
  if(a==='tsx'){tsAt(el,ws).forEach(it=>tsRemove(it));selClear();return;}
  if(a==='tdo'){tdOrig(el,ws);selClear();return;}
  if(a==='hl'){if(ws.length)applyMark(el,'hl',ws,c||ED.c,ED.o);else{const z=edAdd(doc,{t:'hl',p,rects:R,c:c||ED.c,o:ED.o,zone:1});attOn(doc,z);if(z.on){edSave();edDraw(el);}ED.lastMk={doc,id:z.id,t:Date.now()};}}
  else if(a==='hlx'){const S2=covState(el,ws);if(S2.hl)applyMark(el,'hl',ws,null);else{const R2=R.slice();selClear();const n=await natOff(doc,p,R2,true),f=refIn(el,R2).length;if(f&&!n)edPush(doc);if(f)refOff(el,R2);if(n||f)refTell(el,R2,f?1:0);return;}}
  else if(a==='bd'||a==='ul'||a==='st'){if(ws.length)applyMark(el,a,ws,a==='bd'?null:ED.cl);if(a!=='st'&&!SEL.tt&&SEL.el===el&&el.isConnected){selDraw();selBar();return;}}   /* v227 : la barre reste, pour mettre en gras ET souligner */
  else if(a==='wo'){edAdd(doc,{t:'wo',p,rects:R.map(r=>[r[0]-.002,r[1]-.002,r[2]+.002,r[3]+.002]),bg:bgOf(el,R)});}
  else if(a==='rp'){
    const v=typeof kcPrompt==='function'?await kcPrompt('Remplacer par',txt,{ok:'Remplacer',icon:'edit_note',multi:true}):null;
    if(v==null){return;}
    const bb=[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))];
    const lh=ws.length?ws[0].h:.015;
    edAdd(doc,{t:'wo',p,rects:R.map(r=>[r[0]-.002,r[1]-.002,r[2]+.002,r[3]+.002]),bg:bgOf(el,R),grp:1});
    edAdd(doc,{t:'tx',p,x:bb[0],y:bb[1],w:Math.max(.12,bb[2]-bb[0]),h:Math.max(lh*1.4,bb[3]-bb[1]),text:String(v),fs:lh*0.86,color:fgOf(el,R),bold:false,ff:'doc'},true);
  }
  else if(a==='zoom'){await zoomZone(el,R[0]);}
  else if(a==='note'){const r=R[R.length-1];selClear();newNote(el,Math.min(.97,r[2]+.012),r[1]);return;}
  selClear();
}
/* v130 : « Expliquer » → l'IA explique les mots choisis avec le texte du cours autour (js/kc-explain.js) */
function exCourse(el){const V=VV();return el&&el.dataset.doc==='study'?(($('kst-name')||{}).textContent||'').trim():((V&&V.P&&V.P.name)||'');}
const fixLines=t=>t.split('\n').map(fixText).join('\n');
function exWords(el,T,ws,pre){
  if(typeof window.kcExplain!=='function'||!el||!T||!ws||!ws.length)return;
  if(pre&&typeof window.kcExplain.prefetch!=='function')return;
  const W=ws.slice().sort((a,b)=>a.i-b.i),lo=W[0].i,hi=W[W.length-1].i;
  const raw=SEL.tt&&ws===SEL.words?SEL.tt.t:fixText(W.map(w=>w.t).join(' ')),term=raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu,'')||raw;
  let ctx=fixText(T.words.filter(w=>w.i>=lo-130&&w.i<=hi+130).sort((a,b)=>a.i-b.i).map(w=>w.t).join(' '));
  if(SEL.tt&&ws===SEL.words&&SEL.tt.d){try{ctx='[Paragraphe traduit affiché]\n'+trToks(el,SEL.tt.d).K.map(t=>t.t).join(' ')+'\n\n[Texte d’origine autour]\n'+ctx;}catch(e){}}   /* v209 */
  const qq=el.dataset.doc==='study'&&$('qq')?$('qq').textContent.replace(/\s+/g,' ').trim().slice(0,400):'';
  const R=selRects(ws===SEL.words?ws:W),pr=el.getBoundingClientRect();
  const rect={left:pr.left+Math.min(...R.map(r=>r[0]))*pr.width,right:pr.left+Math.max(...R.map(r=>r[2]))*pr.width,top:pr.top+Math.min(...R.map(r=>r[1]))*pr.height,bottom:pr.top+Math.max(...R.map(r=>r[3]))*pr.height};
  const kst=el.dataset.doc==='study'&&$('kst'),box=kst?kst.getBoundingClientRect():null;
  const tb=!SEL.tt&&W.length>5&&typeof window.kcTableText==='function'?window.kcTableText(W,pr.width/pr.height):null;   /* v176 : tableau remis en lignes et colonnes */
  /* v211 : un long passage, une page ou un tableau = une capture d'écran (image) + son texte, expliquée point par point */
  if(!SEL.tt&&W.length>26&&window.kcShot){
    if(pre)return;const b=[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))],img=window.kcShot(el,[b[0]-.02,b[1]-.012,b[2]+.02,b[3]+.012]);
    const ln=new Map();W.forEach(w=>ln.set(w.li,(ln.get(w.li)||'')+(ln.has(w.li)?' ':'')+w.t));
    if(img){window.kcExplain({page:1,img,term:tb?tb.md:fixLines([...ln.values()].join('\n')),course:exCourse(el),question:qq,rect,box});return;}}
  if(tb){const set=new Set(W.map(w=>w.i)),near=fixText(T.words.filter(w=>!set.has(w.i)&&w.i>=lo-90&&w.i<=hi+60).map(w=>w.t).join(' '));(pre?window.kcExplain.prefetch:window.kcExplain)({table:1,term:tb.md,show:tb.show,ctx:near,course:exCourse(el),question:qq,rect,box});return;}
  (pre?window.kcExplain.prefetch:window.kcExplain)({term,ctx,course:exCourse(el),question:qq,rect,box});
}
function bgOf(el,R){const cv=el.querySelector('canvas');if(!cv||!cv.width)return '#fff';const r=R[0];return sampleColors(cv,{x0:clamp(r[0]-.01,0,1),y0:clamp(r[1]-.004,0,1),x1:clamp(r[2]+.01,0,1),y1:clamp(r[3]+.004,0,1)}).bg;}
function fgOf(el,R){const cv=el.querySelector('canvas');if(!cv||!cv.width)return '#222';return sampleColors(cv,{x0:R[0][0],y0:R[0][1],x1:R[0][2],y1:R[0][3]}).fg;}
/* ═════ v92 : traduire une sélection = le texte traduit posé à sa place, avec le même format ═════ */
const TS=[];
function tsLayer(el){let l=el.querySelector('.k91-ts');if(!l){l=D.createElement('div');l.className='k91-ts';const tr=el.querySelector('.k91-tr');if(tr)tr.after(l);else el.appendChild(l);}return l;}
function tsPage(it){return pageEl(it.doc,it.p);}
/* traductions de sélection qui touchent ces mots */
function tsAt(el,ws){const doc=el.dataset.doc,p=+el.dataset.p,set=new Set(ws.map(w=>w.i));return TS.filter(t=>t.doc===doc&&t.p===p&&t.idx.some(i=>set.has(i)));}
/* ═════ v174 : traduction instantanée ═════
   Dès que des mots sont choisis (ou qu'on passe sur une question de l'annale), leur traduction est demandée en silence : le clic sur « Traduire » n'attend plus Internet. */
async function tsGroups(el,doc,p,idx,skip){
  const T=await pageText(doc,p);if(!T)return null;const St=await wordStyles(el,doc,p,T,skip);if(!St)return null;const X=pxData(el.querySelector('canvas:not(.k91-bdc)')),set=new Set(idx);
  return {T,X,G:splitBlocks(T,X,doc).map(b=>prepGroup(T,b.lines.flatMap(l=>l.w).filter(w=>set.has(w.i)),St,X)).filter(Boolean).map((g,i,A)=>{g.from=pageLang(T,doc);return g;})};
}
const WARM=new Map();
async function trWarm(el,idx,lang){
  if(!el||!idx||!idx.length||!(el.dataset.r||el.dataset.done))return;const cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width||cv._busy)return;
  const doc=el.dataset.doc,p=+el.dataset.p,to=lang||TRS.lang,V=VV();if(!V)return;
  const k=tkeyOf(V,doc,p)+':'+to+':'+idx[0]+':'+idx[idx.length-1]+':'+idx.length;if(WARM.has(k))return;if(WARM.size>400)WARM.clear();WARM.set(k,1);
  try{const R=await tsGroups(el,doc,p,idx);if(!R||!R.G.length)return;groupFams(el,R.G).forEach(fontReady);
    const r=await translate(R.G.map(g=>g.src),to,{quiet:true,eng:'google',from:R.G[0].from});if(r.some(x=>x==null))WARM.delete(k);}catch(e){WARM.delete(k);}
}
/* page d'annale sous la souris : toutes ses questions d'un coup (un seul appel) */
let WQT=0;
D.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch'||e.buttons)return;const z=e.target.closest&&e.target.closest('#ca-pages-annale .ca-qz');if(!z)return;
  clearTimeout(WQT);WQT=setTimeout(async()=>{const el=pageOf(z),V=VV();if(!el||!V||!z.isConnected||!navigator.onLine)return;const S=tdState(),T=await pageText('annale',+el.dataset.p);if(!T)return;
    const lg=(S&&S.lang)||TRS.lang,q=V.P.qs&&V.P.qs.find(x=>x.id===z.dataset.q),k=q&&q.id+lg;trWarm(el,T.words.map(w=>w.i),lg);
    if(q&&!WARM.has(k)){WARM.set(k,1);translate([q.text].concat(q.answers.map(a=>String(a&&typeof a==='object'?a.text||'':a==null?'':a).trim())),lg,{quiet:true}).then(r=>{if(r.some(x=>x==null))WARM.delete(k);}).catch(()=>WARM.delete(k));}   /* et la même question dans la liste de droite */
  },260);
},{passive:true});
async function trSel(){
  if(!SEL.el||!SEL.words.length)return;
  const el=SEL.el,it={id:uid(),doc:el.dataset.doc,p:+el.dataset.p,idx:SEL.words.map(w=>w.i),lang:TRS.lang,rects:selRects(SEL.words)};
  /* une traduction déjà posée sur ces mots est remplacée (plus de morceaux mélangés) */
  tsAt(el,SEL.words).forEach(o=>{it.idx=[...new Set(it.idx.concat(o.idx))];tsRemove(o,true);});
  TS.push(it);selClear();
  await tsDraw(it,true);
  if(TS.includes(it))tsBar(it);
}
/* v142 : traduire une zone entourée (tableau, schéma, IMAGE) = les mots sont remplacés sur place par leur traduction, sans l'IA.
   Les mots dessinés dans une image sont d'abord lus (Tesseract, dans le navigateur), puis traduits et reposés au même endroit. */
async function zoneTr(el,r,o){   /* v166 : o.q = question de l'annale (kc-annq.js) : pas de barre après, le même bouton remet l'original */
  const doc=el.dataset.doc||'study',p=+el.dataset.p;
  const w=D.createElement('div');w.className='k142-zw';w.style.cssText=pos(r);w.innerHTML='<em><span class="ms">translate</span><span>Traduction…</span></em>';el.appendChild(w);
  const say=t=>{const s=w.querySelector('em span:last-child');if(s)s.textContent=t;};
  try{
    const Z=(await ocrZones(doc,p)).filter(z=>{const iw=Math.min(z[2],r[2])-Math.max(z[0],r[0]),ih=Math.min(z[3],r[3])-Math.max(z[1],r[1]);return iw>.02&&ih>.01;});
    if(Z.length){say('Lecture des mots de l’image…');
      /* une petite zone dans une grande image : on ne lit que la zone */
      const big=Z.length===1&&(Z[0][2]-Z[0][0])*(Z[0][3]-Z[0][1])>(r[2]-r[0])*(r[3]-r[1])*1.8;
      await ocrPage(el,big?[r.slice()]:Z);say('Traduction…');}
    const T=await pageText(doc,p),ws=T?zoneWords(T,r,doc,pxData(el.querySelector('canvas:not(.k91-bdc)'))):[];
    if(!ws.length){w.remove();if(window.kcZoneDo)window.kcZoneDo(el,r,'tr');return;}   /* rien de lisible : l'IA regarde l'image */
    const it={id:uid(),doc:el.dataset.doc,p,idx:ws.map(x=>x.i),z:r.slice(),lang:(o&&o.lang)||TRS.lang,rects:lineRects(T,ws)};if(o&&o.q)it.q=o.q;
    tsAt(el,ws).forEach(o=>{it.idx=[...new Set(it.idx.concat(o.idx))];tsRemove(o,true);});
    TS.push(it);w.classList.add('out');await tsDraw(it,true);w.remove();if(TS.includes(it)&&!it.q)tsBar(it);return it;
  }catch(e){console.warn('[v142] zone',e);w.remove();notify('Traduction impossible pour cette zone','err');}
}
/* v174 : ce que je surligne / souligne / barre SUR une traduction reste sur les mots français que j'ai choisis (et, dans le PDF, sur les mots espagnols qui correspondent) */
function tsMarks(it,box){
  if(!it.mk)return;const E=edList(it.doc);it.mk=it.mk.filter(m=>E.some(o=>o.id===m.id));
  it.mk.forEach(m=>{const o=E.find(x=>x.id===m.id),d=box.querySelector(`.k91-ts-b[data-g="${m.g}"]`);if(!d)return;let n=0;const N=[];
    (function w(x){for(const c of [...x.childNodes]){if(c.nodeType===3){const K=[...c.data.matchAll(/\S+/g)].map(q=>[n++,q.index,q.index+q[0].length]).filter(q=>q[0]>=m.a&&q[0]<=m.b);if(K.length)N.push([c,K[0][1],K[K.length-1][2],K[K.length-1][0]<m.b]);}else if(c.nodeType===1&&!c.classList.contains('k91-h'))w(c);}})(d);
    N.forEach(([c,a,b,more])=>{const r=D.createRange(),s=D.createElement('span');r.setStart(c,a);r.setEnd(c,more?c.data.length:b);s.className='k174-mk';s.style.cssText=o.t==='hl'?`background:${hexA(o.c,Math.min(1,(o.o||.45)*1.8))}`:o.t==='bd'?'font-weight:700':`text-decoration:${o.t==='ul'?'underline':'line-through'} ${o.c||'#e03131'} 1.5px`;try{r.surroundContents(s);}catch(e){}});});
}
async function tsDraw(it,anim){
  const el=tsPage(it);if(!el||!(el.dataset.r||el.dataset.done))return;   /* v136 : panneau du QCM = data-done (avant : rien ne se traduisait) */
  const cv=el.querySelector('canvas');if(!cv||!cv.width)return;
  const lay=tsLayer(el);let box=lay.querySelector(`[data-ts="${it.id}"]`);
  if(!box){box=D.createElement('div');box.className='k91-tsg';box.dataset.ts=it.id;lay.appendChild(box);}
  box.classList.toggle('k91-off',!!it.off);
  if(anim)box.innerHTML=it.rects.map(r=>`<i class="k91-tsw" style="${pos([r[0]-.003,r[1]-.002,r[2]+.003,r[3]+.002])}"></i>`).join('');
  const T=await pageText(it.doc,it.p);if(!T)return;webFonts();
  if(it.z)it.idx=zoneWords(T,it.z,it.doc,pxData(cv)).map(x=>x.i);   /* les numéros des mots changent quand une autre image est lue */
  const GR=await tsGroups(el,it.doc,it.p,it.idx,it.mk&&new Set(it.mk.map(m=>m.id)));if(!GR)return;const {G,X}=GR;box._aft=()=>tsMarks(it,box);
  /* v174 : avec Gemini, la version Google (déjà prête) s'affiche tout de suite, puis Gemini la remplace */
  if(TRS.eng==='gemini'&&anim&&!it.off){try{const r=await groupsReady(G,it.lang,'gemini');if(r.full<G.length){await translateGroups(G,it.lang,null,'google');if(TS.includes(it)&&box.isConnected){drawGroups(el,box,G,T,X,'k91-ts-b',true);sgSync(el);}}}catch(e){}}
  try{await translateGroups(G,it.lang,it.doc==='annale'?'d’une annale (questions d’examen)':'d’un cours');}catch(e){if(!anim&&box.childElementCount)return;box.innerHTML='';notify('Traduction impossible (pas d’internet ?)','err');return;}
  if(!TS.includes(it)||!box.isConnected)return;el._tsSg=tsSig(edList(it.doc).filter(o=>o.p===it.p));
  /* v93 : tout le passage est posé (même les morceaux qui ne changent pas) → plus jamais un seul mot traduit au milieu */
  const S=tdState(),force=!!(S&&S[it.doc]);
  const changed=G.some(g=>g.parts&&g.parts.map(x=>x.t).join('').trim()!==g.runs.map(x=>x.t).join(' ').trim());
  drawGroups(el,box,G,T,X,'k91-ts-b',force||changed);
  {const ko=G.filter(g=>!g.parts&&/\p{L}{3}/u.test(GPL(g))).length;if(ko&&(it.re||0)<2){it.re=(it.re||0)+1;setTimeout(()=>{if(TS.includes(it))tsDraw(it);},6000);}else if(ko&&anim)notify(ko+(ko>1?' morceaux n’ont pas pu être traduits':' morceau n’a pas pu être traduit')+' : clique encore sur Traduire','err');}
  it.text=G.filter(g=>g.parts).map(g=>g.parts.map(x=>x.t).join('').trim()).join('\n');
  if(!changed&&!force&&anim){notify(`C’est déjà en ${LN(it.lang).replace(/\s*\(.*\)/,'').toLowerCase()}`,'ok');tsRemove(it,true);return;}
  if(anim){box.classList.remove('k91-in');void box.offsetWidth;box.classList.add('k91-in');inEnd(box);}
  sgSync(el);
}
function tsRemove(it,quiet){const i=TS.indexOf(it);if(i>=0)TS.splice(i,1);const el=tsPage(it);const b=el&&el.querySelector(`.k91-tsg[data-ts="${it.id}"]`);
  if(b){if(quiet){b.remove();}else{b.classList.add('k91-outx');setTimeout(()=>{b.remove();if(el)sgSync(el);},180);}}const t=$('k91-tsbar');if(t&&t.dataset.ts===it.id)t.remove();if(SPK.it===it)spkStop();}
function tsBar(it){
  let b=$('k91-tsbar');if(b)b.remove();
  const el=tsPage(it);const box=el&&el.querySelector(`.k91-tsg[data-ts="${it.id}"]`);if(!box)return;
  b=D.createElement('div');b.id='k91-tsbar';b.className='k91-selbar k91-tsbar k174-ts';b.dataset.ts=it.id;
  const talking=SPK.it===it,L=tsLinks(it,el,box);
  b.innerHTML=`<button data-tb="x" class="k174-t" title="Enlever la traduction : le texte d’origine revient"><span class="ms">undo</span>Original</button><button data-tb="orig" class="k174-t${it.off?' on':''}" title="${it.off?'Revoir la traduction':'Voir le texte d’origine sans enlever la traduction'}"><span class="ms">${it.off?'translate':'compare'}</span>${it.off?'Traduction':'Comparer'}</button>${L?`<button data-tb="go" class="k174-t k174-go" title="${L.t}"><span class="ms">${L.ic}</span>${esc(L.n)}</button>`:''}
    <span class="k91-sep"></span><button class="k91-trl" data-tb="lang" title="Changer de langue">${esc(LN(it.lang).replace(/\s*\(.*\)/,''))}<span class="ms">expand_more</span></button><button data-tb="copy" title="Copier la traduction"><span class="ms">content_copy</span></button><button data-tb="say" class="${talking?'k93-spk':''}" title="${talking?'Arrêter la lecture':'Écouter la traduction'}"><span class="ms">${talking?'stop_circle':'volume_up'}</span></button>${spkRate('tb')}<button data-tb="voice" class="k101-vc" title="Choisir la voix"><span class="ms">expand_more</span></button>`;if(window.kcSay&&window.kcSay.warm)window.kcSay.warm(it.lang);
  D.body.appendChild(b);
  box.classList.add('k174-on');tsPlace();
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{const x=e.target.closest('[data-tb]');if(!x)return;e.stopPropagation();const a=x.dataset.tb;
    if(a==='x'){tsRemove(it);etoast('Texte d’origine remis',true);return;}
    if(a==='go'){if(L)L.go();return;}
    if(a==='orig'){it.off=!it.off;box.classList.toggle('k91-off',it.off);sgSync(el);tsBar(it);return;}
    if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(it.text||'').then(()=>notify('Traduction copiée','ok')).catch(()=>{});return;}
    if(a==='say'){spkToggle(x,it.text||'',it.lang,it);return;}
    if(a==='rate'){spkNext();return;}
    if(a==='voice'){spkStop();window.kcSay&&window.kcSay.menu(x,it.lang);return;}
    if(a==='lang')langPick(x,c=>{TRS.lang=c;SS('kp_k91_lang',c);it.lang=c;x.firstChild.textContent=LN(c).replace(/\s*\(.*\)/,'');tsDraw(it,true);});
  });
  outsideClose(b,null,()=>{D.querySelectorAll('.k91-tsg.k174-on').forEach(x=>x.classList.remove('k174-on'));spkUi(!!SPK.key);});
}
function tsPlace(){
  const b=$('k91-tsbar'),it=b&&TS.find(t=>t.id===b.dataset.ts),el=it&&tsPage(it),box=el&&el.querySelector(`.k91-tsg[data-ts="${it.id}"]`);if(!box)return;
  const R=[...box.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width);const pr=el.getBoundingClientRect();
  const top=R.length?Math.min(...R.map(r=>r.top)):pr.top+it.rects[0][1]*pr.height,bot=R.length?Math.max(...R.map(r=>r.bottom)):top+20;
  const l=R.length?Math.min(...R.map(r=>r.left)):pr.left,r=R.length?Math.max(...R.map(r=>r.right)):pr.right;
  const sc=scrollerOf(it.doc),q=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight};b.style.visibility=bot<q.top||top>q.bottom?'hidden':'';
  let y=top-b.offsetHeight-10;if(y<Math.max(60,q.top+6))y=bot+10;
  b.style.top=Math.round(clamp(y,60,innerHeight-b.offsetHeight-8))+'px';
  b.style.left=Math.round(clamp((l+r)/2-b.offsetWidth/2,8,innerWidth-b.offsetWidth-8))+'px';
}
/* ce qui est relié au passage traduit : la ou les questions de l'annale (cours), ou la page du cours (annale) */
function tsLinks(it,el,box){
  const V=VV(),a=API();if(!V||V===SV||!a||!a.goToQ||V.P.solo)return null;const B=[...box.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width),hit=r=>B.some(b=>Math.min(b.right,r.right)-Math.max(b.left,r.left)>4&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>3);
  if(it.doc==='course'){
    const S=[...new Set([...el.querySelectorAll('.ca-ov .ca-mk[data-s]')].filter(m=>hit(m.getBoundingClientRect())).map(m=>m.dataset.s))],Q=[...new Map(S.flatMap(x=>a.qsOfSeg(x)).map(q=>[q.id,q])).values()];if(!Q.length)return null;
    const nm=q=>q.label||(q.num?'Q'+q.num:'Question');
    return {n:Q.length>1?Q.length+' questions':nm(Q[0]),ic:'quiz',t:Q.length>1?'Aller aux questions de l’annale (re-clique pour la suivante)':'Aller à la question de l’annale',go(){it._k=((it._k==null?-1:it._k)+1)%Q.length;a.goToQ(Q[it._k].id);if(!a.isSplit()){const b=$('k91-tsbar');if(b)b.remove();box.classList.remove('k174-on');}}};
  }
  const z=[...el.querySelectorAll('.ca-ov .ca-qz[data-q]')].find(m=>hit(m.getBoundingClientRect())),l=z&&V.P.links[z.dataset.q],s=l&&l.segs&&V.segById.get(l.segs[0]);
  return s?{n:'Cours p. '+s.p,ic:'menu_book',t:'Aller au passage du cours',go(){a.goToSeg(s.id);}}:null;
}
/* traduction posée sous ce point (même si un surlignage invisible est par-dessus) */
function tsUnder(el,cx,cy){
  for(const g of el.querySelectorAll('.k91-tsg')){const it=TS.find(t=>t.id===g.dataset.ts);if(it&&[...g.children].some(d=>{const r=d.getBoundingClientRect();return cx>=r.left-2&&cx<=r.right+2&&cy>=r.top-2&&cy<=r.bottom+2;}))return it;}
  return null;
}
/* cadre traduit VISIBLE sous ce point (sélection traduite, ou document traduit en entier) */
function trBox(el,cx,cy){
  return [...el.querySelectorAll('.k91-ts-b,.k91-trd .k91-tb-b,.k91-tb-b')].find(d=>{if(d.classList.contains('k93-off')||d.closest('.k91-off'))return false;const r=d.getBoundingClientRect();return r.width&&cx>=r.left-1&&cx<=r.right+1&&cy>=r.top-1&&cy<=r.bottom+1;})||null;
}
/* ── lecture à voix haute : le même bouton lance et arrête ── */
const SPK={btn:null,it:null,key:null,load:0};
/* v231 : vitesse à côté du bouton d'écoute : un clic = la vitesse suivante, même pendant la lecture */
const rTxt=r=>String(r).replace('.',',')+'×',spkRate=k=>window.kcSay&&window.kcSay.rate?`<button data-${k}="rate" class="k231-rt" title="Vitesse de lecture">${rTxt(window.kcSay.rate())}</button>`:'';
function spkNext(){const R=window.kcSay.RATES,c=window.kcSay.rate(),i=R.findIndex(r=>r>c+.01);window.kcSay.rate(R[i<0?0:i]);D.querySelectorAll('.k231-rt').forEach(b=>{b.textContent=rTxt(window.kcSay.rate());});}
function spkUi(on){
  D.querySelectorAll('[data-tb="say"],[data-tp="say"]').forEach(b=>{const me=on&&((SPK.it&&b.closest('#k91-tsbar')&&b.closest('#k91-tsbar').dataset.ts===SPK.it.id)||(!SPK.it&&b.closest('#k91-trpop')));b.classList.toggle('k93-spk',!!me);const i=b.querySelector('.ms');if(i){i.textContent=me?(SPK.load?'progress_activity':'stop_circle'):'volume_up';i.classList.toggle('ksy-spin',!!(me&&SPK.load));}b.title=me?'Arrêter la lecture':'Écouter';});
  let pill=$('k93-spkpill');
  if(on&&!D.querySelector('.k93-spk')){if(!pill){pill=D.createElement('button');pill.id='k93-spkpill';pill.type='button';pill.innerHTML='<span class="ms">stop_circle</span>Arrêter la lecture';pill.addEventListener('click',()=>spkStop());D.body.appendChild(pill);}}
  else if(pill)pill.remove();
}
function spkStop(){SPK.btn=SPK.it=SPK.key=null;SPK.load=0;if(window.kcSay)window.kcSay.stop();spkUi(false);}
/* v101 : voix HD (js/kc-say.js) */
function spkToggle(btn,text,lang,it){
  const key=(it?it.id:'pop')+':'+text.length,same=SPK.key===key;spkStop();
  if(same||!text.trim()||!window.kcSay)return;
  SPK.btn=btn;SPK.it=it||null;SPK.key=key;SPK.load=1;spkUi(true);
  window.kcSay(text,{lang,onStart:()=>{if(SPK.key===key&&SPK.load){SPK.load=0;spkUi(true);}},onEnd:()=>{if(SPK.key===key){SPK.btn=SPK.it=SPK.key=null;spkUi(false);}}});
  setTimeout(()=>window.kcSay.offer(lang),900);
}
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&SPK.key)spkStop();},true);
/* v93 : « Original ici » dans un document traduit en entier = ce paragraphe revient à l'original (clic à nouveau = re-traduit) */
const TDH=new Set();
function tdOrig(el,ws){
  const lay=el.querySelector('.k91-tr');if(!lay||!lay._G)return;
  const set=new Set(ws.map(w=>w.i)),doc=el.dataset.doc,p=el.dataset.p;let n=0;
  lay._G.forEach((g,gi)=>{if(!g.wi||!g.wi.some(i=>set.has(i)))return;const k=doc+':'+p+':'+gi;if(TDH.has(k))TDH.delete(k);else TDH.add(k);n++;
    const d=lay.querySelector(`.k91-tb-b[data-g="${gi}"]`);if(d)d.classList.toggle('k93-off',TDH.has(k));});
  sgSync(el);if(n)etoast('Texte d’origine affiché ici · sélectionne-le à nouveau pour le retraduire');
}
/* ── couleurs : quelques belles couleurs + au plus 3 « à moi » (qu'on retire d'un clic sur ×) ── */
function pickColor(anchor,kind,cb){
  const i=D.createElement('input');i.type='color';i.value=kind==='ink'?ED.cl:ED.c;i.style.cssText='position:fixed;opacity:0;width:1px;height:1px;pointer-events:none';
  const r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2,bottom:innerHeight/2};i.style.left=r.left+'px';i.style.top=(r.bottom||0)+'px';
  D.body.appendChild(i);i.addEventListener('change',()=>{const c=i.value;ccAdd(kind,c);i.remove();cb(c);});i.addEventListener('blur',()=>setTimeout(()=>i.remove(),400));
  try{i.showPicker?i.showPicker():i.click();}catch(e){i.click();}
}
function colorPop(btn,cb){pickColor(btn,'hl',cb);}
function langPick(btn,cb){
  const m=D.createElement('div');m.className='k91-pop k91-lpop';m.innerHTML=`<input type="search" placeholder="Langue…" class="k91-lq"><div class="k91-ll">${LANGS.map(l=>`<button data-l="${l[0]}" class="${l[0]===TRS.lang?'on':''}">${esc(l[1])}</button>`).join('')}</div>`;
  D.body.appendChild(m);place(m,btn);
  const q=m.querySelector('.k91-lq');q.focus();q.addEventListener('input',()=>{const v=q.value.toLowerCase();m.querySelectorAll('.k91-ll button').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(v)||x.dataset.l.includes(v)?'':'none');});
  m.addEventListener('pointerdown',ev=>ev.stopPropagation());
  m.addEventListener('click',ev=>{const l=ev.target.closest('[data-l]');if(!l)return;m.remove();cb(l.dataset.l);});
  outsideClose(m);
}
/* v174 : clic sur un texte traduit → sa barre revient TOUJOURS (avant : un surlignage invisible par-dessus prenait le clic). Les deux documents côte à côte : la question s'affiche aussi à côté. */
let TSC=null;
D.addEventListener('click',e=>{
  if(REFGO||Date.now()-justSel<350||Date.now()-justObj<350||(ED.on&&ED.tool!=='sel'))return;const el=pageOf(e.target);if(!el||!el.querySelector('.k91-tsg')||(VV()||{}).placing)return;
  if(e.target.closest('.ca-mkx,.k166-b,.ca-qdl button,.ca-qtag,.k91-tx,.k91-img,.k91-note,.k91-pen'))return;
  const it=tsUnder(el,e.clientX,e.clientY);if(!it||it.q)return;TSC=e;
  const a=API(),thru=el.dataset.doc!=='study'&&a&&a.isSplit()&&e.target.closest('.ca-mk,.ca-qz');
  if(!thru){e.stopPropagation();e.preventDefault();}
  if(e.detail<2)setTimeout(()=>{if(TS.includes(it))tsBar(it);},thru?30:0);
},true);
/* petite fenêtre de traduction (survol) */
async function trPop(text,anchor,word){
  let p=$('k91-trpop');if(p)p.remove();
  p=D.createElement('div');p.id='k91-trpop';p.className='k91-trpop k91-pop';
  p.innerHTML=`<div class="k91-trh"><span class="ms">translate</span><button class="k91-trl" title="Changer de langue">${esc(LN(TRS.lang).replace(/\s*\(.*\)/,''))}<span class="ms">expand_more</span></button><span style="flex:1"></span><button class="k91-x k130-tpx" data-tp="ex" title="L’IA t’explique ce passage (gratuit)"><span class="ms">psychology_alt</span></button><button class="k91-x" data-tp="copy" title="Copier la traduction"><span class="ms">content_copy</span></button><button class="k91-x" data-tp="say" title="Écouter"><span class="ms">volume_up</span></button>${spkRate('tp')}<button class="k91-x k101-vc" data-tp="voice" title="Choisir la voix"><span class="ms">expand_more</span></button><button class="k91-x" data-tp="x" title="Fermer"><span class="ms">close</span></button></div>
    <div class="k91-tro">${esc(text.length>600?text.slice(0,600)+'…':text)}</div><div class="k91-trt"><span class="k91-load"></span></div><div class="k91-tra"></div>`;
  D.body.appendChild(p);
  const pos=()=>{const r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:innerHeight/2};
    let y=r.bottom+8;if(y+p.offsetHeight>innerHeight-8)y=Math.max(8,r.top-p.offsetHeight-8);
    p.style.top=Math.round(Math.max(8,y))+'px';p.style.left=Math.round(clamp((r.left+r.right)/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8))+'px';};
  pos();
  const run=async()=>{
    const out=p.querySelector('.k91-trt'),alt=p.querySelector('.k91-tra');out.innerHTML='<span class="k91-load"></span>';alt.innerHTML='';
    try{
      if(word&&text.split(/\s+/).length<=2&&TRS.eng!=='gemini'){const w=await wordInfo(text,TRS.lang);
        if(w){out.textContent=w.t;if(w.alts&&w.alts.length)alt.innerHTML=w.alts.slice(0,3).map(g=>`<div><em>${esc(g.pos)}</em> ${g.w.map(esc).join(', ')}</div>`).join('');pos();return;}}
      const [t]=await translate([text],TRS.lang);out.textContent=t||'Traduction impossible (pas d’internet ?)';
    }catch(e){out.textContent='Traduction impossible (pas d’internet ?)';}
    pos();
  };
  run();
  p.addEventListener('pointerdown',e=>e.stopPropagation());
  p.addEventListener('click',e=>{
    const b=e.target.closest('[data-tp]');
    if(b){const a=b.dataset.tp;if(a==='x'){p.remove();spkUi(!!SPK.key);return;}
      if(a==='ex'){const r=p.getBoundingClientRect(),el=SEL.el,T=SEL.T,ws=SEL.words.slice();p.remove();spkUi(!!SPK.key);
        if(el&&T&&ws.length){exWords(el,T,ws);selClear();}
        else if(window.kcExplain){const pg=anchor&&anchor.closest&&anchor.closest('[data-doc]');window.kcExplain({term:text,ctx:text,course:exCourse(pg),rect:{left:r.left,right:r.right,top:r.top,bottom:r.top+40}});}
        return;}
      const t=p.querySelector('.k91-trt').textContent;
      if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>notify('Traduction copiée','ok')).catch(()=>{});}
      if(a==='say')spkToggle(b,t,TRS.lang,null);
      if(a==='rate')spkNext();
      if(a==='voice'){spkStop();window.kcSay&&window.kcSay.menu(b,TRS.lang);}
      return;}
    if(e.target.closest('.k91-trl'))langPick(e.target.closest('.k91-trl'),c=>{TRS.lang=c;SS('kp_k91_lang',c);p.querySelector('.k91-trl').firstChild.textContent=LN(c).replace(/\s*\(.*\)/,'');run();});
  });
  outsideClose(p,anchor&&anchor.nodeType?anchor:null,()=>spkUi(!!SPK.key));
}

/* ═════════════════════ 3. Modifier le PDF ═════════════════════ */
/* v93 : peu de couleurs, bien choisies (surligneur : pastel, lisible ; encre : franche) + au plus 3 « à moi » */
const HLC=['#ffe066','#b2f2a0','#a5d8ff','#ffc0d6','#ffc98b','#d8c8ff'];
const INK=['#1f2328','#e03131','#1c7ed6','#2f9e44','#f08c00','#7048e8'];
const NOTEC=['#ffd43b','#ffa8a8','#74c0fc','#8ce99a','#ffc078'];
const CNAME={'#ffe066':'Jaune','#b2f2a0':'Vert','#a5d8ff':'Bleu','#ffc0d6':'Rose','#ffc98b':'Orange','#d8c8ff':'Violet','#1f2328':'Noir','#e03131':'Rouge','#1c7ed6':'Bleu','#2f9e44':'Vert','#f08c00':'Orange','#7048e8':'Violet','#ffd43b':'Jaune','#ffa8a8':'Rose','#74c0fc':'Bleu','#8ce99a':'Vert','#ffc078':'Orange'};
const TXF=[['sans','Moderne',"'Manrope','Segoe UI',Arial,sans-serif"],['doc','Comme le cours',"Arial,'Helvetica Neue',Helvetica,sans-serif"],['serif','Classique',"Georgia,'Times New Roman',serif"],['hand','Manuscrite',"'Caveat','Segoe Print','Bradley Hand','Comic Sans MS',cursive"],['mono','Machine à écrire',"'Courier Prime','Courier New',monospace"]];
const ffCss=k=>(TXF.find(f=>f[0]===k)||TXF[0])[2];
let HANDF=false;function handFont(){if(HANDF)return;HANDF=true;try{const l=D.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Courier+Prime:wght@400;700&display=swap';D.head.appendChild(l);}catch(e){}}
/* v135 : plus de carrés d'intensité → intensité « Normal » remise une fois pour tout le monde */
try{if(!localStorage.getItem('kp_k135_o')){localStorage.setItem('kp_k91_o','.45');localStorage.setItem('kp_k135_o','1');}}catch(e){}
const ED={lastT:0,histN:0,on:false,tool:'sel',c:LS('kp_k91_c','#ffe066'),cl:LS('kp_k91_cl','#e03131'),o:+LS('kp_k91_o','.45'),w:+LS('kp_k91_w','.0035'),undo:[],redo:[],selId:null,editId:null,last:LS('kp_k91_tool',''),back:null,
  tx:Object.assign({ff:'sans',fs:.016,color:'#1f2328',bold:false,bg:null},J('kp_k93_tx',{})),nc:LS('kp_k93_nc',NOTEC[0]),obPush:null};
function txSave(){SS('kp_k93_tx',JSON.stringify(ED.tx));}
/* v162 : « Modifier » se rouvre sur le dernier outil choisi (surligneur, gomme…) ; v174 : tous les outils sont retenus (texte, note et « agrandir » aussi) */
function toolKeep(){ED.back=null;if(ED.tool==='img')return;ED.last=ED.tool;SS('kp_k91_tool',ED.tool);}
function edList(doc){const V=VV();if(!V)return [];const P=V.P;P.ed=P.ed||{course:[],annale:[]};P.ed[doc]=P.ed[doc]||[];return P.ed[doc];}
function edSave(){const a=API();if($('ca-viewer')&&a){a.saveSoon();SV=null;if(a.V)lkSave(a.V,['course','annale'].filter(d=>a.V.P[d]));}else if(SV&&VV()===SV)stSave();}
/* v160 : les photos ne sont pas recopiées à chaque étape d'« Annuler » (des Mo de texte → petit blocage au début d'un déplacement) */
const SRCS=[],SRCI=new Map();
function snap(L){return JSON.stringify(L,(k,v)=>{if(k!=='src'||typeof v!=='string'||v.length<2000)return v;let i=SRCI.get(v);if(i==null){i=SRCS.push(v)-1;SRCI.set(v,i);}return '@@'+i;});}
function unsnap(s){return JSON.parse(s,(k,v)=>k==='src'&&typeof v==='string'&&v.startsWith('@@')?SRCS[+v.slice(2)]:v);}
function edPush(doc){ED.undo.push({doc,list:snap(edList(doc))});if(ED.undo.length>80)ED.undo.shift();ED.redo=[];ED.lastT=Date.now();const V=VV();ED.histN=V&&V.P.hist?V.P.hist.length:0;edTbState();}
function edAdd(doc,o,noPush){if(!noPush)edPush(doc);o.id=o.id||uid();edList(doc).push(o);edSave();edDrawPage(doc,o.p);return o;}
function edDel(doc,id,quiet){const o=edList(doc).find(x=>x.id===id);if(!o)return;edPush(doc);VV().P.ed[doc]=edList(doc).filter(x=>x.id!==id&&!(o.t==='img'&&x.on===id)&&!(o.t==='wo'&&o.g&&x.g===o.g));if(ED.selId===id){ED.selId=null;obarClose();}edSave();edDrawPage(doc,o.p);
  if(o.t==='hl'&&!o.on)natOff(doc,o.p,o.rects);   /* v209 : celui du PDF, caché dessous, ne réapparaît pas */
  if(o.t==='hl'&&!o.on&&!quiet){const el=pageEl(doc,o.p);if(el){refTell(el,o.rects,refOff(el,o.rects,o.c));return;}}
  if(!quiet)etoast(o.g&&o.t==='img'?'Photo supprimée du document':o.g&&o.t==='tx'?'Texte supprimé du document':{hl:'Surlignage enlevé',bd:'Gras enlevé',ul:'Soulignement enlevé',st:'Texte plus barré',wo:'Texte remis',tx:'Texte supprimé',note:'Note supprimée',pen:'Trait supprimé',img:'Image supprimée'}[o.t]||'Supprimé');}
function edUndo(redo){
  const from=redo?ED.redo:ED.undo,to=redo?ED.undo:ED.redo;const h=from.pop();if(!h)return false;
  to.push({doc:h.doc,list:snap(edList(h.doc))});
  const V=VV();V.P.ed[h.doc]=unsnap(h.list);ED.selId=null;ED.editId=null;obarClose();edSave();edDrawDoc(h.doc);edTbState();
  etoast(redo?'Modification rétablie':'Modification annulée',true);return true;
}
function edTbState(){const tb=$('k91-edtb');if(!tb)return;const u=tb.querySelector('[data-ea="undo"]'),r=tb.querySelector('[data-ea="redo"]');if(u)u.disabled=!ED.undo.length;if(r)r.disabled=!ED.redo.length;}
/* ═════ v231 : « Surlignage enlevé » … et il était encore là ═════
   La couleur d'un passage relié à une question (.ca-mk, ou .kst-hl à côté du QCM) n'est pas un surlignage du PDF : elle restait. Elle s'enlève maintenant aussi, à cet endroit seulement
   ({t:'nh',rf:'ca'|'st'}), annulable ; la question reste reliée et le passage reste cliquable. Si ma couleur était différente de celle du passage : on enlève la mienne, et on propose l'autre. */
const refCtx=el=>el.closest('#kst')?'st':'ca',rfOf=el=>edList(el.dataset.doc||'study').filter(o=>o.t==='nh'&&o.p===+el.dataset.p&&o.rf===refCtx(el)).flatMap(o=>o.rects);
function refIn(el,R){const nh=rfOf(el);return [...el.querySelectorAll('.kst-ov .kst-hl:not(.srch),.ca-ov .ca-mk:not(.ca-hit)')].filter(x=>{const f=stR(x);return R.some(r=>{const q=rAnd(f,r);return q&&(q[3]-q[1])>(Math.min(f[3]-f[1],r[3]-r[1]))*.35&&rSub([q],nh).some(z=>(z[2]-z[0])*(z[3]-z[1])>(q[2]-q[0])*(q[3]-q[1])*.1);});});}
const hueOf=c=>{const [r,g,b]=rgbA(c),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;if(d<18)return -1;return (M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*60;};
function rgbA(c){const m=String(c).match(/^#([0-9a-f]{6})/i);if(m)return [0,2,4].map(i=>parseInt(m[1].substr(i,2),16));const k=String(c).match(/[\d.]+/g);return k?k.slice(0,3).map(Number):[255,255,255];}
/* c = ma couleur qu'on vient d'enlever : même teinte que le passage (ou pas de couleur donnée) → les deux partent ; renvoie 1 = enlevée, 2 = il en reste une autre, 0 = rien dessous */
function refOff(el,R,c,all){
  const M=refIn(el,R);if(!M.length)return 0;
  if(c&&!all){const a=hueOf(c),b=hueOf(getComputedStyle(M[0]).backgroundColor),d=Math.abs(a-b);if(a<0||b<0||Math.min(d,360-d)>34)return 2;}
  const doc=el.dataset.doc||'study',p=+el.dataset.p,out=[];M.forEach(x=>{const f=stR(x);R.forEach(r=>{const q=rAnd(f,r);if(!q)return;const w=f[2]-f[0];out.push([q[0]-f[0]<w*.12?f[0]-.002:q[0],f[1]-.002,f[2]-q[2]<w*.12?f[2]+.002:q[2],f[3]+.002]);});});
  edList(doc).push({id:uid(),t:'nh',p,rects:out,rf:refCtx(el)});edSave();edDrawPage(doc,p);return 1;
}
function refTell(el,R,k){
  if(k!==2){etoast(k?'Surlignage enlevé (la question reste reliée)':'Surlignage enlevé');return;}
  etoast('Ta couleur est enlevée. Dessous : celle d’une question tombée');const t=HOST()&&HOST().querySelector('.k93-toast');if(!t)return;
  const b=D.createElement('button');b.innerHTML='<span class="ms">format_color_reset</span>L’enlever aussi';b.addEventListener('click',e=>{e.stopPropagation();refOff(el,R,null,true);refTell(el,R,1);});t.insertBefore(b,t.querySelector('[data-et]'));
}
/* petit message en bas avec « Annuler » (modifications du PDF) */
function etoast(msg,noUndo){
  const v=HOST();if(!v)return;let t=v.querySelector('.k93-toast');
  if(!t){t=D.createElement('div');t.className='k93-toast';v.appendChild(t);t.addEventListener('click',e=>{const b=e.target.closest('[data-et]');if(!b)return;if(b.dataset.et==='u')edUndo(false);t.classList.remove('on');});}
  t.innerHTML=`<span class="ms">check_circle</span><span>${esc(msg)}</span>${!noUndo&&ED.undo.length?'<button data-et="u"><span class="ms">undo</span>Annuler</button>':''}<button data-et="x" class="k93-tx" aria-label="Fermer"><span class="ms">close</span></button>`;
  t.classList.remove('on');void t.offsetWidth;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),4200);
}
const CC=k=>J('kp_k91_cc_'+k,[]);
function ccAdd(k,c){const a=CC(k).filter(x=>x.toLowerCase()!==c.toLowerCase());a.unshift(c);SS('kp_k91_cc_'+k,JSON.stringify(a.slice(0,3)));}
function ccDel(k,c){SS('kp_k91_cc_'+k,JSON.stringify(CC(k).filter(x=>x.toLowerCase()!==String(c).toLowerCase())));}
const isInk=()=>['ul','st','pen','tx'].includes(ED.tool);
function edDrawDoc(doc){pagesOf(doc).forEach(el=>edDraw(el));}
function edDrawPage(doc,p){const el=pageEl(doc,p);if(el)edDraw(el);}
const bbox=R=>[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))];
const penBox=o=>{const xs=o.pts.map(q=>q[0]),ys=o.pts.map(q=>q[1]),w=(o.w||.0035);return [Math.min(...xs)-w,Math.min(...ys)-w,Math.max(...xs)+w,Math.max(...ys)+w];};
const penD=o=>o.pts.map((q,i)=>(i?'L':'M')+(q[0]*1000).toFixed(1)+' '+(q[1]*1000).toFixed(1)).join(' ');
const tsSig=L=>L.filter(o=>o.rects&&o.t!=='wo').map(o=>o.id+(o.c||'')+(o.o||'')+o.rects.length).join();
function edDraw(el){
  const lay=el.querySelector('.k91-ed');if(!lay)return;
  const doc=el.dataset.doc,p=+el.dataset.p,hid=doc==='annale'&&window.kcAnnQ&&VV()?kcAnnQ.hidden(VV().P):null,L=edList(doc).filter(o=>o.p===p&&!(hid&&hid.has(o.id))&&!(o.t==='tx'&&ED.editId!==o.id&&ED.selId!==o.id&&!(o.rich||[]).length&&!String(o.text||'').trim()));   /* v231 : zone vide oubliée (page fermée pendant l'écriture) : plus de « Texte » fantôme */
  const keepSel=lay.querySelector('.k91-sel');
  /* v174 : un surlignage, un soulignement… posé sur un passage traduit se voit tout de suite SUR la traduction (elle est réécrite avec) */
  if(TS.length){const T1=TS.filter(t=>t.doc===doc&&t.p===p),sg=tsSig(L);if(T1.length&&el._tsSg!=null&&el._tsSg!==sg)setTimeout(()=>T1.forEach(t=>{if(TS.includes(t))tsDraw(t);}),0);el._tsSg=sg;}else el._tsSg=null;
  /* v140 : le dernier surlignage posé gagne, les plus anciens sont découpés dessous → plus jamais deux couleurs l'une sur l'autre */
  const HL=L.filter(o=>o.t==='hl'),cutR=new Map();{let top=[];for(let i=HL.length-1;i>=0;i--){cutR.set(HL[i].id,top.length?rSub(HL[i].rects,top):HL[i].rects);top=top.concat(HL[i].rects);}el._hlR=top;}
  let mk='',mkT='',mkD='',h='',svg='',wo='';const onI=new Set(L.filter(o=>o.t==='img').map(o=>o.id));   /* v162 : mkT = surlignages posés SUR une image, toujours au-dessus d'elle */   /* v121 : les caches blancs (texte déplacé / photo détachée) toujours SOUS les images et textes ajoutés */
  L.forEach(o=>{
    const s=ED.selId===o.id?' sel':'',ed=ED.editId===o.id?' editing':'';
    /* v93 : surlignages sur un calque « multiplier » → le texte reste net et noir dessous ; une opacité par surlignage (deux bandes ne s'assombrissent plus) */
    if(o.on&&onI.has(o.on)&&['hl','ul','st'].includes(o.t)){const z=o.t==='hl'?`<div class="k93-hlg" data-id="${o.id}" style="opacity:${Math.min(1,(o.o||.45)*(o.dk?1:1.8)).toFixed(2)}">${cutR.get(o.id).map(r=>`<i style="${pos(r)};background:${o.c}"></i>`).join('')}</div>`:`<div class="k162-ln" data-id="${o.id}">${o.rects.map(r=>`<i class="k91-${o.t}" style="${pos(r)};--c:${o.c||'#e03131'}"></i>`).join('')}</div>`;if(o.dk)mkD+=z;else mkT+=z;}
    else if(o.t==='hl')mk+=`<div class="k93-hlg" data-id="${o.id}" style="opacity:${Math.min(1,(o.o||.45)*1.8).toFixed(2)}">${cutR.get(o.id).map(r=>`<i style="${pos(r)};background:${o.c}"></i>`).join('')}</div>`;
    else if(o.t==='ul')mk+=o.rects.map(r=>`<i class="k91-ul" data-id="${o.id}" style="${pos(r)};--c:${o.c||'#e03131'}"></i>`).join('');
    else if(o.t==='st')mk+=o.rects.map(r=>`<i class="k91-st" data-id="${o.id}" style="${pos(r)};--c:${o.c||'#e03131'}"></i>`).join('');
    else if(o.t==='wo')wo+=o.rects.map(r=>`<i class="k91-o k91-wo" data-id="${o.id}" style="${pos(r)};background:${o.bg||'#fff'}"></i>`).join('');
    else if(o.t==='bd')h+=o.rects.map(r=>`<i class="k91-o k91-bdh" data-id="${o.id}" style="${pos(r)}"></i>`).join('');
    else if(o.t==='tx'){if(o.ff==='hand'||o.ff==='mono')handFont();if(o.fam)gFont(o.fam);h+=`<div class="k91-o k91-tx${s}${ed}${o.g?' k101-src':''}${o.x*el.clientWidth<44?' k231-r':''}" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;min-height:${o.h*100}%;font-size:${(o.fs*el.clientHeight).toFixed(2)}px;${o.ls?`letter-spacing:${o.ls}em;`:''}${o.np?'white-space:pre;':''}color:${o.color||'#222'};font-family:${(o.fam||ffCss(o.ff)).replace(/"/g,"'")};${o.lh?`line-height:${(o.lh*el.clientHeight).toFixed(1)}px;padding:0;`:''}${o.bold?`font-weight:${o.g?700:800};`:''}${o.bg?`background:${o.bg};`:''}">${o.rich?richHtml(o.rich):o.text?esc(o.text).replace(/\n/g,'<br>'):(ed?'':'<span class="k93-ph">Texte</span>')}${s&&!ed?hand('tx'):''}</div>`;}
    else if(o.t==='img')h+=`<div class="k91-o k91-img${s}${o.zoom?' zoomed':''}${o.dr?' k231-dr':''}" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;height:${o.h*100}%"><img src="${o.src}" alt="" draggable="false">${s?hand('img'):''}</div>`;
    else if(o.t==='note')h+=`<div class="k91-o k91-note${s}${ed}${o.x>.6?' k93-left':''}" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%;--nc:${o.c||NOTEC[0]}"><span class="ms">sticky_note_2</span><div class="k91-note-t">${esc(o.text||'').replace(/\n/g,'<br>')}</div></div>`;
    else if(o.t==='pen'){const d=penD(o);svg+=`<g class="k93-peng${s}"><path class="k91-o k91-pen" data-id="${o.id}" d="${d}" stroke="rgba(0,0,0,0)" stroke-width="${Math.max(16,(o.w||.0035)*3000).toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="k93-penv" d="${d}" stroke="${o.c}" stroke-width="${((o.w||.0035)*1000).toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="opacity:${o.o||1}"/></g>`;}
  });
  /* cadre pointillé autour de ce qui est sélectionné (surlignage, gras, trait…) */
  const so=L.find(o=>o.id===ED.selId);let sb='';
  if(so&&(so.rects||so.t==='pen')){const b=so.rects?bbox(so.rects):penBox(so);sb=`<div class="k93-selbox" style="${pos([b[0]-.005,b[1]-.004,b[2]+.005,b[3]+.004])}"></div>`;}
  lay.innerHTML=wo+(mk?`<div class="k93-mk">${mk}</div>`:'')+(svg?`<svg class="k91-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">${svg}</svg>`:'')+h+(mkT?`<div class="k93-mk k162-top">${mkT}</div>`:'')+(mkD?`<div class="k93-mk k162-top k162-nd">${mkD}</div>`:'')+sb;
  if(keepSel)lay.appendChild(keepSel);
  if((el._anN||0)!==L.filter(o=>o.t==='nh').flatMap(o=>o.rects).length&&el._anh)window.kcAnn.paint(el,{list:el._anh});   /* v209 */
  anSoon(el);
  if(L.some(o=>o.t==='nh')||el.querySelector('.k209-nh'))natSoon(el);
  boldPaint(el,L.filter(o=>o.t==='bd'));hlCut(el);
  if(so&&$('k93-obar'))requestAnimationFrame(obarPlace);
  if(ctOn())ctFr(el);
}
/* v158 : les mêmes modifications, en lecture seule (lecteur d'annale kc-lecteur-annale.js) ; cqh = hauteur de la page */
window.kcEdHtml=L=>{let wo='',mk='',h='',svg='';L=L||[];L.filter(o=>!o.on).concat(L.filter(o=>o.on)).forEach(o=>{   /* v162 : surlignages d'une image après elle */
  if(o.t==='hl'&&o.on)h+=o.rects.map(r=>`<i class="k146-hl" style="${pos(r)};background:${esc(o.c||'#ffe066')};opacity:${Math.min(.9,(o.o||.45)*(o.dk?1:1.3)).toFixed(2)}${o.dk?';mix-blend-mode:normal':''}"></i>`).join('');
  else if(o.t==='hl')mk+=o.rects.map(r=>`<i class="k146-hl" style="${pos(r)};background:${esc(o.c||'#ffe066')};opacity:${Math.min(.9,(o.o||.45)*1.3).toFixed(2)}"></i>`).join('');
  else if(o.t==='wo')wo+=o.rects.map(r=>`<i class="f" style="${pos(r)};background:${esc(o.bg||'#fff')}"></i>`).join('');
  else if(o.t==='ul'||o.t==='st')mk+=o.rects.map(r=>`<i style="${pos(o.t==='ul'?[r[0],r[3]-.0015,r[2],r[3]]:[r[0],(r[1]+r[3])/2,r[2],(r[1]+r[3])/2+.0015])};background:${esc(o.c||'#e03131')}"></i>`).join('');
  else if(o.t==='img')h+=`<img src="${esc(o.src)}" alt="" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;height:${o.h*100}%">`;
  else if(o.t==='tx'&&(o.text||o.rich)){if(o.ff==='hand'||o.ff==='mono')handFont();if(o.fam)gFont(o.fam);h+=`<div class="f" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;font-size:${(o.fs*100).toFixed(3)}cqh;${o.ls?`letter-spacing:${+o.ls}em;`:''}${o.np?'white-space:pre;':''}line-height:${o.lh?(o.lh*100).toFixed(3)+'cqh':1.3};color:${esc(o.color||'#222')};font-family:${esc((o.fam||ffCss(o.ff)).replace(/"/g,"'"))};${o.bold?'font-weight:700;':''}${o.bg?`background:${esc(o.bg)};`:''}">${o.rich?richHtml(o.rich):esc(o.text).replace(/\n/g,'<br>')}</div>`;}
  else if(o.t==='note'&&o.text)h+=`<div class="nt" title="${esc(o.text)}" style="left:${o.x*100}%;top:${o.y*100}%;background:${esc(o.c||NOTEC[0])}">${esc(o.text).replace(/\n/g,'<br>')}</div>`;
  else if(o.t==='pen')svg+=`<path d="${penD(o)}" stroke="${esc(o.c)}" stroke-width="${((o.w||.0035)*1000).toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="opacity:${o.o||1}"/>`;
});return wo+mk+(svg?`<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">${svg}</svg>`:'')+h;};
const pos=r=>`left:${(r[0]*100).toFixed(3)}%;top:${(r[1]*100).toFixed(3)}%;width:${((r[2]-r[0])*100).toFixed(3)}%;height:${((r[3]-r[1])*100).toFixed(3)}%`;
const hand=t=>t==='img'?'<b class="k91-h" data-h="se"></b><b class="k91-h" data-h="nw"></b><b class="k91-h" data-h="ne"></b><b class="k91-h" data-h="sw"></b>':'<b class="k91-h k93-hw" data-h="e" aria-label="Élargir ou rétrécir"></b><b class="k91-h k93-hw" data-h="w" aria-label="Élargir ou rétrécir"></b><b class="k91-h k121-mv" data-h="mv" aria-label="Déplacer"><span class="ms">open_with</span><em>Déplacer</em></b>';
/* ═════ v140 (12 déc. 2026) : une seule couleur à la fois ═════
   Trois surlignages pouvaient se superposer : celui du PDF d'origine (annotation dessinée dans l'image de la page), celui de la question, et le mien
   → jaune sur jaune = orange, bleu sur jaune = encore jaune. Maintenant : le mien d'abord, puis celui de la question, puis celui du PDF ; ce qui est dessous est découpé. */
function rSub(R,C){
  let out=R.map(r=>r.slice());
  C.forEach(c=>{const n=[];out.forEach(r=>{
    const ox=Math.min(r[2],c[2])-Math.max(r[0],c[0]),oy=Math.min(r[3],c[3])-Math.max(r[1],c[1]);
    if(ox<=.0006||oy<=.0004){n.push(r);return;}
    const hr=r[3]-r[1],hc=c[3]-c[1];
    if(oy<Math.min(hr,hc)*.4){   /* lignes voisines qui se touchent à peine */
      if((r[1]+r[3])<(c[1]+c[3]))n.push([r[0],r[1],r[2],Math.max(r[1]+.001,c[1])]);else n.push([r[0],Math.min(r[3]-.001,c[3]),r[2],r[3]]);return;}
    let y0=r[1],y1=r[3];
    if(hr>hc*1.7){if(c[1]-r[1]>.002)n.push([r[0],r[1],r[2],c[1]]);if(r[3]-c[3]>.002)n.push([r[0],c[3],r[2],r[3]]);y0=Math.max(y0,c[1]);y1=Math.min(y1,c[3]);}
    if(c[0]-r[0]>.003)n.push([r[0],y0,c[0],y1]);
    if(r[2]-c[2]>.003)n.push([c[2],y0,r[2],y1]);
  });out=n;});
  return out;
}
const stR=x=>{const s=x.style,l=parseFloat(s.left)/100,t=parseFloat(s.top)/100;return [l,t,l+parseFloat(s.width)/100,t+parseFloat(s.height)/100];};
function hlMask(x,C){
  const r=stR(x),A=C.length?rSub([r],C):[r],P=A.length===1&&A[0].every((v,i)=>Math.abs(v-r[i])<1e-6)?A:A.filter(q=>q[2]-q[0]>.018);let m='';   /* une puce ou un bout de lettre tout seul ne reste pas en jaune */
  if(!P.length)m='linear-gradient(transparent,transparent)';
  else if(P.length>1||P[0].some((v,i)=>Math.abs(v-r[i])>1e-6)){const w=r[2]-r[0]||1,h=r[3]-r[1]||1,k=v=>(v*1000).toFixed(1);
    m=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1000' viewBox='0 0 1000 1000' preserveAspectRatio='none'><path d='${P.map(q=>`M${k((q[0]-r[0])/w)} ${k((q[1]-r[1])/h)}H${k((q[2]-r[0])/w)}V${k((q[3]-r[1])/h)}H${k((q[0]-r[0])/w)}Z`).join('')}'/></svg>`).replace(/'/g,'%27')}")`;}
  if(x._hm===m)return;x._hm=m;
  ['webkitMask','mask'].forEach(p=>{x.style[p+'Image']=m;x.style[p+'Size']=m?'100% 100%':'';x.style[p+'Repeat']=m?'no-repeat':'';});
}
function hlCut(el){if(!el)return;hlCut0(el);refPaint(el);solidSoon(el);}
/* ═════ v162 (19 déc. 2026) : ce qu'on déplace emmène ses surlignages ═════
   Un texte ou une photo détachés du PDF = un cache (« wo ») à l'ancienne place + un objet (« img » / « tx ») avec le même « g ».
   groupsOf : pour chaque cache, son objet et « f », qui donne la nouvelle place d'un rectangle de l'ancienne. */
const mid=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2];
const twin=(doc,o)=>o&&o.t==='wo'&&o.g?edList(doc).find(x=>x.g===o.g&&(x.t==='img'||x.t==='tx'))||null:null;
const boxMap=(A,B)=>{const kx=(B[2]-B[0])/((A[2]-A[0])||1),ky=(B[3]-B[1])/((A[3]-A[1])||1);return r=>[B[0]+(r[0]-A[0])*kx,B[1]+(r[1]-A[1])*ky,B[0]+(r[2]-A[0])*kx,B[1]+(r[3]-A[1])*ky];};
const obox=o=>[o.x,o.y,o.x+o.w,o.y+(o.h||.03)];
function groupsOf(doc,p){return edList(doc).filter(o=>o.p===p&&o.t==='wo'&&o.g).map(w=>{const c=twin(doc,w);if(!c||c.p!==p)return null;const b=bbox(w.rects);
  if(c.t==='img')return {w,c,img:true,f:boxMap([b[0]+.001,b[1]+.001,b[2]-.001,b[3]-.001],obox(c))};
  const o0=c.o0||[b[0]+.002,b[1]+.0015],dx=c.x-o0[0],dy=c.y-o0[1];return {w,c,img:false,f:r=>[r[0]+dx,r[1]+dy,r[2]+dx,r[3]+dy]};}).filter(Boolean);}
const inWo=(w,r)=>{const m=mid(r);return w.rects.some(q=>inR(q,m[0],m[1]));};
/* couleur du cours (question tombée) et surlignages du PDF : redessinés sur la photo / sous le texte déplacés */
function refPaint(el){
  const lay=el.querySelector('.k91-ed');if(!lay||!el.dataset.p)return;lay.querySelectorAll('.k162-rf').forEach(x=>x.remove());
  const G=groupsOf(el.dataset.doc||'study',+el.dataset.p);if(!G.length)return;
  const ref=[...el.querySelectorAll('.kst-ov .kst-hl:not(.srch),.ca-ov .ca-mk:not(.ca-hit)')],RR=ref.map(stR),mine=el._hlR||[],A={i:'',t:''};
  const MP=new Map(),T=G.some(g=>!g.img)?TXTR.get(tkey(el)):null;if(!T&&G.some(g=>!g.img)&&!el._rfT){el._rfT=1;pageText(el.dataset.doc,+el.dataset.p).then(t=>{if(t&&el.isConnected)refPaint(el);},()=>{});}
  const put=(r,c,img,k)=>G.forEach(g=>{if(!inWo(g.w,r)||(!g.img&&!img))return;let Q=null;
    if(g.img)Q=[g.f(r)];else{if(T){if(!MP.has(g.c.id))MP.set(g.c.id,wordMap(el,T,g));Q=wordRects(el,T,MP.get(g.c.id),r);}if(!Q){const q=txClip(el,g,r,g.f(r));Q=q?[q]:[];}}
    rSub(Q,mine).forEach(z=>{if(z[2]-z[0]>.003)A[g.img?'i':'t']+=`<i data-o="${g.c.id}"${k!=null?` data-m="${k}"`:''} style="${pos(z)};background:${c}"></i>`;});});
  ref.forEach((x,i)=>put(RR[i],getComputedStyle(x).backgroundColor,true,i));
  (el._anh||[]).forEach(a=>rSub(a.r,RR).forEach(r=>put(r,a.c,false)));   /* dans un texte, ils sont déjà écrits avec lui (ctText) */
  if(A.t){const d=D.createElement('div');d.className='k162-rf'+(ED.editId&&G.some(g=>g.c.id===ED.editId)?' k235-wr':'');d.innerHTML=A.t;const n=[...lay.children].find(x=>!x.classList.contains('k91-wo'));lay.insertBefore(d,n||null);}
  if(A.i){const d=D.createElement('div');d.className='k162-rf k162-top';d.innerHTML=A.i;const n=lay.querySelector('.k93-mk.k162-top,.k93-selbox');lay.insertBefore(d,n||null);}
}
/* v232 : la couleur suit LES MOTS. Chaque mot du PDF caché est retrouvé dans le texte repris (même si une ligne a bougé, si l'alinéa ou l'interligne a changé, ou si on a écrit entre deux) */
const wkey=t=>fd2(t).replace(/[^\p{L}\p{N}]+/gu,'');
const fd2=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function wordMap(el,T,g){
  const d=el.querySelector(`.k91-tx[data-id="${g.c.id}"]`),M=new Map();if(!d||!el.clientWidth)return M;const doc=el.dataset.doc||'study',W=edList(doc).filter(o=>o.t==='wo'&&o.g===g.w.g&&o.p===g.w.p),
    A=T.words.filter(w=>W.some(o=>hitW(o,w))&&wkey(w.t)).sort((a,b)=>Math.abs((a.y0+a.y1)-(b.y0+b.y1))<(a.y1-a.y0)?a.x0-b.x0:a.y0-b.y0),B=txToks(d).filter(k=>wkey(k.t)),n=A.length,m=B.length;if(!n||!m||n*m>4e5)return M;
  const a=A.map(w=>wkey(w.t)),b=B.map(k=>wkey(k.t)),L=new Uint16Array((n+1)*(m+1)),w=m+1;
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i*w+j]=a[i]===b[j]?L[(i+1)*w+j+1]+1:Math.max(L[(i+1)*w+j],L[i*w+j+1]);
  for(let i=0,j=0;i<n&&j<m;){if(a[i]===b[j]){M.set(A[i].i,B[j]);B[j]._a=A[i];i++;j++;}else if(L[(i+1)*w+j]>=L[i*w+j+1])i++;else j++;}
  M.all=A;M.B=B;return M;
}
function wordRects(el,T,M,r){
  if(!M||!M.size)return null;const ws=M.all.filter(w=>{const [x,y]=wc(w);return x>=r[0]-.002&&x<=r[2]+.002&&y>=r[1]-.001&&y<=r[3]+.001;});if(!ws.length)return null;const hit=ws.map(w=>M.get(w.i)).filter(Boolean);if(!hit.length)return M.size>=M.all.length*.5?[]:null;   /* mots effacés par l'étudiant : plus de couleur ; texte traduit : placé comme avant */
  /* v235 : mots ajoutés au milieu du passage, ou au bout quand le passage finissait la ligne : ils prennent sa couleur aussi */
  {const B=M.B,i0=Math.min(...hit.map(k=>B.indexOf(k))),i1=Math.max(...hit.map(k=>B.indexOf(k))),lst=ws[ws.length-1],y=(lst.y0+lst.y1)/2,end=!M.all.some(w=>w.x0>lst.x1&&Math.abs((w.y0+w.y1)/2-y)<(lst.y1-lst.y0)*.5);for(let i=i0;i<B.length&&(i<=i1||end&&!B[i]._a&&B[i].R[0]&&B[i].R[0].top<B[i1].R[0].bottom+B[i1].R[0].height*.3);i++)if(!B[i]._a&&!hit.includes(B[i]))hit.push(B[i]);}
  const pr=el.getBoundingClientRect(),h=r[3]-r[1],O=[];hit.flatMap(k=>k.R).forEach(c=>{const y=((c.top+c.bottom)/2-pr.top)/pr.height,x0=(c.left-pr.left)/pr.width-.002,x1=(c.right-pr.left)/pr.width+.002,o=O.find(o=>Math.abs(o.y-y)<h*.4);if(o){o.x0=Math.min(o.x0,x0);o.x1=Math.max(o.x1,x1);}else O.push({y,x0,x1});});
  const hh=Math.min(h,Math.max(.012,(hit[0].R[0]||{height:h*pr.height}).height*1.12/pr.height));return O.map(o=>[o.x0,o.y-hh/2,o.x1,o.y+hh/2]);
}
/* v232 : jamais deux fois la même phrase : une ligne du PDF encore visible SOUS un texte repris qui la contient déjà est cachée (vieux caches mal placés, texte réuni par-dessus) */
async function undouble(el){
  const doc=el.dataset.doc,p=+el.dataset.p,TX=edList(doc).filter(o=>o.p===p&&o.t==='tx'&&o.g&&o.text);if(!TX.length)return false;const T=await pageText(doc,p).catch(()=>null);if(!T||!el.isConnected||ED.editId)return false;
  const W=edList(doc).filter(o=>o.p===p&&o.t==='wo');let n=0;
  TX.forEach(o=>{const own=W.find(w=>w.g===o.g);if(!own||!edList(doc).includes(o))return;const box=txBox(doc,o),LN=o.text.split('\n').map(wkey).filter(t=>t.length>=8),R=[];if(!LN.length)return;
    T.lines.forEach(l=>{if(!l.w.length||!inR(box,Math.min((l.x0+l.x1)/2,l.x0+.1),(l.y0+l.y1)/2))return;const v=l.w.filter(w=>!W.some(q=>hitW(q,w)));if(!v.length)return;const t=wkey(l.w.map(w=>w.t).join(''));if(t.length<8||!LN.some(x=>x===t||x.includes(t)))return;R.push(...lineRects(T,l.w).map(z=>[z[0]-.002,z[1]-.0015,z[2]+.002,z[3]+.0015]));});
    if(R.length){W.filter(w=>w.g===o.g).forEach(w=>{const k=w.rects.filter(q=>T.words.some(z=>inR(q,...wc(z))));if(k.length<w.rects.length){w.rects=k;w.m=Date.now();if(!k.length)VV().P.ed[doc]=edList(doc).filter(x=>x!==w);}});   /* un cache qui ne cache plus aucun mot s'en va */
      edList(doc).push({id:uid(),t:'wo',p,rects:R,bg:own.bg,g:o.g,m:Date.now()});n+=R.length;}});
  if(n){el._ct=null;edSave();edDraw(el);}return n>0;
}
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>{const el=e.target;if(!el.dataset||!el.dataset.doc||!VV()||!edList(el.dataset.doc).some(o=>o.p===+el.dataset.p&&o.t==='tx'&&o.g))return;undouble(el).catch(x=>console.warn('[v232]',x));}));
/* v235 : textes modifiés avant : « ciá=co » redevient « ciático », et l'écriture du PDF remplace la ressemblante. Une seule fois par texte (o.k235) */
async function oldFix(el){
  const doc=el.dataset.doc,p=+el.dataset.p,KP=window.kcPolice,L=edList(doc).filter(o=>o.p===p&&o.t==='tx'&&o.g&&o.ff==='doc'&&!o.k235&&o.text);if(!L.length||!KP||ED.editId)return;
  const T=await pageText(doc,p).catch(()=>null);if(!T||ED.editId||!el.isConnected)return;const WO=edList(doc).filter(o=>o.p===p&&o.t==='wo');let n=0;
  L.forEach(o=>{if(!edList(doc).includes(o))return;const ws=T.words.filter(w=>WO.some(q=>q.g===o.g&&hitW(q,w)));if(!ws.length)return;
    const fr=new Map();ws.forEach(w=>{if(w.fn)fr.set(w.fn,(fr.get(w.fn)||0)+1);KP.old(w.fn,w.t).forEach(([a,b])=>{const go=s=>s.split(a).join(b);if(o.text.includes(a)){o.text=go(o.text);if(o.rich)o.rich.forEach(r=>{r.t=go(r.t);});n++;}});});
    const fn=[...fr.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0],k=kcp(fn);if(k&&o.fam&&!/kcp /.test(o.fam)&&/Calibri|Carlito|Arimo|Tinos|Caladea/.test(o.fam)&&KP.has(fn,o.text.replace(/\s/g,'').replace(/[^\p{Ll}]/gu,''))){o.fam=k+o.fam;n++;}
    o.k235=1;});
  if(n){edSave();edDraw(el);L.forEach(o=>{if(edList(doc).includes(o))txHug(el,o);});refPaint(el);}
}
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>{const el=e.target;if(el.dataset&&el.dataset.doc&&VV()&&edList(el.dataset.doc).some(o=>o.p===+el.dataset.p&&o.t==='tx'&&o.g&&!o.k235))oldFix(el).catch(x=>console.warn('[v235]',x));}));
/* la couleur colle aux lignes du texte recopié (ses lettres n'ont pas exactement la même largeur que dans le PDF) */
function txClip(el,g,r,q){
  if(!g.ln){const d=el.querySelector(`.k91-tx[data-id="${g.c.id}"]`),pr=el.getBoundingClientRect();g.ln=[];if(d&&pr.width)txToks(d).flatMap(k=>k.R).forEach(c=>{const b=[(c.left-pr.left)/pr.width,(c.top-pr.top)/pr.height,(c.right-pr.left)/pr.width,(c.bottom-pr.top)/pr.height],m=(b[1]+b[3])/2,l=g.ln.find(l=>m>l[1]&&m<l[3]);if(l){l[0]=Math.min(l[0],b[0]);l[2]=Math.max(l[2],b[2]);}else g.ln.push(b);});}
  let l=null,bo=0;g.ln.forEach(x=>{const o=Math.min(q[3],x[3])-Math.max(q[1],x[1]);if(o>bo){bo=o;l=x;}});if(!l)return null;
  const w=g.w.rects.find(x=>inR(x,...mid(r)))||r,x0=r[0]-w[0]<.02?l[0]-.002:Math.max(q[0],l[0]-.002),x1=w[2]-r[2]<.02?l[2]+.002:Math.min(q[2],l[2]+.002);return x1-x0>.003?[x0,q[1],x1,q[3]]:null;
}
/* passage du cours relié à l'annale sous la souris (même si je l'ai recoloré, ou si son texte / sa photo a été déplacé) ; mark = ce qu'on a cliqué */
function refAt(el,x,y,mark){
  if(el.dataset.doc!=='course'||!$('ca-viewer'))return null;
  const R=[...el.querySelectorAll('.ca-ov .ca-mk:not(.ca-hit)')];if(!R.length)return null;
  const G=groupsOf('course',+el.dataset.p),L=R.flatMap((m,k)=>{const q=[...el.querySelectorAll(`.k162-rf i[data-m="${k}"]`)];if(q.length)return q.map(x=>({m,r:stR(x)}));const r=stR(m),g=G.find(g=>inWo(g.w,r));return {m,r:g?g.f(r):r};});
  const d=L.find(k=>x>=k.r[0]-.003&&x<=k.r[2]+.003&&y>=k.r[1]-.002&&y<=k.r[3]+.002);if(d)return d.m;
  if(!mark)return null;const M=mark.rects||[obox(mark)];let best=null,bd=1e9;
  L.forEach(k=>{const a=(k.r[2]-k.r[0])*(k.r[3]-k.r[1]);let c=0;M.forEach(q=>{const w=Math.min(q[2],k.r[2])-Math.max(q[0],k.r[0]),h=Math.min(q[3],k.r[3])-Math.max(q[1],k.r[1]);if(w>0&&h>0)c+=w*h;});
    if(c<a*.25)return;const dx=x<k.r[0]?k.r[0]-x:x>k.r[2]?x-k.r[2]:0,dy=y<k.r[1]?k.r[1]-y:y>k.r[3]?y-k.r[3]:0,q=dx+dy*2;if(q<bd){bd=q;best=k.m;}});
  return best;
}
let REFGO=false;
function goRef(m){const b=m.getBoundingClientRect();REFGO=true;try{m.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,clientX:b.left+b.width/2,clientY:b.top+b.height/2}));}finally{REFGO=false;}}
/* un surlignage fait sur une image est attaché à elle (« on ») : il la suit quand on la déplace ou l'agrandit */
function attOn(doc,o){
  if(!o||!o.rects||!['hl','ul','st'].includes(o.t))return o;const I=edList(doc).filter(x=>x.t==='img'&&x.p===o.p);delete o.on;delete o.dk;
  for(let i=I.length-1;i>=0;i--){const b=obox(I[i]);if(o.rects.filter(r=>{const m=mid(r);return inR(b,m[0],m[1]);}).length>=o.rects.length*.6){o.on=I[i].id;if(darkAt(doc,I[i],o.rects))o.dk=1;break;}}
  return o;
}
function darkAt(doc,im,R){   /* image foncée (capture en mode sombre) : la couleur est posée par-dessus, pas « multipliée » (sinon invisible) */
  try{const el=pageEl(doc,im.p),n=el&&el.querySelector(`.k91-img[data-id="${im.id}"] img`);if(!n||!n.naturalWidth)return false;
    const r=boxMap(obox(im),[0,0,1,1])(bbox(R)),c=D.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');
    x.drawImage(n,r[0]*n.naturalWidth,r[1]*n.naturalHeight,Math.max(1,(r[2]-r[0])*n.naturalWidth),Math.max(1,(r[3]-r[1])*n.naturalHeight),0,0,16,16);
    const A=x.getImageData(0,0,16,16).data;let s=0;for(let i=0;i<A.length;i+=4)s+=.299*A[i]+.587*A[i+1]+.114*A[i+2];return s/256<105;}catch(e){return false;}
}
const attList=(doc,o)=>o.t==='img'?edList(doc).filter(m=>m.on===o.id).map(m=>({m,r0:m.rects.map(r=>r.slice())}))
  /* v174 : pareil pour un texte : ce qui est surligné / souligné / barré dessus part avec lui */
  :o.t==='tx'?edList(doc).filter(m=>m.p===o.p&&['hl','ul','st'].includes(m.t)&&!m.on&&m.rects&&m.rects.every(r=>inR(txBox(doc,o),...mid(r)))).map(m=>({m,r0:m.rects.map(r=>r.slice())})):[];
const txBox=(doc,o)=>{const el=pageEl(doc,o.p),d=el&&el.querySelector(`.k91-tx[data-id="${o.id}"]`),h=d&&el.clientHeight?d.offsetHeight/el.clientHeight:o.h||.03;return [o.x-.004,o.y-.003,o.x+o.w+.004,o.y+h+.003];};
function attMove(doc,o,A,B0){if(!A||!A.length)return;const f=boxMap(B0,obox(o));A.forEach(a=>{a.m.rects=a.r0.map(f);a.m.p=o.p;});}
function attShow(el,A){A.forEach(a=>{const g=el.querySelector(`[data-id="${a.m.id}"]`);if(!g)return;const I=g.querySelectorAll('i');if(I.length!==a.m.rects.length){g.style.visibility='hidden';return;}a.m.rects.forEach((r,i)=>{I[i].style.cssText+=';'+pos(r);});});}
/* surlignages faits avant la v162 sur une photo déplacée : ils étaient restés à l'ancienne place (une seule fois par document) */
function attOld(V,doc){
  const P=V&&V.P;if(!P||!P.ed||!P.ed[doc]||(P.k162||{})[doc])return false;(P.k162=P.k162||{})[doc]=1;const L=P.ed[doc];let n=0;
  L.filter(w=>w.t==='wo'&&w.g).forEach(w=>{const c=L.find(x=>x.g===w.g&&x.t==='img'&&x.p===w.p);if(!c)return;const b=bbox(w.rects),f=boxMap([b[0]+.001,b[1]+.001,b[2]-.001,b[3]-.001],obox(c));
    L.filter(m=>m.p===w.p&&!m.on&&['hl','ul','st'].includes(m.t)&&m.rects&&m.rects.every(r=>inWo(w,r))).forEach(m=>{m.rects=m.rects.map(f);m.on=c.id;n++;});});
  return n>0;
}
/* remet une photo / un texte du PDF à sa place d'origine */
function putBack(s){const o=s.o,w=edList(s.doc).find(x=>x.t==='wo'&&x.g===o.g);if(!w)return;edPush(s.doc);
  if(o.t==='img'){const b=bbox(w.rects),f=boxMap(obox(o),[b[0]+.001,b[1]+.001,b[2]-.001,b[3]-.001]);edList(s.doc).filter(m=>m.on===o.id).forEach(m=>{m.rects=m.rects.map(f);m.p=w.p;delete m.on;delete m.dk;});}
  const p=o.p;VV().P.ed[s.doc]=edList(s.doc).filter(x=>x.g!==o.g);ED.editId=null;EDF=null;ED.selId=null;obarClose();edSave();edDrawPage(s.doc,p);if(w.p!==p)edDrawPage(s.doc,w.p);etoast(o.t==='img'?'Photo remise à sa place':'Texte d’origine remis');}
/* les mots de la page tels qu'on les VOIT : ceux d'une photo déplacée sont à sa nouvelle place, ceux qui sont cachés ne se sélectionnent plus */
/* v166 : questions de l'annale modifiées ou supprimées (kc-annq.js) : leur ancien texte, caché dessous, ne se sélectionne plus */
const aqCov=(doc,p)=>doc==='annale'&&window.kcAnnQ?kcAnnQ.covers(p):[],aqAt=(el,x,y)=>el&&el.dataset.doc==='annale'&&window.kcAnnQ?kcAnnQ.at(+el.dataset.p,x,y):null;
function liveT(el,T){
  if(!T||!T.words||!el||!el.dataset.p)return T;
  const doc=el.dataset.doc||'study',p=+el.dataset.p,W=edList(doc).filter(o=>o.p===p&&o.t==='wo').concat(aqCov(doc,p)),I=edList(doc).filter(o=>o.p===p&&o.t==='img');if(!W.length&&!I.length)return T;
  const key=W.map(o=>o.id+o.rects.length).join()+'|'+I.map(o=>[o.id,o.x,o.y,o.w,o.h].join()).join(';');if(el._lt&&el._lt.T===T&&el._lt.key===key)return el._lt.R;
  const G=groupsOf(doc,p).filter(g=>g.img),words=T.words.map(w=>Object.assign({},w)),lmap=new Map(),mv=new Map();
  words.forEach(w=>{const c=[(w.x0+w.x1)/2,(w.y0+w.y1)/2],g=G.findIndex(g=>g.w.rects.some(r=>inR(r,c[0],c[1])));
    if(g>=0){const q=G[g].f([w.x0,w.y0,w.x1,w.y1]),k=(q[3]-q[1])/((w.y1-w.y0)||1);w.bl=q[1]+(w.bl-w.y0)*k;w.h*=k;[w.x0,w.y0,w.x1,w.y1]=q;w.gi=g;const z=g+':'+w.li;if(!mv.has(z))mv.set(z,[]);mv.get(z).push(w);}
    else if(W.some(o=>o.rects.some(r=>inR(r,c[0],c[1])))||I.some(o=>inR(obox(o),c[0],c[1]))){w.off=1;w.x0=w.x1=w.y0=w.y1=-9;}});
  const box=(l,a)=>{l.w=a;if(a.length){l.x0=Math.min(...a.map(w=>w.x0));l.x1=Math.max(...a.map(w=>w.x1));l.y0=Math.min(...a.map(w=>w.y0));l.y1=Math.max(...a.map(w=>w.y1));l.tx0=l.x0;}else l.x0=l.x1=l.y0=l.y1=-9;return l;};
  const lines=T.lines.map(l=>{const a=l.w.map(w=>words[w.i]),k=a.filter(w=>!w.off&&w.gi==null),n=k.length===a.length?Object.assign({},l,{w:a}):box(Object.assign({},l),k);lmap.set(l,n);return n;});
  const bb=(b,a)=>Object.assign(b,{lines:a,x0:Math.min(...a.map(l=>l.x0)),x1:Math.max(...a.map(l=>l.x1)),y0:Math.min(...a.map(l=>l.y0)),y1:Math.max(...a.map(l=>l.y1))});
  const blocks=T.blocks.map(b=>{const a=b.lines.map(l=>lmap.get(l)).filter(l=>l&&l.w.length);return a.length?bb(Object.assign({},b),a):null;}).filter(Boolean),gb=new Map();
  mv.forEach((a,z)=>{const l=box({bl:a[0].bl,h:Math.max(...a.map(w=>w.h)),t:a.map(w=>w.t).join(' ')},a),g=z.split(':')[0];a.forEach(w=>{w.li=lines.length;});lines.push(l);if(!gb.has(g))gb.set(g,[]);gb.get(g).push(l);});
  gb.forEach(a=>{const s=a.map(l=>l.t).join(' ');blocks.push(bb({h:a[0].h,raw:s,t:fixText(s)},a));});
  const R=Object.assign({},T,{words,lines,blocks});el._lt={T,key,R};return R;
}
const liveText=el=>pageText(el.dataset.doc||'study',+el.dataset.p).then(T=>liveT(el,T));
/* surligner / gras / souligner / barrer les mots d'un texte AJOUTÉ (avant : impossible, le surligneur déplaçait le texte) */
const TXTOOL=['hl','bd','ul','st'];
function txToks(d){const out=[];let n=0;(function walk(x){for(const c of x.childNodes){if(c.nodeType===1&&c.classList&&(c.classList.contains('k91-h')||c.classList.contains('k93-ph')))continue;
  if(c.nodeType===3){for(const m of c.data.matchAll(/\S+/g)){const r=D.createRange();r.setStart(c,m.index);r.setEnd(c,m.index+m[0].length);out.push({a:n+m.index,b:n+m.index+m[0].length,t:m[0],R:[...r.getClientRects()]});}n+=c.data.length;}else if(c.nodeName==='BR')n++;else walk(c);}})(d);return out;}
function txTok(K,x,y){let b=-1,bd=1e9;K.forEach((k,i)=>k.R.forEach(r=>{const dx=x<r.left?r.left-x:x>r.right?x-r.right:0,dy=y<r.top?r.top-y:y>r.bottom?y-r.bottom:0,q=dx+dy*3;if(q<bd){bd=q;b=i;}}));return b;}
function twDraw(){const d=PD,lay=d.el.querySelector('.k91-ed');D.querySelectorAll('.k91-sel').forEach(x=>x.remove());if(!lay)return;const pr=d.el.getBoundingClientRect(),b=D.createElement('div');b.className='k91-sel';
  b.innerHTML=d.K.slice(Math.min(d.i0,d.i1),Math.max(d.i0,d.i1)+1).flatMap(k=>k.R).map(r=>`<i style="${pos([(r.left-pr.left)/pr.width,(r.top-pr.top)/pr.height,(r.right-pr.left)/pr.width,(r.bottom-pr.top)/pr.height])}"></i>`).join('');lay.appendChild(b);}
/* v227 : mode « Lire » → les mots d'un texte ajouté se choisissent comme ceux du PDF (même petite barre) ; le texte, lui, ne se modifie pas */
const roObj=o=>!ED.on&&!!o&&ED.selId!==o.id&&ED.editId!==o.id&&['tx','img','pen'].includes(o.t);
function twSel(el,o,K,i,j,at){
  const pr=el.getBoundingClientRect(),W=K.map((k,n)=>{const r=k.R[0]||{left:0,top:0,right:0,bottom:0},q=[(r.left-pr.left)/pr.width,(r.top-pr.top)/pr.height,(r.right-pr.left)/pr.width,(r.bottom-pr.top)/pr.height];return {t:k.t,i:n,li:Math.round(q[1]*1e4),x0:q[0],y0:q[1],x1:q[2],y1:q[3],h:q[3]-q[1]};});
  const a=Math.min(i,j),b=Math.max(i,j),R=[];
  K.slice(a,b+1).forEach(k=>k.R.forEach(r=>{const q=[(r.left-pr.left)/pr.width,(r.top-pr.top)/pr.height,(r.right-pr.left)/pr.width,(r.bottom-pr.top)/pr.height],l=R[R.length-1];if(l&&Math.abs((l[1]+l[3]-q[1]-q[3])/2)<(q[3]-q[1])*.5){l[1]=Math.min(l[1],q[1]);l[2]=Math.max(l[2],q[2]);l[3]=Math.max(l[3],q[3]);}else R.push(q);}));
  selClear();if(ED.selId)edSelect(null);SEL.el=el;SEL.words=W.slice(a,b+1);SEL.T={words:W,lines:[],blocks:[]};SEL.tx={o,a:K[a].a,b:K[b].b,R};SEL.at=at;selDraw();selBar();
}
/* gras, souligné, barré, surligné : déjà partout sur les mots choisis ? */
function txState(X){
  const A=[];let n=0;(X.o.rich&&X.o.rich.length?X.o.rich:[{t:X.o.text||''}]).forEach(r=>{const s=Math.max(X.a,n),e=Math.min(X.b,n+r.t.length);if(e>s&&r.t.slice(s-n,e-n).trim())A.push(r);n+=r.t.length;});
  const c=A.length&&A[0].hc;return {bd:A.length>0&&A.every(r=>r.b==null?!!X.o.bold:r.b),ul:A.length>0&&A.every(r=>r.u),st:A.length>0&&A.every(r=>r.s),hl:A.length>0&&A.every(r=>r.h),c:c&&A.every(r=>r.hc&&ceq(r.hc,c))?c:null};
}
function txTool(doc,o,d,rg,tool){
  if(ED.editId!==o.id||ED.obPush!==o.id)edPush(doc);if(ED.editId===o.id)ED.obPush=o.id;delete o._t0;
  txFmt(o,d,P=>{const W=P.filter(r=>r.t.trim()),A=W.length?W:P;
    if(tool==='hl'){const off=A.every(r=>r.hc&&ceq(r.hc,ED.c));P.forEach(r=>{if(off){delete r.h;delete r.hc;}else{r.hc=ED.c;r.h=ehMix(hexA(ED.c,ED.o));}});}
    else if(tool==='bd'){const on=!A.every(r=>r.b==null?!!o.bold:r.b);P.forEach(r=>{r.b=on;});}
    else{const k=tool==='ul'?'u':'s',on=!A.every(r=>r[k]);P.forEach(r=>{if(on)r[k]=ED.cl;else delete r[k];});}},rg);
  edSave();if(ED.editId!==o.id)edDrawPage(doc,o.p);
}
function hlCut0(el){
  const mine=el._hlR||[],an=el.querySelectorAll('.k140-an>i'),ref=el.querySelectorAll('.kst-ov .kst-hl:not(.srch),.ca-ov .ca-mk:not(.ca-hit)'),rf=el.dataset.p?rfOf(el):[];
  if(!mine.length&&!an.length&&!rf.length&&!el._hcut)return;el._hcut=mine.length||an.length||rf.length;const cu=rf.length?mine.concat(rf):mine;
  ref.forEach(x=>hlMask(x,cu));
  if(an.length){const C=mine.concat([...ref].filter(x=>!x.classList.contains('user')).map(stR));an.forEach(x=>hlMask(x,C));}
}
/* ═════ v142 (12 déc. 2026) : surligneur bien visible dans les tableaux ═════
   Jaune posé sur une case rose ou bleue = couleur sale qu'on ne voit pas. Sous chaque surlignage, le fond coloré de la case est « blanchi »
   (petite copie de la page, texte gardé ; texte blanc sur fond foncé → texte noir) : la couleur du surligneur est alors la même que sur du papier. */
/* v159 : seulement du texte sur une case de couleur. Une image, un schéma ou une grande zone surlignée n'est jamais « blanchie »
   (avant : bandes noires et blanches au milieu de l'image) : zone trop haute, image couverte, fond qui change de haut en bas, ou résultat trop noir → rien. */
function whiten(cv,r,IM){
  if(r[3]-r[1]>.11)return null;
  if((IM||[]).some(m=>{const a=(m[2]-m[0])*(m[3]-m[1]),w=Math.min(r[2],m[2])-Math.max(r[0],m[0]),h=Math.min(r[3],m[3])-Math.max(r[1],m[1]);return a>0&&w>0&&h>0&&(w*h/a>.45||r[3]-r[1]>.035&&w*h/((r[2]-r[0])*(r[3]-r[1]))>.3);}))return null;
  const W=cv.width,H=cv.height,x0=Math.max(0,Math.round(r[0]*W)),y0=Math.max(0,Math.round(r[1]*H)),w=Math.min(W-x0,Math.round((r[2]-r[0])*W)),h=Math.min(H-y0,Math.round((r[3]-r[1])*H));
  if(w<8||h<6||w*h>4e6)return null;
  let im;try{im=cv.getContext('2d').getImageData(x0,y0,w,h);}catch(e){return null;}
  const A=im.data,at=(x,y)=>{const i=(y*w+x)*4;return [A[i],A[i+1],A[i+2]];};
  if(A[3]<250||A[(w*h-1)*4+3]<250)return null;   /* page pas encore dessinée */
  const ys=[],sy=Math.max(1,Math.floor(h/26));for(let y=0;y<h;y+=sy)ys.push(y);
  const bw=Math.max(8,Math.round(Math.min(h,60)*.8)),sx=Math.max(1,Math.floor(bw/14)),pal=[];let sh=0,nb=0;
  for(let bx=0;bx<w;bx+=bw){const px=[];for(let x=bx;x<Math.min(w,bx+bw);x+=sx)for(const y of ys)px.push(at(x,y));const c=modeColor(px);sh+=c.share;nb++;
    if(c.share<.3)continue;const P=pal.find(p=>dst(p.c,c)<42);if(P)P.n++;else pal.push({c,n:1,w:Math.min(c[0],c[1],c[2])>234});}
  if(!nb||sh/nb<.42||pal.every(p=>p.w))return null;   /* photo, ou fond déjà blanc */
  let ix=new Int16Array(w);
  for(let x=0;x<w;x++){let b=-1,bn=0;pal.forEach((p,k)=>{let n=0;for(const y of ys)if(dst(at(x,y),p.c)<46)n++;if(n>bn){bn=n;b=k;}});ix[x]=bn>=ys.length*.2?b:-2;}
  const k=Math.max(3,Math.round(Math.min(h,60)*.22)),sm=new Int16Array(w);
  for(let x=0;x<w;x++){const N={};for(let q=Math.max(0,x-k);q<=Math.min(w-1,x+k);q++){const v=ix[q];if(v>=0)N[v]=(N[v]||0)+1;}let b=-1,bn=0;for(const v in N)if(N[v]>bn){bn=N[v];b=+v;}sm[x]=b;}
  ix=sm;let any=false,light=false;
  for(let a=0;a<w;){let b=a;while(b<w&&ix[b]===ix[a])b++;const P=pal[ix[a]];
    if(!P||P.w){for(let x=a;x<b;x++)for(let y=0;y<h;y++)A[(y*w+x)*4+3]=0;a=b;continue;}
    {let ok=0;for(const y of ys){let n=0,t=0;for(let x=a;x<b;x+=2){t++;if(dst(at(x,y),P.c)<60)n++;}if(n/t>=.2)ok++;}if(ok<ys.length*.7)return null;}   /* la couleur doit remplir toute la hauteur */
    any=true;const c=P.c,mq=c[0]>=c[1]&&c[0]>=c[2]?0:c[1]>=c[2]?1:2,L=lumi(c),up=L>163?Math.max(14,(255-L)*.6):55;let li=0,da=0,hi=L;
    for(let x=a;x<b;x+=2)for(const y of ys){const l=lumi(at(x,y));if(l>L+up){li++;if(l>hi)hi=l;}else if(l<L-45)da++;}
    const inv=li>da&&L<228&&(L<190||hi-L>22);   /* v162 : texte blanc sur fond CLAIR (turquoise pâle) → texte noir aussi, avant il disparaissait */
    if(inv)light=true;
    for(let y=0;y<h;y++){
      let line=false;if(inv){let n=0,t=0;for(let x=a;x<b;x+=3){t++;if(lumi(at(x,y))>L+up)n++;}line=t>6&&n/t>=.97&&(b-a>h*3||y<h*.15||y>h*.85);}   /* trait blanc entre deux lignes du tableau — v162 : il traverse TOUTE la case (avant : le haut de lettres grasses « Ducha previa » passait pour un trait → texte rayé) */
      for(let x=a;x<b;x++){const i=(y*w+x)*4;
        if(line){A[i]=A[i+1]=A[i+2]=255;}
        else if(inv){const t=Math.max(0,Math.min(1,(.299*A[i]+.587*A[i+1]+.114*A[i+2]-L-6)/Math.max(L<190?30:16,hi-L-12))),v=255-t*232;A[i]=A[i+1]=A[i+2]=v;}
        else{const v=A[i+mq]*255/Math.max(1,c[mq]);for(let q=0;q<3;q++)A[i+q]=Math.min(255,(c[q]<70?v:A[i+q]*255/c[q])+3);}   /* v209 : vert ou rose vif (une couleur à zéro) → avant, il restait */
        A[i+3]=255;}}
    a=b;}
  if(!any)return null;
  {let n=0,t=0;for(let i=0;i<A.length;i+=28){if(A[i+3]<250)continue;t++;if(.299*A[i]+.587*A[i+1]+.114*A[i+2]<110)n++;}if(t&&n/t>.42)return null;}   /* du texte ne noircit jamais presque la moitié d'une ligne */
  const o=D.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').putImageData(im,0,0);
  o.style.cssText=`left:${x0/W*100}%;top:${y0/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;o._light=light;return o;
}
/* v225 : TEXTE CLAIR SUR FOND COLORÉ (case verte, bandeau foncé, page en image) → la ligne surlignée est peinte d'un seul coup : la couleur du surligneur, les lettres en noir,
   sur toute leur hauteur. Le surlignage d'origine devient invisible (.k225-lt, il reste cliquable).
   Avant : fond blanchi puis couleur par-dessus → haut des lettres coupé, bords blancs, et la ligne d'à côté restait vert foncé.
   null = pas ce cas (fond blanc, texte foncé, photo…) → whiten() ou rien, comme avant. */
function litLine(cv,r,col){
  if(r[3]-r[1]>.11)return null;const W=cv.width,H=cv.height,h0=Math.round((r[3]-r[1])*H),ex=Math.round(Math.min(h0,70)*.42),px=Math.max(1,Math.round(h0*.05));
  const x0=Math.max(0,Math.round(r[0]*W)-px),x1=Math.min(W,Math.round(r[2]*W)+px),ty=Math.round(r[1]*H),Y0=Math.max(0,ty-ex),Y1=Math.min(H,ty+h0+ex),w=x1-x0,h=Y1-Y0;if(w<10||h0<6||w*h>4e6)return null;
  let im;try{im=cv.getContext('2d').getImageData(x0,Y0,w,h);}catch(e){return null;}
  const A=im.data;if(A[3]<250||A[(w*h-1)*4+3]<250)return null;
  const at=(x,y)=>{const i=(y*w+x)*4;return [A[i],A[i+1],A[i+2]];},a=ty-Y0,b=a+h0,sx=Math.max(1,Math.floor(w/220)),sy=Math.max(1,Math.floor(h0/24));
  const smp=(xa,xb)=>{const o=[];for(let x=xa;x<xb;x+=sx)for(let y=a;y<b;y+=sy)o.push(at(x,y));return o;},all=smp(0,w),c=modeColor(all),L=lumi(c);if(L>=228||Math.min(c[0],c[1],c[2])>225)return null;
  /* même fond du début à la fin, texte plus clair que lui */
  for(let k=0;k<3;k++){const m=modeColor(smp(Math.floor(w*k/3),Math.floor(w*(k+1)/3)));if(m.share<.25||dst(m,c)>58)return null;}
  let bg=0,li=0,da=0;const hs=[],T0=Math.max(16,(255-L)*.22);all.forEach(q=>{const l=lumi(q);if(l>L+T0){li++;hs.push(l);}else if(l<L-34)da++;else if(dst(q,c)<72)bg++;});const n=all.length;
  if(bg/n<.42||li/n<.03||li/n>.52||da>li*.6)return null;
  hs.sort((p,q)=>p-q);const hi=hs[Math.floor(hs.length*.9)];if(hi-L<24)return null;
  /* hauteur des lettres : on monte / descend jusqu'à la première rangée sans lettre (au plus 40 % de la ligne) */
  const row=y=>{let k=0;for(let x=0;x<w;x++)if(lumi(at(x,y))>L+Math.max(14,(hi-L)*.35))k++;return k/w;},same=y=>{let k=0,t=0;for(let x=0;x<w;x+=2){t++;const q=at(x,y);if(dst(q,c)<72||lumi(q)>L+10)k++;}return k/t>.9;};
  const edge=(y,d,end)=>{let k=y;while(k!==end&&row(k)>.0025){if(!same(k))return y;k+=d;}return k===end?y:k;};
  let ya=edge(a,-1,-1),yb=edge(b-1,1,h);if(ya>0&&ya<a&&same(ya-1))ya--;if(yb<h-1&&yb>b-1&&same(yb+1))yb++;const hh=yb-ya+1,D0=[24,24,28];
  const o=D.createElement('canvas');o.width=w;o.height=hh;const g=o.getContext('2d'),out=g.createImageData(w,hh),Z=out.data,lo=L+(hi-L)*.12,sp=Math.max(12,(hi-L)*.72);
  for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const i=((y+ya)*w+x)*4,j=(y*w+x)*4,t=clamp((.299*A[i]+.587*A[i+1]+.114*A[i+2]-lo)/sp,0,1);for(let q=0;q<3;q++)Z[j+q]=col[q]+(D0[q]-col[q])*t;Z[j+3]=255;}
  g.putImageData(out,0,0);o.className='k225-l';o.style.cssText=`left:${x0/W*100}%;top:${(Y0+ya)/H*100}%;width:${w/W*100}%;height:${hh/H*100}%`;return o;
}
/* couleur affichée d'un surlignage sur du blanc (couleur × transparences) */
function hlSeen(x,el){if(x._hc)return x._hc;let o=1;for(let n=x;n&&n!==el;n=n.parentElement)o*=+getComputedStyle(n).opacity;const m=(getComputedStyle(x).backgroundColor.match(/[\d.]+/g)||[]).map(Number);if(m.length<3)return null;
  const a=(m[3]==null?1:m[3])*o;if(a<.08)return null;return x._hc=m.slice(0,3).map(v=>Math.round(255+(v-255)*Math.min(1,a)));}
const SOLT=new WeakMap(),SOLS='.k93-hlg>i,.kst-ov .kst-hl:not(.srch),.ca-ov .ca-mk:not(.ca-hit),.k140-an>i';
function solid(el,IM){
  if(!el||!el.isConnected)return;const cv=el.querySelector('canvas');let lay=el.querySelector('.k142-sol');
  if(!cv||!cv.width||cv._busy||!(el.dataset.r||el.dataset.done)){if(lay)lay.remove();el._solK='';return;}
  let seen=[];const R=[],XR=[];const dim=el.closest('#kst.k202,.k96-hlhid'),hdn=el.closest('.k96-hlhid');[...el.querySelectorAll(SOLS)].forEach(x=>{if(hdn&&(hdn.id==='ca-viewer'||x.parentElement.classList.contains('k93-hlg'))||x._hm&&/^linear/.test(x._hm)||dim&&x.parentElement.classList.contains('k140-an'))return;const r=stR(x);if(!(r[2]-r[0]>.004&&r[3]-r[1]>.003))return;XR.push({x,r,k:r.map(v=>v.toFixed(4)).join()});rSub([r],seen).forEach(q=>{if(q[2]-q[0]>.004&&q[3]-q[1]>.003)R.push(q);});seen.push(r);});
  {const H=edList(el.dataset.doc||'study').filter(o=>o.p===+el.dataset.p&&(o.t==='wo'||o.t==='img'));if(H.length)for(let i=R.length-1;i>=0;i--){const x=(R[i][0]+R[i][2])/2,y=(R[i][1]+R[i][3])/2;if(H.some(o=>o.rects?o.rects.some(r=>inR(r,x,y)):inR([o.x,o.y,o.x+o.w,o.y+o.h],x,y)))R.splice(i,1);}if(H.length)for(let i=XR.length-1;i>=0;i--){const q=XR[i].r,x=(q[0]+q[2])/2,y=(q[1]+q[3])/2;if(H.some(o=>o.rects?o.rects.some(r=>inR(r,x,y)):inR([o.x,o.y,o.x+o.w,o.y+o.h],x,y)))XR.splice(i,1);}}   /* v162 : la page dessous est cachée à cet endroit */
  const lt=()=>{const Z=el._lt||new Set(),on=new Set(XR.filter(q=>Z.has(q.k)).map(q=>q.x));el.querySelectorAll('.k225-lt').forEach(x=>{if(!on.has(x))x.classList.remove('k225-lt');});on.forEach(x=>{if(!x.classList.contains('k225-lt'))x.classList.add('k225-lt');});};
  const key=cv.width+'|'+R.map(r=>r.map(v=>v.toFixed(4)).join()).join(';');
  if(el._solK===key&&el._solC===cv&&(lay||!el._solN)){lt();return;}el._solK=key;el._solC=cv;
  /* v225 : d'abord les lignes claires sur fond coloré, une par une ; ce qui est peint n'est plus blanchi */
  const O=[],PT=[];el._lt=new Set();XR.slice(0,160).forEach(q=>{const own=q.x.classList.contains('k225-lt')?q.x._hc:null;if(PT.length&&rSub([q.r],PT).reduce((a,z)=>a+(z[2]-z[0])*(z[3]-z[1]),0)<(q.r[2]-q.r[0])*(q.r[3]-q.r[1])*.12){el._lt.add(q.k);return;}
    const col=own||hlSeen(q.x,el);if(!col)return;const o=litLine(cv,q.r,col);if(o){O.push(o);PT.push(q.r);el._lt.add(q.k);}});
  O.push(...(PT.length?rSub(R,PT).filter(q=>q[2]-q[0]>.004&&q[3]-q[1]>.003):R).slice(0,160).map(r=>whiten(cv,r,IM)).filter(Boolean));el._solN=O.length;lt();
  if(!O.length){if(lay)lay.remove();return;}
  if(!lay){lay=D.createElement('div');lay.className='k142-sol';}
  lay.replaceChildren(...O);if(lay.previousElementSibling!==cv)cv.after(lay);
}
function solidSoon(el){if(!el)return;clearTimeout(SOLT.get(el));SOLT.set(el,setTimeout(()=>{if(!el.querySelector(SOLS)&&!el.querySelector('.k142-sol'))return;window.kcSm.calm(el,async()=>{if(!el.isConnected||!(el.dataset.r||el.dataset.done))return;try{const im=el.dataset.p?await pageImgs(el.dataset.doc||'study',+el.dataset.p).catch(()=>[]):[];solid(el,im);}catch(e){console.warn('[v142] tableau',e);}});},50));}   /* v160 : attend que la page ne bouge plus */
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>solidSoon(e.target)));
window.kcHlCut=hlCut;
/* ═════ v209 (26 déc. 2026) : surlignage « caché » ou « enlevé » = il ne reste RIEN, même s'il est dessiné dans le PDF ═════
   Un PDF contient deux sortes de surlignages : les annotations (calque .k140-an) et ceux « imprimés » (Word, PowerPoint, PDF exporté) : une bande de couleur peinte
   sous ou sur les mots. ownFills les trouve dans les dessins de la page ; natPaint pose dessus la même zone, lettres gardées, fond remis comme autour (.k209-nh).
   · bouton « Cacher les surlignages » ou réponse affichée dans le QCM → tous ;
   · « Enlever le surlignage » → objet {t:'nh',p,rects} dans les modifications du PDF (annulable, partagé et exporté comme les autres). */
const NF=new Map();
function ownFills(doc,p,ann){
  const V=VV(),pdf=V&&V.pdf&&V.pdf[doc];if(!pdf)return Promise.resolve([]);const k=tkeyOf(V,doc,p)+(ann?'a':'');if(NF.has(k))return NF.get(k);
  const j=(async()=>{
    const page=await pdf.getPage(p),vp=page.getViewport({scale:1}),[ol,T,R]=await Promise.all([page.getOperatorList({annotationMode:ann?1:0}),pageText(doc,p),pageRules(page,vp)]);if(!T||!T.words.length)return [];
    const O=pdfjsLib.OPS,U=pdfjsLib.Util,W=vp.width,H=vp.height,st=[],out=[];let g={m:vp.transform.slice(),f:[0,0,0],s:[0,0,0],lw:1,ca:1,CA:1},P=[],cv=false;
    const push=()=>st.push(Object.assign({},g)),pop=()=>{const z=st.pop();if(z)g=z;},vif=(c,a)=>Math.max(...c)-Math.min(...c)>=40&&(a<.85||Math.max(...c)>=212&&lumi(c)>84);   /* un surligneur est vif (ou transparent) : un vert foncé de tableau n'en est pas un */
    const FILL=[O.fill,O.eoFill,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke],STRK=[O.stroke,O.closeStroke];
    const put=(L,c,pad)=>{const q=L.map(a=>U.applyTransform(a,g.m)),X=q.map(a=>a[0]),Y=q.map(a=>a[1]);const z=[(Math.min(...X)-pad)/W,(Math.min(...Y)-pad)/H,(Math.max(...X)+pad)/W,(Math.max(...Y)+pad)/H];z.cv=cv;out.push(z);};
    ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
      if(fn===O.save)push();else if(fn===O.restore)pop();else if(fn===O.transform)g.m=U.transform(g.m,a);
      else if(fn===O.paintFormXObjectBegin){push();if(a&&Array.isArray(a[0])&&a[0].length===6)g.m=U.transform(g.m,a[0]);}else if(fn===O.paintFormXObjectEnd)pop();
      else if(fn===O.setFillRGBColor)g.f=[+a[0],+a[1],+a[2]];else if(fn===O.setStrokeRGBColor)g.s=[+a[0],+a[1],+a[2]];else if(fn===O.setFillColorN)g.f=[0,0,0];else if(fn===O.setLineWidth)g.lw=a[0];
      else if(fn===O.setGState)(a[0]||[]).forEach(z=>{if(z[0]==='ca')g.ca=z[1];else if(z[0]==='CA')g.CA=z[1];else if(z[0]==='BM'&&/multiply|darken/i.test(String(z[1])))g.ca=g.CA=.5;});
      else if(fn===O.constructPath&&a&&Array.isArray(a[0])){const c=a[1];let k=0,L=[];
        a[0].forEach(o=>{if(o===O.rectangle){const [x,y,w,h]=[c[k],c[k+1],c[k+2],c[k+3]];k+=4;P.push([[x,y],[x+w,y+h],[x+w,y],[x,y+h]]);}
          else if(o===O.moveTo){if(L.length>1)P.push(L);L=[[c[k],c[k+1]]];k+=2;}else if(o===O.lineTo){L.push([c[k],c[k+1]]);k+=2;}
          else if(o!==O.closePath){cv=true;const n=o===O.curveTo?6:4;for(let z=0;z<n;z+=2)L.push([c[k+z],c[k+z+1]]);k+=n;}});if(L.length>1)P.push(L);}
      else if(FILL.includes(fn)){if(vif(g.f,g.ca))P.forEach(L=>put(L,g.f,0));P=[];cv=false;}
      else if(STRK.includes(fn)){const w=g.lw*Math.hypot(g.m[0],g.m[1]);if(vif(g.s,g.CA)&&w>=5&&w<=42)P.forEach(L=>put(L,g.s,w/2));P=[];cv=false;}
      else if(fn===O.endPath){P=[];cv=false;}});
    /* un surlignage = une bande de la hauteur d'une ligne, collée aux mots. Une case de tableau, un bandeau ou une forme colorée n'en est pas un. */
    const seen=new Set();
    return out.map(r=>Object.assign(r.map(v=>clamp(v,0,1)),{cv:r.cv})).filter(r=>{
      const h=(r[3]-r[1])*H,w=(r[2]-r[0])*W;if(h<5||h>60||w<4)return false;const key=r.map(v=>v.toFixed(3)).join();if(seen.has(key))return false;
      const ws=T.words.filter(q=>{const cx=(q.x0+q.x1)/2,cy=(q.y0+q.y1)/2;return cy>r[1]&&cy<r[3]&&(cx>r[0]&&cx<r[2]||Math.min(q.x1,r[2])-Math.max(q.x0,r[0])>(r[2]-r[0])*.6);});if(!ws.length)return false;
      const fs=Math.max(...ws.map(q=>q.h))*H,x0=Math.min(...ws.map(q=>q.x0)),x1=Math.max(...ws.map(q=>q.x1)),y0=Math.min(...ws.map(q=>(q.y0+q.y1)/2)),y1=Math.max(...ws.map(q=>(q.y0+q.y1)/2));
      if(h>fs*1.85||(y1-y0)*H>fs*.6)return false;
      const pl=Math.max(0,(x0-r[0])*W),pr=Math.max(0,(r[2]-x1)*W);if(pl>fs*.95||pr>fs*.95||pl+pr>fs*1.3)return false;   /* une case de tableau dépasse des mots, un surligneur les suit */
      if(r.cv&&w<h*1.7&&ws.some(q=>q.x0<r[0]-.003||q.x1>r[2]+.003))return false;   /* pastille ronde d'un schéma */
      const side=x=>R.v.some(l=>l[3]&&Math.abs(l[0]-x)*W<2.5&&l[1]*H<=r[1]*H+2&&l[2]*H>=r[3]*H-2);if(side(r[0])&&side(r[2]))return false;
      seen.add(key);return true;});
  })().catch(e=>{console.warn('[v209] surlignages du PDF',e);return [];});
  NF.set(k,j);if(NF.size>240)NF.delete(NF.keys().next().value);return j;
}
const nhOf=(doc,p)=>edList(doc).filter(o=>o.t==='nh'&&o.p===p).flatMap(o=>o.rects);
const rAnd=(a,b)=>{const r=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return r[2]-r[0]>.0012&&r[3]-r[1]>.0012?r:null;};
/* le morceau de page sans la couleur du surligneur : fond = couleur autour (page ou case colorée → elle reste), lettres gardées avec leur couleur */
function noHl(cv,r){
  const W=cv.width,H=cv.height,x=cv.getContext('2d'),X0=Math.round(r[0]*W),X1=Math.round(r[2]*W),Y0=Math.round(r[1]*H),Y1=Math.round(r[3]*H),d=Math.max(3,Math.round((Y1-Y0)*.12)),S=[];
  if(X1-X0<4||Y1-Y0<4)return null;
  /* fond : on regarde les quatre côtés (première colonne d'un tableau : blanc à gauche, coloré ailleurs) ; un autre surligneur à côté ne compte pas */
  const side=(a,b,w,h)=>{a=clamp(a,0,W-1);b=clamp(b,0,H-1);w=Math.min(w,W-a);h=Math.min(h,H-b);if(w<1||h<1)return;const q=x.getImageData(a,b,w,h).data,px=[];for(let i=0;i<q.length;i+=4*Math.max(1,Math.round(w*h/140)))px.push([q[i],q[i+1],q[i+2]]);const c=modeColor(px);if((c.share||0)>=.3&&Math.max(...c)-Math.min(...c)<=64&&lumi(c)>110)S.push(c);};
  const e=Math.max(1,Math.round((Y1-Y0)*.05)),ax=clamp(X0-e,0,W-1),ay=clamp(Y0-e,0,H-1),w=Math.min(W,X1+e)-ax,h=Math.min(H,Y1+e)-ay;if(w*h>4e6)return null;let im;
  try{side(X0-d-2,Y0,d,Y1-Y0);side(X1+2,Y0,d,Y1-Y0);side(X0,Y0-d-1,X1-X0,d);side(X0,Y1+1,X1-X0,d);im=x.getImageData(ax,ay,w,h);}catch(_){return null;}
  let bg=null,bn=0;S.forEach(q=>{const n=S.filter(t=>dst(t,q)<24).length+(Math.min(...q)<=240?.5:0);if(n>bn){bn=n;bg=q;}});if(!bg||Math.min(bg[0],bg[1],bg[2])>240)bg=[255,255,255];
  /* la ou les couleurs du surligneur, par tranches (deux couleurs qui se suivent ou se recouvrent) */
  const A=im.data,st=Math.max(4,Math.round(h*.3)),sy=Math.max(1,Math.floor(h/24)),C=[],my=Math.round(h*.12),N0=Math.ceil(w/st);
  for(let k=0;k<N0;k++){const px=[];for(let q=Math.max(0,(k-1)*st);q<Math.min(w,(k+2)*st);q+=2)for(let y=my;y<h-my;y+=sy){const i=(y*w+q)*4,c=[A[i],A[i+1],A[i+2]],M=Math.max(...c);if(M>95&&dst(c,bg)>=22&&M-Math.min(...c)>=16)px.push(c);}
    /* la couleur du surligneur est la plus claire : les lettres (même rouges) et les dessins dessous sont plus foncés */
    const L=px.map(lumi).sort((a,b)=>a-b),top=L[Math.floor(L.length*.95)]||0,p2=px.filter(c=>lumi(c)>=top*.84);
    const c=p2.length>5?modeColor(p2):null;C.push(c&&c.share>=.12&&lumi(c)>70?c:null);}
  if(!C.some(Boolean))return null;
  for(let k=0;k<N0;k++)if(!C[k])C[k]=C[k-1]||C.slice(k).find(Boolean);
  /* des lettres plus claires que la couleur = un bandeau ou une case (texte blanc), pas un surlignage */
  {let li=0,t=0;const mx=Math.round(h*.2);for(let y=mx;y<h-mx;y+=sy)for(let q=mx;q<w-mx;q+=2){const i=(y*w+q)*4,c=C[Math.floor(q/st)];t++;if(Math.min(A[i],A[i+1],A[i+2])>Math.min(...c)+Math.max(30,(255-Math.min(...c))*.55))li++;}if(t&&li/t>.09&&lumi(C[0])<205)return null;}
  /* un aplat clair et coloré (pas une lettre) = du surligneur, même au raccord de deux couleurs */
  const Z=new Uint8ClampedArray(A),sat=c=>Math.max(...c)-Math.min(...c),bs=sat(bg),like=(i,j)=>Math.abs(Z[i]-Z[j])+Math.abs(Z[i+1]-Z[j+1])+Math.abs(Z[i+2]-Z[j+2])<12,flat=(i,q,y,c)=>{
    const l=.299*Z[i]+.587*Z[i+1]+.114*Z[i+2];if(l<lumi(c)*.66||l<120||Math.max(Z[i],Z[i+1],Z[i+2])-Math.min(Z[i],Z[i+1],Z[i+2])<bs+14)return false;
    const a=q>1?-4:4,b=y>1?-w*4:w*4;return like(i,i+a)&&like(i,i+b)&&like(i,i+a+b)||q<w-2&&y<h-2&&like(i,i+4)&&like(i,i+w*4)&&like(i,i+w*4+4);};
  for(let y=0;y<h;y++)for(let q=0;q<w;q++){const i=(y*w+q)*4,c=C[Math.floor(q/st)];if(flat(i,q,y,c)){A[i]=bg[0];A[i+1]=bg[1];A[i+2]=bg[2];continue;}const m=c[0]>=c[1]&&c[0]>=c[2]?0:c[1]>=c[2]?1:2,v=A[i+m]/c[m];const R=[0,1,2].map(k=>Math.min(1,(c[k]<70?v:A[i+k]/c[k])*1.012)),u=[0,1,2].map(k=>c[k]/bg[k]),z=Math.max(...R);
    /* deux bandes qui se recouvrent : la couleur est là deux fois */
    if(z>.86&&Math.max(...u)-Math.min(...u)>.05&&[0,1,2].every(k=>Math.abs(R[k]-Math.min(1,u[k]))<.1))R[0]=R[1]=R[2]=1;
    for(let k=0;k<3;k++)A[i+k]=R[k]*bg[k];}
  /* filet d'un ou deux pixels laissé au bord de deux bandes */
  const lb=lumi(bg),tint=i=>{const l=.299*A[i]+.587*A[i+1]+.114*A[i+2];return l>lb*.62&&Math.max(A[i],A[i+1],A[i+2])-Math.min(A[i],A[i+1],A[i+2])>bs+5;},isB=i=>Math.abs(A[i]-bg[0])+Math.abs(A[i+1]-bg[1])+Math.abs(A[i+2]-bg[2])<14,K=[];
  for(let y=0;y<h;y++)for(let q=0;q<w;q++){const i=(y*w+q)*4;if(isB(i)||!tint(i))continue;
    const ok=(z,n,m)=>(z<n||isB(i-n*m))&&(z>=(m===4?w:h)-n||isB(i+n*m)),hz=q>1&&q<w-2&&tint(i-8)&&tint(i+8),vt=y>1&&y<h-2&&tint(i-w*8)&&tint(i+w*8);
    if(hz&&(ok(y,2,w*4)||ok(y,3,w*4))||vt&&(ok(q,2,4)||ok(q,3,4)))K.push(i);}
  K.forEach(i=>{A[i]=bg[0];A[i+1]=bg[1];A[i+2]=bg[2];});
  const o=D.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').putImageData(im,0,0);o.style.cssText=`left:${ax/W*100}%;top:${ay/H*100}%;width:${w/W*100}%;height:${h/H*100}%`;return o;
}
const natAll=el=>!!el.closest('.k96-hlhid,#kst.k202');
async function natPaint(el){
  if(!el||!el.isConnected||!el.dataset.p)return;const doc=el.dataset.doc||'study',p=+el.dataset.p,all=natAll(el),nh=nhOf(doc,p),cv0=el.querySelector('canvas:not(.k91-bdc)');let lay=el.querySelector('.k209-nh');
  const off=()=>{if(lay)lay.remove();el._nhK='';natBox(el,[]);};
  if(!all&&!nh.length||!cv0||!cv0.width||!(el.dataset.r||el.dataset.done)){off();return;}
  const F=await ownFills(doc,p),cv=el.querySelector('canvas:not(.k91-bdc)');if(!el.isConnected||!cv||!cv.width||cv!==cv0||all!==natAll(el))return;
  const R=all?F:F.flatMap(f=>nh.map(n=>rAnd(f,n)).filter(Boolean)),key=cv.width+'|'+R.map(r=>r.map(v=>v.toFixed(4)).join()).join(';');if(!R.length){off();return;}
  lay=el.querySelector('.k209-nh');if(el._nhK===key&&el._nhC===cv&&lay)return;el._nhK=key;el._nhC=cv;
  const O=R.slice(0,240).map(r=>noHl(cv,r)).filter(Boolean);if(!lay){lay=D.createElement('div');lay.className='k209-nh';}lay.replaceChildren(...O);if(lay.previousElementSibling!==cv)cv.after(lay);natBox(el,R);
}
/* cadre traduit posé sur un surlignage : son fond avait pris la couleur du surligneur */
function natBox(el,R){
  el.querySelectorAll('.k91-ts-b,.k91-tb-b').forEach(d=>{if(d._bg0!=null){d.style.background=d._bg0;d._bg0=null;}
    if(!R.length)return;const b=d.getBoundingClientRect(),q=el.getBoundingClientRect(),r=[(b.left-q.left)/q.width,(b.top-q.top)/q.height,(b.right-q.left)/q.width,(b.bottom-q.top)/q.height],m=R.map(x=>rAnd(x,r)).filter(Boolean).reduce((s,x)=>s+(x[2]-x[0])*(x[3]-x[1]),0);
    if(m>(r[2]-r[0])*(r[3]-r[1])*.45){d._bg0=d.style.background;d.style.background=getComputedStyle(D.body).getPropertyValue('--k209-paper')||'#fff';}});
  inkFix(el);
}
const NTT=new WeakMap(),natSoon=el=>{if(!el)return;clearTimeout(NTT.get(el));NTT.set(el,setTimeout(()=>natPaint(el).catch(e=>console.warn('[v209]',e)),30));};
/* tous les surlignages (QCM : #kst, lecteur : #ca-viewer) viennent d'être cachés ou montrés */
window.kcNatAll=()=>D.querySelectorAll(PGSEL).forEach(el=>{if(el.dataset.r||el.dataset.done){natSoon(el);solidSoon(el);}});
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>natSoon(e.target)));
/* surlignages DU PDF encore visibles qui touchent ces rectangles */
async function natIn(doc,p,rects){
  const el=pageEl(doc,p),F=(await ownFills(doc,p)).concat((el&&el._anh||[]).flatMap(a=>a.r)),nh=nhOf(doc,p);
  return F.filter(f=>rects.some(r=>{const q=rAnd(f,r);return q&&(q[2]-q[0])*(q[3]-q[1])>Math.min((f[2]-f[0])*(f[3]-f[1]),(r[2]-r[0])*(r[3]-r[1]))*.25;})&&rSub([f],nh).some(z=>(z[2]-z[0])*(z[3]-z[1])>(f[2]-f[0])*(f[3]-f[1])*.08));
}
/* les enlever : seulement la partie choisie (en entier si presque tout est choisi) */
async function natOff(doc,p,rects,push){
  const F=await natIn(doc,p,rects);if(!F.length)return 0;const R=[];
  F.forEach(f=>rects.forEach(r=>{const q=rAnd(f,r);if(!q)return;const a=q[0]-f[0]<(f[2]-f[0])*.12?f[0]-.001:q[0],b=f[2]-q[2]<(f[2]-f[0])*.12?f[2]+.001:q[2];R.push([a,f[1]-.001,b,f[3]+.001]);}));
  if(!R.length)return 0;if(push)edPush(doc);edList(doc).push({id:uid(),t:'nh',p,rects:R});edSave();edDrawPage(doc,p);return R.length;
}
/* surlignages faits dans le PDF lui-même : plus dessinés dans l'image, mais posés sur un calque à la même couleur que les miens */
const HLY='#ffe066';
window.kcAnn={
  async prep(pdf,page,on,hid){
    if(!on&&!hid||!pdfjsLib.AnnotationMode||pdfjsLib.AnnotationMode.ENABLE_STORAGE==null)return null;
    let A=[];try{A=await page.getAnnotations();}catch(e){return null;}
    /* v209 : surlignages cachés → aussi les soulignés, cadres et traits dessinés par-dessus le PDF (les textes tapés restent) */
    const MK=/^(Highlight|Underline|Squiggly|StrikeOut|Square|Circle|Ink|Line|Polygon|PolyLine)$/,has=A.some(a=>MK.test(a.subtype||''));
    if(has)A.forEach(a=>{if(MK.test(a.subtype||'')&&a.subtype!=='Highlight')try{pdf.annotationStorage.setValue(a.id,{hidden:!!hid});}catch(e){}});
    if(hid){A.forEach(a=>{if(a.subtype==='Highlight')try{pdf.annotationStorage.setValue(a.id,{hidden:true});}catch(e){}});return {list:[],mode:has?pdfjsLib.AnnotationMode.ENABLE_STORAGE:pdfjsLib.AnnotationMode.ENABLE};}
    const v=page.getViewport({scale:1}),out=[];
    A.forEach(a=>{if(a.subtype!=='Highlight')return;
      const Q=a.quadPoints&&a.quadPoints.length?(Array.isArray(a.quadPoints[0])||typeof a.quadPoints[0]==='object'?a.quadPoints.map(q=>Array.from(q).map(z=>[z.x,z.y])):[]):[];
      const B=Q.length?Q:(a.rect?[[[a.rect[0],a.rect[1]],[a.rect[2],a.rect[3]]]]:[]);if(!B.length)return;
      const r=B.map(q=>{const z=q.map(t=>v.convertToViewportPoint(t[0],t[1])),X=z.map(t=>t[0]/v.width),Y=z.map(t=>t[1]/v.height);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];}).filter(q=>q[2]-q[0]>.002&&q[3]-q[1]>.002);
      if(!r.length)return;
      const c=a.color?[...a.color]:[255,224,102],note=String((a.contentsObj&&a.contentsObj.str)||a.contents||'');
      const yel=c[0]>195&&c[1]>165&&c[2]<175;
      out.push({r,c:yel||/\bQ\s?\d+/.test(note)?HLY:'#'+c.map(z=>Math.round(z).toString(16).padStart(2,'0')).join('')});
      try{pdf.annotationStorage.setValue(a.id,{hidden:true});}catch(e){}
    });
    return {list:out,mode:out.length||has?pdfjsLib.AnnotationMode.ENABLE_STORAGE:pdfjsLib.AnnotationMode.ENABLE};
  },
  paint(el,P){
    let l=el.querySelector('.k140-an');el._anh=P&&P.list.length?P.list:null;
    if(!el._anh){if(l)l.remove();hlCut(el);return;}
    if(!l){l=D.createElement('div');l.className='k140-an';const cv=el.querySelector('canvas');cv.after(l);}
    const nh=nhOf(el.dataset.doc||'study',+el.dataset.p);el._anN=nh.length;   /* v209 : enlevés à la main */
    let seen=nh.slice();l.innerHTML=el._anh.map(a=>{const R=rSub(a.r,seen);seen=seen.concat(a.r);return R.map(r=>`<i style="${pos(r)};background:${a.c}"></i>`).join('');}).join('');
    hlCut(el);anSoon(el);
  }
};
/* ═════ v228 : phrase du PDF surlignée puis réécrite ═════
   Le cache blanc de l'ancien texte couvrait sa couleur : il n'en restait que des bouts (derrière la puce, en haut des lignes). La couleur est reposée sur le
   nouveau texte, à sa longueur (calque .k228-ae, au-dessus des textes) ; phrase déplacée ou qui a déjà sa propre couleur : plus aucun reste. */
const ANT=new WeakMap();
function anSoon(el){if(!el||!(el._anh||el.querySelector('.k228-ae')))return;cancelAnimationFrame(ANT.get(el)||0);ANT.set(el,requestAnimationFrame(()=>{try{anEd(el);}catch(e){console.warn('[v228] surlignage réécrit',e);}}));}
function anEd(el){
  if(!el.isConnected)return;const a1=el.querySelector('.k140-an:not(.k228-ae)');let l2=el.querySelector('.k228-ae');
  const L=el._anh&&a1?edList(el.dataset.doc||'study').filter(o=>o.p===+el.dataset.p&&(o.t==='wo'||o.t==='tx')):[],G=L.filter(o=>o.t==='tx'&&o.g&&(o.text||'').trim()).map(t=>({t,wo:L.filter(o=>o.t==='wo'&&o.g===t.g).flatMap(o=>o.rects)})).filter(g=>g.wo.length);
  if(!G.length){if(a1&&a1._cut){a1._cut=0;[...a1.children].forEach(i=>{i.style.display='';});}if(l2){l2.remove();hlCut(el);}return;}
  /* lectures */
  const P=el.getBoundingClientRect(),out=[],off=new Set();
  G.forEach(({t,wo})=>{
    const inW=r=>{const c=(r[1]+r[3])/2,w=wo.filter(q=>c>=q[1]&&c<=q[3]).reduce((s,q)=>s+Math.max(0,Math.min(r[2],q[2])-Math.max(r[0],q[0])),0);return w/(r[2]-r[0])>.5;};
    const H=[];el._anh.forEach(a=>{const R=a.r.filter(inW);if(R.length)H.push({c:a.c,R});});if(!H.length)return;
    H.forEach(h=>h.R.forEach(r=>off.add(r)));
    const x0=Math.min(...wo.map(r=>r[0])),y0=Math.min(...wo.map(r=>r[1])),q=t.o0||[x0+.002,y0+.0015];if(Math.abs(t.x-q[0])>.006||Math.abs(t.y-q[1])>.006||(t.rich||[]).some(r=>r.h))return;
    const d=el.querySelector(`.k91-ed .k91-tx[data-id="${CSS.escape(t.id)}"]`),ln=[];
    if(d){const g=D.createRange();g.selectNodeContents(d);[...g.getClientRects()].forEach(r=>{if(r.width<1)return;const z=[(r.left-P.left)/P.width,(r.top-P.top)/P.height,(r.right-P.left)/P.width,(r.bottom-P.top)/P.height],k=ln.find(k=>Math.min(k[3],z[3])-Math.max(k[1],z[1])>(z[3]-z[1])*.5);if(k){k[0]=Math.min(k[0],z[0]);k[2]=Math.max(k[2],z[2]);}else ln.push(z);});ln.sort((a,b)=>a[1]-b[1]);}
    const W=wo.reduce((s,r)=>s+r[2]-r[0],0);
    H.forEach(h=>{if(!ln.length||h.R.reduce((s,r)=>s+r[2]-r[0],0)<W*.85){h.R.forEach(r=>out.push([r,h.c]));return;}   /* une partie seulement était colorée : elle garde sa place */
      const F=h.R.reduce((a,b)=>b[1]<a[1]?b:a),hh=F[3]-F[1],up=ln[0][1]-F[1];ln.forEach((k,n)=>{const y=n?k[1]-up:F[1];out.push([[n?k[0]:Math.min(F[0],k[0]),y,k[2],y+hh],h.c]);});});
  });
  /* écritures */
  a1._cut=off.size;const bad=[...off].map(r=>[r[0]-.0006,r[1]-.0006,r[2]+.0006,r[3]+.0006]);[...a1.children].forEach(i=>{const r=stR(i),n=bad.some(b=>r[0]>=b[0]&&r[1]>=b[1]&&r[2]<=b[2]&&r[3]<=b[3])?'none':'';if(i.style.display!==n)i.style.display=n;});
  const h=out.map(([r,c])=>`<i style="${pos(r)};background:${c}"></i>`).join('');
  if(!h){if(l2)l2.remove();}else{if(!l2){l2=D.createElement('div');l2.className='k140-an k228-ae';const e=el.querySelector('.k91-ed');if(e)e.after(l2);else el.appendChild(l2);}if(l2._h!==h){l2._h=h;l2.innerHTML=h;}}
  hlCut(el);
}
/* mélange d'une couleur de surligneur avec le blanc = ce qu'on voit à l'écran */
function ehMix(v){const m=String(v).match(/([\d.]+)\D+([\d.]+)\D+([\d.]+)\D+([\d.]+)/);if(!m)return v;const o=Math.min(1,+m[4]*1.8);return '#'+[1,2,3].map(i=>Math.round(255-(255-+m[i])*o).toString(16).padStart(2,'0')).join('');}
/* v140 : vrai gras. La page est redessinée une fois en épaississant le contour des lettres (tracé net, vraie couleur du texte),
   puis seuls les mots choisis sont recopiés. Avant : la même image décalée plusieurs fois → lettres floues et grises. */
async function boldPage(el,w,h){
  const V=VV(),doc=el.dataset.doc,pdf=V&&V.pdf[doc];if(!pdf)return null;
  const key=w+'x'+h;if(el._bd&&el._bd.key===key&&el._bd.pdf===pdf)return el._bd.p;
  const p=boldRender(pdf,+el.dataset.p,w,h);el._bd={key,pdf,p};return p;
}
function boldRender(pdf,pn,w,h){
  return (async()=>{
    const page=await pdf.getPage(pn),vp=page.getViewport({scale:w/page.getViewport({scale:1}).width});let n=0;
    const fat=x=>{if(x._fat)return x;x._fat=1;const f=x.fillText;
      x.fillText=function(t,a,b,m){f.apply(this,arguments);const z=parseFloat((String(this.font).match(/([\d.]+)px/)||[])[1])||0;if(!z)return;n++;
        const lw=this.lineWidth,ss=this.strokeStyle,lj=this.lineJoin,ld=this.getLineDash();this.lineWidth=z*(/\b(bold|[789]00)\b/.test(this.font)?.04:.066);this.strokeStyle=this.fillStyle;this.lineJoin='round';this.setLineDash([]);
        this.strokeText(t,a,b);this.lineWidth=lw;this.strokeStyle=ss;this.lineJoin=lj;this.setLineDash(ld);};return x;};
    const mk=(a,b)=>{const c=D.createElement('canvas');c.width=Math.max(1,a);c.height=Math.max(1,b);fat(c.getContext('2d'));return c;};
    const c=mk(w,h);
    await page.render({canvasContext:c.getContext('2d'),viewport:vp,annotationMode:(pdfjsLib.AnnotationMode||{}).DISABLE||0,
      canvasFactory:{create(a,b){const q=mk(a,b);return {canvas:q,context:q.getContext('2d')};},reset(o,a,b){o.canvas.width=a;o.canvas.height=b;},destroy(o){o.canvas.width=0;o.canvas.height=0;o.canvas=null;o.context=null;}}}).promise;
    return n?c:null;
  })().catch(e=>{console.warn('[v140] gras',e);return null;});
}
/* gras : les lettres de la page sont redessinées un peu décalées (elles s'épaississent), sur un calque « darken » posé juste au-dessus de la page
   (v93 : SOUS les traductions → plus de texte en double quand un passage en gras est traduit) */
function boldPaint(el,L){
  let c=el.querySelector('.k91-bdc');
  if(!L.length){if(c)c.remove();el._bd=null;el._bdq=0;return;}
  const base=el.querySelector('canvas:not(.k91-bdc)');if(!base||!base.width)return;
  const sig=base.width+':'+L.map(o=>o.id+o.rects.map(r=>r.map(v=>v.toFixed(4)).join()).join(';')).join('|');
  if(c&&c._sig===sig&&c.classList.contains('net')&&c.isConnected)return;   /* déjà net : rien à refaire */
  const q=el._bdq=(el._bdq||0)+1;
  boldPage(el,base.width,base.height).then(b=>{if(!b||el._bdq!==q||!c.isConnected||c.width!==b.width)return;
    const g=c.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);
    L.forEach(o=>o.rects.forEach(r=>{const x0=Math.max(0,Math.floor(r[0]*b.width-1)),y0=Math.max(0,Math.floor(r[1]*b.height)),w=Math.min(b.width-x0,Math.ceil((r[2]-r[0])*b.width+2)),h=Math.min(b.height-y0,Math.ceil((r[3]-r[1])*b.height));if(w>1&&h>1)g.drawImage(b,x0,y0,w,h,x0,y0,w,h);}));
    c._sig=sig;c.classList.add('net');});
  if(!c){c=D.createElement('canvas');c.className='k91-bdc';}c.classList.remove('net');
  if(c.previousElementSibling!==base)base.after(c);
  c.width=base.width;c.height=base.height;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  x.globalCompositeOperation='darken';
  L.forEach(o=>o.rects.forEach(r=>{const sx=Math.max(0,r[0]*base.width),sy=Math.max(0,r[1]*base.height),sw=Math.min(base.width-sx,(r[2]-r[0])*base.width),sh=Math.min(base.height-sy,(r[3]-r[1])*base.height);if(sw<1||sh<1)return;
    const k=Math.max(.8,sh*.05);
    [[-.5,0],[-.25,0],[.25,0],[.5,0],[-.25,-.15],[.25,.15]].forEach(([dx,dy])=>x.drawImage(base,sx,sy,sw,sh,sx+dx*k,sy+dy*k,sw,sh));}));
}
/* agrandir une zone (image, schéma) : redessinée en haute définition, posée à côté en plus grand */
async function zoomZone(el,r){
  const V=VV();if(!V)return;
  const doc=el.dataset.doc,p=+el.dataset.p,pdf=V.pdf[doc];if(!pdf)return;
  try{
    const page=await pdf.getPage(p),v1=page.getViewport({scale:1}),scale=Math.min(4,2600/v1.width);
    const vp=page.getViewport({scale}),cv=D.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    const sx=r[0]*cv.width,sy=r[1]*cv.height,sw=Math.max(4,(r[2]-r[0])*cv.width),sh=Math.max(4,(r[3]-r[1])*cv.height);
    const out=D.createElement('canvas');out.width=Math.round(sw);out.height=Math.round(sh);out.getContext('2d').drawImage(cv,sx,sy,sw,sh,0,0,sw,sh);
    const src=out.toDataURL('image/jpeg',.9);
    const k=Math.min(1.7,.94/(r[2]-r[0]));const w=(r[2]-r[0])*k,h=(r[3]-r[1])*k;
    const x=clamp(r[0]-(w-(r[2]-r[0]))/2,.02,.98-w),y=clamp(r[1],.01,.99-h);
    const o=edAdd(doc,{t:'img',p,x,y,w,h,src,zoom:1});edSelect(doc,o.id);
    etoast('Zone agrandie : glisse-la, coins = taille, Suppr = l’enlever',true);
  }catch(e){console.warn('[v91] zoom',e);}
}
/* images : fichier, coller, glisser-déposer */
function readImg(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(file);});}
async function shrink(src){
  return new Promise(res=>{const im=new Image();im.onload=()=>{const M=1800,k=Math.min(1,M/Math.max(im.width,im.height));
    if(k===1&&src.length<900000){res({src,w:im.width,h:im.height});return;}
    const c=D.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    res({src:c.toDataURL(/png/.test(src.slice(0,30))&&src.length<1500000?'image/png':'image/jpeg',.88),w:c.width,h:c.height});};im.onerror=()=>res(null);im.src=src;});
}
async function addImage(src,el,fx,fy){
  const V=VV();if(!V)return;
  el=el||curPage();if(!el)return;
  const im=await shrink(src);if(!im)return;
  const pw=el.clientWidth,ph=el.clientHeight;let w=Math.min(.5,im.w/pw),h=w*pw*im.h/im.w/ph;if(h>.6){h=.6;w=h*ph*im.w/im.h/pw;}
  const x=clamp((fx!=null?fx:.5)-w/2,.01,.99-w),y=clamp((fy!=null?fy:.3)-h/2,.01,.99-h);
  const o=edAdd(el.dataset.doc,{t:'img',p:+el.dataset.p,x,y,w,h,src:im.src});edSelect(el.dataset.doc,o.id);
  etoast('Image ajoutée : glisse-la où tu veux, coins = taille',true);
}
function curPage(){
  const V=VV();if(!V)return null;
  if(V===SV){const S=$('kst-sc');if(!S)return null;const y=S.getBoundingClientRect().top+S.clientHeight/2;for(const el of S.querySelectorAll('.kst-pg')){const r=el.getBoundingClientRect();if(r.bottom>y)return el;}return null;}
  const a=API(),doc=a.isSplit()?(V.focusDoc||'course'):V.doc;const S=a.sc(doc);if(!S)return null;
  const y=S.getBoundingClientRect().top+S.clientHeight/2;
  for(const el of S.querySelectorAll('.ca-page')){const r=el.getBoundingClientRect();if(r.bottom>y)return el;}return null;
}
function pickImage(el,fx,fy){const i=D.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files&&i.files[0];if(f)addImage(await readImg(f),el,fx,fy);};i.click();}
/* nouveau texte / nouvelle note : même police, même couleur que la dernière fois */
function newText(el,x,y){
  const S=ED.tx;if(S.ff==='hand'||S.ff==='mono')handFont();
  const o=edAdd(el.dataset.doc,{t:'tx',p:+el.dataset.p,x:clamp(x,.005,.93),y:clamp(y-S.fs*.7,0,.97),w:.02,h:S.fs*1.3,text:'',fs:S.fs,color:S.color,bold:!!S.bold,bg:S.bg||null,ff:S.ff});
  ED.selId=o.id;ED.obPush=o.id;edDraw(el);setTimeout(()=>{txEdit(el,o);obarShow();},20);return o;
}
function newNote(el,x,y){
  const o=edAdd(el.dataset.doc,{t:'note',p:+el.dataset.p,x:clamp(x,.01,.97),y:clamp(y,.01,.98),text:'',c:ED.nc});
  ED.selId=o.id;ED.obPush=o.id;edDraw(el);setTimeout(()=>{noteEdit(el,o);obarShow();},20);return o;
}

/* ═════ v96 : modifier ce qui est DÉJÀ dans le document ═════
   Texte : un clic sur un paragraphe → le texte du PDF est caché (fond de la même couleur) et recopié au même endroit, même police, mêmes couleurs, prêt à être corrigé.
   Photo : un clic → elle se détache de la page (déplacer, agrandir, supprimer). « g » relie le cache et ce qui le remplace. */
const richHtml=R=>R.map(x=>{let c='';if(x.c)c+=`color:${x.c};`;if(x.b!=null)c+=`font-weight:${x.b?700:400};`;if(x.i)c+='font-style:italic;';if(x.u||x.s){const dc=[x.u,x.s].find(v=>typeof v==='string');c+=`text-decoration:${x.u?'underline ':''}${x.s?'line-through':''};text-decoration-thickness:.09em;text-underline-offset:.16em;${dc?`text-decoration-color:${dc};`:''}`;}if(x.h)c+=`background:${x.h};border-radius:3px;-webkit-box-decoration-break:clone;box-decoration-break:clone;`;return `<span data-r="${esc(JSON.stringify({c:x.c,b:x.b,i:x.i,u:x.u,s:x.s,h:x.h,hc:x.hc}))}" style="${c}">${esc(x.t).replace(/\n/g,'<br>')}</span>`;}).join('');
function richRead(d){const out=[];let st={};
  const add=(t,s)=>{const z=out[out.length-1],k=JSON.stringify(s);if(z&&z.k===k)z.t+=t;else out.push({k,t,s});};
  (function walk(n,s){n.childNodes.forEach((c,i)=>{if(c.nodeType===1&&c.classList&&c.classList.contains('k91-h'))return;   /* v140 : les poignées (Déplacer…) ne sont pas du texte */
    if(c.nodeType===3){const t=c.data.replace(/\u200b/g,'');if(t)add(t.replace(/\u00a0/g,' '),s);}else if(c.nodeName==='BR'){if(c.nextSibling||c.parentNode!==d)add('\n',s);}else if(c.nodeType===1){let z=s;if(c.dataset&&c.dataset.r)try{z=JSON.parse(c.dataset.r);}catch(e){}if(/^(DIV|P)$/.test(c.nodeName)&&out.length)add('\n',z);walk(c,z);}});})(d,st);
  return out.map(x=>Object.assign({t:x.t},x.s));}
async function ctBlocks(el){const T=await pageText(el.dataset.doc,+el.dataset.p);if(!T)return null;const cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width)return null;return {T,X:pxData(cv)};}
/* v101 : tout ce qu'on peut modifier dans une page — un cadre par texte, un cadre par photo (les mêmes pour l'affichage, le survol et le clic) */
async function ctList(el){
  const doc=el.dataset.doc,p=+el.dataset.p,cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width)return [];
  const wo=edList(doc).filter(o=>o.p===p&&o.t==='wo').concat(aqCov(doc,p)),key=cv.width+':'+wo.map(o=>o.id).join(','),pdf=VV().pdf[doc];
  if(el._ct&&el._ct.key===key&&el._ct.pdf===pdf)return el._ct.L;
  const B=await ctBlocks(el);if(!B)return [];
  const L=splitBlocks(B.T,B.X).map(k=>({t:'tx',x0:Math.min(...k.lines.map(l=>l.x0)),y0:Math.min(...k.lines.map(l=>l.y0)),x1:Math.max(...k.lines.map(l=>l.x1)),y1:Math.max(...k.lines.map(l=>l.y1)),lines:k.lines})).filter(k=>!k.lines.some(l=>l.w.some(w=>wo.some(o=>hitW(o,w)))));
  const seen=[];(await pageImgs(doc,p)).forEach(r=>{const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2;if(wo.some(o=>o.rects.some(q=>inR(q,cx,cy)&&(q[2]-q[0])>=(r[2]-r[0])*.9))||seen.some(q=>q.every((v,i)=>Math.abs(v-r[i])<.004)))return;seen.push(r);L.push({t:'im',x0:r[0],y0:r[1],x1:r[2],y1:r[3],r});});
  el._ct={key,pdf,L};return L;
}
/* v166 : le texte dont une ligne est juste sous la souris (avant : le plus petit cadre des environs → souvent le paragraphe voisin) */
const ctHit=(L,x,y,t)=>{const px=t==='tx'?.005:0,py=t==='tx'?.0025:0,/* v167 : exactement le cadre dessiné (ctBox) */C=L.filter(k=>k.t===t&&x>=k.x0-px&&x<=k.x1+px&&y>=k.y0-py&&y<=k.y1+py);
  const ar=k=>(k.x1-k.x0)*(k.y1-k.y0);if(t!=='tx')return C.sort((a,b)=>ar(a)-ar(b))[0]||null;
  const gap=k=>Math.min(...k.lines.map(l=>{const dx=x<l.x0?l.x0-x:x>l.x1?x-l.x1:0,dy=y<l.y0?l.y0-y:y>l.y1?y-l.y1:0;return dx*.6+dy+Math.abs(y-(l.y0+l.y1)/2)*.001;}));
  return C.map(k=>[gap(k),k]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])[0]||null;};
const ctBox=k=>k.t==='tx'?[k.x0-.005,k.y0-.0025,k.x1+.005,k.y1+.0025]:k.r;
const ctOn=()=>ED.on&&ED.tool==='ct';
async function ctFr(el){
  let l=el.querySelector('.k101-fl');
  if(!ctOn()||!(el.dataset.r||el.dataset.done)){if(l)l.remove();return;}
  const L=await ctList(el);if(!ctOn()||!el.isConnected)return;
  l=el.querySelector('.k101-fl');if(!l){l=D.createElement('div');l.className='k101-fl';const e=el.querySelector('.k91-ed');if(e)e.before(l);else el.appendChild(l);}
  l.innerHTML=L.map((k,i)=>`<i class="${k.t}" style="${pos(ctBox(k))};--i:${Math.min(i,24)}"></i>`).join('');
}
function ctFrames(){if(WMK)WMK.style.display='none';if(!ctOn())D.querySelectorAll('.k101-fl').forEach(x=>x.remove());const v=HOST();if(v)v.querySelectorAll('.ca-page,.kst-pg').forEach(el=>{if(ctOn()||el.querySelector('.k101-fl'))ctFr(el);});}
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>{if(ctOn())ctFr(e.target);}));
/* v174 : un texte repris du PDF garde son nombre de lignes (avant : le dernier mot pouvait passer à la ligne) : le cadre s'élargit s'il y a la place, sinon les lettres se resserrent d'un cheveu */
function txTight(el,o,nl){
  const go=()=>{const d=el.isConnected&&el.querySelector(`.k91-tx[data-id="${o.id}"]`);if(!d||!edList(el.dataset.doc).includes(o)||ED.editId===o.id&&o.text!==o._t0)return;
    const PW=el.clientWidth,PH=el.clientHeight,rows=()=>{const Y=[];txToks(d).flatMap(k=>k.R).forEach(r=>{const m=(r.top+r.bottom)/2;if(!Y.some(y=>Math.abs(y-m)<r.height*.6))Y.push(m);});return Y.length;};let ch=false;
    if(nl===1&&rows()>1){const s=d.style,w0=s.width,ws=s.whiteSpace;s.width='max-content';s.whiteSpace='pre';const w=d.offsetWidth/PW+.004;s.whiteSpace=ws;s.width=w0;const mx=.985-o.x;o.w=Math.min(w,Math.max(o.w,mx));s.width=o.w*100+'%';ch=true;}
    for(let i=0;i<8&&rows()>nl;i++){o.fs*=.988;d.style.fontSize=(o.fs*PH).toFixed(2)+'px';ch=true;}
    if(ch){edSave();obarPlace();}};
  go();const f=o.fam&&fontReady(o.fam);if(f&&!f.ok)f.p.then(go);
}
/* v235 : le texte repris se pose exactement sur la ligne d'origine (chaque police a sa propre hauteur) */
function txBase(el,o){const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`),b=o.bl0;delete o.bl0;if(!d||b==null||!el.clientHeight)return;const s=D.createElement('span');s.style.cssText='display:inline-block;width:0;height:0';d.insertBefore(s,d.firstChild);const y=(s.getBoundingClientRect().bottom-el.getBoundingClientRect().top)/el.getBoundingClientRect().height;s.remove();
  const k=b-y;if(Math.abs(k)>.00005&&Math.abs(k)<.02){o.y+=k;if(o.o0)o.o0[1]+=k;d.style.top=o.y*100+'%';edSave();}}
const TSBK=new Map();   /* v174 : traduction à remettre si rien n'a été changé */
/* un paragraphe du PDF → ses morceaux (gras, couleurs, surlignages) et la couleur de base ; trd = sa traduction affichée */
function ctRich(g,trd){
  const hex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
  let base=hex(g.ink.every(v=>v<26)?[0,0,0]:g.ink);const PT=trd?trd.map(x=>({t:x.t,st:(g.runs[Math.max(0,x.i)]||g.runs[0]).st})).filter(x=>x.t):null,rich=(PT||g.runs).map((r,i)=>{const st=r.st,o={t:((i&&!PT?' ':'')+r.t).replace(NLR,'\n'),b:!!(st.b||st.eb)};if(st.fg&&(!isDark(st.fg)||(st.bg&&lumi(st.bg)<110)))o.c=hex(st.fg);if(st.i)o.i=1;if(st.u)o.u=st.u;if(st.s)o.s=st.s;const h=hlOf(st,g.cover);if(h)o.h=hex(h);if(st.eh){o.h=ehMix(st.eh);o.hc=st.ec;}return o;});
  if(rich.length&&rich[0].c&&rich.every(r=>r.c===rich[0].c)){base=rich[0].c;rich.forEach(r=>delete r.c);}
  return {base,rich};
}
/* les surlignages posés sur ces mots passent dans le texte repris : ils quittent la page (all = mots repris, body = mots recopiés, R = leurs cadres) */
function ctMarks(doc,p,T,all,body,R){
  edList(doc).filter(m=>m.p===p&&['hl','ul','st','bd'].includes(m.t)&&m.rects&&body.some(w=>hitW(m,w))).forEach(m=>{const ar=q=>q.reduce((a,r)=>a+(r[2]-r[0])*(r[3]-r[1]),0),lf=m.zone?rSub(m.rects,R):null,keep=lf?(ar(lf)>ar(m.rects)*.5?lf:[]):lineRects(T,T.words.filter(w=>hitW(m,w)&&!all.includes(w)));if(keep.length)m.rects=keep;else m._del=1;});
  VV().P.ed[doc]=edList(doc).filter(m=>!m._del);
}
/* v225 : un cadre tracé sur plusieurs textes (touche Option / Alt, ou cadre à côté du texte) → UN SEUL texte à écrire, avec ses lignes, ses lettres A B C D, son gras et ses couleurs.
   Avant : le cadre devenait une photo. Une ligne à moitié dans le cadre est prise en entière. Un texte déjà modifié dans le cadre est repris aussi.
   false = pas (assez) de texte : photo, dessin, schéma → l'appelant en fait une image comme avant. force = Option : dès qu'il y a du texte et pas une photo dessous. */
async function ctJoin(el,r,force){
  const B=await ctBlocks(el);if(!B)return false;const {T,X}=B,doc=el.dataset.doc,p=+el.dataset.p,PG=edList(doc).filter(o=>o.p===p),wo=PG.filter(o=>o.t==='wo');
  const OLD=PG.filter(o=>{if(o.t!=='tx'||!o.text)return false;const b=txBox(doc,o),w=Math.min(r[2],b[2])-Math.max(r[0],b[0]),h=Math.min(r[3],b[3])-Math.max(r[1],b[1]);return w>0&&h>(b[3]-b[1])*.45&&(w>(b[2]-b[0])*.3||inR(r,o.x+Math.min(o.w,.3)/2,o.y+(o.h||.02)/2));});
  /* v232 : ce qui est surligné / souligné PAR-DESSUS un texte déjà modifié entre dans ce texte (avant : la couleur restait à l'ancienne place) */
  const ATT=[],OR=new Map(OLD.map(o=>{const c=JSON.parse(JSON.stringify(o)),d=el.querySelector(`.k91-tx[data-id="${o.id}"]`),pr=el.getBoundingClientRect();if(!c.rich||!c.rich.length)c.rich=[{t:c.text,b:!!c.bold}];
    if(d){const K=txToks(d);attList(doc,o).forEach(({m})=>{let a=null,b=0,hit=0;const RG=[];K.forEach(k=>{const on=k.R.some(q=>m.rects.some(z=>inR([z[0],z[1]-.004,z[2],z[3]+.004],((q.left+q.right)/2-pr.left)/pr.width,((q.top+q.bottom)/2-pr.top)/pr.height)));if(on){hit++;if(a==null)a=k.a;b=k.b;}else if(a!=null){RG.push([a,b]);a=null;}});if(a!=null)RG.push([a,b]);
      if(!hit)return;ATT.push(m);RG.forEach(g=>txFmt(c,null,P=>P.forEach(x=>{if(m.t==='hl'){x.hc=m.c;x.h=ehMix(hexA(m.c,m.o));}else x[m.t==='ul'?'u':'s']=m.c||'#d32f2f';}),g));});}
    return [o,c.rich];}));
  /* 1. les lignes prises, bloc par bloc */
  let L=[];(await ctList(el)).filter(k=>k.t==='tx').forEach((k,bi)=>k.lines.forEach(l=>{const free=l.w.filter(w=>!wo.some(o=>hitW(o,w))),inn=free.filter(w=>inZone(r,w.x0,w.y0,w.x1,w.y1));
    if(inn.length)L.push({l,bi,w:inn.length>=free.length*.45?free:inn,x1:Math.max(...k.lines.map(q=>q.x1)),x0:Math.min(...k.lines.map(q=>q.x0))});}));
  /* v232 : mots oubliés parce que leur paragraphe est déjà en partie modifié : la puce restée seule rejoint son texte, une ligne encore d'origine est prise aussi */
  const LB=new Map();{const got=new Set(L.flatMap(q=>q.w));T.lines.forEach((l,li)=>{const f=l.w.filter(w=>!got.has(w)&&!wo.some(o=>hitW(o,w))&&inZone(r,w.x0,w.y0,w.x1,w.y1));if(!f.length)return;const y=(l.y0+l.y1)/2;
    if(f.length===1&&!wkey(f[0].t)){const o=OLD.find(o=>f[0].x0<o.x+.02&&y>o.y-.004&&y<o.y+(o.lh||o.fs*1.3)+.004);if(o)LB.set(o,f[0]);return;}
    if(!f.some(w=>wkey(w.t)))return;const q={l,bi:'x'+li,w:f,x0:l.x0,x1:l.x1},i=L.findIndex(z=>z.l.y0>l.y0+.002);i<0?L.push(q):L.splice(i,0,q);});}
  const N=L.reduce((a,q)=>a+q.w.length,0);if(!N&&!OLD.length)return false;
  /* 2. photo ou dessin ? */
  const ar=q=>Math.max(0,q[2]-q[0])*Math.max(0,q[3]-q[1]),A=ar(r)||1,im=Math.max(0,...(await pageImgs(doc,p)).map(q=>ar([Math.max(q[0],r[0]),Math.max(q[1],r[1]),Math.min(q[2],r[2]),Math.min(q[3],r[3])])/A)),real=L.reduce((a,q)=>a+q.w.filter(w=>!w.ocr).length,0),ink=L.reduce((a,q)=>a+q.w.reduce((s,w)=>s+(w.x1-w.x0)*(w.y1-w.y0),0),0)/A;
  if(!OLD.length&&(im>.5&&(real<3||!force&&ink<.12)||!force&&ink<.06))return false;
  /* 3. « A) » seul dans sa colonne → au début de la ligne d'en face */
  const cy=q=>(q.l.y0+q.l.y1)/2;L=L.filter(q=>{if(q.w.length!==1||!(BULT.test(q.w[0].t.trim())||/^[A-H][.)]?$/.test(q.w[0].t.trim())))return true;const f=L.filter(z=>z!==q&&z.w[0].x0>=q.w[0].x1-.002&&Math.abs(cy(z)-cy(q))<(q.l.y1-q.l.y0)*.7).sort((a,b)=>a.w[0].x0-b.w[0].x0)[0];if(!f)return true;f.w=q.w.concat(f.w);f.lab=1;return false;});
  /* 4. paragraphes : une ligne qui continue la précédente reste dans la même phrase ; un A. / une puce / une fin de paragraphe → nouvelle ligne */
  const G=[];L.forEach((q,i)=>{const a=L[i-1],t=q.w[0].t.trim(),flow=a&&/^\p{Ll}/u.test(t)&&!/^[a-h][.)]$/.test(t)&&!/[.:;!?]$/.test(a.w[a.w.length-1].t)&&Math.abs(a.l.x0-q.l.x0)<.012&&q.l.y0-a.l.y1<(q.l.y1-q.l.y0),nw=!a||a.bi!==q.bi&&!flow||q.lab||BUL.test(t)||BUL2.test(t)&&q.w.length>1||/^[A-Ha-h][.)]$/.test(t)||a.l.x1<a.x1-(a.x1-a.x0)*.2;if(nw)G.push([]);G[G.length-1].push(...q.w);});
  const S=await wordStyles(el,doc,p,T),P=G.map(ws=>({g:prepGroup(T,ws,S,X),ws})).filter(q=>q.g);if(!P.length&&!OLD.length)return false;
  const ids=new Set(P.flatMap(q=>q.g.wi)),TI=TS.filter(t=>t.doc===doc&&t.p===p&&!t.off&&t.idx.some(i=>ids.has(i))),tds=tdState(),lg=TI[0]?TI[0].lang:tds&&tds[doc]?tds.lang:null;
  if(lg&&P.length){try{await translateGroups(P.map(q=>q.g),lg,null,TRS.eng);P.forEach(q=>{if(q.g.parts&&q.g.parts.some(x=>x.t.trim()))q.trd=q.g.parts;});}catch(e){}}
  /* 5. un seul texte, dans l'ordre de lecture */
  /* v232 : l'alinéa et l'écart après la puce sont gardés (espaces insécables) : le texte réuni tombe exactement sur l'ancien */
  const SP=(w,h)=>Math.max(0,Math.min(60,Math.round(w*el.clientWidth/(Math.max(.006,h)*el.clientHeight*.27)))),X0=Math.min(...P.map(q=>Math.min(...q.ws.map(w=>w.x0))),...OLD.map(o=>Math.min(o.x,LB.has(o)?LB.get(o).x0:9)));
  P.forEach(q=>{const c=ctRich(q.g,q.trd),b=q.g.bullet,t=b?fixText(b.t.trim()):'';q.base=c.base;q.rich=c.rich;q.y=q.g.r[1];q.x0=Math.min(...q.ws.map(w=>w.x0));q.n=q.ws.length;
    if(b){const nx=q.ws.filter(w=>w!==b&&w.x0>=b.x1-.002).map(w=>w.x0);q.rich.unshift({t:(/^[\w(]/.test(t)||/[-–—*→]/.test(t)?t:'•')+(nx.length?'\u00a0'.repeat(Math.max(0,Math.min(12,SP(Math.min(...nx)-b.x1,q.g.h))-1)):'')+' ',b:!!(q.rich[0]||{}).b});}
    const k=b||q.g.nLines===1?SP(q.x0-X0,q.g.h):0;if(k>1&&q.rich[0])q.rich[0].t='\u00a0'.repeat(k)+q.rich[0].t;});
  OLD.forEach(o=>{const k=SP(o.x-X0,o.fs),pad='\u00a0'.repeat(k>1?k:0),RI=OR.get(o).map(x=>Object.assign({b:!!o.bold},x,{t:pad?x.t.replace(/\n/g,'\n'+pad):x.t})),bu=LB.get(o);
    if(bu&&RI[0]){const k0=SP(bu.x0-X0,o.fs);RI.unshift({t:'\u00a0'.repeat(k0>1?k0:0)+'•'+'\u00a0'.repeat(Math.max(0,Math.min(12,SP(o.x-bu.x1,o.fs))-1))+' ',b:!!RI[0].b});}else if(pad&&RI[0])RI[0].t=pad+RI[0].t;const q={old:o,base:o.color,rich:RI,y:o.y,x0:o.x,n:o.text.split(/\s+/).length},i=P.findIndex(z=>z.y>o.y+.004);i<0?P.push(q):P.splice(i,0,q);});
  const cnt=new Map();P.forEach(q=>cnt.set(q.base,(cnt.get(q.base)||0)+q.n));const base=[...cnt.entries()].sort((a,b)=>b[1]-a[1])[0][0];
  P.forEach((q,i)=>{if(q.base!==base)q.rich.forEach(x=>{if(!x.c)x.c=q.base;});if(i<P.length-1&&q.rich.length)q.rich[q.rich.length-1].t+='\n';});
  const rich=P.flatMap(q=>q.rich),text=rich.map(x=>x.t).join(''),main=P.slice().sort((a,b)=>b.n-a.n),mg=(main.find(q=>q.g)||{}).g,mo=main[0].old||main.find(q=>q.old)&&main.find(q=>q.old).old,id=uid();
  /* 6. l'original est caché ligne par ligne, avec la couleur de fond de chaque paragraphe */
  edPush(doc);ED.undo[ED.undo.length-1].g=id;
  P.filter(q=>q.g).forEach(q=>{const body=q.ws.filter(w=>!(S[w.i]&&S[w.i].wo)),R=lineRects(T,body).map(z=>[z[0]-.002,z[1]-.0015,z[2]+.002,z[3]+.0015]);ctMarks(doc,p,T,body,body,R);edAdd(doc,{t:'wo',p,rects:R,bg:rgb(q.g.cover),g:id},true);});
  if(LB.size)edAdd(doc,{t:'wo',p,rects:[...LB.values()].map(w=>[w.x0-.003,w.y0-.0015,w.x1+.002,w.y1+.0015]),bg:P.some(q=>q.g)?rgb(P.find(q=>q.g).g.cover):bgOf(el,[r]),g:id},true);
  const og=new Set(OLD.map(o=>o.g).filter(Boolean));VV().P.ed[doc]=edList(doc).filter(m=>!OLD.includes(m)&&!ATT.includes(m)&&!OLD.some(o=>o.id===m.id));edList(doc).forEach(m=>{if(m.t==='wo'&&og.has(m.g))m.g=id;});
  TI.forEach(t=>tsRemove(t,true));if(TI.length)sgSync(el);
  const bl=[...new Set(P.filter(q=>q.g).flatMap(q=>q.ws.map(w=>Math.round(((T.lines[w.li]||{}).bl||w.y1)*2000)/2000)).concat(OLD.flatMap(o=>{const l=o.lh||o.fs*1.3;return o.text.split('\n').map((_,i)=>Math.round((o.y+l*(i+.5)+o.fs*.35)*2000)/2000);})))].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>.003);
  const h=mg?mg.h:0,fs=mg?h*(!lg&&kcp(mg.fn)?1:famOf(mg.fnf||mg.font,mg.fn)?.995:.97):mo.fs,dif=bl.slice(1).map((v,i)=>v-bl[i]).sort((a,b)=>a-b),lh=clamp(dif.length?(bl[bl.length-1]-bl[0])/(bl.length-1)<dif[dif.length>>1]*1.6?(bl[bl.length-1]-bl[0])/(bl.length-1):dif[dif.length>>1]:fs*1.3,fs*1.05,fs*2.2);
  const x0=Math.min(X0,...P.map(q=>q.x0)),y0=Math.min(...P.map(q=>q.y)),x1=Math.max(...P.map(q=>q.g?q.g.r[2]:q.old.x+q.old.w)),nl=bl.length||text.split('\n').length;
  const o=edAdd(doc,{t:'tx',p,x:x0,y:y0-(nl>1&&mg?Math.max(0,lh-h*1.1)*.5:0)*.9,w:Math.min(.985,x1+.01)-x0,h:lh*nl,text,rich,fs,lh,color:base,bold:rich.every(x=>x.b),ff:mg?'doc':mo.ff,fam:mg?(lg?'':kcp(mg.fn))+(famOf(mg.fnf||mg.font,mg.fn)||famCss(mg.font)):mo.fam,g:id},true);o.wr=o.w;o.o0=[o.x,o.y];
  webFonts();gFont(o.fam);edSave();edDraw(el);if(!lg&&!OLD.length)txTight(el,o,nl);txHugOn(el,o);el._ct=null;await undouble(el);edSelect(doc,o.id);
  etoast(P.length>1?'Textes réunis en un seul : clique dedans pour écrire, glisse pour déplacer':'Texte prêt : clique dedans pour écrire, glisse pour déplacer',true);return true;
}
/* v235 : la police du PDF elle-même (js/kc-police-pdf.js), puis sa sœur pour les lettres que le PDF n'a pas */
const kcp=fn=>{const f=window.kcPolice&&window.kcPolice.fam(fn);return f?`'${f}',`:'';};
async function ctText(el,x,y,mv){
  const B=await ctBlocks(el);if(!B)return false;const {T,X}=B,doc=el.dataset.doc,p=+el.dataset.p;
  const b=ctHit(await ctList(el),x,y,'tx');
  if(!b)return edList(doc).some(o=>o.p===p&&o.t==='wo'&&o.rects.some(r=>inR(r,x,y)));
  const ws=b.lines.flatMap(l=>l.w);if(ws.some(w=>edList(doc).some(o=>o.p===p&&o.t==='wo'&&hitW(o,w))))return true;
  const S=await wordStyles(el,doc,p,T),SP=supsOf(T,ws),t9=SP.map(z=>z.k.t);SP.forEach(z=>{z.k.t+=[...z.w.t.trim()].map(c=>SUPC[c]).join('');});
  const nlOk=!TS.some(t=>t.doc===doc&&t.p===p&&!t.off)&&!(tdState()&&tdState()[doc]),g=prepGroup(T,ws,S,X,{nl:nlOk});SP.forEach((z,i)=>{z.k.t=t9[i];});if(!g)return false;
  /* v174 : ce texte est affiché traduit → c'est la traduction qu'on modifie (avant : retour brutal au texte d'origine) */
  let trd=null;const tsIt=TS.filter(t=>t.doc===doc&&t.p===p&&!t.off&&g.wi.some(i=>t.idx.includes(i)))[0],tds=tdState(),lgT=tsIt?tsIt.lang:tds&&tds[doc]?tds.lang:null;
  if(lgT){try{await translateGroups([g],lgT,null,TRS.eng);if(g.parts&&g.parts.some(x=>x.t.trim())){trd=g.parts;famOf(g.fnf||g.font,g.fn);}}catch(e){}}
  const body=ws.filter(w=>w!==g.bullet),bg=rgb(g.cover),id=uid();
  const {base,rich}=ctRich(g,trd);
  const R=lineRects(T,body).concat(SP.map(z=>[z.w.x0,z.w.y0,z.w.x1,z.w.y1])).map(r=>[r[0]-.002,r[1]-.0015,r[2]+.002,r[3]+.0015]);
  edPush(doc);ED.undo[ED.undo.length-1].g=id;
  /* v140 : surligné / souligné / barré / gras déjà posés sur ces mots → ils passent DANS le texte (et restent modifiables) */
  ctMarks(doc,p,T,g.bullet?body.concat([g.bullet]):body,body,R);
  edAdd(doc,{t:'wo',p,rects:R,bg,g:id},true);
  const room=g.nLines===1?Math.min(.97,Math.max(roomRight(X,T,g),g.r[2]+.004)):Math.min(.98,g.r[2]+.008);
  const t0=rich.map(r=>r.t).join('');
  const o=edAdd(doc,{t:'tx',p,x:g.r[0],y:g.r[1]-(g.pitch-g.h*1.1)*(g.nLines>1?.5:0)*.6,w:room-g.r[0],h:Math.max(g.h*1.15,g.r[3]-g.r[1]),text:t0,rich,fs:g.h*(!trd&&kcp(g.fn)?1:famOf(g.fnf||g.font,g.fn)?.995:.97),lh:g.nLines>1?g.pitch:g.h*1.2,color:base,bold:rich.every(r=>r.b),k235:1,ff:'doc',fam:(trd?'':kcp(g.fn))+(famOf(g.fnf||g.font,g.fn)||famCss(g.font)),g:id},true);o.o0=[o.x,o.y];if(g.nLines>1){o.wr=o.w;if(nlOk&&t0.split('\n').length>=g.nLines)o.wr=Math.max(o.w,Math.min(.97,roomRight(X,T,g))-o.x);}   /* v235 : lignes séparées (pas un paragraphe) : un mot ajouté prend la place libre à droite avant de passer à la ligne */
  {const v=trd?0:spOf(T,body);if(v)o.ls=v;}
  if(tsIt){tsRemove(tsIt,true);sgSync(el);}
  webFonts();gFont(o.fam);o.bl0=g.bl0;
  if(mv){if(g.nLines===1)o.w=Math.min(o.w,g.r[2]-g.r[0]+.014);edDraw(el);txBase(el,o);o.x+=mv[0];o.y+=mv[1];edSave();edDraw(el);txTight(el,o,g.nLines);txHugOn(el,o);if(mv[2])return true;edSelect(doc,o.id);etoast('Texte déplacé');return true;}
  o._t0=t0;ED.selId=o.id;ED.obPush=o.id;if(tsIt)TSBK.set(id,tsIt);edDraw(el);if(!trd){txTight(el,o,g.nLines);txBase(el,o);}
  const at=trd?-1:ctChar(T,body,t0,x,y);
  setTimeout(()=>{txEdit(el,o);if(!caretTo(el,o,at))ctCaret(el,o,x,y);obarShow();},10);return true;
}
/* v166 : la lettre visée = le mot du PDF sous la souris + où on est dans ce mot (le texte réécrit n'a pas toujours exactement la même largeur que l'original) */
function ctChar(T,body,t0,x,y){
  if(!body.length)return -1;const l=lineAim({lines:[...new Set(body.map(w=>w.li))].map(i=>T.lines[i]),W:T.W,H:T.H},x,y),W=body.filter(w=>T.lines[w.li]===l);if(!W.length)return -1;
  let w=W[0],bd=1e9;W.forEach(q=>{const d=x<q.x0?q.x0-x:x>q.x1?x-q.x1:0;if(d<bd){bd=d;w=q;}});
  const k=body.indexOf(w),t=fixText(w.t),tk=[...t0.matchAll(/\S+/g)].map(m=>({a:m.index,t:m[0]}));let best=null,bs=1e9;
  tk.forEach((q,i)=>{const same=q.t===t?0:q.t.includes(t)||t.includes(q.t)?3:99,s=same+Math.abs(i-k)*.5;if(same<99&&s<bs){bs=s;best=q;}});if(!best)return -1;
  MC.font=`100px ${w.fn&&fontOk(w.fn)?`"${w.fn}", `:''}sans-serif`;const tot=MC.measureText(w.t).width||1,f=clamp((x-w.x0)/(w.x1-w.x0||1),0,1)*tot;let n=0,d=1e9;
  for(let i=0;i<=w.t.length;i++){const e=Math.abs(MC.measureText(w.t.slice(0,i)).width-f);if(e<d){d=e;n=i;}}
  return best.a+Math.min(n,best.t.length);
}
function caretTo(el,o,n){
  if(!(n>=0))return false;const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`);if(!d)return false;let left=n,hit=null;
  (function walk(x){for(const c of x.childNodes){if(hit)return;if(c.nodeType===3){if(left<=c.data.length){hit=[c,left];return;}left-=c.data.length;}else if(c.nodeName==='BR')left--;else if(c.nodeType===1&&!c.classList.contains('k91-h'))walk(c);}})(d);
  if(!hit)return false;try{const r=D.createRange();r.setStart(hit[0],hit[1]);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);return true;}catch(e){return false;}
}
/* le curseur se met là où on a cliqué */
function ctCaret(el,o,x,y){try{const r=el.getBoundingClientRect(),cx=r.left+x*r.width,cy=r.top+y*r.height,q=D.caretRangeFromPoint?D.caretRangeFromPoint(cx,cy):null;const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`);if(q&&d&&d.contains(q.startContainer)){const s=getSelection();s.removeAllRanges();s.addRange(q);}}catch(e){}}
/* où sont les photos du PDF (avec leur partie visible) */
const IMGS=new Map();
async function pageImgs(doc,p){
  const V=VV();if(!V||!V.pdf[doc])return [];const key=tkeyOf(V,doc,p);if(IMGS.has(key))return IMGS.get(key);
  const pr=(async()=>{const O=pdfjsLib.OPS,U=pdfjsLib.Util,page=await V.pdf[doc].getPage(p),vp=page.getViewport({scale:1}),ol=await page.getOperatorList(),out=[];
    let m=vp.transform.slice(),clip=[0,0,vp.width,vp.height],path=null;const st=[];
    const bb=(pts,M)=>{const q=pts.map(a=>U.applyTransform(a,M)),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];};
    const inter=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
    ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
      if(fn===O.save)st.push([m.slice(),clip]);
      else if(fn===O.restore){const z=st.pop();if(z){m=z[0];clip=z[1];}}
      else if(fn===O.transform)m=U.transform(m,a);
      else if(fn===O.paintFormXObjectBegin){st.push([m.slice(),clip]);if(a&&Array.isArray(a[0])&&a[0].length===6)m=U.transform(m,a[0]);if(a&&a[1]){const q=a[1];clip=inter(clip,bb([[q[0],q[1]],[q[2],q[3]],[q[0],q[3]],[q[2],q[1]]],m));}}
      else if(fn===O.paintFormXObjectEnd){const z=st.pop();if(z){m=z[0];clip=z[1];}}
      else if(fn===O.constructPath&&a){const pts=[],c=a[1];let k=0;(a[0]||[]).forEach(o=>{
        if(o===O.rectangle){pts.push([c[k],c[k+1]],[c[k]+c[k+2],c[k+1]+c[k+3]],[c[k],c[k+1]+c[k+3]],[c[k]+c[k+2],c[k+1]]);k+=4;}
        else{const n=o===O.moveTo||o===O.lineTo?2:o===O.curveTo?6:o===O.curveTo2||o===O.curveTo3?4:0;for(let z=0;z<n;z+=2)pts.push([c[k+z],c[k+z+1]]);k+=n;}});path=pts.length?bb(pts,m):null;}
      else if((fn===O.clip||fn===O.eoClip)&&path)clip=inter(clip,path);
      else if([O.paintImageXObject,O.paintInlineImageXObject,O.paintImageMaskXObject,O.paintJpegXObject].includes(fn)){
        const b=inter(bb([[0,0],[1,0],[0,1],[1,1]],m),clip),r=[b[0]/vp.width,b[1]/vp.height,b[2]/vp.width,b[3]/vp.height].map(v=>clamp(v,0,1));
        const w=r[2]-r[0],h=r[3]-r[1];if(w>.02&&h>.015&&w*h<.86){if(fn===O.paintImageMaskXObject)r.mask=1;out.push(r);}}
    });
    return out;})().catch(()=>[]);
  IMGS.set(key,pr);return pr;
}
/* v100 : lecture de nuit = un voile qui inverse la page (::before, kc-v91.css), percé aux endroits des photos → elles gardent leurs vraies couleurs */
function cutRects(L){const out=[];L.forEach(r=>{let P=[r.slice()];out.forEach(o=>{P=P.flatMap(a=>{if(a[0]>=o[2]||a[2]<=o[0]||a[1]>=o[3]||a[3]<=o[1])return [a];const z=[];
  if(a[1]<o[1])z.push([a[0],a[1],a[2],o[1]]);if(a[3]>o[3])z.push([a[0],o[3],a[2],a[3]]);const t=Math.max(a[1],o[1]),b=Math.min(a[3],o[3]);
  if(a[0]<o[0])z.push([a[0],t,o[0],b]);if(a[2]>o[2])z.push([o[2],t,a[2],b]);return z;});});out.push(...P.filter(a=>a[2]-a[0]>.002&&a[3]-a[1]>.002));});return out;}
/* v132 : seules les vraies photos gardent leurs couleurs ; un fond d'image clair (bandeau de diapo, schéma sur fond blanc, cadre blanc) passe en sombre comme le reste */
function photoLike(cv,r){
  if(!cv||!cv.width)return true;let d;
  try{const x=Math.floor(r[0]*cv.width),y=Math.floor(r[1]*cv.height),w=Math.max(1,Math.floor((r[2]-r[0])*cv.width)),h=Math.max(1,Math.floor((r[3]-r[1])*cv.height));d=cv.getContext('2d').getImageData(x,y,w,h);}catch(e){return true;}
  const W=d.width,H=d.height,A=d.data,n=24;let light=0,tot=0,sat=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(Math.floor((j+.5)/n*H)*W+Math.floor((i+.5)/n*W))*4,R=A[k],G=A[k+1],B=A[k+2],mx=Math.max(R,G,B),mn=Math.min(R,G,B);tot++;if(mn>205)light++;sat+=mx-mn;}
  return light/tot<.55&&!(light/tot>.4&&sat/tot<18);
}
async function nightCut(el){
  if(!el||!el.isConnected||!el.closest('.k91-night'))return;
  const cv=el.querySelector('canvas');
  /* v136 : les surlignages aussi sont « percés » dans le voile → ils restent lumineux, comme sur le papier (texte noir sur couleur vive) */
  nightWatch(el);
  const wz=edList(el.dataset.doc||'study').filter(o=>o.p===+el.dataset.p&&o.t==='wo');   /* v162 : photo déplacée → plus de trou clair à l'ancienne place */
  const L=cutRects((await pageImgs(el.dataset.doc||'study',+el.dataset.p)).filter(r=>!r.mask&&!wz.some(w=>inWo(w,r)&&bbox(w.rects)[2]-bbox(w.rects)[0]>=(r[2]-r[0])*.9)&&photoLike(cv,r)).slice(0,60).concat(hlRects(el))).slice(0,400),c=v=>(v*1000).toFixed(1);
  /* masque en SVG : « clip-path: polygon » troué n'est pas respecté par backdrop-filter dans Chrome */
  if(!L.length)el.style.removeProperty('--k100-cut');
  else el.style.setProperty('--k100-cut',`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1000' viewBox='0 0 1000 1000' preserveAspectRatio='none'><path fill-rule='evenodd' d='M0 0H1000V1000H0Z${L.map(r=>`M${c(r[0])} ${c(r[1])}H${c(r[2])}V${c(r[3])}H${c(r[0])}Z`).join('')}'/></svg>`).replace(/'/g,'%27')}")`);
}
const HLSEL='.k93-hlg>i:not(.k91-trx),.k140-an>i:not(.k91-trx),.kst-seg.kst-hl,.ca-mk,.k142-sol .k225-l';
function hlRects(el){
  const b=el.getBoundingClientRect();if(!b.width||!b.height)return [];const out=[];
  const seen=(x)=>{for(let n=x;n&&n!==el;n=n.parentElement){const cs=getComputedStyle(n);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)return false;}return true;};
  el.querySelectorAll(HLSEL).forEach(x=>{const r=x.getBoundingClientRect();if(r.width<2||r.height<2||!seen(x))return;
    out.push([(r.left-b.left)/b.width,(r.top-b.top)/b.height,(r.right-b.left)/b.width,(r.bottom-b.top)/b.height].map(v=>clamp(v,0,1)));});
  return out;
}
/* surlignages ajoutés / enlevés / cachés → le voile de nuit est recalculé (une fois par page, 120 ms après) */
const NWR=new WeakSet(),NWT=new WeakMap();
function nightSoon(el){clearTimeout(NWT.get(el));NWT.set(el,setTimeout(()=>{if(el.isConnected)nightCut(el);},120));}
function nightWatch(el){
  const root=el.closest('.k91-night');if(!root||NWR.has(root))return;NWR.add(root);
  new MutationObserver(ms=>{if(!root.classList.contains('k91-night'))return;const pg=new Set();let all=false;
    ms.forEach(m=>{const t=m.target;if(!t||t.nodeType!==1||selMut(m))return;
      if(t.matches(PGSEL)){if(m.type==='childList')pg.add(t);return;}   /* classes de la page elle-même (curseur…) : rien à refaire */
      const p=t.closest(PGSEL);if(p){pg.add(p);return;}
      if(m.type==='attributes'&&t.querySelector&&t.querySelector(PGSEL))all=true;});
    if(all)root.querySelectorAll(PGSEL).forEach(p=>{if(p.dataset.r||p.dataset.done)pg.add(p);});
    pg.forEach(nightSoon);
  }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
}
const nightAll=root=>root.querySelectorAll('.ca-page,.kst-pg').forEach(el=>{if(el.dataset.r||el.dataset.done)nightCut(el);});
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>{const el=e.target;if(el.style.getPropertyValue('--k100-cut'))window.kcSm.calm('nt'+el.dataset.doc+el.dataset.p,()=>nightCut(el));else nightCut(el);}));
async function ctImgAt(el,x,y){const L=await pageImgs(el.dataset.doc,+el.dataset.p);const W=edList(el.dataset.doc).filter(o=>o.p===+el.dataset.p&&o.t==='wo');return L.filter(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]&&!W.some(w=>inWo(w,[x,y,x,y]))).sort((a,b)=>(a[2]-a[0])*(a[3]-a[1])-(b[2]-b[0])*(b[3]-b[1]))[0]||null;}
async function ctLift(el,r,mv){
  const V=VV(),doc=el.dataset.doc,p=+el.dataset.p;if(!V)return;
  try{
    const page=await V.pdf[doc].getPage(p),v1=page.getViewport({scale:1}),k=Math.min(4,Math.max(1.5,1500/Math.max(1,(r[2]-r[0])*v1.width))),vp=page.getViewport({scale:k});
    const c=D.createElement('canvas');c.width=Math.ceil((r[2]-r[0])*vp.width);c.height=Math.ceil((r[3]-r[1])*vp.height);
    const ro={canvasContext:c.getContext('2d'),viewport:page.getViewport({scale:k,offsetX:-r[0]*vp.width,offsetY:-r[1]*vp.height})};
    try{ro.annotationMode=pdfjsLib.AnnotationMode.DISABLE;}catch(e){}
    await page.render(ro).promise;
    const cv=el.querySelector('canvas:not(.k91-bdc)'),bg=rgb(ringBg(pxData(cv),r)),g=uid();
    edPush(doc);ED.undo[ED.undo.length-1].g=g;const M0=edList(doc).filter(m=>m.p===p&&!m.on&&['hl','ul','st'].includes(m.t)&&m.rects&&m.rects.every(q=>{const c=mid(q);return inR(r,c[0],c[1]);}));edAdd(doc,{t:'wo',p,rects:[[r[0]-.001,r[1]-.001,r[2]+.001,r[3]+.001]],bg,g,im:1},true);
    const o=edAdd(doc,{t:'img',p,x:clamp(r[0]+(mv?mv[0]:0),-.1,.95),y:clamp(r[1]+(mv?mv[1]:0),-.1,.95),w:r[2]-r[0],h:r[3]-r[1],src:c.toDataURL('image/jpeg',.9),g,...(mv&&mv[2]?{dr:1}:{})},true);
    if(M0.length){const f=boxMap(r,obox(o));M0.forEach(m=>{m.rects=m.rects.map(f);m.on=o.id;});edSave();edDraw(el);}   /* v162 : ses surlignages partent avec elle */
    if(mv&&mv[2])return;
    if(!mv)LIFT.set(o.id,[o.x,o.y,o.w,o.h]);
    edSelect(doc,o.id);etoast('Photo prête : glisse-la, tire un coin pour la taille, Suppr pour l’enlever',true);
  }catch(e){console.warn('[v96] photo',e);notify('Impossible de détacher cette photo','err');}
}
async function ctClick(el,x,y,quiet){
  if(PUSH)await PUSH;
  const aq=aqAt(el,x,y);if(aq){if(!aq.del)kcAnnQ.edit(aq.q);return;}
  if(await ctText(el,x,y))return;
  const r=await ctImgAt(el,x,y);if(r){ctLift(el,r);return;}
  if(!quiet)setTimeout(()=>{if(ctOn()&&!ED.editId)htoast('Clique sur un texte ou une photo encadrés. Plusieurs textes à la fois : Option (Alt) + glisser. Dessin : trace un cadre autour. Double-clic dans le vide : terminer.');},480);
}
/* v101 : une photo détachée puis laissée telle quelle = rien n'a changé dans le document */
const LIFT=new Map();
function liftBack(s){
  const a=LIFT.get(s.o.id);if(!a)return false;LIFT.delete(s.o.id);
  if(!['x','y','w','h'].every((k,i)=>Math.abs(s.o[k]-a[i])<1e-6))return false;
  edList(s.doc).forEach(m=>{if(m.on===s.o.id)delete m.on;});
  const g=s.o.g,V=VV();V.P.ed[s.doc]=edList(s.doc).filter(x=>x.g!==g);if(ED.undo.length&&ED.undo[ED.undo.length-1].g===g)ED.undo.pop();edSave();edDrawPage(s.doc,s.o.p);edTbState();return true;
}
/* le texte / la photo sous la souris est encadré avant de cliquer */
let CTH=0,CTE=null;
const ctHovOff=()=>D.querySelectorAll('.k96-hov:not(.k101-gh)').forEach(x=>x.remove());
async function ctHover(){
  CTH=0;const e=CTE;CTE=null;if(!e)return;const el=pageOf(e.target);
  if(!el||!ctOn()||PD||e.target.closest('.k91-tx,.k91-img,.k91-note')){ctHovOff();if(WMK)WMK.style.display='none';return;}
  const pt=pagePt(el,e),L=await ctList(el);if(CTE||!ctOn()||PD)return;
  const k=ctHit(L,pt.x,pt.y,'tx')||ctHit(L,pt.x,pt.y,'im');wordMark(el,k&&k.t==='tx'?TXTR.get(tkey(el)):null,pt.x,pt.y);
  if(!k){ctHovOff();return;}
  const st=pos(ctBox(k)),old=el.querySelector('.k96-hov:not(.k101-gh)');if(old&&old._st===st)return;
  ctHovOff();const o=D.createElement('div');o._st=st;o.className='k96-hov'+(k.t==='tx'?'':' im');o.style.cssText=st;o.innerHTML=k.t==='tx'?'<em>Clic : écrire · Glisser : déplacer</em>':'<em>Glisser : déplacer · Clic : redimensionner</em>';el.querySelector('.k91-ed').appendChild(o);
}
/* v166 : suit la souris image par image (avant : seulement 30 ms après l'arrêt) */
D.addEventListener('pointermove',e=>{
  if(!ctOn()||PD){if(D.querySelector('.k96-hov:not(.k101-gh)'))ctHovOff();return;}
  CTE=e;if(!CTH)CTH=requestAnimationFrame(ctHover);
},{passive:true});

/* ── sélectionner ce qu'on a ajouté (surlignage, texte, note, trait, image) : cadre pointillé + petite barre (couleur, intensité, supprimer…) ── */
function selObj(){if(!ED.selId)return null;for(const doc of (SV&&VV()===SV?['study']:['course','annale'])){const o=edList(doc).find(x=>x.id===ED.selId);if(o)return {doc,o};}return null;}
function edSelect(doc,id){
  const prev=selObj();if(prev&&prev.o.id===id){obarShow();return;}
  if(ED.editId&&ED.editId!==id)edFinish();
  ED.selId=id||null;ED.obPush=null;
  if(prev&&!liftBack(prev))edDrawPage(prev.doc,prev.o.p);
  if(id){const s=selObj();if(s){edDrawPage(s.doc,s.o.p);obarShow();}}else obarClose();
}
function obarClose(){const b=$('k93-obar');if(b)b.remove();D.querySelectorAll('.k93-fpop').forEach(x=>x.remove());}
function obPush(s){if(ED.obPush!==s.o.id){edPush(s.doc);ED.obPush=s.o.id;}}
function obarHtml(o){
  const del=lbl=>`<span class="k91-sep"></span><button data-ob="del" class="k93-del" title="Supprimer (touche Suppr)"><span class="ms">delete</span>${lbl||''}</button>`;
  const title=(ic,t)=>`<span class="k93-obt"><span class="ms">${ic}</span>${t}</span>`;
  if(o.t==='hl')return swatchHtml('hl',o.c,'data-oc')+`<span class="k91-sep"></span><label class="k93-int" title="Intensité : plus ou moins foncé"><span class="ms">opacity</span><input type="range" min="15" max="95" step="1" value="${Math.round((o.o||.45)*100)}" data-ob="op"><b>${Math.round((o.o||.45)*100)} %</b></label>`+del();
  if(o.t==='ul'||o.t==='st')return swatchHtml('ink',o.c,'data-oc')+del();
  if(o.t==='bd')return `<button data-ob="del" title="Enlever le gras (touche Suppr)"><span class="ms">format_bold</span>Enlever le gras</button>`;
  const bk=o.g&&edList((selObj()||{}).doc||'course').some(x=>x.t==='wo'&&x.g===o.g)?`<button data-ob="bk" title="Remettre ${o.t==='img'?'la photo':'le texte'} comme dans le PDF"><span class="ms">settings_backup_restore</span></button>`:'';
  if(o.t==='wo')return title('ink_eraser',o.im?'Photo effacée':'Texte effacé')+del(o.im?'Remettre la photo':'Remettre le texte');
  if(o.t==='pen')return title('stylus','Trait')+swatchHtml('ink',o.c,'data-oc')+`<span class="k91-sep"></span>${[['.002','Fin'],['.0035','Moyen'],['.006','Épais']].map(([w,n])=>`<button data-ob="pw" data-w="${w}" class="k93-pw${Math.abs((o.w||.0035)-w)<.0005?' on':''}" title="${n}"><i style="height:${Math.round(w*900)}px"></i></button>`).join('')}`+del();
  if(o.t==='note')return `<button data-ob="edit" title="Écrire dans la note (double-clic)"><span class="ms">edit</span>Modifier</button><span class="k91-sep"></span>`+swatchHtml('note',o.c||NOTEC[0],'data-oc')+del();
  if(o.t==='tx')return `<button data-ob="ff" class="k93-ffb" title="Police"><span style="font-family:${ffCss(o.ff).replace(/"/g,"'")}">${esc((TXF.find(f=>f[0]===o.ff)||TXF[0])[1])}</span><span class="ms">expand_more</span></button>
    <button data-ob="fs-" title="Plus petit"><span class="ms">text_decrease</span></button><button data-ob="fs+" title="Plus grand"><span class="ms">text_increase</span></button>
    <button data-ob="b" class="${o.bold||(o.rich&&o.rich.length&&o.rich.every(r=>r.b))?'on':''}" title="Gras (mots choisis, ou tout le texte)"><span class="ms">format_bold</span></button><button data-ob="u" class="${o.rich&&o.rich.some(r=>r.u)?'on':''}" title="Souligner (mots choisis, ou tout le texte)"><span class="ms">format_underlined</span></button><button data-ob="s" class="${o.rich&&o.rich.some(r=>r.s)?'on':''}" title="Barrer (mots choisis, ou tout le texte)"><span class="ms">strikethrough_s</span></button><span class="k91-sep"></span>${swatchHtml('ink',o.color,'data-oc')}
    <span class="k91-sep"></span><span class="k140-hlt" title="Surligner les mots choisis, ou tout le texte"><span class="ms">ink_highlighter</span></span>${swatchHtml('hl',txHc(o),'data-oh')}${o.rich&&o.rich.some(r=>r.h)?'<button data-ob="hx" title="Enlever le surlignage"><span class="ms">format_color_reset</span></button>':''}
    <span class="k91-sep"></span><button data-ob="bg" class="${o.bg?'on':''}" title="Fond blanc derrière le texte (cache ce qu’il y a dessous)"><span class="ms">format_color_fill</span></button>${ED.editId===o.id?'':'<button data-ob="edit" title="Écrire (double-clic)"><span class="ms">edit</span></button>'}${bk}`+del();
  if(o.t==='img')return title('image','Image')+`<button data-ob="zoom" title="Voir en grand"><span class="ms">open_in_full</span></button><button data-ob="cut" title="Couper (⌘/Ctrl + X)"><span class="ms">content_cut</span></button><button data-ob="cpy" title="Copier (⌘/Ctrl + C)"><span class="ms">content_copy</span></button>${bk}`+del();
  return del();
}
/* v140 : mettre en forme les mots choisis dans un texte (ou tout le texte si rien n'est choisi) */
const txHc=o=>{const a=(o.rich||[]).filter(r=>String(r.t).trim());return a.length&&a.every(r=>r.hc&&ceq(r.hc,a[0].hc))?a[0].hc:null;};
function txRange(d){
  const s=getSelection();if(!s||!s.rangeCount||s.isCollapsed)return null;const g=s.getRangeAt(0);if(!d.contains(g.startContainer)||!d.contains(g.endContainer))return null;
  const n=(c,o)=>{const r=D.createRange();r.selectNodeContents(d);r.setEnd(c,o);const w=D.createElement('i');w.appendChild(r.cloneContents());w.appendChild(D.createTextNode('\u0001'));return richRead(w).map(x=>x.t).join('').replace('\u0001','').length;};
  const a=n(g.startContainer,g.startOffset),b=n(g.endContainer,g.endOffset);return b>a?[a,b]:null;
}
function txSelect(d,a,b){
  const at=k=>{let n=0,res=null;(function walk(x){for(const c of x.childNodes){if(res)return;if(c.nodeType===1&&c.classList.contains('k91-h'))continue;
      if(c.nodeType===3){if(k<=n+c.data.length){res=[c,k-n];return;}n+=c.data.length;}else if(c.nodeName==='BR')n++;else walk(c);}})(d);return res||[d,d.childNodes.length];};
  try{const A=at(a),B=at(b),r=D.createRange();r.setStart(A[0],A[1]);r.setEnd(B[0],B[1]);const s=getSelection();s.removeAllRanges();s.addRange(r);}catch(e){}
}
function txFmt(o,d,fn,rg0){   /* fn(morceaux choisis) ; renvoie vrai si une sélection était active */
  const ed=ED.editId===o.id&&d,rg=ed?txRange(d):rg0||null;
  let R=ed?richRead(d):(o.rich||[{t:o.text||''}]);if(!R.length)R=[{t:o.text||''}];
  const a=rg?rg[0]:0,b=rg?rg[1]:Infinity,out=[],pick=[];let n=0;
  R.forEach(r=>{const k=Object.assign({},r);delete k.k;const L=k.t.length,s=Math.max(0,a-n),e=Math.min(L,b-n);n+=L;
    if(e<=s){out.push(k);return;}
    if(s>0)out.push(Object.assign({},k,{t:k.t.slice(0,s)}));const m=Object.assign({},k,{t:k.t.slice(s,e)});out.push(m);pick.push(m);if(e<L)out.push(Object.assign({},k,{t:k.t.slice(e)}));});
  fn(pick.length?pick:out);o.rich=out;
  if(ed){const H=[...d.querySelectorAll('.k91-h')];d.innerHTML=richHtml(out);H.forEach(h=>d.appendChild(h));d.focus({preventScroll:true});if(rg)txSelect(d,rg[0],rg[1]);else caretEnd(d);}
  return !!rg;
}
function txHl(s,c){
  const o=s.o,el=pageEl(s.doc,o.p),d=el&&el.querySelector(`.k91-tx[data-id="${o.id}"]`);obPush(s);delete o._t0;
  txFmt(o,d,P=>P.forEach(r=>{if(c){r.hc=c;r.h=ehMix(hexA(c,ED.o));}else{delete r.h;delete r.hc;}}));
  if(c){ED.c=c;SS('kp_k91_c',c);}edSave();if(ED.editId!==o.id&&el)edDraw(el);obarShow();
}
function obarShow(){
  const s=selObj();if(!s){obarClose();return;}
  let b=$('k93-obar');const fresh=!b;
  if(!b){b=D.createElement('div');b.id='k93-obar';b.className='k91-selbar k93-obar';D.body.appendChild(b);
    b.addEventListener('pointerdown',e=>{e.stopPropagation();if(!e.target.closest('input'))e.preventDefault();});
    b.addEventListener('click',obarClick);
    b.addEventListener('input',e=>{if(e.target.dataset.ob!=='op')return;const s2=selObj();if(!s2)return;obPush(s2);s2.o.o=+e.target.value/100;ED.o=s2.o.o;SS('kp_k91_o',ED.o);
      const g=D.querySelector(`.k93-hlg[data-id="${s2.o.id}"]`);if(g)g.style.opacity=Math.min(1,s2.o.o*1.8);const lab=e.target.parentNode.querySelector('b');if(lab)lab.textContent=e.target.value+' %';edSave();});
    b.addEventListener('change',e=>{if(e.target.dataset.ob==='op'){const s2=selObj();if(s2){const el=pageEl(s2.doc,s2.o.p);if(el&&TDon(s2.doc))tdPage(el);}}});
  }
  b.dataset.id=s.o.id;b.innerHTML=obarHtml(s.o);b.classList.toggle('k93-fresh',fresh);
  obarPlace();
}
const TDon=doc=>{const S=tdState();return !!(S&&S[doc]);};
function objRect(s){
  const el=pageEl(s.doc,s.o.p);if(!el)return null;
  const o=s.o;
  if(o.rects||o.t==='pen'){const pr=el.getBoundingClientRect(),b=o.rects?bbox(o.rects):penBox(o);return {left:pr.left+b[0]*pr.width,top:pr.top+b[1]*pr.height,right:pr.left+b[2]*pr.width,bottom:pr.top+b[3]*pr.height};}
  const d=el.querySelector(`.k91-o[data-id="${o.id}"]`);return d?d.getBoundingClientRect():null;
}
function obarPlace(){
  const b=$('k93-obar'),s=selObj();if(!b)return;if(!s){b.remove();return;}
  const r=objRect(s);if(!r){b.style.visibility='hidden';return;}
  const sc=scrollerOf(s.doc),sr=sc?sc.getBoundingClientRect():{top:0,bottom:innerHeight,left:0,right:innerWidth};
  const vis=r.bottom>sr.top+30&&r.top<sr.bottom-10;b.style.visibility=vis?'visible':'hidden';if(!vis)return;
  const dh=sc&&sc.querySelector('.ca-dh'),minY=Math.max(sr.top+6,dh&&dh.offsetHeight?dh.getBoundingClientRect().bottom+6:0);
  let y=r.top-b.offsetHeight-12;if(y<minY)y=r.bottom+12;
  b.style.top=Math.round(clamp(y,60,innerHeight-b.offsetHeight-8))+'px';
  b.style.left=Math.round(clamp((r.left+r.right)/2-b.offsetWidth/2,8,innerWidth-b.offsetWidth-8))+'px';
}
let OBR=0;D.addEventListener('scroll',e=>{if(!$('k93-obar')||!(e.target&&e.target.classList&&(e.target.classList.contains('ca-scroll')||e.target.id==='kst-sc')))return;cancelAnimationFrame(OBR);OBR=requestAnimationFrame(obarPlace);},true);
addEventListener('resize',()=>{if($('k93-obar'))obarPlace();});
function obarClick(e){
  const s=selObj();if(!s)return;const o=s.o,doc=s.doc,el=pageEl(doc,o.p);
  e.stopPropagation();
  const x=e.target.closest('[data-ccx]');if(x){ccDel(x.dataset.cck,x.dataset.ccx);obarShow();return;}
  const oh=e.target.closest('[data-oh]');if(oh){txHl(s,txHc(o)&&ceq(txHc(o),oh.dataset.oh)&&!(ED.editId===o.id&&txRange(el.querySelector(`.k91-tx[data-id="${o.id}"]`)))?null:oh.dataset.oh);return;}
  const add=e.target.closest('[data-cpal]');if(add&&o.t==='tx'&&add.dataset.cpal==='hl'){palPop(add,'hl',txHc(o)||ED.c,c=>{const s2=selObj();if(s2)txHl(s2,c);},{o:ED.o,onInt:v=>{ED.o=v;SS('kp_k91_o',v);}});return;}
  if(add){const kind=add.dataset.cpal;palPop(add,kind,o.t==='tx'?o.color:o.c,c=>{const s2=selObj();if(s2){setColor(s2,c);obarShow();refocus(s2.o);}},o.t==='pen'?{onW:w=>{const s2=selObj();if(!s2)return;obPush(s2);s2.o.w=w;ED.w=w;SS('kp_k91_w',w);edSave();edDrawPage(s2.doc,s2.o.p);},w:o.w||.0035}:{});return;}
  const oc=e.target.closest('[data-oc]');if(oc){setColor(s,oc.dataset.oc);obarShow();return;}
  const bt=e.target.closest('[data-ob]');if(!bt)return;const a=bt.dataset.ob;
  if(a==='del'){if(ED.editId===o.id){ED.editId=null;}edDel(doc,o.id);return;}
  if(a==='edit'){if(o.t==='tx')txEdit(el,o);else if(o.t==='note')noteEdit(el,o);obarShow();return;}
  if(a==='zoom'){lightbox(o.src);return;}
  if(a==='bk'){putBack(s);return;}
  if(a==='cut'||a==='cpy'){clipCopy(s,a==='cut');return;}
  if(a==='pw'){obPush(s);o.w=+bt.dataset.w;ED.w=o.w;SS('kp_k91_w',ED.w);edSave();edDraw(el);obarShow();return;}
  if(o.t==='tx'){
    const d=el&&el.querySelector(`.k91-tx[data-id="${o.id}"]`);
    delete o._t0;
    if(a==='ff'){ffPop(bt,o,d);return;}
    obPush(s);
    if(a==='fs-'||a==='fs+'){const f0=o.fs;o.fs=clamp(o.fs*(a==='fs+'?1.15:1/1.15),.006,.09);ED.tx.fs=o.fs;if(d)d.style.fontSize=(o.fs*el.clientHeight).toFixed(2)+'px';txFit(el,o,d,o.fs/f0);}
    else if(a==='b'||a==='u'||a==='s'||a==='hx'){   /* v140 : seulement les mots choisis, s'il y en a */
      const def=a==='b'&&!!o.bold;const sel=txFmt(o,d,P=>{const W=P.filter(r=>r.t.trim()),on=!(W.length?W:P).every(r=>a==='b'&&r.b==null?def:r[a]);
        P.forEach(r=>{if(a==='hx'){delete r.h;delete r.hc;}else if(a==='b')r.b=on;else if(on)r[a]=ED.cl;else delete r[a];});});
      if(a==='b'){o.bold=o.rich.every(r=>r.b);if(!sel)ED.tx.bold=o.bold;if(d)d.style.fontWeight=o.bold?(o.g?'700':'800'):'400';}
      txHug(el,o);txSave();edSave();if(ED.editId!==o.id)edDraw(el);obarShow();return;}
    else if(a==='bg'){o.bg=o.bg?null:'#ffffff';ED.tx.bg=o.bg;if(d)d.style.background=o.bg||'';}
    txSave();edSave();if(ED.editId!==o.id)edDraw(el);obarShow();refocus(o);
  }
}
/* v136 : A− / A+ → le cadre du texte suit la taille des lettres (plus de grand cadre vide autour d'un petit mot) */
function txFit(el,o,d,k){
  if(!el||!o||!(k>0))return;if(o.lh)o.lh*=k;if(o.wr)o.wr*=k;if(o.wm)o.wm*=k;
  if(!d){o.h=Math.max(.008,o.h*k);return;}
  if(o.lh)d.style.lineHeight=(o.lh*el.clientHeight).toFixed(1)+'px';txHug(el,o,d);
}
/* v209 : le cadre a toujours EXACTEMENT la taille du texte, en largeur et en hauteur, pendant qu'on écrit, efface, change la taille ou la police.
   o.np = aucune ligne trop longue → jamais de retour à la ligne, à n'importe quel zoom ; o.wr = largeur où le texte passe à la ligne (paragraphe du PDF) ;
   o.wm = largeur choisie à la main avec les poignées des côtés (elle est respectée). */
function txHug(el,o,d){
  if(!el||!o||o.t!=='tx')return;d=d||el.querySelector(`.k91-tx[data-id="${o.id}"]`);const pb=el.getBoundingClientRect();if(!d||!pb.width||!pb.height)return;
  const st=d.style,hs=[...d.querySelectorAll('.k91-h,.k93-ph')];hs.forEach(x=>x.style.display='none');
  const mx=Math.max(.02,1-o.x-.004),lim=Math.min(mx,o.wm||o.wr||mx),min=(o.fs*pb.height*.45+2)/pb.width;
  st.minHeight='0';st.height='auto';st.whiteSpace='pre';st.width='max-content';const nat=d.getBoundingClientRect().width*1.004/pb.width+.0008;
  if(nat<=lim){o.np=1;o.w=clamp(o.wm||nat,min,mx);}
  else{delete o.np;st.whiteSpace='';st.width=lim*100+'%';
    if(o.wm)o.w=lim;else{const r=D.createRange();r.selectNodeContents(d);const L=d.getBoundingClientRect().left,cs=getComputedStyle(d);let R=0;[...r.getClientRects()].forEach(q=>{if(q.width&&q.right>R)R=q.right;});
      o.w=clamp(((R-L)*1.006+parseFloat(cs.paddingRight))/pb.width+.001,min,lim);}}
  st.whiteSpace=o.np?'pre':'';st.width=o.w*100+'%';let hp=d.getBoundingClientRect().height;
  /* le navigateur ajoute un retour à la ligne invisible après « Entrée » : il ne compte pas */
  {let t='';(function walk(x){for(const c of x.childNodes){if(c.nodeType===3)t+=c.data;else if(c.nodeName==='BR')t+='\n';else if(!(c.classList&&(c.classList.contains('k91-h')||c.classList.contains('k93-ph'))))walk(c);}})(d);
    const lh=parseFloat(getComputedStyle(d).lineHeight)||o.fs*pb.height*1.25;if(/\n$/.test(t)){if(o.np){if(hp>=t.split('\n').length*lh*.95)hp-=lh;}
      else{const r=D.createRange();r.selectNodeContents(d);const Y=[...r.getClientRects()].filter(q=>q.width).map(q=>q.top),cs=getComputedStyle(d);if(Y.length)hp=Math.min(hp,(Math.round((Math.max(...Y)-Math.min(...Y))/lh)+1+(/\n\n$/.test(t)?1:0))*lh+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom));}}}
  o.h=Math.max(.008,hp/pb.height);st.minHeight=o.h*100+'%';st.height=o.h*100+'%';
  hs.forEach(x=>x.style.display='');if($('k93-obar'))requestAnimationFrame(obarPlace);
}
function txHugOn(el,o){txHug(el,o);const f=o.fam&&fontReady(o.fam);refPaint(el);if(f&&!f.ok)f.p.then(()=>{if(edList(el.dataset.doc).includes(o)){txHug(el,o);edSave();refPaint(el);}});}
function refocus(o){if(ED.editId!==o.id)return;const d=D.querySelector(`.k91-o[data-id="${o.id}"]`),t=d&&(o.t==='note'?d.querySelector('.k91-note-t'):d);if(t)setTimeout(()=>{t.focus({preventScroll:true});caretEnd(t);},0);}
function caretEnd(t){try{const r=D.createRange();r.selectNodeContents(t);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);}catch(e){}}
/* v101 : couleur / gras d'un texte du PDF = tout le texte (les morceaux avaient leur propre couleur et gardaient l'ancienne) */
function richAll(o,d,k,val){if(!o.rich)return;const ed=ED.editId===o.id&&d;if(ed)o.rich=richRead(d);o.rich.forEach(r=>{if(val==null)delete r[k];else r[k]=val;});if(ed){const H=[...d.querySelectorAll('.k91-h')];d.innerHTML=richHtml(o.rich);H.forEach(h=>d.appendChild(h));}}
function setColor(s,c){
  const o=s.o,el=pageEl(s.doc,o.p);obPush(s);
  if(o.t==='tx'){delete o._t0;const d=el&&el.querySelector(`.k91-tx[data-id="${o.id}"]`);
    if(ED.editId===o.id&&d&&txRange(d)){txFmt(o,d,P=>P.forEach(r=>{r.c=c;}));edSave();return;}   /* v140 : couleur des mots choisis seulement */
    o.color=c;ED.tx.color=c;txSave();if(d)d.style.color=c;richAll(o,d,'c',null);edSave();if(ED.editId!==o.id&&el)edDraw(el);refocus(o);return;}
  o.c=c;if(o.t==='hl'){ED.c=c;SS('kp_k91_c',c);}else if(o.t==='note'){ED.nc=c;SS('kp_k93_nc',c);}else{ED.cl=c;SS('kp_k91_cl',c);}
  edSave();if(el){if(ED.editId===o.id&&o.t==='note'){const n=el.querySelector(`.k91-note[data-id="${o.id}"]`);if(n)n.style.setProperty('--nc',c);refocus(o);}else edDraw(el);if(TDon(s.doc))tdPage(el);}
}
function ffPop(btn,o,d){
  D.querySelectorAll('.k93-fpop').forEach(x=>x.remove());
  const m=D.createElement('div');m.className='k91-pop k93-fpop';
  m.innerHTML=TXF.map(f=>`<button data-ff="${f[0]}" class="${o.ff===f[0]?'on':''}" style="font-family:${f[2].replace(/"/g,"'")}">${esc(f[1])}<small>Aa Bb 123</small></button>`).join('');
  handFont();D.body.appendChild(m);place(m,btn);
  m.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();});
  m.addEventListener('click',e=>{const b=e.target.closest('[data-ff]');if(!b)return;const s=selObj();if(s)obPush(s);o.ff=b.dataset.ff;ED.tx.ff=o.ff;txSave();
    if(d)d.style.fontFamily=ffCss(o.ff);const el=d&&d.closest('.ca-page,.kst-pg');if(el)txHug(el,o,d);edSave();m.remove();if(el&&ED.editId!==o.id)edDraw(el);obarShow();refocus(o);});
  outsideClose(m,btn);
}

/* barre d'outils « Modifier » */
const TOOLS=[['sel','arrow_selector_tool','Sélectionner (texte, surlignages, notes…)'],['hl','ink_highlighter','Surligner'],['bd','format_bold','Gras'],['ul','format_underlined','Souligner'],['st','strikethrough_s','Barrer'],['ct','edit_square','Modifier le texte et les photos déjà dans le document (clique dessus)'],['wo','ink_eraser','Effacer des mots (cache blanc)'],['tx','title','Écrire du texte'],['pen','stylus','Stylo'],['note','sticky_note_2','Note'],['zoom','zoom_out_map','Agrandir une image / une zone'],['img','add_photo_alternate','Ajouter une image'],['er','delete_sweep','Gomme (clique ou glisse sur une modification)']];
function edToolbar(){
  let tb=$('k91-edtb');ctFrames();if(window.kcRailUi)window.kcRailUi();
  /* v225 : quitter « Modifier » (✓, bouton, double-clic, fermeture…) range toujours l'outil : souris normale. ED.last garde le dernier outil pour la prochaine fois */
  if(!ED.on){ED.tool='sel';ED.back=null;if(WMK)WMK.style.display='none';
    if(tb&&!tb.classList.contains('k91-out')){tb.classList.add('k91-out');setTimeout(()=>tb.remove(),220);}D.querySelectorAll('#ca-viewer,#kst').forEach(v=>{v.classList.remove('k91-ed-on');v.removeAttribute('data-k91tool');});if(window.kcAnnVue)window.kcAnnVue.edit();D.querySelectorAll('.k93-ipop,.k94-pal').forEach(x=>x.remove());return;}
  const v=HOST();if(!v)return;v.classList.add('k91-ed-on');v.dataset.k91tool=ED.tool;if(window.kcAnnVue)window.kcAnnVue.edit();
  if(tb&&tb.classList.contains('k91-out')){tb.remove();tb=null;}
  const fresh=!tb;
  if(!tb){tb=D.createElement('div');tb.id='k91-edtb';tb.className='k91-edtb';(v.id==='kst'?v:v.querySelector('.ca-body')).appendChild(tb);
    tb.addEventListener('pointerdown',e=>{if(!e.target.closest('input'))e.preventDefault();});
    tb.addEventListener('click',e=>{
      const x=e.target.closest('[data-ccx]');if(x){e.stopPropagation();ccDel(x.dataset.cck,x.dataset.ccx);edToolbar();return;}
      const add=e.target.closest('[data-cpal]');if(add){const kind=add.dataset.cpal;const cur=kind==='note'?ED.nc:ED.tool==='tx'?ED.tx.color:kind==='ink'?ED.cl:ED.c;
        palPop(add,kind,cur,c=>{tbColor(c);},kind==='hl'?{o:ED.o,onInt:v=>{ED.o=v;SS('kp_k91_o',v);}}:ED.tool==='pen'?{w:ED.w,onW:w=>{ED.w=w;SS('kp_k91_w',w);}}:{});return;}
      const ec=e.target.closest('[data-ec]');if(ec){tbColor(ec.dataset.ec);return;}
      const elv=e.target.closest('[data-el]');if(elv){setLvl(+elv.dataset.el);const s=selObj(),lm=lastMk();const o=s&&s.o.t==='hl'?s.o:lm;if(o){o.o=ED.o;edSave();edDrawAll();}edToolbar();if(s)obarShow();return;}
      const b=e.target.closest('[data-et],[data-ea]');if(!b||b.disabled)return;
      /* v94 : re-cliquer sur l'outil déjà choisi = le lâcher (retour à « Sélectionner ») */
      if(b.dataset.et){if(b.dataset.et==='img'){pickImage();return;}const t=b.dataset.et;
        {const s=ED.editId&&TXTOOL.includes(t)?selObj():null,d=s&&s.o.t==='tx'&&D.querySelector(`.k91-tx[data-id="${s.o.id}"]`);if(d&&txRange(d)){txTool(s.doc,s.o,d,null,t);obarShow();return;}}   /* mots choisis dans un texte qu'on écrit */
        ED.tool=ED.tool===t&&t!=='sel'?'sel':t;toolKeep();if(ED.selId)edSelect(null);D.querySelectorAll('.k94-pal').forEach(x=>x.remove());edToolbar();}
      else{const a=b.dataset.ea;if(a==='undo')edUndo(false);else if(a==='redo')edUndo(true);else if(a==='close'){edFinish();if(ED.selId)edSelect(null);ED.on=false;edToolbar();edBtn();}
        else if(a==='int')intPop(b);else if(a==='pw'){ED.w=+b.dataset.w;SS('kp_k91_w',ED.w);edToolbar();}}});
  }
  const kind=ED.tool==='note'?'note':isInk()?'ink':'hl',cur=kind==='note'?ED.nc:ED.tool==='tx'?ED.tx.color:kind==='ink'?ED.cl:ED.c;
  tb.classList.toggle('k91-fresh',fresh);
  /* v94 : intensité et épaisseur sont dans la palette → barre plus simple */
  const extra=kind==='hl'&&!['tx','note'].includes(ED.tool)?lvlHtml('data-el'):'';
  tb.innerHTML=TOOLS.map((t,k)=>`<button data-et="${t[0]}" class="${ED.tool===t[0]?'on':''}" title="${t[2]}" style="--i:${k}"><span class="ms">${t[1]}</span></button>`).join('')
    +`<span class="k91-sep"></span><span class="k91-pal" title="${kind==='ink'?'Couleur de l’encre':kind==='note'?'Couleur des notes':'Couleur du surligneur'}">${swatchHtml(kind,cur,'data-ec')}</span>${extra}
    <span class="k91-sep"></span><button data-ea="undo" title="Annuler (Ctrl/⌘ + Z)"><span class="ms">undo</span></button><button data-ea="redo" title="Rétablir (Ctrl/⌘ + Maj + Z)"><span class="ms">redo</span></button>
    <button data-ea="close" class="k91-tbx" title="Terminer"><span class="ms">check</span>Terminé</button>`;
  edTbState();
}
function tbColor(c){
  if(ED.tool==='note'){ED.nc=c;SS('kp_k93_nc',c);}
  else if(ED.tool==='tx'){ED.tx.color=c;txSave();}
  else if(isInk()){ED.cl=c;SS('kp_k91_cl',c);}
  else{ED.c=c;SS('kp_k91_c',c);if(!['hl'].includes(ED.tool)){ED.tool='hl';toolKeep();}}
  /* une couleur choisie alors qu'un de mes effets est sélectionné → il prend cette couleur */
  const s=selObj(),k=ED.tool==='note'?['note']:isInk()?['ul','st','pen','tx']:['hl'];if(s&&k.includes(s.o.t)){setColor(s,c);obarShow();}
  /* v138 : sinon la couleur sert au PROCHAIN surlignage — celui déjà fait garde la sienne (avant, v132 : le dernier changeait aussi).
     Pour recolorer une marque déjà posée : flèche « Sélectionner », clic dessus, puis la couleur. */
  edToolbar();
}
function lastMk(){const L=ED.lastMk;if(!L||Date.now()-L.t>180000)return null;return edList(L.doc).find(x=>x.id===L.id)||null;}
function edDrawAll(){D.querySelectorAll(PGSEL).forEach(p=>{if(p.dataset.doc&&p.querySelector('.k91-ed'))edDraw(p);});}
const LVLS=[[.25,'Léger'],[.45,'Normal'],[.65,'Foncé'],[.9,'Très foncé']];
function lvlHtml(attr){return '';   /* v135 : « enlève les carrés bleus » (4 niveaux d'intensité) — l'intensité reste réglable dans la palette */
  return `<span class="k132-lv" title="Intensité de la couleur">${LVLS.map(([v,n])=>`<button type="button" ${attr}="${v}" class="${Math.abs(ED.o-v)<.08?'on':''}" title="${n}" aria-label="${n}" style="--o:${Math.min(1,v*1.8)};--c:${ED.c}"><i></i></button>`).join('')}</span>`;}
function setLvl(v){ED.o=v;SS('kp_k91_o',v);}
function lvlOnWords(el,ws){const doc=el.dataset.doc,p=+el.dataset.p;edPush(doc);edList(doc).filter(m=>m.p===p&&m.t==='hl'&&m.rects&&ws.some(w=>hitW(m,w))).forEach(m=>{m.o=ED.o;});edSave();edDrawPage(doc,p);}
function intPop(btn){
  D.querySelectorAll('.k93-ipop').forEach(x=>x.remove());
  const m=D.createElement('div');m.className='k91-pop k93-ipop';
  m.innerHTML=`<div class="k93-iph">Intensité du surligneur</div><div class="k93-iprev"><span style="background:${ED.c};opacity:${ED.o}">Exemple de texte</span></div><input type="range" min="15" max="95" value="${Math.round(ED.o*100)}"><div class="k93-ipb">${[[.3,'Léger'],[.45,'Normal'],[.65,'Marqué'],[.85,'Fort']].map(([v,n])=>`<button data-v="${v}" class="${Math.abs(ED.o-v)<.03?'on':''}">${n}</button>`).join('')}</div>`;
  D.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.left=Math.round(clamp(r.left+r.width/2-m.offsetWidth/2,8,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.round(r.top-m.offsetHeight-10)+'px';
  const set=v=>{ED.o=v;SS('kp_k91_o',v);m.querySelector('.k93-iprev span').style.opacity=v;m.querySelector('input').value=Math.round(v*100);m.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',Math.abs(v-b.dataset.v)<.03));const i=$('k91-edtb')&&$('k91-edtb').querySelector('.k91-int');if(i)i.style.setProperty('--o',v);};
  m.addEventListener('pointerdown',e=>e.stopPropagation());
  m.querySelector('input').addEventListener('input',e=>set(+e.target.value/100));
  m.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)set(+b.dataset.v);});
  outsideClose(m,btn);
}
function edBtn(){['k91-edb','k94-stedb'].forEach(i=>{const b=$(i);if(b)b.classList.toggle('on',ED.on);});}

/* ═════════════════════ 4. Souris : sélection, outils, objets ═════════════════════ */
let PD=null,justSel=0,justObj=0,HV=null,DSEQ=0,USEQ=0,LASTD={id:null,t:0,x:0,y:0};
D.addEventListener('pointerup',()=>{USEQ=DSEQ;},true);
function pagePt(el,e){const b=el.getBoundingClientRect();return {x:clamp((e.clientX-b.left)/b.width,0,1),y:clamp((e.clientY-b.top)/b.height,0,1),b};}
/* surlignage / gras / souligné / barré / effacé sous un point (le plus récent d'abord) */
/* v162 : le cache laissé par une photo / un texte déplacé ne se sélectionne plus (« carré bleu au milieu ») */
function marksAll(doc,p,x,y){const L=edList(doc),out=[];for(let i=L.length-1;i>=0;i--){const o=L[i];if(o.p===p&&o.rects&&['hl','bd','ul','st','wo'].includes(o.t)&&!(o.t==='wo'&&twin(doc,o))&&o.rects.some(r=>x>=r[0]-.002&&x<=r[2]+.002&&y>=r[1]-.0015&&y<=r[3]+.0015))out.push(o);}return out;}
/* v93 : outil en main → ce type d'abord ; sinon le surlignage d'abord ; re-cliquer au même endroit → l'effet suivant (gras, souligné…) */
function marksAt(doc,p,x,y,pref){
  const A=marksAll(doc,p,x,y);if(!A.length)return null;
  if(pref){const m=A.find(o=>o.t===pref);if(m)return m;}
  const ord=['hl','ul','st','bd','wo'],S=A.slice().sort((a,b)=>ord.indexOf(a.t)-ord.indexOf(b.t));
  const k=S.findIndex(o=>o.id===ED.selId);return k>=0?S[(k+1)%S.length]:S[0];
}
function eraseAt(el,e){
  const doc=el.dataset.doc,p=+el.dataset.p,pt=pagePt(el,e);
  const ob=D.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest&&n.closest('.k91-tx,.k91-img,.k91-note,.k91-pen')).find(Boolean);
  const id=ob&&ob.dataset.id||(marksAt(doc,p,pt.x,pt.y)||{}).id;
  if(id){edDel(doc,id,true);return true;}
  if(!el._nhB){el._nhB=1;natIn(doc,p,[[pt.x-.002,pt.y-.002,pt.x+.002,pt.y+.002]]).then(F=>F.length?natOff(doc,p,[F[0]],true):0,()=>0).finally(()=>{el._nhB=0;});}   /* v209 : gomme sur un surlignage du PDF */
  return false;
}
async function onDown(e){
  const V=VV();if(!V||e.button!==0||!(e.target&&e.target.closest))return;
  const el=pageOf(e.target);if(!el)return;
  if(V.placing)return;   /* « Ajouter un passage » : c'est cours-annales.js qui trace */
  const seq=++DSEQ;
  if(e.target.closest('.ca-mkx,.k166-b,.ca-qdl button,#k91-selbar,#k93-obar,.k91-tx.editing,.k91-note.editing .k91-note-t')&&!e.target.closest('.k91-tx.editing .k91-h'))return;
  const doc=el.dataset.doc,pt=pagePt(el,e);
  /* gomme : un clic ou un glissé sur une modification la supprime */
  if(ED.on&&ED.tool==='er'){e.preventDefault();eraseAt(el,e);PD={k:'er',el,doc,id:e.pointerId,moved:false,x0:pt.x,y0:pt.y};return;}
  /* objet (texte, image, note, trait) : sélectionner, déplacer, redimensionner */
  const ob=ED.on&&ED.tool==='ct'&&e.altKey&&!e.target.closest('.k91-h')?null:e.target.closest('.k91-tx,.k91-img,.k91-note,.k91-pen');   /* v225 : Option = toujours un cadre */
  if(ob){
    const o=edList(doc).find(x=>x.id===ob.dataset.id);if(!o)return;
    /* double-clic (détecté à la main : l'objet est redessiné entre les deux clics) → écrire / voir en grand */
    const ro=roObj(o);   /* v227 : en lecture on ne déplace plus, on ne réécrit plus : on choisit des mots, on lit */
    const now=Date.now(),dbl=LASTD.id===o.id&&now-LASTD.t<450&&Math.hypot(e.clientX-LASTD.x,e.clientY-LASTD.y)<8;LASTD={id:o.id,t:now,x:e.clientX,y:e.clientY};
    if(ro){
      if(dbl&&o.t==='img'){e.preventDefault();LASTD.id=null;justObj=Date.now();lightbox(o.src);return;}
      if(ED.selId)edSelect(null);
      if(o.t==='tx'){e.preventDefault();const d=e.target.closest('.k91-tx'),K=txToks(d),i=K.length?txTok(K,e.clientX,e.clientY):-1;if(i>=0)PD={k:'tw',ro:1,el,doc,o,K,i0:i,i1:i,x0:pt.x,y0:pt.y,moved:false,id:e.pointerId};return;}
      pageDown(e,el,doc,pt,seq);return;}
    if((dbl||(ED.on&&ED.tool==='ct'&&o.t==='tx'&&ED.editId!==o.id))&&!e.target.closest('.k91-h')){e.preventDefault();LASTD.id=null;justObj=Date.now();if(o.t==='tx'&&ED.on&&TXTOOL.includes(ED.tool)){const c=CLK;CLK=null;if(c&&c.id===o.id)undoClk(c);ED.back=ED.tool;ED.tool='ct';edToolbar();const o2=edList(doc).find(x=>x.id===o.id);if(o2){txEdit(el,o2);ctCaret(el,o2,pt.x,pt.y);}}
      else if(o.t==='tx'){txEdit(el,o);ctCaret(el,o,pt.x,pt.y);}else if(o.t==='note')noteEdit(el,o);else if(o.t==='img')lightbox(o.src);obarShow();return;}
    const inTool=ED.on&&!e.target.closest('.k91-h');
    /* v162 : surligneur, gras, souligné, barré sur un texte ajouté → ses mots ; sur une image → on surligne dessus */
    if(inTool&&o.t==='tx'&&TXTOOL.includes(ED.tool)&&o.text){e.preventDefault();if(ED.selId)edSelect(null);const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`),K=d?txToks(d):[],i=txTok(K,e.clientX,e.clientY);justObj=Date.now();if(i>=0)PD={k:'tw',el,doc,o,K,i0:i,i1:i,x0:pt.x,y0:pt.y,moved:false,id:e.pointerId};return;}
    if(inTool&&o.t==='img'&&['hl','ul','st','wo','zoom','pen'].includes(ED.tool)){if(ED.selId)edSelect(null);pageDown(e,el,doc,pt,seq,o);return;}
    const hnd=e.target.closest('.k91-h');
    /* en lecture : un clic sur un texte / une photo reliés à une question y va ; on ne l'attrape que si on le déplace */
    const lz=!ED.on&&!hnd&&ED.selId!==o.id&&(o.t==='tx'||o.t==='img')&&!!refAt(el,pt.x,pt.y,o.t==='tx'?o:null);
    if(ED.selId!==o.id&&!lz)edSelect(doc,o.id);
    PD={k:'obj',el,doc,o,h:hnd?hnd.dataset.h:null,x0:pt.x,y0:pt.y,ox:o.x,oy:o.y,ow:o.w,oh:o.h,pts0:o.pts?o.pts.map(q=>q.slice()):null,moved:false,id:e.pointerId,pushed:false,lz,att:o.t==='tx'&&hnd&&hnd.dataset.h!=='mv'?[]:attList(doc,o),b0:obox(o)};
    e.preventDefault();return;
  }
  /* v94 : un clic ailleurs pendant qu'on écrit (ou avec un texte / une note sélectionné) = juste terminer / désélectionner, jamais une nouvelle note */
  const wasBusy=!!ED.editId||!!(ED.selId&&selObj()&&['tx','note'].includes(selObj().o.t));
  if(ED.editId)edFinish();
  if(ED.on&&(ED.tool==='tx'||ED.tool==='note')){
    e.preventDefault();if(ED.selId)edSelect(null);
    if(wasBusy){justObj=Date.now();return;}
    /* outil à usage unique : après avoir posé le texte / la note, on revient à « Sélectionner » (re-choisir T ou la note pour en poser une autre) */
    const t=ED.tool;ED.tool='sel';toolKeep();edToolbar();
    if(t==='tx')newText(el,pt.x,pt.y);else newNote(el,pt.x,pt.y);justObj=Date.now();return;}
  if(ED.on&&ED.tool==='ct'){e.preventDefault();if(ED.selId)edSelect(null);if(wasBusy&&!e.altKey){justObj=Date.now();return;}const pd=PD={k:'ct',el,doc,id:e.pointerId,moved:false,x0:pt.x,y0:pt.y,T:null,fr:null,alt:e.altKey};if(!e.altKey)ctList(el).then(L=>{pd.fr=ctHit(L,pt.x,pt.y,'tx')||ctHit(L,pt.x,pt.y,'im');});return;}
  pageDown(e,el,doc,pt,seq);
}
async function pageDown(e,el,doc,pt,seq,onImg){
  const T=liveT(el,await pageText(doc,+el.dataset.p));
  if(USEQ>=seq||(PD&&PD.id===e.pointerId))return;   /* le bouton est déjà relâché : pas de sélection fantôme */
  const free=e.altKey||(ED.on&&(ED.tool==='zoom'||ED.tool==='pen'));
  PD={k:ED.on&&ED.tool==='pen'?'pen':free?'rect':'txt',el,doc,T,x0:pt.x,y0:pt.y,moved:false,id:e.pointerId,pts:[[pt.x,pt.y]],up:false,onImg};
  if(PD.k==='txt'&&T){PD.i0=nearWord(T,pt.x,pt.y,aimW(el,pt.x,pt.y,e.pointerType==='touch'));PD.near=PD.i0>=0;if(PD.near)PD.l0=T.lines[T.words[PD.i0].li];
    const tb=T.words.length&&!onImg?trBox(el,e.clientX,e.clientY):null;if(tb){const i=trTok(trToks(el,tb).K,pt.x,pt.y,pt.b.width/pt.b.height);if(i>=0){PD.near=true;PD.tb=tb;PD.t0=i;PD.k='txt';}}
    if(!PD.near){PD.k='rect';ocrSoon(el,pt);}}
  else if(PD.k==='txt')PD.k='rect';
}
D.addEventListener('pointerdown',onDown);
D.addEventListener('pointermove',onMove,{passive:false});
D.addEventListener('pointerup',onUp);
D.addEventListener('pointercancel',()=>{const d=PD;PD=null;dragEnd();if(d&&d.moved&&(d.k==='rect'||d.k==='ct'))selClear();if(d&&d.k==='obj'&&d.moved){unslide(d.el,d.o);edSave();edDraw(d.el);obarShow();}D.querySelectorAll('.k101-gh').forEach(x=>x.remove());});
/* v136 : le curseur dit ce qui va se passer — sur des mots : barre de texte (on sélectionne des phrases) ;
   ailleurs : flèche (on trace un cadre rectangulaire) */
const CURT=['sel','hl','bd','ul','st'];let CURP=null,CURQ=0;
function curOff(el){if(el)el.classList.remove('k136-tx','k136-fr');if(WMK&&!ctOn())WMK.style.display='none';}
/* v190 : la souris reste un instant sur une page où une image cache un ancien texte → les vrais mots sont lus tout de suite */
let HDT=0;function hidSoon(el){clearTimeout(HDT);HDT=setTimeout(async()=>{if(CURP!==el||!(el.dataset.r||el.dataset.done))return;const T=await pageText(el.dataset.doc||'study',+el.dataset.p);if(T&&T.hid.length&&CURP===el)ocrPage(el,T.hid);},350);}
/* v212 : LA FORMULE VIVANTE — bouton ƒ à côté de la formule survolée ; la zone part en image si le texte ne suffit pas (fractions, exposants) */
let FXB=null,FXK='';
const fxOff=()=>{if(FXB){FXB.remove();FXB=null;}FXK='';};
async function fxOpen(el,z,txt){fxOff();if(!window.kcFormule)return;const b=el.getBoundingClientRect(),h=z[3]-z[1],zz=[z[0]-.01,z[1]-Math.min(.02,h*.7),z[2]+.01,z[3]+Math.min(.02,h*.7)],img=window.kcShot?window.kcShot(el,zz):'';
  let ctx='';try{const T=await liveText(el),L=T.lines.filter(l=>l.y1>z[1]-.09&&l.y0<z[3]+.12);ctx=L.map(l=>l.t).join('\n');if(!txt){const s=T.lines.filter(l=>(l.y0+l.y1)/2>z[1]&&(l.y0+l.y1)/2<z[3]&&l.x1>z[0]&&l.x0<z[2]);if(s.length===1)txt=window.kcFxFind(s[0].t);}}catch(e){}
  window.kcFormule({txt,img,ctx,course:exCourse(el),rect:{left:b.left+z[0]*b.width,right:b.left+z[2]*b.width,top:b.top+z[1]*b.height,bottom:b.top+z[3]*b.height}});}
function fxHover(el,T,pt){
  const l=T&&lineAim(T,pt.x,pt.y);if(!l||pt.x<l.x0-.03||pt.x>l.x1+.06||pt.y<l.y0-l.h*.4||pt.y>l.y1+l.h*.4){fxOff();return;}
  const k=el.dataset.doc+el.dataset.p+':'+l.y0+l.x0;if(FXK===k)return;fxOff();if(!window.kcMaths||!window.kcMaths())return;if(l._fx==null)l._fx=!window.kcFxFind?'':window.kcFxFind(l.t)||(/^\S{1,9}(\s?\(\S\))?\s*=$/u.test(l.t.trim())?'=':'');if(!l._fx)return;   /* « v = » seul : fraction écrite au-dessus et en dessous → image */
  const b=el.getBoundingClientRect(),x=D.createElement('button');x.id='k212-fx';x.type='button';x.innerHTML='<span class="ms">function</span>Faire vivre';x.style.left=Math.min(innerWidth-130,b.left+l.x1*b.width+8)+'px';x.style.top=(b.top+(l.y0+l.y1)/2*b.height-15)+'px';
  x.onclick=e=>{e.stopPropagation();const h=l.y1-l.y0,big=l._fx==='=';fxOpen(el,big?[l.x0,l.y0-h*1.3,Math.min(1,l.x1+.3),l.y1+h*1.3]:[l.x0,l.y0,l.x1,l.y1],big?'':l._fx);};D.body.appendChild(x);FXB=x;FXK=k;}
D.addEventListener('wheel',fxOff,{passive:true,capture:true});D.addEventListener('scroll',fxOff,{passive:true,capture:true});D.addEventListener('pointerdown',e=>{if(FXB&&!FXB.contains(e.target))fxOff();},true);
function curHover(e){
  if(e.pointerType==='touch'||e.buttons)return;
  const el=pageOf(e.target);
  if(FXB&&!el&&!FXB.contains(e.target))fxOff();
  if(CURP&&CURP!==el)curOff(CURP);if(el&&CURP!==el)hidSoon(el);CURP=el;
  if(!el)return;
  if((ED.on&&!CURT.includes(ED.tool))||!(el.dataset.r||el.dataset.done)||e.target.closest('.k91-o,.k91-h,.k91-selbar')){curOff(el);return;}
  const pt=pagePt(el,e),q=++CURQ;
  liveText(el).then(T=>{
    if(q!==CURQ||CURP!==el||!T)return;
    const on=e.altKey?false:nearWord(T,pt.x,pt.y,aimW(el,pt.x,pt.y))>=0||!!trBox(el,e.clientX,e.clientY);wordMark(el,e.altKey?null:T,pt.x,pt.y);
    el.classList.toggle('k136-tx',on);el.classList.toggle('k136-fr',!on);fxHover(el,T,pt);
    if(!on)ocrSoon(el,pt);
  });
}
/* v136 : PDF zoomé + glisser à deux doigts vers la gauche / droite → on ne revient plus à la page d'avant (geste « retour » du navigateur) */
function hScroller(t,stop){for(let n=t;n&&n!==stop.parentElement;n=n.parentElement){if(n.nodeType!==1)continue;if(n.scrollWidth>n.clientWidth+1){const ox=getComputedStyle(n).overflowX;if(ox==='auto'||ox==='scroll')return n;}}return null;}
D.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*.6||!e.deltaX)return;
  const host=e.target&&e.target.closest&&e.target.closest('#ca-viewer,#kst');if(!host)return;
  const sc=hScroller(e.target,host);
  /* v138 : PDF pas zoomé (rien à faire défiler de côté) → le geste « retour » marche : il ramène à la liste, dans le site */
  if(host.id==='ca-viewer'&&(!sc||sc.scrollWidth-sc.clientWidth<24))return;
  if(sc){const max=sc.scrollWidth-sc.clientWidth;if(e.deltaX<0&&sc.scrollLeft>0.5)return;if(e.deltaX>0&&sc.scrollLeft<max-.5)return;}
  e.preventDefault();   /* au bord (ou rien à faire défiler) : le geste s'arrête ici */
},{passive:false,capture:true});
let OMR=0;
/* v142 : une image (ou un texte) qu'on descend passe sur la page suivante dès que son milieu sort de la page (et pareil vers le haut) */
function objPage(e,o,dx,dy){
  const el=PD.el,ny=PD.oy+dy,nx=PD.ox+dx,cy=ny+(o.h||0)/2,d=cy>1.004?1:cy<-.004?-1:0;PD.el0=el;el.classList.add('k142-over');if(!d)return el;
  const el2=pageEl(PD.doc,o.p+d);if(!el2)return el;
  const b=el.getBoundingClientRect(),b2=el2.getBoundingClientRect();if(!b2.width)return el;
  const sx=b.width/b2.width,sy=b.height/b2.height;
  o.w*=sx;if(o.wr)o.wr*=sx;if(o.wm)o.wm*=sx;if(o.h)o.h*=sy;if(o.fs)o.fs*=sy;PD.ow=o.w;PD.oh=o.h;
  PD.ox=o.x=(b.left+nx*b.width-b2.left)/b2.width;PD.oy=o.y=(b.top+ny*b.height-b2.top)/b2.height;PD.x0=(e.clientX-b2.left)/b2.width;PD.y0=(e.clientY-b2.top)/b2.height;
  o.p=+el2.dataset.p;PD.el=el2;el.classList.remove('k142-over');el2.classList.add('k142-over');edDraw(el);edDraw(el2);return el2;
}
/* près du bord de l'écran, le document défile tout seul pendant qu'on déplace */
/* v235 : il ne part QUE dans le sens de la main (dir), au bord même du cadre (26 px), et s'arrête dès que la main revient ou lâche.
   Avant : souris dans les 70 premiers pixels = la page remontait toute seule, même en descendant. La molette marche aussi pendant le geste. */
let DSC=0,DSE=null;
const DSB=26;
function dragDir(d,y){if(d.ly==null){d.ly=y;d.dir=0;return;}const k=y-d.ly;if(!k)return;if(Math.sign(k)===d.dir||Math.abs(k)>=3){d.dir=Math.sign(k);d.ly=y;}}
function dragPush(doc,d,y){const sc=scrollerOf(doc);if(!sc)return null;const r=sc.getBoundingClientRect(),b=Math.min(r.bottom,innerHeight),t=Math.max(r.top,0),n=d.dir>0&&y>b-DSB?y-b+DSB:d.dir<0&&y<t+DSB?y-t-DSB:0;return n?{sc,v:Math.sign(n)*Math.min(14,1.5+Math.abs(n)/3)}:null;}
function dragScroll(e){DSE=e;if(DSC)return;const step=()=>{DSC=0;if(!PD||PD.k!=='obj'&&PD.k!=='rect'||!DSE)return;const q=dragPush(PD.doc,PD,DSE.clientY);if(!q)return;
  const t=q.sc.scrollTop;q.sc.scrollTop+=q.v;if(q.sc.scrollTop===t)return;doMove(DSE);if(!DSC)DSC=requestAnimationFrame(step);};DSC=requestAnimationFrame(step);}
function dragStop(){cancelAnimationFrame(DSC);DSC=0;DSE=null;D.body.classList.remove('k235-drag');}
addEventListener('blur',()=>{if(PD&&PD.moved&&PD.k==='rect')DSE=null;});
/* v160 : déplacement fluide — une mise à jour par image affichée, l'objet glisse sur son propre calque (transform), la barre d'outils se cache pendant le geste.
   Avant : à chaque pixel de souris, la page entière était re-mesurée et la barre replacée. */
let MVR=0,MVE=null;
function onMove(e){
  if(!PD||e.pointerId!==PD.id){hoverTr(e);curHover(e);return;}
  if(e.pointerType==='mouse'&&!e.buttons){if(PD.moved)onUp(e);else{PD=null;dragEnd();}return;}   /* v235 : bouton relâché hors de la fenêtre → le geste se termine, la souris n'est plus coincée */
  if(!PD.moved||!['obj','ct','rect','txt'].includes(PD.k)){doMove(e);return;}
  e.preventDefault();MVE=e;if(!MVR)MVR=requestAnimationFrame(moveNow);
}
function moveNow(){MVR=0;const e=MVE;MVE=null;if(e&&PD)doMove(e);}
function dragEnd(){dragStop();cancelAnimationFrame(MVR);MVR=0;MVE=null;liveEnd();D.body.classList.remove('k160-drag');}
/* pose l'objet à sa place : glissé (transform) tant qu'on bouge, position réelle une fois lâché (edDraw) */
function slide(el,o,size){
  const d=el.querySelector(`.k91-o[data-id="${o.id}"]`);if(!d)return;const b=el.getBoundingClientRect();
  if(d._x0==null){d._x0=parseFloat(d.style.left)/100;d._y0=parseFloat(d.style.top)/100;d.style.willChange='transform';}
  d.style.transform=`translate3d(${((o.x-d._x0)*b.width).toFixed(2)}px,${((o.y-d._y0)*b.height).toFixed(2)}px,0)`;
  if(!size)el.querySelectorAll(`.k162-rf i[data-o="${o.id}"]`).forEach(x=>{x.style.transform=d.style.transform;});   /* v174 : la couleur du passage glisse avec lui */
  if(size){d.style.width=o.w*100+'%';if(o.t==='img')d.style.height=o.h*100+'%';}
}
function unslide(el,o){const d=el.querySelector(`.k91-o[data-id="${o.id}"]`);if(!d)return;d._x0=d._y0=null;d.style.transform=d.style.willChange='';d.style.left=o.x*100+'%';d.style.top=o.y*100+'%';}
function doMove(e){
  if(!PD)return;
  let {el}=PD;const pt=pagePt(el,e);
  if(!PD.moved&&Math.abs(pt.x-PD.x0)*pt.b.width<5&&Math.abs(pt.y-PD.y0)*pt.b.height<5)return;
  if(!PD.moved){PD.moved=true;try{el.setPointerCapture(e.pointerId);}catch(_){}if(!['obj','er','tw'].includes(PD.k)){selClear();SEL.el=el;SEL.T=PD.T||null;if(ED.selId)edSelect(null);}}
  if(e.cancelable)e.preventDefault();dragDir(PD,e.clientY);D.body.classList.add('k235-drag');
  if(PD.k==='er'){eraseAt(el,e);return;}
  if(PD.k==='tw'){if(PD.ro&&SEL.el)selClear();PD.i1=txTok(PD.K,e.clientX,e.clientY);twDraw();return;}
  if(PD.k==='obj'&&PD.lz){PD.lz=false;edSelect(PD.doc,PD.o.id);}
  if(PD.k==='obj'||PD.k==='ct')D.body.classList.add('k160-drag');
  if(PD.k==='obj'){const o=PD.o;delete o._t0;if(!PD.pushed){edPush(PD.doc);PD.pushed=true;ED.obPush=o.id;}
    let dx=pt.x-PD.x0,dy=pt.y-PD.y0;
    if(!PD.h&&(o.t==='img'||o.t==='tx')){const b=el.getBoundingClientRect();dx=(e.clientX-b.left)/b.width-PD.x0;dy=(e.clientY-b.top)/b.height-PD.y0;el=objPage(e,o,dx,dy);if(el!==PD.el0){const b2=el.getBoundingClientRect();dx=(e.clientX-b2.left)/b2.width-PD.x0;dy=(e.clientY-b2.top)/b2.height-PD.y0;}dragScroll(e);}
    if(o.t==='pen'){o.pts=PD.pts0.map(q=>[q[0]+dx,q[1]+dy]);cancelAnimationFrame(OMR);OMR=requestAnimationFrame(()=>{edDraw(el);});return;}
    if(o.t==='note'){o.x=clamp(PD.ox+dx,0,.99);o.y=clamp(PD.oy+dy,0,.99);}
    else if(PD.h==='e'){o.w=clamp(PD.ow+dx,.04,1-o.x);if(o.t==='tx'){o.wm=o.w;delete o.np;}}
    else if(PD.h==='w'){const nw=clamp(PD.ow-dx,.04,PD.ox+PD.ow);o.x=PD.ox+PD.ow-nw;o.w=nw;if(o.t==='tx'){o.wm=nw;delete o.np;}}
    else if(PD.h&&o.t==='img'){const ar=PD.oh/PD.ow,sx=PD.h.includes('e')?1:-1;const nw=clamp(PD.ow+dx*sx,.04,1);const nh=nw*ar;o.w=nw;o.h=nh;o.x=sx>0?PD.ox:PD.ox+PD.ow-nw;o.y=PD.h.includes('s')?PD.oy:PD.oy+PD.oh-nh;}
    else{o.x=clamp(PD.ox+dx,-o.w*.5,1-o.w*.5);o.y=clamp(PD.oy+dy,-o.h*.5-(pageEl(PD.doc,o.p-1)?.03:0),1-o.h*.5+(pageEl(PD.doc,o.p+1)?.03:0));}
    slide(el,o,PD.h&&PD.h!=='mv'&&o.t!=='note');if(PD.att.length){attMove(PD.doc,o,PD.att,PD.b0);attShow(el,PD.att);}return;}
  if(PD.k==='pen'){PD.pts.push([pt.x,pt.y]);let s=el.querySelector('.k91-penlive');if(!s){s=D.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','k91-svg k91-penlive');s.setAttribute('viewBox','0 0 1000 1000');s.setAttribute('preserveAspectRatio','none');el.querySelector('.k91-ed').appendChild(s);}
    s.innerHTML=`<path d="${PD.pts.map((q,i)=>(i?'L':'M')+q[0]*1000+' '+q[1]*1000).join(' ')}" stroke="${ED.cl}" stroke-width="${ED.w*1000}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;return;}
  /* v101 : glisser un cadre = le déplacer (le cadre suit la souris) */
  if(PD.k==='ct'&&PD.fr){let g=el.querySelector('.k101-gh:not(.k174-hole)');if(!g){g=D.createElement('div');const bx=ctBox(PD.fr),c=ctCrop(el,bx);if(c)g.appendChild(c);if(PD.fr.t==='tx')ghMarks(el,bx,g);el.querySelector('.k91-ed').appendChild(g);}const b=ctBox(PD.fr),dx=pt.x-PD.x0,dy=pt.y-PD.y0;g.className='k96-hov k101-gh'+(PD.fr.t==='im'?' im':'');g.style.cssText=pos([b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy]);PD.x1=pt.x;PD.y1=pt.y;return;}
  PD.le=e;
  if(PD.k==='rect'||PD.k==='ct'){SEL.words=[];SEL.rect=[Math.min(PD.x0,pt.x),Math.min(PD.y0,pt.y),Math.max(PD.x0,pt.x),Math.max(PD.y0,pt.y)];const F=PD.k==='rect'?farRect(el,PD.x0,PD.y0,e):null;SEL.far=F&&F.pages?F:null;if(PD.k==='rect'&&e!==DSE)dragScroll(e);liveBox(el,F?F.r:SEL.rect,pt.b);return;}
  if(PD.k==='txt'&&PD.tb){if(!PD.tb.isConnected)return;if(WMK)WMK.style.display='none';const q=trPick(el,PD.tb,PD.T,PD.t0,trTok(trToks(el,PD.tb).K,pt.x,pt.y,pt.b.width/pt.b.height));SEL.tt=q.tt;SEL.words=q.ws;SEL.rect=null;selDraw();return;}
  if(PD.k==='txt'&&PD.T){if(PD.i0<0||!PD.l0)return;if(WMK)WMK.style.display='none';SEL.words=dragWords(PD.T,PD.l0,PD.x0,pt.x,pt.y);SEL.rect=null;selDraw();}
}
/* v174 : les couleurs posées sur ce texte partent avec lui dès le début du geste ; l'ancienne place devient vide tout de suite */
function ghMarks(el,b,g){
  const pr=el.getBoundingClientRect(),W=b[2]-b[0],H=b[3]-b[1],h=D.createElement('div');h.className='k101-gh k174-hole';h.style.cssText=pos([b[0]-.001,b[1]-.002,b[2]+.001,b[3]+.002])+';background:'+bgOf(el,[[b[0]+.005,b[1]+.0025,b[2]-.005,b[3]-.0025]]);
  const M=[...el.querySelectorAll('.ca-ov .ca-mk:not(.ca-hit),.kst-ov .kst-hl:not(.srch),.k140-an>i,.k91-ed .k93-hlg>i,.k91-ed .k91-ul,.k91-ed .k91-st')].map(m=>{const r=m.getBoundingClientRect();return {m,r:[(r.left-pr.left)/pr.width,(r.top-pr.top)/pr.height,(r.right-pr.left)/pr.width,(r.bottom-pr.top)/pr.height]};}).filter(k=>k.r[2]>k.r[0]&&inR(b,...mid(k.r)));
  M.forEach(({m,r})=>{const s=getComputedStyle(m),i=D.createElement('i');if(+s.opacity===0||s.visibility==='hidden')return;i.className='k174-gm';i.style.cssText=`left:${(r[0]-b[0])/W*100}%;top:${(r[1]-b[1])/H*100}%;width:${(r[2]-r[0])/W*100}%;height:${(r[3]-r[1])/H*100}%;background:${s.backgroundColor};opacity:${s.opacity};border-bottom:${s.borderBottomStyle==='none'?'0':s.borderBottom}`;g.appendChild(i);});
  el.querySelector('.k91-ed').appendChild(h);
}
/* v160 : le texte / la photo suit vraiment la souris (petite copie du morceau de page), plus seulement un cadre vide */
function ctCrop(el,b){const cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width)return null;const x=Math.round(b[0]*cv.width),y=Math.round(b[1]*cv.height),w=Math.round((b[2]-b[0])*cv.width),h=Math.round((b[3]-b[1])*cv.height);if(w<2||h<2)return null;
  const c=D.createElement('canvas');c.className='k160-crop';c.width=w;c.height=h;try{c.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);}catch(e){return null;}return c;}
function onUp(e){
  if(!PD||e.pointerId!==PD.id)return;
  if(PD.moved){MVE=null;doMove(e);}dragEnd();   /* la dernière position de la souris compte toujours */
  const d=PD;PD=null;if(d.k==='obj'&&d.moved)unslide(d.el,d.o);if(d.k==='rect'&&d.moved&&SEL.rect){selDraw();}
  if(d.k==='er'){return;}
  if(d.k==='tw'&&d.ro){if(d.moved){D.querySelectorAll('.k91-sel').forEach(x=>x.remove());justSel=Date.now();const q=d.el.getBoundingClientRect();twSel(d.el,d.o,d.K,d.i0,d.i1,{x:(e.clientX-q.left)/q.width,y:(e.clientY-q.top)/q.height});}return;}
  if(d.k==='tw'){D.querySelectorAll('.k91-sel').forEach(x=>x.remove());justObj=Date.now();CLK={el:d.el,id:d.o.id,t:Date.now(),u:ED.undo.length+1};const a=Math.min(d.i0,d.i1),b=Math.max(d.i0,d.i1);txTool(d.doc,d.o,null,[d.K[a].a,d.K[b].b],ED.tool);return;}
  if(!d.moved){
    if(d.onImg){edSelect(d.doc,d.onImg.id);justObj=Date.now();return;}
    if(d.k==='ct'){justObj=Date.now();ctClick(d.el,d.x0,d.y0);}
    if(d.k==='obj'){justObj=Date.now();
      if(!d.h&&(d.o.t==='img'||d.o.t==='tx')&&ED.editId!==d.o.id){
        const rf=d.lz?refAt(d.el,d.x0,d.y0,d.o.t==='tx'?d.o:null):null,mk=d.o.t==='img'?marksAll(d.doc,d.o.p,d.x0,d.y0).find(m=>m.on===d.o.id):null;
        if(rf){if(ED.selId)edSelect(null);goRef(rf);}else if(mk)edSelect(d.doc,mk.id);}}
    return;}
  justSel=Date.now();
  if(d.k==='ct'){const r=SEL.rect,x1=r?(Math.abs(r[0]-d.x0)<1e-6?r[2]:r[0]):d.x0,y1=r?(Math.abs(r[1]-d.y0)<1e-6?r[3]:r[1]):d.y0;selClear();
    /* glisser un texte ou une photo = le déplacer ; tracer à côté = détacher ce qui est dans le cadre */
    d.el.querySelectorAll('.k101-gh').forEach(x=>x.remove());
    if(d.fr){const mv=[d.x1-d.x0,d.y1-d.y0];if(d.fr.t==='tx')ctText(d.el,d.x0,d.y0,mv);else ctLift(d.el,d.fr.r,mv);return;}
    const big=r&&r[2]-r[0]>.02&&r[3]-r[1]>.012,frame=()=>ctJoin(d.el,r,d.alt).then(ok=>{if(!ok)ctLift(d.el,r);},e=>{console.warn('[v225] réunir',e);ctLift(d.el,r);});
    if(d.alt){if(big)frame();return;}
    ctImgAt(d.el,d.x0,d.y0).then(im=>{if(im)ctLift(d.el,im,[x1-d.x0,y1-d.y0]);else if(big)frame();});return;}
  if(d.k==='obj'){D.querySelectorAll('.k142-over').forEach(x=>x.classList.remove('k142-over'));
    if(d.o.t==='img'&&!d.h&&d.o.h<=1)d.o.y=clamp(d.o.y,0,1-d.o.h);   /* v142 : jamais coupée par le bas de la page */
    attMove(d.doc,d.o,d.att,d.b0);
    if(ED.editId===d.o.id){edSave();const x=d.el.querySelector(`.k91-tx[data-id="${d.o.id}"]`);if(x)x.focus({preventScroll:true});obarPlace();return;}edSave();edDraw(d.el);obarShow();return;}
  if(d.k==='pen'){const s=d.el.querySelector('.k91-penlive');if(s)s.remove();if(d.pts.length>1)edAdd(d.doc,{t:'pen',p:+d.el.dataset.p,pts:d.pts.filter((q,i)=>i%2===0||i===d.pts.length-1),c:ED.cl,w:ED.w});return;}
  if(!SEL.words.length&&!SEL.rect){selClear();return;}
  if(SEL.rect&&((SEL.rect[2]-SEL.rect[0])<.01||(SEL.rect[3]-SEL.rect[1])<.006)){selClear();return;}
  /* v118 : panneau du QCM en mode « Corriger » → les mots glissés deviennent le passage de la question */
  if(d.el.dataset.doc==='study'&&SEL.words.length&&typeof window._kstPickWords==='function'&&window._kstPickWords(d.el,selRects(SEL.words),selText())){selClear();return;}
  /* v135 : … ou un cadre tracé (tableau, encadré, texte dessiné sans vraies lettres) = ce cadre devient le passage */
  if(d.el.dataset.doc==='study'&&!SEL.words.length&&SEL.rect&&(SEL.rect[2]-SEL.rect[0])>.02&&(SEL.rect[3]-SEL.rect[1])>.01&&typeof window._kstPickWords==='function'&&window._kstPickWords(d.el,[SEL.rect],rectText(SEL.T||TXTR.get(tkey(d.el)),SEL.rect)||'(zone choisie)')){selClear();return;}
  /* outil actif → appliqué tout de suite ; sinon barre d'actions (Traduire, Surligner…) */
  if(ED.on&&ED.tool!=='sel'){
    const map={hl:'hl',bd:'bd',ul:'ul',st:'st',wo:'wo',zoom:'zoom'};const a=map[ED.tool];
    /* v93 : un petit cadre tracé par erreur avec le surligneur (hors du texte) n'est plus posé */
    if(a==='hl'&&SEL.rect&&((SEL.rect[2]-SEL.rect[0])<.03||(SEL.rect[3]-SEL.rect[1])<.014)){selClear();return;}
    if(a&&(SEL.words.length||['hl','wo','zoom'].includes(a))){selAct(a);return;}
  }
  {const q=d.el.getBoundingClientRect();SEL.at={x:(e.clientX-q.left)/q.width,y:(e.clientY-q.top)/q.height};}
  selBar();
}
let CLK=null;   /* v162 : premier clic d'un double-clic (où, et ce qu'il a changé) */
/* v208 : surligneur en main → un clic surligne le mot sous la souris (celui qui est montré au survol), sans avoir à glisser. Marche aussi sur un texte traduit. */
async function hlClick(el,x,y,cx,cy,c){
  const T=liveT(el,await pageText(el.dataset.doc,+el.dataset.p));if(!T||!T.words.length||!ED.on||ED.tool!=='hl'||(PD&&PD.moved))return;
  let ws=[],tt=null;const d=trBox(el,cx,cy);
  if(d){const b=el.getBoundingClientRect(),i=trTok(trToks(el,d).K,x,y,b.width/b.height);if(i<0)return;const q=trPick(el,d,T,i,i);ws=q.ws;tt=q.tt;}
  else{const i=nearWord(T,x,y,true);if(i<0)return;ws=[T.words[i]];}
  if(!ws.length)return;
  selClear();SEL.el=el;SEL.T=T;SEL.words=ws;SEL.tt=tt;if(c)c.u=ED.undo.length+1;applyMark(el,'hl',ws,ED.c,ED.o);selClear();
}
/* un clic : sur un de mes surlignages → il est sélectionné (couleur, intensité, enlever) ; avec le surligneur en main → il s'enlève */
D.addEventListener('click',e=>{
  const el=pageOf(e.target);if(!el||REFGO||TSC===e)return;
  if(Date.now()-justSel<350||Date.now()-justObj<350){e.stopPropagation();e.preventDefault();return;}
  const V=VV();if(!V||V.placing)return;
  {const x=!ED.on&&e.target.closest('.k91-tx,.k91-img,.k91-pen'),o=x&&edList(el.dataset.doc).find(k=>k.id===x.dataset.id);   /* v227 : en lecture, un clic sur un texte / une photo reliés à une question y va, sans les attraper */
    if(o&&roObj(o)){const q=pagePt(el,e),rf=e.detail<2?refAt(el,q.x,q.y,o.t==='tx'?o:null):null,mk=o.t==='img'?marksAll(el.dataset.doc,o.p,q.x,q.y).find(m=>m.on===o.id):null;if(rf){e.stopPropagation();e.preventDefault();goRef(rf);}else if(mk&&e.detail<2)edSelect(el.dataset.doc,mk.id);return;}}
  if(e.target.closest('.ca-mkx,.k166-b,.ca-qdl button,.k91-tx,.k91-img,.k91-note,.k91-pen'))return;
  const hl1=ED.on&&ED.tool==='hl';if(!hl1&&e.target.closest('.k91-tsg'))return;
  const doc=el.dataset.doc,p=+el.dataset.p,pt=pagePt(el,e),hit0=marksAt(doc,p,pt.x,pt.y,ED.on&&['hl','bd','ul','st'].includes(ED.tool)?ED.tool:null),hit=!ED.on&&hit0&&hit0.t==='wo'?null:hit0;   /* v227 : en lecture, « Texte effacé » ne s'attrape plus */
  if(e.detail<2)CLK={el,x:pt.x,y:pt.y,t:Date.now(),u:0};
  if(!hit){if(ED.selId)edSelect(null);if(hl1&&e.detail<2)hlClick(el,pt.x,pt.y,e.clientX,e.clientY,CLK);return;}   /* un passage relié ouvre aussi sa question, comme toujours */
  /* v162 : un passage relié à l'annale mène TOUJOURS à sa question, même recoloré par-dessus et même avec « Modifier » ouvert
     (avec un outil en main, mon surlignage est aussi sélectionné : « Enlever » est dans sa barre) */
  const rf=e.detail<2?refAt(el,pt.x,pt.y,hit):null;
  if(rf){e.stopPropagation();e.preventDefault();if(ED.on)edSelect(doc,hit.id);else if(ED.selId)edSelect(null);goRef(rf);return;}
  e.stopPropagation();e.preventDefault();if(e.detail>1&&ED.on&&ED.tool!=='sel')return;
  if(ED.on&&ED.tool===hit.t&&['hl','bd','ul','st'].includes(hit.t)){CLK.u=ED.undo.length+1;edDel(doc,hit.id);return;}
  edSelect(doc,hit.id);
},true);
D.addEventListener('pointerdown',e=>{if(SEL.el&&e.button===0&&!e.target.closest('#k91-selbar,#k91-trpop,.k91-pop,.k94-pal'))selClear();},true);
/* clic hors de la page (et hors de la barre) → plus rien de sélectionné */
D.addEventListener('pointerdown',e=>{if(!ED.selId||e.button!==0)return;if(e.target.closest&&e.target.closest('#k93-obar,.k91-pop,.k93-fpop,#ca-viewer .ca-page,#kst .kst-pg,.k94-pal,#k91-edtb,input[type=color]'))return;if(ED.editId)edFinish();edSelect(null);},true);
/* v101 : double-clic = modifier le PDF (avant : traduction du mot). Tous les textes et toutes les photos sont encadrés, et celui qu'on a visé est déjà prêt */
/* v231 : la page peut glisser entre les deux clics (un passage relié ouvre sa question) → on retient l'endroit visé au PREMIER appui */
let PR1=null,PR2=null,EDAT=0;
D.addEventListener('pointerdown',e=>{if(e.button!==0)return;const el=pageOf(e.target);PR1=PR2;PR2=Object.assign({el,tg:e.target,t:Date.now()},el?pagePt(el,e):{});},true);
D.addEventListener('dblclick',e=>{
  const F=PR1&&PR1.el&&PR1.el.isConnected&&Date.now()-PR1.t<1100?PR1:null,el=!ED.on&&F?F.el:pageOf(e.target);
  /* v140 : double-clic dans le vide pendant qu'on modifie → retour à la lecture normale */
  const quit=()=>{if(Date.now()-EDAT<900)return;edFinish();if(ED.selId)edSelect(null);selClear();ED.on=false;ED.tool='sel';edToolbar();edBtn();D.querySelectorAll('.k96-hov').forEach(x=>x.remove());etoast('Modification terminée',true);};
  if(!el){if(ED.on&&!(VV()||{}).placing&&e.target.closest&&e.target.closest('#ca-viewer .ca-scroll,#kst-sc')&&!e.target.closest('button,input,.k91-edtb'))quit();return;}
  if((VV()||{}).placing||e.target.closest('.ca-mkx,.k166-b,.ca-qdl button'))return;
  /* v231 : mode « Lire » → le double-clic ouvre « Modifier » et on y RESTE, même dans le vide (v229 : revenait en lecture tout seul, et rien dans le vide). Double-clic dans le vide ou ✓ : terminer */
  if(!ED.on){lireEd(el,e,F);return;}
  if(e.target.closest('.k91-tx,.k91-img,.k91-note,.k91-pen'))return;
  {const b=$('k91-tsbar');if(b)b.remove();}
  let pt=pagePt(el,e);
  /* v162 : double-clic sur un texte surligné = modifier ce texte, avec n'importe quel outil ; ce que le 1er clic a fait (surlignage enlevé) est remis */
  const C1=CLK&&CLK.el===el&&Date.now()-CLK.t<900?CLK:null,TT=['sel'].concat(TXTOOL);CLK=null;if(C1&&C1.x!=null)pt=Object.assign(pt,{x:C1.x,y:C1.y});undoClk(C1);
  {const aq=aqAt(el,pt.x,pt.y);if(aq){e.preventDefault();e.stopPropagation();if(!aq.del&&!(ED.on&&ED.tool==='ct'))kcAnnQ.edit(aq.q);return;}}
  if(ED.on){const doc=el.dataset.doc,p=+el.dataset.p;
    if(!marksAt(doc,p,pt.x,pt.y)){ctList(el).then(L=>{if(!ED.on)return;if(!ctHit(L,pt.x,pt.y,'tx')&&!ctHit(L,pt.x,pt.y,'im'))quit();else if(TT.includes(ED.tool))go();});e.preventDefault();e.stopPropagation();return;}
    if(!TT.includes(ED.tool))return;}
  go();function go(){const bk=ED.on&&TXTOOL.includes(ED.tool)?ED.tool:null;
  e.preventDefault();e.stopPropagation();selClear();D.querySelectorAll('#k91-trpop,.k91-hvb').forEach(x=>x.remove());
  if(ED.selId)edSelect(null);ED.on=true;ED.tool='ct';ED.back=bk;edToolbar();edBtn();ctClick(el,pt.x,pt.y,true);}
},true);
async function lireEd(el,e,F){
  const tg=F&&F.tg.isConnected?F.tg:e.target;if(tg.closest('.k91-img,.k91-note,.k91-pen'))return;   /* photo ajoutée = en grand, note = écrire : déjà fait au clic */
  e.preventDefault();e.stopPropagation();const q=F&&F.x!=null?F:pagePt(el,e),doc=el.dataset.doc,x=tg.closest('.k91-tx'),aq=x?null:aqAt(el,q.x,q.y);
  if(aq){if(!aq.del)kcAnnQ.edit(aq.q);return;}
  PD=null;selClear();D.querySelectorAll('#k91-trpop,.k91-hvb').forEach(k=>k.remove());{const b=$('k91-tsbar');if(b)b.remove();}if(ED.selId)edSelect(null);
  ED.on=true;ED.tool='ct';ED.back=null;EDAT=Date.now();edToolbar();edBtn();
  if(x){const o=edList(doc).find(k=>k.id===x.dataset.id);if(o&&o.t==='tx'){txEdit(el,o);ctCaret(el,o,q.x,q.y);obarShow();}return;}
  const L=await ctList(el);if(!ED.on||!el.isConnected)return;
  if(ctHit(L,q.x,q.y,'tx')||ctHit(L,q.x,q.y,'im'))ctClick(el,q.x,q.y,true);
  else etoast('Tu peux modifier : clique sur un texte ou une photo. Double-clic à côté pour finir',true);
}
function undoClk(c){if(!c||!c.u||ED.undo.length!==c.u)return;const h=ED.undo.pop();VV().P.ed[h.doc]=unsnap(h.list);edSave();edDrawDoc(h.doc);edTbState();const t=HOST()&&HOST().querySelector('.k93-toast');if(t)t.classList.remove('on');}
/* traduction au survol (option) */
function hoverTr(e){
  if(!TRS.hover||PD||ED.on)return;   /* v101 : jamais de traduction pendant qu'on modifie */
  if(SEL.el||$('k91-selbar')||e.buttons){clearTimeout(HV&&HV.t);return;}   /* v132 : jamais pendant / juste après une sélection de mots */
  const el=pageOf(e.target);
  clearTimeout(HV&&HV.t);
  if(!el){const o=D.querySelector('.k91-hvb');if(o)o.remove();return;}
  const pt=pagePt(el,e);
  HV={t:setTimeout(async()=>{
    const T=liveT(el,await pageText(el.dataset.doc,+el.dataset.p));if(!T)return;
    const b=blockAim(T,pt.x,pt.y,true);
    D.querySelectorAll('.k91-hvb').forEach(x=>x.remove());if(!b||$('k91-trpop'))return;
    let txt=b.t;if(txt.length>260){const ws=T.words.filter(w=>b.lines.some(l=>l.w.includes(w)));const near=wordAt({words:ws},pt.x,pt.y).i;
      if(near>=0){const all=ws.map(w=>w.t).join(' '),ps=ws.slice(0,near).map(w=>w.t).join(' ').length;const st=Math.max(all.lastIndexOf('. ',ps)+1,0),en=all.indexOf('. ',ps);txt=fixText(all.slice(st,en<0?all.length:en+1));}}
    const o=D.createElement('div');o.className='k91-hvb';o.style.cssText=pos([b.x0-.004,b.y0-.003,b.x1+.004,b.y1+.003]);el.querySelector('.k91-ed').appendChild(o);
    trPop(txt,o);
  },650)};
}

/* écrire dans un texte ajouté (double-clic, ou tout de suite après l'avoir posé) */
let EDF=null,PUSH=null;
/* ═════ v231 : un texte devenu plus long ne passe plus sur la suite ═════
   Ce qui est dessous dans la même colonne (textes, traits, photos) descend de ce qu'il faut. Les blancs entre les paragraphes absorbent le décalage, tous un peu, et on s'arrête dès que c'est gagné ;
   sinon la marge du bas sert aussi. Pas la place, ou case de couleur derrière les textes (tableau) → on le dit, rien ne bouge.
   Tout tient dans la même étape d'annulation que le texte. b0 = bas du texte avant qu'on écrive. */
async function pushDown(el,o,b0,H0){
  const doc=el.dataset.doc,p=+el.dataset.p,B=await ctBlocks(el);if(!B||!B.X.d)return;const {T,X}=B,b1=o.y+o.h,lh=o.lh||o.fs*1.25;b0=Math.max(b0,o.y+H0);const sh=b1-b0;if(sh<.003)return;
  const base=(await ctList(el)).map(k=>({k,x0:k.x0,y0:k.y0,x1:k.x1,y1:k.y1})).concat(edList(doc).filter(k=>k.p===p&&k.id!==o.id&&(k.t==='tx'&&String(k.text||'').trim()||k.t==='img')).map(k=>{const q=k.t==='tx'?txBox(doc,k):obox(k);return {o:k,x0:q[0],y0:q[1],x1:q[2],y1:q[3]};})).filter(k=>k.y0>b0-.006&&k.y1>b0);
  const col=L=>{let x0=o.x,x1=o.x+o.w;const out=[];L.slice().sort((a,c)=>a.y0-c.y0).forEach(k=>{if(k.x0>x1-.003||k.x1<x0+.003)return;x0=Math.min(x0,k.x0);x1=Math.max(x1,k.x1);out.push(k);});return {out,x0,x1};};
  let C=col(base);if(!C.out.length||C.out[0].y0-b1>=Math.min(C.out[0].y0-b0,lh*.8))return;
  /* traits et petits dessins de la colonne, en dehors des textes */
  const tb=T.lines.map(l=>[l.x0-.003,l.y0-.002,l.x1+.003,l.y1+.002]).concat(base.map(k=>[k.x0-.002,k.y0-.002,k.x1+.002,k.y1+.002])),bg=modeColor(boxPx(X,C.x0,b0+.0005,C.x1,b0+Math.max(.003,lh*.2),200)),hold=edList(doc).filter(k=>k.p===p&&k.t==='wo').flatMap(k=>k.rects),
    lowE=Math.min(.99,Math.max(...C.out.map(k=>k.y1))+.004);let bad=false;const dr=[];{let cur=null;const W=X.w,H=X.h;
    for(let y=Math.floor(b0*H);y<=lowE*H;y++){let a=-1,z=-1;const fy=y/H,S=tb.filter(r=>fy>=r[1]&&fy<=r[3]),HD=hold.filter(r=>fy>=r[1]&&fy<=r[3]);
      for(let x=Math.floor(C.x0*W);x<=Math.min(W-1,Math.ceil(C.x1*W));x++){const i=(y*W+x)*4;if(Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])<36)continue;const fx=x/W;if(S.some(r=>fx>=r[0]&&fx<=r[2])||HD.some(r=>fx>=r[0]&&fx<=r[2]))continue;if(a<0)a=x;z=x;}
      if(a>=0&&z>=0){while(z<W-1){const i=(y*W+z+1)*4;if(Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])<36)break;z++;}
        if(cur&&y-cur[3]<4){cur[0]=Math.min(cur[0],a);cur[2]=Math.max(cur[2],z);cur[3]=y;}else dr.push(cur=[a,y,z,y]);}}
    dr.forEach(r=>{r[0]=(r[0]-1)/W;r[1]=(r[1]-1)/H;r[2]=(r[2]+2)/W;r[3]=(r[3]+2)/H;if(r[3]-r[1]>.09||tb.some(t=>t[0]<r[2]-.004&&t[2]>r[0]+.004&&t[1]<r[3]-.002&&t[3]>r[1]+.002&&(r[3]-r[1])>.006))bad=true;});}
  if(!bad){C=col(base.concat(dr.map(r=>({r,x0:r[0],y0:r[1],x1:r[2],y1:r[3]}))));
    /* e = ce que chaque blanc peut perdre */
    let low=b0,E=0;const A=C.out.map(k=>{const g=Math.max(0,k.y0-low),e=Math.max(0,g-lh*.42);low=Math.max(low,k.y1);return {k,e};});let n=A.length,q=0,ok=false;
    for(let i=0;i<A.length;i++){E+=A[i].e;if(E*.42>=sh){n=i;q=sh/E;ok=true;break;}}
    if(!ok){const room=Math.max(0,.975-low);q=room>=sh?0:E>0?(sh-room)/E:9;if(q>.85)bad=true;}
    if(n>60)bad=true;
    if(!bad){const u=ED.undo.length;let d=sh;
      for(let i=0;i<n;i++){d-=A[i].e*q;const k=A[i].k;if(d<.0008)break;
        if(k.o){const L=attList(doc,k.o),b=obox(k.o);k.o.y+=d;attMove(doc,k.o,L,b);}
        else if(k.r)await ctLift(el,k.r,[0,d,1]);
        else if(k.k.t==='im')await ctLift(el,k.k.r,[0,d,1]);
        else{const l=k.k.lines[0];await ctText(el,(l.x0+Math.min(l.x1,l.x0+.04))/2,(l.y0+l.y1)/2,[0,d,1]);}}
      ED.undo.length=Math.min(ED.undo.length,u);edSave();if(!ED.editId)edDraw(el);edTbState();etoast('Le texte du dessous est descendu pour laisser la place');return;}}
  etoast('Ton texte est plus long que la place : élargis-le avec les poignées des côtés, ou déplace le texte du dessous');
}
function edFinish(){if(EDF){const f=EDF;EDF=null;f();}}
function txEdit(el,o){
  if(ED.editId===o.id)return;edFinish();if(PUSH){PUSH.then(()=>{if(edList(el.dataset.doc).includes(o)&&!ED.editId){txEdit(el,o);obarShow();}});return;}
  ED.editId=o.id;ED.selId=o.id;edDraw(el);
  const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`);if(!d){ED.editId=null;return;}
  d.querySelectorAll('.k91-h,.k93-ph').forEach(x=>x.remove());
  /* v231 : zone encore vide = « Écris ici » en gris ; le caractère invisible \u200b garde le curseur dans la zone (enlevé dès la première lettre) */
  const bare=()=>{let t='';(function w(x){for(const c of x.childNodes){if(c.nodeType===3)t+=c.data;else if(c.nodeName==='BR')t+='\n';else if(c.nodeType===1&&!c.classList.contains('k91-h'))w(c);}})(d);return t.replace(/\u200b/g,'');};
  const empty=()=>{const t=bare();if(!t.replace(/\n/g,'')){d.classList.add('k231-nv');d.dataset.ph='Écris ici';if(!d.textContent.includes('\u200b')){[...d.childNodes].forEach(c=>{if(!(c.classList&&c.classList.contains('k91-h')))c.remove();});const z=D.createTextNode('\u200b');d.insertBefore(z,d.firstChild);const r=D.createRange();r.setStart(z,1);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);}return;}
    d.classList.remove('k231-nv');const W=D.createTreeWalker(d,NodeFilter.SHOW_TEXT),A=[];while(W.nextNode())if(W.currentNode.data.includes('\u200b'))A.push(W.currentNode);
    A.forEach(n=>{const s=getSelection(),k=s.anchorNode===n?s.anchorOffset-(n.data.slice(0,s.anchorOffset).split('\u200b').length-1):-1;n.data=n.data.replace(/\u200b/g,'');if(k>=0){const r=D.createRange();r.setStart(n,Math.min(k,n.data.length));r.collapse(true);s.removeAllRanges();s.addRange(r);}});};
  const cov=o.g&&edList(el.dataset.doc).find(k=>k.t==='wo'&&k.g===o.g),H0=o.h;d.style.setProperty('--k231-bg',o.bg||cov&&cov.bg||'rgba(255,255,255,.96)');
  d.contentEditable='true';d.spellcheck=false;d.focus({preventScroll:true});caretEnd(d);if(!o.text)empty();
  /* v114 : poignées de largeur aussi pendant qu'on écrit, et la case s'élargit toute seule tant que le texte tenait sur ses lignes */
  d.insertAdjacentHTML('beforeend',hand('tx').replace(/<b /g,'<b contenteditable="false" '));
  {const n=+(localStorage.getItem('kp_k121_hint')||0);if(n<3){try{localStorage.setItem('kp_k121_hint',String(n+1));}catch(_){}etoast('Écris directement · rond bleu à côté = déplacer · côtés = élargir',true);}}
  /* v209 : le cadre suit chaque lettre. Un vieux texte déjà coupé en lignes garde sa largeur de coupe. */
  if(!o.wm&&!o.wr&&!o.np){const st=d.style,w0=st.width;st.whiteSpace='pre';st.width='max-content';const n=d.getBoundingClientRect().width/el.getBoundingClientRect().width;st.width=w0;st.whiteSpace='';if(n>o.w+.012&&o.w>.05)o.wr=o.w;}
  txHugOn(el,o);let hugT=0;d.addEventListener('input',ev=>{d.classList.add('k231-ty');if(!ev.isComposing)empty();txHug(el,o,d);refPaint(el);});
  d.addEventListener('compositionstart',()=>d.classList.remove('k231-nv'));d.addEventListener('compositionend',()=>{empty();txHug(el,o,d);});
  d.addEventListener('pointermove',()=>d.classList.remove('k231-ty'));
  /* v231 : virgule tapée juste avant un mot (« et |je ») → « et, je » au lieu de « et ,je » */
  d.addEventListener('beforeinput',ev=>{if(ev.inputType!=='insertText'||ev.data!==',')return;const s=getSelection(),n=s&&s.isCollapsed&&s.anchorNode;if(!n||n.nodeType!==3)return;
    const k=s.anchorOffset;if(/[\p{L}\p{N})»”"’']$/u.test(n.data.slice(0,k).replace(/[ \u00a0]$/,''))&&/[ \u00a0]$/.test(n.data.slice(0,k))&&/^[\p{L}\p{N}(«“"]/u.test(n.data.slice(k))){ev.preventDefault();const r=D.createRange();r.setStart(n,k-1);r.setEnd(n,k);s.removeAllRanges();s.addRange(r);D.execCommand('insertText',false,', ');}});
  const done=()=>{if(ED.editId!==o.id)return;ED.editId=null;d.querySelectorAll('.k91-h').forEach(x=>x.remove());
    if(ED.back){const b=ED.back;ED.back=null;if(ED.on&&ED.tool==='ct'){ED.tool=b;setTimeout(edToolbar,0);}}   /* v162 : après la correction, on retrouve le surligneur */
    const t=d.innerText.replace(/\u200b/g,'').replace(/\u00a0/g,' ').replace(/\n$/,'');d.contentEditable='false';d.classList.remove('k231-nv','k231-ty');
    if(o.rich&&d)o.rich=richRead(d).map(r=>{delete r.k;return r;});
    if(t!==o.text){if(ED.obPush!==o.id){edPush(el.dataset.doc);ED.obPush=o.id;}o.text=t;if(o.rich)o.rich=richRead(d);}
    if(o.g&&o._t0!=null&&t.replace(/\s+/g,' ').trim()===o._t0.replace(/\s+/g,' ').trim()){   /* rien changé : on remet le texte d'origine du PDF */
      const g=o.g,u=ED.undo[ED.undo.length-1],mine=u&&u.g===g;VV().P.ed[el.dataset.doc]=mine?unsnap(u.list):edList(el.dataset.doc).filter(x=>x.g!==g);ED.selId=null;obarClose();edSave();edDraw(el);if(mine)ED.undo.pop();edTbState();const bk=TSBK.get(g);TSBK.delete(g);if(bk&&!TS.includes(bk)){TS.push(bk);tsDraw(bk);}return;}
    delete o._t0;
    if(!o.text.trim()){VV().P.ed[el.dataset.doc]=edList(el.dataset.doc).filter(x=>x.id!==o.id);if(ED.selId===o.id){ED.selId=null;obarClose();}}
    edDraw(el);const kept=edList(el.dataset.doc).includes(o);if(kept)txHug(el,o);edSave();if(ED.selId===o.id)obarShow();
    if(kept&&o.g&&o.h>H0+.003)PUSH=pushDown(el,o,cov?Math.max(...cov.rects.map(r=>r[3])):o.y+H0,H0).catch(e=>console.warn('[v231] textes du dessous',e)).finally(()=>{PUSH=null;});};
  EDF=done;
  d.addEventListener('focusout',ev=>{const to=ev.relatedTarget;if(to&&to.closest&&to.closest('#k93-obar,.k93-fpop'))return;setTimeout(()=>{const a=D.activeElement;if(a===d||(a&&a.closest&&a.closest('#k93-obar,.k93-fpop'))||D.querySelector('.k93-fpop'))return;if(EDF===done)edFinish();},80);});
  d.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Escape'||(ev.key==='Enter'&&(ev.metaKey||ev.ctrlKey))){ev.preventDefault();d.blur();if(EDF===done)edFinish();}});
  d.addEventListener('paste',ev=>{ev.preventDefault();const t=(ev.clipboardData||window.clipboardData).getData('text/plain');D.execCommand('insertText',false,t);});
}
function noteEdit(el,o){
  if(ED.editId===o.id)return;edFinish();
  ED.editId=o.id;ED.selId=o.id;edDraw(el);
  const n=el.querySelector(`.k91-note[data-id="${o.id}"]`),t=n&&n.querySelector('.k91-note-t');if(!t){ED.editId=null;return;}
  t.textContent=o.text||'';t.contentEditable='true';t.spellcheck=false;t.dataset.ph='Écris ta note…';t.focus({preventScroll:true});caretEnd(t);
  const done=()=>{if(ED.editId!==o.id)return;ED.editId=null;
    const v=t.innerText.replace(/ /g,' ').trim();t.contentEditable='false';
    if(v!==(o.text||'')){if(ED.obPush!==o.id){edPush(el.dataset.doc);ED.obPush=o.id;}o.text=v;}
    if(!o.text){VV().P.ed[el.dataset.doc]=edList(el.dataset.doc).filter(x=>x.id!==o.id);if(ED.selId===o.id){ED.selId=null;obarClose();}}
    edSave();edDraw(el);if(ED.selId===o.id)obarShow();};
  EDF=done;
  t.addEventListener('focusout',ev=>{const to=ev.relatedTarget;if(to&&to.closest&&to.closest('#k93-obar'))return;setTimeout(()=>{const a=D.activeElement;if(a===t||(a&&a.closest&&a.closest('#k93-obar')))return;if(EDF===done)edFinish();},80);});
  t.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Escape'||(ev.key==='Enter'&&!ev.shiftKey)){ev.preventDefault();t.blur();if(EDF===done)edFinish();}});
  t.addEventListener('paste',ev=>{ev.preventDefault();const s=(ev.clipboardData||window.clipboardData).getData('text/plain');D.execCommand('insertText',false,s);});
}
function lightbox(src){const o=D.createElement('div');o.className='k91-lb';o.innerHTML=`<img src="${src}" alt=""><button class="k91-x"><span class="ms">close</span></button>`;D.body.appendChild(o);o.addEventListener('click',()=>o.remove());}
/* clavier : supprimer ce qui est sélectionné, flèches = déplacer, annuler / rétablir */
D.addEventListener('keydown',e=>{
  if(!HOST()||(e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]')))return;
  const s=selObj();
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey){const k=e.key.toLowerCase();
    if((k==='c'||k==='x')&&s&&!ED.editId&&CLIPT.includes(s.o.t)){e.preventDefault();e.stopPropagation();clipCopy(s,k==='x');return;}
    if(k==='c'&&!s&&SEL.el&&SEL.words.length&&!String(getSelection()||'')){e.preventDefault();navigator.clipboard&&navigator.clipboard.writeText(selText()).then(()=>notify('Texte copié','ok')).catch(()=>{});return;}
    if(k==='v'&&CLIP){clearTimeout(PASTET);PASTET=setTimeout(()=>clipPaste(),160);}   /* Safari : l'évènement « coller » n'arrive pas toujours */
  }
  if((e.key==='Delete'||e.key==='Backspace')&&s){edDel(s.doc,s.o.id);e.preventDefault();e.stopPropagation();return;}
  if(s&&e.key==='Enter'&&(s.o.t==='tx'||s.o.t==='note')){const el=pageEl(s.doc,s.o.p);if(el){e.preventDefault();if(s.o.t==='tx')txEdit(el,s.o);else noteEdit(el,s.o);obarShow();}return;}
  if(s&&/^Arrow/.test(e.key)&&!e.altKey&&['tx','img','note','pen'].includes(s.o.t)){
    e.preventDefault();e.stopPropagation();const k=e.shiftKey?.01:.002,dx=e.key==='ArrowLeft'?-k:e.key==='ArrowRight'?k:0,dy=e.key==='ArrowUp'?-k:e.key==='ArrowDown'?k:0;
    obPush(s);if(s.o.t==='pen')s.o.pts=s.o.pts.map(q=>[q[0]+dx,q[1]+dy]);else{const A=attList(s.doc,s.o),B0=obox(s.o);s.o.x+=dx;s.o.y+=dy;attMove(s.doc,s.o,A,B0);}edSave();edDrawPage(s.doc,s.o.p);obarPlace();return;}
  if((e.metaKey||e.ctrlKey)&&(e.key==='z'||e.key==='Z'||e.key==='y')){const V=VV(),hn=V&&V.P.hist?V.P.hist.length:0,redo=e.shiftKey||e.key==='y';
    if(ED.on||((redo?ED.redo.length:ED.undo.length)&&hn<=ED.histN)){e.preventDefault();e.stopPropagation();edUndo(redo);}}
  if(e.key==='Escape'){if(s){edSelect(null);e.stopPropagation();}else if(SEL.el){selClear();e.stopPropagation();}else if(ED.on&&ED.tool!=='sel'){ED.tool='sel';edToolbar();e.stopPropagation();}}
},true);
/* ═════ v142 : couper / copier / coller une image, un texte, une note, un trait ═════
   CLIP = l'objet (garde sa taille) ; l'image part aussi dans le presse-papiers de l'ordinateur (on peut la coller dans Word, WhatsApp…). */
const CLIPT=['img','tx','note','pen'];let CLIP=null,PASTET=0;
const CLN={img:'Image',tx:'Texte',note:'Note',pen:'Trait'};
function pngBlob(src){return new Promise((ok,ko)=>{const im=new Image();im.onload=()=>{const c=D.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);if(CLIP&&CLIP.o.src===src)CLIP.dim=[c.width,c.height];c.toBlob(b=>b?ok(b):ko(new Error('png')),'image/png');};im.onerror=ko;im.src=src;});}
function clipCopy(s,cut){
  const o=JSON.parse(JSON.stringify(s.o));delete o.g;delete o._t0;delete o.zoom;CLIP={o,doc:s.doc,cut:!!cut,n:0};
  try{if(o.t==='img'&&window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write)navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(o.src)})]).catch(()=>{});
    else if(navigator.clipboard){const C=CLIP;navigator.clipboard.writeText(o.t!=='pen'&&o.text||'\u200b').catch(()=>{C.nc=1;});}}catch(e){CLIP.nc=1;}   /* v231 : nc = le presse-papiers de l'ordinateur n'a pas pu être changé */
  if(o.t==='img'&&!CLIP.dim)pngBlob(o.src).catch(()=>{});
  const f=o.t==='note'||o.t==='img'?'e':'';
  if(cut){LIFT.delete(s.o.id);edDel(s.doc,s.o.id,true);obarClose();etoast(`${CLN[o.t]} coupé${f} : va où tu veux, puis ⌘/Ctrl + V`);}
  else htoast(`${CLN[o.t]} copié${f} : ⌘/Ctrl + V pour ${f?'la':'le'} coller`,2400);
}
function clipPaste(el,fx,fy){
  clearTimeout(PASTET);if(!CLIP)return;const V=VV();if(!V)return;
  if(!el&&MKP){const t=D.elementFromPoint(MKP[0],MKP[1]),pg=t&&pageOf(t);if(pg){const b=pg.getBoundingClientRect();el=pg;fx=(MKP[0]-b.left)/b.width;fy=(MKP[1]-b.top)/b.height;}}
  el=el||curPage();if(!el)return;
  const o=JSON.parse(JSON.stringify(CLIP.o)),p=+el.dataset.p,doc=el.dataset.doc;delete o.id;o.p=p;CLIP.n++;
  if(o.t==='pen'){const b=penBox(o);if(fx!=null){const dx=fx-(b[0]+b[2])/2,dy=fy-(b[1]+b[3])/2;o.pts=o.pts.map(q=>[q[0]+dx,q[1]+dy]);}}
  else if(o.t==='note'){if(fx!=null){o.x=clamp(fx,0,.97);o.y=clamp(fy,0,.97);}else{o.x=clamp(o.x+.02,0,.97);o.y=clamp(o.y+.02,0,.97);}}
  else{const h=o.h||.03;if(fx!=null){o.x=clamp(fx-o.w/2,0,Math.max(0,1-o.w));o.y=clamp(fy-h/2,0,Math.max(0,1-h));}
    else{const sc=scrollerOf(doc),b=el.getBoundingClientRect(),my=sc?(sc.getBoundingClientRect().top+sc.clientHeight/2-b.top)/b.height:.3;o.x=clamp(o.x,0,Math.max(0,1-o.w));o.y=clamp(my-h/2,0,Math.max(0,1-h));}}
  const n=edAdd(doc,o);edSelect(doc,n.id);etoast(`${CLN[o.t]} collé${o.t==='note'||o.t==='img'?'e':''} page ${p}`);
}
/* ═════ v231 : coller du texte sur une page ═════
   Écrit comme le texte du document le plus proche (taille, police, couleur), à la largeur qui reste ; jamais posé sur un texte ou une image : la place libre la plus proche. */
const cleanTxt=t=>String(t).replace(/\r\n?/g,'\n').replace(/[\u200b\ufeff]/g,'').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
function mouseAt(){const m=MENU_AT;MENU_AT=null;if(m&&m.el.isConnected)return m;if(!MKP)return null;const t=D.elementFromPoint(MKP[0],MKP[1]),pg=t&&pageOf(t);if(!pg)return null;const b=pg.getBoundingClientRect();return {el:pg,x:(MKP[0]-b.left)/b.width,y:(MKP[1]-b.top)/b.height};}
async function pasteText(t,at){
  const V=VV(),el=at&&at.el||curPage();if(!V||!el)return;if(t.length>12000)t=t.slice(0,12000);
  const doc=el.dataset.doc,p=+el.dataset.p,sc=scrollerOf(doc),b=el.getBoundingClientRect(),x=clamp(at?at.x:.12,.02,.9),y=clamp(at?at.y:sc?(sc.getBoundingClientRect().top+sc.clientHeight*.4-b.top)/b.height:.3,.01,.96);
  let st={fs:ED.tx.fs,color:'#222',fam:'',lh:0},T=null,g=null;
  try{T=await pageText(doc,p);const near=T&&T.lines.filter(l=>l.w.length&&String(l.t||'').trim().length>3).sort((a,c)=>{const d=l=>Math.max(0,l.x0-x,x-l.x1)*.7+Math.abs((l.y0+l.y1)/2-y);return d(a)-d(c);})[0];
    if(near){const B=await ctBlocks(el);g=B&&prepGroup(T,near.w,await wordStyles(el,doc,p,T),B.X);
      if(g){const r=ctRich(g,null);st={fs:g.h*(famOf(g.fnf||g.font,g.fn)?.995:.97),color:r.base,fam:famOf(g.fnf||g.font,g.fn)||famCss(g.font),lh:g.h*1.28};{const q=rgbA(r.base);if(q[0]*.3+q[1]*.59+q[2]*.11>200)st.color='#222222';}}}}catch(e){console.warn('[v231] style du texte collé',e);}
  /* largeur : jusqu'au bord droit du texte de la page */
  const xs=T?T.lines.map(l=>l.x1).sort((a,c)=>a-c):[],right=clamp(xs.length?xs[Math.floor(xs.length*.95)]:.94,Math.min(.97,x+.22),.97);
  edPush(doc);const o=edAdd(doc,{t:'tx',p,x:Math.min(x,.8),y,w:.1,h:st.fs*1.3,text:t,fs:st.fs,color:st.color,ff:'doc',fam:st.fam||undefined,lh:st.lh||undefined,bold:false},true);
  if(!o.fam)delete o.fam;if(!o.lh)delete o.lh;o.wr=Math.max(.12,right-o.x);if(o.fam){webFonts();gFont(o.fam);}
  edDraw(el);txHugOn(el,o);
  /* place libre */
  const OC=(T?T.lines.map(l=>[l.x0,l.y0,l.x1,l.y1]):[]).concat(edList(doc).filter(k=>k.p===p&&k.id!==o.id&&(k.t==='tx'||k.t==='img')).map(obox),await pageImgs(doc,p).then(I=>I.filter(r=>(r[2]-r[0])*(r[3]-r[1])<.7)).catch(()=>[]));
  /* un trait ou un cadre dessiné occupe aussi la place */
  const X=pxData(el.querySelector('canvas:not(.k91-bdc)')),RK=new Map(),rule=y=>{const k=Math.round(y*X.h);if(RK.has(k))return RK.get(k);let v=false;if(X.d&&k>=0&&k<X.h){const a=Math.floor(o.x*X.w),b=Math.min(X.w-1,Math.floor((o.x+o.w)*X.w)),n=[];for(let x=a;x<=b;x+=3){const i=(k*X.w+x)*4;n.push([X.d[i],X.d[i+1],X.d[i+2]]);}const m0=modeColor(boxPx(X,o.x,Math.max(0,y-.01),o.x+o.w,Math.min(1,y+.01),200));v=n.filter(c=>dst(c,m0)>30).length>n.length*.25;}RK.set(k,v);return v;};
  const free=q=>{if(!(q>=.005&&q+o.h<=.99)||OC.some(r=>r[0]<o.x+o.w-.002&&r[2]>o.x+.002&&r[1]<q+o.h+.002&&r[3]>q-.002))return false;if(X&&X.d)for(let y=q;y<=q+o.h;y+=1/X.h)if(rule(y))return false;return true;};let y0=null;
  if(edList(doc).includes(o)){for(let k=0;k<1&&y0==null;k+=.004){if(free(o.y+k))y0=o.y+k;else if(free(o.y-k))y0=o.y-k;}
    if(y0!=null)o.y=y0;else{o.y=clamp(o.y,.005,Math.max(.005,.99-o.h));o.bg='#ffffff';}
    ED.selId=null;edDraw(el);txHug(el,o);edSave();edSelect(doc,o.id);
    const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`),S=sc&&sc.getBoundingClientRect(),r=d&&d.getBoundingClientRect();if(r&&S&&(r.top<S.top+60||r.bottom>S.bottom-20))try{d.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){}
    etoast('Texte collé : glisse-le où tu veux, double-clic pour l’écrire');}
}
/* coller une capture d'écran */
D.addEventListener('paste',async e=>{
  if(!HOST()||e.defaultPrevented)return;
  /* v224 : une image se colle à tout moment, mode « Modifier » ou pas (cours à côté du QCM compris). Dans une case de texte : seulement si le presse-papiers n'a pas de texte et que la case est celle du lecteur (recherche) */
  const CI=[...(e.clipboardData&&e.clipboardData.items||[])],it=CI.find(i=>i.type.startsWith('image/')),box=e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]');
  if(box&&!(it&&box.matches('input')&&box.closest('#kst,#ca-viewer')&&!CI.some(i=>i.type==='text/plain')))return;
  if([...D.querySelectorAll('.kc-dlg,.mbg.open,.modal.open,#knt-w')].some(x=>x.getClientRects().length))return;   /* une fenêtre est ouverte par-dessus : c'est elle qui reçoit l'image */
  if(!$('ca-viewer')&&!ED.on&&!CLIP&&!it)return;
  clearTimeout(PASTET);
  if(!it){
    /* v231 : du texte copié ailleurs (site, Word, autre page) se colle aussi : nouvelle zone de texte sous la souris */
    const t=cleanTxt(e.clipboardData&&e.clipboardData.getData('text/plain')||'');
    if(CLIP&&(!t||CLIP.nc||t===cleanTxt(CLIP.o.text||''))){e.preventDefault();clipPaste();}
    else if(t){const at=mouseAt();if(at||ED.on||$('ca-viewer')){e.preventDefault();pasteText(t,at);}}
    return;}
  e.preventDefault();const f=it.getAsFile();if(!f){if(CLIP)clipPaste();return;}
  const src=await readImg(f);
  /* l'image du presse-papiers est celle qu'on vient de copier ici → on colle l'objet (même taille) ; sinon c'est une nouvelle capture */
  if(CLIP&&CLIP.o.t==='img'&&CLIP.dim){const d=await new Promise(ok=>{const im=new Image();im.onload=()=>ok([im.naturalWidth,im.naturalHeight]);im.onerror=()=>ok([0,0]);im.src=src;});if(d[0]===CLIP.dim[0]&&d[1]===CLIP.dim[1]){clipPaste();return;}}
  let at=MENU_AT;MENU_AT=null;if(!at&&MKP){const t=D.elementFromPoint(MKP[0],MKP[1]),pg=t&&pageOf(t);if(pg){const b=pg.getBoundingClientRect();at={el:pg,x:(MKP[0]-b.left)/b.width,y:(MKP[1]-b.top)/b.height};}}
  addImage(src,at&&at.el,at&&at.x,at&&at.y);
});
/* glisser-déposer une image sur une page */
D.addEventListener('dragover',e=>{if(pageOf(e.target)&&[...(e.dataTransfer&&e.dataTransfer.items||[])].some(i=>i.kind==='file')){e.preventDefault();}});
D.addEventListener('drop',async e=>{const el=pageOf(e.target);if(!el)return;const f=[...(e.dataTransfer.files||[])].find(f=>f.type.startsWith('image/'));if(!f)return;e.preventDefault();const pt=pagePt(el,e);addImage(await readImg(f),el,pt.x,pt.y);});
/* clic droit sur une page */
let MENU_AT=null;
/* v174 : clic droit + glisser = cadre violet ; dès qu'on relâche, l'IA explique ce qu'il y a dedans. Clic droit sans bouger = le menu, comme avant.
   (Sur Mac, le menu est demandé dès l'appui : il attend donc qu'on relâche.) */
let RD=null,RDT=0;
const rdEnd=()=>{RD=null;liveEnd();D.body.classList.remove('k174-rd');};
D.addEventListener('pointerdown',e=>{
  if(RD)rdEnd();if(e.button!==2||e.pointerType==='touch'||!VV()||VV().placing)return;const el=pageOf(e.target);if(!el||e.target.closest('.editing'))return;
  const pt=pagePt(el,e);RD={el,id:e.pointerId,x0:pt.x,y0:pt.y,cx:e.clientX,cy:e.clientY,r:null,menu:null,on:false};
},true);
D.addEventListener('pointermove',e=>{
  const d=RD;if(!d||e.pointerId!==d.id)return;if(!(e.buttons&2)){const m=d.menu,on=d.on;rdEnd();if(on)RDT=Date.now();else if(m)pgMenu(m);return;}
  if(!d.on){if(Math.hypot(e.clientX-d.cx,e.clientY-d.cy)<6)return;d.on=true;D.body.classList.add('k174-rd');if(SEL.el)selClear();D.querySelectorAll('.k91-ctx,#k91-trpop,.k91-hvb,#k91-tsbar').forEach(x=>x.remove());try{d.el.setPointerCapture(e.pointerId);}catch(_){}}
  const b=d.el.getBoundingClientRect(),x=clamp((e.clientX-b.left)/b.width,0,1),y=clamp((e.clientY-b.top)/b.height,0,1),F=farRect(d.el,d.x0,d.y0,e);
  d.far=F&&F.pages;d.r=[Math.min(d.x0,x),Math.min(d.y0,y),Math.max(d.x0,x),Math.max(d.y0,y)];liveBox(d.el,F?F.r:d.r,b);LBX.w.classList.add('k174-v');
},true);
D.addEventListener('pointerup',e=>{
  const d=RD;if(!d||e.pointerId!==d.id||e.button!==2)return;rdEnd();
  if(!d.on){if(d.menu)pgMenu(d.menu);return;}
  RDT=Date.now();if(d.far&&window.kcZoneMulti){window.kcZoneMulti(d.far,'ex');return;}
  const b=d.el.getBoundingClientRect(),w=(d.r[2]-d.r[0])*b.width,h=(d.r[3]-d.r[1])*b.height;
  if(w<12||h<8){etoast('Cadre trop petit : garde le clic droit appuyé et entoure ce que tu veux comprendre',true);return;}
  if(window.kcZoneDo)window.kcZoneDo(d.el,d.r,'ex');
},true);
D.addEventListener('pointercancel',rdEnd,true);
D.addEventListener('keydown',e=>{if(RD&&RD.on&&e.key==='Escape'){rdEnd();RDT=Date.now();e.stopPropagation();e.preventDefault();}},true);
D.addEventListener('contextmenu',e=>{
  if(RD||Date.now()-RDT<500){e.preventDefault();e.stopImmediatePropagation();if(RD&&!RD.on)RD.menu=e;return;}
  if(pageOf(e.target)){e.preventDefault();pgMenu(e);}
},true);
async function pgMenu(e){
  const el=pageOf(e.target);if(!el)return;
  const pt=pagePt(el,e);MENU_AT={el,x:pt.x,y:pt.y};
  D.querySelectorAll('.k91-ctx').forEach(x=>x.remove());
  const T=liveT(el,await pageText(el.dataset.doc,+el.dataset.p));const b=blockAim(T,pt.x,pt.y);if(b)trWarm(el,b.lines.flatMap(l=>l.w).map(w=>w.i));
  const obEl=e.target.closest('.k91-tx,.k91-img,.k91-note,.k91-pen'),doc=el.dataset.doc,im0=obEl?null:await ctImgAt(el,pt.x,pt.y);
  const ob=obEl?edList(doc).find(x=>x.id===obEl.dataset.id):marksAt(doc,+el.dataset.p,pt.x,pt.y);
  const wi=T&&b?wordAt(T,pt.x,pt.y):null,sw=T&&T.words.length?seenWord(el,T,pt.x,pt.y,e.clientX,e.clientY):null,wd=sw||wi&&wi.i>=0&&wi.d<.002?(sw?sw.tt.t:fixText(T.words[wi.i].t)).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,''):'';
  const lfx=T&&T.lines.length?lineAim(T,pt.x,pt.y):null,fxl=lfx&&window.kcFxFind?window.kcFxFind(lfx.t):'';   /* v212 */
  const NM={hl:'ce surlignage',bd:'le gras',ul:'le soulignement',st:'le texte barré',wo:'l’effacement',tx:'ce texte',note:'cette note',pen:'ce trait',img:'cette image'};
  const m=D.createElement('div');m.className='k91-ctx k91-pop';
  m.innerHTML=`${ob?`<button data-cx="sel"><span class="ms">tune</span>Modifier ${NM[ob.t]||''}</button><button data-cx="del" class="k91-danger"><span class="ms">delete</span>${ob.t==='wo'?(ob.im?'Remettre la photo':'Remettre le texte'):'Enlever '+(NM[ob.t]||'')}</button>${CLIPT.includes(ob.t)?'<button data-cx="cut"><span class="ms">content_cut</span>Couper<small>⌘/Ctrl + X</small></button><button data-cx="cpy"><span class="ms">content_copy</span>Copier<small>⌘/Ctrl + C</small></button>':''}<hr>`:''}${SEL.words.length?`<button data-cx="trsel"><span class="ms">translate</span>Traduire la sélection</button>`:''}${b?`<button data-cx="trb"><span class="ms">translate</span>Traduire ce paragraphe</button>`:''}
    ${wd?`<button data-cx="trw"><span class="ms">dictionary</span>Traduire « ${esc(wd.length>22?wd.slice(0,21)+'…':wd)} »</button>`:''}
    ${SEL.el===el&&SEL.words.length?'<button data-cx="exsel"><span class="ms">psychology_alt</span>Expliquer la sélection (IA)</button>':wd?`<button data-cx="exw"><span class="ms">psychology_alt</span>Expliquer « ${esc(wd.length>22?wd.slice(0,21)+'…':wd)} » (IA)</button>`:''}
    ${b?'<button data-cx="ctt"><span class="ms">edit_square</span>Modifier ce texte</button>':''}${im0?'<button data-cx="cti"><span class="ms">photo_size_select_large</span>Déplacer / redimensionner cette photo</button><button data-cx="ctd" class="k91-danger"><span class="ms">hide_image</span>Supprimer cette photo</button>':''}
    ${fxl?'<button data-cx="fx"><span class="ms">function</span>Faire vivre cette formule</button>':''}
    <button data-cx="zone"><span class="ms">crop_free</span>Expliquer une zone : tableau, schéma… (IA)</button>
    ${CLIP?`<button data-cx="pst"><span class="ms">content_paste_go</span>Coller ${CLIP.o.t==='img'?'l’image':CLIP.o.t==='note'?'la note':CLIP.o.t==='tx'?'le texte':'le trait'} ici</button>`:''}<button data-cx="paste"><span class="ms">content_paste</span>Coller une image ici<small>⌘/Ctrl + V</small></button>
    <button data-cx="img"><span class="ms">add_photo_alternate</span>Ajouter une image…</button>
    <button data-cx="tx"><span class="ms">title</span>Écrire du texte ici</button>
    <button data-cx="note"><span class="ms">sticky_note_2</span>Ajouter une note ici</button>
    <button data-cx="zoom"><span class="ms">zoom_out_map</span>Agrandir une image / une zone…</button>`;
  D.body.appendChild(m);
  m.style.left=Math.round(clamp(e.clientX,8,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.round(clamp(e.clientY,8,innerHeight-m.offsetHeight-8))+'px';
  m.addEventListener('pointerdown',ev=>ev.stopPropagation());
  m.addEventListener('click',async ev=>{const x=ev.target.closest('[data-cx]');if(!x)return;m.remove();const a=x.dataset.cx;if(a==='zone'){if(window.kcZoneAsk)window.kcZoneAsk();return;}
    if(a==='fx'){fxOpen(el,[lfx.x0,lfx.y0,lfx.x1,lfx.y1],fxl);return;}
    if(!ED.on&&(a==='tx'||a==='cti'||(a==='sel'&&ob&&['tx','img','pen'].includes(ob.t)))){ED.on=true;ED.tool='sel';edToolbar();edBtn();}
    if(a==='sel'&&ob)edSelect(doc,ob.id);
    else if(a==='del'&&ob)edDel(doc,ob.id);
    else if((a==='cut'||a==='cpy')&&ob)clipCopy({doc,o:ob},a==='cut');
    else if(a==='pst')clipPaste(el,pt.x,pt.y);
    else if(a==='ctt'){if(!ED.on){ED.on=true;}ED.tool='ct';edToolbar();edBtn();ctText(el,pt.x,pt.y);}
    else if(a==='cti'||a==='ctd'){await ctLift(el,im0);if(a==='ctd'){const s=selObj();if(s&&s.o.t==='img')edDel(s.doc,s.o.id);}}
    else if(a==='trsel')selAct('tr');
    else if(a==='exsel'){exWords(SEL.el,SEL.T||TXTR.get(tkey(SEL.el)),SEL.words);selClear();}
    else if(a==='exw'){if(sw){selClear();SEL.el=el;SEL.T=T;SEL.words=sw.ws;SEL.tt=sw.tt;exWords(el,T,SEL.words);selClear();}else exWords(el,T,[T.words[wi.i]]);}
    else if(a==='trw'){selClear();SEL.el=el;SEL.T=T;SEL.words=[T.words[wi.i]];selDraw();trPop(wd,el.querySelector('.k91-sel i')||el,true);}
    else if(a==='trb'){const ws=b.lines.flatMap(l=>l.w);selClear();SEL.el=el;SEL.T=T;SEL.words=ws;trSel();}
    else if(a==='paste'){
      try{const items=await navigator.clipboard.read();for(const it of items){const ty=it.types.find(t=>t.startsWith('image/'));if(ty){const bl=await it.getType(ty);addImage(await readImg(bl),el,pt.x,pt.y);return;}}
        notify('Pas d’image dans le presse-papiers : fais une capture (⌘ + Ctrl + Maj + 4 sur Mac) puis réessaie','err');}
      catch(err){notify('Appuie sur ⌘/Ctrl + V pour coller ton image','ok');}}
    else if(a==='img')pickImage(el,pt.x,pt.y);
    else if(a==='tx')newText(el,pt.x,pt.y);
    else if(a==='note')newNote(el,pt.x,pt.y);
    else if(a==='zoom'){ED.on=true;ED.tool='zoom';edToolbar();edBtn();htoast('Trace un cadre autour de l’image à agrandir');}
  });
  outsideClose(m);
}

/* v93 : « Pas ici » n'apparaît que quand la souris est sur la ligne surlignée (ou sur le bouton) */
let MKX=null,MKXT=0,TOUCHY=false;
D.addEventListener('pointerdown',e=>{TOUCHY=e.pointerType==='touch';},true);
D.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const v=$('ca-viewer');if(!v)return;
  let sid=null;const bx=e.target.closest&&e.target.closest('.ca-mkx');
  if(bx)sid=bx.dataset.s;else{const mk=e.target.closest&&e.target.closest('#ca-pages-course .ca-mk.sel');if(mk)sid=mk.dataset.s;}
  if(sid){clearTimeout(MKXT);MKXT=0;if(MKX!==sid){MKX=sid;v.querySelectorAll('.ca-mkx').forEach(b=>b.classList.toggle('k93-on',b.dataset.s===sid));}}
  else if(MKX&&!MKXT){MKXT=setTimeout(()=>{MKXT=0;MKX=null;v.querySelectorAll('.ca-mkx.k93-on').forEach(b=>b.classList.remove('k93-on'));},380);}
},{passive:true});
/* v94 : aussi quand on fait défiler sans bouger la souris, ou quand la souris sort de la fenêtre */
let MKP=null;D.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')MKP=[e.clientX,e.clientY];},{passive:true,capture:true});
function mkxOff(){clearTimeout(MKXT);MKXT=0;MKX=null;D.querySelectorAll('#ca-viewer .ca-mkx.k93-on').forEach(b=>b.classList.remove('k93-on'));}
D.addEventListener('scroll',e=>{if(!MKX||!MKP||!(e.target&&e.target.classList&&e.target.classList.contains('ca-scroll')))return;
  const t=D.elementFromPoint(MKP[0],MKP[1]),on=t&&t.closest&&(t.closest('.ca-mkx')||t.closest('#ca-pages-course .ca-mk.sel'));if(!on||(on.dataset.s!==MKX))mkxOff();},true);
D.addEventListener('mouseout',e=>{if(!e.relatedTarget&&MKX)mkxOff();});
/* v142 : un clic n'importe où ailleurs → « Pas ici » / « Retirer » disparaît tout de suite */
D.addEventListener('pointerdown',e=>{const v=$('ca-viewer');if(!v||(e.target.closest&&e.target.closest('.ca-mkx')))return;
  if(v.querySelector('.ca-mkx.k93-on')||v.classList.contains('k93-touch')){mkxOff();v.classList.remove('k93-touch');}},true);
/* les boutons sont redessinés à chaque clic : celui qui est sous la souris reste visible ; au doigt, toujours visibles */
new MutationObserver(ms=>{if(!ms.some(m=>m.target.classList&&m.target.classList.contains('ca-ov2')))return;const v=$('ca-viewer');if(!v)return;v.classList.toggle('k93-touch',TOUCHY);if(MKX)v.querySelectorAll('.ca-mkx').forEach(b=>b.classList.toggle('k93-on',b.dataset.s===MKX));}).observe(D.body,{childList:true,subtree:true});

/* ═════════════════════ 5. Ambiance + en-tête ═════════════════════ */
let SP_HOME=null,SP_EL=null,T0=0,TT=null;
function header(){
  const v=$('ca-viewer');if(!v)return;
  const top=v.querySelector('.ca-top');if(!top||top.querySelector('.k91-hg'))return;
  const g=D.createElement('div');g.className='k91-hg';
  g.innerHTML=`<span class="k91-nav" id="k91-nav"><button class="ca-ib" id="k91-back" title="Revenir à l’endroit d’avant (Alt + ←)" disabled><span class="ms">chevron_left</span></button><button class="ca-ib" id="k91-fwd" title="Revenir à l’endroit d’après (Alt + →)" disabled><span class="ms">chevron_right</span></button></span>
    <span class="k91-clock" id="k91-clock" title="Temps passé sur ce cours aujourd’hui"><span class="ms">timer</span><b>0:00</b></span>
    <button class="ca-ib" id="k91-mus" title="Musique (ta playlist)"><span class="ms">queue_music</span></button>
    <button class="ca-ib" id="k91-amb" title="Sons d’ambiance (pluie, café, forêt…)"><span class="ms">graphic_eq</span></button>
    <button class="ca-ib" id="k91-night" title="Lecture de nuit (pages sombres)"><span class="ms">dark_mode</span></button>
    <span class="k91-vsep"></span>
    <button class="ca-ib" id="k91-trb" title="Traduire (tout le document, une sélection, un mot…)"><span class="ms">translate</span></button>
    <button class="ca-ib" id="k91-edb" title="Modifier le PDF : surligner, gras, effacer, écrire, images…"><span class="ms">edit_document</span></button>
    <button class="ca-ib" id="k96-cahl" title="Cacher / montrer les surlignages"><span class="ms">format_ink_highlighter</span></button>
    <button class="ca-ib" id="k96-cafind" title="Chercher un mot dans le cours ou dans l’annale (Ctrl / ⌘ + F)"><span class="ms">search</span></button>
    <button class="ca-ib" id="k96-cadl" title="Télécharger le document modifié, ou extraire un Tema"><span class="ms">download</span></button>
    <button class="ca-ib" id="k93-tune" title="Personnaliser cette barre : enlever la musique, le minuteur…"><span class="ms">tune</span></button>`;
  const ref=top.querySelector('.ca-legend')||top.querySelector('.ca-zoom');top.insertBefore(g,ref);
  /* v230 : le même clic sert quand ces boutons sont dans l'en-tête du document de droite (kc-disposition.js) */
  g.addEventListener('click',window.kcTopAct=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
    if(b.id==='k91-back'||b.id==='k91-fwd'){navGo(b.id==='k91-back'?-1:1);return;}
    if(b.id==='k93-tune'){topCustomize(b);return;}
    if(/^k96-ca/.test(b.id)){if(window.kc96)window.kc96(b.id.slice(6),b);return;}
    if(b.id==='k91-mus'){if(typeof window.kcMusicDock==='function')window.kcMusicDock(b);else notify('Musique indisponible','err');}
    else if(b.id==='k91-amb'){if(typeof window.kcAmbOpen==='function')window.kcAmbOpen({currentTarget:b,stopPropagation(){}});}
    else if(b.id==='k91-night'){const on=!v.classList.contains('k91-night');v.classList.toggle('k91-night',on);SS('kp_k91_night',on?'1':'0');b.classList.toggle('on',on);if(on)nightAll(v);}
    else if(b.id==='k91-trb')trMenu(b);
    else if(b.id==='k91-edb'){ED.on=!ED.on;if(!ED.on){edFinish();if(ED.selId)edSelect(null);}if(ED.on)ED.tool=ED.last||'hl';edToolbar();edBtn();if(ED.on)API()&&API().toast('Modifier le PDF : choisis un outil en bas, puis glisse sur le texte (surligneur : un clic suffit pour un mot). Clic droit = images, texte, notes.',null,4200);}
  });
  if(LS('kp_k91_night','0')==='1'){v.classList.add('k91-night');$('k91-night').classList.add('on');}
  /* Spotify : le vrai lecteur dans l'en-tête, comme dans le QCM */
  const tb=$('sp-topbar');
  /* v93 : on garde l'élément lui-même (SP_EL) — avant, à la fermeture du lecteur il n'était plus dans la page, introuvable → Spotify disparaissait de l'accueil */
  if(tb&&D.body.classList.contains('sp-on')){if(tb.parentNode&&!top.contains(tb)&&!(tb.closest&&tb.closest('#ca-viewer')))SP_HOME={p:tb.parentNode,n:tb.nextSibling,kq:tb.classList.contains('kq-in')};SP_EL=tb;top.insertBefore(tb,g);tb.classList.add('kq-in','k91-in');}
  /* minuteur de lecture */
  T0=Date.now();const k='kp_k91_time',day=new Date().toDateString();let st=J(k,{});if(st.d!==day)st={d:day,s:{}};
  const id=VV()&&VV().P.id;const base=(st.s[id]||0);
  clearInterval(TT);TT=setInterval(()=>{const c=$('k91-clock');if(!c){clearInterval(TT);return;}if(D.hidden)return;
    const s=base+Math.round((Date.now()-T0)/1000),m=Math.floor(s/60);c.querySelector('b').textContent=(m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+':'+String(s%60).padStart(2,'0'));
    if(s%15===0){const o=J(k,{});if(o.d!==day){o.d=day;o.s={};}o.s[id]=s;SS(k,JSON.stringify(o));}},1000);
  if(window.kcRail)window.kcRail(v);
  tdUi();edBtn();topApply();navUi();
  /* Spotify arrive parfois après : on range à nouveau */
  setTimeout(topApply,800);setTimeout(()=>{topApply();tocFadeAll();},2500);
}
function spBack(){
  const tb=SP_EL||$('sp-topbar');if(!tb||!tb.classList.contains('k91-in'))return;
  const H=SP_HOME;tb.classList.remove('k91-in','k91-hid');if(!(H&&H.kq))tb.classList.remove('kq-in');
  /* v94 : le rang donné dans la barre du lecteur (style.order) restait → dans la barre de l'accueil, Spotify passait après les icônes et tout semblait déplacé */
  tb.style.removeProperty('order');delete tb.dataset.tk;if(!tb.getAttribute('style'))tb.removeAttribute('style');
  let home=H&&H.p&&H.p.isConnected?H.p:D.querySelector('header.topbar');
  if(home&&home.matches('header.topbar')&&window.kcSpHome&&window.kcSpHome(tb))home=null;
  if(home){try{home.insertBefore(tb,H&&H.n&&H.n.parentNode===home?H.n:(home.matches('header.topbar')?home.children[1]||null:null));}catch(e){home.appendChild(tb);}}
  SP_EL=null;
}
/* filet de sécurité : Spotify toujours remis dans la barre de l'accueil quand le lecteur n'est plus là */
new MutationObserver(()=>{if(SP_EL&&!$('ca-viewer'))spBack();const tb=$('sp-topbar');if(tb&&tb.parentNode&&tb.parentNode.matches&&tb.parentNode.matches('header.topbar')){tb.style.removeProperty('order');tb.classList.remove('k91-hid');}}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
new MutationObserver(ms=>{
  for(const m of ms){
    m.addedNodes.forEach(n=>{if(n.id==='ca-viewer')setTimeout(()=>{header();},30);});
    m.removedNodes.forEach(n=>{if(n.id==='ca-viewer'){spBack();ED.on=false;selClear();TS.length=0;NAV.back=[];NAV.fwd=[];NAV.settled={};NAV.last={};D.querySelectorAll('#k91-tsbar,.k91-topm,.k91-cpop,.kex').forEach(x=>x.remove());clearInterval(TT);D.querySelectorAll('.k91-pop,.k91-selbar,.k91-trpop').forEach(x=>x.remove());}});
  }
}).observe(D.body,{childList:true});
/* chaque page dessinée → traduction + modifications */
D.addEventListener('ca-rendered',e=>{const el=e.target;{const V=VV();if(V&&V.P&&attOld(V,el.dataset.doc))edSave();}{const c0=el.querySelector('canvas:not(.k91-bdc)');if(c0)c0._k93ok=1;}edDraw(el);tdPage(el);if(el.dataset.doc==='course')window.kcSm.calm('tx'+el.dataset.p,()=>{if(el.isConnected&&el.dataset.r)pageText('course',+el.dataset.p);});TS.filter(t=>t.doc===el.dataset.doc&&t.p===+el.dataset.p).forEach(t=>tsDraw(t));if(window.kcFitQz&&el.dataset.doc==='annale')window.kcFitQz(el);});

/* ═════════════════════ 6. v92 : revenir en arrière / en avant dans le document ═════════════════════ */
const NAV={back:[],fwd:[],settled:{},last:{},wheel:0,busy:0};
function navCur(doc){const a=API(),A=a&&a.anchorsGet();return A&&A[doc]&&A[doc].p?{doc,A:Object.assign({},A[doc])}:null;}
function navSame(a,b){return a&&b&&a.doc===b.doc&&a.A.p===b.A.p&&Math.abs(a.A.f-b.A.f)<.08;}
function navPush(doc){
  if(NAV.busy>Date.now())return;
  const c=NAV.settled[doc]||navCur(doc);if(!c)return;
  if(navSame(NAV.back[NAV.back.length-1],c))return;
  NAV.back.push(c);if(NAV.back.length>60)NAV.back.shift();NAV.fwd=[];navUi();
}
window.kcNavPush=navPush;
function navGo(dir){
  const from=dir<0?NAV.back:NAV.fwd,to=dir<0?NAV.fwd:NAV.back;const h=from.pop();if(!h)return;
  const cur=navCur(h.doc);if(cur)to.push(cur);
  const a=API();if(!a)return;
  const S=a.sc(h.doc);if(S&&S.hidden){const sw=D.querySelector(`#ca-viewer [data-a="doc"][data-d="${h.doc}"]`);if(sw)sw.click();}
  NAV.busy=Date.now()+500;
  if(a.prime)a.prime(h.doc,h.A.p);
  a.anchorRestore(h.doc,h.A);
  setTimeout(()=>{a.anchorRestore(h.doc,h.A);NAV.settled[h.doc]=navCur(h.doc);},120);
  const box=S&&S.querySelector('.ca-pages');if(box&&box.animate)box.animate([{opacity:.3,transform:`translateX(${dir<0?-14:14}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
  navUi();
}
function navUi(){const b=$('k91-back'),f=$('k91-fwd');if(b)b.disabled=!NAV.back.length;if(f)f.disabled=!NAV.fwd.length;}
/* un grand saut (thème, question, lien) = une étape ; la position « posée » d'avant le saut est gardée */
D.addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('#ca-viewer .ca-scroll'))NAV.wheel=Date.now();},{passive:true,capture:true});
D.addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End| )/.test(e.key))NAV.wheel=Date.now();},true);
D.addEventListener('scroll',e=>{
  const S=e.target;if(!S||!S.classList||!S.classList.contains('ca-scroll')||!S.closest('#ca-viewer'))return;
  const doc=S.dataset.doc,y=S.scrollTop,prev=NAV.last[doc];NAV.last[doc]=y;
  if(prev!=null&&Math.abs(y-prev)>S.clientHeight*1.3&&Date.now()-NAV.wheel>250&&!D.body.classList.contains('ca-resizing'))navPush(doc);
  clearTimeout(NAV['t'+doc]);NAV['t'+doc]=setTimeout(()=>{NAV.settled[doc]=navCur(doc);},450);
},true);
D.addEventListener('keydown',e=>{
  if(!$('ca-viewer')||(e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]')))return;
  if(e.altKey&&!e.metaKey&&!e.ctrlKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();e.stopPropagation();navGo(e.key==='ArrowLeft'?-1:1);}
},true);
/* boutons « précédent / suivant » de la souris */
D.addEventListener('mouseup',e=>{if(!$('ca-viewer')||!(e.target.closest&&e.target.closest('#ca-viewer')))return;if(e.button===3||e.button===4){e.preventDefault();navGo(e.button===3?-1:1);}},true);

/* ═════════════════════ 7. v92 : barre du haut personnalisable (montrer / cacher / ranger) ═════════════════════ */
const TOPI=[['lay','Disposition des documents','view_column','.ca-lay'],['sp','Spotify','music_note','#sp-topbar'],['nav','Retour / avancer','swap_horiz','#k91-nav'],['clock','Minuteur de lecture','timer','#k91-clock'],['mus','Musique (ma playlist)','queue_music','#k91-mus'],['amb','Sons d’ambiance','graphic_eq','#k91-amb'],['night','Lecture de nuit','dark_mode','#k91-night'],['trb','Traduire','translate','#k91-trb'],['edb','Modifier le PDF','edit_document','#k91-edb'],['hl','Cacher les surlignages','format_ink_highlighter','#k96-cahl'],['find','Chercher un mot','search','#k96-cafind'],['dl','Télécharger / extraire','download','#k96-cadl'],['legend','Légende 1× 2× 3×','palette','.ca-legend'],['zoom','Zoom','zoom_in','.ca-zoom']];
/* v96 : la même barre (mêmes boutons, même façon de la ranger) dans le panneau « cours » du QCM */
const TOPS=[['nav','Retour / avancer','swap_horiz','#k96-nav'],['clock','Minuteur de lecture','timer','#k96-clock'],['mus','Musique (ma playlist)','queue_music','#k96-mus'],['amb','Sons d’ambiance','graphic_eq','#k96-amb'],['hl','Cacher les surlignages','format_ink_highlighter','.kst-hlb'],['night','Lecture de nuit','dark_mode','#k96-night'],['trb','Traduire','translate','#k96-trb'],['edb','Modifier le PDF','edit_document','#k94-stedb'],['org','Organiser les pages','view_module','#k96-org'],['find','Chercher un mot','search','#k96-find'],['dl','Télécharger / extraire','download','#k96-dl'],['zoom','Zoom','zoom_in','#k96-zoom']];
const TOPX={ca:{key:'kp_k91_top',sel:'#ca-viewer .ca-top',items:TOPI,def:[]},st:{key:'kp_k96_top',sel:'#kst .k96-top',items:TOPS,def:['mus','amb','clock']}};
/* v140 : le reste de l'en-tête (pas déplaçable) : on choisit de le montrer ou non → classe k140h-… sur la page (kc-v140.css) */
TOPX.ca.extra=[['ttl','Nom du document','title'],['pgi','Page en cours','tag'],['sub','Nombre de questions','format_list_numbered'],['toc','Thèmes du cours','toc'],['dtr','Traduire (sur chaque document)','translate'],['dmx','Agrandir un document','open_in_full'],['rail','Barre de gauche','dock_to_right']];
TOPX.st.extra=[['find','Retrouver la question','my_location'],['srch','Chercher dans le cours','search'],['stoc','Thèmes du cours','toc'],['shits','Pages proposées','auto_awesome']];
const TX=x=>TOPX[typeof x==='string'&&TOPX[x]?x:'ca'];
function topCfg(x){const X=TX(x),I=X.items,c=J(X.key,{});const ord=(c.order||[]).filter(k=>I.some(t=>t[0]===k));I.forEach(t=>{if(!ord.includes(t[0])){const i=I.findIndex(y=>y[0]===t[0]);ord.splice(Math.min(i,ord.length),0,t[0]);}});return {order:ord,hide:c.hide||X.def};}
function topApply(x){
  const X=TX(x),top=D.querySelector(X.sel);if(!top)return;const c=topCfg(x);
  (X.extra||[]).forEach(t=>D.body.classList.toggle('k140h-'+t[0],c.hide.includes('x-'+t[0])));
  top.classList.add('k91-topc');
  const all=X===TOPX.ca?$('ca-viewer'):top;if(all!==top&&window.kcDispo)window.kcDispo.apply();   /* v230 : une partie des boutons peut être dans l'en-tête du document de droite (kc-disposition.js) */
  X.items.forEach(t=>{const el=all.querySelector(t[3]);if(!el)return;el.dataset.tk=t[0];el.style.order=String(10+c.order.indexOf(t[0]));el.classList.toggle('k91-hid',c.hide.includes(t[0]));});
}
function topCustomize(anchor,x){
  const X=TX(x);
  D.querySelectorAll('.k91-topm').forEach(x=>x.remove());
  const m=D.createElement('div');m.className='k91-pop k91-topm';
  const draw=()=>{const c=topCfg(x);
    m.innerHTML=`<div class="k91-ph"><span class="ms">tune</span>Barre du haut<small>glisse pour ranger</small></div><div class="k91-tl">${c.order.map(k=>{const t=X.items.find(y=>y[0]===k);const on=!c.hide.includes(k);
      return `<div class="k91-ti${on?'':' off'}" data-k="${k}"><span class="ms k91-grip" title="Glisser pour ranger">drag_indicator</span><span class="ms">${t[2]}</span><span class="k91-tn">${esc(t[1])}</span><label class="k91-sw"><input type="checkbox" ${on?'checked':''}><span></span></label></div>`;}).join('')}</div>
      ${X.extra?`<div class="k91-ph k140-ph2">Autour<small>montrer / cacher</small></div><div class="k140-xl">${X.extra.map(t=>{const on=!c.hide.includes('x-'+t[0]);return `<div class="k91-ti${on?'':' off'}" data-k="x-${t[0]}"><span class="ms">${t[2]}</span><span class="k91-tn">${esc(t[1])}</span><label class="k91-sw"><input type="checkbox" ${on?'checked':''}><span></span></label></div>`;}).join('')}</div>`:''}
      <button class="k91-wide" data-tr="reset"><span class="ms">restart_alt</span>Remettre comme avant</button>`;};
  draw();D.body.appendChild(m);
  const r=(anchor&&anchor.getBoundingClientRect)?anchor.getBoundingClientRect():{right:innerWidth-20,bottom:60};
  m.style.top=Math.round(Math.min(r.bottom+8,innerHeight-m.offsetHeight-10))+'px';m.style.left=Math.round(clamp(r.right-m.offsetWidth,8,innerWidth-m.offsetWidth-8))+'px';
  const save=(order,hide)=>{SS(X.key,JSON.stringify({order,hide}));topApply(x);};
  m.addEventListener('pointerdown',ev=>{ev.stopPropagation();
    /* v98 : toute la ligne se glisse, les autres s'écartent en douceur (kcSortRow, kc-mes-pdf.js) */
    const row=ev.target.closest('.k91-tl .k91-ti');if(!row||ev.target.closest('.k91-sw')||!window.kcSortRow)return;
    window.kcSortRow(row,ev,{axis:'y',done:o=>save(o.map(n=>n.dataset.k),topCfg(x).hide)});
  });
  m.addEventListener('change',ev=>{const row=ev.target.closest('.k91-ti');if(!row)return;const c=topCfg(x);const k=row.dataset.k;const hide=c.hide.filter(x=>x!==k);if(!ev.target.checked)hide.push(k);row.classList.toggle('off',!ev.target.checked);save(c.order,hide);});
  m.addEventListener('click',ev=>{if(ev.target.closest('[data-tr="reset"]')){SS(X.key,'{}');topApply(x);draw();}});
  outsideClose(m,anchor&&anchor.nodeType?anchor:null);
}
window.kcTopCustomize=topCustomize;
D.addEventListener('contextmenu',e=>{const top=e.target.closest&&e.target.closest('#ca-viewer :is(.ca-top,.ca-side)');if(!top||e.target.closest('input'))return;e.preventDefault();topCustomize({getBoundingClientRect:()=>({right:e.clientX+150,bottom:e.clientY})});},true);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ca-menu [data-a="k91top"]');if(!b)return;e.stopPropagation();const menu=$('ca-menu');if(menu)menu.hidden=true;topCustomize(D.querySelector('#ca-viewer [data-a="menu"]'));},true);

/* ═════════════════════ 8. v92-v93 : bandeau des thèmes (Tema 0, 1, 2…) qu'on fait défiler en glissant ═════════════════════ */
/* v93 : plus fluide — le déplacement suit le doigt à chaque image (requestAnimationFrame), élan calculé sur les 100 dernières ms,
   freinage régulier ; la molette fait glisser en douceur (au lieu de sauts de 100 px) */
let TOCD=null;
function tocFade(bar){if(!bar)return;const max=bar.scrollWidth-bar.clientWidth,l=bar.scrollLeft>2,r=bar.scrollLeft<max-2;if(bar.classList.contains('k91-fl')!==l)bar.classList.toggle('k91-fl',l);if(bar.classList.contains('k91-fr')!==r)bar.classList.toggle('k91-fr',r);}
function tocFadeAll(){D.querySelectorAll('.k90-toc').forEach(tocFade);}
function tocStop(bar){if(bar._k93in){cancelAnimationFrame(bar._k93in);bar._k93in=0;}if(bar._k93raf){cancelAnimationFrame(bar._k93raf);bar._k93raf=0;}bar._k93tx=null;}
function tocGlide(bar){   /* vers bar._k93tx, en douceur */
  /* v188 : la position est comptée ici (x), jamais relue : le navigateur arrondit scrollLeft, le glissement ne finissait donc jamais
     et ramenait la barre à sa place dès qu'on la faisait défiler */
  if(bar._k93raf)return;let last=performance.now(),x=bar.scrollLeft;
  const step=now=>{const t=bar._k93tx;if(t==null){bar._k93raf=0;return;}const dt=Math.min(48,now-last);last=now;const d=t-x;
    if(Math.abs(d)<.5){bar.scrollLeft=t;bar._k93tx=null;bar._k93raf=0;tocFade(bar);return;}
    x+=d*(1-Math.pow(.78,dt/16));bar.scrollLeft=x;tocFade(bar);bar._k93raf=requestAnimationFrame(step);};
  bar._k93raf=requestAnimationFrame(step);
}
D.addEventListener('pointerdown',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(!bar||e.button!==0||e.pointerType==='touch')return;tocStop(bar);
  TOCD={bar,x:e.clientX,sl:bar.scrollLeft,moved:false,id:e.pointerId,cx:e.clientX,raf:0,sm:[[performance.now(),e.clientX]]};},true);
D.addEventListener('pointermove',e=>{if(!TOCD||e.pointerId!==TOCD.id)return;const dx=e.clientX-TOCD.x;
  if(!TOCD.moved&&Math.abs(dx)>4){TOCD.moved=true;TOCD.bar.classList.add('k91-drag');try{TOCD.bar.setPointerCapture(e.pointerId);}catch(_){}}
  if(!TOCD.moved)return;e.preventDefault();TOCD.cx=e.clientX;const t=performance.now();TOCD.sm.push([t,e.clientX]);while(TOCD.sm.length>2&&t-TOCD.sm[0][0]>100)TOCD.sm.shift();
  if(!TOCD.raf){const d0=TOCD;d0.raf=requestAnimationFrame(()=>{d0.raf=0;d0.bar.scrollLeft=d0.sl-(d0.cx-d0.x);tocFade(d0.bar);});}},true);
D.addEventListener('pointerup',e=>{if(!TOCD||e.pointerId!==TOCD.id)return;const d=TOCD;TOCD=null;d.bar.classList.remove('k91-drag');
  if(!d.moved)return;d.bar._k91nc=Date.now();if(d.raf)cancelAnimationFrame(d.raf);d.bar.scrollLeft=d.sl-(d.cx-d.x);
  const a=d.sm[0],b=d.sm[d.sm.length-1];let v=b[0]-a[0]>5?(b[1]-a[1])/(b[0]-a[0]):0;   /* px / ms */
  if(performance.now()-b[0]>60)v=0;
  if(Math.abs(v)<.05)return;let last=performance.now();const bar=d.bar;
  const step=now=>{const dt=Math.min(40,now-last);last=now;bar.scrollLeft-=v*dt;v*=Math.pow(.94,dt/16);tocFade(bar);if(Math.abs(v)>.02&&bar._k93in)bar._k93in=requestAnimationFrame(step);else bar._k93in=0;};
  bar._k93in=requestAnimationFrame(step);},true);
D.addEventListener('pointerdown',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(bar&&bar._k93in){cancelAnimationFrame(bar._k93in);bar._k93in=0;}},true);
D.addEventListener('click',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(bar&&bar._k91nc&&Date.now()-bar._k91nc<300){e.stopPropagation();e.preventDefault();}},true);
D.addEventListener('wheel',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(!bar||e.ctrlKey||bar.scrollWidth<=bar.clientWidth)return;
  if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();const k=e.deltaMode===1?32:e.deltaMode===2?bar.clientWidth:1;const base=bar._k93tx!=null?bar._k93tx:bar.scrollLeft;
    bar._k93tx=clamp(base+e.deltaY*k,0,bar.scrollWidth-bar.clientWidth);tocGlide(bar);}
  else if(e.deltaX)tocStop(bar);   /* v188 : geste de côté = c'est la main qui décide */
},{passive:false,capture:true});
D.addEventListener('touchstart',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(bar)tocStop(bar);},{passive:true,capture:true});
D.addEventListener('scroll',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('k90-toc'))tocFade(e.target);},true);
/* le thème actif reste visible dans le bandeau */
new MutationObserver(ms=>{let any=false;ms.forEach(m=>{const t=m.target;if(t.classList&&t.classList.contains('k90-tocb')&&t.classList.contains('on')){any=true;const bar=t.closest('.k90-toc');if(bar&&!TOCD&&!bar._k93in){const b=bar.getBoundingClientRect(),r=t.getBoundingClientRect();const sg=bar.querySelector('.k233-seg'),sw=sg&&getComputedStyle(sg).position==='sticky'?sg.offsetWidth:0;/* v233 : les trois choix restent à gauche, le thème se place à côté */if(r.left<b.left+24+sw||r.right>b.right-30){bar._k93tx=clamp(bar.scrollLeft+(r.left-b.left)-Math.max(b.width/3,sw+14),0,bar.scrollWidth-bar.clientWidth);tocGlide(bar);}}}});if(any)setTimeout(tocFadeAll,350);}).observe(D.body,{attributes:true,attributeFilter:['class'],subtree:true});

/* ═════════════════════ 9. v93 : cadres des questions de l'annale = exactement la question ═════════════════════ */
/* Chaque cadre part de la ligne du numéro (« Q081 ») et va jusqu'à la dernière ligne de la question (« Cours : p. 23 »),
   à la largeur du texte (avant : toute la largeur de la page). Si l'annale dessine déjà une case autour de la question,
   le cadre se cale sur cette case. */
const RXQN=/^\s*(Q\s?\d{1,4}|\d{1,4}\s*[.)\-–]|pregunta\s*\d+|question\s*\d+|cuesti[oó]n\s*\d+)/i;
function pageBg(X){if(!X||!X.d)return [255,255,255];return modeColor(boxPx(X,.02,.02,.98,.98,900));}
/* une case dessinée autour du texte ? (trait continu à gauche, à droite, en haut et en bas, pas trop loin) */
function boxSnap(X,bb,bg){
  if(!X||!X.d)return null;const W=X.w,H=X.h;
  const ink=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return false;const i=(y*W+x)*4;return Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])>54;};
  const run=(dir,fixed,from,lim)=>{for(let v=from;dir<0?v>=lim:v<=lim;v+=dir){if(fixed.horiz?ink(fixed.v,v):ink(v,fixed.v))return v;}return null;};
  const ys=[.3,.55,.8].map(f=>Math.round((bb[1]+(bb[3]-bb[1])*f)*H)),xs=[.22,.5,.78].map(f=>Math.round((bb[0]+(bb[2]-bb[0])*f)*W));
  const edge=(vals,dir,start,lim,horiz)=>{const r=vals.map(v=>run(dir,{v,horiz},start,lim));if(r.some(v=>v==null))return null;const mn=Math.min(...r),mx=Math.max(...r);return mx-mn<=Math.max(3,W*.003)?(dir<0?mn:mx):null;};
  const L=edge(ys,-1,Math.floor(bb[0]*W)-3,Math.max(0,Math.floor((bb[0]-.08)*W)),false);if(L==null)return null;
  const R=edge(ys,1,Math.ceil(bb[2]*W)+3,Math.min(W-1,Math.ceil((bb[2]+.08)*W)),false);if(R==null)return null;
  const T=edge(xs,-1,Math.floor(bb[1]*H)-2,Math.max(0,Math.floor((bb[1]-.035)*H)),true);if(T==null)return null;
  const B=edge(xs,1,Math.ceil(bb[3]*H)+2,Math.min(H-1,Math.ceil((bb[3]+.035)*H)),true);if(B==null)return null;
  /* vrai trait fin (pas une grande zone colorée) : juste à l'intérieur du bord, la couleur redevient celle du fond ou du texte */
  return [L/W,T/H,(R+1)/W,(B+1)/H];
}
/* largeur réelle de la question : bandes colorées (bonne réponse en vert…) et filets compris, pas seulement le texte */
function contentX(X,bb,bg){
  const W=X.w,H=X.h,y0=Math.ceil(bb[1]*H)+2,y1=Math.floor(bb[3]*H)-2;let L=bb[0],R=bb[2];
  const ink=(x,y)=>{const i=(y*W+x)*4;return Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])>30;};
  const xl=Math.floor(Math.max(.015,bb[0]-.06)*W),xr=Math.ceil(Math.min(.985,bb[2]+.12)*W),bx0=Math.floor(bb[0]*W),bx1=Math.ceil(bb[2]*W);
  for(let y=y0;y<=y1;y+=2){
    for(let x=xr;x>bx1;x--){if(ink(x,y)){if(x/W>R)R=x/W;break;}}
    for(let x=xl;x<bx0;x++){if(ink(x,y)){if(x/W<L)L=x/W;break;}}
  }
  return [L,R];
}
/* v235 : la question est déjà dans une carte du PDF avec SA barre de couleur à gauche → {b: cadre exact de la carte, w: largeur de sa barre}.
   Le site pose alors sa couleur sur cette barre (avant : une 2e barre à côté, et un cadre qui débordait de la carte). */
function ownBar(X,bb,bg){
  const W=X.w,H=X.h,at=(x,y)=>{const i=(y*W+x)*4;return [X.d[i],X.d[i+1],X.d[i+2]];},vif=(x,y)=>{const c=at(x,y);return Math.max(...c)-Math.min(...c)>70;},ys=[];
  for(let i=0;i<=14;i++)ys.push(clamp(Math.round((bb[1]+(bb[3]-bb[1])*i/14)*H),0,H-1));
  const full=x=>{let n=0;for(let i=0;i<15;i++)if(vif(x,ys[i]))n++;return n>=14;},x1=Math.floor((bb[0]-.004)*W),x0=Math.max(0,Math.floor((bb[0]-.075)*W));let a=-1,z=-1;
  for(let x=x1;x>=x0;x--){if(full(x)){if(z<0)z=x;a=x;}else if(z>=0)break;}
  if(z<0||a<=x0||z-a+1<2||(z-a+1)/W>.02)return null;
  const m=(a+z)>>1,ym=ys[7];let t=ym,b=ym;while(t>0&&vif(m,t-1))t--;while(b<H-1&&vif(m,b+1))b++;
  if(t/H>bb[1]+.004||b/H<bb[3]-.004||(b-t)/H>.96||bb[1]-t/H>.06||b/H-bb[3]>.06)return null;
  /* bord droit de la carte : un trait fin, même très clair, sur toute la hauteur ; sinon la fin des bandes colorées */
  const y2=[];for(let i=1;i<14;i++)y2.push(Math.round(t+(b-t)*i/14));const ln=x=>{let n=0;for(const y of y2){const c=at(x,y);if(Math.abs(c[0]-bg[0])+Math.abs(c[1]-bg[1])+Math.abs(c[2]-bg[2])>9)n++;}return n>=12;};
  let r=0;for(let x=Math.min(W-2,Math.floor(.992*W));x>bb[2]*W-2;x--)if(ln(x)){r=(x+1)/W;break;}
  return {b:[a/W,t/H,r||Math.min(.985,Math.max(bb[2]+.012,contentX(X,bb,bg)[1]+.012)),(b+1)/H],w:(z-a+1)/W,r:!!r};
}
function fitQzNow(el,T){
  const V=VV();if(!V)return;
  /* position d'origine (posée par drawOverlays) gardée sur l'élément : un 2e passage repart d'elle, pas du cadre déjà ajusté */
  const zs=[...el.querySelectorAll('.ca-ov .ca-qz')].map(z=>{if(z.dataset.t0==null){const t0=parseFloat(z.style.top)/100,h0=parseFloat(z.style.height)/100;z.dataset.t0=t0;z.dataset.b0=t0+h0;}const t=+z.dataset.t0,b=+z.dataset.b0;return {z,id:z.dataset.q,t,b,first:!!z.querySelector('.ca-qtag,.ca-qdl')};}).sort((a,b)=>a.t-b.t);
  if(!zs.length)return;
  const cv=el.querySelector('canvas:not(.k91-bdc)'),ready=!!(cv&&cv._k93ok&&cv.width);   /* page vraiment dessinée (pas la toile vide du début) */
  const sig=(ready?cv.width:0)+'|'+zs.map(o=>o.id+':'+o.t.toFixed(3)+':'+o.b.toFixed(3)).join(',');
  let res=el._k93fit&&el._k93fit.sig===sig?el._k93fit.res:null;
  if(!res){
    const L=T.lines.filter(l=>l.y0>.006&&l.y1<.994).slice().sort((a,b)=>a.y0-b.y0);
    const X=ready?pxData(cv):null,bg=pageBg(X);
    /* ligne de départ de chaque cadre : la ligne du numéro (sa ligne de base ≈ haut du cadre + 0,034) */
    zs.forEach(o=>{let s=-1;
      if(o.first){const qy=o.t+.034;let bd=1;L.forEach((l,i)=>{const d=Math.abs((l.bl!=null?l.bl:l.y1)-qy);if(d<.014&&(d<bd-.004||(RXQN.test(l.t)&&!RXQN.test((L[s]||{}).t||'')&&d<bd+.006))){bd=d;s=i;}});}
      if(s<0)s=L.findIndex(l=>l.y0>=o.t-.002&&(!o.first||l.y0>=o.t+.012));
      o.s=s;});
    zs.forEach((o,k)=>{
      if(o.s<0){o.box=null;return;}
      const nx=zs.slice(k+1).find(n=>n.s>=0),hard=nx?L[nx.s].y0-.001:.985;
      /* lignes de la question ; après la fin lue dans l'annale, on garde les lignes collées juste dessous (« Cours : p. 5 »), pas un titre ni le pied de page */
      const ls=[];for(let i=o.s;i<L.length;i++){const l=L[i];if(i>o.s&&((nx&&i>=nx.s)||l.y0>=hard))break;
        if(i>o.s&&l.y0>=o.b-.004){const pv=ls[ls.length-1],hs=ls.map(x=>x.y1-x.y0).sort((a,b)=>a-b)[ls.length>>1]||.012,gap=l.y0-pv.y1;
          if(gap>Math.max(hs*1.25,.006)||(l.y1-l.y0)>hs*1.35||RXQN.test(l.t))break;}
        ls.push(l);}
      if(!ls.length){o.box=null;return;}
      o.ls=ls;o.fs=ls.map(l=>l.h).sort((a,b)=>a-b)[ls.length>>1];
      let bb=[Math.min(...ls.map(l=>l.x0)),Math.min(...ls.map(l=>l.y0)),Math.max(...ls.map(l=>l.x1)),Math.max(...ls.map(l=>l.y1))];
      const ow=X&&ownBar(X,bb,bg),sn=!ow&&X&&boxSnap(X,bb,bg);
      if(ow){o.box=ow.b;o.snap=1;o.own=ow.w;o.ownR=ow.r;}
      else if(sn&&sn[3]-sn[1]<.6)o.box=[sn[0]-.004,sn[1]-.003,sn[2]+.004,sn[3]+.003],o.snap=1;
      else{if(X){const cx=contentX(X,bb,bg);bb[0]=Math.min(bb[0],cx[0]);bb[2]=Math.max(bb[2],cx[1]);}
        /* v133 : le cadre prend toute la largeur de la colonne (les autres lignes de la page qui commencent au même endroit), pas seulement la largeur du texte de CETTE question */
        const qx=ls[0].x0,col=L.filter(l=>Math.abs(l.x0-qx)<.09&&l.x1-l.x0>.04);
        if(col.length>2){const cr=Math.max(...col.map(l=>l.x1)),cl=Math.min(...col.map(l=>l.x0));bb[2]=Math.max(bb[2],cr);bb[0]=Math.min(bb[0],cl);}
        /* v199 : une case plus large que le texte : le cadre va jusqu'à son bord droit (sauf s'il y a une autre colonne à droite) */
        if(X&&!L.some(l=>l.x0>bb[2]-.01&&l.y1>bb[1]&&l.y0<bb[3])){const R=vRules(X,bb[1],bb[3],bb[2]+.002,.985,bg);if(R.length)bb[2]=R[R.length-1][1];}
        /* v228 : même chose à gauche : le cadre part du bord de la case (avant : un vide entre la barre de couleur et la question) */
        let gl=.014;const tx=Math.min(...ls.map(l=>l.x0));if(X&&!L.some(l=>l.x1<tx&&l.x1>tx-.08&&l.y1>bb[1]&&l.y0<bb[3])){const R=vRules(X,bb[1],bb[3],Math.max(.004,tx-.06),tx-.002,bg);if(R.length){bb[0]=R[R.length-1][0];gl=.004;}}
        o.box=[bb[0]-gl,bb[1]-.008,bb[2]+.014,bb[3]+.009];}
    });
    /* v199 : même bord droit pour toutes les questions d'une colonne → étiquettes alignées */
    zs.forEach(o=>{if(!o.box||o.snap)return;const S=zs.filter(n=>n.box&&!n.snap&&Math.abs(n.box[0]-o.box[0])<.03),m=Math.max(...S.map(n=>n.box[2]));
      if(m>o.box[2]&&!L.some(l=>l.x0>o.box[2]-.01&&l.y1>o.box[1]&&l.y0<o.box[3]))o.box[2]=m;});
    {const S=zs.filter(o=>o.own),R=S.filter(o=>o.ownR).map(o=>o.box[2]);if(R.length)S.forEach(o=>{if(!o.ownR)o.box[2]=Math.max(...R);});}
    /* jamais deux cadres l'un sur l'autre */
    zs.forEach((o,k)=>{const n=zs.slice(k+1).find(x=>x.box);if(o.box&&n&&o.box[3]>n.box[1]-.003){const m=(o.box[3]+n.box[1])/2;o.box[3]=m-.0015;n.box[1]=m+.0015;}});
    res=new Map();zs.forEach(o=>{if(!o.box)return;const b=o.box.map(v=>clamp(v,.003,.997));
      /* v167 : lignes de la question (de bas en haut) avec la place libre à leur droite : [milieu, place, hauteur] → l'étiquette se pose sur une ligne courte, jamais sur du texte ni sur la question suivante */
      const rows=[];o.ls.slice().reverse().forEach(l=>{const m=(l.y0+l.y1)/2,r=rows.find(q=>Math.abs(q[0]-m)<(l.y1-l.y0)*.5);if(r)r[1]=Math.min(r[1],b[2]-l.x1);else rows.push([m,b[2]-l.x1,l.y1-l.y0]);});
      const rt=X?ruleAt(X,rows,b,bg):0;   /* v199 : le trait de la case, à droite, n'est pas du texte : on part juste à sa gauche */
      if(X)rows.forEach(r=>{const x0=b[2]-(rt?rt+.003:.012);let x=x0;const lo=Math.max(b[0],b[2]-r[1]+.004);while(x>lo){const px=boxPx(X,Math.max(lo,x-.012),r[0]-r[2]*.35,x,r[0]+r[2]*.35,40);if(px.some(c=>dst(c,bg)>70))break;x-=.012;}if(x>lo||x0<=lo)r[1]=Math.max(0,b[2]-x);});   /* image ou texte à droite de la ligne : pas libre */
      res.set(o.id+':'+o.t.toFixed(3),{b,own:o.own,snap:o.snap,fs:o.fs,rows,rt});});
    /* v228 : les barres de couleur d'une même colonne sont sur une seule ligne verticale, quel que soit le cadre de chaque question (case dessinée, texte en retrait…) */
    const CO=[];[...res.values()].filter(r=>!r.own).forEach(r=>{let c=CO.find(c=>Math.min(c.r,r.b[2])-Math.max(c.l,r.b[0])>Math.min(c.r-c.l,r.b[2]-r.b[0])*.6);if(!c)CO.push(c={l:r.b[0],r:r.b[2]});c.l=Math.min(c.l,r.b[0]);c.r=Math.max(c.r,r.b[2]);r.co=c;});
    [...res.values()].forEach(r=>{if(r.co)r.x=r.co.l;});
    if(ready)el._k93fit={sig,res};
  }
  zs.forEach(o=>{const r=res.get(o.id+':'+o.t.toFixed(3));if(!r)return;const b=r.b;
    o.z.style.top=(b[1]*100).toFixed(2)+'%';o.z.style.height=((b[3]-b[1])*100).toFixed(2)+'%';o.z.style.left=(b[0]*100).toFixed(2)+'%';o.z.style.width=((b[2]-b[0])*100).toFixed(2)+'%';o.z.style.right='auto';o.z.classList.add('k93-fit');o.z.classList.toggle('k93-snap',!!r.snap);o.z.classList.toggle('k235-own',!!r.own);if(r.own)o.z.style.setProperty('--ow',(r.own/(b[2]-b[0])*100).toFixed(2)+'%');o.z.dataset.bx=r.x!=null?r.x.toFixed(4):'';if(r.fs)o.z._fs=r.fs;tagPlace(el,o.z,r);});
  barAlign(el,zs,ready);
}
/* v228 : même ligne aussi d'une page à l'autre : la position la plus à gauche vue dans ce document, par colonne (à 7 % près) */
function barAlign(el,zs,ready){   /* ready : page dessinée, position sûre ; sinon on suit les autres pages */
  const V=VV();if(!V)return;const M=V._qbx||(V._qbx=[]);let ch=false;
  zs.forEach(o=>{const x=parseFloat(o.z.dataset.bx);if(isNaN(x)||!ready)return;const c=M.find(m=>Math.abs(m.x-x)<.07);if(!c){M.push({x});ch=true;}else if(x<c.x-.0004){c.x=x;ch=true;}});
  const put=z=>{const x=parseFloat(z.dataset.bx);if(isNaN(x))return;const c=M.find(m=>Math.abs(m.x-x)<.07),l=parseFloat(z.style.left)/100,w=parseFloat(z.style.width)/100;z.style.setProperty('--qx',c&&w?((c.x-l)/w*100).toFixed(2)+'%':'0%');};
  (ch?[...D.querySelectorAll('#ca-pages-annale .ca-qz.k93-fit')]:zs.map(o=>o.z)).forEach(put);
}
/* v199 : traits verticaux continus (bord d'une case) entre xa et xb, sur toute la hauteur ya–yb → [gauche, droite] de chacun.
   Vus sur presque toutes les hauteurs : une lettre, une coche ou une large zone colorée ne comptent pas. */
function vRules(X,ya,yb,xa,xb,bg){
  const W=X.w,H=X.h,ink=(x,y)=>{const i=(y*W+x)*4;return Math.abs(X.d[i]-bg[0])+Math.abs(X.d[i+1]-bg[1])+Math.abs(X.d[i+2]-bg[2])>40;},ys=[],out=[];
  for(let i=0;i<=14;i++)ys.push(clamp(Math.round((ya+(yb-ya)*i/14)*H),0,H-1));
  const x0=Math.max(1,Math.round(xa*W)),x1=Math.min(W-1,Math.round(xb*W)),full=x=>{let n=0;for(let i=0;i<15;i++){if(ink(x,ys[i]))n++;else if(i-n>=2)return false;}return n>=13;};
  for(let x=x0;x<=x1;x++)if(full(x)){let n=x;while(n<x1&&full(n+1))n++;if(n-x<=Math.max(6,W*.006))out.push([x/W,(n+1)/W]);x=n;}
  return out;
}
/* distance entre le bord droit du cadre et le trait de la case juste à sa gauche (0 = pas de trait) */
function ruleAt(X,rows,b,bg){
  const R=vRules(X,Math.min(...rows.map(r=>r[0])),Math.max(...rows.map(r=>r[0])),b[2]-.045,b[2]+.002,bg);return R.length?Math.max(0,b[2]-R[0][0]):0;
}
/* v167 : petite étiquette « p. 191, 192 » + boutons, sur une même ligne, à droite d'une ligne courte de LA question */
/* v168 : toutes les étiquettes d'un coup, juste avant l'affichage — d'abord lire la taille des pages, ensuite écrire.
   (v167 lisait la taille après chaque écriture : la page entière était recalculée ~1000 fois par clic → site figé 20 s) */
let TGQ=new Map(),TGR=0;
function tagPlace(el,z,r){
  if(!TGQ.has(el))TGQ.set(el,new Map());TGQ.get(el).set(z,r);
  if(!TGR)TGR=requestAnimationFrame(()=>{TGR=0;const Q=TGQ;TGQ=new Map();const L=[...Q].filter(([e])=>e.isConnected).map(([e,m])=>[m,e.clientWidth,e.clientHeight]);L.forEach(([m,w,h])=>m.forEach((r,z)=>{if(z.isConnected)tagPut(z,r,w,h);}));});
}
function tagPut(z,r,PW,PH){
  const f=z.querySelector('.k167-f');if(!f)return;const tag=f.querySelector('.ca-qtag'),b=r.b,bh=(b[3]-b[1])*PH;if(!PW||!tag)return;
  const lh=(r.fs||.012)*PH,fs=clamp(lh*.8,8,10.5);f.style.setProperty('--k7s',fs.toFixed(1)+'px');
  const n=tag.textContent.length,tw=n*fs*.56+10,bw=5*Math.max(18,fs*2)+6,th=fs*1.25+2,rt=(r.rt||0)*PW+4,
    /* place vraiment libre : aussi celle des lignes voisines que l'étiquette toucherait */
    R=r.rows.map(q=>[q[0],Math.min(...r.rows.filter(o=>Math.abs(o[0]-q[0])*PH<(o[2]*PH*.8+th)/2).map(o=>o[1]),q[1])]),row=R.find(q=>q[1]*PW-rt>=tw+bw+4)||R.filter(q=>q[1]*PW-rt>=tw+2).sort((x,y)=>y[1]-x[1])[0];
  f.classList.toggle('k167-m',!row);
  if(row){f.style.top=clamp((row[0]-b[1])*PH,fs*.8,bh-fs*.8).toFixed(1)+'px';f.style.right=rt.toFixed(1)+'px';return;}
  /* toutes les lignes sont pleines : dans la marge de droite, hors du texte, à hauteur de la dernière ligne (une page par ligne) */
  const l=r.rows[0]||[b[3],0,0],mg=(1-b[2])*PW-4;f.style.top=clamp((l[0]-b[1])*PH,fs*.8,bh-fs*.8).toFixed(1)+'px';f.style.right=mg>=fs*2.6?(-mg)+'px':'2px';f.style.setProperty('--k7w',Math.max(fs*2.6,mg)+'px');
}
window.kcFitQz=function(el){
  const V=VV();if(!V||!el||el.dataset.doc!=='annale')return;
  const key=tkeyOf(V,'annale',+el.dataset.p),T=TXTR.get(key);
  if(T){fitQzNow(el,T);return;}
  if(!V.pdf.annale)return;
  pageText('annale',+el.dataset.p).then(T2=>{if(T2&&el.isConnected)fitQzNow(el,T2);}).catch(()=>{});
};

/* ═════════════════════ 10. v94 : le même éditeur dans le panneau « cours à côté » du QCM ═════════════════════ */
function stBtn(){
  const p=$('kst');if(!p)return;const h=p.querySelector('.kst-h');if(!h||p.querySelector('.k96-top'))return;
  /* v96 : même barre que Cours ↔ Annales (mêmes boutons, même personnalisation), sous le nom du cours */
  const g=D.createElement('div');g.className='k96-top';
  const B=(id,ic,t)=>`<button type="button" class="kst-b" id="${id}" title="${t}"><span class="ms">${ic}</span></button>`;
  g.innerHTML=`<span class="k96-nv" id="k96-nav"><button type="button" class="kst-b" data-n="-1" title="Revenir à l’endroit d’avant" disabled><span class="ms">chevron_left</span></button><button type="button" class="kst-b" data-n="1" title="Revenir à l’endroit d’après" disabled><span class="ms">chevron_right</span></button></span>
    <span class="k96-ck" id="k96-clock" title="Temps passé sur ce cours aujourd’hui"><span class="ms">timer</span><b>0:00</b></span>`
    +B('k96-mus','queue_music','Musique (ta playlist)')+B('k96-amb','graphic_eq','Sons d’ambiance')+B('k96-night','dark_mode','Lecture de nuit (pages sombres)')+B('k96-trb','translate','Traduire (tout le document, une sélection, un mot…)')
    +B('k94-stedb','edit_document','Modifier le PDF : surligner, gras, texte, images…')+B('k96-org','view_module','Organiser les pages : ajouter, déplacer, supprimer…')+B('k96-find','search','Chercher un mot dans le cours (Ctrl / ⌘ + F)')+B('k96-dl','download','Télécharger le document modifié, ou extraire un Tema')
    +`<span class="k96-nv" id="k96-zoom"></span>`+B('k96-tune','tune','Personnaliser cette barre');
  h.after(g);
  const hl=h.querySelector('.kst-hlb');if(hl)g.insertBefore(hl,$('k96-night'));
  const z=$('k96-zoom');['zoomout','zoomin'].forEach(k=>{const b=h.querySelector(`[data-st="${k}"]`);if(b)z.appendChild(b);});
  g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.st)return;e.stopPropagation();
    if(b.id==='k96-tune'){topCustomize(b,'st');return;}
    if(b.id==='k96-mus'){if(typeof window.kcMusicDock==='function')window.kcMusicDock(b);return;}
    if(b.id==='k96-amb'){if(typeof window.kcAmbOpen==='function')window.kcAmbOpen({currentTarget:b,stopPropagation(){}});return;}
    if(b.id==='k96-night'){const on=!p.classList.contains('k91-night');p.classList.toggle('k91-night',on);SS('kp_k91_night',on?'1':'0');b.classList.toggle('on',on);if(on)nightAll(p);return;}
    if(b.dataset.n){if(window.kc96)window.kc96('nav',b);return;}
    if(!studyV()){notify('Ouvre d’abord le PDF du cours','err');return;}
    if(b.id==='k96-trb'){trMenu(b);return;}
    if(b.id==='k94-stedb'){ED.on=!ED.on;if(!ED.on){edFinish();if(ED.selId)edSelect(null);}if(ED.on)ED.tool=ED.last||'hl';edToolbar();edBtn();if(ED.on)htoast('Modifier le PDF : choisis un outil en bas, puis glisse sur le texte (surligneur : un clic suffit pour un mot). Clic droit = images, texte, notes.');return;}
    if(window.kc96)window.kc96(b.id.slice(4),b);
  });
  g.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();topCustomize({getBoundingClientRect:()=>({right:e.clientX+150,bottom:e.clientY})},'st');});
  if(LS('kp_k91_night','0')==='1'){p.classList.add('k91-night');$('k96-night').classList.add('on');}
  topApply('st');edBtn();tdUi();
}
/* minuteur du panneau */
setInterval(()=>{const c=$('k96-clock');if(!c||D.hidden||!D.body.classList.contains('kst-on')||!SV||c.classList.contains('k91-hid'))return;
  const k='kp_k91_time',day=new Date().toDateString();let st=J(k,{});if(st.d!==day)st={d:day,s:{}};const id='kst:'+SV.cid;if(c._id!==id){c._id=id;c._s=st.s[id]||0;}
  c._s++;const m=Math.floor(c._s/60);c.querySelector('b').textContent=m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+':'+String(c._s%60).padStart(2,'0');
  if(c._s%15===0){st.s[id]=c._s;SS(k,JSON.stringify(st));}},1000);
D.addEventListener('kst-rendered',e=>{const el=e.target;if(!el||!studyV())return;if(attOld(VV(),'study'))edSave();const c0=el.querySelector('canvas:not(.k91-bdc)');if(c0)c0._k93ok=1;edDraw(el);tdPage(el);TS.filter(t=>t.doc==='study'&&t.p===+el.dataset.p).forEach(t=>tsDraw(t));});
let STON=false,STCID=null;
new MutationObserver(()=>{
  const on=D.body.classList.contains('kst-on');if(on)stBtn();
  const S=window._kstDebug&&window._kstDebug.ST,cid=on&&S?S.cid:null;
  if((STON&&!on)||(on&&STCID&&cid&&cid!==STCID)){   /* panneau fermé, ou autre cours : on range tout */
    if(!$('ca-viewer')){if(SV)stSave();ED.on=false;edToolbar();edBtn();selClear();ED.selId=null;ED.editId=null;obarClose();TS.length=0;ED.undo=[];ED.redo=[];
      D.querySelectorAll('#k91-tsbar,.k91-pop,.k91-selbar,.k91-trpop,.k94-pal,#k93-spkpill').forEach(x=>x.remove());}}
  if(on&&cid&&(cid!==STCID||!STON))setTimeout(()=>{if(studyV())tdUi();},400);
  STON=on;STCID=cid;
}).observe(D.body,{attributes:true,attributeFilter:['class']});

/* v101 : barre d'onglets du lecteur (kc-page-qcm.js) : null = lire, 'ct' = modifier, 'hl' = surligner… */
function edMode(t){edFinish();if(ED.selId)edSelect(null);if(SEL.el)selClear();ED.on=!!t;if(t){ED.tool=t;toolKeep();}edToolbar();edBtn();}
window._k91={lkFlush,stSave,pageImgs,litLine,ctJoin,edFinish,newText,noHl,ownFills,natOff,natIn,rAnd,seenText,inZone,ctFrames,tsRemove,tdRects:selRects,pos,nearWord,lineAim,dragWords,ctHit,ctList,blockAim,caretTo,ctChar,liveT,groupsOf,refAt,attOn,zoneTr,clipCopy,clipPaste,whiten,solid,ocrWorker,rSub,boldRender,tdSave,tdPrefetch,get TRS(){return TRS;},edMode,gFont,VV,studyV,pageEl,pagesOf,scrollerOf,curP,edDraw,edDrawDoc,tdPage,tdUi,trMenu,place,outsideClose,htoast,topCfg,TOPX,ffCss,famCss,ctText,ctLift,ctImgAt,pageImgs,tkeyOf,LN,get SV(){return SV;},pageText,translate,fixText,ED,SEL,edList,tdState,tdRefresh,TS,NAV,topApply,fitQzNow,lineRects,applyMark,edSelect,selObj,marksAt,covers,fontOk,TXTR,boxSnap};
})();
