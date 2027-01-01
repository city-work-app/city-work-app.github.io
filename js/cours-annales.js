/* =========================================================
   cours-annales.js — Relier un cours (PDF) aux annales (PDF)
   • Le cours est découpé en passages (une puce, une phrase, un bloc de lignes).
   • Chaque question d'annale est reliée au(x) passage(s) qui contiennent la
     réponse : IA gratuite du navigateur (Transformers.js) ou Gemini (clé).
   • Lecteur : passages colorés (1× jaune, 2× orange, 3× et + rouge) ;
     clic sur un passage → la question ; clic sur une question → le passage.
   • Stockage : IndexedDB (les PDF sont trop gros pour localStorage).
   ========================================================= */
(function(){
'use strict';

/* ───────────────────────── Outils ───────────────────────── */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const newId=()=>'ca'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ───────────────────────── Stockage (IndexedDB) ───────────────────────── */
const DB_NAME='kineplus-cours-annales',STORE='projets';
let dbP=null;
function db(){
  if(!dbP)dbP=new Promise((res,rej)=>{
    if(!window.indexedDB){rej(new Error('stockage indisponible dans ce navigateur'));return;}
    const r=indexedDB.open(DB_NAME,1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:'id'});};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error||new Error('IndexedDB'));
  });
  return dbP;
}
async function tx(mode,fn){const d=await db();return new Promise((res,rej)=>{const t=d.transaction(STORE,mode),s=t.objectStore(STORE);let out;const r=fn(s);if(r)r.onsuccess=()=>{out=r.result;};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('écriture annulée (mémoire pleine ?)'));});}
const dbAll=()=>tx('readonly',s=>s.getAll());
const dbGet0=id=>tx('readonly',s=>s.get(id));
/* v153 : projet d'avant l'alignement des pages → liens refaits une fois, puis enregistrés (aussi quand on passe par le QCM ou le lecteur d'annale) */
const ALG=new Map();
async function dbGet(id){
  if(ALG.has(id))await ALG.get(id);
  const P=await dbGet0(id);
  if(P&&!(V&&V.P&&V.P.id===id)&&ansFix(P.qs,P))dbPut(P).catch(()=>{});   /* v159 */
  if(!P||P.solo||!P.course||!P.annale||exOk(P)||P.pgMap&&!hlLost(P)||!(P.qs||[]).some(q=>(q.coursP||[]).length)||!(P.segs||[]).length||!(P.pages||[]).length||V&&V.P&&V.P.id===id)return P;
  const job=(async()=>{try{await hlBack(P);const n=exactRun(P);if(P.relo)await relocate(P);temaSetup(P);await dbPut(P);console.info('[cours-annales] pages alignées :',n);}catch(e){console.warn('[cours-annales] alignement',e);}})();
  ALG.set(id,job);await job;ALG.delete(id);return P;
}
const dbPut=o=>{try{if(window._kcPS)window._kcPS.touch(o);}catch(e){}return tx('readwrite',s=>s.put(o));};   /* v158 : liste des PDF identiques à jour (kc-pdfsync.js) */
const dbDel=id=>{if(window._kcPS)window._kcPS.gone('ca',id);return tx('readwrite',s=>s.delete(id));};

/* ───────────────────────── 1. Le cours : découpage en passages ───────────────────────── */
const RX_BULLET=/^(?:[•▪◦●○■□►▶✓✔➢➤→\-–—·*]\s*|\(?\d{1,2}[.)]\s+|[a-h]\)\s+)/;
/* v220 : chiffre écrit seul (« 50-60% », « > 15 cmH », ou un très gros nombre d'une diapo) : avant il était jeté (moins de 4 lettres), donc jamais trouvé dans le cours.
   Il devient un passage {num:1} ; kc-ref.js le rattache à son étiquette (« Institucionalizados »). Numéros de page et de liste : non. */
const RX_NUM=/\d\s?[%‰°º]|[<>≥≤±~]\s?\d|\d\s*(?:-|–|—|a|à|\/|:)\s*\d|\d\s?(?:ml|cc|cm|mm|kg|mg|gr?|min|seg|s|h|hz|m|l|w)\b/i;
function numPart(t,h,med,y){return /\d/.test(t)&&t.length<26&&y>.05&&y<.93&&!/^\(?\d{1,2}[°º]?[.)]*$/.test(t)&&RX_NUM.test(t)||/^[+~]?(?:\d{3,}|\d+(?:[.,]\d+)+)$/.test(t)&&h>med*1.7&&y>.08&&y<.92;}
/* v224 : chiffre romain (ou 0 à 12) seul dans sa case : la colonne « Grado | 0, I, II, III, IV » d'un tableau. Avant il était jeté (moins de 4 lettres) : « Prolapso grado IV » ne pouvait pas trouver sa ligne.
   Gardé seulement s'il y en a au moins deux, l'un sous l'autre. {num:1, rom:1, hc:titre de la colonne} ; kc-ref.js y rattache la ligne. */
const RX_ROM=/^\(?(X{0,1}(?:IX|IV|V?I{1,3}|V|X))(?:\s?[-–\/]\s?(X{0,1}(?:IX|IV|V?I{1,3}|V|X)))?\)?[.):]?$/;
function romKeep(L,lines,W,H){
  const R=L.filter(x=>x.rom);if(R.length<2)return [];
  const col=a=>R.filter(b=>Math.min(a.r[0][2],b.r[0][2])-Math.max(a.r[0][0],b.r[0][0])>-.004&&Math.abs((a.r[0][0]+a.r[0][2])/2-(b.r[0][0]+b.r[0][2])/2)<.03),out=[];
  L.forEach(a=>{const C=col(a).filter(b=>b!==a);if(C.length<(a.rom?1:2)||!C.some(b=>b.t!==a.t))return;
    const top=Math.min(a.r[0][1],...C.map(b=>b.r[0][1])),hh=a.r[0][3]-a.r[0][1],c0=(a.r[0][0]+a.r[0][2])/2;
    const h=lines.map(l=>({t:l.t,x0:l.x0/W,x1:l.x1/W,y1:(l.y+l.h*.24)/H})).filter(l=>/^[A-Za-zÀ-ÿ]{4,14}s?$/.test(String(l.t).trim())&&l.y1<=top+hh*.3&&top-l.y1<hh*3&&(l.x1>l.x0?c0>=l.x0-.02&&c0<=l.x1+.02:Math.abs(l.x0-c0)<.05)).sort((x,y)=>y.y1-x.y1)[0];
    out.push(Object.assign({},a,{num:1,rom:1,hc:h?String(h.t).trim():'',...(h?{hy:+h.y1.toFixed(4)}:{})}));});
  out.forEach(a=>{if(!a.hc){const b=out.find(b=>b.hc&&Math.abs((a.r[0][0]+a.r[0][2]-b.r[0][0]-b.r[0][2])/2)<.03);if(b)a.hc=b.hc;}});
  return out;
}
const pOpen=o=>window.kcPolice?window.kcPolice.open(o):o;   /* v235 : garde les polices (lettres abîmées, même écriture) */
async function readCourse(bytes,prog){
  const pdf=await pdfjsLib.getDocument(pOpen({data:bytes})).promise;
  const pages=[],segs=[],hl=[],nums=[];let hasHL=false,oldAnnales=false;
  for(let p=1;p<=pdf.numPages;p++){
    if(prog)prog(`Lecture du cours : page ${p} sur ${pdf.numPages}…`,p/pdf.numPages);
    const page=await pdf.getPage(p),vp=page.getViewport({scale:1}),W=vp.width,H=vp.height;
    const [tc,ann]=await Promise.all([page.getTextContent(),page.getAnnotations().catch(()=>[])]);
    if(ann.some(a=>a.subtype==='Highlight'))hasHL=true;
    if(ann.some(a=>a.titleObj&&/annales?/i.test(a.titleObj.str||'')))oldAnnales=true;
    hlCollect(ann,vp,p,hl);if(window.kcPolice)await window.kcPolice.fix(page,tc);await invFix(page,tc,vp);
    const lines=pageLines(tc,vp);
    const blocks=pageBlocks(lines);
    let title='';
    { const top=lines.filter(l=>l.y<H*.4&&/[a-zA-ZÀ-ÿ]{3}/.test(l.t)).sort((a,b)=>b.h-a.h||a.y-b.y)[0]; if(top)title=top.t.slice(0,120); }
    pages.push({w:W,h:H,title});
    const hh=lines.map(l=>l.h).sort((a,b)=>a-b),hm=hh[hh.length>>1]||10,RM=[];let nn=0;
    for(const b of blocks){
      for(const part of splitSentences(b.lines)){
        if(part.t.replace(/[^a-zA-ZÀ-ÿ]/g,'').length<4){
          if(part.r.length===1&&numPart(part.t,b.lines[0].h,hm,b.lines[0].y/H))nums.push({id:'D'+p+'_'+(++nn),p,t:part.t,num:1,sec:'',hd:false,title:false,
            r:part.r.map(R=>[+(R[0]/W).toFixed(4),+((R[1]-R[3]*.86)/H).toFixed(4),+(R[2]/W).toFixed(4),+((R[1]+R[3]*.24)/H).toFixed(4)])});
          continue;}
        segs.push({id:'S'+(segs.length+1),p,t:part.t,...(part.lt.length>1?{lt:part.lt}:{}),
          r:part.r.map(R=>[+(R[0]/W).toFixed(4),+((R[1]-R[3]*.86)/H).toFixed(4),+(R[2]/W).toFixed(4),+((R[1]+R[3]*.24)/H).toFixed(4)]),
          big:b.lines[0].h,x0:b.x0/W,y0:b.lines[0].y/H,
          hd:(part.n||part.r.length)<=2&&b.lines[0].y<H*.3&&part.t.length<130&&!/[.:;!?]$/.test(part.t)&&!RX_BULLET.test(part.t)});   // sous-titre de diapo
      }
    }
    lines.forEach(l=>{const t=String(l.t).trim(),rom=RX_ROM.test(t);if(rom||/^\d{1,2}$/.test(t))RM.push({id:'R'+p+'_'+(RM.length+1),p,t,rom,sec:'',hd:false,title:false,r:[[+(l.x0/W).toFixed(4),+((l.y-l.h*.86)/H).toFixed(4),+(l.x1/W).toFixed(4),+((l.y+l.h*.24)/H).toFixed(4)]]});});
    nums.push(...romKeep(RM,lines,W,H));
    page.cleanup();
  }
  // les gros titres (taille de police nettement au-dessus de la normale de la page) sont marqués
  const byPage={};segs.forEach(s=>{(byPage[s.p]=byPage[s.p]||[]).push(s.big);});
  segs.forEach(s=>{const arr=byPage[s.p].slice().sort((a,b)=>a-b),med=arr[arr.length>>1]||s.big;s.title=s.big>med*1.35&&s.t.length<90;s.sub=!s.title&&s.big>med*1.08&&s.t.length<80;});
  // section : le sous-titre le plus proche au-dessus, dans la même colonne
  segs.forEach(s=>{
    let best=null;
    for(const o of segs){if(o.p!==s.p||o===s||!(o.title||o.sub)||o.y0>=s.y0)continue;if(Math.abs(o.x0-s.x0)>.12)continue;if(!best||o.y0>best.y0)best=o;}
    s.sec=best?best.t:'';
  });
  segs.forEach(s=>{delete s.big;delete s.sub;delete s.x0;delete s.y0;});
  const perPage={};segs.forEach(s=>{perPage[s.p]=(perPage[s.p]||0)+1;});
  segs.forEach(s=>{if(perPage[s.p]<=3)s.hd=true;});   // diapo intercalaire (titre de partie)
  // diapos qui ne sont pas du cours : cas clinique à résoudre, questions, consignes, bibliographie, sommaire
  const RX_NOTCOURSE=/^(caso cl[ií]nico|cas clinique|clinical case|preguntas? a resolver|preguntas|ejercicios?|exercices?|questions?( à résoudre)?|instrucciones|consignes|bibliograf|r[ée]f[ée]rences|referencias|[ií]ndice|sommaire|table des mati|plan du cours)/i;
  segs.forEach(s=>{const pt=(pages[s.p-1]&&pages[s.p-1].title)||'';if(RX_NOTCOURSE.test(pt.trim())||RX_NOTCOURSE.test((s.sec||'').trim()))s.hd=true;});
  numAdd(segs,nums);
  const n=pdf.numPages;pdf.destroy();
  return{pages,segs,hl,numPages:n,hasHL,oldAnnales};
}
/* Surlignages / cadres dont la note contient des numéros de question (« Q001 », « Q017, Q018 ») — 19 nov. 2026 */
const RX_HLSUB=/^(Highlight|Underline|Squiggly|Square|Circle|Polygon|Ink|FreeText)$/;
function hlCollect(ann,vp,p,out){
  const W=vp.width,H=vp.height;
  for(const a of ann){
    if(!RX_HLSUB.test(a.subtype||''))continue;
    const txt=(a.contentsObj&&a.contentsObj.str)||a.contents||'';
    const codes=[...new Set((txt.match(/\bQ\s?\d{1,4}\b/gi)||[]).map(c=>+c.replace(/\D/g,'')))];
    if(!codes.length)continue;
    const box=pts=>{const v=pts.map(([x,y])=>vp.convertToViewportPoint(x,y));const xs=v.map(q=>q[0]),ys=v.map(q=>q[1]);
      return [Math.min(...xs)/W,Math.min(...ys)/H,Math.max(...xs)/W,Math.max(...ys)/H].map(x=>+Math.max(0,Math.min(1,x)).toFixed(4));};
    let r=[];const Q=a.quadPoints;
    if(Q&&Q.length){
      if(Array.isArray(Q[0]))Q.forEach(q=>r.push(box(q.map(o=>[o.x,o.y]))));          // pdf.js 2.x : [[{x,y}×4]…]
      else for(let k=0;k+7<Q.length;k+=8)r.push(box([[Q[k],Q[k+1]],[Q[k+2],Q[k+3]],[Q[k+4],Q[k+5]],[Q[k+6],Q[k+7]]]));   // 3.x+ : tableau plat
    }
    if(!r.length&&a.rect)r=[box([[a.rect[0],a.rect[1]],[a.rect[2],a.rect[3]]])];
    r=r.filter(R=>R[2]-R[0]>.002&&R[3]-R[1]>.002);
    if(r.length)out.push({p,codes,r,box:a.subtype!=='Highlight'&&a.subtype!=='Underline'&&a.subtype!=='Squiggly'});
  }
}
/* Les surlignages numérotés → passages + liens vers les questions de même numéro (si les numéros sont uniques dans l'annale) */
function hlImport(C,qs,min){   /* min : nombre de questions à reconnaître (3 par défaut) */
  if(!C.hl||!C.hl.length)return null;
  const byNum=new Map();qs.forEach(q=>{if(q.num!=null)byNum.set(q.num,byNum.has(q.num)?null:q);});   // null = numéro en double → ambigu
  const codes=new Set();C.hl.forEach(h=>h.codes.forEach(c=>codes.add(c)));
  let ok=0;codes.forEach(c=>{if(byNum.get(c))ok++;});
  if(ok<Math.max(min||3,codes.size*.5))return null;
  const segs=[],links=new Map(),pSegs={};C.segs.forEach(s=>{(pSegs[s.p]=pSegs[s.p]||[]).push(s);});
  C.hl.forEach((h,i)=>{
    const qsH=h.codes.map(c=>byNum.get(c)).filter(Boolean);if(!qsH.length)return;
    const inside=s=>s.r.some(R=>{const cx=(R[0]+R[2])/2,cy=(R[1]+R[3])/2;return h.r.some(B=>cx>=B[0]-.005&&cx<=B[2]+.005&&cy>=B[1]-.01&&cy<=B[3]+.01);});
    const t=(pSegs[h.p]||[]).filter(inside).map(s=>s.t).join(' ').trim();
    const seg={id:'H'+(i+1),p:h.p,r:h.r,t:t?t.slice(0,600):`Zone surlignée (image / schéma), page ${h.p}`};
    if(h.box)seg.user=true;else seg.hl=true;
    segs.push(seg);
    qsH.forEach(q=>{if(!links.has(q.id))links.set(q.id,[]);links.get(q.id).push(seg.id);});
  });
  return {segs,links,nHl:C.hl.length,nCodes:codes.size,nOk:ok};
}
/* les chiffres seuls prennent place après les autres passages de leur page (rend le nombre ajouté) */
function numAdd(segs,nums){
  const has=new Set(segs.map(s=>s.id)),N=nums.filter(s=>!has.has(s.id));if(!N.length)return 0;
  const last=new Map();segs.forEach((s,i)=>last.set(s.p,i));const at=new Map();N.forEach(s=>{let i=last.get(s.p);if(i==null){i=-1;last.forEach((k,p)=>{if(p<s.p&&k>i)i=k;});}if(!at.has(i))at.set(i,[]);at.get(i).push(s);});
  const out=(at.get(-1)||[]).slice();segs.forEach((s,i)=>{out.push(s);if(at.has(i))out.push(...at.get(i));});segs.length=0;out.forEach(s=>segs.push(s));return N.length;
}
/* v141 : met à jour les passages déjà enregistrés (exposants, texte ligne par ligne) sans toucher aux numéros ni aux liens.
   v220 (lineV 2) : ajoute aussi les chiffres seuls. C0 = cours déjà relu (kc-study.js : le même pour le projet enregistré) */
const LINEV=6;   /* v235 : 6 = lettres « ti » abîmées réparées ; v232 : 5 = cases de tableau séparées ; v224 : 3 = chiffres romains seuls ; v228 : 4 = largeur juste des textes modifiés (invFix) */
async function refreshLines(segs,bytes,C0){
  const C=C0||await readCourse(bytes),by={};C.segs.forEach(s=>{(by[s.p]=by[s.p]||[]).push(s);});let n=0;
  segs.forEach(s=>{if(s.user||s.hl||s.wide||s.pg||!s.r||!s.r.length)return;
    const c=(by[s.p]||[]).find(x=>(x.r.length===s.r.length||x.t===s.t)&&Math.abs(x.r[0][0]-s.r[0][0])<.006&&Math.abs(x.r[0][1]-s.r[0][1])<.006);if(!c)return;
    s.t=c.t;s.r=c.r;if(c.lt)s.lt=c.lt;n++;});
  const pg=new Set(segs.map(s=>s.p));return n+numAdd(segs,C.segs.filter(s=>s.num&&pg.has(s.p)).map(s=>Object.assign({},s)));
}
/* v228 : PDF « (modifié) » téléchargé d'ici : un texte modifié est une image + la même phrase écrite dessous en invisible, avec une autre police → largeur fausse,
   et les couleurs s'arrêtaient avant la fin des lignes. La vraie largeur est lue dans l'image. Change tc.items sur place. */
const INVW=new WeakMap();
function invFix(page,tc,vp){
  if(!tc.items.some(i=>i.fontName==='Helvetica'&&i.str&&i.str.trim()))return Promise.resolve();
  if(!INVW.has(page))INVW.set(page,invScan(page,tc,vp).catch(e=>{console.warn('[v228] largeurs',e);return [];}));
  return INVW.get(page).then(W=>W.forEach(([x,y,w])=>{const i=tc.items.find(i=>i.str&&i.str.trim()&&Math.abs(i.transform[4]-x)<.6&&Math.abs(i.transform[5]-y)<.6);if(i)i.width=w;}));
}
async function invScan(page,tc,vp){
  const ol=await page.getOperatorList({annotationMode:0}),O=pdfjsLib.OPS,U=pdfjsLib.Util,st=[],by=new Map(),A=vp.width*vp.height;let g={m:[1,0,0,1,0,0],k:0},im=null;
  ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
    if(fn===O.save)st.push(Object.assign({},g));else if(fn===O.restore){const z=st.pop();if(z)g=z;}else if(fn===O.transform)g.m=U.transform(g.m,a);else if(fn===O.setTextRenderingMode)g.k=a[0];
    else if(fn===O.paintImageXObject){const m=g.m;im=Math.abs(m[1])+Math.abs(m[2])<.01&&m[0]>0&&m[3]>0&&m[0]*m[3]<A*.9?{id:a[0],m}:null;}
    else if(fn===O.setTextMatrix&&im&&g.k===3){const t=U.transform(g.m,a.length===6?a:a[0]);if(!by.has(im))by.set(im,[]);by.get(im).push([t[4],t[5]]);}});
  const out=[];
  for(const [I,T] of by){
    const its=T.map(([x,y])=>tc.items.find(i=>i.str&&i.str.trim()&&Math.abs(i.transform[4]-x)<.6&&Math.abs(i.transform[5]-y)<.6)).filter(Boolean);if(!its.length)continue;
    const o=await new Promise(r=>{const t=setTimeout(()=>r(null),4000);(String(I.id).startsWith('g_')?page.commonObjs:page.objs).get(I.id,x=>{clearTimeout(t);r(x);});});if(!o)continue;
    let D=o.data,w=o.width,h=o.height,n=o.kind===2?3:4;
    if(o.bitmap){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(o.bitmap,0,0);D=x.getImageData(0,0,w,h).data;n=4;}
    if(!D||D.length<w*h*n)continue;const [mw,,,mh,mx,my]=I.m,al=i=>n===4?D[i+3]:255;
    its.forEach(it=>{const x=it.transform[4],y=it.transform[5],fs=Math.abs(it.transform[3]);
      if(its.some(q=>q!==it&&Math.abs(q.transform[5]-y)<fs*.3&&q.transform[4]>x))return;   /* un autre morceau suit sur la ligne : sa largeur est déjà bonne */
      const r0=Math.max(0,Math.round((1-(y+fs*.72-my)/mh)*h)),r1=Math.min(h-1,Math.round((1-(y-fs*.1-my)/mh)*h)),c0=Math.max(0,Math.round((x-mx)/mw*w)),sy=Math.max(1,Math.floor((r1-r0)/24));let last=-1;
      for(let c=w-1;c>c0&&last<0;c--)for(let r=r0;r<=r1;r+=sy){const i=(r*w+c)*n,b=r*w*n;if(al(i)<=60)continue;if(al(b)>60&&Math.abs(D[i]-D[b])+Math.abs(D[i+1]-D[b+1])+Math.abs(D[i+2]-D[b+2])<40)continue;last=c;break;}
      const W=(last+1)/w*mw+mx-x;if(last>0&&W>it.width*.85&&W<it.width*1.4)out.push([x,y,W]);});
  }
  return out;
}
function pageLines(tc,vp){
  const its=[];
  for(const it of tc.items){
    if(!it.str||!it.str.trim())continue;
    const t=pdfjsLib.Util.transform(vp.transform,it.transform);
    if(Math.abs(t[1])>Math.abs(t[0])*.25)continue;               // texte tourné (filigrane…)
    const h=Math.hypot(t[2],t[3])||Math.hypot(t[0],t[1])||10;
    its.push({s:it.str,x:t[4],y:t[5],w:(it.width||0)*vp.scale,h});
  }
  its.sort((a,b)=>a.y-b.y||a.x-b.x);
  const lines=[];
  for(const it of its){
    let L=null;
    for(let k=lines.length-1;k>=0&&k>=lines.length-16;k--){
      const c=lines[k];
      if(Math.abs(c.y-it.y)>Math.max(2,Math.min(c.h,it.h)*.45))continue;
      const gap=it.x-c.x1;
      if(gap>-c.h*.6&&gap<Math.max(c.h,it.h)*1.6){L=c;break;}
    }
    if(L){
      if(it.x-L.x1>L.h*.5)(L.g=L.g||[]).push({x:it.x,e:L.x1,k:L.t.length});   /* v232 : grand blanc : peut-être la case suivante d'un tableau */
      if(it.x-L.x1>L.h*.18&&!/\s$/.test(L.t)&&!/^\s/.test(it.s))L.t+=' ';
      L.t+=it.s;L.x1=Math.max(L.x1,it.x+it.w);L.h=Math.max(L.h,it.h);
    }else lines.push({t:it.s,x0:it.x,x1:it.x+it.w,y:it.y,h:it.h});
  }
  /* v141 : petit chiffre surélevé ou abaissé collé à une ligne (« W/cm² », « CO₂ ») → dans la ligne, plus oublié à côté du surlignage */
  const SUP={1:'¹',2:'²',3:'³'};
  for(let i=lines.length-1;i>=0;i--){const l=lines[i],t=l.t.trim();if(t.length>4||!/^[\d+\-−–ºª°*ªa-z()]{1,4}$/i.test(t))continue;
    const c=lines.find(c=>c!==l&&l.h<c.h*.86&&Math.abs(l.y-c.y)<c.h*.8&&l.x0>c.x0&&l.x0-c.x1<c.h*.35&&l.x0-c.x1>-c.h*.4);
    if(c){c.t=c.t.replace(/\s+$/,'')+(l.y<c.y-c.h*.12&&/^[123]$/.test(t)?SUP[t]:t);c.x1=Math.max(c.x1,l.x1);lines.splice(i,1);}}
  /* v232 : trois cases d'un tableau trop proches étaient lues comme une seule ligne (« Detr. Hiperactivo DISINERGIA… Detr hipoactivo ») → toute la ligne était surlignée.
     Coupée seulement là où une autre colonne de la page commence (au moins 2 autres lignes au même endroit). l.c = [{t, x0, x1}] */
  lines.forEach(l=>{if(!l.g)return;const at=l.g.filter(g=>lines.filter(o=>o!==l&&Math.abs(o.x0-g.x)<vp.width*.005&&Math.abs(o.y-l.y)>l.h*.6).length>1);delete l.g;if(!at.length)return;
    const c=[];let k=0,x=l.x0;at.concat([{k:l.t.length,e:l.x1}]).forEach(g=>{const t=clean(l.t.slice(k,g.k));if(t)c.push({t,x0:x,x1:g.e});k=g.k;x=g.x;});if(c.length>1)l.c=c;});
  lines.forEach(l=>{l.t=clean(l.t);});
  return lines.filter(l=>l.t).sort((a,b)=>a.y-b.y||a.x0-b.x0);
}
function pageBlocks(lines){
  const blocks=[];
  for(const L of lines){
    let prev=null;
    for(let k=blocks.length-1;k>=0;k--){
      const B=blocks[k],P=B.lines[B.lines.length-1],dy=L.y-P.y;
      if(dy<=L.h*.3||dy>Math.max(P.h,L.h)*1.9)continue;
      const r=L.h/P.h;if(r<.8||r>1.25)continue;
      if(L.x0<B.x0-L.h*1.2||L.x0>B.x0+L.h*2.6)continue;
      prev=B;break;
    }
    const P=prev&&prev.lines[prev.lines.length-1];
    const bullet=RX_BULLET.test(L.t);
    const sentEnd=P&&/[.!?]$/.test(P.t)&&/^[¿¡A-ZÁÉÍÓÚÑÀÈÊÇ]/.test(L.t);
    if(prev&&!bullet&&!sentEnd&&prev.lines.length<9)prev.lines.push(L);
    else blocks.push({lines:[L],x0:L.x0});
  }
  return blocks;
}
/* Un long paragraphe → une phrase par passage (rectangles coupés au bon endroit de la ligne) */
function splitSentences(ls){
  const whole=joinLines(ls),box=l=>[l.x0,l.y,l.x1,l.h],cel=()=>{const L=ls.flatMap(l=>l.c?l.c.map(c=>({t:c.t,x0:c.x0,x1:c.x1,y:l.y,h:l.h})):[l]);return {t:whole,n:ls.length,r:L.map(box),lt:L.map(l=>l.t)};};
  if(whole.length<220||ls.length<2)return[cel()];
  const chars=[];   // pour chaque caractère : sa ligne et sa position dans la ligne
  ls.forEach((l,li)=>{if(chars.length){if(/[a-zà-ÿ]-$/.test(ls[li-1].t))chars.pop();else chars.push({li:-1});}for(let k=0;k<l.t.length;k++)chars.push({li,k});});
  const txt=chars.map(c=>c.li<0?' ':ls[c.li].t[c.k]).join('');
  const cuts=[0];const rx=/[.!?]\s+(?=[¿¡A-ZÁÉÍÓÚÑ])/g;let m;
  while((m=rx.exec(txt)))cuts.push(m.index+1);
  cuts.push(txt.length);
  const parts=[];
  for(let k=0;k+1<cuts.length;k++){
    let a=cuts[k],b=cuts[k+1];while(a<b&&txt[a]===' ')a++;
    const t=clean(txt.slice(a,b));if(!t)continue;
    if(parts.length&&t.length<40){const P=parts[parts.length-1];P.t+=' '+t;P.b=b;continue;}   // trop court : on recolle
    parts.push({t,a,b});
  }
  if(parts.length<2)return[cel()];
  return parts.map(P=>{
    const r=[],lt=[];
    ls.forEach((l,li)=>{
      let k0=Infinity,k1=-1;
      for(let c=P.a;c<P.b;c++){const ch=chars[c];if(ch&&ch.li===li){k0=Math.min(k0,ch.k);k1=Math.max(k1,ch.k);}}
      if(k1<0)return;
      const n=Math.max(1,l.t.length),w=l.x1-l.x0;
      r.push([l.x0+w*k0/n,l.y,l.x0+w*(k1+1)/n,l.h]);lt.push(l.t.slice(k0,k1+1).trim());
    });
    return{t:P.t,r,lt};
  });
}
function joinLines(ls){let s='';for(const l of ls){if(!s)s=l.t;else if(/[a-zà-ÿ]-$/.test(s))s=s.slice(0,-1)+l.t;else s+=' '+l.t;}return clean(s);}

