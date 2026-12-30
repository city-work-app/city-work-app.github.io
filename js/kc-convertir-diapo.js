/* ═══════════════════════════════════════════════════════════════════════════
   kc-convertir-diapo.js — v231 (30 déc. 2026) : PowerPoint → pages de PDF (voir kc-convertir.js).
   Une diapo = une zone de la taille exacte ; chaque forme est posée à sa place, le texte est mis en page par le navigateur.
   Héritage respecté : diapo → disposition → masque → thème (couleurs, polices, puces, retraits, tableaux, SmartArt, graphiques).
   V.draw = formes communes avec Word (zones de texte, groupes, graphiques). V.tree(…) dessine un groupe de formes.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const W=window,D=document,V=W._kcv,{K,px,el,kids,kid,sub,all,at,num,rid,Zip,Fonts,runEl,styleRuns,color,theme,fill,fillNode,stroke,geom,G,Img,grab,Pdf,stage}=V,E=12700;
const on=(n,a,d)=>{const v=at(n,a);return v==null?d:!/^(0|false|off)$/.test(v);};
const alt=n=>{if(n.localName!=='AlternateContent')return [n];const c=kid(n,'Choice'),f=kid(n,'Fallback'),bad=!c||c.getElementsByTagNameNS('*','contentPart').length||/chartex|am3d|cx\d|(^|\s)v(\s|$)/.test(at(c,'Requires')||'')||c.getElementsByTagNameNS('*','model3d').length;return [...((bad&&f?f:c||f)||{children:[]}).children].flatMap(alt);};
/* contexte d'une partie du fichier : ses liens, ses images déjà chargées, son thème */
const IMG=new WeakMap();
async function ctx(z,part,T,FT){
  const R=await z.rels(part);let M=IMG.get(z);if(!M)IMG.set(z,M=new Map());
  await Promise.all(Object.values(R).filter(r=>!r.ext&&(r.ty==='image'||/\.(png|jpe?g|gif|bmp|tiff?|emf|wmf|svg|webp|wdp)$/i.test(r.t))).map(async r=>{if(!M.has(r.t)){M.set(r.t,null);const b=await z.bin(r.t).catch(()=>null);if(b&&b.length)M.set(r.t,new Img(b,r.t));}}));
  const get=id=>id&&R[id]?M.get(R[id].t)||null:null;
  return {z,T,FT,R,part,im:get,img:b=>{const a=get(rid(b)),s=b.getElementsByTagNameNS('*','svgBlip')[0],v=s&&get(rid(s));return !a||(v&&/emf|wmf|wdp/.test(a.k))?v||a:a;}};
}
const xf=n=>{const o=kid(n,'off'),e=kid(n,'ext');return n&&o&&e?{x:num(o,'x',0)/E,y:num(o,'y',0)/E,w:num(e,'cx',0)/E,h:num(e,'cy',0)/E,rot:num(n,'rot',0)/6e4,fh:on(n,'flipH',false),fv:on(n,'flipV',false)}:null;};

