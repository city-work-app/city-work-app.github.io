/* =========================================================
   kc-clic-droit.js — Kiné+ v133 (10 déc. 2026)
   1. « Expliquer une zone » : on trace un cadre sur le PDF (tableau, schéma, radio…) → l'image est envoyée
      à l'IA gratuite (Gemini voit l'image) qui l'explique. window.kcZoneAsk().
      Entrées : bouton « crop_free » des barres du haut (Cours ↔ Annales / Mes PDF et panneau cours du QCM),
      clic droit sur une page (kc-pdf-lecteur.js, data-cx="zone"), raccourci clavier « zone » (kc-shortcuts.js).
   2. Clic droit partout : sur une carte (cours, matière, dossier, annale, flashcards, carte mentale…) → son menu « ⋯ »
      s'ouvre à la souris ; ailleurs → menu de la page (ses boutons : Nouveau dossier, Importer…) + Retour, Rechercher,
      Raccourcis clavier. Champs de texte, texte sélectionné, PDF, cartes mentales, ville : menus habituels.
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const PGSEL='#ca-viewer .ca-page,#kst .kst-pg';

/* ═════════ 1. Expliquer une zone (image) ═════════ */
function host(){return $('ca-viewer')||(D.body.classList.contains('kst-on')?$('kst'):null);}
let Z=null;
function zoneAsk(){
  if(Z){zoneEnd();return;}
  const h=host();
  if(!h||!h.querySelector(PGSEL)){notify('Ouvre d’abord un PDF (Cours ↔ Annales, Mes PDF ou le cours à côté du QCM)','err');return;}
  const o=D.createElement('div');o.id='k133-zone';o.className='k133-zone';
  o.innerHTML='<div class="k133-zhint"><span class="ms">crop_free</span><span>Trace un cadre autour du tableau, du schéma ou de l’image à expliquer</span><button type="button" data-z="x">Annuler <small>Échap</small></button></div><div class="k133-zbox" hidden></div>';
  D.body.appendChild(o);
  Z={o,h,st:null};zPlace();ZB.forEach(id=>{const b=$(id);if(b){b.classList.add('on');b.setAttribute('aria-pressed','true');}});
  const box=o.querySelector('.k133-zbox');
  o.addEventListener('pointerdown',e=>{
    if(e.target.closest('[data-z]')){zoneEnd();return;}
    if(e.button!==0)return;e.preventDefault();
    Z.st={x:e.clientX,y:e.clientY,id:e.pointerId};try{o.setPointerCapture(e.pointerId);}catch(_){}
    box.hidden=false;draw(e);
  });
  const draw=e=>{const s=Z&&Z.st;if(!s)return;const ob=o.getBoundingClientRect(),x0=Math.min(s.x,e.clientX),y0=Math.min(s.y,e.clientY);
    box.style.cssText=`left:${x0-ob.left}px;top:${y0-ob.top}px;width:${Math.abs(e.clientX-s.x)}px;height:${Math.abs(e.clientY-s.y)}px`;};
  o.addEventListener('pointermove',e=>{if(Z&&Z.st&&e.pointerId===Z.st.id)draw(e);});
  o.addEventListener('pointerup',e=>{
    if(!Z||!Z.st||e.pointerId!==Z.st.id)return;const s=Z.st;Z.st=null;
    const R={left:Math.min(s.x,e.clientX),top:Math.min(s.y,e.clientY),right:Math.max(s.x,e.clientX),bottom:Math.max(s.y,e.clientY)};
    if(R.right-R.left<14||R.bottom-R.top<14){box.hidden=true;return;}
    zoneEnd();capture(R);
  });
  /* la molette fait toujours défiler le document dessous */
  o.addEventListener('wheel',e=>{const sc=Z&&Z.h.querySelector('#kst-sc,.ca-scroll:not([hidden]),[id^="ca-scroll-"]');const el=D.elementsFromPoint(e.clientX,e.clientY).find(x=>x!==o&&!o.contains(x)&&x.scrollHeight>x.clientHeight+4&&/auto|scroll/.test(getComputedStyle(x).overflowY));(el||sc)&&((el||sc).scrollTop+=e.deltaY);},{passive:true});
  D.addEventListener('keydown',zKey,true);D.addEventListener('click',zSee);window.addEventListener('resize',zSee);
}
/* v229 : le voile commence sous la barre du haut. Avant, il la couvrait : le bouton du cadre ne recevait plus le clic, donc re-cliquer n'arrêtait rien */
const ZB=['k133-zca','k133-zst'];
function zPlace(){const r=Z.h.getBoundingClientRect(),b=Z.h.querySelector('.ca-body,#kst-sc'),t=[b].concat(Z.h.classList.contains('k230-demi')?[...Z.h.querySelectorAll('.ca-scroll')]:[]).reduce((m,e)=>e?Math.max(m,e.getBoundingClientRect().top):m,r.top);Z.o.style.cssText=`left:${r.left}px;top:${t}px;width:${r.width}px;height:${Math.max(0,r.bottom-t)}px`;}
/* un autre bouton de la barre a servi : lecteur fermé → fin, sinon le voile suit la nouvelle taille */
function zSee(){setTimeout(()=>{if(!Z)return;if(host()!==Z.h||!Z.h.isConnected)zoneEnd();else if(!Z.st)zPlace();},60);}
function zKey(e){if(e.key==='Escape'&&Z){e.preventDefault();e.stopPropagation();zoneEnd();}}
function zoneEnd(){if(!Z)return;Z.o.remove();Z=null;D.removeEventListener('keydown',zKey,true);D.removeEventListener('click',zSee);window.removeEventListener('resize',zSee);ZB.forEach(id=>{const b=$(id);if(b){b.classList.remove('on');b.setAttribute('aria-pressed','false');}});}

