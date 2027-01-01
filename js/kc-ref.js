/* =========================================================
   kc-ref.js — City Work v200 (24 déc. 2026), v218 (27 déc. 2026 : une preuve par réponse) : retrouver dans le cours les lignes qui répondent à une question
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
   KREF.pagesPick(q, segs, pages, {ok}) v234 : plusieurs pages écrites dans l'annale → la ligne de chacune, ou rien
   KREF.proofs(q, segs, {pages})  v218 : où ces pages parlent de CHAQUE réponse (A, B, C, D)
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
  const A=[];list.forEach(s=>{if(s.user||s.hl||s.pg||s.wide||s.num||!s.r||!s.t)return;const T=E().rectTexts(s);s.r.forEach((r,i)=>{const t=String(T[i]||'').trim();if(t)A.push({s,i,t,x0:r[0],y0:r[1],x1:r[2],y1:r[3],h:r[3]-r[1]});});});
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
      const cells=r.c.map(c=>({t:plain(c.t),j:colI(c),a:c.a,hd:isH&&colI(c)?HD[colI(c)]||'':'',w:G.filter(g=>ov(g,c)>Math.min(.03,(g.x1-g.x0)*.4)).length>1}));
      if(k===0&&isH){const u=mk(p,r.a,cells.map(c=>c.t).join(' | '),sec,title,'th',r);out.push(u);return;}
      const txt=cells.map(c=>(HD[c.j]&&c.j&&!c.w?HD[c.j]+': ':'')+c.t).join(' | ');
      const u=mk(p,r.a,cells.map(c=>c.t).join(' | '),sec,title,'r',r);u.rt=txt;u.hdr=Object.values(HD).join(' ');u.cells=cells;u.tb=p+'.'+n;u.nc=G.length;out.push(u);
    });
  });
  numUnits(p,list,A,out,title,H);romUnits(p,list,A,out,title,H);
  out.sort((a,b)=>a.y-b.y||a.x-b.x);
  return out;
}
/* v220 : un chiffre écrit seul (« 50-60% » en gros, s.num) + l'étiquette qu'il chiffre → une unité « 50-60% · Institucionalizados : En pacientes que residen… ».
   Étiquette : sur la même ligne (« Tasa de éxitos   60-90 % »), sinon juste en dessous, sinon juste au-dessus. Surlignés : le chiffre et son étiquette. */
function numUnits(p,list,A,out,title,H){
  const N=list.filter(s=>s.num&&!s.rom&&!s.user&&s.r&&s.r[0]).map(s=>({s,i:0,t:String(s.t).trim(),x0:s.r[0][0],y0:s.r[0][1],x1:s.r[0][2],y1:s.r[0][3],h:s.r[0][3]-s.r[0][1]}));
  N.forEach(n=>{
    const mid=(n.y0+n.y1)/2,big=n.h>H*1.25,free=l=>!N.some(o=>o!==n&&ov(o,l)>0&&(l.y0>n.y0?o.y0>n.y0+n.h*.4&&o.y0<l.y0:o.y0<n.y0-n.h*.4&&o.y0>l.y0));
    const row=()=>{const L=A.filter(l=>Math.abs((l.y0+l.y1)/2-mid)<Math.min(l.h,n.h)*.55);const le=L.filter(l=>l.x1<=n.x0+.01).sort((a,b)=>b.x1-a.x1)[0],ri=L.filter(l=>l.x0>=n.x1-.01).sort((a,b)=>a.x0-b.x0)[0];return le&&n.x0-le.x1<.4?le:ri&&ri.x0-n.x1<.12?ri:null;};
    const dn=()=>A.filter(l=>l.y0>=n.y0+n.h*.5&&l.y0-n.y1<Math.max(n.h,l.h)*1.7&&ov(l,n)>Math.min(l.x1-l.x0,n.x1-n.x0)*.35&&free(l)).sort((a,b)=>a.y0-b.y0)[0];
    const up=()=>A.filter(l=>l.y1<=n.y1-n.h*.5&&n.y0-l.y1<Math.max(n.h,l.h)*1.7&&ov(l,n)>Math.min(l.x1-l.x0,n.x1-n.x0)*.35&&free(l)).sort((a,b)=>b.y0-a.y0)[0];
    const l0=big?dn()||row()||up():row()||dn()||up();if(!l0)return;
    const near=a=>a.y0>l0.y0,T=[l0],D=[];   /* étiquette sur 2 lignes, puis la petite phrase dessous (contexte) */
    if(l0.y0>n.y0+n.h*.5){let e=l0;A.filter(l=>near(l)&&ov(l,l0)>0&&Math.abs((l.x0+l.x1)/2-(l0.x0+l0.x1)/2)<.05).sort((a,b)=>a.y0-b.y0).forEach(l=>{if(T.length+D.length>4||l.y0-e.y1>l.h*1.5||l.y0<e.y0||!free(l))return;if(!D.length&&T.length<3&&Math.abs(l.h-l0.h)<l0.h*.06&&l.y0-e.y1<l.h*.5)T.push(l);else D.push(l);e=l;});}
    const lab=joinT(T.map(l=>l.t)),first=T[0].x1<=n.x0+.01||T[0].y0<n.y0-n.h*.4,u=mk(p,first?T.concat(n):[n].concat(T),(first?lab.replace(/:$/,'')+': '+n.t:n.t+' '+lab)+(D.length?' ('+joinT(D.map(l=>l.t))+')':''),'',title,'s',{y0:Math.min(n.y0,l0.y0),x0:Math.min(n.x0,l0.x0)});
    u.num=1;out.push(u);
  });
}
/* v224 : tableau « Grado | Descripción » dont la 1re colonne n'a que des chiffres romains (s.rom, cours-annales.js) → une unité par ligne : « Grado IV: Prolapso total fuera del plano vulvar (grave) ».
   Le texte à droite est coupé en cases (blancs) ; chaque case va au chiffre le plus proche en hauteur. */
