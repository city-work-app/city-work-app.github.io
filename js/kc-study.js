/* =========================================================
   kc-study.js — v86 (25 nov. 2026) : LE QUIZ, EN MIEUX
   1. En-tête du QCM : boutons Musique (#kq-mus-btn → lecteur kc-music.js), Sons d'ambiance (#kq-amb-btn → kcAmbOpen),
      Cours (#kq-study-btn → panneau du cours à côté) ; bouton Traduire (#kq-tr-btn) à côté de favori / boycotter.
   2. TRADUIRE la question, les réponses et l'explication (12 langues) : traducteur intégré de Chrome (Translator API)
      si présent, sinon Google Traduction (point d'accès public « gtx »), sinon MyMemory. Cache kp_tr_cache (1 500 textes).
      « Toujours traduire » (kp_tr_auto) + langue kp_tr_lang ; bandeau « Traduit de … · Voir l'original ».
   3. RÉVISER AVEC LE COURS À CÔTÉ (comme Cours ↔ Annales) : le PDF d'un cours est rangé dans IndexedDB
      « kineplus-study » / « pdfs » {id: courseId, name, size, buf, segs, pages, links:{qid:[segId]}} ; découpé en passages
      par le moteur de cours-annales.js (window._caEngine.readCourse / addContext / buildIndex / bm25 / queryUnits).
      Panneau #kst à droite du quiz (redimensionnable, zoom, recherche) ; après chaque réponse, il va tout seul au passage
      du cours qui contient la réponse (surligné) ; clic sur la question = y aller aussi. « Choisir le passage » : on clique
      soi-même le bon passage (retenu dans links). Sans PDF : choisir un PDF, reprendre un cours de Cours ↔ Annales, ou la fiche.
   4. REPRENDRE un QCM quitté en cours : sauvegarde après chaque réponse (kp_resumes {clé:{…comme kcu_resume, key, label}},
      clé = « c:<cours> » ou « m:<titre> », 12 max, 14 jours) ; bouton « Reprendre » sur la page du cours et dans la fenêtre
      Réviser ; kcResume(key) passe par resumeSession() de content.js.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const JS=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const inQuiz=()=>document.body.dataset.screen==='quiz';
const sess=()=>G('session',null);
/* v145 : en liste / feuille d'examen, la question en cours = celle qu'on a touchée (kcQView.focus) */
const focQ=()=>{const K=window.kcQView;return K&&K.focus?K.focus():null;};
const curQ=()=>{const f=focQ();if(f)return f;const s=sess();return s&&s.qs?s.qs[s.cur]:null;};
/* sa réponse, si elle a déjà été corrigée */
const curA=()=>{const s=sess();if(!s||!s.answers)return null;const f=focQ(),a=f?s.answers.find(x=>x&&x.q===f):s.answers[s.cur];return a&&!(window.kcHold&&window.kcHold(s)&&!a._shown)?a:null;};
function wrapFn(name,after,before){
  (function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}if(f['_kst_'+name])return;
    const g=function(){if(before)try{before.apply(this,arguments);}catch(e){console.warn(name,e);}const r=f.apply(this,arguments);if(after)try{after.call(this,r,arguments);}catch(e){console.warn(name,e);}return r;};
    g['_kst_'+name]=true;Object.keys(f).forEach(k=>{g[k]=f[k];});window[name]=g;})();
}

/* ═════════════ 1. Boutons de l'en-tête du QCM ═════════════ */
function quizButtons(){
  const t=document.querySelector('#screen-quiz .kq-tools');
  if(t&&!$('kq-mus-btn')){
    const pal=t.querySelector('[onclick*="kcColorsOpen"]')||t.querySelector('#focus-btn');
    const mk=(id,ic,title,fn)=>{const b=document.createElement('button');b.id=id;b.type='button';b.className='kq-ib kq-media';b.title=title;b.setAttribute('aria-label',title);b.innerHTML=`<span class="ms">${ic}</span>`;b.addEventListener('click',fn);return b;};
    const grp=document.createElement('div');grp.className='kq-media-grp';
    grp.appendChild(mk('kq-mus-btn','queue_music','Musique : changer de playlist, pause…',e=>{e.stopPropagation();if(typeof window.kcMusicDock==='function')window.kcMusicDock();}));
    grp.appendChild(mk('kq-amb-btn','graphic_eq','Sons d’ambiance (pluie, café…)',e=>{e.stopPropagation();if(typeof window.kcAmbOpen==='function')window.kcAmbOpen(e);}));
    grp.appendChild(mk('kq-study-btn','menu_book','Réviser avec le cours à côté',e=>{e.stopPropagation();ST.open?studyClose(true):studyOpen();}));
    t.insertBefore(grp,pal||t.firstChild);
  }
  const m=document.querySelector('#screen-quiz .kq-mini');
  if(m&&!$('kq-tr-btn')){
    const b=document.createElement('button');b.id='kq-tr-btn';b.type='button';b.className='kq-ib kq-tr';b.title='Traduire la question';b.setAttribute('aria-label','Traduire la question');
    b.innerHTML='<span class="ms">translate</span>';
    /* v138 : la langue choisie est retenue → un clic = traduire, re-clic = l'original. Changer de langue : petite flèche ou clic droit. */
    b.addEventListener('click',e=>{e.stopPropagation();const p=$('kq-tr-pop');if(p){p.remove();return;}trGo(b);});
    b.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();const p=$('kq-tr-pop');if(p)p.remove();trMenu(b);});
    const w=document.createElement('span');w.className='k138-trw';
    const v=document.createElement('button');v.id='kq-tr-more';v.type='button';v.className='k138-trv';v.title='Changer la langue de traduction';v.setAttribute('aria-label','Changer la langue de traduction');
    v.innerHTML='<span class="ms">expand_more</span>';v.addEventListener('click',e=>{e.stopPropagation();trMenu(v);});
    w.append(b,v);m.insertBefore(w,m.firstChild);
  }
  /* v87 : bouton « Voir où c'est dans le cours » juste à côté de Traduire */
  if(m&&!$('kq-crs-btn')){
    const b=document.createElement('button');b.id='kq-crs-btn';b.type='button';b.className='kq-ib kq-crs';b.title='Voir où c’est dans le cours';b.setAttribute('aria-label','Voir où c’est dans le cours');
    b.innerHTML='<span class="ms">find_in_page</span>';b.addEventListener('click',e=>{e.stopPropagation();findInCourse();});
    const tr=$('kq-tr-btn'),tw=tr&&tr.closest('.k138-trw')||tr;if(tw&&tw.parentNode===m)tw.after(b);else m.insertBefore(b,m.firstChild);
  }
  syncAmb();
}
function syncAmb(){const b=$('kq-amb-btn'),a=$('kc-amb-btn');if(b&&a)b.classList.toggle('on',a.classList.contains('on')||a.classList.contains('kamb-on')||!!document.querySelector('#kc-amb-fab.on'));}
setInterval(()=>{if(inQuiz())syncAmb();},1500);

/* ═════════════ 2. Traduction ═════════════ */
const LANGS=[['fr','Français','🇫🇷'],['es','Español','🇪🇸'],['en','English','🇬🇧'],['pt','Português','🇵🇹'],['it','Italiano','🇮🇹'],['de','Deutsch','🇩🇪'],['ar','العربية','🇲🇦'],['nl','Nederlands','🇳🇱'],['ro','Română','🇷🇴'],['pl','Polski','🇵🇱'],['tr','Türkçe','🇹🇷'],['zh','中文','🇨🇳']];
const LNAME={fr:'du français',es:'de l’espagnol',en:'de l’anglais',pt:'du portugais',it:'de l’italien',de:'de l’allemand'};
const TR={busy:false,shown:null,sticky:null};
function trCfg(){return {lang:LS('kp_tr_lang','fr'),auto:LS('kp_tr_auto','0')==='1'};}
function detect(t){
  t=' '+String(t||'').toLowerCase()+' ';const n=re=>(t.match(re)||[]).length;
  const es=n(/[¿¡ñ]/g)*3+n(/\s(el|los|las|del|que|una|por|para|con|es|cuál|qué|según|son|como|más|se)\s/g);
  const en=n(/\s(the|and|of|is|which|what|with|for|are|this|that|from)\s/g);
  const fr=n(/\s(le|les|des|est|une|du|quelle|quel|pour|avec|dans|sont|qui|au|aux)\s/g)+n(/[àâçèêëîïôœùû]/g)*.5;
  const pt=n(/\s(não|uma|são|você|com|para|dos|das|ção)\s/g)+n(/ção|ões|ã/g);
  const m=Math.max(es,en,fr,pt);if(m<1)return '';
  return m===es?'es':m===fr?'fr':m===en?'en':'pt';
}
let TRC=null,TRSV=0;
function trCache(){if(!TRC)TRC=J('kp_tr_cache',{});return TRC;}
/* v217 : écrit au plus une fois toutes les 1,5 s (avant : tout le cache réécrit à chaque traduction) */
function trSave(){if(TRSV)return;TRSV=setTimeout(()=>{TRSV=0;const c=trCache(),k=Object.keys(c);if(k.length>2500)k.slice(0,k.length-2000).forEach(x=>delete c[x]);JS('kp_tr_cache',c);},1500);}
function hkey(to,s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return to+':'+h.toString(36)+':'+s.length;}
const NATIVE={},NATIVE_NO={};
async function trNative(texts,from,to){
  if(!('Translator' in self)||!from||from===to)return null;
  const k=from+'>'+to;
  if(NATIVE_NO[k])return null;   /* v87 : on ne re-vérifie plus à chaque question (1,5 s perdue à chaque fois) */
  try{
    const tmo=(p,ms)=>Promise.race([p,new Promise((_,rj)=>setTimeout(()=>rj(new Error('timeout')),ms))]);
    if(!NATIVE[k]){
      /* seulement si la langue est déjà installée dans Chrome (sinon on ne fait pas attendre un téléchargement) */
      const av=await tmo(self.Translator.availability({sourceLanguage:from,targetLanguage:to}),700);
      if(av!=='available'&&av!=='readily'){NATIVE_NO[k]=1;return null;}
      NATIVE[k]=await tmo(self.Translator.create({sourceLanguage:from,targetLanguage:to}),1500);
    }
    return await Promise.all(texts.map(t=>tmo(NATIVE[k].translate(t),3000)));
  }catch(e){NATIVE_NO[k]=1;return null;}
}
async function trGoogle(t,to){
  const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(to)+'&dt=t&q='+encodeURIComponent(t));
  if(!r.ok)throw new Error('g'+r.status);const j=await r.json();
  return {t:(j[0]||[]).map(x=>x&&x[0]||'').join(''),from:j[2]||''};
}
/* v217 : jusqu'à 40 textes par requête (question, réponses, explication de 8 questions) ; la langue du texte est donnée : plus juste sur les réponses courtes */
async function trGoogleBatch(texts,to,from){
  const ch=[];let c=null;texts.forEach((t,i)=>{if(!c||c.ix.length>=40||c.n+t.length>6000){c={ix:[],n:0};ch.push(c);}c.ix.push(i);c.n+=t.length;});
  const out=new Array(texts.length);
  await Promise.all(ch.map(async c=>{const ac=new AbortController(),x=setTimeout(()=>ac.abort(),7000);
    try{const r=await fetch('https://translate.googleapis.com/translate_a/t?client=gtx&sl='+(from||'auto')+'&tl='+encodeURIComponent(to),{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/x-www-form-urlencoded'},body:c.ix.map(i=>'q='+encodeURIComponent(texts[i])).join('&')});
      if(!r.ok)throw new Error('g'+r.status);const j=await r.json();if(!Array.isArray(j)||j.length!==c.ix.length)throw new Error('g?');c.ix.forEach((i,k)=>{out[i]=Array.isArray(j[k])?j[k][0]:j[k];});}finally{clearTimeout(x);}}));
  return out;
}
async function trMyMemory(t,from,to){
  const r=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(t.slice(0,480))+'&langpair='+encodeURIComponent((from||'es')+'|'+to));
  if(!r.ok)throw new Error('m'+r.status);const j=await r.json();
  const o=j&&j.responseData&&j.responseData.translatedText;if(!o||/MYMEMORY WARNING/i.test(o))throw new Error('m');return o;
}
/* v217 : mémoire vive + textes déjà en route (un clic pendant la préparation attend la même réponse, il ne redemande rien).
   Le traducteur de Chrome et Google partent vraiment ensemble : le premier arrivé gagne (avant : jusqu'à 5 s d'attente sur Chrome d'abord). */
const TRM=new Map(),TRP=new Map();
const tnorm=t=>String(t==null?'':t).replace(/\s+/g,' ').trim();
const plainT=t=>{t=String(t==null?'':t);if(!/[<&]/.test(t))return tnorm(t);const d=document.createElement('div');d.innerHTML=t;return tnorm(d.textContent);};
function tget(to,s){const k=hkey(to,s);if(TRM.has(k))return TRM.get(k);const v=trCache()[k];return v==null?null:v;}
function tput(to,s,v){const k=hkey(to,s);TRM.set(k,v);trCache()[k]=v;trSave();}
const must=p=>p.then(r=>{if(!r||r.some(x=>x==null))throw new Error('vide');return r;});
async function trAsk(L,from,to,bg){
  /* langue mal devinée = Google rend le texte tel quel → on redemande en le laissant deviner */
  const same=r=>{const W=L.map((s,i)=>i).filter(i=>L[i].length>14);return from&&W.length&&W.filter(i=>r[i]===L[i]).length>W.length/2;};
  const goo=must(trGoogleBatch(L,to,from).then(r=>same(r)?trGoogleBatch(L,to,''):r));
  try{return await(bg?goo:Promise.any([goo,must(trNative(L,from,to))]));}catch(e){if(bg)return null;}
  return Promise.all(L.map(async s=>{try{return (await trGoogle(s,to)).t;}catch(e){try{return await trMyMemory(s,from,to);}catch(e2){return null;}}}));
}
async function translate(texts,to,o){
  const src=texts.map(tnorm),out=new Array(src.length),need=[],wait=[],bg=!!(o&&o.bg);let from='';
  src.forEach((s,i)=>{if(!s){out[i]='';return;}const v=tget(to,s);if(v!=null){out[i]=v;return;}const p=TRP.get(hkey(to,s));if(p)wait.push([i,p]);else need.push(i);});
  if(need.length){
    const U=[...new Set(need.map(i=>src[i]))];from=detect(src.join(' '));
    const J1=trAsk(U,from,to,bg).catch(()=>null),mine=U.map((s,k)=>{const p=J1.then(r=>r&&r[k]!=null?r[k]:null);TRP.set(hkey(to,s),p);return p;});
    const r=await J1;U.forEach((s,k)=>{const h=hkey(to,s);if(TRP.get(h)===mine[k])TRP.delete(h);if(r&&r[k]!=null)tput(to,s,r[k]);});
    need.forEach(i=>{const v=tget(to,src[i]);if(v!=null)out[i]=v;});
  }
  for(const [i,p] of wait){const v=await p;if(v!=null)out[i]=v;}
  if(!bg){const M=wait.map(w=>w[0]).filter(i=>out[i]==null);if(M.length){const r=await trAsk(M.map(i=>src[i]),detect(src.join(' ')),to);M.forEach((i,k)=>{if(r[k]!=null){out[i]=r[k];tput(to,src[i],r[k]);}});}}   /* la préparation avait échoué */
  return {out,from};
}
/* déjà traduit ? → tout de suite, sans attendre (sinon null) */
window.kcTrNow=function(texts,to){const o=[];for(const t of texts){const s=tnorm(t),v=s?tget(to,s):'';if(v==null)return null;o.push(v);}return o;};
/* v217 : les questions du QCM traduites à l'avance, 8 par 8, dès que l'étudiant a choisi une langue une fois → au clic, le texte est déjà là */
const WARM={on:false,next:null,off:0};
async function trWarm(qs,to){
  if(!to||!qs||!qs.length||navigator.onLine===false||Date.now()<WARM.off||(navigator.connection&&navigator.connection.saveData))return;
  if(WARM.on){WARM.next=[qs,to];return;}WARM.on=true;
  try{const by={};
    for(const q of qs){const T=[q.question].concat(q.answers||[],q.expl?[q.expl]:[]).map(plainT).filter(Boolean),l=detect(T.join(' '));if(l===to)continue;const N=T.filter(s=>tget(to,s)==null&&!TRP.has(hkey(to,s)));if(N.length)(by[l]=by[l]||[]).push(N);}
    const ch=[];for(const l in by){let c=[];by[l].forEach(N=>{if(c.length&&c.length+N.length>40){ch.push(c);c=[];}c=c.concat(N);});if(c.length)ch.push(c);}
    let k=0,bad=0;await Promise.all([0,1,2].map(async()=>{while(k<ch.length&&bad<2){const c=ch[k++];const {out}=await translate(c,to,{bg:1});if(out.every(x=>x==null))bad++;}}));
    if(bad>1)WARM.off=Date.now()+6e4;   /* Google refuse : on laisse tranquille une minute */
  }catch(e){}
  WARM.on=false;const n=WARM.next;WARM.next=null;if(n)trWarm(n[0],n[1]);
}
/* les 60 questions qui arrivent, une fois la question affichée */
function trWarmSoon(L,i){const to=LS('kp_tr_lang','');if(!to)return;const s=sess(),Q=L||(s&&s.qs)||[],a=L?i||0:s?s.cur||0:0;setTimeout(()=>trWarm(Q.slice(a,a+60),to),L?60:250);}
window.kcTrWarm=trWarmSoon;
/* éléments de la question affichée */
function trTargets(){
  const L=[];const q=$('qq');if(q)L.push(q);
  document.querySelectorAll('#qopts .ob .otxt').forEach(e=>L.push(e));
  const ex=$('qexpl');if(ex&&ex.style.display!=='none'){const p=ex.querySelector('.kq-note-body');if(p)L.push(p);}
  return L.filter(e=>e&&e.textContent.trim());
}
async function trApply(to,silent){
  const q=curQ();if(!q)return;
  if(window.kcPhraseOff)window.kcPhraseOff();   /* v219 */
  const els=trTargets();if(!els.length)return;
  /* v87 : le texte d'origine est repris à chaque fois que l'élément a changé (avant : on gardait celui de la 1re question) */
  els.forEach(e=>{if(e._kstOrig==null||e.innerHTML!==e._kstTrH)e._kstOrig=e.innerHTML;});
  const texts=els.map(e=>{const d=document.createElement('div');d.innerHTML=e._kstOrig;return (d.innerText||d.textContent||'').trim();});
  const src=detect(texts.join(' '));
  if(src&&src===to){if(!silent)notify('Cette question est déjà dans cette langue','ok');return;}
  const now=window.kcTrNow(texts,to);if(!now){TR.busy=true;setTrBtn();}
  try{
    const {out,from}=now?{out:now,from:src}:await translate(texts,to);
    if(curQ()!==q||els.some(e=>!e.isConnected))return;
    let ok=0;els.forEach((e,i)=>{if(out[i]){e.textContent=out[i];e._kstTrH=e.innerHTML;e.classList.add('kq-trd');ok++;}});
    if(!ok){notify('Traduction impossible pour l’instant (connexion ?)','err');return;}
    TR.shown={qid:q.id,to,from:from||src};
    trNote();trPrefetch(to);
  }catch(e){notify('Traduction impossible pour l’instant','err');}
  finally{TR.busy=false;setTrBtn();}
}
function trRestore(){
  document.querySelectorAll('.kq-trd').forEach(e=>{if(e._kstOrig!=null&&e.innerHTML===e._kstTrH)e.innerHTML=e._kstOrig;e._kstOrig=null;e._kstTrH=null;e.classList.remove('kq-trd');});
  TR.shown=null;trNote();
}
function trReset(){document.querySelectorAll('#qq,#qopts .otxt,#qexpl .kq-note-body,.kq-trd').forEach(e=>{e._kstOrig=null;e._kstTrH=null;e.classList.remove('kq-trd');});}
function trPrefetch(to){const s=sess();if(s&&s.qs)trWarm(s.qs.slice(s.cur||0,(s.cur||0)+60),to);}
function trNote(){
  let n=$('kq-tr-note');const q=$('qq');
  if(!TR.shown){if(n)n.remove();setTrBtn();return;}
  if(!n&&q){n=document.createElement('div');n.id='kq-tr-note';n.className='kq-tr-note';q.parentNode.insertBefore(n,q);}
  if(!n)return;
  const L=LANGS.find(x=>x[0]===TR.shown.to);
  n.innerHTML=`<span class="ms">translate</span><span>Traduit ${LNAME[TR.shown.from]||''} en ${esc(L?L[1]:TR.shown.to)}</span><button type="button" data-tr="orig">Voir l’original</button>`;
  n.querySelector('[data-tr]').onclick=()=>{TR.sticky=null;trRestore();};
  setTrBtn();
}
function trGo(btn){
  if(TR.busy)return;
  if(TR.shown){TR.sticky=null;trRestore();return;}
  if(LS('kp_tr_lang','')===''){trMenu(btn);return;}   /* 1re fois : on choisit la langue */
  const l=trCfg().lang;TR.sticky=l;trApply(l);trPrefetch(l);
}
function setTrBtn(){const b=$('kq-tr-btn');if(!b)return;{const L=LANGS.find(x=>x[0]===trCfg().lang);b.title=TR.shown?'Revenir à l’original':LS('kp_tr_lang','')?'Traduire en '+(L?L[1].toLowerCase():'')+' (flèche : autre langue)':'Traduire la question';}b.classList.toggle('on',!!TR.shown);b.classList.toggle('busy',TR.busy);b.querySelector('.ms').textContent=TR.busy?'progress_activity':'translate';}
/* cb (v210) : la question d'une liste → on lui rend la langue choisie, ou 'all' = toutes les questions, ou '' = l'original */
function trMenu(btn,cb,shown){
  let m=$('kq-tr-pop');if(m){m.remove();return;}
  const c=trCfg();
  m=document.createElement('div');m.id='kq-tr-pop';m.className='kq-tr-pop';
  m.innerHTML=`<div class="kq-tr-h"><span class="ms">translate</span><b>Traduire la question</b></div>
    <div class="kq-tr-grid">${LANGS.map(([k,n,f])=>`<button type="button" data-l="${k}" class="${(cb?shown:TR.shown&&TR.shown.to)===k?'on':''}"><span class="kq-tr-f">${f}</span>${esc(n)}</button>`).join('')}</div>
    <label class="kq-tr-auto"><input type="checkbox"${c.auto?' checked':''}><span>Traduire toutes les questions en <b>${esc((LANGS.find(x=>x[0]===c.lang)||LANGS[0])[1])}</b></span></label>
    ${(cb?shown:TR.shown)?'<button type="button" class="kq-tr-orig" data-l="">Revenir à l’original</button>':''}`;
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(),w=300;
  m.style.top=Math.round(r.bottom+8)+'px';m.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.right-w)))+'px';
  m.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;const l=b.dataset.l;m.remove();
    if(cb){if(l)SS('kp_tr_lang',l);cb(l);return;}
    if(!l){TR.sticky=null;trRestore();SS('kp_tr_auto','0');return;}
    SS('kp_tr_lang',l);TR.sticky=l;trRestore();trApply(l);trPrefetch(l);});
  m.querySelector('.kq-tr-auto input').addEventListener('change',e=>{SS('kp_tr_auto',e.target.checked?'1':'0');if(cb){m.remove();if(LS('kp_tr_lang','')==='')SS('kp_tr_lang',c.lang);cb(e.target.checked?'all':'none');return;}if(e.target.checked){m.remove();trRestore();trApply(trCfg().lang);}});
  setTimeout(()=>document.addEventListener('pointerdown',function o(ev){if(!m.contains(ev.target)&&ev.target!==btn){m.remove();document.removeEventListener('pointerdown',o,true);}},true),0);
}
window.kcTranslate=translate;window.kcTrMenu=trMenu;window.kcTrDetect=detect;

/* ═════════════ 3. Réviser avec le cours à côté ═════════════ */
const ST={open:false,cid:null,rec:null,pdf:null,ix:null,pages:[],zoom:1,io:null,hits:[],hi:0,pick:false,mode:'pdf',srch:[],si:0,want:false,loading:null};
let dbP=null;
function db(){
  if(!dbP)dbP=new Promise((res,rej)=>{const r=indexedDB.open('kineplus-study',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('pdfs'))r.result.createObjectStore('pdfs',{keyPath:'id'});};
    r.onsuccess=()=>res(r.result);r.onerror=()=>{dbP=null;rej(r.error);};});   /* v219 : une ouverture ratée est retentée la fois d'après */
  return dbP;
}
async function tx(mode,fn){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('pdfs',mode),s=t.objectStore('pdfs');let out;const r=fn(s);if(r)r.onsuccess=()=>{out=r.result;};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('mémoire pleine ?'));});}
const recRaw=id=>tx('readonly',s=>s.get(id)).catch(()=>tx('readonly',s=>s.get(id))).catch(()=>null);
/* v141 : cours venant d'une annale reliée (course.caId) → le PDF, ses passages et les liens du projet Cours ↔ Annales, sans recopier le PDF ;
   seuls les choix faits ici (liens à la main, IA) sont gardés, sous « cal:<cours> ». */
