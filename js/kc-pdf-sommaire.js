/* ═══════════════════════════════════════════════════════════════════════════
   kc-pdf-sommaire.js — « retours du 1er décembre, 2e série » (v90, 1er déc. 2026)
   Thèmes du PDF : le lecteur repère les « TEMA 1 », « Tema 2 », « Thème 3 », « Chapitre 4 »… (ou le sommaire
   intégré au PDF, ou la page « Índice / Sommaire ») et affiche des petits boutons pour y aller directement.
   - Lecteur du cours à côté du quiz (#kst, kc-study.js) : barre .k90-toc sous la recherche.
   - Cours ↔ Annales (cours-annales.js, window._caView) : boutons dans l'en-tête « Cours » du document.
   Le bouton du thème où l'on se trouve s'allume pendant qu'on fait défiler. « Sommaire » = liste complète
   (thèmes + parties trouvées dans l'index de chaque thème, avec la page).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();

/* ───────── Détection ───────── */
const KW='tema|th[eè]me|chapitre|chap\\.?|cap[ií]tulo|unidad|unit[eé]?|bloque|bloc|m[oó]dulo|module|partie|parte|lecci[oó]n|le[cç]on|chapter|topic|secci[oó]n|section|s[eé]ance|cours';
const RX=new RegExp('^\\s*('+KW+')\\s*(?:n[°ºo]\\.?\\s*)?[:.\\-–—]?\\s*(\\d{1,2}|[IVXL]{1,5})(?![\\w])\\s*[:.\\-–—)]?\\s*(.{0,90})$','i');
/* v165 : lit « Tema 22: … », « Temas 16 y 17 … », « Tema 10-11 … », « Bloque I; Tema 3 » → {w mot, kw, n, n2, rest} */
const RXH=new RegExp('^('+KW+')(s)?\\s*(?:n[°ºo]\\.?\\s*)?[:.\\-–—]?\\s*(\\d{1,2}|[IVXL]{1,5})(?![\\w])','i');
const RX_PRE=/^(?:bloque|bloc|m[oó]dulo|unidad|parte|partie|secci[oó]n|section)\s*(?:\d{1,2}|[IVXL]{1,5})\s*[;:,.|·/–—-]\s*(?=(?:temas?|th[eè]mes?|chapitres?|cap[ií]tulos?|lecci[oó]n(?:es)?)\s*\d)/i;
const RX_BOIL=/uso exclusivo|\buniversi(?:dad|t)|\bhospital\b|\b\d\s*[.ºo°]+\s*(?:curso|fisioterapia|de fisio)/i;
const RX_GEN=/principios generales|afecciones m[eé]dico[\s-]*quir|especialidades cl[ií]nicas|\bgrado en\b/i;   /* nom de la matière, pas du thème */
function mt(t){
  t=String(t||'').trim().replace(RX_PRE,'');const m=RXH.exec(t);if(!m)return null;const n=toNum(m[3]);if(n==null||isNaN(n)||n>60)return null;
  let rest=t.slice(m[0].length),n2=null;
  const r=/^\s*(,|\/|&|-|–|—|(?:y|e|et|and|a|al|à)(?=\s))\s*(?:tema\s*)?(\d{1,2})(?![\w]|[.,]\d)/i.exec(rest);
  if(r&&+r[2]>n&&+r[2]<=n+4&&(m[2]||/^\s*(?:\/|&|y\b|et\b|and\b)/i.test(r[0])||/^[-–—]\d/.test(r[0]))){n2=+r[2];rest=rest.slice(r[0].length);}
  rest=rest.replace(/^[\s:.\-–—)·•/]+/,'').trim();if(rest.length>90)return null;
  const w=cap(m[1].replace(/\.$/,''));return {w,kw:norm(m[1]).replace(/\s.*/,'').replace(/s$/,''),n,n2,rest,label:w+' '+n+(n2?'-'+n2:'')};
}
/* v165 : « Índice » avec l'accent n'était pas reconnu ; « Índice de Barthel », « Planificación »… ne sont pas des sommaires */
const RX_IDX=/^(?:[ií]ndice\s*(?:$|[:.\d]|general\b|tem[aá]tico|de (?:contenidos?|temas?|la (?:presentaci|clase|sesi)))|sommaire|plan(?:$| du cours)|contenidos?\s*(?:$|[:.\d])|table des mati|index\s*(?:$|[:.\d])|contents\s*(?:$|[:.\d])|temario)/i;
const ROM={I:1,V:5,X:10,L:50};
const toNum=s=>/^\d+$/.test(s)?+s:[...s.toUpperCase()].reduce((a,c,i,arr)=>{const v=ROM[c]||0,n=ROM[arr[i+1]]||0;return a+(v<n?-v:v);},0);
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1).toLowerCase():s;

/* v156 : un autre cours collé dans le PDF SANS « Tema n » (« CARDIOLOGÍA EN LA MUJER », p. 599, restait dans le Tema 5).
   Page de titre = très peu de texte + un titre, et des indices : ligne du prof / e-mail / année (2), nom de la matière déjà vu sur les autres pages de titre (1),
   sommaire juste après (1,5), format de page qui change pour de bon (2). Il faut 2, dont le prof ou le format. Pas les pages de fin, ni le même titre répété.
   « HUMANO Tema 2 » (numéro en fin de ligne) sur une telle page = vrai numéro de thème. */
