/* ═══════════════════════════════════════════════════════════════════════════
   kc-annq.js — v166 (20 déc. 2026) : questions d'une annale dans Cours ↔ Annales
   Chaque question a une petite barre discrète (visible au passage de la souris) :
     ★ favori · traduire (1 clic, re-clic = original) · expliquer (IA) · coller une explication (v232, kc-explication.js) · modifier · supprimer.
   Données (dans le projet P, base IndexedDB « kineplus-cours-annales ») :
     q.fav = 1                      favori (recopié sur la question du QCM, favoritedQuestions)
     q.mod = 1, q.o0, q.bx, q.fs    question modifiée : texte d'origine {text,answers,correct}, sa place dans le PDF [[page,x0,y0,x1,y1]…], taille du texte
     P.qdel = [{q,i,l,d,dups,qcm}]  questions supprimées (tout ce qu'il faut pour les remettre)
   Le PDF de départ n'est jamais touché : la nouvelle question est dessinée par-dessus (edObjs → mêmes objets « wo » / « tx » que l'éditeur),
   donc aussi dans le lecteur d'annale (kc-lecteur-annale.js) et dans le PDF téléchargé (kc-pdf-outils.js).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=()=>window._caApi,K=()=>window._k91,VV=()=>A()&&A().V;
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const L='ABCDEFGH',key=s=>String(s||'').toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'').slice(0,50);
const txt=a=>String(a&&typeof a==='object'?a.text:a==null?'':a).trim();
const nameOf=q=>q.label||(q.num?'Q'+q.num:'Question');
const done=()=>{A().saveSoon();A().renderAll();if(K().edDrawDoc)K().edDrawDoc('annale');if(K().ctFrames)K().ctFrames();if(window.kcAhTouch)setTimeout(window.kcAhTouch,900);};

/* ═════════ la même question dans le QCM (annale « Réviser ») ═════════ */
function twins(P,q){
  const ak=(P.annaleName||'')+'|'+(P.annale?P.annale.byteLength:0),F=new Set((G('folders',[])||[]).filter(f=>f.isAnnale&&(f.caId===P.id||f.caKey===ak)).map(f=>f.id));if(!F.size)return [];
  const C=new Map((G('courses',[])||[]).filter(c=>F.has(c.folderId)).map(c=>[c.id,c.caId===P.id])),k=new Set([key(q.text),key((q.o0||q).text)]);
  return (G('questions',[])||[]).filter(x=>C.has(x.courseId)&&(x.ca&&C.get(x.courseId)?x.ca===q.id:k.has(key(x.question))));
}
const saveQ=()=>{if(typeof saveAll==='function')saveAll();};
const isFavQ=id=>typeof isFavorite==='function'&&isFavorite(id);

/* ═════════ 1. Favori ═════════ */
/* le QCM a pu changer l'étoile entre-temps : il fait foi dès que la question y est */
let FC=null;
function favMap(P){
  const fv=G('favoritedQuestions',{})||{},Q=G('questions',[])||[],n=Object.keys(fv).length;if(FC&&FC.P===P&&FC.n===n&&FC.q===Q&&FC.t>Date.now()-1500)return FC.m;
  const m=new Map(),C=new Set((G('courses',[])||[]).filter(c=>c.caId===P.id).map(c=>c.id));
  if(C.size)Q.forEach(x=>{if(x.ca&&C.has(x.courseId))m.set(x.ca,!!fv[x.id]);});
  FC={P,n,q:Q,t:Date.now(),m};return m;
}
function isFav(q){const V=VV();if(!V||!q)return false;const m=favMap(V.P);return m.has(q.id)?m.get(q.id):!!q.fav;}
function fav(q){
  const P=VV().P,on=!isFav(q);if(on)q.fav=1;else delete q.fav;
  const T=twins(P,q);if(T.length&&typeof favoritedQuestions!=='undefined'){T.forEach(x=>{if(on)favoritedQuestions[x.id]=true;else delete favoritedQuestions[x.id];});saveQ();}
  FC=null;A().saveSoon();A().renderAll();A().toast(on?`${nameOf(q)} est dans tes favoris`:`${nameOf(q)} n’est plus dans tes favoris`,null,1800);
}

