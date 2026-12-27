/* =========================================================
   kc-look.js — v85 (21 nov. 2026) : PERSONNALISATION
   1. Fond d'écran du site (#kc-wall) : aucun · ta photo · dégradé animé (6) · ta ville (scène kcCityScene) · saison
      (change tout seul : printemps, été, automne, hiver). Voile réglable pour garder le texte lisible.
      Clés : kp_wall {t:'none'|'photo'|'grad'|'city'|'season', g, veil, blur} ; photo dans kp_wall_img (grande mémoire).
   2. Thèmes de saison automatiques : Noël (1er–31 déc.), Halloween (24 oct.–1er nov.), printemps (20 mars–30 avril) :
      petites particules (neige, chauves-souris, pétales) sauf pendant un quiz, et le personnage met tout seul
      un bonnet de Noël / un chapeau de sorcier / une couronne de fleurs (gamAvatarSVG enveloppé).
      kp_season = 'auto' | 'off' (v205 : éteint d'office pour un nouveau) ; kp_season_char = '0' pour garder son chapeau ; essai : kcSeasonTry('noel').
   3. Profil vitrine (kp_vitrine {b: bannière, g: badge préféré, bio, city}) : affiché sur mon profil et dans la fiche
      d'un ami (socialOpenFriend enveloppé) ; envoyé au serveur dans avatar._v (kcVitrineData, kc-onboard.js).
   4. Carte « Ambiance du site » dans Paramètres (fond, saisons, personnage du quiz, vitrine).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const JS=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.motion==='off'||document.body.classList.contains('kc-no-motion');

/* ───────── 1. Fond d'écran ───────── */
const GRADS={
  aurore:['Aurore','#6366f1','#a855f7','#ec4899','#22d3ee'],
  ocean:['Océan','#0ea5e9','#2563eb','#14b8a6','#38bdf8'],
  coucher:['Coucher de soleil','#f97316','#ec4899','#facc15','#f43f5e'],
  foret:['Forêt','#16a34a','#65a30d','#0d9488','#84cc16'],
  nuit:['Nuit étoilée','#0f172a','#312e81','#1e3a8a','#4c1d95'],
  pastel:['Pastel','#fbcfe8','#bfdbfe','#ddd6fe','#bbf7d0'],
  /* v86 : nouveaux fonds */
  lavande:['Lavande','#a78bfa','#c4b5fd','#818cf8','#f0abfc'],
  menthe:['Menthe','#34d399','#5eead4','#a7f3d0','#22d3ee'],
  peche:['Pêche','#fdba74','#fda4af','#fcd34d','#fb7185'],
  sakura:['Sakura','#f9a8d4','#fbcfe8','#fecdd3','#c4b5fd'],
  glacier:['Glacier','#a5f3fc','#bfdbfe','#e0f2fe','#c7d2fe'],
  minuit:['Minuit','#020617','#1e1b4b','#0c4a6e','#312e81'],
  braise:['Braise','#7f1d1d','#dc2626','#f97316','#991b1b'],
  sable:['Sable','#fde68a','#fcd34d','#fef3c7','#fdba74'],
  emeraude:['Émeraude','#064e3b','#059669','#10b981','#065f46'],
  neon:['Néon','#f0abfc','#22d3ee','#a3e635','#f472b6'],
  arcenciel:['Arc-en-ciel','#f87171','#fbbf24','#34d399','#60a5fa'],
  ardoise:['Ardoise','#334155','#475569','#1e293b','#64748b']
};
const SEAS={
  printemps:['Printemps','#fbcfe8','#bbf7d0','#fde68a','#f9a8d4'],
  ete:['Été','#38bdf8','#facc15','#fb923c','#22d3ee'],
  automne:['Automne','#ea580c','#b45309','#facc15','#9a3412'],
  hiver:['Hiver','#bfdbfe','#e0f2fe','#c7d2fe','#94a3b8']
};
function seasonNow(d){d=d||new Date();const m=d.getMonth()+1,dd=d.getDate(),k=m*100+dd;
  return k>=320&&k<621?'printemps':k>=621&&k<923?'ete':k>=923&&k<1221?'automne':'hiver';}
function wall(){return Object.assign({t:'none',g:'aurore',veil:62,blur:0},J('kp_wall',{}));}
function grad(c){return `linear-gradient(120deg,${c[1]},${c[2]},${c[3]},${c[4]},${c[1]})`;}
let cityT=0;
function applyWall(){
  const w=wall(),html=document.documentElement;
  let el=$('kc-wall');
  if(el){delete el.dataset.own;delete el.dataset.mine;}   /* v88 : photo propre à un écran (kc-colors.js) remise après */
  try{lookWall(w,html,el);}finally{if(typeof window.kcWallScrApply==='function')setTimeout(window.kcWallScrApply,0);}
}
window.kcLookWallApply=applyWall;
function lookWall(w,html,el){
  if(w.t==='none'){if(el)el.remove();html.classList.remove('kc-wp');clearInterval(cityT);return;}
  if(!el){el=document.createElement('div');el.id='kc-wall';el.setAttribute('aria-hidden','true');el.innerHTML='<div class="kcw-img"></div><div class="kcw-veil"></div>';document.body.insertBefore(el,document.body.firstChild);}
  html.classList.add('kc-wp');
  const img=el.querySelector('.kcw-img');img.className='kcw-img';img.style.cssText='';img.innerHTML='';clearInterval(cityT);
  el.style.setProperty('--veil',(Math.max(0,Math.min(95,w.veil))/100).toFixed(2));
  if(w.t==='photo'){const src=LS('kp_wall_img','');if(src){img.style.backgroundImage=`url("${src}")`;img.classList.add('photo');img.style.filter=w.blur?`blur(${w.blur}px)`:'';}}
  else if(w.t==='grad'){img.style.backgroundImage=grad(GRADS[w.g]||GRADS.aurore);img.classList.add('grad');}
  else if(w.t==='season'){const s=seasonNow();img.style.backgroundImage=grad(SEAS[s]);img.classList.add('grad','season-'+s);}
  else if(w.t==='city'){img.classList.add('city');cityWall(img);cityT=setInterval(()=>{if(!document.hidden)cityWall(img);},10*60e3);}
}
function cityWall(img){
  if(typeof window.kcCityScene!=='function')return;
  let meta=null;try{meta=JSON.parse(localStorage.getItem('kcu_city_meta')||'null');}catch(e){}
  const lv=(()=>{try{return typeof gamLevelInfo==='function'?gamLevelInfo(G('gam',{}).xp||0).level:1;}catch(e){return 1;}})();
  img.innerHTML='<div class="kcw-cs"></div>';const box=img.firstChild;
  const fit=()=>{const k=Math.max(innerWidth/640,innerHeight/300);box.style.transform=`translate(-50%,-50%) scale(${k.toFixed(3)})`;};
  window.kcCityScene({el:box,pop:meta&&meta.pop||0,lv});fit();
  if(!img._rs){img._rs=1;addEventListener('resize',fit);}
}
async function pickPhoto(){
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;
    const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{
      const k=Math.min(1,2200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      try{localStorage.setItem('kp_wall_img',c.toDataURL('image/jpeg',.84));}catch(e){notify('Photo trop lourde pour la mémoire du navigateur','err');return;}
      JS('kp_wall',Object.assign(wall(),{t:'photo'}));applyWall();renderCard();notify('Fond d’écran mis à jour','ok');};im.src=fr.result;};fr.readAsDataURL(f);};
  inp.click();
}

