/* =========================================================
   flashcards-cobalt.js — Flashcards modernisées (15 nov. 2026)
   1. Accueil des flashcards (vue « hub ») : révision du jour (à revoir + 20 nouvelles max),
      prévision des 7 prochains jours, chiffres, AJOUT RAPIDE recto/verso (Ctrl+Entrée,
      carte inversée en option, texte à trous avec {{mot}}), dossiers et cours en cartes.
   2. Révision : 4 notes façon Anki (À revoir / Difficile / Bien / Facile) avec l'intervalle
      affiché, les cartes « À revoir » reviennent plus loin dans la session, sens inversé
      ou mélangé (touche R), raccourcis 1–4, bilan de fin (erreurs à revoir).
   Remplace (sans les supprimer de content.js) : renderAFCList (vue hub seulement),
   startFCSession, renderFCCard, toggleFCFlip, fcAnswer, endFCSession.
   Données : concepts (masteryLevel, nextReview, lastReview) + fcSpacedData {interval,ease,reps,due}.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NEW_PER_DAY=20;
const dayStr=(d)=>(d||new Date()).toISOString().split('T')[0];
function G(name,def){try{const v=eval(name);return v===undefined?def:v;}catch(e){return def;}} /* variables « let » des autres scripts */

/* ───────── Données ───────── */
function concs(){return (G('concepts',[])||[]).filter(c=>kcIsCard(c));}
function fcs(){return G('flashcards',[])||[];}
function spd(){const d=G('fcSpacedData',null);return d||{};}
function sp(id){return spd()[id]||null;}
function poolAll(){return [...concs().map(c=>({...c,type:'concept'})),...fcs().map(f=>({...f,type:'flashcard'}))];}
function poolOf(key){
  if(key==='hub')return poolAll();
  if(key.startsWith('__course_')){const cid=key.slice(9);return fcs().filter(f=>f.courseId===cid).map(f=>({...f,type:'flashcard'}));}
  if(key==='__none__')return concs().filter(c=>!c.folderId).map(c=>({...c,type:'concept'}));
  const ids=new Set(descIds(key));
  return concs().filter(c=>ids.has(c.folderId)).map(c=>({...c,type:'concept'}));
}
/* Dossiers imbriqués (16 nov. 2026) : conceptFolders[].parentId */
function cfAll(){return G('conceptFolders',[])||[];}
function descIds(id){const all=cfAll(),out=[id];for(let i=0;i<out.length;i++)all.forEach(f=>{if(f.parentId===out[i]&&!out.includes(f.id))out.push(f.id);});return out;}
function isRootF(f){return !f.parentId||!cfAll().some(x=>x.id===f.parentId);}
function kidsOf(id){return cfAll().filter(f=>f.parentId===id).sort((a,b)=>(b.fav?1:0)-(a.fav?1:0));}
function ancestors(id){const all=cfAll(),out=[];let f=all.find(x=>x.id===id),n=0;while(f&&f.parentId&&n++<20){const p=all.find(x=>x.id===f.parentId);if(!p)break;out.unshift(p);f=p;}return out;}
function treeOrder(){const all=cfAll(),out=[];const walk=(f,d)=>{out.push([f,d]);all.filter(x=>x.parentId===f.id).forEach(k=>walk(k,d+1));};all.filter(isRootF).forEach(f=>walk(f,0));return out;}
function folderOptions(sel,skip){
  const bad=skip?new Set(descIds(skip)):new Set();
  return treeOrder().filter(([f])=>!bad.has(f.id)).map(([f,d])=>`<option value="${f.id}"${f.id===sel?' selected':''}>${'\u2003'.repeat(d)}${d?'└ ':''}${esc(f.name)}</option>`).join('');
}
function folderStats(id){const ids=new Set(descIds(id));return {items:concs().filter(c=>ids.has(c.folderId)).map(c=>({...c,type:'concept'})),subs:kidsOf(id).length};}
function moveFolder(id,parent){
  const all=cfAll(),f=all.find(x=>x.id===id);if(!f)return;
  if(parent&&descIds(id).includes(parent)){showNotif('Impossible : ce dossier est à l’intérieur de celui que tu déplaces','err');return;}
  if((f.parentId||null)===(parent||null))return;
  if(parent)f.parentId=parent;else delete f.parentId;
  try{saveAll();}catch(e){}
  const p=parent&&all.find(x=>x.id===parent);
  showNotif(p?`« ${f.name} » rangé dans « ${p.name} »`:`« ${f.name} » remis à la racine`,'ok');
  renderAFCList();
}
window.fcxMoveFolder=moveFolder;
window.fcxFolderOptions=folderOptions;
window.fcxAncestors=ancestors;
window.fcxSubfoldersHTML=function(key){
  const ks=kidsOf(key);if(!ks.length)return '';
  return `<div class="fcx-sec"><h2>Sous-dossiers</h2><span>${ks.length}</span></div><div class="k178-g fcx-subgrid">`+ks.map(f=>{const st=folderStats(f.id);return folderCard(f.id,f.name,'folder',st.items,f.color,st.subs);}).join('')+'</div>';
};
window.fcxNewSubfolder=function(parent){
  openModal('modal-concept-folder');
  const n=$('cfol-name');if(n)n.value='';
  const d=$('cfol-delete-btn');if(d)d.style.display='none';
  const t=$('cfol-modal-title');if(t)t.textContent='Nouveau sous-dossier';
  window._editConceptFolderId=null;window._newFolderParent=parent;
  addParentPicker(parent,null);
};
function addParentPicker(sel,skip){
  const old=$('cfol-parent-row');if(old)old.remove();
  const n=$('cfol-name');if(!n)return;
  const row=document.createElement('div');row.id='cfol-parent-row';row.className='fcx-parent-row';
  row.innerHTML=`<label for="cfol-parent">Ranger dans</label><select id="cfol-parent" class="fcx-sel"><option value="">Aucun dossier (racine)</option>${folderOptions(sel,skip)}</select>`;
  const anchor=n.closest('.fg')||n;anchor.insertAdjacentElement('afterend',row);
}
/* glisser-déposer : un dossier sur un autre dossier, ou sur « Flashcards » / « Mes dossiers » pour le remettre à la racine */
let dragF=null;
document.addEventListener('dragstart',e=>{
  const c=e.target.closest&&e.target.closest('[data-fkey]');if(!c)return;
  dragF=c.dataset.fkey;c.classList.add('fcx-dragging');
  try{e.dataTransfer.setData('text/plain','kp-folder:'+dragF);e.dataTransfer.effectAllowed='move';}catch(_){}
  document.body.classList.add('fcx-dragmode');
});
document.addEventListener('dragend',()=>{dragF=null;document.querySelectorAll('.fcx-dragging,.fcx-drop').forEach(x=>x.classList.remove('fcx-dragging','fcx-drop'));document.body.classList.remove('fcx-dragmode');});
function dropTarget(e){
  if(!dragF)return null;
  const t=e.target.closest&&e.target.closest('[data-fkey],[data-fdrop]');if(!t)return null;
  const to=t.dataset.fkey||t.dataset.fdrop;
  if(to===dragF)return null;
  if(to!=='root'&&descIds(dragF).includes(to))return null;
  return {el:t,to};
}
document.addEventListener('dragover',e=>{
  const d=dropTarget(e);
  document.querySelectorAll('.fcx-drop').forEach(x=>{if(!d||x!==d.el)x.classList.remove('fcx-drop');});
  if(!d)return;
  e.preventDefault();try{e.dataTransfer.dropEffect='move';}catch(_){}
  d.el.classList.add('fcx-drop');
});
document.addEventListener('drop',e=>{
  const d=dropTarget(e);if(!d)return;
  e.preventDefault();const id=dragF;dragF=null;
  moveFolder(id,d.to==='root'?null:d.to);
});
/* Enregistrer / supprimer un dossier depuis l'écran Flashcards (avant : le bouton « Modifier » créait un nouveau dossier) */
const _origSaveCF=window.saveConceptFolder,_origDelCF=window.deleteConceptFolder,_origOpenModal=window.openModal;
const onFc=()=>document.body.dataset.screen==='all-flashcards'||document.body.dataset.screen==='fc-editor';
if(typeof _origOpenModal==='function')window.openModal=function(id){const r=_origOpenModal.apply(this,arguments);if(id==='modal-concept-folder'){const o=$('cfol-parent-row');if(o)o.remove();window._newFolderParent=null;}return r;};
window.saveConceptFolder=function(){
  if(!onFc()&&typeof _origSaveCF==='function')return _origSaveCF.apply(this,arguments);
  const name=($('cfol-name')||{}).value;if(!name||!name.trim()){showNotif('Nom vide','');return;}
  const pr=(($('cfol-prompt')||{}).value||'').trim(),id=window._editConceptFolderId||null;
  const ps=$('cfol-parent'),parent=ps?(ps.value||null):(window._newFolderParent||null);
  const all=cfAll();
  if(id){const f=all.find(x=>x.id===id);if(f){f.name=name.trim();f.prompt=pr;if(ps&&(parent===null||!descIds(id).includes(parent))){if(parent)f.parentId=parent;else delete f.parentId;}}}
  else{const f={id:uid(),name:name.trim(),prompt:pr,collapsed:false};if(parent)f.parentId=parent;all.push(f);}
  window._newFolderParent=null;
  try{saveAll();}catch(e){}
  closeModal('modal-concept-folder');renderAFCList();
  showNotif(id?'Dossier modifié':'Dossier créé','ok');
};
window.deleteConceptFolder=function(){
  if(!onFc()&&typeof _origDelCF==='function')return _origDelCF.apply(this,arguments);
  const id=window._editConceptFolderId;if(!id)return;
  closeModal('modal-concept-folder');
  window.fcxDeleteFolders([id]);
};
/* ───────── Supprimer / sélectionner des dossiers (v69, 16 nov. 2026) ─────────
   Corbeille sur chaque dossier + bouton « Sélectionner » (plusieurs dossiers d'un coup).
   Au choix : garder les cartes (elles remontent d'un niveau) ou les supprimer avec le dossier. */
