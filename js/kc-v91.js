/* ═══════════════════════════════════════════════════════════════════════════
   kc-v91.js — « Cours ↔ Annales, en mieux » (v91, 1er déc. 2026)
   Dans le lecteur Cours ↔ Annales (cours-annales.js, window._caApi) :
   1. AMBIANCE comme dans le QCM : musique (kc-music.js), sons d'ambiance (kc-ambiance.js), Spotify (#sp-topbar déplacé
      dans l'en-tête), minuteur de lecture, lecture de nuit (pages en sombre).
   2. TRADUCTION : tout le cours et/ou toute l'annale dans n'importe quelle langue (texte traduit posé à la place du texte
      d'origine, mêmes couleurs, surlignages gardés) ; ou seulement une sélection (glisser = sélection bleue → « Traduire »),
      un mot (double-clic, avec les autres sens possibles), une phrase au survol (option). Traduction par paragraphes entiers
      (pas ligne par ligne), lettres abîmées du PDF réparées (« ParEcipación » → « Participación »), Google Traduction ou
      Gemini (clé de l'utilisateur, encore plus juste). Cache IndexedDB « kineplus-v91 ».
   3. MODIFIER LE PDF (comme un éditeur de PDF) : surligner, gras, souligner, barrer, effacer des mots, remplacer un texte,
      écrire, stylo, notes, images (fichier, coller une capture, glisser-déposer, clic droit), agrandir une image ou une zone,
      déplacer / redimensionner, gomme, annuler / rétablir. Rangé dans le projet (P.ed = {course:[…], annale:[…]}).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const API=()=>window._caApi||null;
const VV=()=>{const a=API();return a?a.V:null;};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ───────────── petite base IndexedDB (cache des traductions) ───────────── */
let dbP=null;
function db(){if(!dbP)dbP=new Promise((res,rej)=>{try{const r=indexedDB.open('kineplus-v91',1);r.onupgradeneeded=()=>{r.result.createObjectStore('tr');};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});return dbP;}
async function idbGetMany(keys){try{const d=await db();return await new Promise(res=>{const t=d.transaction('tr'),s=t.objectStore('tr'),out=new Array(keys.length);let n=keys.length;if(!n)res(out);keys.forEach((k,i)=>{const r=s.get(k);r.onsuccess=()=>{out[i]=r.result;if(!--n)res(out);};r.onerror=()=>{if(!--n)res(out);};});});}catch(e){return new Array(keys.length);}}
async function idbPutMany(pairs){try{const d=await db();const t=d.transaction('tr','readwrite'),s=t.objectStore('tr');pairs.forEach(([k,v])=>s.put(v,k));}catch(e){}}

/* ═════════════════════ 0. Le texte des pages (mots, lignes, paragraphes) ═════════════════════ */
/* lettres abîmées par certaines polices (ligature « ti » mal codée) : « ParEcipación », « conHnúa », « ar}culo », « garanMa » */
function fixText(s){
  return String(s||'').replace(/([a-záéíóúüñ])([}])(?=[a-záéíóúüñ])/g,'$1tí')
    .replace(/([a-záéíóúüñ])M(?=[a-záéíóúüñ])/g,'$1tí')
    .replace(/([a-záéíóúüñ])([ECH])(?=[a-záéíóúüñ]{1,})/g,'$1ti')
    .replace(/\b([EC])(empo|enen?|ene|po|pos)\b/g,(m,a,b)=>'ti'+b)
    .replace(/\s+/g,' ').trim();
}
const MC=D.createElement('canvas').getContext('2d');
const BULT=/^([•▪◦●○■□►▶✓✔➢➤→·*❖\-–—o]|\(?\d{1,2}[.)]|[a-h]\))$/;
const TXT=new Map();   /* clé doc:page → {words,lines,blocks} */
const TXTR=new Map();  /* v92 : mêmes données, déjà prêtes (lecture immédiate, sans attendre) */
async function pageText(doc,p){
  const V=VV();if(!V)return null;
  const key=V.P.id+':'+doc+':'+p;if(TXT.has(key))return TXT.get(key);
  const pdf=V.pdf[doc];if(!pdf)return null;
  const prom=(async()=>{
    const page=await pdf.getPage(p),vp=page.getViewport({scale:1}),tc=await page.getTextContent();
    const W=vp.width,H=vp.height,items=[];
    for(const it of tc.items){
      if(!it.str||!it.str.trim())continue;
      const t=pdfjsLib.Util.transform(vp.transform,it.transform),h=Math.hypot(t[2],t[3])||Math.hypot(t[0],t[1])||8;
      if(Math.abs(t[1])>Math.abs(t[0])*.3)continue;   /* texte vertical : ignoré */
      const w=(it.width||0)*(vp.scale||1)||h*it.str.length*.5;
      items.push({s:it.str,x:t[4],y:t[5],w,h,f:(tc.styles[it.fontName]||{}).fontFamily||'sans-serif',fn:it.fontName});
    }
    /* mots, avec une largeur mesurée (proportionnelle) */
    const words=[];
    items.forEach(it=>{
      MC.font=`${Math.round(it.h)}px ${it.f}`;const tot=MC.measureText(it.s).width||1,k=it.w/tot;let x=it.x;
      const parts=it.s.split(/(\s+)/);
      parts.forEach(pt=>{const w=MC.measureText(pt).width*k;if(pt.trim())words.push({t:pt,x0:x/W,y0:(it.y-it.h*.86)/H,x1:(x+w)/W,y1:(it.y+it.h*.24)/H,h:it.h/H,bl:it.y/H,fn:it.fn});x+=w;});
    });
    /* lignes : même hauteur de base (v92 : rangées d'abord, puis coupées aux grands écarts — une puce un peu plus basse reste avec son texte) */
    words.sort((a,b)=>a.bl-b.bl||a.x0-b.x0);
    const rows=[];
    words.forEach(w=>{const r=rows.find(r=>Math.abs(r.bl-w.bl)<r.h*.45);if(r)r.w.push(w);else rows.push({bl:w.bl,h:w.h,w:[w]});});
    const lines=[];
    rows.forEach(r=>{r.w.sort((a,b)=>a.x0-b.x0);let cur=null;
      r.w.forEach(w=>{
        if(cur){const gap=(w.x0-cur.x1)*W,fs=cur.h*H;
          if(gap<fs*2.6||(cur.w.length===1&&BULT.test(cur.w[0].t.trim())&&gap<fs*9)){cur.w.push(w);cur.x1=Math.max(cur.x1,w.x1);cur.y0=Math.min(cur.y0,w.y0);cur.y1=Math.max(cur.y1,w.y1);return;}}
        cur={w:[w],x0:w.x0,x1:w.x1,y0:w.y0,y1:w.y1,bl:w.bl,h:w.h};lines.push(cur);});});
    /* morceaux collés (« transici » + « ó » + « n ») → un seul mot */
    lines.forEach(l=>{l.w.sort((a,b)=>a.x0-b.x0);const m=[];
      l.w.forEach(w=>{const z=m[m.length-1];if(z&&(w.x0-z.x1)*W<Math.max(.6,l.h*H*.12)&&!/[,;:.!?)\]]$/.test(z.t)&&!/^[•▪◦●(\[]/.test(w.t)){z.t+=w.t;z.x1=Math.max(z.x1,w.x1);z.y0=Math.min(z.y0,w.y0);z.y1=Math.max(z.y1,w.y1);}else m.push(Object.assign({},w));});
      l.w=m;l.t=m.map(w=>w.t).join(' ');});
    lines.sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
    /* ordre de lecture des mots (pour la sélection) */
    const flat=[];lines.forEach((l,li)=>l.w.forEach(w=>{w.li=li;w.i=flat.length;flat.push(w);}));
    /* paragraphes : lignes qui se suivent (même colonne, écart normal, même taille) */
    const RXB=/^\s*([•▪◦●○■□►▶✓✔➢➤→\-–—·*❖]|\(?\d{1,2}[.)]|[a-h]\)|o(?=\s))\s+/;
    lines.forEach(l=>{const w0=l.w[0],t0=w0.t.trim(),gap=l.w.length>1?(l.w[1].x0-w0.x1)*W:0,fs=l.h*H;
      l.bul=l.w.length>1&&BULT.test(t0)&&gap>fs*(/^[o\-–—]$/.test(t0)?.55:.15);l.tx0=l.bul?l.w[1].x0:l.x0;});
    const isB=l=>RXB.test(l.t)&&(l.bul||!/^\s*[o\-–—]\s/.test(l.t));
    const blocks=[];
    lines.forEach(l=>{
      /* v92 : plus strict — titre « … : » fermé, ligne courte = fin de paragraphe, retrait différent = autre paragraphe */
      const low=/^[a-záéíóúñüàèçâêîôû(«"¿¡]/.test(l.t);
      const B=blocks.find(b=>{const z=b.lines[b.lines.length-1];const gap=l.y0-z.y1;
        if(b.closed||!(gap>-z.h*.3&&gap<Math.max(z.h,l.h)*.95&&Math.abs(l.h-z.h)<z.h*.22&&l.x0<z.x1&&l.x1>z.x0)||isB(l))return false;
        if(/:\s*$/.test(z.t)&&!low)return false;
        const f0=b.lines[0],al=Math.abs(l.x0-z.x0)<.02||Math.abs(l.x0-z.tx0)<.02||(f0.w[1]&&Math.abs(l.x0-f0.w[1].x0)<.02)||(low&&Math.abs(l.x0-b.x0)<.06);
        if(!al)return false;
        if(!low&&l.x1>z.x1+.08)return false;
        return true;});
      if(B){B.lines.push(l);B.x0=Math.min(B.x0,l.x0);B.x1=Math.max(B.x1,l.x1);B.y1=Math.max(B.y1,l.y1);}
      else blocks.push({lines:[l],x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1,h:l.h});
    });
    blocks.forEach(b=>{let s='';b.lines.forEach(l=>{s=!s?l.t:/[a-záéíóúñ]-$/i.test(s)?s.slice(0,-1)+l.t:s+' '+l.t;});b.raw=s;b.t=fixText(s);});
    const R={words:flat,lines,blocks:blocks.filter(b=>b.t.length>1),W,H};TXTR.set(key,R);return R;
  })();
  TXT.set(key,prom);
  return prom;
}

/* ═════════════════════ 1. Traduction ═════════════════════ */
const LANGS=[['fr','Français'],['es','Español'],['en','English'],['pt','Português'],['it','Italiano'],['de','Deutsch'],['ar','العربية (arabe)'],['nl','Nederlands'],['ca','Català'],['eu','Euskara (basque)'],['gl','Galego'],['ro','Română'],['pl','Polski'],['tr','Türkçe'],['ru','Русский (russe)'],['uk','Українська (ukrainien)'],['zh-CN','中文 (chinois)'],['ja','日本語 (japonais)'],['ko','한국어 (coréen)'],['hi','हिन्दी (hindi)'],['bn','বাংলা (bengali)'],['ur','اردو (ourdou)'],['fa','فارسی (persan)'],['he','עברית (hébreu)'],['el','Ελληνικά (grec)'],['sv','Svenska'],['no','Norsk'],['da','Dansk'],['fi','Suomi'],['cs','Čeština'],['sk','Slovenčina'],['hu','Magyar'],['bg','Български (bulgare)'],['sr','Српски (serbe)'],['hr','Hrvatski'],['sl','Slovenščina'],['sq','Shqip (albanais)'],['lt','Lietuvių'],['lv','Latviešu'],['et','Eesti'],['vi','Tiếng Việt'],['th','ไทย (thaï)'],['id','Bahasa Indonesia'],['ms','Bahasa Melayu'],['tl','Filipino'],['sw','Kiswahili'],['am','አማርኛ (amharique)'],['yo','Yorùbá'],['wo','Wolof'],['ber','Tamazight (berbère)'],['hy','Հայերեն (arménien)'],['ka','ქართული (géorgien)'],['az','Azərbaycan'],['kk','Қазақ'],['uz','Oʻzbek'],['ta','தமிழ் (tamoul)'],['te','తెలుగు (télougou)'],['pa','ਪੰਜਾਬੀ (pendjabi)'],['ht','Kreyòl ayisyen'],['la','Latina']];
const LN=c=>(LANGS.find(l=>l[0]===c)||[c,c])[1];
const TRS={lang:LS('kp_k91_lang','fr'),eng:LS('kp_k91_eng','google'),hover:LS('kp_k91_hover','0')==='1'};
function hkey(to,s,eng){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (eng==='gemini'?'g:':'')+to+':'+h.toString(36)+':'+s.length;}
const MEM=new Map();
async function gtx(text,to){
  const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(to)+'&dt=t&q='+encodeURIComponent(text));
  if(!r.ok)throw new Error('google '+r.status);const j=await r.json();
  return {t:(j[0]||[]).map(x=>x&&x[0]||'').join(''),from:j[2]||''};
}
async function gtxMany(texts,to){
  /* un seul appel pour plusieurs paragraphes, séparés par des lignes vides ; on vérifie qu'on récupère le même nombre */
  const out=new Array(texts.length);let i=0;
  while(i<texts.length){
    let j=i,len=0;const grp=[];
    while(j<texts.length&&grp.length<24){const e=encodeURIComponent(texts[j]).length+6;if(grp.length&&len+e>6800)break;grp.push(texts[j]);len+=e;j++;}
    let ok=false;
    if(grp.length>1){try{const g=await gtx(grp.join('\n\n'),to);const parts=g.t.split(/\n\s*\n/).map(x=>x.trim());if(parts.length===grp.length){parts.forEach((t,k)=>out[i+k]=t);ok=true;}}catch(e){}}
    if(!ok){await Promise.all(grp.map(async(t,k)=>{try{out[i+k]=(await gtx(t,to)).t;}catch(e){out[i+k]=null;}}));}
    i=j;
  }
  return out;
}
let GEM_MODEL=null;
async function gemModel(key){
  if(GEM_MODEL)return GEM_MODEL;
  try{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key='+encodeURIComponent(key));const j=await r.json();
    const ms=(j.models||[]).map(m=>m.name.replace('models/','')).filter(n=>/^gemini-[\d.]+-flash$/.test(n)&&(j.models.find(m=>m.name.endsWith(n)).supportedGenerationMethods||[]).includes('generateContent'));
    ms.sort((a,b)=>parseFloat(b.split('-')[1])-parseFloat(a.split('-')[1]));GEM_MODEL=ms[0]||'gemini-2.0-flash';}catch(e){GEM_MODEL='gemini-2.0-flash';}
  return GEM_MODEL;
}
async function gemMany(texts,to,ctx){
  const key=LS('kcu_gemini_key','');if(!key)throw new Error('pas de clé Gemini');
  const model=await gemModel(key),out=new Array(texts.length);
  for(let i=0;i<texts.length;i+=40){
    const grp=texts.slice(i,i+40);
    const prompt=`Tu es un traducteur médical professionnel. Traduis en ${LN(to)} les passages suivants, tirés ${ctx||'d’un cours'} pour des étudiants en kinésithérapie / santé.
Règles : sens exact et naturel (pas de mot à mot), terminologie médicale correcte dans la langue cible, garde les nombres, dates, sigles, noms propres et la ponctuation utile ; un passage déjà dans la langue cible reste tel quel ; si un mot du PDF est abîmé, devine le mot correct.
Certains passages contiennent des balises <a i=0>…</a> qui marquent des mots en couleur / gras : garde EXACTEMENT ces balises autour des mots traduits correspondants.
Réponds UNIQUEMENT avec un tableau JSON de ${grp.length} chaînes, dans le même ordre.
${JSON.stringify(grp)}`;
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:.15,responseMimeType:'application/json'}})});
    if(!r.ok)throw new Error('gemini '+r.status);
    const j=await r.json(),txt=((j.candidates||[])[0]||{}).content?.parts?.map(p=>p.text).join('')||'[]';
    let arr=[];try{arr=JSON.parse(txt);}catch(e){const m=txt.match(/\[[\s\S]*\]/);arr=m?JSON.parse(m[0]):[];}
    grp.forEach((_,k)=>{out[i+k]=typeof arr[k]==='string'?arr[k]:null;});
  }
  return out;
}
/* traduit une liste de textes (cache mémoire + IndexedDB) */
async function translate(texts,to,opt){
  opt=opt||{};const eng=opt.eng||TRS.eng;
  const src=texts.map(t=>fixText(t));const keys=src.map(s=>hkey(to,s,eng));const out=new Array(src.length),need=[];
  keys.forEach((k,i)=>{if(!src[i]){out[i]='';return;}if(MEM.has(k))out[i]=MEM.get(k);});
  const miss=keys.map((k,i)=>out[i]==null?i:-1).filter(i=>i>=0);
  if(miss.length){const got=await idbGetMany(miss.map(i=>keys[i]));miss.forEach((i,k)=>{if(got[k]!=null){out[i]=got[k];MEM.set(keys[i],got[k]);}else need.push(i);});}
  if(need.length){
    let res=null;
    if(eng==='gemini'){try{res=await gemMany(need.map(i=>src[i]),to,opt.ctx);}catch(e){console.warn('[v91] gemini',e);if(!opt.quiet)notify('Gemini indisponible ('+e.message+') : Google Traduction utilisé','err');}}
    if(!res)res=await gtxMany(need.map(i=>src[i]),to);
    const put=[];need.forEach((i,k)=>{const t=res[k];if(t!=null){out[i]=t;MEM.set(keys[i],t);put.push([keys[i],t]);}});
    idbPutMany(put);
  }
  return out;
}
/* un mot : les autres sens possibles (dictionnaire de Google) */
async function wordInfo(w,to){
  try{const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(to)+'&dt=t&dt=bd&q='+encodeURIComponent(w));const j=await r.json();
    return {t:(j[0]||[]).map(x=>x&&x[0]||'').join(''),from:j[2]||'',alts:(j[1]||[]).map(g=>({pos:g[0],w:(g[1]||[]).slice(0,6)}))};}catch(e){return null;}
}
window.kcTranslateHQ=translate;

