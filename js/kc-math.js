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
let P=null;window._kcMathFiles=[U+'katex.min.css',U+'katex.min.js'];   /* v216 : gardés hors ligne (kc-hors-ligne.js) */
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
      if(LIVE(src)){s.classList.add('k212-live');s.dataset.tex=src;s.title='Faire vivre cette formule';}
      f.appendChild(D.createTextNode(t.slice(k,m.index)));f.appendChild(s);k=m.index+m[0].length;}
    if(k){f.appendChild(D.createTextNode(t.slice(k)));n.replaceWith(f);}});
}
window.kcMath=math;
/* v212 : une formule avec « = » et des lettres s'ouvre d'un clic (kc-formule.js). Pas dans un bouton ni une réponse de QCM. */
const LIVE=t=>window.kcMaths()&&/^[^=<>]{1,40}=[^=]{1,160}$/.test(t)&&!/\\(int|sum|prod|lim|vec|begin|Rightarrow|iff|partial|nabla)/.test(t)&&/[a-zA-Z].*[+*\/^\-]|\\(frac|sqrt|times|cdot|sin|cos|ln|log|exp)|=\s*[A-Za-z]\s*[A-Za-z]/.test(t.split('=')[1]?t:'');
D.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('.kmath.k212-live');if(!k||!window.kcMaths()||e.defaultPrevented||k.closest('button,a,label,[role=button],.ob,.kfv,.fc-card,[data-ans]')||!window.kcFormule)return;const S=getSelection();if(S&&!S.isCollapsed)return;
  const r=k.getBoundingClientRect(),c=k.closest('p,li,section,article,div');e.stopPropagation();kcFormule({tex:k.dataset.tex,ctx:c?c.textContent.slice(0,900):'',rect:{left:r.left,right:r.right,top:r.top,bottom:r.bottom}});},true);
/* une formule écrite en clair dans une ligne de PDF : « F = m·a », « IMC = poids / taille² » → le morceau, ou '' */
const TK='(?:[A-Za-zα-ωΑ-ΩΔµℓ][A-Za-z0-9₀-₉α-ω_\'’]{0,7}|\\d+(?:[.,]\\d+)?|[½¼²³⁴√π∆])';
const FX1=new RegExp('(?:^|[\\s:(«])([A-Za-zα-ωΑ-ΩΔη][A-Za-z0-9₀-₉_]{0,5}(?:\\s?\\([a-zA-Z]\\))?(?:\\s(?:m[aá]x|m[ií]n)\\.?)?)\\s*=\\s*((?:[-(\\[|]\\s*)*'+TK+'(?:[-+−–*×·∙⋅/÷^()\\[\\]|!²³⁴%\\s]{0,7}'+TK+'){0,16}[\\s)\\]|²³⁴%]*)');
/* v223 : « Formule vivante » seulement pour les études avec des maths (ingénieur, éco, sciences, info, lycée, autre) ; kiné, médecine, droit… : aucun bouton ƒ */
window.kcMaths=()=>{let p='';try{p=(localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){}return ['prepa','eco','sciences','info','lycee','autre'].includes(p);};
window.kcFxFind=line=>{if(!window.kcMaths())return '';const t=String(line||'').replace(/[\u{1D400}-\u{1D7FF}]/gu,c=>c.normalize('NFKC')).replace(/\s+/g,' ').trim();if(!t.includes('=')||t.length>220)return '';const m=t.match(FX1);if(!m)return '';let r=m[2].trim();
  /* on s'arrête au premier vrai mot : « F = m·a donde m es la masa » */
  const W=r.split(' '),out=[];for(let i=0;i<W.length;i++){const w=W[i].replace(/[^A-Za-zÀ-ÿ]/g,''),op=/[-+−–*×·∙⋅/÷^]$/.test(out[out.length-1]||'')||/^[-+−–*×·∙⋅/÷^(]/.test(W[i])||!i;if(/^[a-zà-ÿ]{2,}$/.test(w)&&!op&&!/^(sin|cos|tan|ln|log|exp|sqrt)$/.test(w))break;out.push(W[i]);}
  r=out.join(' ').replace(/[\s,;:.]+$/,'');if(!/[-+−–*×·∙⋅/÷^²³⁴√]|^[A-Za-z]\s?[A-Za-z]$|^\d+[A-Za-z]|[a-z][A-Z]/.test(r)||!/[A-Za-zα-ω]/.test(r)||/^[-−]?\d[\d.,]*\s*[-–]\s*\d/.test(r))return '';return m[1]+' = '+r;};
/* pages surveillées : on regarde seulement ce qui vient d'être ajouté, une fois par image */
const WATCH=['screen-quiz','screen-results','screen-concept-fc','screen-all-flashcards','screen-fiche','screen-course'];let Q=new Set(),r=0;
const run=()=>{r=0;const q=[...Q];Q=new Set();q.forEach(e=>{if(e.isConnected)math(e);});};
const add=n=>{const e=n.nodeType===1?n:n.parentElement;if(!e||e.closest('.kmath,.katex'))return;if(may(n.textContent||'')){Q.add(e);if(!r)r=requestAnimationFrame(run);}};
const O=new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)add(n);});
function init(){WATCH.forEach(id=>{const e=D.getElementById(id);if(e)O.observe(e,{childList:true,subtree:true});});
  new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches&&n.matches('.kex,.kex-w,#kex')){O.observe(n,{childList:true,subtree:true});add(n);}}).observe(D.body,{childList:true});}
if(D.body)init();else D.addEventListener('DOMContentLoaded',init);
})();
