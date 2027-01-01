/* =========================================================
   kc-matiere.js — v214 (27 déc. 2026) : LA page d'une matière (#screen-matiere). Il n'y a plus de page intermédiaire avec 6 gros boutons.
   · barre fine en haut = toute la matière (QCM complet, Flashcards, Ultra, Carte mentale, Statistiques, À l'oral) ; « Ajouter » et « … » à droite ;
   · dessous, tout de suite : les dossiers qui s'ouvrent sur place (kp_mat_open {idDossier:0|1}) et les thèmes / cours ;
   · chaque ligne a ses modes : QCM, Flashcards, Ultra, « … » (oral, schémas, exercices, carte mentale, PDF, modifier, déplacer, partager, supprimer).
   renderMatiere / renderSubFolder (content.js) dessinent la liste ; ici on complète les lignes (deco). Les annales gardent leur page.
   ========================================================= */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const rj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(e){return d;}},OK='kp_mat_open';
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const isAnn=()=>{try{return !!isAnnalesFolder(curF);}catch(e){return false;}};
const crs=id=>courses.find(c=>c.id===id),live=q=>!(typeof isBoycotted==='function'&&isBoycotted(q.id));
const word=()=>{try{return kcMot();}catch(e){return {s:'thème',p:'thèmes',S:'Thème'};}};
const MENU=(b,items)=>{const r=b.getBoundingClientRect();W.kcMenuAt(Math.max(8,r.right-240),r.bottom+6,items,b);};

/* ───────── ce qu'il y a dans chaque cours (une seule lecture pour toute la page) ───────── */
let CNT=null;
function count(){const m=new Map(),g=id=>m.get(id)||(m.set(id,{q:0,ok:0,seen:0,hard:0,fc:0}),m.get(id));
  questions.forEach(q=>{if(!live(q))return;const o=g(q.courseId),d=getDiff(q.id);o.q++;if(d==='easy'||d==='acquired'||d==='medium')o.ok++;if(d==='hard')o.hard++;if(d!=='new')o.seen++;});
  (flashcards||[]).forEach(f=>{if(f.courseId)g(f.courseId).fc++;});CNT=m;}
const cn=id=>CNT&&CNT.get(id)||{q:0,ok:0,seen:0,hard:0,fc:0};
const col=p=>p>=70?'#22c55e':p>=40?'#f59e0b':'#ef4444';
const bar=o=>o.seen?`<span class="k214-pc" title="${o.ok} question${o.ok>1?'s':''} sur ${o.q} acquises"><i><b style="width:${Math.round(o.ok/o.q*100)}%;background:${col(o.ok/o.q*100)}"></b></i>${Math.round(o.ok/o.q*100)} %</span>`:'';

/* ───────── les modes d'un cours ───────── */
const modes=(id,o)=>`<div class="k214-lm">
  <button type="button" data-lm="qcm" class="${o.q?'':'nil'}" title="${o.q?'Réviser les QCM':'Ajouter des QCM'}"><span class="ms">${o.q?'quiz':'add'}</span><span>QCM</span></button>
  <button type="button" data-lm="fc" class="${o.fc?'':'nil'}" title="${o.fc?o.fc+' flashcards':'Créer des flashcards'}"><span class="ms">${o.fc?'style':'add'}</span><span>Flashcards</span></button>
  <button type="button" data-lm="ultra" title="Apprentissage Ultra : l’IA t’explique ce cours"><span class="ms">auto_awesome</span><span>Ultra</span></button>
  <button type="button" data-lm="more" class="k214-lmx" title="Autres façons de réviser, modifier" aria-label="Plus de choix"><span class="ms">more_horiz</span></button></div>`;
const meta=o=>`<span>${o.q} question${o.q>1?'s':''}</span>${o.hard?`<span class="k214-hd">${o.hard} difficile${o.hard>1?'s':''}</span>`:''}${bar(o)}`;
const tag=id=>W.kcSchTag?W.kcSchTag(id):'';   /* v233 : logo des schémas de ce cours */
const rowHTML=c=>{const o=cn(c.id);return `<div class="ci k214-ci" data-cid="${c.id}" onclick="openCourse('${c.id}')"><div class="k214-t"><div class="cname" translate="no">${esc(c.name)}</div><div class="cmeta">${meta(o)}${tag(c.id)}</div></div>${modes(c.id,o)}</div>`;};