/* ───────────────────────── 2. L'annale : questions + bonne réponse ───────────────────────── */
/* v169 : numéros jusqu'à 4 chiffres (Q1000…) ; sans « Q » devant, un nombre à 4 chiffres doit suivre le précédent (sinon c'est une année) */
const RX_QH=/^\s*(?:Q|Pregunta|Question|Cuesti[oó]n|[IÍ]tem)\s*n?[°º.]?\s*(\d{1,4})\b\s*(?:([·•|\-–—:.)])\s*(.*))?$/i;
const RX_QN=/^\s*(\d{1,4})\s*[.)](?!\d)\s*(.+)$/;
const RX_QZ=/^\s*Q(\d{2,4})\s+(\S.*)$/;   // « Q001 Señale… » (annale propre faite par une IA)
const RX_CPAGE=/^\s*(?:cours|curso|course|pages?\s+du\s+cours)\s*:\s*(?:.{0,60}?\b)?((?:p(?:ages?|[aá]g(?:ina)?s?)?\.?\s*)?\d.*)$/i;
/* « p. 4 (+ p. 11) », « p. 604 + 605 », « p. 12–14 » → liste des pages, dans l'ordre */
function readPages(t){const out=[];String(t).replace(/tema\s*\d+/gi,' ').replace(/(\d{1,4})(?:\s*[–—-]\s*(?:p\.?\s*)?(\d{1,4}))?/g,(m,a,b)=>{a=+a;b=b?+b:a;if(!a)return m;if(b<a||b-a>8)b=a;for(let k=a;k<=b;k++)if(!out.includes(k))out.push(k);return m;});return out;}
const RX_A=/^\s*([*✓✔✅→►]+\s*)?[(\[]?([a-hA-H])\s*(?:[)\]]\s*|[.:\-–]\s+)(.*)$/;
const RX_AB=/^\s*([*✓✔✅→►]+\s*)?([A-H])\s+(\S.*)$/;   // v95 : « A Electromagnetismo » (lettre dans une pastille, sans « ) » ni « . »)
const RX_OK=/(?:^\s*[✓✔✅]|[✓✔✅]\s*(?:bonne\s+r[ée]ponse|r[ée]ponse\s+correcte|respuesta\s+correcta|correct[ae]?)?\s*$)/i;
const RX_QNOTE=/\s*(?:R[ée]ponse\s+d[ée]duite\s+du\s+cours|Hors\s+cours\b.*|Voir\s+aussi\b.*)\s*/gi;
const RX_CORR=/^\s*(?:respuesta\s+correcta|respuesta|soluci[oó]n|bonne\s+r[ée]ponse|r[ée]ponse\s+correcte|r[ée]ponse|correcta|correct[e]?|answer)\s*[:=\-]\s*\(?([a-hA-H])\)?(?![a-zA-Z])/i;
const RX_EXAM=/^\s*(?:examen|exam|convocatoria|parcial|session|sesi[oó]n|partiel)\b.{3,100}$/i;
const RX_PAGE=/^\s*(?:p[aá]g(?:ina)?\.?|page)?\s*\d{1,3}\s*(?:(?:\/|de|of|sur)\s*\d{1,3})?\s*$/i;
const secClean=t=>clean(String(t).replace(/\s*[·•|(–—-]?\s*\b\d{1,4}\s+(?:questions?|preguntas?|QCM)\b\)?.*$/i,'').replace(/\s*[·•|(–—-]?\s*\bQ\d{2,4}\s*[–—-]\s*Q?\d{2,4}\b.*$/i,''))||t;
/* ═════ v159 (17 déc. 2026) : remarques du corrigé ≠ texte d'une réponse ═════
   « ⚠ Réponse « d » = ta correction… », « Réponse cochée dans le recueil », « 📖 Cours : p. 14 » écrits sous la dernière réponse étaient recollés à cette réponse
   → la bonne réponse se voyait avant d'avoir répondu. noteLine = la ligne est une remarque ; ansCut = enlève une remarque déjà collée (anciens imports). */
const RX_PIC=/^[^\p{L}\p{N}(¿¡«"]+/u;
const RX_NPIC=/^\s*(?:⚠|📖|💡|📌|📝|ℹ|✏|✖|❗|❓|🔎|🔍)/u;
const RX_NTXT=/^(?:r[ée]ponses?\s+(?:coch|d[ée]dui|marqu|surlign|incertain|discut|probable|retenue|not[ée]e|non\s+(?:disp|marq|d[ée]t|ind|conn|donn|v[ée]r|trouv|conserv)|confirm|la\s+plus\s+probable|du\s+(?:recueil|corrig)|«)|bonnes?\s+r[ée]ponses?\s*:|ta\s+(?:propre\s+)?(?:note|correction|surbrillance)\b|(?:le\s+libell[ée]|les\s+chiffres\s+des\s+options|options?|[ée]nonc[ée])\b.{0,40}\b(?:non\s+conserv|non\s+lisible|incertain|incompl[eè]t|tronqu|r[ée]sum)|cl[ée]\s+du\s+corrig|(?:le\s+)?(?:recueil|corrig[ée]|corrig[ée]\s+officiel)\s+(?:marqu|ne\s|indiqu|donn|[ée]criv)|non\s+couvert\b|cas\s+ambigu|[àa]\s+v[ée]rifier\b|confiance\s+(?:moyenne|faible|[ée]lev)|polarit[ée]\s*\(|(?:remarque|nota|note|pourquoi|explication|justification|explicaci[oó]n|justificaci[oó]n|comentario|commentaire|correction|cours)\s*:|voir\s+(?:la\s+note|variante)|hors\s+cours\b|[a-h]\s+=\s+(?:ta\s|r[ée]ponse|corrig)|[a-h]\s+et\s+[a-h]\s+(?:sont\s+)?(?:toutes\s+deux\s+)?surlign)/i;
const inkOf=l=>{const s=l.text||'',c=l.ci||[];let n=0,t=0;for(let k=0;k<s.length;k++){if(/\s/.test(s[k]))continue;t++;if(c[k])n++;}return t?n/t:0;};
/* ref = 1re ligne de la réponse ; une ligne plus petite ET d'une autre couleur que la réponse est aussi une remarque */
function noteLine(l,ref){
  const t=clean(l.text);if(!t||RX_OK.test(t))return false;   /* « ✔ bonne réponse » seul sur sa ligne = la coche, pas une remarque */
  if(RX_NPIC.test(t)||RX_NTXT.test(t.replace(RX_PIC,'')))return true;
  return !!ref&&!l._o&&t.length>8&&(l.h||0)>0&&l.h<=(ref.h||0)*.93&&inkOf(l)>.6&&inkOf(ref)<.35&&/^\s*\S/.test(l.text)&&!!(l.ci||[])[l.text.search(/[\p{L}\p{N}]/u)];
}
const RX_CUT=new RegExp('\\s+(?:⚠|📖|💡|📌|📝|✏\\s|✖\\s|✗\\s*\\(ancienne cl[ée]\\)'
  +'|Réponses?\\s+(?:coch|dédui|marqu|surlign|incertain|discut|probable\\s*:|retenue|notée|non\\s+(?:disp|marq|dét|ind|conn|donn|vér|trouv|conserv)|confirmée\\s+par|«\\s*[a-hA-H]\\s*»)|Bonne\\s+réponse\\s*:'
  +'|Ta\\s+(?:note\\s*:|correction\\s)|Le\\s+libellé\\s+des\\s+options|Les\\s+chiffres\\s+des\\s+options|Options?\\s+(?:[a-h](?:\\s*(?:et|[–—-])\\s*[a-h])?\\s+)?(?:non\\s+conserv|incompl)|Énoncé\\s+(?:incomplet|tronqu|résum)|Clé\\s+du\\s+corrigé|Le\\s+(?:recueil|corrigé(?:\\s+officiel)?)\\s+(?:marqu|ne\\s|indiqu|donn|écriv)'
  +'|Non\\s+couvert\\s*(?:\\.|par\\s+le\\s+cours)|Cas\\s+ambigu|Confiance\\s+(?:moyenne|faible)\\s*\\.|Cours\\s*:\\s*(?:p\\.|non\\s+couvert)|[a-dA-D]\\s+=\\s+(?:ta\\s+correction|réponse\\s+marquée|corrigé\\s+officiel))','u');
const RX_TICK=/^\s*[✓✔✅]+\s*|\s*[✓✔✅]+\s*$/g;
/* v213 : la coche « ✔ » du corrigé, posée dans la marge entre deux lignes d'une réponse, se retrouvait au milieu du texte (« se encarga de ✔ medir ») : enlevée où qu'elle soit.
   Un texte qui contient aussi des croix (« V ✓ / F ✗ ») n'est pas touché : là, les signes veulent dire quelque chose. */
const RX_TMID=/\s*[✓✔✅☑]\uFE0F?\s*/gu,hasTick=s=>/[✓✔✅☑]/u.test(String(s||''))&&!/[✗✘❌☒☐]/u.test(String(s||''));
const noTick=s=>{s=String(s).replace(RX_TICK,'');return hasTick(s)?s.replace(RX_TMID,' ').replace(/\s+([.,;:)])/g,'$1'):s;};
function ansCut(s){
  s=String(s==null?'':s);const m=s.match(RX_CUT);let t=s,note='';
  if(m&&m.index>0&&s.slice(0,m.index).replace(/<[^>]+>|\s/g,'')){t=s.slice(0,m.index);note=s.slice(m.index).trim();}
  const u=noTick(t);if(u.trim())t=u;
  return t===s?null:{t:t.trim(),note};
}
/* nettoie les réponses d'une liste de questions (kcu_q ou P.qs) ; rend le nombre de questions changées */
function ansFix(L,P){
  let n=0;(L||[]).forEach(q=>{if(!q||!Array.isArray(q.answers))return;let c=false;
    const A=q.answers.map(a=>{if(typeof a!=='string')return a;const r=ansCut(a);if(!r)return a;c=true;if(r.note&&!q.rem){const x=cleanNote(P||{},r.note);if(x)q.rem=x;}return r.t;});
    if(c){if(!(q.correct>=0)&&!q.free){const T=q.answers.map((a,i)=>hasTick(a)?i:-1).filter(i=>i>=0);if(T.length===1)q.correct=T[0];}q.answers=A;}
    for(const k of ['question','text'])if(typeof q[k]==='string'&&hasTick(q[k])){const u=noTick(q[k]).trim();if(u&&u!==q[k]){q[k]=u;c=true;}}
    if(c)n++;});
  return n;
}
window.kcAnsFix=ansFix;window.kcNoTick=noTick;window.kcHasTick=hasTick;window.kcNoteLine=noteLine;
function parseAnnale(lines){
  const pages=new Set(lines.map(l=>l.page)).size,norm=t=>clean(t).replace(/\d+/g,'#').toLowerCase(),seen=new Map();
  lines.forEach(l=>{const k=norm(l.text);if(k.length>2){if(!seen.has(k))seen.set(k,new Set());seen.get(k).add(l.page);}});
  const noise=l=>{const t=clean(l.text);if(!t||RX_PAGE.test(t))return true;const s=seen.get(norm(t));return pages>=3&&!!s&&s.size>=Math.max(3,Math.ceil(pages*.5))&&t.length<120&&!RX_QH.test(t)&&!RX_QZ.test(t)&&!RX_A.test(t)&&!RX_AB.test(t)&&!RX_CPAGE.test(t.replace(RX_PIC,''))&&!RX_NPIC.test(t)&&!RX_CORR.test(t);};
  const qs=[];let q=null,a=null,mode='',last=0,exam='',examN=0,prev=null,tail=null;
  /* v91 : thèmes de l'annale (« Tema 3 — … », gros titres) → q.sec ; réponses libres (« Réponse : … » sans options) ; q.yLast = dernière ligne de la question */
  const hs=lines.map(l=>l.h||0).filter(Boolean).sort((x,y)=>x-y),hMed=hs.length?hs[hs.length>>1]:10;
  let sec=null,secN=0;
  const finish=()=>{if(q&&q.answers.length===1&&!q.free&&(q.answers[0].mark||RX_OK.test(q.answers[0].text)))q.free=true;   /* v95 : une seule réponse donnée, cochée ✔ */
    if(q&&(q.answers.length>=2||(q.free&&q.answers.length===1)))qs.push(q);q=null;a=null;mode='';};
  const undoLast=()=>{if(q&&q._py!=null){q.yLast=q._py;q.pageLast=q._pp;}};
  const startQ=(n,l,text)=>{undoLast();finish();last=n;q={num:n,exam,examN,text:clean(text),answers:[],correct:-1,marked:-1,page:l.page,y:l.ph?l.y/l.ph:0,yEnd:0,pageEnd:l.page,yLast:l.ph?l.y/l.ph:0,pageLast:l.page};if(sec)q.sec=sec.i;mode='q';tail=l;};
  const RX_SEC=/^\s*(tema|th[eè]me|chapitre|cap[ií]tulo|unidad|bloque|m[oó]dulo|module|partie|parte|lecci[oó]n|chapter|topic|unit)\s*(\d{1,2}|[IVXL]{1,5})\b\s*[:.\-–—)]?\s*(.*)$/i;
  const RX_QRANGE=/\bQ\d{2,4}\s*[–-]\s*Q\d{2,4}\b/;
  const secs=[];
  /* v95 : réponses « A texte » sans séparateur → seulement quand les lettres se suivent (A, B, C… à moins de 6 lignes) : une phrase « A la hora… » n'est pas prise pour une réponse */
  const bareOK=new Set();{const bl=[];lines.forEach((l,i)=>{const m=clean(l.text).match(RX_AB);if(m&&!RX_A.test(clean(l.text)))bl.push([i,m[2].charCodeAt(0)-65]);});
    for(let k=0;k<bl.length;k++){const [i,c]=bl[k],nx=bl[k+1],pv=bl[k-1];const ok1=c===0&&(RX_OK.test(clean(lines[i].text))||(lines[i+1]&&RX_OK.test(clean(lines[i+1].text))&&!RX_AB.test(clean(lines[i+1].text))));   /* une seule réponse « A … ✔ » */
      if(ok1||(nx&&nx[1]===c+1&&nx[0]-i<=6)||(pv&&pv[1]===c-1&&i-pv[0]<=6))bareOK.add(lines[i]);}}
  for(const l of lines){
    if(noise(l))continue;
    const t=clean(l.text);
    /* titre de thème : gros caractères (≥ 1,3 × le texte) et pas une question / réponse ; on ignore la ligne du sommaire « … Q011 – Q020 » */
    /* v96 : « Tema 3 · Dolor y daño   6 questions » (la petite mention fausse la hauteur de la ligne) = titre de thème ; un titre sur 2 lignes est recollé */
    const tq=RX_SEC.test(t)&&/\b\d{1,4}\s+(?:questions?|preguntas?|QCM)\s*$/i.test(t);
    if(sec&&prev&&prev===sec._l&&!q&&(l.h||0)>=hMed*1.25&&l.page===sec.page&&l.y-prev.y<(l.h||0)*1.8&&!RX_SEC.test(t)&&!RX_QH.test(t)&&!RX_QZ.test(t)&&t.length<70){sec.title=clean(sec.title+' '+t);prev=l;continue;}
    if((tq||(l.h||0)>=hMed*1.3)&&t.length>=4&&t.length<=110&&!RX_QRANGE.test(t)&&!RX_QH.test(t)&&!RX_QZ.test(t)&&!RX_A.test(t)&&!RX_CPAGE.test(t)&&/[a-zà-ÿ]{3}/i.test(t)&&(tq||RX_SEC.test(t)||(l.h||0)>=hMed*1.38)){
      const m=t.match(RX_SEC);
      undoLast();
      const tt=secClean(t);
      if(!(sec&&sec.title===tt)){
        finish();secN++;sec={i:secN,n:m?(/^\d+$/.test(m[2])?+m[2]:m[2].toUpperCase()):null,kw:m?m[1]:'',title:tt,page:l.page,y:l.ph?l.y/l.ph:0,_l:l};secs.push(sec);
      }
      prev=l;continue;
    }
    if(q){q._py=q.yLast;q._pp=q.pageLast;if(l.page>=q.page){q.yLast=l.ph?(l.y+(l.h||0)*.5)/l.ph:q.yLast;q.pageLast=l.page;}}
    if(RX_EXAM.test(t)&&!(q&&mode==='q')){finish();exam=t.replace(/\s+[—–-]\s+.*$/,'').replace(/\s+\d{1,3}$/,'');examN++;prev=l;continue;}
    const mh=t.match(RX_QH);
    if(mh){
      const sep=mh[2]||'',rest=mh[3]||'';
      const isText=rest&&(!/[·•|—–]/.test(sep)||rest.length>=45||/\?/.test(rest));
      startQ(+mh[1],l,isText?rest:'');if(/^\s*Q\d{2,4}\s*$/i.test(t))q.label=t.trim().toUpperCase();prev=l;continue;
    }
    const mz=!mh&&t.match(RX_QZ);
    if(mz){startQ(+mz[1],l,mz[2].replace(RX_QNOTE,' ').trim());q.label='Q'+mz[1];if(/R[ée]ponse\s+d[ée]duite/i.test(mz[2]))q.deduced=true;prev=l;continue;}
    const mn=t.match(RX_QN);
    if(mn&&(mn[1].length<4||+mn[1]>last&&+mn[1]<=last+3)&&(!q||(q.answers.length>=2&&(+mn[1]>last&&+mn[1]<=last+3||+mn[1]===1)))){startQ(+mn[1],l,mn[2]);prev=l;continue;}
    if(!q){prev=l;continue;}
    const t1=t.replace(RX_PIC,'');   /* v159 : « 📖 Cours : p. 4 » */
    const ma=t.match(RX_A)||(bareOK.has(l)&&t.match(RX_AB));
    if(ma&&mode!=='c'){
      const li=ma[2].toLowerCase().charCodeAt(0)-97;
      if(li===q.answers.length){
        const from=l.text.length-ma[3].length;
        a={text:ma[3],fl:(l.fl||[]).slice(from),lab:(l.fl||[]).slice(0,from),mark:!!ma[1],l0:l};q.answers.push(a);mode='a';tail=l;
        q.pageEnd=l.page;q.yEnd=l.ph?l.y/l.ph:0;prev=l;continue;
      }
    }
    /* « Réponse : John Snow » (options non conservées) → question à réponse libre */
    const mf=q.answers.length===0&&t.match(/^\s*(?:r[ée]ponse|respuesta|answer)\s*:\s*(.{2,})$/i);
    if(mf&&!/^\(?[a-hA-H]\)?\s*$/.test(mf[1])){q.free=true;a={text:mf[1],fl:[],lab:[],mark:true,l0:l};q.answers.push(a);mode='a';tail=l;q.pageEnd=l.page;q.yEnd=l.ph?l.y/l.ph:0;prev=l;continue;}
    const mc=t.match(RX_CORR);
    if(mc){q.marked=mc[1].toLowerCase().charCodeAt(0)-97;mode='c';prev=l;continue;}
    const ms=t1.match(/^r[ée]ponse\s+surlign[ée]e\s+dans\s+le\s+pdf\s*:\s*([a-h])\b/i);if(ms){if(q.marked<0)q.marked=ms[1].toLowerCase().charCodeAt(0)-97;mode='c';prev=l;continue;}
    if(/^\s*bonne\s+r[ée]ponse\s*:\s*(?:[—–-]*\s*$|aucune\b)/i.test(t1)){mode='c';prev=l;continue;}   /* « Bonne réponse : — » */
    if(/^\s*r[ée]ponse\s+non\s+(?:indiqu[ée]e|donn[ée]e|connue|trouv[ée]e|disponible|d[ée]terminable|conserv[ée]e)/i.test(t)&&!(q.free&&!a)){mode='c';prev=l;continue;}   /* v99 : « Réponse non indiquée dans le recueil… » n'est pas la suite de la réponse D */
    if(/^\s*cours\s*:\s*(non\s+couvert|pas\s+dans|absent|hors)/i.test(t1)){q.nic=true;mode='c';prev=l;continue;}   /* « Cours : non couvert par le cours » */
    const mp=t1.match(RX_CPAGE);
    if(mp&&t1!==t&&!q.answers.length){q.text='';tail=l;prev=l;continue;}   /* « ▸ Cours : p. 558 » pris pour un énoncé */
    if(mp){q.coursP=readPages(mp[1]);mode='c';prev=l;continue;}
    if(mode==='q'&&tail&&(!q.text||tail.page!==l.page||(l.y-tail.y)<Math.max(6,tail.h)*3)){q.text=clean(q.text+' '+t);tail=l;}
    else if(mode==='a'&&a&&noteLine(l,a.l0)){mode='n';q.note=((q.note||'')+' '+t).trim();}
    else if(mode==='a'&&a&&tail&&tail.page===l.page&&(l.y-tail.y)<Math.max(6,tail.h)*2.3){a.text=clean(a.text+' '+t);a.fl=a.fl.concat([0],l.fl||[]);q.yEnd=l.ph?l.y/l.ph:q.yEnd;tail=l;}
    else if((mode==='c'||mode==='n')&&(q.note||'').length<600&&!/^[\s(+]*p\.\s*\d/.test(t))q.note=((q.note||'')+' '+t).trim();   /* v153 : remarque écrite sous la correction (« réponse déduite du cours »…) */
    prev=l;
  }
  finish();
  const ratio=x=>{let on=0,tot=0;for(let k=0;k<x.text.length&&k<x.fl.length;k++){if(/\s/.test(x.text[k]))continue;tot++;if(x.fl[k])on++;}return tot?on/tot:0;};
  const RXM=/^\s*[*✓✔✅]+\s*|\s*[*✓✔✅]+\s*(?:bonne\s+r[ée]ponse|r[ée]ponse\s+correcte|respuesta\s+correcta|correct[ae]?)?\s*$/gi;
  qs.forEach((q,i)=>{
    q.id='Q'+(i+1);
    const hl=q.answers.map((a,k)=>[ratio(a),k]).filter(x=>x[0]>=.5);
    let mk=q.answers.findIndex(a=>a.mark||RX_OK.test(a.text));
    if(mk<0){const T=q.answers.map((a,i)=>hasTick(a.text)?i:-1).filter(i=>i>=0);if(T.length===1)mk=T[0];}   /* v213 : coche au milieu de la réponse */
    q.text=noTick(q.text).trim()||q.text;
    if(mk>=0)q.correct=mk;
    else if(q.marked>=0&&q.marked<q.answers.length)q.correct=q.marked;
    else if(hl.length===1)q.correct=hl[0][1];
    q.answers=q.answers.map(a=>{const x=clean(a.text.replace(RXM,'')),r=ansCut(x);if(r&&r.note)q.note=((q.note||'')+' '+r.note).trim().slice(0,900);return r?r.t:x;});
    delete q.marked;delete q._py;delete q._pp;
  });
  secs.forEach(x=>{delete x._l;});
  qs.secs=secs.filter(sc=>qs.some(q=>q.sec===sc.i));   /* page de garde, etc. : pas un thème */
  return qs;
}

/* ───────────────────────── 3. Recherche par les mots (BM25) ───────────────────────── */
const STOP=new Set(('a al algo algun alguna algunas alguno algunos ante antes aquel aquella aquello aqui asi aun cada como con contra cual cuales cuando de del desde donde dos el ella ellas ello ellos en entre era eran es esa esas ese eso esos esta estaba estado estan estar estas este esto estos fue fueron ha hace hacen hay la las le les lo los mas me mediante mi muy no nos o otra otras otro otros para pero poco por porque puede pueden que quien se sea segun ser si sido sin sobre son su sus tal tambien tanto te tiene tienen todo todos tras tu un una uno unos y ya cual cuales siguiente siguientes correcta correcto incorrecta incorrecto verdadera falsa cierta ciertas cierto señale senale respecto relacion paciente pacientes caso puede '+
  'au aux avec ce ces cet cette dans de des du elle en est et il ils la le les leur lui mais par pas plus pour qui que quel quelle sa se ses son sont sur un une vers ou où ne ni si y on '+
  'the of and or to in is are for with on by an be as at this that which').split(' '));
function stem(w){
  if(w.length>4&&/es$/.test(w))w=w.slice(0,-2);else if(w.length>3&&/s$/.test(w))w=w.slice(0,-1);
  return w.length>7?w.slice(0,7):w;
}
function toks(s){
  return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').split(' ')
    .filter(w=>w.length>2&&!STOP.has(w)&&!/^\d{1,2}$/.test(w)).map(stem);
}
/* Contexte d'un passage : la ligne du tableau (cellules à gauche/droite) + le titre de la diapo */
function addContext(segs,pages){
  const byP={};segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});
  segs.forEach(s=>{
    const r0=s.r[0],h=r0[3]-r0[1],row=byP[s.p].filter(o=>o!==s&&Math.abs(o.r[0][1]-r0[1])<h*.6&&o.t.length<160).sort((a,b)=>a.r[0][0]-b.r[0][0]).map(o=>o.t);
    s.ctx=[s.sec&&s.sec!==s.t?s.sec:'',...row].filter(Boolean).join(' · ').slice(0,260);
    const pt=pages[s.p-1]&&pages[s.p-1].title;s.pt=pt&&pt!==s.t?pt:'';
  });
}
const passageText=s=>(s.pt?s.pt+' — ':'')+(s.ctx?s.ctx+' — ':'')+s.t;
function buildIndex(segs){
  const docs=segs.map(s=>{
    const tf=new Map(),add=(txt,w)=>{for(const t of toks(txt))tf.set(t,Math.max(tf.get(t)||0,0)+w);};
    add(s.t,1);
    const main=new Set(toks(s.t));
    for(const t of toks(s.ctx))if(!main.has(t))tf.set(t,(tf.get(t)||0)+.5);
    for(const t of toks(s.pt))if(!main.has(t))tf.set(t,(tf.get(t)||0)+.25);
    return{tf,len:Math.max(3,main.size)};
  });
  const df=new Map();docs.forEach(d=>d.tf.forEach((v,w)=>df.set(w,(df.get(w)||0)+1)));
  const avg=docs.reduce((a,d)=>a+d.len,0)/Math.max(1,docs.length);
  return{docs,df,N:docs.length,avg};
}
function bm25(ix,qw){ // qw : Map(mot → poids)
  const k1=1.2,b=.5,out=new Float32Array(ix.N);
  qw.forEach((wq,w)=>{
    const n=ix.df.get(w);if(!n)return;
    const idf=Math.log(1+(ix.N-n+.5)/(n+.5));
    for(let i=0;i<ix.N;i++){const f=ix.docs[i].tf.get(w);if(!f)continue;const d=ix.docs[i];out[i]+=wq*idf*f*(k1+1)/(f+k1*(1-b+b*d.len/ix.avg));}
  });
  return out;
}
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const RX_META=/^(todas|todos|toutes|tous|all|ninguna|ninguno|aucune|aucun|none|ambas|las dos|les deux|both)\b/;
const RX_LETTERS=/^\(?([a-h])\)?\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?(?:\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?)?\b/;
const RX_NEG=/\b(no|nunca|falsa|falso|falsas|incorrecta|incorrecto|erronea|erroneo|equivocada|excepto|salvo|fausse|faux|incorrecte|erronee|sauf|except|not|false|wrong)\b/;
/* Ce qu'on cherche dans le cours : ce qui est VRAI. La bonne réponse ; ou les autres
   réponses quand la question est à la négative (« señale la falsa », « EXCEPTO ») ;
   ou les autres quand la bonne réponse est « toutes / aucune ». */
function queryParts(q){
  const ans=q.answers,c=q.correct,ca=c>=0?fold(ans[c]):'',others=ans.filter((_,k)=>k!==c);
  let truths;
  if(c<0)truths=ans.slice();
  else if(RX_META.test(ca))truths=others;
  else if(RX_LETTERS.test(ca)){const m=ca.match(RX_LETTERS);truths=[m[1],m[2],m[3]].filter(Boolean).map(l=>ans[l.charCodeAt(0)-97]).filter(Boolean);}
  else if(RX_NEG.test(fold(q.text)))truths=others;
  else truths=[ans[c]];
  return{q:q.text,truths:truths.filter(t=>t&&t.length>2)};
}
/* Une question = une ou plusieurs « idées » à retrouver (une par réponse vraie) */
function queryUnits(q){
  const P=queryParts(q);
  if(!P.truths.length)return[{main:P.q,ctx:''}];
  if(P.truths.length===1)return[{main:P.truths[0],ctx:P.q}];
  return P.truths.map(t=>({main:t,ctx:P.q}));
}
function unitWeights(u){const m=new Map(),add=(s,w)=>{for(const t of toks(s))m.set(t,Math.max(m.get(t)||0,w));};add(u.ctx,.7);add(u.main,1.8);return m;}

/* ───────────────────────── 4. IA gratuite du navigateur (Transformers.js) ───────────────────────── */
const TJS_URL='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.1/dist/transformers.min.js';
let tjsP=null;
const tjs=()=>tjsP||(tjsP=import(TJS_URL).then(T=>{T.env.allowLocalModels=false;return T;}).catch(e=>{tjsP=null;throw e;}));
function dlProgress(onProg){   // additionne la progression de tous les fichiers téléchargés
  const files={};
  return e=>{
    if(!onProg||!e||!e.file)return;
    if(e.total)files[e.file]={l:e.loaded||0,t:e.total};
    if(e.status==='done'&&files[e.file])files[e.file].l=files[e.file].t;
    let l=0,t=0;Object.values(files).forEach(f=>{l+=f.l;t+=f.t;});
    if(t>2e6)onProg(l,t);
  };
}
/* IA de relecture (bge-reranker-v2-m3) : lit la question ET le passage ensemble et
   note si le passage contient la réponse. Beaucoup plus précise, mais il faut la carte
   graphique (WebGPU). Mesuré sur « Trastornos motores » : 80-85 % de liens justes. */
const RR_MODEL='onnx-community/bge-reranker-v2-m3-ONNX';
let rrP=null;
async function hasWebGPU(){try{return !!(navigator.gpu&&await navigator.gpu.requestAdapter());}catch(e){return false;}}
function loadReranker(onProg){
  if(!rrP)rrP=(async()=>{
    const T=await tjs(),cb=dlProgress(onProg);
    const tok=await T.AutoTokenizer.from_pretrained(RR_MODEL,{progress_callback:cb});
    const model=await T.AutoModelForSequenceClassification.from_pretrained(RR_MODEL,{dtype:'q4f16',device:'webgpu',progress_callback:cb});
    return{tok,model};
  })().catch(e=>{rrP=null;throw e;});
  return rrP;
}
/* v195 : un seul calcul à la fois sur la carte graphique (une recherche arrêtée finit son dernier paquet pendant que la suivante démarre) */
let gpuQ=Promise.resolve();
const gpuDo=f=>{const p=gpuQ.then(f);gpuQ=p.catch(()=>{});return p;};
/* note des couples [question, passage] différents, par paquets */
async function rrPairs(rr,ps){
  const inp=rr.tok(ps.map(p=>p.a),{text_pair:ps.map(p=>p.b),padding:true,truncation:true,max_length:320});
  const {logits}=await gpuDo(()=>rr.model(inp)),d=logits.data,n=(logits.dims&&logits.dims[1])||1;
  return ps.map((_,k)=>n===1?d[k]:d[k*n+n-1]);
}

/* titre, étiquette de schéma, en-tête de tableau : jamais une réponse */
function isHeading(s){
  if(s.title||s.hd)return true;
  if(toks(s.t).length<3)return true;   // 1-2 mots : étiquette de schéma, en-tête de tableau…
  const letters=s.t.replace(/[^A-Za-zÀ-ÿ]/g,'');
  return letters.length>6&&letters.replace(/[^A-ZÀ-ÖØ-Þ]/g,'').length/letters.length>.7;
}
/* ───────────────────────── 5. Recherche complète : IA gratuite ───────────────────────── */
/* v200 : 1. kc-ref.js relit le cours ligne par ligne (tableaux avec leurs titres de colonnes) et classe les passages de chaque question ;
   2. si la carte graphique le permet, l'IA de relecture note les 6 premiers et choisit ; sinon, le premier est gardé (ou sensMatch si l'annale porte surtout sur d'autres cours).
   Mesuré sur 5 cours surlignés (500 questions) : 210 bonnes lignes au lieu de 160 (voir docs/cours-annales.md). */
/* note minimale de l'IA pour relier : -1. Si au moins la moitié de l'annale atteint -1, l'annale est bien celle du cours → on relie aussi les autres (jusqu'à -4), « à vérifier ».
   Banc outils/banc-ia (19 questions du cours sur 133) : -4 partout = 50 faux liens, -1 = 3. */
const RR_MIN=-1,RR_LOW=-4;
const leftTxt=s=>s<50?' · encore moins d’une minute':` · encore environ ${Math.max(1,Math.round(s/60))} min`;
const yieldUI=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});   // pas ralenti quand l'onglet est en arrière-plan
let warmP=null;
/* prépare l'IA (dès le clic sur « Relier », pendant la lecture des PDF) */
function warmAI(onProg){
  if(onProg)warmAI.cb=onProg;
  if(!warmP)warmP=loadReranker((l,t)=>{if(warmAI.cb)warmAI.cb(l,t);}).then(rr=>{try{localStorage.setItem('kp_ca_ai','1');}catch(e){}return rr;}).catch(e=>{warmP=null;throw e;});
  return warmP;
}
function hitsOut(hits,conf){const h=hits.slice(0,3);return{segs:[...new Set(h.flatMap(x=>x.ids))],cut:Object.assign({},...h.map(x=>x.cut)),conf};}
async function rerankMatch(segs,qs,prog){
  prog('Préparation de l’IA gratuite…',0);
  const rr=await warmAI((l,t)=>{try{prog(`Téléchargement de l’IA gratuite (une seule fois) : ${Math.round(l/1e6)} / ${Math.round(t/1e6)} Mo…`,l/t);}catch(e){}});
  prog('L’IA lit ton cours…',0);
  const K=window.KREF,out=new Map(),Z=new Map(),seen=new Map();
  for(let n=0;n<qs.length;n++){
    const z=K.prep(qs[n],segs,{K:qs.length>300?3:6});if(!z){out.set(qs[n].id,{segs:[],conf:0});continue;}
    Z.set(qs[n].id,z);z.pairs.forEach(x=>{const k=x.a+'\u0001'+x.b;let p=seen.get(k);if(!p){p={a:x.a,b:x.b,n:x.a.length+x.b.length};seen.set(k,p);}x.o=p;});
    if(n%25===24){prog(`Je cherche les passages : ${n+1} / ${qs.length} questions…`,.08*n/qs.length);await yieldUI();}
  }
  const todo=[...seen.values()].sort((a,b)=>b.n-a.n),tot=todo.reduce((a,p)=>a+p.n,0)||1,t0=performance.now();let done=0;   // les plus longs d'abord : le temps restant affiché ne remonte pas
  for(let k=0;k<todo.length;k+=32){
    const c=todo.slice(k,k+32),left=done>tot*.03?(tot-done)/(done/(performance.now()-t0))/1000:0;
    prog(`L’IA relit ton cours pour les ${qs.length} questions${left?leftTxt(left):'…'}`,.08+.92*done/tot);
    const sc=await rrPairs(rr,c);c.forEach((p,j)=>{p.s=sc[j];done+=p.n;});
    await yieldUI();
  }
  const D=[...Z].map(([id,z])=>[id,K.decide(z,z.pairs.map(x=>x.o.s))]),min=D.filter(d=>d[1].raw>=RR_MIN).length>=qs.length*.5?RR_LOW:RR_MIN;
  D.forEach(([id,r])=>{out.set(id,r.raw>=min?hitsOut(r.hits,1/(1+Math.exp(-(r.raw+1)))):{segs:[],conf:0});});
  return busySegs(out);
}
/* un même passage choisi pour 4 questions ou plus (souvent un cas clinique qui « ressemble » à tout) : à vérifier */
function busySegs(out){
  const use=new Map();let n=0;out.forEach(m=>m.segs.forEach(s=>{use.set(s,(use.get(s)||0)+1);n++;}));const lim=Math.max(4,3*n/(use.size||1));   // v200 : petit cours et grosse annale (1395 questions, 15 pages) : c'est normal que chaque ligne serve souvent
  out.forEach(m=>{if(m.segs.some(s=>use.get(s)>=lim))m.conf=Math.min(m.conf,.5);});
  return out;
}
/* IA gratuite : la relecture si la carte graphique le permet, sinon la recherche seule (instantanée) */
async function freeMatch(segs,qs,prog){
  if(await hasWebGPU()){
    try{return{out:await rerankMatch(segs,qs,prog),src:'ia'};}
    catch(e){if(e&&e.kind==='stop')throw e;console.warn('[cours-annales] IA de relecture impossible, recherche sans IA',e);notify('IA indisponible sur cet appareil : recherche sans IA utilisée','err');}
  }
  return{out:await localMatch(segs,qs,prog),src:'local'};
}
/* v200 : sans carte graphique, quand l'annale porte surtout sur d'autres cours : petite IA du sens (e5-small) + mots, plus sévère que kc-ref.js
   (banc outils/banc-ia : 10 questions sur 19 et 9 faux liens, contre 2 et 10) */
const EMB_MODEL='Xenova/multilingual-e5-small';
let embP=null;
function loadEmbedder(onProg){
  if(!embP)embP=(async()=>{
    const T=await tjs();
    return await T.pipeline('feature-extraction',EMB_MODEL,{dtype:'q8',progress_callback:dlProgress(onProg)});
  })().catch(e=>{embP=null;throw e;});
  return embP;
}
async function embed(ext,texts,prefix,onProg){
  const out=[],B=24;
  const yieldUI=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});   // pas ralenti quand l'onglet est en arrière-plan
  for(let i=0;i<texts.length;i+=B){
    const r=await ext(texts.slice(i,i+B).map(t=>prefix+t.slice(0,600)),{pooling:'mean',normalize:true});
    const arr=r.tolist();arr.forEach(v=>out.push(Float32Array.from(v)));
    if(onProg)onProg(Math.min(texts.length,i+B),texts.length);
    await yieldUI();
  }
  return out;
}
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;};

