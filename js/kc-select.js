/* =========================================================
   kc-select.js — v149 (13 déc. 2026) : sélectionner et copier le texte des QCM à la souris
   - question, réponses et explication (une par une, grille, liste, feuille d'examen) : on glisse sur les mots, ou double-clic sur un mot ;
   - petite barre « Copier / Traduire / Expliquer » au-dessus des mots choisis ;
     v219 : « Expliquer » toujours là ; avant d'avoir répondu, l'IA explique les mots sans donner la réponse (o.hint, kc-explain.js) ;
     v219 : « Traduire » écrit la traduction À LA PLACE des mots (partie 4), sans ouvrir l'IA ; flèche ou bouton « Original » = le texte d'origine ;
   - glisser sur une réponse ne la coche pas ; le simple clic qui ouvre le cours attend 250 ms pour laisser passer un double-clic.
   Les réponses sont des <div role="button"> (.ob, .k137-o) : le texte d'un <button> ne se sélectionne pas. Réponse bloquée = classe .ob-off.
   v153 : Opera / Opera GX ouvrent leur propre bulle (chercher, traduire…) dès qu'un texte est sélectionné, par-dessus la nôtre. Aucune page web ne peut l'éteindre
   → sur Opera, pas de vraie sélection : on suit la souris et on colorie les mots nous-mêmes (CSS.highlights), donc Opera ne voit rien. Essai ailleurs : localStorage kp_ksel_own = '1'.
   ========================================================= */
