/* ═══════════════════════════════════════════════════════════════════════════
   kc-v134.js — retours du 11 décembre 2026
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
const inBar=b=>!!(b&&b.closest('#ca-viewer .ca-top,#kst .kst-bar,#kst .kst-head,#kst .kst-top,#kst .k96-top,#kst .kst-hd,#kst header,#screen-quiz .kq-tools,#screen-quiz .kq-top,.topbar,.k91-hg'))&&!b.closest(POPS);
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
window.kcAhDirs={list:t=>dirs(t),save:(t,l)=>saveDirs(t,l),map:()=>dmap()};   /* v143 : repris par la page Annales */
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
window.kcAhDirNew=async function(t,thenMove){
  t=t||tab();const n=await kcPrompt('Nom du dossier','',{ok:'Créer',icon:'create_new_folder'});if(!n||!n.trim())return null;
  const l=dirs(t),g={id:rid(),name:n.trim().slice(0,60),open:true};l.push(g);saveDirs(t,l);
  if(thenMove)setDir(thenMove,g.id);
  rerender();notify(`Dossier « ${g.name} » créé${thenMove?'':' · glisse un cours dessus, ou ⋯ → Ranger dans un dossier'}`,'ok');return g;
};
window.kcAhDirToggle=function(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;g.open=g.open===false;saveDirs(t,l);
  const el=D.querySelector(`.ah-grp[data-dir="${gid}"]`);if(el){el.classList.toggle('open',g.open);const ic=el.querySelector('.ah-fold');if(ic)ic.textContent=g.open?'folder_open':'folder';}};
async function dirRename(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;const n=await kcPrompt('Nouveau nom du dossier',g.name);if(!n||!n.trim())return;g.name=n.trim().slice(0,60);saveDirs(t,l);rerender();}
async function dirDelete(t,gid){const l=dirs(t),g=l.find(x=>x.id===gid);if(!g)return;
  const ok=typeof kcConfirm==='function'?await kcConfirm(`Supprimer le dossier « ${g.name} » ? Les cours qu’il contient ne sont pas supprimés : ils reviennent dans « Sans dossier ».`,{ok:'Supprimer le dossier',danger:true}):true;
  if(!ok)return;saveDirs(t,l.filter(x=>x.id!==gid));const m=dmap();Object.keys(m).forEach(k=>{if(m[k]===gid)delete m[k];});SS(MK,JSON.stringify(m));rerender();}
