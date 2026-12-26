/* =========================================================
   kc-v138.js — 12 déc. 2026
   1. Retour à deux doigts (pavé tactile), bouton « Précédent » du navigateur, geste retour du téléphone :
      on revient à l'écran d'avant DANS le site (au lieu de quitter le site pour une nouvelle recherche).
      Chaque niveau ouvert (écran, lecteur PDF, fenêtre) = une entrée d'historique {kn:n}. « have » = entrée du navigateur,
      « want » = niveaux ouverts dans l'appli ; sync() ajoute ou enlève des entrées pour que les deux soient égaux.
      Dans un PDF zoomé, le geste sert toujours à se déplacer dans la page (kc-v91.js).
   2. v210 : « en avant » (deux doigts, bouton du navigateur, touche) rouvre EXACTEMENT ce qu'on vient de quitter (FW, snap, reopen) :
      le QCM à la même question avec ses réponses, le PDF, la page à la même hauteur.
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
const FW=[];let FWT=0,dep=0;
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
const keep=o=>{if(!o)return;FW.push(o);if(FW.length>30)FW.shift();};
function reopen(o){
  FWT=Date.now();
  if(o.t==='modal'){if(typeof openModal==='function')openModal(o.id);return;}
  if(o.t==='viewer'){if(window.coursAnnalesView)window.coursAnnalesView(o.id);return;}
  const H=window._navHistory;H.length=0;H.push(...o.H);gl(()=>{_navCtx=o.C;});
  if(o.c)gl(()=>{if(o.c.f)curF=o.c.f;if(o.c.c)curC=o.c.c;if(o.c.s)curSF=o.c.s;if(o.c.m)window._currentMatiereId=o.c.m;});
  if(o.s==='mindmap-editor'&&o.mm&&window.openMM){window.openMM(o.mm);return;}
  if(o.s==='quiz'){const now=gl(()=>session);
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
  window[n]=function(){const top=!dep++,o=top?gl(snap):null;let r;try{r=f.apply(this,arguments);}finally{dep--;}if(o&&scr()!==o.s)keep(o);return r;};}
['navBack','doQuit','goBack'].forEach(hold);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ca-viewer [data-a="close"]');if(!b)return;const v=gl(()=>window._caView());if(v&&v.P&&v.P.id)keep({t:'viewer',id:v.P.id});},true);
let have=(history.state&&history.state.kn)|0,own=0,t=0,go=0;
function sync(){
  if(own)return;   /* un recul demandé par nous est en route */
  const w=want();
  try{
    if(have<w&&Date.now()-FWT>900)FW.length=0;   /* on est parti ailleurs : plus rien « en avant » */
    while(have<w){have++;history.pushState({kn:have},'');}
    if(have>w){
      /* v178 : jamais plus loin que la page de départ, et on attend vraiment le recul :
         sur un appareil lent, un 2e recul partait avant la fin du 1er et on sortait du site */
      const at=(history.state&&history.state.kn)|0,d=Math.max(w-have,-at);have=w;
      if(d<0){const me=own=++go;history.go(d);
        setTimeout(()=>setTimeout(()=>{if(own===me){own=0;have=(history.state&&history.state.kn)|0;}},800),1800);}
    }
  }catch(e){}
}
const soon=ms=>{clearTimeout(t);t=setTimeout(sync,ms||120);};
function closeDlg(d){
  if(d.classList.contains('mdbg')){if(d.id&&!/^modal-(confirm|quit)$/.test(d.id))keep({t:'modal',id:d.id});if(typeof closeModal==='function'&&d.id)closeModal(d.id);else d.classList.remove('open');return;}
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
  const fwd=k>have;have=k;
  if(!fwd)back();else{const o=FW.pop();if(o)try{reopen(o);}catch(err){console.warn('[retour]',err);}}
  soon(260);
});
/* tout ce qui peut ouvrir ou fermer un niveau */
new MutationObserver(()=>soon(160)).observe(D.body,{attributes:true,attributeFilter:['data-screen'],childList:true});
D.addEventListener('click',()=>soon(260));
D.addEventListener('keyup',e=>{if(e.key==='Escape'||e.key==='Enter')soon(260);});
soon(1200);
window._kcNav={want,sync,get have(){return have;},FW};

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
  if(g.dir<0){if(want()>0){if(have>0)history.back();else back();}}else if(FW.length)history.forward();}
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
    G.dir=dx<0?-1:1;if(G.dir<0?want()<1:!FW.length){G.lock=true;return;}}
  if(G.ay>G.ax*.6){G.lock=true;unchip();return;}   /* le doigt part vers le haut ou le bas : c'est un défilement */
  /* l'élan (les doigts ont quitté le pavé, la vitesse ne fait que baisser) compte quatre fois moins */
  const a=Math.abs(dx);G.pk=Math.max(G.pk,a);G.dn=a<G.l?G.dn+1:a>G.l?0:G.dn;G.l=a;const el=G.dn>=4&&a<G.pk*.6;
  G.x+=dx*(el?.25:1);if(G.x*G.dir<0)G.x=0;
  const p=Math.min(1,Math.abs(G.x)/G.need);if(p>.12)chip(p,G.dir,p>=1);
  if(el&&p>=1)done();
},{passive:true});
})();
