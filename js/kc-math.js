/* =========================================================
   kc-math.js — v180 (22 déc. 2026) : LES FORMULES S'AFFICHENT COMME DANS UN LIVRE
   window.kcMath(élément) : $x^2$, $$…$$, \( … \), \[ … \] → KaTeX (chargé d'internet seulement si une formule est là ; sans internet : le texte reste)
   Surveille toute seule : quiz, flashcards, fiches, explications. Jamais les champs de saisie ni l'éditeur. Voir docs/sujets.md
   ========================================================= */
(function(){
'use strict';
const D=document,V='0.16.11',U='https://cdn.jsdelivr.net/npm/katex@'+V+'/dist/';
const RX=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^\s$](?:[^$\n]*?[^\s$\\])?)\$(?!\d)/g;
/* « 5 $ et 10 $ » n'est pas une formule */
const real=s=>/[\\^_{}=<>+*\/|]|[a-zA-Zα-ω]\s*[-−]\s*\w|^(?:[a-zA-Zα-ω]|[A-Z]{2,4})'{0,3}(?:\([^()]{1,16}\))?$|^-?\d+(?:[.,]\d+)?$|^[a-zA-Z](?:\s*,\s*[a-zA-Z0-9])+$/.test(s)&&!/^[\d.,\s]+(?:et|ou|and|à|-)/.test(s);
let P=null;
function load(){return P||(P=new Promise((ok,ko)=>{if(window.katex)return ok(window.katex);
  const c=D.createElement('link');c.rel='stylesheet';c.href=U+'katex.min.css';D.head.appendChild(c);
  const s=D.createElement('script');s.src=U+'katex.min.js';s.onload=()=>window.katex?ok(window.katex):ko(new Error('katex'));s.onerror=()=>{P=null;ko(new Error('internet'));};D.head.appendChild(s);}));}
const SKIP='textarea,input,script,style,code,pre,.katex,[contenteditable="true"],[contenteditable=""]';
const may=t=>t.length<60000&&(t.includes('$')||t.includes('\\(')||t.includes('\\['));
async function math(el){
  if(!el||!may(el.textContent||''))return;
  const L=[],w=D.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>!may(n.data)||!n.parentElement||n.parentElement.closest(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode()){RX.lastIndex=0;let m,go=false;while((m=RX.exec(w.currentNode.data)))if(m[4]==null||real(m[4])){go=true;break;}if(go)L.push(w.currentNode);}
  if(!L.length)return;let K;try{K=await load();}catch(e){return;}
  L.forEach(n=>{if(!n.isConnected&&!el.contains(n))return;const t=n.data,f=D.createDocumentFragment();let k=0,m;RX.lastIndex=0;
    while((m=RX.exec(t))){const src=m[1]||m[2]||m[3]||m[4],big=m[1]!=null||m[2]!=null;if(m[4]!=null&&!real(m[4])){RX.lastIndex=m.index+1;continue;}
      const s=D.createElement('span');s.className='kmath'+(big?' big':'');s.setAttribute('translate','no');try{K.render(src,s,{displayMode:big,throwOnError:true,strict:'ignore',trust:false,maxSize:20,maxExpand:300});}catch(e){continue;}
      f.appendChild(D.createTextNode(t.slice(k,m.index)));f.appendChild(s);k=m.index+m[0].length;}
    if(k){f.appendChild(D.createTextNode(t.slice(k)));n.replaceWith(f);}});
}
window.kcMath=math;
/* pages surveillées : on regarde seulement ce qui vient d'être ajouté, une fois par image */
const WATCH=['screen-quiz','screen-results','screen-concept-fc','screen-all-flashcards','screen-fiche','screen-course'];let Q=new Set(),r=0;
const run=()=>{r=0;const q=[...Q];Q=new Set();q.forEach(e=>{if(e.isConnected)math(e);});};
const add=n=>{const e=n.nodeType===1?n:n.parentElement;if(!e||e.closest('.kmath,.katex'))return;if(may(n.textContent||'')){Q.add(e);if(!r)r=requestAnimationFrame(run);}};
const O=new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)add(n);});
function init(){WATCH.forEach(id=>{const e=D.getElementById(id);if(e)O.observe(e,{childList:true,subtree:true});});
  new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches&&n.matches('.kex,.kex-w,#kex')){O.observe(n,{childList:true,subtree:true});add(n);}}).observe(D.body,{childList:true});}
if(D.body)init();else D.addEventListener('DOMContentLoaded',init);
})();
