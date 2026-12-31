/* =========================================================
   kc-choix-themes.js — retours du 13 décembre 2026
   1. Choisir ses thèmes : kcThemes.box(hôte, thèmes, sélection, fn) = « Tous / 5 / 10 / autre nombre / au hasard » + liste à cocher.
      Dans la fenêtre « Réviser » (#k143-th, dès que les questions viennent de 2 thèmes ou plus) et dans l'examen blanc (EX.cx, kc-page-qcm.js).
   2. kcAnnEditQs(annale) : modifier le texte des questions d'une annale, thème par thème (kcEditCourseQCM, kc-qcm-texte.js).
   3. v224 : annale ajoutée d'un seul bloc → ses thèmes sont retrouvés (kcAnnSplit), sans perdre les réponses déjà données.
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
  (G('courses',[])||[]).forEach(c=>{const a=by.get(c.id);if(!a)return;let ok=0,nw=0;const lv={};a.forEach(q=>{const d=getDiff(q.id);lv[d]=(lv[d]||0)+1;if(d==='new')nw++;else if(d!=='hard')ok++;});
    L.push({id:c.id,name:c.name,fid:c.folderId,src:(fs.find(f=>f.id===c.folderId)||{}).name||'',n:a.length,nw,ok,lv,p:Math.round(ok/a.length*100)});});
  return L;
}
/* « 5 thèmes » : d'abord ceux qui ne sont pas finis (il reste des questions jamais faites), dans l'ordre ; puis les moins bien sus */
function next(L,n){return L.filter(t=>t.nw).concat(L.filter(t=>!t.nw).sort((a,b)=>a.p-b.p)).slice(0,n).map(t=>t.id);}
const draw=(L,n)=>{const a=L.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n).map(t=>t.id);};

