/* =========================================================
   kc-ref.js — City Work v200 (24 déc. 2026) : retrouver dans le cours LA ligne qui répond à une question
   window.KREF, utilisé par le panneau cours du QCM (kc-study.js) et par Cours ↔ Annales (cours-annales.js).

   Avant : on notait les morceaux de texte du PDF un par un (une case de tableau = un morceau, sans son titre de colonne ;
   tout texte court en haut de page = « titre », donc jamais proposé à l'IA).
   Maintenant : la page est relue comme un humain → des « unités » :
     - une ligne de tableau, avec les titres de ses colonnes ;
     - une phrase entière, dans le bon ordre de lecture, avec le titre sous lequel elle se trouve.
   Puis : 1) note par les mots (immédiate) ; 2) relecture par l'IA (question + bonne réponse + explication) des meilleures unités.

   KREF.units(segs)               toutes les unités du cours (gardées en mémoire tant que segs ne change pas)
   KREF.rank(q, segs, {pages,ok}) unités triées par les mots : [{u, v}]
   KREF.pick(q, segs, {pages,ok}) → {hits:[{p, ids, cut, v, sure}]} ou null (sans IA)
   KREF.imgPages(q, segs, {ok})   v202 : pages à lire en image pour cette question (kc-study.js, ocrRun)
   KREF.ai(q, segs, {score, vec, pages, ok}) → même forme, relu par l'IA
   KREF.pagesOk(qs, segs, pagesOf) v207 : les pages écrites dans l'annale sont-elles celles de ce cours ? · r.ev = la réponse est-elle écrite dans la ligne trouvée ?
   Banc d'essai : outils/banc-ref/ (toujours mesurer avant de changer un réglage).
   ========================================================= */
