/* kc-affichage-qcm.js — v137 (11 déc. 2026)
   1. Affichage des QCM au choix (réglage kp_qview, fenêtre « Réviser » + bouton dans l'en-tête du quiz) :
      - « one »   : une question à la fois (comme avant) ;
      - « grid »  : une à la fois, réponses en 2 colonnes (moins de place, plus lisible sur grand écran) ;
      - « list »  : toutes les questions à la suite, on coche et on descend (correction tout de suite) ;
      - « sheet » : feuille d'examen, toutes les questions à la suite, correction à la fin (« Corriger ma copie »).
      Le moteur ne change pas : en liste, la question répondue est déplacée à la place session.answers.length dans
      session.qs → session.answers[i] correspond toujours à session.qs[i] (reprise, résultats, retour à « une par une »).
      v145 : QUAND être corrigé (kp_qcorr, WHENS) = « now » à chaque réponse, « theme » à la fin de chaque thème, « end » à la fin de tout ;
      vaut pour les 4 affichages. « list » = défiler + now, « sheet » = défiler + theme / end. À tout moment : « Me corriger » (chooser → fixSet → noteDlg).
      En « une par une », la réponse est enregistrée tout de suite mais cachée tant que answers[i]._shown est faux (kcHold / quiz-cobalt.js).
      S.focus = question touchée → le panneau du cours la suit (kcQView.focus, kc-study.js).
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
  ['list','view_agenda','Liste à faire défiler','Tout à la suite, corrigé à chaque réponse'],['sheet','assignment','Feuille d’examen','Tout à la suite, corrigé plus tard']];
const QVK=()=>window.kcPhone&&kcPhone()?'kp_qview_m':'kp_qview';   /* v177 : affichage du téléphone à part */
const view=()=>{const v=LSg(QVK(),'one');return VIEWS.some(x=>x[0]===v)?v:'one';};
const WHENS=[['now','bolt','À chaque réponse'],['theme','bookmark','À la fin de chaque thème'],['end','flag','À la fin de tout']];
/* v223 : un seul thème dans ce QCM (ou choisi dans la fenêtre « Réviser ») → tout ce qui parle de « chaque thème » n'a pas de sens : le choix disparaît, et un réglage « à la fin de chaque thème » gardé d'avant vaut « à la fin » */
const oneT=()=>{const s=inQuiz()?sess():null,m=$('modal-blocks'),Q=s?s.qs:m&&m.classList.contains('open')?window._blockQs:null;if(!Q||!Q.length)return false;const c=Q[0].courseId;return Q.every(q=>q.courseId===c);};
window.kcOneTheme=oneT;
const whens=()=>oneT()?[WHENS[0],['end','flag','À la fin']]:WHENS;
const when=()=>{const v=view(),w=LSg('kp_qcorr','');if(v==='list')return 'now';if(v==='sheet')return w==='theme'&&!oneT()?'theme':'end';return w==='theme'&&oneT()?'end':w==='theme'||w==='end'?w:'now';};
/* corrigé plus tard en « une par une » / « grille » ? (l'examen blanc a ses propres règles) */
const hold=s=>!!(s&&s.qs&&!s.isAnnales&&!s.isSurvival&&!s.smart&&when()!=='now');
window.kcHold=hold;
const pl=(n,w)=>n+' '+w+(n>1?'s':'');
const fr2=x=>String(Math.round(x*100)/100).replace('.',',');
const fr=x=>String(Math.round(x*10)/10).replace('.',',');
/* v146 : mode examen (session.pen = points perdus par erreur ; sans réponse = 0) */
const pen=()=>{const s=sess();return s&&s.pen!=null?+s.pen:0;};
const ko=A=>A.filter(a=>a&&!a.correct&&!a.skipped).length;
const pts=A=>A.filter(a=>a&&a.correct).length-ko(A)*pen();
const noteOf=(A,n)=>{n=n||A.length;return n?Math.max(0,pts(A))/n*20:0;},note20=(A,n)=>kc10(noteOf(A,n));
const bar=()=>pen()?`<b>+1</b> juste, <b>−${String(pen()).replace('.',',')}</b> faux, <b>0</b> sans réponse`:'';
const S={on:false,mode:null,order:[],pick:{},done:false,t:0,ses:null,focus:null};
const exam=s=>!!(s&&s.exam);
const cname=id=>{const c=(G('courses',[])||[]).find(x=>x.id===id);return c?c.name:'Sans thème';};
const openPicks=()=>S.order.filter(q=>S.pick[q.id]!=null&&!ansOf(q));
const left=()=>S.order.filter(q=>!ansOf(q));
const kq=()=>document.querySelector('#screen-quiz .kq');
const listable=s=>s&&s.qs&&s.qs.length&&!s.isSurvival;

