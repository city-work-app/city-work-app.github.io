/* ═══════════════════════════════════════════════════════════════════════════
   kc-pdf-outils.js — retours du 2 décembre, 3e série
   1. Panneau « cours » du QCM = même barre que Cours ↔ Annales (retour / avancer, cacher les surlignages)
   2. Chercher un mot (Ctrl/⌘ + F) dans le cours, l'annale ou le cours du QCM
   3. Survol d'un thème : de quoi il parle, de quelle page à quelle page
   4. Télécharger le document modifié · extraire un ou plusieurs Temas · consigne du Studio à copier
   5. Un PDF qui regroupe tous les cours → chaque Tema rangé dans son cours
   Utilise window._k91 (kc-pdf-lecteur.js), window._k90 (kc-pdf-sommaire.js), window._kstDebug (kc-study.js).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),K=()=>window._k91;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const ST=()=>window._kstDebug&&window._kstDebug.ST;
const inCA=()=>!!$('ca-viewer');
const inST=()=>!inCA()&&D.body.classList.contains('kst-on')&&!!(K()&&K().studyV());
const curDoc=()=>{if(!inCA())return 'study';const V=K().VV(),a=window._caApi;return a.isSplit()?(V.focusDoc||'course'):V.doc;};

/* ═════════ v228 : barres de couleur dessinées dans la marge gauche du cours (petite barre orange d'un titre, bande au bord de la page) ═════════
   Elles font partie du PDF (décor des diapos). Elles sont repeintes avec la couleur juste à côté, sur l'image de la page seulement : le fichier n'est pas changé.
   Une lettre, une case de tableau ou une photo n'est jamais touchée : il faut une couleur unie, étroite, haute, avec un fond uni de chaque côté.
   Menu ⋮ → « Cacher les barres de couleur du bord » (kp_pdf_bars : '0' = montrées). */
const BARM=new Map();let BARN=0;
const barsHid=()=>LS('kp_pdf_bars','1')!=='0';
function barsFind(cv){
  const w=72,W=720,H=Math.max(8,Math.round(W*cv.height/cv.width)),c=D.createElement('canvas');c.width=w;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(cv,0,0,cv.width*.1,cv.height,0,0,w,H);
  const A=x.getImageData(0,0,w,H).data,at=(u,v)=>(v*w+u)*4,df=(i,c)=>Math.abs(A[i]-c[0])+Math.abs(A[i+1]-c[1])+Math.abs(A[i+2]-c[2]),n=new Map();
  for(let i=0;i<A.length;i+=20){const k=(A[i]>>3)<<10|(A[i+1]>>3)<<5|A[i+2]>>3;n.set(k,(n.get(k)||0)+1);}
  let bk=0,bn=0;n.forEach((v,k)=>{if(v>bn){bn=v;bk=k;}});const bg=[(bk>>10)*8+4,(bk>>5&31)*8+4,(bk&31)*8+4],L=new Uint8Array(w*H),B=[];
  const solid=(u,v0,v1)=>{if(u<0||u>=w)return true;const c=[0,0,0];let k=0;for(let v=v0;v<=v1;v++){const i=at(u,v);for(let z=0;z<3;z++)c[z]+=A[i+z];k++;}for(let z=0;z<3;z++)c[z]/=k;let ok=0;for(let v=v0;v<=v1;v++)if(df(at(u,v),c)<36)ok++;return ok>=k*.86;};
  /* bande du bord, même très pâle : de haut en bas, la couleur change toujours au même endroit */
  {const N=new Map();let k=0;for(let v=2;v<H-2;v+=2){k++;const i=at(0,v),c=[A[i],A[i+1],A[i+2]];let u=1;while(u<22&&df(at(u,v),c)<10)u++;if(u<22)N.set(u,(N.get(u)||0)+1);}
    let bu=0,m=0;N.forEach((_,u)=>{const t=(N.get(u-1)||0)+(N.get(u)||0)+(N.get(u+1)||0);if(t>m){m=t;bu=u;}});
    if(m>=k*.7&&solid(0,2,H-3)){let e=bu;while(e<24&&!solid(e,2,H-3))e++;B.push({r:[0,0,Math.min(24,e+1),H],edge:true});for(let v=0;v<H;v++)for(let u=0;u<=e;u++)L[v*w+u]=1;}}
  for(let s=0;s<L.length;s++){if(L[s])continue;L[s]=1;const i0=s*4;if(df(i0,bg)<22)continue;const c=[A[i0],A[i0+1],A[i0+2]],u=s%w;
    if(u>1&&Math.max(...c)-Math.min(...c)<22)continue;   /* gris ou noir au milieu : trait de cadre ou lettre */
    const Q=[s];let u0=u,u1=u,v0=(s-u)/w,v1=v0;
    for(let k=0;k<Q.length;k++){const t=Q[k],a=t%w,b=(t-a)/w;if(a<u0)u0=a;if(a>u1)u1=a;if(b<v0)v0=b;if(b>v1)v1=b;
      if(a>0&&!L[t-1]&&df((t-1)*4,c)<46){L[t-1]=1;Q.push(t-1);}if(a<w-1&&!L[t+1]&&df((t+1)*4,c)<46){L[t+1]=1;Q.push(t+1);}if(b>0&&!L[t-w]&&df((t-w)*4,c)<46){L[t-w]=1;Q.push(t-w);}if(b<H-1&&!L[t+w]&&df((t+w)*4,c)<46){L[t+w]=1;Q.push(t+w);}}
    const bw=u1-u0+1,bh=v1-v0+1,edge=u0<=1&&bh>=H*.6&&bw<=W*.03;
    if(!edge&&(bw<3||bw>W*.021||bh<H*.045||bh<bw*2.5||bh<H*.2&&(v0+v1)/2>H*.6))continue;   /* petite barre en bas de page : une case parmi d'autres, pas un titre */if(Q.length<bw*bh*.8)continue;
    if(!edge&&(!solid(u0-3,v0+2,v1-2)||!solid(u1+3,v0+2,v1-2)))continue;if(edge&&!solid(u1+3,v0+2,v1-2)&&bw>6)continue;
    B.push({r:[u0,v0,u1+1,v1+1],edge});}
  /* trois petites barres côte à côte = une seule zone */
  for(let ch=true;ch;){ch=false;for(let i=0;i<B.length&&!ch;i++)for(let j=i+1;j<B.length;j++){const a=B[i].r,b=B[j].r;if(B[i].edge||B[j].edge||Math.abs(a[1]-b[1])>4||Math.abs(a[3]-b[3])>4||Math.max(a[0],b[0])-Math.min(a[2],b[2])>9)continue;B[i].r=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];B.splice(j,1);ch=true;break;}}
  return B.map(b=>({edge:b.edge,r:[b.r[0]/W,b.r[1]/H,b.r[2]/W,b.r[3]/H]}));
}
/* cv = page qui vient d'être dessinée, pas encore affichée */
window.kcBars=(cv,pdf,p)=>{
  if(!cv||!cv.width||!barsHid())return 0;
  try{const k=(pdf?pdf._k228||(pdf._k228='b'+(++BARN)):'x')+':'+p;let B=pdf?BARM.get(k):null;if(!B){B=barsFind(cv);BARM.set(k,B);if(BARM.size>3000)BARM.delete(BARM.keys().next().value);}
    if(!B.length)return 0;const x=cv.getContext('2d'),W=cv.width,H=cv.height,m=Math.max(1,Math.round(W*.0016));x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.imageSmoothingEnabled=false;
    B.filter(b=>b.edge).forEach(b=>{const e=Math.ceil(b.r[2]*W)+m;x.drawImage(cv,Math.min(W-1,e+1),0,1,H,0,0,e+1,H);});   /* bande du bord : la colonne juste à droite, étirée */
    B.filter(b=>!b.edge).forEach(b=>{const a=Math.max(0,Math.floor(b.r[0]*W)-m),c=Math.ceil(b.r[2]*W)+m,t=Math.max(0,Math.floor(b.r[1]*H)-m),d=Math.min(H,Math.ceil(b.r[3]*H)+m);   /* petite barre : la ligne juste au-dessus, étirée (un cadre fin derrière reste entier) */
      const y=t>2?t-2:Math.min(H-1,d+2);x.drawImage(cv,a,y,c-a,1,a,t,c-a,d-t);});
    x.restore();return B.length;}catch(e){console.warn('[kc-pdf-outils] barres du bord',e);return 0;}
};
window.kcBarsHid=barsHid;
window.kcBarsSet=on=>{SS('kp_pdf_bars',on?'1':'0');if(window._caReBars)window._caReBars();if(window._kstReBars)window._kstReBars();notify(on?'Barres de couleur du bord cachées':'Barres de couleur du bord affichées');};

