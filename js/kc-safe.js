/* kc-safe.js — v204 (26 déc. 2026) : SAUVEGARDES AUTOMATIQUES (« je veux que plus personne ne perde ses cours »)
   Base IndexedDB « kc-coffre » (jamais synchronisée ni exportée) :
   - snaps {id, at, why, n:{f,c,q,k,s,m}, h, z, d (JSON compressé {clé: texte}), im:[ids d'images]} ; imgs {id, v} : images des flashcards, une seule fois.
   Quand : une fois par jour, avant une connexion à un compte, avant une réception qui enlève des éléments, avant une suppression, « Tout supprimer » ou un import.
   Gardées : 10 jours, 10 autres, et toujours la plus complète.
   Restaurer AJOUTE ce qui manque, ne remplace et n'efface jamais rien.
   Si l'appli s'ouvre vide alors qu'une sauvegarde existe : on propose tout de suite de la remettre.
   Rappel « crée un compte » si de vrais cours ne sont que sur cet appareil. Les PDF n'y sont pas (trop lourds). */
(function(){
'use strict';
const D=document,W=window,DBN='kc-coffre';let LS;try{LS=W.localStorage;}catch(e){return;}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const said=(m,t)=>{if(typeof W.showNotif==='function')W.showNotif(m,t||'ok');};
const get=k=>{try{return LS.getItem(k);}catch(e){return null;}},put=(k,v)=>{try{LS.setItem(k,v);}catch(e){}};
const parse=(t,d)=>{try{return t?JSON.parse(t):d;}catch(e){return d;}},arr=v=>Array.isArray(v)?v:[],isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const raw=k=>{try{return typeof lsRaw==='function'?lsRaw(k):get(k);}catch(e){return null;}};
/* ce qui n'est pas du travail de l'étudiant : images d'habillage, caches, jetons, clés, ville (elle a ses propres sauvegardes) */
const OUT=/^(sp_|sb-|kineplus-auth|kp_sync_|kp_safe|kp_broken_|kc_lang|kimg_|__|lswt-|kp_wall_img|kp_vitrine|kp_avatar|kp_tr_|kp_kex|kp_music|kp_mes|kcu_city|kcu_resume_tmp)|_key$/;
const keys=()=>{try{return W.KStore&&KStore.keys?KStore.keys():Object.keys(LS);}catch(e){return Object.keys(LS);}};
const GR=[['cours','menu_book','Cours et questions',/^(kcu_f|kcu_sf|kcu_c|kcu_q|kcu_fiches|kcu_diff|kcu_qstats|kcu_fav|kcu_boycott|kcu_archived|kcu_kc)$/],
  ['fc','style','Flashcards',/^(kcu_concepts|kcu_cfol|kcu_flashcards|kcu_fc_spaced)$/],
  ['map','account_tree','Cartes mentales',/^(kcu_map|lmm_maps|kcu_mm$|kcu_dg$)/],
  ['etc','folder','Le reste (agenda, partiels, ateliers, statistiques…)',/./]];
const grOf=k=>GR.find(g=>g[3].test(k))[0];
const idOf=x=>isO(x)?(x.id!=null?String(x.id):x.ts!=null?'t'+x.ts:null):null;
const DICT=/^(kcu_diff|kcu_qstats|kcu_fc_spaced|kcu_fav|kcu_boycott|kcu_archived|kcu_kc|kcu_daily|kcu_dkind|kcu_weekly_h|kp_plans|kp_rp_log|kp_rp_st|kp_rp_x|kp_rp_xt|kp_pdf_kind|kp_ah_done|kp_favs|kp_ann_lk|kcu_sujets|kp_exo_lv|kp_exo_h|kp_exo_cit|kp_exo_cits|kp_copies|kp_papiers|kp_palais)$/;

/* ── la base ── */
let dbP=null;
function db(){return dbP||(dbP=new Promise((res,rej)=>{let r;try{r=indexedDB.open(DBN,1);}catch(e){rej(e);return;}
  r.onupgradeneeded=()=>{r.result.createObjectStore('snaps',{keyPath:'id'});r.result.createObjectStore('imgs',{keyPath:'id'});};
  r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbP=null;};res(d);};r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('base occupée'));}).catch(e=>{dbP=null;throw e;}));}
