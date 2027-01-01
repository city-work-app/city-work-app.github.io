/* =========================================================
   kc-lecteur-annale.js — 13 décembre 2026
   1. Lecteur du PDF de l'annale : kcAnnOpen(projet, {cid, doc, qid}). Toute l'annale ou SEULEMENT un thème (pages rognées au titre du thème) ;
      « Annale / Côte à côte / Cours » ; clic sur une question = sa place dans le cours, surlignée. Ne recopie aucun PDF : lit le projet Cours ↔ Annales.
      Entrées : carte d'une annale (bouton PDF), page de l'annale, page d'un thème (« Voir »), icône PDF des lignes. kcAnnEditor(id) = l'ancien grand éditeur.
   2. Mode examen : +1 / −0,33 / 0 (réglage kp_qpen, kcExamOn). La séance porte session.pen (quiz-cobalt.js, kc-affichage-qcm.js calculent la note avec).
   3. « Cliquer sur une question ouvre sa place dans le cours » (kp_qgo), aussi en « une par une ».
   4. Questions hors cours : question.nic = 1 (l'annale dit « non couvert par le cours », ou aucun passage relié) ; kcIsOut(q), kcSetOut(q,bool) (choix de
      l'utilisateur = q.nicU), kcSkipOut(q), réglage kp_qin (« Seulement ce qui est dans le cours », allumé d'office), kcOutRefresh(dossiers).
   5. Enlever une question (boycott) pendant un QCM : kcDropQ(q) la sort de la séance (note, total), avec « Annuler ». kcBoyList() = les remettre.
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const notif=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const pl=(n,w)=>n+' '+w+(n>1?'s':'');
const E=()=>window._caEngine;
const pOpen=o=>window.kcPolice?window.kcPolice.open(o):o;   /* v235 : mes textes gardent l'écriture du document */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function wrap(name,after,before){(function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}
  const g=function(){let b;try{if(before)b=before.apply(this,arguments);}catch(e){console.warn('[v146]',name,e);}const r=f.apply(this,arguments);try{if(after)after(b,arguments);}catch(e){console.warn('[v146]',name,e);}return r;};
  Object.keys(f).forEach(k=>{g[k]=f[k];});window[name]=g;})();}

/* ═════════ 1. Lecteur ═════════ */
let V=null,OPN=0;
const secOf=q=>q.secO!=null?q.secO:q.sec;
const foldOf=id=>(G('folders',[])||[]).find(f=>f.isAnnale&&f.caId===id);
/* début / fin de chaque thème dans l'annale : d'un titre au suivant (y = milieu de la ligne du titre) */
function themes(P,N){
  const S=(P.secs||[]).slice().sort((a,b)=>a.page-b.page||a.y-b.y),f=foldOf(P.id),cs=f?(G('courses',[])||[]).filter(c=>c.folderId===f.id):[],by=new Map((P.qs||[]).map(q=>[q.id,q])),cid={};
  const C=new Set(cs.map(c=>c.id)),vote={};
  (G('questions',[])||[]).forEach(q=>{if(!C.has(q.courseId)||!q.ca)return;const p=by.get(q.ca);if(!p||secOf(p)==null)return;const v=vote[q.courseId]=vote[q.courseId]||{};v[secOf(p)]=(v[secOf(p)]||0)+1;});
  Object.keys(vote).forEach(c=>{const b=Object.entries(vote[c]).sort((x,y)=>y[1]-x[1])[0];if(cid[b[0]]==null)cid[b[0]]=c;});
  const T=S.map((s,i)=>{const n=S[i+1],top=s.y<.14;let b=[N,1];if(n)b=n.y<.14&&n.page>s.page?[n.page-1,1]:[n.page,Math.max(.02,n.y-.022)];
    const name=(cs.find(c=>c.id===cid[s.i])||{}).name||s.title||('Thème '+(i+1));
    return {i:s.i,name,cid:cid[s.i]||null,a:[s.page,top?0:Math.max(0,s.y-.03)],b,Q:(P.qs||[]).filter(q=>!q.dup&&secOf(q)===s.i)};});
  return T.filter(t=>t.Q.length||t.b[0]>t.a[0]);
}
/* « Respiratorio — Tema 1. … » → groupe + nom court (seulement si le groupe revient) */
function split(L){const m=L.map(n=>String(n).match(/^(.{2,40}?)\s+[—–-]\s+(.+)$/)),c={};m.forEach(x=>{if(x)c[x[1]]=(c[x[1]]||0)+1;});return L.map((n,i)=>m[i]&&c[m[i][1]]>1?{g:m[i][1],n:m[i][2]}:{g:'',n});}
window.kcSplitNames=split;
const cut=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;

