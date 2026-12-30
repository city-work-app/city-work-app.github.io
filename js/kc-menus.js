/* =========================================================
   kc-menus.js — v212 (26 déc. 2026) : MENUS DÉROULANTS AU STYLE DU SITE
   Avant : chaque <select> ouvrait le menu gris du système (« aucun rapport avec le site »).
   - Sur ordinateur (souris, clavier), un <select> ouvre notre liste (.k212-dd) : couleurs du site, coche, groupes, recherche dès 10 choix.
     Le <select> reste dans la page et garde sa valeur : rien à changer dans le code qui le lit (évènements input et change envoyés).
     Au doigt : menu du téléphone. Garder le menu du système : <select data-native>.
   - kcPromptTiles(select, {tiles:[{v,n,d,ic,c}]}) : choix d'une consigne en tuiles, le <select> est caché et suit.
   Chargé au démarrage. Styles : kc-v212.css §2.
   ========================================================= */
(function(){
'use strict';
const D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let O=null,ptr='mouse',typed='',tT=0;   /* O = {s: select, p: liste, on: rang survolé} */
const good=s=>s&&s.tagName==='SELECT'&&!s.multiple&&!(s.size>1)&&!s.disabled&&s.dataset.native==null&&s.options.length;
const phone=()=>typeof kcPhone==='function'?kcPhone():innerWidth<=700;
function close(back){if(!O)return;const {s,p}=O;O=null;p.remove();s.classList.remove('k212-op');s.removeAttribute('aria-expanded');if(back&&s.isConnected)s.focus({preventScroll:true});}
const rows=()=>O?[...O.p.querySelectorAll('li[role=option]')].filter(l=>l.getAttribute('aria-disabled')!=='true'):[];
function mark(li,see){if(!O)return;O.p.querySelectorAll('li.on').forEach(x=>x.classList.remove('on'));if(!li)return;li.classList.add('on');if(see)li.scrollIntoView({block:'nearest'});}
function list(q){
  const s=O.s,k=nrm(q).trim();let h='',n=0;
  const opt=o=>{if(o.hidden)return '';const t=o.textContent.trim();if(k&&!nrm(t).includes(k))return '';n++;const no=o.getAttribute('translate')==='no'||s.getAttribute('translate')==='no';
    return `<li role="option" data-i="${o.index}" aria-selected="${o.index===s.selectedIndex}"${o.disabled?' aria-disabled="true"':''}${no?' translate="no"':''}><span>${esc(t)||'—'}</span>${o.index===s.selectedIndex?'<span class="ms" aria-hidden="true">check</span>':''}</li>`;};
  [...s.children].forEach(c=>{if(c.tagName==='OPTGROUP'){const g=[...c.children].map(opt).join('');if(g)h+=`<li class="g" role="presentation">${esc(c.label)}</li>`+g;}else if(c.tagName==='OPTION')h+=opt(c);});
  O.p.querySelector('ul').innerHTML=n?h:'<li class="e">Aucun choix avec ce mot</li>';
  mark(O.p.querySelector('[aria-selected=true]')||rows()[0],true);
}
function place(){
  if(!O)return;const r=O.s.getBoundingClientRect(),p=O.p,vh=innerHeight,below=vh-r.bottom-14,above=r.top-14;
  p.style.minWidth=Math.max(180,r.width)+'px';p.style.maxWidth=Math.max(r.width,Math.min(420,innerWidth-16))+'px';p.style.maxHeight='none';
  const h=p.offsetHeight,up=below<Math.min(h,260)&&above>below;p.style.maxHeight=Math.max(140,Math.min(440,up?above:below))+'px';
  const H=p.offsetHeight,W=p.offsetWidth;p.style.left=Math.max(8,Math.min(innerWidth-W-8,r.left))+'px';p.style.top=(up?r.top-6-H:r.bottom+6)+'px';
}
function open(s){
  if(O&&O.s===s){close(true);return;}close();
  const p=D.createElement('div');p.className='k212-dd';const find=s.options.length>9;
  p.innerHTML=`${find?'<div class="k212-dd-q"><span class="ms" aria-hidden="true">search</span><input type="text" placeholder="Chercher" aria-label="Chercher" autocomplete="off" spellcheck="false"></div>':''}<ul role="listbox" aria-label="${esc(s.getAttribute('aria-label')||(s.labels&&s.labels[0]?s.labels[0].textContent.trim():''))}"></ul>`;
  O={s,p};D.body.appendChild(p);s.classList.add('k212-op');s.setAttribute('aria-expanded','true');list('');place();
  const x=p.querySelector('[aria-selected=true]');if(x)x.scrollIntoView({block:'nearest'});
  if(find){const i=p.querySelector('input');i.addEventListener('input',()=>{list(i.value);place();});i.focus({preventScroll:true});}else s.focus({preventScroll:true});
}
function pick(li){
  if(!O||!li||li.getAttribute('aria-disabled')==='true'||li.dataset.i==null)return;const s=O.s,i=+li.dataset.i,ch=s.selectedIndex!==i;close(true);
  if(ch){s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));}
}
/* « window » en premier : un clic dans la liste ne doit fermer aucune fenêtre du site */
addEventListener('pointerdown',e=>{ptr=e.pointerType||'mouse';if(O&&O.p.contains(e.target))e.stopImmediatePropagation();else if(O&&e.target!==O.s)close();},true);
addEventListener('mousedown',e=>{
  if(O&&O.p.contains(e.target)){e.stopImmediatePropagation();if(e.target.tagName!=='INPUT')e.preventDefault();return;}
  const s=e.target&&e.target.closest?e.target.closest('select'):null;if(e.button||!good(s)||ptr==='touch'||phone())return;
  e.preventDefault();open(s);
},true);
['pointerup','mouseup','click','dblclick','contextmenu','focusin'].forEach(t=>addEventListener(t,e=>{if(!O||!O.p.contains(e.target))return;e.stopImmediatePropagation();if(t==='click')pick(e.target.closest('li[role=option]'));},true));
addEventListener('mousemove',e=>{if(!O||!O.p.contains(e.target))return;const li=e.target.closest('li[role=option]');if(li&&!li.classList.contains('on'))mark(li);},{passive:true,capture:true});
addEventListener('keydown',e=>{
  if(!O){const s=D.activeElement;if(good(s)&&!phone()&&(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'||e.key==='ArrowUp')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();e.stopImmediatePropagation();open(s);}return;}
  const R=rows(),i=R.findIndex(x=>x.classList.contains('on')),k=e.key;
  if(k==='Tab'){close(true);return;}
  e.stopImmediatePropagation();
  if(k==='Escape'){e.preventDefault();close(true);}
  else if(k==='Enter'){e.preventDefault();pick(R[i]);}
  else if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();mark(R[(i+(k==='ArrowDown'?1:-1)+R.length)%R.length],true);}
  else if(k==='Home'||k==='End'){if(D.activeElement.tagName!=='INPUT'){e.preventDefault();mark(R[k==='Home'?0:R.length-1],true);}}
  else if(!O.p.querySelector('input')){if(k===' '&&!typed){e.preventDefault();pick(R[i]);}else if(k.length===1&&!e.metaKey&&!e.ctrlKey){e.preventDefault();clearTimeout(tT);typed+=nrm(k);tT=setTimeout(()=>{typed='';},700);mark(R.find(x=>nrm(x.textContent).trim().startsWith(typed)),true);}}
},true);
addEventListener('scroll',e=>{if(O&&!(e.target.nodeType===1&&O.p.contains(e.target)))close();},{passive:true,capture:true});
addEventListener('resize',()=>close());addEventListener('blur',()=>close());

/* ───────── Une consigne = une tuile ───────── */
const KW=[[/surlign|highlight/,'ink_highlighter','#F2A51E'],[/annale|examen|sujet/,'history_edu','#8E62F2'],[/compren|expli/,'lightbulb','#E8603C'],[/flash|carte.*(recto|verso)/,'style','#17A9C4'],[/mental|mind/,'account_tree','#22B07D'],[/fiche|resum/,'description','#17A9C4'],[/cas |clini/,'stethoscope','#E0558F'],[/cours/,'menu_book','#4F7BFF'],[/qcm|question|quiz/,'quiz','#22B07D']];
window.kcPromptTiles=function(sel,o){
  if(!sel)return;o=o||{};const P=(function(){try{return typeof prompts!=='undefined'&&Array.isArray(prompts)?prompts:[];}catch(e){return [];}})();
  const old=sel._k212;if(old)old.remove();
  const L=[...sel.options].map(op=>{const p=P.find(x=>String(x.id||x.name)===op.value),cw=!p,t=nrm(op.textContent),k=cw?['','verified','var(--kc-primary)']:KW.find(x=>x[0].test(t))||['','edit_note','#7687A3'];
    return {v:op.value,n:cw?'Consigne de City Work':op.textContent.trim(),ic:k[1],c:k[2],cw,d:cw?'Prête à l’emploi, et tu peux la régler':p.k2?'Faite au Studio':'Écrite par toi'};});
  /* v231 : deux groupes séparés, « Mes consignes » (les miennes) et « Consigne du site » (réglable) */
  const cur=()=>sel.value,mine=L.filter(x=>!x.cw),site=L.filter(x=>x.cw),box=D.createElement('div');box.className='k212-pw k231-pw';let all=mine.length<=6;
  const tile=x=>`<button type="button" role="radio" aria-checked="${x.v===cur()}" data-v="${esc(x.v)}" style="--c:${x.c}"><span class="ms" aria-hidden="true">${x.ic}</span><b${x.cw?'':' translate="no"'}>${esc(x.n)}</b><small>${x.d}</small></button>`;
  const draw=()=>{const S=all?mine:mine.filter((x,i)=>i<5||x.v===cur()),on=site.some(x=>x.v===cur());
    box.innerHTML=`<section><div class="k212-pl"><span><i class="ms" aria-hidden="true">person</i>Mes consignes</span><button type="button" class="k212-nl" data-st>${mine.length?'Gérer':'Ouvrir le Studio'}</button></div>${mine.length?`<div class="k212-pp" role="radiogroup" aria-label="Mes consignes">${S.map(tile).join('')}</div>${all?'':`<button type="button" class="k212-nl" data-all>Voir les ${mine.length-S.length} autres</button>`}`:'<p class="k231-p0">Aucune pour l’instant. Écris les tiennes dans le Studio de consignes.</p>'}</section>
      <section><div class="k212-pl"><span><i class="ms" aria-hidden="true">public</i>Consigne du site</span></div><div class="k212-pp k231-ps" role="radiogroup" aria-label="Consigne du site">${site.map(tile).join('')}</div>${on&&window.kcSiteCw?'<div></div>':''}</section>`;
    const pn=box.querySelector('section:last-child>div:last-child');if(on&&window.kcSiteCw)window.kcSiteCw.panel(pn);};
  draw();
  box.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(e.target.closest('[data-all]')){all=true;draw();return;}
    if(e.target.closest('[data-st]')){const x=box.closest('.kc-dlg-bg,.k96-bg,[role=dialog]'),c=x&&x.querySelector('[data-x],.kc-dlg-x,[aria-label="Fermer"]');if(c)c.click();setTimeout(()=>{if(typeof showScreen==='function')showScreen('prompts');},220);return;}
    if(!b||b.dataset.v===cur())return;sel.value=b.dataset.v;draw();sel.dispatchEvent(new Event('change',{bubbles:true}));const f=box.querySelector('.k212-pp [aria-checked=true]');if(f&&box.isConnected)f.focus({preventScroll:true});});
  box.addEventListener('keydown',e=>{if(!/^Arrow/.test(e.key))return;const B=[...box.querySelectorAll('[data-v]')],i=B.indexOf(D.activeElement);if(i<0)return;e.preventDefault();e.stopPropagation();B[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+B.length)%B.length].focus();});
  const row=o.row||sel;row.style.display='none';row.insertAdjacentElement('afterend',box);sel._k212=box;return box;
};
})();
