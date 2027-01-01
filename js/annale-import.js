/* =========================================================
   annale-import.js — Importer une annale depuis un PDF (écran Annales)
   1. PDF.js (déjà chargé par la page) rend chaque page dans un canvas.
   2. Pour chaque caractère du texte, on regarde la couleur du fond :
      jaune, vert, rose, bleu… = surligné. Ça marche quelle que soit la
      façon dont le surlignage a été fait (Word, Pages, Aperçu, Acrobat).
   3. On découpe les questions (1. 2. …) et les réponses (a) b) …).
      Repli si rien n'est surligné : « * » devant la réponse, ligne
      « Respuesta correcta : c », ou grille « 1-c 2-b » en fin de document.
   4. Aperçu corrigeable, puis création de l'annale et lancement du QCM.
   ========================================================= */
(function(){
'use strict';
const SCALE=1.6;
let QS=[],FILE=null,BUSY=false,STATS=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t);};

// ── Fenêtre ──
function ensureModal(){
  if($('modal-apdf'))return;
  const d=document.createElement('div');d.className='mdbg';d.id='modal-apdf';
  d.addEventListener('click',e=>{if(e.target===d&&!BUSY)close();});
  d.innerHTML=`<div class="md apdf" role="dialog" aria-label="Importer une annale">
    <div class="apdf-head"><div><div class="mdttl">Importer une annale</div>
      <div class="mddesc">Dépose le PDF ou les photos de l’examen : je retrouve les questions et les bonnes réponses toute seule, puis je te prépare le QCM.</div></div>
      <button class="apdf-x" data-act="close" aria-label="Fermer"><span class="ms">close</span></button></div>
    <div id="apdf-body"></div></div>`;
  d.addEventListener('click',onClick);
  d.addEventListener('change',e=>{if(e.target&&e.target.id==='apdf-input'&&e.target.files[0])take(e.target.files);});
  document.body.appendChild(d);
}
function open(file){
  ensureModal();QS=[];FILE=null;STATS=null;
  if(typeof openModal==='function')openModal('modal-apdf');else $('modal-apdf').classList.add('open');
  if(file)start(file);else showDrop();
}
/* v209 : une ou plusieurs photos → on les range d'abord (kc-photos.js) */
function take(F){F=[...F];const I=F.filter(f=>/^image\//.test(f.type||''));if(I.length&&I.length===F.length&&window.kcPhotosOpen){close();window.kcPhotosOpen(I);}else start(F.find(f=>!I.includes(f))||F[0]);}
function close(){if(BUSY)return;if(typeof closeModal==='function')closeModal('modal-apdf');else $('modal-apdf').classList.remove('open');}
function showDrop(err,ai){
  $('apdf-body').innerHTML=`${err?`<div class="apdf-err"><span class="ms">error</span>${esc(err)}</div>`:''}${err&&ai&&window.KAI&&FILE&&!/\.(docx|odt|pptx|txt|md|rtf|html?|tex|ipynb|csv)$/i.test(FILE.name)?`<button type="button" class="btn btn-g apdf-ai" data-act="airead"><span class="ms">auto_awesome</span>Faire lire « ${esc(FILE.name)} » par l’IA (gratuit)</button>`:''}${err&&ai&&window.KSUJ&&FILE?`<button type="button" class="btn btn-p apdf-ai" data-act="sujet"><span class="ms">description</span>L’ouvrir comme un sujet à rédiger</button>`:''}
    <label class="apdf-drop" id="apdf-drop"><input type="file" id="apdf-input" accept="application/pdf,.pdf,.docx,.odt,.pptx,.txt,.md,.rtf,.html,image/*" multiple hidden>
      <span class="ms">upload_file</span><b>Glisse ton document ici</b><small>PDF, Word, LibreOffice, texte ou scan</small></label>
    <button type="button" class="btn btn-g apdf-ph" data-act="photos"><span class="ms">add_a_photo</span>Depuis des photos</button>
    <div class="apdf-tips">
      <div><span class="ms">format_color_fill</span><span>Les bonnes réponses <b>surlignées</b>, écrites <b>en couleur</b> ou <b>en gras</b> sont reconnues.</span></div>
      <div><span class="ms">emergency</span><span>Ça marche aussi avec un <b>*</b> ou un <b>✔</b> à côté de la réponse, une ligne « Respuesta correcta : c » ou une <b>grille</b> en fin de document (1-c, 2-b…).</span></div>
      <div><span class="ms">edit_note</span><span>Tu pourras tout vérifier et corriger avant de lancer le QCM.</span></div>
    </div>`;
  const z=$('apdf-drop');
  z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over');});
  z.addEventListener('dragleave',()=>z.classList.remove('over'));
  z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');if(e.dataTransfer.files[0])take(e.dataTransfer.files);});
}
function showProgressModal(label,pct){showProgress(label,pct);}
function showProgress(label,pct){
  if(!$('apdf-prog'))$('apdf-body').innerHTML=`<div class="apdf-prog" id="apdf-prog"><div class="apdf-spin"></div><b id="apdf-plabel"></b><div class="apdf-bar"><i id="apdf-pbar"></i></div><small>${esc(FILE?FILE.name:'')}</small></div>`;
  $('apdf-plabel').textContent=label;$('apdf-pbar').style.width=Math.round(pct)+'%';
}
function asSubject(m){const f=FILE;close();if(m&&typeof showNotif==='function')showNotif(m,'ok');if(window.kcAhGo&&document.body.dataset.screen==='annales-hub')window.kcAhGo('sujets');const F=[f];F.auto=1;window.KSUJ.import(F);}
async function start(file){
  if(BUSY)return;
  /* v179 : Word, LibreOffice, PowerPoint, texte… lus par kc-sujet-read.js */
  const other=!/\.pdf$/i.test(file.name||'')&&file.type!=='application/pdf'&&!/^image\/(png|jpe?g|webp)$/.test(file.type||'');
  if(other&&!window.KSR){showDrop('Ce fichier n’est ni un PDF ni une photo (JPG, PNG). Si c’est un Word, enregistre-le d’abord en PDF.');return;}
  FILE=file;BUSY=true;
  try{
    showProgress('Ouverture du PDF…',3);
    const lines=other?window.KSR.annLines(await window.KSR.load([file],showProgress)):await readPdf(file,null,{ocr:true});
    /* v179 : copie à cases corrigée par ordinateur (AMC) → page « Sujets », qui lit les croix du correcteur */
    if(window.KSUJ&&!other&&lines.over&&lines.some(l=>/\+\s?\d+\s?\/\s?\d+\s?\/\s?\d+\s?\+/.test(l.text))&&lines.over.filter(o=>/^\d+(?:[.,]\d+)?\/\d+$/.test(String(o.t||'').trim())).length>1){BUSY=false;asSubject('C’est une copie à cases : je l’ouvre dans « Sujets », avec les bonnes réponses du correcteur');return;}
    showProgress('Recherche des questions…',96);
    const r=analyse(lines);QS=r.qs;STATS=r.stats;STATS.ocr=lines.ocr||0;
    BUSY=false;
    if(!QS.length){
      const n=lines.reduce((a,l)=>a+l.text.replace(/\s/g,'').length,0);
      showDrop(lines.ocrErr?'Ce PDF est un scan et je n’ai pas pu lire l’image ('+(lines.ocrErr.message||'erreur')+'). Vérifie ta connexion Internet puis réessaie.'
        :n<60?'Je n’arrive pas à lire de texte dans ce document : l’image est peut-être trop floue ou trop petite.'
        :'J’ai bien lu le texte, mais je n’y trouve aucun QCM (une question suivie d’au moins deux réponses).',true);
      return;}
    showReview();
  }catch(e){BUSY=false;if(e&&e.user){showDrop(e.message);return;}console.error('[annale-import]',e);showDrop('Lecture impossible : '+(e&&e.message||e));}
}

// ── Lecture du PDF : texte + surlignage, caractère par caractère ──
function isHL(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mx>150&&mx-mn>48&&(r+g+b)/3>112;}
function isPaper(r,g,b){return(r+g+b)/3>112;}      // tout ce qui n'est pas de l'encre
function quadRects(a,vp){
  const out=[],add=(x0,y0,x1,y1)=>{const r=vp.convertToViewportRectangle([x0,y0,x1,y1]);out.push([Math.min(r[0],r[2]),Math.min(r[1],r[3]),Math.max(r[0],r[2]),Math.max(r[1],r[3])]);};
  const q=a.quadPoints;
  if(Array.isArray(q)&&q.length){
    if(Array.isArray(q[0]))q.forEach(pts=>{const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);add(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));});
    else if(typeof q[0]==='number')for(let k=0;k+7<q.length;k+=8){const xs=[q[k],q[k+2],q[k+4],q[k+6]],ys=[q[k+1],q[k+3],q[k+5],q[k+7]];add(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys));}
  }else if(a.rect)add(a.rect[0],a.rect[1],a.rect[2],a.rect[3]);
  return out;
}
function charFlags(img,W,H,x,base,w,fh,str,rects){
  const n=str.length,out=new Uint8Array(n);if(!n||!(w>0))return out;
  const top=base-fh*.82,bot=base+fh*.2,cw=w/n,d=img&&img.data;
  for(let k=0;k<n;k++){
    const x0=x+k*cw;let hl=0,bg=0;
    if(d)for(let sy=0;sy<4;sy++){const yy=Math.round(top+(bot-top)*(sy+.5)/4);if(yy<0||yy>=H)continue;
      for(let sx=0;sx<3;sx++){const xx=Math.round(x0+cw*(sx+.5)/3);if(xx<0||xx>=W)continue;
        const o=(yy*W+xx)*4,r=d[o],g=d[o+1],b=d[o+2];if(isPaper(r,g,b)){bg++;if(isHL(r,g,b))hl++;}}}
    let on=bg>0&&hl/bg>=.45;
    if(!on&&rects.length){const cx=x0+cw/2,cy=(top+bot)/2;on=rects.some(R=>cx>=R[0]&&cx<=R[2]&&cy>=R[1]&&cy<=R[3]);}
    out[k]=on?1:0;
  }
  return out;
}
/* v100 : texte coloré (1 = rouge, 2 = vert, 3 = autre couleur), pour les corrigés où la bonne réponse est écrite en couleur */
function inkFlags(img,W,H,x,base,w,fh,n,hl){
  const out=new Uint8Array(n);if(!img||!n||!(w>0))return out;
  const top=Math.max(0,Math.round(base-fh*.72)),bot=Math.min(H-1,Math.round(base+fh*.1)),cw=w/n,d=img.data,st=Math.max(1,Math.round((bot-top)/9));
  for(let k=0;k<n;k++){
    if(hl[k])continue;
    let col=0,dark=0,r0=0,g0=0,b0=0;const xa=Math.max(0,Math.round(x+k*cw)),xb=Math.min(W-1,Math.round(x+(k+1)*cw));
    for(let yy=top;yy<=bot;yy+=st)for(let xx=xa;xx<=xb;xx++){const o=(yy*W+xx)*4,r=d[o],g=d[o+1],b=d[o+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),av=(r+g+b)/3;
      if(mx-mn>90&&av<190){col++;r0+=r;g0+=g;b0+=b;}else if(mx-mn<50&&av<120)dark++;}
    if(col>=2&&col>dark)out[k]=r0>g0*1.5&&r0>b0*1.5?1:g0>r0*1.15&&g0>b0*1.15?2:3;
  }
  return out;
}
/* v100 : page scannée (image) → reconnaissance de texte gratuite dans le navigateur (Tesseract, téléchargée la 1re fois) */
const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let OCR=null;
function ocrWorker(){
  if(!OCR)OCR=(async()=>{
    if(!window.Tesseract)await new Promise((ok,ko)=>{const s=document.createElement('script');s.src=TESS;s.onload=ok;s.onerror=()=>ko(new Error('la lecture des scans demande une connexion Internet'));document.head.appendChild(s);});
    return await window.Tesseract.createWorker(['spa','fra'],1);
  })().catch(e=>{OCR=null;throw e;});
  return OCR;
}
async function ocrItems(cv,p){
  const w=await ocrWorker(),{data}=await w.recognize(cv,{},{blocks:true,text:true});
  const L=data.lines||(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(g=>g.lines)),out=[];
  L.forEach((l,ln)=>{
    const ws=(l.words||[]).filter(o=>o.text&&o.text.trim()&&o.confidence>25);if(!ws.length)return;
    const hs=ws.map(o=>o.bbox.y1-o.bbox.y0).sort((a,b)=>a-b),h=Math.max(8,hs[hs.length>>1]*1.15),y=l.baseline?(l.baseline.y0+l.baseline.y1)/2:l.bbox.y1-h*.15;
    ws.forEach(o=>out.push({ln:ln+1,str:o.text,x:o.bbox.x0,y,w:o.bbox.x1-o.bbox.x0,h,page:p}));
  });
  return out;
}
async function readImage(file,showProgress){
  const bm=await createImageBitmap(file),k=Math.min(3,Math.max(.5,1800/bm.width)),cv=document.createElement('canvas');
  cv.width=Math.round(bm.width*k);cv.height=Math.round(bm.height*k);
  const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(bm,0,0,cv.width,cv.height);
  showProgress('Lecture de l’image (reconnaissance du texte)…',30);
  const img=ctx.getImageData(0,0,cv.width,cv.height),its=await ocrItems(cv,1);
  its.forEach(o=>{o.fl=charFlags(img,cv.width,cv.height,o.x,o.y,o.w,o.h,o.str,[]);o.ci=inkFlags(img,cv.width,cv.height,o.x,o.y,o.w,o.h,o.str.length,o.fl);o.ph=cv.height;o.pw=cv.width;});
  const L=ocrFix(toLines(its));L.ocr=1;return L;
}
async function readPdf(file,prog,opt){
  const showProgress=prog||showProgressModal;   /* prog : utilisé par cours-annales.js */
  if(typeof pdfjsLib==='undefined')throw new Error('le lecteur PDF n’est pas chargé, recharge la page');
  if(/^image\//.test(file.type||''))return readImage(file,showProgress);
  const pdf=await pdfjsLib.getDocument(window.kcPolice?window.kcPolice.open({data:await file.arrayBuffer()}):{data:await file.arrayBuffer()}).promise;let nOcr=0,ocrErr=null;const over=[],ocrP=[];
  const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true}),lines=[];
  for(let p=1;p<=pdf.numPages;p++){
    showProgress(`Lecture de la page ${p} sur ${pdf.numPages}…`,4+90*(p-1)/pdf.numPages);
    const page=await pdf.getPage(p),vp=page.getViewport({scale:SCALE});
    cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
    let img=null;
    try{await page.render({canvasContext:ctx,viewport:vp,intent:'print'}).promise;   // « print » : ne dépend pas de l'affichage, continue même si l'onglet est en arrière-plan
      img=ctx.getImageData(0,0,cv.width,cv.height);}catch(e){console.warn('[annale-import] rendu page',p,e);}
    const [tc,annots]=await Promise.all([page.getTextContent(),page.getAnnotations().catch(()=>[])]);if(window.kcPolice)await window.kcPolice.fix(page,tc);
    const rects=annots.filter(a=>/^(Highlight|Squiggly|Underline)$/.test(a.subtype||'')).flatMap(a=>quadRects(a,vp));
    const items=[],bolds={};
    const isBold=f=>{if(f in bolds)return bolds[f];let n='';try{const o=page.commonObjs.get(f);n=o&&(o.name||'')||'';if(o&&o.bold)n+=' Bold';}catch(e){}return bolds[f]=/bold|black|heavy|semib|demi/i.test(n);};
    for(const it of tc.items){
      if(!it.str)continue;
      const t=pdfjsLib.Util.transform(vp.transform,it.transform),fh=Math.hypot(t[2],t[3])||Math.hypot(t[0],t[1])||10;
      const x=t[4],y=t[5],w=(it.width||0)*SCALE;
      if(opt&&opt.garb&&(x+w*.5<0||x+w*.5>cv.width||y<0||y-fh*.6>cv.height))continue;   /* v181 : hors de la partie visible (page recadrée) */
      const fl=charFlags(img,cv.width,cv.height,x,y,w,fh,it.str,rects);
      items.push({str:it.str,x,y,w,h:fh,fl,ci:inkFlags(img,cv.width,cv.height,x,y,w,fh,it.str.length,fl),bo:isBold(it.fontName)?1:0,page:p,ph:cv.height,pw:cv.width});
    }
    /* page sans texte mais avec un dessin = scan ou photo */
    /* v179 : scan avec un peu de vrai texte posé dessus (note, nom, points d'un QCM corrigé par ordinateur) = scan quand même */
    const nCh=items.reduce((a,o)=>a+(opt&&opt.garb?o.str.replace(/[\ufffd\u0000-\u001f\ue000-\uf8ff]/g,''):o.str).trim().length,0);
    if(opt&&opt.ocr&&img&&!ocrErr&&(nCh<25||nCh<420&&await isScan(page,img,items,cv.width,cv.height)||opt.garb&&nCh<1500&&inkOut(img,items,cv.width,cv.height)>.5)&&hasInk(img)){
      try{showProgress(`Page ${p} sur ${pdf.numPages} : c’est une image, je lis le texte…`,4+90*(p-1)/pdf.numPages);
        const v2=page.getViewport({scale:1}),k=Math.min(4,Math.max(1.6,1900/v2.width)),vb=page.getViewport({scale:k}),c2=document.createElement('canvas');
        c2.width=Math.ceil(vb.width);c2.height=Math.ceil(vb.height);const x2=c2.getContext('2d',{willReadFrequently:true});x2.fillStyle='#fff';x2.fillRect(0,0,c2.width,c2.height);
        await page.render({canvasContext:x2,viewport:vb,intent:'print'}).promise;
        const im2=x2.getImageData(0,0,c2.width,c2.height),its=await ocrItems(c2,p),r=rects.map(R=>R.map(v=>v*k/SCALE));
        its.forEach(o=>{o.fl=charFlags(im2,c2.width,c2.height,o.x,o.y,o.w,o.h,o.str,r);o.ci=inkFlags(im2,c2.width,c2.height,o.x,o.y,o.w,o.h,o.str.length,o.fl);o.ph=c2.height;o.pw=c2.width;o.bo=0;});
        if(its.length){items.forEach(o=>over.push({p,t:o.str,x:o.x/cv.width,y:(o.y-o.h*.35)/cv.height}));items.length=0;items.push(...its);nOcr++;ocrP.push(p);}
      }catch(e){console.warn('[annale-import] OCR',e);ocrErr=e;}
    }
    lines.push(...(items.length&&items[0].ln?ocrFix(toLines(items)):toLines(items)));
    page.cleanup();
  }
  pdf.destroy();
  if(nOcr)lines.ocr=nOcr;if(ocrErr)lines.ocrErr=ocrErr;lines.over=over;lines.ocrP=ocrP;
  return lines;
}
/* v181 : police illisible (lettres dessinées sans leur code) : des lignes d'écriture entières n'ont aucun texte → part de ces lignes dans la page (0 à 1) */
function inkOut(img,items,w,h){
  const d=img.data,cov=new Uint8Array(h);items.forEach(t=>{if(t.str.trim().length>1||t.w>t.h)for(let y=Math.max(0,Math.round(t.y-t.h*.7));y<=Math.min(h-1,Math.round(t.y));y++)cov[y]=Math.min(250,cov[y]+Math.min(60,t.str.trim().length));});
  let y=0,n=0,out=0;while(y<h){const cnt=yy=>{let c=0,ch=0,pv=0;for(let x=Math.round(w*.06);x<w*.94;x++){const o=(yy*w+x)*4,k=(d[o]+d[o+1]+d[o+2])/3<150?1:0;c+=k;if(k!==pv)ch++;pv=k;}return ch;};
    if(cnt(y)<6){y++;continue;}let e=y,mx=0,cv=0;while(e<h){const c=cnt(e);if(c<6)break;mx=Math.max(mx,c);cv=Math.max(cv,cov[e]);e++;}
    if(e-y>=5&&e-y<=34&&mx>50){n++;if(cv<12)out++;}y=e+1;}   /* une ligne d'écriture : basse, avec beaucoup d'allers-retours noir / blanc */
  return n>5?out/n:0;
}
/* v179 : une grande image couvre la page et presque toute l'encre est en dehors du texte */
async function isScan(page,img,items,w,h){
  try{
    const ol=await page.getOperatorList(),O=pdfjsLib.OPS,v=page.view,A=(v[2]-v[0])*(v[3]-v[1]),st=[];let m=[1,0,0,1,0,0],big=0;
    ol.fnArray.forEach((f,i)=>{const a=ol.argsArray[i];if(f===O.save)st.push(m);else if(f===O.restore)m=st.pop()||m;else if(f===O.transform)m=pdfjsLib.Util.transform(m,a);
      else if(f===O.paintImageXObject||f===O.paintJpegXObject||f===O.paintImageMaskXObject||f===O.paintInlineImageXObject)big=Math.max(big,Math.abs(m[0]*m[3]-m[1]*m[2])/A);});
    if(big<.5)return false;
    const d=img.data;let n=0,out=0;for(let y=3;y<h;y+=5)for(let x=3;x<w;x+=5){const o=(y*w+x)*4;if((d[o]+d[o+1]+d[o+2])/3>150)continue;n++;if(!items.some(t=>x>=t.x-2&&x<=t.x+t.w+2&&y>=t.y-t.h&&y<=t.y+t.h*.3))out++;}
    return n>60&&out/n>.6;
  }catch(e){return false;}
}
/* Après une lecture d'image : lettres abîmées (« 1d) », « ul) », « e. » à la place de « c. », poussières au début) */
function ocrFix(L){
  const cut=(l,n)=>{l.text=l.text.slice(n);l.fl=l.fl.slice(n);l.ci=(l.ci||[]).slice(n);},put=(l,t)=>{l.text=t+l.text;l.fl=[...Array(t.length).fill(l.fl[0]||0),...l.fl];l.ci=[...Array(t.length).fill(0),...(l.ci||[])];};
  const OPT=/^[^A-Za-zÀ-ÿ0-9¿¡(]{0,5}(?:[A-Za-z0-9] )?[^A-Za-zÀ-ÿ0-9¿¡(]{0,3}\(?([A-Za-z0-9®©]{1,2})\s?(\)[.,]?|[.,:](?=\s))\s*(?=\S)/;
  const NUM=/^[^A-Za-zÀ-ÿ0-9¿¡]{0,5}(?:[A-Za-z] )?(\d{1,4})\s?[.,)]\s*(?=[¿¡"«A-ZÁÉÍÓÚÑÀÉ])/;
  let want=0,num=0,out=[];
  L.forEach(l=>{
    const t=l.text;if(t.replace(/[^A-Za-zÀ-ÿ0-9]/g,'').length<3)return;
    const n=t.match(NUM),o=t.match(OPT),isL=o&&/^[a-eA-E]$/.test(o[1]);
    if(n&&!isL&&(+n[1]===num+1||(want!==1&&+n[1]>num&&+n[1]<=num+6)||(!num&&+n[1]<200&&/[¿?]/.test(t)))){cut(l,n[0].length);put(l,n[1]+'. ');num=+n[1];want=0;l._q=1;out.push(l);return;}
    if(o&&(isL||want>0||/\)/.test(o[2]))&&!(/^\d+$/.test(o[1])&&want===0)){
      let k='abcde'.indexOf(o[1].toLowerCase());const pv=out[out.length-1];
      if(isL&&k===want+1&&pv&&pv.page===l.page&&!pv._o&&!pv._q&&want<4){   /* « b) » juste après une ligne sans lettre : cette ligne est la réponse « a) » */
        const g=pv.text.match(/^[^A-Za-zÀ-ÿ0-9¿¡]*(?:[abcdeA-E][yu]?[^A-Za-zÀ-ÿ0-9]*\s+(?=\S{2}))?/)[0].length;
        cut(pv,g);put(pv,'abcde'[want]+') ');pv._o=1;want++;
      }
      if(k<0||k!==want)k=Math.min(want,4);
      if(k===want||isL){l._o=1;cut(l,o[0].length+(l.text.slice(o[0].length).match(/^[—–\-‘'|:;.\s]+/)||[''])[0].length);put(l,'abcde'[k]+') ');want=k+1;out.push(l);return;}
    }
    if(/[¿?]/.test(t)&&want>=3)want=0;
    out.push(l);
  });
  return out;
}
function hasInk(img){const d=img.data;let n=0;for(let k=0;k<d.length;k+=4*97)if((d[k]+d[k+1]+d[k+2])/3<170)n++;return n>30;}
function toLines(items){
  items.sort((a,b)=>a.ln&&b.ln?a.ln-b.ln||a.x-b.x:a.y-b.y||a.x-b.x);
  const groups=[];
  for(const it of items){
    const g=groups.length?groups[groups.length-1]:null;
    if(g&&it.ln?it.ln===g.ln:g&&Math.abs(it.y-g.y)<=Math.max(2,Math.min(it.h,g.h)*.45))g.items.push(it);
    else groups.push({ln:it.ln,y:it.y,h:it.h,page:it.page,ph:it.ph,pw:it.pw,items:[it]});
  }
  return groups.map(g=>{
    g.items.sort((a,b)=>a.x-b.x);
    let text='',fl=[],ci=[],bo=0,bt=0,end=null;
    for(const it of g.items){
      if(end!==null&&(it.ln||it.x-end>it.h*.18)&&!/\s$/.test(text)&&!/^\s/.test(it.str)){text+=' ';fl.push(fl.length&&fl[fl.length-1]&&it.fl[0]?1:0);ci.push(0);}
      text+=it.str;for(let k=0;k<it.str.length;k++){fl.push(it.fl[k]||0);ci.push(it.ci&&it.ci[k]||0);}const nn=it.str.trim().length;bt+=nn;if(it.bo)bo+=nn;end=it.x+it.w;
    }
    return{text,fl,ci,bo:bt?bo/bt:0,page:g.page,y:g.y,h:g.h,x:(g.items.find(i=>i.str.trim())||g.items[0]).x,x1:end,ph:g.ph,pw:g.pw};
  });
}

// ── Découpage en questions / réponses ──
const RX_Q=/^\s*(?:(?:pregunta|question|cuesti[oó]n)\s*(?:n[°º.]?\s*)?)?(\d{1,3}|1[0-8]\d\d|2[1-9]\d\d)\s*(?:[.)](?!\d)\s*|[\-–:]\s+)(.*)$/i;   // v169 : 4 chiffres, sauf ce qui ressemble à une année
const RX_A=/^\s*([*✓✔✅→►]+\s*)?[(\[]?([a-hA-H])\s*(?:[)\]]\s*|[.:\-–]\s+)(.*)$/;
const RX_KEYLINE=/^(?:\s*\d{1,4}\s*[-.):=]?\s*[a-hA-H](?![a-zA-Z])[\s,;.|]*)+$/;
const RX_KEYPAIR=/(\d{1,4})\s*[-.):=]?\s*([a-hA-H])(?![a-zA-Z])/g;
const RX_KEYHEAD=/^\s*(respuestas?|soluci[oó]n(es)?|plantilla|clave|hoja de respuestas|corrig[ée]s?|corrections?|r[ée]ponses?|solutions?|answers?|answer key|grille)\b/i;
const RX_CORR=/^\s*(?:respuesta\s+correcta|respuesta|soluci[oó]n|bonne\s+r[ée]ponse|r[ée]ponse\s+correcte|r[ée]ponse|correcta|correct[e]?|answer)\s*[:=\-]\s*\(?([a-hA-H])\)?(?![a-zA-Z])/i;
const RX_EXPL=/^\s*(?:explicaci[oó]n|justificaci[oó]n|comentario|explication|justification|commentaire|explanation)\s*[:\-]\s*(.*)$/i;
const RX_PAGE=/^\s*(?:p[aá]g(?:ina)?\.?|page)?\s*\d{1,3}\s*(?:(?:\/|de|of|sur)\s*\d{1,3})?\s*$/i;
const RX_MARK_START=/^\s*(?:[*✓✔✅→►]+|\(\s*x\s*\)|\[\s*x\s*\])\s*/i;
const RX_MARK_END=/\s*(?:[*✓✔✅]+|\((?:correcta|correcte|correct|bonne r[ée]ponse|vrai)\))\s*$/i;

function clean(s){return String(s||'').replace(/\s+/g,' ').trim();}
function parse(lines){
  // en-têtes et pieds de page répétés sur plusieurs pages
  const pages=new Set(lines.map(l=>l.page)).size,norm=t=>clean(t).replace(/\d+/g,'#').toLowerCase(),seen=new Map();
  lines.forEach(l=>{const k=norm(l.text);if(k.length>2){if(!seen.has(k))seen.set(k,new Set());seen.get(k).add(l.page);}});
  const noise=l=>{const t=clean(l.text);if(!t||RX_PAGE.test(t))return true;
    if(l.ph&&(l.y<l.ph*.055||l.y>l.ph*.955)&&!RX_Q.test(t)&&!RX_A.test(t))return true;   // marges haute/basse : en-tête, pied de page
    const s=seen.get(norm(t));return pages>=3&&!!s&&s.size>=Math.max(3,Math.ceil(pages*.5))&&t.length<100&&!RX_Q.test(t)&&!RX_A.test(t);};
  // grille de réponses (lignes faites uniquement de « 1-c 2-b … »)
  const key=new Map(),body=[];
  for(const l of lines){
    const t=clean(l.text);
    if(noise(l))continue;
    if(RX_KEYLINE.test(t)){for(const m of t.matchAll(RX_KEYPAIR))key.set(+m[1],m[2].toLowerCase());continue;}
    if(RX_KEYHEAD.test(t)&&!RX_Q.test(t)&&!RX_CORR.test(t)&&(t.length<40||/:\s*\d/.test(t))){for(const m of t.replace(RX_KEYHEAD,'').matchAll(RX_KEYPAIR))key.set(+m[1],m[2].toLowerCase());continue;}
    body.push(l);
  }
  const qs=[];let q=null,a=null,mode='',last=0,prev=null;
  const sub=(l,from)=>({text:l.text.slice(from),fl:l.fl.slice(from)});
  const appendTo=(o,part)=>{if(!part.text.trim())return;if(o.text&&!/\s$/.test(o.text)){o.text+=' ';o.fl.push(0);}o.text+=part.text;o.fl.push(...part.fl);};
  const finish=()=>{if(q&&q.answers.length>=2)qs.push(q);q=null;a=null;mode='';};
  for(const l of body){
    const t=l.text,gap=prev&&prev.page===l.page?(l.y-prev.y)/Math.max(6,prev.h):1;
    const mq=t.match(RX_Q),ma=t.match(RX_A);
    if(mq){
      const n=+mq[1];
      if(!q&&!qs.length||(n>last&&n<=last+3)){
        finish();last=n;
        const from=t.length-mq[2].length;
        q={num:n,text:'',fl:[],answers:[],marked:-1,expl:'',page:l.page};appendTo(q,sub(l,from));mode='q';prev=l;continue;
      }
    }
    if(q&&ma){
      const li=ma[2].toLowerCase().charCodeAt(0)-97;
      if(li===q.answers.length){
        const from=t.length-ma[3].length;
        a={text:'',fl:[],lab:l.fl.slice(0,from),pre:!!ma[1],l0:l};appendTo(a,sub(l,from));q.answers.push(a);mode='a';prev=l;continue;
      }
    }
    const mc=t.match(RX_CORR);
    if(q&&mc){q.marked=mc[1].toLowerCase().charCodeAt(0)-97;prev=l;continue;}
    const me=t.match(RX_EXPL);
    if(q&&me){q.expl=clean(me[1]);mode='e';prev=l;continue;}
    if(!q){prev=l;continue;}
    if(mode==='e'){q.expl=clean(q.expl+' '+t);}
    else if(mode==='a'&&a&&window.kcNoteLine&&window.kcNoteLine(l,a.l0)){q.expl=clean(q.expl+' '+t);mode='e';}   /* v159 : remarque du corrigé */
    else if(mode==='a'&&a){if(gap<2.3)appendTo(a,sub(l,0));}
    else if(mode==='q'){if(gap<3)appendTo(q,sub(l,0));}
    prev=l;
  }
  finish();
  // bonne réponse : surlignage > marqueur > ligne « réponse : c » > grille
  const ratio=x=>{let on=0,tot=0;for(let k=0;k<x.text.length;k++){if(/\s/.test(x.text[k]))continue;tot++;if(x.fl[k])on++;}return tot?on/tot:0;};
  const multi=qs.filter(q=>q.answers.filter(a=>Math.max(ratio(a),avg(a.lab))>=.5).length>1).length;
  const trustHL=!qs.length||multi/qs.length<.6;
  const st={hl:0,mark:0,line:0,key:0,todo:0,warn:0};
  for(const q of qs){
    q.text=clean(q.text);
    q.answers.forEach(a=>{let tx=a.text;a.mark=a.pre||RX_MARK_START.test(tx)||RX_MARK_END.test(tx)||!!(window.kcHasTick&&window.kcHasTick(tx));tx=tx.replace(RX_MARK_START,'').replace(RX_MARK_END,'');a.r=Math.max(ratio(a),avg(a.lab)>=.6?.99:0);a.text=clean(tx);});
    const hl=q.answers.map((a,k)=>[a.r,k]).filter(x=>x[0]>=.5).sort((x,y)=>y[0]-x[0]);
    q.correct=-1;q.warn='';
    if(trustHL&&hl.length&&hl.length<q.answers.length){q.correct=hl[0][1];q.src='hl';if(hl.length>1)q.warn='Plusieurs réponses semblent surlignées : vérifie.';}
    else{
      const mk=q.answers.findIndex(a=>a.mark);
      if(mk>=0){q.correct=mk;q.src='mark';}
      else if(q.marked>=0&&q.marked<q.answers.length){q.correct=q.marked;q.src='line';}
      else if(key.has(q.num)){const li=key.get(q.num).charCodeAt(0)-97;if(li<q.answers.length){q.correct=li;q.src='key';}}
    }
    if(q.correct<0)st.todo++;else st[q.src]++;
    if(q.warn)st.warn++;
    q.answers=q.answers.map(a=>({text:a.text}));delete q.fl;
  }
  return{qs,stats:st};
}
/* ═════════ v100 (2 déc. 2026) : lecteur universel ═════════
   Il part des RÉPONSES (a) b) c) d), « A- », « a. », tirets, puces, ou simples lignes) et remonte jusqu'au début de la question.
   Numéros facultatifs, remis à zéro, « P1. », « 0. »… : testé sur 127 vrais PDF d'examens. */
const RX_L=/^\s*(?:[•●○▪■◦·\-–]\s+)?([*✓✔✅→►☑]+\s*|4\s+(?=[(\[]?[A-Ha-h]\s*[).\-]))?[(\[]?([a-hA-H])\s*(?:[)\]]\s*[.:\-–]?\s*|[.:\-–—]+\s*)(.*)$/;
const RX_BU=/^\s*([-–—•●○▪■◦·.*➢❖✓])\s*(?=\S)(?![-–—.])(.*)$/;
const RX_CORRL=/^\s*(?:la\s+)?(?:respuesta\s*(?:correcta)?|resp\.?|soluci[oó]n|bonne\s+r[ée]ponse|r[ée]ponse\s*(?:correcte)?|rep\.?|correcta|correct[e]?|answer|correction)(?=[\s:=\-–(\[])\s*(?:es\s+(?:la\s+)?|est\s+(?:la\s+)?|is\s+)?[:=\-–]?\s*(?:la\s+)?[(\[]?([a-hA-H])[)\]]?\s*(?:$|[.:,;\-–—)]\s*(.*)$)/i;
const startsUp=t=>/^[\s"'«“(¿¡\-–•*0-9]*[A-ZÁÉÍÓÚÜÑÀÂÇÈÊÎÔ¿¡]/.test(t);
function numOf(t){
  let m=t.match(/^\s*[-•]?\s*(?:pregunta|question|cuesti[oó]n|[ií]tem|ejercicio|qcm)\s*(?:n?[°º.]\s*)?(\d{1,4})\b\s*(?:\/\s*\d+|(?:de|sur)\s+\d+)?\s*(?:\([^)]*\)\s*)?[.:)\-–—]*\s*(.*)$/i)||t.match(/^\s*[PQ]\s?(\d{1,4})\s*[.:)\-–—·]*\s*((?:[¿¡«“"(]?\s*[A-ZÁÉÍÓÚÑ]).*|)$/)||t.match(/^\s*[PQ]\s?(\d{1,4})\s*[.:)\-–—·]+\s*(.*)$/)||t.match(/^\s*(\d{1,3}|1[0-8]\d\d|2[1-9]\d\d)\s*[.)]\s*[-–]\s*(.*)$/)||t.match(/^\s*(\d{1,3}|1[0-8]\d\d|2[1-9]\d\d)\s*(?:[.)](?!\d)|[-–—:](?!\s?\d))\s*(.*)$/)||t.match(/^\s*(\d{1,3})\s+([¿¡«“"]?[A-ZÁÉÍÓÚÑ].*)$/);
  return m?{n:+m[1],rest:m[2]||''}:null;
}
const cutL=(l,a,b)=>({...l,text:l.text.slice(a,b),fl:(l.fl||[]).slice(a,b),ci:(l.ci||[]).slice(a,b),part:a>0?1:0});
/* « a) oui b) non c) … » sur une seule ligne → une ligne par réponse */
function splitInline(l){
  const t=l.text,pos=[];const rx=/(^|\s)[(\[]?([a-hA-H])[)\]]\s*(?=\S)/g;let m;
  while((m=rx.exec(t)))pos.push([m.index+m[1].length,m[2].toLowerCase().charCodeAt(0)-97]);
  const cuts=[];for(let k=0;k<pos.length;k++){const p=pos[k-1],n=pos[k+1];if((p&&p[1]===pos[k][1]-1)||(n&&n[1]===pos[k][1]+1))cuts.push(pos[k][0]);}
  if(!cuts.length){const q=t.match(/^(.{12,}?[?:])\s+([aA][.)]\s*.+)$/);if(q)cuts.push(t.length-q[2].length);}
  if(!cuts.length||(cuts.length===1&&!t.slice(0,cuts[0]).trim()))return[l];
  const out=[];if(t.slice(0,cuts[0]).trim())out.push(cutL(l,0,cuts[0]));
  cuts.forEach((c,k)=>out.push(cutL(l,c,cuts[k+1])));return out;
}
function parseAny(lines){
  const pages=new Set(lines.map(l=>l.page)).size,norm=t=>clean(t).replace(/\d+/g,'#').toLowerCase(),seen=new Map();
  lines.forEach(l=>{const k=norm(l.text);if(k.length>2){if(!seen.has(k))seen.set(k,new Set());seen.get(k).add(l.page);}});
  const B=[],keys=[];let nums=null;
  const addKey=m=>{const i=B.length;let k=keys[keys.length-1];if(!k||i-k.i>3){k={i,map:new Map(),dup:0};keys.push(k);}m.forEach(([n,c])=>{if(k.map.has(n)&&k.map.get(n)!==c)k.dup++;k.map.set(n,c);});brk=1;};
  let brk=0;
  /* corrigé commenté : « 2. C) » « 4. B : parce que… » (au moins 3 lignes comme ça, dans l'ordre) */
  const RX_KC=/^\s*(\d{1,4})\s*[.):\-–]+\s*[(\[]?([a-hA-H])\s*[)\].]?\s*(?:$|[:=→>–—-])/;
  const kc=new Set();{let run=[],ln=0;const fl=()=>{if(run.length>=3)run.forEach(l=>kc.add(l));run=[];};
    lines.forEach((l,i)=>{const m=l.text.match(RX_KC);if(!m)return;const n=+m[1];if(run.length&&(n<=ln||n>ln+4||i-run._i>14))fl();run.push(l);run._i=i;ln=n;});fl();}
  for(const l0 of lines){
    const t=clean(l0.text);if(!t)continue;
    const num=numOf(t),opt=RX_L.test(t);
    if(kc.has(l0)&&!RX_KEYLINE.test(t)){const m=t.match(RX_KC);addKey([[+m[1],m[2].toLowerCase()]]);continue;}
    if(/^(?:respuestas?|soluciones|soluci[oó]n|corrig[ée]s?|corrections?|r[ée]ponses?)\s*:?$/i.test(t)){brk=1;continue;}
    if(RX_KEYLINE.test(t)&&(t.match(RX_KEYPAIR)||[]).length>=(t.length<9?1:2)){addKey([...t.matchAll(RX_KEYPAIR)].map(m=>[+m[1],m[2].toLowerCase()]));continue;}
    if(RX_KEYHEAD.test(t)&&!num&&!RX_CORRL.test(t)&&(t.match(RX_KEYPAIR)||[]).length>=3){addKey([...t.matchAll(RX_KEYPAIR)].map(m=>[+m[1],m[2].toLowerCase()]));continue;}
    /* grille en 2 lignes : « 1 2 3 4 » puis « a c b d » */
    if(/^(?:\d{1,4}[\s.)]+){3,}\d{1,4}[\s.)]*$/.test(t)){nums=t.match(/\d+/g).map(Number);continue;}
    if(nums&&/^(?:[a-hA-H][\s.)]+){2,}[a-hA-H][\s.)]*$/.test(t)){const L=t.match(/[a-hA-H]/g);if(/^([a-hA-H])[\s.)]+(?:\1[\s.)]*)+$/i.test(t))continue;if(L.length===nums.length)addKey(L.map((c,k)=>[nums[k],c.toLowerCase()]));nums=null;continue;}
    if(/^([a-hA-H])[\s.)]+(?:\1[\s.)]*){3,}$/i.test(t))continue;   /* grille vide à remplir : « a a a a a » */
    nums=null;
    if(RX_PAGE.test(t)&&!(num&&num.rest))continue;
    if(/^\s*\d{1,3}\s*\|\s*p\s*[aá]\s*g/i.test(t))continue;
    if(l0.ph&&(l0.y<l0.ph*.045||l0.y>l0.ph*.96)&&!num&&!opt)continue;
    const s=seen.get(norm(t));
    if(pages>=3&&s&&s.size>=Math.max(3,Math.ceil(pages*.5))&&t.length<100&&!opt&&!(num&&num.rest.length>12)&&!/^(todas|ninguna|toutes|aucune|señal|indi|marca|respecto)/i.test(t))continue;
    {const sp=splitInline(l0);if(brk){sp[0]={...sp[0],brk:1};brk=0;}B.push(...sp);}
  }
  const N=B.length;if(!N)return{qs:[],stats:{hl:0,mark:0,line:0,key:0,todo:0,warn:0}};
  B.forEach((l,i)=>{l.t=clean(l.text);l.num=numOf(l.t);});
  const widths=B.map(l=>l.x1||0).sort((a,b)=>a-b),full=widths[Math.floor(widths.length*.9)]||0;
  /* écart avec la ligne du dessus, en hauteurs de ligne (1 = normal) ; -1 = nouvelle page */
  const dys=[];for(let i=1;i<N;i++)if(B[i].page===B[i-1].page&&B[i].y>B[i-1].y+1){const d=(B[i].y-B[i-1].y)/Math.max(6,Math.min(B[i].h,B[i-1].h));if(d<4)dys.push(d);}
  dys.sort((a,b)=>a-b);const pitch=Math.max(.9,dys[Math.floor(dys.length*.3)]||1.2);
  const gapOf=i=>{if(i&&B[i].brk)return 9;if(!i||B[i].page!==B[i-1].page)return -1;return (B[i].y-B[i-1].y)/Math.max(6,Math.min(B[i].h,B[i-1].h))/pitch;};
  const fullPrev=i=>i>0&&(B[i-1].x1||0)>=full*.86;
  /* ── étiquettes ── */
  const lab=B.map(l=>{const m=l.text.match(RX_L);return m?{li:m[2].toLowerCase().charCodeAt(0)-97,from:l.text.length-m[3].length,mark:!!m[1]}:null;});
  const build=()=>{
    const gs=[];let g=null;
    for(let i=0;i<N;i++){const L=lab[i];if(!L)continue;
      if(L.li===0){if(g&&g.o.length===1)gs.pop();g={o:[{i,...L}],next:1,base:0};gs.push(g);continue;}
      if(!g)continue;const la=g.o[g.o.length-1];
      if(i-la.i>16||B[i].page-B[la.i].page>1)continue;
      /* Word a continué la liste : question suivante avec e) f) g) h) */
      if(L.li===g.next&&g.o.length>=2&&g.next-g.base>=3&&B.slice(la.i+1,i).some(l=>l.num&&l.num.rest.length>8&&startsUp(l.num.rest))){g={o:[{i,...L}],next:L.li+1,base:L.li};gs.push(g);continue;}
      if(L.li===g.next||L.li===g.next+1){g.o.push({i,...L});g.next=L.li+1;}
      else if(L.li===g.next-1&&g.o.length>=2&&g.o.length<=4&&L.li>=2&&i-la.i<=3&&!B.slice(la.i+1,i).some(l=>l.num||/[?:]$/.test(l.t))){g.o.push({i,...L});g.next++;}   /* « c) c) » : lettre répétée par erreur */
    }
    return gs.filter(g=>g.o.length>=2);
  };
  let G=build();
  /* ── réponses sans lettre : puces / tirets, puis simples lignes ── */
  const cov=new Uint8Array(N);G.forEach(g=>{for(let i=g.o[0].i;i<=g.o[g.o.length-1].i;i++)cov[i]=1;});
  const synth=(idx,froms)=>idx.forEach((i,k)=>{lab[i]={li:k,from:froms?froms[k]:0,mark:/^\s*[✓✔✅☑*]/.test(B[i].text),syn:1};});
  let nSyn=0;
  for(let i=0;i<N;i++){
    if(cov[i]||lab[i]&&lab[i].syn)continue;const m=B[i].text.match(RX_BU);if(!m||B[i].num)continue;
    const ch=m[1],run=[i],fr=[B[i].text.length-m[2].length];let k=i+1;
    for(;k<N&&!cov[k];k++){
      const mk=B[k].text.match(RX_BU);
      if(mk&&mk[1]===ch&&Math.abs(B[k].x-B[i].x)<14&&!(gapOf(k)>2.6)){run.push(k);fr.push(B[k].text.length-mk[2].length);continue;}
      if(mk||B[k].num)break;
      const gp=gapOf(k);
      if(gp>1.45||B[k].x<B[i].x-12||(B[k].x<B[i].x+9&&startsUp(B[k].t)&&!fullPrev(k)))break;
      if(k-run[run.length-1]>6)break;
    }
    if(run.length>=3&&run.length<=7&&i>0){synth(run,fr);nSyn++;}
    i=Math.max(i,run[run.length-1]);
  }
  if(nSyn){G=build();cov.fill(0);G.forEach(g=>{for(let i=g.o[0].i;i<=g.o[g.o.length-1].i;i++)cov[i]=1;});}
  /* blocs : « question / réponse / réponse / réponse / réponse » sans rien devant, séparés par un blanc */
  {const cand=[];let s=0;
    for(let i=1;i<=N;i++){
      const brk=i===N||cov[i]||cov[i-1]||gapOf(i)>1.55||(B[i].num&&B[i].num.rest.length>8);
      if(!brk)continue;
      if(i-s>=4&&!cov[s]){
        const par=[];for(let k=s;k<i;k++){const ind=B[k].x>B[s].x+14;if(k===s||(ind&&par.length===1&&!(B[par[0].i].x>B[s].x+14))||(startsUp(B[k].t)&&!fullPrev(k)))par.push({i:k});}
        const hl=par.slice(1).filter(p=>{const f=B[p.i].fl||[];return f.length&&f.filter(Boolean).length/f.length>.5;}).length;
        const q0=B.slice(s,par[1]?par[1].i:s+1).map(l=>l.t).join(' '),asks=B[s].num||/[?:]$/.test(q0)||/correct|fals|se[ñn]al|indi(ca|que)|marca|respecto|cu[aá]l|qu[eé]\b/i.test(q0);
        if(asks&&!par.slice(1).some(p=>/\?$/.test(B[p.i].t))&&par.length>=4&&par.length<=6&&(par.length===5||hl===1))cand.push(par.slice(1).map(p=>p.i));
      }
      s=i;while(s<N&&cov[s])s++;if(s>i)i=s;
    }
    if(cand.length>=2){cand.forEach(c=>synth(c));G=build();}
  }
  /* ── question au-dessus de chaque groupe ── */
  const RX_ASK=/^[\s\-–•"«]*(?:¿|se[ñn]al|indi(?:ca|que)|marca|elij|elige|diga|cu[aá]l|qu[eé]\b|respecto|con respecto|seg[uú]n|sobre |en (?:la|el|un|una|los|las|caso|relaci)|paciente|un paciente|durante|entre |de los|de las|quelle?s?\b|parmi|concernant|laquelle|lequel|tema\s*\d|la correcta|la falsa)/i;
  const isCorr=i=>RX_CORRL.test(B[i].t)&&!lab[i];
  const qs=[];let lastNum=0;
  G.forEach((g,gi)=>{
    const prev=gi?G[gi-1]:null,p0=prev?prev.o[prev.o.length-1].i+1:0,f=g.o[0].i,optX=prev?B[prev.o[prev.o.length-1].i].x:B[f].x;
    let p=p0;for(let k=p0;k<f;k++)if(isCorr(k))p=k+1;
    const C=[];
    for(let k=p;k<f;k++){
      const c=B[k],gp=gapOf(k),up=startsUp(c.t);let s=0;
      if(c.num)s+=c.num.n===lastNum+1?8:c.num.rest.length<3&&!/pregunta|question/i.test(c.t)?3:6;
      if(gp>1.4)s+=3;if(gp>1.8)s+=1;if(gp===-1)s+=1;
      if(prev){if(c.x<optX-4)s+=3;else if(c.x>optX+4&&!c.num)s-=4;}
      if(!up&&!c.num)s-=4;
      if(k>0&&!fullPrev(k))s+=2;else if(gp<1.4&&gp>=0)s-=1;
      if(RX_ASK.test(c.t))s+=1.5;
      if(k>0&&/[.!?)]$/.test(B[k-1].t))s+=.5;
      if(/^tema\s*\d+\s*:?$/i.test(c.t)||/^(?:bloque|examen|annales?|exam)\b/i.test(c.t)&&c.t.length<60)s-=3;
      C.push([k,s]);
    }
    let st=f;
    if(C.length){
      let best=C[0];C.forEach(c=>{if(prev?c[1]>best[1]:c[1]>=best[1])best=c;});
      st=best[0];
      if(best[1]<2.5&&prev)st=C.find(c=>startsUp(B[c[0]].t)&&!fullPrev(c[0]))?C.find(c=>startsUp(B[c[0]].t)&&!fullPrev(c[0]))[0]:C[0][0];
      /* « 2. … » sans réponses puis « 4. … » : c'est la dernière la bonne ; un titre seul (« Elisa », « Tema 9 ») ne fait pas partie de la question */
      for(const [k,s] of C){if(k<=st)continue;
        const a=B[st],b=B[k],head=B.slice(st,k).map(l=>l.t).join(' ');
        if(a.num&&b.num&&b.num.n>a.num.n&&b.num.n<=a.num.n+8&&b.num.rest.length>8&&(gapOf(k)>1.35||(startsUp(b.num.rest)&&!fullPrev(k)&&!C.some(c=>c[0]>=st&&B[c[0]].num&&B[c[0]].num.n===1&&c[0]!==st))))st=k;
        else if(!a.num&&(b.num?b.num.rest.length>8:gapOf(k)>1.4)&&head.length<70&&!/[?:]$/.test(head)&&!RX_ASK.test(head)&&s>=3)st=k;}
    }
    /* fin de la dernière réponse du groupe d'avant */
    if(prev)prev.end=Math.min(st,f);
    if(f-st>26)st=f-12;
    g.st=st;g.f=f;g.after=p;
    for(let k=st;k<f;k++)if(B[k].num){lastNum=B[k].num.n;g.n=lastNum;break;}
  });
  if(G.length)G[G.length-1].end=N;
  const join=L=>{const o={text:'',fl:[],ci:[],bo:0,bt:0};L.forEach(l=>{if(!l.text.trim())return;if(o.text&&!/\s$/.test(o.text)){o.text+=' ';o.fl.push(0);o.ci.push(0);}o.text+=l.text;for(let k=0;k<l.text.length;k++){o.fl.push((l.fl||[])[k]||0);o.ci.push((l.ci||[])[k]||0);}const n=l.text.trim().length;o.bt+=n;o.bo+=(l.bo||0)*n;});return o;};
  G.forEach((g,gi)=>{
    const q={num:g.n||gi+1,_n:g.n,answers:[],marked:-1,expl:'',page:B[g.st]?B[g.st].page:1,_i:g.f};
    let T=B.slice(g.st,g.f);
    if(T.length&&T[0].num){const r=T[0].num.rest,l=T[0];const at=r?l.text.lastIndexOf(r):l.text.length;T=[at>=0?cutL(l,at):{...l,text:r,fl:[],ci:[]},...T.slice(1)];}
    q.text=clean(join(T).text).replace(/^[\-–•·]\s*(?=\S)/,'').replace(/\s*[✓✔✅]\s*$/,'');
    g.o.forEach((o,k)=>{
      const nx=g.o[k+1]?g.o[k+1].i:g.end,L=[cutL(B[o.i],o.from)];let ex=false;
      for(let i=o.i+1;i<nx;i++){
        const mc=B[i].t.match(RX_CORRL);
        if(mc&&!lab[i]){q.marked=mc[1].toLowerCase().charCodeAt(0)-97;if(mc[2])q.expl=clean(mc[2]);ex=true;continue;}
        const me=B[i].t.match(RX_EXPL);if(me){q.expl=clean(me[1]);ex=true;continue;}
        if(ex){if(gapOf(i)<=1.5)q.expl=clean(q.expl+' '+B[i].t);continue;}
        if(/^n\s+[A-ZÁÉÍÓÚ¿]/.test(B[i].t)){q.expl=clean(B[i].t.slice(2));ex=true;continue;}   /* « ■ explication » (puce d'une police de symboles) */
        if(window.kcNoteLine&&window.kcNoteLine(B[i],B[o.i])){q.expl=clean((q.expl||'')+' '+B[i].t);ex=true;continue;}   /* v159 : remarque du corrigé */
        if(!g.o[k+1]&&(gapOf(i)>1.7||(i-o.i>7)))break;
        if(gapOf(i)>3.2&&!g.o[k+1])break;
        L.push(B[i]);
      }
      const a=join(L);a.mark=o.mark;a.lab=(B[o.i].fl||[]).slice(0,o.from);q.answers.push(a);
    });
    const vide=q.answers.filter(a=>clean(a.text).replace(/[.…\-–\s]/g,'').length<1).length;
    if((q.text.length>=4||q.answers.length>=3)&&q.answers.length<=9&&q.answers.length-vide>=2)qs.push(q);
  });
  qs.forEach(q=>{if(q.text.length<4)q.text='Question '+q.num+' (énoncé non trouvé)';});
  return decide(qs,keys);
}
function decide(qs,keys){
  const rat=(x,k)=>{const F=x[k]||[];let on=0,tot=0;for(let i=0;i<x.text.length;i++){if(/\s/.test(x.text[i]))continue;tot++;if(F[i])on++;}return tot?on/tot:0;};
  const hue=x=>{const c=[0,0,0,0];(x.ci||[]).forEach(v=>c[v]++);return c[2]>c[1]&&c[2]>c[3]?2:c[1]>c[3]?1:3;};
  const st={hl:0,mark:0,line:0,key:0,color:0,bold:0,todo:0,warn:0};
  qs.forEach(q=>q.answers.forEach(a=>{let tx=a.text;a.mark=a.mark||RX_MARK_START.test(tx)||RX_MARK_END.test(tx)||!!(window.kcHasTick&&window.kcHasTick(tx));a.r=Math.max(rat(a,'fl'),avg(a.lab)>=.6?.99:0);a.c=rat(a,'ci');a.b=a.bt?a.bo/a.bt:0;a.hu=hue(a);
    a.text=clean(tx.replace(RX_MARK_START,'').replace(RX_MARK_END,''));}));
  const one=(q,f)=>{const k=q.answers.map((a,i)=>[f(a),i]).filter(x=>x[0]);return k.length===1?k[0][1]:-1;};
  const n=qs.length||1,share=f=>qs.filter(q=>one(q,f)>=0).length,many=f=>qs.filter(q=>q.answers.filter(f).length>1).length;
  const isHl=a=>a.r>=.5,isCo=a=>a.c>=.5,isBo=a=>a.b>=.6;
  const tHl=many(isHl)<=share(isHl)*1.5,tCo=share(isCo)>=2&&many(isCo)<share(isCo)*.6,tBo=share(isBo)>=Math.max(3,n*.25)&&many(isBo)<share(isBo)*.3,tMk=share(a=>a.mark)>=many(a=>a.mark);
  /* grilles de réponses : chacune ne vaut que pour la série de questions qui la précède (plusieurs examens dans un PDF) ; en cas de doute, rien (mieux vaut « à vérifier » que faux) */
  const ser=[];qs.forEach((q,i)=>{const z=ser[ser.length-1],n1=q._n||0;if(!z||(n1&&n1<=3&&n1<=z.last)){ser.push({q:[q],last:n1});}else{z.q.push(q);if(n1>z.last)z.last=n1;}});
  keys.forEach(k=>{if(k.dup>1||k.map.size<Math.min(3,qs.length))return;
    const cov=z=>{const ns=new Map();z.q.forEach(q=>{if(q._n)ns.set(q._n,(ns.get(q._n)||0)+1);});const hit=[...k.map.keys()].filter(x=>ns.get(x)===1).length;return hit/Math.max(k.map.size,ns.size,1);};
    let C=ser.filter(z=>z.q[0]._i<=k.i&&!z.k).slice(-3).reverse();if(!C.length&&ser.length===1)C=ser.filter(z=>!z.k);
    const z=C.find(z=>cov(z)>=.6);if(!z)return;z.k=k;
    const cnt=new Map();z.q.forEach(q=>cnt.set(q._n,(cnt.get(q._n)||0)+1));
    z.q.forEach(q=>{if(q._n&&cnt.get(q._n)===1&&k.map.has(q._n))q._k=k.map.get(q._n);});});
  /* une grille qui contredit le surlignage / le gras du document n'est pas la bonne grille */
  {let ok=0,ko=0;qs.forEach(q=>{if(!q._k)return;const k=q._k.charCodeAt(0)-97,v=[tHl?one(q,isHl):-1,tCo?one(q,isCo):-1,tBo?one(q,isBo):-1].find(x=>x>=0);if(v===undefined)return;v===k?ok++:ko++;});if(ko>=3&&ko>ok*.5)qs.forEach(q=>{delete q._k;});}
  for(const q of qs){
    q.correct=-1;q.warn='';const A=q.answers;
    const hl=A.map((a,k)=>[a.r,k]).filter(x=>x[0]>=.5).sort((x,y)=>y[0]-x[0]);
    const set=(k,s)=>{if(q.correct<0&&k>=0&&k<A.length){q.correct=k;q.src=s;}};
    if(tHl&&hl.length===1)set(hl[0][1],'hl');
    if(q.marked>=0)set(q.marked,'line');
    if(tMk)set(one(q,a=>a.mark),'mark');
    if(tCo){set(one(q,isCo),'color');if(q.correct<0){const gr=A.map((a,k)=>isCo(a)&&a.hu===2?k:-1).filter(k=>k>=0);if(gr.length===1&&A.filter(isCo).length<A.length)set(gr[0],'color');}}
    if(tHl&&hl.length>1&&hl.length<A.length){set(hl[0][1],'hl');if(q.src==='hl')q.warn='Plusieurs réponses semblent surlignées : vérifie.';}
    if(q._k)set(q._k.charCodeAt(0)-97,'key');
    if(tBo)set(one(q,isBo),'bold');
    if(q.correct>=0&&!q.warn&&[tHl&&hl.length===1?hl[0][1]:-1,q.marked,q._k?q._k.charCodeAt(0)-97:-1,tCo?one(q,isCo):-1].some(k=>k>=0&&k<A.length&&k!==q.correct))q.warn='Le PDF donne deux réponses différentes pour cette question : vérifie.';
    if(q.correct<0)st.todo++;else st[q.src]++;
    if(q.warn)st.warn++;
    q.answers=A.map(a=>({text:a.text||'…'}));delete q._i;delete q._n;delete q._k;
  }
  return{qs,stats:st,via:'any'};
}
/* v99 / v100 : trois lecteurs ; on garde celui qui trouve le plus de questions complètes (le lecteur « annale propre » gagne à égalité : il connaît « Cours : p. 12 ») */
function analyse(lines){
  let E0=null;const r=analyse0(lines,e=>{E0=e;});
  /* v224 : les thèmes écrits dans l'annale (gros titres) → une rubrique par thème, comme pour une annale reliée à un cours */
  try{const S=E0&&E0.secs||[];if(S.length>1&&window.kcAnnThemeMap){const of=window.kcAnnThemeMap(E0);r.qs.forEach(q=>{const s=q.sec!=null?q.sec:of(q.text,q.correct>=0&&q.answers[q.correct]);if(s!=null)q.sec=s;});r.qs.secs=S.filter(s=>r.qs.some(q=>q.sec===s.i)).map(s=>({i:s.i,title:s.title}));}}catch(e){console.warn('[annale-import] thèmes',e);}
  return r;
}
function analyse0(lines,seen){
  const r=parse(lines),full=L=>L.filter(q=>q.answers.length>=2&&clean(q.text).length>3).length,good=L=>L.filter(q=>q.correct>=0&&q.answers.length>=2).length,sc=L=>full(L)+good(L)*.6;
  let E=null,U=null;try{E=window._caEngine&&window._caEngine.parseAnnale(lines);if(E)seen(E);}catch(e){console.warn('[annale-import]',e);}
  try{U=parseAny(lines);}catch(e){console.warn('[annale-import]',e);}
  const su=U?sc(U.qs):0,sr=sc(r.qs),se=E?sc(E):0;
  if(E&&E.length&&se>=Math.max(su,sr)*.94&&(E.some(q=>q.coursP&&q.coursP.length)||se>Math.max(su,sr)))return unNote(fromDoc(E));
  if(U&&su>=sr)return unNote(U);
  return unNote(r);
}
const unNote=r=>{try{if(window.kcAnsFix)r.qs.forEach(q=>{const c=window._caEngine.ansCut;if(q.text&&window.kcHasTick&&window.kcHasTick(q.text))q.text=window.kcNoTick(q.text).trim()||q.text;q.answers.forEach(a=>{const x=c(a.text);if(x){a.text=x.t;if(x.note)q.expl=clean((q.expl||'')+' '+x.note);}});});}catch(e){}return r;};
function fromDoc(E){
  const st={hl:0,mark:0,line:0,key:0,doc:0,todo:0,warn:0};
  const qs=E.map(q=>{
    const one=q.answers.length<2,ex=[];
    const nt=q.note&&window._caEngine&&window._caEngine.cleanNote?window._caEngine.cleanNote({},q.note):'';if(nt)ex.push(nt);else if(q.deduced)ex.push('Réponse déduite du cours');
    if(q.nic)ex.push('Pas dans le cours'+(q.correct>=0?' : réponse probable':''));
    if(q.coursP&&q.coursP.length)ex.push('Cours : p. '+q.coursP.join(', '));
    if(!one){if(q.correct<0)st.todo++;else st.doc++;}
    return {num:q.num,text:q.text,answers:q.answers.map(a=>({text:a})),correct:one?-1:q.correct,one,warn:'',expl:ex.join(' · '),page:q.page,sec:q.sec};
  });
  return {qs,stats:st,via:'doc'};
}
/* ── v100 : aide de l'IA gratuite (Gemini) : proposer les réponses manquantes, ou relire un scan ── */
async function aiAnswers(){
  if(BUSY||!window.KAI||!(await KAI.ensureKey()))return;
  const T=QS.map((q,i)=>({q,i})).filter(o=>isTodo(o.q)),b=document.querySelector('#modal-apdf [data-act="ai"]');if(!T.length)return;
  BUSY=true;if(b){b.disabled=true;}
  let done=0,err='';
  for(let k=0;k<T.length;k+=25){
    if(b)b.innerHTML=`<span class="ms">hourglass_top</span>L’IA réfléchit… ${k} / ${T.length}`;
    const P=T.slice(k,k+25),txt=P.map(o=>`#${o.i}\n${o.q.text}\n${o.q.answers.map((a,j)=>'abcdefgh'[j]+') '+a.text).join('\n')}`).join('\n\n');
    try{
      const R=await KAI.ask({temperature:0,think:'medium',json:true,system:'Tu corriges des QCM universitaires de santé. Pour chaque question (#numéro), donne la lettre de la seule meilleure réponse. Si tu n’es pas sûr, mets r à "".',
        schema:{type:'ARRAY',items:{type:'OBJECT',properties:{n:{type:'INTEGER'},r:{type:'STRING'}},required:['n','r']}},contents:[{role:'user',parts:[{text:txt}]}]});
      (Array.isArray(R)?R:[]).forEach(r=>{const o=P.find(x=>x.i===+r.n),j='abcdefgh'.indexOf(String(r.r||'?').trim().toLowerCase()[0]||'?');
        if(o&&j>=0&&j<o.q.answers.length&&o.q.correct<0){o.q.correct=j;o.q.warn='Réponse proposée par l’IA : à vérifier';done++;}});
    }catch(e){err=e.message||'erreur';break;}
  }
  BUSY=false;const nm=$('apdf-name')&&$('apdf-name').value;showReview();if(nm&&$('apdf-name'))$('apdf-name').value=nm;
  notify(done?`${done} réponse${done>1?'s':''} proposée${done>1?'s':''} par l’IA`:'L’IA n’a rien trouvé'+(err?' : '+err:''),done?'ok':'err');
}
async function aiRead(){
  if(BUSY||!FILE||!window.KAI||!(await KAI.ensureKey()))return;
  const f=FILE;BUSY=true;showProgress('L’IA lit ton document (30 secondes à 2 minutes)…',45);
  try{
    const img=/^image\//.test(f.type||'');if(f.size>14*1024*1024)throw new Error('ce fichier est trop lourd pour l’IA (14 Mo maximum)');
    let part;if(img){const a=new Uint8Array(await f.arrayBuffer());let z='';for(let i=0;i<a.length;i+=32768)z+=String.fromCharCode.apply(null,a.subarray(i,i+32768));part={inline_data:{mime_type:f.type,data:btoa(z)}};}
    else part=(await KAI.pdfPart(f)).part;
    const R=await KAI.ask({temperature:0,think:'minimal',json:true,system:'Tu recopies des QCM d’un document, mot pour mot, dans la langue du document, sans traduire ni inventer. Corrige seulement les fautes évidentes de numérisation.',
      schema:{type:'ARRAY',items:{type:'OBJECT',properties:{question:{type:'STRING'},answers:{type:'ARRAY',items:{type:'STRING'}},correct:{type:'INTEGER'}},required:['question','answers','correct']}},
      contents:[{role:'user',parts:[part,{text:'Recopie toutes les questions à choix multiples de ce document, dans l’ordre. « answers » : les réponses sans leur lettre. « correct » : position (0 = première) de la réponse marquée comme bonne dans le document (entourée, cochée, surlignée, en couleur, en gras, grille de correction) ; −1 si le document ne l’indique pas.'}]}],
      onStatus:t=>{if(t&&$('apdf-plabel'))$('apdf-plabel').textContent=t;}});
    const L=(Array.isArray(R)?R:[]).filter(q=>q&&clean(q.question)&&Array.isArray(q.answers)&&q.answers.filter(a=>clean(a)).length>1);
    if(!L.length)throw new Error('l’IA n’a trouvé aucun QCM dans ce document');
    QS=L.map((q,i)=>{const A=q.answers.map(a=>clean(a)).filter(Boolean).slice(0,8),c=Number.isInteger(q.correct)&&q.correct>=0&&q.correct<A.length?q.correct:-1;return{num:i+1,text:clean(q.question),answers:A.map(t=>({text:t})),correct:c,one:false,warn:'',expl:''};});
    STATS={hl:0,mark:0,line:0,key:0,doc:QS.filter(q=>q.correct>=0).length,ai:1};
    BUSY=false;showReview();
  }catch(e){BUSY=false;const m='Lecture par l’IA : '+(e.message||'erreur');if(QS.length){showReview();notify(m,'err');}else showDrop(m,true);}
}
function avg(arr){if(!arr||!arr.length)return 0;let s=0;for(const v of arr)s+=v;return s/arr.length;}

