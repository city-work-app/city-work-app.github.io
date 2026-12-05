/* =========================================================
   fc-import-ai.js — Importer des flashcards avec une IA (v102, 5 déc. 2026)
   Demande : « dans l'onglet Flashcards, pouvoir les importer à partir de l'IA comme pour les QCM, choisir ChatGPT,
   Gemini ou Claude, et que ça prenne à peu près toutes les façons d'écrire des IA ».
   Fenêtre fcxImportAI({folder, onCards}) :
     1) choisir l'IA (ChatGPT / Gemini / Claude) + nombre de cartes, langue, PDF ou sujet ;
     2) « Copier la consigne et ouvrir » (consigne générale de l'Atelier IA, KIA.prompt) ;
     3) coller la réponse → aperçu en direct (translate="no" : le site ne traduit jamais tes cartes) → Ajouter.
   Lecteur tolérant fcParseAI(texte) → {cards:[{r,v}], fmt, cut} : JSON (toutes formes, réponse coupée réparée),
   tableau Markdown, « Recto : / Verso : » (et Front/Back, Question/Réponse, Q/R, Pregunta/Respuesta…, en gras ou non,
   numérotés ou non), « Carte 3 : … », blocs « question ? » + réponse, « terme : définition », tabulations, CSV, « :: »…
   Nettoie le gras / italique Markdown, les renvois de ChatGPT (【…】, [1]), les espaces insécables, les guillemets autour.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};

/* ═════════ 1. Lecteur tolérant ═════════ */
const noAcc=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
/* tout le texte : renvois et caractères invisibles des IA */
function clean(t){
  return String(t||'').replace(/\r\n?/g,'\n').replace(/[​-‍⁠﻿]/g,'').replace(/[   ]/g,' ')
    .replace(/[ \t]*[-]+/g,'').replace(/[ \t]*【[^】\n]{0,120}】/g,'').replace(/[ \t]*\bcite(?:turn\d+[a-z]+\d+)+/g,'')
    .replace(/[ \t]*\[\^?\d{1,3}(?:[,–-]\s*\d{1,3})*\](?!\()/g,'');
}
/* un texte de carte : Markdown, entités, guillemets autour, puces */
function md(s){
  s=String(s==null?'':s).replace(/<br\s*\/?>/gi,'\n').replace(/<\/?(?:b|strong|i|em|u|span|p|div)[^>]*>/gi,'')
    .replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&amp;/g,'&')
    .replace(/\*\*([^*\n]+?)\*\*/g,'$1').replace(/__([^_\n]+?)__/g,'$1').replace(/(^|[\s(«"“])\*(?![\s*])([^*\n]+?)\*(?=[\s).,;:!?»"”]|$)/g,'$1$2')
    .replace(/(^|[\s(])_(?![\s_])([^_\n]+?)_(?=[\s).,;:!?]|$)/g,'$1$2').replace(/`([^`\n]+)`/g,'$1').replace(/^\s*\*\*|\*\*\s*$/g,'')
    .replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  const q=s.match(/^(["“«„])\s*([\s\S]*?)\s*(["”»“])$/);
  if(q&&!/["“”«»]/.test(q[2]))s=q[2];
  return s.trim();
}
const front=s=>md(s).replace(/^(?:[-*•▪◦]\s+|\d{1,3}\s*[.)]\s+|Q\s*\d+\s*[:.)-]\s*)/i,'').trim();

/* noms possibles des deux faces (toutes langues courantes des IA) */
const FK=['recto','front','question','pregunta','frage','domanda','pergunta','q','term','terme','termino','concept','notion','mot','word','anverso','frente','cara','vorderseite','prompt','cue','fronttext','questiontext','enonce','clue','keyword','titre_carte'];
const BK=['verso','back','answer','reponse','respuesta','antwort','risposta','resposta','a','r','definition','definicion','definizione','reverso','ruckseite','rueckseite','explication','explanation','explicacion','backtext','answertext','solution','meaning','signification','detail','details','contenu','content'];
const keyN=k=>noAcc(k).replace(/[^a-z]/g,'');
function val(x){
  if(x==null)return '';
  if(typeof x==='string'||typeof x==='number'||typeof x==='boolean')return String(x);
  if(Array.isArray(x))return x.map(val).filter(Boolean).map(s=>x.length>1?'• '+s:s).join('\n');
  if(typeof x==='object')return val(x.text!=null?x.text:x.content!=null?x.content:x.value!=null?x.value:Object.values(x).filter(v=>typeof v!=='object').join(' '));
  return '';
}
function cardOf(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const ks=Object.keys(o),N=ks.map(keyN);
  const find=L=>{for(const w of L){const i=N.indexOf(w);if(i>=0)return ks[i];}for(const w of L){if(w.length<4)continue;const i=N.findIndex(n=>n.includes(w));if(i>=0)return ks[i];}return null;};
  let f=find(FK),b=find(BK);
  if(f&&b===f)b=null;
  if(!f||!b){const S=ks.filter(k=>k!==f&&k!==b&&['string','number'].includes(typeof o[k])&&!/^(id|n|num|numero|number|index|tags?|level|niveau|difficulte|difficulty|categorie|category|theme|page|pages|source)$/.test(keyN(k)));
    if(!f&&S.length)f=S.shift();if(!b&&S.length)b=S.shift();}
  if(!f||!b)return null;
  const r=front(val(o[f])),v=md(val(o[b]));
  return r&&v?{r,v}:null;
}
const META=/^(titre|title|titulo|nom|name|sujet|subject|theme|description|intro|introduction|langue|language|lang|nombre|count|total|auteur|author|source|deck|paquet)$/;
function walk(x,out,d){
  if(d>7||x==null)return;
  if(Array.isArray(x)){
    if(x.length&&x.every(e=>Array.isArray(e)&&e.length>=2&&e.every(y=>typeof y!=='object'))){x.forEach(e=>{const r=front(val(e[0])),v=md(e.slice(1).map(val).join('\n'));if(r&&v)out.push({r,v});});return;}
    const objs=x.filter(e=>e&&typeof e==='object'&&!Array.isArray(e));
    if(objs.length&&objs.length>=x.length*.6){const c=objs.map(cardOf).filter(Boolean);if(c.length&&c.length>=objs.length*.5){out.push(...c);return;}}
    x.forEach(e=>walk(e,out,d+1));return;
  }
  if(typeof x==='object'){
    const n0=out.length;
    const one=cardOf(x);
    const nested=Object.keys(x).filter(k=>x[k]&&typeof x[k]==='object');
    nested.forEach(k=>walk(x[k],out,d+1));
    if(out.length>n0)return;
    if(one&&d>0){out.push(one);return;}
    /* { "terme": "définition", … } */
    const pairs=Object.keys(x).filter(k=>typeof x[k]==='string'&&!META.test(keyN(k)));
    if(pairs.length>=2&&pairs.length>=Object.keys(x).length*.7)pairs.forEach(k=>{const r=front(k),v=md(x[k]);if(r&&v&&r.length<300)out.push({r,v});});
    else if(one)out.push(one);
  }
}
function fromJSON(t){
  if(!/[\[{]/.test(t)||!window.KIA||!KIA.parseJSON)return null;
  const go=s=>{let p=null;try{p=KIA.parseJSON(s);}catch(e){}if(!p||p.v==null)return null;const out=[];walk(p.v,out,0);return out.length?{p,out}:null;};
  /* guillemets typographiques utilisés comme guillemets JSON (“recto”: “…”) */
  /* plusieurs blocs (réponse coupée + « continue ») : chacun à part, puis à la suite */
  const bl=[];t.replace(/```[^\n]*\n([\s\S]*?)(?:```|$)/g,(m,b)=>{if(/[\[{]/.test(b))bl.push(b);return m;});
  if(bl.length>1){const all=[];let cut=false,p0=null;bl.forEach((b,i)=>{const x=go('```json\n'+b+'\n```');if(x){all.push(...x.out);if(!p0)p0=x.p;if(i===bl.length-1)cut=!!x.p.cut;}});
    if(all.length){const tt=p0&&p0.v&&typeof p0.v==='object'&&!Array.isArray(p0.v)?val(p0.v.titre||p0.v.title||''):'';return {cards:all,fmt:'JSON ('+bl.length+' blocs)',cut,title:md(tt).slice(0,80)};}}
  let g=go(t);
  if(!g&&/[“”„]/.test(t))g=go(t.replace(/([{\[,:]\s*)[“”„]/g,'$1"').replace(/[“”](\s*[:,}\]])/g,'"$1'));
  if(!g)return null;
  const p=g.p,out=g.out;
  const tt=p.v&&typeof p.v==='object'&&!Array.isArray(p.v)?val(p.v.titre||p.v.title||p.v.titulo||p.v.deck||p.v.sujet||''):'';
  return {cards:out,fmt:'JSON',cut:!!p.cut,title:md(tt).slice(0,80)};
}
/* tableau Markdown | Recto | Verso | */
const FW=/^(recto|front|question|questions|pregunta|frage|domanda|pergunta|terme|term|termes|terms|notion|concept|mot|anverso|cara|frente|q)$/;
const BW=/^(verso|back|reponse|reponses|answer|answers|respuesta|antwort|risposta|resposta|definition|definitions|definicion|reverso|explication|explanation|r|a)$/;
function fromTable(t){
  const isSep=l=>/^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{0,}:?\s*\|?\s*$/.test(l);
  const all=t.split('\n'),hasSep=all.some(isSep);
  const L=all.filter(l=>/\|/.test(l)&&(/^\s*\|/.test(l)||hasSep));
  if(L.length<2)return null;
  const cells=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(c=>c.replace(/\\\|/g,'|').trim());
  let rows=L.filter(l=>!isSep(l)).map(cells).filter(r=>r.some(Boolean));
  if(!rows.length)return null;
  let fi=0,bi=1;
  const h=rows[0].map(c=>noAcc(md(c)).replace(/[^a-z ]/g,'').trim());
  const hasHead=h.some(c=>FW.test(c)||BW.test(c))||L.length>1&&isSep(L[1]);
  if(hasHead){const f=h.findIndex(c=>FW.test(c)),b=h.findIndex(c=>BW.test(c));
    if(f>=0)fi=f;if(b>=0&&b!==fi)bi=b;else{const nh=h.map((c,i)=>i).filter(i=>i!==fi&&!/^(#|n|no|num|numero|nb|id)$/.test(h[i]));bi=nh.length?nh[0]:fi+1;}
    if(f<0&&/^(#|n|no|num|numero|nb|id|)$/.test(h[0])&&rows[0].length>2){fi=1;if(bi<=1)bi=2;}
    rows=rows.slice(1);}
  else if(rows.length>1&&rows.every(r=>/^\d{1,3}\.?$/.test(r[0]))&&rows[0].length>2){fi=1;bi=2;}
  const out=rows.map(r=>({r:front(r[fi]||''),v:md(r[bi]||'')})).filter(c=>c.r&&c.v);
  return out.length?{cards:out,fmt:'tableau'}:null;
}
/* « Recto : … / Verso : … » et toutes ses variantes */
const LF='recto|front|question|pregunta|frage|domanda|pergunta|q|terme|term|t[ée]rmino|notion|concept|anverso|frente|cara|vorderseite';
const LB='verso|back|r[ée]ponse|answer|respuesta|antwort|risposta|resposta|a|r|d[ée]finition|definici[oó]n|reverso|r[üu]ckseite|explication|explanation';
const LBL=new RegExp('^\\s*(?:[-*•>]\\s*)?(?:\\d{1,3}[.)]\\s*)?(?:[*_]{1,2}\\s*)?(?:🟢|🔵|❓|💡|✅|👉|➡️)?\\s*('+LF+'|'+LB+')(?:\\s*(?:n[°o]\\s*)?\\d{1,3})?\\s*(?:\\([^)]{0,20}\\))?\\s*(?:[*_]{1,2})?\\s*(?:[:：=]|(?<=\\s)[-–—])+\\s*(?:[*_]{1,2})?\\s*(.*)$','i');
const HDR=/^\s*(?:#{1,6}\s*)?(?:[*_]{1,2}\s*)?(?:carte|card|flashcard|fiche|tarjeta|karte|scheda|cart[aã]o|kort)\s*(?:n[°o]\s*)?\d{1,3}\s*(?:[*_]{1,2})?\s*(?:[:.)\-–—]\s*(.*?))?\s*(?:[*_]{1,2})?\s*$/i;
const isF=w=>new RegExp('^(?:'+LF+')$','i').test(w);
function fromLabels(t){
  const out=[];let cur=null,side=null,nb=0,nf=0;
  const push=()=>{if(cur){const r=front(cur.r),v=md(cur.v);if(r&&v)out.push({r,v});}cur=null;side=null;};
  const INL=/\s+(?=(?:[*_]{1,2})?\s*(?:verso|back|r[ée]ponse|answer|respuesta|antwort|risposta|resposta|d[ée]finition)\s*(?:[*_]{1,2})?\s*[:：])/i;
  t.split('\n').flatMap(l=>{const m=l.match(LBL);return m&&isF(m[1])&&INL.test(m[2])?l.split(INL):[l];}).forEach(l=>{
    const h=l.match(HDR);if(h){push();if(h[1]&&h[1].trim()){cur={r:h[1],v:''};side='r';}return;}
    if(/^\s*(?:-{3,}|\*{3,}|_{3,}|═+)\s*$/.test(l)){if(cur&&cur.v)push();return;}
    const m=l.match(LBL);
    if(m){const w=m[1];
      if(isF(w)){nf++;if(cur&&(cur.v||side==='v'))push();if(!cur)cur={r:'',v:''};cur.r=m[2].trim()||cur.r;side='r';return;}
      nb++;if(!cur)cur={r:'',v:''};cur.v+=(cur.v?'\n':'')+m[2];side='v';return;}
    if(!l.trim()){return;}
    if(cur&&side==='r')cur.r+=(cur.r?'\n':'')+l.trim();
    else if(cur&&side==='v')cur.v+='\n'+l.trim();
  });
  push();
  return out.length&&nb?{cards:out,fmt:'Recto / Verso',lab:nf+nb}:null;
}
/* blocs séparés par une ligne vide : 1re ligne = question (?), le reste = réponse */
function fromQBlocks(t){
  const out=[];
  t.split(/\n\s*\n/).forEach(b=>{const L=b.split('\n').map(x=>x.trim()).filter(Boolean);if(L.length<2)return;
    const q=front(L[0]);if(!/[?？¿]\s*$/.test(q)&&!/^\*\*.+\*\*$/.test(L[0]))return;
    const v=md(L.slice(1).join('\n').replace(/^(?:r[ée]ponse|answer|respuesta|r|a)\s*[:：-]\s*/i,''));if(q&&v)out.push({r:q,v});});
  return out.length>=2?{cards:out,fmt:'questions / réponses'}:null;
}
/* une ligne = une carte : « terme : définition », « **terme** — définition », tabulations, CSV, « :: »… */
function fromLines(t){
  if(typeof window.kcImportParse!=='function')return null;
  let r=null;try{r=kcImportParse(t);}catch(e){}
  if(!r||!r.cards||!r.cards.length)return null;
  /* « PREGUNTA: … » / « RESPUESTA: … » lus comme des cartes « PREGUNTA → texte » : ce n'est pas une carte */
  const lab=new RegExp('^(?:'+LF+'|'+LB+')\\s*\\d*$','i');
  const out=r.cards.map(c=>({r:front(c.f),v:md(c.b)})).filter(c=>c.r&&c.v&&c.r.length<400&&!lab.test(c.r.replace(/[*_]/g,'').trim()));
  return out.length?{cards:out,fmt:r.fmt==='Texte'?'une carte par ligne':r.fmt||'texte'}:null;
}
/* phrases d'introduction / de conclusion des IA (« Voici tes flashcards : », « Bonne révision ! ») */
const CHAT=/^(voici|here (?:are|is)|aqu[ií] (?:tienes|est[aá]n)|claro|bien s[uû]r|parfait|d['’]accord|sure|of course|certainly|j['’]esp[eè]re|i hope|bonne r[ée]vision|n['’]h[ée]site|si tu veux|want me|let me know|dime si|espero)/i;
function strip(t){
  const L=t.split('\n');
  while(L.length&&(!L[0].trim()||CHAT.test(md(L[0]))&&!LBL.test(L[0])))L.shift();
  while(L.length&&(!L[L.length-1].trim()||CHAT.test(md(L[L.length-1]))&&!LBL.test(L[L.length-1])))L.pop();
  return L.join('\n');
}
function dedupe(cards){const seen=new Set();return cards.filter(c=>{const k=noAcc(c.r).replace(/\W+/g,' ').trim()+'|'+noAcc(c.v).replace(/\W+/g,' ').trim().slice(0,60);if(seen.has(k))return false;seen.add(k);return true;});}
function parseAI(raw){
  let t=clean(raw).trim();
  if(!t)return {cards:[],fmt:'',empty:true};
  const tries=[];
  const j=fromJSON(t);if(j)tries.push(Object.assign(j,{w:3}));
  const blocks=[];t.replace(/```[^\n]*\n([\s\S]*?)(?:```|$)/g,(m,b)=>{blocks.push(b);return m;});
  const srcs=blocks.length?[blocks.join('\n\n'),t.replace(/```[^\n]*\n?/g,'')]:[t];
  srcs.forEach(s0=>{const s=strip(s0);
    const a=fromTable(s);if(a)tries.push(Object.assign(a,{w:2.5}));
    const b=fromLabels(s);if(b)tries.push(Object.assign(b,{w:2.4}));
    const c=fromQBlocks(s);if(c)tries.push(Object.assign(c,{w:1.6}));
    const d=fromLines(s);if(d)tries.push(Object.assign(d,{w:1}));});
  /* v111 : texte Knowt / Quizlet (cartes sur plusieurs lignes) */
  if(window.fcParseKnowt&&!tries.some(x=>x.w>=2.4)){let k=null;try{k=window.fcParseKnowt(t,{loose:!/\t/.test(t)});}catch(e){}
    let w=/\t/.test(t)?2.6:1.1;
    if(w<2&&window.kcImportParse){try{const r=window.kcImportParse(t),nl=t.split('\n').filter(l=>l.trim()).length;if((r.dropped||0)>=nl*.2)w=2.2;}catch(e){}}
    if(k&&k.cards.length>=2)tries.push({cards:k.cards.map(c=>({r:c.f,v:c.b})),fmt:k.fmt,w});}
  /* l'IA s'excuse ou demande le PDF : pas de cartes */
  const refuse=t.length<600&&/d[ée]sol[ée]|je ne (?:peux|vois|trouve)|joins ton pdf|aucun (?:fichier|document)|sorry|i can(?:no|')t|i don'?t see|please (?:upload|attach)|lo siento|no puedo|no veo/i.test(t);
  if(!tries.length)return {cards:[],fmt:'',refuse};
  /* le meilleur : beaucoup de cartes, avec un format sûr */
  tries.forEach(x=>{x.cards=dedupe(x.cards);x.sc=x.cards.length*x.w;});
  tries.sort((a,b)=>b.sc-a.sc);
  const best=tries[0];
  if(best.cards.length<2&&(refuse||best.fmt==='CSV'))return {cards:[],fmt:'',refuse};
  return {cards:best.cards.map(c=>({r:c.r.slice(0,2000),v:c.v.slice(0,4000)})),fmt:best.fmt,cut:!!best.cut,title:best.title||''};
}
window.fcParseAI=parseAI;

/* ═════ Réparer les cartes déjà coupées en deux (v102) ═════
   Avant, l'import « autre appli » lisait « PREGUNTA: texte » / « RESPUESTA: texte » comme deux cartes
   (recto « PREGUNTA », verso la question ; recto « RESPUESTA », verso la réponse). On les recolle : une seule carte
   question → réponse. Seulement deux cartes qui se suivent, dans le même dossier, aux rectos exactement « étiquette ». */
const LABQ=new RegExp('^(?:'+LF+')\\s*\\d*\\s*[:：]?$','i'),LABA=new RegExp('^(?:'+LB+')\\s*\\d*\\s*[:：]?$','i');
function repairSplit(){
  let C=null;try{C=eval('concepts');}catch(e){}
  if(!Array.isArray(C)||!C.length)return 0;
  const bare=c=>String(c&&c.term||'').replace(/[*_\s]+/g,' ').trim();
  let n=0;
  for(let i=0;i<C.length-1;i++){
    const a=C[i],b=C[i+1];
    if(!a||!b||(a.folderId||null)!==(b.folderId||null)||a.termHtml||b.termHtml)continue;
    if(!LABQ.test(bare(a))||!LABA.test(bare(b))||!String(a.definition||'').trim()||!String(b.definition||'').trim())continue;
    a.term=String(a.definition).trim();a.definition=String(b.definition).trim();
    if(b.defHtml&&!a.defHtml)a.defHtml=b.defHtml;else if(a.defHtml)delete a.defHtml;
    C.splice(i+1,1);n++;
  }
  if(n){try{if(typeof saveAll==='function')saveAll();}catch(e){}
    if(window.kcLang&&kcLang.fresh)kcLang.fresh();
    try{if(typeof renderAFCList==='function'&&document.getElementById('screen-all-flashcards')?.classList.contains('active'))renderAFCList();}catch(e){}
    notify(n+' flashcard'+(n>1?'s':'')+' réparée'+(n>1?'s':'')+' (question et réponse remises ensemble)','ok');}
  return n;
}
window.fcRepairSplit=repairSplit;
setTimeout(repairSplit,2500);

/* ═════════ 2. Fenêtre ═════════ */
const AIS=[
  {id:'chatgpt',n:'ChatGPT',u:'https://chatgpt.com/',c:'#10a37f',ic:'chat'},
  {id:'gemini',n:'Gemini',u:'https://gemini.google.com/app',c:'#1a73e8',ic:'auto_awesome'},
  {id:'claude',n:'Claude',u:'https://claude.ai/new',c:'#c96442',ic:'emergency'}
];
const LANGS=[['same','Celle du document','Celle du document'],['fr','Français','Français'],['es','Español','Español'],['en','English','English']];
let W=null,DLG=null,tT=0;
function cfg(){let c={};try{c=JSON.parse(LS('kp_fia','{}'))||{};}catch(e){}return Object.assign({n:'30',lang:'same',src:'pdf',topic:''},c);}
function saveCfg(){SS('kp_fia',JSON.stringify({n:W.n,lang:W.lang,src:W.src,topic:W.topic}));}
function ai(){return AIS.find(a=>a.id===W.ai)||AIS[0];}
function promptText(){
  const lg=(LANGS.find(l=>l[0]===W.lang)||LANGS[0])[2];
  const o={kind:'cards',opt:W.n,lang:lg,src:W.src==='topic'?'topic':'pdf',topic:W.topic||''};
  if(window.KIA&&KIA.prompt)try{return KIA.prompt(o);}catch(e){}
  return 'Écris des flashcards sur le document joint, dans un bloc ```json : {"titre":"…","cartes":[{"recto":"…","verso":"…"}]}';
}
const seg=(k,opts,v)=>`<div class="fia-seg" data-k="${k}">${opts.map(([x,t])=>`<button type="button" data-v="${x}" class="${x===v?'on':''}">${esc(t)}</button>`).join('')}</div>`;
function body(){
  const a=ai(),R=W.res,n=R&&R.cards?R.cards.length:0;
  let st='';
  if(W.text.trim()){
    if(n)st=`<div class="fia-st ${R.cut?'warn':'ok'}"><span class="ms">${R.cut?'warning':'check_circle'}</span><b>${n} flashcard${n>1?'s':''} trouvée${n>1?'s':''}</b><small>${esc(R.fmt)}${R.cut?' · la réponse semble coupée : demande « continue » à l’IA et colle la suite à la fin':''}</small></div>`;
    else if(R&&R.refuse)st=`<div class="fia-st err"><span class="ms">attach_file</span><b>L’IA n’a pas écrit de cartes</b><small>Elle n’a sûrement pas reçu ton PDF : joins-le (trombone ou « + »), recolle la consigne et renvoie.</small></div>`;
    else st=`<div class="fia-st err"><span class="ms">help</span><b>Je ne trouve pas de flashcards dans ce texte</b><small>Copie toute la réponse de l’IA (le bouton « copier » sous sa réponse), ou demande-lui : « Remets les cartes dans un bloc de code ».</small></div>`;
  }
  const prev=n?`<div class="fia-prev" translate="no">${R.cards.slice(0,W.all?999:6).map((c,i)=>`<div class="fia-card"><b>${esc(c.r)}</b><span>${esc(c.v)}</span><button type="button" data-fia="del" data-i="${i}" aria-label="Retirer cette carte" title="Retirer"><span class="ms">close</span></button></div>`).join('')}
    ${n>6&&!W.all?`<button type="button" class="fia-more" data-fia="all">Voir les ${n} cartes</button>`:''}</div>`:'';
  const dest=W.onCards?'':`<label class="fia-dest"><span>Ranger dans</span><select class="fi" id="fia-dest">${window.KIA&&KIA.fcFolderOptions?KIA.fcFolderOptions(W.dest):'<option value="__new">Nouveau dossier</option>'}</select></label>`;
  return `<div class="fia">
    <div class="fia-step"><i>1</i><div class="fia-in"><b>Choisis ton IA</b>
      <div class="fia-ais">${AIS.map(x=>`<button type="button" data-ai="${x.id}" class="${x.id===a.id?'on':''}" style="--c:${x.c}"><span class="ms">${x.ic}</span>${x.n}</button>`).join('')}</div>
      <div class="fia-opts">
        <div><span>Cartes</span>${seg('n',[['15','15'],['30','30'],['50','50'],['all','Tout le cours']],W.n)}</div>
        <div><span>Langue</span>${seg('lang',LANGS.map(l=>[l[0],l[1]]),W.lang)}</div>
        <div><span>À partir de</span>${seg('src',[['pdf','Mon PDF'],['topic','Un sujet']],W.src)}</div>
        ${W.src==='topic'?`<input class="fi fia-topic" id="fia-topic" placeholder="Ex. : le cycle de Krebs, la loi de Starling…" value="${esc(W.topic)}" maxlength="200" translate="no">`:''}
      </div>
      <details class="fia-det"><summary>Voir la consigne<span class="ms">expand_more</span></summary><textarea class="fi" readonly id="fia-ptxt" translate="no">${esc(promptText())}</textarea></details>
    </div></div>
    <div class="fia-step"><i>2</i><div class="fia-in"><b>Donne la consigne à ${esc(a.n)}</b>
      <small>${W.src==='topic'?'Colle la consigne (⌘V ou Ctrl+V) et envoie.':'Joins ton PDF (trombone ou « + »), colle la consigne (⌘V ou Ctrl+V), puis envoie.'}</small>
      <button type="button" class="btn btn-p fia-go" data-fia="go" style="--c:${a.c}"><span class="ms">${W.copied?'check':'content_copy'}</span>${W.copied?'Consigne copiée · rouvrir '+esc(a.n):'Copier la consigne et ouvrir '+esc(a.n)}</button>
    </div></div>
    <div class="fia-step"><i>3</i><div class="fia-in"><b>Colle sa réponse ici</b>
      <small>N’importe quelle forme marche : bloc de code, tableau, « Recto / Verso », « Question / Réponse », une carte par ligne…</small>
      <div class="fia-paste"><textarea class="fi" id="fia-ta" spellcheck="false" translate="no" placeholder="Colle ici toute la réponse de l’IA…">${esc(W.text)}</textarea>
        <button type="button" class="btn btn-g btn-sm" data-fia="paste"><span class="ms">content_paste</span>Coller</button></div>
      ${st}${prev}${n?dest:''}
    </div></div>
    <p class="fia-alt">Tes cartes viennent d’Anki, Quizlet, Notion ou Excel ? <button type="button" data-fia="apps">Importer un fichier</button></p>
  </div>`;
}
function draw(keep){
  if(!DLG)return;const b=DLG.el.querySelector('.kc-dlg-b');if(!b)return;
  const ta=$('fia-ta'),f=document.activeElement===ta,p=ta?[ta.selectionStart,ta.selectionEnd]:null,sc=b.scrollTop,
        tp=$('fia-topic'),ft=document.activeElement===tp,pt=tp?tp.selectionStart:0;
  b.innerHTML=body();b.scrollTop=sc;
  if(keep&&f){const t=$('fia-ta');if(t){t.focus();try{t.setSelectionRange(p[0],p[1]);}catch(e){}}}
  if(ft){const t=$('fia-topic');if(t){t.focus();try{t.setSelectionRange(pt,pt);}catch(e){}}}
  const n=W.res&&W.res.cards?W.res.cards.length:0,ok=DLG.el.querySelector('[data-fia="add"]');
  if(ok){ok.disabled=!n;ok.innerHTML=`<span class="ms">add</span>${n?'Ajouter les '+n+' flashcard'+(n>1?'s':''):'Ajouter'}`;}
}
function analyse(){W.res=parseAI(W.text);W.all=false;draw(true);}
function copyGo(){
  if(W.src==='topic'&&!W.topic.trim()){notify('Écris d’abord le sujet','err');const t=$('fia-topic');if(t)t.focus();return;}
  const t=promptText(),a=ai();
  /* la fenêtre s'ouvre tout de suite (sinon le navigateur la bloque), la copie suit */
  window.open(a.u,'_blank','noopener');
  const done=()=>{W.copied=true;draw();notify('Consigne copiée : colle-la dans '+a.n+(W.src==='topic'?'':' avec ton PDF'),'ok');};
  (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(done).catch(()=>{
    const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');done();}catch(e){notify('Copie impossible : ouvre « Voir la consigne » et copie-la','err');}ta.remove();});
}
function add(){
  const R=W.res;if(!R||!R.cards||!R.cards.length)return;
  const cards=R.cards.map(c=>({r:c.r,v:c.v})),title=R.title||(W.src==='topic'?W.topic:'')||'Flashcards '+ai().n;
  if(W.onCards){const f=W.onCards;DLG.close();f(cards,title);notify(cards.length+' flashcards ajoutées','ok');return;}
  const sel=$('fia-dest'),dest=sel?sel.value:W.dest;
  if(!window.KIA||!KIA.addCards){notify('Impossible d’ajouter les cartes','err');return;}
  const n=KIA.addCards(cards,dest,title);if(!n)return;
  if(window.kcLang&&kcLang.fresh)kcLang.fresh();
  const fid=KIA.addCards.fid;DLG.close();notify(n+' flashcards ajoutées','ok');
  if(typeof showScreen==='function')showScreen('all-flashcards');
  if(typeof window.renderAFCList==='function')try{renderAFCList();}catch(e){}
  if(fid&&typeof window.afcOpenView==='function')setTimeout(()=>afcOpenView(fid),60);
}
window.fcxImportAI=function(o){
  o=o||{};
  if(typeof window.kcDlg!=='function'){notify('Fenêtre indisponible','err');return;}
  const c=cfg();
  W={ai:AIS.some(a=>a.id===LS('kp_kia_ai',''))?LS('kp_kia_ai',''):'chatgpt',n:c.n,lang:c.lang,src:c.src,topic:c.topic,text:'',res:null,copied:false,all:false,
     dest:o.folder!=null?(o.folder==='__none__'?'':o.folder):'__new',onCards:o.onCards||null};
  DLG=window.kcDlg({title:'Importer des flashcards avec une IA',sub:'ChatGPT, Gemini ou Claude écrit les cartes, tu colles sa réponse',icon:'auto_awesome',body:body(),
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-fia="add" disabled><span class="ms">add</span>Ajouter</button>',
    onClose(){DLG=null;},
    onOpen(bg){
      bg.classList.add('fia-dlg');
      bg.addEventListener('click',e=>{
        const a=e.target.closest('[data-ai]');if(a){W.ai=a.dataset.ai;SS('kp_kia_ai',W.ai);W.copied=false;draw();return;}
        const s=e.target.closest('.fia-seg button');if(s){W[s.parentNode.dataset.k]=s.dataset.v;W.copied=false;saveCfg();draw();return;}
        const b=e.target.closest('[data-fia]');if(!b)return;const k=b.dataset.fia;
        if(k==='go')copyGo();
        else if(k==='add'&&!b.disabled)add();
        else if(k==='all'){W.all=true;draw();}
        else if(k==='del'){const i=+b.dataset.i;if(W.res&&W.res.cards){W.res.cards.splice(i,1);draw();}}
        else if(k==='apps'){DLG.close();if(window.kcImportOpen)setTimeout(()=>kcImportOpen(),60);}
        else if(k==='paste'){
          if(!navigator.clipboard||!navigator.clipboard.readText){notify('Colle avec '+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ V':'Ctrl + V'),'ok');const t=$('fia-ta');if(t)t.focus();return;}
          navigator.clipboard.readText().then(t=>{if(!t){notify('Le presse-papiers est vide','err');return;}W.text=t;analyse();}).catch(()=>{notify('Colle avec '+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ V':'Ctrl + V'),'ok');const t=$('fia-ta');if(t)t.focus();});}
      });
      bg.addEventListener('input',e=>{
        if(e.target.id==='fia-ta'){W.text=e.target.value;clearTimeout(tT);tT=setTimeout(analyse,350);}
        else if(e.target.id==='fia-topic'){W.topic=e.target.value;W.copied=false;saveCfg();const p=$('fia-ptxt');if(p)p.value=promptText();}
      });
      bg.addEventListener('paste',e=>{if(e.target.id==='fia-ta')setTimeout(()=>{W.text=e.target.value;analyse();},0);});
      bg.addEventListener('change',e=>{if(e.target.id==='fia-dest')W.dest=e.target.value;});
    }});
};
})();
