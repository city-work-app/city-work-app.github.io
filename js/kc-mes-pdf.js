/* ═══════════════════════════════════════════════════════════════════════════
   kc-mes-pdf.js — retours du 2 décembre, 4e série
   1. kcSortRow : ranger en glissant, fluide (barre du haut, liste des PDF, pages d'un PDF)
   2. « Mes PDF » : bibliothèque de PDF seuls (même base que Cours ↔ Annales, P.solo=1), ouverts dans le même lecteur
      que Cours ↔ Annales → mêmes outils (modifier, surligner, traduire, chercher, télécharger)
   3. Combiner plusieurs PDF (choix des pages, ordre) — les modifications suivent et restent modifiables
   4. Organiser les pages (déplacer, tourner, supprimer, extraire, insérer un PDF / une photo / une page blanche) ; v101 : aussi pour un cours relié (relink, P.pgMap)
   Utilise window._caEngine (cours-annales.js), window._k96 (pdf-lib, kc-pdf-outils.js), les menus de cobalt-plus.js.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const E=()=>window._caEngine,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const npg=n=>n+' page'+(n>1?'s':'');
const isPdf=f=>f&&(/\.pdf$/i.test(f.name||'')||f.type==='application/pdf');

/* ═════════ 1. Ranger en glissant ═════════
   Les places sont mesurées une seule fois au départ. Pendant le geste on ne touche qu'aux « transform » (rien n'est recalculé) :
   la ligne suit la souris à chaque image, les autres glissent à leur nouvelle place. L'ordre n'est écrit qu'au lâcher. */
window.kcSortRow=function(row,e,o){
  if(e.button!=null&&e.button!==0)return;o=o||{};
  const list=row.parentNode,its=[...list.children].filter(x=>!x.hasAttribute('data-nosort')),i0=its.indexOf(row);if(i0<0||its.length<2)return;
  const x0=e.clientX,y0=e.clientY,grid=o.axis==='xy';let cx=x0,cy=y0,on=false,R=null,raf=0,n=i0,sc=null,s0=0,S=null;
  for(let p=list;p&&p!==D.body;p=p.parentElement){const c=getComputedStyle(p);if(/(auto|scroll)/.test(c.overflowY)&&p.scrollHeight>p.clientHeight+2){sc=p;break;}}
  const start=()=>{on=true;s0=sc?sc.scrollTop:0;R=its.map(x=>{const b=x.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height};});S=sc&&sc.getBoundingClientRect();
    list.classList.add('k98-sorting');row.classList.add('k98-drag');D.body.classList.add('k98-grabbing');try{getSelection().removeAllRanges();}catch(_){}};
  /* place de l'élément k quand la ligne est au rang n */
  const slot=k=>{if(k===i0)return n;if(k>i0&&k<=n)return k-1;if(k<i0&&k>=n)return k+1;return k;};
  const gap=R=>R.length>1?Math.max(0,R[1].y-R[0].y-R[0].h):0;
  const shift=()=>{its.forEach((x,k)=>{if(k===i0)return;const s=slot(k);let t='';if(s!==k)t=grid?`translate3d(${R[s].x-R[k].x}px,${R[s].y-R[k].y}px,0)`:`translate3d(0,${(s<k?-1:1)*(R[i0].h+gap(R))}px,0)`;if(x._t!==t){x._t=t;x.style.transform=t;}});};
  const draw=()=>{raf=0;if(!on)return;
    if(sc){const z=46,d=cy<S.top+z?-(S.top+z-cy)/5:cy>S.bottom-z?(cy-S.bottom+z)/5:0;if(d){const b=sc.scrollTop;sc.scrollTop+=clamp(d,-16,16);if(sc.scrollTop!==b)raf=requestAnimationFrame(draw);}}
    const ds=sc?sc.scrollTop-s0:0,dx=grid?cx-x0:0,last=R[R.length-1];let dy=cy-y0+ds;if(!grid)dy=clamp(dy,R[0].y-R[i0].y-6,last.y+last.h-R[i0].y-R[i0].h+6);
    row.style.transform=`translate3d(${dx}px,${dy}px,0)`+(grid?' scale(1.04)':'');let m=i0;
    if(grid){const px=R[i0].x+R[i0].w/2+dx,py=R[i0].y+R[i0].h/2+dy;let bd=1e18;R.forEach((r,k)=>{const q=(r.x+r.w/2-px)**2+(r.y+r.h/2-py)**2;if(q<bd){bd=q;m=k;}});}
    else{const t=R[i0].y+dy,b=t+R[i0].h;for(let k=i0-1;k>=0;k--)if(t<R[k].y+R[k].h/2)m=k;for(let k=i0+1;k<R.length;k++)if(b>R[k].y+R[k].h/2)m=k;}
    if(m!==n){n=m;shift();}};
  const mv=ev=>{if(ev.pointerId!==e.pointerId)return;cx=ev.clientX;cy=ev.clientY;if(!on){if(Math.hypot(cx-x0,cy-y0)<4)return;start();}ev.preventDefault();if(!raf)raf=requestAnimationFrame(draw);};
  const off=()=>{D.removeEventListener('pointermove',mv,true);D.removeEventListener('pointerup',up,true);D.removeEventListener('pointercancel',up,true);D.removeEventListener('touchmove',tm,{capture:true});};
  const tm=ev=>{if(on)ev.preventDefault();};
  const up=ev=>{if(ev.pointerId!==e.pointerId)return;off();if(!on)return;cancelAnimationFrame(raf);raf=0;if(ev.type==='pointercancel'){n=i0;shift();}
    /* le clic qui suit le lâcher ne compte pas */
    const eat=c=>{c.stopPropagation();c.preventDefault();};D.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>D.removeEventListener('click',eat,{capture:true}),60);
    row.classList.add('k98-drop');let tx=0,ty=0;
    if(grid){tx=R[n].x-R[i0].x;ty=R[n].y-R[i0].y;}else ty=n>i0?R[n].y+R[n].h-R[i0].y-R[i0].h:R[n].y-R[i0].y;
    row.style.transform=`translate3d(${tx}px,${ty}px,0)`;
    setTimeout(()=>{list.classList.remove('k98-sorting');its.forEach(x=>{x.style.transform='';x._t='';});row.classList.remove('k98-drag','k98-drop');D.body.classList.remove('k98-grabbing');
      if(n!==i0){const rest=its.filter(x=>x!==row);rest.splice(n,0,row);const ref=rest[n+1]||null;list.insertBefore(row,ref||(its[its.length-1]===row?null:its[its.length-1].nextSibling));if(o.done)o.done(rest,i0,n);}},170);};
  D.addEventListener('pointermove',mv,true);D.addEventListener('pointerup',up,true);D.addEventListener('pointercancel',up,true);D.addEventListener('touchmove',tm,{capture:true,passive:false});
};

/* ═════════ 2. Bibliothèque : cours reliés + PDF seuls ═════════ */
const AH={cours:[],pdf:[],sujets:[],ready:false,busy:false,again:false,mem:false};
/* v230 : lire tous les projets prend quelques secondes (les PDF sont lourds). En attendant, la page montrait les dossiers vides, même ceux déjà terminés.
   La dernière liste lue (noms, nombres : pas les fichiers) est gardée sur l'appareil (kp_ah_lst_m, jamais synchronisée) et montrée tout de suite ; ready reste faux jusqu'à la vraie lecture. */
const MK='kp_ah_lst_m',light=L=>JSON.stringify(L.map(({tq,tx,...x})=>x));
try{const m=JSON.parse(localStorage.getItem(MK)||'null');if(m&&Array.isArray(m)){AH.cours=m.filter(x=>x&&x.id&&!x.solo);AH.pdf=m.filter(x=>x&&x.id&&x.solo);AH.mem=true;}}catch(e){}
/* un PDF à la fois (les fichiers sont lourds) ; on ne garde que le nom, le nombre de pages… */
function readAll(){return new Promise(res=>{let r;try{r=indexedDB.open('kineplus-cours-annales');}catch(e){res([]);return;}
  r.onupgradeneeded=()=>{try{r.transaction.abort();}catch(e){}};r.onerror=()=>res([]);
  r.onsuccess=()=>{const d=r.result,out=[];if(!d.objectStoreNames.contains('projets')){d.close();res([]);return;}
    const q=d.transaction('projets','readonly').objectStore('projets').openCursor();q.onerror=()=>{d.close();res(out);};
    q.onsuccess=()=>{const c=q.result;if(!c){d.close();res(out);return;}const P=c.value;try{let st=null;if(!P.solo)st=E().stats(P);out.push({id:P.id,solo:!!P.solo,name:P.name||'Sans nom',n:(P.pages||[]).length,size:P.course?P.course.byteLength:0,at:P.updated||P.created||0,ann:!!P.annale,...(P.solo||!P.annale?{}:{ak:(P.annaleName||'')+'|'+P.annale.byteLength,an:(P.annaleName||P.name||'Annale').replace(/\.pdf$/i,'').replace(/_+/g,' ').trim(),nq:(P.qs||[]).filter(q=>!q.dup).length,nk:(P.qs||[]).filter(q=>!q.dup&&q.correct>=0&&(q.answers||[]).length>1).length,tq:(P.qs||[]).filter(q=>!q.dup).map(q=>[String(q.text||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50),q.id]),tx:(P.qs||[]).slice(0,60).map(q=>String(q.text||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50))}),ed:((P.ed||{}).course||[]).length,st});}catch(e){}c.continue();};};});}
async function refresh(){
  if(AH.busy){AH.again=true;return;}AH.busy=true;const full=AH.ready,sig=full?JSON.stringify([AH.cours,AH.pdf]):light(AH.cours.concat(AH.pdf));
  const L=(await readAll()).sort((a,b)=>b.at-a.at);AH.cours=L.filter(x=>!x.solo);AH.pdf=L.filter(x=>x.solo);AH.ready=true;AH.busy=false;const lt=light(AH.cours.concat(AH.pdf));try{if(localStorage.getItem(MK)!==lt)localStorage.setItem(MK,lt);}catch(e){}
  const ch=AH.dirty||!full&&!AH.mem||(full?JSON.stringify([AH.cours,AH.pdf]):lt)!==sig;
  if(AH.again){AH.again=false;AH.dirty=ch;refresh();return;}AH.dirty=false;   /* v141 : lecture relancée pendant la première → la page n'était jamais redessinée */
  if(ch&&/^(annales|pdf)-hub$/.test(D.body.dataset.screen))window.renderAnnalesHub();
}
window.kcAhTouch=()=>{if(AH.ready||AH.busy)refresh();};
/* v182 : le moteur (cours-annales.js) et les sujets (kc-sujet.js) arrivent après l'accueil : « Chargement… » en attendant */
window.kcAhData=()=>{if(!AH.ready&&!AH.busy&&E())refresh();if(window.KSUJ)AH.sujets=window.KSUJ.hub.data();return AH;};
D.addEventListener('kc-lazy',e=>{if(e.detail!=='pdf')return;window.kcAhData();if(/^(annales|pdf)-hub$/.test(D.body.dataset.screen)&&window.renderAnnalesHub)window.renderAnnalesHub();});
const size=b=>b>=1e6?(b/1e6).toFixed(b>=1e7?0:1).replace('.',',')+' Mo':Math.max(1,Math.round(b/1e3))+' Ko';
const when=t=>{if(!t)return '';const d=new Date(t),n=new Date(),k=Math.round((new Date(n.toDateString())-new Date(d.toDateString()))/864e5);return k<=0?'aujourd’hui':k===1?'hier':k<7?`il y a ${k} jours`:d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});};
window.kcAhList=function(tab,X,hit,empty){
  if(tab==='sujets')return window.KSUJ?window.KSUJ.hub.empty(empty):'<div class="ah-empty"><small>Chargement…</small></div>';
  const L=X[tab].filter(x=>hit(x.name));
  if(!X[tab].length)return !X.ready&&!X.mem?'<div class="ah-empty"><small>Chargement…</small></div>':tab==='cours'?empty('link','Aucun cours relié','Choisis un cours et une annale en PDF : les passages déjà tombés à l’examen sont colorés dans ton cours.','<button class="btn btn-p" onclick="coursAnnalesOpen()">Relier un cours</button>')
    :empty('picture_as_pdf','Aucun PDF pour l’instant','Ouvre un PDF, un Word ou un PowerPoint pour le lire, le surligner, le modifier ou le traduire. Tu peux aussi en combiner plusieurs en un seul.','<button class="btn btn-p" onclick="kcPdfPick()">Ouvrir un document</button> <button class="btn btn-g" onclick="kcPhotosOpen()"><span class="ms">add_a_photo</span>Photos en PDF</button>');
  if(!L.length)return empty('search_off','Rien trouvé','Essaie un autre mot.');
  return window.k178.grid(tab,window.kcAhCards(tab,L),!hit('\u0000'));
};
/* ═════ v227 : aperçu de la première page sur la carte d'un PDF ═════
   Petite image JPEG faite une fois, gardée sur l'appareil (IndexedDB « kine-apercus », clé = id | poids | pages : un PDF modifié est refait).
   Seulement les cartes visibles, une à la fois ; jamais pendant qu'un PDF est ouvert. PDF illisible : l'icône reste. */
