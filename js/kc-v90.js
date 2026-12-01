/* ═══════════════════════════════════════════════════════════════════════════
   kc-v90.js — « retours du 1er décembre, 2e série » (v90, 1er déc. 2026)
   Thèmes du PDF : le lecteur repère les « TEMA 1 », « Tema 2 », « Thème 3 », « Chapitre 4 »… (ou le sommaire
   intégré au PDF, ou la page « Índice / Sommaire ») et affiche des petits boutons pour y aller directement.
   - Lecteur du cours à côté du quiz (#kst, kc-study.js) : barre .k90-toc sous la recherche.
   - Cours ↔ Annales (cours-annales.js, window._caView) : boutons dans l'en-tête « Cours » du document.
   Le bouton du thème où l'on se trouve s'allume pendant qu'on fait défiler. « Sommaire » = liste complète
   (thèmes + parties trouvées dans l'index de chaque thème, avec la page).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();

/* ───────── Détection ───────── */
const KW='tema|th[eè]me|chapitre|chap\\.?|cap[ií]tulo|unidad|unit[eé]?|bloque|bloc|m[oó]dulo|module|partie|parte|lecci[oó]n|le[cç]on|chapter|topic|secci[oó]n|section|s[eé]ance|cours';
const RX=new RegExp('^\\s*('+KW+')\\s*(?:n[°ºo]\\.?\\s*)?[:.\\-–—]?\\s*(\\d{1,2}|[IVXL]{1,5})(?![\\w])\\s*[:.\\-–—)]?\\s*(.{0,90})$','i');
const RX_IDX=/^(i[nń]dice|indice|sommaire|plan( du cours)?|contenidos?|table des mati|index|contents|temario|[íi]ndice de contenidos)/i;
const ROM={I:1,V:5,X:10,L:50};
const toNum=s=>/^\d+$/.test(s)?+s:[...s.toUpperCase()].reduce((a,c,i,arr)=>{const v=ROM[c]||0,n=ROM[arr[i+1]]||0;return a+(v<n?-v:v);},0);
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1).toLowerCase():s;

function detect(segs,pages,numPages){
  segs=segs||[];pages=pages||[];
  const byP={};segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});
  /* 1. « TEMA n » : 1re page où apparaît chaque numéro (en début de ligne / de titre) */
  const found={};   /* mot-clé → [{n,p,label,title}] */
  for(let p=1;p<=numPages;p++){
    const cand=[(pages[p-1]&&pages[p-1].title)||''].concat((byP[p]||[]).slice(0,8).map(s=>s.t));
    for(const t of cand){
      const m=RX.exec(String(t||'').trim());if(!m)continue;
      const kw=norm(m[1]).replace(/\s.*/,'').replace(/s$/,''),n=toNum(m[2]);if(!n||n>60)continue;
      const L=found[kw]||(found[kw]=[]);if(L.some(x=>x.n===n))continue;
      let title=(m[3]||'').replace(/^[\s:.\-–—]+/,'').trim();
      if(!title||title.length<3){const o=(byP[p]||[]).find(s=>s.t&&s.t!==t&&!RX.test(s.t)&&s.t.length>=4&&s.t.length<=90&&/[a-zà-ÿ]{3}/i.test(s.t));title=o?o.t:'';}
      L.push({n,p,label:cap(m[1].replace(/\.$/,''))+' '+n,title:title.slice(0,80)});break;
    }
  }
  let themes=[];
  Object.values(found).forEach(L=>{if(L.length>themes.length)themes=L;});
  themes=themes.filter((x,i,a)=>!i||x.p>a[i-1].p).sort((a,b)=>a.p-b.p);
  if(themes.length<2)themes=[];
  /* 2. parties : la page « Índice / Sommaire » de chaque thème → la page où chaque titre réapparaît */
  const ranges=themes.length?themes.map((t,i)=>[t.p,(themes[i+1]?themes[i+1].p:numPages+1)-1]):[[1,numPages]];
  ranges.forEach((r,i)=>{
    const secs=[];
    for(let p=r[0];p<=Math.min(r[1],r[0]+6);p++){
      const ss=byP[p]||[],pt=(pages[p-1]&&pages[p-1].title)||'';
      const head=ss.findIndex(s=>RX_IDX.test(String(s.t||'').trim()));
      if(head<0&&!RX_IDX.test(pt.trim()))continue;
      const entries=ss.slice(head+1).map(s=>String(s.t||'').trim()).filter(t=>t.length>=4&&t.length<=90&&!RX_IDX.test(t)).slice(0,24);
      entries.forEach(e=>{
        const ne=norm(e).replace(/^\d+\s*/,'');if(ne.length<4)return;
        for(let q=p+1;q<=r[1];q++){
          const tt=[(pages[q-1]&&pages[q-1].title)||''].concat((byP[q]||[]).slice(0,3).map(s=>s.t)).map(norm);
          if(tt.some(x=>x&&(x===ne||x.startsWith(ne)||(ne.length>12&&x.includes(ne))))){if(!secs.some(s=>s.p===q))secs.push({p:q,label:e.replace(/^\d+[\s.)-]*/,'')});break;}
        }
      });
      break;
    }
    secs.sort((a,b)=>a.p-b.p);
    if(themes.length)themes[i].secs=secs;else if(secs.length>=2)themes=secs.map(s=>({p:s.p,label:s.label,title:'',secs:[],flat:true}));
  });
  return themes;
}
/* sommaire intégré au PDF (signets) */
async function outline(pdf){
  try{
    const o=await pdf.getOutline();if(!o||o.length<2)return null;
    const pageOf=async it=>{try{let d=it.dest;if(typeof d==='string')d=await pdf.getDestination(d);if(!Array.isArray(d)||!d[0])return null;return (await pdf.getPageIndex(d[0]))+1;}catch(e){return null;}};
    const out=[];
    for(const it of o.slice(0,40)){const p=await pageOf(it);if(!p)continue;const secs=[];for(const c of (it.items||[]).slice(0,30)){const q=await pageOf(c);if(q)secs.push({p:q,label:String(c.title||'').trim().slice(0,80)});}
      out.push({p,label:String(it.title||'').trim().slice(0,60),title:'',secs});}
    return out.length>=2?out.sort((a,b)=>a.p-b.p):null;
  }catch(e){return null;}
}

