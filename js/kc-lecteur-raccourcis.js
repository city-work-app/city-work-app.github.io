/* =========================================================
   kc-lecteur-raccourcis.js — v220 (27 déc. 2026) : MES RACCOURCIS DANS LE LECTEUR DE MUSIQUE
   Fenêtre « Lecteur de musique » (kcMusicUiOpen, kc-annoter.js) → deux blocs de plus, dessinés par kcPR.body(x,tab) :
   1. « Mes boutons » : jusqu'à 5 boutons au choix (reculer, aléatoire, son, sons d'ambiance, une de mes playlists…) ajoutés au lecteur (#sp-topbar).
      Rangés dans kp_spui.home.btn / kp_spui.quiz.btn (liste d'ids). Nouveau bouton possible → une ligne dans CAT.
   2. « Mes touches » : les touches du clavier du groupe Musique, modifiables sur place (kcKeyUi, kc-shortcuts.js) = les mêmes que Paramètres › Clavier.
   Styles : css/finitions.css « Raccourcis du lecteur ».
   ========================================================= */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id),MAX=5;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sp=()=>{try{return W.spGetState?W.spGetState():{};}catch(e){return {};}},ms=()=>{try{return W.kcMusicState?W.kcMusicState():{};}catch(e){return {};}};
const siteOn=()=>{const g=sp(),m=ms();return !!(m&&m.on&&!(g.on&&g.has));};
/* id, icône, nom, état allumé (facultatif) ; l'action = la touche du même nom (kc-shortcuts.js, RUN) */
const CAT=[
  {id:'mus',ic:'queue_music',n:'Mes playlists'},
  {id:'sp_back',ic:'fast_rewind',n:'Reculer de 10 secondes'},
  {id:'sp_fwd',ic:'fast_forward',n:'Avancer de 10 secondes'},
  {id:'sp_shuf',ic:'shuffle',n:'Lecture aléatoire',on:()=>siteOn()?!!ms().sh:!!sp().shuffle},
  {id:'sp_rep',ic:'repeat',n:'Répéter',on:()=>siteOn()?ms().rp>0:!!sp().repeat&&sp().repeat!=='off'},
  {id:'sp_down',ic:'volume_down',n:'Baisser le son'},
  {id:'sp_up',ic:'volume_up',n:'Monter le son'},
  {id:'amb',ic:'graphic_eq',n:'Sons d’ambiance',on:()=>!!(W.kcAmbIsOn&&W.kcAmbIsOn())}
];
const lists=()=>{try{return W.kcMusicLists?W.kcMusicLists():[];}catch(e){return [];}};
const get=id=>CAT.find(c=>c.id===id)||(String(id).startsWith('pl:')?(l=>l?{id,ic:'library_music',n:l.title,pl:l.id,user:1}:null)(lists().find(l=>'pl:'+l.id===id)):null);
const sel=x=>(Array.isArray(x&&x.btn)?x.btn:[]).filter(get).slice(0,MAX);
function run(id){const c=get(id);if(!c)return;if(c.pl){W.kcMusicPlayId(c.pl);return;}
  if(W.kcKeysRun&&W.kcKeysRun(id)===false&&W.showNotif)W.showNotif('Lance d’abord une musique','ok');}

/* ───────── 1. les boutons, dans le lecteur ───────── */
function draw(){
  const box=D.querySelector('#sp-player .sp-controls'),U=W.kcSpUi;if(!box||!U)return;const c=U.cfg(),q=c.quiz.same?c.home:c.quiz;
  [['home',c.home],['quiz',q]].forEach(([w,x])=>{
    const L=sel(x);let b=box.querySelector('.k220-pb[data-w="'+w+'"]');D.body.classList.toggle((w==='home'?'sph':'spq')+'-x',!!L.length);
    if(!L.length){if(b)b.remove();return;}
    if(!b){b=D.createElement('span');b.className='k220-pb';b.dataset.w=w;box.insertBefore(b,$('sp-expand-btn'));}
    b.style.setProperty('--n',L.length);
    const h=L.map(id=>{const k=get(id);return `<button type="button" data-pb="${esc(id)}" title="${esc(k.n)}" aria-label="${esc(k.n)}"${k.user?' translate="no"':''}><span class="ms">${k.ic}</span></button>`;}).join('');
    if(b._h!==h){b._h=h;b.innerHTML=h;}});
  D.body.style.setProperty('--k220q',sel(q).length);lit();
}
function lit(){D.querySelectorAll('.k220-pb [data-pb]').forEach(b=>{const k=get(b.dataset.pb),on=!!(k&&k.on&&k.on());if(b.classList.contains('on')!==on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);}});}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.k220-pb [data-pb]');if(!b)return;e.stopPropagation();run(b.dataset.pb);setTimeout(lit,120);setTimeout(lit,900);});
D.addEventListener('kc-sp-change',()=>setTimeout(lit,60));setInterval(()=>{if(!D.hidden&&D.querySelector('.k220-pb'))lit();},2500);