function coverage(ix,i,words){
  const d=ix.docs[i].tf;let on=0,tot=0;
  for(const w of words){const n=ix.df.get(w)||0,idf=Math.log(1+(ix.N-n+.5)/(n+.5));tot+=idf;if(d.has(w))on+=idf*Math.min(1,d.get(w));}
  return tot?on/tot:0;
}
function passes(M,cm,cq){const need=M.length<=1?1:M.length<=3?.6:.45;return cm>=need||(cm>=need-.2&&cq>=.5);}
/* Passages qui peuvent convenir à une idée (filtre par les mots, avant l'IA) */
function candidates(u,ix,segs){
  const lex=bm25(ix,unitWeights(u)),M=[...new Set(toks(u.main))],Qw=[...new Set(toks(u.ctx))].filter(w=>!M.includes(w)),out=[];
  for(let i=0;i<ix.N;i++){if(!lex[i]||isHeading(segs[i]))continue;if(passes(M,coverage(ix,i,M),Qw.length?coverage(ix,i,Qw):0))out.push(i);}
  return out;
}
function matchUnit(u,ix,segs,segVec,uVec){
  const lex=bm25(ix,unitWeights(u));let mx=0;for(const v of lex)mx=Math.max(mx,v);
  if(!mx)return null;
  const M=[...new Set(toks(u.main))],Qw=[...new Set(toks(u.ctx))].filter(w=>!M.includes(w));
  let cmax=-1,cmed=0;
  const cos=segVec&&uVec?Array.from(segVec,v=>v?dot(v,uVec):NaN):null;
  if(cos){const srt=cos.filter(x=>x===x).sort((a,b)=>b-a);cmax=srt[0];cmed=srt[srt.length>>1];if(srt.length<8)cmed=cmax-.08;}
  const cands=[];
  for(let i=0;i<ix.N;i++){
    if(!lex[i]||isHeading(segs[i]))continue;
    const cm=coverage(ix,i,M),cq=Qw.length?coverage(ix,i,Qw):0;
    if(!passes(M,cm,cq))continue;
    if(cos&&cos[i]!==cos[i])continue;
    const sem=cos?Math.max(0,(cos[i]-cmed)/Math.max(1e-6,cmax-cmed)):0;
    cands.push({i,cm,cq,l:lex[i]/mx,sem,cos:cos?cos[i]:0,score:(cos?.45*(lex[i]/mx)+.55*sem:lex[i]/mx)+.25*cm+.1*cq});
  }
  if(!cands.length)return null;
  cands.sort((a,b)=>b.score-a.score);
  const c=cands[0],gap=cands[1]?c.score-cands[1].score:1;
  const conf=Math.max(0,Math.min(1,.35*c.cm+.2*c.cq+.25*(cos?c.sem:c.l)+.2*Math.min(1,gap*4)));
  return{i:c.i,conf,cm:c.cm,alt:cands.slice(1,4).map(x=>x.i)};
}
/* Une question → ses passages (1 à 4), sa confiance */
function matchQuestion(q,ix,segs,segVec,uVecs){
  const us=queryUnits(q),found=new Map();
  us.forEach((u,k)=>{const m=matchUnit(u,ix,segs,segVec,uVecs?uVecs[k]:null);if(m&&(!found.has(m.i)||found.get(m.i).conf<m.conf))found.set(m.i,m);});
  const list=[...found.values()].sort((a,b)=>b.conf-a.conf).slice(0,4);
  return{segs:list.map(m=>segs[m.i].id),conf:list.length?list.reduce((a,m)=>a+m.conf,0)/list.length:0,units:us.length};
}
async function sensMatch(segs,qs,prog){
  let segVec=null,U=null;
  try{
    prog('Préparation de l’IA gratuite…',0);
    const ext=await loadEmbedder((l,t)=>{try{prog(`Téléchargement de l’IA gratuite (une seule fois) : ${Math.round(l/1e6)} / ${Math.round(t/1e6)} Mo…`,l/t);}catch(e){}});
    const ix0=buildIndex(segs),need=new Set(),hasC=new Set();
    qs.forEach(q=>queryUnits(q).forEach((u,k)=>{const c=candidates(u,ix0,segs);if(c.length)hasC.add(q.id+'|'+k);c.forEach(i=>need.add(i));}));
    const idx=[...need].sort((a,b)=>a-b);
    const vecs=await embed(ext,idx.map(i=>passageText(segs[i])),'passage: ',(a,b)=>prog(`L’IA lit les passages du cours : ${a} / ${b}…`,a/b));
    segVec=new Array(segs.length);idx.forEach((i,k)=>{segVec[i]=vecs[k];});
    const texts=[],keys=[];
    qs.forEach(q=>queryUnits(q).forEach((u,k)=>{if(!hasC.has(q.id+'|'+k))return;texts.push((u.ctx?u.ctx+' ':'')+u.main);keys.push([q.id,k]);}));   // une idée sans passage possible : inutile de la donner à l'IA
    const vs=await embed(ext,texts,'query: ',(a,b)=>prog(`L’IA lit les questions : ${a} / ${b}…`,a/b));
    U=new Map();keys.forEach(([id,k],j)=>{if(!U.has(id))U.set(id,[]);U.get(id)[k]=vs[j];});
  }catch(e){
    if(e&&e.kind==='stop')throw e;
    console.warn('[cours-annales] IA du navigateur indisponible, recherche par les mots seulement',e);
    notify('IA gratuite indisponible (connexion ?) : recherche par les mots seulement','err');
    segVec=null;U=null;
  }
  const ix=buildIndex(segs),out=new Map();
  qs.forEach(q=>{const m=matchQuestion(q,ix,segs,segVec,U?U.get(q.id):null);out.set(q.id,{segs:m.segs,conf:segVec?m.conf:m.conf*.8});});
  return out;
}
async function localMatch(segs,qs,prog){
  const out=new Map(),R=[];
  for(let n=0;n<qs.length;n++){R.push(window.KREF.pick(qs[n],segs));if(n%25===24){prog(`Je cherche les passages : ${n+1} / ${qs.length} questions…`,n/qs.length);await yieldUI();}}
  if(window.KREF.known?window.KREF.known(qs,segs)<.3:R.filter(r=>r&&r.c>=.5).length<qs.length*.5)return busySegs(await sensMatch(segs,qs,prog));   /* cours et annale dans deux langues */
  qs.forEach((q,n)=>{const r=R[n];out.set(q.id,r&&r.c>=.12&&(r.hits[0].sure||r.ev==null||r.ev>=.3)?hitsOut(r.hits,r.hits[0].sure?.8:.5):{segs:[],conf:0});});
  return busySegs(out);
}

/* ───────────────────────── 6. Recherche complète : Gemini ───────────────────────── */
const GKEY='kcu_gemini_key',G_BASE='https://generativelanguage.googleapis.com/v1beta/';
const getKey=()=>{try{return localStorage.getItem(GKEY)||'';}catch(e){return'';}};
const setKey=k=>{try{if(k)localStorage.setItem(GKEY,k);else localStorage.removeItem(GKEY);}catch(e){}};
function GemErr(msg,kind,wait){const e=new Error(msg);e.kind=kind;e.wait=wait||0;return e;}
async function gemFetch(path,key,body){
  let r;
  try{r=await fetch(G_BASE+path,{method:body?'POST':'GET',headers:body?{'x-goog-api-key':key,'Content-Type':'application/json'}:{'x-goog-api-key':key},body:body?JSON.stringify(body):undefined});}
  catch(e){throw GemErr('Impossible de joindre Google (internet coupé ?)','net');}
  let j=null;try{j=await r.json();}catch(e){}
  if(r.ok)return j;
  const err=(j&&j.error)||{},msg=err.message||('erreur '+r.status),det=JSON.stringify(err.details||[]);
  if(/API_KEY_INVALID|API key not valid|API_KEY/i.test(msg+det)||r.status===401)throw GemErr('Google refuse cette clé : vérifie que tu l’as copiée en entier.','key');
  if(r.status===403)throw GemErr('Google refuse cette clé ('+msg+').','key');
  if(r.status===429){
    const daily=/PerDay|per day|daily|RequestsPerDay/i.test(msg+det),m=det.match(/"retryDelay":"(\d+)/);
    throw GemErr(daily?'Limite de Gemini atteinte pour aujourd’hui':'Trop de demandes d’un coup',daily?'daily':'rate',m?+m[1]:20);
  }
  if(r.status===404)throw GemErr('Modèle Gemini introuvable','model');
  if(r.status>=500)throw GemErr('Google est surchargé','rate',10);
  throw GemErr('Gemini : '+msg,'other');
}
async function gemModels(key){
  const j=await gemFetch('models?pageSize=200',key);
  const score=n=>{const m=n.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?(-preview[\w-]*|-exp[\w-]*|-\d{3})?$/);if(!m)return-1;return 200+parseFloat(m[1])*10-(m[2]?100:0)-(m[3]&&!/^-\d{3}$/.test(m[3])?3:0);};
  const ms=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>String(m.name||'').replace(/^models\//,''))
    .filter(n=>score(n)>0&&!/image|tts|audio|live|thinking|8b/.test(n)).sort((a,b)=>score(b)-score(a));
  return ms.length?ms:['gemini-2.5-flash','gemini-2.5-flash-lite'];
}
function gemPrompt(segs,qs){
  const L='ABCDEFGH';
  const course=segs.map(s=>`${s.id} | p.${s.p} | ${s.sec&&s.sec!==s.t?'['+s.sec.slice(0,70)+'] ':''}${s.ctx&&!s.sec?'['+s.ctx.slice(0,70)+'] ':''}${s.t}`).join('\n');
  const qt=qs.map(q=>`${q.id} : ${q.text}\n${q.answers.map((a,k)=>`  ${L[k]}. ${a}${k===q.correct?'   ← bonne réponse':''}`).join('\n')}`).join('\n\n');
  return `Tu aides un étudiant en kinésithérapie à relier les questions d'examen (annales) à son cours.

COURS — découpé en passages. Chaque ligne : identifiant | page | [section] texte du passage.
${course}

QUESTIONS — la bonne réponse est indiquée.
${qt}

Pour CHAQUE question, donne l'identifiant du ou des passages du cours qui contiennent précisément l'information qui permet de trouver la bonne réponse (ou de savoir que les autres réponses sont fausses).
Règles :
- Sois très précis : un passage qui parle seulement du même thème ne suffit pas, il doit contenir l'information elle-même. Évite les titres.
- En général 1 passage. Jusqu'à 4 seulement si l'information est vraiment répartie (par exemple « toutes sont vraies » ou « SAUF »).
- Si le cours ne contient pas cette information, renvoie une liste vide : ne devine pas.
- c = ta confiance entre 0 et 1.
Réponds uniquement en JSON.`;
}
async function gemMatch(segs,qs,key,prog){
  prog('Connexion à Gemini…',0);
  const models=await gemModels(key);let mi=0;
  const out=new Map(),valid=new Set(segs.map(s=>s.id)),B=20;
  const big=segs.reduce((a,s)=>a+s.t.length+30,0)>170000,ix=big?buildIndex(segs):null;
  const pick=batch=>{   // cours très long : seulement les passages candidats
    if(!big)return segs;
    const keep=new Set();
    batch.forEach(q=>queryUnits(q).forEach(u=>{const sc=bm25(ix,unitWeights(u));Array.from(sc.keys()).sort((a,b)=>sc[b]-sc[a]).slice(0,30).forEach(i=>keep.add(i));}));
    return segs.filter((_,i)=>keep.has(i));
  };
  for(let i=0;i<qs.length;i+=B){
    const batch=qs.slice(i,i+B);let tries=0;
    for(;;){
      prog(`Gemini cherche les questions ${i+1} à ${Math.min(qs.length,i+B)} sur ${qs.length}…`,i/qs.length);
      try{
        const j=await gemFetch(`models/${models[mi]}:generateContent`,key,{
          contents:[{role:'user',parts:[{text:gemPrompt(pick(batch),batch)}]}],
          generationConfig:{temperature:0,responseMimeType:'application/json',responseSchema:{type:'ARRAY',items:{type:'OBJECT',properties:{q:{type:'STRING'},s:{type:'ARRAY',items:{type:'STRING'}},c:{type:'NUMBER'}},required:['q','s']}}}});
        const cand=(j&&j.candidates&&j.candidates[0])||{},parts=(cand.content&&cand.content.parts)||[];
        let arr=[];try{arr=JSON.parse(parts.map(p=>p.text||'').join('')||'[]');}catch(e){arr=[];}
        if(!Array.isArray(arr))arr=[];
        for(const o of arr){if(!o||!batch.some(q=>q.id===o.q))continue;out.set(o.q,{segs:(o.s||[]).map(x=>String(x).trim()).filter(x=>valid.has(x)).slice(0,4),conf:typeof o.c==='number'?Math.max(0,Math.min(1,o.c)):.8});}
        batch.forEach(q=>{if(!out.has(q.id))out.set(q.id,{segs:[],conf:0});});
        break;
      }catch(e){
        if(e.kind==='stop')throw e;
        if(e.kind==='rate'&&tries<6){tries++;const w=Math.min(65,(e.wait||20)+1);for(let t=w;t>0;t--){prog(`Gemini demande une petite pause : reprise dans ${t} s…`,i/qs.length);await sleep(1000);}continue;}
        if((e.kind==='daily'||e.kind==='model')&&mi<models.length-1){mi++;tries=0;continue;}
        e.done=out;throw e;
      }
    }
    if(i+B<qs.length)await sleep(4000);
  }
  return out;
}

/* ───────────────────────── 7. Liens : couleurs et états ───────────────────────── */
const UNSURE=.5;
function linkOf(P,qid){const l=P.links[qid];return l&&l.segs&&l.segs.length?l:null;}
function isUnsure(l){if(l&&l.offTema&&!l.ok)return true;return !!l&&!l.ok&&l.src!=='main'&&(l.conf||0)<(l.src==='local'?.65:l.src==='ia'?.56:UNSURE);}
function counts(P){const m=new Map();P.qs.forEach(q=>{const l=linkOf(P,q.id);if(l)l.segs.forEach(s=>{const o=m.get(s)||{n:0,sure:0,g:new Set()};const g=q.dup||q.id;if(!o.g.has(g)){o.g.add(g);o.n++;}if(!isUnsure(l)&&!l.weak)o.sure++;m.set(s,o);});});return m;}   // une question recopiée en double dans le recueil compte 1 fois (19 nov. 2026)
const nDistinct=qs=>new Set(qs.map(q=>q.dup||q.id)).size;
function qsOfSeg(P,sid){return P.qs.filter(q=>{const l=linkOf(P,q.id);return l&&l.segs.includes(sid);});}
/* v117 : seulement les lignes du passage qui répondent (lineCut) ; passage choisi ou validé à la main = en entier */
function tbRow(P,q,s){
  V.tbC=V.tbC||new Map();if(!V.pgS){V.pgS={};P.segs.forEach(x=>{if(!x.user&&!x.hl&&x.t)(V.pgS[x.p]=V.pgS[x.p]||[]).push(x);});}
  const pool=V.pgS[s.p];if(!pool)return null;if(!V.tbC.has('p'+s.p)){const t=tableOf(pool);V.tbC.set('p'+s.p,t?t.ids:null);}
  const T=V.tbC.get('p'+s.p);if(!T||!T.has(s.id))return null;const k=q.id+'|'+s.p;if(!V.tbC.has(k))V.tbC.set(k,rowPick(q,pool,V.pidf));return V.tbC.get(k);
}
function segShown(P,s){
  if(!V||!s.r||s.r.length<2||s.hl||s.user)return s.r;
  const qs=qsOfSeg(P,s.id);if(!qs.length)return s.r;
  const key=s.id+'|'+qs.map(q=>{const l=linkOf(P,q.id);return q.id+(l.src==='main'||l.ok?'!':'');}).join(',');V.cutC=V.cutC||new Map();if(V.cutC.has(key))return V.cutC.get(key);
  if(!V.pidf)V.pidf=pinIndex(P);
  const keep=new Set();let all=false;
  for(const q of qs){const l=linkOf(P,q.id);if(l.cut&&l.cut[s.id]){l.cut[s.id].forEach(i=>keep.add(i));continue;}if(l.src==='main'||l.ok){all=true;break;}const rp=tbRow(P,q,s),k=rp&&rp.cut[s.id]||lineCut(q,s,V.pidf);if(!k){all=true;break;}k.forEach(i=>keep.add(i));}
  const out=all?s.r:s.r.filter((r,i)=>keep.has(i));V.cutC.set(key,out);return out;
}
function stats(P){const pend=new Set(P.pending||[]);let inC=0,uns=0,none=0;P.qs.forEach(q=>{const l=linkOf(P,q.id);if(!l){if(!pend.has(q.id))none++;}else{inC++;if(isUnsure(l))uns++;}});return{inC,uns,none,pend:pend.size};}
const lvl=n=>n>=3?3:n;

/* ───────────────────────── 8. Assistant (fenêtre de départ) ───────────────────────── */
let WZ={course:null,annale:null,method:'local',rerun:null,busy:false};
try{WZ.method=localStorage.getItem('kcu_ca_method')||'local';}catch(e){}
function wzEnsure(){
  if($('modal-ca'))return;
  const d=document.createElement('div');d.className='mdbg';d.id='modal-ca';
  d.innerHTML='<div class="md ca-wz" role="dialog" aria-label="Relier un cours aux annales"><div id="ca-wz-body"></div></div>';
  d.addEventListener('click',e=>{if(e.target===d&&!WZ.busy)wzClose();});
  d.addEventListener('click',wzClick);
  d.addEventListener('change',e=>{const t=e.target;if(t&&t.dataset&&t.dataset.file&&t.files[0])wzSetFile(t.dataset.file,t.files[0],t.files);});
  d.addEventListener('input',e=>{if(e.target&&e.target.id==='ca-key')setKey(e.target.value.trim());});
  document.body.appendChild(d);
}
const SWO=new Map();   /* v235 : version d'avant, tant que le site reste ouvert */
function wzOpen(rerun,swap){
  wzEnsure();WZ.course=null;WZ.annale=null;WZ.rerun=rerun||null;WZ.swap=swap||null;WZ.busy=false;
  if(typeof openModal==='function')openModal('modal-ca');else $('modal-ca').classList.add('open');
  wzForm();
}
function wzClose(){if(WZ.busy)return;if(WZ.swap){const o=WZ.swap;WZ.swap=null;if(o.back&&!V)openViewer(o.old.id);}if(typeof closeModal==='function')closeModal('modal-ca');else if($('modal-ca'))$('modal-ca').classList.remove('open');}
/* v195 : la croix arrête la recherche. Chaque recherche a son numéro (WZ.run) ; `prog`, appelé partout, lève « stop » dès que ce numéro n'est plus le bon. */
function runProg(sub){
  const id=WZ.run=(WZ.run||0)+1;
  const p=(l,f)=>{if(WZ.run!==id){const e=new Error('arrêté');e.kind='stop';throw e;}wzProgress(l,f,sub);};
  p.off=()=>WZ.run!==id;return p;
}
function wzStop(){
  const R=WZ.rerun;WZ.run=(WZ.run||0)+1;WZ.busy=false;warmAI.cb=null;$('ca-wz-body').innerHTML='';wzClose();
  notify('Recherche arrêtée','ok');
  if(R&&!V)openViewer(R.id);   // recherche relancée sur un cours déjà relié : on y revient, rien n'a changé
}
function wzHead(title,desc){return `<div class="ca-wz-head"><div><div class="mdttl">${title}</div>${desc?`<div class="mddesc">${desc}</div>`:''}</div><button class="ca-x" data-a="wzclose" aria-label="Fermer"><span class="ms">close</span></button></div>`;}
function dropHtml(k,label,hint){
  const f=WZ[k];
  return `<div class="ca-dz"><label class="ca-drop${f?' has':''}" data-drop="${k}"><input type="file" accept="${window.kcDoc?kcDoc.accept:'application/pdf,.pdf'}${k==='annale'?',image/*" multiple':'"'} data-file="${k}" hidden>
    <span class="ms">${f?'task':k==='course'?'menu_book':'quiz'}</span><b>${label}</b><small${f?' translate="no"':''}>${f?esc(f.name):hint}</small></label>
    <button type="button" class="btn btn-g ca-site" data-a="site" data-k="${k}"><span class="ms">folder_open</span>${k==='annale'?'Choisir une annale du site':'Choisir un cours du site'}</button></div>`;   /* v209 */
}
function wzForm(err){
  const R=WZ.rerun,S=WZ.swap,key=getKey(),sl=S&&S.k==='annale'?S.old.solo?'Relier une annale':'Changer l’annale':'Changer le cours';
  $('ca-wz-body').innerHTML=wzHead(R?'Relancer la recherche':S?sl:'Relier un cours aux annales',
    S?(S.k==='annale'?`Le cours « <span translate="no">${esc(S.old.name)}</span> » reste, avec tes surlignages et tes textes modifiés. Les questions de la nouvelle annale sont cherchées dedans.`:`L’annale « <span translate="no">${esc(noExt(S.old.annaleName))}</span> » reste, avec tes favoris et tes corrections. Ses questions sont cherchées dans le nouveau cours.`):R?'Les liens que tu as placés ou validés toi-même sont gardés.':'Je colore dans ton cours les passages tombés à l’examen (<b class="ca-t1">1 fois</b>, <b class="ca-t2">2 fois</b>, <b class="ca-t3">3 fois et +</b>). Un clic sur un passage montre la question, un clic sur la question montre le passage.')+
    (err?`<div class="ca-err"><span class="ms">error</span><span>${esc(err)}</span></div>`:'')+
    (S?`<div class="ca-drops ca-one">${S.k==='course'?dropHtml('course','Le nouveau cours','PDF, Word ou PowerPoint : clique ou glisse-le ici'):dropHtml('annale',S.old.solo?'L’annale':'La nouvelle annale','PDF, Word ou photos, avec les bonnes réponses')}</div>`:R?'':`<div class="ca-drops">${dropHtml('course','Le cours','PDF, Word ou PowerPoint : clique ou glisse-le ici')}${dropHtml('annale','L’annale','PDF, Word ou photos, avec les bonnes réponses (surlignées, ✔ ou « Bonne réponse : C »)')}</div>`)+
    `<div class="ca-lbl">Qui cherche les passages ?</div>
    <div class="ca-meth">
      <button class="ca-m${WZ.method==='local'?' on':''}" data-a="meth" data-m="local"><span class="ms">memory</span><span><b>IA gratuite du navigateur</b><small>Gratuite et illimitée, rien à régler. Elle cherche la ligne exacte (même dans les tableaux), puis relit les meilleurs passages avec la question. La 1<sup>re</sup> fois : téléchargement d’environ 0,7 Go. Sur un appareil sans carte graphique compatible : recherche sans IA, immédiate, un peu moins précise.</small></span></button>
      <button class="ca-m${WZ.method==='pdfs'?' on':''}" data-a="meth" data-m="pdfs"><span class="ms">picture_as_pdf</span><span><b>ChatGPT, Gemini ou Claude lit tes 2 PDF · le plus fiable</b><small>Gratuit, sans clé. Tu joins le cours et l’annale sur le site de l’IA avec ma consigne (un clic) : elle lit tout, même les schémas, et repère les questions en double. Tu ramènes sa réponse ici. Conseillé pour les gros cours.</small></span></button>
      <button class="ca-m${WZ.method==='relais'?' on':''}" data-a="meth" data-m="relais"><span class="ms">content_paste</span><span><b>Gemini ou ChatGPT, avec le texte du cours dans la consigne</b><small>Gratuit, sans clé. Je mets le texte de ton cours et tes questions dans la consigne : tu la colles dans l’IA (un clic), puis tu ramènes sa réponse ici. Pour les cours pas trop longs.</small></span></button>
      <button class="ca-m${WZ.method==='gemini'?' on':''}" data-a="meth" data-m="gemini"><span class="ms">auto_awesome</span><span><b>Gemini · plus précis</b><small>Gratuit avec une clé Google. Nombre de demandes limité par jour : si la limite est atteinte, tu pourras finir avec l’IA gratuite ou reprendre le lendemain.</small></span></button>
    </div>
    <div class="ca-key"${WZ.method==='gemini'?'':' hidden'}>
      <div class="ca-keyrow"><input id="ca-key" type="password" autocomplete="off" spellcheck="false" placeholder="Colle ta clé Gemini ici" value="${esc(key)}"><button class="ca-ib2" data-a="eye" title="Afficher la clé"><span class="ms">visibility</span></button></div>
      <details${key?'':' open'}><summary>Comment avoir une clé gratuite ? (2 minutes)</summary>
        <ol><li>Ouvre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>.</li><li>Connecte-toi avec ton compte Google.</li><li>Clique sur <b>Create API key</b> (« Créer une clé API »).</li><li>Copie la clé et colle-la ci-dessus.</li></ol>
        <small>La clé reste enregistrée dans ce navigateur uniquement. Avec la formule gratuite, Google peut se servir des textes envoyés (ton cours, tes annales) pour améliorer ses IA.</small>
      </details>
    </div>
    <div class="ca-foot"><button class="btn btn-p" data-a="go"><span class="ms">${R?'refresh':S&&!S.old.solo?'swap_horiz':'link'}</span>${R?'Relancer':S&&!S.old.solo?sl:'Relier'}</button></div>`;
  document.querySelectorAll('#ca-wz-body .ca-drop').forEach(z=>{
    z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over');});
    z.addEventListener('dragleave',()=>z.classList.remove('over'));
    z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');const f=e.dataTransfer.files[0];if(f)wzSetFile(z.dataset.drop,f,e.dataTransfer.files);});
  });
}
function wzSetFile(k,f,all){
  if(k==='annale'&&/^image\//.test(f.type||'')&&window.kcPhotosOpen){window.kcPhotosOpen([...(all||[f])],{use:x=>wzSetFile('annale',x)});return;}   /* v209 : photos d'annale */
  if(window.kcDoc&&kcDoc.is(f)){kcDoc.pdf([f]).then(L=>{if(L[0]&&WZ&&!WZ.busy){WZ[k]=L[0];wzForm();}});return;}   /* v231 : Word, PowerPoint → PDF */
  if(!/\.pdf$/i.test(f.name||'')&&f.type!=='application/pdf'){wzForm('« '+f.name+' » n’est pas un PDF.');return;}
  WZ[k]=f;wzForm();
}
function wzProgress(label,frac,sub){
  const b=$('ca-wz-body');
  if(!$('ca-prog'))b.innerHTML=wzHead('Je relie ton cours aux annales…','')+`<div class="ca-prog" id="ca-prog"><div class="ca-spin"></div><b id="ca-plabel"></b><div class="ca-bar"><i id="ca-pbar"></i></div><small id="ca-psub"></small><small class="ca-pnote">Garde cet onglet ouvert pendant la recherche.</small><small class="ca-pnote">Pour arrêter, clique sur la croix.</small><button type="button" class="btn btn-g btn-sm" id="ca-pskip" data-a="skipocr" hidden>Passer cette étape</button></div>`;
  $('ca-plabel').textContent=label;$('ca-pbar').style.width=Math.round(Math.max(0,Math.min(1,frac||0))*100)+'%';if(sub!=null)$('ca-psub').textContent=sub;
}
function wzClick(e){
  const b=e.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a;
  if(a==='wzclose'){if(WZ.busy)wzStop();else wzClose();}
  else if(a==='skipocr'){WZ.skip=true;b.hidden=true;}
  else if(a==='meth'){WZ.method=b.dataset.m;try{localStorage.setItem('kcu_ca_method',WZ.method);}catch(_){}wzForm();}
  else if(a==='eye'){const i=$('ca-key');if(i)i.type=i.type==='password'?'text':'password';}
  else if(a==='go')wzRun();
  else if(a==='site'){const k=b.dataset.k;(k==='annale'?window.kcAnnPick:window.kcCrsPick)(b).then(f=>{if(f){WZ[k]=f;wzForm();}});}   /* v209 */
  else if(a==='finishLocal')finishPending('local');
  else if(a==='useHL')hlUse();
  else if(a==='ignoreHL'){const h=WZ._hl;WZ._hl=null;if(h)wzRun(h.P);}
  else if(a==='later'){WZ.busy=false;wzClose();if(WZ._pid)openViewer(WZ._pid);}
}
const copyBuf=b=>new Uint8Array(b.slice(0));
async function wzRun(preP){
  if(WZ.busy)return;
  const R=WZ.rerun,S=WZ.swap,key=getKey();
  if(!preP&&S&&!WZ[S.k]){wzForm(S.k==='course'?'Choisis le nouveau cours.':'Choisis l’annale.');return;}
  if(!preP&&!R&&!S&&(!WZ.course||!WZ.annale)){wzForm(!WZ.course&&!WZ.annale?'Choisis le cours et l’annale (deux fichiers PDF).':!WZ.course?'Il manque le cours.':'Il manque l’annale.');return;}
  if(WZ.method==='gemini'&&!key){wzForm('Colle ta clé Gemini, ou choisis l’IA gratuite du navigateur.');return;}
  if(typeof pdfjsLib==='undefined'){wzForm('Le lecteur PDF n’est pas chargé : recharge la page.');return;}
  WZ.busy=true;
  const prog=runProg(R?R.name:((WZ.course&&WZ.course.name)||'')+' + '+((WZ.annale&&WZ.annale.name)||''));
  if(WZ.method==='local'&&!preP&&localStorage.getItem('kp_ca_ai')==='1')hasWebGPU().then(ok=>{if(ok)return warmAI();}).catch(()=>{});   /* v195 : l'IA (déjà téléchargée une fois) se prépare pendant la lecture des PDF */
  let P;
  try{
    if(preP){P=preP;}
    else if(R){P=R;}
    else{
      prog('Ouverture du cours…',0);
      const O=S&&S.old,kc=!!O&&S.k==='annale',ka=!!O&&S.k==='course',courseBuf=kc?O.course:await WZ.course.arrayBuffer(),annaleBuf=ka?O.annale:await WZ.annale.arrayBuffer();   /* v235 : kc / ka = le cours / l'annale déjà là est gardé */
      const C=await readCourse(copyBuf(courseBuf),(l,f)=>prog(l,f*.5));
      if(!C.segs.length)throw new Error('Je ne trouve pas de texte dans ce cours. Si c’est un scan (des photos de pages), il faut d’abord le passer dans un logiciel de reconnaissance de texte (OCR).');
      addContext(C.segs,C.pages);
      if(typeof window._annaleReadPdf!=='function')throw new Error('le module d’annales n’est pas chargé, recharge la page');
      const lines=ka?{}:await window._annaleReadPdf(new Blob([annaleBuf],{type:'application/pdf'}),(l,pct)=>prog(String(l).replace(/^Lecture de la page/,'Lecture de l’annale : page'),.5+pct/200),{ocr:true});
      prog('Lecture des questions…',1);const qs=ka?clone(O.qs):parseAnnale(lines);if(!ka&&WZ.annale.kcQ)window.kcAnnBack(WZ.annale,qs);if(ka)qs.forEach(q=>{delete q.dup;});markDups(qs);
      if(!qs.length)throw new Error('Je n’ai trouvé aucune question avec des réponses A, B, C… dans l’annale. Si c’est un scan, il faut d’abord le passer dans un logiciel de reconnaissance de texte (OCR).');
      const cn=n=>String(n||'').replace(/\.pdf$/i,'').replace(/[_]+/g,' ').trim()||'Cours';
      P={id:O?O.id:newId(),name:O&&(kc||O.name!==cn(O.courseName))?O.name:cn(WZ.course.name),created:O?O.created||Date.now():Date.now(),
        courseName:kc?O.courseName||O.name+'.pdf':WZ.course.name,annaleName:ka?O.annaleName:WZ.annale.name,course:courseBuf,annale:annaleBuf,
        pages:C.pages,segs:C.segs,qs,links:{},pending:[],showOrig:!C.oldAnnales,method:WZ.method,dupV:1};
      if(O){P.ed={course:kc?clone((O.ed||{}).course||[]):[],annale:ka?clone((O.ed||{}).annale||[]):[]};if(kc&&!O.solo)P.showOrig=!!O.showOrig;
        if(kc&&(O.pages||[]).length===P.pages.length)P.pages.forEach((p,i)=>{if(O.pages[i].tm!=null)p.tm=O.pages[i].tm;});   /* ordre des thèmes choisi */
        if(ka)['qdel','kcF','kcT','secs','annV'].forEach(k=>{if(O[k]!=null)P[k]=clone(O[k]);});}
      if(!ka&&WZ.annale.kcF)P.kcF=WZ.annale.kcF;if(!ka&&(WZ.annale.kcF||lines.ocr)){P.annV=5;P.secs=qs.secs||[];}   /* v209 : annale faite avec les questions du site */
      const H=hlImport(C,qs);
      if(H){WZ.busy=false;WZ._hl={P,H};hlAsk(P,H);return;}
      /* v96 : l'annale indique déjà les pages du cours → aucune recherche, on les suit */
      if(qs.filter(q=>(q.coursP||[]).length).length>=Math.max(3,qs.length*.4)){
        P.links0={};P.method='pages';P.annV=5;P.secs=qs.secs||[];exactRun(P);if(P.pgNo){P.method=WZ.method;P.links={};delete P.relo;}else{await save(P);WZ.busy=false;wzClose();
        notify(`Cours relié : ${stats(P).inC} questions placées grâce aux pages écrites dans l’annale`,'ok');openViewer(P.id);return;}
      }
    }
    const keepOwn=qid=>{const l=P.links[qid];return l&&(l.src==='main'||l.ok);};
    const todo=P.qs.filter(q=>!keepOwn(q.id)&&!(P.exact&&cpOf(P,q).length));
    if(todo.length)await ocrCourse(P,prog);
    if(WZ.method==='relais'||WZ.method==='pdfs'){
      P.method=WZ.method;P.pending=todo.map(q=>q.id);
      prog('Préparation de la consigne…',1);await save(P);
      WZ.busy=false;wzClose();if(WZ.method==='pdfs')pdfRelayOpen(P);else relayOpen(P,todo);return;
    }
    await runMethod(P,todo,WZ.method,key,prog);
  }catch(e){
    if(prog.off())return;
    WZ.busy=false;
    if(e&&e.kind==='daily'&&P){await afterDaily(P,e);return;}
    console.error('[cours-annales]',e);
    wzForm(e&&e.message?e.message:String(e));return;
  }
  if(prog.off())return;
  WZ.busy=false;wzClose();
  notify(`Cours relié : ${stats(P).inC} question${stats(P).inC>1?'s':''} placée${stats(P).inC>1?'s':''} dans le cours`,'ok');
  openViewer(P.id);
}
function hlAsk(P,H){
  const linked=H.links.size;
  $('ca-wz-body').innerHTML=wzHead('Ton cours est déjà surligné','')+
    `<div class="ca-daily"><span class="ms">auto_awesome</span><div><b>J’ai trouvé ${H.nHl} surlignage${H.nHl>1?'s':''} numéroté${H.nHl>1?'s':''} (Q001, Q002…)</b> dans ton cours, qui renvoient à <b>${linked} question${linked>1?'s':''}</b> de l’annale (sur ${P.qs.length}).<br>Je peux m’en servir directement : chaque surlignage devient un passage coloré, relié à sa question. Pas besoin d’IA.</div></div>
    <div class="ca-foot"><button class="btn btn-g" data-a="ignoreHL"><span class="ms">search</span>Chercher quand même</button><button class="btn btn-p" data-a="useHL"><span class="ms">check</span>Utiliser ces surlignages</button></div>`;
}
async function hlUse(){
  const h=WZ._hl;if(!h)return;WZ._hl=null;
  const {P,H}=h;
  P.segs.push(...H.segs);
  H.links.forEach((sids,qid)=>{P.links[qid]={segs:sids,conf:1,src:'hl',ok:false};});
  P.qs.forEach(q=>{delete q.dup;if(!P.links[q.id]&&q.coursP&&q.coursP.length)q.aiHint={p:q.coursP[0],t:''};});   // annale déjà sans doublons
  P.method='hl';P.pending=[];P.showOrig=false;P.links0=clone(P.links);P.hlV=1;   /* v228 : avant, links0 n'existait qu'après la première relecture → les surlignages exacts étaient perdus */
  try{await save(P);}catch(e){wzForm('Enregistrement impossible : '+(e&&e.message||e));return;}
  wzClose();
  notify(`Cours relié : ${H.links.size} question${H.links.size>1?'s':''} placée${H.links.size>1?'s':''} grâce aux surlignages`,'ok');
  openViewer(P.id);
}
async function runMethod(P,todo,method,key,prog){
  P.method=method;
  if(!todo.length){await save(P);return;}
  if(method==='gemini'){
    try{const out=await gemMatch(P.segs,todo,key,prog);applyOut(P,out,'gemini');P.pending=[];}
    catch(e){if(e.kind==='stop')throw e;if(e.done){applyOut(P,e.done,'gemini');P.pending=todo.filter(q=>!e.done.has(q.id)).map(q=>q.id);}await save(P);throw e;}
  }else{
    const r=await freeMatch(P.segs,todo,prog);applyOut(P,r.out,r.src);P.pending=[];
  }
  prog('Enregistrement…',1);
  await save(P);
}
function applyOut(P,out,src){out.forEach((m,qid)=>{const l=P.links[qid]={segs:m.segs,conf:m.conf,src,ok:false};if(m.cut)l.cut=m.cut;});}
async function afterDaily(P,e){
  WZ._pid=P.id;WZ.rerun=P;WZ.busy=false;
  const st=stats(P);
  $('ca-wz-body').innerHTML=wzHead('Limite de Gemini atteinte pour aujourd’hui','')+
    `<div class="ca-daily"><span class="ms">hourglass_bottom</span><div><b>${P.qs.length-st.pend} question${P.qs.length-st.pend>1?'s':''} traitée${P.qs.length-st.pend>1?'s':''}, ${st.pend} restante${st.pend>1?'s':''}.</b><br>Tu peux finir maintenant avec l’IA gratuite du navigateur, ou attendre demain et relancer Gemini depuis le cours (bouton « Continuer avec Gemini »).</div></div>
    <div class="ca-foot"><button class="btn btn-g" data-a="later"><span class="ms">schedule</span>Reprendre demain</button><button class="btn btn-p" data-a="finishLocal"><span class="ms">memory</span>Finir avec l’IA gratuite</button></div>`;
}
async function finishPending(method){
  const P=(V&&V.P)||WZ.rerun;if(!P)return;
  const todo=P.qs.filter(q=>(P.pending||[]).includes(q.id));
  if(method==='relais'){if(V)closeViewer(true);relayOpen(P,todo);return;}
  if(method==='pdfs'){if(V)closeViewer(true);pdfRelayOpen(P);return;}
  if(method==='gemini'&&!getKey()){closeViewer(true);wzOpen(P);WZ.method='gemini';wzForm('Colle ta clé Gemini pour continuer.');return;}
  if(V)closeViewer(true);   // la fenêtre de progression passe devant
  WZ.busy=true;WZ.rerun=P;
  if(!$('modal-ca')||!$('modal-ca').classList.contains('open')){wzEnsure();if(typeof openModal==='function')openModal('modal-ca');else $('modal-ca').classList.add('open');}
  $('ca-wz-body').innerHTML='';
  const prog=runProg(P.name);
  try{await runMethod(P,todo,method,getKey(),prog);}
  catch(e){if(prog.off())return;WZ.busy=false;if(e&&e.kind==='daily'){await afterDaily(P,e);return;}wzForm(e&&e.message||String(e));return;}
  if(prog.off())return;
  WZ.busy=false;wzClose();openViewer(P.id);
}

/* ───────── 8 bis. Copier-coller vers Gemini / ChatGPT (Atelier IA, 16 nov. 2026) ───────── */
function relayPrompt(segs,qs){
  let use=segs;
  if(segs.reduce((a,s)=>a+s.t.length+30,0)>170000){   // cours très long : seulement les passages candidats (comme gemMatch)
    const ix=buildIndex(segs),keep=new Set();
    qs.forEach(q=>queryUnits(q).forEach(u=>{const sc=bm25(ix,unitWeights(u));Array.from(sc.keys()).sort((a,b)=>sc[b]-sc[a]).slice(0,30).forEach(i=>keep.add(i));}));
    use=segs.filter((_,i)=>keep.has(i));
  }
  return gemPrompt(use,qs).replace(/Réponds uniquement en JSON\.\s*$/,'')+`- Réponds pour TOUTES les questions (${qs.length}), dans l’ordre, même celles qui ne sont pas dans le cours (liste vide).

FORMAT DE LA RÉPONSE (très important) : réponds UNIQUEMENT avec un seul bloc de code \`\`\`json contenant un tableau JSON valide, sans aucun texte avant ou après, exactement sous cette forme :
[{"q":"${qs[0]?qs[0].id:'Q1'}","s":["S12"],"c":0.9},{"q":"…","s":[],"c":0}]`;
}
function relayOpen(P,todo){
  if(!window.KIA||!KIA.relay){notify('Module Atelier IA non chargé : recharge la page','err');openViewer(P.id);return;}
  if(!todo.length){openViewer(P.id);return;}
  const valid=new Set(P.segs.map(s=>s.id)),want=new Map(todo.map(q=>[String(q.id).toLowerCase(),q.id]));
  KIA.relay({title:'Relier le cours aux annales',sub:P.name+' · '+todo.length+' question'+(todo.length>1?'s':''),icon:'link',color:'#7c3aed',
    prompt:relayPrompt(P.segs,todo),file:'consigne-cours-annales',saveLabel:'Placer les questions dans le cours',
    parse(text){
      const r=KIA.parseJSON(text);
      let a=r&&r.v;
      if(a&&!Array.isArray(a)&&typeof a==='object')a=Array.isArray(a.liens||a.links||a.questions)?(a.liens||a.links||a.questions):Object.entries(a).map(([q,s])=>({q,s}));
      if(!Array.isArray(a))return {state:'err',msg:'Je ne trouve pas la liste JSON des questions dans ce texte.'};
      const out=new Map();let placed=0;
      a.forEach(o=>{
        if(!o||typeof o!=='object')return;
        const id=want.get(String(o.q||o.question||o.id||'').trim().toLowerCase());if(!id)return;
        let ss=o.s||o.passages||o.segs||[];if(!Array.isArray(ss))ss=[ss];
        const segs=ss.map(x=>String(x).trim().toUpperCase().replace(/^(\d+)$/,'S$1')).filter(x=>valid.has(x)).slice(0,4);
        const c=typeof o.c==='number'?Math.max(0,Math.min(1,o.c)):.8;
        out.set(id,{segs,conf:segs.length?c:0});if(segs.length)placed++;
      });
      if(!out.size)return {state:'err',msg:'Aucune question de cette annale dans la réponse (vérifie que tu as collé la bonne réponse).'};
      const miss=todo.length-out.size;
      return {state:miss>0?'warn':'ok',data:out,cut:miss>0,msg:`${out.size} question${out.size>1?'s':''} sur ${todo.length} · ${placed} placée${placed>1?'s':''} dans le cours${miss>0?' · '+miss+' manquante'+(miss>1?'s':''):''}`};
    },
    async onSave(out){
      applyOut(P,out,'relais');
      P.method='relais';P.pending=todo.filter(q=>!out.has(q.id)).map(q=>q.id);
      await save(P);
      const st=stats(P);
      notify(`Cours relié : ${st.inC} question${st.inC>1?'s':''} placée${st.inC>1?'s':''} dans le cours`,'ok');
      openViewer(P.id);
    }
  });
}

/* ───────── 8 ter. L'IA lit elle-même les 2 PDF (ChatGPT / Gemini / Claude, 19 nov. 2026) ─────────
   L'utilisateur joint le cours ET l'annale sur le site de l'IA avec la consigne `pdfPrompt`.
   Réponse JSON (en plusieurs morceaux : « suite ») : questions → page du cours + citation exacte.
   Ici : chaque question de l'IA est retrouvée dans l'annale lue par le site (énoncé, page, numéro),
   chaque citation est retrouvée dans les passages de sa page (puis pages voisines, puis tout le cours).
   Jamais de surlignage sans texte retrouvé (sauf diapo-image : cadre « à vérifier » sur la diapo). */
const tset=s=>new Set(toks(s));
function inter(a,b){let i=0;a.forEach(x=>{if(b.has(x))i++;});return i;}
const contain=(a,b)=>a.size?inter(a,b)/a.size:0;                 // part de a présente dans b
const jac=(a,b)=>{const i=inter(a,b);return a.size+b.size-i?i/(a.size+b.size-i):0;};

/* Questions recopiées en double dans le recueil : même énoncé + mêmes réponses (dans n'importe quel ordre).
   q.dup = id de la 1re. En cas de doute (énoncé court ou réponses différentes) : questions distinctes. */
function markDups(qs){
  const F=qs.map(q=>({t:tset(q.text),a:tset((q.answers||[]).join(' '))}));
  for(let i=0;i<qs.length;i++){
    if(qs[i].dup||F[i].t.size<4)continue;
    for(let j=i+1;j<qs.length;j++){
      if(qs[j].dup)continue;
      if(jac(F[i].t,F[j].t)>=.85&&(F[i].a.size+F[j].a.size===0||jac(F[i].a,F[j].a)>=.75))qs[j].dup=qs[i].id;
    }
  }
  return qs;
}

function pdfPrompt(P){
  return `Je t'envoie 2 PDF en espagnol : un COURS (diapos de kiné) et un recueil d'ANNALES (QCM de plusieurs examens).
Ton travail : pour chaque question des annales, trouver le ou les passages du cours qui donnent la réponse.
(Pour t'aider : j'ai compté environ ${P.qs.length} questions dans les annales, doublons compris.)

RÈGLES
1. Numéros de page = numéro de la page dans le fichier PDF (1 = première page du fichier), PAS le numéro écrit sur la diapo.
2. Le recueil contient des questions en DOUBLE (même question recopiée, parfois avec les réponses dans un autre ordre). Une question répétée = UNE seule question : garde la première, et mets les autres dans "doublons". En cas de doute, considère-les comme différentes.
3. "citation" = phrase copiée MOT POUR MOT depuis le cours, en espagnol, sans rien changer (ni corriger, ni traduire, ni résumer). La plus courte possible mais qui contient vraiment la réponse : une phrase, une puce ou une ligne de tableau. Jamais un mot seul, jamais toute la diapo.
4. Si la question est à la négative (falsa, EXCEPTO, incorrecta, errónea…), cite les passages qui prouvent les bonnes affirmations ET celui qui contredit la fausse.
5. Si la réponse est sur une diapo qui n'est qu'une image ou un schéma, mets "citation": "" et décris la zone dans "zone" (ex. "schéma en bas à droite").
6. Si le cours ne contient pas la réponse (l'annale peut couvrir d'autres cours) : "passages": [] et "non_couvert": true. N'invente JAMAIS.
7. Ignore les prénoms de profs entre parenthèses. Corrige les lettres perdues dans l'énoncé (« ti », « fi », « fl »).

FORMAT DE RÉPONSE : uniquement du JSON dans un bloc de code \`\`\`json, sans texte autour.
{
  "questions": [
    {
      "id": "E1-Q12",
      "examen": "nom de l'examen tel qu'écrit dans le PDF (ex. Junio 2025)",
      "numero": 12,
      "page_annales": 4,
      "debut_enonce": "les 15 premiers mots de la question, recopiés tels quels",
      "bonne_reponse": "B",
      "doublons": [{"examen": "Febrero 2024", "numero": 5, "page_annales": 30}],
      "non_couvert": false,
      "passages": [
        {"page_cours": 143, "citation": "texte exact de la diapo", "zone": "", "certitude": "haute"}
      ]
    }
  ]
}
(E1 = 1er examen du recueil, E2 = 2e, etc. ; Q = numéro de la question dans cet examen. "certitude" : "haute", "moyenne" ou "faible".)

ENVOI PAR MORCEAUX : réponds par blocs de 20 questions maximum, chacun dans son propre bloc de code. J'écrirai « suite » pour le bloc suivant. Après la dernière question, écris FIN et un bilan : nombre de questions lues, doublons fusionnés, questions distinctes, non couvertes.`;
}

/* Tous les blocs JSON collés (un par « suite ») → une seule liste de questions */
function pdfParseAll(text){
  const t=String(text||'').replace(/\r/g,'');
  const re=/```[\w-]*[^\n]*\n([\s\S]*?)(```|$)/g;let m,parts=[];
  while((m=re.exec(t))){parts.push(m[1]);if(!m[2])break;}
  if(!parts.length)parts=t.split(/(?<=[}\]])\s*(?=\{\s*"questions")/);
  let arr=[],cut=false,any=false;
  parts.forEach(p=>{
    const r=KIA.parseJSON(p);if(!r)return;any=true;if(r.cut)cut=true;
    const v=r.v;
    const a=Array.isArray(v)?v:v&&Array.isArray(v.questions||v.preguntas)?(v.questions||v.preguntas):v&&typeof v==='object'&&(v.passages||v.debut_enonce)?[v]:[];
    arr=arr.concat(a.filter(o=>o&&typeof o==='object'));
  });
  const byId=new Map();arr.forEach((o,i)=>byId.set(String(o.id||('#'+i)),o));   // même id collé deux fois → la dernière version
  return {arr:[...byId.values()],cut,any,fin:/\bFIN\b/.test(t.replace(/```[\s\S]*?(```|$)/g,''))};
}

