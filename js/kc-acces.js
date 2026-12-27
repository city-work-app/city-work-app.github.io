/* =========================================================
   kc-acces.js — accessibilité (v216, 27 déc. 2026)
   1. Paramètres → « Accessibilité » : police pour dyslexiques, contraste fort, repères au clavier.
      Trois réglages de l'apparence comme les autres (setLook dans ui.js) :
        kp_look_font = 'dys' · kp_look_contrast = 'fort' · kp_look_keys = 'fort'
      Styles : kc-v216.css (body[data-font=dys], body.kc-hc, body.kc-kb). Police : OpenDyslexic (licence libre OFL).
      Ordinateur réglé sur « plus de contraste » : activé tout seul tant que rien n'a été choisi.
      v217 : « Commander à la voix » (kc-commande-voix.js) en premier dans cette carte.
   2. Tout le site au clavier (toujours actif) : Tab atteint tout ce qui se clique, Entrée ou Espace appuie, les flèches
      circulent dans les menus et les onglets, « Aller au contenu » au premier Tab, le focus suit la page qui s'ouvre
      et reste dans la fenêtre ouverte.
   ========================================================= */
(function(){
'use strict';
const D=document,W=window;
const look=k=>typeof getLook==='function'?getLook(k):'';
const NAT='a[href],button,input,select,textarea,summary,[contenteditable="true"],[contenteditable=""],[tabindex],audio[controls],video[controls]';
const LIVE='#screen-city,#screen-house,.cty-root,.kh-act-col';   /* les jeux ont leurs propres touches ; les barres d'un graphique ne sont pas des boutons */

/* ───── 1. réglages ───── */
if(W.matchMedia&&matchMedia('(prefers-contrast: more)').matches&&localStorage.getItem('kp_look_contrast')==null&&typeof LOOK_DEFAULTS==='object'){LOOK_DEFAULTS.contrast='fort';if(typeof applyLook==='function')applyLook();}
const sw=(k,on,t,d)=>`<label class="k141-sw"><span><b>${t}</b><small>${d}</small></span><span class="kp-switch"><input type="checkbox" data-kacc="${k}"${on?' checked':''}><span></span></span></label>`;
function paint(){const b=D.querySelector('#kacc-card .kacc-b');if(!b)return;
  b.innerHTML=(W.kcVoiceCmd?W.kcVoiceCmd.card():'')+sw('dys',look('font')==='dys','Police pour dyslexiques','Lettres plus faciles à distinguer, un peu plus espacées, partout sur le site')
    +sw('contrast',look('contrast')==='fort','Contraste fort','Textes plus foncés, bordures nettes, liens soulignés')
    +sw('keys',look('keys')==='fort','Repères au clavier','Un cadre épais montre où tu es quand tu te déplaces avec Tab')
    +'<p class="kacc-h"><kbd>Tab</kbd> avancer · <kbd>Maj</kbd> + <kbd>Tab</kbd> reculer · <kbd>Entrée</kbd> ouvrir · <kbd>Échap</kbd> fermer · <kbd>?</kbd> tous les raccourcis</p>';}
function build(){
  const p=D.getElementById('mg-panel-settings');if(!p||D.getElementById('kacc-card'))return;
  const c=D.createElement('div');c.className='settings-card';c.id='kacc-card';
  c.innerHTML='<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">accessibility_new</span><div><div class="settings-card-title">Accessibilité</div><div class="settings-card-desc">Pour lire et te déplacer plus facilement</div></div></div><div class="kacc-b"></div>';
  c.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.kacc;if(!k||typeof setLook!=='function')return;const on=e.target.checked;
    if(k==='dys'){if(on){const f=look('font');try{localStorage.setItem('kp_look_font0',f==='dys'?'geist':f);}catch(x){}setLook('font','dys');}else setLook('font',localStorage.getItem('kp_look_font0')||'geist');}
    else setLook(k,on?'fort':'normal');});
  p.append(c);paint();
}
if(typeof W.setLook==='function'){const f=W.setLook;W.setLook=function(){const r=f.apply(this,arguments);const a=D.activeElement,k=a&&a.dataset&&a.dataset.kacc;paint();if(k){const n=D.querySelector(`[data-kacc="${k}"]`);if(n)n.focus();}return r;};}