/* une partie de la page (fractions) en image, assez nette pour lire un tableau, sans être énorme */
function shot(cv,r){
  const x=r[0]*cv.width,y=r[1]*cv.height,w=(r[2]-r[0])*cv.width,h=(r[3]-r[1])*cv.height;if(!(w>4&&h>4))return '';
  let k=Math.min(1,1200/Math.max(w,h));if(Math.max(w,h)<700)k=Math.min(2,800/Math.max(w,h));
  const out=D.createElement('canvas');out.width=Math.max(1,Math.round(w*k));out.height=Math.max(1,Math.round(h*k));
  const g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,out.width,out.height);g.imageSmoothingQuality='high';
  try{g.drawImage(cv,x,y,w,h,0,0,out.width,out.height);return out.toDataURL('image/jpeg',.84);}catch(e){return '';}
}
/* v211 : capture d'un passage choisi (kc-pdf-lecteur.js, exWords) */
window.kcShot=(pg,r)=>{const cv=pg&&pg.querySelector('canvas:not(.k91-bdc)');return cv&&cv.width?shot(cv,r.map(v=>Math.max(0,Math.min(1,v)))):'';};
/* v232 : cadre à cheval sur deux pages (ou plus) : les morceaux sont mis l'un sous l'autre dans la même image, et leur texte à la suite */
async function words(pg,z){
  try{const k=window._k91,T=await k.pageText(pg.dataset.doc,+pg.dataset.p);let li=null,cur=[];const out=[];
    T.words.forEach(w=>{if(!k.inZone(z,w.x0,w.y0,w.x1,w.y1))return;if(li!==null&&w.li!==li){out.push(cur.join(' '));cur=[];}li=w.li;cur.push(w.t);});if(cur.length)out.push(cur.join(' '));
    const t=out.join('\n').trim();return k.seenText(pg,T,z)||t;}catch(e){return '';}
}
async function multi(L,mode){   /* L = [{el, r:[x0,y0,x1,y1] en fractions}] de haut en bas */
  const P=L.map(o=>{const cv=o.el.querySelector('canvas:not(.k91-bdc)'),b=o.el.getBoundingClientRect(),r=o.r;return {...o,cv,b,w:(r[2]-r[0])*b.width,h:(r[3]-r[1])*b.height,q:{left:b.left+r[0]*b.width,top:b.top+r[1]*b.height,right:b.left+r[2]*b.width,bottom:b.top+r[3]*b.height}};}).filter(o=>o.cv&&o.cv.width&&o.w>4&&o.h>4);
  if(!P.length){notify('Trace le cadre sur une page du PDF','err');return;}
  P.forEach(o=>{const fl=D.createElement('div');fl.className='k133-zflash';fl.style.cssText=`left:${o.q.left}px;top:${o.q.top}px;width:${o.w}px;height:${o.h}px`;D.body.appendChild(fl);setTimeout(()=>fl.remove(),900);});
  const T=[];for(const o of P)T.push(await words(o.el,o.r));const txt=P.length>1?T.map((t,i)=>t?`[Page ${P[i].el.dataset.p}]\n${t}`:'').filter(Boolean).join('\n\n'):T[0],n=T.join(' ').split(/\s+/).filter(Boolean).length;
  const W=Math.max(...P.map(o=>o.w)),H=P.reduce((s,o)=>s+o.h,0)+8*(P.length-1),k=Math.min(2.4,1500/Math.max(W,H)),c=D.createElement('canvas'),g=c.getContext('2d');c.width=Math.round(W*k);c.height=Math.round(H*k);g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';let y=0,img='';
  try{P.forEach(o=>{g.drawImage(o.cv,o.r[0]*o.cv.width,o.r[1]*o.cv.height,(o.r[2]-o.r[0])*o.cv.width,(o.r[3]-o.r[1])*o.cv.height,0,y*k,o.w*k,o.h*k);y+=o.h+8;});img=c.toDataURL('image/jpeg',.84);}catch(e){}
  if(!img||typeof window.kcExplain!=='function'){notify('Impossible de lire cette zone','err');return;}
  let course='';try{const V=window._k91.VV();course=(V&&V.P&&(V.P.courseName||V.P.name))||'';}catch(e){}if(!course&&$('kst-name'))course=$('kst-name').textContent.trim();
  const inQ=P[0].el.closest('#kst'),kst=inQ&&$('kst').getBoundingClientRect(),q=inQ&&$('qq'),rect={left:Math.min(...P.map(o=>o.q.left)),right:Math.max(...P.map(o=>o.q.right)),top:P[0].q.top,bottom:P[P.length-1].q.bottom},box=kst?{left:kst.left,right:kst.right,top:kst.top,bottom:kst.bottom}:null,question=q?q.textContent.trim().slice(0,400):'';
  if(mode==='tr'){window.kcExplain(n>1?{mode:'tr',term:txt,course,rect,box}:{mode:'tr',img,term:'Zone choisie',ctx:txt,course,rect,box});return;}
  window.kcExplain(n>2?{page:1,img,term:txt,course,question,rect,box}:{img,big:1,term:'Zone choisie',ctx:txt,course,question,rect,box});
}
window.kcZoneMulti=multi;
/* pages touchées par un cadre de l'écran, de haut en bas (un simple débord de quelques pixels ne compte pas) */
function under(R){const L=[];D.querySelectorAll(PGSEL).forEach(el=>{const b=el.getBoundingClientRect(),w=Math.min(R.right,b.right)-Math.max(R.left,b.left),h=Math.min(R.bottom,b.bottom)-Math.max(R.top,b.top);if(w<12||h<14||h<(R.bottom-R.top)*.05)return;
  L.push({el,t:b.top,r:[(Math.max(R.left,b.left)-b.left)/b.width,(Math.max(R.top,b.top)-b.top)/b.height,(Math.min(R.right,b.right)-b.left)/b.width,(Math.min(R.bottom,b.bottom)-b.top)/b.height]});});return L.sort((a,b)=>a.t-b.t);}
