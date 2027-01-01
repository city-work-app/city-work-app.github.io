/* ═══════════════════════════════════════════════════════════════════════════
   kc-minuteur.js — v231 (30 déc. 2026) : le minuteur du QCM se règle (clic dessus)
     - « Temps passé » (comme avant) ou « Compte à rebours » avec sa durée ; le choix est gardé pour les prochains QCM (kp_qtm = {m:'up'|'down', d:minutes}) ;
     - « Remettre à 0 » ; seul l'affichage repart de zéro, la vraie durée de la séance (résultats, statistiques) n'est pas touchée ;
     - bouton Pomodoro (#kq-pomo-btn), caché au départ : à ajouter avec « Modifier la barre du haut » (kc-qcm-confort.js, QO 'pomo', kp_qbar_pomo).
   content.js appelle kcTm(élément, secondes écoulées) chaque seconde ; session.tm = {z: départ du compte à rebours en cours, u: départ du temps passé, d: durée du compte à rebours en s (0 = temps passé), b: compte à rebours mis de côté {z,d}, said}.
   v233 : cliquer « Compte à rebours » ne change plus le temps : rien ne bouge tant qu'une durée n'est pas choisie. Les deux temps vivent chacun de leur côté (revenir en arrière = on les retrouve).
   v234 : ouvert à la souris, le minuteur ne garde plus le clavier (avant : Y ou Entrée juste après l'entourait ou le rouvrait).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){'use strict';
const W=window,D=document,$=id=>D.getElementById(id);
const S=()=>typeof session!=='undefined'?session:null,ft=s=>typeof formatTime==='function'?formatTime(s):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const get=()=>{let o={};try{o=JSON.parse(localStorage.getItem('kp_qtm')||'{}')||{};}catch(e){}return {m:o.m==='down'?'down':'up',d:Math.max(1,Math.min(600,Math.round(+o.d)||20))};},put=o=>{try{localStorage.setItem('kp_qtm',JSON.stringify(Object.assign(get(),o)));}catch(e){}};
const now=()=>{try{return Math.max(0,Math.floor((Date.now()-sessionStart)/1000));}catch(e){return 0;}};
/* état du minuteur de la séance en cours */
function st(){const s=S();if(!s)return null;if(!s.tm){const c=get();s.tm={z:0,u:0,d:c.m==='down'?c.d*60:0};}if(s.tm.u==null)s.tm.u=s.tm.d?0:s.tm.z||0;return s.tm;}
function read(e){const t=st();if(!t)return {t:ft(e),k:''};const v=Math.max(0,e-(t.d?t.z:t.u));if(!t.d)return {t:ft(v),k:v>1800?' warn':'',v};const r=t.d-v;return {t:r>=0?ft(r):'+'+ft(-r),k:r<=60?' warn':'',v,r};}
/* appelé chaque seconde par content.js */
W.kcTm=function(te,e){const r=read(e),t=st();if(te){if(te.textContent!==r.t)te.textContent=r.t;const c='quiz-timer-live'+r.k;if(te.className!==c)te.className=c;const h=te.closest('.kq-chip');if(h){h.classList.toggle('dn',!!(t&&t.d));h.classList.toggle('end',r.r!=null&&r.r<=0);}}
  if(t&&t.d&&r.r<=0&&!t.said){t.said=1;if(r.r>-5){if(typeof showNotif==='function')showNotif('Temps écoulé ! Tu peux continuer, je compte le temps en plus','ok');try{if(typeof kcPlaySound==='function')kcPlaySound('click',10);}catch(x){}}}
  const p=$('kmt-now');if(p)p.textContent=r.t;return r.t;};