const AP=new Map(),APQ=[];let APB=null,APR=false,APO=null,APT=0;
const apKey=x=>x.id+'|'+x.size+'|'+x.n;
const apHtml=x=>{const k=apKey(x),u=AP.get(k);if(!u&&!APT)APT=setTimeout(apScan,30);return `<span class="k227-pv${u?' ok':''}" data-ap="${esc(k)}" aria-hidden="true">${u?`<img src="${u}" alt="" draggable="false">`:'<span class="ms">picture_as_pdf</span>'}</span>`;};
window.kcAhPvAnn=x=>apHtml({id:'a:'+x.id,size:String(x.ak).split('|').pop(),n:1});   /* l'annale d'un cours relié */
/* v231 : cours relié ou annale reliée = les deux documents côte à côte, chacun avec son nom. « ring » (le % acquis) reste, posé sur l'aperçu */
const duo=(x,ring)=>`<span class="k231-duo" aria-hidden="true"><span class="k231-dc">${window.kcAhPvAnn(x)}<em>Annale</em></span><span class="k231-dc">${apHtml(x)}<em>Cours</em></span>${ring||''}</span>`;
window.kcAhPvDuo=(id,ak,ring)=>{const C=AH.cours,x=C.find(y=>y.id===id)||ak&&C.find(y=>y.ak===ak);return x&&x.ann&&x.ak?duo(x,ring):'';};
/* annale importée toute seule : le site ne garde pas son PDF, seulement l'image de sa première page (faite à l'import, sur cet appareil) */
const FK='kp_ap_f_m',fIds=()=>{try{return JSON.parse(localStorage.getItem(FK)||'[]');}catch(e){return [];}};
/* v233 : plus de carte sans page. Dans l'ordre : l'image faite à l'import, le même PDF déjà dans Mes PDF ou Cours reliés (même nom), sinon une petite feuille écrite avec ses questions. « Montrer son PDF » (menu « … ») met la vraie page */
const nk=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\.pdf$/,'').replace(/\((?:modifie|\d+)\)/g,'').replace(/[^a-z0-9]/g,'');
const one=(h,ring)=>`<span class="k231-duo one" aria-hidden="true"><span class="k231-dc">${h}</span>${ring||''}</span>`;
window.kcAhPvHas=fid=>fIds().includes(fid);
window.kcAhPvFile=(fid,ring,name,qs)=>{
  if(fIds().includes(fid))return one(apHtml({id:'f:'+fid,size:0,n:1}),ring);
  const k=nk(name);if(k.length>3){const x=AH.cours.find(y=>y.ann&&y.ak&&nk(y.an)===k);if(x)return one(window.kcAhPvAnn(x),ring);const p=AH.pdf.find(y=>nk(y.name)===k);if(p)return one(apHtml(p),ring);}
  if(!qs||!qs.length)return '';
  return one(`<span class="k227-pv ok k233-sh"><span class="k233-pg" translate="no"><b>${esc(name)}</b>${qs.slice(0,4).map((q,i)=>`<i>${i+1}. ${esc(String(q.question||'').slice(0,110))}</i>${(q.answers||[]).slice(0,4).map((a,j)=>`<u>${'abcd'[j]}) ${esc(String(a&&a.text||a||'').slice(0,60))}</u>`).join('')}`).join('')}</span></span>`,ring);
};
window.kcAhPvPick=fid=>{const i=D.createElement('input');i.type='file';i.accept=(window.kcDoc&&window.kcDoc.accept||'.pdf')+',image/*';i.onchange=async()=>{let f=i.files[0];if(!f)return;if(window.kcDoc&&window.kcDoc.is(f))f=await window.kcDoc.quiet(f);if(!f){notify('Ce fichier ne s’ouvre pas','err');return;}
  await window.kcAhPvKeep(fid,f);notify(fIds().includes(fid)?'La première page est sur la carte':'Ce fichier ne s’ouvre pas',fIds().includes(fid)?'ok':'err');};i.click();};
window.kcAhPvKeep=async function(fid,file){
  if(!fid||!file)return;const pdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name||''),im=/^image\//.test(file.type||'');if(!pdf&&!im)return;
  try{let b=null;if(pdf){if(typeof pdfjsLib==='undefined')await window.KNeed('pdf');b=await apJpg(await file.arrayBuffer());}
    else{const m=await createImageBitmap(file),w=Math.min(520,m.width),c=D.createElement('canvas');c.width=w;c.height=Math.round(Math.min(m.height*w/m.width,w*1.5));c.getContext('2d').drawImage(m,0,0,w,m.height*w/m.width);b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));}
    if(!b)return;const k=apKey({id:'f:'+fid,size:0,n:1});await apRun('readwrite',s=>s.put(b,k));AP.set(k,URL.createObjectURL(b));localStorage.setItem(FK,JSON.stringify(fIds().filter(i=>i!==fid).concat(fid).slice(-300)));
    if(/^(annales|pdf)-hub$/.test(D.body.dataset.screen)&&window.renderAnnalesHub)window.renderAnnalesHub();}catch(e){console.warn('[aperçu]',e&&e.message);}
};
const apDb=()=>APB||(APB=new Promise((res,rej)=>{const r=indexedDB.open('kine-apercus',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>res(r.result);r.onerror=()=>{APB=null;rej(r.error);};}));
const apRun=(m,fn)=>apDb().then(d=>new Promise((res,rej)=>{const q=fn(d.transaction('img',m).objectStore('img'));q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);}));
function apScan(){
  APT=0;if(!APO)APO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){APO.unobserve(e.target);if(!AP.has(e.target.dataset.ap)&&!APQ.includes(e.target.dataset.ap))APQ.push(e.target.dataset.ap);apNext();}}),{rootMargin:'250px'});
  D.querySelectorAll('.k227-pv:not(.ok)').forEach(e=>{if(AP.get(e.dataset.ap)!==null)APO.observe(e);});
}
function apShow(k,u){D.querySelectorAll('.k227-pv:not(.ok)').forEach(e=>{if(e.dataset.ap!==k)return;const i=new Image();i.alt='';i.draggable=false;i.onload=()=>{e.replaceChildren(i);e.classList.add('ok');};i.src=u;});}
async function apMake(id){
  if(id.startsWith('f:'))return null;const an=id.startsWith('a:'),P=await E().dbGet(an?id.slice(2):id),B=P&&(an?P.annale:P.course);return B?apJpg(B):null;
}
async function apJpg(B){
  let pdf=null;
  try{pdf=await pdfjsLib.getDocument({data:new Uint8Array(B.slice(0))}).promise;const g=await pdf.getPage(1),v=g.getViewport({scale:1}),vp=g.getViewport({scale:520/v.width}),c=D.createElement('canvas');
    c.width=Math.round(vp.width);c.height=Math.round(Math.min(vp.height,vp.width*1.5));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await g.render({canvasContext:x,viewport:vp}).promise;return await new Promise(r=>c.toBlob(r,'image/jpeg',.82));}
  finally{if(pdf)pdf.destroy();}
}
async function apNext(){
  if(APR)return;APR=true;
  try{while(APQ.length){
    const k=APQ.shift(),id=k.split('|')[0];if(AP.has(k)||![...D.querySelectorAll('.k227-pv')].some(e=>e.dataset.ap===k))continue;
    let b=null;try{b=await apRun('readonly',s=>s.get(k));}catch(e){}
    if(!b){for(let i=0;i<600&&($('ca-viewer')||D.hidden);i++)await new Promise(r=>setTimeout(r,500));
      try{b=await apMake(id);}catch(e){console.warn('[aperçu]',e&&e.message);}
      if(b)try{const old=(await apRun('readonly',s=>s.getAllKeys())).filter(q=>q.startsWith(id+'|')||!q.startsWith('f:')&&AH.ready&&AH.pdf.length&&!AH.pdf.concat(AH.cours).some(p=>p.id===q.split('|')[0].replace(/^a:/,'')));for(const q of old)await apRun('readwrite',s=>s.delete(q));await apRun('readwrite',s=>s.put(b,k));}catch(e){}}
    const u=b?URL.createObjectURL(b):null;AP.set(k,u);if(u)apShow(k,u);
  }}finally{APR=false;}
}
/* v178 : les tuiles seules (kc-dossiers-pdf.js les range dans les dossiers) */
window.kcAhCards=(tab,L)=>tab==='sujets'?(window.KSUJ?window.KSUJ.hub.cards(L):[]):L.map(x=>{const s=x.st;
    const meta=tab==='cours'?`${s.inC} question${s.inC>1?'s':''}${s.pend?` · ${s.pend} en attente`:''}`:[npg(x.n),size(x.size),x.ed?'modifié':'',when(x.at)].filter(Boolean).join(' · ');
    return window.kcAhTile({pv:tab==='pdf'?apHtml(x):x.ann&&x.ak?duo(x):'',id:x.id,ic:tab==='cours'?'menu_book':'picture_as_pdf',name:x.name,k:tab,fin:x.fin,uns:tab==='cours'?s.uns:0,meta:`${x.fin&&x.finG?`<span translate="no">${esc(x.finG)}</span> · `:''}${meta}${window.kcOffTag?window.kcOffTag('p:'+x.id):''}`});});
window.kcAhMenuX=function(k,id,b){
  if(k==='sujets'){if(window.KSUJ)window.KSUJ.hub.menu(id,b);return;}
  const x=AH[k]&&AH[k].find(y=>y.id===id);if(!x)return;
  const ren=async()=>{const n=await kcPrompt('Nouveau nom',x.name);if(!n||!n.trim())return;const P=await E().dbGet(id);if(!P)return;P.name=n.trim();await E().dbPut(P);refresh();};
  const del=()=>E().delProject(id,x.name,false,x.solo);
  window.kcAhMenu(b,[['open_in_full','Ouvrir',()=>coursAnnalesView(id)]].concat(k==='cours'&&x.ann?[['quiz','Me tester sur l’annale',()=>window.kcAnnTest(id)],['history_edu','Lire l’annale',()=>window.kcAnnRead(id)]]:[],k==='pdf'?[['view_module','Organiser les pages',()=>pagesOpen(id)],['merge','Combiner avec un autre PDF',()=>combine([id])],window.kcPdfKind?(window.kcPdfKind(x)==='ann'?['description','Ce n’est pas une annale',()=>window.kcPdfKindSet(id,'doc')]:['history_edu','Ranger avec les annales',()=>window.kcPdfKindSet(id,'ann')]):null].filter(Boolean):[],[...(window.kcLienItem?[window.kcLienItem(k==='pdf'?'pdf':'linked',id)]:[]),...(window.kcOffItem?[window.kcOffItem('p:'+id)]:[]),['edit','Renommer',ren],...(k==='cours'&&x.ann?[['menu_book','Changer le cours',()=>KNeed('pdf').then(()=>E().swapOpen(id,'course'))],['quiz','Changer l’annale',()=>KNeed('pdf').then(()=>E().swapOpen(id,'annale'))]]:x.solo?[['link','Relier une annale',()=>KNeed('pdf').then(()=>E().swapOpen(id,'annale'))]]:[]),'-',...(k==='cours'&&x.ann?[['delete','Supprimer l’annale',()=>E().annDrop(id),'bad']]:[]),[k==='cours'?'delete_forever':'delete',k==='cours'?'Supprimer le cours relié':'Supprimer',del,'bad']]));
};
window.kcPdfHub=function(){if(typeof showScreen==='function')showScreen('pdf-hub');};   /* v211 : une page à part */

