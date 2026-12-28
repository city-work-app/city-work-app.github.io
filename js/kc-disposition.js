/* ═══════════════════════════════════════════════════════════════════════════
   kc-disposition.js — v230 (28 déc. 2026) : Cours ↔ Annales rangé comme un QCM avec le cours à côté. window.kcDispo
   Annale à gauche, cours à droite ; la barre du haut ne couvre que la gauche, le document de droite monte jusqu'en haut
   avec son propre en-tête (.ca-side) : nom, page, inverser, options, cacher ; puis ses outils (Lire, Modifier, Surligner… nuit, traduire, zoom).
   Deux choix gardés : kp_ca_ord 'ac' (annale | cours, par défaut) ou 'ca' ; kp_ca_top 'demi' (par défaut) ou 'plein' (ancienne barre sur toute la largeur).
   Rien n'est recréé : les mêmes boutons changent de place (un repère reste à leur ancienne place) → réglages et raccourcis inchangés.
   Demi-barre seulement côte à côte, sur un écran de plus de 1000 px ; sinon tout est comme avant.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),A=()=>window._caApi,V=()=>A()&&A().V;
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
/* l'un au-dessus de l'autre : choix à part (kp_ca_ord_v), cours en haut par défaut */
const col=()=>{const v=V();return !!(v&&v.dir==='col');};
const ord=()=>col()?(LS('kp_ca_ord_v','ca')==='ac'?'ac':'ca'):LS('kp_ca_ord','ac')==='ca'?'ca':'ac';
const say2=o=>col()?(o==='ac'?'Cours en haut, annale en bas':'Annale en haut, cours en bas'):o==='ac'?'Cours à gauche, annale à droite':'Annale à gauche, cours à droite';
const wide=()=>innerWidth>820;
const half=()=>{const v=V();return !!(v&&!v.P.solo&&A().isSplit()&&!v.max&&v.dir!=='col'&&innerWidth>1000&&LS('kp_ca_top','demi')!=='plein');};
/* document de gauche / de droite */
const left=()=>ord()==='ac'&&wide()?'annale':'course',right=()=>left()==='annale'?'course':'annale';
const MOVE=['.kx-rail','#k91-nav','#k91-night','#k91-trb','#k133-zca','#k91-edb','#k96-cahl','#k96-cafind','#k96-cadl','.ca-zoom','#k91-trchip','#k177-ca','#k93-tune'];
let RO=null;
function build(v){
  let s=v.querySelector('.ca-side');if(s)return s;
  s=D.createElement('section');s.className='ca-side';s.setAttribute('aria-label','Document de droite');
  s.innerHTML=`<div class="ca-sh"><span class="ca-shi"><span class="ms">menu_book</span></span><div class="ca-sht"><b translate="no"></b><button type="button" data-a="gopage" title="Aller à une page"></button></div>
    <button class="ca-ib" type="button" data-a="swap"><span class="ms">swap_horiz</span></button><span class="ca-shm"></span><button class="ca-ib" type="button" data-a="hideside"><span class="ms">close</span></button></div><div class="ca-st"></div>`;
  s.querySelector('.ca-st').addEventListener('click',e=>{if(e.target.closest('#k91-nav,#k91-night,#k91-trb,#k91-edb,#k96-cahl,#k96-cafind,#k96-cadl,#k93-tune')&&window.kcTopAct)window.kcTopAct(e);});
  $('ca-docs').appendChild(s);return s;
}
function move(e,to){if(!e||e.parentElement===to)return;if(!e._home){e._home=D.createComment('kc-disposition');e.before(e._home);}to.appendChild(e);}
function home(e){if(e&&e._home){e._home.replaceWith(e);e._home=null;}}
const name=(P,d)=>{const n=String((d==='course'?P.courseName:P.annaleName)||'').replace(/\.pdf$/i,'').trim();return n||(d==='course'?P.name||'Cours':'Annale');};
/* largeur et hauteur : suivies à chaque image, aussi pendant qu'on glisse le séparateur */
function size(){
  const v=$('ca-viewer');if(!v||!v.classList.contains('k230-demi'))return;const L=A().sc(left()),R=A().sc(right()),top=v.querySelector('.ca-top'),s=v.querySelector('.ca-side'),b=v.querySelector('.ca-body');if(!L||!R||!s)return;
  const w=L.offsetWidth+'px',w2=R.offsetWidth+'px',t=b.offsetTop+'px',h=top.offsetHeight+'px',h2=s.offsetHeight+'px';
  top.classList.toggle('k230-et',L.offsetWidth<940);s.classList.toggle('k230-se',parseFloat(w2)<700);top.style.width=w;top.style.top=t;s.style.width=w2;v.style.setProperty('--ca-th',h);v.style.setProperty('--ca-sh',h2);
}
/* appelé après chaque changement de disposition (cours-annales.js : splitApply) et quand la barre du haut est prête (kc-pdf-lecteur.js : topApply) */
function apply(){
  const v=$('ca-viewer'),X=V();if(!v||!X)return;const on=half(),o=X.P.solo?'ca':wide()?ord():'ca';
  if(v.dataset.ord!==o)v.dataset.ord=o;
  v.querySelectorAll('[data-a="swap"]').forEach(b=>{const t='Inverser : '+say2(o).toLowerCase();b.title=t;b.setAttribute('aria-label',t);});
  const was=v.classList.contains('k230-demi');if(was!==on)v.classList.toggle('k230-demi',on);
  const menu=v.querySelector('[data-a="menu"]');
  if(on){
    const s=build(v),st=s.querySelector('.ca-st'),d=right();MOVE.forEach(q=>move(v.querySelector(q),st));move(menu,s.querySelector('.ca-shm'));
    s.dataset.d=d;s.querySelector('.ca-shi .ms').textContent=d==='course'?'menu_book':'quiz';s.querySelector('.ca-sht b').textContent=name(X.P,d);
    const x=s.querySelector('[data-a="hideside"]'),t=d==='course'?'Cacher le cours':'Cacher l’annale';x.title=t;x.setAttribute('aria-label',t);
    if(!RO||RO.v!==v){if(RO)RO.disconnect();RO=new ResizeObserver(size);RO.v=v;[A().sc('course'),A().sc('annale'),v.querySelector('.ca-top'),s].forEach(e=>RO.observe(e));}
    size();
  }else if(was){MOVE.forEach(q=>home(v.querySelector(q)));home(menu);const t=v.querySelector('.ca-top');t.style.width=t.style.top='';if(RO){RO.disconnect();RO=null;}}
  page();
}
/* « Page 74 / 842 » de chaque côté */
function page(){
  const v=$('ca-viewer'),s=v&&v.querySelector('.ca-side'),b=s&&s.querySelector('[data-a="gopage"]');if(!b||!v.classList.contains('k230-demi'))return false;
  const say=(e,d,w)=>{const S=A().sc(d),n=D.querySelectorAll('#ca-pages-'+d+' .ca-page').length;if(!n)return;const a=A().anchorAt(d,S.clientHeight*.4),t=w+' '+(a&&a.p||1)+' / '+n;if(e.textContent!==t)e.textContent=t;e.dataset.d=d;e.hidden=false;};
  say(b,right(),'Page');say($('ca-pgi'),left(),left()==='annale'?'Annale p.':'Cours p.');return true;
}
function setOrd(o){SS(col()?'kp_ca_ord_v':'kp_ca_ord',o);const v=$('ca-viewer');if(!V())return;const an=A().anchorsGet();apply();A().resplit();A().relayoutAt(an);if(window.kcAnnVue)window.kcAnnVue.place();
  if(v&&v.animate&&!D.body.classList.contains('kc-calm'))v.querySelectorAll('.ca-scroll').forEach(e=>e.animate([{opacity:.25},{opacity:1}],{duration:260,easing:'ease-out'}));}
function setTop(full){SS('kp_ca_top',full?'plein':'demi');if(!V())return;const an=A().anchorsGet();apply();A().relayoutAt(an);if(window.kcAnnVue)window.kcAnnVue.place();}
window.kcDispo={apply,page,ord,say:()=>say2(ord()),left,first:()=>ord()==='ac'&&wide(),half:()=>LS('kp_ca_top','demi')!=='plein',swap:()=>setOrd(ord()==='ac'?'ca':'ac'),setTop};
addEventListener('resize',()=>{if($('ca-viewer'))apply();});
})();
