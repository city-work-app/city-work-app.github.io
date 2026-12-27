/* =========================================================
   kc-lecteur-voix.js — v223 (27 déc. 2026) : LE PETIT LECTEUR DE LA VOIX dans la barre du QCM (#kv-pill)
   « Lire à voix haute » allumé → une pastille à droite, collée au minuteur : pause, relire, volume, réglages, éteindre.
   Si l'étudiant a gardé le bouton haut-parleur dans sa barre (épinglé, ou sans le mode simple), la pastille prend la place de ce bouton.
   Tout le son passe par kc-voice.js : window.kcVoice {cfg, set, auto, read, vol, mute, pause, speaking, options, choose}, événement « kc-voice ».
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),V=()=>window.kcVoice,VO=()=>window.kcVo||{};
const pct=()=>{const v=+V().cfg().vol;return Math.round((v>=0&&v<=1?v:1)*100);};
const vIc=()=>VO().mute?'volume_off':pct()<45?'volume_down':'volume_up';
let POP=null;
/* le bouton du haut-parleur est-il visible dans la barre ? (épinglé, mode simple éteint…) */
function inBar(b){if(!b||D.body.classList.contains('kqh-voice'))return false;const S=window.kcSimple;return !(S&&S.hidesKey&&S.hidesKey('quiz','voice'));}
function place(p){
  const t=D.querySelector('#screen-quiz .kq-tools'),b=$('kv-qbtn'),ch=t&&t.querySelector('.kq-chip');if(!t)return;
  const own=inBar(b),ref=own?b:ch;
  if(ref&&ref.nextElementSibling!==p)ref.after(p);else if(!ref&&p.parentNode!==t)t.prepend(p);
  const o=ref?ref.style.order:'';if(p.style.order!==o)p.style.order=o;p.classList.toggle('own',own);
}
function draw(){
  const v=V();if(!v)return;const on=v.cfg().auto&&D.body.dataset.screen==='quiz';D.body.classList.toggle('kv-on',on);
  let p=$('kv-pill');
  if(!on){if(p&&!p._out){p._out=1;close();p.classList.add('out');setTimeout(()=>p.remove(),190);}return;}
  if(p&&p._out){p.remove();p=null;}
  if(!p){const t=D.querySelector('#screen-quiz .kq-tools');if(!t)return;p=D.createElement('div');p.id='kv-pill';p.className='kvp';p.setAttribute('role','group');p.setAttribute('aria-label','Lecture à voix haute');
    p.innerHTML=`<button type="button" class="kvp-b kvp-pp" data-p="pp"><span class="ms f"></span><i class="kvp-eq" aria-hidden="true"><i></i><i></i><i></i></i></button>
      <button type="button" class="kvp-b kvp-re" data-p="re" title="Relire la question" aria-label="Relire la question"><span class="ms">replay</span></button>
      <button type="button" class="kvp-b" data-p="mute"><span class="ms"></span></button>
      <input type="range" class="kvp-vol" min="0" max="100" step="1" aria-label="Volume de la voix">
      <button type="button" class="kvp-b" data-p="set" title="Réglages de la voix" aria-label="Réglages de la voix" aria-haspopup="dialog"><span class="ms">tune</span></button>
      <button type="button" class="kvp-b kvp-x" data-p="off" title="Éteindre la lecture à voix haute" aria-label="Éteindre la lecture à voix haute"><span class="ms">close</span></button>`;}
  place(p);
  const sp=v.speaking(),pa=!!VO().paused,play=sp&&!pa;p.classList.toggle('play',play);p.classList.toggle('mute',!!VO().mute);
  const pp=p.querySelector('.kvp-pp'),t=play?'Pause':sp?'Reprendre':'Lire la question';pp.title=t;pp.setAttribute('aria-label',t);pp.querySelector('.ms').textContent=play?'pause':'play_arrow';
  const m=p.querySelector('[data-p="mute"]'),mt=VO().mute?'Remettre le son':'Couper le son';m.title=mt;m.setAttribute('aria-label',mt);m.querySelector('.ms').textContent=vIc();
  vols();
}
function vols(){const n=VO().mute?0:pct();D.querySelectorAll('#kv-pill .kvp-vol,#kv-set .kvp-vol').forEach(i=>{if(i!==D.activeElement||+i.value!==n&&!i._drag)i.value=n;i.style.setProperty('--v',n+'%');});const o=$('kv-set-n');if(o)o.textContent=n?n+' %':'Coupé';}
const RATES=[.8,.9,1,1.1,1.25,1.5];
function close(){if(!POP)return;const m=POP;POP=null;m.remove();const b=D.querySelector('#kv-pill [data-p="set"]');if(b)b.removeAttribute('aria-expanded');}
function open(btn){
  if(POP){close();return;}
  const c=V().cfg(),m=POP=D.createElement('div');m.id='kv-set';m.className='kvs';m.setAttribute('role','dialog');m.setAttribute('aria-label','Réglages de la voix');
  m.innerHTML=`<div class="kvs-h"><b>Lecture à voix haute</b><button type="button" class="kvp-b" data-p="cl" aria-label="Fermer"><span class="ms">close</span></button></div>
    <label class="kvs-r"><span>Volume <em id="kv-set-n"></em></span><input type="range" class="kvp-vol" min="0" max="100" step="1" aria-label="Volume de la voix"></label>
    <div class="kvs-r"><span>Vitesse</span><div class="kvs-sp" role="group" aria-label="Vitesse">${RATES.map(r=>`<button type="button" data-r="${r}" aria-pressed="${+c.rate===r}">×${String(r).replace('.',',')}</button>`).join('')}</div></div>
    <label class="kvs-r"><span>Voix</span><select class="kvs-v">${V().options()}</select></label>
    <label class="kvs-l"><span>Lire aussi l’explication après ta réponse</span><span class="kp-switch"><input type="checkbox" data-ex${c.noex?'':' checked'}><span></span></span></label>
    <button type="button" class="btn btn-g btn-sm kvs-off" data-p="stop"><span class="ms">volume_off</span>Éteindre la lecture à voix haute</button>`;
  D.body.appendChild(m);btn.setAttribute('aria-expanded','true');vols();
  const r=btn.getBoundingClientRect();m.style.top=Math.round(r.bottom+10)+'px';m.style.left=Math.round(Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth)))+'px';
  m.addEventListener('click',e=>{const x=e.target.closest('[data-r]');if(e.target.closest('[data-p="cl"]')){close();return;}if(e.target.closest('[data-p="stop"]')){close();V().auto(false);return;}if(!x)return;V().set({rate:+x.dataset.r});m.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',b===x));V().read();});
  m.addEventListener('change',e=>{if(e.target.matches('.kvs-v')){V().choose(e.target.value);V().read();}else if(e.target.matches('[data-ex]'))V().set({noex:e.target.checked?0:1});});
}
D.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('#kv-pill .kvp-vol,#kv-set .kvp-vol')){e.target._drag=1;V().vol(e.target.value/100);e.target._drag=0;}},true);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#kv-pill [data-p]');if(!b)return;e.stopPropagation();const k=b.dataset.p,v=V();
  if(k==='pp'){if(!v.speaking())v.read();else v.pause(!VO().paused);}
  else if(k==='re')v.read();else if(k==='mute')v.mute(!VO().mute);else if(k==='set')open(b);else if(k==='off')v.auto(false);},true);
D.addEventListener('pointerdown',e=>{if(POP&&!POP.contains(e.target)&&!(e.target.closest&&e.target.closest('#kv-pill [data-p="set"]')))close();},true);
D.addEventListener('keydown',e=>{if(POP&&e.key==='Escape'){e.stopImmediatePropagation();close();}},true);
addEventListener('kc-voice',draw);addEventListener('kc-qbar',draw);
new MutationObserver(()=>{close();setTimeout(draw,120);}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
})();