/* ═════════ 2. Traduire en un clic ═════════ */
const lang=()=>{const S=K().tdState();return (S&&S.lang)||K().TRS.lang;};
const tr=()=>{const V=VV();return V?(V.qtr=V.qtr||new Map()):new Map();};
const zones=id=>[...D.querySelectorAll(`#ca-pages-annale .ca-qz[data-q="${id}"]`)];
const pct=z=>{const n=k=>parseFloat(z.style[k])/100,x=n('left')||.03,y=n('top')||0;return [x,y,x+(n('width')||.94),y+(n('height')||.05)];};
async function trToggle(q){
  const V=VV(),M=tr(),k=K();
  if(M.has(q.id)){M.delete(q.id);k.TS.filter(t=>t.q===q.id).slice().forEach(t=>k.tsRemove(t));A().renderAll();return;}
  const o={busy:1};M.set(q.id,o);A().renderAll();
  try{
    const lg=lang();
    /* sur la page : les mots sont remplacés à leur place, avec le même format. v174 : en même temps que la liste (avant : l'un après l'autre → deux fois plus d'attente) */
    const pg=q.mod||(!(V.lay==='split'||V.lay==='split2')&&V.doc!=='annale')?[]:zones(q.id).map(async z=>{const el=z.closest('.ca-page');if(!el.dataset.r)return;const it=await k.zoneTr(el,pct(z),{q:q.id,lang:lg});if(it&&M.get(q.id)!==o)k.tsRemove(it);});
    const R=await k.translate([q.text].concat(q.answers.map(txt)),lg);if(VV()!==V||M.get(q.id)!==o)return;
    o.text=R[0]||q.text;o.answers=q.answers.map((a,i)=>R[i+1]||txt(a));delete o.busy;A().renderAll();
    await Promise.all(pg);
  }catch(e){console.warn('[annq] traduction',e);M.delete(q.id);A().renderAll();notify('Traduction impossible (pas d’internet ?)','err');}
}

