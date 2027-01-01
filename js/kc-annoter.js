/* ═══════════════════════════════════════════════════════════════════════════
   kc-annoter.js — « retours du 1er décembre » (v89, 1er déc. 2026)
   1. Plein écran qui tient : quitter Ma ville en plein écran ne laisse plus un écran gris ; après le choix
      d'un fichier (PDF…) ou un rechargement, le premier clic remet le plein écran.
   2. QCM laissés en cours : oubliés pour de bon (✕, « Nouvelle session »), et plus de QCM « obligatoire »
      quand ses questions ont été supprimées ou remplacées.
   3. Petite pastille du chrono : « QCM en pause » (on la prenait pour une horloge arrêtée), clic = reprendre.
   4. Mes matières : on attrape une matière n'importe où sur sa ligne pour changer l'ordre.
   5. PDF des cours : icône sur les cours qui en ont un, « Voir le PDF » (fenêtre), tuile du cours.
   6. Accueil qui tient dans l'écran (salutation plus discrète, 3e rangée calée sur le bas de l'écran).
   7. Réglages du lecteur de musique (accueil / QCM) : titre, boutons, pochette ronde / arrondie / carrée.
   8. Annoter le PDF à côté du quiz : surligner (texte ou images), gras, souligner, encadrer, stylo, gomme.
      v90 : 18 couleurs + autre couleur, intensité, épaisseur, notes, gomme glissée, rétablir, liste des annotations.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}};
const JS=(k,v)=>SS(k,v==null?null:JSON.stringify(v));
const scr=()=>document.body.dataset.screen||'';
let WN=0;
function wrapFn(name,after,before){
  const tag='_k89w'+(++WN);
  (function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}if(f[tag])return;
    const g=function(){if(before)try{before.apply(this,arguments);}catch(e){console.warn(name,e);}const r=f.apply(this,arguments);if(after)try{after.call(this,r,arguments);}catch(e){console.warn(name,e);}return r;};
    Object.keys(f).forEach(k=>{g[k]=f[k];});g[tag]=true;window[name]=g;})();
}
const getQs=()=>{try{return questions||[];}catch(e){return [];}};
const getCs=()=>{try{return courses||[];}catch(e){return [];}};
const getSess=()=>{try{return session;}catch(e){return null;}};

/* ═════════ 1. Plein écran ═════════ */
const D=document,H=D.documentElement;
const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement||null;
const fsReq=el=>{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return Promise.reject();try{return Promise.resolve(f.call(el));}catch(e){return Promise.reject(e);}};
const fsExit=()=>{const f=D.exitFullscreen||D.webkitExitFullscreen;try{const p=f&&f.call(D);if(p&&p.catch)p.catch(()=>{});}catch(e){}};
let FS_PICK=0,FS_RESTORE=false;
/* v129 : « plein écran sans message » — le message « Pour quitter le plein écran, appuyez sur Échap » vient du navigateur
   à CHAQUE demande de plein écran par le site (impossible à enlever). Réglage kp_fs_soft = '1' : le site ne le demande plus,
   il cache seulement ses menus ; le plein écran de la FENÊTRE (Mac : bouton vert / ⌃⌘F) n'affiche pas ce message.
   Aussi : fenêtre déjà aussi grande que l'écran → inutile de redemander (même rendu, pas de message). */
const IS_MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||'');
const winFull=()=>innerWidth>=screen.width-1&&innerHeight>=screen.height-1;
/* v135 : « remets le plein écran comme avant : F = grand écran » → vrai plein écran par défaut, remis une fois pour tout le monde */
try{if(!localStorage.getItem('kp_k135_fs')){localStorage.setItem('kp_fs_soft','0');localStorage.setItem('kp_k135_fs','1');}}catch(e){}
window.kcFsSoft=()=>LS('kp_fs_soft','0')==='1';
window.kcFsHow=()=>IS_MAC?'le bouton vert en haut à gauche de la fenêtre, ou ⌃ Ctrl + ⌘ Cmd + F':'la touche F11';
function softTip(){if(winFull())return;
  /* v134 : ce message seulement les 2 premières fois (« je suis obligé d'appuyer sur Ctrl Cmd F pour pas qu'il y ait de message ») */
  let n=0;try{n=+(localStorage.getItem('kp_k134_fstip')||0);localStorage.setItem('kp_k134_fstip',String(n+1));}catch(e){}if(n>=2)return;
  notify('Menus cachés. Pour cacher aussi la barre du navigateur, sans message : '+window.kcFsHow(),'info');}
window.kcFsSoftTip=softTip;
/* un élément en plein écran qui disparaît (Ma ville quand on clique sur Accueil) = écran gris → tout le site passe en plein écran */
function fsKeep(){
  if(window.kcFsSoft())return;
  const f=fsEl();if(!f||f===H||f===D.body)return;
  const sc=f.closest&&f.closest('.screen');
  if(f.getClientRects().length&&(!sc||sc.classList.contains('active')))return;   /* encore visible : rien à faire */
  fsReq(H).catch(()=>fsExit());
}
wrapFn('showScreen',()=>{fsKeep();setTimeout(fsKeep,60);},function(id){
  /* avant le changement d'écran (on est encore dans le clic) : si Ma ville est en plein écran, on bascule tout de suite */
  const f=fsEl();if(f&&f!==H&&id!=='city'){fsReq(H).catch(()=>{});}
});
/* le navigateur sort du plein écran quand une fenêtre « Choisir un fichier » s'ouvre (sécurité) : on le remettra */
const oClick=HTMLInputElement.prototype.click;
/* v162 : FS_PICK = heure d'ouverture d'une fenêtre « Choisir un fichier ». On ne remet le plein écran que si c'est ELLE qui l'a fermé (tout de suite après),
   jamais s'il a été quitté par l'utilisateur. Et on le remet APRÈS le clic, seulement si ce clic n'ouvre pas lui-même un choix de fichier :
   avant, le plein écran demandé au début du clic empêchait le navigateur d'ouvrir la fenêtre (« je peux pas ajouter le PDF »). */
let FS_FILE=0;
HTMLInputElement.prototype.click=function(){if(this.type==='file'){FS_FILE=Date.now();if(fsEl())FS_PICK=Date.now();}return oClick.apply(this,arguments);};
D.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('input[type=file],label'),i=t&&(t.tagName==='LABEL'?t.control&&t.control.type==='file':true);if(i){FS_FILE=Date.now();if(fsEl())FS_PICK=Date.now();}},true);
addEventListener('beforeunload',()=>{try{if(fsEl())sessionStorage.setItem('kc_fs_back','1');else sessionStorage.removeItem('kc_fs_back');}catch(e){}});
try{if(sessionStorage.getItem('kc_fs_back')==='1'){FS_RESTORE=true;sessionStorage.removeItem('kc_fs_back');}}catch(e){}
D.addEventListener('fullscreenchange',()=>{
  if(fsEl()){FS_RESTORE=false;return;}
  FS_RESTORE=!!FS_PICK&&Date.now()-FS_PICK<1500;FS_PICK=0;
});
function fsTryRestore(e){
  if(!FS_RESTORE||fsEl())return;
  if(window.kcFsSoft()){FS_RESTORE=false;return;}
  if(e&&e.type==='keydown'&&(e.key==='Escape'||e.key==='f'||e.key==='F'))return;
  clearTimeout(fsTryRestore._t);const t0=Date.now();
  fsTryRestore._t=setTimeout(()=>{if(!FS_RESTORE||fsEl()||FS_FILE>=t0-50||!D.hasFocus())return;FS_RESTORE=false;FS_PICK=0;fsReq(H).catch(()=>{});},350);
}
D.addEventListener('click',fsTryRestore,true);
D.addEventListener('keydown',fsTryRestore,true);
/* la touche F / le bouton plein écran : si on sort exprès, on ne remet rien */
wrapFn('kcFullscreen',null,()=>{FS_RESTORE=false;FS_PICK=0;});

