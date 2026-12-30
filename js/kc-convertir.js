/* ═══════════════════════════════════════════════════════════════════════════
   kc-convertir.js — v231 (30 déc. 2026) : Word, PowerPoint, LibreOffice, Excel, texte… → vrai PDF, dans le navigateur (rien n'est envoyé).
   Principe : le document est mis en page dans une zone cachée (shadow DOM) avec des polices de mêmes largeurs que celles d'Office,
   puis chaque ligne, trait, forme et image est relevée (grab) et réécrite dans un PDF : texte sélectionnable, images d'origine.
     1. lecture du zip et du XML      2. polices      3. couleurs, remplissages, formes (DrawingML)      4. images
     5. relevé de la mise en page (grab)      6. écriture du PDF (class Pdf)
   kc-convertir-diapo.js : PowerPoint. kc-convertir-word.js : Word, LibreOffice, Excel, RTF, texte, page web.
   Tout est en points (1/72 pouce), y vers le bas ; à l'écran 1 pt = K px. window._kcv = les briques communes.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const W=window,D=document,K=2;
const px=v=>(v*K).toFixed(2)+'px';
const el=(t,css,c)=>{const e=D.createElement(t);if(css)e.style.cssText=css;if(c!=null)(Array.isArray(c)?c:[c]).forEach(x=>x!=null&&e.append(x));return e;};
const lib=(u,ok)=>ok()?Promise.resolve(ok()):new Promise((res,rej)=>{const s=D.createElement('script');s.src=u;s.onload=()=>ok()?res(ok()):rej(new Error('module absent'));s.onerror=()=>{s.remove();rej(new Error('connexion internet nécessaire'));};D.head.appendChild(s);});

/* ═════════ 1. Lecture ═════════ */
const kids=(n,l)=>{const o=[];if(n)for(let c=n.firstElementChild;c;c=c.nextElementSibling)if(c.localName===l)o.push(c);return o;};
const kid=(n,l)=>{if(n)for(let c=n.firstElementChild;c;c=c.nextElementSibling)if(c.localName===l)return c;return null;};
const sub=(n,...L)=>{for(const l of L){n=kid(n,l);if(!n)return null;}return n;};
const all=(n,l)=>n?[...n.getElementsByTagNameNS('*',l)]:[];
const at=(n,a)=>{if(!n)return null;const v=n.getAttribute('w:'+a)??n.getAttribute(a);if(v!=null)return v;for(const x of n.attributes)if(x.localName===a)return x.value;return null;};
const num=(n,a,d)=>{const v=parseFloat(at(n,a));return isNaN(v)?d:v;};
const rid=n=>{if(!n)return null;for(const x of n.attributes)if((x.localName==='embed'||x.localName==='id'||x.localName==='link'||x.localName==='pict')&&/relationships/.test(x.namespaceURI||''))return x.value;return null;};
class Zip{
  constructor(z){this.z=z;this.X=new Map();this.R=new Map();this.low=new Map(Object.keys(z.files).map(k=>[k.toLowerCase(),k]));}
  static async open(buf){await W.KNeed('zip').catch(()=>{});if(!W.JSZip)throw new Error('connexion internet nécessaire');try{return new Zip(await W.JSZip.loadAsync(buf));}catch(e){throw new Error('ce fichier est abîmé');}}
  f(p){return p?this.z.file(p)||this.z.file(this.low.get(p.toLowerCase())||'\u0000'):null;}
  async xml(p){if(this.X.has(p))return this.X.get(p);const f=this.f(p);let d=null;if(f){d=new DOMParser().parseFromString((await f.async('string')).replace(/^\uFEFF/,''),'application/xml');if(d.getElementsByTagName('parsererror').length&&!d.documentElement.children.length)d=null;}d=d&&d.documentElement;this.X.set(p,d);return d;}
  async rels(part){if(this.R.has(part))return this.R.get(part);const m={},x=await this.xml(part.replace(/([^/]+)$/,'_rels/$1.rels')),dir=part.replace(/[^/]+$/,'');
    if(x)for(const r of all(x,'Relationship')){let t=r.getAttribute('Target')||'';const ext=r.getAttribute('TargetMode')==='External';if(!ext){try{t=decodeURIComponent(t);}catch(e){}t=t[0]==='/'?t.slice(1):dir+t;while(/[^/]+\/\.\.\//.test(t))t=t.replace(/[^/]+\/\.\.\//,'');}m[r.getAttribute('Id')]={t,ext,ty:(r.getAttribute('Type')||'').split('/').pop()};}
    this.R.set(part,m);return m;}
  async bin(p){const f=this.f(p);return f?f.async('uint8array'):null;}
}

/* ═════════ 2. Polices ═════════
   Les polices d'Office ne sont pas libres : on prend leur jumelle de même largeur (Carlito = Calibri, Arimo = Arial…), chargée depuis jsDelivr.
   [identifiant Fontsource, interligne d'origine, espacement ajouté (en fraction de la taille) quand la jumelle n'a pas la même largeur] */
const REPO='https://cdn.jsdelivr.net/fontsource/fonts/',LIB='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/LiberationSans-',DJV='https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans';
const TWIN={calibri:['carlito'],'calibri light':['lato',1.2207,0,.949,300],cambria:['caladea'],'cambria math':['caladea'],arial:['arimo'],helvetica:['arimo'],'helvetica neue':['arimo',1.193],'arial unicode ms':['arimo'],'liberation sans':['arimo'],'microsoft sans serif':['arimo'],'ms sans serif':['arimo'],geneva:['arimo'],'nimbus sans':['arimo'],
  'times new roman':['tinos'],times:['tinos'],'liberation serif':['tinos'],gungsuh:['tinos'],batang:['tinos'],'ms mincho':['tinos'],simsun:['tinos'],'courier new':['cousine'],courier:['cousine'],'liberation mono':['cousine'],consolas:['inconsolata',1.17],menlo:['cousine'],monaco:['cousine'],
  georgia:['gelasio',1.136],'arial narrow':['archivo-narrow',1.147],verdana:['dejavu-sans',1.215],tahoma:['noto-sans',1.207,-.012],'trebuchet ms':['fira-sans',1.161],'segoe ui':['open-sans',1.33],'comic sans ms':['comic-relief',1.394],'century gothic':['questrial',1.226],
  garamond:['eb-garamond',1.125],'book antiqua':['gelasio',1.22],'palatino linotype':['gelasio',1.35],palatino:['gelasio',1.35],'franklin gothic book':['libre-franklin',1.133],'franklin gothic medium':['libre-franklin',1.133],'gill sans mt':['lato',1.158],'gill sans':['lato'],'tw cen mt':['jost',1.09],candara:['source-sans-3',1.221],corbel:['source-sans-3',1.221],constantia:['gelasio',1.22],
  impact:['anton',1.22],'lucida sans unicode':['dejavu-sans',1.54],'lucida sans':['dejavu-sans',1.178],aptos:['source-sans-3',1.221],'aptos display':['source-sans-3',1.221],'aptos narrow':['archivo-narrow',1.221],bahnschrift:['barlow',1.2],'source sans pro':['source-sans-3'],'google sans':['figtree'],'product sans':['figtree'],'arial black':['archivo-black',1.41],
  'yu gothic':['arimo'],'yu gothic ui':['arimo'],meiryo:['arimo'],'malgun gothic':['arimo'],'microsoft yahei':['arimo'],'.applesystemuifont':['inter'],'.sf ns':['inter'],'sf pro':['inter'],'sf pro text':['inter'],'sf pro display':['inter'],system:['inter'],'system-ui':['inter'],rockwell:['rokkitt',1.17],'bookman old style':['besley',1.174],'century schoolbook':['gelasio',1.202],century:['gelasio',1.202],baskerville:['libre-baskerville'],didot:['playfair-display'],futura:['jost',1.3],avenir:['nunito-sans',1.366],'avenir next':['nunito-sans',1.366],optima:['lato',1.212],'dejavu sans':['dejavu-sans'],'noto color emoji':['arimo'],'segoe ui emoji':['arimo'],'segoe ui symbol':['dejavu-sans'],'noto sans symbols':['dejavu-sans'],'apple color emoji':['arimo'],'ms gothic':['dejavu-sans']};
const WGT={thin:100,hairline:100,extralight:200,ultralight:200,light:300,regular:400,normal:400,book:400,medium:500,semibold:600,demibold:600,demi:600,bold:700,extrabold:800,ultrabold:800,black:900,heavy:900};
const CLASS={};   /* police inconnue → famille (fontTable.xml de Word : roman, swiss, modern) */
const subsetOf=c=>c<0x100||c===0x131||c===0x152||c===0x153||c===0x2c6||c===0x2da||c===0x2dc||(c>=0x2000&&c<=0x206f)||c===0x20ac||c===0x2122||c===0x2212?'latin':c<0x250||(c>=0x1e00&&c<=0x1eff)?'latin-ext':c>=0x370&&c<=0x3ff?'greek':c>=0x1f00&&c<=0x1fff?'greek-ext':c>=0x400&&c<=0x52f?'cyrillic':null;
let FKP=null;const fontkit0=()=>W.fontkit;const FILES=new Map();let fid=0;
const fontkit=()=>FKP||(FKP=lib('https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',()=>W.fontkit).catch(e=>{FKP=null;throw e;}));
/* un fichier de police : lu par fontkit (largeurs, lettres présentes) et donné au navigateur sous un nom à nous */
/* donne à une police les largeurs d'une autre (table kc-convertir-largeurs.js) : k = taille à appliquer pour que les deux aient la même grosseur */
const FRQ='eeeeeeeeeeeeeeaaaaaaaaaaaaoooooooossssssssrrrrrrrnnnnnnnniiiiiiilllllddddddttttttcccccuuuummmppqbgvhfjyzx      ,.óéí';
function patch(buf,fk,wid){
  const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),em=fk.unitsPerEm,CH=W._kcvW.CH,A=new Map();CH.forEach((c,i)=>{const w=parseInt(wid.substr(i*2,2),36);if(w)A.set(c,w/1000);});
  let a=0,b=0;for(const ch of FRQ){const c=ch.codePointAt(0);if(A.has(c)&&fk.hasGlyphForCodePoint(c)){a+=A.get(c);b+=fk.glyphForCodePoint(c).advanceWidth/em;}}const k=a/b;if(!(k>.6&&k<1.6))return null;
  let hh=0,hm=0;const n=dv.getUint16(4);for(let i=0;i<n;i++){const o=12+16*i,t=String.fromCharCode(...buf.subarray(o,o+4));if(t==='hhea')hh=dv.getUint32(o+8);if(t==='hmtx')hm=dv.getUint32(o+8);}if(!hh||!hm)return null;
  const nh=dv.getUint16(hh+34);A.forEach((w,c)=>{if(!fk.hasGlyphForCodePoint(c))return;const g=fk.glyphForCodePoint(c).id;if(g<nh)dv.setUint16(hm+4*g,Math.max(0,Math.round(w/k*em)));});
  return k;
}
function fontFile(url,wid){
  const key=wid?url+'|'+wid:url;url=key;
  if(!FILES.has(url))FILES.set(url,(async()=>{
    const r=await fetch(key.split('|')[0]);if(r.status===404)return null;if(!r.ok)throw new Error('police');
    const buf=await r.arrayBuffer();let fk=(await fontkit()).create(new Uint8Array(buf)),k=null;if(wid){k=patch(new Uint8Array(buf),fk,wid);if(k)fk=fontkit0().create(new Uint8Array(buf));}
    const css='kcv'+(++fid),ff=new FontFace(css,buf.slice(0));await ff.load();D.fonts.add(ff);
    return {css,k,buf:new Uint8Array(buf),fk,em:fk.unitsPerEm,has:c=>fk.hasGlyphForCodePoint(c),adv:new Map(),asc:fk.ascent/fk.unitsPerEm,desc:-fk.descent/fk.unitsPerEm,gap:Math.max(0,fk.lineGap/fk.unitsPerEm)||0,up:(fk.underlinePosition||-100)/fk.unitsPerEm,ut:Math.max(.045,Math.min(.1,(fk.underlineThickness||60)/fk.unitsPerEm))};
  })().catch(e=>{FILES.delete(url);throw e;}));
  return FILES.get(url);
}
const advOf=(F,c)=>{let a=F.adv.get(c);if(a==null){a=F.fk.glyphForCodePoint(c).advanceWidth/F.em;F.adv.set(c,a);}return a;};
/* « visages » demandés par le document : une famille + gras + italique, avec toutes les lettres utilisées */
class Fonts{
  constructor(){this.M=new Map();}
  face(name,b,i){
    name=String(name||'Calibri').split(/[;,]/)[0].replace(/["']/g,'').trim()||'Calibri';const k=name.toLowerCase()+(b?'|b':'')+(i?'|i':'');let f=this.M.get(k);
    if(!f)this.M.set(k,f={name,b:!!b,i:!!i,chars:new Set(),spans:[]});return f;}
  async load(prog){
    const L=[...this.M.values()].filter(f=>f.chars.size);let n=0;
    await Promise.all(L.map(f=>this.one(f).then(()=>prog&&prog(++n/L.length))));
  }
  /* lettres du document qui n'ont été écrites sur aucune page (contrôle final) */
  missing(){let n=0;const L=[];for(const f of this.M.values())for(const s of f.spans){const w=s.textContent.replace(/[\s\u200b\u00ad\ufeff]/g,'').length;if(s._fld||!w)continue;const k=w-(s._pt||0);if(k>0&&s.isConnected!==null){n+=k;if(L.length<8)L.push(s.textContent.slice(0,40));}}return {n,L};}
  async one(f){
    let nm=f.name.toLowerCase().replace(/\s+/g,' ').replace(/[-_ ](bolditalic|boldmt|italicmt)$/,'').replace(/ ?(mt|ps|std|pro)$/,m=>TWIN[f.name.toLowerCase()]?m:/pro/.test(m)?m:'').trim(),w=400;
    if(!TWIN[nm]){const m=nm.match(/^(.*?)[ -](thin|hairline|extra ?light|ultra ?light|light|regular|normal|book|medium|semi ?bold|demi ?bold|demi|bold|extra ?bold|ultra ?bold|black|heavy)( italic)?$/);if(m){nm=m[1];w=WGT[m[2].replace(' ','')]||400;}}
    if(TWIN[nm]&&TWIN[nm][4])w=TWIN[nm][4];
    if(f.b)w=Math.max(700,w);
    const T=TWIN[nm]||null,cls=CLASS[f.name.toLowerCase()],gen=cls==='roman'?'tinos':cls==='modern'?'cousine':'arimo',id=T?T[0]:nm.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const S=new Set(['latin']);f.chars.forEach(c=>{const s=subsetOf(c);if(s)S.add(s);});
    const wk=W._kcvW&&(W._kcvW.F[nm]||W._kcvW.F[({'aptos display':'aptos','gill sans':'gill sans mt',palatino:'palatino linotype'})[nm]]),wid=wk&&(wk[(f.b?1:0)+(f.i?2:0)]||wk[f.i?2:0]||wk[f.b?1:0]||wk[0]);
    const get=async(id,w,it,s)=>fontFile(`${REPO}${id}@latest/${s}-${w}-${it?'italic':'normal'}.ttf`,s==='latin'&&T&&id===T[0]&&wid||'').catch(()=>undefined);
    let B=null;const near=w>=600?[w,700,800,600,400]:w===500?[500,600,400]:w<400?[w,300,400]:[400,500,300];
    for(const d of [id,gen]){if(!d)continue;
      for(const it of f.i?[1,0]:[0]){for(const v of [...new Set(near)]){const F=await get(d,v,it,'latin');if(F){B={id:d,w:v,it,F};break;}}if(B)break;}
      if(B)break;}
    const st=[];if(B){st.push(B.F);for(const s of S)if(s!=='latin'){const F=await get(B.id,B.w,B.it,s);if(F)st.push(F);}}
    f.sb=w>=600&&(!B||B.w<600);f.si=f.i&&(!B||!B.it);f.ls=B&&B.F.k?0:T&&T[2]||0;f.k=B&&B.F.k||T&&B&&B.id===T[0]&&T[3]||1;
    const miss=()=>[...f.chars].some(c=>c>32&&!st.some(F=>F.has(c)));
    const sf=(w>=600?'Bold':'')+(f.i?'Italic':'')||'Regular';
    if(miss()){const F=await fontFile(LIB+sf+'.ttf').catch(()=>null);if(F)st.push(F);}
    if(miss()){const F=await fontFile(DJV+(w>=600?'-Bold':'')+(f.i?(w>=600?'Oblique':'-Oblique'):'')+'.ttf').catch(()=>null);if(F)st.push(F);}
    if(!st.length)throw new Error('connexion internet nécessaire (polices)');
    const P=st[0];f.st=st;f.css=st.map(F=>F.css).join(',')+',sans-serif';f.asc=P.asc;f.desc=P.desc;f.lh=T&&T[1]||P.asc+P.desc+P.gap;f.up=P.up;f.ut=P.ut;f.of=new Map();
  }
  pick(f,c){let F=f.of.get(c);if(F===undefined){F=f.st.find(x=>x.has(c))||null;f.of.set(c,F);}return F;}
}
/* un morceau de texte. r = {f:visage, sz, c:'rrggbb', a, u, st, hl, ls, dy, uri, lh:fonction(visage, taille)→interligne} */
function runEl(FT,t,r){
  t=t.normalize('NFC').replace(/([1-9])\ufe0f?\u20e3/g,(m,d)=>String.fromCharCode(0x245f+ +d)).replace(/[\uf020-\uf0ff]/g,c=>W._kcv.symbol?W._kcv.symbol(c)[0]:'•').replace(/[\ue000-\uf01f\uf100-\uf8ff]/g,'•').replace(/[\u{1f800}-\u{1f8b1}]/gu,c=>'←↑→↓'[c.codePointAt(0)%4]);   /* accents recollés à leur lettre, flèches rares → flèches simples */
  const s=D.createElement('span');s.textContent=t;s._r=r;for(const ch of t)r.f.chars.add(ch.codePointAt(0));r.f.spans.push(s);FT.n=(FT.n||0)+t.replace(/[\s\u200b\u00ad]/g,'').length;return s;
}
function styleRuns(FT){
  for(const f of FT.M.values()){if(!f.css)continue;for(const s of f.spans){const r=s._r,l=r.lh?r.lh(f,r.sz):f.lh*r.sz;if(f.k!==1&&!r._k){r._k=1;r.sz*=f.k;}const ls=(r.ls||0)+f.ls*r.sz;r._ls=ls;s.style.cssText+=`;font-family:${f.css};font-size:${px(r.sz)};line-height:${px(l)};${ls?`letter-spacing:${px(ls)};`:''}${r.dy?`position:relative;top:${px(r.dy)};`:''}`;}}
}

/* ═════════ 3. Couleurs, remplissages, formes ═════════ */
const PRST={black:'000000',white:'FFFFFF',red:'FF0000',green:'008000',blue:'0000FF',yellow:'FFFF00',cyan:'00FFFF',magenta:'FF00FF',gray:'808080',grey:'808080',ltGray:'D3D3D3',lightGray:'D3D3D3',dkGray:'A9A9A9',darkGray:'A9A9A9',orange:'FFA500',purple:'800080',navy:'000080',teal:'008080',maroon:'800000',olive:'808000',silver:'C0C0C0',lime:'00FF00',aqua:'00FFFF',fuchsia:'FF00FF',darkBlue:'00008B',darkGreen:'006400',darkRed:'8B0000',dkRed:'8B0000',lightBlue:'ADD8E6',lightGreen:'90EE90',brown:'A52A2A',pink:'FFC0CB',gold:'FFD700'};
const hx=c=>[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)],xh=a=>a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function hsl(c){let [r,g,b]=hx(c).map(v=>v/255),x=Math.max(r,g,b),n=Math.min(r,g,b),l=(x+n)/2,d=x-n,s=0,h=0;if(d){s=l>.5?d/(2-x-n):d/(x+n);h=x===r?(g-b)/d+(g<b?6:0):x===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return [h,s,l];}
function rgb([h,s,l]){h=((h%1)+1)%1;s=Math.max(0,Math.min(1,s));l=Math.max(0,Math.min(1,l));const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t=((t%1)+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};return xh([f(h+1/3)*255,f(h)*255,f(h-1/3)*255]);}
const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);},unl=v=>255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055);
/* n = élément qui contient srgbClr / schemeClr… ; T = thème {clr, map} ; ph = couleur de remplacement (phClr) */
function color(n,T,ph){
  if(!n)return null;let e=/Clr$/.test(n.localName)&&n.localName!=='buClr'&&n.localName!=='fgClr'&&n.localName!=='bgClr'?n:null;if(!e)for(const c of n.children)if(/Clr$/.test(c.localName)){e=c;break;}if(!e)return null;
  let c,a=1;const v=e.getAttribute('val')||'',t=e.localName;
  if(t==='srgbClr')c=v;else if(t==='sysClr')c=e.getAttribute('lastClr')||(v==='window'?'FFFFFF':'000000');else if(t==='prstClr')c=PRST[v]||'000000';
  else if(t==='schemeClr'){if(v==='phClr'){if(!ph)return null;c=ph.c;a=ph.a;}else c=scheme(T,v);}
  else if(t==='scrgbClr')c=xh(['r','g','b'].map(k=>unl(num(e,k,0)/1e5)));else if(t==='hslClr')c=rgb([num(e,'hue',0)/216e5,num(e,'sat',0)/1e5,num(e,'lum',0)/1e5]);
  if(!/^[0-9a-f]{6}$/i.test(c||''))c='000000';
  for(const m of e.children){const x=num(m,'val',1e5)/1e5;let h;
    switch(m.localName){
      case 'alpha':a=x;break;case 'alphaMod':a*=x;break;case 'alphaOff':a+=x;break;
      case 'lumMod':h=hsl(c);h[2]*=x;c=rgb(h);break;case 'lumOff':h=hsl(c);h[2]+=x;c=rgb(h);break;case 'lum':h=hsl(c);h[2]=x;c=rgb(h);break;
      case 'satMod':h=hsl(c);h[1]*=x;c=rgb(h);break;case 'satOff':h=hsl(c);h[1]+=x;c=rgb(h);break;case 'hueOff':h=hsl(c);h[0]+=num(m,'val',0)/216e5;c=rgb(h);break;case 'hueMod':h=hsl(c);h[0]*=x;c=rgb(h);break;
      case 'shade':c=xh(hx(c).map(q=>unl(lin(q)*x)));break;case 'tint':c=xh(hx(c).map(q=>unl(lin(q)*x+1-x)));break;
      case 'inv':c=xh(hx(c).map(q=>255-q));break;case 'gray':{const q=hx(c),g=q[0]*.3+q[1]*.59+q[2]*.11;c=xh([g,g,g]);}
    }}
  return {c:c.toLowerCase(),a:Math.max(0,Math.min(1,a))};
}
const scheme=(T,v)=>{const m=T.map&&T.map[v]||({tx1:'dk1',tx2:'dk2',bg1:'lt1',bg2:'lt2'})[v]||v;return T.clr[m]||'000000';};
async function theme(z,p){
  const x=p&&await z.xml(p),T={clr:{dk1:'000000',lt1:'FFFFFF',dk2:'44546A',lt2:'E7E6E6',accent1:'4472C4',accent2:'ED7D31',accent3:'A5A5A5',accent4:'FFC000',accent5:'5B9BD5',accent6:'70AD47',hlink:'0563C1',folHlink:'954F72'},maj:'Calibri Light',min:'Calibri',fills:[],lines:[],bgs:[],part:p};
  if(!x)return T;const te=kid(x,'themeElements');
  for(const c of (sub(te,'clrScheme')||{children:[]}).children){const q=color(c,T);if(q)T.clr[c.localName]=q.c;}
  const fs=kid(te,'fontScheme');T.maj=at(sub(fs,'majorFont','latin'),'typeface')||T.maj;T.min=at(sub(fs,'minorFont','latin'),'typeface')||T.min;
  const fm=kid(te,'fmtScheme');T.fills=[...(kid(fm,'fillStyleLst')||{children:[]}).children];T.lines=kids(kid(fm,'lnStyleLst'),'ln');T.bgs=[...(kid(fm,'bgFillStyleLst')||{children:[]}).children];return T;
}
const FILL=/^(noFill|solidFill|gradFill|blipFill|pattFill|grpFill)$/;
const fillNode=n=>{if(n)for(const c of n.children)if(FILL.test(c.localName))return c;return null;};
/* → {c,a} | {g:…} | {im:…} | null (rien). C = contexte : {T, img(rId)→image, grp} */
function fill(e,C,ph){
  if(!e)return null;const T=C.T;
  switch(e.localName){
    case 'solidFill':return color(e,T,ph);
    case 'grpFill':return C.grp||null;
    case 'pattFill':{const f=color(kid(e,'fgClr'),T,ph)||{c:'000000',a:1},b=color(kid(e,'bgClr'),T,ph)||{c:'ffffff',a:1},p=at(e,'prst')||'',k=/^pct(\d+)/.test(p)?+p.slice(3)/100:/^(lt|ltDn|ltUp)/.test(p)?.25:/^(dk|wd)/.test(p)?.5:.3,A=hx(f.c),B=hx(b.c);return {c:xh(A.map((v,i)=>v*k+B[i]*(1-k))),a:1};}
    case 'gradFill':{const S=kids(kid(e,'gsLst'),'gs').map(g=>{const c=color(g,T,ph)||{c:'ffffff',a:1};return [num(g,'pos',0)/1e5,c.c,c.a];}).sort((a,b)=>a[0]-b[0]);if(!S.length)return null;if(S.length<2)return {c:S[0][1],a:S[0][2]};
      const l=kid(e,'lin'),p=kid(e,'path'),r=p&&kid(p,'fillToRect');return {g:{s:S,ang:l?num(l,'ang',0)/6e4:p?0:90,rad:p?[r?(num(r,'l',5e4)+1e5-num(r,'r',5e4))/2e5:.5,r?(num(r,'t',5e4)+1e5-num(r,'b',5e4))/2e5:.5]:null},a:S.reduce((a,s)=>a+s[2],0)/S.length};}
    case 'blipFill':{const b=kid(e,'blip'),im=b&&C.img(b);if(!im)return null;const s=kid(e,'srcRect'),q=k=>num(s,k,0)/1e5,a=kid(b,'alphaModFix'),t=kid(e,'tile'),fr=sub(e,'stretch','fillRect');
      return {im,cr:s?[q('l'),q('t'),q('r'),q('b')]:null,a:a?num(a,'amt',1e5)/1e5:1,tile:t?{sx:num(t,'sx',1e5)/1e5,sy:num(t,'sy',1e5)/1e5}:null,fr:fr?['l','t','r','b'].map(k=>num(fr,k,0)/1e5):null,fx:kid(b,'grayscl')?'gray':kid(b,'biLevel')?'gray':null};}
  }
  return null;
}
const DASH={dot:[1,3],sysDot:[1,1],dash:[4,3],sysDash:[3,1],lgDash:[8,3],dashDot:[4,3,1,3],lgDashDot:[8,3,1,3],lgDashDotDot:[8,3,1,3,1,3],sysDashDot:[3,1,1,1],sysDashDotDot:[3,1,1,1,1,1]};
function stroke(ln,C,ph,base){
  const fb=base&&fillNode(base),fn=fillNode(ln)||fb;if(!fn||fn.localName==='noFill')return null;const f=fill(fn,C,ph);if(!f)return null;const c=f.c?f:f.g?{c:f.g.s[0][1],a:f.g.s[0][2]}:null;if(!c)return null;
  const w=num(ln,'w',num(base,'w',9525))/12700,d=at(kid(ln,'prstDash')||kid(base,'prstDash'),'val'),e=k=>{const x=kid(ln,k),t=at(x,'type');return t&&t!=='none'?{t,w:at(x,'w')||'med',l:at(x,'len')||'med'}:null;};
  return {c:c.c,a:c.a,w:Math.max(.25,w),d:DASH[d]||null,cap:at(ln,'cap')==='rnd'?1:0,h:e('headEnd'),e:e('tailEnd')};
}
/* — formes toutes faites — chemins en points, y vers le bas : ['M',x,y] ['L',x,y] ['C',x1,y1,x2,y2,x,y] ['Z'] */
const KP=.5522847498;
const poly=(...a)=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([i?'L':'M',a[i],a[i+1]]);o.push(['Z']);return o;};
/* arc d'ellipse : centre, rayons, angle de départ et balayage en degrés */
function arc(cx,cy,rx,ry,a0,sw,go){const n=Math.max(1,Math.ceil(Math.abs(sw)/90-1e-6)),o=[],s=sw/n*Math.PI/180,k=4/3*Math.tan(s/4);let a=a0*Math.PI/180,x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);if(go)o.push([go,x,y]);
  for(let i=0;i<n;i++){const b=a+s,X=cx+rx*Math.cos(b),Y=cy+ry*Math.sin(b);o.push(['C',x-k*rx*Math.sin(a),y+k*ry*Math.cos(a),X+k*rx*Math.sin(b),Y-k*ry*Math.cos(b),X,Y]);a=b;x=X;y=Y;}return o;}
