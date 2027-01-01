/* ═══════════════════════════════════════════════════════════════════════════
   kc-questions-annale.js — v228 (28 déc. 2026) : l'annale en questions, dans Cours ↔ Annales. window.kcAnnVue
   Barre sous l'en-tête de l'annale, trois choix (gardés dans kp_ca_vue) :
     passage  un clic sur une couleur du cours → seulement les questions de ce passage (ou de toute la page)
     cours    toutes les questions, rangées dans l'ordre du cours, page par page
     fav      seulement les questions mises en favori (v231)
     pdf      le PDF de l'annale : les vraies pages
   Zoom de l'annale (v235 : dans les quatre vues) : les questions restent entières et au milieu. Tant que les questions tiennent dans la largeur, c'est le PDF ; au-delà, les mêmes questions sont écrites en plus gros
   et le texte passe à la ligne (kp_ca_zcadre '0' = vrai zoom du PDF, qui dépasse). Pendant une modification du PDF : toujours le vrai PDF.
   Le PDF reste dessous : mêmes données (V.P.qs, V.P.links), mêmes boutons (kcAnnQ), rien n'est enregistré ici.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),L='ABCDEFGH',A=()=>window._caApi,K=()=>window._k91,VV=()=>A()&&A().V;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const M={passage:1,cours:1,fav:1,pdf:1};
let X=null;   /* état de la vue pour le projet ouvert */
const mode=()=>{const m=LS('kp_ca_vue','passage');return M[m]?m:'passage';};
const cadre0=()=>LS('kp_ca_zcadre','1')!=='0',cadre=()=>cadre0();   /* v235 : aussi dans « PDF entier » (v231 : il dépassait à droite) ; option décochée = vrai zoom des pages */
const editing=()=>{const v=$('ca-viewer');return !!(v&&v.classList.contains('k91-ed-on'));};
const plur=(n,w)=>`${n} ${w}${n>1?'s':''}`;

/* ── place des questions sur la page : à partir de quel zoom elles dépassent ── */
function span(){
  let l=1,r=0,n=0;D.querySelectorAll('#ca-pages-annale .ca-qz.k93-fit').forEach(z=>{if(n>240)return;n++;const a=parseFloat(z.style.left)/100,w=parseFloat(z.style.width)/100;if(a<l)l=a;if(a+w>r)r=a+w;});
  return r>l?[Math.max(0,l-.022),Math.min(1,r+.008)]:[0,1];
}
const fit=()=>{const s=span();return Math.min(1.6,1/Math.max(.3,s[1]-s[0]));};
/* zoom du PDF de l'annale : jamais plus que ce qui tient (appelé par pageWidth) */
function pdfZoom(z){if(!X||!cadre()||editing())return z;const f=X.fit||(X.fit=fit());return z>f+.012?1:z;}   /* au-delà : les questions en grand sont devant, les pages dessous restent à leur taille */
/* les questions restent au milieu quand la page est un peu plus large que le panneau */
function center(){const V=VV(),S=A().sc('annale');if(!V||!S||S.hidden||editing()||(V.zoomD.annale||1)<=1.001)return;const p=S.querySelector('.ca-page');if(!p)return;const s=span(),W=p.offsetWidth;if(W<=S.clientWidth-20)return;const w=(s[1]-s[0])*W,x=p.getBoundingClientRect().left-S.getBoundingClientRect().left+S.scrollLeft;S.scrollLeft=w>S.clientWidth-16?x+s[0]*W-8:x+(s[0]+s[1])/2*W-S.clientWidth/2;}   /* v231 : trop large pour tenir : le début des lignes d'abord */