function applyView(){
  const k=kq();if(!k)return;const s=sess();let v=view();if(v==='list'&&s&&s.isAnnales)v='sheet';   /* examen : jamais corrigé pendant l'épreuve */
  k.classList.toggle('k137-grid',v==='grid');
  if((v==='list'||v==='sheet')&&inQuiz()&&listable(s)){
    if(!S.on||S.ses!==s||S.mode!==v)enterList(v);
  }else if(S.on)leaveList();
  headBtn();
}
/* reprise : les questions déjà répondues sont devant → on remet l'ordre d'origine (sauf ordre aléatoire) */
function natural(s){
  const n=s.answers.length,o=s.qs.slice();if(!n||n>=o.length-1&&n<o.length)return o;
  const T=o.slice(n===o.length?0:n),ok=k=>{for(let i=1;i<T.length;i++)if(k(T[i])<k(T[i-1]))return false;return true;};
  if(window.kcOrder){const L=window.kcOrder(o),m=new Map(L.map((q,i)=>[q,i]));if(ok(q=>m.get(q)))return L;}   /* v147 : ordre du PDF */
  const ix=new Map((G('questions',[])||[]).map((q,i)=>[q.id,i])),k=q=>ix.has(q.id)?ix.get(q.id):1e9;
  return ok(k)?o.sort((x,y)=>k(x)-k(y)):o;
}
function enterList(v){
  const s=sess();if(!listable(s))return;
  const keep=S.on&&S.ses===s;
  S.on=true;S.mode=v;S.ses=s;S.t=Date.now();
  if(!keep){S.pick={};const pb=window.kcPickBack;if(pb&&pb.k===s.qs.map(q=>q.id).sort().join()){S.pick=Object.assign({},pb.picks);window.kcPickBack=null;}S.order=natural(s);S.focus=null;}
  /* les questions déjà répondues restent visibles telles quelles */
  else{s.qs.forEach(q=>{if(!S.order.includes(q))S.order.push(q);});S.order=S.order.filter(q=>s.qs.includes(q));}
  S.done=s.answers.length>=s.qs.length;groups();pdfs();
  const k=kq();if(!k)return;k.classList.add('k137-lst');
  let box=$('k137-L');if(!box){box=document.createElement('div');box.id='k137-L';box.className='k137-L';const col=k.querySelector('.kq-col');col.appendChild(box);
    box.addEventListener('click',onClick);if(RO)RO.observe(box);}
  renderList();
  if(!keep&&LSg('kp_tr_auto','0')==='1'&&LSg('kp_tr_lang',''))trAll(LSg('kp_tr_lang','fr'));   /* « Traduire toutes les questions » vaut aussi pour la liste */
  const first=S.order.findIndex(q=>!ansOf(q)&&S.pick[q.id]==null);if(window.kcTrWarm)window.kcTrWarm(S.order,Math.max(0,first));   /* v217 */
  if(first>0)setTimeout(()=>scrollToCard(first,false),60);
  else{const m=k.querySelector('.kq-main');if(m)m.scrollTop=0;window.scrollTo(0,0);}
}
function leaveList(){
  S.on=false;S.focus=null;const k=kq();if(k)k.classList.remove('k137-lst');const b=$('k137-L');if(b)b.innerHTML='';
}
const ansOf=q=>{const s=sess();if(!s)return null;const i=s.qs.indexOf(q);return i>=0&&i<s.answers.length?s.answers[i]:null;};
function firstOpen(){const s=sess();for(let i=0;i<S.order.length;i++){if(!ansOf(S.order[i]))return i;}return -1;}
const L='ABCDEFGH';
/* ── v210 : traduire une question de la liste, sur place (le même menu de langues que l'affichage « une par une ») ── */
const TX=new Map(),TB=new Set();   /* question → {to,q,a[],e} ; questions en cours de traduction */
const plain=h=>{const d=document.createElement('div');d.innerHTML=String(h||'');return (d.innerText||d.textContent||'').trim();};
const trSrc=q=>[String(q.question||'')].concat((q.answers||[]).map(plain),q.expl?[plain(q.expl)]:[]);
function trPut(q,to,out){const n=(q.answers||[]).length;if(!out||!out[0]||!(q.answers||[]).every((t,k)=>out[k+1]))return false;TX.set(q.id,{to,q:out[0],a:out.slice(1,n+1),e:q.expl?out[n+1]:''});return true;}
async function trCard(q,to,quiet){
  if(!window.kcTranslate||TB.has(q.id))return;const src=trSrc(q);
  if(window.kcTrDetect&&window.kcTrDetect(src.join(' '))===to){if(!quiet&&typeof notify==='function')notify('Cette question est déjà dans cette langue','ok');return;}
  const re=()=>{const i=S.order.indexOf(q);if(S.on&&i>=0)reCard(i);};
  if(!quiet&&window.kcTrWarm)window.kcTrWarm(S.order,S.order.indexOf(q)+1);   /* v217 : les suivantes se préparent */
  if(window.kcTrNow&&trPut(q,to,window.kcTrNow(src,to))){re();return;}   /* v217 : déjà prête → tout de suite */
  TB.add(q.id);re();
  try{const {out}=await window.kcTranslate(src,to);if(!trPut(q,to,out))throw 0;}
  catch(e){if(!quiet&&typeof notify==='function')notify('Traduction impossible pour l’instant (connexion ?)','err');}
  TB.delete(q.id);re();
}
/* v217 : toutes les questions, 8 par requête et 4 requêtes à la fois (avant : une requête par question) */
async function trAll(to){
  const N=S.order.filter(q=>(TX.get(q.id)||{}).to!==to&&!(window.kcTrDetect&&window.kcTrDetect(trSrc(q).join(' '))===to)),ch=[];for(let i=0;i<N.length;i+=8)ch.push(N.slice(i,i+8));let k=0;
  await Promise.all([0,1,2,3].map(async()=>{while(k<ch.length&&S.on){const c=ch[k++],T=c.map(trSrc);let out=[];try{out=(await window.kcTranslate([].concat(...T),to)).out;}catch(e){}
    let p=0;c.forEach((q,j)=>{const o=out.slice(p,p+T[j].length);p+=T[j].length;if(trPut(q,to,o)){const i=S.order.indexOf(q);if(S.on&&i>=0)reCard(i);}});}}));
}
function trPick(q,b){window.kcTrMenu&&window.kcTrMenu(b,l=>{
  if(l==='all')trAll(LSg('kp_tr_lang','fr'));else if(l==='none'||l==='')
    {if(l==='')TX.delete(q.id);else TX.clear();l===''?reCard(S.order.indexOf(q)):reList();}
  else trCard(q,l);},(TX.get(q.id)||{}).to);}
function trTog(q,b){if(TX.has(q.id)){TX.delete(q.id);reCard(S.order.indexOf(q));return;}const l=LSg('kp_tr_lang','');if(!l)return trPick(q,b);trCard(q,l);}
const HP={};   /* cours qui ont un PDF → la question ouvre le cours */
function pdfs(){[...new Set(S.order.map(q=>q.courseId))].forEach(async c=>{if(!c||c in HP&&HP[c])return;let h=false;try{h=window.kcStudyHas?await window.kcStudyHas(c):false;}catch(e){}HP[c]=h;
  if(h&&S.on)S.order.forEach((q,i)=>{if(q.courseId===c){const el=$('k137-q-'+i);if(el)el.classList.add(out(q)?'pdfo':'pdf');}});});}
/* v207 : PDF ajouté pendant le QCM → les questions s'y relient tout de suite (avant : il fallait relancer le QCM pour que le clic marche) */
document.addEventListener('kc-coursepdf',e=>{delete HP[e.detail];if(S.on)pdfs();});
/* thèmes : seulement si les questions sont rangées thème par thème */
let GR=[];
function groups(){GR=[];S.order.forEach((q,i)=>{const g=GR[GR.length-1];if(g&&g.c===q.courseId)g.b=i;else GR.push({c:q.courseId,a:i,b:i});});
  if(GR.length<2||new Set(GR.map(g=>g.c)).size!==GR.length)GR=[];}