async function open(id,o){
  o=o||{};const tk=++OPN;if(V)close();
  if(!KHas('pdf')){try{await KNeed('pdf');}catch(e){return;}if(tk!==OPN)return;}   /* v182 */
  if(!E()||typeof pdfjsLib==='undefined'){notif('Le lecteur de PDF n’est pas chargé','err');return;}
  const el=D.createElement('div');el.className='k146';el.id='k146';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','PDF de l’annale');
  el.innerHTML='<div class="k146-ld"><span class="ms">progress_activity</span>Ouverture du PDF…</div>';D.body.appendChild(el);D.documentElement.classList.add('k146-on');
  const bail=m=>{el.remove();D.documentElement.classList.remove('k146-on');if(m)notif(m,'err');};
  let P=null;try{P=await E().dbGet(id);}catch(e){}
  if(tk!==OPN){el.remove();return;}
  if(!P||!P.annale){bail('Le PDF de cette annale n’est plus dans City Work');return;}
  let pdf;try{pdf=await pdfjsLib.getDocument(pOpen({data:new Uint8Array(P.annale.slice(0))})).promise;}catch(e){bail('Ce PDF ne s’ouvre pas');return;}
  const sz=[];for(let p=1;p<=pdf.numPages;p++){const v=(await pdf.getPage(p)).getViewport({scale:1});sz.push({w:v.width,h:v.height});}
  if(tk!==OPN){el.remove();pdf.destroy();return;}
  V={id,P,el,pdf:{ann:pdf,crs:null},sz:{ann:sz,crs:null},T:themes(P,pdf.numPages),t:-1,view:o.doc==='crs'?'crs':'ann',z:{ann:1,crs:1},q:null,io:{},nm:(foldOf(id)||{}).name||String(P.annaleName||P.name||'Annale').replace(/\.pdf$/i,'').replace(/_+/g,' ').trim()};
  if(!P.course&&V.view==='crs')V.view='ann';
  if(o.cid)V.t=V.T.findIndex(t=>t.cid===o.cid);
  if(o.qid){V.q=(P.qs||[]).find(q=>q.id===o.qid)||null;}
  V.nt=split(V.T.map(t=>t.name));
  shell();D.addEventListener('keydown',key,true);addEventListener('resize',rs);
  drawAnn();setView(V.view,true);
  /* v158 : modifications faites sur le même PDF ailleurs */
  const v=V;if(window._kcPS)[['annale','ann'],['course','crs']].forEach(([k,d])=>{if(P[k])window._kcPS.heal(id,k).then(L=>{if(!L)return;(P.ed=P.ed||{})[k]=L;reMark(v,d);}).catch(()=>{});});
}
window.kcAnnOpen=open;
function close(){if(!V)return;const v=V;V=null;Object.values(v.io).forEach(x=>x&&x.disconnect());Object.values(v.pg||{}).forEach(g=>g.stop());D.removeEventListener('keydown',key,true);removeEventListener('resize',rs);v.el.remove();D.documentElement.classList.remove('k146-on');Object.values(v.pdf).forEach(p=>{try{p&&p.destroy();}catch(e){}});}
function key(e){if(!V||D.querySelector('.kc-dlg-bg.open'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(!e.metaKey&&!e.ctrlKey&&!/^(Arrow|Page|Home|End|Tab| |Enter)/.test(e.key))e.stopPropagation();}
let rsT=0;const rs=()=>{clearTimeout(rsT);rsT=setTimeout(()=>{if(V){fit('ann');fit('crs');}},120);};
const wide=()=>innerWidth>=1000;
function shell(){
  const v=V,h=!!v.P.course;let g=null;
  v.el.innerHTML=`<header class="k146-h">
      <button type="button" class="k146-b" data-a="x" aria-label="Fermer" title="Fermer (Échap)"><span class="ms">close</span></button>
      <div class="k146-tt"><b translate="no">${esc(v.nm)}</b><small id="k146-sub"></small></div>
      ${h?`<div class="k146-seg" role="group" aria-label="Que montrer">${[['ann','quiz','Annale'],['two','splitscreen_right','Côte à côte'],['crs','menu_book','Cours']].map(x=>`<button type="button" data-v="${x[0]}"><span class="ms">${x[1]}</span><span>${x[2]}</span></button>`).join('')}</div>`:''}
      <div class="k146-ac"><button type="button" class="k146-b" data-a="zo" title="Plus petit" aria-label="Plus petit"><span class="ms">zoom_out</span></button><button type="button" class="k146-b" data-a="zi" title="Plus grand" aria-label="Plus grand"><span class="ms">zoom_in</span></button>
        <button type="button" class="k146-b" data-a="nt" title="Pages sombres" aria-label="Pages sombres"><span class="ms">dark_mode</span></button>
        <button type="button" class="k146-b" data-a="dl" title="Télécharger ce que je vois" aria-label="Télécharger"><span class="ms">download</span></button>
        <button type="button" class="k146-b" data-a="ed" title="Ouvrir dans l’éditeur (surligner, modifier, traduire)" aria-label="Ouvrir dans l’éditeur"><span class="ms">edit_document</span></button>
        <button type="button" class="btn btn-p btn-sm" data-a="go"><span class="ms">play_arrow</span><span>Réviser</span></button></div>
    </header>
    <div class="k146-m"><nav class="k146-n" aria-label="Thèmes de l’annale">
        <button type="button" class="k146-t all" data-t="-1"><span>Toute l’annale</span><em>${(v.P.qs||[]).filter(q=>!q.dup).length}</em></button>
        ${v.T.map((t,i)=>{const x=v.nt[i],hd=x.g!==g&&x.g?`<h4 translate="no">${esc(x.g)}</h4>`:'';g=x.g;return hd+`<button type="button" class="k146-t" data-t="${i}" title="${esc(t.name)}"><span translate="no">${esc(x.n)}</span><em>${t.Q.length}</em></button>`;}).join('')}</nav>
      <select class="k146-s" aria-label="Thème">${[`<option value="-1">Toute l’annale</option>`].concat(v.T.map((t,i)=>`<option value="${i}" translate="no">${esc(t.name)}</option>`)).join('')}</select>
      <section class="k146-p" data-d="ann" tabindex="0" aria-label="Annale"></section><section class="k146-p" data-d="crs" tabindex="0" aria-label="Cours"></section></div>`;
  v.el.classList.toggle('night',LS('kp_ann_night','0')==='1');v.el.classList.toggle('one',v.T.length<2);
  v.el.onclick=onClick;v.el.onchange=e=>{if(e.target.matches('.k146-s'))pick(+e.target.value);};
}
const pane=d=>V.el.querySelector(`.k146-p[data-d="${d}"]`);
function head(){
  const v=V,t=v.T[v.t],n=t?t.b[0]-t.a[0]+1:v.sz.ann.length;
  $('k146-sub').innerHTML=t?`<span translate="no">${esc(v.nt[v.t].g?v.nt[v.t].g+' · '+v.nt[v.t].n:v.nt[v.t].n)}</span> · ${pl(t.Q.length,'question')} · ${pl(n,'page')}`:`Toute l’annale · ${pl(n,'page')}`;
  v.el.querySelectorAll('[data-t]').forEach(b=>{const on=+b.dataset.t===v.t;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
  v.el.querySelector('.k146-s').value=v.t;v.el.querySelectorAll('[data-v]').forEach(b=>{b.classList.toggle('on',b.dataset.v===v.view);b.setAttribute('aria-pressed',b.dataset.v===v.view);});
  v.el.querySelector('[data-a=go]').title=t?'Réviser ce thème':'Réviser toute l’annale';
}
function setView(k,first){
  const v=V;if(k==='two'&&!wide()){k=first?'ann':'crs';}
  v.view=k;v.el.dataset.view=k;head();
  if(k!=='ann'&&!v.pdf.crs)loadCrs();else{fit('crs');if(k!=='ann'&&v.q)toCourse(v.q);}
  fit('ann');
}
function pick(i){const v=V;v.t=i;v.q=null;crsOnly();drawAnn();head();pane('ann').scrollTop=0;if(v.view!=='ann')crsStart();}
/* une page (ou un bout de page) : le cadre coupe, l'intérieur garde la page entière → les repères en % restent justes */
function page(d,p,y0,y1){
  const s=V.sz[d][p-1]||{w:595,h:842},k=y1-y0;
  return `<div class="k146-pg" data-p="${p}" style="aspect-ratio:${s.w}/${(s.h*k).toFixed(2)}"><div class="k146-in" style="top:${(-y0/k*100).toFixed(3)}%;height:${(100/k).toFixed(3)}%"><div class="k146-ed">${marks(d,p)}</div><div class="k146-ov"></div></div></div><div class="k146-no">${d==='ann'?'':'Cours · '}page ${p}</div>`;
}
function observe(d){
  const h=pane(d);if(V.io[d])V.io[d].disconnect();const v=V;
  /* v160 : une page à la fois, aperçus pendant un défilement rapide, 10 pages gardées (avant : effacées dès qu'elles sortaient de l'écran → pages blanches) */
  v.pg=v.pg||{};if(v.pg[d])v.pg[d].stop();const E=[...h.querySelectorAll('.k146-pg')],buf=d==='ann'?v.P.annale:v.P.course,
    g=v.pg[d]=window.kcSm.pager({sc:()=>V===v?h:null,pages:()=>E,no:e=>+e.dataset.p,done:e=>!!e._w&&e._w===wOf(e)&&!e._task,render:e=>render(v,d,e),keep:10,
      release:e=>{const c=e.querySelector('canvas');if(c){c.width=c.height=0;c.remove();}e._w=0;if(v.pdf[d])v.pdf[d].getPage(+e.dataset.p).then(p=>{if(!e._w)p.cleanup();}).catch(()=>{});},
      doc:()=>({pdf:v.pdf[d],key:'an|'+v.id+'|'+d+'|'+(buf&&buf.byteLength)}),
      put:(e,u)=>{if(!u||e.querySelector('.k160-pv'))return;const i=D.createElement('img');i.className='k160-pv';i.alt='';i.src=u;e.querySelector('.k146-in').prepend(i);}});
  v.io[d]=new IntersectionObserver(L=>L.forEach(x=>{x.target._on=x.isIntersecting;g.see(x.target,x.isIntersecting);}),{root:h,rootMargin:'900px 0px'});
  E.forEach(e=>v.io[d].observe(e));
}
const wOf=e=>Math.round(e.clientWidth*Math.min(2,devicePixelRatio||1));
async function render(v,d,e){
  const w=wOf(e);if(!w||e._w===w||!v.pdf[d])return;const w0=e._w;e._w=w;let tk=null;
  try{const pg=await v.pdf[d].getPage(+e.dataset.p),v1=pg.getViewport({scale:1}),vp=pg.getViewport({scale:w/v1.width}),c=D.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
    if(V!==v||e._w!==w)return;e._task=tk=pg.render({canvasContext:c.getContext('2d'),viewport:vp});window.kcSm.pace(tk,pane(d));await tk.promise;e._task=null;if(V!==v||e._w!==w)return;
    const o=e.querySelector('canvas');if(o)o.remove();const i=e.querySelector('.k160-pv');if(i)i.after(c);else e.querySelector('.k146-in').prepend(c);}catch(x){if(e._task===tk)e._task=null;if(e._w===w)e._w=w0&&e.querySelector('canvas')?w0:0;}
}
/* largeur des pages */
function fit(d){const h=pane(d);if(!h||!h.clientWidth)return;const mid=h.scrollTop/Math.max(1,h.scrollHeight);h.style.setProperty('--w',Math.round(Math.min(h.clientWidth-(wide()?48:16),d==='ann'?860:1000)*V.z[d])+'px');h.scrollTop=mid*h.scrollHeight;if(V.pg&&V.pg[d])V.pg[d].poke();}
const pos=r=>`left:${(r[0]*100).toFixed(2)}%;top:${(r[1]*100).toFixed(2)}%;width:${((r[2]-r[0])*100).toFixed(2)}%;height:${((r[3]-r[1])*100).toFixed(2)}%`;
/* mes surlignages et mots effacés faits dans l'éditeur */
const marks=(d,p)=>window.kcEdHtml?window.kcEdHtml((((V.P.ed||{})[d==='ann'?'annale':'course'])||[]).filter(o=>d!=='ann'||!window.kcAnnQ||!window.kcAnnQ.hidden(V.P).has(o.id)).concat(d==='ann'&&window.kcAnnQ?window.kcAnnQ.edObjs(V.P,p):[]).filter(o=>o.p===p)):'';   /* v158 : images et textes ajoutés aussi, sur toutes les pages */
const reMark=(v,d)=>{if(V===v)pane(d).querySelectorAll('.k146-pg').forEach(e=>{e.querySelector('.k146-ed').innerHTML=marks(d,+e.dataset.p);});};
function drawAnn(){
  const v=V,t=v.T[v.t],a=t?t.a:[1,0],b=t?t.b:[v.sz.ann.length,1];let h='';
  for(let p=a[0];p<=b[0];p++){const y0=p===a[0]?a[1]:0,y1=p===b[0]?b[1]:1;if(y1-y0>.02)h+=page('ann',p,y0,y1);}
  const e=pane('ann');e.innerHTML=h;fit('ann');
  const can=!!v.P.course;
  e.querySelectorAll('.k146-pg').forEach(x=>{const p=+x.dataset.p;let o='';
    if(can)(v.P.qs||[]).forEach(q=>{if(q.page==null)return;const z=q.pageLast||q.pageEnd||q.page;if(p<q.page||p>z)return;const has=segsOf(q).length;
      const y0=p===q.page?Math.max(0,q.y-.017):.03,y1=p===z?Math.min(1,Math.max(q.yLast||0,q.yEnd||0,p===q.page?q.y+.03:0)+.014):.97;if(y1<=y0)return;
      o+=`<button type="button" class="k146-q${v.q===q?' on':''}" data-q="${esc(q.id)}" style="top:${(y0*100).toFixed(2)}%;height:${((y1-y0)*100).toFixed(2)}%" aria-label="Question ${esc(q.num||'')} : ${has?'voir dans le cours':'pas dans le cours'}">${p===q.page?(has?'<span><i class="ms">menu_book</i>Voir dans le cours</span>':'<span class="no">Pas dans ton cours</span>'):''}</button>`;});
    x.querySelector('.k146-ov').innerHTML=o;});
  observe('ann');
  if(v.q){const b=e.querySelector('.k146-q.on');if(b)setTimeout(()=>b.scrollIntoView({block:'center'}),30);}
}
/* ── cours ── */
const segMap=()=>V.sm||(V.sm=new Map((V.P.segs||[]).map(s=>[s.id,s])));
function segsOf(q){const l=(V.P.links||{})[q.id];return l&&l.segs?l.segs.map(x=>segMap().get(x)).filter(Boolean):[];}
async function loadCrs(){
  const v=V,h=pane('crs');h.innerHTML='<div class="k146-ld"><span class="ms">progress_activity</span>Ouverture du cours…</div>';
  try{const pdf=await pdfjsLib.getDocument(pOpen({data:new Uint8Array(v.P.course.slice(0))})).promise;if(V!==v){pdf.destroy();return;}
    v.pdf.crs=pdf;const S=(v.P.pages||[]).slice(0,pdf.numPages),v1=(await pdf.getPage(1)).getViewport({scale:1});while(S.length<pdf.numPages)S.push({w:v1.width,h:v1.height});if(V!==v)return;v.sz.crs=S;await crsRanges(v);if(V!==v)return;
    h.innerHTML=S.map((s,i)=>page('crs',i+1,0,1)).join('');crsOnly();fit('crs');observe('crs');
    if(v.q)toCourse(v.q);else crsStart();
  }catch(e){console.warn('[v146]',e);if(V===v)h.innerHTML='<div class="k146-ld">Le cours ne s’ouvre pas.</div>';}
}
/* v150 : un thème choisi = seulement ses pages du cours (p = page à garder quand même) */
function crsOnly(p){
  const v=V;if(!v||!v.pdf.crs)return;const t=v.T[v.t],r=t&&v.cr&&v.cr[v.t];
  pane('crs').querySelectorAll('.k146-pg').forEach(e=>{const n=+e.dataset.p,h=!!r&&(n<r.a||n>r.b)&&n!==p;if(e._off!==h){e._off=h;e.hidden=h;if(e.nextElementSibling)e.nextElementSibling.hidden=h;}});
}
async function crsRanges(v){if(!window.kcStudyToc)return;try{const T=await window.kcStudyToc(v.pdf.crs,v.P.segs||[],v.P.pages||[]);v.cr=window.kcThemePages(T,v.T.map((t,i)=>({id:i,name:t.name,pages:t.Q.map(q=>segsOf(q)[0]).filter(Boolean).map(s=>s.p)})));}catch(e){console.warn('[v150]',e);}}
function toPage(p,y,smooth){const h=pane('crs'),e=h.querySelector(`.k146-pg[data-p="${p}"]`);if(!e)return;const t=e.offsetTop+(y||0)*e.offsetHeight-(y?h.clientHeight*.3:12);h.scrollTo({top:Math.max(0,t),behavior:smooth&&Math.abs(h.scrollTop-t)<h.clientHeight*3?'smooth':'auto'});}
/* début du thème dans le cours : première page reliée à ses questions (sans les rares liens perdus) */
function crsStart(){const v=V;if(!v||!v.pdf.crs)return;v.el.querySelectorAll('[data-d=crs] .k146-ov').forEach(o=>{if(o.innerHTML)o.innerHTML='';});const t=v.T[v.t];if(!t){toPage(1,0);return;}if(v.cr&&v.cr[v.t]){toPage(v.cr[v.t].a,0);return;}
  const L=t.Q.map(q=>segsOf(q)[0]).filter(Boolean).map(s=>s.p).sort((a,b)=>a-b);if(L.length)toPage(L[Math.floor(L.length*.08)],0);}
function toCourse(q){
  const v=V,S=segsOf(q);v.q=q;
  v.el.querySelectorAll('.k146-q').forEach(b=>b.classList.toggle('on',b.dataset.q===q.id));
  if(!v.pdf.crs)return;
  /* v153 : pas de page pour cette question → on l'affiche clairement, sans laisser le passage de la question d'avant */
  if(!S.length){v.el.querySelectorAll('[data-d=crs] .k146-ov').forEach(o=>{if(o.innerHTML)o.innerHTML='';});notif((q.coursP||[]).length?'La page de cette question n’est pas dans ton cours':'Cette question n’est pas dans ton cours','info');return;}
  const l=v.P.links[q.id],own=l.src==='main'||l.ok;if(!v.idf&&E().pinIndex)v.idf=E().pinIndex({pages:v.P.pages||[],segs:v.P.segs||[]});
  const by=new Map();S.forEach(s=>{let R=s.r||[];if(!own&&v.idf&&E().lineCut)try{const k=E().lineCut(q,s,v.idf);if(k&&k.length)R=R.filter((r,i)=>k.includes(i));}catch(e){}if(!by.has(s.p))by.set(s.p,[]);by.get(s.p).push(...R);});
  v.el.querySelectorAll('[data-d=crs] .k146-ov').forEach(o=>{if(o.innerHTML)o.innerHTML='';});
  by.forEach((R,p)=>{const o=pane('crs').querySelector(`.k146-pg[data-p="${p}"] .k146-ov`);if(o)o.innerHTML=R.map(r=>`<i class="k146-hl go" style="${pos(r)}"></i>`).join('');});
  const tr=v.cr&&v.cr[v.T.findIndex(t=>t.Q.includes(q))],p=(tr&&S.find(s=>s.p>=tr.a&&s.p<=tr.b)||S[0]).p,R=by.get(p)||[];crsOnly(p);toPage(p,R.length?Math.min(...R.map(r=>r[1])):0,true);
}
function onClick(e){
  const v=V;if(!v)return;const q=e.target.closest('[data-q]');
  if(q){const x=v.P.qs.find(y=>y.id===q.dataset.q);if(!x)return;v.q=x;if(v.view==='ann')setView('two');else toCourse(x);return;}
  const t=e.target.closest('[data-t]');if(t){pick(+t.dataset.t);return;}
  const w=e.target.closest('[data-v]');if(w){setView(w.dataset.v);return;}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,d=v.view==='crs'?'crs':'ann';
  if(a==='x')close();
  else if(a==='zi'||a==='zo'){(v.view==='two'?['ann','crs']:[d]).forEach(k=>{v.z[k]=Math.max(.35,Math.min(2.4,+(v.z[k]*(a==='zi'?1.15:1/1.15)).toFixed(3)));fit(k);});}
  else if(a==='nt'){const on=!v.el.classList.contains('night');v.el.classList.toggle('night',on);SS('kp_ann_night',on?'1':'0');}
  else if(a==='ed'){const id=v.id;close();window.kcAnnEditor(id);}
  else if(a==='dl')download(b);
  else if(a==='go'){const c=v.T[v.t]&&v.T[v.t].cid,id=v.id,f=foldOf(id);close();if(c){(0,eval)('curC='+JSON.stringify(c)+';');startCourse();}else if(f){(0,eval)('curF='+JSON.stringify(f.id)+';curSF=null;');startMatiere();}else window.kcAnnTest(id);}
}
/* télécharge le cours, l'annale entière, ou seulement le thème (pages rognées) */
async function download(b){
  const v=V,X=window._k96,t=v.T[v.t];if(!X)return;
  if(v.view==='crs'){X.save(v.P.course,v.P.courseName||v.P.name||'Cours');return;}
  if(!t){X.save(v.P.annale,v.nm);return;}
  b.disabled=true;try{const L=await X.pdfLib(),src=await L.PDFDocument.load(v.P.annale.slice(0),{ignoreEncryption:true,updateMetadata:false}),out=await L.PDFDocument.create(),N=[];for(let p=t.a[0];p<=t.b[0];p++)N.push(p-1);
    (await out.copyPages(src,N)).forEach((pg,i)=>{out.addPage(pg);const y0=i===0?t.a[1]:0,y1=i===N.length-1?t.b[1]:1;if(y0||y1<1){const m=pg.getCropBox();pg.setCropBox(m.x,m.y+m.height*(1-y1),m.width,m.height*(y1-y0));}});
    X.save(await out.save(),v.nm+' - '+t.name);notif('Le thème est téléchargé','ok');}
  catch(e){console.warn('[v146]',e);notif('Téléchargement impossible : '+(e&&e.message||e),'err');}b.disabled=false;
}

/* ── entrées ── */
window.kcAnnEditor=window.kcAnnRead;
window.kcAnnRead=id=>open(id);
/* projet (PDF de l'annale) d'un dossier ou d'un thème ; null si son PDF n'est pas là */
function projOf(f){if(!f||!f.caId)return null;const K=window.kcAnnCourse?window.kcAnnCourse(f):undefined;return K===undefined?f.caId:K?K.id:null;}
window.kcAnnPid=fid=>projOf((G('folders',[])||[]).find(f=>f.id===fid));
window.kcAnnOfCourse=cid=>{const c=(G('courses',[])||[]).find(x=>x.id===cid);return c&&c.caId?projOf((G('folders',[])||[]).find(f=>f.id===c.folderId)):null;};
function pageBtn(){
  const act=D.querySelector('#screen-matiere .kf-actions');if(!act)return;const fid=G('curF',null),id=window.kcAnnPid(fid);let b=$('k146-mat');
  if(!id){if(b)b.remove();return;}
  if(!b){b=D.createElement('button');b.type='button';b.id='k146-mat';b.className='btn btn-g';b.innerHTML='<span class="ms">picture_as_pdf</span>Voir le PDF de l’annale';const f=act.querySelector('.btn');f?f.after(b):act.prepend(b);}
  b.onclick=()=>{const i=window.kcAnnPid(G('curF',null));if(i)open(i);};
}
wrap('renderMatiere',()=>setTimeout(pageBtn,0));
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ahpdf]');if(!b)return;e.preventDefault();e.stopPropagation();const x=b.dataset.ahpdf,id=x.startsWith('ca:')?x.slice(3):window.kcAnnPid(x);if(id)open(id);else notif('Le PDF de cette annale n’est pas dans City Work','err');},true);

/* ═════════ 2. Mode examen ═════════ */
const PEN=.33,on=()=>LS('kp_qpen','0')==='1',QV=()=>window.kcQView;
window.kcExamOn=on;
function setOn(v){
  if(v===on())return;
  if(v&&QV()){SS('kp_qpen_b',QV().get()+'|'+QV().when());SS('kp_qpen','1');if(QV().when()==='now')QV().set('sheet');}
  else{SS('kp_qpen','0');const b=LS('kp_qpen_b','').split('|');if(QV()&&b[1]==='now'){if(QV().when()!=='now')QV().set(b[0]||'one');}}
  paint();
}
function paint(){
  const h=$('k146-mode');if(!h)return;const x=on();
  h.innerHTML=`<div class="mb3-sec">Comment noter ?</div><div class="k146-md">${[[0,'school','Entraînement','Une erreur ne coûte rien'],[1,'balance','Examen','+1 juste · −0,33 faux']].map(m=>`<button type="button" data-x="${m[0]}" aria-pressed="${!!m[0]===x}" class="${!!m[0]===x?'on':''}"><span class="ms">${m[1]}</span><span><b>${m[2]}</b><small>${m[3]}</small></span></button>`).join('')}</div>`;
}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#k146-mode [data-x]');if(b)setOn(b.dataset.x==='1');});
D.addEventListener('kc-qview',paint);
let ARM=false,BK=null;
['launchAllQuestions','launchWithBlocks'].forEach(n=>wrap(n,()=>{ARM=false;},()=>{ARM=on();BK=null;}));
const mark=()=>{const s=G('session',null);if(!s)return;s.pen=PEN;if(D.body.dataset.screen==='quiz'&&typeof renderQ==='function')renderQ();};
wrap('launchS',()=>{if(ARM){BK=window._blocks||null;mark();}else if(BK&&window._blocks===BK)mark();});
wrap('restartS',o=>{const s=G('session',null);if(o&&s&&s!==o&&o.pen!=null&&!o.exam){s.pen=o.pen;if(typeof renderQ==='function')renderQ();}},()=>G('session',null));

/* ═════════ 3. Question → cours ═════════ */
const go=()=>LS('kp_qgo','1')!=='0';window.kcQGo=go;
D.addEventListener('change',e=>{if(e.target&&e.target.id==='k146-go'){SS('kp_qgo',e.target.checked?'1':'0');}});
D.addEventListener('click',async e=>{
  const t=e.target.closest&&e.target.closest('#screen-quiz #qq');if(!t||!go()||D.querySelector('#screen-quiz .kq.k137-lst')||e.target.closest('button,a,img'))return;
  if(String(getSelection?getSelection():'').length>2)return;
  const s=G('session',null),q=s&&s.qs&&s.qs[s.cur];if(!q||!q.courseId||!window.kcStudyHas||!(await window.kcStudyHas(q.courseId)))return;window.kcFindInCourse();
});
const hasTxt=async()=>{const s=G('session',null),q=s&&s.qs&&s.qs[s.cur],e=$('qq');if(!e)return;let h=false;if(go()&&q&&q.courseId&&window.kcStudyHas)try{h=await window.kcStudyHas(q.courseId);}catch(x){}e.classList.toggle('k146-ql',h);{const c=$('qopts');if(c)c.classList.toggle('k220-go',h);}if(h)e.title='Voir dans le cours';else if(e.title==='Voir dans le cours')e.removeAttribute('title');};
wrap('renderQ',()=>{hasTxt();});

/* ═════════ 4. Hors cours ═════════ */
const RXO=/non couvert par le cours|(?:pas dans|hors)(?: du| le)? cours|no cubiert[oa] por el curso|fuera del curso/i;
const isOut=q=>!!q&&(q.nicU?q.nic===1:q.nic===1||!!q.expl&&RXO.test(q.expl)),inOn=()=>LS('kp_qin','1')!=='0';
window.kcIsOut=isOut;window.kcInOn=inOn;window.kcSkipOut=q=>inOn()&&isOut(q)||isTwin(q);
window.kcSetOut=(q,v)=>{if(!q||isOut(q)===!!v)return;const o=(G('questions',[])||[]).find(x=>x.id===q.id)||q;[o,q].forEach(x=>{x.nic=v?1:0;x.nicU=1;});try{saveAll();}catch(e){}};
/* v150 : même question gardée deux fois par l'annale avec deux bonnes réponses (« Cas ambigu : une autre copie marque A »).
   On garde la première (dans ces annales, c'est celle qui est cohérente avec le cours), l'autre ne sort plus ; note après la correction. Rien n'est supprimé. */
const tn=t=>String(t||'').replace(/<[^>]+>/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),RXT=/cette copie marque|r[ée]ponse marqu[ée]e diff[ée]rente/i;
/* v152 : mêmes mots importants, dans n'importe quel ordre (« tiene un niño su caja » = « el niño tiene su caja ») ; chiffres, « no », « falsa », I / II, « vitamina A » gardés */
const TSW=new Set('el la los las lo un una unos unas de del al a en y e o u que se su sus con por para es son ha le les nos si como du des et est sont dans pour une les aux au ce cette the of and to in is are an'.split(' ')),TKEY=new WeakMap();
function tkey(q){const s=String(q.question||''),c=TKEY.get(q);if(c&&c.s===s)return c.k;const w=tn(s).split(' ').filter(x=>x&&!TSW.has(x)).concat((s.match(/[a-zà-ÿ)] [A-Z](?![\wÀ-ÿ])/g)||[]).map(x=>'#'+x.slice(-1)));const k=[...new Set(w)].sort().join(' ');TKEY.set(q,{s,k});return k;}
let TW={n:-1,t:0,a:null,map:new Map(),note:new Map()};
function twins(){
  const A=G('questions',[])||[];if(TW.a===A&&TW.n===A.length&&Date.now()-TW.t<5000)return TW;
  const fo=new Map((G('courses',[])||[]).map(c=>[c.id,c.folderId])),an=new Set((G('folders',[])||[]).filter(f=>f.isAnnale||f.caId).map(f=>f.id)),g=new Map(),map=new Map(),note=new Map();
  A.forEach((q,i)=>{const f=fo.get(q.courseId);if(!an.has(f)||!(q.correct>=0)||(q.answers||[]).length<2)return;const t=tkey(q);if(t.length<12)return;const k=f+'|'+t;if(!g.has(k))g.set(k,[]);g.get(k).push({q,i,o:q.pn||+String(q.ca||'').replace(/\D/g,'')||1e6+i,bad:q.remT||RXT.test(q.expl||'')?1:0});});
  g.forEach(L=>{if(L.length<2)return;L.sort((a,b)=>a.bad-b.bad||a.o-b.o||a.i-b.i);const m=L[0].q,r=tn(m.answers[m.correct]),has=(q,a)=>q.answers.some(y=>tn(y)===a),X=L.slice(1).filter(x=>{const a=tn(x.q.answers[x.q.correct]);return a!==r&&has(m,a)&&has(x.q,r);});   /* contradiction = les deux réponses sont proposées dans les deux copies */
   
    if(!X.length)return;note.set(m.id,X.map(x=>x.q.answers[x.q.correct]));X.forEach(x=>map.set(x.q.id,m));});
  return TW={a:A,n:A.length,t:Date.now(),map,note};
}
const isTwin=q=>!!q&&twins().map.has(q.id);window.kcIsTwin=isTwin;
function noTwin(qs){
  if(!Array.isArray(qs)||!qs.some(isTwin))return qs;const M=twins().map,s=new Set(),o=[];
  qs.forEach(q=>{const m=M.get(q.id)||q;if(m!==q&&typeof isBoycotted==='function'&&isBoycotted(m.id))return;if(!s.has(m.id)){s.add(m.id);o.push(m);}});return o.length?o:qs;
}
(function w(){const f=window.launchS;if(typeof f!=='function'){setTimeout(w,300);return;}const g=function(qs,...a){fixNotes(qs);return f.call(this,noTwin(qs),...a);};Object.keys(f).forEach(k=>{g[k]=f[k];});window.launchS=g;})();
/* v159 : aucune remarque du corrigé (« ⚠ Réponse « d »… ») dans le texte d'une réponse : questions déjà enregistrées nettoyées à l'ouverture, et revérifiées à chaque QCM lancé */
function fixNotes(qs){try{const n=window.kcAnsFix?window.kcAnsFix(qs):0;if(n){TW.n=-1;if(typeof saveAll==='function')saveAll();console.info('[v159] réponses nettoyées :',n);}return n;}catch(e){console.warn('[v159] réponses',e);return 0;}}
(function w(k){const Q=G('questions',null);if(!window.kcAnsFix||!Q||!Q.length){if(k<40)setTimeout(()=>w(k+1),500);return;}fixNotes(Q);})(0);
window.kcTwinNote=function(q){const a=twinTxt(q),r=q&&q.rem?`<span class="ms">info</span><span>Remarque de ton annale : ${esc(q.rem)}</span>`:'';return a&&r?`<span class="k153-n2"><span>${a}</span><span>${r}</span></span>`:a||r;};
/* v153 : remarques écrites dans l'annale → q.rem (texte), q.remT (« cette copie marque… ») ; lues une fois par annale, en arrière-plan (kp_ann_rem) */
async function remRead(P,C){
  let D0={};try{D0=JSON.parse(LS('kp_ann_rem','{}'))||{};}catch(e){}if(D0[P.id]===2||!E().annNotes)return;
  try{const M=await E().annNotes(P);let n=0;(G('questions',[])||[]).forEach(q=>{if(!q.ca||!C.has(q.courseId))return;const m=M.get(q.ca);if(!m)return;if(m.t&&q.rem!==m.t){q.rem=m.t;n++;}
      if(m.a&&q.answers&&m.a.length===q.answers.length){let c=0;const A=q.answers.map((x,i)=>{const s=String(x).replace(/\s+/g,' ').trim(),y=m.a[i];if(y&&y.length>1&&s.length>y.length+8&&s.startsWith(y+' ')){c=1;return y;}return x;});if(c){q.answers=A;n++;}}
      if(m.tw&&!q.remT){q.remT=1;n++;}});
    D0[P.id]=2;SS('kp_ann_rem',JSON.stringify(D0));if(n){TW.n=-1;saveAll();twinPaint();}}catch(e){console.warn('[v153] remarques',e);}
}
function twinTxt(q){
  if(!q)return '';const T=twins(),n=T.note.get(q.id),m=T.map.get(q.id),s=x=>'« <b translate="no">'+esc(String(x||'').replace(/<[^>]+>/g,' ').trim())+'</b> »';
  if(m)return `<span class="ms">content_copy</span><span>Ton annale contient cette question en double, avec deux réponses différentes. L’autre version, ${s(m.answers[m.correct])}, est la plus fiable. Cette copie ne sortira plus.</span>`;
  return n?`<span class="ms">content_copy</span><span>Ton annale contient cette question en double : une autre copie donne ${s(n[0])}. City Work garde seulement cette version.</span>`:'';
};
function twinPaint(){const e=$('qexpl');if(!e)return;let b=$('k150-tw');const s=G('session',null),q=s&&s.qs&&s.qs[s.cur],h=q&&D.querySelector('#qopts .ob:is(.correct,.reveal)')?window.kcTwinNote(q):'';
  if(!h){if(b)b.remove();return;}if(!b){b=D.createElement('div');b.id='k150-tw';b.className='k150-tw';}b.innerHTML=h;e.after(b);}
['renderQ','selAns'].forEach(n=>wrap(n,()=>twinPaint()));
const SEEN=new Map();
async function outRefresh(fids){
  let ch=0,pn=0;
  for(const id of [...new Set(fids)]){const f=(G('folders',[])||[]).find(x=>x.id===id);if(!f||!f.caId||!E()||Date.now()-(SEEN.get(id+f.caId)||0)<3e5)continue;SEEN.set(id+f.caId,Date.now());
    const P=await E().dbGet(window.kcAnnPid(id)||f.caId).catch(()=>null);if(!P||!P.course||!P.qs)continue;
    if(P.annV===4&&E().annOld&&E().annOld(P))try{await E().annGrow(P);}catch(e){console.warn('[annale] fin',e);}   /* v169 : questions après Q999 */
    if(window.kcAnnMore&&window.kcAnnMore(P))ch++;
    const by=new Map(P.qs.map(q=>[q.id,q])),pos=new Map(P.qs.slice().sort((a,b)=>(a.page||0)-(b.page||0)||(a.y||0)-(b.y||0)).map((q,i)=>[q.id,i+1])),pend=new Set(P.pending||[]),C=new Set((G('courses',[])||[]).filter(c=>c.folderId===id).map(c=>c.id));
    (G('questions',[])||[]).forEach(q=>{if(!C.has(q.courseId)||!q.ca)return;const p=by.get(q.ca);if(!p)return;if(q.pn!==pos.get(p.id)){q.pn=pos.get(p.id);pn++;}if(q.nicU)return;const l=(P.links||{})[p.id],has=!!(l&&l.segs&&l.segs.length);
      const o=p.nic?!(has&&(l.src==='main'||l.ok)):!(p.coursP||[]).length&&!has&&!pend.has(p.id);if((q.nic===1)!==o){if(o)q.nic=1;else delete q.nic;ch++;}});
    remRead(P,C);}
  if(ch||pn)try{saveAll();}catch(e){}
  return ch;
}
window.kcOutRefresh=outRefresh;
/* ═════════ 4 bis. Ordre des questions (v147) ═════════
   kp_qord = 'pdf' (thème après thème, comme le PDF ; par défaut) ou 'mix'. q.pn = place de la question dans le PDF de l'annale (outRefresh). */
let ORD='pdf';
window.kcOrder=function(qs){
  const cs=G('courses',[])||[],F=new Map(),C=new Map(),I=new Map((G('questions',[])||[]).map((q,i)=>[q.id,i]));
  cs.forEach((c,i)=>{if(!F.has(c.folderId))F.set(c.folderId,F.size);C.set(c.id,F.get(c.folderId)*1e5+i);});
  const K=new Map((qs||[]).map(q=>[q,[C.has(q.courseId)?C.get(q.courseId):1e12,q.pn>0?q.pn:1e9,I.has(q.id)?I.get(q.id):1e9]]));
  return (qs||[]).slice().sort((a,b)=>{const x=K.get(a),y=K.get(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];});
};
function ordPaint(){
  const h=$('k147-ord');if(!h)return;const one=!!(window.kcOneTheme&&window.kcOneTheme());
  h.innerHTML=`<div class="mb3-sec">Dans quel ordre ?</div><div class="k146-md">${[['pdf','format_list_numbered','Dans l’ordre',one?'Comme dans le PDF':'Thème 1, 2, 3… du PDF'],['mix','shuffle','Mélangées',one?'Tirées au hasard':'Tous les thèmes au hasard']].map(m=>`<button type="button" data-o="${m[0]}" aria-pressed="${ORD===m[0]}" class="${ORD===m[0]?'on':''}"><span class="ms">${m[1]}</span><span><b>${m[2]}</b><small>${m[3]}</small></span></button>`).join('')}</div>`;
}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#k147-ord [data-o]');if(!b)return;ORD=b.dataset.o;SS('kp_qord',ORD);ordPaint();});
const foldsOf=qs=>{const m=new Map((G('courses',[])||[]).map(c=>[c.id,c.folderId]));return [...new Set((qs||[]).map(q=>m.get(q.courseId)).filter(Boolean))];};
/* ligne « Seulement ce qui est dans le cours » + questions enlevées, sous les filtres */
function inRow(){
  const L=$('mb4-l');if(!L)return;let h=$('k146-in');if(!h){h=D.createElement('div');h.id='k146-in';L.appendChild(h);}
  const R=window.kcRawQs?window.kcRawQs():window._blockQs||[],n=R.filter(isOut).length,C=new Set(R.map(q=>q.courseId)),b=(G('questions',[])||[]).filter(q=>C.has(q.courseId)&&isBoycotted(q.id)).length,all=n===R.length;
  h.innerHTML=(n?`<label class="mb3-opt k146-inr"><span class="mb3-oic"><span class="ms">menu_book</span></span><span class="mb3-ot"><b>Seulement ce qui est dans le cours</b><small>${all?'Aucune de ces questions n’est dans ton cours':inOn()?`${pl(n,'question')} hors cours ${n>1?'enlevées':'enlevée'}`:`${pl(n,'question')} hors cours ${n>1?'sont gardées':'est gardée'}`}</small></span><span class="mb2-sw"><input type="checkbox" role="switch" data-kin aria-label="Seulement ce qui est dans le cours"${inOn()&&!all?' checked':''}${all?' disabled':''}><span class="mb2-sw-track"><span class="mb2-sw-knob"></span></span></span></label>`:'')
    +(b?`<button type="button" class="k146-by" data-kby><span class="ms">do_not_disturb_on</span>${pl(b,'question')} que tu as ${b>1?'enlevées':'enlevée'}<u>Voir</u></button>`:'');
}
const again=()=>{if(window.kcThemesAgain)window.kcThemesAgain();};
D.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-kin]')){SS('kp_qin',e.target.checked?'1':'0');if(e.target.closest('#modal-blocks'))again();else if(typeof window.renderAnnales==='function')window.renderAnnales();}});
D.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-kby]'))boyList(new Set((window.kcRawQs?window.kcRawQs():[]).map(q=>q.courseId)));});