/* ═════════ 2. QCM laissés en cours ═════════ */
const sameQ=(a,b)=>a&&b&&Array.isArray(a.qids)&&Array.isArray(b.qids)&&a.qids.length===b.qids.length&&a.qids.slice().sort().join()===b.qids.slice().sort().join();   /* v155 : en liste, l'ordre change */
function forgetResume(d){
  const o=J('kp_resumes',{});let ch=false;Object.keys(o).forEach(k=>{if(sameQ(o[k],d)){delete o[k];ch=true;}});if(ch)JS('kp_resumes',o);
  const r=J('kcu_resume',null);if(r&&sameQ(r,d)){SS('kcu_resume',null);const b=$('resume-banner');if(b)b.style.display='none';}
  /* le même QCM encore ouvert en mémoire (quitté par le menu) : oublié aussi */
  const s=getSess();if(s&&s.qs&&scr()!=='quiz'&&sameQ({qids:s.qs.map(q=>q&&q.id)},d)){
    try{clearInterval(timerInterval);timerInterval=null;}catch(e){}try{session=null;}catch(e){}
    const tb=$('topbar-timer');if(tb)tb.style.display='none';try{if(typeof updateQuizIndicator==='function')updateQuizIndicator();}catch(e){}}
}
window.kcForgetResume=forgetResume;
/* ✕ « Oublier ce QCM » de l'accueil : la carte « Reprendre » du haut l'oubliait pas */
D.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-khr="x"]');if(!b)return;
  const d=J('kp_resumes',{})[b.dataset.k];if(d){const r=J('kcu_resume',null);if(r&&sameQ(r,d)){SS('kcu_resume',null);const bn=$('resume-banner');if(bn)bn.style.display='none';}}
  setTimeout(()=>{try{if(scr()==='home'&&typeof renderHome==='function')renderHome();}catch(_){}},620);   /* v232 : après l'animation de la ligne qui s'en va */
},true);
/* « Nouvelle session » : on oublie aussi la copie gardée pour le cours */
wrapFn('dismissResume',null,()=>{const r=J('kcu_resume',null);if(r)forgetResume(r);});
/* questions supprimées / remplacées → le QCM en cours n'existe plus */
function pruneResumes(){
  const ids=new Set(getQs().map(q=>q.id));if(!ids.size)return;
  const bad=d=>!d||!Array.isArray(d.qids)||!d.qids.length||d.qids.some(id=>!ids.has(id));
  const o=J('kp_resumes',{});let ch=false;Object.keys(o).forEach(k=>{if(bad(o[k])){delete o[k];ch=true;}});if(ch)JS('kp_resumes',o);
  const r=J('kcu_resume',null);if(r&&bad(r)){SS('kcu_resume',null);const b=$('resume-banner');if(b)b.style.display='none';}
  const s=getSess();
  if(s&&s.qs&&s.qs.length&&scr()!=='quiz'&&s.qs.some(q=>!q||!ids.has(q.id))){
    try{clearInterval(timerInterval);timerInterval=null;}catch(e){}
    try{session=null;}catch(e){}
    const tb=$('topbar-timer');if(tb)tb.style.display='none';
    try{if(typeof updateQuizIndicator==='function')updateQuizIndicator();}catch(e){}
  }
}
window.kcPruneResumes=pruneResumes;
wrapFn('showScreen',(r,a)=>{if(a[0]!=='quiz')setTimeout(pruneResumes,0);},function(id){if(id!=='quiz')pruneResumes();});
wrapFn('saveAll',()=>{clearTimeout(pruneResumes._t);pruneResumes._t=setTimeout(()=>{if(scr()!=='quiz')pruneResumes();},400);});
/* fenêtre Réviser : « Recommencer à zéro » à côté de « Reprendre » */
new MutationObserver(()=>{
  const box=$('mb2-resume');if(!box||box.hidden||box.querySelector('.k89-fresh'))return;
  const btn=box.querySelector('button');if(!btn)return;
  const x=D.createElement('button');x.type='button';x.className='btn btn-g btn-sm k89-fresh';x.title='Oublier ce QCM et repartir de zéro';
  x.innerHTML='<span class="ms">restart_alt</span>Recommencer';
  x.onclick=e=>{e.stopPropagation();let cid=null;try{cid=curC;}catch(_){}const d=cid?J('kp_resumes',{})['c:'+cid]:null;if(d)forgetResume(d);box.hidden=true;
    try{const r=$('kc-course-resume');if(r)r.remove();}catch(_){}notify('C’est reparti de zéro : le QCM laissé en cours est oublié','ok');};
  btn.after(x);
}).observe(D.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
/* page du cours : petite croix pour oublier le QCM laissé en cours */
function courseResumeX(){
  const r=$('kc-course-resume');if(!r||r.querySelector('.k89-rx'))return;
  const x=D.createElement('span');x.className='k89-rx';x.title='Oublier ce QCM laissé en cours';x.setAttribute('role','button');x.innerHTML='<span class="ms">close</span>';
  x.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();let cid=null;try{cid=curC;}catch(_){}const d=cid?J('kp_resumes',{})['c:'+cid]:null;if(d)forgetResume(d);r.remove();
    const go=D.querySelector('#screen-course .kc-main-go');if(go){go.classList.remove('btn-g');go.classList.add('btn-p');}notify('QCM laissé en cours oublié','ok');});
  r.appendChild(x);
}

/* ═════════ 3. Pastille du chrono quand on a quitté l'écran du QCM ═════════ */
function timerPill(){
  const tb=$('topbar-timer');if(!tb)return;
  const s=getSess();
  if(!s||!s.qs||!s.qs.length){if(tb.style.display!=='none'&&scr()!=='quiz')tb.style.display='none';return;}
  if(scr()==='quiz'||tb.style.display==='none')return;
  const mine=tb.querySelector('.k89-tp b');
  const t=mine?mine.textContent:(tb.textContent.match(/\d+:\d{2}/)||[''])[0];
  if(tb.dataset.k89===t+'|'+s.cur&&tb.querySelector('.k89-tp'))return;
  tb.dataset.k89=t+'|'+s.cur;
  const q=s.qs[s.cur]||s.qs[0],c=q?getCs().find(x=>x.id===q.courseId):null,lbl=c?c.name:(s.mode||'QCM');
  tb.innerHTML=`<button type="button" class="k89-tp" title="« ${esc(lbl)} » est en pause à la question ${(s.cur||0)+1} sur ${s.qs.length} (le chrono est arrêté). Clique pour le reprendre."><span class="ms">pause_circle</span><span>QCM en pause</span><em>${(s.cur||0)+1}/${s.qs.length}</em><b>${esc(t)}</b></button>`;
}
D.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.k89-tp')){const s=getSess();if(s&&s.qs&&typeof showScreen==='function')showScreen('quiz');}});
new MutationObserver(()=>{setTimeout(timerPill,0);}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
setInterval(timerPill,1500);

/* ═════════ 4. Mes matières : attraper la ligne entière ═════════ */
D.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.pointerType==='touch')return;
  const item=e.target.closest&&e.target.closest('#matieres-hub-list .matiere-hub-item');if(!item)return;
  if(e.target.closest('button,a,input,.mh-grip'))return;
  const group=item.parentElement;if(!group||group.querySelectorAll('.matiere-hub-item').length<2)return;
  const x0=e.clientX,y0=e.clientY,pid=e.pointerId;let on=false,ph=null,r0=null;
  const move=ev=>{
    if(ev.pointerId!==pid)return;
    if(!on){if(Math.abs(ev.clientY-y0)<6&&Math.abs(ev.clientX-x0)<6)return;
      on=true;r0=item.getBoundingClientRect();ph=D.createElement('div');ph.className='mh-ph';ph.style.height=r0.height+'px';item.after(ph);
      item.classList.add('mh-drag');item.style.width=r0.width+'px';item.style.left=r0.left+'px';item.style.top=r0.top+'px';D.body.classList.add('k89-mhdrag');}
    ev.preventDefault();
    item.style.transform=`translateY(${ev.clientY-y0}px)`;
    let before=null;for(const s2 of group.querySelectorAll('.matiere-hub-item:not(.mh-drag)')){const r=s2.getBoundingClientRect();if(ev.clientY<r.top+r.height/2){before=s2;break;}}
    if(before){if(ph.nextElementSibling!==before)group.insertBefore(ph,before);}else if(group.lastElementChild!==ph)group.appendChild(ph);
    if(ev.clientY<70)scrollBy(0,-12);else if(ev.clientY>innerHeight-50)scrollBy(0,12);
  };
  const up=ev=>{
    if(ev.pointerId!==pid)return;
    removeEventListener('pointermove',move,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);
    if(!on)return;
    ph.replaceWith(item);item.classList.remove('mh-drag');item.style.cssText='';D.body.classList.remove('k89-mhdrag');
    const ids=[...group.querySelectorAll('.matiere-hub-item')].map(x=>x.dataset.fid);
    try{const slots=[];folders.forEach((f,i)=>{if(ids.includes(f.id))slots.push(i);});const byId={};folders.forEach(f=>{byId[f.id]=f;});slots.forEach((slot,k)=>{folders[slot]=byId[ids[k]];});if(typeof saveAll==='function')saveAll();}catch(err){}
    const swallow=ce=>{ce.stopPropagation();ce.preventDefault();};addEventListener('click',swallow,{capture:true,once:true});setTimeout(()=>removeEventListener('click',swallow,true),300);
    notify('Ordre des matières enregistré','ok');
  };
  addEventListener('pointermove',move,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
});