const gQs=g=>S.order.slice(g.a,g.b+1);
function endHTML(g,k){
  const Q=gQs(g),A=Q.map(ansOf).filter(Boolean),n=Q.length,ok=A.filter(a=>a.correct).length,pk=Q.filter(q=>!ansOf(q)&&S.pick[q.id]!=null).length;
  if(S.mode!=='sheet'||exam(sess()))return `<div class="k145-te" id="k145-te-${k}" hidden></div>`;
  return `<div class="k145-te${A.length===n?' ok':''}" id="k145-te-${k}"><span><b translate="no">${esc(cname(g.c))}</b><small>${A.length?`${note20(A)} / 10 · ${ok} juste${ok>1?'s':''} sur ${A.length}${pk?` · ${pl(pk,'cochée')} à corriger`:''}`:`${pk} / ${n} cochée${pk>1?'s':''}`}</small></span>
    ${A.length<n?`<button type="button" class="btn btn-sm ${pk?'btn-p':'btn-g'}" data-k137="fixt" data-g="${k}"><span class="ms">fact_check</span>Corriger ce thème</button>`:'<span class="ms">task_alt</span>'}</div>`;
}
const out=q=>!!(window.kcIsOut&&window.kcIsOut(q));
function cardHTML(q,i){
  const a=ansOf(q),sheet=S.mode==='sheet',fav=typeof isFavorite==='function'&&isFavorite(q.id);
  const tr=TX.get(q.id),tb=TB.has(q.id),xp=!!window.kcMyExpl&&window.kcMyExpl.has(q);
  const pk=S.pick[q.id],show=a,gone=typeof kcGone==='function'?kcGone(q):[],ord=window.kcAnsOrder(q,0,a?a.chosenIdx:pk);   /* v226 : même ordre que « une par une » */
  const opts=ord.map((o,j)=>{const t=q.answers[o];let c='';
    if(show&&!a.skipped){if(o===q.correct)c=o===a.chosenIdx?'ok':'rev';else if(o===a.chosenIdx)c='bad';}
    else if(show&&a.skipped&&o===q.correct)c='rev';
    else if(sheet&&pk===o)c='sel';
    return `<div role="button" class="k137-o ${c}${show?' lk':''}" data-o="${o}"${show?' aria-disabled="true"':' tabindex="0"'}><b>${L[j]||j+1}</b><span>${tr?esc(tr.a[o]):t}</span>${c==='ok'||c==='rev'?'<span class="ms k137-oi">check_circle</span>':c==='bad'?'<span class="ms k137-oi">cancel</span>':''}</div>`;}).join('');
  const st=show?(a.skipped?'skip':a.correct?'good':'wrong'):sheet&&pk!=null?'picked':'';
  return `<section class="k137-q ${st}${HP[q.courseId]?out(q)?' pdfo':' pdf':''}${S.focus===q?' foc':''}" data-i="${i}" id="k137-q-${i}">
    <div class="k137-qh"><span class="k137-n">${i+1}</span><div class="k221-qx"><div class="k221-ac"><button type="button" class="k137-fav k145-go" data-go="${i}" title="Voir dans le cours" aria-label="Voir dans le cours"><span class="ms">menu_book</span></button>
      <button type="button" class="k137-fav k210-tr${tr?' on':''}${tb?' busy':''}" data-tr="${i}" title="${tr?'Revenir à l’original':'Traduire la question (clic droit : autre langue)'}" aria-label="${tr?'Revenir à l’original':'Traduire la question'}"><span class="ms">${tb?'progress_activity':'translate'}</span></button>
      <button type="button" class="k137-fav k232-xq" data-xq="${i}" title="Expliquer la question avec l’IA" aria-label="Expliquer la question avec l’IA"><span class="ms">psychology_alt</span></button>
      <button type="button" class="k137-fav k232-xn${xp?' on':''}" data-xn="${i}" title="${xp?'Voir mon explication':'Coller une explication'}" aria-label="${xp?'Voir mon explication':'Coller une explication'}"><span class="ms">${xp?'sticky_note_2':'note_add'}</span></button>
      <button type="button" class="k137-fav" data-drop="${i}" title="Enlever cette question : elle ne compte plus dans la note" aria-label="Enlever cette question"><span class="ms">do_not_disturb_on</span></button>
      <button type="button" class="k137-fav${fav?' on':''}" data-fav="${i}" title="${fav?'Retirer des favoris':'Ajouter aux favoris'}" aria-label="Favori"><span class="ms${fav?' f':''}">star</span></button></div>
      <div class="k137-qt"><span translate="no">${esc(tr?tr.q:q.question)}</span>${out(q)?'<em class="k146-oc" title="D’après ton annale, la réponse n’est pas dans ton cours">Hors cours</em>':''}</div></div></div>
    <div class="k137-os" translate="no">${opts}</div>
    ${gone.length?`<div class="k137-sk">${goneTxt(gone.length)}</div>`:''}
    ${show&&q.expl?`<div class="k137-ex"><span class="ms">lightbulb</span><span>${tr&&tr.e?esc(tr.e):q.expl}</span></div>`:''}
    ${show&&xp?window.kcMyExpl.html(q):''}
    ${show&&window.kcTwinNote&&window.kcTwinNote(q)?`<div class="k150-tw">${window.kcTwinNote(q)}</div>`:''}
    ${show&&a.skipped?'<div class="k137-sk">Sans réponse</div>':''}
  </section>`;
}
const goneTxt=n=>n>1?`${n} réponses manquent dans le PDF d’origine`:'1 réponse manque dans le PDF d’origine';
function footHTML(){
  const s=sess(),n=S.order.length,A=s?s.answers.filter(Boolean):[],done=A.filter(a=>!a.skipped).length;
  if(S.mode==='sheet'&&!S.done){const p=openPicks().length,ok=A.filter(a=>a.correct).length,bad=A.length-ok;
    return `<div class="k137-foot"><span>${A.length?`<i class="k225-sc"><b>${note20(A)} / 10</b> sur </i>${pl(A.length,'corrigée')}${p?` · ${pl(p,'cochée')} à corriger`:''}`:`${p} / ${n} réponse${p>1?'s':''} cochée${p>1?'s':''}`}</span>
      <span class="k145-fb">${bad?`<button type="button" class="btn btn-g" data-k137="err" title="Aller à mes erreurs, l’une après l’autre"><span class="ms">cancel</span>Erreurs (${bad})</button>`:''}<button type="button" class="btn btn-p" data-k137="fix"><span class="ms">fact_check</span>${exam(s)||p>=n-A.length?'Corriger ma copie':'Me corriger'}</button></span></div>`;}
  const all=s&&s.answers.length>=n,bad=A.filter(a=>!a.correct).length;
  return `<div class="k137-foot${all?' all':''}"><span>${done} / ${n} répondue${done>1?'s':''}${s?'<i class="k225-sc"> · '+s.correct+' juste'+(s.correct>1?'s':'')+'</i>':''}${all?` · <b>${note20(A,n)} / 10</b>`:''}</span><span class="k145-fb">${bad&&all?`<button type="button" class="btn btn-g" data-k137="err"><span class="ms">cancel</span>Erreurs (${bad})</button>`:''}<button type="button" class="btn btn-p" data-k137="end"><span class="ms">flag</span>${all?'Voir les résultats':'Terminer'}</button></span></div>`;
}
const TOPT={now:'<b>Liste</b> · coche, la correction s’affiche, puis descends à la suivante',theme:'<b>Feuille d’examen</b> · corrigée à la fin de chaque thème, ou dès que tu cliques sur « Me corriger »',end:'<b>Feuille d’examen</b> · corrigée à la fin, ou dès que tu cliques sur « Me corriger »'};
function renderList(){
  const b=$('k137-L');if(!b)return;const s=sess(),ex=exam(s),gi=new Map(GR.map((g,k)=>[g.a,k])),ge=new Map(GR.map((g,k)=>[g.b,k]));
  b.innerHTML=`<div class="k137-top"><span class="ms">${S.mode==='sheet'?'assignment':'view_agenda'}</span><span>${ex?'<b>Examen blanc</b> · coche tes réponses, la correction arrive à la fin':TOPT[S.mode==='sheet'?(when()==='theme'?'theme':'end'):'now']}${pen()?`<br>${bar()}`:''}</span>${ex?'':'<button type="button" class="k145-ch" data-k137="when">Changer</button>'}</div>`
    +S.order.map((q,i)=>(gi.has(i)?`<h3 class="k145-th" translate="no">${esc(cname(q.courseId))}<small translate="yes">${pl(GR[gi.get(i)].b-i+1,'question')}</small></h3>`:'')+cardHTML(q,i)+(ge.has(i)?endHTML(GR[ge.get(i)],ge.get(i)):'')).join('')+footHTML();
  prog();
}
function put(el,h){if(!el)return;const t=document.createElement('div');t.innerHTML=h;el.replaceWith(t.firstElementChild);}
function reCard(i){put($('k137-q-'+i),cardHTML(S.order[i],i));
  put(document.querySelector('#k137-L .k137-foot'),footHTML());const k=GR.findIndex(g=>i>=g.a&&i<=g.b);if(k>=0)put($('k145-te-'+k),endHTML(GR[k],k));prog();}
