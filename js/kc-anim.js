/* =========================================================
   kc-anim.js — v205 (26 déc. 2026) : animations discrètes qui manquaient (le reste est en CSS : kc-v205.css §10).
   1. Pastille qui glisse vers le choix actif : menu de gauche, onglets des Paramètres, pastilles de l'Aide (SL : conteneur, choix actif).
   2. Chiffres de l'accueil qui montent de l'ancienne valeur à la nouvelle (après un QCM, on voit ses XP monter).
   2 bis. v206 : à l'ouverture de l'accueil, « À renforcer » (barre et %), le niveau et les barres d'activité montent depuis zéro (bars).
   3. Question suivante / précédente : le texte arrive du bon côté.
   4. window.kcGlide = défilement doux jusqu'à un endroit (Cours ↔ Annales, liste d'un QCM), fait par la carte graphique depuis la v230.
   Rien si « animations réduites » (body.kc-calm ou réglage de l'appareil). Jamais de lecture de taille après une écriture dans la même image.
   ========================================================= */
(function(){
'use strict';
const D=document,B=D.body,$=id=>D.getElementById(id);
const calm=()=>B.classList.contains('kc-calm')||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
/* ── 4. défilement doux (v229, refait en v230) ──
   kcGlide(S, want, {ms, items, pad}) : pad = place ajoutée au-dessus juste avant (v235) ; S = élément qui défile, want() = position voulue, items = ce qui bouge (par défaut les pages du PDF ou les cartes de la liste).
   v229 changeait scrollTop à chaque image : dès qu'une page du PDF se dessinait en même temps, le trajet sautait.
   v230 : la liste est mise tout de suite à sa place finale, puis les éléments visibles glissent de l'ancienne place à la nouvelle (transform = carte graphique) :
   le mouvement reste régulier même si la page travaille. La molette pendant le trajet s'ajoute au mouvement, rien ne se bloque.
   Très loin : l'arrivée glisse sur une demi-hauteur en apparaissant. Rend une promesse (true = arrivé, false = remplacé par un autre trajet). */
const GL=new WeakMap(),EASE='cubic-bezier(.32,.72,0,1)';
function glStop(S){const g=GL.get(S);if(!g)return 0;let y=0;const e=g.els.find(x=>x.isConnected);if(e){const m=getComputedStyle(e).transform;if(m&&m!=='none')y=new DOMMatrix(m).m42;}GL.delete(S);g.an.forEach(a=>a.cancel());g.ok(false);return y;}
window.kcGlide=function(S,want,o){
  if(D.body.classList.contains('k235-drag'))return Promise.resolve(false);   /* v235 : un cadre est en cours à la souris : la page ne bouge jamais toute seule */
  o=o||{};const y0=glStop(S),to=()=>Math.max(0,Math.min(want(),S.scrollHeight-S.clientHeight)),put=v=>S.scrollTo({top:v,behavior:'instant'}),a=S.scrollTop;
  put(to());const b2=to();if(Math.abs(b2-S.scrollTop)>1)put(b2);
  let d=S.scrollTop-a+y0-(o.pad||0);if(Math.abs(d)<2||calm()||D.hidden||!S.animate)return Promise.resolve(true);
  const H=S.clientHeight,far=Math.abs(d)>H*1.15;if(far)d=Math.sign(d)*H*.5;
  const v=S===D.scrollingElement?{top:0,bottom:innerHeight}:S.getBoundingClientRect(),
    els=[...(o.items||S.querySelectorAll(':scope>.ca-pages>.ca-page,:scope>.k228-l>*'))].filter(e=>{const r=e.getBoundingClientRect();return r.height&&(r.bottom>v.top-20&&r.top<v.bottom+20||r.bottom+d>v.top-20&&r.top+d<v.bottom+20);});
  if(!els.length)return Promise.resolve(true);
  const ms=o.ms||Math.round(Math.min(720,440+Math.abs(d)*.35)),an=els.map(e=>e.animate([{transform:`translate3d(0,${d}px,0)`,...(far?{opacity:0}:{})},{transform:'translate3d(0,0,0)',...(far?{opacity:1}:{})}],{duration:ms,easing:EASE}));
  return new Promise(ok=>{const g={an,els,ok};GL.set(S,g);an[0].finished.then(()=>{if(GL.get(S)===g){GL.delete(S);ok(true);}},()=>{});});
};
/* ── 5. v232 : kcFold(el) = un bloc s'en va, ce qui est dessous remonte en douceur (tout ensemble, sans saut). kcFold(el,true) = il arrive ('pair' = pendant qu'un autre de même taille s'en va : rien ne bouge en dessous).
   La hauteur, les marges et l'espace entre les blocs partent en même temps. Rend une promesse ; el reste dans la page (à enlever ensuite). */
window.kcFold=function(el,open,ms){
  if(!el||!el.isConnected||calm()||D.hidden||!el.animate)return Promise.resolve();
  const c=getComputedStyle(el),h=el.offsetHeight,p=el.parentElement,gap=p?parseFloat(getComputedStyle(p).rowGap)||0:0;if(!h)return Promise.resolve();
  const on={height:h+'px',paddingTop:c.paddingTop,paddingBottom:c.paddingBottom,marginTop:c.marginTop,marginBottom:c.marginBottom,opacity:1,transform:'none'},
    off={height:'0px',paddingTop:'0px',paddingBottom:'0px',marginTop:gap?-gap+'px':'0px',marginBottom:'0px',opacity:0,transform:'scale(.98)'};
  el.style.overflow='hidden';el.style.pointerEvents=open?'':'none';el.style.minHeight='0';el.style.boxSizing='border-box';
  /* il pâlit d'abord un peu, puis la place se referme */
  const a=el.animate(open==='pair'?[off,{...off,offset:.3},on]:open?[off,{...on,offset:1}]:[on,{...on,opacity:0,transform:'scale(.98)',offset:.3},off],{duration:ms||(open===true?360:460),easing:open===true?EASE:'cubic-bezier(.4,0,.15,1)',fill:open?'none':'forwards'});
  return a.finished.then(()=>{if(open)['overflow','pointerEvents','minHeight','boxSizing'].forEach(k=>el.style[k]='');},()=>{});
};
/* ── 1. pastille glissante ── */
const SL=[['#desktop-left .dl-nav','a.dl-active'],['.k141-l','button.on'],['.kad-seg','button.on']];
const seen=new WeakSet();
function place(box,sel,pill){
  const a=[...box.querySelectorAll(sel)].find(x=>x.offsetParent);
  if(!a){pill.style.opacity='0';pill._on=0;return;}
  const x=a.offsetLeft,y=a.offsetTop,w=a.offsetWidth,h=a.offsetHeight,rd=getComputedStyle(a).borderTopLeftRadius,k=[x,y,w,h].join();if(pill._k===k&&pill._on)return;
  const jump=!pill._on||calm();pill._k=k;pill._on=1;
  if(jump)pill.style.transition='none';
  pill.style.opacity='1';pill.style.borderRadius=rd;pill.style.width=w+'px';pill.style.height=h+'px';pill.style.transform=`translate(${x}px,${y}px)`;
  if(jump)requestAnimationFrame(()=>requestAnimationFrame(()=>{pill.style.transition='';}));
}
function slide(box,sel){
  if(seen.has(box))return;seen.add(box);
  const p=D.createElement('span');p.className='k205-pill';p.setAttribute('aria-hidden','true');box.prepend(p);box.classList.add('k205-sl');
  let r=0;const go=()=>{if(!r)r=requestAnimationFrame(()=>{r=0;if(!p.isConnected){if(!box.isConnected)return;box.prepend(p);}place(box,sel,p);});};
  new MutationObserver(m=>{if(m.some(x=>x.target!==p))go();}).observe(box,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
  if(window.ResizeObserver)new ResizeObserver(go).observe(box);
  go();
}
const wire=()=>SL.forEach(([b,s])=>D.querySelectorAll(b).forEach(x=>slide(x,s)));
/* ── 2. chiffres ── */
const NUM=['kh-goal-done','kh-goal-xp','kh-chip-xp','kh-level','kh-best','kh-xp-into'],LAST={};
const val=t=>/^\d{1,3}(?:[\s\u202f\u00a0]?\d{3})*$/.test(t)?+t.replace(/\D/g,''):null;
function count(el,from,to,end){
  const t0=performance.now(),d=Math.min(900,420+Math.abs(to-from)*4);let last=end;
  const f=now=>{if(el.textContent!==last)return;   /* l'accueil vient de changer ce chiffre : on laisse */
    const p=Math.min(1,(now-t0)/d),v=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));last=p<1?v.toLocaleString('fr-FR'):end;el.textContent=last;if(p<1)requestAnimationFrame(f);};
  requestAnimationFrame(f);
}
function nums(){
  if(B.dataset.screen!=='home'||D.hidden)return;
  NUM.forEach(id=>{const el=$(id);if(!el||!el.offsetParent)return;const t=el.textContent.trim(),v=val(t);if(v==null)return;
    const was=LAST[id];LAST[id]=v;if(v>(was||0)&&!calm())count(el,was||0,v,el.textContent);});
}
/* ── 2 bis. barres et pourcentages de l'accueil ── */
/* BT = l'accueil vient de s'ouvrir. L'accueil se redessine un peu après (home-cobalt.js, render) : il rappelle kcHomeBars à la fin, la montée part de là, une seule fois. */
let BT=0;
function arm(){BT=performance.now();setTimeout(bars,420);}
function bars(){
  const h=$('screen-home');if(!BT||!h||B.dataset.screen!=='home')return;
  const now=performance.now(),late=now-BT>2500;BT=0;if(late||D.hidden||calm())return;
  const E='cubic-bezier(.2,.75,.2,1)';
  h.querySelectorAll('.kh-subject').forEach((r,i)=>{
    const b=r.querySelector('.kh-bar>span'),t=r.querySelector('.kh-subject-pct'),d=140+i*110;
    if(!b||!b.animate)return;
    const an=b.animate([{width:'0%'},{width:getComputedStyle(b).getPropertyValue('--v')||'100%'}],{duration:950,delay:d,easing:E,fill:'backwards'});
    /* le chiffre suit la barre (même avancement) */
    const v=t?parseInt(t.textContent,10):NaN;if(!(v>0))return;
    const end=t.textContent;let last=t.textContent='0 %';
    const f=()=>{if(t.textContent!==last)return;const c=an.effect.getComputedTiming(),p=an.playState==='finished'?1:c.progress||0;last=p<1?Math.round(v*p)+' %':end;t.textContent=last;if(p<1)requestAnimationFrame(f);};requestAnimationFrame(f);
    setTimeout(()=>{if(t.textContent===last)t.textContent=end;},d+1800);   /* onglet caché : le vrai chiffre reste */
  });
  h.querySelectorAll('.kh-act-bar:not(.zero)').forEach((b,i,A)=>{if(b.animate)b.animate([{transform:'scaleY(0)',transformOrigin:'bottom'},{transform:'none',transformOrigin:'bottom'}],{duration:620,delay:120+i/A.length*380,easing:E,fill:'backwards'});});
}
window.kcHomeBars=bars;
/* ── 3. question suivante ── */
let CUR=-1,SES=null;
function question(){
  const s=(()=>{try{return (0,eval)('session');}catch(e){return null;}})();if(!s)return;
  const n=s.cur,ses=s.qs;if(ses===SES&&n===CUR)return;const back=ses===SES&&n<CUR,first=ses!==SES;CUR=n;SES=ses;
  if(first||calm()||D.hidden)return;
  const x=back?-14:14,o={duration:240,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'};
  const q=$('qq'),a=$('qopts');if(!q||!q.animate||!q.offsetParent)return;
  q.animate([{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],o);
  if(a)[...a.children].slice(0,8).forEach((el,i)=>el.animate([{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],{...o,delay:30+i*26}));
}
function hook(){
  const o=window.showScreen,r=window.renderQ;if(typeof o!=='function'||typeof r!=='function'){setTimeout(hook,250);return;}
  const w=function(id){const x=o.apply(this,arguments);if(id==='home'){arm();setTimeout(nums,90);}else setTimeout(wire,60);return x;};Object.keys(o).forEach(k=>{try{w[k]=o[k];}catch(e){}});window.showScreen=w;
  const q=function(){const x=r.apply(this,arguments);try{question();}catch(e){}return x;};Object.keys(r).forEach(k=>{try{q[k]=r[k];}catch(e){}});window.renderQ=q;
  wire();setTimeout(nums,500);arm();
}
hook();
})();
