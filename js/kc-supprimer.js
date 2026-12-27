/* ═══════════════════════════════════════════════════════════════════════════
   kc-supprimer.js — 9 déc. 2026 : supprimer plusieurs choses d'un coup
   1. Thèmes d'une matière / d'un dossier (mode « Sélectionner » de content.js) et corbeille d'un seul thème :
      fenêtre « Tout supprimer / Seulement les questions / Seulement les PDF »
   2. Page « Annales et PDF » : « Sélectionner » des annales / cours reliés / PDF → Supprimer
   (questions d'un thème : sélection dans kc-study.js, renderQList / qPick)
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const pl=(n,w,ws)=>n+' '+(n>1?(ws||w+'s'):w);
const notif=(m,t)=>{try{showNotif(m,t||'ok');}catch(e){}};
const onScr=id=>{const s=$('screen-'+id);return !!(s&&s.classList.contains('active'));};
const dlgOpen=()=>!!D.querySelector('.kc-dlg-bg,.modal-bg.open,.modal.open,.kc-confirm-bg');
async function pdfSet(ids){const out=new Set();for(const id of ids){try{if(window.kcStudyHas&&await window.kcStudyHas(id))out.add(id);}catch(e){}}return out;}
async function delPdfs(ids){for(const id of ids){try{if(window.kcStudyDelPdf)await window.kcStudyDelPdf(id);}catch(e){}}}
function relist(){if(onScr('subfolder'))renderSubFolder();else if(onScr('matiere'))renderMatiere();}
async function ask(t,ok){return typeof kcConfirm==='function'?kcConfirm(t,{danger:true,ok:ok||'Supprimer'}):true;}

/* ═════════ 1. Thèmes : tout, seulement les questions, seulement les PDF ═════════ */
async function delCourses(ids){
  ids=ids.filter(id=>courses.some(c=>c.id===id));if(!ids.length)return;
  const S=new Set(ids),n=ids.length,nq=questions.filter(q=>S.has(q.courseId)).length,P=await pdfSet(ids),np=P.size;
  const one=n===1?courses.find(c=>c.id===ids[0]):null;
  const opt=(k,ic,t,s,dis)=>`<label class="k125-opt${dis?' dis':''}"><input type="radio" name="k125d" value="${k}"${dis?' disabled':''}><span class="ms">${ic}</span><span><b>${t}</b><small>${s}</small></span></label>`;
  const them=n>1?'ces thèmes':'ce thème';
  const body=`<div class="k125-opts">
    ${opt('all','delete_forever','Tout supprimer',`${n>1?'Les thèmes disparaissent':'Le thème disparaît'} : ${pl(nq,'question')}${np?' et '+pl(np,'PDF','PDF'):''}`)}
    ${opt('qs','edit_note','Seulement les questions',nq?`${n>1?'Les thèmes restent':'Le thème reste'} (vide${n>1?'s':''})${np?', avec '+(np>1?'leurs PDF':'son PDF'):''} : tu pourras y réimporter des QCM`:`Aucune question dans ${them}`,!nq)}
    ${opt('pdf','picture_as_pdf',np>1||(!np&&n>1)?'Seulement les PDF':'Seulement le PDF',np?`Tes ${pl(nq,'question')} ne bougent pas`:`Aucun PDF n’est ajouté à ${them}`,!np)}
  </div><p class="k125-warn"><span class="ms">info</span>Juste après, le bouton « Annuler » remet les thèmes et les questions${np?' (pas les PDF)':''}.</p>`;
  const Dg=window.kcDlg({icon:'delete',title:one?`Supprimer « ${one.name} » ?`:`Supprimer ${n} thèmes ?`,sub:`${pl(nq,'question')}${np?' · '+pl(np,'PDF','PDF'):''} · choisis ce qu’il faut enlever`,body,
    foot:`<button class="btn btn-g" data-x>Annuler</button><button class="btn k125-bad" data-ok><span class="ms">delete</span>Supprimer</button>`,
    onOk:bg=>{const v=(bg.querySelector('input[name=k125d]:checked')||{}).value;if(!v)return false;go(v);}});
  Dg.el.classList.add('k125-dlg');
  Dg.el.querySelector('input[value=all]').checked=true;
  async function go(v){
    if(v!=='pdf')questions=questions.filter(q=>!S.has(q.courseId));
    if(v==='all')courses=courses.filter(c=>!S.has(c.id));
    if(v!=='qs')await delPdfs([...P]);
    try{_selectedCourses.clear();_courseSelectMode=false;}catch(e){}
    saveAll();
    if(onScr('course')&&S.has(curC)){if(v==='all'){if(typeof goBackFromCourse==='function')goBackFromCourse();}else renderCourse();}
    relist();if(D.body.dataset.screen==='qcm-hub'&&window.kcQcmRender){window.kcQcmEndSel&&window.kcQcmEndSel();window.kcQcmRender();}
    notif(v==='all'?`${pl(n,'thème')} supprimé${n>1?'s':''}`:v==='qs'?`${pl(nq,'question')} supprimée${nq>1?'s':''} (${n>1?'les thèmes restent':'le thème reste'})`:`${pl(np,'PDF','PDF')} retiré${np>1?'s':''}`);
  }
}
window.kcDeleteCourses=delCourses;
window.deleteSelectedCourses=function(){try{delCourses([..._selectedCourses]);}catch(e){console.warn(e);}};
window.deleteCourse=function(cid){delCourses([cid]);};

