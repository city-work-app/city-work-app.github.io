/* =========================================================
   kc-page-qcm.js — série de demandes du 3 déc. 2026
   1. Page « QCM » (#screen-qcm-hub, menu Réviser) : toutes les matières et leurs cours sur une seule page, un clic
      lance le QCM (fenêtre « Réviser » habituelle). QCM à reprendre, filtre par matière, recherche, matières terminées.
      Réglages : kp_qcm_f (matière filtrée), kp_qcm_col ({idMatière:1} repliées).
   2. Mode Annales (#screen-annales) : un vrai examen blanc. On choisit les annales (et / ou des matières), le nombre de
      questions, la durée et le barème ; compte à rebours, note sur 20, historique des notes kcu_exams.
      La session porte {exam:{limit,pen,names}, pen} ; quiz-cobalt.js lit S.pen (malus par erreur).
   3. Révision intelligente (startSmartReview) : marche sans clé IA. Choix des questions par l'algorithme (ratées, à revoir,
      jamais vues), une erreur revient quelques questions plus loin. Option : se faire interroger par ChatGPT / Gemini / Claude.
   Styles : kc-v101.css. Script classique.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const JS=(k,v)=>SS(k,JSON.stringify(v));
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const notif=(t,k)=>{if(typeof showNotif==='function')showNotif(t,k||'ok');};
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const arch=id=>!!id&&typeof isFolderArchived==='function'&&isFolderArchived(id);
const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
const scr=()=>document.body.dataset.screen||'home';
function shuf(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const LSs=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const setCur=(f,c)=>{try{curF=f;curC=c||curC;curSF=null;}catch(e){}};
const isAn=f=>!!f&&(f.isAnnale||f.type==='annales');

/* une seule passe sur les questions : {idCours:{n,ok,mid,q:[]}} */
function byCourse(){
  const m={},ns=new Set((G('courses',[])||[]).filter(c=>c.nostat).map(c=>c.id)),gd=typeof getDiff==='function'?getDiff:()=>'new';
  const DD=G('diffData',{})||{};
  (G('questions',[])||[]).forEach(q=>{if(boy(q.id))return;const x=m[q.courseId]||(m[q.courseId]={n:0,ok:0,mid:0,q:[],pa:Infinity});x.n++;x.q.push(q);{const at=(DD[q.id]&&DD[q.id].attempts)|0;if(at<x.pa)x.pa=at;}/* v137 : nb de fois fini = minimum des passages */const d=gd(q.id);x.ns=ns.has(q.courseId);if(d==='acquired'||d==='easy'||d==='medium')x.ok++;else if(d!=='new')x.mid++;/* v133 : même calcul que la page du cours (moyennes = sues) */});
  return m;
}
const Z={n:0,ok:0,mid:0,q:[]};

/* ═════════════ 1. Page QCM ═════════════ */
let Q='',DONE=false;
const SEL={on:false,f:null,set:new Set(),last:-1};   /* v129 : sélection de cours à supprimer */
function mats(B){
  const cs=G('courses',[])||[],sf=G('subFolders',[])||[];
  return (G('folders',[])||[]).filter(f=>!isAn(f)).sort((a,b)=>(b.fav?1:0)-(a.fav?1:0)).map(f=>{
    const L=cs.filter(c=>c.folderId===f.id).map(c=>({c,s:B[c.id]||Z,sf:c.subFolderId?sf.find(x=>x.id===c.subFolderId):null}));
    const ord={};sf.filter(x=>x.folderId===f.id).forEach((x,i)=>{ord[x.id]=i+1;});
    L.sort((a,b)=>(a.sf?ord[a.sf.id]||99:0)-(b.sf?ord[b.sf.id]||99:0));
    return {f,L,n:L.reduce((t,x)=>t+x.s.n,0),ok:L.reduce((t,x)=>t+x.s.ok,0),...(()=>{const C=L.filter(x=>!x.c.nostat&&x.s.n),K=C.length?C:L;return {sn:K.reduce((t,x)=>t+x.s.n,0),sok:K.reduce((t,x)=>t+x.s.ok,0)};})(),mid:L.reduce((t,x)=>t+x.s.mid,0),arch:arch(f.id)};
  });
}
function cTile(x,rs,sup){
  const K=window.k178;
  if(SEL.on&&SEL.f===x.c.folderId){const on=SEL.set.has(x.c.id);return K.tile({cls:'kx-c k129-pk'+(on?' on':''),attr:`data-pk="${x.c.id}"`,name:x.c.name,meta:pl(x.s.n,'question'),pv:'<span class="k178-ck" aria-hidden="true"><span class="ms">check</span></span>'});}
  const s=x.s,p=s.n?Math.round(s.ok/s.n*100):0,r=rs['c:'+x.c.id],fin=arch(x.c.id);
  if(!s.n)return K.tile({cls:'kx-c none',attr:`data-kq="add" data-id="${x.c.id}"`,name:x.c.name,meta:'Aucune question · <u>ajouter</u>',pv:K.sq('playlist_add')});
  return K.tile({cls:'kx-c'+(x.c.nostat?' k138-ns':'')+(fin?' k178-fin':''),attr:`data-kq="go" data-id="${x.c.id}"`,pv:K.ring(p),name:x.c.name,
    meta:`${sup?`<span translate="no">${esc(sup)}</span> · `:''}${pl(s.n,'question')}${s.pa>0&&s.pa<1e9?`<span class="k137-pass" title="QCM déjà fini ${s.pa} fois"> · ${s.pa}×</span>`:''}${x.c.nostat?'<span class="k138-nsl" title="Ce cours ne compte pas dans tes pourcentages"> · hors stats</span>':''}${fin?' · terminé':''}${window.kcOffTag?window.kcOffTag(x.c.id):''}`,extra:window.kcSchTag?window.kcSchTag(x.c.id):'',
    acts:`${r?`<button type="button" class="kx-res-b" data-kq="res" data-id="c:${x.c.id}" title="Reprendre à la question ${r.cur+1}">${r.cur}/${r.qids.length}</button>`:''}<button type="button" class="k178-m kx-mb k141-st${x.c.fav?' on':''}" data-kq="fav" data-id="${x.c.id}" aria-pressed="${!!x.c.fav}" title="${x.c.fav?'Retirer de tes favoris':'Mettre en favori'}" aria-label="${x.c.fav?'Retirer de tes favoris':'Mettre en favori'}"><span class="ms">star</span></button>${K.mb(`data-kq="cm" data-id="${x.c.id}"`,'Options du cours','kx-mb')}`});
}
/* v138 : les cours rangés dans des dossiers (professeur, sujet…) sont affichés dossier par dossier, avec le % et un bouton « Tout ».
   Repliés : kp_qcm_gcol ({idDossier:1}). */
function groups(m,L,rs,q){
  const row=(A,k)=>k178.grid('q:'+m.f.id+(k||''),A.map(x=>cTile(x,rs)),q||SEL.on&&SEL.f===m.f.id,'kx-cs');
  const SFM=(G('subFolders',[])||[]).filter(x=>x.folderId===m.f.id);
  if(!L.length&&(q||!SFM.length))return '';
  if(!L.some(x=>x.sf)&&(q||!SFM.length))return row(L);
  const by=new Map();L.forEach(x=>{const k=x.sf?x.sf.id:'';if(!by.has(k))by.set(k,[]);by.get(k).push(x);});
  /* v224 : dossiers dans des dossiers (subFolders[].pa), dossiers vides montrés aussi, menu ⋯ sur chacun */
  const TR=k178.tree(SFM),used=new Set((G('courses',[])||[]).filter(c=>c.folderId===m.f.id).map(c=>c.subFolderId));
  const col=J('kp_qcm_gcol',{}),show=k=>by.has(k)||!q&&!used.has(k)||TR.kids(k).some(x=>show(x.id));
  const one=k=>{const sf=k?SFM.find(x=>x.id===k)||by.get(k)[0].sf:null,own=by.get(k)||[],KD=k?TR.kids(k).filter(x=>show(x.id)):[],A=k?TR.deep(k).flatMap(i=>by.get(i)||[]):own,C=A.filter(x=>!x.c.nostat&&x.s.n),n=C.reduce((t,x)=>t+x.s.n,0),ok=C.reduce((t,x)=>t+x.s.ok,0),tq=A.reduce((t,x)=>t+x.s.n,0),p=n?Math.round(ok/n*100):0,cl=!q&&!(SEL.on&&SEL.f===m.f.id)&&col[k||'x'+m.f.id];
    return `<div class="k138-g${cl?' shut':''}${sf&&sf.fav?' k224-ff':''}"><div class="k138-gh" data-kq="gfold" data-id="${k||'x'+m.f.id}" role="button" tabindex="0" aria-expanded="${!cl}"><span class="ms">${sf?'folder_open':'description'}</span><b${sf?' translate="no"':''}>${sf?esc(sf.name):'Sans dossier'}</b><small>${KD.length?pl(KD.length,'dossier')+' · ':''}${pl(A.length,'cours','cours')} · ${pl(tq,'question')}${sf&&window.kcOffTag?window.kcOffTag(window.kcOffSub(k)):''}</small>${n?`${k178.acq(p)}`:''}${sf&&tq?`<button type="button" class="k138-gp" data-kq="gall" data-id="${k}" title="Réviser tout ce dossier"><span class="ms">play_arrow</span>Tout réviser</button>`:''}${sf?k178.mb(`data-kq="gm" data-id="${k}"`,'Options du dossier','kx-mb'):''}<span class="ms k138-gc">expand_more</span></div>${cl?'':(KD.length?`<div class="k224-in">${KD.map(x=>one(x.id)).join('')}</div>`:'')+(own.length?row(own,':'+k):KD.length?'':k178.hollow('Dossier vide. ⋯ → « Nouveau cours ici ».'))}</div>`;};
  return TR.roots().filter(x=>show(x.id)).map(x=>one(x.id)).concat([...by.keys()].filter(k=>k&&!SFM.some(x=>x.id===k)).map(one),by.has('')?one(''):[]).join('');
}
function noStat(ids,v){(G('courses',[])||[]).forEach(c=>{if(ids.includes(c.id)){if(v)c.nostat=1;else delete c.nostat;}});if(typeof saveAll==='function')saveAll();renderQcm();
  notif(v?pl(ids.length,'cours','cours')+' : plus compté'+(ids.length>1?'s':'')+' dans tes pourcentages':'De nouveau compté dans tes stats','ok');}
