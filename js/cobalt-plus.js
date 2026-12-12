/* =========================================================
   cobalt-plus.js — ajouts du 15 nov. 2026 (soir)
   1. Carte mentale d'une MATIÈRE : kmapOpenForFolder(fid) → racine = matière, branches = dossiers → cours
      (rouvre la carte déjà créée : champ folderId dans l'index kcu_maps).
   2. Annales rangées en DOSSIERS : remplace renderAnnalesHub (content.js).
      Dossiers dans localStorage kp_annale_groups = [{id,name,open}] ; chaque annale (folder isAnnale)
      porte f.annaleGroup = id du dossier (sauvé avec saveAll). Glisser une annale sur un dossier,
      ou bouton « Déplacer » (menu). Supprimer un dossier ne supprime pas ses annales.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(name,def){try{const v=eval(name);return v===undefined?def:v;}catch(e){return def;}}
const uidx=()=>(typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,7));

/* ───────── 1. Carte mentale d'une matière ───────── */
window.kmapOpenForFolder=function(fid){
  const KMo=window.KM;
  const f=(G('folders',[])||[]).find(x=>x.id===fid);
  if(!f){showNotif('Matière introuvable','err');return;}
  if(!KMo||typeof KMo.boardFromTree!=='function'){showNotif('Les cartes mentales ne sont pas chargées : recharge la page.','err');return;}
  const idx=KMo.index();
  const ex=idx.filter(m=>m.folderId===fid).sort((a,b)=>(b.updated||0)-(a.updated||0))[0];
  if(ex){KMo.openBoard(ex.id);return;}
  const sfs=(G('subFolders',[])||[]).filter(s=>s.folderId===fid);
  const cs=(G('courses',[])||[]).filter(c=>c.folderId===fid);
  const leaf=c=>({t:c.name});
  const tree={t:f.name,kids:[
    ...sfs.map(sf=>({t:sf.name,kids:cs.filter(c=>c.subFolderId===sf.id).map(leaf)})),
    ...cs.filter(c=>!c.subFolderId||!sfs.some(s=>s.id===c.subFolderId)).map(leaf)
  ]};
  const id=KMo.boardFromTree(f.name,tree,{});
  if(!id)return;
  const m=KMo.index().find(x=>x.id===id);if(m){m.folderId=fid;KMo.saveIndex();}
  KMo.openBoard(id);
  showNotif(tree.kids.length?'Carte créée avec les dossiers et cours de « '+f.name+' »':'Carte vierge créée : ajoute tes idées','ok');
};