/* ── que montre-t-on ? '' = le PDF ── */
function want(){
  const V=VV();if(!V||V.P.solo||!X)return '';const m=mode();
  if(m==='passage'&&X.ids&&!X.off)return 'passage';if(m==='cours')return 'cours';if(m==='fav')return 'fav';
  if(cadre()&&!editing()&&(V.zoomD.annale||1)>(X.fit||(X.fit=fit()))+.012)return 'zoom';
  return '';
}
function listOf(w){
  const V=VV(),P=V.P,E=A().eng;
  if(w==='passage'){const S=X.page?P.segs.filter(s=>s.p===X.page).map(s=>s.id):X.ids,on=new Set(S);return P.qs.filter(q=>{const l=E.linkOf(P,q.id);return l&&l.segs.some(s=>on.has(s));}).sort(X.page?(a,b)=>E.coursePos(a)-E.coursePos(b):E.qOrder);}
  if(w==='fav')return P.qs.filter(q=>q.fav&&!q.del);
  if(w==='cours')return P.qs.map(q=>[E.coursePos(q),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  return P.qs;
}
/* v235 : la question regardée (choisie et visible, sinon celle du milieu) et la hauteur de son titre → elle reste à la même place quand on zoome ou quand les pages laissent la place aux questions en grand */
function hold(){
  const V=VV(),S=A().sc('annale');if(!S||S.hidden)return null;const li=X.box&&!X.box.hidden,B=(li?X.box:S).getBoundingClientRect(),top=B.top+(li?X.box.querySelector('.k228-t').offsetHeight||0:(S.querySelector('.ca-dh').offsetHeight||0)+(X.bar?X.bar.offsetHeight:0)),my=(top+B.bottom)/2,sel=V.sel&&V.sel.type==='q'?V.sel.id:V.selCur;let b=null;
  (li?X.box.querySelectorAll('.k228-q'):S.querySelectorAll('.ca-qz')).forEach(e=>{const r=e.getBoundingClientRect();if(!r.height||r.bottom<top+20||r.top>B.bottom-20)return;const id=e.dataset.q,y=Math.max(top+14,r.top+14),d=id===String(sel)?-1:Math.abs(y-my);if(!b||d<b.d)b={id,y,d};});
  return b;
}
function put(h){if(!h)return false;const V=VV();V._lv=h.y;try{if(X.w)mid(h.id,true);else A().midQ(h.id,true);}finally{V._lv=null;}return true;}
/* ── une question, comme dans l'annale ── */
function card(q,cnt){
  const V=VV(),P=V.P,E=A().eng,Q=window.kcAnnQ,l=E.linkOf(P,q.id),uns=E.isUnsure(l),pg=l?[...new Set(l.segs.map(s=>(V.segById.get(s)||{}).p).filter(Boolean))].sort((a,b)=>a-b):[];
  const n=l?Math.max(1,...l.segs.map(s=>(cnt.get(s)||{n:0}).n)):0,own=Q&&Q._tr().get(q.id),t=own&&own.text?Q.shown(q):trOf(q)||(Q?Q.shown(q):q),lab=q.label||(q.num?'Q'+q.num:'');
  return `<header><p>${lab?`<b>${esc(lab)}</b> `:''}<span class="k231-tx">${esc(t.text)}</span></p></header>${q.free?`<div class="k228-a ok"><span class="k231-tx">${esc(t.answers[0]||'')}</span></div>`:t.answers.map((a,k)=>`<div class="k228-a k231-ra${k===q.correct?' ok':''}" data-k="${k}" title="Voir cette réponse dans le cours"><b>${L[k]||k+1})</b><span><span class="k231-tx">${esc(a)}</span>${k===q.correct?' <i>✔</i>':''}</span></div>`).join('')}${q.rem?`<div class="k228-r">${esc(q.rem)}</div>`:''}<div class="k228-im" hidden></div><footer><span class="k228-p${n?' n'+E.lvl(n):''}">${l?`<span class="ms">menu_book</span><span>Cours : p. ${pg.map(p=>`<button type="button" data-v="pg" data-p="${p}" title="Ouvrir la page ${p} du cours">${p}</button>`).join(', ')}${uns?' · à vérifier':''}</span>`:'Pas dans ce cours'}</span>${Q?Q.card(q):''}</footer>`;
}
const cls=(q,cnt)=>{const V=VV(),l=A().eng.linkOf(V.P,q.id),n=l?Math.max(1,...l.segs.map(s=>(cnt.get(s)||{n:0}).n)):0;return 'k228-q'+(n?' n'+A().eng.lvl(n):'')+(A().eng.isUnsure(l)?' uns':'');};

/* ── traduction : le bouton « Traduire » de l'annale vaut aussi ici ── */
const TR=new Map();let trBusy=false;
const trOn=()=>{const S=K()&&K().tdState&&K().tdState();return S&&S.annale?S.lang:'';};
const trOf=q=>{const g=trOn();return g?TR.get(g+'|'+q.id+'|'+q.text):null;};
async function trNear(){
  const g=trOn(),V=VV();if(!g||trBusy||!X||!X.near||!X.near.size)return;const Q=[...X.near].map(id=>V.qById.get(id)).filter(q=>q&&!trOf(q)).slice(0,14);if(!Q.length)return;trBusy=true;
  try{const src=[],at=[];Q.forEach(q=>{at.push(src.length);src.push(q.text,...q.answers.map(a=>String(a)));});const R=await K().translate(src,g);
    if(R)Q.forEach((q,i)=>TR.set(g+'|'+q.id+'|'+q.text,{text:R[at[i]]||q.text,answers:q.answers.map((a,k)=>R[at[i]+1+k]||String(a))}));trBusy=false;if(R&&VV()===V){sync();trNear();}}
  catch(e){trBusy=false;console.warn('[questions-annale] traduction',e);}
}
/* ── image posée dans une question (photo, schéma) : reprise du PDF ── */
async function pics(el,q){
  if(el._im)return;el._im=1;const V=VV(),pL=q.pageLast||q.pageEnd||q.page;if(!K().pageImgs)return;
  try{for(let p=q.page;p<=Math.min(pL,q.page+1);p++){
    const y0=p===q.page?q.y-.03:.03,y1=p===pL?Math.max(q.yLast||0,q.yEnd||0,q.y+.03)+.012:.97,I=(await K().pageImgs('annale',p)).filter(r=>!r.mask&&(r[1]+r[3])/2>y0&&(r[1]+r[3])/2<y1&&r[2]-r[0]>.08&&r[3]-r[1]>.03&&(r[2]-r[0])*(r[3]-r[1])<.7);if(!I.length||VV()!==V)continue;
    const pg=await V.pdf.annale.getPage(p),v=pg.getViewport({scale:1}),sc=Math.min(3,1500/v.width),vp=pg.getViewport({scale:sc}),cv=D.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    const box=el.querySelector('.k228-im');if(!box)return;
    I.slice(0,4).forEach(r=>{const c=D.createElement('canvas'),w=Math.round((r[2]-r[0])*cv.width),h=Math.round((r[3]-r[1])*cv.height);c.width=w;c.height=h;c.getContext('2d').drawImage(cv,Math.round(r[0]*cv.width),Math.round(r[1]*cv.height),w,h,0,0,w,h);c.style.width=Math.min(100,(r[2]-r[0])*118)+'%';box.appendChild(c);});box.hidden=false;cv.width=cv.height=1;}}
  catch(e){console.warn('[questions-annale] image',e);}
}

/* ── barre et liste ── */
function build(){
  const S=A().sc('annale'),v=$('ca-viewer');if(!S||!v)return false;
  if(!X.bar){const b=X.bar=D.createElement('div');b.className='k228-bar';b.setAttribute('role','radiogroup');b.setAttribute('aria-label','Questions montrées');
    b.innerHTML=[['passage','ads_click','Passage cliqué','Clique sur une couleur du cours : seulement ses questions'],['cours','format_list_numbered','Ordre du cours','Toutes les questions, rangées comme le cours'],['fav','star','Favoris','Seulement les questions que tu as mises en favori'],['pdf','picture_as_pdf','PDF entier','Les vraies pages de l’annale']].map(([k,ic,t,h])=>`<button type="button" role="radio" data-vue="${k}" title="${h}"><span class="ms">${ic}</span>${t}</button>`).join('')+'<span class="k228-h"></span>';
    S.querySelector('.ca-dh').after(b);b.addEventListener('click',e=>{const x=e.target.closest('[data-vue]');if(!x)return;e.stopPropagation();pick(x.dataset.vue);});}
  if(!X.box){const b=X.box=D.createElement('div');b.className='k228-v';b.dataset.doc='annale';b.hidden=true;b.innerHTML='<div class="k228-t"></div><div class="k228-l" translate="no"></div>';v.appendChild(b);if(window.kcBarres)window.kcBarres.tab(b,'annale');
    b.addEventListener('pointerenter',()=>{const V=VV();if(V)V.focusDoc='annale';});
    b.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const V=VV();if(V)V.focusDoc='annale';A().zoomBy(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.0045),'annale',null,true);},{passive:false});
    b.addEventListener('click',click);
    ['wheel','pointerdown','touchstart'].forEach(k=>b.addEventListener(k,()=>{if(X){X.mute=performance.now()+1500;clearTimeout(X.st);}},{passive:true}));   /* la main décide : la liste ne suit plus le PDF pendant ce temps */
    X.io=new IntersectionObserver(es=>{const V=VV();if(!V)return;let ch=false;es.forEach(e=>{const id=e.target.dataset.q;if(e.isIntersecting){X.near.add(id);ch=true;const q=V.qById.get(id);if(q&&V.pdf.annale)pics(e.target,q);}else X.near.delete(id);});if(ch)trNear();},{root:b,rootMargin:'300px 0px'});
    X.ro=new ResizeObserver(()=>{X.fit=0;place();});X.ro.observe(S);
    /* thème choisi, mot cherché ou page demandée : le PDF bouge dessous, la liste suit */
    S.addEventListener('scroll',X.sc=()=>{if(!X||!X.w||X.w==='passage'||performance.now()<X.mute||VV()&&VV().lockA)return;clearTimeout(X.st);X.st=setTimeout(()=>{if(!X||!X.w||X.w==='passage')return;const q=topOfPdf();if(q)toCard(q.id);},60);},{passive:true});}
  return true;
}
function place(){
  if(!X||!X.box||X.box.hidden)return;const S=A().sc('annale'),b=X.bar,v=$('ca-viewer');if(!S||!v)return;if(S.hidden||!S.clientWidth){X.box.style.visibility='hidden';return;}
  const r=S.getBoundingClientRect(),q=v.getBoundingClientRect(),t=S._k231up?r.top:b.getBoundingClientRect().bottom-1;
  X.box.style.cssText=`left:${r.left-q.left}px;top:${t-q.top}px;width:${r.width}px;height:${Math.max(60,r.bottom-t)}px`;
}
/* taille du texte : celle du PDF, jamais plus petite que 13 px, multipliée par le zoom */
function size(w){
  const V=VV(),S=A().sc('annale'),z=V.zoomD.annale||1;let f=.0109;const o=D.querySelector('#ca-pages-annale .ca-qz.k93-fit');if(o&&o._fs)f=o._fs;const d=(V.dims.annale||[])[0]||{w:595,h:842},W=Math.max(220,Math.min(1400,(S&&S.clientWidth||640)-28));
  return Math.max(10.5,Math.min(46,Math.max(w==='zoom'?12:13.5,Math.min(17,W*d.h/d.w*f))*z));
}
/* v230 : la phrase du cours, en petit rappel : même couleur que dans le cours (1, 2, 3 questions) sur le bord, plus de grand bandeau jaune ni de carré barré */
function quote(t,n){t=A().noPua(t).replace(/^[•·▪■●○◦➢➤►✓✔–\-\s]+/,'').replace(/\s+[•▪■●○◦➢➤►]\s+/g,' · ');return t?`<blockquote class="n${A().eng.lvl(n||1)}" translate="no" title="${esc(t.slice(0,600))}">${esc(t)}</blockquote>`:'';}
function head(w,Q){
  const V=VV(),E=A().eng;
  if(w==='passage'){const s=V.segById.get(X.id),p=X.page||s&&s.p,all=s?V.P.qs.filter(q=>{const l=E.linkOf(V.P,q.id);return l&&l.segs.some(i=>(V.segById.get(i)||{}).p===s.p);}).length:0,n=Q.length;
    return `<div class="k228-c"><b>${plur(n,'question')}</b><span>${X.page?`toute la page ${p} du cours`:`sur ce passage · p. ${p}`}</span>${X.page?'<button type="button" data-v="seg">Seulement le passage</button>':all>n?`<button type="button" data-v="page">Toute la page (${all})</button>`:''}<button type="button" class="k228-x" data-v="off" title="Revoir le PDF jusqu’au prochain clic"><span class="ms">close</span></button></div>${!X.page&&s&&s.t&&!s.pg&&!s.wide&&!/^(Zone surlignée|Image \/ schéma|Page \d+ du cours)/.test(s.t)?quote(s.t,n):''}`;}
  if(w==='fav')return Q.length?`<div class="k228-c"><b>${plur(Q.length,'question')} en favori</b></div>`:'';
  if(w==='zoom')return `<div class="k228-c"><b>Questions en grand</b><span>rien ne dépasse du cadre</span><button type="button" data-v="z0">Revoir les pages</button></div>`;
  return '';
}
const patch=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h;return true;}return false;};
/* juste avant que le zoom change la taille des pages (zoomBy) */
function before(){if(X&&X.P===VV()&&!X.hd&&mode()!=='passage'&&cadre()&&!editing())X.hd=hold();}
/* appelé après chaque changement (renderAll, zoom, disposition) : ne réécrit que ce qui change */
function sync(){
  const V=VV();if(!V||V.P.solo)return;if(!X||X.P!==V){drop();X={P:V,ids:null,near:new Set(),mute:0,w:''};}
  if(!V.pdf.annale&&!D.querySelector('#ca-pages-annale .ca-page')||!A().eng)return;
  if(V.sel&&V.sel.type==='seg'){const k=(V.sel.ids||[V.sel.id]).join();if(X.key!==k||X.sel!==V.sel){X.key=k;X.sel=V.sel;X.ids=V.sel.ids||[V.sel.id];X.id=V.sel.id;X.page=0;X.off=false;X.go=1;}}
  if(!build())return;
  const was=X.w,w=want();let top=null;const zs=w==='zoom'||was==='zoom',hd=zs&&(w!==was||X.zl!==V.zoomD.annale)?X.hd||hold():null;X.zl=V.zoomD.annale;X.hd=null;
  if(w!==was){if(!was&&w)top=w==='zoom'||w==='fav'?topOfPdf():null;else if(was&&w)top=w!=='passage'&&was!=='passage'?topCard():null;
    if(w==='cours'&&!top){const a=A().anchorAt('course'),p=a?a.p*1000:0;top=(V.P.qs.reduce((b,q)=>{const c=A().eng.coursePos(q);return c>=p&&c<1e9&&(!b||c<b[0])?[c,q]:b;},null)||[])[1]||null;}   /* la liste s'ouvre à la page du cours affichée */
   else if(was&&!w)top=topCard();}
  const m=mode();X.bar.querySelectorAll('[data-vue]').forEach(b=>{const on=b.dataset.vue===m;if(b.classList.contains('on')!==on)b.classList.toggle('on',on);b.setAttribute('aria-checked',on);});
  X.bar.querySelector('.k228-h').textContent=m==='passage'&&!w?'Clique sur une couleur du cours':'';
  X.w=w;
  if(!w){if(!X.box.hidden){X.box.hidden=true;X.near.clear();if(top){X.mute=performance.now()+500;if(!put(hd))toPdf(V.qById.get(top));}}return;}
  const E=A().eng,Q=listOf(w),cnt=E.counts(V.P),box=X.box,Lb=box.querySelector('.k228-l');box.hidden=false;place();
  const fs=size(w).toFixed(1)+'px';if(box.dataset.fs!==fs){const t=top?null:topCard();box.dataset.fs=fs;Lb.style.fontSize=fs;if(t&&was===w)X.keep=t;}
  patch(box.querySelector('.k228-t'),head(w,Q));
  /* titres : pages du cours, ou thèmes de l'annale */
  const S=[];let last=null;
  Q.forEach(q=>{let k='',t='';
    if(w==='cours'||X.page&&0){const l=E.linkOf(V.P,q.id),p=l?Math.min(...l.segs.map(s=>(V.segById.get(s)||{p:1e9}).p)):0;k='p'+p;t=l?`<button type="button" data-v="pg" data-p="${p}" title="Ouvrir cette page du cours"><b>p. ${p}</b>${esc(A().noPua((V.P.pages[p-1]||{}).title))}</button>`:'<span><b>Pas dans ce cours</b></span>';}
    else if(w==='zoom'||w==='fav'){const s=E.secOf(V.P,q);k=s?'s'+s.i:'';t=s?`<span><b>${esc(E.secShort(s).replace(/\s*\([^)]*$/,''))}</b></span>`:'';}
    if(k!==last){last=k;if(t)S.push(['h',k,t]);}S.push(['q',q.id,q]);});
  const sig=S.map(s=>s[1]).join(),fresh=Lb._sig!==sig;
  if(fresh){Lb._sig=sig;Lb.style.paddingBottom=Lb.style.marginTop='';const old=new Map([...Lb.children].map(e=>[e.dataset.k,e])),F=D.createDocumentFragment();
    S.forEach(s=>{const k=s[0]+s[1];let e=old.get(k);if(!e){e=D.createElement(s[0]==='h'?'h4':'article');e.dataset.k=k;if(s[0]==='q')e.dataset.q=s[1];}else old.delete(k);F.appendChild(e);});
    old.forEach(e=>{if(e.dataset.q){X.io.unobserve(e);X.near.delete(e.dataset.q);}});Lb.replaceChildren(F);if(!S.length)Lb.innerHTML=w==='fav'?'<p class="k228-0"><span class="ms">star</span>Pas encore de favori.<br>Clique sur l’étoile d’une question pour la retrouver ici.</p>':'<p class="k228-0">Aucune question sur ce passage.</p>';
    if(was!==w||w==='passage')box.scrollTop=0;}
  const segs=new Set(V.sel&&V.sel.type==='seg'?V.sel.ids||[V.sel.id]:[]),cur=V.sel&&V.sel.type==='q'?V.sel.id:V.selCur;
  S.forEach((s,i)=>{const e=Lb.children[i];if(s[0]==='h'){patch(e,s[2]);return;}
    const l=E.linkOf(V.P,s[1]),c=cls(s[2],cnt)+(s[1]===cur?' cur':w!=='passage'&&l&&l.segs.some(x=>segs.has(x))?' on':'');if(e.className!==c)e.className=c;
    if(patch(e,card(s[2],cnt)))e._im=0;if(!e._ob){e._ob=1;X.io.observe(e);}});
  if(hd&&put(hd)){}else if(top)toCard(typeof top==='string'?top:top.id);else if(X.keep)toCard(X.keep);else if(X.go&&w!=='passage'&&segs.size){const q=Q.find(q=>{const l=E.linkOf(V.P,q.id);return l&&l.segs.some(x=>segs.has(x));});if(q){mid(V.selCur||q.id);nudge(Q.filter(q=>{const l=E.linkOf(V.P,q.id);return l&&l.segs.some(x=>segs.has(x));}).map(q=>q.id));}}
  else if(X.go&&w==='passage'&&V.selCur)mid(V.selCur,fresh||was!==w);
  if(X.go&&w==='passage'&&(fresh||was!==w))enter(Lb);
  X.keep=null;X.go=0;trNear();if(window.kcSelCards)window.kcSelCards(Lb);
}
const cardOf=id=>X&&X.box&&X.box.querySelector(`[data-k="q${id}"]`);
function toCard(id,soft){const e=cardOf(id),b=X.box;if(!e)return;const t=b.querySelector('.k228-t'),y=e.getBoundingClientRect().top-b.getBoundingClientRect().top+b.scrollTop-(t.offsetHeight||0)-40;if(soft){const r=e.getBoundingClientRect(),q=b.getBoundingClientRect();if(r.top>q.top+(t.offsetHeight||0)&&r.bottom<q.bottom)return;}b.scrollTop=Math.max(0,y);
  requestAnimationFrame(()=>{if(!X||!e.isConnected)return;const d=e.getBoundingClientRect().top-b.getBoundingClientRect().top-(t.offsetHeight||0)-40;if(Math.abs(d)>6)b.scrollTop+=d;});}   /* hauteurs des cartes pas encore dessinées : corrigé à l'image suivante */
