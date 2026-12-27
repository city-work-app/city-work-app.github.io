/* =========================================================
   kc-retour.js — 12 déc. 2026
   1. Retour à deux doigts (pavé tactile), bouton « Précédent » du navigateur, geste retour du téléphone :
      on revient à l'écran d'avant DANS le site (au lieu de quitter le site pour une nouvelle recherche).
      Chaque niveau ouvert (écran, lecteur PDF, fenêtre) = une entrée d'historique {kn:n}. « have » = entrée du navigateur,
      « want » = niveaux ouverts dans l'appli ; sync() ajoute ou enlève des entrées pour que les deux soient égaux.
      Dans un PDF zoomé, le geste sert toujours à se déplacer dans la page (kc-pdf-lecteur.js).
   2. v210 : « en avant » (deux doigts, bouton du navigateur, touche) rouvre EXACTEMENT ce qu'on vient de quitter (snap, reopen) :
      le QCM à la même question avec ses réponses, le PDF, la page à la même hauteur.
      v211 : une place par niveau (P[n], au lieu d'une pile) : marche aussi après Accueil, le logo, le menu, une croix, plusieurs pas
      d'un coup ou la page rechargée (kp_fw). Une fenêtre sans nom se rouvre par le bouton qui l'avait ouverte (OP).
   3. v210 : le geste à deux doigts est géré ici (celui du navigateur est coupé : overscroll-behavior-x, kc-v210.css) : il faut un vrai
      grand glissement, une flèche se remplit au bord, et on revient seulement si elle est pleine. Réglage kp_swipe : low (défaut) / mid / off.
   Classique (pas de module). Styles : kc-v138.css.
   ========================================================= */
