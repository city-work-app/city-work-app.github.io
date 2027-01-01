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
  if((!KMo||typeof KMo.boardFromTree!=='function')&&!KHas('map')){KNeed('map').then(()=>window.kmapOpenForFolder(fid),()=>{});return;}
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
/* v179 : 4e onglet « Sujets » (kc-sujet.js) ; il passe en premier pour les filières sans QCM (droit, prépa, info, lettres…) */
const TABS=[['annales','Annales'],['sujets','Sujets'],['cours','Cours reliés']];
/* v211 : « Mes PDF » a sa propre page (écran pdf-hub, même HTML) ; ses filtres : tout / documents / annales */
const PDFM=()=>document.body.dataset.screen==='pdf-hub',PTABS=[['tout','Tout'],['doc','Mes documents'],['ann','Annales']];let PT='tout';
const wr=()=>{let p='';try{p=(localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){}const P=window.KC_PROFS&&KC_PROFS[p];return !!P&&P.g!=='sante';};
let TAB='annales',Q='',TSET=0;try{const t=localStorage.getItem('kp_ah_tab');if(TABS.some(x=>x[0]===t)){TAB=t;TSET=1;}}catch(e){}
window.kcAhTab=()=>PDFM()?'pdf':TAB;
/* annale ou document ? D'après le nom, sauf si l'étudiant a choisi (kp_pdf_kind) */
const KK='kp_pdf_kind',kmap=()=>{try{return JSON.parse(localStorage.getItem(KK)||'{}')||{};}catch(e){return {};}};
const ANR=/annale|anales|examen(es)?\s*(final|pasad|anterior|resuelt|blanc|\d{4})|\bexam\b|preguntas|\bqcm\b|\btest\b|partiel|concours|corrig|past\s*paper/i,NOR=/gu[ií]a|guide|r[ée]sum|fiche|apuntes|cours|tema\s*\d/i;
window.kcPdfKind=x=>kmap()[x.id]||(ANR.test(String(x.name).replace(/_+/g,' '))&&!NOR.test(x.name)?'ann':'doc');
window.kcPdfKindSet=(id,k)=>{const m=kmap();m[id]=k;try{localStorage.setItem(KK,JSON.stringify(m));}catch(e){}renderAnnalesHub();showNotif(k==='ann'?'Rangé avec les annales':'Rangé avec tes documents','ok');};
window.kcPdfTab=t=>{PT=t;Q='';const i=$('ah-q');if(i)i.value='';renderAnnalesHub();};
window.kcAhGo=t=>{if(t==='pdf'){showScreen('pdf-hub');return;}if(PDFM()){TAB=t;showScreen('annales-hub');}TAB=t;TSET=1;Q='';const i=$('ah-q');if(i)i.value='';try{localStorage.setItem('kp_ah_tab',t);}catch(e){}renderAnnalesHub();};
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const hit=n=>!Q||fold(n).includes(fold(Q));
const pl=(n,w)=>n+' '+w+(n>1?'s':'');
function qsOf(fid){const c=new Set((G('courses',[])||[]).filter(x=>x.folderId===fid).map(x=>x.id));return (G('questions',[])||[]).filter(q=>c.has(q.courseId));}
/* v178 : questions par annale en une seule passe (refait à chaque affichage) ; mêmes règles que la page QCM : moyennes = sues */
let QX=null,PLACED=new Map(),INGRP=new Map();   /* PLACED : à réviser, INGRP : tout le dossier */
function qix(){const by=new Map((G('courses',[])||[]).map(c=>[c.id,c.folderId])),m=new Map(),boy=typeof isBoycotted==='function'?isBoycotted:()=>false;(G('questions',[])||[]).forEach(q=>{const f=by.get(q.courseId);if(!f||boy(q.id))return;const a=m.get(f);if(a)a.push(q);else m.set(f,[q]);});return m;}
const qOf=id=>QX&&QX.get(id)||[];
function prog(qs){const gd=typeof getDiff==='function'?getDiff:()=>'new';let ok=0,mid=0;qs.forEach(q=>{const d=gd(q.id);if(d==='easy'||d==='acquired'||d==='medium')ok++;else if(d!=='new')mid++;});return {n:qs.length,ok,mid,nw:qs.length-ok-mid,p:qs.length?Math.round(ok/qs.length*100):0};}
/* annales déjà en questions reliées à ces cours (« Tout réviser » d'un dossier de Cours reliés) */
window.kcAhLinkedQs=function(ps){if(!QX)QX=qix();const I=new Set(ps.map(x=>x.id)),A=new Set(ps.map(x=>x.ak).filter(Boolean));return [].concat(...annales().filter(f=>f.caId&&(I.has(f.caId)||A.has(f.caKey))).map(f=>qOf(f.id)));};
window.kcAhProg=prog;
/* « Tout réviser » : la fenêtre « Réviser » habituelle sur ces questions */
window.kcAhRunQs=function(qs,name){if(!qs.length){showNotif('Aucune question ici pour l’instant','err');return;}window._blockQs=qs;window._blockTopic=name;window._blockMode='matiere';window._blockIsAnnales=true;window._matiereSource='annales-hub';$('blocks-topic').textContent=name;_initBlocksModal(qs.length);openModal('modal-blocks');};
function dueQs(){let D=[];try{D=getSRSDueQuestions();}catch(e){}const S=new Set();annales().forEach(f=>{if(!(typeof isFolderArchived==='function'&&isFolderArchived(f.id)))qOf(f.id).forEach(q=>S.add(q.id));});
  const dd=G('diffData',{})||{},er=q=>{const d=dd[q.id]||{};return (d.attempts?(d.errors||0)/d.attempts:0)*10+(d.lastCorrect===false?3:0);};return D.filter(q=>S.has(q.id)).sort((a,b)=>er(b)-er(a)).slice(0,20);}
window.kcAhDue=function(){QX=qix();const L=dueQs();if(!L.length)return;try{rBack='annales-hub';}catch(e){}launchS(shuffle(L),'Annales à revoir',false,false,false,false,false);};
window.kcAhRunGroup=gid=>{const g=groups().find(x=>x.id===gid);if(!g)return;QX=qix();window.kcAhRunQs([].concat(...window.k178.tree(groups()).deep(gid).flatMap(i=>PLACED.get(i)||[]).map(qOf)),g.name);};
function row(f){
  const P=prog(qOf(f.id)),seen=P.ok+P.mid;
  const K=window.kcAnnCourse?window.kcAnnCourse(f):null;   /* v144 : le cours relié est écrit sur toutes les cartes */
  const rg=window.k178.ring(P.p),pv=(window.kcAhPvDuo&&(f.caId||f.caKey)?window.kcAhPvDuo(f.caId,f.caKey,rg):'')||(window.kcAhPvFile?window.kcAhPvFile(f.id,rg,f.name,qOf(f.id)):'');   /* v231 : première page de l'annale, et du cours à côté */
  return tile({pv,id:f.id,name:f.name,fin:isFin(f.id),crs:K&&K.name,ined:f.inedit,tw:1,col:f.kcol?f.color:'',drag:f.id,k:'annale',play:P.n>0,p:P.p,
    meta:`${pl(P.n,'question')}${seen?` · ${seen===P.n?'toutes vues':seen+' vue'+(seen>1?'s':'')}`:''}`.replace(/ (?!·)/g,(m,i,t)=>t[i-1]==='·'?m:'\u00a0')});
}
/* v178 : une annale, un cours relié, un PDF = la tuile commune (kc-pages-type.js) */
function tile(x){const K=window.k178;return K.tile({cls:'ah-tile'+(x.pv?' k227-t':'')+(x.col?' k143-col':'')+(x.fin?' k178-fin':''),name:x.name,meta:x.meta,
    attr:`${x.col?`style="--dc:${esc(x.col)}" `:''}${x.drag?`draggable="true" data-annale-fid="${esc(x.drag)}" `:''}data-open="${esc(x.id)}"`,
    pv:x.pv||(x.p!=null?K.ring(x.p):K.sq(x.ic,x.col)),
    extra:`${x.ined?'<small class="k178-crs k212-ined"><span class="ms">auto_awesome</span><span>Entraînement, pas une prédiction</span></small>':''}${x.uns?`<small class="k178-uns"><span class="ms">flag</span>${pl(x.uns,'à vérifier').replace(/s$/,'')}</small>`:''}${x.crs?`<small class="k178-crs" translate="no" title="Cours relié : ${esc(x.crs)}"><span class="ms">menu_book</span><span>${esc(x.crs)}</span></small>`:''}${x.tw&&window.kcAnnTwinTag?window.kcAnnTwinTag(x.id):''}${window.kcSchTag?window.kcSchTag(/^ca:/.test(x.id)?'p:'+x.id.slice(3):x.k==='annale'?'f:'+x.id:'p:'+x.id):''}`,
    acts:`${x.play?`<button type="button" class="k178-m k178-go" data-ahplay="${esc(x.id)}" title="Réviser" aria-label="Réviser"><span class="ms">play_arrow</span></button>`:''}${K.fav.btn(K.fav.is(x.id),`data-k224fav="${esc(x.id)}"`)}${K.mb(`data-ahm="${x.k}" data-id="${esc(x.id)}"`,'Options','ah-mb')}`});}
window.kcAhTile=tile;
/* petit menu commun */
let MOFF=null;   /* v224 : re-cliquer sur le bouton du menu ouvert = le fermer */
function menu(btn,items){
  const w=MOFF;MOFF=null;if(w&&w.b===btn&&Date.now()-w.t<900)return;
  document.querySelectorAll('.ah-menu').forEach(m=>m.remove());
  const m=document.createElement('div');m.className='ah-menu';m.setAttribute('role','menu');
  m.innerHTML=items.map((x,i)=>x==='-'?'<hr>':`<button type="button" role="menuitem" data-i="${i}" class="${x[3]||''}"${x[5]?' translate="no"':''}><span class="ms">${x[0]}</span>${x[4]?`<span class="k178-ms">${esc(x[1])}<small>${esc(x[4])}</small></span>`:esc(x[1])}</button>`).join('');
  document.body.appendChild(m);const r=btn.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth))+'px';
  m.style.top=(r.bottom+6+m.offsetHeight>innerHeight-8?Math.max(8,r.top-m.offsetHeight-6):r.bottom+6)+'px';
  const off=e=>{if(!e||!m.contains(e.target)){if(e&&btn.contains&&btn.contains(e.target))MOFF={b:btn,t:Date.now()};m.remove();document.removeEventListener('pointerdown',off,true);document.removeEventListener('scroll',sc,true);document.removeEventListener('keydown',ky,true);}},sc=e=>{if(!m.contains(e.target))off();},ky=e=>{if(e.key==='Escape'){e.stopPropagation();off();}};
  m.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;off();items[+b.dataset.i][2]();});
  setTimeout(()=>{document.addEventListener('pointerdown',off,true);document.addEventListener('scroll',sc,true);document.addEventListener('keydown',ky,true);},0);
}
window.kcAhMenu=menu;
function rowMenu(b){
  const k=b.dataset.ahm,id=b.dataset.id;
  if(k==='pann'){const pid=id.replace(/^ca:/,''),f=pannFin(pid);menu(b,[['open_in_full','Lire l’annale',()=>window.kcAnnRead(pid)],[f?'undo':'task_alt',f?'Remettre à réviser':'Mettre dans « Déjà fait »',()=>pannSet(pid,!f)],favM(id,(lkOf(pid)||{}).name),['menu_book','Ouvrir le cours relié',()=>coursAnnalesView(pid)],['play_arrow','Me tester sur l’annale',()=>window.kcAnnTest(pid)],...(window.kcOffItem?[window.kcOffItem('p:'+pid)]:[])]);}
  else if(k==='annale')menu(b,[['play_arrow','Réviser',()=>{try{curF=id;curSF=null;}catch(x){}startMatiere();}],finM([id]),favM(id,(annales().find(x=>x.id===id)||{}).name),['open_in_full','Ouvrir',()=>openRow(id)],...(window.kcLienItem?[window.kcLienItem('annale',id)]:[]),...(window.kcOffItem?[window.kcOffItem(window.kcOffAnn(id))]:[]),['timer','Examen blanc',()=>window.kcExamFor&&window.kcExamFor(id)],...(()=>{const K=window.kcAnnCourse&&window.kcAnnCourse(annales().find(x=>x.id===id));return K?[['picture_as_pdf','Voir le PDF de l’annale',()=>window.kcAnnRead(K.id)],['menu_book','Ouvrir le cours relié',()=>coursAnnalesView(K.id)]]:window.kcAhPvPick?[['add_photo_alternate',window.kcAhPvHas(id)?'Changer l’image de son PDF…':'Montrer son PDF sur la carte…',()=>window.kcAhPvPick(id)]]:[];})(),'-',['edit','Modifier le titre',()=>_annaleRename(id)],['edit_note','Modifier les questions…',()=>window.kcAnnEditQs(id)],['palette','Changer la couleur…',()=>window.kcAnnColor(id,b)],['drive_file_move','Ranger dans un dossier…',()=>anMoveMenu(id,b)],'-',['delete','Supprimer',()=>_annaleDelete(id),'bad']]);
  /* v143 : annale reliée à un cours — le bouton … n'avait aucun menu */
  else if(k==='lann'){const x=lkOf(id),pid=x?x.id:id.replace(/^ca:/,'');menu(b,[['play_arrow','Réviser',()=>window.kcAnnTest(pid)],finM([id]),favM(id,x&&x.name),['picture_as_pdf','Voir le PDF de l’annale',()=>window.kcAnnRead(pid)],['menu_book','Ouvrir le cours relié',()=>coursAnnalesView(pid)],...(window.kcLienItem?[window.kcLienItem('linked',pid)]:[]),...(window.kcOffItem?[window.kcOffItem('p:'+pid)]:[]),['timer','Examen blanc',async()=>{const f=await window.kcAnnConvert(pid);if(f)window.kcExamFor(f.id);}],'-',['edit','Modifier le titre',()=>window.kcAnnRenameLk(id)],['edit_note','Modifier les questions…',async()=>{const f=await window.kcAnnConvert(pid);if(f){renderAnnalesHub();window.kcAnnEditQs(f.id);}}],['palette','Changer la couleur…',()=>window.kcAnnColor(id,b)],['drive_file_move','Ranger dans un dossier…',()=>anMoveMenu(id,b)],'-',['delete','Retirer des annales',()=>window.kcAnnHideAsk(id),'bad']]);}
  else if(k==='group')menu(b,[...((INGRP.get(id)||[]).length?[finM(INGRP.get(id))]:[]),['create_new_folder','Ajouter un dossier dedans',()=>anNewGroup('Nouveau dossier',null,id)],window.k178.fav.item((groups().find(x=>x.id===id)||{}).fav,()=>{const g=groups(),x=g.find(y=>y.id===id);if(!x)return;if(x.fav)delete x.fav;else x.fav=1;saveGroups(g);renderAnnalesHub();window.k178.fav.say(x.name,x.fav,1);}),...(window.kcOffItem?[window.kcOffItem(window.kcOffAnn(INGRP.get(id)||[]))]:[]),'-',['edit','Renommer le dossier',()=>window.anRenameGroup(id)],['drive_file_move','Ranger dans un autre dossier…',()=>window.k178.dirMenu(b,groups(),id,to=>{const g=groups(),x=g.find(y=>y.id===id);if(!x)return;if(to)x.pa=to;else delete x.pa;openUp(g,to);saveGroups(g);toDir(x);renderAnnalesHub();})],...(window.kcDirColor?[['palette','Couleur du dossier…',()=>{const l=groups(),i=l.findIndex(x=>x.id===id);if(i<0)return;kcDirColor(kcDirCol(l[i],i),b,(c,fin)=>{const g=groups(),x=g.find(y=>y.id===id);if(!x)return;x.color=c;saveGroups(g);toDir(x);if(fin)renderAnnalesHub();else{const el=document.querySelector(`.ah-grp[data-gid="${id}"]`);if(el)el.style.setProperty('--dc',c);}});}]]:[]),['checklist','Sélectionner',()=>window.kcAhSelect&&window.kcAhSelect(id)],'-',['delete','Supprimer le dossier',()=>anDeleteGroup(id),'bad']]);
  else if(window.kcAhMenuX)window.kcAhMenuX(k,id,b);
}
/* v182 : « Déjà fait » (annales) : une annale = archivedFolders (plus proposée dans les révisions du jour, rien n'est effacé),
   une annale reliée « ca:… » = kp_ann_lk[clé].d ; un dossier dont tout est fait passe en entier dans la catégorie */
