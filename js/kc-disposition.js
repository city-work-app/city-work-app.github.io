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
  page();if(window.kcBarres)window.kcBarres.wire();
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
/* ═════ v231 : ranger la barre d'un document (thèmes, traduire, « Passage cliqué / Ordre du cours… ») ═════
   Petite flèche dans la barre, ou touche H (réglable) pour les deux. Elle glisse vers le haut, la page prend sa place ; une languette en haut la fait redescendre. Choix gardé : kp_ca_bars.
   Rien n'est retiré de la page : la barre rangée a une hauteur nulle (.k231-up), les calculs de position (offsetHeight) restent justes. */
const BK='kp_ca_bars',EZ='cubic-bezier(.32,.72,0,1)',BMS=340,calm=()=>D.body.classList.contains('kc-calm')||matchMedia('(prefers-reduced-motion:reduce)').matches;
const upSet=()=>new Set(LS(BK,'').split(',').filter(Boolean)),barsOf=S=>[...S.querySelectorAll(':scope>.ca-dh,:scope>.k228-bar')];
const vis=d=>{const S=A().sc(d);return S&&!S.hidden&&S.clientWidth>0;};
function tab(box,d){const w=D.createElement('div');w.className='k231-tab';w.innerHTML='<button type="button" title="Revoir la barre (H)" aria-label="Revoir la barre"><span class="ms">keyboard_arrow_down</span></button>';w.firstChild.addEventListener('click',e=>{e.stopPropagation();set([d],false);});box.prepend(w);}
function wire(){if(!A()||!V())return;const U=upSet();['course','annale'].forEach(d=>{const S=A().sc(d),h=S&&S.querySelector(':scope>.ca-dh');if(!h)return;
  if(!h.querySelector('.k231-bu')){const b=D.createElement('button');b.type='button';b.className='k231-bu';b.innerHTML='<span class="ms">keyboard_arrow_up</span>';b.title='Ranger cette barre (H : les deux)';b.setAttribute('aria-label','Ranger cette barre');b.addEventListener('click',e=>{e.stopPropagation();set([d],true);});h.appendChild(b);tab(S,d);}
  const on=U.has(d);S._k231up=on;S.classList.toggle('k231-up',on);const x=window.kcAnnVue&&window.kcAnnVue.X;if(d==='annale'&&x&&x.box)x.box.classList.toggle('k231-up',on);});}
function set(L,up){
  const U=upSet();L.forEach(d=>up?U.add(d):U.delete(d));SS(BK,[...U].join());let first=0;
  L.forEach(d=>{const S=A().sc(d);if(!S||!!S._k231up===up&&S.classList.contains('k231-up')===up)return;const x=window.kcAnnVue&&window.kcAnnVue.X,box=d==='annale'&&x&&x.box&&!x.box.hidden?x.box:null;if(S._ba)S._ba();first=1;
    if(!vis(d)||calm()||D.hidden||!S.animate){flip(S,d,up);return;}
    const run=(els,k,o)=>els.map(e=>e.animate(k,Object.assign({duration:BMS,easing:EZ},o)));let an=[],done=0;
    const end=()=>{if(done)return;done=1;S._ba=null;if(up)flip(S,d,true);an.forEach(a=>a.cancel());};
    if(!up)flip(S,d,false);   /* la barre reprend sa place, puis descend */
    const B=barsOf(S),pd=parseFloat(getComputedStyle(S).paddingTop)||0,pg=S.querySelector('.ca-pages'),H=B.reduce((n,b)=>n+b.offsetHeight,0),v=S.getBoundingClientRect(),room=pg.getBoundingClientRect().top-v.top+S.scrollTop-pd,dy=Math.max(0,room-S.scrollTop),
      P=[...pg.querySelectorAll(':scope>.ca-page')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>v.top-room&&r.top<v.bottom+room;}),A0={transform:'translate3d(0,0,0)'},A1=y=>({transform:`translate3d(0,${-y}px,0)`});
    if(up){S._k231up=true;an=run(B,[A0,A1(H+4)],{fill:'forwards'}).concat(dy>.5?run(P,[A0,A1(dy)],{fill:'forwards'}):[]);if(box){window.kcAnnVue.place();an=an.concat(run([box],[{transform:`translate3d(0,${H}px,0)`},A0]));}}
    else{an=run(B,[A1(H+4),A0]).concat(dy>.5?run(P,[A1(dy),A0]):[]);if(box)an=an.concat(run([box],[A1(H),A0]));}
    S._ba=end;an[0].finished.then(end,end);setTimeout(end,BMS+400);});
  if(up&&first&&LS('kp_ca_barh','')!=='1'){SS('kp_ca_barh','1');A().toast('Barre rangée. Pour la revoir : la petite flèche tout en haut, ou la touche H',null,4200);}
}
/* état final, sans que la page lue bouge */
function flip(S,d,up){const pg=S.querySelector('.ca-pages'),t=()=>pg.getBoundingClientRect().top-S.getBoundingClientRect().top+S.scrollTop,y=S.scrollTop,h0=t();S._k231up=up;S.classList.toggle('k231-up',up);const x=window.kcAnnVue&&window.kcAnnVue.X;if(d==='annale'&&x&&x.box)x.box.classList.toggle('k231-up',up);const h1=t();
  if(y>.5){const w=Math.max(0,y+h1-h0);if(Math.abs(S.scrollTop-w)>.5)S.scrollTo({top:w,behavior:'instant'});}if(window.kcAnnVue)window.kcAnnVue.place();}
/* touche H, menu : tout ranger, ou tout remettre */
window.kcBarres=Object.assign(function(){const v=$('ca-viewer');if(!v||!A()||!V())return false;const L=['course','annale'].filter(vis),up=L.some(d=>!A().sc(d)._k231up);set(L,up);return true;},{wire,tab,on:()=>upSet().size>0});
})();