/* ═════════ 5. PDF des cours ═════════ */
const pdfNames=()=>J('kp_study_names',{})||{};
function cidOfRow(el){const m=(el.getAttribute('onclick')||'').match(/(?:openCourse|toggleCourseSelect)\('([^']+)'\)/);return m?m[1]:null;}
async function hasPdf(cid){try{return typeof window.kcStudyHas==='function'?await window.kcStudyHas(cid):false;}catch(e){return false;}}
function rowIcons(){
  const rows=D.querySelectorAll('#courses-list .ci,#subfolder-list .ci');if(!rows.length)return;
  rows.forEach(async row=>{
    const cid=cidOfRow(row);if(!cid)return;
    const has=await hasPdf(cid);const name=row.querySelector('.cname');if(!name)return;
    let ic=name.querySelector('.k89-pdf');
    if(!has){if(ic)ic.remove();return;}
    if(!ic){ic=D.createElement('button');ic.type='button';ic.className='k89-pdf';ic.innerHTML='<span class="ms">picture_as_pdf</span>';name.appendChild(ic);
      ic.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();viewPdf(cid);});}
    const inf=pdfNames()[cid];ic.title=window.kcAnnOfCourse&&window.kcAnnOfCourse(cid)?'Voir ce thème dans le PDF de l’annale':(inf&&inf.n?'PDF du cours : '+inf.n:'Un PDF du cours est ajouté')+' · clique pour le voir';
  });
}
let ROWT=null;
new MutationObserver(ms=>{if(!/^(matiere|subfolder)$/.test(scr()))return;if(ms.some(m=>m.target.id==='courses-list'||m.target.id==='subfolder-list'||(m.target.closest&&m.target.closest('#courses-list,#subfolder-list')))){clearTimeout(ROWT);ROWT=setTimeout(rowIcons,60);}})
  .observe(D.body,{subtree:true,childList:true});
new MutationObserver(()=>{if(/^(matiere|subfolder)$/.test(scr()))setTimeout(rowIcons,120);if(scr()==='course')setTimeout(courseExtras,150);}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
let PDF_URL=null;
async function viewPdf(cid,doc){
  if(!cid)return;
  {const a=window.kcAnnOfCourse&&window.kcAnnOfCourse(cid);if(a){window.kcAnnOpen(a,{cid,doc:doc==='crs'?'crs':'ann'});return;}}   /* v146 : thème d'une annale → sa partie de l'annale, le cours est à un clic */
  const rec=typeof window.kcStudyRec==='function'?await window.kcStudyRec(cid):null;
  const c=getCs().find(x=>x.id===cid);
  if(!rec||!rec.buf){notify('Aucun PDF n’est encore ajouté à ce cours','err');if(typeof window.kcStudyChoosePdf==='function')window.kcStudyChoosePdf(cid);return;}
  if(PDF_URL)try{URL.revokeObjectURL(PDF_URL);}catch(e){}
  PDF_URL=URL.createObjectURL(new Blob([rec.buf],{type:'application/pdf'}));
  const size=rec.size||rec.buf.byteLength,mo=size>=1e6?(size/1e6).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(size/1e3))+' Ko';
  const when=rec.at?new Date(rec.at).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):'';
  const Dg=window.kcDlg({icon:'picture_as_pdf',title:rec.name||'PDF du cours',sub:`Ajouté au cours « ${c?c.name:'?'} »${when?' le '+when:''} · ${mo}`,
    body:`<iframe class="k89-pdfv" src="${PDF_URL}#navpanes=0&view=FitH" title="${esc(rec.name||'PDF')}"></iframe>`,
    foot:`<button class="btn btn-g" data-k89="chg"><span class="ms">upload_file</span>Changer de PDF</button><button class="btn btn-g" data-k89="tab"><span class="ms">open_in_new</span>Ouvrir dans un onglet</button><button class="btn btn-p" data-x>Fermer</button>`});
  Dg.el.classList.add('k89-pdfdlg');
  Dg.el.addEventListener('click',e=>{const b=e.target.closest('[data-k89]');if(!b)return;
    if(b.dataset.k89==='chg'){Dg.close();if(typeof window.kcStudyChoosePdf==='function')window.kcStudyChoosePdf(cid);}
    else if(b.dataset.k89==='tab'){window.open(PDF_URL,'_blank');}});
}
window.kcViewCoursePdf=viewPdf;
/* tuile « PDF du cours » : voir le PDF s'il y en a un (avant : rouvrait toujours « Choisir un fichier ») */
window.kcStudyTile=async function(){let cid=null;try{cid=curC;}catch(e){}if(!cid)return;if(await hasPdf(cid))viewPdf(cid,'crs');else if(typeof window.kcStudyChoosePdf==='function')window.kcStudyChoosePdf(cid);};
/* page d'un thème : « Ordre aléatoire », « Avec le cours à côté » et « Modifier les QCM » rangés sous la flèche du bouton principal */
function goMore(){
  const act=D.querySelector('#screen-course .kf-actions'),go=act&&act.querySelector('.kc-main-go');if(!go)return;
  const opts=[['course-shuffle-btn','shuffle','Ordre aléatoire','Les questions dans le désordre'],['kc-course-study','menu_book','Avec le cours à côté','Le PDF du cours s’affiche à droite'],['kc-course-qe','edit_note','Modifier les QCM','Tout le thème en texte, à corriger']];
  opts.forEach(([id])=>{const b=$(id);if(b)b.classList.add('k89-off');});
  let grp=go.closest('.k89-split');
  if(!grp){grp=D.createElement('span');grp.className='k89-split';go.before(grp);grp.appendChild(go);
    const m=D.createElement('button');m.type='button';m.className='btn k89-more';m.title='Autres façons de réviser';m.setAttribute('aria-label','Autres façons de réviser');m.innerHTML='<span class="ms">expand_more</span>';grp.appendChild(m);
    m.addEventListener('click',e=>{e.stopPropagation();
      let pop=$('k89-go-pop');if(pop){pop.remove();return;}
      pop=D.createElement('div');pop.id='k89-go-pop';pop.className='k89-gopop';
      pop.innerHTML=opts.filter(([id])=>$(id)).map(([id,ic,t,sub])=>`<button type="button" data-go="${id}"><span class="ms">${ic}</span><span><b>${t}</b><small>${sub}</small></span></button>`).join('');
      D.body.appendChild(pop);const r=grp.getBoundingClientRect();pop.style.top=Math.round(r.bottom+6)+'px';pop.style.left=Math.round(Math.min(r.left,innerWidth-290))+'px';
      pop.addEventListener('click',ev=>{const b=ev.target.closest('[data-go]');if(!b)return;pop.remove();const t=$(b.dataset.go);if(t)t.click();});
      setTimeout(()=>D.addEventListener('pointerdown',function o(ev){if(!pop.contains(ev.target)&&!m.contains(ev.target)){pop.remove();D.removeEventListener('pointerdown',o,true);}},true),0);});}
  const m=grp.querySelector('.k89-more');m.classList.toggle('btn-p',go.classList.contains('btn-p'));m.classList.toggle('btn-g',!go.classList.contains('btn-p'));
}
function courseExtras(){
  courseResumeX();goMore();setTimeout(goMore,400);
  const t=$('kc-tile-pdf');if(t&&t.getAttribute('onclick')!=='kcStudyTile()')t.setAttribute('onclick','kcStudyTile()');
  let cid=null;try{cid=curC;}catch(e){}
  const hdr=D.querySelector('#screen-course .kf-meta');if(!hdr||!cid)return;
  hasPdf(cid).then(has=>{
    let chip=$('k89-crs-pdf');
    if(!has){if(chip)chip.remove();return;}
    if(!chip){chip=D.createElement('button');chip.type='button';chip.id='k89-crs-pdf';chip.className='k89-crs-pdf';hdr.appendChild(chip);}
    const inf=pdfNames()[cid];
    chip.innerHTML=`<span class="ms">picture_as_pdf</span><span class="k89-cpn">${esc(inf&&inf.n?inf.n:'PDF du cours')}</span><b>Voir</b>`;
    chip.title='Voir le PDF ajouté à ce cours';chip.onclick=()=>viewPdf(cid,'crs');
    let an=$('k146-crs-ann');const a=window.kcAnnOfCourse&&window.kcAnnOfCourse(cid);
    if(!a){if(an)an.remove();return;}
    if(!an){an=D.createElement('button');an.type='button';an.id='k146-crs-ann';an.className='k89-crs-pdf';chip.before(an);}
    an.innerHTML='<span class="ms">quiz</span><span class="k89-cpn">Annale, ce thème</span><b>Voir</b>';an.title='Voir dans le PDF de l’annale, seulement la partie de ce thème';an.onclick=()=>viewPdf(cid);
    chip.innerHTML=`<span class="ms">menu_book</span><span class="k89-cpn">Cours</span><b>Voir</b>`;chip.title=(inf&&inf.n?inf.n+' · ':'')+'voir le cours';
  });
}
wrapFn('renderCourse',()=>setTimeout(courseExtras,60));

/* ═════════ 6. Accueil qui tient dans l'écran ═════════ */
const FITK='kp_home_fit';
const fitOn=()=>LS(FITK,'1')!=='0'&&innerWidth>=1024;
/* v234 : les cartes du bas (Activité, À renforcer) ne sont plus coupées au milieu par le bord de l'écran : on voit la fin de leur bordure.
   Place reprise dans cet ordre, seulement ce qu'il faut : marges (k234-a), graphique un peu moins haut (130 px au moins), raccourcis sur une ligne (k234-b), graphique 112 px au moins.
   v232 : jamais de texte rapetissé ni de graphique aplati : si l'écran est trop petit, tout garde sa taille normale et la page défile. */
