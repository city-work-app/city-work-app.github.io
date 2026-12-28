/* kc-mode-simple.js — v177 (22 déc. 2026)
   1. MODE SIMPLE (allumé par défaut, kp_simple '0' = tout montrer) : chaque barre garde l'essentiel, le reste est dans « Plus d'outils ».
      Sur téléphone (kcPhone(), content.js) les barres sont encore plus courtes, même sans le mode simple.
      BARS = les boutons de chaque barre : [clé, sélecteur, nom, icône, 's' caché en mode simple · 'p' caché sur téléphone].
      Ajouter un bouton dans une barre → l'ajouter ici. On cache par une feuille de style (#k177-css), jamais en touchant au bouton.
      kp_simple_keep = ceux que l'étudiant garde toujours visibles (« bar:clé »).
   2. Ma ville sur téléphone : quatre boutons + une grille avec tous les autres (cityBar). */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),B=D.body;
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const phone=()=>!!(window.kcPhone&&window.kcPhone());
const simple=()=>LS('kp_simple','1')!=='0';
const keep=()=>{try{const a=JSON.parse(LS('kp_simple_keep','[]'));return Array.isArray(a)?a:[];}catch(e){return [];}};

const T='header.topbar .fr>',Q='#kq-bar .kq-tools ',C='#ca-viewer :is(.ca-top,.ca-side) ',K='#kst .k96-top ',N='#desktop-left .dl-nav>[data-nav=';
const BARS={
  nav:{host:'#desktop-left .dl-nav',title:'Pages',items:[
    ['mindmap',N+'"mindmap"]','Cartes mentales','account_tree','s'],['modes',N+'"modes-hub"]','Quiz et jeux','sports_esports','s'],
    ['partiels',N+'"partiels"]','Mes partiels','school','s'],['outils',N+'"outils"]','Outils','handyman','s'],
    ['house',N+'"house"]','Mon cabinet','work','s'],['profil',N+'"profil-hub"]','Profil','person','s']]},
  top:{host:'header.topbar .fr',title:'Outils',items:[
    ['pomo',T+'[data-tb="pomo"]','Pomodoro','timer','sp'],['mus',T+'[data-tb="mus"]','Musique (tes playlists)','queue_music','p'],['amb',T+'[data-tb="amb"]','Sons d’ambiance','graphic_eq','sp'],
    ['theme',T+'[data-tb="theme"]','Apparence du site','palette','p'],['stats',T+'[data-tb="stats"]','Statistiques','bar_chart','sp'],['keys',T+'[data-tb="keys"]','Raccourcis clavier','keyboard','sp'],
    ['voice',T+'[data-tb="voice"]','Commander à la voix','mic','p'],['profil',T+'[data-tb="profil"]','Mon profil','person','p'],['manage',T+'[data-tb="manage"]','Paramètres','settings','p']]},
  quiz:{host:'#kq-bar .kq-tools',title:'Pendant le QCM',items:[
    ['view',Q+'#k137-vb','Affichage des questions','crop_portrait','sp'],['ts',Q+'#quiz-zoom-ctrl','Taille du texte','format_size','p'],
    ['sp',Q+'#sp-topbar','Spotify','music_note','p'],['voice',Q+'#kv-qbtn','Lire à voix haute','volume_up','sp'],
    ['mus',Q+'#kq-mus-btn','Musique (tes playlists)','queue_music','p'],['amb',Q+'#kq-amb-btn','Sons d’ambiance','graphic_eq','sp'],
    ['pal',Q+'[onclick*="kcColorsOpen"]','Couleurs du QCM','palette','sp'],['focus',Q+'#focus-btn','Plein écran','fullscreen','p'],
    ['edit',Q+'#kq-edit-btn','Modifier la barre','tune','sp']]},
  ca:{host:'#ca-viewer .ca-top',title:'Lecture du PDF',items:[
    ['nav',C+'#k91-nav','Retour / avancer','swap_horiz','sp'],['clock',C+'#k91-clock','Minuteur de lecture','timer','sp'],
    ['mus',C+'#k91-mus','Musique','queue_music','sp'],['amb',C+'#k91-amb','Sons d’ambiance','graphic_eq','sp'],['night',C+'#k91-night','Lecture de nuit','dark_mode','sp'],
    ['zca',C+'#k133-zca','Expliquer une zone','frame_inspect','p'],['find',C+'#k96-cafind','Chercher un mot','search','p'],
    ['hl',C+'#k96-cahl','Cacher les surlignages','format_ink_highlighter','sp'],['dl',C+'#k96-cadl','Télécharger','download','sp'],
    ['legend',C+'.ca-legend','Légende des couleurs','palette','s'],['zoom',C+'.ca-zoom','Zoom','zoom_in','p'],
    ['tune',C+'#k93-tune','Modifier la barre','tune','sp'],['menu',C+'[data-a="menu"]','Options','more_vert','p']]},
  st:{host:'#kst .k96-top',title:'Lecture du cours',items:[
    ['nav',K+'#k96-nav','Retour / avancer','swap_horiz','sp'],['clock',K+'#k96-clock','Minuteur de lecture','timer','sp'],
    ['mus',K+'#k96-mus','Musique','queue_music','sp'],['amb',K+'#k96-amb','Sons d’ambiance','graphic_eq','sp'],['night',K+'#k96-night','Lecture de nuit','dark_mode','sp'],
    ['hl',K+'.kst-hlb','Cacher les surlignages','format_ink_highlighter','sp'],['find',K+'#k96-find','Chercher un mot','search','p'],
    ['dl',K+'#k96-dl','Télécharger','download','sp'],['zoom',K+'#k96-zoom','Zoom','zoom_in','p'],['tune',K+'#k96-tune','Modifier la barre','tune','sp']]}
};
/* sur téléphone : ce qui remplace un groupe de boutons impossible à montrer dans la feuille */
const SPECIAL={
  'quiz:ts':()=>step([['A−',()=>changeQuizZoom(-.1)],['A+',()=>changeQuizZoom(.1)]],()=>{const z=$('zoom-pct');return z?z.textContent:'';}),
  'ca:zoom':()=>zoomRow('.ca-zoom','#ca-zpct,.ca-zpct'),'st:zoom':()=>zoomRow('#k96-zoom','.ca-zpct,button:nth-child(2)'),
  'ca:nav':()=>pair('#k91-back','#k91-fwd'),'st:nav':()=>pair('#k96-back','#k96-fwd')
};
function step(btns,val){return {btns,val};}
function zoomRow(sel,pct){const z=[...D.querySelectorAll(sel)].pop();if(!z)return null;const b=[...z.querySelectorAll('button')];if(b.length<2)return null;
  return step([['−',()=>b[0].click()],['+',()=>b[b.length-1].click()]],()=>{const p=z.querySelector(pct);return p?p.textContent.trim():'';});}
