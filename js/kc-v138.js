/* =========================================================
   kc-v138.js — 12 déc. 2026
   1. Retour à deux doigts (pavé tactile), bouton « Précédent » du navigateur, geste retour du téléphone :
      on revient à l'écran d'avant DANS le site (au lieu de quitter le site pour une nouvelle recherche).
      Chaque niveau ouvert (écran, lecteur PDF, fenêtre) = une entrée d'historique {kn:n}. « have » = entrée du navigateur,
      « want » = niveaux ouverts dans l'appli ; sync() ajoute ou enlève des entrées pour que les deux soient égaux.
      Dans un PDF zoomé, le geste sert toujours à se déplacer dans la page (kc-v91.js).
   Classique (pas de module). Styles : kc-v138.css.
   ========================================================= */
(function(){
'use strict';
const D=document,scr=()=>D.body.dataset.screen||'home';
const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const dlgs=()=>[...D.querySelectorAll('.kc-dlg-bg,.mdbg.open')].filter(vis);
function want(){
  let n=0;const H=window._navHistory||[];
  if(scr()!=='home')n+=Math.max(1,H.length-1);
  if(D.getElementById('ca-viewer'))n++;
  if(dlgs().length)n++;
  if(D.querySelector('.kpd'))n++;
  return Math.min(n,45);
}
let have=(history.state&&history.state.kn)|0,own=0,t=0,go=0;
function sync(){
  if(own)return;   /* un recul demandé par nous est en route */
  const w=want();
  try{
    while(have<w){have++;history.pushState({kn:have},'');}
    if(have>w){
      /* v178 : jamais plus loin que la page de départ, et on attend vraiment le recul :
         sur un appareil lent, un 2e recul partait avant la fin du 1er et on sortait du site */
      const at=(history.state&&history.state.kn)|0,d=Math.max(w-have,-at);have=w;
      if(d<0){const me=own=++go;history.go(d);
        setTimeout(()=>setTimeout(()=>{if(own===me){own=0;have=(history.state&&history.state.kn)|0;}},800),1800);}
    }
  }catch(e){}
}
const soon=ms=>{clearTimeout(t);t=setTimeout(sync,ms||120);};
function closeDlg(d){
  if(d.classList.contains('mdbg')){if(typeof closeModal==='function'&&d.id)closeModal(d.id);else d.classList.remove('open');return;}
  const x=d.querySelector('[data-x]');if(x){x.click();return;}
  D.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
}
/* un pas en arrière dans l'appli */
function back(){
  const L=dlgs();if(L.length){closeDlg(L[L.length-1]);return true;}
  /* v186 : fenêtre des pages d'un PDF (« Organiser les pages », « Combiner ») : on la quitte d'abord, le lecteur reste ouvert dessous */
  const kp=D.querySelector('.kpd');if(kp&&kp._back){kp._back();return true;}
  const v=D.getElementById('ca-viewer');
  if(v){const b=v.querySelector('[data-a="close"]');if(b){b.click();return true;}}
  const s=scr();if(s==='home')return false;
  if(s==='quiz'&&typeof doQuit==='function'){doQuit();return true;}   /* le QCM reste « à reprendre » */
  if(s==='results'&&typeof goBack==='function'){goBack();return true;}
  if(typeof navBack==='function'){navBack();return true;}
  return false;
}
window.kcBack=back;
addEventListener('popstate',e=>{
  const k=(e.state&&e.state.kn)|0;
  if(own){own=0;have=k;soon(30);return;}
  const fwd=k>have;have=k;
  if(!fwd)back();   /* « suivant » du navigateur : rien à rouvrir, l'historique est simplement remis d'équerre */
  soon(260);
});
/* tout ce qui peut ouvrir ou fermer un niveau */
new MutationObserver(()=>soon(160)).observe(D.body,{attributes:true,attributeFilter:['data-screen'],childList:true});
D.addEventListener('click',()=>soon(260));
D.addEventListener('keyup',e=>{if(e.key==='Escape'||e.key==='Enter')soon(260);});
soon(1200);
window._kcNav={want,sync,get have(){return have;}};
})();