async function recGet(id){
  const r=await recRaw(id);if(r)return r;
  const c=courseOf(id);if(!c||!c.caId)return null;
  /* v219 : juste après un rechargement, les outils PDF ne sont pas encore là (chargés 1 à 3 s plus tard) → on les attend.
     Avant : « pas de cours », et le panneau demandait de rajouter le PDF alors qu'il était bien là. */
  if(!window._caEngine)try{await KNeed('pdf',true);}catch(e){}
  if(!window._caEngine)return null;
  const pid=await caOk(c),P=pid?await projGet(pid):null;if(!P||!P.course){if(pid)PJ.delete(pid);return null;}
  const o=await recRaw('cal:'+id)||{},links={},ai={},sure={},by={},sp=new Map((P.segs||[]).map(s=>[s.id,s.p]));   /* v150 : sure = page écrite dans l'annale ; by = pages reliées, thème par thème */
  (G('questions',[])||[]).forEach(q=>{const l=q.ca&&(P.links||{})[q.ca],k=l&&l.segs&&(courseOf(q.courseId)||{}).caId===c.caId?sp.get(l.segs[0]):0;if(k)(by[q.courseId]=by[q.courseId]||[]).push(k);});
  (G('questions',[])||[]).forEach(q=>{if(q.courseId!==id||!q.ca)return;const l=(P.links||{})[q.ca];if(!l||!l.segs||!l.segs.length)return;if(l.src==='main'||l.ok)links[q.id]=l.segs.slice();else if(!/^(ia|local|tema)$/.test(l.src))ai[q.id]=l.segs.slice();if(l.src==='page'||l.src==='hl')sure[q.id]=l.src==='hl'?2:1;});   /* v200 : passages devinés par l'ancienne recherche → refaits par kc-ref.js */
  /* v154 : choix d'avant v153 → pages décalées gardées en copie. Une seule fois (o.fixV) : la vieille page part si une autre reste ; le projet donne toujours la page automatique à jour */
  const oc=await recRaw('cal:ocr-'+P.id)||{},pn=(P.pages||[]).length,oOk=oc.ocrD&&oc.ocrD.n===pn&&oc.ocrD.v===2,hasO=P.ocrD&&P.ocrD.n===pn,segs=(P.segs||[]).concat((o.mine||[]).filter(s=>!sp.has(s.id)&&!s.ocr),oOk&&!hasO?oc.segs||[]:[]);   /* v207 : images lues une seule fois pour tous les thèmes d'un même cours */   /* v202 : pages ajoutées ou enlevées depuis → images relues */
 segs.forEach(s=>sp.set(s.id,s.p));
  if(!o.fixV){const pq=new Map((P.qs||[]).map(q=>[q.id,q])),al=P.pgAl;(G('questions',[])||[]).forEach(q=>{const p=q.courseId===id&&q.ca&&pq.get(q.ca),w=p&&p.coursP||[];if(!w.length)return;if(o.ai)delete o.ai[q.id];
    const L=(o.links||{})[q.id];if(!L||!al)return;const ok=w.map(x=>al[x]!=null?al[x]:x),k=L.filter(x=>{const y=sp.get(x);return !(w.includes(y)&&!ok.includes(y));});if(k.length===L.length)return;if(k.some(x=>sp.has(x)))o.links[q.id]=k;else delete o.links[q.id];});}
  const lost={},pl=new Map((P.qs||[]).map(q=>[q.id,q]));(G('questions',[])||[]).forEach(q=>{const p=q.courseId===id&&q.ca&&pl.get(q.ca);if(p&&(p.coursP||[]).length&&!(P.links||{})[q.ca])lost[q.id]=1;});   /* v154 : page de l'annale introuvable dans ce cours → on n'en devine pas une autre */
  return {id,virt:1,ca:P.id,ed:(P.ed||{}).course||[],name:P.courseName||(P.name+'.pdf'),size:P.course.byteLength,at:P.created||0,buf:P.course,segs,pages:P.pages,lineV:P.lineV,al:P.pgAl||null,links:Object.assign(links,o.links),ai,llm:o.llm||{},ocrD:hasO?P.ocrD:oOk?oc.ocrD:null,pgNo:P.pgNo||0,sure,by,lost};
}
const recPut=o=>o&&o.virt?tx('readwrite',s=>s.put({id:'cal:'+o.id,links:o.links||{},llm:o.llm||{},mine:(o.segs||[]).filter(x=>x.mine),fixV:1})).then(()=>o.ocrD&&tx('readwrite',s=>s.put({id:'cal:ocr-'+o.ca,ocrD:o.ocrD,segs:(o.segs||[]).filter(x=>x.ocr)}))):(window._kcPS&&window._kcPS.touchS(o),tx('readwrite',s=>s.put(o)));
const recDel=id=>{if(window._kcPS)window._kcPS.gone('st',id);return tx('readwrite',s=>s.delete(id));};
const recKeys=()=>tx('readonly',s=>s.getAllKeys()).catch(()=>[]);
let KEYS=null;
document.addEventListener('kc-docs',()=>{KEYS=null;PJ.clear();});   /* v231 : un PDF vient d'arriver du compte (kc-sync.js) */
async function hasPdf(cid){if(!KEYS)KEYS=new Set(await recKeys());return KEYS.has(cid)||!!(await caOk(courseOf(cid)));}
window.kcStudyHas=hasPdf;
/* v232 : une annale reliée à un cours effacé, refait ou pas encore arrivé du compte disait « j'ai ton PDF », puis le panneau le redemandait.
   caOk(cours) = numéro du projet qui a VRAIMENT le PDF : celui de l'annale, sinon le même PDF d'annale relié ailleurs. */
const PJ=new Map();
/* v233 : le PDF du panneau comme un projet « Mes PDF », pour kc-mes-pdf.js (organiser les pages) et kc-themes-pdf.js (thèmes).
     proj()          {id,name,course,pages,segs,links,ed,…} : le projet du cours relié, ou une copie du PDF rangé dans ce cours
     save(P,to)      enregistre ; to = {ancienne page:{n:nouvelle}} quand des pages ont bougé (les images déjà lues et les passages choisis ici suivent)
     themes(f)       change seulement les thèmes : f(pages) */
window.kcStudyProj={
  async flush(){const K=window._k91;if(K&&K.SV){K.stSave();K.lkFlush();}if(window._kcPS)await window._kcPS.idle();},
  async proj(){
    const r=ST.rec;if(!r||!ST.pdf)return null;await this.flush();const K=window._k91,L=K&&K.SV&&K.SV.rec===r?JSON.parse(JSON.stringify(K.SV.P.ed.study||[])):r.ed||[];
    if(r.virt){const P=await projGet(r.ca);if(!P)return null;P.ed=Object.assign({},P.ed,{course:L});return P;}
    const lk={};Object.entries(r.links||{}).forEach(([q,v])=>{lk[q]={segs:(v||[]).slice()};});
    return {id:'st:'+ST.cid,name:String(r.name||'Cours').replace(/\.pdf$/i,''),course:r.buf,pages:r.pages||[],segs:r.segs||[],links:lk,ed:{course:L}};
  },
  async save(P,to){
    const r=ST.rec,cid=ST.cid,mv=o=>{if(!o||!to)return o;const D0=o.ocrD,p={};if(D0){Object.keys(D0.p||{}).forEach(k=>{if(to[k])p[to[k].n]=D0.p[k];});o.ocrD=Object.assign({},D0,{n:P.pages.length,p});}
      ['segs','mine'].forEach(k=>{if(o[k])o[k]=o[k].filter(s=>to[s.p]).map(s=>Object.assign({},s,{p:to[s.p].n}));});return o;};
    if(r.virt){P.updated=Date.now();await window._caEngine.dbPut(P);PJ.clear();await window.kcStudyMoved(P.id,mv);}
    else{const im=mv({ocrD:r.ocrD,segs:(r.segs||[]).filter(s=>s.ocr)}),n=Object.assign({},r,{buf:P.course,size:P.course.byteLength,pages:P.pages,segs:P.segs.filter(s=>!s.ocr).concat(im.segs||[]),ocrD:im.ocrD||null,ed:(P.ed||{}).course||[],links:{},llm:{},at:Date.now()});
      Object.entries(P.links||{}).forEach(([q,l])=>{if(l&&l.segs&&l.segs.length)n.links[q]=l.segs;});await recPut(n);pdfNameSet(cid,n.name,n.size);}
    if(to&&window.kcSchema)await window.kcSchema.moved(r.virt?'ca:'+P.id+':course':'st:'+cid,to).catch(()=>{});
  },
  async themes(f){
    const r=ST.rec;if(!r)return;await this.flush();f(r.pages);
    if(r.virt)await window._kcPS.edit('ca',r.ca,P=>{f(P.pages);P.updated=Date.now();return true;});else await recPut(r);
    if(window.kcTocDrop)window.kcTocDrop();await tocAgain(r);
  },
  reload(p){return loadCourse(ST.cid,true).then(()=>{if(p)setTimeout(()=>window.kcStudyGoPage(Math.min(p,ST.pages.length),false),60);});},
  get T(){return ST.toc||[];},get ok(){return !!(ST.rec&&ST.pdf&&ST.mode==='pdf');}
};
/* pages d'un cours relié déplacées : les images lues et les passages ajoutés pendant un QCM suivent (mv = où est chaque page) */
window.kcStudyMoved=async(pid,mv)=>{for(const id of ['cal:ocr-'+pid].concat((G('courses',[])||[]).filter(c=>c.caId===pid).map(c=>'cal:'+c.id))){const o=await recRaw(id);if(o)await tx('readwrite',s=>s.put(mv(o))).catch(()=>{});}};
function projGet(id){
  if(window._caEngine)return window._caEngine.dbGet(id).catch(()=>window._caEngine.dbGet(id)).catch(()=>null);
  return new Promise(res=>{let r;try{r=indexedDB.open('kineplus-cours-annales');}catch(e){res(null);return;}
    r.onupgradeneeded=()=>{try{r.transaction.abort();}catch(e){}};r.onerror=()=>res(null);
    r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('projets')){d.close();res(null);return;}const q=d.transaction('projets','readonly').objectStore('projets').get(id);q.onsuccess=()=>{d.close();res(q.result||null);};q.onerror=()=>{d.close();res(null);};};});
}
const ahList=()=>{const X=window.kcAhData?window.kcAhData():null;return X&&X.ready?X.cours:null;};
async function projOk(id){
  if(!id)return false;const L=ahList(),x=L&&L.find(p=>p.id===id);if(x)return x.size>0;
  if(!PJ.has(id)){const t=projGet(id).then(P=>!!(P&&P.course));PJ.set(id,t);t.then(ok=>{if(!ok)PJ.delete(id);});}return PJ.get(id);
}
async function caOk(c){
  if(!c||!c.caId)return null;if(await projOk(c.caId))return c.caId;
  const f=(G('folders',[])||[]).find(x=>x.id===c.folderId),L=ahList()||[],y=f&&L.find(p=>p.size>0&&(p.id===f.caId||f.caKey&&p.ak===f.caKey));return y?y.id:null;
}
/* le cours relié qui contient les mêmes questions que ces thèmes d'annale (la moitié au moins) */
const tkey=s=>String(s||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50);
const isAnn=c=>{const f=c&&(G('folders',[])||[]).find(x=>x.id===c.folderId);return !!(f&&(f.isAnnale||f.type==='annales'));};
async function annFind(ids){
  if(!window.kcAhData||!ids.every(i=>isAnn(courseOf(i))))return null;for(let i=0;i<40&&!ahList();i++){if(!window._caEngine)break;await new Promise(r=>setTimeout(r,150));}
  const S=new Set(ids),T=[...new Set((G('questions',[])||[]).filter(q=>S.has(q.courseId)).map(q=>tkey(q.question)))];if(T.length<3)return null;let b=null,bn=0;
  (ahList()||[]).forEach(x=>{if(!x.size||!x.tq)return;const K=new Set(x.tq.map(t=>t[0])),n=T.filter(t=>K.has(t)).length;if(n>bn){bn=n;b=x;}});return bn>=T.length*.5?b.id:null;
}
/* des thèmes d'annale prennent leur cours dans un projet « Cours reliés » : rien n'est recopié, les questions retrouvent leur page */
async function caLink(ids,P){
  const by=new Map((P.qs||[]).filter(q=>!q.dup).map(q=>[tkey(q.text),q.id])),S=new Set(ids);
  ids.forEach(i=>{const c=courseOf(i);if(c)c.caId=P.id;});(G('questions',[])||[]).forEach(q=>{if(!S.has(q.courseId))return;const k=by.get(tkey(q.question));if(k)q.ca=k;else delete q.ca;});
  if(!KEYS)KEYS=new Set(await recKeys());for(const i of ids){if(KEYS.has(i)){await recDel(i).catch(()=>{});KEYS.delete(i);}await tx('readwrite',s=>s.delete('cal:'+i)).catch(()=>{});pdfNameSet(i,P.courseName||P.name+'.pdf',P.course.byteLength);}
  PJ.clear();if(typeof saveAll==='function')saveAll();
  setTimeout(()=>ids.forEach(i=>{try{document.dispatchEvent(new CustomEvent('kc-coursepdf',{detail:i}));}catch(e){}}),300);
}
/* v88 : nom du PDF de chaque cours (pour voir QUEL cours on a ajouté) — kp_study_names {cid:{n,s,at}} */
function pdfNames(){try{return JSON.parse(localStorage.getItem('kp_study_names')||'{}')||{};}catch(e){return {};}}
function pdfNameSet(cid,n,size){const o=pdfNames();if(n)o[cid]={n,s:size||0,at:Date.now()};else delete o[cid];try{localStorage.setItem('kp_study_names',JSON.stringify(o));}catch(e){}}
async function pdfInfo(cid){const o=pdfNames();if(!(await hasPdf(cid)))return null;if(o[cid])return o[cid];const r=await recGet(cid);if(!r)return null;pdfNameSet(cid,r.name||'cours.pdf',r.size);return pdfNames()[cid];}
window.kcStudyPdfInfo=pdfInfo;
window.kcStudyRec=id=>recGet(id);
/* v125 : retirer le PDF de plusieurs thèmes d'un coup (kc-supprimer.js) */
window.kcStudyDelPdf=async cid=>{try{await recDel(cid);}catch(e){}pdfNameSet(cid,null);if(KEYS)KEYS.delete(cid);if(ST.cid===cid){ST.rec=null;ST.pdf=null;}};   /* v89 : voir le PDF ajouté à un cours */
const fmtSize=b=>b>=1e6?(b/1e6).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(b/1e3))+' Ko';
const courseOf=id=>(G('courses',[])||[]).find(c=>c.id===id);
const E=()=>window._caEngine;
/* projets de Cours ↔ Annales (pour reprendre un PDF de cours déjà importé) */
function caProjects(){
  return new Promise(res=>{let r;try{r=indexedDB.open('kineplus-cours-annales');}catch(e){res([]);return;}
    r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('projets')){d.close();res([]);return;}
      const t=d.transaction('projets','readonly').objectStore('projets').getAll();t.onsuccess=()=>{res((t.result||[]).filter(p=>p&&p.course));d.close();};t.onerror=()=>{res([]);d.close();};};
    r.onerror=()=>res([]);r.onupgradeneeded=()=>{try{r.transaction.abort();}catch(e){}res([]);};});
}
function panel(){
  let p=$('kst');if(p)return p;
  p=document.createElement('aside');p.id='kst';p.className='kst';p.setAttribute('aria-label','Cours');
  p.innerHTML=`<div class="kst-rz" title="Glisser pour élargir"></div>
    <header class="kst-h">
      <span class="kst-hic"><span class="ms">menu_book</span></span>
      <div class="kst-ht"><div class="k141-tt"><b id="kst-name">Cours</b><span id="kst-title" translate="no"></span></div><small id="kst-sub"></small></div>
      <button type="button" class="kst-b kst-hlb" data-st="hl" title="Cacher / montrer les surlignages"><span class="ms">format_ink_highlighter</span></button>
      <button type="button" class="kst-b" data-st="zoomout" title="Plus petit"><span class="ms">zoom_out</span></button>
      <button type="button" class="kst-b" data-st="zoomin" title="Plus grand"><span class="ms">zoom_in</span></button>
      <button type="button" class="kst-b" data-st="menu" title="Plus d’options"><span class="ms">more_vert</span></button>
      <button type="button" class="kst-b" data-st="close" title="Fermer le cours"><span class="ms">close</span></button>
    </header>
    <div class="kst-bar">
      <button type="button" class="kst-find" data-st="find"><span class="ms">my_location</span>Retrouver la question</button>
      <label class="kst-srch"><span class="ms">search</span><input id="kst-q" type="search" placeholder="Chercher dans le cours…" autocomplete="off"></label>
    </div>
    <div class="kst-hits" id="kst-hits"></div>
    <div class="kst-sc" id="kst-sc"><div class="kst-pages" id="kst-pages"></div></div>`;
  ($('screen-quiz')||document.body).appendChild(p);
  p.addEventListener('click',onPanelClick);
  const q=p.querySelector('#kst-q');
  q.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();doSearch(q.value,e.shiftKey?-1:1);}if(e.key==='Escape'){q.value='';q.blur();}});
  q.addEventListener('keyup',e=>e.stopPropagation());
  /* largeur à la souris */
  const rz=p.querySelector('.kst-rz');
  rz.addEventListener('pointerdown',e=>{e.preventDefault();rz.setPointerCapture(e.pointerId);document.body.classList.add('kst-rzing');
    const mv=ev=>{const w=Math.max(320,Math.min(innerWidth-420,innerWidth-ev.clientX));document.documentElement.style.setProperty('--kst-w',w+'px');};
    const up=()=>{rz.removeEventListener('pointermove',mv);document.body.classList.remove('kst-rzing');SS('kp_study_w',getComputedStyle(document.documentElement).getPropertyValue('--kst-w').trim());relayout();};
    rz.addEventListener('pointermove',mv);rz.addEventListener('pointerup',up,{once:true});});
  const w=LS('kp_study_w','');if(w)document.documentElement.style.setProperty('--kst-w',w);
  return p;
}
function onPanelClick(e){
  const b=e.target.closest('[data-st]');
  if(!b){const seg=e.target.closest('.kst-seg');if(seg&&ST.pick&&Date.now()-(ST.dragT||0)>500)pickCell(seg,e);return;}
  const a=b.dataset.st;
  if(a==='close')studyClose(true);
  else if(a==='zoomin'){ST.zoom=Math.min(2.6,+(ST.zoom+.2).toFixed(2));relayout();}
  else if(a==='zoomout'){ST.zoom=Math.max(.35,+(ST.zoom-.2).toFixed(2));relayout();}
  else if(a==='find'){const q=curQ();if(q){ST.reveal=true;goTo(q,true);}}
  else if(a==='hl'){const on=!hlOn();SS('kp_study_hl',on?'1':'0');ST.reveal=false;syncHlBtn();renderHits();redrawAll();notify(on?'Surlignages affichés':'Surlignages cachés : le cours ne t’indique plus la réponse','ok');}
  else if(a==='reveal'){const q=curQ();if(q){ST.reveal=true;goTo(q,true);}}
  else if(a==='menu')menu(b);
  else if(a==='outp'){const q=curQ();if(q){ST.outOk=q.id;ST.reveal=true;goTo(q,true);}}
  else if(a==='hit'){ST.fo=null;ST.hi=+b.dataset.i;showHit(true);}
  else if(a==='fogo')foShow(true);
  else if(a==='foall'){const q=curQ();ST.fo=null;if(q)goTo(q,true);}
  else if(a==='pick')setPick(!ST.pick);
  else if(a==='unpick')clearPick();
  else if(a==='undopick')undoPick();
  else if(a==='llm')llmSet(true);
  else if(a==='addpdf')choosePdf(ST.cid);
  else if(a==='retry')loadCourse(ST.cid,true);
  else if(a==='ca')useCA(+b.dataset.i);
  else if(a==='camore'){b.parentElement.querySelectorAll('[hidden]').forEach(x=>{x.hidden=false;});b.remove();}
  else if(a==='fiche')openFiche();
  else if(a==='pdfmode'){ST.mode='pdf';loadCourse(ST.cid,true);}
}
function menu(btn){
  const items=[['pick','ads_click',ST.pick?'Terminer le choix du passage':'Choisir le passage moi-même'],['addpdf','upload_file',ST.rec?'Changer le PDF de ce cours':'Ajouter le PDF de ce cours']];
  if(curQ()&&window.kcIsOut)items.push(['out',window.kcIsOut(curQ())?'menu_book':'link_off',window.kcIsOut(curQ())?'Cette question EST dans le cours':'Cette question n’est pas dans le cours']);
  if(ST.rec)items.push(['delpdf','delete','Retirer le PDF de ce cours']);
  if(typeof getFiche==='function'&&ST.cid&&getFiche(ST.cid)&&getFiche(ST.cid).content)items.push(['fiche','description','Voir la fiche du cours']);
  items.push(['auto',LS('kp_study_auto','1')!=='0'?'toggle_on':'toggle_off','Aller au passage après chaque réponse']);
  if(ST.rec&&window.kcBarsHid)items.push(['bars',window.kcBarsHid()?'toggle_on':'toggle_off','Cacher les barres de couleur du bord']);
  if(ST.rec&&window.KREF)items.push(['oth',othOn()?'toggle_on':'toggle_off','Montrer où sont les autres réponses (A, B, C, D)']);
  if(ST.rec&&window.KAI&&window.KREF)items.push(['llm',llmOn()?'toggle_on':'toggle_off','Vérifier les passages avec l’IA']);
  if(ST.rec&&ST.rec.llm&&Object.keys(ST.rec.llm).length)items.push(['aireset','refresh','Refaire la vérification de l’IA']);
  let m=$('kst-menu');if(m){m.remove();return;}
  m=document.createElement('div');m.id='kst-menu';m.className='kst-menu';
  m.innerHTML=items.map(([k,ic,t])=>`<button type="button" data-m="${k}"><span class="ms">${ic}</span>${esc(t)}</button>`).join('')+window.kcHlRow();
  document.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.top=Math.round(r.bottom+6)+'px';m.style.left=Math.round(Math.max(8,r.right-280))+'px';
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-m]');if(!b)return;m.remove();const k=b.dataset.m;
    if(k==='out'){const q=curQ();if(!q)return;const v=!window.kcIsOut(q);window.kcSetOut(q,v);if(v&&ST.rec&&ST.rec.links&&ST.rec.links[q.id]){delete ST.rec.links[q.id];recPut(ST.rec).catch(()=>{});}computeHits(q);ST.hi=0;renderHits();redrawAll();if(window.kcQView&&window.kcQView.S.on)window.kcQView.redo();notify(v?'Notée « hors cours » : tu peux l’enlever avec le filtre':'Remise dans le cours','ok');return;}
    if(k==='pick')setPick(!ST.pick);else if(k==='addpdf')choosePdf(ST.cid);else if(k==='fiche')openFiche();
    else if(k==='bars')window.kcBarsSet(!window.kcBarsHid());
    else if(k==='llm')llmSet(!llmOn());
    else if(k==='oth'){SS('kp_study_oth',othOn()?'0':'1');redrawAll();}
    else if(k==='aireset'){if(ST.rec){ST.rec.llm={};recPut(ST.rec).catch(()=>{});}LLM.off=false;const q=curQ();if(q)goTo(q,true);if(!llmOn())notify('Passages recalculés','ok');}
    else if(k==='auto'){SS('kp_study_auto',LS('kp_study_auto','1')!=='0'?'0':'1');notify(LS('kp_study_auto','1')!=='0'?'Le cours suivra tes réponses':'Le cours ne bouge plus tout seul','ok');}
    else if(k==='delpdf'){const ok=typeof kcConfirm==='function'?await kcConfirm('Retirer le PDF de ce cours ? (Tes questions ne changent pas.)',{danger:true,ok:'Retirer'}):true;if(!ok)return;await recDel(ST.cid);pdfNameSet(ST.cid,null);if(KEYS)KEYS.delete(ST.cid);ST.rec=null;ST.pdf=null;loadCourse(ST.cid,true);}});
  setTimeout(()=>document.addEventListener('pointerdown',function o(ev){if(!m.contains(ev.target)){m.remove();document.removeEventListener('pointerdown',o,true);}},true),0);
}
/* v120 : intensité des surlignages (cours du QCM + Cours ↔ Annales), réglable dans le menu ⋮ */
function hlInt(){const v=+LS('kp_hl_int','81');return v>=20&&v<=100?v:81;}
function hlIntApply(){document.documentElement.style.setProperty('--kp-hl',(hlInt()/100).toFixed(2));}
hlIntApply();
window.kcHlRow=function(){const v=hlInt();return `<div class="kp-hlrow"><span class="ms">opacity</span><label><span>Couleur des surlignages</span><input type="range" min="20" max="100" step="5" value="${v}" aria-label="Intensité de la couleur des surlignages"><small><i>Plus clair</i><i>Plus fort</i></small></label></div>`;};
document.addEventListener('input',e=>{const i=e.target.closest&&e.target.closest('.kp-hlrow input');if(!i)return;SS('kp_hl_int',String(i.value));hlIntApply();});
const hlOn=()=>LS('kp_study_hl','1')!=='0';
function syncHlBtn(){const b=document.querySelector('#kst .kst-hlb');if(!b)return;const on=hlOn();b.classList.toggle('off',!on);b.title=on?'Cacher les surlignages (pour ne pas voir la réponse)':'Montrer les surlignages';}
/* v87 : bouton « Voir où c'est dans le cours » (à côté de Traduire) */
function findInCourse(opt){
  const q=curQ();if(!q)return;
  if(!q.courseId){notify('Cette question n’est rangée dans aucun cours','err');return;}
  ST.reveal=true;ST.wantO=opt!=null&&curA()?{id:q.id,i:opt}:null;   /* v220 : une réponse (A, B, C, D) précise */
  if(!ST.open){ST.goAfter=true;studyOpen();return;}
  if(ST.loading&&q.courseId===ST.cid){ST.goAfter=true;return;}
  if(q.courseId!==ST.cid){ST.goAfter=true;loadCourse(q.courseId);return;}
  goTo(q,true);
}
window.kcFindInCourse=o=>findInCourse(typeof o==='number'?o:null);
/* v89 : le cours reste affiché quand on revient sur le QCM (mémorisé par cours, oublié quand on le ferme soi-même) */
const OPENK='kp_study_open';
function openMark(cid,on){if(!cid)return;const o=J(OPENK,{});if(on)o[cid]=Date.now();else delete o[cid];JS(OPENK,o);}
function autoReopen(){
  const q=curQ();if(!q||!q.courseId||ST.open||!inQuiz())return;
  if(!J(OPENK,{})[q.courseId])return;
  hasPdf(q.courseId).then(h=>{if(h&&inQuiz()&&!ST.open){const q2=curQ();if(q2&&q2.courseId===q.courseId)studyOpen();}});
}
/* v223 : le cours arrive et part en glissant. La place est donnée d'un seul coup (une seule mise en page, même avec 300 questions), puis tout glisse de l'ancienne place à la nouvelle
   avec des transform : fluide même pendant que le PDF se charge. Animations réduites → rien. */