function isFin(id){id=String(id);if(id.startsWith('ca:')){const x=lkOf(id);return !!(x&&(window.kcAnnMeta()[x.ak]||{}).d);}return typeof isFolderArchived==='function'&&isFolderArchived(id);}
window.kcAnnFin={is:isFin,set(ids,v){
  ids=ids.filter(i=>isFin(i)!==!!v);if(!ids.length)return;
  const one=ids.length===1?(ids[0].startsWith('ca:')?lkOf(ids[0]):annales().find(f=>f.id===ids[0])):null,re=ids.filter(i=>!i.startsWith('ca:'));
  ids.forEach(i=>{if(i.startsWith('ca:'))lkSet(i,{d:v?1:0});});
  if(re.length&&window.kcFinish)window.kcFinish(re,!!v);
  renderAnnalesHub();const w=one?`« ${one.name} »`:pl(ids.length,'annale');
  showNotif(v?`${w} : dans « Déjà fait », en bas de la page`:`${w} : de nouveau à réviser`,'ok');
}};
/* v221 : la même annale vue depuis « Mes PDF » (id = cours relié) : ses fiches dans « Annales » (transformée en questions ou reliée) + les cours reliés à ce PDF */
function pannOf(pid){const C=(window.kcAhData?window.kcAhData().cours:[]),x=C.find(y=>y.id===pid),P=x&&x.ak?C.filter(y=>y.ak===x.ak).map(y=>y.id):[pid],F=annales().filter(f=>f.caId&&P.includes(f.caId)||x&&x.ak&&f.caKey===x.ak).map(f=>f.id);return {P,A:F.length?F:lkOf(pid)?['ca:'+pid]:[]};}
function pannFin(pid){const o=pannOf(pid);return o.A.length>0&&o.A.every(isFin)||!!window.kcAhFin&&o.P.every(i=>window.kcAhFin.is(i));}
function pannSet(pid,v){const o=pannOf(pid),x=(window.kcAhData().cours||[]).find(y=>y.id===pid);
  if(window.kcAhFin&&(!v||!o.A.length))window.kcAhFin.set(o.P,v,true);
  if(o.A.length)window.kcAnnFin.set(o.A,v);else{renderAnnalesHub();showNotif(`« ${x?x.an:'Annale'} » : ${v?'dans « Déjà fait », en bas de la page':'de nouveau à réviser'}`,'ok');}}