const ell=(x,y,w,h)=>[...arc(x+w/2,y+h/2,w/2,h/2,0,360,'M'),['Z']];
function rr(w,h,a,b,c,d){const o=[['M',a,0],['L',w-b,0]];if(b)o.push(...arc(w-b,b,b,b,-90,90));o.push(['L',w,h-c]);if(c)o.push(...arc(w-c,h-c,c,c,0,90));o.push(['L',d,h]);if(d)o.push(...arc(d,h-d,d,d,90,90));o.push(['L',0,a]);if(a)o.push(...arc(a,a,a,a,180,90));o.push(['Z']);return o;}
const star=(n,w,h,r)=>{const o=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,q=i%2?r:1;o.push(w/2+w/2*q*Math.cos(a),h/2+h/2*q*Math.sin(a));}return poly(...o);};
const G={   /* (w,h,a) a(i,défaut) = réglage n°i en fraction ; m = min(w,h) */
  rect:(w,h)=>poly(0,0,w,0,w,h,0,h),
  roundRect:(w,h,a,m)=>{const r=m*Math.min(.5,a(0,.16667));return rr(w,h,r,r,r,r);},
  ellipse:(w,h)=>ell(0,0,w,h),triangle:(w,h,a)=>poly(w*a(0,.5),0,w,h,0,h),rtTriangle:(w,h)=>poly(0,0,w,h,0,h),diamond:(w,h)=>poly(w/2,0,w,h/2,w/2,h,0,h/2),
  parallelogram:(w,h,a,m)=>{const d=m*a(0,.25);return poly(d,0,w,0,w-d,h,0,h);},trapezoid:(w,h,a,m)=>{const d=m*a(0,.25);return poly(d,0,w-d,0,w,h,0,h);},
  pentagon:(w,h)=>poly(w/2,0,w,h*.382,w*.809,h,w*.191,h,0,h*.382),hexagon:(w,h,a,m)=>{const d=m*a(0,.25);return poly(d,0,w-d,0,w,h/2,w-d,h,d,h,0,h/2);},octagon:(w,h,a,m)=>{const d=m*a(0,.29289);return poly(d,0,w-d,0,w,d,w,h-d,w-d,h,d,h,0,h-d,0,d);},
  plus:(w,h,a,m)=>{const d=m*a(0,.25);return poly(d,0,w-d,0,w-d,d,w,d,w,h-d,w-d,h-d,w-d,h,d,h,d,h-d,0,h-d,0,d,d,d);},
  homePlate:(w,h,a,m)=>{const d=m*a(0,.5);return poly(0,0,w-d,0,w,h/2,w-d,h,0,h);},chevron:(w,h,a,m)=>{const d=m*a(0,.5);return poly(0,0,w-d,0,w,h/2,w-d,h,0,h,d,h/2);},
  rightArrow:(w,h,a,m)=>{const t=h*(1-a(0,.5))/2,d=Math.min(w,m*a(1,.5));return poly(0,t,w-d,t,w-d,0,w,h/2,w-d,h,w-d,h-t,0,h-t);},
  leftArrow:(w,h,a,m)=>{const t=h*(1-a(0,.5))/2,d=Math.min(w,m*a(1,.5));return poly(w,t,d,t,d,0,0,h/2,d,h,d,h-t,w,h-t);},
  downArrow:(w,h,a,m)=>{const t=w*(1-a(0,.5))/2,d=Math.min(h,m*a(1,.5));return poly(t,0,w-t,0,w-t,h-d,w,h-d,w/2,h,0,h-d,t,h-d);},
  upArrow:(w,h,a,m)=>{const t=w*(1-a(0,.5))/2,d=Math.min(h,m*a(1,.5));return poly(t,h,t,d,0,d,w/2,0,w,d,w-t,d,w-t,h);},
  leftRightArrow:(w,h,a,m)=>{const t=h*(1-a(0,.5))/2,d=Math.min(w/2,m*a(1,.5));return poly(0,h/2,d,0,d,t,w-d,t,w-d,0,w,h/2,w-d,h,w-d,h-t,d,h-t,d,h);},
  upDownArrow:(w,h,a,m)=>{const t=w*(1-a(0,.5))/2,d=Math.min(h/2,m*a(1,.5));return poly(w/2,0,w,d,w-t,d,w-t,h-d,w,h-d,w/2,h,0,h-d,t,h-d,t,d,0,d);},
  notchedRightArrow:(w,h,a,m)=>{const t=h*(1-a(0,.5))/2,d=m*a(1,.5),n=d*(h-2*t)/h;return poly(0,t,w-d,t,w-d,0,w,h/2,w-d,h,w-d,h-t,0,h-t,n,h/2);},
  bentArrow:(w,h,a,m)=>{const t=m*a(0,.25),e=m*a(1,.25),d=m*a(2,.25),r=m*a(3,.4375),y=e-t/2;return [['M',0,h],['L',0,y+r],...arc(r,y+r,r,r,180,90),['L',w-d,y],['L',w-d,0],['L',w,e],['L',w-d,2*e],['L',w-d,e+t/2],['L',Math.max(r,t),e+t/2],...arc(Math.max(r,t),y+Math.max(r,t),Math.max(.01,r-t),Math.max(.01,r-t),270,-90),['L',t,h],['Z']];},
  uturnArrow:(w,h,a,m)=>{const t=m*a(0,.25),r=w/2.2;return [['M',0,h],['L',0,r],...arc(r,r,r,r,180,180),['L',2*r,h*.6],['L',w,h*.6],['L',2*r-t/2,h*.8],['L',2*r-2*t,h*.6],['L',2*r-t,h*.6],['L',2*r-t,r],...arc(r,r,r-t,r-t,0,-180),['L',t,h],['Z']];},
  star4:(w,h,a)=>star(4,w,h,a(0,.125)*2),star5:(w,h)=>star(5,w,h,.382),star6:(w,h)=>star(6,w,h,.577),star7:(w,h)=>star(7,w,h,.69),star8:(w,h)=>star(8,w,h,.75),star10:(w,h)=>star(10,w,h,.85),star12:(w,h)=>star(12,w,h,.75),star16:(w,h)=>star(16,w,h,.75),star24:(w,h)=>star(24,w,h,.75),star32:(w,h)=>star(32,w,h,.75),irregularSeal1:(w,h)=>star(12,w,h,.68),irregularSeal2:(w,h)=>star(14,w,h,.66),
  heart:(w,h)=>[['M',w/2,h/4],['C',w*.708,-h/3,w*1.52,h/4,w/2,h],['C',-w*.52,h/4,w*.292,-h/3,w/2,h/4],['Z']],
  donut:(w,h,a,m)=>{const d=m*a(0,.25);return [...ell(0,0,w,h),...ell(d,d,w-2*d,h-2*d)];},noSmoking:(w,h,a,m)=>{const d=m*a(0,.1875);return [...ell(0,0,w,h),...ell(d,d,w-2*d,h-2*d),...poly(w*.2,h*.12,w*.12,h*.2,w*.8,h*.88,w*.88,h*.8)];},
  frame:(w,h,a,m)=>{const d=m*a(0,.125);return [...poly(0,0,w,0,w,h,0,h),...poly(d,d,w-d,d,w-d,h-d,d,h-d)];},halfFrame:(w,h,a,m)=>{const x=m*a(0,.3333),y=m*a(1,.3333);return poly(0,0,w,0,w-y*w/h,x,y,x,y,h-y*h/w,0,h);},corner:(w,h,a,m)=>{const x=m*a(0,.5),y=m*a(1,.5);return poly(0,0,y,0,y,h-x,w,h-x,w,h,0,h);},
  arc:(w,h,a)=>{const s=a(0,-90,1),e=a(1,0,1);return arc(w/2,h/2,w/2,h/2,s,((e-s)%360+360)%360,'M');},
  pie:(w,h,a)=>{const s=a(0,0,1),e=a(1,270,1);return [['M',w/2,h/2],...arc(w/2,h/2,w/2,h/2,s,((e-s)%360+360)%360||360,'L'),['Z']];},chord:(w,h,a)=>{const s=a(0,45,1),e=a(1,270,1);return [...arc(w/2,h/2,w/2,h/2,s,((e-s)%360+360)%360,'M'),['Z']];},
  blockArc:(w,h,a,m)=>{const s=a(0,180,1),e=a(1,0,1),d=m*a(2,.25),q=((e-s)%360+360)%360;return [...arc(w/2,h/2,w/2,h/2,s,q,'M'),...arc(w/2,h/2,w/2-d,h/2-d,s+q,-q,'L'),['Z']];},
  round1Rect:(w,h,a,m)=>rr(w,h,0,m*a(0,.16667),0,0),round2SameRect:(w,h,a,m)=>{const r=m*a(0,.16667),s=m*a(1,0);return rr(w,h,r,r,s,s);},round2DiagRect:(w,h,a,m)=>{const r=m*a(0,.16667),s=m*a(1,0);return rr(w,h,r,s,r,s);},
  snip1Rect:(w,h,a,m)=>{const d=m*a(0,.16667);return poly(0,0,w-d,0,w,d,w,h,0,h);},snip2SameRect:(w,h,a,m)=>{const d=m*a(0,.16667),e=m*a(1,0);return poly(d,0,w-d,0,w,d,w,h-e,w-e,h,e,h,0,h-e,0,d);},snip2DiagRect:(w,h,a,m)=>{const d=m*a(0,0),e=m*a(1,.16667);return poly(d,0,w-e,0,w,e,w,h-d,w-d,h,e,h,0,h-e,0,d);},snipRoundRect:(w,h,a,m)=>{const d=m*a(1,.16667);return poly(0,0,w-d,0,w,d,w,h,0,h);},
  plaque:(w,h,a,m)=>{const r=m*a(0,.16667);return [['M',0,r],...arc(0,0,r,r,90,-90),['L',w-r,0],...arc(w,0,r,r,180,-90),['L',w,h-r],...arc(w,h,r,r,270,-90),['L',r,h],...arc(0,h,r,r,0,-90),['Z']];},
  foldedCorner:(w,h,a,m)=>{const d=m*a(0,.16667);return [...poly(0,0,w,0,w,h-d,w-d,h,0,h),['M',w-d,h],['L',w-d*.8,h-d*.8],['L',w,h-d]];},
  can:(w,h,a,m)=>{const d=m*a(0,.25)/2;return [['M',0,d],...arc(w/2,d,w/2,d,180,180),['L',w,h-d],...arc(w/2,h-d,w/2,d,0,180),['Z'],...arc(w/2,d,w/2,d,180,-180,'M')];},
  cube:(w,h,a,m)=>{const d=m*a(0,.25);return [...poly(0,d,d,0,w,0,w,h-d,w-d,h,0,h),['M',0,d],['L',w-d,d],['L',w,0],['M',w-d,d],['L',w-d,h]];},bevel:(w,h,a,m)=>{const d=m*a(0,.125);return [...poly(0,0,w,0,w,h,0,h),['M',d,d],['L',w-d,d],['L',w-d,h-d],['L',d,h-d],['L',d,d]];},
  line:(w,h)=>[['M',0,0],['L',w,h]],
  bentConnector2:(w,h)=>[['M',0,0],['L',w,0],['L',w,h]],bentConnector3:(w,h,a)=>{const x=w*a(0,.5);return [['M',0,0],['L',x,0],['L',x,h],['L',w,h]];},bentConnector4:(w,h,a)=>{const x=w*a(0,.5),y=h*a(1,.5);return [['M',0,0],['L',x,0],['L',x,y],['L',w,y],['L',w,h]];},bentConnector5:(w,h,a)=>{const x=w*a(0,.5),y=h*a(1,.5),z=w*a(2,.5);return [['M',0,0],['L',x,0],['L',x,y],['L',z,y],['L',z,h],['L',w,h]];},
  curvedConnector2:(w,h)=>[['M',0,0],['C',w/2,0,w,h/2,w,h]],curvedConnector3:(w,h,a)=>{const x=w*a(0,.5);return [['M',0,0],['C',x/2,0,x,h/4,x,h/2],['C',x,h*.75,(w+x)/2,h,w,h]];},curvedConnector4:(w,h)=>[['M',0,0],['C',w/2,0,w/2,h,w,h]],curvedConnector5:(w,h)=>[['M',0,0],['C',w/2,0,w/2,h,w,h]],
  leftBracket:(w,h,a,m)=>{const r=Math.min(h/2,m*a(0,.08333));return [...arc(w,h-r,w,r,90,90,'M'),['L',0,r],...arc(w,r,w,r,180,90)];},rightBracket:(w,h,a,m)=>{const r=Math.min(h/2,m*a(0,.08333));return [...arc(0,r,w,r,270,90,'M'),['L',w,h-r],...arc(0,h-r,w,r,0,90)];},bracketPair:(w,h,a,m)=>{const r=m*a(0,.16667);return [...arc(r,h-r,r,r,90,90,'M'),['L',0,r],...arc(r,r,r,r,180,90),...arc(w-r,r,r,r,270,90,'M'),['L',w,h-r],...arc(w-r,h-r,r,r,0,90)];},
  leftBrace:(w,h,a,m)=>{const r=Math.min(h/4,m*a(0,.08333)),y=h*a(1,.5);return [...arc(w,h-r,w/2,r,90,90,'M'),['L',w/2,y+r],...arc(0,y+r,w/2,r,0,-90),...arc(0,y-r,w/2,r,90,-90),['L',w/2,r],...arc(w,r,w/2,r,180,90)];},
  rightBrace:(w,h,a,m)=>{const r=Math.min(h/4,m*a(0,.08333)),y=h*a(1,.5);return [...arc(0,r,w/2,r,270,90,'M'),['L',w/2,y-r],...arc(w,y-r,w/2,r,180,-90),...arc(w,y+r,w/2,r,270,-90),['L',w/2,h-r],...arc(0,h-r,w/2,r,0,90)];},
  bracePair:(w,h,a,m)=>{const q=G.leftBrace(m*.16,h,()=>.5,m*2),r=G.rightBrace(m*.16,h,()=>.5,m*2).map(c=>c.map((v,i)=>i%2&&i?v+w-m*.16:v));return [...q,...r];},
  sun:(w,h)=>{const o=[...ell(w*.25,h*.25,w*.5,h*.5)];for(let i=0;i<8;i++){const t=i*Math.PI/4,p=(r,d)=>[w/2+w*r*Math.cos(t+d),h/2+h*r*Math.sin(t+d)];o.push(...poly(...p(.5,0),...p(.32,.22),...p(.32,-.22)));}return o;},
  moon:(w,h,a)=>{const x=w*a(0,.5);return [['M',w,0],...arc(w,h/2,w,h/2,270,-180),['C',x+(w-x)*.3,h*.8,x+(w-x)*.3,h*.2,w,0],['Z']];},
  lightningBolt:(w,h)=>poly(w*.392,0,w*.594,h*.281,w*.512,h*.316,w*.768,h*.557,w*.673,h*.593,w,h,w*.463,h*.688,w*.562,h*.639,w*.233,h*.446,w*.355,h*.389,0,h*.18),
  teardrop:(w,h)=>[...arc(w/2,h/2,w/2,h/2,0,270,'M'),['C',w*.75,0,w*.9,0,w,0],['C',w,h*.1,w,h*.25,w,h/2],['Z']],
  cloud:(w,h)=>[['M',w*.1,h*.63],['C',-w*.05,h*.55,-w*.02,h*.3,w*.12,h*.3],['C',w*.1,h*.1,w*.3,h*.02,w*.38,h*.13],['C',w*.45,-h*.02,w*.6,-h*.02,w*.66,h*.09],['C',w*.76,-h*.02,w*.92,h*.06,w*.9,h*.27],['C',w*1.04,h*.33,w*1.03,h*.58,w*.92,h*.62],['C',w*.94,h*.83,w*.8,h*.9,w*.7,h*.83],['C',w*.63,h*1.03,w*.45,h*1.03,w*.4,h*.89],['C',w*.27,h*.98,w*.13,h*.88,w*.14,h*.78],['C',w*.03,h*.79,w*.02,h*.67,w*.1,h*.63],['Z']],
  wave:(w,h,a)=>{const d=h*a(0,.125);return [['M',0,d],['C',w/3,-d,w*2/3,d*3,w,d],['L',w,h-d],['C',w*2/3,h+d,w/3,h-3*d,0,h-d],['Z']];},
  ribbon2:(w,h)=>poly(0,h*.17,w*.25,h*.17,w*.25,0,w*.75,0,w*.75,h*.17,w,h*.17,w*.88,h*.58,w,h,w*.62,h,w*.62,h*.83,w*.38,h*.83,w*.38,h,0,h,w*.12,h*.58),ribbon:(w,h)=>poly(0,0,w*.38,0,w*.38,h*.17,w*.62,h*.17,w*.62,0,w,0,w*.88,h*.42,w,h*.83,w*.75,h*.83,w*.75,h,w*.25,h,w*.25,h*.83,0,h*.83,w*.12,h*.42),
  flowChartTerminator:(w,h)=>{const r=Math.min(w,h)/2;return rr(w,h,r,r,r,r);},flowChartAlternateProcess:(w,h,a,m)=>{const r=m/6;return rr(w,h,r,r,r,r);},flowChartInputOutput:(w,h)=>poly(w*.2,0,w,0,w*.8,h,0,h),flowChartPreparation:(w,h)=>poly(w*.2,0,w*.8,0,w,h/2,w*.8,h,w*.2,h,0,h/2),flowChartManualOperation:(w,h)=>poly(0,0,w,0,w*.8,h,w*.2,h),flowChartManualInput:(w,h)=>poly(0,h*.2,w,0,w,h,0,h),flowChartOffpageConnector:(w,h)=>poly(0,0,w,0,w,h*.8,w/2,h,0,h*.8),flowChartExtract:(w,h)=>poly(w/2,0,w,h,0,h),flowChartMerge:(w,h)=>poly(0,0,w,0,w/2,h),
  flowChartDocument:(w,h)=>[['M',0,0],['L',w,0],['L',w,h*.8],['C',w/2,h*.8,w/2,h*1.1,0,h*.93],['Z']],flowChartDelay:(w,h)=>[['M',0,0],['L',w/2,0],...arc(w/2,h/2,w/2,h/2,270,180),['L',0,h],['Z']],
  flowChartPredefinedProcess:(w,h)=>[...poly(0,0,w,0,w,h,0,h),['M',w/8,0],['L',w/8,h],['M',w*7/8,0],['L',w*7/8,h]],flowChartInternalStorage:(w,h)=>[...poly(0,0,w,0,w,h,0,h),['M',w/8,0],['L',w/8,h],['M',0,h/8],['L',w,h/8]],
  rightArrowCallout:(w,h,a,m)=>{const t=m*a(0,.25),e=m*a(1,.25),d=m*a(2,.25),x=w*a(3,.64977),c=h/2;return poly(0,0,x,0,x,c-t/2,w-d,c-t/2,w-d,c-e,w,c,w-d,c+e,w-d,c+t/2,x,c+t/2,x,h,0,h);},
  leftArrowCallout:(w,h,a,m)=>G.rightArrowCallout(w,h,a,m).map(c=>c.map((v,i)=>i===1?w-v:v)),
  downArrowCallout:(w,h,a,m)=>{const t=m*a(0,.25),e=m*a(1,.25),d=m*a(2,.25),y=h*a(3,.64977),c=w/2;return poly(0,0,w,0,w,y,c+t/2,y,c+t/2,h-d,c+e,h-d,c,h,c-e,h-d,c-t/2,h-d,c-t/2,y,0,y);},
  upArrowCallout:(w,h,a,m)=>G.downArrowCallout(w,h,a,m).map(c=>c.map((v,i)=>i===2?h-v:v)),
  curvedRightArrow:(w,h,a,m)=>{const t=m*a(0,.25),e=m*a(1,.5),d=m*a(2,.25);return [['M',w-d,h-e/2-t/2],['C',0,h-e/2-t/2,0,t*1.1,w,t],['L',w,0],['C',-w*.35,0,-w*.35,h-e/2+t/2,w-d,h-e/2+t/2],['L',w-d,h],['L',w,h-e/2],['L',w-d,h-e],['Z']];},
  curvedLeftArrow:(w,h,a,m)=>G.curvedRightArrow(w,h,a,m).map(c=>c.map((v,i)=>i%2?w-v:v)),
  curvedDownArrow:(w,h,a,m)=>{const q=G.curvedRightArrow(h,w,a,m);return q.map(c=>{const o=[c[0]];for(let i=1;i<c.length;i+=2)o.push(c[i+1],c[i]);return o;});},curvedUpArrow:(w,h,a,m)=>G.curvedDownArrow(w,h,a,m).map(c=>c.map((v,i)=>i&&i%2===0?h-v:v)),
  mathPlus:(w,h,a)=>{const t=Math.min(w,h)*a(0,.2352)/2,x=w*.1325,y=h*.1325,c=w/2,d=h/2;return poly(c-t,y,c+t,y,c+t,d-t,w-x,d-t,w-x,d+t,c+t,d+t,c+t,h-y,c-t,h-y,c-t,d+t,x,d+t,x,d-t,c-t,d-t);},mathMinus:(w,h,a)=>{const t=h*a(0,.2352)/2;return poly(w*.1325,h/2-t,w*.8675,h/2-t,w*.8675,h/2+t,w*.1325,h/2+t);},mathEqual:(w,h)=>[...poly(w*.13,h*.21,w*.87,h*.21,w*.87,h*.44,w*.13,h*.44),...poly(w*.13,h*.56,w*.87,h*.56,w*.87,h*.79,w*.13,h*.79)],mathMultiply:(w,h)=>{const s=Math.min(w,h)*.08;return poly(w*.24,h*.24+s,w*.24+s,h*.24,w/2,h/2-s,w*.76-s,h*.24,w*.76,h*.24+s,w/2+s,h/2,w*.76,h*.76-s,w*.76-s,h*.76,w/2,h/2+s,w*.24+s,h*.76,w*.24,h*.76-s,w/2-s,h/2);}
};
G.flowChartProcess=G.rect;G.flowChartDecision=G.diamond;G.flowChartConnector=G.ellipse;G.flowChartOr=G.flowChartSummingJunction=G.ellipse;G.straightConnector1=G.line;G.flowChartPunchedTape=G.wave;G.doubleWave=G.wave;G.flowChartMagneticDisk=G.can;G.flowChartOnlineStorage=G.rect;G.smileyFace=(w,h)=>[...ell(0,0,w,h),...arc(w/2,h*.5,w*.28,h*.28,20,140,'M'),...ell(w*.31,h*.33,w*.08,h*.08),...ell(w*.61,h*.33,w*.08,h*.08)];
const OPEN=/^(line|straightConnector1|bentConnector\d|curvedConnector\d|arc|leftBracket|rightBracket|bracketPair|leftBrace|rightBrace|bracePair)$/;
/* bulles : la pointe est donnée par rapport au centre */
function callout(k,w,h,a){const x=w/2+w*a(0,-.20833),y=h/2+h*a(1,.625);
  if(k==='wedgeEllipseCallout'){const t=Math.atan2((y-h/2)/h,(x-w/2)/w)*180/Math.PI;return [['M',x,y],...arc(w/2,h/2,w/2,h/2,t+11,338,'L'),['Z']];}
  if(k==='cloudCallout')return [...G.cloud(w,h),...ell(x-w*.03,y-h*.03,w*.06,h*.06),...ell((x+w/2)/2+(x-w/2)*.28-w*.04,(y+h/2)/2+(y-h/2)*.28-h*.04,w*.08,h*.08)];
  const dx=(x-w/2)/w,dy=(y-h/2)/h,o=[];const s=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):dy>0?'b':'t',p=(dx>0)?[7/12,10/12]:[2/12,5/12],q=(dy>0)?[7/12,10/12]:[2/12,5/12];
  o.push(0,0);if(s==='t')o.push(w*p[0],0,x,y,w*p[1],0);o.push(w,0);if(s==='r')o.push(w,h*q[0],x,y,w,h*q[1]);o.push(w,h);if(s==='b')o.push(w*p[1],h,x,y,w*p[0],h);o.push(0,h);if(s==='l')o.push(0,h*q[1],x,y,0,h*q[0]);return poly(...o);}
