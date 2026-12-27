/* =========================================================
   kc-choix-themes.js — retours du 13 décembre 2026
   1. Choisir ses thèmes : kcThemes.box(hôte, thèmes, sélection, fn) = « Tous / 5 / 10 / autre nombre / au hasard » + liste à cocher.
      Dans la fenêtre « Réviser » (#k143-th, dès que les questions viennent de 2 thèmes ou plus) et dans l'examen blanc (EX.cx, kc-page-qcm.js).
   2. kcAnnEditQs(annale) : modifier le texte des questions d'une annale, thème par thème (kcEditCourseQCM, kc-qcm-texte.js).
   Les dossiers et le menu des annales sont dans cobalt-plus.js ; ce qui compte dans l'objectif dans data.js (dailyKinds, kcGoalKinds).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id),D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}};
const JS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const pl=(n,w)=>n+' '+w+(n>1?'s':'');

/* thèmes (= cours) présents dans une liste de questions, dans l'ordre des cours */
function themesOf(qs){
  const by=new Map();(qs||[]).forEach(q=>{const a=by.get(q.courseId);if(a)a.push(q);else by.set(q.courseId,[q]);});
  const fs=G('folders',[])||[],L=[];
  (G('courses',[])||[]).forEach(c=>{const a=by.get(c.id);if(!a)return;let ok=0,nw=0;a.forEach(q=>{const d=getDiff(q.id);if(d==='new')nw++;else if(d!=='hard')ok++;});
    L.push({id:c.id,name:c.name,fid:c.folderId,src:(fs.find(f=>f.id===c.folderId)||{}).name||'',n:a.length,nw,ok,p:Math.round(ok/a.length*100)});});
  return L;
}
/* « 5 thèmes » : d'abord ceux qui ne sont pas finis (il reste des questions jamais faites), dans l'ordre ; puis les moins bien sus */
function next(L,n){return L.filter(t=>t.nw).concat(L.filter(t=>!t.nw).sort((a,b)=>a.p-b.p)).slice(0,n).map(t=>t.id);}
const draw=(L,n)=>{const a=L.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n).map(t=>t.id);};