const num=x=>{const n=parseInt(String(x==null?'':x).replace(/[^\d]/g,''),10);return isNaN(n)?null:n;};
/* Question de l'IA → question de l'annale lue par le site */
function matchAQ(o,qs,taken){
  const st=tset(o.debut_enonce||o.enonce||o.question||''),pg=num(o.page_annales||o.page_annale||o.pagina_examen),n=num(o.numero||o.num);
  let best=null,bs=0;
  qs.forEach(q=>{
    const ct=st.size?contain(st,tset(q.text.split(' ').slice(0,30).join(' '))):0;
    let sc=ct+(pg&&q.page===pg?.25:pg&&Math.abs(q.page-pg)===1?.08:0)+(n&&q.num===n?.2:0)-(taken.has(q.id)?.3:0);
    const ok=ct>=.6||(ct>=.3&&pg&&n&&q.page===pg&&q.num===n)||(!st.size&&pg&&n&&q.page===pg&&q.num===n);
    if(ok&&sc>bs){bs=sc;best=q;}
  });
  return best;
}
/* Citation → passages du cours (page indiquée, puis ±1, ±2, puis tout le cours) */
function locateCit(segs,page,cit){
  const ct=tset(cit);if(ct.size<2)return null;
  const onPage=p=>{
    const ss=segs.filter(s=>s.p===p&&!s.user);if(!ss.length)return null;
    let best=null,bs=0;                                           // la citation est dans un passage
    ss.forEach(s=>{const v=contain(ct,tset(s.t));if(v>bs){bs=v;best=s;}});
    const pick=[],cov=new Set();                                  // ou elle recouvre plusieurs passages (phrase coupée, ligne de tableau)
    ss.forEach(s=>{if(s.title)return;const st=tset(s.t);if(st.size>=2&&contain(st,ct)>=.6){pick.push(s);st.forEach(x=>{if(ct.has(x))cov.add(x);});}});
    const sc=cov.size/ct.size;
    if(bs>=.6&&bs>=sc-.05)return {segs:[best.id],q:bs};
    if(sc>=.6&&pick.length)return {segs:pick.slice(0,4).map(s=>s.id),q:sc};
    return null;
  };
  if(page){
    const r0=onPage(page);if(r0)return r0;
    for(const d of [1,-1,2,-2]){const r=onPage(page+d);if(r)return {segs:r.segs,q:r.q*.85};}
  }
  let best=null,bs=0;                                             // ailleurs dans le cours : seulement si presque mot pour mot
  segs.forEach(s=>{if(s.user)return;const v=contain(ct,tset(s.t));if(v>bs){bs=v;best=s;}});
  return bs>=.8?{segs:[best.id],q:bs*.6}:null;
}
const CERT={haute:.92,high:.92,alta:.92,moyenne:.72,medium:.72,media:.72,faible:.4,low:.4,baja:.4};

/* Applique la réponse au projet ; ne touche pas aux liens placés ou validés à la main */
function pdfApply(P,arr,dry){
  const own=qid=>{const l=P.links[qid];return l&&(l.src==='main'||l.ok);};
  const qs=P.qs,taken=new Set(),L='abcdefgh';
  const res={seen:arr.length,matched:0,created:0,placed:0,lost:0,dups:0,uncovered:0,links:new Map(),newQs:[],newSegs:[],dupOf:new Map(),correct:new Map(),hints:new Map()};
  const maxP=P.pages.length;
  arr.forEach((o,i)=>{
    let q=matchAQ(o,qs,taken);
    if(q)res.matched++;
    else{                                                          // question que le site n'avait pas su lire : on la crée
      const t=clean(o.debut_enonce||o.enonce||'');if(!t&&!o.passages)return;
      q={id:'A'+(P.qs.length+res.newQs.length+1),ai:true,num:num(o.numero),exam:clean(o.examen||''),examN:0,text:t+(t?'…':''),answers:[],correct:-1,
        page:Math.max(1,num(o.page_annales)||1),y:.04,yEnd:.06,pageEnd:0};
      res.newQs.push(q);res.created++;
    }
    taken.add(q.id);
    const bl=String(o.bonne_reponse||o.respuesta||'').trim().toLowerCase().charAt(0),bi=L.indexOf(bl);
    if(q.correct<0&&bi>=0&&bi<q.answers.length)res.correct.set(q.id,bi);
    // doublons indiqués par l'IA
    (Array.isArray(o.doublons)?o.doublons:[]).forEach(d=>{
      if(!d||typeof d!=='object')return;
      const dq=matchAQ({debut_enonce:o.debut_enonce,page_annales:d.page_annales,numero:d.numero},qs.filter(x=>x.id!==q.id&&!x.dup),taken);
      if(dq&&dq.page===num(d.page_annales)){taken.add(dq.id);res.dupOf.set(dq.id,q.id);}
    });
    if(own(q.id))return;
    const ps=Array.isArray(o.passages)?o.passages:[];
    if(o.non_couvert===true||!ps.length){res.uncovered++;res.links.set(q.id,{segs:[],conf:0});return;}
    const ids=[];let cs=[],hint=null;
    ps.forEach(p=>{
      if(!p||typeof p!=='object')return;
      const pg=num(p.page_cours||p.page||p.pagina),cit=clean(p.citation||p.cita||p.texte||p.quote||''),c=CERT[String(p.certitude||'').toLowerCase()]||.72;
      if(!hint&&pg)hint={p:pg,t:cit||clean(p.zone||'')};
      const f=cit?locateCit(P.segs,pg,cit):null;
      if(f){f.segs.forEach(s=>{if(!ids.includes(s))ids.push(s);});cs.push(c*(f.q>=.85?1:f.q>=.7?.85:.65));}
      else if(!cit&&pg&&pg<=maxP){                                // diapo-image : cadre sur la diapo, à vérifier
        const sid='U'+Date.now().toString(36)+i+ids.length;
        res.newSegs.push({id:sid,p:pg,r:clone(PTAB),wide:true,t:'Image / schéma'+(p.zone?' : '+clean(p.zone):'')+' (indiqué par l’IA), page '+pg,user:true});
        ids.push(sid);cs.push(Math.min(c,.45));
      }else res.lost++;
    });
    if(ids.length){res.placed++;res.links.set(q.id,{segs:ids.slice(0,6),conf:cs.reduce((a,b)=>a+b,0)/cs.length});}
    else{res.links.set(q.id,{segs:[],conf:0});if(hint)res.hints.set(q.id,hint);}
  });
  res.dups=res.dupOf.size;
  if(dry)return res;
  P.qs.push(...res.newQs);
  P.segs.push(...res.newSegs);
  res.correct.forEach((k,qid)=>{const q=P.qs.find(x=>x.id===qid);if(q)q.correct=k;});
  res.dupOf.forEach((main,qid)=>{const q=P.qs.find(x=>x.id===qid);if(q)q.dup=main;});
  res.hints.forEach((h,qid)=>{const q=P.qs.find(x=>x.id===qid);if(q)q.aiHint=h;});
  res.links.forEach((m,qid)=>{P.links[qid]={segs:m.segs,conf:m.conf,src:'pdf',ok:false};const q=P.qs.find(x=>x.id===qid);if(q&&m.segs.length)delete q.aiHint;});
  // les doublons (de l'IA ou repérés ici) prennent les passages de leur question
  P.qs.forEach(q=>{if(!q.dup||own(q.id))return;const l=P.links[q.dup];if(l&&l.segs&&l.segs.length)P.links[q.id]={segs:l.segs.slice(),conf:l.conf,src:l.src,ok:l.ok};});
  const done=new Set([...res.links.keys(),...res.dupOf.keys()]);
  P.qs.forEach(q=>{if(q.dup&&done.has(q.dup))done.add(q.id);});
  P.pending=(P.pending||[]).filter(id=>!done.has(id));
  return res;
}

function pdfRelayOpen(P){
  if(!window.KIA||!KIA.relay){notify('Module Atelier IA non chargé : recharge la page','err');openViewer(P.id);return;}
  const first=!Object.values(P.links).some(l=>l&&l.src==='pdf');
  KIA.relay({title:'L’IA lit ton cours et ton annale',sub:P.name+' · '+P.qs.length+' questions'+(first?'':' · colle la suite'),icon:'picture_as_pdf',color:'#7c3aed',
    prompt:pdfPrompt(P),file:'consigne-cours-annales-pdf',saveLabel:'Placer les questions dans le cours',
    pdfNote:'Joins les <b>deux</b> fichiers : <b>le cours</b> ET <b>l’annale</b>. L’IA répond par morceaux : écris <b>« suite »</b> jusqu’à ce qu’elle écrive <b>FIN</b>, puis colle tous les morceaux ici, les uns après les autres (tu peux aussi les coller au fur et à mesure).',
    parse(text){
      const r=pdfParseAll(text);
      if(!r.arr.length)return {state:'err',msg:r.any?'Je ne trouve pas la liste "questions" dans ce JSON.':'Je ne trouve pas le JSON de la réponse dans ce texte.'};
      const d=pdfApply(P,r.arr,true);
      const parts=[`${r.arr.length} question${r.arr.length>1?'s':''} lue${r.arr.length>1?'s':''}`,`${d.placed} placée${d.placed>1?'s':''} dans le cours`];
      if(d.uncovered)parts.push(`${d.uncovered} pas dans ce cours`);
      if(d.dups)parts.push(`${d.dups} doublon${d.dups>1?'s':''}`);
      if(d.lost)parts.push(`${d.lost} citation${d.lost>1?'s':''} introuvable${d.lost>1?'s':''} (à placer à la main)`);
      if(!r.fin)parts.push('pas encore « FIN » : écris « suite » à l’IA et colle la suite à la fin de ce texte');
      return {state:r.cut||!r.fin?'warn':'ok',cut:r.cut,data:{arr:r.arr,fin:r.fin},msg:parts.join(' · ')};
    },
    async onSave(data){
      const d=pdfApply(P,data.arr,false);
      P.method='pdfs';if(data.fin)P.pending=[];   // « FIN » : les questions restantes ne sont pas dans ce cours
      await save(P);
      const st=stats(P);
      notify(`Cours relié : ${st.inC} question${st.inC>1?'s':''} placée${st.inC>1?'s':''} dans le cours${d.lost?` · ${d.lost} citation${d.lost>1?'s':''} à placer à la main`:''}`,'ok');
      openViewer(P.id);
    }
  });
}

/* ───────────────────────── 9. Lecteur ───────────────────────── */
let V=null,saveT=null;
async function save(P){P.updated=Date.now();if(WZ.swap&&WZ.swap.old.id===P.id&&WZ.swap.old!==P){const o=WZ.swap;WZ.swap=null;SWO.set(P.id,{P:o.old,k:o.old.solo?'solo':o.k});if(o.k==='annale'&&!o.old.solo)annUntie(P.id);}
  await dbPut(P);if(P.kcF&&!P.kcT){P.kcT=1;try{window.kcAnnTie(P);}catch(e){console.warn('[annale] lien',e);}}}
function saveSoon(){clearTimeout(saveT);const P=V&&V.P;saveT=setTimeout(()=>{if(P)save(P).catch(e=>notify('Enregistrement impossible : '+e.message,'err'));},400);}
async function openViewer(id){
  const P=await dbGet(id).catch(()=>null);
  if(!P){notify('Ce cours relié est introuvable','err');return;}
  P.qs=P.qs||[];P.segs=P.segs||[];P.links=P.links||{};   /* v98 : P.solo = un PDF seul (« Mes PDF », kc-mes-pdf.js) : même lecteur, sans annale */
  if(P.dupV!==1&&!P.solo){markDups(P.qs);P.dupV=1;save(P).catch(()=>{});}
  closeViewer(true);
  V={P,doc:'course',pdf:{},dims:{},zoom:1,zoomD:P.solo?{course:1,annale:1}:zoomLoad(),sel:null,filter:'in',placing:null,scrollPos:{},anchor:posLoad(P.id),rendered:new Map(),rq:[],io:{},lay:P.solo?'focus':getLay(),sort:(()=>{try{return localStorage.getItem('kp_ca_sort')||'annale';}catch(e){return 'annale';}})(),focusDoc:'course',dir:(()=>{try{return localStorage.getItem('kp_ca_dir')==='col'?'col':'row';}catch(e){return 'row';}})()};
  if(window.kcPdfOpened)window.kcPdfOpened(V);
  if(!P.links0){P.links0=JSON.parse(JSON.stringify(P.links||{}));save(P).catch(()=>{});}
  if(P.lineV!==LINEV&&P.course&&P.segs.length)setTimeout(()=>refreshLines(P.segs,copyBuf(P.course)).then(n=>{P.lineV=LINEV;save(P).catch(()=>{});if(n&&V&&V.P===P){V.segById=new Map(P.segs.map(s=>[s.id,s]));if(window.KREF)window.KREF.drop(P.segs);V.cutC=V.tbC=V.pgS=V.pidf=null;drawOverlays();}}).catch(()=>{}),2500);
  V.segById=new Map(P.segs.map(s=>[s.id,s]));V.qById=new Map(P.qs.map(q=>[q.id,q]));
  const el=document.createElement('div');el.id='ca-viewer';el.className='ca-v'+(P.solo?' ca-solo':'');
  el.innerHTML=`<header class="ca-top">
      <button class="ca-ib" data-a="close" title="Retour"><span class="ms">arrow_back</span></button>
      <div class="ca-ttl"><b>${esc(P.name)}</b><small class="ca-subl"><button type="button" class="ca-pgi" id="ca-pgi" data-a="gopage" title="Aller à une page"></button><span id="ca-sub"></span></small></div>
      <div class="ca-seg ca-seg-doc" role="tablist"><button data-a="doc" data-d="course" class="on">Cours</button><button data-a="doc" data-d="annale">Annale</button></div>
      <div class="ca-lay" role="radiogroup" aria-label="Disposition">
        <button class="ca-ib" data-a="lay" data-l="single" title="Un document + questions"><span class="ms">vertical_split</span></button>
        <button class="ca-ib" data-a="lay" data-l="split" title="Cours et annale côte à côte + questions"><span class="ms">view_column</span></button>
        <button class="ca-ib" data-a="lay" data-l="split2" title="Cours et annale côte à côte (sans la liste)"><span class="ms">splitscreen_left</span></button>
        <button class="ca-ib" data-a="lay" data-l="focus" title="Document seul, plein écran"><span class="ms">fullscreen</span></button>
        <span class="ca-laysep"></span><button class="ca-ib ca-swb" data-a="swap"><span class="ms">swap_horiz</span></button><button class="ca-ib ca-dirb" data-a="dir" title="Cours en haut, annale en bas"><span class="ms">view_agenda</span></button>
      </div>
      <div class="ca-legend" title="Nombre de fois où le passage est tombé"><span><i class="ca-c1"></i>1×</span><span><i class="ca-c2"></i>2×</span><span><i class="ca-c3"></i>3×+</span></div>
      <div class="ca-zoom"><button class="ca-ib" data-a="zoom" data-z="-1" title="Dézoomer (Ctrl + molette, ou pincer le pavé tactile)"><span class="ms">zoom_out</span></button><button class="ca-zpct" data-a="zoom0" id="ca-zpct" title="Revenir à 100 %">100%</button><button class="ca-ib" data-a="zoom" data-z="1" title="Zoomer (Ctrl + molette, ou écarter deux doigts)"><span class="ms">zoom_in</span></button></div>
      <button class="ca-ib" data-a="menu" title="Options"><span class="ms">more_vert</span></button>
      <button class="ca-ib ca-ponly" data-a="sheet" title="Questions"><span class="ms">quiz</span></button>
    </header>
    <div class="ca-banner" id="ca-banner" hidden></div>
    <div class="ca-body"><div class="ca-docs" id="ca-docs"><div class="ca-scroll" id="ca-scroll-course" data-doc="course"><div class="ca-dh"><span class="ms">menu_book</span>Cours<button class="ca-dmax" data-a="max" data-d="course" title="Agrandir le cours (cacher l’annale)"><span class="ms">open_in_full</span></button></div><div class="ca-pages" id="ca-pages-course"></div></div><div class="ca-split" id="ca-split" title="Glisse pour choisir la largeur · double-clic = moitié-moitié"><i></i></div><div class="ca-scroll" id="ca-scroll-annale" data-doc="annale" hidden><div class="ca-dh"><span class="ms">quiz</span>Annale<button class="ca-dmax" data-a="max" data-d="annale" title="Agrandir l’annale (cacher le cours)"><span class="ms">open_in_full</span></button></div><div class="ca-pages" id="ca-pages-annale"></div></div></div>
      <aside class="ca-panel" id="ca-panel"></aside></div>
    <div class="ca-menu" id="ca-menu" hidden></div>`;
  document.body.appendChild(el);document.body.classList.add('ca-open');
  el.addEventListener('click',vClick);
  el.addEventListener('pointerdown',vDown);el.addEventListener('pointermove',vMove);el.addEventListener('pointerup',vUp);el.addEventListener('pointercancel',()=>{if(DR&&DR.box)DR.box.remove();DR=null;});
  ['course','annale'].forEach(d=>{const S=sc(d);
    S.addEventListener('scroll',()=>{if(!V)return;V.scrollPos[d]=S.scrollTop;if((S._sl||0)!==S.scrollLeft){S._sl=S.scrollLeft;S.querySelectorAll(':scope>.ca-dh,:scope>.k228-bar').forEach(h=>{h.style.transform=S._sl?`translateX(${S._sl}px)`:'';});}   /* v228 : page plus large que le panneau : l'en-tête ne part plus avec elle */
     if(!V.lockA)S._an=1;if(S._rf)return;   /* v160 : une fois par image affichée */
      S._rf=requestAnimationFrame(()=>{S._rf=0;if(!V)return;if(S._an&&!V.lockA)anchorSave(d);S._an=0;pgInd(d);});},{passive:true});
    S.addEventListener('wheel',e=>wheelZoom(e,d),{passive:false});
    S.addEventListener('pointerenter',()=>{if(V)V.focusDoc=d;});
  });
  splitInit();
  if(window.ResizeObserver){V.ro=new ResizeObserver(()=>onResize());['course','annale'].forEach(d=>V.ro.observe(sc(d)));}
  applyLay(V.lay);
  window.addEventListener('resize',onResize);document.addEventListener('keydown',onKey);
  try{await showDoc('course');if(isSplit())await showDoc('annale',true);}catch(e){console.error(e);notify('Lecture du cours impossible : '+e.message,'err');}
  zoomChip();
  renderAll();
  const nq0=(P.qs||[]).length,v4=P.annV===4;
  if(!P.solo)annUpgrade(P).then(async ch=>{
    /* v186 : cours où des pages surlignées ont été ajoutées avant cette version : lues une fois */
    let na=0;if(P.pgMap&&P.hlAddV!==1){try{na=await hlAdd(P);P.hlAddV=1;}catch(e){console.warn('[cours-annales] surlignages des pages ajoutées',e);}}
    if(!V||V.P!==P)return;const plus=ch&&v4?P.qs.length-nq0:0;
    let nx=0;if(ch||na||!exOk(P)){nx=await hlBack(P);if(!V||V.P!==P)return;nx+=exactRun(P);ch=true;const rl=(P.relo||[]).length;if(rl){await relocate(P);if(!V||V.P!==P)return;notify('Les pages écrites dans cette annale viennent d’une autre version du cours : les questions sont replacées d’après leur texte','ok');}V.segById=new Map(P.segs.map(s=>[s.id,s]));}
    temaSetup(P);
    /* « par défaut » = les liens d'origine + les corrections automatiques des thèmes */
    if(P.temaV!==1){const D={qs:P.qs,segs:P.segs,temaR:P.temaR,secs:P.secs,links:clone(P.links0||P.links),temaTried:{}};temaFix(D);P.linksD=D.links;P.temaV=1;ch=true;}
    const n=temaFix(P);if(ch||n)saveSoon();V.qById=new Map(P.qs.map(q=>[q.id,q]));renderAll();
    if(ch&&window.kcAnnMore)window.kcAnnMore(P);
    if(na)notify(`Surlignages des pages ajoutées activés : ${na} question${na>1?'s':''} reliée${na>1?'s':''}`,'ok');
    else if(plus>0)notify(`${plus} questions ajoutées : l’annale était lue seulement jusqu’à Q999`,'ok');
    else if(nx)notify(`Pages de l’annale respectées : ${nx} question${nx>1?'s':''} remise${nx>1?'s':''} à la page écrite dans l’annale`,'ok');
    else if(n)notify(`${n} question${n>1?'s':''} remise${n>1?'s':''} dans le bon thème du cours (à vérifier)`,'ok');
    document.dispatchEvent(new CustomEvent('ca-secs'));}).catch(e=>console.warn('[cours-annales] mise à jour',e));
}
function closeViewer(silent){
  if(!V)return;
  if(window.kcAnnVue)window.kcAnnVue.drop();
  try{Object.values(V.pdf).forEach(p=>p&&p.destroy&&p.destroy());}catch(e){}
  Object.values(V.io||{}).forEach(o=>o&&o.disconnect());Object.values(V.pg||{}).forEach(g=>g.stop());
  if(V.ro)V.ro.disconnect();
  posFlush();
  const el=$('ca-viewer');if(el)el.remove();
  document.body.classList.remove('ca-open');
  window.removeEventListener('resize',onResize);document.removeEventListener('keydown',onKey);
  V=null;
  if(!silent)renderHub();
}
function onKey(e){if(!V)return;
  if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&(e.key==='z'||e.key==='Z')&&!(e.target.closest&&e.target.closest('input,textarea,[contenteditable]'))&&!document.querySelector('.k91-ed-on')){if(undoLastFix()){e.preventDefault();return;}}
  if(e.key==='Escape'){if(V.placing){V.placing=null;renderAll();}else if(!$('ca-menu').hidden)$('ca-menu').hidden=true;else closeViewer();}}