window.kcNoStat=noStat;
/* v197 : un cours créé depuis moins de 7 jours est toujours montré, même sans question (la date est dans son id, voir uid() de data.js), les derniers créés d'abord */
const bornAt=id=>{const t=/^[a-z0-9]{11,}$/.test(id||'')?parseInt(id.slice(0,8),36):0;return t>16e11&&t<Date.now()+6e4?t:0;};
const freshC=id=>Date.now()-bornAt(id)<6048e5;
function renderQcm(){
  const el=$('kx-qcm');if(!el)return;
  const B=byCourse(),M=mats(B),live=M.filter(m=>!m.arch),done=M.filter(m=>m.arch&&m.n);
  let sel=LS('kp_qcm_f','');if(sel&&!M.some(m=>m.f.id===sel))sel='';
  const tot=live.reduce((t,m)=>t+m.n,0),ok=live.reduce((t,m)=>t+m.ok,0),mid=live.reduce((t,m)=>t+m.mid,0),nw=tot-ok-mid;
  const due=typeof kcDailySRS==='function'?kcDailySRS(20).length:0;
  const rs=(typeof kcResumes==='function'&&kcResumes())||{};   /* v161 : les cartes des cours en ont besoin (pastille « 12/40 ») — sans elle, la liste restait vide */
  const RL=(window.kcResSplit?window.kcResSplit().go:[]).slice(0,3);   /* v160 : sans ceux déjà faits */
  const col=J('kp_qcm_col',{}),q=fold(Q);
  const any=M.some(m=>m.n);
  el.innerHTML=`
    <div class="hub-header kc-pagehead k176-h k178-head">
      <button class="hub-back" onclick="switchTab('home')" aria-label="Retour"><span class="ms">arrow_back</span></button>
      <div class="k176-ht"><p class="hub-kicker">Réviser</p><h1 class="hub-title">QCM</h1></div>
      <div class="k178-acts"><button class="btn btn-g" data-kq="paper" aria-label="Corriger une feuille" title="Photographier un QCM fait sur papier"><span class="ms">document_scanner</span><span class="k178-xl">Corriger une feuille</span></button><button class="btn btn-p" data-kq="new"><span class="ms">add</span>Ajouter</button></div>
    </div>
    <nav class="kx-go" aria-label="Autres façons de réviser">${[['annales-hub','history_edu','Annales'],['all-flashcards','style','Flashcards'],['mindmap','account_tree','Cartes mentales'],['modes-hub','sports_esports','Quiz et jeux']].map(x=>`<button type="button" data-kq="nav" data-id="${x[0]}"><span class="ms">${x[1]}</span>${x[2]}</button>`).join('')}</nav>
    ${k178.day(!any?{t:'Aucune question pour l’instant',s:'Crée une matière, ajoute un cours, puis colle ou importe tes QCM.',btn:'<button class="btn btn-p" data-kq="new"><span class="ms">add</span>Commencer</button>'}
      :Object.assign({ok,mid,nw},due?{t:`${pl(due,'question')} à revoir aujourd’hui`,s:'5 XP par bonne réponse',btn:'<button class="btn btn-p" data-kq="due"><span class="ms">play_arrow</span>Commencer</button>'}
      :{t:'Rien d’urgent aujourd’hui',s:'Choisis un cours, ou lance dix questions au hasard.',btn:'<button class="btn btn-p" onclick="startFlash()"><span class="ms">bolt</span>10 questions</button>'}))}
    ${RL.length?`<div class="fcx-sec"><h2>À reprendre</h2></div><div class="kx-res">${RL.map(d=>`<button type="button" data-kq="res" data-id="${esc(d.key)}"><span class="kx-ring" style="--p:${Math.round(d.cur/d.qids.length*100)}"><i class="ms">play_arrow</i></span><span class="kx-c-t"><b translate="no">${esc(d.label||'QCM')}</b><small>Question ${d.cur+1} sur ${d.qids.length}${d.folderName?` · <span translate="no">${esc(d.folderName)}</span>`:''}</small></span></button>`).join('')}</div>`:''}
    ${(()=>{const FV=[].concat(...live.map(m=>m.L.filter(x=>x.c.fav&&x.s.n).map(x=>({...x,m}))));if(!FV.length)return '';
      const shut=LS('kp_qcm_favshut','')==='1';   /* v142 : section repliable */
      return `<div class="fcx-sec k141-fh${shut?' shut':''}"><h2 data-kq="favfold" role="button" tabindex="0" aria-expanded="${!shut}" title="${shut?'Afficher':'Replier'} tes favoris"><span class="ms">star</span>Tes favoris<em>${FV.length}</em><span class="ms k142-chev">expand_more</span></h2><button type="button" class="k138-gp" data-kq="favall" title="Réviser tous tes favoris ensemble"><span class="ms">play_arrow</span>Tout réviser</button></div><div class="k178-g kx-cs k141-fav" id="k141-fav"${shut?' hidden':''}>${FV.map(x=>cTile(x,rs,x.m.f.name)).join('')}</div>`;})()}
    ${any||M.length?`<div class="k178-bar"><div class="k178-chips"><button type="button" class="${sel?'':'on'}" aria-pressed="${!sel}" data-kq="f" data-id="">Toutes</button>${live.concat(sel&&done.some(m=>m.f.id===sel)?done.filter(m=>m.f.id===sel):[]).map(m=>`<button type="button" class="${sel===m.f.id?'on':''}" aria-pressed="${sel===m.f.id}" data-kq="f" data-id="${m.f.id}"><i style="background:${esc(m.f.color||'var(--kc-primary)')}"></i><span translate="no">${esc(m.f.name)}</span></button>`).join('')}</div>
       <label class="k178-q"><span class="ms">search</span><input type="search" id="kx-q" placeholder="Rechercher" aria-label="Rechercher un cours" autocomplete="off" value="${esc(Q)}"></label></div>`:''}
    <div id="kx-list"></div>`;
  const list=$('kx-list');
  const sec=m=>{
    let L=m.L;if(q&&!fold(m.f.name).includes(q))L=L.filter(x=>fold(x.c.name+' '+(x.sf?x.sf.name:'')).includes(q));
    if(q&&!L.length)return '';
    const full=L.filter(x=>x.s.n),fr=L.filter(x=>!x.s.n&&freshC(x.c.id)).sort((a,b)=>Math.floor(bornAt(b.c.id)/6e4)-Math.floor(bornAt(a.c.id)/6e4)),none=L.filter(x=>!x.s.n&&!freshC(x.c.id)),op=q||sel===m.f.id||!col[m.f.id],p=m.sn?Math.round(m.sok/m.sn*100):0;
    const vid=!!J('kp_qcm_vides',{})[m.f.id],showNone=sel===m.f.id||none.length<3||q||vid;
    const body=!op?'':`${groups(m,SEL.on&&SEL.f===m.f.id?L:fr.concat(full,showNone?none:[]),rs,q)}${!m.L.length?`<div class="k178-g">${k178.tile({cls:'none',attr:`data-kq="nc" data-id="${m.f.id}"`,name:'Créer un cours',tr:1,meta:'Cette matière est vide',pv:k178.sq('add')})}</div>`:''}${none.length>2&&sel!==m.f.id&&!q&&!(SEL.on&&SEL.f===m.f.id)?`<button type="button" class="k178-more" data-kq="vid" data-id="${m.f.id}" aria-expanded="${vid}">${vid?'Cacher les':'Voir les'} ${none.length} cours sans question</button>`:''}`;
    return k178.fold({name:m.f.name,fav:m.f.fav,color:m.f.color||'',open:op,cls:'kx-mat',sec:`data-mid="${m.f.id}"`,head:`data-kq="fold" data-id="${m.f.id}"`,meta:`${pl(m.L.length,'cours','cours')} · ${pl(m.n,'question')}${window.kcOffTag?window.kcOffTag(m.L.map(x=>x.c.id)):''}`,p:m.n?p:null,
      play:m.n?`data-kq="all" data-id="${m.f.id}"`:'',menu:`data-kq="mm" data-id="${m.f.id}"`,mcls:'kx-mb',body});};
  const shown=sel?M.filter(m=>m.f.id===sel):live;
  let h=shown.map(sec).join('');
  if(!sel&&done.length){const op=DONE||q||!live.some(m=>m.n),dh=op?done.map(sec).join(''):'';
    if(!q||dh)h+=k178.fold({name:'Déjà fait',icon:'check_circle',sys:1,open:op,cls:'k178-done',head:'data-kq="done"',meta:pl(done.length,'matière'),body:dh});}
  list.innerHTML=h||(q?k178.none():'');
  if(SEL.on){const sec=list.querySelector(`.kx-mat[data-mid="${SEL.f}"]`);if(sec){sec.insertAdjacentHTML('beforeend',`<div class="k125-bar" id="k129-bar"><b></b><small>Maj + clic : plusieurs d’affilée</small><button type="button" class="btn btn-sm btn-g" data-sel="all"></button><button type="button" class="btn btn-sm btn-g" data-sel="ns" title="Compter ou non ces cours dans tes pourcentages"><span class="ms">bar_chart_off</span>Hors stats</button><button type="button" class="btn btn-sm k125-bad" data-sel="del"><span class="ms">delete</span>Supprimer…</button><button type="button" class="btn btn-sm btn-g" data-sel="end">Terminer</button></div>`);selBar();}else SEL.on=false;}
}
window.kcQcmRender=()=>{if($('kx-qcm'))renderQcm();};
/* v197 : après « Nouveau cours » depuis cette page (saveCourse, content.js) : on ouvre sa matière et on montre sa tuile */
window.kcQcmShow=cid=>{const c=(G('courses',[])||[]).find(x=>x.id===cid);if(!c||!$('kx-qcm'))return;
  Q='';const f=LS('kp_qcm_f','');if(f&&f!==c.folderId)SS('kp_qcm_f','');
  [['kp_qcm_col',c.folderId],['kp_qcm_gcol',c.subFolderId||'x'+c.folderId]].forEach(([k,i])=>{const o=J(k,{});if(o[i]){delete o[i];JS(k,o);}});
  renderQcm();
  /* la fermeture de la fenêtre remet la page à sa place juste après : on se déplace ensuite */
  setTimeout(()=>{const t=document.querySelector(`#kx-qcm #kx-list [data-id="${CSS.escape(cid)}"]`);if(!t)return;t.scrollIntoView({block:'center'});t.classList.add('k197-new');setTimeout(()=>t.classList.remove('k197-new'),2600);},160);};
