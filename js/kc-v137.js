/* kc-v137.js — v137 (11 déc. 2026)
   1. Affichage des QCM au choix (réglage kp_qview, fenêtre « Réviser » + bouton dans l'en-tête du quiz) :
      - « one »   : une question à la fois (comme avant) ;
      - « grid »  : une à la fois, réponses en 2 colonnes (moins de place, plus lisible sur grand écran) ;
      - « list »  : toutes les questions à la suite, on coche et on descend (correction tout de suite) ;
      - « sheet » : feuille d'examen, toutes les questions à la suite, correction à la fin (« Corriger ma copie »).
      Le moteur ne change pas : en liste, la question répondue est déplacée à la place session.answers.length dans
      session.qs → session.answers[i] correspond toujours à session.qs[i] (reprise, résultats, retour à « une par une »).
   2. « Seulement mes favoris » dans la fenêtre Réviser (filtre de _getFilteredBlockQs).
   3. Combien de fois le QCM a été fini (« 2e fois ») : fenêtre Réviser + badge dans le quiz
      (= nombre minimum de fois où chaque question du cours a été faite, diffData[id].attempts). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notif=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const LSs=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const inQuiz=()=>document.body.dataset.screen==='quiz';
const sess=()=>G('session',null);
function wrapFn(name,after,before){
  (function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}if(f['_k137_'+name])return;
    const g=function(){if(before)try{before.apply(this,arguments);}catch(e){console.warn(name,e);}const r=f.apply(this,arguments);if(after)try{after.call(this,r,arguments);}catch(e){console.warn(name,e);}return r;};
    g['_k137_'+name]=true;Object.keys(f).forEach(k=>{g[k]=f[k];});window[name]=g;})();
}

/* ═════════════ 3. combien de fois ═════════════ */
function passes(qs){
  const dd=G('diffData',{})||{},boy=G('boycottedQuestions',{})||{};let m=Infinity,n=0;
  (qs||[]).forEach(q=>{if(!q||boy[q.id])return;n++;const a=(dd[q.id]&&dd[q.id].attempts)|0;if(a<m)m=a;});
  return n?m:0;
}
window.kcPasses=passes;
const ord=n=>n===1?'1re':n+'e';

/* ═════════════ 1. affichage ═════════════ */
const VIEWS=[['one','crop_portrait','Une par une','Une question à la fois'],['grid','grid_view','Réponses en grille','Une à la fois, réponses sur 2 colonnes'],
  ['list','view_agenda','Liste à faire défiler','Tout à la suite, corrigé à chaque réponse'],['sheet','assignment','Feuille d’examen','Tout à la suite, corrigé à la fin']];
const view=()=>{const v=LSg('kp_qview','one');return VIEWS.some(x=>x[0]===v)?v:'one';};
const S={on:false,mode:null,order:[],pick:{},done:false,t:0,ses:null};
const kq=()=>document.querySelector('#screen-quiz .kq');
const listable=s=>s&&s.qs&&s.qs.length&&!s.isSurvival;