/* ── formes d'un groupe ── ph(sp) → formes dont elle hérite (disposition, masque) */
function tree(t,C,host,o){
  for(const n0 of t.children)for(const n of alt(n0)){try{node(n,C,host,o||{});}catch(e){console.warn('[convertir] forme',e);}}
}
const at0=(X,S)=>`position:absolute;left:${px((X.x-S.ox)*S.sx)};top:${px((X.y-S.oy)*S.sy)};width:${px(Math.max(0,X.w*S.sx))};height:${px(Math.max(0,X.h*S.sy))}`;
const S0={ox:0,oy:0,sx:1,sy:1};
function turn(e,X){if(X.rot||X.fh||X.fv)e._g={rot:X.rot,fh:X.fh,fv:X.fv};}
function node(n,C,host,o){
  const S=o.S||S0,k=n.localName;
  if(on(kid(kid(n,'nvSpPr')||kid(n,'nvPicPr')||kid(n,'nvGrpSpPr')||kid(n,'nvCxnSpPr')||kid(n,'nvGraphicFramePr'),'cNvPr'),'hidden',false))return;
  if(k==='grpSp'||k==='wgp'){const p=kid(n,'grpSpPr'),x=kid(p,'xfrm'),X=xf(x);if(!X){tree(n,C,host,o);return;}
    const co=kid(x,'chOff'),ce=kid(x,'chExt'),cw=num(ce,'cx',X.w*E)/E,ch=num(ce,'cy',X.h*E)/E,e=el('div',at0(X,S));turn(e,X);host.append(e);const gf=fillNode(p),c2=gf&&gf.localName!=='grpFill'?Object.assign({},C,{grp:fill(gf,C)}):C;
    tree(n,c2,e,Object.assign({},o,{S:{ox:num(co,'x',0)/E,oy:num(co,'y',0)/E,sx:(cw?X.w/cw:1)*S.sx,sy:(ch?X.h/ch:1)*S.sy}}));return;}
  if(k==='pic'){const H=o.ph?o.ph(n):[],sp=kid(n,'spPr'),X=xf(kid(sp,'xfrm'))||H.map(h=>xf(sub(h.n,'spPr','xfrm'))).find(Boolean);if(!X)return;const e=el('div',at0(X,S));turn(e,X);pic(n,C,e,X.w*S.sx,X.h*S.sy);host.append(e);return;}
  if(k==='graphicFrame'){const X=xf(kid(n,'xfrm')),gd=sub(n,'graphic','graphicData');if(!X||!gd)return;const e=el('div',at0(X,S));host.append(e);graphic(gd,C,e,X.w*S.sx,X.h*S.sy,o);return;}
  if(k==='sp'||k==='cxnSp'||k==='wsp')shape(n,C,host,o);
}
function pic(n,C,e,w,h){
  const sp=kid(n,'spPr'),bf=kid(n,'blipFill'),f=bf&&fill(bf,C),g=sp&&(kid(sp,'prstGeom')||kid(sp,'custGeom'))?geom(sp,w,h):null,f0=fillNode(sp),st=stroke(kid(sp,'ln'),C),sq=!g||g.k==='rect';
  if(f0&&f0.localName!=='noFill'){const q=fill(f0,C);if(q)e._sh={P:g?g.P:[{c:G.rect(w,h),f:1}],f:q};}
  if(f&&f.im)e._im={im:f.im,cr:f.cr&&f.cr.some(Boolean)?f.cr:null,a:f.a,fx:f.fx,P:sq?null:g.P,s:st};
}
const lum=c=>{const [r,g,b]=V.hx(c||'000000');return (.299*r+.587*g+.114*b)/255;};
/* style du thème (p:style) */
function ref(st,k,C){const r=kid(st,k),i=num(r,'idx',0);if(!r)return null;const c=color(r,C.T);if(k==='fillRef')return i>=1001?{n:C.T.bgs[i-1001],c}:i>0?{n:C.T.fills[i-1],c}:null;if(k==='lnRef')return i>0?{n:C.T.lines[i-1],c}:null;return {f:at(r,'idx'),c};}
function shape(n,C,host,o){
  const S=o.S||S0,H=o.ph?o.ph(n):[],sp=kid(n,'spPr')||n,st=kid(n,'style'),X=xf(kid(sp,'xfrm'))||H.map(h=>xf(sub(h.n,'spPr','xfrm'))).find(Boolean)||o.X;if(!X)return;
  const w=X.w*S.sx,h=X.h*S.sy,e=el('div',at0(X,S));turn(e,X);
  const src=[sp,...H.map(h=>kid(h.n,'spPr'))].filter(Boolean),cs=[C,...H.map(h=>h.C)],gs=src.find(s=>kid(s,'prstGeom')||kid(s,'custGeom'))||sp,g=geom(gs,w,h);
  let f=null,done=false;for(let i=0;i<src.length&&!done;i++){const q=fillNode(src[i]);if(q){f=fill(q,cs[i]);done=true;}}if(!done){const r=ref(st,'fillRef',C);if(r&&r.n)f=fill(r.n,C,r.c);}if(on(n,'useBgFill',false))f=C.bg||{c:'ffffff',a:1};
  const lr=ref(st,'lnRef',C);let s=null;const ls=src.map((x,i)=>[kid(x,'ln'),cs[i]]).filter(x=>x[0]&&(fillNode(x[0])||x[0]===kid(sp,'ln')));
  if(ls.length&&(fillNode(ls[0][0])||lr))s=stroke(ls[0][0],ls[0][1],lr&&lr.c,lr&&lr.n);else if(lr&&lr.n)s=stroke(lr.n,C,lr.c);
  const bgl=f&&!f.im&&(f.a==null||f.a>.5||f.g)?lum(f.g?f.g.s[f.g.s.length>>1][1]:f.c):null;if(o.sa&&!s&&bgl>.9)s={c:'c4c7cc',a:1,w:.75};
  if((f||s)&&(w>0||h>0))e._sh={P:g.P,f:n.localName==='cxnSp'?null:f,s};
  host.append(e);
  const tb=kid(n,'txBody');if(tb&&(tb.textContent.trim()||all(tb,'fld').length||all(tb,'oMath').length||!H.length))body(tb,C,e,w,h,g.t,{H,st,o,tx:xf(kid(n,'txXfrm')),X,S,bgl:o.sa?bgl:null});
  else if(o.word){const t=kid(n,'txbx');if(t)o.word(kid(t,'txbxContent'),kid(n,'bodyPr'),e,w,h,g.t,st&&ref(st,'fontRef',C));}
}
/* cadre du texte : marges, ancrage, texte tourné → la case où écrire */
function frame(bp,e,w,h,t,def){   /* bp(nom) → valeur héritée */
  const I=k=>{const v=bp(k);return v==null||v===''?def[k]:+v/E;},q=[t[0]+I('lIns'),t[1]+I('tIns'),t[2]+I('rIns'),t[3]+I('bIns')],vt=bp('vert')||'horz',an={t:'flex-start',ctr:'center',b:'flex-end',just:'flex-start',dist:'flex-start'}[bp('anchor')||'t']||'flex-start';
  let iw=w-q[0]-q[2],ih=h-q[1]-q[3],box;const R=/^(vert|eaVert|mongolianVert|wordArtVert)/.test(vt)?(vt==='vert270'?-90:90):0;
  if(R){const cx=q[0]+iw/2,cy=q[1]+ih/2;[iw,ih]=[ih,iw];box=el('div',`position:absolute;left:${px(cx-iw/2)};top:${px(cy-ih/2)};width:${px(Math.max(1,iw))};height:${px(Math.max(1,ih))};display:flex;flex-direction:column;justify-content:${an}`);box._g={rot:R};}
  else box=el('div',`position:absolute;left:${px(q[0])};top:${px(q[1])};width:${px(Math.max(1,iw))};height:${px(Math.max(0,ih))};display:flex;flex-direction:column;justify-content:${an}`);
  e.append(box);const nw=bp('wrap')==='none',c=el('div',nw?'flex:none;white-space:pre;width:max-content;min-width:100%':'flex:none;width:100%');box.append(c);c._nw=nw;c._iw=iw;c._ih=ih;return c;
}
const PH={ctrTitle:'title',subTitle:'body',obj:'body',chart:'body',tbl:'body',clipArt:'body',dgm:'body',media:'body',pic:'body'};
/* propriétés de paragraphe et de texte, du plus général au plus précis */
function levels(L,l,H,o){const q=['lvl'+(l+1)+'pPr'],out=[];for(const [x,C] of L){const n=x&&kid(x,q[0]);if(n)out.push([n,C]);}return out;}
function body(tb,C,e,w,h,t,A){
  const H=A.H||[],bps=[kid(tb,'bodyPr'),...H.map(x=>sub(x.n,'txBody','bodyPr'))].filter(Boolean),bp=k=>{for(const b of bps){const v=at(b,k);if(v!=null)return v;}return null;};
  if(A.tx&&A.X){const x=A.tx,S=A.S;const c=el('div',`position:absolute;left:${px((x.x-A.X.x)*S.sx)};top:${px((x.y-A.X.y)*S.sy)};width:${px(x.w*S.sx)};height:${px(x.h*S.sy)}`);if(x.rot)c._g={rot:x.rot};e.append(c);e=c;w=x.w*S.sx;h=x.h*S.sy;t=[0,0,0,0];}
  const box=frame(bp,e,w,h,t,{lIns:7.2,tIns:3.6,rIns:7.2,bIns:3.6}),af=bps.map(b=>kid(b,'normAutofit')||kid(b,'spAutoFit')||kid(b,'noAutofit')).find(Boolean),na=af&&af.localName==='normAutofit'?af:null,fs=num(na,'fontScale',1e5)/1e5,lr=num(na,'lnSpcReduction',0)/1e5;
  const nc=+bp('numCol')||1;if(nc>1){box.style.cssText+=`;column-count:${nc};column-gap:${px((+bp('spcCol')||0)/E)};column-fill:auto;height:${px(box._ih)}`;}
  const ty=A.ty||'other',L=[[C.txt&&C.txt.def,C],[C.txt&&C.txt[ty],C]];const fr=A.st&&ref(A.st,'fontRef',C);if(fr&&fr.c&&A.bgl!=null&&Math.abs(lum(fr.c.c)-A.bgl)<.25)fr.c={c:A.bgl>.5?C.T.clr.dk1||'000000':C.T.clr.lt1||'ffffff',a:1};   /* texte de schéma illisible sur son fond : on prend l'autre couleur, comme PowerPoint */
  const ls=[...H.slice().reverse().map(x=>[sub(x.n,'txBody','lstStyle'),x.C]),[kid(tb,'lstStyle'),C]];
  paras(kids(tb,'p'),C,box,{L,ls,fr,fs,lr,base:A.base,slide:C.no,tx:A.txr});
  if(na&&C.fit)C.fit.push({box,ih:box._ih,o:{tb,C}});
}
function paras(P,C,box,o){
  const CN={};let first=true;
  for(const p of P){
    const pp=kid(p,'pPr'),l=num(pp,'lvl',0),A=[...levels(o.L,l),...(o.base?[[o.base,C]]:[]),...levels(o.ls,l)],Q=[...A,...(pp?[[pp,C]]:[])];
    const pv=(k,d)=>{for(let i=Q.length;i--;){const v=at(Q[i][0],k);if(v!=null)return v;}return d;},pk=(...k)=>{for(let i=Q.length;i--;)for(const c of Q[i][0].children)if(k.includes(c.localName))return [c,Q[i][1]];return [null,C];};
    const RP=A.concat(pp?[[pp,C]]:[]).map(([n,c])=>[kid(n,'defRPr'),c]).filter(x=>x[0]);
    const run=rp=>{   /* propriétés d'un morceau de texte */
      const R=rp?[...RP,[rp,C]]:RP,a=(k,d)=>{for(let i=R.length;i--;){const v=at(R[i][0],k);if(v!=null)return v;}return d;},c=(...k)=>{for(let i=R.length;i--;)for(const q of R[i][0].children)if(k.includes(q.localName))return [q,R[i][1],i];return [null,C,-1];};
      const [lt]=c('latin'),T=C.T;let nm=at(lt,'typeface')||(o.fr&&o.fr.f==='major'?'+mj-lt':'+mn-lt');nm=/^\+mj/.test(nm)?T.maj:/^\+mn/.test(nm)?T.min:nm;
      const [fn,fc,fi]=c('solidFill','gradFill','noFill','pattFill','blipFill');let q=fn?(fn.localName==='noFill'?null:fill(fn,fc)):undefined;if(q&&q.g)q={c:q.g.s[0][1],a:q.g.s[0][2]};else if(q&&q.im)q={c:'000000',a:1};
      if(o.fr&&o.fr.c&&(q===undefined||fi<levels(o.L,l).filter(x=>kid(x[0],'defRPr')).length))q=o.fr.c;if(o.tx&&o.tx.c&&!(rp&&fi===R.length-1))q=o.tx.c;if(q===undefined)q={c:T.clr[T.map&&T.map.tx1||'dk1']||'000000',a:1};
      const hk=rp&&kid(rp,'hlinkClick'),hr=hk&&C.R[rid(hk)],bl=+a('baseline',0)/1e5,sz=+a('sz',1800)/100*o.fs,cap=a('cap','none'),hl=c('highlight')[0],b=o.tx&&o.tx.b!=null&&!(rp&&at(rp,'b')!=null)?o.tx.b:!/^(0|false)$/.test(a('b','0'));
      const u=a('u','none');if(hr&&hr.ext)q=q&&fi===R.length-1&&fi>=0&&rp&&kid(rp,'solidFill')?{c:T.clr[T.map&&T.map.hlink||'hlink'],a:1}:{c:T.clr.hlink,a:1};
      return {f:C.FT.face(nm,b,!/^(0|false)$/.test(a('i','0'))),sz:bl?sz*.66:sz,s0:sz,c:q?q.c:null,a:q?q.a:1,u:(hr&&hr.ext)||(u!=='none'&&(u==='dbl'?'double':1)),st:!/^noStrike$/.test(a('strike','noStrike')),ls:+a('spc',0)/100*o.fs,dy:bl?-bl*sz:0,cap,hl:hl&&(color(hl,C.T)||{}).c,uri:hr&&hr.ext?hr.t:null};};
    const [ln]=pk('lnSpc'),lp=kid(ln,'spcPct'),lt=kid(ln,'spcPts'),pct=lp?num(lp,'val',1e5)/1e5:1,red=1-o.lr,lh=lt?()=>num(lt,'val',0)/100*(o.fs<1?o.fs:1):(f,s)=>f.lh*s*pct*red;
    const sp=(k,s)=>{const [n]=pk(k),a=kid(n,'spcPts'),b=kid(n,'spcPct');return a?num(a,'val',0)/100*(o.fs<1?o.fs:1):b?num(b,'val',0)/1e5*s*1.2:0;};
    const il=+pv('marL',0)/E,ti=+pv('indent',0)/E,al={l:'left',ctr:'center',r:'right',just:'justify',dist:'justify'}[pv('algn','l')]||'left',end=run(kid(p,'endParaRPr')||null);end.lh=lh;
    const nodes=[...p.children].flatMap(alt),hasT=nodes.some(n=>(n.localName==='r'||n.localName==='fld')&&(kid(n,'t')||{}).textContent||n.localName==='m'||n.localName==='oMathPara'||n.localName==='oMath');
    const r1=nodes.find(n=>n.localName==='r'||n.localName==='fld'),R1=r1?run(kid(r1,'rPr')):end;
    const d=el('div',`text-align:${al};padding-left:${px(il)};padding-right:${px(+pv('marR',0)/E)};text-indent:${px(ti)};padding-top:${px(first?0:sp('spcBef',R1.s0))};padding-bottom:${px(sp('spcAft',R1.s0))}`),tl=[];box.append(d);first=false;
    const [bu,bC]=pk('buNone','buChar','buAutoNum','buBlip');let cl=CN[l];for(const k in CN)if(+k>l)delete CN[k];
    if(bu&&bu.localName!=='buNone'&&hasT){
      const [bf]=pk('buFont','buFontTx'),[bc,bcC]=pk('buClr','buClrTx'),[bs]=pk('buSzPct','buSzPts','buSzTx');let s=R1.s0;if(bs&&bs.localName==='buSzPct')s*=num(bs,'val',1e5)/1e5;else if(bs&&bs.localName==='buSzPts')s=num(bs,'val',1800)/100*o.fs;
      const co=bc&&bc.localName==='buClr'?color(bc,bcC.T):{c:R1.c,a:R1.a};let tx='',nm=bf&&bf.localName==='buFont'?at(bf,'typeface'):null;
      if(bu.localName==='buChar'){[tx,nm]=V.symbol(at(bu,'char')||'•',nm);delete CN[l];}
      else if(bu.localName==='buAutoNum'){const ty=at(bu,'type')||'arabicPeriod',st=num(bu,'startAt',1);if(!cl||cl.ty!==ty||cl.st!==st)cl=CN[l]={ty,st,n:st-1};cl.n++;tx=V.autonum(cl.n,ty);nm=nm&&!/^\+/.test(nm)?nm:null;}
      else {tx='•';delete CN[l];}
      nm=!nm||/^\+/.test(nm)?R1.f.name:nm;const B=runEl(C.FT,tx,{f:C.FT.face(nm,bu.localName==='buAutoNum'&&R1.f.b,bu.localName==='buAutoNum'&&R1.f.i),sz:s,c:co&&co.c||'000000',a:co?co.a:1,lh:(f,q)=>lh(R1.f,R1.s0)});
      d.append(el('span',`display:inline-block;text-indent:0;white-space:pre;${ti<0?`min-width:${px(-ti)}`:`padding-right:${px(s*.3)}`}`,B));
    }else if(hasT)delete CN[l];
    const put=(t,r)=>{r.lh=lh;t.replace(/_x000[BbDd]_/g,'\v').split(/([\t\n\v\r])/).forEach(s=>{if(!s)return;if(s==='\t'){const T=el('span','display:inline-block;height:0;text-indent:0;width:1px');T._ld={r,ch:''};d.append(T);tl.push(T);}else if(/[\n\v\r]/.test(s)){d.append(runEl(C.FT,'\u200b',r),D.createElement('br'));}
      else if(r.cap==='small'){s.split(/(\p{Ll}+)/u).forEach(q=>{if(q)d.append(runEl(C.FT,q.toUpperCase(),/^\p{Ll}/u.test(q)?Object.assign({},r,{sz:r.sz*.8}):r));});}else d.append(runEl(C.FT,r.cap==='all'?s.toUpperCase():s,r));});};
    let any=false;
    for(const n of nodes){const k=n.localName;
      if(k==='r'||k==='fld'){let t=(kid(n,'t')||{textContent:''}).textContent;if(k==='fld'&&at(n,'type')==='slidenum'&&o.slide)t=String(o.slide);if(!t)continue;put(t,run(kid(n,'rPr')));any=true;}
      else if(k==='br'){const r=run(kid(n,'rPr'));r.lh=lh;d.append(runEl(C.FT,'\u200b',r),D.createElement('br'));any=n;}
      else if((k==='m'||k==='oMath'||k==='oMathPara')&&V.math){const r=Object.assign({},R1,{lh});d.append(V.math(n,r,C.FT));any=true;}}
    if(any!==true)d.append(runEl(C.FT,'\u200b',end));
    if(tl.length){const [tb]=pk('tabLst');C.tabs.push({e:d,t:tl,x0:d,P:{tabs:kids(tb,'tab').map(q=>({p:num(q,'pos',0)/E,k:{l:'left',r:'right',ctr:'center',dec:'right'}[at(q,'algn')||'l']})),def:+pv('defTabSz',914400)/E,il,hang:ti<0}});}
  }
}
/* ── tableaux, SmartArt, graphiques, objets ── */
function graphic(gd,C,e,w,h,o){
  const u=at(gd,'uri')||'',t=kid(gd,'tbl');if(t){table(t,C,e,w,h);return;}
  const ch=kid(gd,'chart');if(ch&&C.ch){const x=C.ch.get(rid(ch));if(x&&V.chart)V.chart(x,Object.assign({},C),e,w,h);return;}
  const dg=kid(gd,'relIds');if(dg&&C.dg){let dm=null;for(const a of dg.attributes)if(a.localName==='dm')dm=a.value;const x=C.dg.get(dm);if(x){const t=kid(x.x,'spTree');if(t)tree(t,x.C,e,{sa:1});}return;}
  for(const n of [...gd.children].flatMap(alt)){if(n.localName==='pic'){pic(n,C,e,w,h);continue;}for(const q of [...n.children].flatMap(alt))if(q.localName==='pic'){pic(q,C,e,w,h);return;}}
}
const MED={'{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}':'accent1','{21E4AEA4-8DFA-4A89-87EB-49C32662AFE0}':'accent2','{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}':'accent3','{00A15C55-8517-42AA-B614-E9B94910E393}':'accent4','{7DF18680-E054-41AD-8BC1-D1AEF772440D}':'accent5','{93296810-A885-4BE3-A3E7-6D5BEEA58F35}':'accent6','{073A0DAA-6AF3-43AB-8588-CEC1D06C72B9}':'dk1'};
function table(t,C,e,w,h){
  const pr=kid(t,'tblPr'),id=(kid(pr,'tableStyleId')||{}).textContent||'',ts=C.ts&&kids(C.ts,'tblStyle').find(s=>at(s,'styleId')===id),F=k=>on(pr,k,false),cols=kids(kid(t,'tblGrid'),'gridCol').map(c=>num(c,'w',0)/E),rows=kids(t,'tr'),acc=!ts&&MED[id],k0=w/(cols.reduce((a,b)=>a+b,0)||w);
  const T=el('table',`width:${px(cols.reduce((a,b)=>a+b,0)*k0)}`),cg=el('colgroup');cols.forEach(c=>cg.append(el('col',`width:${px(c*k0)}`)));T.append(cg);
  const nr=rows.length,ncol=cols.length;
  rows.forEach((r,i)=>{const tr=el('tr',`height:${px(num(r,'h',0)/E)}`);T.append(tr);let j=-1;
    for(const c of kids(r,'tc')){j++;if(on(c,'hMerge',false)||on(c,'vMerge',false))continue;const cs=num(c,'gridSpan',1),rs=num(c,'rowSpan',1),p=kid(c,'tcPr'),m=(k,d)=>num(p,k,d*E)/E;
      const Z=['wholeTbl'];const fr=F('firstRow'),fc=F('firstCol'),ri=i-(fr?1:0),ci=j-(fc?1:0);if(F('bandRow')&&!(fr&&!i))Z.push(ri%2?'band2H':'band1H');if(F('bandCol')&&!(fc&&!j))Z.push(ci%2?'band2V':'band1V');if(F('lastCol')&&j+cs>=ncol)Z.push('lastCol');if(fc&&!j)Z.push('firstCol');if(F('lastRow')&&i===nr-1)Z.push('lastRow');if(fr&&!i)Z.push('firstRow');
      let bg=null,tx={};const bd={};
      if(ts)for(const z of Z){const q=kid(ts,z);if(!q)continue;const cst=kid(q,'tcStyle'),fw=kid(cst,'fill'),fd=fw&&fillNode(fw),fR=kid(cst,'fillRef'),tt=kid(q,'tcTxStyle');if(fd)bg=fill(fd,C);else if(fR){const i=num(fR,'idx',0);bg=i?fill(C.T.fills[i-1],C,color(fR,C.T)):bg;}
        if(tt){if(at(tt,'b')==='on')tx.b=true;else if(at(tt,'b')==='off')tx.b=false;const c=color(tt,C.T);if(c)tx.c=c;}
        const tb=kid(cst,'tcBdr'),B=(k,s)=>{const x=kid(tb,k);if(!x)return;const l=kid(x,'ln'),lR=kid(x,'lnRef');const v=l?stroke(l,C):lR&&num(lR,'idx',0)?stroke(C.T.lines[num(lR,'idx',1)-1],C,color(lR,C.T)):null;bd[s]=v;};
        const wh=z==='wholeTbl'||/^band/.test(z),L=wh?j===0:true,Rr=wh?j+cs>=ncol:true;if(L)B('left','l');else B('insideV','l');if(Rr)B('right','r');else B('insideV','r');
        if(z==='firstRow'||z==='lastRow'){if(j)B('insideV','l');if(j+cs<ncol)B('insideV','r');}
        const top=z==='wholeTbl'?i===0:!/^(first|last)Col$/.test(z)||i===0,bot=z==='wholeTbl'?i+rs>=nr:!/^(first|last)Col$/.test(z)||i+rs>=nr;if(top)B('top','t');else B('insideH','t');if(bot)B('bottom','b');else B('insideH','b');}
      else if(acc){const a=C.T.clr[acc]||C.T.clr.dk1,mix=(q)=>V.xh(V.hx(a).map(v=>v*q+255*(1-q)));bg={c:Z.includes('firstRow')||Z.includes('lastRow')||Z.includes('firstCol')?a:Z.includes('band1H')?mix(.4):mix(.2),a:1};const wl={c:'ffffff',a:1,w:1};bd.l=j?wl:null;bd.r=j+cs<ncol?wl:null;bd.t=i?(i===1&&F('firstRow')?{c:'ffffff',a:1,w:3}:wl):null;bd.b=i+rs<nr?wl:null;if(Z.includes('firstRow')||Z.includes('firstCol')){tx={b:true,c:{c:'ffffff',a:1}};}}
      else if(id==='{5940675A-B579-460E-94D1-54222C63F5DA}')for(const k of 'lrtb')bd[k]={c:C.T.clr.dk1,a:1,w:1};
      const pf=fillNode(p);if(pf)bg=pf.localName==='noFill'?null:fill(pf,C);for(const [k,s] of [['lnL','l'],['lnR','r'],['lnT','t'],['lnB','b']]){const x=kid(p,k);if(x&&(fillNode(x)||at(x,'w')!=null))bd[s]=stroke(x,C);}
      const vt=at(p,'vert')||'horz',R=vt==='vert270'?-90:/^(vert|eaVert)/.test(vt)?90:0,td=el('td',`padding:${px(m('marT',3.6))} ${px(m('marR',7.2))} ${px(m('marB',3.6))} ${px(m('marL',7.2))};vertical-align:${{ctr:'middle',b:'bottom'}[at(p,'anchor')]||'top'}`);if(cs>1)td.colSpan=cs;if(rs>1)td.rowSpan=rs;
      const ed=s=>s&&{w:s.w,c:s.c,d:s.d?'dash':null};td._bx={bg,bd:{t:ed(bd.t),l:ed(bd.l),b:ed(bd.b),r:ed(bd.r)}};let bx=td;const tb=kid(c,'txBody');
      if(R&&tb){let rh=0;for(let q=i;q<Math.min(nr,i+rs);q++)rh+=num(rows[q],'h',0)/E;let cw=0;for(let q=j;q<j+cs;q++)cw+=cols[q]*k0;const iw=rh-m('marT',3.6)-m('marB',3.6),ih=cw-m('marL',7.2)-m('marR',7.2),o=el('div',`position:relative;height:${px(iw)}`),b=el('div',`position:absolute;left:${px((ih-iw)/2)};top:${px((iw-ih)/2)};width:${px(iw)};height:${px(ih)};display:flex;flex-direction:column;justify-content:${{ctr:'center',b:'flex-end'}[at(p,'anchor')]||'flex-start'}`);b._g={rot:R};o.append(b);td.append(o);bx=el('div','flex:none');b.append(bx);}
      if(tb)paras(kids(tb,'p'),C,bx,{L:[[C.txt&&C.txt.def,C]],ls:[[kid(tb,'lstStyle'),C]],fs:1,lr:0,tx,slide:C.no});tr.append(td);}
  });e.append(T);
}
/* ── le fichier ── */
async function pptx(buf,FT,st,prog){
  const z=await Zip.open(buf),pp='ppt/presentation.xml',pr=await z.xml(pp);if(!pr)throw new Error('ce PowerPoint est abîmé');
  const R=await z.rels(pp),sz=kid(pr,'sldSz'),w=num(sz,'cx',9144000)/E,h=num(sz,'cy',6858000)/E,ts=await z.xml('ppt/tableStyles.xml'),def=kid(pr,'defaultTextStyle');
  let S=kids(kid(pr,'sldIdLst'),'sldId').map(n=>{for(const a of n.attributes)if(a.localName==='id'&&/relationships/.test(a.namespaceURI||''))return R[a.value]&&R[a.value].t;}).filter(Boolean);
  if(!S.length)S=[...z.low.values()].filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>a.match(/\d+/)[0]-b.match(/\d+/)[0]);
  const mem=new Map(),LA=async(part,ty)=>{const r=await z.rels(part);const x=Object.values(r).find(q=>q.ty===ty);return x&&x.t;};
  const map=n=>{const m={};if(n)for(const a of n.attributes)m[a.localName]=a.value;return m;};
  async function master(p){if(mem.has(p))return mem.get(p);const x=await z.xml(p),T=await theme(z,await LA(p,'theme'));T.map=map(kid(x,'clrMap'));const C=await ctx(z,p,T,FT),q=kid(x,'txStyles');C.txt={def,title:kid(q,'titleStyle'),body:kid(q,'bodyStyle'),other:kid(q,'otherStyle')};const o={x,C};mem.set(p,o);return o;}
  async function layout(p){if(mem.has(p))return mem.get(p);const x=await z.xml(p),M=await master(await LA(p,'slideMaster')),ov=sub(x,'clrMapOvr','overrideClrMapping');const T=ov?Object.assign({},M.C.T,{map:map(ov)}):M.C.T,C=Object.assign(await ctx(z,p,T,FT),{txt:M.C.txt}),o={x,C,M};mem.set(p,o);return o;}
  const phs=x=>x?all(sub(x,'cSld','spTree'),'ph').map(p=>({ty:at(p,'type')||'obj',ix:at(p,'idx'),n:p.parentElement.parentElement.parentElement})):[];
  const pages=[],tabsL=[];
  for(let i=0;i<S.length;i++){
    const x=await z.xml(S[i]);if(!x){pages.push(null);continue;}const lp=await LA(S[i],'slideLayout'),L=lp?await layout(lp):[...mem.values()][0]||{x:null,C:{T:await theme(z,null),txt:{def}},M:{x:null,C:{}}},M=L.M||L;
    const ov=sub(x,'clrMapOvr','overrideClrMapping'),T=ov?Object.assign({},L.C.T,{map:map(ov)}):L.C.T,C=await ctx(z,S[i],T,FT),no=num(pr,'firstSlideNum',1)+i;
    const extra=async(C,part)=>{C.tabs=tabsL;C.no=no;C.ts=ts;C.txt=M.C.txt||{def};C.ch=new Map();C.dg=new Map();for(const [id,r] of Object.entries(C.R)){if(r.ty==='chart'){const q=await z.xml(r.t);if(q)C.ch.set(id,q);}
        else if(r.ty==='diagramData'){const q=await z.xml(r.t),e=q&&all(q,'dataModelExt')[0],d=e&&C.R[at(e,'relId')]||Object.values(C.R).find(y=>y.ty==='diagramDrawing'&&y.t.replace(/\D/g,'')===r.t.replace(/\D/g,''));if(d){const dx=await z.xml(d.t);if(dx)C.dg.set(id,{x:dx,C:Object.assign(await ctx(z,d.t,C.T,FT),{tabs:tabsL,txt:{def},no})});}}}return C;};
    await extra(C);for(const o of [L,M])if(o.x&&!o.C.tabs)await extra(o.C);L.C.no=M.C.no=no;
    const root=st.add(`width:${px(w)};height:${px(h)};overflow:visible`);root._no=0;
    /* fond */
    C.bg=L.C.bg=M.C.bg=null;
    for(const [q,c] of [[x,C],[L.x,Object.assign({},L.C,{T})],[M.x,M.C]]){const b=q&&sub(q,'cSld','bg');if(!b)continue;const p=kid(b,'bgPr'),r=kid(b,'bgRef');let f=null;if(p)f=fill(fillNode(p),c);else if(r){const i=num(r,'idx',0),n=i>=1001?c.T.bgs[i-1001]:c.T.fills[i-1],tc=color(r,c.T);const tp=n&&n.localName==='blipFill'?null:f;f=n&&n.localName!=='blipFill'?fill(n,c,tc):tc||tp;}if(f){root._sh={P:[{c:G.rect(w,h),f:1}],f};C.bg=L.C.bg=M.C.bg=f.im?null:f;}break;}
    const lph=phs(L.x),mph=phs(M.x),find=(A,ty,ix)=>A.find(p=>ix!=null&&p.ix===ix&&(p.ty===ty||(PH[p.ty]||p.ty)===(PH[ty]||ty)))||A.find(p=>ix!=null&&ix!=='0'&&p.ix===ix)||A.find(p=>p.ty===ty)||A.find(p=>(PH[p.ty]||p.ty)===(PH[ty]||ty)&&(ix==null||/title/i.test(ty)));
    const noPh=t=>{for(const n0 of t.children)for(const n of alt(n0))if(!n.getElementsByTagNameNS('*','ph').length||n.localName==='grpSp')try{node(n,this_,root,{});}catch(e){console.warn('[convertir]',e);}};let this_=null;
    const sl=on(x,'showMasterSp',true);
    if(sl&&M.x&&(!L.x||on(L.x,'showMasterSp',true))){this_=M.C;noPh(sub(M.x,'cSld','spTree'));}if(sl&&L.x){this_=L.C;noPh(sub(L.x,'cSld','spTree'));}
    const chain=n=>{const nv=kid(n,'nvSpPr')||kid(n,'nvPicPr')||kid(n,'nvGraphicFramePr'),p=sub(nv,'nvPr','ph');if(!p)return [];const ty=at(p,'type')||'obj',ix=at(p,'idx')||(ty==='obj'?'0':null),a=find(lph,ty,ix),b=find(mph,a?PH[a.ty]||a.ty:PH[ty]||ty,null),o=[];if(a)o.push({n:a.n,C:L.C});if(b)o.push({n:b.n,C:M.C});return o;};
    const tr=sub(x,'cSld','spTree');
    for(const n0 of tr.children)for(const n of alt(n0)){const p=sub(kid(n,'nvSpPr'),'nvPr','ph');cur=p?(/title/i.test(at(p,'type')||'')?'title':/^(dt|ftr|sldNum)$/.test(at(p,'type')||'')?'other':'body'):'other';try{node(n,C,root,{ph:chain});}catch(e){console.warn('[convertir] forme',e);}}
    pages.push(root);if(prog)prog((i+1)/S.length*.5);if(i%6===5)await new Promise(r=>setTimeout(r));
  }
  await FT.load(p=>prog&&prog(.5+p*.15));styleRuns(FT);
  V.tabs(tabsL.filter(t=>t.e.isConnected));
  const P=await Pdf.make(FT);
  for(let i=0;i<pages.length;i++){if(!pages[i]){P.page(w,h,[]);continue;}const g=grab(pages[i],FT);P.page(w,h,[{it:g.it,clip:[0,0,w,h]}]);pages[i].remove();if(prog)prog(.65+.15*(i+1)/pages.length);if(i%8===7)await new Promise(r=>setTimeout(r));}
  return P;
}
/* le style de texte dépend du type de l'espace réservé (titre, corps, autre) */
let cur='other';const body0=body;body=function(tb,C,e,w,h,t,A){if(A&&A.H&&!A.ty)A.ty=cur;return body0(tb,C,e,w,h,t,A);};