/* ── fenêtre d'attente ── */
function wait(t){let w=$('k98-wait');if(!w){w=D.createElement('div');w.id='k98-wait';w.innerHTML='<div><b></b><i><u></u></i></div>';D.body.appendChild(w);}
  const set=(t,f)=>{if(t)w.querySelector('b').textContent=t;if(f!=null)w.querySelector('u').style.width=Math.round(f*100)+'%';};set(t,.03);return {set,end:()=>w.remove()};}
const why=e=>/password|encrypt/i.test(String(e&&(e.name+' '+e.message)))?'ce PDF est protégé par un mot de passe':e&&e.name==='QuotaExceededError'?'la mémoire du navigateur est pleine':String(e&&e.message||e);

/* ── nouveau PDF seul ── */
async function readInto(P,buf,prog){
  let R=null;try{R=await E().readCourse(new Uint8Array(buf.slice(0)),prog);E().addContext(R.segs,R.pages);}
  catch(e){if(/password/i.test(String(e&&e.name)))throw e;
    /* pas de texte lisible (scan abîmé…) : au moins les pages */
    const pdf=await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0))}).promise;R={segs:[],pages:[]};for(let i=1;i<=pdf.numPages;i++){const v=(await pdf.getPage(i)).getViewport({scale:1});R.pages.push({w:v.width,h:v.height});}pdf.destroy();}
  P.course=buf;P.segs=R.segs;P.pages=R.pages;return P;
}
async function make(name,buf,ed,prog){
  const P={id:rid('pdf'),solo:1,name:String(name).replace(/\.pdf$/i,'').trim()||'PDF',annale:null,qs:[],links:{},links0:{},secs:[],hist:[],showOrig:true,ed:{course:ed||[],annale:[]},created:Date.now(),updated:Date.now()};
  P.courseName=P.name+'.pdf';await readInto(P,buf,prog);await E().dbPut(P);return P;
}
window.kcPdfAdd=async function(files){
  {const I=[...(files||[])].filter(f=>f&&/^image\//.test(f.type||''));if(I.length&&I.length===[...files].length){await KNeed('pdf');return window.kcPhotosOpen(I);}}   /* v209 : photos → fenêtre d'assemblage */
  if(window.kcDoc&&[...(files||[])].some(kcDoc.is)){files=await kcDoc.pdf([...files].filter(kcDoc.ok));if(!files.length)return;}   /* v231 : Word, PowerPoint… → PDF */
  files=[...(files||[])].filter(isPdf);if(!files.length){notify('Il faut un PDF, un Word ou un PowerPoint','err');return;}
  await KNeed('pdf');
  const w=wait('Ouverture…');let last=null,ok=0;
  for(const f of files){try{if(f.size>300e6)throw new Error('fichier trop lourd (300 Mo au plus)');const b=await f.arrayBuffer();last=await make(f.name,b,null,(t,x)=>w.set(files.length>1?f.name:'Lecture du PDF…',x));ok++;}catch(e){console.error('[v98]',e);notify(`« ${f.name} » : ${why(e)}`,'err');}}
  w.end();if(!ok)return;refresh();
  if(files.length===1)coursAnnalesView(last.id);else{notify(ok+' PDF ajoutés','ok');window.kcPdfHub();}
};
const toPdf=F=>window.kcDoc?kcDoc.pdf([...F].filter(kcDoc.ok)):Promise.resolve([...F].filter(isPdf));   /* v231 */
function choose(cb){const i=D.createElement('input');i.type='file';i.accept=window.kcDoc?kcDoc.accept:'application/pdf,.pdf';i.multiple=true;i.onchange=()=>toPdf(i.files).then(F=>{if(F.length)cb(F);});i.click();}
window.kcPdfPick=()=>{const i=D.createElement('input');i.type='file';i.accept=(window.kcDoc?kcDoc.accept:'application/pdf,.pdf')+',image/*';i.multiple=true;i.onchange=()=>{const F=[...i.files],p=F.filter(window.kcDoc?kcDoc.ok:isPdf);if(F.length)window.kcPdfAdd(p.length?p:F);};i.click();};
/* l'ancien petit lecteur (bouton « Lire un PDF ») ouvre maintenant celui-ci */
const oldReader=window.openPdfReader;
window.openPdfReader=function(s){if(s&&typeof s==='object'&&s.arrayBuffer)return window.kcPdfAdd([s]);return oldReader?oldReader(s):null;};

/* ═════════ 3. Assembler des pages ═════════
   parts = [{s:source, p:page (1…), rot}] ; source = {name,buf,n,ed} — ed = modifications faites dans City Work, recopiées page par page */
async function compose(parts,w){
  const L=await window._k96.pdfLib(),out=await L.PDFDocument.create(),src=[...new Set(parts.map(x=>x.s))],pgs=new Map();
  for(const [k,s] of src.entries()){
    const ps=[...new Set(parts.filter(x=>x.s===s).map(x=>x.p))];w.set('Copie de « '+s.name+' »…',k/src.length*.6);await new Promise(r=>setTimeout(r,15));
    let doc=null;try{doc=await L.PDFDocument.load(s.buf.slice(0),{ignoreEncryption:true,updateMetadata:false});if(doc.isEncrypted)doc=null;}catch(e){doc=null;}
    if(doc){(await out.copyPages(doc,ps.map(p=>p-1))).forEach((pg,i)=>pgs.set(s.k+':'+ps[i],pg));continue;}
    /* PDF verrouillé ou abîmé : pages reprises en images nettes */
    const pdf=await pdfOf(s);for(const p of ps){const pg=await pdf.getPage(p),v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(3,1900/v.width)}),c=D.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
      const im=await out.embedJpg(await (await fetch(c.toDataURL('image/jpeg',.9))).arrayBuffer());pgs.set(s.k+':'+p,{im,w:v.width,h:v.height});}
  }
  const ed=[],used=new Set(),gm=new Map();
  for(const [i,x] of parts.entries()){const key=x.s.k+':'+x.p;let pg=pgs.get(key);
    if(pg.im){const q=out.addPage([pg.w,pg.h]);q.drawImage(pg.im,{x:0,y:0,width:pg.w,height:pg.h});pg=q;}
    else if(used.has(key)){const d=await L.PDFDocument.load(x.s.buf.slice(0),{ignoreEncryption:true,updateMetadata:false});pg=(await out.copyPages(d,[x.p-1]))[0];out.addPage(pg);}
    else{used.add(key);out.addPage(pg);}
    if(x.rot)pg.setRotation(L.degrees(((pg.getRotation().angle+x.rot)%360+360)%360));
    (x.s.ed||[]).forEach(o=>{if(o.p!==x.p)return;const c=JSON.parse(JSON.stringify(o));c.p=i+1;c.id=rid('m');if(c.g){const k=i+':'+c.g;if(!gm.has(k))gm.set(k,rid('g'));c.g=gm.get(k);}ed.push(c);});}
  w.set('Création du PDF…',.65);await new Promise(r=>setTimeout(r,15));
  const by=await out.save({useObjectStreams:true});return {buf:by.buffer.slice(by.byteOffset,by.byteOffset+by.byteLength),ed};
}
async function pdfOf(s){if(!s.pdf)s.pdf=await pdfjsLib.getDocument({data:new Uint8Array(s.buf.slice(0))}).promise;return s.pdf;}
let SK=0;
async function source(name,buf,ed){const s={k:'s'+(++SK),name:String(name).replace(/\.pdf$/i,''),buf:buf.slice?buf.slice(0):buf,ed:ed||[]};if(s.buf.buffer)s.buf=s.buf.buffer.slice(s.buf.byteOffset,s.buf.byteOffset+s.buf.byteLength);s.n=(await pdfOf(s)).numPages;return s;}
async function srcFiles(files){const out=[];for(const f of files){try{out.push(await source(f.name,await f.arrayBuffer()));}catch(e){notify(`« ${f.name} » : ${why(e)}`,'err');}}return out;}
async function srcProject(id,doc){const P=await E().dbGet(id);if(!P||!P[doc||'course'])return null;const s=await source(doc==='annale'?(P.annaleName||P.name+' (annale)'):P.name,P[doc||'course'],(P.ed||{})[doc||'course']);if(doc!=='annale'){s.segs=P.segs;s.pages=P.pages;}return s;}
/* PDF déjà dans City Work : mes PDF, cours reliés + leurs annales, PDF rangés dans les cours */
async function library(){
  const L=await readAll(),out=[];L.sort((a,b)=>b.at-a.at);
  L.filter(x=>x.solo).forEach(x=>out.push({g:'Mes PDF',n:x.name,m:npg(x.n),pid:x.id,get:()=>srcProject(x.id)}));
  L.filter(x=>!x.solo).forEach(x=>{out.push({g:'Cours reliés',n:x.name,m:npg(x.n),pid:x.id,get:()=>srcProject(x.id)});if(x.ann)out.push({g:'Cours reliés',n:x.name+' (annale)',m:'annale',pid:x.id,get:()=>srcProject(x.id,'annale')});});
  let N={};try{for(const c of courses){if(window.kcStudyHas&&await window.kcStudyHas(c.id))N[c.id]=c;}}catch(e){}
  Object.values(N).forEach(c=>{const f=(typeof folders!=='undefined'?folders:[]).find(f=>f.id===c.folderId);out.push({g:'PDF de mes cours',n:c.name,m:f?f.name:'',fid:c.folderId,cid:c.id,get:async()=>{const r=await window.kcStudyRec(c.id);if(!r)return null;let ed=r.ed||[];if(!r.virt)try{ed=JSON.parse(localStorage.getItem('kp_k94_st_'+c.id)||'[]');}catch(e){}return source(c.name,r.buf,ed);}});});
  return out;
}
async function libPick(btn){
  const L=await library();if(!L.length){notify('Aucun PDF dans City Work pour l’instant','err');return null;}
  return new Promise(res=>{D.querySelectorAll('.kpd-lib').forEach(x=>x.remove());const m=D.createElement('div');m.className='kpd-lib';let g='';
    m.innerHTML=(L.length>8?'<input type="search" placeholder="Rechercher">':'')+'<div>'+L.map((x,i)=>(x.g!==g?`<h4>${g=x.g}</h4>`:'')+`<button type="button" data-i="${i}"><b>${esc(x.n)}</b><small>${esc(x.m)}</small></button>`).join('')+'</div>';
    D.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.left=clamp(r.left,8,innerWidth-m.offsetWidth-8)+'px';m.style.top=clamp(r.bottom+6,8,Math.max(8,innerHeight-m.offsetHeight-8))+'px';
    const end=v=>{m.remove();D.removeEventListener('pointerdown',o,true);res(v);},o=e=>{if(!m.contains(e.target))end(null);};setTimeout(()=>D.addEventListener('pointerdown',o,true),0);
    m.addEventListener('input',e=>{const v=e.target.value.toLowerCase();m.querySelectorAll('[data-i]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(v));m.querySelectorAll('h4').forEach(h=>h.hidden=!!v);});
    m.addEventListener('click',async e=>{const b=e.target.closest('[data-i]');if(!b)return;b.classList.add('busy');try{end(await L[+b.dataset.i].get());}catch(x){notify('Ouverture impossible : '+why(x),'err');end(null);}});});
}
/* vignette d'une page (avec une file d'attente : quelques-unes à la fois) */
const TQ=[];let TN=0;
function thumb(cv,s,p,w){TQ.push([cv,s,p,w]);pump();}
async function pump(){if(TN>=3||!TQ.length)return;const [cv,s,p,w]=TQ.shift();if(!cv.isConnected){pump();return;}TN++;
  try{const pg=await (await pdfOf(s)).getPage(p),v=pg.getViewport({scale:1}),k=Math.min(2,devicePixelRatio||1),vp=pg.getViewport({scale:w/Math.max(v.width,v.height)*k});cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;cv.classList.add('ok');}catch(e){}TN--;pump();}
function shell(cls,title,body,foot){
  D.querySelectorAll('.kpd').forEach(x=>x.remove());const m=D.createElement('div');m.className='kpd '+cls;
  m.innerHTML=`<div class="kpd-w" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><b>${esc(title)}</b><small></small><button type="button" data-k="x" aria-label="Fermer"><span class="ms">close</span></button></header><div class="kpd-b">${body}</div><footer>${foot}</footer></div>`;
  D.body.appendChild(m);requestAnimationFrame(()=>m.classList.add('on'));
  const key=e=>{if(e.key==='Escape'&&!D.querySelector('.kc-dlg-bg')){e.stopPropagation();e.preventDefault();m._back();}else if(!/^(Escape|Tab)$/.test(e.key))e.stopPropagation();};
  m._close=()=>{D.removeEventListener('keydown',key,true);D.querySelectorAll('.kpd-lib').forEach(x=>x.remove());m.remove();};D.addEventListener('keydown',key,true);
  /* v186 : « retour » (flèche du navigateur, bouton du lecteur) : petit menu ouvert → il se ferme ; sinon on quitte cette fenêtre */
  m._back=()=>{const l=D.querySelectorAll('.kpd-lib');if(l.length)l.forEach(x=>x.remove());else if(m._try)m._try();else m._close();};
  ['dragover','dragenter'].forEach(k=>m.addEventListener(k,e=>{e.preventDefault();m.classList.add('over');}));m.addEventListener('dragleave',e=>{if(!m.contains(e.relatedTarget))m.classList.remove('over');});
  m.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();m.classList.remove('over');toPdf(e.dataTransfer.files||[]).then(f=>{if(f.length&&m._files)m._files(f);});});
  return m;
}
const ADD=`<button type="button" class="btn btn-g" data-k="file"><span class="ms">upload_file</span>Depuis l’ordinateur</button><button type="button" class="btn btn-g" data-k="lib"><span class="ms">folder_open</span>Depuis City Work</button>`;

/* ── Combiner ── */
async function combine(ids){
  const L=[];let name='',typed=false;
  const m=shell('kpd-c','Combiner des PDF',`<div class="kpd-list"></div><div class="kpd-add">${ADD}</div>`,`<label>Nom du nouveau PDF<input type="text" class="fi" data-name maxlength="120"></label><button type="button" class="btn btn-p" data-k="go" disabled>Créer le PDF</button>`);
  const box=m.querySelector('.kpd-list'),nm=m.querySelector('[data-name]'),go=m.querySelector('[data-k="go"]');
  const pagesOf=x=>{const t=x.r.trim();return t?window._k96.parsePages(t,x.s.n):Array.from({length:x.s.n},(_,i)=>i+1);};
  const foot=()=>{const n=L.reduce((a,x)=>a+pagesOf(x).length,0);go.disabled=!n||!L.length;go.textContent=n?`Créer le PDF · ${npg(n)}`:'Créer le PDF';m.querySelector('header small').textContent=L.length?`${L.length} fichier${L.length>1?'s':''}`:'';
    if(!typed)nm.value=L.length?(L.length>1?L[0].s.name+' + '+(L.length-1):L[0].s.name):'';
    L.forEach((x,i)=>{const e=box.children[i]&&box.children[i].querySelector('small');if(e){const k=pagesOf(x).length;e.textContent=x.r.trim()?`${npg(k)} sur ${x.s.n}`:npg(x.s.n);}});};
  const draw=()=>{box.innerHTML=L.length?L.map((x,i)=>`<div class="kpd-r" data-i="${i}"><span class="ms kpd-g">drag_indicator</span><span class="kpd-t"><canvas></canvas></span><span class="kpd-n"><b>${esc(x.s.name)}</b><small></small></span><label>Pages<input type="text" value="${esc(x.r)}" placeholder="toutes" title="ex. 1-10, 15"></label><button type="button" data-k="rm" aria-label="Enlever"><span class="ms">close</span></button></div>`).join('')
      :'<div class="kpd-e"><span class="ms">merge</span><b>Ajoute au moins deux PDF</b><small>Glisse-les ici ou choisis-les ci-dessous. Ils seront mis bout à bout dans l’ordre de la liste.</small></div>';
    box.querySelectorAll('canvas').forEach((c,i)=>thumb(c,L[i].s,pagesOf(L[i])[0]||1,52));foot();};
  const add=A=>{A.filter(Boolean).forEach(s=>L.push({s,r:''}));draw();box.scrollTop=1e6;};
  m._files=async f=>{m.classList.add('busy');add(await srcFiles(f));m.classList.remove('busy');};
  box.addEventListener('pointerdown',e=>{const r=e.target.closest('.kpd-r');if(!r||e.target.closest('input,button'))return;window.kcSortRow(r,e,{axis:'y',done:o=>{const N=o.map(x=>L[+x.dataset.i]);L.splice(0,L.length,...N);o.forEach((x,i)=>x.dataset.i=i);foot();}});});
  m.addEventListener('input',e=>{if(e.target===nm){typed=true;return;}const r=e.target.closest('.kpd-r');if(r){L[+r.dataset.i].r=e.target.value;foot();}});
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b){if(e.target===m&&!L.length)m._close();return;}const k=b.dataset.k;
    if(k==='x')m._close();else if(k==='file')choose(f=>m._files(f));else if(k==='lib'){const s=await libPick(b);if(s)add([s]);}
    else if(k==='rm'){L.splice(+b.closest('.kpd-r').dataset.i,1);draw();}
    else if(k==='go'){const parts=L.flatMap(x=>pagesOf(x).map(p=>({s:x.s,p}))),nom=nm.value.trim()||'PDF combiné',w=wait('Préparation…');
      try{const r=await compose(parts,w),P=await make(nom,r.buf,r.ed,(t,f)=>w.set('Dernière lecture…',.7+f*.3));w.end();m._close();refresh();notify(`« ${P.name} » créé : ${npg(parts.length)}`,'ok');coursAnnalesView(P.id);}
      catch(x){console.error('[v98] combiner',x);w.end();notify('Impossible : '+why(x),'err');}}});
  draw();
  if(ids)for(const id of ids){const s=await srcProject(id).catch(()=>null);if(s)add([s]);}
}
window.kcPdfCombine=async ids=>{await KNeed('pdf');return combine(Array.isArray(ids)?ids:null);};