// ── Aperçu ──
const isTodo=q=>!q.del&&!q.one&&q.correct<0;   /* q.one : une seule réponse dans le PDF, pas de QCM possible */
function showReview(){
  const todo=QS.filter(isTodo).length,ok=QS.filter(q=>!q.del&&q.correct>=0).length,one=QS.filter(q=>q.one&&!q.del).length,src=[];
  if(STATS.hl)src.push(`${STATS.hl} par surlignage`);if(STATS.mark)src.push(`${STATS.mark} par astérisque`);if(STATS.line)src.push(`${STATS.line} par « réponse : … »`);if(STATS.key)src.push(`${STATS.key} par la grille`);if(STATS.color)src.push(`${STATS.color} par la couleur du texte`);if(STATS.bold)src.push(`${STATS.bold} par le gras`);if(STATS.doc)src.push('dans le PDF');
  const name=FILE?FILE.name.replace(/\.(pdf|png|jpe?g|webp)$/i,'').replace(/[_]+/g,' ').trim():'Annale';
  $('apdf-body').innerHTML=`
    <div class="apdf-sum">
      <div class="apdf-chip ok"><span class="ms">task_alt</span><b>${ok}</b> question${ok>1?'s':''} prête${ok>1?'s':''}</div>
      ${(QS.secs||[]).length>1?`<div class="apdf-chip"><span class="ms">bookmark</span><b>${QS.secs.length}</b> thèmes trouvés</div>`:''}
      ${todo?`<button type="button" class="apdf-chip todo" data-act="todo" title="Aller à la prochaine"><span class="ms">help</span><b>${todo}</b> à vérifier</button>`:''}
      ${src.length?`<small>Bonnes réponses trouvées ${esc(src.join(', '))}.${one?` ${one} question${one>1?'s n’ont':' n’a'} qu’une seule réponse dans le PDF : pas de QCM possible, ignorée${one>1?'s':''}.`:''}</small>`:''}
      ${STATS.ocr?`<small>${STATS.ocr} page${STATS.ocr>1?'s':''} scannée${STATS.ocr>1?'s':''} : le texte a été lu sur l’image, relis les questions avant de valider.</small>`:''}
      ${window.KAI&&todo?`<button type="button" class="apdf-chip ai" data-act="ai" title="IA gratuite de Google : propose la bonne réponse des questions en orange"><span class="ms">auto_awesome</span>Proposer les réponses manquantes</button>`:''}${window.KAI&&STATS.ocr?`<button type="button" class="apdf-chip ai" data-act="airead" title="L’IA relit les images : plus précis qu’une lecture automatique"><span class="ms">document_scanner</span>Mieux lire avec l’IA</button>`:''}
    </div>
    <label class="apdf-name"><span>Nom de l’annale</span><input id="apdf-name" maxlength="80" value="${esc(name)}"></label>
    <div class="apdf-list" id="apdf-list">${QS.map((q,i)=>{const s=(QS.secs||[]).length>1&&(!i||QS[i-1].sec!==q.sec)&&QS.secs.find(x=>x.i===q.sec);return (s?`<h4 class="apdf-th" translate="no">${esc(s.title||'Thème '+s.i)}</h4>`:'')+card(q,i);}).join('')}</div>
    <div class="apdf-foot">
      <small id="apdf-skip">${todo?`Clique sur la bonne réponse des questions en orange (sinon elles seront ignorées).`:'Tout est prêt ! Tu peux cliquer sur une autre réponse pour corriger.'}</small>
      <div class="apdf-actions">
        <button class="btn btn-p" data-act="save" data-mode="exam"><span class="ms">timer</span>Mode concours</button>
        <button class="btn btn-g" data-act="save" data-mode="train"><span class="ms">school</span>Entraînement</button>
        <button class="btn btn-g" data-act="save" data-mode="none"><span class="ms">save</span>Enregistrer</button>
      </div>
      <small class="apdf-hint">Concours : +1 bonne réponse, −⅓ erreur, note sur 10. Entraînement : correction à chaque question.</small>
    </div>`;
}
function card(q,i){
  if(q.del)return `<div class="apdf-q gone" data-i="${i}"><span>Question ${q.num} retirée</span><button class="apdf-undo" data-act="undel" data-i="${i}">Remettre</button></div>`;
  const L='abcdefgh';
  return `<div class="apdf-q${isTodo(q)?' todo':''}" data-i="${i}">
    <div class="apdf-qh"><b>${q.num}.</b><span>${esc(q.text)}</span><button class="apdf-del" data-act="del" data-i="${i}" title="Retirer cette question" aria-label="Retirer"><span class="ms">close</span></button></div>
    <div class="apdf-as">${q.answers.map((a,k)=>`<button class="apdf-a${k===q.correct?' ok':''}" data-act="set" data-i="${i}" data-k="${k}"><b>${L[k]})</b><span>${esc(a.text)}</span>${k===q.correct?'<span class="ms">check</span>':''}</button>`).join('')}</div>
    ${q.one?'<small class="apdf-warn"><span class="ms">info</span>Une seule réponse dans le PDF : question ignorée</small>':q.correct<0?'<small class="apdf-warn"><span class="ms">touch_app</span>Clique sur la bonne réponse</small>':q.warn?`<small class="apdf-warn"><span class="ms">warning</span>${esc(q.warn)}</small>`:''}
  </div>`;
}
function refreshCard(i){
  const el=document.querySelector(`#apdf-list .apdf-q[data-i="${i}"]`);if(!el)return;
  const tmp=document.createElement('div');tmp.innerHTML=card(QS[i],i);el.replaceWith(tmp.firstElementChild);
  const todo=QS.filter(isTodo).length,ok=QS.filter(q=>!q.del&&q.correct>=0).length;
  const sum=document.querySelector('.apdf-sum');
  if(sum){sum.querySelector('.apdf-chip.ok').innerHTML=`<span class="ms">task_alt</span><b>${ok}</b> question${ok>1?'s':''} prête${ok>1?'s':''}`;const td=sum.querySelector('.apdf-chip.todo');if(td){if(todo)td.innerHTML=`<span class="ms">help</span><b>${todo}</b> à vérifier`;else td.remove();}}
  const sk=$('apdf-skip');if(sk)sk.textContent=todo?'Clique sur la bonne réponse des questions en orange (sinon elles seront ignorées).':'Tout est prêt ! Tu peux cliquer sur une autre réponse pour corriger.';
}
function onClick(e){
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,i=+b.dataset.i;
  if(act==='close')close();
  else if(act==='photos'){close();window.kcPhotosOpen();}
  else if(act==='todo'){const el=document.querySelector('#apdf-list .apdf-q.todo');if(el)el.scrollIntoView({block:'center'});}
  else if(act==='set'){if(QS[i].one)return;QS[i].correct=+b.dataset.k;QS[i].warn='';refreshCard(i);}
  else if(act==='del'){QS[i].del=true;refreshCard(i);}
  else if(act==='undel'){QS[i].del=false;refreshCard(i);}
  else if(act==='ai')aiAnswers();
  else if(act==='airead')aiRead();
  else if(act==='sujet')asSubject();
  else if(act==='save')save(b.dataset.mode);
}