/* ═════════ 1. Barre du panneau ═════════ */
window.kc96=function(a,btn){
  if(a==='find')findOpen();
  else if(a==='dl')dlOpen(btn);
  else if(a==='hl')caHl();
  else if(a==='nav')stNav(+btn.dataset.n);
  else if(a==='org')window.kcStudyPages();   /* v233 (kc-themes-pdf.js) */
};
function caHl(){const v=$('ca-viewer');if(!v)return;const on=!v.classList.contains('k96-hlhid');v.querySelectorAll('.ca-mk.flash').forEach(m=>m.classList.remove('flash'));v.classList.toggle('k96-hlhid',on);SS('kp_k96_cahl',on?'0':'1');caHlUi();if(window._caReAnn)window._caReAnn();if(window.kcNatAll)window.kcNatAll();window._caApi.toast(on?'Surlignages cachés':'Surlignages affichés',null,1800);}
function caHlUi(){const v=$('ca-viewer'),b=$('k96-cahl');if(!v||!b)return;const hid=v.classList.contains('k96-hlhid');b.classList.toggle('on',hid);b.title=hid?'Montrer les surlignages':'Cacher les surlignages';}
new MutationObserver(ms=>{for(const m of ms){m.addedNodes.forEach(n=>{if(n.id==='ca-viewer'){if(LS('kp_k96_cahl','1')==='0')n.classList.add('k96-hlhid');setTimeout(caHlUi,120);}});m.removedNodes.forEach(n=>{if(n.id==='ca-viewer')findClose();});}}).observe(D.body,{childList:true});
/* QCM : « Surlignages cachés » cache aussi ceux faits avec « Modifier le PDF » */
function stHl(){const p=$('kst'),S=ST();if(!p||!S)return;const b=p.querySelector('.kst-hlb');const on=!!(b&&b.classList.contains('off'))&&!p._k96show;if(p.classList.contains('k96-hlhid')===on)return;p.classList.toggle('k96-hlhid',on);if(window.kcNatAll)window.kcNatAll();}   /* v209 : la réponse demandée se montre seule, les autres surlignages restent cachés */
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#kst [data-st]');if(!b)return;const p=$('kst');if(b.dataset.st==='hl')p._k96show=false;setTimeout(stHl,0);});
D.addEventListener('kst-rendered',()=>stHl());
/* je surligne alors que c'est caché → mes surlignages réapparaissent (la réponse du cours, elle, reste cachée) */
let nHl=0;
setInterval(()=>{if(!inST())return;const k=K();const n=k.edList('study').filter(o=>o.t==='hl').length;const p=$('kst');if(n>nHl&&nHl>=0&&p._k96cid===k.SV.cid&&p.classList.contains('k96-hlhid')){p._k96show=true;stHl();}p._k96cid=k.SV.cid;nHl=n;if(!p.classList.contains('k96-hlhid')!==!(p.querySelector('.kst-hlb.off')&&!p._k96show))stHl();},500);
/* revenir à l'endroit d'avant / d'après (panneau du QCM) */
const NV={b:[],f:[],last:null,cid:null,lock:0};
const npos=()=>{const s=$('kst-sc');if(!s)return null;const p=K().curP('study'),el=K().pageEl('study',p);if(!el)return null;const r=el.getBoundingClientRect();return {p,f:(s.getBoundingClientRect().top+s.clientHeight/3-r.top)/r.height};};
function nui(){const n=$('k96-nav');if(!n)return;n.children[0].disabled=!NV.b.length;n.children[1].disabled=!NV.f.length;}
let nT=0;
D.addEventListener('scroll',e=>{if(!e.target||e.target.id!=='kst-sc'||!K())return;const s=e.target,S=ST();if(!S)return;
  if(NV.cid!==S.cid){NV.b=[];NV.f=[];NV.last=null;NV.cid=S.cid;nui();}
  const t=s.scrollTop;if(NV.last&&Date.now()>NV.lock&&Math.abs(t-NV.t0)>s.clientHeight*1.3){const z=NV.b[NV.b.length-1];if(!z||z.p!==NV.last.p){NV.b.push(NV.last);if(NV.b.length>40)NV.b.shift();NV.f=[];nui();}NV.last=null;}
  clearTimeout(nT);nT=setTimeout(()=>{NV.last=npos();NV.t0=s.scrollTop;},260);},true);
function stNav(d){const from=d<0?NV.b:NV.f,to=d<0?NV.f:NV.b,x=from.pop();if(!x)return;const c=npos();if(c)to.push(c);NV.lock=Date.now()+900;const s=$('kst-sc'),el=K().pageEl('study',x.p);if(el){const r=el.getBoundingClientRect();s.scrollTop+=r.top+x.f*r.height-(s.getBoundingClientRect().top+s.clientHeight/3);}nui();}

/* ═════════ 2. Chercher un mot ═════════ */
const F={doc:'course',q:'',hits:[],i:-1,run:0,idx:new Map()};
const sq=t=>fold(K().fixText(String(t))).replace(/\s+/g,'');
function findOpen(){
  if(!inCA()&&!inST())return;
  const host=inCA()?$('ca-viewer'):$('kst').querySelector('.kst-bar');
  let b=$('k96-fb');const d=curDoc();
  if(b&&b.parentNode!==host){b.remove();b=null;}
  if(!b){b=D.createElement('div');b.id='k96-fb';b.className='k96-fb';
    b.innerHTML=`<span class="ms">search</span><input type="text" placeholder="Chercher un mot…" spellcheck="false" autocomplete="off">
      ${inCA()&&!K().VV().P.solo?'<span class="k96-fd"><button data-fd="course">Cours</button><button data-fd="annale">Annale</button></span>':''}
      <span class="k96-fn"></span><button data-f="-1" title="Précédent (Maj + Entrée)"><span class="ms">keyboard_arrow_up</span></button><button data-f="1" title="Suivant (Entrée)"><span class="ms">keyboard_arrow_down</span></button><button data-f="x" title="Fermer (Échap)"><span class="ms">close</span></button>`;
    host.appendChild(b);
    const i=b.querySelector('input');let t=0;
    i.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>findRun(i.value),160);});
    i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(F.q!==i.value.trim())findRun(i.value);else findGo(e.shiftKey?-1:1);}else if(e.key==='Escape'){e.preventDefault();findClose();}});
    ['keyup','keypress'].forEach(k=>i.addEventListener(k,e=>e.stopPropagation()));
    b.addEventListener('pointerdown',e=>e.stopPropagation());
    b.addEventListener('click',e=>{e.stopPropagation();const x=e.target.closest('button');if(!x)return;if(x.dataset.fd){F.doc=x.dataset.fd;docUi();findRun(i.value);i.focus();}else if(x.dataset.f==='x')findClose();else findGo(+x.dataset.f);});
  }
  F.doc=d;docUi();const i=b.querySelector('input');
  const sel=K().SEL;if(sel&&sel.words&&sel.words.length&&sel.words.length<8)i.value=sel.words.map(w=>K().fixText(w.t)).join(' ');
  i.focus();i.select();if(i.value.trim())findRun(i.value);
}
function docUi(){D.querySelectorAll('#k96-fb [data-fd]').forEach(x=>x.classList.toggle('on',x.dataset.fd===F.doc));}
function findClose(){F.run++;F.q='';F.hits=[];F.i=-1;const b=$('k96-fb');if(b)b.remove();D.querySelectorAll('.k96-fl').forEach(x=>x.remove());}
function cntUi(busy){const n=D.querySelector('#k96-fb .k96-fn');if(n)n.textContent=!F.q?'':F.hits.length?`${F.i+1} / ${F.hits.length}${busy?'…':''}`:busy?'Recherche…':F.doc==='study'&&window.kcStudyOnlyOn&&window.kcStudyOnlyOn()?'Rien dans tes thèmes':'Rien trouvé';}
async function pageStr(V,doc,p){
  const key=K().tkeyOf(V,doc,p);if(F.idx.has(key))return F.idx.get(key);
  const pg=await V.pdf[doc].getPage(p),tc=await pg.getTextContent();if(window.kcPolice)await window.kcPolice.fix(pg,tc);let s='',ly=null;
  tc.items.forEach(i=>{const y=i.transform?Math.round(i.transform[5]):0;s+=(ly!=null&&ly!==y?' ':'')+i.str;ly=y;});
  const v=sq(s);F.idx.set(key,v);return v;
}
const cntIn=(s,q)=>{let n=0,i=-1;while((i=s.indexOf(q,i+1))>=0)n++;return n;};
async function findRun(txt){
  const q=String(txt||'').trim();F.q=q;F.hits=[];F.i=-1;const my=++F.run;D.querySelectorAll('.k96-fl').forEach(x=>x.remove());
  if(sq(q).length<2){F.q='';cntUi();return;}
  const doc=F.doc;
  if(inCA()&&!window._caApi.isSplit()&&window._caApi.V.doc!==doc){const b=D.querySelector(`#ca-viewer .ca-seg-doc [data-d="${doc}"]`);if(b)b.click();await new Promise(r=>setTimeout(r,300));}
  const V=K().VV();for(let k=0;k<40&&V&&!V.pdf[doc];k++)await new Promise(r=>setTimeout(r,100));
  if(!V||!V.pdf[doc]||my!==F.run)return;
  const n=V.pdf[doc].numPages,c=Math.max(1,K().curP(doc)),Q=sq(q);cntUi(true);
  /* d'abord à partir de la page où on est, puis le début */
  const ord=[];for(let p=c;p<=n;p++)ord.push(p);for(let p=1;p<c;p++)ord.push(p);
  if(doc==='study'&&window.kcStudyPageOk)ord.splice(0,ord.length,...ord.filter(window.kcStudyPageOk));   /* v150 : seulement les thèmes du QCM */
  let t=performance.now(),cur=null;
  for(let i=0;i<ord.length;i+=6){
    const ps=ord.slice(i,i+6),S=await Promise.all(ps.map(p=>pageStr(V,doc,p).catch(()=>'')));
    if(my!==F.run)return;
    ps.forEach((p,k)=>{const m=cntIn(S[k],Q);for(let z=0;z<m;z++)F.hits.push({p,k:z});});
    F.hits.sort((a,b)=>a.p-b.p||a.k-b.k);
    if(F.hits.length&&!cur){const h=F.hits[0];cur=h;F.i=0;findShow();}
    else if(cur)F.i=F.hits.indexOf(cur=F.cur||cur);
    if(performance.now()-t>60){cntUi(true);await new Promise(r=>setTimeout(r));t=performance.now();}
  }
  cntUi();if(!F.hits.length)return;paintAll();
}
function findGo(d){if(!F.hits.length)return;F.i=(F.i+d+F.hits.length)%F.hits.length;findShow();}
async function findShow(){
  const h=F.hits[F.i];if(!h)return;F.cur=h;cntUi();const doc=F.doc,el=K().pageEl(doc,h.p),sc=K().scrollerOf(doc);if(!el||!sc)return;
  if(doc!=='study'&&window._caApi.prime)window._caApi.prime(doc,h.p);
  const R=await rectsOf(el,doc,h.p);const r=R[h.k]&&R[h.k][0],y=el.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop+(r?r[1]*el.clientHeight:0)-sc.clientHeight*.35;
  sc.scrollTo({top:Math.max(0,y),behavior:Math.abs(sc.scrollTop-y)>sc.clientHeight*2?'auto':'smooth'});paintAll();
}
async function rectsOf(el,doc,p){
  const T=await K().pageText(doc,p);if(!T||!F.q)return [];const Q=sq(F.q);let s='';const map=[];
  T.words.forEach((w,i)=>{const t=sq(w.t);for(let k=0;k<t.length;k++)map.push([i,k/t.length,(k+1)/t.length]);s+=t;});
  const out=[];let i=-1;while((i=s.indexOf(Q,i+1))>=0){const by=new Map();for(let k=i;k<i+Q.length;k++){const [wi,a,b]=map[k],w=T.words[wi],x0=w.x0+(w.x1-w.x0)*a,x1=w.x0+(w.x1-w.x0)*b,r=by.get(w.li);if(r){r[0]=Math.min(r[0],x0);r[2]=Math.max(r[2],x1);}else by.set(w.li,[x0,w.y0,x1,w.y1]);}out.push([...by.values()]);}
  return out;
}
async function paint(el){
  const doc=el.dataset.doc||'study',p=+el.dataset.p;let l=el.querySelector('.k96-fl');
  if(!F.q||doc!==F.doc||!F.hits.some(h=>h.p===p)){if(l)l.remove();return;}
  const R=await rectsOf(el,doc,p);l=el.querySelector('.k96-fl');if(!F.q)return;if(!l){l=D.createElement('div');l.className='k96-fl';el.appendChild(l);}
  const c=F.hits[F.i];
  l.innerHTML=R.map((rs,k)=>rs.map(r=>`<i class="${c&&c.p===p&&c.k===k?'cur':''}" style="left:${(r[0]*100).toFixed(2)}%;top:${(r[1]*100).toFixed(2)}%;width:${((r[2]-r[0])*100).toFixed(2)}%;height:${((r[3]-r[1])*100).toFixed(2)}%"></i>`).join('')).join('');
}
function paintAll(){K().pagesOf(F.doc).forEach(el=>{if(el.dataset.r||el.dataset.done)paint(el);});}
['ca-rendered','kst-rendered'].forEach(k=>D.addEventListener(k,e=>{if(F.q)paint(e.target);}));
D.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&(e.key==='f'||e.key==='F')&&(inCA()||inST()&&D.body.dataset.screen==='quiz')){e.preventDefault();e.stopPropagation();findOpen();}
  else if(e.key==='Escape'&&$('k96-fb')){e.preventDefault();e.stopPropagation();findClose();}
},true);
/* l'ancienne case « Chercher dans le cours… » ouvre la nouvelle recherche */
D.addEventListener('focusin',e=>{if(e.target.id==='kst-q'&&inST()){const v=e.target.value;e.target.blur();findOpen();const i=D.querySelector('#k96-fb input');if(i&&v)i.value=v;}});