/* ── traduction du document entier : texte traduit posé sur la page ── */
const TD={};   /* état par projet : {course:bool, annale:bool, lang} */
function tdState(){const V=VV();if(!V)return null;const id=V.P.id;if(!TD[id])TD[id]=Object.assign({course:false,annale:false,lang:TRS.lang},J('kp_k91_td',{})[id]||{});return TD[id];}
function tdSave(){const V=VV();if(!V)return;const all=J('kp_k91_td',{});all[V.P.id]=tdState();SS('kp_k91_td',JSON.stringify(all));}
function sampleColors(cv,b){
  try{
    const x=Math.floor(b.x0*cv.width),y=Math.floor(b.y0*cv.height),w=Math.max(2,Math.ceil((b.x1-b.x0)*cv.width)),h=Math.max(2,Math.ceil((b.y1-b.y0)*cv.height));
    const d=cv.getContext('2d').getImageData(x,y,w,h).data;const st=Math.max(1,Math.floor(d.length/4/1600));
    const px=[];for(let i=0;i<d.length;i+=4*st)px.push([d[i],d[i+1],d[i+2]]);
    const lum=c=>.299*c[0]+.587*c[1]+.114*c[2];
    px.sort((a,b)=>lum(b)-lum(a));
    const bgs=px.slice(0,Math.max(1,Math.floor(px.length*.35)));const bg=[0,1,2].map(k=>Math.round(bgs.reduce((s,c)=>s+c[k],0)/bgs.length));
    const dist=c=>Math.abs(c[0]-bg[0])+Math.abs(c[1]-bg[1])+Math.abs(c[2]-bg[2]);
    const ink=px.filter(c=>dist(c)>120);let fg=[30,30,34];
    if(ink.length){ink.sort((a,b)=>dist(b)-dist(a));const top=ink.slice(0,Math.max(1,Math.floor(ink.length*.4)));fg=[0,1,2].map(k=>Math.round(top.reduce((s,c)=>s+c[k],0)/top.length));}
    return {bg:`rgb(${bg})`,fg:`rgb(${fg})`};
  }catch(e){return {bg:'#fff',fg:'#222'};}
}
/* ═════ v92 : traduction « même format » — chaque mot garde sa couleur, son gras, son surlignage, la police d'origine ═════ */
const FONTS=new Map();
function fontInfo(page,fn){
  if(!fn)return null;if(FONTS.has(fn))return FONTS.get(fn);
  let o=null;
  try{if(page&&page.commonObjs&&page.commonObjs.has(fn)){const F=page.commonObjs.get(fn),nm=String(F.name||'').replace(/^[A-Z]{6}\+/,'');
    o={fam:nm.split(/[-,]/)[0].replace(/(MT|PS|Std|Pro)$/,''),bold:!!F.bold||!!F.black||/bold|black|heavy|semibold|demi/i.test(nm),it:!!F.italic||/italic|oblique/i.test(nm),serif:/times|serif|garamond|georgia|cambria|minion|palatino|book ?antiqua/i.test(nm)&&!/sans/i.test(nm)};}}catch(e){}
  if(o)FONTS.set(fn,o);return o;
}
const FAM={calibri:"Calibri,Carlito",cambria:"Cambria,Caladea",arial:"Arial,Arimo",helvetica:"'Helvetica Neue',Helvetica,Arial",timesnewroman:"'Times New Roman',Tinos,Times",times:"'Times New Roman',Tinos,Times",verdana:"Verdana",tahoma:"Tahoma",georgia:"Georgia",garamond:"Garamond,'EB Garamond'",segoeui:"'Segoe UI'",candara:"Candara",centurygothic:"'Century Gothic'",trebuchet:"'Trebuchet MS'",opensans:"'Open Sans'",roboto:"Roboto",lato:"Lato"};
function famCss(f){
  const n=(f&&f.fam)||'',k=n.toLowerCase().replace(/[^a-z]/g,''),hit=Object.keys(FAM).find(x=>k.startsWith(x));
  const base=hit?FAM[hit]:(n?`'${n.replace(/['"]/g,'')}'`:'');
  return (base?base+',':'')+(f&&f.serif?"Georgia,'Times New Roman',serif":"'Segoe UI','Helvetica Neue',Arial,sans-serif");
}
let WEBF=false;
function webFonts(){if(WEBF)return;WEBF=true;try{const l=D.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Caladea:ital,wght@0,400;0,700;1,400&display=swap';D.head.appendChild(l);}catch(e){}}
/* pixels de la page dessinée (lus une seule fois par rendu) */
function pxData(cv){
  if(cv._k91px&&cv._k91px.w===cv.width&&cv._k91px.h===cv.height)return cv._k91px;
  let d=null;try{d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;}catch(e){}
  cv._k91px={d,w:cv.width,h:cv.height};return cv._k91px;
}
const q4=c=>(c[0]>>4)<<8|(c[1]>>4)<<4|(c[2]>>4);
const dst=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
const lumi=c=>.299*c[0]+.587*c[1]+.114*c[2];
const rgb=c=>`rgb(${c[0]},${c[1]},${c[2]})`;
const isDark=c=>{const mx=Math.max(c[0],c[1],c[2]),mn=Math.min(c[0],c[1],c[2]);return mx<125&&mx-mn<50;};
function boxPx(X,x0,y0,x1,y1,max){
  if(!X||!X.d)return [];
  const W=X.w,H=X.h,a=Math.max(0,Math.floor(x0*W)),b=Math.min(W-1,Math.ceil(x1*W)),c=Math.max(0,Math.floor(y0*H)),e=Math.min(H-1,Math.ceil(y1*H));
  const n=(b-a+1)*(e-c+1);if(n<=0||b<a||e<c)return [];
  const st=Math.max(1,Math.round(Math.sqrt(n/(max||500)))),out=[];
  for(let y=c;y<=e;y+=st)for(let x=a;x<=b;x+=st){const i=(y*W+x)*4;out.push([X.d[i],X.d[i+1],X.d[i+2]]);}
  return out;
}
function modeColor(px){
  const m=new Map();let best=null,bn=0;
  px.forEach(c=>{const k=q4(c);let o=m.get(k);if(!o){o={n:0,s:[0,0,0]};m.set(k,o);}o.n++;o.s[0]+=c[0];o.s[1]+=c[1];o.s[2]+=c[2];if(o.n>bn){bn=o.n;best=o;}});
  const c=best?best.s.map(v=>Math.round(v/best.n)):[255,255,255];c.share=best&&px.length?bn/px.length:0;return c;
}
function inkColor(px,bg){
  const ink=px.filter(c=>dst(c,bg)>110);if(ink.length<2)return null;
  ink.sort((a,b)=>dst(b,bg)-dst(a,bg));const top=ink.slice(0,Math.max(1,Math.ceil(ink.length*.35)));
  return [0,1,2].map(k=>Math.round(top.reduce((s,c)=>s+c[k],0)/top.length));
}
function ringBg(X,r){
  const mx=.012,my=.006,px=[].concat(boxPx(X,r[0]-mx,r[1]-my,r[2]+mx,r[1]-.0015,160),boxPx(X,r[0]-mx,r[3]+.0015,r[2]+mx,r[3]+my,160),boxPx(X,r[0]-mx,r[1],r[0]-.003,r[3],80),boxPx(X,r[2]+.003,r[1],r[2]+mx,r[3],80));
  return px.length?modeColor(px):[255,255,255];
}
const hexA=(c,o)=>{const m=String(c||'').match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);return m?`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${o==null?.45:o})`:c;};
const inR=(r,x,y)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
/* style de chaque mot de la page : couleur, gras, italique, surlignage du PDF, mes modifications, passage coloré du cours */
async function wordStyles(el,doc,p,T){
  const cv=el.querySelector('canvas');if(!cv||!cv.width)return null;
  const X=pxData(cv),V=VV();let page=null;try{page=await V.pdf[doc].getPage(p);}catch(e){}
  const ed=edList(doc).filter(o=>o.p===p&&o.rects);
  const shown=new Set([...el.querySelectorAll('.ca-ov .ca-mk[data-s]')].map(m=>m.dataset.s));
  const segs=doc==='course'?(V.P.segs||[]).filter(s=>s.p===p&&shown.has(String(s.id))&&s.r):[];
  return T.words.map(w=>{
    const hh=w.y1-w.y0,px=boxPx(X,w.x0-.001,w.y0+hh*.04,w.x1+.001,w.y1-hh*.04,280);
    /* fond du mot : une couleur sombre n'est un vrai fond (pastille « Q008 », titre en bandeau) que si elle occupe plus de la moitié du mot ; sinon c'est l'encre d'un petit mot */
    let bg=modeColor(px);if((isDark(bg)||lumi(bg)<110)&&bg.share<.5)bg=null;
    const fg=bg?inkColor(px,bg):null,f=fontInfo(page,w.fn);
    const st={bg,fg,b:!!(f&&f.bold),i:!!(f&&f.it),f};
    const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;
    ed.forEach(o=>{if(!o.rects.some(r=>inR(r,cx,cy)))return;
      if(o.t==='hl')st.eh=hexA(o.c,o.o||.45);else if(o.t==='bd')st.b=true;else if(o.t==='ul')st.u=o.c||'#d32f2f';else if(o.t==='st')st.s=o.c||'#d32f2f';else if(o.t==='wo')st.wo=1;});
    const sg=segs.find(s=>s.r.some(r=>inR(r,cx,cy)));if(sg)st.sg=String(sg.id);
    return st;
  });
}
const hlOf=(st,cover)=>st.bg&&cover&&dst(st.bg,cover)>48?st.bg:null;
function sameSt(a,b,cover){
  if(a.b!==b.b||a.i!==b.i||(a.eh||'')!==(b.eh||'')||(a.u||'')!==(b.u||'')||(a.s||'')!==(b.s||'')||(a.sg||'')!==(b.sg||''))return false;
  const fa=a.fg&&(!isDark(a.fg)||(a.bg&&lumi(a.bg)<110))?a.fg:null,fb=b.fg&&(!isDark(b.fg)||(b.bg&&lumi(b.bg)<110))?b.fg:null;
  if(!!fa!==!!fb||(fa&&dst(fa,fb)>95))return false;
  const ha=hlOf(a,cover),hb=hlOf(b,cover);
  if(!!ha!==!!hb||(ha&&dst(ha,hb)>70))return false;
  return true;
}
const BUL=/^([•▪◦●○■□►▶✓✔➢➤→·*❖✗✘□■]|\(?\d{1,2}[.)]|[a-h]\)|[IVX]{1,4}\.)$/,BUL2=/^[-–—o]$/;
/* un groupe de mots (paragraphe, ou morceau sélectionné) → morceaux de même style + ce qu'il faut traduire */
function prepGroup(T,ws,S,X){
  if(!ws.length)return null;
  let bullet=null;
  if(ws.length>1){const w0=ws[0],w1=ws[1],t=w0.t.trim(),gap=(w1.x0-w0.x1)*T.W,fs=w0.h*T.H;
    if((BUL.test(t)&&gap>fs*.2)||(BUL2.test(t)&&gap>fs*.55&&w1.li===w0.li))bullet=w0;}
  const body=ws.filter(w=>w!==bullet&&!(S[w.i]&&S[w.i].wo));if(!body.length)return null;
  const r=[Math.min(...body.map(w=>w.x0)),Math.min(...body.map(w=>w.y0)),Math.max(...body.map(w=>w.x1)),Math.max(...body.map(w=>w.y1))];
  const cover=ringBg(X,r);
  const runs=[];
  body.forEach((w,k)=>{const st=S[w.i]||{};let t=w.t;const nx=body[k+1];
    const z=runs[runs.length-1];
    if(z&&sameSt(z.st,st,cover)){z.t=z.join?z.t+t:z.t+' '+t;}else runs.push({t,st,join:false});
    const last=runs[runs.length-1];last.join=!!(nx&&nx.li!==w.li&&/[a-záéíóúñü]-$/i.test(t));if(last.join)last.t=last.t.slice(0,-1);
  });
  runs.forEach(x=>{x.t=fixText(x.t);});
  const src=runs.length===1?runs[0].t:runs.map((x,i)=>`<a i=${i}>${x.t}</a>`).join(' ');
  /* taille, interligne, couleur du texte normal */
  const hs=body.map(w=>w.h).sort((a,b)=>a-b),h=hs[hs.length>>1];
  const bls=[...new Set(body.map(w=>w.li))].map(li=>T.lines[li]&&T.lines[li].bl).filter(v=>v!=null).sort((a,b)=>a-b);
  const pitch=bls.length>1?(bls[bls.length-1]-bls[0])/(bls.length-1):h*1.22;
  const darks=body.map(w=>S[w.i]&&S[w.i].fg).filter(c=>c&&isDark(c));
  const ink=darks.length?darks.reduce((m,c)=>lumi(c)<lumi(m)?c:m,darks[0]):[28,28,30];
  const fonts=body.map(w=>S[w.i]&&S[w.i].f).filter(Boolean);
  return {runs,src,r,cover,h,pitch,ink,font:fonts[0]||null,nLines:bls.length||1,bullet,ind:Math.max(0,body[0].x0-r[0])};
}
function unEnt(s){return String(s).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'");}
function parseTags(out,n){
  const re=/<a\s*i\s*=\s*"?(\d+)"?\s*>([\s\S]*?)<\/a\s*>/gi,parts=[],seen=new Set();let m,last=0;
  while((m=re.exec(out))){const pre=out.slice(last,m.index);if(pre.replace(/<\/?a[^>]*>/gi,'').trim())parts.push({i:-1,t:pre});else if(/\s/.test(pre)&&parts.length)parts.push({i:-1,t:' ',sp:1});const i=+m[1];if(i>=n)return null;seen.add(i);parts.push({i,t:m[2]});last=re.lastIndex;}
  const tail=out.slice(last);if(tail.replace(/<\/?a[^>]*>/gi,'').trim())parts.push({i:-1,t:tail});
  if(seen.size<Math.max(1,Math.ceil(n*.6)))return null;
  parts.forEach(x=>{x.t=unEnt(x.t.replace(/<\/?a[^>]*>/gi,''));});
  /* un espace manquant entre deux morceaux (« alcool(alcoolisme ») est remis */
  for(let k=1;k<parts.length;k++){const a=parts[k-1].t,b=parts[k].t;if(a&&b&&!/\s$/.test(a)&&!/^\s/.test(b)&&/[\p{L}\p{N})\].,;:!?»]$/u.test(a)&&/^[\p{L}\p{N}(«\[]/u.test(b))parts[k].t=' '+b;}
  return parts;
}
/* traduit des groupes en gardant les morceaux de style */
async function translateGroups(G,to,ctx){
  const out=await translate(G.map(g=>g.src),to,{ctx,quiet:true});
  const redo=[];
  G.forEach((g,k)=>{const t=out[k];
    if(t==null){g.parts=null;return;}
    if(g.runs.length===1){g.parts=[{i:0,t:unEnt(t)}];return;}
    const P=parseTags(t,g.runs.length);if(P)g.parts=P;else redo.push(g);});
  if(redo.length){   /* balises perdues : chaque morceau traduit à part (moins fluide, mais les couleurs restent) */
    const flat=[];redo.forEach(g=>g.runs.forEach(r=>flat.push(r.t)));
    const tr=await translate(flat,to,{ctx,quiet:true});let n=0;
    redo.forEach(g=>{g.parts=g.runs.map((r,i)=>({i,t:(i?' ':'')+(tr[n++]||r.t)}));});
  }
  return G;
}
function partHtml(t,st,g){
  let css='';const cl=['k91-r'];
  if(st.fg&&(!isDark(st.fg)||(st.bg&&lumi(st.bg)<110)))css+=`color:${rgb(st.fg)};`;
  if(st.b)css+='font-weight:700;';if(st.i)css+='font-style:italic;';
  const hl=hlOf(st,g.cover);if(hl){css+=`background-color:${rgb(hl)};`;cl.push('k91-rh');}
  if(st.eh){css+=`background-color:${st.eh};`;cl.push('k91-rh');}
  const dec=[];if(st.u)dec.push('underline');if(st.s)dec.push('line-through');
  if(dec.length)css+=`text-decoration:${dec.join(' ')} ${st.s||st.u} 2px;text-underline-offset:2px;`;
  if(st.sg){cl.push('k91-sg');}
  return `<span class="${cl.join(' ')}"${st.sg?` data-s="${esc(st.sg)}"`:''}${css?` style="${css}"`:''}>${esc(t)}</span>`;
}
/* place place à droite (ligne seule) : jusqu'au prochain dessin / texte */
function roomRight(X,T,g){
  const r=g.r;let lim=.955;
  T.lines.forEach(l=>{if(l.x0>r[2]+.004&&l.y1>r[1]+.002&&l.y0<r[3]-.002)lim=Math.min(lim,l.x0-.012);});
  let x=r[2]+.004;
  while(x<lim){const px=boxPx(X,x,r[1],Math.min(lim,x+.012),r[3],60);if(px.some(c=>dst(c,g.cover)>60)){lim=x-.006;break;}x+=.012;}
  return Math.max(r[2],lim);
}
/* dessine les groupes traduits dans un calque de la page */
function drawGroups(el,lay,G,T,X,cls){
  const PW=el.clientWidth,PH=el.clientHeight;let h='';
  G.forEach((g,gi)=>{
    if(!g.parts)return;
    const txt=g.parts.map(x=>x.t).join('').trim(),orig=g.runs.map(x=>x.t).join(' ').trim();
    if(!txt||txt===orig)return;
    const hasHl=g.runs.some(x=>hlOf(x.st,g.cover)||x.st.eh);
    const px=hasHl?.006:.0028,py=.0018;
    const fs=Math.max(6,g.h*PH*.98),lh=Math.max(fs*1.05,g.pitch*PH);
    const room=g.nLines===1?roomRight(X,T,g):g.r[2];
    const parts=g.parts.map((x,k)=>{if(x.sp)return ' ';const st=x.i>=0?g.runs[x.i].st:(g.runs[Math.max(0,(g.parts[k-1]||{}).i||0)]||g.runs[0]).st;return partHtml(x.t,st,g);}).join('');
    h+=`<div class="${cls}" data-g="${gi}" style="left:${((g.r[0]-px)*100).toFixed(3)}%;top:${((g.r[1]-py)*100).toFixed(3)}%;min-width:${((g.r[2]-g.r[0]+2*px)*100).toFixed(3)}%;max-width:${((room-g.r[0]+2*px)*100).toFixed(3)}%;height:${((g.r[3]-g.r[1]+2*py)*100).toFixed(3)}%;padding:${(py*PH).toFixed(1)}px ${(px*PW).toFixed(1)}px;background:${rgb(g.cover)};color:${rgb(g.ink)};font-family:${famCss(g.font).replace(/"/g,"'")};font-size:${fs.toFixed(1)}px;line-height:${lh.toFixed(1)}px${g.ind>.004?`;text-indent:${(g.ind*PW).toFixed(1)}px`:''}" title="${esc(orig)}">${parts}</div>`;
  });
  lay.innerHTML=h;
  /* le texte traduit est souvent plus long : on rapetisse un peu, jamais coupé (au pire le cadre grandit) */
  lay.querySelectorAll('.'+cls).forEach(d=>{
    let fs=parseFloat(d.style.fontSize),lh=parseFloat(d.style.lineHeight);const f0=fs;let k=0;
    while(d.scrollHeight>d.clientHeight+1&&fs>f0*.66&&k<14){fs*=.95;lh*=.96;d.style.fontSize=fs.toFixed(1)+'px';d.style.lineHeight=lh.toFixed(1)+'px';k++;}
    if(fs<f0*.8)d.style.letterSpacing='-.01em';
    if(d.scrollHeight>d.clientHeight+1){d.style.height='auto';d.style.minHeight='0';}
  });
}
/* couleurs des passages du cours (1×, 2×, 3×+) recopiées sur le texte traduit ; les cadres d'origine deviennent invisibles (mais cliquables) */
function sgSync(el){
  const lay=el.querySelectorAll('.k91-tr .k91-tb-b,.k91-ts .k91-ts-b');
  const boxes=[];lay.forEach(d=>{if(d.closest('.k91-tr')&&!d.closest('.k91-trd'))return;boxes.push(d.getBoundingClientRect());});
  el.querySelectorAll('.k91-sg').forEach(s=>{const mk=el.querySelector(`.ca-ov .ca-mk[data-s="${CSS.escape(s.dataset.s)}"]`);
    const keep=['k91-r','k91-sg'].concat(s.classList.contains('k91-rh')?['k91-rh']:[]);
    s.className=keep.concat(mk?(mk.className.match(/\bca-c\d\b|\bunsure\b|\bsel\b|\buser\b/g)||[]):['k91-sgoff']).join(' ');});
  el.querySelectorAll('.ca-ov .ca-mk, .k91-ed .k91-hl, .k91-ed .k91-ul, .k91-ed .k91-st, .k91-ed .k91-bdh').forEach(m=>{
    const r=m.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    m.classList.toggle('k91-trx',boxes.some(b=>cx>=b.left-2&&cx<=b.right+2&&cy>=b.top-2&&cy<=b.bottom+2));});
}
function segSig(el){return [...el.querySelectorAll('.ca-ov .ca-mk[data-s]')].map(m=>m.dataset.s).filter((v,i,a)=>a.indexOf(v)===i).join(',');}
function edSig(doc,p){return edList(doc).filter(o=>o.p===p&&o.rects).map(o=>o.id).join(',');}
async function tdPage(el){
  const V=VV();if(!V||!el)return;
  const doc=el.dataset.doc,p=+el.dataset.p,S=tdState(),lay=el.querySelector('.k91-tr');if(!lay)return;
  if(!S||!S[doc]){if(lay.childElementCount){lay.innerHTML='';sgSync(el);}lay.dataset.k='';return;}
  const cv=el.querySelector('canvas');if(!cv||!cv.width)return;
  const key=S.lang+':'+TRS.eng+':'+cv.width+':'+segSig(el)+':'+edSig(doc,p);
  if(lay.dataset.k===key)return;
  lay.dataset.k=key;
  const T=await pageText(doc,p);if(!T||!T.blocks.length)return;
  webFonts();
  const St=await wordStyles(el,doc,p,T);if(!St)return;
  const X=pxData(cv);
  const G=T.blocks.map(b=>prepGroup(T,b.lines.flatMap(l=>l.w),St,X)).filter(Boolean);
  el.classList.add('k91-trwait');
  try{await translateGroups(G,S.lang,doc==='annale'?'d’une annale (questions d’examen)':'d’un cours');}catch(e){el.classList.remove('k91-trwait');lay.dataset.k='';return;}
  el.classList.remove('k91-trwait');
  if(!VV()||!S[doc]||lay.dataset.k!==key)return;
  drawGroups(el,lay,G,T,X,'k91-tb-b');
  lay.classList.remove('k91-in');void lay.offsetWidth;lay.classList.add('k91-in');
  sgSync(el);
}
/* les passages changent (clic, ajout, retrait) → couleurs recopiées, ou page retraduite si besoin */
let SGT=null;
new MutationObserver(ms=>{
  const pages=new Set();ms.forEach(m=>{const t=m.target;if(t.classList&&(t.classList.contains('ca-ov')||t.classList.contains('k91-ed'))){const el=t.closest('.ca-page');if(el)pages.add(el);}});
  if(!pages.size)return;clearTimeout(SGT);SGT=setTimeout(()=>pages.forEach(el=>{if(!el.isConnected)return;sgSync(el);const S=tdState();if(S&&S[el.dataset.doc])tdPage(el);}),60);
}).observe(D.body,{childList:true,subtree:true});
function tdRefresh(doc){D.querySelectorAll(`#ca-pages-${doc} .ca-page`).forEach(el=>{const lay=el.querySelector('.k91-tr');if(lay)lay.dataset.k='';if(el.dataset.r)tdPage(el);});tdUi();}
let PRE=null;
async function tdPrefetch(){
  const V=VV(),S=tdState();if(!V||!S||PRE)return;PRE=true;
  try{for(const doc of ['course','annale']){if(!S[doc]||!V.pdf[doc])continue;const n=V.pdf[doc].numPages;if(n>160)continue;
    for(let p=1;p<=n;p++){if(!VV()||!S[doc])break;const T=await pageText(doc,p);if(T&&T.blocks.length)await translate(T.blocks.map(b=>b.t),S.lang,{quiet:true}).catch(()=>{});}}}
  finally{PRE=null;}
}
function tdUi(){
  const V=VV(),S=tdState();if(!V||!S)return;
  const b=$('k91-trb');if(b)b.classList.toggle('on',!!(S.course||S.annale));
  ['course','annale'].forEach(d=>{const sc=$('ca-scroll-'+d);if(sc)sc.classList.toggle('k91-trd',!!S[d]);});
  let chip=$('k91-trchip');
  if(S.course||S.annale){
    if(!chip){chip=D.createElement('button');chip.id='k91-trchip';chip.type='button';const top=D.querySelector('#ca-viewer .ca-top');if(top)top.appendChild(chip);chip.addEventListener('click',()=>{const s=tdState();const was={course:s.course,annale:s.annale};s.course=false;s.annale=false;s._was=was;tdSave();tdRefresh('course');tdRefresh('annale');tdUi();});}
    chip.innerHTML=`<span class="ms">translate</span>${esc(LN(S.lang).replace(/\s*\(.*\)/,''))} · <b>Voir l’original</b>`;
  }else if(chip)chip.remove();
}

/* ── menu « Traduire » ── */
function trMenu(btn){
  const old=D.querySelector('.k91-trm');if(old){old.remove();return;}
  const S=tdState();if(!S)return;
  const m=D.createElement('div');m.className='k91-trm k91-pop';
  const hasKey=!!LS('kcu_gemini_key','');
  m.innerHTML=`<div class="k91-ph"><span class="ms">translate</span>Traduire</div>
    <label class="k91-lab">Langue</label>
    <div class="k91-lsel"><input type="search" placeholder="Chercher une langue…" class="k91-lq"><div class="k91-ll">${LANGS.map(l=>`<button data-l="${l[0]}" class="${l[0]===S.lang?'on':''}">${esc(l[1])}</button>`).join('')}</div></div>
    <label class="k91-lab">Traduire tout le document</label>
    <div class="k91-tg">
      <button data-td="course" class="${S.course?'on':''}"><span class="ms">menu_book</span>Le cours</button>
      <button data-td="annale" class="${S.annale?'on':''}"><span class="ms">quiz</span>L’annale</button>
      <button data-td="both" class="${S.course&&S.annale?'on':''}"><span class="ms">done_all</span>Les deux</button>
    </div>
    ${S.course||S.annale?'<button class="k91-wide" data-td="off"><span class="ms">undo</span>Revenir à l’original</button>':''}
    <label class="k91-lab">Qualité</label>
    <div class="k91-tg k91-eng">
      <button data-eng="google" class="${TRS.eng!=='gemini'?'on':''}"><b>Google Traduction</b><small>rapide, gratuit</small></button>
      <button data-eng="gemini" class="${TRS.eng==='gemini'?'on':''}"${hasKey?'':' title="Colle ta clé Gemini (gratuite) dans Cours ↔ Annales ou l’Atelier IA"'}><b>Gemini</b><small>${hasKey?'le plus juste (vocabulaire médical)':'il faut ta clé Gemini'}</small></button>
    </div>
    <label class="k91-sw"><input type="checkbox" data-hv ${TRS.hover?'checked':''}><span></span>Traduire une phrase en passant la souris dessus</label>
    <p class="k91-tip"><span class="ms">tips_and_updates</span>Sans tout traduire : <b>glisse</b> sur un passage (sélection bleue) → « Traduire », ou <b>double-clique</b> sur un mot.</p>`;
  D.body.appendChild(m);place(m,btn);
  const q=m.querySelector('.k91-lq');q.addEventListener('input',()=>{const v=q.value.toLowerCase();m.querySelectorAll('.k91-ll button').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(v)||b.dataset.l.includes(v)?'':'none');});
  const onL=m.querySelector('.k91-ll .on');if(onL)setTimeout(()=>onL.scrollIntoView({block:'center'}),0);
  m.addEventListener('click',e=>{
    const l=e.target.closest('[data-l]');if(l){TRS.lang=l.dataset.l;SS('kp_k91_lang',TRS.lang);S.lang=TRS.lang;tdSave();m.querySelectorAll('.k91-ll button').forEach(b=>b.classList.toggle('on',b===l));if(S.course)tdRefresh('course');if(S.annale)tdRefresh('annale');if(S.course||S.annale)tdPrefetch();return;}
    const t=e.target.closest('[data-td]');if(t){const v=t.dataset.td;
      if(v==='off'){S.course=S.annale=false;}else if(v==='both'){const on=!(S.course&&S.annale);S.course=S.annale=on;}else S[v]=!S[v];
      tdSave();tdRefresh('course');tdRefresh('annale');m.remove();if(S.course||S.annale){tdPrefetch();API()&&API().toast(`Traduction en ${LN(S.lang).replace(/\s*\(.*\)/,'')} : ${S.course&&S.annale?'cours et annale':S.course?'cours':'annale'}`,null,2600);}return;}
    const g=e.target.closest('[data-eng]');if(g){if(g.dataset.eng==='gemini'&&!LS('kcu_gemini_key','')){askGemKey().then(ok=>{if(ok){TRS.eng='gemini';SS('kp_k91_eng','gemini');m.remove();tdRefresh('course');tdRefresh('annale');}});return;}
      TRS.eng=g.dataset.eng;SS('kp_k91_eng',TRS.eng);m.querySelectorAll('[data-eng]').forEach(b=>b.classList.toggle('on',b===g));tdRefresh('course');tdRefresh('annale');return;}
  });
  m.querySelector('[data-hv]').addEventListener('change',e=>{TRS.hover=e.target.checked;SS('kp_k91_hover',TRS.hover?'1':'0');});
  outsideClose(m,btn);
}
async function askGemKey(){
  if(typeof kcPrompt!=='function')return false;
  const k=await kcPrompt('Colle ta clé Gemini (gratuite sur aistudio.google.com → « Get API key »)','',{ok:'Enregistrer',icon:'key'});
  if(k&&String(k).trim().length>20){SS('kcu_gemini_key',String(k).trim());return true;}return false;
}
function place(m,btn){
  const r=btn.getBoundingClientRect();
  m.style.top=Math.round(Math.min(r.bottom+8,innerHeight-m.offsetHeight-10))+'px';
  m.style.left=Math.round(clamp(r.right-m.offsetWidth,8,innerWidth-m.offsetWidth-8))+'px';
}
function outsideClose(m,btn,cb){setTimeout(()=>D.addEventListener('pointerdown',function f(e){if(!m.isConnected){D.removeEventListener('pointerdown',f,true);return;}if(m.contains(e.target)||(btn&&btn.contains(e.target)))return;m.remove();D.removeEventListener('pointerdown',f,true);if(cb)cb();},true),0);}