let rT=null;function onResize(){if(!V)return;if(!V.aHold)V.aHold=anchorsGet();clearTimeout(rT);rT=setTimeout(()=>{if(!V)return;const A=V.aHold;V.aHold=null;relayout(A);},120);}
/* v91 : chaque changement de taille (plein écran, disposition, zoom, séparateur) garde la même page à l'écran */
function relayout(A,docs){A=A||anchorsGet();V.lockA=true;(docs||visDocs()).forEach(d=>{layoutPages(d,true);anchorRestore(d,A[d]);});requestAnimationFrame(()=>{if(V)V.lockA=false;});}
/* Dispositions (15 nov. 2026) : single = un document + liste ; split = cours | annale + liste ; split2 = cours | annale ; focus = un document seul */
const LAYS=['single','split','split2','focus'];
function getLay(){const def=window.innerWidth>=1100?'split':'single';try{const l=localStorage.getItem('ca_layout');return LAYS.includes(l)?l:def;}catch(e){return def;}}
function isSplit(){return V&&(V.lay==='split'||V.lay==='split2');}
function sc(doc){return $('ca-scroll-'+doc);}
function visDocs(){return isSplit()?['course','annale']:[V.doc];}
function applyLay(l){
  const el=$('ca-viewer');if(!el||!V)return;
  V.lay=l;if(!V.P.solo)try{localStorage.setItem('ca_layout',l);}catch(e){}
  el.dataset.lay=l;el.dataset.dir=V.dir||'row';
  el.querySelectorAll('[data-a="lay"]').forEach(b=>b.classList.toggle('on',b.dataset.l===l));
  dirUi();
  sc('course').hidden=!isSplit()&&V.doc!=='course';
  sc('annale').hidden=!isSplit()&&V.doc!=='annale';
  if(!isSplit()&&V.max){V.max=null;el.removeAttribute('data-max');}
  splitApply();
}
async function setLay(l){
  if(!V)return;
  const A=anchorsGet();V.lockA=true;
  applyLay(l);
  if(isSplit()){await showDoc(V.doc==='annale'?'course':'annale',true);if(!V)return;}
  else await showDoc(V.doc);
  if(!V)return;
  V.lockA=true;visDocs().forEach(d=>{layoutPages(d,true);anchorRestore(d,A[d]||V.anchor[d]);});drawOverlays();
  requestAnimationFrame(()=>{if(V)V.lockA=false;});
}
async function getPdf(doc){
  if(V.pdf[doc])return V.pdf[doc];
  const buf=doc==='course'?V.P.course:V.P.annale;
  const pdf=await pdfjsLib.getDocument(pOpen({data:copyBuf(buf)})).promise;
  if(!V)return null;V.pdf[doc]=pdf;
  if(!V.dims[doc]){
    if(doc==='course')V.dims[doc]=V.P.pages.map(p=>({w:p.w,h:p.h}));
    else{const d=[];for(let i=1;i<=pdf.numPages;i++){const vp=(await pdf.getPage(i)).getViewport({scale:1});d.push({w:vp.width,h:vp.height});}V.dims[doc]=d;}
  }
  return pdf;
}
async function showDoc(doc,keepCur){
  if(!V)return;
  if(!keepCur)V.doc=doc;
  document.querySelectorAll('#ca-viewer .ca-seg-doc button').forEach(b=>b.classList.toggle('on',b.dataset.d===V.doc));
  sc('course').hidden=!isSplit()&&V.doc!=='course';sc('annale').hidden=!isSplit()&&V.doc!=='annale';
  await getPdf(doc);if(!V)return;
  const box=$('ca-pages-'+doc);
  if(!box.childElementCount){
    box.innerHTML=V.dims[doc].map((d,i)=>`<div class="ca-page" data-doc="${doc}" data-p="${i+1}"><canvas></canvas><div class="k91-tr"></div><div class="ca-ov"></div><div class="ca-ov2"></div><div class="k91-ed"></div><span class="ca-pn">${i+1}</span></div>`).join('');
    pgr(doc);
    if(!V.io[doc])V.io[doc]=new IntersectionObserver(onIO,{root:sc(doc),rootMargin:'900px 0px'});
    box.querySelectorAll('.ca-page').forEach(p=>V.io[doc].observe(p));
  }
  const A=V.anchor[doc];
  layoutPages(doc,false);
  drawOverlays();
  if(A&&A.p)anchorRestore(doc,A);else sc(doc).scrollTop=V.scrollPos[doc]||0;
  if(window.kcAnnVue)window.kcAnnVue.sync();
}
function pageWidth(doc){const s=sc(doc);const avail=Math.max(220,(s&&s.clientWidth?s.clientWidth:800)-28);return Math.round(Math.min(avail,isSplit()?1400:960)*(doc==='annale'&&window.kcAnnVue?window.kcAnnVue.pdfZoom(V.zoomD[doc]||1):V.zoomD[doc]||1));}
function layoutPages(doc,rerender){
  const W=pageWidth(doc);
  document.querySelectorAll(`#ca-pages-${doc} .ca-page`).forEach(el=>{
    const d=V.dims[doc][+el.dataset.p-1];el.style.width=W+'px';el.style.height=Math.round(W*d.h/d.w)+'px';
    if(rerender&&el.dataset.r)el.dataset.r='';
  });
  /* v231 : après un dézoom, l'en-tête décalé retenait le défilement de côté : la page restait coupée à gauche */
  const S=sc(doc);if(S&&S.scrollLeft){const mx=Math.max(0,W+28-S.clientWidth);if(S.scrollLeft>mx+1){S.querySelectorAll(':scope>.ca-dh,:scope>.k228-bar').forEach(h=>{h.style.transform=mx?`translateX(${mx}px)`:'';});S.scrollLeft=S._sl=mx;}}
  if(rerender)poke(doc);
}
/* v160 : une page à la fois, la plus proche d'abord, aperçus pendant un défilement rapide (kc-smooth.js) ; 14 pages gardées par document */
function pgr(doc){
  V.pg=V.pg||{};if(V.pg[doc])return V.pg[doc];const v=V,box=$('ca-pages-'+doc),L=[...box.querySelectorAll('.ca-page')],buf=doc==='course'?v.P.course:v.P.annale;
  return V.pg[doc]=window.kcSm.pager({sc:()=>V===v?sc(doc):null,pages:()=>L,no:el=>+el.dataset.p,done:el=>!!el.dataset.r&&!el._task,render:renderPage,release:releasePage,keep:14,bars:doc==='course',
    doc:()=>({pdf:v.pdf[doc],key:'ca|'+v.P.id+'|'+doc+'|'+(buf&&buf.byteLength)+'|'+L.length}),put:(el,u)=>{if(u){el.style.backgroundImage=`url(${u})`;el.style.backgroundSize='100% 100%';}}});
}
const poke=doc=>{if(V&&V.pg&&V.pg[doc])V.pg[doc].poke();};
function onIO(entries){entries.forEach(en=>{const el=en.target;el._vis=en.isIntersecting;const g=V&&V.pg&&V.pg[el.dataset.doc];if(g)g.see(el,en.isIntersecting);});}
function prime(doc,p){const g=V&&V.pg&&V.pg[doc];if(!g)return;[p-1,p+1,p].forEach(n=>{const el=document.querySelector(`#ca-pages-${doc} .ca-page[data-p="${n}"]`);if(el&&!el.dataset.r)g.now(el);});}
async function renderPage(el){
  if(!V)return;
  const doc=el.dataset.doc,p=+el.dataset.p,pdf=await getPdf(doc);if(!pdf||!V)return;
  const hidH=!!el.closest('.k96-hlhid'),key=String(Math.round(el.clientWidth))+(doc==='course'&&V.P.showOrig?'o':'')+(hidH?'h':'')+(doc==='course'&&window.kcBarsHid&&window.kcBarsHid()?'b':'');   /* v209 : « cachés » = redessinée sans aucun surlignage du PDF */
  if(el.dataset.r===key)return;el.dataset.r=key;
  if(el._task){const t0=el._task;el._task=null;try{t0.cancel();}catch(e){}}
  const page=await pdf.getPage(p),d=V.dims[doc][p-1],dpr=Math.min(2,window.devicePixelRatio||1);
  const vp=page.getViewport({scale:el.clientWidth/d.w*dpr});
  const cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
  const AM=pdfjsLib.AnnotationMode||{};
  const showAnn=doc==='annale'||V.P.showOrig;
  const AN=window.kcAnn?await window.kcAnn.prep(pdf,page,doc==='course'&&showAnn&&!hidH,hidH&&showAnn):null;if(el.dataset.r!==key)return;   /* v140 : surlignages du PDF sur un calque, découpés sous les miens */
  /* v93 : un rendu remplacé par un plus récent ne remet plus la page à « pas dessinée » (avant : r='' alors que la page était bien dessinée) */
  let task=null;
  try{
    task=page.render({canvasContext:cv.getContext('2d'),viewport:vp,annotationMode:AN?AN.mode:showAnn?(AM.ENABLE!=null?AM.ENABLE:1):(AM.DISABLE!=null?AM.DISABLE:0)});
    el._task=task;window.kcSm.pace(task,sc(doc));
    await task.promise;
    if(el._task!==task)return;
    if(doc==='course'&&window.kcBars)window.kcBars(cv,pdf,p);   /* v228 : barres de couleur du bord */
    const old=el.querySelector('canvas:not(.k91-bdc)');if(old)old.replaceWith(cv);
    if(window.kcAnn)window.kcAnn.paint(el,AN);
    el.dispatchEvent(new CustomEvent('ca-rendered',{bubbles:true}));
  }catch(e){if(!e||e.name!=='RenderingCancelledException')console.warn('[cours-annales] rendu',e);if(!task||el._task===task){el.dataset.r='';el._task=null;}return;}
  el._task=null;
}
window._caReBars=()=>{if(V)document.querySelectorAll('#ca-pages-course .ca-page').forEach(el=>{if(el.dataset.r)renderPage(el);});};
window._caReAnn=()=>{if(V)document.querySelectorAll('#ca-viewer .ca-page').forEach(el=>{if(el.dataset.r)renderPage(el);});};
function releasePage(el){
  if(!el.dataset.r)return;
  if(el._task){try{el._task.cancel();}catch(e){}el._task=null;}
  const c=el.querySelector('canvas');if(c){c.width=0;c.height=0;}
  el.dataset.r='';const l=el.querySelector('.k142-sol');if(l)l.remove();
  const pdf=V&&V.pdf[el.dataset.doc];if(pdf)pdf.getPage(+el.dataset.p).then(g=>{if(!el.dataset.r)g.cleanup();}).catch(()=>{});
}
/* Couleurs sur le cours, zones cliquables sur l'annale */
/* v172 : lite (clic) = seules les pages dont le calque change sont réécrites. Avant : les ~525 pages (cours + annale) étaient réécrites à chaque clic,
   puis chaque surlignage de chaque page relu (sgSync, kcFitQz, kcHlCut) → site figé ~2 s sur une annale de 1400 questions. */
function ovPut(ov,h,lite){if(!ov)return false;if(lite&&ov._h===h&&ov.firstChild===ov._f0)return false;ov.innerHTML=h;ov._h=h;ov._f0=ov.firstChild;return true;}
function drawOverlays(lite){
  if(!V)return;
  const P=V.P,cnt=counts(P),selSeg=V.sel&&V.sel.type==='seg'?V.sel.id:null,selQ=V.sel&&V.sel.type==='q'?V.sel.id:null;
  const selSegs=selSeg?(V.sel.ids||[selSeg]):[];
  const selQSegs=selQ&&linkOf(P,selQ)?linkOf(P,selQ).segs:[];
  /* v91 : toutes les questions du passage cliqué sont colorées dans l'annale (avant : une seule) */
  const selQs=new Set(selQ?[selQ]:selSegs.flatMap(sid=>qsOfSeg(P,sid).map(q=>q.id)));
  const curQ=selQ||V.selCur||null;
  if($('ca-pages-course').childElementCount){
    const byP={};P.segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});
    document.querySelectorAll('#ca-pages-course .ca-page').forEach(el=>{
      const segs=byP[+el.dataset.p]||[];let h='',x='';
      el.classList.toggle('drawing',!!V.placing);
      for(const s of segs){
        const c=cnt.get(s.id);
        if(!c&&!V.placing)continue;
        if((s.pg||s.wide)&&!V.placing&&!(selQ&&selQSegs.includes(s.id)))continue;   /* v228 : « toute la page » n'est plus dessinée (pastille sur le bord gauche) ; la question ouvre toujours la bonne page */
        const cls=(c?`ca-mk ca-c${lvl(c.n)}${c.sure?'':' unsure'}`:'ca-mk ca-hit')+(s.user?' user':'');
        const isSel=selSegs.includes(s.id)||selQSegs.includes(s.id),on=isSel?' sel':'';
        h+=(c&&!V.placing?segShown(P,s):s.r).map(R=>`<div class="${cls}${on}" data-s="${s.id}" style="left:${(R[0]*100).toFixed(2)}%;top:${(R[1]*100).toFixed(2)}%;width:${((R[2]-R[0])*100).toFixed(2)}%;height:${((R[3]-R[1])*100).toFixed(2)}%"></div>`).join('');
        /* petite croix pour retirer le surlignage sélectionné (16 nov. 2026) */
        if(isSel&&c&&!V.placing){
          const R=s.r.reduce((m,r)=>r[1]<m[1]||(r[1]===m[1]&&r[2]>m[2])?r:m,s.r[0]);
          const tip=selQ?'Pas ici : retirer ce passage de la question':'Retirer ce surlignage';
          if(s.id!==(selQ?selQSegs[0]:selSeg)&&!selQ)continue;
          x+=`<button class="ca-mkx" data-a="${selQ?'unlink':'rmSeg'}" data-s="${s.id}"${selQ?` data-q="${selQ}"`:''} title="${tip}" style="left:${(Math.max(.16,Math.min(R[2],.985))*100).toFixed(2)}%;top:${((R[1]<.045?Math.min(.97,R[3]+.004):R[1])*100).toFixed(2)}%"${R[1]<.045?' data-below="1"':''}><span class="ms">link_off</span><em>${selQ?'Pas ici':'Retirer'}</em></button>`;
        }
      }
      if(ovPut(el.querySelector('.ca-ov'),h,lite)&&window.kcHlCut)window.kcHlCut(el);
      ovPut(el.querySelector('.ca-ov2'),x,lite);
    });
  }
  if($('ca-pages-annale').childElementCount){
    const byP={},gone=new Set((P.qdel||[]).map(x=>x.q));   /* v166 : questions supprimées par l'utilisateur (kc-annq.js) */
    [...P.qs,...gone].forEach(q=>{
      const l=linkOf(P,q.id),pg=l?[...new Set(l.segs.map(s=>V.segById.get(s)&&V.segById.get(s).p))].filter(Boolean):[];if(l&&l.src!=='page')pg.sort((a,b)=>a-b);
      const tag=l?`p. ${pg.join(', ')}${l.offTema&&!l.ok?' · autre thème ?':''}`:'pas dans le cours',uns=isUnsure(l),fix=!!(l&&l.moved);
      const add=(p,y0,y1,first)=>{(byP[p]=byP[p]||[]).push({q,del:gone.has(q),y0:Math.max(.006,y0),y1:Math.min(.985,y1),tag,l,uns,fix,first});};
      /* du filet au-dessus du numéro jusqu'à la dernière ligne (« Cours : p. … », notes) */
      const pL=q.pageLast||q.pageEnd||q.page,yL=Math.max(q.yLast||0,q.yEnd||0,q.y+.03)+.012;
      const y0=q.y-.034;
      if(pL===q.page)add(q.page,y0,yL,true);
      else{add(q.page,y0,.965,true);for(let k=q.page+1;k<pL;k++)add(k,.035,.965,false);add(pL,.035,yL,false);}
    });
    document.querySelectorAll('#ca-pages-annale .ca-page').forEach(el=>{
      const zs=(byP[+el.dataset.p]||[]).sort((a,b)=>a.y0-b.y0),AQ=window.kcAnnQ;
      /* v227 : la barre à gauche a la couleur du passage du cours : 1 question jaune, 2 orange, 3 ou plus rouge */
      zs.forEach(z=>{z.nq=z.l?Math.max(1,...z.l.segs.map(s=>(cnt.get(s)||{n:0}).n)):0;});
      zs.forEach((z,i)=>{const n=zs[i+1];if(n&&z.y1>n.y0-.004)z.y1=Math.max(z.y0+.02,n.y0-.004);});
      const ch=ovPut(el.querySelector('.ca-ov'),zs.map(z=>z.del?`<div class="ca-qz del" data-q="${z.q.id}" style="top:${(z.y0*100).toFixed(2)}%;height:${((z.y1-z.y0)*100).toFixed(2)}%"><span class="ca-qdl">${z.first?`Question supprimée <button type="button" data-aq="back" data-q="${z.q.id}">Remettre</button>`:''}</span></div>`:`<div class="ca-qz${z.l?' linked k227-n'+lvl(z.nq):''}${z.uns?' unsure':''}" data-q="${z.q.id}" style="top:${(z.y0*100).toFixed(2)}%;height:${((z.y1-z.y0)*100).toFixed(2)}%">${z.first?`<span class="k167-f">${AQ?AQ.bar(z.q):''}<span class="ca-qtag${z.l?' ca-c'+lvl(z.nq):''}${z.uns?' warn':''}" title="${z.l?(z.fix?'Placée automatiquement dans le bon thème du cours — à vérifier':z.uns?'À vérifier':'Page du cours où se trouve la réponse : '+esc(z.tag)+(z.nq>1?' · '+z.nq+' questions sur ce passage':' · une seule question sur ce passage')):'Pas trouvée dans ce cours'}">${esc(z.l?z.tag:'hors cours')}${z.l&&(z.fix||z.uns)?' ?':''}</span></span>`:''}</div>`).join(''),lite);
      /* v232 : question choisie = une classe posée sur le cadre déjà là. Avant : toute la page de cadres était refaite à chaque clic → la petite barre de couleur disparaissait puis revenait par à-coups */
      el.querySelectorAll('.ca-ov .ca-qz[data-q]').forEach(z=>{const s=selQs.has(z.dataset.q)&&!z.classList.contains('del'),c=s&&selQs.size>1&&z.dataset.q===curQ;if(z.classList.contains('sel')!==s)z.classList.toggle('sel',s);if(z.classList.contains('cur')!==c)z.classList.toggle('cur',c);});
      if(ch&&window.kcFitQz)window.kcFitQz(el);   /* v92 : le cadre ne coupe plus la ligne « Cours : p. … » */
    });
    if(window.kcAnnQ)window.kcAnnQ.paint();
  }
}
/* v134 : « page 12 / 266 » dans l'en-tête (le document qu'on fait défiler), clic = aller à une page */
function pgCount(d){return d==='course'?((V.P.pages||[]).length||$('ca-pages-course').children.length):$('ca-pages-annale').children.length;}
function pgInd(d){
  if(!V)return;const b=$('ca-pgi');if(!b)return;
  if(d)V.pgDoc=d;if(window.kcDispo&&window.kcDispo.page())return;
  let doc=V.pgDoc||V.doc;if(!isSplit()&&doc!==V.doc)doc=V.doc;
  const vis=d=>{const x=sc(d);return !!(x&&!x.hidden&&x.clientWidth);};
  if(!vis(doc))doc=vis(V.doc)?V.doc:(doc==='course'?'annale':'course');
  const a=anchorAt(doc,(sc(doc)||{}).clientHeight*.4||A_Y),n=pgCount(doc);if(!n){b.hidden=true;return;}
  const p=a&&a.p?a.p:1,two=!V.P.solo&&isSplit();
  const t=two?`${doc==='course'?'Cours':'Annale'} p. ${p} / ${n}`:`Page ${p} / ${n}`;
  if(b.textContent!==t)b.textContent=t;b.hidden=false;b.dataset.d=doc;
}
async function goPagePrompt(d){
  const doc=d||($('ca-pgi')&&$('ca-pgi').dataset.d)||V.doc,n=pgCount(doc);
  const v=await kcPrompt(`Aller à quelle page ? (1 à ${n})`,'',{ok:'Aller',icon:'menu_book'});
  const p=parseInt(v,10);if(!V||!p)return;const q=Math.max(1,Math.min(n,p));
  if(doc==='annale'){if(V.doc!=='annale'&&!isSplit())await showDoc('annale');const el=document.querySelector(`#ca-pages-annale .ca-page[data-p="${q}"]`),S=sc('annale');if(el){prime('annale',q);S.scrollTo({top:Math.max(0,pTop(el,S)-10),behavior:'auto'});}}
  else{const el=document.querySelector(`#ca-pages-course .ca-page[data-p="${q}"]`),S=sc('course');if(V.doc!=='course'&&!isSplit())await showDoc('course');if(el){prime('course',q);S.scrollTo({top:Math.max(0,pTop(el,S)-10),behavior:'auto'});}}
  setTimeout(()=>pgInd(doc),80);
}
function renderAll(){
  if(!V)return;
  setTimeout(()=>pgInd(),0);
  const st=stats(V.P);
  if(V.P.solo){const n=(V.P.pages||[]).length;$('ca-sub').textContent=`${n} page${n>1?'s':''}`;}
  else $('ca-sub').textContent=`${st.inC} question${st.inC>1?'s':''} sur ${V.P.qs.length} dans ce cours${st.uns?` · ${st.uns} à vérifier`:''}`;
  const bn=$('ca-banner');
  if(V.placing){const q=V.qById.get(V.placing);bn.hidden=false;bn.className='ca-banner place';bn.innerHTML=`<span class="ms">ads_click</span><span>Clique sur le passage du cours qui répond à : <b>${esc((q&&q.text||'').slice(0,110))}</b><br><small>… ou <b>trace un cadre</b> à la souris où tu veux (une image, un schéma, un morceau de texte).</small></span><button class="btn btn-g btn-sm" data-a="cancelPlace">Annuler</button>`;}
  else if(st.pend){bn.hidden=false;bn.className='ca-banner';bn.innerHTML=`<span class="ms">hourglass_bottom</span><span><b>${st.pend} question${st.pend>1?'s':''}</b> pas encore cherchée${st.pend>1?'s':''} ${V.P.method==='relais'||V.P.method==='pdfs'?`(en attente de la réponse de l’IA).</span><button class="btn btn-p btn-sm" data-a="pend" data-m="${V.P.method}">${V.P.method==='pdfs'?'Coller la suite de la réponse':'Coller la réponse de l’IA'}</button>`:'(limite de Gemini).</span><button class="btn btn-g btn-sm" data-a="pend" data-m="gemini">Continuer avec Gemini</button>'}<button class="btn btn-g btn-sm" data-a="pend" data-m="local">Finir avec l’IA gratuite</button>`;}
  else bn.hidden=true;
  drawOverlays(true);renderPanel();if(window.kcAnnVue)window.kcAnnVue.sync();if(window.kcRep)window.kcRep.paint();
}
function explainQ(qid,el){
  const P=V&&V.P,q=P&&P.qs.find(x=>x.id===qid);if(!q||typeof window.kcExplain!=='function')return;
  const L='ABCDEFGH',l=linkOf(P,q.id),cut=l?l.segs.map(s=>V.segById.get(s)).filter(Boolean).map(s=>`(p. ${s.p}) ${s.t||''}`).join('\n').slice(0,2400):'';
  const term=q.text+'\n'+(q.free?`Réponse : ${q.answers[0]||''}`:q.answers.map((a,k)=>`${L[k]}. ${a}${k===q.correct?'  ✓':''}`).join('\n'));
  const b=el.getBoundingClientRect();
  window.kcExplain({mode:'q',term,show:q.text,label:q.label||(q.num?'Q'+q.num:''),ctx:cut,course:P.name,near:1,rect:{left:b.left,right:b.right,top:b.top,bottom:b.bottom}});
}
function qMeta(q){const m=q.dup&&V&&V.qById.get(q.dup);return `${esc(q.exam||'Annale')}${q.label?` · ${esc(q.label)}`:q.num?` · Q${q.num}`:''}${q.dup?` · <span title="Même question que ${m?esc((m.exam||'')+' Q'+(m.num||'')):'une autre'} : comptée une seule fois">doublon</span>`:''}`;}
function qCard(q,opts){
  const P=V.P,l=linkOf(P,q.id),L='ABCDEFGH',uns=isUnsure(l);
  const pages=l?[...new Set(l.segs.map(s=>V.segById.get(s)&&V.segById.get(s).p).filter(Boolean))]:[];
  const sec=secOf(P,q),R=sec&&P.temaR&&P.temaR[sec.i],chg=qChanged(P,q.id),tx=window.kcAnnQ?window.kcAnnQ.shown(q):q;
  return `<div class="ca-qc${uns?' unsure':''}${opts&&opts.cur?' cur':''}" data-q="${q.id}">
    <div class="ca-qm"><span>${qMeta(q)}</span>${l?`<span class="ca-pill${uns?' warn':''}">${uns?'à vérifier':'p. '+pages.join(', ')}</span>`:'<span class="ca-pill off">pas dans le cours</span>'}</div>
    <div class="ca-qt">${esc(tx.text)}</div>
    ${!l&&q.aiHint?`<div class="ca-hint"><span class="ms" style="font-size:16px;vertical-align:-3px">lightbulb</span> ${q.aiHint.t?`L’IA indique la page <b>${q.aiHint.p}</b> : « ${esc(q.aiHint.t.slice(0,180))} ». Je n’ai pas retrouvé ce texte dans le PDF : clique sur « Placer à la main ».`:`L’annale indique la page <b>${q.aiHint.p}</b> du cours, sans passage surligné : clique sur « Placer à la main » si tu le trouves.`}</div>`:''}
    ${sec?`<div class="ca-sec"><span class="ms">bookmark</span><span>${esc(secShort(sec))}${R?` · cours p. ${R.a}–${R.b}`:''}</span><button class="ca-secb" data-a="setSec" data-q="${q.id}" title="Ce n’est pas le bon thème ? Choisis-en un autre">Changer</button></div>`:''}
    ${l&&l.doubt&&!l.ok?`<div class="ca-hint ca-moved"><span class="ms" style="font-size:16px;vertical-align:-3px">help</span> L’annale indique la page <b>${pages[0]}</b>, mais cette page ne parle pas des mêmes mots. La page <b>${l.doubt}</b> en parle : <button class="ca-secb" data-a="goPg" data-p="${l.doubt}">voir la p. ${l.doubt}</button></div>`:''}
    ${l&&l.offTema&&!l.ok?`<div class="ca-hint ca-moved"><span class="ms" style="font-size:16px;vertical-align:-3px">help</span> L’annale range cette question dans le ${esc(sec?secShort(sec):'thème indiqué')}${R?` (cours p. ${R.a}–${R.b})`:''}, mais le passage trouvé est p. ${esc((l.offTema.from||[]).join(', '))}. Si c’est juste : « C’est juste ». Sinon : « Changer » de thème ou « Placer à la main ».</div>`:''}
    ${l&&l.moved?`<div class="ca-hint ca-moved"><span class="ms" style="font-size:16px;vertical-align:-3px">auto_fix_high</span> Le PDF la plaçait p. ${esc((l.moved.from||[]).join(', '))}, hors du ${esc(sec?secShort(sec):'thème')} : je l’ai remise dans le bon thème. Vérifie, puis « C’est juste ».</div>`:''}
    ${q.free?`<div class="ca-free"><b>Réponse</b><span>${esc(tx.answers[0]||'')}</span></div>`:`<ol class="ca-ans">${tx.answers.map((a,k)=>`<li class="${k===q.correct?'ok':''}"><b>${L[k]}</b><span>${esc(a)}</span>${k===q.correct?'<span class="ms">check</span>':''}</li>`).join('')}</ol>`}
    ${window.kcAnnQ?window.kcAnnQ.card(q):''}
    <div class="ca-qa">
      ${l&&pages.length>1?pages.map(p=>`<button class="btn btn-g btn-sm" data-a="goSeg" data-s="${l.segs.find(x=>(V.segById.get(x)||{}).p===p)}"><span class="ms">menu_book</span>p. ${p}</button>`).join(''):l&&opts&&opts.go?`<button class="btn btn-g btn-sm" data-a="goq" data-q="${q.id}"><span class="ms">menu_book</span>Voir dans le cours</button>`:''}
      <button class="btn btn-g btn-sm" data-a="toAnnale" data-q="${q.id}"><span class="ms">quiz</span>Voir dans l’annale</button>
      ${uns?`<button class="btn btn-g btn-sm" data-a="ok" data-q="${q.id}"><span class="ms">check</span>C’est juste</button>`:''}
      <button class="btn btn-g btn-sm" data-a="place" data-q="${q.id}"><span class="ms">ads_click</span>${l?'Ajouter un passage':'Placer à la main'}</button>
      ${l&&opts&&opts.seg?`<button class="btn btn-g btn-sm ca-danger" data-a="unlink" data-q="${q.id}" data-s="${opts.seg}"><span class="ms">link_off</span>Pas ici</button>`:''}
      ${l&&!(opts&&opts.seg)?`<button class="btn btn-g btn-sm ca-danger" data-a="unlinkAll" data-q="${q.id}"><span class="ms">link_off</span>Retirer</button>`:''}
      ${chg?`<button class="btn btn-g btn-sm" data-a="restoreQ" data-q="${q.id}"><span class="ms">undo</span>Remettre comme au départ</button>`:''}
    </div></div>`;
}
function renderPanel(){
  if(!V)return;
  const P=V.P,pn=$('ca-panel');
  if(V.sel&&V.sel.type==='seg'){
    const s=V.segById.get(V.sel.id),qs=[...new Map((V.sel.ids||[V.sel.id]).flatMap(sid=>qsOfSeg(P,sid)).map(q=>[q.id,q])).values()].sort(qOrder);
    pn.innerHTML=`<div class="ca-ph"><button class="ca-ib" data-a="back" title="Toutes les questions"><span class="ms">arrow_back</span></button><div><b>${qs.length?`Tombé ${nDistinct(qs)} fois`:'Passage'}</b><small>page ${s?s.p:'?'}</small></div></div>
      <blockquote class="ca-quote ca-c${lvl(nDistinct(qs)||1)}">${s&&s.user?'<span class="ms" style="font-size:16px;vertical-align:-3px;margin-right:4px">crop_free</span>':''}${esc(s?noPua(s.t):'')}</blockquote>
      ${qs.length?`<div class="ca-segbar"><button class="btn btn-g btn-sm ca-danger" data-a="rmSeg" data-s="${V.sel.id}"><span class="ms">ink_eraser</span>Retirer ce surlignage</button></div>`:''}
      <div class="ca-list">${qs.map(q=>qCard(q,{seg:(V.sel.ids||[V.sel.id]).find(sid=>{const l=linkOf(P,q.id);return l&&l.segs.includes(sid);})||V.sel.id,cur:q.id===V.selCur})).join('')||'<p class="ca-empty">Aucune question reliée à ce passage.</p>'}</div>`;
    return;
  }
  if(V.sel&&V.sel.type==='q'){
    const q=V.qById.get(V.sel.id);
    pn.innerHTML=`<div class="ca-ph"><button class="ca-ib" data-a="back" title="Toutes les questions"><span class="ms">arrow_back</span></button><div><b>Question</b><small>${q?qMeta(q):''}</small></div></div><div class="ca-list">${q?qCard(q,{go:true}):''}</div>`;
    return;
  }
  const st=stats(P);
  const pend=new Set(P.pending||[]);
  const chg=new Set(changedQs(P)),AQ=window.kcAnnQ,nF=AQ?P.qs.filter(AQ.isFav).length:0,nD=(P.qdel||[]).length;   /* v166 : favoris, supprimées */
  if(V.filter==='fav'&&!nF||V.filter==='del'&&!nD)V.filter='in';
  let list=P.qs.filter(q=>{const l=linkOf(P,q.id);return V.filter==='in'?!!l:V.filter==='uns'?isUnsure(l):V.filter==='rm'?chg.has(q.id):V.filter==='fav'?AQ.isFav(q):(!l&&!pend.has(q.id));});
  if(V.sort==='cours')list=list.slice().sort((a,b)=>coursePos(a)-coursePos(b));
  const chip=(f,lab,n)=>`<button class="ca-chip${V.filter===f?' on':''}" data-a="filter" data-f="${f}">${lab} <b>${n}</b></button>`;
  pn.innerHTML=`<div class="ca-ph"><div><b>Questions de l’annale</b><small>clique pour aller au passage</small></div></div>
    <div class="ca-chips">${chip('in','Dans ce cours',st.inC)}${chip('uns','À vérifier',st.uns)}${chip('none','Pas trouvées',st.none)}${nF?chip('fav','Favoris',nF):''}${chg.size?chip('rm','Corrigées par toi',chg.size):''}${nD?chip('del','Supprimées',nD):''}</div>
    <div class="ca-sortb"><span>Ordre :</span><button class="${V.sort!=='cours'?'on':''}" data-a="sort" data-s="annale">de l’annale</button><button class="${V.sort==='cours'?'on':''}" data-a="sort" data-s="cours">du cours</button></div>
    ${V.filter==='rm'?`<p class="ca-hint">Les questions dont tu as changé le passage. « Remettre » = comme au départ.${chg.size?' <button class="btn btn-g btn-sm" data-a="resetAll"><span class="ms">restart_alt</span>Tout remettre par défaut</button>':''}</p>`:''}
    ${V.filter==='none'&&list.length?'<p class="ca-hint">Souvent normal : l’annale couvre plusieurs cours. Si une question est bien dans ce cours, clique dessus puis « Placer à la main ».</p>':''}
    ${V.filter==='uns'&&list.length?'<p class="ca-hint">L’IA n’est pas sûre de ces passages : vérifie-les, puis « C’est juste » ou « Retirer ».</p>':''}
    <div class="ca-list">${V.filter==='del'?P.qdel.map(AQ.gone).join(''):list.map(q=>{const l=linkOf(P,q.id),uns=isUnsure(l),pages=l?[...new Set(l.segs.map(s=>V.segById.get(s)&&V.segById.get(s).p).filter(Boolean))]:[];
      return `<div class="ca-qiw"><button class="ca-qi${uns?' unsure':''}" data-a="openq" data-q="${q.id}"><span class="ca-qm"><span>${AQ&&AQ.isFav(q)?'<span class="ms k166-st" title="Favori">star</span>':''}${qMeta(q)}</span>${l?`<span class="ca-pill${uns?' warn':''}">${uns?'à vérifier':'p. '+pages.join(', ')}</span>`:''}</span><span class="ca-qt2">${esc(q.text)}</span></button>${V.filter==='rm'?`<button class="ca-rest" data-a="restoreQ" data-q="${q.id}" title="Remettre comme au départ"><span class="ms">undo</span>Remettre</button>`:''}</div>`;}).join('')||'<p class="ca-empty">Rien ici.</p>'}</div>`;
}
function openSheet(on){const v=$('ca-viewer');if(v)v.classList.toggle('sheet',on!==false);}
async function goToPage(p){
  if(V.doc!=='course'&&!isSplit())await showDoc('course');
  const el=document.querySelector(`#ca-pages-course .ca-page[data-p="${p}"]`),S=sc('course');if(!el)return;
  prime('course',p);S.scrollTo({top:Math.max(0,pTop(el,S)-60),behavior:'auto'});
}
async function goToSeg(sid,flash){
  const s=V.segById.get(sid);if(!s)return;
  if(V.doc!=='course'&&!isSplit())await showDoc('course');
  const el=document.querySelector(`#ca-pages-course .ca-page[data-p="${s.p}"]`),S=sc('course');if(!el)return;
  prime('course',s.p);
  glide(S,()=>pTop(el,S)+s.r[0][1]*el.clientHeight-S.clientHeight*.28);
  if(flash&&!(V._fl&&V._fl[0]===sid&&performance.now()-V._fl[1]<1700)){V._fl=[sid,performance.now()];clearTimeout(V._ft);V._ft=setTimeout(()=>document.querySelectorAll(`#ca-pages-course .ca-mk[data-s="${sid}"]`).forEach(m=>{m.classList.remove('flash');void m.offsetWidth;m.classList.add('flash');}),450);}   /* v231 : re-cliquer ne relance pas l'animation */
}
async function goToAt(p,y){
  if(V.doc!=='course'&&!isSplit())await showDoc('course');
  const el=document.querySelector(`#ca-pages-course .ca-page[data-p="${p}"]`),S=sc('course');if(!el)return;
  prime('course',p);glide(S,()=>pTop(el,S)+y*el.clientHeight-S.clientHeight*.28);
}
/* v229 : défilement doux (kc-anim.js) */
function glide(S,want,pad){if(window.kcGlide)window.kcGlide(S,want,{pad:pad||0});else S.scrollTo({top:Math.max(0,want()),behavior:'smooth'});}
/* v229 : la question au milieu de la partie visible du PDF de l'annale (sous l'en-tête et la barre) ; trop haute pour tenir : son titre en haut */
/* v235 : hauteur du clic dans le cours (V._lv) → la question se met EXACTEMENT à la même hauteur, entière ; sans clic dans le cours : au milieu, comme avant */
function midQ(qid,now){
  const lv=V._lv,PG=$('ca-pages-annale'),q=V.qById.get(qid),S=sc('annale'),el=q&&document.querySelector(`#ca-pages-annale .ca-page[data-p="${q.page}"]`);if(!el||!S||S.hidden)return false;prime('annale',q.page);
  const zq=()=>el.querySelector(`.ca-qz[data-q="${qid}"]`),hd=[...S.querySelectorAll(':scope>.ca-dh,:scope>.k228-bar')].reduce((n,e)=>n+e.offsetHeight,0),
    lvOk=lv!=null&&lv>S.getBoundingClientRect().top&&lv<S.getBoundingClientRect().bottom,
    y=()=>{const z=zq(),h=z?z.offsetHeight:0,t=pTop(el,S)+(z?z.offsetTop:q.y*el.clientHeight);if(!lvOk)return t-hd-Math.max(10,(S.clientHeight-hd-h)/2);
      return Math.min(t-hd-10,Math.max(t+h-S.clientHeight+14,t+(z&&z._fs||.0109)*el.clientHeight*1.5-(lv-S.getBoundingClientRect().top)));};
  /* v230 : le cadre se recale sur la case quand le texte de la page est lu ; on l'attend un instant, sinon la question bougerait une 2e fois */
  const n=V._mid=(V._mid||0)+1,t0=performance.now(),go=()=>{if(!V||V._mid!==n)return;const z=zq();if(!now&&z&&!z.classList.contains('k93-fit')&&performance.now()-t0<220&&!document.hidden){setTimeout(go,25);return;}
    /* première ou dernière question du PDF : la place qui manque est ajoutée au-dessus ou en dessous */
    const p0=parseFloat(PG.style.marginTop)||0,t=y(),up=lvOk?Math.max(0,Math.ceil(p0-t)):0,dn=lvOk?Math.max(0,Math.ceil(t-(S.scrollHeight-(parseFloat(PG.style.marginBottom)||0)-S.clientHeight))):0;
    PG.style.marginTop=up?up+'px':'';PG.style.marginBottom=dn?dn+'px':'';if(now)S.scrollTop=y();else glide(S,y,up-p0);};
  go();return true;
}
async function goToQ(qid,keep){
  const q=V.qById.get(qid);if(!q)return;
  if(V.doc!=='annale'&&!isSplit())await showDoc('annale');
  if(!keep)V.sel={type:'q',id:qid};else V.selCur=qid;
  renderAll();
  if(!midQ(qid))return;
  /* v93 : toutes les questions du même passage du cours clignotent (avant : une seule) */
  const ids=keep&&V.sel&&V.sel.type==='seg'?[...new Set((V.sel.ids||[V.sel.id]).flatMap(sid=>qsOfSeg(V.P,sid).map(x=>x.id)))]:sibQs(qid);
  flashQs(ids.length?ids:[qid]);
}
/* questions qui partagent un passage du cours avec celle-ci (elle comprise) */
function sibQs(qid){const l=linkOf(V.P,qid),s=new Set([qid]);if(l)(l.segs||[]).forEach(sid=>qsOfSeg(V.P,sid).forEach(q=>s.add(q.id)));return [...s];}
/* v230 : la question se décale un peu vers le cours, puis revient (kc-questions-annale.js, nudge). Avant : elle clignotait deux fois. */
function flashQs(ids,ms){setTimeout(()=>{if(window.kcAnnVue&&window.kcAnnVue.nudge)window.kcAnnVue.nudge(ids);},ms==null?260:ms);}
/* Tracer un cadre libre (image, schéma…) en mode « Ajouter un passage » — 16 nov. 2026 */
let DR=null;
function vDown(e){
  if(!V||!V.placing||e.button!==0)return;
  const pg=e.target.closest('#ca-pages-course .ca-page');if(!pg||e.target.closest('.ca-mkx'))return;
  const b=pg.getBoundingClientRect();
  DR={pg,b,x0:(e.clientX-b.left)/b.width,y0:(e.clientY-b.top)/b.height,id:e.pointerId,box:null,moved:false};
}
function vMove(e){
  if(!DR||e.pointerId!==DR.id)return;
  const {b}=DR,x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));
  if(!DR.moved&&Math.abs(x-DR.x0)*b.width<6&&Math.abs(y-DR.y0)*b.height<6)return;
  if(!DR.moved){DR.moved=true;try{DR.pg.setPointerCapture(e.pointerId);}catch(_){}DR.box=document.createElement('div');DR.box.className='ca-draw';DR.pg.querySelector('.ca-ov2').appendChild(DR.box);}
  e.preventDefault();
  DR.x1=x;DR.y1=y;
  const l=Math.min(DR.x0,x),t=Math.min(DR.y0,y);
  Object.assign(DR.box.style,{left:l*100+'%',top:t*100+'%',width:Math.abs(x-DR.x0)*100+'%',height:Math.abs(y-DR.y0)*100+'%'});
}
function vUp(e){
  if(!DR||e.pointerId!==DR.id)return;
  const d=DR;DR=null;
  if(!d.moved||!V||!V.placing)return;
  if(d.box)d.box.remove();
  V.justDrew=Date.now();
  const r=[Math.min(d.x0,d.x1),Math.min(d.y0,d.y1),Math.max(d.x0,d.x1),Math.max(d.y0,d.y1)];
  if((r[2]-r[0])*d.b.width<10||(r[3]-r[1])*d.b.height<10)return;
  const p=+d.pg.dataset.p;
  /* texte du cadre = passages du cours qu'il recouvre (sinon : zone d'image) */
  const inter=s=>s.p===p&&!s.user&&s.r.some(R=>R[0]<r[2]&&R[2]>r[0]&&R[1]<r[3]&&R[3]>r[1]);
  const txt=V.P.segs.filter(inter).map(s=>s.t).join(' ').trim();
  const sid='U'+Date.now().toString(36);
  const seg={id:sid,p,r:[r],t:txt?txt.slice(0,600):`Zone dessinée (image / schéma), page ${p}`,user:true};
  V.P.segs.push(seg);V.segById.set(sid,seg);
  const qid=V.placing;histPush([qid],'Zone ajoutée',null);const l=V.P.links[qid]||{segs:[],conf:1,src:'main',ok:true};
  l.segs.push(sid);l.src='main';l.ok=true;l.conf=1;V.P.links[qid]=l;
  V.placing=null;V.sel={type:'seg',id:sid};saveSoon();renderAll();notify('Zone surlignée et reliée à la question','ok');
}
function rmSeg(sid){
  const P=V.P,s=V.segById.get(sid);
  histPush(qsOfSeg(P,sid).map(q=>q.id),'Surlignage retiré',s&&s.user?[s]:null);
  P.qs.forEach(q=>{const l=P.links[q.id];if(l&&l.segs&&l.segs.includes(sid)){l.segs=l.segs.filter(x=>x!==sid);l.ok=true;if(!l.segs.length){l.src='main';l.conf=0;}}});
  if(s&&s.user){P.segs=P.segs.filter(x=>x.id!==sid);V.segById.delete(sid);}
  V.sel=null;saveSoon();renderAll();toast('Surlignage retiré');
}
/* clic sur une question de l'annale (PDF ou liste de kc-questions-annale.js) → son passage du cours */
/* v232 : question ouverte depuis un passage du cours : on reste sur ce passage (ou sa page), même si elle est aussi reliée à une autre page */
function segOf(id){const l=linkOf(V.P,id),A=window.kcAnnVue,at=l&&A&&A.from&&A.from();return l?at&&(l.segs.find(s=>at.ids.includes(s))||l.segs.find(s=>(V.segById.get(s)||{}).p===at.p))||l.segs[0]:null;}
function qClick(id,to){const l=linkOf(V.P,id),sib=sibQs(id),A=window.kcAnnVue;V.sel={type:'q',id};V.selCur=null;if(A&&A.on())A.mid(id);else if(isSplit()||V.doc==='annale')midQ(id);   /* v229 : la question cliquée va au milieu, dans les trois vues */
  if(to){renderAll();flashQs([id]);return;}   /* v231 : une réponse précise (kc-reponse-cours.js) : c'est lui qui montre la ligne */
  if(l){goToSeg(segOf(id),true).then(()=>{if(V){renderAll();flashQs(sib);}});}else renderAll();openSheet(true);}
