/* =========================================================
   kc-an.js — v192 (24 déc. 2026) : journal des réponses pour « Mon année en 60 secondes » (le film : kc-annee.js, à la demande)
   kcu_an = {jour:{appareil:{n réponses, k justes, s secondes, h:{heure:[n,k]}, c:{idCours:[n,k]}}}} ; « old » = reconstruit une fois
   depuis sessionHistory (300 dernières sessions). Fusionné entre appareils par kc-sync.js (mAn : le plus grand, appareil par appareil).
   Périodes : université = 2 semestres, lycée = 3 trimestres (kp_an_mode 'uni' | 'lyc', sinon d'après la filière). Carte sur l'accueil à la fin
   de chaque période (show → until), une seule fois (kp_an_seen).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,KEY='kcu_an',LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const all=()=>{const o=typeof ls==='function'?ls(KEY,{}):{};return o&&typeof o==='object'&&!Array.isArray(o)?o:{};};
let DEV='a';try{DEV=(localStorage.getItem('kp_sync_dev')||'a').replace(/"/g,'').slice(-7);}catch(e){}
let day='',mine=null,tm=0;
function cur(){const t=dk(new Date());if(day!==t){if(tm)save();day=t;const o=all()[t];mine=o&&o[DEV]?o[DEV]:{n:0,k:0,s:0,h:{},c:{}};}return mine;}
function save(){clearTimeout(tm);tm=0;if(!mine||!day)return;const o=all();(o[day]||(o[day]={}))[DEV]=mine;const lim=dk(new Date(Date.now()-430*864e5));for(const k in o)if(k<lim)delete o[k];SS(KEY,o);}
const later=()=>{if(!tm)tm=setTimeout(save,2500);};
const add=(o,k,n,ok,s)=>{const x=o[k]||(o[k]=[0,0]);x[0]+=n;x[1]+=ok;if(s!=null)x[2]=(x[2]||0)+s;};   /* v213 : c[cours]=[réponses, justes, secondes] */
function log(cid,ok,secs){const d=cur();d.n++;if(ok)d.k++;d.s+=Math.max(0,Math.min(600,Math.round(secs||0)));add(d.h,new Date().getHours(),1,ok?1:0);if(cid)add(d.c,cid,1,ok?1:0,Math.max(0,Math.min(600,Math.round(secs||0))));later();}
W.kcAnDays=()=>{const o=all();if(mine&&day)(o[day]||(o[day]={}))[DEV]=mine;return o;};   /* v213 : statistiques d'une matière (kc-stats.js) */
const f0=W.recordAnswer;if(typeof f0==='function')W.recordAnswer=function(q,ok,s){const r=f0.apply(this,arguments);try{const x=questions.find(z=>z.id===q);log(x&&x.courseId,ok,s);}catch(e){}return r;};
const p0=W.pushSessionHistory;if(typeof p0==='function')W.pushSessionHistory=function(e){const r=p0.apply(this,arguments);try{if(e&&e.type==='flashcards'&&e.secs>0){cur().s+=Math.min(7200,Math.round(e.secs));later();}}catch(x){}return r;};
W.addEventListener('pagehide',()=>{if(tm)save();});
/* une fois : ce qu'on peut retrouver du passé */
function backfill(){if(LSg('kp_an_bf',0))return;const o=all(),nm={};try{courses.forEach(c=>{nm[c.name]=nm[c.name]?0:c.id;});}catch(e){}
  try{(sessionHistory||[]).forEach(s=>{if(!s||!(s.total>0))return;const t=s.ts?new Date(s.ts):null,d=s.date||(t&&dk(t));if(!d)return;const x=(o[d]||(o[d]={})).old||(o[d].old={n:0,k:0,s:0,h:{},c:{}}),se=Math.min(3*3600,Math.round(s.duration||s.secs||0));x.s+=se;if(s.type==='flashcards')return;const ok=Math.min(s.total,s.correct||0);x.n+=s.total;x.k+=ok;if(t)add(x.h,new Date(s.ts-se*500).getHours(),s.total,ok);if(nm[s.mode])add(x.c,nm[s.mode],s.total,ok);});}catch(e){}
  if(Object.keys(o).length)SS(KEY,o);SS('kp_an_bf',1);}

/* ───────── périodes ───────── */
const mode=()=>{const m=LSg('kp_an_mode','');if(m)return m;let p='';try{p=(localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){}return p==='lycee'?'lyc':'uni';};
function periods(y0){const now=new Date(),Y=y0==null?(now.getMonth()>=8?now.getFullYear():now.getFullYear()-1):y0,Z=Y+1;const L=mode()==='lyc'?[
    {n:'Trimestre 1',le:'le trimestre 1',a:Y+'-09-01',b:Y+'-11-30',show:Y+'-11-27',until:Y+'-12-31'},{n:'Trimestre 2',a:Y+'-12-01',b:Z+'-03-15',show:Z+'-03-12',until:Z+'-04-20'},{n:'Trimestre 3',a:Z+'-03-16',b:Z+'-08-31',show:Z+'-06-10',until:Z+'-08-31'}]
  :[{n:'Semestre 1',a:Y+'-09-01',b:Z+'-01-31',show:Z+'-01-22',until:Z+'-03-05'},{n:'Semestre 2',a:Z+'-02-01',b:Z+'-08-31',show:Z+'-06-10',until:Z+'-08-31'}];
  L.forEach((p,i)=>{p.id=mode()+Y+'-'+(i+1);p.y=Y;});L.push({id:'an'+Y,n:'Année '+Y+'-'+Z,a:Y+'-09-01',b:Z+'-08-31',show:Z+'-06-20',until:Z+'-08-31',year:1,y:Y});return L;}
const count=p=>{let n=0;try{const m=kcDayMap(KC_ALLK);for(const k in m)if(k>=p.a&&k<=p.b)n+=m[k];}catch(e){}return n;};
W.kcAn={all,periods,mode,count,dk,save,setMode:m=>SS('kp_an_mode',m)};

/* ───────── carte de l'accueil ───────── */
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function card(){const g=D.getElementById('kh-grid');if(!g)return;const t=dk(new Date()),seen=LSg('kp_an_seen',{})||{},p=periods().find(p=>!p.year&&t>=p.show&&t<=p.until&&!seen[p.id]);let el=D.getElementById('kan-home');
  if(!p||count(p)<40){if(el)el.remove();return;}if(el&&el.dataset.id===p.id)return;if(!el){el=D.createElement('section');el.id='kan-home';}
  el.className='kan-home';el.dataset.id=p.id;el.innerHTML=`<span class="kan-hx" aria-hidden="true"><i></i><i></i><i></i><i></i></span><div><h2>Ton ${esc(p.n.toLowerCase())} en 60 secondes</h2><p>Tes chiffres, tes progrès et ta personnalité de révision, en musique.</p></div><button class="btn" data-go><span class="ms">play_arrow</span>Regarder</button><button class="kan-no" data-no aria-label="Masquer"><span class="ms">close</span></button>`;
  el.onclick=e=>{const go=e.target.closest('[data-go]');if(!go&&!e.target.closest('[data-no]'))return;const s=LSg('kp_an_seen',{})||{};s[p.id]=1;SS('kp_an_seen',s);el.remove();if(go)kcAnnee(p.id);};g.parentNode.insertBefore(el,g);}
const r0=W.renderHome;if(typeof r0==='function')W.renderHome=function(){const r=r0.apply(this,arguments);try{card();}catch(e){}return r;};
setTimeout(()=>{backfill();card();},2500);
})();