/* ═════════════════════ 2. Sélection de texte (bleue) + barre d'actions ═════════════════════ */
const SEL={on:false,el:null,doc:null,p:0,i0:-1,i1:-1,T:null,rect:null,words:[]};
function wordAt(T,x,y){
  let best=-1,bd=1e9;
  T.words.forEach((w,i)=>{const dx=x<w.x0?w.x0-x:x>w.x1?x-w.x1:0,dy=y<w.y0?w.y0-y:y>w.y1?y-w.y1:0;const d=dx*1.6+dy*3;if(d<bd){bd=d;best=i;}});
  return {i:best,d:bd};
}
function selRects(words){
  const by=new Map();words.forEach(w=>{const k=w.li;const r=by.get(k);if(r){r[0]=Math.min(r[0],w.x0);r[1]=Math.min(r[1],w.y0);r[2]=Math.max(r[2],w.x1);r[3]=Math.max(r[3],w.y1);}else by.set(k,[w.x0,w.y0,w.x1,w.y1]);});
  return [...by.values()];
}
function selDraw(){
  D.querySelectorAll('.k91-sel').forEach(x=>x.remove());
  if(!SEL.el)return;
  const lay=SEL.el.querySelector('.k91-ed');if(!lay)return;
  const box=D.createElement('div');box.className='k91-sel';
  const R=SEL.rect?[SEL.rect]:selRects(SEL.words);
  box.innerHTML=R.map(r=>`<i style="left:${r[0]*100}%;top:${r[1]*100}%;width:${(r[2]-r[0])*100}%;height:${(r[3]-r[1])*100}%"></i>`).join('');
  lay.appendChild(box);
}
function selClear(){SEL.el=null;SEL.words=[];SEL.rect=null;selDraw();const b=$('k91-selbar');if(b)b.remove();const t=$('k91-trpop');if(t)t.remove();}
function selText(){return fixText(SEL.words.map(w=>w.t).join(' '));}
function selBar(){
  let b=$('k91-selbar');if(b)b.remove();
  if(!SEL.el||(!SEL.words.length&&!SEL.rect))return;
  b=D.createElement('div');b.id='k91-selbar';b.className='k91-selbar';
  const txt=!!SEL.words.length;
  b.innerHTML=`${txt?'<button data-sa="tr" class="k91-pri"><span class="ms">translate</span>Traduire</button><button data-sa="copy" title="Copier le texte"><span class="ms">content_copy</span></button><span class="k91-sep"></span>':''}
    <button data-sa="hl" title="Surligner"><span class="ms">ink_highlighter</span></button>
    <span class="k91-cdots">${[...new Set(CC('hl').slice(0,2).concat(HLC.slice(0,5)))].slice(0,6).map(c=>`<i data-sa="hl" data-c="${c}" style="background:${c}" title="Surligner"></i>`).join('')}<i data-sa="more" class="k91-cmore" title="Autres couleurs"><span class="ms">add</span></i></span>
    ${txt?'<button data-sa="bd" title="Mettre en gras"><span class="ms">format_bold</span></button><button data-sa="ul" title="Souligner"><span class="ms">format_underlined</span></button><button data-sa="st" title="Barrer"><span class="ms">strikethrough_s</span></button>':''}
    <button data-sa="wo" title="Effacer (supprimer ces mots)"><span class="ms">ink_eraser</span></button>
    ${txt?'<button data-sa="rp" title="Remplacer par mon texte"><span class="ms">edit_note</span></button>':'<button data-sa="zoom" title="Agrandir cette zone (image)"><span class="ms">zoom_out_map</span></button>'}
    <button data-sa="note" title="Ajouter une note"><span class="ms">sticky_note_2</span></button>`;
  D.body.appendChild(b);
  const R=SEL.rect?[SEL.rect]:selRects(SEL.words),pr=SEL.el.getBoundingClientRect();
  const top=Math.min(...R.map(r=>r[1])),bot=Math.max(...R.map(r=>r[3])),l=Math.min(...R.map(r=>r[0])),r=Math.max(...R.map(r=>r[2]));
  const dh=SEL.el.closest('.ca-scroll')&&SEL.el.closest('.ca-scroll').querySelector('.ca-dh'),minY=Math.max(60,dh&&dh.offsetHeight?dh.getBoundingClientRect().bottom+6:60);
  let y=pr.top+top*pr.height-b.offsetHeight-10;if(y<minY)y=pr.top+bot*pr.height+10;
  b.style.top=Math.round(clamp(y,60,innerHeight-b.offsetHeight-8))+'px';
  b.style.left=Math.round(clamp(pr.left+(l+r)/2*pr.width-b.offsetWidth/2,8,innerWidth-b.offsetWidth-8))+'px';
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{const x=e.target.closest('[data-sa]');if(!x)return;e.stopPropagation();selAct(x.dataset.sa,x.dataset.c);});
}
async function selAct(a,c){
  if(!SEL.el)return;
  const el=SEL.el,doc=el.dataset.doc,p=+el.dataset.p,R=SEL.rect?[SEL.rect]:selRects(SEL.words),txt=selText();
  if(a==='tr'){trSel();return;}
  if(a==='more'){colorPop($('k91-selbar'),c=>{ED.c=c;SS('kp_k91_c',c);selAct('hl',c);});return;}
  if(a==='copy'){try{await navigator.clipboard.writeText(txt);notify('Texte copié','ok');}catch(e){}selClear();return;}
  if(a==='hl'){edAdd(doc,{t:'hl',p,rects:R,c:c||ED.c,o:ED.o});}
  else if(a==='bd'||a==='ul'||a==='st'){edAdd(doc,{t:a,p,rects:R,c:a==='bd'?null:(ED.cl||'#d32f2f')});}
  else if(a==='wo'){edAdd(doc,{t:'wo',p,rects:R.map(r=>[r[0]-.002,r[1]-.002,r[2]+.002,r[3]+.002]),bg:bgOf(el,R)});}
  else if(a==='rp'){
    const v=typeof kcPrompt==='function'?await kcPrompt('Remplacer par',txt,{ok:'Remplacer',icon:'edit_note',multi:true}):null;
    if(v==null){return;}
    const bb=[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))];
    const lh=SEL.words.length?SEL.words[0].h:.015;
    edAdd(doc,{t:'wo',p,rects:R.map(r=>[r[0]-.002,r[1]-.002,r[2]+.002,r[3]+.002]),bg:bgOf(el,R),grp:1});
    edAdd(doc,{t:'tx',p,x:bb[0],y:bb[1],w:Math.max(.12,bb[2]-bb[0]),h:Math.max(lh*1.4,bb[3]-bb[1]),text:String(v),fs:lh*0.86,color:fgOf(el,R),bold:false},true);
  }
  else if(a==='zoom'){await zoomZone(el,R[0]);}
  else if(a==='note'){const v=typeof kcPrompt==='function'?await kcPrompt('Ta note','',{ok:'Ajouter',icon:'sticky_note_2',multi:true}):null;if(v&&String(v).trim()){const r=R[0];edAdd(doc,{t:'note',p,x:Math.min(.97,r[2]),y:r[1],text:String(v).trim()});}}
  selClear();
}
function bgOf(el,R){const cv=el.querySelector('canvas');if(!cv||!cv.width)return '#fff';const r=R[0];return sampleColors(cv,{x0:clamp(r[0]-.01,0,1),y0:clamp(r[1]-.004,0,1),x1:clamp(r[2]+.01,0,1),y1:clamp(r[3]+.004,0,1)}).bg;}
function fgOf(el,R){const cv=el.querySelector('canvas');if(!cv||!cv.width)return '#222';return sampleColors(cv,{x0:R[0][0],y0:R[0][1],x1:R[0][2],y1:R[0][3]}).fg;}
/* ═════ v92 : traduire une sélection = le texte traduit posé à sa place, avec le même format ═════ */
const TS=[];
function tsLayer(el){let l=el.querySelector('.k91-ts');if(!l){l=D.createElement('div');l.className='k91-ts';const tr=el.querySelector('.k91-tr');if(tr)tr.after(l);else el.appendChild(l);}return l;}
function tsPage(it){return D.querySelector(`#ca-pages-${it.doc} .ca-page[data-p="${it.p}"]`);}
async function trSel(){
  if(!SEL.el||!SEL.words.length)return;
  const el=SEL.el,it={id:uid(),doc:el.dataset.doc,p:+el.dataset.p,idx:SEL.words.map(w=>w.i),lang:TRS.lang,rects:selRects(SEL.words)};
  TS.push(it);selClear();
  await tsDraw(it,true);
  if(TS.includes(it))tsBar(it);
}
async function tsDraw(it,anim){
  const el=tsPage(it);if(!el||!el.dataset.r)return;
  const cv=el.querySelector('canvas');if(!cv||!cv.width)return;
  const lay=tsLayer(el);let box=lay.querySelector(`[data-ts="${it.id}"]`);
  if(!box){box=D.createElement('div');box.className='k91-tsg';box.dataset.ts=it.id;lay.appendChild(box);}
  box.classList.toggle('k91-off',!!it.off);
  if(anim)box.innerHTML=it.rects.map(r=>`<i class="k91-tsw" style="${pos([r[0]-.003,r[1]-.002,r[2]+.003,r[3]+.002])}"></i>`).join('');
  const T=await pageText(it.doc,it.p);if(!T)return;webFonts();
  const St=await wordStyles(el,it.doc,it.p,T);if(!St)return;
  const X=pxData(cv),set=new Set(it.idx);
  const G=T.blocks.map(b=>prepGroup(T,b.lines.flatMap(l=>l.w).filter(w=>set.has(w.i)),St,X)).filter(Boolean);
  try{await translateGroups(G,it.lang,it.doc==='annale'?'d’une annale (questions d’examen)':'d’un cours');}catch(e){box.innerHTML='';notify('Traduction impossible (pas d’internet ?)','err');return;}
  if(!TS.includes(it)||!box.isConnected)return;
  drawGroups(el,box,G,T,X,'k91-ts-b');
  it.text=G.filter(g=>g.parts).map(g=>g.parts.map(x=>x.t).join('').trim()).join('\n');
  if(!box.childElementCount&&anim)notify(`C’est déjà en ${LN(it.lang).replace(/\s*\(.*\)/,'').toLowerCase()}`,'ok');
  if(anim){box.classList.remove('k91-in');void box.offsetWidth;box.classList.add('k91-in');}
  sgSync(el);
}
function tsRemove(it){const i=TS.indexOf(it);if(i>=0)TS.splice(i,1);const el=tsPage(it);const b=el&&el.querySelector(`.k91-tsg[data-ts="${it.id}"]`);
  if(b){b.classList.add('k91-outx');setTimeout(()=>{b.remove();if(el)sgSync(el);},180);}const t=$('k91-tsbar');if(t)t.remove();}