const RX_WHO=/\bprof(?:a|esora?)?\b|\bdra?\.\s|\bdocentes?\b|\benseignante?\b|[\w.-]+@[\w-]+\.[a-z]{2,}|\b20\d\d\s*[-–/]\s*(?:20)?\d\d\b/i;
const RX_PROF=/\bprof(?:a|esora?)?\b|\bdra?\.\s|[\w.-]+@[\w-]+\.[a-z]{2,}/i;
const RX_SRC=/courtesy|radiopaedia|extra[ií]do|et al\b|fuente|source|https?:|©/i,RXE=new RegExp('(?:^|\\s)('+KW+')\\s*(?:n[°ºo]\\.?\\s*)?(\\d{1,2})\\s*[:.]?$','i');
const RX_END=/^\W*(gracias|muchas gracias|merci|thank|fin\b|preguntas|dudas|questions|bibliograf|referencias|références|bibliography|references)/i,RX_SYN=/^(page \d+ du cours|zone surlign)/i;
function extras(byP,pages,numPages,themes,rep,coverTitle){
  const real=p=>(byP[p]||[]).filter(s=>s.t&&!s.user&&!RX_SYN.test(s.t)),key=t=>norm(t).slice(0,60),many=t=>(rep.get(key(t))||0)>Math.max(8,numPages*.04);
  const cov=new Set();themes.forEach(t=>real(t.p).forEach(s=>{const k=key(s.t);if(k.length>8&&!RX.test(s.t))cov.add(k);}));
  const same=(a,b)=>{a=norm(a).replace(/ /g,'');b=norm(b).replace(/ /g,'');return !!a&&!!b&&(a===b||a.length>8&&b.length>8&&(a.startsWith(b)||b.startsWith(a)));};
  const dif=(a,b)=>!a||!b||a.w&&b.w&&(Math.abs(a.w-b.w)/b.w>.02||Math.abs(a.h-b.h)/b.h>.02);
  const run=[];for(let i=0,k=0;i<numPages;i++){if(i&&dif(pages[i],pages[i-1]))k=i;run[i]=k;}   /* début (0…) de la suite de pages au même format */
  const newFmt=p=>p>1&&run[p-1]===p-1&&p-1-run[p-2]>=12&&(p+11>=numPages?run[numPages-1]===p-1&&numPages-p>=5:run[p+10]===p-1);
  const nm=t=>{t=String(t).trim().replace(/\s+/g,' ').slice(0,90);return t===t.toUpperCase()?cap(t).replace(/\b(i{1,3}|iv|vi{0,3}|fec|meifi|ppg|amq)\b/g,w=>w.toUpperCase()).replace(/^(Fec|Meifi|Ppg|Amq)\b/,w=>w.toUpperCase()):t;};
  const out=[];let last=null,first=null;
  for(let p=1;p<=numPages;p++){
    const th=themes.find(t=>t.p===p);if(th){last=th.title||th.label;continue;}
    const L=real(p);if(!L.length||L.length>6||L.reduce((a,s)=>a+s.t.length,0)>(L.some(s=>RX_PROF.test(s.t)&&!RX_SRC.test(s.t))?420:260))continue;
    if(themes.some(t=>p>t.p-4&&p<t.p+4)||out.length&&p<out[out.length-1].p+4)continue;
    const ni=L.findIndex(s=>RXE.test(s.t.trim())),m=ni>=0&&RXE.exec(L[ni].t.trim());
    if(m&&L.some(s=>!many(s.t)&&RX_WHO.test(s.t)&&!RX_SRC.test(s.t))){const o=L.slice(ni+1).concat(L).find(s=>s!==L[ni]&&/[a-zà-ÿ]{4}/i.test(s.t)&&!RX_WHO.test(s.t)),i=L.indexOf(o),more=o&&i>ni&&L[i+1]&&/^[a-zà-ÿ]/.test(L[i+1].t.trim())?' '+L[i+1].t.trim():'';
      out.push({n:+m[2],p,part:1,label:cap(m[1].replace(/\.$/,''))+' '+(+m[2]),title:o?nm(o.t+more):'',x:2,why:[2]});last=o?o.t:L[ni].t;continue;}
    const h=coverTitle(L,'');if(!h||!(h.title||h.hd)||RX_END.test(h.t)||RX_IDX.test(h.t)||RX_WHO.test(h.t)||L.some(s=>RX_SRC.test(s.t))||L.some(s=>RX_END.test(s.t)))continue;
    const why=[];if(L.some(s=>s!==h&&!many(s.t)&&RX_WHO.test(s.t)))why.push(2);if(L.some(s=>s!==h&&cov.has(key(s.t))))why.push(1);
    if([p+1,p+2].some(q=>RX_IDX.test(String((pages[q-1]||{}).title||'').trim())||real(q).slice(0,3).some(s=>RX_IDX.test(String(s.t).trim()))))why.push(1.5);
    if(newFmt(p))why.push(2);
    if(!why.includes(2)&&!(why.includes(1.5)&&L.some(s=>s!==h&&!many(s.t)&&cov.has(key(s.t))))){if(p===1&&why.includes(1.5)){first={n:null,p:1,part:1,label:nm(h.t),title:'',x:1,who:null,why};last=h.t;L.forEach(s=>{const k=key(s.t);if(s!==h&&k.length>8&&!RX_BOIL.test(s.t))cov.add(k);});}continue;}   /* v165 : même en-tête qu'une autre couverture + sommaire juste après */
    if(same(h.t,last))continue;
    let l=nm(h.t);const au=l.length<=9&&L.find(s=>s!==h&&/^[a-zà-ÿ]+(?: [a-zà-ÿ]+){1,3}$/i.test(s.t.trim()));if(au)l+=' · '+au.t.trim().toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());   /* « FEC II · Noemi Valtuena » */
    const w=L.find(s=>s!==h&&RX_WHO.test(s.t)&&/prof|dra?\b/i.test(s.t))||au||L.find(s=>s!==h&&/^[a-zà-ÿ]+(?: [a-zà-ÿ]+){1,3}$/i.test(s.t.trim())&&!cov.has(key(s.t)));
    const who=w?norm(String(w.t).replace(/\S+@\S+/g,' ')).split(' ').filter(x=>x.length>3&&!/^(prof|profa|profesora?|docente|fisioterap\w*|asociad[oa]|dpto|departamento|medicina|cirugia|neurologia)$/.test(x)).slice(0,4):null;
    out.push({n:null,p,part:1,label:l,title:'',x:1,who,why});last=h.t;L.forEach(s=>{const k=key(s.t);if(s!==h&&k.length>8&&!RX_BOIL.test(s.t))cov.add(k);});
  }
  if(first&&(out.length||themes.length))out.unshift(first);   /* la 1re page est la couverture du 1er cours */
  if(!out.length)return themes;
  if(!themes.length&&out.length<2)return themes;
  const wl=themes[0]&&!themes[0].x&&/^\S+ \d+(?:-\d+)?$/.test(themes[0].label)?themes[0].label.split(' ')[0]:'';if(wl)out.forEach(t=>{if(t.x===2)t.label=wl+' '+t.n;});
  const T=themes.concat(out).sort((a,b)=>a.p-b.p);
  T.forEach((t,i)=>{if(t.x)t.part=T[i-1]?T[i-1].part||1:(themes[0]||{}).part||1;});
  return T;
}

/* v165 : couvertures « Tema n » sûres, même si le numéro saute (Tema 11 → Tema 22) ou s'il n'y en a qu'une ou deux.
   Page peu remplie avec « Tema n » dans ses premières lignes + des indices : ligne du prof (2), format de page qui change (2), sommaire juste après (1,5), gros titre (1). Il faut 2. */
