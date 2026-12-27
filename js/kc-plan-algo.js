/* =========================================================
   kc-plan-algo.js — v211 (26 déc. 2026) : le calcul du planning d'examen (aucun affichage, testé seul : outils/tests-planning/)
   Principe (recherches sur la mémoire) :
     · un thème se revoit plusieurs fois, à intervalles qui grandissent (Cepeda 2008 : l'écart idéal grandit avec le temps qui reste avant l'examen ;
       ≈ 20-40 % du délai pour une semaine, ≈ 5-10 % pour un an) ; au moins 3 séances de rappel (Rawson & Dunlosky) ;
     · on alterne « revoir » et « QCM » (se tester retient mieux que relire) ;
     · les derniers jours : révision générale de tous les thèmes, les plus fragiles d'abord ; plus aucun thème nouveau.
   KPLAN.sim(E, S) :
     E = [{id, D (jours avant l'examen, 0 = aujourd'hui), start (1er jour), t0 (jour ≤ 0 où le planning a commencé), pace ('calm'|'norm'|'fast'), goal ('exam'|'long'), mix ('r' et 'q' : l'ordre des séances après la découverte, 'rq' par défaut ; v212, selon la filière), T:[{id, n (séances faites), last (jour, négatif), at (1re séance), pre (vu avant le planning), r (1 facile, 2 moyen, 3 difficile), nb (pas avant ce jour), av (v214 : coché en avance aujourd'hui : ne retire rien à la liste du jour)}]}]
     S = {n1, rev, qcm (par jour), off:k=>bool, f:k=>0..1 (v213, facultatif : part du maximum disponible ce jour-là, à cause des séances à soi), done:{v,r,q} (déjà faits aujourd'hui)}
     → {days:[{k, off, L:[{e, t, k:'v'|'r'|'q'|'f', n}]}], ex:{id:{miss, fin, F, late, min, lastNew}}}
     v = découvrir, r = revoir, q = QCM, f = révision générale
   Chargé avant kc-plan.js.
   ========================================================= */