let PTY=null;document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#ca-scroll-course'))PTY={y:e.clientY,t:performance.now()};},{capture:true,passive:true});
function vClick(e){
  if(!V)return;
  if(V.justDrew&&Date.now()-V.justDrew<400){V.justDrew=0;return;}
  const menu=$('ca-menu');
  if(!menu.hidden&&!e.target.closest('#ca-menu')&&!e.target.closest('[data-a="menu"]'))menu.hidden=true;
  const mk=e.target.closest('.ca-mk');
  if(mk&&V.placing){
    const qid=V.placing,sid=mk.dataset.s;histPush([qid],'Passage ajouté');const l=V.P.links[qid]||{segs:[],conf:1,src:'main',ok:true};
    if(!l.segs.includes(sid))l.segs.push(sid);l.src='main';l.ok=true;l.conf=1;V.P.links[qid]=l;
    V.placing=null;V.sel={type:'seg',id:sid};saveSoon();renderAll();notify('Passage relié à la question','ok');return;
  }
  if(mk){
    /* v91 : tous les passages sous la souris (deux surlignages superposés = deux questions) ; 2e clic = question suivante */
    const ids=segsAt(mk,e),qs=[...new Map(ids.flatMap(sid=>qsOfSeg(V.P,sid)).map(q=>[q.id,q])).values()].sort(qOrder);
    const same=V.sel&&V.sel.type==='seg'&&(V.sel.ids||[]).join()===ids.join();
    const prevCur=V.sel&&V.sel.type==='q'?V.sel.id:V.selCur;
    let k=0;if(qs.length>1){const i=qs.findIndex(q=>q.id===prevCur);if(i>=0&&(same||V.sel&&V.sel.type==='q'))k=(i+1)%qs.length;}
    V.sel={type:'seg',id:mk.dataset.s,ids};V.selCur=qs[k]?qs[k].id:null;
    V._lv=PTY&&performance.now()-PTY.t<1200?PTY.y:e.clientY;   /* v235 : la question se met à la hauteur du clic (midQ, et mid dans kc-questions-annale.js) */
    try{renderAll();openSheet(true);
    if(window.kcAnnVue&&window.kcAnnVue.on())return;   /* v228 : les questions du passage sont déjà montrées à la place du PDF */
    if(qs[k]&&isSplit())goToQ(qs[k].id,true);}finally{V._lv=null;}
    if(qs.length>1)toast(`${qs.length} questions sur ce passage · ${k+1}/${qs.length}`,null,1800);
    return;
  }
  /* v142 : « Expliquer » sur une question de l'annale */
  const qx=e.target.closest('[data-aq]');if(qx){e.stopPropagation();if(qx.dataset.aq==='ex')explainQ(qx.dataset.q,qx.closest('.ca-qz')||qx);else if(window.kcAnnQ)window.kcAnnQ.act(qx.dataset.aq,qx.dataset.q);return;}
  if(e.target.closest('.ca-qz.del'))return;
  const qz=e.target.closest('.ca-qz');
  if(qz){if(window.kcRep)window.kcRep.zone(e,qz);else qClick(qz.dataset.q);return;}
  const b=e.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a,P=V.P,qid=b.dataset.q;
  if(a==='gopage'){goPagePrompt(b.dataset.d);return;}
  if(a==='swap'){menu.hidden=true;window.kcDispo.swap();return;}
  if(a==='hideside'){maxDoc(window.kcDispo.left());return;}
  if(a==='demi'){menu.hidden=true;window.kcDispo.setTop(window.kcDispo.half());return;}
  if(a==='close')closeViewer();
  else if(a==='doc'){if(isSplit()){V.doc=b.dataset.d;document.querySelectorAll('#ca-viewer .ca-seg-doc button').forEach(x=>x.classList.toggle('on',x.dataset.d===V.doc));}else showDoc(b.dataset.d).then(drawOverlays);}
  else if(a==='lay')setLay(b.dataset.l);
  else if(a==='dir')setDir(V.dir==='col'?'row':'col');
  else if(a==='zoom')zoomBy(b.dataset.z==='1'?1.2:1/1.2);
  else if(a==='zoom0')zoomBy(0);
  else if(a==='max')maxDoc(b.dataset.d);
  else if(a==='sort'){V.sort=b.dataset.s;try{localStorage.setItem('kp_ca_sort',V.sort);}catch(_){}renderPanel();}
  else if(a==='restoreQ'){restoreQ(qid);}
  else if(a==='undo'){undoLastFix();}
  else if(a==='resetAll'){menu.hidden=true;resetAll();}
  else if(a==='setSec'){secPick(b,qid);}
  else if(a==='sheet')openSheet(!$('ca-viewer').classList.contains('sheet'));
  else if(a==='back'){V.sel=null;renderAll();}
  else if(a==='filter'){V.filter=b.dataset.f;renderPanel();}
  else if(a==='openq'){const l=linkOf(P,qid);V.sel={type:'q',id:qid};renderAll();if(l){if(window.innerWidth<=820)openSheet(false);goToSeg(l.segs[0],true);}}
  else if(a==='goq'){const l=linkOf(P,qid);if(l){V.sel={type:'q',id:qid};if(window.innerWidth<=820)openSheet(false);goToSeg(l.segs[0],true).then(()=>{if(V)renderAll();});}}
  else if(a==='toAnnale')goToQ(qid);
  else if(a==='goPg'){goToPage(+b.dataset.p);}
  else if(a==='goSeg'){goToSeg(b.dataset.s,true);}
  else if(a==='ok'){histPush([qid],'Validée');if(P.links[qid]){P.links[qid].ok=true;delete P.links[qid].moved;delete P.links[qid].offTema;}saveSoon();renderAll();}
  else if(a==='unlink'){const sid=b.dataset.s,l=P.links[qid];{const s0=V.segById.get(sid);histPush([qid],'Passage retiré de cette question',s0&&s0.user&&qsOfSeg(P,sid).length<=1?[s0]:null);}if(l){l.segs=l.segs.filter(s=>s!==sid);l.ok=true;}const s=V.segById.get(sid);if(s&&s.user&&!qsOfSeg(P,sid).length){P.segs=P.segs.filter(x=>x.id!==sid);V.segById.delete(sid);}if(V.sel&&V.sel.type==='seg'&&V.sel.id===sid&&!qsOfSeg(P,sid).length)V.sel=null;saveSoon();renderAll();toast('Passage retiré de cette question');}
  else if(a==='rmSeg')rmSeg(b.dataset.s);
  else if(a==='unlinkAll'){histPush([qid],'Question retirée du cours');if(P.links[qid])P.links[qid]={segs:[],conf:0,src:'main',ok:true};saveSoon();renderAll();toast('Question retirée du cours');}
  else if(a==='place'){V.placing=qid;if(V.doc!=='course')showDoc('course').then(renderAll);else renderAll();openSheet(false);}
  else if(a==='cancelPlace'){V.placing=null;renderAll();}
  else if(a==='pend'){finishPending(b.dataset.m);}
  else if(a==='menu'){
    menu.hidden=!menu.hidden;if(!menu.hidden)document.querySelectorAll('.k91-pop,.k90-tocl').forEach(x=>x.remove());
    const nCh=changedQs(P).length,nH=(P.hist||[]).length,so=SWO.get(P.id),swo=so?`<button data-a="swBack"><span class="ms">undo</span>${so.k==='course'?'Remettre l’ancien cours':so.k==='solo'?'Retirer cette annale':'Remettre l’ancienne annale'}</button>`:'';
    if(P.solo)menu.innerHTML=`<button data-a="pgs"><span class="ms">view_module</span>Organiser les pages</button>
      <button data-a="bars"><span class="ms">${window.kcBarsHid&&window.kcBarsHid()?'check_box':'check_box_outline_blank'}</span>Cacher les barres de couleur du bord</button>
      <button data-a="addpdf"><span class="ms">note_add</span>Ajouter un autre PDF</button>
      <button data-a="brs"><span class="ms">${window.kcBarres&&window.kcBarres.on()?'check_box':'check_box_outline_blank'}</span>Ranger la barre des thèmes<small>touche H</small></button>
      <hr>
      <button data-a="k91top"><span class="ms">tune</span>Personnaliser la barre du haut</button>
      <button data-a="rename"><span class="ms">edit</span>Renommer</button>
      <button data-a="swAnn"><span class="ms">link</span>Relier une annale</button>${swo}
      <button data-a="del" class="ca-danger"><span class="ms">delete</span>Supprimer ce PDF</button>`;
    else menu.innerHTML=`<button data-a="pgs"><span class="ms">view_module</span>Organiser les pages du cours</button>
      <hr>${nH?`<button data-a="undo"><span class="ms">undo</span>Annuler la dernière correction<small>Ctrl / ⌘ + Z</small></button>`:''}
      <button data-a="filterRm"><span class="ms">history</span>Questions que j’ai corrigées <b>${nCh}</b></button>
      <button data-a="resetAll"${nCh?'':' disabled'}><span class="ms">restart_alt</span>Tout remettre par défaut</button>
      <hr>
      <button data-a="k91top"><span class="ms">tune</span>Personnaliser la barre du haut</button>
      <button data-a="swap"><span class="ms">swap_horiz</span>${window.kcDispo?window.kcDispo.say():'Inverser cours et annale'}</button>
      <button data-a="brs"><span class="ms">${window.kcBarres&&window.kcBarres.on()?'check_box':'check_box_outline_blank'}</span>Ranger les barres des thèmes<small>touche H</small></button>
      <button data-a="demi"><span class="ms">${window.kcDispo&&window.kcDispo.half()?'check_box_outline_blank':'check_box'}</span>Barre du haut sur toute la largeur</button>
      <button data-a="orig"><span class="ms">${P.showOrig?'check_box':'check_box_outline_blank'}</span>Afficher les surlignages d’origine du PDF</button>
      <button data-a="bars"><span class="ms">${window.kcBarsHid&&window.kcBarsHid()?'check_box':'check_box_outline_blank'}</span>Cacher les barres de couleur du bord</button>
      <button data-a="zcadre"><span class="ms">${window.kcAnnVue&&window.kcAnnVue.cadre()?'check_box':'check_box_outline_blank'}</span>Zoom de l’annale : garder les questions dans le cadre</button>${window.kcHlRow?window.kcHlRow():''}
      <button data-a="rerun"><span class="ms">refresh</span>Relancer la recherche automatique</button>
      <button data-a="rename"><span class="ms">edit</span>Renommer</button>
      <hr>
      <button data-a="swCrs"><span class="ms">menu_book</span>Changer le cours</button>
      <button data-a="swAnn"><span class="ms">quiz</span>Changer l’annale</button>${swo}
      <hr>
      <button data-a="delAnn" class="ca-danger"><span class="ms">delete</span>Supprimer l’annale</button>
      <button data-a="del" class="ca-danger"><span class="ms">delete_forever</span>Supprimer ce cours relié</button>`;
  }
  else if(a==='pgs'||a==='addpdf'){menu.hidden=true;if(window.kcPdfPages)window.kcPdfPages(P.id,a==='addpdf'?{ask:1}:{});}
  else if(a==='filterRm'){menu.hidden=true;V.sel=null;V.filter='rm';renderAll();openSheet(true);if(V.lay==='split2'||V.lay==='focus')setLay('split');}
  else if(a==='orig'){P.showOrig=!P.showOrig;menu.hidden=true;saveSoon();document.querySelectorAll('#ca-pages-course .ca-page').forEach(el=>{el.dataset.r='';});poke('course');}
  else if(a==='zcadre'){menu.hidden=true;window.kcAnnVue.setCadre(!window.kcAnnVue.cadre());}
  else if(a==='brs'){menu.hidden=true;window.kcBarres();}
  else if(a==='bars'){menu.hidden=true;window.kcBarsSet(!window.kcBarsHid());}
  else if(a==='rerun'){menu.hidden=true;const p=P;closeViewer(true);wzOpen(p);}
  else if(a==='rename'){menu.hidden=true;kcPrompt('Nouveau nom',P.name).then(n=>{if(n&&n.trim()){P.name=n.trim();saveSoon();const t=document.querySelector('#ca-viewer .ca-ttl b');if(t)t.textContent=P.name;}});}
  else if(a==='del'){menu.hidden=true;delProject(P.id,P.name,true,P.solo);}
  else if(a==='swCrs'||a==='swAnn'){menu.hidden=true;swapOpen(P.id,a==='swCrs'?'course':'annale');}
  else if(a==='delAnn'){menu.hidden=true;annDrop(P.id);}
  else if(a==='swBack'){menu.hidden=true;swapBack(P.id);}
}
/* ═════════ v91 (1er déc. 2026) : position gardée, zoom, séparateur, plusieurs questions, thèmes, retour arrière ═════════ */
function pTop(el,S){return el.getBoundingClientRect().top-S.getBoundingClientRect().top+S.scrollTop;}
const A_Y=44;   /* point de repère : juste sous l'en-tête collant du document */
function anchorAt(doc,y){
  const S=sc(doc);if(!S||S.hidden||!S.clientHeight)return null;
  const pages=$('ca-pages-'+doc).children;if(!pages.length)return null;
  const f0=pages[0],base=pTop(f0,S)-f0.offsetTop,yy=S.scrollTop+(y==null?A_Y:y);
  let lo=0,hi=pages.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(pages[m].offsetTop+base<=yy)lo=m;else hi=m-1;}
  const el=pages[lo],t=el.offsetTop+base;
  return {p:+el.dataset.p,f:Math.max(0,Math.min(1.2,(yy-t)/Math.max(1,el.offsetHeight))),y:y==null?A_Y:y};
}
function anchorSave(d){const a=anchorAt(d);if(a){V.anchor[d]=a;clearTimeout(V.posT);V.posT=setTimeout(posFlush,700);}}
function anchorsGet(){const A={};['course','annale'].forEach(d=>{A[d]=anchorAt(d)||V.anchor[d]||null;});return A;}
function anchorRestore(doc,A){
  if(!A||!A.p)return;const S=sc(doc),el=document.querySelector(`#ca-pages-${doc} .ca-page[data-p="${A.p}"]`);if(!S||!el||S.hidden)return;
  S.scrollTop=Math.max(0,pTop(el,S)+A.f*el.offsetHeight-(A.y==null?A_Y:A.y));
  V.anchor[doc]={p:A.p,f:A.f,y:A_Y};
}
function posLoad(id){try{const o=JSON.parse(localStorage.getItem('kp_ca_pos')||'{}')[id];return o?{course:o.course||null,annale:o.annale||null}:{};}catch(e){return {};}}
function posFlush(){
  if(!V||!V.P)return;
  try{const all=JSON.parse(localStorage.getItem('kp_ca_pos')||'{}');all[V.P.id]={course:V.anchor.course||null,annale:V.anchor.annale||null,t:Date.now()};
    const k=Object.keys(all).sort((a,b)=>(all[b].t||0)-(all[a].t||0));k.slice(30).forEach(x=>delete all[x]);
    localStorage.setItem('kp_ca_pos',JSON.stringify(all));}catch(e){}
}
/* zoom (boutons, Ctrl + molette, pincer le pavé tactile) — chaque document a le sien */
function zoomLoad(){try{const z=JSON.parse(localStorage.getItem('kp_ca_zoom')||'{}');return {course:+z.course||1,annale:+z.annale||1};}catch(e){return {course:1,annale:1};}}
function zoomDoc(){return isSplit()?(V.focusDoc||'course'):V.doc;}
function zoomChip(){const b=$('ca-zpct');if(b&&V){const d=zoomDoc();b.textContent=Math.round((V.zoomD[d]||1)*100)+'%';b.title=`Zoom du ${d==='course'?'cours':'de l’annale'} · clic = 100 %`;}}
let zT=null;
function zoomBy(f,doc,clientY,live){
  if(!V)return;doc=doc||zoomDoc();const S=sc(doc);if(!S||S.hidden)return;
  const z0=V.zoomD[doc]||1,z=f===0?1:Math.max(.28,Math.min(3.5,z0*f));if(Math.abs(z-z0)<.001)return;
  const y=clientY!=null?clientY-S.getBoundingClientRect().top:S.clientHeight/2;
  const A=anchorAt(doc,y);if(doc==='annale'&&window.kcAnnVue)window.kcAnnVue.before();
  V.zoomD[doc]=z;V.lockA=true;
  layoutPages(doc,!live);anchorRestore(doc,A);
  requestAnimationFrame(()=>{if(V)V.lockA=false;});
  if(live){clearTimeout(zT);zT=setTimeout(()=>{if(V)layoutPages(doc,true);},220);}
  if(!V.P.solo)try{localStorage.setItem('kp_ca_zoom',JSON.stringify(V.zoomD));}catch(e){}
  zoomChip();if(doc==='annale'&&window.kcAnnVue){window.kcAnnVue.sync();window.kcAnnVue.center();}
}
function wheelZoom(e,d){if(!V||!(e.ctrlKey||e.metaKey))return;e.preventDefault();V.focusDoc=d;zoomBy(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.0045),d,e.clientY,true);}
/* v132 : Safari (Mac) envoie le pincement du pavé tactile en « gesture » → zoom du document sous les doigts seulement */
let caGS=1;
['gesturestart','gesturechange','gestureend'].forEach(k=>document.addEventListener(k,e=>{
  const S=e.target.closest&&e.target.closest('#ca-viewer .ca-scroll,#ca-viewer .k228-v');if(!S||!V)return;e.preventDefault();
  const d=S.id==='ca-pages-annale'||S.dataset.doc==='annale'||(S.closest('[data-doc]')||{}).dataset?.doc==='annale'?'annale':'course';
  if(k==='gesturestart'){caGS=1;return;}if(k==='gestureend')return;
  const f=e.scale/caGS;caGS=e.scale;V.focusDoc=d;zoomBy(f,d,e.clientY,true);},{passive:false}));
/* largeur du cours / de l'annale : séparateur à glisser + bouton « agrandir » */
/* v93 : deux sens — côte à côte (largeur, kp_ca_split) ou l'un au-dessus de l'autre (hauteur, kp_ca_split_v) */
const splitKey=()=>V&&V.dir==='col'?'kp_ca_split_v':'kp_ca_split';
function splitRatio(){try{const r=+localStorage.getItem(splitKey());return r>=.12&&r<=.88?r:.5;}catch(e){return .5;}}
function dirUi(){
  const b=document.querySelector('#ca-viewer .ca-dirb');if(!b||!V)return;const col=V.dir==='col';
  b.innerHTML=`<span class="ms">${col?'view_column_2':'view_agenda'}</span>`;
  b.title=col?'Cours et annale côte à côte (à gauche / à droite)':'Cours en haut, annale en bas (choisir la hauteur de chacun)';
}
function setDir(d){
  if(!V)return;const A=anchorsGet();V.dir=d==='col'?'col':'row';
  try{localStorage.setItem('kp_ca_dir',V.dir);}catch(e){}
  const el=$('ca-viewer');if(el)el.dataset.dir=V.dir;dirUi();splitApply();clearTimeout(rT);V.aHold=null;relayout(A);
}
function splitApply(){
  const el=$('ca-viewer');if(!el||!V)return;
  const c=sc('course'),a=sc('annale'),col=getComputedStyle($('ca-docs')).flexDirection==='column'&&V.dir!=='col';
  if(window.kcDispo)window.kcDispo.apply();
  if(isSplit()&&!V.max&&!col){c.style.flex=`0 0 calc(${(splitRatio()*100).toFixed(2)}% - 5px)`;a.style.flex='1 1 0';}
  else{c.style.flex='';a.style.flex='';}
  el.querySelectorAll('.ca-dmax').forEach(b=>{const on=V.max===b.dataset.d;b.innerHTML=`<span class="ms">${on?'close_fullscreen':'open_in_full'}</span>`;b.title=on?'Revenir aux deux documents':(b.dataset.d==='course'?'Agrandir le cours (cacher l’annale)':'Agrandir l’annale (cacher le cours)');});
}
function splitInit(){
  const h=$('ca-split');if(!h)return;let D=null;
  const first=()=>!!(window.kcDispo&&window.kcDispo.first()),   /* v230 : l'annale est la première ; r reste la part du cours */
    pct=r=>{const c=Math.round(r*100);h.dataset.pct=first()?`Annale ${100-c} % · Cours ${c} %`:`Cours ${c} % · Annale ${100-c} %`;};
  h.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const r=$('ca-docs').getBoundingClientRect();D={r,id:e.pointerId,col:V&&V.dir==='col'};h.setPointerCapture(e.pointerId);h.classList.add('drag');document.body.classList.add('ca-resizing');document.body.classList.toggle('ca-resizing-v',D.col);pct(splitRatio());});
  h.addEventListener('pointermove',e=>{if(!D)return;const x=D.col?(e.clientY-D.r.top)/D.r.height:(e.clientX-D.r.left)/D.r.width,r=Math.max(.12,Math.min(.88,first()?1-x:x));try{localStorage.setItem(splitKey(),r.toFixed(4));}catch(_){}pct(r);splitApply();});
  const up=()=>{if(!D)return;D=null;h.classList.remove('drag');document.body.classList.remove('ca-resizing','ca-resizing-v');onResize();};
  h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
  h.addEventListener('dblclick',()=>{try{localStorage.setItem(splitKey(),'0.5');}catch(_){}splitApply();onResize();});
}
function maxDoc(d){
  if(!V)return;
  if(!isSplit()){setLay('split2').then(()=>{if(V){V.max=null;splitApply();}});return;}
  const A=anchorsGet();V.max=V.max===d?null:d;
  const el=$('ca-viewer');if(V.max)el.dataset.max=V.max;else el.removeAttribute('data-max');
  splitApply();clearTimeout(rT);V.aHold=null;relayout(A);
}
/* passages sous le clic (surlignages superposés) */
function segsAt(mk,e){
  const pg=mk.closest('.ca-page'),out=[mk.dataset.s];if(!pg)return out;
  const b=pg.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height,p=+pg.dataset.p,cnt=counts(V.P),pad=.004;
  V.P.segs.forEach(s=>{if(s.p!==p||out.includes(s.id)||!cnt.get(s.id))return;if(s.r.some(R=>x>=R[0]-pad&&x<=R[2]+pad&&y>=R[1]-pad&&y<=R[3]+pad))out.push(s.id);});
  return out;
}
function qIdx(q){if(!V.qIdx||V.qIdx.size!==V.P.qs.length)V.qIdx=new Map(V.P.qs.map((x,i)=>[x.id,i]));return V.qIdx.get(q.id)||0;}
function qOrder(a,b){return qIdx(a)-qIdx(b);}
function coursePos(q){const l=linkOf(V.P,q.id);if(!l)return 1e9+qIdx(q);let m=1e9;l.segs.forEach(sid=>{const s=V.segById.get(sid);if(s)m=Math.min(m,s.p*1000+Math.round(s.r[0][1]*999));});return m;}
/* petit message en bas, avec « Annuler » */
function toast(msg,undo,ms){
  const v=$('ca-viewer');if(!v)return;let t=v.querySelector('.ca-toast');
  if(!t){t=document.createElement('div');t.className='ca-toast';v.appendChild(t);t.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;if(b.dataset.t==='undo')undoLastFix();t.classList.remove('on');});}
  const canUndo=undo!==null&&undo!==false&&V&&(V.P.hist||[]).length;
  t.innerHTML=`<span class="ms">${canUndo?'check_circle':'info'}</span><span>${esc(msg)}</span>${canUndo?'<button data-t="undo"><span class="ms">undo</span>Annuler</button>':''}<button data-t="x" class="ca-toast-x" aria-label="Fermer"><span class="ms">close</span></button>`;
  t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),ms||6000);
}
/* v230 : puces dessinées avec une police spéciale (Wingdings…) : illisibles hors du PDF, elles donnaient un carré barré */
const noPua=t=>String(t||'').replace(/[\uE000-\uF8FF\uFFFD\u25A1\u25AF\u2B1A]+/g,' ').replace(/\s{2,}/g,' ').trim();
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
function histPush(qids,label,segs){
  const P=V.P;P.hist=P.hist||[];
  P.hist.push({label,at:Date.now(),links:[...new Set(qids)].map(id=>[id,clone(P.links[id]||null),(V.qById.get(id)||{}).secO]),segs:segs?clone(segs):null});
  if(P.hist.length>40)P.hist.splice(0,P.hist.length-40);
}
function undoLastFix(){
  if(!V||!(V.P.hist||[]).length)return false;
  const P=V.P,h=P.hist.pop();
  (h.segs||[]).forEach(s=>{if(!V.segById.has(s.id)){P.segs.push(s);V.segById.set(s.id,s);}});
  h.links.forEach(([id,l,so])=>{if(l)P.links[id]=l;else delete P.links[id];const q=V.qById.get(id);if(q){if(so==null)delete q.secO;else q.secO=so;}});
  if(h.aq&&window.kcAnnQ)window.kcAnnQ.undo(h.aq);
  saveSoon();renderAll();toast('Annulé : '+h.label,false,2600);return true;
}
const lkey=l=>l&&l.segs&&l.segs.length?l.segs.slice().sort().join(','):'';
function qChanged(P,qid){if(!P.linksD)return false;const q=V&&V.qById.get(qid);return lkey(P.links[qid])!==lkey(P.linksD[qid])||!!(q&&q.secO!=null&&q.secO!==q.sec);}
function changedQs(P){return P.linksD?P.qs.filter(q=>qChanged(P,q.id)).map(q=>q.id):[];}
function restoreQ(qid){
  const P=V.P;histPush([qid],'Question remise comme au départ');
  const d=clone(P.linksD&&P.linksD[qid]);if(d){d.segs=d.segs.filter(s=>V.segById.has(s));P.links[qid]=d;}else delete P.links[qid];
  const q=V.qById.get(qid);if(q)delete q.secO;
  saveSoon();renderAll();toast('Question remise comme au départ');
}
async function resetAll(){
  const P=V.P,ids=changedQs(P);if(!ids.length){toast('Rien à remettre : tout est déjà comme au départ',null,2500);return;}
  const ok=typeof kcConfirm==='function'?await kcConfirm(`Tout remettre par défaut ?\n${ids.length>1?`Tes ${ids.length} corrections (passages ajoutés, retirés, thèmes changés) seront annulées`:'Ta correction (passage ajouté, retiré ou thème changé) sera annulée'}. Tu pourras encore faire « Annuler ».`,{ok:'Tout remettre'}):true;
  if(!ok||!V)return;
  histPush(ids,'Tout remis par défaut',P.segs.filter(s=>s.user));
  P.links=clone(P.linksD);P.qs.forEach(q=>delete q.secO);
  const used=new Set();Object.values(P.links).forEach(l=>(l.segs||[]).forEach(s=>used.add(s)));
  P.segs=P.segs.filter(s=>!s.user||used.has(s.id));V.segById=new Map(P.segs.map(s=>[s.id,s]));
  V.sel=null;saveSoon();renderAll();toast(`${ids.length} question${ids.length>1?'s':''} remise${ids.length>1?'s':''} par défaut`);
}
/* v153 : remarques de l'annale utiles à l'étudiant (réponse déduite, corrigé douteux, copies qui se contredisent…), sans les phrases toutes faites.
   Rend Map(id de question → {t:texte, tw:1 si « cette copie marque… »}). Les numéros de page sont traduits dans ceux du cours actuel ; inconnus → enlevés. */
