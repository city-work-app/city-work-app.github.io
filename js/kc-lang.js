/* =========================================================
   kc-lang.js — langue du site (v100, 2 déc. 2026)
   Demande : « mettre le site dans une langue différente dans les paramètres et surtout à la première visite ».
   Le site est écrit en français ; ce fichier traduit les textes de l'INTERFACE à l'affichage (textes, infobulles, champs).
   - kp_lang = 'fr' (par défaut, rien n'est fait) | 'es' | 'en' | …
   - dictionnaires tout prêts : files/lang/<code>.json ({phrase française: traduction}, créés par outils/langues — voir docs/langues.md) ;
     le reste est traduit par Google Traduction au premier affichage puis gardé (IndexedDB « kc_lang »).
   - jamais traduit ni envoyé : tes cours, questions, réponses, flashcards, fiches, notes, PDF, messages, noms.
   API : window.kcLang {get(), set(code) → Promise, list, chipsHTML(), t(texte)}
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const LIST=[['fr','Français','🇫🇷'],['es','Español','🇪🇸'],['en','English','🇬🇧'],['ca','Català','🏴'],['pt','Português','🇵🇹'],['it','Italiano','🇮🇹'],['de','Deutsch','🇩🇪'],['nl','Nederlands','🇳🇱'],['ro','Română','🇷🇴'],['pl','Polski','🇵🇱'],['ar','العربية','🇲🇦'],['tr','Türkçe','🇹🇷'],['uk','Українська','🇺🇦'],['ru','Русский','🇷🇺'],['sv','Svenska','🇸🇪'],['zh-CN','中文','🇨🇳']];
const FIX={es:[[/\banales\b/gi,'exámenes anteriores']],en:[[/\bannals?\b/gi,'past exams']],pt:[[/\banais\b/gi,'exames anteriores']],it:[[/\bannali\b/gi,'esami passati']],de:[[/\bAnnalen\b/g,'Altklausuren']],ca:[[/\banals\b/gi,'exàmens anteriors']],nl:[[/\bannalen\b/gi,'oude examens']],ro:[[/\banale(?:le)?\b/gi,'examene anterioare']],pl:[[/\b(?:annały|roczniki)\b/gi,'dawne egzaminy']],sv:[[/\bannaler\b/gi,'gamla tentor']]};
let LANG=LIST.some(l=>l[0]===LS('kp_lang',''))?LS('kp_lang',''):'fr',ON=false;
let DIC=null,KEYS=null,LEARN={};

/* ── ce qu'on ne touche jamais ── */
const NO='.ms,title,.topbar .logo,script,style,noscript,template,textarea,code,pre,kbd,iframe,[contenteditable=""],[contenteditable="true"],[translate="no"],.notranslate,.ca-page,.kst-pg,#qq,#qopts,#qexpl,.apdf-q,.krm-msg,.sc-msg,#sp-track,#sp-artist,.kmu-dt,.kmu-pl-tx,#screen-mindmap-editor,#screen-diagram-editor,.ca-brand,.klg-list,.k91-tb-b,.k91-ts-b,.afc-faces,.afc-kws,#cfterm,#cfdef,#cdef-term,.fce-card,.fcd-row,.fcv-t,.fcv-desc,.fcx-fold-name,.fia-prev,.kim-prev,.cpt-card,.fc-card-item,.fcx-end-card ol,.kmr main';
const INL={B:1,I:1,EM:1,STRONG:1,U:1};
const WORD=/[A-Za-zÀ-ÿŒœ]{2,}/;
/* contenu de l'utilisateur : égal, ou même début */
let UT=0,UEQ=new Set(),UPX=new Set(),UNAMES=null;
const norm=s=>String(s).toLowerCase().replace(/[^0-9a-zà-ÿœ¿]+/g,' ').trim();
function user(){
  if(Date.now()-UT<12000)return;UT=Date.now();
  const eq=new Set(),px=new Set(),names=new Set();
  const G=n=>{try{return eval(n);}catch(e){return null;}};   /* listes de data.js (let globaux) */
  const add=(s,d)=>{if(typeof s==='string'){if(s.length<2||s.length>60000||/^data:|^[\w-]{6,24}$/.test(s)&&/\d/.test(s)&&!/ /.test(s))return;const t=norm(s.replace(/<[^>]*>/g,' '));if(!t)return;if(t.length<160)eq.add(t);if(t.length>=14)px.add(t.slice(0,14));}
    else if(s&&typeof s==='object'&&d<5)for(const k in s)if(!/^(id|color|icon|.*Id|date|at|due|img|image)$/i.test(k))add(s[k],d+1);};
  ['folders','subFolders','courses','questions','concepts','conceptFolders','flashcards','prompts','fiches','partiels','partielGroups','brainDumps','keyConcepts'].forEach(n=>add(G(n),0));
  ['folders','subFolders','courses','conceptFolders','partiels','partielGroups'].forEach(n=>(G(n)||[]).forEach(o=>{const t=o&&String(o.name||o.title||'').trim();if(t&&t.length>2&&t.length<80)names.add(t);}));
  [LS('kp_firstname',''),LS('kp_school',''),LS('kp_promo','')].forEach(t=>{t=String(t||'').trim();if(t.length>1){names.add(t);eq.add(norm(t));}});
  const L=[...names].sort((a,b)=>b.length-a.length).slice(0,400).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  UNAMES=L.length?new RegExp('(?<![A-Za-zÀ-ÿ0-9])(?:'+L.join('|')+')(?![A-Za-zÀ-ÿ0-9])','g'):null;UEQ=eq;UPX=px;
}
/* clé du dictionnaire : les nombres deviennent « # » (« 5 questions » = « 12 questions ») */
const RXN=/<[^>]*>|\d+(?:[.,:   ]\d+)*/g;
const key=s=>s.replace(RXN,m=>m[0]==='<'?m:'#'),nums=s=>(s.match(RXN)||[]).filter(m=>m[0]!=='<');
const squeeze=s=>s.replace(/[ \t\r\n]+/g,' ').trim();
const inDic=k=>(DIC&&Object.prototype.hasOwnProperty.call(DIC,k))?DIC[k]:Object.prototype.hasOwnProperty.call(LEARN,k)?LEARN[k]:null;
/* s = texte français (déjà « squeeze ») → traduction, ou null (et mis dans la file d'attente) */
const TODO=new Map();
function tr(s,cb){
  if(!WORD.test(s.replace(/<[^>]*>/g,''))&&!/^\d+ ?j$/.test(s))return null;
  const plain=norm(s.replace(/<[^>]*>/g,''));
  user();
  const k0=key(s);
  let v=inDic(k0),N=nums(s);
  if(UEQ.has(plain)&&!(v!=null&&plain.length<15))return null;   /* un dossier « Annales » n'empêche pas le bouton « Annales » d'être traduit */
  const put=(v,N,nm)=>{let i=0;v=v.replace(/#/g,()=>i<N.length?N[i++]:'');return nm?v.replace(/XQ([A-Z])X/g,(m,c)=>nm[c.charCodeAt(0)-65]||m):v;};
  if(v!=null)return put(v,N);
  /* noms de matières / cours / prénom à l'intérieur d'une phrase : masqués */
  let nm=null,m=s;
  if(UNAMES){nm=[];m=s.replace(UNAMES,x=>{if(nm.length>25)return x;nm.push(x);return 'XQ'+String.fromCharCode(64+nm.length)+'X';});if(!nm.length)nm=null;}
  {const q=norm(m.replace(/<[^>]*>/g,''));if(q.length>=14&&UPX.has(q.slice(0,14)))return null;}   /* début d'une question, d'une carte… */
  const k=key(m);N=nums(m);
  if(nm){v=inDic(k);if(v!=null)return put(v,N,nm);if(!WORD.test(m.replace(/XQ[A-Z]X|<[^>]*>/g,'')))return null;}
  if(m.length>420||/@|https?:|www\./.test(m))return null;
  if(!/[ ’']/.test(m)&&!(KEYS&&KEYS.has(k)))return null;   /* mot seul inconnu = souvent un prénom / un pseudo */
  if(cb){let t=TODO.get(k);if(!t)TODO.set(k,t={raw:m,cb:[]});t.cb.push(cb);plan();}
  return null;
}
/* ── Google Traduction (mêmes adresses que la traduction des PDF) ── */
const unEnt=t=>{const e=D.createElement('textarea');e.innerHTML=t;return e.value;};
/* mots français ambigus pour Google (« annale » devenait « anal », « matière » « matériau », « enregistrer » « économiser ») → synonyme clair avant l'envoi */
const PRE=[[/\bannales\b/gi,'anciens examens'],[/\bannale\b/gi,'ancien examen'],[/\bmati(è)res\b/gi,'disciplines'],[/\bmati(è)re\b/gi,'discipline'],[/\benregistrer\b/gi,'sauvegarder'],[/\benregistré(e?s?)(?![a-zà-ÿ])/gi,'sauvegardé$1'],[/\b(l|d)[’']accueil\b/gi,'$1a page d’accueil'],[/\brévis(er|e|es|ions?)\b/gi,(m,x)=>({er:'étudier',e:'étudie',es:'étudies',ion:'étude',ions:'études'})[x.toLowerCase()]||m]];
const pre=t=>{PRE.forEach(p=>{t=t.replace(p[0],typeof p[1]==='function'?(...a)=>{const r=p[1](...a);return a[0][0]!==a[0][0].toLowerCase()?r[0].toUpperCase()+r.slice(1):r;}:(m,...g)=>{const r=p[1].replace('$1',typeof g[0]==='string'?g[0]:'');return m[0]!==m[0].toLowerCase()?r[0].toUpperCase()+r.slice(1):r;});});return t.replace(/\bda page/g,'de la page');};
async function google(T,to){
  const enc=t=>t.split(/(<\/?a(?: i=\d+)?>)/).map((x,i)=>i%2?x:x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')).join('');
  const r=await fetch('https://translate.googleapis.com/translate_a/t?client=gtx&sl=fr&tl='+encodeURIComponent(to)+'&format=html',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:T.map(t=>'q='+encodeURIComponent(enc(pre(t)).replace(/City Work|Kiné\+|Cobalt|\bXP\b|\bflashcards?\b/gi,'<span translate="no">$&</span>'))).join('&')});
  if(!r.ok)throw new Error('google '+r.status);let j=await r.json();if(T.length===1&&Array.isArray(j)&&typeof j[0]==='string')j=[j];
  if(!Array.isArray(j)||j.length!==T.length)throw new Error('google');
  return j.map(x=>String(Array.isArray(x)?x[0]:x));
}
/* vérifie puis range une traduction sous forme de modèle « # » ; null si inutilisable */
function pack(raw,out,to){
  out=squeeze(out.split(/(<\/?a(?: i=\d+)?>)/).map((x,i)=>i%2?x:unEnt(x.replace(/<[^>]*>/g,''))).join(''));
  out=out.replace(/(<\/a>)\s+(?=[,.;:!?)])/g,'$1');if(!out)return null;
  const a=(raw.match(/<a i=\d+>/g)||[]),b=(out.match(/<a i=\d+>/g)||[]);if(a.length!==b.length||a.slice().sort().join()!==b.slice().sort().join()||(out.match(/<\/a>/g)||[]).length!==a.length)return null;
  if((raw.match(/XQ[A-Z]X/g)||[]).slice().sort().join()!==(out.match(/XQ[A-Z]X/g)||[]).slice().sort().join())return null;
  const A=nums(raw),B=nums(out);if(A.length!==B.length||A.some((n,i)=>n.replace(/\D/g,'')!==B[i].replace(/\D/g,'')))return null;
  (FIX[to]||[]).forEach(f=>{out=out.replace(f[0],m=>m[0]!==m[0].toLowerCase()?f[1][0].toUpperCase()+f[1].slice(1):f[1]);});
  return key(out);
}
let PT=null,BACK=0,BAD=new Set();
function plan(){if(!PT)PT=setTimeout(flush,90);}
async function flush(){
  PT=null;if(!TODO.size||!ON)return;
  if(Date.now()<BACK){PT=setTimeout(flush,BACK-Date.now()+50);return;}
  const to=LANG,L=[];let n=0;
  for(const [k,t] of TODO){if(L.length>=100||n>8000)break;TODO.delete(k);if(BAD.has(k))continue;L.push([k,t]);n+=t.raw.length;}
  if(L.length)try{
    const R=await google(L.map(x=>x[1].raw),to);if(to!==LANG)return;
    L.forEach(([k,t],i)=>{const v=pack(t.raw,R[i],to);if(v==null){BAD.add(k);return;}LEARN[k]=v;});
    saveLearn();L.forEach(([k,t])=>t.cb.forEach(f=>{try{f();}catch(e){}}));
  }catch(e){BACK=Date.now()+25000;L.forEach(([k,t])=>{if(TODO.size<1500)TODO.set(k,t);});}
  if(TODO.size)plan();
}
/* ── traductions apprises : IndexedDB ── */
function idb(){return new Promise((ok,ko)=>{const r=indexedDB.open('kc_lang',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});}
async function getLearn(l){try{const db=await idb();return await new Promise(ok=>{const q=db.transaction('d').objectStore('d').get(l);q.onsuccess=()=>ok(q.result||{});q.onerror=()=>ok({});});}catch(e){return {};}}
let SVT=null;function saveLearn(){clearTimeout(SVT);const l=LANG;SVT=setTimeout(async()=>{try{const db=await idb();db.transaction('d','readwrite').objectStore('d').put(LEARN,l);}catch(e){}},700);}

/* ── pages : textes ── */
const ORI=new WeakMap(),OUT=new WeakMap(),EOR=new WeakMap(),EOUT=new WeakMap(),AT=['title','placeholder','aria-label','data-tip','alt'];
let LIVE=new Set();   /* éléments composés, pour revenir au français */
function mixed(el){   /* « Du texte <b>en gras</b> et la suite » : traduit en une seule phrase */
  if(INL[el.tagName]||el.childNodes.length<2||el.childNodes.length>24)return false;let txt=0,ch=0;
  for(const n of el.childNodes){
    if(n.nodeType===3){if(WORD.test(n.data))txt++;}
    else if(n.nodeType===1&&INL[n.tagName]&&!n.id&&!n.className&&n.childNodes.length===1&&n.firstChild.nodeType===3)ch++;
    else if(n.nodeType!==8)return false;
  }
  return txt>0&&ch>0;
}
function doMixed(el){
  if(EOUT.get(el)===el.textContent)return;
  const nodes=[...el.childNodes].filter(n=>n.nodeType!==8),E=nodes.filter(n=>n.nodeType===1);let i=-1;
  const s=squeeze(nodes.map(n=>n.nodeType===3?n.data:`<a i=${++i}>${n.textContent}</a>`).join(''));
  const t0=el.textContent,v=tr(s,()=>{if(el.isConnected&&el.textContent===t0)doMixed(el);});if(v==null)return;
  EOR.set(el,nodes.map(n=>[n,n.nodeType===3?n.data:n.textContent]));
  const fr=D.createDocumentFragment();let last=0,m;const rx=/<a i=(\d+)>(.*?)<\/a>/g;
  const add=t=>{if(t){const x=D.createTextNode(t);OUT.set(x,t);fr.appendChild(x);}};
  while((m=rx.exec(v))){add(v.slice(last,m.index));const b=E[+m[1]];if(b){b.textContent=m[2];OUT.set(b.firstChild||b,m[2]);fr.appendChild(b);}last=m.index+m[0].length;}
  add(v.slice(last));el.replaceChildren(fr);EOUT.set(el,el.textContent);LIVE.add(new WeakRef(el));
}
function doText(n){
  const d=n.data;if(OUT.get(n)===d)return;
  const s=squeeze(d);if(s.length<2)return;
  const v=tr(s,()=>{if(n.isConnected&&n.data===d)doText(n);});if(v==null||v===s)return;
  const a=d.match(/^\s*/)[0],b=d.match(/\s*$/)[0],o=a+v+b;ORI.set(n,d);OUT.set(n,o);n.data=o;
}
function doAttr(el){
  for(const a of AT){
    const d=el.getAttribute(a);if(!d||d.length<2)continue;
    const P=el._kl||(el._kl={});if(P[a]&&P[a][1]===d)continue;
    const s=squeeze(d),v=tr(s,()=>{if(el.isConnected&&el.getAttribute(a)===d)doAttr(el);});
    if(v!=null&&v!==s){P[a]=[d,v];el.setAttribute(a,v);}
  }
}
const FA='['+AT.join('],[')+']';
function visit(root){
  if(root.nodeType===3){const p=root.parentElement;if(!p||p.closest(NO))return;const q=INL[p.tagName]&&p.parentElement&&mixed(p.parentElement)?p.parentElement:mixed(p)?p:null;if(q)doMixed(q);else doText(root);return;}
  if(root.nodeType!==1||root.closest(NO))return;
  const T=[],rec=n=>{
    if(n.nodeType===3){T.push([0,n]);return;}if(n.nodeType!==1||n.matches(NO))return;
    if(n.matches(FA))T.push([2,n]);
    if(mixed(n)){T.push([1,n]);return;}
    for(let c=n.firstChild;c;c=c.nextSibling)rec(c);
  };
  rec(root);
  T.forEach(([k,x])=>k===2?doAttr(x):k===1?doMixed(x):doText(x));
}
const MO=new MutationObserver(R=>{
  if(!ON)return;const S=new Set();
  R.forEach(r=>{if(r.type==='attributes'){if(!r.target.closest(NO))doAttr(r.target);}else if(r.type==='characterData')S.add(r.target);else r.addedNodes.forEach(n=>S.add(n));});
  S.forEach(n=>{if(n.isConnected)visit(n);});
  MO.takeRecords();   /* nos propres changements */
});
function watch(){MO.observe(D.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});}
function restore(){
  MO.disconnect();
  LIVE.forEach(r=>{const el=r.deref();if(el&&EOR.has(el)&&EOUT.get(el)===el.textContent){const L=EOR.get(el);L.forEach(([n,t])=>{if(n.nodeType===3)n.data=t;else n.textContent=t;});el.replaceChildren(...L.map(x=>x[0]));}if(el){EOUT.delete(el);EOR.delete(el);}});LIVE=new Set();
  const w=D.createTreeWalker(D.documentElement,5);let n=w.currentNode;
  while(n){if(n.nodeType===3){if(ORI.has(n)&&OUT.get(n)===n.data)n.data=ORI.get(n);OUT.delete(n);ORI.delete(n);}else if(n._kl){for(const a in n._kl)if(n.getAttribute(a)===n._kl[a][1])n.setAttribute(a,n._kl[a][0]);n._kl=null;}n=w.nextNode();}
}
const cssv=()=>[['--kl-ta','Ta réponse'],['--kl-br','Bonne réponse']].forEach(([v,t])=>{const x=ON&&inDic(t);if(x)D.documentElement.style.setProperty(v,JSON.stringify(x));else D.documentElement.style.removeProperty(v);});
async function start(){
  const l=LANG;
  const [dic,es,le]=await Promise.all([fetch('lang/'+l+'.json?v=2').then(r=>r.ok?r.json():{}).catch(()=>({})),l==='es'?null:fetch('lang/es.json?v=2').then(r=>r.ok?r.json():{}).catch(()=>({})),getLearn(l)]);
  if(l!==LANG)return;
  DIC=dic;LEARN=le;KEYS=new Set(Object.keys(es||dic));TODO.clear();BAD.clear();UT=0;ON=true;
  D.documentElement.lang=l;cssv();visit(D.documentElement);watch();
}
async function set(code){
  if(!LIST.some(l=>l[0]===code))return;SS('kp_lang',code);
  if(code===LANG&&(ON||code==='fr')){paint();return;}
  if(ON){ON=false;restore();cssv();}
  LANG=code;if(code==='fr'){D.documentElement.lang='fr';DIC=null;}else await start();
  paint();
}
/* ── choix de la langue ── */
const guess=()=>{const N=(navigator.languages||[navigator.language||'fr']).map(x=>String(x).toLowerCase());for(const n of N){const f=LIST.find(l=>l[0].toLowerCase()===n||l[0].split('-')[0]===n.split('-')[0]);if(f)return f[0];}return 'fr';};
const chips=()=>`<div class="klg-list" translate="no">${LIST.map(([c,n,f])=>`<button type="button" data-klg="${c}" class="${c===LANG?'on':''}" lang="${c}" aria-pressed="${c===LANG}"><span>${f}</span>${esc(n)}</button>`).join('')}</div>`;
function paint(){D.querySelectorAll('[data-klg]').forEach(b=>{const on=b.dataset.klg===LANG;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.classList.remove('wait');});}
D.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-klg]');if(!b)return;b.classList.add('wait');await set(b.dataset.klg);});
function card(){
  const p=$('mg-panel-settings');if(!p||$('klg-card'))return;
  const c=D.createElement('div');c.className='settings-card kc-rise';c.id='klg-card';
  c.innerHTML=`<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">language</span><div><div class="settings-card-title">Langue du site</div><div class="settings-card-desc">Les menus et les boutons changent de langue. Tes cours, tes questions et tes PDF restent comme tu les as écrits.</div></div></div>${chips()}`;
  const f=p.querySelector('.settings-card');if(f)f.before(c);else p.prepend(c);
}
window.kcLang={fresh:()=>{UT=0;},get:()=>LANG,set,list:LIST,guess,chipsHTML:chips,t:s=>ON?(tr(squeeze(String(s)))||s):s,
  _test:{pre,key,squeeze,pack,google,mixed,NO,WORD,learn:()=>LEARN,todo:()=>TODO.size,dic:()=>DIC}};
card();if(!$('klg-card'))D.addEventListener('DOMContentLoaded',card);
if(LANG!=='fr')start().then(paint);
})();