function strong(byP,pages,numPages,rep,coverTitle){
  const real=p=>(byP[p]||[]).filter(s=>s.t&&!s.user&&!RX_SYN.test(s.t)),many=t=>(rep.get(norm(t).slice(0,60))||0)>Math.max(8,numPages*.04);
  const dif=(a,b)=>!a||!b||a.w&&b.w&&(Math.abs(a.w-b.w)/b.w>.02||Math.abs(a.h-b.h)/b.h>.02),out=[];
  for(let p=1;p<=numPages;p++){
    const L=real(p);if(!L.length||L.length>8||L.reduce((a,s)=>a+s.t.length,0)>450)continue;
    let i=L.slice(0,4).findIndex(s=>mt(s.t)&&!many(s.t));if(i<0)continue;const s=L[i],m=mt(s.t);
    let w=0;if(L.some(x=>x!==s&&!many(x.t)&&RX_WHO.test(x.t)&&!RX_SRC.test(x.t)))w+=2;
    if((p===1||dif(pages[p-1],pages[p-2]))&&p+2<=numPages&&!dif(pages[p],pages[p-1])&&!dif(pages[p+1],pages[p-1]))w+=2;
    if([p+1,p+2].some(q=>RX_IDX.test(String((pages[q-1]||{}).title||'').trim())||real(q).slice(0,3).some(x=>RX_IDX.test(String(x.t).trim()))))w+=1.5;
    if(s.title||s.hd)w+=1;
    if(w<2)continue;
    let title=m.rest,k=i;if(!/[a-zà-ÿ]{4}/i.test(title)||RX_BOIL.test(title)||RX_GEN.test(title)){const h=coverTitle(L,s.t);title=h?h.t:'';k=L.indexOf(h);}
    const nx=k>=0&&L[k+1];if(title&&nx&&nx.t.length<=60&&!RX_WHO.test(nx.t)&&!RX_BOIL.test(nx.t)&&(/^[a-zà-ÿ]/.test(nx.t.trim())||/\s(?:de|del|la|el|los|las|y|e|en|du|des|et|of|the|and)$/i.test(title)))title+=' '+nx.t.trim();
    out.push({n:m.n,n2:m.n2,p,kw:m.kw,part:1,label:m.label,title:title.slice(0,90),own:k===i});
  }
  return out;
}
/* les couvertures sûres complètent les thèmes déjà trouvés */
function merge(themes,sure){
  if(!sure.length)return themes;
  const kwT=t=>norm(String(t.label).split(' ')[0]).replace(/s$/,''),cnt={};sure.forEach(c=>{cnt[c.kw]=(cnt[c.kw]||0)+1;});
  const best=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],kw=themes.length&&!(cnt[best]>=3&&cnt[best]>themes.length)?kwT(themes[0]):best;
  let T=themes.filter(t=>kwT(t)===kw);const S=sure.filter(c=>c.kw===kw),isS=new Set(S.map(c=>c.p));
  S.forEach(c=>{
    const at=T.find(t=>t.p===c.p);if(at){if(c.n===at.n&&c.title&&(c.own||!at.title||at.title.length<4||RX_BOIL.test(at.title)))at.title=c.title;return;}
    const before=T.filter(t=>t.p<c.p).pop();if(before&&before.n===c.n)return;
    T.push({n:c.n,n2:c.n2,p:c.p,part:1,label:c.label,title:c.title});T.sort((a,b)=>a.p-b.p);
  });
  T=T.filter((t,i)=>!(i&&T[i-1].n===t.n&&isS.has(T[i-1].p)&&!isS.has(t.p)));
  let part=1;T.forEach((t,i)=>{if(i&&t.n<=1&&T[i-1].n>1)part++;t.part=part;});
  return T;
}