/* ───────── 2. Annales en dossiers ───────── */
const GK='kp_annale_groups';
function groups(){try{const a=JSON.parse(localStorage.getItem(GK)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function saveGroups(a){try{localStorage.setItem(GK,JSON.stringify(a));}catch(e){}}
function annales(){return (G('folders',[])||[]).filter(f=>f.isAnnale);}
/* v98 (2 déc. 2026) : page refaite — trois onglets (Annales / Cours reliés / Mes PDF), une liste nette, un menu ⋯ toujours visible sur chaque ligne et chaque dossier */
const TABS=[['annales','Annales'],['cours','Cours reliés'],['pdf','Mes PDF']];
let TAB='annales',Q='';try{const t=localStorage.getItem('kp_ah_tab');if(TABS.some(x=>x[0]===t))TAB=t;}catch(e){}
window.kcAhTab=()=>TAB;
window.kcAhGo=t=>{TAB=t;Q='';const i=$('ah-q');if(i)i.value='';try{localStorage.setItem('kp_ah_tab',t);}catch(e){}renderAnnalesHub();};
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const hit=n=>!Q||fold(n).includes(fold(Q));
const pl=(n,w)=>n+' '+w+(n>1?'s':'');
function qsOf(fid){const c=new Set((G('courses',[])||[]).filter(x=>x.folderId===fid).map(x=>x.id));return (G('questions',[])||[]).filter(q=>c.has(q.courseId));}
function row(f){
  const qs=qsOf(f.id),gd=typeof getDiff==='function'?getDiff:()=>'new';let seen=0,ok=0;qs.forEach(q=>{const d=gd(q.id);if(d!=='new')seen++;if(d==='easy'||d==='acquired'||d==='medium')ok++;});
  return tile({id:f.id,ic:'history_edu',name:f.name,drag:f.id,k:'annale',play:qs.length>0,p:qs.length?Math.round(ok/qs.length*100):0,
    meta:`<span>${pl(qs.length,'question')}</span>${seen?`<span>${seen===qs.length?'toutes vues':seen+' vue'+(seen>1?'s':'')}</span>`:''}`});
}
/* v101 : une annale, un cours relié, un PDF = la même carte que les dossiers de flashcards */
function tile(x){return `<div class="ah-row ah-tile"${x.drag?` draggable="true" data-annale-fid="${x.drag}"`:''} data-open="${esc(x.id)}" role="button" tabindex="0">
    <div class="fcx-fold-top"><span class="fcx-fold-ic" style="--c:${x.c||'var(--kc-primary)'}"><span class="ms">${x.ic}</span></span>
      <div class="fcx-fold-acts"><button type="button" class="fcx-mini ah-mb" data-ahm="${x.k}" data-id="${esc(x.id)}" aria-label="Options"><span class="ms">more_horiz</span></button>${x.play?`<button type="button" class="fcx-mini fcx-play" data-ahplay="${esc(x.id)}" title="Réviser" aria-label="Réviser"><span class="ms">play_arrow</span></button>`:''}</div></div>
    <div class="fcx-fold-name" translate="no" title="${esc(x.name)}">${esc(x.name)}</div><div class="fcx-fold-meta">${x.meta}</div>
    ${x.p==null?'':`<div class="fcx-bar" title="${x.p} % maîtrisées"><b style="width:${x.p}%"></b></div>`}</div>`;}
window.kcAhTile=tile;
/* petit menu commun */
function menu(btn,items){
  document.querySelectorAll('.ah-menu').forEach(m=>m.remove());
  const m=document.createElement('div');m.className='ah-menu';m.setAttribute('role','menu');
  m.innerHTML=items.map((x,i)=>x==='-'?'<hr>':`<button type="button" role="menuitem" data-i="${i}" class="${x[3]||''}"><span class="ms">${x[0]}</span>${esc(x[1])}</button>`).join('');
  document.body.appendChild(m);const r=btn.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth))+'px';
  m.style.top=(r.bottom+6+m.offsetHeight>innerHeight-8?Math.max(8,r.top-m.offsetHeight-6):r.bottom+6)+'px';
  const off=e=>{if(!e||!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true);document.removeEventListener('scroll',sc,true);document.removeEventListener('keydown',ky,true);}},sc=()=>off(),ky=e=>{if(e.key==='Escape'){e.stopPropagation();off();}};
  m.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;off();items[+b.dataset.i][2]();});
  setTimeout(()=>{document.addEventListener('pointerdown',off,true);document.addEventListener('scroll',sc,true);document.addEventListener('keydown',ky,true);},0);
}
window.kcAhMenu=menu;
function rowMenu(b){
  const k=b.dataset.ahm,id=b.dataset.id;
  if(k==='annale')menu(b,[['play_arrow','Réviser',()=>{try{curF=id;curSF=null;}catch(x){}startMatiere();}],['open_in_full','Ouvrir',()=>openRow(id)],['timer','Examen blanc',()=>window.kcExamFor&&window.kcExamFor(id)],...(()=>{const f=annales().find(x=>x.id===id);return f&&f.caId?[['picture_as_pdf','Lire l’annale (PDF)',()=>window.kcAnnRead(f.caId)]]:[];})(),['drive_file_move','Ranger dans un dossier…',()=>anMoveMenu(id,b)],['edit','Renommer',()=>_annaleRename(id)],'-',['delete','Supprimer',()=>_annaleDelete(id),'bad']]);
  else if(k==='group')menu(b,[['edit','Renommer le dossier',()=>anRenameGroup(id)],...(window.kcDirColor?[['palette','Couleur du dossier…',()=>{const l=groups(),i=l.findIndex(x=>x.id===id);if(i<0)return;kcDirColor(kcDirCol(l[i],i),b,(c,fin)=>{const g=groups(),x=g.find(y=>y.id===id);if(!x)return;x.color=c;saveGroups(g);if(fin)renderAnnalesHub();else{const el=document.querySelector(`.ah-grp[data-gid="${id}"]`);if(el)el.style.setProperty('--dc',c);}});}]]:[]),'-',['delete','Supprimer le dossier',()=>anDeleteGroup(id),'bad']]);
  else if(window.kcAhMenuX)window.kcAhMenuX(k,id,b);
}
function openRow(id){window._matiereSource='annales-hub';openFolder(id);}
function empty(ic,t,s,btn){return `<div class="ah-empty"><span class="ms">${ic}</span><b>${t}</b><small>${s}</small>${btn||''}</div>`;}
window.renderAnnalesHub=function(){
  const list=$('annales-hub-list'),tb=$('ah-tabs'),act=$('ah-act');if(!list||!tb)return;
  const X=window.kcAhData?window.kcAhData():{cours:[],pdf:[],ready:true},all=annales();
  const LK=window.kcAnnLinked?window.kcAnnLinked():[],N={annales:all.length+LK.length,cours:X.cours.length,pdf:X.pdf.length};
  tb.innerHTML=TABS.map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===TAB}" class="${k===TAB?'on':''}" onclick="kcAhGo('${k}')">${n}${N[k]?`<em>${N[k]}</em>`:''}</button>`).join('');
  act.innerHTML=TAB==='annales'?`<button class="btn btn-g" onclick="anNewGroup()"><span class="ms">create_new_folder</span>Nouveau dossier</button><button class="btn btn-p" onclick="annaleImportOpen()"><span class="ms">add</span>Importer une annale</button>`
    :TAB==='cours'?`<button class="btn btn-p" onclick="coursAnnalesOpen()"><span class="ms">add</span>Relier un cours</button>`
    :`<button class="btn btn-g" onclick="kcPdfCombine()"><span class="ms">merge</span>Combiner des PDF</button><button class="btn btn-p" onclick="kcPdfPick()"><span class="ms">add</span>Ouvrir un PDF</button>`;
  document.querySelector('.ah-q').hidden=N[TAB]<5&&!Q;
  const top=$('ah-top'),nq=TAB==='annales'?all.reduce((t,f)=>t+qsOf(f.id).length,0):0;
  if(top)top.innerHTML=nq?`<section class="fcx-today"><div class="fcx-today-t"><b>Examen blanc</b><small>${pl(nq,'question')} d’annales · chronomètre, aucune correction pendant l’épreuve, note sur 20</small></div><button class="btn btn-p" onclick="showScreen('annales')"><span class="ms">play_arrow</span>Préparer un examen</button></section>`:'';
  if(TAB!=='annales'){list.innerHTML=window.kcAhList?window.kcAhList(TAB,X,hit,empty):'';bind(list);return;}
  const gs=groups(),valid=new Set(gs.map(g=>g.id));
  const lk=LK.filter(x=>hit(x.name)),lkHTML=lk.length?`<h2 class="ah-h2">Reliées à un cours</h2><section class="ah-card ah-grid">${lk.map(x=>tile({id:'ca:'+x.id,ic:'link',name:x.name,k:'lann',play:x.nk>0,meta:`<span>${pl(x.nq,'question')}</span><span translate="no" title="${esc(x.cours)}">${esc(x.cours)}</span>`})).join('')}</section>`:'';
  if(!all.length&&!gs.length&&!lkHTML){list.innerHTML=empty('quiz','Aucune annale pour l’instant','Importe un PDF d’examen : les questions et les bonnes réponses sont reconnues toutes seules.','<button class="btn btn-p" onclick="annaleImportOpen()">Importer une annale</button>');return;}
  let html='';
  gs.forEach((g,gi)=>{
    const items=all.filter(f=>f.annaleGroup===g.id),vis=hit(g.name)?items:items.filter(f=>hit(f.name));if(Q&&!vis.length&&!hit(g.name))return;
    const open=Q||g.open!==false;
    html+=`<section class="ah-grp k139-dir${open?' open':''}" data-gid="${g.id}" style="--dc:${esc(window.kcDirCol?kcDirCol(g,gi):g.color||'var(--kc-primary)')}">
      <div class="ah-gh" data-drop="${g.id}" onclick="anToggleGroup('${g.id}')" role="button" tabindex="0" aria-expanded="${!!open}">
        <span class="ms ah-chev">chevron_right</span><span class="ms ah-fold">${open?'folder_open':'folder'}</span>
        <b data-gname="${g.id}">${esc(g.name)}</b><em>${items.length}</em>
        <button type="button" class="ah-mb" data-ahm="group" data-id="${g.id}" aria-label="Options du dossier" title="Renommer ou supprimer le dossier"><span class="ms">more_horiz</span></button>
      </div>
      <div class="ah-gl ah-grid">${vis.map(row).join('')||'<div class="ah-gempty">Dossier vide. Glisse une annale ici.</div>'}</div></section>`;
  });
  const loose=all.filter(f=>(!f.annaleGroup||!valid.has(f.annaleGroup))&&hit(f.name));
  if(loose.length||(gs.length&&!Q&&all.length))html+=`${gs.length?'<h2 class="ah-h2">Sans dossier</h2>':''}<section class="ah-card ah-grid${loose.length?'':' none'}" data-drop="">${loose.map(row).join('')||'<div class="ah-gempty">Toutes tes annales sont rangées.</div>'}</section>`;
  html+=lkHTML;   /* v141 : annales des cours reliés, pas encore transformées en QCM (kc-v141.js) */
  list.innerHTML=html||empty('search_off','Rien trouvé','Essaie un autre mot.');
  bind(list);initDnD(list);
};
function bind(list){
  list.querySelectorAll('[data-ahplay]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();if(b.dataset.ahplay.startsWith('ca:')){window.kcAnnTest(b.dataset.ahplay.slice(3));return;}try{curF=b.dataset.ahplay;curSF=null;}catch(x){}startMatiere();}));
  list.querySelectorAll('.ah-mb').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();rowMenu(b);}));
  list.querySelectorAll('[data-open]').forEach(el=>{const go=()=>{if(el.dataset.open.startsWith('ca:'))window.kcAnnRead(el.dataset.open.slice(3));else if(TAB==='annales')openRow(el.dataset.open);else if(typeof coursAnnalesView==='function')coursAnnalesView(el.dataset.open);};
    el.addEventListener('click',go);el.addEventListener('keydown',e=>{if(e.target===el&&e.key==='Enter')go();});});
}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='ah-q'){Q=e.target.value.trim();renderAnnalesHub();}});
function setGroup(fid,gid){
  const f=annales().find(x=>x.id===fid);if(!f)return;
  if(gid){f.annaleGroup=gid;const g=groups();const gg=g.find(x=>x.id===gid);if(gg&&gg.open===false){gg.open=true;saveGroups(g);}}
  else delete f.annaleGroup;
  try{saveAll();}catch(e){}
  renderAnnalesHub();
}
function initDnD(root){
  let dragId=null;
  root.querySelectorAll('.ah-row').forEach(r=>{
    r.addEventListener('dragstart',e=>{dragId=r.dataset.annaleFid;r.classList.add('an-dragging');try{e.dataTransfer.setData('text/x-annale',dragId);e.dataTransfer.effectAllowed='move';}catch(x){}});
    r.addEventListener('dragend',()=>{r.classList.remove('an-dragging');root.querySelectorAll('.an-over').forEach(x=>x.classList.remove('an-over'));dragId=null;});
  });
  root.querySelectorAll('[data-drop]').forEach(t=>{
    t.addEventListener('dragover',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();t.classList.add('an-over');});
    t.addEventListener('dragleave',()=>t.classList.remove('an-over'));
    t.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();t.classList.remove('an-over');setGroup(dragId,t.dataset.drop||null);});
  });
  // déposer sur la liste d'un dossier ouvert = ranger dans ce dossier
  root.querySelectorAll('.ah-grp').forEach(g=>{
    const l=g.querySelector('.ah-gl');if(!l)return;
    l.addEventListener('dragover',e=>{if(!dragId)return;e.preventDefault();g.classList.add('an-over');});
    l.addEventListener('dragleave',e=>{if(!l.contains(e.relatedTarget))g.classList.remove('an-over');});
    l.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();g.classList.remove('an-over');setGroup(dragId,g.dataset.gid);});
  });
}
window.anToggleGroup=function(gid){
  const g=groups(),x=g.find(y=>y.id===gid);if(!x)return;
  x.open=x.open===false;saveGroups(g);
  const el=document.querySelector(`.ah-grp[data-gid="${gid}"]`);
  if(el){el.classList.toggle('open',x.open);const ic=el.querySelector('.ah-fold');if(ic)ic.textContent=x.open?'folder_open':'folder';el.querySelector('.ah-gh').setAttribute('aria-expanded',x.open);}
};
function inlineName(gid,onDone){
  const b=document.querySelector(`[data-gname="${gid}"]`);if(!b){onDone&&onDone();return;}
  const g=groups(),x=g.find(y=>y.id===gid);if(!x)return;
  const inp=document.createElement('input');inp.className='an-gin';inp.value=x.name;inp.maxLength=60;
  inp.addEventListener('click',e=>e.stopPropagation());
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')inp.blur();if(e.key==='Escape'){inp.value=x.name;inp.blur();}});
  inp.addEventListener('blur',()=>{const v=inp.value.trim();const g2=groups(),x2=g2.find(y=>y.id===gid);if(x2&&v){x2.name=v;saveGroups(g2);}renderAnnalesHub();});
  b.replaceWith(inp);inp.focus();inp.select();
}
window.anNewGroup=function(name,thenMove){
  const g=groups(),id='ag_'+uidx();
  g.push({id,name:name||'Nouveau dossier',open:true});saveGroups(g);
  if(thenMove){setGroup(thenMove,id);}else renderAnnalesHub();
  setTimeout(()=>inlineName(id),30);
  return id;
};
window.anRenameGroup=function(gid){inlineName(gid);};
window.anDeleteGroup=function(gid){
  const x=groups().find(y=>y.id===gid);if(!x)return;
  const L=annales().filter(f=>f.annaleGroup===gid),n=L.length,nq=L.reduce((a,f)=>a+qsOf(f.id).length,0);
  const go=all=>{
    saveGroups(groups().filter(y=>y.id!==gid));
    if(all){const ids=new Set(L.map(f=>f.id)),cs=new Set(courses.filter(c=>ids.has(c.folderId)).map(c=>c.id));
      questions=questions.filter(q=>!cs.has(q.courseId));courses=courses.filter(c=>!ids.has(c.folderId));folders=folders.filter(f=>!ids.has(f.id));}
    else L.forEach(f=>{delete f.annaleGroup;});
    if(n)try{saveAll();}catch(e){}
    renderAnnalesHub();if(typeof showNotif==='function')showNotif('Dossier « '+x.name+' » supprimé','ok');};
  if(!n){go(false);return;}
  kcDlg({title:`Supprimer « ${x.name} » ?`,icon:'folder_delete',
    body:`<div class="ah-del"><label class="kc-ck r"><input type="radio" name="ahd" value="keep" checked><span><b>Supprimer seulement le dossier</b><small>${n>1?`Ses ${n} annales vont`:'Son annale va'} dans « Sans dossier »</small></span></label>
      <label class="kc-ck r"><input type="radio" name="ahd" value="all"><span><b>Supprimer aussi ${n>1?`les ${n} annales`:'l’annale'}</b><small>${pl(nq,'question')} effacée${nq>1?'s':''} définitivement</small></span></label></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p kc-btn-danger" data-ok>Supprimer</button>',
    onOk(bg){go(bg.querySelector('input:checked').value==='all');}});
};
window.anMoveMenu=function(fid,btn){
  document.querySelectorAll('.an-menu').forEach(m=>m.remove());
  const f=annales().find(x=>x.id===fid);if(!f)return;
  const gs=groups();
  const m=document.createElement('div');m.className='an-menu kc-pop-in';m.setAttribute('role','menu');
  m.innerHTML=`<div class="an-menu-t">Ranger « ${esc(f.name)} » dans…</div>`+
    gs.map(g=>`<button role="menuitem" data-g="${g.id}"${f.annaleGroup===g.id?' class="on"':''}><span class="ms">folder</span>${esc(g.name)}${f.annaleGroup===g.id?'<span class="ms an-ok">check</span>':''}</button>`).join('')+
    (f.annaleGroup?`<button role="menuitem" data-g=""><span class="ms">folder_off</span>Sans dossier</button>`:'')+
    `<button role="menuitem" data-new="1" class="an-menu-new"><span class="ms">create_new_folder</span>Nouveau dossier…</button>`;
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(),w=240;
  m.style.left=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w))+'px';
  const below=r.bottom+6,h=m.offsetHeight;
  m.style.top=(below+h>window.innerHeight-8?Math.max(8,r.top-h-6):below)+'px';
  m.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    m.remove();
    if(b.dataset.new)anNewGroup('Nouveau dossier',fid);
    else setGroup(fid,b.dataset.g||null);
  });
  setTimeout(()=>{
    const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true);}};
    document.addEventListener('pointerdown',off,true);
  },0);
};
})();