// ── Création de l'annale + QCM ──
function save(mode){
  const keep=QS.filter(q=>!q.del&&q.correct>=0&&q.answers.length>=2);
  if(!keep.length){notify('Choisis au moins une bonne réponse avant de continuer.','err');return;}
  const name=clean($('apdf-name')&&$('apdf-name').value)||'Annale';
  const fid=uid(),cid=uid();
  folders.push({id:fid,name,color:'#5B8DEF',icon:'📄',isAnnale:true});
  /* v224 : un thème = une rubrique (avant : tout dans un seul bloc, donc pas de choix des thèmes dans « Réviser ») */
  const T=(QS.secs||[]).filter(s=>keep.some(q=>q.sec===s.i)),cof=new Map();
  if(T.length>1)T.forEach(s=>{const id=uid();cof.set(s.i,id);courses.push({id,folderId:fid,subFolderId:null,name:String(s.title||('Thème '+s.i)).slice(0,120)});});
  if(T.length<2||keep.some(q=>!cof.has(q.sec)))courses.push({id:cid,folderId:fid,subFolderId:null,name:T.length>1?'Autres questions':name});
  const created=keep.map(q=>({id:uid(),courseId:cof.get(q.sec)||cid,question:q.text,answers:q.answers.map(a=>a.text),correct:q.correct,expl:q.expl||''}));
  questions.push(...created);
  if(typeof saveAll==='function')saveAll();
  if(window.kcAhPvKeep){const F0=FILE;(window.kcDoc&&kcDoc.is(F0)?kcDoc.quiet(F0):Promise.resolve(F0)).then(f=>{if(f)window.kcAhPvKeep(fid,f);});}   /* v231 : première page montrée sur la carte */
  close();
  if(typeof renderAnnalesHub==='function')renderAnnalesHub();
  notify(`Annale « ${name} » créée : ${created.length} question${created.length>1?'s':''}${T.length>1?', '+T.length+' thèmes':''}`,'ok');
  if(mode==='none')return;
  try{curF=fid;curC=created[0].courseId;curSF=null;rBack='matiere';}catch(e){}
  window._matiereSource='annales-hub';
  if(typeof launchS==='function')launchS(created.slice(),name,false,false,false,false,mode==='exam');
}

