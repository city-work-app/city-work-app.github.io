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
  const K=window.kcAnnCourse?window.kcAnnCourse(f):null;   /* v144 : le cours relié est écrit sur toutes les cartes */
  return tile({id:f.id,ic:K||(K===undefined&&f.caId)?'link':'history_edu',name:f.name,crs:K&&K.name,pdf:!!K,tw:1,col:f.kcol?f.color:'',drag:f.id,k:'annale',play:qs.length>0,p:qs.length?Math.round(ok/qs.length*100):0,
    meta:`<span>${pl(qs.length,'question')}</span>${seen?`<span>${seen===qs.length?'toutes vues':seen+' vue'+(seen>1?'s':'')}</span>`:''}`});
}
/* v101 : une annale, un cours relié, un PDF = la même carte que les dossiers de flashcards */
function tile(x){if(x.col)x.c=x.col;return `<div class="ah-row ah-tile${x.col?' k143-col':''}"${x.col?` style="--dc:${esc(x.col)}"`:''}${x.drag?` draggable="true" data-annale-fid="${x.drag}"`:''} data-open="${esc(x.id)}" role="button" tabindex="0">
    <div class="fcx-fold-top"><span class="fcx-fold-ic" style="--c:${x.c||'var(--kc-primary)'}"><span class="ms">${x.ic}</span></span>
      <div class="fcx-fold-acts">${x.pdf?`<button type="button" class="fcx-mini" data-ahpdf="${esc(x.id)}" title="Voir le PDF de l’annale" aria-label="Voir le PDF de l’annale"><span class="ms">picture_as_pdf</span></button>`:''}<button type="button" class="fcx-mini ah-mb" data-ahm="${x.k}" data-id="${esc(x.id)}" aria-label="Options"><span class="ms">more_horiz</span></button>${x.play?`<button type="button" class="fcx-mini fcx-play" data-ahplay="${esc(x.id)}" title="Réviser" aria-label="Réviser"><span class="ms">play_arrow</span></button>`:''}</div></div>
    <div class="fcx-fold-name" translate="no" title="${esc(x.name)}">${esc(x.name)}</div><div class="fcx-fold-meta">${x.meta}</div>${x.crs?`<div class="k144-crs" translate="no" title="Cours relié : ${esc(x.crs)}"><span class="ms">menu_book</span><span>${esc(x.crs)}</span></div>`:''}${x.tw&&window.kcAnnTwinTag?window.kcAnnTwinTag(x.id):''}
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
  if(k==='annale')menu(b,[['play_arrow','Réviser',()=>{try{curF=id;curSF=null;}catch(x){}startMatiere();}],['open_in_full','Ouvrir',()=>openRow(id)],['timer','Examen blanc',()=>window.kcExamFor&&window.kcExamFor(id)],...(()=>{const K=window.kcAnnCourse&&window.kcAnnCourse(annales().find(x=>x.id===id));return K?[['picture_as_pdf','Voir le PDF de l’annale',()=>window.kcAnnRead(K.id)],['menu_book','Ouvrir le cours relié',()=>coursAnnalesView(K.id)]]:[];})(),'-',['edit','Modifier le titre',()=>_annaleRename(id)],['edit_note','Modifier les questions…',()=>window.kcAnnEditQs(id)],['palette','Changer la couleur…',()=>window.kcAnnColor(id,b)],['drive_file_move','Ranger dans un dossier…',()=>anMoveMenu(id,b)],'-',['delete','Supprimer',()=>_annaleDelete(id),'bad']]);
  /* v143 : annale reliée à un cours — le bouton … n'avait aucun menu */
  else if(k==='lann'){const x=lkOf(id),pid=x?x.id:id.replace(/^ca:/,'');menu(b,[['play_arrow','Réviser',()=>window.kcAnnTest(pid)],['picture_as_pdf','Voir le PDF de l’annale',()=>window.kcAnnRead(pid)],['menu_book','Ouvrir le cours relié',()=>coursAnnalesView(pid)],['timer','Examen blanc',async()=>{const f=await window.kcAnnConvert(pid);if(f)window.kcExamFor(f.id);}],'-',['edit','Modifier le titre',()=>window.kcAnnRenameLk(id)],['edit_note','Modifier les questions…',async()=>{const f=await window.kcAnnConvert(pid);if(f){renderAnnalesHub();window.kcAnnEditQs(f.id);}}],['palette','Changer la couleur…',()=>window.kcAnnColor(id,b)],['drive_file_move','Ranger dans un dossier…',()=>anMoveMenu(id,b)],'-',['delete','Retirer des annales',()=>window.kcAnnHideAsk(id),'bad']]);}
  else if(k==='group')menu(b,[['edit','Renommer le dossier',()=>anRenameGroup(id)],...(window.kcDirColor?[['palette','Couleur du dossier…',()=>{const l=groups(),i=l.findIndex(x=>x.id===id);if(i<0)return;kcDirColor(kcDirCol(l[i],i),b,(c,fin)=>{const g=groups(),x=g.find(y=>y.id===id);if(!x)return;x.color=c;saveGroups(g);toDir(x);if(fin)renderAnnalesHub();else{const el=document.querySelector(`.ah-grp[data-gid="${id}"]`);if(el)el.style.setProperty('--dc',c);}});}]]:[]),'-',['delete','Supprimer le dossier',()=>anDeleteGroup(id),'bad']]);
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
  /* v143 : les annales reliées à un cours se rangent comme les autres ; d'office dans le dossier de leur cours */
  const MR=mirror(X,all,LK),gs=groups(),valid=new Set(gs.map(g=>g.id));
  /* rangée d'après son titre : on retient la place (renommer le dossier ensuite ne la fait pas ressortir) */
  let kept=0;const keep=(p,fn)=>{if(p&&p.byName&&X.ready){fn(p.id);kept++;}return p&&p.byName?p.id:p;};
  /* v144 : place donnée par le cours relié : retenue (agAuto) pour ne pas sortir du dossier si ce cours est supprimé */
  const put0=f=>{const ids=f.caId?[f.caId]:[],g=keep(place(f.annaleGroup,valid,MR,ids,f.caKey,f.name),x=>{f.annaleGroup=x;});
    if(g){if(f.caId&&!f.annaleGroup&&f.agAuto!==g){f.agAuto=g;kept++;}return g;}
    return f.annaleGroup!==''&&f.caId&&X.ready&&valid.has(f.agAuto)&&window.kcAnnCourse&&!window.kcAnnCourse(f)?f.agAuto:g;};
  const IT=all.map(f=>({name:f.name,g:put0(f),html:()=>row(f)})).concat(LK.map(x=>({name:x.name,g:keep(place(x.g,valid,MR,x.ids,x.ak,x.name),g=>{const m=window.kcAnnMeta();m[x.ak]=Object.assign({},m[x.ak],{g});localStorage.setItem(LKK,JSON.stringify(m));}),html:()=>lkRow(x)})));
  if(kept)try{saveAll();}catch(e){}
  if(!IT.length&&!gs.length){list.innerHTML=empty('quiz','Aucune annale pour l’instant','Importe un PDF d’examen : les questions et les bonnes réponses sont reconnues toutes seules.','<button class="btn btn-p" onclick="annaleImportOpen()">Importer une annale</button>');return;}
  if(window.kcAnnTwins)window.kcAnnTwins(all,LK,qsOf);   /* v144 : annales presque pareilles */
  let html='';
  gs.forEach((g,gi)=>{
    const items=IT.filter(f=>f.g===g.id),vis=hit(g.name)?items:items.filter(f=>hit(f.name));if(Q&&!vis.length&&!hit(g.name))return;
    const open=Q||g.open!==false;
    html+=`<section class="ah-grp k139-dir${open?' open':''}" data-gid="${g.id}" style="--dc:${esc(window.kcDirCol?kcDirCol(g,gi):g.color||'var(--kc-primary)')}">
      <div class="ah-gh" data-drop="${g.id}" onclick="anToggleGroup('${g.id}')" role="button" tabindex="0" aria-expanded="${!!open}">
        <span class="ms ah-chev">chevron_right</span><span class="ms ah-fold">${open?'folder_open':'folder'}</span>
        <b data-gname="${g.id}">${esc(g.name)}</b><em>${items.length}</em>
        <button type="button" class="ah-mb" data-ahm="group" data-id="${g.id}" aria-label="Options du dossier" title="Renommer ou supprimer le dossier"><span class="ms">more_horiz</span></button>
      </div>
      <div class="ah-gl ah-grid">${vis.map(x=>x.html()).join('')||'<div class="ah-gempty">Dossier vide. Glisse une annale ici.</div>'}</div></section>`;
  });
  const loose=IT.filter(f=>!f.g&&hit(f.name));
  if(loose.length||(gs.length&&!Q&&IT.length))html+=`${gs.length?'<h2 class="ah-h2">Sans dossier</h2>':''}<section class="ah-card ah-grid${loose.length?'':' none'}" data-drop="">${loose.map(x=>x.html()).join('')||'<div class="ah-gempty">Toutes tes annales sont rangées.</div>'}</section>`;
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
/* ── v143 : annales reliées (id « ca:… ») : nom, couleur et dossier gardés dans kp_ann_lk = {clé de l'annale:{n,c,g,h}} ── */
const LKK='kp_ann_lk';
window.kcAnnMeta=()=>{try{const a=JSON.parse(localStorage.getItem(LKK)||'{}');return a&&typeof a==='object'&&!Array.isArray(a)?a:{};}catch(e){return {};}};
function lkOf(id){const p=String(id).replace(/^ca:/,'');return (window.kcAnnLinked?window.kcAnnLinked():[]).find(x=>x.id===p||x.ids.includes(p));}
function lkSet(id,o){const x=lkOf(id);if(!x)return false;const m=window.kcAnnMeta();m[x.ak]=Object.assign({},m[x.ak],o);try{localStorage.setItem(LKK,JSON.stringify(m));}catch(e){}return true;}
const lkRow=x=>tile({id:'ca:'+x.id,ic:'link',name:x.name,col:x.col,drag:'ca:'+x.id,k:'lann',play:x.nk>0,crs:x.cours,pdf:1,tw:1,meta:`<span>${pl(x.nq,'question')}</span>`});
/* dossiers de « Cours reliés » (kp_ah_dirs) → le même dossier ici (g.cd = id du dossier de cours), même nom, même couleur */
function mirror(X,all,LK){
  const A=window.kcAhDirs,out={dir:new Map(),named:[],ak:new Map()};if(!A)return out;
  const D=A.list('cours'),map=A.map(),gs=groups();let ch=false;
  X.cours.forEach(p=>{if(p.ak)(out.ak.get(p.ak)||out.ak.set(p.ak,[]).get(p.ak)).push(p.id);});
  D.forEach((d,i)=>{
    const P=X.cours.filter(p=>p.ann&&map[p.id]===d.id);let g=gs.find(x=>x.cd===d.id);
    if(!g&&!P.length||d.noann)return;
    if(!g){g=gs.find(x=>!x.cd&&fold(x.name).trim()===fold(d.name).trim());if(g)g.cd=d.id;else{g={id:'ag_'+uidx(),name:d.name,open:true,cd:d.id};gs.push(g);}ch=true;}
    const c=window.kcDirCol?kcDirCol(d,i):d.color;if(g.name!==d.name||(c&&g.color!==c)){g.name=d.name;if(c)g.color=c;ch=true;}
    P.forEach(p=>out.dir.set(p.id,g.id));out.named.push(g);
  });
  if(ch)saveGroups(gs);return out;
}
/* dossier d'une annale : celui choisi à la main, sinon celui de son cours, sinon un dossier de cours dont le nom est dans son titre (« ANNALES FEC II » → FEC II) ; '' = sortie exprès */
function place(g,valid,MR,ids,ak,name){
  if(g&&valid.has(g))return g;if(g==='')return null;
  for(const i of ids.concat(MR.ak.get(ak)||[]))if(MR.dir.has(i))return MR.dir.get(i);
  const w=' '+fold(name).replace(/[^a-z0-9]+/g,' ')+' ',m=MR.named.filter(x=>{const n=fold(x.name).replace(/[^a-z0-9]+/g,' ').trim();return n.length>2&&w.includes(' '+n+' ');}).sort((a,b)=>b.name.length-a.name.length)[0];
  return m?{id:m.id,byName:1}:null;
}
/* renommer ou recolorer ici = pareil dans « Cours reliés » */
function toDir(g){if(!g||!g.cd||!window.kcAhDirs)return;const l=kcAhDirs.list('cours'),d=l.find(x=>x.id===g.cd);if(!d)return;d.name=g.name;if(g.color)d.color=g.color;kcAhDirs.save('cours',l);}
function put(id,gid){if(String(id).startsWith('ca:'))return lkSet(id,{g:gid||''});const f=annales().find(x=>x.id===id);if(!f)return false;f.annaleGroup=gid||'';return true;}
function setGroup(fid,gid){
  const ids=[].concat(fid);if(!ids.map(i=>put(i,gid)).some(Boolean))return;
  if(gid){const g=groups(),gg=g.find(x=>x.id===gid);if(gg&&gg.open===false){gg.open=true;saveGroups(g);}}
  try{saveAll();}catch(e){}
  renderAnnalesHub();
}
window.kcAnnMoveMany=(ids,b,done)=>anMoveMenu(ids,b,done);
window.kcAnnRenameLk=async id=>{const x=lkOf(id);if(!x)return;const n=await kcPrompt('Nouveau titre',x.name);if(!n||!n.trim())return;lkSet(id,{n:n.trim().slice(0,90)});renderAnnalesHub();};
/* v144 : annale supprimée exprès → son cours relié ne doit pas la faire revenir aussitôt */
window.kcAnnGone=fids=>{const m=window.kcAnnMeta();let n=0;annales().forEach(f=>{if(fids.includes(f.id)&&f.caKey){m[f.caKey]=Object.assign({},m[f.caKey],{h:1});n++;}});if(n)try{localStorage.setItem(LKK,JSON.stringify(m));}catch(e){}};
window.kcAnnHide=ids=>ids.forEach(i=>lkSet(i,{h:1}));
window.kcAnnHideAsk=async id=>{const x=lkOf(id);if(!x)return;if(!(await kcConfirm(`Retirer « ${x.name} » de tes annales ? Le cours relié et les PDF ne sont pas supprimés. Pour la remettre : Cours reliés › … › « Me tester sur l’annale ».`,{ok:'Retirer'})))return;lkSet(id,{h:1});renderAnnalesHub();};
window.kcAnnColor=(id,b)=>{
  const lk=String(id).startsWith('ca:'),x=lk?lkOf(id):annales().find(f=>f.id===id);if(!x||!window.kcDirColor)return;
  const cur=lk?x.col:x.kcol?x.color:'';
  setTimeout(()=>kcDirColor(cur||'#3b82f6',b,(c,fin)=>{
    if(fin){if(lk)lkSet(id,{c});else{x.color=c;x.kcol=1;saveAll();}renderAnnalesHub();}
    else{const el=document.querySelector(`#annales-hub-list [data-open="${id}"]`);if(el){el.classList.add('k143-col');el.style.setProperty('--dc',c);}}},'Couleur de l’annale'),0);
};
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
  inp.addEventListener('blur',()=>{const v=inp.value.trim();const g2=groups(),x2=g2.find(y=>y.id===gid);if(x2&&v){x2.name=v;saveGroups(g2);toDir(x2);}renderAnnalesHub();});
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
  const inG=new Set([...document.querySelectorAll(`.ah-grp[data-gid="${gid}"] .ah-tile`)].map(t=>t.dataset.open)),LKG=[...inG].filter(i=>i.startsWith('ca:'));
  const L=annales().filter(f=>f.annaleGroup===gid||inG.has(f.id)),n=L.length+LKG.length,nq=L.reduce((a,f)=>a+qsOf(f.id).length,0);
  const go=all=>{
    saveGroups(groups().filter(y=>y.id!==gid));
    if(x.cd&&window.kcAhDirs){const l=kcAhDirs.list('cours'),d=l.find(y=>y.id===x.cd);if(d){d.noann=1;kcAhDirs.save('cours',l);}}   /* le dossier des cours reste, mais ne revient pas ici */
    LKG.forEach(i=>lkSet(i,all?{h:1}:{g:''}));
    if(all){const ids=new Set(L.map(f=>f.id)),cs=new Set(courses.filter(c=>ids.has(c.folderId)).map(c=>c.id));
      questions=questions.filter(q=>!cs.has(q.courseId));courses=courses.filter(c=>!ids.has(c.folderId));folders=folders.filter(f=>!ids.has(f.id));}
    else L.forEach(f=>{f.annaleGroup='';});
    if(n)try{saveAll();}catch(e){}
    renderAnnalesHub();if(typeof showNotif==='function')showNotif('Dossier « '+x.name+' » supprimé','ok');};
  if(!n){go(false);return;}
  kcDlg({title:`Supprimer « ${x.name} » ?`,icon:'folder_delete',
    body:`<div class="ah-del"><label class="kc-ck r"><input type="radio" name="ahd" value="keep" checked><span><b>Supprimer seulement le dossier</b><small>${n>1?`Ses ${n} annales vont`:'Son annale va'} dans « Sans dossier »</small></span></label>
      <label class="kc-ck r"><input type="radio" name="ahd" value="all"><span><b>Supprimer aussi ${n>1?`les ${n} annales`:'l’annale'}</b><small>${pl(nq,'question')} effacée${nq>1?'s':''} définitivement${LKG.length?' · les cours reliés restent':''}</small></span></label></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p kc-btn-danger" data-ok>Supprimer</button>',
    onOk(bg){go(bg.querySelector('input:checked').value==='all');}});
};
window.anMoveMenu=function(fid,btn,done){
  document.querySelectorAll('.an-menu').forEach(m=>m.remove());
  const many=Array.isArray(fid),one=many?fid[0]:fid,lk=String(one).startsWith('ca:'),f=lk?lkOf(one):annales().find(x=>x.id===one);if(!f)return;
  const gs=groups(),tl=document.querySelector(`#annales-hub-list [data-open="${one}"]`),cg=tl&&tl.closest('.ah-grp'),cur=many?null:cg&&cg.dataset.gid,ttl=many?fid.length+(fid.length>1?' annales':' annale'):'« '+f.name+' »';
  const m=document.createElement('div');m.className='an-menu kc-pop-in';m.setAttribute('role','menu');
  m.innerHTML=`<div class="an-menu-t">Ranger ${esc(ttl)} dans…</div>`+
    gs.map(g=>`<button role="menuitem" data-g="${g.id}"${cur===g.id?' class="on"':''}><span class="ms">folder</span>${esc(g.name)}${cur===g.id?'<span class="ms an-ok">check</span>':''}</button>`).join('')+
    (cur||many?`<button role="menuitem" data-g=""><span class="ms">folder_off</span>Sans dossier</button>`:'')+
    `<button role="menuitem" data-new="1" class="an-menu-new"><span class="ms">create_new_folder</span>Nouveau dossier…</button>`;
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(),w=240;
  m.style.left=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w))+'px';
  const below=r.bottom+6,h=m.offsetHeight;
  m.style.top=(below+h>window.innerHeight-8?Math.max(8,r.top-h-6):below)+'px';
  m.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    m.remove();if(done)done();
    if(b.dataset.new)anNewGroup('Nouveau dossier',fid);
    else setGroup(fid,b.dataset.g||null);
  });
  setTimeout(()=>{
    const off=e=>{if(!m.contains(e.target)){m.remove();document.removeEventListener('pointerdown',off,true);}};
    document.addEventListener('pointerdown',off,true);
  },0);
};
})();