const calmA=()=>document.body.classList.contains('kc-calm')||!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const spots=()=>[['.kq-col',.5],['#kq-bar .kq-tools',1]].map(([s,k])=>{const e=document.querySelector('#screen-quiz '+s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {e,x:r.left+r.width*k};});
let SLD=[];
function slide(on,was){
  SLD.forEach(a=>{try{a.cancel();}catch(e){}});SLD=[];const p=$('kst');if(!p)return;p.classList.remove('kst-bye');if(calmA()||!p.animate)return;
  const o=on?{duration:460,easing:'cubic-bezier(.22,1,.36,1)'}:{duration:320,easing:'cubic-bezier(.45,.05,.55,1)'};
  if(!on)p.classList.add('kst-bye');
  const far=matchMedia('(max-width:900px)').matches?'translateY(102%)':'translateX(102%)',a=p.animate(on?[{transform:far},{transform:'none'}]:[{transform:'none'},{transform:far}],o),end=()=>{if(SLD.includes(a))p.classList.remove('kst-bye');};
  a.onfinish=end;SLD.push(a);const mine=SLD;setTimeout(()=>{mine.forEach(x=>{try{x.finish();}catch(e){}});if(SLD===mine)end();},900);   /* onglet caché pendant l'animation : le cours ne reste pas dehors */
  spots().forEach((n,i)=>{const w=was[i];if(!n||!w)return;const d=w.x-n.x;if(Math.abs(d)>1)SLD.push(n.e.animate([{transform:`translateX(${d}px)`},{transform:'none'}],o));});
}
function studyOpen(){
  if(!inQuiz())return;
  const new1=!document.body.classList.contains('kst-on'),was=new1&&!calmA()?spots():[];
  panel();syncHlBtn();ST.open=true;document.body.classList.add('kst-on');if(new1)slide(true,was);
  const b=$('kq-study-btn');if(b)b.classList.add('on');
  const q=curQ();loadCourse(q?q.courseId:null);
  if(q&&q.courseId)openMark(q.courseId,true);
}
function studyClose(user){
  const had=inQuiz()&&document.body.classList.contains('kst-on'),was=had&&!calmA()?spots():[];ST.open=false;document.body.classList.remove('kst-on');if(had)slide(false,was);const b=$('kq-study-btn');if(b)b.classList.remove('on');
  if(user){SS('kp_study_last','0');const q=curQ();openMark((q&&q.courseId)||ST.cid,false);if(ST.cid)openMark(ST.cid,false);}setPick(false);
}
window.kcStudyOpen=studyOpen;window.kcStudyClose=studyClose;
function sub(t){const s=$('kst-sub');if(s)s.textContent=t||'';}
/* v141 : « TEMA 28 · Corrientes interferenciales » — le vrai titre du document, à côté du nom du cours.
   1) le thème du même numéro dans un PDF groupé ; 2) les plus grandes lettres des 2 premières pages ; 3) le nom du fichier. */
const ttN=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const TT_N=/^\s*(tema|th[eè]me|chapitre|cap[ií]tulo|unidad|lecci[oó]n|le[cç]on|bloque|m[oó]dul[eo]|module|cours|ue|partie|parte)\s*n?[°º.]?\s*(\d+|[ivxl]+)\b[\s.:·–—-]*/i;
function setTitle(t){const e=$('kst-title'),n=$('kst-name');if(!e)return;const a=ttN(n&&n.textContent),b=ttN(t);const same=!b||a===b||a.includes(b)||(a.length>14&&b.includes(a));e.textContent=same?'':t;const h=e.closest('.k141-tt');if(h)h.title=(n?n.textContent:'')+(same?'':' — '+t);}
const ttClean=t=>{t=String(t||'').replace(/\s+/g,' ').replace(TT_N,'').replace(/^[\s.:·–—-]+|[\s.:·–—-]+$/g,'');if(t.length>6&&t===t.toUpperCase())t=t.charAt(0)+t.slice(1).toLowerCase();return t.length>110?t.slice(0,108).replace(/\s\S*$/,'')+'…':t;};
async function docTitle(pdf,rec,name){
  const num=(String(name).match(/(\d+)/)||[])[1];
  if(window.kcTocDetect&&rec.segs&&num){try{const T=window.kcTocDetect(rec.segs,rec.pages,pdf.numPages)||[],t=T.length>1&&T.find(x=>x.n===+num&&x.title);if(t)return ttClean(t.title);}catch(e){}}
  for(let p=1;p<=Math.min(2,pdf.numPages);p++){
    const pg=await pdf.getPage(p),H=pg.getViewport({scale:1}).height,tc=await pg.getTextContent(),L=[];
    for(const it of tc.items){const s=it.str;if(!s||!s.trim())continue;const h=Math.hypot(it.transform[2],it.transform[3])||it.height,y=it.transform[5],l=L.find(q=>Math.abs(q.y-y)<h*.45&&Math.abs(q.h-h)<h*.3);if(l)l.s.push([it.transform[4],s,it.width]);else L.push({y,h,s:[[it.transform[4],s,it.width]]});}
    for(const l of L){l.s.sort((a,b)=>a[0]-b[0]);let t='',x=null;for(const q of l.s){if(x!=null&&q[0]-x>l.h*.18)t+=' ';t+=q[1];x=q[0]+q[2];}l.t=t.replace(/\s+/g,' ').trim();}
    const ok=L.filter(l=>l.t.replace(/[^A-Za-zÀ-ÿ]/g,'').length>2&&!/universidad|universit|facult|grado en|departamento|profesor|www\.|@|^p[aá]gina|^\d+$|copyright|©|^(índice|indice|sommaire|contenidos?|objetivos|table des mati)/i.test(l.t));
    const R=ok.filter(l=>ttClean(l.t).length>3);if(!R.length)continue;
    const M=Math.max(...R.map(l=>l.h)),all=ok.map(l=>l.h).sort((a,b)=>a-b),med=all[all.length>>1];
    if(R.length>4&&M<med*1.18)continue;
    const B=R.filter(l=>l.h>M*.86).sort((a,b)=>b.y-a.y),G=[B[0]];for(const l of B.slice(1)){if(G.length<4&&G[G.length-1].y-l.y<M*2.1)G.push(l);else break;}
    const t=ttClean(G.map(l=>l.t).join(' '));if(t.length>3&&t.length<140)return t;
  }
  const f=ttClean(String((rec&&rec.name)||'').replace(/\.pdf$/i,'').replace(/[_]+/g,' ').replace(/\s*\(\d+\)$/,'').replace(/^.*\b(?:tema|unidad|chapitre|cap[ií]tulo)\s*\d+[\s.:·–—-]+(?=\S{3})/i,''));
  return /^(cours|apuntes|document|scan|sans titre|untitled|file|pdf)?\s*\d*$/i.test(f)?'':f;
}
window._kstTitle=docTitle;
/* ═════ v150 : le cours ne montre que les thèmes du QCM ═════
   ST.only = {key, R:[{a,b,label}] des thèmes révisés, all:bool, one:bool, n:thèmes qu'on sait filtrer} ou null (rien à filtrer).
   v233 : trois choix dans la bande des thèmes : « Ce thème » (one : seulement celui de la question, il suit les questions), « Mes thèmes », « Tout » (kp_study_all, kp_study_one).
   Une question ne renvoie qu'à SON thème : pages écrites dans l'annale ∩ pages du thème. Le reste est dit (« p. 303 · Tema 7 ») mais jamais ouvert tout seul. */
const SEEN=new WeakMap();
function onlySet(T){
  const s=sess();ST.only=null;ST.own=null;if(!s||!s.qs||!window.kcThemePages||!T||!ST.rec)return;
  const set=SEEN.get(s)||new Set();s.qs.forEach(q=>{if(q&&q.courseId)set.add(q.courseId);});SEEN.set(s,set);   /* une question enlevée en route ne change pas les thèmes */
  const sib=sibOf(ST.rec);
  const mine=()=>{const L=Object.assign({},ST.rec.ai,ST.rec.links),o=[];Object.values(L).forEach(v=>{const g=segById((v||[])[0]);if(g)o.push(g.p);});return o;};
  const own={};[...new Set(sib.map(c=>c.folderId))].forEach(F=>Object.assign(own,window.kcThemePages(T,sib.filter(c=>c.folderId===F).map(c=>({id:c.id,name:c.name,pages:ST.rec.by?ST.rec.by[c.id]||[]:c.id===ST.cid?mine():[]})))));   /* v232 : dossier par dossier : deux annales du même cours ont les mêmes thèmes */
  /* own = pages de chaque thème ; absent = thème de l'annale dont aucune question n'a de page (module pas dans ce PDF) */
  const by=ST.rec.by||{},abs={};if(ST.rec.virt&&Object.keys(by).length>1)sib.forEach(c=>{if(!own[c.id]&&!by[c.id])abs[c.id]=1;});
  if(Object.keys(own).length)ST.own={map:own,abs,T};
  const sel=sib.filter(c=>set.has(c.id)),lost=sel.filter(c=>!own[c.id]&&!abs[c.id]&&s.qs.some(q=>q.courseId===c.id&&!(window.kcIsOut&&window.kcIsOut(q))));
  const R=[];sel.forEach(c=>{const o=own[c.id];if(o&&!R.some(r=>r.a===o.a))R.push(o);});R.sort((a,b)=>a.a-b.a);
  /* un thème révisé dont on ne connaît pas les pages, ou tous les thèmes révisés : « Mes thèmes » ne filtre rien, mais « Ce thème » reste possible */
  const few=!lost.length&&R.length<T.length;if(!R.length||!few&&(T.length<2||R.length<2&&!lost.length))return;
  const key=R.map(r=>r.a).join();ST.only={key:key+few,R,few,n:R.length,one:LS('kp_study_one','0')==='1'&&(R.length>1||!few),all:false};ST.only.all=!ST.only.one&&(!few||LS('kp_study_all','0')==='1');   /* v201 : choisi dans la fenêtre Réviser ou avec le bouton du panneau */
}
/* v232 : noms des thèmes qui se servent de ce PDF → aident à retrouver leurs pages de garde ; refait quand les images sont lues */
function sibOf(rec){const me=courseOf(ST.cid),nm=pdfNames(),n0=nm[ST.cid],all=G('courses',[])||[];return me&&me.caId&&rec.virt?all.filter(c=>c.caId===me.caId):all.filter(c=>c.id===ST.cid||n0&&nm[c.id]&&nm[c.id].n===n0.n&&nm[c.id].s===n0.s);}
const tocNames=rec=>[...new Set(sibOf(rec).map(c=>c.name))];
async function tocAgain(rec){
  if(!window.kcStudyToc||ST.rec!==rec||!ST.pdf||!ST.toc)return;const pdf=ST.pdf,g=T=>(T||[]).map(t=>t.p+t.label).join('|'),a=g(ST.toc);
  try{const T=await window.kcStudyToc(pdf,rec.segs,rec.pages,tocNames(rec));if(ST.pdf!==pdf||ST.rec!==rec||g(T)===a)return;ST.toc=T;onlySet(T);onlyApply();if(window.kcStudyBar)window.kcStudyBar();return true;}catch(e){console.warn('[kst] thèmes',e);}
}
/* v232 : lignes lues dans les images d'un cours relié, pour Cours ↔ Annales : celles déjà lues, plus les pages demandées (lues maintenant, gardées au même endroit que le panneau du QCM) */
let OFT=0;
window.kcStudyOcrPages=async(P,pages,pdf,say)=>{
  const id='cal:ocr-'+P.id,n=(P.pages||[]).length;let o=await recRaw(id).catch(()=>null);if(!o||!o.ocrD||o.ocrD.n!==n||o.ocrD.v!==2)o={id,ocrD:{n,p:{},v:2,hl:1},segs:[]};if(!o.segs)o.segs=[];
  const K=window.KOCR;if(K&&K.redo&&!o.ocrD.hl)K.redo({segs:P.segs,ocrD:o.ocrD});const todo=[...new Set(pages||[])].filter(p=>p>0&&!o.ocrD.p[p]);
  if(!todo.length||!K||!pdf||navigator.onLine===false||window.kcPhone&&window.kcPhone())return o.segs;if(say)say(todo);let add=0;
  for(const p of todo){try{const L=await K.readPage(pdf,p,0,null),all=P.segs.concat(o.segs),m=all.length;K.merge(all,p,L);const N=all.slice(m);o.segs.push(...N);add+=N.length;o.ocrD.p[p]=1;}catch(e){console.warn('[study] image p.',p,e);if(/net/.test(e&&e.message||''))break;}}
  try{const c=await recRaw(id);if(c&&c.ocrD&&c.ocrD.n===n&&c.ocrD.v===2&&c.segs){const has=new Set(c.segs.map(s=>s.id));c.segs.push(...o.segs.filter(s=>!has.has(s.id)&&!(c.ocrD.p[s.p]&&!todo.includes(s.p))));Object.assign(c.ocrD.p,o.ocrD.p);if(o.ocrD.hl)c.ocrD.hl=1;o=c;}
    await tx('readwrite',s=>s.put({id,ocrD:o.ocrD,segs:o.segs}));}catch(e){}
  clearTimeout(OFT);OFT=setTimeout(()=>{if(K.busy&&!K.busy())K.free();},90000);return o.segs;
};
window.kcStudyOcr=async(id,n)=>{const o=await recRaw('cal:ocr-'+id);return o&&o.ocrD&&o.ocrD.n===n?o.segs||[]:[];};
const onlyOn=()=>!!(ST.only&&!ST.only.all);
/* pages montrées : le thème de la question, sinon les thèmes révisés */
const onlyR=()=>{if(!onlyOn())return null;if(ST.only.one){const o=ownOf(curQ());return o?[o]:ST.only.few?ST.only.R:null;}return ST.only.R;};
const pageOk=p=>{const R=onlyR();return !R||R.some(r=>p>=r.a&&p<=r.b);};
window.kcStudyRanges=onlyR;
const ownOf=q=>ST.own&&q?ST.own.map[q.courseId]||null:null;
const ownOk=(q,p)=>{const o=ownOf(q);return o?p>=o.a&&p<=o.b:ST.own&&q&&ST.own.abs[q.courseId]?false:pageOk(p);};
const temaAt=p=>{const t=ST.own&&ST.own.T.find(t=>p>=t.p&&p<=t.b);return t?t.label:'';};
window.kcStudyPageOk=pageOk;window.kcStudyOnlyOn=onlyOn;
/* cache les pages des autres thèmes, sans bouger la page qu'on lit ; keep = pages à garder quand même */
function onlyApply(keep){
  const sc=$('kst-sc');if(!sc||!ST.pages.length)return;const y0=sc.getBoundingClientRect().top+10;let ap=null,at=0;
  for(const p of ST.pages){const r=p.getBoundingClientRect();if(r.height&&r.bottom>y0){ap=p;at=r.top;break;}}
  let ch=false;ST.pages.forEach(p=>{const n=+p.dataset.p,h=!pageOk(n)&&!(keep&&keep.includes(n));if(p.classList.contains('kst-off')!==h){p.classList.toggle('kst-off',h);ch=true;}});
  if(ch&&ap&&!ap.classList.contains('kst-off'))sc.scrollTop+=ap.getBoundingClientRect().top-at;
}
function onlyStart(){const o=ownOf(curQ());if(!o)return;const p=ST.pages[o.a-1],sc=$('kst-sc');if(p&&sc)sc.scrollTop=Math.max(0,p.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-10);}
window.kcStudyOnly=function(v){
  if(!ST.only)return;const O=ST.only,k=typeof v==='string'?v:v===undefined?(O.all?'tm':'all'):v?'all':'tm';   /* 'one' | 'tm' | 'all' */
  O.one=k==='one';O.all=k==='all'||k==='tm'&&!O.few;SS('kp_study_one',O.one?'1':'0');if(k!=='one')SS('kp_study_all',k==='all'?'1':'0');onlyApply();if(onlyOn()){const sc=$('kst-sc'),y=sc.getBoundingClientRect().top+10,vis=ST.pages.find(p=>p.getBoundingClientRect().bottom>y);if(!vis||!ownOk(curQ(),+vis.dataset.p))onlyStart();}
  const q=curQ();if(q&&q.courseId===ST.cid&&ST.mode==='pdf'){computeHits(q);renderHits();redrawAll();}
  if(window.kcStudyBar)window.kcStudyBar();const f=document.querySelector('#k96-fb input');if(f&&f.value)f.dispatchEvent(new Event('input'));ST.srchT=null;
};
async function loadCourse(cid,force){
  if(!ST.open)return;
  if(!force&&cid===ST.cid&&(ST.pdf||ST.mode==='fiche'||ST.loading)){if(ST.pdf&&!ST.loading&&ST.toc){const K=()=>ST.only&&ST.only.key+ST.only.all,k=K();onlySet(ST.toc);if(K()!==k){onlyApply();onlyStart();if(window.kcStudyBar)window.kcStudyBar();}}return afterLoad();}
  {const o=ST.pdf;if(o)setTimeout(()=>{try{if(ST.pdf!==o)o.destroy();}catch(e){}},3000);if(ST.pgr){ST.pgr.stop();ST.pgr=null;}}   /* v160 : l'ancien PDF est vraiment fermé */
  ST.cid=cid;ST.rec=null;ST.pdf=null;ST.toc=null;ST.pages=[];ST.hits=[];ST.mode='pdf';
  const c=courseOf(cid);$('kst-name').textContent=c?c.name:'Cours';setTitle('');
  const box=$('kst-pages');box.innerHTML='';$('kst-hits').innerHTML='';sub('');
  if(!cid){box.innerHTML=emptyHTML(null);return;}
  const my=ST.loading=Symbol();
  sub('Ouverture du PDF…');
  const rec=await recGet(cid);
  if(ST.loading!==my||ST.cid!==cid)return;
  if(!rec&&c&&c.caId&&!window._caEngine){ST.loading=null;sub('');box.innerHTML='<div class="kst-empty"><span class="ms">wifi_off</span><b>Le cours n’a pas pu s’ouvrir</b><small>Il est bien enregistré, mais le lecteur de PDF ne s’est pas chargé. Vérifie ta connexion.</small><button type="button" class="btn btn-p btn-sm" data-st="retry"><span class="ms">refresh</span>Réessayer</button></div>';return;}
  if(!rec){ST.loading=null;sub('');box.innerHTML=emptyHTML(cid);fillCA();return;}
  if(!KHas('pdf')){sub('Ouverture du PDF…');try{await KNeed('pdf');}catch(e){}if(ST.loading!==my||ST.cid!==cid)return;}   /* v182 */
  ST.rec=rec;
  try{
    if(typeof pdfjsLib==='undefined')throw new Error('lecteur PDF absent');
    sub('Ouverture du PDF…');
    if(!rec.segs){
      if(!E())throw new Error('moteur Cours ↔ Annales absent');
      const C=await E().readCourse(rec.buf.slice(0),(t)=>sub(t.replace('Lecture du cours','Lecture')));
      E().addContext(C.segs,C.pages);rec.segs=C.segs;rec.pages=C.pages;rec.lineV=E().LINEV;recPut(rec).catch(()=>{});
    }else if(E()&&E().refreshLines&&rec.lineV!==E().LINEV){   /* v141 : cours déjà enregistré → lignes relues une fois, en arrière-plan */
      setTimeout(()=>E().readCourse(rec.buf.slice(0)).then(async C=>[C,await E().refreshLines(rec.segs,null,C)]).then(([C,n])=>{rec.lineV=E().LINEV;recPut(rec).catch(()=>{});if(rec.virt)lineCA(rec.ca,C);if(n&&ST.rec===rec){ST.pidfRec=null;if(window.KREF)window.KREF.drop(rec.segs);const q=curQ();if(q&&q.courseId===ST.cid&&ST.mode==='pdf'){computeHits(q);renderHits(false);ST.pages.forEach(p=>{if(p.dataset.done)drawOverlay(p);});}}}).catch(()=>{}),1200);
    }
    ST.pdf=await pdfjsLib.getDocument(window.kcPolice?window.kcPolice.open({data:rec.buf.slice(0)}):{data:rec.buf.slice(0)}).promise;
    if(ST.loading!==my||ST.cid!==cid)return;
    if(window.kcStudyToc)try{const T=await window.kcStudyToc(ST.pdf,rec.segs,rec.pages,tocNames(rec));if(ST.loading!==my||ST.cid!==cid)return;ST.toc=T;onlySet(T);}catch(e){console.warn('[kst] thèmes',e);}else ST.only=null;
    await buildPages();
    onlyStart();
    ST.loading=null;
    docTitle(ST.pdf,rec,c?c.name:'').then(t=>{if(ST.cid===cid)setTitle(ST.toc&&ST.toc.length>1?'':t);}).catch(()=>{});
    afterLoad();
  }catch(e){ST.loading=null;box.innerHTML=`<div class="kst-empty"><span class="ms">error</span><b>Impossible d’ouvrir ce PDF</b><small>${esc(e&&e.message||e)}</small><button class="btn btn-g btn-sm" data-st="addpdf">Choisir un autre PDF</button></div>`;}
}
/* v220 : cours d'une annale reliée → les lignes relues sont gardées dans son projet, sinon le PDF serait relu à chaque ouverture */
async function lineCA(id,C){
  try{const v=E().isOpen&&E().isOpen();if(v&&v.id===id)return;const P=await E().dbGet(id);if(!P||!(P.segs||[]).length||P.lineV===E().LINEV)return;
    await E().refreshLines(P.segs,null,C);P.lineV=E().LINEV;await E().dbPut(P);}catch(e){console.warn('[study] lignes du projet',e);}
}
function afterLoad(){
  const q=curQ();if(!q)return;
  if(q.courseId!==ST.cid){loadCourse(q.courseId);return;}
  if(ST.only&&ST.only.one){const o=ownOf(q),k=o?o.a:0;if(ST.only.at!==k){ST.only.at=k;onlyApply();onlyStart();if(window.kcStudyBar)window.kcStudyBar();}}   /* v233 : question d'un autre thème → ses pages à lui */
  if(ST.mode==='fiche'){const w=ST.goAfter&&wantO(q);ficheHit(q,ST.goAfter,w?w.i:null);ST.goAfter=false;return;}
  if(!ST.goAfter)ST.fo=null;
  if(ST.goAfter&&ST.pdf&&!ST.loading){ST.goAfter=false;goTo(q,true);return;}
  computeHits(q);renderHits(false);setTimeout(ocrRun,700);
  const ans=curA();
  if(ans&&LS('kp_study_auto','1')!=='0'&&hlOn())showHit(true);
}
function emptyHTML(cid){
  const c=courseOf(cid),f=cid&&typeof getFiche==='function'&&getFiche(cid);
  return `<div class="kst-empty">
    <span class="kst-eic"><span class="ms">picture_as_pdf</span></span>
    <b>${c?'Ajoute le PDF de « '+esc(c.name)+' »':'Pas de cours pour cette question'}</b>
    <small>${c?'Il s’affichera ici, à côté des questions. Après chaque réponse, City Work t’emmène au passage du cours qui contient la réponse.':'Cette question n’est rangée dans aucun cours.'}</small>
    ${c?`<button type="button" class="btn btn-p" data-st="addpdf"><span class="ms">upload_file</span>Choisir le PDF du cours</button>
    <div class="kst-ca" id="kst-ca"></div>
    ${f&&f.content?`<button type="button" class="btn btn-g btn-sm" data-st="fiche"><span class="ms">description</span>Voir plutôt la fiche du cours</button>`:''}`:''}
    <small class="kst-note"><span class="ms">lock</span>Le PDF reste sur ton appareil (il n’est envoyé nulle part).</small>
  </div>`;
}
let CA=[];
async function fillCA(){
  const el=$('kst-ca');if(!el)return;CA=caRank(await caProjects(),annSib(ST.cid));
  if(!CA.length||!el.isConnected)return;
  const n=annSib(ST.cid).length,row=(p,i)=>`<button type="button" data-st="ca" data-i="${i}"${i>5?' hidden':''}><span class="ms">link</span><span translate="no">${esc((p.name||p.courseName||'Projet '+(i+1)).replace(/\.pdf$/i,''))}</span>${!i&&p._near?'<em>Le plus proche</em>':''}</button>`;
  el.innerHTML=`<div class="kst-ca-t">Ou reprends un cours déjà importé dans Cours ↔ Annales${n>1?` (il servira pour les ${n} thèmes de l’annale)`:''} :</div>`+CA.map(row).join('')+(CA.length>6?`<button type="button" class="k232-more" data-st="camore"><span class="ms">expand_more</span>Voir les ${CA.length-6} autres</button>`:'');
}
/* les thèmes de la même annale qui n'ont pas de cours : un seul PDF sert à tous */
function annSib(cid){const c=courseOf(cid);return !c?[]:!isAnn(c)?[cid]:[cid].concat((G('courses',[])||[]).filter(x=>x.folderId===c.folderId&&x.id!==cid&&!(KEYS&&KEYS.has(x.id))&&x.caId===c.caId).map(x=>x.id));}
async function useCA(i){const p=CA[i];if(!p||!ST.cid)return;const cid=ST.cid;if(await caUse(p,annSib(cid))){loadCourse(cid,true);return;}await savePdf(cid,(p.name||'Cours')+'.pdf',p.course.slice?p.course.slice(0):p.course);}
function choosePdf(cid){
  if(!cid){notify('Cette question n’est rangée dans aucun cours','err');return;}
  const inp=document.createElement('input');inp.type='file';inp.accept=window.kcDoc?kcDoc.accept:'application/pdf,.pdf';
  inp.onchange=async()=>{let f=inp.files&&inp.files[0];if(!f)return;if(window.kcDoc)f=(await kcDoc.pdf([f]))[0];if(!f)return;
    if(f.size>150e6){notify('PDF trop lourd (150 Mo max)','err');return;}
    const buf=await f.arrayBuffer();await savePdf(cid,f.name,buf);};
  inp.click();
}
async function savePdf(cid,name,buf,opt){
  opt=opt||{};const r0={id:cid,name,size:buf.byteLength,buf,at:Date.now(),links:{}};if(opt.segs){r0.segs=opt.segs;r0.pages=opt.pages;}if(opt.from)r0.from=opt.from;
  try{await recPut(r0);if(KEYS)KEYS.add(cid);else KEYS=new Set([cid]);}
  catch(e){notify('Impossible d’enregistrer le PDF ('+(e&&e.message||'mémoire pleine ?')+')','err');return;}
  pdfNameSet(cid,name,buf.byteLength);
  setTimeout(()=>{try{document.dispatchEvent(new CustomEvent('kc-coursepdf',{detail:cid}));}catch(e){}if(!(ST.open&&ST.cid===cid))bgIndex(cid);},600);   /* v207 : questions reliées tout de suite (kc-affichage-qcm.js), images lues en tâche de fond */
  if(opt.quiet)return;
  {const mb=$('modal-blocks');if(mb&&mb.classList.contains('open'))SS('kp_study_pref','1');}   /* ajouté depuis la fenêtre Réviser → cours à côté activé */
  {const c=courseOf(cid);notify(`PDF « ${name} » ajouté${c?' à « '+c.name+' »':''}`,'ok');}
  if(ST.open)loadCourse(cid,true);
  try{if(document.body.dataset.screen==='course'&&typeof renderCourse==='function')renderCourse();}catch(e){}
  blocksStudyRow();
}
window.kcStudyChoosePdf=choosePdf;
window._kstDebug={ST,savePdf,computeHits};
/* v90 (1er déc. 2026) : aller à une page (boutons des thèmes, liste des annotations) */
window.kcStudyGoPage=function(n,smooth){
  const sc=$('kst-sc'),pg=ST.pages[(+n||1)-1];if(!sc||!pg)return false;
  if(pg.classList.contains('kst-off'))onlyApply([+n]);
  const top=pg.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-10;
  sc.scrollTo({top:Math.max(0,top),behavior:smooth===false?'auto':'smooth'});pgNow(pg);return true;
};
/* ── pages ── */
async function buildPages(){
  const box=$('kst-pages');box.innerHTML='';
  if(ST.io)ST.io.disconnect();if(ST.pgr)ST.pgr.stop();
  const p1=await ST.pdf.getPage(1),vp=p1.getViewport({scale:1});
  const R=vp.height/vp.width,n=ST.pdf.numPages;
  const pg=ST.rec.pages||[];
  let h='';for(let i=1;i<=n;i++){const P=pg[i-1],r=P&&P.w?P.h/P.w:R;h+=`<div class="kst-pg${pageOk(i)?'':' kst-off'}" data-doc="study" data-p="${i}" style="--r:${r.toFixed(4)}"><canvas></canvas><div class="kst-ov"></div><div class="k91-tr"></div><div class="k91-ed"></div><span class="kst-pn">${i}</span></div>`;}   /* v94 : calques de l'éditeur (kc-pdf-lecteur.js), comme dans Cours ↔ Annales */
  box.innerHTML=h;
  ST.pages=[...box.querySelectorAll('.kst-pg')];
  /* v160 : une page à la fois, aperçus pendant un défilement rapide, pages lointaines libérées (avant : toutes gardées en mémoire → tout ralentissait) */
  const PDF=ST.pdf,LP=ST.pages,G0=ST.pgr=window.kcSm.pager({sc:()=>ST.pages===LP?$('kst-sc'):null,pages:()=>LP,no:el=>+el.dataset.p,done:el=>!!el.dataset.done&&!el._task,render:renderPage,release:freePage,keep:12,bars:true,
    doc:()=>({pdf:PDF,key:'st|'+(ST.rec&&ST.rec.name)+'|'+(ST.rec&&ST.rec.buf&&ST.rec.buf.byteLength)+'|'+n}),pvOk:el=>el.dataset.ann==='0'||!!el._anL,put:(el,u)=>{if(u){el.style.backgroundImage=`url(${u})`;el.style.backgroundSize='100% 100%';}}});
  ST.io=new IntersectionObserver(es=>es.forEach(e=>G0.see(e.target,e.isIntersecting)),{root:$('kst-sc'),rootMargin:'700px 0px'});
  ST.pages.forEach(p=>ST.io.observe(p));
  relayout();
  const sc=$('kst-sc');let rf=0,lp=0;sc.onscroll=()=>{if(rf)return;rf=requestAnimationFrame(()=>{rf=0;const k=ST.pageAt();if(!k||k===lp)return;lp=k;const p=ST.pages[k-1];if(p)sub('Page '+p.dataset.p+' / '+ST.pages.length+(ST.rec&&ST.rec.name?' · '+ST.rec.name:''));});};
  sc.onscroll();
}
/* page au tiers de l'écran (recherche courte : 10 mesures au lieu de 700) */
ST.pageAt=()=>{
  const sc=$('kst-sc'),L=ST.pages;if(!sc||!L||!L.length)return 0;const y=sc.getBoundingClientRect().top+sc.clientHeight/3;let lo=0,hi=L.length-1;
  while(lo<hi){const m=(lo+hi)>>1;let k=m;while(k<=hi&&L[k].classList.contains('kst-off'))k++;if(k>hi){hi=m;if(lo===hi)break;hi=Math.max(lo,m-1);continue;}if(L[k].getBoundingClientRect().bottom>y)hi=m;else lo=k+1;}
  while(lo<L.length-1&&L[lo].classList.contains('kst-off'))lo++;return +L[Math.min(lo,L.length-1)].dataset.p;
};
const pgNow=el=>{if(ST.pgr)ST.pgr.now(el);else renderPage(el);};
function freePage(el){
  if(!el.dataset.done)return;if(el._task){try{el._task.cancel();}catch(e){}el._task=null;}
  const c=el.querySelector('canvas');if(c)c.width=c.height=0;el.dataset.done='';const l=el.querySelector('.k142-sol');if(l)l.remove();
  if(ST.pdf)ST.pdf.getPage(+el.dataset.p).then(g=>{if(!el.dataset.done)g.cleanup();}).catch(()=>{});
}
function relayout(){
  const sc=$('kst-sc');if(!sc||!ST.pages.length)return;
  /* v91 : on garde la même page et le même endroit de la page (avant : proportion de la hauteur totale → la page « descendait ») */
  const sr0=sc.getBoundingClientRect(),y0=sr0.top+10;let ap=null,af=0;
  for(const p of ST.pages){const r=p.getBoundingClientRect();if(r.bottom>y0){ap=p;af=(y0-r.top)/Math.max(1,r.height);break;}}
  const w=Math.round((sc.clientWidth-28)*ST.zoom);
  ST.pages.forEach(p=>{p.style.width=w+'px';p.dataset.w!=w&&(p.dataset.done='');});
  if(ap){const r=ap.getBoundingClientRect();sc.scrollTop+=r.top+af*r.height-(sc.getBoundingClientRect().top+10);}
  if(ST.pgr)ST.pgr.poke();
}
addEventListener('resize',()=>{if(ST.open)relayout();});
/* v132 : pincer le pavé tactile / Ctrl (⌘) + molette = zoom du cours seulement (plus toute la page) */
let kzT=null;
function kstZoomAt(f,cy){
  const sc=$('kst-sc');if(!sc||!ST.pages.length)return;
  const z=Math.max(.35,Math.min(3,+(ST.zoom*f).toFixed(3)));if(Math.abs(z-ST.zoom)<.002)return;
  const sr=sc.getBoundingClientRect(),y0=cy!=null?cy:sr.top+sc.clientHeight/2;let ap=null,af=0;
  for(const p of ST.pages){const r=p.getBoundingClientRect();if(r.bottom>y0){ap=p;af=(y0-r.top)/Math.max(1,r.height);break;}}
  ST.zoom=z;const w=Math.round((sc.clientWidth-28)*z);
  ST.pages.forEach(p=>{p.style.width=w+'px';});
  if(ap){const r=ap.getBoundingClientRect();sc.scrollTop+=r.top+af*r.height-y0;}
  clearTimeout(kzT);kzT=setTimeout(()=>{if(ST.open)relayout();},200);
}
document.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;const sc=e.target.closest&&e.target.closest('#kst-sc');if(!sc)return;e.preventDefault();e.stopPropagation();kstZoomAt(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.0045),e.clientY);},{passive:false,capture:true});
/* Safari (Mac) : le pincement arrive en « gesture » */
let kgS=1;
document.addEventListener('gesturestart',e=>{if(e.target.closest&&e.target.closest('#kst-sc')){e.preventDefault();kgS=1;}},{passive:false});
document.addEventListener('gesturechange',e=>{if(!(e.target.closest&&e.target.closest('#kst-sc')))return;e.preventDefault();const f=e.scale/kgS;kgS=e.scale;kstZoomAt(f,e.clientY);},{passive:false});
document.addEventListener('gestureend',e=>{if(e.target.closest&&e.target.closest('#kst-sc'))e.preventDefault();},{passive:false});
/* v91 : le panneau change de largeur sans que la fenêtre change (mode focus, plein écran du QCM, poignée) → même page */
(function kstRO(){if(!window.ResizeObserver)return;let w0=0,t=null;const ro=new ResizeObserver(es=>{const w=Math.round(es[0].contentRect.width);if(!w||Math.abs(w-w0)<2)return;w0=w;clearTimeout(t);t=setTimeout(()=>{if(ST.open)relayout();},60);});
  (function watch(){const sc=$('kst-sc');if(sc&&!sc._k91ro){sc._k91ro=1;ro.observe(sc);}setTimeout(watch,1500);})();})();