/* ───────── 2. Thèmes de saison ───────── */
const FEST={noel:{n:'Noël',ic:'ac_unit',hat:'noel'},halloween:{n:'Halloween',ic:'nights_stay',hat:'sorcier'},printemps:{n:'Printemps',ic:'local_florist',hat:'fleurs'}};
/* v205 : les saisons ne s'allument plus toutes seules ; celui qui les avait déjà les garde */
try{if(localStorage.getItem('kp_season')==null)localStorage.setItem('kp_season',localStorage.getItem('kp_onb')?'auto':'off');}catch(e){}
function festNow(){
  const f=sessionStorage.getItem('kp_season_try');if(f&&FEST[f])return f;
  if(LS('kp_season','off')==='off')return null;
  const d=new Date(),m=d.getMonth()+1,dd=d.getDate(),k=m*100+dd;
  if(m===12)return 'noel';
  if((m===10&&dd>=24)||(m===11&&dd<=1))return 'halloween';
  if(k>=320&&k<=430)return 'printemps';
  return null;
}
/* le personnage s'habille tout seul */
(function wrapAv(){
  const A=window.gamAvatarSVG;if(typeof A!=='function'){setTimeout(wrapAv,300);return;}if(A._kcs)return;
  const w=function(ch,size){
    try{const f=festNow(),edit=document.querySelector('#modal-gam-char.open');if(f&&!edit&&LS('kp_season_char','1')!=='0'&&ch&&typeof ch==='object'&&!ch._noFest&&!ch.hat){ch=Object.assign({},ch,{hat:FEST[f].hat});}}catch(e){}
    return A.call(this,ch,size);
  };w._kcs=true;window.gamAvatarSVG=w;
})();
let PT={raf:0,cv:null,ps:[],kind:null,last:0};
function particles(){
  const f=festNow(),hide=!f||reduce()||/^(quiz|annales|concept-fc|city|house)$/.test(document.body.dataset.screen||'');
  document.documentElement.dataset.fest=f||'';
  const H=document.documentElement;
  if(hide){if(PT.cv){PT.cv.remove();PT.cv=null;}cancelAnimationFrame(PT.raf);PT.raf=0;H.classList.remove('kc-fxp');return;}
  /* v86 : les particules passent DERRIÈRE le contenu (z-index:-1, fond de page transparent, couleur reportée sur <html>) */
  try{const bg=getComputedStyle(document.body).getPropertyValue('--kc-bg').trim();if(bg)H.style.setProperty('--kc-fx-bg',bg);}catch(e){}
  H.classList.add('kc-fxp');
  if(!PT.cv){PT.cv=document.createElement('canvas');PT.cv.id='kc-season';PT.cv.setAttribute('aria-hidden','true');const w=$('kc-wall');document.body.insertBefore(PT.cv,w?w.nextSibling:document.body.firstChild);}
  if(PT.kind!==f){PT.kind=f;PT.ps=[];}
  size();if(!PT.raf)PT.raf=requestAnimationFrame(tick);
}
function size(){if(!PT.cv)return;const d=Math.min(2,devicePixelRatio||1);PT.cv.width=innerWidth*d;PT.cv.height=innerHeight*d;PT.cv.style.width=innerWidth+'px';PT.cv.style.height=innerHeight+'px';PT.d=d;}
function spawn(top){
  const W=innerWidth,H=innerHeight,k=PT.kind;
  if(k==='noel')return {x:Math.random()*W,y:top?-10:Math.random()*H,r:1.2+Math.random()*2.6,vy:.25+Math.random()*.6,vx:0,ph:Math.random()*6,a:.45+Math.random()*.45};
  if(k==='printemps')return {x:Math.random()*W,y:top?-12:Math.random()*H,r:4+Math.random()*4,vy:.35+Math.random()*.5,vx:.2+Math.random()*.4,ph:Math.random()*6,rot:Math.random()*6,a:.55+Math.random()*.35,c:['#f9a8d4','#fbcfe8','#fda4af','#fff1f2'][Math.floor(Math.random()*4)]};
  return {x:top?-30:Math.random()*W,y:40+Math.random()*H*.5,r:7+Math.random()*6,vx:.6+Math.random()*.9,vy:0,ph:Math.random()*6,a:.55};
}
function tick(t){
  PT.raf=0;if(!PT.cv||document.hidden){if(PT.cv)PT.raf=requestAnimationFrame(tick);return;}
  const x=PT.cv.getContext('2d'),d=PT.d||1,W=innerWidth,H=innerHeight,k=PT.kind;
  const N=k==='noel'?Math.round(W*H/26000):k==='printemps'?Math.round(W*H/60000):3;
  while(PT.ps.length<N)PT.ps.push(spawn(PT.ps.length>N/2));
  x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);
  const dark=document.body.classList.contains('dark');
  PT.ps.forEach((p,i)=>{
    p.ph+=.012;
    if(k==='noel'){p.y+=p.vy;p.x+=Math.sin(p.ph)*.3;x.globalAlpha=p.a;x.fillStyle=dark?'#fff':'#cbd5e1';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();}
    else if(k==='printemps'){p.y+=p.vy;p.x+=p.vx+Math.sin(p.ph)*.4;p.rot+=.01;x.globalAlpha=p.a;x.save();x.translate(p.x,p.y);x.rotate(p.rot+Math.sin(p.ph));x.fillStyle=p.c;x.beginPath();x.ellipse(0,0,p.r,p.r*.55,0,0,7);x.fill();x.restore();}
    else{p.x+=p.vx;p.y+=Math.sin(p.ph*3)*.6;x.globalAlpha=p.a;x.fillStyle=dark?'#e9d5ff':'#1f2937';const f=Math.sin(p.ph*14)*.5+.5,r=p.r;
      x.beginPath();x.moveTo(p.x,p.y);x.quadraticCurveTo(p.x-r*.9,p.y-r*(.3+f*.6),p.x-r*1.6,p.y-r*.1);x.quadraticCurveTo(p.x-r*.9,p.y+r*.05,p.x,p.y+r*.25);
      x.quadraticCurveTo(p.x+r*.9,p.y+r*.05,p.x+r*1.6,p.y-r*.1);x.quadraticCurveTo(p.x+r*.9,p.y-r*(.3+f*.6),p.x,p.y);x.fill();}
    if(p.y>H+14||p.x>W+40)PT.ps[i]=spawn(true);
  });
  x.globalAlpha=1;
  PT.raf=requestAnimationFrame(tick);
}
addEventListener('resize',()=>{if(PT.cv)size();});
new MutationObserver(particles).observe(document.body,{attributes:true,attributeFilter:['data-screen','class']});
window.kcSeasonTry=function(f){
  if(f&&FEST[f])sessionStorage.setItem('kp_season_try',f);else sessionStorage.removeItem('kp_season_try');
  particles();refreshAv();renderCard();
};
function refreshAv(){try{if(typeof gamRefreshUI==='function')gamRefreshUI();}catch(e){}try{if(typeof renderHome==='function'&&document.body.dataset.screen==='home')renderHome();}catch(e){}}