const favM=(id,n)=>window.k178.fav.item(window.k178.fav.is(id),()=>window.k178.fav.tog(id,n));
/* ouvrir un dossier et ceux qui le contiennent */
function openUp(L,id){if(id)window.k178.tree(L).anc(id).concat(L.find(x=>x.id===id)||[]).forEach(g=>{g.open=true;});}
const finM=ids=>{const f=ids.length&&ids.every(isFin);return [f?'undo':'task_alt',f?'Remettre à réviser':'Mettre dans « Déjà fait »',()=>window.kcAnnFin.set(ids,!f)];};
function openRow(id){window._matiereSource='annales-hub';openFolder(id);}
function empty(ic,t,s,btn){return ic==='search_off'?window.k178.none():window.k178.empty(ic,t,s,btn);}
/* v211 : page « Mes PDF » : outils bien visibles en haut, documents d'un côté, annales de l'autre */
function pdfHub(list,tb,act){
  const X=window.kcAhData?window.kcAhData():{cours:[],pdf:[],ready:true},map=window.kcAhDirs?window.kcAhDirs.map():{},SA=!!(window.kcAhSel&&window.kcAhSel()),K=window.k178;
  const A=X.pdf.filter(x=>window.kcPdfKind(x)==='ann'),DO=X.pdf.filter(x=>window.kcPdfKind(x)!=='ann'),seen=new Set(),L=SA?[]:X.cours.filter(x=>x.ann&&x.ak&&!seen.has(x.ak)&&seen.add(x.ak));
  const nA=A.length+L.length,N={tout:X.pdf.length+L.length,doc:DO.length,ann:nA};
  tb.innerHTML=X.pdf.length||L.length?PTABS.map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===PT}" class="${k===PT?'on':''}" onclick="kcPdfTab('${k}')">${n}${N[k]?`<em>${N[k]}</em>`:''}</button>`).join(''):'';
  act.innerHTML=`<button class="btn btn-g" onclick="kcAhDirNew('pdf')"><span class="ms">create_new_folder</span>Nouveau dossier</button><button class="btn btn-p" onclick="kcPdfPick()"><span class="ms">add</span>Ouvrir un document</button>`;
  document.querySelectorAll('#screen-annales-hub .k178-foot').forEach(x=>x.remove());$('ah-ql').hidden=!N.tout&&!Q;
  const top=$('ah-top');if(top)top.innerHTML=`<div class="k211-pt">${[['merge','Combiner des PDF','Réunis plusieurs PDF en un seul, dans l’ordre que tu veux','kcPdfCombine()','main'],['view_module','Organiser les pages','Déplace, tourne, supprime ou extrais des pages','kcPdfOrg(this)',''],['file_present','Word, PowerPoint en PDF','Tes cours deviennent des PDF, avec leurs images et leurs tableaux','kcDocTool()',''],['add_a_photo','Photos en PDF','Tes photos de cours deviennent un PDF propre','kcPhotosOpen()','']].map(([i,t,s,f,c])=>`<button type="button" class="k211-pc ${c}" onclick="${f}"><span class="ms">${i}</span><span><b>${t}</b><small>${s}</small></span><span class="ms k211-ar">arrow_forward</span></button>`).join('')}</div>`;
  const pann=x=>tile({pv:window.kcAhPvAnn?window.kcAhPvAnn(x):'',id:'ca:'+x.id,name:x.an,ic:'history_edu',k:'pann',crs:x.name,fin:pannFin(x.id),meta:pl(x.nq,'question')});
  /* v221 : « Déjà fait » ici aussi. Une annale reliée est faite si elle l'est dans « Annales », ou si son cours relié est terminé */
  const LF=L.filter(x=>pannFin(x.id)),LV=L.filter(x=>!LF.includes(x)),dn=x=>!!(window.kcAhFin&&window.kcAhFin.is(x.id));
  const annCards=(P,all)=>window.kcAhCards('pdf',P).concat((all||[]).map(pann));
  if(!X.pdf.length&&!L.length||!X.ready&&!X.mem){list.innerHTML=window.kcAhList('pdf',X,hit,empty);bind(list);return;}
  let h='';
  if(PT!=='ann'){const P=PT==='doc'?DO:DO.concat(A.filter(x=>map[x.id]));if(P.length||(window.kcAhDirs&&window.kcAhDirs.list('pdf').length)){h+=window.kcAhList('pdf',Object.assign({},X,{pdf:P,nodone:1}),hit,()=>'');}}
  if(PT!=='doc'){const P=(PT==='ann'?A:A.filter(x=>!map[x.id])).filter(x=>!dn(x)&&hit(x.name)),R=LV.filter(x=>hit(x.an)||hit(x.name)),C=annCards(P,R),op=!!Q||SA||PT==='ann'||!K.shut('pdfann');
    if(C.length||PT==='ann'&&!Q&&!LF.length&&!A.some(dn))h+=K.fold({name:'Annales',icon:'history_edu',sys:1,open:op,cls:'k211-ann',head:`onclick="k178.flip('pdfann')"`,meta:pl(P.length+R.length,'PDF').replace('PDFs','PDF')+(R.length?` · ${R.length===1?'1 relié':R.length+' reliés'} à un cours`:''),body:C.length?K.grid('pdfann',C,!!Q||SA):K.hollow('Aucune annale en PDF. Sur un PDF : ⋯ → « Ranger avec les annales ».')});}
  {const D0=(PT==='doc'?DO:PT==='ann'?A:X.pdf).filter(dn),R0=PT==='doc'?[]:LF,dirs=window.kcAhDirs?window.kcAhDirs.list('pdf'):[],dna=x=>(dirs.find(d=>d.id===map[x.id])||{}).name||'';
    const P=D0.filter(x=>hit(x.name)||Q&&hit(dna(x))),R=R0.filter(x=>hit(x.an)||hit(x.name)),op=!!Q||(()=>{try{return localStorage.getItem('kp_ah_done_open')==='1';}catch(e){return false;}})();
    if(!Q&&!h&&D0.length+R0.length)h=K.hollow('Tout est fait, bravo !');
    if(P.length+R.length)h+=K.fold({name:'Déjà fait',icon:'check_circle',sys:1,open:op,cls:'k178-done',head:'onclick="kcAhDoneToggle()"',meta:(P.length+R.length)+' PDF',body:op?K.grid('pdf:fin',annCards(P.map(x=>Object.assign({},x,{fin:1,finG:dna(x)})),R),!!Q||SA):''});}
  if(!Q&&!SA)h=K.fav.sec('pdf',(PT==='ann'?[]:DO).concat(PT==='doc'?[]:A).filter(x=>K.fav.is(x.id)&&!dn(x)).flatMap(x=>window.kcAhCards('pdf',[x])).concat(PT==='doc'?[]:LV.filter(x=>K.fav.is('ca:'+x.id)).map(pann)))+h;
  list.innerHTML=h||K.none();bind(list);
}
/* « Organiser les pages » : on choisit d'abord le PDF */
window.kcPdfOrg=function(b){const X=window.kcAhData();if(!X.pdf.length){showNotif('Ouvre d’abord un PDF','err');return;}if(X.pdf.length===1){KNeed('pdf').then(()=>window.kcPdfPages(X.pdf[0].id,{}));return;}
  menu(b,X.pdf.slice(0,14).map(x=>['picture_as_pdf',x.name,()=>KNeed('pdf').then(()=>window.kcPdfPages(x.id,{}))]));document.querySelectorAll('.ah-menu').forEach(m=>m.setAttribute('translate','no'));};