function romUnits(p,list,A,out,title,H){
  const N=list.filter(s=>s.rom&&!s.user&&s.r&&s.r[0]).map(s=>({s,i:0,hy:s.hy||0,t:String(s.t).trim(),x0:s.r[0][0],y0:s.r[0][1],x1:s.r[0][2],y1:s.r[0][3],h:s.r[0][3]-s.r[0][1]}));if(N.length<2)return;
  const C=[];N.forEach(n=>{const c=C.find(c=>Math.abs((c[0].x0+c[0].x1-n.x0-n.x1)/2)<.03);if(c)c.push(n);else C.push([n]);});
  C.forEach(c=>{if(c.length<2)return;c.sort((a,b)=>a.y0-b.y0);
    const gap=med(c.slice(1).map((n,i)=>n.y0-c[i].y0)),nx=Math.min(1,...C.filter(d=>d!==c&&d[0].x0>c[0].x1).map(d=>d[0].x0)),y0=c[0].y0-gap*.5,y1=c[c.length-1].y1+gap*.8;
    const L=A.filter(l=>l.x0>=c[0].x1-.004&&l.x0<nx&&l.y1>y0&&l.y0<y1&&!(c[0].hy&&(l.y0+l.y1)/2<c[0].hy));if(!L.length)return;
    const cols=[];L.slice().sort((a,b)=>a.x0-b.x0).forEach(l=>{const k=cols.find(k=>Math.min(k.x1,l.x1)-Math.max(k.x0,l.x0)>.002);if(k){k.x1=Math.max(k.x1,l.x1);k.a.push(l);}else cols.push({x0:l.x0,x1:l.x1,a:[l]});});
    if(cols[0].x0-c[0].x1>.22)return;                      /* trop loin : les chiffres d'un dessin, pas la 1re case d'une ligne */
    const G=new Map(c.map(n=>[n,[]]));
    cols.forEach(k=>{const B=[];k.a.sort((a,b)=>a.y0-b.y0).forEach(l=>{const b=B[B.length-1];if(b&&l.y0-b.y1<l.h*.55){b.a.push(l);b.y1=l.y1;}else B.push({a:[l],y0:l.y0,y1:l.y1});});
      const mid=n=>(n.y0+n.y1)/2,to=(y)=>c.reduce((b,n)=>Math.abs(mid(n)-y)<Math.abs(mid(b)-y)?n:b,c[0]);
      if(B.length>=c.length-1)B.forEach(b=>{const n=c.find(n=>mid(n)>=b.y0&&mid(n)<=b.y1)||to((b.y0+b.y1)/2);if(Math.abs(mid(n)-(b.y0+b.y1)/2)<gap*.75)G.get(n).push(...b.a);});
      else k.a.forEach(l=>{const n=c.filter(n=>n.y0<=l.y0+l.h*.5).pop();if(n&&l.y0-n.y0<gap*1.6)G.get(n).push(l);});});   /* lignes serrées : la case commence en face du chiffre */
    G.forEach((a,n)=>{if(!a.length)return;const s=a.slice().sort((x,y)=>cols.findIndex(k=>k.a.includes(x))-cols.findIndex(k=>k.a.includes(y))||x.y0-y.y0),t=joinT(s.map(l=>l.t));if(t.replace(/[^a-zA-ZÀ-ÿ]/g,'').length<6)return;
      const u=mk(p,[n].concat(s),(n.s.hc?n.s.hc+' ':'')+n.t.replace(/[().:\]]/g,'')+': '+t,'',title,'s',{y0:Math.min(n.y0,...s.map(l=>l.y0)),x0:n.x0});u.num=1;u.rom=1;out.push(u);});});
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
      const prev=cur&&cur.t,fresh=i>0||!cur||BUL.test(l.t)&&!i||/[.!?]\)?$/.test(prev)&&UP.test(t)||UP.test(t)&&li&&!i&&(isO(l)&&L[li-1].t.length<38||L[li-1].x1<Math.max(...L.map(x=>x.x1))*(isO(l)?.93:.72))&&!/[,;:(–-]$|(?<![\wÀ-ÿ])(?:y|e|o|u|de|del|la|el|los|las|en|con|por|para|que|a|al|sin|su|un|una|et|ou|du|des|le|les|and|or|of|the|to|with)$/i.test(prev)
        ||li&&!i&&isO(l)&&/^[A-ZÁÉÍÓÚÑÀÈÊÇ][^.:;]{3,42}:\s\S/.test(t)&&L[li-1].x1<Math.max(...L.map(x=>x.x1))*.93;   /* v232 : « Los núcleos medulares: … » = un nouveau point, même si la fin de la ligne d'avant n'a pas été lue */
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
  /* v234 : diapos plus petites que la feuille : le pied de page (« 2 · PRINCIPALES TRASTORNOS MOTORES », « Universidad… ») est à .85, pas à .9. Même texte, même place exacte, en bas, sur 3 pages ou plus = pied de page */
  const ft=new Map();U.forEach(u=>{if(u.rep||u.y<.8||u.t.length>120||u.k==='r'&&u.cells&&u.cells.length>3)return;const k=u.t.replace(/\d+/g,'').toLowerCase().trim()+'|'+Math.round(u.y*70),a=ft.get(k)||[];a.push(u);ft.set(k,a);});
  ft.forEach(a=>{if(new Set(a.map(u=>u.p)).size>=3)a.forEach(u=>{u.rep=true;});});
  /* le même titre en haut de plusieurs diapos (« POLINEUROPATÍA – Síndrome de Guillain Barré: ») dit le sujet, jamais la réponse */
  const tt=new Map();U.forEach(u=>{if(u.rep||u.y>.3||u.t.length>90||u.k==='r'||u.k==='th')return;const k=u.t.toLowerCase().trim()+'|'+Math.round(u.y*40),a=tt.get(k)||[];a.push(u);tt.set(k,a);});
  tt.forEach(a=>{if(new Set(a.map(u=>u.p)).size>=3)a.forEach(u=>{u.tt=true;});});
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
function tk(t){const r=romTk(t),k=E().toks(t).map(cut6);return (r.length?k.filter(w=>!/^(?:x{0,2}(?:ix|iv|v?i{1,3}|v|x))$/.test(w)):k).concat((String(t||'').match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>'#'+x.replace(',','.')),r);}
/* v224 : chiffres romains. « grado IV », « Grado 4 », « estadio III-IV », une case « II » → @4, @3 @4, @2. Une lettre seule (I, V, X) ne compte qu'après grado / tipo / fase… , dans une suite (« I y II », « I-II ») ou seule dans sa case. */
const RV={I:1,V:5,X:10},rv=s=>{let n=0;for(let i=0;i<s.length;i++)n+=RV[s[i]]<(RV[s[i+1]]||0)?-RV[s[i]]:RV[s[i]];return n;};
const RN='X{0,2}(?:IX|IV|V?I{1,3}|V|X)|XX',RK='(?:[Gg]rad[oe]?|GRADO|[Dd]egr[ée]|[Tt]ipo|TIPO|[Tt]ype|[Ee]stad[ií]o|ESTADIO|[Ss]tade|[Ss]tage|[Ff]ase|FASE|[Pp]hase|[Cc]lasse?|CLASE|[Nn]ivel|[Nn]iveau|[Ll]evel|[Gg]rupo|[Gg]roupe|[Zz]on[ae]|[Cc]ategor[ií]a|[Ff]actor|[Ff]acteur|[Pp]ar(?:es)?|[Nn]ervios?|[Nn]erfs?|NYHA|ASIA)s?';
const RX1=new RegExp('(?<![A-Za-zÀ-ÿ0-9.])(?:'+RN+')(?![A-Za-zÀ-ÿ0-9]|\\.[A-Za-z])','g'),RX2=new RegExp('^\\s*[(]?(?:'+RN+')[).:]?\\s*(?:$|[|:])'),RX3=new RegExp('(?:^|[^A-Za-zÀ-ÿ])'+RK+'\\s*$'),RX4=new RegExp('(?:^|[^A-Za-zÀ-ÿ])'+RK+'\\s+(\\d)(?:\\s?(?:[-–/,]|y|e|et|and)\\s?(\\d))?(?![\\d.,%]*\\d)(?!\\s?(?:%|º|°|ml|cm|mm|kg|min|h\\b))','g');
function romTk(t){
  t=String(t||'');const out=new Set();let m;
  if(/[IVX]/.test(t)){const L=[];RX1.lastIndex=0;while((m=RX1.exec(t)))L.push({s:m[0],a:m.index,b:m.index+m[0].length});
    const alone=RX2.test(t);let ok=false;
    L.forEach((x,i)=>{const pr=L[i-1],near=(p,q)=>p&&q&&/^\s?(?:[-–\/,]|,?\s?(?:y|e|et|o|u|ou|a|à|and|or|to))\s?$/.test(t.slice(p.b,q.a));
      const key=RX3.test(t.slice(Math.max(0,x.a-14),x.a)),ch=near(pr,x);ok=key||ch&&ok;
      if(x.s.length>1||ok||alone&&!i||near(x,L[i+1])&&L[i+1].s.length>1||ch&&pr.s.length>1)out.add('@'+rv(x.s));});}
  RX4.lastIndex=0;while((m=RX4.exec(t))){out.add('@'+(+m[1]));if(m[2])out.add('@'+(+m[2]));}
  return [...out];
}
const FILL6=new Set([...FILL].map(w=>E&&w).map(cut6));
/* v202 : mots composés : « vesicoesfinteriana » compte aussi pour « vesical » et « esfínter », « neuromuscular » pour « muscular » (seulement si ces mots existent dans le cours) */
function compound(U,D){
  const V=new Map(),P5=new Map();D.forEach(d=>d.W.forEach(w=>V.set(w,(V.get(w)||0)+1)));V.forEach((n,w)=>{if(w.length<5)return;const k=w.slice(0,5),b=P5.get(k);if(!b||V.get(b)<n)P5.set(k,w);});
  const memo=new Map(),cut=x=>{if(memo.has(x))return memo.get(x);const r=[];for(let i=5;i<=x.length-6;i++){if(x[i-1]!=='o')continue;const t=x.slice(i,i+6),h=P5.get(x.slice(0,i-1).slice(0,5));if(V.has(t)&&V.get(t)>1&&i>=5){r.push(t);if(h&&i-1>=5&&h!==cut6(x))r.push(h);break;}}memo.set(x,r);return r;};
  U.forEach((u,i)=>{(fd(u.t).match(/[a-zñ]{11,}/g)||[]).forEach(x=>cut(x).forEach(t=>D[i].W.add(t)));});
}
/* v218 : abréviations. Le cours les explique lui-même (« tracto urinario superior (TUS) », « TUS: tracto… ») ; les plus courantes sont connues d'avance.
   Une ligne qui dit « Dilatación del TUS » compte alors aussi pour « tracto urinario superior », et l'inverse. */
const AB0={acv:'accidente cerebrovascular ictus',avc:'accident vasculaire cerebral ictus',iu:'incontinencia urinaria',iue:'incontinencia urinaria esfuerzo',iuu:'incontinencia urinaria urgencia',tui:'tracto urinario inferior',tus:'tracto urinario superior',itu:'infeccion tracto urinario',snc:'sistema nervioso central',snp:'sistema nervioso periferico',sna:'sistema nervioso autonomo',hta:'hipertension arterial',em:'esclerosis multiple',ela:'esclerosis lateral amiotrofica',tce:'traumatismo craneoencefalico',epoc:'enfermedad pulmonar obstructiva cronica',bpco:'broncopneumopathie chronique obstructive',lcr:'liquido cefalorraquideo',hbp:'hiperplasia benigna prostata',svh:'vejiga hiperactiva',vha:'vejiga hiperactiva',imc:'indice masa corporal',ic:'insuficiencia cardiaca',dm:'diabetes mellitus',tep:'tromboembolismo pulmonar',tvp:'trombosis venosa profunda',iam:'infarto agudo miocardio',msi:'miembro superior izquierdo',msd:'miembro superior derecho',mmii:'miembros inferiores',mmss:'miembros superiores',avd:'actividades vida diaria',aines:'antiinflamatorios no esteroideos',ains:'anti inflammatoires non steroidiens',lca:'ligamento cruzado anterior',lcp:'ligamento cruzado posterior',rmn:'resonancia magnetica',irm:'imagerie resonance magnetique',tac:'tomografia computarizada',emg:'electromiografia'};
const RXA=/\b[A-ZÁÉÍÓÚÑ]{2,6}s?\b/g;
function abbr(U){
  const M=new Map(Object.entries(AB0)),n0=new Set(),put=(k,words)=>{   /* « … tracto urinario superior (TUS » : les initiales des derniers mots donnent l'abréviation */
    const W=words.filter(Boolean),K=fd(k);if(n0.has(K))return;for(let a=Math.min(W.length,K.length+4);a>=2;a--){const L=W.slice(-a),I=L.filter(w=>!/^(?:de|del|la|el|los|las|du|des|le|les|et|y|a|al|of|the|and|en|por|con|d|l)$/.test(w));if(I.length>=2&&I.map(w=>w[0]).join('')===K){n0.add(K);M.set(K,I.join(' '));return;}}};
  U.forEach(u=>{let m;const t=u.t,r1=/((?:[A-Za-zÀ-ÿ-]+\s+){2,9})\(\s*([A-ZÁÉÍÓÚÑ]{2,6})s?\s*[),;]/g;while((m=r1.exec(t)))put(m[2],fd(m[1]).split(/[\s-]+/));
    const r2=/\b([A-ZÁÉÍÓÚÑ]{2,6})\s*(?:\(|[:=–-]\s)\s*((?:[A-Za-zÀ-ÿ-]+[\s)]*){2,8})/g;while((m=r2.exec(t))){const W=fd(m[2]).split(/[^a-zñ]+/).filter(Boolean);for(let a=2;a<=W.length;a++){const b=n0.size;put(m[1],W.slice(0,a));if(n0.size>b)break;}}});
  return M;
}
function abTk(t,M){const out=[];(String(t||'').match(RXA)||[]).forEach(a=>{const x=M.get(fd(a).replace(/s$/,''))||M.get(fd(a));if(x)out.push(...tk(x));});return out;}
function lexOf(o){
  if(o.lex)return o.lex;
  const ab=o.ab=abbr(o.U),df=new Map(),D=o.U.map(u=>{const W=new Set(tk(u.t));abTk(u.t,ab).forEach(x=>W.add(x));const C=new Set(tk(u.sec+' '+(u.hdr||''))),T=new Set(tk(u.title)),F=u.cells?new Set(tk(u.cells[0].t)):null;return {W,C,T,F};});
  compound(o.U,D);D.forEach(d=>d.W.forEach(w=>df.set(w,(df.get(w)||0)+1)));
  const N=o.U.length;return o.lex={D,idf:w=>{const n=df.get(w)||0;return Math.log(1+(N-n+.5)/(n+.5));},has:w=>df.has(w)};
}
const META=/^(todas|todos|ninguna|ninguno|ambas|las dos|toutes|tous|aucune?|all|none|both)\b|todas (las|son)|anteriores|son correctas|\b[a-d] [yet]{1,2} [a-d]\b/i;
const strip=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
/* question à la négative : « señale la FALSA », « ¿cuál NO es… », « excepto ». « micción no coordinada » n'en est pas une. */
/* v218 : « la INCORRECTA » en majuscules aussi */
const NEG3=/\b(?:falsa|falso|falsas|incorrect[ao]s?|err[oó]ne[ao]s?|excepto|fausses?|incorrectes?|erron[ée]es?|except)(?![a-zà-ÿ])/i;
const NEG=/\bNO\b|\b(?:falsa|falso|falsas|incorrecta|incorrecto|err[oó]nea|err[oó]neo|equivocada|excepto|salvo|fausse|faux|incorrecte|erron[ée]e|sauf|except|false|wrong)\b/,NEG2=/(?:cu[aá]l(?:es)?|qu[eé]|quel(?:le)?s?|which)(?![a-zà-ÿ])[^?]{0,70}?\s(?:no|ne|n['’]|not)\s?(?:es|son|ser[ií]an?|se|pertenecen?|corresponden?|forman?|hacen?|est[aá]n?|suelen?|producen?|causan?|pueden?|hay|aparecer?n?|presentan?|influyen?|tienen?|deben?|deber[ií]an?|est|sont|fait|a|is|are)(?![a-zà-ÿ])/i;   /* v231 : « ¿Qué no es… » aussi (é n'est pas une lettre pour \b) */
function parts(q){
  const ans=(q.answers||[]).map(strip),c=q.correct==null?-1:q.correct,text=strip(q.text!=null?q.text:q.question),ca=c>=0?ans[c]||'':'',wrong=ans.filter((a,i)=>i!==c&&a);
  const m=ca.match(/^\(?([a-h])\)?\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?(?:\s*(?:,|y|e|et|and)\s*\(?([a-h])\)?)?\b(?=\s*(?:$|son|sont|are|\)|\.))/i);
  const neg=NEG.test(text.replace(/^\s*[A-ZÁÉÍÓÚÑ\s¿?]{25,}$/,t=>t.toLowerCase()))||NEG3.test(text)||NEG2.test(text);
  let truths,mode='un';
  const two=!m&&c>=0&&pairOf(ca,ans.length);
  if(c<0||!ca){truths=ans.slice(0,1).filter(Boolean);if(ans.length>1)truths=[];mode='q';}
  else if(two){truths=two.map(i=>ans[i]).filter(a=>a&&a!==ca);mode='multi';}
  else if(m){truths=[m[1],m[2],m[3]].filter(Boolean).map(l=>ans[l.toLowerCase().charCodeAt(0)-97]).filter(Boolean);mode='multi';}
  else if(META.test(ca)){truths=/^(?:ninguna|ninguno|aucune?|none)/i.test(ca)?[]:wrong.filter(a=>!META.test(a));mode=truths.length?'multi':'q';}
  else if(neg){truths=wrong.filter(a=>!META.test(a));mode='neg';}
  else truths=[ca];
  return {text,ans:ca,ci:c,all:ans,truths,mode,meta:mode!=='un',expl:strip(q.expl||q.ex||'').replace(/(?:cours|curso|apuntes|diapos?|course)\s*[:(,–—-]?\s*(?:tema\s*\d+\s*,?\s*)?p(?:ages?|[aá]g(?:ina)?s?)?\.?\s*[\d\s,+\/y&et.-]*/gi,' ').trim(),wrong};
}
/* v234 : « Tan solo 1 y 3 son ciertas », « Las respuestas A y C », « 1, 2 et 4 sont vraies » → rangs des réponses citées, sinon null. Il faut un mot qui le dise autour : « 1 y 3 » tout seul peut être un vrai nombre */
const PW1='tan|s[oó]lo|solamente|[uú]nicamente|la|las|el|los|les|le|seules?|seulement|only|respuestas?|opci[oó]n(?:es)?|r[ée]ponses?|afirmaciones|propositions?|answers?|son|sont|are|es|ciert[ao]s?|correct[ao]s?|verdader[ao]s?|v[aá]lid[ao]s?|vraies?|justes?|exactes?|correctes?|correct|true';
const PAIR=new RegExp('^((?:(?:'+PW1+')\\s+)*)\\(?([a-h]|[1-8])\\)?((?:\\s*(?:,|y|e|et|and|&|\\+)\\s*\\(?(?:[a-h]|[1-8])\\)?)+)((?:\\s+(?:'+PW1+'))*)\\s*[.)]*$','i');
function pairOf(t,n){const m=PAIR.exec(t);if(!m||!(m[1].trim()||m[4].trim()))return null;const k=[m[2],...(m[3].match(/(?<![a-z])[a-h](?![a-z])|[1-8]/gi)||[]).filter((x,i,a)=>!/^e$/i.test(x)||i===a.length-1)].map(x=>/\d/.test(x)?+x-1:x.toLowerCase().charCodeAt(0)-97);return k.length>1&&k.every(i=>i>=0&&i<n)?[...new Set(k)]:null;}
/* poids des mots cherchés : bonne réponse 2, question 1, explication 0,8 ; un mot des mauvaises réponses absent ailleurs enlève un peu */
function words(P,o){
  lexOf(o);const tq=t=>tk(t).concat(abTk(t,o.ab)),A=new Set(P.truths.flatMap(tq)),Q=new Set(tq(P.text)),X=new Set(tk(P.expl)),W=new Map(),n=P.truths.length;if(P.mode==='neg')tk(P.ans).forEach(w=>X.add(w));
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
  if(u.k==='h')v*=CFG.h;else if(u.k==='th')v*=.4;else if(u.k==='st')v*=.62;if(u.rep)v*=.1;else if(u.tt)v*=.35;if(u.nc0)v*=.5;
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
/* v225 : étiquette d'un schéma lue dans une image (« Amígdala », « Área de asociación ») : un ou deux mots seuls ne sont jamais LA phrase d'une réponse longue */
const lab=(o,u)=>{if(u._lb==null)u._lb=u.at.length>0&&u.at.every(a=>/^O\d/.test(a.id))&&[...lexOf(o).D[u.n].W].filter(x=>!FILL6.has(x)).length<3;return u._lb;};
const rich=t=>new Set(tk(t).filter(x=>!FILL6.has(x))).size>3;
function rank(q,segs,opt){
  const o=units(segs),L=lexOf(o),P=parts(q),w=words(P,o),lg=P.truths.length>0&&P.truths.every(rich);let tot=0;w.W.forEach((g,x)=>{if(L.has(x)&&(w.A.has(x)||w.Q.has(x)))tot+=L.idf(x)*Math.min(1,g);});
  const R=pool(o,opt).filter(u=>!lg||!lab(o,u)).map(u=>{const s=scoreU(u,L.D[u.n],w,L);return {u,v:s.v,c:tot?s.c/tot:0};}).filter(x=>x.v>0);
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
    if(!t0||t0.u.k!=='r')opt.pages.forEach(p=>{const pl=(o.by.get(p)||[]).filter(s=>!s.user&&!s.hl&&!s.num&&s.t),r=pl.length?E().pinIn(eq,pl,f,P.expl):null;if(!r)return;
      r.ids.forEach((id,k)=>{R.forEach(x=>{if(x.u.p!==p||x.u.rep||x.u.tt)return;const m=x.u.at.filter(a=>a.id===id&&(!r.cut[id]||r.cut[id].includes(a.i))).length;if(m)x.v+=(k?.6:1)*CFG.pin*m/x.u.at.length;});});});}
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
/* v218 : « ¿cuál NO…? », « todas son correctas » : toutes les lignes de la page qui prouvent une réponse (2 au moins), sinon null */
function whole(R,PR,r,S0){
  const L=PR.list.filter(x=>x.p===r.u.p),n=new Set(L.map(x=>x.i)).size;if(!n)return null;const S=[];
  L.forEach(x=>{const u=onlyCells(R.o,x.u,(x.t=R.P.all[x.i]),R.P),k=S.findIndex(y=>y.n===u.n);if(k<0)S.push(u);else if(S[k]!==u)S[k]=x.u;});
  const need=R.P.all.filter((a,i)=>a&&!isMeta(a)&&!(R.P.mode==='neg'&&i===R.P.ci)).length,got=new Set(L.filter(x=>!(R.P.mode==='neg'&&x.ok)).map(x=>x.i)).size;   /* il manque la preuve d'une réponse : la ligne choisie par la recherche reste aussi */
  if(got<need&&S.length<5)S0.forEach(u=>{if(S.length<5&&!S.some(y=>y.n===u.n))S.push(u);});return S;
}
const okTop=x=>isC(x.u)||x.u.k==='h'&&x.u.t.length>14;   /* un titre peut être la réponse (« Infravesicales (obstrucción bilateral) ») s'il gagne malgré sa pénalité */
function pick(q,segs,opt){
  const R=rank(q,segs,opt);let r=R.find(okTop)||R[0];if(!r)return null;const many=R.P.mode==='neg'||R.P.mode==='multi';
  if(many&&r.pr!=null){const p=pageByOpts(R,q);if(p&&p!==r.u.p){const t=R.find(x=>x.u.p===p&&okTop(x));if(t){t.pr=Math.max(t.pr,r.pr*.8);r=t;}}}   /* v218 */
  /* v202 : bonne page, mais la ligne choisie ne contient pas la réponse alors qu'une autre ligne de la même page est la réponse (« Hematuria » dans une liste) → elle */
  if(R.P.mode==='un'&&r.pr!=null){const L=lexOf(R.o),A=[...R.w.A].filter(x=>!R.w.Q.has(x)&&!FILL6.has(x));
    if(A.length&&!A.some(x=>L.D[r.u.n].W.has(x))){const t=R.slice(0,60).find(x=>x.u.p===r.u.p&&isC(x.u)&&!x.ng&&L.D[x.u.n].W.size<=R.w.A.size+1&&A.every(z=>L.D[x.u.n].W.has(z)));if(t){t.pr=Math.max(t.pr,r.pr);t.v=r.v+.001;R.splice(R.indexOf(t),1);R.splice(R.indexOf(r),0,t);r=t;}}}
  let S=extra(R,r.u,R.P,R.o,3),PR=null;
  if(many){PR=proofs(q,segs,{pages:[r.u.p]});const T=whole(R,PR,r,S);if(T)S=T;}
  /* v218 : la ligne choisie ne dit pas la bonne réponse, une autre ligne de la même page la dit → elle passe devant (la première reste) */
  if(R.P.mode==='un'){const X=byOption(R.o,R.P,R.P.all,new Set([r.u.p]))[R.P.ci]||[],a=X[0];if(a&&!S.some(u=>u.n===a.u.n)){const m=Math.max(0,...X.filter(x=>S.some(u=>u.n===x.u.n)).map(x=>x.c));if(a.c-m>=.6&&isC(a.u))S=[onlyCells(R.o,a.u,R.P.ans,R.P)].concat(S.slice(0,1));}}
  const two=R.find(x=>x!==r&&okTop(x)),gap=two?r.v-two.v:1;
  if(!many&&two&&S.length<2&&opt&&opt.pages&&two.u.p===r.u.p&&two.u.k!=='r'&&r.u.k!=='r'&&two.v>=r.v*CFG.two)S.push(two.u);   /* page connue : deux phrases à égalité → les deux */
  if(!many)S=S.map(u=>u.k==='r'?onlyCells(R.o,u,R.P.ans,R.P):u);   /* v232 : seulement la case de la réponse, plus toute la ligne du tableau */
  /* v207 : tableau lu dans une image : ses colonnes sont souvent des listes séparées (« Polaquiuria | Intermitencia ») → seulement les cases qui parlent de la question */
  S.forEach((u,k)=>{const id=[...new Set(u.at.map(a=>a.id))];if(id.length<2||!id.every(i=>/^O\d/.test(i)))return;const A=new Set([...R.w.A].filter(x=>!FILL6.has(x))),Q=new Set([...R.w.Q].filter(x=>!FILL6.has(x)));
    const T=new Map((R.o.by.get(u.p)||[]).map(x=>[x.id,new Set(tk(x.t))])),on=id.filter(i=>[...(T.get(i)||[])].some(z=>A.has(z)||A.has(z.slice(0,5))||[...A].some(y=>y.length>5&&z.length>5&&y.slice(0,6)===z.slice(0,6))));if(!on.length)return;
    const kp=new Set(on.concat(id.filter(i=>[...(T.get(i)||[])].some(z=>Q.has(z)))));if(kp.size<id.length)S[k]=Object.assign(Object.create(u),{at:u.at.filter(a=>kp.has(a.id))});});
  return {hits:toHit(S,r.v,r.pr!=null?r.pr>=.45||!!PR&&new Set(PR.list.filter(x=>!x.ok).map(x=>x.i)).size>=3:r.c>=.3&&gap>.04),R,gap,c:Math.max(r.c,R.c0||0),ev:proof(R,S),pn:PR?PR.list.length:0};
}

/* v234 : la ligne trouvée mérite-t-elle d'être montrée ? Avant : « au moins 12 % des mots de la question » → un long cas clinique (« Varón de 85 años, consulta traído por… ») n'en atteignait jamais autant,
   et la bonne ligne (« 1) Enfermedad de Alzheimer ») était trouvée puis jetée : 62 questions sur 337 de l'annale de neuro sans aucune ligne. Maintenant : elle dit la réponse, ou parle assez de la question. paged = page écrite dans l'annale */
function good(r,paged){
  if(!r||!r.hits.length)return false;const us=r.hits[0].us,L=lexOf(r.R.o);if(us.every(u=>u.rep||u.tt))return false;if(r.c>=.12||paged&&r.pn)return true;   /* pn : « laquelle est fausse ? », la page parle d'au moins une des réponses */
  const n=Math.max(...us.map(u=>L.D[u.n].W.size));if(r.ev!=null&&r.ev>=(paged?.3:.5))return r.c>=(paged?0:.05);
  return !!paged&&n>=4&&r.c>=.05&&(r.ev==null||r.ev>=.12||r.c>=.09);
}
/* v234 : l'annale cite 1 à 4 pages (« Cours : p. 205, 217 ») → [{p, h, sure, c, ev, more}], la page qui prouve la réponse d'abord.
   Avant : chaque page recevait SA meilleure ligne, même si elle ne prouvait rien (« 2 · PRINCIPALES TRASTORNOS MOTORES » en jaune avec la lettre B).
   Maintenant : les pages sont lues ensemble ; une autre page n'est surlignée que si elle dit aussi la réponse, ou le morceau qui manque (p. 609 « contralateral » + p. 621 « Espasticidad ») ; sinon h = null (on l'ouvre sans rien surligner).
   more = une page du même thème, pas citée, où UNE ligne dit toute la réponse alors que les pages citées n'en disent qu'un bout : proposée en plus, jamais à leur place. */
function pagesPick(q,segs,pages,opt){
  const P=parts(q),o=units(segs),L=lexOf(o),M=con(),un=P.mode==='un',all=[...new Set(pages)].slice(0,4);
  const X=all.map(p=>{const r=pick(q,segs,{pages:[p]}),k=good(r,true);return {p,r:k?r:null,h:k?r.hits[0]:null,sure:!!(k&&r.hits[0].sure),c:k?r.c:0,ev:k&&r.ev!=null?r.ev:0};}).map((x,i)=>Object.assign(x,{i}));
  if(!X.some(x=>x.h))return X;
  let m=null;if(X.length>1){const j=pick(q,segs,{pages:all});m=j&&X.find(x=>x.p===j.hits[0].p&&x.h);}
  if(!m)m=X.filter(x=>x.h).sort((a,b)=>b.ev-a.ev||b.c-a.c)[0];
  const A=un?own(m.r.R):[],f=x=>L.has(x)?L.idf(x):6,say=(us,x)=>us.some(u=>L.D[u.n].W.has(x)),sum=B=>B.reduce((a,x)=>a+f(x),0);
  /* une page qui dit nettement plus la réponse que celle choisie passe devant */
  if(A.length){const d=x=>sum(A.filter(z=>say(x.h.us,z)))/sum(A),b=X.filter(x=>x.h).sort((a,b)=>d(b)-d(a))[0];if(b!==m&&d(b)-d(m)>=.45)m=b;}
  if(un&&A.length){
    let miss=A.filter(x=>!say(m.h.us,x));
    X.forEach(x=>{if(x===m||!x.h)return;const has=A.filter(z=>say(x.h.us,z));if(sum(has)/sum(A)>=.5&&x.ev>=m.ev-.2){miss=miss.filter(z=>!has.includes(z));return;}
      x.h=null;x.sure=false;if(!miss.length)return;let b=null;   /* le morceau qui manque, dans la ligne la plus courte (un titre d'encadré compte) */
      o.U.forEach(u=>{if(u.p!==x.p||u.rep||u.nc0)return;const k=miss.filter(z=>L.D[u.n].W.has(z));if(!k.length||sum(k)/sum(miss)<.6)return;const n=L.D[u.n].W.size;if(n<=14&&(!b||k.length>b.k.length||k.length===b.k.length&&n<b.n))b={u,k,n};});
      if(!b)return;const S=new Map((o.by.get(x.p)||[]).map(s=>[s.id,new Set(tk(s.t))])),at=b.u.at.filter(a=>b.k.some(z=>(S.get(a.id)||new Set()).has(z))),u=at.length?Object.assign(Object.create(b.u),{at}):b.u;
      x.h=toHit([u],1,false)[0];miss=miss.filter(z=>!b.k.includes(z));});
  }else X.forEach(x=>{if(x!==m&&x.h&&x.c<m.c*.6&&!x.sure){x.h=null;}});
  const out=[m,...X.filter(x=>x!==m&&x.h),...X.filter(x=>x!==m&&!x.h)];
  if(A.length&&opt&&opt.ok&&sum(A.filter(x=>say(m.h.us,x)))/sum(A)<.6){
    const Q=[...m.r.R.w.Q].filter(x=>!FILL6.has(x)),cov=us=>Q.reduce((a,x)=>a+(us.some(u=>{const d=L.D[u.n],k=conU(o,u.n);return d.W.has(x)||d.C.has(x)||d.T.has(x)||(M.get(x)||[]).some(i=>k.W.has(i)||k.C.has(i));})?f(x):0),0);
    const t=pick(q,segs,{ok:opt.ok}),h=t&&t.hits[0];if(h&&!all.includes(h.p)&&h.us.some(u=>L.D[u.n].W.size>=5&&!u.nc0&&!u.tt)&&sum(A.filter(x=>say(h.us,x)))/sum(A)>=.8&&cov(h.us)>=cov(m.h.us)*.75)out.push({p:h.p,h,sure:false,c:t.c,ev:t.ev,more:true});}
  return out;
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
  return {R,Q,C,q,segs,pairs:Q.flatMap((z,i)=>C.map((x,j)=>({a:z.t,b:utext(x.u),i,j})))};
}
function decide(z,s){
  const {R,Q,C}=z,P=R.P,M=Q.map(()=>[]);z.pairs.forEach((x,k)=>{M[x.i][x.j]=s[k];});
  const xi=Q.findIndex(z=>z.x),main=Q.map((z,i)=>i).filter(i=>!Q[i].x),add=j=>(xi>=0?CFG.W.x*M[xi][j]:0)+CFG.W.lex*C[j].v;
  const all=(S,p)=>(P.mode==='neg'||P.mode==='multi')&&z.q&&whole(R,proofs(z.q,z.segs,{pages:[p]}),{u:{p}},S)||S;   /* v218 : une ligne par réponse prouvée, comme pick */
  const top=f=>{let b=0,bv=-1e9;C.forEach((x,j)=>{const v=f(j);if(v>bv){bv=v;b=j;}});return b;};
  if(!main.some(i=>Q[i].part)){
    const f=j=>Math.max(...main.map(i=>M[i][j])),b=top(j=>f(j)+add(j)),v=Math.max(f(b),xi>=0?M[xi][b]:-99);
    return {hits:toHit(all(extra(R,C[b].u,P,R.o,3),C[b].u.p),v,v>=0),raw:v,u:C[b].u};
  }
  const S=[];let v=-99;main.map(i=>{const b=top(j=>M[i][j]+add(j));return [b,M[i][b]];}).sort((a,b)=>b[1]-a[1]).forEach(([b,m],k)=>{if((!k||m>=-2)&&!S.includes(C[b].u))S.push(C[b].u);v=Math.max(v,m);});
  const n=p=>S.filter(u=>u.p===p).length,p0=S.map(u=>u.p).sort((a,b)=>n(b)-n(a))[0],same=S.filter(u=>u.p===p0);
  return {hits:toHit(all(same.length>1?same:S.slice(0,3),p0),v,v>=0),raw:v,u:S[0]};
}

/* ───────── 5. Vérification par une vraie IA (Gemini ou Groq, avec la clé gratuite de l'utilisateur), seulement s'il l'a activée ─────────
   v218 : 1er passage = les lignes candidates de chaque question (la bonne y est 92 fois sur 100) ; opt.full = 2e passage, tout le cours, pour ce que l'IA n'a pas trouvé.
   L'IA donne une ligne par réponse (« o »), pas seulement pour la bonne (« l »). */
function llmPrompt(qs,segs,opt){
  opt=opt||{};const o=units(segs),all=o.U.filter(u=>!u.rep&&!u.nc0&&(!opt.ok||opt.ok(u.p))),len=all.reduce((a,u)=>a+Math.min(420,(u.rt||u.t).length)+12,0),set=new Set();
  if(opt.full||len<=70000&&!opt.small)all.forEach(u=>set.add(u));
  else qs.forEach(q=>{const pg=opt.pagesOf&&opt.pagesOf(q),R=rank(q,segs,{ok:opt.ok,pages:pg&&pg.length?pg:null}),near=(u,d)=>{const v=o.U[u.n+d];if(v&&v.p===u.p&&!v.rep)set.add(v);},T=R.slice(0,opt.small?18:pg&&pg.length?40:26);
    T.forEach((x,k)=>{set.add(x.u);if(!opt.small||k<4)[-1,1].forEach(d=>near(x.u,d));});
    const P=R.P;if(P&&T.length)byOption(o,P,P.all,new Set(T.slice(0,opt.small?6:12).map(x=>x.u.p))).forEach(L=>L.slice(0,2).forEach(x=>set.add(x.u)));});
  const L=[...set].sort((a,b)=>a.n-b.n);let p=0,sec='';const body=L.map(u=>{let h='';if(u.p!==p){p=u.p;sec='';h+='\n## Page '+p+(u.title?' : '+u.title:'')+'\n';}if(u.sec&&u.sec!==sec){sec=u.sec;h+='# '+sec+'\n';}return h+u.n+'| '+(u.rt||u.t).slice(0,420);}).join('\n');
  const Q=qs.map((q,i)=>{const P=parts(q);return `Q${i+1}. ${P.text}\n${(q.answers||[]).map((a,k)=>LET(k)+') '+strip(a)+(k===q.correct?'  [BONNE]':'')).join('\n')}${P.expl?'\nExplication : '+P.expl.slice(0,400):''}`;}).join('\n\n');
  return {sys:'Tu retrouves dans un cours les lignes exactes qui permettent de répondre à des questions. Tu réponds uniquement en JSON.',
    text:`COURS (chaque ligne est numérotée « numéro| texte » ; une ligne de tableau contient les titres de ses colonnes) :\n${body}\n\nQUESTIONS (la bonne réponse est marquée [BONNE]) :\n${Q}\n\nPour chaque question :\n- "l" : le ou les numéros des lignes qui PROUVENT la bonne réponse. Elles contiennent l’information demandée, elles ne parlent pas seulement du même sujet. 1 ligne en général, 2 ou 3 si la réponse a plusieurs morceaux. Information dans un tableau : la ligne du tableau. Le sens compte, pas les mots : « reposo absoluto » est démenti par « movilización precoz ».\n- "o" : pour CHAQUE autre réponse dont le cours parle à propos de cette question, sa lettre et le numéro de la ligne qui montre qu’elle est vraie ou fausse. Rien si le cours n’en parle pas.\n- question à la négative (« cuál NO », « señale la falsa », « excepto ») : [BONNE] est l’intrus. "l" = la ligne qui montre que l’intrus est faux (liste vide si aucune ne le dit) ; "o" = les lignes qui montrent que les autres réponses sont vraies.\n- « todas son correctas », « A y B son correctas » : "o" = une ligne pour chaque réponse vraie.\n- le cours ne contient pas la réponse : "l" vide. N’invente jamais un numéro.\n- "t" : les 5 premiers mots de chaque ligne de "l", recopiés exactement (pour vérifier le numéro).\nRéponse : {"r":[{"q":1,"l":[12],"t":["cinq premiers mots de ligne"],"o":{"A":[15],"C":[15]}},{"q":2,"l":[],"t":[],"o":{}}]}`,o};
}
const LET=k=>String.fromCharCode(65+k);
/* v207 : Gemini, sinon Groq (gratuits, clé de l'utilisateur) : Groq accepte des envois plus courts → moins de questions à la fois (kc-study.js).
   v218 : les deux prennent leur modèle le plus juste, pas le plus rapide. L'IA sans clé (KFAST.free) a été essayée : lignes inventées quand le cours ne répond pas → jamais utilisée ici. */
async function llm(qs,segs,opt){
  const G=opt&&opt.engine==='groq',p=llmPrompt(qs,segs,Object.assign({small:G},opt));
  if(!G)return llmRead(await window.KAI.ask({system:p.sys,contents:[{role:'user',parts:[{text:p.text}]}],json:true,temperature:0,think:'medium',signal:opt&&opt.signal}),qs,segs,p.o);
  const t=await window.KFAST.groq({system:p.sys,msgs:[{role:'user',text:p.text}],strong:true,temperature:0,maxTokens:3000,signal:opt&&opt.signal}),m=String(t).match(/[\[{][\s\S]*[\]}]/);
  if(!m)throw new Error('réponse illisible');return llmRead(JSON.parse(m[0]),qs,segs,p.o);
}
/* v220 : la ligne donnée par l'IA ne dit pas un mot de la bonne réponse, alors qu'une autre ligne de la même page la dit en entier et parle au moins autant de la question → elle */
function mend(q,segs,o,S){
  if(!S.length||S.some(u=>o.U[u.n]!==u))return S;const r=pick(q,segs,{pages:[S[0].p]});if(!r||r.R.P.mode!=='un'||r.ev==null||r.ev<.8||!r.hits[0].sure)return S;
  const e=proof(r.R,S);if(e==null||e>=.2)return S;
  const L=lexOf(o),Q=[...r.R.w.Q].filter(x=>!FILL6.has(x)),cv=A=>Q.reduce((a,x)=>a+(A.some(u=>L.D[u.n].W.has(x))?L.idf(x):0),0),N=r.hits[0].us;
  return cv(N)>=cv(S)?N.map(u=>o.U[u.n]):S;
}
/* → Map(id de question → {hits, opts:[{i, ok, p, ids, cut}]} ) ; none = l'IA n'a rien trouvé */
/* v220 : o0 = les lignes telles que l'IA les a vues. Pendant qu'elle réfléchit, la lecture des images ajoute des lignes au cours : les numéros glissent,
   et sa réponse juste tombait une ligne trop haut (« Perturbación familiar » au lieu de « Continuar hasta 14 noches secas »). */
function llmRead(j,qs,segs,o0){
  const o=units(segs);o0=o0||o;const at0=u=>u.p+'|'+u.at.map(a=>a.id+':'+a.i).join(),now=o0===o?null:new Map(o.U.map(u=>[at0(u),u])),cur=u=>!now||!u?u:now.get(at0(u))||u;
  const out=new Map(),A=Array.isArray(j)?j:(j&&(j.r||j.questions))||[],nz=t=>fd(String(t||'')).replace(/[^a-z0-9ñ]+/g,' ').trim(),arr=l=>Array.isArray(l)?l:l==null?[]:[l];
  /* t = le début de la ligne recopié par l'IA : si le numéro ne tombe pas dessus, la ligne la plus proche qui commence ainsi */
  const us=(l,t)=>{const T=arr(t);return [...new Set(arr(l).map((n,k)=>{const i=+String(n).replace(/\D/g,''),u=o0.U[i],z=nz(T[k]);if(z.length<8)return cur(u);const has=x=>x&&(nz(x.t).includes(z)||nz(x.rt).includes(z));if(has(u))return cur(u);
    let b=null;o0.U.forEach(x=>{if(has(x)&&(!b||Math.abs(x.n-i)<Math.abs(b.n-i)))b=x;});return cur(b||u);}).filter(Boolean))];};
  A.forEach(x=>{const i=+String(x&&x.q).replace(/\D/g,'')-1,q=qs[i];if(!q)return;const P=parts(q),c=q.correct==null?-1:q.correct,many=P.mode==='neg'||P.mode==='multi',opts=[],S=mend(q,segs,o,us(x.l,x.t).slice(0,4)),
      put=(k,u)=>toHit([onlyCells(o,u,P.all[k]||'',P)],1,true).forEach(h=>opts.push({i:k,ok:k===c,p:h.p,ids:h.ids,cut:h.cut}));
    if(!isMeta(P.all[c]||''))S.forEach(u=>put(c,u));
    Object.entries(x.o&&typeof x.o==='object'?x.o:{}).forEach(([k,l])=>{const n=String(k).trim().toUpperCase().charCodeAt(0)-65;if(n<0||n>=P.all.length||n===c)return;us(l).slice(0,2).forEach(u=>{put(n,u);if(many&&S.length<7&&!S.includes(u))S.push(u);});});
    out.set(q.id,S.length?{hits:toHit(S,1,true),opts,raw:9}:{hits:[],opts,none:true});});
  return out;
}
/* ───────── 5 bis. v218 : une preuve pour CHAQUE réponse (A, B, C, D), pas seulement pour la bonne ─────────
   « ¿Cuál NO es característica…? » : la page dit « infancia », « estreñimiento, encopresis » ET « ausencia de déficits neurológicos » → les 4 réponses ont leur ligne.
   Mots de même sens (espagnol, français, anglais) : un groupe par « | ». Comparés sur leurs 6 premières lettres, comptés .75 au lieu de 1. */
const SYN='nervios neurolog neuronal neurona neurogen neuropat nerveux nerve neural neuro|infancia infantil nino nina ninos ninas pediatric enfant enfance child children childhood lactante escolar|adulto adultez adult|anciano ancianos vejez geriatric senil elderly|adolesc pubertad puberte puberty|mujer mujeres femenin femme femmes woman women female|varon varones hombre hombres masculin homme hommes male|embaraz gestac grossesse enceinte pregnan|parto obstetric accouchement childbirth|estren constip|diarrea diarrhee diarrhea|vejiga vesical vessie bladder intravesic|rinon rinones renal renales rein reins kidney nefro|orina urinari miccion miccional urine urinaire micturi mictionnel orinar|higado hepatic foie liver|pulmon pulmonar respirat poumon lung|corazon cardiac cardio coeur heart miocard|sangre sanguin hematic sang blood|cerebro cerebral cerveau brain|cortex corteza cortical corticales|medula medular espinal moelle spinal|musculo muscular muscle miopat|hueso huesos oseo osea os bone|piel cutane dermic peau skin|ojo ojos ocular visual vista oeil yeux eye vision|oido auditiv audicion oreille ear hearing|estomago gastric estomac stomach|intestin colon rectal bowel|dolor doloros algia analges antialg douleur pain|fiebre febril fievre fever|inflama antiinflam|infecc infect septic bacteri|herida ulcera plaie wound|edema hinchazon tumefac oedeme swelling|sangrado hemorrag saignement bleeding|rotura ruptura desgarro rupture tear|fractura fracture|tumor tumoral cancer neoplas oncolog maligno carcinom|lesion dano alteracion afectac atteinte damage injury deficit deficits defecto|ausencia ausente falta carece carencia absence lack nulo|perdida perte loss abolic|disminuc reduc descens bajada diminution baisse decrease menor reduce|aumento increment elevac sube eleva augmentation hausse increase|contracc contrae contraer contraction espasmo|relajac relaja relachement relaxation|debil debilidad faiblesse weak paresia|paralis pleji plejia paralysie|rigidez rigid raideur stiffness|temblor tremor tremblement|marcha caminar andar deambul marche gait walk|caida caidas chute fall|mareo dizz|dia diurn jour day|urgencia urgence urgency|esfuerz effort stress|escape escapes fuga perdidas fuite leak incontinen|obstru bloque estenos estrecham occlusion oclusion|dilatac ectasia dilatation|retencion retention|calculo calculos litias piedra piedras calcul stone|prostat hbp|cirug quirurg operac interven chirurg surgery surgical postoper|farmaco farmacos medicam medicac farmacol medicament drug pharma|anticolin antimuscar|tratam terapia terapeut manejo traitement treatment therapy|fisioter rehabil kinesi kinesither reeducac physiother rehabilitation reeducation cinesit|ejercic entrenam ejercit exercice entrainement training exercise|diagnos diagnostic valorac evaluac exploraci examen assessment|prueba test pruebas examen|causa causas etiolog origen debido produce provoca cause provoque|riesgo predispon risque risk|prevenc prevenir evitar prevention|frecuen prevalen habitual comun frequent common|primari primera inicial premier first|secundar secundaria secondaire secondary|agudo aguda aigu acute|cronico cronica chronique chronic persist|leve ligero ligera leger mild|grave graves severo severa severe|bilateral ambos ambas simetric|unilater asimetr|ipsilat homolat|contral opuesto|simpati adrenerg noradren|parasim colinerg acetilc vagal|sensiti sensibil sensorial sensacion sensitive sensory|motor motora motric motriz|reflejo reflex|tacto tactil toucher touch|propioc posicio artrocin|frio crioter hielo froid cold|calor termot calient chaleur heat|corrien courant current|sonda sondaje cateter sondage catheter|ecograf ultrason echograph ultrasound|radiogr rayos radiol radiograph|resonan rmn irm mri|tomogra tac scanner scan|electromiog emg|flujo debit flow chorro|presion pression pressure tension manomet|capacid volumen volume capacite|llenado almacen remplissage filling storage|vaciado vidange voiding evacuac|esfinte sphincter sphinct|pelviper perineal perine pelviano|vagina vaginal vagin|prolaps descenso|menopaus climater|diabete diabetic glucemi glucosa|alcohol alcoholi etilic|tabaco tabaquis fumar tabac smoking|obesid sobrepe imc obesite obesity|hiperten htn hta|ictus acv avc stroke|demenci demence|esclero sclerosis sclerose desmieli|epileps convulsi crisis comicial|cefalea migrana cefalal cephalee headache|lenguaje habla afasia langage speech language disfasi|deglucc disfagi tragar deglutition swallow|memoria amnesia memoire memory|conscie inconsc coma conscience|linfa linfati linfede lymph|vena venoso venosa veine vein varic flebi|arteria arterial artere artery|trombos coagulo|hormona hormonal endocri hormone|proteina protein albumin|agua hidrico liquido hidrata eau water fluid|beber ingesta bebida boire drink|comer aliment dieta nutric regime diet|adicion combin asociad associat|rapido rapida veloz velocid vite fast|lento lenta despacio lent slow|izquier gauche left|derech droite right|arriba superior ascend craneal superieur upper|abajo inferior descend caudal inferieur lower|anterior ventral delant avant|posteri dorsal detras arriere|interno interna medial interieur internal|externo externa lateral exterieur external|involun automat inconsc|volunta conscien volontaire voluntary|progres gradual|subito subita brusco brusca repentin soudain sudden|normal fisiolo physiolog|anormal patolog pathologi disfunc dysfonct|anatom estruct estructur anatomical|contrai contrain|secundarios adversos adverse|sequedad xerostom|curar curac curativ guerison cure|mejora mejorar mejoria amelior improve|fatiga cansanc fatigue tired|ansied ansiosa anxiete anxiety|psicol psiqui emocion psycholog|hereda heredit genetic familia|edad anos age|vacuna inmuniz vaccin|salud sante health|poblaci comunid population|encuest cuestio question|postura postural bipedes posture|rodilla genou knee|cadera hanche hip|hombro epaule shoulder|espalda lumbar lumbalg dos back|pie pies pied foot plantar|mano manos main hand|cabeza craneo craneal tete head|cuello cervica cou neck|cara facial visage face|lengua langue tongue lingual|boca bucal bouche mouth oral|pierna piernas jambe leg|brazo brazos bras arm|corteza cortex cortical|cerebel cervelet cerebellum|hipoact hipocon acontra hypoacti|hiperac hyperacti sobreact overactive|disiner dyssynerg incoord descoord|coordin sinergi|sueno dormir duerme insomn sommeil sleep|noche nocturn nuit night nicturia nocturia|espastic hiperton spastic hyperton|vertigo vertige|residuo residual postmicc|columna raquis vertebr rachis spine|isquemi infarto ischem|trombos trombot thrombo|embolia embolic|congeni connatal|vibrac vibrat palest|inicio inicia comienzo comienza debut aparicion aparece edad onset|micciones polaquiu pollaki intervalo|entrenam reeducac educac programa pautad|colocar colocac aplicar aplicac|medir mide medicion cuantif measure|tacto palpac palpar';
let CON=null;
function con(){if(CON)return CON;CON=new Map();SYN.split('|').forEach((l,i)=>l.split(' ').forEach(w=>{const k=tk(w)[0];if(!k||k.length<3)return;const a=CON.get(k);if(!a)CON.set(k,[i]);else if(!a.includes(i))a.push(i);}));return CON;}
const conOf=W=>{const S=new Set(),M=con();W.forEach(x=>(M.get(x)||[]).forEach(i=>S.add(i)));return S;};
function conU(o,n){const K=o._k||(o._k=[]);return K[n]||(K[n]=(d=>({W:conOf(d.W),C:conOf(d.C)}))(lexOf(o).D[n]));}
/* « no », « sin », « ausencia de »… : la ligne dit le contraire de la réponse */
const NOX=/\b(?:no|sin|ausencia|ausentes?|nunca|falta|carece|ni|ningun[ao]?|pas|sans|absence|jamais|aucune?|not|without|never|absent)\b/;
/* v224 : réponse faite SEULEMENT de mots passe-partout : « Ninguno de los anteriores », « Aucune de ces réponses », « None of the above », « Todas son correctas », « A y B »… : aucune ligne du cours ne lui appartient */
const MW=new Set('ellos ellas eux elles them ninguna ninguno ningun ningunas ningunos nada todo toda todas todos ambas ambos dos tres las los la lo el de del estas estos esas esos otras otros anteriores anterior opcion opciones respuesta respuestas afirmacion afirmaciones alternativas propuestas mencionadas mencionados citadas citados es son esta correcta correctas correcto correctos falsa falsas falso falsos verdadera verdaderas verdadero cierta ciertas cierto ciertos valida validas incorrecta incorrectas no ni y e o u a b c d f aucun aucune rien tout toutes tous les des ces cette reponse reponses proposition propositions precedente precedentes precedents ci dessus est sont juste justes exacte exactes correcte correctes fausse fausses vraie vraies ne n et ou deux trois none all both neither either nor of the above these those answer answers option options are is correct true false and or'.split(' '));
const allMeta=a=>{const w=fd(strip(a)).replace(/[^a-zñ]+/g,' ').trim().split(' ').filter(Boolean);return w.length>0&&w.some(x=>/^(?:ning|nada|tod|amb|aucun|rien|tou|none|all$|both|neither|dos$|deux$)/.test(x))&&w.every(x=>MW.has(x));};
const none=a=>/^\W*(?:ning[uú]n|nada|aucun|rien|none|neither|(?:todas|todos|toutes|tous|all)\b.*\b(?:fals|incorrect|fauss|faux|wrong))/i.test(strip(a))&&allMeta(a);
const isMeta=a=>allMeta(a)||META.test(a)&&(tk(a).filter(x=>!FILL6.has(x)).length<2||/^(?:todas|ninguna)\s+(?:las\s+)?(?:anteriores|son|es)\b/i.test(a));
/* meilleures lignes de ces pages pour chaque réponse → [{i,u,c,v,un}] ; c = part des mots de la réponse retrouvés, un = la ligne dit l'inverse */
function byOption(o,P,opts,pages){
  const c0=P.ci,L=lexOf(o),M=con(),Qs=new Set(tk(P.text)),ix=x=>L.has(x)?L.idf(x):3.5,has=(x,W,K)=>W.has(x)||x.length<7&&x.length>4&&/[aoe]$/.test(x)&&['a','o','e',''].some(z=>W.has(x.slice(0,-1)+z))?1:(M.get(x)||[]).some(i=>K.has(i))?.75:0;   /* « diurnos » = « diurna » */
  const U=o.U.filter(u=>pages.has(u.p)&&!u.rep&&!u.nc0&&u.k!=='th'),Qk=[...Qs].filter(x=>!FILL6.has(x)),qt=Qk.reduce((a,x)=>a+ix(x),0)||1;
  const X=opts.map((op,i)=>{
    if(!op||isMeta(op))return [];const B=[...new Set(tk(op).concat(abTk(op,o.ab)))].filter(x=>!FILL6.has(x)),own=B.filter(x=>!Qs.has(x));if(!own.length)return [];const lg=rich(op);
    const wt=x=>ix(x)*(Qs.has(x)?.35:1),tot=B.reduce((a,x)=>a+wt(x),0),key=own.slice().sort((a,b)=>ix(b)-ix(a))[0],num=own.every(x=>x[0]==='#'),no=NOX.test(fd(op)),R=[];
    U.forEach(u=>{if(lg&&lab(o,u))return;const d=L.D[u.n],k=conU(o,u.n);let c=0,ex=0;
      B.forEach(x=>{const h=has(x,d.W,k.W);if(h){c+=h*wt(x);if(!Qs.has(x))ex+=h;}else c+=has(x,d.C,k.C)*.45*wt(x);});c/=tot;if(!ex)return;
      const len=d.W.size,v=c-.012*Math.max(0,len-B.length)-(u.k==='h'?.2:u.k==='st'?.08:0);
      if(num&&Qk.reduce((a,x)=>a+(has(x,d.W,k.W)||has(x,d.C,k.C)*.6)*ix(x),0)/qt<.34)return;                       /* « 10 ml » : le nombre seul ne prouve rien */
      /* assez de mots retrouvés ; ou le mot le plus précis de la réponse, seul dans une petite ligne de liste (« Edad: infancia a pubertad ») */
      const un=NOX.test(fd(u.t))!==no,anti=P.mode==='neg'&&i===c0&&un&&u.k!=='h'&&c>=(len<=8?.33:.5)&&ex>=1;   /* « Lesión en sistema nervioso central » ← « Ausencia de déficits neurológicos » */
      if(c>=.62||c>=.4&&len<=7&&u.k!=='h'&&has(key,d.W,k.W)===1||anti)R.push({i,u,c,v:anti?Math.max(v,.62):v,un,anti});});
    return R.sort((a,b)=>b.v-a.v);
  });
  /* v232 : dans une même liste du cours, « • Litiasis • Infecciones – prostatitis / pielonefritis • Enfermedad renal crónica » : la réponse « Infecciones urinarias recurrentes »
     est la puce qui commence par son premier mot, puisque ses voisines sont déjà les autres réponses */
  opts.forEach((op,i)=>{
    if(!op||isMeta(op)||X[i].some(r=>r.c>=.62))return;const h=tk(op).find(x=>!FILL6.has(x)&&x[0]!=='#');if(!h||Qs.has(h)||h.length<5)return;
    const nb=X.flatMap((R,j)=>j!==i&&R[0]&&R[0].c>=.75?[R[0].u]:[]);if(!nb.length)return;let b=null;const taken=new Set(nb.map(u=>u.n));
    U.forEach(u=>{if(taken.has(u.n)||u.k==='h')return;const d=L.D[u.n];if(!d.W.has(h)||d.W.size>8||tk(u.t).find(x=>!FILL6.has(x))!==h)return;
      const g=Math.min(...nb.map(n=>{return n.p===u.p&&Math.abs(n.x-u.x)<.03?Math.abs(n.y-u.y):9;}));if(g<.2&&(!b||g<b.g))b={u,g};});
    if(b)X[i].unshift({i,u:b.u,c:.72,v:.62,un:false,list:1});
  });
  return X;
}
/* une ligne de tableau (ou deux encadrés côte à côte) : seulement les cases qui parlent de la réponse + le nom de la ligne si la question en parle (v232) */
function onlyCells(o,u,op,P){
  if(u.k!=='r'||!u.cells||u.cells.length<2)return u;const M=con(),Q=new Set(tk(P.text)),B=[...new Set(tk(op))].filter(x=>!FILL6.has(x)&&!Q.has(x)),K=u.cells.map(c=>{const W=new Set(tk(c.t)),k=conOf(W);return B.filter(x=>W.has(x)||(M.get(x)||[]).some(i=>k.has(i))).length;});
  const mx=Math.max(...K);if(!mx)return colCell(u,B,Q)||u;const keep=u.cells.filter((c,j)=>K[j]===mx||j===0&&(u.nc>2||u.hdr)&&tk(c.t).some(x=>Q.has(x)&&!FILL6.has(x)));if(keep.length===u.cells.length)return u;
  return Object.assign(Object.create(u),{at:atomsOf(keep.flatMap(c=>c.a)),t:keep.map(c=>c.t).join(' | ')});
}
/* v232 : la réponse est le TITRE d'une colonne (« Lesión pontina o suprasacra » ← colonne « Pontino/suprasacro ») : dans la ligne trouvée, seule la case de cette colonne la prouve */
function colCell(u,B,Q){
  if(!u.hdr||!B.length)return null;const n=u.cells.map(c=>{if(!c.hd||c.w)return 0;const W=new Set(tk(c.hd));return B.filter(x=>W.has(x)).length;}),mx=Math.max(...n);if(!mx||n.filter(x=>x===mx).length>1)return null;
  const c=u.cells[n.indexOf(mx)];if(!tk(c.t).some(x=>Q.has(x)&&!FILL6.has(x)))return null;
  return Object.assign(Object.create(u),{at:atomsOf(c.a),t:c.t});
}
/* KREF.proofs(q, segs, {pages}) → {mode, list:[{i, ok, un, c, u, p, ids, cut}]} : où ces pages parlent de chaque réponse (i = rang de la réponse, ok = la bonne) */
function proofs(q,segs,opt){
  const o=units(segs),P=parts(q),ans=(q.answers||[]).map(strip),c=q.correct==null?-1:q.correct,X=byOption(o,P,ans,new Set(opt.pages)),out=[];
  X.forEach((R,i)=>{if(!R.length)return;const a=R[0],S=[a];
    const b=R.find(x=>x!==a&&x.v>=a.v-.16&&x.u.p===a.u.p&&x.un!==a.un);if(b&&i===c&&P.mode==='neg'){if(b.un&&!a.un)S.unshift(b);else S.push(b);}   /* la réponse fausse : la ligne qui dit le contraire d'abord */
    S.forEach(x=>{const u=onlyCells(o,x.u,ans[i],P);toHit([u],x.v,true).forEach(h=>out.push({i,ok:i===c,un:x.un,c:x.c,v:x.v,u:x.u,p:h.p,ids:h.ids,cut:h.cut}));});});
  return {mode:P.mode,list:out};
}
/* v220 : KREF.option(q, segs, i, {pages, ok}) → la ligne qui parle de la réponse i, bonne ou fausse : {p, ids, cut, sure} ou null (le cours n'en parle pas).
   pages = pages déjà trouvées pour la question (on y regarde d'abord), ok(p) = pages permises (le thème).
   1. une ligne de ces pages reprend la réponse ; 2. sinon la recherche complète, comme si cette lettre était la bonne ; 3. sinon une ligne du thème qui la reprend presque mot pour mot. */
const UNNEG=t=>strip(t).replace(/\b(?:falsa|falso|falsas|incorrecta|incorrecto|err[oó]nea|err[oó]neo|equivocada|excepto|salvo|fausse|faux|incorrecte|erron[ée]e|sauf|except|false|wrong|NO|no|ne|pas|not)\b/g,' ').replace(/\s+/g,' ');
const GENQ=new Set('favor marca marque marcar elige elija elegir escoge escoja seleccione selecciona afirmaciones enunciados enunciado opcion opciones frase frases proposition propositions affirmations coche cochez statement statements continuacion indique pregunta'.split(' ').map(cut6));
/* la ligne qui dit le plus de mots de la phrase a (les rares comptent plus) : pages de la question d'abord, puis leurs voisines ; plus loin, il faut presque toute la phrase */
function whole1(o,a,near,ok,old){
  const L=lexOf(o),M=con(),A=[...new Set(tk(a).concat(abTk(a,o.ab)))].filter(x=>!FILL6.has(x)),f=x=>L.has(x)?L.idf(x):4.5,T=A.reduce((n,x)=>n+f(x),0);if(!T)return null;let b=null,g=0;const N0=new Set(old.map(u=>u.n));
  o.U.forEach(u=>{if(u.rep||u.nc0||u.k==='th'||!ok(u.p)||lab(o,u)||/^\W*(?:¿|pregunta)|se[ñn]ale la|respuesta (?:in)?correcta/i.test(u.t))return;const d=L.D[u.n],k=conU(o,u.n);let c=0,n=0;
    A.forEach(x=>{if(d.W.has(x)){c+=f(x);n++;}else if((M.get(x)||[]).some(i=>k.W.has(i))){c+=f(x)*.6;n++;}else if(d.C.has(x)||d.T.has(x))c+=f(x)*.4;});c/=T;if(n<2)return;
    const z=near.has(u.p)?2:near.has(u.p-1)||near.has(u.p+1)?1:0,v=c-.006*Math.max(0,d.W.size-A.length)-(u.k==='h'?.15:0)+z*.06;if(c>=(z===2?.24:z?.32:near.size?.62:.5)&&(!b||v>b.v))b={u,c,v,z};if(N0.has(u.n))g=Math.max(g,v);});
  return !b?null:b.v>g+.08?b:{old:1};   /* la recherche complète avait trouvé presque aussi bien : on garde la sienne */
}
function option(q,segs,i,opt){
  const ans=(q.answers||[]).map(strip),a=ans[i];if(!a||isMeta(a))return null;opt=opt||{};
  const o=units(segs),P=parts(q),near=new Set(opt.pages||[]),ok=opt.ok||(()=>true),out=(u,v,sure)=>{const h=toHit([onlyCells(o,u,a,P)],v,sure)[0];return h?{p:h.p,ids:h.ids,cut:h.cut,sure,v}:null;};
  const here=near.size?(byOption(o,P,ans,near)[i]||[])[0]:null;if(here&&here.c>=.62)return out(here.u,here.v,true);
  const q2=Object.assign({},q,{question:P.mode==='un'?q.question:UNNEG(q.question),text:undefined,correct:i,expl:'',ex:''}),r=pick(q2,segs,{ok});
  const good=r&&r.hits.length&&(r.ev==null||r.ev>=.3)?r.hits[0]:null;
  /* v225 : « De las siguientes afirmaciones, marca la incorrecta » : la question ne dit pas de quoi on parle, chaque réponse est une phrase entière → on cherche cette phrase toute seule,
     d'abord sur les pages de la question, puis dans le thème */
  if(rich(a)&&!tk(UNNEG(q.question)).some(x=>!FILL6.has(x)&&!GENQ.has(x))){const w=whole1(o,a,near,ok,good&&good.us||[]);if(w&&w.old)return {p:good.p,ids:good.ids,cut:good.cut,sure:good.sure,v:good.v};if(w)return out(w.u,w.v,w.c>=.6&&(w.z===2||!near.size));}
  if(good&&good.sure)return {p:good.p,ids:good.ids,cut:good.cut,sure:true,v:good.v};
  if(here&&here.c>=.4)return out(here.u,here.v,false);
  /* pas sûr : seulement une page qui parle du sujet de la question (son mot le plus rare y est), jamais un autre chapitre */
  const L=lexOf(o),key=[...new Set(tk(UNNEG(q.question)))].filter(x=>!FILL6.has(x)&&L.has(x)).sort((x,y)=>L.idf(y)-L.idf(x))[0],on=p=>near.has(p)||!key||o.U.some(u=>u.p===p&&!u.rep&&L.D[u.n].W.has(key));
  const far=new Set();o.U.forEach(u=>{if(!near.has(u.p)&&ok(u.p))far.add(u.p);});const w=(byOption(o,P,ans,far)[i]||[])[0];
  if(w&&w.c>=.75&&on(w.u.p))return out(w.u,w.v,false);
  /* v224 : « Prolapso grado IV » : le mot ET son nombre sont écrits ensemble dans le thème → c'est bien de cette réponse que parle la ligne, même si la page ne reprend pas la question */
  const B=[...new Set(tk(a))].filter(x=>!FILL6.has(x));if(w&&w.c>=.95&&B.length>1&&B.some(x=>/^[#@]/.test(x))&&B.some(x=>!/^[#@]/.test(x))){
    const e=byOption(o,P,ans,far)[i].find(x=>x.c>=.95&&x.v>=w.v-.05&&!/(?:\b[IVX]+|\d)\s?[-–—\/]\s?(?:[IVX]+\b|\d)/.test(x.u.t))||w;return out(e.u,e.v,false);}   /* « grado IV » seul plutôt que « grado III-IV » */
  return good&&on(good.p)&&(r.ev!=null?r.ev>=.4:r.c>=.4)?{p:good.p,ids:good.ids,cut:good.cut,sure:false,v:good.v}:null;
}
/* v220 : une réponse cliquée doit montrer SA ligne. Liste à puces « o » de Word lue comme un seul bloc → on garde seulement la puce qui contient les mots de la réponse.
   h = {p, ids, cut} → le même, resserré (ou inchangé si on n'est pas sûr) */
const PUCE=/^\s*(?:o|[•●○◦▪■►➢✓·*–—-]|\d{1,2}\s?[-.)]|[a-z]\))\s+\S/;
function tight(segs,h,ans){
  if(!h||!h.ids)return h;const o=units(segs),L=lexOf(o),IN=new Set(h.ids),A=atoms(segs.filter(s=>s.p===h.p&&IN.has(s.id))).filter(l=>!(h.cut&&h.cut[l.s.id])||h.cut[l.s.id].includes(l.i)).sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
  if(A.length<3)return h;const G=[];let y=-1;A.forEach(l=>{if(!G.length||PUCE.test(l.t)&&l.y0>y)G.push([]);G[G.length-1].push(l);y=(l.y0+l.y1)/2;});if(G.length<2)return h;
  const W=[...new Set(tk(strip(ans)))].filter(x=>!FILL6.has(x)),f=x=>L.has(x)?L.idf(x):0,T=W.reduce((s,x)=>s+f(x),0);if(!T)return h;
  const V=G.map(g=>{const s=new Set(tk(g.map(l=>l.t).join(' ')));return W.reduce((n,x)=>n+(s.has(x)?f(x):0),0)/T;}),m=Math.max(...V);if(m<.45)return h;
  const cut={},ids=[];G.forEach((g,k)=>{if(V[k]<m-.01)return;g.forEach(l=>{if(!cut[l.s.id]){cut[l.s.id]=[];ids.push(l.s.id);}cut[l.s.id].push(l.i);});});Object.values(cut).forEach(a=>a.sort((x,y)=>x-y));return Object.assign({},h,{ids,cut});
}
/* question « ¿cuál NO…? » ou « todas son correctas » : la bonne page est celle qui parle du plus grand nombre de réponses */
function pageByOpts(R,q){
  const P=R.P,pr=new Map();R.slice(0,60).forEach(x=>{if(!pr.has(x.u.p))pr.set(x.u.p,x.v);});if(pr.size<2)return null;
  const mx=Math.max(...pr.values()),ans=(q.answers||[]).map(strip),X=byOption(R.o,P,ans,new Set(pr.keys()));let b=null,bv=-1e9;
  pr.forEach((v,p)=>{let a=0,k=0;X.forEach((L,i)=>{if(!ans[i]||isMeta(ans[i]))return;const w=P.mode==='neg'&&i===q.correct?.5:1,h=L.find(x=>x.u.p===p);k+=w;if(h)a+=w*Math.max(0,h.v);});const s=v-mx+(k?a/k:0);if(s>bv){bv=s;b=p;}});
  return b;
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
window.KREF={pagesPick,good,none,isMeta,tight,mend,proofs,option,byOption,proof,own,pagesOk,known,imgPages,feats,lexOf,drop:segs=>MEM.delete(segs),llm,llmPrompt,llmRead,units,rank,pick,prep,decide,utext,queries,parts,toHit,pageUnits,CFG,isC,textOf:h=>h.us.map(u=>u.t).join(' / ')};
})();