function pair(a,b){return D.querySelector(a)&&D.querySelector(b)?step([['←',()=>D.querySelector(a).click()],['→',()=>D.querySelector(b).click()]],()=>''):null;}

const hiddenIn=(bar,it,ph,si,kp)=>(((it[4].includes('p')&&ph)||(it[4].includes('s')&&si))&&!(kp.includes(bar+':'+it[0])&&!(ph&&it[4].includes('p'))));
function css(){
  let st=$('k177-css');if(!st){st=D.createElement('style');st.id='k177-css';D.head.appendChild(st);}
  const ph=phone(),si=simple(),kp=keep(),S=[];
  for(const b in BARS)for(const it of BARS[b].items)if(hiddenIn(b,it,ph,si,kp))S.push(it[1]+':not(.k177-tmp)');
  st.textContent=S.length?S.join(',\n')+'{display:none!important}':'';
  B.classList.toggle('k177-s',si);B.classList.toggle('k177-m',ph);
  plus();window.dispatchEvent(new Event('kc-qbar'));
}
/* ── les boutons « Plus d'outils » ── */
function mk(tag,id,cls,html,bars){const b=D.createElement(tag);b.id=id;b.className=cls;b.innerHTML=html;if(tag==='button')b.type='button';b.dataset.k177=bars;b.setAttribute('aria-haspopup','dialog');if(tag==='a'){b.tabIndex=0;b.setAttribute('role','button');}return b;}
const some=bar=>{const ph=phone(),si=simple(),kp=keep();return BARS[bar].items.some(i=>hiddenIn(bar,i,ph,si,kp));};
function plus(){
  const nav=D.querySelector(BARS.nav.host),fr=D.querySelector(BARS.top.host);
  if(nav&&!$('k177-nav')){const a=mk('a','k177-nav','k177-nav','<span class="ms">apps</span>Plus d’outils','nav');a.style.order='999';nav.appendChild(a);}
  if(fr&&!$('k177-top')){const b=mk('button','k177-top','ib k177-b','<span class="ms">apps</span>','top');b.dataset.tooltip='Plus d’outils';b.setAttribute('aria-label','Plus d’outils');b.style.order='90';fr.appendChild(b);}
  const q=D.querySelector(BARS.quiz.host);if(q&&!$('k177-quiz')){const b=mk('button','k177-quiz','kq-ib k177-b','<span class="ms">apps</span>','quiz');b.title='Plus d’outils';b.setAttribute('aria-label','Plus d’outils');b.style.order='59';q.insertBefore(b,q.querySelector('.kq-quit'));}
  if(q){const x=q.querySelector('.kq-quit'),y=$('k177-quiz');if(x&&y&&x.style.order&&y.style.order!==x.style.order)y.style.order=x.style.order;}   /* juste avant « Quitter » */
  const c=D.querySelector(BARS.ca.host);if(c&&!$('k177-ca')){const m=c.querySelector('[data-a="menu"]');const b=mk('button','k177-ca','ca-ib k177-b','<span class="ms">apps</span>','ca');b.title='Plus d’outils';b.setAttribute('aria-label','Plus d’outils');b.style.order='98';c.insertBefore(b,m||null);if(window.kcDispo)window.kcDispo.apply();}
  const s=D.querySelector(BARS.st.host);if(s&&!s.querySelector('.k177-b')){const b=mk('button','k177-st','kst-b k177-b','<span class="ms">apps</span>','st');b.title='Plus d’outils';b.setAttribute('aria-label','Plus d’outils');b.style.order='98';s.appendChild(b);}
  for(const [id,bar] of [['k177-nav','nav'],['k177-top','top'],['k177-quiz','quiz'],['k177-ca','ca'],['k177-st','st']]){const b=$(id);if(b)b.classList.toggle('k177-none',bar!=='top'&&!some(bar));}
}
/* ── la fenêtre ── */
let PAN=null,TMP=null;
function close(){if(!PAN)return;const p=PAN;PAN=null;p.bg&&p.bg.remove();p.el.remove();D.querySelectorAll('[data-k177][aria-expanded]').forEach(b=>b.removeAttribute('aria-expanded'));}
function untmp(){if(!TMP)return;const {el,css}=TMP;TMP=null;el.classList.remove('k177-tmp');el.style.cssText=css;}
/* clic sur un bouton caché : il revient un instant, invisible, à la place de « Plus d'outils » → sa fenêtre s'ouvre au bon endroit */
function press(el,at){
  untmp();const r=at.getBoundingClientRect();TMP={el,css:el.style.cssText};el.classList.add('k177-tmp');
  el.style.cssText+=`;position:fixed!important;left:${r.left}px!important;top:${r.top}px!important;width:${r.width}px!important;height:${r.height}px!important;margin:0!important;opacity:0!important;pointer-events:none!important;transition:none!important`;
  const t=el.matches('button,a')?el:el.querySelector('button')||el;
  if(t.id==='sp-topbar'||el.id==='sp-topbar'){if(window.spOpenAt)window.spOpenAt(el);else t.click();}else t.click();
}
D.addEventListener('pointerdown',e=>{if(TMP&&!(PAN&&PAN.el.contains(e.target)))setTimeout(untmp,0);},true);
function rows(bar){
  const st=$('k177-css'),kp=keep(),ph=phone(),si=simple(),out=[];
  if(st)st.disabled=true;   /* un bouton enlevé par l'étudiant ou absent de cet écran n'est pas proposé */
  const see=el=>{for(let x=el;x&&x!==B;x=x.parentElement){if(getComputedStyle(x).display==='none'&&(x===el||x.matches('#sp-topbar')))return false;if(x.matches(BARS[bar].host))break;}return true;};
  for(const it of BARS[bar].items){if(!hiddenIn(bar,it,ph,si,[])&&!hiddenIn(bar,it,ph,si,kp))continue;const el=D.querySelector(it[1]);if(!el||(bar==='quiz'&&ph?B.classList.contains('kqh-'+it[0]):!see(el)&&!(ph&&SPECIAL[bar+':'+it[0]]&&!el.classList.contains('k91-hid')))||(it[0]==='sp'&&!el.textContent.trim()&&!el.querySelector('img')))continue;out.push([it,el]);}
  if(st)st.disabled=false;return out;
}
function open(btn){
  const was=PAN&&PAN.btn===btn;close();if(was)return;untmp();
  const base=btn.dataset.k177,ph=phone();
  const list=base==='top'?(ph||!sideOn()?['top','nav']:['top']):[base];
  const el=D.createElement('div');el.className='k177-pan'+(ph?' sheet':'');el.setAttribute('role','dialog');el.setAttribute('aria-label','Plus d’outils');
  const draw=()=>{const kp=keep();let h='';
    for(const b of list){let R=rows(b);
      if(b==='nav'&&base==='top')R=[...navAll()];
      if(!R.length)continue;
      h+=`${list.length>1?`<div class="k177-t">${BARS[b].title}</div>`:''}<div class="k177-g">`+R.map(([it])=>{const sp=ph&&SPECIAL[b+':'+it[0]]&&SPECIAL[b+':'+it[0]](),pinned=kp.includes(b+':'+it[0]);
        if(sp)return `<div class="k177-r k177-st" data-b="${b}" data-i="${it[0]}"><span class="ms">${it[3]}</span><b>${it[2]}</b><span class="k177-sg">${sp.btns.map((x,i)=>`<button type="button" data-step="${i}" aria-label="${it[2]} ${x[0]}">${x[0]}</button>`).join('<em>'+esc(sp.val())+'</em>')}</span></div>`;
        return `<div class="k177-r" data-b="${b}" data-i="${it[0]}"><button type="button" class="k177-go"><span class="ms">${it[3]}</span><b>${it[2]}</b></button>${ph||b==='nav'&&!simple()?'':`<button type="button" class="k177-pin${pinned?' on':''}" aria-pressed="${pinned}" title="${pinned?'Remettre dans « Plus d’outils »':'Toujours montrer dans la barre'}" aria-label="${pinned?'Remettre dans Plus d’outils':'Toujours montrer '+it[2]}"><span class="ms">keep</span></button>`}</div>`;}).join('')+'</div>';}
    el.innerHTML=`<div class="k177-h"><b>Plus d’outils</b><button type="button" class="k177-x" aria-label="Fermer"><span class="ms">close</span></button></div><div class="k177-bd">${h||(base==='top'?'':'<p class="k177-e">Tout est déjà dans la barre.</p>')}${base==='top'?`<label class="k177-f in"><span class="ms">filter_center_focus</span><span><b>Mode simple</b><small>Moins de boutons à l’écran</small></span><span class="kp-switch"><input type="checkbox" ${simple()?'checked':''}><span></span></span></label>`:''}</div>`;};   /* v213 : l'interrupteur n'est que dans le « Plus d'outils » du haut, toujours là pour pouvoir le rallumer */
  draw();
  let bg=null;if(ph){bg=D.createElement('div');bg.className='k177-bg';bg.addEventListener('click',close);B.appendChild(bg);}
  B.appendChild(el);PAN={el,btn,bg};btn.setAttribute('aria-expanded','true');
  if(!ph){const r=btn.getBoundingClientRect(),side=base==='nav',w=el.offsetWidth,hh=el.offsetHeight;
    const x=side?r.right+10:Math.max(8,Math.min(innerWidth-w-8,r.right-w)),y=side?Math.max(8,Math.min(innerHeight-hh-8,r.top-hh/2)):Math.min(r.bottom+8,Math.max(8,innerHeight-hh-8));
    el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';}
  el.addEventListener('click',e=>{
    if(e.target.closest('.k177-x')){close();return;}
    const r=e.target.closest('.k177-r');if(!r)return;const b=r.dataset.b,k=r.dataset.i;
    const s=e.target.closest('[data-step]');if(s){const sp=SPECIAL[b+':'+k]();if(sp){sp.btns[+s.dataset.step][1]();const em=r.querySelector('em');setTimeout(()=>{if(em)em.textContent=sp.val();},60);}return;}
    const p=e.target.closest('.k177-pin');if(p){let a=keep();const id=b+':'+k;a=a.includes(id)?a.filter(x=>x!==id):a.concat(id);SS('kp_simple_keep',JSON.stringify(a));css();draw();return;}
    const it=b==='nav'&&base==='top'?NAVP.find(x=>x[0]===k):BARS[b].items.find(x=>x[0]===k),t=D.querySelector(it[1]);close();if(!t)return;
    if(b==='nav')t.click();else press(t,btn);});
  el.addEventListener('change',e=>{if(e.target.matches('.k177-f input')){setSimple(e.target.checked,1);close();}});
}
/* sur téléphone la feuille sert aussi de menu : les pages qui ne sont pas en bas de l'écran */
const NAVP=[['aide','#k206-aide','Aide','help'],['qcm',N+'"qcm-hub"]','QCM','quiz'],['ann',N+'"annales-hub"]','Annales','history_edu'],['fc',N+'"all-flashcards"]','Flashcards','style'],['mat',N+'"matieres-hub"]','Mes matières','folder_open']].concat(BARS.nav.items.filter(x=>x[0]!=='profil'));
const sideOn=()=>{const s=$('desktop-left');return !!s&&s.getBoundingClientRect().width>60&&getComputedStyle(s).visibility!=='hidden';};
const navAll=()=>NAVP.filter(x=>D.querySelector(x[1])).map(x=>[x,null]);
/* v205 : tous les interrupteurs « Mode simple » du site restent d'accord (réglages, petit « ? » du profil) ; say = le dire à l'écran */
function setSimple(on,say){SS('kp_simple',on?'1':'0');css();D.querySelectorAll('#k177-set input,#k206-m input').forEach(i=>{i.checked=on;});msSync();
  if(say&&typeof showNotif==='function')showNotif(on?'Mode simple allumé : l’essentiel à l’écran':'Mode simple éteint : tous les boutons sont là','ok');}
/* ── v223 : le mode simple à portée de main, en haut à droite (bouton « a:simple », kc-layout.js) : Oui / Non ── */
let MS=null;
const msSync=()=>{D.querySelectorAll('[data-tb="a:simple"]').forEach(b=>{b.classList.toggle('on',simple());b.setAttribute('aria-pressed',simple());});if(MS)MS.querySelectorAll('[data-ms]').forEach(b=>b.setAttribute('aria-checked',(b.dataset.ms==='1')===simple()));};
function msClose(){if(!MS)return;MS.remove();MS=null;D.querySelectorAll('[data-tb="a:simple"]').forEach(b=>b.removeAttribute('aria-expanded'));}
function msMenu(btn){
  if(MS){msClose();return;}
  const m=MS=D.createElement('div');m.id='kc-ms-pop';m.className='kcms';m.setAttribute('role','dialog');m.setAttribute('aria-label','Mode simple');
  const o=(v,i,t,s)=>`<button type="button" role="radio" data-ms="${v}"><span class="ms">${i}</span><span><b>${t}</b><small>${s}</small></span><span class="ms kcms-ok">check_circle</span></button>`;
  m.innerHTML=`<b class="kcms-h">Mode simple</b><div role="radiogroup" aria-label="Mode simple">${o('1','filter_center_focus','Oui','L’essentiel à l’écran, le reste dans « Plus d’outils »')}${o('0','apps','Non','Tous les boutons sont visibles')}</div>`;
  B.appendChild(m);msSync();btn.setAttribute('aria-expanded','true');const r=btn.getBoundingClientRect();m.style.top=Math.round(r.bottom+8)+'px';m.style.left=Math.round(Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth)))+'px';
  m.addEventListener('click',e=>{const b=e.target.closest('[data-ms]');if(!b)return;const on=b.dataset.ms==='1';if(on!==simple())setSimple(on,1);setTimeout(msClose,160);});
}
D.addEventListener('pointerdown',e=>{if(MS&&!MS.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-tb="a:simple"]')))msClose();},true);
D.addEventListener('keydown',e=>{if(MS&&e.key==='Escape'){e.stopImmediatePropagation();msClose();}},true);
/* v206 : hides('nav'|'top', id) = page ou bouton rangé dans « Plus d'outils » en ce moment ; pin(…, true) = le garder dans la barre */
const itemOf=(bar,id)=>BARS[bar].items.find(x=>x[1].includes('"'+id+'"'));
window.kcSimple={on:simple,set:setSimple,open,menu:msMenu,mark:msSync,redo:()=>css(),
  phone,pinKey(bar,k,on){const id=bar+':'+k,a=keep().filter(x=>x!==id);if(on)a.push(id);SS('kp_simple_keep',JSON.stringify(a));css();},
  byKey(bar,k){const it=BARS[bar].items.find(x=>x[0]===k);return !!it&&hiddenIn(bar,it,phone(),simple(),[]);},   /* rangé d'office (sans compter les boutons épinglés) */
  hidesKey(bar,k){const it=BARS[bar].items.find(x=>x[0]===k);return !!it&&hiddenIn(bar,it,phone(),simple(),keep());},
  hides(bar,id){const it=itemOf(bar,id);return !!it&&hiddenIn(bar,it,phone(),simple(),keep());},
  pin(bar,id,on){const it=itemOf(bar,id);if(!it||!simple()&&on)return;const k=bar+':'+it[0],a=keep().filter(x=>x!==k);if(on)a.push(k);SS('kp_simple_keep',JSON.stringify(a));css();}};
/* v206 : « ? » discret sur la carte du profil (avant : deux lignes en bas du menu) → aide, visite, avis, mode simple */
let QM=null;
function qClose(){if(!QM)return;const m=QM;QM=null;m.classList.remove('open');$('k206-q')&&$('k206-q').setAttribute('aria-expanded','false');setTimeout(()=>m.remove(),140);}
function qOpen(b){
  if(QM){qClose();return;}
  const m=QM=D.createElement('div');m.id='k206-m';m.className='k206-m';m.setAttribute('role','menu');
  const r=(k,i,t)=>`<button type="button" role="menuitem" data-q="${k}"><span class="ms">${i}</span>${t}</button>`;
  m.innerHTML=r('aide','help','Aide et vidéos')+r('tour','explore','Visite guidée')+r('avis','chat_bubble','Donner mon avis')
    +`<label title="Les autres boutons restent dans « Plus d’outils »"><span class="ms">filter_center_focus</span><span>Mode simple<small>Moins de boutons à l’écran</small></span><span class="kp-switch"><input type="checkbox"${simple()?' checked':''}><span></span></span></label>`;
  B.appendChild(m);b.setAttribute('aria-expanded','true');
  const q=b.getBoundingClientRect();m.style.top=Math.round(q.bottom+6)+'px';m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,Math.round(q.left)))+'px';
  requestAnimationFrame(()=>m.classList.add('open'));
  m.addEventListener('change',e=>setSimple(e.target.checked,1));
  m.addEventListener('click',e=>{const x=e.target.closest('[data-q]');if(!x)return;qClose();const k=x.dataset.q;if(k==='tour'){if(window.kcTour)window.kcTour();}else if(window.kcAide)window.kcAide(k==='avis'?'avis':'');});
}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#k206-q');if(b){e.preventDefault();e.stopPropagation();qOpen(b);}},true);
D.addEventListener('pointerdown',e=>{if(QM&&!QM.contains(e.target)&&!(e.target.closest&&e.target.closest('#k206-q')))qClose();},true);
D.addEventListener('keydown',e=>{if(QM&&e.key==='Escape'){e.stopImmediatePropagation();qClose();$('k206-q').focus();}},true);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-k177]');if(b){e.preventDefault();e.stopPropagation();open(b);}},true);
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&PAN){e.stopImmediatePropagation();e.preventDefault();close();}
  else if((e.key==='Enter'||e.key===' ')&&e.target.id==='k177-nav'){e.preventDefault();open(e.target);}},true);
