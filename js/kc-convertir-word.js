/* ═══════════════════════════════════════════════════════════════════════════
   kc-convertir-word.js — v231 (30 déc. 2026) : Word (.docx), LibreOffice (.odt), Excel (.xlsx), RTF, texte, page web → pages de PDF (voir kc-convertir.js).
     1. outils d'écriture (paragraphe, texte, tableau) communs à tous ces formats     2. Word : styles, numéros, champs, images, tableaux
     3. mise en pages : le texte forme une longue colonne, coupée en pages entre deux lignes (notes, en-têtes, colonnes, sauts, lignes solidaires)
     4. LibreOffice, Excel, RTF, texte, web     5. window.kcConv : l'entrée du site (kcConv.pdf(fichiers), kcConv.is(fichier))
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const W=window,D=document,V=W._kcv,{K,px,el,kids,kid,sub,all,at,num,rid,Zip,Fonts,CLASS,runEl,styleRuns,color,theme,geom,grab,Pdf,stage,alt,ctx,hx,xh,Img}=V;
const TW=20,on=n=>{if(!n)return undefined;const v=at(n,'val');return v==null||!/^(0|false|off|none)$/.test(v);};

/* ═════════ 1. Outils communs ═════════
   P (paragraphe, en points) : {jc,il,ir,fi,sb,sa,ln,lr,tabs,bd,bg,kn,kl,pb,wc}   R (texte) : {ff,sz,b,i,u,uc,st,c,hl,va,ls,dy,cap,uri}
   Doc : zone cachée, polices, tabulations à calculer, liens */
function newDoc(FT,st){return {FT,st,tabs:[],def:36,n:0};}
const face=(d,R)=>d.FT.face(R.ff||'Times New Roman',R.b,R.i);
function lhOf(P){const l=P.ln,r=P.lr;return r==='exact'?()=>l:r==='atLeast'?(f,s)=>Math.max(l,f.lh*s):(f,s)=>f.lh*s*(l||1);}
function mkR(d,R,P){const sz=R.sz||10,v=R.va,s=v?sz*.65:sz;return {f:face(d,R),sz:s,s0:sz,c:R.c||'000000',a:1,u:R.u,uc:R.uc,st:R.st,hl:R.hl,ls:R.ls||0,dy:(v==='superscript'?-sz*.34:v==='subscript'?sz*.12:0)-(R.pos||0),lh:v?(f,q)=>lhOf(P)(f,q)*.8:lhOf(P),uri:R.uri};}
function put(d,e,t,R,P){   /* texte avec tabulations et retours à la ligne */
  if(!t)return;const r=mkR(d,R,P);
  t.split(/([\t\n])/).forEach(s=>{if(!s)return;if(s==='\t')tab(d,e,R,P,r);else if(s==='\n')e.append(runEl(d.FT,'\u200b',r),D.createElement('br'));
    else if(R.cap==='small')s.split(/(\p{Ll}+)/u).forEach(q=>{if(q)e.append(runEl(d.FT,q.toUpperCase(),/^\p{Ll}/u.test(q)?Object.assign({},r,{sz:r.sz*.8}):r));});
    else e.append(runEl(d.FT,R.cap?s.toUpperCase():s,r));});}
function tab(d,e,R,P,r){const T=el('span','display:inline-block;height:0;text-indent:0;width:1px');T._ld={r:r||mkR(d,R,P),ch:''};e.append(T);const h=e._pe||e;(h._t=h._t||[]).push(T);}
/* paragraphe : e = où écrire le texte ; o = l'élément entier (espaces avant / après compris) */
function para(d,host,P){
  const box=P.bd||P.bg,o=el('div',`padding-top:${px(P.sb||0)};padding-bottom:${px(P.sa||0)};padding-left:${px(P.il||0)};padding-right:${px(P.ir||0)}`),e=el('div',`text-align:${P.jc||'left'};text-indent:${px(P.fi||0)}`);
  o.append(e);host.append(o);e._o=o;e._P=P;o._pa=P;if(box){const B=el('div','position:absolute');e._box={bd:P.bd,bg:P.bg};}
  return e;
}
function endPara(d,e,R){   /* paragraphe vide : garde sa hauteur */
  const P=e._P;if(!e.textContent&&!e.querySelector('[data-o]')&&!e._t)e.append(runEl(d.FT,'\u200b',mkR(d,R,P)));
  else if(e.lastChild&&e.lastChild.tagName==='BR')e.append(runEl(d.FT,'\u200b',mkR(d,R,P)));
  if(e._t)d.tabs.push({e,t:e._t,x0:e._o,P:{tabs:P.tabs||[],def:d.def,il:P.il||0,hang:(P.fi||0)<0,ir:P.ir||0}});
  if(e._box){const b=e._box,p=b.bd||{},g=k=>p[k]?(p[k].sp||0)+p[k].w/2:0;const w=el('div',`margin:${px(-g('t'))} ${px(-g('r'))} ${px(-g('b'))} ${px(-g('l'))};padding:${px(g('t'))} ${px(g('r'))} ${px(g('b'))} ${px(g('l'))}`);w._bx={bg:b.bg,bd:p};e._o.insertBefore(w,e);w.append(e);e._o.style.paddingTop=px((P.sb||0)+g('t'));e._o.style.paddingBottom=px((P.sa||0)+g('b'));}
}
/* tableau : G = largeurs, L = lignes {h, ex, hd, cs, c:[{g, rs, pad, va, bg, bd, fill(td)}]} */
function tableEl(d,host,cols,rows,o){
  const w=cols.reduce((a,b)=>a+b,0),T=el('table',`width:${px(w)};${o&&o.ml?`margin-left:${o.ml}`:''};${o&&o.mr?`margin-right:${o.mr}`:''}`),cg=el('colgroup');cols.forEach(c=>cg.append(el('col',`width:${px(c)}`)));T.append(cg);T._tb=1;
  for(const r of rows){const tr=el('tr',r.h?`height:${px(r.h)}`:'');tr._row={hd:r.hd,cs:r.cs};for(const c of r.c){const bw=k=>c.bd&&c.bd[k]?c.bd[k].w/2:0,p=c.pad,td=el('td',`padding:${px(p[0]+bw('t'))} ${px(p[1])} ${px(p[2]+bw('b'))} ${px(p[3])};vertical-align:${c.va||'top'}`);if(c.g>1)td.colSpan=c.g;if(c.rs>1)td.rowSpan=c.rs;td._bx={bg:c.bg,bd:c.bd};tr.append(td);c.fill(td);}T.append(tr);}
  host.append(T);return T;
}
/* formules (OMML) : dessinées avec des boîtes simples */
V.math=function(n,r,FT){
  const big=Object.assign({},r),T=(t,q,it)=>{const s=runEl(FT,t,Object.assign({},q,{f:FT.face('Cambria Math',q.f.b,it)}));return s;},g=(n,q)=>{const s=el('span');if(n)for(const c of n.children){const x=one(c,q);if(x)s.append(x);}return s;};
  const box=(css,c)=>{const b=el('span','display:inline-block;text-indent:0;'+css,c);b.dataset.o=1;return b;},sm=q=>Object.assign({},q,{sz:q.sz*.7});
  function one(c,q){const k=c.localName,e=()=>g(kid(c,'e'),q),v=(p,l)=>{const z=kid(kid(c,p),l);return z?at(z,'val')??'':null;};
    if(k==='r'){const s=el('span'),st=v('rPr','sty');(all(c,'t').map(x=>x.textContent).join('')).split(/(\p{L}+)/u).forEach(t=>{if(t)s.append(T(t,q,/^\p{L}+$/u.test(t)&&st!=='p'&&!/^(sin|cos|tan|ln|log|exp|lim|max|min)$/.test(t)));});return s;}
    if(k==='f'){const a=box(`text-align:center;padding:0 ${px(1)} ${px(q.sz*.06)}`,g(kid(c,'num'),q)),b=box(`text-align:center;padding:${px(q.sz*.06)} ${px(1)} 0`,g(kid(c,'den'),q));a.style.display=b.style.display='block';b._bx={bd:{t:{w:.6,c:q.c}}};return box(`vertical-align:${px(-q.sz*.75)};margin:0 ${px(1.5)}`,[a,b]);}
    const up=x=>el('span',`position:relative;top:${px(-q.sz*.38)}`,g(kid(c,x),sm(q))),dn=x=>el('span',`position:relative;top:${px(q.sz*.2)}`,g(kid(c,x),sm(q)));
    if(k==='sSup')return el('span','',[e(),up('sup')]);if(k==='sSub')return el('span','',[e(),dn('sub')]);if(k==='sSubSup')return el('span','',[e(),dn('sub'),up('sup')]);if(k==='sPre')return el('span','',[dn('sub'),up('sup'),e()]);
    if(k==='rad'){const b=box(`padding:${px(1.5)} ${px(1)} 0`,e());b._bx={bd:{t:{w:.6,c:q.c}}};return el('span','',[g(kid(c,'deg'),sm(sm(q))),T('√',q),b]);}
    if(k==='nary')return el('span','',[T(v('naryPr','chr')||'∫',Object.assign({},q,{sz:q.sz*1.35})),dn('sub'),up('sup'),e()]);
    if(k==='d'){const o=el('span','',T(v('dPr','begChr')??'(',q));kids(c,'e').forEach((x,i)=>{if(i)o.append(T(v('dPr','sepChr')||'|',q));o.append(g(x,q));});o.append(T(v('dPr','endChr')??')',q));return o;}
    if(k==='m'||k==='eqArr'&&kids(c,'e').length){const L=k==='m'&&kids(c,'mr').length?kids(c,'mr').map(x=>kids(x,'e')):k==='eqArr'?kids(c,'e').map(x=>[x]):null;if(L){const t=el('table','table-layout:auto');L.forEach(R=>{const tr=el('tr');R.forEach(x=>tr.append(el('td',`padding:0 ${px(3)};text-align:center`,g(x,q))));t.append(tr);});return box('vertical-align:middle',t);}}
    if(k==='func')return el('span','',[g(kid(c,'fName'),q),T('\u2009',q),e()]);if(k==='limLow')return el('span','',[e(),dn('lim')]);if(k==='limUpp')return el('span','',[e(),up('lim')]);
    if(k==='bar'||k==='acc'){const ch=v('accPr','chr'),b=box(`padding:${px(1)} 0 0`,e());if(k==='bar'||ch==='̅'||ch==='¯')b._bx={bd:{t:{w:.5,c:q.c}}};else b.append(T(ch||'\u0302',q));return b;}
    if(/Pr$/.test(k))return null;return g(c,q);}
  return g(n,big);
};

/* ═════════ 2. Word ═════════ */
const HL={yellow:'ffff00',green:'00ff00',cyan:'00ffff',magenta:'ff00ff',blue:'0000ff',red:'ff0000',darkBlue:'000080',darkCyan:'008080',darkGreen:'008000',darkMagenta:'800080',darkRed:'800000',darkYellow:'808000',darkGray:'808080',lightGray:'c0c0c0',black:'000000',white:'ffffff'};
const def=o=>{const r={};for(const k in o)if(o[k]!==undefined)r[k]=o[k];return r;},mg=(...L)=>Object.assign({},...L.filter(Boolean));
function wcol(n,T,a='val',th='themeColor'){   /* couleur Word (avec thème) → 'rrggbb' | null (auto) */
  if(!n)return undefined;const t=at(n,th),v=at(n,a);if(t&&t!=='none'){let c=V.scheme(T,({text1:'tx1',text2:'tx2',background1:'bg1',background2:'bg2',dark1:'dk1',light1:'lt1',dark2:'dk2',light2:'lt2',hyperlink:'hlink',followedHyperlink:'folHlink'})[t]||t);const ti=at(n,th==='themeColor'?'themeTint':'themeFillTint'),sh=at(n,th==='themeColor'?'themeShade':'themeFillShade');if(ti||sh){const h=V.hsl(c),k=parseInt(ti||sh,16)/255;h[2]=ti?h[2]*k+1-k:h[2]*k;c=V.rgb(h);}return c.toLowerCase();}
  if(!v||v==='auto')return null;return /^[0-9a-f]{6}$/i.test(v)?v.toLowerCase():(HL[v]||null);}
function shd(n,T){if(!n)return undefined;const f=wcol(n,T,'fill','themeFill'),v=at(n,'val')||'clear';if(/^pct(\d+)/.test(v)||v==='solid'){const k=v==='solid'?1:+v.slice(3)/100,c=hx(wcol(n,T,'color')||'000000'),b=hx(f||'ffffff');return xh(c.map((x,i)=>x*k+b[i]*(1-k)));}return f;}
function bord(n,T){if(!n)return undefined;const v=at(n,'val')||'nil';if(v==='nil'||v==='none')return null;return {w:Math.max(.25,num(n,'sz',4)/8)*(v==='double'?3:v==='thick'?1.5:1),c:wcol(n,T,'color')||'000000',d:v==='double'||/thin|triple/i.test(v)?'double':v==='dotted'?'dot':/dash|dot/i.test(v)?'dash':null,sp:num(n,'space',0)};}
function rPr(n,X){
  if(!n)return {};const T=X.T,f=kid(n,'rFonts'),th=f&&(at(f,'asciiTheme')||at(f,'hAnsiTheme')),u=kid(n,'u'),c=kid(n,'color'),s=kid(n,'shd'),h=kid(n,'highlight'),sz=kid(n,'sz'),va=kid(n,'vertAlign');
  return def({ff:th?(/^major/.test(th)?T.maj:T.min):f?at(f,'ascii')||at(f,'hAnsi')||undefined:undefined,sz:sz?num(sz,'val',20)/2:undefined,b:on(kid(n,'b')),i:on(kid(n,'i')),u:u?(/^(none|0)$/.test(at(u,'val')||'single')?0:at(u,'val')==='double'?'double':1):undefined,uc:u?wcol(u,T,'color')||undefined:undefined,
    st:on(kid(n,'strike'))??on(kid(n,'dstrike')),c:c?wcol(c,T)||(at(c,'val')==='auto'?null:undefined):undefined,hl:h?(at(h,'val')==='none'?null:HL[at(h,'val')]):s?shd(s,T):undefined,va:va?(at(va,'val')==='baseline'?null:at(va,'val')):undefined,ls:kid(n,'spacing')?num(kid(n,'spacing'),'val',0)/TW:undefined,pos:kid(n,'position')?num(kid(n,'position'),'val',0)/2:undefined,
    cap:on(kid(n,'caps'))?'all':on(kid(n,'smallCaps'))?'small':(kid(n,'caps')||kid(n,'smallCaps'))?null:undefined,van:on(kid(n,'vanish')),rs:kid(n,'rStyle')?at(kid(n,'rStyle'),'val'):undefined});}
function pPr(n,X){
  if(!n)return {};const T=X.T,i=kid(n,'ind'),s=kid(n,'spacing'),jc=kid(n,'jc'),b=kid(n,'pBdr'),np=kid(n,'numPr'),tb=kid(n,'tabs'),tw=(e,...k)=>{for(const a of k){const v=e&&at(e,a);if(v!=null&&v!=='')return parseFloat(v)/TW;}return undefined;};
  const lr=s&&at(s,'lineRule')||'auto',ln=s&&at(s,'line')!=null?(lr==='auto'?num(s,'line',240)/240:num(s,'line',240)/TW):undefined,hg=tw(i,'hanging'),fl=tw(i,'firstLine');
  const o=def({jc:jc?({both:'justify',distribute:'justify',center:'center',right:'right',end:'right'})[at(jc,'val')]||'left':undefined,il:tw(i,'left','start'),ir:tw(i,'right','end'),fi:hg!=null?-hg:fl,sb:s?(/^(1|true|on)$/.test(at(s,'beforeAutospacing')||'')?14:tw(s,'before')):undefined,sa:s?(/^(1|true|on)$/.test(at(s,'afterAutospacing')||'')?14:tw(s,'after')):undefined,ln,lr:ln!=null?lr:undefined,
    cx:on(kid(n,'contextualSpacing')),kn:on(kid(n,'keepNext')),kl:on(kid(n,'keepLines')),pb:on(kid(n,'pageBreakBefore')),wc:on(kid(n,'widowControl')),bg:kid(n,'shd')?shd(kid(n,'shd'),T):undefined,ol:kid(n,'outlineLvl')?num(kid(n,'outlineLvl'),'val',9):undefined});
  if(b){const q={};for(const [k,l] of [['top','t'],['left','l'],['bottom','b'],['right','r'],['between','bt']]){const z=bord(kid(b,k),T);if(z)q[l]=z;}o.bd=Object.keys(q).length?q:null;}
  if(np){const id=at(kid(np,'numId'),'val'),l=at(kid(np,'ilvl'),'val');o.num=def({id:id??undefined,l:l!=null?+l:undefined});}
  if(tb)o.tabs=kids(tb,'tab').map(t=>({p:num(t,'pos',0)/TW,k:at(t,'val')||'left',ld:at(t,'leader')}));
  return o;}