/* ───────── compléter la page dessinée par content.js ───────── */
function deco(){
  const scr=D.body.dataset.screen,sub=scr==='subfolder',root=sub?$('subfolder-list'):$('courses-list'),page=$('screen-'+(sub?'subfolder':'matiere'));if(!root||!page)return;
  const ann=isAnn();page.classList.toggle('k214-m',!ann);W._currentMatiereId=curF;bars(ann);if(ann)return;
  let sel=false;try{sel=!!_courseSelectMode;}catch(e){}
  count();
  root.querySelectorAll('.ci').forEach(ci=>{const oc=ci.getAttribute('onclick')||'',m=/openCourse\('([^']+)'\)/.exec(oc),s=/openSubFolder\('([^']+)'\)/.exec(oc);
    if(m&&!sel&&!ci.dataset.cid){const o=cn(m[1]);ci.dataset.cid=m[1];ci.classList.add('k214-ci');const mt=ci.querySelector('.cmeta');if(mt)mt.innerHTML=meta(o)+tag(m[1]);ci.insertAdjacentHTML('beforeend',modes(m[1],o));}
    else if(s&&!sub)fold(ci,s[1]);});
  const n=courses.filter(c=>c.folderId===curF).length,tb=root.querySelector('.kf-toolbar .kf-tools');
  if(!sub&&tb&&root.querySelector('.k214-fd')&&n>1){const all=[...root.querySelectorAll('.k214-fd')].every(x=>x.classList.contains('open'));tb.insertAdjacentHTML('afterbegin',`<button type="button" class="k214-all" data-mt="all"><span class="ms">${all?'unfold_less':'unfold_more'}</span>${all?'Tout fermer':'Tout ouvrir'}</button>`);}
}
const isOpen=(id,n)=>{const o=rj(OK,{});return id in o?!!o[id]:n<=20;};   /* petite matière : tout est ouvert ; grande : on ouvre ce qu'on veut, c'est retenu */
function fold(ci,id){
  /* v224 : un dossier peut en contenir d'autres (subFolders[].pa) : les chiffres comptent tout, la liste montre d'abord ses dossiers */
  const S=new Set(sfDeep(id)),n=courses.filter(c=>c.folderId===curF).length,L=courses.filter(c=>S.has(c.subFolderId)),nk=S.size-1,op=isOpen(id,n),fv=(subFolders.find(x=>x.id===id)||{}).fav;
  ci.removeAttribute('onclick');ci.dataset.sfid=id;ci.classList.add('k214-fd');ci.classList.toggle('open',op);ci.setAttribute('role','button');ci.tabIndex=0;ci.setAttribute('aria-expanded',op);
  const o=L.reduce((a,c)=>{const x=cn(c.id);a.q+=x.q;a.ok+=x.ok;a.seen+=x.seen;a.hard+=x.hard;return a;},{q:0,ok:0,seen:0,hard:0}),mt=ci.querySelector('.cmeta');
  if(mt)mt.innerHTML=`${nk?`<span>${nk} dossier${nk>1?'s':''}</span>`:''}<span>${L.length} cours</span>`+meta(o);ci.classList.toggle('k224-ff',!!fv);
  ci.insertAdjacentHTML('beforeend',`<div class="k214-lm">${o.q?'<button type="button" data-lm="fqcm" title="Réviser tout le dossier"><span class="ms">quiz</span><span>QCM du dossier</span></button>':''}<button type="button" data-lm="fmore" class="k214-lmx" aria-label="Plus de choix"><span class="ms">more_horiz</span></button><span class="ms k214-ch">expand_more</span></div>`);
  const s=D.createElement('div');s.className='k214-sub';s.dataset.of=id;s.hidden=!op;ci.after(s);if(op)fill(s,id);
}
const fill=(s,id)=>{const K=W.k178.tree(subFolders.filter(x=>x.folderId===curF)).kids(id),L=courses.filter(c=>c.subFolderId===id);
  s.innerHTML=K.map(k=>`<div class="ci" data-nsf="${k.id}"><div class="k214-t k224-sf"><span class="ms">folder</span><div><div class="cname" translate="no">${esc(k.name)}</div><div class="cmeta"></div></div></div></div>`).join('')+(L.length||!K.length?subHTML(L):'');
  s.querySelectorAll(':scope>[data-nsf]').forEach(c=>fold(c,c.dataset.nsf));};
