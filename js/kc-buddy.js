/* =========================================================
   kc-buddy.js — v85 (21 nov. 2026) : TON PERSONNAGE RÉAGIT PENDANT LE QUIZ
   Le personnage (gam.char, gamAvatarSVG) apparaît dans un coin de l'écran du quiz (#kbd) :
     bonne réponse → saute de joie (yeux joyeux) ; erreur → déçu (_triste, petite larme) ;
     3, 5, 10, 15… bonnes réponses d'affilée → fait la fête (étoiles + confettis) ; longue réflexion → s'endort.
   Pas de réaction en mode Annales (pas de correction pendant l'épreuve).
   Branché sur recordAnswer (comme gamification.js). Réglage : kp_buddy = '1' pour le montrer (v219 : caché au départ ; QCM, bouton « Affichage »),
   '0' = caché (aussi avec le × qui apparaît au survol). Position : kp_buddy_side = 'l' | 'r'.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const on=()=>LS('kp_buddy','0')==='1';   /* v219 : absent au départ, seulement si on l'active */
const OK=['Bravo !','Bien joué !','Exact !','Trop fort !','Oui !','Parfait !','Excellent !','Tu gères !','Impeccable !'];
const KO=['Presque…','Pas grave !','On retient ça','La prochaine sera la bonne','Courage !','Ça viendra !','On apprend en se trompant'];
const PARTY=n=>[`${n} d’affilée !`,'En feu !','Inarrêtable !','Quelle série !'][Math.floor(Math.random()*4)];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const B={streak:0,miss:0,mood:null,t:0,sleepT:0,last:'',blinkT:0,idleT:0,thinkT:0,sleeping:false,busy:0};
/* v86 : beaucoup plus vivant — clignements, regarde autour, réfléchit, bâille puis s'endort (Zzz), se réveille quand
   tu bouges, réactions variées (saut, salto, danse, cœurs), flamme quand tu enchaînes, se penche vers ta souris. */
function char(o){const ch=Object.assign({},(G('gam',null)||{}).char||{});return Object.assign(ch,o||{});}
function svg(mood){try{return typeof gamAvatarSVG==='function'?gamAvatarSVG(char(mood===undefined?{}:{mood}),86):'';}catch(e){return '';}}
function el(){
  let e=$('kbd');if(e)return e;
  e=document.createElement('div');e.id='kbd';e.className='kbd'+(LS('kp_buddy_side','r')==='l'?' l':'');
  e.innerHTML=`<div class="kbd-bub" aria-live="polite"></div><div class="kbd-fire"></div><div class="kbd-av"><div class="kbd-tl"></div></div><div class="kbd-sh"></div><div class="kbd-fx"></div>
    <button type="button" class="kbd-x" title="Cacher le personnage" aria-label="Cacher le personnage"><span class="ms">close</span></button>
    <button type="button" class="kbd-side" title="Changer de côté" aria-label="Changer de côté"><span class="ms">swap_horiz</span></button>`;
  e.querySelector('.kbd-x').onclick=ev=>{ev.stopPropagation();SS('kp_buddy','0');sync();if(typeof showNotif==='function')showNotif('Personnage caché. Pour le remettre : bouton « Affichage », en haut du QCM','ok');};
  e.querySelector('.kbd-side').onclick=ev=>{ev.stopPropagation();const l=!e.classList.contains('l');e.classList.toggle('l',l);SS('kp_buddy_side',l?'l':'r');};
  e.querySelector('.kbd-av').onclick=()=>react('poke');
  document.body.appendChild(e);
  setFace(null);
  return e;
}
function setFace(mood){const e=$('kbd');if(!e)return;const k=String(mood);if(B.last===k)return;B.last=k;e.querySelector('.kbd-tl').innerHTML=svg(mood);}
function say(t,ms){const e=$('kbd');if(!e)return;const b=e.querySelector('.kbd-bub');b.textContent=t;b.style.animationDuration=(ms||2200)+'ms';b.classList.remove('in');void b.offsetWidth;b.classList.add('in');}
const ANIMS=['jump','sad','party','poke','flip','dance','shake','hug','look-l','look-r','hop','wiggle','stretch','yawn','wake','spin','ready','nod'];
function anim(cls){const e=$('kbd');if(!e)return;e.classList.remove(...ANIMS);void e.offsetWidth;if(cls)e.classList.add(cls);}
function fx(kind,n){
  const e=$('kbd');if(!e)return;const box=e.querySelector('.kbd-fx');
  for(let i=0;i<(n||1);i++){const p=document.createElement('i');p.className='kbd-p '+kind;
    p.textContent=kind==='heart'?'♥':kind==='q'?'?':kind==='z'?'z':kind==='note'?'♪':kind==='spark'?'✦':kind==='sweat'?'':'';
    p.style.cssText=`--dx:${(Math.random()*50-25).toFixed(0)}px;--d:${(i*.22).toFixed(2)}s;--s:${(.8+Math.random()*.5).toFixed(2)}`;
    box.appendChild(p);setTimeout(()=>p.remove(),2600+i*220);}
}
function confetti(){
  const e=$('kbd');if(!e)return;
  const C=['#f43f5e','#f59e0b','#22c55e','#3b82f6','#a855f7','#ec4899','#14b8a6'];
  for(let i=0;i<30;i++){const p=document.createElement('i');p.className='kbd-cf';
    const a=Math.random()*Math.PI-Math.PI,d=60+Math.random()*100;
    p.style.cssText=`--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d-30}px;--r:${Math.random()*720-360}deg;background:${C[i%C.length]};animation-delay:${Math.random()*.12}s`;
    e.appendChild(p);setTimeout(()=>p.remove(),1300);}
}
function rest(ms){clearTimeout(B.t);B.busy=Date.now()+ms;B.t=setTimeout(()=>{if(B.sleeping)return;setFace(null);anim(null);},ms);}
function idleFace(){return !B.sleeping&&Date.now()>B.busy;}
/* clignements */
function blinkLoop(){clearTimeout(B.blinkT);B.blinkT=setTimeout(()=>{if(visible()&&idleFace()&&B.last==='null'){setFace('_blink');setTimeout(()=>{if(B.last==='_blink')setFace(null);},130);
    if(Math.random()<.25)setTimeout(()=>{if(B.last==='null'){setFace('_blink');setTimeout(()=>{if(B.last==='_blink')setFace(null);},110);}},260);}
  blinkLoop();},2200+Math.random()*3800);}
