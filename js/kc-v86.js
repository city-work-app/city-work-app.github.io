/* =========================================================
   kc-v86.js — v86 (25 nov. 2026) : PETITES AMÉLIORATIONS
   1. Infobulles des graphiques : au survol, tout de suite (pas l'infobulle lente du navigateur), sur toute la hauteur
      de la colonne (même les jours à 0) ; courbe des statistiques : ligne verticale + bulle « date : % (n questions) ».
   2. Pomodoro : résumé des durées sous le minuteur (#pomo-cust-sum) + bouton « Personnaliser mes durées ».
   3. Changer d'école / de filière / de promo : kcEditSchool() (bouton ✎ sur « Mon école » du classement, vitrine).
   4. Télécommande Spotify : la barre de progression se glisse à la souris / au doigt (avant : clic seulement).
   5. Classe html.kc-fx quand un fond d'écran ou des particules de saison sont visibles (lisibilité, voir kc-v86.css).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

/* ───────── 1. Infobulles ───────── */
const TIP_SEL='.kh-act-col,.ks2-slot,.ks2-heat i,.ks2-hm i,.cty-gzs-b>div,.kpl-day,[data-ktip]';
let tipEl=null;
function tip(){if(!tipEl){tipEl=document.createElement('div');tipEl.id='kc-tip';tipEl.className='kc-tip';document.body.appendChild(tipEl);}return tipEl;}
function showTip(txt,x,y){const t=tip();t.textContent=txt;t.classList.add('on');const w=t.offsetWidth,h=t.offsetHeight;
  t.style.left=Math.round(Math.max(6,Math.min(innerWidth-w-6,x-w/2)))+'px';t.style.top=Math.round(y-h-12<6?y+18:y-h-12)+'px';}
