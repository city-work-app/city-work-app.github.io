/* ═══════════════════════════════════════════════════════════════════════════
   kc-police-pdf.js — v235 (1er janv. 2027) : la VRAIE police d'un PDF, pour lire et pour écrire. window.kcPolice
   1. Lettres abîmées : Word enregistre « ti » en un seul dessin, et le PDF le note souvent « = », « A », « E »… (« ciá=co », « arAculación »).
      Chaque dessin large comme t + i est comparé à l'image de « ti » faite avec la même police : même image → c'est « ti » (pareil pour tt, fi, ff…).
   2. Écriture : pdf.js range les lettres sous des codes cachés → impossible d'écrire avec. La police est refaite avec ses vraies lettres :
      - sous son nom interne « g_d2_f1 » (mesures exactes des mots) ; - sous « kcp Calibri » (écrire : o.fam), la même au prochain chargement.
   open(o)        options de pdfjsLib.getDocument (garde les polices) ;   page(pg) → les polices de cette page sont prêtes
   fix(pg, tc)    répare tc.items sur place (exact = la page est affichée : dessin par dessin) ;   fam(fn) → « kcp Calibri » ou ''
   old(fn, mot)   les façons abîmées d'écrire ce mot (textes déjà modifiés avant la v235)
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const INFO=new Map(),DONE=new WeakMap(),FAMS=new Map(),PUA=c=>c>=0xe000&&c<=0xf8ff||c>=0xf0000;
const LIGS=['ti','tí','tt','fi','fí','fl','ff','ft','tf','ffi','ffl','tti'];
const open=o=>Object.assign({fontExtraProperties:true},o);

/* ── lire une police (format TrueType / OpenType) ── */
function tables(u8){const d=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=d.getUint16(4),T=new Map();for(let i=0;i<n;i++){const p=12+i*16,t=String.fromCharCode(u8[p],u8[p+1],u8[p+2],u8[p+3]),o=d.getUint32(p+8),l=d.getUint32(p+12);T.set(t,u8.subarray(o,o+l));}return {sig:d.getUint32(0),T};}
const dv=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
function readCmap(b){
  const M=new Map();if(!b)return M;const d=dv(b),n=d.getUint16(2);
  for(let i=0;i<n;i++){const o=d.getUint32(4+i*8+4),f=d.getUint16(o);
    if(f===4){const sc=d.getUint16(o+6)/2,e=o+14,s=e+sc*2+2,dl=s+sc*2,ro=dl+sc*2;for(let k=0;k<sc;k++){const a=d.getUint16(s+k*2),z=d.getUint16(e+k*2),q=d.getUint16(ro+k*2),D=d.getUint16(dl+k*2);if(a===0xffff)continue;
      for(let c=a;c<=z&&c<0xffff;c++){let g;if(!q)g=(c+D)&0xffff;else{const p=ro+k*2+q+(c-a)*2;if(p+1>=b.byteLength)break;g=d.getUint16(p);if(g)g=(g+D)&0xffff;}if(g&&!M.has(c))M.set(c,g);}}}
    else if(f===12){const g=d.getUint32(o+12);for(let k=0;k<g;k++){const p=o+16+k*12,a=d.getUint32(p),z=d.getUint32(p+4),s=d.getUint32(p+8);for(let c=a;c<=z&&c-a<70000;c++)if(!M.has(c))M.set(c,s+c-a);}}
    else if(f===6){const a=d.getUint16(o+6),c=d.getUint16(o+8);for(let k=0;k<c;k++){const g=d.getUint16(o+10+k*2);if(g&&!M.has(a+k))M.set(a+k,g);}}
    else if(f===0){for(let k=0;k<256;k++){const g=b[o+6+k];if(g&&!M.has(k))M.set(k,g);}}}
  return M;
}
function advances(T){const h=T.get('hhea'),m=T.get('hmtx'),e=T.get('head');if(!h||!m||!e)return null;const n=dv(h).getUint16(34),d=dv(m),u=dv(e).getUint16(18)||1000;return g=>{const k=Math.min(g,n-1)*4;return k+1<m.byteLength?d.getUint16(k)/u:0;};}