async function capture(R,mode){
  {const L=under(R).filter((o,i,a)=>o.el.parentNode===a[0].el.parentNode);if(L.length>1){multi(L,mode);return;}}
  /* la page sous le cadre (celle qui en contient la plus grande partie) */
  let best=null,ba=0;
  D.querySelectorAll(PGSEL).forEach(pg=>{const b=pg.getBoundingClientRect();const w=Math.min(R.right,b.right)-Math.max(R.left,b.left),h=Math.min(R.bottom,b.bottom)-Math.max(R.top,b.top);if(w>0&&h>0&&w*h>ba){ba=w*h;best=pg;}});
  const cv=best&&best.querySelector('canvas:not(.k91-bdc)');
  if(!cv||!cv.width){notify('Trace le cadre sur une page du PDF','err');return;}
  const cb=cv.getBoundingClientRect();
  const L=Math.max(R.left,cb.left),T=Math.max(R.top,cb.top),Rr=Math.min(R.right,cb.right),B=Math.min(R.bottom,cb.bottom);
  if(Rr-L<8||B-T<8){notify('Trace le cadre sur une page du PDF','err');return;}
  const img=shot(cv,[(L-cb.left)/cb.width,(T-cb.top)/cb.height,(Rr-cb.left)/cb.width,(B-cb.top)/cb.height]);if(!img){notify('Impossible de lire cette zone','err');return;}
  /* un petit flash bleu sur la zone envoyée */
  const fl=D.createElement('div');fl.className='k133-zflash';fl.style.cssText=`left:${L}px;top:${T}px;width:${Rr-L}px;height:${B-T}px`;D.body.appendChild(fl);setTimeout(()=>fl.remove(),900);
  /* texte de la page (aide l'IA à lire les mots du tableau) */
  let ctx='',zText='',zTab=null;
  try{const k91=window._k91;if(k91&&k91.pageText){const pb=best.getBoundingClientRect(),y0=(T-pb.top)/pb.height,y1=(B-pb.top)/pb.height,x0=(L-pb.left)/pb.width,x1=(Rr-pb.left)/pb.width;
    const Tx=await k91.pageText(best.dataset.doc,+best.dataset.p);
    if(Tx&&Tx.lines){const inZ=Tx.lines.filter(l=>l.y1>y0-.01&&l.y0<y1+.01&&l.x1>x0-.01&&l.x0<x1+.01).map(l=>l.t).join('\n');
      const all=Tx.lines.map(l=>l.t).join(' ').replace(/\s+/g,' ');
      ctx=(inZ?'[Texte lu dans la zone]\n'+inZ.slice(0,1800)+'\n\n':'')+'[Reste de la page]\n'+all.slice(0,900);}
    /* v135 : les mots DANS le cadre (centre du mot dedans), ligne par ligne → « Traduire » sans image (plus rapide) */
    if(Tx&&Tx.words){let li=null,cur=[];const out=[];
      const z=[x0,y0,x1,y1],inz=k91.inZone;   /* v209 : mots entiers, et le texte traduit s'il est affiché */
      Tx.words.forEach(w=>{if(!inz(z,w.x0,w.y0,w.x1,w.y1))return;if(li!==null&&w.li!==li){out.push(cur.join(' '));cur=[];}li=w.li;cur.push(w.t);});
      if(cur.length)out.push(cur.join(' '));zText=out.join('\n').trim();
      const seen=k91.seenText(best,Tx,z);if(seen){ctx='[Texte d’origine de la zone]\n'+zText+'\n\n'+ctx.replace(/^\[Texte lu dans la zone\][\s\S]*?\n\n/,'');zText=seen;}
      else if(window.kcTableText)zTab=window.kcTableText(Tx.words.filter(w=>inz(z,w.x0,w.y0,w.x1,w.y1)),pb.width/pb.height);}}}catch(e){console.warn('[zone]',e);}
  let course='';try{const V=window._k91&&window._k91.VV&&window._k91.VV();course=(V&&V.P&&(V.P.courseName||V.P.name))||'';}catch(e){}
  if(!course){const n=$('kst-name');if(n)course=n.textContent.trim();}
  const inQ=best.closest('#kst'),qq=inQ&&$('qq');
  const kst=inQ?$('kst').getBoundingClientRect():null;
  if(typeof window.kcExplain!=='function'){notify('L’IA n’est pas encore chargée, réessaie','err');return;}
  /* v142 : la zone contient du vrai texte et pas (ou presque pas) d'image → on envoie le texte : bien plus rapide que de faire lire une image */
  if(mode!=='tr'&&zText&&zText.split(/\s+/).length>=3){
    let pic=0;try{const pb=best.getBoundingClientRect(),z=[(L-pb.left)/pb.width,(T-pb.top)/pb.height,(Rr-pb.left)/pb.width,(B-pb.top)/pb.height],zs=(z[2]-z[0])*(z[3]-z[1])||1;
      (await window._k91.pageImgs(best.dataset.doc||'study',+best.dataset.p)).forEach(r=>{if(r.mask)return;const w=Math.min(z[2],r[2])-Math.max(z[0],r[0]),h=Math.min(z[3],r[3])-Math.max(z[1],r[1]);if(w>0&&h>0)pic+=w*h/zs;});}catch(e){}
    if(zText.split(/\s+/).length>30){window.kcExplain({page:1,img,term:zTab?zTab.md:zText,course,question:qq?qq.textContent.trim().slice(0,400):'',rect:{left:L,right:Rr,top:T,bottom:B},box:kst?{left:kst.left,right:kst.right,top:kst.top,bottom:kst.bottom}:null});return;}
    if(pic<.18){window.kcExplain({zone:1,table:zTab?1:0,term:zTab?zTab.md:zText,show:zTab?zTab.show:'',ctx:ctx.replace(/^\[Texte lu dans la zone\][\s\S]*?\n\n\[Reste de la page\]\n/,'').replace(/^\[Reste de la page\]\n/,''),course,question:qq?qq.textContent.trim().slice(0,400):'',rect:{left:L,right:Rr,top:T,bottom:B},box:kst?{left:kst.left,right:kst.right,top:kst.top,bottom:kst.bottom}:null});return;}
  }
  const box2=kst?{left:kst.left,right:kst.right,top:kst.top,bottom:kst.bottom}:null,rect={left:L,right:Rr,top:T,bottom:B};
  if(mode==='tr'){
    if(zText&&zText.split(/\s+/).length>=2){window.kcExplain({mode:'tr',term:zTab?zTab.md:zText,show:zTab?zTab.show:'',course,rect,box:box2});return;}
    window.kcExplain({mode:'tr',img,term:'Zone choisie',ctx:zText,course,rect,box:box2});return;}
  window.kcExplain({img,big:1,term:'Zone choisie',ctx,course,question:qq?qq.textContent.trim().slice(0,400):'',rect:{left:L,right:Rr,top:T,bottom:B},box:kst?{left:kst.left,right:kst.right,top:kst.top,bottom:kst.bottom}:null});
}
window.kcZoneAsk=zoneAsk;
/* v135 : cadre entouré à la souris directement sur la page (kc-pdf-lecteur.js) → Expliquer / Traduire. r = [x0,y0,x1,y1] en fractions de la page */
window.kcZoneDo=function(pg,r,mode){const b=pg.getBoundingClientRect();capture({left:b.left+r[0]*b.width,top:b.top+r[1]*b.height,right:b.left+r[2]*b.width,bottom:b.top+r[3]*b.height},mode);};