const mgP=(...L)=>{const o=mg(...L),T=new Map(),N=L.filter(x=>x&&x.num).map(x=>x.num);L.forEach(x=>x&&x.tabs&&x.tabs.forEach(t=>T.set(Math.round(t.p*4),t)));o.tabs=[...T.values()];if(N.length)o.num=mg(...N);return o;};

async function docx(buf,FT,st,prog){
  const z=await Zip.open(buf),main=['word/document.xml',...z.low.values()].find(k=>z.f(k)&&/^word\/document\d*\.xml$/.test(k));if(!main)throw new Error('ce fichier Word est abîmé');
  const root=await z.xml(main),body=kid(root,'body'),MR=await z.rels(main),pt=ty=>{const r=Object.values(MR).find(q=>q.ty===ty);return r&&r.t;},sx=await z.xml(pt('styles')||'word/styles.xml'),nx=await z.xml(pt('numbering')||'word/numbering.xml'),se=await z.xml(pt('settings')||'word/settings.xml'),T=await theme(z,pt('theme')),fx=await z.xml(pt('fontTable')||'word/fontTable.xml');
  if(!body)throw new Error('ce fichier Word est abîmé');
  T.map={};if(se&&kid(se,'clrSchemeMapping'))for(const a of kid(se,'clrSchemeMapping').attributes){const m={t1:'tx1',t2:'tx2',bg1:'bg1',bg2:'bg2'}[a.localName]||a.localName;T.map[m]={dark1:'dk1',dark2:'dk2',light1:'lt1',light2:'lt2'}[a.value]||a.value;}
  if(fx)for(const f of kids(fx,'font')){const g=at(kid(f,'family'),'val');if(g)CLASS[(at(f,'name')||'').toLowerCase()]=g;}
  const d=newDoc(FT,st);d.def=num(kid(se,'defaultTabStop'),'val',720)/TW||36;const X={T},evenOdd=on(kid(se,'evenAndOddHeaders')),CP=kid(se,'compat'),addSp=on(kid(CP,'doNotUseHTMLParagraphAutoSpacing')),cm=+at(kids(CP,'compatSetting').find(x=>at(x,'name')==='compatibilityMode'),'val')||12;
  /* styles */
  const dd=kid(sx,'docDefaults'),DP=pPr(sub(dd,'pPrDefault','pPr'),X),DR=mg({ff:'Times New Roman',sz:10},rPr(sub(dd,'rPrDefault','rPr'),X)),SX={};let dfP=null,dfT=null;
  if(sx)for(const s of kids(sx,'style')){const id=at(s,'styleId');SX[id]=s;if(/^(1|true|on)$/.test(at(s,'default')||'')){if(at(s,'type')==='paragraph')dfP=id;if(at(s,'type')==='table')dfT=id;}}
  const SM={};function style(id){if(!id||!SX[id])return {p:{},r:{},t:[],id:null};if(SM[id])return SM[id];SM[id]={p:{},r:{},t:[],id};const s=SX[id],b=style(at(kid(s,'basedOn'),'val')),p=pPr(kid(s,'pPr'),X);if(p.num&&p.num.l===undefined&&p.ol!=null&&p.ol<9)p.num.l=undefined;return SM[id]={p:mgP(b.p,p),r:mg(b.r,rPr(kid(s,'rPr'),X)),t:[...b.t,s],id,nm:(at(kid(s,'name'),'val')||'').toLowerCase(),own:p};}
  /* numéros */
  const ABS={},NUM={},CNT={};if(nx){for(const a of kids(nx,'abstractNum'))ABS[at(a,'abstractNumId')]=a;for(const n of kids(nx,'num'))NUM[at(n,'numId')]=n;}
  const LV={};function lvl(id,l){const k=id+'|'+l;if(k in LV)return LV[k];const n=NUM[id];if(!n)return LV[k]=null;let a=ABS[at(kid(n,'abstractNumId'),'val')];const nl=a&&kid(a,'numStyleLink');if(nl&&!kids(a,'lvl').length){const s=SX[at(nl,'val')],q=s&&at(sub(s,'pPr','numPr','numId'),'val');if(q&&q!==id)return LV[k]=lvl(q,l);}
    const ov=kids(n,'lvlOverride').find(o=>+at(o,'ilvl')===l),x=ov&&kid(ov,'lvl')||(a&&kids(a,'lvl').find(q=>+at(q,'ilvl')===l));if(!x)return LV[k]=null;const so=ov&&kid(ov,'startOverride');
    return LV[k]={f:at(kid(x,'numFmt'),'val')||'decimal',t:at(kid(x,'lvlText'),'val')??'',s:so?num(so,'val',1):num(kid(x,'start'),'val',1),so:!!so,su:at(kid(x,'suff'),'val')||'tab',jc:at(kid(x,'lvlJc'),'val')||'left',p:pPr(kid(x,'pPr'),X),r:rPr(kid(x,'rPr'),X),a:at(kid(n,'abstractNumId'),'val'),ps:at(kid(x,'pStyle'),'val')};}
  const fmt=(n,f)=>/Letter$/.test(f)?(f[0]==='u'?V.let1(n).toUpperCase():V.let1(n)):/Roman$/.test(f)?(f[0]==='u'?V.rom(n).toUpperCase():V.rom(n)):f==='decimalZero'?String(n).padStart(2,'0'):f==='ordinal'?n+'º':f==='none'?'':String(n);
  function label(id,l){const L=lvl(id,l);if(!L)return null;const seen=CNT['n'+id],k='a'+L.a,C=CNT[k]=CNT[k]||{};if(!seen){CNT['n'+id]=1;if(L.so)delete C[l];}
    if(L.f==='bullet'){const [t,ff]=V.symbol(L.t,L.r.ff);return {t,L,ff};}
    C[l]=C[l]==null?L.s:C[l]+1;for(let q=l+1;q<9;q++)delete C[q];return {t:L.t.replace(/%(\d)/g,(m,q)=>{q=+q-1;const M=lvl(id,q);if(C[q]==null)C[q]=M?M.s:1;return fmt(C[q],M?M.f:'decimal');}),L};}
  /* notes de bas de page */
  const NT={},notes=async(ty,tag,k)=>{const p=pt(ty),x=p&&await z.xml(p);if(x){const C=Object.assign(await ctx(z,p,T,FT),{tabs:d.tabs,ch:new Map(),txt:{}});for(const n of kids(x,tag))if(!/separator/i.test(at(n,'type')||''))NT[k+at(n,'id')]={n,C};}};await notes('footnotes','footnote','f');await notes('endnotes','endnote','e');
  const used=[],numNote={};
  async function part(p){const C=Object.assign(await ctx(z,p,T,FT),{tabs:d.tabs,ch:new Map(),dg:new Map(),txt:{}});for(const [id,r] of Object.entries(C.R)){if(r.ty==='chart'){const q=await z.xml(r.t);if(q)C.ch.set(id,q);}else if(r.ty==='diagramData'){const q=await z.xml(r.t),e=q&&all(q,'dataModelExt')[0],y=e&&C.R[at(e,'relId')];if(y){const dx=await z.xml(y.t);if(dx)C.dg.set(id,{x:dx,C:Object.assign(await ctx(z,y.t,T,FT),{tabs:d.tabs,txt:{}})});}}}return C;}
  const MC=await part(main);

  /* — un paragraphe — o : {C contexte, w largeur, tp/tr style du tableau, hf en-tête} */
  function doPara(p,host,o,sib){
    const pp=kid(p,'pPr'),sid=at(kid(pp,'pStyle'),'val')||dfP,S=style(sid),dp=pPr(pp,X);let nm=mg(S.p.num,dp.num),nl=null,lab=null;
    if(nm.id&&nm.id!=='0'){if(nm.l===undefined){let q=0;for(let i=0;i<9;i++){const L=lvl(nm.id,i);if(L&&L.ps===sid){q=i;break;}}nm.l=q;}nl=lvl(nm.id,nm.l);}
    const dir=dp.num&&dp.num.id,P=mgP(DP,o.tp,dir?S.p:nl&&nl.p,dir?nl&&nl.p:S.p,dp),R0=mg(DR,o.tr,S.r),ph=kid(pp,'rPr'),Rm=mg(R0,ph&&rPr(ph,X).rs?style(rPr(ph,X).rs).r:null,rPr(ph,X));
    if(!nl&&nm.id==='0'&&dp.il===undefined&&S.p.num){P.il=dp.il||0;P.fi=dp.fi||0;}
    P.sid=sid;if(P.cx&&sib){if(sib.prev===sid)P.sb=0;if(sib.next===sid)P.sa=0;}
    if(sib&&sib.bp&&P.bd){const same=b=>b&&JSON.stringify(b)===JSON.stringify(P.bd);P.bd=Object.assign({},P.bd);if(same(sib.bp))delete P.bd.t;if(same(sib.bn))delete P.bd.b;}
    if(o.cell&&sib&&sib.first&&P.sb===14)P.sb=0;
    /* un paragraphe qui finit par un saut de page : son retour à la ligne reste sur l'ancienne page */
    const lr0=all(p,'br').filter(b=>at(b,'type')==='page'||at(b,'type')==='column').pop();let brk=false;if(lr0&&!o.cell){let n=lr0,k=true;while(n&&n!==p){for(let q=n.nextElementSibling;q;q=q.nextElementSibling)if(q.textContent.trim()||/^(br|drawing|pict|tab)$/.test(q.localName)||all(q,'drawing').length||all(q,'br').length)k=false;n=n.parentElement;}brk=k;}
    if(brk)P.sa=0;const pv=host.lastElementChild&&host.lastElementChild._pa;if(!addSp&&pv&&P.sb)P.sb=Math.max(0,P.sb-(pv.sa||0));   /* Word garde la plus grande des deux marges, il ne les additionne pas */
    const e=para(d,host,P);e._o._pp={kn:P.kn,kl:P.kl,pb:P.pb&&!o.cell,wc:P.wc!==false};
    if(P.ol!=null&&P.ol<9||/^(heading|titre|título|titulo) ?\d/.test(S.nm||''))e._o._pp.ol=P.ol!=null?P.ol:(+(S.nm.match(/\d/)||[1])[0])-1;
    if(nl){lab=label(nm.id,nm.l);if(lab&&lab.t){const r=mg(R0,{b:Rm.b,i:Rm.i,sz:Rm.sz,c:Rm.c,ff:Rm.ff},nl.r);r.u=nl.r.u||0;r.hl=null;if(lab.ff)r.ff=/^(courier|symbol|wingdings)/i.test(lab.ff)&&lab.t==='o'?'Courier New':lab.ff;const hang=-(P.fi||0),b=el('span',`display:inline-block;text-indent:0;white-space:pre;${lab.L.jc!=='left'&&lab.L.jc!=='start'?`margin-left:-${px(0)}`:''}`);b._pe=e;put(d,b,lab.t,r,P);e.append(b);if(lab.L.su==='tab')tab(d,e,mg(r,{u:0,st:0}),P);else if(lab.L.su==='space')put(d,e,' ',r,P);e._lab=lab.t;}}
    const F=o.F||(o.F=[]);
    runs(p,e,R0,P,o);if(brk){const m=[...e.querySelectorAll('span')].filter(x=>x._mk&&(x._mk.k==='page'||x._mk.k==='column')).pop();if(m){m._mk.end=1;if(!e.textContent)m.before(runEl(d.FT,'\u200b',mkR(d,Rm,P)));m.style.display='inline';}}endPara(d,e,Rm);
    if(o.meas)o.meas.push(e);return e;
  }
  const hid=F=>F.some(f=>!f.res);
  function field(e,ins,R,P){const m=ins.trim().match(/^(PAGE|NUMPAGES|SECTIONPAGES)\b/i);if(!m)return false;const s=runEl(d.FT,'0',mkR(d,R,P));for(const c of '0123456789ivxlcdmIVXLCDM')s._r.f.chars.add(c.charCodeAt(0));s._fld=m[1].toUpperCase();e.append(s);return true;}
  function runs(p,e,R0,P,o,uri){
    const F=o.F;
    for(const c0 of p.children)for(const c of alt(c0)){const k=c.localName;
      if(k==='r'){run(c,e,R0,P,o,uri);}
      else if(k==='hyperlink'){const r=o.C.R[rid(c)];runs(c,e,R0,P,o,r&&r.ext?r.t:uri);}
      else if(k==='sdt'){const sc=kid(c,'sdtContent');if(sc)runs(sc,e,R0,P,o,uri);}
      else if(/^(ins|moveTo|smartTag|customXml|sdtContent|dir|bdo)$/.test(k))runs(c,e,R0,P,o,uri);
      else if(k==='fldSimple'){if(!field(e,at(c,'instr')||'',mg(R0,rPr(kid(kid(c,'r'),'rPr'),X)),P))runs(c,e,R0,P,o,uri);}
      else if(k==='oMath'||k==='oMathPara')e.append(V.math(c,mkR(d,mg(R0,{ff:'Cambria Math'}),P),d.FT));}
  }
  function run(c,e,R0,P,o,uri){
    const F=o.F,rp=rPr(kid(c,'rPr'),X),R=mg(R0,rp.rs?style(rp.rs).r:null,rp);R.uri=uri||F.map(f=>f.uri).find(Boolean);
    for(const n0 of c.children)for(const n of alt(n0)){const k=n.localName;
      if(k==='fldChar'){const t=at(n,'fldCharType');if(t==='begin'){const cb=sub(n,'ffData','checkBox');F.push({ins:'',res:false,cb:cb&&(on(kid(cb,'checked'))??on(kid(cb,'default'))??false),is:!!cb,R});}
        else if(t==='separate'){const f=F[F.length-1];if(f){f.res=true;const h=f.ins.match(/^\s*HYPERLINK\s+"([^"]+)"/i);if(h)f.uri=h[1];if(field(e,f.ins,f.r||R,P))f.res=false;}}
        else if(t==='end'){const f=F.pop();if(f&&f.is&&!hid(F))put(d,e,f.cb?'☒':'☐',mg(R,{ff:'MS Gothic'}),P);else if(f&&!f.res&&!f.done&&!/separate/.test(f.st||'')&&!hid(F)&&/^\s*(PAGE|NUMPAGES)/i.test(f.ins)&&!f.shown){if(!f.sep)field(e,f.ins,R,P);}}
        if(t==='separate'){const f=F[F.length-1];if(f)f.sep=1;}continue;}
      if(k==='instrText'){const f=F[F.length-1];if(f){f.ins+=n.textContent;f.r=R;}continue;}
      if(hid(F))continue;if(R.van)continue;
      if(k==='t'){let t=n.textContent.replace(/[\n\t]/g,' '),q=R;if(/^(wingdings|webdings|symbol)/i.test(R.ff||'')||/[\uf020-\uf0ff]/.test(t)){const [a,f]=V.symbol(t,R.ff);t=a;q=mg(R,{ff:f});}put(d,e,t,q,P);}else if(k==='tab')tab(d,e,R,P);else if(k==='ptab')tab(d,e,R,mg(P));
      else if(k==='br'||k==='cr'){const t=at(n,'type');if(t==='page'||t==='column'){const m=el('span','display:block;height:0');m._mk={k:t};e.append(m);}else e.append(runEl(d.FT,'\u200b',mkR(d,R,P)),D.createElement('br'));}
      else if(k==='lastRenderedPageBreak'){const m=el('span');m._mk={k:'hint'};e.append(m);const s=runEl(d.FT,'\u200b',mkR(d,R,P));m.append(s);}
      else if(k==='noBreakHyphen')put(d,e,'\u2011',R,P);else if(k==='softHyphen')put(d,e,'\u00ad',R,P);
      else if(k==='sym'){const [t]=V.symbol(String.fromCodePoint(parseInt(at(n,'char')||'2022',16)),at(n,'font'));put(d,e,t,mg(R,{ff:'Arial'}),P);}
      else if(k==='footnoteReference'||k==='endnoteReference'){const q=(k[0]==='f'?'f':'e')+at(n,'id');if(NT[q]){if(!numNote[q]){numNote[q]=Object.keys(numNote).filter(x=>x[0]===q[0]).length+1;used.push(q);}const m=el('span');m._mk={k:'note',q};e.append(m);put(d,e,q[0]==='e'?V.rom(numNote[q]):String(numNote[q]),mg(R,{va:'superscript'}),P);}}
      else if(k==='footnoteRef'||k==='endnoteRef')put(d,e,o.no||'',mg(R,{va:'superscript'}),P);
      else if(k==='drawing'){for(const g of n.children)try{drawing(g,e,R,P,o);}catch(x){console.warn('[convertir] dessin',x);}}
      else if(k==='pict'||k==='object')try{vml(n,e,R,P,o);}catch(x){console.warn('[convertir] dessin',x);}
    }
  }
  /* — images et formes — */
  const word=o=>(tc,bp,e,w,h,t,fr)=>{if(!tc)return;const c=V.frame(k=>at(bp,k),e,w,h,t||[0,0,0,0],{lIns:7.2,tIns:3.6,rIns:7.2,bIns:3.6});blocks(tc,c,{C:o.C,w:c._iw,tr:fr&&fr.c?{c:fr.c.c}:null,cell:1});};
  function gfx(g,e,w,h,o){const gd=sub(g,'graphic','graphicData');if(!gd)return;for(const n of [...gd.children].flatMap(alt)){const k=n.localName,X0={x:0,y:0,w,h};
      if(k==='pic'){const x=V.xf(sub(n,'spPr','xfrm'));if(x&&(x.rot||x.fh||x.fv)){const b=el('div',`position:absolute;left:${px((w-x.w)/2)};top:${px((h-x.h)/2)};width:${px(x.w)};height:${px(x.h)}`);b._g={rot:x.rot,fh:x.fh,fv:x.fv};e.append(b);V.pic(n,o.C,b,x.w,x.h);}else V.pic(n,o.C,e,w,h);}
      else if(k==='wsp'){const x=V.xf(sub(n,'spPr','xfrm'))||X0;V.node(n,o.C,e,{word:word(o),S:{ox:x.x+(x.w-w)/2,oy:x.y+(x.h-h)/2,sx:1,sy:1},X:X0});}
      else if(k==='wgp'||k==='wpc'){if(k==='wgp'){const x=V.xf(sub(n,'grpSpPr','xfrm'));V.node(n,o.C,e,{word:word(o),S:x?{ox:x.x,oy:x.y,sx:w/(x.w||w),sy:h/(x.h||h)}:undefined});}else V.tree(n,o.C,e,{word:word(o)});}
      else V.graphic(gd,o.C,e,w,h,{});}}
  function drawing(g,e,R,P,o){
    const x=kid(g,'extent'),w=num(x,'cx',0)/12700,h=num(x,'cy',0)/12700,ln=sub(g,'docPr','hlinkClick');if(on(kid(g,'docPr'))===false)return;
    if(g.localName==='inline'){const k=Math.min(1,(o.w||1e4)/w,1e4),b=el('span',`display:inline-block;position:relative;text-indent:0;vertical-align:baseline;width:${px(w*k)};height:${px(h*k)}`);b.dataset.o=1;b._ob=1;gfx(g,b,w*k,h*k,o);e.append(b);return;}
    const pH=kid(g,'positionH'),pV=kid(g,'positionV'),so=num(g,'simplePos',0)?kid(g,'simplePos'):null,wr=[...g.children].find(c=>/^wrap/.test(c.localName)),wk=wr?wr.localName:'wrapNone',dst=k=>num(g,'dist'+k,0)/12700,v=(n,k)=>{const q=kid(n,k);return q?q.textContent.trim():null;};
    float(e,w,h,{hr:at(pH,'relativeFrom')||'column',ha:v(pH,'align'),hx:(+v(pH,'posOffset')||0)/12700,hp:v(pH,'pctPosHOffset'),vr:at(pV,'relativeFrom')||'paragraph',va:v(pV,'align'),vy:(+v(pV,'posOffset')||0)/12700,wk,side:at(wr,'wrapText')||'bothSides',back:/^(1|true)$/.test(at(g,'behindDoc')||''),d:[dst('T'),dst('R'),dst('B'),dst('L')],z:num(g,'relativeHeight',0)},o,b=>gfx(g,b,w,h,o));
  }
  /* objet flottant : hors du texte (posé après la mise en pages) ; s'il pousse le texte, un bloc vide garde sa place */
  function float(e,w,h,A,o,fill){
    const b=o.st0(`width:${px(w)};height:${px(h)}`);b.dataset.o=1;fill(b);const m=el('span');m._mk={k:'float',b,w,h,A};
    if(o.hf||o.cell||/^wrapNone$/.test(A.wk)){e.append(m);return;}
    const cw=o.w,mg0=o.sec?o.sec.ml:0,pw=o.sec?o.sec.w:cw;let x=A.hr==='page'?A.hx-mg0:A.hx;if(A.ha){const W0=A.hr==='page'?pw:cw,q=A.ha==='center'?(W0-w)/2:/right|outside/.test(A.ha)?W0-w:0;x=A.hr==='page'?q-mg0:q;}
    if(A.wk==='wrapTopAndBottom'||w>cw*.86){if(/paragraph|line/.test(A.vr)){const f=el('div',`height:${px(Math.max(0,h+Math.max(0,A.vy)+A.d[0]+A.d[2]))};clear:both`);f._ob=1;f._keep=1;m._mk.rel=f;m._mk.x=x;m._mk.dy=Math.max(0,A.vy)+A.d[0];fk(e,{f,m:m._mk,y:Math.max(0,A.vy),h:h+A.d[0]+A.d[2],full:1});e.append(m);}else{m._mk.top=1;e.append(m);}return;}
    if(!/paragraph|line/.test(A.vr)){m._mk.late=1;m._mk.x=x;m._mk.cw=cw;e.append(m);return;}
    const left=A.side==='right'||(A.side!=='left'&&x+w/2<cw/2),y=Math.max(0,A.vy),f=el('div',left?`float:left;width:${px(Math.max(1,x+w+A.d[1]))}`:`float:right;width:${px(Math.max(1,cw-x+A.d[3]))}`);f.style.cssText+=`;height:${px(y+h+A.d[2])};shape-outside:inset(${px(y)} 0 0 0)`;f._fl=1;m._mk.rel=f;m._mk.dy=y;m._mk.x=x;
    const il=e._P.il||0,ir=e._P.ir||0;f.style.cssText+=left?`;margin-left:${px(-il)}`:`;margin-right:${px(-ir)}`;fk(e,{f,m:m._mk,y,h:h+A.d[2]});e.append(m);
  }
  /* plusieurs objets dans un paragraphe : ceux qui prennent toute la largeur d'abord ; les autres se placent par rapport au bas de ceux-là */
  function fk(e,q){const o=e._o,L=o._fk||(o._fk=[]);L.push(q);L.sort((a,b)=>(b.full||0)-(a.full||0)||a.y-b.y);let H=0;const f0=o._fr||(o._fr=o.firstChild);for(const z of L){if(z.full){const g=Math.max(0,z.y-H);z.f.style.height=px(g+z.h);z.m.dy=g+z.m.A.d[0];H+=g+z.h;}else{const g=Math.max(0,z.y-H);z.f.style.height=px(g+z.h);z.f.style.shapeOutside=`inset(${px(g)} 0 0 0)`;z.m.dy=g;}o.insertBefore(z.f,f0);}}
  const len=s=>{const m=String(s||'').match(/^(-?[\d.]+)(pt|in|cm|mm|px|pc)?$/);return m?+m[1]*({pt:1,in:72,cm:28.3465,mm:2.83465,px:.75,pc:12}[m[2]]||1/12700*(0)||1):0;},css=s=>Object.fromEntries((s||'').split(';').map(x=>x.split(':').map(y=>y.trim().toLowerCase())).filter(x=>x[1]));
  const vcol=(v,d0)=>{if(!v)return d0;const m=v.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);if(m)return (m[1].length===3?[...m[1]].map(c=>c+c).join(''):m[1]).toLowerCase();return ({white:'ffffff',black:'000000',red:'ff0000',yellow:'ffff00',blue:'0000ff',green:'008000',gray:'808080',silver:'c0c0c0',window:'ffffff',windowtext:'000000'})[v.split(' ')[0].toLowerCase()]||d0;};
  function vml(n,e,R,P,o){
    for(const s of [...n.children].flatMap(alt)){const k=s.localName;if(!/^(shape|rect|roundrect|oval|line|group)$/.test(k))continue;const c=css(at(s,'style'));let w=len(c.width),h=len(c.height);
      if(/^t/.test(s.getAttribute('o:hr')||'')){const x=el('span',`display:inline-block;height:${px(Math.max(.5,h||1.5))};width:100%`);x._bx={bg:vcol(at(s,'fillcolor'),'a0a0a0')};x.dataset.o=1;e.append(runEl(d.FT,'\u200b',mkR(d,R,P)),x);continue;}
      if(k==='line'){const a=(at(s,'from')||'0,0').split(',').map(len),b=(at(s,'to')||'0,0').split(',').map(len);w=Math.abs(b[0]-a[0]);h=Math.abs(b[1]-a[1]);c['margin-left']=Math.min(a[0],b[0])+'pt';c['margin-top']=Math.min(a[1],b[1])+'pt';c.position='absolute';}
      if(!w&&!h||c.visibility==='hidden')continue;
      const fill=(b,s,w,h)=>{const im=kid(s,'imagedata'),I=im&&o.C.im(rid(im)),cr=['cropleft','croptop','cropright','cropbottom'].map(q=>{const v=at(im,q);return v?(/f$/.test(v)?parseFloat(v)/65536:parseFloat(v)):0;});if(I){b._im={im:I,cr:cr.some(Boolean)?cr:null,a:1};}
        const no=v=>/^(f|false|0)$/.test(v||''),k=s.localName,fl=no(at(s,'filled'))||im||k==='line'||(k==='shape'&&!at(s,'fillcolor'))?null:{c:vcol(at(s,'fillcolor'),'ffffff'),a:1},sk=no(at(s,'stroked'))||im||(k==='shape'&&!at(s,'strokecolor')&&!at(s,'stroked'))?null:{c:vcol(at(s,'strokecolor'),'000000'),a:1,w:len(at(s,'strokeweight'))||.75};
        if(fl||sk){const m=Math.min(w,h),G=V.G,p=k==='oval'?G.ellipse(w,h):k==='roundrect'?G.roundRect(w,h,()=>.1667,m):k==='line'?G.line(w,h):G.rect(w,h);b._sh={P:[{c:p,f:k!=='line',s:1}],f:fl,s:sk};}
        const t=kid(s,'textbox');if(t){const q=(at(t,'inset')||'').split(',').map(x=>x.trim()),I=(i,d)=>q[i]?len(q[i]):d,c2=el('div',`position:absolute;left:${px(I(0,7.2))};top:${px(I(1,3.6))};width:${px(Math.max(1,w-I(0,7.2)-I(2,7.2)))}`);b.append(c2);const tc=kid(t,'txbxContent');if(tc)blocks(tc,c2,{C:o.C,w:w-I(0,7.2)-I(2,7.2),cell:1});}};
      const grp=(b,s,w,h)=>{const cs=(at(s,'coordsize')||'1000,1000').split(',').map(Number),co=(at(s,'coordorigin')||'0,0').split(',').map(Number),kx=w/(cs[0]||1),ky=h/(cs[1]||1);for(const q of s.children)if(/^(shape|rect|roundrect|oval|line|group)$/.test(q.localName)){const y=css(at(q,'style'));let a=(parseFloat(y.left)||0)-co[0],t=(parseFloat(y.top)||0)-co[1],W1=(parseFloat(y.width)||0)*kx,H1=(parseFloat(y.height)||0)*ky;const i=el('div',`position:absolute;left:${px(a*kx)};top:${px(t*ky)};width:${px(W1)};height:${px(H1)}`);b.append(i);q.localName==='group'?grp(i,q,W1,H1):fill(i,q,W1,H1);}};
      const go=b=>k==='group'?grp(b,s,w,h):fill(b,s,w,h);
      if(c.position==='absolute'){const wr=kid(s,'wrap'),wt=at(wr,'type')||'';float(e,w,h,{hr:({margin:'margin',page:'page',text:'column'})[c['mso-position-horizontal-relative']]||'column',ha:/^(left|center|right)$/.test(c['mso-position-horizontal']||'')?c['mso-position-horizontal']:null,hx:len(c['margin-left']),vr:({margin:'margin',page:'page',text:'paragraph'})[c['mso-position-vertical-relative']]||'paragraph',va:/^(top|center|bottom)$/.test(c['mso-position-vertical']||'')?c['mso-position-vertical']:null,vy:len(c['margin-top']),wk:/^(square|tight|through)$/.test(wt)?'wrapSquare':/topandbottom/i.test(wt)?'wrapTopAndBottom':'wrapNone',side:'bothSides',back:/^-/.test(c['z-index']||''),d:[0,9,0,9],z:+c['z-index']||0},o,go);}
      else{const q=Math.min(1,(o.w||1e4)/w),b=el('span',`display:inline-block;position:relative;text-indent:0;width:${px(w*q)};height:${px(h*q)}`);b.dataset.o=1;b._ob=1;w*=q;h*=q;go(b);e.append(b);}
    }
  }
  /* — tableaux — */
  const mar=(n,T0)=>{const o={};if(n)for(const [k,...a] of [['t','top'],['l','left','start'],['b','bottom'],['r','right','end']])for(const q of a){const x=kid(n,q);if(x)o[k]=num(x,'w',0)/TW;}return Object.assign({},T0,o);};
  function tbl(t,host,o){
    const pr=kid(t,'tblPr'),sid=at(kid(pr,'tblStyle'),'val')||dfT,S=style(sid),tp=[...S.t.map(s=>kid(s,'tblPr')),pr].filter(Boolean),lk=kid(pr,'tblLook'),lv=parseInt(at(lk,'val')||'04A0',16),LK=(a,m)=>{const v=at(lk,a);return v!=null?/^(1|true|on)$/.test(v):!!(lv&m);},fl={fr:LK('firstRow',0x20),lr:LK('lastRow',0x40),fc:LK('firstColumn',0x80),lc:LK('lastColumn',0x100),bh:!LK('noHBand',0x200),bv:!LK('noVBand',0x400)};
    let B={},M={t:0,l:5.4,b:0,r:5.4},ind=0,jc=null,lay=null;const bs=n=>{const q={};if(n)for(const [k,...a] of [['t','top'],['l','left','start'],['b','bottom'],['r','right','end'],['h','insideH'],['v','insideV']])for(const x of a){const z=bord(kid(n,x),T);if(z!==undefined)q[k]=z;}return q;};
    for(const p of tp){B=Object.assign(B,bs(kid(p,'tblBorders')));M=mar(kid(p,'tblCellMar'),M);const i=kid(p,'tblInd');if(i)ind=num(i,'w',0)/TW;const j=kid(p,'jc');if(j)jc=at(j,'val');const l=kid(p,'tblLayout');if(l)lay=at(l,'type');}
    const rows=[];(function f(n){for(const c0 of n.children)for(const c of alt(c0)){if(c.localName==='tr')rows.push(c);else if(/^(sdt|sdtContent|customXml|ins)$/.test(c.localName))f(c.localName==='sdt'?kid(c,'sdtContent')||c:c);}})(t);if(!rows.length)return;
    const cells=r=>{const a=[];(function f(n){for(const c0 of n.children)for(const c of alt(c0)){if(c.localName==='tc')a.push(c);else if(/^(sdt|sdtContent|customXml)$/.test(c.localName))f(c.localName==='sdt'?kid(c,'sdtContent')||c:c);}})(r);return a;};
    let cols=kids(kid(t,'tblGrid'),'gridCol').map(c=>num(c,'w',0)/TW);
    const RW=rows.map(r=>{const tp=kid(r,'trPr');let g=num(kid(tp,'gridBefore'),'val',0);const gb=g;return {r,tp,gb,c:cells(r).map(c=>{const p=kid(c,'tcPr'),s=num(kid(p,'gridSpan'),'val',1),w=kid(p,'tcW'),vm=kid(p,'vMerge'),o={c,p,g,s,w:w&&at(w,'type')!=='pct'&&at(w,'type')!=='auto'?num(w,'w',0)/TW:0,pc:w&&at(w,'type')==='pct'?(/%/.test(at(w,'w'))?parseFloat(at(w,'w'))/100:num(w,'w',0)/5000):0,vm:vm?(at(vm,'val')==='restart'?1:2):0};g+=s;return o;}),n:g};});
    const n=Math.max(cols.length,...RW.map(r=>r.n)),tw=kid(tp[tp.length-1],'tblW'),pw=(at(tw,'type')==='pct'?(/%/.test(at(tw,'w')||'')?parseFloat(at(tw,'w'))/100:num(tw,'w',5000)/5000)*o.w:at(tw,'type')==='dxa'?num(tw,'w',0)/TW:0);
    while(cols.length<n)cols.push(0);const sum=()=>cols.reduce((a,b)=>a+b,0);
    /* largeurs écrites dans les cases : elles font foi quand la grille est vide ou fausse (documents faits par d'autres logiciels) */
    const W1=Array(n).fill(0);RW.forEach(r=>r.c.forEach(c=>{const w=c.w||c.pc*(pw||o.w);if(c.s===1&&w)W1[c.g]=Math.max(W1[c.g],w);}));
    const eq=cols.length>1&&cols.every(c=>Math.abs(c-cols[0])<.6),dif=W1.every(Boolean)&&W1.some((w,i)=>Math.abs(w-cols[i])>Math.max(4,cols[i]*.12));if(!sum()||(dif&&(eq||lay==='fixed')))cols=W1.map((w,i)=>w||cols[i]);
    if(cols.some(c=>!c)){const f=cols.filter(c=>!c).length,r=Math.max(20*f,(pw||o.w)-sum());cols=cols.map(c=>c||r/f);}
    if(pw&&Math.abs(sum()-pw)>pw*.06&&!(at(tw,'type')==='dxa'&&W1.every(Boolean))){const k=pw/sum();cols=cols.map(c=>c*k);}
    const lim=o.w*(o.cell?1:1.12);if(sum()>lim+1&&lay!=='fixed'){const k=o.w/sum();cols=cols.map(c=>c*k);}
    const nr=RW.length,L=RW.map((r,i)=>{const h=kid(r.tp,'trHeight'),ct=[];if(r.gb)ct.push({g:r.gb,rs:1,pad:[0,0,0,0],fill(){}});
      for(const c of r.c){if(c.vm===2&&i&&RW[i-1].c.some(q=>q.g===c.g&&q.vm))continue;let rs=1;if(c.vm)for(let q=i+1;q<nr;q++){const y=RW[q].c.find(z=>z.g===c.g);if(y&&y.vm===2)rs++;else break;}
        const Z=['wholeTable'],ri=i-(fl.fr?1:0),ci=c.g-(fl.fc?1:0);if(fl.bh&&!(fl.fr&&!i))Z.push(ri%2?'band2Horz':'band1Horz');if(fl.bv&&!(fl.fc&&!c.g))Z.push(ci%2?'band2Vert':'band1Vert');if(fl.fc&&!c.g)Z.push('firstCol');if(fl.lc&&c.g+c.s>=n)Z.push('lastCol');if(fl.fr&&!i)Z.push('firstRow');if(fl.lr&&i===nr-1)Z.push('lastRow');
        let tr={},tq={},bg,bb=Object.assign({},B),va=null;const lst={t:i===0,b:i+rs>=nr,l:c.g===0,r:c.g+c.s>=n};let ed={t:lst.t?bb.t:bb.h,b:lst.b?bb.b:bb.h,l:lst.l?bb.l:bb.v,r:lst.r?bb.r:bb.v};
        for(const s of S.t){const q=[[s,'wholeTable'],...kids(s,'tblStylePr').map(x=>[x,at(x,'type')])];for(const z of Z)for(const [x,ty] of q)if(ty===z){tr=mg(tr,rPr(kid(x,'rPr'),X));tq=mg(tq,pPr(kid(x,'pPr'),X));const tc=kid(x,'tcPr');const sh=shd(kid(tc,'shd'),T);if(sh!==undefined)bg=sh;const v=kid(tc,'vAlign');if(v)va=at(v,'val');if(z!=='wholeTable'){const y=bs(kid(tc,'tcBorders')),hz=/Horz|Row/.test(z),e1={t:hz||i===0?y.t:y.h,b:hz||i===nr-1?y.b:y.h,l:!hz||c.g===0?y.l:y.v,r:!hz||c.g+c.s>=n?y.r:y.v};for(const k in e1)if(e1[k]!==undefined)ed[k]=e1[k];}}}
        const sh=shd(kid(c.p,'shd'),T);if(sh!==undefined)bg=sh;const y=bs(kid(c.p,'tcBorders'));for(const k of 'tlbr')if(y[k]!==undefined)ed[k]=y[k];const v=kid(c.p,'vAlign');if(v)va=at(v,'val');const m=mar(kid(c.p,'tcMar'),M),cw=cols.slice(c.g,c.g+c.s).reduce((a,b)=>a+b,0),td=at(kid(c.p,'textDirection'),'val');
        ct.push({g:c.s,rs,pad:[m.t,m.r,m.b,m.l],va:{center:'middle',bottom:'bottom'}[va]||'top',bg,bd:{t:ed.t,r:ed.r,b:ed.b,l:ed.l},fill:x=>{
          if(td&&/^(btLr|tbRl|tbRlV)/.test(td)){const hh=Math.max(num(h,'val',0)/TW,40),q=el('div','position:relative'),b=el('div','position:absolute;white-space:nowrap;width:max-content'),R1=/^bt/.test(td)?-90:90;b._g={rot:R1};q.append(b);x.append(q);blocks(c.c,b,{C:o.C,w:hh,tr:mg(o.tr,tr),tp:mg(o.tp,tq),cell:1,F:[],st0:o.st0,sec:o.sec});(d.rot=d.rot||[]).push({q,b,cw:cw-m.l-m.r,hh});return;}
          blocks(c.c,x,{C:o.C,w:cw-m.l-m.r,tr:mg(S.r,tr),tp:mg(S.p,tq),cell:1,F:[],st0:o.st0,sec:o.sec});}});}
      return {h:h?num(h,'val',0)/TW:0,hd:on(kid(r.tp,'tblHeader')),cs:on(kid(r.tp,'cantSplit')),c:ct};});
    const fp=kid(pr,'tblpPr'),Tt=tableEl(d,host,cols,L,jc==='center'?{ml:'auto',mr:'auto'}:/right|end/.test(jc||'')?{ml:'auto'}:{ml:px(ind-(o.cell||cm>=15?0:M.l))});if(fp&&/center/.test(at(fp,'tblpXSpec')||''))Tt.style.marginLeft=Tt.style.marginRight='auto';
  }
  const inner=(n,q)=>{for(const c0 of n.children)for(const c of alt(c0)){if(c.localName==='sdt'){const s=kid(c,'sdtContent');if(s)inner(s,q);}else if(/^(customXml|ins|moveTo|smartTag)$/.test(c.localName))inner(c,q);else if(/^(p|tbl|sectPr|altChunk)$/.test(c.localName))q.push(c);}return q;};
  function blocks(n,host,o){
    const Q=Array.isArray(n)?n:inner(n,[]);o.st0=o.st0||(css=>st.add(css));o.F=o.F||[];
    const id=q=>q&&q.localName==='p'?at(sub(q,'pPr','pStyle'),'val')||dfP:null,bd=q=>q&&q.localName==='p'?mg(style(id(q)).p,pPr(kid(q,'pPr'),X)).bd:null;
    Q.forEach((c,i)=>{try{if(c.localName==='p'){if(sub(c,'pPr','rPr')&&on(sub(c,'pPr','rPr','vanish'))&&!c.textContent.trim())return;doPara(c,host,o,{prev:id(Q[i-1]),next:id(Q[i+1]),bp:bd(Q[i-1]),bn:bd(Q[i+1]),first:!i});}else if(c.localName==='tbl')tbl(c,host,o);}catch(x){console.warn('[convertir] bloc',x);}});
    /* Word ne compte pas le paragraphe vide obligatoire après un tableau en fin de case */
    if(o.cell&&Q.length>1&&Q[Q.length-1].localName==='p'&&Q[Q.length-2].localName==='tbl'&&!Q[Q.length-1].textContent.trim()&&!all(Q[Q.length-1],'drawing').length&&host.lastChild)host.lastChild.remove();
  }
  /* — sections — */
  const secs=[];{const Q=inner(body,[]);let c=[];for(const b of Q){if(b.localName==='sectPr'){secs.push({q:c,s:b});c=[];continue;}c.push(b);const s=b.localName==='p'&&sub(b,'pPr','sectPr');if(s){secs.push({q:c,s});c=[];}}if(c.length||!secs.length)secs.push({q:c,s:secs.length?secs[secs.length-1].s:null});}
  const HF={};let prev={};const F2=[];
  for(const s of secs){const x=s.s,pg=kid(x,'pgSz'),mr=kid(x,'pgMar'),cl=kid(x,'cols'),v=(n,k,q)=>num(n,k,q)/TW,ab=Math.abs;
    s.w=v(pg,'w',11906);s.h=v(pg,'h',16838);s.mt=ab(v(mr,'top',1440));s.mb=ab(v(mr,'bottom',1440));s.ml=v(mr,'left',1440)+v(mr,'gutter',0);s.mr=v(mr,'right',1440);s.hd=v(mr,'header',708);s.fd=v(mr,'footer',708);s.ty=at(kid(x,'type'),'val')||'nextPage';s.va=at(kid(x,'vAlign'),'val');s.tp=on(kid(x,'titlePg'));
    const cn=num(cl,'num',1),sp=v(cl,'space',720),cw=s.w-s.ml-s.mr,cc=kids(cl,'col');s.cols=[];if(cc.length>1&&/^(0|false)$/.test(at(cl,'equalWidth')||'1')){let a=0;for(const c of cc){const w=v(c,'w',0);s.cols.push([a,w]);a+=w+v(c,'space',0);}}else for(let i=0;i<cn;i++){const w=(cw-sp*(cn-1))/cn;s.cols.push([i*(w+sp),w]);}
    const pn=kid(x,'pgNumType');s.pn=pn&&at(pn,'start')!=null?num(pn,'start',1):null;s.pf=at(pn,'fmt');
    s.hf={};for(const k of ['headerReference','footerReference'])for(const r of kids(x,k)){const p=MR[rid(r)];if(p)s.hf[k[0]+(at(r,'type')||'default')]=p.t;}s.hf=Object.assign({},prev,s.hf);prev=s.hf;
    s.el=st.add(`width:${px(s.cols[0][1])}`);blocks(s.q,s.el,{C:MC,w:s.cols[0][1],sec:s,F:F2});}
  const mkHF=async(p,s)=>{const x=await z.xml(p);if(!x)return null;const k=p+'|'+s.w+'|'+s.ml+'|'+s.mr;if(HF[k])return HF[k];const C=await part(p),e=st.add(`width:${px(s.w-s.ml-s.mr)}`);blocks(x,e,{C,w:s.w-s.ml-s.mr,sec:s,hf:1});return HF[k]={e};};
  for(const s of secs){s.H={};for(const k in s.hf)if((k!=='hfirst'&&k!=='ffirst'||s.tp)&&(k!=='heven'&&k!=='feven'||evenOdd))s.H[k]=await mkHF(s.hf[k],s);}
  /* notes : une colonne à part, chaque note mesurée */
  const noteEl=(q,w)=>{const {n,C}=NT[q],e=st.add(`width:${px(w)}`);blocks(n,e,{C,w,no:q[0]==='e'?V.rom(numNote[q]):String(numNote[q]),cell:1});return e;};
  for(let i=0;i<used.length;i++){const q=used[i];if(q[0]==='f')NT[q].e=noteEl(q,secs[0].w-secs[0].ml-secs[0].mr);}
  const en=used.filter(q=>q[0]==='e');if(en.length){const s=secs[secs.length-1],l=el('div',`height:${px(8)}`);const b=el('div',`height:${px(.5)};width:${px(144)}`);b._bx={bg:'000000'};l.append(b);s.el.append(l);for(const q of en)blocks(NT[q].n,s.el,{C:NT[q].C,w:s.cols[0][1],no:V.rom(numNote[q]),cell:1});}
  if(prog)prog(.35);
  await FT.load(p=>prog&&prog(.35+p*.2));styleRuns(FT);
  for(const r of d.rot||[]){const b=r.b.getBoundingClientRect(),w=b.width/K,h=b.height/K,H=Math.max(r.hh,w);r.q.style.cssText+=`;height:${px(H)}`;r.b.style.left=px((r.cw-w)/2);r.b.style.top=px((H-h)/2);}
  V.tabs(d.tabs.filter(t=>t.e.isConnected));
  if(prog)prog(.65);
  return layout(d,secs,NT,{evenOdd,title:null});
}