/* ───────── 3. Profil vitrine ───────── */
const BANNERS={
  aurore:['Aurore','linear-gradient(120deg,#6366f1,#a855f7 50%,#ec4899)'],ocean:['Océan','linear-gradient(120deg,#0ea5e9,#2563eb 60%,#14b8a6)'],
  coucher:['Coucher de soleil','linear-gradient(120deg,#f97316,#ec4899 55%,#facc15)'],foret:['Forêt','linear-gradient(120deg,#14532d,#16a34a 55%,#a3e635)'],
  nuit:['Nuit','radial-gradient(circle at 20% 30%,#fff 0 1px,transparent 1.5px),radial-gradient(circle at 70% 60%,#fff 0 1px,transparent 1.5px),radial-gradient(circle at 45% 20%,#fff 0 .8px,transparent 1.2px),linear-gradient(135deg,#0f172a,#312e81)'],
  bonbon:['Bonbon','repeating-linear-gradient(45deg,#fbcfe8 0 14px,#fce7f3 14px 28px)'],
  cobalt:['Cobalt','linear-gradient(120deg,#1e3a8a,#2b5cff)'],
  or:['Or','linear-gradient(120deg,#78350f,#f59e0b 50%,#fde68a)'],
  menthe:['Menthe','linear-gradient(120deg,#0d9488,#5eead4)'],
  lave:['Lave','linear-gradient(120deg,#450a0a,#dc2626 55%,#fb923c)'],
  grille:['Cahier','linear-gradient(#93c5fd55 1px,transparent 1px) 0 0/100% 18px,linear-gradient(90deg,#fca5a5 2px,transparent 2px) 28px 0/100% 100% no-repeat,#f8fafc'],
  confetti:['Confettis','radial-gradient(circle at 15% 25%,#f43f5e 0 4px,transparent 5px),radial-gradient(circle at 60% 70%,#3b82f6 0 4px,transparent 5px),radial-gradient(circle at 85% 30%,#facc15 0 4px,transparent 5px),radial-gradient(circle at 35% 80%,#22c55e 0 4px,transparent 5px),#fff7ed'],
  /* v86 : nouvelles bannières */
  galaxie:['Galaxie','radial-gradient(ellipse at 30% 40%,#c084fc66,transparent 45%),radial-gradient(ellipse at 75% 60%,#22d3ee55,transparent 40%),radial-gradient(circle at 12% 20%,#fff 0 1px,transparent 1.6px),radial-gradient(circle at 58% 18%,#fff 0 1.2px,transparent 1.8px),radial-gradient(circle at 88% 74%,#fff 0 1px,transparent 1.6px),radial-gradient(circle at 40% 82%,#fff 0 .8px,transparent 1.3px),linear-gradient(135deg,#020617,#1e1b4b 55%,#0c4a6e)'],
  boreale:['Aurore boréale','radial-gradient(ellipse 60% 80% at 30% 100%,#22c55e99,transparent 60%),radial-gradient(ellipse 50% 70% at 70% 100%,#06b6d499,transparent 60%),radial-gradient(ellipse 40% 60% at 55% 90%,#a855f777,transparent 60%),linear-gradient(#020617,#0f172a)'],
  sakura:['Sakura','radial-gradient(circle at 20% 30%,#fff 0 3px,transparent 4px),radial-gradient(circle at 65% 55%,#fff 0 2.5px,transparent 3.5px),radial-gradient(circle at 85% 25%,#fff 0 2px,transparent 3px),linear-gradient(120deg,#fbcfe8,#f9a8d4 50%,#fda4af)'],
  vagues:['Vagues','radial-gradient(circle at 50% 120%,transparent 38%,#ffffff33 39% 41%,transparent 42%) 0 0/60px 30px,linear-gradient(180deg,#0ea5e9,#1d4ed8)'],
  montagnes:['Montagnes','linear-gradient(160deg,transparent 55%,#1e293b 55.5%) 0 100%/50% 70% no-repeat,linear-gradient(200deg,transparent 50%,#334155 50.5%) 100% 100%/60% 80% no-repeat,linear-gradient(160deg,transparent 48%,#475569 48.5%) 40% 100%/45% 60% no-repeat,linear-gradient(#fb923c,#fcd34d 60%,#fde68a)'],
  neon:['Néon','linear-gradient(90deg,transparent 49.5%,#f0abfc55 50%,transparent 50.5%) 0 0/28px 100%,linear-gradient(transparent 49%,#22d3ee55 50%,transparent 51%) 0 0/100% 22px,linear-gradient(120deg,#1e1b4b,#581c87 50%,#0e7490)'],
  holo:['Holographique','linear-gradient(115deg,#a5f3fc,#f0abfc 25%,#fde68a 50%,#a7f3d0 75%,#c4b5fd)'],
  damier:['Damier','conic-gradient(#ffffff22 25%,transparent 0 50%,#ffffff22 0 75%,transparent 0) 0 0/28px 28px,linear-gradient(120deg,#e11d48,#f43f5e)'],
  carbone:['Carbone','repeating-linear-gradient(45deg,#ffffff0a 0 4px,transparent 4px 8px),linear-gradient(135deg,#111827,#374151)'],
  plage:['Plage','linear-gradient(#38bdf8 0 45%,#7dd3fc 45% 58%,#fde68a 58%)'],
  coeurs:['Cœurs','radial-gradient(circle at 30% 40%,#fb7185 0 5px,transparent 6px),radial-gradient(circle at 36% 40%,#fb7185 0 5px,transparent 6px),radial-gradient(circle at 70% 60%,#f472b6 0 4px,transparent 5px),radial-gradient(circle at 75% 60%,#f472b6 0 4px,transparent 5px),linear-gradient(120deg,#ffe4e6,#fce7f3)'],
  ville:['Ville la nuit','linear-gradient(transparent 62%,#0f172a 62%) 0 0/100% 100%,repeating-linear-gradient(90deg,#1e293b 0 30px,transparent 30px 44px,#334155 44px 70px,transparent 70px 80px) 0 100%/100% 55% no-repeat,radial-gradient(circle at 80% 22%,#fef9c3 0 10px,transparent 11px),linear-gradient(#312e81,#7c3aed 70%,#f472b6)'],
  medecine:['Santé','radial-gradient(circle at 85% 50%,#ffffff 0 4px,transparent 5px),linear-gradient(90deg,transparent 47%,#ffffff55 47% 53%,transparent 53%) 85% 50%/40px 40px no-repeat,linear-gradient(transparent 47%,#ffffff55 47% 53%,transparent 53%) 85% 50%/40px 40px no-repeat,linear-gradient(120deg,#0891b2,#14b8a6 60%,#22c55e)'],
  automne:['Automne','radial-gradient(circle at 20% 70%,#fbbf24 0 5px,transparent 6px),radial-gradient(circle at 55% 30%,#f97316 0 4px,transparent 5px),radial-gradient(circle at 80% 65%,#dc2626 0 5px,transparent 6px),linear-gradient(120deg,#78350f,#c2410c 55%,#f59e0b)']
};
/* v86 : badges — paliers bronze → diamant, visibles même verrouillés (avec la progression) */
const TIER=[['bronze','#c07a3e'],['argent','#8a97a8'],['or','#e1a20f'],['diamant','#22b8cf']];
function bestRun(){
  let rec=0;try{const dc=(typeof kcDayMap==='function'?kcDayMap():G('dailyCounts',{}))||{};const ks=Object.keys(dc).filter(k=>dc[k]>0).sort();let run=0,prev=null;
    ks.forEach(k=>{const d=new Date(k);if(prev&&Math.round((d-prev)/864e5)===1)run++;else run=1;prev=d;rec=Math.max(rec,run);});}catch(e){}
  try{rec=Math.max(rec,+LS('kp_streak_best','0')||0);}catch(e){}
  return Math.max(rec,(G('stats',{})||{}).streak||0);
}
function badgeCatalog(){
  const st=G('stats',{})||{},gam=G('gam',{})||{},sh=G('sessionHistory',[])||[];
  let lv=1;try{lv=typeof gamLevelFromXP==='function'?gamLevelFromXP(gam.xp||0):typeof gamLevelInfo==='function'?gamLevelInfo(gam.xp||0).level:1;}catch(e){}
  const tot=st.totalAnswered||0,acc=tot>=50?Math.round((st.totalCorrect||0)/tot*100):0,run=bestRun();
  const fc=(G('concepts',[])||[]).filter(c=>c&&c.term).length;
  const _ar=G('archivedFolders',{})||{},done=(G('folders',[])||[]).filter(f=>_ar[f.id]).length;   /* v142 : les cours finis ne comptent pas comme des matières */
  let maps=0;try{maps=(JSON.parse(localStorage.getItem('kcu_maps')||'[]')||[]).length;}catch(e){}
  let m=null;try{m=JSON.parse(localStorage.getItem('kcu_city_meta')||'null');}catch(e){}
  const pop=m&&m.pop||0,surv=+(LS('kcu_best_survival','0')||0)||0;
  const perfect=sh.filter(x=>x&&x.total>=10&&x.correct===x.total).length;
  const hours=sh.map(x=>{const t=x&&(x.ts||Date.parse(x.date||''));return t?new Date(t).getHours():null;}).filter(h=>h!=null);
  const early=hours.filter(h=>h>=5&&h<8).length,night=hours.filter(h=>h>=23||h<4).length;
  let pomo=0;try{const p=JSON.parse(localStorage.getItem('kine_pomodoro')||'{}');pomo=p.total||p.totalCycles||Object.values(p.days||{}).reduce((a,b)=>a+(+b||0),0)||0;}catch(e){}
  const L=[];
  const tiered=(id,ic,name,val,steps,fmt)=>{let t=-1;steps.forEach((x,i)=>{if(val>=x)t=i;});const next=steps[t+1];
    L.push({id,ic,t:t>=0?fmt(steps[t]):name,name,c:t>=0?TIER[Math.min(3,t)][1]:'#94a3b8',tier:t>=0?TIER[Math.min(3,t)][0]:'',got:t>=0,prog:next?Math.min(1,val/next):1,next:next?fmt(next):'',val});};
  const one=(id,ic,t,got,c,hint)=>L.push({id,ic,t,name:t,c,got:!!got,tier:got?'spécial':'',prog:got?1:0,next:hint||''});
  L.push({id:'lv',ic:'military_tech',t:'Niveau '+lv,name:'Niveau',c:'#2b5cff',got:true,tier:'',prog:1});
  tiered('st','local_fire_department','Série de jours',run,[3,7,30,100],n=>'Série de '+n+' jours');
  tiered('q','quiz','Questions',tot,[100,1000,5000,10000],n=>n.toLocaleString('fr-FR')+' questions');
  tiered('prec','target','Précision',acc,[70,80,90,95],n=>'Précision '+n+' %');
  tiered('fc','style','Flashcards',fc,[50,200,500,1000],n=>n+' flashcards');
  tiered('done','task_alt','Matières terminées',done,[1,3,6,10],n=>n+' matière'+(n>1?'s':'')+' terminée'+(n>1?'s':''));
  tiered('surv','favorite','Mode Survie',surv,[10,25,50,100],n=>'Survie : '+n+' d’affilée');
  tiered('perf','workspace_premium','Sans-faute',perfect,[1,5,20,50],n=>n+' sans-faute'+(n>1?'s':''));
  tiered('city','location_city','Ma ville',pop,[100,500,2000,10000],n=>n.toLocaleString('fr-FR')+' habitants');
  tiered('pomo','timer','Pomodoro',pomo,[10,50,200,500],n=>n+' Pomodoros');
  tiered('map','account_tree','Cartes mentales',maps,[1,5,15,40],n=>n+' carte'+(n>1?'s':'')+' mentale'+(n>1?'s':''));
  one('early','wb_twilight','Lève-tôt',early>=5,'#f59e0b','5 révisions avant 8 h');
  one('night','bedtime','Oiseau de nuit',night>=5,'#6366f1','5 révisions après 23 h');
  if(m&&m.name)one('maire','location_city','Maire de '+String(m.name).slice(0,24),true,'#12a35e');
  const pf=LS('kp_prof','').replace(/"/g,''),P=window.KC_PROFS||{};if(P[pf])one('fil',P[pf].ic,P[pf].n,true,'#0a92d1');
  const sc=LS('kp_school','').trim();if(sc)one('ecole','apartment',sc.slice(0,28),true,'#7c4deb');
  return L;
}
function myBadges(){return badgeCatalog().filter(b=>b.got);}
function vit(){const v=Object.assign({b:'aurore',g:'lv',gs:null,bio:'',city:true},J('kp_vitrine',{}));if(!Array.isArray(v.gs))v.gs=v.g?[v.g]:['lv'];return v;}
window.kcVitrineData=function(){
  const v=vit(),bs=myBadges(),pickB=id=>bs.find(x=>x.id===id);
  const chosen=v.gs.map(pickB).filter(Boolean);if(!chosen.length&&bs[0])chosen.push(bs[0]);
  let m=null;try{m=JSON.parse(localStorage.getItem('kcu_city_meta')||'null');}catch(e){}
  const o={b:v.b,bio:String(v.bio||'').slice(0,120)};
  if(chosen[0])o.g={ic:chosen[0].ic,t:chosen[0].t,c:chosen[0].c};
  o.gs=chosen.slice(0,3).map(b=>({ic:b.ic,t:b.t,c:b.c}));
  if(v.b==='photo'){const bi=LS('kp_vitrine_img','');if(bi)o.bi=bi;else o.b='aurore';}
  if(v.city&&m)o.c={n:String(m.name||'').slice(0,28),p:m.pop|0};
  if(/^#[0-9a-f]{6}$/i.test(v.ac||''))o.ac=v.ac;
  return o;
};
function banBg(v){if(v&&v.b==='photo'&&v.bi&&/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v.bi))return `url('${v.bi}') center/cover`;const B=BANNERS[v&&v.b]||BANNERS.aurore;return B[1];}
/* carte vitrine (moi ou un ami) */
window.kcVitrineHTML=function(p,me){
  const v=me?window.kcVitrineData():(p&&p.avatar&&p.avatar._v)||null;
  if(!v&&!me)return '';
  const nm=me?(LS('kp_firstname','')||'Moi'):(p.display_name||p.username||'');
  const P=window.KC_PROFS||{},f=me?LS('kp_prof','').replace(/"/g,''):(p.avatar&&p.avatar._f),e=me?LS('kp_school',''):(p.avatar&&p.avatar._e);
  const av=typeof gamAvatarSVG==='function'?gamAvatarSVG(me?(G('gam',{}).char||{}):p.avatar,92):'';
  const gs=(v&&Array.isArray(v.gs)&&v.gs.length?v.gs:v&&v.g?[v.g]:[]).slice(0,3);
  const ac=v&&/^#[0-9a-f]{6}$/i.test(v.ac||'')?v.ac:'';
  return `<div class="kvt${ac?' kvt-acc':''}"${ac?` style="--kvt-ac:${ac}"`:''}>
    <div class="kvt-ban" style="background:${esc(banBg(v))}">${v&&v.c&&v.b!=='photo'?`<div class="kvt-city" data-pop="${v.c.p|0}"></div>`:''}</div>
    <div class="kvt-row"><div class="kvt-av">${av}</div>
      <div class="kvt-tx"><b>${esc(nm)}</b><span>${[f&&P[f]?P[f].n:'',e||''].filter(Boolean).map(esc).join(' · ')}</span></div>
      ${me?`<button type="button" class="btn btn-g btn-sm kvt-edit" onclick="kcVitrineEdit()"><span class="ms" style="font-size:16px">edit</span>Modifier</button>`:''}</div>
    ${gs.length?`<div class="kvt-badges">${gs.map(g=>`<span class="kvt-badge" style="--c:${esc(g.c||'#2b5cff')}"><span class="ms">${esc(g.ic||'star')}</span>${esc(g.t)}</span>`).join('')}</div>`:''}
    ${v&&v.bio?`<p class="kvt-bio">${esc(v.bio)}</p>`:''}
    ${v&&v.c&&v.c.n?`<small class="kvt-cn"><span class="ms">location_city</span>${esc(v.c.n)} · ${(v.c.p|0).toLocaleString('fr-FR')} habitants</small>`:''}
  </div>`;
};
function fillCities(root){
  (root||document).querySelectorAll('.kvt-city:not(.done)').forEach(el=>{el.classList.add('done');
    try{if(typeof window.kcCityScene==='function'){const box=document.createElement('div');box.className='kvt-cs';el.appendChild(box);window.kcCityScene({el:box,pop:+el.dataset.pop||0,lv:5});}}catch(e){}});
}
/* photo de bannière — v87 (26 nov. 2026) : on la CADRE soi-même (glisser, zoom, « photo entière » pour les photos
   verticales, fond flouté autour), format 3:1 plus grand (960×320). Original gardé (kp_vitrine_src) pour recadrer plus tard. */
/* v88 (27 nov. 2026) : galerie de photos de bannière — kp_vitrine_gal [{id,img,src,crop}] (8 max, grande mémoire).
   Avant : une seule photo, et la tuile « Changer » rouvrait l'ANCIENNE photo à recadrer (on croyait avoir changé). */
function gal(){let a=J('kp_vitrine_gal',null);if(!Array.isArray(a)){a=[];const img=LS('kp_vitrine_img','');if(img){a.push({id:'p0',img,src:LS('kp_vitrine_src','')||'',crop:J('kp_vitrine_crop',null)});try{localStorage.setItem('kp_vitrine_gal',JSON.stringify(a));}catch(e){}const o=vit();if(o.b==='photo'&&!o.pi){o.pi='p0';JS('kp_vitrine',o);}}}return a;}
function galSave(a){try{localStorage.setItem('kp_vitrine_gal',JSON.stringify(a.slice(0,8)));return true;}catch(e){notify('Mémoire pleine : retire une photo de la galerie','err');return false;}}
function galUse(it){try{localStorage.setItem('kp_vitrine_img',it.img);localStorage.setItem('kp_vitrine_src',it.src||it.img);if(it.crop)localStorage.setItem('kp_vitrine_crop',JSON.stringify(it.crop));else localStorage.removeItem('kp_vitrine_crop');}catch(e){}
  const o=vit();o.b='photo';o.pi=it.id;JS('kp_vitrine',o);}
let CROP_ID=null;   /* photo de la galerie en cours de recadrage (null = nouvelle photo) */
function pickBanner(done){CROP_ID=null;
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{
    const M=1600,k=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);const src=c.toDataURL('image/jpeg',.86);
    try{localStorage.removeItem('kp_vitrine_crop');}catch(e){}
    bannerCrop(src,null,done);};im.onerror=()=>notify('Image illisible','err');im.src=fr.result;};fr.readAsDataURL(f);};
  inp.click();
}
function bannerCrop(src,st,done){
  const old=$('kbc');if(old)old.remove();
  st=Object.assign({fit:'cover',z:1,x:0,y:0},st||J('kp_vitrine_crop',null)||{});
  const ov=document.createElement('div');ov.id='kbc';ov.className='kbc';
  ov.innerHTML=`<div class="kbc-box" role="dialog" aria-modal="true" aria-label="Cadrer la bannière">
    <div class="kbc-h"><span class="ms">crop</span><div><b>Cadre ta bannière</b><small>Glisse la photo avec la souris ou le doigt · molette ou curseur pour zoomer</small></div><button type="button" class="kbc-x" data-k="x" aria-label="Fermer"><span class="ms">close</span></button></div>
    <div class="kbc-frame"><div class="kbc-bg"></div><img class="kbc-img" alt="" draggable="false"><div class="kbc-grid"></div></div>
    <div class="kbc-ctl">
      <div class="kbc-seg"><button type="button" data-fit="cover"><span class="ms">crop</span>Remplir</button><button type="button" data-fit="contain"><span class="ms">fit_screen</span>Photo entière</button></div>
      <label class="kbc-z"><span class="ms">zoom_out</span><input type="range" min="1" max="4" step="0.01" aria-label="Zoom"><span class="ms">zoom_in</span></label>
      <button type="button" class="btn btn-g btn-sm" data-k="center"><span class="ms">center_focus_strong</span>Centrer</button>
    </div>
    <div class="kbc-f"><button type="button" class="btn btn-g" data-k="other"><span class="ms">add_photo_alternate</span>Autre photo</button><span style="flex:1"></span><button type="button" class="btn btn-g" data-k="x">Annuler</button><button type="button" class="btn btn-p" data-k="ok"><span class="ms">check</span>Utiliser ce cadrage</button></div>
  </div>`;
  document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add('open'));
  const fr=ov.querySelector('.kbc-frame'),img=ov.querySelector('.kbc-img'),rg=ov.querySelector('.kbc-z input'),bg=ov.querySelector('.kbc-bg');
  bg.style.backgroundImage=`url("${src}")`;
  let IW=1,IH=1;
  const dims=()=>{const r=fr.getBoundingClientRect();return {W:r.width,H:r.height};};
  const base=()=>{const {W,H}=dims();return st.fit==='cover'?Math.max(W/IW,H/IH):Math.min(W/IW,H/IH);};
  function clamp(){const {W,H}=dims(),s=base()*st.z,w=IW*s/W,h=IH*s/H;   /* en fractions du cadre */
    if(st.fit==='cover'||w>=1)st.x=Math.max(-(w-1)/2,Math.min((w-1)/2,st.x));else st.x=Math.max(-(1-w)/2,Math.min((1-w)/2,st.x));
    if(st.fit==='cover'||h>=1)st.y=Math.max(-(h-1)/2,Math.min((h-1)/2,st.y));else st.y=Math.max(-(1-h)/2,Math.min((1-h)/2,st.y));}
  function draw(){clamp();const {W,H}=dims(),s=base()*st.z;
    img.style.width=IW*s+'px';img.style.height=IH*s+'px';
    img.style.transform=`translate(${(W-IW*s)/2+st.x*W}px,${(H-IH*s)/2+st.y*H}px)`;
    rg.value=st.z;ov.querySelectorAll('[data-fit]').forEach(b=>b.classList.toggle('on',b.dataset.fit===st.fit));
    bg.style.opacity=st.fit==='contain'?'1':'0';}
  img.onload=()=>{IW=img.naturalWidth||1;IH=img.naturalHeight||1;if(!st._set&&IH>IW*0.9&&!J('kp_vitrine_crop',null)){st.fit='cover';st.y=0;}draw();};
  img.src=src;
  let drag=null;
  fr.addEventListener('pointerdown',e=>{e.preventDefault();fr.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,sx:st.x,sy:st.y};fr.classList.add('drag');});
  fr.addEventListener('pointermove',e=>{if(!drag)return;const {W,H}=dims();st.x=drag.sx+(e.clientX-drag.x)/W;st.y=drag.sy+(e.clientY-drag.y)/H;draw();});
  const up=()=>{drag=null;fr.classList.remove('drag');};fr.addEventListener('pointerup',up);fr.addEventListener('pointercancel',up);
  fr.addEventListener('wheel',e=>{e.preventDefault();st.z=Math.max(1,Math.min(4,st.z*(e.deltaY<0?1.08:1/1.08)));draw();},{passive:false});
  rg.addEventListener('input',()=>{st.z=+rg.value;draw();});
  const rs=()=>draw();addEventListener('resize',rs);
  const close=()=>{removeEventListener('resize',rs);document.removeEventListener('keydown',key,true);ov.classList.remove('open');setTimeout(()=>ov.remove(),180);};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();close();}};document.addEventListener('keydown',key,true);
  ov.addEventListener('click',e=>{
    const f=e.target.closest('[data-fit]');if(f){st.fit=f.dataset.fit;st.z=1;st.x=0;st.y=0;draw();return;}
    const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
    if(k==='x')close();else if(k==='center'){st.x=0;st.y=0;draw();}
    else if(k==='other'){close();pickBanner(done);}
    else if(k==='ok'){
      const OW=960,OH=320,c=document.createElement('canvas');c.width=OW;c.height=OH;const x=c.getContext('2d');
      if(st.fit==='contain'){   /* fond flouté : image réduite puis agrandie */
        const t=document.createElement('canvas');t.width=48;t.height=16;const tx=t.getContext('2d');const kc=Math.max(48/IW,16/IH);tx.drawImage(img,(48-IW*kc)/2,(16-IH*kc)/2,IW*kc,IH*kc);
        x.imageSmoothingQuality='high';x.drawImage(t,0,0,OW,OH);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,0,OW,OH);}
      const {W,H}=dims(),s=base()*st.z,k2=OW/W;
      x.drawImage(img,((W-IW*s)/2+st.x*W)*k2,((H-IH*s)/2+st.y*H)*k2,IW*s*k2,IH*s*k2);
      let url='';for(const q of [.74,.64,.54,.44]){url=c.toDataURL('image/webp',q);if(!/^data:image\/webp/.test(url))url=c.toDataURL('image/jpeg',q);if(url.length<95000)break;}
      try{localStorage.setItem('kp_vitrine_img',url);}catch(e2){notify('Photo trop lourde','err');return;}
      const crop={fit:st.fit,z:st.z,x:st.x,y:st.y};
      try{localStorage.setItem('kp_vitrine_src',src);localStorage.setItem('kp_vitrine_crop',JSON.stringify(crop));}catch(e2){}
      /* v88 : rangée dans la galerie (nouvelle photo devant, photo recadrée mise à jour) */
      const g=gal();let it=CROP_ID&&g.find(x=>x.id===CROP_ID);
      if(it){it.img=url;it.src=src;it.crop=crop;}else{it={id:'p'+Date.now().toString(36),img:url,src,crop};g.unshift(it);}
      if(!galSave(g)){it.src='';galSave(g);}
      const o=vit();o.b='photo';o.pi=it.id;JS('kp_vitrine',o);CROP_ID=null;close();notify(it?'Bannière enregistrée':'Bannière cadrée','ok');done&&done();}
  });
}
window.kcBannerCrop=function(done,id){const g=gal(),o=vit(),it=g.find(x=>x.id===(id||o.pi))||null;
  const src=it?(it.src||it.img):(LS('kp_vitrine_src','')||LS('kp_vitrine_img',''));if(!src){pickBanner(done);return;}
  CROP_ID=it?it.id:null;bannerCrop(src,it&&it.crop?it.crop:null,done);};