async function renderPage(el){
  if(!ST.pdf)return;const w=el.clientWidth;if(!w||el.dataset.done==w)return;el.dataset.done=w;el.dataset.w=w;
  const n=+el.dataset.p,pdf=ST.pdf,ok=()=>pdf===ST.pdf&&el.dataset.done==w;let task=null;
  try{
    if(el._task){try{el._task.cancel();}catch(e){}el._task=null;}
    const page=await pdf.getPage(n);if(!ok())return;
    const v1=page.getViewport({scale:1}),dpr=Math.min(2,devicePixelRatio||1),sc=w/v1.width,vp=page.getViewport({scale:sc*dpr});
    /* v160 : dessinée à côté puis posée d'un coup (avant : la page devenait blanche le temps du dessin) */
    const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
    /* v88 : surlignages cachés → on cache aussi les surlignages / notes faits dans le PDF lui-même (annotations) */
    const ro={canvasContext:cv.getContext('2d'),viewport:vp};
    const hide=!hlOn();el.dataset.ann=hide?'0':'1';
    /* v140 : les surlignages du PDF lui-même sont posés sur un calque (même jaune que les miens, jamais deux couches) */
    const AN=window.kcAnn?await window.kcAnn.prep(pdf,page,!hide,hide):null;   /* v209 : cachés = cachés, même quand on montre la réponse */
    if(AN)ro.annotationMode=AN.mode;if(!ok())return;
    el._task=task=page.render(ro);window.kcSm.pace(task,$('kst-sc'));await task.promise;if(el._task!==task)return;el._task=null;
    el._anL=AN;
    if(window.kcBars)window.kcBars(cv,pdf,n);   /* v228 : barres de couleur du bord */
    const old=el.querySelector('canvas:not(.k91-bdc)');if(old)old.replaceWith(cv);else el.prepend(cv);
    if(window.kcAnn)window.kcAnn.paint(el,AN);
    el.dispatchEvent(new CustomEvent('kst-rendered',{bubbles:true}));   /* v94 : l'éditeur du PDF (kc-pdf-lecteur.js) redessine mes modifications */
  }catch(e){if(!task||el._task===task){el._task=null;el.dataset.done='';}return;}
  drawOverlay(el);
}
/* v220 : la réponse de l'IA gardée pour cette question, seulement si elle est fiable : v:3 (avant, les numéros de ligne pouvaient glisser pendant la lecture des images)
   et si les passages gardés ont toujours le même texte (cours remplacé depuis → on redemande). */
const segT=ids=>ids.map(id=>{const s=segById(id);return s?String(s.t||'').replace(/\s+/g,'').slice(0,30):'';}).join('|');
function lmOf(q){const m=q&&ST.rec&&(ST.rec.llm||{})[q.id];return !m||m.v!==3||(m.h||[]).concat(m.o||[]).some(h=>h.t!=null&&h.t!==segT(h.ids))?null:m;}
/* v232 : passage du cours relié à une question, pour « Expliquer » (kc-explication.js) */
window.kcStudyCtx=q=>{if(!ST.rec||!ST.rec.segs||!q||ST.cid!==q.courseId)return '';const l=(ST.rec.links||{})[q.id],ids=l&&l.length?l:curQ()===q&&ST.hits.length?ST.hits.flatMap(h=>h.ids||[]):(()=>{try{const pg=refPages(q),r=window.KREF.pick(q,ST.rec.segs,pg.length?{pages:pg}:{ok:p=>ownOk(q,p)});return r&&r.c>=.2?r.hits.slice(0,2).flatMap(h=>h.ids):[];}catch(e){return [];}})();return ids.map(segById).filter(s=>s&&s.t).map(s=>`(p. ${s.p}) ${s.t}`).join('\n').slice(0,2400);};
function segById(id){return ST.rec&&ST.rec.segs?ST.rec.segs.find(s=>s.id===id):null;}
function drawOverlay(el){
  dimSync();
  if(!ST.rec||!ST.rec.segs)return;
  const n=+el.dataset.p,ov=el.querySelector('.kst-ov');if(!ov)return;
  const FO=foHit(),HS=FO?[FO]:ST.hits,CUT=FO?FO.cut:ST.cut;   /* v220 : une lettre cliquée → seulement sa ligne */
  const hit=FO||ST.hits[ST.hi],on=new Set(HS.flatMap(h=>h.ids)),wk=new Set(HS.filter(h=>h.weak||!FO&&ST.weak&&!h.manual).flatMap(h=>h.ids));   /* v117 : passage peu sûr = surlignage en pointillés */
  const cur=new Set(hit?hit.ids:[]);
  const srch=new Set((ST.srch||[]).map(s=>s.id));
  let h='';
  const segs=ST.rec.segs.filter(s=>s.p===n);
  segs.forEach(s=>{
    const show=hlOn()||ST.reveal;
    const cls=(show&&cur.has(s.id)?'kst-hl cur':show&&on.has(s.id)?'kst-hl':srch.has(s.id)?'kst-hl srch':'')+(show&&on.has(s.id)&&wk.has(s.id)?' weak':'');
    if(!cls&&!ST.pick||!ST.pick&&isPg(s))return;
    (cls&&CUT&&CUT[s.id]&&!srch.has(s.id)?CUT[s.id].map(i=>s.r[i]).filter(Boolean):s.r).forEach(r=>{h+=`<i class="kst-seg ${cls}" data-id="${s.id}" style="left:${(r[0]*100).toFixed(2)}%;top:${(r[1]*100).toFixed(2)}%;width:${((r[2]-r[0])*100).toFixed(2)}%;height:${((r[3]-r[1])*100).toFixed(2)}%"></i>`;});
  });
  ov.innerHTML=h;if(window.kcHlCut)window.kcHlCut(el);
  const o=ST.pick?'':ST.fo?foHTML(n):optHTML(n);let ol=el.querySelector('.kst-ol');if(!ol&&o){ol=document.createElement('div');ol.className='kst-ol';ov.after(ol);}if(ol&&ol._h!==o){ol._h=o;ol.innerHTML=o;}
}
/* v202 : la réponse ressort, les surlignages du PDF lui-même deviennent pâles */
function dimSync(){const p=$('kst');if(!p)return;const on=!!((ST.shown||curA())&&(foHit()||ST.hits.some(h=>h.ids.length&&!h.none)));if(p.classList.contains('k202')===on)return;p.classList.toggle('k202',on);if(window.kcNatAll)window.kcNatAll();}
window._kstReBars=()=>{if(!ST.pages||!ST.pdf)return;ST.pages.forEach(p=>{if(p.dataset.done)p.dataset.done='';});relayout();ST.pages.forEach(p=>{if(p.dataset.done)drawOverlay(p);});};
function redrawAll(){
  dimSync();
  /* v88 : si l'affichage des annotations du PDF doit changer, on redessine les pages */
  const want=!hlOn()?'0':'1';let re=false;
  ST.pages.forEach(p=>{if(p.dataset.done&&p.dataset.ann&&p.dataset.ann!==want){p.dataset.done='';re=true;}});
  if(re)relayout();
  ST.pages.forEach(p=>{if(p.dataset.done)drawOverlay(p);});}
/* ── liens question → passages ── */
const toEng=q=>({text:q.question||'',answers:q.answers||[],correct:q.correct});
/* v200 : la recherche elle-même est dans kc-ref.js (KREF) : le cours est relu ligne par ligne (une ligne de tableau garde les titres de ses colonnes,
   une phrase garde son sous-titre). Les passages choisis à la main gagnent toujours. */
const cleanExpl=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/\([^)]*(ROJO|NEGRITA|AZUL|VERDE|AMARILLO|importante|ex[aá]men|noci[oó]n|clave)[^)]*\)/gi,' ').trim();
/* v153 : le numéro écrit peut venir d'une autre version du cours (diapos ajoutées) → on le traduit avec pageAlign (cours-annales.js), calculé une fois par PDF */
function refAl(){
  const r=ST.rec;if(!r)return null;if(r.virt)return r.al||null;if(ST.alRec===r)return ST.al;ST.alRec=r;ST.al=null;
  try{const n=(r.pages||[]).length;if(!E()||!E().pageAlign||!n||!(r.segs||[]).length)return null;
    const qs=(G('questions',[])||[]).filter(q=>q.courseId===ST.cid).map(q=>Object.assign({},toEng(q),{coursP:refRaw(q).filter(p=>p>-20&&p<n+60)})).filter(q=>q.coursP.length);
    if(qs.length>=8){const P={pages:r.pages,segs:r.segs,qs},A=E().pageAlign(P,E().pageBags(P));if(A)ST.al=A.al;}}catch(e){console.warn('[study] pages décalées',e);}
  return ST.al;
}
/* v207 : l'annale a été faite avec une AUTRE version du cours (plusieurs diapos par feuille, cours refait) → ses numéros ne veulent rien dire ici : on les ignore (KREF.pagesOk).
   Avant : on ouvrait quand même « p. 1 » et on y surlignait une ligne au hasard. */
function pgTrust(){
  const r=ST.rec,K=window.KREF;if(!r||!r.segs||!K||!K.pagesOk)return true;const k=r.segs.length;if(ST.trR===r&&(ST.trN===k||ST.trB))return ST.tr;
  ST.trR=r;ST.trN=k;ST.trB=1;ST.tr=true;if(r.pgNo){ST.trB=0;return ST.tr=false;}
  try{const ca=r.virt&&r.ca,ids=new Set(ca?(G('courses',[])||[]).filter(c=>c.caId===ca).map(c=>c.id):[ST.cid]),al=refAl();
    const qs=(G('questions',[])||[]).filter(q=>ids.has(q.courseId)),by=new Map(ca?r.segs.map(s=>[s.id,s.p]):[]),n=(r.pages||[]).length||1e4;
    const x=K.pagesOk(qs.slice(0,600),r.segs,q=>{const a=ca&&(r.sure||{})[q.id]===1&&(r.ai||{})[q.id];if(a&&a.length)return [by.get(a[0])].filter(Boolean);return refRaw(q).map(p=>al&&al[p]!=null?al[p]:p).filter(p=>p>=1&&p<=n);});
    ST.tr=x.ok;if(!x.ok)console.info('[study] numéros de page de l’annale ignorés : autre version du cours',x);}catch(e){console.warn('[study] pages',e);}
  ST.trB=0;return ST.tr;
}
function refPages(q){const n=((ST.rec&&ST.rec.pages)||[]).length||1e4,L=refRaw(q);if(!L.length||!ST.trB&&!pgTrust())return [];const al=refAl();return [...new Set(L.map(p=>al&&al[p]!=null?al[p]:p))].filter(p=>p>=1&&p<=n);}
function refRaw(q){
  const t=String(q.expl||'').replace(/<[^>]+>/g,' ')+' '+String(q.question||'').replace(/<[^>]+>/g,' '),m=t.match(/(?:cours|curso|apuntes|diapos?|course)\s*[:(,–—-]?\s*(?:tema\s*\d+\s*,?\s*)?(?:p(?:ages?|[aá]g(?:ina)?s?)?\.?\s*)(\d{1,4}(?:\s*(?:[,+/y&-]|et)\s*(?:p\.?\s*)?\d{1,4})*)/i);
  if(!m)return [];const F=ST.rec.from,out=[];
  (m[1].match(/\d+/g)||[]).forEach(x=>{let p=+x;if(F&&p>=F.a-20&&p<=F.b+20)p=p-F.a+1;if(!out.includes(p))out.push(p);});return out;
}
/* v117 : poids des mots (moteur de Cours ↔ Annales), calculés une fois par PDF */
function pIdf(){const r=ST.rec;if(!r||!E()||!E().pinIndex)return null;if(ST.pidfRec!==r){ST.pidf=E().pinIndex({pages:r.pages||[],segs:r.segs||[]});ST.pidfRec=r;}return ST.pidf;}
const explOf=q=>cleanExpl(q.expl).replace(/(?:cours|curso|apuntes|diapos?|course)\s*[:(,–—-]?\s*(?:tema\s*\d+\s*,?\s*)?p(?:ages?|[aá]g(?:ina)?s?)?\.?\s*[\d\s,+\/y&et.-]*/gi,' ');
/* v117 : dans un passage de plusieurs lignes, seulement les lignes qui reprennent les mots de la question */
function cutHits(q){
  ST.cut={};const idf=pIdf();if(!idf||!E().lineCut)return;const eq=toEng(q),ex=explOf(q);
  ST.hits.forEach(h=>{if(h.manual)return;
    if(E().rowPick&&h.ids.length){const pool=ST.rec.segs.filter(s=>s.p===h.p&&!s.user&&!s.hl&&s.t),rp=E().rowPick(eq,pool,idf,ex);   /* v141 : passage dans un tableau → la bonne ligne du tableau */
      if(rp&&h.ids.some(id=>rp.tb.has(id))){h.ids=rp.ids.concat(h.ids.filter(id=>!rp.tb.has(id)&&0));Object.assign(ST.cut,rp.cut);return;}}
    h.ids.forEach(id=>{const k=E().lineCut(eq,segById(id),idf,ex);if(k)ST.cut[id]=k;});});
}
/* v129 : une page = un seul bouton « p. 20 » (avant : deux endroits de la même page → « p. 20 p. 20 ») */
function onePerPage(H){const out=[];H.forEach(h=>{const g=out.find(o=>o.p===h.p);if(!g){out.push(Object.assign({},h,{ids:(h.ids||[]).slice()}));return;}
  (h.ids||[]).forEach(id=>{if(!g.ids.includes(id))g.ids.push(id);});g.y=Math.min(g.y,h.y);g.sc=Math.max(g.sc,h.sc);if(g.none&&!h.none)g.none=false;if(!h.weak)g.weak=g.weak&&h.weak;});return out;}
const isPg=s=>!!(s.pg||/^Page \d+ du cours$/.test(s.t||''));   /* passage « toute la page » (page faite d'images) : rien à surligner */
function hitRects(h,cut){const C=cut||ST.cut;return h.ids.map(segById).filter(s=>s&&s.p===h.p&&!isPg(s)).flatMap(s=>C&&C[s.id]?C[s.id].map(i=>s.r[i]).filter(Boolean):s.r);}
function computeHits(q){
  ST.outP=null;ST.opt=[];ST.optM=false;computeHits0(q);if(ST.hits.length>1)ST.hits=onePerPage(ST.hits);try{addOpts(q);}catch(e){console.warn('[study] autres réponses',e);}
  if(ST.own&&ST.hits.length&&!ST.hits[0].manual&&ST.outOk!==q.id){   /* v150 : strictement les pages du thème de la question */
    let i=ST.hits.filter(h=>ownOk(q,h.p));if(!i.length&&ST.only)i=ST.hits.filter(h=>h.pg&&ST.only.R.some(r=>h.p>=r.a&&h.p<=r.b));   /* v154 : page écrite dans l'annale, dans un AUTRE thème que je révise aussi → on l'ouvre (le bouton dit « p. 454 · Tema 3 ») */
    if(!i.length)ST.outP=ST.hits.map(h=>h.p);ST.hits=i;}
  if(ST.hits.length>1&&!ST.ordd&&ST.hits.every(h=>h.pg)){const v=new Map(ST.hits.map(h=>[h,pgScore(q,h.p)]));ST.hits.sort((a,b)=>v.get(b)-v.get(a));}
  if(ST.fo){if(ST.fo.id===q.id)foSet(q,ST.fo.i);else ST.fo=null;}   /* v220 : recalcul en route (images lues, IA) : la lettre cliquée reste montrée */
}
/* v218 : où le cours parle de CHAQUE réponse (KREF.proofs, ou l'IA quand elle a vérifié).
   « ¿Cuál NO es…? », « todas son correctas » : toutes ces lignes sont la réponse → surlignées aussi. Question normale : la bonne réponse reste seule en jaune,
   les autres sont soulignées en pointillés. Une petite lettre (A, B, C, D) devant la ligne dit de quelle réponse elle parle. ST.opt = [{i, ok, p, ids, cut, y}] (y = en jaune). */
const othOn=()=>LS('kp_study_oth','1')!=='0';
function cutAdd(cut,had){Object.entries(cut||{}).forEach(([id,L])=>{if(had.has(id)&&!ST.cut[id])return;ST.cut[id]=[...new Set((had.has(id)?ST.cut[id]:[]).concat(L))].sort((a,b)=>a-b);});}
function addOpts(q){
  const K=window.KREF,H=ST.hits.filter(h=>!h.alt);if(!K||!K.proofs||!H.length||!(q.answers||[]).length||!(q.correct>=0))return;
  const segs=ST.rec.segs,man=H.some(h=>h.manual),lm=lmOf(q),ia=!man&&lm&&lm.h&&lm.o,pr=K.proofs(q,segs,{pages:[...new Set(H.map(h=>h.p))].slice(0,4)}),many=pr.mode==='neg'||pr.mode==='multi';
  let L=pr.list;if(ia)L=lm.o.filter(x=>x.ids.some(segById)).concat(L.filter(x=>x.c>=.9&&!lm.o.some(y=>y.i===x.i)));   /* l'IA a lu les phrases : elle passe avant les mots */
  if(many&&!man){ST.optM=true;
    L.forEach(x=>{let h=ST.hits.find(o=>o.p===x.p);if(!h){if(!ia||ST.hits.length>5)return;h={p:x.p,y:0,ids:[],sc:40,llm:true};ST.hits.push(h);}
      const had=new Set(h.ids);cutAdd(x.cut,had);x.ids.forEach(id=>{if(!had.has(id))h.ids.push(id);});h.none=false;x.y=1;});
    ST.opt=L;return;}
  const at=new Set(ST.hits.flatMap(h=>h.ids.flatMap(id=>{const s=segById(id);return (ST.cut[id]||(s?s.r.map((r,i)=>i):[])).map(i=>id+':'+i);})));
  ST.opt=L.filter(x=>{const k=x.ids.flatMap(id=>((x.cut||{})[id]||[]).map(i=>id+':'+i)),on=k.filter(z=>at.has(z)).length;if(x.ok&&pr.mode==='un'){x.y=1;return on>0;}if(on===k.length){x.y=1;return man||many;}return x.c==null||x.c>=.7;});
}
/* ── v220 : clic sur A, B, C ou D (question déjà corrigée) → la ligne du cours qui parle de CETTE réponse, seule en surbrillance, avec sa lettre.
   ST.fo = {id de la question, i, h:{p,ids,cut,weak} ou null}. Un clic sur la question, « Toute la question » ou un bouton « p. X » revient à la vue normale. ── */
function wantO(q){const w=ST.wantO;ST.wantO=null;return w&&q&&w.id===q.id?w:null;}
const foHit=()=>ST.fo&&ST.fo.h||null;
function foFind(q,i){
  const K=window.KREF;if(!K||!K.option||!ST.rec||!ST.rec.segs)return null;const c=i===q.correct,H=ST.hits.filter(h=>!h.alt&&h.ids.length&&!h.none),L=(ST.opt||[]).filter(x=>x.i===i);
  if(c&&H.length&&H[0].manual)return {p:H[0].p,ids:H[0].ids,cut:{},weak:false};   /* choisi à la main */
  if(L.length){const p=L[0].p,S=L.filter(x=>x.p===p),cut={},ids=[];S.forEach(x=>x.ids.forEach(id=>{if(!ids.includes(id))ids.push(id);if((x.cut||{})[id])cut[id]=[...new Set((cut[id]||[]).concat(x.cut[id]))].sort((a,b)=>a-b);}));return {p,ids,cut,weak:false};}
  const neg=c&&K.parts(q).mode==='neg';   /* v231 : « laquelle est FAUSSE » : la bonne réponse est l'intruse, on cherche sa ligne à elle */
  if(c&&!neg&&H.length&&!ST.weak&&!ST.abs)return {p:H[0].p,ids:H[0].ids,cut:ST.cut,weak:false};
  const r=K.option(q,ST.rec.segs,i,{pages:[...new Set(ST.hits.filter(h=>!h.alt).map(h=>h.p))].slice(0,4),ok:p=>ownOk(q,p)});
  if(r&&(!neg||r.sure||!H.length||ST.abs))return {p:r.p,ids:r.ids,cut:r.cut,weak:!r.sure};
  /* rien de précis : la bonne réponse garde le passage de la question ; pour une autre lettre, on montre où le cours parle du sujet, en le disant */
  return H.length&&!ST.abs?{p:H[0].p,ids:H[0].ids,cut:ST.cut,weak:true,subj:!c}:null;
}
function foSet(q,i){const a0=(q.answers||[])[i],KM=window.KREF;
  /* v224 : « Ninguno de los anteriores », « Aucune de ces réponses » : aucune ligne ne parle d'elle → rien de surligné, pas de lettre */
  if(KM&&KM.none&&KM.none(a0)&&!(i===q.correct&&ST.hits[0]&&ST.hits[0].manual)){ST.fo={id:q.id,i,h:null,nn:1};return;}
  if(KM&&KM.isMeta&&KM.isMeta(a0)&&i===q.correct){ST.fo=null;return;}   /* « Todas son correctas » : toute la question */
  try{let h=foFind(q,i);const K=window.KREF;if(h&&!h.subj&&K&&K.tight&&!(i===q.correct&&ST.hits[0]&&ST.hits[0].manual))h=K.tight(ST.rec.segs,h,(q.answers||[])[i]);ST.fo={id:q.id,i,h};}catch(e){console.warn('[study] réponse',e);ST.fo={id:q.id,i,h:null};}}
function foShow(scroll){
  const h=foHit();ST.shown=true;renderHits();redrawAll();setTimeout(ocrRun,500);if(!h||!scroll)return;const pg=ST.pages[h.p-1];if(!pg)return;
  if(onlyOn())onlyApply([h.p]);pgNow(pg);const R=hitRects(h,h.cut);spotGo(pg,R.length?Math.min(...R.map(r=>r[1])):0,R.length?Math.max(...R.map(r=>r[3])):.03);
  setTimeout(()=>{pg.querySelectorAll('.kst-hl.cur').forEach(x=>{x.classList.remove('pulse');void x.offsetWidth;x.classList.add('pulse');});},450);
}
function foHTML(n){
  const h=foHit(),q=curQ();if(!h||h.subj||h.p!==n||!q||!LTR(ST.fo.i))return '';const R=hitRects(h,h.cut).slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0])[0];if(!R)return '';
  return `<b class="kst-lt k220" translate="no" style="left:${(R[0]*100).toFixed(2)}%;top:${((R[1]+R[3])*50).toFixed(2)}%"><i class="${ST.fo.i===q.correct?'ok':''}">${LTR(ST.fo.i)}</i></b>`;
}
/* les lignes des autres réponses et les lettres d'une page */
function optHTML(p){
  if(!(hlOn()||ST.reveal)||!(curA()||ST.shown))return '';const q=curQ();if(!q)return '';let L=(ST.opt||[]).filter(x=>x.p===p&&(othOn()||x.i===q.correct));
  /* v223 : la bonne réponse a TOUJOURS sa lettre : son passage est en jaune sans être dans ST.opt → on la met quand même devant (sauf « laquelle est fausse ? » : le jaune y est celui des autres réponses ; et sauf réponse pas écrite dans ce cours) */
  if(!ST.optM&&!ST.abs&&!L.some(x=>x.i===q.correct))ST.hits.filter(x=>x.p===p&&!x.none&&!x.alt&&x.ids.length).slice(0,1).forEach(x=>{L=[{i:q.correct,p,ids:x.ids,cut:ST.cut,y:1}].concat(L);});
  if(!L.length)return '';let h='';const T=[];
  L.forEach(x=>{if(!LTR(x.i))return;const R=x.ids.flatMap(id=>{const s=segById(id);return s?((x.cut||{})[id]||s.r.map((r,i)=>i)).map(i=>s.r[i]).filter(Boolean):[];}).filter(r=>r);if(!R.length)return;
    if(!x.y)R.forEach(r=>{const k=r.map(v=>v.toFixed(3)).join();if(T.some(t=>t.k.has(k)))return;h+=`<i class="kst-oth" style="left:${(r[0]*100).toFixed(2)}%;top:${(r[1]*100).toFixed(2)}%;width:${((r[2]-r[0])*100).toFixed(2)}%;height:${((r[3]-r[1])*100).toFixed(2)}%"></i>`;});
    const a=R.slice().sort((m,n)=>m[1]-n[1]||m[0]-n[0])[0],g=T.find(t=>Math.abs(t.y-a[1])<.006&&Math.abs(t.x-a[0])<.02),k=new Set(R.map(r=>r.map(v=>v.toFixed(3)).join()));
    if(g){if(!g.i.includes(x.i))g.i.push(x.i);k.forEach(z=>g.k.add(z));}else T.push({x:a[0],y:a[1],b:a[3],i:[x.i],k});});
  const plain=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  T.forEach(t=>{t.i.sort((a,b)=>LTR(a)<LTR(b)?-1:1);h+=`<b class="kst-lt" translate="no" style="left:${(t.x*100).toFixed(2)}%;top:${((t.y+t.b)*50).toFixed(2)}%" title="${esc(t.i.map(i=>LTR(i)+(i===q.correct?' (bonne réponse)':'')+' : '+plain((q.answers||[])[i])).join('\n'))}">${t.i.map(i=>`<i class="${i===q.correct?'ok':''}">${LTR(i)}</i>`).join('')}</b>`;});
  return h;
}
/* la lettre AFFICHÉE = la place de la réponse à l'écran (kcAnsOrder, content.js : le même ordre partout, v226) */
const LTR=i=>{const q=curQ(),a=curA(),j=q&&window.kcAnsOrder?window.kcAnsOrder(q,null,a?a.chosenIdx:null).indexOf(i):i;return j<0?'':String.fromCharCode(65+j);};
/* v150 : plusieurs pages indiquées par l'annale → d'abord celle qui parle le plus de la bonne réponse */
function pgScore(q,p){
  const e=E(),f=pIdf();if(!e||!f)return 0;const st=t=>new Set(e.toks(t||'').map(w=>w.slice(0,5))),A=st((q.answers||[])[q.correct]),Q=st(q.question),W=st(ST.rec.segs.filter(s=>s.p===p&&!s.user&&!s.hl).map(s=>s.t).join(' '));
  let v=0;W.forEach(w=>{if(A.has(w))v+=2*f(w);else if(Q.has(w))v+=.5*f(w);});return v;
}
/* v234 : pages écrites dans l'annale : lues ensemble (KREF.pagesPick), la page qui prouve la réponse d'abord ; rien de surligné sur une page qui ne prouve rien */
function pgHits(q,cp,lk){
  const K=window.KREF,X=K?K.pagesPick(q,ST.rec.segs,cp,{ok:p=>ownOk(q,p)}):cp.slice(0,4).map(p=>({p}));
  if(lk&&!X.some(x=>x.h))return;   /* page reliée où rien ne ressort : on garde le passage relié */
  X.forEach((x,k)=>{if(x.h)kHit(x.h,90-k,x.more?{weak:true,alt:true}:{pg:true});else ST.hits.push({p:x.p,y:0,ids:[],sc:90-k,pg:true,none:true});});
  ST.ordd=1;ST.weak=!X[0].sure;
}
function computeHits0(q){
  ST.ordd=0;ST.hits=[];ST.hi=0;ST.weak=false;ST.abs=0;ST.cut={};
  if(!ST.rec||!ST.rec.segs)return;
  const segs=ST.rec.segs,links=(ST.rec.links||{})[q.id];
  if(links&&links.length){const ids=links.filter(id=>segById(id));if(ids.length){ST.hits=groupHits(ids.map(id=>({i:segs.findIndex(s=>s.id===id),sc:99})),true);return;}}
  if(window.kcIsOut&&window.kcIsOut(q)||(ST.rec.lost||{})[q.id]&&pgTrust())return;   /* v146 : l'annale dit que ce n'est pas dans le cours → on ne devine pas une page */
  /* v96 : la question dit la page du cours (« Cours : p. 604 ») → on la suit, sans chercher ailleurs
     v117 : dans cette page, les phrases choisies comme dans Cours ↔ Annales (bonne réponse ×2, mots rares, titres écartés),
     puis seulement leurs lignes utiles. Mesuré sur PPG II : bonne ligne 39 % → 60 %, « que des lignes fausses » 60 % → 37 %. */
  const cp0=refPages(q),K=window.KREF,lm=lmOf(q),lk0=(ST.rec.ai||{})[q.id];
  /* v234 : pages écrites toutes hors du thème alors que Cours ↔ Annales a relié la question : ces numéros viennent d'une autre version du cours */
  const cp=cp0.length&&(ST.rec.sure||{})[q.id]===1&&lk0&&lk0.length&&!cp0.some(p=>ownOk(q,p))?[]:cp0;
  if(lm&&lm.h){const hs=lm.h.filter(h=>h.ids.some(segById));if(hs.length){hs.forEach((h,k)=>kHit(h,95-k,{llm:true}));return;}}
  if(cp.length){
    pgHits(q,cp);return;
  }
  const s0=(ST.rec.sure||{})[q.id],sr=s0===1&&!pgTrust()?0:s0,ai=s0===1&&!sr?null:(ST.rec.ai||{})[q.id];
  if(ai&&ai.length){const ids=ai.filter(id=>{const s=segById(id);return s&&(sr||ownOk(q,s.p));});
    if(ids.length&&sr===1&&K){pgHits(q,[...new Set(ids.map(id=>segById(id).p))],1);if(ST.hits.length)return;}
    if(ids.length){ST.hits=groupHits(ids.map((id,k)=>({i:segs.findIndex(s=>s.id===id),sc:50-k})),false);ST.hits.forEach(h=>{if(sr)h.pg=true;else h.ai=true;});cutHits(q);return;}}
  const r=K&&K.pick(q,segs,{ok:p=>ownOk(q,p)});if(!r||!K.good(r))return;
  r.hits.slice(0,3).forEach((h,k)=>kHit(h,80-k,{weak:!h.sure}));
  /* v202 : pas sûr → les 2 autres pages les plus probables sont proposées aussi (bonne page parmi les boutons : 60 % → 78 % sur 2 803 questions) */
  if(!r.hits[0].sure){const seen=new Set(r.hits.map(h=>h.p));let n=0;r.R.slice(0,30).forEach(x=>{if(n>=2||seen.has(x.u.p)||!K.isC(x.u)||!(x.pr>=.05))return;seen.add(x.u.p);n++;K.toHit([x.u],0,false).forEach(h=>kHit(h,60-n,{weak:true,alt:true}));});}
  ST.weak=!r.hits[0].sure||!!(lm&&lm.none);
  /* v207 : aucun mot de la bonne réponse dans la ligne trouvée → on le dit, au lieu de montrer une ligne au hasard comme si c'était la bonne */
  ST.abs=lm&&lm.none?2:!r.hits[0].sure&&r.ev!=null&&r.ev<.3?1:0;
}
/* ── v207 : listes, tableaux et schémas en IMAGE : tout le cours est lu une fois, en tâche de fond (kc-ocr.js), dès que le PDF est ajouté ou ouvert.
   Les pages qui ressemblent aux prochaines questions passent d'abord. Les lignes lues deviennent des passages normaux (s.ocr), gardés avec le PDF : jamais relues.
   Avant (v202) : 5 pages au plus par question, et jamais quand l'annale écrivait une page. Mesuré : cours d'urologie, 1 380 passages → 2 900, bonne page 19 → 26 sur 40. ── */