let SM='manual';
const subHTML=L=>{try{SM=_subFolderCourseSortMode;}catch(e){}const l=L.slice(),cmp=(a,b)=>_kcNameCmp(a.name,b.name);if(SM==='alpha')l.sort(cmp);else if(SM==='alpha-desc')l.sort((a,b)=>cmp(b,a));return l.map(rowHTML).join('')||'<p class="k214-none">Ce dossier est vide.</p>';};
function setOpen(ci,v){const id=ci.dataset.sfid,s=ci.nextElementSibling,o=rj(OK,{});if(!s||s.dataset.of!==id)return;o[id]=v?1:0;try{localStorage.setItem(OK,JSON.stringify(o));}catch(e){}
  ci.classList.toggle('open',v);ci.setAttribute('aria-expanded',v);if(v&&!s.childNodes.length)fill(s,id);s.hidden=!v;}

/* ───────── barre du haut ───────── */
function decks(){const cs=new Set(courses.filter(c=>c.folderId===curF).map(c=>c.id)),f=folders.find(x=>x.id===curF),nm=nrm(f&&f.name),F=new Set(conceptFolders.filter(x=>nrm(x.name)===nm).map(x=>x.id));
  return flashcards.filter(x=>cs.has(x.courseId)).map(x=>({...x,type:'flashcard',masteryLevel:0})).concat(concepts.filter(c=>c.term&&c.definition&&F.has(c.folderId)));}
function bars(ann){const p=$('screen-matiere');if(D.body.dataset.screen!=='matiere')return;p.querySelectorAll('[data-mt=cards],[data-mt=ultra],[data-mt=map]').forEach(b=>{b.hidden=ann;});}
function making(cid){const c=cid&&crs(cid),o=cid?{courseId:cid}:{};
  kcDlg({icon:'style',title:'Pas encore de flashcards',sub:c?`${c.name} · choisis comment les créer`:'Choisis comment les créer',foot:false,body:`<div class="k214-mk"><button type="button" data-k="ai"><span class="ms">auto_awesome</span><b>Avec l’IA</b><small>À partir de ton PDF ou de tes QCM</small></button>${c?'<button type="button" data-k="imp"><span class="ms">content_paste</span><b>Coller des cartes</b><small>Texte, Quizlet, Knowt…</small></button>':''}<button type="button" data-k="own"><span class="ms">edit</span><b>Les écrire</b><small>Dans la page Flashcards</small></button></div>`,
    onOpen:bg=>bg.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;bg.remove();const k=b.dataset.k;if(k==='ai')kiaNew('cards',o);else if(k==='imp'){curC=cid;openImportFC();}else showScreen('all-flashcards');})});}