/* ═════════ 3. Survol d'un thème ═════════ */
let tipT=0,tipB=null;
function tipOff(){clearTimeout(tipT);tipB=null;const t=$('k96-tip');if(t)t.remove();}
function themesOf(doc){const Z=window._k90;if(!Z)return [];return (doc==='study'?Z.KS.T:doc==='annale'?Z.CA.TA:Z.CA.T)||[];}
const pagesN=doc=>{const V=K().VV();return V&&V.pdf[doc]?V.pdf[doc].numPages:0;};
const range=(T,i,doc)=>{const n=pagesN(doc)||T[i].p,x=T.find((t,k)=>k>i&&t.p>=T[i].p);if(T[i].k150)return [T[i].p,T[i].b];return [T[i].p,x?Math.max(T[i].p,doc==='annale'?x.p:x.p-1):n];};
function tipShow(b){
  const doc=b.closest('#kst')?'study':b.closest('#ca-scroll-annale')?'annale':'course',T=themesOf(doc),i=+b.dataset.i,t=T[i];if(!t||!b.isConnected)return;
  const [a,z]=range(T,i,doc),o=D.createElement('div');o.id='k96-tip';o.className='k96-tip';let ex='';
  if(doc==='annale'){const R=t.R,nq=t.nq;ex=`${nq?`<span><i class="ms">quiz</i>${nq} question${nq>1?'s':''}</span>`:''}${R?`<span><i class="ms">menu_book</i>Dans le cours : page ${R.a} à ${R.b}</span>`:''}`;}
  o.innerHTML=`<small>${esc(t.label)}</small><b>${esc(t.tt||t.title||t.label)}</b><span><i class="ms">description</i>${a===z?`Page ${a}`:`De la page ${a} à la page ${z}`}${doc==='annale'?' de l’annale':` · ${z-a+1} page${z>a?'s':''}`}</span>${ex}`;
  tipOff();D.body.appendChild(o);const r=b.getBoundingClientRect();
  o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.left+r.width/2-o.offsetWidth/2)))+'px';o.style.top=Math.round(r.bottom+10+o.offsetHeight>innerHeight?r.top-o.offsetHeight-10:r.bottom+10)+'px';tipB=b;
}
D.addEventListener('pointerover',e=>{const b=e.target.closest&&e.target.closest('.k90-tocb[data-k90="go"]');if(b===tipB)return;tipOff();if(!b||e.pointerType==='touch')return;tipB=b;tipT=setTimeout(()=>tipShow(b),550);},true);
/* v231 : la bande des thèmes glisse sous la souris sans qu'elle bouge (clic, molette, flèches) : aucun nouveau « survol » n'arrivait, la bulle ne revenait donc jamais.
   Dès que tout est immobile, on regarde quel thème est sous la souris. */
let TM=null,TA=0;D.addEventListener('pointermove',e=>{TM=e.pointerType==='touch'?null:[e.clientX,e.clientY];},{capture:true,passive:true});
const tipBack=ms=>{clearTimeout(TA);if(!TM||!D.querySelector('.k90-toc'))return;TA=setTimeout(()=>{if(!TM||D.hidden||$('k96-tip')||D.querySelector('.k90-toc.k91-drag'))return;const t=D.elementFromPoint(TM[0],TM[1]),b=t&&t.closest&&t.closest('.k90-tocb[data-k90="go"]');if(b){tipOff();tipB=b;tipShow(b);}},ms);};
['pointerdown','scroll','wheel'].forEach(k=>D.addEventListener(k,()=>{tipOff();tipBack(k==='pointerdown'?1100:480);},{capture:true,passive:true}));
D.addEventListener('pointerup',()=>tipBack(650),{capture:true,passive:true});