let SEL=null;/* null = pas de sélection en cours ; sinon Set des identifiants cochés */
function selBar(){
  let b=$('fcx-selbar');
  if(!SEL){if(b)b.remove();return;}
  if(!b){b=document.createElement('div');b.id='fcx-selbar';b.className='fcx-selbar';document.body.appendChild(b);}
  const n=SEL.size,tot=document.querySelectorAll('#screen-all-flashcards [data-fkey]').length;
  b.innerHTML=`<b>${n?n+' dossier'+(n>1?'s':'')+' sélectionné'+(n>1?'s':''):'Clique sur les dossiers à choisir'}</b>
    <button type="button" class="btn btn-g" onclick="fcxSelectAll()"><span class="ms">${n&&n>=tot?'remove_done':'done_all'}</span>${n&&n>=tot?'Tout décocher':'Tout sélectionner'}</button>
    <button type="button" class="btn fcx-danger" onclick="fcxDeleteSelected()"${n?'':' disabled'}><span class="ms">delete</span>Supprimer</button>
    <button type="button" class="btn btn-g" onclick="fcxSelectMode(false)">Terminer</button>`;
}
function syncSel(){
  document.body.classList.toggle('fcx-selmode',!!SEL);
  document.querySelectorAll('[data-fkey]').forEach(c=>c.classList.toggle('fcx-on',!!SEL&&SEL.has(c.dataset.fkey)));
    selBar();
}
window.fcxSelectMode=function(on){
  on=on===undefined?!SEL:!!on;
  if(on===!!SEL)return;
  SEL=on?new Set():null;syncSel();
};
window.fcxSelectAll=function(){
  if(!SEL)return;
  const keys=[...document.querySelectorAll('#screen-all-flashcards [data-fkey]')].map(c=>c.dataset.fkey);
  if(keys.length&&keys.every(k=>SEL.has(k)))SEL.clear();else keys.forEach(k=>SEL.add(k));
  syncSel();
};
window.fcxDeleteSelected=function(){if(SEL&&SEL.size)window.fcxDeleteFolders([...SEL]);};
/* v178 : en-tête d'un dossier = ouvrir / fermer ; en mode Sélectionner = cocher */
window.fcxHeadClick=function(ev,key){if(SEL&&!key.startsWith('__'))return window.fcxFoldClick(ev,key);window.k178.flip('f:'+key);};
window.fcxFoldClick=function(ev,key){
  if(SEL){if(!key.startsWith('__')){if(SEL.has(key))SEL.delete(key);else SEL.add(key);syncSel();}return;}
  afcOpenView(key);
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SEL&&!document.querySelector('.kc-dlg-bg'))window.fcxSelectMode(false);});
window.fcxDeleteFolders=function(ids){
  const all=cfAll();
  ids=(ids||[]).filter(id=>all.some(f=>f.id===id));
  if(!ids.length){showNotif('Choisis au moins un dossier','err');return;}
  /* un sous-dossier d'un dossier déjà choisi est compris dedans */
  const top=ids.filter(id=>!ancestors(id).some(a=>ids.includes(a.id)));
  const inside=new Set();top.forEach(id=>descIds(id).forEach(x=>inside.add(x)));
  const cs=G('concepts',[])||[];
  const isCard=c=>kcIsCard(c);
  const nCards=cs.filter(c=>inside.has(c.folderId)&&isCard(c)).length,nSub=inside.size-top.length;
  const names=top.map(id=>(all.find(f=>f.id===id)||{}).name||'Dossier');
  const run=withCards=>{
    if(withCards){
      const sd=spd();
      for(let i=cs.length-1;i>=0;i--){const c=cs[i];if(!inside.has(c.folderId))continue;if(isCard(c)){try{delete sd[c.id];}catch(e){}cs.splice(i,1);}else c.folderId=null;}
      for(let i=all.length-1;i>=0;i--)if(inside.has(all[i].id))all.splice(i,1);
    }else{
      top.forEach(id=>{
        const f=all.find(x=>x.id===id);if(!f)return;
        const par=f.parentId&&all.some(x=>x.id===f.parentId)?f.parentId:null;
        cs.forEach(c=>{if(c.folderId===id)c.folderId=par;});
        all.forEach(x=>{if(x.parentId===id){if(par)x.parentId=par;else delete x.parentId;}});
        const i=all.indexOf(f);if(i>=0)all.splice(i,1);
      });
    }
    try{saveAll();}catch(e){}
    const v=G('_afcView','hub');
    if(v!=='hub'&&!String(v).startsWith('__')&&!cfAll().some(f=>f.id===v)){try{_afcView='hub';}catch(e){}}
    SEL=null;syncSel();
    renderAFCList();
    const what=top.length>1?top.length+' dossiers supprimés':'Dossier supprimé';
    showNotif(withCards&&nCards?`${what} avec ${nCards} carte${nCards>1?'s':''}`:nCards?`${what} · les cartes sont gardées`:what,'ok');
  };
  const title=top.length>1?`Supprimer ${top.length} dossiers ?`:`Supprimer « ${names[0]} » ?`;
  if(typeof window.kcDlg!=='function'){if(confirm(title+(nCards?' Les cartes sont gardées.':'')))run(false);return;}
  const list=top.length>1?`<p class="fcx-deltxt">${names.slice(0,6).map(esc).join(', ')}${names.length>6?'…':''}</p>`:'';
  const cont=[nCards?`${nCards} carte${nCards>1?'s':''}`:'',nSub?`${nSub} sous-dossier${nSub>1?'s':''}`:''].filter(Boolean).join(' et ');
  window.kcDlg({title,icon:'delete',sub:cont?`Contient ${cont}`:(top.length>1?'Ces dossiers sont vides':'Ce dossier est vide'),
    body:list+(cont?`<div class="fcx-delopt">
        <label><input type="radio" name="fcx-delmode" value="keep" checked><span><b>Garder ${nCards?'les cartes':'les sous-dossiers'}</b><small>${nCards?'Les cartes ne sont pas perdues : elles remontent d’un niveau (dans « Sans dossier » ou le dossier parent).':'Les sous-dossiers remontent d’un niveau.'}</small></span></label>
        <label><input type="radio" name="fcx-delmode" value="all"><span><b>Tout supprimer</b><small>Le dossier${nSub?', ses sous-dossiers':''}${nCards?' et ses '+nCards+' carte'+(nCards>1?'s':''):''} : c’est définitif.</small></span></label>
      </div>`:''),
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn fcx-danger" data-ok><span class="ms">delete</span>Supprimer</button>',
    onOk(bg){const r=bg.querySelector('input[name="fcx-delmode"]:checked');run(!!r&&r.value==='all');}});
};
/* Ctrl + Entrée n'importe où sur l'écran Flashcards (v69) : accueil = ajout rapide, dossier = nouvelle carte dans l'éditeur */
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.key!=='Enter'||e.defaultPrevented)return;
  if(document.body.dataset.screen!=='all-flashcards')return;
  if(document.querySelector('.kc-dlg-bg,.mdbg.open'))return;
  e.preventDefault();
  const v=G('_afcView','hub');
  if(v==='hub'&&!G('_afcSearchOpen',false)){
    const fr=$('fcx-front'),bk=$('fcx-back');
    if(fr&&bk&&fr.value.trim()&&(bk.value.trim()||/\{\{.+?\}\}/.test(fr.value))){window.fcxQuickAdd();return;}
    if(fr){fr.scrollIntoView({block:'center',behavior:'smooth'});(fr.value.trim()?bk:fr).focus({preventScroll:true});}
  }else if(v&&v!=='hub'&&typeof window.fceOpen==='function')window.fceOpen(v,null,{add:true});
});
/* Recherche : barre intégrée sous l'en-tête (avant : cachée sous la barre du haut, texte invisible) */
window.toggleAFCSearch=function(force){
  const open=force===undefined?!G('_afcSearchOpen',false):!!force;
  try{_afcSearchOpen=open;}catch(e){}
  const bar=$('afc-search-bar'),inp=$('afc-search-input'),wrap=$('afc-wrap');if(!bar)return;
  bar.style.display=open?'flex':'none';
  if(wrap)wrap.style.paddingTop='';
  const hdr=$('afc-hub-header'),ar=$('afc-action-row');
  if(open){if(inp){inp.value='';setTimeout(()=>inp.focus(),30);}}
  else{if(hdr)hdr.style.display='';if(ar)ar.style.display='';renderAFCList();}
};
function isDue(c){
  const d=sp(c.id);
  if(d&&d.due&&d.due<=dayStr())return true;
  return !!(c.nextReview&&new Date(c.nextReview)<=new Date());
}
function isNew(c){return !sp(c.id)&&!c.lastReview;}
function level(c){
  if(typeof c.masteryLevel==='number'&&c.lastReview)return c.masteryLevel;
  const d=sp(c.id);return d?Math.min(5,d.reps||0):0;
}
function mastered(c){const d=sp(c.id);return level(c)>=4||!!(d&&d.interval>=21);}
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function todayPool(items){
  const due=items.filter(isDue),nw=items.filter(x=>isNew(x)&&!isDue(x)).slice(0,NEW_PER_DAY);
  return {due,nw,all:[...shuf(due),...nw]};
}