/* → {P:[{c:chemin, f:rempli?, s:trait?}], t:[gauche, haut, droite, bas] = marges du texte} */
function geom(sp,w,h){
  const cg=kid(sp,'custGeom');if(cg){const r=custom(cg,w,h);if(r)return r;}
  const pg=kid(sp,'prstGeom'),k=at(pg,'prst')||'rect',av={};kids(kid(pg,'avLst'),'gd').forEach((g,i)=>{const m=(at(g,'fmla')||'').match(/val\s+(-?\d+)/);if(m){av[i]=+m[1];const n=(at(g,'name')||'').match(/(\d)$/);if(n)av['n'+n[1]]=+m[1];}});
  const a=(i,d,ang)=>{const v=av['n'+(i+1)]??av[i];return v==null?d:ang?v/6e4:v/1e5;},m=Math.min(w,h);let c;
  if(/Callout$/.test(k)&&/^(wedge|cloud)/.test(k))c=callout(k,w,h,a);else c=(G[k]||G.rect)(w,h,a,m);
  let t=[0,0,0,0];const e=(x,y)=>[w*x,h*y,w*x,h*y];
  if(/^(ellipse|flowChartConnector|wedgeEllipseCallout|cloud|cloudCallout|flowChartOr)$/.test(k))t=e(.1464,.1464);else if(k==='diamond'||k==='flowChartDecision')t=e(.25,.25);else if(k==='triangle')t=[w*.25,h*.5,w*.25,0];else if(k==='roundRect'){const r=m*Math.min(.5,a(0,.16667))*.29289;t=[r,r,r,r];}
  else if(k==='homePlate')t=[0,0,m*a(0,.5)/2,0];else if(k==='chevron')t=[m*a(0,.5),0,m*a(0,.5),0];else if(/^(right|left)Arrow$/.test(k)){const q=h*(1-a(0,.5))/2;t=[0,q,0,q];}else if(/^(up|down)Arrow$/.test(k)){const q=w*(1-a(0,.5))/2;t=[q,0,q,0];}else if(k==='hexagon')t=e(.12,.12);
  else if(k==='rightArrowCallout')t=[0,0,w*(1-a(3,.64977)),0];else if(k==='leftArrowCallout')t=[w*(1-a(3,.64977)),0,0,0];else if(k==='downArrowCallout')t=[0,0,0,h*(1-a(3,.64977))];else if(k==='upArrowCallout')t=[0,h*(1-a(3,.64977)),0,0];else if(k==='can')t=[0,m*a(0,.25),0,0];else if(/^flowChartTerminator$/.test(k))t=e(.05,.1);
  return {P:[{c,f:!OPEN.test(k),s:true}],t,k};
}
function custom(cg,w,h){
  const V={},P=[];
  for(const p of kids(kid(cg,'pathLst'),'path')){
    const pw=num(p,'w',0),ph=num(p,'h',0),sx=pw?w/pw:1/12700,sy=ph?h/ph:1/12700,Wd=pw||w*12700,Hd=ph||h*12700;
    /* petites formules des formes libres */
    Object.assign(V,{w:Wd,h:Hd,l:0,t:0,r:Wd,b:Hd,hc:Wd/2,vc:Hd/2,wd2:Wd/2,hd2:Hd/2,ss:Math.min(Wd,Hd),ls:Math.max(Wd,Hd),cd4:54e5,cd2:108e5,cd8:27e5,'3cd4':162e5});for(let i=3;i<13;i++){V['wd'+i]=Wd/i;V['hd'+i]=Hd/i;}
    const v=s=>s in V?V[s]:parseFloat(s)||0,T=a=>Math.sin(a/6e4*Math.PI/180),Cs=a=>Math.cos(a/6e4*Math.PI/180);
    for(const g of [...kids(kid(cg,'avLst'),'gd'),...kids(kid(cg,'gdLst'),'gd')]){const [o,x,y,q]=(at(g,'fmla')||'').trim().split(/\s+/),a=v(x),b=v(y),c=v(q);
      V[at(g,'name')]=o==='val'?a:o==='*/'?a*b/(c||1):o==='+-'?a+b-c:o==='+/'?(a+b)/(c||1):o==='?:'?(a>0?b:c):o==='abs'?Math.abs(a):o==='max'?Math.max(a,b):o==='min'?Math.min(a,b):o==='mod'?Math.hypot(a,b,c):o==='pin'?Math.max(a,Math.min(c,b)):o==='sqrt'?Math.sqrt(a):o==='sin'?a*T(b):o==='cos'?a*Cs(b):o==='tan'?a*T(b)/Cs(b):o==='at2'?Math.atan2(b,a)*180/Math.PI*6e4:0;}
    const c=[];let X=0,Y=0;const pt=n=>[v(at(n,'x'))*sx,v(at(n,'y'))*sy];
    for(const s of p.children){const q=kids(s,'pt').map(pt),k=s.localName;
      if(k==='moveTo'&&q[0]){c.push(['M',...q[0]]);[X,Y]=q[0];}else if(k==='lnTo'&&q[0]){c.push(['L',...q[0]]);[X,Y]=q[0];}else if(k==='cubicBezTo'&&q[2]){c.push(['C',...q[0],...q[1],...q[2]]);[X,Y]=q[2];}
      else if(k==='quadBezTo'&&q[1]){const [a,b]=q;c.push(['C',X+(a[0]-X)*2/3,Y+(a[1]-Y)*2/3,b[0]+(a[0]-b[0])*2/3,b[1]+(a[1]-b[1])*2/3,...b]);[X,Y]=b;}
      else if(k==='arcTo'){const rx=v(at(s,'wR'))*sx,ry=v(at(s,'hR'))*sy,a0=v(at(s,'stAng'))/6e4,sw=v(at(s,'swAng'))/6e4;if(rx>0&&ry>0){const A=arc(X-rx*Math.cos(a0*Math.PI/180),Y-ry*Math.sin(a0*Math.PI/180),rx,ry,a0,sw);c.push(...A);const l=A[A.length-1];X=l[5];Y=l[6];}}
      else if(k==='close')c.push(['Z']);}
    if(c.length)P.push({c,f:at(p,'fill')!=='none',s:!/^(0|false)$/.test(at(p,'stroke')||'1')});
  }
  if(!P.length)return null;const r=kid(cg,'rect');return {P,t:[0,0,0,0],k:'cust'};
}