function box(host,L0,sel,fn,o){
  let L=L0,LV=o&&o.lv||null;const cnt=t=>!LV?t.n:LV.reduce((a,k)=>a+(t.lv[k]||0),0),cut=()=>{L=LV?L0.filter(cnt):L0;if(!L.length)L=L0;};cut();   /* v232 : LV = niveaux choisis ; seuls les thèmes où il en reste sont montrés */
  o=o||{};let S=new Set(sel&&sel.length?sel.filter(id=>L0.some(t=>t.id===id)):L0.map(t=>t.id)),open=S.size<L0.length||!!o.open,f='',why='',last=0;
  if(!S.size)S=new Set(L0.map(t=>t.id));
  const isAll=()=>L.every(t=>S.has(t.id)),nS=()=>L.filter(t=>S.has(t.id)).length;
  const many=new Set(L0.map(t=>t.fid)).size>1,NN=()=>[5,10].filter(n=>n<L.length),mem=(o.mem||[]).filter(id=>L0.some(t=>t.id===id));
  const flat=!!o.flat,SP=flat&&!many&&window.kcSplitNames?window.kcSplitNames(L0.map(t=>t.name)):null,gr=t=>{const x=SP&&SP[L0.indexOf(t)];return x?x.g:'';},nm=t=>{const x=SP&&SP[L0.indexOf(t)];return x?x.n:t.name;};
  const grow=g=>{const T=L.filter(t=>gr(t)===g),k=T.filter(t=>S.has(t.id)).length;return `<label class="k146-g"><input type="checkbox" data-g="${esc(g)}"${k===T.length?' checked':''}${k&&k<T.length?' data-half':''}><span translate="no">${esc(g)}</span><small>${k===T.length?pl(k,'thème'):k+' sur '+T.length}</small></label>`;};
  const half=()=>host.querySelectorAll('[data-half]').forEach(i=>{i.indeterminate=true;});
  const rows=()=>{let g=null;if(flat&&!many)return L.filter(t=>!f||fold(t.name).includes(fold(f))).map(t=>{const x=gr(t),h=x&&x!==g?grow(x):'';g=x;
    return h+`<label class="k143-t${S.has(t.id)?' on':''}"><input type="checkbox" data-t="${esc(t.id)}"${S.has(t.id)?' checked':''}><span class="k143-tn" translate="no" title="${esc(t.name)}">${esc(nm(t))}</span><em class="${t.p>=70?'hi':t.p>=40?'mi':'lo'}" title="${t.p} % acquis">${t.nw===t.n?'':t.p+' %'}</em><small title="${pl(cnt(t),'question')}${LV&&cnt(t)<t.n?' sur '+t.n:''}">${cnt(t)}</small></label>`;}).join('')||'<p class="k143-no">Aucun thème avec ce mot.</p>';return L.filter(t=>!f||fold(t.name).includes(fold(f))).map(t=>{const h=many&&t.fid!==g?`<div class="k143-tg" translate="no">${esc(t.src)}</div>`:'';g=t.fid;
    return h+`<label class="k143-t${S.has(t.id)?' on':''}"><input type="checkbox" data-t="${esc(t.id)}"${S.has(t.id)?' checked':''}><span class="k143-tn" translate="no" title="${esc(t.name)}">${esc(t.name)}</span><small>${pl(t.n,'question')}</small><em class="${t.nw===t.n?'':t.p>=70?'hi':t.p>=40?'mi':'lo'}" title="${t.nw===t.n?'Jamais fait':t.p+' % acquis'}">${t.nw===t.n?'nouveau':t.p+' %'}</em></label>`;}).join('')||'<p class="k143-no">Aucun thème avec ce mot.</p>';};
  const paint=()=>{
    const all=isAll(),k=nS(),N=NN(),off=L0.length-L.length;if(flat)open=true;
    host.classList.toggle('k143-flat',flat);
    host.innerHTML=`<div class="k143-h"><span class="mb3-sec">Quels thèmes ?</span><span class="k143-c">${all?(L.length>1?`les ${L.length} thèmes`:'1 thème')+(off?' où il en reste':''):`<b>${k}</b> thème${k>1?'s':''} sur ${L.length}`}</span></div>
      <div class="k143-q"><button type="button" class="k143-k${all?' on':''}" data-n="0">Tous</button>${N.map(n=>`<button type="button" class="k143-k${!all&&k===n?' on':''}" data-n="${n}">${n} thèmes</button>`).join('')}
        <label class="k143-k k143-in${!all&&k&&!N.includes(k)?' on':''}" title="Un autre nombre de thèmes"><input type="number" min="1" max="${L.length}" placeholder="…" value="${!all&&!N.includes(k)?k:''}" data-no-step aria-label="Nombre de thèmes"> thèmes</label>
        ${mem.length&&mem.length<L.length?`<button type="button" class="k143-k" data-m="mem" title="Reprendre les thèmes cochés la dernière fois"><span class="ms">history</span>Comme la dernière fois (${mem.length})</button>`:''}
        ${flat?'':`<button type="button" class="k143-k k143-op" data-m="open" aria-expanded="${open}"><span class="ms">${open?'expand_less':'checklist'}</span>${open?'Cacher la liste':'Choisir dans la liste'}</button>`}</div>
      ${why?`<p class="k143-w"><span>${why}</span><button type="button" data-m="rnd"><span class="ms">shuffle</span>Tirer au hasard</button></p>`:''}
      ${open?`<div class="k143-l"><div class="k143-lt">${L.length>8?`<input type="search" placeholder="Chercher un thème" value="${esc(f)}" aria-label="Chercher un thème">`:'<span></span>'}<button type="button" data-m="tog">${all?'Tout décocher':'Tout cocher'}</button></div><div class="k143-r">${rows()}</div>${off?`<p class="k232-off">${off>1?off+' thèmes cachés : plus rien à y faire':'1 thème caché : plus rien à y faire'} avec ce choix.</p>`:''}</div>`:''}`;half();
  };
  const out=()=>{const n=nS();fn(L0.every(t=>S.has(t.id))?null:L0.filter(t=>S.has(t.id)).map(t=>t.id),n);};
  host._lv=v=>{LV=v;cut();const y=host.querySelector('.k143-r'),sc=y?y.scrollTop:0;paint();const z=host.querySelector('.k143-r');if(z)z.scrollTop=sc;};
  const pick=n=>{n=Math.max(1,Math.min(L.length,n|0));last=n;if(n===L.length){S=new Set(L0.map(t=>t.id));why='';}else{S=new Set(next(L,n));why=L.some(t=>t.nw)?'En premier : ceux que tu n’as pas encore finis, dans l’ordre.':'En premier : ceux que tu sais le moins bien.';open=true;}paint();out();};
  host.onclick=e=>{const n=e.target.closest('[data-n]'),m=e.target.closest('[data-m]');
    if(n){e.preventDefault();if(n.dataset.n==='0'){S=new Set(L0.map(t=>t.id));why='';open=!!o.open;paint();out();}else pick(+n.dataset.n);return;}
    if(!m)return;e.preventDefault();const a=m.dataset.m;
    if(a==='open'){open=!open;paint();return;}
    if(a==='rnd'){S=new Set(draw(L,last||nS()));why='Tirés au hasard.';}
    else if(a==='mem'){S=new Set(mem);why='';open=true;}
    else if(a==='tog'){const al=isAll();S=al?new Set():new Set(L0.map(t=>t.id));why='';}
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
window.kcThemesAgain=function(raw){const k=SEL,t=TOPIC;window._blockQs=raw||RAW;window._blockTopic=t;KEEP=k;KEEP2=true;try{window._initBlocksModal(window._blockQs.length);}finally{KEEP=null;KEEP2=false;}};
let KEEP=null,KEEP2=false;
window.kcThemesLevels=lv=>{const h=$('k143-th');if(h&&!h.hidden&&h._lv)h._lv(lv);};   /* v232 : niveaux cochés (kc-study.js) → thèmes où il en reste */
const _init=window._initBlocksModal;
if(typeof _init==='function'){
  window._initBlocksModal=function(n){
    if(!mine){RAW=window._blockQs;ALL=inC(RAW);window._blockQs=ALL;n=ALL?ALL.length:n;arguments[0]=n;TOPIC=window._blockTopic||'';SEL=null;KEY='';if(!KEEP2)window._k232keep=null;try{themes();}catch(e){console.warn('v143',e);}}
    return _init.call(this,window._blockQs?window._blockQs.length:n);
  };
  Object.keys(_init).forEach(k=>{window._initBlocksModal[k]=_init[k];});
}
function themes(){
  const row=D.querySelector('#modal-blocks .mb3 .mb3-sec'),md=D.querySelector('#modal-blocks .mb3');if(!md)return;
  let h=$('k143-th');if(!h){h=D.createElement('div');h.id='k143-th';h.className='k143-th';const at=$('mb4-l');if(at)at.prepend(h);else md.insertBefore(h,row);}
  const L=themesOf(ALL);h.hidden=L.length<2;if(h.hidden){h.innerHTML='';h._lv=null;noTh(h);return;}
  const F=[...new Set(L.map(t=>t.fid))];KEY=F.length===1?F[0]:'*';
  const ap=(ids,n)=>{
    SEL=ids;const s=ids&&new Set(ids);window._blockQs=s?ALL.filter(q=>s.has(q.courseId)):ALL;
    window._blockTopic=ids&&n?TOPIC+' · '+(n===1?(L.find(t=>t.id===ids[0])||{}).name:n+' thèmes'):TOPIC;
    mine=true;try{window._initBlocksModal(window._blockQs.length);}finally{mine=false;}
    const b=D.querySelector('#modal-blocks .mb2-cta');if(b)b.disabled=!n;D.querySelectorAll('#modal-blocks .mb2-bloc').forEach(x=>x.disabled=!n);
  };
  const kp=KEEP&&KEEP.filter(id=>L.some(t=>t.id===id));
  box(h,L,kp&&kp.length?kp:null,ap,{flat:1,lv:window._k232keep,mem:(J('kp_thsel',{})||{})[KEY]||[]});
  const b=D.querySelector('#modal-blocks .mb2-cta');if(b)b.disabled=false;D.querySelectorAll('#modal-blocks .mb2-bloc').forEach(x=>x.disabled=false);
  if(kp&&kp.length&&kp.length<L.length)ap(kp,kp.length);
}
/* on retient le choix au moment de lancer */
['launchAllQuestions','launchWithBlocks'].forEach(k=>{const o=window[k];if(typeof o!=='function')return;window[k]=function(){if(SEL&&SEL.length&&KEY){const m=J('kp_thsel',{})||{};m[KEY]=SEL;JS('kp_thsel',m);}return o.apply(this,arguments);};});

/* ═════════ 3. Annale sans ses thèmes (v224) ═════════
   Avant v224, une annale importée directement en PDF était rangée d'un seul bloc : la fenêtre « Réviser » n'avait donc aucun thème à cocher.
   On les retrouve : 1. tout seul si la même annale est aussi dans « Cours reliés » ; 2. sinon en relisant son PDF (bouton « Retrouver les thèmes »).
   Les questions gardent leur identifiant : réponses, favoris et statistiques ne bougent pas, seul leur thème change. */
const ak=s=>String(s==null?'':s&&typeof s==='object'?s.text:s).toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'');
window.kcAnnThemeMap=qs=>{   /* questions lues dans le PDF → fonction (énoncé, bonne réponse) => numéro du thème */
  const full=new Map(),one=new Map(),so=q=>q.secO!=null?q.secO:q.sec;
  (qs||[]).forEach(q=>{const s=so(q);if(s==null)return;const t=ak(q.text).slice(0,120);full.set(t+'|'+ak((q.answers||[])[q.correct]).slice(0,40),s);one.set(t,one.has(t)&&one.get(t)!==s?null:s);});
  return (t,a)=>{t=ak(t).slice(0,120);const x=full.get(t+'|'+ak(a).slice(0,40));return x!=null?x:one.get(t);};
};
function annOne(qs){
  const C=new Set((qs||[]).map(q=>q.courseId));if(C.size!==1)return null;const cs=G('courses',[])||[],c=cs.find(x=>C.has(x.id)),f=c&&(G('folders',[])||[]).find(x=>x.id===c.folderId);
  if(!f||!(f.isAnnale||f.type==='annales'))return null;
  const has=new Set((G('questions',[])||[]).map(q=>q.courseId));return cs.filter(x=>x.folderId===f.id&&has.has(x.id)).length===1?{f,c}:null;
}
/* P = {qs, secs} ; rend le nombre de thèmes faits (0 = ce n'est pas la même annale, ou elle n'a pas de thèmes) */
function splitBy(A,P){
  const Q=(G('questions',[])||[]).filter(q=>q.courseId===A.c.id),of=window.kcAnnThemeMap(P.qs),to=new Map();Q.forEach(q=>{const s=of(q.question,(q.answers||[])[q.correct]);if(s!=null)to.set(q,s);});
  const S=(P.secs||[]).filter(s=>[...to.values()].includes(s.i));if(S.length<2||to.size<Q.length*.6)return 0;
  const cs=G('courses',[]),id=new Map();S.forEach((s,i)=>{const n=String(s.title||('Thème '+s.i)).slice(0,120);if(!i){A.c.name=n;id.set(s.i,A.c.id);return;}const c=Object.assign({},A.c,{id:uid(),name:n});cs.push(c);id.set(s.i,c.id);});
  let rest=null;Q.forEach(q=>{const s=to.get(q);if(id.has(s)){q.courseId=id.get(s);return;}if(!rest){rest=Object.assign({},A.c,{id:uid(),name:'Autres questions'});cs.push(rest);}q.courseId=rest.id;});
  if(typeof saveAll==='function')saveAll();return S.length;
}
/* une sauvegarde automatique avant (kc-safe.js) */
async function safe(A,P){if(window.kcSafe&&window.kcSafe.snap)try{await window.kcSafe.snap('avant');}catch(e){}return splitBy(A,P);}
/* même annale dans « Cours reliés » ? (index léger d'abord : on n'ouvre que le bon projet) */
async function fromLib(A){
  const X=window.kcAhData?window.kcAhData():null,Q=(G('questions',[])||[]).filter(q=>q.courseId===A.c.id),T=new Set(Q.map(q=>ak(q.question).slice(0,50)));
  const L=(X&&X.cours||[]).filter(x=>x.ann&&(x.id===A.f.caId||(x.tq||[]).filter(t=>T.has(t[0])).length>=Math.max(3,Q.length*.6)));
  if(!L.length)return 0;await KNeed('pdf');
  for(const x of L.slice(0,3)){const P=await window._caEngine.dbGet(x.id).catch(()=>null);if(!P)continue;if(!(P.secs||[]).length&&!(P.annV>=4)&&window._caEngine.annUpgrade)try{await window._caEngine.annUpgrade(P);}catch(e){}
    const n=await safe(A,P);if(n)return n;}
  return 0;
}
async function fromFile(A,file){
  await KNeed('pdf');const ln=await window._annaleReadPdf(file,()=>{},{ocr:true}),qs=window._caEngine.parseAnnale(ln);
  return qs.secs&&qs.secs.length>1?safe(A,{qs,secs:qs.secs}):-1;
}
window.kcAnnSplit=(fid,P)=>{const c=(G('courses',[])||[]).filter(x=>x.folderId===fid),f=(G('folders',[])||[]).find(x=>x.id===fid);return f&&c.length===1?splitBy({f,c:c[0]},P):0;};
const TRY=new Set();
function noTh(h){
  const A=annOne(ALL);if(!A||A.f.oneTh||ALL.length<20)return;
  const redo=n=>{if(typeof window.renderAnnalesHub==='function'&&D.body.dataset.screen==='annales-hub')window.renderAnnalesHub();if(typeof showNotif==='function')showNotif(n+' thèmes retrouvés dans « '+A.f.name+' »','ok');const m=$('modal-blocks');if(m&&m.classList.contains('open'))window.kcThemesAgain();};
  h.hidden=false;h.innerHTML=`<div class="k143-h"><span class="mb3-sec">Quels thèmes ?</span></div><div class="k224-nt"><p>Cette annale a été ajoutée d’un seul bloc. Redonne son PDF : je retrouve ses thèmes, tes réponses restent.</p><div><button type="button" class="btn btn-p btn-sm" data-nt="f"><span class="ms">bookmark</span>Retrouver les thèmes</button><button type="button" class="btn btn-g btn-sm" data-nt="x">Elle n’en a pas</button></div></div>`;
  const say=(t,w)=>{const p=h.querySelector('.k224-nt p');if(p)p.textContent=t;h.querySelectorAll('.k224-nt button').forEach(b=>{b.disabled=!!w;});};
  h.onchange=h.oninput=h.onkeydown=null;
  h.onclick=e=>{const b=e.target.closest('[data-nt]');if(!b)return;
    if(b.dataset.nt==='x'){A.f.oneTh=1;if(typeof saveAll==='function')saveAll();window.kcThemesAgain();return;}
    const i=D.createElement('input');i.type='file';i.accept=window.kcDoc?kcDoc.accept:'application/pdf,.pdf';i.onchange=async()=>{let f=i.files[0];if(!f)return;if(window.kcDoc)f=(await kcDoc.pdf([f]))[0];if(!f)return;say('Je lis « '+f.name+' »…',1);
      try{const n=await fromFile(A,f);if(n>0)redo(n);else say(n<0?'Je ne vois pas de titres de thèmes dans ce PDF.':'Ce PDF n’a pas les mêmes questions que cette annale. Choisis celui que tu avais importé.');}
      catch(err){console.warn('[thèmes]',err);say('Je n’arrive pas à lire ce PDF.');}};i.click();};
  if(!TRY.has(A.f.id)){TRY.add(A.f.id);fromLib(A).then(n=>{if(n)redo(n);}).catch(e=>console.warn('[thèmes]',e));}
}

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