/* ═════════ 4. Organiser les pages (v101 : aussi pour un cours relié, et dans le lecteur comme un onglet) ═════════
   o = {after:page, add:[sources], ask:bouton} ; dans le lecteur ouvert, la fenêtre prend la place du document (.kpd-in) */
async function srcBlank(w,h){const L=await window._k96.pdfLib(),d=await L.PDFDocument.create();d.addPage([w,h]);const b=await d.save();const s=await source('Page blanche',b);s.misc=1;return s;}
async function srcImages(files,w,h){
  const L=await window._k96.pdfLib(),d=await L.PDFDocument.create();
  for(const f of files){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)),c=D.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
      const e=await d.embedJpg(await (await fetch(c.toDataURL('image/jpeg',.9))).arrayBuffer()),pg=d.addPage([w,h]),m=Math.min(w,h)*.04,s=Math.min((w-2*m)/c.width,(h-2*m)/c.height);pg.drawImage(e,{x:(w-c.width*s)/2,y:(h-c.height*s)/2,width:c.width*s,height:c.height*s});}
    catch(e){notify(`« ${f.name} » : image illisible`,'err');}finally{URL.revokeObjectURL(u);}}
  if(!d.getPageCount())return null;const s=await source('Image',await d.save());s.misc=1;return s;
}
function chooseImg(cb){const i=D.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.onchange=()=>cb([...i.files].filter(f=>f.type.startsWith('image/')));i.click();}
/* petite fenêtre sous un bouton : se ferme avec Échap ou un clic à côté */
function pop(btn,cls,html){
  D.querySelectorAll('.kpd-lib').forEach(x=>x.remove());const m=D.createElement('div');m.className='kpd-lib '+cls;m.innerHTML=html;D.body.appendChild(m);
  m._place=()=>{const r=btn.getBoundingClientRect();m.style.left=clamp(r.left,8,Math.max(8,innerWidth-m.offsetWidth-8))+'px';m.style.top=clamp(r.bottom+6,8,Math.max(8,innerHeight-m.offsetHeight-8))+'px';};m._place();
  const end=()=>{m.remove();D.removeEventListener('pointerdown',out,true);window.removeEventListener('keydown',ky,true);},out=e=>{if(!m.isConnected||!m.contains(e.target))end();},ky=e=>{if(!m.isConnected){end();return;}if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();end();btn.focus();}};
  setTimeout(()=>{if(m.isConnected)D.addEventListener('pointerdown',out,true);},0);window.addEventListener('keydown',ky,true);m._end=end;return m;
}
/* v186 : « Où ? » (au début, après la page n, avant un thème, à la fin) ; w = {n, after (page proposée, 0 = aucune), T:[{label,title,at}]} */
function whereHTML(w){
  const d=w.after?'p':'z',row=(k,t,x)=>`<div class="kpd-w1"><label><input type="radio" name="kpd-w" value="${k}"${k===d?' checked':''}><span>${t}</span></label>${x||''}</div>`;
  return `<h4>Où ?</h4><div class="kpd-wh">${row('a','Au début du PDF')}${row('p','Après la page',`<input type="text" inputmode="numeric" autocomplete="off" data-w="p" aria-label="Après la page" value="${w.after||''}" placeholder="1 à ${w.n}">`)}${w.T.length?row('t','Avant le thème',`<select data-w="t" aria-label="Avant le thème" translate="no">${w.T.map((t,i)=>`<option value="${i}">${esc(t.label+(t.title?' — '+t.title:''))}</option>`).join('')}</select>`):''}${row('z','À la fin du PDF')}</div>`;
}
/* rend l'endroit choisi (nombre de pages avant) ou -1 si la page n'existe pas */
function whereGet(m,w){
  const k=(m.querySelector('[name="kpd-w"]:checked')||{}).value;if(k==='a')return 0;if(k==='z')return w.n;if(k==='t')return w.T[+m.querySelector('[data-w="t"]').value].at;
  const v=m.querySelector('[data-w="p"]').value.trim(),n=+v;return v&&n%1===0&&n>=0&&n<=w.n?n:-1;
}
/* écrire un numéro ou choisir un thème coche la bonne ligne */
function whereBind(m){['focusin','input','change'].forEach(t=>m.addEventListener(t,e=>{const k=e.target.dataset.w;if(k)m.querySelector(`[name="kpd-w"][value="${k}"]`).checked=true;}));}
/* ce qu'on peut insérer : un PDF, une photo, une page blanche → cb(sources, endroit) */
function insertMenu(btn,size,cb,w){
  const B=(k,ic,t)=>`<button type="button" data-ins="${k}"><span class="ms">${ic}</span><b>${t}</b></button>`;
  const m=pop(btn,'kpd-pick kpd-insm',`<div>${whereHTML(w)}<h4>Quoi ?</h4>${B('file','upload_file','Un PDF de l’ordinateur')}${B('lib','folder_open','Un PDF de City Work')}${B('img','image','Une photo ou une capture')}${B('blank','note_add','Une page blanche')}<p class="kpd-res" aria-live="polite"></p></div>`);
  whereBind(m);
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-ins]');if(!b)return;const at=whereGet(m,w);
    if(at<0){m.querySelector('.kpd-res').textContent=`Écris un numéro de page entre 1 et ${w.n}.`;m.querySelector('[data-w="p"]').focus();return;}
    m._end();const k=b.dataset.ins,go=A=>cb(A,at);
    if(k==='file')choose(async f=>{if(f.length)go(await srcFiles(f));});
    else if(k==='lib'){const s=await libPick(btn);if(s)go([s]);}
    else if(k==='img')chooseImg(async f=>{if(f.length){const s=await srcImages(f,...size());if(s)go([s]);}});
    else go([await srcBlank(...size())]);});
}
/* cours relié à une annale : les passages suivent leur page, les questions restent reliées */
async function relink(P,parts,buf,ed,S0,prog){
  const R=await E().readCourse(new Uint8Array(buf.slice(0)),prog);E().addContext(R.segs,R.pages);
  const to={},k=Date.now().toString(36);parts.forEach((x,i)=>{if(x.s===S0&&to[x.p]==null)to[x.p]={n:i+1,rot:x.rot};});
  const old=P.segs.filter(s=>to[s.p]&&!to[s.p].rot),kept=new Set(old.map(s=>s.id)),pagesKept=new Set(old.map(s=>to[s.p].n));old.forEach(s=>{s.p=to[s.p].n;});
  const neu=R.segs.filter(s=>!pagesKept.has(s.p));neu.forEach(s=>{s.id='N'+k+s.id;});
  P.segs=old.concat(neu);P.pages=R.pages;P.course=buf;
  [P.links,P.links0,P.linksD].forEach(L=>{if(L)Object.keys(L).forEach(q=>{const l=L[q];if(l&&l.segs)l.segs=l.segs.filter(s=>kept.has(s));});});
  /* pages écrites dans l'annale (« Cours : p. 12 ») → où elles sont maintenant */
  const m={};if(P.pgMap)Object.keys(P.pgMap).forEach(a=>{const z=to[P.pgMap[a]];m[a]=z?z.n:0;});else for(let a=1;a<=S0.n;a++)m[a]=to[a]?to[a].n:0;P.pgMap=m;
  P.hist=[];P.temaR=null;P.ed=Object.assign({},P.ed,{course:ed});
  /* v186 : surlignages numérotés des pages ajoutées → passages reliés aux questions */
  let n=0;try{n=await E().hlAdd(P,R.hl||[]);P.hlAddV=1;}catch(e){console.warn('[v186] surlignages ajoutés',e);}return n;
}
const MAC=/mac|iphone|ipad/i.test(navigator.platform||'');
/* v175 : Cmd / Option / Ctrl + glisser (ou glisser depuis un endroit vide) = choisir toutes les pages entre le départ et la souris.
   Près du bord ou hors du cadre, la liste défile toute seule. Partir d'une page déjà choisie = enlever du choix. Échap = annuler.
   Les places sont mesurées une seule fois ; pendant le geste seules les pages qui changent sont touchées. */
