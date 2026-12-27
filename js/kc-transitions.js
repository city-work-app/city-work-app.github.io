/* =========================================================
   kc-transitions.js — v214 (27 déc. 2026)
   1. kcBloom(x,y) : des ronds de couleur partent du bouton touché et remplissent l'écran, puis la page s'ouvre (« Mon année en 60 s ») ;
      kcBloomOut(el) : l'inverse à la fermeture.
   2. kcFade(fn) : changement clair / sombre ou couleur en un seul fondu (View Transitions), rien ne change chacun de son côté.
   3. Plein écran (v224) : l'écran s'éteint une fraction de seconde pendant que le navigateur change de taille, puis la page grandit comme une fenêtre
      qui s'ouvre ; en sortant, un simple fondu. On ne touche ni à la touche F ni aux boutons : on accompagne requestFullscreen / exitFullscreen.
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
/* ── 3. plein écran ── */
let V=null,VT=0,SCR=0;
const fsNow=()=>D.fullscreenElement||D.webkitFullscreenElement||null,MEDIA=/^(VIDEO|IFRAME|CANVAS|IMG)$/;
const host=()=>{const f=fsNow();return f&&f!==D.documentElement&&!MEDIA.test(f.tagName)?f:D.body;};
function veil(ms){
  if(V)V.remove();clearTimeout(VT);V=D.createElement('div');V.id='kfs';V.setAttribute('aria-hidden','true');V.innerHTML='<i></i>';host().appendChild(V);
  if(ms)V.firstChild.animate([{opacity:0},{opacity:1}],{duration:ms,easing:'ease-out'});
  VT=setTimeout(()=>lift(true),1400);   /* le navigateur n'a pas répondu : on rend la page */
}
const drop=()=>{clearTimeout(VT);if(V){V.remove();V=null;}};
function lift(up){
  clearTimeout(VT);const v=V;if(!v)return;const h=host();if(v.parentNode!==h)h.appendChild(v);const i=v.firstChild,E='cubic-bezier(.2,.8,.2,1)';
  i.getAnimations().forEach(a=>a.cancel());
  if(up){v.classList.add('up');i.animate([{transform:'scale(.9)',borderRadius:'28px'},{transform:'scale(1)',borderRadius:'0px'}],{duration:460,easing:E,fill:'both'});}
  const a=i.animate([{backgroundColor:'var(--kc-bg)'},{backgroundColor:'transparent'}],{duration:up?360:300,easing:'ease-out',fill:'both'}),z=()=>{if(V===v)V=null;v.remove();};
  setTimeout(z,up?480:310);a.oncancel=z;
}
/* la taille de l'écran ne bouge plus depuis 90 ms (500 ms au plus) */
function still(fn){let t=0;const go=()=>{clearTimeout(t);clearTimeout(m);removeEventListener('resize',on);requestAnimationFrame(fn);},on=()=>{clearTimeout(t);t=setTimeout(go,90);},m=setTimeout(go,500);addEventListener('resize',on);on();}
function wrap(o,k,pre){const f=o&&o[k];if(typeof f!=='function')return;o[k]=function(){
  const go=!calm()&&!D.hidden&&pre(this);if(go)veil(120);let p;try{p=f.apply(this,arguments);}catch(e){if(go)drop();throw e;}
  if(go&&p&&p.catch)p.catch(()=>drop());return p;};}
const EP=Element.prototype,DP=Document.prototype;
['requestFullscreen','webkitRequestFullscreen'].forEach(k=>wrap(EP,k,el=>!fsNow()&&!MEDIA.test(el.tagName)));
['exitFullscreen','webkitExitFullscreen'].forEach(k=>wrap(DP,k,()=>{const f=fsNow();return !!f&&!MEDIA.test(f.tagName);}));
let was=null;
['fullscreenchange','webkitfullscreenchange'].forEach(n=>D.addEventListener(n,()=>{
  const f=fsNow(),o=was;was=f;if(!!f===!!o||calm()||MEDIA.test((f||o).tagName))return;   /* d'un élément à l'autre, ou une vidéo : rien */
  if(!V)veil(0);else if(V.parentNode!==host())host().appendChild(V);   /* sorti avec Échap : pas prévenu avant */
  const v=V;still(()=>{if(V===v)lift(!!f);});
}));
/* « sans message » (kcFsSoft) : seuls les menus se cachent ou reviennent, dans la même image */
new MutationObserver(L=>{
  const b=D.body;if(L.some(m=>m.attributeName==='data-screen'))SCR=Date.now();
  const m=L.find(x=>x.attributeName==='class'),had=m&&/(^|\s)focus-mode(\s|$)/.test(m.oldValue||''),on=b.classList.contains('focus-mode');
  if(!m||had===on||V||calm()||D.hidden||Date.now()-SCR<600||!(W.kcFsSoft&&W.kcFsSoft()))return;
  veil(0);requestAnimationFrame(()=>lift(on));
}).observe(D.body,{attributes:true,attributeOldValue:true,attributeFilter:['class','data-screen']});
})();