/* ═════════ 4. Images ═════════ */
const deflate=async u=>{if(!W.CompressionStream)return null;return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());};
const sniff=(u,p)=>u[0]===0xff&&u[1]===0xd8?'jpg':u[0]===0x89&&u[1]===0x50?'png':u[0]===0x47&&u[1]===0x49?'gif':u[0]===0x42&&u[1]===0x4d?'bmp':(u[0]===0x49&&u[1]===0x49&&u[2]===0x2a)||(u[0]===0x4d&&u[1]===0x4d&&u[3]===0x2a)?'tif':u[0]===0x49&&u[1]===0x49&&u[2]===0xbc?'wdp':u[0]===0x52&&u[8]===0x57?'webp':u[0]===1&&u[1]===0&&u[40]===0x20&&u[41]===0x45?'emf':(u[0]===0xd7&&u[1]===0xcd)||((u[0]===1||u[0]===2)&&u[1]===0&&u[2]===9)?'wmf':u[0]===0x1f&&u[1]===0x8b?'gz':/<svg|<\?xml/i.test(String.fromCharCode(...u.slice(0,300)))?'svg':(p||'').split('.').pop().toLowerCase();
class Img{
  constructor(u,p){this.u=u;this.k=sniff(u,p);this.w=this.h=0;this.need=0;const d=new DataView(u.buffer,u.byteOffset,u.byteLength);
    try{if(this.k==='png'){this.w=d.getUint32(16);this.h=d.getUint32(20);}else if(this.k==='jpg'){let i=2;while(i<u.length){if(u[i]!==0xff){i++;continue;}const m=u[i+1];if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc){this.h=d.getUint16(i+5);this.w=d.getUint16(i+7);this.n=u[i+9];break;}if(m===0xff||(m>=0xd0&&m<=0xd9)||m===1){i+=m===0xff?1:2;continue;}i+=2+d.getUint16(i+2);}}
      else if(this.k==='gif'){this.w=d.getUint16(6,true);this.h=d.getUint16(8,true);}}catch(e){}}
  /* image → canevas (formats que le navigateur ne lit pas : TIFF, EMF, WMF, avec une petite bibliothèque) */
  async canvas(max){
    if(this.k==='tif')return this.tif();if(this.k==='emf'||this.k==='wmf')return this.meta();
    const ty={jpg:'jpeg',svg:'svg+xml'}[this.k]||this.k,b=new Blob([this.u],{type:'image/'+ty});let s,w,h;
    if(this.k==='svg'){const u=URL.createObjectURL(b);try{s=new Image();s.src=u;await s.decode();w=s.naturalWidth||300;h=s.naturalHeight||300;const q=Math.max(1,(max||1200)/w);w*=q;h*=q;}finally{setTimeout(()=>URL.revokeObjectURL(u),5000);}}
    else{s=await createImageBitmap(b,{imageOrientation:'none'}).catch(()=>createImageBitmap(b));w=s.width;h=s.height;if(max&&w>max){h*=max/w;w=max;}}
    const c=D.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);if(s.close)s.close();return c;}
  async tif(){const p=await lib('https://cdn.jsdelivr.net/npm/pako@2.1.0/dist/pako.min.js',()=>W.pako).catch(()=>null),U=await lib('https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js',()=>W.UTIF),b=this.u.buffer.slice(this.u.byteOffset,this.u.byteOffset+this.u.byteLength),I=U.decode(b);let q=I[0];for(const i of I)if((i.t256&&i.t256[0]||0)>(q.t256&&q.t256[0]||0))q=i;U.decodeImage(b,q);const r=U.toRGBA8(q),c=D.createElement('canvas');c.width=q.width;c.height=q.height;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.buffer),q.width,q.height),0,0);return c;}
  async meta(){const E=this.k==='emf',L=await lib(`https://cdn.jsdelivr.net/npm/rtf.js@3.0.9/dist/${E?'EMFJS':'WMFJS'}.bundle.min.js`,()=>W[E?'EMFJS':'WMFJS']);try{L.loggingEnabled(false);}catch(e){}
    const d=new DataView(this.u.buffer,this.u.byteOffset,this.u.byteLength);let w=600,h=400,X=600,Y=400;
    if(E){const f=[24,28,32,36].map(o=>d.getInt32(o,true));w=Math.max(1,(f[2]-f[0])/2540*144);h=Math.max(1,(f[3]-f[1])/2540*144);const b=[8,12,16,20].map(o=>d.getInt32(o,true));X=Math.max(1,b[2]-b[0]);Y=Math.max(1,b[3]-b[1]);}else if(this.u[0]===0xd7){const b=[6,8,10,12].map(o=>d.getInt16(o,true)),q=d.getUint16(14,true)||96;w=Math.max(1,(b[2]-b[0])/q*144);h=Math.max(1,(b[3]-b[1])/q*144);X=b[2]-b[0];Y=b[3]-b[1];}
    const s=await new L.Renderer(this.u.buffer.slice(this.u.byteOffset,this.u.byteOffset+this.u.byteLength)).render({width:w+'px',height:h+'px',xExt:X,yExt:Y,mapMode:8}),t=new XMLSerializer().serializeToString(s.tagName?s:s.firstElementChild||s);
    const i=new Img(new TextEncoder().encode(t.replace(/^<svg(?![^>]*xmlns=)/,'<svg xmlns="http://www.w3.org/2000/svg"')),'x.svg');return i.canvas(Math.min(2400,w*2));}
}