/* ───────── Répétition espacée (4 notes) ───────── */
function nextState(d,g){
  let interval=(d&&d.interval)||0,ease=(d&&d.ease)||2.5,reps=(d&&d.reps)||0;
  if(g===1){reps=0;interval=0;ease=Math.max(1.3,ease-.2);}
  else if(reps===0){interval=[0,0,1,2,4][g];reps=1;if(g===2)ease=Math.max(1.3,ease-.15);if(g===4)ease+=.15;}
  else if(g===2){interval=Math.max(interval+1,Math.round(interval*1.2));ease=Math.max(1.3,ease-.15);reps++;}
  else if(g===3){interval=Math.max(interval+1,Math.round(interval*ease));reps++;}
  else{interval=Math.max(interval+2,Math.round(interval*ease*1.3));ease+=.15;reps++;}
  return {interval,ease:Math.round(ease*100)/100,reps};
}
function fmtIv(n){
  if(!n)return 'dans la session';
  if(n<30)return n+' j';
  if(n<365)return Math.round(n/30)+' mois';
  return (Math.round(n/36.5)/10)+' an'+(n>=730?'s':'');
}
function applyGrade(c,g){
  const ns=nextState(sp(c.id),g);
  const due=new Date();due.setDate(due.getDate()+Math.max(1,ns.interval));
  const store=G('fcSpacedData',null);
  if(store)store[c.id]={...ns,due:dayStr(due)};
  if(c.type==='concept'){
    const cc=(G('concepts',[])||[]).find(x=>x.id===c.id);
    if(cc){
      const l=cc.masteryLevel||0;
      cc.masteryLevel=g===1?Math.max(0,l-1):g===2?l:g===3?Math.min(5,l+1):Math.min(5,l+2);
      if(cc.masteryLevel>=5)cc.state='learned';
      cc.lastReview=new Date().toISOString();cc.nextReview=due.toISOString();
    }
  }
  clearTimeout(applyGrade._t);applyGrade._t=setTimeout(()=>{try{saveAll();}catch(e){}},300);
}