function hideTip(){if(tipEl)tipEl.classList.remove('on');if(typeof PIN!=='undefined'&&PIN){PIN.classList.remove('sel');PIN=null;}}
document.addEventListener('pointerover',e=>{
  const el=e.target.closest&&e.target.closest(TIP_SEL);if(!el)return;
  if(el.hasAttribute('title')){el.dataset.ktip=el.getAttribute('title');el.removeAttribute('title');}
});
document.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const svg=e.target.closest&&e.target.closest('svg.ks2-svg');
  if(svg){curve(svg,e);return;}
  const el=e.target.closest&&e.target.closest(TIP_SEL);
  if(el&&el.classList.contains('kh-act-col')){   /* v88 : barres de l'accueil → au survol (et toujours au clic) */
    if(PIN===el)return;if(PIN)PIN.classList.remove('sel');PIN=el;el.classList.add('sel');
    const bar=el.querySelector('.kh-act-bar'),hb=bar&&bar.offsetHeight>2,r=(hb?bar:el).getBoundingClientRect();
    showTip(el.dataset.ktip||el.getAttribute('title')||'',r.left+r.width/2,hb?r.top:r.bottom-24);return;}
  if(PIN&&PIN.classList.contains('kh-act-col')&&!(el&&el.dataset.ktip)){PIN.classList.remove('sel');PIN=null;tipEl&&tipEl.classList.remove('on');return;}
  if(el&&el.dataset.ktip)showTip(el.dataset.ktip,e.clientX,e.clientY);else if(!PIN)hideTip();
},{passive:true});
/* v87 (26 nov. 2026) : graphique « Activité » de l'accueil → on CLIQUE sur une barre pour voir le nombre de questions du jour */
let PIN=null;
document.addEventListener('click',e=>{
  const col=e.target.closest&&e.target.closest('.kh-act-col');
  document.querySelectorAll('.kh-act-col.sel').forEach(c=>{if(c!==col)c.classList.remove('sel');});
  if(!col){if(PIN){PIN=null;hideTip();}return;}
  if(col.hasAttribute('title')){col.dataset.ktip=col.getAttribute('title');col.removeAttribute('title');}
  if(PIN===col){if(matchMedia('(hover:hover)').matches)return;PIN=null;col.classList.remove('sel');hideTip();return;}
  PIN=col;col.classList.add('sel');
  const bar=col.querySelector('.kh-act-bar'),r=(bar&&bar.offsetHeight>2?bar:col).getBoundingClientRect();
  setTimeout(()=>showTip(col.dataset.ktip||'',r.left+r.width/2,bar&&bar.offsetHeight>2?r.top:col.getBoundingClientRect().bottom-24),0);
});
document.addEventListener('pointerleave',hideTip);
document.addEventListener('pointerdown',hideTip,true);
new MutationObserver(hideTip).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
document.addEventListener('scroll',hideTip,true);
/* courbe : le point le plus proche de la souris */
function curve(svg,e){
  const dots=[...svg.querySelectorAll('circle.ks2-dot')];if(!dots.length)return hideTip();
  const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const m=svg.getScreenCTM();if(!m)return;const p=pt.matrixTransform(m.inverse());
  let best=null,bd=1e9;dots.forEach(d=>{const dx=Math.abs(+d.getAttribute('cx')-p.x);if(dx<bd){bd=dx;best=d;}});
  dots.forEach(d=>d.classList.toggle('on',d===best));
  let ln=svg.querySelector('.kc-cross');if(!ln){ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('class','kc-cross');svg.insertBefore(ln,svg.firstChild);}
  const cx=best.getAttribute('cx'),vb=svg.viewBox.baseVal;ln.setAttribute('x1',cx);ln.setAttribute('x2',cx);ln.setAttribute('y1',0);ln.setAttribute('y2',vb?vb.height-20:180);
  const t=best.querySelector('title');let txt=best.dataset.ktip||(t?t.textContent:'');if(t&&!best.dataset.ktip){best.dataset.ktip=txt;t.remove();}
  const r=best.getBoundingClientRect();showTip(txt,r.left+r.width/2,r.top);
}
document.addEventListener('pointerout',e=>{const svg=e.target.closest&&e.target.closest('svg.ks2-svg');if(svg&&!svg.contains(e.relatedTarget)){hideTip();svg.querySelectorAll('circle.ks2-dot.on').forEach(d=>d.classList.remove('on'));const l=svg.querySelector('.kc-cross');if(l)l.remove();}});

/* ───────── 2. Pomodoro : résumé des durées ───────── */
function pomoSum(){
  const el=$('pomo-cust-sum');if(!el)return;
  let c=null;try{c=window._Pomo&&window._Pomo._cfg?window._Pomo._cfg():null;}catch(e){}
  if(!c){const w=($('pomo-t-work')||{}).textContent||'25 min',s=($('pomo-t-short')||{}).textContent||'5 min';el.textContent=`${w} de travail · ${s} de pause`;return;}
  el.textContent=`${c.w} min de travail · ${c.s} min de pause · grande pause ${c.l} min toutes les ${c.n} séances`;
  const set=$('pomo-set'),b=$('pomo-cust');if(b&&set){b.classList.toggle('open',!set.hidden);b.querySelector('.kpm-cust-chev').textContent=set.hidden?'expand_more':'expand_less';}
}
document.addEventListener('click',e=>{if(e.target.closest('#modal-pomodoro'))setTimeout(pomoSum,40);},true);
(function hookPomo(){const P=window._Pomo;if(!P||!P._setCfg){setTimeout(hookPomo,500);return;}if(P._setCfg._kc)return;const o=P._setCfg;P._setCfg=function(){const r=o.apply(this,arguments);setTimeout(pomoSum,20);return r;};P._setCfg._kc=1;
  const os=P.show;if(typeof os==='function'){P.show=function(){const r=os.apply(this,arguments);setTimeout(pomoSum,30);return r;};}pomoSum();})();

