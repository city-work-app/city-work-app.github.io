/* =========================================================
   kc-personnage.js — City Work v207 (26 déc. 2026) : MON personnage est le même partout
   Avant : pastille du haut, carte du profil, podium, copain du quiz… étaient dessinés à des moments différents
   (le podium montrait même l'ancienne version gardée par le serveur).
   window.kcMe(x)      personnage d'une ligne venue du serveur → si c'est moi, celui de cet appareil
   événement 'kc-char' envoyé par gamSaveCharacter() → tous mes personnages affichés sont redessinés
   ========================================================= */
(function(){
'use strict';
const D=document,G=()=>{try{return typeof gam!=='undefined'&&gam&&gam.char||null;}catch(e){return null;}};
const KEY=['species','color','hat','face','outfit','mood'];
/* « c'est moi » : la ligne du classement (is_me) ou mon identifiant de compte */
window.kcMe=function(r){
  if(!r)return r;const c=G(),p=typeof socialProfile==='function'?socialProfile():null;if(!c||!(r.is_me||p&&p.id&&r.id===p.id))return r;
  return Object.assign({},r,{avatar:Object.assign({},r.avatar,{hat:null,face:null,outfit:null,mood:null},c,{_me:1})});
};
(function wrap(){
  const A=window.gamAvatarSVG;if(typeof A!=='function'){setTimeout(wrap,300);return;}if(A._k207)return;
  const w=function(ch,size){const s=A.call(this,ch,size),c=G();return typeof s==='string'&&ch&&c&&(ch===c||ch._me)?String(s).replace('<svg','<svg data-kme="'+(size||48)+'"'):s;};
  w._k207=true;w._kcs=A._kcs;window.gamAvatarSVG=w;
})();
D.addEventListener('kc-char',()=>{
  const c=G();if(!c)return;
  D.querySelectorAll('svg[data-kme]').forEach(s=>{const t=D.createElement('template');t.innerHTML=window.gamAvatarSVG(c,+s.dataset.kme||48);const n=t.content.firstElementChild;if(n){if(s.getAttribute('class'))n.setAttribute('class',s.getAttribute('class'));if(s.getAttribute('style'))n.setAttribute('style',s.getAttribute('style'));s.replaceWith(n);}});
  try{if(window.kcBuddy&&window.kcBuddy.redraw)window.kcBuddy.redraw();}catch(e){}
  try{if(window.kcCityChar)window.kcCityChar();}catch(e){}
});
/* personnage changé sur un autre appareil ou un autre onglet : même chose, sans recharger */
let last='';setInterval(()=>{const c=G();if(!c||D.hidden)return;const k=KEY.map(x=>c[x]||'').join('|');if(last&&k!==last)D.dispatchEvent(new CustomEvent('kc-char'));last=k;},2500);
})();