function box(host,L,sel,fn,o){
  o=o||{};let S=new Set(sel&&sel.length?sel.filter(id=>L.some(t=>t.id===id)):L.map(t=>t.id)),open=S.size<L.length||!!o.open,f='',why='',last=0;
  if(!S.size)S=new Set(L.map(t=>t.id));
  const many=new Set(L.map(t=>t.fid)).size>1,N=[5,10].filter(n=>n<L.length),mem=(o.mem||[]).filter(id=>L.some(t=>t.id===id));
  const ids=()=>L.filter(t=>S.has(t.id)).map(t=>t.id);
  const flat=!!o.flat,SP=flat&&!many&&window.kcSplitNames?window.kcSplitNames(L.map(t=>t.name)):null,gr=t=>{const x=SP&&SP[L.indexOf(t)];return x?x.g:'';},nm=t=>{const x=SP&&SP[L.indexOf(t)];return x?x.n:t.name;};
  const grow=g=>{const T=L.filter(t=>gr(t)===g),k=T.filter(t=>S.has(t.id)).length;return `<label class="k146-g"><input type="checkbox" data-g="${esc(g)}"${k===T.length?' checked':''}${k&&k<T.length?' data-half':''}><span translate="no">${esc(g)}</span><small>${k===T.length?pl(k,'thème'):k+' sur '+T.length}</small></label>`;};
  const half=()=>host.querySelectorAll('[data-half]').forEach(i=>{i.indeterminate=true;});
  const rows=()=>{let g=null;if(flat&&!many)return L.filter(t=>!f||fold(t.name).includes(fold(f))).map(t=>{const x=gr(t),h=x&&x!==g?grow(x):'';g=x;
    return h+`<label class="k143-t${S.has(t.id)?' on':''}"><input type="checkbox" data-t="${esc(t.id)}"${S.has(t.id)?' checked':''}><span class="k143-tn" translate="no" title="${esc(t.name)}">${esc(nm(t))}</span><em class="${t.p>=70?'hi':t.p>=40?'mi':'lo'}" title="${t.p} % acquis">${t.nw===t.n?'':t.p+' %'}</em><small title="${pl(t.n,'question')}">${t.n}</small></label>`;}).join('')||'<p class="k143-no">Aucun thème avec ce mot.</p>';return L.filter(t=>!f||fold(t.name).includes(fold(f))).map(t=>{const h=many&&t.fid!==g?`<div class="k143-tg" translate="no">${esc(t.src)}</div>`:'';g=t.fid;
    return h+`<label class="k143-t${S.has(t.id)?' on':''}"><input type="checkbox" data-t="${esc(t.id)}"${S.has(t.id)?' checked':''}><span class="k143-tn" translate="no" title="${esc(t.name)}">${esc(t.name)}</span><small>${pl(t.n,'question')}</small><em class="${t.nw===t.n?'':t.p>=70?'hi':t.p>=40?'mi':'lo'}" title="${t.nw===t.n?'Jamais fait':t.p+' % acquis'}">${t.nw===t.n?'nouveau':t.p+' %'}</em></label>`;}).join('')||'<p class="k143-no">Aucun thème avec ce mot.</p>';};
  const paint=()=>{
    const all=S.size===L.length,k=S.size;if(flat)open=true;
    host.classList.toggle('k143-flat',flat);
    host.innerHTML=`<div class="k143-h"><span class="mb3-sec">Quels thèmes ?</span><span class="k143-c">${all?`les ${L.length} thèmes`:`<b>${k}</b> thème${k>1?'s':''} sur ${L.length}`}</span></div>
      <div class="k143-q"><button type="button" class="k143-k${all?' on':''}" data-n="0">Tous</button>${N.map(n=>`<button type="button" class="k143-k${!all&&k===n?' on':''}" data-n="${n}">${n} thèmes</button>`).join('')}
        <label class="k143-k k143-in${!all&&k&&!N.includes(k)?' on':''}" title="Un autre nombre de thèmes"><input type="number" min="1" max="${L.length}" placeholder="…" value="${!all&&!N.includes(k)?k:''}" data-no-step aria-label="Nombre de thèmes"> thèmes</label>
        ${mem.length&&mem.length<L.length?`<button type="button" class="k143-k" data-m="mem" title="Reprendre les thèmes cochés la dernière fois"><span class="ms">history</span>Comme la dernière fois (${mem.length})</button>`:''}
        ${flat?'':`<button type="button" class="k143-k k143-op" data-m="open" aria-expanded="${open}"><span class="ms">${open?'expand_less':'checklist'}</span>${open?'Cacher la liste':'Choisir dans la liste'}</button>`}</div>
      ${why?`<p class="k143-w"><span>${why}</span><button type="button" data-m="rnd"><span class="ms">shuffle</span>Tirer au hasard</button></p>`:''}
      ${open?`<div class="k143-l"><div class="k143-lt">${L.length>8?`<input type="search" placeholder="Chercher un thème" value="${esc(f)}" aria-label="Chercher un thème">`:'<span></span>'}<button type="button" data-m="tog">${all?'Tout décocher':'Tout cocher'}</button></div><div class="k143-r">${rows()}</div></div>`:''}`;half();
  };
  const out=()=>fn(S.size===L.length?null:ids(),S.size);
  const pick=n=>{n=Math.max(1,Math.min(L.length,n|0));last=n;if(n===L.length){S=new Set(L.map(t=>t.id));why='';}else{S=new Set(next(L,n));why=L.some(t=>t.nw)?'En premier : ceux que tu n’as pas encore finis, dans l’ordre.':'En premier : ceux que tu sais le moins bien.';open=true;}paint();out();};
  host.onclick=e=>{const n=e.target.closest('[data-n]'),m=e.target.closest('[data-m]');
    if(n){e.preventDefault();if(n.dataset.n==='0'){S=new Set(L.map(t=>t.id));why='';open=!!o.open;paint();out();}else pick(+n.dataset.n);return;}
    if(!m)return;e.preventDefault();const a=m.dataset.m;
    if(a==='open'){open=!open;paint();return;}
    if(a==='rnd'){S=new Set(draw(L,last||S.size));why='Tirés au hasard.';}
    else if(a==='mem'){S=new Set(mem);why='';open=true;}
    else if(a==='tog'){const al=S.size===L.length;S=al?new Set():new Set(L.map(t=>t.id));why='';}
    const y=host.querySelector('.k143-r'),sc=y?y.scrollTop:0;paint();const z=host.querySelector('.k143-r');if(z)z.scrollTop=sc;out();};
  host.onchange=e=>{const t=e.target;
    if(t.dataset.g!=null){L.forEach(x=>{if(gr(x)===t.dataset.g)t.checked?S.add(x.id):S.delete(x.id);});why='';const y=host.querySelector('.k143-r').scrollTop;paint();host.querySelector('.k143-r').scrollTop=y;out();}
    else if(t.dataset.t){t.checked?S.add(t.dataset.t):S.delete(t.dataset.t);why='';const y=host.querySelector('.k143-r').scrollTop;paint();host.querySelector('.k143-r').scrollTop=y;out();}
    else if(t.type==='number'&&t.value)pick(+t.value);};
  host.oninput=e=>{if(e.target.type==='search'){f=e.target.value;host.querySelector('.k143-r').innerHTML=rows();half();}};
  host.onkeydown=e=>{if(e.key==='Enter'&&e.target.type==='number'){e.preventDefault();e.stopPropagation();e.target.blur();}};
  paint();
}
window.kcThemes={of:themesOf,box};