async function tx(st,mode,fn){const d=await db();return new Promise((res,rej)=>{const t=d.transaction(st,mode);let out;const q=fn(...[].concat(st).map(s=>t.objectStore(s)));if(q)q.onsuccess=()=>{out=q.result;};t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error||new Error('IndexedDB'));});}
const list=()=>tx('snaps','readonly',s=>s.getAll()).then(L=>(L||[]).sort((a,b)=>b.at-a.at));
async function zip(t){if(!W.CompressionStream)return {z:0,d:t};return {z:1,d:await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()};}
async function unzip(s){return parse(s.z?await new Response(new Blob([s.d]).stream().pipeThrough(new DecompressionStream('gzip'))).text():s.d,{});}
function hash(t){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return (a>>>0).toString(36)+(b>>>0).toString(36);}

/* ── compter (le cours d'exemple ne compte pas) ── */
function count(o){
  const g=k=>parse(o[k],null),C=arr(g('kcu_c')),demo=new Set(C.filter(c=>c&&c.demo).map(c=>c.id));
  return {c:C.filter(c=>c&&!c.demo).length,q:arr(g('kcu_q')).filter(q=>q&&!demo.has(q.courseId)).length,k:arr(g('kcu_concepts')).length+arr(g('kcu_flashcards')).length,
    s:arr(g('kcu_fiches')).filter(x=>x&&!demo.has(x.courseId)).length,m:arr(g('kcu_maps')).length};
}
const sum=n=>n?(n.c||0)+(n.q||0)+(n.k||0)+(n.s||0)+(n.m||0):0;
function here(){const o={};['kcu_c','kcu_q','kcu_concepts','kcu_flashcards','kcu_fiches','kcu_maps'].forEach(k=>{o[k]=raw(k);});return count(o);}
function txt(n){const p=(v,a,b)=>v?v+' '+(v>1?b:a):'';return [p(n.c,'cours','cours'),p(n.q,'question','questions'),p(n.k,'flashcard','flashcards'),p(n.s,'fiche','fiches'),p(n.m,'carte mentale','cartes mentales')].filter(Boolean).join(' · ');}

/* ── faire une sauvegarde ── */
let last=null,chain=Promise.resolve();
function collect(over){const o={};keys().forEach(k=>{if(OUT.test(k))return;const v=raw(k);if(v!=null&&v!=='[]'&&v!=='{}')o[k]=v;});return Object.assign(o,over||{});}
function snap(why,opt){
  opt=opt||{};let o;try{o=collect(opt.over);}catch(e){return Promise.resolve(null);}      /* lu tout de suite : l'état d'AVANT ce qui suit */
  const job=async()=>{
    const n=count(o);if(!sum(n))return null;
    const t=JSON.stringify(o,Object.keys(o).sort()),h=hash(t);
    const L=await list();if(L[0]&&L[0].h===h){last=L[0].at;return L[0].id;}
    const im=[...new Set((t.match(/kimg:[a-z0-9]+/g)||[]).map(x=>x.slice(5)))],known=new Set(await tx('imgs','readonly',s=>s.getAllKeys())||[]);
    const Z=await zip(t),id='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),rec={id,at:Date.now(),why:why||'jour',n,h,z:Z.z,d:Z.d,im};
    const add=im.filter(i=>!known.has(i)).map(i=>({id:i,v:get('kimg_'+i)})).filter(x=>x.v);
    await tx(['snaps','imgs'],'readwrite',(s,g)=>{s.put(rec);add.forEach(x=>g.put(x));});
    last=rec.at;await prune([rec].concat(L));return id;
  };
  const p=chain.then(job,job);chain=p.catch(e=>console.warn('[sauvegardes]',e));return p;
}
async function prune(L){
  const best=L.slice().sort((a,b)=>sum(b.n)-sum(a.n)||b.at-a.at)[0],keep=new Set([best&&best.id]);
  L.filter(x=>x.why==='jour').slice(0,10).concat(L.filter(x=>x.why!=='jour').slice(0,10)).forEach(x=>keep.add(x.id));
  const rm=L.filter(x=>!keep.has(x.id));if(!rm.length)return;
  const used=new Set();L.forEach(x=>{if(keep.has(x.id))(x.im||[]).forEach(i=>used.add(i));});
  const im=(await tx('imgs','readonly',s=>s.getAllKeys())||[]).filter(i=>!used.has(i));
  await tx(['snaps','imgs'],'readwrite',(s,g)=>{rm.forEach(x=>s.delete(x.id));im.forEach(i=>g.delete(i));});
}

