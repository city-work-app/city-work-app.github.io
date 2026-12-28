/* ═══════════════════════════════════════════════════════════════════════════
   kc-dossiers-pdf.js — retours du 11 décembre 2026
   1. Re-cliquer sur un bouton de la barre du haut = fermer ce qu'il a ouvert (traduire, télécharger, barre du haut,
      sons d'ambiance, chercher…) — Cours ↔ Annales, panneau cours du QCM, barre du QCM, partout.
   2. Traduction en un clic dans Cours ↔ Annales : bouton « Traduire » sur l'en-tête de chaque document (cours / annale)
      + « Traduire les questions » dans la liste de droite (énoncés et réponses).
   3. Dossiers dans « Cours reliés » et « Mes PDF » (page Annales et PDF), comme pour les annales.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};

/* ═════════ 1. Re-cliquer = fermer ═════════
   Chaque fenêtre ouverte par un bouton est retenue. Au pointerdown on note si elle est encore ouverte (avant que
   son propre « clic dehors » ne la ferme) ; au clic, si elle l'était : on la ferme et le clic s'arrête là (sinon
   le bouton la rouvrait aussitôt). */
const POPS='.k91-pop,#kc-amb,#k96-fb,.kq-qb-pop,.ah-menu,.k96-dl,.k91-topm,#kmu-dd,.kst-menu,.k93-fpop,.k94-pal';
const vis=el=>{if(!el||!el.isConnected||el.hidden)return false;const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden')return false;const r=el.getBoundingClientRect();return r.width>8&&r.height>8;};
const openPops=()=>[...D.querySelectorAll(POPS)].filter(vis);
const OWN=new WeakMap();let PD=null;
const btnOf=t=>t&&t.closest&&t.closest('button,[role="button"]');
/* les boutons concernés : barres du haut (pas les boutons à l'intérieur des fenêtres, ni les cartes) */
const inBar=b=>!!(b&&b.closest('#ca-viewer .ca-top,#ca-viewer .ca-side,#kst .kst-bar,#kst .kst-head,#kst .kst-top,#kst .k96-top,#kst .kst-hd,#kst header,#screen-quiz .kq-tools,#screen-quiz .kq-top,.topbar,.k91-hg'))&&!b.closest(POPS);
function closePop(el){
  if(el.id==='kc-amb'&&window.kcAmbClose){window.kcAmbClose();return;}
  if(el.id==='k96-fb'){const x=el.querySelector('[data-f="x"]');if(x){x.click();return;}}
  el.remove();
}
D.addEventListener('pointerdown',e=>{
  if(e.button!==0){PD=null;return;}
  const b=btnOf(e.target);if(!b||!inBar(b)){PD=null;return;}
  const el=OWN.get(b);PD={b,el,was:!!(el&&vis(el)&&!el.classList.contains('k134-closing'))};
},true);
D.addEventListener('click',e=>{
  const b=btnOf(e.target);if(!b||!inBar(b))return;
  const p=PD&&PD.b===b?PD:null;PD=null;
  if(p&&p.was){
    e.stopImmediatePropagation();e.preventDefault();
    if(vis(p.el))closePop(p.el);
    OWN.delete(b);b.classList.remove('k134-open');return;
  }
  /* ce que ce clic ouvre (tout de suite ou un peu après : fenêtres animées) */
  const before=new Set(openPops());
  const look=n=>{const now=openPops().filter(x=>!before.has(x));if(now.length){OWN.set(b,now[now.length-1]);return;}if(n<4)setTimeout(()=>look(n+1),120);};
  setTimeout(()=>look(0),30);
},true);

/* ═════════ 2. Traduction en un clic (Cours ↔ Annales) ═════════ */
const K=()=>window._k91;
const lang=()=>{const S=K()&&K().tdState&&K().tdState();return (S&&S.lang)||LS('kp_k91_lang','fr');};
const lname=c=>{try{return new Intl.DisplayNames([LS('kp_lang','fr')||'fr'],{type:'language'}).of(c);}catch(e){return c;}};
function trqUi(){
  const v=$('ca-viewer');if(!v||!K())return;const S=K().tdState();if(!S)return;
  v.querySelectorAll('.ca-scroll[data-doc] > .ca-dh').forEach(h=>{
    const doc=h.parentNode.dataset.doc;let b=h.querySelector('.k134-trq');
    if(!b){b=D.createElement('button');b.type='button';b.className='k134-trq';b.dataset.d=doc;const ref=h.querySelector('.ca-dmax');h.insertBefore(b,ref||null);}
    const on=!!S[doc],t=on?'Original':'Traduire',ti=on?'Revenir au texte d’origine':`Traduire ${doc==='annale'?'l’annale':'le cours'} en ${lname(S.lang||lang())} (un clic)`;
    if(b.dataset.on!==String(on)){b.innerHTML=`<span class="ms">${on?'undo':'translate'}</span>${t}`;b.dataset.on=String(on);b.classList.toggle('on',on);}
    b.title=ti;
  });
  const pb=$('k134-ptr');if(pb)pb.classList.toggle('on',LS('kp_k134_ptr','0')==='1');
}
D.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#ca-viewer .k134-trq');if(!b||!K())return;
  e.stopPropagation();e.preventDefault();
  const S=K().tdState();if(!S)return;const doc=b.dataset.d;S[doc]=!S[doc];
  K().tdSave();K().tdRefresh(doc);if(S[doc]&&K().tdPrefetch)K().tdPrefetch();
  trqUi();if(S[doc]&&K().htoast)K().htoast(`Traduction en ${lname(S.lang)} : ${doc==='annale'?'annale':'cours'} · re-clic = original`);
},true);