const OC={rec:null,n:0,N:0,off:0,pr:new Map()};
function ocrDone(rec){const n=(rec.pages||[]).length;if(!rec.ocrD||rec.ocrD.n!==n||rec.ocrD.v!==2)rec.ocrD={n,p:{},v:2,hl:1};if(!rec.ocrD.hl&&window.KOCR&&window.KOCR.redo)window.KOCR.redo(rec);return rec.ocrD.p;}
const ocrLeft=rec=>{const d=ocrDone(rec),n=(rec.pages||[]).length;let k=0;for(let p=1;p<=n;p++)if(!d[p])k++;return k;};
const ocrOk=()=>!!window.KOCR&&!(window.kcPhone&&window.kcPhone())&&OC.off<2&&navigator.onLine!==false;
const ocrAdd=(rec,p,L)=>{const n=window.KOCR.merge(rec.segs,p,L);if(n&&window.KREF)window.KREF.drop(rec.segs);return n;};
function ocrPrio(rec){   /* pages en image qui parlent des prochaines questions */
  const s=sess(),K=window.KREF;if(!s||!s.qs||!K||!K.imgPages||ST.rec!==rec)return [];const c=curQ(),i=Math.max(0,s.qs.indexOf(c)),out=[];
  s.qs.slice(i,i+6).forEach(q=>{if(q.courseId!==ST.cid)return;let L=OC.pr.get(q.id);if(!L){try{L=K.imgPages(q,rec.segs,{ok:p=>ownOk(q,p)}).slice(0,6);}catch(e){L=[];}OC.pr.set(q.id,L);}out.push(...L);});
  return [...new Set(out)];
}
async function ocrRun(){
  const rec=ST.rec,pdf=ST.pdf;if(!rec||!rec.segs||!pdf||!ST.open||ST.mode!=='pdf'||OC.rec===rec||!ocrOk()||!ocrLeft(rec))return;
  OC.rec=rec;OC.pr.clear();OC.N=(rec.pages||[]).length;OC.n=OC.N-ocrLeft(rec);let t=Date.now(),sv=0,add=0;const stop=()=>ST.rec!==rec||ST.pdf!==pdf;
  const again=()=>{t=Date.now();if(stop())return;const q=curQ();if(!q||q.courseId!==ST.cid||ST.pick||ST.mode!=='pdf')return;const b=ST.hits[0]&&ST.hits[0].p,w=ST.weak||ST.abs||!ST.hits.length;if(!w&&!ST.rec.ocrAsk){renderHits();return;}
    const sh=ST.shown;computeHits(q);ST.hi=0;const h=ST.hits[0];if(sh&&h&&h.p!==b&&!ST.weak)showHit(true);else{renderHits();redrawAll();}};
  renderHits();
  try{
    await window.KOCR.scan(pdf,rec.segs,{done:ocrDone(rec),prio:()=>ocrPrio(rec),stop,on:(p,L,n)=>{
      OC.n=n;if(L.length){const k=ocrAdd(rec,p,L);add+=k;sv+=k;if(k&&L.length<13&&L.some(x=>/\btema\b|facultad|grado en|universi/i.test(x.t)))tocAgain(rec);}
      const pr=(OC.pr.get((curQ()||{}).id)||[]).includes(p);if(L.length&&pr&&Date.now()-t>1500||Date.now()-t>9000)again();else ocrChip();
      if(sv>260){sv=0;recPut(rec).catch(()=>{});}}});
  }catch(e){OC.off++;console.warn('[study] images du cours',e);}
  if(OC.rec===rec)OC.rec=null;
  recPut(rec).catch(()=>{});if(stop()){setTimeout(ocrRun,400);return;}
  if(add)await tocAgain(rec);
  if(add)Object.keys(rec.llm||{}).forEach(k=>{if(rec.llm[k]&&rec.llm[k].none)delete rec.llm[k];});   /* l'IA avait répondu « pas dans le cours » sans avoir vu les images */
  ST.trR=null;again();setTimeout(llmRun,300);
}
function ocrChip(){const e=document.querySelector('#kst .k207-oc');if(e)e.textContent=ocrTxt();}
const ocrTxt=()=>'Lecture des images du cours : '+Math.round(OC.n/Math.max(1,OC.N)*100)+' %';
/* PDF ajouté sans que le panneau soit ouvert (fenêtre Réviser, page du cours, Atelier) → préparé tout de suite, en silence */
const BG=new Set();
async function bgIndex(cid){
  if(BG.has(cid)||window.kcPhone&&window.kcPhone())return;BG.add(cid);let pdf=null;
  try{
    await KNeed('pdf');const rec=await recGet(cid);if(!rec||!rec.buf||!E())return;const stop=()=>ST.open&&ST.cid===cid;
    if(!rec.segs){const C=await E().readCourse(rec.buf.slice(0),()=>{});if(stop())return;E().addContext(C.segs,C.pages);rec.segs=C.segs;rec.pages=C.pages;rec.lineV=E().LINEV;await recPut(rec);}
    if(!ocrOk()||!ocrLeft(rec))return;
    pdf=await pdfjsLib.getDocument({data:rec.buf.slice(0)}).promise;
    await window.KOCR.scan(pdf,rec.segs,{done:ocrDone(rec),stop,on:(p,L)=>{if(L.length)ocrAdd(rec,p,L);}});
    const now=await recRaw(rec.virt?'cal:'+cid:cid);if(!stop()&&(rec.virt||now&&now.at===rec.at)){if(now&&now.links)rec.links=rec.virt?rec.links:now.links;await recPut(rec);}
  }catch(e){console.warn('[study] préparation du cours',e);}
  finally{BG.delete(cid);if(pdf)try{pdf.destroy();}catch(e){}}
}
window.kcStudyIndex=bgIndex;
/* un résultat de KREF ({p, ids, cut}) → un endroit du panneau */
function kHit(h,sc,o){
  Object.assign(ST.cut,h.cut||{});const y=Math.min(1,...h.ids.map(id=>{const s=segById(id);return s?Math.min(...((h.cut||{})[id]||[0]).map(i=>(s.r[i]||s.r[0])[1])):1;}));
  ST.hits.push(Object.assign({p:h.p,y:y===1?0:y,ids:h.ids.slice(),sc},o));
}
window._kstDbg={ST,computeHits,refPages};   /* banc d'essai de la recherche (console) */
/* ── v200 : vérification par Gemini (clé de l'utilisateur), seulement s'il l'a activée. Un envoi = la question et les 11 suivantes du même cours ;
   la réponse est gardée avec le PDF (rec.llm) : jamais demandée deux fois. ── */
const LLM={busy:false,off:false};
const llmOn=()=>LS('kp_study_llm','0')==='1';
const llmNeed=q=>q&&q.courseId===ST.cid&&!((ST.rec.links||{})[q.id]||[]).length&&!lmOf(q)&&(ST.rec.sure||{})[q.id]!==2&&!(window.kcIsOut&&window.kcIsOut(q))&&!(ST.rec.lost||{})[q.id];
/* v207 : Gemini ou Groq, tout le QCM vérifié à la suite (avant : 12 questions), après la lecture des images */
const llmEng=()=>{const gm=!!(window.KAI&&window.KAI.hasKey()),gq=!!(window.KFAST&&window.KFAST.hasKey()),ok=LS('kp_study_llm_e','gem');return gm&&ok.includes('gem')&&LLM.bad!=='gem'?'gem':gq&&ok.includes('groq')?'groq':'';};
async function llmSet(v){
  if(!v){SS('kp_study_llm','0');notify('Vérification par l’IA arrêtée','ok');renderHits();return;}
  const K=window.KAI;if(!K||!window.KREF)return;
  const gm=K.hasKey(),gq=!!(window.KFAST&&window.KFAST.hasKey()),who=gm&&gq?'Google (Gemini) ou à Groq':gq?'Groq':'Google (Gemini)';
  if(!await kcConfirm(`L’IA relit le texte de ton cours avec toutes les questions de ce QCM et choisit la bonne ligne pour chacune. Le texte du cours et les questions sont envoyés à ${who} avec ta clé gratuite${gm||!gq?' (Google peut s’en servir pour améliorer ses IA)':''}. Tu peux arrêter quand tu veux dans le menu ⋮.`,{ok:'Activer'}))return;
  if(!gm&&!gq&&!await K.ensureKey())return;
  SS('kp_study_llm','1');SS('kp_study_llm_e',[K.hasKey()?'gem':'',gq?'groq':''].filter(Boolean).join());LLM.off=false;LLM.bad='';renderHits();llmRun(true);
}
async function llmRun(say){
  if(LLM.busy||LLM.off||!llmOn()||!ST.rec||!ST.rec.segs||!window.KREF)return;const eng=llmEng();if(!eng)return;
  const s=sess(),c=curQ();if(!s||!s.qs||!c)return;
  const i=Math.max(0,s.qs.indexOf(c)),A0=[c].concat(s.qs.slice(i+1),s.qs.slice(0,i)).filter((q,k,A)=>A.indexOf(q)===k),rec=ST.rec,cid=ST.cid,rl=rec.llm||{};
  let qs=A0.filter(llmNeed).slice(0,eng==='groq'?3:12),full=false;
  /* v218 : pas trouvé dans les lignes candidates → 2e passage, l'IA lit tout le cours (Gemini seulement, une fois par question) */
  if(!qs.length&&eng==='gem'&&OC.rec!==rec){   /* images en cours de lecture : le 2e passage attend d'avoir tout le cours (relancé à la fin) ; le 1er n'attend plus */
    qs=A0.filter(q=>q.courseId===cid&&(rl[q.id]||{}).none&&!rl[q.id].f&&!refPages(q).length).slice(0,20);full=true;}
  if(!qs.length)return;
  LLM.busy=true;if(say||llmNeed(c))renderHits();let ok=false;
  try{
    const M=await window.KREF.llm(qs,rec.segs,{engine:eng,full,ok:p=>qs.some(q=>ownOk(q,p)),pagesOf:refPages});ok=true;
    if(ST.rec===rec&&ST.cid===cid){
      const L=rec.llm||(rec.llm={});
      qs.forEach(q=>{const m=M.get(q.id);const F=full?{f:1,v:3}:{v:3};if(!m){L[q.id]=Object.assign(lmOf(q)||{none:1},F);return;}const cp=refPages(q),on=x=>cp.length?cp.includes(x.p):ownOk(q,x.p),pk=x=>({p:x.p,ids:x.ids,cut:x.cut,t:segT(x.ids)}),h=m.hits.filter(on).map(pk),o=(m.opts||[]).filter(on).map(x=>Object.assign(pk(x),{i:x.i,ok:x.ok}));L[q.id]=Object.assign(h.length?{h,o}:{none:1},F);});
      recPut(rec).catch(()=>{});
      const q=curQ();
      if(ST.open&&q&&L[q.id]&&qs.includes(q)&&!ST.pick){const b=ST.hits[0]&&ST.hits[0].p;computeHits(q);if(ST.shown&&ST.hits[0]&&ST.hits[0].p!==b&&!ST.abs){ST.hi=0;showHit(true);}else if(ST.shown)redrawAll();}
    }
  }catch(e){console.warn('[kst] IA',eng,e);if(eng==='gem'&&(LLM.bad='gem',llmEng()==='groq'))ok=true;else{LLM.off=true;LLM.bad='';notify('L’IA n’a pas répondu : '+(e&&e.message||'réessaie plus tard')+'. Le passage trouvé sans IA reste affiché.','err');}}
  LLM.busy=false;renderHits();if(ok)setTimeout(llmRun,eng==='groq'?20000:full?30000:5000);
}
/* passages voisins sur la même page → un seul « endroit » */
function groupHits(list,manual){
  const segs=ST.rec.segs,out=[];
  list.forEach(x=>{const s=segs[x.i];if(!s)return;const g=out.find(o=>o.p===s.p&&Math.abs(o.y-s.r[0][1])<.12);
    if(g){g.ids.push(s.id);g.sc=Math.max(g.sc,x.sc);}else out.push({p:s.p,y:s.r[0][1],ids:[s.id],sc:x.sc,manual});});
  return out.slice(0,4);
}
function renderHits(){
  const el=$('kst-hits');if(!el)return;
  if(ST.mode!=='pdf'||!ST.rec){el.innerHTML='';return;}
  if(ST.pick){el.innerHTML=`<div class="kst-pickbar"><span class="ms">ads_click</span><span>Glisse la souris sur les mots pour surligner exactement la phrase, ou clique sur un passage pour le prendre en entier. Re-clique dessus pour l’enlever.</span>${(()=>{const q=curQ();return q&&ST.rec&&((ST.rec.links||{})[q.id]||[]).length?'<button type="button" class="btn btn-g btn-sm" data-st="unpick" title="Effacer tout ce que tu as surligné pour cette question"><span class="ms">delete</span>Tout effacer</button>':'';})()}<button type="button" class="btn btn-p btn-sm" data-st="pick">Terminé</button></div>`;return;}
  const answered=!!curA();
  if(ST.fo&&answered&&ST.fo.nn){el.innerHTML=`<div class="kst-hitrow k220-r"><b class="k220-l${ST.fo.i===curQ().correct?' ok':''}" translate="no">${LTR(ST.fo.i)}</b><span>Aucune des autres réponses : rien à montrer dans le cours.</span><button type="button" class="kst-lnk" data-st="foall">Toute la question</button></div>`;return;}
  if(ST.fo&&answered&&LTR(ST.fo.i)){const f=ST.fo,h=f.h,q=curQ(),oc=OC.rec===ST.rec&&OC.rec&&!h?`<em class="kst-llm k207-oc">${ocrTxt()}</em>`:'';
    el.innerHTML=`<div class="kst-hitrow k220-r${h&&h.weak?' k207-w':''}"><b class="k220-l${f.i===q.correct?' ok':''}" translate="no">${LTR(f.i)}</b><span>${h?(h.subj?'Pas de ligne pour cette réponse. Le sujet est ici :':h.weak?'Peut-être ici :':'Dans le cours :'):'Ton cours ne parle pas de cette réponse.'}</span>${h?`<button type="button" class="on" data-st="fogo">p. ${h.p}</button>`:''}${oc}<button type="button" class="kst-lnk" data-st="foall">Toute la question</button></div>`;return;}
  if(!hlOn()&&!ST.reveal){el.innerHTML=`<div class="kst-hitrow none"><span class="ms">visibility_off</span><span>Surlignages cachés</span><button type="button" data-st="reveal">Montrer pour cette question</button></div>`;return;}
  if(!ST.hits.length&&window.kcIsOut&&window.kcIsOut(curQ())){el.innerHTML=`<div class="kst-hitrow none"><span class="ms">menu_book</span><span><b>Pas dans ton cours</b>, d’après l’annale.</span><button type="button" data-st="pick">Je l’ai trouvé : le montrer</button>${undoBtn()}</div>`;return;}
  if(!ST.hits.length&&ST.outP){const o=ownOf(curQ())||{},p=ST.outP[0],ok=answered||ST.shown;el.innerHTML=`<div class="kst-hitrow none"><span class="ms">info</span><span>${ok?`Pas dans le <b translate="no">${esc(o.label)}</b> : l’annale renvoie à la p. ${p}${temaAt(p)?` (<span translate="no">${esc(temaAt(p))}</span>)`:''}.`:'Réponds d’abord pour voir le passage.'}</span>${ok?'<button type="button" data-st="outp">Voir cette page</button>':''}<button type="button" class="kst-lnk" data-st="pick" title="Choisir le passage moi-même">Corriger</button>${undoBtn()}</div>`;return;}
  /* v207 : trois réponses honnêtes : « Dans le cours » (sûr), « Peut-être » (pas sûr), « Pas écrit tel quel » (aucun mot de la réponse trouvé) */
  const oc=OC.rec===ST.rec&&OC.rec?`<em class="kst-llm k207-oc">${ocrTxt()}</em>`:'',ai=llmOn()&&llmEng()?(LLM.busy&&llmNeed(curQ())?'<em class="kst-llm">L’IA vérifie…</em>':''):(window.KAI&&window.KREF?'<button type="button" class="kst-lnk" data-st="llm" title="Une IA gratuite relit ton cours et choisit la bonne ligne pour toutes les questions">Vérifier avec l’IA</button>':''),fix=t=>`<button type="button" class="kst-lnk" data-st="pick" title="Choisir le passage moi-même">${t}</button>`;
  if(!ST.hits.length){el.innerHTML=`<div class="kst-hitrow none"><span class="ms">search_off</span><span>Passage pas trouvé dans ce cours.</span>${oc}${oc?'':ai}${fix('Le choisir moi-même')}${undoBtn()}</div>`;return;}
  const h0=ST.hits[0],see=answered||ST.shown,wk=ST.weak&&!h0.manual&&!h0.pg,btns=ST.hits.map((h,i)=>`<button type="button" class="${i===ST.hi&&ST.shown?'on':''}${h.alt||wk?' alt':''}" data-st="hit" data-i="${i}"${h.alt?' title="Autre page possible"':''}${h.none?' title="Page indiquée par l’annale : aucune phrase n’y reprend assez les mots de la question"':''}>p. ${h.p}${ST.own&&!ownOk(curQ(),h.p)&&temaAt(h.p)?' · '+esc(temaAt(h.p)):''}</button>`).join('');
  const ic=h0.manual?['push_pin','Passage choisi par toi']:h0.llm?['verified','Passage vérifié par l’IA']:h0.pg?['menu_book','Page indiquée par l’annale']:h0.ai?['neurology','Passage choisi par l’IA dans Cours ↔ Annales']:wk?['help','Passage le plus proche, à vérifier']:['auto_awesome','Passage trouvé dans ton cours'];
  const txt=!see?'Réponds d’abord, puis':ST.abs===2?'D’après l’IA, ce cours ne le dit pas. Pages proches :':ST.abs?'Réponse pas écrite telle quelle dans ce cours. Pages proches :':wk?'Peut-être ici :':'Dans le cours :';
  el.innerHTML=`<div class="kst-hitrow${wk?' k207-w':''}"><span class="ms" title="${ic[1]}">${ic[0]}</span><span>${txt} </span>${btns}${h0.manual?'':oc&&(ST.weak||!see)?oc:see&&(ST.weak||!llmOn())&&!h0.llm?ai:''}${fix('Corriger')}${h0.manual?'<button type="button" class="kst-lnk kst-unpick" data-st="unpick" title="Effacer ma correction (le passage trouvé automatiquement revient)"><span class="ms">delete</span>Effacer</button>':''}${undoBtn()}</div>`;
}
/* v98 : amener un endroit de la page au tiers de l'écran. Avant, on utilisait offsetTop, qui se compte depuis le haut du PANNEAU :
   la hauteur des barres (« Retrouver la question », « Dans le cours : p. 2 »…) était comptée en trop → le passage finissait caché au-dessus. */
