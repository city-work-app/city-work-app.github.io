/* =========================================================
   kc-voix-noms.js — v221 (27 déc. 2026) : LES NOMS DE L'ÉTUDIANT, À LA VOIX  (KVN)
   « Ouvre AMQ deux urologie » → le dossier AMQII, l'annale « ANNALES UROLOGIE… » : l'oreille écrit rarement un nom propre comme il est écrit
   (« analyses de l'hérologie »). On compare donc le SON de ce qui a été entendu au son des noms qui existent vraiment sur le site.
   KVN.all()        = tout ce qui s'ouvre par son nom : matières, dossiers, cours, annales (et leurs dossiers), cours reliés, PDF → {id,k,n,c,go,fin}
                      k = m matière · d dossier · c cours · a annale · g dossier d'annales · l cours relié · p PDF ; c = là où c'est rangé (se dit aussi)
   KVN.find(q)      = les mieux placés [{e,v}] (v : 1 = pareil) ; KVN.near(q,nom) = ressemblance avec un seul nom (boutons de l'écran) ; KVN.like(a,b) = deux phrases qui sonnent pareil
   KVN.vocab(q,n)   = les noms à souffler à l'oreille (les plus proches de q s'il est donné)
   Règles du son : « AMQ » = a-emme-ku ou « amk » ; « II » = 2 = « deux » ; les mots présents partout (annales, propres…) comptent peu.
   Banc : docs/cobalt.md « v221 ». Nouvelle sorte de chose à ouvrir → une ligne dans all().
   ========================================================= */
(function(){
'use strict';
const W=window,G=(n,d)=>{try{const v=(0,eval)(n);return v==null?d:v;}catch(e){return d;}};
const flat=s=>String(s||'').toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/* ───────── le son ───────── */
const SONS=[[/h/g,''],[/qu/g,'k'],[/ph/g,'f'],[/sc(?=[eiy])|c(?=[eiy])/g,'s'],[/[cq]/g,'k'],[/g(?=[eiy])/g,'j'],[/oi/g,'wa'],[/eau|au/g,'o'],[/ou/g,'w'],[/x/g,'ks'],[/y/g,'i'],[/(?:ain|ein|in|im|un|um)(?![aeiounm])/g,'I'],[/(?:en|em|an|am)(?![aeiounm])/g,'A'],[/(?:on|om)(?![aeiounm])/g,'O'],[/ai|ei|e[rz] /g,'e'],[/([^aeiou ])e?s? $/,'$1 '],[/([a-zA-Z]{2})[tdpz]? $/,'$1 '],[/ /g,''],[/(.)\1+/g,'$1']];
const PC=new Map(),son=w=>{let v=PC.get(w);if(v==null){v=SONS.reduce((x,r)=>x.replace(r[0],r[1]),w+' ');if(!v)v=w;if(PC.size>6000)PC.clear();PC.set(w,v);}return v;};
const LET={a:'a',b:'be',c:'se',d:'de',e:'e',f:'ef',g:'je',h:'aS',i:'i',j:'ji',k:'ka',l:'el',m:'em',n:'en',o:'o',p:'pe',q:'ku',r:'er',s:'es',t:'te',u:'u',v:'ve',w:'dwblve',x:'iks',y:'igrek',z:'zed'};
const NB=['zero','un','deu','trwa','katr','sIk','sis','set','uit','nef','dis','Oz','dwz','trez','katorz','kIz','sez','diset','disuit','disnef','vI','vIteI','vIdeu','vItrwa','vIkatr','vIsIk','vIsis','vIset','vIuit','vInef','trAt'];
const VOY='aeiouwAIO',PR={b:'p',p:'b',d:'t',t:'d',g:'k',k:'g',v:'f',f:'v',z:'s',s:'z',j:'S',m:'n',n:'m',l:'r',r:'l'};
const sub=(a,b)=>a===b?0:VOY.includes(a)&&VOY.includes(b)?.45:PR[a]===b?.5:1;
function dist(a,b){const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+(VOY.includes(a[i-1])?.7:1),c[j-1]+(VOY.includes(b[j-1])?.7:1),p[j-1]+sub(a[i-1],b[j-1]));p=c;}return p[n]/Math.max(m,n,1);}
/* ───────── un nom → ses morceaux ───────── */
const ROM={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12};
const STOP=new Set('le la les l un une des de du d a au aux en sur dans et ou mon ma mes ce cette ces el los las al mi mis y the to on in of my par pour avec pdf'.split(' '));
const pre=s=>String(s||'').replace(/([A-ZÀ-Ý]{2,})(VIII|VII|III|VI|IV|IX|II)(?![A-Za-z])/g,(m,a,r)=>a+' '+ROM[r.toLowerCase()]).replace(/_+/g,' ').replace(/\.pdf$/i,'');
const cut=s=>flat(s).replace(/([a-z])(\d)/g,'$1 $2').replace(/(\d)([a-z])/g,'$1 $2').split(' ').filter(Boolean);
const spell=w=>[...w].map(c=>LET[c]||'').join('');
/* façons de dire un morceau */
function says(w,up){if(/^\d+$/.test(w))return NB[+w]?[NB[+w],w]:[w];if(w.length===1)return [LET[w]];const o=[son(w)];if(up||w.length<=4&&!/[aeiouy]/.test(w))o.push(spell(w));return o;}
function toks(name){const T=cut(pre(name)),up=new Set((pre(name).match(/\b[A-ZÀ-Ý]{2,5}\b/g)||[]).map(flat));
  return T.map((w,i)=>i&&w in ROM&&w.length>1?String(ROM[w]):w).filter((w,i)=>!STOP.has(w)||T.length===1).map(w=>({w,s:says(w,up.has(w)&&w.length<=5)}));}
