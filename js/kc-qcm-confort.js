/* =========================================================
   kc-qcm-confort.js — v88 (27 nov. 2026) « retours de la semaine »
   1. Accueil : les QCM quittés en cours restent dans « Objectif du jour » (Reprendre / Oublier).
   2. QCM : le VRAI lecteur Spotify de l'accueil (#sp-topbar, avec « À suivre », volume…) est déplacé dans
      l'en-tête du QCM (l'ancienne copie #kq-sp de kc-qcm-texte.js n'est plus créée) ; panneau ouvert juste dessous.
   3. QCM : bouton « Modifier » (#kq-edit-btn) → choisir ce qui reste dans la barre du haut (kp_qbar_hide).
   4. Sélection de cours en glissant la souris (mode « Sélectionner » des listes de cours).
   5. Statistiques de la matière (#kc-mstats) sur la page d'une matière : niveau de maîtrise, répartition, cours.
   6. Mode Survie : choix des matières / cours (kp_surv_sel).
   7. Sélecteur de fichier : plus de page « grisée » en plein écran (flous coupés pendant le choix, fenêtres
      bloquées réparées au retour).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}};
const scr=()=>document.body.dataset.screen||'';
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const cmp=(a,b)=>typeof _kcNameCmp==='function'?_kcNameCmp(a,b):String(a).localeCompare(String(b),'fr',{numeric:true});
function wrapFn(name,after){
  (function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k88)return;
    const g=function(){const r=f.apply(this,arguments);try{after.call(this,r,arguments);}catch(e){console.warn(name,e);}return r;};
    g._k88=true;Object.keys(f).forEach(k=>{g[k]=f[k];});window[name]=g;})();
}

/* ═════════ 1. Accueil : QCM à reprendre ═════════ */
/* v155 : le même QCM n'est plus montré deux fois (carte du haut + liste) */
function topSame(d){const b=$('resume-banner');return !!(b&&b.style.display==='flex'&&window.kcResSame&&window.kcResSame(J('kcu_resume',null),d));}
const nDone=d=>d.cur+Object.keys(d.picks||{}).length;
function resRow(d){
  const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j';};
  const pct=Math.round(nDone(d)/d.qids.length*100),n=d.left||0;
  return `<div class="khr-row">
      <div class="khr-ring" style="--p:${pct}"><b>${nDone(d)}</b></div>
      <div class="khr-tx"><b title="${esc(d.label)}" translate="no">${esc(d.label||'QCM')}</b><small>${d.folderName?`<span translate="no">${esc(d.folderName)}</span> · `:''}reste ${n} question${n>1?'s':''} sur ${d.qids.length}${d.cur?` · ${d.correct||0} bonne${(d.correct||0)>1?'s':''}`:''} · ${ago(d.savedAt)}</small></div>
      <button type="button" class="kh-btn ${d.old?'kh-btn-s':'kh-btn-p'} khr-go" data-khr="go" data-k="${esc(d.key)}">Reprendre<span class="ms">play_arrow</span></button>
      <button type="button" class="khr-x" data-khr="x" data-k="${esc(d.key)}" title="Oublier ce QCM" aria-label="Oublier ce QCM"><span class="ms">close</span></button>
    </div>`;
}
function homeResumes(){
  if(GOING)return;   /* v232 : une ligne est en train de s'en aller, on redessine après */
  const card=document.querySelector('#screen-home [data-blk="goal"]')||($('kh-resume')&&$('kh-resume').closest('section'));
  if(!card)return;
  let box=$('kh-resumes');
  /* v160 : les QCM dont toutes les questions ont déjà été faites ne sont plus mis en avant (une ligne « déjà faits », fermée) */
  const R=window.kcResSplit?window.kcResSplit():{go:[],old:[]},list=R.go.filter(d=>!topSame(d)).slice(0,3),old=R.old.filter(d=>!topSame(d));
  if(!list.length&&!old.length){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id='kh-resumes';box.className='kh-resumes';const r=$('kh-resume');if(r)r.after(box);else card.appendChild(box);}
  old.forEach(d=>{d.old=true;});
  box.innerHTML=(list.length?`<div class="khr-t"><span class="ms">history</span>QCM laissé${list.length>1?'s':''} en cours</div>`+list.map(resRow).join(''):'')
    +(old.length?`<button type="button" class="khr-more" data-khr="old" aria-expanded="${OLDO}"><span class="ms">${OLDO?'expand_less':'task_alt'}</span>${old.length} QCM en pause que tu as déjà fait${old.length>1?'s':''}</button>${OLDO?`<div class="khr-old">${old.map(resRow).join('')}<button type="button" class="khr-more khr-all" data-khr="oldx"><span class="ms">delete_sweep</span>Tout oublier</button></div>`:''}`:'');
}
let OLDO=false,GOING=0;
/* v232 : la ligne (ou tout le bloc si c'était la seule) se replie et le reste de l'accueil remonte en douceur */
function rowOut(row){
  const box=$('kh-resumes'),only=box&&!row.closest('.khr-old')&&box.querySelectorAll(':scope>.khr-row').length===1&&!box.querySelector('.khr-more'),el=only?box:row;
  if(!window.kcFold){row.remove();homeResumes();return;}
  GOING++;
  /* il y en avait un autre en attente (3 lignes au plus) : il prend la place en même temps */
  const sh=new Set([...(box||row).querySelectorAll('[data-k]')].map(x=>x.dataset.k)),nx=box&&!row.closest('.khr-old')?window.kcResSplit().go.filter(d=>!topSame(d)).slice(0,3).find(d=>!sh.has(d.key)):null;
  if(nx){const t=document.createElement('template');t.innerHTML=resRow(nx).trim();const n=t.content.firstChild;[...box.querySelectorAll(':scope>.khr-row')].pop().after(n);window.kcFold(n,'pair');}
  window.kcFold(el).then(()=>{GOING--;el.remove();homeResumes();});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-khr]');if(!b)return;const k=b.dataset.k;
  if(b.dataset.khr==='old'){OLDO=!OLDO;homeResumes();return;}
  if(b.dataset.khr==='oldx'){const R=window.kcResSplit().old,q=J('kp_resumes',{});R.forEach(d=>delete q[d.key]);SS('kp_resumes',JSON.stringify(q));OLDO=false;const bx=$('kh-resumes'),el=bx&&(bx.querySelector(':scope>.khr-row')?bx.querySelector('.khr-old'):bx);if(el&&window.kcFold){GOING++;window.kcFold(el).then(()=>{GOING--;el.remove();homeResumes();});}else homeResumes();notify('Retirés de l’accueil','ok');return;}
  if(b.dataset.khr==='go'){if(typeof window.kcResume==='function')window.kcResume(k);return;}
  const o=J('kp_resumes',{});delete o[k];SS('kp_resumes',JSON.stringify(o));
  const row=b.closest('.khr-row');if(row)rowOut(row);else homeResumes();
  notify('QCM retiré de l’accueil','ok');
});
wrapFn('renderHome',()=>setTimeout(homeResumes,60));
new MutationObserver(()=>{if(scr()==='home')setTimeout(homeResumes,80);}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ═════════ 2. Spotify : le vrai lecteur dans l'en-tête du QCM ═════════ */
let SP_HOME=null;
/* v210 : la place de Spotify dans la barre du site = juste après le logo. Avant, on se fiait à son ancien voisin : s'il avait bougé, Spotify repartait tout au bout et les icônes venaient se coller sur « City Work » */
window.kcSpHome=tb=>{const h=document.querySelector('header.topbar'),l=h&&h.querySelector(':scope>.logo');if(!h||!tb)return false;if(l)l.after(tb);else h.prepend(tb);tb.style.removeProperty('order');return true;};
function spMove(){
  const tb=$('sp-topbar');if(!tb)return;
  const tools=document.querySelector('#screen-quiz .kq-tools');
  const old=$('kq-sp');if(old)old.remove();
  if(scr()==='quiz'&&tools){
    if(!SP_HOME&&tb.parentNode&&!tools.contains(tb))SP_HOME={p:tb.parentNode,n:tb.nextSibling};
    const vol=$('kv-qbtn'),ref=vol&&vol.parentNode===tools?vol:tools.querySelector('.kq-chip');
    if(tb.parentNode!==tools||(ref&&tb.nextElementSibling!==ref)){tools.insertBefore(tb,ref||tools.firstChild);}
    tb.classList.add('kq-in');tb.classList.remove('k91-hid');{const p=$('kmu-pill');if(p&&p.nextElementSibling!==tb)tb.before(p);}qoApply();
  }else if(SP_HOME&&tools&&tools.contains(tb)){
    if(!window.kcSpHome(tb))SP_HOME.p.appendChild(tb);{const p=$('kmu-pill');if(p){tb.after(p);p.style.removeProperty('order');}}
    tb.classList.remove('kq-in');tb.style.removeProperty('order');   /* v94 : le rang du QCM ne suit pas Spotify à l'accueil */
  }
}
document.addEventListener('kc-pill',()=>spMove());   /* v224 : la pastille YouTube est aussi dans la barre du QCM, à la place de Spotify */
new MutationObserver(()=>setTimeout(spMove,40)).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
/* le panneau (« À suivre », volume…) s'ouvre juste sous le lecteur, où qu'il soit */
(function panelPos(){
  const p=$('sp-panel');if(!p){setTimeout(panelPos,800);return;}
  /* rangé dans la barre de l'accueil (cachée pendant le QCM) → sorti dans <body> (il est en position fixe) */
  if(p.parentNode!==document.body)document.body.appendChild(p);
  new MutationObserver(()=>{
    if(p.style.display==='none')return;
    if(p.classList.contains('sp-any'))return;const b=$('sp-expand-btn');if(!b)return;const r=b.getBoundingClientRect();if(!r.height)return;
    const top=Math.round(r.bottom+8)+'px';if(p.style.top!==top)p.style.top=top;
  }).observe(p,{attributes:true,attributeFilter:['style','class']});
})();
/* les touches / boutons Spotify du QCM réagissent tout de suite (spotify.js envoie « kc-sp-change ») */

/* ═════════ 3. Barre du haut du QCM : « Modifier » ═════════ */
const QB=[
  ['sp','music_note','Spotify (pochette, lecture, à suivre)'],
  ['voice','volume_up','Lecture à voix haute'],
  ['timer','timer','Minuteur'],
  ['pomo','nest_clock_farsight_analog','Pomodoro'],
  ['ts','format_size','Taille du texte (A− / A+)'],
  ['mus','queue_music','Musique (colle ta playlist)'],
  ['amb','graphic_eq','Sons d’ambiance'],
  ['crs','menu_book','Cours à côté'],
  ['pal','palette','Couleurs du QCM'],
  ['focus','fullscreen','Mode focus'],
];
const QBK='kp_qbar_hide';
/* v231 : le Pomodoro est enlevé au départ ; « +pomo » dans la liste = ajouté par toi */
function qbHidden(){const a=J(QBK,[]),h=Array.isArray(a)?a:[];return h.includes('+pomo')?h.filter(k=>k!=='+pomo'&&k!=='pomo'):h.concat(h.includes('pomo')?[]:'pomo');}
const qbSave=h=>SS(QBK,JSON.stringify(h.includes('pomo')?h.filter(k=>k!=='pomo'):h.concat('+pomo')));
function qbApply(){const h=qbHidden(),b=document.body;QB.concat([['view'],['title'],['prog'],['count'],['score'],['badges'],['mtr'],['mcr'],['mex'],['mxp'],['mfav'],['mboy']]).forEach(([k])=>b.classList.toggle('kqh-'+k,h.includes(k)));}
function qbButton(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t||$('kq-edit-btn'))return;
  const b=document.createElement('button');b.id='kq-edit-btn';b.type='button';b.className='kq-ib kq-edit';
  b.title='Modifier la barre du haut';b.setAttribute('aria-label','Modifier la barre du haut');b.innerHTML='<span class="ms">tune</span>';
  b.addEventListener('click',e=>{e.stopPropagation();qeOn(true);});   /* v224 : re-clic = fini (pris en charge par le clic du mode modification, plus bas) */
  const quit=t.querySelector('.kq-quit');t.insertBefore(b,quit||null);
  qoApply();
}
/* v94 (2 déc. 2026) : on choisit aussi l'ORDRE des éléments (glisser la poignée ⋮⋮), Spotify compris — kp_qbar_order */
const QO=[['view','crop_portrait','Affichage des questions',':scope>#k137-vb'],['sp','music_note','Spotify',':scope>#sp-topbar'],['voice','volume_up','Lecture à voix haute',':scope>#kv-qbtn'],['timer','timer','Minuteur',':scope>.kq-chip'],['pomo','nest_clock_farsight_analog','Pomodoro',':scope>#kq-pomo-btn'],['ts','format_size','Taille du texte (A− / A+)',':scope>#quiz-zoom-ctrl'],['mus','queue_music','Musique (ma playlist)','#kq-mus-btn'],['amb','graphic_eq','Sons d’ambiance','#kq-amb-btn'],['crs','menu_book','Cours à côté','#kq-study-btn'],['pal','palette','Couleurs du QCM',':scope>[onclick*="kcColorsOpen"]'],['focus','fullscreen','Mode focus',':scope>#focus-btn'],['quit','close','Quitter',':scope>.kq-quit']];
/* v140 : éléments hors des boutons (pas déplaçables) : on choisit seulement de les montrer ou non */
const QF=[['title','title','Nom du cours'],['prog','linear_scale','Barre de progression'],['count','tag','Numéro de la question'],['score','check_circle','Bonnes réponses'],['badges','label','Étiquettes (Révision, difficulté, thème)'],['mtr','translate','Traduire la question'],['mcr','menu_book','Voir dans le cours'],['mex','psychology_alt','Expliquer avec l’IA'],['mxp','note_add','Coller une explication'],['mfav','star','Favori'],['mboy','do_not_disturb_on','Boycotter']];
const QLOCK=['quit'];
const QOK='kp_qbar_order';
function qoGet(){const a=J(QOK,[]);const o=(Array.isArray(a)?a:[]).flatMap(k=>k==='media'?['mus','amb','crs']:[k]).filter(k=>QO.some(x=>x[0]===k));QO.forEach((x,i)=>{if(!o.includes(x[0]))o.splice(Math.min(i,o.length),0,x[0]);});return o;}
function qoApply(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t)return;const o=qoGet();
  QO.forEach(([k,,,sel])=>{let el=null;try{el=t.querySelector(sel);}catch(e){}if(el)el.style.order=String(1+o.indexOf(k));});
  {const p=$('kmu-pill');if(p&&p.parentNode===t)p.style.order=String(1+o.indexOf('sp'));}
  const ts2=t.querySelector(':scope>[onclick*="show-ts"]');if(ts2)ts2.style.order=String(1+o.indexOf('ts'));
  const ed=$('kq-edit-btn');if(ed)ed.style.order=String(o[o.length-1]==='quit'?o.length:60);
  fitWatch();kqFit();
  window.dispatchEvent(new Event('kc-qbar'));   /* v223 : la pastille de la voix suit sa place */
}
/* ── v224 : la barre tient toujours en entier (cours à côté, petit écran). Quand la place manque, dans l'ordre : le titre s'en va (jamais coupé),
   puis les textes de la musique, les boutons en plus des lecteurs, le « 100 % », le mot « Quitter » (la croix reste), et enfin la barre défile, Quitter toujours visible ── */