/* ───────── 1. Accueil des flashcards ───────── */
/* v178 : une tuile = un paquet (petite carte avec le nombre à revoir) */
function folderCard(key,name,icon,items,color,subs,fin,own){
  const K=window.k178,due=items.filter(isDue).length,nw=items.filter(x=>isNew(x)&&!isDue(x)).length,ed=!key.startsWith('__');
  return K.tile({cls:'fcx-k'+(SEL&&SEL.has(key)?' fcx-on':'')+(fin?' k178-fin':''),attr:`onclick="fcxFoldClick(event,'${key}')"${ed?` draggable="true" data-fkey="${key}"`:''}`,name,tr:!ed&&key==='__none__',
    pv:`<span class="k178-cd${due&&!fin?' due':''}"${color?` style="--dc:${esc(color)}"`:''}><i>${fin?'<span class="ms">check</span>':due?due:nw?nw:items.length?'<span class="ms">check</span>':'<span class="ms">add</span>'}</i></span>${ed?'<span class="k178-ck" aria-hidden="true"><span class="ms">check</span></span>':''}`,
    meta:`${K.pl(items.length,'carte')}${subs?` · ${K.pl(subs,'dossier')}`:''}${due?` · <span class="k178-due">${due} à revoir</span>`:nw&&nw===items.length?' · jamais vues':nw?` · ${nw} jamais vue${nw>1?'s':''}`:''}`,
    acts:own?'':`${items.length?`<button type="button" class="k178-m k178-go" title="Réviser" aria-label="Réviser" onclick="event.stopPropagation();fcxStartKey('${key}')"><span class="ms">play_arrow</span></button>`:''}${ed?K.fav.btn((cfAll().find(x=>x.id===key)||{}).fav,`onclick="event.stopPropagation();fcxFav('${key}')"`):''}${K.mb(`onclick="event.stopPropagation();fcxFoldMenu(this,'${key}')"`,'Options')}`});
}
/* v224 : paquet ou dossier favori (f.fav) */
window.fcxFav=function(k){const f=cfAll().find(x=>x.id===k);if(!f)return;if(f.fav)delete f.fav;else f.fav=1;try{saveAll();}catch(e){}renderAFCList();window.k178.fav.say(f.name,f.fav);};
window.fcxFoldMenu=function(b,key){
  const ed=!key.startsWith('__'),L=[['edit_note','Modifier les cartes',()=>fceOpen(key)],['add','Ajouter des cartes',()=>fceOpen(key,null,{add:true})],['auto_awesome','Ajouter avec une IA',()=>fcxAI(key)]];
  L.unshift(['open_in_full','Ouvrir',()=>afcOpenView(key)]);
  if(ed){const f=cfAll().find(x=>x.id===key)||{};
    L.push('-',['create_new_folder','Ajouter un dossier dedans',()=>fcxNewSubfolder(key)],window.k178.fav.item(f.fav,()=>fcxFav(key)),['edit','Renommer',()=>renameF(key)],['drive_file_move','Ranger dans un dossier…',()=>fcxEditFolder(key)],['palette','Couleur…',()=>colorF(key,b)],['task_alt',f.fin?'Remettre à réviser':'Marquer comme terminé',()=>finF([key],!f.fin)],['checklist','Sélectionner',()=>{fcxSelectMode(true);fcxFoldClick(null,key);}],'-',['delete','Supprimer',()=>fcxDeleteFolders([key]),'bad']);}
  if(window.kcLienItem&&(ed||key==='__none__')){const i=L.indexOf('-');L.splice(i<0?L.length:i,0,window.kcLienItem('fc',key));}
  if(window.kcAhMenu)kcAhMenu(b,L);else fceOpen(key);
};
window.fcxNewFolder=function(){openModal('modal-concept-folder');$('cfol-name').value='';$('cfol-delete-btn').style.display='none';$('cfol-modal-title').textContent='Nouveau dossier';window._editConceptFolderId=null;};
/* v178 : renommer, couleur, terminé (f.fin : le paquet quitte la révision du jour et va dans « Terminés ») */
async function renameF(k){const f=cfAll().find(x=>x.id===k);if(!f)return;const n=await kcPrompt('Nouveau nom',f.name);if(!n||!n.trim())return;f.name=n.trim();try{saveAll();}catch(e){}renderAFCList();}
function colorF(k,b){const f=cfAll().find(x=>x.id===k);if(!f||!window.kcDirColor)return;setTimeout(()=>kcDirColor(f.color||'#3b82f6',b,(c,ok)=>{if(!ok)return;f.color=c;try{saveAll();}catch(e){}renderAFCList();},'Couleur du dossier'),0);}
function finF(ids,v){const L=cfAll().filter(f=>ids.includes(f.id));L.forEach(f=>{if(v)f.fin=1;else delete f.fin;});try{saveAll();}catch(e){}renderAFCList();showNotif(L.length===1?`« ${L[0].name} » : ${v?'terminé, rangé en bas de la page':'de nouveau à réviser'}`:'Rangé','ok');}
function finSet(){const S=new Set();cfAll().filter(f=>f.fin).forEach(f=>descIds(f.id).forEach(i=>S.add(i)));return S;}
function poolLive(){const S=finSet();return S.size?poolAll().filter(c=>!(c.folderId&&S.has(c.folderId))):poolAll();}
let FQ='',FF='';
window.fcxFilter=function(f){FF=f;renderAFCList();};
function renderHub(){
  const hdr=$('afc-hub-header'),ar=$('afc-action-row'),list=$('afc-list'),wrap=$('afc-wrap'),title=$('afc-topbar-title'),K=window.k178;
  if(!list)return;
  if(title)title.textContent='Flashcards';
  if(wrap){wrap.classList.add('fcx-hubmode');wrap.style.paddingTop='';}
  const scr=$('screen-all-flashcards');if(scr)scr.classList.add('fcx-hub');
  if(hdr)hdr.style.display='';
  const all=poolLive(),tp=todayPool(all),nToday=tp.all.length,any=poolAll().length;
  const nMast=all.filter(mastered).length,nNew=all.filter(isNew).length,nLearn=Math.max(0,all.length-nMast-nNew),nDue=all.filter(isDue).length;
  const nx=all.map(c=>{const s=sp(c.id);return s&&s.due||'';}).filter(x=>x>dayStr()).sort()[0],nd=nx?Math.round((new Date(nx)-new Date(dayStr()))/864e5):0;
  const chip=(k,l,n)=>`<button type="button" class="${FF===k?'on':''}" aria-pressed="${FF===k}" onclick="fcxFilter('${k}')">${l}${n!=null?`<em>${K.nf(n)}</em>`:''}</button>`,play='<span class="ms">play_arrow</span>Commencer</button>';
  hdr.innerHTML=`
    <div class="hub-header kc-pagehead k176-h k178-head">
      <button class="hub-back" onclick="switchTab('home')" aria-label="Retour"><span class="ms">arrow_back</span></button>
      <div class="k176-ht"><p class="hub-kicker">Réviser</p><h1 class="hub-title">Flashcards</h1></div>
      <div class="k178-acts"><button class="btn btn-g" onclick="fcxImportAI()" title="ChatGPT, Gemini ou Claude écrit les cartes, tu colles sa réponse"><span class="ms">auto_awesome</span>Importer avec une IA</button>
      <button class="btn btn-g" onclick="fcxNewFolder()" title="Nouveau dossier"><span class="ms">create_new_folder</span>Nouveau dossier</button>
      <button class="btn btn-p" onclick="fceCreate()"><span class="ms">add</span>Créer</button></div>
    </div>
    ${K.day(!any?{t:'Aucune carte pour l’instant',s:'Écris-les, ou demande-les à ChatGPT ou Gemini avec ton PDF.',btn:'<button class="btn btn-p" onclick="fceCreate()"><span class="ms">add</span>Créer mes cartes</button>'}
      :Object.assign({ok:nMast,mid:nLearn,nw:nNew},nToday?{t:`${K.pl(nToday,'carte')} à revoir aujourd’hui`,s:`2 XP par carte sue${tp.nw.length?` · dont ${tp.nw.length} nouvelle${tp.nw.length>1?'s':''}`:''}`,btn:`<button class="btn btn-p" onclick="fcxStartToday()">${play}`}
      :{t:'Tout est à jour',s:nd?`Prochaines cartes ${nd===1?'demain':'dans '+nd+' jours'}`:'Reviens demain',btn:'<button class="btn btn-g" onclick="startAllFlashcardsHub()"><span class="ms">replay</span>Réviser quand même</button>'}))}
    ${any||cfAll().length?`<div class="k178-bar"><div class="k178-chips">${chip('','Toutes')}${chip('due','À revoir',nDue)}${chip('new','Jamais vues',nNew)}</div><label class="k178-q"><span class="ms">search</span><input type="search" id="fcx-q" placeholder="Rechercher" aria-label="Rechercher un paquet ou une carte" autocomplete="off" value="${esc(FQ)}"></label></div>`:''}`;
  if(ar){ar.style.display='none';ar.innerHTML='';}
  hubList();
}
function hubList(){
  const list=$('afc-list'),K=window.k178,cf=cfAll(),q=nrm(FQ),SA=!!q||!!SEL,byF={};
  concs().forEach(c=>{const k=c.folderId&&cf.some(f=>f.id===c.folderId)?c.folderId:'__none__';(byF[k]=byF[k]||[]).push({...c,type:'concept'});});
  const deep=id=>[].concat(...descIds(id).map(i=>byF[i]||[]));
  /* couleur : la sienne, sinon celle de son dossier, sinon une de la palette (comme Annales) */
  const hue=f=>{let x=f,n=0;while(x&&!x.color&&x.parentId&&n++<9){const p=cf.find(y=>y.id===x.parentId);if(!p)break;x=p;}return x.color||(window.kcDirCol&&kidsOf(x.id).length?window.kcDirCol({},cf.filter(isRootF).indexOf(x)):'');};
  const T=f=>({key:f.id,name:f.name||'Dossier',items:deep(f.id),color:hue(f),subs:kidsOf(f.id).length,fin:f.fin});
  const pass=x=>!FF||x.items.some(FF==='due'?isDue:isNew),show=(x,up)=>pass(x)&&(!q||up||nrm(x.name).includes(q));
  const card=x=>folderCard(x.key,x.name,'',x.items,x.color,x.subs,x.fin,x.own);
  const info=I=>({meta:'',p:I.length?Math.round(I.filter(mastered).length/I.length*100):null});
  const fold=(key,name,tiles,items,o)=>{const up=q&&nrm(name).includes(q),vis=tiles.filter(x=>show(x,up));if((q||FF)&&!vis.length)return '';
    const op=!!q||!!FF||!K.shut('f:'+key);
    return K.fold(Object.assign({name,open:op,head:`onclick="fcxHeadClick(event,'${key}')"`,meta:tiles.length?`${K.pl(tiles.length,'paquet')} · ${K.pl(new Set(tiles.flatMap(x=>x.items)).size,'carte')}`:'Vide',p:info(items).p,play:items.length?`onclick="event.stopPropagation();fcxStartKey('${key}')"`:'',
      body:vis.length?K.grid('f:'+key,vis.map(card),SA||!!FF):K.hollow('Dossier vide. Glisse un paquet ici, ou ⋯ → « Ajouter des cartes ».')},o||{}));};
  const finS=finSet(),roots=cf.filter(isRootF),live=roots.filter(f=>!f.fin),isDir=f=>kidsOf(f.id).length>0||!(byF[f.id]||[]).length;
  let html=q||FF||SEL?'':K.fav.sec('f',cf.filter(f=>f.fav&&!finS.has(f.id)).map(T).map(card));
  live.filter(isDir).sort((a,b)=>(b.fav?1:0)-(a.fav?1:0)).forEach(f=>{const own=byF[f.id]||[],kids=kidsOf(f.id).filter(k=>!k.fin).map(T);
    if(own.length)kids.unshift({key:f.id,name:'Cartes du dossier',items:own,own:1,color:hue(f)});
    html+=fold(f.id,f.name||'Dossier',kids,deep(f.id),{fav:f.fav,color:f.color||(window.kcDirCol?window.kcDirCol({},roots.indexOf(f)):''),hcls:'fcx-hd'+(SEL&&SEL.has(f.id)?' fcx-on':''),head:`draggable="true" data-fkey="${f.id}" onclick="fcxHeadClick(event,'${f.id}')"`,menu:`onclick="event.stopPropagation();fcxFoldMenu(this,'${f.id}')"`,battr:`data-fdrop="${f.id}"`,extra:'<span class="k178-ck" aria-hidden="true"><span class="ms">check</span></span>'});});
  const free=live.filter(f=>!isDir(f)).map(T);if(byF.__none__)free.push({key:'__none__',name:'Cartes sans dossier',items:byF.__none__});
  if(free.length)html+=fold('__free__',live.some(isDir)?'Sans dossier':'Mes paquets',free,[].concat(...free.map(x=>x.items)),{icon:'inbox',sys:1,sec:'data-fdrop="root"',play:''});
  const byC={};fcs().forEach(f=>{(byC[f.courseId]=byC[f.courseId]||[]).push({...f,type:'flashcard'});});
  const cs=G('courses',[])||[],ck=Object.keys(byC).map(id=>{const c=cs.find(x=>x.id===id);return {key:'__course_'+id,name:c?c.name:'Cours supprimé',items:byC[id]};});
  if(ck.length)html+=fold('__crs__','Flashcards de cours',ck,[].concat(...ck.map(x=>x.items)),{icon:'menu_book',sys:1,play:''});
  const done=cf.filter(f=>f.fin&&!ancestors(f.id).some(a=>a.fin)).map(T);
  if(done.length){const v=done.filter(x=>show(x)),op=!!q||K.shut('f:done');   /* fermé par défaut : ici la clé veut dire « ouvert » */
    if(v.length||!(q||FF))html+=K.fold({name:'Déjà fait',icon:'check_circle',sys:1,open:op,cls:'k178-done',head:`onclick="k178.flip('f:done')"`,meta:K.pl(done.length,'paquet'),body:v.length?K.grid('f:done',v.map(card),SA):K.none()});}
  if(q)html+=`<button type="button" class="k178-more" onclick="fcxDeepSearch()"><span class="ms">manage_search</span> Chercher « <span translate="no">${esc(FQ.trim())}</span> » dans le texte des cartes</button>`;
  list.innerHTML=html||(FF?K.empty('task_alt',FF==='due'?'Rien à revoir':'Tout a déjà été vu','Choisis « Toutes » pour voir tous tes paquets.'):poolAll().length?K.none():'');
  if(SEL)syncSel();
}
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
document.addEventListener('input',e=>{if(e.target&&e.target.id==='fcx-q'){FQ=e.target.value;hubList();}});
/* l'ancienne recherche (mot dans le recto / verso) */
window.fcxDeepSearch=function(){const v=FQ.trim();FQ='';toggleAFCSearch(true);const i=$('afc-search-input');if(i){i.value=v;renderAFCSearch();}};
window.fcxEditFolder=function(key){
  const cf=G('conceptFolders',[])||[];const f=cf.find(x=>x.id===key);
  openModal('modal-concept-folder');
  const n=$('cfol-name');if(n)n.value=f?f.name:'';
  const d=$('cfol-delete-btn');if(d)d.style.display='inline-flex';
  const t=$('cfol-modal-title');if(t)t.textContent='Modifier le dossier';
  window._editConceptFolderId=key;
  addParentPicker(f&&f.parentId||'',key);
};
/* v101 : l'ajout rapide est une fenêtre (avant : un grand bloc sur l'accueil) */
window.fcxQuick=function(folder){
  let last='';try{last=localStorage.getItem('fcx_last_folder')||'';}catch(e){}
  let both='';try{both=localStorage.getItem('fcx_both')==='1'?' checked':'';}catch(e){}
  kcDlg({title:'Ajout rapide',icon:'bolt',sub:'Entoure un mot avec {{ }} pour en faire un texte à trous',
    body:`<div class="fcx-quick"><label>Recto<textarea id="fcx-front" rows="2" placeholder="Question, terme…"></textarea></label><label>Verso<textarea id="fcx-back" rows="3" placeholder="Réponse, définition…"></textarea></label>
      <div class="fcx-quick-b"><select id="fcx-folder" class="fcx-sel" aria-label="Dossier"><option value="">Sans dossier</option>${folderOptions(folder||last)}</select>
      <label class="fcx-chk"><input type="checkbox" id="fcx-both"${both} onchange="try{localStorage.setItem('fcx_both',this.checked?'1':'0')}catch(e){}"> Carte inversée aussi</label></div></div>`,
    foot:'<button class="btn btn-g" data-x>Terminé</button><button class="btn btn-p" data-ok><span class="ms">add</span>Ajouter</button>',
    onOk(){fcxQuickAdd();return false;},onOpen(bg){setTimeout(()=>{const f=$('fcx-front');if(f)f.focus();},60);
      bg.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();e.stopPropagation();fcxQuickAdd();}});}});
};
window.fcxQuickAdd=function(){
  const fr=$('fcx-front'),bk=$('fcx-back');if(!fr||!bk)return;
  const front=fr.value.trim(),back=bk.value.trim();
  const folderId=($('fcx-folder')||{}).value||null;
  try{localStorage.setItem('fcx_last_folder',folderId||'');}catch(e){}
  const list=G('concepts',null);if(!list){showNotif('Flashcards indisponibles','err');return;}
  const mk=(term,def)=>({id:uid(),term,questionId:null,state:'toExplain',definition:def,keywords:[],masteryLevel:0,nextReview:null,lastReview:null,createdAt:new Date().toISOString(),folderId});
  let added=0;
  const cloze=[...front.matchAll(/\{\{(.+?)\}\}/g)];
  if(cloze.length){
    // Texte à trous : une carte par trou ; le verso = la phrase complète (+ le verso tapé, s'il y en a un)
    const full=front.replace(/\{\{(.+?)\}\}/g,'$1');
    cloze.forEach((m,i)=>{
      let k=0;const q=front.replace(/\{\{(.+?)\}\}/g,(all,w)=>(k++===i?'[ … ]':w));
      list.push(mk(q,m[1]+'\n\n'+full+(back?'\n\n'+back:'')));added++;
    });
  }else{
    if(!front||!back){showNotif(!front?'Écris le recto':'Écris le verso','err');(front?bk:fr).focus();return;}
    list.push(mk(front,back));added++;
    if(($('fcx-both')||{}).checked){list.push(mk(back,front));added++;}
  }
  try{saveAll();}catch(e){}
  showNotif(added>1?`${added} cartes ajoutées`:'Carte ajoutée','ok');
  if(G('_afcView','hub')==='hub'&&document.body.dataset.screen==='all-flashcards')renderHub();
  fr.value='';bk.value='';fr.focus();
};
window.fcxStartToday=function(){
  const tp=todayPool(poolLive());
  if(!tp.all.length){showNotif('Rien à revoir aujourd’hui','ok');return;}
  startFCSession(tp.all,'all-flashcards');
};
window.fcxStartKey=function(key){
  const items=poolOf(key);const tp=todayPool(items);
  const pool=tp.all.length?tp.all:items;
  if(!pool.length){showNotif('Aucune carte dans ce dossier','err');return;}
  startFCSession(pool,'all-flashcards');
};
const _origRender=window.renderAFCList;
window.renderAFCList=function(){
  const wrap=$('afc-wrap');
  if(G('_afcView','hub')!=='hub'||G('_afcSearchOpen',false)){
    if(wrap)wrap.classList.remove('fcx-hubmode');
    const scr=$('screen-all-flashcards');if(scr)scr.classList.remove('fcx-hub');
    return _origRender.apply(this,arguments);
  }
  try{renderHub();}catch(e){console.warn('[flashcards]',e);if(wrap)wrap.classList.remove('fcx-hubmode');return _origRender.apply(this,arguments);}
};