/* bouton dans les barres du haut des lecteurs (personnalisables comme les autres) */
function addTopItems(){
  const k=window._k91;if(!k||!k.TOPX||k.TOPX._z133)return;k.TOPX._z133=1;
  const put=(X,sel)=>{const I=X.items;if(I.some(t=>t[0]==='zone'))return;const i=I.findIndex(t=>t[0]==='trb');I.splice(i<0?I.length:i+1,0,['zone','Demander à l’IA sur une zone (tableau, schéma…)','crop_free',sel]);};
  put(k.TOPX.ca,'#k133-zca');put(k.TOPX.st,'#k133-zst');
}
function btn(id){const b=D.createElement('button');b.type='button';b.id=id;b.title='Expliquer une zone avec l’IA : trace un cadre autour d’un tableau, d’un schéma, d’une image…';b.innerHTML='<span class="ms">crop_free</span>';b.addEventListener('click',e=>{e.stopPropagation();zoneAsk();});return b;}
function ensureBtns(){
  addTopItems();const k=window._k91;
  const tr=$('k91-trb');
  if(tr&&!$('k133-zca')){const b=btn('k133-zca');b.className='ca-ib';tr.after(b);if(k&&k.topApply)k.topApply('ca');}
  const t2=$('k96-trb');
  if(t2&&!$('k133-zst')){const b=btn('k133-zst');b.className='kst-b';t2.after(b);if(k&&k.topApply)k.topApply('st');}
}
let ebT=0;new MutationObserver(()=>{clearTimeout(ebT);ebT=setTimeout(ensureBtns,60);}).observe(D.body,{childList:true,subtree:true});
setTimeout(ensureBtns,500);