function sweep(g,e,o){
  e.preventDefault();const C=[...g.children];if(!C.length)return;
  const S=g.getBoundingClientRect(),st=g.scrollTop,rows=[];
  C.forEach((c,i)=>{const b=c.getBoundingClientRect(),y=b.top-S.top+st;let r=rows[rows.length-1];if(!r||Math.abs(r.y-y)>4)rows.push(r={y,b:y+b.height,c:[]});r.b=Math.max(r.b,y+b.height);r.c.push({i,x:(b.left+b.right)/2});});
  /* page la plus proche de la souris, même entre deux lignes ou hors du cadre */
  const at=(x,y)=>{y=clamp(y,S.top,S.bottom)-S.top+g.scrollTop;let r=rows[0],d=1e9;rows.forEach(q=>{const k=y<q.y?q.y-y:y>q.b?y-q.b:0;if(k<d){d=k;r=q;}});return r.c.reduce((a,c)=>Math.abs(c.x-x)<Math.abs(a.x-x)?c:a).i;};
  const hit=e.target.closest('.kpd-pg'),key=e.altKey||e.metaKey||e.ctrlKey,a=hit?C.indexOf(hit):at(e.clientX,e.clientY),base=new Set(o.sel()),off=!!hit&&base.has(hit.dataset.id);
  let cx=e.clientX,cy=e.clientY,on=false,raf=0,t0=0,lo=0,hi=-1,tip=null;
  const want=i=>i>=lo&&i<=hi?!off:base.has(C[i].dataset.id);
  const paint=()=>{const n=at(cx,cy),l=Math.min(a,n),h=Math.max(a,n);if(l!==lo||h!==hi){const x=Math.min(l,hi<lo?l:lo),y=Math.max(h,hi);lo=l;hi=h;for(let i=x;i<=y;i++)C[i].classList.toggle('on',want(i));
      const k=h-l+1;tip.textContent=(k>1?`Pages ${l+1} à ${h+1} · `:`Page ${l+1} · `)+(off?npg(k)+' en moins':npg(k));}
    tip.style.transform=`translate(${clamp(cx+16,8,innerWidth-tip.offsetWidth-8)}px,${clamp(cy+18,8,innerHeight-tip.offsetHeight-8)}px)`;};
  const loop=t=>{raf=0;if(!on)return;const dt=Math.min(50,t0?t-t0:16);t0=t;const z=40,d=cy<S.top+z?cy-S.top-z:cy>S.bottom-z?cy-S.bottom+z:0;
    if(d){const b=g.scrollTop;g.scrollTop+=clamp(d*9,-2600,2600)*dt/1000;if(g.scrollTop!==b)paint();raf=requestAnimationFrame(loop);}else t0=0;};
  const mv=v=>{if(v.pointerId!==e.pointerId)return;v.preventDefault();cx=v.clientX;cy=v.clientY;
    if(!on){if(Math.hypot(cx-e.clientX,cy-e.clientY)<5)return;on=true;tip=D.createElement('div');tip.className='kpd-tip';D.body.appendChild(tip);g.classList.add('sweeping');try{getSelection().removeAllRanges();}catch(_){}}
    paint();if(!raf)raf=requestAnimationFrame(loop);};
  /* molette pendant le geste : la liste défile (et ne zoome pas avec Ctrl) */
  const wh=v=>{v.preventDefault();v.stopPropagation();g.scrollTop+=v.deltaY*(v.deltaMode===1?30:1);if(on)paint();};
  const cm=v=>{v.preventDefault();v.stopPropagation();},ky=v=>{if(v.key==='Escape'){v.stopImmediatePropagation();v.preventDefault();end(null);}};
  const EV=[['pointermove',mv],['pointerup',v=>{if(v.pointerId===e.pointerId)end(v);}],['pointercancel',v=>{if(v.pointerId===e.pointerId)end(null);}],['wheel',wh],['keydown',ky]];
  function end(v){EV.forEach(([k,f])=>window.removeEventListener(k,f,{capture:true}));setTimeout(()=>window.removeEventListener('contextmenu',cm,true),80);cancelAnimationFrame(raf);if(tip)tip.remove();g.classList.remove('sweeping');
    const eat=c=>{c.stopPropagation();c.preventDefault();};window.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>window.removeEventListener('click',eat,{capture:true}),60);
    if(!v){C.forEach(c=>c.classList.toggle('on',base.has(c.dataset.id)));return;}
    if(!on){if(hit){off?base.delete(hit.dataset.id):base.add(hit.dataset.id);o.done(base,a);}else if(!key&&base.size)o.done(new Set(),-1);return;}
    o.done(new Set(C.filter((c,i)=>want(i)).map(c=>c.dataset.id)),at(cx,cy));on=false;}
  EV.forEach(([k,f])=>window.addEventListener(k,f,{capture:true,passive:false}));window.addEventListener('contextmenu',cm,true);
}
/* v186 : glisser une des pages choisies = déplacer toutes les pages choisies ; un trait montre où elles vont tomber → done(endroit) */
function dragSel(g,e,ids,done){
  const C=[...g.children],S=g.getBoundingClientRect(),cs=C.filter(c=>ids.has(c.dataset.id));let cx=e.clientX,cy=e.clientY,on=false,raf=0,rows=[],tip=null,bar=null,at=-1;
  const start=()=>{on=true;const st=g.scrollTop;C.forEach((c,i)=>{const b=c.getBoundingClientRect(),y=b.top-S.top+st;let r=rows[rows.length-1];if(!r||Math.abs(r.y-y)>4)rows.push(r={y,h:b.height,c:[]});r.c.push({i,l:b.left,r:b.right});});
    cs.forEach(c=>c.classList.add('kpd-mv'));tip=D.createElement('div');tip.className='kpd-tip';bar=D.createElement('div');bar.className='kpd-drop';D.body.append(bar,tip);D.body.classList.add('k98-grabbing');try{getSelection().removeAllRanges();}catch(_){}};
  const paint=()=>{const y=clamp(cy,S.top,S.bottom)-S.top+g.scrollTop;let r=rows[0];rows.forEach(q=>{if(y>=q.y-3)r=q;});
    const k=r.c.findIndex(c=>cx<(c.l+c.r)/2),z=r.c[r.c.length-1];at=k<0?z.i+1:r.c[k].i;const x=k<0?z.r+2:r.c[k].l-4,t=S.top+r.y-g.scrollTop;
    bar.style.transform=`translate(${x}px,${Math.max(S.top,t)}px)`;bar.style.height=Math.max(0,Math.min(S.bottom,t+r.h)-Math.max(S.top,t))+'px';
    tip.textContent=npg(cs.length)+(at?' · après la page '+at:' · au début');tip.style.transform=`translate(${clamp(cx+16,8,innerWidth-tip.offsetWidth-8)}px,${clamp(cy+18,8,innerHeight-tip.offsetHeight-8)}px)`;};
  const loop=()=>{raf=0;if(!on)return;const z=46,d=cy<S.top+z?cy-S.top-z:cy>S.bottom-z?cy-S.bottom+z:0;if(d){const b=g.scrollTop;g.scrollTop+=clamp(d/2,-45,45);if(g.scrollTop!==b)raf=requestAnimationFrame(loop);}paint();};
  const mv=v=>{if(v.pointerId!==e.pointerId)return;cx=v.clientX;cy=v.clientY;if(!on){if(Math.hypot(cx-e.clientX,cy-e.clientY)<4)return;start();}v.preventDefault();if(!raf)raf=requestAnimationFrame(loop);};
  const wh=()=>{if(on&&!raf)raf=requestAnimationFrame(loop);},ky=v=>{if(on&&v.key==='Escape'){v.stopImmediatePropagation();v.preventDefault();end(null);}},up=v=>{if(v.pointerId===e.pointerId)end(v.type==='pointerup'?v:null);};
  const EV=[['pointermove',mv],['pointerup',up],['pointercancel',up],['wheel',wh],['keydown',ky]];
  function end(v){EV.forEach(([k,f])=>window.removeEventListener(k,f,true));cancelAnimationFrame(raf);if(!on)return;if(v){cx=v.clientX;cy=v.clientY;paint();}on=false;
    cs.forEach(c=>c.classList.remove('kpd-mv'));tip.remove();bar.remove();D.body.classList.remove('k98-grabbing');
    const eat=c=>{c.stopPropagation();c.preventDefault();};window.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>window.removeEventListener('click',eat,{capture:true}),60);
    if(v)done(at);}
  EV.forEach(([k,f])=>window.addEventListener(k,f,{capture:true,passive:k==='wheel'}));
}
/* v186 : « Déplacer » ; o = {n, sel (nombre de pages choisies), first (rang de la première), w, pages(i,j), go(ids ou null, endroit)} */
function moveMenu(btn,o){
  const w=o.w,m=pop(btn,'kpd-pick',`<div>${o.sel?'':`<h4>Quelles pages ?</h4><div class="kpd-ft"><label>De la page<input type="text" inputmode="numeric" autocomplete="off" data-f="a" placeholder="1"></label><label>à la page<input type="text" inputmode="numeric" autocomplete="off" data-f="b" placeholder="${o.n}"></label></div>`}${whereHTML(w)}<p class="kpd-res" aria-live="polite"></p></div><footer><button type="button" class="btn btn-p" data-go>Déplacer${o.sel?' '+npg(o.sel):''}</button></footer>`);
  whereBind(m);m.querySelector('[name="kpd-w"][value="a"]').checked=true;const res=m.querySelector('.kpd-res'),f=k=>m.querySelector(`[data-f="${k}"]`);
  const go=()=>{let ids=null;if(!o.sel){const x=f('a').value.trim(),y=f('b').value.trim();let i=+(x||y),j=+(y||x);if(i>j)[i,j]=[j,i];if(!(x||y)||i%1||j%1||!(i>=1&&j<=o.n)){res.textContent=`Écris les pages à déplacer (de 1 à ${o.n}).`;f('a').focus();return;}ids=o.pages(i,j);}
    const at=whereGet(m,w);if(at<0){res.textContent=`Écris un numéro de page entre 1 et ${w.n}.`;m.querySelector('[data-w="p"]').focus();return;}m._end();o.go(ids,at);};
  m.addEventListener('click',e=>{if(e.target.closest('[data-go]'))go();});m.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();go();}});
  if(!o.sel)f('a').focus();
}
/* v186 : « Ordre des thèmes » ; B = groupes de pages (voir blocks), go(thèmes gardés dans le nouvel ordre, thèmes à supprimer)
   v191 : corbeille sur chaque ligne ; le thème reste affiché, barré, tant qu'on n'a pas validé */