/* petites actions quand on attend */
const IDLE=[['look-l',null,''],['look-r',null,''],['hop',null,''],['wiggle','langue',''],['stretch',null,''],['nod',null,'']];
function idleLoop(){clearTimeout(B.idleT);B.idleT=setTimeout(()=>{if(visible()&&idleFace()){const [a,f]=IDLE[Math.floor(Math.random()*IDLE.length)];anim(a);if(f){setFace(f);}rest(1400);}idleLoop();},7000+Math.random()*8000);}
/* réfléchit si la question dure */
function thinkLater(){clearTimeout(B.thinkT);B.thinkT=setTimeout(()=>{if(visible()&&idleFace()&&!answered()){setFace('_pense');anim('look-r');fx('q',2);say(pick(['Hmm…','Voyons voir…','Réfléchis bien','Prends ton temps']),2400);rest(2600);}},16000);}
function answered(){try{const s=G('session',null);return !!(s&&s.answers&&s.answers[s.cur]);}catch(e){return false;}}
function sleepLater(){clearTimeout(B.sleepT);B.sleepT=setTimeout(()=>{if(!visible())return;
  setFace('_baille');anim('yawn');say('*bâille*',1500);B.busy=Date.now()+1700;
  setTimeout(()=>{if(!visible())return;B.sleeping=true;setFace('dodo');const e=$('kbd');if(e)e.classList.add('sleep');say('Zzz… je réfléchis aussi',2400);zzz();},1700);},45000);}