/* ───────── Interface (commune) ───────── */
function chipLabel(t){
  if(t.flat||!/^\S+ \d+$/.test(t.label))return t.label.length>26?t.label.slice(0,25)+'…':t.label;
  return t.label;
}
function barHTML(T){
  return `<button type="button" class="k90-tocb k90-toc-all" data-k90="all" title="Sommaire du cours"><span class="ms">toc</span>Sommaire</button>`
    +T.map((t,i)=>`<button type="button" class="k90-tocb" data-k90="go" data-p="${t.p}" data-i="${i}" title="${esc(t.label+(t.title?' — '+t.title:'')+' (p. '+t.p+')')}">${esc(chipLabel(t))}</button>`).join('');
}
function listOpen(btn,T,go,curP){
  const old=D.querySelector('.k90-tocl');if(old){old.remove();return;}
  const o=D.createElement('div');o.className='k90-tocl';
  const cur=curIdx(T,curP);
  o.innerHTML=`<div class="k90-tocl-h"><span class="ms">toc</span>Sommaire<small>${T.length} ${T[0]&&T[0].flat?'parties':'thèmes'}</small></div>`+T.map((t,i)=>`
    <button type="button" class="k90-tl${i===cur?' on':''}" data-p="${t.p}"><b>${esc(t.label)}</b>${t.title?`<span>${esc(t.title)}</span>`:''}<em>p. ${t.p}</em></button>
    ${(t.secs||[]).map(s=>`<button type="button" class="k90-tl sub" data-p="${s.p}"><span>${esc(s.label)}</span><em>p. ${s.p}</em></button>`).join('')}`).join('');
  D.body.appendChild(o);
  const r=btn.getBoundingClientRect();
  o.style.top=Math.round(Math.min(r.bottom+6,innerHeight-o.offsetHeight-10))+'px';
  o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.left)))+'px';
  o.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;o.remove();go(+b.dataset.p);});
  setTimeout(()=>D.addEventListener('pointerdown',function out(ev){if(!o.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('.k90-toc-all'))){o.remove();D.removeEventListener('pointerdown',out,true);}},true),0);
}
function curIdx(T,p){let k=-1;T.forEach((t,i)=>{if(t.p<=p)k=i;});return k;}
function mark(bar,T,p){
  const k=curIdx(T,p);
  bar.querySelectorAll('[data-k90="go"]').forEach(b=>{const on=+b.dataset.i===k;if(b.classList.contains('on')!==on){b.classList.toggle('on',on);if(on){const sc=bar,br=sc.getBoundingClientRect(),r=b.getBoundingClientRect();if(r.left<br.left+40||r.right>br.right-10)sc.scrollTo({left:sc.scrollLeft+r.left-br.left-60,behavior:'smooth'});}}});
}
D.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=D.querySelector('.k90-tocl');if(o){o.remove();e.stopPropagation();}}},true);