/* ═════════ 5. Relevé de la mise en page ═════════
   Chaque élément peut porter : _r (texte), _bx {bg,bd} (fond et bordures), _sh {P,f,s} (forme), _im {im,…} (image), _g {rot,fh,fv,op} (groupe tourné), _mk (repère : saut de page, ancre…) */
const RG=()=>D.createRange();
function grab(root,FT){
  const O=root.getBoundingClientRect(),ox=O.left,oy=O.top,rg=RG(),marks=[];
  const box=e=>{const r=e.getBoundingClientRect();return {x:(r.left-ox)/K,y:(r.top-oy)/K,w:r.width/K,h:r.height/K};};
  function text(n,p,out){
    const s=n.data,r=p._r;if(!s||!r)return;rg.selectNodeContents(n);const R=[];for(const q of rg.getClientRects()){if(!q.width&&!q.height)continue;const z=R[R.length-1];if(z&&Math.abs(z.top-q.top)<q.height*.5){const l=Math.min(z.left,q.left);z.width=Math.max(z.left+z.width,q.right)-l;z.left=l;}else R.push({left:q.left,top:q.top,width:q.width,height:q.height});}if(!R.length)return;
    const L=[];   /* [début, fin, rectangle] pour chaque ligne */
    if(R.length===1)L.push([0,s.length,R[0]]);
    else{let i=0;for(let k=0;k<R.length&&i<s.length;k++){let a=i+1,b=s.length;const top=R[k].top;
        /* dernière lettre encore sur cette ligne */
        const on=j=>{rg.setStart(n,j-1);rg.setEnd(n,j);const q=rg.getClientRects();return !q.length||q[q.length-1].top<=top+R[k].height*.4;};
        while(a<b){const m=(a+b+1)>>1;if(on(m))a=m;else b=m-1;}
        L.push([i,a,R[k]]);i=a;}}
    for(const [a,b,q] of L){
      const t=s.slice(a,b),tr=t.replace(/[ \t\n]+$/,'');if(!tr){if(r.hl&&t&&q.width)out.push({t:'rect',x:(q.left-ox)/K,y:(q.top-oy)/K,w:q.width/K,h:q.height/K,f:{c:r.hl,a:1}});if(r.u&&q.width)line(out,r,(q.left-ox)/K,q.width/K,(q.top-oy)/K+Math.round(r.f.asc*r.sz*K)/K);continue;}
      const y=(q.top-oy)/K,base=y+Math.round(r.f.asc*r.sz*K)/K;let qw=q.width,ql=q.left;
      if(tr.length!==t.length||L.length>1){rg.setStart(n,a);rg.setEnd(n,a+tr.length);const z=rg.getBoundingClientRect();qw=z.width;ql=z.left;}
      const x=(ql-ox)/K,w=qw/K,lh=r.lh?r.lh(r.f,r.sz):r.f.lh*r.sz,mid=y+q.height/K/2;
      if(r.hl)out.push({t:'rect',x,y,w,h:q.height/K,f:{c:r.hl,a:1},in:1});
      /* morceaux par police ; position exacte demandée au navigateur s'il y en a plusieurs */
      const C=[];let cur=null,i=0;for(const ch of tr){const c=ch.codePointAt(0);if(c!==0x200b&&c!==0xad&&c!==0xfeff&&c!==0x200d||(c===0x200d&&cur&&!cur.F)){let F=FT.pick(r.f,c);if(c===0x20||c===0xa0)F=cur?cur.F:F;if(c>=0xfe00&&c<=0xfe0f)F=cur?cur.F:F;if(!cur||cur.F!==F)C.push(cur={F,s:'',i});cur.s+=ch;}i+=ch.length;}
      C.forEach((c,j)=>{let X=x,Wd=w;if(C.length>1){rg.setStart(n,a+c.i);rg.setEnd(n,a+(j+1<C.length?C[j+1].i:tr.length));const z=rg.getBoundingClientRect();X=(z.left-ox)/K;Wd=z.width/K;}
        out.push({t:'text',sn:p,x:X,b:base,w:Wd,y,h:q.height/K,lt:mid-lh/2,lb:mid+lh/2,s:c.s,F:c.F,r,sp:j===C.length-1&&t.length>tr.length});});
      if(r.u||r.st)line(out,r,x,w,base);
      if(r.uri)out.push({t:'link',x,y,w,h:q.height/K,uri:r.uri});
    }
  }
  function line(out,r,x,w,b){const c={c:r.uc||r.c,a:r.a==null?1:r.a},t=r.f.ut*r.sz;if(r.u){const y=b-r.f.up*r.sz;out.push({t:'rect',x,y:y-t/2,w,h:t,f:c,in:1});if(r.u==='double')out.push({t:'rect',x,y:y+t,w,h:t,f:c,in:1});}if(r.st)out.push({t:'rect',x,y:b-r.f.asc*r.sz*.29-t/2,w,h:t,f:c,in:1});}
  function walk(n,out){
    for(let c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){if(n._r)text(c,n,out);continue;}if(c.nodeType!==1||c._no)continue;
      if(c._mk)marks.push(Object.assign(box(c),{m:c._mk,e:c}));
      if(c._g){const b=box(c),G0=c._g,q=[];one(c,q,b);walk(c,q);if(q.length)out.push({t:'g',x:b.x,y:b.y,w:b.w,h:b.h,cx:b.x+b.w/2,cy:b.y+b.h/2,rot:G0.rot||0,fh:G0.fh,fv:G0.fv,q});continue;}
      one(c,out);walk(c,out);
      if(c._af){c._af(out,box(c));}
    }}
  function one(c,out,b){
    if(c._bx){b=b||box(c);const B=c._bx;if(B.bg&&b.w>0&&b.h>0)out.push({t:'rect',x:b.x,y:b.y,w:b.w,h:b.h,f:typeof B.bg==='string'?{c:B.bg,a:1}:B.bg});
      if(B.bd)for(const [k,s] of Object.entries(B.bd))if(s&&s.w>0)out.push({t:'edge',k,x:k==='r'?b.x+b.w:b.x,y:k==='b'?b.y+b.h:b.y,w:k==='t'||k==='b'?b.w:0,h:k==='l'||k==='r'?b.h:0,s,late:1});}
    if(c._sh){b=b||box(c);out.push({t:'path',x:b.x,y:b.y,w:b.w,h:b.h,P:c._sh.P,f:c._sh.f,s:c._sh.s});}
    if(c._im){b=b||box(c);out.push(Object.assign({t:'img',x:b.x,y:b.y,w:b.w,h:b.h},c._im));}
    if(c._ld){b=b||box(c);if(c._ld.ch)out.push({t:'lead',x:b.x,y:b.y,w:b.w,h:b.h,b:b.y+b.h,r:c._ld.r,ch:c._ld.ch});if(c._ld.r.u||c._ld.r.st)line(out,c._ld.r,b.x,b.w,b.y+b.h);}
  }
  const out=[];one(root,out);walk(root,out);
  /* les bordures par-dessus les fonds des cases voisines */
  return {it:out,marks,w:O.width/K,h:O.height/K};
}