let SPOT=0;
function spotGo(pg,y0,y1){
  const sc=$('kst-sc');if(!sc||!pg)return;const my=++SPOT;
  const pos=()=>{const H=sc.clientHeight,pr=pg.getBoundingClientRect(),a=pr.top-sc.getBoundingClientRect().top+sc.scrollTop+y0*pr.height,h=Math.max(8,(y1-y0)*pr.height);return {a,h,H,t:Math.max(0,a-(h<H*.6?Math.max(40,(H-h)*.32):28))};};
  const p=pos();sc.scrollTo({top:p.t,behavior:Math.abs(sc.scrollTop-p.t)>p.H*3?'auto':'smooth'});
  /* le panneau peut encore changer de taille (ouverture, pages dessinées) : on vérifie que le passage est bien visible */
  const stop=()=>{if(my===SPOT)SPOT++;};['wheel','pointerdown','keydown'].forEach(k=>sc.addEventListener(k,stop,{once:true,passive:true}));
  [650,1300].forEach(ms=>setTimeout(()=>{if(my!==SPOT||!pg.isConnected)return;const q=pos(),top=q.a-sc.scrollTop;if(top<20||top+Math.min(q.h,q.H*.5)>q.H-10)sc.scrollTo({top:q.t,behavior:'auto'});},ms));
}
function showHit(scroll){
  if(ST.fo){foShow(scroll);return;}
  const h=ST.hits[ST.hi];ST.shown=true;renderHits();redrawAll();setTimeout(llmRun,400);setTimeout(ocrRun,500);
  if(!h||!scroll)return;
  const pg=ST.pages[h.p-1];if(!pg)return;
  if(onlyOn())onlyApply([h.p]);
  pgNow(pg);
  const rs=hitRects(h);
  spotGo(pg,rs.length?Math.min(...rs.map(r=>r[1])):h.y,rs.length?Math.max(...rs.map(r=>r[3])):h.y+.03);
  setTimeout(()=>{pg.querySelectorAll('.kst-hl.cur').forEach(x=>{x.classList.remove('pulse');void x.offsetWidth;x.classList.add('pulse');});},450);
}
function goTo(q,force){
  if(!ST.open){studyOpen();return;}
  if(q.courseId!==ST.cid){loadCourse(q.courseId);return;}
  if(ST.mode!=='fiche'&&!ST.pdf)return;
  const wo=wantO(q);ST.fo=null;
  if(ST.mode==='fiche'){ficheHit(q,true,wo?wo.i:null);return;}
  computeHits(q);ST.shown=false;setTimeout(ocrRun,500);
  if(wo)foSet(q,wo.i);if(wo&&ST.fo){foShow(true);if(!ST.fo.h&&!ST.fo.nn)notify(`Ton cours ne parle pas de la réponse ${LTR(wo.i)}`,'ok');return;}
  if(!ST.hits.length&&ST.outP){ST.shown=true;renderHits();redrawAll();onlyApply();return;}
  if(!ST.hits.length){renderHits();if(force&&window.kcIsOut&&window.kcIsOut(q)){redrawAll();notify('Cette question n’est pas dans ton cours','ok');}else if(force)notify('Je n’ai pas trouvé ce passage : choisis-le toi-même (bouton « Le choisir moi-même »)','err');return;}
  showHit(!ST.abs||!!force);   /* v207 : rien de trouvé → le cours ne saute pas tout seul sur une page sans rapport */
}
function setPick(v){
  ST.fo=null;
  ST.pick=!!v&&!!ST.rec;ST.pickQ=null;const p=$('kst');if(p)p.classList.toggle('picking',ST.pick);
  renderHits();redrawAll();
}
/* v154 : corriger = remplacer. Le premier passage choisi après « Corriger » enlève ceux des autres pages ; les suivants s'ajoutent (réponse sur deux pages). « Annuler » remet l'ancien. */
function placePick(q,s,base){
  /* v233 : reprendre seulement un morceau de ce qui était surligné = ce morceau remplace le tout */
  const L0=(ST.rec.links||{})[q.id];if(s.mine&&L0&&L0.length){const in1=(r,o)=>o.p===s.p&&o.r.some(k=>Math.min(k[2],r[2])-Math.max(k[0],r[0])>(r[2]-r[0])*.5&&Math.min(k[3],r[3])-Math.max(k[1],r[1])>(r[3]-r[1])*.5);
    const cut=L0.map(segById).filter(o=>o&&o!==s&&s.r.some(r=>in1(r,o)));if(cut.length){const C=new Set(cut.map(o=>o.id));ST.rec.links[q.id]=L0.filter(i=>!C.has(i));if(!ST.rec.links[q.id].length)delete ST.rec.links[q.id];
      const us=new Set(Object.values(ST.rec.links).flat()),gone=cut.filter(o=>o.mine&&!us.has(o.id));ST.rec.segs=ST.rec.segs.filter(x=>!gone.includes(x));ST.pickQ=q.id;ST.rec.links[q.id]=(ST.rec.links[q.id]||[]).concat(s.id);ST.undo={qid:q.id,ids:L0,segs:gone,cid:ST.cid};return;}}
  const L=ST.rec.links||(ST.rec.links={}),prev=(L[q.id]||[]).filter(x=>segById(x)),all=prev.length?prev:base||[],first=ST.pickQ!==q.id,keep=first?all.filter(x=>segById(x).p===s.p):all;ST.pickQ=q.id;
  if(first){const pg=[...new Set((prev.length?prev:ST.hits.flatMap(h=>h.ids)).map(x=>(segById(x)||{}).p).filter(p=>p&&p!==s.p))];
    L[q.id]=keep.concat(s.id);const used=new Set(Object.values(L).flat()),gone=ST.rec.segs.filter(x=>x.mine&&prev.includes(x.id)&&!used.has(x.id));ST.rec.segs=ST.rec.segs.filter(x=>!gone.includes(x));
    ST.undo=pg.length?{qid:q.id,ids:prev,segs:gone,cid:ST.cid}:null;if(pg.length)notify(`p. ${pg.join(', p. ')} remplacée${pg.length>1?'s':''} par la p. ${s.p}`,'ok');}
  else L[q.id]=keep.concat(s.id);
}
/* v233 : passage qui réunit deux cases côte à côte d'un tableau → un clic ne prend que la case visée */
async function pickCell(seg,e){
  const s=segById(seg.dataset.id),el=seg.closest('.kst-pg');if(!s||!el||s.mine||s.r.length<2)return pickSeg(seg.dataset.id);
  const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height,G=[];
  s.r.forEach(r=>{const g=G.filter(g=>r[0]<g.b&&r[2]>g.a);if(!g.length)G.push({a:r[0],b:r[2],r:[r]});else{const k=g[0];g.slice(1).forEach(q=>{k.r.push(...q.r);k.a=Math.min(k.a,q.a);k.b=Math.max(k.b,q.b);G.splice(G.indexOf(q),1);});k.r.push(r);k.a=Math.min(k.a,r[0]);k.b=Math.max(k.b,r[2]);}});
  const side=G.length>1&&G[0].r.some(r=>G[1].r.some(q=>Math.min(r[3],q[3])-Math.max(r[1],q[1])>(r[3]-r[1])*.5));if(!side)return pickSeg(s.id);
  const g=G.reduce((m,k)=>{const d=x<k.a?k.a-x:x>k.b?x-k.b:0;return d<m.d?{d,k}:m;},{d:9}).k,T=window._k91&&await window._k91.pageText('study',s.p);
  const t=T?T.words.filter(w=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;return g.r.some(r=>cx>=r[0]&&cx<=r[2]&&cy>=r[1]&&cy<=r[3]);}).map(w=>w.t).join(' '):'';
  if(!window._kstPickWords(el,g.r,t||s.t))pickSeg(s.id);
}
async function pickSeg(id){
  const q=curQ();if(!q||!ST.rec)return;
  const L=ST.rec.links||(ST.rec.links={});const cur=new Set(L[q.id]&&L[q.id].length?L[q.id]:ST.hits.filter(h=>h.manual||h.pg).flatMap(h=>h.ids));
  if(cur.has(id)){cur.delete(id);const sg=segById(id);if(sg&&sg.mine&&!Object.keys(L).some(k=>k!==q.id&&(L[k]||[]).includes(id)))ST.rec.segs=ST.rec.segs.filter(x=>x!==sg);}   /* v118 : phrase surlignée à la main puis enlevée = oubliée */
  else{placePick(q,segById(id),[...cur]);cur.clear();L[q.id].forEach(x=>cur.add(x));}
  if(cur.size)L[q.id]=[...cur];else delete L[q.id];if(cur.size&&window.kcSetOut)window.kcSetOut(q,false);
  recPut(ST.rec).catch(()=>{});
  computeHits(q);ST.hi=0;ST.shown=true;renderHits();redrawAll();
}
/* v118 : en mode « Corriger », glisser la souris sur les mots (sélection de kc-pdf-lecteur.js) = surligner exactement cette phrase.
   Elle remplace les passages trouvés automatiquement ; v154 : ceux choisis avant aussi, sauf sur la même page (placePick). */
window._kstPickWords=function(el,rects,text){
  if(!ST.pick||!ST.rec||!rects||!rects.length)return false;const q=curQ();if(!q)return false;
  ST.dragT=Date.now();
  const s={id:'M'+Date.now().toString(36),p:+el.dataset.p,t:String(text||'').slice(0,600),r:rects.map(r=>r.map(v=>+(+v).toFixed(4))),user:true,mine:true};
  ST.rec.segs.push(s);
  placePick(q,s);if(window.kcSetOut)window.kcSetOut(q,false);
  recPut(ST.rec).catch(()=>{});
  computeHits(q);ST.hi=0;ST.shown=true;renderHits();redrawAll();return true;
};
/* v119 : effacer ma correction (passages choisis à la main pour cette question) ; « Annuler » la remet */
function clearPick(){
  const q=curQ();if(!q||!ST.rec)return;const L=ST.rec.links||(ST.rec.links={}),ids=(L[q.id]||[]).slice();if(!ids.length)return;
  delete L[q.id];const used=new Set(Object.values(L).flat());
  const gone=ST.rec.segs.filter(s=>s.mine&&ids.includes(s.id)&&!used.has(s.id));ST.rec.segs=ST.rec.segs.filter(s=>!gone.includes(s));
  ST.undo={qid:q.id,ids,segs:gone,cid:ST.cid};
  recPut(ST.rec).catch(()=>{});computeHits(q);ST.hi=0;ST.shown=true;renderHits();redrawAll();
  notify('Correction effacée','ok');
}
function undoPick(){
  const u=ST.undo,q=curQ();if(!u||!q||u.qid!==q.id||u.cid!==ST.cid||!ST.rec)return;ST.undo=null;ST.pickQ=null;
  const L=ST.rec.links||(ST.rec.links={}),now=L[q.id]||[];delete L[q.id];const us=new Set(Object.values(L).flat().concat(u.ids));ST.rec.segs=ST.rec.segs.filter(x=>!(x.mine&&now.includes(x.id)&&!us.has(x.id)));
  u.segs.forEach(s=>{if(!segById(s.id))ST.rec.segs.push(s);});if(u.ids.length)L[q.id]=u.ids;
  recPut(ST.rec).catch(()=>{});computeHits(q);ST.hi=0;ST.shown=true;renderHits();redrawAll();
}
function undoBtn(){const u=ST.undo,q=curQ();return u&&q&&u.qid===q.id&&u.cid===ST.cid?'<button type="button" class="kst-lnk" data-st="undopick" title="Remettre ma correction"><span class="ms">undo</span>Annuler</button>':'';}
/* ── recherche ── */
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function doSearch(txt,dir){
  if(!ST.rec||!ST.rec.segs)return;
  const t=fold(txt).trim();if(!t){ST.srch=[];redrawAll();return;}
  if(ST.srchT!==t){ST.srchT=t;ST.srch=ST.rec.segs.filter(s=>pageOk(s.p)&&fold(s.t).includes(t));ST.si=-1;}
  if(!ST.srch.length){notify('Rien trouvé pour « '+txt+' »','err');redrawAll();return;}
  ST.si=(ST.si+dir+ST.srch.length)%ST.srch.length;const s=ST.srch[ST.si];
  sub('Résultat '+(ST.si+1)+' / '+ST.srch.length+' · Entrée = suivant');
  redrawAll();const pg=ST.pages[s.p-1],sc=$('kst-sc');if(pg){pgNow(pg);spotGo(pg,s.r[0][1],s.r[s.r.length-1][3]);}
}
/* ── fiche du cours (sans PDF) ── */
function openFiche(){
  const f=typeof getFiche==='function'&&ST.cid?getFiche(ST.cid):null;if(!f||!f.content){notify('Ce cours n’a pas de fiche','err');return;}
  ST.mode='fiche';ST.pdf=null;$('kst-hits').innerHTML='';
  const box=$('kst-pages');box.innerHTML=`<div class="kst-fiche">${typeof _renderMarkdown==='function'?_renderMarkdown(f.content):esc(f.content)}</div>${ST.rec?'':'<button type="button" class="btn btn-g btn-sm kst-fb" data-st="addpdf"><span class="ms">upload_file</span>Ajouter plutôt le PDF du cours</button>'}`;
  sub('Fiche de révision');const q=curQ();if(q)ficheHit(q,false);
}
function ficheHit(q,scroll,oi){
  const els=[...document.querySelectorAll('#kst-pages .kst-fiche :is(p,li,td,h2,h3,h4,blockquote)')].filter(e=>!e.querySelector('p,li'));
  els.forEach(e=>e.classList.remove('kst-fh'));
  const answered=!!curA();if(!answered&&!scroll)return;
  const words=new Set(fold((q.answers[oi!=null?oi:q.correct]||'')+' '+q.question).split(/[^a-z0-9]+/).filter(w=>w.length>3));
  let best=null,bs=0;els.forEach(e=>{const ws=fold(e.textContent).split(/[^a-z0-9]+/);let n=0;ws.forEach(w=>{if(words.has(w))n++;});const sc=n/Math.sqrt(ws.length+4);if(sc>bs){bs=sc;best=e;}});
  if(best&&bs>.3){best.classList.add('kst-fh');best.scrollIntoView({block:'center',behavior:'smooth'});}
}
/* ── branchement sur le moteur du quiz ── */
wrapFn('renderQ',()=>{
  quizButtons();
  trReset();TR.shown=null;ST.reveal=false;ST.goAfter=false;trNote();
  const q=curQ();
  if(q){const c=trCfg(),l=c.auto&&c.lang?c.lang:TR.sticky;if(l)setTimeout(()=>{if(curQ()===q)trApply(l,true);},0);trWarmSoon();}
  ST.fo=null;
  if(ST.open){ST.shown=false;if(q&&q.courseId!==ST.cid)loadCourse(q.courseId);else if(q){afterLoad();}}
  const qq=$('qq');if(qq&&!qq._kst){qq._kst=1;qq.addEventListener('click',()=>{if(!ST.open)return;if(getSelection&&String(getSelection()).length>2)return;const q2=curQ();if(q2){ST.reveal=true;goTo(q2,true);}});}
});
wrapFn('selAns',()=>{
  const q=curQ();
  setTimeout(()=>{
    if(TR.shown&&q&&curQ()===q){const to=TR.shown.to;TR.shown=null;trApply(to,true);}
    if(ST.open&&q&&curQ()===q&&curA()&&!ST.wantO&&!(ST.fo&&ST.fo.id===q.id)&&LS('kp_study_auto','1')!=='0'&&hlOn()){   /* v220 : re-cliquer une réponse relance selAns → ne pas effacer la lettre choisie */
      if(ST.mode==='fiche')ficheHit(q,true);else goTo(q,false);}
    resSave();
  },60);
});
/* v220 : « une par une » et relecture : clic sur une réponse déjà corrigée → sa ligne dans le cours (le clic qui répond ne compte pas : _off est lu avant selAns) */
document.addEventListener('click',e=>{const o=e.target.closest&&e.target.closest('#qopts .ob');e._off=!!o&&o.classList.contains('ob-off');},true);
document.addEventListener('click',async e=>{
  if(!e._off||e.target.closest('button,a,img')||window.kcQGo&&!window.kcQGo()||String(getSelection?getSelection():'').length>2)return;
  const o=e.target.closest('#qopts .ob'),c=$('qopts'),q=curQ();if(!o||!c||!q||!curA()||!q.courseId)return;
  const i=o.dataset.o!=null?+o.dataset.o:c._map?c._map[[...c.querySelectorAll('.ob')].indexOf(o)]:null;if(i==null||!(ST.open||await hasPdf(q.courseId)))return;findInCourse(i);
});
/* v137 : mode liste (kc-affichage-qcm.js) → le panneau suit la question qu'on vient de répondre */
window.kcStudyFollow=function(){const q=curQ();if(!ST.open||!q)return;if(q.courseId!==ST.cid){loadCourse(q.courseId);return;}
  if(curA()&&LS('kp_study_auto','1')!=='0'&&hlOn()){if(ST.mode==='fiche')ficheHit(q,true);else goTo(q,false);}else{ST.reveal=false;ST.shown=false;ST.hi=0;afterLoad();redrawAll();}resSave();};
/* le panneau s'ouvre si on l'a demandé au lancement (fenêtre Réviser) */
wrapFn('launchS',()=>{
  const want=ST.want;ST.want=false;TR.sticky=null;
  setTimeout(()=>{quizButtons();if(want)studyOpen();else{const q=curQ();if(ST.open&&!(q&&J(OPENK,{})[q.courseId]))studyClose(false);else autoReopen();}},80);
},function(){resKeyAtLaunch();});
new MutationObserver(()=>{if(!inQuiz()){if(ST.open){document.body.classList.remove('kst-on');ST.open=false;const b=$('kq-study-btn');if(b)b.classList.remove('on');}const m=$('kq-tr-pop');if(m)m.remove();}else{quizButtons();setTimeout(autoReopen,120);}})
  .observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ═════════════ 4. Reprendre un QCM quitté en cours ═════════════ */
const RES_KEY='kp_resumes',RES_MAX=12,RES_TTL=14*864e5;
/* v128 : une sauvegarde dont toutes les questions restantes ont été faites APRÈS elle dans une session terminée
   (questionStats.lastAskedAt, écrit à la fin d'une session) = QCM fini ailleurs → oubliée. Nettoie aussi les anciennes. */
/* v160 : « tu m'en mets plein alors que je les ai déjà faits ». Une question restante compte comme faite dès qu'on y a répondu APRÈS la sauvegarde,
   n'importe où : session finie (lastAskedAt), session elle-même en pause (diffData.lastAt, ou réponse gardée dans une autre sauvegarde), ville, cabinet…
   (avant : seulement les sessions allées jusqu'au bout). Boycottée ou mise de côté = plus à faire. */
function resCtx(){return {QS:G('questionStats',null)||{},DD:G('diffData',null)||{},O:Object.values(J(RES_KEY,{})).concat(J('kcu_resume',null)||[]).filter(x=>x&&x.savedAt),Q:new Map((G('questions',[])||[]).map(q=>[q.id,q]))};}
const dayT=t=>{const x=new Date(t||0);x.setHours(0,0,0,0);return +x;};
function resState(d,C){
  const t=d.savedAt||0,ans=new Set((d.answers||[]).map(a=>a.qid)),day=dayT(t),oth=new Set();
  C.O.forEach(x=>{if(x.savedAt>t&&setKey(x)!==setKey(d))(x.answers||[]).forEach(a=>{if(!a.skipped)oth.add(a.qid);});});
  const rest=d.qids.slice(Math.max(0,d.cur|0)).filter(id=>!ans.has(id)),act=typeof window.isQActive==='function'?window.isQActive:()=>true;
  const left=rest.filter(id=>{const s=C.QS[id],x=C.DD[id],q=C.Q.get(id);
    return !(s&&(s.lastAskedAt||0)>t||x&&x.attempts>0&&(x.lastAt?x.lastAt>t+1500:dayT(Date.parse(x.lastDate))>day)||oth.has(id)||q&&!act(q));});
  const never=left.filter(id=>!(C.DD[id]&&C.DD[id].attempts>0)).length;
  return {rest,left,never,fin:rest.length>0&&!left.length,old:!!left.length&&!never&&!d.isRetry&&!d.isHard};   /* old : tout ce qui reste a déjà été fait au moins une fois */
}
function resFinished(d,C){if(!d||!Array.isArray(d.qids)||!d.qids.length)return false;return resState(d,C).fin;}
/* pour l'accueil et la page QCM : go = vraiment à finir, old = déjà fait avant (rangé dans « déjà faits ») */
window.kcResSplit=function(){
  const C=resCtx(),o=resAll(),R={go:[],old:[]};
  Object.values(o).filter(d=>d&&d.qids&&d.cur<d.qids.length).sort((a,b)=>b.savedAt-a.savedAt).forEach(d=>{const s=resState(d,C);d.left=s.left.length;R[s.old?'old':'go'].push(d);});return R;};
window.kcResOld=d=>{if(!d||!d.qids)return false;const s=resState(d,resCtx());return s.fin||s.old;};
function resAll(){const o=J(RES_KEY,{}),now=Date.now(),QS=resCtx();let ch=false;Object.keys(o).forEach(k=>{if(!o[k]||now-(o[k].savedAt||0)>RES_TTL||resFinished(o[k],QS)){delete o[k];ch=true;}});if(ch)JS(RES_KEY,o);
  const r=J('kcu_resume',null);if(r&&resFinished(r,QS)&&!(sess()&&sess().qs)){try{localStorage.removeItem('kcu_resume');}catch(e){}const b=$('resume-banner');if(b)b.style.display='none';}
  return o;}
let CURKEY=null;
function resKeyAtLaunch(){
  try{const rb=G('rBack',''),cc=G('curC',null);
    CURKEY=null;setTimeout(()=>{const s=sess();if(!s||s.isSurvival)return;CURKEY=(rb==='course'&&cc&&s.qs.every(q=>q.courseId===cc))?'c:'+cc:'m:'+String(s.mode||'Quiz').replace(/\s*\(Bloc \d+\/\d+\)$/,'');},0);}catch(e){}
}
/* v155 : UNE progression, deux copies toujours égales (kcu_resume = carte du haut de l'accueil, kp_resumes = liste).
   Avant : en « Liste », kp_resumes n'était écrit que si le panneau du cours était ouvert, et jamais après une reprise par la carte du haut →
   « Reprendre » repartait d'une vieille copie (question 27 au lieu de 38) qui écrasait la bonne. Maintenant chaque saveResumeSession() écrit les deux. */