(function(){
'use strict';
const D=document,ZONE='#screen-quiz #qq,#screen-quiz #qopts,#screen-quiz #qexpl,#k137-L .k137-q';
const OPT='#qopts .ob,#k137-L .k137-o';
const el=n=>n&&(n.nodeType===1?n:n.parentElement),zone=n=>{const e=el(n);return e&&e.closest?e.closest(ZONE):null;};
const notif=(t,k)=>{if(typeof showNotif==='function')showNotif(t,k||'ok');};
/* ── 0. Opera : sélection dessinée par nous ── */
let own='';try{own=localStorage.getItem('kp_ksel_own')||'';}catch(e){}
const OWN=!!(window.CSS&&CSS.highlights&&window.Highlight&&D.caretRangeFromPoint)&&(own==='1'||own!=='0'&&(/\bOPR\//.test(navigator.userAgent)||!!window.opr));
let HS=null,DR=null;
const unpick=()=>{if(HS||DR){HS=null;DR=null;CSS.highlights.delete('ksel');}};
const caret=(x,y)=>{const c=D.caretRangeFromPoint(x,y);return c&&c.startContainer.nodeType===3&&zone(c.startContainer)?c:null;};
const blk=n=>{const e=el(n);return e.closest('.ob,.k137-o,.k137-qt,.k137-ex')||e.closest(ZONE);};
/* les morceaux de texte entre deux points : sans les lettres A B C D, les icônes, ni les boutons */
function take(a,b){
  const r=D.createRange();r.setStart(a.startContainer,a.startOffset);r.setEnd(b.startContainer,b.startOffset);
  if(r.collapsed){r.setStart(b.startContainer,b.startOffset);r.setEnd(a.startContainer,a.startOffset);}
  const root=r.commonAncestorContainer,W=D.createTreeWalker(root.nodeType===3?root.parentNode:root,NodeFilter.SHOW_TEXT),H=[];let t='',last=null;
  for(let n=W.nextNode();n;n=W.nextNode()){if(!r.intersectsNode(n)||!zone(n))continue;const p=n.parentElement;if(p.closest('.ms,button,em')||getComputedStyle(p).userSelect==='none')continue;
    const s=n===r.startContainer?r.startOffset:0,z=n===r.endContainer?r.endOffset:n.length;if(z<=s)continue;const x=D.createRange();x.setStart(n,s);x.setEnd(n,z);const bl=blk(n);t+=(last&&last!==bl?'\n':'')+n.data.slice(s,z);last=bl;H.push(x);}
  t=t.replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();
  if(!t){HS=null;CSS.highlights.delete('ksel');return;}
  HS={t,r};CSS.highlights.set('ksel',new Highlight(...H));
}
function word(c){const n=c.startContainer,s=n.data,k=/[\p{L}\p{N}_'’-]/u;let a=c.startOffset,b=a;while(a>0&&k.test(s[a-1]))a--;while(b<s.length&&k.test(s[b]))b++;if(a===b)return;const A=D.createRange(),B=D.createRange();A.setStart(n,a);B.setStart(n,b);take(A,B);}
function whole(c){const e=blk(c.startContainer),W=D.createTreeWalker(e,NodeFilter.SHOW_TEXT);let f=null,l=null;for(let n=W.nextNode();n;n=W.nextNode()){f=f||n;l=n;}const A=D.createRange(),B=D.createRange();A.setStart(f,0);B.setStart(l,l.length);take(A,B);}
if(OWN){
  D.addEventListener('mousemove',e=>{if(!DR)return;if(!(e.buttons&1)){DR=null;return;}if(Math.abs(e.clientX-X)+Math.abs(e.clientY-Y)<4&&!HS)return;const c=caret(e.clientX,e.clientY);if(c)take(DR,c);},true);
  D.addEventListener('keydown',e=>{if(HS&&(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&(e.key==='c'||e.key==='C')&&!(e.target.closest&&e.target.closest('input,textarea'))){e.preventDefault();e.stopPropagation();copy(HS.t);}},true);
  ['renderQ','selAns'].forEach(n=>{const g=()=>{const f=window[n];if(typeof f!=='function'){setTimeout(g,400);return;}window[n]=function(){unpick();return f.apply(this,arguments);};};g();});
}
/* les mots choisis, sans les lettres A B C D ni les icônes */
function picked(){
  if(OWN)return HS;
  const s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return null;const r=s.getRangeAt(0);if(!zone(r.startContainer)&&!zone(r.endContainer))return null;
  const t=s.toString().replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();return t?{t,r}:null;
}
/* ── 1. glisser = sélectionner, pas répondre ── */
let X=0,Y=0,moved=false,again=0;
D.addEventListener('mousedown',e=>{if(e.button)return;X=e.clientX;Y=e.clientY;moved=false;if(e.target.closest&&e.target.closest('#ksel'))return;close();
  if(!OWN)return;unpick();const t=e.target;if(!zone(t)||t.closest('button,a,img,input,textarea'))return;
  e.preventDefault();const A=D.activeElement;if(A&&A.matches&&A.matches('input,textarea'))A.blur();const c=caret(X,Y);if(!c)return;if(e.detail===2)word(c);else if(e.detail>2)whole(c);else DR=c;},true);
D.addEventListener('mouseup',e=>{if(e.button)return;moved=Math.abs(e.clientX-X)+Math.abs(e.clientY-Y)>5;if(e.target.closest&&e.target.closest('#ksel'))return;DR=null;setTimeout(show,10);},true);
D.addEventListener('click',e=>{
  const t=e.target;if(!t.closest||!e.detail||!zone(t))return;
  if(moved&&picked()){e.stopPropagation();e.preventDefault();return;}
  /* clic qui ouvre le cours (question, réponse déjà corrigée) : attendre de savoir si c'est un double-clic */
  if(t.closest('button,a,img')||!t.closest('#qq,.k137-qh,.k137-ex,.k137-o.lk,.k220-go .ob.ob-off'))return;
  e.stopPropagation();clearTimeout(again);if(e.detail>1)return;
  again=setTimeout(()=>{if(!picked()&&t.isConnected)t.click();},260);
},true);
/* ── 2. clavier : Entrée / Espace sur une réponse = la choisir (comme un bouton) ── */
D.addEventListener('keydown',e=>{
  if(e.key==='Escape'){close();if(OWN)unpick();}
  if(e.key!=='Enter'&&e.key!==' ')return;const o=e.target;if(!o.matches||!o.matches(OPT)||o.matches('.ob-off,.lk'))return;
  e.preventDefault();e.stopPropagation();o.click();
},true);
/* ── 3. la petite barre ── */
let B=null;
function close(){if(B){B.remove();B=null;}}
function fixed(n){const z=zone(n);if(!z)return false;const c=z.closest('.k137-q');if(c)return c.matches('.good,.wrong,.skip');return !!D.querySelector('#qopts .ob:is(.correct,.reveal)');}
function show(){
  close();const p=picked();if(!p)return;const R=p.r.getBoundingClientRect();if(!R.width&&!R.height)return;
  const ok=fixed(p.r.startContainer),S=spots(p.r),un=S.some(x=>x.on.length);B=D.createElement('div');B.id='ksel';B.setAttribute('role','toolbar');B.setAttribute('aria-label','Texte sélectionné');
  B.innerHTML=[['copy','content_copy','Copier'],un?['un','undo','Original']:window.kcTranslate&&S.length&&['tr','translate','Traduire'],window.kcExplain&&['ex','psychology_alt','Expliquer']].filter(Boolean).map(x=>`<button type="button" data-k="${x[0]}"><span class="ms">${x[1]}</span>${x[2]}</button>`).join('');
  B.addEventListener('mousedown',e=>e.preventDefault());   /* garder les mots sélectionnés */
  {const b=B.querySelector('[data-k="tr"]');if(b)b.addEventListener('pointerenter',()=>{try{window.kcTranslate(S.map(x=>x.s),trTo());}catch(e){}},{once:true});}   /* demandée dès que la souris arrive : au clic elle est déjà là */
  B.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
    if(k==='copy'){copy(p.t);return;}
    if(k==='tr'){trHere(S,b);return;}
    if(k==='un'){S.forEach(x=>back(x.w,x.on));clear();return;}
    const z=zone(p.r.startContainer),c=z&&z.closest('.k137-q'),s=typeof session!=='undefined'?session:null,q=c&&window.kcQView?window.kcQView.S.order[+c.dataset.i]:s&&s.qs[s.cur];
    const cs=q&&(courses||[]).find(y=>y.id===q.courseId),ctx=q?[q.question].concat(q.answers||[]).join('\n').replace(/<[^>]+>/g,' '):p.t;close();
    window.kcExplain({hint:!ok,term:p.t,ctx,course:cs?cs.name:'',question:q?q.question:'',rect:{left:R.left,right:R.right,top:R.top,bottom:R.bottom}});});
  D.body.appendChild(B);const w=B.offsetWidth,h=B.offsetHeight;
  B.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,R.left+R.width/2-w/2)))+'px';
  B.style.top=Math.round(R.top-h-8>8?R.top-h-8:Math.min(innerHeight-h-8,R.bottom+8))+'px';
}
function copy(t){
  const done=()=>{close();notif('Copié');},old=()=>{try{D.execCommand('copy')?done():notif('Copie impossible : fais Cmd + C','err');}catch(e){notif('Copie impossible : fais Cmd + C','err');}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,old);else old();
}
/* ── 4. v219 : traduire les mots choisis, à leur place ──
   PH = question → { 'q' | 'o0'… | 'e' : [{a,b,s,t}] } ; a, b = place dans le texte d'origine du bloc (énoncé, réponse, explication), s = mots, t = traduction.
   La carte est redessinée quand on répond : les traductions y sont remises (veille ci-dessous). Gardé jusqu'au rechargement de la page. */
const PH=new Map(),TXT='#qq,#qopts .otxt,#qexpl .kq-note-body,#k137-L .k137-qt>span,#k137-L .k137-o>span:not(.ms),#k137-L .k137-ex>span:not(.ms)';
const trTo=()=>{let l='';try{l=localStorage.getItem('kp_tr_lang')||'';}catch(e){}return l||(window.kcLang&&window.kcLang.get&&window.kcLang.get())||'fr';};
const wh=e=>{const c=e.closest('.k137-q'),V=window.kcQView,s=typeof session!=='undefined'?session:null,q=c?V&&V.S.order[+c.dataset.i]:s&&s.qs&&s.qs[s.cur];if(!q)return null;
  const o=e.closest('.k137-o,#qopts .ob');return {e,id:q.id,k:o?'o'+(o.dataset.o!=null?o.dataset.o:(D.getElementById('qopts')._map||[])[[...D.querySelectorAll('#qopts .ob')].indexOf(o)]):e.closest('.k137-ex,#qexpl')?'e':'q'};};
const got=w=>(PH.get(w.id)||{})[w.k]||[];
/* place d'un point dans le texte d'origine du bloc (un passage déjà traduit compte pour sa longueur d'origine) */
function off(w,n,o,end){
  const L=got(w),W=D.createTreeWalker(w.e,NodeFilter.SHOW_TEXT),c=D.createRange();let k=0,seen=null;
  for(let x=W.nextNode();x;x=W.nextNode()){const T=x.parentElement.closest('.ktr'),it=T&&L[+T.dataset.i];
    if(it){if(T===seen)continue;seen=T;c.selectNodeContents(T);const v=c.comparePoint(n,o),z=it.b-it.a;if(v<0)return k;if(!v)return end?k+z:k;k+=z;continue;}
    if(x===n)return k+o;c.selectNode(x);if(c.comparePoint(n,o)<0)return k;k+=x.length;}
  return k;
}
const base=w=>{if(!w.e.querySelector('.ktr'))w.e._ktrO=w.e.innerHTML;const d=D.createElement('div');d.innerHTML=w.e._ktrO;return d.textContent;};
/* les morceaux choisis, bloc par bloc, étendus aux mots entiers */
function spots(r){
  const O=[],c=r.commonAncestorContainer,R=(c.nodeType===1?c:c.parentElement);
  const E=R.closest(TXT)?[R.closest(TXT)]:[...D.querySelectorAll(TXT)].filter(e=>r.intersectsNode(e));
  E.forEach(e=>{if(!e.getClientRects().length)return;const w=wh(e);if(!w)return;const t=base(w),k=/[\p{L}\p{N}_'’-]/u;let a=e.contains(r.startContainer)?off(w,r.startContainer,r.startOffset):0,b=e.contains(r.endContainer)?off(w,r.endContainer,r.endOffset,true):t.length;
    while(a<b&&/\s/.test(t[a]))a++;while(b>a&&/\s/.test(t[b-1]))b--;if(b<=a)return;
    while(a>0&&k.test(t[a-1])&&k.test(t[a]))a--;while(b<t.length&&k.test(t[b-1])&&k.test(t[b]))b++;if(/^[\s.:;?!»)"]+$/.test(t.slice(b)))b=t.trimEnd().length;if(/^[\s¿¡«("]+$/.test(t.slice(0,a)))a=t.length-t.trimStart().length;   /* ponctuation du début et de la fin */
    const s=t.slice(a,b);if(!/\p{L}/u.test(s))return;O.push({w,a,b,s,on:got(w).filter(x=>x.a<b&&x.b>a)});});
  return O;
}
/* écrit les traductions du bloc (toujours en repartant du texte d'origine) */
function paint(w){
  const L=got(w),t=base(w);if(L.some(x=>t.slice(x.a,x.b)!==x.s))return;   /* question traduite en entier entre-temps : on ne touche à rien */
  w.e.innerHTML=w.e._ktrO;
  L.map((x,i)=>[x,i]).sort((p,q)=>q[0].a-p[0].a).forEach(([x,i])=>{const W=D.createTreeWalker(w.e,NodeFilter.SHOW_TEXT),r=D.createRange();let k=0,st=0;
    for(let n=W.nextNode();n;n=W.nextNode()){const z=k+n.length;if(!st&&x.a<z){r.setStart(n,x.a-k);st=1;}if(x.b<=z){r.setEnd(n,x.b-k);break;}k=z;}
    if(!st)return;const s=D.createElement('span');s.className='ktr';s.dataset.i=i;s.title=x.s;s.setAttribute('translate','no');s.textContent=x.t;
    const b=D.createElement('button');b.type='button';b.className='ktr-b';b.title='Voir l’original';b.setAttribute('aria-label','Voir l’original');
    r.deleteContents();r.insertNode(b);r.insertNode(s);});
}
function back(w,L){const m=PH.get(w.id);if(!m||!m[w.k])return;m[w.k]=m[w.k].filter(x=>!L.includes(x));if(!m[w.k].length)delete m[w.k];if(!Object.keys(m).length)PH.delete(w.id);paint(w);}
function clear(){close();if(OWN)unpick();else{const s=getSelection();if(s)s.removeAllRanges();}}
async function trHere(S,btn){
  const to=trTo(),T=S.map(x=>x.s);let out=window.kcTrNow&&window.kcTrNow(T,to);
  if(!out){btn.classList.add('busy');btn.querySelector('.ms').textContent='progress_activity';try{out=(await window.kcTranslate(T,to)).out;}catch(e){out=[];}}
  if(!out.some(x=>x)){close();notif('Traduction impossible pour l’instant (connexion ?)','err');return;}
  const n=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim(),N=S.map((x,i)=>[x,out[i]]).filter(([x,t])=>t&&n(t)!==n(x.s));
  if(!N.length){clear();notif(T.join(' ').length<40?`« ${T.join(' ')} » s’écrit pareil. Pour savoir ce que ça veut dire : « Expliquer »`:'C’est déjà dans ta langue','ok');return;}
  clear();
  N.forEach(([x,t])=>{if(!x.w.e.isConnected)return;const m=PH.get(x.w.id)||{};m[x.w.k]=got(x.w).filter(y=>!(y.a<x.b&&y.b>x.a)).concat({a:x.a,b:x.b,s:x.s,t});PH.set(x.w.id,m);paint(x.w);});
}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.ktr-b');if(!b)return;e.stopPropagation();e.preventDefault();const x=b.closest(TXT),w=x&&wh(x),s=b.previousElementSibling;if(w&&s)back(w,[got(w)[+s.dataset.i]]);},true);
/* toute la question est traduite d'un coup (kc-study.js) : on repart du texte d'origine */
window.kcPhraseOff=()=>{D.querySelectorAll('#qq .ktr,#qopts .ktr,#qexpl .ktr').forEach(s=>{const e=s.isConnected&&s.closest(TXT);if(!e)return;const w=wh(e);e.innerHTML=e._ktrO;if(w)PH.delete(w.id);});};
{const go=()=>{const Q=D.getElementById('screen-quiz');if(!Q){setTimeout(go,500);return;}
  new MutationObserver(()=>{if(!PH.size)return;Q.querySelectorAll(TXT).forEach(e=>{if(e.querySelector('.ktr'))return;const w=wh(e);if(w&&got(w).length)paint(w);});}).observe(Q,{childList:true,subtree:true});};go();}
/* Cmd/Ctrl + C : le texte propre (sans « A », « B »… ni noms d'icônes) */
D.addEventListener('copy',e=>{if(!e.clipboardData||el(e.target)&&el(e.target).closest&&el(e.target).closest('input,textarea'))return;const p=picked();if(!p)return;e.clipboardData.setData('text/plain',p.t);e.preventDefault();});
addEventListener('scroll',close,true);addEventListener('resize',close);
D.addEventListener('selectionchange',()=>{if(B&&!picked())close();});
})();