const FITN=6;let FRO=null,FT=null;
function kqFit(){
  const bar=$('kq-bar'),t=bar&&bar.querySelector('.kq-tools');if(!bar||!t||!bar.clientWidth)return;
  const cs=getComputedStyle(bar),W=bar.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),gap=parseFloat(cs.columnGap)||0,
    x=bar.querySelector(':scope>.kq-only-m'),xw=x&&x.offsetWidth?x.offsetWidth+gap:0,ti=innerWidth<=640?96:150,set=n=>{for(let i=1;i<=FITN;i++)bar.classList.toggle('kqf'+i,i<=n);};
  let n=0;for(;n<=FITN;n++){set(n);if(n===FITN)break;if(t.offsetWidth+xw+(n?0:gap+ti)<=W+.5)break;}
}
function fitWatch(){
  const bar=$('kq-bar'),t=bar&&bar.querySelector('.kq-tools');if(!t||FT===t||typeof ResizeObserver!=='function')return;FT=t;
  FRO=new ResizeObserver(kqFit);FRO.observe(bar);const all=()=>{[...t.children].forEach(c=>FRO.observe(c));};all();
  new MutationObserver(()=>{all();kqFit();}).observe(t,{childList:true});
}
window.kcQbarFit=kqFit;
window.kcQbarApply=qoApply;window.kcQbarMenu=b=>qbMenu(b);   /* v141 : aussi depuis Paramètres > QCM */
function qbMenu(btn){
  let m=$('kq-qb-pop');if(m){m.remove();return;}
  m=document.createElement('div');m.id='kq-qb-pop';m.className='kq-qb-pop';m.setAttribute('role','dialog');
  const sw=(k,h)=>`<label class="kqb-sw" title="Montrer / cacher"><input type="checkbox" data-qb="${k}"${h.includes(k)?'':' checked'}><i></i></label>`;
  const draw=()=>{const h=qbHidden(),o=qoGet();
    m.innerHTML=`<div class="kqb-h"><b>Barre du haut</b><small>Glisse une ligne pour changer l’ordre</small></div><div class="kqb-list">`
      +o.map(k=>{const d=QO.find(x=>x[0]===k);
        return `<div class="kqb-r kqb-o" data-k="${k}"><span class="ms kqb-grip" title="Glisser pour ranger">drag_indicator</span><span class="ms">${d[1]}</span><span>${esc(d[2])}</span>${QLOCK.includes(k)?'<small class="kqb-lk">toujours là</small>':sw(k,h)}</div>`;}).join('')
      +`</div><div class="kqb-h kqb-h2"><b>Autour de la question</b></div><div class="kqb-list2">`
      +QF.map(d=>`<div class="kqb-r"><span class="ms">${d[1]}</span><span>${esc(d[2])}</span>${sw(d[0],h)}</div>`).join('')
      +`</div><div class="kqb-f"><button type="button" class="btn btn-g btn-sm" data-qbr>Tout remettre</button><button type="button" class="btn btn-p btn-sm" data-qbx>Terminé</button></div>`;};
  draw();document.body.appendChild(m);
  /* v223 : la hauteur est fixée AVANT de placer la fenêtre (elle dépassait en bas de l'écran : les dernières lignes étaient coupées) */
  m.style.maxHeight=(innerHeight-16)+'px';m.style.overflowY='auto';const r=btn.getBoundingClientRect(),mh=m.offsetHeight;m.style.top=Math.round(Math.max(8,Math.min(r.bottom+8,innerHeight-mh-8)))+'px';m.style.right=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,Math.round(innerWidth-r.right)))+'px';
  m.addEventListener('change',e=>{const i=e.target.closest('[data-qb]');if(!i)return;let h=qbHidden().filter(x=>x!==i.dataset.qb);if(!i.checked)h.push(i.dataset.qb);qbSave(h);qbApply();const c=i.closest('.kqb-chip');if(c)c.classList.toggle('on',i.checked);});
  m.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-qbx]'))m.remove();else if(e.target.closest('[data-qbr]')){SS(QBK,'[]');SS(QOK,'[]');qbApply();qoApply();draw();}});
  /* ranger en glissant la poignée : la barre change en direct */
  m.addEventListener('pointerdown',e=>{
    /* v98 : toute la ligne se glisse, en douceur (kcSortRow, kc-mes-pdf.js) */
    const row=e.target.closest('.kqb-o');if(!row||e.target.closest('label,button')||!window.kcSortRow)return;e.stopPropagation();
    window.kcSortRow(row,e,{axis:'y',done:o=>{SS(QOK,JSON.stringify(o.map(x=>x.dataset.k)));qoApply();}});});
  setTimeout(()=>{const off=e=>{if(!m.contains(e.target)&&e.target!==btn){m.remove();document.removeEventListener('pointerdown',off,true);}};document.addEventListener('pointerdown',off,true);},0);
}
/* ═════════ 3 bis. v223 : « Modifier la barre » comme l'accueil : les boutons frétillent, « − » enlève, « + » ajoute, on glisse pour ranger ═════════
   Ce qu'on voit pendant la modification = exactement la barre de tous les jours (mode simple compris). Mêmes réglages que la liste : kp_qbar_hide, kp_qbar_order, kp_simple_keep. */
