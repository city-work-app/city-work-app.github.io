/* ═══════════ kc-themes-pdf.js — v233 (1er janv. 2027) : clic droit sur un thème du PDF ═══════════
   Bande des thèmes (.k90-tocb) du cours à côté d'un QCM et de Cours ↔ Annales : renommer, ajouter un thème que le site n'a pas vu,
   télécharger seulement ce thème, l'enlever de la liste, ou supprimer ses pages. Sur l'annale : renommer et télécharger.
   Les thèmes choisis à la main sont écrits sur la première page de chacun (P.pages[i].tm, lu par detect dans kc-pdf-sommaire.js) : plus rien n'est deviné ensuite.
   kcStudyPages(o) : « Organiser les pages » du cours affiché à côté du QCM (fenêtre de kc-mes-pdf.js), sans quitter le QCM.
   ═══════════ */
(function(){
'use strict';
const W=window,D=document,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=(t,k)=>{if(typeof W.showNotif==='function')W.showNotif(t,k||'ok');},mot=()=>W.kcMot?W.kcMot().s:'thème',V=()=>W._caView&&W._caView(),SP=()=>W.kcStudyProj;
const npg=n=>n+' page'+(n>1?'s':'');
const docOf=b=>b.closest('#kst')?'study':b.closest('#ca-scroll-annale')?'annale':'course';
const all=doc=>doc==='study'?SP().T:W._k90.CA.T;
const pages=doc=>doc==='study'?W._kstDebug.ST.rec.pages:V().P.pages;
const cur=doc=>{try{return W._k91.curP(doc)||1;}catch(e){return 1;}};
const nameOf=t=>t.title&&/^\S+ [\dIVXL–-]+$/.test(t.label||'')?t.label+' · '+t.title:t.label;
/* ── enregistrer la liste des thèmes ── */
async function write(doc,T){
  T=T.slice().sort((a,b)=>a.p-b.p);
  const put=L=>{L.forEach((p,i)=>{if(p&&p.tm)delete p.tm;});T.forEach(t=>{const o={u:1};['n','n2','label','title','x','who','flat','add'].forEach(k=>{if(t[k]!=null)o[k]=t[k];});if(!L[t.p-1])L[t.p-1]={};L[t.p-1].tm=o;});};
  if(doc==='study')return SP().themes(put);
  put(V().P.pages);V().P.temaR=null;await W._caEngine.flush();W.kcTocDrop();
}
const guard=f=>Promise.resolve().then(f).catch(e=>{console.error('[themes-pdf]',e);say('Impossible : '+(e&&e.message||e),'err');});
async function rename(doc,t){
  const was=doc==='annale'?String((V().P.secs||[]).find(s=>s.i===t.si).title||t.label):nameOf(t),n=await W.kcPrompt('Nouveau titre',was);if(!n||!n.trim()||n.trim()===was)return;const v=n.trim().slice(0,120);
  if(doc==='annale'){const s=V().P.secs.find(s=>s.i===t.si);s.title=v;s.un=1;await W._caEngine.flush();if(W._caApi.render)W._caApi.render();D.dispatchEvent(new CustomEvent('ca-secs'));say('Titre changé');return;}
  const m=/^\S+\s+(\d{1,2})\b/.exec(v);await write(doc,all(doc).map(x=>x.p===t.p?Object.assign({},x,{label:v,title:'',flat:null,n:m?+m[1]:x.n}):x));say('Titre changé');
}
function add(doc){
  const n=pages(doc).length,c=cur(doc),M=mot();
  W.kcDlg({title:'Ajouter un '+M,icon:'add',sub:'Il commence à la page choisie et va jusqu’au suivant.',body:`<div class="kp5-f"><label>Titre<input class="fi" id="k233-n" maxlength="120" autocomplete="off"></label><label>Première page (1 à ${n})<input class="fi" id="k233-p" type="text" inputmode="numeric" maxlength="5" value="${c}"></label></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Ajouter</button>',onOpen(b){setTimeout(()=>b.querySelector('#k233-n').focus(),60);},
    onOk(b){const v=b.querySelector('#k233-n').value.trim(),p=+b.querySelector('#k233-p').value;if(!v){say('Écris un titre','err');return false;}if(!(p>=1&&p<=n&&p%1===0)){say(`La page va de 1 à ${n}`,'err');return false;}
      const T=all(doc),o=T.find(t=>t.p===p);if(o){say(`« ${o.label} » commence déjà à la page ${p}. Renomme-le, ou choisis une autre page`,'err');return false;}
      const m=/^\S+\s+(\d{1,2})\b/.exec(v);guard(async()=>{await write(doc,T.concat({p,label:v,title:'',n:m?+m[1]:null,x:1,add:1}));say(`« ${v} » ajouté, page ${p}`);if(doc==='study')W.kcStudyGoPage(p);});}});
}
async function drop(doc,t){
  const T=all(doc);if(T.length<3){say('Il faut garder au moins deux '+(W.kcMot?W.kcMot().p:'thèmes')+' dans la liste','info');return;}
  await write(doc,T.filter(x=>x.p!==t.p));say(`« ${t.label} » n’est plus dans la liste. Ses pages sont toujours là`);
}
async function down(doc,T,i){
  const r=W._k96.range(T,i,doc),L=[];for(let p=r[0];p<=r[1];p++)L.push(p);say(`Je prépare « ${T[i].label} » (${npg(L.length)})…`,'info');
  W._k96.save(await W._k96.build(doc,L,()=>{}),nameOf(T[i]));say('Téléchargé : '+npg(L.length));
}
function delPages(doc,r){
  if(doc==='study')return W.kcStudyPages({del:r});
  W._k91.edMode(null);return W.kcPdfPages(V().P.id,{del:r});
}
/* ── organiser les pages, à côté du QCM ── */
W.kcStudyPages=function(o){return guard(async()=>{
  if(!SP().ok){say('Ouvre d’abord le PDF du cours','err');return;}
  const K=W._k91;if(K.ED.on)K.edMode(null);const P=await SP().proj();if(!P){say('Ce cours n’est plus sur cet appareil','err');return;}
  const c=cur('study');
  await W.kcPdfPages(P.id,Object.assign({P,T:SP().T.slice(),cur:c,after:o&&o.del?0:c,save:(Q,to)=>SP().save(Q,to),done:to=>SP().reload((to[c]||{}).n||c),go:p=>W.kcStudyGoPage(p,false)},o||{}));
});};
/* ── le menu ── */
D.addEventListener('contextmenu',e=>{
  const b=e.target.closest&&e.target.closest('.k90-tocb[data-k90="go"]');if(!b||e.shiftKey||!W.kcMenuAt||!W._k96)return;
  const doc=docOf(b),T=W._k96.themesOf(doc),i=+b.dataset.i,t=T[i];if(!t)return;e.preventDefault();e.stopPropagation();
  D.querySelectorAll('#k96-tip').forEach(x=>x.remove());
  const r=W._k96.range(T,i,doc),n=r[1]-r[0]+1,M=mot();
  W.kcMenuAt(e.clientX,e.clientY,[{l:'Modifier le titre',ic:'edit',f:()=>guard(()=>rename(doc,t))}].concat(
    doc==='annale'?[{l:`Télécharger ce ${M}`,ic:'download',k:npg(n),f:()=>guard(()=>down(doc,T,i))}]:
    [{l:`Ajouter un ${M}`,ic:'add',f:()=>add(doc)},{l:`Télécharger ce ${M}`,ic:'download',k:npg(n),f:()=>guard(()=>down(doc,T,i))},'-',
     {l:'Enlever de la liste',ic:'playlist_remove',f:()=>guard(()=>drop(doc,t))},{l:'Supprimer ses pages',ic:'delete',k:npg(n),f:()=>delPages(doc,r)}]));
},true);
})();