/* ═════════ 5. Enlever une question ═════════ */
function toast(t,undo){
  let b=$('k146-un');if(b)b.remove();b=D.createElement('div');b.id='k146-un';b.className='k146-un';b.setAttribute('role','status');b.innerHTML=`<span>${t}</span><button type="button">Annuler</button>`;D.body.appendChild(b);
  const to=setTimeout(()=>b.remove(),9000);b.querySelector('button').onclick=()=>{clearTimeout(to);b.remove();undo();};
}
const exKey=s=>{try{const x=JSON.parse(localStorage.getItem('kp_exam_cur')||'null');if(x&&s.exam){x.k=s.qs.map(q=>q.id).join().slice(0,400);localStorage.setItem('kp_exam_cur',JSON.stringify(x));}}catch(e){}};
const keep=s=>{exKey(s);try{if(s.answers.length)saveResumeSession();}catch(e){}};
function drop(q){
  const s=G('session',null);if(!s||!q||s.isSurvival)return;const i=s.qs.indexOf(q);if(i<0)return;
  if(s.qs.length<2){notif('C’est la dernière question : quitte plutôt le QCM','err');return;}
  const Z=QV()&&QV().S,lst=Z&&Z.on&&Z.ses===s,at=lst?Z.order.indexOf(q):-1,a=i<s.answers.length?s.answers[i]:null,pk=lst?Z.pick[q.id]:null;
  boycottQuestion(q.id);s.qs.splice(i,1);if(i<s.answers.length){s.answers.splice(i,1);if(a&&a.correct)s.correct--;}
  if(s.cur>i)s.cur--;s.cur=Math.max(0,Math.min(s.cur,s.qs.length-1));keep(s);
  if(lst){Z.order.splice(at,1);delete Z.pick[q.id];QV().redo();}else renderQ();
  toast('Question enlevée : elle ne compte plus.',()=>{
    unboycottQuestion(q.id);if(G('session',null)!==s)return;
    if(a){s.qs.splice(s.answers.length,0,q);s.answers.push(a);if(a.correct)s.correct++;if(!lst)s.cur=s.answers.length-1;}else{const k=Math.max(s.answers.length,Math.min(i,s.qs.length));s.qs.splice(k,0,q);if(!lst)s.cur=k;}
    keep(s);const l2=Z&&Z.on&&Z.ses===s;if(l2){Z.order.splice(at<0?Z.order.length:at,0,q);if(pk!=null)Z.pick[q.id]=pk;QV().redo();}else if(D.body.dataset.screen==='quiz')renderQ();});
}
window.kcDropQ=drop;
const oldBoy=window.doBoycott;
window.doBoycott=function(){const s=G('session',null);if(!s)return;if(s.isSurvival)return oldBoy&&oldBoy();const Z=QV()&&QV().S;drop(Z&&Z.on&&Z.ses===s&&Z.focus&&s.qs.includes(Z.focus)?Z.focus:s.qs[s.cur]);};
function boyList(C){
  const L=()=>(G('questions',[])||[]).filter(q=>C.has(q.courseId)&&isBoycotted(q.id)),row=q=>`<div class="k146-br" data-q="${esc(q.id)}"><span translate="no">${esc(q.question)}</span><button type="button" class="btn btn-sm btn-g">Remettre</button></div>`;
  window.kcDlg({icon:'do_not_disturb_on',title:'Questions enlevées',sub:'Elles ne sont plus posées et ne comptent plus',body:`<div class="k146-bl">${L().map(row).join('')}</div>`,foot:'<button class="btn btn-g" data-all>Tout remettre</button><button class="btn btn-p" data-x>Fermer</button>',
    onOpen(bg){bg.addEventListener('click',e=>{const r=e.target.closest('.k146-br button');if(r){unboycottQuestion(r.parentNode.dataset.q);r.parentNode.remove();}else if(e.target.closest('[data-all]')){L().forEach(q=>unboycottQuestion(q.id));bg.querySelector('.k146-bl').innerHTML='';}});},
    onClose(){const m=$('modal-blocks');if(m&&m.classList.contains('open')&&window.kcThemesAgain){const raw=(G('questions',[])||[]).filter(q=>C.has(q.courseId)&&!isBoycotted(q.id));window.kcThemesAgain(raw);}}});
}