/* ═════════ 1. Fenêtre « Réviser » ═════════ */
let RAW=null,ALL=null,TOPIC='',KEY='',SEL=null,mine=false;
/* v146 : RAW = toutes les questions, ALL = sans celles hors cours (si l'utilisateur le veut et s'il en reste) */
const inC=qs=>{if(!window.kcSkipOut)return qs;const r=(qs||[]).filter(q=>!window.kcSkipOut(q));return r.length?r:qs;};
window.kcRawQs=()=>RAW||[];
window.kcThemesAgain=function(raw){const k=SEL,t=TOPIC;window._blockQs=raw||RAW;window._blockTopic=t;KEEP=k;try{window._initBlocksModal(window._blockQs.length);}finally{KEEP=null;}};
let KEEP=null;
const _init=window._initBlocksModal;
if(typeof _init==='function'){
  window._initBlocksModal=function(n){
    if(!mine){RAW=window._blockQs;ALL=inC(RAW);window._blockQs=ALL;n=ALL?ALL.length:n;arguments[0]=n;TOPIC=window._blockTopic||'';SEL=null;KEY='';try{themes();}catch(e){console.warn('v143',e);}}
    return _init.call(this,window._blockQs?window._blockQs.length:n);
  };
  Object.keys(_init).forEach(k=>{window._initBlocksModal[k]=_init[k];});
}
function themes(){
  const row=D.querySelector('#modal-blocks .mb3 .mb3-sec'),md=D.querySelector('#modal-blocks .mb3');if(!md)return;
  let h=$('k143-th');if(!h){h=D.createElement('div');h.id='k143-th';h.className='k143-th';const at=$('mb4-l');if(at)at.prepend(h);else md.insertBefore(h,row);}
  const L=themesOf(ALL);h.hidden=L.length<2;if(h.hidden){h.innerHTML='';return;}
  const F=[...new Set(L.map(t=>t.fid))];KEY=F.length===1?F[0]:'*';
  const ap=(ids,n)=>{
    SEL=ids;const s=ids&&new Set(ids);window._blockQs=s?ALL.filter(q=>s.has(q.courseId)):ALL;
    window._blockTopic=ids&&n?TOPIC+' · '+(n===1?(L.find(t=>t.id===ids[0])||{}).name:n+' thèmes'):TOPIC;
    mine=true;try{window._initBlocksModal(window._blockQs.length);}finally{mine=false;}
    const b=D.querySelector('#modal-blocks .mb2-cta');if(b)b.disabled=!n;D.querySelectorAll('#modal-blocks .mb2-bloc').forEach(x=>x.disabled=!n);
  };
  const kp=KEEP&&KEEP.filter(id=>L.some(t=>t.id===id));
  box(h,L,kp&&kp.length?kp:null,ap,{flat:1,mem:(J('kp_thsel',{})||{})[KEY]||[]});
  const b=D.querySelector('#modal-blocks .mb2-cta');if(b)b.disabled=false;D.querySelectorAll('#modal-blocks .mb2-bloc').forEach(x=>x.disabled=false);
  if(kp&&kp.length&&kp.length<L.length)ap(kp,kp.length);
}
/* on retient le choix au moment de lancer */
['launchAllQuestions','launchWithBlocks'].forEach(k=>{const o=window[k];if(typeof o!=='function')return;window[k]=function(){if(SEL&&SEL.length&&KEY){const m=J('kp_thsel',{})||{};m[KEY]=SEL;JS('kp_thsel',m);}return o.apply(this,arguments);};});