/* liste des questions (à droite) : énoncés et réponses traduits */
const PSEL='.ca-qt,.ca-qt2,.ca-ans li>span:not(.ms),.ca-free>span';
let pRun=0;
async function ptrApply(){
  const pn=$('ca-panel');if(!pn||!K()||!K().translate)return;
  const on=LS('kp_k134_ptr','0')==='1';pn.classList.toggle('k134-ptr-on',on);
  const els=[...pn.querySelectorAll(PSEL)];
  if(!on){els.forEach(el=>{if(el.dataset.k134o!=null){el.textContent=el.dataset.k134o;delete el.dataset.k134o;el.removeAttribute('title');}});return;}
  const todo=els.filter(el=>el.dataset.k134o==null&&el.textContent.trim().length>1);if(!todo.length)return;
  const run=++pRun,to=lang(),src=todo.map(el=>el.textContent);
  todo.forEach(el=>el.classList.add('k134-trw'));
  let out=null;try{out=await K().translate(src,to,{quiet:true,eng:'google'});}catch(e){out=null;}
  todo.forEach(el=>el.classList.remove('k134-trw'));
  if(run!==pRun||!out)return;
  todo.forEach((el,i)=>{if(!el.isConnected||out[i]==null||el.dataset.k134o!=null)return;el.dataset.k134o=src[i];el.textContent=out[i];el.title='Original : '+src[i];});
}
function ptrBtn(){
  const pn=$('ca-panel');if(!pn)return;const ph=pn.querySelector('.ca-ph');if(!ph||ph.querySelector('#k134-ptr'))return;
  const b=D.createElement('button');b.type='button';b.id='k134-ptr';b.className='k134-ptr';
  b.innerHTML='<span class="ms">translate</span><span>Traduire</span>';b.title='Traduire les questions et les réponses de cette liste';
  b.classList.toggle('on',LS('kp_k134_ptr','0')==='1');ph.appendChild(b);
}
D.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#k134-ptr');if(!b)return;e.stopPropagation();e.preventDefault();
  const on=LS('kp_k134_ptr','0')!=='1';SS('kp_k134_ptr',on?'1':'0');b.classList.toggle('on',on);ptrApply();
},true);
let pObs=null,vObs=null;
function hook(){
  const v=$('ca-viewer');if(!v){if(pObs){pObs.disconnect();pObs=null;}return;}
  const pn=$('ca-panel');
  if(pn&&!pn._k134){pn._k134=1;pObs=new MutationObserver(()=>{ptrBtn();ptrApply();});pObs.observe(pn,{childList:true});ptrBtn();ptrApply();}
  trqUi();
}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.id==='ca-viewer'){setTimeout(hook,300);setTimeout(hook,1500);}}).observe(D.body,{childList:true});
/* l'état peut changer depuis le menu « Traduire » : on remet les boutons à jour après chaque clic */
D.addEventListener('click',()=>{if($('ca-viewer'))setTimeout(trqUi,60);});