/* fenêtre Réviser : 2 colonnes quand il y a des thèmes, résumé en bas */
function modal(){
  const md=D.querySelector('#modal-blocks .mb4');if(!md)return;const th=$('k143-th'),R=window.kcRawQs?window.kcRawQs():[],ann=R.length&&(G('folders',[])||[]).some(f=>(f.isAnnale||f.type==='annales')&&f.id===foldsOf(R)[0]);md.classList.toggle('two',!!(th&&!th.hidden||ann));   /* v224 : une annale a toujours le grand affichage */
  paint();ordPaint();inRow();const g=$('k146-go');if(g)g.checked=go();
}
let RF=0;
wrap('openModal',(_,a)=>{if(a[0]!=='modal-blocks')return;ORD=window._wantShuffle?'mix':LS('kp_qord','pdf')==='mix'?'mix':'pdf';window._wantShuffle=false;ordPaint();});
{const o=window._getFilteredBlockQs;if(typeof o==='function')window._getFilteredBlockQs=function(){const L=o.apply(this,arguments);return ORD==='pdf'?window.kcOrder(L):L;};}
['launchAllQuestions','launchWithBlocks'].forEach(n=>wrap(n,null,()=>{const b=$('blocks-shuffle-toggle');if(b)b.checked=ORD==='mix';}));
wrap('openModal',(_,a)=>{if(a[0]!=='modal-blocks')return;const k=++RF;outRefresh(foldsOf(window.kcRawQs?window.kcRawQs():[])).then(n=>{const m=$('modal-blocks');if(n&&k===RF&&m&&m.classList.contains('open'))again();});});
wrap('_initBlocksModal',()=>{modal();setTimeout(modal,0);});
})();