/* ── ce qui manque ici, et le remettre ── */
function missing(o){
  const M={};                                                              /* groupe → {n, do:[fonctions]} */
  const add=(k,n,f)=>{const g=grOf(k),x=M[g]||(M[g]={n:0,do:[]});x.n+=n;x.do.push(f);};
  const now=Date.now();
  for(const k of Object.keys(o)){
    if(/^kcu_map_/.test(k)||k==='kcu_maps'||k==='kcu_maps_del'||OUT.test(k))continue;
    const old=parse(o[k],null),ct=raw(k),cur=parse(ct,null),empty=ct==null||ct===''||ct==='[]'||ct==='{}'||ct==='null';
    if(Array.isArray(old)&&old.length&&old.every(x=>idOf(x)!=null)&&(empty||(Array.isArray(cur)&&!/^kp_(?!exams_v2|resumes|ah_|qcm_f)/.test(k)))){
      const have=new Set(arr(cur).map(idOf)),L=old.filter(x=>!have.has(idOf(x))&&!x.demo);if(!L.length)continue;
      const main=/^(kcu_c|kcu_q|kcu_fiches|kcu_concepts|kcu_flashcards|kcu_partiels|kcu_mm|kcu_dg)$/.test(k)||grOf(k)==='etc';
      add(k,main?L.length:0,()=>LS.setItem(k,JSON.stringify(arr(parse(raw(k),[])).concat(L))));
    }else if(DICT.test(k)&&isO(old)&&(empty||isO(cur))){
      const L=Object.keys(old).filter(i=>!cur||!(i in cur));if(L.length)add(k,0,()=>LS.setItem(k,JSON.stringify(Object.assign({},old,parse(raw(k),{})))));
    }else if(empty&&o[k].length>4)add(k,/^(kcu_|kia)/.test(k)?1:0,()=>LS.setItem(k,o[k]));
  }
  const ix=arr(parse(o.kcu_maps,[])),have=new Set(arr(parse(get('kcu_maps'),[])).map(m=>m&&m.id)),L=ix.filter(m=>m&&m.id&&!have.has(m.id)&&o['kcu_map_'+m.id]);
  if(L.length)add('kcu_maps',L.length,()=>{L.forEach(m=>{if(get('kcu_map_'+m.id)==null)LS.setItem('kcu_map_'+m.id,o['kcu_map_'+m.id]);m.updated=now;});   /* date d'aujourd'hui : plus récente que la suppression */
    LS.setItem('kcu_maps',JSON.stringify(L.concat(arr(parse(get('kcu_maps'),[])))));const ids=new Set(L.map(m=>m.id)),t=arr(parse(get('kcu_maps_trash'),[]));if(t.some(x=>x&&x.m&&ids.has(x.m.id)))LS.setItem('kcu_maps_trash',JSON.stringify(t.filter(x=>!(x&&x.m&&ids.has(x.m.id)))));});
  return M;
}
async function restore(id,groups){
  const s=(await list()).find(x=>x.id===id);if(!s)throw new Error('Sauvegarde introuvable');
  await snap('avant');
  const o=await unzip(s),M=missing(o);
  W._kpImporting=true;                                                     /* la mémoire de la page est ancienne : elle ne doit rien réécrire */
  try{
    for(const i of s.im||[])if(get('kimg_'+i)==null){const g=await tx('imgs','readonly',q=>q.get(i));if(g&&g.v)LS.setItem('kimg_'+i,g.v);}
    for(const g of Object.keys(M))if(!groups||groups.includes(g))M[g].do.forEach(f=>f());
  }catch(e){W._kpImporting=false;throw e;}
  said('C’est revenu ! Rechargement…');
  setTimeout(()=>{if(W.KStore&&KStore.reload)KStore.reload();else location.reload();},800);
}

