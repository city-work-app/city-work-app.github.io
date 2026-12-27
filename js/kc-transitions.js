/* =========================================================
   kc-transitions.js — v214 (27 déc. 2026)
   1. kcBloom(x,y) : des ronds de couleur partent du bouton touché et remplissent l'écran, puis la page s'ouvre (« Mon année en 60 s ») ;
      kcBloomOut(el) : l'inverse à la fermeture.
   2. kcFade(fn) : changement clair / sombre ou couleur en un seul fondu (View Transitions), rien ne change chacun de son côté.
   Styles : kc-v214.css.
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||(D.body&&D.body.classList.contains('kc-calm'));
let P={x:innerWidth/2,y:innerHeight/2};
D.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('button,a,[role=button]');if(!b||b.closest('#kan'))return;const r=b.getBoundingClientRect();if(r.width)P={x:r.left+r.width/2,y:r.top+r.height/2};},true);
const COL=['#FFD23F','#FF5C8A','#7CF0C4','#2B1FE0'];
/* résolue quand l'écran est rempli ; bloom.end() = les ronds s'effacent sur la page ouverte dessous */
W.kcBloom=function(){
  const old=D.getElementById('kan-in');if(old)old.remove();
  if(calm())return Promise.resolve(()=>{});
  const el=D.createElement('div');el.id='kan-in';el.setAttribute('aria-hidden','true');
  const R=Math.ceil(Math.hypot(Math.max(P.x,innerWidth-P.x),Math.max(P.y,innerHeight-P.y)))+20;
  el.innerHTML=COL.map((c,i)=>`<i style="left:${P.x-R}px;top:${P.y-R}px;width:${2*R}px;height:${2*R}px;background:${c}"></i>`).join('');D.body.appendChild(el);
  const A=[...el.children].map((c,i)=>c.animate([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:620,delay:i*95,easing:'cubic-bezier(.62,.02,.2,1)',fill:'both'}));
  const done=Promise.race([Promise.all(A.map(a=>a.finished)).catch(()=>{}),new Promise(r=>setTimeout(r,1300))]);
  return done.then(()=>()=>{const a=el.animate([{opacity:1},{opacity:0}],{duration:320,easing:'ease',fill:'forwards'});const z=()=>el.remove();a.onfinish=z;setTimeout(z,500);});
};
W.kcBloomOut=function(el){
  if(calm()||!el.animate){el.remove();return;}
  const R=Math.hypot(Math.max(P.x,innerWidth-P.x),Math.max(P.y,innerHeight-P.y));
  const a=el.animate([{clipPath:`circle(${R}px at ${P.x}px ${P.y}px)`,opacity:1},{clipPath:`circle(0px at ${P.x}px ${P.y}px)`,opacity:1}],{duration:460,easing:'cubic-bezier(.5,0,.2,1)',fill:'forwards'});
  const z=()=>el.remove();a.onfinish=z;setTimeout(z,650);
};
let go=false;
W.kcAnnee=async function(id){
  if(go)return;go=true;
  try{const L=W.KNeed?W.KNeed('annee').catch(()=>{}):0,end=await W.kcBloom();await L;await W.kcAnneeGo(id);const k=D.getElementById('kan');if(k&&!calm())k.classList.add('k214-film');end();}
  finally{go=false;}
};

/* ── 2. un seul fondu ── */
let T=null;
W.kcFade=function(fn){
  const H=D.documentElement,run=()=>{H.classList.add('k214-vt');try{fn();}finally{void D.body.offsetWidth;}},off=()=>H.classList.remove('k214-vt');
  if(T){try{T.skipTransition();}catch(e){}T=null;}
  if(calm()||D.hidden||typeof D.startViewTransition!=='function'){run();requestAnimationFrame(()=>requestAnimationFrame(off));return;}
  H.classList.add('k214-vt');
  try{const t=T=D.startViewTransition(run);t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});t.finished.catch(()=>{}).then(()=>{if(T===t){T=null;off();}});setTimeout(()=>{if(T===t||!T)off();},900);}catch(e){run();off();}
};
})();