function tsBar(it){
  let b=$('k91-tsbar');if(b)b.remove();
  const el=tsPage(it);const box=el&&el.querySelector(`.k91-tsg[data-ts="${it.id}"]`);if(!box)return;
  b=D.createElement('div');b.id='k91-tsbar';b.className='k91-selbar k91-tsbar';
  b.innerHTML=`<span class="ms k91-tsi">translate</span><button class="k91-trl" data-tb="lang" title="Changer de langue">${esc(LN(it.lang).replace(/\s*\(.*\)/,''))}<span class="ms">expand_more</span></button><span class="k91-sep"></span>
    <button data-tb="orig" class="${it.off?'on':''}" title="Voir le texte d’origine / la traduction"><span class="ms">${it.off?'visibility_off':'visibility'}</span>Original</button>
    <button data-tb="copy" title="Copier la traduction"><span class="ms">content_copy</span></button>
    <button data-tb="say" title="Écouter la traduction"><span class="ms">volume_up</span></button>
    <button data-tb="x" title="Enlever cette traduction"><span class="ms">close</span></button>`;
  D.body.appendChild(b);
  const R=[...box.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width);const pr=el.getBoundingClientRect();
  const top=R.length?Math.min(...R.map(r=>r.top)):pr.top+it.rects[0][1]*pr.height,bot=R.length?Math.max(...R.map(r=>r.bottom)):top+20;
  const l=R.length?Math.min(...R.map(r=>r.left)):pr.left,r=R.length?Math.max(...R.map(r=>r.right)):pr.right;
  let y=top-b.offsetHeight-10;if(y<70)y=bot+10;
  b.style.top=Math.round(clamp(y,60,innerHeight-b.offsetHeight-8))+'px';
  b.style.left=Math.round(clamp((l+r)/2-b.offsetWidth/2,8,innerWidth-b.offsetWidth-8))+'px';
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{const x=e.target.closest('[data-tb]');if(!x)return;e.stopPropagation();const a=x.dataset.tb;
    if(a==='x'){tsRemove(it);return;}
    if(a==='orig'){it.off=!it.off;box.classList.toggle('k91-off',it.off);x.classList.toggle('on',it.off);x.querySelector('.ms').textContent=it.off?'visibility_off':'visibility';sgSync(el);return;}
    if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(it.text||'').then(()=>notify('Traduction copiée','ok')).catch(()=>{});return;}
    if(a==='say'){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(it.text||'');u.lang=it.lang;speechSynthesis.speak(u);}catch(_){}return;}
    if(a==='lang')langPick(x,c=>{TRS.lang=c;SS('kp_k91_lang',c);it.lang=c;x.firstChild.textContent=LN(c).replace(/\s*\(.*\)/,'');tsDraw(it,true);});
  });
  outsideClose(b,null);
}
function colorPop(btn,cb){
  D.querySelectorAll('.k91-cpop').forEach(x=>x.remove());
  const m=D.createElement('div');m.className='k91-pop k91-cpop';
  const mine=CC('hl');
  m.innerHTML=`<div class="k91-lab" style="margin-top:2px">Surligneur</div><div class="k91-cg">${HLC.concat(['#fff59d','#b2ff59','#80deea','#f8bbd0','#d7ccc8','#e0e0e0']).map(c=>`<i data-c="${c}" style="background:${c}"></i>`).join('')}</div>
    ${mine.length?`<div class="k91-lab">Mes couleurs</div><div class="k91-cg">${mine.map(c=>`<i data-c="${c}" style="background:${c}"></i>`).join('')}</div>`:''}
    <label class="k91-cpick"><span class="ms">palette</span>Choisir n’importe quelle couleur…<input type="color" value="${ED.c}"></label>`;
  D.body.appendChild(m);place(m,btn);
  m.addEventListener('pointerdown',ev=>ev.stopPropagation());
  m.addEventListener('click',ev=>{const i=ev.target.closest('[data-c]');if(!i)return;m.remove();cb(i.dataset.c);});
  m.querySelector('input').addEventListener('change',ev=>{const c=ev.target.value;ccAdd('hl',c);m.remove();cb(c);});
  outsideClose(m);
}
function langPick(btn,cb){
  const m=D.createElement('div');m.className='k91-pop k91-lpop';m.innerHTML=`<input type="search" placeholder="Langue…" class="k91-lq"><div class="k91-ll">${LANGS.map(l=>`<button data-l="${l[0]}" class="${l[0]===TRS.lang?'on':''}">${esc(l[1])}</button>`).join('')}</div>`;
  D.body.appendChild(m);place(m,btn);
  const q=m.querySelector('.k91-lq');q.focus();q.addEventListener('input',()=>{const v=q.value.toLowerCase();m.querySelectorAll('.k91-ll button').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(v)||x.dataset.l.includes(v)?'':'none');});
  m.addEventListener('pointerdown',ev=>ev.stopPropagation());
  m.addEventListener('click',ev=>{const l=ev.target.closest('[data-l]');if(!l)return;m.remove();cb(l.dataset.l);});
  outsideClose(m);
}
/* clic sur un texte traduit → sa petite barre revient */
D.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('#ca-viewer .k91-tsg');if(!g||(Date.now()-justSel<350))return;const it=TS.find(t=>t.id===g.dataset.ts);if(it){tsBar(it);}},true);
/* petite fenêtre de traduction (double-clic sur un mot, survol) */
async function trPop(text,anchor,word){
  let p=$('k91-trpop');if(p)p.remove();
  p=D.createElement('div');p.id='k91-trpop';p.className='k91-trpop k91-pop';
  p.innerHTML=`<div class="k91-trh"><span class="ms">translate</span><button class="k91-trl" title="Changer de langue">${esc(LN(TRS.lang).replace(/\s*\(.*\)/,''))}<span class="ms">expand_more</span></button><span style="flex:1"></span><button class="k91-x" data-tp="copy" title="Copier la traduction"><span class="ms">content_copy</span></button><button class="k91-x" data-tp="say" title="Écouter"><span class="ms">volume_up</span></button><button class="k91-x" data-tp="x" title="Fermer"><span class="ms">close</span></button></div>
    <div class="k91-tro">${esc(text.length>600?text.slice(0,600)+'…':text)}</div><div class="k91-trt"><span class="k91-load"></span></div><div class="k91-tra"></div>`;
  D.body.appendChild(p);
  const pos=()=>{const r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:innerHeight/2};
    let y=r.bottom+8;if(y+p.offsetHeight>innerHeight-8)y=Math.max(8,r.top-p.offsetHeight-8);
    p.style.top=Math.round(y)+'px';p.style.left=Math.round(clamp((r.left+r.right)/2-p.offsetWidth/2,8,innerWidth-p.offsetWidth-8))+'px';};
  pos();
  const run=async()=>{
    const out=p.querySelector('.k91-trt'),alt=p.querySelector('.k91-tra');out.innerHTML='<span class="k91-load"></span>';alt.innerHTML='';
    try{
      if(word&&text.split(/\s+/).length<=2&&TRS.eng!=='gemini'){const w=await wordInfo(text,TRS.lang);
        if(w){out.textContent=w.t;if(w.alts&&w.alts.length)alt.innerHTML=w.alts.slice(0,3).map(g=>`<div><em>${esc(g.pos)}</em> ${g.w.map(esc).join(', ')}</div>`).join('');pos();return;}}
      const [t]=await translate([text],TRS.lang);out.textContent=t||'Traduction impossible (pas d’internet ?)';
    }catch(e){out.textContent='Traduction impossible (pas d’internet ?)';}
    pos();
  };
  run();
  p.addEventListener('pointerdown',e=>e.stopPropagation());
  p.addEventListener('click',e=>{
    const b=e.target.closest('[data-tp]');
    if(b){const a=b.dataset.tp;if(a==='x'){p.remove();return;}
      const t=p.querySelector('.k91-trt').textContent;
      if(a==='copy'){navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>notify('Traduction copiée','ok')).catch(()=>{});}
      if(a==='say'){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=TRS.lang;speechSynthesis.speak(u);}catch(_){}}
      return;}
    if(e.target.closest('.k91-trl')){
      const m=D.createElement('div');m.className='k91-pop k91-lpop';m.innerHTML=`<input type="search" placeholder="Langue…" class="k91-lq"><div class="k91-ll">${LANGS.map(l=>`<button data-l="${l[0]}" class="${l[0]===TRS.lang?'on':''}">${esc(l[1])}</button>`).join('')}</div>`;
      D.body.appendChild(m);place(m,e.target.closest('.k91-trl'));
      const q=m.querySelector('.k91-lq');q.focus();q.addEventListener('input',()=>{const v=q.value.toLowerCase();m.querySelectorAll('.k91-ll button').forEach(x=>x.style.display=x.textContent.toLowerCase().includes(v)?'':'none');});
      m.addEventListener('pointerdown',ev=>ev.stopPropagation());
      m.addEventListener('click',ev=>{const l=ev.target.closest('[data-l]');if(!l)return;TRS.lang=l.dataset.l;SS('kp_k91_lang',TRS.lang);m.remove();p.querySelector('.k91-trl').firstChild.textContent=LN(TRS.lang).replace(/\s*\(.*\)/,'');run();});
      outsideClose(m);
    }
  });
  outsideClose(p,anchor&&anchor.nodeType?anchor:null);
}

