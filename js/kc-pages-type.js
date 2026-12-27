/* =========================================================
   kc-pages-type.js — les 4 pages « Réviser » pareilles (22 déc. 2026, design de l'utilisateur)
   QCM (kc-page-qcm.js), Annales et PDF (cobalt-plus.js + kc-mes-pdf.js + kc-dossiers-pdf.js), Flashcards (flashcards-cobalt.js),
   Cartes mentales (mindmap.js) écrivent leur page avec les MÊMES briques, ici :
     k178.day({…})   bloc du jour : phrase et bouton ; la barre acquises / en cours / jamais vues est posée en bas de la page (foot, v206)
     k178.fold({…})  carte d'un dossier (en-tête cliquable, « Tout réviser », ⋯, chevron)
     k178.grid(clé, [html…], tout)  4 tuiles par ligne ; au-delà de 12 (4 sur téléphone) → « Afficher les N autres » (kp_k178_more)
     k178.tile({…})  une tuile : aperçu, nom, détail, ⋯ ; k178.ring(p) = l'anneau du pourcentage
     k178.shut(clé) / k178.flip(clé)  dossier fermé ? / ouvrir-fermer (kp_k178_col)
   Doit être chargé AVANT ces pages dans KBoot. Styles : kc-v178.css. Script classique.
   ========================================================= */