D.addEventListener('pointerdown',e=>{if(PAN&&!PAN.el.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-k177]'))&&!(PAN.bg&&PAN.bg===e.target))close();},true);

/* ── réglage ── */
function setCard(){
  const p=$('mg-panel-settings');if(!p||$('k177-set'))return;const c=D.createElement('div');c.className='settings-card';c.id='k177-set';c.dataset.st='gen';c.style.order='0';
  c.innerHTML=`<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">apps</span><div><div class="settings-card-title">Mode simple</div><div class="settings-card-desc">Moins de boutons à l’écran. Les autres sont dans « Plus d’outils »</div></div></div>
    <div class="k141-sws"><label class="k141-sw"><span><b>Garder seulement l’essentiel</b><small>Éteins-le pour revoir tous les boutons</small></span><span class="kp-switch"><input type="checkbox"${simple()?' checked':''}><span></span></span></label></div>`;
  c.querySelector('input').addEventListener('change',e=>setSimple(e.target.checked));p.prepend(c);
}

/* ── une seule fois : dire où sont passés les boutons ── */
function hint(){
  if(LS('kp_k177_hint','')||!simple()||!LS('kcu_c',''))return;const b=$('k177-top');if(!b||!b.offsetWidth||B.dataset.screen!=='home'||D.querySelector('.modal.open,.klg-bg,.kob-bg,.kln,#kor'))return;
  SS('kp_k177_hint','1');const r=b.getBoundingClientRect(),h=D.createElement('div');h.className='k177-hint';h.setAttribute('role','status');h.innerHTML='<b>Moins de boutons à l’écran</b><p>Les autres sont rangés ici, dans « Plus d’outils ».</p><button type="button">D’accord</button>';
  B.appendChild(h);h.style.top=Math.round(r.bottom+12)+'px';h.style.right=Math.max(10,Math.round(innerWidth-r.right-6))+'px';
  const off=()=>h.remove();h.querySelector('button').addEventListener('click',off);b.addEventListener('click',off,{once:true});setTimeout(off,20000);
}

/* ═════════ Ma ville sur téléphone ═════════ */
function cityBar(){
  const r=$('cty');if(!r)return;const side=r.querySelector('.cty-side');if(!side)return;
  if(!$('k177-cty')){const b=D.createElement('button');b.type='button';b.id='k177-cty';b.setAttribute('aria-label','Tous les boutons de la ville');b.innerHTML='<span class="ms">apps</span><span class="lbl">Plus</span>';side.appendChild(b);
    b.addEventListener('click',e=>{e.stopPropagation();const on=r.classList.toggle('k177-more');b.setAttribute('aria-expanded',on);b.querySelector('.ms').textContent=on?'close':'apps';b.querySelector('.lbl').textContent=on?'Fermer':'Plus';});
    r.addEventListener('click',e=>{if(!r.classList.contains('k177-more')||e.target.closest('#k177-cty,.cty-cam'))return;r.classList.remove('k177-more');b.querySelector('.ms').textContent='apps';b.querySelector('.lbl').textContent='Plus';b.setAttribute('aria-expanded','false');});}
}

function sync(){plus();cityBar();if(B.dataset.screen==='manage')setCard();}
let W=0;const soon=()=>{if(!W)W=setTimeout(()=>{W=0;sync();},60);};
css();setCard();
new MutationObserver(()=>{close();untmp();soon();setTimeout(soon,300);}).observe(B,{attributes:true,attributeFilter:['data-screen']});
/* le lecteur PDF, le panneau cours et la ville sont créés plus tard */
new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1&&(n.id==='ca-viewer'||n.id==='kst')){soon();setTimeout(soon,400);return;}}).observe(B,{childList:true});
setInterval(()=>{const c=$('cty'),k=$('kst'),v=$('ca-viewer');if((c&&!$('k177-cty'))||(k&&k.querySelector('.k96-top')&&!k.querySelector('.k177-b'))||(v&&v.querySelector('.ca-top')&&!$('k177-ca')))sync();},700);
let was=phone();addEventListener('resize',()=>{const p=phone();if(p!==was){was=p;close();untmp();css();if(window.kcQfsReload)window.kcQfsReload();}});
setTimeout(hint,4500);
})();