let QE=null;
const QT=()=>document.querySelector('#screen-quiz .kq-tools');
const S3=()=>window.kcSimple;
const inQb=k=>!qbHidden().includes(k)&&!(S3()&&S3().hidesKey('quiz',k));
function qeEl(k){const t=QT(),d=QO.find(x=>x[0]===k);if(!t||!d)return null;if(k==='voice'&&document.body.classList.contains('kv-on')){const p=$('kv-pill');return p&&p.classList.contains('own')?p:null;}try{return t.querySelector(d[3]);}catch(e){return null;}}
function qeDeco(){
  const t=QT();if(!QE||!t)return;
  qoGet().forEach(k=>{const el=qeEl(k);if(!el)return;el.dataset.qe=k;if(QLOCK.includes(k)||el.querySelector(':scope>.kc-tb-rm'))return;
    const m=document.createElement('span');m.className='kc-tb-rm';m.dataset.qrm=k;m.title='Enlever de la barre';m.innerHTML='<span class="ms">remove</span>';el.appendChild(m);});
  if(!$('kq-qe-add')){const a=document.createElement('button');a.type='button';a.id='kq-qe-add';a.className='kq-ib';a.title='Ajouter à la barre';a.setAttribute('aria-label','Ajouter à la barre');a.innerHTML='<span class="ms">add</span>';t.appendChild(a);}
}
function qeSave(h){qbSave(h);qbApply();}
function qeRm(k){const S=S3();if(S&&S.byKey('quiz',k))S.pinKey('quiz',k,false);if(inQb(k))qeSave(qbHidden().filter(x=>x!==k).concat(k));
  document.querySelectorAll('[data-qe="'+k+'"]').forEach(e=>{delete e.dataset.qe;const m=e.querySelector(':scope>.kc-tb-rm');if(m)m.remove();});qoApply();qeDeco();qePop(QE&&QE.pop);}