function orderMenu(btn,B,go){
  let O=B.slice();const X=new Set(),num=B.filter(b=>b.t&&b.t.n!=null).length>1;
  const m=pop(btn,'kpd-pick kpd-ord',`<h4>Ordre des thèmes</h4><p>Glisse un thème, ou utilise les flèches. Toutes ses pages suivent. La corbeille supprime le thème et ses pages : pour en choisir plusieurs, garde le clic appuyé et glisse sur les corbeilles.</p><div class="kpd-list" translate="no"></div><footer>${num?'<button type="button" class="btn btn-g" data-go="num">Trier par numéro</button>':''}<button type="button" class="btn btn-p" data-go="ok" disabled>Appliquer</button></footer>`);
  const box=m.querySelector('.kpd-list'),ok=m.querySelector('[data-go="ok"]');
  box.innerHTML=B.map((b,i)=>`<div class="kpd-r" data-i="${i}"><span class="ms kpd-g">drag_indicator</span><span class="kpd-n"><b>${esc(b.label)}</b>${b.title?`<small>${esc(b.title)}</small>`:''}</span><small class="kpd-np" title="${npg(b.x.length)}">p. ${b.at+1}${b.x.length>1?'–'+(b.at+b.x.length):''}</small><button type="button" data-mv="-1" aria-label="Monter" title="Monter"><span class="ms">arrow_upward</span></button><button type="button" data-mv="1" aria-label="Descendre" title="Descendre"><span class="ms">arrow_downward</span></button><button type="button" data-rm><span class="ms">delete</span></button></div>`).join('');
  const rows=[...box.children],ui=()=>{const k=X.size;ok.disabled=!k&&O.every((b,i)=>b===B[i]);ok.textContent=k?`Supprimer ${k} thème${k>1?'s':''} (${npg([...X].reduce((s,b)=>s+b.x.length,0))})`:'Appliquer';O.forEach((b,i)=>{const r=rows[B.indexOf(b)],x=X.has(b),d=r.querySelector('[data-rm]'),t=x?'Garder ce thème':`Supprimer ce thème (${npg(b.x.length)})`;r.classList.toggle('rm',x);d.title=t;d.setAttribute('aria-label',t);d.firstElementChild.textContent=x?'undo':'delete';d.disabled=!x&&k>=B.length-1;r.querySelector('[data-mv="-1"]').disabled=!i;r.querySelector('[data-mv="1"]').disabled=i===O.length-1;});},put=()=>{O.forEach(b=>box.appendChild(rows[B.indexOf(b)]));ui();};
  ui();m._place();
  box.addEventListener('pointerdown',e=>{const r=e.target.closest('.kpd-r');if(!r||e.target.closest('button'))return;window.kcSortRow(r,e,{axis:'y',done:L=>{O=L.map(x=>B[+x.dataset.i]);ui();}});});
  /* v227 : choisir plusieurs thèmes à supprimer : glisser sur les corbeilles (la liste défile toute seule au bord, la molette marche aussi pendant le geste), ou Maj + clic */
  let last=-1,eat=0;const row=b=>rows[B.indexOf(b)];
  const range=(a,j,want,was)=>{X.clear();was.forEach(b=>X.add(b));const s=j<a?-1:1;for(let i=a;;i+=s){const b=O[i];if(!want)X.delete(b);else if(X.size<B.length-1)X.add(b);if(i===j)break;}ui();};
  box.addEventListener('pointerdown',e=>{const d=e.target.closest('[data-rm]');if(!d||e.button||e.pointerType==='touch'||e.shiftKey)return;e.preventDefault();
    const b0=B[+d.closest('.kpd-r').dataset.i],a=O.indexOf(b0),was=new Set(X),want=!X.has(b0),y0=e.clientY;let y=y0,on=false,raf=0,cur=a;
    const at=()=>{const r=box.getBoundingClientRect(),q=clamp(y,r.top+3,r.bottom-3),j=O.findIndex(b=>q<row(b).getBoundingClientRect().bottom);return j<0?O.length-1:j;};
    const go=()=>{const j=at();if(j!==cur){cur=j;last=j;range(a,j,want,was);}};
    const edge=()=>{raf=0;if(!on||!box.isConnected)return;const r=box.getBoundingClientRect(),v=y<r.top+30?y-r.top-30:y>r.bottom-30?y-r.bottom+30:0;if(!v)return;const t=box.scrollTop;box.scrollTop=t+clamp(v/3,-13,13);if(box.scrollTop!==t){go();raf=requestAnimationFrame(edge);}};
    const mv=ev=>{if(!(ev.buttons&1)){end();return;}y=ev.clientY;if(!on){if(Math.abs(y-y0)<6)return;on=true;m.classList.add('k227-sw');range(a,a,want,was);}go();if(!raf)raf=requestAnimationFrame(edge);};
    const sc=()=>{if(on)go();},end=()=>{window.removeEventListener('pointermove',mv,true);window.removeEventListener('pointerup',end,true);window.removeEventListener('pointercancel',end,true);box.removeEventListener('scroll',sc);cancelAnimationFrame(raf);m.classList.remove('k227-sw');if(on)eat=Date.now();on=false;};
    window.addEventListener('pointermove',mv,true);window.addEventListener('pointerup',end,true);window.addEventListener('pointercancel',end,true);box.addEventListener('scroll',sc);});
  m.addEventListener('click',e=>{if(eat&&Date.now()-eat<350){eat=0;return;}const a=e.target.closest('[data-mv]'),d=e.target.closest('[data-rm]');
    if(d){const b=B[+d.closest('.kpd-r').dataset.i],j=O.indexOf(b);if(e.shiftKey&&last>=0&&last!==j)range(last,j,!X.has(b),new Set(X));else X.has(b)?X.delete(b):X.add(b);last=j;ui();return;}
    if(a){const b=B[+a.closest('.kpd-r').dataset.i],i=O.indexOf(b),j=i+ +a.dataset.mv;if(j<0||j>=O.length)return;O.splice(i,1);O.splice(j,0,b);put();const r=a.closest('.kpd-r');r.scrollIntoView({block:'nearest'});(a.disabled?r.querySelector('[data-mv]:not([disabled])'):a).focus();return;}
    const k=(e.target.closest('[data-go]')||{dataset:{}}).dataset.go;
    if(k==='num'){const v=b=>b.head?[-1,0]:b.t&&b.t.n!=null?[b.t.part||1,b.t.n]:[1e6,0];O=O.map((b,i)=>({b,i,v:v(b)})).sort((a,c)=>a.v[0]-c.v[0]||a.v[1]-c.v[1]||a.i-c.i).map(x=>x.b);put();}
    else if(k==='ok'){m._end();go(O.filter(b=>!X.has(b)),B.filter(b=>X.has(b)));}});
}
/* thèmes d'un PDF ajouté : ceux trouvés dedans, sinon un seul (« Tema 5 » écrit sur la couverture, sinon le nom du fichier) */
async function srcThemes(s){
  let T=[];try{if(!s.segs){const R=await E().readCourse(new Uint8Array(s.buf.slice(0)));s.segs=R.segs;s.pages=R.pages;}T=(window.kcTocDetect(s.segs,s.pages,s.n)||[]).filter(t=>!t.flat);}catch(e){console.warn('[v186] thèmes',e);}
  if(T.length<2){let t=null;try{t=window._k90.one(s.segs||[],s.pages||[],s.n);}catch(e){}T=[Object.assign({n:null,x:1,part:1,label:s.name.replace(/_+/g,' ').trim(),title:''},t,{p:1})];}
  return T.map((t,i)=>({label:t.label,title:t.tt||t.title||'',a:i?t.p:1,b:T[i+1]?Math.max(t.p,T[i+1].p-1):s.n,t}));
}
/* thèmes du cours : [{label, title, a, b}] (mêmes que les boutons « Tema n » du lecteur) */
async function themesFor(P,S0){
  if(themesFor.T&&themesFor.T.length>1)return ranges(themesFor.T,S0);const V=window._caView&&window._caView(),Z=window._k90;let T=V&&V.P&&V.P.id===P.id&&Z&&Z.CA.P===V.P?Z.CA.T:[];
  if(T.length<2&&window.kcTocDetect)try{T=window.kcTocDetect(P.segs||[],P.pages||[],S0.n);}catch(e){T=[];}
  if(T.length<2&&Z&&Z.outline)T=(await Z.outline(await pdfOf(S0)))||[];
  return ranges(T,S0);
}
function ranges(T,S0){
  return T.length<2?[]:T.map((t,i)=>{const x=T.find((q,k)=>k>i&&q.p>=t.p);return {label:t.label,title:t.tt||t.title||'',part:t.part,t,a:t.p,b:x?Math.max(t.p,x.p-1):S0.n};});
}
/* v175 : fenêtre « de la page … à la page … » / « du thème … au thème … » ; o = {n, themes, pages(i,j), theme(i,j), pick(ids,première), del()} */
function pickMenu(btn,o){
  D.querySelectorAll('.kpd-lib').forEach(x=>x.remove());const T=o.themes,m=D.createElement('div');m.className='kpd-lib kpd-pick';
  const opt=k=>T.map((t,i)=>`<option value="${i}"${i===k?' selected':''}>${esc(t.label+(t.title?' — '+t.title:''))} (p. ${t.a}${t.b>t.a?'-'+t.b:''})</option>`).join('');
  m.innerHTML=`<div><h4>Des pages</h4><div class="kpd-ft"><label>De la page<input type="text" inputmode="numeric" autocomplete="off" data-f="a" placeholder="1"></label><label>à la page<input type="text" inputmode="numeric" autocomplete="off" data-f="b" placeholder="${o.n}"></label></div>`
    +(T.length?`<h4>Des thèmes</h4><div class="kpd-ft th"><label>Du thème<select data-f="ta" translate="no"><option value="">Choisir…</option>${opt(-1)}</select></label><label>au thème<select data-f="tb" translate="no"><option value="">Choisir…</option>${opt(-1)}</select></label></div>`:'<h4>Des thèmes</h4><p>Aucun thème trouvé dans ce PDF.</p>')
    +`<p class="kpd-res" aria-live="polite"></p></div><footer><button type="button" class="btn btn-g" data-go="sel" disabled>Choisir</button><button type="button" class="btn btn-g" data-go="mv" disabled>Déplacer…</button><button type="button" class="btn btn-p" data-go="del" disabled>Supprimer</button></footer>`;
  D.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.left=clamp(r.left,8,Math.max(8,innerWidth-m.offsetWidth-8))+'px';m.style.top=clamp(r.bottom+6,8,Math.max(8,innerHeight-m.offsetHeight-8))+'px';
  const f=k=>m.querySelector(`[data-f="${k}"]`),B=k=>m.querySelector(`[data-go="${k}"]`),res=m.querySelector('.kpd-res');let ids=[];
  const end=()=>{m.remove();D.removeEventListener('pointerdown',out,true);window.removeEventListener('keydown',esc_,true);},out=e=>{if(!m.isConnected)end();else if(!m.contains(e.target))end();},esc_=e=>{if(!m.isConnected){end();return;}if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();end();btn.focus();}else if(e.key==='Enter'&&e.target.matches&&e.target.matches('.kpd-pick input')){e.preventDefault();if(ids.length)B('sel').click();}};
  setTimeout(()=>D.addEventListener('pointerdown',out,true),0);window.addEventListener('keydown',esc_,true);
  const upd=who=>{let t='';ids=[];
    if(who==='t'){if(f('a'))f('a').value=f('b').value='';let i=f('ta').value,j=f('tb').value;if(i!==''||j!==''){i=+(i===''?j:i);j=+(j===''?i:j);if(i>j)[i,j]=[j,i];ids=o.theme(T[i].a,T[j].b);t=(i===j?T[i].label:`${T[i].label} à ${T[j].label}`)+' : '+npg(ids.length);}}
    else{if(T.length)f('ta').value=f('tb').value='';const x=f('a').value.trim(),y=f('b').value.trim();if(x||y){let i=+(x||y),j=+(y||x);if(i>j)[i,j]=[j,i];if(i<1||j>o.n||i%1||j%1)t=`Ce PDF va de la page 1 à la page ${o.n}.`;else{ids=o.pages(i,j);t=(i===j?`Page ${i}`:`Pages ${i} à ${j}`)+' : '+npg(ids.length);}}}
    res.textContent=t;B('sel').disabled=B('mv').disabled=!ids.length;B('del').disabled=!ids.length;B('del').textContent=ids.length?'Supprimer '+npg(ids.length):'Supprimer';if(ids.length)o.pick(ids);};
  m.addEventListener('input',e=>{const k=e.target.dataset.f;if(k)upd(k[0]==='t'?'t':'p');});
  m.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const d=b.dataset.go;end();if(d==='del')o.del();else if(d==='mv')o.move();});
  f('a').focus();
}
async function pagesOpen(id,o){
  if(o===true)o={ask:1};o=o||{};await KNeed('pdf');
  const open=E().isOpen(),here=open&&open.id===id&&$('ca-viewer');if(open&&open.id===id)await E().flush().catch(()=>{});
  const P=o.P||await E().dbGet(id);if(!P)return;const lk=!P.solo;themesFor.T=o.T||null;   /* v233 : o.P = PDF du panneau d'un QCM, o.T = ses thèmes, o.save / o.done = à la place du lecteur ; o.del = [de, à] : pages à enlever */
  let S0;try{S0=await source(P.name,P.course,(P.ed||{}).course);}catch(e){notify('Ouverture impossible : '+why(e),'err');return;}
  let L=Array.from({length:S0.n},(_,i)=>({s:S0,p:i+1,rot:0,id:rid('p')})),sel=new Set(),last=-1;const H=[];
  /* questions reliées à chaque page */
  const qn={};if(lk){const sp=new Map((P.segs||[]).map(s=>[s.id,s.p]));Object.values(P.links||{}).forEach(l=>new Set((l&&l.segs||[]).map(s=>sp.get(s))).forEach(p=>{if(p)qn[p]=(qn[p]||0)+1;}));}
  const m=shell('kpd-p'+(here?' kpd-in':''),'Organiser les pages',`<div class="kpd-bar"><button type="button" class="btn btn-p" data-k="ins"><span class="ms">add</span>Insérer</button><button type="button" class="btn btn-g" data-k="mv" title="Mettre des pages au début, à la fin, après une page ou avant un thème"><span class="ms">drive_file_move</span>Déplacer</button><button type="button" class="btn btn-g" data-k="pick" title="De telle page à telle page, ou de tel thème à tel thème"><span class="ms">checklist</span>Choisir des pages ou des thèmes</button><button type="button" class="btn btn-g" data-k="ord" title="Changer l’ordre des thèmes du PDF, ou en supprimer"><span class="ms">swap_vert</span>Ordre des thèmes</button><span class="kpd-sp"></span><button type="button" class="btn btn-g" data-k="undo" disabled><span class="ms">undo</span>Annuler</button><button type="button" class="btn btn-g" data-k="rot" disabled><span class="ms">rotate_right</span>Tourner</button><button type="button" class="btn btn-g" data-k="ext" disabled title="Faire un nouveau PDF avec les pages choisies"><span class="ms">file_copy</span>Extraire</button><button type="button" class="btn btn-g" data-k="del" disabled><span class="ms">delete</span>Supprimer</button></div><div class="kpd-grid"></div>`,
    `<span class="kpd-i">Clic : choisir une page. ${MAC?'⌘, ⌥ ou Ctrl':'Ctrl ou Alt'} + glisser : en choisir plusieurs. Double-clic : ouvrir. Glisser : déplacer (toutes les pages choisies suivent).</span><button type="button" class="btn btn-g" data-k="x">${here||o.P?'Retour à la lecture':'Fermer'}</button><button type="button" class="btn btn-p" data-k="go" disabled>Enregistrer</button>`);
  const g=m.querySelector('.kpd-grid'),io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);const x=L.find(y=>y.id===e.target.dataset.id);if(x)thumb(e.target.querySelector('canvas'),x.s,x.p,190);}}),{root:g,rootMargin:'400px'});
  const fit=()=>{if(!m.isConnected){removeEventListener('resize',fit);return;}const b=D.querySelector('#ca-viewer .ca-docs');if(!here||!b)return;const r=b.getBoundingClientRect();m.style.left=r.left+'px';const sd=D.querySelector('#ca-viewer.k230-demi .ca-side');m.style.top=(sd?sd.getBoundingClientRect().bottom:r.top)+'px';m.style.right='0';m.style.bottom='0';};
  if(here){fit();addEventListener('resize',fit);}
  const rail=()=>{if(window.kcRailUi)window.kcRailUi();};
  /* v186 : le bouton « retour » du lecteur ramène à la lecture ; et si le lecteur se ferme quand même, cette fenêtre ne reste jamais seule à l'écran */
  const bk=e=>{if(!e.target.closest||!e.target.closest('#ca-viewer [data-a="close"]'))return;e.preventDefault();e.stopImmediatePropagation();m._back();};
  const mo=here?new MutationObserver(()=>{if(!m._saving&&!$('ca-viewer'))m._close();}):null;if(mo){D.addEventListener('click',bk,true);mo.observe(D.body,{childList:true});}
  const c0=m._close;m._close=()=>{if(mo){mo.disconnect();D.removeEventListener('click',bk,true);}removeEventListener('resize',fit);io.disconnect();c0();rail();};
  m._try=async()=>{if(H.length&&!(await kcConfirm('Quitter sans enregistrer ? Tes changements de pages seront perdus.',{ok:'Quitter',danger:true})))return false;m._close();return true;};
  const ui=()=>{m.querySelector('header small').textContent=npg(L.length)+(sel.size?` · ${sel.size} choisie${sel.size>1?'s':''}`:'');['rot','del','ext'].forEach(k=>m.querySelector(`[data-k="${k}"]`).disabled=!sel.size);m.querySelector('[data-k="undo"]').disabled=!H.length;m.querySelector('[data-k="go"]').disabled=!H.length||!L.length;
    [...g.children].forEach((c,i)=>{c.classList.toggle('on',sel.has(c.dataset.id));const n=c.querySelector('em');if(n.textContent!==String(i+1))n.textContent=i+1;});};
  const cell=x=>{const c=D.createElement('div'),n=x.s===S0?qn[x.p]:0;c.className='kpd-pg'+(x.s===S0?'':' new');c.dataset.id=x.id;c.innerHTML=`<span class="kpd-t"><canvas style="transform:rotate(${x.rot}deg)"></canvas></span><em></em>${n?`<u>${n} question${n>1?'s':''}</u>`:''}`;return c;};
  const draw=()=>{const old=new Map([...g.children].map(c=>[c.dataset.id,c]));const keep=new Set(L.map(x=>x.id));old.forEach((c,k)=>{if(!keep.has(k))c.remove();});
    L.forEach((x,i)=>{let c=old.get(x.id);if(!c){c=cell(x);io.observe(c);}c.querySelector('canvas').style.transform=`rotate(${x.rot}deg)`;if(g.children[i]!==c)g.insertBefore(c,g.children[i]||null);});ui();};
  const hist=()=>{H.push(L.map(x=>Object.assign({},x)));if(H.length>60)H.shift();};
  const add=(A,at)=>{A=(A||[]).filter(Boolean);if(!A.length)return;hist();if(at==null){at=L.length;if(sel.size)at=Math.max(...L.map((x,i)=>sel.has(x.id)?i+1:0));}at=clamp(at,0,L.length);const N=A.flatMap(s=>Array.from({length:s.n},(_,i)=>({s,p:i+1,rot:0,id:rid('p')})));L.splice(at,0,...N);sel=new Set(N.map(x=>x.id));draw();const c=g.children[at];if(c)c.scrollIntoView({block:'center'});const s=N.length>1?'s':'';notify(`${npg(N.length)} ajoutée${s} ${at?'après la page '+at:'au début'}. Vérifie la place, puis « Enregistrer ».`,'ok');};
  /* v186 : déplacer les pages choisies ; at = nombre de pages avant l'endroit voulu */
  const moveTo=(ids,at)=>{const S=new Set(ids),mv=L.filter(x=>S.has(x.id)),n=L.slice(0,at).filter(x=>!S.has(x.id)).length,N=L.filter(x=>!S.has(x.id));N.splice(n,0,...mv);if(!mv.length)return;sel=S;
    if(N.every((x,i)=>x===L[i])){ui();notify(`${mv.length>1?'Ces pages sont':'Cette page est'} déjà à cette place`,'info');return;}
    hist();L=N;last=n;draw();const c=g.children[n];if(c)c.scrollIntoView({block:'center'});const s=mv.length>1?'s':'';notify(`${npg(mv.length)} déplacée${s} ${n?'après la page '+n:'au début'}. « Annuler » pour revenir en arrière, « Enregistrer » pour garder.`,'ok');};
  /* v186 : pages rangées par thème, dans l'ordre de l'écran → [{label, title, t:thème, head, x:[pages], at:rang de la 1re}].
     Une photo, une page blanche ou une ou deux pages sorties de leur thème suivent le groupe où elles sont. */
  const TS=new Map();
  const blocks=async()=>{
    for(const s of new Set(L.map(x=>x.s)))if(!TS.has(s)&&!s.misc){let T=[];if(s===S0){try{T=await themesFor(P,S0);}catch(e){console.warn('[v186] thèmes',e);}if(!T.length)T=[{label:P.name,title:'',a:1,b:S0.n,t:{n:null,x:1,part:1,label:P.name,title:''}}];}else T=await srcThemes(s);TS.set(s,T);}
    const head={},key=x=>x.s.misc?null:(TS.get(x.s).find(t=>x.p>=t.a&&x.p<=t.b)||(x.s===S0?head:null));
    const join=R=>{const o=[];R.forEach(r=>{const l=o[o.length-1];if(l&&(r.k==null||l.k===r.k))l.x=l.x.concat(r.x);else if(l&&l.k==null){l.k=r.k;l.x=l.x.concat(r.x);}else o.push({k:r.k,x:r.x});});return o;};
    let R=join(L.map(x=>({k:key(x),x:[x]})));const mx=new Map();R.forEach(r=>mx.set(r.k,Math.max(mx.get(r.k)||0,r.x.length)));
    R=join(R.map(r=>r.x.length<3&&r.x.length<mx.get(r.k)?{k:null,x:r.x}:r));const seen=new Set();let at=0;
    return R.map(r=>{const h=r.k===head||!r.k,b={k:r.k,t:h?null:r.k.t,head:h,label:h?'Début du cours':r.k.label+(seen.has(r.k)?' (suite)':''),title:h?'Pages avant le premier thème':r.k.title,x:r.x,at};seen.add(r.k);at+=r.x.length;return b;});
  };
  const where=async()=>{let B=[];try{B=await blocks();}catch(e){console.warn('[v186]',e);}return {n:L.length,after:sel.size?Math.max(...L.map((x,i)=>sel.has(x.id)?i+1:0)):o.cur?L.findIndex(x=>x.s===S0&&x.p===o.cur)+1:0,T:B.length>1?B.filter(b=>!b.head):[]};};
  /* l'ordre choisi est écrit sur la première page de chaque thème (P.pages[i].tm) : l'appli n'a plus à le deviner (detect, kc-pdf-sommaire.js) */
  let ordered=(P.pages||[]).some(p=>p&&p.tm);
  const marks=async()=>{if(!ordered){const T=await themesFor(P,S0).catch(()=>[]);let l=0;if(T.length>1)for(const t of T){const i=L.findIndex(x=>x.s===S0&&x.p===t.a);if(i<0)continue;if(i<l){ordered=true;break;}l=i;}}
    if(!ordered)return null;const B=(await blocks()).filter(b=>!b.head);if(B.length<2)return null;
    const num=new Set();B.forEach(b=>{if(b.x[0].s===S0&&b.t.n!=null)num.add(b.t.n);});const top=Math.max(1,...B.map(b=>b.t.part||1));
    return B.map(b=>{const o={};['n','n2','label','title','part','x','who','flat','add','u'].forEach(k=>{if(b.t[k]!=null)o[k]=b.t[k];});if(b.x[0].s!==S0&&o.n!=null&&num.has(o.n))o.part=top+1;return {i:b.at,tm:o};});};
  const order=async b=>{b.disabled=true;let B=[];try{B=await blocks();}catch(x){console.error('[v186] ordre',x);}b.disabled=false;if(!m.isConnected)return;
    if(B.length<2){notify('Aucun thème trouvé dans ce PDF. Utilise « Déplacer » pour changer la place des pages.','info');return;}
    orderMenu(b,B,async(O,R)=>{const out=R.flatMap(b=>b.x),mv=O.some((b,i)=>i&&b.at<O[i-1].at),n=R.length;if(!O.length||!(await delAsk(out))||!m.isConnected)return;
      hist();L=O.flatMap(b=>b.x);sel.clear();last=-1;if(mv)ordered=true;draw();g.scrollTop=0;notify((n?`${n>1?n+' thèmes supprimés':`« ${R[0].label} » supprimé`} (${npg(out.length)})${mv?', les autres sont rangés':''}`:'Thèmes rangés')+'. « Annuler » pour revenir en arrière, « Enregistrer » pour garder.','ok');});};
  const insert=async b=>{b.disabled=true;const w=await where();b.disabled=false;if(m.isConnected)insertMenu(b,size,(A,at)=>add(A,at),w);};
  const move=async b=>{b.disabled=true;const w=await where();b.disabled=false;if(m.isConnected)moveMenu(b,{n:L.length,sel:sel.size,w:Object.assign(w,{after:0}),pages:(i,j)=>L.slice(i-1,j).map(x=>x.id),go:(ids,at)=>moveTo(ids||sel,at)});};
  const size=()=>{const q=(P.pages||[])[0];return q&&q.w?[q.w,q.h]:[595,842];};
  m._files=async f=>{m.classList.add('busy');add(await srcFiles(f));m.classList.remove('busy');};
  g.addEventListener('pointerdown',e=>{const c=e.target.closest('.kpd-pg');if(e.pointerType==='touch'||e.button!==0)return;
    if(e.altKey||e.metaKey||e.ctrlKey||!c){if(!c&&e.clientX>g.getBoundingClientRect().left+g.clientWidth)return;/* barre de défilement */sweep(g,e,{sel:()=>sel,done:(s,i)=>{sel=s;last=i;ui();}});return;}
    if(sel.size>1&&sel.has(c.dataset.id)){dragSel(g,e,new Set(sel),at=>moveTo(sel,at));return;}
    window.kcSortRow(c,e,{axis:'xy',done:o=>{hist();const M=new Map(L.map(x=>[x.id,x]));L=o.map(c=>M.get(c.dataset.id));ui();}});});
  /* v174 : double-clic = entrer dans la page (les deux clics s'annulent : le choix des pages ne change pas) */
  g.addEventListener('dblclick',async e=>{const c=e.target.closest('.kpd-pg'),x=c&&L.find(y=>y.id===c.dataset.id);if(!x)return;e.preventDefault();
    if(x.s!==S0){notify('Cette page vient d’être ajoutée : enregistre d’abord, puis ouvre-la','info');return;}
    if(!(await m._try()))return;const p=x.p,A=()=>window._caApi;if(o.go){o.go(p);return;}
    if(!here){coursAnnalesView(id);for(let i=0;i<120&&!D.querySelector(`#ca-pages-course .ca-page[data-p="${p}"]`);i++)await new Promise(r=>setTimeout(r,80));await new Promise(r=>setTimeout(r,350));}
    if(A()&&A().goToPage)A().goToPage(p);});
  /* pages reliées à des questions de l'annale : on demande avant de les enlever */
  const delAsk=async A=>{const n=A.reduce((a,x)=>a+(x.s===S0?qn[x.p]||0:0),0);return !n||!!(await kcConfirm(`${n>1?n+' questions de l’annale sont reliées':'Une question de l’annale est reliée'} à ces pages. Elle${n>1?'s':''} ne ser${n>1?'ont':'a'} plus reliée${n>1?'s':''} au cours.`,{ok:'Supprimer les pages',danger:true}));};
  const delSel=async()=>{if(!sel.size)return;if(sel.size>=L.length){notify('Il faut garder au moins une page','err');return;}
      if(!(await delAsk(L.filter(x=>sel.has(x.id)))))return;
      const k=sel.size;hist();L=L.filter(x=>!sel.has(x.id));sel.clear();last=-1;draw();notify(`${npg(k)} supprimée${k>1?'s':''}. « Annuler » pour revenir en arrière, « Enregistrer » pour garder.`,'ok');};
  const pick=async b=>{b.disabled=true;let T=[];try{T=await themesFor(P,S0);}catch(x){console.warn('[v175] thèmes',x);}b.disabled=false;if(!m.isConnected)return;
    pickMenu(b,{n:L.length,themes:T,pages:(i,j)=>L.slice(i-1,j).map(x=>x.id),theme:(i,j)=>L.filter(x=>x.s===S0&&x.p>=i&&x.p<=j).map(x=>x.id),
      pick:ids=>{sel=new Set(ids);last=L.findIndex(x=>x.id===ids[0]);ui();const c=g.children[last];if(c)g.scrollTop+=c.getBoundingClientRect().top-g.getBoundingClientRect().top-8;},del:delSel,move:()=>move(m.querySelector('[data-k="mv"]'))});};
  m.addEventListener('click',async e=>{
    const c=e.target.closest('.kpd-pg');if(c){const i=[...g.children].indexOf(c),k=c.dataset.id;if(e.shiftKey&&last>=0){for(let z=Math.min(i,last);z<=Math.max(i,last);z++)sel.add(L[z].id);}else{sel.has(k)?sel.delete(k):sel.add(k);last=i;}ui();return;}
    const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
    if(k==='x')m._try();
    else if(k==='ins')insert(b);
    else if(k==='mv')move(b);
    else if(k==='ord')order(b);
    else if(k==='undo'){if(H.length){L=H.pop();sel.clear();draw();}}
    else if(k==='pick')pick(b);
    else if(k==='del')await delSel();
    else if(k==='ext'){const A=L.filter(x=>sel.has(x.id)),w=wait('Préparation…');try{const r=await compose(A.map(x=>({s:x.s,p:x.p,rot:((x.rot%360)+360)%360})),w),Q=await make(P.name+' (extrait)',r.buf,r.ed,(t,f)=>w.set('Dernière lecture…',.7+f*.3));w.end();refresh();notify(`« ${Q.name} » est dans Mes PDF : ${npg(A.length)}`,'ok');}catch(x){console.error('[v101] extraire',x);w.end();notify('Impossible : '+why(x),'err');}}
    else if(k==='rot'){const no=L.filter(x=>sel.has(x.id)&&((x.s.ed||[]).some(o=>o.p===x.p)||(x.s===S0&&qn[x.p])));if(no.length)notify(lk?'Les pages modifiées ou reliées à une question ne peuvent pas être tournées':'Les pages que tu as modifiées ne peuvent pas être tournées','err');
      const ok=L.filter(x=>sel.has(x.id)&&!no.includes(x));if(!ok.length)return;hist();L=L.map(x=>ok.includes(x)?Object.assign({},x,{rot:x.rot+90}):x);draw();}
    else if(k==='go'){const w=wait('Préparation…'),parts=L.map(x=>({s:x.s,p:x.p,rot:((x.rot%360)+360)%360}));try{const TM=await marks(),r=await compose(parts,w),pr=(t,f)=>w.set('Dernière lecture…',.7+f*.3);
        m._saving=true;if(open)E().closeViewer(true);
        let na=0;if(lk)na=await relink(P,parts,r.buf,r.ed,S0,pr);else{await readInto(P,r.buf,pr);P.ed=Object.assign({},P.ed,{course:r.ed});}
        if(TM)TM.forEach(x=>{if(P.pages[x.i])P.pages[x.i].tm=x.tm;});
        const to={};parts.forEach((x,i)=>{if(x.s===S0&&to[x.p]==null)to[x.p]={n:i+1};});
        if(o.save)await o.save(P,to);else{P.updated=Date.now();await E().dbPut(P);if(window.kcSchema)await window.kcSchema.moved('ca:'+P.id+':course',to).catch(()=>{});if(window.kcStudyMoved)await window.kcStudyMoved(P.id,r=>{const p={};if(r.ocrD){Object.keys(r.ocrD.p||{}).forEach(k=>{if(to[k])p[to[k].n]=r.ocrD.p[k];});r.ocrD=Object.assign({},r.ocrD,{n:P.pages.length,p});}['segs','mine'].forEach(k=>{if(r[k])r[k]=r[k].filter(s=>to[s.p]).map(s=>Object.assign({},s,{p:to[s.p].n}));});return r;});}w.end();m._close();refresh();notify('Pages enregistrées'+(na?` : ${na} question${na>1?'s':''} reliée${na>1?'s':''} grâce aux surlignages des pages ajoutées`:''),'ok');if(o.done)o.done(to);else coursAnnalesView(id);}
      catch(x){console.error('[v98] pages',x);w.end();notify('Impossible : '+why(x),'err');}}});
  {const q=size();g.style.setProperty('--kh',Math.round(clamp(172*q[1]/q[0],96,210))+'px');}
  /* v142 : la page qu'on était en train de lire est encadrée (« Tu es ici ») et visible tout de suite */
  const cur=o.cur||(here&&window._k91&&window._k91.curP?(()=>{try{return window._k91.curP('course');}catch(e){return 0;}})():0);
  draw();rail();
  if(cur){const x=L.find(y=>y.s===S0&&y.p===cur),c=x&&[...g.children].find(n=>n.dataset.id===x.id);
    if(c){c.classList.add('k142-here');c.insertAdjacentHTML('beforeend','<b class="k142-hb"><span class="ms">location_on</span>Tu es ici</b>');if(!o.add&&!o.after)requestAnimationFrame(()=>c.scrollIntoView({block:'center'}));}}
  if(o.add)add(o.add,o.after);
  else if(o.after&&g.children[o.after-1])g.children[o.after-1].scrollIntoView({block:'center'});
  if(o.del){sel=new Set(L.filter(x=>x.p>=o.del[0]&&x.p<=o.del[1]).map(x=>x.id));ui();await delSel();}
  if(o.ask)setTimeout(()=>insert(m.querySelector('[data-k="ins"]')),250);
  return m;
}
window._k98={shell,wait,why,make,refresh,library,readAll,compose};   /* v209 : kc-photos.js */
window.kcPdfPages=pagesOpen;
/* « Insérer » depuis le lecteur : on choisit quoi, puis les pages s'affichent avec l'ajout à la bonne place */
window.kcPdfInsert=function(btn,id,after){
  const P=E().isOpen(),n=P&&(P.pages||[]).length||after,Z=window._k90,T=Z&&Z.CA.P===P?Z.CA.T:[];
  insertMenu(btn,()=>{const q=P&&(P.pages||[])[Math.max(0,after-1)];return q&&q.w?[q.w,q.h]:[595,842];},(A,at)=>{A=(A||[]).filter(Boolean);if(A.length)pagesOpen(id,{add:A,after:at});},
    {n,after,T:T.length>1?T.map(t=>({label:t.label,title:t.title||'',at:t.p-1})):[]});
};
})();
