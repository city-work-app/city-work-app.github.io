/* =========================================================
   kc-anim.js — v205 (26 déc. 2026) : animations discrètes qui manquaient (le reste est en CSS : kc-v205.css §10).
   1. Pastille qui glisse vers le choix actif : menu de gauche, onglets des Paramètres, pastilles de l'Aide (SL : conteneur, choix actif).
   2. Chiffres de l'accueil qui montent de l'ancienne valeur à la nouvelle (après un QCM, on voit ses XP monter).
   3. Question suivante / précédente : le texte arrive du bon côté.
   Rien si « animations réduites » (body.kc-calm ou réglage de l'appareil). Jamais de lecture de taille après une écriture dans la même image.
   ========================================================= */
(function(){
'use strict';
const D=document,B=D.body,$=id=>D.getElementById(id);
const calm=()=>B.classList.contains('kc-calm')||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
/* ── 1. pastille glissante ── */
const SL=[['#desktop-left .dl-nav','a.dl-active'],['.k141-l','button.on'],['.k205-sub','button.on'],['.kad-seg','button.on']];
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
  const w=function(id){const x=o.apply(this,arguments);if(id==='home')setTimeout(nums,90);else setTimeout(wire,60);return x;};Object.keys(o).forEach(k=>{try{w[k]=o[k];}catch(e){}});window.showScreen=w;
  const q=function(){const x=r.apply(this,arguments);try{question();}catch(e){}return x;};Object.keys(r).forEach(k=>{try{q[k]=r[k];}catch(e){}});window.renderQ=q;
  wire();setTimeout(nums,500);
}
hook();
})();