/* ═════════ 3. Dossiers : Cours reliés / Mes PDF ═════════
   kp_ah_dirs = {cours:[{id,name,open}], pdf:[…]} ; kp_ah_dirmap = {idProjet: idDossier} */
const DK='kp_ah_dirs',MK='kp_ah_dirmap';
window.kcAhDirs={list:t=>dirs(t),save:(t,l)=>saveDirs(t,l),map:()=>dmap(),put:(id,g)=>setDir(id,g)};   /* v143 : repris par la page Annales */
const dirs=t=>{const a=J(DK,{});return Array.isArray(a[t])?a[t]:[];};
const saveDirs=(t,l)=>{const a=J(DK,{});a[t]=l;SS(DK,JSON.stringify(a));};
const dmap=()=>J(MK,{});
const setDir=(pid,gid)=>{const m=dmap();if(gid)m[pid]=gid;else delete m[pid];SS(MK,JSON.stringify(m));};
/* v139 : chaque dossier a sa couleur (une différente d'office, modifiable) ; elle teinte le dossier et les cartes qu'il contient */
const DCOL=['#3b82f6','#ec4899','#10b981','#f59e0b','#8b5cf6','#06b6d4','#ef4444','#84cc16','#f97316','#6366f1','#14b8a6','#a8a29e'];
const dcol=(g,k)=>g.color||DCOL[k%DCOL.length];
window.kcDirCol=dcol;
function dirColor(t,gid,b){const l=dirs(t),k=l.findIndex(x=>x.id===gid);if(k<0)return;
  window.kcDirColor(dcol(l[k],k),b,(c,fin)=>{const x=dirs(t),g=x.find(y=>y.id===gid);if(!g)return;g.color=c;saveDirs(t,x);if(fin)rerender();else{const el=D.querySelector(`.ah-grp[data-dir="${gid}"]`);if(el)el.style.setProperty('--dc',c);}});}
window.kcDirColor=function(cur,b,set,title){
  title=title||'Couleur du dossier';
  const old=$('k139-pal');if(old)old.remove();cur=String(cur).toLowerCase();const p=D.createElement('div');p.id='k139-pal';p.className='ah-menu k139-pal';p.setAttribute('role','dialog');p.setAttribute('aria-label',title);
  p.innerHTML=`<b>${title}</b><div>${DCOL.map(c=>`<button type="button" data-c="${c}" class="${c===cur?'on':''}" style="--c:${c}" aria-label="Couleur ${c}">${c===cur?'<span class="ms">check</span>':''}</button>`).join('')}<label title="Une autre couleur" style="--c:${DCOL.includes(cur)?'transparent':cur}"><span class="ms">colorize</span><input type="color" value="${cur}"></label></div>`;
  D.body.appendChild(p);const r=b&&b.getBoundingClientRect?b.getBoundingClientRect():{right:innerWidth/2,bottom:innerHeight/2,top:innerHeight/2},w=p.offsetWidth,h=p.offsetHeight;p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';p.style.top=(r.bottom+6+h>innerHeight?Math.max(8,r.top-h-6):r.bottom+6)+'px';
  const shut=e=>{if(e&&e.type==='pointerdown'&&p.contains(e.target))return;if(e&&e.type==='keydown'&&e.key!=='Escape')return;p.remove();D.removeEventListener('pointerdown',shut,true);D.removeEventListener('keydown',shut,true);};
  p.addEventListener('click',e=>{const c=e.target.closest('[data-c]');if(c){set(c.dataset.c,true);shut();}});
  const ci=p.querySelector('input');ci.addEventListener('input',()=>set(ci.value,false));ci.addEventListener('change',()=>{set(ci.value,true);shut();});
  setTimeout(()=>{D.addEventListener('pointerdown',shut,true);D.addEventListener('keydown',shut,true);},0);
};
const rid=()=>'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const tab=()=>window.kcAhTab?window.kcAhTab():'annales';
const rerender=()=>{if(typeof window.renderAnnalesHub==='function')window.renderAnnalesHub();};
const openUp=(l,id)=>{if(id)window.k178.tree(l).anc(id).concat(l.find(x=>x.id===id)||[]).forEach(g=>{g.open=true;});};
window.kcAhDirNew=async function(t,thenMove,pa){
  t=t||tab();const n=await kcPrompt('Nom du dossier','',{ok:'Créer',icon:'create_new_folder'});if(!n||!n.trim())return null;
  const l=dirs(t),g={id:rid(),name:n.trim().slice(0,60),open:true};if(pa){g.pa=pa;openUp(l,pa);}l.push(g);saveDirs(t,l);
  if(thenMove)setDir(thenMove,g.id);
  rerender();notify(`Dossier « ${g.name} » créé${thenMove?'':(t==='sujets'?' · glisse un sujet':' · glisse un cours')+' dessus, ou ⋯ → Ranger dans un dossier'}`,'ok');return g;
};
window.kcAhDirToggle=function(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;g.open=g.open===false;saveDirs(t,l);rerender();};
async function dirRename(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;const n=await kcPrompt('Nouveau nom du dossier',g.name);if(!n||!n.trim())return;g.name=n.trim().slice(0,60);saveDirs(t,l);rerender();}
async function dirDelete(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;
  const ok=typeof kcConfirm==='function'?await kcConfirm(`Supprimer le dossier « ${g.name} » ? Les cours qu’il contient ne sont pas supprimés : ils reviennent dans « Sans dossier ».`,{ok:'Supprimer le dossier',danger:true}):true;
  if(!ok)return;saveDirs(t,l.filter(x=>x.id!==gid).map(x=>{if(x.pa===gid){if(g.pa)x.pa=g.pa;else delete x.pa;}return x;}));const m=dmap();Object.keys(m).forEach(k=>{if(m[k]===gid)delete m[k];});SS(MK,JSON.stringify(m));rerender();}