/* ═════════ 3. Dessin d'une question modifiée / supprimée par-dessus le PDF ═════════ */
const MC=D.createElement('canvas').getContext('2d'),FAM="Arial,'Helvetica Neue',Helvetica,sans-serif";
function lines(R,w,fs){   /* nombre de lignes de ces morceaux sur une largeur w (points) */
  let n=0;R.map(r=>r.t).join('').split('\n').forEach((ln,i)=>{MC.font=`${i?400:700} ${fs}px Arial`;let x=0;n++;ln.split(/(\s+)/).forEach(t=>{const m=MC.measureText(t).width;if(x+m>w&&t.trim()&&x){n++;x=0;}x+=m;});});return n;
}
function rich(q,t){
  const a=t&&t.answers||q.answers.map(txt),R=[{t:(q.label||(q.num?'Q'+q.num:''))+'  ',b:1,c:'#2b3a67'},{t:(t&&t.text||q.text),b:1}];
  if(q.free)R.push({t:'\n'+(a[0]||''),b:0,c:'#2e7d32'});
  else a.forEach((x,k)=>R.push({t:`\n${L[k]||k+1}) ${x}${k===q.correct?'  ✔':''}`,b:k===q.correct?1:0,...(k===q.correct?{c:'#2e7d32'}:{})}));
  return R;
}
/* objets à poser par-dessus l'annale (page p, ou toutes) */
function edObjs(P,p,dims){
  const out=[],M=VV()&&VV().P===P?tr():new Map();
  const cover=(q,id)=>(q.bx||[]).forEach(b=>{if(p==null||b[0]===p)out.push({id:'qc'+id+b[0],t:'wo',p:b[0],rects:[[b[1]+.001,b[2]+.0005,b[3]-.001,b[4]-.0005]],bg:'#ffffff'});});
  (P.qdel||[]).forEach(x=>cover(x.q,x.q.id));
  (P.qs||[]).forEach(q=>{if(!q.mod||!q.bx||!q.bx.length)return;cover(q,q.id);
    const b=q.bx[0];if(p!=null&&b[0]!==p)return;const d=(q.dm||dims&&dims[b[0]-1])||{w:595,h:842},R=rich(q,M.get(q.id)),w=(b[3]-b[1])-.024,hMax=(b[4]-b[2])-.006;
    let fs=(q.fs||.0105)*1.16;while(fs>.0045&&lines(R,w*d.w,fs*d.h)*fs*1.42>hMax)fs*=.96;const lh=Math.min(1.56,Math.max(1.42,hMax/(lines(R,w*d.w,fs*d.h)*fs)));
    out.push({id:'qt'+q.id,t:'tx',p:b[0],x:b[1]+.012,y:b[2]+.004,w,h:hMax,fs,lh:fs*lh,fam:FAM,color:'#1f2328',rich:R,text:R.map(r=>r.t).join('')});});
  return out;
}
/* calque des questions modifiées / supprimées dans le lecteur */
function paint(){
  const V=VV();if(!V||V.P.solo)return;const L0=edObjs(V.P,null,V.dims&&V.dims.annale),by=new Map();L0.forEach(o=>{if(!by.has(o.p))by.set(o.p,[]);by.get(o.p).push(o);});
  D.querySelectorAll('#ca-pages-annale .ca-page').forEach(el=>{let c=el.querySelector('.k166-cv');const O=by.get(+el.dataset.p);
    if(!O){if(c)c.remove();return;}
    if(!c){c=D.createElement('div');c.className='k166-cv k146-ed';el.querySelector('.ca-ov').before(c);}
    const h=window.kcEdHtml(O);if(c._h!==h){c._h=h;c.innerHTML=h;}});
}
/* place de la question dans le PDF (cadre ajusté du lecteur), retenue une fois pour toutes */
function place(q){
  if(q.bx&&q.bx.length)return;const V=VV(),Z=zones(q.id);
  if(Z.length){q.bx=Z.map(z=>[+z.closest('.ca-page').dataset.p].concat(pct(z).map(v=>+v.toFixed(5))));const f=Z.find(z=>z._fs);if(f)q.fs=+f._fs.toFixed(5);}
  else{const pL=q.pageLast||q.pageEnd||q.page,yL=Math.max(q.yLast||0,q.yEnd||0,q.y+.03)+.012;q.bx=[];for(let p=q.page;p<=pL;p++)q.bx.push([p,.04,p===q.page?q.y-.02:.035,.96,p===pL?yL:.965]);}
  const d=V.dims&&V.dims.annale&&V.dims.annale[q.page-1];if(d)q.dm={w:Math.round(d.w),h:Math.round(d.h)};
  /* ce qui avait déjà été retouché à la main à cet endroit du PDF : caché (pas effacé) tant que la question est changée / supprimée */
  const H=(V.P.ed&&V.P.ed.annale||[]).filter(o=>{const R=o.rects&&o.rects[0],c=R?[(R[0]+R[2])/2,(R[1]+R[3])/2]:o.pts?o.pts[0]:[o.x+Math.min(o.w||0,.2)/2,o.y+Math.min(o.h||.01,.02)/2];return q.bx.some(b=>b[0]===o.p&&c[0]>=b[1]&&c[0]<=b[3]&&c[1]>=b[2]&&c[1]<=b[4]);}).map(o=>o.id);
  if(H.length)q.hid=H;else delete q.hid;
}
const hidden=P=>{const S=new Set();if(P){(P.qdel||[]).forEach(x=>(x.q.hid||[]).forEach(i=>S.add(i)));(P.qs||[]).forEach(q=>{if(q.mod&&q.hid)q.hid.forEach(i=>S.add(i));});}return S;};
async function ready(){const V=VV();if(V&&!D.querySelector('#ca-pages-annale .ca-page')){/* annale pas encore ouverte : ses cadres n'existent pas */const b=D.querySelector('#ca-viewer .ca-seg-doc [data-d="annale"]');if(b){b.click();for(let i=0;i<40&&!D.querySelector('#ca-pages-annale .ca-qz.k93-fit');i++)await new Promise(r=>setTimeout(r,80));}}}