/* ═════════ 2. Modifier les questions d'une annale ═════════ */
window.kcAnnEditQs=function(fid){
  const f=(G('folders',[])||[]).find(x=>x.id===fid);if(!f||typeof window.kcEditCourseQCM!=='function')return;
  const cs=(G('courses',[])||[]).filter(c=>c.folderId===fid),n={};(G('questions',[])||[]).forEach(q=>{n[q.courseId]=(n[q.courseId]||0)+1;});
  if(cs.length===1){window.kcEditCourseQCM(cs[0].id);return;}
  if(!cs.length){if(typeof showNotif==='function')showNotif('Cette annale n’a pas encore de questions','err');return;}
  let dlg=null;
  dlg=window.kcDlg({title:'Modifier les questions',sub:'« '+f.name+' » · choisis un thème',icon:'edit_note',foot:false,
    body:`<div class="k143-l k143-ed">${cs.length>8?'<div class="k143-lt"><input type="search" placeholder="Chercher un thème" aria-label="Chercher un thème"></div>':''}<div class="k143-r">${cs.map(c=>`<div class="k143-t" data-c="${esc(c.id)}"><button type="button" class="k143-go" title="Modifier le texte des questions"><span class="k143-tn" translate="no">${esc(c.name)}</span><small>${pl(n[c.id]||0,'question')}</small><span class="ms">edit_note</span></button><button type="button" class="k143-rn" title="Renommer ce thème" aria-label="Renommer ce thème"><span class="ms">edit</span></button></div>`).join('')}</div></div>`,
    onOpen(bg){
      bg.addEventListener('input',e=>{if(e.target.type!=='search')return;const q=fold(e.target.value);bg.querySelectorAll('.k143-t').forEach(r=>{r.hidden=!!q&&!fold(r.querySelector('.k143-tn').textContent).includes(q);});});
      bg.addEventListener('click',async e=>{const r=e.target.closest('[data-c]');if(!r)return;const c=cs.find(x=>x.id===r.dataset.c);
        if(e.target.closest('.k143-rn')){dlg.close();setTimeout(async()=>{const v=await kcPrompt('Nouveau nom du thème',c.name);if(v&&v.trim()){c.name=v.trim();saveAll();}window.kcAnnEditQs(fid);},200);return;}
        dlg.close();setTimeout(()=>window.kcEditCourseQCM(c.id),200);});}});
};

/* ═════════ 3. Annales presque pareilles (v144) ═════════
   kcAnnTwins(annales, reliées, qsOf) : compare les questions de toutes les cartes ; kcAnnTwinTag(id) = l'étiquette de la carte ; kcAnnCompare(id) = la fenêtre.
   « same » : 70 % des questions en commun ; « in » : petite annale déjà contenue (85 %) dans une plus grande. Paires acceptées : kp_ann_tw. */