/* ═════════ 2. Page « Annales et PDF » : sélectionner plusieurs cartes ═════════ */
const HS={on:false,tab:null,sel:new Set(),last:-1};
const WORD={annales:['annale','annales'],cours:['cours relié','cours reliés'],pdf:['PDF','PDF']};
const finA=()=>HS.tab==='annales'?window.kcAnnFin:window.kcAhFin;   /* v182 : « Déjà fait » aussi pour les annales */
const hw=n=>n+' '+WORD[HS.tab||'annales'][n>1?1:0];
if(typeof window.renderAnnalesHub==='function'){
  const _rh=window.renderAnnalesHub;
  window.renderAnnalesHub=function(){const r=_rh.apply(this,arguments);try{hDeco();}catch(e){console.warn('v125',e);}return r;};
}
/* v178 : sélection en cours ? (les dossiers montrent alors toutes leurs tuiles) ; kcAhSelect(dossier) = « Sélectionner » du menu d'un dossier */
window.kcAhSel=()=>HS.on;
window.kcAhSelect=gid=>{HS.on=true;HS.sel.clear();HS.last=-1;window.renderAnnalesHub();const q=`#annales-hub-list .ah-grp:is([data-gid="${gid}"],[data-dir="${gid}"])`;if(!D.querySelector(q+' .ah-tile')){const h=D.querySelector(q+':not(.open) .k178-h');if(h)h.click();}const el=D.querySelector(q);if(el)el.scrollIntoView({block:'start',behavior:'smooth'});};
const tiles=()=>[...D.querySelectorAll('#annales-hub-list .ah-tile[data-open]')];
function hDeco(){
  const tab=window.kcAhTab?window.kcAhTab():'annales';if(HS.tab!==tab){HS.sel.clear();HS.tab=tab;HS.last=-1;}
  const act=$('ah-act'),list=$('annales-hub-list');if(!act||!list)return;
  const T=tiles(),some=T.length||list.querySelector('.k178-f');if(!some)HS.on=false;
  if(some)act.insertAdjacentHTML('afterbegin',`<button type="button" class="btn btn-g k125-tgl${HS.on?' on':''}" data-k125h="mode" title="${HS.on?'':'Choisir plusieurs éléments'}"><span class="ms">${HS.on?'close':'checklist'}</span>${HS.on?'Terminer':'Sélectionner'}</button>`);
  list.classList.toggle('k125-hon',HS.on);
  if(!HS.on)return;
  const ids=new Set(T.map(t=>t.dataset.open));[...HS.sel].forEach(id=>{if(!ids.has(id))HS.sel.delete(id);});
  T.forEach((t,i)=>{t.removeAttribute('draggable');t.dataset.k125i=i;t.classList.toggle('k125-sel',HS.sel.has(t.dataset.open));t.insertAdjacentHTML('afterbegin','<span class="k178-ck" aria-hidden="true"><span class="ms">check</span></span>');});
  list.insertAdjacentHTML('beforeend',`<div class="k125-bar" id="k125-hbar"><b data-k125n></b><small>Maj + clic : plusieurs d’affilée</small>
    <button type="button" class="btn btn-sm btn-g" data-k125h="all"></button>
    ${tab==='annales'&&window.kcAnnMoveMany?'<button type="button" class="btn btn-sm btn-g" data-k125h="mv"><span class="ms">drive_file_move</span>Ranger…</button>':''}
    ${finA()?'<button type="button" class="btn btn-sm btn-g" data-k125h="fin"></button>':''}
    <button type="button" class="btn btn-sm k125-bad" data-k125h="del"><span class="ms">delete</span>Supprimer</button>
    <button type="button" class="btn btn-sm btn-g" data-k125h="mode">Terminer</button></div>`);
  hBar();
}
function hBar(){
  const b=$('k125-hbar');if(!b)return;const n=HS.sel.size,t=tiles().length;
  b.querySelector('[data-k125n]').textContent=n?`${hw(n)} sélectionné${HS.tab==='annales'?'e':''}${n>1?'s':''}`:HS.tab==='annales'?'Touche les annales à ranger, terminer ou supprimer':'Touche ce que tu veux terminer ou supprimer';
  b.querySelector('[data-k125h=all]').textContent=n===t?'Aucun':'Tout';
  const fb=b.querySelector('[data-k125h=fin]');if(fb){const u=n&&[...HS.sel].every(id=>finA().is(id));fb.innerHTML=`<span class="ms">${u?'undo':'task_alt'}</span>${u?'À réviser':'Déjà fait'}`;}   /* v163 */
  b.querySelectorAll('[data-k125h=del],[data-k125h=mv],[data-k125h=fin]').forEach(x=>x.disabled=!n);
}
function hPaint(){tiles().forEach(t=>t.classList.toggle('k125-sel',HS.sel.has(t.dataset.open)));hBar();}
async function hDel(){
  const ids=[...HS.sel],n=ids.length;if(!n)return;
  if(HS.tab==='annales'){
    const lk=ids.filter(x=>x.startsWith('ca:')),F=new Set(ids),cids=courses.filter(c=>F.has(c.folderId)).map(c=>c.id),C=new Set(cids),nq=questions.filter(q=>C.has(q.courseId)).length;
    if(!(await ask(`Supprimer ${hw(n)} ? ${pl(nq,'question')} seront effacées.${lk.length?`\n${lk.length>1?lk.length+' sont reliées':'Une est reliée'} à un cours : le cours et son PDF restent dans « Cours reliés ».`:''}\nJuste après, le bouton « Annuler » permet encore de les remettre.`)))return;
    if(lk.length&&window.kcAnnHide)window.kcAnnHide(lk.map(x=>x.slice(3)));
    const P=await pdfSet(cids);if(window.kcAnnGone)window.kcAnnGone(ids);
    questions=questions.filter(q=>!C.has(q.courseId));courses=courses.filter(c=>!C.has(c.id));folders=folders.filter(f=>!F.has(f.id));
    await delPdfs([...P]);HS.sel.clear();HS.on=false;saveAll();window.renderAnnalesHub();
  }else{
    await KNeed('pdf').catch(()=>{});const E=window._caEngine;if(!E||!E.dbDel){notif('Suppression impossible pour l’instant, recharge la page','err');return;}
    const msg=HS.tab==='pdf'?`Supprimer ${hw(n)} ? ${n>1?'Ils seront effacés':'Il sera effacé'} de City Work avec tes modifications. Les fichiers sur ton ordinateur ne bougent pas.`
      :`Supprimer ${hw(n)} ? Le cours, l’annale et tous les liens seront effacés de City Work.`;
    if(!(await ask(msg)))return;
    for(const id of ids){try{await E.dbDel(id);}catch(e){}}
    HS.sel.clear();HS.on=false;window.renderAnnalesHub();if(window.kcAhTouch)window.kcAhTouch();
  }
  notif(`${hw(n)} supprimé${HS.tab==='annales'?'e':''}${n>1?'s':''}`);
}