/* ───────── 1. Lecteur à côté du quiz (#kst) ───────── */
const ST=()=>window._kstDebug&&window._kstDebug.ST;
const KS={cid:null,pdf:null,T:[]};
async function kstBuild(){
  const S=ST(),p=$('kst');if(!S||!p)return;
  if(!S.pdf||!S.rec||!S.rec.segs){kstBar(null);return;}
  if(KS.pdf===S.pdf&&KS.cid===S.cid){kstBar(KS.T);return;}
  KS.pdf=S.pdf;KS.cid=S.cid;KS.T=[];
  const pdf=S.pdf;
  let T=detect(S.rec.segs,S.rec.pages,pdf.numPages);
  if(T.length<2){const o=await outline(pdf);if(o&&ST().pdf===pdf)T=o;}
  if(ST().pdf!==pdf)return;
  KS.T=T;kstBar(T);
}
function kstBar(T){
  const p=$('kst');if(!p)return;let bar=p.querySelector('.k90-toc');
  if(!T||T.length<2){if(bar)bar.remove();return;}
  if(!bar){bar=D.createElement('div');bar.className='k90-toc';const after=p.querySelector('.kst-bar');(after||p.querySelector('.kst-h')).after(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-k90]');if(!b)return;e.stopPropagation();
      if(b.dataset.k90==='all')listOpen(b,KS.T,n=>window.kcStudyGoPage&&window.kcStudyGoPage(n),kstCur());
      else window.kcStudyGoPage&&window.kcStudyGoPage(+b.dataset.p);});}
  const sig=T.map(t=>t.p+t.label).join('|');
  if(bar.dataset.sig!==sig){bar.innerHTML=barHTML(T);bar.dataset.sig=sig;}
  mark(bar,T,kstCur());
}
function kstCur(){const sc=$('kst-sc'),S=ST();if(!sc||!S||!S.pages||!S.pages.length)return 1;const y=sc.getBoundingClientRect().top+sc.clientHeight/3;const pg=S.pages.find(x=>x.getBoundingClientRect().bottom>y);return pg?+pg.dataset.p:1;}
let kT=null;
new MutationObserver(ms=>{
  if(!ms.some(m=>m.target.id==='kst-pages'||(m.target.closest&&m.target.closest('#kst')&&m.addedNodes.length&&[...m.addedNodes].some(n=>n.id==='kst-pages'||n.classList&&n.classList.contains('kst-pg')))))return;
  clearTimeout(kT);kT=setTimeout(kstBuild,120);
}).observe(D.body,{subtree:true,childList:true});
D.addEventListener('scroll',e=>{
  if(e.target&&e.target.id==='kst-sc'){const bar=D.querySelector('#kst .k90-toc');if(bar&&KS.T.length)mark(bar,KS.T,kstCur());}
  else if(e.target&&e.target.id==='ca-scroll-course'){const bar=D.querySelector('#ca-scroll-course .k90-toc');if(bar&&CA.T.length)mark(bar,CA.T,caCur());}
},true);

/* ───────── 2. Cours ↔ Annales (document « Cours ») ───────── */
const CA={P:null,T:[]};
async function caBuild(){
  const V=window._caView&&window._caView();const scr=$('ca-scroll-course');
  if(!V||!V.P||!scr)return;
  const head=scr.querySelector('.ca-dh');if(!head)return;
  if(CA.P!==V.P){
    CA.P=V.P;CA.T=[];
    let T=detect(V.P.segs,V.P.pages,(V.P.pages||[]).length);
    if(T.length<2&&V.pdf&&V.pdf.course){const o=await outline(V.pdf.course);if(o)T=o;}
    CA.T=T;
  }
  let bar=head.querySelector('.k90-toc');
  if(CA.T.length<2){if(bar)bar.remove();head.classList.remove('k90-has');return;}
  if(!bar){bar=D.createElement('div');bar.className='k90-toc k90-toc-ca';head.appendChild(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-k90]');if(!b)return;e.stopPropagation();
      if(b.dataset.k90==='all')listOpen(b,CA.T,caGo,caCur());else caGo(+b.dataset.p);});}
  head.classList.add('k90-has');
  const sig=CA.T.map(t=>t.p+t.label).join('|');
  if(bar.dataset.sig!==sig){bar.innerHTML=barHTML(CA.T);bar.dataset.sig=sig;}
  mark(bar,CA.T,caCur());
}
function caGo(n){
  const scr=$('ca-scroll-course'),pg=scr&&scr.querySelector(`.ca-page[data-p="${n}"]`);if(!pg)return;
  const head=scr.querySelector('.ca-dh'),hh=head&&getComputedStyle(head).display!=='none'?head.offsetHeight:0;
  const top=pg.getBoundingClientRect().top-scr.getBoundingClientRect().top+scr.scrollTop-hh-8;
  scr.scrollTo({top:Math.max(0,top),behavior:'smooth'});
}
function caCur(){const scr=$('ca-scroll-course');if(!scr)return 1;const sr=scr.getBoundingClientRect(),y=sr.top+scr.clientHeight/3;let p=1;
  for(const pg of scr.querySelectorAll('.ca-page')){const r=pg.getBoundingClientRect();if(r.bottom>y){p=+pg.dataset.p;break;}}return p;}
let cT=null;
new MutationObserver(ms=>{
  if(!ms.some(m=>m.target.id==='ca-pages-course'||[...m.addedNodes].some(n=>n.id==='ca-viewer')))return;
  clearTimeout(cT);cT=setTimeout(caBuild,150);
}).observe(D.body,{subtree:true,childList:true});

window.kcTocDetect=detect;   /* pour les tests */
})();