/* ── refaire la police avec ses vraies lettres (et la ligature « ti » dessinée comme dans le document) ── */
const W=()=>{const a=[];return {a,u16(...v){v.forEach(x=>a.push(x>>8&255,x&255));return this;},u32(...v){v.forEach(x=>a.push(x>>>24&255,x>>>16&255,x>>>8&255,x&255));return this;}};};
function cmapTable(M){
  const C=[...M.keys()].filter(c=>c<0xffff).sort((a,b)=>a-b),n=C.length+1,lg=Math.floor(Math.log2(n)),sr=2*Math.pow(2,lg),w=W();
  w.u16(0,1,3,1).u32(12).u16(4,16+n*8,0,n*2,sr,lg,n*2-sr,...C,0xffff,0,...C,0xffff,...C.map(c=>(M.get(c)-c)&0xffff),1,...new Array(n).fill(0));return new Uint8Array(w.a);
}
function gsubTable(L){   /* L = [[gid,gid…],gid de la ligature] */
  const by=new Map();L.forEach(([p,g])=>{if(!by.has(p[0]))by.set(p[0],[]);by.get(p[0]).push([p,g]);});const F=[...by.keys()].sort((a,b)=>a-b),sets=F.map(f=>{const A=by.get(f).sort((a,b)=>b[0].length-a[0].length),s=W();let o=2+A.length*2;const B=A.map(([p,g])=>{const x=W().u16(g,p.length,...p.slice(1)).a,at=o;o+=x.length;return [at,x];});s.u16(A.length,...B.map(b=>b[0]));B.forEach(b=>s.a.push(...b[1]));return s.a;});
  const sub=W(),cov=6+F.length*2;let o=cov+4+F.length*2;const off=sets.map(s=>{const x=o;o+=s.length;return x;});sub.u16(1,cov,F.length,...off,1,F.length,...F);sets.forEach(s=>sub.a.push(...s));
  const w=W().u32(0x00010000).u16(10,30,44);   /* écritures, fonctions, recherches */
  w.u16(1).a.push(68,70,76,84);w.u16(8,4,0,0,0xffff,1,0);   /* DFLT */
  w.u16(1).a.push(108,105,103,97);w.u16(8,0,1,0);            /* liga */
  w.u16(1,4,4,0,1,8);w.a.push(...sub.a);return new Uint8Array(w.a);
}
function build(sig,T){
  const K=[...T.keys()].sort(),n=K.length,lg=Math.floor(Math.log2(n)),sr=16*Math.pow(2,lg);let o=12+n*16;const P=K.map(k=>{const b=T.get(k),at=o;o+=(b.byteLength+3)&~3;return [k,b,at];}),out=new Uint8Array(o),d=new DataView(out.buffer);
  d.setUint32(0,sig);d.setUint16(4,n);d.setUint16(6,sr);d.setUint16(8,lg);d.setUint16(10,n*16-sr);
  P.forEach(([k,b,at],i)=>{const p=12+i*16;for(let c=0;c<4;c++)out[p+c]=k.charCodeAt(c);out.set(b,at);let s=0;for(let q=at;q<at+((b.byteLength+3)&~3);q+=4)s=(s+d.getUint32(q))>>>0;d.setUint32(p+4,s);d.setUint32(p+8,at);d.setUint32(p+12,b.byteLength);});
  return out;
}