/* ═════════ 3. Mise en pages ═════════ */
function linesOf(it,out,oy=0){for(const i of it){if(i.t==='text'&&!i.fl)out.push([Math.min(i.lt,i.y),Math.max(i.lb,i.y+i.h)]);else if((i.t==='img'||i.t==='path')&&!i.fl)out.push([i.y,i.y+i.h]);else if(i.t==='g')out.push([i.y,i.y+i.h]);}return out;}
async function layout(d,secs,NT,o){
  const FT=d.FT,P=await Pdf.make(FT),pages=[],heads=[];
  const rel=(e,root)=>{const a=e.getBoundingClientRect(),b=root.getBoundingClientRect();return {x:(a.left-b.left)/K,y:(a.top-b.top)/K,w:a.width/K,h:a.height/K};};
  const nh={};const noteH=q=>nh[q]||(nh[q]=(()=>{const g=grab(NT[q].e,FT);return {g,h:g.h};})());
  let pno=0,cur=null;
  const newPage=(s,first)=>{pno=first&&s.pn!=null?s.pn:pno+1;cur={s,w:s.w,h:s.h,no:pno,first,fl:[],back:[],front:[],notes:[],y:0};pages.push(cur);return cur;};
  const hfOf=(s,pg)=>{const k=pg.first&&s.tp?'first':o.evenOdd&&pg.no%2===0?'even':'default';return [s.H['h'+k],s.H['f'+k]];};
  const size=h=>h?(h.h=h.h!=null?h.h:h.e.getBoundingClientRect().height/K):0;
  for(let si=0;si<secs.length;si++){const s=secs[si],root=s.el;
    let G=grab(root,FT);const M=G.marks;
    /* objets posés par rapport à la page ou à la marge mais qui repoussent le texte : place réservée en haut du paragraphe voisin */
    const H=G.h,L=linesOf(G.it,[]).sort((a,b)=>a[0]-b[0]);
    const paras=[],rows=[],keep=[],top=[];
    (function f(n,cell){for(let c=n.firstElementChild;c;c=c.nextElementSibling){
      if(c._pa){const r=rel(c,root),q=c._pp||{},e=c.querySelector('div')||c;paras.push({t:r.y,b:r.y+r.h,q,cell,c});if(!cell&&q.ol!=null&&c.textContent.trim())heads.push({s:c.textContent.replace(/[\u200b\s]+/g,' ').trim(),l:q.ol,si,y:r.y+(c._pa.sb||0)});if(c.querySelector('table'))f(c,cell);}
      else if(c.tagName==='TABLE'){const r=[...c.rows].map(x=>Object.assign(rel(x,root),{r:x._row||{}}));rows.push({t:r.length?r[0].y:0,b:r.length?r[r.length-1].y+r[r.length-1].h:0,r});[...c.rows].forEach(x=>[...x.cells].forEach(y=>f(y,1)));}
      else f(c,cell);}})(root,0);
    /* une image ou une ligne de tableau ne se coupe pas si elle tient dans une page */
    const bodyH=s.h-s.mt-s.mb;for(const t of rows)for(const r of t.r)if(r.r.cs&&r.h<bodyH*.9)L.push([r.y+.3,r.y+r.h-.3]);
    root.querySelectorAll('[data-o]').forEach(x=>{if(x._ob){const r=rel(x,root);if(r.h<bodyH)L.push([r.y,r.y+r.h]);}});[...root.querySelectorAll('div')].forEach(x=>{if(x._keep||x._fl){const r=rel(x,root);if(r.h<bodyH*.9&&r.h>0)L.push([r.y,r.y+r.h-.2]);}});
    for(const p of paras)if(p.c._fk){let a=1e9,b=0;for(const z of p.c._fk){const r=rel(z.f,root);a=Math.min(a,r.y);b=Math.max(b,r.y+r.h);}if(b-a<bodyH*.95){const l=L.find(l=>l[0]>=p.t-1&&l[1]<=p.b+1);L.push([Math.min(a,l?l[0]:a),Math.max(b,l&&l[1]<b+40?l[1]:b)-.2]);}}
    L.sort((a,b)=>a[0]-b[0]);
    const full=G.it.filter(i=>i.t!=='text'||/[^\s\u200b]/.test(i.s||'x')).map(i=>i.y+(i.h||0)/2).sort((a,b)=>a-b);
    const starts=[...L.map(l=>l[0]),...rows.flatMap(t=>t.r.map(r=>r.y)),...paras.map(p=>p.t+(p.c._pa.sb||0))].sort((a,b)=>a-b);
    const forced=[...M.filter(m=>m.m.k==='page'||m.m.k==='column').map(m=>{if(!m.m.end)return {y:m.y,k:m.m.k};const p=paras.filter(p=>p.t<=m.y+.5&&p.b>=m.y-.5).pop();return {y:p?p.b:m.y,k:m.m.k};}),...paras.filter(p=>p.q.pb&&p.t>1).map(p=>({y:p.t,k:'page'}))].sort((a,b)=>a.y-b.y),hints=M.filter(m=>m.m.k==='hint').map(m=>m.y).sort((a,b)=>a-b),nts=M.filter(m=>m.m.k==='note'&&m.m.q[0]==='f');
    paras.forEach(p=>{p.L=[];});{let j=0;const S=paras.slice().sort((a,b)=>a.t-b.t);for(const p of S){const q=L.filter(l=>l[0]>=p.t-1&&l[1]<=p.b+1);const m=[];for(const l of q){const z=m[m.length-1];if(z&&l[0]<z[1]-(z[1]-z[0])*.5)z[1]=Math.max(z[1],l[1]);else m.push(l.slice());}p.L=m;}}
    const nocross=y=>{for(let k=0;k<40;k++){let m=null;for(const l of L){if(l[0]>=y)break;if(l[1]>y+.75&&l[0]<y-.01&&(m==null||l[0]<m))m=l[0];}if(m==null)return y;y=m;}return y;};
    /* meilleure coupe ≤ lim : jamais au milieu d'une ligne, ni un titre seul en bas, ni une ligne orpheline */
    const cut=(y0,lim)=>{let y=nocross(lim);if(y<=y0+1)return lim;const y1=y;for(let k=0;k<12;k++){let z=y;
        for(const p of paras){if(p.cell||!p.L.length)continue;const l0=p.L[0][0],ln=p.L[p.L.length-1];
          if(l0<y-.5&&ln[1]>y+.75){const up=p.L.filter(l=>l[1]<=y+.75).length,dn=p.L.length-up;if(p.q.kl&&p.b-p.t<bodyH*.8)z=Math.min(z,p.t+(p.c._pa.sb||0));else if(p.q.wc&&p.L.length>1){if(up<2)z=Math.min(z,l0);else if(dn<2&&up>1)z=Math.min(z,p.L[up-1][0]);}}
          else if(p.q.kn&&Math.abs(p.b-y)<Math.max(2,1)&&ln[1]<=y+.75)z=Math.min(z,l0);}
        if(z>=y-.01)break;y=nocross(z);if(y<=y0+bodyH*.12)return y1;}
      return y;};
    if(!(si&&s.ty==='continuous'&&cur&&cur.w===s.w&&cur.h===s.h)){if(si&&/^(odd|even)Page$/.test(s.ty)&&cur&&(cur.no+1)%2!==(s.ty==='oddPage'?1:0))newPage(s,false);newPage(s,true);}
    const area=pg=>{const [h,f]=hfOf(pg.s,pg),t=Math.max(pg.s.mt,h?pg.s.hd+size(h):0),b=pg.h-Math.max(pg.s.mb,f?pg.s.fd+size(f):0);return [t,b];};
    let y=0,ci=0,colTop=null;const nc=s.cols.length;const place=[];
    /* objets « late » : la zone qu'ils occupent en haut de page est gardée vide */
    let guard=0;
    let auto=0;
    while(y<H-.2&&guard++<3000){
      if(auto){const f=forced.find(q=>!q.used&&q.y>=y-.2);if(f&&f.k==='page'&&f.y<y+60&&!full.some(q=>q>y-.5&&q<f.y-.2)){f.used=1;auto=0;y=Math.max(y,f.y);continue;}auto=0;}
      const pg=cur,[t0,b0]=area(pg);if(colTop==null)colTop=t0+pg.y;
      let hold=0;const hT=rows.find(t=>t.t<y-.5&&t.b>y+1),hr=hT?hT.r.filter((r,i)=>r.r.hd&&hT.r.slice(0,i+1).every(q=>q.r.hd)):[];const hh=hr.length&&hr[hr.length-1].y+hr[hr.length-1].h<=y+.5?hr.reduce((a,r)=>a+r.h,0):0;if(hh&&hh<bodyH*.5)hold=hh;
      const avail=()=>b0-colTop-hold-(pg.notes.length?pg.notes.reduce((a,q)=>a+noteH(q).h,0)+9:0);
      let lim=y+avail(),c,why=null,sc=1;
      const pick=lim=>{const f=forced.find(q=>q.y>y+.2&&q.y<=lim+.5||(q.y>=y-.2&&q.y<=y+.2&&!q.used));if(f){return [f.y,f];}if(H<=lim+.75)return [H,null];
        const tol=(b0-t0)*.05,hn=hints.filter(q=>q>y+(b0-t0)*.35&&q<=lim+tol).pop();if(hn!=null&&hn>lim-(b0-t0)*.16){const z=nocross(hn+.5);return [z>hn-30?Math.min(z,hn):hn,null,1];}
        return [cut(y,lim),null];};
      let r=pick(lim);
      for(let k=0;k<4;k++){const nn=nts.filter(m=>m.y>=y-.5&&m.y<r[0]-.5).map(m=>m.m.q).filter(q=>!pg.notes.includes(q));if(!nn.length)break;const add=nn.reduce((a,q)=>a+noteH(q).h,0)+(pg.notes.length?0:9),r2=pick(lim-add);if(r2[0]>=r[0]-.5){pg.notes.push(...nn);break;}const n2=nts.filter(m=>m.y>=y-.5&&m.y<r2[0]-.5).map(m=>m.m.q).filter(q=>!pg.notes.includes(q));if(r2[0]>y+1||!n2.length){r=r2;const a2=n2.reduce((a,q)=>a+noteH(q).h,0)+(pg.notes.length?0:9);pg.notes.push(...n2);if(Math.abs(a2-add)<1)break;break;}else{pg.notes.push(...nn);break;}}
      c=r[0];if(r[1])r[1].used=1;const used=c-y;if(r[2]&&used>avail()+.5)sc=avail()/used;
      /* colonnes d'une section continue : équilibrées */
      if(nc>1&&ci===0&&si<secs.length-1&&secs[si+1].ty==='continuous'&&H-y<avail()*nc){let a=(H-y)/nc,z=avail();for(let k=0;k<14;k++){const m=(a+z)/2;let q=y,n=0;while(q<H-.2&&n<nc){const e=H<=q+m+.75?H:cut(q,q+m);q=e<=q?q+m:e;n++;}if(q>=H-.3)z=m;else a=m;}s.bal=z;}
      if(s.bal&&!r[1]&&c<H){const q=cut(y,y+s.bal);if(q>y+1)c=Math.min(c,q);}
      const X=s.ml+s.cols[ci][0];
      if(hold)pg.fl.push({G,a:hr[0].y,b:hr[hr.length-1].y+hr[hr.length-1].h,x:X,y:colTop,s:1});
      pg.fl.push({G,a:y,b:c,x:X,y:colTop+hold,s:sc,si});place.push({pg,a:y,b:c,x:X,y:colTop+hold,s:sc,ci});
      const h=(c-y)*sc+hold;let nx=c;
      if(c<H-.2){/* l'espace avant un paragraphe ne compte pas en haut d'une page (sauf après un saut demandé) */
        const f=starts.find(q=>q>=c-.6);if(!r[1]&&f!=null&&f-c<60)nx=Math.max(c,f);
        if(nx<=y+.01&&!r[1])nx=y+Math.max(1,avail());
        if(ci+1<nc&&!(r[1]&&r[1].k==='page')){ci++;pg.yb=Math.max(pg.yb||0,colTop+h-t0);}else{ci=0;pg.yb=0;newPage(s,false);colTop=null;auto=!r[1];}
        y=nx;
      }else{y=H;const e=Math.max(pg.yb||0,colTop+h-t0);pg.y=e;pg.yb=0;}
    }
    if(s.va==='center'&&cur.fl.length===1){const [t0,b0]=area(cur),f=cur.fl[0],sp=(b0-t0-(f.b-f.a))/2;if(sp>0){f.y+=sp;place.forEach(p=>{if(p.pg===cur)p.y+=sp;});}}
    /* objets flottants */
    for(const m of M)if(m.m.k==='float'){const A=m.m.A,y0=m.m.rel?rel(m.m.rel,root).y:m.y,p=place.find(q=>y0>=q.a-.6&&y0<q.b-.1)||place.filter(q=>y0>=q.a-.6).pop()||place[0];if(!p)continue;const pg=p.pg,sc=pg.s,pa=paras.filter(q=>q.t<=m.y+.5&&q.b>=m.y-.5).pop(),py=pa?pa.t:m.y;putFloat(pg,m.m,A,{cx:p.x,cw:s.cols[p.ci]?s.cols[p.ci][1]:s.w,py:p.y+(Math.max(p.a,m.m.rel?y0:py)-p.a)*p.s,rel:!!m.m.rel});}
    for(const h of heads)if(h.si===si&&h.p==null){const p=place.find(q=>h.y>=q.a-.6&&h.y<q.b);if(p){h.p=pages.indexOf(p.pg);h.y=p.y+(h.y-p.a)*p.s;}else h.p=-1;}
    root._done=1;
  }
  function putFloat(pg,m,A,q){const s=pg.s,w=m.w,h=m.h;let x,y;const col=A.hr==='page'?[0,s.w]:/^(margin|leftMargin|rightMargin|insideMargin|outsideMargin)$/.test(A.hr)?(A.hr==='leftMargin'?[0,s.ml]:A.hr==='rightMargin'?[s.w-s.mr,s.mr]:[s.ml,s.w-s.ml-s.mr]):[q.cx,q.cw];
    x=A.ha?(A.ha==='center'?col[0]+(col[1]-w)/2:/right|outside/.test(A.ha)?col[0]+col[1]-w:col[0]):col[0]+A.hx;
    const row=A.vr==='page'?[0,s.h]:A.vr==='margin'?[s.mt,s.h-s.mt-s.mb]:A.vr==='topMargin'?[0,s.mt]:A.vr==='bottomMargin'?[s.h-s.mb,s.mb]:null;
    y=row?(A.va?(A.va==='center'?row[0]+(row[1]-h)/2:/bottom|outside/.test(A.va)?row[0]+row[1]-h:row[0]):row[0]+A.vy):q.py+(q.rel?m.dy:A.vy);
    if(row===null&&y+h>s.h&&h<s.h)y=Math.max(0,s.h-h);
    const G=m.g||(m.g=grab(m.b,FT));(A.back?pg.back:pg.front).push({it:G.it,dx:x,dy:y,z:A.z||0,box:[x,y,w,h],wk:A.wk,late:m.late});}
  /* en-têtes et pieds de page */
  const tot=pages.length,setF=(e,pg)=>{let has=false;e.querySelectorAll('span').forEach(x=>{if(x._fld){has=true;x.textContent=x._fld==='PAGE'?({lowerRoman:V.rom(pg.no),upperRoman:V.rom(pg.no).toUpperCase(),lowerLetter:V.let1(pg.no),upperLetter:V.let1(pg.no).toUpperCase()}[pg.s.pf]||String(pg.no)):String(tot);}});return has;};
  for(const s of secs){let k=false;s.el.querySelectorAll('span').forEach(x=>{if(x._fld)k=true;});if(k)s.fld=1;}
  for(const pg of pages){const s=pg.s,L=[];
    const [h,f]=hfOf(s,pg);for(const [q,foot] of [[h,0],[f,1]])if(q){if(q.dyn===undefined||q.dyn){q.dyn=setF(q.e,pg);if(q.dyn){V.tabs(d.tabs.filter(t=>q.e.contains(t.e)));}q.g=grab(q.e,FT);}const y=foot?s.h-s.fd-q.g.h:s.hd;L.push({it:q.g.it,dx:s.ml,dy:y});for(const m of q.g.marks)if(m.m.k==='float'){m.m.g=null;putFloat(pg,m.m,m.m.A,{cx:s.ml,cw:s.w-s.ml-s.mr,py:y+m.y,rel:false});}}
    pg.back.sort((a,b)=>a.z-b.z);pg.front.sort((a,b)=>a.z-b.z);
    const B=[];for(const f of pg.fl){const it=clip(f.G.it,f.a,f.b);B.push({it:f.s===1?it:squash(it,f.a,f.s),dx:f.x,dy:f.y-f.a});}
    let ny=s.h-Math.max(s.mb,f?s.fd+size(f):0);const Nn=[];for(const q of pg.notes.slice().reverse()){const n=noteH(q);ny-=n.h;Nn.push({it:n.g.it,dx:s.ml,dy:ny});}if(Nn.length)Nn.push({it:[{t:'rect',x:0,y:0,w:144,h:.5,f:{c:'000000',a:1}}],dx:s.ml,dy:ny-5});
    P.page(s.w,s.h,[...pg.back,...L,...B,...Nn,...pg.front]);
  }
  P.toc=heads.filter(h=>h.p>=0).map(h=>({s:h.s,l:h.l,p:h.p,y:h.y}));P.pages=pages;
  return P;
}
/* garde ce qui se trouve entre deux hauteurs ; les fonds et les traits verticaux sont coupés au bord */
function clip(it,a,b){const o=[];for(const i of it){
    if(i.t==='text'||i.t==='lead'){const m=i.t==='lead'?i.b-2:(i.y+i.h/2);if(m>=a-.4&&m<b)o.push(i);}
    else if(i.t==='rect'&&i.in){const m=i.y+Math.min(i.h/2,3);if(m>=a-.4&&m<b)o.push(i);}
    else if(i.t==='rect'||(i.t==='edge'&&i.h)){const y=Math.max(i.y,a),z=Math.min(i.y+i.h,b);if(z>y+.05)o.push(Object.assign({},i,{y,h:z-y}));}
    else if(i.t==='edge'){if(i.y>=a-.6&&i.y<=b+.6)o.push(i);}
    else {const m=i.y+Math.min(i.h/2,4);if(m>=a-.4&&m<b)o.push(i);}
  }
  /* tableau coupé : on referme la grille en haut et en bas */
  const cut=new Map();for(const i of it)if(i.t==='edge'&&i.h&&(i.y<a-.6&&i.y+i.h>a+.6||i.y<b-.6&&i.y+i.h>b+.6)){for(const [y,k] of [[a,'t'],[b,'b']])if(i.y<y-.6&&i.y+i.h>y+.6){const q=cut.get(k)||{y,x0:1e9,x1:-1e9,s:i.s};q.x0=Math.min(q.x0,i.x);q.x1=Math.max(q.x1,i.x);cut.set(k,q);}}
  for(const [k,q] of cut)if(q.x1>q.x0+1)o.push({t:'edge',k,x:q.x0,y:q.y,w:q.x1-q.x0,h:0,s:q.s,late:1});
  return o;}