/* ═════════ 6. Écriture du PDF ═════════ */
const N=v=>{const s=(+v).toFixed(3);return s.indexOf('.')<0?s:s.replace(/\.?0+$/,'')||'0';};
const RGB=c=>hx(c).map(v=>N(v/255)).join(' ');
class Pdf{
  static async make(FT){const PL=await W._k96.pdfLib(),P=new Pdf();P.PL=PL;P.doc=await PL.PDFDocument.create();P.doc.registerFontkit(await fontkit());P.c=P.doc.context;P.FT=FT;P.fo=new Map();P.gs=new Map();P.im=new Map();P.L=[];P.txt=0;return P;}
  /* page : liste de calques {it, dx, dy, cut:[haut, bas], s (resserrement), at} dans l'ordre de dessin */
  page(w,h,layers){this.L.push({w,h,layers});for(const l of layers)this.need(l.it);}
  need(it){for(const i of it){if(i.t==='g')this.need(i.q);else if(i.t==='img'&&i.im)i.im.need=Math.max(i.im.need,i.w/Math.max(.05,1-(i.cr?i.cr[0]+i.cr[2]:0)));else if(i.t==='path'&&i.f&&i.f.im)i.f.im.need=Math.max(i.f.im.need,i.w/Math.max(.05,1-(i.f.cr?i.f.cr[0]+i.f.cr[2]:0)));}}
  async font(F){let f=this.fo.get(F);if(!f){f={p:await this.doc.embedFont(F.buf,{subset:true,features:{liga:false,clig:false,calt:false,kern:false,dlig:false}}),n:'F'+this.fo.size};this.fo.set(F,f);}return f;}
  state(a){const k=a.toFixed(3);let g=this.gs.get(k);if(!g){g={n:'G'+this.gs.size,ref:this.c.register(this.c.obj({Type:'ExtGState',ca:+k,CA:+k}))};this.gs.set(k,g);}return g;}
  async xobj(im,fx){
    const key=im;let M=this.im.get(key);if(!M)this.im.set(key,M={});const kk=fx||'n';if(M[kk]!==undefined)return M[kk];
    let r=null;try{r=await this.embed(im,fx);}catch(e){console.warn('[convertir] image',im.k,e);this.bad=(this.bad||0)+1;}
    return M[kk]=r&&{n:'I'+(this.ni=(this.ni||0)+1),ref:r};}
  async embed(im,fx){
    const c=this.c,u=im.u,max=Math.max(64,Math.round(im.need/72*230)),big=im.w>max*1.35&&u.length>12e4;
    const mk=(b,d)=>c.register(c.stream(b,Object.assign({Type:'XObject',Subtype:'Image',BitsPerComponent:8},d)));
    if(!fx&&!big){
      if(im.k==='jpg'&&im.w&&(im.n===1||im.n===3))return mk(u,{Width:im.w,Height:im.h,ColorSpace:im.n===1?'DeviceGray':'DeviceRGB',Filter:'DCTDecode'});
      if(im.k==='png'){const d=new DataView(u.buffer,u.byteOffset,u.byteLength),bits=u[24],ct=u[25],il=u[28];let i=8,pal=null,tr=false;const I=[];
        while(i<u.length-8){const n=d.getUint32(i),t=String.fromCharCode(u[i+4],u[i+5],u[i+6],u[i+7]);if(t==='IDAT')I.push(u.subarray(i+8,i+8+n));else if(t==='PLTE')pal=u.subarray(i+8,i+8+n);else if(t==='tRNS')tr=true;i+=12+n;}
        if(!il&&!tr&&(ct===0||ct===2||(ct===3&&pal))&&I.length){const L=I.reduce((a,x)=>a+x.length,0),b=new Uint8Array(L);let o=0;I.forEach(x=>{b.set(x,o);o+=x.length;});
          const cs=ct===0?'DeviceGray':ct===2?'DeviceRGB':[this.PL.PDFName.of('Indexed'),this.PL.PDFName.of('DeviceRGB'),pal.length/3-1,this.PL.PDFHexString.of([...pal].map(v=>v.toString(16).padStart(2,'0')).join(''))];
          return mk(b,{Width:im.w,Height:im.h,ColorSpace:cs,BitsPerComponent:bits,Filter:'FlateDecode',DecodeParms:{Predictor:15,Colors:ct===2?3:1,BitsPerComponent:bits,Columns:im.w}});}}
    }
    const cv=await im.canvas(big||im.k==='svg'?max:0),x=cv.getContext('2d',{willReadFrequently:true}),w=cv.width,h=cv.height,p=x.getImageData(0,0,w,h),q=p.data;if(!im.w){im.w=w;im.h=h;}
    let al=false;for(let i=3;i<q.length;i+=4)if(q[i]!==255){al=true;break;}
    if(fx==='gray')for(let i=0;i<q.length;i+=4)q[i]=q[i+1]=q[i+2]=q[i]*.3+q[i+1]*.59+q[i+2]*.11;
    if(!al&&(im.k==='jpg'||w*h>4e5)){if(fx)x.putImageData(p,0,0);const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));cv.width=cv.height=0;return mk(new Uint8Array(await b.arrayBuffer()),{Width:w,Height:h,ColorSpace:'DeviceRGB',Filter:'DCTDecode'});}
    const rgb=new Uint8Array(w*h*3),a=al?new Uint8Array(w*h):null;for(let i=0,j=0,k=0;i<q.length;i+=4,j+=3,k++){rgb[j]=q[i];rgb[j+1]=q[i+1];rgb[j+2]=q[i+2];if(a)a[k]=q[i+3];}cv.width=cv.height=0;
    const fl=async(b,d)=>{const z=await deflate(b);return z?mk(z,Object.assign(d,{Filter:'FlateDecode'})):c.register(c.flateStream(b,Object.assign({Type:'XObject',Subtype:'Image',BitsPerComponent:8},d)));};
    const d={Width:w,Height:h,ColorSpace:'DeviceRGB'};if(a)d.SMask=await fl(a,{Width:w,Height:h,ColorSpace:'DeviceGray'});return fl(rgb,d);
  }
  shade(f,w,h){const c=this.c,S=f.g.s.map(s=>s.slice());if(S[0][0]>0)S.unshift([0,S[0][1]]);if(S[S.length-1][0]<1)S.push([1,S[S.length-1][1]]);const fn=(a,b)=>({FunctionType:2,Domain:[0,1],C0:hx(a[1]).map(v=>v/255),C1:hx(b[1]).map(v=>v/255),N:1}),F=S.length===2?fn(S[0],S[1]):{FunctionType:3,Domain:[0,1],Functions:S.slice(1).map((s,i)=>c.obj(fn(S[i],s))),Bounds:S.slice(1,-1).map(s=>s[0]),Encode:S.slice(1).flatMap(()=>[0,1])};
    let C,ty=2;if(f.g.rad){ty=3;const x=w*f.g.rad[0],y=h*f.g.rad[1];C=[x,y,0,x,y,Math.max(Math.hypot(x,y),Math.hypot(w-x,y),Math.hypot(x,h-y),Math.hypot(w-x,h-y))];}else{const a=f.g.ang*Math.PI/180,l=(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2,x=Math.cos(a)*l,y=Math.sin(a)*l;C=[w/2-x,h/2-y,w/2+x,h/2+y];}
    return {n:'S'+(this.ns=(this.ns||0)+1),ref:c.register(c.obj({ShadingType:ty,ColorSpace:'DeviceRGB',Coords:C,Function:c.obj(F),Extend:[true,true]}))};}
  async save(meta,prog){
    const {PDFName,PDFString}=this.PL,c=this.c;let k=0;
    for(const pg of this.L){
      const S={Font:{},XObject:{},ExtGState:{},Shading:{}},o=[],An=[];this.R=S;this.o=o;this.An=An;this.H=pg.h;
      o.push(`1 0 0 -1 0 ${N(pg.h)} cm`);
      for(const l of pg.layers){o.push('q');if(l.clip)o.push(`${l.clip.map(N).join(' ')} re W n`);this.pos=l;await this.draw(l.it,l.dx||0,l.dy||0,l);o.push('Q');}
      const p=this.doc.addPage([pg.w,pg.h]),n=p.node,st=o.join('\n'),b=new TextEncoder().encode(st),z=await deflate(b);
      n.set(PDFName.of('Contents'),c.register(z?c.stream(z,{Filter:'FlateDecode'}):c.flateStream(b)));
      const D0={ProcSet:['PDF','Text','ImageC']};for(const q in S)if(Object.keys(S[q]).length)D0[q]=S[q];n.set(PDFName.of('Resources'),c.obj(D0));
      if(An.length)n.set(PDFName.of('Annots'),c.obj(An.map(a=>c.register(c.obj({Type:'Annot',Subtype:'Link',Rect:a.r,Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFString.of(encodeURI(a.u).replace(/%25/g,'%'))}})))));
      pg.ref=p.ref;if(prog)prog(++k/this.L.length);if(k%8===0)await new Promise(r=>setTimeout(r));
    }
    if(meta&&meta.out&&meta.out.length)this.outline(meta.out);
    if(meta&&meta.title)this.doc.setTitle(meta.title);this.doc.setProducer('City Work');this.doc.setCreator('City Work');
    return this.doc.save({useObjectStreams:true});
  }
  outline(T){const {PDFName,PDFHexString}=this.PL,c=this.c,root=c.nextRef();T=T.filter(t=>this.L[t.p]);if(!T.length)return;const n0={ch:[],l:-1,ref:root};const st=[n0];T.forEach(t=>{const o={ch:[],l:t.l,ref:c.nextRef(),t};while(st[st.length-1].l>=t.l)st.pop();const p=st[st.length-1];o.pa=p;p.ch.push(o);st.push(o);});
    const cnt=o=>o.ch.reduce((a,x)=>a+1+cnt(x),0);const wr=o=>{o.ch.forEach((x,i)=>{const d={Title:PDFHexString.fromText(x.t.s.slice(0,200)),Parent:o.ref,Dest:[this.L[x.t.p].ref,PDFName.of('XYZ'),0,this.L[x.t.p].h-x.t.y,0]};if(i)d.Prev=o.ch[i-1].ref;if(i<o.ch.length-1)d.Next=o.ch[i+1].ref;if(x.ch.length){d.First=x.ch[0].ref;d.Last=x.ch[x.ch.length-1].ref;d.Count=cnt(x);}c.assign(x.ref,c.obj(d));wr(x);});};wr(n0);
    c.assign(root,c.obj({Type:'Outlines',First:n0.ch[0].ref,Last:n0.ch[n0.ch.length-1].ref,Count:cnt(n0)}));this.doc.catalog.set(PDFName.of('Outlines'),root);}
  path(P,dx,dy){return P.map(c=>c[0]==='Z'?'h':c.slice(1).map((v,i)=>N(v+(i%2?dy:dx))).join(' ')+' '+(c[0]==='M'?'m':c[0]==='L'?'l':'c')).join(' ');}
  al(a){if(a!=null&&a<.999){const g=this.state(a);this.R.ExtGState[g.n]=g.ref;this.o.push(`/${g.n} gs`);return true;}return false;}
  async put(im,fx,x,y,w,h){const X=await this.xobj(im,fx);if(!X)return false;this.R.XObject[X.n]=X.ref;this.o.push(`q ${N(w)} 0 0 ${N(-h)} ${N(x)} ${N(y+h)} cm /${X.n} Do Q`);return true;}
  async draw(it,dx,dy,l){
    const o=this.o,late=[];
    for(let pass=0;pass<2;pass++)for(const i of pass?late:it){
      if(!pass&&i.late){late.push(i);continue;}
      const X=i.x+dx,Y=i.y+dy;
      if(i.t==='text')await this.text(i,dx,dy);
      else if(i.t==='rect'){if(i.f.c){o.push('q');this.al(i.f.a);o.push(`${RGB(i.f.c)} rg ${N(X)} ${N(Y)} ${N(i.w)} ${N(i.h)} re f Q`);}else await this.shape([{c:G.rect(i.w,i.h),f:1}],i.f,null,X,Y,i.w,i.h);}
      else if(i.t==='edge')this.edge(i,X,Y);
      else if(i.t==='path')await this.shape(i.P,i.f,i.s,X,Y,i.w,i.h);
      else if(i.t==='img')await this.image(i,X,Y);
      else if(i.t==='lead'){const r=i.r,F=this.FT.pick(r.f,i.ch.codePointAt(0));if(F){const a=advOf(F,i.ch.codePointAt(0))*r.sz,n=Math.floor((i.w-1)/a);if(n>0)await this.text({s:i.ch.repeat(n),F,r,x:i.x+i.w-n*a,b:i.b,w:n*a},dx,dy);}}
      else if(i.t==='link'){this.An.push({u:i.uri,r:[X,this.H-Y-i.h,X+i.w,this.H-Y]});}
      else if(i.t==='g'){const a=i.rot*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),sx=i.fh?-1:1,sy=i.fv?-1:1,cx=i.cx+dx,cy=i.cy+dy,A=cs*sx,B=sn*sx,C=-sn*sy,E=cs*sy;
        o.push(`q ${N6(A)} ${N6(B)} ${N6(C)} ${N6(E)} ${N(cx-A*cx-C*cy)} ${N(cy-B*cx-E*cy)} cm`);await this.draw(i.q,dx,dy,l);o.push('Q');}
    }
  }
  edge(i,X,Y){const s=i.s,o=this.o,w=s.w;o.push('q',`${RGB(s.c||'000000')} RG`);const L=(a,b,c,d,q)=>o.push(`${N(q)} w ${N(a)} ${N(b)} m ${N(c)} ${N(d)} l S`),v=i.k==='l'||i.k==='r';
    const e=v?0:w/2;if(s.d==='dot')o.push(`[${N(w)} ${N(w*2)}] 0 d`);else if(s.d==='dash')o.push(`[${N(w*4)} ${N(w*3)}] 0 d`);
    if(s.d==='double'){const q=w/3;if(v){L(X-q,Y,X-q,Y+i.h,q);L(X+q,Y,X+q,Y+i.h,q);}else{L(X,Y-q,X+i.w,Y-q,q);L(X,Y+q,X+i.w,Y+q,q);}}
    else if(v)L(X,Y-w/2,X,Y+i.h+w/2,w);else L(X-e,Y,X+i.w+e,Y,w);o.push('Q');}
  async image(i,X,Y){const o=this.o;if(!i.im)return;o.push('q');this.al(i.a);const c=i.cr;
    if(i.P)o.push(this.path(i.P[0].c,X,Y),'W n');else if(c)o.push(`${N(X)} ${N(Y)} ${N(i.w)} ${N(i.h)} re W n`);
    let ok;if(c&&1-c[0]-c[2]>.01&&1-c[1]-c[3]>.01){const w=i.w/(1-c[0]-c[2]),h=i.h/(1-c[1]-c[3]);ok=await this.put(i.im,i.fx,X-c[0]*w,Y-c[1]*h,w,h);}else ok=await this.put(i.im,i.fx,X,Y,i.w,i.h);
    if(!ok)o.push(`.94 .94 .95 rg .7 .7 .72 RG .5 w ${N(X)} ${N(Y)} ${N(i.w)} ${N(i.h)} re B`);o.push('Q');
    if(i.s)await this.shape(i.P||[{c:G.rect(i.w,i.h),s:1}],null,i.s,X,Y,i.w,i.h);}
  async shape(P,f,s,X,Y,w,h){const o=this.o;
    for(const p of P){const d=this.path(p.c,X,Y),cl=p.c.some(c=>c[0]==='Z')||p.f;
      if(f&&p.f){o.push('q');this.al(f.a);
        if(f.c)o.push(`${RGB(f.c)} rg`,d,'f*');
        else if(f.g){const S=this.shade(f,w,h);this.R.Shading[S.n]=S.ref;o.push(d,'W* n',`1 0 0 1 ${N(X)} ${N(Y)} cm /${S.n} sh`);}
        else if(f.im){o.push(d,'W* n');const im=f.im;if(f.tile){if(!im.w)await this.xobj(im,f.fx);const tw=Math.max(8,(im.w||96)*.75*f.tile.sx),th=Math.max(8,(im.h||96)*.75*f.tile.sy);for(let y=0;y<h&&y<th*60;y+=th)for(let x=0;x<w&&x<tw*60;x+=tw)await this.put(im,f.fx,X+x,Y+y,tw,th);}
          else{const c=f.cr||[0,0,0,0],r=f.fr||[0,0,0,0],x0=X+w*r[0],y0=Y+h*r[1],w0=w*(1-r[0]-r[2]),h0=h*(1-r[1]-r[3]),iw=w0/Math.max(.02,1-c[0]-c[2]),ih=h0/Math.max(.02,1-c[1]-c[3]);await this.put(im,f.fx,x0-c[0]*iw,y0-c[1]*ih,iw,ih);}}
        o.push('Q');}
      if(s&&p.s){o.push('q');this.al(s.a);o.push(`${RGB(s.c)} RG ${N(s.w)} w ${s.cap||0} J 1 j`);if(s.d)o.push(`[${s.d.map(v=>N(v*s.w)).join(' ')}] 0 d`);
        const q=(s.h||s.e)?this.heads(p.c,s,X,Y):null;o.push(q?q.d:d,cl&&p.c[p.c.length-1][0]==='Z'?'s':'S');if(q)o.push('[] 0 d',`${RGB(s.c)} rg`,...q.a);o.push('Q');}
    }}
  heads(c,s,X,Y){   /* pointes de flèche */
    const P=c.map(x=>x.slice()),a=[],k={sm:2,med:3,lg:5};
    const end=(h,p,q)=>{const L=Math.hypot(p[0]-q[0],p[1]-q[1])||1,ux=(p[0]-q[0])/L,uy=(p[1]-q[1])/L,w=Math.max(s.w,1)*k[h.w]/2,l=Math.max(s.w,1)*k[h.l],x=p[0]+X,y=p[1]+Y,pt=(u,v)=>`${N(x-ux*u-uy*v)} ${N(y-uy*u+ux*v)}`;
      if(h.t==='oval'){a.push(this.path(ell(x-w,y-w,2*w,2*w),0,0)+' f');return p;}if(h.t==='diamond'){a.push(`${pt(-l/2,0)} m ${pt(0,w)} l ${pt(l/2,0)} l ${pt(0,-w)} l h f`);return p;}
      if(h.t==='arrow'){a.push(`${pt(l,w)} m ${pt(0,0)} l ${pt(l,-w)} l S`);return p;}
      a.push(h.t==='stealth'?`${pt(0,0)} m ${pt(l,w)} l ${pt(l*.6,0)} l ${pt(l,-w)} l h f`:`${pt(0,0)} m ${pt(l,w)} l ${pt(l,-w)} l h f`);const b=Math.min(l*.6,L*.9);return [p[0]-ux*b,p[1]-uy*b];};
    const pts=i=>P[i].slice(-2),n=P.length-1;if(n<1)return null;
    if(s.h){const p=pts(0),q=P[1][0]==='C'?P[1].slice(1,3):pts(1),r=end(s.h,p,Math.hypot(p[0]-q[0],p[1]-q[1])<.01?pts(1):q);P[0]=['M',...r];}
    if(s.e&&P[n][0]!=='Z'){const p=pts(n),q=P[n][0]==='C'?P[n].slice(3,5):pts(n-1),r=end(s.e,p,Math.hypot(p[0]-q[0],p[1]-q[1])<.01?pts(n-1):q);P[n].splice(-2,2,...r);}
    return {d:this.path(P,X,Y),a};}
  async text(i,dx,dy){
    const r=i.r,o=this.o,X=i.x+dx,Y=i.b+dy;let s=i.s;if(i.sn)i.sn._pt=(i.sn._pt||0)+s.replace(/\s/g,'').length;if(r.c==null)return;
    if(!i.F)return this.raster(i,X,Y);
    const F=i.F,f=await this.font(F);this.R.Font[f.n]=f.p.ref;this.txt+=s.replace(/\s/g,'').length;
    /* largeur naturelle → ce qui manque est réparti sur les espaces (texte justifié) ou sur les lettres */
    let nw=0,sp=0,n=0;for(const ch of s){const c=ch.codePointAt(0);nw+=advOf(F,c)*r.sz;n++;if(c===32||c===160)sp++;}
    const ls=r._ls||0;let ex=i.w-nw-ls*n;if(Math.abs(ex)<.02*n**.5)ex=0;let tc=ls,ws=0;if(sp&&Math.abs(ex)>.05)ws=ex/sp;else if(n>1&&Math.abs(ex)>.3)tc+=ex/n;
    if(i.sp)s+=' ';
    o.push('BT');if(r.a!=null&&r.a<.999)this.al(r.a);
    let mode='';if(r.f.sb)mode=`2 Tr ${N(r.sz*.028)} w ${RGB(r.c)} RG `;
    o.push(`${mode}${RGB(r.c)} rg /${f.n} ${N(r.sz)} Tf ${Math.abs(tc)>.001?N(tc)+' Tc ':''}1 0 ${r.f.si?N(.2):0} -1 ${N(X)} ${N(Y)} Tm`);
    const enc=t=>f.p.encodeText(t).toString();
    if(ws){const k=N(-ws/r.sz*1000);o.push('['+s.split(/(?<=[ \u00a0])/).map((t,j,A)=>enc(t)+(j<A.length-1||/[ \u00a0]$/.test(t)?' '+k:'')).join(' ')+'] TJ');}else o.push(enc(s)+' Tj');
    if(mode)o.push('0 Tr');if(Math.abs(tc)>.001)o.push('0 Tc');o.push('ET');if(r.a!=null&&r.a<.999)this.al(1-1e-9);if(r.a!=null&&r.a<.999){const g=this.state(1);this.R.ExtGState[g.n]=g.ref;o.push(`/${g.n} gs`);}
  }
  /* emoji ou écriture absente des polices : dessiné par le navigateur, posé en image nette */
  async raster(i,X,Y){
    const r=i.r,q=4,h=r.sz*1.5,w=Math.max(i.w,r.sz*.3)+r.sz*.3,k=i.s+'|'+r.sz.toFixed(1)+'|'+r.c+(r.f.b?'b':'');this.ra=this.ra||new Map();let R=this.ra.get(k);this.txt+=i.s.replace(/\s/g,'').length;
    if(R===undefined){const c=D.createElement('canvas');c.width=Math.ceil(w*q);c.height=Math.ceil(h*q);const x=c.getContext('2d',{willReadFrequently:true});x.font=`${r.f.i?'italic ':''}${r.f.b?'bold ':''}${r.sz*q}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;x.fillStyle='#'+r.c;x.fillText(i.s,r.sz*.15*q,r.sz*1.1*q);
      const p=x.getImageData(0,0,c.width,c.height),d=p.data;if(!d.some((v,j)=>j%4===3&&v))R=null;else{const b=await new Promise(z=>c.toBlob(z,'image/png'));R=new Img(new Uint8Array(await b.arrayBuffer()),'x.png');R.need=1e5;}this.ra.set(k,R);}
    if(R)await this.put(R,null,X-r.sz*.15,Y-r.sz*1.1,Math.ceil(w*q)/q,Math.ceil(h*q)/q);
  }
}
const N6=v=>(+v).toFixed(6).replace(/\.?0+$/,'')||'0';

/* tabulations : largeur calculée après la mise en page, rang par rang (une seule mesure du document par rang).
   L = [{e:paragraphe, t:[espaces], P:{tabs:[{p,k,ld}], def, il}, x0:élément qui donne le bord gauche}] */
function tabs(L){
  const rg=RG(),n=L.reduce((a,p)=>Math.max(a,p.t.length),0);
  for(let k=0;k<n;k++){const wr=[];
    for(const p of L){const t=p.t[k];if(!t)continue;const x0=p.x0.getBoundingClientRect(),r=t.getBoundingClientRect(),pos=(r.left-x0.left)/K,P=p.P;let S=P.tabs.filter(s=>s.k!=='clear'&&s.k!=='bar'&&s.p>pos+.05).sort((a,b)=>a.p-b.p)[0];
      if(P.il>pos+.05&&P.hang&&(!S||S.p>P.il))S={p:P.il,k:'left'};
      if(!S)S={p:(Math.floor((pos+.05)/P.def)+1)*P.def,k:'left'};let w=S.p-pos;
      if(S.k!=='left'&&S.k!=='start'&&S.k!=='num'){rg.setStartAfter(t);const nx=p.t[k+1];if(nx)rg.setEndBefore(nx);else rg.setEndAfter(p.e.lastChild);const R=[...rg.getClientRects()].filter(q=>q.width);if(R.length){const y=R[0].top,A=R.filter(q=>Math.abs(q.top-y)<q.height*.6),fw=(Math.max(...A.map(q=>q.right))-Math.min(...A.map(q=>q.left)))/K;w-=S.k==='center'?fw/2:fw;}
        const max=x0.width/K-(P.ir||0);if(S.k!=='center'&&S.p>max+1)w-=S.p-max;}
      wr.push([t,Math.max(.5,w),S]);}
    for(const [t,w,S] of wr){t.style.width=px(w);if(S.ld)t._ld.ch=S.ld==='dot'||S.ld==='middleDot'?'.':S.ld==='hyphen'?'-':S.ld==='underscore'?'_':'';}
  }
}
/* zone cachée, à l'abri des styles du site */
function stage(){const h=el('div','position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none;z-index:-1');h.setAttribute('aria-hidden','true');h.setAttribute('translate','no');D.body.appendChild(h);const s=h.attachShadow({mode:'open'});
  s.append(el('style',null,':host{all:initial}div,span,table,td,tr{box-sizing:border-box}div,td{font-size:0;line-height:0}.st{position:absolute;left:0;top:0;font-kerning:none;font-variant-ligatures:none;font-synthesis:none;text-rendering:optimizeSpeed;-webkit-text-size-adjust:none;text-size-adjust:none;white-space:pre-wrap;overflow-wrap:break-word;word-break:normal;hyphens:manual;color:#000;text-align:left;font-weight:400;font-style:normal;letter-spacing:0}table{border-collapse:collapse;table-layout:fixed;border-spacing:0}td{vertical-align:top;padding:0;text-align:inherit}'));
  return {add(css){const d=el('div',css);d.className='st';s.append(d);return d;},end(){h.remove();}};}

W._kcv={K,px,el,lib,kids,kid,sub,all,at,num,rid,Zip,Fonts,CLASS,runEl,styleRuns,color,scheme,theme,fill,fillNode,stroke,geom,G,Img,grab,Pdf,stage,hx,xh,hsl,rgb,advOf,OPEN,tabs,arc,poly,ell};
})();