let FH=0;
function homeFit(){
  H.classList.toggle('kh-fit',fitOn());
  const g=$('kh-grid');if(!g)return;const scr=g.closest('.screen')||g;
  g.classList.remove('k234-a','k234-b');g.style.removeProperty('--k234-h');
  if(!fitOn()||D.body.classList.contains('kh-editing')||!g.offsetHeight){FH=g.offsetHeight;return;}
  const y0=scr.getBoundingClientRect().top,max=innerHeight-14,box=()=>[...g.children].filter(e=>e.offsetHeight).map(e=>{const r=e.getBoundingClientRect();return {e,t:r.top-y0,b:r.bottom-y0};});
  /* la rangée coupée par le bas de l'écran, si on en voit déjà un bon morceau */
  const cut=box().filter(x=>x.t<max-150&&x.b>max).map(x=>x.e);
  const over=()=>{const L=box().filter(x=>cut.includes(x.e));return Math.max(...L.map(x=>x.b))-max;},act=cut.length&&g.querySelector('.kh-act');
  const low=m=>{const o=over();if(o<=0||!act||!cut.some(e=>e.contains(act)))return;g.style.setProperty('--k234-h',Math.max(m,Math.floor(act.offsetHeight-o))+'px');};
  if(cut.length){
    const ok=[()=>g.classList.add('k234-a'),()=>low(130),()=>{g.style.removeProperty('--k234-h');g.classList.add('k234-b');},()=>low(112)].some(f=>{f();return over()<=0;});
    if(!ok){g.classList.remove('k234-a','k234-b');g.style.removeProperty('--k234-h');}
  }
  FH=g.offsetHeight;
}
let FT=null;const fitSoon=()=>{clearTimeout(FT);FT=setTimeout(homeFit,90);};
wrapFn('renderHome',fitSoon);
addEventListener('resize',fitSoon);
/* le contenu a changé de taille (QCM laissé en cours enlevé, matières choisies…) */
(function seen(){const g=$('kh-grid');if(!g){setTimeout(seen,700);return;}if(W.ResizeObserver)new W.ResizeObserver(()=>{if(Math.abs(g.offsetHeight-FH)>1)fitSoon();}).observe(g);})();
new MutationObserver(fitSoon).observe(D.body,{attributes:true,attributeFilter:['data-screen','class']});
window.kcHomeFit=function(on){SS(FITK,on?'1':'0');homeFit();};

/* pas de prénom : « Bonsoir · Ajoute ton prénom » au lieu de « Bonsoir Étudiant » */
function helloName(){
  const n=$('kh-name');if(!n)return;
  let real='';try{real=(localStorage.getItem('kp_firstname')||'').trim();const acc=typeof socialProfile==='function'?socialProfile():null;if(!real&&acc&&acc.display_name)real=String(acc.display_name).trim();}catch(e){}
  if(real){n.classList.remove('k89-noname');return;}
  if(n.querySelector('.k89-addname'))return;
  n.classList.add('k89-noname');n.innerHTML='<button type="button" class="k89-addname" title="Ton prénom s’affichera ici et dans ton profil"><span class="ms">edit</span>Ajoute ton prénom</button>';
}
D.addEventListener('click',async e=>{
  if(!(e.target.closest&&e.target.closest('.k89-addname')))return;
  const v=typeof window.kcPrompt==='function'?await window.kcPrompt('Comment tu t’appelles ?','',{ok:'Enregistrer'}):null;
  const t=String(v||'').trim().slice(0,28);if(!t)return;
  SS('kp_firstname',t);try{if(typeof renderHome==='function')renderHome();}catch(_){}
  const n=$('kh-name');if(n){n.classList.remove('k89-noname');n.textContent=t;}notify('Enchanté, '+t+' !','ok');
});
wrapFn('renderHome',()=>setTimeout(helloName,30));
(function watchName(){const n=$('kh-name');if(!n){setTimeout(watchName,500);return;}
  new MutationObserver(()=>{if(!n.querySelector('.k89-addname'))helloName();}).observe(n,{childList:true,characterData:true,subtree:true});helloName();})();

/* ═════════ 7. Réglages du lecteur de musique ═════════ */
const SPK='kp_spui';
const SP_DEF={home:{title:1,like:1,ctl:'all',shape:'rd',size:'m'},quiz:{same:0,title:1,like:1,ctl:'all',shape:'ci',size:'s'}};   /* v171 : like = coche « Titres likés » */
function spCfg(){const o=J(SPK,{});const h=Object.assign({},SP_DEF.home,o.home||{});
  /* v232 : « Cachés » choisi pour l'accueil vaut aussi pour les QCM, tant qu'on n'a pas choisi autre chose dans l'onglet « Pendant les QCM » */
  return {home:h,quiz:Object.assign({},SP_DEF.quiz,{title:h.title,like:h.like},o.quiz||{})};}
