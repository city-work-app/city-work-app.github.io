/* ═══════════════════════════════════════════════════════════════════════
   fc-knowt.js — v111 (5 déc. 2026)
   Lit les flashcards exportées / copiées depuis Knowt (et Quizlet) quand une
   carte tient sur PLUSIEURS lignes (listes, notes « * », mots en gras qui
   cassent la ligne…). Avant, le site croyait « une ligne = une carte » et
   collait des phrases qui n'allaient pas ensemble.

   fcParseKnowt(texte, {loose})  →  {cards:[{f,b}], fmt, dropped} ou null
   • Avec tabulations (export Knowt normal) : chaque ligne qui contient une
     tabulation est le début d'une définition ; les lignes sans tabulation
     sont rangées dans la définition d'avant ou dans la question d'après
     (on choisit la coupure la plus naturelle : ligne vide, point final,
     majuscule, question avec « ? », même début « Asma equino: »…).
   • loose:true (texte sans tabulation, ex. copié depuis la page) : on
     cherche dans chaque ligne l'endroit où la question s'arrête
     (« …equina? Reducen… », « …de la laringe Prueba… »).
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const CONN=/(?:^|[\s(])(de|del|la|el|los|las|lo|al|en|y|e|o|u|con|por|para|que|sin|entre|hasta|desde|sobre|tras|según|un|una|unos|unas|su|sus|se|le|les|du|des|et|ou|au|aux|dans|pour|avec|sur|par|of|the|and|to|in|with|for|an|by|from|or|at|as|into|di|da|do|der|die|das|und|mit|von|zu)$/i;
const UP='A-ZÀ-ÖØ-ÝÑ',LOW='a-zß-öø-ÿñ';
const reUp=new RegExp('^[¿¡"«'+UP+'0-9]'),reLow=new RegExp('^['+LOW+']');
const reBul=/^[*•·\-–—>→=+]/;
const END=/[.!?)\]»"…]$/;

function tidy(s){
  return String(s||'').replace(/[  ]+/g,' ').replace(/\( +/g,'(').replace(/ +([),.;:])/g,'$1')
    .replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
/* 1) lignes « logiques » : on recolle les morceaux cassés par le gras de Knowt */
function lines(text){
  const raw=String(text||'').replace(/\r\n?/g,'\n').replace(/[​﻿]/g,'').replace(/ /g,' ').split('\n');
  const L=[];let blank=false,soft=false;
  for(const s of raw){
    if(!s.trim()){if(s.length&&!blank)soft=true;else blank=true;continue;}
    const tr=s.trim(),prev=L[L.length-1];
    let glue=false;
    if(prev&&!blank&&!(prev.tab&&s.includes('\t'))){
      const pt=prev.t.replace(/\s+$/,'');
      if(/[(\-–—\/]$/.test(pt)&&!/\t$/.test(prev.t))glue=true;                        // « ( » ou « - » en fin de ligne
      else if(/^[),.;:]/.test(tr))glue=true;                                          // « ), 4 µg… »
      else if(/^\s/.test(s)&&(reLow.test(tr)||/^[0-9(%]/.test(tr)||!/[.!?:]$/.test(pt)))glue=true; // ligne qui commence par une espace
      else if(soft&&!/[.!?:]$/.test(pt)&&reLow.test(tr))glue=true;
      else if(CONN.test(pt))glue=true;
      else if(/(?:^|\s)[b-df-hj-np-tv-xz]$/i.test(pt)&&reLow.test(tr)){glue='word';}                                                // « …a menos de » + « 20 cm »
      if(glue&&s.includes('\t')&&END.test(pt))glue=false;
    }
    if(glue){prev.t=pt0(prev.t)+(glue==='word'||/[(\/]$/.test(pt0(prev.t))?'':' ')+(s.includes('\t')?s.replace(/^\s+/,''):tr);prev.tab=prev.tab||s.includes('\t');}
    else L.push({t:s.includes('\t')?s.replace(/^\s+/,'').replace(/\s+$/,''):tr,blank:blank&&L.length>0,tab:s.includes('\t')});
    blank=false;soft=false;
  }
  return L;
}
function pt0(t){return t.replace(/\s+$/,'');}

/* « Asma equino: », « Bioquímica: »… : débuts de question qui reviennent */
const GEN=/^(tratamiento|diagn[oó]stico|pron[oó]stico|signos?( cl[ií]nicos)?|s[ií]ntomas|causas|otros?|ejemplos?|nota|traitement|signes|treatment|signs|symptoms|definici[oó]n|d[ée]finition|ventajas?|desventajas?|efectos( secundarios)?|complicaciones|indicaciones|profilaxis|prevenci[oó]n|prevention|patogenia|etiolog[ií]a|transmisi[oó]n|mantenimiento|inducci[oó]n|recuperaci[oó]n|premedicaci[oó]n|v|d)$/i;
function prefixes(arr){
  const n={};arr.forEach(t=>{const m=String(t).match(/^([^:?¿\t]{3,40}?)\s*:/);if(m){const k=m[1].trim().toLowerCase();n[k]=(n[k]||0)+1;}});
  return new Set(Object.keys(n).filter(k=>n[k]>=2&&!GEN.test(k)));
}
function prefOf(t){const m=String(t).match(/^([^:?¿\t]{3,40}?)\s*:/);return m?m[1].trim().toLowerCase():null;}

/* note d'une ligne comme début de question */
function startScore(first,firstBlank,before,PF,bw){
  const f=String(first||'').trim();let v=0;
  if(reBul.test(f)||reLow.test(f)||/^[(\[↑↓]/.test(f))v-=3;else if(/^[0-9]/.test(f))v-=.5;else if(reUp.test(f))v+=.5;
  if(firstBlank)v+=(bw==null?2:bw);
  if(before==null)v+=1;
  else{const b=String(before).trim();if(END.test(b))v+=1;else if(/[,;:(\-–—]$/.test(b)||CONN.test(b))v-=2;}
  if(/[¿]/.test(f)||/\?/.test(f))v+=1.5;
  const p=prefOf(f);if(p&&PF.has(p))v+=2;
  return v;
}

/* 2a) avec tabulations */
function withTabs(L){
  const A=[];L.forEach((x,i)=>{if(x.tab)A.push(i);});
  if(A.length<2)return null;
  const PF=prefixes(A.map(i=>L[i].t.split('\t')[0]).concat(L.filter(x=>!x.tab).map(x=>x.t)));
  const cards=[];let dropped=0;
  let defPrev=null;   // tableau des lignes de la définition en cours
  for(let a=0;a<A.length;a++){
    const i=A[a],from=a?A[a-1]+1:0;
    const seg=L.slice(from,i);
    const parts=L[i].t.split('\t');const tp=parts[0].trim(),dp=parts.slice(1).join(' ').trim();
    // meilleure coupure s : seg[0..s) → définition d'avant, seg[s..] + tp → question
    let best=seg.length,bs=-1e9;
    for(let s=seg.length;s>=Math.max(0,seg.length-4);s--){
      const first=s<seg.length?seg[s].t:tp,fb=s<seg.length?seg[s].blank:L[i].blank;
      const before=s>0?seg[s-1].t:(defPrev?defPrev[defPrev.length-1]:null);
      let v=startScore(first,fb,before,PF,.3)-.8*(seg.length-s);
      seg.slice(s).forEach(x=>{if(x.t.length>80)v-=1;if(/\.$/.test(x.t))v-=1;});
      if(s===seg.length&&reUp.test(tp))v+=.5;
      if(!tp&&s===seg.length)v-=4;                                   // question vide
      const len=seg.slice(s).reduce((n,x)=>n+x.t.length,0)+tp.length;if(len>320)v-=2;
      if(v>bs+1e-9){bs=v;best=s;}
    }
    if(!defPrev&&a===0){dropped+=best;}                              // titre au-dessus de la 1re carte
    else if(defPrev)seg.slice(0,best).forEach(x=>defPrev.push((x.blank?'\n':'')+x.t));
    const term=seg.slice(best).map(x=>x.t).concat(tp?[tp]:[]);
    const card={tl:term,dl:dp?[dp]:[]};cards.push(card);defPrev=card.dl;
  }
  // lignes après la dernière tabulation → dernière définition
  L.slice(A[A.length-1]+1).forEach(x=>defPrev.push((x.blank?'\n':'')+x.t));
  return {cards:out(cards),fmt:'Knowt / Quizlet (cartes sur plusieurs lignes)',dropped};
}
function joinTerm(tl){return tidy(tl.reduce((s,x,i)=>s+(i?(reBul.test(x)?'\n':' '):'')+x,''));}
function out(cards){
  return cards.map(c=>({f:joinTerm(c.tl),b:tidy(c.dl.join('\n')).replace(/^[→=:–—-]\s*/,'')})).filter(c=>c.f&&c.b);
}

/* 2b) sans tabulation : où s'arrête la question dans la ligne ? */
const reQ=/\?\s+(?=\S)/g;
const reInv=new RegExp('['+LOW+')]\\s+(?=¿)','g');
const reCap=new RegExp('['+LOW+')]\\s+(?=['+UP+']['+LOW+']{2,})','g');
const reArr=/\S\s+(?=→\s)/g;
function splits(t,TP,curP){
  const o=[];let m;
  const add=(p,q,sc,one)=>{const l=t.slice(0,p).trim(),r=t.slice(q).trim();if((!one&&l.split(/\s+/).length<2)||!r)return;if(l.length>260)sc-=1.5;o.push({p,q,sc});};
  reQ.lastIndex=0;while((m=reQ.exec(t)))add(m.index+1,m.index+m[0].length,3);
  reInv.lastIndex=0;while((m=reInv.exec(t)))add(m.index+1,m.index+m[0].length,2.5);
  reArr.lastIndex=0;while((m=reArr.exec(t))){if(!reUp.test(t)||(t.match(/→/g)||[]).length>1)continue;add(m.index+1,m.index+m[0].length,1.6);}
  reCap.lastIndex=0;while((m=reCap.exec(t))){const l=t.slice(0,m.index+1);if(/\(/.test(l)&&!/\)/.test(l.slice(l.lastIndexOf('('))))continue;if(CONN.test(l)||/\b(?:y|and|et|o|or)$/i.test(l)||((l.match(/"/g)||[]).length%2))continue;const w=l.trim().split(/\s+/).length;add(m.index+1,m.index+m[0].length,1.2-Math.min(.6,l.length/300)+(w<=9&&!/[,.;]/.test(l)?.4:0));}
  /* 2e passage : « Tétanos: Agente y toxina: » quand « Tétanos » commence déjà d'autres questions */
  if(TP&&!o.length&&!/[?¿]/.test(t)){const c=t.match(/^([^:?¿]{3,40}?)\s*:\s+(?=\S)/);if(c){const k=c[1].trim().toLowerCase();if(TP.has(k)&&k!==curP)add(c[1].length,c[0].length,1.6,1);}}
  o.sort((a,b)=>b.sc-a.sc||a.p-b.p);return o;
}
function loose(L,TP){
  const PF=prefixes(L.map(x=>x.t));
  const cards=[];let cur=null,dropped=0;
  const T=1.45;
  for(let j=0;j<L.length;j++){
    const sp=splits(L[j].t,TP,cur?prefOf(cur.tl[0]):null);
    let take=null;
    if(sp.length){
      const S=sp[0];
      // la question peut commencer 1 à 3 lignes plus haut (lignes encore dans la définition d'avant)
      const lo=cur?Math.max(cur.from+1,j-3):Math.max(0,j-3);
      for(let i=j;i>=lo;i--){
        if(i<j&&splits(L[i].t,TP).some(x=>x.sc>=2.5))break;
        if(i<j&&!(reLow.test(L[j].t)||reBul.test(L[j].t))&&!L.slice(i,j).every(x=>x.t.length<=70&&!/\.$/.test(x.t)))break;
        const before=i>0?L[i-1].t:null;
        const v=S.sc+startScore(L[i].t,L[i].blank,cur||i>0?before:null,PF)-.8*(j-i)-(cur&&i===cur.from+1&&!L[i].blank?.5:0);
        if(window.KDBG)window.KDBG.push([j,i,+v.toFixed(2),S.sc,L[j].t.slice(0,90)]);
        if(v>=T&&(!take||v>take.v))take={i,v,S};
      }
    }
    if(take){
      if(cur){cur.dl.splice(cur.dl.length-(j-take.i),j-take.i);}
      else dropped+=take.i;
      const t=L[j].t,S=take.S;
      cur={from:j,tl:L.slice(take.i,j).map(x=>x.t).concat([t.slice(0,S.p).trim()]),dl:[t.slice(S.q).trim()]};
      cards.push(cur);
    }else if(cur)cur.dl.push((L[j].blank?'\n':'')+L[j].t);
    else dropped++;
  }
  return {cards:out(cards),raw:cards,fmt:'Knowt / Quizlet (sans tabulation, coupures devinées)',dropped,loose:true};
}

window.fcParseKnowt=function(text,opt){
  opt=opt||{};
  const L=lines(text);if(L.length<2)return null;
  const nTab=L.filter(x=>x.tab).length;
  if(nTab>=2)return withTabs(L);
  if(opt.loose){const a=loose(L);const TP=new Set(a.raw.map(c=>prefOf(c.tl[0])).filter(Boolean));
    [...TP].forEach(k=>{if(GEN.test(k))TP.delete(k);});
    const b=loose(L,TP);delete b.raw;return b;}
  return null;
};
window.fcKnowtLines=lines;   // pour les tests
})();