const setKey=d=>d&&Array.isArray(d.qids)?d.qids.slice().sort().join():'';   /* en liste, l'ordre de qids change : on compare l'ensemble */
const resN=d=>((d&&d.answers)||[]).length+Object.keys((d&&d.picks)||{}).length;
function resGuess(s){const k=setKey({qids:s.qs.map(q=>q.id)}),o=resAll(),h=Object.keys(o).find(x=>setKey(o[x])===k);return h||'m:'+String(s.mode||'Quiz').replace(/\s*\(Bloc \d+\/\d+\)$/,'');}
/* réponses cochées mais pas encore corrigées (feuille d'examen) */
function resPicks(){const s=sess(),Z=window.kcQView&&window.kcQView.S;if(!s||!Z||!Z.on||Z.ses!==s)return null;const a=new Set((s.answers||[]).filter(x=>x&&x.q).map(x=>x.q.id)),o={};let n=0;Object.keys(Z.pick||{}).forEach(k=>{if(Z.pick[k]!=null&&!a.has(k)){o[k]=Z.pick[k];n++;}});return n?o:null;}
window.kcResPicks=resPicks;window.kcResKey=()=>CURKEY;window.kcResSame=(a,b)=>!!a&&!!b&&setKey(a)===setKey(b);
/* la copie la plus avancée du même QCM */
const twin=(a,b)=>!!a&&!!b&&!!a.isAnnales===!!b.isAnnales&&String(a.mode||'')===String(b.mode||'')&&setKey(a)===setKey(b);
function resBest(d){return [d,J('kcu_resume',null)].concat(Object.values(J(RES_KEY,{}))).filter(x=>twin(x,d)).sort((a,b)=>resN(b)-resN(a)||(b.savedAt||0)-(a.savedAt||0))[0]||d;}
wrapFn('saveResumeSession',()=>resSave());
let RB=null;
wrapFn('resumeSession',()=>{
  const d=RB,s=sess();RB=null;if(!d||!s||!s.qs)return;CURKEY=d.key||resGuess(s);
  try{if(typeof saveResumeSession==='function')saveResumeSession();}catch(e){}   /* resumeSession() vide la sauvegarde : on la réécrit tout de suite */
  if(!d.v)setTimeout(()=>resLost(s,d),500);
},()=>{
  RB=null;window.kcPickBack=null;if(sess()&&sess().qs&&sess().qs.length)return;let d=J('kcu_resume',null);if(!d||!d.qids)return;const b=resBest(d);
  if(b!==d){b.key=b.key||d.key;localStorage.setItem('kcu_resume',JSON.stringify(b));d=b;}
  RB=d;if(d.picks)window.kcPickBack={k:setKey(d),picks:d.picks};
});
/* sauvegarde d'avant v155 : des réponses ont pu être perdues. diffData garde « faite tel jour, juste / fausse » → on propose de les remettre (une fois). */
async function resLost(s,d){
  if(sess()!==s||s.isAnnales||s.pen!=null||!window.kcConfirm)return;const DD=G('diffData',{})||{},QS=G('questionStats',{})||{},days=new Set([new Date().toDateString(),new Date(d.savedAt||Date.now()).toDateString()]);
  const L=s.qs.slice(s.answers.length).filter(q=>{const x=DD[q.id],t=QS[q.id]&&QS[q.id].lastAskedAt;return x&&x.attempts>0&&days.has(x.lastDate)&&!(t&&days.has(new Date(t).toDateString()));});   /* finie dans une autre session = pas perdue */
  if(!L.length||L.length>=s.qs.length-s.answers.length&&L.length>60)return;const n=L.length,ok=L.filter(q=>DD[q.id].lastCorrect).length;
  if(!(await window.kcConfirm(`Retrouver ${n>1?'tes '+n+' réponses':'ta réponse'} ?\nTu as répondu à ${n} autre${n>1?'s':''} question${n>1?'s':''} de ce QCM (${ok} juste${ok>1?'s':''}), mais ${n>1?'elles n’étaient':'elle n’était'} pas dans la sauvegarde. Je peux ${n>1?'les':'la'} remettre comme ${n>1?'faites':'faite'}, sans recompter de points.`,{ok:n>1?'Les remettre':'La remettre',cancel:n>1?'Les refaire':'La refaire',icon:'restore',danger:false})))return;
  if(sess()!==s)return;
  L.forEach(q=>{const i=s.qs.indexOf(q),k=s.answers.length;if(i<k)return;if(i!==k){s.qs.splice(i,1);s.qs.splice(k,0,q);}const good=!!DD[q.id].lastCorrect;if(good)s.correct++;s.answers.push({q,chosenIdx:good?q.correct:-1,correct:good,skipped:false,timeSpent:DD[q.id].lastTimeSpent||0,_cnt:1,_shown:true});});
  s.cur=Math.min(s.answers.length,s.qs.length-1);try{saveResumeSession();}catch(e){}
  const V=window.kcQView;if(V&&V.S.on){V.redo();const i=V.S.order.findIndex(q=>!s.answers.some(a=>a&&a.q===q)),el=$('k137-q-'+i);if(el)el.scrollIntoView({block:'center'});}else if(typeof renderQ==='function')renderQ();
  notify(`${n} réponse${n>1?'s':''} retrouvée${n>1?'s':''}`,'ok');
}
window._resLost=resLost;
function resSave(){
  const s=sess();if(!s||!s.qs||!s.qs.length||s.isSurvival)return;
  const answers=(s.answers||[]),picks=resPicks();let cur=0;while(cur<s.qs.length&&answers[cur])cur++;
  if(cur>=s.qs.length){if(CURKEY)resDrop(CURKEY);return;}
  if(cur<1&&!picks)return;
  if(!CURKEY)CURKEY=resGuess(s);
  const first=s.qs[0],c=courseOf(first&&first.courseId),f=c?(G('folders',[])||[]).find(x=>x.id===c.folderId):null;
  const o=resAll();
  o[CURKEY]={key:CURKEY,label:CURKEY.startsWith('c:')&&c?c.name:String(s.mode||'Quiz'),folderName:f?f.name:'',courseId:CURKEY.startsWith('c:')?CURKEY.slice(2):null,savedAt:Date.now(),
    qids:s.qs.map(q=>q.id),ao:s.ao||{},cur,correct:s.correct,mode:s.mode,isFlash:s.isFlash,isRetry:s.isRetry,isHard:s.isHard,isSurvival:false,isAnnales:s.isAnnales,pen:s.pen,
    lives:s.lives,survivalStreak:0,sessionStart:G('sessionStart',Date.now()),elapsed:Math.max(0,Math.floor((Date.now()-G('sessionStart',Date.now()))/1000)),rBack:G('rBack','home'),
    answers:answers.filter(a=>a&&a.q).map(a=>({qid:a.q.id,chosenIdx:a.chosenIdx,correct:a.correct,skipped:a.skipped,timeSpent:a.timeSpent,cnt:a._cnt?1:0,sh:a._shown?1:0})),
    picks,v:155,blocks:window._blocks?{i:window._currentBlock,n:window._blocks.length}:null};
  Object.keys(o).forEach(k=>{if(k!==CURKEY&&twin(o[k],o[CURKEY]))delete o[k];});   /* même QCM sous un autre nom = une seule copie, la dernière */
  const ks=Object.keys(o).sort((a,b)=>o[b].savedAt-o[a].savedAt);ks.slice(RES_MAX).forEach(k=>delete o[k]);
  JS(RES_KEY,o);
}
function resDrop(k){const o=resAll();if(o[k]){delete o[k];JS(RES_KEY,o);}}
window.kcResumes=resAll;
window.kcResumeFor=function(cid){const o=resAll();return o['c:'+cid]||null;};
window.kcResume=function(key){
  let d=resAll()[key];if(!d){notify('Cette session n’existe plus','err');return;}
  const b=resBest(d);if(b!==d)d=Object.assign({},b,{key});
  /* v160 : les questions faites ailleurs depuis la pause ne sont pas reposées */
  if(d.v&&!d.isAnnales&&d.pen==null){const s=resState(d,resCtx()),n=s.rest.length-s.left.length;if(n>0&&s.left.length){const L=new Set(s.left),A=new Set((d.answers||[]).map(a=>a.qid)),k=d.cur|0;
    d=Object.assign({},d,{qids:d.qids.filter((id,i)=>i<k||A.has(id)||L.has(id))});setTimeout(()=>notify(`${n} question${n>1?'s':''} déjà faite${n>1?'s':''} ailleurs : enlevée${n>1?'s':''} de ce QCM`,'ok'),600);}}
  try{localStorage.setItem('kcu_resume',JSON.stringify(d));}catch(e){}
  try{const m=$('modal-blocks');if(m&&m.classList.contains('open')&&typeof closeModal==='function')closeModal('modal-blocks');}catch(e){}
  try{if(typeof setCurC==='function'&&d.courseId)setCurC(d.courseId);}catch(e){}
  try{if(session&&session.qs&&CURKEY!==key){if(session.answers&&session.answers.length&&session.answers.length<session.qs.length)resSave();session=null;localStorage.setItem('kcu_resume',JSON.stringify(d));}}catch(e){}   /* v146 : un autre QCM était en pause → c'est lui qui se rouvrait */
  if(typeof resumeSession==='function'){resumeSession();CURKEY=key;setTimeout(()=>{CURKEY=key;},50);
    if(LS('kp_study_pref','0')==='1'&&d.courseId)hasPdf(d.courseId).then(h=>{if(h&&inQuiz()&&!ST.open)studyOpen();});
    setTimeout(autoReopen,200);}
};
/* v128 : QCM fini → on oublie TOUTES les sauvegardes dont les questions restantes viennent d'être faites
   (avant : seulement la clé de la session ; un QCM repris depuis le bandeau « Session interrompue » ou relancé par un autre chemin
   avait une autre clé → « TEMA 3 · question 3 sur 15 » restait affiché alors qu'il était fini). */
function resPruneDone(s){
  if(!s||!s.qs)return;
  const done=new Set((s.answers||[]).filter(a=>a&&a.q).map(a=>a.q.id));if(!done.size)return;
  const fin=d=>{if(!d||!Array.isArray(d.qids)||!d.qids.length)return false;const rest=d.qids.slice(Math.max(0,d.cur|0));return rest.every(id=>done.has(id));};
  const o=resAll();let ch=false;Object.keys(o).forEach(k=>{if(fin(o[k])){delete o[k];ch=true;}});if(ch)JS(RES_KEY,o);
  const r=J('kcu_resume',null);if(r&&fin(r)){try{localStorage.removeItem('kcu_resume');}catch(e){}const b=$('resume-banner');if(b)b.style.display='none';}
}
window.kcResPruneDone=resPruneDone;
wrapFn('endSession',null,()=>{if(CURKEY)resDrop(CURKEY);resPruneDone(sess());});
wrapFn('doQuit',null,()=>{resSave();});

/* ═════════════ 5. Fenêtre « Réviser » (blocs) ═════════════ */
const DL={new:'Nouvelles',hard:'Difficiles',medium:'Moyennes',easy:'Faciles',acquired:'Acquises'};   /* v138 : « Acquises » (réussies 2 fois d'affilée) séparées des faciles */
const DT={new:'Jamais faites',hard:'Ratées la dernière fois',medium:'Réussies après une erreur',easy:'Réussies une fois',acquired:'Réussies 2 fois de suite'};
function diffCounts(){const o={acquired:0,easy:0,medium:0,hard:0,new:0};(window._blockQs||[]).forEach(q=>{const d=typeof getDiff==='function'?getDiff(q.id):'new';if(o[d]!=null)o[d]++;});return o;}
window._initBlocksModal=function(n){
  const tc=$('total-count');if(tc)tc.textContent=n;
  const C=diffCounts(),kinds=Object.keys(C).filter(k=>C[k]>0);
  const kp=window._k232keep&&window._k232keep.filter(k=>C[k]>0);   /* v232 : changer de thème ne remet plus tous les niveaux */
  const only=k=>!kp||!kp.length||kp.includes(k);
  document.querySelectorAll('#modal-blocks .diff-pill').forEach(p=>{const k=p.dataset.diff,c=C[k]||0;
    /* v140 : les niveaux sont toujours tous affichés (0 = grisé) → on comprend où sont passées les « Faciles » */
    p.classList.toggle('diff-pill-active',c>0&&only(k));p.style.opacity='';p.hidden=k==='new'&&!c;p.disabled=!c;p.title=DT[k];
    p.innerHTML=`<span>${DL[k]}</span><em>${c}</em><small>${DT[k]}</small>`;p.setAttribute('aria-pressed',c>0&&only(k));});
  let hp=$('k140-dh');const rw=$('mb2-diff-row');if(rw&&!hp){hp=document.createElement('p');hp.id='k140-dh';hp.className='k140-dh';hp.textContent='Touche un filtre pour l’enlever ou le remettre.';rw.after(hp);}
  if(hp)hp.hidden=C.new===n;
  const row=$('mb2-diff-row'),one=$('mb2-one');
  if(row)row.hidden=C.new===n;
  if(one){one.hidden=C.new!==n;
    if(kinds.length===1){const k=kinds[0];one.innerHTML=k==='new'?`<span>Elles sont toutes <b>nouvelles</b>. Les filtres (difficiles, faciles…) arriveront après tes premières réponses.</span>`:`<span class="ms">info</span><span>Toutes ces questions sont <b>${DL[k].toLowerCase()}</b> pour toi.</span>`;}}
  const pre=$('mb2-prog');
  if(pre){const tot=n||1;pre.innerHTML=Object.keys(C).map(k=>C[k]?`<i class="mb2-pg-${k}" style="width:${(C[k]/tot*100).toFixed(1)}%" title="${DL[k]} : ${C[k]}"></i>`:'').join('');}
  blocksResume();blocksStudyRow();
  window._updateDiffCount();
};
window._updateDiffCount=function(){
  if(!window._blockQs)return;newSw();
  const sel=typeof _getSelectedDiffs==='function'?_getSelectedDiffs():[];
  const count=window._blockQs.filter(q=>sel.includes(getDiff(q.id))).length;
  const el=$('blocks-diff-count');if(el)el.textContent=count!==window._blockQs.length?count+' choisie'+(count>1?'s':''):'';
  const go=$('mb2-go-n');if(go)go.textContent=count+' question'+(count>1?'s':'');
};
/* v232 : « Seulement les pas encore faites » : un seul geste, et la liste des thèmes ne montre plus que ceux où il en reste */
function newSw(){
  const row=$('mb2-diff-row');if(!row)return;let b=$('k232-new');
  if(!b){b=document.createElement('button');b.type='button';b.id='k232-new';b.className='k232-new';row.before(b);b.onclick=()=>{const on=b.getAttribute('aria-pressed')==='true';document.querySelectorAll('#modal-blocks .diff-pill').forEach(p=>{const v=!p.disabled&&(on||p.dataset.diff==='new');p.classList.toggle('diff-pill-active',v);p.setAttribute('aria-pressed',v);});window._updateDiffCount();lvl();};}
  const C=diffCounts(),n=C.new,all=window._blockQs.length,on=[...document.querySelectorAll('#modal-blocks .diff-pill.diff-pill-active')].map(p=>p.dataset.diff).join()==='new';
  b.hidden=!n||n===all&&!window._k232keep;b.setAttribute('aria-pressed',on);b.innerHTML=`<span class="ms">${on?'check_box':'check_box_outline_blank'}</span><span><b>Seulement les pas encore faites</b><small>${n} question${n>1?'s':''} que tu n’as jamais vue${n>1?'s':''}</small></span>`;
}
/* niveaux choisis (null = tous) → la liste des thèmes se met à jour (kc-choix-themes.js) */
function lvl(){const P=[...document.querySelectorAll('#modal-blocks .diff-pill')].filter(p=>!p.disabled&&!p.hidden),on=P.filter(p=>p.classList.contains('diff-pill-active')).map(p=>p.dataset.diff);window._k232keep=on.length===P.length?null:on;if(window.kcThemesLevels)window.kcThemesLevels(window._k232keep);}
window.toggleDiffPill=function(diff){
  const pill=$('diff-pill-'+diff);if(!pill||pill.disabled)return;
  const active=document.querySelectorAll('#modal-blocks .diff-pill.diff-pill-active');
  if(pill.classList.contains('diff-pill-active')&&active.length===1)return;
  pill.classList.toggle('diff-pill-active');pill.setAttribute('aria-pressed',pill.classList.contains('diff-pill-active'));window._updateDiffCount();lvl();
};
(function fb(){const f=window._getFilteredBlockQs;if(typeof f!=='function'){setTimeout(fb,300);return;}
  window._getFilteredBlockQs=function(){if(!window._blockQs)return[];const sel=_getSelectedDiffs();return window._blockQs.filter(q=>sel.includes(getDiff(q.id)));};})();
function blocksResume(){
  const box=$('mb2-resume');if(!box)return;
  const cid=window._blockMode==='course'?G('curC',null):null;
  const d=cid?resAll()['c:'+cid]:null;
  if(!d){box.hidden=true;return;}
  const left=d.qids.length-d.cur;box.hidden=false;
  /* v123 : carte sur deux lignes (texte puis boutons) + vrai choix « ne pas continuer » */
  const pc=Math.round(d.cur/Math.max(1,d.qids.length)*100),ok=d.correct||0;
  box.innerHTML=`<div class="kr3-top"><span class="mb2-r-ic"><span class="ms">play_circle</span></span><div class="kr3-tx"><b>QCM laissé en cours</b><small>Question ${d.cur+1} sur ${d.qids.length} · encore ${left} · ${ok} bonne${ok>1?'s':''}</small><i class="kr3-bar"><i style="width:${pc}%"></i></i></div></div>
    <div class="kr3-act"><button type="button" class="btn btn-p btn-sm kr3-go" onclick="kcResume('${esc(d.key)}')"><span class="ms">play_arrow</span>Reprendre</button><button type="button" class="btn btn-g btn-sm k89-fresh kr3-no" data-k="${esc(d.key)}"><span class="ms">close</span>Ne pas continuer</button></div>
    <p class="kr3-hint">« Ne pas continuer » oublie ce QCM en pause : tu choisis ensuite les questions que tu veux.</p>`;
  box.querySelector('.kr3-no').onclick=e=>{e.stopPropagation();if(typeof window.kcForgetResume==='function')window.kcForgetResume(d);box.hidden=true;
    try{const r=$('kc-course-resume');if(r)r.remove();}catch(_){}notify('QCM en pause oublié : choisis tes questions','ok');};
}
/* v201 : « Le cours à côté ? » : sans · les pages des thèmes révisés · tout le cours (kp_study_pref = 0/1, kp_study_all = 0/1) */
let CRSASK=false;   /* « avec le cours » choisi alors qu'aucun PDF n'est encore là */
async function blocksStudyRow(){
  const row=$('mb2-study');if(!row)return;
  const cid=window._blockMode==='course'?G('curC',null):null,mb=$('modal-blocks');if(mb&&!mb.classList.contains('open'))CRSASK=false;
  const ids=cid?[cid]:[...new Set((window._blockQs||[]).map(q=>q.courseId).filter(id=>id&&courseOf(id)))],my=blocksStudyRow.n=(blocksStudyRow.n||0)+1;
  const no=[];for(const c of ids)if(!await hasPdf(c))no.push(c);
  if(no.length&&!row._auto){row._auto=1;setTimeout(()=>{row._auto=0;},4000);const mis=no.slice();annFind(mis).then(async id=>{const P=id&&await projGet(id);if(!P||!P.course)return;await caLink(mis,P);blocksStudyRow();}).catch(e=>console.warn('[study] cours retrouvé',e));}   /* v232 : même annale déjà reliée ailleurs → son cours sert tout de suite */
  const has=no.length<ids.length,inf=has?await pdfInfo(ids.find(i=>!no.includes(i))):null,O1=pdfNames(),nf=has?new Set(ids.filter(i=>!no.includes(i)).map(i=>(O1[i]||{}).n||'')).size:0;if(my!==blocksStudyRow.n)return;
  const gr=$('k146-go-row');if(gr)gr.hidden=!has;row.hidden=!ids.length;
  const on=LS('kp_study_pref','0')==='1'&&(has||CRSASK),v=!on?'no':LS('kp_study_all','0')==='1'?'all':'tm',one=ids.length===1;
  /* v223 : un seul thème dans la matière → « ce thème » et « tout le cours » sont la même chose : un seul choix */
  const c1=one?courseOf(ids[0]):null,solo=!!c1&&(G('courses',[])||[]).filter(c=>c.folderId===c1.folderId).length<2;
  const O=solo?[['no','visibility_off','Sans'],[v==='all'?'all':'tm','menu_book','Avec']]:[['no','visibility_off','Sans'],['tm','bookmark',one?'Seulement ce thème':'Seulement ces thèmes'],['all','menu_book','Tout le cours']];
  /* v232 : la ligne du cours est toujours là : son nom et « Changer », ou « Ajouter mon cours » (pour tous les thèmes en une fois) */
  const t=v==='no'?'':!has?`${one?'Ce thème n’a':'Ces thèmes n’ont'} pas encore de cours.`:(solo?'Le PDF s’ouvre à côté des questions.':v==='all'?'Le PDF entier s’ouvre à côté des questions.':`Le PDF s’ouvre à côté, sur les pages ${one?'de ce thème':'des thèmes choisis'}.`);
  const nm=has&&nf<2&&inf?String(inf.n||'').replace(/\.pdf$/i,''):'';
  const pd=`<div class="k232-crs${has?'':' none'}"><span class="ms">${has?'picture_as_pdf':'note_add'}</span><span class="k232-cn">${nm?`<b translate="no" title="${esc(nm)}">${esc(nm)}</b>`:`<b>${has?nf+' PDF différents':'Pas encore de cours'}</b>`}<small>${!has?`Un seul PDF pour ${one?'ce thème':'les '+ids.length+' thèmes'}`:no.length?`${no.length} thème${no.length>1?'s':''} sans cours`:one?'Cours de ce thème':'Cours de ces thèmes'}</small></span><button type="button" class="btn btn-sm ${has&&!no.length?'btn-g':'btn-p'}" data-crs="add">${has?no.length?'Compléter':'Changer':'Ajouter mon cours'}</button></div>`;
  row.innerHTML=`<div class="mb3-sec">Le cours à côté ?</div><div class="k145-wh">${O.map(x=>`<button type="button" class="k143-k${x[0]===v?' on':''}" data-crs="${x[0]}" aria-pressed="${x[0]===v}"><span class="ms">${x[1]}</span>${x[2]}</button>`).join('')}</div>${t?`<p class="k145-p">${t}</p>`:''}${v==='no'&&has?'':pd}`;
  row.dataset.on=on?'1':'';row._ids=ids;row._no=no;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mb2-study [data-crs]');if(!b)return;e.preventDefault();const k=b.dataset.crs,row=$('mb2-study');
  if(k==='add'){crsAdd(b,row._no&&row._no.length?row._no:row._ids||[]);return;}
  CRSASK=k!=='no';SS('kp_study_pref',k==='no'?'0':'1');if(k!=='no'){SS('kp_study_all',k==='all'?'1':'0');SS('kp_study_one','0');}blocksStudyRow();});
/* un seul PDF pour tous les thèmes qui n'en ont pas (fichier, ou cours déjà ouvert dans Cours ↔ Annales) : lu une fois, chaque thème y retrouve ses pages */
async function crsAdd(btn,ids){
  if(!ids.length)return;const L=await caProjects().catch(()=>[]);
  const save=async(name,buf,o)=>{
    if(buf.byteLength*ids.length>6e8){notify('PDF trop lourd pour autant de thèmes : ajoute-le thème par thème','err');return;}
    if(!o.segs&&ids.length>1)try{notify('Lecture du PDF…','ok');await KNeed('pdf');const C=await E().readCourse(buf.slice(0),()=>{});E().addContext(C.segs,C.pages);o={segs:C.segs,pages:C.pages};}catch(e){notify('PDF illisible : '+(e&&e.message||e),'err');return;}
    for(const c of ids)await savePdf(c,name,buf.slice(0),Object.assign({quiet:ids.length>1},o));
    if(ids.length>1)notify(`PDF « ${name} » ajouté à ${ids.length} thèmes`,'ok');SS('kp_study_pref','1');blocksStudyRow();};
  const file=()=>{const i=document.createElement('input');i.type='file';i.accept=window.kcDoc?kcDoc.accept:'application/pdf,.pdf';i.onchange=async()=>{let f=i.files&&i.files[0];if(!f)return;if(window.kcDoc)f=(await kcDoc.pdf([f]))[0];if(!f)return;if(f.size>150e6){notify('PDF trop lourd (150 Mo max)','err');return;}save(f.name,await f.arrayBuffer(),{});};i.click();};
  if(!L.length||typeof window.kcAhMenu!=='function'){file();return;}
  const R=caRank(L,ids);
  window.kcAhMenu(btn,[['upload_file','Choisir un document',file],'-'].concat(R.slice(0,10).map(p=>['link',(p.name||p.courseName||'Cours relié').replace(/\.pdf$/i,''),async()=>{if(!(await caUse(p,ids)))return save(p.courseName||(p.name||'Cours')+'.pdf',p.course,{});SS('kp_study_pref','1');blocksStudyRow();}])));
}
/* v232 : les cours reliés, le plus probable d'abord (mêmes questions, puis mots du nom en commun, puis le plus récent) */
function caRank(L,ids){
  const S=new Set(ids),T=new Set((G('questions',[])||[]).filter(q=>S.has(q.courseId)).map(q=>tkey(q.question))),wd=t=>new Set(String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]{5,}/g)||[]);
  const F=(G('folders',[])||[]),N=new Set();ids.forEach(i=>{const c=courseOf(i);if(!c)return;wd(c.name).forEach(x=>N.add(x));wd((F.find(f=>f.id===c.folderId)||{}).name).forEach(x=>N.add(x));});['annales','annale','cours','surligne','modifie'].forEach(x=>N.delete(x));
  const sc=p=>{const q=(p.qs||[]).filter(x=>T.has(tkey(x.text))).length;return q*10+[...wd((p.name||'')+' '+(p.courseName||'')+' '+(p.annaleName||''))].filter(x=>N.has(x)).length*3;};
  return L.map(p=>({p,s:sc(p)})).sort((a,b)=>b.s-a.s||(b.p.updated||b.p.created||0)-(a.p.updated||a.p.created||0)).map(x=>Object.assign(x.p,{_near:x.s>0}));
}
async function caUse(p,ids){if(p.solo||!ids.length||!ids.every(i=>isAnn(courseOf(i))))return false;await caLink(ids,p);notify(`« ${(p.name||p.courseName||'Cours')} » sert maintenant pour ${ids.length>1?ids.length+' thèmes':'ce thème'}`,'ok');return true;}
function wantStudy(){const r=$('mb2-study');ST.want=!!(r&&!r.hidden&&r.dataset.on);if(r&&!r.hidden&&!r.dataset.on)(r._ids||[]).forEach(c=>openMark(c,false));}   /* « Sans le cours » : le panneau resté ouvert la dernière fois ne revient pas */
/* v217 : même choix dans « Révision intelligente » (kcSmart, kc-page-qcm.js) */
window.kcCourseSide={get:()=>LS('kp_study_pref','0')!=='1'?'no':LS('kp_study_all','0')==='1'?'all':'tm',
  set(k){SS('kp_study_pref',k==='no'?'0':'1');if(k!=='no'){SS('kp_study_all',k==='all'?'1':'0');SS('kp_study_one','0');}},has:hasPdf,
  want(ids){ST.want=this.get()!=='no';if(!ST.want)(ids||[]).forEach(c=>openMark(c,false));}};
wrapFn('launchAllQuestions',null,wantStudy);
wrapFn('launchWithBlocks',null,wantStudy);
window.kcStartCourseStudy=function(){SS('kp_study_pref','1');if(typeof startCourse==='function')startCourse();};