// Glisser un PDF directement sur l'écran Annales
document.addEventListener('dragover',e=>{if(/^(annales|pdf)-hub$/.test(document.body.dataset.screen)&&e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files'))e.preventDefault();});
document.addEventListener('drop',e=>{
  if(!/^(annales|pdf)-hub$/.test(document.body.dataset.screen)||(e.target&&e.target.closest&&e.target.closest('#modal-apdf')))return;
  const f=e.dataTransfer&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();
  if(document.querySelector('#ca-viewer,.kc-dlg-bg,.kpd'))return;
  if(window.kcAhTab&&window.kcAhTab()==='pdf'){window.kcPdfAdd([...e.dataTransfer.files]);return;}   /* v98 : onglet « Mes PDF » */
  if(window.kcAhTab&&window.kcAhTab()==='sujets'&&window.KSUJ){window.KSUJ.import([...e.dataTransfer.files]);return;}   /* v179 */
  if(/^image\//.test(f.type||'')){window.kcPhotosOpen([...e.dataTransfer.files]);return;}   /* v209 */
  if(/\.(pdf|docx|odt|pptx|txt|md|rtf)$/i.test(f.name)||f.type==='application/pdf')open(f);
});
window.annaleImportOpen=open;
window.annaleImportClose=close;
/* v99 : même lecture pour l'onglet PDF de « Importer des QCM » (pdf-import.js) */
window.annaleReadQs=async(file,prog)=>analyse(await readPdf(file,prog,{ocr:true})).qs.filter(q=>q.answers.length>=2).map(q=>({question:q.text,answers:q.answers.map(a=>a.text),correct:Math.max(0,q.correct),expl:q.expl||'',...(q.correct<0?{noKey:true}:{})}));
window._annaleParse=parse;window._annaleAnalyse=analyse;   // pour les tests
window._annaleReadPdf=readPdf;   // lecture texte + surlignage, réutilisée par cours-annales.js
})();