/* une fois : ceux qui avaient caché le titre d'un côté le voyaient encore de l'autre */
try{const o=J(SPK,{});if(!o.v232){o.v232=1;if(o.home&&o.home.title===0&&o.quiz&&o.quiz.title===1)delete o.quiz.title;JS(SPK,o);}}catch(e){}
function spApply(){
  const c=spCfg(),b=D.body,q=c.quiz.same?Object.assign({},c.home,{same:1}):c.quiz;
  ['home','quiz'].forEach(k=>{const x=k==='home'?c.home:q,p=k==='home'?'sph':'spq';
    ['t0','lk0','ca','cp','cn','s-ci','s-rd','s-sq','z-s','z-m','z-l'].forEach(s=>b.classList.remove(p+'-'+s));
    if(!x.title)b.classList.add(p+'-t0');
    if(!+x.like)b.classList.add(p+'-lk0');
    b.classList.add(p+'-c'+(x.ctl==='none'?'n':x.ctl==='play'?'p':'a'));   /* « aucun » + mes boutons (body.sph-x, kc-lecteur-raccourcis.js) : seuls les miens restent */
    b.classList.add(p+'-s-'+(x.shape||'rd'));b.classList.add(p+'-z-'+(x.size||'m'));});
  /* titre demandé exprès pendant le QCM : visible même quand la place manque (avant : caché sous 1250 px ou avec le cours à droite) */
  const raw=J(SPK,{}).quiz||{};b.classList.toggle('spq-t1',!!(q.title&&(raw.same||'title' in raw)));
  if(window.kcPR)window.kcPR.draw();
}
/* v220 : lu et écrit par kc-lecteur-raccourcis.js */
window.kcSpUi={cfg:spCfg,set(tab,k,v){const o=J(SPK,{});o[tab]=Object.assign({},o[tab]||{},{[k]:v});if(tab==='quiz')o.quiz.same=0;JS(SPK,o);spApply();}};
spApply();
function spRow(lbl,k,key,opts,cur){return `<div class="k89-sr"><span>${lbl}</span><div class="k89-seg">${opts.map(([v,t,ic])=>`<button type="button" class="${String(cur)===String(v)?'on':''}" data-sp="${k}.${key}" data-v="${v}">${ic?`<span class="ms">${ic}</span>`:''}${t}</button>`).join('')}</div></div>`;}
function spPrev(x){
  const shape=x.shape==='ci'?'50%':x.shape==='sq'?'3px':'9px',sz=x.size==='s'?30:x.size==='l'?44:36;
  return `<div class="k89-spp"><span class="k89-spp-c" style="width:${sz}px;height:${sz}px;border-radius:${shape}"><span class="ms">music_note</span></span>
    ${x.title?'<span class="k89-spp-t"><b>Titre du morceau</b><small>Artiste</small></span>':''}
    ${+x.like?'<span class="ms f k89-spp-lk">check_circle</span>':''}
    ${x.ctl==='none'?'':`<span class="k89-spp-b">${x.ctl==='all'?'<span class="ms">skip_previous</span>':''}<span class="ms k89-pl">pause_circle</span>${x.ctl==='all'?'<span class="ms">skip_next</span>':''}${window.kcPR?window.kcPR.icons(x):''}<span class="ms">expand_more</span></span>`}${x.ctl==='none'&&window.kcPR&&window.kcPR.sel(x).length?`<span class="k89-spp-b">${window.kcPR.icons(x)}</span>`:''}</div>`;
}
function spBody(tab){
  const c=spCfg(),x=tab==='home'?c.home:c.quiz,dis=tab==='quiz'&&x.same;
  const eff=dis?c.home:x;
  return `<div class="k89-sptabs"><button type="button" class="${tab==='home'?'on':''}" data-sptab="home"><span class="ms">home</span>Accueil et PDF</button><button type="button" class="${tab==='quiz'?'on':''}" data-sptab="quiz"><span class="ms">quiz</span>Pendant les QCM</button></div>
    ${spPrev(eff)}
    ${tab==='quiz'?`<label class="k89-sw"><input type="checkbox" data-spsame${x.same?' checked':''}><i></i><span>Le même lecteur que sur l’accueil</span></label>`:''}
    <div class="k89-srs${dis?' dis':''}">
      ${spRow('Titre et artiste','x','title',[[1,'Affichés','visibility'],[0,'Cachés','visibility_off']],x.title)}
      ${spRow('Coche « Titres likés »','x','like',[[1,'Affichée','check_circle'],[0,'Cachée','visibility_off']],+x.like)}
      ${spRow('Boutons','x','ctl',[['all','Tous','skip_next'],['play','Lecture / pause','play_arrow'],['none','Aucun','block']],x.ctl)}
      ${spRow('Pochette','x','shape',[['ci','Ronde','circle'],['rd','Arrondie','rounded_corner'],['sq','Carrée','square']],x.shape)}
      ${spRow('Taille','x','size',[['s','Petite',''],['m','Moyenne',''],['l','Grande','']],x.size)}
    </div>
    <p class="k89-sphint"><span class="ms">info</span>Sans les boutons, passe la souris sur la pochette pour ouvrir le lecteur (morceau suivant, volume, à suivre).</p>${window.kcPR?window.kcPR.body(eff,dis):''}`;
}
window.kcMusicUiOpen=function(tab){
  tab=tab||(scr()==='quiz'?'quiz':'home');
  const Dg=window.kcDlg({icon:'queue_music',title:'Lecteur de musique',sub:'Choisis ce que tu vois sur le site, dans le lecteur de PDF et pendant les QCM',body:spBody(tab),foot:'<button class="btn btn-g" data-sprst>Par défaut</button><button class="btn btn-p" data-x>Terminé</button>',onClose(){if(window.kcPR)window.kcPR.close();}});
  Dg.el.classList.add('k89-spdlg');let cur=tab;
  const redraw=()=>{const b=Dg.el.querySelector('.kc-dlg-b');if(b){const y=b.scrollTop;b.innerHTML=spBody(cur);b.scrollTop=y;}};
  Dg.el.addEventListener('click',e=>{
    if(window.kcPR){const c=spCfg();if(window.kcPR.click(e,cur,cur==='quiz'&&!c.quiz.same?c.quiz:c.home,redraw))return;}
    const t=e.target.closest('[data-sptab]');if(t){cur=t.dataset.sptab;redraw();return;}
    const r=e.target.closest('[data-sprst]');if(r){SS(SPK,null);spApply();redraw();return;}
    const b=e.target.closest('[data-sp]');if(!b)return;
    const o=J(SPK,{}),key=b.dataset.sp.split('.')[1];let v=b.dataset.v;if(key==='title'||key==='like')v=+v;
    o[cur]=Object.assign({},o[cur]||{},{[key]:v});if(cur==='quiz')o.quiz.same=0;else if((key==='title'||key==='like')&&o.quiz)delete o.quiz[key];JS(SPK,o);spApply();redraw();
  });
  Dg.el.addEventListener('change',e=>{if(e.target.matches('[data-spsame]')){const o=J(SPK,{});o.quiz=Object.assign({},o.quiz||{},{same:e.target.checked?1:0});JS(SPK,o);spApply();redraw();}});
};
/* entrées : bouton dans le panneau du lecteur, dans « Modifier la barre » du QCM et carte Paramètres */
function spPanelBtn(){
  const p=$('sp-panel');if(!p||p.querySelector('.k89-spcfg'))return;
  const inner=p.querySelector('.sp-panel-inner')||p;
  const b=D.createElement('button');b.type='button';b.className='k89-spcfg';b.innerHTML='<span class="ms">tune</span>Personnaliser le lecteur';
  b.addEventListener('click',e=>{e.stopPropagation();try{if(typeof spClosePanel==='function')spClosePanel();}catch(_){}window.kcMusicUiOpen();});
  inner.appendChild(b);
}
new MutationObserver(()=>{
  const m=$('kq-qb-pop');if(m&&!m.querySelector('.k89-qbsp')){const f=m.querySelector('.kqb-f');const b=D.createElement('button');b.type='button';b.className='k89-qbsp';b.innerHTML='<span class="ms">queue_music</span>Réglages du lecteur de musique<span class="ms">chevron_right</span>';
    b.addEventListener('click',e=>{e.stopPropagation();m.remove();window.kcMusicUiOpen('quiz');});if(f)m.insertBefore(b,f);else m.appendChild(b);}
  spPanelBtn();
}).observe(D.body,{childList:true});
/* v217 : la carte « Accueil et plein écran » est retirée (note 12) : accueil calé sur l'écran = toujours ; plein écran sans message = Clavier › Quiz */
try{if(localStorage.getItem(FITK)==='0')localStorage.removeItem(FITK);}catch(e){}
setTimeout(spPanelBtn,1500);

/* ═════════ 8. Annoter le PDF du cours (panneau à côté du quiz) ═════════ */
const ANK='kp_study_ann';
/* v94 (2 déc. 2026) : remplacé par l'éditeur de Cours ↔ Annales (kc-pdf-lecteur.js, bouton « Modifier le PDF » du panneau) ; les anciennes annotations y sont reprises. */
const OFF94=true;
/* v90 (1er déc. 2026) : 18 couleurs + « autre couleur », intensité du surlignage (clair → foncé), épaisseur du trait,
   notes (post-it), gomme qu'on peut glisser, rétablir (Ctrl+Maj+Z), réglages retenus (kp_study_ann_cfg),
   surligner plusieurs lignes d'un coup (un rectangle sur un paragraphe → une bande par ligne), liste des annotations. */
const COLS=[['#ffd43b','Jaune'],['#ffe066','Jaune pâle'],['#ffa94d','Orange'],['#ff8787','Rouge'],['#f783ac','Rose'],['#e599f7','Mauve'],
  ['#b197fc','Violet'],['#748ffc','Indigo'],['#74c0fc','Bleu'],['#66d9e8','Turquoise'],['#63e6be','Menthe'],['#69db7c','Vert'],
  ['#a9e34b','Vert pomme'],['#d8f5a2','Vert pâle'],['#ced4da','Gris'],['#868e96','Gris foncé'],['#212529','Noir'],['#c92a2a','Rouge foncé']];