const squash=(it,a,s)=>it.map(i=>{const o=Object.assign({},i),f=y=>a+(y-a)*s;if(o.t==='text'){const y=f(i.b);o.y+=y-i.b;o.b=y;}else if(o.t==='rect'||o.t==='edge'){o.y=f(i.y);if(!i.in)o.h=i.h*s;}else o.y=f(i.y);return o;});

/* ═════════ 4. Autres formats ═════════ */
const sect=(el,w,h,m,H)=>({el,w,h,mt:m[0],mr:m[1],mb:m[2],ml:m[3],hd:m[4]||36,fd:m[5]||36,cols:[[0,w-m[1]-m[3]]],ty:'nextPage',H:H||{},pn:null});
async function finish(d,S){await d.FT.load();styleRuns(d.FT);V.tabs(d.tabs.filter(t=>t.e.isConnected));return layout(d,S,{},{});}
const BASE={ff:'Calibri',sz:11};
async function text(t,FT,st){const d=newDoc(FT,st),e=st.add(`width:${px(451)}`);for(const l of t.replace(/\r\n?/g,'\n').replace(/\f/g,'\n').split('\n')){const p=para(d,e,{ln:1.08,sa:0});put(d,p,l,BASE,p._P);endPara(d,p,BASE);p._o._pp={wc:true};}return finish(d,[sect(e,595.3,841.9,[72,72,72,72])]);}
async function markdown(t,FT,st){const E=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),I=s=>E(s).replace(/\*\*(.+?)\*\*|__(.+?)__/g,(m,a,b)=>`<b>${a||b}</b>`).replace(/(^|[^*\w])\*([^*]+)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'<a href="$2">$1</a>');let h='',tb=[];const fl=()=>{if(tb.length){h+='<table border=1>'+tb.filter(r=>!/^\s*\|?[\s:|-]+\|?\s*$/.test(r)).map((r,i)=>'<tr>'+r.trim().replace(/^\||\|$/g,'').split('|').map(c=>i?`<td>${I(c.trim())}</td>`:`<th>${I(c.trim())}</th>`).join('')+'</tr>').join('')+'</table>';tb=[];}};
  let cd=null;for(let l of t.replace(/\r\n?/g,'\n').split('\n')){if(/^\s*```/.test(l)){if(cd){fl();h+=`<pre>${E(cd.join('\n'))}</pre>`;cd=null;}else cd=[];continue;}if(cd){cd.push(l);continue;}if(/^\s*>\s?/.test(l)){fl();h+=`<blockquote>${I(l.replace(/^\s*>\s?/,''))}</blockquote>`;continue;}if(/^\s*\|.*\|/.test(l)){tb.push(l);continue;}fl();const m=l.match(/^(#{1,6})\s+(.*)/),b=l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)/);if(m)h+=`<h${m[1].length}>${I(m[2])}</h${m[1].length}>`;else if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l))h+='<hr>';else if(b)h+=`<p data-l="${1+b[1].length/2|0}" data-b="${/\d/.test(b[2])?b[2]:'•'}">${I(b[3])}</p>`;else if(l.trim())h+=`<p>${I(l)}</p>`;}if(cd)h+=`<pre>${E(cd.join('\n'))}</pre>`;fl();return html(h,FT,st);}
async function html(src,FT,st){
  const x=new DOMParser().parseFromString(src,'text/html'),d=newDoc(FT,st),e=st.add(`width:${px(483)}`),Hs={H1:20,H2:16,H3:13.5,H4:12,H5:11,H6:11};x.querySelectorAll('script,style,noscript,template,nav,button,input,select,svg').forEach(n=>n.remove());
  const col=v=>{const m=String(v||'').match(/#([0-9a-f]{6})\b/i);if(m)return m[1].toLowerCase();const r=String(v||'').match(/rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/);return r?xh([+r[1],+r[2],+r[3]]):undefined;},BL=/^(P|DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|ASIDE|FIGURE|FIGCAPTION|BLOCKQUOTE|PRE|H[1-6]|UL|OL|LI|DL|DT|DD|TABLE|HR|CENTER|FORM|BODY|ADDRESS|DETAILS|SUMMARY)$/;
  const imgs=new Map();await Promise.all([...x.querySelectorAll('img')].slice(0,300).map(async i=>{const s=i.getAttribute('src')||'';if(/^(data:image|https?:)/.test(s))try{const u=new Uint8Array(await (await fetch(s)).arrayBuffer());const I=new Img(u,s);if(!I.w){const c=await I.canvas(0);I.w=c.width;I.h=c.height;}imgs.set(i,I);}catch(e){}}));
  function inl(n,p,R){for(const c of n.childNodes){if(c.nodeType===3){let t=c.nodeValue;if(!R.pre)t=t.replace(/\s+/g,' ');if(!p.textContent&&!R.pre)t=t.replace(/^ /,'');put(d,p,t,R,p._P);continue;}if(c.nodeType!==1)continue;const g=c.tagName,s=c.style,q=Object.assign({},R);
      if(/^(B|STRONG|TH)$/.test(g)||+s.fontWeight>=600||s.fontWeight==='bold')q.b=true;if(/^(I|EM|CITE)$/.test(g)||s.fontStyle==='italic')q.i=true;if(/^(U|INS)$/.test(g)||/underline/.test(s.textDecoration))q.u=1;if(/^(S|DEL|STRIKE)$/.test(g))q.st=1;if(g==='SUP')q.va='superscript';if(g==='SUB')q.va='subscript';if(g==='MARK')q.hl='fff59d';if(g==='CODE'||g==='KBD')q.ff='Courier New';if(col(s.color))q.c=col(s.color);if(col(s.backgroundColor||s.background))q.hl=col(s.backgroundColor||s.background);if(g==='A'&&/^https?:/.test(c.href)){q.uri=c.href;q.c='0563c1';q.u=1;}
      if(g==='BR'){put(d,p,'\n',R,p._P);continue;}if(g==='IMG'){const I=imgs.get(c);if(I){const w=Math.min(480,(+c.getAttribute('width')||I.w||200)*.75),h=w*(I.h/(I.w||1)||.75),k=Math.min(1,640/h),b=el('span',`display:inline-block;position:relative;width:${px(w*k)};height:${px(h*k)}`);b.dataset.o=1;b._ob=1;b._im={im:I,a:1};p.append(b);}continue;}inl(c,p,q);}}
  function blk(n,host,R,P){let p=null;const end=()=>{if(p){if(p.textContent.trim()||p.querySelector('[data-o]'))endPara(d,p,R);else p._o.remove();p=null;}};
    for(const c of n.childNodes){const g=c.tagName;if(c.nodeType===1&&BL.test(g)||c.nodeType===1&&c.querySelector('p,div,table,ul,ol,li,h1,h2,h3,h4')){end();const al={center:'center',right:'right',justify:'justify'}[c.style.textAlign||c.getAttribute('align')]||P.jc;
        if(g==='TABLE'){const rows=[...c.rows],n=Math.max(1,...rows.map(r=>[...r.cells].reduce((a,q)=>a+q.colSpan,0))),w=P.w||483,ln={w:.5,c:'9aa0a6'};if(!rows.length)continue;tableEl(d,host,Array(n).fill(w/n),rows.map((r,i)=>({hd:!i&&r.querySelector('th'),c:[...r.cells].map(q=>({g:q.colSpan,rs:q.rowSpan,pad:[2.5,5,2.5,5],bg:q.tagName==='TH'?'eef0f4':col(q.style.backgroundColor),bd:{t:ln,r:ln,b:ln,l:ln},fill:t=>blk(q,t,Object.assign({},R,{b:q.tagName==='TH'||R.b}),{w:w/n*q.colSpan-10,sa:0,cell:1})}))})));host.append(el('div',`height:${px(8)}`));continue;}
        if(g==='HR'){const b=el('div',`height:${px(.75)};margin:${px(8)} 0`);b._bx={bg:'b0b4ba'};host.append(b);continue;}
        const r=Object.assign({},R),q=Object.assign({},P,{jc:al});if(Hs[g]){r.sz=Hs[g];r.b=true;q.sb=10;q.sa=5;q.ol=+g[1]-1;}if(g==='PRE'){r.pre=1;r.ff='Courier New';r.sz=9.5;}if(g==='BLOCKQUOTE')q.il=(P.il||0)+20;if(g==='UL'||g==='OL')q.li=[...(P.li||[]),{o:g==='OL',n:(+c.getAttribute('start')||1)-1}];
        if(g==='LI'){const L=(P.li||[{}]),l=L[L.length-1];l.n=(l.n||0)+1;q.bu=l.o?l.n+'.':'•';q.il=20*L.length;q.fi=-16;q.sa=2;}else if(c.dataset&&c.dataset.b){q.bu=c.dataset.b;q.il=20*(+c.dataset.l||1);q.fi=-16;q.sa=2;}blk(c,host,r,q);if(q.bu)P.bu=null;continue;}
      if(c.nodeType===3&&!c.nodeValue.trim()&&!p)continue;if(c.nodeType!==3&&c.nodeType!==1)continue;
      if(!p){p=para(d,host,{ln:1.15,sa:P.sa??6,sb:P.sb||0,il:P.il||0,fi:P.bu?P.fi:0,jc:P.jc});p._o._pp={wc:true,kn:P.ol!=null,ol:P.cell?null:P.ol};if(P.bu){put(d,p,P.bu+'\t',Object.assign({},R,{b:false}),p._P);P.bu=null;}}
      const w=D.createElement('div');w.append(c.cloneNode(true));if(c.nodeType===1&&c.tagName==='IMG')imgs.set(w.firstChild,imgs.get(c));else if(c.nodeType===1){const a=[...c.querySelectorAll('img')];[...w.querySelectorAll('img')].forEach((z,i)=>imgs.set(z,imgs.get(a[i])));}inl(w,p,R);}
    end();}
  blk(x.body,e,Object.assign({},BASE),{});return finish(d,[sect(e,595.3,841.9,[56,56,56,56])]);
}
/* RTF */
async function rtf(t,FT,st){
  const d=newDoc(FT,st),e=st.add(`width:${px(451)}`),fonts={},cols=[null];const ct=t.match(/\{\\colortbl;?([^}]*)\}/);if(ct)ct[1].split(';').forEach(c=>{const m=c.match(/\\red(\d+)\\green(\d+)\\blue(\d+)/);if(m)cols.push(xh([+m[1],+m[2],+m[3]]));});
  let S={R:Object.assign({},BASE,{ff:'Times New Roman',sz:12}),P:{}},Q=[],p=null,skip=0,uc=1,um=0,by=[];const cp=(t.match(/\\ansicpg(\d+)/)||[0,'1252'])[1],dec=new TextDecoder(cp==='65001'?'utf-8':'windows-'+(/^125\d$/.test(cp)?cp:'1252'));
  const flushB=()=>{if(by.length){const s=dec.decode(new Uint8Array(by));by=[];out(s,1);}},out=(s,r)=>{if(!r)flushB();if(skip||!s)return;if(!p){p=para(d,e,Object.assign({ln:1},S.P));p._o._pp={wc:true};}put(d,p,s,S.R,p._P);},par=()=>{flushB();if(skip)return;if(!p){p=para(d,e,Object.assign({ln:1},S.P));p._o._pp={wc:true};}endPara(d,p,S.R);p=null;};
  const re=/\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z0-9\s])|([{}])|([^\\{}\r\n]+)|[\r\n]+/gi;let m,fi=null,g0=0;
  while((m=re.exec(t))){const w=m[1],n=m[2]==null?null:+m[2];
    if(m[5]==='{'){flushB();Q.push([Object.assign({},S.R),Object.assign({},S.P),skip,fi]);if(/^\{\\(\*|fonttbl|colortbl|stylesheet|info|pict|header|footer|listtable|listoverridetable|generator|themedata|datastore|fldinst|object|xmlnstbl)/.test(t.substr(m.index,24))){if(/^\{\\fonttbl/.test(t.substr(m.index,10))){let k=0,j=m.index;do{if(t[j]==='{')k++;if(t[j]==='}')k--;j++;}while(k&&j<t.length);const ft=t.slice(m.index,j);for(const f of ft.matchAll(/\\f(\d+)[^;{}]*?(?:\{[^}]*\})?[^;{}]*? ([^;{}\\]+);/g))fonts[f[1]]=f[2].trim();}skip=1;}}
    else if(m[5]==='}'){flushB();const q=Q.pop();if(q){S.R=q[0];S.P=q[1];skip=q[2];}}
    else if(m[3]){if(um){um--;continue;}if(!skip)by.push(parseInt(m[3],16));}
    else if(m[4]){if(m[4]==='~')out('\u00a0');else if(m[4]==='_')out('\u2011');else if(/[\\{}]/.test(m[4]))out(m[4]);}
    else if(m[6]){let s=m[6];if(um){const k=Math.min(um,s.length);s=s.slice(k);um-=k;}out(s);}
    else if(w){if(w!=='u')flushB();const b=n!==0;switch(w){case 'par':case 'sect':par();break;case 'pard':S.P={};break;case 'plain':S.R={ff:S.R.ff,sz:12};break;case 'b':S.R.b=b;break;case 'i':S.R.i=b;break;case 'ul':S.R.u=b?1:0;break;case 'ulnone':S.R.u=0;break;case 'strike':S.R.st=b;break;case 'fs':S.R.sz=(n||24)/2;break;case 'f':if(fonts[n])S.R.ff=fonts[n];break;case 'cf':S.R.c=cols[n]||'000000';break;case 'highlight':case 'cb':case 'chcbpat':S.R.hl=n?cols[n]:null;break;case 'super':S.R.va='superscript';break;case 'sub':S.R.va='subscript';break;case 'nosupersub':S.R.va=null;break;
        case 'qc':S.P.jc='center';break;case 'qr':S.P.jc='right';break;case 'qj':S.P.jc='justify';break;case 'ql':S.P.jc='left';break;case 'li':S.P.il=n/20;break;case 'fi':S.P.fi=n/20;break;case 'ri':S.P.ir=n/20;break;case 'sb':S.P.sb=n/20;break;case 'sa':S.P.sa=n/20;break;
        case 'tab':out('\t');break;case 'line':out('\n');break;case 'cell':out('\t');break;case 'row':par();break;case 'page':par();{const q=para(d,e,{});q._o._pp={pb:true};endPara(d,q,{sz:1});}break;case 'bullet':out('•');break;case 'emdash':out('—');break;case 'endash':out('–');break;case 'lquote':out('‘');break;case 'rquote':out('’');break;case 'ldblquote':out('“');break;case 'rdblquote':out('”');break;case 'uc':uc=n;break;case 'u':flushB();out(String.fromCharCode(n<0?n+65536:n));um=uc;break;}}
  }
  if(p)par();return finish(d,[sect(e,595.3,841.9,[72,72,72,72])]);
}
/* LibreOffice Writer */
const L0=s=>{const m=String(s||'').match(/^(-?[\d.]+)(cm|mm|in|pt|px|pc)?/);return m?+m[1]*({cm:28.3465,mm:2.83465,in:72,pt:1,px:.75,pc:12}[m[2]]||1):0;};
async function odt(buf,FT,st,odp){
  const z=await Zip.open(buf),cx=await z.xml('content.xml'),sx=await z.xml('styles.xml');if(!cx)throw new Error('ce document est abîmé');const d=newDoc(FT,st),A=(n,k)=>{if(!n)return null;for(const a of n.attributes)if(a.localName===k)return a.value;return null;};
  const ST={},DF={},LS={},FF={};for(const r of [sx,cx])if(r){for(const s of all(r,'default-style'))DF[A(s,'family')]=s;for(const s of all(r,'style'))ST[A(s,'family')+'|'+A(s,'name')]=s;for(const s of all(r,'list-style'))LS[A(s,'name')]=s;for(const f of all(r,'font-face')){FF[A(f,'name')]=(A(f,'font-family')||A(f,'name')||'').replace(/['"]/g,'');const g=A(f,'font-family-generic');if(g)CLASS[FF[A(f,'name')].toLowerCase()]=g;}}
  const chain=(fam,n)=>{const o=[];let k=0;while(n&&ST[fam+'|'+n]&&k++<20){o.unshift(ST[fam+'|'+n]);n=A(ST[fam+'|'+n],'parent-style-name');}if(DF[fam])o.unshift(DF[fam]);return o;},HX=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v.slice(1).toLowerCase():null;
  const bd=v=>{if(!v||v==='none')return null;const m=v.match(/([\d.]+(?:pt|cm|in|mm))\s+(\w+)\s+(#\w{6})/);return m?{w:Math.max(.25,L0(m[1])),c:HX(m[3])||'000000',d:m[2]==='double'?'double':m[2]==='dotted'?'dot':m[2]==='dashed'?'dash':null}:null;};
  const RP=(fam,n)=>{const R={};for(const s of chain(fam,n)){const t=kid(s,'text-properties');if(!t)continue;const g=k=>A(t,k);if(g('font-name')||g('font-family'))R.ff=FF[g('font-name')]||(g('font-family')||g('font-name')).replace(/['"]/g,'');const z=g('font-size');if(z)R.sz=/%/.test(z)?(R.sz||12)*parseFloat(z)/100:L0(z);if(g('font-weight'))R.b=/bold|[6-9]00/.test(g('font-weight'));if(g('font-style'))R.i=/italic|oblique/.test(g('font-style'));if(g('color')&&g('use-window-font-color')!=='true')R.c=HX(g('color'));if(g('background-color'))R.hl=HX(g('background-color'));if(g('text-underline-style'))R.u=g('text-underline-style')==='none'?0:1;if(g('text-line-through-style'))R.st=g('text-line-through-style')!=='none';const p=g('text-position');if(p)R.va=/^super|^[1-9]\d*%/.test(p)?'superscript':/^sub|^-/.test(p)?'subscript':null;if(g('text-transform')==='uppercase')R.cap='all';if(g('font-variant')==='small-caps')R.cap='small';if(g('letter-spacing')&&g('letter-spacing')!=='normal')R.ls=L0(g('letter-spacing'));}return R;};
  const PP=(fam,n)=>{const P={};for(const s of chain(fam,n)){const t=kid(s,'paragraph-properties');if(!t)continue;const g=k=>A(t,k),m=g('margin');if(m)P.il=P.ir=P.sb=P.sa=L0(m);for(const [k,q] of [['margin-left','il'],['margin-right','ir'],['margin-top','sb'],['margin-bottom','sa'],['text-indent','fi']])if(g(k)!=null&&!/%/.test(g(k)))P[q]=L0(g(k));const a=g('text-align');if(a)P.jc={center:'center',end:'right',right:'right',justify:'justify'}[a]||'left';const l=g('line-height');if(l){if(/%/.test(l)){P.ln=parseFloat(l)/100;P.lr='auto';}else if(l!=='normal'){P.ln=L0(l);P.lr='exact';}}if(g('line-height-at-least')){P.ln=L0(g('line-height-at-least'));P.lr='atLeast';}if(g('break-before')==='page')P.pb=true;if(g('break-after')==='page')P.pa=true;if(g('keep-with-next')==='always')P.kn=true;if(g('background-color'))P.bg=HX(g('background-color'));
      const B={};for(const [k,q] of [['top','t'],['left','l'],['bottom','b'],['right','r']]){const v=bd(g('border-'+k)||g('border'));if(v)B[q]=v;}if(Object.keys(B).length)P.bd=B;const ts=kid(t,'tab-stops');if(ts)P.tabs=kids(ts,'tab-stop').map(x=>({p:L0(A(x,'position'))+(P.il||0),k:A(x,'type')==='char'?'right':A(x,'type')||'left',ld:A(x,'leader-text')==='.'||A(x,'leader-style')==='dotted'?'dot':null}));}return P;};
  const IM=new Map();for(const k of z.low.values())if(/^(Pictures|media|ObjectReplacements)\//.test(k)&&!/\/$/.test(k)){const b=await z.bin(k);if(b&&b.length)IM.set(k,new Img(b,k));}
  const CNT={};
  function inl(n,e,R,P,o){for(const c of n.childNodes){if(c.nodeType===3){put(d,e,c.nodeValue.replace(/[ \t\n\r]+/g,' '),R,P);continue;}if(c.nodeType!==1)continue;const k=c.localName;
      if(k==='span')inl(c,e,mg(R,RP('text',A(c,'style-name'))),P,o);else if(k==='s')put(d,e,' '.repeat(+A(c,'c')||1),R,P);else if(k==='tab')tab(d,e,R,P);else if(k==='line-break')put(d,e,'\n',R,P);else if(k==='a')inl(c,e,mg(R,{uri:/^https?:/.test(A(c,'href')||'')?A(c,'href'):null}),P,o);
      else if(k==='page-number'){const s=runEl(FT,'0',mkR(d,R,P));for(const q of '0123456789')s._r.f.chars.add(q.charCodeAt(0));s._fld='PAGE';e.append(s);}else if(k==='page-count'){const s=runEl(FT,'0',mkR(d,R,P));for(const q of '0123456789')s._r.f.chars.add(q.charCodeAt(0));s._fld='NUMPAGES';e.append(s);}
      else if(k==='note'){const b=kid(c,'note-citation');put(d,e,b?b.textContent:'',mg(R,{va:'superscript'}),P);(o.nt||(o.nt=[])).push(c);}else if(k==='frame'||/^(custom-shape|rect|ellipse|g)$/.test(k))frame(c,e,o);else if(/^(annotation|annotation-end|bookmark|soft-page-break|sequence-decls|tracked-changes)/.test(k))continue;else inl(c,e,R,P,o);}}
  const inside=(c,b,w,h,o)=>{for(const q of c.children){const k=q.localName;if(k==='image'){const h0=(A(q,'href')||'').replace(/^\.\//,''),I=IM.get(h0);if(I&&!b._im)b._im={im:I,a:1};}else if(k==='text-box'){const t=el('div',`position:absolute;left:${px(odp?7:0)};top:${px(odp?3.5:0)};width:${px(Math.max(1,w-(odp?14:0)))}`);b.append(t);blk(q,t,{w,cell:1,fam:o.fam,base:o.base});}else if(k==='table'){const t=el('div',`position:absolute;left:0;top:0;width:${px(w)}`);b.append(t);blk({children:[q]},t,{w,cell:1});}}};
  function frame(c,e,o){let w=L0(A(c,'width')||A(c,'min-width')),h=L0(A(c,'height'))||L0(A(kid(c,'text-box'),'min-height'));if(!w)return;const s=chain('graphic',A(c,'style-name')).map(x=>kid(x,'graphic-properties')).filter(Boolean),g=k=>{for(let i=s.length;i--;){const v=A(s[i],k);if(v!=null)return v;}return null;},an=A(c,'anchor-type')||'paragraph';const k=Math.min(1,o.w/w);
    if(an==='as-char'||!e._o){const b=el('span',`display:inline-block;position:relative;width:${px(w*k)};height:${px(h*k)};vertical-align:baseline`);b.dataset.o=1;b._ob=1;inside(c,b,w*k,h*k,o);e.append(b);return;}
    const b=st.add(`width:${px(w)};height:${px(h)}`);inside(c,b,w,h,o);const wr=g('wrap')||'none',hp=g('horizontal-pos')||'from-left',m=el('span');const Al={hr:/page$/.test(g('horizontal-rel')||'')?'page':'column',ha:/^(center|right|left)$/.test(hp)?hp:null,hx:L0(A(c,'x')),vr:/page/.test(g('vertical-rel')||'')?'page':'paragraph',va:null,vy:L0(A(c,'y')),wk:'wrapNone',back:g('run-through')==='background'&&wr==='run-through',d:[0,0,0,0],z:+A(c,'z-index')||0};m._mk={k:'float',b,w,h,A:Al};
    if(wr!=='run-through'){const x=Al.ha==='center'?(o.w-w)/2:Al.ha==='right'?o.w-w:Al.hx,one=wr==='none'||w>o.w*.8,y=Math.max(0,Al.vr==='paragraph'?Al.vy:0),f=el('div',one?`height:${px(y+h+4)}`:x+w/2<o.w/2?`float:left;width:${px(x+w+7)};height:${px(y+h+4)}`:`float:right;width:${px(o.w-x+7)};height:${px(y+h+4)}`);f._keep=1;m._mk.rel=f;m._mk.dy=y;Al.vr='paragraph';e._o.insertBefore(f,e._o.firstChild);}e.append(m);}
  function P1(c,host,o,L){const h=c.localName==='h',sn=A(c,'style-name'),P=mg({ln:1},PP('paragraph',sn)),R=mg({ff:'Times New Roman',sz:12},RP('paragraph',sn),o.base);if(L){const lv=L.ls&&[...L.ls.children].find(x=>+A(x,'level')===L.l+1),lp=kid(lv,'list-level-properties'),al=kid(lp,'list-level-label-alignment');const il=al?L0(A(al,'margin-left')):L0(A(lp,'space-before'))+L0(A(lp,'min-label-width'));if(!P.il||!al)P.il=(al?0:P.il||0)+(il||18*(L.l+1));P.fi=al?L0(A(al,'text-indent')):-L0(A(lp,'min-label-width'))||-18;L.lv=lv;}
    const e=para(d,host,P);e._o._pp={kn:P.kn||h,wc:true,pb:P.pb&&!o.cell};if(h&&!o.cell)e._o._pp.ol=(+A(c,'outline-level')||1)-1;
    if(L&&L.first){L.first=false;const lv=L.lv,bu=lv&&lv.localName==='list-level-style-bullet';let t;if(!lv||bu)[t]=V.symbol(A(lv,'bullet-char')||'•',FF[A(kid(lv,'text-properties'),'font-name')]);else{const f=A(lv,'num-format')||'1',n=L.n,v=f==='a'?V.let1(n):f==='A'?V.let1(n).toUpperCase():f==='i'?V.rom(n):f==='I'?V.rom(n).toUpperCase():f?String(n):'';t=(A(lv,'num-prefix')||'')+v+(A(lv,'num-suffix')??'.');}put(d,e,t+'\t',mg(R,{u:0,hl:null}),P);}
    inl(c,e,R,P,o);endPara(d,e,R);}
  function blk(n,host,o,L){for(const c of n.children){const k=c.localName;try{
      if(k==='p'||k==='h')P1(c,host,o,L);
      else if(k==='list'){const nm=A(c,'style-name'),ls=nm&&LS[nm]||(L&&L.ls)||null,l=L?L.l+1:0,key=(A(c,'id')||nm||'x')+'|'+l;let n=A(c,'continue-numbering')==='true'||A(c,'continue-list')?CNT[(nm||'')+'|'+l]||0:0;for(const it of c.children){if(!/^list-(item|header)$/.test(it.localName))continue;const sv=A(it,'start-value');n=sv?+sv:n+1;blk(it,host,o,{ls,l,n,first:it.localName==='list-item'});}CNT[(nm||'')+'|'+l]=n;}
      else if(k==='table')tbl(c,host,o);else if(/^(section|index-body|table-of-content|alphabetical-index|illustration-index|bibliography|list-item)$/.test(k))blk(c,host,o,L);else if(k==='frame'||/^(custom-shape|rect)$/.test(k)){const e=para(d,host,{ln:1});e._o._pp={};frame(c,e,o);endPara(d,e,{sz:1});}}catch(x){console.warn('[convertir]',x);}}}
  function tbl(t,host,o){const cols=[];(function f(n){for(const c of n.children){if(c.localName==='table-column'){const p=chain('table-column',A(c,'style-name')).map(s=>kid(s,'table-column-properties')).filter(Boolean).pop(),w=L0(A(p,'column-width'));for(let i=0;i<Math.min(60,+A(c,'number-columns-repeated')||1);i++)cols.push(w);}else if(/^table-(columns|header-columns|column-group)$/.test(c.localName))f(c);}})(t);
    const rows=[];(function f(n,h){for(const c of n.children){if(c.localName==='table-row')rows.push([c,h]);else if(/^table-(header-rows|rows|row-group)$/.test(c.localName))f(c,/header/.test(c.localName));}})(t,false);const s=cols.reduce((a,b)=>a+b,0);const C=s?(s>o.w*1.1?cols.map(c=>c*o.w/s):cols):cols.map(()=>o.w/cols.length);
    tableEl(d,host,C,rows.map(([r,h])=>{let j=0;const p=chain('table-row',A(r,'style-name')).map(s=>kid(s,'table-row-properties')).filter(Boolean).pop();return {h:L0(A(p,'row-height')||A(p,'min-row-height')),hd:h,c:[...r.children].flatMap(c=>{if(c.localName!=='table-cell'){j++;return [];}const g=+A(c,'number-columns-spanned')||1,q=chain('table-cell',A(c,'style-name')).map(s=>kid(s,'table-cell-properties')).filter(Boolean),v=k=>{for(let i=q.length;i--;){const x=A(q[i],k);if(x!=null)return x;}return null;},pd=k=>L0(v('padding-'+k)||v('padding')||'0.1cm'),w=C.slice(j,j+g).reduce((a,b)=>a+b,0);j++;return [{g,rs:+A(c,'number-rows-spanned')||1,pad:[pd('top'),pd('right'),pd('bottom'),pd('left')],va:v('vertical-align'),bg:HX(v('background-color')),bd:{t:bd(v('border-top')||v('border')),r:bd(v('border-right')||v('border')),b:bd(v('border-bottom')||v('border')),l:bd(v('border-left')||v('border'))},fill:x=>blk(c,x,{w:w-pd('left')-pd('right'),cell:1})}];})};}));}
  const PL=n=>{const m=all(sx,'master-page').find(x=>A(x,'name')===n)||all(sx,'master-page')[0],l=all(sx,'page-layout').find(x=>A(x,'name')===A(m,'page-layout-name')),p=kid(l,'page-layout-properties'),g=(k,q)=>{const v=A(p,k);return v?L0(v):q;},a=g('margin',56.7);return {m,l,w:g('page-width',595.3),h:g('page-height',841.9),M:[g('margin-top',a),g('margin-right',a),g('margin-bottom',a),g('margin-left',a)]};};
  if(odp){const P=await Pdf.make(FT),pg=all(cx,'page'),E=[];for(const p of pg){const L=PL(A(p,'master-page-name')),e=st.add(`width:${px(L.w)};height:${px(L.h)}`);for(const c of [...(L.m?L.m.children:[]),...p.children]){if(!/^(frame|custom-shape|rect|ellipse|line)$/.test(c.localName)||(c.parentElement===L.m&&A(c,'class')))continue;const w=L0(A(c,'width')),h=L0(A(c,'height'));if(!w)continue;const b=el('div',`position:absolute;left:${px(L0(A(c,'x')))};top:${px(L0(A(c,'y')))};width:${px(w)};height:${px(h)}`);const pr=A(c,'class'),sn=A(c,pr?'style-name':'style-name'),fam=ST['presentation|'+sn]?'presentation':'graphic',gp=chain(fam,sn).map(x=>kid(x,'graphic-properties')).filter(Boolean),g=k=>{for(let i=gp.length;i--;){const v=A(gp[i],k);if(v!=null)return v;}return null;};if(g('fill')==='solid'&&HX(g('fill-color')))b._bx={bg:HX(g('fill-color'))};inside(c.localName==='frame'?c:{children:[]},b,w,h,{w,base:RP(fam,sn)});if(c.localName!=='frame'){const t=el('div',`position:absolute;left:${px(7)};top:${px(3.5)};width:${px(Math.max(1,w-14))}`);b.append(t);blk(c,t,{w:w-14,cell:1,base:RP(fam,sn)});}e.append(b);}E.push([e,L]);}
    await FT.load();styleRuns(FT);V.tabs(d.tabs.filter(t=>t.e.isConnected));for(const [e,L] of E)P.page(L.w,L.h,[{it:grab(e,FT).it}]);return P;}
  const body=all(cx,'text').find(n=>n.parentElement.localName==='body'),f1=body&&[...body.children].find(c=>/^(p|h|list|table)$/.test(c.localName)),mp=f1&&chain('paragraph',A(f1,'style-name')).map(s=>A(s,'master-page-name')).filter(Boolean).pop(),L=PL(mp),w=L.w-L.M[1]-L.M[3],e=st.add(`width:${px(w)}`),o={w};blk(body,e,o);
  if(o.nt&&o.nt.length){const s=el('div',`height:${px(10)}`);e.append(s);o.nt.forEach(n=>{const b=kid(n,'note-body');if(b){put(d,para(d,e,{ln:1}),'',BASE,{});e.lastChild.remove();blk(b,e,{w,base:null});}});}
  const H={},hf=async(k,n)=>{const x=kid(L.m,n);if(x&&x.children.length){const h=st.add(`width:${px(w)}`);blk(x,h,{w,cell:1});H[k]={e:h};}};await hf('hdefault','header');await hf('fdefault','footer');
  const s=sect(e,L.w,L.h,[...L.M,L.M[0],L.M[2]],H);s.hd=L.M[0];s.fd=L.M[2];if(H.hdefault)s.mt=L.M[0]+0;await FT.load();styleRuns(FT);V.tabs(d.tabs.filter(t=>t.e.isConnected));if(H.hdefault)s.mt=L.M[0]+H.hdefault.e.getBoundingClientRect().height/K+8;if(H.fdefault)s.mb=L.M[2]+H.fdefault.e.getBoundingClientRect().height/K+8;return layout(d,[s],{},{});
}
/* Excel : une feuille à la fois, en paysage si elle est large */
async function xlsx(buf,FT,st){
  const z=await Zip.open(buf),wb=await z.xml('xl/workbook.xml');if(!wb)throw new Error('ce tableau est abîmé');const R=await z.rels('xl/workbook.xml'),ss=await z.xml('xl/sharedStrings.xml'),sx=await z.xml('xl/styles.xml'),tp=Object.values(R).find(r=>r.ty==='theme'),T=await theme(z,tp&&tp.t);T.map={};const d=newDoc(FT,st);
  const IDX=['000000','ffffff','ff0000','00ff00','0000ff','ffff00','ff00ff','00ffff','000000','ffffff','ff0000','00ff00','0000ff','ffff00','ff00ff','00ffff','800000','008000','000080','808000','800080','008080','c0c0c0','808080','9999ff','993366','ffffcc','ccffff','660066','ff8080','0066cc','ccccff','000080','ff00ff','ffff00','00ffff','800080','800000','008080','0000ff','00ccff','ccffff','ccffcc','ffff99','99ccff','ff99cc','cc99ff','ffcc99','3366ff','33cccc','99cc00','ffcc00','ff9900','ff6600','666699','969696','003366','339966','003300','333300','993300','993366','333399','333333'],TH=['lt1','dk1','lt2','dk2','accent1','accent2','accent3','accent4','accent5','accent6'];
  const C=n=>{if(!n)return null;const r=at(n,'rgb'),t=at(n,'theme'),i=at(n,'indexed');let c=r?r.slice(-6):t!=null?T.clr[TH[+t]]:i!=null&&+i<64?IDX[+i]:null;if(!c)return null;const q=num(n,'tint',0);if(q){const h=V.hsl(c);h[2]=q<0?h[2]*(1+q):h[2]*(1-q)+q;c=V.rgb(h);}return c.toLowerCase();};
  const fR=f=>({ff:at(kid(f,'name')||kid(f,'rFont'),'val')||'Calibri',sz:num(kid(f,'sz'),'val',11),b:!!kid(f,'b')&&on(kid(f,'b')),i:!!kid(f,'i')&&on(kid(f,'i')),u:kid(f,'u')?1:0,st:!!kid(f,'strike'),c:C(kid(f,'color'))||'000000'}),FO=kids(kid(sx,'fonts'),'font').map(fR),FI=kids(kid(sx,'fills'),'fill').map(f=>{const p=kid(f,'patternFill');return p&&at(p,'patternType')&&at(p,'patternType')!=='none'?C(kid(p,'fgColor')):null;}),BW={thin:.5,hair:.25,medium:1.25,thick:2,double:1.5,dotted:.5,dashed:.5},BO=kids(kid(sx,'borders'),'border').map(b=>{const o={};for(const [k,q] of [['left','l'],['right','r'],['top','t'],['bottom','b']]){const x=kid(b,k),s=at(x,'style');if(s)o[q]={w:BW[s]||.5,c:C(kid(x,'color'))||'000000',d:s==='double'?'double':s==='dotted'?'dot':/dash/i.test(s)?'dash':null};}return o;}),XF=kids(kid(sx,'cellXfs'),'xf'),NF={};for(const n of kids(kid(sx,'numFmts'),'numFmt'))NF[at(n,'numFmtId')]=at(n,'formatCode');
  const SS=ss?kids(ss,'si').map(s=>{const r=kids(s,'r');return r.length?r.map(x=>({t:(kid(x,'t')||{}).textContent||'',R:kid(x,'rPr')?fR(kid(x,'rPr')):null})):[{t:(kid(s,'t')||{}).textContent||''}];}):[],d1904=/^(1|true)$/.test(at(kid(wb,'workbookPr'),'date1904')||'');
  const fnum=(v,id)=>{v=+v;const f=(NF[id]||({9:'0%',10:'0.00%',2:'0.00',3:'#,##0',4:'#,##0.00',1:'0',11:'0.00E+00'})[id]||'').split(';')[v<0&&(NF[id]||'').split(';')[1]?1:0]||'',c=f.replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'');if((id>=14&&id<=22)||(id>=45&&id<=47)||/[dmyhs]/i.test(c)&&!/[0#]/.test(c)){const t=new Date(Math.round((v-(d1904?0:25569)+(d1904?24107-25569+1462-24107+25569-0:0))*864e5)),p=n=>String(n).padStart(2,'0'),dt=v>=1||/[dy]/i.test(c)?`${p(t.getUTCDate())}/${p(t.getUTCMonth()+1)}/${t.getUTCFullYear()}`:'',hm=/h/i.test(c)||id===18||id===20||id===22||v<1?`${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`:'';return [dt,hm].filter(Boolean).join(' ');}
    if(!f||/General|@/.test(f)){return String(Math.abs(v)<1e15&&v%1?+v.toPrecision(11):v).replace('.',',');}const pc=/%/.test(c),m=(c.match(/\.([0#?]+)/)||['',''])[1].length;let s=(pc?v*100:v).toFixed(m);if(f.split(';').length>1&&v<0&&(NF[id]||'').split(';')[1])s=s.replace('-','');let [a,b]=s.split('.');if(/,/.test(c))a=a.replace(/\B(?=(\d{3})+$)/g,'\u202f');const pre=(f.match(/^(?:"([^"]*)"|\[\$([^\]-]*)[^\]]*\]|([€$£-]))/)||[]),post=(f.match(/[0#?](?:\s|\\.)*(?:"([^"]*)"|\[\$([^\]-]*)[^\]]*\]|([€$£]))/)||[]);return (pre[1]||pre[2]||(pre[3]||'').replace('-','')||'')+a+(b?','+b:'')+(pc?' %':'')+(post[1]||post[2]||post[3]?' '+(post[1]||post[2]||post[3]).trim():'');};
  const cn=r=>{const m=r.match(/^([A-Z]+)(\d+)$/i);let c=0;for(const q of m[1].toUpperCase())c=c*26+q.charCodeAt(0)-64;return [c-1,+m[2]-1];},S=[];
  for(const sh of kids(kid(wb,'sheets'),'sheet')){if(/hidden/i.test(at(sh,'state')||''))continue;const p=R[rid(sh)],x=p&&await z.xml(p.t);if(!x||!kid(x,'sheetData'))continue;
    const cells=new Map(),hs={};let mr=-1,mc=-1;for(const r of kids(kid(x,'sheetData'),'row')){const i=num(r,'r',mr+2)-1;if(/^(1|true)$/.test(at(r,'hidden')||''))continue;if(at(r,'ht'))hs[i]=num(r,'ht',15);let j=-1;for(const c of kids(r,'c')){const a=at(c,'r');j=a?cn(a)[0]:j+1;const s=XF[num(c,'s',0)],t=at(c,'t'),v=kid(c,'v');let V1=null;if(t==='s')V1=SS[+(v||{}).textContent]||null;else if(t==='inlineStr')V1=[{t:all(c,'t').map(q=>q.textContent).join('')}];else if(v)V1=[{t:t==='str'||t==='e'?v.textContent:t==='b'?(v.textContent==='1'?'VRAI':'FAUX'):fnum(v.textContent,+at(s,'numFmtId')||0),n:t!=='str'&&t!=='e'&&t!=='b'}];
        const f=FI[num(s,'fillId',0)],b=BO[num(s,'borderId',0)]||{};if(V1&&V1.some(q=>q.t)||f||Object.keys(b).length){cells.set(i+','+j,{v:V1,s,f,b});if(V1&&V1.some(q=>q.t)||j<60){mr=Math.max(mr,i);mc=Math.max(mc,j);}}else mr=Math.max(mr,Math.min(i,mr));}}
    if(mr<0||mc<0)continue;mc=Math.min(mc,199);const cw=Array(mc+1).fill(num(kid(x,'sheetFormatPr'),'defaultColWidth',8.43)*5.3+3.75);for(const c of kids(kid(x,'cols'),'col'))for(let j=num(c,'min',1)-1;j<Math.min(mc+1,num(c,'max',1));j++)cw[j]=/^(1|true)$/.test(at(c,'hidden')||'')?0:num(c,'width',8.43)*5.3;
    const MG={},SK=new Set();for(const m of kids(kid(x,'mergeCells'),'mergeCell')){const [a,b]=(at(m,'ref')||'').split(':').map(cn);if(!b)continue;MG[a[1]+','+a[0]]=[Math.min(mc,b[0])-a[0]+1,Math.min(mr,b[1])-a[1]+1];for(let i=a[1];i<=b[1];i++)for(let j=a[0];j<=b[0];j++)if(i!==a[1]||j!==a[0])SK.add(i+','+j);}
    const tot=cw.reduce((a,b)=>a+b,0),ps=kid(x,'pageSetup'),land=at(ps,'orientation')==='landscape'||tot>540,W0=land?841.9:595.3,H0=land?595.3:841.9,av=W0-72,k=Math.max(.42,Math.min(1,av/tot)),grid=!/^(0|false)$/.test(at(all(x,'sheetView')[0],'showGridLines')||'1'),e=st.add(`width:${px(av)}`),gl=grid?{w:.35,c:'d5d8dd'}:null;
    const cols=cw.map(w=>w*k),rows=[];for(let i=0;i<=mr;i++){const c=[];for(let j=0;j<=mc;j++){const key=i+','+j;if(SK.has(key))continue;const q=cells.get(key),m=MG[key]||[1,1],al=q&&kid(q.s,'alignment');let sp=1;const h0=at(al,'horizontal')||(q&&q.v&&q.v[0]&&q.v[0].n?'right':'left'),wr=/^(1|true)$/.test(at(al,'wrapText')||'');
          c.push({g:m[0],rs:m[1],pad:[.8*k,2*k,.8*k,2*k],va:{center:'middle',top:'top'}[at(al,'vertical')]||'bottom',bg:q&&q.f||null,bd:q?{t:q.b.t||gl,r:q.b.r||gl,b:q.b.b||gl,l:q.b.l||gl}:{t:gl,r:gl,b:gl,l:gl},fill:t=>{if(!q||!q.v)return;const R0=FO[num(q.s,'fontId',0)]||BASE;let free=true;for(let u=j+m[0];u<Math.min(mc+1,j+m[0]+1);u++){const y=cells.get(i+','+u);if(y&&y.v&&y.v.some(z=>z.t))free=false;}const p=para(d,t,{ln:1,jc:{center:'center',right:'right',centerContinuous:'center',justify:'justify'}[h0]||'left',il:num(al,'indent',0)*6*k});if(!wr&&h0==='left'&&free)p.style.whiteSpace='pre';q.v.forEach(r=>{const R=mg(R0,r.R);put(d,p,r.t,mg(R,{sz:(R.sz||11)*k}),p._P);});endPara(d,p,BASE);p._o._pp={};}});}
      rows.push({h:(hs[i]||15)*k,cs:true,hd:i===0&&!!kid(all(x,'sheetView')[0],'pane'),c});}
    const ti=para(d,e,{ln:1,sa:6});put(d,ti,at(sh,'name')||'',{ff:'Calibri',sz:10,b:true,c:'5f6368'},ti._P);endPara(d,ti,BASE);ti._o._pp={kn:true,ol:0};tableEl(d,e,cols,rows,{});S.push(sect(e,W0,H0,[36,36,36,36]));}
  if(!S.length)throw new Error('ce tableau est vide');return finish(d,S);
}
async function csv(t,FT,st){const s=(t.split('\n')[0].match(/;/g)||[]).length>=(t.split('\n')[0].match(/,/g)||[]).length?';':/\t/.test(t.split('\n')[0])?'\t':',',R=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=h;}else if(h==='"')q=true;else if(h===s){r.push(c);c='';}else if(h==='\n'){r.push(c);R.push(r);r=[];c='';}else if(h!=='\r')c+=h;}if(c||r.length){r.push(c);R.push(r);}const E=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;');return html('<table>'+R.map((r,i)=>'<tr>'+r.map(c=>i?`<td>${E(c)}</td>`:`<th>${E(c)}</th>`).join('')+'</tr>').join('')+'</table>',FT,st);}

/* ═════════ 5. Un fichier → un PDF ═════════ */
V.convert=async function(file,prog){
  const buf=await file.arrayBuffer(),u=new Uint8Array(buf),x=(file.name.match(/\.([a-z0-9]+)$/i)||[0,''])[1].toLowerCase(),zip=u[0]===0x50&&u[1]===0x4b,FT=new Fonts(),st=stage(),step=p=>{if(prog)prog(Math.min(1,p));};
  try{
    if(u[0]===0xd0&&u[1]===0xcf)throw new Error(/ppt|pps/.test(x)?'c’est un ancien PowerPoint (.ppt). Ouvre-le et enregistre-le en .pptx':/xls/.test(x)?'c’est un ancien Excel (.xls). Ouvre-le et enregistre-le en .xlsx':'c’est un ancien Word (.doc), ou il a un mot de passe. Ouvre-le et enregistre-le en .docx');
    let P;const txt=()=>{const b=u[0]===0xff&&u[1]===0xfe?new TextDecoder('utf-16le').decode(u):u[0]===0xfe&&u[1]===0xff?new TextDecoder('utf-16be').decode(u):null;if(b)return b.replace(/^\ufeff/,'');try{return new TextDecoder('utf-8',{fatal:true}).decode(u).replace(/^\ufeff/,'');}catch(e){return new TextDecoder('windows-1252').decode(u);}};
    if(zip){const z=await Zip.open(buf),h=k=>z.low.has(k);
      if(h('word/document.xml')||[...z.low.keys()].some(k=>/^word\/document\d*\.xml$/.test(k)))P=await docx(buf,FT,st,step);
      else if(h('ppt/presentation.xml'))P=await V.pptx(buf,FT,st,step);else if(h('xl/workbook.xml'))P=await xlsx(buf,FT,st);
      else if(h('content.xml')){const mt=z.f('mimetype')?await z.f('mimetype').async('string'):'';if(/spreadsheet/.test(mt))throw new Error('les tableaux LibreOffice (.ods) ne sont pas encore pris en charge. Enregistre-le en .xlsx');P=await odt(buf,FT,st,/presentation/.test(mt)||x==='odp');}
      else if(/pages|key|numbers/.test(x))throw new Error('ce fichier vient de '+({pages:'Pages',key:'Keynote',numbers:'Numbers'})[x]+'. Dans cette appli, fais Fichier puis Exporter vers PDF');else throw new Error('ce type de fichier n’est pas pris en charge');}
    else{if(/^(doc[xm]|dotx|p[pt][ts][xm]|potx|xls[xm]|od[tp]|pages|key|numbers)$/.test(x))throw new Error('ce fichier est abîmé ou incomplet');if(!u.length)throw new Error('ce fichier est vide');const t=txt();if(/^\s*\{\\rtf/.test(t))P=await rtf(t,FT,st);else if(/^\s*(<!doctype html|<html|<\?xml[^>]*>\s*<!?(doctype )?html)/i.test(t)||/^html?$/.test(x))P=await html(t,FT,st);else if(x==='csv')P=await csv(t,FT,st);else if(x==='md'||x==='markdown')P=await markdown(t,FT,st);else P=await text(t,FT,st);}
    const nm=file.name.replace(/\.[a-z0-9]+$/i,''),b=await P.save({title:nm,out:P.toc},p=>step(.8+p*.2)),out=new File([b],nm+'.pdf',{type:'application/pdf'});
    out._kc={pages:P.L.length,txt:P.txt,want:FT.n||0,bad:P.bad||0,miss:FT.missing()};return out;
  }finally{st.end();}
};
})();