window.kcVitrineEdit=function(){
  if(typeof window.kcDlg!=='function')return;
  const body=()=>{const v=vit(),cat=badgeCatalog(),img=LS('kp_vitrine_img',''),G2=gal();
    const got=cat.filter(b=>b.got),lock=cat.filter(b=>!b.got);
    return `<div class="kvt-ed">${window.kcVitrineHTML(null,true).replace('kvt-edit','kvt-edit hide')}
    <div class="kvt-l">Bannière</div><div class="kvt-bans">
      <button type="button" class="kvt-banph kvt-banadd" data-vnew="1" title="Ajouter une photo"><span class="ms">add_photo_alternate</span><span>Ajouter</span></button>
      ${G2.map(it=>`<span class="kvt-gal${v.b==='photo'&&v.pi===it.id?' on':''}"><button type="button" class="kvt-galb" data-vgal="${esc(it.id)}" style="background-image:url('${it.img}')" title="${v.b==='photo'&&v.pi===it.id?'Recadrer cette photo':'Mettre cette photo'}" aria-label="Ma photo"></button><button type="button" class="kvt-galx" data-vgdel="${esc(it.id)}" title="Retirer de mes photos" aria-label="Retirer de mes photos"><span class="ms">close</span></button></span>`).join('')}
      ${Object.entries(BANNERS).map(([k,b])=>`<button type="button" class="${v.b===k?'on':''}" data-vb="${k}" style="background:${b[1]}" title="${esc(b[0])}" aria-label="${esc(b[0])}"></button>`).join('')}</div>
    <div class="kvt-banact">${v.b==='photo'&&img?`<button type="button" class="btn btn-g btn-sm" data-vcrop="1"><span class="ms">crop</span>Recadrer cette photo</button>`:''}<button type="button" class="btn btn-g btn-sm" data-vnew="1"><span class="ms">add_photo_alternate</span>Ajouter une photo</button><small>${G2.length?'Tes photos restent ici : clique pour en changer.':'Tes photos ajoutées restent ici pour les remettre quand tu veux.'}</small></div>
    <div class="kvt-l">Couleur de ma carte</div><div class="kvt-acs">
      <button type="button" class="${!v.ac?'on':''}" data-vac="" title="Aucune"><span class="ms">block</span></button>
      ${['#e11d48','#ec4899','#f97316','#f59e0b','#22c55e','#14b8a6','#0ea5e9','#4f46e5','#7c3aed','#64748b'].map(c=>`<button type="button" class="${v.ac===c?'on':''}" data-vac="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>
    <div class="kvt-l">Mes badges <small>choisis-en jusqu’à 3 à montrer · ${got.length} gagnés sur ${cat.length}</small></div>
    <div class="kvt-bgrid">${got.map(b=>{const i=v.gs.indexOf(b.id);return `<button type="button" class="kvt-bdg${i>=0?' on':''}" data-vg="${b.id}" style="--c:${b.c}" title="${esc(b.t)}">${i>=0?`<i class="kvt-bn">${i+1}</i>`:''}<span class="kvt-medal"><span class="ms">${b.ic}</span></span><b>${esc(b.t)}</b>${b.tier?`<small>${esc(b.tier)}</small>`:''}</button>`;}).join('')}</div>
    ${lock.length?`<div class="kvt-l">À débloquer</div><div class="kvt-bgrid lock">${lock.map(b=>`<div class="kvt-bdg lock" title="${esc(b.next||'')}"><span class="kvt-medal"><span class="ms">${b.ic}</span></span><b>${esc(b.name)}</b><small>${esc(b.next||'')}</small><i class="kvt-pr"><u style="width:${Math.round((b.prog||0)*100)}%"></u></i></div>`).join('')}</div>`:''}
    <div class="kvt-l">Petite phrase</div><input class="fi" id="kvt-bio" maxlength="120" placeholder="ex : En route vers le D.E. !" value="${esc(v.bio)}">
    <label class="kvt-ck"><input type="checkbox" id="kvt-city"${v.city?' checked':''}> Montrer ma ville en miniature</label>
    <button type="button" class="btn btn-g btn-sm kvt-sch" data-vs="1"><span class="ms" style="font-size:16px">apartment</span>Changer mon école / ma filière</button>
    <small class="kvt-n">Tes amis voient ta vitrine dans ta fiche (Amis &amp; classement). Ton personnage animé est celui de « Mon personnage ».</small></div>`;};
  const D=window.kcDlg({title:'Ma vitrine',sub:'Ce que tes amis voient de toi',icon:'badge',body:body(),
    foot:'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-ok>Enregistrer</button>',
    onOpen:bg=>{bg.classList.add('kvt-dlg');fillCities(bg);
      const re=()=>{const sc=bg.querySelector('.kc-dlg-b').scrollTop;bg.querySelector('.kc-dlg-b').innerHTML=body();bg.querySelector('.kc-dlg-b').scrollTop=sc;fillCities(bg);};
      bg.addEventListener('click',e=>{
        if(e.target.closest('[data-vcrop]')){window.kcBannerCrop(re);return;}
        if(e.target.closest('[data-vnew]')){pickBanner(re);return;}
        const gd=e.target.closest('[data-vgdel]');if(gd){const id=gd.dataset.vgdel,g=gal().filter(x=>x.id!==id);galSave(g);const o=vit();
          if(o.pi===id){if(g[0])galUse(g[0]);else{o.b='aurore';o.pi='';JS('kp_vitrine',o);try{localStorage.removeItem('kp_vitrine_img');localStorage.removeItem('kp_vitrine_src');localStorage.removeItem('kp_vitrine_crop');}catch(_){}}}re();return;}
        const gb=e.target.closest('[data-vgal]');if(gb){const id=gb.dataset.vgal,it=gal().find(x=>x.id===id),o=vit();if(!it)return;
          if(o.b==='photo'&&o.pi===id){window.kcBannerCrop(re,id);return;}galUse(it);re();return;}
        if(e.target.closest('[data-vs]')){if(typeof window.kcEditSchool==='function'){D.close();setTimeout(window.kcEditSchool,220);}return;}
        const ab=e.target.closest('[data-vac]');if(ab){const o=vit();o.ac=ab.dataset.vac||'';JS('kp_vitrine',o);re();return;}
        const b=e.target.closest('[data-vb],[data-vg]');if(!b)return;const o=vit();
        if(b.dataset.vb==='photo'){pickBanner(re);return;}
        if(b.dataset.vb)o.b=b.dataset.vb;
        else{const id=b.dataset.vg,i=o.gs.indexOf(id);if(i>=0){if(o.gs.length>1)o.gs.splice(i,1);}else{o.gs.push(id);if(o.gs.length>3)o.gs.shift();}o.g=o.gs[0];}
        JS('kp_vitrine',o);re();});
      bg.addEventListener('change',e=>{if(e.target.id==='kvt-city'){const o=vit();o.city=e.target.checked;JS('kp_vitrine',o);re();}});
      bg.addEventListener('input',e=>{if(e.target.id==='kvt-bio'){const o=vit();o.bio=e.target.value;JS('kp_vitrine',o);}});},
    onOk:()=>{try{if(typeof socialPushProfile==='function')socialPushProfile(true);}catch(e){}myCard();notify('Vitrine enregistrée','ok');}});
  return D;
};
/* sur mon profil */
function myCard(){
  const s=$('screen-profil-hub');if(!s)return;
  let c=$('kvt-me');
  if(!c){const w=s.querySelector('.wrap,.hub-wrap')||s;c=document.createElement('div');c.id='kvt-me';
    const h=w.querySelector('.hub-header');if(h&&h.nextSibling)w.insertBefore(c,h.nextSibling);else w.insertBefore(c,w.firstChild);}
  c.innerHTML=window.kcVitrineHTML(null,true);fillCities(c);
}
new MutationObserver(()=>{if(document.body.dataset.screen==='profil-hub')myCard();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
/* dans la fiche d'un ami */
(function wrapFriend(){
  const F=window.socialOpenFriend;if(typeof F!=='function'){setTimeout(wrapFriend,500);return;}if(F._kvt)return;
  const w=async function(id){
    const r=await F.apply(this,arguments);
    try{const body=$('modal-soc-friend-body'),head=body&&body.querySelector('.sf-head');
      if(head&&!body.querySelector('.kvt')){
        const p=await _rpc('get_user_profile',{p_user:id}).catch(()=>null);
        if(p&&p.avatar&&p.avatar._v){head.insertAdjacentHTML('beforebegin',window.kcVitrineHTML(p,false));head.classList.add('kvt-under');fillCities(body);}
      }}catch(e){}
    return r;
  };w._kvt=true;window.socialOpenFriend=w;
})();

/* ───────── 4. Carte Paramètres ───────── */
function renderCard(){
  const anchor=$('mg-theme-grid')||$('kp-prof-grid');if(!anchor)return;
  const host=anchor.closest('.settings-card');if(!host)return;
  let c=$('kc-look-card');
  if(!c){c=document.createElement('div');c.className='settings-card';c.id='kc-look-card';host.after(c);}
  const w=wall(),f=festNow(),tr=sessionStorage.getItem('kp_season_try'),hid=typeof window.kcWallHidden==='function'?window.kcWallHidden():[];
  const tile=(t,g,label,bg)=>`<button type="button" class="kcl-t${w.t===t&&(!g||w.g===g)?' on':''}" data-wt="${t}"${g?` data-wg="${g}"`:''} style="${bg?'background:'+bg:''}"><span>${esc(label)}</span></button>`;
  c.innerHTML=`<div class="settings-card-hd" style="display:flex;align-items:center;gap:10px"><span class="ms" style="font-size:18px;color:var(--primary)">wallpaper</span>
      <div><div class="settings-card-title">Fond d’écran</div><div class="settings-card-desc">Tout ce qui se voit derrière tes pages : teinte, image, saisons</div></div></div>
    <div class="kcl-l">Teinte du fond</div>
    <div class="kp-seg" role="radiogroup" aria-label="Teinte du fond">${[['neutre','Neutre'],['chaud','Chaud'],['froid','Froid'],['teinte','Teinté'],['noir','Noir pur']].map(x=>`<button type="button" class="kp-seg-b" data-kp-look="bg:${x[0]}" onclick="setLook('bg','${x[0]}')">${x[1]}</button>`).join('')}</div>
    <div class="kcl-l">Image</div>
    <div class="kcl-walls">
      ${tile('none','','Aucun','var(--kc-surface-2)')}
      <button type="button" class="kcl-t photo${w.t==='photo'?' on':''}" data-wt="photo" style="${LS('kp_wall_img','')&&w.t==='photo'?`background-image:url('${LS('kp_wall_img','')}')`:''}"><span class="ms">add_photo_alternate</span><span>Ma photo</span></button>
      ${Object.entries(GRADS).map(([k,g])=>tile('grad',k,g[0],grad(g))).join('')}
      ${tile('city','','Ma ville','linear-gradient(#7dd3fc,#bae6fd 60%,#86efac 61%)')}
      ${tile('season','','Saison · '+SEAS[seasonNow()][0],grad(SEAS[seasonNow()]))}
    </div>
    ${w.t!=='none'?`<div class="kcl-sl"><label><span>Voile (lisibilité)</span><input type="range" min="20" max="90" value="${w.veil}" data-wv="veil"></label>${w.t==='photo'?`<label><span>Flou</span><input type="range" min="0" max="16" value="${w.blur}" data-wv="blur"></label>`:''}</div>`:''}
    ${w.t!=='none'&&hid.length?`<div class="kcl-hid"><span class="ms">visibility_off</span><span>Caché sur : ${esc(hid.join(', '))} (réglé en couleur unie)</span><button type="button" data-wshow="1">Afficher partout</button></div>`:''}
    ${window.kcColorsInline?`<div class="kcl-l">Un autre fond pour un onglet</div>${window.kcColorsInline('w')}`:''}
    <div class="kcl-l">Thèmes de saison</div>
    <div class="kcl-row"><label class="kcl-sw"><input type="checkbox" data-k="season"${LS('kp_season','off')!=='off'?' checked':''}><i></i><span>Automatiques (Noël, Halloween, printemps)</span></label>
      <label class="kcl-sw"><input type="checkbox" data-k="schar"${LS('kp_season_char','1')!=='0'?' checked':''}><i></i><span>Mon personnage s’habille pour l’occasion</span></label></div>
    <div class="kcl-try"><span>Essayer :</span>${Object.entries(FEST).map(([k,v])=>`<button type="button" class="${tr===k?'on':''}" data-try="${k}"><span class="ms">${v.ic}</span>${v.n}</button>`).join('')}${tr?'<button type="button" data-try=""><span class="ms">close</span>Arrêter l’essai</button>':''}
      <small>${f&&!tr?'En ce moment : '+FEST[f].n:''}</small></div>
`;   /* v217 : tout le fond d'écran est ici (teinte et fond par onglet compris) */
  if(typeof _syncThemePickers==='function')_syncThemePickers();
}
document.addEventListener('click',e=>{
  if(e.target.closest('#kc-look-card [data-wshow]')){if(window.kcWallShow)window.kcWallShow(true);applyWall();renderCard();return;}
  const b=e.target.closest('#kc-look-card [data-wt],#kc-look-card [data-try]');if(!b)return;
  if(b.dataset.try!==undefined){window.kcSeasonTry(b.dataset.try);return;}
  const t=b.dataset.wt;
  if(window.kcWallShow)window.kcWallShow(false);
  if(t==='photo'&&(!LS('kp_wall_img','')||wall().t==='photo')){pickPhoto();return;}
  JS('kp_wall',Object.assign(wall(),{t,g:b.dataset.wg||wall().g}));applyWall();renderCard();
});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.wv;if(!k)return;const w=wall();w[k]=+e.target.value;JS('kp_wall',w);applyWall();});
document.addEventListener('change',e=>{
  const k=e.target.closest&&e.target.closest('#kc-look-card')&&e.target.dataset.k;if(!k)return;
  if(k==='season'){try{localStorage.setItem('kp_season',e.target.checked?'auto':'off');}catch(_){}particles();refreshAv();renderCard();}
  else if(k==='schar'){try{localStorage.setItem('kp_season_char',e.target.checked?'1':'0');}catch(_){}refreshAv();}
  else if(k==='buddy'){if(typeof kcBuddySet==='function')kcBuddySet(e.target.checked);}
});
new MutationObserver(()=>{if(document.body.dataset.screen==='manage')renderCard();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

function boot(){applyWall();particles();renderCard();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