const tick=()=>W.kcTm($('quiz-timer'),now()),keep=()=>{try{if(typeof saveResumeSession==='function')saveResumeSession();}catch(e){}};
W.kcMinuteur={
  zero(){const t=st();if(!t)return;if(t.d){t.z=now();t.said=0;}else t.u=now();tick();keep();},
  up(){const t=st();put({m:'up'});if(t&&t.d){t.b={z:t.z,d:t.d,said:t.said||0};t.d=0;}tick();keep();},
  /* reprend le compte à rebours mis de côté ; false = il n'y en a pas, il faut choisir une durée */
  back(){const t=st();if(!t)return false;if(t.d)return true;if(!t.b)return false;t.z=t.b.z;t.d=t.b.d;t.said=t.b.said;t.b=null;put({m:'down',d:t.d/60});tick();keep();return true;},
  down(min){min=Math.max(1,Math.min(600,Math.round(+min)||get().d));put({m:'down',d:min});const t=st();if(t){t.d=min*60;t.z=now();t.said=0;t.b=null;}tick();keep();}
};
/* ── la petite fenêtre ── */
let P=null,PICK=false,KEY=false;   /* PICK : onglet « Compte à rebours » ouvert, durée pas encore choisie */
const chip=()=>D.querySelector('#screen-quiz .kq-tools>.kq-chip');
function close(){if(P){P.remove();P=null;const c=chip();if(c)c.setAttribute('aria-expanded','false');}}
const MIN=[5,10,15,20,30,45,60,90];
function draw(){
  const c=get(),t=st(),run=!!(t&&t.d),dn=run||PICK,d=run?Math.round(t.d/60):0;
  P.innerHTML=`<div class="kmt-s" role="radiogroup" aria-label="Sens du minuteur"><button type="button" role="radio" aria-checked="${!dn}" data-m="up">Temps passé</button><button type="button" role="radio" aria-checked="${dn}" data-m="down">Compte à rebours</button></div>
    <div class="kmt-n" id="kmt-now">${read(now()).t}</div>
    ${dn&&!run?'<p class="kmt-h">Choisis une durée pour le lancer</p>':''}${dn?`<div class="kmt-d" role="group" aria-label="Durée">${MIN.map(m=>`<button type="button" data-d="${m}" class="${m===d?'on':''}">${m}</button>`).join('')}</div><label class="kmt-o">Autre durée<input type="text" inputmode="numeric" maxlength="3" value="${!d||MIN.includes(d)?'':d}" placeholder="${d||c.d}" aria-label="Durée en minutes"> min</label>`:''}
    ${dn&&!run?'':`<button type="button" class="btn btn-g kmt-z" data-z><span class="ms">restart_alt</span>${dn?'Relancer '+d+' min':'Remettre à 0'}</button>`}`;
}
function open(){
  const c=chip();if(!c)return;if(P){close();return;}PICK=false;P=D.createElement('div');P.id='kmt-pop';P.setAttribute('role','dialog');P.setAttribute('aria-label','Minuteur');draw();D.body.appendChild(P);c.setAttribute('aria-expanded','true');
  const r=c.getBoundingClientRect(),w=P.offsetWidth;P.style.top=Math.round(r.bottom+8)+'px';P.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)))+'px';
  P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const M=W.kcMinuteur;if(b.dataset.m==='up'){PICK=false;M.up();}else if(b.dataset.m==='down')PICK=!M.back();else if(b.dataset.d){PICK=false;M.down(+b.dataset.d);}else if(b.dataset.z!=null)M.zero();draw();});
  P.addEventListener('change',e=>{if(e.target.matches('input')&&+e.target.value>0){PICK=false;W.kcMinuteur.down(+e.target.value);draw();}});
  P.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){close();if(KEY)c.focus();}else if(e.key==='Enter'&&e.target.matches('input'))e.target.blur();});
}
D.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;if(t.closest('#screen-quiz .kq-tools>.kq-chip')){e.stopPropagation();KEY=e.detail===0;open();}});
D.addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('#screen-quiz .kq-tools>.kq-chip'))e.preventDefault();});   /* un clic ne lui donne pas le clavier */
D.addEventListener('pointerdown',e=>{if(P&&e.target.closest&&!e.target.closest('#kmt-pop,#screen-quiz .kq-tools>.kq-chip'))close();},true);
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&P){e.stopPropagation();close();return;}if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.kq-chip')){e.preventDefault();e.stopPropagation();KEY=true;open();}},true);
new MutationObserver(close).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
/* ── Pomodoro dans la barre du QCM ── */
function pomo(){
  const t=D.querySelector('#screen-quiz .kq-tools');if(!t)return;const c=chip();if(c&&!c.hasAttribute('role')){c.setAttribute('role','button');c.tabIndex=0;c.setAttribute('aria-haspopup','dialog');c.title='Régler le minuteur';}
  if($('kq-pomo-btn'))return;const b=D.createElement('button');b.id='kq-pomo-btn';b.type='button';b.className='kq-ib';b.title='Pomodoro';b.setAttribute('aria-label','Pomodoro');b.innerHTML='<span class="ms">nest_clock_farsight_analog</span><b hidden></b>';b.onclick=e=>{e.stopPropagation();if(W.Pomodoro)W.Pomodoro.show();};
  t.insertBefore(b,c?c.nextSibling:null);if(W.kcQbarApply)W.kcQbarApply();
}
(function hook(){const p=W._Pomo;if(!p||!p._updateDisplay){setTimeout(hook,600);return;}['_updateDisplay','stop'].forEach(n=>{const o=p[n];p[n]=function(){const r=o.apply(this,arguments),b=$('kq-pomo-btn');if(b){const s=Math.max(0,this._remaining),run=this._running,x=b.lastElementChild;x.hidden=!run;if(run)x.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');b.classList.toggle('run',run);b.classList.toggle('pz',run&&this._mode!=='work');b.title=run?(this._mode==='work'?'Pomodoro : travail':'Pomodoro : pause'):'Pomodoro';}return r;};});})();
pomo();
})();