const TOOLS=[['hl','ink_highlighter','Surligner (glisse sur le texte, un paragraphe ou une image)'],['b','format_bold','Mettre en gras'],['u','format_underlined','Souligner'],['box','crop_square','Encadrer'],['pen','draw','Stylo'],['note','sticky_note_2','Ajouter une note (clique à l’endroit voulu)'],['er','ink_eraser','Gomme (clique ou glisse sur une annotation)']];
const ACFG='kp_study_ann_cfg';
const AN=Object.assign({on:false,tool:'hl',col:COLS[0][0],op:.45,w:2,recent:[COLS[0][0],COLS[11][0],COLS[4][0],COLS[8][0],COLS[2][0]]},J(ACFG,{}),{hist:[],fut:[]});
if(AN.tool==='er')AN.tool='hl';
const annCfgSave=()=>JS(ACFG,{tool:AN.tool,col:AN.col,op:AN.op,w:AN.w,recent:AN.recent});
const WIDTHS=[[1.5,'Fin'],[2.5,'Moyen'],[4.5,'Épais']];
function useCol(c){AN.col=c;AN.recent=[c].concat((AN.recent||[]).filter(x=>x!==c)).slice(0,5);annCfgSave();}
const STk=()=>window._kstDebug&&window._kstDebug.ST;
function annAll(){return J(ANK,{})||{};}
function annOf(cid){return (annAll()[cid])||[];}
function annSave(cid,list){const o=annAll();if(list.length)o[cid]=list;else delete o[cid];JS(ANK,o);}
function annBtn(){
  if(OFF94)return;
  const p=$('kst');if(!p)return;const h=p.querySelector('.kst-h');if(!h||h.querySelector('.k89-annb'))return;
  const b=D.createElement('button');b.type='button';b.className='kst-b k89-annb';b.title='Annoter le cours : surligner, gras, souligner, dessiner';b.innerHTML='<span class="ms">edit</span>';
  b.addEventListener('click',e=>{e.stopPropagation();annToggle(!AN.on);});
  const hl=h.querySelector('.kst-hlb');h.insertBefore(b,hl||h.querySelector('[data-st="zoomout"]'));
}
function annBar(){
  const p=$('kst');if(!p)return null;let t=p.querySelector('.k89-tb');
  if(!t){t=D.createElement('div');t.className='k89-tb';const h=p.querySelector('.kst-h');h.after(t);
    t.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-at],[data-ac],[data-aa]');if(!b)return;
      if(b.dataset.at){AN.tool=b.dataset.at;annCfgSave();}else if(b.dataset.ac){useCol(b.dataset.ac);if(AN.tool==='er'||AN.tool==='b')AN.tool='hl';}
      else if(b.dataset.aa==='undo')annUndo();else if(b.dataset.aa==='redo')annRedo();else if(b.dataset.aa==='done')annToggle(false);else if(b.dataset.aa==='clear')annClear();
      else if(b.dataset.aa==='pal'){palOpen(b);return;}else if(b.dataset.aa==='list'){annList(b);return;}
      annBarDraw();annMode();});}
  annBarDraw();return t;
}
function annBarDraw(){
  const t=D.querySelector('#kst .k89-tb');if(!t)return;
  const S=STk(),nAnn=S&&S.cid?annOf(S.cid).length:0,nm=c=>(COLS.find(x=>x[0]===c)||[0,c])[1];
  t.innerHTML=TOOLS.map(([k,ic,n])=>`<button type="button" class="k89-at${AN.tool===k?' on':''}" data-at="${k}" title="${esc(n)}"><span class="ms">${ic}</span></button>`).join('')
    +'<i class="k89-sep"></i>'+(AN.recent||[]).slice(0,5).map(c=>`<button type="button" class="k89-ac${AN.col===c?' on':''}" data-ac="${c}" title="${esc(nm(c))}" style="--c:${c}"></button>`).join('')
    +`<button type="button" class="k90-palb" data-aa="pal" title="Plus de couleurs, intensité, épaisseur" style="--c:${AN.col};--o:${AN.op}"><i></i><span class="ms">tune</span></button>`
    +`<i class="k89-sep"></i><button type="button" class="k89-at" data-aa="undo" title="Annuler (Ctrl+Z)"${AN.hist.length?'':' disabled'}><span class="ms">undo</span></button><button type="button" class="k89-at" data-aa="redo" title="Rétablir (Ctrl+Maj+Z)"${AN.fut.length?'':' disabled'}><span class="ms">redo</span></button>`
    +`<button type="button" class="k89-at k90-listb" data-aa="list" title="Mes annotations de ce PDF"><span class="ms">format_list_bulleted</span>${nAnn?`<em>${nAnn}</em>`:''}</button><button type="button" class="k89-at" data-aa="clear" title="Effacer toutes mes annotations de ce PDF"><span class="ms">delete_sweep</span></button><span class="k89-fl"></span><button type="button" class="btn btn-p btn-sm" data-aa="done">Terminé</button>`;
}
function annToggle(on){
  AN.on=!!on;const p=$('kst');if(!p)return;
  p.classList.toggle('k89-ann',AN.on);const b=p.querySelector('.k89-annb');if(b)b.classList.toggle('on',AN.on);
  if(AN.on){annBar();try{const S=STk();if(S&&S.pick&&typeof window._kstDebug==='object'){/* pas en même temps que « choisir le passage » */}}catch(e){}}
  else{const t=p.querySelector('.k89-tb');if(t)t.remove();palClose();D.querySelectorAll('.k90-alist').forEach(x=>x.remove());}
  annMode();
}
function annMode(){
  const p=$('kst');if(!p)return;
  p.dataset.k89tool=AN.on?AN.tool:'';
}
function pageLayer(pg){
  let L=pg.querySelector('.k89-al');
  if(!L){L=D.createElementNS('http://www.w3.org/2000/svg','svg');L.setAttribute('class','k89-al');L.setAttribute('viewBox','0 0 1000 1000');L.setAttribute('preserveAspectRatio','none');pg.appendChild(L);
    L.addEventListener('pointerdown',annDown);}
  return L;
}
const P=v=>Math.round(v*1000);
function shapeSVG(a){
  const r=a.r;
  const sw=a.w?` style="stroke-width:${a.w}px"`:'';
  if(a.t==='note')return '';
  if(a.t==='pen')return `<polyline data-id="${a.id}" class="k89-pen" points="${a.pts.map(p=>P(p[0])+','+P(p[1])).join(' ')}" stroke="${a.c}"${a.w?` style="stroke-width:${a.w+1}px"`:''}/>`;
  const x=P(Math.min(r[0],r[2])),y=P(Math.min(r[1],r[3])),w=Math.max(2,P(Math.abs(r[2]-r[0]))),h=Math.max(2,P(Math.abs(r[3]-r[1])));
  if(a.t==='hl')return `<rect data-id="${a.id}" class="k89-hl" x="${x}" y="${y}" width="${w}" height="${h}" fill="${a.c}" rx="3" style="opacity:${a.o!=null?a.o:.62}"/>`;
  if(a.t==='u')return `<g data-id="${a.id}"><rect class="k89-hit" x="${x}" y="${y}" width="${w}" height="${h}"/><line class="k89-ul" x1="${x}" y1="${y+h}" x2="${x+w}" y2="${y+h}" stroke="${a.c}"${sw}/></g>`;
  if(a.t==='box')return `<rect data-id="${a.id}" class="k89-box" x="${x}" y="${y}" width="${w}" height="${h}" stroke="${a.c}" rx="4"${sw}/>`;
  if(a.t==='b')return `<rect data-id="${a.id}" class="k89-bh" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  return '';
}
function drawPage(pg){
  if(OFF94)return;
  const S=STk();if(!S||!S.cid)return;
  const n=+pg.dataset.p,L=pageLayer(pg),list=annOf(S.cid).filter(a=>a.p===n);
  L.innerHTML=list.filter(a=>a.t!=='b').map(shapeSVG).join('')+'<g class="k89-bl">'+list.filter(a=>a.t==='b').map(shapeSVG).join('')+'</g>';
  boldPage(pg,list.filter(a=>a.t==='b'));
  notesPage(pg,list.filter(a=>a.t==='note'));
}
/* « gras » : on épaissit les lettres directement sur l'image de la page (le PDF ne se modifie pas) */
const CW=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');
/* chaque nouveau rendu de la page (le canvas est vidé) → on remet le gras quand pdf.js a fini */
function hookCanvas(cv,pg){if(cv._k89h)return;cv._k89h=1;try{Object.defineProperty(cv,'width',{configurable:true,get(){return CW.get.call(this);},set(v){this._k89b='';CW.set.call(this,v);
  setTimeout(()=>{const t=pg&&pg._task;if(t&&t.promise)t.promise.then(()=>setTimeout(()=>drawPage(pg),0),()=>{});},0);}});}catch(e){}}
function boldPage(pg,list){
  const cv=pg.querySelector('canvas');if(!cv)return;hookCanvas(cv,pg);if(!cv.width)return;
  const sig=list.map(a=>a.id).join(',');
  if(cv._k89b===sig)return;
  if(cv._k89b&&cv._k89b!==sig&&!sig.startsWith(cv._k89b)){pg.dataset.done='';cv._k89b='';dispatchEvent(new Event('resize'));return;}   /* retirer un gras = redessiner la page */
  const done=new Set((cv._k89b||'').split(',').filter(Boolean));
  const ctx=cv.getContext('2d'),W=cv.width,Hh=cv.height,k=Math.max(1,Math.round(W/700));
  list.forEach(a=>{
    if(done.has(a.id))return;
    const x=Math.max(0,Math.floor(Math.min(a.r[0],a.r[2])*W)),y=Math.max(0,Math.floor(Math.min(a.r[1],a.r[3])*Hh));
    const w=Math.min(W-x,Math.ceil(Math.abs(a.r[2]-a.r[0])*W)),h=Math.min(Hh-y,Math.ceil(Math.abs(a.r[3]-a.r[1])*Hh));if(w<2||h<2)return;
    const tmp=D.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalCompositeOperation='darken';
    [[k,0],[0,k*.6],[k,k*.6],[k*.5,0]].forEach(([dx,dy])=>ctx.drawImage(tmp,x+dx,y+dy));
    ctx.restore();
  });
  cv._k89b=sig;
}
function drawAll(){const p=$('kst');if(!p)return;p.querySelectorAll('.kst-pg').forEach(pg=>{if(pg.querySelector('canvas'))drawPage(pg);});}
/* les pages sont redessinées par kc-study.js (défilement, zoom) : on remet les annotations après chaque rendu */
let ANT=null;
new MutationObserver(ms=>{
  if(OFF94)return;
  const p=$('kst');if(!p||!D.body.classList.contains('kst-on'))return;annBtn();
  p.querySelectorAll('.kst-pg canvas').forEach(cv=>{if(!cv._k89h)hookCanvas(cv,cv.closest('.kst-pg'));});
  const pgs=new Set();
  ms.forEach(m=>{const t=m.target;if(!t.closest)return;const pg=t.closest('.kst-pg');if(pg&&(t.classList.contains('kst-ov')||t.classList.contains('kst-pg')))pgs.add(pg);else if(t.id==='kst-pages')t.querySelectorAll('.kst-pg').forEach(x=>pgs.add(x));});
  if(pgs.size){clearTimeout(ANT);ANT=setTimeout(()=>pgs.forEach(drawPage),30);}
}).observe(D.body,{subtree:true,childList:true});
/* lignes de texte du PDF (pour un surlignage bien droit sur le texte) */
function lineRects(n){const S=STk();if(!S||!S.rec||!S.rec.segs)return[];const out=[];S.rec.segs.forEach(s=>{if(s.p===n)(s.r||[]).forEach(r=>out.push(r));});return out;}
function snap(n,r){
  const x0=Math.min(r[0],r[2]),x1=Math.max(r[0],r[2]),y0=Math.min(r[1],r[3]),y1=Math.max(r[1],r[3]);
  if(y1-y0>.03){
    /* v90 : grand rectangle sur du texte → une bande par ligne (comme un vrai surligneur) ; sans texte → une zone (image, schéma) */
    const inL=lineRects(n).filter(l=>{const c=(l[1]+l[3])/2;return c>=y0&&c<=y1&&l[2]>x0&&l[0]<x1;}).sort((a,b)=>a[1]-b[1]);
    if(inL.length>=2&&!AN.zone){
      const rows=[];inL.forEach(l=>{const r=rows.find(q=>Math.abs((q[1]+q[3])/2-(l[1]+l[3])/2)<.006);if(r){r[0]=Math.min(r[0],l[0]);r[2]=Math.max(r[2],l[2]);r[1]=Math.min(r[1],l[1]);r[3]=Math.max(r[3],l[3]);}else rows.push(l.slice());});
      const textH=rows.reduce((a,r)=>a+(r[3]-r[1]),0);
      if(textH>(y1-y0)*.35)return rows.map(r=>[Math.max(x0,r[0]),r[1]-.002,Math.min(x1,r[2]),r[3]+.002]);
    }
    return [[x0,y0,x1,y1]];
  }
  const yc=(y0+y1)/2,ls=lineRects(n).filter(l=>yc>=l[1]-.004&&yc<=l[3]+.004&&l[2]>x0&&l[0]<x1);
  if(!ls.length){const h=Math.max(.016,y1-y0);return [[x0,yc-h/2,x1,yc+h/2]];}
  const ly0=Math.min(...ls.map(l=>l[1])),ly1=Math.max(...ls.map(l=>l[3]));
  return [[Math.max(x0,Math.min(...ls.map(l=>l[0]))),ly0-.002,Math.min(x1,Math.max(...ls.map(l=>l[2]))),ly1+.002]];
}
const uid=()=>'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function annDown(e){
  if(!AN.on||e.button>0)return;
  const pg=e.currentTarget.closest('.kst-pg'),S=STk();if(!pg||!S||!S.cid)return;
  e.preventDefault();e.stopPropagation();
  const n=+pg.dataset.p,L=e.currentTarget,rc=pg.getBoundingClientRect();
  const pt=ev=>[Math.max(0,Math.min(1,(ev.clientX-rc.left)/rc.width)),Math.max(0,Math.min(1,(ev.clientY-rc.top)/rc.height))];
  if(AN.tool==='er'){
    /* v90 : on peut glisser la gomme sur plusieurs annotations */
    const del=[];
    const zap=(x,y)=>{(D.elementsFromPoint(x,y)||[]).forEach(el=>{const t=el.closest&&el.closest('.k89-al [data-id]');if(!t||!L.contains(t))return;const id=t.getAttribute('data-id');
      const list=annOf(S.cid),a=list.find(q=>q.id===id);if(!a)return;del.push(a);annSave(S.cid,list.filter(q=>q.id!==id));drawPage(pg);});};
    zap(e.clientX,e.clientY);
    try{L.setPointerCapture(e.pointerId);}catch(_){}
    const mv=ev=>zap(ev.clientX,ev.clientY);
    const up=()=>{L.removeEventListener('pointermove',mv);L.removeEventListener('pointerup',up);L.removeEventListener('pointercancel',up);if(del.length){AN.hist.push({undoDel:del,cid:S.cid});AN.fut=[];annBarDraw();}};
    L.addEventListener('pointermove',mv);L.addEventListener('pointerup',up);L.addEventListener('pointercancel',up);return;
  }
  if(AN.tool==='note'){const p=pt(e);noteEdit(S.cid,pg,null,p);return;}
  const p0=pt(e);let draft=null,pts=[p0];
  const ns='http://www.w3.org/2000/svg';
  if(AN.tool==='pen'){draft=D.createElementNS(ns,'polyline');draft.setAttribute('class','k89-pen');draft.setAttribute('stroke',AN.col);}
  else{draft=D.createElementNS(ns,'rect');draft.setAttribute('class','k89-draft k89-d-'+AN.tool);draft.style.setProperty('--c',AN.col);if(AN.tool==='hl')draft.style.setProperty('--o',AN.op);}
  if(AN.tool==='pen')draft.style.strokeWidth=(AN.w+1)+'px';
  L.appendChild(draft);
  try{L.setPointerCapture(e.pointerId);}catch(_){}
  const mv=ev=>{const p=pt(ev);
    if(AN.tool==='pen'){pts.push(p);draft.setAttribute('points',pts.map(q=>P(q[0])+','+P(q[1])).join(' '));return;}
    draft.setAttribute('x',P(Math.min(p0[0],p[0])));draft.setAttribute('y',P(Math.min(p0[1],p[1])));draft.setAttribute('width',P(Math.abs(p[0]-p0[0])));draft.setAttribute('height',P(Math.abs(p[1]-p0[1])));pts[1]=p;};
  const up=ev=>{
    L.removeEventListener('pointermove',mv);L.removeEventListener('pointerup',up);L.removeEventListener('pointercancel',up);draft.remove();
    const list=annOf(S.cid),add=[];
    AN.zone=ev.altKey;
    if(AN.tool==='pen'){if(pts.length>2)add.push({id:uid(),p:n,t:'pen',c:AN.col,w:AN.w,pts:pts.filter((q,i)=>i%2===0||i===pts.length-1).map(q=>[+q[0].toFixed(4),+q[1].toFixed(4)])});}
    else{const p1=pts[1]||p0;if(Math.abs(p1[0]-p0[0])<.008&&Math.abs(p1[1]-p0[1])<.008)return;
      const rs=(AN.tool==='hl'||AN.tool==='b'||AN.tool==='u')?snap(n,[p0[0],p0[1],p1[0],p1[1]]):[[p0[0],p0[1],p1[0],p1[1]]];
      rs.forEach(r=>{const a={id:uid(),p:n,t:AN.tool,c:AN.col,r:r.map(v=>+v.toFixed(4))};if(AN.tool==='hl')a.o=AN.op;if(AN.tool==='u'||AN.tool==='box')a.w=AN.w;add.push(a);});}
    if(!add.length)return;
    annSave(S.cid,list.concat(add));AN.hist.push({ids:add.map(a=>a.id),cid:S.cid});AN.fut=[];drawPage(pg);annBarDraw();
  };
  L.addEventListener('pointermove',mv);L.addEventListener('pointerup',up);L.addEventListener('pointercancel',up);
}
function annUndo(){
  const h=AN.hist.pop();if(!h){notify('Rien à annuler','err');return;}
  const list=annOf(h.cid);
  if(h.undoDel){const dl=[].concat(h.undoDel);annSave(h.cid,list.concat(dl));AN.fut.push({redoDel:dl,cid:h.cid});}
  else if(h.edit){annSave(h.cid,list.map(a=>a.id===h.edit.id?h.edit:a));AN.fut.push({edit:h.now,now:h.edit,cid:h.cid});}
  else{const gone=list.filter(a=>h.ids.includes(a.id));annSave(h.cid,list.filter(a=>!h.ids.includes(a.id)));AN.fut.push({redoAdd:gone,cid:h.cid});}
  drawAll();annBarDraw();
}
function annRedo(){
  const f=AN.fut.pop();if(!f){notify('Rien à rétablir','err');return;}
  const list=annOf(f.cid);
  if(f.redoAdd){annSave(f.cid,list.concat(f.redoAdd));AN.hist.push({ids:f.redoAdd.map(a=>a.id),cid:f.cid});}
  else if(f.redoDel){const ids=f.redoDel.map(a=>a.id);annSave(f.cid,list.filter(a=>!ids.includes(a.id)));AN.hist.push({undoDel:f.redoDel,cid:f.cid});}
  else if(f.edit){annSave(f.cid,list.map(a=>a.id===f.edit.id?f.edit:a));AN.hist.push({edit:f.now,now:f.edit,cid:f.cid});}
  drawAll();annBarDraw();
}
/* ── v90 : palette (couleurs, autre couleur, intensité, épaisseur) ── */
function palClose(){const o=D.querySelector('.k90-pal');if(o){o.remove();D.removeEventListener('pointerdown',palOut,true);}}
function palOut(e){const o=D.querySelector('.k90-pal');if(o&&!o.contains(e.target)&&!(e.target.closest&&e.target.closest('.k90-palb')))palClose();}
function palOpen(btn){
  if(D.querySelector('.k90-pal')){palClose();return;}
  const o=D.createElement('div');o.className='k90-pal';D.body.appendChild(o);
  const draw=()=>{
    const custom=(AN.recent||[]).filter(c=>!COLS.some(x=>x[0]===c));
    o.innerHTML=`<div class="k90-pal-h">Couleur</div>
      <div class="k90-pal-g">${COLS.map(([c,n])=>`<button type="button" class="k89-ac${AN.col===c?' on':''}" data-pc="${c}" title="${esc(n)}" style="--c:${c}"></button>`).join('')}
        ${custom.map(c=>`<button type="button" class="k89-ac${AN.col===c?' on':''}" data-pc="${c}" title="Ma couleur ${c}" style="--c:${c}"></button>`).join('')}
        <label class="k90-cc" title="Choisir n’importe quelle couleur"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(AN.col)?AN.col:'#ffd43b'}"><span class="ms">colorize</span></label></div>
      <div class="k90-pal-h">Intensité du surlignage <b>${Math.round(AN.op*100)} %</b></div>
      <div class="k90-op"><span>Clair</span><input type="range" min="12" max="95" step="1" value="${Math.round(AN.op*100)}" data-op><span>Foncé</span></div>
      <div class="k90-op-q">${[[.2,'Léger'],[.38,'Normal'],[.55,'Marqué'],[.8,'Très foncé']].map(([v,l])=>`<button type="button" data-opv="${v}" class="${Math.abs(AN.op-v)<.02?'on':''}">${l}</button>`).join('')}</div>
      <div class="k90-prev"><span>Aperçu : </span><mark style="--c:${AN.col};--o:${AN.op}">Órganos del sistema respiratorio</mark></div>
      <div class="k90-pal-h">Épaisseur du trait <small>(stylo, souligner, encadrer)</small></div>
      <div class="k90-op-q k90-w">${WIDTHS.map(([v,l])=>`<button type="button" data-w="${v}" class="${AN.w===v?'on':''}"><i style="height:${v+1}px;background:${AN.col}"></i>${l}</button>`).join('')}</div>`;
  };
  draw();
  const r=btn.getBoundingClientRect();o.style.top=Math.round(r.bottom+8)+'px';
  o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.left+r.width/2-o.offsetWidth/2)))+'px';
  const refresh=()=>{const b=D.querySelector('#kst .k90-palb');if(b){b.style.setProperty('--c',AN.col);b.style.setProperty('--o',AN.op);}
    const m=o.querySelector('.k90-prev mark');if(m){m.style.setProperty('--c',AN.col);m.style.setProperty('--o',AN.op);}
    const h=o.querySelectorAll('.k90-pal-h b')[0];if(h)h.textContent=Math.round(AN.op*100)+' %';};
  o.addEventListener('click',e=>{
    const c=e.target.closest('[data-pc]'),v=e.target.closest('[data-opv]'),w=e.target.closest('[data-w]');
    if(c){useCol(c.dataset.pc);if(AN.tool==='er'||AN.tool==='b')AN.tool='hl';}
    else if(v){AN.op=+v.dataset.opv;annCfgSave();}
    else if(w){AN.w=+w.dataset.w;annCfgSave();}
    else return;
    draw();annBarDraw();annMode();
  });
  o.addEventListener('input',e=>{
    if(e.target.matches('[data-op]')){AN.op=(+e.target.value)/100;o.querySelectorAll('[data-opv]').forEach(b=>b.classList.toggle('on',Math.abs(AN.op-(+b.dataset.opv))<.02));refresh();}
    if(e.target.type==='color'){AN.col=e.target.value;refresh();}
  });
  o.addEventListener('change',e=>{
    if(e.target.matches('[data-op]')){annCfgSave();}
    if(e.target.type==='color'){useCol(e.target.value);if(AN.tool==='er'||AN.tool==='b')AN.tool='hl';draw();annBarDraw();annMode();}
  });
  setTimeout(()=>D.addEventListener('pointerdown',palOut,true),0);
}
/* ── v90 : notes (post-it) ── */
function notesPage(pg,list){
  let N=pg.querySelector('.k90-notes');
  if(!list.length){if(N)N.remove();return;}
  if(!N){N=D.createElement('div');N.className='k90-notes';pg.appendChild(N);}
  N.innerHTML=list.map(a=>`<button type="button" class="k90-note${a.r[0]>.55?' k90-nl':''}" data-nid="${a.id}" style="left:${(a.r[0]*100).toFixed(2)}%;top:${(a.r[1]*100).toFixed(2)}%;--c:${a.c}" title="${esc(a.txt||'')}"><span class="ms f">sticky_note_2</span><span class="k90-note-t">${esc(a.txt||'')}</span></button>`).join('');
}
async function noteEdit(cid,pg,a,p){
  const old=a?a.txt:'';
  const txt=typeof kcPrompt==='function'?await kcPrompt(a?'Modifier la note':'Ta note sur ce passage',old,{placeholder:'Ex. : tombé à l’examen 2024, à revoir…'}):null;
  if(txt==null)return;
  const list=annOf(cid);
  if(a){
    if(!String(txt).trim()){annSave(cid,list.filter(x=>x.id!==a.id));AN.hist.push({undoDel:a,cid});}
    else{const nw=Object.assign({},a,{txt:String(txt).trim().slice(0,600)});annSave(cid,list.map(x=>x.id===a.id?nw:x));AN.hist.push({edit:a,now:nw,cid});}
  }else{
    if(!String(txt).trim())return;
    const n={id:uid(),p:+pg.dataset.p,t:'note',c:AN.col,r:[+p[0].toFixed(4),+p[1].toFixed(4),+p[0].toFixed(4),+p[1].toFixed(4)],txt:String(txt).trim().slice(0,600)};
    annSave(cid,list.concat([n]));AN.hist.push({ids:[n.id],cid});
  }
  AN.fut=[];drawPage(pg);annBarDraw();
}
D.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#kst .k90-note');if(!b)return;
  e.preventDefault();e.stopPropagation();
  const S=STk();if(!S||!S.cid)return;const pg=b.closest('.kst-pg'),list=annOf(S.cid),a=list.find(x=>x.id===b.dataset.nid);if(!a)return;
  if(AN.on&&AN.tool==='er'){annSave(S.cid,list.filter(x=>x.id!==a.id));AN.hist.push({undoDel:a,cid:S.cid});AN.fut=[];drawPage(pg);annBarDraw();return;}
  if(AN.on)noteEdit(S.cid,pg,a);else b.classList.toggle('open');
},true);
/* ── v90 : liste des annotations (aller à la page) ── */
function annList(btn){
  const S=STk();if(!S||!S.cid)return;
  const old=D.querySelector('.k90-alist');if(old){old.remove();return;}
  const list=annOf(S.cid),by={};list.forEach(a=>{(by[a.p]=by[a.p]||[]).push(a);});
  const T={hl:'surlignage',b:'gras',u:'soulignement',box:'cadre',pen:'dessin',note:'note'};
  const o=D.createElement('div');o.className='k90-pal k90-alist';
  o.innerHTML=`<div class="k90-pal-h">Mes annotations <b>${list.length}</b></div>`+(list.length?Object.keys(by).sort((a,b)=>a-b).map(p=>{const L=by[p],cnt={};L.forEach(a=>cnt[a.t]=(cnt[a.t]||0)+1);
    const notes=L.filter(a=>a.t==='note');
    return `<button type="button" class="k90-al-r" data-go="${p}"><b>p. ${p}</b><span>${Object.keys(cnt).map(k=>cnt[k]+' '+T[k]+(cnt[k]>1&&k!=='b'?'s':'')).join(' · ')}${notes.length?`<em>${esc(notes.map(n=>n.txt).join(' — ').slice(0,90))}</em>`:''}</span><span class="dots">${[...new Set(L.map(a=>a.c))].slice(0,5).map(c=>`<i style="background:${c}"></i>`).join('')}</span></button>`;}).join(''):'<p class="k90-al-e">Aucune annotation pour l’instant.</p>');
  D.body.appendChild(o);
  const r=btn.getBoundingClientRect();o.style.top=Math.round(r.bottom+8)+'px';o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.left+r.width/2-o.offsetWidth/2)))+'px';
  o.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(!g)return;o.remove();window.kcStudyGoPage&&window.kcStudyGoPage(+g.dataset.go);});
  setTimeout(()=>D.addEventListener('pointerdown',function out(ev){if(!o.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('.k90-listb'))){o.remove();D.removeEventListener('pointerdown',out,true);}},true),0);
}
async function annClear(){
  const S=STk();if(!S||!S.cid)return;if(!annOf(S.cid).length){notify('Aucune annotation sur ce PDF','err');return;}
  const ok=typeof kcConfirm==='function'?await kcConfirm('Effacer toutes tes annotations de ce PDF ? (Le PDF lui-même ne change pas.)',{danger:true,ok:'Effacer'}):true;if(!ok)return;
  annSave(S.cid,[]);AN.hist=[];D.querySelectorAll('#kst .kst-pg').forEach(pg=>{const cv=pg.querySelector('canvas');if(cv&&cv._k89b){pg.dataset.done='';cv._k89b='';}});dispatchEvent(new Event('resize'));drawAll();
}
/* Échap : quitter l'outil */
D.addEventListener('keydown',e=>{
  if(!AN.on||!D.body.classList.contains('kst-on'))return;
  if(e.key==='Escape'){e.stopPropagation();if(D.querySelector('.k90-pal')){palClose();D.querySelectorAll('.k90-alist').forEach(x=>x.remove());return;}annToggle(false);return;}
  if((e.metaKey||e.ctrlKey)&&(e.key==='z'||e.key==='Z')&&!(e.target.matches&&e.target.matches('input,textarea,[contenteditable]'))){e.preventDefault();e.stopPropagation();if(e.shiftKey)annRedo();else annUndo();}
},true);

})();