/* ═════════ 4. Modifier ═════════ */
async function edit(q){
  const V=VV();await ready();if(VV()!==V)return;
  const S={a:q.answers.map(txt),c:q.correct,t:q.text};
  const row=(v,i)=>`<div class="k166-r${i===S.c?' ok':''}"><label title="Bonne réponse"><input type="radio" name="k166c" value="${i}"${i===S.c?' checked':''}><i>${L[i]||i+1}</i></label><textarea rows="1" data-i="${i}" aria-label="Réponse ${L[i]||i+1}">${esc(v)}</textarea><button type="button" data-rm="${i}" aria-label="Enlever cette réponse" title="Enlever cette réponse"${S.a.length<3?' disabled':''}><span class="ms">close</span></button></div>`;
  const X=window.kcDlg({icon:'edit',title:`Modifier ${nameOf(q)}`,sub:'Le PDF d’origine n’est pas touché : tu peux toujours revenir en arrière.',
    body:`<div class="k166-f" translate="no"><label class="k166-l" for="k166-t">Question</label><textarea id="k166-t" rows="2">${esc(S.t)}</textarea>
      <div class="k166-l">${q.free?'Réponse':'Réponses <small>clique sur la lettre de la bonne</small>'}</div><div id="k166-a"></div>${q.free?'':'<button type="button" class="k166-add"><span class="ms">add</span>Ajouter une réponse</button>'}</div>`,
    foot:`${q.mod?'<button class="btn btn-g k166-back" data-o0><span class="ms">undo</span>Remettre l’original</button>':''}<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok><span class="ms">check</span>Enregistrer</button>`,
    onOk:()=>{read();const t=S.t.trim(),a=S.a.map(x=>x.trim());
      if(!t){notify('Écris la question','err');return false;}
      if(!q.free){let c=S.c;const k=a.map((x,i)=>[x,i]).filter(x=>x[0]);if(k.length<2){notify('Il faut au moins deux réponses','err');return false;}if(c>=0&&!a[c]){notify('La bonne réponse est vide','err');return false;}S.a=k.map(x=>x[0]);S.c=k.findIndex(x=>x[1]===c);}
      else S.a=a;
      apply(q,{text:t,answers:S.a,correct:S.c});return true;}});
  const B=X.el.querySelector('#k166-a'),T=X.el.querySelector('#k166-t');
  const grow=e=>{e.style.height='auto';e.style.height=e.scrollHeight+2+'px';};
  const draw=()=>{B.innerHTML=q.free?`<textarea rows="2" data-i="0" aria-label="Réponse">${esc(S.a[0]||'')}</textarea>`:S.a.map(row).join('');X.el.querySelectorAll('.k166-f textarea').forEach(grow);const ad=X.el.querySelector('.k166-add');if(ad)ad.hidden=S.a.length>=8;};
  function read(){S.t=T.value;B.querySelectorAll('textarea').forEach(e=>{S.a[+e.dataset.i]=e.value.replace(/\s*\n\s*/g,' ');});}
  draw();setTimeout(()=>{X.el.querySelectorAll('.k166-f textarea').forEach(grow);T.focus();},60);
  X.el.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA')grow(e.target);});
  X.el.addEventListener('change',e=>{if(e.target.name==='k166c'){read();S.c=+e.target.value;B.querySelectorAll('.k166-r').forEach((r,i)=>r.classList.toggle('ok',i===S.c));}});
  X.el.addEventListener('click',e=>{const r=e.target.closest('[data-rm]');
    if(r){read();const i=+r.dataset.rm;S.a.splice(i,1);S.c=S.c===i?-1:S.c>i?S.c-1:S.c;draw();return;}
    if(e.target.closest('.k166-add')){read();S.a.push('');draw();const l=B.querySelectorAll('textarea');l[l.length-1].focus();return;}
    if(e.target.closest('[data-o0]')){X.close();back(q);}});
}
const cut=q=>({text:q.text,answers:q.answers.slice(),correct:q.correct});
function set(q,v){
  const V=VV(),T=twins(V.P,q);if(window.kcMyExpl)window.kcMyExpl.keep(q,T);   /* v232 */
  q.text=v.text;q.answers=v.answers.slice();q.correct=v.correct;
  T.forEach(x=>{x.question=v.text;x.answers=v.answers.slice();if(v.correct>=0)x.correct=v.correct;});if(T.length)saveQ();
  tr().delete(q.id);K().TS.filter(t=>t.q===q.id).slice().forEach(t=>K().tsRemove(t,true));
}
function hist(label,aq){const P=VV().P;(P.hist=P.hist||[]).push({label,at:Date.now(),links:[],segs:null,aq});if(P.hist.length>40)P.hist.splice(0,P.hist.length-40);}
function apply(q,v){
  const was=cut(q);if(JSON.stringify(was)===JSON.stringify(v))return;
  hist(nameOf(q)+' modifiée',{k:'mod',id:q.id,v:was,mod:q.mod||0});
  place(q);if(!q.o0)q.o0=was;set(q,v);q.mod=1;
  if(JSON.stringify(cut(q))===JSON.stringify(q.o0)){delete q.mod;delete q.o0;delete q.bx;}
  done();A().toast(`${nameOf(q)} modifiée`);
}
function back(q){if(!q.o0)return;hist(nameOf(q)+' remise comme au départ',{k:'mod',id:q.id,v:cut(q),mod:1,o0:q.o0});set(q,q.o0);delete q.mod;delete q.o0;delete q.bx;done();A().toast(`${nameOf(q)} : texte d’origine remis`);}

