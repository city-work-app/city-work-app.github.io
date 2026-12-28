/* ═══════════════════════════════════════════════════════════════════════════
   kc-smooth.js — v160 (17 déc. 2026) : PDF fluides quand on descend vite
   « quand je descends rapidement, il y a des freezes et ça bugge »
   Utilisé par Cours ↔ Annales (cours-annales.js), le panneau du QCM (kc-study.js) et le lecteur d'annale (kc-lecteur-annale.js).
   1. UNE page dessinée à la fois, la plus proche de l'écran d'abord (avant : toutes celles traversées, en même temps) ;
   2. pendant un défilement rapide, seulement un aperçu (petite image, très vite faite) des pages qui arrivent ; les autres aperçus se préparent quand rien ne bouge ;
   3. les pages loin de l'écran sont libérées (mémoire), leur aperçu reste ;
   4. les travaux lourds (blanchir les cases, lire les mots…) attendent que la page ne bouge plus (kcSm.calm).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,now=()=>performance.now();
/* ── vitesse de défilement ── */
const SP=new WeakMap();let lastAny=-1e9;
const isPdf=s=>s&&s.classList&&(s.id==='kst-sc'||s.classList.contains('ca-scroll')||s.classList.contains('k146-p'));
D.addEventListener('scroll',e=>{
  const s=e.target;if(!isPdf(s))return;const t=now(),y=s.scrollTop;let o=SP.get(s);if(!o){SP.set(s,o={t:-1e9,y,v:0,n:0,d:1});}
  const dt=t-o.t,dy=y-o.y;
  if(dt<130){o.v=o.v*.5+Math.abs(dy)/Math.max(8,dt)*.5;o.n++;}else{o.v=0;o.n=0;}   /* un seul saut (clic sur un thème) n'est pas un défilement */
  if(dy)o.d=dy>0?1:-1;o.t=t;o.y=y;lastAny=t;if(o.n>1&&o.v>4&&o.go)o.go();
},{capture:true,passive:true});
const on=s=>{const o=s&&SP.get(s);return o&&o.n>0&&now()-o.t<110?o:null;};
const fast=s=>{const o=on(s);return !!(o&&o.n>1&&o.v>4);};
const moving=s=>!!on(s);
/* un dessin en cours laisse passer le défilement : il avance par petits morceaux, espacés tant que la page bouge */
function pace(task,s){if(!task)return;let held=0;task.onContinue=c=>{const t0=now();(function w(){if(moving(s)&&now()-t0<(held?90:180)){setTimeout(w,30);return;}held=1;c();})();};}
/* ── travaux qui attendent le calme (un par un) ── */
const Q=new Map();let qT=0;
function pump(){
  qT=0;if(!Q.size)return;if(now()-lastAny<140){qT=setTimeout(pump,70);return;}
  const [k,f]=Q.entries().next().value;Q.delete(k);try{f();}catch(e){console.warn('[v160]',e);}
  if(Q.size)qT=setTimeout(pump,8);
}
function calm(k,f){Q.delete(k);Q.set(k,f);if(!qT)qT=setTimeout(pump,0);}
/* ── aperçus : gardés par document tant que l'appli est ouverte ── */
const PV=new Map(),PVW=240;
function pvBox(key){let b=PV.get(key);if(b)PV.delete(key);else b=new Map();PV.set(key,b);
  while(PV.size>4){const k=PV.keys().next().value;PV.delete(k);}return b;}
const urlOf=c=>{try{return c.toDataURL('image/jpeg',.62);}catch(e){return '';}};   /* ~10 Ko, 1 ms : tout de suite (toBlob attendait que le navigateur soit libre) */

/* o : sc() la zone qui défile · pages() tous les cadres · no(el) n° de page · done(el) déjà dessinée · render(el)→promesse (pose el._task)
       release(el) · keep nombre de pages gardées · doc() {pdf,key} · put(el,url) · pvOk(el) l'image dessinée peut servir d'aperçu */