function mat(a,b){
  if(a==='cards'){const L=decks();if(L.length)startFCSession(L,'matiere');else making();}
  else if(a==='ultra')uaFor({fid:curF});
  else if(a==='map')kmapOpenForFolder(curF);
  else if(a==='stats')openMatiereStats();
  else if(a==='oral')kcOralOpen({folder:curF});
  else if(a==='all'){const L=[...D.querySelectorAll('#courses-list .k214-fd')],v=!L.every(x=>x.classList.contains('open'));for(let k=0,P=L;P.length&&k<12;k++){P.forEach(x=>setOpen(x,v));P=v?[...D.querySelectorAll('#courses-list .k214-fd:not(.open)')]:[];}b.innerHTML=`<span class="ms">${v?'unfold_less':'unfold_more'}</span>${v?'Tout fermer':'Tout ouvrir'}`;}
  else if(a==='add')MENU(b,[{l:'Un cours (ou plusieurs)',ic:'menu_book',f:()=>openAddCourse()},{l:'Un dossier',ic:'create_new_folder',f:()=>openAddSubFolder()}]);
  else if(a==='more')MENU(b,[{l:'QCM : un '+word().s+' après l’autre',ic:'format_list_numbered',f:()=>startMatiereSequential()},{l:'Révision intelligente avec l’IA',ic:'psychology',f:()=>uaSmart('f:'+curF)},{l:'Un seul PDF pour la matière',ic:'library_books',f:()=>{const g=D.querySelector('#screen-matiere .k96-gb');if(g)g.click();}},'-',
    {l:'Renommer',ic:'edit',f:()=>openRenameFolder(curF)},{l:'Changer la couleur',ic:'palette',f:()=>openEditFolderColor()},{l:'Partager',ic:'share',f:()=>socialOpenShareFolder('mat:'+curF)}]);
}
/* ───────── clic sur un mode ───────── */
async function mode(b){
  const ci=b.closest('.ci'),id=ci.dataset.cid,sf=ci.dataset.sfid,a=b.dataset.lm,c=id&&crs(id);
  if(a==='fqcm'){curSF=sf;startSubFolder();W._blockBack='matiere';return;}
  if(a==='fmore'){MENU(b,[{l:'Ajouter un cours dans ce dossier',ic:'add',f:()=>{openAddCourse();W._ncSub=sf;}},{l:'Ajouter un dossier dedans',ic:'create_new_folder',f:()=>openAddSubFolder(sf)},{l:(subFolders.find(x=>x.id===sf)||{}).fav?'Retirer de tes favoris':'Mettre en favori',ic:'star',f:()=>sfFav(sf)},{l:'Ouvrir le dossier (trier, sélectionner)',ic:'folder_open',f:()=>openSubFolder(sf)},{l:'Révision intelligente avec l’IA',ic:'psychology',f:()=>uaSmart('s:'+sf)},'-',{l:'Renommer',ic:'edit',f:()=>openRenameSubFolder(sf)},{l:'Ranger dans un autre dossier…',ic:'drive_file_move',f:()=>sfMove(sf,b)},{l:'Partager',ic:'share',f:()=>socialOpenShareFolder(sf)},{l:'Supprimer',ic:'delete',f:()=>deleteSubFolder(sf)}]);return;}
  if(!c)return;curC=id;if(c.subFolderId)curSF=c.subFolderId;const o=cn(id);
  if(a==='qcm'){if(o.q){startCourse();W._blockBack=D.body.dataset.screen;}else openImport();}
  else if(a==='fc'){const L=getFlashcardsForCourse(id);if(L.length)startFCSession(L.map(x=>({...x,type:'flashcard',masteryLevel:0})),D.body.dataset.screen);else making(id);}
  else if(a==='ultra')uaFor({cid:id});
  else{let pdf=false;try{pdf=await kcStudyHas(id);}catch(e){}
    MENU(b,[{l:'À l’oral avec l’IA',ic:'mic',f:()=>kcOralOpen({course:id})},{l:'S’exercer',ic:'fitness_center',f:()=>kcExo('',{topic:c.name,cid:id})},{l:'Carte mentale',ic:'account_tree',f:()=>kmapOpenForCourse(id)},{l:'Schémas à compléter',ic:'image_search',f:()=>kcSchemas({course:id})},'-',
      {l:pdf?'Voir le PDF du cours':'Ajouter le PDF du cours',ic:'picture_as_pdf',f:()=>pdf?kcViewCoursePdf(id):kcStudyChoosePdf(id)},{l:'Importer des QCM',ic:'upload',f:()=>openImport()}].concat(o.q?[{l:'Modifier les QCM',ic:'edit_note',f:()=>kcEditCourseQCM(id)}]:[],[{l:'Page du cours',ic:'menu_book',f:()=>openCourse(id)},'-',
      {l:'Renommer',ic:'edit',f:()=>openRenameCourse(id,c.name)},{l:'Déplacer',ic:'drive_file_move',f:()=>openMoveCourse(id)},{l:'Partager',ic:'share',f:()=>socialOpenShare(id)},{l:'Supprimer',ic:'delete',f:()=>deleteCourse(id)}]));}
}
D.addEventListener('click',e=>{
  const t=e.target;if(!t.closest)return;let b;
  if((b=t.closest('.k214-lm [data-lm]'))){e.preventDefault();e.stopPropagation();mode(b);return;}
  if((b=t.closest('#screen-matiere [data-mt]'))){mat(b.dataset.mt,b);return;}
  if(t.closest('#screen-matiere.k214-m .kf-mast')){const x=D.querySelector('#kc-mstats [data-ms=tog]');if(x)x.click();return;}
  if((b=t.closest('.k214-fd'))){e.stopPropagation();setOpen(b,!b.classList.contains('open'));}
},true);
D.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('k214-fd')){e.preventDefault();setOpen(e.target,!e.target.classList.contains('open'));}});
['renderMatiere','renderSubFolder'].forEach(n=>{const f=W[n];if(typeof f!=='function')return;W[n]=function(){const r=f.apply(this,arguments);try{deco();}catch(e){console.warn('[matiere]',e);}return r;};});
})();