/* ═════════════════════ 3. Modifier le PDF ═════════════════════ */
const HLC=['#ffe066','#ffb347','#ff8fab','#8ee3a5','#8ecbff','#c5a3ff','#ff6b6b','#ffd6a5'];
const INK=['#d32f2f','#1565c0','#2e7d32','#ef6c00','#6a1b9a','#111111','#e91e63','#00897b'];
const ED={lastT:0,histN:0,on:false,tool:'sel',c:LS('kp_k91_c','#ffe066'),cl:LS('kp_k91_cl','#d32f2f'),o:+LS('kp_k91_o','.45'),w:+LS('kp_k91_w','.0035'),undo:[],redo:[],selId:null};
function edList(doc){const V=VV();if(!V)return [];const P=V.P;P.ed=P.ed||{course:[],annale:[]};P.ed[doc]=P.ed[doc]||[];return P.ed[doc];}
function edSave(){const a=API();if(a)a.saveSoon();}
function edPush(doc){ED.undo.push({doc,list:JSON.stringify(edList(doc))});if(ED.undo.length>60)ED.undo.shift();ED.redo=[];ED.lastT=Date.now();const V=VV();ED.histN=V&&V.P.hist?V.P.hist.length:0;edTbState();}
function edAdd(doc,o,noPush){if(!noPush)edPush(doc);o.id=o.id||uid();edList(doc).push(o);edSave();edDrawPage(doc,o.p);if(o.t==='tx'||o.t==='img')ED.selId=o.id;edDrawPage(doc,o.p);return o;}
function edUndo(redo){
  const from=redo?ED.redo:ED.undo,to=redo?ED.undo:ED.redo;const h=from.pop();if(!h)return false;
  to.push({doc:h.doc,list:JSON.stringify(edList(h.doc))});
  const V=VV();V.P.ed[h.doc]=JSON.parse(h.list);ED.selId=null;edSave();edDrawDoc(h.doc);edTbState();
  API()&&API().toast(redo?'Modification rétablie':'Modification annulée',null,1400);return true;
}
function edTbState(){const tb=$('k91-edtb');if(!tb)return;const u=tb.querySelector('[data-ea="undo"]'),r=tb.querySelector('[data-ea="redo"]');if(u)u.disabled=!ED.undo.length;if(r)r.disabled=!ED.redo.length;}
const CC=k=>J('kp_k91_cc_'+k,[]);
function ccAdd(k,c){const a=CC(k).filter(x=>x.toLowerCase()!==c.toLowerCase());a.unshift(c);SS('kp_k91_cc_'+k,JSON.stringify(a.slice(0,6)));}
const isInk=()=>['ul','st','pen','tx'].includes(ED.tool);
function edDrawDoc(doc){D.querySelectorAll(`#ca-pages-${doc} .ca-page`).forEach(el=>edDraw(el));}
function edDrawPage(doc,p){const el=D.querySelector(`#ca-pages-${doc} .ca-page[data-p="${p}"]`);if(el)edDraw(el);}
function edDraw(el){
  const lay=el.querySelector('.k91-ed');if(!lay)return;
  const doc=el.dataset.doc,p=+el.dataset.p,L=edList(doc).filter(o=>o.p===p);
  const keepSel=lay.querySelector('.k91-sel');
  let h='',svg='';
  L.forEach(o=>{
    const s=ED.selId===o.id?' sel':'';
    if(o.t==='hl')h+=o.rects.map(r=>`<i class="k91-o k91-hl" data-id="${o.id}" style="${pos(r)};background:${o.c};opacity:${o.o||.45}"></i>`).join('');
    else if(o.t==='ul')h+=o.rects.map(r=>`<i class="k91-o k91-ul" data-id="${o.id}" style="${pos(r)};border-bottom-color:${o.c||'#d32f2f'}"></i>`).join('');
    else if(o.t==='st')h+=o.rects.map(r=>`<i class="k91-o k91-st" data-id="${o.id}" style="${pos(r)};--c:${o.c||'#d32f2f'}"></i>`).join('');
    else if(o.t==='wo')h+=o.rects.map(r=>`<i class="k91-o k91-wo" data-id="${o.id}" style="${pos(r)};background:${o.bg||'#fff'}"></i>`).join('');
    else if(o.t==='bd')h+=o.rects.map(r=>`<i class="k91-o k91-bdh" data-id="${o.id}" style="${pos(r)}"></i>`).join('');
    else if(o.t==='tx')h+=`<div class="k91-o k91-tx${s}" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;min-height:${o.h*100}%;font-size:${(o.fs*el.clientHeight).toFixed(1)}px;color:${o.color||'#222'};${o.bold?'font-weight:800;':''}${o.bg?`background:${o.bg};`:''}">${esc(o.text).replace(/\n/g,'<br>')}${hand(s)}</div>`;
    else if(o.t==='img')h+=`<div class="k91-o k91-img${s}${o.zoom?' zoomed':''}" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%;width:${o.w*100}%;height:${o.h*100}%"><img src="${o.src}" alt="" draggable="false">${hand(s)}</div>`;
    else if(o.t==='note')h+=`<div class="k91-o k91-note" data-id="${o.id}" style="left:${o.x*100}%;top:${o.y*100}%"><span class="ms">sticky_note_2</span><div class="k91-note-t">${esc(o.text).replace(/\n/g,'<br>')}</div></div>`;
    else if(o.t==='pen')svg+=`<path class="k91-o k91-pen" data-id="${o.id}" d="${o.pts.map((q,i)=>(i?'L':'M')+(q[0]*1000).toFixed(1)+' '+(q[1]*1000).toFixed(1)).join(' ')}" stroke="${o.c}" stroke-width="${(o.w||.0035)*1000}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="opacity:${o.o||1}"/>`;
  });
  lay.innerHTML=(svg?`<svg class="k91-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">${svg}</svg>`:'')+h;
  if(keepSel)lay.appendChild(keepSel);
  boldPaint(el,L.filter(o=>o.t==='bd'));
}
const pos=r=>`left:${(r[0]*100).toFixed(3)}%;top:${(r[1]*100).toFixed(3)}%;width:${((r[2]-r[0])*100).toFixed(3)}%;height:${((r[3]-r[1])*100).toFixed(3)}%`;
const hand=s=>s?'<b class="k91-h" data-h="se"></b><b class="k91-h" data-h="nw"></b><button class="k91-odel" data-od="1" title="Supprimer"><span class="ms">delete</span></button>':'';
/* gras : les lettres de la page sont redessinées un peu décalées (elles s'épaississent), sur un calque « darken » */
function boldPaint(el,L){
  let c=el.querySelector('.k91-bdc');
  if(!L.length){if(c)c.remove();return;}
  const base=el.querySelector('canvas');if(!base||!base.width)return;
  if(!c){c=D.createElement('canvas');c.className='k91-bdc';el.querySelector('.k91-ed').before(c);}
  c.width=base.width;c.height=base.height;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  /* v92 : chaque copie décalée « assombrit » au lieu de remplacer la précédente (avant : seule la dernière copie restait → aucun épaississement) */
  x.globalCompositeOperation='darken';
  /* v92 : épaisseur proportionnelle à la taille des lettres (avant : 1 pixel → on ne voyait presque rien) */
  L.forEach(o=>o.rects.forEach(r=>{const sx=r[0]*base.width,sy=r[1]*base.height,sw=(r[2]-r[0])*base.width,sh=(r[3]-r[1])*base.height;
    const k=Math.max(1.2,sh*.07);
    [[-.5,0],[-.17,0],[.17,0],[.5,0],[-.33,.3],[0,.3],[.33,.3],[0,-.2]].forEach(([dx,dy])=>x.drawImage(base,sx,sy,sw,sh,sx+dx*k,sy+dy*k,sw,sh));}));
}
/* agrandir une zone (image, schéma) : redessinée en haute définition, posée à côté en plus grand */
async function zoomZone(el,r){
  const V=VV();if(!V)return;
  const doc=el.dataset.doc,p=+el.dataset.p,pdf=V.pdf[doc];if(!pdf)return;
  try{
    const page=await pdf.getPage(p),v1=page.getViewport({scale:1}),scale=Math.min(4,2600/v1.width);
    const vp=page.getViewport({scale}),cv=D.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    const sx=r[0]*cv.width,sy=r[1]*cv.height,sw=Math.max(4,(r[2]-r[0])*cv.width),sh=Math.max(4,(r[3]-r[1])*cv.height);
    const out=D.createElement('canvas');out.width=Math.round(sw);out.height=Math.round(sh);out.getContext('2d').drawImage(cv,sx,sy,sw,sh,0,0,sw,sh);
    const src=out.toDataURL('image/jpeg',.9);
    const k=Math.min(1.7,.94/(r[2]-r[0]));let w=(r[2]-r[0])*k,h=(r[3]-r[1])*k*(el.clientWidth/el.clientHeight)/(el.clientWidth/el.clientHeight);
    h=(r[3]-r[1])*k;
    const x=clamp(r[0]-(w-(r[2]-r[0]))/2,.02,.98-w),y=clamp(r[1],.01,.99-h);
    edAdd(doc,{t:'img',p,x,y,w,h,src,zoom:1});
    API()&&API().toast('Zone agrandie : déplace-la, redimensionne-la (coin) ou supprime-la (poubelle)',null,3500);
  }catch(e){console.warn('[v91] zoom',e);}
}
/* images : fichier, coller, glisser-déposer */
function readImg(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(file);});}
async function shrink(src){
  return new Promise(res=>{const im=new Image();im.onload=()=>{const M=1800,k=Math.min(1,M/Math.max(im.width,im.height));
    if(k===1&&src.length<900000){res({src,w:im.width,h:im.height});return;}
    const c=D.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    res({src:c.toDataURL(/png/.test(src.slice(0,30))&&src.length<1500000?'image/png':'image/jpeg',.88),w:c.width,h:c.height});};im.onerror=()=>res(null);im.src=src;});
}
async function addImage(src,el,fx,fy){
  const V=VV();if(!V)return;
  el=el||curPage();if(!el)return;
  const im=await shrink(src);if(!im)return;
  const pw=el.clientWidth,ph=el.clientHeight;let w=Math.min(.5,im.w/pw),h=w*pw*im.h/im.w/ph;if(h>.6){h=.6;w=h*ph*im.w/im.h/pw;}
  const x=clamp((fx!=null?fx:.5)-w/2,.01,.99-w),y=clamp((fy!=null?fy:.3)-h/2,.01,.99-h);
  edAdd(el.dataset.doc,{t:'img',p:+el.dataset.p,x,y,w,h,src:im.src});
  API()&&API().toast('Image ajoutée : glisse-la où tu veux, coin = taille',null,3000);
}
function curPage(){
  const V=VV();if(!V)return null;const a=API(),doc=a.isSplit()?(V.focusDoc||'course'):V.doc;const S=a.sc(doc);if(!S)return null;
  const y=S.getBoundingClientRect().top+S.clientHeight/2;
  for(const el of S.querySelectorAll('.ca-page')){const r=el.getBoundingClientRect();if(r.bottom>y)return el;}return null;
}
function pickImage(el,fx,fy){const i=D.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files&&i.files[0];if(f)addImage(await readImg(f),el,fx,fy);};i.click();}

