/* =========================================================
   kc-transitions.js — v214 (27 déc. 2026)
   1. kcBloom(x,y) : des ronds de couleur partent du bouton touché et remplissent l'écran, puis la page s'ouvre (« Mon année en 60 s ») ;
      kcBloomOut(el) : l'inverse à la fermeture.
   2. kcFade(fn) : changement clair / sombre ou couleur en un seul fondu (View Transitions), rien ne change chacun de son côté.
   3. Plein écran (v225) : un voile s'installe, tout change dessous, puis il s'efface lentement. On accompagne requestFullscreen / exitFullscreen et toggleFocusMode.
   Styles : kc-v214.css, `▌ plein écran` dans finitions.css.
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
/* ── 3. plein écran (v225) ──
   Un seul geste, tout en douceur : la page s'éteint (130 ms), TOUT change pendant ce temps (menus cachés, taille du navigateur, mise en page), puis elle se rallume lentement.
   Rien ne grandit et rien ne se déplace : seule la transparence d'un voile bouge, c'est la carte graphique qui le fait → fluide même quand la page est lourde (PDF, QCM long).
   Avant (v224) : les menus disparaissaient avant le voile, la page « grandissait » sur une ombre géante, et les menus revenaient 0,35 s après la fin → saccadé. */
let V=null,VT=0,VA=null,CUT=null,TG=0;
const IN=130,OUT=460,EASE='cubic-bezier(.33,0,.2,1)';
const fsNow=()=>D.fullscreenElement||D.webkitFullscreenElement||null,MEDIA=/^(VIDEO|IFRAME|CANVAS|IMG)$/;
const host=()=>{const f=fsNow();return f&&f!==D.documentElement&&!MEDIA.test(f.tagName)?f:D.body;};
const alpha=()=>V?+getComputedStyle(V).opacity:0;
function veil(ms){
  if(CUT){CUT();CUT=null;}
  const from=alpha();if(!V){V=D.createElement('div');V.id='kfs';V.setAttribute('aria-hidden','true');host().appendChild(V);}
  if(VA)VA.cancel();VA=V.animate([{opacity:from},{opacity:1}],{duration:Math.max(1,ms*(1-from)),easing:'ease-out',fill:'both'});
  clearTimeout(VT);VT=setTimeout(lift,1800);   /* le navigateur n'a pas répondu : on rend la page */
}
function lift(){
  clearTimeout(VT);const v=V;if(!v)return;const h=host(),from=alpha();if(v.parentNode!==h)h.appendChild(v);
  if(VA)VA.cancel();const a=VA=v.animate([{opacity:from},{opacity:0}],{duration:OUT,easing:EASE,fill:'both'}),z=()=>{if(V===v&&VA===a){V=null;VA=null;v.remove();}};a.onfinish=z;VT=setTimeout(z,OUT+400);
}
/* la taille de l'écran ne bouge plus depuis 120 ms (900 ms au plus) et la nouvelle mise en page est dessinée */
function still(fn){
  if(CUT)CUT();let t=0,m=0,dead=false;const off=()=>{clearTimeout(t);clearTimeout(m);removeEventListener('resize',on);},go=()=>{off();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!dead){CUT=null;fn();}}));},on=()=>{clearTimeout(t);t=setTimeout(go,120);};
  m=setTimeout(go,900);addEventListener('resize',on);on();CUT=()=>{dead=true;off();};
}
function wrap(o,k,pre){const f=o&&o[k];if(typeof f!=='function')return;o[k]=function(){
  const go=!calm()&&!D.hidden&&pre(this);if(go)veil(IN);let p;try{p=f.apply(this,arguments);}catch(e){if(go)lift();throw e;}
  if(go&&p&&p.catch)p.catch(()=>lift());return p;};}
const EP=Element.prototype,DP=Document.prototype;
['requestFullscreen','webkitRequestFullscreen'].forEach(k=>wrap(EP,k,el=>!fsNow()&&!MEDIA.test(el.tagName)));
['exitFullscreen','webkitExitFullscreen'].forEach(k=>wrap(DP,k,()=>{const f=fsNow();return !!f&&!MEDIA.test(f.tagName);}));
let was=null;
['fullscreenchange','webkitfullscreenchange'].forEach(n=>D.addEventListener(n,()=>{
  const f=fsNow(),o=was;was=f;if(!!f===!!o||calm()||MEDIA.test((f||o).tagName))return;   /* d'un élément à l'autre, ou une vidéo : rien */
  veil(V?IN:60);if(V.parentNode!==host())host().appendChild(V);   /* sorti avec Échap : pas prévenu avant */
  still(()=>{
    /* sorti avec Échap pendant un QCM : les menus reviennent sous le voile (sinon toggleFocusMode les remet 0,35 s plus tard, à la vue de tous) */
    if(!fsNow()&&D.body.classList.contains('focus-mode')&&!(W.kcFsSoft&&W.kcFsSoft())){D.body.classList.remove('focus-mode');if(typeof W._fmPaint==='function')W._fmPaint();requestAnimationFrame(()=>requestAnimationFrame(lift));}
    else lift();
  });
}));
/* touche F et bouton du QCM : « sans message » = les menus partent en un seul fondu ; vrai plein écran = le voile d'abord, le reste dessous */
const tf=W.toggleFocusMode;
if(typeof tf==='function')W.toggleFocusMode=function(e){
  if(calm()||D.hidden)return tf.call(this,e);if(Date.now()-TG<IN+40)return;TG=Date.now();
  const on=D.body.classList.contains('focus-mode');
  if(!fsNow()&&(on||W.kcFsSoft&&W.kcFsSoft())){W.kcFade(()=>tf.call(this,e));return;}
  if(fsNow()&&!on){W.kcFade(()=>tf.call(this,e));return;}
  veil(IN);setTimeout(()=>{tf.call(this,e);setTimeout(()=>{if(V&&!!fsNow()===on&&!CUT)lift();},700);},IN);
};
})();
