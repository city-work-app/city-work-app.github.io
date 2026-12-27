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
function homeResumes(){
  const card=document.querySelector('#screen-home [data-blk="goal"]')||($('kh-resume')&&$('kh-resume').closest('section'));
  if(!card)return;
  let box=$('kh-resumes');
  /* v160 : les QCM dont toutes les questions ont déjà été faites ne sont plus mis en avant (une ligne « déjà faits », fermée) */
  const R=window.kcResSplit?window.kcResSplit():{go:[],old:[]},list=R.go.filter(d=>!topSame(d)).slice(0,3),old=R.old.filter(d=>!topSame(d));
  if(!list.length&&!old.length){if(box)box.remove();return;}
  if(!box){box=document.createElement('div');box.id='kh-resumes';box.className='kh-resumes';const r=$('kh-resume');if(r)r.after(box);else card.appendChild(box);}
  const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j';};
  const row=d=>{
    const pct=Math.round(nDone(d)/d.qids.length*100),n=d.left||0;
    return `<div class="khr-row">
      <div class="khr-ring" style="--p:${pct}"><b>${nDone(d)}</b></div>
      <div class="khr-tx"><b title="${esc(d.label)}" translate="no">${esc(d.label||'QCM')}</b><small>${d.folderName?`<span translate="no">${esc(d.folderName)}</span> · `:''}reste ${n} question${n>1?'s':''} sur ${d.qids.length}${d.cur?` · ${d.correct||0} bonne${(d.correct||0)>1?'s':''}`:''} · ${ago(d.savedAt)}</small></div>
      <button type="button" class="kh-btn ${d.old?'kh-btn-s':'kh-btn-p'} khr-go" data-khr="go" data-k="${esc(d.key)}">Reprendre<span class="ms">play_arrow</span></button>
      <button type="button" class="khr-x" data-khr="x" data-k="${esc(d.key)}" title="Oublier ce QCM" aria-label="Oublier ce QCM"><span class="ms">close</span></button>
    </div>`;};
  old.forEach(d=>{d.old=true;});
  box.innerHTML=(list.length?`<div class="khr-t"><span class="ms">history</span>QCM laissé${list.length>1?'s':''} en cours</div>`+list.map(row).join(''):'')
    +(old.length?`<button type="button" class="khr-more" data-khr="old" aria-expanded="${OLDO}"><span class="ms">${OLDO?'expand_less':'task_alt'}</span>${old.length} QCM en pause que tu as déjà fait${old.length>1?'s':''}</button>${OLDO?`<div class="khr-old">${old.map(row).join('')}<button type="button" class="khr-more khr-all" data-khr="oldx"><span class="ms">delete_sweep</span>Tout oublier</button></div>`:''}`:'');
}
let OLDO=false;
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-khr]');if(!b)return;const k=b.dataset.k;
  if(b.dataset.khr==='old'){OLDO=!OLDO;homeResumes();return;}
  if(b.dataset.khr==='oldx'){const R=window.kcResSplit().old,q=J('kp_resumes',{});R.forEach(d=>delete q[d.key]);SS('kp_resumes',JSON.stringify(q));OLDO=false;homeResumes();notify('Retirés de l’accueil','ok');return;}
  if(b.dataset.khr==='go'){if(typeof window.kcResume==='function')window.kcResume(k);return;}
  const o=J('kp_resumes',{});delete o[k];SS('kp_resumes',JSON.stringify(o));
  const row=b.closest('.khr-row');if(row){row.classList.add('out');setTimeout(homeResumes,200);}else homeResumes();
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
    tb.classList.add('kq-in');tb.classList.remove('k91-hid');qoApply();
  }else if(SP_HOME&&tools&&tools.contains(tb)){
    if(!window.kcSpHome(tb))SP_HOME.p.appendChild(tb);
    tb.classList.remove('kq-in');tb.style.removeProperty('order');   /* v94 : le rang du QCM ne suit pas Spotify à l'accueil */
  }
}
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
  ['ts','format_size','Taille du texte (A− / A+)'],
  ['mus','queue_music','Musique (colle ta playlist)'],
  ['amb','graphic_eq','Sons d’ambiance'],
  ['crs','menu_book','Cours à côté'],
  ['pal','palette','Couleurs du QCM'],
  ['focus','fullscreen','Mode focus'],
];
const QBK='kp_qbar_hide';
function qbHidden(){const a=J(QBK,[]);return Array.isArray(a)?a:[];}
function qbApply(){const h=qbHidden(),b=document.body;QB.concat([['view'],['title'],['prog'],['count'],['score'],['badges'],['mtr'],['mcr'],['mfav'],['mboy']]).forEach(([k])=>b.classList.toggle('kqh-'+k,h.includes(k)));}
function qbButton(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t||$('kq-edit-btn'))return;
  const b=document.createElement('button');b.id='kq-edit-btn';b.type='button';b.className='kq-ib kq-edit';
  b.title='Modifier la barre du haut';b.setAttribute('aria-label','Modifier la barre du haut');b.innerHTML='<span class="ms">tune</span>';
  b.addEventListener('click',e=>{e.stopPropagation();qbMenu(b);});
  const quit=t.querySelector('.kq-quit');t.insertBefore(b,quit||null);
  qoApply();
}
/* v94 (2 déc. 2026) : on choisit aussi l'ORDRE des éléments (glisser la poignée ⋮⋮), Spotify compris — kp_qbar_order */
const QO=[['view','crop_portrait','Affichage des questions',':scope>#k137-vb'],['sp','music_note','Spotify',':scope>#sp-topbar'],['voice','volume_up','Lecture à voix haute',':scope>#kv-qbtn'],['timer','timer','Minuteur',':scope>.kq-chip'],['ts','format_size','Taille du texte (A− / A+)',':scope>#quiz-zoom-ctrl'],['mus','queue_music','Musique (ma playlist)','#kq-mus-btn'],['amb','graphic_eq','Sons d’ambiance','#kq-amb-btn'],['crs','menu_book','Cours à côté','#kq-study-btn'],['pal','palette','Couleurs du QCM',':scope>[onclick*="kcColorsOpen"]'],['focus','fullscreen','Mode focus',':scope>#focus-btn'],['quit','close','Quitter',':scope>.kq-quit']];
/* v140 : éléments hors des boutons (pas déplaçables) : on choisit seulement de les montrer ou non */
const QF=[['title','title','Nom du cours'],['prog','linear_scale','Barre de progression'],['count','tag','Numéro de la question'],['score','check_circle','Bonnes réponses'],['badges','label','Étiquettes (Révision, difficulté, thème)'],['mtr','translate','Traduire la question'],['mcr','my_location','Voir dans le cours'],['mfav','star','Favori'],['mboy','do_not_disturb_on','Boycotter']];
const QLOCK=['quit'];
const QOK='kp_qbar_order';
function qoGet(){const a=J(QOK,[]);const o=(Array.isArray(a)?a:[]).flatMap(k=>k==='media'?['mus','amb','crs']:[k]).filter(k=>QO.some(x=>x[0]===k));QO.forEach((x,i)=>{if(!o.includes(x[0]))o.splice(Math.min(i,o.length),0,x[0]);});return o;}
function qoApply(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t)return;const o=qoGet();
  QO.forEach(([k,,,sel])=>{let el=null;try{el=t.querySelector(sel);}catch(e){}if(el)el.style.order=String(1+o.indexOf(k));});
  const ts2=t.querySelector(':scope>[onclick*="show-ts"]');if(ts2)ts2.style.order=String(1+o.indexOf('ts'));
  const ed=$('kq-edit-btn');if(ed)ed.style.order=String(o[o.length-1]==='quit'?o.length:60);
}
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
  const r=btn.getBoundingClientRect(),mh=m.offsetHeight;m.style.top=Math.round(Math.max(8,Math.min(r.bottom+8,innerHeight-mh-8)))+'px';m.style.maxHeight='calc(100dvh - 16px)';m.style.overflowY='auto';m.style.right=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,Math.round(innerWidth-r.right)))+'px';
  m.addEventListener('change',e=>{const i=e.target.closest('[data-qb]');if(!i)return;let h=qbHidden().filter(x=>x!==i.dataset.qb);if(!i.checked)h.push(i.dataset.qb);SS(QBK,JSON.stringify(h));qbApply();const c=i.closest('.kqb-chip');if(c)c.classList.toggle('on',i.checked);});
  m.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-qbx]'))m.remove();else if(e.target.closest('[data-qbr]')){SS(QBK,'[]');SS(QOK,'[]');qbApply();qoApply();draw();}});
  /* ranger en glissant la poignée : la barre change en direct */
  m.addEventListener('pointerdown',e=>{
    /* v98 : toute la ligne se glisse, en douceur (kcSortRow, kc-mes-pdf.js) */
    const row=e.target.closest('.kqb-o');if(!row||e.target.closest('label,button')||!window.kcSortRow)return;e.stopPropagation();
    window.kcSortRow(row,e,{axis:'y',done:o=>{SS(QOK,JSON.stringify(o.map(x=>x.dataset.k)));qoApply();}});});
  setTimeout(()=>{const off=e=>{if(!m.contains(e.target)&&e.target!==btn){m.remove();document.removeEventListener('pointerdown',off,true);}};document.addEventListener('pointerdown',off,true);},0);
}
qbApply();
new MutationObserver(()=>{if(scr()==='quiz')setTimeout(qbButton,80);else{const m=$('kq-qb-pop');if(m)m.remove();}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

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