function moveMenu(t,pid,b){
  const l=dirs(t),cur=dmap()[pid],TR=window.k178.tree(l);
  const items=TR.order().map(([g])=>[g.id===cur?'check':'folder',TR.path(g.id),()=>{setDir(pid,g.id);const x=dirs(t);openUp(x,g.id);saveDirs(t,x);rerender();notify(`Rangé dans « ${g.name} »`,'ok');},'','',1]);
  if(cur)items.push(['folder_off','Sortir du dossier',()=>{setDir(pid,null);rerender();}]);
  if(items.length)items.push('-');
  items.push(['create_new_folder','Nouveau dossier…',()=>window.kcAhDirNew(t,pid)]);
  window.kcAhMenu(b,items);
}
/* liste en dossiers : on reprend la liste d'origine (mêmes cartes) et on la range */
const _list=window.kcAhList;
/* v163 : cours (ou PDF) terminés. kp_ah_done = {idProjet: date} ; comme les matières, ils quittent leur dossier pour le groupe « Terminés » en bas de la page */
const FK='kp_ah_done',finMap=()=>J(FK,{})||{};
const finName=id=>{const A=window.kcAhData?window.kcAhData():null,x=A&&[].concat(A.cours,A.pdf,A.sujets||[]).find(y=>y.id===id);return x?x.name:'';};
function setFin(ids,v,quiet){
  ids=ids.filter(id=>!!finMap()[id]!==!!v);if(!ids.length)return;
  const m=finMap(),one=ids.length===1?finName(ids[0]):'';ids.forEach(id=>{if(v)m[id]=new Date().toISOString();else delete m[id];});
  SS(FK,JSON.stringify(m));rerender();if(quiet)return;
  const who=one?`« ${one} »`:ids.length+(tab()==='pdf'?' PDF':tab()==='sujets'?' sujets':' cours'),s=ids.length>1?'s':'';
  notify(v?`${who} terminé${s} : rangé${s} en bas de la page`:`${who} : de nouveau à réviser`,'ok');
}
window.kcAhFin={set:setFin,is:id=>!!finMap()[id]};
window.kcAhDoneToggle=function(){SS('kp_ah_done_open',LS('kp_ah_done_open','0')==='1'?'0':'1');rerender();};
/* v178 : tout avec les cartes de dossier communes (kc-pages-type.js). Fermé : les tuiles ne sont pas dans la page (« Tout sélectionner » ne les prend donc pas) */
window.kcAhRunDir=(t,gid)=>{const A=window.kcAhData(),m=dmap(),F=finMap(),g=dirs(t).find(x=>x.id===gid),S=new Set(gid?window.k178.tree(dirs(t)).deep(gid):[]),ps=(A[t]||[]).filter(x=>(gid?S.has(m[x.id]):!m[x.id])&&!F[x.id]);window.kcAhRunQs(window.kcAhLinkedQs(ps),g?g.name:'Cours reliés');};
if(typeof _list==='function'){
  window.kcAhList=function(t,X,hit,empty){
    if(t==='annales'||!X||!X[t]||!X[t].length&&(!dirs(t).length||(t==='sujets'?!window.KSUJ:!X.ready&&!X.mem)))return _list.apply(this,arguments);   /* v230 : pas encore lu → « Chargement… », jamais des dossiers vides */
    const K=window.k178,gs=dirs(t),W=t==='pdf'?['PDF','PDF']:t==='sujets'?['sujet','sujets']:['cours','cours'],isQ=!hit('\u0000'),SA=isQ||!!(window.kcAhSel&&window.kcAhSel());   /* recherche ou sélection : toutes les tuiles */
    const F=finMap(),m=dmap(),valid=new Set(gs.map(g=>g.id)),all=X[t].filter(x=>!F[x.id]);
    const fin=X[t].filter(x=>F[x.id]).sort((a,b)=>F[a.id]<F[b.id]?1:-1).map(x=>{const g=gs.find(g=>g.id===m[x.id]);return Object.assign({},x,{fin:1,finG:g?g.name:''});});
    const info=L=>{let q=0,p=null,run=0;
      if(t==='cours'){q=L.reduce((s,x)=>s+(x.st&&x.st.inC||0),0);const Q=window.kcAhLinkedQs?window.kcAhLinkedQs(L):[];run=Q.length;if(run)p=window.kcAhProg(Q).p;}
      else{q=L.reduce((s,x)=>s+(x.n||0),0);if(t==='sujets'&&q)p=Math.round(L.reduce((s,x)=>s+x.c.ok,0)/q*100);}
      return {meta:`${K.pl(L.length,W[0],W[1])} · ${K.pl(q,t==='pdf'?'page':'question')}`,p,run};};
    const cards=(key,L)=>K.grid(t+':'+key,window.kcAhCards(t,L),SA);
    /* v224 : dossiers dans des dossiers : L = liste où puiser (en cours ou terminés), nh = le nom d'un dossier au-dessus correspond à la recherche */
    const TR=K.tree(gs),IN=new Map(gs.map(g=>[g.id,new Set(TR.deep(g.id))])),inn=(L,g)=>L.filter(x=>IN.get(g.id).has(m[x.id])),colD=g=>g.color||(TR.up(g.id)?colD(TR.up(g.id)):dcol(g,gs.indexOf(g)));
    const dir=(g,L,done,up)=>{const nh=up||hit(g.name)||done&&!isQ,items=L.filter(x=>m[x.id]===g.id),vis=nh?items:items.filter(x=>hit(x.name)),KD=TR.kids(g.id).filter(k=>!done||inn(L,k).length),sub=KD.map(k=>dir(k,L,done,nh)).join('');
      if(isQ&&!vis.length&&!sub&&(done||!nh))return '';
      const open=isQ||g.open!==false,I=info(inn(L,g)),nf=done?0:inn(fin,g).length;return K.fold({name:g.name,fav:g.fav,color:colD(g),open,cls:'ah-grp',sec:`data-dir="${g.id}"`,head:`data-ddrop="${g.id}" onclick="kcAhDirToggle('${t}','${g.id}')"`,meta:(KD.length?K.pl(KD.length,'dossier')+' · ':'')+I.meta+(nf?` · ${nf} terminé${nf>1?'s':''}`:'')+(window.kcOffTag&&t!=='sujets'?window.kcOffTag(inn(L,g).map(x=>'p:'+x.id)):''),p:I.p,
      play:I.run&&!done?`onclick="event.stopPropagation();kcAhRunDir('${t}','${g.id}')"`:'',menu:`data-ahm="dir" data-id="${g.id}"`,mcls:'ah-mb',battr:`data-ddrop="${g.id}"`,
      body:sub+(vis.length?cards(g.id,done?vis.map(x=>Object.assign({},x,{finG:''})):vis):KD.length?'':K.hollow(nf?'Tout est terminé dans ce dossier.':`Dossier vide. Glisse ${t==='pdf'?'un PDF':t==='sujets'?'un sujet':'un cours'} ici, ou ⋯ → « Ranger dans un dossier ».`))});};
    /* v164 : dossier dont tous les cours sont finis = il part en entier dans « Terminés » */
    const over=g=>inn(fin,g).length>0&&!inn(all,g).length;
    let html=SA||X.nodone?'':K.fav.sec(t,window.kcAhCards(t,all.filter(x=>K.fav.is(x.id))));
    TR.roots().forEach(g=>{if(!over(g))html+=dir(g,all);});
    const free=all.filter(x=>!m[x.id]||!valid.has(m[x.id])),loose=free.filter(x=>hit(x.name)),k='l:'+t;
    if(loose.length||(!isQ&&(free.length||gs.length&&all.length))){const I=info(free);
      html+=K.fold({name:gs.length?'Sans dossier':t==='pdf'?'Mes PDF':t==='sujets'?'Mes sujets':'Mes cours reliés',icon:'inbox',sys:1,open:isQ||!K.shut(k),head:`data-ddrop="" onclick="k178.flip('${k}')"`,meta:I.meta,p:I.p,play:I.run?`onclick="event.stopPropagation();kcAhRunDir('${t}','')"`:'',battr:'data-ddrop=""',body:loose.length?cards('',loose):K.hollow('Tout est rangé.')});}
    if(X.nodone)return html;   /* v221 : « Mes PDF » dessine lui-même « Déjà fait », documents et annales ensemble (cobalt-plus.js) */
    if(!all.length&&!isQ&&fin.length)html=K.hollow('Tout est terminé, bravo !')+html;
    /* terminés : par dossier entier quand il est fini, sinon à la suite */
    const finV=fin.filter(x=>hit(x.name)||(x.finG&&hit(x.finG)));
    if(finV.length){const open=isQ||LS('kp_ah_done_open','0')==='1',rest=new Set(finV);let h='';
      if(open)TR.roots().forEach(g=>{if(!over(g))return;const A=inn(finV,g);if(!A.length)return;A.forEach(x=>rest.delete(x));h+=dir(g,finV,1);});
      html+=K.fold({name:'Déjà fait',icon:'check_circle',sys:1,open,cls:'k178-done',head:'onclick="kcAhDoneToggle()"',meta:K.pl(isQ?finV.length:fin.length,W[0],W[1]),body:open?h+(rest.size?cards('fin',[...rest]):''):''});}
    return html||empty('search_off');
  };
}
/* menu ⋯ : « Ranger dans un dossier… » + menu des dossiers */
const _menuX=window.kcAhMenuX;
window.kcAhMenuX=function(k,id,b){
  const t=tab();
  if(k==='dir'){
    /* v163 : terminer (ou remettre) tous les cours du dossier */
    const A=window.kcAhData?window.kcAhData():{},mp=dmap(),S=new Set(window.k178.tree(dirs(t)).deep(id)),In=(A[t]||[]).filter(x=>S.has(mp[x.id])).map(x=>x.id),todo=In.filter(i=>!finMap()[i]),w=t==='pdf'?'les PDF':t==='sujets'?'les sujets':'les cours';
    const fi=!In.length?[]:[todo.length?['task_alt',`Marquer ${w} comme terminés`,()=>setFin(todo,true)]:['undo',`Remettre ${w} à réviser`,()=>setFin(In,false)]];
    const G=dirs(t).find(x=>x.id===id)||{},chg=f=>{const l=dirs(t),g=l.find(x=>x.id===id);if(!g)return;f(g,l);saveDirs(t,l);rerender();return g;};
    window.kcAhMenu(b,[...fi,['create_new_folder','Ajouter un dossier dedans',()=>window.kcAhDirNew(t,null,id)],window.k178.fav.item(G.fav,()=>{const g=chg(g=>{if(g.fav)delete g.fav;else g.fav=1;});if(g)window.k178.fav.say(g.name,g.fav,1);}),...(window.kcOffItem&&t!=='sujets'?[window.kcOffItem(In.map(i=>'p:'+i))]:[]),'-',['edit','Renommer le dossier',()=>dirRename(t,id)],['drive_file_move','Ranger dans un autre dossier…',()=>window.k178.dirMenu(b,dirs(t),id,to=>chg((g,l)=>{if(to)g.pa=to;else delete g.pa;openUp(l,to);}))],['palette','Couleur du dossier…',()=>setTimeout(()=>dirColor(t,id,b),0)],...(t==='sujets'?[]:[['checklist','Sélectionner',()=>window.kcAhSelect&&window.kcAhSelect(id)]]),'-',['delete','Supprimer le dossier',()=>dirDelete(t,id),'bad']]);return;}
  if(typeof _menuX!=='function')return;
  const real=window.kcAhMenu;
  window.kcAhMenu=function(btn,items){
    const i=items.indexOf('-'),add=['drive_file_move','Ranger dans un dossier…',()=>moveMenu(t,id,btn)];
    const it=items.slice();if(i>=0)it.splice(i,0,add);else it.push(add);
    if(t!=='annales'){const f=!!finMap()[id];it.splice(1,0,[f?'undo':'task_alt',f?'Remettre à réviser':'Marquer comme terminé',()=>setFin([id],!f)],window.k178.fav.item(window.k178.fav.is(id),()=>window.k178.fav.tog(id,finName(id))));}
    window.kcAhMenu=real;return real(btn,it);
  };
  try{_menuX.apply(this,arguments);}finally{window.kcAhMenu=real;}
};
/* bouton « Nouveau dossier » + glisser-déposer */
const _rh=window.renderAnnalesHub;
if(typeof _rh==='function'){
  window.renderAnnalesHub=function(){
    const r=_rh.apply(this,arguments);
    try{deco();}catch(e){console.warn('v134',e);}
    return r;
  };
}
function deco(){
  const t=tab(),act=$('ah-act'),list=$('annales-hub-list');if(!act||!list||t==='annales')return;
  if(t!=='pdf'&&!act.querySelector('.k134-newdir')){const b=D.createElement('button');b.className='btn btn-g k134-newdir';b.type='button';b.innerHTML='<span class="ms">create_new_folder</span>Nouveau dossier';b.title='Nouveau dossier';b.onclick=()=>window.kcAhDirNew(t);act.insertBefore(b,act.querySelector('.btn-p')||null);}
  /* glisser une carte sur un dossier */
  let drag=null;
  list.querySelectorAll('.ah-tile[data-open]').forEach(el=>{
    el.setAttribute('draggable','true');
    el.addEventListener('dragstart',e=>{drag=el.dataset.open;el.classList.add('an-dragging');try{e.dataTransfer.setData('text/x-k134',drag);e.dataTransfer.effectAllowed='move';}catch(x){}});
    el.addEventListener('dragend',()=>{el.classList.remove('an-dragging');list.querySelectorAll('.an-over').forEach(x=>x.classList.remove('an-over'));drag=null;});
  });
  list.querySelectorAll('[data-ddrop]').forEach(z=>{
    z.addEventListener('dragover',e=>{if(!drag)return;e.preventDefault();e.stopPropagation();(z.closest('.ah-grp')||z).classList.add('an-over');});
    z.addEventListener('dragleave',e=>{if(!z.contains(e.relatedTarget))(z.closest('.ah-grp')||z).classList.remove('an-over');});
    z.addEventListener('drop',e=>{if(!drag)return;e.preventDefault();e.stopPropagation();const gid=z.dataset.ddrop||null;(z.closest('.ah-grp')||z).classList.remove('an-over');setDir(drag,gid);const was=drag;drag=null;if(finMap()[was])setFin([was],false);else rerender();});
  });
}
window._k134={dirs,dmap,openPops,ptrApply,trqUi};
})();
