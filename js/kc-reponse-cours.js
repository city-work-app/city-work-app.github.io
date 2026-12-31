/* ═══════════ kc-reponse-cours.js — v231 (30 déc. 2026) : Cours ↔ Annales, clic sur une réponse → SA ligne dans le cours. window.kcRep ═══════════
   Avant : cliquer sur A, B, C ou D ouvrait le passage de la question, jamais celui de la réponse (ça n'existait que pendant un QCM, v220).
   Marche dans la liste des questions (.k228-a) et sur le PDF de l'annale (la ligne sous la souris). Recherche : KREF.option (kc-ref.js), la même que pendant un QCM.
     go(qid,k)     choisit la question, trouve la ligne de la réponse k, l'encadre avec sa lettre (vert = la bonne) et y va
     zone(e,qz)    clic sur le PDF de l'annale : la réponse sous la souris, sinon la question
     paint()       redessine (appelé par renderAll et quand une page est dessinée) ; tout s'efface dès qu'une autre question ou un passage est choisi
   ═══════════ */
(function(){
'use strict';
const W=window,D=document,A=()=>W._caApi,VV=()=>A()&&A().V,LTR='ABCDEFGH';
let S=null,N=0;   /* {q, k, h:{p, R:[rects], sure}, row:[{p, r}]} */
const fd=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();
const segB=(V,id)=>V.segById.get(id)||V._ocB&&V._ocB.get(id);
const rectsOf=(V,h)=>h.ids.flatMap(id=>{const s=segB(V,id);return s?((h.cut||{})[id]||s.r.map((r,i)=>i)).map(i=>s.r[i]).filter(Boolean):[];});
const over=(a,b)=>a.some(x=>b.some(y=>Math.min(x[3],y[3])-Math.max(x[1],y[1])>.4*Math.min(x[3]-x[1],y[3]-y[1])&&Math.min(x[2],y[2])>Math.max(x[0],y[0])));
/* la ligne du cours qui parle de la réponse k (null = le cours n'en parle pas) */
function find(V,q,k){
  const P=V.P,K=W.KREF,E=A().eng,l=E.linkOf(P,q.id),good=k===q.correct,L=l?l.segs.map(s=>V.segById.get(s)).filter(s=>s&&!s.pg&&!s.wide):[],near=[...new Set(L.map(s=>s.p))].slice(0,4);
  const own=()=>{const f=V.segById.get(A().segOf(q.id)),p=f&&L.some(s=>s.p===f.p)?f.p:L[0].p;return {p,R:L.filter(s=>s.p===p).flatMap(s=>E.segShown(P,s)),sure:!E.isUnsure(l)};};
  if(good&&L.length&&l.ok)return own();   /* passage choisi ou validé par l'utilisateur */
  const sec=E.secOf(P,q),T=sec&&P.temaR&&P.temaR[sec.i],z={id:q.id,question:q.text,answers:q.answers,correct:q.correct};
  let r=null;try{r=K.option(z,V._ocS||P.segs,k,{pages:near,ok:p=>!T||p>=T.a-1&&p<=T.b+1||near.includes(p)});if(r)r=K.tight(V._ocS||P.segs,r,q.answers[k]);}catch(e){console.warn('[reponse-cours]',e);}
  const R=r?rectsOf(V,r):[];
  /* « laquelle est FAUSSE / n'est PAS » : la bonne réponse est l'intruse, le passage de la question parle des autres. Sa ligne à elle si elle est sûre, sinon ce passage, à vérifier */
  const neg=good&&K.parts(z).mode==='neg';if(neg&&L.length)return R.length&&r.sure?{p:r.p,R,sure:true}:Object.assign(own(),{sure:false});
  if(good&&L.length&&!E.isUnsure(l)){const o=own();if(!R.length||r.p!==o.p||!over(R,o.R))return o;}   /* la bonne réponse reste sur le passage de la question */
  return R.length?{p:r.p,R,sure:!!r.sure}:good&&L.length?own():null;
}
/* v232 : les listes en image du cours comptent aussi. D'abord les lignes déjà lues ; si la réponse reste introuvable, les pages de la question sont lues tout de suite */
async function images(V,pages,say){
  if(!W.kcStudyOcrPages||V.P.ocrD)return false;const n=V._ocS?V._ocS.length:0;let O=[];try{O=await W.kcStudyOcrPages(V.P,pages,pages&&V.pdf.course,say)||[];}catch(e){console.warn('[reponse-cours] images',e);}
  if(V._ocS&&n===V.P.segs.length+O.length)return false;V._ocB=new Map(O.map(s=>[s.id,s]));V._ocS=O.length?V.P.segs.concat(O):V.P.segs;return O.length>0;
}
async function go(id,k,row){
  const V=VV(),q=V&&V.qById.get(id);if(!q)return;const a=(q.answers||[])[k];
  if(q.free||a==null||!W.KREF||!W.KREF.option){S=null;A().qClick(id);return;}
  const n=++N,none=W.KREF.none(a);S={q:id,k,h:null,row:row||null};A().qClick(id,true);
  if(!row&&V.doc!==undefined)rows(q).then(M=>{if(S&&N===n){S.row=M[k]||null;paint();}});
  if(none){const l=A().eng.linkOf(V.P,id);if(l)A().goToSeg(A().segOf(id));A().toast(`Réponse ${LTR[k]} : elle ne parle d’aucune ligne précise du cours`,null,3200);return;}
  await new Promise(r=>setTimeout(r,20));if(VV()!==V||N!==n)return;
  if(W.KREF.isMeta(a)){const l=A().eng.linkOf(V.P,id);if(l)A().goToSeg(A().segOf(id));A().toast(`Réponse ${LTR[k]} : elle parle des autres réponses. Voici le passage de la question`,null,3200);return;}
  if(!V._ocS){await images(V,null);if(VV()!==V||N!==n||!S)return;}
  let h=find(V,q,k);const l0=A().eng.linkOf(V.P,id),nr=l0?[...new Set(l0.segs.map(s=>(V.segById.get(s)||{}).p))].filter(Boolean).slice(0,3):[];
  if((!h||!h.sure||!nr.includes(h.p))&&nr.length&&await images(V,nr,L=>A().toast(`Je lis les images de la page ${L.join(', ')} du cours…`,null,2600))){if(VV()!==V||N!==n||!S)return;h=find(V,q,k);}
  if(VV()!==V||N!==n||!S)return;S.h=h;
  if(!h){const l=A().eng.linkOf(V.P,id);if(l)A().goToSeg(A().segOf(id));A().toast(`Ton cours ne parle pas de la réponse ${LTR[k]}${l?'. Voici le passage de la question':''}`,null,3600);return;}
  paint();await A().goToAt(h.p,Math.min(...h.R.map(r=>r[1])));if(N===n)paint();
}
/* ── dessin ── */
/* lignes qui se suivent dans la même colonne, puce et son texte = un seul cadre */
function join(R){const O=[];R.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]).forEach(r=>{const h=r[3]-r[1],o=O.find(o=>{const g=Math.max(r[0],o[0])-Math.min(r[2],o[2]);return r[1]-o[3]<h*.9&&g<0||Math.min(r[3],o[3])-Math.max(r[1],o[1])>h*.6&&g<.03;});if(o){o[0]=Math.min(o[0],r[0]);o[1]=Math.min(o[1],r[1]);o[2]=Math.max(o[2],r[2]);o[3]=Math.max(o[3],r[3]);}else O.push(r.slice());});return O;}
const box=(r,c)=>`<i class="${c}" style="left:${(r[0]*100).toFixed(2)}%;top:${(r[1]*100).toFixed(2)}%;width:${((r[2]-r[0])*100).toFixed(2)}%;height:${((r[3]-r[1])*100).toFixed(2)}%"></i>`;
function lay(doc,p,cls,html){const el=D.querySelector(`#ca-pages-${doc} .ca-page[data-p="${p}"]`);if(!el)return;let o=el.querySelector(':scope>.'+cls);if(!o){o=D.createElement('div');o.className=cls;o.setAttribute('translate','no');el.appendChild(o);}if(o._h!==html){o._h=html;o.innerHTML=html;}o._k=1;}
function paint(){
  const V=VV();D.querySelectorAll('.k231-rp,.k231-rq').forEach(o=>{o._k=0;});
  if(S&&!(V&&V.sel&&V.sel.type==='q'&&V.sel.id===S.q&&!V.placing))S=null;
  if(S){const q=V.qById.get(S.q),g=q&&S.k===q.correct?' ok':'',h=S.h;
    if(q&&h&&h.R.length){const R=join(h.R),f=R[0];
      lay('course',h.p,'k231-rp',R.map(r=>box(r,'k231-rl'+g+(h.sure?'':' weak'))).join('')+`<b class="k231-rb${g}" style="left:${(f[0]*100).toFixed(2)}%;top:${((f[1]+f[3])*50).toFixed(2)}%" title="Réponse ${LTR[S.k]}${h.sure?'':' : à vérifier'}">${LTR[S.k]}${h.sure?'':'<em>à vérifier</em>'}</b>`);}
    if(q&&S.row)S.row.forEach(x=>lay('annale',x.p,'k231-rq',box(x.r,'k231-rl'+g)));}
  D.querySelectorAll('.k231-rp,.k231-rq').forEach(o=>{if(!o._k)o.remove();});
  D.querySelectorAll('.k228-a.on').forEach(x=>{if(!S||x.parentNode.dataset.q!==S.q||+x.dataset.k!==S.k)x.classList.remove('on');});
  if(S){const c=D.querySelector(`.k228-q[data-q="${S.q}"] .k228-a[data-k="${S.k}"]`);if(c)c.classList.add('on');}
}
/* ── sur le PDF de l'annale : quelles lignes sont quelle réponse ? → {k:[{p, r}]} ── */
async function rows(q){
  const out={},K=W._k91;if(!K||!K.pageText||!D.querySelector('#ca-pages-annale .ca-page'))return out;const pL=q.pageLast||q.pageEnd||q.page,yL=Math.max(q.yLast||0,q.yEnd||0,q.y+.03)+.012,AN=(q.answers||[]).map(fd);let k=-1;
  for(let p=q.page;p<=pL;p++){const T=await K.pageText('annale',p).catch(()=>null);if(!T||!T.lines)continue;
    const y0=p===q.page?q.y-.03:.03,y1=p===pL?yL:.97,B=[];
    T.lines.filter(l=>l.w&&l.w.length&&(l.y0+l.y1)/2>y0&&(l.y0+l.y1)/2<y1).sort((a,b)=>a.y0-b.y0||a.x0-b.x0).forEach(l=>{const o=B[B.length-1],m=(l.y0+l.y1)/2;if(o&&m>o.y0&&m<o.y1){o.t+=' '+l.w.map(w=>w.t).join(' ');o.x0=Math.min(o.x0,l.x0);o.x1=Math.max(o.x1,l.x1);o.y0=Math.min(o.y0,l.y0);o.y1=Math.max(o.y1,l.y1);}else B.push({t:l.w.map(w=>w.t).join(' '),x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1});});
    for(const l of B){const m=/^\W{0,2}([A-Ha-h])\s?[).:\-–]/.exec(l.t),f=fd(l.t);
      if(m&&LTR.indexOf(m[1].toUpperCase())===k+1&&k+1<AN.length)k++;
      else if(!m&&k+1<AN.length&&f.length>5&&AN[k+1]&&(AN[k+1].startsWith(f)||f.startsWith(AN[k+1])))k++;
      else if(k>=0&&/^\W*(?:cours|curso|remarque|nota|tema)\b\s*:?/i.test(l.t)&&!AN[k].includes(f)){k=99;break;}
      if(k>=0&&k<AN.length)(out[k]=out[k]||[]).push({p,r:[l.x0,l.y0,l.x1,l.y1]});}
    if(k===99)break;}
  /* un seul cadre par réponse et par page */
  Object.keys(out).forEach(i=>{const M=new Map();out[i].forEach(x=>{const m=M.get(x.p);if(!m)M.set(x.p,x.r.slice());else{m[0]=Math.min(m[0],x.r[0]);m[1]=Math.min(m[1],x.r[1]);m[2]=Math.max(m[2],x.r[2]);m[3]=Math.max(m[3],x.r[3]);}});out[i]=[...M].map(([p,r])=>({p,r:[r[0]-.006,r[1]-.002,r[2]+.006,r[3]+.002]}));});
  return out;
}
async function zone(e,qz){
  const V=VV(),id=qz.dataset.q,q=V.qById.get(id),pg=qz.closest('.ca-page');if(!q||q.free||!pg){A().qClick(id);return;}
  const b=pg.getBoundingClientRect(),y=(e.clientY-b.top)/b.height,p=+pg.dataset.p,M=await rows(q);if(VV()!==V)return;
  const k=Object.keys(M).find(i=>M[i].some(x=>x.p===p&&y>=x.r[1]-.001&&y<=x.r[3]+.001));
  if(k==null){S=null;N++;A().qClick(id);}else go(id,+k,M[k]);
}
D.addEventListener('ca-rendered',()=>{if(S)paint();});
W.kcRep={go,zone,paint,find,rows,get S(){return S;}};
})();