function applyView(){
  const k=kq();if(!k)return;const s=sess(),v=view();
  k.classList.toggle('k137-grid',v==='grid');
  if((v==='list'||v==='sheet')&&inQuiz()&&listable(s)){
    if(!S.on||S.ses!==s||S.mode!==v)enterList(v);
  }else if(S.on)leaveList();
  headBtn();
}
function enterList(v){
  const s=sess();if(!listable(s))return;
  const keep=S.on&&S.ses===s;
  S.on=true;S.mode=v;S.ses=s;S.t=Date.now();
  if(!keep){S.pick={};S.done=false;S.order=s.qs.slice();}
  /* les questions déjà répondues restent visibles telles quelles */
  else{s.qs.forEach(q=>{if(!S.order.includes(q))S.order.push(q);});S.order=S.order.filter(q=>s.qs.includes(q));}
  const k=kq();if(!k)return;k.classList.add('k137-lst');
  let box=$('k137-L');if(!box){box=document.createElement('div');box.id='k137-L';box.className='k137-L';const col=k.querySelector('.kq-col');col.appendChild(box);
    box.addEventListener('click',onClick);}
  renderList();
  const first=firstOpen();if(first>0)setTimeout(()=>scrollToCard(first,false),60);
  else{const m=k.querySelector('.kq-main');if(m)m.scrollTop=0;window.scrollTo(0,0);}
}
function leaveList(){
  S.on=false;const k=kq();if(k)k.classList.remove('k137-lst');const b=$('k137-L');if(b)b.innerHTML='';
}
const ansOf=q=>{const s=sess();if(!s)return null;const i=s.qs.indexOf(q);return i>=0&&i<s.answers.length?s.answers[i]:null;};
function firstOpen(){const s=sess();for(let i=0;i<S.order.length;i++){if(!ansOf(S.order[i]))return i;}return -1;}
const L='ABCDEFGH';
function cardHTML(q,i){
  const a=ansOf(q),sheet=S.mode==='sheet',fav=typeof isFavorite==='function'&&isFavorite(q.id);
  const pk=S.pick[q.id];const show=a&&(!sheet||S.done);
  const opts=(q.answers||[]).map((t,o)=>{let c='';
    if(show&&!a.skipped){if(o===q.correct)c=o===a.chosenIdx?'ok':'rev';else if(o===a.chosenIdx)c='bad';}
    else if(show&&a.skipped&&o===q.correct)c='rev';
    else if(sheet&&!S.done&&pk===o)c='sel';
    return `<button type="button" class="k137-o ${c}" data-o="${o}"${show?' disabled':''}><b>${L[o]||o+1}</b><span>${t}</span>${c==='ok'||c==='rev'?'<span class="ms k137-oi">check_circle</span>':c==='bad'?'<span class="ms k137-oi">cancel</span>':''}</button>`;}).join('');
  const st=show?(a.skipped?'skip':a.correct?'good':'wrong'):sheet&&pk!=null?'picked':'';
  return `<section class="k137-q ${st}" data-i="${i}" id="k137-q-${i}">
    <div class="k137-qh"><span class="k137-n">${i+1}</span><div class="k137-qt" translate="no">${esc(q.question)}</div>
      <button type="button" class="k137-fav${fav?' on':''}" data-fav="${i}" title="${fav?'Retirer des favoris':'Ajouter aux favoris'}" aria-label="Favori"><span class="ms${fav?' f':''}">star</span></button></div>
    <div class="k137-os" translate="no">${opts}</div>
    ${show&&q.expl?`<div class="k137-ex"><span class="ms">lightbulb</span><span>${q.expl}</span></div>`:''}
    ${show&&a.skipped?'<div class="k137-sk">Sans réponse</div>':''}
  </section>`;
}
function footHTML(){
  const s=sess(),n=S.order.length,done=s?s.answers.filter(a=>a&&!a.skipped).length:0;
  if(S.mode==='sheet'&&!S.done){const p=Object.keys(S.pick).length;
    return `<div class="k137-foot"><span>${p} / ${n} réponse${p>1?'s':''} cochée${p>1?'s':''}</span><button type="button" class="btn btn-p" data-k137="fix"><span class="ms">fact_check</span>Corriger ma copie</button></div>`;}
  const all=s&&s.answers.length>=n;
  return `<div class="k137-foot${all?' all':''}"><span>${done} / ${n} répondue${done>1?'s':''}${s?' · '+s.correct+' juste'+(s.correct>1?'s':''):''}</span><button type="button" class="btn btn-p" data-k137="end"><span class="ms">flag</span>${all?'Voir les résultats':'Terminer'}</button></div>`;
}
function renderList(){
  const b=$('k137-L');if(!b)return;
  b.innerHTML=`<div class="k137-top"><span class="ms">${S.mode==='sheet'?'assignment':'view_agenda'}</span><span>${S.mode==='sheet'?'<b>Feuille d’examen</b> · coche tes réponses, la correction arrive à la fin':'<b>Liste</b> · coche, la correction s’affiche, puis descends à la suivante'}</span></div>`
    +S.order.map(cardHTML).join('')+footHTML();
  prog();
}
function reCard(i){const el=$('k137-q-'+i);if(!el)return;const t=document.createElement('div');t.innerHTML=cardHTML(S.order[i],i);el.replaceWith(t.firstElementChild);
  const f=document.querySelector('#k137-L .k137-foot');if(f){const t2=document.createElement('div');t2.innerHTML=footHTML();f.replaceWith(t2.firstElementChild);}prog();}