/* ═════════ 2. Clic droit partout ═════════ */
const MORE=/^(more_horiz|more_vert)$/;
const isMore=b=>{const m=b.querySelector('.ms,.material-symbols-rounded,.material-symbols-outlined');return !!m&&MORE.test(m.textContent.trim())&&b.textContent.trim()===m.textContent.trim();};
const vis=el=>!!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
function cardMore(t){
  for(let el=t,i=0;el&&el!==D.body&&i<9;el=el.parentElement,i++){
    if(el.matches&&el.matches('button,[role=button]')&&isMore(el))return null;   /* clic droit SUR le bouton ⋯ : rien de spécial */
    const ms=[...el.querySelectorAll('button,[role=button]')].filter(b=>isMore(b)&&vis(b));
    if(ms.length===1){const r=el.getBoundingClientRect();if(r.width<innerWidth*.9||r.height<innerHeight*.5)return ms[0];return null;}
    if(ms.length>1)return null;
  }
  return null;
}
function pageButtons(){
  const s=D.querySelector('.screen.active, section.screen.active')||D.querySelector(`#screen-${D.body.dataset.screen}`);if(!s)return [];
  const top=s.getBoundingClientRect().top,out=[],seen=new Set();
  const label=b=>{const c=b.cloneNode(true);c.querySelectorAll('.ms,.material-symbols-rounded,small,.badge').forEach(x=>x.remove());return (c.textContent||b.getAttribute('aria-label')||b.title||'').replace(/\s+/g,' ').trim();};
  s.querySelectorAll('button,a.btn,[role=button]').forEach(b=>{
    if(!vis(b)||b.disabled||b.closest('#kch,.kc-dlg-bg,.mdbg'))return;
    const l=label(b);if(!l||l.length>34||/·|\d+\s*(idée|carte|question|cours)/i.test(l)||seen.has(l.toLowerCase()))return;
    const ic=(b.querySelector('.ms')||{}).textContent||'';
    if(/^(arrow_back|chevron_left|close|more_horiz|more_vert|expand_more|expand_less)$/.test(ic.trim()))return;
    const r=b.getBoundingClientRect(),head=r.top-top<230+s.scrollTop*0&&r.top-top>-400;
    const key=/nouve|créer|ajout|import|dossier|reli|sélection|partag|réviser|lancer|commencer/i.test(l);
    if(!(key||head&&b.closest('.kc-pagehead,.hub-header,.ah-head,.fcx-head,.kmh-head,.kx-head,header')))return;
    seen.add(l.toLowerCase());out.push({l,ic:ic.trim()||'chevron_right',b});
  });
  return out.slice(0,9);
}
let CM=null;
function cmClose(){if(CM){CM.remove();CM=null;}}
function place(m,x,y){const w=m.offsetWidth,h=m.offsetHeight;m.style.left=Math.round(Math.min(x,innerWidth-w-8))+'px';m.style.top=Math.round(y+h>innerHeight-8?Math.max(8,y-h):y)+'px';}
window.kcMenuAt=(x,y,i,b)=>{const o=CMO;CMO=null;if(b&&o&&b.contains(o.t)&&Date.now()-o.at<900)return;openMenu(x,y,i);};let CMO=null;   /* v224 : re-cliquer sur le même bouton ferme son menu */
function openMenu(x,y,items){
  cmClose();
  const m=D.createElement('div');m.className='k133-cm';m.setAttribute('role','menu');
  m.innerHTML=items.map((it,i)=>it==='-'?'<hr>':`<button type="button" role="menuitem" data-i="${i}"><span class="ms">${esc(it.ic)}</span><span>${esc(it.l)}</span>${it.k?`<small>${esc(it.k)}</small>`:''}</button>`).join('');
  D.body.appendChild(m);place(m,x,y);CM=m;
  m.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const it=items[+b.dataset.i];cmClose();try{it.f();}catch(err){console.warn(err);}});
  m.addEventListener('contextmenu',e=>e.preventDefault());
}
D.addEventListener('pointerdown',e=>{if(CM&&!CM.contains(e.target)){CMO={t:e.target,at:Date.now()};cmClose();}},true);
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&CM){cmClose();e.stopPropagation();}},true);
addEventListener('blur',cmClose);addEventListener('resize',cmClose);D.addEventListener('scroll',cmClose,true);