/* ═════════════ 6. Page d'un cours (TEMA) ═════════════ */
const QF={f:'all',s:'',open:null,pick:false,sel:new Set(),last:-1,cid:null,vis:[]};   /* v125 : pick = sélectionner plusieurs questions */
function courseExtras(){
  const cid=G('curC',null);if(!cid)return;
  const act=document.querySelector('#screen-course .kf-actions');
  if(act){
    let r=$('kc-course-resume');const d=resAll()['c:'+cid];
    if(d){if(!r){r=document.createElement('button');r.id='kc-course-resume';r.className='btn btn-p kc-resume-btn';act.insertBefore(r,act.firstChild);}
      r.innerHTML=`<span class="ms">play_circle</span>Reprendre <small>${d.cur+1}/${d.qids.length}</small>`;r.onclick=()=>window.kcResume(d.key);}
    else if(r)r.remove();
    const go=act.querySelector('.kc-main-go');if(go)go.classList.toggle('btn-g',!!d),go.classList.toggle('btn-p',!d);
    if(!$('kc-course-study')){const b=document.createElement('button');b.id='kc-course-study';b.className='btn btn-g';b.innerHTML='<span class="ms">menu_book</span>Avec le cours à côté';b.onclick=()=>window.kcStartCourseStudy();act.appendChild(b);}
  }
  const t=$('kc-tile-pdf');if(t)pdfInfo(cid).then(inf=>{const sm=t.querySelector('small');sm.textContent=inf?inf.n:'Ajouter le PDF';sm.title=inf?inf.n+' · ouvert à côté du quiz':'';t.classList.toggle('has',!!inf);});
  renderQList();
}
function renderQList(){
  const el=$('course-ql');const cid=G('curC',null);if(!el||!cid)return;
  const all=(G('questions',[])||[]).filter(q=>q.courseId===cid);
  if(!all.length)return;   /* l'état vide de content.js reste */
  if(QF.cid!==cid){QF.pick=false;QF.sel.clear();QF.last=-1;QF.cid=cid;}
  {const ids=new Set(all.map(q=>q.id));[...QF.sel].forEach(id=>{if(!ids.has(id))QF.sel.delete(id);});}
  const gd=q=>typeof getDiff==='function'?getDiff(q.id):'new';
  const boy=q=>typeof isBoycotted==='function'&&isBoycotted(q.id),fav=q=>typeof isFavorite==='function'&&isFavorite(q.id);
  const C={all:all.length,new:0,hard:0,medium:0,easy:0,acquired:0,fav:0,boy:0};
  all.forEach(q=>{C[gd(q)]++;if(fav(q))C.fav++;if(boy(q))C.boy++;});
  const F=[['all','Toutes'],['new','Nouvelles'],['hard','Difficiles'],['medium','Moyennes'],['easy','Faciles'],['acquired','Acquises'],['fav','Favoris'],['boy','Boycottées']];
  if(!C[QF.f])QF.f='all';
  const s=fold(QF.s);
  const list=all.map((q,i)=>({q,i})).filter(({q})=>(QF.f==='all'||(QF.f==='fav'?fav(q):QF.f==='boy'?boy(q):gd(q)===QF.f))&&(!s||fold(q.question+' '+q.answers.join(' ')+' '+(q.expl||'')).includes(s)));
  const L='ABCDEFGH';
  const DC={new:['Nouvelle','n'],easy:['Facile','e'],medium:['Moyenne','m'],hard:['Difficile','h']};
  QF.vis=list.map(x=>x.q.id);
  const PK=QF.pick,nS=QF.sel.size,allV=QF.vis.length&&QF.vis.every(id=>QF.sel.has(id));
  el.innerHTML=`<div class="kql${PK?' k125-pick':''}">
    <div class="kql-top"><h2 class="kql-h">Questions <em>${all.length}</em></h2>
      <button type="button" class="btn btn-sm btn-g k125-tgl${PK?' on':''}" data-qp="mode" title="${PK?'':'Choisir plusieurs questions pour les supprimer'}"><span class="ms">${PK?'close':'checklist'}</span>${PK?'Terminer':'Sélectionner'}</button>
      <label class="kql-s"><span class="ms">search</span><input type="search" id="kql-q" placeholder="Rechercher une question…" value="${esc(QF.s)}"></label></div>
    <div class="kql-f">${F.filter(([k])=>k==='all'||C[k]).map(([k,n])=>`<button type="button" class="${QF.f===k?'on':''}${k!=='all'?' k-'+k:''}" data-qf="${k}">${n}<em>${C[k]}</em></button>`).join('')}</div>
    <div class="kql-list">${list.length?list.map(({q,i})=>{const d=DC[gd(q)]||DC.new,o=!PK&&QF.open===q.id,b=boy(q),sl=PK&&QF.sel.has(q.id);
      return `<div class="kql-it${o?' open':''}${b?' boy':''}${sl?' k125-sel':''}" data-qid="${esc(q.id)}">
        <div class="kql-row" data-qa="${PK?'pick':'toggle'}">
          ${PK?`<input type="checkbox" class="k125-cb" tabindex="-1" aria-label="Question ${i+1}"${sl?' checked':''}>`:''}<span class="kql-n">${i+1}</span>
          <div class="kql-tx"><div class="kql-q">${esc(q.question)}</div>
            <div class="kql-meta"><span class="kql-ok"><span class="ms">check</span>${esc(q.answers[q.correct]||'')}</span><span class="kql-d d-${d[1]}"><i></i>${d[0]}</span>${q.expl?'<span class="kql-ex" title="Avec explication"><span class="ms">lightbulb</span></span>':''}${b?'<span class="kql-boy"><span class="ms">block</span>Boycottée</span>':''}</div></div>
          <div class="kql-act">
            <button type="button" class="${fav(q)?'on':''}" data-qa="fav" title="${fav(q)?'Retirer des favoris':'Ajouter aux favoris'}"><span class="ms${fav(q)?' f':''}">star</span></button>
            ${b?`<button type="button" data-qa="unboy" title="Remettre la question"><span class="ms">restore</span></button>`:''}
            <button type="button" data-qa="edit" title="Modifier"><span class="ms">edit</span></button>
            <button type="button" class="del" data-qa="del" title="Supprimer"><span class="ms">delete</span></button>
            <span class="kql-chev ms">expand_more</span>
          </div>
        </div>
        ${o?`<div class="kql-body"><ol class="kql-ans">${q.answers.map((a,k)=>`<li class="${k===q.correct&&!bad(q)?'ok':''}"><b>${L[k]}</b><span>${esc(a)}</span>${k===q.correct?'<span class="ms">check_circle</span>':''}</li>`).join('')}</ol>${q.expl?`<div class="kql-expl"><span class="ms">lightbulb</span><div>${esc(q.expl)}</div></div>`:''}</div>`:''}
      </div>`;}).join(''):`<div class="kql-empty"><span class="ms">search_off</span>Aucune question ne correspond.</div>`}</div>
    ${PK?`<div class="k125-bar"><b>${nS?nS+' question'+(nS>1?'s sélectionnées':' sélectionnée'):'Touche les questions à supprimer'}</b><small>Maj + clic : plusieurs d’affilée</small>
      <button type="button" class="btn btn-sm btn-g" data-qp="all">${allV?'Aucune':'Toutes'}</button>
      <button type="button" class="btn btn-sm k125-bad" data-qp="del"${nS?'':' disabled'}><span class="ms">delete</span>Supprimer</button>
      <button type="button" class="btn btn-sm btn-g" data-qp="mode">Terminer</button></div>`:''}
  </div>`;
}
document.addEventListener('click',e=>{
  const f=e.target.closest('#course-ql [data-qf]');if(f){QF.f=f.dataset.qf;renderQList();return;}
  const p=e.target.closest('#course-ql [data-qp]');if(p){e.stopPropagation();qPick(p.dataset.qp);return;}
  const a=e.target.closest('#course-ql [data-qa]');if(!a)return;
  const it=a.closest('.kql-it'),id=it&&it.dataset.qid,k=a.dataset.qa;if(!id)return;
  if(k==='pick'){const i=QF.vis.indexOf(id);
    if(e.shiftKey&&QF.last>=0&&i>=0){const a=Math.min(i,QF.last),z=Math.max(i,QF.last),add=!QF.sel.has(id);for(let j=a;j<=z;j++)add?QF.sel.add(QF.vis[j]):QF.sel.delete(QF.vis[j]);}
    else QF.sel.has(id)?QF.sel.delete(id):QF.sel.add(id);
    QF.last=i;renderQList();return;}
  if(k==='toggle'){if(e.target.closest('.kql-act button'))return;QF.open=QF.open===id?null:id;renderQList();return;}
  e.stopPropagation();
  if(k==='fav'){if(typeof toggleFavorite==='function')toggleFavorite(id);renderQList();}
  else if(k==='edit'){if(typeof openEQ==='function')openEQ(id);}
  else if(k==='del'){if(typeof delQ==='function')delQ(id);}
  else if(k==='unboy'){if(typeof unboycottQuestion==='function')unboycottQuestion(id);renderQList();}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='kql-q'){QF.s=e.target.value;const pos=e.target.selectionStart;renderQList();const i=$('kql-q');if(i){i.focus();try{i.setSelectionRange(pos,pos);}catch(_){}}}});
/* v125 : sélectionner plusieurs questions → les supprimer d'un coup */
async function qPick(a){
  if(a==='mode'){QF.pick=!QF.pick;QF.sel.clear();QF.last=-1;QF.open=null;renderQList();}
  else if(a==='all'){const allV=QF.vis.every(id=>QF.sel.has(id));QF.vis.forEach(id=>allV?QF.sel.delete(id):QF.sel.add(id));renderQList();}
  else if(a==='del'){const n=QF.sel.size;if(!n)return;
    const ok=typeof kcConfirm==='function'?await kcConfirm(`Supprimer ${n} question${n>1?'s':''} de ce thème ?\nJuste après, le bouton « Annuler » permet encore de les remettre.`,{danger:true,ok:'Supprimer'}):true;if(!ok)return;
    const S=new Set(QF.sel);try{questions=questions.filter(q=>!S.has(q.id));}catch(e){return;}
    QF.sel.clear();QF.pick=false;QF.last=-1;if(typeof saveAll==='function')saveAll();if(typeof renderCourse==='function')renderCourse();else renderQList();
    if(typeof showNotif==='function')showNotif(`${n} question${n>1?'s supprimées':' supprimée'}`,'ok');}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&QF.pick&&document.body.dataset.screen==='course'&&!document.querySelector('.kc-dlg-bg')){e.preventDefault();QF.pick=false;QF.sel.clear();renderQList();}},true);
wrapFn('renderCourse',()=>courseExtras());
/* rafraîchir la liste quand une question est modifiée / supprimée */
wrapFn('saveEQ',()=>{if(document.body.dataset.screen==='course')setTimeout(renderQList,30);});

/* ═════════════ 7. Importer un QCM : plus clair ═════════════ */
const IMP_DEF={n:'25',lang:'auto',kind:'mix',expl:'1'};
function impCfg(){return Object.assign({},IMP_DEF,J('kp_imp_cfg',{}));}
function impPrompt(){
  const c=impCfg(),custom=LS('kp_imp_prompt','');
  if(custom)return custom;
  const lang=c.lang==='auto'?'dans la même langue que le document':'en '+({fr:'français',es:'espagnol',en:'anglais'}[c.lang]||'français');
  const kind=c.kind==='cas'?'Environ la moitié des questions sont des cas cliniques / mises en situation courtes.':c.kind==='def'?'Questions directes de connaissance (définitions, valeurs, structures, mécanismes).':'Environ 20 % de mini cas pratiques, le reste en questions directes.';
  return `Tu es un professeur expert. À partir du document joint (ou du texte collé à la fin), écris ${c.n==='max'?'autant de questions qu’il faut pour couvrir tout le cours (au moins 25)':c.n+' questions'} de QCM ${lang}.

Règles :
- Une seule bonne réponse par question, 4 propositions A, B, C, D de longueur proche.
- Mauvaises réponses plausibles (confusions classiques), jamais « toutes les réponses » ni « aucune ».
- Seulement les notions importantes du cours ; place la bonne réponse au hasard (pas toujours B).
- ${kind}
${c.expl==='1'?'- Après chaque question, une explication courte qui justifie la bonne réponse, avec la page du cours entre parenthèses.\n':''}
Écris le résultat en texte brut dans un bloc de code, exactement sous cette forme :

1. Texte de la question ?
A. Proposition
B. Proposition
C. Proposition
D. Proposition
Réponse correcte : B
${c.expl==='1'?'Feedback : Explication (p. 12)\n':''}
(une ligne vide entre deux questions)

[COLLE TON COURS ICI OU JOINS LE PDF]`;
}
function impRenderPrompt(){
  const c=impCfg(),box=$('imp2-prompt');if(!box)return;
  const custom=!!LS('kp_imp_prompt',''),P=studioPrompts(),src=LS('kp_imp_psrc','');
  const seg=(k,opts)=>`<div class="imp3-seg" data-k="${k}">${opts.map(([v,n])=>`<button type="button" class="${String(c[k])===v?'on':''}" data-v="${v}">${n}</button>`).join('')}</div>`;
  /* v98 : deux étapes, et on ne voit que ce qui sert (les réglages disparaissent avec ta propre consigne) */
  box.innerHTML=`<div class="imp3-st"><i>1</i><div><b>Choisis la consigne</b>
      <div class="k217-pg site" role="group" aria-label="Proposées par le site"><div class="k217-pt"><span class="ms">location_city</span>Proposées par le site</div>
        <div class="imp3-chips"><button type="button" data-imp="pick" data-id="" class="${!custom?'on':''}" title="Marche avec tous les cours">Conseillée</button>
        ${impSite().concat(P.filter(impGen)).map(p=>`<button type="button" data-imp="pick" data-id="${p.id}" class="${custom&&src===p.id?'on':''}" title="${esc(p.d||'Un examen complet, avec des mini cas pratiques')}">${impGen(p)?'Examen complet':p.name}</button>`).join('')}</div></div>
      <div class="k217-pg mine" role="group" aria-label="Mes consignes"><div class="k217-pt"><span class="ms">edit</span>Mes consignes</div>
        <div class="imp3-chips">${P.filter(p=>!impGen(p)).slice(0,14).map(p=>`<button type="button" data-imp="pick" data-id="${esc(p.id)}" class="${custom&&src===p.id?'on':''}" title="${esc(String(p.content).slice(0,180))}" translate="no">${esc(String(p.name||'Sans titre').slice(0,40))}</button>`).join('')}
        <button type="button" data-imp="mine" class="k217-new${custom&&!src?' on':''}"><span class="ms">add</span>Écrire la mienne</button></div></div>
      ${custom?'':`<div class="imp3-opts">
        <div><span>Questions</span>${seg('n',[['15','15'],['25','25'],['40','40'],['max','Tout le cours']])}</div>
        <div><span>Langue</span>${seg('lang',[['auto','Comme le cours'],['fr','Français'],['es','Español'],['en','English']])}</div>
        <div><span>Type</span>${seg('kind',[['mix','Mélange'],['def','Connaissances'],['cas','Cas cliniques']])}</div>
        <div><span>Explications</span>${seg('expl',[['1','Oui'],['0','Non']])}</div>
      </div>`}
      <details class="imp3-det imp2-det"${custom&&!src?' open':''}><summary>Voir ou modifier le texte<span class="ms">expand_more</span></summary>
        <textarea id="imp2-ptxt" class="fi" spellcheck="false" placeholder="Écris ici ta propre consigne pour l’IA…">${esc(impPrompt().trim()?impPrompt():'')}</textarea>
        ${custom?`<div class="imp3-det-f"><label class="kc-ck"><input type="checkbox" id="imp2-fmt"${LS('kp_imp_fmt','1')!=='0'?' checked':''}><span>Ajouter le format que City Work sait lire</span></label><button type="button" data-imp="save"><span class="ms">bookmark_add</span>Garder dans mon Studio</button></div>`:''}</details>
    </div></div>
    <div class="imp3-st"><i>2</i><div><b>Donne-la à ton IA, avec ton cours</b>
      <div class="imp3-ai"><button type="button" class="btn btn-p" data-imp="copy"><span class="ms">content_copy</span>Copier la consigne</button>
        <a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a></div>
    </div></div>
    <div class="imp3-st"><i>3</i><div><b>Copie sa réponse, puis reviens ici</b><small>Le bouton « Coller la réponse » t’attend en bas.</small></div></div>`;
}
/* v87 (26 nov. 2026) : choisir sa propre consigne, ou une consigne du Studio (prompts de content.js) */
const IMP_FMT=`

Écris le résultat en texte brut dans un bloc de code, exactement sous cette forme (une ligne vide entre deux questions) :
1. Texte de la question ?
A. Proposition
B. Proposition
C. Proposition
D. Proposition
Réponse correcte : B
Feedback : Explication courte`;
/* v217 : consignes toutes prêtes du Studio (kc-studio.js, table T), rangées à part de celles de l'étudiant */
function impSite(){return !window.kcStudioText?[]:[['more','qcm',{hl:'more'},'Surtout le surligné','Insiste sur ce que tu as surligné dans ton cours'],['sim','sim',{},'Comme mon annale','De nouvelles questions dans le style de ton annale : joins aussi l’annale'],['trap','trap',{},'Sur mes erreurs','L’IA te réinterroge autrement sur les questions que tu as ratées']].map(x=>({id:'site:'+x[0],name:x[3],d:x[4],get content(){return window.kcStudioText(x[1],x[2]);}}));}
/* « Générateur de QCM » est posé par le site dans chaque Studio neuf (data.js) : tant qu'il n'a pas été changé, ce n'est pas une consigne à soi */
const impGen=p=>typeof KC_GEN==='string'&&String(p.content||'').trim()===KC_GEN.trim();
const impAll=()=>impSite().concat(studioPrompts());
function studioPrompts(){const P=G('prompts',[])||[];return P.filter(p=>p&&String(p.content||'').trim());}
function impSrcName(){const id=LS('kp_imp_psrc','');if(!id)return '';const p=impAll().find(x=>x.id===id);return p?String(p.name||'').trim():'';}
document.addEventListener('click',e=>{
  const pk=e.target.closest('#imp2-prompt [data-imp="pick"],#imp2-prompt [data-imp="mine"],#imp2-prompt [data-imp="save"]');
  if(pk){const a=pk.dataset.imp;
    if(a==='pick'){const id=pk.dataset.id;
      if(!id){try{localStorage.removeItem('kp_imp_prompt');localStorage.removeItem('kp_imp_psrc');}catch(_){}impRenderPrompt();return;}
      const p=impAll().find(x=>x.id===id);if(!p)return;SS('kp_imp_prompt',String(p.content));SS('kp_imp_psrc',id);impRenderPrompt();notify('Consigne « '+(p.name||'')+' » choisie','ok');return;}
    if(a==='mine'){SS('kp_imp_prompt',' ');try{localStorage.removeItem('kp_imp_psrc');}catch(_){}impRenderPrompt();const ta=$('imp2-ptxt');if(ta){ta.value='';ta.focus();}return;}
    if(a==='save'){const t=(($('imp2-ptxt')||{}).value||'').trim();if(!t){notify('Écris d’abord ta consigne','err');return;}
      (async()=>{const src=LS('kp_imp_psrc','');const P=G('prompts',null);if(!Array.isArray(P))return;
        const ex=src&&P.find(x=>x.id===src);   /* une consigne du site modifiée devient une consigne à soi */
        if(ex){ex.content=t;}else{let name=typeof kcPrompt==='function'?await kcPrompt('Nom de cette consigne',{value:'Ma consigne QCM',ok:'Garder'}):'Ma consigne QCM';if(name==null)return;name=String(name).trim()||'Ma consigne QCM';
          const id=typeof uid==='function'?uid():'p'+Date.now().toString(36);P.unshift({id,name,content:t});SS('kp_imp_psrc',id);}
        if(typeof saveAll==='function')saveAll();notify(ex?'Consigne mise à jour dans ton Studio':'Consigne gardée dans ton Studio','ok');impRenderPrompt();})();
      return;}
  }
  const sb=e.target.closest('#imp2-prompt .imp3-seg button');
  if(sb){const k=sb.parentNode.dataset.k,c=impCfg();c[k]=sb.dataset.v;JS('kp_imp_cfg',c);impRenderPrompt();return;}
  const b=e.target.closest('[data-imp]');if(!b)return;const a=b.dataset.imp;
  if(a==='copy'){let t=(($('imp2-ptxt')||{}).value||'').trim()||impPrompt();
    if(LS('kp_imp_prompt','').trim()&&LS('kp_imp_fmt','1')!=='0'&&!/R[ée]ponse correcte\s*:/i.test(t))t+=IMP_FMT;
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>notify('Consigne copiée : colle-la dans l’IA avec ton cours','ok')).catch(()=>{const ta=$('imp2-ptxt');if(ta){ta.closest('details').open=true;ta.select();document.execCommand('copy');notify('Consigne copiée','ok');}});}
  else if(a==='paste'){const ta=$('import-txt');(async()=>{let t='';try{t=await navigator.clipboard.readText();}catch(_){}if(t.trim()){ta.value=t;window.previewParse();impCol();}else{ta.focus();notify('Appuie sur Ctrl / ⌘ + V pour coller','ok');}})();}
  else if(a==='reset'){try{localStorage.removeItem('kp_imp_prompt');localStorage.removeItem('kp_imp_psrc');}catch(_){}impRenderPrompt();}
  else if(a==='edit'){const m=document.querySelector('.imp3');m.classList.remove('col');const ta=$('import-txt');ta.focus();ta.scrollTop=0;}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='imp2-ptxt'){const v=e.target.value;if(v.trim()&&v!==impPromptDefault())SS('kp_imp_prompt',v);}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='imp2-fmt')SS('kp_imp_fmt',e.target.checked?'1':'0');});
document.addEventListener('toggle',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('imp2-det'))SS('kp_imp_open',e.target.open?'1':'0');},true);
function impPromptDefault(){const c=LS('kp_imp_prompt','');try{localStorage.removeItem('kp_imp_prompt');}catch(_){}const d=impPrompt();if(c)SS('kp_imp_prompt',c);return d;}
window.genQCMImportPrompt=function(){window.impSwitchTab('ai');};
const IMPT={tab:'text',n:{text:0,ia:0}};
const nqs=n=>n+' question'+(n>1?'s':'');
function impFoot(){
  const b=$('imp2-go');if(!b)return;const t=IMPT.tab,n=IMPT.n[t]||0,s=$('imp2-st');
  if(s){const tx=t==='text'&&(($('import-txt')||{}).value||'').trim();s.textContent=t==='ai'?'Quand l’IA a répondu, copie sa réponse':n?(n>1?n+' questions prêtes':'1 question prête'):t==='text'?(tx?'Aucune question reconnue':'Aucune question collée'):'Aucun PDF choisi';s.classList.toggle('ok',n>0&&t!=='ai');}
  if(t==='ai'){b.disabled=false;b.innerHTML='<span class="ms">content_paste</span>Coller la réponse';return;}
  b.disabled=!n;b.textContent=n?'Importer '+nqs(n):'Importer';
}
window.impGo=async function(){
  if(IMPT.tab==='ai'){window.impSwitchTab('text');const ta=$('import-txt');let t='';try{t=await navigator.clipboard.readText();}catch(e){}
    if(t&&typeof parseQCM==='function'&&parseQCM(t).length){ta.value=t;window.previewParse();impCol();}else{ta.focus();notify('Colle la réponse de l’IA ici (Ctrl / ⌘ + V)','ok');}return;}
  if(typeof doImport==='function')doImport(IMPT.tab==='ia'?window._pdfImpQs():null);
};
function impCol(){const m=document.querySelector('.imp3');if(m)m.classList.toggle('col',IMPT.n.text>0);}
window.impSwitchTab=function(tab){
  IMPT.tab=tab;const m=document.querySelector('.imp3');if(m)m.dataset.tab=tab;
  ['text','ia','ai'].forEach(t=>{const b=$('imp-tab-'+t),p=$('imp-panel-'+t),on=t===tab;if(b){b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.removeAttribute('style');}if(p)p.style.display=on?'block':'none';});
  if(tab==='ai')impRenderPrompt();const bd=document.querySelector('.imp3-b');if(bd)bd.scrollTop=0;impFoot();
};
/* v98 : liste courte — la question et sa bonne réponse ; un clic montre tout */
function impList(p){
  const L='ABCDEFGH',bad=q=>q.noKey||q.correct==null||q.correct<0||!q.answers[q.correct],nb=p.filter(bad).length,ex=p.filter(q=>q.expl).length;
  return `<div class="imp3-sum"><b>${nqs(p.length)}</b><span>${ex===p.length?'toutes avec explication':ex?ex+' avec explication':'sans explication'}</span>${nb?`<span class="bad"><span class="ms">error</span>${nb} sans bonne réponse</span>`:''}</div>
    <div class="imp3-list">${p.slice(0,200).map((q,i)=>`<details class="${bad(q)?'bad':''}"><summary><em>${i+1}</em><span><b>${esc(q.question)}</b><small>${bad(q)?'Bonne réponse non trouvée : à choisir après l’import (A par défaut)':`<span class="ms">check</span>${esc(q.answers[q.correct])}`}</small></span><span class="ms">expand_more</span></summary>
      <ol>${q.answers.map((a,k)=>`<li class="${k===q.correct&&!bad(q)?'ok':''}"><b>${L[k]||''}</b>${esc(a)}</li>`).join('')}</ol>${q.expl?`<p>${esc(q.expl)}</p>`:''}</details>`).join('')}${p.length>200?`<div class="imp3-more">… et ${p.length-200} autres</div>`:''}</div>`;
}
/* v227 : à quoi doit ressembler le texte : un exemple dessiné, chaque repère expliqué à côté */
const IMP_EX=`<div class="k227-ex"><h3>Le site reconnaît tes questions si elles sont écrites comme ça</h3><dl>
  <div><dt><i>1.</i> Où se trouvent les chimiorécepteurs périphériques ?</dt><dd>Un numéro devant la question</dd></div>
  <div><dt><i>A.</i> Dans le bulbe rachidien<br><i>B.</i> Dans les corps aortiques et carotidiens</dt><dd>Une lettre devant chaque réponse</dd></div>
  <div><dt><i>Réponse correcte :</i> B</dt><dd>La bonne réponse, juste après</dd></div>
  <div><dt><i>Feedback :</i> ils mesurent l’oxygène du sang</dt><dd>L’explication, si tu en as une</dd></div></dl></div>`;
window.previewParse=function(){
  const ta=$('import-txt'),out=$('iprev');if(!ta||!out)return;
  const text=ta.value,m=document.querySelector('.imp3'),er=$('ierr');if(er)er.style.display='none';
  const p=text.trim()&&typeof parseQCM==='function'?parseQCM(text):[];IMPT.n.text=p.length;
  if(m&&!p.length)m.classList.remove('col');
  out.innerHTML=p.length?impList(p):text.trim().length>30?`<div class="imp3-warn"><b>Aucune question reconnue</b><span>Il faut un numéro devant chaque question (« 1. »), une lettre devant chaque proposition (« A. ») et « Réponse correcte : B ».</span></div>`
    :text.trim()?'':IMP_EX;
  impFoot();
};
window.impPdfPreview=function(){
  const out=$('iprev-pdf');if(!out||!window._pdfImpQs)return;const p=window._pdfImpQs()||[];IMPT.n.ia=p.length;out.innerHTML=p.length?impList(p):'';impFoot();
};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='pdf-correction-grid')window.impPdfPreview();});
/* on vient de coller : le texte se replie, on voit directement les questions */
document.addEventListener('paste',e=>{if(e.target&&e.target.id==='import-txt')setTimeout(()=>{window.previewParse();impCol();},0);});
wrapFn('openImport',()=>{
  const sh=$('import-shuffle-toggle');if(sh)sh.checked=false;
  if(typeof window.pdfReset==='function')try{window.pdfReset();}catch(e){}
  const m=document.querySelector('.imp3');if(m)m.classList.remove('col');
  window.impSwitchTab('text');window.previewParse();
  const c=courseOf(G('curC',null)),t=$('imp2-dest');if(t)t.textContent=c?c.name:'ce cours';
  setTimeout(()=>{const ta=$('import-txt');if(ta&&innerWidth>700)ta.focus();},80);
});
})();