/* ───────── 3. Changer d'école ───────── */
window.kcEditSchool=function(){
  if(typeof window.kcDlg!=='function')return;
  const P=window.KC_PROFS||{},cur=LS('kp_prof','').replace(/"/g,'');
  const opts=Object.keys(P).map(k=>`<option value="${k}"${k===cur?' selected':''}>${esc(P[k].n)}</option>`).join('');
  window.kcDlg({title:'Mon école et ma filière',sub:'Tu peux les changer quand tu veux : tes amis et le classement « Mon école » suivent',icon:'apartment',
    body:`<div class="kc-sch">
      ${opts?`<label><span>Filière</span><select class="fi" id="kcs-prof">${opts}</select></label>`:''}
      <label><span>École / fac</span><input class="fi" id="kcs-school" maxlength="60" placeholder="ex : Université Lyon 3" value="${esc(LS('kp_school',''))}"></label>
      <label><span>Année / promo <em>facultatif</em></span><input class="fi" id="kcs-promo" maxlength="24" placeholder="ex : K2, 2e année" value="${esc(LS('kp_promo',''))}"></label>
      <small>Astuce : écris le nom de l’école comme tes camarades (ex : « IFMK Lyon ») pour vous retrouver dans le même classement.</small></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',
    onOpen:bg=>setTimeout(()=>{const i=bg.querySelector('#kcs-school');if(i)i.focus();},60),
    onOk:bg=>{
      const root=(bg&&bg.querySelector)?bg:document;
      const sc=(root.querySelector('#kcs-school')||{}).value,pr=(root.querySelector('#kcs-promo')||{}).value,pf=(root.querySelector('#kcs-prof')||{}).value;
      SS('kp_school',String(sc||'').trim());SS('kp_promo',String(pr||'').trim());
      if(pf&&pf!==cur){if(typeof window.kcSetProf==='function')window.kcSetProf(pf);else SS('kp_prof',pf);}
      try{if(typeof socialPushProfile==='function')socialPushProfile(true);}catch(e){}
      try{if(typeof _socialRenderLB==='function')_socialRenderLB();}catch(e){}
      try{if(typeof renderHome==='function'&&document.body.dataset.screen==='home')renderHome();}catch(e){}
      notify('École enregistrée','ok');
    }});
};

/* ───────── 4. Télécommande Spotify : glisser la barre ───────── */
document.addEventListener('pointerdown',e=>{
  const tr=e.target.closest&&e.target.closest('#sp-seek-track');if(!tr||typeof window.spSeekTo!=='function')return;
  e.preventDefault();tr.setPointerCapture&&tr.setPointerCapture(e.pointerId);tr.classList.add('drag');
  const fill=$('sp-seek-fill'),th=$('sp-seek-thumb');
  const frac=ev=>{const r=tr.getBoundingClientRect();return Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width));};
  const paint=f=>{if(fill)fill.style.width=(f*100)+'%';if(th)th.style.left=(f*100)+'%';};
  let f=frac(e);paint(f);
  const mv=ev=>{f=frac(ev);paint(f);};
  const up=()=>{tr.removeEventListener('pointermove',mv);tr.classList.remove('drag');window.spSeekTo(f);};
  tr.addEventListener('pointermove',mv);tr.addEventListener('pointerup',up,{once:true});tr.addEventListener('pointercancel',up,{once:true});
},true);
/* le clic d'origine (spSeekClick) ne doit pas envoyer une 2e fois */
(function rmClick(){const t=$('sp-seek-track');if(t)t.removeAttribute('onclick');else setTimeout(rmClick,800);})();

/* ───────── 5. Lisibilité sur fond d'écran ───────── */
function fx(){const h=document.documentElement;h.classList.toggle('kc-fx',h.classList.contains('kc-wp')||!!document.getElementById('kc-season'));}
new MutationObserver(fx).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-fest']});
new MutationObserver(fx).observe(document.body,{childList:true});
fx();
})();