/* ═════════ 5. Supprimer / remettre ═════════ */
async function del(q){
  const V=VV(),P=V.P;await ready();if(VV()!==V)return;
  place(q);const i=P.qs.indexOf(q);if(i<0)return;
  const T=twins(P,q),ids=new Set(T.map(x=>x.id)),dups=P.qs.filter(x=>x.dup===q.id).map(x=>x.id);
  const x={q,i,l:P.links[q.id]||null,d:P.linksD&&P.linksD[q.id]||null,dups,at:Date.now(),qcm:T.map(y=>({q:y,f:isFavQ(y.id)?1:0}))};
  /* la question recopiée ailleurs dans l'annale prend sa place (sinon elle ne compterait plus) */
  if(dups.length){const m=V.qById.get(dups[0]);if(m)delete m.dup;dups.slice(1).forEach(d=>{const y=V.qById.get(d);if(y)y.dup=dups[0];});}
  (P.qdel=P.qdel||[]).push(x);P.qs.splice(i,1);delete P.links[q.id];if(P.linksD)delete P.linksD[q.id];
  if(ids.size){questions=questions.filter(y=>!ids.has(y.id));window._kcNoUndo=Date.now();saveQ();}   /* v231 : un seul message « Annuler » (celui de l'annale remet aussi la question du QCM) */
  V.qById.delete(q.id);V.qIdx=null;tr().delete(q.id);K().TS.filter(t=>t.q===q.id).slice().forEach(t=>K().tsRemove(t,true));
  if(V.sel&&V.sel.type==='q'&&V.sel.id===q.id)V.sel=null;if(V.selCur===q.id)V.selCur=null;
  hist(nameOf(q)+' supprimée',{k:'del',id:q.id});done();A().toast(`${nameOf(q)} supprimée${ids.size?' (aussi dans le QCM)':''}`);
}
function restore(id,quiet){
  const V=VV(),P=V.P,k=(P.qdel||[]).findIndex(x=>x.q.id===id);if(k<0)return false;const x=P.qdel[k];P.qdel.splice(k,1);if(!P.qdel.length)delete P.qdel;
  P.qs.splice(Math.min(x.i,P.qs.length),0,x.q);if(x.l)P.links[id]=x.l;if(x.d&&P.linksD)P.linksD[id]=x.d;V.qById.set(id,x.q);V.qIdx=null;
  (x.dups||[]).forEach(d=>{const y=V.qById.get(d);if(y)y.dup=id;});
  const C=new Set((G('courses',[])||[]).map(c=>c.id)),H=new Set((G('questions',[])||[]).map(q=>q.id)),R=(x.qcm||[]).filter(y=>C.has(y.q.courseId)&&!H.has(y.q.id));
  if(R.length){R.forEach(y=>{questions.push(y.q);if(y.f)favoritedQuestions[y.q.id]=true;});saveQ();}
  FC=null;if(!x.q.mod){delete x.q.bx;}
  if(!quiet){P.hist=(P.hist||[]).filter(h=>!(h.aq&&h.aq.k==='del'&&h.aq.id===id));done();A().toast(`${nameOf(x.q)} remise`,null,2200);}
  return true;
}
/* Annuler (bouton du message, Ctrl / ⌘ + Z) : appelé par undoLastFix */
function undo(h){
  if(h.k==='del')restore(h.id,true);
  else{const q=VV().qById.get(h.id);if(!q)return;const o0=q.o0||h.o0;set(q,h.v);if(h.mod){q.mod=1;q.o0=o0;place(q);}else{delete q.mod;delete q.o0;delete q.bx;}}
  if(window.kcAhTouch)setTimeout(window.kcAhTouch,900);
}