function detect(segs,pages,numPages){
  segs=(segs||[]).filter(s=>!s.num);pages=pages||[];
  /* v186 : ordre des thèmes choisi par l'utilisateur (« Organiser les pages ») : écrit sur la 1re page de chaque thème */
  const own=[];pages.forEach((p,i)=>{if(p&&p.tm&&i<numPages)own.push(Object.assign({title:''},p.tm,{p:i+1}));});if(own.length>1||own.some(t=>t.u))return parts(own,segs,pages,numPages);
  /* v167 : modèle entraîné d'abord (kc-tema.js) ; les règles d'avant ne servent que s'il ne trouve rien */
  const tm=window.kcTema?window.kcTema.find(segs,pages,numPages,mt,window._kcTemaM):[];if(tm.length>1)return parts(tm,segs,pages,numPages);
  const byP={};segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});
  /* 1. « TEMA n » : 1re page où apparaît chaque numéro (en début de ligne / de titre) */
  const found={};   /* mot-clé → [{n,p,label,title}] */
  /* v91 : « Tema 0 » compte ; si la numérotation recommence (Tema 1 → 8 puis un nouveau « TEMA 1 » en gros titre),
     ce nouveau thème est ajouté à la suite (2e partie) au lieu d'être ignoré */
  for(let p=1;p<=numPages;p++){
    const cand=[{t:(pages[p-1]&&pages[p-1].title)||'',strong:true}].concat((byP[p]||[]).slice(0,8).map(s=>({t:s.t,strong:!!(s.hd||s.title)})));
    for(const c of cand){
      const t=c.t,m=mt(t);if(!m)continue;const {kw,n}=m;
      const L=found[kw]||(found[kw]=[]),last=L[L.length-1];
      let part=last?last.part:1;
      if(last){
        if(n===last.n)break;
        if(n>last.n&&n<=last.n+4){}
        else if(n<last.n&&n<=1&&c.strong&&p>last.p){part=last.part+1;}
        else break;
      }
      let title=m.rest;
      if(!title||title.length<3){const o=(byP[p]||[]).find(s=>s.t&&s.t!==t&&!RX.test(s.t)&&s.t.length>=4&&s.t.length<=90&&/[a-zà-ÿ]{3}/i.test(s.t));title=o?o.t:'';}
      L.push({n,n2:m.n2,p,part,label:m.label,title:title.slice(0,80)});break;
    }
  }
  let themes=[];
  Object.values(found).forEach(L=>{if(L.length>themes.length)themes=L;});
  themes=themes.filter((x,i,a)=>!i||x.p>a[i-1].p).sort((a,b)=>a.p-b.p);
  /* v95 : cours fait de plusieurs PDF collés (ordre des numéros libre : … 12, 13, 8, 9…, un numéro peut revenir).
     Une « page de couverture » = peu de texte + « TEMA n » dans les premières lignes. S'il y en a assez, ce sont elles
     les thèmes, dans l'ordre des pages (les pages de contenu qui citent « Tema 10 » en passant ne comptent plus). */
  const covers=[];
  /* v96 : lignes répétées partout (nom de la matière) = jamais le titre d'un thème */
  const rep=new Map();for(let p=1;p<=numPages;p++)new Set((byP[p]||[]).map(s=>norm(s.t).slice(0,60))).forEach(k=>rep.set(k,(rep.get(k)||0)+1));
  const tooFreq=t=>(rep.get(norm(t).slice(0,60))||0)>Math.max(2,numPages*.02);
  const coverTitle=(ss,t)=>{
    const big=ss.filter(s=>s.t&&s.t!==t&&!RX.test(s.t)&&s.t.length>=3&&s.t.length<=120&&/[a-zà-ÿ]{3}/i.test(s.t)&&!/^(prof|dra?\b|grado en|curso \d)/i.test(s.t.trim())&&!/^tema$/i.test(s.t.trim())&&!/principios generales/i.test(s.t)&&!/\bprof\.? ?dr/i.test(s.t)&&!RX_BOIL.test(s.t)&&!mt(s.t)&&!tooFreq(s.t));
    return big.find(s=>s.title)||big.find(s=>s.hd)||big[0]||null;};
  for(let p=1;p<=numPages;p++){
    const ss=byP[p]||[];if(ss.length>8)continue;
    const cand=[(pages[p-1]&&pages[p-1].title)||''].concat(ss.map(s=>s.t));
    for(const t of cand){const m=mt(t);if(!m)continue;const {kw,n}=m;
      let title=m.rest;
      /* le vrai titre est souvent la ligne en gros caractères (« Láser »), pas « PRINCIPIOS GENERALES… » écrit après le numéro */
      const hd=coverTitle(ss,t);if(hd)title=hd.t;
      covers.push({n,n2:m.n2,p,kw,part:1,label:m.label,title:title.slice(0,80)});break;}
  }
  if(covers.length>=3){
    /* v96 : couvertures dont le numéro est une image (« Tema » + titre + nom du prof) : reconnues grâce à la ligne du prof, présente sur presque toutes les couvertures et presque nulle part ailleurs */
    const isC=new Set(covers.map(c=>c.p)),sg=new Map();
    const lines=p=>(byP[p]||[]).map(s=>norm(s.t)).join(' ');
    covers.forEach(c=>{const m=lines(c.p).match(/\bprof(?:a|esora?)?(?: dra?)?(?: [a-z]+){2,4}/);if(m){const k=m[0].split(' ').slice(0,4).join(' ');sg.set(k,(sg.get(k)||0)+1);}});
    const sig=[...sg.entries()].sort((a,b)=>b[1]-a[1])[0];
    if(sig&&sig[1]>=3&&sig[1]>=covers.length*.4){
      const extra=[];for(let p=1;p<=numPages;p++){const ss=byP[p]||[];if(isC.has(p)||!ss.length||ss.length>7||!lines(p).includes(sig[0]))continue;
        if(isC.has(p-1)||isC.has(p-2))continue;const h=coverTitle(ss,'');if(h)extra.push({n:null,p,kw:covers[0].kw,part:1,label:'',title:h.t.slice(0,80)});}
      if(extra.length<=covers.length){covers.push(...extra);covers.sort((a,b)=>a.p-b.p);}
    }
    /* numéro manquant ou faux (« TEMA 9 » écrit entre le 13 et le 15) : rétabli quand les voisins le disent clairement */
    const wd=(covers.find(c=>c.label)||covers[0]).label.split(' ')[0];
    covers.forEach((c,i)=>{const a=covers[i-1],b=covers[i+1];
      if(c.n==null){c.n=a&&a.n!=null?a.n+1:b&&b.n!=null?Math.max(0,b.n-1):1;}
      else if(a&&b&&a.n!=null&&!a.n2&&!c.n2&&b.n===a.n+2&&c.n!==a.n+1)c.n=a.n+1;
      else return;
      c.label=wd+' '+c.n;});
    const kwN={};covers.forEach(c=>{kwN[c.kw]=(kwN[c.kw]||0)+1;});
    const kw=Object.keys(kwN).sort((a,b)=>kwN[b]-kwN[a])[0];
    const cv=covers.filter(c=>c.kw===kw).filter((c,i,a)=>!i||!(c.n===a[i-1].n&&c.p-a[i-1].p<=3));   // même couverture sur 2 pages
    /* couvertures pas dans l'ordre, ou plus nombreuses que les thèmes trouvés « dans l'ordre » → on les prend */
    const unordered=cv.some((c,i)=>i&&c.n<=cv[i-1].n);
    if(cv.length>=3&&(unordered||cv.length>=themes.length)){
      let part=1;cv.forEach((c,i)=>{if(i&&c.n<=1&&cv[i-1].n>1)part++;c.part=part;delete c.kw;});
      /* v165 : résumé tapé (« Tema 9 - … » tout en haut d'une page pleine de texte) placé avant les diapos : ces thèmes restent */
      const top=themes.filter(t=>t.p<cv[0].p&&!cv.some(c=>c.n===t.n)&&[(pages[t.p-1]||{}).title,((byP[t.p]||[])[0]||{}).t].some(x=>{const m=mt(x);return m&&m.n===t.n&&/[a-zà-ÿ]{4}/i.test(m.rest);}));
      themes=top.concat(cv);
    }
  }
  const sure=strong(byP,pages,numPages,rep,coverTitle);themes=merge(themes,sure);
  if(themes.length<2&&!(themes.length&&sure.some(c=>c.p===themes[0].p)))themes=[];
  themes=extras(byP,pages,numPages,themes,rep,coverTitle);if(themes.length<2)themes=[];
  return parts(themes,segs,pages,numPages,byP,rep);
}
function parts(themes,segs,pages,numPages,byP,rep){
  if(!byP){byP={};segs.forEach(s=>{(byP[s.p]=byP[s.p]||[]).push(s);});rep=new Map();for(let p=1;p<=numPages;p++)new Set((byP[p]||[]).map(s=>norm(s.t).slice(0,60))).forEach(k=>rep.set(k,(rep.get(k)||0)+1));}
  /* 2. parties : la page « Índice / Sommaire » de chaque thème → la page où chaque titre réapparaît */
  const ranges=themes.length?themes.map((t,i)=>[t.p,(themes[i+1]?themes[i+1].p:numPages+1)-1]):[[1,numPages]];
  ranges.forEach((r,i)=>{
    const secs=[];
    for(let p=r[0];p<=Math.min(r[1],r[0]+6);p++){
      const ss=byP[p]||[],pt=(pages[p-1]&&pages[p-1].title)||'';
      const head=ss.findIndex(s=>RX_IDX.test(String(s.t||'').trim()));
      if(head<0&&!RX_IDX.test(pt.trim()))continue;
      const entries=ss.slice(head+1).map(s=>String(s.t||'').trim().replace(/^[•·▪◦‣*–-]\s*/,'')).filter(t=>t.length>=4&&t.length<=90&&!RX_IDX.test(t)&&(rep.get(norm(t).slice(0,60))||0)<=Math.max(8,numPages*.04)&&!RX_BOIL.test(t)).slice(0,24);
      entries.forEach(e=>{
        const ne=norm(e).replace(/^\d+\s*/,'');if(ne.length<4)return;
        for(let q=p+1;q<=r[1];q++){
          const tt=[(pages[q-1]&&pages[q-1].title)||''].concat((byP[q]||[]).slice(0,3).map(s=>s.t)).map(norm);
          if(tt.some(x=>x&&(x===ne||x.startsWith(ne)||(ne.length>12&&x.includes(ne))))){if(!secs.some(s=>s.p===q))secs.push({p:q,label:e.replace(/^\d+[\s.)-]*/,'')});break;}
        }
      });
      break;
    }
    secs.sort((a,b)=>a.p-b.p);
    if(themes.length)themes[i].secs=secs;else if(secs.length>=2)themes=secs.map(s=>({p:s.p,label:s.label,title:'',secs:[],flat:true}));
  });
  return themes;
}
/* sommaire intégré au PDF (signets) */
async function outline(pdf){
  try{
    const o=await pdf.getOutline();if(!o||o.length<2)return null;
    const pageOf=async it=>{try{let d=it.dest;if(typeof d==='string')d=await pdf.getDestination(d);if(!Array.isArray(d)||!d[0])return null;return (await pdf.getPageIndex(d[0]))+1;}catch(e){return null;}};
    const out=[];
    for(const it of o.slice(0,40)){const p=await pageOf(it);if(!p)continue;const secs=[];for(const c of (it.items||[]).slice(0,30)){const q=await pageOf(c);if(q)secs.push({p:q,label:String(c.title||'').trim().slice(0,80)});}
      out.push({p,label:String(it.title||'').trim().slice(0,60),title:'',secs});}
    return out.length>=2?out.sort((a,b)=>a.p-b.p):null;
  }catch(e){return null;}
}