/* ── ce dessin est-il « ti » ? ── */
const cv=document.createElement('canvas');cv.width=220;cv.height=120;const X=cv.getContext('2d',{willReadFrequently:true});
const pix=()=>{const D=new Uint32Array(X.getImageData(0,0,220,120).data.buffer),o=new Uint8Array(26400),p=[];for(let i=4;i<26396;i++)if((D[i]>>>24)>110){o[i]=1;p.push(i);}return {o,p,n:p.length};};
function ink(f,parts){X.clearRect(0,0,220,120);X.font=`80px "${f}"`;X.fillStyle='#000';let x=30;parts.forEach(([c,a])=>{X.fillText(String.fromCodePoint(c),x,85);x+=a*80;});return pix();}
function same(a,b){if(a.n<60||b.n<60||Math.min(a.n,b.n)<Math.max(a.n,b.n)*.55)return 0;let best=0;for(let dx=-4;dx<=4;dx++){let k=0;for(const i of a.p)k+=b.o[i+dx];const v=k/(a.n+b.n-k);if(v>best)best=v;}return best;}
/* ressemblance avec la lettre annoncée, dessinée dans des polices courantes (mise à la même largeur) */
function ref(x){let b=0;['Arial','Times New Roman','Georgia','Verdana','Calibri','Carlito'].forEach(f=>['','bold ','italic '].forEach(st=>{X.font=`${st}80px "${f}"`;const w=X.measureText(x.u).width||1,k=Math.min(1.35,Math.max(.7,x.adv*80/w));X.clearRect(0,0,220,120);X.save();X.fillStyle='#000';X.translate(30,85);X.scale(k,1);X.fillText(x.u,0,0);X.restore();const v=same(x.ink,pix());if(v>b)b=v;}));return b;}
let SEQ=0;
async function study(fn,F){
  const R={bad:new Map(),multi:new Map(),fam:'',ok:false};if(!F||!F.data||F.isType3Font||F.missingFile||F.vertical)return R;
  const u8=F.data instanceof Uint8Array?F.data:new Uint8Array(F.data),{sig,T}=tables(u8),CM=readCmap(T.get('cmap')),adv=advances(T);if(!CM.size||!adv)return R;
  const tu=F.toUnicode||{},mp=tu._map||tu.map||null,uni=c=>{let v=mp?mp[c]:tu.firstChar!=null&&c>=tu.firstChar&&c<=tu.lastChar?String.fromCharCode(c):null;if(typeof v==='number')v=String.fromCodePoint(v);return v||null;},G=[];
  /* chaque code du PDF : la lettre annoncée (u), le dessin (g) */
  const fc=F.toFontChar||[];Object.keys(fc).forEach(k=>{const c=+k,f=fc[k];if(!f||isNaN(c))return;const g=CM.get(f);if(g)G.push({c,f,g,u:uni(c)||String.fromCharCode(c)});});
  if(!G.length&&mp)Object.keys(mp).forEach(k=>{const c=+k,g=CM.get(c);if(g)G.push({c,f:c,g,u:uni(c)});});
  const one=new Map();G.forEach(x=>{if([...x.u].length===1){if(!one.has(x.u))one.set(x.u,[]);const A=one.get(x.u);if(!A.some(y=>y.g===x.g))A.push(x);}});
  /* dessins à vérifier : aussi larges que deux ou trois lettres mises côte à côte */
  const comp=LIGS.map(l=>{const P=[...l].map(c=>(one.get(c)||[])[0]);return P.every(Boolean)?{l,P,w:P.reduce((a,p)=>a+adv(p.g),0)}:null;}).filter(Boolean),test=[];
  G.forEach(x=>{const z=[...x.u];if(z.length!==1||/[\s\u00a0\ufb00-\ufb06]/.test(x.u))return;const w=x.adv=adv(x.g);if(!w)return;comp.forEach(k=>{if(Math.abs(w-k.w)<.05&&!k.P.some(p=>p.g===x.g))test.push([x,k]);});});
  const src=`kcq_${++SEQ}`;let face=null;
  if(test.length){try{face=new FontFace(src,u8.slice(),{});await face.load();document.fonts.add(face);}catch(e){face=null;}}
  if(face){const mem=new Map();test.forEach(([x,k])=>{if(!mem.has(k.l))mem.set(k.l,ink(src,k.P.map(p=>[p.f,adv(p.g)])));if(x.ink==null)x.ink=ink(src,[[x.f,0]]);const v=same(x.ink,mem.get(k.l));if(v>.7&&(!x.lv||v>x.lv)){x.lig=k.l;x.lv=v;}});
    G.forEach(x=>{if(x.lig&&(x.lv<.72||ref(x)>x.lv-.12))x.lig='';});   /* il ressemble autant à la lettre annoncée (h, ñ, U…) : c'est bien elle. Mesuré sur 60 vrais PDF */document.fonts.delete(face);}
  const seen=new Map(),LG=[];
  G.forEach(x=>{if(x.lig){const z=G.some(y=>y.u===x.u&&!y.lig&&y.g!==x.g);R.bad.set(x.u,{t:x.lig,amb:z});(R.code||(R.code=new Map())).set(x.c,x.lig);LG.push([x.lig,x.g]);return;}
    const z=[...x.u];if(z.length>1){if(z.length<4)LG.push([x.u,x.g]);return;}const c=x.u.codePointAt(0);if(c>32&&!PUA(c)&&c<0xffff&&!seen.has(c))seen.set(c,x.g);else if((c===32||c===160)&&!seen.has(32)){seen.set(32,x.g);seen.set(160,x.g);}});
  if(seen.size<2)return R;
  /* la police refaite */
  const L=LG.map(([s,g])=>{const p=[...s].map(c=>seen.get(c.codePointAt(0)));return p.length>1&&p.every(Boolean)?[p,g]:null;}).filter((v,i,a)=>v&&a.findIndex(q=>q&&q[1]===v[1])===i),NT=new Map(T);NT.set('cmap',cmapTable(seen));['GSUB','GPOS','kern','DSIG'].forEach(k=>NT.delete(k));if(L.length)NT.set('GSUB',gsubTable(L));
  const bin=build(sig,NT),rng=A=>A.sort((a,b)=>a-b).map(c=>'U+'+c.toString(16)).join(','),add=[...seen.keys()].filter(c=>!CM.has(c)),nm=String(F.name||'').replace(/^[A-Z]{6}\+/,'');
  try{
    if(add.length){const f=new FontFace(fn,bin,{unicodeRange:rng(add)});await f.load();document.fonts.add(f);}
    /* « kcp … » : même nom d'un chargement à l'autre ; un nom caché (« 9 », « F1 ») ou partagé par deux graisses différentes reçoit l'empreinte de la police */
    const bold=!!F.bold||!!F.black||/bold|black|heavy|semibold|demi/i.test(nm),it=!!F.italic||/italic|oblique/i.test(nm),base=nm.replace(/(bold|black|heavy|semi|demi|extra|italic|oblique|regular|roman|PS|MT|[-,_ ])+$/gi,'').replace(/[^\w ]/g,'');
    let h=0;for(let i=0;i<u8.length;i+=7)h=(h*31+u8[i])>>>0;const plain=base.length>3&&!/^(CIDFont|F\d|TT\d|T\d|Font\d)/i.test(base)&&/[a-z]{3}/i.test(base);
    let fam='kcp '+(plain?base:'x'+h.toString(36)),key=fam+bold+it,was=FAMS.get(key);
    if(was&&[...seen].some(([c,g])=>was.has(c)&&Math.abs(was.get(c)-adv(g))>.012)){fam='kcp x'+h.toString(36);key=fam+bold+it;was=FAMS.get(key);}
    const nw=[...seen.keys()].filter(c=>!was||!was.has(c));
    if(nw.length){const f=new FontFace(fam,bin,{weight:bold&&fam.indexOf('kcp x')?'700':'400',style:it?'italic':'normal',unicodeRange:rng(nw)});await f.load();document.fonts.add(f);if(!was)FAMS.set(key,was=new Map());nw.forEach(c=>was.set(c,adv(seen.get(c))));}
    R.fam=fam;R.ok=true;R.has=new Set(seen.keys());
  }catch(e){console.warn('[police]',nm,e);}
  return R;
}
const info=(pg,fn)=>{if(!INFO.has(fn)){let F=null;try{F=pg.commonObjs.has(fn)?pg.commonObjs.get(fn):null;}catch(e){}if(!F)return Promise.resolve(null);INFO.set(fn,study(fn,F).catch(e=>{console.warn('[police]',e);return {bad:new Map(),fam:'',ok:false};}).then(r=>{INFO.get(fn).v=r;return r;}));}return INFO.get(fn);};
const got=fn=>{const p=INFO.get(fn);return p&&p.v||null;};
/* les couleurs exactes de chaque police (lues dans le PDF, pas sur l'image : un petit texte noir y paraît gris) */
const COLS=new Map();
function cols(ol){const O=pdfjsLib.OPS,st=[];let c=[0,0,0],fn=null;ol.fnArray.forEach((f,i)=>{const a=ol.argsArray[i];if(f===O.save)st.push([c,fn]);else if(f===O.restore){const z=st.pop();if(z)[c,fn]=z;}else if(f===O.setFillRGBColor)c=[+a[0],+a[1],+a[2]];else if(f===O.setFillGray)c=[a[0]*255,a[0]*255,a[0]*255];else if(f===O.setFillColorN)c=null;else if(f===O.setFont)fn=a[0];else if(f===O.showText&&c&&fn){if(!COLS.has(fn))COLS.set(fn,new Map());COLS.get(fn).set(c.join(),c);}});}
function col(fn,m){const A=COLS.get(fn);if(!A||!m)return null;let b=null,bd=1e9;A.forEach(c=>{const d=Math.hypot(c[0]-m[0],c[1]-m[1],c[2]-m[2]);if(d<bd){bd=d;b=c;}});return b&&bd<(A.size===1?130:70)?b.slice():null;}
/* toutes les polices d'une page */
function page(pg){
  if(!DONE.has(pg))DONE.set(pg,(async()=>{const ol=await pg.getOperatorList(),S=new Set();ol.fnArray.forEach((f,i)=>{if(f===pdfjsLib.OPS.setFont)S.add(ol.argsArray[i][0]);});cols(ol);await Promise.all([...S].map(fn=>info(pg,fn)));return {ol};})().catch(e=>{console.warn('[police] page',e);return null;}));
  return DONE.get(pg);
}