/* ═════════ 6. La petite barre ═════════ */
const B=(a,q,ic,t,c)=>`<button type="button" class="k166-b${c?' '+c:''}" data-aq="${a}" data-q="${q.id}" aria-label="${t}"><span class="ms${c&&/\bon\b/.test(c)&&a==='fav'?' f':''}">${ic}</span></button>`;
function btns(q){
  const f=isFav(q),t=tr().get(q.id),X=window.kcMyExpl,xp=X&&X.has(q);
  return B('fav',q,'star',f?'Retirer des favoris':'Mettre en favori',f?'on':'')
    +B('tr',q,t&&t.busy?'progress_activity':'translate',t?'Remettre le texte d’origine':'Traduire cette question',t?(t.busy?'busy':'on'):'')
    +B('ex',q,'psychology_alt','Expliquer avec l’IA')+(X?B('xp',q,xp?'sticky_note_2':'note_add',xp?'Voir mon explication':'Coller une explication',xp?'on':''):'')+B('ed',q,'edit',q.mod?'Modifier (déjà modifiée par toi)':'Modifier la question')+B('del',q,'delete','Supprimer la question','del');
}
/* sur le PDF : l'étoile d'un favori et la langue d'une question traduite restent visibles, le reste apparaît avec la souris */
const bar=q=>`<span class="k166-bar${isFav(q)?' fv':''}${tr().has(q.id)?' td':''}" role="group" aria-label="${esc(nameOf(q))}">${btns(q)}</span>`;
const card=q=>`<span class="k166-cb" role="group">${btns(q).replace(/ aria-label="([^"]*)"/g,' title="$1" aria-label="$1"')}</span>`;   /* v167 : sur le PDF, le nom du bouton s'affiche juste au-dessus de lui (kc-v167.css) */
/* texte montré dans la liste de droite (traduit si demandé) */
const shown=q=>{const t=tr().get(q.id);return t&&t.text?{text:t.text,answers:t.answers}:{text:q.text,answers:q.answers.map(txt)};};
const gone=x=>`<div class="ca-qiw"><div class="ca-qi k166-dl"><span class="ca-qm"><span>${esc(nameOf(x.q))}</span></span><span class="ca-qt2">${esc(x.q.text)}</span></div><button class="ca-rest" data-aq="back" data-q="${x.q.id}" title="Remettre cette question"><span class="ms">undo</span>Remettre</button></div>`;
function act(a,id){
  const V=VV();if(!V)return;if(a==='back'){restore(id);return;}
  const q=V.qById.get(id);if(!q)return;
  if(a==='fav')fav(q);else if(a==='tr')trToggle(q);else if(a==='xp'){if(window.kcMyExpl)window.kcMyExpl.open(q);}else if(a==='ed')edit(q);else if(a==='del')del(q);
}
/* anciennes questions cachées sur la page p / question modifiée ou supprimée à cet endroit */
const covers=p=>{const V=VV(),o=[];if(V&&V.P)(V.P.qdel||[]).map(x=>x.q).concat((V.P.qs||[]).filter(q=>q.mod)).forEach(q=>(q.bx||[]).forEach(b=>{if(b[0]===p)o.push({id:'qc'+q.id+b[0],t:'wo',p,rects:[[b[1],b[2],b[3],b[4]]]});}));return o;};
function at(p,x,y){const V=VV();if(!V||!V.P)return null;const on=q=>(q.bx||[]).some(b=>b[0]===p&&x>=b[1]&&x<=b[3]&&y>=b[2]&&y<=b[4]);
  const d=(V.P.qdel||[]).find(z=>on(z.q));if(d)return{q:d.q,del:1};const q=(V.P.qs||[]).find(z=>z.mod&&on(z));return q?{q}:null;}
/* v231 : le nom d'un bouton (PDF) se pose sous le cadre de la question : son texte reste lisible ; après un clic, plus de nom tant que la souris n'a pas quitté les boutons */
let ntX=0,ntY=0;   /* place du clic : la page est redessinée sous la souris immobile, ce n'est pas un départ */
D.addEventListener('pointerover',e=>{const t=e.target;if(!t.closest)return;const v=t.closest('#ca-viewer');if(!v)return;const b=t.closest('.k167-f .k166-b');if(!t.closest('.k167-f')&&Math.hypot(e.clientX-ntX,e.clientY-ntY)>10)v.classList.remove('k231-nt');if(!b)return;
  const z=b.closest('.ca-qz');if(z)b.style.setProperty('--k231y',Math.max(5,Math.round(z.getBoundingClientRect().bottom-b.getBoundingClientRect().bottom+4))+'px');},{passive:true});
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ca-viewer .k167-f .k166-b');if(b){ntX=e.clientX;ntY=e.clientY;b.closest('#ca-viewer').classList.add('k231-nt');}},true);
window.kcAnnQ={hidden,covers,at,bar,card,act,isFav,shown,gone,paint,edObjs,undo,fav,del,restore,trToggle,edit,apply,twins,_tr:tr};
})();