function qeAdd(k){const S=S3();if(qbHidden().includes(k))qeSave(qbHidden().filter(x=>x!==k));if(S&&S.byKey('quiz',k))S.pinKey('quiz',k,true);
  const o=qoGet().filter(x=>x!==k),q=o.indexOf('quit');o.splice(q<0?o.length:q,0,k);SS(QOK,JSON.stringify(o));qoApply();qeDeco();qePop(true);}
/* v225 : ce réglage a-t-il quelque chose à montrer ou à cacher sur la question affichée ? (chaque affichage a ses propres boutons) */
const QS={title:'.kq-mode',prog:'.kq-pbar',count:'#qn,#k137-L .k137-n',score:'#qsc,#k137-L .k225-sc',badges:'.kq-badges>*,#k137-L .k146-oc,#k137-L .k145-th',mtr:'.kq-mini .k138-trw,#k137-L .k210-tr',mcr:'#kq-crs-btn,#k137-L .k145-go',mex:'#k232-ex,#k137-L .k232-xq',mxp:'#k232-no,#k137-L .k232-xn',mfav:'.kq-mini .kq-fav,#k137-L [data-fav]',mboy:'.kq-mini .kq-boy,#k137-L [data-drop]'};
function qfHere(k){const b=document.body,c='kqh-'+k,h=b.classList.contains(c);if(h)b.classList.remove(c);const z=document.querySelector('#screen-quiz'),ok=!!z&&!!QS[k]&&[...z.querySelectorAll(QS[k])].some(e=>e.getClientRects().length&&e.offsetWidth>1);if(h)b.classList.add(c);return ok;}
function qePop(on){
  let p=$('kq-qe-pop');if(QE)QE.pop=!!on;if(!on||!QE){if(p)p.remove();return;}
  const a=$('kq-qe-add'),h=qbHidden(),ph=S3()&&S3().phone(),free=qoGet().filter(k=>!inQb(k)&&!(ph&&!h.includes(k))&&(qeEl(k)||k==='voice'||k==='sp'));if(!p){p=document.createElement('div');p.id='kq-qe-pop';p.className='kh-epop kqe-pop';document.body.appendChild(p);}
  const rw=k=>{const d=QO.find(x=>x[0]===k);return `<button type="button" class="kh-epop-i" data-qadd="${k}"><span class="ms">${d[1]}</span><span>${esc(d[2])}</span><span class="ms kh-epop-p">add</span></button>`;};
  const top=p.scrollTop;
  p.innerHTML=`<div class="kh-epop-t">À ajouter dans la barre</div>${free.length?free.map(rw).join(''):'<p class="kh-epop-e">Tout est déjà dans la barre.</p>'}<div class="kh-epop-t">Autour de la question</div>`
    +QF.map(d=>`<label class="kh-epop-i kqe-l"><span class="ms">${d[1]}</span><span>${esc(d[2])}<small class="k225-no"${qfHere(d[0])?' hidden':''}>pas sur cette question</small></span><span class="kp-switch"><input type="checkbox" data-qf="${d[0]}"${h.includes(d[0])?'':' checked'}><span></span></span></label>`).join('');
  p.style.maxHeight=(innerHeight-16)+'px';const r=a.getBoundingClientRect(),y=Math.max(8,Math.min(r.bottom+10,innerHeight-p.offsetHeight-8));
  p.style.top=Math.round(y)+'px';p.style.left=Math.round(Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.left+r.width/2-p.offsetWidth/2)))+'px';p.scrollTop=top;
}
function qeOn(on){
  const eb=$('kq-edit-btn'),lb=v=>{if(!eb)return;eb.setAttribute('aria-pressed',v?'true':'false');eb.title=v?'Terminer : revenir à la barre normale':'Modifier la barre du haut';eb.setAttribute('aria-label',eb.title);};
  if(!on){if(!QE)return;clearInterval(QE.tm);QE=null;document.body.classList.remove('kqe');lb(false);qePop(false);const t=$('kq-qe-tool'),a=$('kq-qe-add');if(t)t.remove();if(a)a.remove();
    document.querySelectorAll('#screen-quiz [data-qe]').forEach(e=>{delete e.dataset.qe;const m=e.querySelector(':scope>.kc-tb-rm');if(m)m.remove();});return;}
  if(QE||scr()!=='quiz')return;const old=$('kq-qb-pop');if(old)old.remove();
  QE={pop:false,tm:setInterval(qeDeco,400)};document.body.classList.add('kqe');lb(true);qeDeco();
  const t=document.createElement('div');t.id='kq-qe-tool';t.className='kh-etool';
  t.innerHTML=`<span class="ms">open_with</span><span class="kh-etool-t"><b>Modifie ta barre</b><small>« − » enlève, « + » ajoute, glisse pour déplacer</small></span><button type="button" class="btn btn-g" data-qe-r><span class="ms">restart_alt</span>Comme au début</button><button type="button" class="btn btn-p" data-qe-x><span class="ms">check</span>Terminé</button>`;
  document.body.appendChild(t);
}
/* glisser un bouton : il suit la souris, les autres se poussent ; tiré loin sous la barre = enlevé */
function qeDrag(el,e){
  const k=el.dataset.qe,r=el.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top,id=e.pointerId;let gh=null,last='',out=false;
  const mv=v=>{if(v.pointerId!==id)return;v.preventDefault();
    if(!gh){if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<4)return;gh=el.cloneNode(true);gh.classList.add('kh-ghost','kc-tb-ghost');gh.removeAttribute('id');gh.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));Object.assign(gh.style,{width:r.width+'px',height:r.height+'px'});document.body.appendChild(gh);el.classList.add('kh-dragging');qePop(false);}
    gh.style.left=(v.clientX-dx)+'px';gh.style.top=(v.clientY-dy)+'px';const bar=$('kq-bar');out=!QLOCK.includes(k)&&v.clientY>bar.getBoundingClientRect().bottom+70;gh.classList.toggle('kc-tb-out',out);if(out)return;
    const u=document.elementFromPoint(v.clientX,v.clientY),t=u&&u.closest('#screen-quiz [data-qe]');if(!t||t===el)return;const b=t.getBoundingClientRect(),af=v.clientX>b.left+b.width/2,ky=t.dataset.qe+(af?'>':'<');if(ky===last)return;last=ky;
    const o=qoGet().filter(x=>x!==k),i=o.indexOf(t.dataset.qe);if(i<0)return;o.splice(af?i+1:i,0,k);SS(QOK,JSON.stringify(o));qoApply();};
  const up=v=>{if(v.pointerId!==id)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(gh)gh.remove();el.classList.remove('kh-dragging');if(out)qeRm(k);};
  addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