const RXREM=/d[ée]duit|ambigu|discutable|douteu|contredi|marqu|surlign|corrig[ée]|copie|source|m[ée]mo\b|[ée]nonc[ée]|le cours|attention|pi[èe]ge/i;
function cleanNote(P,s){
  s=clean(s).replace(/≈\s*Cas ambigu\s*[—–-]\s*m[êe]me [ée]nonc[ée] que[^.]*?\(conserv[ée]es s[ée]par[ée]ment\)\.?/gi,' ').replace(/\bCours\s*:\s*(?:non|p\.|pages?|pas|hors).*$/,' ').replace(/Non couvert(?: explicitement)?(?: par le cours)?\s*(?:\([^)]*\))?\s*\./gi,' ')
    .replace(/Non couvert(?: par le cours)?\s*;\s*/gi,'').replace(/\(voir variante\)/gi,'').replace(/⚠\s*Cas ambigu\s*\([^)]*\)\s*\.?/gi,' ').replace(/⚠\s*(?:Cas ambigu\s*:\s*)?/gi,' ');
  const al=P.pgAl,K=al?Object.keys(al).map(Number).sort((a,b)=>a-b):[],pg=p=>{if(!al)return p;if(al[p])return al[p];let a=null,b=null;K.forEach(k=>{if(!al[k]||(P.pgAp||{})[k])return;if(k<p)a=k;else if(b==null)b=k;});return a!=null&&b!=null&&al[a]-a===al[b]-b?p+al[a]-a:0;};
  s=s.replace(/(\s*\()?\bp\.\s*(\d{1,4})(?:-\d{1,4})?(\))?/g,(m,o,a,c)=>{const n=pg(+a);return n?(o||'')+'p. '+n+(c||''):o&&c?'':(o||'')+'le cours'+(c||'');});
  s=s.split(/(?<=[.!?])\s+(?=[A-ZÀ-Þ])/).filter(x=>!/^(?:Fusion de|Tu as surlign|Seule l.option|Cette question figure|Option-pi)/i.test(x.trim())).join(' ');
  s=s.replace(/\s+([.,)])/g,'$1').replace(/\s+/g,' ').trim();return s.length>14&&RXREM.test(s)?s.charAt(0).toUpperCase()+s.slice(1,400):'';
}
async function annNotes(P){
  const M=new Map();if(!P||!P.annale||typeof window._annaleReadPdf!=='function')return M;
  const key=q=>q.label?'L'+q.label:'N'+(q.examN||0)+'|'+q.num+'|'+clean(q.text).slice(0,40).toLowerCase(),id=new Map((P.qs||[]).map(q=>[key(q),q.id]));
  parseAnnale(await window._annaleReadPdf(new Blob([P.annale],{type:'application/pdf'}),()=>{})).forEach(q=>{const i=id.get(key(q));if(!i)return;const t=q.note?cleanNote(P,q.note):'',tw=/cette copie marque|r[ée]ponse marqu[ée]e diff[ée]rente/i.test(q.note||'');if(t||tw)M.set(i,{t,tw:tw?1:0,a:q.answers});else M.set(i,{t:'',tw:0,a:q.answers});});
  return M;
}
/* l'annale relue une fois avec le nouveau lecteur : thèmes, questions sans options, bas de chaque question */
/* v169 : annV 5 = numéros à 4 chiffres lus. Une annale déjà relue (4) n'est reprise que si elle s'est arrêtée vers Q999. */
const annOld=P=>!!P&&!P.solo&&!!P.annale&&P.annV!==5&&(P.annV!==4||(P.qs||[]).some(q=>+q.num>=990));
/* surlignages numérotés du cours (« Q1000 ») des questions ajoutées : seulement les notes du PDF, pas tout le cours */
async function hlMore(P,nq){
  if(!P.course||!nq.length||!P.segs.some(s=>s.hl||/^H\d/.test(s.id)))return 0;
  const pdf=await pdfjsLib.getDocument({data:copyBuf(P.course)}).promise,hl=[];
  try{for(let p=1;p<=pdf.numPages;p++){const pg=await pdf.getPage(p);hlCollect(await pg.getAnnotations(),pg.getViewport({scale:1}),p,hl);pg.cleanup();}}finally{pdf.destroy();}
  const m=P.pgMap,ok=new Set(nq.map(q=>+q.num)),L=hl.map(h=>Object.assign({},h,{p:m?m[h.p]||0:h.p,codes:h.codes.filter(c=>ok.has(c))})).filter(h=>h.p&&h.codes.length);
  const H=hlImport({hl:L,segs:P.segs.filter(s=>!s.hl&&!s.user)},nq);if(!H)return 0;
  const at=s=>s.p+'|'+JSON.stringify(s.r),old=new Map(P.segs.filter(s=>/^H/.test(s.id)).map(s=>[at(s),s.id])),id=new Map();
  H.segs.forEach(s=>{const o=old.get(at(s));if(o){id.set(s.id,o);return;}const n='Hb'+s.id.slice(1);id.set(s.id,n);s.id=n;P.segs.push(s);});
  H.links.forEach((L2,qid)=>{if(!P.links[qid])P.links[qid]={segs:L2.map(x=>id.get(x)),conf:1,src:'hl',ok:false};});
  return H.links.size;
}
/* v186 : pages ajoutées avec « Organiser les pages » : leurs surlignages numérotés (Q001…) deviennent des passages reliés.
   hl = surlignages déjà lus (readCourse) ou rien (relus ici). Pages ajoutées = celles qu'aucune page d'origine n'occupe (P.pgMap).
   Un même numéro existe dans toutes les annales : on vérifie que le texte surligné parle bien de ces questions-là.
   Question sans passage → reliée ; question déjà reliée → le nouveau passage s'ajoute. Rend le nombre de questions touchées. */
async function hlAdd(P,hl){
  if(!P.pgMap||!P.course||!(P.qs||[]).length)return 0;
  const own=new Set(Object.values(P.pgMap)),isNew=p=>!own.has(p);let any=false;for(let p=1;p<=(P.pages||[]).length&&!any;p++)any=isNew(p);if(!any)return 0;
  if(!hl){hl=[];const pdf=await pdfjsLib.getDocument({data:copyBuf(P.course)}).promise;
    try{for(let p=1;p<=pdf.numPages;p++){if(!isNew(p))continue;const pg=await pdf.getPage(p);hlCollect(await pg.getAnnotations(),pg.getViewport({scale:1}),p,hl);pg.cleanup();}}finally{pdf.destroy();}}
  hl=hl.filter(h=>isNew(h.p));if(!hl.length)return 0;
  const H=hlImport({hl,segs:P.segs.filter(s=>!s.hl&&!s.user&&isNew(s.p))},P.qs,1);if(!H)return 0;
  const sp=new Map(H.segs.map(s=>[s.id,s])),qi=new Map(P.qs.map((q,i)=>[q.id,i])),bag=q=>new Set(toks(q.text+' '+(q.answers||[]).join(' ')));
  let a=0,b=0,c=0;H.links.forEach((L,id)=>{const t=L.map(x=>sp.get(x).t).filter(t=>!/^Zone surlign/.test(t)).join(' ');if(!t)return;const W=new Set(toks(t));if(!W.size)return;
    const i=qi.get(id),cov=q=>{const B=bag(q);let n=0;W.forEach(w=>{if(B.has(w))n++;});return n/W.size;};a+=cov(P.qs[i]);b+=cov(P.qs[(i+Math.floor(P.qs.length/2)+c*7)%P.qs.length]);c++;});
  if(c&&(a/c<.08||a<b*1.6)){console.info('[cours-annales] surlignages ajoutés ignorés : autre annale ?',a/c,b/c);return 0;}
  const at=s=>s.p+'|'+JSON.stringify(s.r),old=new Set(P.segs.filter(s=>s.hl||s.user).map(at)),id=new Map(),k='Ha'+Date.now().toString(36)+'_';
  H.segs.forEach((s,i)=>{if(old.has(at(s)))return;const n=k+i;id.set(s.id,n);s.id=n;s.add=1;P.segs.push(s);});
  const live=new Set(P.segs.map(s=>s.id)),done=new Set();
  [P.links,P.links0,P.linksD].forEach(T=>{if(!T)return;H.links.forEach((L,q)=>{const ids=L.map(x=>id.get(x)).filter(Boolean);if(!ids.length)return;done.add(q);
    const l=T[q],cur=l&&(l.segs||[]).filter(x=>live.has(x))||[];if(cur.length)l.segs=cur.concat(ids.filter(x=>!cur.includes(x)));else T[q]={segs:ids.slice(),conf:1,src:'hl',ok:false};});});
  if(P.pending)P.pending=P.pending.filter(q=>!done.has(q));
  return done.size;
}
/* annale arrêtée à Q999, hors du lecteur (QCM, « Réviser ») : relue puis enregistrée ; rend le nombre de questions ajoutées */
const GROW=new Map();
function annGrow(P){
  if(!annOld(P)||V&&V.P&&V.P.id===P.id)return Promise.resolve(0);if(GROW.has(P.id))return GROW.get(P.id);
  const j=(async()=>{const n0=P.qs.length;if(!await annUpgrade(P))return 0;exactRun(P);if(P.relo)await relocate(P);temaSetup(P);temaFix(P);if(!(V&&V.P&&V.P.id===P.id))await dbPut(P);return P.qs.length-n0;})().finally(()=>GROW.delete(P.id));
  GROW.set(P.id,j);return j;
}
async function annUpgrade(P){
  if(!annOld(P)||typeof window._annaleReadPdf!=='function')return false;
  const lines=await window._annaleReadPdf(new Blob([P.annale],{type:'application/pdf'}),()=>{});
  const qs2=parseAnnale(lines);if(!qs2.length)return false;
  const key=q=>q.label?'L'+q.label:'N'+(q.examN||0)+'|'+q.num+'|'+clean(q.text).slice(0,40).toLowerCase();
  const K0=q=>key(q.o0?Object.assign({},q,{text:q.o0.text}):q),off=new Set((P.qdel||[]).map(x=>K0(x.q)));
  const old=new Map(P.qs.map(q=>[K0(q),q]));let mx=0;P.qs.concat((P.qdel||[]).map(x=>x.q)).forEach(q=>{const n=+String(q.id).replace(/\D/g,'');if(n>mx)mx=n;});
  const out=qs2.filter(n=>!off.has(key(n))).map(n=>{const o=old.get(key(n));
    if(o){old.delete(key(n));['page','y','pageEnd','yEnd','yLast','pageLast','sec','free','nic','text','answers','correct'].forEach(k=>{if(o.mod&&(k==='text'||k==='answers'||k==='correct'))return;if(n[k]!==undefined)o[k]=n[k];else delete o[k];});if(n.coursP&&n.coursP.length)o.coursP=n.coursP;return o;}
    n.id='Q'+(++mx);delete n.dup;if(n.coursP&&n.coursP.length)n.aiHint={p:n.coursP[0],t:''};return n;});
  old.forEach(o=>out.push(o));
  const had=new Set(P.qs.map(q=>q.id)),v4=P.annV===4;P.qs=out;P.secs=qs2.secs||[];P.annV=5;delete P.temaTried;
  if(v4)try{await hlMore(P,out.filter(q=>!had.has(q.id)&&+q.num>999));}catch(e){console.warn('[cours-annales] surlignages Q1000+',e);}
  return true;
}
/* ── Thèmes : une question du « Tema 1 » de l'annale doit être dans le Tema 1 du cours ── */
const TSTOP=new Set('tema theme chapitre capitulo unidad bloque modulo module partie parte leccion chapter topic unit de la el los las del y en a al le les des du et the of and para por con'.split(' '));
const ttoks=s=>new Set(String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').split(' ').filter(w=>w.length>=3&&!TSTOP.has(w)&&!/^\d+$/.test(w)&&!/^[ivxl]+$/.test(w)).map(w=>w.slice(0,7)));
function temaSetup(P){
  P.temaR=null;const secs=P.secs||[];if(!secs.length||typeof window.kcTocDetect!=='function')return;
  const n=(P.pages||[]).length;let T=window.kcTocDetect(P.segs,P.pages,n);if(window.kcTocFill)T=window.kcTocFill(T,secs.map(s=>s.title),P.segs,P.pages,n);T=T.filter(t=>!t.flat);if(T.length<2)return;
  T.forEach((t,i)=>{t.a=t.p;t.b=T[i+1]?Math.max(t.p,T[i+1].p-1):n;t.tk=ttoks((t.title||'')+' '+(t.x===1?t.label:(t.label||'').replace(/^\S+\s+\S+/,'')));});
  const pairs=[];
  secs.forEach(s=>{const sk=ttoks(String(s.title||'').replace(/^\s*\S+\s+(\d+|[IVXL]+)\b\s*[:.\-–—)]?/i,''));
    T.forEach((t,ti)=>{let inter=0;sk.forEach(w=>{if(t.tk.has(w))inter++;});const sim=sk.size&&t.tk.size?inter/Math.min(sk.size,t.tk.size):0;
      const num=s.n!=null&&(t.n===s.n||t.n2&&s.n>=t.n&&s.n<=t.n2)&&!(t.part>1&&sim<.3);pairs.push({s,ti,sc:sim*.8+(num?.45:0)});});});
  /* v96 : les pages écrites dans l'annale disent à quel thème du cours correspond chaque thème de l'annale */
  const vote={};P.qs.forEach(q=>{const p=cpOf(P,q)[0];if(!p||q.sec==null)return;const ti=T.findIndex(t=>p>=t.a&&p<=t.b);if(ti<0)return;const v=vote[q.sec]||(vote[q.sec]={n:0});v.n++;v[ti]=(v[ti]||0)+1;});
  pairs.forEach(x=>{const v=vote[x.s.i];if(v&&v.n>=2&&(v[x.ti]||0)/v.n>=.6)x.sc+=2;});
  pairs.sort((a,b)=>b.sc-a.sc);
  const usedS=new Set(),usedT=new Set(),nT={},full=i=>usedT.has(i)&&!(T[i].n2&&nT[i]<=T[i].n2-T[i].n),R={};   /* v165 : « Tema 23-24 » peut servir à deux thèmes */
  pairs.forEach(x=>{if(x.sc<.4||usedS.has(x.s.i)||full(x.ti))return;usedS.add(x.s.i);usedT.add(x.ti);nT[x.ti]=(nT[x.ti]||0)+1;const t=T[x.ti];R[x.s.i]={a:t.a,b:t.b,label:t.label,title:t.title||'',part:t.part||1};});
  if(window.kcWhoSpan)secs.forEach(s=>{const r=R[s.i];if(!r)return;const i=T.findIndex(t=>t.a===r.a),[a,b]=window.kcWhoSpan(T,i,s.title,usedT);r.a=T[a].a;r.b=T[b].b;});   /* v156 */
  /* v232 : « 9. Vejiga neuropática (I) » et « 9. … (II - III) » = un seul thème */
  const nb=T.map(t=>(/^\s*(\d{1,2}(?:\s*[-–y&\/]\s*\d{1,2})?)\s*[.):·–-]\s*[^\d\s.]/.exec(t.label||'')||[])[1]);secs.forEach(s=>{const r=R[s.i];if(!r)return;let a=T.findIndex(t=>t.a===r.a),b=a;const k=nb[a];if(!k)return;while(nb[a-1]===k)a--;while(nb[b+1]===k)b++;r.a=T[a].a;r.b=Math.max(r.b,T[b].b);});
  P.temaR=Object.keys(R).length?R:null;
}
/* ── v96 : la page écrite dans l'annale fait autorité (« Cours : p. 604 ») ──
   Le site ne cherche plus où est la réponse : il ouvre la page indiquée par l'IA qui a fait l'annale, et vérifie seulement que cette page parle bien de la question. */
function cpOf(P,q){if(P.pgNo)return [];const n=(P.pages||[]).length,o=P.pgOff||0,m=P.pgMap,al=P.pgAl;return [...new Set((q.coursP||[]).map(p=>{if(al&&al[p]!=null)p=al[p];return !p?0:m?m[p+o]||0:p+o;}))].filter(p=>p>=1&&p<=n);}   /* v101 : P.pgMap = pages déplacées avec « Organiser » */
function pageBags(P){const n=P.pages.length,B=Array.from({length:n+1},()=>new Set()),df=new Map();
  P.segs.forEach(s=>{if(B[s.p]&&!s.user)toks(s.t).forEach(w=>B[s.p].add(w));});
  B.forEach(b=>b.forEach(w=>df.set(w,(df.get(w)||0)+1)));
  return {B,idf:w=>Math.log(1+n/(1+(df.get(w)||0)))};}
function coverOf(G,W,p){const b=G.B[p];if(!b||!W.length)return 0;let a=0,t=0;W.forEach(w=>{const i=G.idf(w);t+=i;if(b.has(w))a+=i;});return t?a/t:0;}
const qWords=q=>[...new Set(toks(q.text+' '+(q.correct>=0&&q.answers[q.correct]||q.free&&q.answers[0]||'')))];
/* v153 : l'annale a été faite avec une AUTRE version du cours (631 pages au lieu de 708 : diapos ajoutées, enlevées, refaites) → ses numéros glissent.
   On retrouve la correspondance page de l'annale → page du cours : 1) le décalage le plus probable, bloc par bloc (Viterbi : changer de décalage coûte SW) ;
   2) au bord des blocs, là où rien ne colle (diapos refaites), recherche dans l'ordre avec la vraie question et la bonne réponse ; 3) rien de sûr → pas de page.
   rend {al:{p:page ou 0}, ap:{p:1 = retrouvée par les mots}} ou null (numéros déjà justes). Mesuré sur FEC II : 200 questions, blocs 0 / +1 / +2 / −15 / refait. */
function pageAlign(P,G){
  const N=P.pages.length,u=t=>[...new Set(toks(t))],by=new Map();
  const ask=t=>{const s=String(t||'').replace(/([.:;])\s+(?=[A-ZÀ-Þ¿¡])/g,'$1\n').split('\n');let o=s.pop()||'';while(s.length&&o.length<50)o=s.pop()+' '+o;return o;};
  P.qs.forEach(q=>{const c=q.coursP||[];if(!c.length)return;const ok=q.correct>=0&&q.answers[q.correct]||q.free&&q.answers[0]||'',W=new Map();
    u(q.answers.join(' ')).forEach(w=>W.set(w,.5));u(ask(q.text)).forEach(w=>W.set(w,1));u(ok).forEach(w=>W.set(w,2));const o={a:u(q.text+' '+ok).map(w=>[w,G.idf(w)]),b:[...W].map(([w,g])=>[w,G.idf(w)*g])};
    c.forEach((p,i)=>{if(!by.has(p))by.set(p,[]);by.get(p).push({o,w:i?.6:1});});});
  const pg=[...by.keys()].sort((a,b)=>a-b);if(pg.length<8)return null;
  const cv=(L,x)=>{const b=G.B[x];let a=0,t=0;L.forEach(([w,i])=>{t+=i;if(b.has(w))a+=i;});return t?a/t:0;};
  const ev=(k,p,x)=>{if(x<1||x>N)return 0;let s=0,w=0;by.get(p).forEach(y=>{s+=y.w*cv(y.o[k],x);w+=y.w;});return s/w;},wt=p=>Math.min(1.5,Math.sqrt(by.get(p).reduce((s,y)=>s+y.w,0)));
  const SW=.8,R0=60,D=[];for(let d=Math.min(0,N-pg[pg.length-1])-R0;d<=Math.max(0,N-pg[pg.length-1])+R0;d++)D.push(d);const z=D.indexOf(0);
  const em=pg.map(p=>{const w=wt(p);return D.map(d=>p+d<1||p+d>N?-.6:ev('a',p,p+d)*w);});
  let pv=em[0].map((v,i)=>v-(i===z?0:SW));const bk=[];
  for(let k=1;k<pg.length;k++){let m=0;pv.forEach((v,i)=>{if(v>pv[m])m=i;});const c=[],b=[];pv.forEach((v,i)=>{const st=v>=pv[m]-SW;c.push((st?v:pv[m]-SW)+em[k][i]);b.push(st?i:m);});bk.push(b);pv=c;}
  let i=pv.indexOf(Math.max(...pv));const path=[i];for(let k=bk.length-1;k>=0;k--){i=bk[k][i];path.unshift(i);}
  if(path.every(x=>x===z)&&ev('a',pg[pg.length-1],pg[pg.length-1])>.12)return null;
  const al={},ap={},on=(p,d)=>Math.max(ev('a',p,p+d),ev('b',p,p+d)),R=[];
  path.forEach((x,k)=>{const l=R[R.length-1];if(l&&l.d===D[x])l.p.push(pg[k]);else R.push({d:D[x],p:[pg[k]]});});
  /* bords d'un bloc où le texte ne colle pas → à chercher */
  R.forEach((r,n)=>{let a=0,b=r.p.length;while(a<b&&on(r.p[a],r.d)<.15)a++;while(b>a&&on(r.p[b-1],r.d)<.15)b--;
    /* fin du document : une page isolée qui colle par hasard au milieu de pages qui ne collent pas ne prolonge pas le bloc */
    if(n===R.length-1)for(let e=b-1;e>a;e--){if(on(r.p[e],r.d)>=.15&&on(r.p[e-1],r.d)>=.15)break;const t=r.p.slice(e),ok=t.filter(p=>on(p,r.d)>=.15).length;if(t.length>=4&&ok/t.length<.4&&on(r.p[e],r.d)<.15)b=e;}
    r.head=r.p.slice(0,a);r.tail=r.p.slice(b);r.mid=r.p.slice(a,b);r.mid.forEach(p=>{al[p]=p+r.d;});});
  const solid=R.filter(r=>r.mid.length);
  const find=(ps,lo,hi,d,end)=>{if(!ps.length)return;const X=[];for(let x=Math.max(1,lo);x<=Math.min(N,hi);x++)X.push(x);const base=()=>ps.forEach(p=>{const x=p+d;al[p]=!end&&x>=lo&&x<=hi?x:0;});
    if(!X.length){base();return;}
    let f=X.map(x=>ev('b',ps[0],x)),B=[];for(let k=1;k<ps.length;k++){let m=0;const c=[],b=[];X.forEach((x,j)=>{if(f[j]>f[m])m=j;c.push(f[m]+ev('b',ps[k],x));b.push(m);});B.push(b);f=c;}
    let j=f.indexOf(Math.max(...f));const r=[j];for(let k=B.length-1;k>=0;k--){j=B[k][j];r.unshift(j);}
    base();ps.forEach((p,k)=>{const x=X[r[k]],v=ev('b',p,x);if(v>=.24&&v>=2*ev('b',p,p+d)){al[p]=x;ap[p]=1;}});};
  solid.forEach((r,n)=>{const q=solid[n-1],s=solid[n+1],first=r.mid[0]+r.d,last=r.mid[r.mid.length-1]+r.d;
    find(r.head,q?q.mid[q.mid.length-1]+q.d+1:1,first-1,r.d,false);
    find(r.tail,last+1,s?s.mid[0]+s.d-1:N,r.d,!s&&r.tail.length>=3);});
  pg.forEach(p=>{if(al[p]==null)al[p]=p<=N?p:0;});
  const tot=g=>pg.reduce((s,p)=>s+ev('a',p,g(p))*wt(p),0);
  if(pg.every(p=>al[p]===p)||tot(p=>al[p])<tot(p=>p)*1.12)return null;
  return {al,ap};
}
function exactCheck(P){
  const has=P.qs.filter(q=>(q.coursP||[]).length);P.exact=has.length>=3&&has.length>=P.qs.length*.4;
  P.pgOff=0;delete P.pgAl;delete P.pgAp;delete P.pgNo;if(!P.exact)return null;
  const G=pageBags(P),WQ=new Map(has.map(q=>[q.id,qWords(q)])),n=P.pages.length;
  /* les surlignages numérotés du cours confirment déjà la numérotation ? sinon on regarde si toutes les pages sont décalées du même nombre */
  const L0=P.links0||{},sp=new Map(P.segs.map(s=>[s.id,s.p]));let agree=0,tot=0;
  has.forEach(q=>{const l=L0[q.id];if(l&&l.src==='hl'&&l.segs.length){tot++;if(l.segs.some(x=>q.coursP.includes(sp.get(x))))agree++;}});
  if(!(tot>=5&&agree>=tot*.6)){
    let A=null;try{A=pageAlign(P,G);}catch(e){console.warn('[cours-annales] pages décalées',e);}
    if(A){P.pgAl=A.al;P.pgAp=A.ap;}else{
    const mean=d=>{let s=0,k=0;has.forEach(q=>{const c=q.coursP.map(p=>p+d).filter(p=>p>=1&&p<=n);k++;if(c.length)s+=Math.max(...c.map(p=>coverOf(G,WQ.get(q.id),p)));});return s/k;};
    const m0=mean(0);let bd=0,bm=m0;for(let d=-20;d<=20;d++){const m=d?mean(d):m0;if(m>bm){bm=m;bd=d;}}
    if(bd&&bm>m0*1.5&&bm-m0>.1&&has.length>=6)P.pgOff=bd;}
    /* v207 : même recalés, ces numéros ne parlent pas de ce cours (plusieurs diapos par feuille, autre année) → on ne les suit plus, on cherche avec le texte */
    const K=window.KREF;if(K&&K.pagesOk)try{const x=K.pagesOk(has.slice(0,800),P.segs,q=>cpOf(P,q));if(!x.ok){P.pgNo=1;P.exact=false;P.pgOff=0;delete P.pgAl;delete P.pgAp;console.info('[cours-annales] pages d’une autre version du cours',x);return null;}}catch(e){console.warn('[cours-annales] pages',e);}
  }
  const doubt=new Map(),cov=has.map(q=>{const c=cpOf(P,q);return c.length?Math.max(...c.map(p=>coverOf(G,WQ.get(q.id),p))):0;});
  const med=cov.slice().sort((a,b)=>a-b)[cov.length>>1]||0;
  if(med>=.25)has.forEach((q,i)=>{   /* cours et annale dans la même langue */
    const c=cpOf(P,q);if(!c.length||cov[i]>=.1||WQ.get(q.id).length<5||c.some(p=>G.B[p].size<25))return;   /* page avec surtout une image : on fait confiance à l'annale */
    let bp=0,bc=0;for(let p=1;p<=n;p++){const v=coverOf(G,WQ.get(q.id),p);if(v>bc){bc=v;bp=p;}}
    if(bc>=.6)doubt.set(q.id,bp);
  });
  return doubt;
}
/* v97 : dans la page écrite par l'annale, seulement LA ou les lignes qui répondent (jamais la page entière).
   Mesuré sur PPG II (surlignages faits par l'IA = vérité) : ligne exacte ≈ 64 %, à côté ≈ 72 %, sinon la couleur est plus claire (« à vérifier »). */
const PMETA=/^(todas|ninguna|ambas|las dos|toutes|aucune)|todas (las|son)|ninguna|anteriores|son correctas|\b[a-d] [yet]{1,2} [a-d]\b/i,PSTOP=new Set('siguientes siguiente afirmacion correcta correcto incorrecta incorrecto falsa falso verdadera cierta respuesta respuestas respecto señala indica cierto tambien tanto todo todas ninguna anteriores'.split(' ').map(w=>w.slice(0,5)));
const ptk=t=>[...new Set((toks(t).map(w=>w.slice(0,5)).concat(String(t||'').match(/\b\d+(?:[.,]\d+)?\b/g)||[])).filter(w=>!PSTOP.has(w)))];
function pinIndex(P){const n=P.pages.length,B={},df=new Map();P.segs.forEach(s=>{if(s.user||s.hl)return;const b=B[s.p]=B[s.p]||new Set();ptk(s.t).forEach(w=>b.add(w));});Object.values(B).forEach(b=>b.forEach(w=>df.set(w,(df.get(w)||0)+1)));return w=>Math.log(1+n/(1+(df.get(w)||0)));}
/* v117 : les mots de la question → poids (bonne réponse ×2, question ×1, explication ×1, autres réponses ×0,4) */
function pinQ(q,expl){
  const ca=q.correct>=0&&q.answers[q.correct]||q.free&&q.answers[0]||'',meta=!ca||PMETA.test(ca),A=new Set(ptk(meta?q.answers.filter(a=>!PMETA.test(a)).join(' '):ca)),Q=new Set(ptk(q.text+' '+(expl||''))),O=new Set(ptk(q.answers.join(' ')));
  /* v129 : bonne réponse en plusieurs morceaux (« la sustancia gris periacueductal y el núcleo rafe magno ») → chaque morceau doit avoir sa ligne */
  const parts=meta?null:String(ca).split(/\s*(?:[,;\/+]|\s(?:y|e|et|and|ou|o|u)\s)\s*/i).map(t=>ptk(t)).filter(p=>p.length);
  return {meta,A,Q,O,U:new Set([...A,...Q,...O]),g:w=>Math.max(A.has(w)?(meta?1:2):0,Q.has(w)?1:0,O.has(w)?.4:0),parts:parts&&parts.length>1?parts:null};
}
/* part d'un morceau de réponse (mots pondérés par leur rareté) présente dans un texte */
function partCov(P,W,idf){let c=0,t=0;P.forEach(w=>{const d=idf(w);t+=d;if(W.has(w))c+=d;});return t?c/t:0;}
/* v141 : tableau dessiné dans la page (le PDF le donne colonne par colonne) → lignes du tableau retrouvées d'après les hauteurs.
   rend {ids:Set(passages du tableau), rows:[{t, cells:[{s,i}], head}]} ou null. Les textes sur 2 colonnes et les listes à puces ne comptent pas. */