/* v150 : thèmes d'un PDF (gardés en mémoire) + pages du cours qui vont avec chaque thème de l'annale */
let TC=null;
/* v232 : names = noms des thèmes de l'annale (« Tema 1 · Anatomía funcional del sistema urinario »). Un thème absent est cherché sur les pages de garde,
   même quand la page est une image dont le numéro n'a pas été lu. Une page de garde sans numéro juste après (« Riñón… ») laisse sa place. */
function fill(T,names,segs,pages,n){
  names=(names||[]).filter(Boolean);if(!names.length||(pages||[]).some(p=>p&&p.tm))return T;const byP={};
  const W=t=>[...new Set(norm(t).split(' ').filter(w=>w.length>3&&!/^\d+$/.test(w)))],nOf=t=>{if(t.n!=null)return [t.n,t.n2||t.n];const m=/^\s*(\d{1,2})(?:\s*[-–y&\/]\s*(\d{1,2}))?\s*[.):·–-]\s*[^\d\s.]/.exec(t.label||'');return m?[+m[1],+(m[2]||m[1])]:null;};
  const near=(a,b)=>{const k=Math.min(a.length,b.length);return k>=4&&(k>=5||a===b)&&a.slice(0,k)===b.slice(0,k)&&Math.abs(a.length-b.length)<=Math.max(3,a.length*.5);};
  const miss=names.map(x=>({m:mt(x)})).filter(x=>x.m&&W(x.m.rest).length>=2&&!T.some(t=>{const k=nOf(t);if(k&&x.m.n>=k[0]&&x.m.n<=k[1])return true;const a=W((t.title||'')+' '+(t.label||'')),b=W(x.m.rest);return b.filter(w=>a.some(y=>near(y,w))).length>=Math.max(2,b.length*.7);}));
  if(!miss.length)return T;(segs||[]).forEach(s=>{if(s.t&&!s.user&&!RX_SYN.test(s.t))(byP[s.p]=byP[s.p]||[]).push(s.t);});const out=T.slice();
  miss.forEach(x=>{const w=W(x.m.rest);let best=null;for(let p=1;p<=n;p++){const L=byP[p]||[];if(!L.length||L.length>12||L.reduce((a,t)=>a+t.length,0)>340||out.some(t=>t.p===p&&!t.x))continue;
      const V=W(L.join(' ')),c=w.filter(a=>V.some(b=>near(b,a))).length/w.length,g=L.some(t=>RX_BOIL.test(t)||RX_GEN.test(t)||RX_WHO.test(t)||/^\W*(facultad|tema\b|asignatura)/i.test(t));if(c>=.74&&(g||L.length<=3)&&(!best||c>best.c+.1))best={p,c};}
    if(!best)return;for(let i=out.length-1;i>=0;i--)if(out[i].x&&out[i].p>=best.p&&out[i].p<=best.p+4&&!nOf(out[i]))out.splice(i,1);
    out.push({n:x.m.n,n2:x.m.n2,p:best.p,part:1,label:x.m.label,title:x.m.rest,secs:[]});});
  out.sort((a,b)=>a.p-b.p);return out;
}
window.kcTocFill=fill;
async function themesOfPdf(pdf,segs,pages,names){
  if(names===undefined&&TC&&TC.pdf===pdf)names=TC.names;const k=(segs||[]).length+'|'+(names||[]).join('|');
  if(TC&&TC.pdf===pdf&&TC.k===k)return TC.T;
  let T=fill(detect(segs,pages,pdf.numPages),names,segs,pages,pdf.numPages);if(T.length<2){const o=await outline(pdf);if(o)T=o;}
  T.forEach((t,i)=>{t.b=T[i+1]?Math.max(t.p,T[i+1].p-1):pdf.numPages;});
  TC={pdf,T,k,names};return T;
}
window.kcStudyToc=themesOfPdf;
const RXN=new RegExp('('+KW+')s?\\s*(?:n[°ºo]\\.?\\s*)?(\\d{1,2}|[IVXL]{1,5})(?![\\w])','i'),kwOf=s=>norm(s).replace(/\s.*/,'').replace(/s$/,'').replace(/^(theme|tema)$/,'tema');
/* L = [{id,name,pages:[pages reliées à ses questions]}] → {id:{a,b,label}} ; d'abord les liens question → page, puis le numéro et le nom */
function whoSpan(T,i,name,used){
  const k=T[i].who;let a=i,b=i;if(!k)return [a,b];const N=new Set(norm(name).split(' ')),ok=j=>T[j]&&!used.has(j)&&T[j].who&&T[j].who.filter(w=>k.includes(w)).length>=2;
  if(k.filter(w=>N.has(w)).length>=2){while(ok(a-1))a--;while(ok(b+1))b++;}return [a,b];
}
window.kcWhoSpan=whoSpan;
window.kcThemePages=function(T,L){
  const R={},used=new Set(),nU={},put=(x,i)=>{nU[i]=(nU[i]||0)+1;R[x.id]={a:T[i].p,b:T[i].b,label:T[i].label,i};used.add(i);};
  T=(T||[]).filter(t=>!t.flat);if(T.length<2)return R;
  const rest=L.filter(x=>{const n=(x.pages||[]).length;if(n<2)return true;const v={};x.pages.forEach(p=>{const i=T.findIndex(t=>p>=t.p&&p<=t.b);v[i]=(v[i]||0)+1;});
    const b=Object.entries(v).sort((a,c)=>c[1]-a[1])[0];if(+b[0]<0||b[1]/n<.5)return true;put(x,+b[0]);return false;});
  const tk=s=>new Set(norm(s).split(' ').filter(w=>w.length>3&&!/^\d+$/.test(w)&&!new RegExp('^('+KW+')$').test(w)).map(w=>w.slice(0,7))),W=T.map(t=>tk(t.title+' '+t.label)),df={};W.forEach(s=>s.forEach(w=>{df[w]=(df[w]||0)+1;}));
  const C=[];rest.forEach(x=>{const m=RXN.exec(x.name||''),N=tk(x.name);T.forEach((t,i)=>{if(used.has(i)&&!t.n2)return;const tm=RXN.exec(t.label||''),num=m&&tm&&kwOf(m[1])===kwOf(tm[1])&&(toNum(m[2])===toNum(tm[2])||!!t.n2&&toNum(m[2])>=t.n&&toNum(m[2])<=t.n2);
    const K=[...W[i]].filter(w=>df[w]<=Math.max(1,T.length*.3)),c=K.filter(w=>N.has(w)).length,sim=K.length&&N.size?c/Math.min(K.length,N.size):0;const sc=(num?.5:0)+(c>1||sim>.6?sim*.8:0);if(sc>=.45)C.push({x,i,sc});});});
  /* v165 : « Tema 23-24 » peut servir à deux thèmes de l'annale (nU) */
  C.sort((a,b)=>b.sc-a.sc).forEach(c=>{const two=T[c.i].n2&&(nU[c.i]||0)<=T[c.i].n2-T[c.i].n;if(R[c.x.id]||used.has(c.i)&&!two)return;if(C.some(d=>d!==c&&d.x===c.x&&!used.has(d.i)&&c.sc-d.sc<.15))return;put(c.x,c.i);});
  /* v156 : « Ejercicio terapéutico (Noemí Valtueña) » = toutes les parties de ce prof qui se suivent */
  L.forEach(x=>{const r=R[x.id];if(!r)return;const [a,b]=whoSpan(T,r.i,x.name,used);r.a=T[a].p;r.b=T[b].b;});
  /* v201 : titres sans le mot « Tema » (« 5. Estudios urodinámicos », « 3-4. Disfunción… ») : le numéro du début suffit, si ces numéros montent.
     Un titre sans numéro (« Impacto científico ») appartient au thème numéroté qui le précède. */
  /* v232 : cours où « 9. Vejiga neuropática (I) », « 9. … (II - III) » et « Tema 7 » se mélangent : le numéro ET un mot du nom → toutes ses parties qui se suivent */
  const NB=T.map(t=>{const m=/^\s*(\d{1,2})(?:\s*[-–y&\/]\s*(\d{1,2}))?\s*[.):·–-]\s*[^\d\s.]/.exec(t.label||'');return m?[+m[1],+(m[2]||m[1])]:null;});
  if(T.some(t=>RXN.test(t.label||'')))L.forEach(x=>{const r=R[x.id];let i=r?r.i:-1;if(i<0){const m=RXN.exec(x.name||''),N=tk(x.name);if(!m||kwOf(m[1])!=='tema')return;const n=toNum(m[2]);i=NB.findIndex((k,j)=>k&&n>=k[0]&&n<=k[1]&&[...W[j]].some(w=>N.has(w)));if(i<0)return;}
    if(!NB[i])return;let a=i,b=i;const same=j=>NB[j]&&NB[j][0]===NB[i][0]&&NB[j][1]===NB[i][1];while(same(a-1))a--;while(same(b+1))b++;R[x.id]={a:T[a].p,b:T[b].b,label:T[a].label,i:a};});
  if(!T.some(t=>RXN.test(t.label||''))){
    const N=T.map(t=>{const m=/^\s*(\d{1,2})(?:\s*[-–y&\/]\s*(\d{1,2}))?\s*[.):·–-]\s*[^\d\s.]/.exec(t.label||'');return m&&{n:+m[1],m:+(m[2]||m[1])};}),I=N.map((x,i)=>i).filter(i=>N[i]);
    if(I.length>1&&I.every((i,k)=>!k||N[i].n>=N[I[k-1]].n))L.forEach(x=>{if(R[x.id])return;const m=RXN.exec(x.name||'');if(!m||kwOf(m[1])!=='tema')return;const n=toNum(m[2]),J=I.filter(i=>n>=N[i].n&&n<=N[i].m);if(!J.length)return;
      const a=J[0],z=I.find(i=>i>J[J.length-1]),b=(z==null?T.length:z)-1;R[x.id]={a:T[a].p,b:T[b].b,label:T[a].label,i:a};});
  }
  /* v233 : thème ajouté à la main au milieu de ces pages (kc-themes-pdf.js) : ses pages restent montrées */
  L.forEach(x=>{const r=R[x.id];if(!r||!x.pages)return;for(let j=T.findIndex(t=>t.p>r.b);j>0&&T[j]&&T[j].add&&x.pages.some(p=>p>=T[j].p&&p<=T[j].b);j++)r.b=T[j].b;});
  return R;
};