(function(W){
'use strict';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* écart avant la séance n (n = séances déjà faites, ≥ 1), T = jours entre la découverte et la révision générale */
function gap(n,T,goal,r){
  let g;
  if(T<=3)g=1;
  else if(T<=10)g=n===1?Math.max(1,Math.round(T*.2)):Math.max(2,Math.round(T*.4));
  else{const L=goal==='long'?[2,7,18,40,80,160]:[2,7,14,28,50,90];g=L[Math.min(n,L.length)-1];
    if(goal==='long'&&n===1&&T>90)g=3;}
  if(r===3)g=Math.max(1,Math.round(g*.5));else if(r===1)g=Math.round(g*1.4);
  return Math.max(1,g);
}
const kindOf=(n,m)=>{if(n===0)return 'v';const x=/^[rq]+$/.test(m||'')?m:'rq';return x[(n-1)%x.length];};
function sim(E,S){
  const H=E.reduce((a,e)=>Math.max(a,e.D),0),days=[],R={},off=k=>!!S.off(k);
  const X=E.map(e=>{
    /* t0 = jour où le planning a commencé (≤ 0) : le découpage ne bouge pas d'un jour à l'autre ; sp = durée totale */
    const N=e.T.length,t0=Math.min(e.t0||0,0)||(e.start||0),sp=e.D-t0,want=sp>=45?6:sp>=21?4:sp>=10?3:sp>=5?2:1,load=Math.ceil(N/Math.max(1,S.rev+S.qcm+Math.floor(S.n1/2)));
    let F=sp<=1?sp:cl(Math.max(Math.min(want,load+1),1),1,Math.max(1,Math.floor(sp/3))),fin=e.D,c=0;
    while(fin>t0&&c<F){fin--;if(!off(fin))c++;}
    const tail=sp>=35?9:sp>=21?6:sp>=10?3:sp>=5?1:0,lastNew=Math.max(0,fin-1-tail),T=e.T.map((t,i)=>({t,i,n:t.n,last:t.last,r:t.r||2,at:t.n?(t.at==null?t.last:t.at):null,due:0,fd:t.n&&t.last>=fin?t.last:-999}));
    const f={calm:.95,norm:.65,fast:.05}[e.pace||'norm'],x={e,N,fin,F,lastNew,T,late:0,t0,ne:Math.max(t0,Math.round(t0+(lastNew-t0)*f)),pre:e.T.filter(t=>t.pre).length};
    T.forEach(z=>{if(z.n){z.due=z.last+gap(z.n,Math.max(1,fin-z.at),e.goal,z.r);if(z.t.nb)z.due=Math.max(z.due,z.t.nb);}});
    return x;});
  const work=(a,b)=>{let n=0;for(let k=a;k<=b;k++)if(!off(k))n++;return n;};
  for(let k=0;k<H;k++){
    const d={k,off:off(k),L:[]};days.push(d);if(d.off)continue;
    const g=S.f?Math.max(0,Math.min(1,S.f(k))):1,lo=n=>g===1?n:Math.round(n*g);let s={v:lo(S.n1),r:lo(S.rev),q:lo(S.qcm)};if(k===0&&S.done)s={v:Math.max(0,s.v-S.done.v),r:Math.max(0,s.r-S.done.r),q:Math.max(0,s.q-S.done.q)};
    const put=(x,z,kd)=>{d.L.push({e:x.e.id,t:z.t.id,k:kd,n:z.n});z.n++;if(z.at==null)z.at=k;z.last=k;z.due=k+gap(z.n,Math.max(1,x.fin-z.at),x.e.goal,z.r);z.r=2;z.day=k;};
    const act=X.filter(x=>k>=(x.e.start||0)&&k<x.e.D);
    /* 1. révision générale : chaque thème une fois, réparti sur les derniers jours ; fragiles d'abord s'il n'y a pas la place */
    act.filter(x=>k>=x.fin).sort((a,b)=>a.e.D-b.e.D).forEach(x=>{
      const L=x.T.filter(z=>z.n&&z.fd===-999&&z.day!==k&&!(z.t.nb>k)),left=work(k,x.e.D-1);let q=Math.ceil(L.length/Math.max(1,left));
      L.sort((a,b)=>b.r-a.r||a.n-b.n||a.last-b.last);
      for(const z of L){if(q<=0)break;const c=s.r>0?'r':s.q>0?'q':s.v>1?'v':'';if(!c)break;s[c]-=c==='v'?2:1;z.fd=k;put(x,z,'f');q--;}
    });
    /* 2. séances de rappel arrivées à échéance : les plus en retard par rapport à leur écart, puis l'examen le plus proche */
    const C=[];act.forEach(x=>{if(k>=x.fin)return;x.T.forEach(z=>{if(!z.n||z.due>k||z.day===k)return;const g=Math.max(1,z.due-z.last);C.push({x,z,kd:kindOf(z.n,x.e.mix),s:(k-z.due+1)/g+6/(x.e.D-k)+(z.r===3?.8:0)+(z.n<3?.5:0)});});});
    C.sort((a,b)=>b.s-a.s);
    const rest=[];C.forEach(c=>{if(s[c.kd]>0){s[c.kd]--;put(c.x,c.z,c.kd);}else rest.push(c);});
    /* trop de QCM ou de révisions en attente : on prend la place libre de l'autre sorte */
    rest.forEach(c=>{const o=c.kd==='r'?'q':'r',w=k-c.z.due,g=Math.max(1,c.z.due-c.z.last);if(s[o]>0&&w>=Math.max(1,Math.round(g*.3))){s[o]--;put(c.x,c.z,o);}else c.x.late=Math.max(c.x.late,w);});
    /* 3. nouveaux thèmes : rythme régulier (quota depuis le début du planning), matières mélangées, l'examen le plus pressé d'abord */
    const A=act.map(x=>{const L=x.T.filter(z=>!z.n);if(!L.length)return null;const N0=x.N-x.pre,seen=N0-L.length-(k===0?x.T.filter(z=>z.t.av).length:0),fr=k>=x.ne?1:work(x.t0,k)/Math.max(1,work(x.t0,x.ne));
      return {x,L,q:Math.max(0,Math.ceil(N0*fr-1e-9)-seen-L.filter(z=>z.t.nb>k).length),ur:L.length/Math.max(1,work(k,k<=x.lastNew?x.lastNew:x.e.D-1))};}).filter(a=>a&&a.q>0).sort((a,b)=>b.ur-a.ur||a.x.e.D-b.x.e.D);
    let go=true;while(s.v>0&&go){go=false;for(const a of A){if(s.v<=0)break;if(a.q<=0)continue;const i=a.L.findIndex(z=>!(z.t.nb>k));if(i<0)continue;put(a.x,a.L.splice(i,1)[0],'v');a.q--;s.v--;go=true;}}
  }
  X.forEach(x=>{const seen=x.T.filter(z=>z.n);R[x.e.id]={miss:x.T.length-seen.length,fin:x.fin,F:x.F,late:x.late,lastNew:x.lastNew,min:x.T.length?Math.min(...x.T.map(z=>z.n)):0,avg:x.T.length?x.T.reduce((a,z)=>a+z.n,0)/x.T.length:0,nofin:x.T.filter(z=>z.fd===-999).length};});
  return {days,ex:R};
}
/* le plus petit nombre de nouveaux thèmes par jour qui permet de tout voir à temps (0 = impossible même à 20) */
function need(E,S){for(let n=1;n<=20;n++){const r=sim(E,Object.assign({},S,{n1:n,rev:Math.max(S.rev,n*2)}));if(E.every(e=>!r.ex[e.id].miss))return n;}return 0;}
W.KPLAN={sim,need,gap,kindOf};
})(typeof window!=='undefined'?window:globalThis);