function pager(o){
  const near=new Set(),fail=new WeakMap();let lru=[],cur=null,pri=[],t=0,pt=0,pvTask=null,dead=false;
  const keep=o.keep||12,box=o.doc&&o.doc()?pvBox(o.doc().key):null;
  if(box)o.pages().forEach(el=>{const u=box.get(o.no(el));if(u)o.put(el,u);});
  let kt=0;
  const kick=ms=>{kt=now()+(ms||0);clearTimeout(t);if(!dead)t=setTimeout(step,ms||0);};
  const vis=(el,sr)=>{const r=el.getBoundingClientRect();return r.bottom>sr.top&&r.top<sr.bottom&&r.height>0;};
  function best(s,pv){
    const sr=s.getBoundingClientRect(),m=(sr.top+sr.bottom)/2,dir=(SP.get(s)||{d:1}).d;let b=null,bd=1e9;
    near.forEach(el=>{if(!el.isConnected){near.delete(el);return;}if(o.done(el)||(fail.get(el)||0)>2||pv&&box.has(o.no(el)))return;const r=el.getBoundingClientRect();if(!r.width)return;
      let d=r.top<=m&&r.bottom>=m?0:r.top>m?r.top-m:m-r.bottom;if((r.top>m?1:-1)!==dir)d*=1.5;if(d<bd){bd=d;b=el;}});
    return b;
  }
  function trim(){while(lru.length>keep){const el=lru.shift();if(!near.has(el)&&el!==cur){o.release(el);}}}
  function step(){
    if(dead)return;const s=o.sc();if(!s||!s.isConnected)return;
    if(cur){if(fast(s)){if(cur._task&&!cur._pri){try{cur._task.cancel();}catch(e){}}kick(25);}return;}   /* parti vite : le dessin en cours ne sert plus */
    let el=null,pr=0;while(pri.length&&!el){const x=pri.shift();if(x.isConnected&&!o.done(x)){el=x;pr=1;}}
    if(!el){if(fast(s)){quick(s);return;}const x=box&&!pvTask&&moving(s)?best(s,true):null;if(x){mini(x,null).then(()=>kick(0));return;}el=best(s);}   /* on bouge : d'abord les aperçus autour (20-40 ms), puis la page nette */
    if(!el){pvSoon(500);return;}
    if(pvTask){try{pvTask.cancel();}catch(e){}pvTask=null;}
    cur=el;el._pri=pr;
    Promise.resolve().then(()=>o.render(el)).catch(()=>{}).then(()=>{
      cur=null;if(dead)return;
      if(o.done(el)){fail.delete(el);if(!near.has(el)){lru=lru.filter(x=>x!==el);lru.push(el);trim();}if(box&&!box.has(o.no(el))&&(!o.pvOk||o.pvOk(el)))calm('pv'+o.no(el),()=>shot(el));}
      else if(near.has(el))fail.set(el,(fail.get(el)||0)+1);
      kick(0);});
  }
  function keepPv(n,c){if(dead||!box||box.has(n))return;const u=urlOf(c);c.width=c.height=0;box.set(n,u);if(u)o.pages().forEach(el=>{if(o.no(el)===n)o.put(el,u);});}
  function shot(el){   /* aperçu tiré de la page déjà dessinée */
    if(dead||!el.isConnected||!o.done(el))return;const cv=el.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width||cv._busy)return;
    const c=D.createElement('canvas');c.width=PVW;c.height=Math.max(1,Math.round(PVW*cv.height/cv.width));const x=c.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';x.drawImage(cv,0,0,c.width,c.height);keepPv(o.no(el),c);
  }
  const pvSoon=ms=>{clearTimeout(pt);if(!dead&&box)pt=setTimeout(pvNext,ms);};
  /* défilement rapide : aperçu de la page qui arrive (celle où l'on sera dans ~250 ms) */
  async function quick(s){
    if(pvTask||!box){kick(40);return;}
    const L=o.pages(),a=SP.get(s),sr=s.getBoundingClientRect(),y=(sr.top+sr.bottom)/2+a.d*a.v*260;let lo=0,hi=L.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(L[m].getBoundingClientRect().bottom>y)hi=m;else lo=m+1;}
    let el=null;for(const i of [lo,lo+a.d,lo+2*a.d,lo-a.d]){const x=L[i];if(x&&x.clientWidth&&!box.has(o.no(x))&&!o.done(x)){el=x;break;}}
    if(el)await mini(el,null);
    kick(el?0:40);
  }
  async function mini(el,s){
    const n=o.no(el),d=o.doc();if(!d||!d.pdf)return;let tk=null;
    try{const pg=await d.pdf.getPage(n);if(dead||cur)return;const v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:PVW/v.width}),c=D.createElement('canvas');c.width=PVW;c.height=Math.round(vp.height);
      tk=pvTask=pg.render({canvasContext:c.getContext('2d',{alpha:false}),viewport:vp,annotationMode:0});if(s)pace(tk,s);await tk.promise;if(pvTask===tk)pvTask=null;if(o.bars&&window.kcBars)window.kcBars(c,d.pdf,n);keepPv(n,c);if(!o.done(el)&&cur!==el)pg.cleanup();
    }catch(e){if(pvTask===tk)pvTask=null;if(!(e&&e.name==='RenderingCancelledException')&&!dead)box.set(n,'');}
  }
  async function pvNext(){   /* rien ne bouge, rien à dessiner → aperçus des pages suivantes, de proche en proche */
    const s=o.sc();if(dead||cur||pvTask||!s||!s.isConnected||!s.clientHeight)return;
    if(D.hidden||now()-lastAny<700||box.size>=600){if(box.size<600)pvSoon(1200);return;}
    const L=o.pages(),i0=Math.max(0,L.findIndex(el=>near.has(el)));let el=null;
    for(let k=0;k<L.length&&!el;k++){for(const i of [i0+k,i0-k]){const x=L[i];if(x&&!x.hidden&&!x.classList.contains('kst-off')&&!box.has(o.no(x))){el=x;break;}}}
    if(!el)return;await mini(el,s);
    pvSoon(15);
  }
  {const s=o.sc();if(s){let a=SP.get(s);if(!a)SP.set(s,a={t:-1e9,y:s.scrollTop,v:0,n:0,d:1});a.go=()=>{if(now()-kt>60)kick(0);};}}   /* défilement rapide : le gardien est réveillé sans attendre le navigateur */
  return {
    see(el,yes){if(yes){near.add(el);lru=lru.filter(x=>x!==el);
      const s=o.sc();if(s&&cur&&cur!==el&&cur._task&&!o.done(el)){const sr=s.getBoundingClientRect();if(vis(el,sr)&&!vis(cur,sr)){try{cur._task.cancel();}catch(e){}}}}else{near.delete(el);if(cur===el&&el._task){try{el._task.cancel();}catch(e){}}if(o.done(el)){lru=lru.filter(x=>x!==el);lru.push(el);trim();}}kick(0);},
    now(el){if(!el||o.done(el))return;pri=[el].concat(pri.filter(x=>x!==el)).slice(0,3);if(cur&&cur!==el&&cur._task&&!vis(cur,o.sc().getBoundingClientRect())){try{cur._task.cancel();}catch(e){}}kick(0);},
    poke(){kick(0);},near,
    stop(){dead=true;clearTimeout(t);clearTimeout(pt);if(pvTask)try{pvTask.cancel();}catch(e){}near.clear();lru=[];}
  };
}
window.kcSm={fast,moving,pace,calm,pager,PV};
})();