/* ── réparer le texte lu ── */
const LOW='a-zà-öø-ÿœ',ODD=new RegExp(`[${LOW}][^\\s${LOW}\\d.,;:()\\-–—/'’"“”«»%°º²³·•?!|…][${LOW}]|^[^\\s\\p{L}\\d.,;:()\\-–—/'’"“”«»%°º²³·•?!|…¿¡*+<>=][${LOW}]{2}`,'u'),EQ=new RegExp(`^[=A-Z][${LOW}]{2}|[${LOW}]{2}[=A-Z]$`);
const TI0=/^(empo|ene[ns]?\b|enen|po[s]?\b|erra|erno|erna|ende|bia|roid|mpan|sular|jera|rar|moma|tulo|res?\b|ssu|ers\b|ge\b)/;
function mend(it,prev,next){   /* seulement d'après les lettres voisines (import : toutes les pages d'un coup) */
  const r=got(it.fontName);if(!r||!r.bad.size||!it.str)return;const A=[...it.str];let ch=false;
  A.forEach((c,i)=>{const b=r.bad.get(c);if(!b)return;if(b.amb){if(new RegExp(`[${LOW}]`).test(c))return;const p=i?A[i-1]:prev,n=i<A.length-1?A[i+1]:next,lo=x=>!!x&&new RegExp(`[${LOW}]`).test(x);if(!(lo(p)&&(lo(n)||!n||/[\s.,;:)]/.test(n))||!lo(p)&&!/\p{L}/u.test(p||'')&&TI0.test(A.slice(i+1).join(''))))return;}A[i]=b.t;ch=true;});
  if(ch)it.str=A.join('');
}
const near=(a,b)=>a&&b&&Math.abs(a.transform[5]-b.transform[5])<1&&Math.abs(a.transform[4]+(a.width||0)-b.transform[4])<1.2;
function mendAll(I){I.forEach((it,i)=>{const r=got(it.fontName);if(!r||!r.bad.size)return;const a=I[i-1],b=I[i+1];mend(it,near(a,it)?a.str.slice(-1):'',near(it,b)?b.str[0]:'');});}
async function fix(pg,tc,exact){
  const I=tc.items;if(tc._k235)return tc;tc._k235=1;
  if(exact){const P=await page(pg);if(!P){mendAll(I);return tc;}
    /* dessin par dessin : les codes du PDF, dans le même ordre que le texte lu */
    const Q=new Map();let fn=null;P.ol.fnArray.forEach((f,i)=>{const a=P.ol.argsArray[i];if(f===pdfjsLib.OPS.setFont)fn=a[0];else if(f===pdfjsLib.OPS.showText){const r=got(fn);if(r&&r.bad.size){if(!Q.has(fn))Q.set(fn,{s:'',c:[],at:0});const q=Q.get(fn);a[0].forEach(g=>{if(!g||!g.unicode)return;const u=g.unicode.normalize('NFKC').replace(/\s/g,''),l=r.code&&r.code.get(g.originalCharCode)||'';for(let k=0;k<u.length;k++)q.c.push(l);q.s+=u;});}}});
    I.forEach((it,i)=>{const r=got(it.fontName);if(!r||!r.bad.size||!it.str)return;const q=Q.get(it.fontName),z=it.str.normalize('NFKC').replace(/\s/g,'');if(!z)return;
      let p=q?q.s.indexOf(z,q.at):-1;if(p<0&&q)p=q.s.indexOf(z);
      if(p<0){mend(it,near(I[i-1],it)?I[i-1].str.slice(-1):'',near(it,I[i+1])?I[i+1].str[0]:'');return;}
      q.at=p+z.length;let o='';for(const c of it.str){const n=c.normalize('NFKC').replace(/\s/g,'').length;if(!n){o+=c;continue;}o+=(r.bad.has(c)&&q.c[p])||c;p+=n;}it.str=o;});
    return tc;}
  /* import : on ne regarde de près qu'une page par police, et seulement si un mot est bizarre */
  let need=false;I.forEach(it=>{if(it.str&&!INFO.has(it.fontName)&&(ODD.test(it.str)||EQ.test(it.str)))need=true;});
  if(need)await page(pg);else await Promise.all([...new Set(I.map(i=>i.fontName))].map(f=>INFO.get(f)).filter(Boolean));
  mendAll(I);return tc;
}
/* « ciático » → ['ciá=co'] : pour retrouver et réparer un texte modifié avant la v235 */
function old(fn,w){const r=got(fn);if(!r)return [];const o=[];r.bad.forEach((b,u)=>{if(w.includes(b.t))o.push([w.split(b.t).join(u),w]);});return o;}
window.kcPolice={open,page,fix,old,col,fam:fn=>{const r=got(fn);return r&&r.fam||'';},has:(fn,t)=>{const r=got(fn);return !!(r&&r.has&&[...t].every(c=>r.has.has(c.codePointAt(0))));},_got:got};
})();