/* ───── 2. clavier ───── */
let KB=false;   /* dernière action faite au clavier ? */
addEventListener('pointerdown',()=>{KB=false;D.documentElement.classList.remove('kc-kbd');},true);
const shown=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
/* la fenêtre ouverte la plus haute (le focus y reste) */
function top(){
  const L=[...D.querySelectorAll('.kc-dlg-bg,.mdbg.open,.kia-bg,#kdl,.k98-bg,#kob,[role=dialog][aria-modal=true]')].filter(shown);
  return L.length?L.sort((a,b)=>(+getComputedStyle(a).zIndex||0)-(+getComputedStyle(b).zIndex||0)).pop():null;
}
/* ce qui se clique mais que Tab ne voyait pas : on le rend atteignable (au moment où l'on appuie sur Tab, jamais avant) */
function open(root){
  root.querySelectorAll('[onclick],[data-nav],[role=button],[role=tab],[role=menuitem],[role=option],a:not([href]),div,li,span,label,article,section,tr,h3,h4,svg').forEach(e=>{
    if(e.matches(NAT)||e.closest('.ms,svg svg')||e.closest(LIVE))return;
    if(e.tagName==='LABEL'){return;}
    const st=getComputedStyle(e);if(st.cursor!=='pointer'||!e.getClientRects().length)return;
    const p=e.parentElement;if(p&&getComputedStyle(p).cursor==='pointer'&&!e.hasAttribute('onclick'))return;   /* seulement le bloc cliquable, pas son contenu */
    if(e.closest('button,a[href],label,summary'))return;
    e.tabIndex=0;e.dataset.kb='1';if(!e.hasAttribute('role'))e.setAttribute('role','button');
  });
}
/* interrupteurs et cases dessinés : la vraie case est là mais parfois cachée ; rien à faire, elle a déjà le focus */
let clicked=0;
D.addEventListener('click',()=>{clicked=performance.now();},true);
addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(/^(Tab|Arrow|Enter$| $|Escape$)/.test(e.key)){KB=true;}
  if(e.key==='Tab'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    D.documentElement.classList.add('kc-kbd');
    const t=top(),root=t||D.querySelector('.screen.active,.screen[style*="block"]')||D.body;
    open(root);if(!t){const l=D.getElementById('desktop-left');if(l)open(l);const n=D.getElementById('bottom-nav');if(n)open(n);}
    if(t){   /* on ne sort pas de la fenêtre ouverte */
      const L=[...t.querySelectorAll(NAT)].filter(x=>!x.disabled&&x.tabIndex>=0&&shown(x));if(!L.length)return;
      const a=D.activeElement,i=L.indexOf(a);
      if(!t.contains(a)){e.preventDefault();L[0].focus();}
      else if(e.shiftKey&&i===0){e.preventDefault();L[L.length-1].focus();}
      else if(!e.shiftKey&&i===L.length-1){e.preventDefault();L[0].focus();}
    }
    return;
  }
},true);
/* Entrée / Espace sur un bloc cliquable ; flèches dans un menu ou des onglets. En dernier : ce que le site fait déjà passe avant */
addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;if(!(t instanceof Element)||t===D.body||t.closest(LIVE))return;
  if((e.key==='Enter'||e.key===' ')&&(t.dataset.kb||(/^(button|tab|menuitem|option|link|switch)$/.test(t.getAttribute('role')||'')&&!t.matches('a[href],button,input,select,textarea')))&&!t.hasAttribute('onkeydown')){
    const t0=performance.now();if(t0-clicked<30)return;   /* le site vient déjà de cliquer */
    e.preventDefault();t.click();return;
  }
  if(/^Arrow(Up|Down|Left|Right)$|^(Home|End)$/.test(e.key)&&!t.matches('input:not([type=checkbox]):not([type=radio]),select,textarea,[contenteditable]')){
    const g=t.closest('[role=menu],[role=tablist],[role=listbox],.kc-menu,.k133-cm,.kcm');if(!g)return;
    const L=[...g.querySelectorAll('button,a,[role=menuitem],[role=tab],[role=option],[tabindex="0"]')].filter(x=>!x.disabled&&shown(x)),i=L.indexOf(t);if(i<0)return;
    const n=e.key==='Home'?0:e.key==='End'?L.length-1:/Up|Left/.test(e.key)?(i||L.length)-1:(i+1)%L.length;
    e.preventDefault();if(L[n].tabIndex<0&&!L[n].matches('button,a[href]'))L[n].tabIndex=-1;L[n].focus();
  }
});
/* page ouverte au clavier : le focus va sur son titre (un lecteur d'écran l'annonce) */
{let last=D.body.dataset.screen;new MutationObserver(()=>{const s=D.body.dataset.screen;if(s===last)return;last=s;if(!KB)return;
  setTimeout(()=>{if(top()||D.activeElement&&D.activeElement!==D.body&&shown(D.activeElement)&&D.activeElement.closest('#screen-'+s))return;
    const x=D.getElementById('screen-'+s);if(!x||x.matches(LIVE))return;const h=[...x.querySelectorAll('h1,h2')].find(shown)||x;if(!h.hasAttribute('tabindex'))h.tabIndex=-1;h.focus({preventScroll:true});},260);
}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});}
/* « Aller au contenu » : premier arrêt de la touche Tab */
{const a=D.createElement('a');a.href='#';a.id='kc-skip';a.textContent='Aller au contenu';
a.addEventListener('click',e=>{e.preventDefault();const x=D.getElementById('screen-'+D.body.dataset.screen);if(!x)return;open(x);const f=[...x.querySelectorAll(NAT)].find(y=>y.tabIndex>=0&&!y.disabled&&shown(y))||x;if(f===x)x.tabIndex=-1;f.focus();});
D.body.prepend(a);}

if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',build);else build();
W._kcAcc={open,top};
})();