/* ── fenêtres ── */
const WHY={jour:'Sauvegarde du jour',compte:'Avant la connexion à un compte',sync:'Avant une mise à jour venue d’un autre appareil',sup:'Avant une suppression',avant:'Avant un remplacement'};
const when=t=>new Date(t).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
W.kcSafeOpen=async function(){
  if(!W.kcDlg)return;let L=[];try{L=await list();}catch(e){}
  W.kcDlg({icon:'history',title:'Sauvegardes automatiques',sub:'Retrouve un cours, des flashcards ou une carte qui a disparu',
    body:`<p class="ksy-p">Une copie de tes cours, questions, flashcards, fiches et cartes mentales est gardée sur cet appareil chaque jour, et avant chaque gros changement. Choisis une date : ce qui manque revient, et rien de ce que tu as aujourd’hui n’est remplacé.</p>
      ${L.length?L.map(s=>`<button type="button" class="ksy-ch" data-s="${s.id}"><span class="ms">${s.why==='jour'?'event_available':'history'}</span><span><b>${esc(when(s.at))}</b><small>${WHY[s.why]||''} · ${txt(s.n)}</small></span></button>`).join(''):'<div class="ksy-st"><span class="ms">hourglass_empty</span><span>Pas encore de sauvegarde : la première se fera quand tu auras un cours à toi.</span></div>'}
      <p class="ksy-p ksy-s">Les PDF n’y sont pas. Si tu changes d’appareil ou de navigateur, seul un compte garde tes cours.</p>`,
    foot:'<button class="btn btn-g" data-now><span class="ms">save</span>Sauvegarder maintenant</button><button class="btn btn-p" data-x>Fermer</button>',
    onOpen:bg=>bg.addEventListener('click',async e=>{
      if(e.target.closest('[data-now]')){try{said(await snap('jour')?'Sauvegarde faite':'Rien à sauvegarder pour l’instant');}catch(x){said('Sauvegarde impossible : '+x.message,'err');}W.kcSafeOpen();return;}
      const b=e.target.closest('[data-s]');if(b)pick(b.dataset.s);})});
};
async function pick(id){
  const s=(await list()).find(x=>x.id===id);if(!s)return;const M=missing(await unzip(s)),G=GR.filter(g=>M[g[0]]&&(M[g[0]].n||g[0]!=='etc'));
  const vis=G.filter(g=>M[g[0]].n);
  W.kcDlg({icon:'history',title:vis.length?'Que veux-tu retrouver ?':'Il ne manque rien',sub:when(s.at),
    body:vis.length?`${vis.map(g=>`<label class="ksy-ch"><input type="checkbox" value="${g[0]}" checked><span class="ms">${g[1]}</span><span><b>${g[2]}</b><small>${M[g[0]].n} élément${M[g[0]].n>1?'s':''} à remettre</small></span></label>`).join('')}<p class="ksy-p ksy-s">Ce que tu avais supprimé exprès depuis cette date revient aussi : tu pourras le supprimer de nouveau.</p>`
      :'<p class="ksy-p">Tout ce qui est dans cette sauvegarde est déjà sur cet appareil.</p>',
    foot:vis.length?'<button class="btn btn-g" data-bk>Retour</button><button class="btn btn-p" data-go><span class="ms">restore</span>Remettre</button>':'<button class="btn btn-p" data-bk>Retour</button>',
    onOpen:bg=>bg.addEventListener('click',async e=>{
      if(e.target.closest('[data-bk]')){W.kcSafeOpen();return;}
      const go=e.target.closest('[data-go]');if(!go)return;const L=[...bg.querySelectorAll('input:checked')].map(i=>i.value);if(!L.length){said('Coche au moins une ligne','err');return;}
      go.disabled=true;try{await restore(id,L);}catch(x){go.disabled=false;said('Impossible : '+x.message,'err');}})});
}

/* ── à l'ouverture : appli vide alors qu'une sauvegarde existe ── */
let asked=false;
async function check(){
  if(asked)return true;if(sum(here())||W._kpImporting)return false;
  const s=(await list()).sort((a,b)=>b.at-a.at)[0];if(!s||get('kp_safe_no')===s.id||!W.kcDlg||D.getElementById('kob')||asked)return asked;asked=true;
  W.kcDlg({icon:'history',title:'Tes cours ont disparu ?',sub:'Une sauvegarde existe sur cet appareil',
    body:`<p class="ksy-p">L’appli est vide, mais une copie a été gardée le <b>${esc(when(s.at))}</b> :</p><div class="ksy-st"><span class="ms">inventory_2</span><span>${txt(s.n)}</span></div>${(await list()).length>1?'<button type="button" class="ksy-bk" data-all><span class="ms">history</span>Voir les autres sauvegardes</button>':''}`,
    foot:'<button class="btn btn-g" data-no>Non, repartir de zéro</button><button class="btn btn-p" data-go><span class="ms">restore</span>Tout remettre</button>',
    onOpen:bg=>bg.addEventListener('click',async e=>{
      if(e.target.closest('[data-all]')){W.kcSafeOpen();return;}
      if(e.target.closest('[data-no]')){put('kp_safe_no',s.id);bg.querySelector('[data-x]').click();return;}
      const go=e.target.closest('[data-go]');if(go){go.disabled=true;try{await restore(s.id);}catch(x){go.disabled=false;said('Impossible : '+x.message,'err');}}})});
  return true;
}