(function(){
'use strict';
const D=document,scr=()=>D.body.dataset.screen||'home';
const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const dlgs=()=>[...D.querySelectorAll('.kc-dlg-bg,.mdbg.open')].filter(vis);
function want(){
  let n=0;const H=window._navHistory||[];
  if(scr()!=='home')n+=Math.max(1,H.length-1);
  if(D.getElementById('ca-viewer'))n++;
  if(dlgs().length)n++;
  if(D.querySelector('.kpd'))n++;
  return Math.min(n,45);
}
/* ── 2. ce qu'on quitte, pour pouvoir y revenir ── */
const P=[];let FWT=0,dep=0,wait=null;
try{const o=JSON.parse(sessionStorage.getItem('kp_fw')||'null');if(Array.isArray(o))P.push(...o);}catch(e){}
const light=o=>o&&(o.t==='screen'?{t:'screen',s:o.s,H:o.H,C:o.C,c:o.c,mm:o.mm,p:o.p?{y:o.p.y,L:[]}:null}:o.t==='op'?null:{t:o.t,id:o.id});
let pT=0;const store=()=>{clearTimeout(pT);pT=setTimeout(()=>{try{sessionStorage.setItem('kp_fw',JSON.stringify(P.map(light)));}catch(e){}},200);};
/* le bouton qui vient d'ouvrir une fenêtre */
let OP=null;D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,a,[onclick],[role="button"]');if(b&&!b.closest('.kc-dlg-bg,.mdbg'))OP={b,t:Date.now()};},true);
const gl=f=>{try{return f();}catch(e){return undefined;}};
/* hauteur de lecture : la page et les cadres qui défilent dedans */
function scrolls(root){const L=[];if(root)for(const e of root.querySelectorAll('*'))if(e.scrollTop>1||e.scrollLeft>1)L.push([e,e.id,e.scrollTop,e.scrollLeft]);return {y:scrollY,L};}
function toScroll(p){if(!p)return;window.scrollTo(0,p.y);p.L.forEach(([e,id,t,l])=>{const x=e.isConnected?e:id&&D.getElementById(id);if(x){x.scrollTop=t;x.scrollLeft=l;}});}
function snap(){
  const s=scr();if(s==='home')return null;
  const o={t:'screen',s,p:scrolls(D.getElementById('screen-'+s)),H:(window._navHistory||[]).slice(),C:gl(()=>_navCtx.map(x=>Object.assign({},x)))||[],c:gl(()=>_navSnap())};
  if(s==='quiz'){const q=gl(()=>session);if(!q||!q.qs||!q.qs.length)return null;const Z=window.kcQView&&window.kcQView.S,k=q.qs.map(x=>x.id).sort().join();
    o.q={s:q,el:gl(()=>Math.floor((Date.now()-sessionStart)/1000))||0,rb:gl(()=>rBack),k,pick:Z&&Z.on&&Z.ses===q?Object.assign({},Z.pick):null,id:Z&&Z.on?null:(q.qs[q.cur]||{}).id};
    /* en liste : la question au milieu de l'écran (sa hauteur peut changer, pas son numéro) */
    if(Z&&Z.on){const c=[...D.querySelectorAll('#k137-L .k137-q')].map(e=>[e,Math.abs(e.getBoundingClientRect().top-innerHeight*.3)]).sort((a,b)=>a[1]-b[1])[0];if(c)o.q.at=[c[0].dataset.i,c[0].getBoundingClientRect().top];}}
  if(s==='mindmap-editor')o.mm=window.KM&&window.KM.curId?window.KM.curId():null;
  return o;
}
/* o = ce qu'on quitte, n = son niveau */
const keep=(o,n)=>{if(!o)return;P[n==null?Math.max(1,want()):n]=o;store();};
/* où on est maintenant, en léger (sans lire de taille) */
function place(){
  const L=dlgs(),d=L[L.length-1];
  if(d){if(d.classList.contains('mdbg'))return d.id&&!/^modal-(confirm|quit|gam-levelup)$/.test(d.id)?{t:'modal',id:d.id}:null;return OP&&d._kop===undefined?(d._kop=Date.now()-OP.t<1500?OP.b:null)&&{t:'op',b:d._kop}:d._kop?{t:'op',b:d._kop}:null;}
  if(D.querySelector('.kpd'))return null;
  if(D.getElementById('ca-viewer')){const v=gl(()=>window._caView());return v&&v.P&&v.P.id?{t:'viewer',id:v.P.id}:null;}
  return lite((window._navHistory||[]).length);
}
/* une page plus basse dans la pile (H coupée à n) */
function lite(n){const H=(window._navHistory||[]).slice(0,n),s=H[H.length-1];if(!s||s==='home')return null;const C=gl(()=>_navCtx.slice(0,n).map(x=>Object.assign({},x)))||[];return {t:'screen',s,H,C,c:C[C.length-1]||null,p:{y:0,L:[]},mm:s==='mindmap-editor'&&window.KM&&window.KM.curId?window.KM.curId():null};}
/* chaque niveau connaît sa page */
function fill(){const w=want();if(!w)return;const o=place(),q=P[w];if(o&&!(q&&q.t===o.t&&(o.t==='screen'?q.s===o.s&&String(q.H)===String(o.H):q.id===o.id)))P[w]=o;
  const H=window._navHistory||[];for(let n=2;n<=H.length&&n-1<w;n++)if(!P[n-1]||P[n-1].t==='screen'&&P[n-1].s!==H[n-1])P[n-1]=lite(n);store();}
const fwd=()=>P.some((o,i)=>i>have&&o);
function reopen(o){
  FWT=Date.now();
  if(o.t==='op'){if(o.b&&o.b.isConnected&&vis(o.b))o.b.click();return;}
  if(o.t==='modal'){if(typeof openModal==='function')openModal(o.id);return;}
  if(o.t==='viewer'){if(window.coursAnnalesView)window.coursAnnalesView(o.id);return;}
  const H=window._navHistory;H.length=0;H.push(...o.H);gl(()=>{_navCtx=o.C;});
  if(o.c)gl(()=>{if(o.c.f)curF=o.c.f;if(o.c.c)curC=o.c.c;if(o.c.s)curSF=o.c.s;if(o.c.m)window._currentMatiereId=o.c.m;});
  if(o.s==='mindmap-editor'&&o.mm&&window.openMM){window.openMM(o.mm);return;}
  if(o.s==='quiz'&&!o.q){const now=gl(()=>session);   /* page rechargée : le QCM en pause */
    if(!(now&&now.qs&&now.qs.length)){const k=Object.keys(gl(()=>window.kcResumes())||{});if(k.length&&window.kcResume)window.kcResume(k[0]);return;}}
  else if(o.s==='quiz'){const now=gl(()=>session);
    if(!now||now===o.q.s){if((o.q.s.answers||[]).length>=o.q.s.qs.length&&!o.q.pick)return;
      gl(()=>{clearInterval(timerInterval);timerInterval=null;session=o.q.s;rBack=o.q.rb;window._quizPausedElapsed=o.q.el;setAnnalesMode(!!session.isAnnales);});
      if(o.q.pick)window.kcPickBack={k:o.q.k,picks:o.q.pick};
      const b=D.getElementById('resume-banner');if(b)b.style.display='none';}
    else if(!now.qs)return;}
  window._navGoingBack=true;try{showScreen(o.s);}finally{window._navGoingBack=false;}
  gl(()=>_navSave());
  if(o.s==='quiz'&&typeof renderQ==='function')renderQ();
  const at=()=>{if(scr()!==o.s)return;toScroll(o.p);
    if(o.q&&o.q.at){const e=D.getElementById('k137-q-'+o.q.at[0]),m=D.querySelector('#screen-quiz .kq-main');if(e){const d=e.getBoundingClientRect().top-o.q.at[1];if(m&&m.scrollHeight>m.clientHeight+4)m.scrollTop+=d;else window.scrollBy(0,d);}}};
  at();[90,260,600].forEach(ms=>setTimeout(at,ms));
}
/* tous les chemins de retour (bouton « ← », Quitter, geste) gardent ce qu'ils quittent */
function hold(n){const f=window[n];if(typeof f!=='function'){if(D.readyState!=='complete')setTimeout(()=>hold(n),500);return;}
  window[n]=function(a){const top=!dep++&&(n!=='showScreen'||a==='home'),o=top?gl(snap):null,n0=o?o.H.length-1||1:0;let r;try{r=f.apply(this,arguments);}finally{dep--;}if(o&&scr()!==o.s)keep(o,n0);return r;};}
['navBack','doQuit','goBack','showScreen'].forEach(hold);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ca-viewer [data-a="close"]');if(!b)return;const v=gl(()=>window._caView());if(v&&v.P&&v.P.id)keep({t:'viewer',id:v.P.id},Math.max(1,want()-(dlgs().length?1:0)));},true);
let have=(history.state&&history.state.kn)|0,own=0,t=0,go=0,bk=false;
function sync(){
  if(own||bk)return;   /* un recul demandé par nous est en route */
  const w=want();
  /* v211 : ce qu'on vient de rouvrir (PDF, QCM) s'affiche : on l'attend, sinon on couperait la suite */
  if(wait){if(w<wait.k&&Date.now()<wait.t){soon(200);return;}wait=null;}
  try{
    if(have<w&&P.length>have+1)P.length=have+1;   /* on est parti ailleurs : plus rien « en avant » */
    while(have<w){have++;history.pushState({kn:have},'');}
    fill();
    if(have>w){
      /* v178 : jamais plus loin que la page de départ, et on attend vraiment le recul :
         sur un appareil lent, un 2e recul partait avant la fin du 1er et on sortait du site */
      let at=(history.state&&history.state.kn)|0;
      /* v212 : historique plein (50 pages), le navigateur en efface : on compte ce qui reste vraiment de cette page-ci */
      try{const N=window.navigation,c=N&&N.currentEntry;if(c){const L=N.entries();let k=0;while(L[c.index-1-k]&&L[c.index-1-k].sameDocument)k++;at=Math.min(at,k);}}catch(e){}
      const d=Math.max(w-have,-at);have=w;
      if(d<0){const me=own=++go;history.go(d);
        setTimeout(()=>setTimeout(()=>{if(own===me){own=0;have=(history.state&&history.state.kn)|0;}},800),1800);}
    }
  }catch(e){}
}
const soon=ms=>{clearTimeout(t);t=setTimeout(sync,ms||120);};
function closeDlg(d){
  if(d.classList.contains('mdbg')){if(typeof closeModal==='function'&&d.id)closeModal(d.id);else d.classList.remove('open');return;}
  const x=d.querySelector('[data-x]');if(x){x.click();return;}
  D.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
}
/* un pas en arrière dans l'appli */
function back(){
  const L=dlgs();if(L.length){closeDlg(L[L.length-1]);return true;}
  /* v186 : fenêtre des pages d'un PDF (« Organiser les pages », « Combiner ») : on la quitte d'abord, le lecteur reste ouvert dessous */
  const kp=D.querySelector('.kpd');if(kp&&kp._back){kp._back();return true;}
  const v=D.getElementById('ca-viewer');
  if(v){const b=v.querySelector('[data-a="close"]');if(b){b.click();return true;}}
  const s=scr();if(s==='home')return false;
  if(s==='quiz'&&typeof doQuit==='function'){doQuit();return true;}   /* le QCM reste « à reprendre » */
  if(s==='results'&&typeof goBack==='function'){goBack();return true;}
  if(typeof navBack==='function'){navBack();return true;}
  return false;
}
window.kcBack=back;
addEventListener('popstate',e=>{
  const k=(e.state&&e.state.kn)|0;
  if(own){own=0;have=k;soon(30);return;}
  const up=k>have,h0=have;have=k;
  if(!up){bk=true;back();
    /* le navigateur a sauté plusieurs pas (ou appui long sur la flèche) : on recule d'autant */
    let w0=h0,n=0;const more=()=>{const w=want();if(w>k&&w<w0&&n++<8){w0=w;back();setTimeout(more,260);}else{bk=false;soon(30);}};setTimeout(more,260);return;}
  let j=k;while(j>h0&&!P[j])j--;if(j<=h0){j=k;while(j<P.length&&!P[j])j++;}
  const o=P[j];if(o){wait={k:Math.min(j,k),t:Date.now()+6000};if(j<k||j>k)have=k;try{reopen(o);}catch(err){wait=null;console.warn('[retour]',err);}}
  soon(260);
});
/* tout ce qui peut ouvrir ou fermer un niveau */
new MutationObserver(()=>soon(160)).observe(D.body,{attributes:true,attributeFilter:['data-screen'],childList:true});
D.addEventListener('click',()=>soon(260));
D.addEventListener('keyup',e=>{if(e.key==='Escape'||e.key==='Enter')soon(260);});
soon(1200);
window._kcNav={want,sync,get have(){return have;},P,fwd};

/* ── 3. deux doigts sur le pavé tactile ── */
const LSw=()=>{try{return localStorage.getItem('kp_swipe')||'low';}catch(e){return 'low';}};
let G=null,tag=null,cool=0;
function chip(p,dir,ok){
  if(!tag){tag=D.createElement('div');tag.className='k210-sw';tag.setAttribute('aria-hidden','true');tag.innerHTML='<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" pathLength="100"/></svg><span class="ms"></span>';}
  const host=D.fullscreenElement||D.body;if(tag.parentNode!==host)host.appendChild(tag);
  tag.className='k210-sw on '+(dir<0?'l':'r')+(ok?' ok':'');tag.style.setProperty('--p',p.toFixed(3));tag.querySelector('.ms').textContent=dir<0?'arrow_back':'arrow_forward';
}
const unchip=()=>{if(tag)tag.className='k210-sw '+(tag.classList.contains('r')?'r':'l');};
/* la zone sous la souris peut-elle encore défiler de ce côté ? alors le geste est à elle */
function mine(t,dx){for(let n=t;n&&n!==D.documentElement;n=n.parentElement){if(n.nodeType!==1||n.scrollWidth<=n.clientWidth+1)continue;const o=getComputedStyle(n).overflowX;if(o!=='auto'&&o!=='scroll')continue;
  if(dx<0?n.scrollLeft>1:n.scrollLeft<n.scrollWidth-n.clientWidth-1)return true;}return false;}
function done(){if(!G)return;const g=G;G=null;unchip();
  if(!g.dir||g.lock||Math.abs(g.x)<g.need)return;cool=Date.now()+650;
  if(g.dir<0){if(want()>0){if(have>0)history.back();else back();}}else if(fwd())history.forward();}
addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.deltaMode)return;
  const now=performance.now(),dx=e.deltaX,dy=e.deltaY;
  if(!G){if(Date.now()<cool){cool=Math.max(cool,Date.now()+140);return;}   /* l'élan du geste d'avant ne compte pas */
    const m=LSw();G={x:0,ax:0,ay:0,dir:0,lock:m==='off'||['city','mindmap-editor','diagram-editor'].includes(scr())&&!D.getElementById('ca-viewer'),need:Math.max(260,Math.min(m==='mid'?320:520,innerWidth*(m==='mid'?.2:.34))),pk:0,dn:0,l:0,tm:0};}
  clearTimeout(G.tm);G.tm=setTimeout(done,150);
  if(G.lock)return;if(e.defaultPrevented){G.lock=true;unchip();return;}
  G.ax+=Math.abs(dx);G.ay+=Math.abs(dy);
  if(!G.dir){if(G.ax+G.ay<14)return;
    if(G.ax<G.ay*2.2||mine(e.target,dx)){G.lock=true;return;}
    G.dir=dx<0?-1:1;if(G.dir<0?want()<1:!fwd()){G.lock=true;return;}}
  if(G.ay>G.ax*.6){G.lock=true;unchip();return;}   /* le doigt part vers le haut ou le bas : c'est un défilement */
  /* l'élan (les doigts ont quitté le pavé, la vitesse ne fait que baisser) compte quatre fois moins */
  const a=Math.abs(dx);G.pk=Math.max(G.pk,a);G.dn=a<G.l?G.dn+1:a>G.l?0:G.dn;G.l=a;const el=G.dn>=4&&a<G.pk*.6;
  G.x+=dx*(el?.25:1);if(G.x*G.dir<0)G.x=0;
  const p=Math.min(1,Math.abs(G.x)/G.need);if(p>.12)chip(p,G.dir,p>=1);
  if(el&&p>=1)done();
},{passive:true});
})();