(function(){
'use strict';
const D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=k=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:{};}catch(e){return {};}};
const JS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const pl=(n,s,p)=>nf(n)+' '+(n>1?(p||s+'s'):s);
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const small=()=>innerWidth<=640;
const MORE='kp_k178_more',COL='kp_k178_col';
const lvl=p=>p>=70?'hi':p>0?'mi':'no';
const acq=p=>`<span class="k178-p ${lvl(p)}">${p} % acquis</span>`;
const redraw=()=>{const s=D.body.dataset.screen,f={'qcm-hub':window.kcQcmRender,'annales-hub':window.renderAnnalesHub,'pdf-hub':window.renderAnnalesHub,'all-flashcards':window.renderAFCList,mindmap:window.KM&&window.KM.drawHub}[s];if(f){const y=scrollY;f();scrollTo(0,y);}};
let DN=0;
function foot(id,o){
  const d=D.getElementById(id),w=d&&d.closest('.wrap,#km-hub,.screen');if(!w)return;
  w.querySelectorAll('.k178-foot').forEach(x=>x.remove());
  const n=(o.ok||0)+(o.mid||0)+(o.nw||0);if(!n)return;
  const lg=(c,v,t)=>`<span><i class="${c}"></i><b>${nf(v)}</b> <em>${t}${t!=='en cours'&&v>1?'s':''}</em></span>`;
  const f=D.createElement('section');f.className='k178-foot';f.setAttribute('aria-label','Où j’en suis');
  f.innerHTML=`<div class="k178-fh"><h2>Où j’en suis</h2><b>${Math.round((o.ok||0)/n*100)} % acquis</b></div><div class="k178-pg" role="img" aria-label="${o.ok} acquises, ${o.mid} en cours, ${o.nw} jamais vues">${[['m',o.ok],['l',o.mid],['n',o.nw]].filter(x=>x[1]).map(x=>`<i class="${x[0]}" style="flex:${x[1]} 1 0"></i>`).join('')}</div><div class="k178-lg">${lg('m',o.ok,'acquise')}${lg('l',o.mid,'en cours')}${lg('n',o.nw,'jamais vue')}</div>`;
  w.appendChild(f);
}
const K=window.k178={esc,pl,nf,small,acq,redraw,
  shut:k=>!!J(COL)[k],
  flip(k){const o=J(COL);if(o[k])delete o[k];else o[k]=1;JS(COL,o);redraw();},
  ring:p=>`<span class="k178-ring ${lvl(p)}" style="--p:${p}"><i>${p}%</i></span>`,
  sq:(i,c)=>`<span class="k178-sq"${c?` style="--dc:${esc(c)}"`:''}>${ic(i)}</span>`,
  /* v206 : une seule ligne (phrase + bouton). Les chiffres acquises / en cours / jamais vues sont tout en bas de la page (foot) */
  day(o){
    const id='kd'+(++DN);queueMicrotask(()=>foot(id,o));
    return `<section class="k178-day" id="${id}" aria-label="À faire aujourd’hui"><div class="k178-dt"><h2>${o.t}</h2>${o.s?`<p>${o.s}</p>`:''}</div>${o.btn?`<div class="k178-db">${o.btn}</div>`:''}</section>`;
  },
  /* name déjà sans HTML ; meta = HTML ; play, menu, head, sec = attributs HTML */
  fold(o){
    const sys=o.sys;   /* « Sans dossier », « Terminés » : icône grise */
    return `<section class="k178-f${o.open?' open':''}${sys?' sys':''}${o.cls?' '+o.cls:''}"${o.sec?' '+o.sec:''}${o.color?` style="--dc:${esc(o.color)}"`:''}>
      <header class="k178-h${o.hcls?' '+o.hcls:''}" role="button" tabindex="0" aria-expanded="${!!o.open}" ${o.head||''}><span class="k178-sq${sys?' sys':''}">${ic(o.icon||'folder')}</span>
        <div class="k178-ft"><b${sys?'':' translate="no"'}${o.nattr?' '+o.nattr:''}>${esc(o.name)}</b><small><span>${o.meta||''}</span>${o.p!=null?`<span class="k178-sep"> · </span>${acq(o.p)}`:''}</small></div>
        ${o.play?`<button type="button" class="k178-all" ${o.play}>${ic('play_arrow')}Tout réviser</button>`:''}${o.menu?`<button type="button" class="k178-m${o.mcls?' '+o.mcls:''}" ${o.menu} aria-label="Options du dossier" title="Options du dossier">${ic('more_horiz')}</button>`:''}<span class="ms k178-chev" aria-hidden="true">expand_more</span>${o.extra||''}</header>
      ${o.open?`<div class="k178-b"${o.battr?' '+o.battr:''}>${o.play?`<button type="button" class="k178-all k178-allm" ${o.play}>${ic('play_arrow')}Tout réviser</button>`:''}${o.body||''}</div>`:''}</section>`;
  },
  grid(key,arr,all,cls){
    const max=small()?4:12,op=all||!!J(MORE)[key],cut=arr.length>max+1,L=cut&&!op?arr.slice(0,max):arr;
    return `<div class="k178-g${cls?' '+cls:''}">${L.join('')}</div>${cut&&!all?`<button type="button" class="k178-more" data-k178more="${esc(key)}">${op?'Afficher moins':`Afficher les ${arr.length-max} autres`}</button>`:''}`;
  },
  tile:o=>`<div class="k178-tl${o.cls?' '+o.cls:''}" role="button" tabindex="0" ${o.attr||''}>${o.pv||''}<span class="k178-tt"><b title="${esc(o.name)}"><span${o.tr?'':' translate="no"'}>${esc(o.name)}</span>${o.tag||''}</b><small>${o.meta||''}</small>${o.extra||''}</span>${o.acts||''}</div>`,
  mb:(attr,label,cls)=>`<button type="button" class="k178-m${cls?' '+cls:''}" ${attr} aria-label="${label||'Options'}" title="${label||'Options'}">${ic('more_horiz')}</button>`,
  hollow:t=>`<div class="k178-ho">${t}</div>`,
  empty:(i,t,s,btn)=>`<div class="k178-e"><span class="k178-sq">${ic(i)}</span><b>${t}</b><p>${s}</p>${btn||''}</div>`,
  none:()=>K.empty('search_off','Aucun résultat','Essaie un autre mot.')
};
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-k178more]');if(!b)return;e.stopPropagation();const o=J(MORE),k=b.dataset.k178more;if(o[k])delete o[k];else o[k]=1;JS(MORE,o);redraw();},true);
/* clavier : Entrée / Espace sur un dossier ou une tuile = clic */
D.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;if(!t.matches||!t.matches('.k178-h,.k178-tl'))return;e.preventDefault();e.stopImmediatePropagation();t.click();});
/* téléphone ↔ ordinateur : 4 ou 12 tuiles */
let was=small(),t=0;addEventListener('resize',()=>{if(small()===was)return;was=small();clearTimeout(t);t=setTimeout(redraw,150);});
/* gains de fin de séance (cartes mentales, flashcards) */
window.kxGain = function (xp) {
  if (!(xp > 0)) return '';
  const m = xp * (typeof CITY_XP_MONEY !== 'undefined' ? CITY_XP_MONEY : 20);
  return '<div class="kx-gain"><div><span class="ms f">bolt</span><b>+' + nf(xp) + '</b><small>XP gagnée</small></div><button type="button" onclick="showScreen(\'city\')" title="Ouvrir Ma ville"><span class="ms f">toll</span><b>+' + nf(m) + ' §</b><small>pour Ma ville</small></button></div>';
};
})();