/* ce qui a été dit → morceaux ; « l'urologie » : le l' ne compte pas ; « a m q » : trois lettres dites une à une */
function heard(q){const T=cut(pre(q).replace(/\b([a-z]{2,4})(iii|ii)\b/g,(m,a,r)=>a+' '+ROM[r])),o=[];T.forEach((w,i)=>{const one=x=>x&&x.length===1&&/[a-z]/.test(x);
  if(one(w)&&!one(T[i-1])&&!one(T[i+1])&&!/^\d/.test(T[i+1]||'')&&/^[ldjsmtncy]$/.test(w))return;const v=w in ROM&&w.length>1&&i?String(ROM[w]):w;o.push({w:v,s:says(v,w.length<=4),st:STOP.has(w)&&!(one(w)&&(one(T[i-1])||one(T[i+1])))});});return o;}
const TYPE={cours:'cl',dossier:'dgm',dossiers:'dgm',matiere:'m',matieres:'m',annale:'ag',annales:'ag',anales:'ag',examen:'a',examenes:'a',qcm:'ac',pdf:'p',document:'p',fichier:'p',theme:'c',tema:'c',chapitre:'c',lecon:'c',asignatura:'m',carpeta:'dg',curso:'cl'};
/* prix d'un morceau entendu (1 à 4 mots collés) contre un morceau du nom (1 ou 2 collés) */
function fit(q,T,wt){
  const n=q.length,F=Array(n+1).fill(1e9),B=Array(n+1).fill(null),len=q.map(x=>x.st?.25:Math.min(9,x.s[0].length+(/\d/.test(x.w)?2:0)));F[n]=0;
  const P=[];T.forEach((t,j)=>{t.s.forEach(s=>P.push([s,[j]]));if(T[j+1]&&t.s[0].length+T[j+1].s[0].length<16)P.push([t.s[0]+T[j+1].s[0],[j,j+1]],...(t.s[1]?[[t.s[1]+T[j+1].s[0],[j,j+1]]]:[]));});
  for(let i=n-1;i>=0;i--){F[i]=F[i+1]+len[i];B[i]=[i+1,null];
    const S=[''];let l=0;for(let j=i;j<Math.min(n,i+4);j++){l+=len[j];const N=[];S.forEach(a=>q[j].s.forEach(b=>N.push(a+b)));S.length=0;S.push(...N.slice(0,8));if(j===i&&q[i].st)continue;
      const L=Math.max(...S.map(x=>x.length));if(L>18)break;
      for(const [p,ix] of P){for(const s of S){if(Math.abs(p.length-s.length)>Math.max(2,p.length*.45))continue;const d=dist(s,p),mx=p.length<3?.05:p.length<5?.26:.44;if(d>mx)continue;const c=l*d*1.05+F[j+1]+(j-i)*.12;if(c<F[i]){F[i]=c;B[i]=[j+1,ix];}}}}}
  const hit=new Set();for(let i=0;i<n;i=B[i][0])if(B[i][1])B[i][1].forEach(j=>hit.add(j));
  const tot=len.reduce((a,b)=>a+b,0)||1;return {s:1-F[0]/tot,hit};
}
/* mots de titre qui n'aident pas à reconnaître une voix */
const GEN=new Set('annale annales anales propre propres surligne surlignee tema temas todo cours questions question corrigees corrige classees theme final copie complet modifie version examen examenes goat resumen'.split(' '));
/* ───────── tout ce qui a un nom ───────── */
let CA=null;
function all(){
  const F=G('folders',[])||[],SF=G('subFolders',[])||[],C=G('courses',[])||[],X=W.kcAhData?W.kcAhData():null,A=W.kcAnnAll?W.kcAnnAll():{L:[],D:[]};
  const sig=[F.length,SF.length,C.length,X&&X.ready?X.cours.length+'.'+X.pdf.length:'-',A.L.length,A.D.length,F.map(f=>f.name).join(),SF.map(f=>f.name).join(),A.L.map(f=>f.name+f.dir+f.fin).join(),C.length&&C[C.length-1].name].join('|');
  if(CA&&CA.sig===sig)return CA.L;
  const L=[],fn=new Map(F.map(f=>[f.id,f.name])),sn=new Map(SF.map(f=>[f.id,f.name])),ann=new Set(F.filter(f=>f.isAnnale).map(f=>f.id)),off=id=>typeof W.isFolderArchived==='function'&&W.isFolderArchived(id);
  F.forEach(f=>{if(!f.isAnnale)L.push({id:'m'+f.id,k:'m',n:f.name,c:'',fin:off(f.id),go:()=>W.openFolder(f.id)});});
  SF.forEach(f=>L.push({id:'d'+f.id,k:'d',n:f.name,c:fn.get(f.folderId)||'',p:f.folderId,go:()=>W.openSubFolder(f.id)}));
  C.forEach(c=>L.push({id:'c'+c.id,k:'c',n:c.name,c:[fn.get(c.folderId),sn.get(c.subFolderId)].filter(Boolean).join(' '),p:c.folderId,sub:ann.has(c.folderId),fin:off(c.folderId),go:()=>W.openCourse(c.id)}));
  A.D.forEach(g=>L.push({id:'g'+g.id,k:'g',n:g.name,c:'',go:g.open}));
  A.L.forEach(a=>L.push({id:'a'+a.id,k:'a',n:a.name,c:a.dir,fin:a.fin,go:a.open}));
  if(X&&X.ready){const m=W.kcAhDirs?W.kcAhDirs.map():{},dn=t=>new Map((W.kcAhDirs?W.kcAhDirs.list(t):[]).map(d=>[d.id,d.name])),dc=dn('cours'),dp=dn('pdf'),dun=id=>!!(W.kcAhFin&&W.kcAhFin.is(id));
    X.cours.forEach(x=>L.push({id:'l'+x.id,k:'l',n:x.name,c:dc.get(m[x.id])||'',fin:dun(x.id),go:()=>W.coursAnnalesView(x.id)}));
    X.pdf.forEach(x=>L.push({id:'p'+x.id,k:'p',n:x.name,c:dp.get(m[x.id])||'',fin:dun(x.id),go:()=>W.coursAnnalesView(x.id)}));}
  const df=new Map();L.forEach(e=>{e.t=toks(e.n);e.ct=toks(e.c);new Set(e.t.map(t=>t.w)).forEach(w=>df.set(w,(df.get(w)||0)+1));});
  const N=Math.max(6,L.length);L.forEach(e=>{e.w=e.t.map(t=>Math.log(1+N/(df.get(t.w)||1))/Math.log(1+N)*Math.min(8,t.s[0].length+1));});
  CA={sig,L,df,N};return L;
}
const MEM='kp_vc_nom',mem=()=>{try{return JSON.parse(localStorage.getItem(MEM)||'{}')||{};}catch(e){return {};}};
const keyOf=q=>heard(q).filter(x=>!x.st).map(x=>x.s[0]).join('.');
function find(q,list){
  const Q=heard(q);if(!Q.some(x=>!x.st))return [];const L=list||all(),curF=G('curF',null),sc=document.body.dataset.screen||'',M=mem()[keyOf(q)];
  /* « le cours d'urologie », « l'annale de neuro » : le premier mot dit quelle sorte de chose on veut */
  const ty=Q.filter(x=>!x.st).length>1?TYPE[(Q.find(x=>!x.st)||{}).w]:'',QT=ty?Q.filter((x,i)=>i!==Q.findIndex(y=>!y.st)):Q,out=[];
  for(const e of L){if(!e.t.length)continue;const T=e.t.concat(e.ct),n=e.t.length;let r=fit(Q,T);if(ty){const r2=fit(QT,T);if(r2.s>=r.s-.001)r=r2;}if(r.s<.5)continue;
    const own=[...r.hit].filter(j=>j<n);if(!own.length)continue;const wt=e.w.reduce((a,b)=>a+b,0)||1,N=own.reduce((a,j)=>a+e.w[j],0)/wt;
    /* seulement des mots qu'on trouve partout (« annales ») : pas assez pour savoir laquelle */
    if(N<.95&&own.every(j=>(CA&&CA.df.get(e.t[j].w)||1)>Math.max(3,(CA?CA.N:9)*.12)))r.s-=.3;
    /* « T6 », « T12 » : trop court pour deviner, il faut l'avoir dit presque exactement */
    if(!e.t.some(t=>/^[a-z]{2,}$/.test(t.w))&&(r.s<.9||N<.95))continue;
    let v=r.s-.1*(1-N);if(ty)v+=ty.includes(e.k)?.03:-.06;if(e.k==='l'||e.k==='p')v-=ty==='p'?0:.05;if(e.sub)v-=.05;if(e.fin)v-=.06;
    if(e.p&&e.p===curF&&/^(matiere|subfolder|course)$/.test(sc)||(e.k==='a'||e.k==='g')&&sc==='annales-hub'||e.k==='p'&&sc==='pdf-hub')v+=.05;if(M===e.id)v+=.2;
    out.push({e,v,s:r.s,N});}
  return out.sort((a,b)=>b.v-a.v||a.e.n.length-b.e.n.length).slice(0,12);
}
/* deux choses du même nom, au même endroit (annale et son cours relié…) : une seule dans la liste */
function uniq(L){const S=new Set();return L.filter(x=>{const k=flat(x.e.n)+'|'+flat(x.e.c);if(S.has(k))return false;S.add(k);return true;});}
function near(q,name){const Q=heard(q),T=toks(name);if(!Q.length||!T.length||T.length>14)return 0;const r=fit(Q,T);if(!r.hit.size)return 0;return Math.max(0,Math.min(.97,r.s-.1*(1-r.hit.size/T.length)));}
/* deux écritures de la même phrase se ressemblent-elles à l'oreille ? (une réécoute qui n'a plus rien à voir est inventée) */
function like(a,b){const f=q=>heard(q).filter(x=>!x.st).map(x=>x.s[0]).join('');a=f(a);b=f(b);return a&&b?1-dist(a,b):0;}
function vocab(q,n){
  const L=all();if(q){const S=new Set();return uniq(find(q)).slice(0,n||8).map(x=>(x.e.c&&!flat(x.e.n).includes(flat(x.e.c))?x.e.c+' ':'')+x.e.n).filter(x=>!S.has(x)&&S.add(x));}
  /* d'abord les dossiers et matières, puis les mots rares des autres noms (un mot n'est donné qu'une fois) */
  const o=[],seen=new Set(),add=s=>{const k=flat(s);if(k.length<2||seen.has(k)||o.length>=(n||26))return;seen.add(k);o.push(s);},rk={g:0,m:1,a:2,l:3,d:4,p:5,c:6},R=L.filter(e=>!e.fin&&!e.sub).sort((a,b)=>rk[a.k]-rk[b.k]);
  R.filter(e=>'gm'.includes(e.k)).forEach(e=>{add(String(e.n).trim().slice(0,28));cut(e.n).forEach(w=>seen.add(w));});
  R.forEach(e=>pre(e.n).split(/[^\p{L}]+/u).forEach(w=>{const f=flat(w);if(f.length>=4&&!STOP.has(f)&&!GEN.has(f)&&(CA.df.get(f)||0)<=Math.max(3,CA.N*.12))add(w.length>4&&w===w.toUpperCase()?w[0]+w.slice(1).toLowerCase():w);}));return o;
}
W.KVN={all,find:(q,L)=>uniq(find(q,L)),near,like,vocab,learn:(q,id)=>{const m=mem(),k=keyOf(q);if(!k)return;delete m[k];m[k]=id;const K=Object.keys(m);if(K.length>150)delete m[K[0]];try{localStorage.setItem(MEM,JSON.stringify(m));}catch(e){}},
  forget:q=>{const m=mem();delete m[keyOf(q)];try{localStorage.setItem(MEM,JSON.stringify(m));}catch(e){}},_t:{son,toks,heard,dist,fit}};
})();