document.addEventListener('pointerdown',e=>{if(!QE)return;const t=e.target.closest&&e.target;if(!t)return;
  if(QE.pop&&!t.closest('#kq-qe-pop,#kq-qe-add,.kc-tb-rm'))qePop(false);
  if(!t.closest('#kq-bar'))return;e.stopPropagation();if(e.button>0||t.closest('.kc-tb-rm,#kq-qe-add,#kq-edit-btn'))return;e.preventDefault();const el=t.closest('[data-qe]');if(el)qeDrag(el,e);},true);
document.addEventListener('click',e=>{if(!QE)return;const t=e.target;if(!t.closest)return;
  if(t.closest('[data-qe-x]')){qeOn(false);return;}
  if(t.closest('#kq-edit-btn')){e.preventDefault();e.stopPropagation();qeOn(false);return;}
  if(t.closest('[data-qe-r]')){SS(QBK,'[]');SS(QOK,'[]');const S=S3();if(S)['view','voice','amb','pal','edit','mus'].forEach(k=>S.pinKey('quiz',k,false));qbApply();qoApply();document.querySelectorAll('#screen-quiz [data-qe]').forEach(x=>{const m=x.querySelector(':scope>.kc-tb-rm');if(m)m.remove();});qeDeco();qePop(QE.pop);return;}
  const a=t.closest('[data-qadd]');if(a){qeAdd(a.dataset.qadd);return;}
  if(!t.closest('#kq-bar'))return;e.preventDefault();e.stopPropagation();const m=t.closest('[data-qrm]');if(m)qeRm(m.dataset.qrm);else if(t.closest('#kq-qe-add'))qePop(!QE.pop);},true);
document.addEventListener('change',e=>{const i=QE&&e.target.closest&&e.target.closest('[data-qf]');if(!i)return;const h=qbHidden().filter(x=>x!==i.dataset.qf);if(!i.checked)h.push(i.dataset.qf);qeSave(h);const r=i.closest('.kqe-l'),o=r&&r.querySelector('.k225-no');if(o)o.hidden=qfHere(i.dataset.qf);},true);
document.addEventListener('keydown',e=>{if(QE&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(QE.pop)qePop(false);else qeOn(false);}},true);
window.kcQbarEdit=qeOn;
window.kcQf={list:QF,def:[],off:()=>qbHidden().filter(k=>QF.some(d=>d[0]===k)),set:L=>{qeSave(qbHidden().filter(k=>!QF.some(d=>d[0]===k)).concat(L.filter(k=>QF.some(d=>d[0]===k))));}};   /* v235 : « Autour de la question » aussi dans le panneau Personnaliser (kc-personnaliser.js) */
qbApply();
new MutationObserver(()=>{if(scr()!=='quiz')qeOn(false);if(scr()==='quiz')setTimeout(qbButton,80);else{const m=$('kq-qb-pop');if(m)m.remove();}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ═════════ 4. Sélectionner plusieurs cours en glissant ═════════ */
const LIST_SEL='#courses-list .ci,#subfolder-list .ci';
function ciId(ci){const cb=ci&&ci.querySelector('input[id^="cb-"]');return cb?cb.id.slice(3):null;}
function selMode(){try{return !!_courseSelectMode;}catch(e){return false;}}
function isSel(id){try{return _selectedCourses.has(id);}catch(e){return false;}}
function mark(ci,on){if(ci)ci.classList.toggle('kcsel',on);}
function setSel(id,want,ci){if(isSel(id)!==want&&typeof toggleCourseSelect==='function')toggleCourseSelect(id);mark(ci,isSel(id));}
wrapFn('toggleCourseSelect',(r,a)=>{const cb=$('cb-'+a[0]);if(cb)mark(cb.closest('.ci'),isSel(a[0]));});
let DS=null,SWALLOW=0,ASCR=0;
document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!selMode())return;
  const ci=e.target.closest(LIST_SEL);if(!ci)return;const id=ciId(ci);if(!id)return;
  DS={start:ci,id,want:!isSel(id),moved:false,y:e.clientY};
},true);
document.addEventListener('pointermove',e=>{
  if(!DS)return;
  if(!DS.moved&&Math.abs(e.clientY-DS.y)<6)return;
  const el=document.elementFromPoint(e.clientX,e.clientY),ci=el&&el.closest(LIST_SEL);
  if(!DS.moved){DS.moved=true;document.body.classList.add('kc-dragsel');try{getSelection().removeAllRanges();}catch(_){}setSel(DS.id,DS.want,DS.start);}
  if(ci){const id=ciId(ci);if(id)setSel(id,DS.want,ci);}
  /* défilement automatique près des bords */
  cancelAnimationFrame(ASCR);const edge=70,dy=e.clientY<edge?-(edge-e.clientY)/4:e.clientY>innerHeight-edge?(e.clientY-innerHeight+edge)/4:0;
  if(dy){const loop=()=>{if(!DS)return;scrollBy(0,dy);ASCR=requestAnimationFrame(loop);};ASCR=requestAnimationFrame(loop);}
},true);
function dsEnd(){if(DS&&DS.moved){SWALLOW=Date.now();}cancelAnimationFrame(ASCR);DS=null;document.body.classList.remove('kc-dragsel');}
document.addEventListener('pointerup',dsEnd,true);document.addEventListener('pointercancel',dsEnd,true);
document.addEventListener('click',e=>{if(SWALLOW&&Date.now()-SWALLOW<400&&e.target.closest(LIST_SEL)){e.stopPropagation();e.preventDefault();SWALLOW=0;}},true);
document.addEventListener('selectstart',e=>{if(DS||(selMode()&&e.target.closest&&e.target.closest(LIST_SEL)))e.preventDefault();},true);
/* la carte sélectionnée reste en couleur après un nouveau rendu */
function markAll(){if(!selMode())return;document.querySelectorAll(LIST_SEL).forEach(ci=>{const id=ciId(ci);if(id)mark(ci,isSel(id));});}
wrapFn('renderMatiere',markAll);wrapFn('renderSubFolder',markAll);