function tableOf(pool){
  const L=[];pool.forEach(s=>{if(s.user||s.hl||s.wide||s.pg||s.title||!s.r)return;const T=rectTexts(s);s.r.forEach((r,i)=>{if(T[i])L.push({s,i,t:T[i],x0:r[0],x1:r[2],y:(r[1]+r[3])/2,h:r[3]-r[1]});});});
  if(L.length<6||L.length>160||L.filter(l=>CAPS(l.t)).length>L.length*.5)return null;   /* schéma en majuscules */
  return tblBands(L)||tblLines(L);
}
/* cases sur plusieurs lignes : une ligne du tableau = tout ce qui se touche en hauteur, séparé de la suivante par un blanc dans TOUTES les colonnes */
function tblBands(L){
  const top=l=>l.y-l.h/2,bot=l=>l.y+l.h/2,S=L.slice().sort((a,b)=>top(a)-top(b)),R=[];
  S.forEach(l=>{const r=R[R.length-1];if(r&&top(l)<r.bot+l.h*.28){r.c.push(l);r.bot=Math.max(r.bot,bot(l));}else R.push({c:[l],top:top(l),bot:bot(l)});});
  R.forEach(r=>{r.col=[];r.c.slice().sort((a,b)=>a.x0-b.x0).forEach(l=>{const k=r.col.find(k=>Math.min(k.x1,l.x1)-Math.max(k.x0,l.x0)>0);if(k){k.x0=Math.min(k.x0,l.x0);k.x1=Math.max(k.x1,l.x1);k.l.push(l);}else r.col.push({x0:l.x0,x1:l.x1,l:[l]});});
    r.col.forEach(k=>{k.l.sort((a,b)=>a.y-b.y);k.t=k.l.map(l=>l.t).join(' ');});});
  const M=R.filter(r=>r.col.length>1);if(M.length<3)return null;
  const nc=Math.max(...M.map(r=>r.col.length)),ref=M.find(r=>r.col.length===nc),K=M.flatMap(r=>r.col),av=a=>a.reduce((x,y)=>x+y,0)/a.length;
  if(M.filter(r=>RX_BULLET.test(r.col[0].t)&&!/^\d/.test(r.col[0].t)).length>1)return null;
  if(K.filter(k=>/^[a-zà-ÿ(]/.test(k.t)).length>K.length*.25||av(K.map(k=>k.t.length))>95||av(M.map(r=>r.col[0].t.length))>(nc<3?28:48))return null;
  const ov=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>0;
  if(M.filter(r=>r.col.filter(c=>ref.col.some(k=>ov(c,k))).length>=Math.min(2,r.col.length)).length<M.length*.6)return null;
  const a=R.indexOf(M[0]),b=R.indexOf(M[M.length-1]),rows=R.slice(a,b+1);
  if(rows.some(r=>r.c.length>24))return null;
  return tblOut(rows.map(r=>r.col.flatMap(k=>k.l)));
}
function tblOut(rows){
  const G=rows.map(c=>{const g=[];c.slice().sort((a,b)=>a.x0-b.x0).forEach(l=>{let k=g.find(k=>Math.min(k.x1,l.x1)-Math.max(k.x0,l.x0)>0);if(k){k.x0=Math.min(k.x0,l.x0);k.x1=Math.max(k.x1,l.x1);}else g.push(k={x0:l.x0,x1:l.x1,t:''});l.g=k;});c.forEach(l=>{l.g.t+=' '+l.t;l.j=g.indexOf(l.g);});return g.map(k=>k.t);});
  const nc=Math.max(...G.map(g=>g.length)),reg=nc>2&&G.filter(g=>g.length===nc).length>=G.length*.6;
  const O=rows.map((c,i)=>({cols:G[i],t:c.map(l=>l.t).join(' '),c0:(x0=>c.filter(l=>l.x0<x0+.06).map(l=>l.t).join(' '))(Math.min(...c.map(l=>l.x0))),cells:c.map(l=>({s:l.s.id,i:l.i,j:l.j}))}));
  if(CAPS(O[0].t)||!/\d/.test(O[0].t)&&O.slice(1).filter(r=>/\d/.test(r.t)).length>=O.length-2)O[0].head=true;
  return {ids:new Set(rows.flatMap(c=>c.map(l=>l.s.id))),rows:O,reg,nc};
}
function tblLines(L){
  L.sort((a,b)=>a.y-b.y);const R=[];
  L.forEach(l=>{const r=R[R.length-1];if(r&&Math.abs(l.y-r.y)<Math.min(l.h,r.h)*.45&&r.c.every(c=>l.x0>=c.x1-.004||l.x1<=c.x0+.004))r.c.push(l);else R.push({y:l.y,h:l.h,c:[l]});});
  R.forEach(r=>r.c.sort((a,b)=>a.x0-b.x0));
  const multi=R.filter(r=>r.c.length>1&&r.c.some((c,i)=>i&&c.x0-r.c[i-1].x1>.015));if(multi.length<3)return null;
  const nc=Math.max(...multi.map(r=>r.c.length)),cells=multi.flatMap(r=>r.c);
  if(cells.filter(c=>RX_BULLET.test(c.t)&&!/^\d/.test(c.t)).length>cells.length*.3)return null;
  if(R.some(r=>RX_BULLET.test(r.c[0].t)&&!/^\d/.test(r.c[0].t)&&r.y>multi[0].y-.02&&r.y<multi[multi.length-1].y+.02))return null;   /* liste à puces sur 2 colonnes, pas un tableau */
  if(cells.filter(c=>/^[a-zà-ÿ(]/.test(c.t)).length>cells.length*.25)return null;   /* textes coupés en colonnes */
  const av=a=>a.reduce((x,y)=>x+y,0)/a.length;
  if(av(cells.map(c=>c.t.length))>46)return null;
  if(nc<3){const f=multi.map(r=>r.c[0]);if(av(f.map(c=>c.t.length))>24||f.filter(c=>CONT.test(c.t)).length>1)return null;}
  /* mêmes colonnes d'une ligne à l'autre */
  const ov=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>0,ref=multi.find(r=>r.c.length===nc);
  if(multi.filter(r=>r.c.filter(c=>ref.c.some(k=>ov(c,k))).length>=Math.min(2,r.c.length)).length<multi.length*.6)return null;
  const a=R.indexOf(multi[0]),b=R.indexOf(multi[multi.length-1]),x1c=ref.c[0].x1+.01,rows=[];
  for(let k=a;k<R.length;k++){const r=R[k],p=rows[rows.length-1];
    if(k>b&&(r.c.length>1||r.y-R[k-1].y>r.h*2.4||r.c[0].x0<x1c))break;
    const gap=p?r.y-r.h/2-p.bot:1;
    if(p&&r.c.length<=nc&&(!r.c.some(c=>c.x0<x1c)||/^[a-zà-ÿ(]/.test(r.c[0].t))&&gap<r.h*.45){p.c.push(...r.c);p.bot=r.y+r.h/2;}else rows.push({c:r.c.slice(),bot:r.y+r.h/2});}
  if(rows.length<3)return null;
  return tblOut(rows.map(r=>r.c));
}
/* la ou les lignes du tableau qui répondent → {cut:{idPassage:[lignes]}, v} (null = pas un tableau, ou rien de net) */
function rowPick(q,pool,idf,expl,K){
  const TB=tableOf(pool);if(!TB)return null;K=K||pinQ(q,expl);
  const W=TB.rows.map(r=>new Set(ptk(r.t))),v=TB.rows.map((r,k)=>{if(r.head)return 0;let x=0;W[k].forEach(w=>{x+=idf(w)*K.g(w)*(/^\d$/.test(w)?.35:1);});
    new Set(ptk(r.c0||'')).forEach(w=>{if(K.Q.has(w)&&!/^\d$/.test(w))x+=idf(w);});return x;}),mx=Math.max(...v);if(!(mx>0))return null;
  const keep=new Set();v.forEach((x,k)=>{if(x>=mx*.9&&keep.size<2)keep.add(k);});
  if(K.parts){const seen=P=>[...keep].some(k=>partCov(P,W[k],idf)>=.6);K.parts.forEach(P=>{if(seen(P))return;let b=-1,bv=.6;v.forEach((x,k)=>{if(TB.rows[k].head)return;const c=partCov(P,W[k],idf);if(v[k]>=mx*.4&&c>=bv&&(b<0||c>bv)){bv=c;b=k;}});if(b>=0&&keep.size<4)keep.add(b);});}
  /* tableau irrégulier ou à 2 colonnes : seulement les cases de la ligne qui parlent de la réponse (pas sa voisine) */
  const part=k=>{const r=TB.rows[k],C=r.cells;if(TB.reg||(TB.nc>2&&r.cols.length===TB.nc&&C.length===TB.nc))return C;
    const v=r.cols.map(t=>{let x=0;new Set(ptk(t)).forEach(w=>{if(!/^\d$/.test(w))x+=idf(w)*K.g(w);});return x;}),b=Math.max(...v);return b>0?C.filter(c=>v[c.j]>=b*(TB.nc<3?.75:.5)):C;};
  const cut={};[...keep].sort((a,b)=>a-b).forEach(k=>part(k).forEach(c=>{const a=cut[c.s]=cut[c.s]||[];if(!a.includes(c.i))a.push(c.i);}));
  return {cut,ids:Object.keys(cut),tb:TB.ids,v:mx};
}
function pinIn(q,pool,idf,expl){
  const K=pinQ(q,expl),{A,Q,U}=K;
  let tot=0;U.forEach(w=>{if(A.has(w)||Q.has(w))tot+=idf(w);});
  const sc=pool.map(s=>{const W=new Set(ptk(s.t)),C=new Set(ptk((s.sec||'')+' '+(s.ctx||'')));let v=0,c=0;
    U.forEach(w=>{const g=K.g(w);if(W.has(w)){v+=idf(w)*g;if(g>=1)c+=idf(w);}else if(C.has(w))v+=idf(w)*g*.15;});
    if(s.hd||s.title)v*=.3;if(/et al|\b(19|20)\d\d\s?[;:]|\bcap\. ?\d/.test(s.t))v*=.3;return {v,c,s};}).sort((a,b)=>b.v-a.v);
  const b=sc[0];if(!b||b.v<=0||!b.c)return null;
  const ids=sc.filter(x=>x.c&&x.v>=b.v*.72).slice(0,2).map(x=>x.s.id),cut={};
  const tb0=tableOf(pool);
  if(tb0&&(tb0.ids.has(b.s.id)||ids.some(id=>tb0.ids.has(id)))){const rp=rowPick(q,pool,idf,expl,K);   /* v141 : la réponse est dans un tableau → sa ligne entière, rien d'autre */
    if(rp&&(tb0.ids.has(b.s.id)||rp.v>=b.v*.8))return {ids:rp.ids,cut:rp.cut,sure:b.c/Math.max(1,tot)>=.12,table:true};}
  if(K.parts){const ws=new Map(sc.map(x=>[x.s.id,new Set(ptk(x.s.t))]));
    K.parts.forEach(P=>{if(ids.some(id=>partCov(P,ws.get(id),idf)>=.6))return;let best=null,bv=0;sc.forEach(x=>{const c=partCov(P,ws.get(x.s.id),idf);if(c>bv){bv=c;best=x;}});
      if(best&&bv>=.6&&!ids.includes(best.s.id)&&ids.length<4)ids.push(best.s.id);});}
  ids.forEach(id=>{const s=pool.find(x=>x.id===id),k=s&&lineCut(q,s,idf,expl,K);if(k)cut[id]=k;});
  return {ids,cut,sure:b.c/Math.max(1,tot)>=.12};
}
/* v117 : un passage du PDF peut faire plusieurs lignes (une liste sans point = un seul bloc).
   On ne garde que la ou les lignes qui reprennent vraiment les mots de la question (les autres ne sont plus surlignées).
   Le texte de chaque ligne est retrouvé d'après la largeur des rectangles (mesuré : aussi juste qu'en relisant le PDF). */
function rectTexts(s){
  if(s.lt&&s.lt.length===s.r.length)return s.lt;   /* v141 : texte exact gardé à la lecture */
  const R=s.r,ws=String(s.t||'').split(/\s+/).filter(Boolean);if(R.length<2)return [ws.join(' ')];
  const tot=ws.reduce((a,w)=>a+w.length+1,0),W=R.map(r=>Math.max(.001,r[2]-r[0])),SW=W.reduce((a,b)=>a+b,0),bd=[];let acc=0;W.forEach(w=>{acc+=w/SW*tot;bd.push(acc);});
  const out=R.map(()=>[]);let pos=0;ws.forEach(w=>{const mid=pos+w.length/2;let i=bd.findIndex(b=>mid<=b);if(i<0)i=R.length-1;out[i].push(w);pos+=w.length+1;});
  return out.map(a=>a.join(' '));
}
/* lignes → phrases / points de liste : une ligne qui commence par une puce, ou par une majuscule après une ligne finie
   (point, deux-points, ou sans mot de liaison à la fin), commence une nouvelle phrase */
const CONT=/(?:→|->|[-–,\/(+=]|\b(?:y|e|o|u|de|del|la|el|los|las|en|con|por|para|que|a|al|sin|su|sus|un|una|et|ou|du|des|le|les|au|aux|un|une|and|or|of|the|to|with))$/i;
const UNIT=/^(?:[kMGmµμnc]?(?:W|Hz|A|V|J|s|g|m|l|L|Pa|bar)(?:\/|²|2)?|W\/cm|ms|min(?:utos?|utes?)?|seg|segundos?|secondes?|horas?|heures?|d[ií]as?|jours?|semanas?|semaines?|meses|mois|años|ans|%|º ?C?|°C|mmHg|kg|cm|mm|lpm|rpm|veces|fois|sesiones|séances)(?![A-Za-zÀ-ÿ])/;
const CAPS=t=>{const L=String(t||'').replace(/[^A-Za-zÀ-ÿ]/g,'');return L.length>=3&&L.replace(/[^A-ZÀ-Þ]/g,'').length/L.length>.8;};
function lineUnits(T){
  const u=[];T.forEach((t,i)=>{const p=T[i-1];
    let nw=!i||RX_BULLET.test(t)||/[.!?:;]$/.test(p||'')&&/^[¿¡A-ZÁÉÍÓÚÑÀÈÊÇ0-9]/.test(t)||/^[¿¡A-ZÁÉÍÓÚÑÀÈÊÇ]/.test(t)&&!CONT.test(p||'');
    if(nw&&i&&!RX_BULLET.test(t)&&(UNIT.test(t)&&/\d\s*$/.test(p)||(p.split('(').length>p.split(')').length&&t.includes(')'))))nw=false;   /* v141 : « 0’02-0.05 / W/cm² » et parenthèse ouverte = même phrase */
    if(nw&&i&&CAPS(p)&&CAPS(t)&&!/[.!?:;]$/.test(p))nw=false;   /* titre en majuscules sur 2 lignes */
    if(nw)u.push([i]);else u[u.length-1].push(i);});
  return u;
}
function lineCut(q,s,idf,expl,K){
  if(!s||!s.r||s.r.length<2||!s.t||s.hl||s.user)return null;K=K||pinQ(q,expl);
  const T=rectTexts(s),U=lineUnits(T);if(U.length<2)return null;
  const v=U.map(us=>{let x=0;new Set(ptk(us.map(i=>T[i]).join(' '))).forEach(w=>{x+=idf(w)*K.g(w);});return x;}),mx=Math.max(...v);if(!(mx>0))return null;
  const bi=v.indexOf(mx);let a=bi,b=bi;while(a>0&&v[a-1]>=mx*.5)a--;while(b<v.length-1&&v[b+1]>=mx*.5)b++;
  const keep=new Set();for(let i=a;i<=b;i++)keep.add(i);
  if(K.parts)U.forEach((us,i)=>{if(keep.has(i))return;const W=new Set(ptk(us.map(j=>T[j]).join(' ')));if(K.parts.some(P=>partCov(P,W,idf)>=.6))keep.add(i);});   /* v129 : chaque morceau de la réponse garde sa ligne */
  if(keep.size===U.length)return null;const k=[];[...keep].sort((x,y)=>x-y).forEach(i=>k.push(...U[i]));return k;
}
/* rien à lire sur la page (schéma, photo) : une petite languette sur le bord, pas toute la page */
const PTAB=[[0,.04,.012,.2]];
/* cadre venu du PDF (note « Q012 » posée sur toute la diapo) : remplacé par les lignes qui répondent */
const isWide=s=>s.pg||s.wide||/^Image \/ schéma.*indiqué par l’IA/.test(s.t||'')||s.r.some(R=>(R[2]-R[0])*(R[3]-R[1])>(/^H/.test(s.id)?.4:.75));
function fixWide(P,L){
  const wide=new Map();P.segs.forEach(s=>{if(isWide(s)){s.wide=true;s.r=clone(PTAB);wide.set(s.id,s);}});if(!wide.size)return 0;
  const idf=pinIndex(P),byP={};P.segs.forEach(s=>{if(!s.user&&!s.hl&&s.t)(byP[s.p]=byP[s.p]||[]).push(s);});const at=new Map(P.segs.map(s=>[s.id,s.p]));let n=0;
  P.qs.forEach(q=>{const l=L[q.id];if(!l||!l.segs||!l.segs.some(x=>wide.has(x)))return;const out=[];
    l.segs.forEach(x=>{const w=wide.get(x);if(!w){if(!out.includes(x))out.push(x);return;}
      if(l.segs.some(y=>!wide.has(y)&&at.get(y)===w.p))return;   /* déjà un passage précis sur cette page */
      const pin=(byP[w.p]||[]).length?pinIn(q,byP[w.p],idf):null;if(!pin){out.push(x);return;}
      if(!pin.sure&&!l.ok)l.weak=true;pin.ids.forEach(y=>{if(!out.includes(y))out.push(y);});});
    if(out.join()!==l.segs.join()){l.segs=out;n++;}});
  return n;
}
/* v228 : page connue → la ligne est choisie par kc-ref.js (83 % de bonnes lignes, 72 % avec pinIn, mesuré sur 652 questions surlignées à la main par l'IA) */
function pagePick(q,segs,p,segP){
  const K=window.KREF;if(!K||!K.pick)return null;let r=null;try{r=K.pick(q,segs,{pages:[p]});}catch(e){return null;}
  const h=r&&r.hits.filter(h=>h.p===p&&h.ids.length&&h.ids.every(i=>segP.has(i)));if(!h||!h.length||!(h[0].sure||window.KREF.good(r,true)))return null;
  const o=hitsOut(h,1);return {ids:o.segs,cut:o.cut,sure:!!h[0].sure};
}
/* le même endroit est déjà un surlignage du PDF → ce surlignage (une seule couleur, un seul compte de questions) */
function sameHl(L,s,cut){
  if(!s||!L)return null;const R=cut?s.r.filter((r,i)=>cut.includes(i)):s.r,ar=r=>(r[2]-r[0])*(r[3]-r[1]),tot=R.reduce((a,r)=>a+ar(r),0);if(!(tot>0))return null;
  const h=L.find(h=>h.hl&&/^H/.test(h.id)&&!isWide(h)&&R.reduce((a,r)=>a+h.r.reduce((b,z)=>{const w=Math.min(r[2],z[2])-Math.max(r[0],z[0]),k=Math.min(r[3],z[3])-Math.max(r[1],z[1]);return b+(w>0&&k>0?w*k:0);},0),0)>=tot*.7);return h?h.id:null;
}
function exactLinks(P,L,doubt,all){
  const idf=pinIndex(P);P.segs.forEach(s=>{if(s.pg)s.r=clone(PTAB);});
  const segP=new Map(P.segs.map(s=>[s.id,s])),byP={};P.segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});let n=0;
  P.qs.forEach(q=>{
    const l=L[q.id],own=l&&(l.src==='main'||(l.ok&&l.src!=='tema'&&(l.segs||[]).length));
    if(own&&!all)return;
    const cp=cpOf(P,q),o=(P.links0||{})[q.id],os=o&&o.src!=='tema'&&(o.segs||[]).filter(x=>segP.has(x))||[];
    if(!cp.length){   /* pas de page écrite : seulement le surlignage numéroté d'origine, rien d'inventé */
      if(l&&l.src==='tema'){if(os.length)L[q.id]=clone(o);else delete L[q.id];n++;}
      else if(l&&l.src==='page'&&(q.coursP||[]).length){delete L[q.id];n++;}   /* v153 : page de l'annale introuvable dans ce cours → on n'ouvre pas une fausse page */
      else if(l){delete l.moved;delete l.offTema;}
      return;}
    const segs=[],cut={};let weak=false;
    cp.forEach(p=>{
      const mine=os.filter(x=>segP.get(x).p===p&&!isWide(segP.get(x)));
      if(mine.length){mine.forEach(x=>{if(!segs.includes(x))segs.push(x);});return;}
      const pool=(byP[p]||[]).filter(s=>!s.user&&!s.hl&&s.t),pin=pool.length?pagePick(q,P.segs,p,segP)||pinIn(q,pool,idf):null;
      if(pin){if(!pin.sure)weak=true;pin.ids.forEach(x=>{const h=sameHl(byP[p],segP.get(x),pin.cut&&pin.cut[x]);if(!h&&pin.cut&&pin.cut[x])cut[x]=pin.cut[x];if(!segs.includes(h||x))segs.push(h||x);});return;}
      let id=null;{const G='G'+p;if(!segP.has(G)){const s={id:G,p,r:clone(PTAB),t:`Page ${p} du cours`+(P.pages[p-1]&&P.pages[p-1].title?' : '+P.pages[p-1].title:''),user:true,pg:true};P.segs.push(s);segP.set(G,s);}id=G;}
      if(!segs.includes(id))segs.push(id);
    });
    const w=doubt&&doubt.get(q.id),nl={segs,conf:w?.4:1,src:'page',ok:false};if(Object.keys(cut).length)nl.cut=cut;if(weak||P.pgAp&&(q.coursP||[]).some(p=>P.pgAp[p]))nl.weak=true;if(w)nl.doubt=w;
    if(!l||lkey(l)!==lkey(nl)||l.segs[0]!==segs[0]||l.moved||l.offTema)n++;
    L[q.id]=nl;delete q.aiHint;
  });
  return n;
}
const EXV=5,hlLost=P=>P.hlV!==1&&!!P.course&&(P.segs||[]).some(s=>/^H\d/.test(s.id)&&!s.add),exOk=P=>P.exV===EXV&&!hlLost(P);
/* v228 : « Ton cours est déjà surligné » → les surlignages numérotés du PDF (Q369…) étaient remplacés par une recherche de mots (117 questions sur 652 à côté).
   Ils sont relus une fois dans le PDF et redeviennent les liens d'origine ; ce qui a été placé ou validé à la main ne bouge pas. */
async function hlBack(P){
  if(!hlLost(P))return 0;const L0=P.links0=P.links0||{};let n=0;
  if(!Object.values(L0).some(l=>l&&l.src==='hl')){
    const pdf=await pdfjsLib.getDocument({data:copyBuf(P.course)}).promise,hl=[];
    try{for(let p=1;p<=pdf.numPages;p++){const pg=await pdf.getPage(p);hlCollect(await pg.getAnnotations(),pg.getViewport({scale:1}),p,hl);if(p%20===0)await yieldUI();}}finally{pdf.destroy();}
    const m=P.pgMap,num=new Map(),at=new Map(),sp=new Map(P.segs.map(s=>[s.id,s])),key=(p,r)=>p+'|'+r.map(v=>v.map(x=>(+x).toFixed(3)).join()).join(';'),T=new Map();
    P.qs.forEach(q=>{if(q.num!=null)num.set(q.num,num.has(q.num)?null:q);});P.segs.forEach(s=>{if(/^H\d/.test(s.id)&&!isWide(s))at.set(key(s.p,s.r),s.id);});
    hl.forEach(h=>{const id=at.get(key(h.p,h.r))||m&&at.get(key(m[h.p]||0,h.r));if(id)h.codes.forEach(c=>{const q=num.get(c);if(!q)return;if(!T.has(q.id))T.set(q.id,[]);if(!T.get(q.id).includes(id))T.get(q.id).push(id);});});
    if(T.size>=3)T.forEach((ids,q)=>{L0[q]={segs:ids,conf:1,src:'hl',ok:false};
      if(!m)return;const pg=new Set(ids.map(x=>sp.get(x).p));[P.links,P.linksD].forEach((L,k)=>{const l=L&&L[q];if(!l||l.src!=='page'||l.ok||!l.segs.some(x=>sp.has(x)&&pg.has(sp.get(x).p)))return;l.segs=ids.concat(l.segs.filter(x=>sp.has(x)&&!pg.has(sp.get(x).p)));delete l.cut;delete l.weak;if(!k)n++;});});   /* pages réorganisées : exactRun n'y touche plus, on corrige ici */
  }
  P.hlV=1;return n;
}
function exactRun(P){
  if(!P.links0)P.links0=clone(P.links||{});   /* v228 : toujours AVANT de toucher aux liens */
  if(P.pgMap){P.exV=EXV;return 0;}   /* v101 : pages réorganisées à la main → les liens ne bougent plus tout seuls */
  const nw=fixWide(P,P.links);
  const doubt=exactCheck(P);
  if(P.pgNo){P.relo=P.qs.filter(q=>{const l=P.links[q.id];if(l&&(l.src!=='page'||l.ok))return false;delete P.links[q.id];return (q.coursP||[]).length;}).map(q=>q.id);delete P.linksD;P.exV=EXV;P.temaV=1;return nw;}
  if(!P.exact){if(P.linksD)fixWide(P,P.linksD);P.exV=EXV;return nw;}
  P.linksD=clone(P.links0||{});exactLinks(P,P.linksD,doubt,true);
  const n=exactLinks(P,P.links,doubt,false);P.exV=EXV;P.temaV=1;return n+nw;
}
/* v207 : questions rangées sur les pages d'une autre version du cours → replacées avec leur texte (kc-ref.js), sans bloquer la page */
async function relocate(P){
  const ids=new Set(P.relo||[]),K=window.KREF;if(!ids.size||!K)return 0;let n=0,k=0;
  for(const q of P.qs){if(!ids.has(q.id)||P.links[q.id])continue;const r=K.pick(q,P.segs);if(r&&r.c>=.12&&(r.hits[0].sure||r.ev==null||r.ev>=.3)){const h=hitsOut(r.hits,r.hits[0].sure?.8:.45);P.links[q.id]={segs:h.segs,cut:h.cut,conf:h.conf,src:'local',ok:false};n++;}if(++k%8===0)await yieldUI();}
  delete P.relo;return n;
}
/* v207 : listes, tableaux et schémas en image : lus avant de chercher (kc-ocr.js) */
async function ocrCourse(P,prog){
  const n=(P.pages||[]).length;if(window.KOCR&&P.ocrD)window.KOCR.redo(P);if(!window.KOCR||!P.course||window.kcPhone&&window.kcPhone()||navigator.onLine===false||P.ocrD&&P.ocrD.n===n&&Object.keys(P.ocrD.p).length>=n)return;
  if(!P.ocrD||P.ocrD.n!==n||P.ocrD.v!==2)P.ocrD={n,p:{},v:2,hl:1};WZ.skip=false;let pdf=null;const t0=Date.now(),k0=Object.keys(P.ocrD.p).length;
  try{pdf=await pdfjsLib.getDocument({data:copyBuf(P.course)}).promise;prog('Lecture des images du cours…',0);const b=$('ca-pskip');if(b)b.hidden=false;
    await window.KOCR.scan(pdf,P.segs,{done:P.ocrD.p,stop:()=>prog.off()||WZ.skip,on:(p,L,k)=>{window.KOCR.merge(P.segs,p,L);const s=(Date.now()-t0)/Math.max(1,k-k0)*(n-k)/1000;prog(`Lecture des images du cours : page ${k} sur ${n}${k-k0>8?` (encore ${s>90?Math.round(s/60)+' min':Math.max(5,Math.round(s/5)*5)+' s'})`:''}`,k/n);}});
  }catch(e){if(e&&e.kind==='stop')throw e;console.warn('[cours-annales] images',e);}
  finally{const b=$('ca-pskip');if(b)b.hidden=true;if(pdf)try{pdf.destroy();}catch(e){}if(window.KREF)window.KREF.drop(P.segs);}
  prog('Je cherche les passages…',0);
}
function secOf(P,q){const i=q.secO!=null?q.secO:q.sec;return i==null?null:(P.secs||[]).find(s=>s.i===i)||null;}
function secShort(s){const t=String(s.title||'');return t.length>64?t.slice(0,62)+'…':t;}
function searchIn(P,q,R){
  const pool=P.segs.filter(s=>s.p>=R.a&&s.p<=R.b&&!s.user&&s.t&&s.t.length>8&&!isHeading(s));if(!pool.length)return null;
  const ix=buildIndex(pool),units=queryUnits(q),tot=new Float32Array(pool.length);let raw=0,bi=-1;
  units.forEach(u=>{const sc=bm25(ix,unitWeights(u));for(let i=0;i<pool.length;i++)tot[i]+=sc[i];});
  const all=bm25(ix,unitWeights({main:q.text,ctx:''}));for(let i=0;i<pool.length;i++)tot[i]+=all[i]*.35;
  for(let i=0;i<pool.length;i++)if(bi<0||tot[i]>tot[bi])bi=i;
  raw=bi>=0?tot[bi]:0;
  return raw>=(R.min||4)?pool[bi].id:null;
}
function temaFix(P,only,force){
  if(!P.temaR)return 0;
  const segP=new Map(P.segs.map(s=>[s.id,s.p])),pg=sid=>segP.get(sid)||0,adds=new Set(P.segs.filter(s=>s.add).map(s=>s.id));   /* v186 : surlignages des pages ajoutées : jamais déplacés */
  const ok=(p,R)=>p>=R.a-1&&p<=R.b+1;   /* une page de bord peut finir un thème et commencer le suivant */
  const inR=(l,R)=>l&&l.segs&&l.segs.length&&l.segs.every(sid=>ok(pg(sid),R));
  let n=0;
  const win=(q,R,sec)=>{const i=P.qs.indexOf(q);let lo=R.a,hi=R.b;
    for(let k=i-1;k>=0;k--){const o=P.qs[k];if((o.secO!=null?o.secO:o.sec)!==sec.i)break;const l=P.links[o.id];if(inR(l,R)){lo=Math.max(R.a,Math.min(...l.segs.map(pg))-1);break;}}
    for(let k=i+1;k<P.qs.length;k++){const o=P.qs[k];if((o.secO!=null?o.secO:o.sec)!==sec.i)break;const l=P.links[o.id];if(inR(l,R)){hi=Math.min(R.b,Math.max(...l.segs.map(pg))+1);break;}}
    return lo<=hi?{a:lo,b:hi}:R;};
  (only||P.qs).forEach(q=>{
    if(cpOf(P,q).length||(!force&&P.exact))return;   /* v96 : l'annale donne la page du cours → on ne cherche pas à sa place */
    const sec=secOf(P,q),R=sec&&P.temaR[sec.i];if(!R)return;
    const l=P.links[q.id];
    if(l&&l.segs&&l.segs.length){
      if(!force&&(l.src==='main'||(l.ok&&!l.moved)))return;
      const keep=l.segs.filter(sid=>adds.has(sid)||ok(pg(sid),R));
      if(keep.length===l.segs.length)return;
      const from=[...new Set(l.segs.filter(x=>!keep.includes(x)).map(pg))].sort((a,b)=>a-b);
      if(keep.length){l.segs=keep;l.moved={from};n++;return;}
      const W=win(q,R,sec),best=searchIn(P,q,Object.assign({},W,{min:6}))||(W.a!==R.a||W.b!==R.b?searchIn(P,q,Object.assign({},R,{min:6})):null);
      if(best)P.links[q.id]={segs:[best],conf:.45,src:'tema',ok:false,moved:{from}};
      else if(!l.offTema){l.offTema={from};}   /* rien de convaincant dans le bon thème : on garde la page, signalée « à vérifier » */
      else return;
      n++;return;
    }
    if(l&&(l.src==='main'||l.ok)&&!force)return;   /* retirée par l'utilisateur */
    if(q.nic&&!force)return;   /* l'annale dit « non couvert par le cours » */
    const tried=P.temaTried||(P.temaTried={});if(tried[q.id]&&!force)return;tried[q.id]=1;
    /* question sans passage : seulement si l'annale donne la page (« Cours : p. 3 ») */
    const cp=(P.pgMap?cpOf(P,q):q.coursP||[]).filter(p=>ok(p,R));
    if(!cp.length&&!force)return;
    const W=cp.length?{a:Math.min(...cp),b:Math.max(...cp),min:5}:Object.assign(win(q,R,sec),{min:6});
    const best=searchIn(P,q,W);
    if(best){P.links[q.id]={segs:[best],conf:.4,src:'tema',ok:false};n++;}
  });
  return n;
}
function secPick(btn,qid){
  const P=V.P,q=V.qById.get(qid);if(!q)return;
  document.querySelectorAll('.ca-pop').forEach(x=>x.remove());
  const cur=secOf(P,q),o=document.createElement('div');o.className='ca-pop';
  o.innerHTML=`<div class="ca-pop-h">Dans quel thème est cette question ?</div>`+(P.secs||[]).map(s=>{const R=P.temaR&&P.temaR[s.i];return `<button data-i="${s.i}" class="${cur&&cur.i===s.i?'on':''}"><b>${esc(secShort(s))}</b>${R?`<em>cours p. ${R.a}–${R.b}</em>`:'<em>pas trouvé dans le cours</em>'}</button>`;}).join('');
  document.body.appendChild(o);const r=btn.getBoundingClientRect();
  o.style.top=Math.round(Math.min(r.bottom+6,innerHeight-o.offsetHeight-10))+'px';o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.right-o.offsetWidth)))+'px';
  o.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;o.remove();
    const i=+b.dataset.i;histPush([qid],'Thème changé');
    if(i===q.sec)delete q.secO;else q.secO=i;
    const k=temaFix(P,[q],true);saveSoon();renderAll();toast(k?'Thème changé : question replacée dans ce thème (à vérifier)':'Thème changé');});
  setTimeout(()=>document.addEventListener('pointerdown',function f(ev){if(!o.contains(ev.target)){o.remove();document.removeEventListener('pointerdown',f,true);}},true),0);
}
window._caApi={noPua,midQ:(id,now)=>V&&midQ(id,now),segOf:id=>V&&segOf(id),eng:{linkOf,segShown,isUnsure,counts,lvl,secOf,secShort,qOrder,coursePos},anchorAt,qClick:(id,to)=>V&&qClick(id,to),goToAt:(p,y)=>V&&goToAt(p,y),get V(){return V;},saveSoon:()=>saveSoon(),renderAll:()=>renderAll(),drawOverlays:()=>drawOverlays(),prime,anchorsGet:()=>V&&anchorsGet(),anchorRestore:(d,a)=>V&&anchorRestore(d,a),relayout:()=>V&&relayout(),relayoutAt:a=>{if(V){clearTimeout(rT);V.aHold=null;relayout(a);}},resplit:()=>splitApply(),zoomBy,toast:(m,u,ms)=>toast(m,u,ms),pTop,sc,isSplit:()=>V&&isSplit(),goToQ:id=>V&&goToQ(id),goToSeg:id=>V&&goToSeg(id,true),goToPage:p=>V&&goToPage(p),qsOfSeg:id=>V?qsOfSeg(V.P,id):[]};

/* ── v235 : changer ou enlever l'annale (ou le cours) d'un cours relié, sans tout refaire ── */
const noExt=n=>String(n||'Annale').replace(/\.pdf$/i,'').replace(/_+/g,' ').trim();
/* les QCM faits avec cette annale restent ; ils ne pointent plus vers ce document */
function annUntie(id){const g=n=>{try{return (0,eval)(n)||[];}catch(e){return [];}},F=g('folders').filter(f=>f.caId===id),ids=new Set(F.map(f=>f.id)),C=new Set();if(!F.length)return;
  F.forEach(f=>{delete f.caId;});g('courses').forEach(c=>{if(ids.has(c.folderId)&&c.caId===id){delete c.caId;C.add(c.id);}});g('questions').forEach(q=>{if(C.has(q.courseId)&&q.ca!=null)delete q.ca;});if(typeof saveAll==='function')saveAll();}
async function swapOpen(id,k){
  const back=!!(V&&V.P.id===id);if(back){clearTimeout(saveT);await save(V.P).catch(()=>{});}const old=await dbGet(id).catch(()=>null);if(!old){notify('Ce document est introuvable','err');return;}
  if(V)closeViewer(true);wzOpen(null,{old,k,back});
}
function annDrop(id){
  const ask=async P=>{if(!P||P.solo)return;
    const go=async()=>{clearTimeout(saveT);if(V)closeViewer(true);
      const N=Object.assign({},P,{solo:1,annale:null,annaleName:'',qs:[],links:{},links0:{},secs:[],hist:[],pending:[],showOrig:true,segs:(P.segs||[]).filter(s=>!s.user&&!s.hl),ed:{course:(P.ed||{}).course||[],annale:[]},updated:Date.now()});['qdel','kcF','kcT','pgMap','pgAl','relo','exact','hlV'].forEach(x=>delete N[x]);
      try{await dbPut(N);}catch(e){notify('Enregistrement impossible : '+(e&&e.message||e),'err');return;}
      SWO.set(id,{P,k:'annale'});annUntie(id);renderHub();await openViewer(id);toast('Annale supprimée. Ton cours est gardé dans « Mes PDF ». Pour revenir en arrière : menu ⋮',null,7000);};
    showConfirm('Supprimer l’annale ?',`« ${noExt(P.annaleName)} » et ses questions reliées s’en vont. Ton cours reste, avec tes surlignages et tes textes modifiés : tu le retrouves dans « Mes PDF ». Tes QCM ne changent pas.`,'Supprimer l’annale',go);};
  if(V&&V.P.id===id)return ask(V.P);return dbGet(id).then(ask);
}
async function swapBack(id){const o=SWO.get(id);if(!o)return;SWO.delete(id);if(V)closeViewer(true);o.P.updated=Date.now();await dbPut(o.P);renderHub();await openViewer(id);toast(o.k==='course'?'Ancien cours remis':o.k==='solo'?'Annale retirée':'Ancienne annale remise',null,3000);}
function delProject(id,name,fromViewer,solo){
  const go=async()=>{await dbDel(id).catch(()=>{});if(fromViewer)closeViewer(true);renderHub();notify(solo?'PDF supprimé':'Cours relié supprimé','ok');};
  if(typeof showConfirm==='function')showConfirm(`Supprimer « ${name} » ?`,solo?'Le PDF et tes modifications seront effacés de City Work. Le fichier sur ton ordinateur ne bouge pas.':'Le cours, l’annale et tous les liens seront effacés de ce navigateur.','Supprimer',go);
  else if(confirm('Supprimer « '+name+' » ?'))go();
}

/* ───────────────────────── 10. Écran Annales : la liste ───────────────────────── */
/* v98 : la liste est dessinée par la page Annales (cobalt-plus.js, onglet « Cours reliés ») */
function renderHub(){if(window.kcAhTouch)window.kcAhTouch();if(/^(annales|pdf)-hub$/.test(document.body.dataset.screen)&&typeof window.renderAnnalesHub==='function')window.renderAnnalesHub();}
window.coursAnnalesOpen=m=>{if(typeof m==='string'&&m){WZ.method=m;try{localStorage.setItem('kcu_ca_method',m);}catch(e){}}wzOpen(null);};
window.coursAnnalesRenderHub=renderHub;
window.coursAnnalesView=openViewer;

window._caView=()=>V;   /* v90 : boutons des thèmes du cours (kc-pdf-sommaire.js) */
window._caEngine={swapOpen,annDrop,annOld,annGrow,hlMore,hlAdd,ansCut,ansFix,noteLine,annNotes,cleanNote,pageAlign,pageBags,annUpgrade,dbGet,dbPut,dbDel,delProject,isOpen:()=>V&&V.P,flush:()=>{clearTimeout(saveT);return V?save(V.P):Promise.resolve();},closeViewer,dbAll,exactRun,pinIn,pinIndex,hlBack,invFix,lineCut,rectTexts,tableOf,rowPick,refreshLines,LINEV,relayOpen,relayPrompt,rerankMatch,warmAI,rrPairs,freeMatch,hasWebGPU,loadReranker,readCourse,parseAnnale,addContext,passageText,buildIndex,bm25,toks,queryParts,queryUnits,unitWeights,isHeading,localMatch,gemMatch,gemModels,gemPrompt,counts,stats,hlImport,markDups,pdfApply,pdfParseAll,locateCit,pdfPrompt,matchAQ};
})();