function prog(){
  const s=sess();if(!s)return;const n=s.qs.length,a=s.answers.length;
  const bar=$('qprog');if(bar)bar.style.width=(S.mode==='sheet'&&!S.done?Object.keys(S.pick).length:a)/n*100+'%';
  const qn=$('qn');if(qn)qn.textContent=(S.mode==='sheet'&&!S.done?Object.keys(S.pick).length:a)+' / '+n;
  const sc=$('qsc');if(sc)sc.textContent=S.mode==='sheet'&&!S.done?'correction à la fin':s.correct+' bonne'+(s.correct>1?'s':'');
}
function scrollToCard(i,smooth){const el=$('k137-q-'+i);if(el)el.scrollIntoView({block:'center',behavior:smooth===false?'auto':'smooth'});}
/* enregistre une réponse exactement comme selAns (sans toucher à l'affichage « une par une ») */
function record(q,oi,secs){
  const s=sess();if(!s)return null;
  const k=s.answers.length,i=s.qs.indexOf(q);if(i<0||i<k)return null;
  if(i!==k){const t=s.qs[k];s.qs[k]=q;s.qs[i]=t;}
  s.cur=k;
  const skipped=oi<0,ok=!skipped&&oi===q.correct;
  if(ok)s.correct++;
  const a={q,chosenIdx:oi,correct:ok,skipped,timeSpent:secs};s.answers.push(a);
  if(!skipped){try{kcCountAnswer(a);}catch(e){}try{recordAnswer(q.id,ok,secs);}catch(e){}}
  s.cur=Math.min(s.answers.length,s.qs.length-1);
  return a;
}
function persist(){try{saveAll();}catch(e){}try{saveResumeSession();}catch(e){}}
function onClick(e){
  const s=sess();if(!s)return;
  const fv=e.target.closest('[data-fav]');
  if(fv){const q=S.order[+fv.dataset.fav];if(q&&typeof toggleFavorite==='function'){toggleFavorite(q.id);reCard(+fv.dataset.fav);}return;}
  const act=e.target.closest('[data-k137]');
  if(act){if(act.dataset.k137==='end')finish();else if(act.dataset.k137==='fix')correct();return;}
  const o=e.target.closest('.k137-o');if(!o||o.disabled)return;
  const card=o.closest('.k137-q'),i=+card.dataset.i,q=S.order[i],oi=+o.dataset.o;
  if(S.mode==='sheet'){if(S.done)return;if(S.pick[q.id]===oi)delete S.pick[q.id];else S.pick[q.id]=oi;reCard(i);
    if(S.pick[q.id]!=null)nextOpen(i,true);return;}
  if(ansOf(q))return;
  const secs=Math.max(1,Math.min(600,Math.round((Date.now()-S.t)/1000)));S.t=Date.now();
  if(!record(q,oi,secs))return;
  persist();reCard(i);follow();
  nextOpen(i,false);
}
function nextOpen(i,sheet){
  let j=-1;for(let x=i+1;x<S.order.length;x++){const q=S.order[x];if(sheet?S.pick[q.id]==null:!ansOf(q)){j=x;break;}}
  if(j<0)j=firstOpen();
  if(LSg('kp_qview_auto','1')==='0')return;
  if(j>=0&&j!==i)setTimeout(()=>scrollToCard(j),sheet?250:700);
  else if(j<0)setTimeout(()=>{const f=document.querySelector('#k137-L .k137-foot');if(f)f.scrollIntoView({block:'center',behavior:'smooth'});},600);
}
/* panneau « cours à côté » : suit la dernière question répondue */
function follow(){try{if(typeof window.kcStudyFollow==='function')window.kcStudyFollow();}catch(e){}}
async function correct(){
  const s=sess();if(!s)return;const miss=S.order.filter(q=>S.pick[q.id]==null).length;
  if(miss&&typeof kcConfirm==='function'&&!(await kcConfirm(`${miss} question${miss>1?'s':''} sans réponse (${miss>1?'compteront comme fausses':'comptera comme fausse'}). Corriger quand même ?`,{ok:'Corriger'})))return;
  const per=Math.max(1,Math.min(600,Math.round((Date.now()-S.t)/1000/Math.max(1,S.order.length))));
  S.order.forEach(q=>{if(!ansOf(q))record(q,S.pick[q.id]!=null?S.pick[q.id]:-1,per);});
  S.done=true;persist();renderList();
  const b=$('k137-L');if(b){const r=document.createElement('div');r.className='k137-score';const n=s.qs.length;
    r.innerHTML=`<b>${s.correct} / ${n}</b><span>${Math.round(s.correct/n*20*10)/10} / 20 · les bonnes réponses sont en vert</span>`;b.insertBefore(r,b.children[1]);}
  const m=kq()&&kq().querySelector('.kq-main');(m||window).scrollTo({top:0,behavior:'smooth'});
}
async function finish(){
  const s=sess();if(!s)return;const left=s.qs.length-s.answers.length;
  if(left>0&&typeof kcConfirm==='function'&&!(await kcConfirm(`Il reste ${left} question${left>1?'s':''} sans réponse. Terminer quand même ?`,{ok:'Terminer'})))return;
  S.order.forEach(q=>{if(!ansOf(q))record(q,-1,0);});
  s.cur=s.qs.length-1;leaveList();
  if(typeof endSession==='function')endSession();
}
/* clavier : 1–5 / Q S D F = répondre à la première question sans réponse ; Entrée = descendre */
window.addEventListener('keydown',e=>{
  if(!S.on||!inQuiz()||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(document.querySelector('.kc-dlg-bg.open,.mdbg.open'))return;
  const map={'1':0,'2':1,'3':2,'4':3,'5':4,q:0,s:1,d:2,f:3,a:0,z:1,e:2,r:3};const k=e.key.toLowerCase();
  if(k in map||k==='enter'||k===' '||k==='arrowleft'||k==='arrowright'){
    e.preventDefault();e.stopImmediatePropagation();
    const i=S.mode==='sheet'?S.order.findIndex(q=>S.pick[q.id]==null):firstOpen();
    if(k==='enter'||k===' '){if(i>=0)scrollToCard(i);return;}
    if(!(k in map)||i<0)return;
    const b=document.querySelector(`#k137-q-${i} .k137-o[data-o="${map[k]}"]`);if(b)b.click();
  }
},true);

/* ── bouton dans l'en-tête du quiz ── */
function headBtn(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t)return;
  let b=$('k137-vb');
  if(!b){b=document.createElement('button');b.type='button';b.id='k137-vb';b.className='kq-ib';b.setAttribute('aria-label','Affichage des questions');
    b.addEventListener('click',e=>{e.stopPropagation();viewMenu(b);});
    const pal=t.querySelector('[onclick^="kcColorsOpen"]');if(pal)t.insertBefore(b,pal);else t.prepend(b);}
  const v=VIEWS.find(x=>x[0]===view());b.innerHTML=`<span class="ms">${v[1]}</span>`;b.title='Affichage : '+v[2]+' (cliquer pour changer)';
}
function setView(v){
  const s=sess();
  if(S.on&&S.mode==='sheet'&&!S.done&&v!=='sheet'&&Object.keys(S.pick).length){notif('Corrige d’abord ta copie (ou garde la feuille d’examen)','err');return;}
  LSs('kp_qview',v);
  if(inQuiz()&&s&&(v==='one'||v==='grid')&&S.on){leaveList();
    if(s.answers.length>=s.qs.length){s.cur=s.qs.length-1;}else s.cur=s.answers.length;
    if(typeof renderQ==='function')renderQ();}
  applyView();
  if(s&&s.isSurvival&&(v==='list'||v==='sheet'))notif('Le mode Survie reste une question à la fois','ok');
}
function viewMenu(b){
  if(typeof window.kcAhMenu!=='function')return;
  const cur=view();
  window.kcAhMenu(b,VIEWS.map(x=>[x[0]===cur?'radio_button_checked':x[1],x[2]+(x[0]===cur?' ✓':''),()=>setView(x[0])]));
}