/* ═════════ 5. Statistiques de la matière ═════════ */
const COLS={acquired:'#22C55E',easy:'#A3E635',medium:'#F59E0B',hard:'#EF4444',new:'color-mix(in srgb,var(--kc-ink-2) 28%,transparent)'};
const LBL={acquired:'Acquises',easy:'Faciles',medium:'Moyennes',hard:'Difficiles',new:'Jamais vues'};
const ORDER=['acquired','easy','medium','hard','new'];
const LEVELS=[[0,'Débutant','#EF4444'],[20,'En progrès','#F97316'],[40,'Intermédiaire','#F59E0B'],[60,'Solide','#84CC16'],[80,'Maîtrisé','#22C55E']];
function levelOf(p){let l=0;LEVELS.forEach((x,i)=>{if(p>=x[0])l=i;});return l;}
function statOf(qs){
  const gd=typeof getDiff==='function'?getDiff:()=>'new',dd=G('diffData',{})||{},qst=G('questionStats',{})||{};
  const cnt={acquired:0,easy:0,medium:0,hard:0,new:0};let at=0,er=0,last=0,time=0,due=0,asked=0,qa=0,qc=0;const now=Date.now();
  qs.forEach(q=>{
    const g=gd(q.id);cnt[g in cnt?g:'new']++;
    const d=dd[q.id];if(d&&d.attempts){at+=d.attempts;er+=d.errors||0;const t=d.lastDate?Date.parse(d.lastDate):0;if(t>last)last=t;
      if(d.nextReview){const nr=Date.parse(d.nextReview);if(!isNaN(nr)&&nr<=now)due++;}}
    const s=qst[q.id];if(s){if(s.lastAskedAt>last)last=s.lastAskedAt;(s.responseTimes||[]).forEach(v=>{if(v>0&&v<1800)time+=v;});
      if(s.timesAsked>0){if(g==='new')asked++;qa+=s.timesAsked;qc+=s.timesCorrect||0;}}
  });
  const n=qs.length,seen=Math.min(n,n-cnt.new+asked);
  const rate=at?Math.round((1-er/at)*100):qa?Math.round(qc/qa*100):null;
  const M=window.kcStatQs?kcStatQs(qs):qs,mk=M===qs?cnt.acquired+cnt.easy+cnt.medium:M.filter(q=>/^(acquired|easy|medium)$/.test(gd(q.id))).length;   /* v138 : sans les cours « pas comptés » */
  return {n,cnt,seen,mast:n?Math.round(mk/M.length*100):0,rate,last,time,due};
}
function fmtTime(s){s=Math.round(s);if(s<60)return s?s+' s':'—';const m=Math.round(s/60);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+String(r).padStart(2,'0'):'');}
function agoTxt(t){if(!t)return 'jamais';const d=Math.floor((Date.now()-t)/864e5);return d<=0?'aujourd’hui':d===1?'hier':d<30?'il y a '+d+' j':'il y a '+Math.floor(d/30)+' mois';}
function ringSVG(p,col,size,sw){
  const r=size/2-sw/2-1,C=2*Math.PI*r,l=Math.max(0,Math.min(100,p))/100*C;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--kc-surface-2)" stroke-width="${sw}"/>${l<.5?'':`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${l.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size/2} ${size/2})" class="kms-arc"/>`}</svg>`;
}
const MSK='kp_mstat';
function mstats(){
  const sc=$('screen-matiere');if(!sc||scr()!=='matiere')return;
  const fid=G('curF',null),f=(G('folders',[])||[]).find(x=>x.id===fid);
  let box=$('kc-mstats');
  if(!f){if(box)box.remove();return;}
  const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
  const cs=(G('courses',[])||[]).filter(c=>c.folderId===fid),qsAll=(G('questions',[])||[]).filter(q=>!boy(q.id));
  const byC={};qsAll.forEach(q=>{(byC[q.courseId]||(byC[q.courseId]=[])).push(q);});
  const all=[].concat(...cs.map(c=>byC[c.id]||[]));
  if(!all.length){if(box)box.remove();return;}
  if(!box){box=document.createElement('section');box.id='kc-mstats';box.className='kms';const list=$('courses-list');list.parentNode.insertBefore(box,list);}
  const cfg=Object.assign({open:true,sort:'az'},J(MSK,{}));
  const S=statOf(all),lv=levelOf(S.mast),L=LEVELS[lv],nx=LEVELS[lv+1];
  const need=nx?Math.max(0,Math.ceil(nx[0]*S.n/100)-(S.cnt.acquired+S.cnt.easy)):0;
  const crs=cs.map(c=>({c,...statOf(byC[c.id]||[])})).filter(x=>x.n>0);
  if(cfg.sort==='weak')crs.sort((a,b)=>a.mast-b.mast||cmp(a.c.name,b.c.name));else crs.sort((a,b)=>cmp(a.c.name,b.c.name));
  const pc=k=>S.n?Math.round(S.cnt[k]/S.n*100):0;
  const kpi=(ic,v,l,sub)=>`<div class="kms-k"><span class="ms">${ic}</span><b>${v}</b><small>${l}</small>${sub?`<em>${sub}</em>`:''}</div>`;
  /* v89 : petite case (comme un cours / un dossier) ; tout le détail s'ouvre dans une fenêtre */
  box.className='kms kms-mini';
  box.style.setProperty('--lv',L[2]);
  box.innerHTML=`<button type="button" class="kms-h" data-ms="tog" title="Voir les statistiques de la matière">
      <span class="kms-mring">${ringSVG(S.mast,L[2],44,5)}<b>${S.mast}<small>%</small></b></span>
      <span class="kms-ht"><b>Statistiques</b><small><strong style="color:${L[2]}">${L[1]}</strong> · ${S.rate!=null?S.rate+' % de réussite dans cette matière':'pas encore de réponse'}</small></span>
      <span class="ms kms-chev">chevron_right</span></button>`;
  const hardN=S.cnt.hard||0,newN=S.cnt.new||0;
  const dlgHTML=`<div class="kms kms-in" style="--lv:${L[2]}">    <div class="kms-b">
      <div class="kms-top">
        <div class="kms-ring">${ringSVG(S.mast,L[2],132,12)}<div><b>${S.mast}<small>%</small></b><span>maîtrisé</span></div></div>
        <div class="kms-lv">
          <small>Niveau de maîtrise</small>
          <b style="color:${L[2]}">${L[1]}</b>
          <div class="kms-steps">${LEVELS.map((x,i)=>`<i class="${i<=lv?'on':''}" style="${i<=lv?'background:'+x[2]:''}" title="${esc(x[1])} (dès ${x[0]} %)"></i>`).join('')}</div>
          <div class="kms-stepl">${LEVELS.map((x,i)=>`<span class="${i===lv?'on':''}">${esc(x[1])}</span>`).join('')}</div>
          <p>${nx?`Encore <b>${need} question${need>1?'s':''}</b> à passer en « facile » pour atteindre <b>${esc(nx[1])}</b>.`:'Bravo, tu maîtrises cette matière. Continue les révisions pour ne pas oublier.'}</p>
        </div>
        <div class="kms-kpis">
          ${kpi('visibility',`${nf(S.seen)}<small>/${nf(S.n)}</small>`,'questions vues',S.n?Math.round(S.seen/S.n*100)+' %':'')}
          ${kpi('check_circle',S.rate!=null?S.rate+' %':'—','de réussite',S.rate!=null?(S.rate>=75?'très bien':S.rate>=55?'correct':'à renforcer'):'')}
          ${kpi('schedule',fmtTime(S.time),'de révision','dernière : '+agoTxt(S.last))}
          ${kpi('event_repeat',nf(Math.min(S.due,DUE_MAX)),'à revoir aujourd’hui',S.due>DUE_MAX?'les plus urgentes · '+nf(S.due-DUE_MAX)+' pour les jours suivants':S.cnt.hard?S.cnt.hard+' difficile'+(S.cnt.hard>1?'s':''):'')}
        </div>
      </div>
      <div class="kms-dist">
        <div class="kms-bar">${ORDER.map(k=>S.cnt[k]?`<i style="flex:${S.cnt[k]};background:${COLS[k]}" data-ktip="${LBL[k]} : ${S.cnt[k]} (${pc(k)} %)"></i>`:'').join('')}</div>
        <div class="kms-leg">${ORDER.map(k=>`<span class="${S.cnt[k]?'':'zero'}"><i style="background:${COLS[k]}"></i>${LBL[k]}<b>${nf(S.cnt[k])}</b><em>${pc(k)} %</em></span>`).join('')}</div>
      </div>
      <div class="kms-ch"><b>Par cours</b><span class="kms-seg"><button type="button" data-ms="az" class="${cfg.sort!=='weak'?'on':''}">A → Z</button><button type="button" data-ms="weak" class="${cfg.sort==='weak'?'on':''}">À travailler d’abord</button></span></div>
      <div class="kms-crs">${crs.map(x=>{const l2=LEVELS[levelOf(x.mast)];return `<div class="kms-c">
        <span class="kms-cn" title="${esc(x.c.name)}">${esc(x.c.name)}</span>
        <span class="kms-cbar">${ORDER.map(k=>x.cnt[k]?`<i style="flex:${x.cnt[k]};background:${COLS[k]}"></i>`:'').join('')}</span>
        <b class="kms-cp" style="color:${x.seen?l2[2]:'var(--kc-ink-2)'}">${x.seen?x.mast+' %':'—'}</b>
        <span class="kms-cr">${x.rate!=null?x.rate+' % réussite':'jamais fait'}</span>
        <span class="kms-cl" style="--c:${l2[2]}">${x.seen?esc(l2[1]):'Nouveau'}</span>
        <button type="button" class="kms-go" data-ms="open" data-id="${x.c.id}" title="Ouvrir ce cours" aria-label="Ouvrir ${esc(x.c.name)}"><span class="ms">chevron_right</span></button>
      </div>`;}).join('')}</div>
      <div class="kms-acts">
        ${hardN?`<button type="button" class="btn btn-p" data-ms="hard"><span class="ms">local_fire_department</span>Réviser les difficiles <em>${nf(hardN)}</em></button>`:''}
        ${newN?`<button type="button" class="btn btn-g" data-ms="new"><span class="ms">fiber_new</span>Découvrir les nouvelles <em>${nf(newN)}</em></button>`:''}
        ${S.due?`<button type="button" class="btn btn-g" data-ms="due"><span class="ms">event_repeat</span>À revoir aujourd’hui <em>${nf(Math.min(S.due,DUE_MAX))}</em></button>`:''}
      </div>
    </div></div>`;
  MS_LAST={html:dlgHTML,f,title:f.name};
  const d=$('kms-dlg');if(d){const b2=d.querySelector('.kc-dlg-b');if(b2)b2.innerHTML=dlgHTML;}
}
let MS_LAST=null;
const DUE_MAX=20;   /* v89 : comme « Ta révision du jour » — 20 questions au plus par jour, les plus en retard d'abord */
function msOpen(){
  mstats();if(!MS_LAST||typeof window.kcDlg!=='function')return;
  const D=window.kcDlg({icon:'monitoring',title:'Statistiques · '+MS_LAST.title,sub:'Ta maîtrise, ta réussite et ce qu’il reste à revoir',body:MS_LAST.html,foot:false});
  D.el.id='kms-dlg';D.el.classList.add('kms-dlgbg');
}
function msLaunch(kind){
  const fid=G('curF',null);if(!fid)return;
  const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
  const cids=new Set((G('courses',[])||[]).filter(c=>c.folderId===fid).map(c=>c.id));
  const today=new Date().setHours(0,0,0,0);
  let qs=(G('questions',[])||[]).filter(q=>cids.has(q.courseId)&&!boy(q.id));
  const gd=q=>typeof getDiff==='function'?getDiff(q.id):'new';
  if(kind==='hard')qs=qs.filter(q=>gd(q)==='hard');
  else if(kind==='new')qs=qs.filter(q=>gd(q)==='new');
  else{const dd=G('diffData',{})||{},nr=q=>new Date(dd[q.id].nextReview).setHours(0,0,0,0);
    qs=qs.filter(q=>dd[q.id]&&dd[q.id].nextReview&&nr(q)<=today).sort((a,b)=>nr(a)-nr(b)).slice(0,DUE_MAX);}
  if(!qs.length){notify('Aucune question ici','err');return;}
  const dl=$('kms-dlg');if(dl)dl.remove();
  if(typeof shuffle==='function')qs=shuffle(qs.slice());
  qs=qs.slice(0,40);
  try{rBack='matiere';}catch(e){}
  const lbl={hard:'Difficiles',new:'Nouvelles',due:'À revoir'}[kind];
  if(typeof launchS==='function')launchS(qs,lbl+' · '+((G('folders',[])||[]).find(x=>x.id===fid)||{}).name,false,false,kind==='hard',false,false);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('#kc-mstats [data-ms],#kms-dlg [data-ms]');if(!b)return;const a=b.dataset.ms,cfg=Object.assign({open:true,sort:'az'},J(MSK,{}));
  if(a==='tog'){msOpen();return;}else if(a==='az'||a==='weak')cfg.sort=a;
  else if(a==='hard'||a==='new'||a==='due'){msLaunch(a);return;}
  else if(a==='open'){const dl=$('kms-dlg');if(dl)dl.remove();if(typeof openCourse==='function')openCourse(b.dataset.id);return;}
  SS(MSK,JSON.stringify(cfg));mstats();
});
wrapFn('renderMatiere',()=>setTimeout(mstats,0));
new MutationObserver(()=>{if(scr()==='matiere')setTimeout(mstats,60);}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ═════════ 6. Mode Survie : choisir les matières / cours ═════════ */
const SVK='kp_surv_sel';
function survTree(){
  const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
  const byC={};(G('questions',[])||[]).forEach(q=>{if(!boy(q.id))byC[q.courseId]=(byC[q.courseId]||0)+1;});
  const cs=G('courses',[])||[];
  return (G('folders',[])||[]).map(f=>({f,cs:cs.filter(c=>c.folderId===f.id&&byC[c.id]).map(c=>({c,n:byC[c.id]})).sort((a,b)=>cmp(a.c.name,b.c.name))}))
    .filter(x=>x.cs.length).sort((a,b)=>(a.f.type==='annales')-(b.f.type==='annales')||cmp(a.f.name,b.f.name));
}
window.kcSurvivalPick=function(){
  try{if(typeof closeModal==='function'&&$('modal-pm'))closeModal('modal-pm');}catch(e){}
  const T=survTree();if(!T.length){notify('Ajoute d’abord des questions','err');return;}
  const allIds=[].concat(...T.map(x=>x.cs.map(y=>y.c.id))),N={};T.forEach(x=>x.cs.forEach(y=>{N[y.c.id]=y.n;}));
  let saved=J(SVK,null);let sel=new Set(Array.isArray(saved)?saved.filter(id=>N[id]):allIds);if(!sel.size)sel=new Set(allIds);
  const open=new Set();
  const count=()=>[...sel].reduce((a,id)=>a+(N[id]||0),0);
  const body=()=>{const allOn=sel.size===allIds.length;
    return `<div class="ksv">
      <div class="ksv-quick"><button type="button" class="${allOn?'on':''}" data-sv="all"><span class="ms">select_all</span>Toutes les matières</button><button type="button" data-sv="none"><span class="ms">deselect</span>Aucune</button></div>
      <div class="ksv-list">${T.map(x=>{const ids=x.cs.map(y=>y.c.id),k=ids.filter(id=>sel.has(id)).length,n=x.cs.reduce((a,y)=>a+y.n,0),op=open.has(x.f.id);
        return `<div class="ksv-f${op?' open':''}">
          <div class="ksv-fr"><label class="ksv-ck"><input type="checkbox" data-svf="${x.f.id}"${k===ids.length?' checked':''}${k&&k<ids.length?' data-ind="1"':''}><i style="--c:${esc(x.f.color||'var(--kc-primary)')}"></i>
            <span class="ksv-n">${esc(x.f.name)}${x.f.type==='annales'?' <em>annales</em>':''}</span><small>${k&&k<ids.length?k+' / '+ids.length+' cours · ':''}${nf(n)} q.</small></label>
            ${x.cs.length>1?`<button type="button" class="ksv-ex" data-sve="${x.f.id}" aria-label="Choisir les cours"><span class="ms">expand_more</span></button>`:''}</div>
          ${op?`<div class="ksv-cs">${x.cs.map(y=>`<label class="ksv-ck sm"><input type="checkbox" data-svc="${y.c.id}"${sel.has(y.c.id)?' checked':''}><span class="ksv-n">${esc(y.c.name)}</span><small>${y.n} q.</small></label>`).join('')}</div>`:''}
        </div>`;}).join('')}</div></div>`;};
  const D=window.kcDlg({title:'Mode Survie',sub:'3 vies · choisis les matières ou les cours à travailler',icon:'favorite',body:body(),
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok id="ksv-go"></button>',
    onOpen(bg){bg.classList.add('ksv-dlg');
      const sync=()=>{const n=count(),b=bg.querySelector('#ksv-go');b.innerHTML=`<span class="ms">favorite</span>Commencer · ${nf(n)} question${n>1?'s':''}`;b.disabled=n<5;
        bg.querySelectorAll('[data-ind]').forEach(i=>{i.indeterminate=true;});};
      const re=()=>{const b=bg.querySelector('.kc-dlg-b'),s=b.scrollTop;b.innerHTML=body();b.scrollTop=s;sync();};
      sync();
      bg.addEventListener('click',e=>{const q=e.target.closest('[data-sv]');if(q){sel=q.dataset.sv==='all'?new Set(allIds):new Set();re();return;}
        const ex=e.target.closest('[data-sve]');if(ex){const id=ex.dataset.sve;open.has(id)?open.delete(id):open.add(id);re();}});
      bg.addEventListener('change',e=>{const f=e.target.closest('[data-svf]'),c=e.target.closest('[data-svc]');
        if(f){const x=T.find(t=>t.f.id===f.dataset.svf);x.cs.forEach(y=>{f.checked?sel.add(y.c.id):sel.delete(y.c.id);});re();}
        else if(c){c.checked?sel.add(c.dataset.svc):sel.delete(c.dataset.svc);re();}});},
    onOk(){
      const ids=[...sel],set=new Set(ids);
      const avail=(G('questions',[])||[]).filter(q=>set.has(q.courseId)&&!(typeof isBoycotted==='function'&&isBoycotted(q.id)));
      if(avail.length<5){notify('Choisis au moins 5 questions','err');return false;}
      SS(SVK,JSON.stringify(ids.length===allIds.length?null:ids));
      let label='Mode Survie';
      if(ids.length<allIds.length){const fs=T.filter(x=>x.cs.some(y=>set.has(y.c.id)));
        if(ids.length===1){const c=(G('courses',[])||[]).find(x=>x.id===ids[0]);label+=' · '+(c?c.name:'1 cours');}
        else if(fs.length===1)label+=' · '+fs[0].f.name+(fs[0].cs.every(y=>set.has(y.c.id))?'':' ('+ids.length+' cours)');
        else label+=' · '+fs.length+' matières';}
      try{rBack='home';}catch(e){}
      const endless=[];for(let i=0;i<Math.max(100,avail.length*2);i++)endless.push(avail[Math.floor(Math.random()*avail.length)]);
      if(typeof launchS==='function')launchS(endless,label,false,false,false,true,false);
    }});
  return D;
};
(function hookSurv(){if(typeof window.startSurvival!=='function'){setTimeout(hookSurv,300);return;}if(window.startSurvival._k88)return;
  const f=function(){if(typeof window.kcDlg!=='function')return window.startSurvival._orig.apply(this,arguments);window.kcSurvivalPick();};
  f._k88=true;f._orig=window.startSurvival;window.startSurvival=f;})();

/* ═════════ 7. Choisir un fichier sans « page grisée » ═════════ */
const oClick=HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click=function(){
  if(this.type==='file'){
    const h=document.documentElement,me=this;h.classList.add('kc-picking');
    if(!me.isConnected){me.style.display='none';me.setAttribute('aria-hidden','true');document.body.appendChild(me);
      const rm=()=>setTimeout(()=>{if(me.isConnected)me.remove();},1500);me.addEventListener('change',rm,{once:true});me.addEventListener('cancel',rm,{once:true});setTimeout(rm,120000);}
    const off=()=>setTimeout(()=>{h.classList.remove('kc-picking');repair();},250);
    addEventListener('focus',off,{once:true});me.addEventListener('change',off,{once:true});me.addEventListener('cancel',off,{once:true});
  }
  return oClick.apply(this,arguments);
};
/* une fenêtre restée « à moitié ouverte » (animation jamais lancée pendant que la page était cachée) */
const SEEN=new WeakMap();
function repair(){
  const now=Date.now();
  document.querySelectorAll('.kc-dlg-bg:not(.open),.kbc:not(.open)').forEach(el=>{const t=SEEN.get(el);if(!t){SEEN.set(el,now);return;}if(now-t>1200)el.classList.add('open');});
  document.documentElement.classList.remove('kc-picking');
}
addEventListener('focus',()=>setTimeout(repair,300));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(repair,300);});
document.addEventListener('fullscreenchange',()=>setTimeout(repair,400));
setInterval(()=>{if(document.querySelector('.kc-dlg-bg:not(.open),.kbc:not(.open)'))repair();},1500);

})();