/* ───────── 2. Révision ───────── */
let S=null,flipped=false,tx=0,ty=0;
function getDir(){try{return localStorage.getItem('fcx_dir')||'td';}catch(e){return 'td';}}
const DIR_LBL={td:'Terme → Déf.',dt:'Déf. → Terme',mix:'Mélangé'};
function syncDir(){const l=$('fcx-dir-lbl');if(l)l.textContent=DIR_LBL[getDir()];}
window.fcxToggleDir=function(){
  const order=['td','dt','mix'],n=order[(order.indexOf(getDir())+1)%3];
  try{localStorage.setItem('fcx_dir',n);}catch(e){}
  syncDir();if(S&&S.cards[S.cur]){S.cards.forEach(c=>{delete c._rev;});window.renderFCCard();}
};
function setFlip(on){
  flipped=on;try{_fcFlipped=on;}catch(e){}
  const card=$('cfcard');if(card){card.classList.toggle('flipped',on);card.setAttribute('aria-pressed',on?'true':'false');}
  const ar=$('fc-answer-row');if(ar)ar.classList.toggle('visible',on);
  const rv=$('fcx-reveal');if(rv)rv.hidden=on;
}
/* v101 : XP (et argent de la ville) rétablis. Une carte compte une fois par session : +2 sue, +1 sinon ; +10 dès 10 cartes */
function showXP(){const e=$('fcx-xp');if(!e)return;e.hidden=!(S&&S.xp);const b=e.querySelector('b');if(b)b.textContent=S?S.xp:0;if(S&&S.xp){e.classList.remove('up');void e.offsetWidth;e.classList.add('up');}}
function giveXP(n,kind){if(!S||!n||typeof gamAward!=='function')return;try{gamAward(n,kind||'activity',{q:0},{silent:true});S.xp+=n;showXP();}catch(e){}}
window.startFCSession=function(cards,returnTo){
  S={cards:shuf(cards.map(c=>({...c}))),cur:0,correct:0,returnTo:returnTo||'concepts',stats:{1:0,2:0,3:0,4:0},first:{},again:{},t0:Date.now(),done:0,xp:0};
  showXP();
  try{fcSess=S;}catch(e){}
  const end=$('fcx-end');if(end){end.hidden=true;end.innerHTML='';}
  document.body.classList.remove('fcx-ended');
  showScreen('concept-fc');
  syncDir();
  window.renderFCCard();
  const stage=document.querySelector('#screen-concept-fc .fc-stage');
  if(stage&&!stage._fcxSwipe){
    stage._fcxSwipe=true;
    stage.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY;},{passive:true});
    stage.addEventListener('touchend',e=>{
      const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
      if(Math.abs(dx)<50||Math.abs(dx)<Math.abs(dy))return;
      if(flipped)window.fcAnswer(dx>0?3:1);else if(dx<0)nextFCCardNav();else prevFCCard();
    },{passive:true});
    // L'ancien gestionnaire de content.js est désactivé pour ne pas noter deux fois
    stage._fcSwipeInit=true;
  }
};
window.renderFCCard=function(dir){
  if(!S)return;
  const c=S.cards[S.cur],total=S.cards.length;if(!c)return;
  /* v72 : la carte revient côté question SANS animation avant d'afficher la suivante.
     Avant, elle se retournait en 0,5 s pendant que le nouveau contenu était déjà là → on voyait la réponse de la carte suivante. */
  const inner0=$('cfcard-inner');
  if(inner0){inner0.style.transition='none';const cd=$('cfcard');if(cd)cd.classList.remove('flipped');void inner0.offsetWidth;}
  setFlip(false);
  if(inner0)requestAnimationFrame(()=>requestAnimationFrame(()=>{inner0.style.transition='';}));
  $('cfprog').style.width=(S.cur/total*100)+'%';
  $('cfn').textContent=`${S.cur+1} / ${total}`;
  const lv=level(c);
  $('cfmeta').innerHTML=c._again?'<span class="fcx-tag again">À revoir</span>':isNew(c)?'<span class="fcx-tag new">Nouvelle</span>':
    `<span class="fcx-lv" title="Niveau ${lv}/5">${[0,1,2,3,4].map(i=>`<i class="${i<lv?'on':''}"></i>`).join('')}</span>`;
  const d=getDir();
  if(c._rev===undefined)c._rev=d==='dt'?true:d==='mix'?Math.random()<.5:false;
  const rev=c._rev,def=c.definition||'—';
  const lblF=document.querySelector('#screen-concept-fc .fc-front .fc-face-label'),lblB=document.querySelector('#screen-concept-fc .fc-back .fc-face-label');
  if(lblF)lblF.textContent=rev?'Définition':'Recto';
  if(lblB)lblB.textContent=rev?'Terme':'Verso';
  const ft=$('cfterm'),bt=$('cfdef');
  const sh=h=>typeof fcxSafeHtml==='function'&&h?fcxSafeHtml(h):null;
  const tH=sh(c.termHtml),dH=sh(c.defHtml);
  const put=(el,html,txt)=>{if(html)el.innerHTML=html;else el.textContent=txt;};
  put(ft,rev?dH:tH,rev?def:(c.term||''));put(bt,rev?tH:dH,rev?(c.term||''):def);
  ft.classList.toggle('fcx-long',(ft.textContent||'').length>140);bt.classList.toggle('fcx-long',(bt.textContent||'').length>140);
  const kw=$('cfkw-hint');
  if(kw)kw.innerHTML=c.keywords&&c.keywords.length?`<div class="fcx-kws">${c.keywords.map(k=>`<span>${esc(k)}</span>`).join('')}</div>`:'';
  const imgQ=c.imageQ||c.image||null,imgA=c.imageA||null;
  const [fi,bi]=rev?[imgA,imgQ]:[imgQ,imgA];
  const qEl=$('cfimg-q'),qImg=$('cfimg-q-el'),aEl=$('cfimg-a'),aImg=$('cfimg-a-el');
  if(qEl&&qImg){if(fi){qImg.src=fi;qEl.style.display='block';}else{qEl.style.display='none';qImg.removeAttribute('src');}}
  if(aEl&&aImg){if(bi){aImg.src=bi;aEl.style.display='block';}else{aEl.style.display='none';aImg.removeAttribute('src');}}
  const st=sp(c.id);
  [2,3,4].forEach(g=>{const el=$('fcx-i'+g);if(el)el.textContent=fmtIv(Math.max(1,nextState(st,g).interval));});
  const pb=$('fc-prev-btn');if(pb)pb.disabled=S.cur===0;
  const card=$('cfcard');
  if(dir&&card){card.classList.add(dir==='right'?'fc-slide-right':'fc-slide-left');card.addEventListener('animationend',()=>card.classList.remove('fc-slide-right','fc-slide-left'),{once:true});}
};
window.toggleFCFlip=function(){if(S&&!document.body.classList.contains('fcx-ended'))setFlip(!flipped);};
window.fcAnswer=function(g){
  if(!S)return;
  if(g===true)g=3;else if(g===false)g=1;
  g=Math.max(1,Math.min(4,g|0));
  if(!flipped){setFlip(true);return;}
  const c=S.cards[S.cur];if(!c||S._busy)return;
  S._busy=true;
  applyGrade(c,g);S.stats[g]++;S.done++;
  if(S.first[c.id]===undefined){S.first[c.id]=g;if(typeof kcCountKind==='function')kcCountKind('f',1);if(g>=2)S.correct++;const X=G('GAM_XP',{})||{};giveXP(g>=2?(X.fcKnew||2):(X.fcAgain||1));}
  if(g===1){
    S.again[c.id]=(S.again[c.id]||0)+1;
    if(S.again[c.id]<=3){const pos=Math.min(S.cards.length,S.cur+5);S.cards.splice(pos,0,{...c,_again:true,_rev:c._rev});}
  }
  const card=$('cfcard');
  card.classList.add(g>=2?'cf-swipe-right':'cf-swipe-left');
  setTimeout(()=>{
    card.classList.remove('cf-swipe-right','cf-swipe-left');
    S._busy=false;S.cur++;
    if(S.cur>=S.cards.length){window.endFCSession();return;}
    window.renderFCCard('right');
  },220);
};
function exitSession(){
  const rt=S?S.returnTo:'all-flashcards';
  document.body.classList.remove('fcx-ended');
  const end=$('fcx-end');if(end){end.hidden=true;end.innerHTML='';}
  S=null;
  if(rt==='course')showScreen('course');else switchTab(rt);
}
window.fcxExit=exitSession;
window.fcxRetryErrors=function(){
  if(!S)return;
  const ids=Object.keys(S.first).filter(id=>S.first[id]===1);
  const pool=poolAll().filter(c=>ids.includes(c.id));
  const rt=S.returnTo;
  if(!pool.length){exitSession();return;}
  startFCSession(pool,rt);
};
window.endFCSession=function(){
  if(!S){exitSession();return;}
  if(!S.done){exitSession();return;}
  const firstN=Object.keys(S.first).length,ok=S.correct,pct=firstN?Math.round(ok/firstN*100):0;
  const errs=Object.values(S.first).filter(g=>g===1).length;
  const secs=Math.round((Date.now()-S.t0)/1000),mm=Math.floor(secs/60),ss=secs%60;
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);const tk=dayStr(tomorrow);
  const dueTomorrow=poolAll().filter(c=>{const s=sp(c.id);return s&&s.due&&s.due<=tk;}).length;
  const tot=S.stats[1]+S.stats[2]+S.stats[3]+S.stats[4]||1;
  const seg=(g,cls)=>S.stats[g]?`<i class="${cls}" style="flex:${S.stats[g]}"></i>`:'';
  try{if(typeof pushSessionHistory==='function')pushSessionHistory({type:'flashcards',total:firstN,correct:ok,secs});}catch(e){}
  if(firstN>=10&&!S.paid){S.paid=1;giveXP((G('GAM_XP',{})||{}).session||10);}
  const end=$('fcx-end');
  document.body.classList.add('fcx-ended');
  end.innerHTML=`<div class="fcx-end-card">
    <div class="fcx-end-ic"><span class="ms">${pct>=80?'emoji_events':pct>=50?'trending_up':'fitness_center'}</span></div>
    <h2>Session terminée</h2>
    <p class="fcx-end-sub">${pct>=80?'Excellent, tu maîtrises bien ces cartes.':pct>=50?'Bon travail, encore un effort sur les cartes ratées.':'Les cartes ratées reviendront vite : c’est comme ça qu’on retient.'}</p>
    <div class="fcx-end-pct"><b>${pct} %</b><span>réussies du premier coup</span></div>
    <div class="fcx-end-bar">${seg(1,'g1')}${seg(2,'g2')}${seg(3,'g3')}${seg(4,'g4')}</div>
    <div class="fcx-end-leg"><span><i class="g1"></i>À revoir ${S.stats[1]}</span><span><i class="g2"></i>Difficile ${S.stats[2]}</span><span><i class="g3"></i>Bien ${S.stats[3]}</span><span><i class="g4"></i>Facile ${S.stats[4]}</span></div>
    <div class="fcx-end-grid">
      <div><b>${firstN}</b><span>cartes</span></div>
      <div><b>${mm}:${String(ss).padStart(2,'0')}</b><span>temps</span></div>
      <div><b>${dueTomorrow}</b><span>à revoir demain</span></div>
    </div>
    ${window.kxGain?kxGain(S.xp):''}
    <div class="fcx-end-btns">
      ${errs?`<button class="btn btn-g" onclick="fcxRetryErrors()"><span class="ms">replay</span>${errs>1?`Revoir mes ${errs} erreurs`:'Revoir mon erreur'}</button>`:''}
      <button class="btn btn-p" onclick="fcxExit()">Terminer</button>
    </div>
  </div>`;
  end.hidden=false;
  $('cfprog').style.width='100%';
};
// Raccourcis : 1–4 = note, R = sens, Entrée = retourner / « Bien », Échap = terminer
document.addEventListener('keydown',e=>{
  if(document.body.dataset.screen!=='concept-fc'||!S)return;
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(document.body.classList.contains('fcx-ended')){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();exitSession();}return;}
  if(/^[1-4]$/.test(e.key)){e.preventDefault();window.fcAnswer(+e.key);return;}
  if(e.key==='r'||e.key==='R'){e.preventDefault();window.fcxToggleDir();return;}
  if(e.key==='Enter'){e.preventDefault();if(flipped)window.fcAnswer(3);else setFlip(true);return;}
  if(e.key==='Escape'){e.preventDefault();window.endFCSession();}
});
})();