(function(){
'use strict';
const E=()=>window._caEngine;
const BUL=/^\s*(?:[•●○▪■□◦‣➢➤►▶✓✔❖*–—-]|\d{1,2}[.)]|[a-hA-H][.)])\s+/;
const UP=/^[¿¡(«"“]*[A-ZÁÉÍÓÚÑÀÈÊÇÂÎÔÜ0-9<>]/;
const LOWS=/^[a-zà-ÿ(]/;
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:0;};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
/* pastille ajoutée dans un résumé (« ×8 », « 283 preguntas ») : gardée dans le surlignage, ignorée dans le texte */
const BADGE=/(?:^|\s)[×x]\s?\d{1,3}(?=\s|$|[.,;:])/g;
const plain=t=>String(t||'').replace(BADGE,' ').replace(/\s+([.,;:])/g,'$1').replace(/\s+/g,' ').trim();

/* ───────── 1. Lire une page : atomes (une ligne d'un passage) → bandes → tableaux et phrases ───────── */
function atoms(list){
  const A=[];list.forEach(s=>{if(s.user||s.hl||s.pg||s.wide||!s.r||!s.t)return;const T=E().rectTexts(s);s.r.forEach((r,i)=>{const t=String(T[i]||'').trim();if(t)A.push({s,i,t,x0:r[0],y0:r[1],x1:r[2],y1:r[3],h:r[3]-r[1]});});});
  return A;
}
function bandsOf(A,g){   /* bandes horizontales séparées par un blanc sur toute la largeur */
  const S=A.slice().sort((a,b)=>a.y0-b.y0),R=[];
  S.forEach(l=>{const r=R[R.length-1];if(r&&l.y0<r.y1+l.h*g)
    {r.a.push(l);r.y1=Math.max(r.y1,l.y1);}else R.push({a:[l],y0:l.y0,y1:l.y1});});
  return R;
}
function colsOf(a){   /* colonnes d'une bande : ce qui se recouvre en largeur va ensemble */
  const C=[];a.slice().sort((p,q)=>p.x0-q.x0).forEach(l=>{const k=C.find(k=>Math.min(k.x1,l.x1)-Math.max(k.x0,l.x0)>.002);if(k){k.x0=Math.min(k.x0,l.x0);k.x1=Math.max(k.x1,l.x1);k.a.push(l);}else C.push({x0:l.x0,x1:l.x1,a:[l]});});
  C.sort((p,q)=>p.x0-q.x0);C.forEach(k=>{k.a.sort((p,q)=>p.y0-q.y0||p.x0-q.x0);k.t=joinT(k.a.map(l=>l.t));k.y0=Math.min(...k.a.map(l=>l.y0));k.y1=Math.max(...k.a.map(l=>l.y1));});
  return C;
}
function joinT(L){let s='';L.forEach(t=>{if(!s)s=t;else if(/[a-zà-ÿ]-$/.test(s)&&/^[a-zà-ÿ]/.test(t))s=s.slice(0,-1)+t;else s+=' '+t;});return s;}
const ov=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0);
/* suites de bandes qui forment un tableau */
function tablesOf(B){
  const out=[];let k=0;
  B.forEach(b=>{b.c=colsOf(b.a);});
  const multi=b=>b.c.length>1&&b.c.some((c,i)=>i&&c.x0-b.c[i-1].x1>.012);
  while(k<B.length){
    if(!multi(B[k])){k++;continue;}
    let e=k,G=B[k].c.map(c=>({x0:c.x0,x1:c.x1}));
    const at=c=>G.find(g=>Math.abs(g.x0-c.x0)<.014),over=c=>G.filter(g=>ov(g,c)>.004);
    const fits=b=>{   /* chaque case commence à une colonne connue, ou tombe dans une seule colonne */
      const h=med(b.a.map(l=>l.h));
      if(!multi(b)){const c=b.c[0];return (at(c)||over(c).length===1)&&over(c).length<=1&&c.x1-c.x0<.6&&b.y0-B[e].y1<h*1.2;}
      if(b.c.some(c=>!at(c)&&over(c).length>1))return false;
      return b.c.some(c=>at(c)||over(c).length===1&&Math.abs((c.x0+c.x1)/2-(over(c)[0].x0+over(c)[0].x1)/2)<.05);};
    const learn=b=>{b.c.forEach(c=>{const o=over(c);
        if(!o.length){G.push({x0:c.x0,x1:c.x1});return;}
        if(o.length>1)return;                                                     /* case qui déborde sur la colonne voisine : n'apprend rien */
        const g=o[0],same=b.c.filter(d=>ov(g,d)>.004);
        if(same.length>1){if(same[0]===c){G=G.filter(x=>x!==g);same.forEach(d=>G.push({x0:d.x0,x1:d.x1}));}return;}   /* une case du haut recouvrait 2 colonnes */
        g.x0=Math.min(g.x0,c.x0);const nx=Math.min(...G.filter(x=>x.x0>g.x0+.01).map(x=>x.x0),9);g.x1=Math.max(g.x1,Math.min(c.x1,nx-.006));});G.sort((a,b)=>a.x0-b.x0);};
    G.sort((a,b)=>a.x0-b.x0);
    while(e+1<B.length&&B[e+1].y0-B[e].y1<med(B[e+1].a.map(l=>l.h))*3.2&&fits(B[e+1])){e++;if(multi(B[e]))learn(B[e]);}
    while(e>k&&!multi(B[e])&&!B[e].c[0].a.every(l=>LOWS.test(l.t)))e--;
    const R=B.slice(k,e+1),M=R.filter(multi),cells=M.flatMap(b=>b.c);
    if(isTable(M,cells,G)){out.push({a:k,b:e,G});k=e+1;}else k++;
  }
  return out;
}
function isTable(M,cells,G){
  if(M.length<2||M.length<3&&G.length<3)return false;
  const t=cells.map(c=>c.t);
  if(M.filter(b=>BUL.test(b.c[0].t)&&!/^\s*\d/.test(b.c[0].t)).length>1)return false;            /* liste à puces */
  if(M.filter(b=>b.c.slice(1).some(c=>c.a.length>1&&c.a.filter(l=>BUL.test(l.t)).length>1)).length>M.length*.4&&G.length<3)return false;
  if(cells.filter(c=>/^[a-zà-ÿ]/.test(c.t)).length>cells.length*.34)return false;                  /* texte coupé en colonnes */
  if(avg(t.map(x=>x.length))>120)return false;
  if(G.length<3&&avg(M.map(b=>b.c[0].t.length))>46)return false;
  if(G.length<3&&M.filter(b=>/[a-zà-ÿ)]\.$/.test(b.c[0].t)||/^[a-zà-ÿ]/.test(b.c[0].t)).length>=M.length*.34)return false;           /* deux encadrés côte à côte */
  /* les cases d'une même ligne sont alignées (par le haut ou par le milieu) */
  let al=0;M.forEach(b=>{const h=med(b.a.map(l=>l.h)),t0=b.c.map(c=>c.y0),m=b.c.map(c=>(c.y0+c.y1)/2);if(Math.max(...t0)-Math.min(...t0)<h*.7||Math.max(...m)-Math.min(...m)<h*.7)al++;});
  return al>=M.length*.6;
}
/* une bande trop haute = plusieurs lignes du tableau collées : on coupe là où la 1re colonne recommence */
function splitBand(b){
  const c0=b.c[0],H=med(b.a.map(l=>l.h));if(b.c.length<2||c0.a.length<2)return [b];
  const st=[c0.a[0]];for(let i=1;i<c0.a.length;i++){const p=c0.a[i-1],l=c0.a[i];if(l.y0-p.y1>H*.35&&UP.test(l.t)&&!/[,(–-]$/.test(p.t))st.push(l);}
  if(st.length<2)return [b];
  const others=b.c.slice(1).flatMap(c=>c.a);
  const tops=st.filter((l,i)=>!i||others.some(o=>Math.abs(o.y0-l.y0)<H*.4));if(tops.length<2)return [b];
  const out=tops.map(()=>[]);b.a.forEach(l=>{let k=0;tops.forEach((t,i)=>{if(l.y0>=t.y0-H*.4)k=i;});out[k].push(l);});
  return out.filter(a=>a.length).map(a=>{const r={a,y0:Math.min(...a.map(l=>l.y0)),y1:Math.max(...a.map(l=>l.y1))};r.c=colsOf(a);return r;});
}
const atomsOf=a=>a.map(l=>({id:l.s.id,i:l.i}));
function pageUnits(p,list){
  const A=atoms(list),out=[];if(!A.length)return out;
  const H=med(A.map(l=>l.h)),big=l=>l.h>H*1.16;
  const head=l=>big(l)&&l.t.length<100;
  const B=bandsOf(A,.28),TB=tablesOf(B),inT=new Set();
  const tit=list.find(s=>s.title&&!s.user&&!s.hl),title=tit?plain(tit.t):'';
  /* titres de la page, du haut vers le bas */
  const heads=[];const addH=(t,l)=>{const T=plain(t);if(T.length>2&&T.length<130)heads.push({t:T,y:l.y0,x0:l.x0,x1:l.x1,h:l.h});};
  /* tout ce qui n'est pas dans un tableau : lignes → blocs → phrases */
  TB.forEach(t=>{for(let k=t.a;k<=t.b;k++)B[k].a.forEach(l=>inT.add(l));});
  const free=A.filter(l=>!inT.has(l)).sort((a,b)=>a.y0-b.y0||a.x0-b.x0),L=[];
  /* v202 : deux encadrés côte à côte → le bord gauche du 2e revient sur plusieurs lignes : jamais recollés en une seule phrase */
  const edge=(q,l)=>{if(q.t0.length<4||l.x0-q.x1<l.h*.15)return false;let n=0;free.forEach(o=>{if(o!==l&&Math.abs(o.x0-l.x0)<.006&&Math.abs(o.y0-l.y0)>l.h*.5&&Math.abs(o.y0-l.y0)<l.h*14&&Math.abs(o.h-l.h)<l.h*.2)n++;});return n>=2;};
  free.forEach(l=>{   /* même ligne à l'écran (une pastille ou un mot en gras l'avait coupée) */
    let c=null;for(let k=L.length-1;k>=0&&k>L.length-14;k--){const q=L[k],h=Math.min(q.h,l.h);if(Math.abs((q.y0+q.y1)/2-(l.y0+l.y1)/2)<h*.5&&l.x0>=q.x1-.012&&l.x0-q.x1<h*(q.ar||.75)*3.4&&Math.max(q.h,l.h)<h*1.35&&!edge(q,l)){c=q;break;}if(Math.abs((q.y0+q.y1)/2-(l.y0+l.y1)/2)<h*.5&&l.x1<=q.x0+.012&&q.x0-l.x1<h*2.6&&Math.max(q.h,l.h)<h*1.35){c=q;break;}}
    if(c){c.a.push(l);c.a.sort((x,y)=>x.x0-y.x0);c.x0=Math.min(c.x0,l.x0);c.x1=Math.max(c.x1,l.x1);c.t0+=' '+l.t;}else L.push({t0:l.t,a:[l],x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1,h:l.h});});
  L.forEach(l=>{l.t=l.a.map(a=>a.t).join(' ');l.hd=l.a.some(a=>a.s.title)||big(l)&&l.t.length<100;});
  L.sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
  const BL=[];
  L.forEach(l=>{
    if(l.hd){const q=BL[BL.length-1];if(q&&q.hd&&Math.abs(q.h-l.h)<l.h*.12&&l.y0-q.y1<l.h*.7&&ov(q,l)>0){q.l.push(l);q.y1=l.y1;return;}BL.push({hd:true,h:l.h,l:[l],x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1});return;}
    let q=null;for(let k=BL.length-1;k>=0;k--){const b=BL[k];if(b.hd)continue;const e=b.l[b.l.length-1],dy=l.y0-e.y1;if(dy<-l.h*.5||dy>l.h*.95||Math.abs(e.h-l.h)>l.h*.22)continue;if(l.x0<b.x0-.03||l.x0>b.x0+.07&&l.x0>b.bx+.03||ov(b,l)<=0)continue;q=b;break;}
    if(q&&!BUL.test(l.t)){q.l.push(l);q.y1=l.y1;q.x1=Math.max(q.x1,l.x1);return;}
    BL.push({l:[l],x0:l.x0,bx:l.x0+(BUL.test(l.t)?.03:0),x1:l.x1,y0:l.y0,y1:l.y1});
  });
  /* petit titre écrit comme le texte : « 6 - Vejiga hiperactiva ++: », « Factores de riesgo: » suivi d'une liste */
  BL.forEach((b,i)=>{if(b.hd||b.l.length>2)return;const t=plain(b.l.map(l=>l.t).join(' ')),nx=BL[i+1];if(t.length>70||t.length<4||!nx)return;
    if(/^\d{1,2}\s?[-–.)]\s*[A-ZÁÉÍÓÚÑÀÈÊÇ]/.test(t)&&(!/[.;]$/.test(t)||t.length<40)&&!(BL[i-1]&&/^\d{1,2}\s?[-–.)]/.test(BL[i-1].l[0].t))&&!/^\d{1,2}\s?[-–.)]/.test(nx.l[0].t)||/:$|\+\+$/.test(t)&&!BUL.test(b.l[0].t)&&(BUL.test(nx.l[0].t)||nx.x0>b.x0+.012)){b.sub=true;addH(t,{y0:b.y0,x0:b.x0,x1:b.x1,h:b.l[0].h});}});
  BL.filter(b=>b.hd).forEach(b=>addH(b.l.map(l=>l.t).join(' '),{y0:b.y0,x0:b.x0,x1:b.x1,h:b.h}));
  /* petit titre sans grosse police : ligne courte seule, sans point, suivie de texte dans la même colonne */
  const secAt=(y,x0,x1)=>{let a=null;heads.forEach(h=>{if(h.y>=y-.001)return;if(h.x1<x0-.02&&h.x0<x0-.35)return;if(h.x0>x1+.02)return;if(!a||h.y>a.y)a=h;});return a?a.t:'';};
  BL.forEach(b=>{
    const T=b.l.map(l=>l.t);
    if(b.hd){out.push(mk(p,b.l.flatMap(l=>l.a),T.join(' '),'',title,'h',b));return;}
    sentences(b.l).forEach(g=>{const a=g.l.flatMap(l=>l.a),y=Math.min(...a.map(l=>l.y0));out.push(mk(p,a,g.t,secAt(y,b.x0,b.x1),title,b.sub?'st':'s',{y0:y,x0:b.x0,x1:b.x1}));});
  });
  /* tableaux */
  TB.forEach((t,n)=>{
    let R=B.slice(t.a,t.b+1).flatMap(splitBand);
    /* une bande d'une seule case qui finit la ligne d'avant */
    const Q=[];R.forEach(r=>{const q=Q[Q.length-1];if(q&&r.y0-q.y1<H*.9&&(r.c.length===1&&LOWS.test(r.c[0].t)||r.c.every(c=>LOWS.test(c.t))||r.c.length===1&&q.c.some(c=>ov(c,r.c[0])>.004&&/(?:\d\.|,|\b(?:y|de|del|la|el|los|las|en|con|por|para|et|des|du|and|of|the))$/.test(c.t)))){q.a=q.a.concat(r.a);q.y1=r.y1;q.c=colsOf(q.a);}else Q.push(r);});R=Q;
    const G=t.G,colI=c=>{let b=0,bv=-1;G.forEach((g,i)=>{const v=ov(g,c);if(v>bv){bv=v;b=i;}});return b;};
    const h0=R[0],short=c=>c.t.length<=48,digits=r=>r.c.slice(1).filter(c=>/\d/.test(c.t)).length;
    const lab=h0.c.map(c=>colI(c)),noFirst=!lab.includes(0);
    const isH=R.length>2&&h0.c.length>=Math.min(2,G.length-1)&&h0.c.every(short)&&(noFirst||h0.c.length>=G.length-1)&&!(digits(h0)&&R.slice(1).filter(digits).length>=(R.length-1)*.6)&&!h0.c.some(c=>/[.;]$/.test(c.t))&&avg(h0.c.map(c=>c.t.length))<=avg(R.slice(1).flatMap(r=>r.c.slice(1)).map(c=>c.t.length))*1.6+4;
    const HD={};if(isH)h0.c.forEach(c=>{HD[colI(c)]=plain(c.t);});
    const sec=secAt(R[0].y0,G[0].x0,G[G.length-1].x1);
    R.forEach((r,k)=>{
      const cells=r.c.map(c=>({t:plain(c.t),j:colI(c),a:c.a,w:G.filter(g=>ov(g,c)>Math.min(.03,(g.x1-g.x0)*.4)).length>1}));
      if(k===0&&isH){const u=mk(p,r.a,cells.map(c=>c.t).join(' | '),sec,title,'th',r);out.push(u);return;}
      const txt=cells.map(c=>(HD[c.j]&&c.j&&!c.w?HD[c.j]+': ':'')+c.t).join(' | ');
      const u=mk(p,r.a,cells.map(c=>c.t).join(' | '),sec,title,'r',r);u.rt=txt;u.hdr=Object.values(HD).join(' ');u.cells=cells;u.tb=p+'.'+n;u.nc=G.length;out.push(u);
    });
  });
  out.sort((a,b)=>a.y-b.y||a.x-b.x);
  return out;
}
/* phrases d'un bloc : point suivi d'une majuscule, puce ; une phrase très courte reste avec sa voisine */
const isO=l=>!!(l.a&&l.a[0].s.ocr);   /* v202 : ligne lue dans une image : la puce n'est pas lue → une majuscule = un nouveau point de la liste */
function sentences(L){
  const out=[];let cur=null;const push=()=>{if(cur&&cur.t.trim())out.push(cur);cur=null;};
  L.forEach((l,li)=>{
    const parts=[];let last=0;const rx=/[.!?]\)?\s+(?=[¿¡«"(]?[A-ZÁÉÍÓÚÑÀÈÊÇ]|\d{1,2}\.\s+[A-ZÁÉÍÓÚÑÀÈÊÇ])/g;let m;
    while((m=rx.exec(l.t))){const w=l.t.slice(last,m.index).split(/\s/).pop();if(/^(?:[A-Za-z]|\d{1,2}|Dr|Dra|Sr|p|pág|ej|vs|aprox|máx|mín|cf|fig|art|n)$/i.test(w))continue;parts.push(l.t.slice(last,m.index+1));last=m.index+m[0].length;}
    parts.push(l.t.slice(last));
    parts.forEach((t,i)=>{
      const prev=cur&&cur.t,fresh=i>0||!cur||BUL.test(l.t)&&!i||/[.!?]\)?$/.test(prev)&&UP.test(t)||UP.test(t)&&li&&!i&&(isO(l)&&L[li-1].t.length<38||L[li-1].x1<Math.max(...L.map(x=>x.x1))*(isO(l)?.93:.72))&&!/[,;:(–-]$|\b(?:y|e|o|u|de|del|la|el|los|las|en|con|por|para|que|a|al|sin|su|un|una|et|ou|du|des|le|les|and|or|of|the|to|with)$/i.test(prev);
      if(fresh){push();cur={t,l:[l]};}else{cur.t=joinT([cur.t,t]);if(!cur.l.includes(l))cur.l.push(l);}
    });
  });
  push();
  /* bouts trop courts */
  const R=[];out.forEach(g=>{const q=R[R.length-1],n=plain(g.t).length;if(q&&(n<16||plain(q.t).length<16)&&!BUL.test(g.t)&&!(isO(g.l[0])&&UP.test(g.t))){q.t+=' '+g.t;g.l.forEach(l=>{if(!q.l.includes(l))q.l.push(l);});}else R.push(g);});
  return R;
}
function mk(p,a,t,sec,title,k,b){
  const o={p,k,t:plain(t),sec:sec&&sec!==plain(t)?sec:'',title:title!==plain(t)&&title!==sec?title:'',at:atomsOf(a),y:b.y0,x:b.x0,y1:Math.max(...a.map(l=>l.y1))};
  if(k!=='h'){const s=a.map(l=>l.s);if(s.some(x=>NOTC.test(String(x.sec||'').trim())||NOTC.test(String(x.pt||'').trim())))o.nc0=true;}
  return o;
}
const NOTC=/^(caso cl[ií]nico|cas clinique|clinical case|preguntas? a resolver|preguntas\b|ejercicios?|exercices?|questions?( à résoudre)?$|instrucciones|consignes|bibliograf|r[ée]f[ée]rences|referencias|[ií]ndice|sommaire|table des mati|plan du cours)/i;

const MEM=new WeakMap();
function units(segs){
  const m=MEM.get(segs);if(m&&m.n===segs.length)return m;
  const by=new Map();segs.forEach(s=>{if(!by.has(s.p))by.set(s.p,[]);by.get(s.p).push(s);});
  const U=[];[...by.keys()].sort((a,b)=>a-b).forEach(p=>{try{pageUnits(p,by.get(p)).forEach(u=>{u.n=U.length;U.push(u);});}catch(e){console.warn('[kc-ref] page',p,e);}});
  /* en-tête / pied de page répété : jamais une réponse */
  const rep=new Map();U.forEach(u=>{const k=u.t.replace(/\d+/g,'').toLowerCase();if(k.length<90){const s=rep.get(k)||new Set();s.add(u.p);rep.set(k,s);}});
  U.forEach(u=>{const k=u.t.replace(/\d+/g,'').toLowerCase(),s=rep.get(k);if(s&&s.size>=4&&(u.y<.09||u.y1>.9))u.rep=true;});
  fixLig(U);
  const o={n:segs.length,U,by,np:by.size,lex:null};MEM.set(segs,o);return o;
}

/* PDF dont la police a perdu ses ligatures : « hiperac8va », « incon?nencia », « esZnter » → « hiperactiva », « incontinencia », « esfínter ».
   Le bon morceau est celui qui donne un mot déjà vu ailleurs dans le cours (sinon « ti », le plus courant). */
const LIG=['ti','tí','fi','fí','tt','ft','ff','ct'],RXL=/([A-Za-zÀ-ÿ]{2,})([?8ƟƩϐ�]|(?<=[a-zà-ÿ])[ZRDOEJ](?=[a-zà-ÿ]))([a-zà-ÿ]+)/g;
const fd=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function fixLig(U){
  let bad=0;U.forEach(u=>{const m=u.t.match(RXL);if(m)bad+=m.length;});if(bad<6)return;
  const V=new Map();U.forEach(u=>(fd(u.t).match(/[a-zñ]{4,}/g)||[]).forEach(w=>V.set(w,(V.get(w)||0)+1)));
  const best=(a,x,b)=>{if(/[A-Z]/.test(x)&&V.has(fd(a+x+b))&&V.get(fd(a+x+b))>3&&!/[a-z][A-Z]/.test(a+x))return null;let r=null,n=0;LIG.forEach(l=>{const c=V.get(fd(a+l+b))||V.get(fd(a+l+b).replace(/s$/,''))||0;if(c>n){n=c;r=l;}});return r||(/[A-Z]/.test(x)?null:'ti');};
  const fx=t=>{let k=0;while(k++<3){const n=String(t).replace(RXL,(m,a,x,b)=>{const l=best(a,x,b);return l?a+l+b:m;});if(n===t)break;t=n;}return t;};
  U.forEach(u=>{['t','sec','title','rt','hdr'].forEach(k=>{if(u[k])u[k]=fx(u[k]);});if(u.cells)u.cells.forEach(c=>{c.t=fx(c.t);});});
}

/* ───────── 2. Note par les mots ───────── */
const FILL=new Set('siguientes siguiente afirmacion correcta correcto incorrecta incorrecto falsa falso verdadera cierta respuesta respuestas respecto senala indica cierto cual cuales donde cuando como porque paciente mujer varon hombre nino persona principal tipo caracteriza corresponde describe ocurre significa designa llama suele puede deben debe diferencia mejor frecuente mas menos quelle quel quels laquelle lequel suivantes suivante which following'.split(' '));
const cut6=w=>w.length>6?w.slice(0,6):w;
function tk(t){return E().toks(t).map(cut6).concat((String(t||'').match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>'#'+x.replace(',','.')));}
const FILL6=new Set([...FILL].map(w=>E&&w).map(cut6));
/* v202 : mots composés : « vesicoesfinteriana » compte aussi pour « vesical » et « esfínter », « neuromuscular » pour « muscular » (seulement si ces mots existent dans le cours) */
function compound(U,D){
  const V=new Map(),P5=new Map();D.forEach(d=>d.W.forEach(w=>V.set(w,(V.get(w)||0)+1)));V.forEach((n,w)=>{if(w.length<5)return;const k=w.slice(0,5),b=P5.get(k);if(!b||V.get(b)<n)P5.set(k,w);});
  const memo=new Map(),cut=x=>{if(memo.has(x))return memo.get(x);const r=[];for(let i=5;i<=x.length-6;i++){if(x[i-1]!=='o')continue;const t=x.slice(i,i+6),h=P5.get(x.slice(0,i-1).slice(0,5));if(V.has(t)&&V.get(t)>1&&i>=5){r.push(t);if(h&&i-1>=5&&h!==cut6(x))r.push(h);break;}}memo.set(x,r);return r;};
  U.forEach((u,i)=>{(fd(u.t).match(/[a-zñ]{11,}/g)||[]).forEach(x=>cut(x).forEach(t=>D[i].W.add(t)));});
}
function lexOf(o){
  if(o.lex)return o.lex;
  const df=new Map(),D=o.U.map(u=>{const W=new Set(tk(u.t)),C=new Set(tk(u.sec+' '+(u.hdr||''))),T=new Set(tk(u.title)),F=u.cells?new Set(tk(u.cells[0].t)):null;return {W,C,T,F};});
  compound(o.U,D);D.forEach(d=>d.W.forEach(w=>df.set(w,(df.get(w)||0)+1)));
  const N=o.U.length;return o.lex={D,idf:w=>{const n=df.get(w)||0;return Math.log(1+(N-n+.5)/(n+.5));},has:w=>df.has(w)};
}
const META=/^(todas|todos|ninguna|ninguno|ambas|las dos|toutes|tous|aucune?|all|none|both)\b|todas (las|son)|anteriores|son correctas|\b[a-d] [yet]{1,2} [a-d]\b/i;
const strip=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
/* question à la négative : « señale la FALSA », « ¿cuál NO es… », « excepto ». « micción no coordinada » n'en est pas une. */
const NEG=/\bNO\b|\b(?:falsa|falso|falsas|incorrecta|incorrecto|err[oó]nea|err[oó]neo|equivocada|excepto|salvo|fausse|faux|incorrecte|erron[ée]e|sauf|except|false|wrong)\b/,NEG2=/(?:cu[aá]l(?:es)?|qu[eé]|quel(?:le)?s?|which)\b[^?]{0,70}?\s(?:no|ne|n['’]|not)\s?(?:es|son|se|pertenece|corresponde|forma|est[aá]|suele|produce|causa|puede|hay|aparece|presenta|influye|tiene|debe|est|sont|fait|a|is|are)\b/i;
function parts(q){
  const ans=(q.answers||[]).map(strip),c=q.correct==null?-1:q.correct,text=strip(q.text!=null?q.text:q.question),ca=c>=0?ans[c]||'':'',wrong=ans.filter((a,i)=>i!==c&&a);
  const m=ca.match(/^\(?([a-h])\)?\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?(?:\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?)?\b(?=\s*(?:$|son|sont|are|\)|\.))/i);
  const neg=NEG.test(text.replace(/^\s*[A-ZÁÉÍÓÚÑ\s¿?]{25,}$/,t=>t.toLowerCase()))||NEG2.test(text);
  let truths,mode='un';
  if(c<0||!ca){truths=ans.slice(0,1).filter(Boolean);if(ans.length>1)truths=[];mode='q';}
  else if(m){truths=[m[1],m[2],m[3]].filter(Boolean).map(l=>ans[l.toLowerCase().charCodeAt(0)-97]).filter(Boolean);mode='multi';}
  else if(META.test(ca)){truths=/^(?:ninguna|ninguno|aucune?|none)/i.test(ca)?[]:wrong.filter(a=>!META.test(a));mode=truths.length?'multi':'q';}
  else if(neg){truths=wrong.filter(a=>!META.test(a));mode='neg';}
  else truths=[ca];
  return {text,ans:ca,truths,mode,meta:mode!=='un',expl:strip(q.expl||q.ex||'').replace(/(?:cours|curso|apuntes|diapos?|course)\s*[:(,–—-]?\s*(?:tema\s*\d+\s*,?\s*)?p(?:ages?|[aá]g(?:ina)?s?)?\.?\s*[\d\s,+\/y&et.-]*/gi,' ').trim(),wrong};
}
/* poids des mots cherchés : bonne réponse 2, question 1, explication 0,8 ; un mot des mauvaises réponses absent ailleurs enlève un peu */
function words(P,o){
  const A=new Set(P.truths.flatMap(tk)),Q=new Set(tk(P.text)),X=new Set(tk(P.expl)),W=new Map(),n=P.truths.length;if(P.mode==='neg')tk(P.ans).forEach(w=>X.add(w));
  const put=(w,v)=>{if(FILL6.has(w))v*=.25;W.set(w,Math.max(W.get(w)||0,v));};
  X.forEach(w=>put(w,.7));Q.forEach(w=>put(w,1));A.forEach(w=>put(w,P.meta||n>1?1.1:2));
  A.forEach(w=>{if(Q.has(w)&&W.get(w)>1)W.set(w,1.5);});
  const neg=new Set();if(!P.meta)P.wrong.flatMap(tk).forEach(w=>{if(!W.has(w))neg.add(w);});
  return {W,A,Q,X,neg};
}
function scoreU(u,d,w,L){
  let v=0,c=0,len=0;w.W.forEach((g,x)=>{const f=L.idf(x);if(d.W.has(x)){v+=g*f*(d.F&&d.F.has(x)&&w.Q.has(x)?1.35:1);c+=f*Math.min(1,g);}else if(d.C.has(x))v+=g*f*.42;else if(d.T.has(x))v+=g*f*.12;});
  d.W.forEach(()=>{len++;});
  let n=0;w.neg.forEach(x=>{if(d.W.has(x))n+=L.idf(x);});
  v-=n*.22;v/=Math.pow(.6+.4*Math.max(len,4)/13,.42);
  if(u.k==='h')v*=CFG.h;else if(u.k==='th')v*=.4;else if(u.k==='st')v*=.62;if(u.rep)v*=.1;if(u.nc0)v*=.5;
  if(/et al|\b(19|20)\d\d\s?[;:]|\bcap\. ?\d/.test(u.t))v*=.4;
  return {v,c};
}
function pool(o,opt){const pg=opt&&opt.pages&&new Set(opt.pages),ok=opt&&opt.ok;return o.U.filter(u=>(!pg||pg.has(u.p))&&(!ok||ok(u.p)));}

/* v202 : ce qu'on regarde pour chaque unité (0 à 1). Changer une ligne ici = refaire WL (outils/banc-ref/apprendre.py) */
const NOW=/\b(?:no|sin|ni|nunca|pas|sans|not|without)\s+(?:se\s+|es\s+|hay\s+|de\s+|la\s+|el\s+)?$/i;
function seqOf(t){return E().toks(t).map(cut6);}
/* poids appris sur 2 800 questions de 5 annales surlignées (URO, NEURO, SP, PPG, FEC), vérifiés à chaque fois sur la matière laissée de côté. Même ordre que feats. */
const WL=[4.351,2.87,-1.772,1.36,0.576,-1.24,1.26,1.334,2.543,0.425,0.434,0.685,-0.143,0.475,1.203,1.065,0.486,0.724,0.617,0.309,1.216,0.027,1.176,0.725,0.971,0.595,0.572,0.979,1.357,0.291,-0.644,-0.371,-0.305];
const NEGI=21;   /* « No hematuria » ne répond pas à « Hematuria » */
function feats(R,P,o,w,L){
  const A=[...w.A],Q=[...w.Q].filter(x=>!FILL6.has(x)),X=[...w.X].filter(x=>!w.A.has(x)&&!w.Q.has(x)),AQ=A.filter(x=>!w.Q.has(x)&&!FILL6.has(x)),NG=[...w.neg];
  const idf=x=>L.has(x)?L.idf(x):0,sum=(B,f)=>{let c=0,t=0;B.forEach(x=>{const i=idf(x);t+=i;if(i&&f(x))c+=i;});return t?c/t:0;};
  const aseq=P.truths.map(seqOf).filter(s=>s.length>1),abi=new Set(aseq.flatMap(s=>s.slice(1).map((x,i)=>s[i]+' '+x))),qs=seqOf(P.text),qbi=new Set(qs.slice(1).map((x,i)=>qs[i]+' '+x));
  const mxi=Math.max(.01,...AQ.map(idf)),tail=[...new Set(P.truths.concat(P.text).flatMap(t=>fd(t).match(/[a-zñ]{6,}/g)||[]))].map(x=>x.slice(0,Math.max(5,Math.min(7,x.length-2))));
  const ansF=P.truths.map(t=>fd(plain(t)).replace(/[.;:]+$/,'').replace(/^(?:el|la|los|las|un|una|le|les|l'|the)\s+/,'')).filter(t=>t.length>4);
  const PW=o._pw;
  return R.map(x=>{const u=x.u,d=L.D[u.n],pw=PW.get(u.p),near=new Set();for(let k=-3;k<=3;k++){const v=o.U[u.n+k];if(k&&v&&v.p===u.p)L.D[v.n].W.forEach(z=>near.add(z));}
    const inA=z=>d.W.has(z),ctx=z=>d.W.has(z)||d.C.has(z)||d.T.has(z),c1=z=>d.C.has(z)||d.T.has(z),us=seqOf(u.t);
    let b=0,qb=0;const ub=new Set(us.slice(1).map((y,i)=>us[i]+' '+y));abi.forEach(z=>{if(ub.has(z))b++;});qbi.forEach(z=>{if(ub.has(z))qb++;});
    const f=fd(u.t),full=ansF.some(t=>f.includes(t))?1:0;
    let rar=0;AQ.forEach(z=>{if(d.W.has(z))rar=Math.max(rar,idf(z)/mxi);});
    const lw=f.match(/[a-zñ]{11,}/g)||[],cp=tail.length?tail.filter(t=>lw.some(z=>z.indexOf(t)>3)).length/tail.length:0;
    let ng=0;if(P.mode==='un'&&AQ.length)AQ.forEach(z=>{if(!d.W.has(z))return;const i=f.indexOf(z);if(i>0&&NOW.test(f.slice(Math.max(0,i-14),i)))ng=1;});
    let ulen=0,um=0;d.W.forEach(z=>{const i=L.idf(z);ulen+=i;if(w.W.has(z))um+=i;});
    const ct=new Set([...d.C,...d.T]);let cl=0,cm=0;ct.forEach(z=>{const i=idf(z)||3;cl+=i;if(w.Q.has(z)||w.A.has(z))cm+=i;});
    return [x.v0,x.pg,sum(A,inA),sum(A,ctx),sum(A,z=>pw.has(z)),sum(Q,inA),sum(Q,ctx),sum(Q,z=>pw.has(z)),sum(X,inA),sum(X,z=>pw.has(z)),sum(NG,inA),
      u.k==='h'?1:0,u.k==='r'?1:0,u.k==='st'?1:0,u.k==='th'?1:0,Math.log(1+d.W.size)/4,abi.size?b/abi.size:0,qbi.size?qb/qbi.size:0,full,rar,cp,ng,ulen?um/ulen:0,cl?cm/cl:0,
      sum(Q,z=>near.has(z)),sum(A,z=>near.has(z)),sum(A,inA)*sum(Q,ctx),sum(A,inA)*sum(Q,z=>pw.has(z)),sum(NG,z=>pw.has(z)),u.nc0?1:0,sum(A,c1),sum(Q,c1),sum(AQ,inA)];});
}
function rank(q,segs,opt){
  const o=units(segs),L=lexOf(o),P=parts(q),w=words(P,o);let tot=0;w.W.forEach((g,x)=>{if(L.has(x)&&(w.A.has(x)||w.Q.has(x)))tot+=L.idf(x)*Math.min(1,g);});
  const R=pool(o,opt).map(u=>{const s=scoreU(u,L.D[u.n],w,L);return {u,v:s.v,c:tot?s.c/tot:0};}).filter(x=>x.v>0);
  /* la page entière aide un peu (la bonne diapo parle du sujet) */
  const pg=new Map();o._pw=o._pw||new Map();
  R.forEach(x=>{if(pg.has(x.u.p))return;let S=o._pw.get(x.u.p);if(!S){S=new Set();o.U.forEach(u=>{if(u.p===x.u.p&&!u.rep)L.D[u.n].W.forEach(z=>S.add(z));});o._pw.set(x.u.p,S);}let a=0,t=0;w.W.forEach((g,z)=>{if(!L.has(z))return;const f=L.idf(z)*g;t+=f;if(S.has(z))a+=f;});pg.set(x.u.p,t?a/t:0);});
  const mx=Math.max(1e-6,...R.map(x=>x.v));R.forEach(x=>{x.v0=x.v/mx;x.pg=pg.get(x.u.p);x.v=x.v0+.35*x.pg;});
  if(!(opt&&(opt.pages||opt.old))&&R.length>1){   /* v202 : les 60 meilleures relues avec les poids appris (WL) ; pr = chance d'être la bonne */
    R.sort((a,b)=>b.v-a.v);R.c0=(R.find(okTop)||R[0]).c;const T=R.slice(0,60),F=feats(T,P,o,w,L);let m=-1e9,t=0;T.forEach((x,k)=>{x.s=0;F[k].forEach((f,i)=>{x.s+=f*WL[i];});if(F[k][NEGI]){x.s-=1;x.ng=1;}m=Math.max(m,x.s);});
    T.forEach(x=>{x.pr=Math.exp(x.s-m);t+=x.pr;});T.forEach(x=>{x.v=2+Math.max(-1.9,(x.s-m)*.25);x.pr/=t;});}
  if(opt&&opt.pages&&opt.pages.length<=4&&E().pinIn){   /* page connue : l'avis de pinIn (cours-annales.js), très bon sur les diapos, compte aussi */
    const f=o._pi||(o._pi=E().pinIndex({pages:{length:o.np},segs})),eq={text:P.text,answers:(q.answers||[]).map(strip),correct:q.correct==null?-1:q.correct,free:q.free};
    const t0=R.reduce((a,x)=>!a||x.v>a.v?x:a,null);
    if(!t0||t0.u.k!=='r')opt.pages.forEach(p=>{const pl=(o.by.get(p)||[]).filter(s=>!s.user&&!s.hl&&s.t),r=pl.length?E().pinIn(eq,pl,f,P.expl):null;if(!r)return;
      r.ids.forEach((id,k)=>{R.forEach(x=>{if(x.u.p!==p)return;const m=x.u.at.filter(a=>a.id===id&&(!r.cut[id]||r.cut[id].includes(a.i))).length;if(m)x.v+=(k?.6:1)*CFG.pin*m/x.u.at.length;});});});}
  R.sort((a,b)=>b.v-a.v);R.P=P;R.w=w;R.o=o;return R;
}

/* ───────── 3. Une unité → passages + lignes à surligner ───────── */
function toHit(us,v,sure){
  const by=new Map();us.forEach(u=>{let h=by.get(u.p);if(!h){h={p:u.p,ids:[],cut:{},v,sure,us:[]};by.set(u.p,h);}h.us.push(u);u.at.forEach(a=>{if(!h.cut[a.id]){h.cut[a.id]=[];h.ids.push(a.id);}if(!h.cut[a.id].includes(a.i))h.cut[a.id].push(a.i);});});
  by.forEach(h=>Object.values(h.cut).forEach(a=>a.sort((x,y)=>x-y)));return [...by.values()];
}
const isC=u=>u.k!=='h'&&u.k!=='th'&&!u.rep;
/* plusieurs réponses vraies (« todas son correctas »…) ou réponse en plusieurs morceaux : une unité par morceau si besoin */
function extra(R,first,P,o,max){
  const L=lexOf(o),S=[first],cv=(W,A)=>{let c=0,t=0;A.forEach(x=>{const f=L.idf(x);t+=f;if(W.has(x))c+=f;});return t?c/t:0;},seen=t=>S.some(u=>cv(L.D[u.n].W,t)>=.6);
  let T=P.truths;if(T.length===1&&!P.meta){const s=T[0].split(/\s*(?:[;\/+]|,\s|\s(?:y|e|et|and)\s)\s*/i);if(s.length>1&&s.length<6)T=s;else T=[];}
  T.map(t=>new Set(tk(t))).filter(t=>t.size).forEach(t=>{if(S.length>=max||seen(t))return;let b=null,bv=.62;R.slice(0,60).forEach(x=>{if(!isC(x.u)||Math.abs(x.u.p-first.p)>0&&!P.meta)return;const c=cv(L.D[x.u.n].W,t)+.15*x.v;if(c-.15*x.v>=.6&&c>bv){bv=c;b=x.u;}});if(b&&!S.includes(b))S.push(b);});
  return S;
}
const okTop=x=>isC(x.u)||x.u.k==='h'&&x.u.t.length>14;   /* un titre peut être la réponse (« Infravesicales (obstrucción bilateral) ») s'il gagne malgré sa pénalité */
function pick(q,segs,opt){
  const R=rank(q,segs,opt);let r=R.find(okTop)||R[0];if(!r)return null;
  /* v202 : bonne page, mais la ligne choisie ne contient pas la réponse alors qu'une autre ligne de la même page est la réponse (« Hematuria » dans une liste) → elle */
  if(R.P.mode==='un'&&r.pr!=null){const L=lexOf(R.o),A=[...R.w.A].filter(x=>!R.w.Q.has(x)&&!FILL6.has(x));
    if(A.length&&!A.some(x=>L.D[r.u.n].W.has(x))){const t=R.slice(0,60).find(x=>x.u.p===r.u.p&&isC(x.u)&&!x.ng&&L.D[x.u.n].W.size<=R.w.A.size+1&&A.every(z=>L.D[x.u.n].W.has(z)));if(t){t.pr=Math.max(t.pr,r.pr);t.v=r.v+.001;R.splice(R.indexOf(t),1);R.splice(R.indexOf(r),0,t);r=t;}}}
  const S=extra(R,r.u,R.P,R.o,3);
  const two=R.find(x=>x!==r&&okTop(x)),gap=two?r.v-two.v:1;
  if(two&&S.length<2&&opt&&opt.pages&&two.u.p===r.u.p&&two.u.k!=='r'&&r.u.k!=='r'&&two.v>=r.v*CFG.two)S.push(two.u);   /* page connue : deux phrases à égalité → les deux */
  /* v207 : tableau lu dans une image : ses colonnes sont souvent des listes séparées (« Polaquiuria | Intermitencia ») → seulement les cases qui parlent de la question */
  S.forEach((u,k)=>{const id=[...new Set(u.at.map(a=>a.id))];if(id.length<2||!id.every(i=>/^O\d/.test(i)))return;const A=new Set([...R.w.A].filter(x=>!FILL6.has(x))),Q=new Set([...R.w.Q].filter(x=>!FILL6.has(x)));
    const T=new Map((R.o.by.get(u.p)||[]).map(x=>[x.id,new Set(tk(x.t))])),on=id.filter(i=>[...(T.get(i)||[])].some(z=>A.has(z)||A.has(z.slice(0,5))||[...A].some(y=>y.length>5&&z.length>5&&y.slice(0,6)===z.slice(0,6))));if(!on.length)return;
    const kp=new Set(on.concat(id.filter(i=>[...(T.get(i)||[])].some(z=>Q.has(z)))));if(kp.size<id.length)S[k]=Object.assign(Object.create(u),{at:u.at.filter(a=>kp.has(a.id))});});
  return {hits:toHit(S,r.v,r.pr!=null?r.pr>=.45:r.c>=.3&&gap>.04),R,gap,c:Math.max(r.c,R.c0||0),ev:proof(R,S)};
}

/* ───────── 4. Relecture par l'IA ───────── */
/* texte lu par l'IA : titre › sous-titre › ligne de tableau avec ses titres de colonnes */
const utext=u=>[u.title,u.sec].filter(Boolean).join(' › ').slice(0,150)+(u.title||u.sec?' : ':'')+(u.rt||u.t).slice(0,520);
function queries(P){
  const Q=[],z=t=>(P.text+' '+t).trim();
  if(P.mode==='un'||P.mode==='q')Q.push({t:z(P.truths[0]||'')});
  else if(P.mode==='neg'){Q.push({t:z(P.truths.join(', '))});Q.push({t:z(P.ans),alt:true});}   /* le bon passage : la liste des vraies, ou la phrase qui dit que celle-ci est fausse */
  else P.truths.slice(0,4).forEach(t=>Q.push({t:z(t),part:true}));
  if(P.expl.length>=24)Q.push({t:P.expl.slice(0,400),x:true});
  return Q;
}
const CFG={K:6,W:{lex:3,x:.5},pin:.55,h:.5,two:.8};   /* réglés sur outils/banc-ref (71 questions) + 5 annales surlignées */
/* prep → couples [question, passage] à faire noter ; decide(prep, notes) → meilleur passage */
function prep(q,segs,opt){
  const R=rank(q,segs,Object.assign({old:true},opt)),C=R.filter(x=>isC(x.u)).slice(0,opt&&opt.K||CFG.K);if(!C.length)return null;const Q=queries(R.P);
  return {R,Q,C,pairs:Q.flatMap((z,i)=>C.map((x,j)=>({a:z.t,b:utext(x.u),i,j})))};
}
function decide(z,s){
  const {R,Q,C}=z,P=R.P,M=Q.map(()=>[]);z.pairs.forEach((x,k)=>{M[x.i][x.j]=s[k];});
  const xi=Q.findIndex(z=>z.x),main=Q.map((z,i)=>i).filter(i=>!Q[i].x),add=j=>(xi>=0?CFG.W.x*M[xi][j]:0)+CFG.W.lex*C[j].v;
  const top=f=>{let b=0,bv=-1e9;C.forEach((x,j)=>{const v=f(j);if(v>bv){bv=v;b=j;}});return b;};
  if(!main.some(i=>Q[i].part)){
    const f=j=>Math.max(...main.map(i=>M[i][j])),b=top(j=>f(j)+add(j)),v=Math.max(f(b),xi>=0?M[xi][b]:-99);
    return {hits:toHit(extra(R,C[b].u,P,R.o,3),v,v>=0),raw:v,u:C[b].u};
  }
  const S=[];let v=-99;main.map(i=>{const b=top(j=>M[i][j]+add(j));return [b,M[i][b]];}).sort((a,b)=>b[1]-a[1]).forEach(([b,m],k)=>{if((!k||m>=-2)&&!S.includes(C[b].u))S.push(C[b].u);v=Math.max(v,m);});
  const n=p=>S.filter(u=>u.p===p).length,p0=S.map(u=>u.p).sort((a,b)=>n(b)-n(a))[0],same=S.filter(u=>u.p===p0);
  return {hits:toHit(same.length>1?same:S.slice(0,3),v,v>=0),raw:v,u:S[0]};
}

/* ───────── 5. Vérification par Gemini (clé de l'utilisateur, seulement s'il l'a activée) ─────────
   Un seul envoi pour plusieurs questions : petit cours = toutes ses lignes numérotées ; gros cours = les lignes candidates de chaque question. */
function llmPrompt(qs,segs,opt){
  const o=units(segs),all=o.U.filter(u=>!u.rep&&!u.nc0&&(!opt||!opt.ok||opt.ok(u.p))),len=all.reduce((a,u)=>a+Math.min(420,(u.rt||u.t).length)+12,0),set=new Set();
  if(len<=70000&&!(opt&&opt.small))all.forEach(u=>set.add(u));
  else qs.forEach(q=>{const pg=opt&&opt.pagesOf&&opt.pagesOf(q),R=rank(q,segs,{ok:opt&&opt.ok,pages:pg&&pg.length?pg:null});R.slice(0,opt&&opt.small?18:pg&&pg.length?40:26).forEach(x=>{set.add(x.u);if(!(opt&&opt.small))[-1,1].forEach(d=>{const v=o.U[x.u.n+d];if(v&&v.p===x.u.p&&!v.rep)set.add(v);});});});
  const L=[...set].sort((a,b)=>a.n-b.n);let p=0,sec='';const body=L.map(u=>{let h='';if(u.p!==p){p=u.p;sec='';h+='\n## Page '+p+(u.title?' : '+u.title:'')+'\n';}if(u.sec&&u.sec!==sec){sec=u.sec;h+='# '+sec+'\n';}return h+u.n+'| '+(u.rt||u.t).slice(0,420);}).join('\n');
  const Q=qs.map((q,i)=>{const P=parts(q);return `Q${i+1}. ${P.text}\n${(q.answers||[]).map((a,k)=>(k===q.correct?'[BONNE] ':'- ')+strip(a)).join('\n')}${P.expl?'\nExplication : '+P.expl.slice(0,400):''}`;}).join('\n\n');
  return {sys:'Tu retrouves dans un cours la ligne exacte qui permet de répondre à une question. Tu réponds uniquement en JSON.',
    text:`COURS (chaque ligne est numérotée « numéro| texte » ; une ligne de tableau contient les titres de ses colonnes) :\n${body}\n\nQUESTIONS (la bonne réponse est marquée [BONNE]) :\n${Q}\n\nPour chaque question, donne le ou les numéros des lignes du cours qui PROUVENT la bonne réponse.\nRègles :\n- la ligne doit contenir l’information demandée, pas seulement parler du même sujet ;\n- le moins de lignes possible : 1 en général, 2 ou 3 si la réponse a plusieurs morceaux ;\n- si l’information est dans un tableau, choisis la ligne du tableau ;\n- question à la négative (« cuál NO », « señale la falsa ») : les lignes qui montrent que les autres sont vraies, ou que celle-ci est fausse ;\n- si le cours ne contient pas la réponse, liste vide.\nRéponse : {"r":[{"q":1,"l":[12]},{"q":2,"l":[]}]}`,o};
}
/* v207 : Gemini, sinon Groq (gratuits, clé de l'utilisateur). Groq accepte des envois plus courts : moins de questions à la fois (kc-study.js) et lignes candidates seulement */
async function llm(qs,segs,opt){
  const G=opt&&opt.engine==='groq',p=llmPrompt(qs,segs,Object.assign({small:G},opt));
  if(!G)return llmRead(await window.KAI.ask({system:p.sys,contents:[{role:'user',parts:[{text:p.text}]}],json:true,temperature:0,signal:opt&&opt.signal}),qs,segs);
  const t=await window.KFAST.groq({system:p.sys,msgs:[{role:'user',text:p.text}],maxTokens:900,signal:opt&&opt.signal}),m=String(t).match(/[\[{][\s\S]*[\]}]/);
  if(!m)throw new Error('réponse illisible');return llmRead(JSON.parse(m[0]),qs,segs);
}
function llmRead(j,qs,segs){
  const o=units(segs),out=new Map(),A=Array.isArray(j)?j:(j&&(j.r||j.questions))||[];
  A.forEach(x=>{const i=+String(x&&x.q).replace(/\D/g,'')-1,q=qs[i];if(!q||!Array.isArray(x.l))return;const S=[...new Set(x.l.map(n=>o.U[+n]).filter(Boolean))].slice(0,4);out.set(q.id,S.length?{hits:toHit(S,1,true),raw:9}:{hits:[],none:true});});
  return out;
}
/* v202 : pages à lire en image pour cette question : peu de texte, mais ce texte parle du sujet (« IU complicada » + une photo de liste) */
function imgPages(q,segs,opt){
  const o=units(segs),L=lexOf(o),P=parts(q),w=words(P,o),by=new Map();
  pool(o,opt).forEach(u=>{if(u.rep)return;let b=by.get(u.p);if(!b)by.set(u.p,b=new Set());L.D[u.n].W.forEach(z=>b.add(z));L.D[u.n].T.forEach(z=>b.add(z));});
  const out=[];by.forEach((W,p)=>{if(W.size>70)return;let hit=0,all=0;W.forEach(z=>{const i=L.idf(z);all+=i;if(w.W.has(z)&&!FILL6.has(z))hit+=i*Math.min(1,w.W.get(z));});if(hit>0)out.push({p,v:hit*hit/(all+12)});});
  return out.sort((a,b)=>b.v-a.v).map(x=>x.p);
}
/* ───────── 6. v207 : la réponse est-elle vraiment écrite là ? les pages de l'annale sont-elles celles de CE cours ? ───────── */
/* part des mots propres à la bonne réponse (absents de la question) présents dans ces mots ; null = rien à vérifier (question négative, réponse sans mot propre) */
function own(R){const L=lexOf(R.o);return R.P.mode==='un'?[...R.w.A].filter(x=>!R.w.Q.has(x)&&!FILL6.has(x)):[];}
function proof(R,us){
  const L=lexOf(R.o),A=own(R);if(!A.length)return null;let c=0,t=0;
  A.forEach(x=>{const i=L.has(x)?L.idf(x):6;t+=i;if(us.some(u=>{const d=L.D[u.n];return d.W.has(x)||d.C.has(x)||d.T.has(x);}))c+=i;});return t?c/t:null;
}
/* L'annale a pu être faite avec une AUTRE version du cours (plusieurs diapos par feuille…) : ses « p. 1 » ne veulent alors rien dire ici.
   Pour chaque question on regarde si la page annoncée parle de la bonne réponse, et on compare avec la page d'une autre question prise au hasard.
   → {ok, a, b, n} ; ok:false = numéros à ignorer. Il faut 12 questions au moins. */
/* part des mots de l'annale que le cours connaît (0 à 1) : < .3 = pas la même langue */
function known(qs,segs){const L=lexOf(units(segs));let k=0,n=0;qs.slice(0,300).forEach(q=>{const P=parts(q);[...new Set(tk(P.ans+' '+P.text))].forEach(x=>{if(FILL6.has(x))return;n++;if(L.has(x))k++;});});return n?k/n:1;}
function pagesOk(qs,segs,pagesOf){
  const o=units(segs),L=lexOf(o),bag=new Map(),B=p=>{let S=bag.get(p);if(!S){S=new Set();o.U.forEach(u=>{if(u.p===p&&!u.rep)L.D[u.n].W.forEach(z=>S.add(z));});bag.set(p,S);}return S;},X=[];let kn=0,al=0;
  qs.forEach(q=>{const pg=pagesOf(q);if(!pg||!pg.length)return;const P=parts(q);if(P.mode!=='un')return;const w0=[...new Set(tk(P.ans+' '+P.text))].filter(x=>!FILL6.has(x)),w=w0.filter(x=>L.has(x));kn+=w.length;al+=w0.length;if(w.length>1&&B(pg[0]).size>5)X.push({w,p:pg[0]});});
  if(X.length<12||kn<al*.3)return {ok:true,n:X.length,few:true};   /* trop peu de questions, ou cours dans une autre langue que l'annale : on ne peut pas juger */
  const cov=(w,p)=>{const S=B(p);let c=0,t=0;w.forEach(x=>{const i=L.idf(x);t+=i;if(S.has(x))c+=i;});return t?c/t:0;};
  let a=0,b=0,k=0;X.forEach((x,i)=>{a+=cov(x.w,x.p);[7,13,29].forEach(j=>{const y=X[(i*j+j)%X.length];if(y.p!==x.p){b+=cov(x.w,y.p);k++;}});});
  a/=X.length;b=k?b/k:0;return {ok:a>=.25&&a>=b*2.2||a>=.45,a,b,n:X.length};
}
window.KREF={proof,own,pagesOk,known,imgPages,feats,lexOf,drop:segs=>MEM.delete(segs),llm,llmPrompt,llmRead,units,rank,pick,prep,decide,utext,queries,parts,toHit,pageUnits,CFG,isC,textOf:h=>h.us.map(u=>u.t).join(' / ')};
})();
