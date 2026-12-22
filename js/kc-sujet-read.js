/* =========================================================
   kc-sujet-read.js — v180 (22 déc. 2026) : LIRE N'IMPORTE QUEL SUJET D'EXAMEN (aucune interface ici)
   window.KSR
     load(files, prog)     fichier(s) → document {kind:'pg'|'fl', name, n, lines, boxes, bl, …}
                           pg = pages dessinées (PDF, scan, photo) ; fl = texte à la suite (Word, LibreOffice, PowerPoint, notebook, LaTeX, texte, page web)
     cuts(docs)            coupures : [{id, d, p, y | b, k, n, t, pts, of}]  k = 'e' exercice · 'q' question · 's' corrigé (of = id) · 'x' à ignorer
     build(docs, cuts)     exercices et questions prêts à travailler, avec leurs zones (énoncé, corrigé)
     info(docs)            matière devinée, durée
     annLines(doc)         un Word… lu comme une annale (annale-import.js)
     boxes(img)            cases à cocher d'une page (dessinées, scannées, cochées, corrigées par AMC)
   Une coupure = « ici commence… ». Tout se déduit des coupures : l'étudiant les corrige d'un clic dans kc-sujet.js.
   ========================================================= */
(function(){
'use strict';
const D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s||'').replace(/[\u00a0\u2000-\u200b]/g,' ').replace(/\s+/g,' ').trim();
const fold=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const ext=f=>((f.name||'').match(/\.([a-z0-9]+)$/i)||[0,''])[1].toLowerCase();

/* ═════════ 1. OUVRIR UN FICHIER ═════════ */
const IMG=/^(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/;
const ACCEPT='.pdf,.docx,.odt,.pptx,.txt,.md,.tex,.ipynb,.html,.htm,.rtf,.csv,.py,.java,.c,.cpp,.js,.sql,image/*';
function fail(m){const e=new Error(m);e.user=1;return e;}
async function load(files,prog){
  const F=[...files];prog=prog||(()=>{});if(!F.length)throw fail('Aucun fichier.');
  const im=F.filter(f=>/^image\//.test(f.type||'')||IMG.test(ext(f)));
  if(im.length===F.length)return photos(im,prog);
  if(F.length>1)throw fail('Choisis un seul document, ou plusieurs photos.');
  const f=F[0],x=ext(f),head=new Uint8Array(await f.slice(0,8).arrayBuffer()),zip=head[0]===80&&head[1]===75,pdf=String.fromCharCode(...head.slice(0,4))==='%PDF';
  if(pdf||x==='pdf')return pdfDoc(f,prog);
  prog('Lecture du document…',20);
  if(x==='doc'||(head[0]===0xD0&&head[1]===0xCF))throw fail('Les anciens fichiers Word (.doc) ne sont pas lisibles ici : ouvre-le et enregistre-le en .docx ou en PDF.');
  if(x==='pages'||x==='numbers'||x==='key')throw fail('Fichier Apple : dans Pages, choisis Fichier › Exporter vers › PDF, puis dépose le PDF.');
  if(zip&&x==='docx')return flow(f,await docx(f));
  if(zip&&x==='odt')return flow(f,await odt(f));
  if(zip&&x==='pptx')return flow(f,await pptx(f));
  if(zip)throw fail('Je ne connais pas ce type de fichier. Enregistre-le en PDF puis réessaie.');
  if(head.includes(0)&&!(head[0]===0xFF||head[0]===0xFE))throw fail('Je ne connais pas ce type de fichier. Enregistre-le en PDF puis réessaie.');
  const T=await readText(f);
  if(x==='ipynb')return flow(f,ipynb(T));
  if(x==='tex')return flow(f,tex(T));
  if(x==='html'||x==='htm')return flow(f,html(T));
  if(x==='rtf')return flow(f,text(rtf(T)));
  return flow(f,text(T,/^(py|java|c|cpp|js|sql)$/.test(x)));
}
async function readText(f){const b=await f.arrayBuffer(),u=new Uint8Array(b);if(u[0]===0xFF&&u[1]===0xFE)return new TextDecoder('utf-16le').decode(b);if(u[0]===0xFE&&u[1]===0xFF)return new TextDecoder('utf-16be').decode(b);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch(e){return new TextDecoder('windows-1252').decode(b);}}

/* — PDF : texte (ou lecture d'image si c'est un scan), puis cases à cocher — */
const W=1650;   /* largeur de travail pour les cases : assez fin pour un filet d'un point */
async function pdfDoc(f,prog){
  const buf=await f.arrayBuffer(),L=await window._annaleReadPdf(new File([buf],f.name,{type:'application/pdf'}),(t,p)=>prog(t,p*.8),{ocr:true});
  const doc={kind:'pg',name:base(f.name),n:0,buf,lines:norm(L),over:L.over||[],ocr:L.ocr||0,ocrErr:L.ocrErr?String(L.ocrErr.message||L.ocrErr):'',boxes:[],size:[]};
  let pdf;try{pdf=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;}catch(e){throw fail(e&&e.name==='PasswordException'?'Ce PDF est protégé par un mot de passe : enlève-le puis réessaie.':'Ce PDF est abîmé, je n’arrive pas à l’ouvrir.');}
  doc.n=pdf.numPages;const cv=D.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
  for(let p=1;p<=pdf.numPages;p++){
    const pg=await pdf.getPage(p),v=pg.getViewport({scale:1});doc.size.push([v.width,v.height]);
    if(pdf.numPages<=60){prog(`Recherche des cases à cocher (page ${p})…`,80+18*p/pdf.numPages);
      const vp=pg.getViewport({scale:W/v.width});cv.width=Math.ceil(vp.width);cv.height=Math.min(4200,Math.ceil(vp.height));cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      try{await pg.render({canvasContext:cx,viewport:vp,intent:'print'}).promise;boxes(cx.getImageData(0,0,cv.width,cv.height)).forEach(b=>doc.boxes.push(Object.assign(b,{p})));}catch(e){console.warn('[sujet] page',p,e);}}
    pg.cleanup();
  }
  try{pdf.destroy();}catch(e){}
  return doc;
}
const base=n=>clean(String(n||'Sujet').replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' '));
function norm(L){return L.map(l=>{const H=l.ph||1,h=l.h||12;return {p:l.page,y0:Math.max(0,(l.y-h*.86)/H),y1:Math.min(1,(l.y+h*.28)/H),x:l.pw?l.x/l.pw:.1,t:clean(l.text),bo:l.bo||0,h:h/H};}).filter(l=>l.t);}
/* — photos d'un sujet : une photo = une page — */
async function photos(F,prog){
  const doc={kind:'pg',name:base(F[0].name),n:F.length,imgs:[],lines:[],over:[],boxes:[],size:[],ocr:F.length};
  for(let i=0;i<F.length;i++){
    prog(`Lecture de la photo ${i+1} sur ${F.length}…`,5+90*i/F.length);
    let bm;try{bm=await createImageBitmap(F[i],{imageOrientation:'from-image'});}catch(e){throw fail(/^hei[cf]$/.test(ext(F[i]))?'Ton navigateur ne lit pas les photos HEIC : sur l’iPhone, choisis « Le plus compatible » dans Réglages › Appareil photo, ou envoie-la en JPG.':'Je n’arrive pas à ouvrir cette image.');}
    const k=Math.min(1,2000/Math.max(bm.width,bm.height)*1.2),cv=D.createElement('canvas');cv.width=Math.round(bm.width*k);cv.height=Math.round(bm.height*k);
    const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(bm,0,0,cv.width,cv.height);flat(cx,cv.width,cv.height);
    const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.86));doc.imgs.push(blob);doc.size.push([cv.width,cv.height]);
    try{const L=await window._annaleReadPdf(new File([blob],'photo.jpg',{type:'image/jpeg'}),()=>{},{ocr:true});norm(L).forEach(l=>{l.p=i+1;doc.lines.push(l);});}catch(e){doc.ocrErr=String(e&&e.message||e);}
    const c2=D.createElement('canvas');c2.width=W;c2.height=Math.min(4200,Math.round(cv.height*W/cv.width));const x2=c2.getContext('2d',{willReadFrequently:true});x2.drawImage(cv,0,0,c2.width,c2.height);
    boxes(x2.getImageData(0,0,c2.width,c2.height)).forEach(b=>doc.boxes.push(Object.assign(b,{p:i+1})));
  }
  return doc;
}
/* photo prise au téléphone : ombre enlevée (fond ramené au blanc par petits carreaux) */
function flat(cx,w,h){
  const G=48,gw=Math.ceil(w/G)+1,gh=Math.ceil(h/G)+1,im=cx.getImageData(0,0,w,h),d=im.data,bg=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const v=[];for(let y=j*G;y<Math.min(h,(j+1)*G);y+=5)for(let x=i*G;x<Math.min(w,(i+1)*G);x+=5){const o=(y*w+x)*4;v.push((d[o]+d[o+1]+d[o+2])/3);}v.sort((a,b)=>a-b);bg[j*gw+i]=v.length?v[Math.floor(v.length*.85)]:255;}
  const s=[...bg].sort((a,b)=>a-b),md=s[s.length>>1];if(md<95||s[Math.floor(s.length*.1)]>238)return;   /* image sombre voulue, ou page déjà bien blanche */
  for(let y=0;y<h;y++){const fy=Math.max(0,y/G-.5),j=Math.min(gh-2,fy|0),v=fy-j;for(let x=0;x<w;x++){const fx=Math.max(0,x/G-.5),i=Math.min(gw-2,fx|0),u=fx-i,a=bg[j*gw+i]*(1-u)+bg[j*gw+i+1]*u,b=bg[(j+1)*gw+i]*(1-u)+bg[(j+1)*gw+i+1]*u,k=Math.min(2.6,248/Math.max(60,a*(1-v)+b*v)),o=(y*w+x)*4;d[o]=Math.min(255,d[o]*k);d[o+1]=Math.min(255,d[o+1]*k);d[o+2]=Math.min(255,d[o+2]*k);}}
  cx.putImageData(im,0,0);
}