/* v229 : la question au milieu de la liste, avec un défilement doux (now : d'un coup, la liste vient d'arriver) ; trop haute pour tenir : son titre en haut. offsetTop : l'animation d'arrivée ne le change pas.
   Dernières questions : la place qui manque est ajoutée sous la liste, sinon elles ne pourraient pas monter jusqu'au milieu. */
function mid(id,now){
  const e=cardOf(id),b=X.box;if(!e||b.hidden)return;const t=b.querySelector('.k228-t'),Lb=b.querySelector('.k228-l');
  /* v230 : hauteurs vraies autour du départ et de l'arrivée (content-visibility les estimait : la liste se décalait en route) */
  {const C=[...Lb.children],i=C.indexOf(e),c=topCard(),j=c?C.indexOf(cardOf(c)):0;C.forEach((x,k)=>{const v=Math.abs(k-i)<8||Math.abs(k-j)<8?'visible':'';if(x.style.contentVisibility!==v)x.style.contentVisibility=v;});}
  /* v235 : après un clic dans le cours (V._lv) : la ligne de titre de la question exactement à la hauteur du clic, question entière ; la place qui manque est ajoutée au-dessus */
  const lv=VV()._lv,R=b.getBoundingClientRect(),ok=lv!=null&&lv>R.top&&lv<R.bottom,hp=e.querySelector('header p'),dy=hp?hp.getBoundingClientRect().top-e.getBoundingClientRect().top+(parseFloat(getComputedStyle(hp).lineHeight)||20)/2:16;
  const want=()=>{const h=t.offsetHeight||0,o=e.offsetTop;return ok?Math.min(o-h-10,Math.max(o+e.offsetHeight-b.clientHeight+14,o+dy-(lv-R.top))):o-h-Math.max(10,(b.clientHeight-h-e.offsetHeight)/2);};
  const p0=parseFloat(Lb.style.marginTop)||0,up=ok?Math.max(0,Math.ceil(p0-want())):0;if(up!==p0)Lb.style.marginTop=up?up+'px':'';
  const lack=want()-(b.scrollHeight-b.clientHeight);if(lack>0)Lb.style.paddingBottom=Math.ceil((parseFloat(getComputedStyle(Lb).paddingBottom)||0)+lack+2)+'px';
  X.mute=performance.now()+1500;clearTimeout(X.st);
  if(window.kcGlide&&!now)window.kcGlide(b,want,{pad:up-p0});else b.scrollTop=want();
}
/* v230 : autre passage cliqué → ses questions arrivent du côté du cours, l'une après l'autre (avant : d'en bas, pendant que la liste défilait aussi) */
const calm=()=>D.body.classList.contains('kc-calm')||matchMedia('(prefers-reduced-motion:reduce)').matches,EASE='cubic-bezier(.32,.72,0,1)';
const side=()=>{const v=$('ca-viewer');return v&&v.dataset.ord==='ac'?1:-1;};   /* 1 = le cours est à droite */
function enter(Lb){
  if(calm()||!Lb.animate)return;const v=X.box.getBoundingClientRect();let i=0;
  [...Lb.children].forEach(e=>{if(i>7)return;const r=e.getBoundingClientRect();if(r.bottom<v.top||r.top>v.bottom)return;e.animate([{opacity:0,transform:`translate3d(${side()*36}px,0,0)`},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:480,delay:i++*40,easing:EASE,fill:'backwards'});});
}
/* v230 : « cette question vient de là » : la carte se décale un peu vers le cours, puis revient (la question choisie, elle, reste décalée : CSS .cur). */
const NK=()=>{const x=side()*12;return [{translate:'0 0',easing:EASE},{translate:x+'px 0',offset:.42,easing:'cubic-bezier(.45,0,.2,1)'},{translate:'0 0'}];},NT={duration:1050};
function nudge(ids){
  if(calm()||!X||!X.w||D.hidden)return;const S=A().sc('annale');if(!S||S.hidden)return;
  const v=X.box.getBoundingClientRect();ids.forEach(id=>{const e=cardOf(id);if(!e||e._nd||e.classList.contains('cur')||!e.animate)return;const r=e.getBoundingClientRect();if(r.bottom>v.top&&r.top<v.bottom){e._nd=1;const f=()=>{e._nd=0;};e.animate(NK(),NT).finished.then(f,f);}});
}
function topCard(){if(!X||!X.box||X.box.hidden)return null;const b=X.box.getBoundingClientRect().top+(X.box.querySelector('.k228-t').offsetHeight||0)+44,C=[...X.box.querySelectorAll('.k228-q')];let lo=0,hi=C.length-1;if(hi<0)return null;while(lo<hi){const m=(lo+hi)>>1;if(C[m].getBoundingClientRect().bottom>b)hi=m;else lo=m+1;}return C[lo].dataset.q;}
function topOfPdf(){const V=VV(),S=A().sc('annale'),a=A().anchorAt('annale',(S.querySelector('.ca-dh').offsetHeight||0)+(X.bar?X.bar.offsetHeight:0));if(!a)return null;const y=a.p+a.f;return V.P.qs.reduce((b,q)=>{const v=(q.pageLast||q.page)+(Math.max(q.yLast||0,q.yEnd||0)||q.y);return v>=y+.01&&(!b||q.page+q.y<b.page+b.y)?q:b;},null);}
function toPdf(q){if(!q)return;const S=A().sc('annale'),el=D.querySelector(`#ca-pages-annale .ca-page[data-p="${q.page}"]`);if(!el||!S)return;A().prime('annale',q.page);S.scrollTop=Math.max(0,A().pTop(el,S)+(q.y-.03)*el.clientHeight-S.querySelector('.ca-dh').offsetHeight-X.bar.offsetHeight-6);}