/* v129 : supprimer des cours depuis la page QCM (un seul : menu ⋯ ; plusieurs : « Sélectionner ») → fenêtre de kc-supprimer.js
   (tout / seulement les questions / seulement les PDF) */
const selIds=()=>[...document.querySelectorAll('#kx-qcm [data-pk]')].map(x=>x.dataset.pk);
function selStart(fid,first){SEL.on=true;SEL.f=fid;SEL.set=new Set(first?[first]:[]);SEL.last=-1;Q='';const o=J('kp_qcm_col',{});if(o[fid]){delete o[fid];JS('kp_qcm_col',o);}renderQcm();if(first)SEL.last=selIds().indexOf(first);const sec=document.querySelector(`#kx-qcm .kx-mat[data-mid="${fid}"]`);if(sec)sec.scrollIntoView({block:'start',behavior:'smooth'});}
function selEnd(){SEL.on=false;SEL.set.clear();renderQcm();}
window.kcQcmEndSel=()=>{SEL.on=false;SEL.set.clear();};
function selBar(){const b=$('k129-bar');if(!b)return;const n=SEL.set.size,t=selIds().length;b.querySelector('b').textContent=n?pl(n,'cours','cours')+' sélectionné'+(n>1?'s':''):'Touche les cours à choisir';b.querySelector('[data-sel=all]').textContent=n===t?'Aucun':'Tout';b.querySelector('[data-sel=del]').disabled=!n;b.querySelector('[data-sel=ns]').disabled=!n;
  document.querySelectorAll('#kx-qcm [data-pk]').forEach(x=>x.classList.toggle('on',SEL.set.has(x.dataset.pk)));}
function delC(ids){if(typeof window.kcDeleteCourses==='function')window.kcDeleteCourses(ids);else notif('Recharge la page pour supprimer','err');}
async function renameC(id){const c=(G('courses',[])||[]).find(x=>x.id===id);if(!c||typeof kcPrompt!=='function')return;const n=await kcPrompt('Nouveau nom du cours',c.name);if(!n||!n.trim())return;c.name=n.trim();if(typeof saveAll==='function')saveAll();renderQcm();notif('Cours renommé','ok');}
document.addEventListener('click',e=>{
  if(!SEL.on||!e.target.closest)return;
  const b=e.target.closest('#kx-qcm [data-sel]');if(b){e.stopPropagation();const a=b.dataset.sel;
    if(a==='end')selEnd();else if(a==='all'){const t=selIds();if(SEL.set.size===t.length)SEL.set.clear();else t.forEach(id=>SEL.set.add(id));selBar();}
    else if(a==='ns'&&SEL.set.size){const ids=[...SEL.set],cs=(G('courses',[])||[]).filter(c=>ids.includes(c.id));noStat(ids,!cs.every(c=>c.nostat));}
    else if(a==='del'&&SEL.set.size){const ids=[...SEL.set];delC(ids);}return;}
  const t=e.target.closest('#kx-qcm [data-pk]');if(t){e.stopPropagation();const L=selIds(),i=L.indexOf(t.dataset.pk),id=t.dataset.pk;
    if(e.shiftKey&&SEL.last>=0){const a=Math.min(i,SEL.last),z=Math.max(i,SEL.last),add=!SEL.set.has(id);for(let k=a;k<=z;k++)add?SEL.set.add(L[k]):SEL.set.delete(L[k]);}else SEL.set.has(id)?SEL.set.delete(id):SEL.set.add(id);
    SEL.last=i;selBar();}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SEL.on&&!document.querySelector('.kc-dlg-bg')&&document.body.dataset.screen==='qcm-hub'){e.preventDefault();selEnd();}},true);