function moveMenu(t,pid,b){
  const l=dirs(t),cur=dmap()[pid];
  const items=l.map(g=>[g.id===cur?'check':'folder',g.name,()=>{setDir(pid,g.id);const x=dirs(t),gg=x.find(y=>y.id===g.id);if(gg&&gg.open===false){gg.open=true;saveDirs(t,x);}rerender();notify(`Rangé dans « ${g.name} »`,'ok');}]);
  if(cur)items.push(['folder_off','Sortir du dossier',()=>{setDir(pid,null);rerender();}]);
  if(items.length)items.push('-');
  items.push(['create_new_folder','Nouveau dossier…',()=>window.kcAhDirNew(t,pid)]);
  window.kcAhMenu(b,items);
}
/* liste en dossiers : on reprend la liste d'origine (mêmes cartes) et on la range */
const _list=window.kcAhList;
/* v163 : cours (ou PDF) terminés. kp_ah_done = {idProjet: date} ; comme les matières, ils quittent leur dossier pour le groupe « Terminés » en bas de la page */
const FK='kp_ah_done',finMap=()=>J(FK,{})||{};
const finName=id=>{const A=window.kcAhData?window.kcAhData():null,x=A&&[].concat(A.cours,A.pdf).find(y=>y.id===id);return x?x.name:'';};
function setFin(ids,v,quiet){
  ids=ids.filter(id=>!!finMap()[id]!==!!v);if(!ids.length)return;
  const m=finMap(),one=ids.length===1?finName(ids[0]):'';ids.forEach(id=>{if(v)m[id]=new Date().toISOString();else delete m[id];});
  SS(FK,JSON.stringify(m));rerender();if(quiet)return;
  const who=one?`« ${one} »`:ids.length+(tab()==='pdf'?' PDF':' cours'),s=ids.length>1?'s':'';
  notify(v?`${who} terminé${s} : rangé${s} en bas de la page`:`${who} : de nouveau à réviser`,'ok');
}
window.kcAhFin={set:setFin,is:id=>!!finMap()[id]};
window.kcAhDoneToggle=function(){SS('kp_ah_done_open',LS('kp_ah_done_open','0')==='1'?'0':'1');rerender();};
/* fermé : les cartes ne sont pas dans la page (« Tout sélectionner » ne les prend donc pas) */
function finHtml(t,L,tot,q,card){
  const open=q||LS('kp_ah_done_open','0')==='1';
  return `<button type="button" class="mh-sec mh-sec-btn k163-sec${open?' open':''}" onclick="kcAhDoneToggle()" aria-expanded="${open}"><span class="ms">task_alt</span>Terminés <em>${q?L.length:tot}</em><span class="ms mh-chev">expand_more</span></button>${open?`<div class="k163-done">${card(L)}</div>`:''}`;
}
if(typeof _list==='function'){
  window.kcAhList=function(t,X,hit,empty){
    const gs=dirs(t);if(t==='annales'||!X||!X[t]||!X[t].length)return _list.apply(this,arguments);
    const F=finMap(),m=dmap(),valid=new Set(gs.map(g=>g.id)),all=X[t].filter(x=>!F[x.id]),isQ=!hit('\u0000');
    const fin=X[t].filter(x=>F[x.id]).sort((a,b)=>F[a.id]<F[b.id]?1:-1).map(x=>{const g=gs.find(g=>g.id===m[x.id]);return Object.assign({},x,{fin:1,finG:g?g.name:''});});
    /* v164 : dossier dont tous les cours sont finis = il part en entier dans « Terminés » */
    const over=g=>fin.some(x=>m[x.id]===g.id)&&!all.some(x=>m[x.id]===g.id),cards=L=>_list.call(this,t,Object.assign({},X,{[t]:L}),()=>true,empty);
    const finCards=L=>{let h='';const rest=new Set(L);
      gs.forEach((g,gi)=>{if(!over(g))return;const A=L.filter(x=>m[x.id]===g.id);if(!A.length)return;A.forEach(x=>rest.delete(x));const open=isQ||g.open!==false;
        h+=`<section class="ah-grp k134-dir k139-dir${open?' open':''}" data-dir="${g.id}" style="--dc:${esc(dcol(g,gi))}"><div class="ah-gh" data-ddrop="${g.id}" onclick="kcAhDirToggle('${t}','${g.id}')" role="button" tabindex="0"><span class="ms ah-chev">chevron_right</span><span class="ms ah-fold">${open?'folder_open':'folder'}</span><b translate="no">${esc(g.name)}</b><em>${A.length}</em><button type="button" class="ah-mb" data-ahm="dir" data-id="${g.id}" aria-label="Options du dossier" title="Options du dossier"><span class="ms">more_horiz</span></button></div><div class="ah-gl" data-ddrop="${g.id}">${cards(A.map(x=>Object.assign({},x,{finG:''}))).replace(/^<section class="ah-card ah-grid">/,'<section class="ah-grid">')}</div></section>`;});
      return h+(rest.size?cards([...rest]):'');};
    const finV=fin.filter(x=>hit(x.name)||(x.finG&&hit(x.finG)));
    const end=finV.length?finHtml(t,finV,fin.length,isQ,finCards):'';
    if(!gs.length){if(!fin.length)return _list.apply(this,arguments);
      if(isQ&&finV.length&&!all.some(x=>hit(x.name)))return end;
      return (all.length?_list.call(this,t,Object.assign({},X,{[t]:all}),hit,empty):'<div class="ah-gempty">Tout est terminé, bravo !</div>')+end;}
    const sub=items=>{const Y=Object.assign({},X);Y[t]=items;return items.length?_list.call(this,t,Y,()=>true,empty):'';};
    let html='';let anyQ=false;
    if(!all.length&&!isQ&&gs.every(over))return '<div class="ah-gempty">Tout est terminé, bravo !</div>'+end;
    gs.forEach((g,gi)=>{
      if(over(g))return;
      const items=all.filter(x=>m[x.id]===g.id),nf=fin.filter(x=>m[x.id]===g.id).length,vis=hit(g.name)?items:items.filter(x=>hit(x.name));
      const q=!hit('\u0000');   /* recherche en cours ? (hit renvoie vrai pour tout quand il n'y a rien à chercher) */
      if(q&&!vis.length&&!hit(g.name))return;if(q)anyQ=true;
      const open=q||g.open!==false;
      html+=`<section class="ah-grp k134-dir k139-dir${open?' open':''}" data-dir="${g.id}" style="--dc:${esc(dcol(g,gi))}">
        <div class="ah-gh" data-ddrop="${g.id}" onclick="kcAhDirToggle('${t}','${g.id}')" role="button" tabindex="0">
          <span class="ms ah-chev">chevron_right</span><span class="ms ah-fold">${open?'folder_open':'folder'}</span>
          <b translate="no">${esc(g.name)}</b><em>${items.length}</em>${nf?`<span class="k163-nf" title="Dans « Terminés », en bas de la page"><i class="ms">check_circle</i>${nf} fini${nf>1?'s':''}</span>`:''}
          <button type="button" class="ah-mb" data-ahm="dir" data-id="${g.id}" aria-label="Options du dossier" title="Renommer ou supprimer le dossier"><span class="ms">more_horiz</span></button>
        </div>
        <div class="ah-gl" data-ddrop="${g.id}">${sub(vis).replace(/^<section class="ah-card ah-grid">/,'<section class="ah-grid">')||`<div class="ah-gempty">Dossier vide. Glisse ${t==='pdf'?'un PDF':'un cours'} ici, ou ⋯ → « Ranger dans un dossier ».</div>`}</div></section>`;
    });
    const loose=all.filter(x=>(!m[x.id]||!valid.has(m[x.id]))&&hit(x.name));
    html+=`<h2 class="ah-h2">Sans dossier</h2><div class="k134-loose" data-ddrop="">${loose.length?sub(loose):`<div class="ah-gempty">Tout est rangé.</div>`}</div>`;
    return html+end;
  };
}
/* menu ⋯ : « Ranger dans un dossier… » + menu des dossiers */
const _menuX=window.kcAhMenuX;
window.kcAhMenuX=function(k,id,b){
  const t=tab();
  if(k==='dir'){
    /* v163 : terminer (ou remettre) tous les cours du dossier */
    const A=window.kcAhData?window.kcAhData():{},mp=dmap(),In=(A[t]||[]).filter(x=>mp[x.id]===id).map(x=>x.id),todo=In.filter(i=>!finMap()[i]),w=t==='pdf'?'les PDF':'les cours';
    const fi=!In.length?[]:[todo.length?['task_alt',`Marquer ${w} comme finis`,()=>setFin(todo,true)]:['undo',`Remettre ${w} « pas finis »`,()=>setFin(In,false)]];
    window.kcAhMenu(b,[...fi,['edit','Renommer le dossier',()=>dirRename(t,id)],['palette','Couleur du dossier…',()=>setTimeout(()=>dirColor(t,id,b),0)],'-',['delete','Supprimer le dossier',()=>dirDelete(t,id),'bad']]);return;}
  if(typeof _menuX!=='function')return;
  const real=window.kcAhMenu;
  window.kcAhMenu=function(btn,items){
    const i=items.indexOf('-'),add=['drive_file_move','Ranger dans un dossier…',()=>moveMenu(t,id,btn)];
    const it=items.slice();if(i>=0)it.splice(i,0,add);else it.push(add);
    if(t!=='annales'){const f=!!finMap()[id];it.splice(1,0,[f?'undo':'task_alt',f?'Remettre « pas fini »':'Marquer comme fini',()=>setFin([id],!f)]);}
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
  if(!act.querySelector('.k134-newdir')){const b=D.createElement('button');b.className='btn btn-g k134-newdir';b.type='button';b.innerHTML='<span class="ms">create_new_folder</span>Nouveau dossier';b.onclick=()=>window.kcAhDirNew(t);act.insertBefore(b,act.querySelector('.btn-p')||null);}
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