/* barre d'outils « Modifier » */
const TOOLS=[['sel','arrow_selector_tool','Sélectionner du texte / déplacer'],['hl','ink_highlighter','Surligner'],['bd','format_bold','Gras'],['ul','format_underlined','Souligner'],['st','strikethrough_s','Barrer'],['wo','ink_eraser','Effacer des mots (cache blanc)'],['tx','title','Écrire du texte'],['pen','stylus','Stylo'],['note','sticky_note_2','Note'],['zoom','zoom_out_map','Agrandir une image / une zone'],['img','add_photo_alternate','Ajouter une image'],['er','delete_sweep','Gomme (supprimer une modification)']];
function edToolbar(){
  let tb=$('k91-edtb');
  if(!ED.on){if(tb&&!tb.classList.contains('k91-out')){tb.classList.add('k91-out');setTimeout(()=>tb.remove(),220);}const v=$('ca-viewer');if(v){v.classList.remove('k91-ed-on');v.removeAttribute('data-k91tool');}return;}
  const v=$('ca-viewer');if(!v)return;v.classList.add('k91-ed-on');v.dataset.k91tool=ED.tool;
  if(tb&&tb.classList.contains('k91-out')){tb.remove();tb=null;}
  const fresh=!tb;
  if(!tb){tb=D.createElement('div');tb.id='k91-edtb';tb.className='k91-edtb';v.querySelector('.ca-body').appendChild(tb);
    tb.addEventListener('click',e=>{const b=e.target.closest('[data-et],[data-ec],[data-ea]');if(!b||b.disabled)return;
      if(b.dataset.et){if(b.dataset.et==='img'){pickImage();return;}ED.tool=b.dataset.et;edToolbar();}
      else if(b.dataset.ec){if(isInk()){ED.cl=b.dataset.ec;SS('kp_k91_cl',ED.cl);}else{ED.c=b.dataset.ec;SS('kp_k91_c',ED.c);if(ED.tool!=='hl')ED.tool='hl';}edToolbar();}
      else{const a=b.dataset.ea;if(a==='undo')edUndo(false);else if(a==='redo')edUndo(true);else if(a==='close'){ED.on=false;edToolbar();edBtn();}
        else if(a==='int'){const o=[.3,.45,.65,.85];ED.o=o[(o.indexOf(ED.o)+1)%o.length];SS('kp_k91_o',ED.o);edToolbar();}
        else if(a==='cplus'){const inp=tb.querySelector('.k91-cin');inp.value=isInk()?ED.cl:ED.c;inp.click();}}});
    tb.addEventListener('change',e=>{if(!e.target.classList.contains('k91-cin'))return;const c=e.target.value;if(isInk()){ED.cl=c;SS('kp_k91_cl',c);ccAdd('ink',c);}else{ED.c=c;SS('kp_k91_c',c);ccAdd('hl',c);if(ED.tool!=='hl')ED.tool='hl';}edToolbar();});
  }
  const ink=isInk(),pal=(ink?INK:HLC).concat(CC(ink?'ink':'hl').filter(c=>!(ink?INK:HLC).includes(c))),cur=ink?ED.cl:ED.c;
  tb.classList.toggle('k91-fresh',fresh);
  tb.innerHTML=TOOLS.map((t,k)=>`<button data-et="${t[0]}" class="${ED.tool===t[0]?'on':''}" title="${t[2]}" style="--i:${k}"><span class="ms">${t[1]}</span></button>`).join('')
    +`<span class="k91-sep"></span><span class="k91-pal${ink?' ink':''}" title="${ink?'Couleur de l’encre':'Couleur du surligneur'}">${pal.map(c=>`<i data-ec="${c}" class="${cur.toLowerCase()===c.toLowerCase()?'on':''}" style="background:${c}"></i>`).join('')}</span>
    <button data-ea="cplus" class="k91-cplus" title="Choisir une autre couleur"><span class="ms">palette</span></button><input type="color" class="k91-cin" tabindex="-1">
    ${ink?'':`<button data-ea="int" title="Intensité du surligneur"><span class="k91-int" style="--o:${ED.o};background:${ED.c}"></span></button>`}
    <span class="k91-sep"></span><button data-ea="undo" title="Annuler (Ctrl/⌘ + Z)"><span class="ms">undo</span></button><button data-ea="redo" title="Rétablir (Ctrl/⌘ + Maj + Z)"><span class="ms">redo</span></button>
    <button data-ea="close" class="k91-tbx" title="Terminer"><span class="ms">check</span>Terminé</button>`;
  edTbState();
}
function edBtn(){const b=$('k91-edb');if(b)b.classList.toggle('on',ED.on);}