/* ───────── Interface (commune) ───────── */
function chipLabel(t){
  if(t.flat||!/^\S+ \d+$/.test(t.label))return t.label.length>26?t.label.slice(0,25)+'…':t.label;
  return t.label;
}
function barHTML(T,what,O){
  const pt=T.some(t=>t.part!==(T[0]||{}).part)||!O;
  return `<button type="button" class="k90-tocb k90-toc-all" data-k90="all" title="Sommaire ${what||'du cours'}"><span class="ms">toc</span>Sommaire</button>`
    /* v233 : les choix sont tous visibles, celui en cours est plein */
    +(O?`<span class="k233-seg" role="radiogroup" aria-label="Pages du cours à montrer">${O.L.map(x=>`<button type="button" role="radio" data-k90="only" data-v="${x[0]}" aria-checked="${x[0]===O.v}" title="${x[2]}">${x[1]}</button>`).join('')}</span>`:'')
    +T.map((t,i)=>`${pt&&t.part>1&&(!T[i-1]||T[i-1].part!==t.part)?`<span class="k91-part" title="La numérotation recommence ici">${t.part}ᵉ partie</span>`:''}<button type="button" class="k90-tocb" data-k90="go" data-p="${t.p}" data-i="${i}" aria-label="${esc(t.label+(t.title?' — '+t.title:''))}">${esc(chipLabel(t))}</button>`).join('');
}
function listOpen(btn,T,go,curP){
  const old=D.querySelector('.k90-tocl');if(old){old.remove();return;}
  const o=D.createElement('div');o.className='k90-tocl';
  const cur=curIdx(T,curP);
  o.innerHTML=`<div class="k90-tocl-h"><span class="ms">toc</span>Sommaire<small>${T.length} ${(T[0]&&T[0].flat?'partie':'thème')+(T.length>1?'s':'')}</small></div>`+T.map((t,i)=>`
    ${t.part>1&&(!T[i-1]||T[i-1].part!==t.part)?`<div class="k91-tl-part">${t.part}ᵉ partie</div>`:''}<button type="button" class="k90-tl${i===cur?' on':''}" data-p="${t.p}"><b>${esc(t.label)}</b>${t.title?`<span>${esc(t.title)}</span>`:''}<em>p. ${t.p}</em></button>
    ${(t.secs||[]).map(s=>`<button type="button" class="k90-tl sub" data-p="${s.p}"><span>${esc(s.label)}</span><em>p. ${s.p}</em></button>`).join('')}`).join('');
  D.body.appendChild(o);
  const r=btn.getBoundingClientRect();
  o.style.top=Math.round(Math.min(r.bottom+6,innerHeight-o.offsetHeight-10))+'px';
  o.style.left=Math.round(Math.max(8,Math.min(innerWidth-o.offsetWidth-8,r.left)))+'px';
  o.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;o.remove();go(+b.dataset.p);});
  setTimeout(()=>D.addEventListener('pointerdown',function out(ev){if(!o.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('.k90-toc-all'))){o.remove();D.removeEventListener('pointerdown',out,true);}},true),0);
}
function curIdx(T,p){let k=-1;T.forEach((t,i)=>{if(t.p<=p&&!(t.k150&&t.b<p))k=i;});return k;}
function mark(bar,T,p){
  const k=curIdx(T,p);
  bar.querySelectorAll('[data-k90="go"]').forEach(b=>{const on=+b.dataset.i===k;if(b.classList.contains('on')!==on){b.classList.toggle('on',on);/* v188 : le recentrage est fait par kc-pdf-lecteur.js (§8), une seule fois */}});
}
D.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=D.querySelector('.k90-tocl');if(o){o.remove();e.stopPropagation();}}},true);

