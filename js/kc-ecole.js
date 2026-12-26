/* =========================================================
   kc-ecole.js — v205 (26 déc. 2026) : École et année à CHOISIR dans une liste (avant : n'importe quel texte passait).
   - Vaut pour tous les champs de SCH (école) et ANN (année), où qu'ils soient créés : rien à brancher (délégation).
     Le champ reste un <input> : son .value est toujours une école de la liste, l'ancienne valeur, ou vide.
   - Listes : data/ecoles-fr.js, ecoles-monde.js, lycees.js (outils/ecoles.py), chargées au premier clic seulement.
   - Pas trouvée → « Demander l'ajout » : message au responsable (report_content, comme « Nous contacter »).
   - kcSchoolPick() → promesse (nom choisi ou null) : petite fenêtre, utilisée par le Drive commun et le classement.
   ========================================================= */
(function(){
'use strict';
const SCH=new Set(['kob-school','kob-set-school','kcs-school','au-school','ecp-school']);
const ANN=new Set(['kob-promo','kob-set-promo','kcs-promo','au-promo','id-promo','mg-promo','pe-promo']);
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
const kind=el=>el&&el.id?(SCH.has(el.id)?'s':ANN.has(el.id)?'a':''):'';
const prof=()=>{const s=document.getElementById('kcs-prof')||document.getElementById('au-prof');return (s&&s.offsetParent?s.value:LS('kp_prof','')).replace(/"/g,'');};

/* ───────── Années ───────── */
const LIC=[['L1','Licence 1'],['L2','Licence 2'],['L3','Licence 3'],['M1','Master 1'],['M2','Master 2']];
const PAS=[['PASS','Parcours santé'],['L.AS','Licence accès santé']];
const YEARS={
  kine:[...PAS,['K1','1re année de kiné'],['K2','2e année de kiné'],['K3','3e année de kiné'],['K4','4e année de kiné']],
  med:[...PAS,['P2','2e année'],['P3','3e année'],['D1','4e année'],['D2','5e année'],['D3','6e année'],['Interne','']],
  dent:[...PAS,['P2','2e année'],['P3','3e année'],['D1','4e année'],['D2','5e année'],['T1','6e année'],['Interne','']],
  pharma:[...PAS,['P2','2e année'],['P3','3e année'],['P4','4e année'],['P5','5e année'],['P6','6e année'],['Interne','']],
  sf:[...PAS,['Ma2','2e année'],['Ma3','3e année'],['Ma4','4e année'],['Ma5','5e année'],['Ma6','6e année']],
  inf:[['IFSI 1','1re année'],['IFSI 2','2e année'],['IFSI 3','3e année'],['Spécialisation','IBODE, IADE, puériculture']],
  veto:[['Prépa BCPST',''],['A1','1re année'],['A2','2e année'],['A3','3e année'],['A4','4e année'],['A5','5e année'],['A6','6e année']],
  prepa:[['Maths sup','1re année'],['Maths spé','2e année'],['5/2','3e année'],['BCPST 1',''],['BCPST 2',''],['ECG 1',''],['ECG 2',''],['Hypokhâgne',''],['Khâgne','']],
  info:[['BUT 1',''],['BUT 2',''],['BUT 3',''],...LIC,['ING1','École d’ingénieurs'],['ING2',''],['ING3','']],
  sciences:[...LIC,['ING1','École d’ingénieurs'],['ING2',''],['ING3','']],
  lycee:[['Seconde',''],['Première',''],['Terminale',''],['CAP 1',''],['CAP 2','']]
};
const GEN=[['1re année',''],['2e année',''],['3e année',''],['4e année',''],['5e année',''],['6e année',''],...LIC,['BTS 1',''],['BTS 2',''],['BUT 1',''],['BUT 2',''],['BUT 3',''],['Doctorat',''],['Année de césure',''],['Reprise d’études',''],['Diplômé·e','']];
const yearList=()=>{const a=YEARS[prof()]||LIC,k=new Set(a.map(x=>norm(x[0])));return {a,b:GEN.filter(x=>!k.has(norm(x[0])))};};
const yearFind=v=>{const n=norm(v);if(!n)return '';const L=yearList(),all=[...L.a,...L.b,...Object.values(YEARS).flat()];const r=all.find(x=>norm(x[0])===n)||all.find(x=>x[1]&&norm(x[1])===n);return r?r[0]:'';};

/* ───────── Écoles ───────── */
const FILES={fr:'data/ecoles-fr.js?v=1',monde:'data/ecoles-monde.js?v=1',lycee:'data/lycees.js?v=1'};
const wait={};let IDX={};
function need(k){return wait[k]||(wait[k]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=FILES[k];s.async=true;s.onload=()=>{build(k);ok();};s.onerror=()=>{delete wait[k];s.remove();no(new Error('liste'));};document.head.appendChild(s);}));}
function build(k){
  IDX[k]=String((window.KC_ECOLES||{})[k]||'').split('\n').map(l=>{const [n,m,v,t]=l.split('|');return {n,v:v||'',t:t||'',k,h:' '+norm(n+' '+m+' '+v)+' ',q:norm(n)};});
  try{window.KC_ECOLES[k]='';}catch(e){}
}
const ISLY=()=>/^(lycee|prepa)$/.test(prof());
const TYP={kine:'k',inf:'n',med:'u',dent:'u',pharma:'u',sf:'s',veto:'v',eco:'c',info:'i'};
const all=()=>[...(IDX.fr||[]),...(IDX.monde||[]),...(IDX.lycee||[])];
let CN=null;const country=c=>{if(!/^[A-Z]{2}$/.test(c))return '';try{CN=CN||new Intl.DisplayNames(['fr'],{type:'region'});return CN.of(c);}catch(e){return c;}};
const NEAR={BE:3,CH:3,LU:3,ES:2,CA:2,MA:2,DZ:2,TN:2,PT:1,RO:1,LB:1,SN:1};
function search(q){
  const w=norm(q).split(' ').filter(Boolean),ty=TYP[prof()]||'u',ly=ISLY();
  if(!w.length){const L=IDX.fr||[];
    if(ly&&IDX.lycee&&prof()==='lycee')return IDX.lycee.slice(0,40);
    return (ty==='k'?L.filter(x=>x.t==='k'&&/^(ifmk|ecole)/.test(x.q)):L.filter(x=>x.t===ty&&(ty!=='u'||/^(universite|lyon|sorbonne|aix)/.test(x.q)))).slice(0,60);}
  const out=[],s=w.join(' ');
  for(const x of all()){
    let ok=true;for(const p of w)if(!x.h.includes(' '+p)){ok=false;break;}
    if(!ok)continue;
    let r=x.k==='fr'?20:x.k==='monde'?(NEAR[x.t]||0)*3:(ly?24:2);
    if(x.q===s)r+=100;else if(x.q.startsWith(s))r+=26;else if(x.q.includes(s))r+=12;
    if(x.t===ty)r+=16;if(/^universi/.test(x.q))r+=10;
    r-=x.q.length/14;out.push([r,x]);
  }
  return out.sort((a,b)=>b[0]-a[0]).slice(0,40).map(x=>x[1]);
}
const schoolFind=v=>{const n=norm(v);if(!n)return '';const r=all().find(x=>x.q===n);return r?r.n:'';};

/* ───────── Liste déroulante ───────── */
let P=null;   /* {el,k,box,i,rows} */
function close(){if(!P)return;const b=P.box;P=null;b.classList.remove('open');setTimeout(()=>b.remove(),130);}
function place(){
  if(!P)return;const r=P.el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight){close();return;}
  const b=P.box,vh=window.visualViewport?visualViewport.height:innerHeight,up=vh-r.bottom<230&&r.top>vh-r.bottom,h=Math.min(320,(up?r.top:vh-r.bottom)-14);
  const w=Math.max(r.width,Math.min(300,innerWidth-24));
  b.style.width=w+'px';b.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left))+'px';b.style.maxHeight=Math.max(150,h)+'px';
  b.style.top=up?'auto':r.bottom+6+'px';b.style.bottom=up?innerHeight-r.top+6+'px':'auto';b.classList.toggle('up',up);
}
const row=(v,a,b,on)=>`<button type="button" class="eco-r${on?' on':''}" data-v="${esc(v)}" role="option" tabindex="-1"><span translate="no">${esc(a)}</span>${b?`<small>${esc(b)}</small>`:''}<span class="ms">check</span></button>`;
function draw(q){
  if(!P)return;const cur=norm(P.el._ecoOk),b=P.box;let h='';
  if(P.k==='a'){
    const L=yearList(),n=norm(q),f=x=>!n||norm(x[0]).startsWith(n)||(' '+norm(x[1])).includes(' '+n);
    const A=L.a.filter(f),B=L.b.filter(f),one=x=>row(x[0],x[0],x[1],norm(x[0])===cur);
    h=(A.length?`<div class="eco-g">Ma filière</div>${A.map(one).join('')}`:'')+(B.length?`<div class="eco-g">Autres études</div>${B.map(one).join('')}`:'');
    if(!h)h='<div class="eco-0">Aucune année de ce nom : efface le texte pour voir toute la liste.</div>';
  }else if(!IDX.fr&&!P.err)h='<div class="eco-0"><i class="eco-sp"></i>Chargement de la liste des écoles…</div>';
  else if(P.err)h='<div class="eco-0">La liste n’a pas pu être chargée : vérifie ta connexion, puis réessaie.</div>';
  else{
    const L=search(q);
    h=(norm(q)?'':`<div class="eco-g">Suggestions · écris le nom ou la ville</div>`)+L.map(x=>row(x.n,x.n,[x.v,x.k==='monde'?country(x.t):x.k==='lycee'?'Lycée':''].filter(Boolean).join(' · '),x.q===cur)).join('');
    if(!L.length)h='<div class="eco-0"><b>Aucune école trouvée</b>Essaie la ville, le sigle (IFMK, IUT…) ou le nom complet.</div>';
    if(norm(q).length>2)h+=`<button type="button" class="eco-add" data-add><span class="ms">add_business</span><span>Mon école n’est pas dans la liste<small>Demander son ajout</small></span></button>`;
  }
  b.innerHTML=h;b.scrollTop=0;P.i=-1;
  const on=!norm(q)&&b.querySelector('.eco-r.on');if(on)b.scrollTop=on.offsetTop-60;
  place();
}
function open(el,q){
  const k=kind(el);if(!k)return;
  if(P&&P.el===el){draw(q);return;}
  close();
  const box=document.createElement('div');box.className='eco-pop';box.setAttribute('role','listbox');document.body.appendChild(box);
  P={el,k,box,i:-1};draw(q);requestAnimationFrame(()=>box.classList.add('open'));
  box.addEventListener('pointerdown',e=>e.preventDefault());
  box.addEventListener('mousedown',e=>e.preventDefault());
  box.addEventListener('click',e=>{
    const r=e.target.closest('.eco-r');if(r){choose(el,r.dataset.v);return;}
    if(e.target.closest('[data-add]'))ask(el,el.value);
  });
  if(k==='s'){
    const me=P,go=()=>{if(P===me)draw(el._ecoTyped?el.value:'');};
    Promise.all([need('fr'),need('monde')]).then(go,()=>{me.err=1;go();});
    if(ISLY())need('lycee').then(go,()=>{});
  }
}
function choose(el,v){
  el.value=v;el._ecoOk=v;el._ecoTyped=false;close();
  el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
}
/* texte tapé sans choisir : le nom exact est accepté, le reste redevient la dernière valeur juste */
function fix(el){
  if(!el._ecoTyped)return true;
  const v=el.value.trim(),k=kind(el);el._ecoTyped=false;
  if(!v){el._ecoOk='';el.value='';return true;}
  const f=k==='a'?yearFind(v):schoolFind(v);
  if(f){el.value=f;el._ecoOk=f;return true;}
  el.value=el._ecoOk||'';
  el.classList.remove('eco-bad');void el.offsetWidth;el.classList.add('eco-bad');setTimeout(()=>el.classList.remove('eco-bad'),600);
  if(typeof showNotif==='function')showNotif(k==='a'?'Choisis ton année dans la liste':'Choisis ton école dans la liste','info');
  return false;
}
function ask(el,txt){
  close();el.value=el._ecoOk||'';el._ecoTyped=false;
  if(typeof kcPrompt!=='function')return;
  Promise.resolve(kcPrompt('Quelle école faut-il ajouter ?',String(txt||'').trim(),{icon:'add_business',sub:'Écris le nom complet et la ville : elle sera ajoutée à la liste.'})).then(v=>{
    v=String(v||'').trim();if(v.length<3)return;
    const K=window.kcLegalKit;if(!K||!K.rpc)return;
    K.rpc('report_content',{p_kind:'contact',p_target:null,p_reason:'other',p_details:'[École à ajouter] '+v.slice(0,200)+(prof()?' (filière : '+prof()+')':''),p_contact:''})
      .then(()=>showNotif('Merci ! Ton école sera ajoutée bientôt','ok'),()=>showNotif('Envoi impossible : vérifie ta connexion','err'));
  });
}
document.addEventListener('focusin',e=>{
  const el=e.target,k=kind(el);if(!k){if(P&&!P.box.contains(el))close();return;}
  if(el._ecoOk==null){el._ecoOk=el.value.trim();el.setAttribute('autocomplete','off');el.setAttribute('role','combobox');el.setAttribute('spellcheck','false');}
  else if(!el._ecoTyped&&el.value.trim()!==el._ecoOk)el._ecoOk=el.value.trim();   /* rempli par le site (loadIdentity…) */
  setTimeout(()=>{if(document.activeElement===el&&!el._ecoTyped){try{el.select();}catch(x){}open(el,'');}},0);
});
document.addEventListener('click',e=>{const el=e.target;if(kind(el)&&!P&&document.activeElement===el)open(el,'');});
document.addEventListener('input',e=>{const el=e.target;if(!kind(el)||!e.isTrusted)return;el._ecoTyped=true;open(el,el.value);},true);
/* avant tous les « change » du site : ils n'enregistrent que des valeurs de la liste */
window.addEventListener('change',e=>{if(kind(e.target)&&e.isTrusted)fix(e.target);},true);
document.addEventListener('focusout',e=>{const el=e.target;if(!kind(el))return;fix(el);setTimeout(()=>{if(P&&P.el===el&&document.activeElement!==el)close();},0);},true);
window.addEventListener('keydown',e=>{
  const el=e.target;if(!kind(el))return;
  if(e.key==='Escape'){if(P){e.preventDefault();e.stopPropagation();fix(el);close();}return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();e.stopPropagation();if(!P){open(el,'');return;}
    const R=[...P.box.querySelectorAll('.eco-r,.eco-add')];if(!R.length)return;
    P.i=(P.i+(e.key==='ArrowDown'?1:-1)+R.length)%R.length;R.forEach((r,i)=>r.classList.toggle('cur',i===P.i));R[P.i].scrollIntoView({block:'nearest'});return;}
  if(e.key==='Enter'){
    if(P&&(P.i>=0||el._ecoTyped)){const R=[...P.box.querySelectorAll('.eco-r,.eco-add')],r=R[Math.max(0,P.i)];e.preventDefault();e.stopPropagation();if(r)r.click();return;}
    if(!fix(el)){e.preventDefault();e.stopPropagation();}else close();}
},true);
addEventListener('scroll',e=>{if(P&&!P.box.contains(e.target))place();},true);
addEventListener('resize',place);
document.addEventListener('change',e=>{if(e.target.id==='kcs-prof'||e.target.id==='au-prof')close();});

window.kcSchoolPick=function(){return new Promise(res=>{
  let v=null;
  window.kcDlg({title:'Ton école ou ta fac',sub:'Cherche-la par son nom, son sigle ou sa ville',icon:'apartment',
    body:`<div class="kc-sch"><label><span>École / fac</span><input class="fi" id="ecp-school" maxlength="60" placeholder="Chercher ton école" value="${esc(LS('kp_school',''))}"></label></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',
    onOpen:bg=>setTimeout(()=>{const i=bg.querySelector('#ecp-school');if(i)i.focus();},80),
    onOk:bg=>{v=bg.querySelector('#ecp-school').value.trim();},onClose:()=>res(v||null)});
});};
window.kcEcoSearch=async function(q){await need('fr');await need('monde');return search(q).map(x=>x.n);};   /* bancs d'essai */
})();
