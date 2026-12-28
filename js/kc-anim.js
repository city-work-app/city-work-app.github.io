/* =========================================================
   kc-anim.js — v205 (26 déc. 2026) : animations discrètes qui manquaient (le reste est en CSS : kc-v205.css §10).
   1. Pastille qui glisse vers le choix actif : menu de gauche, onglets des Paramètres, pastilles de l'Aide (SL : conteneur, choix actif).
   2. Chiffres de l'accueil qui montent de l'ancienne valeur à la nouvelle (après un QCM, on voit ses XP monter).
   2 bis. v206 : à l'ouverture de l'accueil, « À renforcer » (barre et %), le niveau et les barres d'activité montent depuis zéro (bars).
   3. Question suivante / précédente : le texte arrive du bon côté.
   4. v229 : window.kcGlide = défilement doux jusqu'à un endroit (Cours ↔ Annales, liste d'un QCM).
   Rien si « animations réduites » (body.kc-calm ou réglage de l'appareil). Jamais de lecture de taille après une écriture dans la même image.
   ========================================================= */
(function(){
'use strict';
const D=document,B=D.body,$=id=>D.getElementById(id);
const calm=()=>B.classList.contains('kc-calm')||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
/* ── 4. v229 (28 déc. 2026) : défilement doux ──
   kcGlide(S, want, ms) : S = élément qui défile, want() = position voulue, relue à chaque image (des hauteurs peuvent changer en route).
   Démarre et s'arrête en douceur. Très loin : on part à deux écrans de l'arrivée, sinon des pages vides défilent à toute vitesse.
   La molette, le doigt, un clic ou une touche arrêtent tout de suite. Rend une promesse (true = arrivé). */
const GL=new WeakMap(),inOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,4);
window.kcGlide=function(S,want,ms){
  const was=GL.get(S);if(was)was(false);
  const to=()=>Math.max(0,Math.min(want(),S.scrollHeight-S.clientHeight)),put=v=>S.scrollTo({top:v,behavior:'instant'});
  let b=to(),a=S.scrollTop,d=b-a;if(Math.abs(d)<2)return Promise.resolve(true);
  if(calm()||D.hidden){put(b);put(to());return Promise.resolve(true);}
  const far=S.clientHeight*2,cut=Math.abs(d)>far;if(cut){put(b-Math.sign(d)*far);b=to();d=b-S.scrollTop;}
  const T=ms||Math.round(Math.min(780,380+Math.abs(d)*.32)),ease=cut?out:inOut;
  return new Promise(ok=>{
    let was0=0,run=0,raf=0;const EV=['wheel','touchstart','pointerdown'],end=v=>{if(GL.get(S)!==end)return;GL.delete(S);cancelAnimationFrame(raf);clearTimeout(tm);EV.forEach(k=>S.removeEventListener(k,no));D.removeEventListener('keydown',no,true);ok(v);},no=()=>end(false);
    const tm=setTimeout(()=>{if(S.isConnected)put(to());end(true);},T*2+400);   /* fenêtre cachée pendant le trajet : on arrive quand même */
    GL.set(S,end);EV.forEach(k=>S.addEventListener(k,no,{passive:true}));D.addEventListener('keydown',no,true);
    const step=()=>{let n;if(!S.isConnected){end(false);return;}n=performance.now();run+=was0?Math.min(34,n-was0):0;was0=n;const p=Math.min(1,run/T);   /* une image en retard ralentit le trajet au lieu de le faire sauter */
      put(to()-d*(1-ease(p)));if(p<1)raf=requestAnimationFrame(step);else end(true);};
    raf=requestAnimationFrame(step);
  });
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