/* ═════════════ 2 + 1. fenêtre « Réviser » : favoris + affichage + « déjà fait N fois » ═════════════ */
const FAV={on:false};
function favIn(qs){return typeof isFavorite==='function'?(qs||[]).filter(q=>isFavorite(q.id)):[];}
function modalExtras(){
  const m=$('modal-blocks');if(!m)return;
  const opts=m.querySelector('.mb3-opts');if(!opts)return;
  let row=$('k137-fav-row');
  if(!row){row=document.createElement('label');row.className='mb3-opt';row.id='k137-fav-row';
    row.innerHTML=`<span class="mb3-oic"><span class="ms f" style="color:#f5c518">star</span></span><span class="mb3-ot"><b>Seulement mes favoris</b><small id="k137-fav-sub"></small></span>
      <span class="mb2-sw"><input type="checkbox" id="k137-fav-sw" role="switch" aria-label="Seulement les questions en favori"><span class="mb2-sw-track"><span class="mb2-sw-knob"></span></span></span>`;
    opts.appendChild(row);
    row.querySelector('input').addEventListener('change',e=>{FAV.on=e.target.checked;if(typeof window._updateDiffCount==='function')window._updateDiffCount();});}
  let vr=$('k137-view');
  if(!vr){vr=document.createElement('div');vr.id='k137-view';vr.className='k137-view';
    opts.after(vr);
    vr.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;LSs('kp_qview',b.dataset.v);paintView();});}
  paintView();
  const qs=window._blockQs||[],nf=favIn(qs).length;
  FAV.on=false;const sw=$('k137-fav-sw');if(sw)sw.checked=false;
  row.hidden=!nf;const sub=$('k137-fav-sub');if(sub)sub.textContent=nf+' question'+(nf>1?'s':'')+' en favori ici';
  /* déjà fait N fois */
  let pc=$('k137-pass-m');const p=passes(qs);
  const host=m.querySelector('.mb2-head');
  if(host){if(!pc){pc=document.createElement('div');pc.id='k137-pass-m';pc.className='k137-pass-m';host.appendChild(pc);}
    pc.hidden=!p;if(p)pc.innerHTML=`<span class="ms">replay</span>Déjà fini ${p} fois · ce sera ta <b>${ord(p+1)} fois</b>`;}
}
function paintView(){const vr=$('k137-view');if(!vr)return;const v=view();
  vr.innerHTML=`<div class="mb3-sec">Affichage des questions</div><div class="k137-vs">${VIEWS.map(x=>`<button type="button" data-v="${x[0]}" class="${x[0]===v?'on':''}" title="${esc(x[3])}"><span class="ms">${x[1]}</span><b>${esc(x[2])}</b><small>${esc(x[3])}</small></button>`).join('')}</div>`;}