function headOf(pdf){const h=document.querySelector('#screen-annales-hub .k176-ht');if(!h||h.dataset.p===String(pdf))return;h.dataset.p=String(pdf);h.querySelector('.hub-kicker').textContent=pdf?'Outils':'Réviser';h.querySelector('.hub-title').textContent=pdf?'Mes PDF':'Annales';$('screen-annales-hub').classList.toggle('k211-pdf',pdf);}
window.renderAnnalesHub=function(){
  const list=$('annales-hub-list'),tb=$('ah-tabs'),act=$('ah-act');if(!list||!tb)return;
  if(list.dataset.pg!==document.body.dataset.screen){list.dataset.pg=document.body.dataset.screen;Q='';const i=$('ah-q');if(i)i.value='';}
  headOf(PDFM());if(PDFM()){pdfHub(list,tb,act);return;}
  const X=window.kcAhData?window.kcAhData():{cours:[],pdf:[],ready:true},all=annales();
  if(!TSET)TAB=wr()&&!all.length?'sujets':'annales';
  const LK=window.kcAnnLinked?window.kcAnnLinked():[],N={annales:all.length+LK.length,cours:X.cours.length,sujets:(X.sujets||[]).length};
  tb.innerHTML=(wr()?[TABS[1],TABS[0],TABS[2]]:TABS).map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===TAB}" class="${k===TAB?'on':''}" onclick="kcAhGo('${k}')">${n}${N[k]?`<em>${N[k]}</em>`:''}</button>`).join('');
  act.innerHTML=TAB==='annales'?`<button class="btn btn-g" onclick="anNewGroup()"><span class="ms">create_new_folder</span>Nouveau dossier</button><button class="btn btn-p" onclick="annaleImportOpen()"><span class="ms">add</span><span>Importer<span class="k178-xl"> une annale</span></span></button>`
    :TAB==='sujets'?`<button class="btn btn-p" onclick="KNeed('pdf').then(()=>KSUJ.pick())"><span class="ms">add</span><span>Importer<span class="k178-xl"> un sujet</span></span></button>`:`<button class="btn btn-p" onclick="coursAnnalesOpen()"><span class="ms">add</span>Relier un cours</button>`;
  $('ah-ql').hidden=!N[TAB]&&!Q;QX=qix();
  /* v178 : le bloc du jour, comme sur les 3 autres pages ; l'examen blanc reste à côté */
  document.querySelectorAll('#screen-annales-hub .k178-foot').forEach(x=>x.remove());
  const top=$('ah-top'),AQ=[].concat(...all.filter(f=>!isFin(f.id)).map(f=>qOf(f.id))),ex=c=>`<button class="btn ${c}" onclick="showScreen('annales')"><span class="ms">timer</span>Examen blanc</button>`;
  if(top)top.innerHTML=AQ.length?(()=>{const P=prog(AQ),d=dueQs().length;return window.k178.day({ok:P.ok,mid:P.mid,nw:P.nw,t:d?`${pl(d,'question')} à revoir aujourd’hui`:'Rien d’urgent aujourd’hui',s:d?'5 XP par bonne réponse':'Fais un examen blanc : chronomètre, puis une note sur 10.',btn:d?ex('btn-g')+'<button class="btn btn-p" onclick="kcAhDue()"><span class="ms">play_arrow</span>Commencer</button>':ex('btn-p')});})():'';
  if(TAB==='sujets'){if(top)top.innerHTML=window.KSUJ?KSUJ.day():'';}
  /* v212 : ce qu'on peut faire autour des annales */
  if(top&&TAB!=='cours')top.insertAdjacentHTML('beforeend',`<nav class="k212-an" aria-label="Autour des annales">${[['groups','Annale de la promo','Chacun note 3 questions, le site rassemble','kcPromo()'],['auto_awesome','Examen inédit','Un sujet neuf, dans le style de tes annales','kcInedit()'],['assignment_turned_in','Ma copie rendue','Vois où partent tes points','kcCopie()'],['document_scanner','Corriger une feuille','Le QCM que tu as fait au stylo','kcPaperScan()']].map(([i,t,s,f])=>`<button type="button" onclick="${f}"><span class="ms">${i}</span><span><b>${t}</b><small>${s}</small></span></button>`).join('')}</nav>`);
  if(TAB!=='annales'){list.innerHTML=window.kcAhList?window.kcAhList(TAB,X,hit,empty):'';bind(list);return;}
  /* v230 : première ouverture sur cet appareil, cours reliés pas encore lus : on attend, au lieu de montrer leurs dossiers vides */
  if(!X.ready&&!X.mem){let n=0;try{n=Object.keys(JSON.parse(localStorage.getItem(LKK)||'{}')).length;}catch(e){}if(n){list.innerHTML='<div class="ah-empty"><small>Chargement…</small></div>';return;}}
  /* v143 : les annales reliées à un cours se rangent comme les autres ; d'office dans le dossier de leur cours */
  const MR=mirror(X,all,LK),gs=groups(),valid=new Set(gs.map(g=>g.id));
  /* rangée d'après son titre : on retient la place (renommer le dossier ensuite ne la fait pas ressortir) */
  let kept=0;const keep=(p,fn)=>{if(p&&p.byName&&X.ready){fn(p.id);kept++;}return p&&p.byName?p.id:p;};
  /* v144 : place donnée par le cours relié : retenue (agAuto) pour ne pas sortir du dossier si ce cours est supprimé */
  const put0=f=>{const ids=f.caId?[f.caId]:[],g=keep(place(f.annaleGroup,valid,MR,ids,f.caKey,f.name),x=>{f.annaleGroup=x;});
    if(g){if(f.caId&&!f.annaleGroup&&f.agAuto!==g){f.agAuto=g;kept++;}return g;}
    return f.annaleGroup!==''&&f.caId&&X.ready&&valid.has(f.agAuto)&&window.kcAnnCourse&&!window.kcAnnCourse(f)?f.agAuto:g;};
  const IT=all.map(f=>({id:f.id,name:f.name,g:put0(f),html:()=>row(f)})).concat(LK.map(x=>({id:'ca:'+x.id,name:x.name,nq:x.nq,g:keep(place(x.g,valid,MR,x.ids,x.ak,x.name),g=>{const m=window.kcAnnMeta();m[x.ak]=Object.assign({},m[x.ak],{g});localStorage.setItem(LKK,JSON.stringify(m));}),html:()=>lkRow(x)})));
  if(kept)try{saveAll();}catch(e){}
  if(!IT.length&&!gs.length){list.innerHTML=empty('quiz','Aucune annale pour l’instant','Importe un PDF d’examen : les questions et les bonnes réponses sont reconnues toutes seules.','<button class="btn btn-p" onclick="annaleImportOpen()">Importer une annale</button>');return;}
  if(window.kcAnnTwins)window.kcAnnTwins(all,LK,qsOf);   /* v144 : annales presque pareilles */
  let html='';const K=window.k178,SA=!!(window.kcAhSel&&window.kcAhSel());
  IT.forEach(x=>{x.fin=isFin(x.id);});const LV=IT.filter(x=>!x.fin),FN=IT.filter(x=>x.fin),TR=K.tree(gs),IN=new Map(gs.map(g=>[g.id,new Set(TR.deep(g.id))])),inn=(L,g)=>L.filter(f=>IN.get(g.id).has(f.g));PLACED=new Map(gs.map(g=>[g.id,LV.filter(f=>f.g===g.id).map(f=>f.id)]));INGRP=new Map(gs.map(g=>[g.id,inn(IT,g).map(f=>f.id)]));
  const over=g=>inn(FN,g).length>0&&!inn(LV,g).length;   /* v224 : avec ses sous-dossiers */
  const colG=g=>g.color||(TR.up(g.id)?colG(TR.up(g.id)):window.kcDirCol?kcDirCol(g,gs.indexOf(g)):'');
  const info=items=>{const q=[].concat(...items.map(x=>qOf(x.id))),n=q.length+items.reduce((t,x)=>t+(x.nq||0),0);return {meta:`${pl(items.length,'annale')} · ${pl(n,'question')}`,p:q.length?prog(q).p:null,q:q.length};};
  const dir=(g,done,up)=>{
    const S=done?FN:LV,items=S.filter(f=>f.g===g.id),nf=done?0:inn(FN,g).length,nh=up||hit(g.name),vis=nh?items:items.filter(f=>hit(f.name));
    const KD=TR.kids(g.id).filter(k=>!done||inn(FN,k).length),sub=KD.map(k=>dir(k,done,nh)).join('');if(Q&&!vis.length&&!sub&&(done||!nh))return '';
    const open=!!Q||g.open!==false,I=info(inn(S,g));if(KD.length)I.meta=pl(KD.length,'dossier')+' · '+I.meta;
    return K.fold({name:g.name,fav:g.fav,color:colG(g),open,cls:'ah-grp',sec:`data-gid="${g.id}"`,hcls:'ah-gh',head:`data-drop="${g.id}" onclick="anToggleGroup('${g.id}')"`,nattr:`data-gname="${g.id}"`,meta:I.meta+(nf?` · ${nf} déjà faite${nf>1?'s':''}`:'')+(window.kcOffTag?window.kcOffTag(window.kcOffAnn(inn(S,g).map(x=>x.id))):''),p:I.p,
      play:I.q&&!done?`onclick="event.stopPropagation();kcAhRunGroup('${g.id}')"`:'',menu:`data-ahm="group" data-id="${g.id}"`,mcls:'ah-mb',battr:'data-body',
      body:sub+(vis.length?K.grid('a:'+g.id,vis.map(x=>x.html()),!!Q||SA):KD.length?'':K.hollow(nf?'Tout est fait dans ce dossier.':'Dossier vide. Glisse une annale ici.'))});
  };
  if(!Q&&!SA)html+=K.fav.sec('a',LV.filter(x=>K.fav.is(x.id)).map(x=>x.html()));
  TR.roots().forEach(g=>{if(!over(g))html+=dir(g);});
  const free=LV.filter(f=>!f.g),loose=free.filter(f=>hit(f.name));
  if(loose.length||(gs.length&&!Q&&LV.length)){const I=info(free),op=!!Q||!K.shut('a');
    html+=K.fold({name:gs.length?'Sans dossier':'Mes annales',icon:'inbox',sys:1,open:op,head:`data-drop="" onclick="k178.flip('a')"`,meta:I.meta,p:I.p,body:loose.length?K.grid('a',loose.map(x=>x.html()),!!Q||SA):K.hollow('Toutes tes annales sont rangées.')});}
  if(!LV.length&&!Q&&FN.length)html=K.hollow('Tout est fait, bravo !')+html;
  const FV=FN.filter(f=>hit(f.name)||f.g&&hit((gs.find(g=>g.id===f.g)||{}).name));
  if(FV.length){
    const op=!!Q||(()=>{try{return localStorage.getItem('kp_ah_done_open')==='1';}catch(e){return false;}})(),out=html;let h='';html='';
    if(op){TR.roots().forEach(g=>{if(over(g))h+=dir(g,1);});const rest=FV.filter(f=>{const g=f.g&&TR.top(f.g);return !g||!over(g);});if(rest.length)h+=K.grid('a:fin',rest.map(x=>x.html()),!!Q||SA);}
    html=out+K.fold({name:'Déjà fait',icon:'check_circle',sys:1,open:op,cls:'k178-done',head:'data-findrop onclick="kcAhDoneToggle()"',meta:info(Q?FV:FN).meta,body:h});
  }
  list.innerHTML=html||window.k178.none();
  bind(list);initDnD(list);
};
function bind(list){
  list.querySelectorAll('[data-ahplay]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();if(b.dataset.ahplay.startsWith('ca:')){window.kcAnnTest(b.dataset.ahplay.slice(3));return;}try{curF=b.dataset.ahplay;curSF=null;}catch(x){}startMatiere();}));
  list.querySelectorAll('.ah-mb').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();e.preventDefault();rowMenu(b);}));
  list.querySelectorAll('[data-open]').forEach(el=>{const go=()=>{if(el.dataset.open.startsWith('ca:'))window.kcAnnRead(el.dataset.open.slice(3));else if(PDFM())coursAnnalesView(el.dataset.open);else if(TAB==='annales')openRow(el.dataset.open);else if(TAB==='sujets')KNeed('pdf').then(()=>window.KSUJ.open(el.dataset.open));else if(typeof coursAnnalesView==='function')coursAnnalesView(el.dataset.open);};
    el.addEventListener('click',go);});
}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='ah-q'){Q=e.target.value.trim();renderAnnalesHub();}});
/* ── v143 : annales reliées (id « ca:… ») : nom, couleur et dossier gardés dans kp_ann_lk = {clé de l'annale:{n,c,g,h}} ── */
const LKK='kp_ann_lk';
window.kcAnnMeta=()=>{try{const a=JSON.parse(localStorage.getItem(LKK)||'{}');return a&&typeof a==='object'&&!Array.isArray(a)?a:{};}catch(e){return {};}};
function lkOf(id){const p=String(id).replace(/^ca:/,'');return (window.kcAnnLinked?window.kcAnnLinked():[]).find(x=>x.id===p||x.ids.includes(p));}
function lkSet(id,o){const x=lkOf(id);if(!x)return false;const m=window.kcAnnMeta();m[x.ak]=Object.assign({},m[x.ak],o);try{localStorage.setItem(LKK,JSON.stringify(m));}catch(e){}return true;}
const lkRow=x=>tile({pv:window.kcAhPvDuo?window.kcAhPvDuo(x.id,x.ak,window.k178.ring(0)):'',id:'ca:'+x.id,fin:isFin('ca:'+x.id),p:0,name:x.name,col:x.col,drag:'ca:'+x.id,k:'lann',play:x.nk>0,crs:x.cours,tw:1,meta:pl(x.nq,'question')});
/* dossiers de « Cours reliés » (kp_ah_dirs) → le même dossier ici (g.cd = id du dossier de cours), même nom, même couleur */
function mirror(X,all,LK){
  const A=window.kcAhDirs,out={dir:new Map(),named:[],ak:new Map()};if(!A)return out;
  const D=A.list('cours'),map=A.map(),gs=groups();let ch=false;
  X.cours.forEach(p=>{if(p.ak)(out.ak.get(p.ak)||out.ak.set(p.ak,[]).get(p.ak)).push(p.id);});
  const TD=window.k178.tree(D);
  D.forEach((d,i)=>{
    const P=X.cours.filter(p=>p.ann&&map[p.id]===d.id),S=new Set(TD.deep(d.id));let g=gs.find(x=>x.cd===d.id);
    if(!g&&!X.cours.some(p=>p.ann&&S.has(map[p.id]))||d.noann)return;
    if(!g){g=gs.find(x=>!x.cd&&fold(x.name).trim()===fold(d.name).trim());if(g)g.cd=d.id;else{g={id:'ag_'+uidx(),name:d.name,open:true,cd:d.id};gs.push(g);}ch=true;}
    const c=window.kcDirCol?kcDirCol(d,i):d.color;if(g.name!==d.name||(c&&g.color!==c)){g.name=d.name;if(c)g.color=c;ch=true;}
    P.forEach(p=>out.dir.set(p.id,g.id));out.named.push(g);
  });
  /* v224 : même place dans un autre dossier que dans « Cours reliés » */
  D.forEach(d=>{const g=gs.find(x=>x.cd===d.id);if(!g)return;const p=TD.up(d.id),gp=p&&gs.find(x=>x.cd===p.id),cur=g.pa&&gs.find(x=>x.id===g.pa);
    if(gp){if(g.pa!==gp.id){g.pa=gp.id;ch=true;}}else if(!p&&cur&&cur.cd){delete g.pa;ch=true;}});
  if(ch)saveGroups(gs);return out;
}
/* dossier d'une annale : celui choisi à la main, sinon celui de son cours, sinon un dossier de cours dont le nom est dans son titre (« ANNALES FEC II » → FEC II) ; '' = sortie exprès */
function place(g,valid,MR,ids,ak,name){
  if(g&&valid.has(g))return g;if(g==='')return null;
  for(const i of ids.concat(MR.ak.get(ak)||[]))if(MR.dir.has(i))return MR.dir.get(i);
  const w=' '+fold(name).replace(/[^a-z0-9]+/g,' ')+' ',m=MR.named.filter(x=>{const n=fold(x.name).replace(/[^a-z0-9]+/g,' ').trim();return n.length>2&&w.includes(' '+n+' ');}).sort((a,b)=>b.name.length-a.name.length)[0];
  return m?{id:m.id,byName:1}:null;
}
/* v221 : toutes les annales avec le dossier où on les voit, et de quoi les ouvrir (commande à la voix, kc-voix-noms.js) */
window.kcAnnAll=function(){
  const X=window.kcAhData?window.kcAhData():{cours:[]},all=annales(),LK=window.kcAnnLinked?window.kcAnnLinked():[],MR=mirror(X,all,LK),gs=groups(),valid=new Set(gs.map(g=>g.id)),nm=p=>{const id=p&&p.byName?p.id:p,g=id&&gs.find(x=>x.id===id);return g?g.name:'';};
  return {L:all.map(f=>({id:f.id,name:f.name,fin:isFin(f.id),dir:nm(place(f.annaleGroup,valid,MR,f.caId?[f.caId]:[],f.caKey,f.name)||(f.annaleGroup!==''&&valid.has(f.agAuto)?f.agAuto:null)),open:()=>openRow(f.id)}))
    .concat(LK.map(x=>({id:'ca:'+x.id,name:x.name,fin:isFin('ca:'+x.id),dir:nm(place(x.g,valid,MR,x.ids,x.ak,x.name)),open:()=>KNeed('pdf').then(()=>window.kcAnnRead(x.id))}))),
    D:gs.map(g=>({id:g.id,name:g.name,open(){const l=groups();openUp(l,g.id);saveGroups(l);try{localStorage.setItem('kp_ah_tab','annales');}catch(e){}TAB='annales';TSET=1;showScreen('annales-hub');
      setTimeout(()=>{const e=document.querySelector(`.ah-grp[data-gid="${g.id}"]`);if(e)e.scrollIntoView({block:'start',behavior:'instant'});},350);}}))};
};
/* renommer ou recolorer ici = pareil dans « Cours reliés » */
function toDir(g){if(!g||!g.cd||!window.kcAhDirs)return;const l=kcAhDirs.list('cours'),d=l.find(x=>x.id===g.cd);if(!d)return;d.name=g.name;if(g.color)d.color=g.color;const p=g.pa&&groups().find(x=>x.id===g.pa);if(p&&p.cd)d.pa=p.cd;else delete d.pa;kcAhDirs.save('cours',l);}
function put(id,gid){if(String(id).startsWith('ca:'))return lkSet(id,{g:gid||''});const f=annales().find(x=>x.id===id);if(!f)return false;f.annaleGroup=gid||'';return true;}
function setGroup(fid,gid){
  const ids=[].concat(fid);if(!ids.map(i=>put(i,gid)).some(Boolean))return;
  if(gid){const g=groups();openUp(g,gid);saveGroups(g);}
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
    else document.querySelectorAll(`#annales-hub-list [data-open="${id}"]`).forEach(el=>{el.classList.add('k143-col');el.style.setProperty('--dc',c);});},'Couleur de l’annale'),0);
};
function initDnD(root){
  let dragId=null;
  /* v182 : déposer sur « Déjà fait » = fait ; sortir de « Déjà fait » vers un dossier = de nouveau à réviser */
  const drop=(el,g)=>{const id=dragId;setGroup(id,g);if(isFin(id)&&!el.closest('.k178-done'))window.kcAnnFin.set([id],false);};
  const fd=root.querySelector('[data-findrop]');
  if(fd){fd.addEventListener('dragover',e=>{if(!dragId)return;e.preventDefault();fd.classList.add('an-over');});fd.addEventListener('dragleave',()=>fd.classList.remove('an-over'));
    fd.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();window.kcAnnFin.set([dragId],true);});}
  root.querySelectorAll('.ah-tile').forEach(r=>{
    r.addEventListener('dragstart',e=>{dragId=r.dataset.annaleFid;r.classList.add('an-dragging');try{e.dataTransfer.setData('text/x-annale',dragId);e.dataTransfer.effectAllowed='move';}catch(x){}});
    r.addEventListener('dragend',()=>{r.classList.remove('an-dragging');root.querySelectorAll('.an-over').forEach(x=>x.classList.remove('an-over'));dragId=null;});
  });
  root.querySelectorAll('[data-drop]').forEach(t=>{
    t.addEventListener('dragover',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();t.classList.add('an-over');});
    t.addEventListener('dragleave',()=>t.classList.remove('an-over'));
    t.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();t.classList.remove('an-over');drop(t,t.dataset.drop||null);});
  });
  // déposer sur la liste d'un dossier ouvert = ranger dans ce dossier
  root.querySelectorAll('.ah-grp').forEach(g=>{
    const l=g.querySelector('[data-body]');if(!l)return;
    l.addEventListener('dragover',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();root.querySelectorAll('.an-over').forEach(x=>{if(x!==g)x.classList.remove('an-over');});g.classList.add('an-over');});
    l.addEventListener('dragleave',e=>{if(!l.contains(e.relatedTarget))g.classList.remove('an-over');});
    l.addEventListener('drop',e=>{if(!dragId)return;e.preventDefault();e.stopPropagation();g.classList.remove('an-over');drop(g,g.dataset.gid);});
  });
}
window.anToggleGroup=function(gid){
  const g=groups(),x=g.find(y=>y.id===gid);if(!x)return;
  x.open=x.open===false;saveGroups(g);renderAnnalesHub();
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
window.anNewGroup=function(name,thenMove,pa){
  const g=groups(),id='ag_'+uidx(),o={id,name:name||'Nouveau dossier',open:true};if(pa){o.pa=pa;openUp(g,pa);}
  g.push(o);saveGroups(g);
  if(thenMove){setGroup(thenMove,id);}else renderAnnalesHub();
  setTimeout(()=>inlineName(id),30);
  return id;
};
window.anRenameGroup=function(gid){inlineName(gid);};
window.anDeleteGroup=function(gid){
  const x=groups().find(y=>y.id===gid);if(!x)return;
  const inG=new Set(PLACED.get(gid)||[]),LKG=[...inG].filter(i=>i.startsWith('ca:'));
  const L=annales().filter(f=>f.annaleGroup===gid||inG.has(f.id)),n=L.length+LKG.length,nq=L.reduce((a,f)=>a+qsOf(f.id).length,0);
  const go=all=>{
    saveGroups(groups().filter(y=>y.id!==gid).map(y=>{if(y.pa===gid){if(x.pa)y.pa=x.pa;else delete y.pa;}return y;}));   /* v224 : ses sous-dossiers remontent d'un cran */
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
  const gs=groups(),tl=[...document.querySelectorAll(`#annales-hub-list [data-open="${one}"]`)].find(x=>x.closest('.ah-grp')),cg=tl&&tl.closest('.ah-grp'),TR=window.k178.tree(gs),cur=many?null:cg&&cg.dataset.gid,ttl=many?fid.length+(fid.length>1?' annales':' annale'):'« '+f.name+' »';
  const m=document.createElement('div');m.className='an-menu kc-pop-in';m.setAttribute('role','menu');
  m.innerHTML=`<div class="an-menu-t">Ranger ${esc(ttl)} dans…</div>`+
    TR.order().map(([g])=>`<button role="menuitem" translate="no" data-g="${g.id}"${cur===g.id?' class="on"':''}><span class="ms">folder</span>${esc(TR.path(g.id))}${cur===g.id?'<span class="ms an-ok">check</span>':''}</button>`).join('')+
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
