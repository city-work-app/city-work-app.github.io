/* =========================================================
   kc-transitions.js — v214 (27 déc. 2026)
   1. kcBloom(x,y) : des ronds de couleur partent du bouton touché et remplissent l'écran, puis la page s'ouvre (« Mon année en 60 s ») ;
      kcBloomOut(el) : l'inverse à la fermeture.
   2. kcFade(fn) : changement clair / sombre ou couleur en un seul fondu (View Transitions), rien ne change chacun de son côté.
   3. Plein écran (v231) : la page grandit, puis la fenêtre ; aucun voile, rien de noir.
   Styles : `▌ v231 : plein écran` dans finitions.css.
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
/* ── 3. plein écran (v231) ──
   Plus aucun voile, plus rien de noir. Entrer : la page grandit d'abord dans la fenêtre pendant que les menus s'effacent (une seule image animée par la carte graphique, View Transitions),
   puis la fenêtre grandit à son tour sur l'écran (animation de l'ordinateur) : un seul mouvement, dans le même sens. Sortir : l'inverse.
   La demande de plein écran attend la fin du premier mouvement (≈ 0,26 s : un changement de taille au milieu le couperait net) ; le navigateur accepte ce délai après un clic.
   Pendant que la fenêtre change de taille, rien d'autre ne s'anime (html.k231-fs) : la page suit sans à-coups. */
const EASE='cubic-bezier(.32,.72,0,1)',H=D.documentElement;
const fsNow=()=>D.fullscreenElement||D.webkitFullscreenElement||null,MEDIA=/^(VIDEO|IFRAME|CANVAS|IMG)$/;
let GR=null,FT=0,TG=0;
/* la page grandit (up) ou rétrécit, en même temps que fn change la mise en page */
function grow(fn,up){
  if(T){try{T.skipTransition();}catch(e){}T=null;}
  if(calm()||D.hidden||typeof D.startViewTransition!=='function'){fn();return Promise.resolve();}
  const c=up?'k231-gr':'k231-sh',off=()=>H.classList.remove('k214-vt',c);H.classList.add('k214-vt',c);
  let t;try{t=T=D.startViewTransition(()=>{fn();void D.body.offsetWidth;});}catch(e){off();fn();return Promise.resolve();}
  t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>{});
  const end=Promise.race([t.finished.catch(()=>{}),new Promise(r=>setTimeout(r,900))]).then(()=>{if(T===t)T=null;off();if(GR===end)GR=null;});return GR=end;
}
/* la fenêtre change de taille : tout le reste est immobile jusqu'à ce qu'elle ne bouge plus (120 ms sans changement, 1,2 s au plus) */
function hold(then){
  clearTimeout(FT);H.classList.add('k231-fs');let t=0;const m=setTimeout(()=>go(),1200),on=()=>{clearTimeout(t);t=setTimeout(go,120);},go=()=>{clearTimeout(t);clearTimeout(m);removeEventListener('resize',on);requestAnimationFrame(()=>requestAnimationFrame(()=>{H.classList.remove('k231-fs');if(then)then();}));};
  FT=t;addEventListener('resize',on);on();
}
const EP=Element.prototype;
['requestFullscreen','webkitRequestFullscreen'].forEach(k=>{const f=EP[k];if(typeof f!=='function')return;EP[k]=function(){
  const a=arguments,el=this;if(MEDIA.test(el.tagName)||fsNow()||!GR)return f.apply(el,a);
  return new Promise((ok,ko)=>{GR.then(()=>{try{const p=f.apply(el,a);p&&p.then?p.then(ok,ko):ok();}catch(e){ko(e);}});});};});
let was=null;
const leave=()=>{if(fsNow()||!D.body.classList.contains('focus-mode')||W.kcFsSoft&&W.kcFsSoft())return;grow(()=>{D.body.classList.remove('focus-mode');if(typeof W._fmPaint==='function')W._fmPaint();},false);};
['fullscreenchange','webkitfullscreenchange'].forEach(n=>D.addEventListener(n,()=>{
  const f=fsNow(),o=was;was=f;if(!!f===!!o||MEDIA.test((f||o).tagName))return;   /* d'un élément à l'autre, ou une vidéo : rien */
  hold(f?null:leave);   /* sorti (bouton ou Échap) : les menus reviennent quand la fenêtre a fini de rétrécir */
}));
/* content.js : c'est ici que les menus reviennent, plus de minuterie de 0,35 s */
W.kcFsBack=leave;
/* touche F et bouton du QCM */
const tf=W.toggleFocusMode;
if(typeof tf==='function')W.toggleFocusMode=function(e){
  if(D.hidden)return tf.call(this,e);if(Date.now()-TG<320)return;TG=Date.now();
  const on=D.body.classList.contains('focus-mode');
  if(on&&fsNow()&&(e||!calm())){const x=D.exitFullscreen||D.webkitExitFullscreen;try{const p=x.call(D);if(p&&p.catch)p.catch(()=>{});}catch(err){tf.call(this,e);}return;}
  grow(()=>tf.call(this,e),!on);
};
})();
