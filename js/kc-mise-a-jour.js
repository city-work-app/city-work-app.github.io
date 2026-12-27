/* =========================================================
   kc-mise-a-jour.js — « Nouvelle version disponible » (2 déc. 2026)
   Un onglet resté ouvert gardait l'ancienne version du site pendant des jours (les corrections semblaient « ne pas marcher »).
   Toutes les 20 min et au retour sur l'onglet : on relit CACHE_NAME dans service-worker.js ; s'il a changé → bandeau « Recharger ».
   ========================================================= */
(function(){
'use strict';
if(!/^https?:$/.test(location.protocol))return;
let base='',last=0,hide='';
async function ver(){try{const r=await fetch('service-worker.js',{cache:'no-store'});if(!r.ok)return '';const m=(await r.text()).match(/CACHE_NAME\s*=\s*['"]([^'"]+)/);return m?m[1]:'';}catch(e){return '';}}
function show(v){
  if(document.getElementById('kvn')||v===hide)return;
  const d=document.createElement('div');d.id='kvn';d.className='kvn';d.setAttribute('role','status');
  d.innerHTML='<span class="ms">rocket_launch</span><span>Nouvelle version du site disponible</span><button type="button" class="btn btn-p btn-sm" data-v="go">Recharger</button><button type="button" class="kvn-x" data-v="x" aria-label="Plus tard" title="Plus tard"><span class="ms">close</span></button>';
  d.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;
    if(b.dataset.v==='go'){b.disabled=true;if(window.KStore&&KStore.reload)KStore.reload();else location.reload();}
    else{hide=v;d.classList.remove('on');setTimeout(()=>d.remove(),260);}});
  document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));
}
async function check(force){
  if(!force&&Date.now()-last<120000)return;last=Date.now();
  const v=await ver();if(!v)return;if(!base){base=v;return;}
  /* pas au milieu d'un QCM : on attend la fin */
  if(v!==base&&document.body.dataset.screen!=='quiz')show(v);
}
window.kcVerCheck=check;
setTimeout(()=>check(true),6000);setInterval(()=>check(true),20*60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
})();