let zT=0;function zzz(){clearInterval(zT);zT=setInterval(()=>{if(!B.sleeping||!visible()){clearInterval(zT);return;}fx('z',1);},1300);}
function wake(){if(!B.sleeping)return;B.sleeping=false;clearInterval(zT);const e=$('kbd');if(e)e.classList.remove('sleep');setFace('surpris');anim('wake');say(pick(['Oh ! Je suis là !','Hein ? On continue !','Réveillé !']),1600);rest(1200);sleepLater();}
['pointerdown','keydown','wheel'].forEach(t=>document.addEventListener(t,()=>{if(B.sleeping&&visible())wake();else if(visible())sleepLater();},{passive:true,capture:true}));
/* se penche vers la souris */
let mvT=0;document.addEventListener('pointermove',ev=>{if(!visible()||mvT)return;mvT=requestAnimationFrame(()=>{mvT=0;const e=$('kbd');if(!e)return;const r=e.getBoundingClientRect();const dx=(ev.clientX-(r.left+r.width/2))/Math.max(200,innerWidth/2);e.style.setProperty('--tilt',(Math.max(-1,Math.min(1,dx))*7).toFixed(1)+'deg');});},{passive:true});
function react(kind){
  if(!on()||!visible())return;el();
  if(B.sleeping)wake();
  const e=$('kbd');
  if(kind==='ok'){B.streak++;B.miss=0;
    if(e)e.classList.toggle('fire',B.streak>=3);
    const big=B.streak===3||B.streak===5||B.streak%5===0&&B.streak>=10;
    if(big){setFace('etoiles');anim('party');confetti();fx('spark',4);say(PARTY(B.streak));rest(2600);}
    else{const r=Math.random();
      if(r<.4){setFace('joie');anim('jump');}
      else if(r<.6){setFace('joie');anim('flip');}
      else if(r<.8){setFace('clin');anim('dance');fx('note',3);}
      else{setFace('amour');anim('hop');fx('heart',3);}
      say(pick(OK));rest(1600);}
  }else if(kind==='ko'){B.streak=0;B.miss++;if(e)e.classList.remove('fire');
    if(B.miss>=3){setFace('_triste');anim('hug');say(pick(['On respire… tu vas y arriver','Courage, c’est en se trompant qu’on retient','Petite pause ? Tu fais du bon travail']),2800);rest(2800);}
    else{setFace('_triste');anim(Math.random()<.5?'sad':'shake');say(pick(KO));rest(2200);}
  }else if(kind==='poke'){const r=Math.random();setFace(r<.33?'clin':r<.66?'langue':'surpris');anim(r<.5?'poke':'spin');say(pick(['Hé !','Je t’encourage !','On continue ?','Concentre-toi !','Ça chatouille !','Tu vas tout déchirer !']));rest(1300);}
  else if(kind==='next'){if(idleFace()&&Math.random()<.35){anim('ready');}}
  sleepLater();thinkLater();
}
function visible(){return document.body.dataset.screen==='quiz';}
function sync(){
  const show=on()&&visible();
  const e=show?el():$('kbd');
  if(e)e.classList.toggle('show',show);
  if(show){B.last='';B.sleeping=false;e.classList.remove('sleep');setFace(null);sleepLater();blinkLoop();idleLoop();thinkLater();}
  else{clearTimeout(B.sleepT);clearTimeout(B.blinkT);clearTimeout(B.idleT);clearTimeout(B.thinkT);clearInterval(zT);B.sleeping=false;}
}
(function hookQ(){const R=window.renderQ;if(typeof R!=='function'){setTimeout(hookQ,400);return;}if(R._kbd)return;
  const w=function(){const r=R.apply(this,arguments);try{if(visible()&&on())react('next');}catch(e){}return r;};w._kbd=true;Object.keys(R).forEach(k=>{w[k]=R[k];});window.renderQ=w;})();
/* une nouvelle session repart de zéro */
(function hookLaunch(){
  const L=window.launchS;if(typeof L!=='function'){setTimeout(hookLaunch,400);return;}
  if(L._kbd)return;
  const w=function(){B.streak=0;B.miss=0;const ke=$('kbd');if(ke)ke.classList.remove('fire','sleep');const r=L.apply(this,arguments);setTimeout(sync,60);return r;};w._kbd=true;window.launchS=w;
})();
(function hookAnswer(){
  const R=window.recordAnswer;if(typeof R!=='function'){setTimeout(hookAnswer,400);return;}
  if(R._kbd)return;
  const w=function(qid,ok){
    const r=R.apply(this,arguments);
    try{const s=G('session',null);if(visible()&&s&&!s.isAnnales&&!(window.kcHold&&window.kcHold(s)))setTimeout(()=>react(ok?'ok':'ko'),40);}catch(e){}
    return r;
  };w._kbd=true;window.recordAnswer=w;
})();
/* suit les changements d'écran (showScreen met body[data-screen]) */
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
window.kcBuddySet=function(v){SS('kp_buddy',v?'1':'0');sync();};
window.kcBuddyOn=on;window.kcBuddy={redraw(){if(!$('kbd'))return;B.last='';setFace(B.sleeping?'dodo':null);}};   /* v207 */
})();