/* tout redessiner sans bouger la page */
function reList(){const m=kq()&&kq().querySelector('.kq-main'),a=m?m.scrollTop:0,y=window.scrollY;renderList();if(m)m.scrollTop=a;window.scrollTo(0,y);}
function prog(){
  const s=sess();if(!s)return;const n=s.qs.length,a=s.answers.length,later=S.mode==='sheet'&&!S.done,t=later?a+openPicks().length:a;
  const bar=$('qprog');if(bar)bar.style.width=t/n*100+'%';
  const qn=$('qn');if(qn)qn.textContent=t+' / '+n;
  const sc=$('qsc');if(sc)sc.textContent=later&&!a?(when()==='theme'?'corrigé par thème':'correction à la fin'):s.correct+' bonne'+(s.correct>1?'s':'')+(later?' sur '+a:'');
}
/* v221 : la question voulue au milieu de la partie VISIBLE (sous l'en-tête, au-dessus de la barre « Terminer ») ; trop haute pour tenir : son titre en haut */
function area(){
  const k=kq(),m=k&&k.querySelector('.kq-main'),R=e=>{const r=e&&e.getBoundingClientRect();return r&&r.height?r:null;},own=m&&/auto|scroll/.test(getComputedStyle(m).overflowY)&&m.scrollHeight>m.clientHeight+4,mr=own?R(m):null;
  let a=mr?Math.max(0,mr.top):0,b=mr?Math.min(innerHeight,mr.bottom):innerHeight;
  k&&k.querySelectorAll('.kq-head,.kq-progress').forEach(e=>{const r=R(e);if(r&&/sticky|fixed/.test(getComputedStyle(e).position)&&r.top<innerHeight/3)a=Math.max(a,r.bottom);});
  const f=R(document.querySelector('#k137-L .k137-foot')),c=R($('kst'));if(c&&c.width>innerWidth*.9&&c.top>innerHeight*.25)b=Math.min(b,c.top);if(f&&f.top>a+120)b=Math.min(b,f.top);
  return {a:a+10,b:b-10,sc:own?m:document.scrollingElement};
}
/* y = où mettre le haut de la question. L'écran bouge d'un coup, ou doucement */
function moveTo(i,want,smooth){
  const el=$('k137-q-'+i);if(!el)return;const A=area();let d=el.getBoundingClientRect().top-want(el.getBoundingClientRect().height,A);
  if(Math.abs(d)<3)return;if(smooth){if(window.kcGlide)window.kcGlide(A.sc,()=>A.sc.scrollTop+el.getBoundingClientRect().top-want(el.getBoundingClientRect().height,A),{items:document.querySelectorAll('#k137-L>:not(.k137-foot)')});else A.sc.scrollBy({top:d,behavior:'smooth'});return;}   /* v229 : même défilement doux que dans Cours ↔ Annales */
  for(let k=0;k<3&&Math.abs(d)>1;k++){A.sc.scrollBy({top:d,behavior:'instant'});d=el.getBoundingClientRect().top-want(el.getBoundingClientRect().height,A);}
}
const middle=(h,A)=>h<=A.b-A.a?A.a+(A.b-A.a-h)/2:A.a;
function scrollToCard(i,smooth){AT={i,mid:1,t:Date.now()};moveTo(i,middle,smooth!==false);}
/* v221 : garder la question en cours quand la taille du texte ou la largeur change (A− / A+, cours ouvert à côté, fenêtre) :
   on retient quelle question est au milieu et quel endroit de cette question, puis on la remet là. */