/* ═════════════════════ 4. Souris : sélection, outils, objets ═════════════════════ */
let PD=null,justSel=0,HV=null;
function pagePt(el,e){const b=el.getBoundingClientRect();return {x:clamp((e.clientX-b.left)/b.width,0,1),y:clamp((e.clientY-b.top)/b.height,0,1),b};}
async function onDown(e){
  const V=VV();if(!V||e.button!==0)return;
  const el=e.target.closest('#ca-viewer .ca-page');if(!el)return;
  if(V.placing)return;   /* « Ajouter un passage » : c'est cours-annales.js qui trace */
  if(e.target.closest('.ca-mkx,.k91-odel,#k91-selbar,.k91-note'))return;
  const doc=el.dataset.doc,pt=pagePt(el,e);
  /* objet (image, texte) : déplacer / redimensionner */
  const ob=e.target.closest('.k91-tx,.k91-img');
  if(ob&&(ED.on||ob.classList.contains('k91-img'))&&ED.tool!=='er'){
    const o=edList(doc).find(x=>x.id===ob.dataset.id);if(!o)return;
    if(ED.selId!==o.id){ED.selId=o.id;edDraw(el);}
    const hnd=e.target.closest('.k91-h');
    PD={k:'obj',el,doc,o,h:hnd?hnd.dataset.h:null,x0:pt.x,y0:pt.y,ox:o.x,oy:o.y,ow:o.w,oh:o.h,moved:false,id:e.pointerId,pushed:false};
    e.preventDefault();return;
  }
  if(ED.selId){ED.selId=null;edDraw(el);}
  if(ED.on&&ED.tool==='er'){const t=e.target.closest('.k91-o');if(t){edPush(doc);const V2=VV();V2.P.ed[doc]=edList(doc).filter(x=>x.id!==t.dataset.id);edSave();edDraw(el);}e.preventDefault();return;}
  if(ED.on&&ED.tool==='tx'){e.preventDefault();const o=edAdd(doc,{t:'tx',p:+el.dataset.p,x:pt.x,y:pt.y-.008,w:.3,h:.03,text:'',fs:.016,color:ED.cl,bold:false});setTimeout(()=>txEdit(el,o),30);return;}
  if(ED.on&&ED.tool==='note'){e.preventDefault();const v=typeof kcPrompt==='function'?await kcPrompt('Ta note','',{ok:'Ajouter',icon:'sticky_note_2',multi:true}):null;if(v&&String(v).trim())edAdd(doc,{t:'note',p:+el.dataset.p,x:pt.x,y:pt.y,text:String(v).trim()});return;}
  const T=await pageText(doc,+el.dataset.p);
  const free=e.altKey||(ED.on&&(ED.tool==='zoom'||ED.tool==='pen'));
  PD={k:ED.on&&ED.tool==='pen'?'pen':free?'rect':'txt',el,doc,T,x0:pt.x,y0:pt.y,moved:false,id:e.pointerId,pts:[[pt.x,pt.y]]};
  if(PD.k==='txt'&&T){const w=wordAt(T,pt.x,pt.y);PD.i0=w.i;PD.near=w.i>=0&&w.d<.02;if(!PD.near)PD.k='rect';}
  else if(PD.k==='txt')PD.k='rect';
}
D.addEventListener('pointerdown',onDown);
D.addEventListener('pointermove',onMove,{passive:false});
D.addEventListener('pointerup',onUp);
D.addEventListener('pointercancel',()=>{PD=null;});
function onMove(e){
  if(!PD||e.pointerId!==PD.id){hoverTr(e);return;}
  const {el}=PD,pt=pagePt(el,e);
  if(!PD.moved&&Math.abs(pt.x-PD.x0)*pt.b.width<5&&Math.abs(pt.y-PD.y0)*pt.b.height<5)return;
  if(!PD.moved){PD.moved=true;try{el.setPointerCapture(e.pointerId);}catch(_){}if(PD.k!=='obj'){selClear();SEL.el=el;}}
  e.preventDefault();
  if(PD.k==='obj'){const o=PD.o;if(!PD.pushed){edPush(PD.doc);PD.pushed=true;}
    const dx=pt.x-PD.x0,dy=pt.y-PD.y0;
    if(PD.h==='se'){o.w=clamp(PD.ow+dx,.03,1-o.x);o.h=o.t==='img'?o.w*PD.oh/PD.ow:clamp(PD.oh+dy,.015,1-o.y);}
    else if(PD.h==='nw'){const nw=clamp(PD.ow-dx,.03,PD.ox+PD.ow);o.x=PD.ox+PD.ow-nw;o.w=nw;if(o.t==='img'){const nh=nw*PD.oh/PD.ow;o.y=PD.oy+PD.oh-nh;o.h=nh;}else{o.y=clamp(PD.oy+dy,0,PD.oy+PD.oh-.015);o.h=PD.oh-(o.y-PD.oy);}}
    else{o.x=clamp(PD.ox+dx,-o.w*.5,1-o.w*.5);o.y=clamp(PD.oy+dy,-o.h*.5,1-o.h*.5);}
    const d=el.querySelector(`.k91-o[data-id="${o.id}"]`);if(d){d.style.left=o.x*100+'%';d.style.top=o.y*100+'%';d.style.width=o.w*100+'%';if(o.t==='img')d.style.height=o.h*100+'%';else d.style.minHeight=o.h*100+'%';}
    return;}
  if(PD.k==='pen'){PD.pts.push([pt.x,pt.y]);let s=el.querySelector('.k91-penlive');if(!s){s=D.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','k91-svg k91-penlive');s.setAttribute('viewBox','0 0 1000 1000');s.setAttribute('preserveAspectRatio','none');el.querySelector('.k91-ed').appendChild(s);}
    s.innerHTML=`<path d="${PD.pts.map((q,i)=>(i?'L':'M')+q[0]*1000+' '+q[1]*1000).join(' ')}" stroke="${ED.cl}" stroke-width="${ED.w*1000}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;return;}
  if(PD.k==='rect'){SEL.words=[];SEL.rect=[Math.min(PD.x0,pt.x),Math.min(PD.y0,pt.y),Math.max(PD.x0,pt.x),Math.max(PD.y0,pt.y)];selDraw();return;}
  if(PD.k==='txt'&&PD.T){const w=wordAt(PD.T,pt.x,pt.y);if(w.i<0||PD.i0<0)return;const a=Math.min(PD.i0,w.i),b=Math.max(PD.i0,w.i);SEL.words=PD.T.words.slice(a,b+1);SEL.rect=null;selDraw();}
}
function onUp(e){
  if(!PD||e.pointerId!==PD.id)return;
  const d=PD;PD=null;
  if(!d.moved){if(d.k==='obj'&&ED.on&&d.o.t==='tx'&&e.detail>=2)txEdit(d.el,d.o);return;}
  justSel=Date.now();
  if(d.k==='obj'){edSave();edDraw(d.el);return;}
  if(d.k==='pen'){const s=d.el.querySelector('.k91-penlive');if(s)s.remove();if(d.pts.length>1)edAdd(d.doc,{t:'pen',p:+d.el.dataset.p,pts:d.pts.filter((q,i)=>i%2===0||i===d.pts.length-1),c:ED.cl,w:ED.w});return;}
  if(!SEL.words.length&&!SEL.rect){selClear();return;}
  if(SEL.rect&&((SEL.rect[2]-SEL.rect[0])<.01||(SEL.rect[3]-SEL.rect[1])<.006)){selClear();return;}
  /* outil actif → appliqué tout de suite ; sinon barre d'actions (Traduire, Surligner…) */
  if(ED.on&&ED.tool!=='sel'){
    const map={hl:'hl',bd:'bd',ul:'ul',st:'st',wo:'wo',zoom:'zoom'};const a=map[ED.tool];
    if(a&&(SEL.words.length||['hl','wo','zoom'].includes(a))){selAct(a);return;}
  }
  selBar();
}
/* le clic qui termine une sélection ne doit pas ouvrir un passage / une question */
D.addEventListener('click',e=>{if(Date.now()-justSel<350&&e.target.closest&&e.target.closest('#ca-viewer .ca-page')){e.stopPropagation();e.preventDefault();}},true);
D.addEventListener('pointerdown',e=>{if(SEL.el&&e.button===0&&!e.target.closest('#k91-selbar,#k91-trpop,.k91-pop'))selClear();},true);
/* double-clic sur un mot → sa traduction */
D.addEventListener('dblclick',async e=>{
  const el=e.target.closest&&e.target.closest('#ca-viewer .ca-page');if(!el||e.target.closest('.k91-tx,.k91-img,.k91-note'))return;
  if(ED.on&&ED.tool!=='sel')return;
  const T=await pageText(el.dataset.doc,+el.dataset.p);if(!T)return;const pt=pagePt(el,e),w=wordAt(T,pt.x,pt.y);if(w.i<0||w.d>.02)return;
  e.preventDefault();selClear();SEL.el=el;SEL.words=[T.words[w.i]];selDraw();
  const word=fixText(T.words[w.i].t).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');if(!word)return;
  const sel=el.querySelector('.k91-sel i');trPop(word,sel||el,true);
},true);
/* traduction au survol (option) */
function hoverTr(e){
  if(!TRS.hover||PD)return;
  const el=e.target.closest&&e.target.closest('#ca-viewer .ca-page');
  clearTimeout(HV&&HV.t);
  if(!el){const o=D.querySelector('.k91-hvb');if(o)o.remove();return;}
  const pt=pagePt(el,e);
  HV={t:setTimeout(async()=>{
    const T=await pageText(el.dataset.doc,+el.dataset.p);if(!T)return;
    const b=T.blocks.find(b=>pt.x>=b.x0-.005&&pt.x<=b.x1+.005&&pt.y>=b.y0-.004&&pt.y<=b.y1+.004);
    D.querySelectorAll('.k91-hvb').forEach(x=>x.remove());if(!b||$('k91-trpop'))return;
    /* la phrase sous la souris (pas tout le paragraphe s'il est long) */
    let txt=b.t;if(txt.length>260){const ws=T.words.filter(w=>b.lines.some(l=>l.w.includes(w)));const near=wordAt({words:ws},pt.x,pt.y).i;
      if(near>=0){const all=ws.map(w=>w.t).join(' '),pos=ws.slice(0,near).map(w=>w.t).join(' ').length;const st=Math.max(all.lastIndexOf('. ',pos)+1,0),en=all.indexOf('. ',pos);txt=fixText(all.slice(st,en<0?all.length:en+1));}}
    const o=D.createElement('div');o.className='k91-hvb';o.style.cssText=pos([b.x0-.004,b.y0-.003,b.x1+.004,b.y1+.003]);el.querySelector('.k91-ed').appendChild(o);
    trPop(txt,o);
  },650)};
}

/* éditer un texte ajouté */
function txEdit(el,o){
  const d=el.querySelector(`.k91-tx[data-id="${o.id}"]`);if(!d)return;
  d.querySelectorAll('.k91-h,.k91-odel').forEach(x=>x.remove());
  d.contentEditable='true';d.classList.add('editing');d.focus();
  const r=D.createRange();r.selectNodeContents(d);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);
  const bar=D.createElement('div');bar.className='k91-txbar';
  bar.innerHTML=`<button data-x="b" class="${o.bold?'on':''}"><span class="ms">format_bold</span></button><button data-x="m"><span class="ms">text_decrease</span></button><button data-x="p"><span class="ms">text_increase</span></button>${['#1f2a44','#d32f2f','#1565c0','#2e7d32','#ef6c00','#6a1b9a','#000000','#ffffff'].map(c=>`<i data-xc="${c}" style="background:${c}"></i>`).join('')}<button data-x="bg" title="Fond blanc derrière le texte" class="${o.bg?'on':''}"><span class="ms">format_color_fill</span></button><button data-x="ok" class="k91-pri"><span class="ms">check</span></button>`;
  D.body.appendChild(bar);const rr=d.getBoundingClientRect();bar.style.left=Math.round(clamp(rr.left,8,innerWidth-bar.offsetWidth-8))+'px';bar.style.top=Math.round(Math.max(8,rr.top-bar.offsetHeight-8))+'px';
  const done=()=>{o.text=d.innerText.replace(/\n$/,'');bar.remove();d.contentEditable='false';
    if(!o.text.trim()){const V=VV();V.P.ed[el.dataset.doc]=edList(el.dataset.doc).filter(x=>x.id!==o.id);}
    edSave();edDraw(el);};
  bar.addEventListener('pointerdown',ev=>ev.preventDefault());
  bar.addEventListener('click',ev=>{const b=ev.target.closest('[data-x],[data-xc]');if(!b)return;
    if(b.dataset.xc){o.color=b.dataset.xc;d.style.color=o.color;return;}
    const x=b.dataset.x;if(x==='b'){o.bold=!o.bold;d.style.fontWeight=o.bold?'800':'';b.classList.toggle('on',o.bold);}
    else if(x==='m'||x==='p'){o.fs=clamp(o.fs*(x==='p'?1.15:1/1.15),.006,.08);d.style.fontSize=(o.fs*el.clientHeight).toFixed(1)+'px';}
    else if(x==='bg'){o.bg=o.bg?null:'#ffffff';d.style.background=o.bg||'';b.classList.toggle('on',!!o.bg);}
    else if(x==='ok')d.blur();});
  d.addEventListener('blur',()=>setTimeout(()=>{if(!bar.matches(':hover'))done();else d.focus();},120),{once:false});
  d.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.stopPropagation();d.blur();}});
}
/* boutons des objets (poubelle) + clic sur une image agrandie = plein écran */
D.addEventListener('click',e=>{
  const del=e.target.closest&&e.target.closest('#ca-viewer .k91-odel');
  if(del){e.stopPropagation();const o=del.closest('.k91-o'),el=del.closest('.ca-page');if(!o||!el)return;edPush(el.dataset.doc);const V=VV();V.P.ed[el.dataset.doc]=edList(el.dataset.doc).filter(x=>x.id!==o.dataset.id);ED.selId=null;edSave();edDraw(el);return;}
  const nt=e.target.closest&&e.target.closest('#ca-viewer .k91-note');
  if(nt){e.stopPropagation();nt.classList.toggle('open');return;}
},true);
D.addEventListener('dblclick',e=>{const im=e.target.closest&&e.target.closest('#ca-viewer .k91-img');if(!im)return;e.stopPropagation();const i=im.querySelector('img');if(i)lightbox(i.src);},true);
function lightbox(src){const o=D.createElement('div');o.className='k91-lb';o.innerHTML=`<img src="${src}" alt=""><button class="k91-x"><span class="ms">close</span></button>`;D.body.appendChild(o);o.addEventListener('click',()=>o.remove());}
/* clavier : supprimer l'objet choisi, annuler / rétablir */
D.addEventListener('keydown',e=>{
  if(!$('ca-viewer')||(e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]')))return;
  if((e.key==='Delete'||e.key==='Backspace')&&ED.selId){const V=VV();for(const doc of ['course','annale']){const L=edList(doc),o=L.find(x=>x.id===ED.selId);if(o){edPush(doc);V.P.ed[doc]=L.filter(x=>x!==o);ED.selId=null;edSave();edDrawPage(doc,o.p);e.preventDefault();return;}}}
  if((e.metaKey||e.ctrlKey)&&(e.key==='z'||e.key==='Z'||e.key==='y')){const V=VV(),hn=V&&V.P.hist?V.P.hist.length:0,redo=e.shiftKey||e.key==='y';
    if(ED.on||((redo?ED.redo.length:ED.undo.length)&&hn<=ED.histN)){e.preventDefault();e.stopPropagation();edUndo(redo);}}
  if(e.key==='Escape'){if(SEL.el){selClear();e.stopPropagation();}else if(ED.on&&ED.tool!=='sel'){ED.tool='sel';edToolbar();e.stopPropagation();}}
},true);
/* coller une capture d'écran */
D.addEventListener('paste',async e=>{
  if(!$('ca-viewer')||(e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]')))return;
  const it=[...(e.clipboardData&&e.clipboardData.items||[])].find(i=>i.type.startsWith('image/'));if(!it)return;
  e.preventDefault();const f=it.getAsFile();if(f)addImage(await readImg(f),MENU_AT&&MENU_AT.el,MENU_AT&&MENU_AT.x,MENU_AT&&MENU_AT.y);MENU_AT=null;
});
/* glisser-déposer une image sur une page */
D.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('#ca-viewer .ca-page')&&[...(e.dataTransfer&&e.dataTransfer.items||[])].some(i=>i.kind==='file')){e.preventDefault();}});
D.addEventListener('drop',async e=>{const el=e.target.closest&&e.target.closest('#ca-viewer .ca-page');if(!el)return;const f=[...(e.dataTransfer.files||[])].find(f=>f.type.startsWith('image/'));if(!f)return;e.preventDefault();const pt=pagePt(el,e);addImage(await readImg(f),el,pt.x,pt.y);});
/* clic droit sur une page */
let MENU_AT=null;
D.addEventListener('contextmenu',async e=>{
  const el=e.target.closest&&e.target.closest('#ca-viewer .ca-page');if(!el)return;
  e.preventDefault();const pt=pagePt(el,e);MENU_AT={el,x:pt.x,y:pt.y};
  D.querySelectorAll('.k91-ctx').forEach(x=>x.remove());
  const T=await pageText(el.dataset.doc,+el.dataset.p);const b=T&&T.blocks.find(b=>pt.x>=b.x0-.005&&pt.x<=b.x1+.005&&pt.y>=b.y0-.004&&pt.y<=b.y1+.004);
  const ob=e.target.closest('.k91-o');
  const m=D.createElement('div');m.className='k91-ctx k91-pop';
  m.innerHTML=`${SEL.words.length?`<button data-cx="trsel"><span class="ms">translate</span>Traduire la sélection</button>`:''}${b?`<button data-cx="trb"><span class="ms">translate</span>Traduire ce paragraphe</button>`:''}
    <button data-cx="paste"><span class="ms">content_paste</span>Coller une image ici<small>⌘/Ctrl + V</small></button>
    <button data-cx="img"><span class="ms">add_photo_alternate</span>Ajouter une image…</button>
    <button data-cx="tx"><span class="ms">title</span>Écrire du texte ici</button>
    <button data-cx="note"><span class="ms">sticky_note_2</span>Ajouter une note ici</button>
    <button data-cx="zoom"><span class="ms">zoom_out_map</span>Agrandir une image / une zone…</button>
    ${ob?'<hr><button data-cx="del" class="k91-danger"><span class="ms">delete</span>Supprimer cette modification</button>':''}`;
  D.body.appendChild(m);
  m.style.left=Math.round(clamp(e.clientX,8,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.round(clamp(e.clientY,8,innerHeight-m.offsetHeight-8))+'px';
  m.addEventListener('pointerdown',ev=>ev.stopPropagation());
  m.addEventListener('click',async ev=>{const x=ev.target.closest('[data-cx]');if(!x)return;m.remove();const a=x.dataset.cx,doc=el.dataset.doc;
    if(a==='trsel')trSel();
    else if(a==='trb'){const ws=b.lines.flatMap(l=>l.w);selClear();SEL.el=el;SEL.words=ws;trSel();}
    else if(a==='paste'){
      try{const items=await navigator.clipboard.read();for(const it of items){const ty=it.types.find(t=>t.startsWith('image/'));if(ty){const bl=await it.getType(ty);addImage(await readImg(bl),el,pt.x,pt.y);return;}}
        notify('Pas d’image dans le presse-papiers : fais une capture (⌘ + Ctrl + Maj + 4 sur Mac) puis réessaie','err');}
      catch(err){notify('Appuie sur ⌘/Ctrl + V pour coller ton image','ok');}}
    else if(a==='img')pickImage(el,pt.x,pt.y);
    else if(a==='tx'){const o=edAdd(doc,{t:'tx',p:+el.dataset.p,x:pt.x,y:pt.y-.008,w:.3,h:.03,text:'',fs:.016,color:'#1f2a44'});if(!ED.on){ED.on=true;ED.tool='sel';edToolbar();edBtn();}setTimeout(()=>txEdit(el,o),30);}
    else if(a==='note'){const v=typeof kcPrompt==='function'?await kcPrompt('Ta note','',{ok:'Ajouter',icon:'sticky_note_2',multi:true}):null;if(v&&String(v).trim())edAdd(doc,{t:'note',p:+el.dataset.p,x:pt.x,y:pt.y,text:String(v).trim()});}
    else if(a==='zoom'){ED.on=true;ED.tool='zoom';edToolbar();edBtn();API()&&API().toast('Trace un cadre autour de l’image à agrandir',null,2600);}
    else if(a==='del'&&ob){edPush(doc);const V=VV();V.P.ed[doc]=edList(doc).filter(o=>o.id!==ob.dataset.id);edSave();edDraw(el);}
  });
  outsideClose(m);
},true);

/* ═════════════════════ 5. Ambiance + en-tête ═════════════════════ */
let SP_HOME=null,T0=0,TT=null;
function header(){
  const v=$('ca-viewer');if(!v)return;
  const top=v.querySelector('.ca-top');if(!top||top.querySelector('.k91-hg'))return;
  const g=D.createElement('div');g.className='k91-hg';
  g.innerHTML=`<span class="k91-nav" id="k91-nav"><button class="ca-ib" id="k91-back" title="Revenir à l’endroit d’avant (Alt + ←)" disabled><span class="ms">chevron_left</span></button><button class="ca-ib" id="k91-fwd" title="Revenir à l’endroit d’après (Alt + →)" disabled><span class="ms">chevron_right</span></button></span>
    <span class="k91-clock" id="k91-clock" title="Temps passé sur ce cours aujourd’hui"><span class="ms">timer</span><b>0:00</b></span>
    <button class="ca-ib" id="k91-mus" title="Musique (ta playlist)"><span class="ms">queue_music</span></button>
    <button class="ca-ib" id="k91-amb" title="Sons d’ambiance (pluie, café, forêt…)"><span class="ms">graphic_eq</span></button>
    <button class="ca-ib" id="k91-night" title="Lecture de nuit (pages sombres)"><span class="ms">dark_mode</span></button>
    <span class="k91-vsep"></span>
    <button class="ca-ib" id="k91-trb" title="Traduire (tout le document, une sélection, un mot…)"><span class="ms">translate</span></button>
    <button class="ca-ib" id="k91-edb" title="Modifier le PDF : surligner, gras, effacer, écrire, images…"><span class="ms">edit_document</span></button>`;
  const ref=top.querySelector('.ca-legend')||top.querySelector('.ca-zoom');top.insertBefore(g,ref);
  g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
    if(b.id==='k91-back'||b.id==='k91-fwd'){navGo(b.id==='k91-back'?-1:1);return;}
    if(b.id==='k91-mus'){if(typeof window.kcMusicDock==='function')window.kcMusicDock();else notify('Musique indisponible','err');}
    else if(b.id==='k91-amb'){if(typeof window.kcAmbOpen==='function')window.kcAmbOpen({currentTarget:b,stopPropagation(){}});}
    else if(b.id==='k91-night'){const on=!v.classList.contains('k91-night');v.classList.toggle('k91-night',on);SS('kp_k91_night',on?'1':'0');b.classList.toggle('on',on);}
    else if(b.id==='k91-trb')trMenu(b);
    else if(b.id==='k91-edb'){ED.on=!ED.on;if(ED.on&&ED.tool==='sel')ED.tool='hl';edToolbar();edBtn();if(ED.on)API()&&API().toast('Modifier le PDF : choisis un outil en bas, puis glisse sur le texte. Clic droit = images, texte, notes.',null,4200);}
  });
  if(LS('kp_k91_night','0')==='1'){v.classList.add('k91-night');$('k91-night').classList.add('on');}
  /* Spotify : le vrai lecteur dans l'en-tête, comme dans le QCM */
  const tb=$('sp-topbar');
  if(tb&&D.body.classList.contains('sp-on')){if(!SP_HOME&&tb.parentNode&&!top.contains(tb))SP_HOME={p:tb.parentNode,n:tb.nextSibling};top.insertBefore(tb,g);tb.classList.add('kq-in','k91-in');}
  /* minuteur de lecture */
  T0=Date.now();const k='kp_k91_time',day=new Date().toDateString();let st=J(k,{});if(st.d!==day)st={d:day,s:{}};
  const id=VV()&&VV().P.id;const base=(st.s[id]||0);
  clearInterval(TT);TT=setInterval(()=>{const c=$('k91-clock');if(!c){clearInterval(TT);return;}if(D.hidden)return;
    const s=base+Math.round((Date.now()-T0)/1000),m=Math.floor(s/60);c.querySelector('b').textContent=(m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+':'+String(s%60).padStart(2,'0'));
    if(s%15===0){const o=J(k,{});if(o.d!==day){o.d=day;o.s={};}o.s[id]=s;SS(k,JSON.stringify(o));}},1000);
  tdUi();edBtn();topApply();navUi();
  /* Spotify arrive parfois après : on range à nouveau */
  setTimeout(topApply,800);setTimeout(()=>{topApply();tocFadeAll();},2500);
}
function spBack(){const tb=$('sp-topbar');if(tb&&tb.classList.contains('k91-in')&&SP_HOME){try{SP_HOME.p.insertBefore(tb,SP_HOME.n&&SP_HOME.n.parentNode===SP_HOME.p?SP_HOME.n:null);}catch(e){SP_HOME.p.appendChild(tb);}tb.classList.remove('kq-in','k91-in');}}
new MutationObserver(ms=>{
  for(const m of ms){
    m.addedNodes.forEach(n=>{if(n.id==='ca-viewer')setTimeout(()=>{header();},30);});
    m.removedNodes.forEach(n=>{if(n.id==='ca-viewer'){spBack();ED.on=false;selClear();TS.length=0;NAV.back=[];NAV.fwd=[];NAV.settled={};NAV.last={};D.querySelectorAll('#k91-tsbar,.k91-topm,.k91-cpop').forEach(x=>x.remove());clearInterval(TT);D.querySelectorAll('.k91-pop,.k91-selbar,.k91-trpop').forEach(x=>x.remove());}});
  }
}).observe(D.body,{childList:true});
/* chaque page dessinée → traduction + modifications */
D.addEventListener('ca-rendered',e=>{const el=e.target;edDraw(el);tdPage(el);TS.filter(t=>t.doc===el.dataset.doc&&t.p===+el.dataset.p).forEach(t=>tsDraw(t));if(window.kcFitQz&&el.dataset.doc==='annale')window.kcFitQz(el);});

/* ═════════════════════ 6. v92 : revenir en arrière / en avant dans le document ═════════════════════ */
const NAV={back:[],fwd:[],settled:{},last:{},wheel:0,busy:0};
function navCur(doc){const a=API(),A=a&&a.anchorsGet();return A&&A[doc]&&A[doc].p?{doc,A:Object.assign({},A[doc])}:null;}
function navSame(a,b){return a&&b&&a.doc===b.doc&&a.A.p===b.A.p&&Math.abs(a.A.f-b.A.f)<.08;}
function navPush(doc){
  if(NAV.busy>Date.now())return;
  const c=NAV.settled[doc]||navCur(doc);if(!c)return;
  if(navSame(NAV.back[NAV.back.length-1],c))return;
  NAV.back.push(c);if(NAV.back.length>60)NAV.back.shift();NAV.fwd=[];navUi();
}
window.kcNavPush=navPush;
function navGo(dir){
  const from=dir<0?NAV.back:NAV.fwd,to=dir<0?NAV.fwd:NAV.back;const h=from.pop();if(!h)return;
  const cur=navCur(h.doc);if(cur)to.push(cur);
  const a=API();if(!a)return;
  const S=a.sc(h.doc);if(S&&S.hidden){const sw=D.querySelector(`#ca-viewer [data-a="doc"][data-d="${h.doc}"]`);if(sw)sw.click();}
  NAV.busy=Date.now()+500;
  if(a.prime)a.prime(h.doc,h.A.p);
  a.anchorRestore(h.doc,h.A);
  setTimeout(()=>{a.anchorRestore(h.doc,h.A);NAV.settled[h.doc]=navCur(h.doc);},120);
  const box=S&&S.querySelector('.ca-pages');if(box&&box.animate)box.animate([{opacity:.3,transform:`translateX(${dir<0?-14:14}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
  navUi();
}
function navUi(){const b=$('k91-back'),f=$('k91-fwd');if(b)b.disabled=!NAV.back.length;if(f)f.disabled=!NAV.fwd.length;}
/* un grand saut (thème, question, lien) = une étape ; la position « posée » d'avant le saut est gardée */
D.addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('#ca-viewer .ca-scroll'))NAV.wheel=Date.now();},{passive:true,capture:true});
D.addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End| )/.test(e.key))NAV.wheel=Date.now();},true);
D.addEventListener('scroll',e=>{
  const S=e.target;if(!S||!S.classList||!S.classList.contains('ca-scroll')||!S.closest('#ca-viewer'))return;
  const doc=S.dataset.doc,y=S.scrollTop,prev=NAV.last[doc];NAV.last[doc]=y;
  if(prev!=null&&Math.abs(y-prev)>S.clientHeight*1.3&&Date.now()-NAV.wheel>250&&!D.body.classList.contains('ca-resizing'))navPush(doc);
  clearTimeout(NAV['t'+doc]);NAV['t'+doc]=setTimeout(()=>{NAV.settled[doc]=navCur(doc);},450);
},true);
D.addEventListener('keydown',e=>{
  if(!$('ca-viewer')||(e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]')))return;
  if(e.altKey&&!e.metaKey&&!e.ctrlKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();e.stopPropagation();navGo(e.key==='ArrowLeft'?-1:1);}
},true);
/* boutons « précédent / suivant » de la souris */
D.addEventListener('mouseup',e=>{if(!$('ca-viewer')||!(e.target.closest&&e.target.closest('#ca-viewer')))return;if(e.button===3||e.button===4){e.preventDefault();navGo(e.button===3?-1:1);}},true);

/* ═════════════════════ 7. v92 : barre du haut personnalisable (montrer / cacher / ranger) ═════════════════════ */
const TOPI=[['lay','Disposition (1 ou 2 documents)','view_column','.ca-lay'],['sp','Spotify','music_note','#sp-topbar'],['nav','Retour / avancer dans le document','swap_horiz','#k91-nav'],['clock','Minuteur de lecture','timer','#k91-clock'],['mus','Musique (ma playlist)','queue_music','#k91-mus'],['amb','Sons d’ambiance','graphic_eq','#k91-amb'],['night','Lecture de nuit','dark_mode','#k91-night'],['trb','Traduire','translate','#k91-trb'],['edb','Modifier le PDF','edit_document','#k91-edb'],['legend','Légende 1× 2× 3×','palette','.ca-legend'],['zoom','Zoom','zoom_in','.ca-zoom']];
function topCfg(){const c=J('kp_k91_top',{});const ord=(c.order||[]).filter(k=>TOPI.some(t=>t[0]===k));TOPI.forEach(t=>{if(!ord.includes(t[0])){const i=TOPI.findIndex(x=>x[0]===t[0]);ord.splice(Math.min(i,ord.length),0,t[0]);}});return {order:ord,hide:c.hide||[]};}
function topApply(){
  const top=D.querySelector('#ca-viewer .ca-top');if(!top)return;const c=topCfg();
  top.classList.add('k91-topc');
  TOPI.forEach(t=>{const el=top.querySelector(t[3]);if(!el)return;el.dataset.tk=t[0];el.style.order=String(10+c.order.indexOf(t[0]));el.classList.toggle('k91-hid',c.hide.includes(t[0]));});
}
function topCustomize(anchor){
  D.querySelectorAll('.k91-topm').forEach(x=>x.remove());
  const m=D.createElement('div');m.className='k91-pop k91-topm';
  const draw=()=>{const c=topCfg();
    m.innerHTML=`<div class="k91-ph"><span class="ms">tune</span>Barre du haut<small>glisse pour ranger</small></div><div class="k91-tl">${c.order.map(k=>{const t=TOPI.find(x=>x[0]===k);const on=!c.hide.includes(k);
      return `<div class="k91-ti${on?'':' off'}" data-k="${k}"><span class="ms k91-grip" title="Glisser pour ranger">drag_indicator</span><span class="ms">${t[2]}</span><span class="k91-tn">${esc(t[1])}</span><label class="k91-sw"><input type="checkbox" ${on?'checked':''}><span></span></label></div>`;}).join('')}</div>
      <button class="k91-wide" data-tr="reset"><span class="ms">restart_alt</span>Remettre comme avant</button>`;};
  draw();D.body.appendChild(m);
  const r=(anchor&&anchor.getBoundingClientRect)?anchor.getBoundingClientRect():{right:innerWidth-20,bottom:60};
  m.style.top=Math.round(Math.min(r.bottom+8,innerHeight-m.offsetHeight-10))+'px';m.style.left=Math.round(clamp(r.right-m.offsetWidth,8,innerWidth-m.offsetWidth-8))+'px';
  const save=(order,hide)=>{SS('kp_k91_top',JSON.stringify({order,hide}));topApply();};
  m.addEventListener('pointerdown',ev=>{ev.stopPropagation();
    const g=ev.target.closest('.k91-grip');if(!g)return;ev.preventDefault();
    const row=g.closest('.k91-ti'),list=row.parentNode,y0=ev.clientY;row.classList.add('drag');
    const mv=e2=>{row.style.transform=`translateY(${e2.clientY-y0}px)`;
      const sib=[...list.children].filter(x=>x!==row);const after=sib.find(x=>{const b=x.getBoundingClientRect();return e2.clientY<b.top+b.height/2;});
      const before=row.getBoundingClientRect().top;list.insertBefore(row,after||null);const dy=row.getBoundingClientRect().top-before;
      if(dy){row.style.transform=`translateY(${e2.clientY-y0-(row._dy=(row._dy||0)+dy)}px)`;}
      const c=topCfg();save([...list.children].map(x=>x.dataset.k),c.hide);};
    const up=()=>{D.removeEventListener('pointermove',mv,true);D.removeEventListener('pointerup',up,true);row.classList.remove('drag');row.style.transform='';row._dy=0;};
    D.addEventListener('pointermove',mv,true);D.addEventListener('pointerup',up,true);
  });
  m.addEventListener('change',ev=>{const row=ev.target.closest('.k91-ti');if(!row)return;const c=topCfg();const k=row.dataset.k;const hide=c.hide.filter(x=>x!==k);if(!ev.target.checked)hide.push(k);row.classList.toggle('off',!ev.target.checked);save(c.order,hide);});
  m.addEventListener('click',ev=>{if(ev.target.closest('[data-tr="reset"]')){SS('kp_k91_top','{}');topApply();draw();}});
  outsideClose(m,anchor&&anchor.nodeType?anchor:null);
}
window.kcTopCustomize=topCustomize;
D.addEventListener('contextmenu',e=>{const top=e.target.closest&&e.target.closest('#ca-viewer .ca-top');if(!top||e.target.closest('input'))return;e.preventDefault();topCustomize({getBoundingClientRect:()=>({right:e.clientX+150,bottom:e.clientY})});},true);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#ca-menu [data-a="k91top"]');if(!b)return;e.stopPropagation();const menu=$('ca-menu');if(menu)menu.hidden=true;topCustomize(D.querySelector('#ca-viewer [data-a="menu"]'));},true);

/* ═════════════════════ 8. v92 : bandeau des thèmes (Tema 0, 1, 2…) qu'on fait défiler en glissant ═════════════════════ */
let TOCD=null;
function tocFade(bar){if(!bar)return;const max=bar.scrollWidth-bar.clientWidth;bar.classList.toggle('k91-fl',bar.scrollLeft>2);bar.classList.toggle('k91-fr',bar.scrollLeft<max-2);}
function tocFadeAll(){D.querySelectorAll('.k90-toc').forEach(tocFade);}
D.addEventListener('pointerdown',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(!bar||e.button!==0||e.pointerType==='touch')return;TOCD={bar,x:e.clientX,sl:bar.scrollLeft,moved:false,id:e.pointerId,v:0,lx:e.clientX,lt:performance.now()};},true);
D.addEventListener('pointermove',e=>{if(!TOCD||e.pointerId!==TOCD.id)return;const dx=e.clientX-TOCD.x;
  if(!TOCD.moved&&Math.abs(dx)>4){TOCD.moved=true;TOCD.bar.classList.add('k91-drag');try{TOCD.bar.setPointerCapture(e.pointerId);}catch(_){}}
  if(TOCD.moved){e.preventDefault();TOCD.bar.scrollLeft=TOCD.sl-dx;const t=performance.now();TOCD.v=(e.clientX-TOCD.lx)/Math.max(1,t-TOCD.lt);TOCD.lx=e.clientX;TOCD.lt=t;tocFade(TOCD.bar);}},true);
D.addEventListener('pointerup',e=>{if(!TOCD||e.pointerId!==TOCD.id)return;const d=TOCD;TOCD=null;d.bar.classList.remove('k91-drag');
  if(d.moved){d.bar._k91nc=Date.now();let v=d.v*16;const step=()=>{if(Math.abs(v)<.5)return;d.bar.scrollLeft-=v;v*=.92;tocFade(d.bar);requestAnimationFrame(step);};requestAnimationFrame(step);}},true);
D.addEventListener('click',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(bar&&bar._k91nc&&Date.now()-bar._k91nc<300){e.stopPropagation();e.preventDefault();}},true);
D.addEventListener('wheel',e=>{const bar=e.target.closest&&e.target.closest('.k90-toc');if(!bar||e.ctrlKey)return;if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&bar.scrollWidth>bar.clientWidth){e.preventDefault();bar.scrollLeft+=e.deltaY;tocFade(bar);}},{passive:false,capture:true});
D.addEventListener('scroll',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('k90-toc'))tocFade(e.target);},true);
/* le thème actif reste visible dans le bandeau */
new MutationObserver(ms=>{let any=false;ms.forEach(m=>{const t=m.target;if(t.classList&&t.classList.contains('k90-tocb')&&t.classList.contains('on')){any=true;const bar=t.closest('.k90-toc');if(bar&&!TOCD){const b=bar.getBoundingClientRect(),r=t.getBoundingClientRect();if(r.left<b.left+24||r.right>b.right-30)bar.scrollTo({left:bar.scrollLeft+(r.left-b.left)-b.width/3,behavior:'smooth'});}}});if(any)setTimeout(tocFadeAll,350);}).observe(D.body,{attributes:true,attributeFilter:['class'],subtree:true});

/* ═════════════════════ 9. v92 : cadres des questions de l'annale qui ne coupent plus le texte ═════════════════════ */
const RXQN=/^\s*(Q\s?\d{1,3}|\d{1,3}\s*[.)\-–])/i;
function fitQzNow(el,T){
  const zs=[...el.querySelectorAll('.ca-ov .ca-qz')].map(z=>{const t=parseFloat(z.style.top)/100,h=parseFloat(z.style.height)/100;return {z,t,b:t+h};}).sort((a,b)=>a.t-b.t);
  if(!zs.length)return;const L=T.lines;
  zs.forEach(o=>{
    /* bord du haut : la ligne coupée appartient à la question d'avant (« Cours : p. 4 »)… sauf si c'est le numéro de celle-ci */
    const ct=L.filter(l=>l.y0<o.t-.0005&&l.y1>o.t+.0005);
    if(ct.length){if(ct.some(l=>RXQN.test(l.t)))o.t=Math.min(...ct.map(l=>l.y0))-.004;else o.t=Math.max(...ct.map(l=>l.y1))+.003;}
    /* bord du bas : la dernière ligne de la question est gardée en entier */
    const cb=L.filter(l=>l.y0<o.b-.0005&&l.y1>o.b+.0005);
    if(cb.length){if(cb.some(l=>RXQN.test(l.t)&&l.y0>o.t+.02))o.b=Math.min(...cb.map(l=>l.y0))-.004;else o.b=Math.max(...cb.map(l=>l.y1))+.004;}
  });
  zs.forEach((o,i)=>{const n=zs[i+1];if(n&&o.b>n.t-.002)o.b=Math.max(o.t+.02,n.t-.002);o.t=Math.max(.003,o.t);o.b=Math.min(.997,o.b);
    o.z.style.top=(o.t*100).toFixed(2)+'%';o.z.style.height=((o.b-o.t)*100).toFixed(2)+'%';});
}
window.kcFitQz=function(el){
  const V=VV();if(!V||!el||el.dataset.doc!=='annale')return;
  const key=V.P.id+':annale:'+el.dataset.p,T=TXTR.get(key);
  if(T){fitQzNow(el,T);return;}
  if(!V.pdf.annale)return;
  pageText('annale',+el.dataset.p).then(T2=>{if(T2&&el.isConnected)fitQzNow(el,T2);}).catch(()=>{});
};

window._k91={pageText,translate,fixText,ED,SEL,edList,tdState,tdRefresh,TS,NAV,topApply,fitQzNow};
})();
