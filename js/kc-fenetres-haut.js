/* ═══════════ kc-fenetres-haut.js — v209 (26 déc. 2026) ═══════════
   1. Barre du haut : ouvrir une petite fenêtre ferme les autres. Avant, « Apparence » restait ouverte derrière « Sons d'ambiance » :
      les boutons arrêtent le clic (stopPropagation), donc la fenêtre déjà ouverte ne savait jamais qu'on avait cliqué ailleurs. */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const open=el=>!!(el&&el.isConnected&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden');
/* [fenêtre, ses boutons, comment la fermer] */
const POP=[
  ['theme-picker','#dark-toggle,[data-tb="theme"]',e=>{e.style.display='none';}],
  ['gam-menu','#gam-chip',e=>e.classList.remove('open'),e=>e.classList.contains('open')],
  ['ca-menu','#ca-viewer [data-a="menu"]',e=>{e.hidden=true;}],   /* v231 : menu ⋮ du lecteur et « Barre du haut » ne sont plus ouverts en même temps */
  ['kc-amb','#kc-amb-btn,[data-tb="amb"],#kq-amb-btn',()=>window.kcAmbClose&&window.kcAmbClose()]
];
D.addEventListener('pointerdown',e=>{const t=e.target;if(!t||!t.closest)return;
  for(const [id,btn,shut,is] of POP){const el=$(id);if(!el||!(is?is(el):open(el)))continue;
    if(el.contains(t)||t.closest(btn)||t.closest('#kc-dlg,.kc-dlg-bg,.kcp-bg'))continue;shut(el);}
},true);
/* ouverte au clavier ou par un autre bouton du site : même règle */
for(const [fn,id] of [['kcAmbOpen','kc-amb'],['toggleThemePicker','theme-picker'],['gamToggleProfileMenu','gam-menu'],['kcMusicOpen','']]){
  const f=window[fn];if(typeof f!=='function')continue;
  window[fn]=function(){for(const [i,,shut,is] of POP)if(i!==id){const el=$(i);if(el&&(is?is(el):open(el)))shut(el);}return f.apply(this,arguments);};}
})();