let AT=null,RW=0,ATt=0;
function where(){const i=mid(()=>true),el=i>=0&&$('k137-q-'+i);if(!el)return null;const A=area(),r=el.getBoundingClientRect();return {i,f:Math.max(0,Math.min(1,((A.a+A.b)/2-r.top)/r.height)),top:r.top>=A.a-14,t:Date.now()};}
function again(p){if(!p||!S.on)return;moveTo(p.i,p.mid?middle:(h,A)=>{let y=(A.a+A.b)/2-p.f*h;if(p.top)y=h<=A.b-A.a?Math.max(A.a,Math.min(A.b-h,y)):Math.max(A.a,y);return y;},false);}
/* plusieurs clics de suite sur A+ : le même repère, tant que l'étudiant n'a pas fait défiler la page */
function keep(fn){if(!S.on||!inQuiz()){fn();return;}const y=()=>area().sc.scrollTop,p=AT&&(AT.mid?Date.now()-AT.t<900:AT.y!=null&&Math.abs(AT.y-y())<3)?AT:where();AT=p;fn();again(p);if(p)p.y=y();requestAnimationFrame(()=>{if(AT===p&&p){again(p);p.y=y();}});}
document.addEventListener('scroll',()=>{if(!S.on)return;clearTimeout(ATt);ATt=setTimeout(()=>{if(S.on&&inQuiz())AT=where();},160);},{capture:true,passive:true});
const RO=window.ResizeObserver?new ResizeObserver(E=>{const w=Math.round(E[E.length-1].contentRect.width);if(!w||!S.on||w===RW){if(w)RW=w;return;}const o=RW;RW=w;if(o&&AT){clearTimeout(ATt);again(AT);}}):null;
/* enregistre une réponse exactement comme selAns (sans toucher à l'affichage « une par une ») */
function record(q,oi,secs){
  const s=sess();if(!s)return null;
  const k=s.answers.length,i=s.qs.indexOf(q);if(i<0||i<k)return null;
  if(i!==k){s.qs.splice(i,1);s.qs.splice(k,0,q);}   /* v145 : les autres gardent leur ordre (thèmes) */
  s.cur=k;
  const skipped=oi<0,ok=!skipped&&oi===q.correct;
  if(ok)s.correct++;
  const a={q,chosenIdx:oi,correct:ok,skipped,timeSpent:secs,_shown:true};s.answers.push(a);
  if(!skipped){try{kcCountAnswer(a);}catch(e){}try{recordAnswer(q.id,ok,secs);}catch(e){}}
  s.cur=Math.min(s.answers.length,s.qs.length-1);
  return a;
}
function persist(){try{saveAll();}catch(e){}try{saveResumeSession();}catch(e){}}
/* v210 : clic droit sur « Traduire » = choisir une autre langue */
document.addEventListener('contextmenu',e=>{const tb=e.target.closest&&e.target.closest('#k137-L [data-tr]');if(!tb||!sess())return;e.preventDefault();e.stopImmediatePropagation();const q=S.order[+tb.dataset.tr];if(q)trPick(q,tb);},true);
function onClick(e){
  const s=sess();if(!s)return;
  const fv=e.target.closest('[data-fav]');
  if(fv){const q=S.order[+fv.dataset.fav];if(q&&typeof toggleFavorite==='function'){toggleFavorite(q.id);reCard(+fv.dataset.fav);}return;}
  const dr=e.target.closest('[data-drop]');if(dr){if(window.kcDropQ)window.kcDropQ(S.order[+dr.dataset.drop]);return;}
  const xq=e.target.closest('[data-xq],[data-xn]');if(xq&&window.kcMyExpl){e.stopPropagation();const q=S.order[+(xq.dataset.xq||xq.dataset.xn)];if(xq.dataset.xq!=null)window.kcMyExpl.ask(q,xq.closest('.k137-q').querySelector('.k137-qh')||xq);else window.kcMyExpl.open(q);return;}
  const tb=e.target.closest('[data-tr]');if(tb){e.stopPropagation();trTog(S.order[+tb.dataset.tr],tb);return;}
  const act=e.target.closest('[data-k137]');
  if(act){const k=act.dataset.k137;if(k==='end')finish();else if(k==='fix')chooser();else if(k==='fixt'){const g=GR[+act.dataset.g];if(g)chooser(g);}else if(k==='err')nextErr();else if(k==='when'){e.stopPropagation();viewMenu(act);}return;}
  const gb=e.target.closest('[data-go]');if(gb){scrollToCard(+gb.dataset.go);goCourse(S.order[+gb.dataset.go]);return;}
  const o=e.target.closest('.k137-o');
  if(!o||o.classList.contains('lk')){   /* la question (ou une réponse déjà corrigée) → sa place dans le cours */
    const c=e.target.closest('.k137-q');if(!c||String(getSelection?getSelection():'').length>2)return;
    const i=+c.dataset.i;focus(S.order[i]);scrollToCard(i);   /* v221 : la question cliquée devient la question principale, au milieu de l'écran */
    if(!c.classList.contains('pdf')&&!(o&&c.classList.contains('pdfo'))||!(o||e.target.closest('.k137-qh,.k137-ex'))||window.kcQGo&&!window.kcQGo())return;goCourse(S.order[i],o?+o.dataset.o:null);return;}   /* v220 : la lettre cliquée → sa ligne ; v224 : même pour une question « hors cours » (.pdfo), le cours peut parler d'une réponse sans traiter la question */
  const card=o.closest('.k137-q'),i=+card.dataset.i,q=S.order[i],oi=+o.dataset.o;
  if(ansOf(q))return;
  if(S.mode==='sheet'){if(S.pick[q.id]===oi)delete S.pick[q.id];else S.pick[q.id]=oi;focus(q);reCard(i);follow();try{saveResumeSession();}catch(e){}if(S.pick[q.id]==null)return;
    if(when()==='theme'&&!exam(s)){const T=S.order.filter(x=>x.courseId===q.courseId);if(T.every(x=>ansOf(x)||S.pick[x.id]!=null)){setTimeout(()=>{if(S.on&&S.pick[q.id]!=null&&!ansOf(q))fixSet(T,cname(q.courseId));},450);return;}}
    if(!nextOpen(i,true))scrollToCard(i);return;}
  const secs=Math.max(1,Math.min(600,Math.round((Date.now()-S.t)/1000)));S.t=Date.now();
  if(!record(q,oi,secs))return;if(window.kcTrWarm)window.kcTrWarm(S.order,S.order.indexOf(q)+1);S.done=s.answers.length>=s.qs.length;
  persist();focus(q);reCard(i);follow();
  if(!nextOpen(i,false))scrollToCard(i);
}
function nextOpen(i,sheet){
  const free=q=>!ansOf(q)&&(!sheet||S.pick[q.id]==null);
  let j=-1;for(let x=i+1;x<S.order.length;x++)if(free(S.order[x])){j=x;break;}
  if(j<0)j=S.order.findIndex(free);
  if(LSg('kp_qview_auto','1')==='0'||j<0||j===i)return false;
  S.nx={i:j,t:Date.now()};setTimeout(()=>scrollToCard(j),sheet?250:700);return true;
}
/* question touchée : cadre + le cours la suit */
function focus(q){if(S.focus&&S.focus!==q){const j=S.order.indexOf(S.focus),el=$('k137-q-'+j);if(el)el.classList.remove('foc');}S.focus=q;const el=$('k137-q-'+S.order.indexOf(q));if(el)el.classList.add('foc');window.dispatchEvent(new CustomEvent('kc-qfocus',{detail:{q}}));}
function goCourse(q,o){if(!q)return;focus(q);if(out(q)&&o==null){follow();return;}if(typeof window.kcFindInCourse==='function')window.kcFindInCourse(o);}
function nextErr(){
  const B=S.order.map((q,i)=>i).filter(i=>{const a=ansOf(S.order[i]);return a&&!a.correct;});if(!B.length)return;
  const c=S.focus?S.order.indexOf(S.focus):-1,i=B.find(x=>x>c);const t=i==null?B[0]:i;focus(S.order[t]);scrollToCard(t);follow();
}
/* panneau « cours à côté » : suit la dernière question répondue */
function follow(){try{if(typeof window.kcStudyFollow==='function')window.kcStudyFollow();}catch(e){}}
/* ── se faire corriger quand on veut (v145) ── */
function chooser(g){
  const s=sess();if(!s)return;const ex=exam(s),scope=g?gQs(g).filter(q=>!ansOf(q)):left(),P=scope.filter(q=>S.pick[q.id]!=null),blank=scope.length-P.length;
  if(!scope.length)return;
  if(!blank){fixSet(scope,g?cname(g.c):'');return;}
  if(g&&!P.length){notif('Coche d’abord tes réponses dans ce thème','err');return;}
  const o=[],say=b=>`${pl(b,'question')} sans réponse, ${s.pen!=null?'0 point':b>1?'comptées fausses':'comptée fausse'}`;
  if(P.length&&!ex)o.push(['checklist','Seulement ce que j’ai coché',`${pl(P.length,'question')} · les autres restent à faire`,()=>fixSet(P,g?cname(g.c):'')]);
  if(g)o.push(['bookmark','Tout ce thème',`${pl(scope.length,'question')} · ${say(blank)}`,()=>fixSet(scope,cname(g.c))]);
  else{
    if(!ex){const ids=[...new Set(P.map(q=>q.courseId))];if(new Set(S.order.map(q=>q.courseId)).size>1)ids.slice(0,6).forEach(c=>{const T=scope.filter(q=>q.courseId===c),b=T.filter(q=>S.pick[q.id]==null).length;
      if(T.length===P.length&&!b)return;o.push(['bookmark',cname(c),`${pl(T.length,'question')} · ${b?say(b):'toutes cochées'}`,()=>fixSet(T,cname(c)),1]);});}
    o.push(['assignment_turned_in','Toute la copie',`${pl(scope.length,'question')} · ${say(blank)}`,()=>fixSet(scope,'')]);
  }
  const d=window.kcDlg({icon:'fact_check',title:'Que veux-tu corriger ?',sub:ex?'Ton examen blanc':P.length?'Tu pourras continuer juste après':'Coche au moins une réponse pour avoir ta note en cours de route',foot:false,
    body:`<div class="k145-ol">${o.map((x,i)=>`<button type="button" data-i="${i}"${i?'':' class="on"'}><span class="ms">${x[0]}</span><span><b${x[4]?' translate="no"':''}>${esc(x[1])}</b><small>${esc(x[2])}</small></span><span class="ms">chevron_right</span></button>`).join('')}</div>`,
    onOpen(bg){bg.addEventListener('click',e=>{const b=e.target.closest('.k145-ol [data-i]');if(!b)return;d.close();setTimeout(o[+b.dataset.i][3],200);});}});
}
function fixSet(Q,label){
  const s=sess();if(!s)return;Q=Q.filter(q=>!ansOf(q));if(!Q.length)return;
  const per=Math.max(1,Math.min(600,Math.round((Date.now()-S.t)/1000/Q.length))),A=[];S.t=Date.now();
  Q.forEach(q=>{const a=record(q,S.pick[q.id]!=null?S.pick[q.id]:-1,per);if(a)A.push(a);});
  S.done=s.answers.length>=s.qs.length;persist();reList();follow();noteDlg(whole(A,label),label);
}
/* la note : ce qui vient d'être corrigé, par thème, depuis le début, et les erreurs */
function noteDlg(A,label){
  const s=sess();if(!s||!A.length||!window.kcDlg)return;
  if(!label&&s.answers.length>=s.qs.length){const W=s.answers.filter(a=>a&&(!hold(s)||a._shown));if(W.length>A.length)A=W;}   /* v146 : tout est fini → la note de toute la copie */
  const n=A.length,ok=A.filter(a=>a.correct).length,r=noteOf(A)/20,bad=A.filter(a=>!a.correct),by=new Map(),all=s.answers.length>=s.qs.length;
  A.forEach(a=>{const k=a.q.courseId,o=by.get(k)||by.set(k,{n:0,ok:0}).get(k);o.n++;if(a.correct)o.ok++;});
  const T=s.answers.filter(a=>a&&(!hold(s)||a._shown)),tk=T.filter(a=>a.correct).length,rest=s.qs.length-s.answers.length;
  const no=q=>S.on?S.order.indexOf(q)+1:s.qs.indexOf(q)+1;
  const d=window.kcDlg({icon:'grade',title:label||'Ta note',sub:all?'Tu as tout fait':`Il te reste ${pl(rest,'question')}`,
    body:`<div class="k145-n ${r>=.7?'hi':r>=.5?'mi':'lo'}"><b>${note20(A)}<small> / 10</small></b><span>${ok} bonne${ok>1?'s':''} réponse${ok>1?'s':''} sur ${n}</span></div>${pen()?`<p class="k146-pt"><b>${fr2(Math.max(0,pts(A)))}</b> point${pts(A)>=2?'s':''} sur ${n} : ${ok} juste${ok>1?'s':''}${ko(A)?`, ${ko(A)} fausse${ko(A)>1?'s':''} (−${fr2(ko(A)*pen())})`:''}${n-ok-ko(A)?`, ${n-ok-ko(A)} sans réponse`:''}</p>`:''}
      ${by.size>1?`<div class="k145-by">${[...by].map(([k,o])=>`<div><span translate="no">${esc(cname(k))}</span><b>${o.ok} / ${o.n}</b></div>`).join('')}</div>`:''}
      ${T.length>n?`<p class="k145-p">Depuis le début : <b>${note20(T)} / 10</b> (${tk} sur ${T.length})</p>`:''}
      ${bad.length?`<details class="k145-er"${bad.length<=4?' open':''}><summary>${pl(bad.length,'erreur')} à revoir</summary><div>${bad.map(a=>`<button type="button" data-e="${s.answers.indexOf(a)}"><em>${no(a.q)}</em><span translate="no"><b>${esc(a.q.question)}</b>${a.skipped?'':`<s>${esc(a.q.answers[a.chosenIdx])}</s>`}<i>${esc(a.q.answers[a.q.correct])}</i></span></button>`).join('')}</div></details>`:'<p class="k145-p">Aucune erreur, bravo !</p>'}`,
    foot:all?'<button class="btn btn-g" data-x>Relire mes réponses</button><button class="btn btn-p" data-res>Voir les résultats</button>':'<button class="btn btn-p" data-nx>Continuer</button>',
    onOpen(bg){bg.addEventListener('click',e=>{
      const er=e.target.closest('[data-e]');if(er){const a=s.answers[+er.dataset.e];d.close();if(S.on){focus(a.q);scrollToCard(S.order.indexOf(a.q));goCourse(a.q);}else{s.cur=+er.dataset.e;renderQ();}return;}
      if(e.target.closest('[data-res]')){d.close();if(S.on)finish();else endSession();return;}
      if(e.target.closest('[data-nx]')){d.close();if(S.on){const i=S.order.findIndex(q=>!ansOf(q)&&S.pick[q.id]==null);if(i>=0)scrollToCard(i);}else if(s.answers[s.cur]&&s.cur+1<s.qs.length&&typeof nextQ==='function')nextQ();}});}});
}
/* « une par une » et « grille » : la réponse est déjà enregistrée, on montre seulement la correction */
function showHeld(Q,label){
  const s=sess();if(!s)return;const A=s.answers.filter(a=>a&&!a._shown&&(!Q||Q.includes(a.q)));if(!A.length){notif('Réponds d’abord à une question','err');return;}
  A.forEach(a=>{a._shown=true;});persist();if(typeof renderQ==='function')renderQ();follow();noteDlg(whole(A,label),label);
}
/* note d'un thème = toutes ses questions déjà corrigées, pas seulement les dernières */
function whole(A,label){const s=sess();if(!label||!A.length)return A;const c=A[0].q.courseId;return s.answers.filter(a=>a&&a.q.courseId===c&&(!hold(s)||a._shown));}
async function finish(){
  const s=sess();if(!s)return;const left=s.qs.length-s.answers.length;
  if(left>0&&typeof kcConfirm==='function'&&!(await kcConfirm(`Il reste ${left} question${left>1?'s':''} sans réponse. Terminer quand même ?`,{ok:'Terminer'})))return;
  S.order.forEach(q=>{if(!ansOf(q))record(q,-1,0);});
  s.cur=s.qs.length-1;leaveList();
  if(typeof endSession==='function')endSession();
}
/* clavier : 1–5 / Q S D F (ou les touches choisies, kc-shortcuts.js) = répondre à la question sans réponse au milieu de l'écran ; Entrée = descendre */
const isFree=q=>!ansOf(q)&&!(S.mode==='sheet'&&S.pick[q.id]!=null);
function mid(test){   /* la question la plus au milieu de l'écran */
  const {a,b}=area(),c=(a+b)/2;let k=-1,d=1e9;
  S.order.forEach((q,i)=>{if(!test(q))return;const el=$('k137-q-'+i);if(!el)return;const x=el.getBoundingClientRect();if(x.bottom<a+30||x.top>b-30)return;const z=x.top<=c&&x.bottom>=c?0:Math.min(Math.abs(x.top-c),Math.abs(x.bottom-c));if(z<d){d=z;k=i;}});return k;}
