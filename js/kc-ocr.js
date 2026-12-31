/* =========================================================
   kc-ocr.js — City Work v207 (26 déc. 2026) : lire TOUTES les images d'un cours, une seule fois
   window.KOCR. Beaucoup de cours (diapos) ont leurs listes, tableaux et schémas collés en image : le PDF n'y contient aucun texte,
   donc la recherche de la bonne page ne pouvait pas les trouver (cours d'urologie du 26 déc. : 96 pages sur 234).

   KOCR.scan(pdf, segs, {done, prio, stop, on})  → lit les pages une par une, en tâche de fond (Tesseract, dans des « workers » : le site reste fluide)
       done : {page:1} pages déjà lues (complété) ; prio() → pages à lire d'abord ; stop() → true = on arrête ; on(p, lignes, n, total) après chaque page
   KOCR.lines(L, p)      lignes lues → passages normaux {id:'O…', p, r, t, ocr:1}
   KOCR.merge(segs, p, L) les ajoute aux passages du cours, sans doublon
   KOCR.readPage(pdf, p) une seule page
   Utilisé par kc-study.js (panneau du cours) et cours-annales.js (avant de relier une annale).
   ========================================================= */
(function(){
'use strict';
const D=document,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wait=ms=>new Promise(r=>setTimeout(r,ms));
let LIB=null;const POOL=[];
function lib(){
  if(window.Tesseract)return Promise.resolve();
  return LIB||(LIB=new Promise((ok,ko)=>{const s=D.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>{LIB=null;ko(new Error('net'));};D.head.appendChild(s);}));
}
const size=()=>Math.max(1,Math.min(3,Math.floor((navigator.hardwareConcurrency||4)/3)));
async function worker(i){await lib();if(!POOL[i])POOL[i]=window.Tesseract.createWorker(['spa','fra'],1).catch(e=>{POOL[i]=null;throw e;});return POOL[i];}
async function free(){const L=POOL.splice(0);for(const w of L)try{(await w).terminate();}catch(e){}}

/* ── images d'une page (position 0 à 1), sans les logos ── */
async function boxes(page){
  const L=window.pdfjsLib,U=L.Util,O=L.OPS,vp=page.getViewport({scale:1}),W=vp.width,H=vp.height,ol=await page.getOperatorList();
  const out=[],st=[];let m=vp.transform.slice();
  const bb=M=>{const q=[[0,0],[1,0],[0,1],[1,1]].map(a=>U.applyTransform(a,M)),x=q.map(a=>a[0]),y=q.map(a=>a[1]);return [Math.min(...x)/W,Math.min(...y)/H,Math.max(...x)/W,Math.max(...y)/H].map(v=>clamp(v,0,1));};
  const IM=[O.paintImageXObject,O.paintJpegXObject,O.paintInlineImageXObject,O.paintImageXObjectRepeat].filter(v=>v!=null);
  ol.fnArray.forEach((fn,i)=>{const a=ol.argsArray[i];
    if(fn===O.save)st.push(m);else if(fn===O.restore){if(st.length)m=st.pop();}else if(fn===O.transform)m=U.transform(m,a);
    else if(fn===O.paintFormXObjectBegin){st.push(m);if(a&&Array.isArray(a[0])&&a[0].length===6)m=U.transform(m,a[0]);}
    else if(fn===O.paintFormXObjectEnd){if(st.length)m=st.pop();}
    else if(IM.includes(fn))out.push(bb(m));});
  return out.filter(r=>r[2]-r[0]>.05&&r[3]-r[1]>.025);
}
async function wordsOf(page){
  const vp=page.getViewport({scale:1}),tc=await page.getTextContent(),W=vp.width,H=vp.height,R=[];
  tc.items.forEach(it=>{if(!it.str||!it.str.trim())return;const t=window.pdfjsLib.Util.transform(vp.transform,it.transform),h=Math.hypot(t[2],t[3])||8,w=it.width||h*it.str.length*.5;if(Math.abs(t[1])>Math.abs(t[0])*.3)return;
    R.push({t:it.str,r:[t[4]/W,(t[5]-h*.86)/H,(t[4]+w)/W,(t[5]+h*.26)/H]});});
  return R;
}
const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1]);
const inter=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
/* zones à lire : images assez grandes, collées ensemble si elles se touchent ; une image déjà couverte de vrais mots n'est pas relue */
function zones(B,T){
  let Z=B.filter(r=>area(r)>.012).map(r=>r.slice());
  for(let ch=true;ch;){ch=false;for(let i=0;i<Z.length&&!ch;i++)for(let j=i+1;j<Z.length;j++){const a=Z[i],b=Z[j];if(inter([a[0]-.004,a[1]-.004,a[2]+.004,a[3]+.004],b)>0){Z[i]=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];Z.splice(j,1);ch=true;break;}}}
  return Z.filter(r=>{if(area(r)<.03)return false;const n=T.filter(w=>inter(w.r,r)>area(w.r)*.6).reduce((s,w)=>s+w.t.length,0);return n<area(r)*1500+30;}).sort((a,b)=>area(b)-area(a)).slice(0,5);
}
/* ── lire une page ── */
async function readPage(pdf,p,k,logo){
  const page=await pdf.getPage(p),T=await wordsOf(page);let B=await boxes(page);
  B=B.filter(r=>!logo||!logo(r));
  let Z=zones(B,T);if(!T.length&&!Z.length)Z=[[0,0,1,1]];if(!Z.length)return [];
  const v1=page.getViewport({scale:1}),sc=clamp(1900/v1.width,1,3.2),vp=page.getViewport({scale:sc});
  const cv=D.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:ctx,viewport:vp,intent:'print',annotationMode:0}).promise;   /* v228 : sans les surlignages et cadres posés sur le PDF (ils gênaient la lecture) */
  T.forEach(o=>{const x=Math.floor(o.r[0]*cv.width),y=Math.floor(o.r[1]*cv.height),d=ctx.getImageData(clamp(x-2,0,cv.width-1),clamp(y,0,cv.height-1),1,1).data;ctx.fillStyle=`rgb(${d[0]},${d[1]},${d[2]})`;ctx.fillRect(x,y,Math.ceil((o.r[2]-o.r[0])*cv.width),Math.ceil((o.r[3]-o.r[1])*cv.height));});
  const wk=await worker(k),out=[];
  for(const r of Z){
    const x=Math.floor(r[0]*cv.width),y=Math.floor(r[1]*cv.height),w=Math.min(cv.width-x,Math.ceil((r[2]-r[0])*cv.width)),h=Math.min(cv.height-y,Math.ceil((r[3]-r[1])*cv.height));if(w<40||h<16)continue;
    const c=D.createElement('canvas'),f=Math.min(1.6,w<700?1.6:1);c.width=Math.ceil(w*f);c.height=Math.ceil(h*f);const c2=c.getContext('2d',{willReadFrequently:true});c2.drawImage(cv,x,y,w,h,0,0,c.width,c.height);
    prepare(c);
    await wk.setParameters({tessedit_pageseg_mode:'11'});
    const {data}=await wk.recognize(c,{},{blocks:true,text:false});
    const L=data.lines||(data.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(g=>g.lines||[]));
    L.forEach(l=>{const RT=/^\W*(tema|th[eè]me|chapitre|cap[ií]tulo|unidad)\s*\d{1,2}\W*$/i.test((l.words||[]).map(o=>o.text||'').join(' ').replace(/^(\W*)T\s+ema/,'$1Tema'));   /* v232 : « Tema 1 » seul sur sa ligne = titre d'un thème : gardé même si le petit chiffre est lu avec un doute */
      (l.words||[]).forEach(o=>{const t=(o.text||'').trim();if(!t||!/[\p{L}\d]/u.test(t)||!RT&&o.confidence<(t.length<3?84:t.length<5?72:50))return;const b=o.bbox;
      out.push({s:t,x0:(x+b.x0/f)/cv.width,x1:(x+b.x1/f)/cv.width,y0:(y+b.y0/f)/cv.height,y1:(y+b.y1/f)/cv.height,bl:(y+((l.baseline&&Math.abs(l.baseline.y1-l.baseline.y0)<b.y1-b.y0?(l.baseline.y0+l.baseline.y1)/2:b.y1)/f))/cv.height});});});
  }
  cv.width=cv.height=1;
  return group(out,v1.width/v1.height);
}
/* texte blanc sur fond foncé (cases des schémas) → noir sur blanc, zone par zone ; surligneur → blanc (window.kcOcrClean, kc-pdf-lecteur.js) */
function prepare(c){
  if(window.kcOcrFlat)window.kcOcrFlat(c);   /* v228 : cases de couleur (tableaux) → noir sur blanc */
  const x=c.getContext('2d',{willReadFrequently:true}),W=c.width,H=c.height,I=x.getImageData(0,0,W,H),d=I.data,S=24,gw=Math.ceil(W/S),gh=Math.ceil(H/S),M=new Float32Array(gw*gh),N=new Float32Array(gw*gh),lum=i=>.3*d[i]+.59*d[i+1]+.11*d[i+2];
  for(let Y=0;Y<H;Y+=2)for(let X=0;X<W;X+=2){const g=(Y/S|0)*gw+(X/S|0),l=lum((Y*W+X)*4);M[g]+=l<150?1:0;N[g]++;}
  const dark=new Uint8Array(gw*gh);for(let g=0;g<dark.length;g++)dark[g]=M[g]/N[g]>.6?1:0;
  /* une case foncée compte si ses voisines le sont aussi (un gros trait noir n'est pas un fond) ; le texte blanc au milieu ne casse pas la zone */
  const at=(a,b)=>a>=0&&b>=0&&a<gw&&b<gh?dark[b*gw+a]:0,inv=new Uint8Array(gw*gh);let any=0;
  for(let b=0;b<gh;b++)for(let a=0;a<gw;a++){let n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)n+=at(a+i,b+j);if(n>=5||at(a,b)&&n>=4){inv[b*gw+a]=1;any=1;}}
  if(any){for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){if(!inv[(Y/S|0)*gw+(X/S|0)])continue;const i=(Y*W+X)*4,l=lum(i),v=l>205?0:255;d[i]=d[i+1]=d[i+2]=v;}x.putImageData(I,0,0);}
  if(window.kcOcrClean)window.kcOcrClean(c);
}
/* mots → lignes ; un grand blanc = deux cases différentes */
function group(W,ar){
  const L=[];W.sort((a,b)=>a.bl-b.bl||a.x0-b.x0).forEach(o=>{let l=null;for(let k=L.length-1;k>=0&&k>L.length-12;k--)if(Math.abs(L[k].bl-o.bl)<Math.min(L[k].h,o.y1-o.y0)*.5){l=L[k];break;}if(l)l.w.push(o);else L.push({bl:o.bl,h:o.y1-o.y0,w:[o]});});
  const C=[];L.forEach(l=>{l.w.sort((a,b)=>a.x0-b.x0);let c=null;l.w.forEach(o=>{const q=c&&c[c.length-1];if(q&&o.x0<q.x1-.004&&o.s===q.s)return;if(q&&(o.x0-q.x1)*ar<l.h*1.5)c.push(o);else C.push(c=[o]);});});
  const hs=C.map(c=>Math.max(...c.map(o=>o.y1-o.y0))).sort((a,b)=>a-b),hm=hs[hs.length>>1]||.02;
  return C.map(c=>{const t=c.map(o=>o.s).join(' ').replace(/^[^\p{L}\d(¿¡<>]+/u,'').replace(/^[eo«]\s+(?=[A-ZÁÉÍÓÚÑ])/,'').trim(),h0=Math.max(...c.map(o=>o.y1-o.y0)),h=Math.abs(h0-hm)<hm*.35?hm:h0,bl=c[0].bl;
    return {t,r:[c[0].x0,bl-h*.8,c[c.length-1].x1,bl+h*.22].map(v=>+clamp(v,0,1).toFixed(4))};}).filter(l=>(l.t.match(/\p{L}/gu)||[]).length>=3);
}
const lines=(L,p)=>{const u=Date.now().toString(36).toUpperCase();return L.slice(0,120).map((l,i)=>({id:'O'+p+'_'+i+'_'+u,p,r:[l.r],t:l.t,lt:[l.t],ocr:1}));};

/* v232 : « Zone surlignée (image / schéma) » n'est pas du texte : les lignes surlignées d'une image étaient jetées, donc jamais trouvées */
/* lignes lues d'une page → passages ajoutés à segs, sauf ce qui y est déjà au même endroit ; rend le nombre ajouté (segs est modifié sur place) */
function merge(segs,p,L){
  const own=segs.filter(s=>s.p===p&&!s.user&&!/^(zone surlign|page \d+ du cours)/i.test(s.t||'')),has=r=>own.some(s=>(s.r||[]).some(o=>Math.min(o[2],r[2])-Math.max(o[0],r[0])>(r[2]-r[0])*.5&&Math.min(o[3],r[3])-Math.max(o[1],r[1])>(r[3]-r[1])*.5));
  const N=lines(L.filter(l=>!has(l.r)),p);N.forEach(s=>segs.push(s));return N.length;
}
/* v232 : pages déjà lues dont les lignes surlignées avaient été jetées : seules ces pages sont relues, une fois. o = {segs, ocrD} */
function redo(o){
  const d=o&&o.ocrD;if(!d||!d.p||d.hl)return 0;d.hl=1;let n=0;
  (o.segs||[]).forEach(s=>{if(/^zone surlign/i.test(s.t||'')&&d.p[s.p]){delete d.p[s.p];n++;}});return n;
}
/* ── tout le cours ── */
async function scan(pdf,segs,o){
  const N=pdf.numPages,done=o.done||{},n0=()=>{let n=0;for(let p=1;p<=N;p++)if(done[p])n++;return n;};
  if(n0()>=N)return 0;
  /* même image au même endroit sur beaucoup de pages = logo, fond de diapo */
  const REP=[],near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.05),see=(L,p)=>L.forEach(r=>{let e=REP.find(e=>near(e.r,r));if(!e)REP.push(e={r,p:new Set()});e.p.add(p);}),smp=[];
  for(let i=0;i<Math.min(20,N);i++)smp.push(1+Math.floor(i*N/Math.min(20,N)));
  for(const p of smp){try{see(await boxes(await pdf.getPage(p)),p);}catch(e){}if(o.stop&&o.stop())return 0;}
  const logo=r=>N>5&&REP.some(e=>e.p.size>=3&&near(e.r,r)&&area(r)<.35);
  let add=0,fail=0;const busy=new Set();
  const next=()=>{const L=(o.prio?o.prio():[]).concat(Array.from({length:N},(_,i)=>i+1));return L.find(p=>p>=1&&p<=N&&!done[p]&&!busy.has(p));};
  const run=async k=>{for(;;){
    if(o.stop&&o.stop()||fail>3)return;const p=next();if(!p)return;busy.add(p);
    try{while(window.kcSm&&window.kcSm.moving&&window.kcSm.moving())await wait(250);
      const L=await readPage(pdf,p,k,logo);if(o.stop&&o.stop())return;done[p]=1;add+=L.length;if(o.on)o.on(p,L,n0(),N);}
    catch(e){if(o.stop&&o.stop())return;fail++;if(!/net/.test(e&&e.message||''))done[p]=1;console.warn('[kc-ocr] page',p,e);if(/net/.test(e&&e.message||''))return;}
    busy.delete(p);await wait(30);}};
  await Promise.all(Array.from({length:size()},(_,k)=>run(k)));
  if(!(o.keep))setTimeout(()=>{if(!ACT)free();},20000);
  return add;
}
let ACT=0;
window.KOCR={scan:async(...a)=>{ACT++;try{return await scan(...a);}finally{ACT--;}},readPage,lines,merge,redo,busy:()=>ACT,boxes,zones,free,size};
})();
