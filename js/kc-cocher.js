/* kc-cocher.js — v223 (27 déc. 2026) : COCHER EN GLISSANT.
   Dans toute liste de cases (3 lignes <label> ou plus avec une case à cocher) : appuyer sur une ligne et glisser = toutes les lignes traversées
   prennent l'état de la première ; revenir en arrière les remet comme avant. Un clic simple reste un clic simple. Souris et stylet seulement (le doigt fait défiler).
   Les listes se redessinent à chaque coche (kc-choix-themes.js) : on ne garde donc jamais une ligne en mémoire, seulement son RANG dans la liste.
   Pas pour les interrupteurs (NO). Les cartes de cours (« Sélectionner » d'une matière) ont le leur : kc-qcm-confort.js. */
(function(){
'use strict';
const D=document,NO='[role=switch],.kp-switch *,.mb2-sw *,.k91-sw *,.kqb-sw *,.k89-sw *,.kcl-sw *,.k93-tipsw *,.settings-card *,[data-g]';
const boxes=r=>[...r.querySelectorAll('label input[type=checkbox]')].filter(i=>!i.matches(NO)&&!i.disabled&&i.closest('label').offsetParent);
function at(t){const l=t&&t.closest&&t.closest('label');if(!l)return null;const i=l.querySelector('input[type=checkbox]');if(!i||i.matches(NO)||i.disabled)return null;
  for(let p=l.parentElement,k=0;p&&p!==D.body&&k<5;p=p.parentElement,k++){const L=boxes(p);if(L.length>2)return {host:p,L,n:L.indexOf(i)};}return null;}
let S=null,EAT=0,RAF=0;
function go(n){   /* de la ligne de départ à la ligne n : comme la première ; les autres : comme avant */
  if(n<0||n===S.n)return;const lo=Math.min(S.a,n,S.n),hi=Math.max(S.a,n,S.n);S.n=n;
  const a=Math.min(S.a,n),b=Math.max(S.a,n);
  for(let k=lo;k<=hi;k++){const L=boxes(host());const i=L[k];if(!i)continue;const w=k>=a&&k<=b?S.want:S.was[k];if(i.checked!==w)i.click();}
}
const find=()=>{const e=D.elementFromPoint(S.x,S.y),x=at(e);return x?x.host:D.body;};
const host=()=>S.host.isConnected?S.host:(S.host=find());
function scroller(){for(let p=host();p&&p!==D.body;p=p.parentElement){if(p.scrollHeight>p.clientHeight+4&&/auto|scroll/.test(getComputedStyle(p).overflowY))return p;}return null;}
function edge(){   /* près du bord de la liste : elle défile toute seule */
  RAF=0;if(!S||!S.on)return;const p=scroller();if(!p)return;const r=p.getBoundingClientRect(),d=S.y<r.top+26?S.y-r.top-26:S.y>r.bottom-26?S.y-r.bottom+26:0;if(!d)return;
  const y=p.scrollTop;p.scrollTop=y+Math.max(-14,Math.min(14,d/3));if(p.scrollTop!==y){over(Math.max(r.top+4,Math.min(r.bottom-4,S.y)));RAF=requestAnimationFrame(edge);}
}
function over(y){const e=D.elementFromPoint(S.lx,y),x=at(e);if(x&&x.L.length===S.was.length)go(x.n);}
D.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.pointerType==='touch'||e.shiftKey||e.metaKey||e.ctrlKey)return;if(e.target.closest&&e.target.closest('button,a,input:not([type=checkbox]),select,textarea,[draggable=true]'))return;
  const x=at(e.target);if(!x||x.n<0)return;S={host:x.host,a:x.n,n:-1,was:x.L.map(i=>i.checked),want:!x.L[x.n].checked,x:e.clientX,y:e.clientY,lx:e.clientX,y0:e.clientY,on:false};
},true);
D.addEventListener('pointermove',e=>{
  if(!S)return;if(!(e.buttons&1)){end();return;}S.x=e.clientX;S.y=e.clientY;
  if(!S.on){if(Math.abs(e.clientY-S.y0)<6)return;const x=at(D.elementFromPoint(S.lx,e.clientY));if(!x||x.n===S.a)return;S.on=true;D.body.classList.add('kck-on');try{getSelection().removeAllRanges();}catch(_){}go(S.a);}
  over(S.y);if(!RAF)RAF=requestAnimationFrame(edge);
},true);
function end(){if(!S)return;if(S.on)EAT=Date.now();S=null;cancelAnimationFrame(RAF);RAF=0;D.body.classList.remove('kck-on');}
D.addEventListener('pointerup',end,true);D.addEventListener('pointercancel',end,true);
/* le vrai clic qui suit le glisser ne doit pas décocher la dernière ligne */
D.addEventListener('click',e=>{if(EAT&&e.isTrusted&&Date.now()-EAT<350){EAT=0;e.preventDefault();e.stopPropagation();}},true);
D.addEventListener('selectstart',e=>{if(S)e.preventDefault();},true);
D.addEventListener('dragstart',e=>{if(S)e.preventDefault();},true);
})();