function target(){
  if(S.nx&&Date.now()-S.nx.t<1500&&S.order[S.nx.i]&&isFree(S.order[S.nx.i]))return S.nx.i;   /* la page est encore en train de descendre */
  /* la suivante après la dernière touchée si on la voit, sinon la première dont on voit le titre, sinon celle du milieu */
  const m=kq()&&kq().querySelector('.kq-main'),r=m&&m.getBoundingClientRect(),a=Math.max(0,r?r.top:0)-4,b=Math.min(innerHeight,r?r.bottom:innerHeight)-60,V=[];
  S.order.forEach((q,i)=>{if(!isFree(q))return;const el=$('k137-q-'+i),y=el?el.getBoundingClientRect().top:-1e9;if(y>a-20&&y<b)V.push(i);});
  if(V.length){const f=S.focus?S.order.indexOf(S.focus):-1;return V.find(i=>i>f)??V[0];}
  const i=mid(isFree);return i>=0?i:S.order.findIndex(isFree);}
function keyDo(k,n){
  if(document.querySelector('.kc-dlg-bg.open,.mdbg.open'))return;
  if(k==='ans'){const i=target();if(i<0)return;const b=document.querySelectorAll(`#k137-q-${i} .k137-o`)[n];if(b)b.click();return;}
  if(k==='next'){const m=mid(()=>true),i=S.order.findIndex((q,x)=>x>m&&isFree(q)),j=i>=0?i:S.order.findIndex(isFree);if(j>=0)scrollToCard(j);else if(m+1<S.order.length)scrollToCard(m+1);return;}
  if(k==='prev'){const m=mid(()=>true);if(m>0)scrollToCard(m-1);return;}
  const i=mid(()=>true),q=S.order[i];if(!q)return;
  if(k==='fav'&&typeof toggleFavorite==='function'){toggleFavorite(q.id);reCard(i);}
  else if(k==='boy'&&window.kcDropQ)window.kcDropQ(q);
}
window.addEventListener('keydown',e=>{
  if(!S.on||!inQuiz()||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(document.querySelector('.kc-dlg-bg.open,.mdbg.open'))return;
  const map={'1':0,'2':1,'3':2,'4':3,'5':4,'6':5,q:0,s:1,d:2,f:3,a:0,z:1,e:2,r:3};const k=e.key.toLowerCase();
  if(k in map||k==='enter'||k===' '||k==='arrowleft'||k==='arrowright'){
    e.preventDefault();e.stopImmediatePropagation();
    if(k in map)keyDo('ans',map[k]);else keyDo(k==='arrowleft'?'prev':'next');
  }
},true);

/* ── bouton dans l'en-tête du quiz ── */
function headBtn(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t)return;
  let b=$('k137-vb');
  if(!b){b=document.createElement('button');b.type='button';b.id='k137-vb';b.className='kq-ib';b.setAttribute('aria-label','Affichage des questions');
    b.addEventListener('click',e=>{e.stopPropagation();viewMenu(b);});
    const pal=t.querySelector('[onclick^="kcColorsOpen"]');if(pal)t.insertBefore(b,pal);else t.prepend(b);if(window.kcQbarApply)window.kcQbarApply();}
  const v=VIEWS.find(x=>x[0]===view());b.innerHTML=`<span class="ms">${v[1]}</span>`;b.title='Affichage : '+v[2]+' (cliquer pour changer)';
}
function setView(v){
  const s=sess();
  if(S.on&&S.mode==='sheet'&&v!=='sheet'&&openPicks().length){notif('Fais d’abord corriger ce que tu as coché (bouton « Me corriger »)','err');return;}
  const w=when();LSs(QVK(),v);LSs('kp_qcorr',v==='list'?'now':v==='sheet'?(w==='now'?'end':w):w);told();
  if(inQuiz()&&s&&(v==='one'||v==='grid')&&S.on){leaveList();
    if(s.answers.length>=s.qs.length){s.cur=s.qs.length-1;}else s.cur=s.answers.length;
    if(typeof renderQ==='function')renderQ();}
  applyView();
  if(s&&s.isSurvival&&(v==='list'||v==='sheet'))notif('Le mode Survie reste une question à la fois','ok');
}
/* quand être corrigé */
function setWhen(w){
  const s=sess(),v=view(),P=S.on&&S.mode==='sheet'&&w==='now'?openPicks():[];if(w===when())return;
  if(exam(s)&&inQuiz()){notif('L’examen blanc est toujours corrigé à la fin','ok');return;}
  if(s&&when()==='now')(s.answers||[]).forEach(a=>{if(a)a._shown=true;});   /* déjà corrigées : elles le restent */
  LSs('kp_qcorr',w);if(v==='list'&&w!=='now')LSs(QVK(),'sheet');else if(v==='sheet'&&w==='now')LSs(QVK(),'list');
  told();if(!inQuiz()||!s)return;
  if(P.length)fixSet(P,'');
  if(S.on){S.mode=null;applyView();}else if(typeof renderQ==='function')renderQ();
  notif('Correction : '+whens().find(x=>x[0]===w)[2].toLowerCase(),'ok');
}
function told(){paintView();document.dispatchEvent(new CustomEvent('kc-qview'));}
const whenHTML=()=>`<div class="mb3-sec">Quand me corriger ?</div><div class="k145-wh">${whens().map(x=>`<button type="button" class="k143-k${x[0]===when()?' on':''}" data-k145w="${x[0]}" aria-pressed="${x[0]===when()}"><span class="ms">${x[1]}</span>${x[2]}</button>`).join('')}</div><p class="k145-p">${when()==='now'?'La bonne réponse s’affiche dès que tu réponds.':'Tu peux aussi te faire corriger à tout moment avec « Me corriger », puis continuer.'}</p>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-k145w]');if(b){e.preventDefault();setWhen(b.dataset.k145w);return;}
  if(e.target.closest&&e.target.closest('#k145-me'))showHeld(null,'');});
function viewMenu(b){
  if(typeof window.kcAhMenu!=='function')return;
  const cur=view();
  const s=sess(),w=when(),V=VIEWS.map(x=>[x[0]===cur?'radio_button_checked':x[1],x[2]+(x[0]===cur?' ✓':''),()=>setView(x[0])]);
  /* v217 : l'onglet QCM des Paramètres est parti, ses deux interrupteurs sont ici */
  const X=['-'],bd=LSg('kp_buddy','0')==='1',au=LSg('kp_study_auto','1')!=='0';
  X.push([au?'toggle_on':'toggle_off','Le cours suit mes réponses',()=>{LSs('kp_study_auto',au?'0':'1');notif(au?'Le cours ne bouge plus tout seul':'Le cours suivra tes réponses','ok');}]);
  X.push([bd?'toggle_on':'toggle_off','Mon personnage réagit',()=>{if(window.kcBuddySet)window.kcBuddySet(!bd);}]);
  window.kcAhMenu(b,exam(s)?V.concat(X):V.concat('-',whens().map(x=>[x[0]===w?'radio_button_checked':x[1],'Corrigé '+x[2].charAt(0).toLowerCase()+x[2].slice(1)+(x[0]===w?' ✓':''),()=>setWhen(x[0])]),X));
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
    vr.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;setView(b.dataset.v);});}
  paintView();
  const qs=window._blockQs||[],nf=favIn(qs).length;
  FAV.on=false;const sw=$('k137-fav-sw');if(sw)sw.checked=false;
  row.hidden=!nf;const sub=$('k137-fav-sub');if(sub)sub.textContent=nf+' question'+(nf>1?'s':'')+' en favori ici';
  /* déjà fait N fois */
  let pc=$('k137-pass-m');const p=passes(qs);
  const host=m.querySelector('.mb2-head');
  if(host){if(!pc){pc=document.createElement('div');pc.id='k137-pass-m';pc.className='k137-pass-m';host.appendChild(pc);}
    pc.hidden=!p;if(p)pc.textContent=`Déjà fait ${p} fois`;}
}
function paintView(){const vr=$('k137-view');if(!vr)return;const v=view();
  vr.innerHTML=`<div class="mb3-sec">Affichage des questions</div><div class="k137-vs">${VIEWS.map(x=>`<button type="button" data-v="${x[0]}" class="${x[0]===v?'on':''}" title="${esc(x[3])}"><span class="ms">${x[1]}</span><b>${esc(x[2])}</b><small>${esc(x[3])}</small></button>`).join('')}</div>${whenHTML()}`;}
wrapFn('_initBlocksModal',()=>{setTimeout(modalExtras,0);});
(function(){const w=()=>{const f=window._getFilteredBlockQs;if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k137f)return;
  const g=function(){const r=f.apply(this,arguments);return FAV.on&&Array.isArray(r)?r.filter(q=>isFavorite(q.id)):r;};g._k137f=true;window._getFilteredBlockQs=g;};w();})();
(function(){const w=()=>{const f=window._updateDiffCount;if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k137f)return;
  const g=function(){const r=f.apply(this,arguments);try{if(FAV.on&&window._blockQs){const sel=typeof _getSelectedDiffs==='function'?_getSelectedDiffs():[];
    const n=window._blockQs.filter(q=>sel.includes(getDiff(q.id))&&isFavorite(q.id)).length;
    const go=$('mb2-go-n');if(go)go.textContent=n+' question'+(n>1?'s':'');const el=$('blocks-diff-count');if(el)el.textContent=n+' en favori';}}catch(e){}return r;};
  g._k137f=true;window._updateDiffCount=g;};w();})();

/* ═════════════ branchements ═════════════ */
let ROUND=0;
wrapFn('launchS',()=>{
  const s=sess();S.focus=null;ROUND=s&&s.qs?passes(s.qs)+1:0;
  S.on=false;S.ses=null;const k=kq();if(k)k.classList.remove('k137-lst');
  setTimeout(applyView,120);
},()=>{});
wrapFn('renderQ',()=>{
  headBtn();
  const s=sess(),bd=$('qbadges');
  if(bd&&ROUND>=2&&s&&!s.isSurvival&&!bd.querySelector('.k137-round'))bd.insertAdjacentHTML('beforeend',`<span class="badge-pill k137-round" title="Tu as déjà fini ces questions ${ROUND-1} fois"><span class="ms">replay</span>${ord(ROUND)} fois</span>`);
  if(S.on&&s&&S.ses===s){const k=kq();if(k&&!k.classList.contains('k137-lst'))k.classList.add('k137-lst');}
  heldUI();
});
/* « une par une » : « Me corriger » dans les étiquettes, note automatique à la fin d'un thème, réponses absentes du PDF */
function heldUI(){
  const s=sess(),bd=$('qbadges');if(!s||S.on||!inQuiz())return;
  const q=s.qs[s.cur],g=q&&typeof kcGone==='function'?kcGone(q).length:0;let e=$('k145-gone');
  if(!e){const o=$('qopts');if(o){e=document.createElement('div');e.id='k145-gone';e.className='k137-sk';o.after(e);}}
  if(e){e.hidden=!g;e.textContent=g?goneTxt(g):'';}
  if(!bd)return;const old=$('k145-me');if(old)old.remove();
  if(hold(s)){const n=s.answers.filter(a=>a&&!a._shown).length;if(n)bd.insertAdjacentHTML('beforeend',`<button type="button" class="k145-me" id="k145-me" title="Voir ma note sur ces réponses, puis continuer"><span class="ms">fact_check</span>Me corriger (${n})</button>`);}
}
wrapFn('selAns',()=>{
  heldUI();const s=sess();if(!s||S.on||!hold(s)||when()!=='theme')return;
  const q=s.qs[s.cur];if(!q)return;const T=s.qs.filter(x=>x.courseId===q.courseId),A=new Set(s.answers.filter(Boolean).map(a=>a.q));
  if(T.every(x=>A.has(x)))setTimeout(()=>{if(sess()===s&&inQuiz())showHeld(T,cname(q.courseId));},500);
});
wrapFn('endSession',null,()=>{if(S.on)leaveList();});
new MutationObserver(()=>{if(!inQuiz()&&S.on)leaveList();else if(inQuiz())setTimeout(applyView,60);}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
window.kcQView={card:q=>{const i=S.on?S.order.indexOf(q):-1;if(i>=0)reCard(i);},lst:()=>{const v=view();return (v==='list'||v==='sheet')&&listable(sess());},keyDo,keep,redo(){const s=sess();if(!S.on||!s)return;if(S.focus&&!S.order.includes(S.focus))S.focus=null;S.done=s.answers.length>=s.qs.length;groups();reList();follow();},get:view,set:setView,S,when,setWhen,whenHTML,focus:()=>S.on&&S.ses===sess()&&S.focus&&S.order.includes(S.focus)?S.focus:null};
})();