function pick(m){
  if(m===mode()&&!(m==='passage'&&X&&X.off)){if(m==='passage'&&!X.ids)A().toast('Clique sur une couleur du cours',null,2200);return;}
  SS('kp_ca_vue',m);const V=VV();if(X)X.off=false;
  const z=V&&(V.zoomD.annale||1)>1.001;if(z)A().relayout();
  sync();if(z)center();
}
function click(e){
  const V=VV(),b=e.target.closest('[data-v]');if(!V)return;
  if(b){e.stopPropagation();const k=b.dataset.v;
    if(k==='off'){X.off=true;sync();}else if(k==='page'){const s=V.segById.get(X.id);X.page=s?s.p:0;sync();}else if(k==='seg'){X.page=0;sync();}
    else if(k==='z0')A().zoomBy(0,'annale');else if(k==='pg')A().goToPage(+b.dataset.p);return;}
  if(e.target.closest('[data-aq]'))return;   /* favori, traduire, expliquer… : vClick (cours-annales.js) */
  const c=e.target.closest('.k228-q');if(!c)return;e.stopPropagation();if(String(getSelection())&&getSelection().anchorNode&&c.contains(getSelection().anchorNode))return;
  const r=e.target.closest('.k231-ra');if(r&&window.kcRep)window.kcRep.go(c.dataset.q,+r.dataset.k);else A().qClick(c.dataset.q);
}
function drop(){if(!X)return;const S=A()&&A().sc('annale');if(S&&X.sc)S.removeEventListener('scroll',X.sc);if(X.io)X.io.disconnect();if(X.ro)X.ro.disconnect();if(X.box)X.box.remove();if(X.bar)X.bar.remove();X=null;}
/* outils du PDF pris ou rendus : le vrai PDF revient pendant une modification */
let ed0=false;
window.kcAnnVue={before,sync,nudge,mid:id=>{if(X&&X.w)mid(id);},drop,pdfZoom,center,place,cadre:cadre0,setCadre(on){SS('kp_ca_zcadre',on?'1':'0');if(X)X.fit=0;A().relayout();sync();center();},on:()=>!!(X&&X.w),from(){const V=VV();if(!X||X.P!==V||X.w!=='passage'||!X.ids)return null;return {ids:X.ids,p:X.page||(V.segById.get(X.id)||{}).p};},edit(){const e=editing(),V=VV();if(e===ed0)return;ed0=e;if(V&&X&&(V.zoomD.annale||1)>1.01){A().relayout();sync();center();}},get X(){return X;}};
})();