/* ═════════ 2. DOCUMENTS « TEXTE » → blocs {h: HTML sûr, t: texte, k, bo, x, runs} ═════════ */
function flow(f,bl){bl=bl.filter(b=>b&&(b.t||b.h));if(!bl.length)throw fail('Ce document est vide, ou je n’arrive pas à lire son texte.');
  return {kind:'fl',name:base(f.name),n:1,bl,lines:bl.map((b,i)=>({b:i,t:b.t||'',bo:b.bo||0,x:b.x||0,h:b.k==='h'?2:1,hd:b.k==='h'?1:0})),boxes:[],over:[],size:[]};}
const P=(t,o)=>Object.assign({k:'p',t:clean(t),h:`<p>${esc(t)}</p>`},o);
function text(s,code){
  const out=[];let pre=null;
  if(code)return String(s).replace(/\r/g,'').split(/\n{2,}/).map(x=>({k:'code',t:x,h:`<pre>${esc(x)}</pre>`}));
  String(s).replace(/\r\n?/g,'\n').split('\n').forEach(l=>{
    if(/^\s*(```|~~~)/.test(l)){if(pre){out.push({k:'code',t:pre.join('\n'),h:`<pre>${esc(pre.join('\n'))}</pre>`});pre=null;}else pre=[];return;}
    if(pre){pre.push(l);return;}
    const m=l.match(/^(#{1,6})\s+(.*)$/);if(m){out.push({k:'h',t:clean(strip(m[2])),bo:1,h:`<h4>${esc(strip(m[2]))}</h4>`});return;}
    const im=l.match(/^!\[[^\]]*\]\((data:image\/[^)]+)\)/);if(im){out.push({k:'img',t:'',h:`<img src="${esc(im[1])}" alt="">`});return;}
    if(!l.trim())return;
    if(/^\s*\|.*\|\s*$/.test(l)){const c=l.trim().slice(1,-1).split('|').map(x=>x.trim()),pv=out[out.length-1];if(c.every(x=>/^:?-{2,}:?$/.test(x)))return;const tr='<tr>'+c.map(x=>`<td>${esc(strip(x))}</td>`).join('')+'</tr>';
      if(pv&&pv.k==='table'&&pv.md){pv.h=pv.h.replace('</table>',tr+'</table>');pv.t+=' '+c.join(' ');}else out.push({k:'table',md:1,t:c.join(' '),h:`<table>${tr}</table>`});return;}
    const bo=/^\s*\*\*.+\*\*\s*$/.test(l);out.push({k:'p',t:clean(strip(l)),bo:bo?1:0,x:(l.match(/^\s*/)[0].length)*.01,h:`<p${/^\s{3,}/.test(l)?' class="in"':''}>${esc(l.trim()).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>')}</p>`});
  });
  if(pre)out.push({k:'code',t:pre.join('\n'),h:`<pre>${esc(pre.join('\n'))}</pre>`});
  return out;
}
const strip=s=>String(s).replace(/\*\*([^*]+)\*\*/g,'$1').replace(/`([^`]+)`/g,'$1');
function rtf(s){return s.replace(/\\'([0-9a-f]{2})/gi,(m,h)=>new TextDecoder('windows-1252').decode(new Uint8Array([parseInt(h,16)]))).replace(/\\u(-?\d+)\s?\??/g,(m,n)=>String.fromCharCode((+n+65536)%65536)).replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|\*)[\s\S]*?\}\s*\}?/g,'').replace(/\\(?=\r?\n)/g,'').replace(/\\(par|line|row)\b ?/g,'\n').replace(/\\tab\b ?/g,'\t').replace(/\\[a-z]+-?\d* ?/gi,'').replace(/[{}]/g,'');}
function ipynb(s){let j;try{j=JSON.parse(s);}catch(e){throw fail('Ce notebook est abîmé.');}
  const S=x=>Array.isArray(x)?x.join(''):String(x||'');return [].concat(...(j.cells||[]).map(c=>c.cell_type==='code'?(S(c.source).trim()?[{k:'code',t:S(c.source),h:`<pre>${esc(S(c.source))}</pre>`}]:[]).concat((c.outputs||[]).map(o=>{const d=o.data||{};return d['image/png']?{k:'img',t:'',h:`<img src="data:image/png;base64,${S(d['image/png']).replace(/\s/g,'')}" alt="">`}:(o.text||d['text/plain'])?{k:'code',t:S(o.text||d['text/plain']),h:`<pre class="out">${esc(S(o.text||d['text/plain']).slice(0,4000))}</pre>`}:null;}).filter(Boolean)):text(S(c.source))));}
function tex(s){
  s=s.replace(/(^|[^\\])%.*$/gm,'$1').replace(/^[\s\S]*?\\begin\{document\}/,'').replace(/\\end\{document\}[\s\S]*$/,'');
  let ex=0;const st=[],out=[];
  s=s.replace(/\\(?:begin)\{(exercice|exercise|exo|probleme|problem)\*?\}(?:\[([^\]]*)\])?/gi,(m,k,t)=>`\n# ${/^prob/i.test(k)?'Problème':'Exercice'} ${++ex}${t?' ('+t+')':''}\n`).replace(/\\end\{(exercice|exercise|exo|probleme|problem)\*?\}/gi,'\n')
    .replace(/\\begin\{(correction|corrige|solution|sol)\*?\}(?:\[[^\]]*\])?/gi,'\n**Correction :**\n').replace(/\\end\{(correction|corrige|solution|sol)\*?\}/gi,'\n')
    .replace(/\\(?:part|chapter|section|subsection|subsubsection|paragraph)\*?\{([^{}]*)\}/g,'\n# $1\n').replace(/\\(?:title)\{([^{}]*)\}/g,'# $1\n')
    .replace(/\\textbf\{([^{}]*)\}/g,'**$1**').replace(/\\(?:emph|textit|underline|text|mbox)\{([^{}]*)\}/g,'$1').replace(/\\(?:maketitle|newpage|clearpage|noindent|medskip|bigskip|smallskip|centering|hfill|tableofcontents)\b/g,'').replace(/\\(?:vspace|hspace|label|includegraphics)\*?(?:\[[^\]]*\])?\{[^{}]*\}/g,'')
    .replace(/\\begin\{(?:verbatim|lstlisting|minted)\}(?:\[[^\]]*\])?(?:\{[^}]*\})?([\s\S]*?)\\end\{(?:verbatim|lstlisting|minted)\}/g,'\n```$1\n```\n');
  let buf='';const push=()=>{if(buf.trim())out.push(...text(buf.trim()));buf='';};
  s.split('\n').forEach(l=>{
    if(/\\begin\{(enumerate|itemize|questions|parts)\}/.test(l)){push();st.push({k:/itemize/.test(l)?'•':'n',n:0});l=l.replace(/\\begin\{[^}]*\}(\[[^\]]*\])?/,'');}
    if(/\\end\{(enumerate|itemize|questions|parts)\}/.test(l)){push();st.pop();l=l.replace(/\\end\{[^}]*\}/,'');}
    const m=l.match(/^\s*\\(?:item|question|part)\b(?:\[([^\]]*)\])?\s*(.*)$/);
    if(m&&st.length){push();const S=st[st.length-1],dep=st.filter(z=>z.k==='n').length;S.n++;buf=(m[1]?m[1]+' ':S.k==='•'?'• ':dep>1?String.fromCharCode(96+S.n)+') ':S.n+'. ')+m[2];return;}
    if(/^\s*(#|```|\*\*)/.test(l)||!l.trim()){push();buf=l;if(!/```/.test(l))push();else if((buf.match(/```/g)||[]).length)out._c=1;return;}
    buf+=(buf&&!/^\s*$/.test(buf)?' ':'')+l.trim();
  });push();return out;
}
function html(s){
  const d=new DOMParser().parseFromString(s,'text/html'),out=[];d.querySelectorAll('script,style,nav,footer,noscript').forEach(x=>x.remove());
  const BL=/^(P|DIV|SECTION|ARTICLE|LI|H[1-6]|UL|OL|TABLE|PRE|BLOCKQUOTE|DD|DT|DL|MAIN|HEADER|FIGURE)$/;
  const go=(n,ol)=>{for(const c of n.children){
    if(c.tagName==='TABLE'){out.push({k:'table',t:clean(c.textContent),h:'<table>'+[...c.querySelectorAll('tr')].map(r=>'<tr>'+[...r.children].map(x=>`<td>${esc(clean(x.textContent))}</td>`).join('')+'</tr>').join('')+'</table>'});continue;}
    if(c.tagName==='PRE'){out.push({k:'code',t:c.textContent,h:`<pre>${esc(c.textContent)}</pre>`});continue;}
    if(c.tagName==='IMG'&&/^data:image\//.test(c.getAttribute('src')||'')){out.push({k:'img',t:'',h:`<img src="${esc(c.getAttribute('src'))}" alt="">`});continue;}
    if([...c.children].some(x=>BL.test(x.tagName))){go(c);continue;}
    const t=clean(c.textContent);if(!t){go(c);continue;}
    if(/^H[1-6]$/.test(c.tagName))out.push({k:'h',t,bo:1,h:`<h4>${esc(t)}</h4>`});
    else{const num=c.tagName==='LI'&&c.parentElement.tagName==='OL'?[...c.parentElement.children].indexOf(c)+(c.parentElement.start||1)+'. ':c.tagName==='LI'?'• ':'';out.push(P(num+t));}
  }};go(d.body||d);return out.length?out:text((d.body||d).textContent);
}
/* — Word — */
const kids=(n,l)=>n?[...n.children].filter(c=>c.localName===l):[],kid=(n,l)=>kids(n,l)[0]||null,at=(n,a)=>n?(n.getAttribute('w:'+a)??n.getAttribute(a)):null;
const xml=s=>new DOMParser().parseFromString(s,'application/xml');
async function openZip(f){if(typeof JSZip==='undefined')throw fail('Le lecteur de documents n’est pas chargé (pas d’internet ?). Recharge la page.');try{return await JSZip.loadAsync(await f.arrayBuffer());}catch(e){throw fail('Ce fichier est abîmé.');}}
const MIME={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp',svg:'image/svg+xml'};
async function rels(z,part){const m={},p=part.replace(/([^/]+)$/,'_rels/$1.rels'),f=z.file(p);if(!f)return m;const dir=part.replace(/[^/]+$/,'');
  for(const r of xml(await f.async('string')).getElementsByTagName('Relationship')){let t=r.getAttribute('Target')||'';if(/^https?:/i.test(t))continue;t=t[0]==='/'?t.slice(1):dir+t;while(/[^/]+\/\.\.\//.test(t))t=t.replace(/[^/]+\/\.\.\//,'');m[r.getAttribute('Id')]=t;}return m;}
async function media(z,path){const x=(path.match(/\.([a-z0-9]+)$/i)||[0,''])[1].toLowerCase(),f=z.file(path);if(!f)return '';if(!MIME[x])return `<span class="noimg">Image non lisible (${esc(x)})</span>`;return `<img src="data:${MIME[x]};base64,${await f.async('base64')}" alt="">`;}
const roman=n=>{const R=[[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];let o='';R.forEach(([v,s])=>{while(n>=v){o+=s;n-=v;}});return o;};
const fmtN=(n,f)=>f==='lowerLetter'?String.fromCharCode(96+((n-1)%26)+1):f==='upperLetter'?String.fromCharCode(64+((n-1)%26)+1):f==='lowerRoman'?roman(n):f==='upperRoman'?roman(n).toUpperCase():f==='decimalZero'?String(n).padStart(2,'0'):String(n);
async function docx(f){
  const z=await openZip(f),main=z.file('word/document.xml')?'word/document.xml':Object.keys(z.files).find(k=>/^word\/document\d*\.xml$/.test(k));if(!main)throw fail('Ce fichier Word est abîmé.');
  const R=await rels(z,main),body=xml(await z.file(main).async('string')).getElementsByTagNameNS('*','body')[0];
  /* numéros automatiques de Word : ils ne sont pas dans le texte, on les recalcule */
  const NUM={},ABS={},CNT={},STY={};
  if(z.file('word/numbering.xml')){const nx=xml(await z.file('word/numbering.xml').async('string'));
    for(const a of nx.getElementsByTagNameNS('*','abstractNum'))ABS[at(a,'abstractNumId')]=Object.fromEntries(kids(a,'lvl').map(l=>[at(l,'ilvl'),{f:at(kid(l,'numFmt'),'val')||'decimal',t:at(kid(l,'lvlText'),'val')||'%1.',s:+(at(kid(l,'start'),'val')||1)}]));
    for(const n of nx.getElementsByTagNameNS('*','num')){const id=at(n,'numId'),ov={};kids(n,'lvlOverride').forEach(o=>{const s=kid(o,'startOverride');if(s)ov[at(o,'ilvl')]=+at(s,'val');});NUM[id]={a:at(kid(n,'abstractNumId'),'val'),ov};}}
  if(z.file('word/styles.xml'))for(const s of xml(await z.file('word/styles.xml').async('string')).getElementsByTagNameNS('*','style')){const pp=kid(s,'pPr'),np=kid(pp,'numPr'),rp=kid(s,'rPr');STY[at(s,'styleId')]={n:fold(at(kid(s,'name'),'val')),num:np&&kid(np,'numId')?{id:at(kid(np,'numId'),'val'),l:at(kid(np,'ilvl'),'val')||'0'}:null,bo:!!kid(rp,'b')};}
  function label(pp,st){let np=kid(pp,'numPr'),id=np&&kid(np,'numId')?at(kid(np,'numId'),'val'):null,l=np?at(kid(np,'ilvl'),'val')||'0':'0';if(id==null&&st&&st.num){id=st.num.id;l=st.num.l;}
    if(!id||id==='0'||!NUM[id])return null;const A=ABS[NUM[id].a]||{},L=A[l];if(!L)return null;const key=Object.keys(NUM[id].ov).length?'n'+id:'a'+NUM[id].a,C=CNT[key]=CNT[key]||{};
    C[l]=C[l]==null?(NUM[id].ov[l]??L.s):C[l]+1;for(let k=+l+1;k<9;k++)delete C[k];
    if(L.f==='bullet')return {t:'•',l:+l};if(L.f==='none')return null;
    return {t:L.t.replace(/%(\d)/g,(m,d)=>{const k=String(d-1);return fmtN(C[k]==null?((A[k]||{}).s||1):C[k],(A[k]||L).f);}),l:+l};}
  const out=[];
  async function runs(p,o){   /* texte + mise en forme (gras, surligné, couleur) + images + formules */
    for(const c of p.children){const n=c.localName;
      if(n==='r'){const rp=kid(c,'rPr'),bo=!!kid(rp,'b')&&!/^(0|false)$/.test(at(kid(rp,'b'),'val')||''),hl=kid(rp,'highlight')||kid(rp,'shd'),hv=hl?(hl.localName==='highlight'?at(hl,'val'):at(hl,'fill')):'',co=(at(kid(rp,'color'),'val')||'').toUpperCase(),va=at(kid(rp,'vertAlign'),'val')||'';
        const H=!!hv&&!/^(none|auto|white|ffffff)$/i.test(hv),C=/^[0-9A-F]{6}$/.test(co)?(()=>{const r=parseInt(co.slice(0,2),16),g=parseInt(co.slice(2,4),16),b=parseInt(co.slice(4),16);return Math.max(r,g,b)-Math.min(r,g,b)<70?0:r>g*1.5&&r>b*1.5?1:g>r*1.15&&g>b*1.15?2:3;})():0;
        for(const e of c.children){const m=e.localName;
          if(m==='t'||m==='noBreakHyphen'||m==='sym'){const s=m==='t'?e.textContent:m==='sym'?({'F0A8':'☐','F06F':'☐','F0FE':'☒','F0FC':'✓','F0E0':'→','F0B7':'•','F044':'Δ','F061':'α','F062':'β','F070':'π'}[(at(e,'char')||'').toUpperCase()]||''):'-';if(!s)continue;
            o.t+=s;for(let i=0;i<s.length;i++){o.fl.push(H?1:0);o.ci.push(C);}if(bo||o.sb)o.bn+=s.trim().length;let q=esc(s);if(va==='superscript')q=`<sup>${q}</sup>`;if(va==='subscript')q=`<sub>${q}</sub>`;if(bo)q=`<b>${q}</b>`;if(kid(rp,'i'))q=`<i>${q}</i>`;if(H)q=`<mark>${q}</mark>`;if(C)q=`<span class="c${C}">${q}</span>`;o.h+=q;}
          else if(m==='tab'){o.t+=' ';o.fl.push(0);o.ci.push(0);o.h+='&emsp;';}
          else if(m==='br'||m==='cr'){if(at(e,'type')==='page')continue;flush(o);}
          else if(m==='drawing'||m==='pict'||m==='object'||m==='AlternateContent')await draw(e,o);}
      }
      else if(n==='oMath'||n==='oMathPara'){const s='$'+omml(c)+'$';o.t+=s;for(let i=0;i<s.length;i++){o.fl.push(0);o.ci.push(0);}o.h+=`<span class="kmath">${esc(s)}</span>`;}
      else if(/^(hyperlink|ins|smartTag|sdt|sdtContent|fldSimple)$/.test(n))await runs(c,o);
    }}
  async function draw(e,o){
    const tx=e.getElementsByTagNameNS('*','txbxContent')[0];if(tx){for(const p of kids(tx,'p')){const q=nu();await runs(p,q);if(q.t.trim()){o.h+=' '+q.h+' ';o.t+=' '+q.t+' ';while(o.fl.length<o.t.length){o.fl.push(0);o.ci.push(0);}}}return;}
    for(const b of [...e.getElementsByTagNameNS('*','blip'),...e.getElementsByTagNameNS('*','imagedata')]){const id=b.getAttribute('r:embed')||b.getAttribute('r:id');if(id&&R[id]){o.h+=await media(z,R[id]);o.im=1;}}}
  const nu=()=>({t:'',h:'',fl:[],ci:[],bn:0});let cur=null;
  function flush(o){const t=clean(o.t);if(t||o.im)out.push({k:o.hd?'h':o.im&&!t?'img':'p',t,h:o.hd?`<h4>${o.h}</h4>`:`<p${o.l>0?' class="in"':''}>${o.h}</p>`,bo:t?Math.min(1,o.bn/Math.max(1,t.replace(/\s/g,'').length)):0,x:(o.l||0)*.04,raw:o.t,fl:o.fl,ci:o.ci});o.t='';o.h='';o.fl=[];o.ci=[];o.bn=0;o.im=0;}
  async function para(p){
    const pp=kid(p,'pPr'),st=STY[at(kid(pp,'pStyle'),'val')],o=nu(),lb=label(pp,st);o.hd=!!st&&/^(heading|titre|title|titulo)/.test(st.n);o.sb=o.hd||(st&&st.bo);o.l=lb?lb.l:0;
    if(lb){o.t=lb.t+' ';o.h=esc(lb.t)+' ';for(let i=0;i<o.t.length;i++){o.fl.push(0);o.ci.push(0);}}
    const n0=o.t.length;await runs(p,o);if(o.t.length>n0||o.im)flush(o);}
  async function walk(n){for(const c of n.children){
    if(c.localName==='p')await para(c);
    else if(c.localName==='sdt')await walk(kid(c,'sdtContent')||c);
    else if(c.localName==='tbl'){
      const tr=kids(c,'tr'),big=c.textContent.length>900||tr.every(r=>kids(r,'tc').length<2);
      if(big){for(const r of tr)for(const tc of kids(r,'tc'))await walk(tc);continue;}
      const keep=out.length;let h='',t='';for(const r of tr){h+='<tr>';for(const tc of kids(r,'tc')){const i0=out.length;await walk(tc);const q=out.splice(i0);h+='<td>'+q.map(x=>x.h).join('')+'</td>';t+=' '+q.map(x=>x.t).join(' ');}h+='</tr>';}
      out.length=keep;out.push({k:'table',t:clean(t),h:`<table>${h}</table>`});}
  }}
  await walk(body);return out;
}
/* formules Word (OMML) → LaTeX, dessiné ensuite par kc-math.js */
function omml(n){
  const E=x=>x?[...x.children].map(one).join(''):'',V=(p,l)=>{const q=kid(p,l);return q?(q.getAttribute('m:val')??q.getAttribute('val')):null;};
  const G={'∑':'\\sum','∫':'\\int','∏':'\\prod','⋃':'\\bigcup','⋂':'\\bigcap','∬':'\\iint','∮':'\\oint'};
  const S=s=>s.replace(/[\\{}$%#&_]/g,c=>c==='\\'?'\\backslash ':'\\'+c).replace(/≤/g,'\\le ').replace(/≥/g,'\\ge ').replace(/≠/g,'\\ne ').replace(/∞/g,'\\infty ').replace(/→/g,'\\to ').replace(/×/g,'\\times ').replace(/⋅|·/g,'\\cdot ').replace(/∈/g,'\\in ').replace(/∀/g,'\\forall ').replace(/∃/g,'\\exists ').replace(/ℝ/g,'\\mathbb{R}').replace(/ℕ/g,'\\mathbb{N}').replace(/ℤ/g,'\\mathbb{Z}').replace(/ℂ/g,'\\mathbb{C}');
  function one(c){const n=c.localName,e=()=>E(kid(c,'e'));
    if(n==='r'){return S([...c.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join('')).replace(/\b(sin|cos|tan|ln|log|exp|lim|max|min|det)\b/g,'\\$1 ');}
    if(n==='f')return `\\frac{${E(kid(c,'num'))}}{${E(kid(c,'den'))}}`;
    if(n==='sSup')return `{${e()}}^{${E(kid(c,'sup'))}}`;if(n==='sSub')return `{${e()}}_{${E(kid(c,'sub'))}}`;if(n==='sSubSup')return `{${e()}}_{${E(kid(c,'sub'))}}^{${E(kid(c,'sup'))}}`;
    if(n==='rad'){const g=E(kid(c,'deg'));return `\\sqrt${g?`[${g}]`:''}{${e()}}`;}
    if(n==='nary'){const p=kid(c,'naryPr'),ch=V(p,'chr')||'∫';return `${G[ch]||ch}_{${E(kid(c,'sub'))}}^{${E(kid(c,'sup'))}}{${e()}}`;}
    if(n==='d'){const p=kid(c,'dPr'),b=V(p,'begChr'),d=V(p,'endChr'),q=x=>x===''?'.':/[{}]/.test(x)?'\\'+x:x;return `\\left${q(b==null?'(':b)}${kids(c,'e').map(E).join(',')}\\right${q(d==null?')':d)}`;}
    if(n==='m')return `\\begin{matrix}${kids(c,'mr').map(r=>kids(r,'e').map(E).join('&')).join('\\\\')}\\end{matrix}`;
    if(n==='eqArr')return `\\begin{aligned}${kids(c,'e').map(E).join('\\\\')}\\end{aligned}`;
    if(n==='func')return `${E(kid(c,'fName'))}{${e()}}`;if(n==='acc'){const ch=V(kid(c,'accPr'),'chr');return `${ch==='⃗'||ch==='→'?'\\vec':ch==='̅'||ch==='¯'?'\\bar':ch==='̇'?'\\dot':'\\hat'}{${e()}}`;}
    if(n==='bar')return `\\overline{${e()}}`;if(n==='limLow')return `${e()}_{${E(kid(c,'lim'))}}`;if(n==='limUpp')return `${e()}^{${E(kid(c,'lim'))}}`;
    if(/Pr$/.test(n))return '';return E(c);}
  return E(n);
}
/* — LibreOffice et PowerPoint — */
async function odt(f){
  const z=await openZip(f),x=z.file('content.xml');if(!x)throw fail('Ce document est abîmé.');const b=xml(await x.async('string')).getElementsByTagNameNS('*','text')[0],out=[];
  const tx=n=>{let s='';n.childNodes.forEach(c=>{s+=c.nodeType===3?c.nodeValue:c.localName==='s'||c.localName==='tab'?' ':c.localName==='line-break'?'\n':/^(note|annotation|frame)$/.test(c.localName||'')?'':tx(c);});return s;};
  async function go(n,pre){for(const c of n.children){const l=c.localName;
    if(l==='p'||l==='h'){tx(c).split('\n').forEach((t,i)=>{t=clean(t);if(t)out.push(l==='h'?{k:'h',bo:1,t,h:`<h4>${esc(t)}</h4>`}:P((i?'':pre.v)+t,{x:pre.l*.04}));pre.v='';});
      for(const im of c.getElementsByTagNameNS('*','image')){const h=im.getAttribute('xlink:href');if(h)out.push({k:'img',t:'',h:await media(z,h.replace(/^\.\//,''))});}}
    else if(l==='list'){let i=0;for(const it of c.children){i++;await go(it,{v:(pre.l%2?String.fromCharCode(96+i)+') ':i+'. '),l:pre.l+1});}}
    else if(l==='table')out.push({k:'table',t:clean(c.textContent),h:'<table>'+[...c.getElementsByTagNameNS('*','table-row')].map(r=>'<tr>'+kids(r,'table-cell').map(d=>`<td>${esc(clean(d.textContent))}</td>`).join('')+'</tr>').join('')+'</table>'});
    else if(/^(section|list-item|list-header)$/.test(l))await go(c,pre);}}
  await go(b,{v:'',l:0});return out;
}
async function pptx(f){
  const z=await openZip(f),S=Object.keys(z.files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>a.match(/\d+/)[0]-b.match(/\d+/)[0]),out=[];
  for(const s of S){const R=await rels(z,s),x=xml(await z.file(s).async('string'));
    for(const sp of x.getElementsByTagNameNS('*','spTree')[0].children){
      const ph=sp.getElementsByTagNameNS('*','ph')[0],ti=ph&&/title/i.test(ph.getAttribute('type')||'');
      for(const p of sp.getElementsByTagNameNS('*','p')){const t=clean([...p.getElementsByTagNameNS('*','t')].map(e=>e.textContent).join(''));if(t)out.push(ti?{k:'h',bo:1,t,h:`<h4>${esc(t)}</h4>`}:P(t));}
      for(const b of sp.getElementsByTagNameNS('*','blip')){const id=b.getAttribute('r:embed');if(id&&R[id])out.push({k:'img',t:'',h:await media(z,R[id])});}}}
  return out;
}
/* un document texte lu comme une page d'annale (mêmes champs que annale-import.js) */
function annLines(doc){return doc.bl.filter(b=>b.t).map((b,i)=>{const t=b.raw||b.t;return {text:t,fl:b.fl&&b.fl.length===t.length?b.fl:Array(t.length).fill(0),ci:b.ci&&b.ci.length===t.length?b.ci:Array(t.length).fill(0),bo:b.bo||0,page:1+Math.floor(i/40),y:(i%40+3)*20,h:12,x:60+(b.x||0)*600,x1:500,ph:960};});}

/* ═════════ 3. CASES À COCHER ═════════
   On cherche des petits carrés (contour continu) : la taille la plus fréquente fait foi, puis on retrouve les cases noircies.
   Marques AMC (Auto Multiple Choice) : croix bleue = cochée et juste ; croix rouge = juste mais oubliée ; rond rouge = cochée à tort. */
function boxes(im){
  const w=im.width,h=im.height,d=im.data,n=w*h,dk=new Uint8Array(n),k0=w/W;
  for(let i=0,o=0;i<n;i++,o+=4){const r=d[o],g=d[o+1],b=d[o+2],mx=r>g?(r>b?r:b):(g>b?g:b),mn=r<g?(r<b?r:b):(g<b?g:b),l=(r+g+b)/3;dk[i]=mx-mn>90&&l<200?2:l<150?1:0;}
  /* composantes connexes par lignes */
  const par=[],X0=[],X1=[],Y0=[],Y1=[],find=a=>{while(par[a]!==a){par[a]=par[par[a]];a=par[a];}return a;};
  let prev=[];
  for(let y=0;y<h;y++){const row=[];let x=0;const q=y*w;let j=0;
    while(x<w){while(x<w&&!dk[q+x])x++;if(x>=w)break;const s=x;while(x<w&&dk[q+x])x++;const e=x-1;let id=-1;
      while(j<prev.length&&prev[j][1]<s-1)j++;
      for(let m=j;m<prev.length&&prev[m][0]<=e+1;m++){const r=find(prev[m][2]);if(id<0)id=r;else if(r!==id){par[r]=id;X0[id]=Math.min(X0[id],X0[r]);X1[id]=Math.max(X1[id],X1[r]);Y0[id]=Math.min(Y0[id],Y0[r]);Y1[id]=Math.max(Y1[id],Y1[r]);}}
      if(id<0){id=par.length;par.push(id);X0.push(s);X1.push(e);Y0.push(y);Y1.push(y);}else{if(s<X0[id])X0[id]=s;if(e>X1[id])X1[id]=e;Y1[id]=y;}
      row.push([s,e,id]);}
    prev=row;}
  const lo=17*k0,hi=50*k0,C=[],B=[];
  for(let i=0;i<par.length;i++)if(par[i]===i){const cw=X1[i]-X0[i]+1,ch=Y1[i]-Y0[i]+1;if(cw>=lo&&ch>=lo&&cw<=hi*2.4&&ch<=hi*2.4)C.push([X0[i],Y0[i],cw,ch]);}
  const D1=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&dk[y*w+x];
  const side=(x,y,s,t)=>{let ok=[0,0,0,0];const dp=Math.max(2,Math.round(s*.13));for(let k=0;k<s;k++){const kk=Math.min(k,t-1);
      let a=0,b=0,c=0,e=0;for(let m=0;m<=dp;m++){a=a||D1(x+k,y+m);b=b||D1(x+k,y+t-1-m);c=c||D1(x+m,y+kk);e=e||D1(x+s-1-m,y+kk);}
      ok[0]+=a?1:0;ok[1]+=b?1:0;ok[2]+=c?1:0;ok[3]+=e?1:0;}return ok.map(v=>v/s);};
  const ink=(x,y,s,t,a)=>{let c=0,m=0;for(let j=Math.round(t*a);j<t*(1-a);j++)for(let i=Math.round(s*a);i<s*(1-a);i++){m++;if(D1(x+i,y+j)===1)c++;}return m?c/m:0;};   /* encre noire seulement : une croix rouge ne remplit pas la case */
  const fill=(x,y,s,t,a)=>{let c=0,m=0;for(let j=Math.round(t*a);j<t*(1-a);j++)for(let i=Math.round(s*a);i<s*(1-a);i++){m++;if(D1(x+i,y+j))c++;}return m?c/m:0;};
  const used=new Set();
  C.forEach((c,i)=>{const [x,y,s,t]=c;if(s>hi||t>hi||Math.abs(s-t)>Math.max(3,.17*Math.max(s,t)))return;
    const S=side(x,y,s,t);if(Math.min(...S)<.74||S.reduce((a,b)=>a+b)/4<.86)return;
    /* les quatre coins doivent être là (une lettre « o », « a », « D »… n'en a pas) */
    const cn=Math.max(2,Math.round(s*.11)),co=(a,b)=>{for(let j=0;j<cn;j++)for(let i=0;i<cn-j;i++)if(D1(a<0?x+i:x+s-1-i,b<0?y+j:y+t-1-j))return 1;return 0;};if(co(-1,-1)+co(1,-1)+co(-1,1)+co(1,1)<4)return;
    const f=ink(x,y,s,t,.24);if(f<.62){B.push({x,y,s:(s+t)/2,f});used.add(i);}});
  if(B.length<2)return [];
  /* taille commune : la plus fréquente à 12 % près */
  let S=0,best=0;B.forEach(b=>{const n=B.filter(c=>Math.abs(c.s-b.s)<=b.s*.12).length;if(n>best){best=n;S=b.s;}});
  const L=B.filter(b=>Math.abs(b.s-S)<=S*.16);if(L.length<2)return [];
  /* cases noircies : même taille, mais l'encre déborde */
  const R=Math.round(S);
  C.forEach((c,i)=>{if(used.has(i))return;const [x,y,cw,ch]=c;if(cw<S*.8||ch<S*.8||cw>S*2.3||ch>S*2.3)return;
    /* case vide ou barrée d'une croix qui dépasse un peu : on glisse un carré de la bonne taille sur l'encre */
    {let bs=0,qx=0,qy=0;for(let yy=y-1;yy<=y+Math.max(0,ch-R)+1;yy++)for(let xx=x-1;xx<=x+Math.max(0,cw-R)+1;xx++){const q=side(xx,yy,R,R),m=Math.min(...q);if(m<.7)continue;const v=(q[0]+q[1]+q[2]+q[3])/4+m*.2;if(v>bs){bs=v;qx=xx;qy=yy;}}
      if(bs>.99&&ink(qx,qy,R,R,.24)<.66){if(!L.some(b=>Math.abs(b.x-qx)<S*.5&&Math.abs(b.y-qy)<S*.5))L.push({x:qx,y:qy,s:S,f:0});return;}}
    let bx=x,by=y,bf=0;for(let yy=y-2;yy<=y+Math.max(0,ch-R)+2;yy++)for(let xx=x-2;xx<=x+Math.max(0,cw-R)+2;xx++){const f=fill(xx,yy,R,R,.1);if(f>bf+.004){bf=f;bx=xx;by=yy;}}
    if(bf<.6)return;
    /* une vraie case noircie est alignée avec d'autres cases (colonne ou ligne) */
    const cx=bx+R/2,cy=by+R/2,cl=L.filter(b=>Math.abs(b.x+S/2-cx)<S*.42&&Math.abs(b.y+S/2-cy)<S*4.5),rw=L.filter(b=>Math.abs(b.y+S/2-cy)<S*.42);if(!cl.length&&!rw.length)return;
    const med=a=>a.sort((p,q)=>p-q)[a.length>>1];if(cl.length)bx=med(cl.map(b=>b.x));if(rw.length)by=med(rw.map(b=>b.y));
    if(L.some(b=>Math.abs(b.x-bx)<S*.5&&Math.abs(b.y-by)<S*.5))return;L.push({x:bx,y:by,s:S,f:bf,big:1});});
  const px=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return 0;const o=(y*w+x)*4,r=d[o],g=d[o+1],b=d[o+2];return r>g+70&&r>b+70?1:b>r+60&&b>g+60?2:0;};
  return L.map(b=>{const s=S,x=b.x,y=b.y,cx=x+s/2,cy=y+s/2;let rd=0,bl=0,m=0,bk=0;
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){const q=px(Math.round(x+i),Math.round(y+j));m++;if(q===1)rd++;else if(q===2)bl++;else if(i>s*.2&&i<s*.8&&j>s*.2&&j<s*.8&&D1(Math.round(x+i),Math.round(y+j)))bk++;}
    let ring=0;for(let a=0;a<24;a++){const t=a*Math.PI/12;for(let r=s*.56;r<s*.95;r++)if(px(Math.round(cx+Math.cos(t)*r),Math.round(cy+Math.sin(t)*r))===1){ring++;break;}}
    const o={x:x/w,y:y/h,w:s/w,h:s/h,f:+(bk/(m*.36)).toFixed(2)};if(bl/m>.05)o.m='ok';else if(ring>=15)o.m='ko';else if(rd/m>.05)o.m='miss';return o;
  }).sort((a,b)=>a.y-b.y).reduce((R,b)=>{const r=R[R.length-1];if(r&&Math.abs(r[0].y-b.y)<b.h*.75)r.push(b);else R.push([b]);return R;},[]).flatMap(r=>r.sort((a,b)=>a.x-b.x));   /* ligne par ligne, de gauche à droite (scan un peu penché compris) */
}

/* ═════════ 4. TROUVER LES COUPURES ═════════ */
const KW='exercices?|exercises?|ejercicios?|esercizio|exerc[ií]cio|aufgabe|übung|oefening|övning|zadanie|probl[eèé]me|problem|problema|cas pratique|cas clinique|cas concret|cas|caso cl[ií]nico|caso pr[aá]ctico|caso|case study|case|[eé]tude de cas|sujet|dossier|[eé]preuve|activit[eé]|questions? de cours|questions? courtes?|partie|parte|part|section|secci[oó]n|teil|dissertation|commentaire de texte|commentaire d[\'’]arr[eê]t|commentaire compos[eé]|commentaire|synth[eè]se de documents|synth[eè]se|r[eé]daction|composition|version|th[eè]me|essai|analyse de documents?|[eé]tude de documents?|essay|qcm|mise en situation|application';
const RX_H=new RegExp('^(?:[-–—•*#]+\\s*)?('+KW+')(?![\\wàâéèêëîïôûùç])\\s*(?:n\\s*[°ºo]\\.?\\s*)?(\\d{1,2}|[IVX]{1,5}|[A-H])?(?![\\wàâéèêëîïôûùç\'’])\\s*(.*)$','i');
const BIG=/^(partie|parte|part|section|seccion|teil|sujet|dossier|epreuve)/;
const PTS=/(?:^|[(\[\s,:–—-])(?:sur\s*)?(\d{1,3}(?:[.,]\d{1,2})?|½)\s*(?:points?|pts?|puntos?|marks?|punkte|punti|pontos?)\b/i;
const MK='corrig[eé]s?|corrections?|solutions?|soluci[oó]n(?:es)?|[eé]l[eé]ments? de (?:correction|r[eé]ponse|corrig[eé])|proposition de (?:corrig[eé]|correction)|bar[eè]me et corrig[eé]|r[eé]ponses?(?: attendues?)?|answers?(?: key)?|l[öo]sung(?:en)?|soluzion[ei]|respuestas?';
const RX_M=new RegExp('^(?:[-–—•*#]+\\s*)?('+MK+')(?![\\wàâéèêëîïôûùç])\\s*(.*)$','i');
const S_Q=/^(?:questions?|q|pregunta|cuesti[oó]n|frage|domanda|quest[aã]o)\s*[.\-]?\s*(?:n\s*[°ºo]\.?\s*)?(\d{1,3}|[lI|](?=[\s.:)]))(?![\d\w])\s*[:.)\-–—]?\s*/i;
const S_D=/^(\d{1,2})[.](\d{1,2})(?![\d.,]*\d)\s*[.)\-–:]?\s*(?=\S)/;
const S_N=/^(?:\((\d{1,3})\)|(\d{1,3})\s*(?:[.)]|°\s*[.)\-]?|\s?[-–—/](?=\s)|º\s*[.)]?))\s*(?!\d)/;
const S_L=/^(?:\(([a-z])\)|([a-z])\s*[).](?!\w[.)]))\s*(?=\S)/;
const S_R=/^([IVX]{1,5})\s*(?:[.)]|\s?[-–—:](?=\s))\s*(?=\S)/;
const S_U=/^([A-H])\s*(?:[.)]|\s?[-–—:](?=\s))\s*(?=\S)/;
const VERB=/^(?:\W*)(calcul|mont|d[eé]mont|d[eé]termin|justifi|en d[eé]dui|d[eé]dui|donn|expliqu|[eé]cri|[eé]tudi|r[eé]so|trac|repr[eé]sent|v[eé]rifi|conclu|quel|comment|pourquoi|que |qu['’]|combien|d[eé]fini|cit|compar|analys|propos|compl[eé]t|impl[eé]ment|programm|discut|identifi|d[eé]cri|find|show|prove|compute|explain|describe|give|what|why|how|calcula|demuestra|explica|halla|define|soit|on |si )/i;
const romN=r=>{const V={I:1,V:5,X:10};let s=0;for(let i=0;i<r.length;i++){const a=V[r[i]],b=V[r[i+1]]||0;s+=a<b?-a:a;}return s;};
const num=x=>x==null?null:/^\d+$/.test(x)?+x:/^[IVX]+$/.test(x)?romN(x):/^[A-H]$/i.test(x)?x.toUpperCase().charCodeAt(0)-64:null;
const ptsOf=t=>{const m=String(t||'').match(PTS);if(m)return m[1]==='½'?.5:+m[1].replace(',','.');const s=String(t||'').match(/[(\[\s]\/\s*(\d{1,2}(?:[.,]\d)?)\s*[)\]]?\s*$/);return s?+s[1].replace(',','.'):null;};
const noPts=t=>clean(String(t||'').replace(/[(\[]?\s*(?:sur\s*)?(?:environ\s*)?(?:\d{1,3}(?:[.,]\d{1,2})?|½)\s*(?:points?|pts?|puntos?|marks?)\b\.?\s*[)\]]?/i,'').replace(/^[\s:.\-–—)]+|[\s:\-–—(]+$/g,''));
const PGNUM=/^\s*(?:p(?:age|[aá]g(?:ina)?)?\.?\s*)?\d{1,3}\s*(?:(?:\/|de|of|sur)\s*\d{1,3})?\s*$/i;
function usable(doc){   /* sans les en-têtes et pieds de page répétés, ni les numéros de page */
  const L=doc.lines;if(doc.kind!=='pg')return L.map((l,i)=>Object.assign({i},l));doc.edge=[];
  /* copie AMC : repère « +32/1/58+ » en haut, ronds noirs dans les coins */
  const amc={};L.forEach(l=>{if(l.y0<.16&&/\+\s?\d+\s?\/\s?\d+\s?\/\s?\d+\s?\+/.test(l.t))amc[l.p]=Math.min(.13,l.y1+.012);});doc.amc=Object.keys(amc).length?amc:null;
  const cnt=new Map(),nm=t=>fold(t).replace(/\d+/g,'#');L.forEach(l=>{if(l.y0<.1||l.y1>.9){const k=nm(l.t)+(l.y0<.5?'^':'_');(cnt.get(k)||cnt.set(k,new Set()).get(k)).add(l.p);}});
  const out=[];L.forEach((l,i)=>{if(amc[l.p]&&(l.y1<=amc[l.p]||l.y0>.915)){doc.edge.push(l);return;}const ed=l.y0<.1||l.y1>.9;if(ed&&(PGNUM.test(l.t)||(doc.n>1&&(cnt.get(nm(l.t)+(l.y0<.5?'^':'_'))||{size:0}).size>=Math.max(2,Math.ceil(doc.n*.5))&&!RX_H.test(l.t)&&!S_Q.test(l.t)))){doc.edge.push(l);return;}out.push(Object.assign({i},l));});
  return out;
}
/* titre d'exercice ? → {kw, n, t} */
function headOf(l,med){
  const m=l.t.match(RX_H);if(!m)return null;const kw=fold(m[1]),n=m[2]&&!(m[2]==='I'&&/^[’']/.test(m[3]))?m[2]:null,rest=m[3]||'',big=l.hd||l.bo>.55||l.h>med*1.12||l.t===l.t.toUpperCase();
  if(l.t[0]!==l.t[0].toUpperCase()&&/[a-zà-ÿ]/.test(l.t[0]))return null;
  if(n&&/^[A-Z]$/.test(n)&&rest&&/^[a-zà-ÿ]/.test(rest)&&!big)return null;
  if(n){if(/^[,;]/.test(rest)||(/^[a-zà-ÿ]/.test(rest)&&!big&&!PTS.test(rest))||rest.length>160)return null;if(/^(cas|case|part|section|application|version|theme|problem)$/.test(kw)&&!big&&rest&&!/^[:.\-–—(]/.test(rest))return null;}
  else{if(/^(partie|parte|part|section|cas|case|caso|theme|version|application|problem|problema|qcm)$/.test(kw)&&!(big&&l.t.length<42)&&!/^(qcm)$/.test(kw))return null;if(l.t.length>75||!(big||/:$/.test(l.t)||PTS.test(l.t)||rest===''))return null;if(rest&&/^[a-zà-ÿ]/.test(rest)&&!big&&!PTS.test(rest))return null;if(/[.?!]$/.test(rest)&&!big)return null;}
  return {kw,n,t:l.t};
}
/* « Corrigé », « Réponse : … », « Correction de l'exercice 2 » → {ref, inline} */
function markOf(l,med){
  const m=l.t.match(RX_M);if(!m)return null;const rest=clean(m[2]),kw=fold(m[1]);
  if(l.t[0]!==l.t[0].toUpperCase())return null;
  const rf=rest.match(new RegExp('^(?:du |de l[\'’]|de la |de |des |-|–|:)?\\s*(?:'+KW+'|question|q)\\s*(?:n\\s*[°ºo]\\s*)?(\\d{1,2}|[IVX]{1,4}|[A-H])\\b','i'));
  if(rf)return {ref:num(rf[1].toUpperCase()),q:/question|\bq\b/i.test(rf[0])};
  if(!rest||/^[:.\-–—]+$/.test(rest))return {};
  if(/^[:.]\s*\S/.test(rest)||/^[-–—]\s+\S/.test(rest))return {inl:1};
  if(rest.length<60&&(l.bo>.55||l.hd||l.h>med*1.12||l.t===l.t.toUpperCase())&&!/^r[eé]ponse|^answer|^respuesta/i.test(kw+' '+rest))return {};
  return null;
}
/* meilleure façon de numéroter les questions dans un morceau de texte */
function seqs(L,last){
  const T={q:[],d:[],n:[],l:[]};
  const add=(k,l,v,len)=>{const A=T[k],p=A[A.length-1],e=p?p.v+1:null;
    if(!p){if(v===1||(last[k]&&v===last[k]+1)||(k==='q'&&v<400))A.push({l,v,len});return;}
    const al=k==='q'||Math.abs(l.x-A[0].l.x)<.045||l.bo>.5;
    if(v===e&&al)A.push({l,v,len});else if(v===e+1&&al&&(k==='q'||l.bo>.5||Math.abs(l.x-A[0].l.x)<.012)&&k!=='l')A.push({l,v,len});};
  L.forEach(l=>{const t=l.t;let m;
    if((m=t.match(S_Q))){add('q',l,/\d/.test(m[1])?+m[1]:1,m[0].length);return;}
    if((m=t.match(S_D))&&+m[1]<30&&+m[2]<30){const A=T.d,p=A[A.length-1],a=+m[1],b=+m[2];if((!p&&b<=1&&t.length>m[0].length+6)||(p&&((a===p.a&&b===p.b+1)||(a===p.a+1&&b<=1))))A.push({l,v:a*100+b,a,b,len:m[0].length});return;}
    if((m=t.match(S_N))){const v=+(m[1]||m[2]);if(v>0&&v<200&&(t.length>m[0].length||l.bo>.5))add('n',l,v,m[0].length);return;}
    if((m=t.match(S_L)))add('l',l,(m[1]||m[2]).charCodeAt(0)-96,m[0].length);
  });
  const ok=[];if(T.q.length)ok.push(['q',T.q]);if(T.d.length>1)ok.push(['d',T.d]);if(T.n.length)ok.push(['n',T.n]);if(T.l.length>1)ok.push(['l',T.l]);
  if(!ok.length)return null;
  ok.sort((a,b)=>a[1][0].l.i-b[1][0].l.i);let B=ok[0];
  const Q=ok.find(o=>o[0]==='q'),N=ok.find(o=>o[0]==='n'),Dd=ok.find(o=>o[0]==='d');
  if(Q&&(Q[1].length>1||Q[1][0].l.i<=B[1][0].l.i))B=Q;else if(B[0]==='l'&&N&&N[1].length>B[1].length)B=N;
  else if(Dd&&N&&N[1].length===1&&Dd[1].length>2)B=Dd;
  if(B[0]==='n'&&B[1].length===1&&B[1][0].v===1&&B[1][0].l.bo<.5&&L.length>25&&!VERB.test(B[1][0].l.t.slice(B[1][0].len)))return null;
  return {k:B[0],A:B[1]};
}
/* réponses proposées a) b) c)… (QCM sans cases) et non des sous-questions */
function optsOf(L){
  const O=[];L.forEach(l=>{const m=l.t.match(/^(?:[☐□◻❑❒☑☒■▢○◯]\s*)?\(?([A-Ha-h])\s*[).\-–:]\s*(\S.*)$/);if(m){const k=m[1].toUpperCase().charCodeAt(0)-65;if(k===O.length)O.push({t:m[2],l});}});
  if(O.length<3)return null;const sub=O.filter(o=>VERB.test(o.t)&&(/[?.:]$/.test(o.t)||o.t.length>45)||PTS.test(o.t)).length;if(sub>=O.length*.4)return null;
  if(O.filter(o=>o.t.length>(L.some(l=>l.p)?170:420)).length>1)return null;return O.map(o=>o.t);
}
function cuts(docs){
  const C=[];let ei=0,qi=0;const E=[];   /* E : exercices de l'énoncé, dans l'ordre */
  const mk=(d,l,o)=>{const c=Object.assign({d},docs[d].kind==='pg'?{p:l.p,y:+Math.max(0,l.y0-.004).toFixed(4)}:{b:l.b},o);C.push(c);return c;};
  docs.forEach((doc,d)=>{
    const L=usable(doc);if(!L.length)return;const hs=L.map(l=>l.h).sort((a,b)=>a-b),med=hs[hs.length>>1]||1;
    /* titres d'exercices et mots « Corrigé » */
    let H=[],M=[];L.forEach((l,k)=>{const m=markOf(l,med);if(m){M.push(Object.assign(m,{l,k}));return;}const h=headOf(l,med);if(h)H.push(Object.assign(h,{l,k}));});
    /* même titre écrit deux fois de suite (haut de page) : une seule fois */
    H=H.filter((h,i)=>!(i&&h.n&&H[i-1].n===h.n&&H[i-1].kw===h.kw&&h.k-H[i-1].k<3));
    if(H.filter(h=>h.n).length<2){   /* I. II. III. ou A. B. en gras = exercices */
      const R=[];[[S_R,romN],[S_U,x=>x.charCodeAt(0)-64]].forEach(([rx,f],z)=>{if(R.length>1)return;R.length=0;L.forEach((l,k)=>{const m=l.t.match(rx);if(!m||M.some(x=>x.k===k))return;const v=f(m[1]);if(v===R.length+1&&(z===0||l.bo>.5||l.hd)&&(l.bo>.4||l.hd||l.t.length<110||z===0))R.push({kw:'partie',n:m[1],t:l.t,l,k});});});
      if(R.length>1)H=H.filter(h=>!h.n).concat(R).sort((a,b)=>a.k-b.k);
      else{   /* « 1 Complexité (4 pts) » puis 1.1, 1.2 : le grand titre est l'exercice */
        const T=[];L.forEach((l,k)=>{const m=l.t.match(/^(\d{1,2})\s*[.)\-–]?\s+([A-ZÀ-Ý].*)$/);if(!m||+m[1]!==T.length+1||!(l.hd||l.bo>.5||PTS.test(l.t)||l.h>med*1.1))return;
          for(let j=k+1;j<Math.min(L.length,k+40);j++){const q=L[j].t.match(S_D);if(q){if(+q[1]===+m[1])T.push({kw:'exercice',n:m[1],t:l.t,l,k});break;}}});
        if(T.length)H=H.filter(h=>!h.n).concat(T).sort((a,b)=>a.k-b.k);}}
    /* « Partie A » dans un exercice = sous-titre ; « Partie 1 » au-dessus d'exercices = grand titre */
    const top=H.find(h=>h.n),tk=top&&(BIG.test(top.kw)?'big':'ex'),hasEx=H.some(h=>!BIG.test(h.kw)&&h.n);
    H.forEach(h=>{h.sub=!!(top&&hasEx&&BIG.test(h.kw)&&h.n);});
    const ev=[].concat(H.map(h=>({k:h.k,h})),M.map(m=>({k:m.k,m}))).sort((a,b)=>a.k-b.k);
    let sol=d>0,ex=null,sx=null,sq=null,q=null,seen=new Map(),last={},gp='',order=0;
    const key=h=>(h.n?num(h.n.toUpperCase()):'')+'|'+(h.n?'':h.kw);
    const newEx=(l,h)=>{ex={id:'e'+(++ei),kn:h&&h.n?num(h.n.toUpperCase()):null,kk:h?key(h):'',qs:[]};E.push(ex);q=null;const T=h?noPts(h.t):'';mk(d,l,{id:ex.id,k:'e',t:T.slice(0,120),g:gp||undefined,pts:h?ptsOf(h.t)??ptsOf((L[L.indexOf(l)+1]||{}).t):null});return ex;};
    const setSol=(l,of)=>{const pv=C[C.length-1];if(pv&&pv.k==='s'&&pv.d===d&&pv.of===of&&(docs[d].kind==='pg'?pv.p===l.p&&Math.abs(pv.y-(l.y0-.004))<.0005:pv.b===l.b))return;mk(d,l,{k:'s',of});};
    const region=(a,b)=>{   /* questions entre deux titres */
      const Z=L.slice(a,b);if(!Z.length)return;
      const s=seqs(Z,last);
      if(!s)return;
      s.A.forEach((o,i)=>{const lab=s.k==='d'?o.a+'.'+o.b:s.k==='l'?String.fromCharCode(96+o.v):String(o.v);
        if(sol){const X=sx||ex||E[E.length-1];if(!X)return;let t=sx==='*'?null:X.qs.find(x=>x.lab===lab);
          if(!t&&(sx==='*'||(!sx&&d>0))){const Y=E.find(e=>e.qs.some(x=>x.lab===lab));t=Y&&Y.qs.find(x=>x.lab===lab);}
          if(t&&t!==inl){setSol(o.l,t.id);inl=null;return;}
          if(d===0&&!t&&(inl||!sx||sx===ex)){sol=false;sx=null;inl=null;}else return;}
        if(!ex)newEx(o.l,null);
        const tw=s.k==='q'&&o.l.t.slice(o.len).match(/\bQ\s?\.?\s?(\d{1,3})\b/),two=tw&&+tw[1]===o.v+1?tw[1]:'';   /* deux questions côte à côte */
        q={id:'q'+(++qi),lab,v:o.v};ex.qs.push(q);last[s.k]=o.v;
        mk(d,o.l,{id:q.id,k:'q',n:two?lab+' et '+two:lab,t:'',pts:ptsOf(o.l.t)});});
    };
    let inl=null,at=0;
    if(sol&&E.length)sx=null;
    for(let i=0;i<=ev.length;i++){
      const e=ev[i],k=e?e.k:L.length;region(at,k);if(!e)break;at=k+1;
      if(e.h){const h=e.h;
        if(h.sub&&sol){const R=sx&&sx!=='*'?sx.root||sx:null;if(R){const X=E.find(x=>x.kk===R.kk+'>'+key(h));sx=X||R;if(X)setSol(h.l,X.id);}continue;}
        if(h.sub){const nx=ev[i+1];if(tk==='big'||(nx&&nx.h&&!nx.h.sub&&nx.k-k<4)){gp=noPts(h.t);continue;}
          /* « Partie A » à l'intérieur d'un exercice : la numérotation repart → on garde les questions distinctes */
          if(ex){const r=seqs(L.slice(k+1,(ev[i+1]||{k:L.length}).k),{});if(r&&r.A[0].v===1&&ex.qs.length){const T=ex.root||ex;newEx(h.l,{t:(C.find(c=>c.id===T.id)||{}).t+' · '+noPts(h.t),n:null,kw:'partie'});ex.root=T;ex.kk=T.kk+'>'+key(h);C[C.length-1].par=T.id;C[C.length-1].pts=ptsOf(h.t);last={};}}
          continue;}
        const kk=key(h),S=E.find(x=>x.kk===kk&&x.kk!=='|');
        if(sol){const X=S||(d>0?E[order]:null);if(X&&!(d===0&&!S)){sx=X;order=E.indexOf(X)+1;setSol(h.l,X.qs.length===1?X.qs[0].id:X.id);continue;}
          if(d>0)continue;sol=false;sx=null;}
        else if(S&&S!==ex&&E.length>1&&E.indexOf(S)===0&&d===0&&/corrig|correct|solution/i.test(doc.name)===false&&E.length>=2&&h.n&&L.length-k>8){   /* les exercices recommencent à 1 sans le mot « corrigé » : c'est quand même le corrigé */
          sol=true;sx=S;setSol(h.l,S.id);continue;}
        newEx(h.l,h);if(!/^(q|n)$/.test('')){last={};}
        const nx=ev[i+1];void nx;
      }else{const m=e.m;sol=true;inl=null;
        if(m.ref!=null&&!m.q){const X=E.find(x=>x.kn===m.ref)||(ex&&ex.kn==null?ex:null);if(X){sx=X;setSol(m.l,X.qs.length===1?X.qs[0].id:X.id);continue;}}
        if(m.ref!=null&&m.q){const t=(ex||{qs:[]}).qs.find(x=>x.v===m.ref);if(t){sx=ex;setSol(m.l,t.id);continue;}}
        if(q&&ex&&ex.qs[ex.qs.length-1]===q){sx=ex;inl=q;
          /* tout le corrigé à la fin, ou juste celui de cette question ? on regarde si la suite recommence au début */
          const r=seqs(L.slice(k+1,(ev[i+1]||{k:L.length}).k),last),nh=ev[i+1]&&ev[i+1].h,again=nh&&E.some(x=>x.kk===key(nh)&&x.kk!=='|');
          if(r&&r.A[0].v===1&&(ex.qs.length>1||ex.qs[0].v>1)){inl=null;if(ex.qs[0].v>1||E.length>1&&!again){sx='*';mk(d,m.l,{k:'x',t:'Corrigé'});}else setSol(m.l,ex.id);}else if(again&&!m.inl&&nh&&ev[i+1].k-k<4){inl=null;sx=null;mk(d,m.l,{k:'x',t:'Corrigé'});}else setSol(m.l,q.id);
        }else if(ex){const nh=ev[i+1]&&ev[i+1].h;sx=ex;if(nh&&ev[i+1].k-k<4&&E.some(x=>x.kk===key(nh)&&x.kk!=='|')){sx=null;mk(d,m.l,{k:'x',t:'Corrigé'});}else setSol(m.l,ex.id);}
        else if(d>0){sol=true;}
      }}
    /* document corrigé séparé : rien trouvé, ou début sans titre → corrigé entier */
    if(d>0&&!C.some(c=>c.d===d)){if(E.length)mk(d,L[0],{k:'s',of:'*'});}
  });
  /* aucun repère : tout le document est un seul sujet (dissertation, commentaire, photo d'un exercice) */
  if(!C.some(c=>c.k==='e'||c.k==='q')&&docs[0].lines.length){const c=C.filter(x=>x.d>0);C.length=0;const l=usable(docs[0])[0]||docs[0].lines[0];C.push(Object.assign({d:0},docs[0].kind==='pg'?{p:l.p,y:0}:{b:0},{id:'e1',k:'e',t:'',pts:null}),...c.map(x=>Object.assign(x,{of:'e1'})));}
  if(!docs[0].lines.length&&docs[0].kind==='pg')C.push({d:0,p:1,y:0,id:'e1',k:'e',t:'',pts:null});
  boxCuts(docs,C);
  return order(docs,C);
}
const posOf=c=>c.b!=null?c.b:c.p+c.y;
function order(docs,C){return C.sort((a,b)=>a.d-b.d||posOf(a)-posOf(b)||(a.k==='e'?-1:1));}
/* QCM à cases : ce qui suit la dernière case d'une question (schéma, énoncé commun) appartient aux questions d'après */
function boxCuts(docs,C){
  docs.forEach((doc,d)=>{if(doc.kind!=='pg'||doc.boxes.length<4)return;order(docs,C);const L=usable(doc);let nn=0;
    C.filter(c=>c.d===d&&c.k==='q').forEach(c=>{
      const Z=C.filter(x=>x.d===d),i=Z.indexOf(c),nx=Z[i+1],a=c.p+c.y,b=nx?nx.p+nx.y:doc.n+1;if(!nx||nx.k!=='q')return;
      const B=doc.boxes.filter(o=>o.p+o.y>a-.002&&o.p+o.y<b);if(B.length<2)return;{const g=B.findIndex((o,k)=>k&&o.p>B[k-1].p&&o.y>.2);if(g>0)B.length=g;}const lb=B.reduce((m,o)=>Math.max(m,o.p+o.y+o.h),0),bh=B[0].h;
      /* fin du texte de la dernière réponse (deux lignes possibles) */
      const R=L.filter(l=>l.p+l.y0>lb+bh*1.15&&l.p+l.y1<b+.002&&l.t.length>3);if(!R.length)return;
      const f=R.find((l,k)=>l.p>B[B.length-1].p||l.p+l.y0-lb>bh*2.2||(k&&l.p+l.y0-(R[k-1].p+R[k-1].y1)>bh*.9));if(!f)return;
      C.push({d,p:f.p,y:+(f.y0-.006).toFixed(4),id:'eb'+(++nn)+'_'+d,k:'e',t:'',pts:null,ctx:1});});
    /* zone réservée au correcteur d'une question à rédiger (AMC) : ce qui suit est la copie corrigée */
    L.filter(l=>/r[eé]serv[eé] au correct/i.test(l.t)).forEach(l=>{const q=C.filter(x=>x.d===d&&x.k==='q'&&x.p+x.y<l.p+l.y0).pop();if(q&&!C.some(x=>x.k==='s'&&x.of===q.id)){q.open=1;C.push({d,p:l.p,y:+Math.max(0,l.y0-.012).toFixed(4),k:'s',of:q.id});}});
  });
}

/* ═════════ 5. EXERCICES PRÊTS À TRAVAILLER ═════════ */
function build(docs,C){
  C=order(docs,C.slice());const EX=[],byId={};let ex=null;
  const lim=docs.map(doc=>{const m={};(doc.edge||[]).forEach(l=>{const o=m[l.p]=m[l.p]||[0,1];if(l.y1<.13)o[0]=Math.max(o[0],l.y1+.003);else if(l.y0>.87)o[1]=Math.min(o[1],l.y0-.003);});if(doc.amc)Object.keys(doc.amc).forEach(p=>{const o=m[p]=m[p]||[0,1];o[0]=Math.max(o[0],doc.amc[p]);o[1]=Math.min(o[1],.915);});return p=>m[p]||[0,1];});
  const zone=(c,nx)=>{const doc=docs[c.d];if(!doc)return [];
    if(doc.kind!=='pg'){const e=nx&&nx.d===c.d?nx.b:doc.bl.length;return e>c.b?[{d:c.d,b0:c.b,b1:e}]:[];}
    const e=nx&&nx.d===c.d?{p:nx.p,y:nx.y}:{p:doc.n,y:1},Z=[];for(let p=c.p;p<=e.p;p++){const [a,b]=lim[c.d](p),y0=p===c.p?Math.max(c.y,0):a,y1=p===e.p?Math.min(e.y,b):b;
      if(y1-y0<.006)continue;if(p>c.p&&p===e.p&&!doc.lines.some(l=>l.p===p&&l.y0>=y0-.002&&l.y1<=y1+.004)&&y1<.25)continue;Z.push({d:c.d,p,y0:+y0.toFixed(4),y1:+y1.toFixed(4)});}
    return Z;};
  let first=null;
  C.forEach((c,i)=>{const z=zone(c,C[i+1]);
    if(c.k==='e'){ex={id:c.id,t:c.t||'',g:c.g||'',pts:c.pts,ctx:c.ctx,par:c.par,z,sol:[],qs:[]};EX.push(ex);byId[c.id]=ex;first=first||c;}
    else if(c.k==='q'){if(!ex){ex={id:'e0',t:'',pts:null,z:[],sol:[],qs:[]};EX.push(ex);byId.e0=ex;}const q={id:c.id,n:c.n||'',t:c.t||'',pts:c.pts,z,sol:[],open:c.open};ex.qs.push(q);byId[c.id]=q;first=first||c;}
    else if(c.k==='s'&&c.of==='*')EX.forEach(e=>e.sol.push(...z));});
  C.forEach((c,i)=>{if(c.k==='s'&&byId[c.of])byId[c.of].sol.push(...zone(c,C[i+1]));});
  /* début du document (consignes) */
  const head=[];if(first&&first.d===0){const f=docs[0].kind==='pg'?{d:0,p:1,y:0}:{d:0,b:0};if(posOf(first)>posOf(f)+.02)head.push(...zone(f,C[0]));}
  /* un « corrigé » qui n'est que le titre de l'exercice ne compte pas */
  EX.forEach(e=>{if(e.qs.length&&e.sol.length){const t=textOf(docs,e.sol);if(t.replace(/\s/g,'').length<42&&e.sol.every(z=>!z.p||z.y1-z.y0<.05))e.sol=[];}});
  EX.forEach(e=>{
    if(!e.qs.length){e.qs.push({id:e.id+'_',n:'',t:'',pts:e.pts,z:e.z,sol:e.sol,solo:1});e.z=[];e.sol=[];}
    e.qs.forEach(q=>{
      q.txt=textOf(docs,q.z);q.boxes=[];
      q.z.forEach((z,zi)=>{if(z.p)docs[z.d].boxes.forEach((b,bi)=>{const cy=b.y+b.h/2;if(b.p===z.p&&cy>z.y0&&cy<z.y1)q.boxes.push(Object.assign({z:zi,i:bi},b));});});
      const am=q.boxes.filter(b=>b.m);
      if(q.open||q.boxes.length<2)q.boxes=[];
      if(q.boxes.length){q.type='box';const K=q.boxes.map((b,i)=>b.m==='ok'||b.m==='miss'?i:-1).filter(i=>i>=0);if(am.length)q.key=K;else{const f=q.boxes.map((b,i)=>b.f>.3?i:-1).filter(i=>i>=0);if(f.length&&f.length<q.boxes.length)q.seen=f;}q.multi=q.key?q.key.length!==1:/plusieurs|toutes|cochez les|♣|\*|vraies|correctes|une ou/i.test(q.txt);}
      else{const o=optsOf(linesIn(docs,q.z));if(o){q.type='opt';q.opts=o;const s=textOf(docs,q.sol),m=s.match(/(?:r[eé]ponses?|solution|correct[a-z]*|corrig[eé]|bonnes?|answer|respuesta)[^A-Za-z]{0,12}\(?([A-H](?:\s*(?:,|et|y|and|\/|-|\+)\s*[A-H])*)\b/i)||s.match(/^\W*(?:\d+\s*[.)\-:]\s*)?\(?([A-H](?:\s*(?:,|et|\/|\+)\s*[A-H])*)\)?(?:[\s.:)\-–]|$)/);
          if(m){const K=[...new Set(m[1].toUpperCase().match(/[A-H]/g).map(x=>x.charCodeAt(0)-65))].filter(k=>k<o.length);if(K.length)q.key=K;}q.multi=q.key?q.key.length>1:/plusieurs|toutes les|vraies/i.test(q.txt);}else q.type='txt';}
      /* note écrite dans la marge par le correcteur : 2/3 */
      q.z.forEach(z=>{if(z.p)(docs[z.d].over||[]).forEach(o=>{const m=o.p===z.p&&o.y>z.y0&&o.y<z.y1&&clean(o.t).match(/^(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/);if(m){q.max=(q.max||0)+ +m[2].replace(',','.');}});});
      if(q.max)q.pts=q.max;else if(q.pts==null){const t=q.txt;q.pts=q.solo?null:ptsOf(t.slice(0,90))??ptsOf(t.slice(-40));}
    });
    if(e.pts!=null&&e.qs.length===1&&e.qs[0].pts==null)e.qs[0].pts=e.pts;
    });
  EX.forEach(e=>{if(e.par&&byId[e.par]&&e.pts==null)return;const F=EX.filter(x=>x.par===e.id&&x.pts==null),QS=[].concat(e.qs,...F.map(x=>x.qs));   /* « Partie B » partage les points de son problème */
    const kn=QS.filter(q=>q.pts!=null),s=kn.reduce((a,q)=>a+q.pts,0),no=QS.length-kn.length;
    if(no&&e.pts!=null&&e.pts>s){const v=Math.round((e.pts-s)/no*100)/100;QS.forEach(q=>{if(q.pts==null){q.pts=v;q.auto=1;}});}
    else QS.forEach(q=>{if(q.pts==null){q.pts=1;q.auto=1;}});
  });
  return {ex:EX.filter(e=>e.qs.some(q=>q.z.length||q.txt)),head};
}
function linesIn(docs,Z){const o=[];Z.forEach(z=>{const L=docs[z.d].lines;L.forEach(l=>{if(z.p?(l.p===z.p&&(l.y0+l.y1)/2>z.y0&&(l.y0+l.y1)/2<z.y1):(l.b>=z.b0&&l.b<z.b1))o.push(l);});});return o;}
const textOf=(docs,Z)=>linesIn(docs,Z).map(l=>l.t).join('\n');
/* matière devinée et durée de l'épreuve */
const FIL=[['info',/\b(algorithm|python|java|sql|programm|r[eé]seau|routeur|adresse ip|complexit[eé]|boucle|tableau trié|pile|arbre binaire|classe|pointeur|octet|processus|linux|html|base de donn)/gi],['prepa',/(\b(fonction|d[eé]riv|int[eé]gral|matrice|suite|limite|d[eé]montrer|montrer que|vecteur|probabilit|[eé]quation|polyn[oô]me|convergen|nombre complexe|ensemble)\b|[∫∑√∀∃∈ℝ≤≥])/gi],['sciences',/\b(vitesse|acc[eé]l[eé]ration|force|[eé]nergie|mol[eé]cul|r[eé]action|solution aqueuse|concentration|tension|courant|r[eé]sistance|newton|joule|cellule|adn|enzyme|ph\b|thermodynam)/gi],['droit',/\b(juridi|article \d|arr[eê]t|cour de cassation|code civil|contrat|tribunal|jurisprudence|loi du|conseil d['’][eé]tat|responsabilit[eé]|syllogisme|pr[eé]judice)/gi],['eco',/\b(march[eé]|entreprise|co[uû]t|b[eé]n[eé]fice|chiffre d['’]affaires|bilan|comptab|offre|demande|inflation|pib|marketing|amortissement|tr[eé]sorerie)/gi],['psy',/\b(psycholog|cognitif|participants|hypoth[eè]se|m[eé]moire de travail|comportement|freud|piaget|variable (?:ind[eé]pendante|d[eé]pendante)|attachement)/gi],['lettres',/\b(dissertation|commentaire|auteur|po[eè]me|roman|vers|extrait|narrateur|citation|probl[eé]matique|traduire|translate|essay)/gi],['kine',/\b(patient|muscle|articulation|r[eé][eé]ducation|douleur|kin[eé]|physiotherap|paciente|m[uú]sculo|fractur|tendin|genou|rachis)/gi]];
function info(docs){const t=docs.map(d=>d.lines.map(l=>l.t).join('\n')).join('\n').slice(0,60000),S=FIL.map(([k,r])=>[k,new Set((t.match(r)||[]).map(x=>fold(x))).size*2+Math.min(12,(t.match(r)||[]).length)]).sort((a,b)=>b[1]-a[1]);
  const m=t.match(/dur[eé]e\s*(?:de l['’][eé]preuve|totale|conseill[eé]e)?\s*[:=]?\s*(?:environ\s*)?(\d{1,3})\s*(h(?:eures?)?|min(?:utes?)?|mn|m)\b\.?\s*(\d{2})?/i)||t.match(/(?:duraci[oó]n|time allowed|duration)\s*[:=]?\s*(\d{1,3})\s*(h(?:oras?|ours?)?|min(?:utos?|utes?)?)\b\s*(\d{2})?/i);
  const min=m?(/^h/i.test(m[2])?+m[1]*60+(+m[3]||0):+m[1]):0;
  return {fil:S[0][1]>=5?S[0][0]:'',min:min>=5&&min<=600?min:0};}
window.KSR={load,cuts,build,info,annLines,boxes,textOf,order,posOf,ACCEPT,esc,clean,fold,optsOf};
})();