/* ═════════ 4. Télécharger / extraire ═════════ */
let PLP=null;
function pdfLib(){if(window.PDFLib)return Promise.resolve(window.PDFLib);if(!PLP)PLP=new Promise((res,rej)=>{const s=D.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';s.onload=()=>res(window.PDFLib);s.onerror=()=>{PLP=null;rej(new Error('connexion internet nécessaire la première fois'));};D.head.appendChild(s);});return PLP;}
const bufOf=doc=>{const V=K().VV();if(doc==='study'){const S=ST();return S&&S.rec&&S.rec.buf;}return V&&V.P[doc==='annale'?'annale':'course'];};
const nameOf=doc=>{const V=K().VV();let n=doc==='study'?(ST().rec.name||'Cours'):doc==='annale'?V.P.annaleName||'Annale':V.P.courseName||V.P.name||'Cours';return n.replace(/\.pdf$/i,'').trim();};
const safe=n=>String(n).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,120);
function save(bytes,name){const u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=D.createElement('a');a.href=u;a.download=safe(name)+'.pdf';D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
const b64=u=>{const s=atob(u.split(',')[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;};
/* lettres que la police de base du PDF ne connaît pas (texte invisible, seulement pour que l'IA le lise) */
const WA=new Set([...'€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ']);
const wa=t=>[...String(t).replace(/[≥]/g,'>=').replace(/[≤]/g,'<=').replace(/→/g,'->').replace(/[−]/g,'-').replace(/α/g,'alfa').replace(/β/g,'beta').replace(/γ/g,'gamma').replace(/δ/g,'delta').replace(/Δ/g,'Delta').replace(/[μ]/g,'µ').replace(/λ/g,'lambda').replace(/Ω/g,'ohm').replace(/[✓✔✅]/g,'(v)').replace(/ /g,' ')].map(c=>{const k=c.codePointAt(0);return k>=32&&k<127||k>=161&&k<=255||WA.has(c)?c:k===10||k===9?' ':'';}).join('');
/* texte ajouté → image nette (même police et mêmes couleurs qu'à l'écran) */
function txImg(o,W,H){
  const S=Math.max(2.5,Math.min(5,2200/W)),fam=o.fam||K().ffCss(o.ff),fs=o.fs*H,lh=o.lh?o.lh*H:fs*1.25,pad=o.lh?0:fs*.19,pt0=o.lh?0:fs*.06,tol=fs*.3,w=o.w*W-pad*2,runs=o.rich||[{t:o.text||''}];
  const c=D.createElement('canvas'),x=c.getContext('2d'),font=r=>`${r.i?'italic ':''}${(r.b!=null?r.b:o.bold)?700:400} ${fs*S}px ${fam}`,sp=()=>{if(o.ls)try{x.letterSpacing=(o.ls*fs*S).toFixed(2)+'px';}catch(e){}};   /* v231 : lettres écartées */
  const toks=[];runs.forEach(r=>String(r.t).split(/(\n|\s+)/).forEach(t=>{if(t)toks.push({t,r});}));
  const lines=[[]];let lw=0;
  toks.forEach(k=>{if(k.t.includes('\n')){(k.t.match(/\n/g)||[]).forEach(()=>lines.push([]));lw=0;return;}x.font=font(k.r);sp();k.w=x.measureText(k.t).width/S;const bl=/^\s+$/.test(k.t);if(!o.np&&!bl&&lw+k.w>w+tol&&lines[lines.length-1].length){lines.push([]);lw=0;}if(bl&&!lw)return;lines[lines.length-1].push(k);lw+=k.w;});
  const h=Math.max(o.h*H,lines.length*lh+pt0*2),wd=o.w*W+tol*1.5;c.width=Math.ceil(wd*S);c.height=Math.ceil(h*S);
  if(o.bg){x.fillStyle=o.bg;x.fillRect(0,0,o.w*W*S,c.height);}
  x.textBaseline='alphabetic';const text=[];
  lines.forEach((L,i)=>{let px=pad;const top=pt0+i*lh,y=top+lh/2+fs*.34;text.push({y,px,t:L.map(k=>k.t).join(''),g:L.reduce((a,k)=>{const z=a[a.length-1];if(z&&z.r===k.r){z.t+=k.t;z.w+=k.w;}else a.push({r:k.r,t:k.t,w:k.w,x:a.reduce((n,q)=>n+q.w,pad)});return a;},[])});L.forEach(k=>{x.font=font(k.r);sp();if(k.r.h){x.fillStyle=k.r.h;x.fillRect(px*S,top*S,k.w*S,lh*S);}x.fillStyle=k.r.c||o.color||'#222';x.fillText(k.t,px*S,y*S);if(k.r.u){if(typeof k.r.u==='string')x.fillStyle=k.r.u;x.fillRect(px*S,(y+fs*.12)*S,k.w*S,Math.max(1,fs*.08*S));}if(k.r.s){x.fillStyle=typeof k.r.s==='string'?k.r.s:k.r.c||o.color||'#222';x.fillRect(px*S,(y-fs*.28)*S,k.w*S,Math.max(1,fs*.08*S));}px+=k.w;});});
  return {src:c.toDataURL('image/png'),h,w:wd,text,fs};
}
async function pageCanvas(pdf,p,w,bare){const pg=await pdf.getPage(p),v1=pg.getViewport({scale:1}),vp=pg.getViewport({scale:w/v1.width}),c=D.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);await pg.render(Object.assign({canvasContext:c.getContext('2d'),viewport:vp},bare?{annotationMode:0}:{})).promise;return c;}
/* v228 : page refaite en image → les surlignages du PDF (avec leurs numéros « Q369 ») restent de vraies annotations. Avant : fondus dans l'image,
   il en restait des bouts derrière la puce et autour du texte modifié. Ceux d'un texte enlevé, déplacé ou déjà coloré partent avec lui. */
function keepAn(L,page,vp,W,H,list,T){
  const N=L.PDFName.of.bind(L.PDFName),as=page.node.Annots();if(!as)return;const wo=list.filter(o=>o.t==='wo');
  const gone=(x,y)=>wo.some(o=>{if(!o.rects.some(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]))return false;const t=o.g&&list.find(z=>z.t==='tx'&&z.g===o.g);if(!t||(t.rich||[]).some(r=>r.h))return true;
    const x0=Math.min(...o.rects.map(r=>r[0])),y0=Math.min(...o.rects.map(r=>r[1])),q=t.o0||[x0+.002,y0+.0015];return Math.abs(t.x-q[0])>.006||Math.abs(t.y-q[1])>.006;});
  const mid=n=>{const P=[];for(let k=0;k+1<n.length;k+=2)P.push(vp.convertToViewportPoint(n[k],n[k+1]));const X=P.map(a=>a[0]/W),Y=P.map(a=>a[1]/H);return [(Math.min(...X)+Math.max(...X))/2,(Math.min(...Y)+Math.max(...Y))/2];},num=a=>a&&a.asArray?a.asArray().map(v=>v.asNumber()):[];
  const bx=n=>{const P=[];for(let k=0;k+1<n.length;k+=2)P.push(vp.convertToViewportPoint(n[k],n[k+1]));const X=P.map(a=>a[0]/W),Y=P.map(a=>a[1]/H);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];},nz=t=>String(t).replace(/\s+/g,'');
  /* textes réécrits sur place : leurs lignes [début, ligne de base, fin] */
  const ed=list.filter(t=>t.t==='tx'&&t.g&&(t.text||'').trim()).map(t=>{const R=wo.filter(o=>o.g===t.g).flatMap(o=>o.rects);if(!R.length)return null;const old=T?T.words.filter(w=>{const x=(w.x0+w.x1)/2,y=(w.y0+w.y1)/2;return R.some(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]);}).map(w=>w.t).join(''):'';if(nz(old)===nz(t.text))return null;
    const z=txImg(t,W,H);return {wo:R,ln:z.text.filter(l=>l.t.trim()).map(l=>{const e=l.g[l.g.length-1];return [t.x+l.px/W,t.y+l.y/H,t.x+(e.x+e.w)/W];})};}).filter(Boolean);
  for(let i=as.size()-1;i>=0;i--){try{const a=as.lookup(i);if(!a||!a.get){as.remove(i);continue;}const q=num(a.lookup(N('QuadPoints')));
    if(q.length>=8){const k=[],ch=new Map();let mv=0;for(let j=0;j+7<q.length;j+=8){const z=q.slice(j,j+8),m=mid(z);if(gone(...m))continue;const g=ed.find(g=>g.wo.some(r=>m[0]>=r[0]&&m[0]<=r[2]&&m[1]>=r[1]&&m[1]<=r[3]));if(g){if(!ch.has(g))ch.set(g,[]);ch.get(g).push(z);}else k.push(...z);}
      ch.forEach((Z,g)=>{   /* phrase réécrite et colorée en entier : la couleur prend la longueur du nouveau texte, comme à l'écran */
        const B=Z.map(bx),a=g.wo.reduce((s,r)=>s+r[2]-r[0],0),c=B.reduce((s,b)=>s+b[2]-b[0],0);if(c<a*.85||!g.ln.length){Z.forEach(z=>k.push(...z));return;}
        const x0=Math.min(...B.map(b=>b[0])),hh=B[0][3]-B[0][1],up=g.ln[0][1]-B[0][1];mv=1;
        g.ln.forEach((l,n)=>{const X0=n?l[0]:Math.min(x0,l[0]),Y0=l[1]-up;[[X0,Y0],[l[2],Y0],[X0,Y0+hh],[l[2],Y0+hh]].forEach(t=>k.push(...vp.convertToPdfPoint(t[0]*W,t[1]*H)));});});
      if(!k.length)as.remove(i);else if(mv||k.length<q.length){a.set(N('QuadPoints'),page.doc.context.obj(k));a.delete(N('AP'));const X=k.filter((v,j)=>j%2===0),Y=k.filter((v,j)=>j%2);a.set(N('Rect'),page.doc.context.obj([Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]));}}
    else{const r=num(a.lookup(N('Rect')));if(r.length===4&&gone(...mid(r)))as.remove(i);}}catch(e){}}
}
/* une page du PDF de sortie + mes modifications de cette page */
async function bake(L,out,page,doc,p,list,font){
  const V=K().VV(),pdf=V.pdf[doc],pg=await pdf.getPage(p),vp=pg.getViewport({scale:1}),W=vp.width,H=vp.height;if(window.kcPolice&&list.some(o=>/kcp /.test(o.fam||'')))await window.kcPolice.page(pg);   /* v235 : l'écriture du document */
  const pt=(x,y)=>vp.convertToPdfPoint(x*W,y*H),box=r=>{const a=pt(r[0],r[1]),b=pt(r[2],r[3]);return {x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(a[0]-b[0]),height:Math.abs(a[1]-b[1])};};
  const col=c=>{let m=String(c||'').match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return L.rgb((n>>16)/255,(n>>8&255)/255,(n&255)/255);}m=String(c).match(/(\d+)\D+(\d+)\D+(\d+)/);return m?L.rgb(+m[1]/255,+m[2]/255,+m[3]/255):L.rgb(1,1,1);};
  const rot=((page.getRotation().angle%360)+360)%360;
  /* image posée droite même si la page est tournée */
  const img=async(src,r,opt)=>{const b=b64(src),im=/^data:image\/png/.test(src)?await out.embedPng(b):await out.embedJpg(b);const B=box(r);
    if(!rot)page.drawImage(im,Object.assign({},B,opt));
    else{const a=pt(r[0],r[3]),w=(r[2]-r[0])*W,h=(r[3]-r[1])*H;page.drawImage(im,Object.assign({x:a[0],y:a[1],width:w,height:h,rotate:L.degrees(rot)},opt));}};
  const inv=(t,x,y,fs,wTo,sq)=>{const s=wa(t);if(!s.trim())return;const a=pt(x,y);let z=fs,tz=0;if(wTo&&sq){const w0=font.widthOfTextAtSize(s,fs);if(w0>0)tz=Math.max(40,Math.min(250,wTo/w0*100));}else if(wTo){const w0=font.widthOfTextAtSize(s,fs);if(w0>0)z=Math.max(1,Math.min(fs*1.6,fs*wTo/w0));}
    page.pushOperators(L.pushGraphicsState(),L.setTextRenderingMode(L.TextRenderingMode.Invisible),...(tz?[L.setCharacterSqueeze(tz)]:[]));try{page.drawText(s,{x:a[0],y:a[1],size:z,font,rotate:L.degrees(rot)});}catch(e){}page.pushOperators(L.popGraphicsState());};
  const wo=list.filter(o=>o.t==='wo');
  if(wo.length){
    const T=await K().pageText(doc,p),hid=w=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;return wo.some(o=>o.rects.some(r=>cx>=r[0]&&cx<=r[2]&&cy>=r[1]&&cy<=r[3]));};
    if(T&&T.words.some(hid)){
      /* des mots ont été supprimés : la page est refaite en image nette + texte caché SANS ces mots (sinon l'IA les lirait encore dessous) */
      const c=await pageCanvas(pdf,p,Math.min(2400,Math.max(1600,W*2)),true),x=c.getContext('2d');
      wo.forEach(o=>{x.fillStyle=o.bg||'#fff';o.rects.forEach(r=>x.fillRect(r[0]*c.width,r[1]*c.height,(r[2]-r[0])*c.width,(r[3]-r[1])*c.height));});
      try{page.node.delete(L.PDFName.of('Contents'));keepAn(L,page,vp,W,H,list,T);page.node.set(L.PDFName.of('Resources'),out.context.obj({}));page.contentStream=undefined;page.contentStreamRef=undefined;page.fontKey=undefined;}catch(e){}
      await img(c.toDataURL('image/jpeg',.88),[0,0,1,1]);
      T.lines.forEach(l=>{let cur=[];const fl=()=>{if(cur.length)inv(cur.map(w=>K().fixText(w.t)).join(' '),cur[0].x0,l.bl,l.h*H*.9,(cur[cur.length-1].x1-cur[0].x0)*W);cur=[];};l.w.forEach(w=>{if(hid(w))fl();else cur.push(w);});fl();});
    }else wo.forEach(o=>o.rects.forEach(r=>page.drawRectangle(Object.assign(box(r),{color:col(o.bg)}))));
  }
  const bd=list.filter(o=>o.t==='bd');
  const bold=bd.length&&K().boldRender?await pageCanvas(pdf,p,Math.min(2600,W*2.5)).then(c=>K().boldRender(pdf,p,c.width,c.height)):null;
  if(bold){for(const o of bd)for(const r of o.rects){const sx=r[0]*bold.width,sy=r[1]*bold.height,sw=(r[2]-r[0])*bold.width,sh=(r[3]-r[1])*bold.height;if(sw<2||sh<2)continue;const z=D.createElement('canvas');z.width=Math.round(sw);z.height=Math.round(sh);z.getContext('2d').drawImage(bold,sx,sy,sw,sh,0,0,z.width,z.height);await img(z.toDataURL('image/png'),r);}}
  else if(bd.length){const c=await pageCanvas(pdf,p,Math.min(2600,W*2.5));for(const o of bd)for(const r of o.rects){const sx=r[0]*c.width,sy=r[1]*c.height,sw=(r[2]-r[0])*c.width,sh=(r[3]-r[1])*c.height;if(sw<2||sh<2)continue;const z=D.createElement('canvas');z.width=Math.round(sw);z.height=Math.round(sh);const x=z.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,z.width,z.height);x.globalCompositeOperation='darken';const k=Math.max(.8,sh*.05);[-.5,-.25,0,.25,.5].forEach(d=>x.drawImage(c,sx,sy,sw,sh,d*k,0,sw,sh));await img(z.toDataURL('image/png'),r,{blendMode:L.BlendMode.Multiply});}}
  /* v140 : même couleur qu'à l'écran, jamais deux surlignages l'un sur l'autre (le plus récent gagne, celui du PDF dessous est retiré) */
  const HL=list.filter(o=>o.t==='hl'),top=HL.concat(list.filter(o=>o.t==='nh')).flatMap(o=>o.rects),HR=new Map();
  if(K().rSub){let t=[];for(let i=HL.length-1;i>=0;i--){HR.set(HL[i],K().rSub(HL[i].rects,t));t=t.concat(HL[i].rects);}}
  if(top.length)try{const as=page.node.Annots();if(as)for(let i=as.size()-1;i>=0;i--){const a=as.lookup(i);if(!a||!a.get||String(a.get(L.PDFName.of('Subtype')))!=='/Highlight')continue;
      const q=a.lookup(L.PDFName.of('QuadPoints')),n=q&&q.size?q.asArray().map(v=>v.asNumber()):[];let tot=0,cov=0;const left=[];
      for(let k=0;k+7<n.length;k+=8){const P=[0,2,4,6].map(j=>vp.convertToViewportPoint(n[k+j],n[k+j+1])),X=P.map(t=>t[0]/W),Y=P.map(t=>t[1]/H),r=[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)],ar=z=>(z[2]-z[0])*(z[3]-z[1]);tot+=ar(r);const R=K().rSub([r],top);left.push(...R);cov+=ar(r)-R.reduce((s,z)=>s+ar(z),0);}
      if(!(tot>0&&cov/tot>.03))continue;as.remove(i);
      /* v209 : une partie seulement est enlevée → le reste garde sa couleur (avant : tout restait, ou tout partait) */
      if(cov/tot<.97){const C=a.lookup(L.PDFName.of('C')),v=C&&C.size&&C.size()===3?C.asArray().map(x=>x.asNumber()):[1,.9,.2],ca=a.lookup(L.PDFName.of('CA')),op=ca&&ca.asNumber?ca.asNumber():1;
        left.forEach(r=>page.drawRectangle(Object.assign(box(r),{color:L.rgb(...v),opacity:op,blendMode:L.BlendMode.Multiply})));}}}catch(e){console.warn('[v140] annotations',e);}
  /* v209 : surlignages imprimés dans le PDF et enlevés ici */
  const nh=list.filter(o=>o.t==='nh').flatMap(o=>o.rects);
  if(nh.length&&K().ownFills){const F=(await K().ownFills(doc,p)).flatMap(f=>nh.map(n=>K().rAnd(f,n)).filter(Boolean));
    if(F.length){const v2=pg.getViewport({scale:Math.min(4,2400/W)}),c=D.createElement('canvas');c.width=Math.round(v2.width);c.height=Math.round(v2.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v2,annotationMode:0}).promise;
      for(const r of F){const z=K().noHl(c,r);if(z)await img(z.toDataURL('image/png'),[parseFloat(z.style.left)/100,parseFloat(z.style.top)/100,(parseFloat(z.style.left)+parseFloat(z.style.width))/100,(parseFloat(z.style.top)+parseFloat(z.style.height))/100]);}}}
  let LC=null;
  for(const o of list.filter(o=>!o.on).concat(list.filter(o=>o.on))){   /* v162 : surlignages d'une image après elle */
    if(o.t==='hl')for(const r of HR.get(o)||o.rects){
      /* v228 : texte clair sur case foncée → couleur vive et lettres sombres, comme à l'écran (avant : couleur sombre, texte peu lisible) */
      if(!o.on&&K().litLine&&!wo.some(w=>w.rects.some(q=>K().rAnd(q,r)))){if(!LC)LC=await pageCanvas(pdf,p,Math.min(2600,W*2.5),true);const op=Math.min(1,(o.o||.45)*(o.dk?1:1.8)),m=col(o.c),z=K().litLine(LC,r,[m.red,m.green,m.blue].map(v=>Math.round(255+(v*255-255)*op)));
        if(z){const a=['left','top','width','height'].map(n=>parseFloat(z.style[n])/100);await img(z.toDataURL('image/png'),[a[0],a[1],a[0]+a[2],a[1]+a[3]]);continue;}}
      page.drawRectangle(Object.assign(box(r),{color:col(o.c),opacity:Math.min(1,(o.o||.45)*(o.dk?1:1.8)),blendMode:o.dk?L.BlendMode.Normal:L.BlendMode.Multiply}));}
    else if(o.t==='ul'||o.t==='st')o.rects.forEach(r=>{const y=o.t==='ul'?r[3]-.001:(r[1]+r[3])/2,a=pt(r[0],y),b=pt(r[2],y);page.drawLine({start:{x:a[0],y:a[1]},end:{x:b[0],y:b[1]},thickness:Math.max(.8,W*.0016),color:col(o.c||'#e03131')});});
    else if(o.t==='pen'){for(let i=1;i<o.pts.length;i++){const a=pt(...o.pts[i-1]),b=pt(...o.pts[i]);page.drawLine({start:{x:a[0],y:a[1]},end:{x:b[0],y:b[1]},thickness:Math.max(.6,(o.w||.0035)*W),color:col(o.c),opacity:o.o||1,lineCap:L.LineCapStyle.Round});}}
    else if(o.t==='img')await img(o.src,[o.x,o.y,o.x+o.w,o.y+o.h]);
    else if(o.t==='tx'&&(o.text||'').trim()){if(o.fam&&K().gFont)await K().gFont(o.fam);const z=txImg(o,W,H);await img(z.src,[o.x,o.y,o.x+z.w/W,o.y+z.h/H]);z.text.forEach(t=>t.g.forEach(g=>inv(g.t,o.x+g.x/W,o.y+t.y/H,z.fs*.95,g.w,1)));}   /* v228 : chaque morceau (gras, italique…) à sa vraie place et à sa vraie largeur */
    else if(o.t==='note'&&(o.text||'').trim()){const a=pt(o.x,o.y),ref=out.context.register(out.context.obj({Type:'Annot',Subtype:'Text',Rect:[a[0],a[1]-18,a[0]+18,a[1]],Contents:L.PDFHexString.fromText(o.text),Name:'Note',C:[1,.83,.23],F:4}));page.node.addAnnot(ref);}
  }
}
async function build(doc,pages,prog){
  try{if(K().edFinish)K().edFinish();}catch(e){}   /* v209 : le texte en cours d'écriture part aussi */
  const L=await pdfLib(),buf=bufOf(doc);if(!buf)throw new Error('PDF introuvable');
  prog('Ouverture du PDF…');await new Promise(r=>setTimeout(r,20));
  const src=await L.PDFDocument.load(buf.slice(0),{ignoreEncryption:true,updateMetadata:false});
  let out=src;const n=src.getPageCount();pages=pages||Array.from({length:n},(_,i)=>i+1);
  if(pages.length!==n){out=await L.PDFDocument.create();prog(`Copie de ${pages.length} page${pages.length>1?'s':''}…`);await new Promise(r=>setTimeout(r,20));(await out.copyPages(src,pages.map(p=>p-1))).forEach(p=>out.addPage(p));}
  const hid=doc==='annale'&&window.kcAnnQ?window.kcAnnQ.hidden(K().VV().P):new Set(),ed=K().edList(doc).filter(o=>!hid.has(o.id)).concat(doc==='annale'&&window.kcAnnQ?window.kcAnnQ.edObjs(K().VV().P):[]),by=new Map();ed.forEach(o=>{if(!by.has(o.p))by.set(o.p,[]);by.get(o.p).push(o);});
  const todo=pages.map((p,i)=>[p,i]).filter(x=>by.has(x[0]));let font=null,k=0;
  if(todo.length)font=await out.embedFont(L.StandardFonts.Helvetica);
  for(const [p,i] of todo){prog(`Tes modifications : page ${++k} / ${todo.length}`);await bake(L,out,out.getPage(i),doc,p,by.get(p),font);}
  prog('Création du fichier…');await new Promise(r=>setTimeout(r,20));
  const res=await out.save({useObjectStreams:true});if(window._kcPS&&window._kcPS.printed)window._kcPS.printed(res,todo.flatMap(x=>by.get(x[0])));   /* v219 : rouvert ici, ce PDF ne montre pas ces modifications en double */
  return res;
}
const prompts_=()=>{try{return (prompts||[]).filter(p=>p&&String(p.content||'').trim());}catch(e){return [];}};
function parsePages(t,n){const s=new Set();String(t||'').replace(/(\d+)\s*(?:[-–—à]\s*(\d+))?/g,(m,a,b)=>{a=+a;b=b?+b:a;if(b<a)[a,b]=[b,a];for(let k=Math.max(1,a);k<=Math.min(n,b);k++)s.add(k);return m;});return [...s].sort((a,b)=>a-b);}
const npg=n=>n+' page'+(n>1?'s':'');
function dlOpen(btn){
  const k=K(),V=k.VV();if(!V)return;D.querySelectorAll('.k96-dl').forEach(x=>x.remove());
  const ca=inCA()&&!V.P.solo;let doc=ca?'course':curDoc(),sel=new Set(),busy=false,man=new Map();   /* v132 : toujours « Le cours » d'abord */
  const m=D.createElement('div');m.className='k91-pop k96-dl';D.body.appendChild(m);
  const draw=()=>{const T=themesOf(doc).filter(t=>!t.flat||themesOf(doc).length<60),n=pagesN(doc),cur=k.curP(doc),ci=T.reduce((a,t,i)=>t.p<=cur?i:a,-1),P=prompts_(),ps=LS('kp_k96_pr',''),many=T.length>1||!!(T[0]&&T[0].k150);   /* k150 : QCM limité à un seul thème d'un gros PDF */
    m.innerHTML=`<div class="k91-ph"><span class="ms">download</span>Télécharger / extraire</div>
      ${ca?`<div class="k91-tg"><button data-dd="course" class="${doc==='course'?'on':''}"><span class="ms">menu_book</span>Le cours</button><button data-dd="annale" class="${doc==='annale'?'on':''}"><span class="ms">quiz</span>L’annale</button></div>`:''}
      <button class="k96-all" data-a="all"><span class="ms">picture_as_pdf</span><span><b>Tout le document modifié</b><small>${n} pages, avec tes surlignages, textes, photos et notes</small></span><span class="ms">download</span></button>
      ${many?`<label class="k91-lab">Ou seulement un ou plusieurs thèmes</label>
      <div class="k96-tl">${T.map((t,i)=>{const r=range(T,i,doc);return `<label class="${i===ci?'cur':''}"><input type="checkbox" data-i="${i}" ${sel.has(i)?'checked':''}><span><b>${esc(t.label)}${i===ci?'<u>tu es ici</u>':''}</b>${esc(t.tt||t.title||'')}</span><em><b>${npg(r[1]-r[0]+1)}</b>${r[0]===r[1]?`page ${r[0]}`:`page ${r[0]} à ${r[1]}`}</em></label>`;}).join('')}</div>`:''}
      <label class="k91-lab">${many?'Ou des pages':'Ou seulement des pages'}</label><input class="k96-pg" type="text" placeholder="ex. 397-421, 430">
      <label class="k96-one" ${sel.size>1?'':'hidden'}><input type="checkbox" data-one ${LS('kp_k96_one','0')==='1'?'checked':''}>Un fichier par thème</label>
      <button class="k96-go" data-a="ex" ${sel.size?'':'disabled'}><span class="ms">content_cut</span><span class="k96-gl">Extraire en PDF</span></button>
      <div class="k96-ia"><div class="k96-iah"><span class="ms">auto_awesome</span>Faire faire les QCM par une IA</div>
        <select class="k96-pr" aria-label="Consigne">${P.map(p=>`<option value="${esc(p.id||p.name)}" ${String(p.id||p.name)===ps?'selected':''} translate="no">${esc(p.name||'Consigne')}</option>`).join('')}<option value="_cw" ${ps==='_cw'||!P.length?'selected':''}>Consigne du site</option></select>
        <div class="k96-q"></div>
        <button data-a="cp"><span class="ms">content_copy</span><span class="k96-cl">Copier la consigne</span></button>
        <div class="k96-ias"><a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a><a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a><a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a></div>
        <small>Extrais les thèmes, copie la consigne, puis dépose les PDF dans l’IA et colle la consigne.</small>
        <button data-a="back" hidden><span class="ms">content_paste</span>J’ai la réponse : ranger par thème</button></div>`;
    if(window.kcPromptTiles)window.kcPromptTiles(m.querySelector('.k96-pr'),{title:false});   /* v212 */
    const c=m.querySelector('.k96-tl .cur');if(c)c.parentNode.scrollTop=c.offsetTop-c.parentNode.offsetTop-70;
  };
  /* v198 : nombre de questions de chaque thème coché, calculé avec ses pages (réglages partagés avec « QCM de plusieurs documents », kc-lot.js) */
  const Q=window.kcLotDl,pv=()=>{const s=m.querySelector('.k96-pr');return s?s.value:'';},pn=v=>{const p=prompts_().find(x=>String(x.id||x.name)===v);return p?String(p.name||''):'';};
  const qmap=()=>{try{return JSON.parse(LS('kp_k96_q','{}'))||{};}catch(e){return {};}};
  const qon=()=>{const v=pv(),s=qmap()[v];return v==='_cw'||(s==null?!/surlign|subray|highlight|annot/i.test(pn(v)):!!s);};   /* une consigne de surlignage n'a pas de nombre de questions */
  const lab=(t,sep)=>t.label+(t.tt||t.title?sep+(t.tt||t.title):'');
  const seq=(x,y)=>{const o=[];for(let i=x;i<=y;i++)o.push(i);return o;};
  /* les PDF que « Extraire » va créer, et ce que chacun contient */
  const jobsOf=()=>{const T=themesOf(doc),nm=nameOf(doc),pg=m.querySelector('.k96-pg').value.trim(),S=[...sel].sort((x,y)=>x-y),one=S.length>1&&m.querySelector('[data-one]').checked;
    if(one)return S.map(i=>({ps:seq(...range(T,i,doc)),name:lab(T[i],' - '),S:[i],pg:''}));
    if(!S.length&&!pg)return [];
    const ps=new Set();S.forEach(i=>seq(...range(T,i,doc)).forEach(p=>ps.add(p)));parsePages(pg,pagesN(doc)).forEach(p=>ps.add(p));
    return [{ps:[...ps].sort((x,y)=>x-y),name:S.length===1&&!pg?lab(T[S[0]],' - '):S.length?nm+' - '+S.map(i=>T[i].label).join(', '):nm+' - p. '+pg,S,pg}];};
  const docsOf=()=>{const T=themesOf(doc),o=[];jobsOf().forEach(j=>{if(!j.ps.length)return;const file=safe(j.name)+'.pdf',alone=j.S.length+(j.pg?1:0)===1,pos=p=>j.ps.indexOf(p)+1;
      j.S.forEach(i=>{const r=range(T,i,doc);o.push(Object.assign({k:'t'+i,name:lab(T[i],' · ').slice(0,90),file,pages:r[1]-r[0]+1},alone?{}:{a:pos(r[0]),b:pos(r[1])}));});
      if(j.pg){const x=parsePages(j.pg,pagesN(doc)).filter(p=>!j.S.some(i=>{const r=range(T,i,doc);return p>=r[0]&&p<=r[1];}));
        if(x.length){const a=pos(x[0]),b=pos(x[x.length-1]);o.push(Object.assign({k:'pg',name:'Pages '+j.pg.slice(0,60),file,pages:x.length},alone||b-a+1!==x.length?{}:{a,b}));}}});
    /* PDF d'un seul thème, rien de choisi : tout le document (bouton « Tout le document modifié ») */
    if(!o.length&&!m.querySelector('.k96-tl')&&pagesN(doc)&&!m.querySelector('.k96-pg').value.trim())o.push({k:'all',name:nameOf(doc).replace(/_+/g,' ').slice(0,90),file:safe(nameOf(doc)+' (modifié)')+'.pdf',pages:pagesN(doc)});
    o.forEach(d=>{d.n=man.get(d.k)||null;});return o;};
  const wantQ=d=>d.n||Q.auto(d.pages),qs=n=>n+' question'+(n>1?'s':'');
  const qtot=()=>{const l=m.querySelector('.k96-cl');if(!l)return;const n=Q&&qon()?docsOf().reduce((s,d)=>s+wantQ(d),0):0;l.textContent='Copier la consigne'+(n?' · '+qs(n):'');};
  const qrow=d=>`<div class="k96-qr" data-k="${d.k}"><span><b translate="no">${esc(d.name)}</b><small>${npg(d.pages)}${d.n?'<button type="button" data-q="auto">remettre auto</button>':''}</small></span><button type="button" data-q="dec" aria-label="Moins de questions"><i class="ms">remove</i></button><input type="text" inputmode="numeric" data-no-step value="${wantQ(d)}" aria-label="Nombre de questions" autocomplete="off"><button type="button" data-q="inc" aria-label="Plus de questions"><i class="ms">add</i></button></div>`;
  const qdraw=only=>{const b=m.querySelector('.k96-q');if(!b||!Q)return;const on=qon(),c=Q.cfg(),A=on?docsOf():[];
    if(!only||!b.querySelector('.k96-ql'))b.innerHTML=`${pv()==='_cw'?'':`<label class="k96-qt"><input type="checkbox" data-qon ${on?'checked':''}>Nombre de questions selon les pages</label>`}
      ${on?`<div class="k96-qc"><label><input type="range" class="kc-range" min="0.1" max="2" step="0.05" value="${c.coef}" data-no-step data-qc="coef" aria-label="Questions par page"><output></output></label>
        <label>Au moins <input type="text" inputmode="numeric" data-no-step data-qc="min" value="${c.min||''}" placeholder="0"></label><label>Au plus <input type="text" inputmode="numeric" data-no-step data-qc="max" value="${c.max||''}" placeholder="∞"></label></div><div class="k96-ql"></div>`:''}`;
    if(on){b.querySelector('output').textContent=String(+c.coef.toFixed(2)).replace('.',',')+' par page';const l=b.querySelector('.k96-ql'),y=l.scrollTop;l.innerHTML=A.length?A.map(qrow).join(''):`<small>${m.querySelector('.k96-tl')?'Coche des thèmes plus haut : le nombre de questions de chacun s’affiche ici.':'Ces pages n’existent pas dans ce PDF.'}</small>`;l.scrollTop=y;}
    qtot();const r=m.getBoundingClientRect();if(m.style.top&&r.bottom>innerHeight-8)m.style.top=Math.max(8,Math.round(innerHeight-m.offsetHeight-8))+'px';};   /* la liste a grandi : la fenêtre reste dans l'écran */
  const qback=()=>{const b=m.querySelector('[data-a="back"]');if(b&&Q)b.hidden=!Q.state().docs;};
  /* où ranger la réponse : la matière dont les cours portent les mêmes titres, sinon celle du cours ouvert, sinon une nouvelle */
  const same=(a,b)=>{const A=tk(a),B=tk(b),c=[...A].filter(w=>B.has(w)).length;return c>1?c/Math.min(A.size,B.size)>=.6:c===1&&A.size===1&&B.size===1;};   /* « patología » en commun ne suffit pas */
  const destOf=A=>{const H={};let best='',bs=0;try{const F=new Set(folders.filter(f=>f.type!=='annales'&&!f.isAnnale).map(f=>f.id));
      courses.forEach(c=>{if(!F.has(c.folderId))return;const k=c.subFolderId?'s:'+c.subFolderId:'f:'+c.folderId;(H[k]=H[k]||[]).push(c.name);});
      Object.keys(H).forEach(k=>{const s=A.filter(d=>H[k].some(n=>same(d.name,n))).length;if(s>bs){bs=s;best=k;}});
      if(bs<A.length/2)best='';
      if(!best&&doc==='study'&&ST()){const c=courses.find(x=>x.id===ST().cid);if(c&&F.has(c.folderId))best=c.subFolderId?'s:'+c.subFolderId:'f:'+c.folderId;}}catch(e){}
    return best||'new';};
  const copyT=async t=>{try{await navigator.clipboard.writeText(t);return true;}catch(e){const a=D.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';D.body.appendChild(a);a.select();let ok=false;try{ok=D.execCommand('copy');}catch(x){}a.remove();return ok;}};
  draw();qdraw();qback();k.place(m,btn&&btn.isConnected?btn:D.body);
  const upd=()=>{qdraw(true);const n=sel.size,pg=m.querySelector('.k96-pg').value.trim(),b=m.querySelector('[data-a="ex"]');b.disabled=!n&&!pg;
    /* v98 : nombre total de pages dans le bouton */
    const T=themesOf(doc),ps=new Set();sel.forEach(i=>{const r=range(T,i,doc);for(let p=r[0];p<=r[1];p++)ps.add(p);});parsePages(pg,pagesN(doc)).forEach(p=>ps.add(p));
    m.querySelector('.k96-gl').textContent=(n===1?`Extraire ${T[[...sel][0]].label}`:n>1?`Extraire ${n} thèmes`:pg?'Extraire ces pages':'Extraire en PDF')+(ps.size?` · ${npg(ps.size)}`:'');m.querySelector('.k96-one').hidden=n<2;};
  m.addEventListener('pointerdown',e=>e.stopPropagation());m.addEventListener('keydown',e=>e.stopPropagation());
  const nOf=v=>{const x=String(v).match(/\d+/);return x?Math.min(9999,+x[0]):0;};
  m.addEventListener('input',e=>{const t=e.target;if(t.classList.contains('k96-pg')){man.delete('pg');upd();}
    else if(t.dataset.qc){Q.set({[t.dataset.qc]:t.dataset.qc==='coef'?+t.value:nOf(t.value)});qdraw(true);}
    else if(t.closest('.k96-qr')){const n=nOf(t.value);if(n){man.set(t.closest('.k96-qr').dataset.k,n);qtot();}}});
  m.addEventListener('change',e=>{const t=e.target;if(t.dataset.i!=null){const i=+t.dataset.i;t.checked?sel.add(i):sel.delete(i);upd();}else if(t.dataset.one!=null){SS('kp_k96_one',t.checked?'1':'0');qdraw(true);}else if(t.classList.contains('k96-pr')){SS('kp_k96_pr',t.value);qdraw();}
    else if(t.dataset.qon!=null){const o=qmap();o[pv()]=t.checked?1:0;SS('kp_k96_q',JSON.stringify(o));qdraw();}else if(t.closest('.k96-qr'))qdraw(true);});
  m.addEventListener('click',async e=>{const d=e.target.closest('[data-dd]');if(d){doc=d.dataset.dd;sel.clear();man.clear();draw();qdraw();qback();return;}
    const q=e.target.closest('[data-q]');if(q){const k=q.closest('.k96-qr').dataset.k,x=docsOf().find(z=>z.k===k),a=q.dataset.q;if(!x)return;if(a==='auto')man.delete(k);else man.set(k,Math.max(1,wantQ(x)+(a==='inc'?1:-1)));qdraw(true);const f=m.querySelector(`.k96-qr[data-k="${k}"] [data-q="${a}"]`);if(f)f.focus();return;}
    const a=e.target.closest('[data-a]');if(!a||busy)return;
    if(a.dataset.a==='back'){m.remove();window.kcLotOpen({step:3});return;}
    if(a.dataset.a==='cp'){const v=pv(),p=prompts_().find(x=>String(x.id||x.name)===v),A=Q&&qon()?docsOf():[];let t=p?String(p.content):'';
      if(!A.length&&!p){notify('Coche d’abord un ou plusieurs thèmes','err');return;}
      if(A.length){const l=Q.lost(A);if(l&&typeof kcConfirm==='function'&&!await kcConfirm(`Tu as déjà collé ${qs(l)} pour d’autres thèmes, sans les importer. Les remplacer ?`,{ok:'Remplacer',danger:true}))return;
        t=Q.make({src:v==='_cw'?'':v,docs:A.map(({k,...d})=>d),dest:destOf(A),newf:nameOf(doc).replace(/_+/g,' ').slice(0,60)});}
      if(!await copyT(t)){notify('Copie impossible','err');return;}
      qback();const i=a.querySelector('.ms'),c=a.querySelector('.k96-cl');i.textContent='check';c.textContent='Consigne copiée';setTimeout(()=>{if(a.isConnected){i.textContent='content_copy';qtot();}},2200);return;}
    if(inCA()&&!K().VV().pdf[doc]){const x=D.querySelector(`#ca-viewer .ca-seg-doc [data-d="${doc}"]`);if(x)x.click();for(let i=0;i<60&&!K().VV().pdf[doc];i++)await new Promise(r=>setTimeout(r,100));}
    const jobs=[],nm=nameOf(doc);
    if(a.dataset.a==='all')jobs.push([null,nm+' (modifié)']);
    else{jobsOf().forEach(j=>jobs.push([j.ps,j.name]));if(!jobs.length||!jobs[0][0].length){notify('Pages introuvables','err');return;}}
    busy=true;m.classList.add('busy');const g=a.querySelector('b,.k96-gl')||a,old=g.textContent;
    try{for(const [ps,name] of jobs){save(await build(doc,ps,t=>{g.textContent=t;}),name);await new Promise(r=>setTimeout(r,350));}notify(jobs.length>1?`${jobs.length} PDF dans tes téléchargements`:'PDF enregistré dans tes téléchargements','ok');}
    catch(x){console.error('[v96] export',x);notify('Export impossible : '+(x&&x.message||x),'err');}
    busy=false;m.classList.remove('busy');g.textContent=old;
  });
  k.outsideClose(m,btn);
}

/* ═════════ 5. Un PDF pour tous les cours ═════════ */
const ROM={I:1,V:5,X:10,L:50},rom=s=>[...s.toUpperCase()].reduce((a,c,i,r)=>a+((ROM[c]||0)<(ROM[r[i+1]]||0)?-ROM[c]:ROM[c]||0),0);
function numOf(name){const m=String(name||'').match(/\b(?:tema|th[eè]me|chapitre|cap[ií]tulo|unidad|bloque|m[oó]dulo|module|partie|le[cç]on|lecci[oó]n|cours|t|ch)\s*\.?\s*n?[°º]?\s*(\d{1,2}|[IVXL]{1,5})\b/i)||String(name||'').match(/^\s*(\d{1,2})\b/);return m?(/^\d/.test(m[1])?+m[1]:rom(m[1])):null;}
const STP=new Set('tema theme chapitre capitulo unidad bloque modulo module partie lecon leccion cours los las del the and des les une para por con general'.split(' '));
const tk=s=>new Set(fold(s).replace(/[^a-z0-9ñ]+/g,' ').split(' ').filter(w=>w.length>3&&!STP.has(w)).map(w=>w.slice(0,7)));
const simT=(a,b)=>{const A=tk(a),B=tk(b);if(!A.size||!B.size)return 0;let n=0;A.forEach(w=>{if(B.has(w))n++;});return n/Math.min(A.size,B.size);};
function matchThemes(T,C){const pr=[];C.forEach((c,ci)=>{const n=numOf(c.name);T.forEach((t,ti)=>{const s=simT(c.name,t.title||(t.x?t.label:'')),v=(n!=null&&t.n===n?(t.part>1?.6:1):0)+s*.9;if(v>=.5)pr.push([v,ci,ti]);});});pr.sort((a,b)=>b[0]-a[0]);const R={},ut=new Set();pr.forEach(([v,c,t])=>{if(R[c]!=null||ut.has(t))return;R[c]=t;ut.add(t);});return R;}
const listC=()=>{let C=[];try{C=D.body.dataset.screen==='subfolder'?courses.filter(c=>c.subFolderId===curSF):courses.filter(c=>c.folderId===curF);}catch(e){}return C;};
async function grpOpen(){
  const C=listC();if(!C.length){notify('Crée d’abord tes cours (TEMA 1, TEMA 2…)','err');return;}
  let PJ=[];try{PJ=(await window._caEngine.dbAll()).map(p=>({id:p.id,name:p.name,p}));}catch(e){}
  const has=await Promise.all(C.map(c=>window.kcStudyHas?window.kcStudyHas(c.id):false)),miss=has.filter(x=>!x).length;
  const G=window.kcDlg({icon:'library_books',title:'Un PDF pour tous les cours',sub:`${C.length} cours ici · ${miss} sans PDF`,
    body:`<div class="k96-grp"><button type="button" class="k96-drop" data-g="file"><span class="ms">upload_file</span><b>Choisis le PDF qui regroupe les cours</b><small>ou dépose-le ici — je retrouve chaque ${window.kcMot?kcMot().s:'thème'} et je le range dans le bon cours</small></button>
      ${PJ.length?`<div class="k96-pj"><small>Ou un cours déjà importé dans Cours ↔ Annales :</small>${PJ.slice(0,6).map((p,i)=>`<button type="button" data-g="pj" data-i="${i}"><span class="ms">link</span>${esc(p.name)}</button>`).join('')}</div>`:''}</div>`,
    foot:`<button class="btn btn-g" data-x>Fermer</button>`});
  const body=G.el.querySelector('.k96-grp');let X=null;
  const prog=(t,f)=>{body.innerHTML=`<div class="k96-prog"><span class="ms">auto_stories</span><b>${esc(t)}</b><i><u style="width:${Math.round((f||0)*100)}%"></u></i></div>`;};
  const start=async(buf,name,pre)=>{try{
      let segs,pages;if(pre){segs=pre.segs.filter(s=>!/^[HUG]/.test(String(s.id))&&!s.user);pages=pre.pages;}
      else{prog('Lecture du PDF…',0);const R=await window._caEngine.readCourse(new Uint8Array(buf.slice(0)),(l,f)=>{const i=body.querySelector('u'),b=body.querySelector('b');if(i){i.style.width=Math.round(f*100)+'%';b.textContent=l;}});window._caEngine.addContext(R.segs,R.pages);segs=R.segs;pages=R.pages;}
      const n=pages.length;let T=(window.kcTocDetect(segs,pages,n)||[]).filter(t=>!t.flat);
      T=T.map((t,i)=>({n:t.n,part:t.part,label:t.label,title:t.title,a:t.p,b:T[i+1]?Math.max(t.p,T[i+1].p-1):n}));
      X={buf,name,segs,pages,n,T,R:matchThemes(T,C)};
      /* cours sans thème trouvé : la page (peu de texte) qui porte le même titre */
      C.forEach((c,ci)=>{if(X.R[ci]!=null)return;let bp=0,bs=.74;for(let p=1;p<=n;p++){const s=simT(c.name,(pages[p-1]&&pages[p-1].title)||'');if(s>bs&&tk(c.name).size>1){bs=s;bp=p;}}if(bp)X.hint=Object.assign(X.hint||{},{[ci]:bp});});
      table();
    }catch(e){console.error(e);notify('Lecture impossible : '+(e&&e.message||e),'err');G.close();}};
  const table=()=>{const ok=Object.keys(X.R).length;
    body.innerHTML=`<p class="k96-gi">${X.T.length?`<b>${X.T.length} ${window.kcMot?kcMot().p:'thèmes'} trouvés</b> dans « ${esc(X.name)} » (${X.n} pages). ${ok} cours sur ${C.length} reconnus. Vérifie, corrige si besoin, puis « Ranger ».`:`Je n’ai pas trouvé de « ${window.kcMot?kcMot().S:'Thème'} 1, ${window.kcMot?kcMot().S:'Thème'} 2… » dans ce PDF. Écris les pages de chaque cours.`}</p>
      <div class="k96-gt">${C.map((c,i)=>{const t=X.T[X.R[i]],h=X.hint&&X.hint[i];return `<div class="k96-gr${t?'':' no'}" data-c="${i}"><label><input type="checkbox" ${t?'checked':''}><span><b>${esc(c.name)}</b>${has[i]?'<small class="w">a déjà un PDF : il sera remplacé</small>':''}</span></label>
        <select><option value="">— choisir —</option>${X.T.map((z,k)=>`<option value="${k}" ${k===X.R[i]?'selected':''}>${esc(z.label+(z.title?' · '+z.title:''))}</option>`).join('')}</select>
        <span class="k96-gp">p. <input type="text" inputmode="numeric" class="k96-n" value="${t?t.a:h||''}"> à <input type="text" inputmode="numeric" class="k96-n" value="${t?t.b:''}"></span></div>`;}).join('')}</div>
      <button class="btn btn-p k96-gok" data-g="ok"><span class="ms">check</span>Ranger chaque ${window.kcMot?kcMot().s:'thème'} dans son cours</button>`;
    /* cours qui ont déjà un PDF : pas remplacés sauf si on coche */
    body.querySelectorAll('.k96-gr').forEach(r=>{if(has[+r.dataset.c])r.querySelector('[type=checkbox]').checked=false;});};
  body.addEventListener('change',e=>{const r=e.target.closest('.k96-gr');if(!r)return;if(e.target.tagName==='SELECT'){const t=X.T[+e.target.value],I=r.querySelectorAll('.k96-n');if(e.target.value!==''&&t){I[0].value=t.a;I[1].value=t.b;r.querySelector('[type=checkbox]').checked=true;r.classList.remove('no');}}
    else if(e.target.classList.contains('k96-n')&&e.target.value)r.querySelector('[type=checkbox]').checked=true;});
  const pick=f=>{if(f&&window.kcDoc&&kcDoc.is(f)){kcDoc.pdf([f]).then(L=>{if(L[0])pick(L[0]);});return;}if(!f||!/pdf$/i.test(f.type||f.name)){notify('Il faut un PDF, un Word ou un PowerPoint','err');return;}if(f.size>300e6){notify('PDF trop lourd','err');return;}f.arrayBuffer().then(b=>start(b,f.name));};
  ['dragover','drop'].forEach(k=>G.el.addEventListener(k,e=>{e.preventDefault();e.stopPropagation();if(k==='drop'&&!X)pick(e.dataTransfer.files&&e.dataTransfer.files[0]);}));
  body.addEventListener('click',async e=>{const b=e.target.closest('[data-g]');if(!b)return;
    if(b.dataset.g==='file'){const i=D.createElement('input');i.type='file';i.accept=window.kcDoc?kcDoc.accept:'application/pdf,.pdf';i.onchange=()=>pick(i.files&&i.files[0]);i.click();}
    else if(b.dataset.g==='pj'){const p=PJ[+b.dataset.i].p;start(p.course,(p.courseName||p.name),p);}
    else if(b.dataset.g==='ok'){
      const J=[...body.querySelectorAll('.k96-gr')].filter(r=>r.querySelector('[type=checkbox]').checked).map(r=>{const I=r.querySelectorAll('.k96-n');return {c:C[+r.dataset.c],a:+I[0].value,b:+I[1].value||+I[0].value};}).filter(j=>j.a>=1&&j.b>=j.a&&j.b<=X.n);
      if(!J.length){notify('Coche au moins un cours avec ses pages','err');return;}
      let done=0;try{prog('Découpage du PDF…',.02);const L=await pdfLib(),src=await L.PDFDocument.load(X.buf.slice(0),{ignoreEncryption:true,updateMetadata:false});
        for(const j of J){prog(`${j.c.name} (p. ${j.a}–${j.b})`,done/J.length);await new Promise(r=>setTimeout(r,10));
          const o=await L.PDFDocument.create();(await o.copyPages(src,Array.from({length:j.b-j.a+1},(_,k)=>j.a-1+k))).forEach(p=>o.addPage(p));const by=await o.save();
          const ids=new Map(),segs=X.segs.filter(s=>s.p>=j.a&&s.p<=j.b).map(s=>Object.assign({},s,{p:s.p-j.a+1}));
          await window._kstDebug.savePdf(j.c.id,j.c.name.slice(0,80)+'.pdf',by.buffer.slice(by.byteOffset,by.byteOffset+by.byteLength),{quiet:true,segs,pages:X.pages.slice(j.a-1,j.b),from:{a:j.a,b:j.b,name:X.name}});done++;}
        G.close();notify(`${done} cours ont maintenant leur PDF`,'ok');
        try{if(D.body.dataset.screen==='subfolder')renderSubFolder();else if(D.body.dataset.screen==='matiere')renderMatiere();}catch(x){}
      }catch(x){console.error('[v96] groupé',x);notify(`Arrêté après ${done} cours : ${x&&x.message||x}`,'err');G.close();}}
  });
}
window.kcGroupPdf=grpOpen;
function grpBtn(){['matiere','subfolder'].forEach(s=>{const a=D.querySelector(`#screen-${s} .kf-actions`);if(!a||a.querySelector('.k96-gb'))return;const b=D.createElement('button');b.type='button';b.className='btn btn-g k96-gb';b.title='Un seul PDF avec tous les cours : chacun est rangé au bon endroit';b.innerHTML='<span class="ms">library_books</span>PDF groupé';b.onclick=grpOpen;const add=a.querySelector('[onclick^="openAddSubFolder"],[onclick^="openAddCourseInSub"]');if(add)add.after(b);else a.appendChild(b);});}
grpBtn();new MutationObserver(()=>grpBtn()).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
window._k96={F,build,pdfLib,npg,parsePages,save,matchThemes,findRun,findGo,themesOf,range,bake};
})();