/* ── rappel : cours gardés seulement ici, ou envoi bloqué ── */
function bar(ic,t,b,fn,k){
  if(D.querySelector('.ksy-ban')||(D.body.dataset.screen||'home')!=='home'||D.querySelector('.kc-dlg-bg,#kob'))return;
  const e=D.createElement('div');e.className='ksy-ban ksf-ban';e.innerHTML=`<span class="ms">${ic}</span><span>${t}</span><button type="button" class="btn btn-p btn-sm">${b}</button><button type="button" class="ksf-x" aria-label="Plus tard" title="Plus tard"><span class="ms">close</span></button>`;
  const bye=()=>{if(k==='kp_safe_gone')try{LS.removeItem(k);}catch(x){}else put(k,String(Date.now()));e.remove();};
  e.querySelector('.btn').onclick=()=>{bye();fn();};e.querySelector('.ksf-x').onclick=bye;D.body.appendChild(e);
}
const quiet=(k,d)=>Date.now()-(+get(k)||0)<d*864e5;
function goneBar(){const n=+get('kp_safe_gone')||0;if(!n)return false;const fin=()=>{try{LS.removeItem('kp_safe_gone');}catch(e){}};
  bar('history',`<b>${n} éléments ont été supprimés depuis un autre appareil.</b> Si ce n’est pas voulu, tu peux les retrouver.`,'Retrouver',()=>{fin();W.kcSafeOpen();},'kp_safe_gone');return true;}
function gone(n){put('kp_safe_gone',String(n));setTimeout(goneBar,1500);}
function remind(){
  const n=here();if(sum(n)<1)return;
  const u=W.kcSbUser&&W.kcSbUser(),tok=keys().some(k=>/^sb-.*auth|^kineplus-auth/.test(k)&&(get(k)||'').length>20);
  if(!u){if(!tok&&!quiet('kp_safe_ask',7)&&typeof W.socialOpenAuth==='function'&&(typeof socialConfigured!=='function'||socialConfigured()))
    bar('shield','<b>Tes cours sont seulement sur cet appareil.</b> Avec un compte gratuit, tu les retrouves partout, même si cet appareil les efface.','Créer un compte',()=>W.socialOpenAuth('signup'),'kp_safe_ask');return;}
  const S=W._kcSync;if(!S||!S.M)return;const D0=Object.values(S.DIRTY||{}),old=D0.length?Math.min(...D0):0;
  if(old&&Date.now()-old>864e5&&S.status().s==='err'&&!quiet('kp_safe_err',1))bar('sync_problem','<b>Tes derniers changements ne sont pas encore dans ton compte.</b>','Voir',()=>W.kcSyncOpen(),'kp_safe_err');
}

/* ── quand ── */
const dayK=()=>new Date().toDateString();
async function daily(){try{if(get('kp_safe_day')===dayK())return;const id=await snap('jour');if(id)put('kp_safe_day',dayK());}catch(e){console.warn('[sauvegardes]',e);}}
W.addEventListener('load',()=>{
  setTimeout(()=>{check().catch(()=>{});},3500);setTimeout(goneBar,5000);setTimeout(daily,15000);setTimeout(remind,20000);
  setInterval(()=>{if(D.visibilityState==='visible')daily();},36e5);
  /* le navigateur ne doit pas effacer les données tout seul (Firefox demanderait : on évite) */
  setTimeout(()=>{if(sum(here())&&W.KStore&&KStore.persist&&!/Firefox/.test(navigator.userAgent))KStore.persist();},9000);
  /* juste avant une suppression ou un remplacement */
  const wrap=(n,f)=>{const o=W[n];if(typeof o!=='function'||o._safe)return;const g=function(){try{f.apply(this,arguments);}catch(e){}return o.apply(this,arguments);};g._safe=1;W[n]=g;};
  wrap('clearAll',()=>snap('avant'));wrap('importData',()=>snap('avant'));
  let supAt=0;wrap('kcUndoOffer',u=>{if(Date.now()-supAt<600000||!u||!u.raw)return;supAt=Date.now();const o={};Object.keys(u.raw).forEach(k=>{if(u.raw[k]!=null)o[k]=u.raw[k];});snap('sup',{over:o});});
});
D.addEventListener('visibilitychange',()=>{if(D.visibilityState==='hidden'&&last&&Date.now()-last>2*36e5)snap('jour').catch(()=>{});});
W.kcSafe={gone,snap,list,missing,restore,check,here,remind,unzip,has:()=>list().then(L=>L.length>0,()=>false)};
})();