const key=s=>String(s||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50);
let TW=new Map(),IT=new Map();
const pk=(a,b)=>[a.k,b.k].sort().join('~');
window.kcAnnTwins=function(all,LK,qsOf){
  TW=new Map();IT=new Map();
  all.forEach(f=>{const qs=qsOf(f.id),K=window.kcAnnCourse?window.kcAnnCourse(f):null;let seen=0;if(typeof getDiff==='function')qs.forEach(q=>{if(getDiff(q.id)!=='new')seen++;});
    IT.set(f.id,{id:f.id,k:f.caKey||f.id,name:f.name,n:qs.length,cours:K?K.name:'',seen,set:new Set(qs.map(q=>key(q.question)).filter(Boolean))});});
  LK.forEach(x=>IT.set('ca:'+x.id,{id:'ca:'+x.id,k:x.ak,lk:1,name:x.name,n:x.nq,cours:x.cours,seen:0,set:new Set((x.keys||[]).filter(Boolean))}));
  const L=[...IT.values()].filter(x=>x.set.size>=10),ok=new Set(J('kp_ann_tw',[])||[]);
  const add=(a,b,n,t)=>{const o=TW.get(a.id);if(!o||n>o.n)TW.set(a.id,{to:b.id,n,t});};
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){
    let a=L[i],b=L[j];if(ok.has(pk(a,b)))continue;if(a.set.size>b.set.size)[a,b]=[b,a];
    let n=0;a.set.forEach(k=>{if(b.set.has(k))n++;});
    if(n/b.set.size>=.7){add(a,b,n,'same');add(b,a,n,'same');}
    else if(n/a.set.size>=.85)add(a,b,n,'in');
  }
};
window.kcAnnTwinTag=function(id){
  const t=TW.get(id),a=IT.get(id),b=t&&IT.get(t.to);if(!b)return '';
  const nm=fold(a.name)===fold(b.name)?(b.cours&&b.cours!==a.cours?`celle reliée à <span translate="no">«\u00a0${esc(b.cours)}\u00a0»</span>`:`l’autre (${pl(b.n,'question')})`):`<span translate="no">«\u00a0${esc(b.name)}\u00a0»</span>`;
  return `<button type="button" class="k144-tw" data-k144="${esc(id)}" title="${(t.t==='same'?'Presque pareille que ':'Déjà dans ')+nm.replace(/<[^>]*>/g,'')} : comparer"><span class="ms">content_copy</span><span>${t.t==='same'?'Presque pareille':'Déjà dans une autre'}</span></button>`;
};
window.kcAnnCompare=function(id){
  const t=TW.get(id),a=IT.get(id),b=t&&IT.get(t.to);if(!b)return;
  const A=[a,b].sort((x,y)=>(y.seen-x.seen)||(x.lk||0)-(y.lk||0)||y.n-x.n);   /* d'abord celle qui a déjà des réponses */
  const card=x=>`<div class="k144-c"><b translate="no">${esc(x.name)}</b><small>${pl(x.n,'question')}${x.seen?` · ${x.seen} déjà faite${x.seen>1?'s':''}`:' · pas encore commencée'}</small>
    <div class="k144-crs"><span class="ms">${x.cours?'menu_book':'link_off'}</span><span${x.cours?' translate="no"':''}>${x.cours?esc(x.cours):'Aucun cours relié'}</span></div>
    <button type="button" class="btn btn-sm btn-p" data-keep="${esc(x.id)}">Garder celle-ci</button></div>`;
  const dlg=window.kcDlg({icon:'content_copy',title:t.t==='same'?'Deux annales presque pareilles':'Une annale contenue dans l’autre',sub:`${pl(t.n,'question')} en commun`,
    body:`<div class="k144-g">${A.map(card).join('')}</div><p class="k144-p">Le cours et les PDF ne sont jamais supprimés : ils restent dans « Cours reliés ».</p>`,
    foot:'<button class="btn btn-g" data-both>Garder les deux</button>',
    onOpen(bg){bg.addEventListener('click',e=>{
      if(e.target.closest('[data-both]')){const l=J('kp_ann_tw',[])||[];l.push(pk(a,b));JS('kp_ann_tw',l.slice(-200));dlg.close();window.renderAnnalesHub();return;}
      const k=e.target.closest('[data-keep]');if(!k)return;const out=k.dataset.keep===a.id?b:a;dlg.close();
      setTimeout(()=>{if(out.lk)window.kcAnnHideAsk(out.id);else window._annaleDelete(out.id);},220);});}});
};
/* avant le clic de la carte (ouvrir) ; en mode « Sélectionner », la carte garde son clic */
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-k144]');if(!b||b.closest('.k125-hon'))return;e.preventDefault();e.stopPropagation();window.kcAnnCompare(b.dataset.k144);},true);
})();