/* clics : en mode Sélectionner, une carte / une question = cocher (jamais ouvrir) */
function pick(set,st,id,i,shift,list){
  if(shift&&st.last>=0){const a=Math.min(i,st.last),b=Math.max(i,st.last),add=!set.has(id);for(let z=a;z<=b;z++){const k=list[z];if(k)add?set.add(k):set.delete(k);}}
  else set.has(id)?set.delete(id):set.add(id);
  st.last=i;
}
D.addEventListener('click',e=>{
  const hb=e.target.closest('[data-k125h]');if(hb){e.preventDefault();e.stopPropagation();const a=hb.dataset.k125h;
    if(a==='mode'){HS.on=!HS.on;HS.sel.clear();HS.last=-1;window.renderAnnalesHub();}
    else if(a==='all'){const T=tiles();if(HS.sel.size===T.length)HS.sel.clear();else T.forEach(t=>HS.sel.add(t.dataset.open));hPaint();}
    else if(a==='mv')window.kcAnnMoveMany([...HS.sel],hb,()=>{HS.sel.clear();HS.on=false;});
    else if(a==='fin'){const I=[...HS.sel],F=finA(),u=I.every(id=>F.is(id));HS.sel.clear();HS.on=false;F.set(I,!u);}
    else if(a==='del')hDel();return;}
  if(HS.on){const t=e.target.closest('#annales-hub-list .ah-tile[data-open]');if(t){e.preventDefault();e.stopPropagation();
    pick(HS.sel,HS,t.dataset.open,+t.dataset.k125i,e.shiftKey,tiles().map(x=>x.dataset.open));hPaint();return;}}
},true);
D.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||dlgOpen())return;
  if(HS.on&&/^(annales|pdf)-hub$/.test(D.body.dataset.screen)){e.preventDefault();HS.on=false;HS.sel.clear();window.renderAnnalesHub();}
},true);
/* en quittant l'écran : le mode Sélectionner s'arrête */
new MutationObserver(()=>{const s=D.body.dataset.screen;if(!/^(annales|pdf)-hub$/.test(s)){HS.on=false;HS.sel.clear();}})
  .observe(D.body,{attributes:true,attributeFilter:['data-screen']});
})();