new MutationObserver(()=>{if(SEL.on&&document.body.dataset.screen!=='qcm-hub'){SEL.on=false;SEL.set.clear();}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
const pickCourse=(title,ok)=>{
  const fs=(G('folders',[])||[]).filter(f=>!isAn(f)&&!arch(f.id)),cs=G('courses',[])||[],cf=LS('kp_qcm_f','');
  if(!cs.some(c=>fs.some(f=>f.id===c.folderId))){notif('Crée d’abord une matière et un cours','err');if(!fs.length)openModal('modal-nf');return;}
  kcDlg({title,icon:'playlist_add',body:`<label class="kx-lab">Dans quel cours ?<select id="kx-pc" class="fcx-sel" style="width:100%;max-width:none">${fs.map(f=>{const L=cs.filter(c=>c.folderId===f.id);return L.length?`<optgroup label="${esc(f.name)}">${L.map(c=>`<option value="${c.id}"${f.id===cf?' ':''}>${esc(c.name)}</option>`).join('')}</optgroup>`:'';}).join('')}</select></label>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Continuer</button>',onOk(bg){const id=bg.querySelector('#kx-pc').value;setTimeout(()=>ok(id),200);}});
};
const addTo=cid=>{const c=(G('courses',[])||[]).find(x=>x.id===cid);if(!c)return;setCur(c.folderId,cid);openImport();};
function newCourse(fid){
  const fs=(G('folders',[])||[]).filter(f=>!isAn(f)&&!arch(f.id));
  const go=id=>{setCur(id);openModal('modal-nc');};
  if(fid)return go(fid);
  if(!fs.length)return openModal('modal-nf');
  if(fs.length===1)return go(fs[0].id);
  kcDlg({title:'Nouveau cours',icon:'menu_book',body:`<label class="kx-lab">Dans quelle matière ?<select id="kx-pf" class="fcx-sel" style="width:100%;max-width:none">${fs.map(f=>`<option value="${f.id}"${f.id===LS('kp_qcm_f','')?' selected':''}>${esc(f.name)}</option>`).join('')}</select></label>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Continuer</button>',onOk(bg){const id=bg.querySelector('#kx-pf').value;setTimeout(()=>go(id),200);}});
}
/* v178 : renommer et recolorer une matière sans quitter la page */
async function renameM(id){const f=(G('folders',[])||[]).find(x=>x.id===id);if(!f)return;const n=await kcPrompt('Nouveau nom de la matière',f.name);if(!n||!n.trim())return;f.name=n.trim();if(typeof saveAll==='function')saveAll();renderQcm();}
function colorM(id,b){const f=(G('folders',[])||[]).find(x=>x.id===id);if(!f||!window.kcDirColor)return;setTimeout(()=>kcDirColor(f.color||'#3b82f6',b,(c,fin)=>{if(fin){f.color=c;if(typeof saveAll==='function')saveAll();renderQcm();}else{const el=document.querySelector(`#kx-qcm .kx-mat[data-mid="${id}"]`);if(el)el.style.setProperty('--dc',c);}},'Couleur de la matière'),0);}
function favSet(id){const c=(G('courses',[])||[]).find(x=>x.id===id);if(!c)return;if(c.fav)delete c.fav;else c.fav=1;if(typeof saveAll==='function')saveAll();const y=window.scrollY;renderQcm();window.scrollTo(0,y);
  notif(c.fav?`« ${c.name} » est en haut de la page, dans tes favoris`:`« ${c.name} » n’est plus dans tes favoris`,'ok');}
const ACT={
  fav:favSet,
  favall(){const ar=new Set((G('folders',[])||[]).filter(f=>isAn(f)||arch(f.id)).map(f=>f.id)),ids=new Set((G('courses',[])||[]).filter(c=>c.fav&&!ar.has(c.folderId)).map(c=>c.id));
    const qs=(G('questions',[])||[]).filter(q=>ids.has(q.courseId)&&!boy(q.id));if(!qs.length)return;
    window._blockQs=qs;window._blockTopic='Tes favoris';window._blockMode='matiere';window._blockIsAnnales=false;document.getElementById('blocks-topic').textContent='Tes favoris';_initBlocksModal(qs.length);openModal('modal-blocks');},
  go(id){const c=(G('courses',[])||[]).find(x=>x.id===id);if(!c)return;setCur(c.folderId,id);startCourse();},
  add:addTo,
  nc:newCourse,
  vid(id){const o=J('kp_qcm_vides',{});if(o[id])delete o[id];else o[id]=1;JS('kp_qcm_vides',o);const y=window.scrollY;renderQcm();window.scrollTo(0,y);},
  res(k){if(typeof kcResume==='function')kcResume(k);},
  all(id){setCur(id);startMatiere();},
  due(){kcLaunchDailySRS();},
  /* v217 : seule la matière touchée bouge, et la rangée reste où elle était */
  f(id){const b=document.querySelector('#kx-qcm .k178-chips'),x=b?b.scrollLeft:0;SS('kp_qcm_f',id);renderQcm();const n=document.querySelector('#kx-qcm .k178-chips');if(n){n.scrollLeft=x;const c=n.querySelector('.on');if(c)c.classList.add('k217-tap');}},
  fold(id){const o=J('kp_qcm_col',{});if(LS('kp_qcm_f','')===id){SS('kp_qcm_f','');}else if(o[id])delete o[id];else o[id]=1;JS('kp_qcm_col',o);renderQcm();},
  done(){DONE=!DONE;renderQcm();},
  paper(){kcPaperScan();},
  favfold(){LSs('kp_qcm_favshut',LS('kp_qcm_favshut','')==='1'?'0':'1');const y=window.scrollY;renderQcm();window.scrollTo(0,y);},
  gfold(id){const o=J('kp_qcm_gcol',{});if(o[id])delete o[id];else o[id]=1;JS('kp_qcm_gcol',o);renderQcm();},
  /* v224 : menu d'un dossier de la matière */
  gm(id,b){const s=(G('subFolders',[])||[]).find(x=>x.id===id);if(!s)return;const go=f=>()=>{setCur(s.folderId);f();};
    kcAhMenu(b,[['play_arrow','Tout réviser',()=>ACT.gall(id)],['add','Nouveau cours ici',go(()=>{openAddCourse();window._ncSub=id;})],['create_new_folder','Ajouter un dossier dedans',go(()=>openAddSubFolder(id))],k178.fav.item(s.fav,()=>sfFav(id)),...(window.kcOffItem?[window.kcOffItem(window.kcOffSub(id))]:[]),'-',['open_in_full','Ouvrir le dossier',()=>openSubFolder(id)],['edit','Renommer le dossier',go(()=>openRenameSubFolder(id))],['drive_file_move','Ranger dans un autre dossier…',()=>sfMove(id,b)],'-',['delete','Supprimer le dossier…',go(()=>deleteSubFolder(id)),'bad']]);},
  mfav(id){const f=(G('folders',[])||[]).find(x=>x.id===id);if(!f)return;if(f.fav)delete f.fav;else f.fav=1;if(typeof saveAll==='function')saveAll();renderQcm();k178.fav.say(f.name,f.fav,1);},
  gall(id){const sf=(G('subFolders',[])||[]).find(x=>x.id===id);if(!sf)return;setCur(sf.folderId);try{curSF=id;}catch(e){}if(typeof startSubFolder==='function')startSubFolder();},
  nav(id){if(id==='all-flashcards'&&typeof openAllFlashcards==='function')openAllFlashcards();else showScreen(id);},
  new(_,b){kcAhMenu(b,[['playlist_add','Importer des questions',()=>pickCourse('Importer des questions',addTo)],['library_add','QCM de plusieurs documents (IA)',()=>kcLotOpen()],['edit_note','Mes notes à la main en cours propre',()=>kcNotesCours()],['graphic_eq','Un cours enregistré en cours et QCM',()=>kcAudioCours()],['menu_book','Nouveau cours',()=>newCourse(LS('kp_qcm_f',''))],['create_new_folder','Nouvelle matière',()=>openModal('modal-nf')],'-',['history_edu','Importer une annale en PDF',()=>annaleImportOpen()]]);},
  cm(id,b){const c=(G('courses',[])||[]).find(x=>x.id===id);if(!c)return;const go=f=>()=>{setCur(c.folderId,id);f();};
    kcAhMenu(b,[['play_arrow','Réviser',go(()=>startCourse())],['star',c.fav?'Retirer de tes favoris':'Mettre en favori',()=>favSet(id)],['task_alt',arch(id)?'Remettre à réviser':'Marquer comme terminé',()=>{if(window.kcFinish)window.kcFinish([id],!arch(id),c.name);renderQcm();}],['menu_book','Réviser avec le cours à côté',go(()=>(window.kcStartCourseStudy||startCourse)())],['mic','Passer à l’oral',()=>kcOralOpen({course:id})],['image_search','Schémas à compléter',()=>kcSchemas({course:id})],['playlist_add','Ajouter des questions',()=>addTo(id)],...(window.kcOffItem?[window.kcOffItem([id])]:[]),...(window.kcLienItem?[window.kcLienItem('course',id)]:[]),'-',['open_in_full','Ouvrir la page du cours',go(()=>openCourse(id))],['edit','Renommer',()=>renameC(id)],['drive_file_move','Ranger dans un dossier…',go(()=>openMoveCourse(id))],['checklist','Sélectionner plusieurs cours',()=>selStart(c.folderId,id)],[c.nostat?'bar_chart':'bar_chart_off',c.nostat?'Compter dans les stats':'Ne pas compter dans les stats',()=>noStat([id],!c.nostat)],'-',['delete','Supprimer…',()=>delC([id]),'bad']]);},
  mm(id,b){kcAhMenu(b,[['shuffle','Réviser toute la matière',()=>ACT.all(id)],['format_list_numbered','Cours après cours, dans l’ordre',()=>{setCur(id);startMatiereSequential();}],['add','Nouveau cours',()=>newCourse(id)],['create_new_folder','Nouveau dossier',()=>{setCur(id);openAddSubFolder();}],k178.fav.item(((G('folders',[])||[]).find(x=>x.id===id)||{}).fav,()=>ACT.mfav(id)),...(window.kcOffItem?[window.kcOffItem((G('courses',[])||[]).filter(c=>c.folderId===id).map(c=>c.id))]:[]),...(window.kcLienItem?[window.kcLienItem('subject',id)]:[]),'-',['sort_by_alpha','Ranger les cours de A à Z',()=>sortMat(id,1)],['swap_vert','Ranger les cours de Z à A',()=>sortMat(id,-1)],['checklist','Sélectionner des cours',()=>selStart(id)],['drag_indicator','Choisir l’ordre à la main',()=>notif(LS('kp_qcm_f','')===id||!J('kp_qcm_col',{})[id]?'Glisse un cours avec la souris pour le mettre où tu veux':'Ouvre la matière, puis glisse un cours avec la souris','ok')],'-',['open_in_full','Ouvrir la matière',()=>openFolder(id)],['edit','Renommer la matière',()=>renameM(id)],['palette','Couleur de la matière…',()=>colorM(id,b)],['task_alt',arch(id)?'Remettre à réviser':'Marquer comme terminée',()=>{const f=(G('folders',[])||[]).find(x=>x.id===id);if(window.kcFinish)window.kcFinish([id],!arch(id),f&&f.name);renderQcm();}]]);}
};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#kx-qcm [data-kq]');if(!b)return;e.stopPropagation();const f=ACT[b.dataset.kq];if(f)f(b.dataset.id||'',b);});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const b=e.target;if(b&&b.matches&&b.matches('#kx-qcm [role=button][data-kq]')){e.preventDefault();ACT[b.dataset.kq](b.dataset.id,b);}});
/* v126 : choisir l'ordre des cours — glisser une carte (souris) ou « Ranger de A à Z / Z à A » (menu ⋯ de la matière).
   L'ordre est celui du tableau courses (le même que « Ordre » sur la page de la matière) : seules les places des cours concernés changent. */
function placeOrder(ids){
  const cs=G('courses',[])||[],set=new Set(ids),pos=[];cs.forEach((c,i)=>{if(set.has(c.id))pos.push(i);});
  const by=new Map(cs.filter(c=>set.has(c.id)).map(c=>[c.id,c]));const L=ids.map(id=>by.get(id)).filter(Boolean);
  if(L.length!==pos.length)return false;pos.forEach((p,k)=>{cs[p]=L[k];});
  if(typeof saveAll==='function')saveAll();return true;
}
function sortMat(fid,dir){
  const L=(G('courses',[])||[]).filter(c=>c.folderId===fid);if(L.length<2)return;
  const cmp=typeof _kcNameCmp==='function'?_kcNameCmp:(a,b)=>String(a).localeCompare(String(b),'fr',{numeric:true,sensitivity:'base'});
  L.sort((a,b)=>dir*cmp(a.name,b.name));
  if(placeOrder(L.map(c=>c.id))){renderQcm();notif(`Cours rangés de ${dir>0?'A à Z':'Z à A'} · tu peux aussi les glisser`,'ok');}
}
document.addEventListener('pointerdown',e=>{
  const t=e.target.closest&&e.target.closest('#kx-qcm .kx-cs>.kx-c[data-id]');
  if(!t||e.pointerType==='touch'||Q||SEL.on||!window.kcSortRow||e.target.closest('.kx-mb,.kx-res-b')||t.closest('#k141-fav'))return;
  window.kcSortRow(t,e,{axis:'xy',done:o=>{const ids=o.map(x=>x.dataset.id).filter(Boolean);if(placeOrder(ids)){renderQcm();notif('Ordre des cours enregistré','ok');}}});
});
let qt=0;
document.addEventListener('input',e=>{if(!e.target||e.target.id!=='kx-q')return;Q=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{const p=e.target.selectionStart;renderQcm();const i=$('kx-q');if(i){i.focus();try{i.setSelectionRange(p,p);}catch(_){}}},140);});
window.kcQcmHub=()=>showScreen('qcm-hub');

/* ═════════════ 2. Mode Annales : examen blanc ═════════════ */
const PEN=[[.33,'−0,33','−0,33 par erreur'],[.25,'−¼','−¼ par erreur'],[0,'0','Sans malus']];
const NQ=[10,20,40,60,100,0],DUR=[['auto','1 min par question'],['30','30 min'],['60','1 h'],['90','1 h 30'],['120','2 h'],['0','Sans limite']];
const EX=Object.assign({src:[],n:40,d:'auto',p:1/3,o:'pdf'},J('kp_exam_cfg',{}));
if(Math.abs((+EX.p||0)-1/3)<.01)EX.p=.33;
const isPen=p=>Math.abs((+EX.p||0)-p)<.01;
let SHOWM=false;
function exSrc(){
  const B=byCourse(),cs=G('courses',[])||[];
  const L=(G('folders',[])||[]).map(f=>{const c=cs.filter(x=>x.folderId===f.id);let q=[];c.forEach(x=>{q=q.concat((B[x.id]||Z).q);});q=q.filter(x=>Array.isArray(x.answers)&&x.answers.length>1&&x.correct>=0&&!(typeof isBoycotted==='function'&&isBoycotted(x.id)));const all=q.length;if(window.kcSkipOut)q=q.filter(x=>!window.kcSkipOut(x));return {f,q,out:window.kcInOn&&window.kcInOn()?all-q.length:q.filter(x=>window.kcIsOut&&window.kcIsOut(x)).length,nc:c.length,an:isAn(f),arch:arch(f.id)};}).filter(x=>x.q.length);
  return L;
}
/* v143 : thèmes choisis (EX.cx = cours cochés, null = tous) */
const exAll=L=>{const s=new Set(EX.src);return [].concat(...L.filter(x=>s.has(x.f.id)).map(x=>x.q));};
const exCx=Q=>{if(!Array.isArray(EX.cx)||!EX.cx.length)return Q;const s=new Set(EX.cx),r=Q.filter(q=>s.has(q.courseId));return r.length?r:Q;};
const exPool=L=>exCx(exAll(L));
const exN=t=>EX.n?Math.min(EX.n,t):t;
const exLim=n=>EX.d==='auto'?n*60:(+EX.d||0)*60;
const hm=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0');};
const dur=s=>!s?'sans limite':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h'+(s%3600?' '+String(Math.round(s%3600/60)).padStart(2,'0'):'');
function seg(k,L,cur){return `<div class="kx-seg" role="radiogroup">${L.map(x=>`<button type="button" role="radio" aria-checked="${cur(x[0])}" class="${cur(x[0])?'on':''}" data-ke="${k}" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;}
function renderExam(){
  const el=$('kx-exam');if(!el)return;
  const L=exSrc(),A=L.filter(x=>x.an),M=L.filter(x=>!x.an);
  const ids=new Set(L.map(x=>x.f.id));EX.src=EX.src.filter(x=>ids.has(x));
  if(!EX.src.length&&A.length)EX.src=[A[A.length-1].f.id];
  const pool=exPool(L),n=exN(pool.length),lim=exLim(n),H=J('kcu_exams',[]);
  const showM=SHOWM||!A.length||M.some(x=>EX.src.includes(x.f.id));
  const src=x=>`<button type="button" class="kx-src${EX.src.includes(x.f.id)?' on':''}" data-ke="src" data-v="${x.f.id}" aria-pressed="${EX.src.includes(x.f.id)}"><span class="fcx-fold-ic" style="--c:${esc(x.an?'var(--kc-primary)':x.f.color||'var(--kc-primary)')}"><span class="ms">${x.an?'history_edu':'folder'}</span></span><span class="kx-c-t"><b translate="no">${esc(x.f.name)}</b><small>${pl(x.q.length,'question')}</small></span><span class="kx-tick"><span class="ms">check</span></span></button>`;
  const best=H.length?Math.max(...H.map(h=>h.note)):0;
  el.innerHTML=`
    <div class="hub-header kc-pagehead">
      <button class="hub-back" onclick="showScreen('modes-hub')" aria-label="Retour"><span class="ms">arrow_back</span></button>
      <div style="flex:1;min-width:0"><p class="hub-kicker">Examen blanc</p><h1 class="hub-title">Mode Annales</h1></div>
      <button class="btn btn-g fcx-new" onclick="annaleImportOpen()"><span class="ms">upload_file</span>Importer une annale</button>
    </div>
    ${L.length?`<div class="kx-ex">
      <div class="kx-ex-l">
        ${A.length?`<div class="fcx-sec"><h2>Mes annales</h2><span>${A.length}</span><span class="fcx-flex"></span>${A.length>1?`<button type="button" class="fcx-selb" data-ke="alla">${A.every(x=>EX.src.includes(x.f.id))?'Tout enlever':'Toutes'}</button>`:''}</div><div class="kx-srcs">${A.map(src).join('')}</div>`
          :`<div class="kx-hint"><span class="ms">info</span><span>Tu n’as pas encore d’annale importée. Tu peux déjà faire un examen blanc avec les questions de tes matières.</span></div>`}
        ${M.length?(showM?`<div class="fcx-sec"><h2>Mes matières</h2><span>${M.length}</span></div><div class="kx-srcs">${M.filter(x=>!x.arch).concat(M.filter(x=>x.arch)).map(src).join('')}</div>`:`<button type="button" class="kx-done" data-ke="showm"><span class="ms">add</span>Ajouter des questions de mes matières</button>`):''}
      </div>
      <aside class="kx-ex-r">
        ${window.kcThemes&&new Set(exAll(L).map(q=>q.courseId)).size>1?'<div class="k143-th" id="k143-ex"></div>':''}
        <div class="kx-lab">Questions ${seg('n',NQ.map(x=>[x,x||'Toutes']),v=>+v===+EX.n)}</div>
        <div class="kx-lab">Ordre ${seg('o',[['pdf','Comme le PDF'],['mix','Mélangées']],v=>(EX.o==='mix')===(v==='mix'))}</div>
        <div class="kx-lab">Durée ${seg('d',DUR,v=>v===EX.d)}</div>
        <div class="kx-lab">Barème ${seg('p',PEN.map(x=>[x[0],x[2]]),isPen)}</div>
        ${(()=>{const o=L.filter(x=>EX.src.includes(x.f.id)).reduce((t,x)=>t+x.out,0);return o?`<label class="mb3-opt k146-inr"><span class="mb3-ot"><b>Seulement ce qui est dans le cours</b><small>${pl(o,'question')} hors cours ${window.kcInOn()?(o>1?'enlevées':'enlevée'):(o>1?'gardées':'gardée')}</small></span><span class="mb2-sw"><input type="checkbox" role="switch" data-kin aria-label="Seulement ce qui est dans le cours"${window.kcInOn()?' checked':''}><span class="mb2-sw-track"><span class="mb2-sw-knob"></span></span></span></label>`:'';})()}
        <div class="kx-sum"><b>${n}</b> question${n>1?'s':''} <i></i> ${dur(lim)} <i></i> note sur 10</div>
        <button type="button" class="btn btn-p kx-start" data-ke="go"${n?'':' disabled'}><span class="ms">play_arrow</span>Commencer l’examen</button>
        <p class="kx-small">Comme le jour de l’examen : pas de correction pendant l’épreuve, une question passée ne coûte rien, et tout est corrigé à la fin.</p>
      </aside></div>`
    :`<div class="ah-empty"><span class="ms">history_edu</span><b>Aucune question pour l’instant</b><small>Importe un PDF d’examen : les questions et les bonnes réponses sont reconnues toutes seules.</small><button class="btn btn-p" onclick="annaleImportOpen()">Importer une annale</button></div>`}
    ${H.length?`<div class="fcx-sec" style="margin-top:26px"><h2>Mes notes</h2><span>meilleure ${kc10(best)}/10</span><span class="fcx-flex"></span><button type="button" class="fcx-selb" data-ke="clr">Effacer</button></div>
      <div class="kx-notes">${H.slice(-8).reverse().map(h=>`<div><strong class="${h.note>=14?'g':h.note>=10?'m':'b'}">${kc10(h.note)}<small>/10</small></strong><span class="kx-c-t"><b translate="no">${esc(h.name)}</b><small>${new Date(h.at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${h.ok} bonne${h.ok>1?'s':''} sur ${h.n}${h.t?' · '+hm(h.t):''}</small></span></div>`).join('')}</div>`:''}`;
  if(window.kcOutRefresh)window.kcOutRefresh(EX.src).then(c=>{if(c&&$('kx-exam')&&document.body.dataset.screen==='annales')renderExam();});
  const tb=$('k143-ex');
  if(tb)window.kcThemes.box(tb,window.kcThemes.of(exAll(L)),EX.cx,(ids,n)=>{EX.cx=ids&&ids.length?ids:null;JS('kp_exam_cfg',EX);
    const p=exPool(L),k=n?exN(p.length):0,s=el.querySelector('.kx-sum'),g=el.querySelector('.kx-start');s.innerHTML=`<b>${k}</b> question${k>1?'s':''} <i></i> ${dur(exLim(k))} <i></i> note sur 10`;g.disabled=!k;});
}
function startExam(){
  const L=exSrc(),pool=exPool(L);if(!pool.length)return;
  const s=new Set(EX.src),P=L.filter(x=>s.has(x.f.id)).map(x=>Object.assign({},x,{q:exCx(x.q)})).filter(x=>x.q.some(q=>pool.includes(q))),n=exN(pool.length);
  /* répartition équitable entre les sujets choisis, puis mélange (une seule annale en entier : ordre du sujet) */
  let qs;
  if(EX.o!=='mix'&&n===pool.length)qs=pool.slice();
  else{const B=P.map(x=>shuf(x.q));qs=[];let i=0;while(qs.length<n&&B.some(b=>b.length)){const b=B[i++%B.length];if(b.length)qs.push(b.pop());}qs=shuf(qs);}
  if(EX.o!=='mix'&&window.kcOrder)qs=window.kcOrder(qs);   /* v147 : thème après thème, comme le PDF */
  const name=P.map(x=>x.f.name).slice(0,2).join(' + ')+(P.length>2?' + '+(P.length-2):'');
  JS('kp_exam_cfg',EX);
  const go=()=>{launchS(qs,name,false,false,false,false,true);const S=G('session',null);if(S){S.exam={limit:exLim(qs.length),name};S.pen=+EX.p;JS('kp_exam_cur',{k:qs.map(q=>q.id).join().slice(0,400),limit:S.exam.limit,pen:S.pen,name});if(typeof renderQ==='function')renderQ();}};
  go();
}
const EA={
  src(v){EX.cx=null;EX.src=EX.src.includes(v)?EX.src.filter(x=>x!==v):EX.src.concat(v);},
  alla(){EX.cx=null;const A=exSrc().filter(x=>x.an).map(x=>x.f.id),all=A.every(x=>EX.src.includes(x));EX.src=EX.src.filter(x=>!A.includes(x)).concat(all?[]:A);if(all&&!EX.src.length)EX.src=['-'];},
  n(v){EX.n=+v;},o(v){EX.o=v;},d(v){EX.d=v;},p(v){EX.p=+v;},showm(){SHOWM=true;},
  go(){startExam();return false;},
  clr(){kcConfirm('Effacer toutes tes notes d’examen blanc ?',{ok:'Effacer',danger:true}).then(y=>{if(y){JS('kcu_exams',[]);renderExam();}});return false;}
};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#kx-exam [data-ke]');if(!b)return;if(EA[b.dataset.ke](b.dataset.v)===false)return;JS('kp_exam_cfg',EX);const y=window.scrollY;renderExam();window.scrollTo(0,y);});
window.renderAnnales=renderExam;
window.kcExamFor=fid=>{EX.src=[fid];EX.cx=null;JS('kp_exam_cfg',EX);showScreen('annales');window.scrollTo(0,0);};   /* v141 : examen blanc sur UNE annale */
/* compte à rebours */
setInterval(()=>{
  const S=G('session',null);let c=$('kx-cd');
  if(!S||!S.isAnnales||!S.exam||!S.exam.limit||scr()!=='quiz'){if(c)c.remove();return;}
  if(!G('timerInterval',null))return;
  const left=S.exam.limit-Math.floor((Date.now()-G('sessionStart',Date.now()))/1000);
  if(!c){const t=$('quiz-timer');if(!t)return;c=document.createElement('span');c.id='kx-cd';c.title='Temps restant';(t.closest('.kq-chip')||t).after(c);}
  c.innerHTML='<span class="ms">hourglass_bottom</span>'+hm(left);c.classList.toggle('low',left<=Math.min(300,S.exam.limit*.15));
  if(left===60)notif('Plus qu’une minute','err');
  if(left<=0){c.remove();S._lim=S.exam.limit;S.exam.limit=0;notif('Temps écoulé : l’examen est terminé','err');
    while(S.answers.length<S.qs.length)S.answers.push({q:S.qs[S.answers.length],chosenIdx:-1,correct:false,skipped:true,timeSpent:0});
    document.querySelectorAll('.mdbg.open').forEach(m=>{if(typeof closeModal==='function')closeModal(m.id);});endSession();}
},1000);
function wrap(name,after,before){const o=window[name];if(typeof o!=='function')return;const f=function(){let b;try{if(before)b=before.apply(this,arguments);}catch(e){console.warn('[v101]',name,e);}const r=o.apply(this,arguments);try{if(after)after(b,arguments);}catch(e){console.warn('[v101]',name,e);}return r;};Object.keys(o).forEach(k=>{f[k]=o[k];});window[name]=f;}
wrap('resumeSession',()=>{const S=G('session',null),x=J('kp_exam_cur',null);if(S&&S.isAnnales&&!S.exam&&x&&S.qs.map(q=>q.id).join().slice(0,400)===x.k){S.exam={limit:x.limit,name:x.name};S.pen=x.pen;if(typeof renderQ==='function')renderQ();}});
/* « Recommencer » garde la durée et le barème de l'examen */
wrap('restartS',o=>{const S=G('session',null);if(o&&S&&S!==o&&o.exam){S.exam=Object.assign({},o.exam,{limit:o._lim||o.exam.limit});S._lim=o._lim;S.pen=o.pen;if(typeof renderQ==='function')renderQ();}},()=>G('session',null));
wrap('showResults',(_,a)=>{
  const S=G('session',null);if(!S||!S.isAnnales)return;
  const pen=S.pen==null?.33:S.pen,k=S.career?2:1000,w=(S.answers||[]).filter(x=>!x.correct&&!x.skipped).length,n=S.qs.length;if(n<5||!S.answers.some(x=>!x.skipped))return;
  const note=Math.max(0,Math.round((S.correct-w*pen)/n*20*k)/k),H=J('kcu_exams',[]);
  H.push({at:Date.now(),name:(S.exam&&S.exam.name)||S.mode||'Annale',n,ok:S.correct,note,t:a[0]||0});JS('kcu_exams',H.slice(-40));
  try{localStorage.removeItem('kp_exam_cur');}catch(e){}
});

/* ═════════════ 3. Révision intelligente ═════════════ */
const WHY={miss:['Ratée la dernière fois','replay','t-rose'],due:['À revoir aujourd’hui','event_repeat','t-amber'],hard:['Point faible','whatshot','t-orange'],nw:['Jamais vue','fiber_new','t-violet'],back:['Elle revient','replay','t-rose']};
function smartPool(fids){
  const cs=G('courses',[])||[],dd=G('diffData',{})||{},now=Date.now(),okF=new Set(fids);
  const ok=new Set(cs.filter(c=>okF.has(c.folderId)&&!(c.subFolderId&&arch(c.subFolderId)&&!arch(c.folderId))).map(c=>c.id));
  const cErr={};const L=[];
  (G('questions',[])||[]).forEach(q=>{if(!ok.has(q.courseId)||boy(q.id))return;const d=dd[q.id],x=cErr[q.courseId]||(cErr[q.courseId]={a:0,e:0});if(d){x.a+=d.attempts||0;x.e+=d.errors||0;}L.push(q);});
  return L.map(q=>{
    const d=dd[q.id],c=cErr[q.courseId],cw=c.a?c.e/c.a:.3;
    if(!d||!d.attempts)return {q,w:'nw',s:.3+cw*.5+Math.random()*.15};
    const er=(d.errors||0)/d.attempts,nr=d.nextReview?Date.parse(d.nextReview):0,late=nr?(now-nr)/864e5:30;
    if(d.lastCorrect===false)return {q,w:'miss',s:1.2+er*.6+Math.random()*.1};
    if(late>=0)return {q,w:er>=.4?'hard':'due',s:.6+er*.7+Math.min(late,30)/60+Math.random()*.1};
    if(er>=.5)return {q,w:'hard',s:.45+er*.3};
    return {q,w:'ok',s:er*.2+late/400};
  }).sort((a,b)=>b.s-a.s);
}
function smartPick(L,n){
  const old=L.filter(x=>x.w!=='nw'&&x.w!=='ok'),nw=L.filter(x=>x.w==='nw'),rest=L.filter(x=>x.w==='ok');
  const maxNew=old.length>=n?Math.round(n*.3):n;
  let P=old.slice(0,n-Math.min(nw.length,Math.min(maxNew,Math.max(0,n-old.length)||Math.round(n*.2))));
  P=P.concat(nw.slice(0,n-P.length));P=P.concat(old.slice(0).filter(x=>!P.includes(x)).slice(0,n-P.length));P=P.concat(rest.slice(0,n-P.length));
  /* on alterne les cours : jamais dix questions du même thème à la suite */
  const by={};shuf(P).forEach(x=>(by[x.q.courseId]=by[x.q.courseId]||[]).push(x));
  const G2=Object.values(by).sort((a,b)=>b.length-a.length),out=[];let last=null;
  while(out.length<P.length){G2.sort((a,b)=>b.length-a.length);const g=G2.find(x=>x.length&&x!==last)||G2.find(x=>x.length);out.push(g.pop());last=g;}
  return out;
}
const cnt=P=>{const o={};P.forEach(x=>{o[x.w]=(o[x.w]||0)+1;});return o;};
window.kcSmart=function(preF){
  const cs=G('courses',[])||[],has=new Set((G('questions',[])||[]).map(q=>q.courseId));
  let F=(G('folders',[])||[]).filter(f=>cs.some(c=>c.folderId===f.id&&has.has(c.id)));
  if(F.some(f=>!arch(f.id)))F=F.filter(f=>!arch(f.id));
  if(!F.length){notif('Ajoute d’abord des QCM dans un cours','err');return;}
  let sel=preF?[preF]:J('kp_smart_f',[]).filter(id=>F.some(f=>f.id===id));if(!sel.length)sel=F.filter(f=>!isAn(f)).map(f=>f.id);if(!sel.length)sel=F.map(f=>f.id);
  let n=+LS('kp_smart_n','20')||20,P=[],L=[],CR=null;   /* CR : quels cours ont un PDF (note du 27 déc. : choisir avec ou sans le cours) */
  const S2=window.kcCourseSide,crs=()=>S2?S2.get():'no',idsP=()=>[...new Set(P.map(x=>x.q.courseId))];
  const crsT=()=>{if(crs()==='no')return 'Seulement les questions.';if(!CR)return 'Le PDF s’ouvre à côté des questions.';const I=idsP(),k=I.filter(id=>CR.has(id)).length;
    return !k?'Aucun PDF n’est encore ajouté à ces cours : ajoute-le depuis la page du cours.':k<I.length?`Le PDF s’ouvre à côté. ${pl(I.length-k,'cours','cours')} sur ${I.length} n’${I.length-k>1?'ont':'a'} pas encore de PDF.`:'Le PDF s’ouvre à côté des questions.';};
  const look=async bg=>{if(!S2)return;const ok=new Set();for(const id of idsP())if(await S2.has(id))ok.add(id);CR=ok;const t=bg.querySelector('.k217-crt');if(t)t.textContent=crsT();};
  const draw=(bg,again)=>{
    if(again)L=smartPool(sel);
    P=smartPick(L,Math.min(n,L.length));const c=cnt(P),miss=(c.miss||0)+(c.hard||0);
    bg.querySelector('.kx-sm').innerHTML=`
      <div class="kx-lab">Matières<div class="kx-chips kx-wr">${F.map(f=>`<button type="button" class="${sel.includes(f.id)?'on':''}" data-f="${f.id}" aria-pressed="${sel.includes(f.id)}"><i style="background:${esc(f.color||'var(--kc-primary)')}"></i><span translate="no">${esc(f.name)}</span></button>`).join('')}</div></div>
      <div class="kx-lab">Combien de questions ?<div class="kx-seg">${[10,20,30,50].map(x=>`<button type="button" class="${x===n?'on':''}" data-n="${x}">${x}</button>`).join('')}</div></div>
      <div class="kx-mix">${[['miss','Points faibles',miss,'replay'],['due','À revoir',c.due||0,'event_repeat'],['nw','Jamais vues',c.nw||0,'fiber_new'],['ok','Acquises',c.ok||0,'check_circle']].filter(x=>x[2]||x[0]!=='ok').map(x=>`<div class="${x[0]}"><span class="ms">${x[3]}</span><b>${x[2]}</b><small>${x[1]}</small></div>`).join('')}</div>
      <div class="kx-lab">Le cours à côté ?<div class="kx-seg k217-crs">${[['no','Sans'],['tm','Pages de ces '+(window.kcMot?kcMot().p:'cours')],['all','Tout le cours']].map(x=>`<button type="button" class="${x[0]===crs()?'on':''}" data-crs2="${x[0]}" aria-pressed="${x[0]===crs()}">${x[1]}</button>`).join('')}</div><small class="k217-crt" aria-live="polite">${crsT()}</small></div>
      <p class="kx-small">Une question ratée revient un peu plus loin, jusqu’à ce que tu la saches.</p>`;
    const g=bg.querySelector('[data-ok]');if(g)g.disabled=!P.length;look(bg);};
  kcDlg({title:'Révision intelligente',icon:'psychology',sub:'Les questions les plus utiles pour toi, maintenant',body:'<div class="kx-sm"></div>',
    foot:'<button class="btn btn-g" data-ia><span class="ms">forum</span>Avec une IA</button><button class="btn btn-p" data-ok><span class="ms">play_arrow</span>Commencer</button>',
    onOpen(bg){bg.classList.add('kx-dlg');draw(bg,true);bg.addEventListener('click',e=>{
      const f=e.target.closest('[data-f]'),k=e.target.closest('[data-n]');
      if(f){const id=f.dataset.f;sel=sel.includes(id)?sel.filter(x=>x!==id):sel.concat(id);if(!sel.length)sel=[id];JS('kp_smart_f',sel.length===F.length?[]:sel);draw(bg,true);}
      else if(k){n=+k.dataset.n;SS('kp_smart_n',n);draw(bg);}
      else if(e.target.closest('[data-crs2]')){S2&&S2.set(e.target.closest('[data-crs2]').dataset.crs2);bg.querySelectorAll('[data-crs2]').forEach(b=>{const o=b.dataset.crs2===crs();b.classList.toggle('on',o);b.setAttribute('aria-pressed',o);});bg.querySelector('.k217-crt').textContent=crsT();}
      else if(e.target.closest('[data-ia]'))smartIA(P);});},
    onOk(){if(!P.length)return false;const why={};P.forEach(x=>{why[x.q.id]=x.w;});if(S2)S2.want(idsP());
      launchS(P.map(x=>x.q),'Révision intelligente',false,false,false,false,false);const S=G('session',null);if(S){S.smart={why,rep:{}};if(typeof renderQ==='function')renderQ();}}});
};
function smartIA(P){
  if(!P.length)return;
  const cs=G('courses',[])||[],LT='ABCDEFGH',X=P.slice(0,25);
  const t=`Tu es mon professeur particulier. Je prépare un examen et voici ${X.length} questions que je dois travailler (mes points faibles et mes révisions du jour), avec la bonne réponse.

Interroge-moi dans la langue des questions, UNE question à la fois :
1. Reformule la question pour que je ne reconnaisse pas la phrase par cœur, puis attends ma réponse.
2. Dis-moi si c'est juste. Si je me trompe, explique simplement pourquoi ma réponse est fausse et pourquoi la bonne est vraie, avec un moyen de m'en souvenir.
3. Passe à la suivante. Repose-moi plus tard les questions que j'ai ratées.
4. Quand tout est su, fais-moi le bilan : ce que je maîtrise, ce qui reste fragile, et quoi relire dans mon cours.
N'invente rien qui contredise les réponses données. Commence tout de suite par la première question, sans introduction.

QUESTIONS
${X.map((x,i)=>{const c=cs.find(y=>y.id===x.q.courseId);return `${i+1}. ${c?'['+c.name+'] ':''}${x.q.question}\n${(x.q.answers||[]).map((a,k)=>LT[k]+') '+a).join('\n')}\nBonne réponse : ${LT[x.q.correct]||'?'}${x.q.expl?'\nExplication : '+String(x.q.expl).slice(0,300):''}`;}).join('\n\n')}`;
  const cp=()=>{try{navigator.clipboard.writeText(t).then(()=>notif('Consigne copiée : colle-la dans l’IA'),()=>notif('Copie impossible : sélectionne le texte','err'));}catch(e){}};
  setTimeout(()=>kcDlg({title:'Se faire interroger par une IA',icon:'forum',sub:`${X.length} questions choisies pour toi`,
    body:`<ol class="kx-steps"><li>Clique sur une IA : la consigne est copiée et le site s’ouvre.</li><li>Colle (⌘V ou Ctrl+V) et envoie.</li><li>Réponds : elle te corrige et t’explique.</li></ol><div class="kx-ias">${[['Gemini','https://gemini.google.com/app'],['ChatGPT','https://chatgpt.com/'],['Claude','https://claude.ai/new']].map(x=>`<a class="btn btn-g" href="${x[1]}" target="_blank" rel="noopener" data-cp>${x[0]}<span class="ms">open_in_new</span></a>`).join('')}</div><textarea class="kx-pr" readonly rows="6" translate="no">${esc(t)}</textarea>`,
    foot:'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-cp><span class="ms">content_copy</span>Copier la consigne</button>',
    onOpen(bg){bg.querySelectorAll('[data-cp]').forEach(b=>b.addEventListener('click',cp));}}),10);
}
const sm=function(){window.kcSmart();};sm._ua=true;
window.startSmartReview=sm;
wrap('selAns',()=>{
  const S=G('session',null);if(!S||!S.smart||!S.answers.length)return;
  const i=S.cur,a=S.answers[i];if(!a||a.correct)return;
  const id=a.q.id,k=S.smart.rep[id]||0;if(k>=2)return;S.smart.rep[id]=k+1;
  const at=Math.min(S.qs.length,i+4+Math.floor(Math.random()*3));S.qs.splice(at,0,a.q);
  const l=$('kq-next-lbl'),b=$('qnbtn');if(l)l.textContent='Suivante';if(b)b.textContent='Suivante →';
  const v=document.querySelector('#kq-verdict .kq-verdict');if(v&&!v.querySelector('.kx-back'))v.insertAdjacentHTML('beforeend','<span class="kx-back"><span class="ms">replay</span>Elle reviendra tout à l’heure</span>');
});
function whyBadge(){
  const S=G('session',null),b=$('qbadges');if(!S||!S.smart||!b||scr()!=='quiz')return;
  const q=S.qs[S.cur];if(!q)return;const seen=S.qs.slice(0,S.cur).includes(q),w=WHY[seen?'back':S.smart.why[q.id]];
  if(w&&!(!seen&&S.smart.why[q.id]==='nw'&&/Nouvelle/.test(b.textContent))&&!b.querySelector('.kx-why'))b.insertAdjacentHTML('beforeend',`<span class="kq-badge tone ${w[2]} kx-why"><span class="ms">${w[1]}</span>${w[0]}</span>`);
}
wrap('renderQ',whyBadge);wrap('selAns',whyBadge);

/* ═════════════ Lecteur de PDF : les onglets à gauche (Lire, Modifier, Surligner, Organiser, Insérer) ═════════════ */
const RT=[['read','menu_book','Lire'],['ct','edit_square','Modifier'],['hl','ink_highlighter','Surligner'],'-',['org','view_module','Organiser'],['ins','note_add','Insérer']];
window.kcRail=function(v){
  const b=v&&v.querySelector('.ca-body');if(!b||b.querySelector('.kx-rail'))return;
  const r=document.createElement('nav');r.className='kx-rail';r.setAttribute('aria-label','Outils du PDF');
  r.innerHTML=RT.map(t=>t==='-'?'<hr>':`<button type="button" data-kr="${t[0]}"><span class="ms">${t[1]}</span>${t[2]}</button>`).join('');
  b.prepend(r);
  r.addEventListener('click',async e=>{const x=e.target.closest('[data-kr]');if(!x)return;e.stopPropagation();
    const K=window._k91,V=K&&K.VV(),k=x.dataset.kr,win=document.querySelector('.kpd-in');if(!V)return;
    if(win){if(k==='org')return;if(k==='ins'){win.querySelector('[data-k="ins"]').click();return;}if(!(await win._try()))return;}
    if(k==='org'){K.edMode(null);window.kcPdfPages(V.P.id,{after:K.curP('course')});}
    else if(k==='ins')window.kcPdfInsert(x,V.P.id,K.curP('course'));
    else{const t=k==='read'?null:k==='ct'&&!K.ED.on?K.ED.last||'ct':k;K.edMode(t);   /* v162 : « Modifier » reprend le dernier outil */
      if(t==='ct')K.htoast('Clique sur un texte ou une photo pour le changer. « Lire » quand tu as fini : plus rien ne bouge.',4200);}
  });
  window.kcRailUi();
};
window.kcRailUi=function(){
  const r=document.querySelector('.kx-rail');if(!r)return;const E=window._k91&&window._k91.ED,org=!!document.querySelector('.kpd-in'),k=org?'org':!E||!E.on?'read':E.tool==='hl'?'hl':'ct';
  r.querySelectorAll('[data-kr]').forEach(b=>{const on=b.dataset.kr===k;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
};

/* ═════════════ Branchements ═════════════ */
wrap('showScreen',(_,a)=>{if(a[0]==='qcm-hub')renderQcm();});
wrap('closeModal',()=>{if(scr()==='qcm-hub')setTimeout(()=>{if(scr()==='qcm-hub')renderQcm();},60);});
if(scr()==='qcm-hub')renderQcm();
if(scr()==='annales')renderExam();
/* v198 : réponse d'IA avec plusieurs thèmes collée dans « Importer des QCM » → proposer de ranger chaque thème dans son cours (kc-lot.js) */
const themesIn=t=>{const S=new Set();String(t||'').split('\n').forEach(l=>{const m=l.match(/^\s*(?:[>*_\s]*={2,}\s*(DOC)\s*(\d{1,3})\b|[#=*\s]*[#=*]\s*(TEMA|TH[EÈ]ME|CHAPITRE|CAP[IÍ]TULO|UNIDAD)\s*(\d{1,3})\b)/i);if(m)S.add(l.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim());});return S.size;};
wrap('previewParse',()=>{const o=document.getElementById('iprev'),a=document.getElementById('import-txt');if(!o||!a)return;const n=themesIn(a.value);if(n<2)return;
  o.insertAdjacentHTML('afterbegin',`<button type="button" class="imp3-hint k101-th"><span class="ms">account_tree</span><span><b>${n} thèmes dans ce texte</b>Ranger chaque thème dans son cours</span><span class="ms">chevron_right</span></button>`);
  o.firstChild.onclick=()=>{const t=a.value,c=typeof courses!=='undefined'&&courses.find(x=>x.id===curC);a.value='';if(typeof closeModal==='function')closeModal('modal-import');window.kcLotOpen({text:t,dest:c?(c.subFolderId?'s:'+c.subFolderId:'f:'+c.folderId):''});};});
})();