/* ───────── 1. Lecteur à côté du quiz (#kst) ───────── */
const ST=()=>window._kstDebug&&window._kstDebug.ST;
const KS={cid:null,pdf:null,T:[]};
async function kstBuild(){
  const S=ST(),p=$('kst');if(!S||!p)return;
  if(!S.pdf||!S.rec||!S.rec.segs){kstBar(null);return;}
  const pdf=S.pdf,T=await themesOfPdf(pdf,S.rec.segs,S.rec.pages);
  if(ST().pdf!==pdf)return;
  KS.pdf=pdf;KS.cid=S.cid;const O=S.only;
  const R=window.kcStudyRanges?window.kcStudyRanges():O&&!O.all?O.R:null;KS.T=O&&R?T.filter(t=>R.some(r=>t.p>=r.a&&t.p<=r.b)).map(t=>Object.assign({},t,{k150:1})):T;kstBar(KS.T);   /* v150 : seulement les thèmes du QCM */
}
window.kcStudyBar=()=>kstBuild();
function kstBar(T){
  const p=$('kst');if(!p)return;let bar=p.querySelector('.k90-toc');
  const O=T&&ST()&&ST().only;if(!T||T.length<2&&!(O&&T.length)){if(bar)bar.remove();return;}
  if(!bar){bar=D.createElement('div');bar.className='k90-toc';const after=p.querySelector('.kst-bar');(after||p.querySelector('.kst-h')).after(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-k90]');if(!b)return;e.stopPropagation();
      if(b.dataset.k90==='only'){if(b.getAttribute('aria-checked')!=='true'&&window.kcStudyOnly)window.kcStudyOnly(b.dataset.v);return;}
      if(b.dataset.k90==='all')listOpen(b,KS.T,n=>window.kcStudyGoPage&&window.kcStudyGoPage(n),kstCur());
      else window.kcStudyGoPage&&window.kcStudyGoPage(+b.dataset.p);});}
  const w=window.kcMot?window.kcMot():{},tm=w.p||'thèmes',many=O&&(O.n>1||!O.few),ce=(/^[aeiouyhéèêàâîô]/i.test(w.s||'thème')?'Cet ':'Ce ')+(w.s||'thème'),X=O?{v:O.one?'one':O.all?'all':'tm',L:[many&&['one',ce,'Seulement les pages de la question en cours'],O.few&&['tm',many?'Mes '+tm:ce,'Seulement les pages de ce que tu révises'],['all','Tout le cours','Montrer aussi le reste du cours']].filter(Boolean)}:null;
  const sig=T.map(t=>t.p+t.label).join('|')+(X?'|'+X.v+X.L.map(x=>x[1]):'');
  if(bar.dataset.sig!==sig){bar.innerHTML=barHTML(T,'',X);bar.dataset.sig=sig;}
  mark(bar,T,kstCur());
}
function kstCur(){const sc=$('kst-sc'),S=ST();if(!sc||!S||!S.pages||!S.pages.length)return 1;if(S.pageAt)return S.pageAt()||1;const y=sc.getBoundingClientRect().top+sc.clientHeight/3;const pg=S.pages.find(x=>x.getBoundingClientRect().bottom>y);return pg?+pg.dataset.p:1;}
let kT=null;
new MutationObserver(ms=>{
  if(!ms.some(m=>m.target.id==='kst-pages'||(m.target.closest&&m.target.closest('#kst')&&m.addedNodes.length&&[...m.addedNodes].some(n=>n.id==='kst-pages'||n.classList&&n.classList.contains('kst-pg')))))return;
  clearTimeout(kT);kT=setTimeout(kstBuild,120);
}).observe(D.body,{subtree:true,childList:true});
let mkF=0,mkE=new Set();
const mkRun=()=>{mkF=0;const L=[...mkE];mkE.clear();L.forEach(x=>mkDo({target:x}));};
D.addEventListener('scroll',e=>{if(!e.target||!/^(kst-sc|ca-scroll-(course|annale))$/.test(e.target.id||''))return;mkE.add(e.target);if(!mkF)mkF=requestAnimationFrame(mkRun);},true);   /* v160 : une fois par image affichée */
function mkDo(e){
  if(e.target&&e.target.id==='kst-sc'){const bar=D.querySelector('#kst .k90-toc');if(bar&&KS.T.length)mark(bar,KS.T,kstCur());}
  else if(e.target&&e.target.id==='ca-scroll-course'){const bar=D.querySelector('#ca-scroll-course .k90-toc');if(bar&&CA.T.length)mark(bar,CA.T,caCur());}
  else if(e.target&&e.target.id==='ca-scroll-annale'){const bar=D.querySelector('#ca-scroll-annale .k90-toc');if(bar&&CA.TA.length)mark(bar,CA.TA,caCur('annale'));}
}