/* le menu « ⋯ » d'une carte, ouvert à l'endroit du clic */
function openCardMenu(b,x,y){
  const before=new Set(D.body.children);
  b.click();
  requestAnimationFrame(()=>{
    const nw=[...D.body.children].filter(c=>!before.has(c)&&vis(c)&&/fixed|absolute/.test(getComputedStyle(c).position));
    const m=nw.find(c=>c.getBoundingClientRect().width<innerWidth*.8&&c.getBoundingClientRect().height<innerHeight*.9);
    if(!m)return;
    m.style.right='auto';m.style.bottom='auto';m.style.transform='none';m.style.margin='0';
    place(m,x,y);
  });
}
const skip=t=>!!t.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""],#ca-viewer,#kst,.km-app,#screen-city,#screen-house,canvas,video,iframe,.k91-pop,.kex,#kch,.kc-dlg-bg,.mdbg.open,.k133-cm');
addEventListener('contextmenu',e=>{
  if(e.defaultPrevented||e.shiftKey)return;   /* Maj + clic droit = menu habituel du navigateur */
  const t=e.target;if(!(t instanceof Element)||skip(t))return;
  const sel=String(getSelection()||'').trim();if(sel)return;   /* texte sélectionné : Copier… */
  const mb=cardMore(t);
  if(mb){e.preventDefault();openCardMenu(mb,e.clientX,e.clientY);return;}
  const items=pageButtons().map(x=>({l:x.l,ic:x.ic,f:()=>x.b.click()}));
  const nav=[];
  if(D.body.dataset.screen&&D.body.dataset.screen!=='home')nav.push({l:'Retour',ic:'arrow_back',f:()=>{if(typeof navBack==='function')navBack();else history.back();}});
  if(typeof openSearch==='function')nav.push({l:'Rechercher',ic:'search',k:'/',f:()=>openSearch()});
  if(window.kcKeysOpen)nav.push({l:'Raccourcis clavier',ic:'keyboard',k:'?',f:()=>window.kcKeysOpen()});
  nav.push({l:'Recharger la page',ic:'refresh',f:()=>{if(window.KStore&&KStore.reload)KStore.reload();else location.reload();}});
  e.preventDefault();
  openMenu(e.clientX,e.clientY,items.length?items.concat(['-'],nav):nav);
});
})();