/* puces des polices de symboles → vrais caractères */
const WD={0x6c:'●',0x6e:'■',0x6f:'□',0x71:'❑',0x72:'❒',0x75:'◆',0x76:'❖',0x77:'◆',0x9f:'•',0x9e:'·',0xa1:'○',0xa7:'▪',0xa8:'◻',0xd8:'➢',0xe0:'→',0xdf:'←',0xe1:'↑',0xe2:'↓',0xe8:'➔',0xf0:'⇨',0xfb:'✗',0xfc:'✓',0xfd:'☒',0xfe:'☑',0x4a:'☺',0x4c:'☹',0x46:'☞',0x45:'☜',0x21:'✏',0x28:'☎',0x29:'✆',0x2a:'✉',0x36:'⌛',0xab:'★',0xb2:'✧',0xb5:'✪',0x73:'⬧',0x74:'⧫',0xa4:'◉',0x7a:'⌘',0xc4:'➘',0xc6:'➔',0xf2:'⬄',0x9b:'❧',0x54:'❄',0xd6:'➲',0xdc:'➲',0xef:'⇦',0xf1:'⇧',0x4d:'💣',0x51:'✈',0x52:'☼',0x6d:'❍',0xaa:'✦',0xad:'✶',0xaf:'✹',0xb6:'✰',0x3c:'💾',0x26:'📖',0x3f:'✍',0x43:'👍',0x44:'👎',0x4e:'☠'};
const WD2={0x50:'✓',0x4f:'✗',0x52:'☑',0x53:'☒',0x54:'☒',0x97:'●',0x9e:'·',0xa3:'□',0xa2:'■',0xae:'◆',0xf0:'·',0x81:'①',0x82:'②',0x83:'③',0x99:'•'},WD3={0x7d:'▶',0x84:'◀',0x70:'▲',0x71:'▼',0x75:'◀',0x76:'▶'};
const SY=(()=>{const m={},g='αβχδεφγηιϕκλμνοπθρστυϖωξψζ';'abcdefghijklmnopqrstuvwxyz'.split('').forEach((c,i)=>{m[c.charCodeAt(0)]=g[i];});'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ'.split('').forEach((c,i)=>{m[65+i]=c;});return Object.assign(m,{0xb7:'•',0xa3:'≤',0xb3:'≥',0xb9:'≠',0xbb:'≈',0xb1:'±',0xb4:'×',0xb8:'÷',0xa5:'∞',0xae:'→',0xac:'←',0xad:'↑',0xaf:'↓',0xab:'↔',0xde:'⇒',0xdb:'⇔',0xb0:'°',0xd6:'√',0xe5:'∑',0xf2:'∫',0xce:'∈',0xb6:'∂',0xa8:'♦',0xa7:'♣',0xa9:'♥',0xaa:'♠',0xd0:'∠',0x5c:'∴',0xba:'≡',0x7e:'∼',0xc6:'∅',0xc7:'∩',0xc8:'∪',0x2d:'−',0xd7:'⋅',0xa2:'′',0xb2:'″',0xa6:'ƒ',0xe0:'◊'});})();
const map1=(M,t)=>[...t].map(c=>{let k=c.codePointAt(0);if(k>=0xf000&&k<=0xf0ff)k-=0xf000;return M[k]||(k>=0x20&&k<0x7f&&M===SY?String.fromCharCode(k):M===SY?c:'•');}).join('');
V.symbol=function(t,f){const n=(f||'').toLowerCase();
  if(/^wingdings 2/.test(n))return [map1(WD2,t),'Arial'];if(/^wingdings 3/.test(n))return [map1(WD3,t),'Arial'];if(/^(wingdings|webdings)/.test(n))return [map1(WD,t),'Arial'];if(/^symbol/.test(n))return [map1(SY,t),'Arial'];
  if(/[\uf020-\uf0ff]/.test(t))return [[...t].map(c=>{const k=c.codePointAt(0);return k>=0xf020&&k<=0xf0ff?(k===0xf0b7?'•':WD[k-0xf000]||SY[k-0xf000]||'•'):c;}).join(''),f||'Arial'];return [t,f];};
const rom=n=>{let o='';[[1000,'m'],[900,'cm'],[500,'d'],[400,'cd'],[100,'c'],[90,'xc'],[50,'l'],[40,'xl'],[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']].forEach(([v,s])=>{while(n>=v){o+=s;n-=v;}});return o;},let1=n=>{const c=String.fromCharCode(97+(n-1)%26);return c.repeat(Math.floor((n-1)/26)+1);};
V.rom=rom;V.let1=let1;
V.autonum=(n,t)=>{const v=/^roman/.test(t)?rom(n):/^alpha/.test(t)?let1(n):/^circle/.test(t)&&n<21?String.fromCodePoint(0x245f+n):String(n),s=/Uc/.test(t)?v.toUpperCase():v;return /ParenBoth$/.test(t)?`(${s})`:/ParenR$/.test(t)?s+')':/Period$/.test(t)?s+'.':/Minus$/.test(t)?`- ${s} -`:s;};
Object.assign(V,{pptx,tree,node,shape,pic,frame,graphic,ctx,alt,ref,paras,xf,on});
})();