/* ───────── 2. dans la fenêtre « Lecteur de musique » ───────── */
let ADD=false,RECID='';
function body(x,dis){
  const L=sel(x),full=L.length>=MAX,rest=CAT.filter(c=>!L.includes(c.id)),P=lists().filter(l=>!L.includes('pl:'+l.id)).slice(0,20),K=W.kcKeyUi?W.kcKeyUi.list('Musique'):[];
  const chip=c=>`<button type="button" class="k220-c" data-pbadd="${esc(c.id)}"${c.user?' translate="no"':''}><span class="ms">${c.ic}</span><span>${esc(c.n)}</span></button>`;
  return `<section class="k220-s${dis?' dis':''}"><h3>Mes boutons<small>${L.length?L.length+' sur '+MAX:'Ajoute ce que tu veux dans le lecteur'}</small></h3>
      <div class="k220-lst">${L.map(id=>{const c=get(id);return `<span class="k220-on"${c.user?' translate="no"':''}><span class="ms">${c.ic}</span><span>${esc(c.n)}</span><button type="button" data-pbdel="${esc(id)}" aria-label="Enlever ${esc(c.n)}" title="Enlever"><span class="ms">close</span></button></span>`;}).join('')}
        ${full?'':`<button type="button" class="k220-ad${ADD?' on':''}" data-pbopen aria-expanded="${ADD}"><span class="ms">add</span><span>Ajouter un bouton</span></button>`}</div>
      ${ADD&&!full?`<div class="k220-pk">${rest.map(chip).join('')}${P.map(l=>chip(get('pl:'+l.id))).join('')}</div>`:''}</section>
    ${K.length?`<section class="k220-s"><h3>Mes touches du clavier<small>Clique sur une touche, puis appuie sur la nouvelle</small></h3>
      <div class="k220-keys">${K.map(k=>`<div class="${RECID===k.id?'rec':''}"><span>${esc(k.n)}</span><button type="button" class="kpk-key${k.html?'':' none'}" data-pbk="${k.id}">${RECID===k.id?'<span class="kpk-wait">Appuie…</span>':k.html||'Aucune'}</button>${k.chg?`<button type="button" class="kpk-undo" data-pbr="${k.id}" title="Touche d’origine" aria-label="Touche d’origine"><span class="ms">undo</span></button>`:'<i></i>'}</div>`).join('')}</div>
      <p class="k89-sphint"><span class="ms">info</span><span>La touche <b>Retour</b> enlève le raccourci, <b>Échap</b> annule. Les mêmes touches sont dans Paramètres › Clavier.</span></p></section>`:''}`;
}
/* clics dans la fenêtre : renvoie vrai si c'était pour nous (kc-annoter.js redessine) */
function click(e,tab,x,redraw){
  const t=e.target,a=t.closest('[data-pbadd]'),d=t.closest('[data-pbdel]'),k=t.closest('[data-pbk]'),r=t.closest('[data-pbr]');
  if(t.closest('[data-pbopen]')){ADD=!ADD;redraw();return true;}
  if(a){const L=sel(x).concat(a.dataset.pbadd);if(L.length>=MAX)ADD=false;W.kcSpUi.set(tab,'btn',L);redraw();return true;}
  if(d){W.kcSpUi.set(tab,'btn',sel(x).filter(i=>i!==d.dataset.pbdel));redraw();return true;}
  if(k){const id=k.dataset.pbk,same=RECID===id;RECID=same?'':id;W.kcKeyUi.rec(same?'':id,()=>{RECID='';redraw();});redraw();return true;}
  if(r){RECID='';W.kcKeyUi.reset(r.dataset.pbr);redraw();return true;}
  if(RECID){RECID='';W.kcKeyUi.rec('');redraw();}
  return false;
}
const icons=x=>sel(x).map(id=>`<span class="ms">${get(id).ic}</span>`).join('');
W.kcPR={draw,body,click,icons,sel,close(){ADD=false;if(RECID){RECID='';W.kcKeyUi.rec('');}},CAT};
const go=()=>{if(!$('sp-expand-btn')||!W.kcSpUi){setTimeout(go,500);return;}draw();};
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',go);else go();
D.addEventListener('kc-playlists',draw);
})();