/* ───────── 2. Cours ↔ Annales (document « Cours ») ───────── */
const CA={P:null,T:[],TA:[],sigA:''};
async function caBuild(){
  const V=window._caView&&window._caView();const scr=$('ca-scroll-course');
  if(!V||!V.P||!scr)return;
  const head=scr.querySelector('.ca-dh');if(!head)return;
  if(CA.P!==V.P){
    CA.P=V.P;CA.T=[];
    const nm=(V.P.secs||[]).map(s=>s.title),N0=(V.P.pages||[]).length;let S0=V.P.segs,T=fill(detect(S0,V.P.pages,N0),nm,S0,V.P.pages,N0);
    /* images du cours déjà lues pendant un QCM : leurs pages de garde servent aussi ici */
    if(window.kcStudyOcr&&!V.P.ocrD&&nm.some(x=>{const m=mt(x);return m&&!T.some(t=>t.n===m.n);})){const P0=V.P,O=await window.kcStudyOcr(P0.id,N0);if(CA.P!==P0)return;if(O&&O.length){S0=S0.concat(O);T=fill(detect(S0,P0.pages,N0),nm,S0,P0.pages,N0);}}
    if(T.length<2&&V.pdf&&V.pdf.course){const o=await outline(V.pdf.course);if(o)T=o;}
    CA.T=T;
  }
  let bar=head.querySelector('.k90-toc');
  if(CA.T.length<2){if(bar)bar.remove();head.classList.remove('k90-has');return;}
  if(!bar){bar=D.createElement('div');bar.className='k90-toc k90-toc-ca';head.appendChild(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-k90]');if(!b)return;e.stopPropagation();
      if(b.dataset.k90==='all')listOpen(b,CA.T,n=>caGo(n),caCur());else caGo(+b.dataset.p,'course',b);});}
  head.classList.add('k90-has');
  const sig=CA.T.map(t=>t.p+t.label).join('|');
  if(bar.dataset.sig!==sig){bar.innerHTML=barHTML(CA.T);bar.dataset.sig=sig;}
  mark(bar,CA.T,caCur());
  caBuildA();
}
/* v91 : thèmes de l'annale (« Tema 0 — … », « Introducción a la epidemiología ») dans l'en-tête « Annale » */
function caBuildA(){
  const V=window._caView&&window._caView(),scr=$('ca-scroll-annale');if(!V||!V.P||!scr)return;
  const head=scr.querySelector('.ca-dh');if(!head)return;
  const secs=(V.P.secs||[]).filter(s=>s.page).sort((a,b)=>a.page-b.page||(a.y||0)-(b.y||0));
  /* v93 : mêmes noms que le cours (« Tema 2 ») — le thème du cours relié (P.temaR), sinon « Tema 2 » écrit dans le titre, sinon le numéro du thème */
  const RXT=/\b(tema|th[eè]me|theme|chapitre|chapter|cap[ií]tulo|unidad|unit|bloque|module|m[oó]dulo|partie|parte|lecci[oó]n|lesson|topic)\s+(\d{1,2}|[IVXL]{1,5})\b/i;
  const kw=(CA.T.find(t=>!t.flat&&/^\S+ \S+$/.test(t.label))||{label:'Tema 1'}).label.split(' ')[0];
  const T=secs.map(s=>{const R=V.P.temaR&&V.P.temaR[s.i],ttl=String(s.title||'').trim(),m=ttl.match(RXT);
    let label=R&&R.label&&/^\S+\s+(\d{1,2}|[IVXL]{1,5})$/.test(R.label)?R.label:m?cap(m[1].toLowerCase())+' '+m[2].toUpperCase():s.n!=null?kw+' '+s.n:null;
    let flat=false;if(s.un){label=ttl;flat=true;}else if(!label){const c=ttl.replace(/\s*\([^)]*\)?\s*/g,' ').trim().split(/\s+[—–]\s+/).pop()||ttl;label=c.length<=24?c:/^introduc/i.test(c)&&c.split(/\s+/).filter(w=>w.length>3).slice(-1)[0]||c;flat=true;}
    const rest=ttl.replace(/^\s*\S+\s+(\d{1,2}|[IVXL]{1,5})\b\s*[:.\-–—)]?\s*/i,m?'':'$&').trim()||ttl;
    return {si:s.i,R:R||null,nq:(V.P.qs||[]).filter(q=>(q.secO!=null?q.secO:q.sec)===s.i).length,tt:String(rest||'').replace(/^[\s·:.–—-]+/,''),p:s.page,label,title:(flat?'':rest)+(R?` · cours p. ${R.a}–${R.b}`:''),part:R&&R.part>1?R.part:1,flat};});
  let bar=head.querySelector('.k90-toc');
  if(T.length<2){if(bar)bar.remove();head.classList.remove('k90-has');CA.TA=[];return;}
  T.forEach(t=>{if(t.label.length>24)t.label=t.label.slice(0,23).trim()+'…';t.label=t.label.charAt(0).toUpperCase()+t.label.slice(1);});
  CA.TA=T;
  if(!bar){bar=D.createElement('div');bar.className='k90-toc k90-toc-ca';head.appendChild(bar);
    bar.addEventListener('click',e=>{const b=e.target.closest('[data-k90]');if(!b)return;e.stopPropagation();
      if(b.dataset.k90==='all')listOpen(b,CA.TA,n=>caGo(n,'annale'),caCur('annale'));else caGo(+b.dataset.p,'annale',b);});}
  head.classList.add('k90-has');
  const sig=T.map(t=>t.p+t.label).join('|');
  if(bar.dataset.sig!==sig){bar.innerHTML=barHTML(T,'de l’annale');bar.dataset.sig=sig;}
  mark(bar,T,caCur('annale'));
}
D.addEventListener('ca-secs',()=>setTimeout(caBuildA,50));
/* v91 : saut instantané (avant : défilement doux sur des dizaines de pages = lent, pages blanches) + petite apparition */
function caGo(n,doc,btn){
  doc=doc||'course';
  const scr=$('ca-scroll-'+doc),pg=scr&&scr.querySelector(`.ca-page[data-p="${n}"]`);if(!pg)return;
  if(window.kcNavPush)window.kcNavPush(doc);   /* v92 : « revenir à l'endroit d'avant » */
  const api=window._caApi;if(api&&api.prime)api.prime(doc,n);
  const head=scr.querySelector('.ca-dh'),hh=head&&getComputedStyle(head).display!=='none'?head.offsetHeight:0;
  const top=pg.getBoundingClientRect().top-scr.getBoundingClientRect().top+scr.scrollTop-hh-8;
  const far=Math.abs(scr.scrollTop-top)>scr.clientHeight*1.5;
  scr.scrollTo({top:Math.max(0,top),behavior:far?'auto':'smooth'});
  if(far){const box=scr.querySelector('.ca-pages');if(box&&box.animate)box.animate([{opacity:.25,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});}
  const bar=scr.querySelector('.k90-toc');if(bar){const T=doc==='course'?CA.T:CA.TA;mark(bar,T,n);}
}
function caCur(doc){const scr=$('ca-scroll-'+(doc||'course'));if(!scr)return 1;const sr=scr.getBoundingClientRect(),y=sr.top+scr.clientHeight/3;
  const pages=scr.querySelectorAll('.ca-page');let lo=0,hi=pages.length-1;if(hi<0)return 1;
  while(lo<hi){const m=(lo+hi)>>1;if(pages[m].getBoundingClientRect().bottom>y)hi=m;else lo=m+1;}
  return +pages[lo].dataset.p;}
let cT=null;
new MutationObserver(ms=>{
  if(!ms.some(m=>m.target.id==='ca-pages-course'||m.target.id==='ca-pages-annale'||[...m.addedNodes].some(n=>n.id==='ca-viewer')))return;
  clearTimeout(cT);cT=setTimeout(caBuild,150);
}).observe(D.body,{subtree:true,childList:true});

/* v186 : PDF d'un seul thème → son nom écrit sur la couverture, ou null */
function one(segs,pages,n){let t=((window.kcTema?window.kcTema.find(segs,pages,n,mt,window._kcTemaM):[])||[])[0];if(t&&t.p<=2)return t;for(const x of [(pages[0]||{}).title].concat(segs.filter(s=>s.p===1).slice(0,6).map(s=>s.t))){const m=mt(x);if(m)return {n:m.n,n2:m.n2,part:1,label:m.label,title:m.rest,x:0};}return null;}
window.kcTocDrop=()=>{TC=null;CA.P=null;caBuild();};   /* v233 : thèmes changés à la main (kc-themes-pdf.js) */
window._k90={CA,KS,outline,one};window.kcTocDetect=detect;   /* pour les tests */
})();