wrapFn('_initBlocksModal',()=>{setTimeout(modalExtras,0);});
(function(){const w=()=>{const f=window._getFilteredBlockQs;if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k137f)return;
  const g=function(){const r=f.apply(this,arguments);return FAV.on&&Array.isArray(r)?r.filter(q=>isFavorite(q.id)):r;};g._k137f=true;window._getFilteredBlockQs=g;};w();})();
(function(){const w=()=>{const f=window._updateDiffCount;if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k137f)return;
  const g=function(){const r=f.apply(this,arguments);try{if(FAV.on&&window._blockQs){const sel=typeof _getSelectedDiffs==='function'?_getSelectedDiffs():[];
    const n=window._blockQs.filter(q=>{let d=getDiff(q.id);if(d==='acquired')d='easy';return sel.includes(d)&&isFavorite(q.id);}).length;
    const go=$('mb2-go-n');if(go)go.textContent=n+' question'+(n>1?'s':'');const el=$('blocks-diff-count');if(el)el.textContent=n+' en favori';}}catch(e){}return r;};
  g._k137f=true;window._updateDiffCount=g;};w();})();

/* ═════════════ branchements ═════════════ */
let ROUND=0;
wrapFn('launchS',()=>{
  const s=sess();ROUND=s&&s.qs?passes(s.qs)+1:0;
  S.on=false;S.ses=null;const k=kq();if(k)k.classList.remove('k137-lst');
  setTimeout(applyView,120);
},()=>{});
wrapFn('renderQ',()=>{
  headBtn();
  const s=sess(),bd=$('qbadges');
  if(bd&&ROUND>=2&&s&&!s.isSurvival&&!bd.querySelector('.k137-round'))bd.insertAdjacentHTML('beforeend',`<span class="badge-pill k137-round" title="Tu as déjà fini ces questions ${ROUND-1} fois"><span class="ms">replay</span>${ord(ROUND)} fois</span>`);
  if(S.on&&s&&S.ses===s){const k=kq();if(k&&!k.classList.contains('k137-lst'))k.classList.add('k137-lst');}
});
wrapFn('endSession',null,()=>{if(S.on)leaveList();});
new MutationObserver(()=>{if(!inQuiz()&&S.on)leaveList();else if(inQuiz())setTimeout(applyView,60);}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
window.kcQView={get:view,set:setView,S};
})();
