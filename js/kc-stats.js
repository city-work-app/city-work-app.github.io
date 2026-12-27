/* =========================================================
   kc-stats.js — Tableau de bord des statistiques
   v66 (16 nov. 2026) → v90 (1er déc. 2026) : écran refait « plus clean, pro et compréhensible ».
   Remplit #ks2-root dans #screen-profil (l'ancien contenu est gardé caché dans .kst-legacy pour ui.js).
   Période : 7 j / 30 j / 3 mois / 1 an (kst_range). Sources : dailyCounts, sessionHistory, diffData,
   getDiff, folders, courses, questions, dailyGoal.
   Classes « ks3-* » (styles dans kc-v90.css) ; graphiques en HTML (le texte ne se déforme plus) ;
   bulles au survol maison (#ks3-tip, attribut data-t3) — les anciennes infobulles de kc-petits-plus.js ne s'en mêlent pas.
   Sections : résumé en une phrase, 4 chiffres clés, activité (bulle : questions, réussite, temps du jour),
   maîtrise (barre + explication de chaque niveau), réussite dans le temps (barres colorées + tendance),
   « Quand révises-tu le mieux ? » (2 réponses séparées : où tu réussis / quand tu révises), aujourd'hui,
   prévisions, calendrier, par matière, à retravailler, records.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const dk=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).toISOString().slice(0,10);
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const MON=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const WDF=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const WDS=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
const RANGES=[['7','7 jours','7 derniers jours'],['30','30 jours','30 derniers jours'],['90','3 mois','3 derniers mois'],['365','1 an','12 derniers mois']];
let range=(()=>{try{return localStorage.getItem('kst_range')||'30';}catch(e){return '30';}})();
if(!RANGES.some(r=>r[0]===range))range='30';
/* v143 : ce qu'on regarde — '' = ce qui compte dans l'objectif, '*' = tout, sinon un type (q, a, f, m, v) */
const KDS=window.KC_KINDS||[['q','QCM','quiz']],ALLK=KDS.map(k=>k[0]);
let VIEW='',SUBJ=false;
const kinds=()=>VIEW==='*'?ALLK:VIEW?[VIEW]:kcGoalKinds();
const sameGoal=()=>kinds().join()===kcGoalKinds().join();
const UNIT=()=>{if(SUBJ)return 'question';const k=kinds();return k.length===1&&k[0]==='f'?'carte':k.length===1&&k[0]==='m'?'idée':'question';};
const pl=(n,w,ws)=>nf(n)+' '+(n>1?(ws||w+'s'):w);
const kd=k=>new Date(k+'T12:00:00');
const fmtD=k=>{const d=kd(k);return d.getDate()+' '+MON[d.getMonth()];};
const fmtDL=k=>{const d=kd(k),w=WDF[d.getDay()];return w.charAt(0).toUpperCase()+w.slice(1)+' '+d.getDate()+' '+MON[d.getMonth()];};
const zone=r=>r==null?'none':r>=75?'good':r>=50?'mid':'bad';

function fmtDur(s){s=Math.round(s||0);if(s<60)return s?'< 1 min':'0 min';const m=Math.round(s/60);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+String(r).padStart(2,'0'):'');}
function sessDate(s){return s.date||(s.ts?dk(new Date(s.ts)):'');}
function delta(cur,prev,unit,per){
  if(prev==null||(!prev&&!cur))return `<span class="ks3-delta">pas de comparaison</span>`;
  if(!prev)return `<span class="ks3-delta up"><span class="ms">trending_up</span>rien avant</span>`;
  const d=unit==='pt'?Math.round(cur-prev):Math.round((cur-prev)/prev*100);
  const tip=unit==='pt'?`Période d’avant : ${Math.round(prev)} %`:`Période d’avant : ${nf(prev)}`;
  if(!d)return `<span class="ks3-delta" data-t3="${esc(tip)}">= comme avant</span>`;
  return `<span class="ks3-delta ${d>0?'up':'down'}" data-t3="${esc(tip)}"><span class="ms">${d>0?'trending_up':'trending_down'}</span>${d>0?'+':''}${d}${unit==='pt'?' pt':' %'}</span>`;
}
function data(){
  const K=kinds(),dc=kcDayMap(K),dcG=kcDayMap(kcGoalKinds()),dcA=kcDayMap(),dd=G('diffData',{})||{};
  const onlyF=K.length===1&&K[0]==='f';
  /* sessions du type choisi ; seulement des flashcards : leur réussite = cartes sues */
  let sh=(G('sessionHistory',[])||[]).filter(s=>K.includes(kcSessKind(s)));if(onlyF)sh=sh.map(s=>Object.assign({},s,{type:''}));
  const qs=G('questions',[])||[],cs=G('courses',[])||[],fs=G('folders',[])||[];
  const goal=Math.max(1,G('dailyGoal',10)||10);
  const gd=typeof getDiff==='function'?getDiff:(id=>{const d=dd[id];if(!d||!d.attempts)return 'new';const r=d.errors/d.attempts;return r>=.5?'hard':r>=.2?'medium':'easy';});
  const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
  /* par jour : réussite et temps (sessionHistory) */
  const day={};
  sh.forEach(s=>{const d=sessDate(s);if(!d)return;const o=day[d]||(day[d]={t:0,c:0,secs:0,n:0});o.n++;o.secs+=(s.duration||s.secs||0);if(s.type!=='flashcards'){o.t+=s.total||0;o.c+=s.correct||0;}});
  return {dc,dcG,dcA,sh,dd,qs,cs,fs,goal,gd,boy,day,same:sameGoal()};
}
function periodStats(D,days,offset){
  const today=new Date(),end=addD(today,-offset*days),keys=[];
  for(let i=days-1;i>=0;i--)keys.push(dk(addD(end,-i)));
  const set=new Set(keys),qn=keys.reduce((a,k)=>a+(D.dc[k]||0),0),active=keys.filter(k=>(D.dc[k]||0)>0).length;
  let tot=0,cor=0,secs=0,sess=0;
  D.sh.forEach(s=>{const d=sessDate(s);if(!set.has(d))return;sess++;secs+=(s.duration||s.secs||0);if(s.type!=='flashcards'){tot+=s.total||0;cor+=s.correct||0;}});
  return {keys,qn,active,rate:tot?cor/tot*100:null,tot,secs,sess,goalDays:keys.filter(k=>(D.dcG[k]||0)>=D.goal).length};
}
function streaks(D){
  const has=k=>(D.dcA[k]||0)>0;let cur=0,d=new Date();   /* la série compte tout */
  if(!has(dk(d)))d=addD(d,-1);
  while(has(dk(d))&&cur<3650){cur++;d=addD(d,-1);}
  const ks=Object.keys(D.dcA).filter(k=>D.dcA[k]>0).sort();let best=0,run=0,prev=null;
  ks.forEach(k=>{const t=Date.parse(k+'T12:00:00Z');run=prev!=null&&Math.round((t-prev)/864e5)===1?run+1:1;best=Math.max(best,run);prev=t;});
  return {cur,best:Math.max(best,cur),today:has(dk(new Date()))};
}
const niceMax=v=>{if(v<=5)return 5;const p=Math.pow(10,Math.floor(Math.log10(v))),s=[1,2,2.5,5,10].find(x=>x*p>=v);return s*p;};

/* ── 1. Activité (barres HTML, bulle au survol) ── */
/* détail d'un jour : « QCM 45, annales 20 » (si plusieurs types sont affichés) */
function partsTxt(ks){const K=kinds();if(SUBJ||K.length<2)return '';const t={};ks.forEach(k=>{const p=kcDayParts(k);K.forEach(x=>{t[x]=(t[x]||0)+(p[x]||0);});});const L=KDS.filter(k=>t[k[0]]);if(!L.length||(L.length===1&&L[0][0]==='q'))return '';return ' · '+L.map(k=>k[1]+' : '+nf(t[k[0]])).join(', ');}
function activity(D,days){
  const U=UNIT();
  const today=new Date(),weekly=days>90;let pts=[];
  if(!weekly){for(let i=days-1;i>=0;i--){const d=addD(today,-i),k=dk(d),o=D.day[k];
    pts.push({v:D.dc[k]||0,k,today:i===0,lbl:days<=7?WDS[d.getDay()]:String(d.getDate()),first:d.getDate()===1,mon:MON[d.getMonth()],
      tip:`${i===0?'Aujourd’hui':fmtDL(k)} · ${pl(D.dc[k]||0,U)}`+partsTxt([k])+(o&&o.t?` · ${Math.round(o.c/o.t*100)} % de bonnes réponses`:'')+(o&&o.secs?` · ${fmtDur(o.secs)}`:'')});}}
  else{const n=Math.ceil(days/7);for(let w=n-1;w>=0;w--){let v=0,t=0,c=0,secs=0;const e=addD(today,-w*7),wk=[];for(let i=0;i<7;i++){const k=dk(addD(e,-i));wk.push(k);v+=D.dc[k]||0;const o=D.day[k];if(o){t+=o.t;c+=o.c;secs+=o.secs;}}const s=addD(e,-6);
    pts.push({v,today:w===0,lbl:s.getDate()+' '+MON[s.getMonth()],first:s.getDate()<=7,mon:MON[s.getMonth()],tip:`Semaine du ${s.getDate()} ${MON[s.getMonth()]} · ${pl(v,U)}`+partsTxt(wk)+(t?` · ${Math.round(c/t*100)} % de bonnes réponses`:'')+(secs?` · ${fmtDur(secs)}`:'')});}}
  const goal=weekly?D.goal*7:D.goal,mx=niceMax(Math.max(D.same?goal*1.1:0,...pts.map(p=>p.v),1)),n=pts.length;
  const every=n<=7?1:n<=31?(n<=14?2:5):weekly?Math.ceil(n/9):Math.ceil(n/8);
  const cols=pts.map((p,i)=>{
    let lab='';
    if(weekly){if(p.first&&i)lab=p.mon;else if(i===0)lab=p.mon;}
    else if(n<=7)lab=p.lbl;else if((n-1-i)%every===0)lab=p.lbl;
    return `<div class="ks3-col${(D.same?p.v>=goal:p.v)?' ok':''}${p.today?' now':''}${p.v?'':' zero'}" data-t3="${esc(p.tip)}" style="--i:${i}"><i style="height:${p.v?Math.max(2.5,p.v/mx*100).toFixed(1):0}%"></i><span class="ks3-xl">${esc(lab)}</span></div>`;
  }).join('');
  const gy=Math.min(100,goal/mx*100);
  return `<div class="ks3-chart" style="--n:${n}">
    <div class="ks3-yax"><span style="bottom:100%">${nf(mx)}</span><span style="bottom:50%">${nf(mx/2)}</span><span style="bottom:0">0</span></div>
    <div class="ks3-plot"><div class="ks3-gl" style="bottom:100%"></div><div class="ks3-gl" style="bottom:50%"></div><div class="ks3-gl base" style="bottom:0"></div>
      ${D.same?`<div class="ks3-goal" style="bottom:${gy.toFixed(1)}%"><span>objectif ${nf(goal)}${weekly?' / sem.':''}</span></div>`:''}
      <div class="ks3-cols${n>60?' dense':''}">${cols}</div></div></div>`;
}

/* ── 2. Réussite dans le temps : une barre par jour de QCM (par semaine sur 3 mois / 1 an), couleur = zone ── */
function success(D,days){
  const today=new Date(),start=dk(addD(today,-(days-1))),weekly=days>30;
  const buckets=[];const map={};
  Object.keys(D.day).sort().forEach(k=>{
    if(k<start)return;const o=D.day[k];if(!o.t)return;
    let key=k,lbl=String(kd(k).getDate()),tip=fmtDL(k);
    if(weekly){const d=kd(k),m=addD(d,-((d.getDay()+6)%7));key=dk(m);lbl=m.getDate()+' '+MON[m.getMonth()];tip='Semaine du '+lbl;}
    const b=map[key]||(map[key]={key,lbl,tip,t:0,c:0});if(!buckets.includes(b))buckets.push(b);b.t+=o.t;b.c+=o.c;
  });
  if(buckets.length<2)return {html:'<div class="ks3-empty"><span class="ms">show_chart</span>Fais des QCM au moins deux jours sur la période pour voir comment ta réussite évolue.</div>',trend:null};
  buckets.forEach(b=>b.r=b.c/b.t*100);
  /* jour seul sous la barre, le mois au premier jour affiché et quand il change */
  if(!weekly){let lm=-1;buckets.forEach(b=>{const m=kd(b.key).getMonth();if(m!==lm){b.lbl+=' '+MON[m];lm=m;}});}
  const tot=buckets.reduce((a,b)=>a+b.t,0),avg=buckets.reduce((a,b)=>a+b.c,0)/tot*100;
  /* tendance : 1re moitié vs 2e moitié (pondérée par le nombre de questions) */
  const h=Math.floor(buckets.length/2),A=buckets.slice(0,h),B=buckets.slice(buckets.length-h);
  const w=a=>a.reduce((s,b)=>s+b.c,0)/Math.max(1,a.reduce((s,b)=>s+b.t,0))*100;
  const ra=w(A),rb=w(B),dt=Math.round(rb-ra);
  const few=b=>b.t<8;
  const cols=buckets.map((b,i)=>`<div class="ks3-scol z-${zone(b.r)}${few(b)?' few':''}" data-t3="${esc(b.tip+' · '+Math.round(b.r)+' % de bonnes réponses ('+pl(b.t,'question')+')'+(few(b)?' — peu de questions, moins fiable':''))}" style="--i:${i};--h:${Math.max(3,b.r).toFixed(1)}%">
      <b>${Math.round(b.r)}</b><i style="height:${Math.max(3,b.r).toFixed(1)}%"></i><span class="ks3-xl">${esc(buckets.length>12&&i%Math.ceil(buckets.length/10)&&i!==buckets.length-1?'':b.lbl)}</span></div>`).join('');
  const html=`<div class="ks3-chart ks3-schart">
    <div class="ks3-yax"><span style="bottom:100%">100 %</span><span style="bottom:75%">75 %</span><span style="bottom:50%">50 %</span><span style="bottom:0">0</span></div>
    <div class="ks3-plot"><div class="ks3-band good"></div><div class="ks3-band mid"></div><div class="ks3-band bad"></div>
      <div class="ks3-gl" style="bottom:100%"></div><div class="ks3-gl" style="bottom:75%"></div><div class="ks3-gl" style="bottom:50%"></div><div class="ks3-gl base" style="bottom:0"></div>
      <div class="ks3-avg" style="bottom:${avg.toFixed(1)}%"></div>
      <div class="ks3-cols ks3-scols${buckets.length>16?' many':''}">${cols}</div></div></div>
    <div class="ks3-zkey"><span><i class="avg"></i>ta moyenne : ${Math.round(avg)} %</span><span><i class="good"></i>75 % et plus : bien</span><span><i class="mid"></i>50 à 74 % : moyen</span><span><i class="bad"></i>moins de 50 % : à retravailler</span></div>`;
  return {html,trend:{dt,ra,rb,avg,n:buckets.length,weekly}};
}

/* ── 3. Quand révises-tu le mieux ? ── */
const SL=[['Nuit','bedtime',0,6,'la nuit'],['Matin','wb_twilight',6,10,'le matin'],['Fin de matinée','light_mode',10,12,'en fin de matinée'],['Midi – début d’après-midi','wb_sunny',12,15,'entre midi et 15 h'],['Après-midi','sunny',15,18,'l’après-midi'],['Soirée','wb_twilight',18,21,'en soirée'],['Fin de soirée','nights_stay',21,24,'en fin de soirée']];
function moments(D){
  const B=SL.map(x=>({n:x[0],ic:x[1],w:x[4],h:`${x[2]} h – ${x[3]===24?'minuit':x[3]+' h'}`,q:0,c:0,s:0}));
  D.sh.forEach(x=>{if(!x.ts||x.type==='flashcards')return;const h=new Date(x.ts-(x.duration||0)*500).getHours();const k=SL.findIndex(y=>h>=y[2]&&h<y[3]);if(k<0)return;B[k].q+=x.total||0;B[k].c+=x.correct||0;B[k].s++;});
  const totQ=B.reduce((a,b)=>a+b.q,0),MIN=15;
  B.forEach(b=>{b.r=b.q?Math.round(b.c/b.q*100):null;b.share=totQ?Math.round(b.q/totQ*100):0;b.ok=b.q>=MIN;});
  const okB=B.filter(b=>b.ok),best=okB.slice().sort((a,b)=>b.r-a.r)[0],worst=okB.length>1?okB.slice().sort((a,b)=>a.r-b.r)[0]:null,most=B.slice().sort((a,b)=>b.q-a.q)[0];
  if(!totQ)return `<div class="ks3-empty"><span class="ms">schedule</span>Fais quelques QCM à différents moments de la journée pour le découvrir.</div>`;
  const mq=Math.max(...B.map(b=>b.q),1);
  const tips=[];
  if(best&&most&&best!==most&&most.ok&&best.r-most.r>=5)tips.push(`Tu réussis <b>${best.r-most.r} points de plus</b> ${best.w} ${/^en/.test(most.w)?'qu’'+most.w:'que '+most.w}, alors que c’est ${most.w} que tu révises le plus : garde ${best.w} pour les QCM difficiles.`);
  else if(best&&most&&best===most&&okB.length>1)tips.push(`Ton moment préféré est aussi celui où tu réussis le mieux : continue comme ça !`);
  const rows=B.map(b=>`<div class="ks3-mrow${b===best?' best':''}${b===most?' most':''}${b.q?'':' empty'}" data-t3="${esc(b.n+' ('+b.h+') · '+pl(b.q,'question')+' en '+pl(b.s,'session')+(b.r!=null?' · '+b.r+' % de bonnes réponses':'')+(b.q&&!b.ok?' — pas assez de questions pour juger':''))}">
      <span class="ks3-mn"><span class="ms">${b.ic}</span><span><b>${esc(b.n)}</b><small>${b.h}</small></span></span>
      <span class="ks3-mq"><span class="ks3-mbar"><i style="width:${(b.q/mq*100).toFixed(1)}%"></i></span><em>${b.q?nf(b.q):'—'}</em></span>
      <span class="ks3-mr z-${b.ok?zone(b.r):'none'}">${b.r==null?'—':b.ok?b.r+' %':'<small>trop peu</small>'}</span>
    </div>`).join('');
  return `<div class="ks3-mhi">
      <div class="ks3-hi best"><span class="ms">emoji_events</span><div><small>Où tu réussis le mieux</small><b>${best?esc(best.n):'—'}</b><em>${best?best.r+' % de bonnes réponses · '+best.h:'pas encore assez de QCM (15 questions par moment)'}</em></div></div>
      <div class="ks3-hi most"><span class="ms">schedule</span><div><small>Quand tu révises le plus</small><b>${esc(most.n)}</b><em>${most.share} % de tes questions · ${most.h}</em></div></div>
    </div>
    <div class="ks3-mtab"><div class="ks3-mrow ks3-mhead"><span>Moment</span><span>Questions faites</span><span>Réussite</span></div>${rows}</div>
    ${tips.length?`<p class="ks3-tipline"><span class="ms">lightbulb</span><span>${tips[0]}</span></p>`:''}
    ${worst&&worst!==best&&worst.r<50?`<p class="ks3-tipline warn"><span class="ms">bedtime</span><span>${esc(worst.n)} : seulement ${worst.r} % de réussite. Tu es peut-être fatigué(e) à ce moment-là.</span></p>`:''}`;
}

function heat(D){
  const today=new Date(),weeks=20,dow=(today.getDay()+6)%7,start=addD(today,-(weeks-1)*7-dow);
  const lv=v=>!v?0:v<D.goal/2?1:v<D.goal?2:v<D.goal*2?3:4;let cells='',months='',lastM=-1;
  for(let w=0;w<weeks;w++){
    const d0=addD(start,w*7);
    if(d0.getMonth()!==lastM){months+=`<span style="grid-column:${w+1}/span 3">${MON[d0.getMonth()]}</span>`;lastM=d0.getMonth();}
    for(let i=0;i<7;i++){const d=addD(start,w*7+i);if(d>today){cells+='<i class="f"></i>';continue;}const k=dk(d),v=D.dc[k]||0;cells+=`<i class="l${lv(v)}${k===dk(today)?' now':''}" data-t3="${esc(fmtDL(k)+' · '+pl(v,'question'))}"></i>`;}
  }
  return `<div class="ks3-heat"><div class="ks3-heat-in"><div class="ks3-heat-d"><span></span><span>L</span><span></span><span>M</span><span></span><span>V</span><span></span></div><div class="ks3-heat-r"><div class="ks3-heat-m" style="grid-template-columns:repeat(${weeks},1fr)">${months}</div><div class="ks3-heat-g" style="grid-template-columns:repeat(${weeks},1fr)">${cells}</div></div></div>
    <div class="ks3-heat-k"><span>0</span><i class="l1" data-t3="Moins de la moitié de l’objectif"></i><i class="l2" data-t3="Presque l’objectif"></i><i class="l3" data-t3="Objectif atteint"></i><i class="l4" data-t3="Plus du double de l’objectif"></i><span>2× l’objectif</span></div></div>`;
}

/* ── Rendu ── */
/* v143 : filtre du haut, avec le total de chaque type sur la période */
function kTabs(P){
  const t={};ALLK.forEach(k=>t[k]=0);P.keys.forEach(d=>{const p=kcDayParts(d);ALLK.forEach(k=>t[k]+=p[k]||0);});
  const gl=kcKindsLabel(),gk=kcGoalKinds(),one=gk.length===1,all=ALLK.reduce((s,k)=>s+t[k],0),b=(v,ic,n,c,on,tip)=>`<button type="button" role="tab" aria-selected="${on}" class="k143-k${on?' on':''}" data-ks2="kind" data-v="${v}"${tip?` data-t3="${esc(tip)}"`:''}><span class="ms">${ic}</span>${esc(n)}<em>${nf(c)}</em></button>`;
  return b('*','select_all','Tout',all,VIEW==='*'||(!VIEW&&!gl))+(gl&&!one?b('','flag',gl,gk.reduce((s,k)=>s+t[k],0),!VIEW,'Ce qui compte dans ton objectif'):'')+KDS.map(k=>b(k[0],k[2],k[1],t[k[0]],VIEW===k[0]||(!VIEW&&one&&gk[0]===k[0]))).join('');
}
window.kcStatsGoalChanged=()=>{VIEW='';render();};
/* ═════ v213 (27 déc. 2026) : statistiques d'UNE matière (« Statistiques » depuis la page d'une matière, window._kcStFor) ═════
   Jour par jour : journal kcu_an (kc-an.js), réponses comptées par cours. Temps d'avant la v213 : partagé selon le nombre de réponses. */
function subjData(fid){
  const D=data(),C=D.cs.filter(c=>c.folderId===fid),ids=new Set(C.map(c=>c.id)),dc={},day={},byC={},A=window.kcAnDays?window.kcAnDays():{};
  for(const k in A)for(const dev in A[k]){const x=A[k][dev]||{};for(const c in x.c||{}){if(!ids.has(c))continue;const [n,ok,s]=x.c[c],o=day[k]||(day[k]={t:0,c:0,secs:0,n:1});dc[k]=(dc[k]||0)+n;o.t+=n;o.c+=ok;o.secs+=s!=null?s:x.n?(x.s||0)*n/x.n:0;const b=byC[c]||(byC[c]={n:0,k:0,last:''});b.n+=n;b.k+=ok;if(k>b.last)b.last=k;}}
  return Object.assign(D,{C,ids,dc,dcG:dc,dcA:dc,day,byC,same:false,sub:1,qs:D.qs.filter(q=>ids.has(q.courseId)&&!D.boy(q.id))});
}
function renderSubj(root,f){
  SUBJ=true;let h='';try{h=subjHTML(f);}finally{SUBJ=false;}root.innerHTML=h;
}
function subjHTML(f){
  const D=subjData(f.id),days=+range,R=RANGES.find(r=>r[0]===range),per=R[1],today=new Date(),Q=D.qs,N=Q.length;
  const sum=off=>{let n=0,c=0,s=0,a=0;for(let i=0;i<days;i++){const k=dk(addD(today,-i-off*days)),o=D.day[k];if(o&&o.t){n+=o.t;c+=o.c;s+=o.secs;a++;}}return {n,s,a,r:n?c/n*100:null};};
  const P=sum(0),V=sum(1),cnt={acquired:0,easy:0,medium:0,hard:0,new:0};Q.forEach(q=>{const d=D.gd(q.id);cnt[d in cnt?d:'new']++;});
  const tot=N||1,mast=Math.round((cnt.acquired+cnt.easy+cnt.medium)/tot*100),seen=N?Math.round((N-cnt.new)/tot*100):0;
  const parts=[['Acquises','Réussies 2 fois de suite',cnt.acquired,'#22C55E'],['Faciles','Réussies du premier coup, à confirmer une 2e fois',cnt.easy,'#A3E635'],['Moyennes','Réussies la dernière fois, ratées juste avant',cnt.medium,'#F59E0B'],['Difficiles','Ratées la dernière fois',cnt.hard,'#EF4444'],['Jamais vues','Pas encore rencontrées en QCM',cnt.new,'color-mix(in srgb,var(--kc-ink-2) 30%,transparent)']];
  window._ks3Hard=Q.filter(q=>D.gd(q.id)==='hard');
  const weak=Q.map(q=>{const d=D.dd[q.id];return d&&d.attempts>=2?{q,r:(d.errors||0)/d.attempts,a:d.attempts}:null;}).filter(x=>x&&x.r>0).sort((a,b)=>b.r-a.r||b.a-a.a).slice(0,8);window._ks2Weak=weak.map(x=>x.q);
  const last=Object.keys(D.dc).filter(k=>D.dc[k]>0).sort().pop(),SU=success(D,days),nCards=(G('flashcards',[])||[]).filter(c=>D.ids.has(c.courseId)).length;
  const rows=D.C.map(c=>{const q=Q.filter(x=>x.courseId===c.id);let at=0,er=0,s=0,m=0,h=0;q.forEach(x=>{const d=D.dd[x.id];if(d&&d.attempts){at+=d.attempts;er+=d.errors||0;s++;}const g=D.gd(x.id);if(g==='acquired'||g==='easy'||g==='medium')m++;if(g==='hard')h++;});
    return {c,n:q.length,seen:s,rate:at?Math.round((1-er/at)*100):null,mast:q.length?Math.round(m/q.length*100):0,hard:h,last:(D.byC[c.id]||{}).last||''};}).sort((a,b)=>(b.n>0)-(a.n>0)||a.mast-b.mast);
  const lead=!N?'Cette matière n’a pas encore de question : importe un QCM pour voir ta progression.':!last&&seen?`Tu as déjà vu <b>${seen} %</b> des ${nf(N)} questions de cette matière. Tes prochains QCM s’afficheront ici jour par jour.`:!last?`Tu n’as pas encore fait de QCM dans cette matière. Elle a <b>${pl(N,'question')}</b>.`:!P.n?`Rien dans cette matière sur les ${esc(R[2].toLowerCase())}. Dernière fois : ${fmtDL(last).toLowerCase()}.`:`Sur les ${esc(R[2].toLowerCase())}, tu as répondu à <b>${pl(P.n,'question')}</b> de cette matière en <b>${pl(P.a,'jour')}</b>, avec <b class="z-${zone(P.r)}">${Math.round(P.r)} % de bonnes réponses</b>.`;
  return `<header class="ks3-head">
    <div class="ks3-hl"><button type="button" class="hub-back ks3-back" data-ks2="back" aria-label="Retour à la matière" data-t3="Retour à la matière"><span class="ms">arrow_back</span></button>
      <div><p class="ks3-kick">Statistiques de la matière</p><h1 translate="no">${esc(f.name)}</h1></div></div>
    <button type="button" class="btn btn-g" data-ks2="global"><span class="ms">bar_chart</span>Toutes les matières</button>
    <div class="ks3-seg" role="tablist" aria-label="Période">${RANGES.map(([v,l,t])=>`<button class="${v===range?'on':''}" data-ks2="range" data-v="${v}" role="tab" aria-selected="${v===range}" data-t3="${esc(t)}">${l}</button>`).join('')}</div>
  </header>
  <p class="ks3-lead"><span class="ms">insights</span><span>${lead}</span></p>
  <section class="ks3-kpis">
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">quiz</span>Questions · ${per}</div><div class="ks3-kpi-v">${nf(P.n)}</div><div class="ks3-kpi-f">${delta(P.n,V.n)}<span>vs période d’avant</span></div></div>
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">check_circle</span>Bonnes réponses · ${per}</div><div class="ks3-kpi-v z-${zone(P.r)}">${P.r==null?'—':Math.round(P.r)+'<small> %</small>'}</div><div class="ks3-kpi-f">${P.r==null?'<span>aucun QCM sur la période</span>':delta(P.r,V.r,'pt')+'<span>vs période d’avant</span>'}</div></div>
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">schedule</span>Temps de QCM · ${per}</div><div class="ks3-kpi-v">${fmtDur(P.s)}</div><div class="ks3-kpi-f"><span>${P.a?'≈ '+fmtDur(P.s/P.a)+' par jour révisé':'pas encore de temps'}</span></div></div>
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">event</span>Dernière révision</div><div class="ks3-kpi-v k213-kd">${last?fmtD(last):'—'}</div><div class="ks3-kpi-f"><span>${pl(D.C.length,'cours','cours')} · ${pl(nCards,'flashcard')}</span></div></div>
  </section>
  <section class="ks3-row">
    <div class="ks3-card ks3-wide"><div class="ks3-card-h"><div><h2>Activité</h2><p>Questions de cette matière par ${days>90?'semaine':'jour'} · passe la souris sur une barre pour le détail</p></div></div>${activity(D,days)}</div>
    <div class="ks3-card ks3-mastc"><div class="ks3-card-h"><div><h2>Maîtrise</h2><p>${N?`Où en sont tes ${pl(N,'question')}`:'Pas encore de question'}</p></div></div>
      <div class="ks3-big"><b>${N?mast:0}<small>%</small></b><span>maîtrisées<br><em>${seen} % déjà vues</em></span></div>
      <div class="ks3-stack">${parts.map(p=>p[2]?`<i style="flex:${p[2]};background:${p[3]}" data-t3="${esc(p[0]+' : '+nf(p[2])+' ('+Math.round(p[2]/tot*100)+' %)')}"></i>`:'').join('')}</div>
      <ul class="ks3-legend">${parts.map(p=>`<li data-t3="${esc(p[1])}"><i style="background:${p[3]}"></i><span><b>${p[0]}</b><small>${p[1]}</small></span><em>${nf(p[2])}</em></li>`).join('')}</ul>
      ${cnt.hard?`<button class="btn btn-p ks3-sm" data-ks2="allhard"><span class="ms">bolt</span>Réviser les difficiles (${Math.min(40,cnt.hard)})</button>`:''}</div>
  </section>
  <section class="ks3-card"><div class="ks3-card-h"><div><h2>Réussite au fil du temps</h2><p>% de bonnes réponses ${days>30?'chaque semaine':'chaque jour où tu as fait des QCM de cette matière'}</p></div></div>${SU.html}</section>
  <section class="ks3-card"><div class="ks3-card-h"><div><h2>Par cours</h2><p>Les moins maîtrisés en premier · clique pour ouvrir le cours</p></div></div>
    ${rows.length?`<div class="ks3-subj"><div class="ks3-subj-h"><span>Cours</span><span>Vues</span><span>Bonnes réponses</span><span>Maîtrise</span><span></span></div>${rows.map(x=>`<div class="ks3-subj-r" data-ks2="course" data-v="${esc(x.c.id)}" role="button" tabindex="0">
        <span class="ks3-subj-n"><i style="background:${esc(f.color||'var(--kc-primary)')}"></i><span translate="no">${esc(x.c.name)}</span></span>
        <span class="ks3-num">${nf(x.seen)}<small> / ${nf(x.n)}</small></span><span class="ks3-num z-${zone(x.rate)}">${x.rate==null?'—':x.rate+' %'}</span>
        <span class="ks3-mbar2"><span><i style="width:${x.mast}%"></i></span><b>${x.mast} %</b></span>
        <span>${x.hard?`<button class="ks3-pill" data-ks2="chard" data-v="${esc(x.c.id)}" data-t3="Réviser les questions difficiles de ce cours"><span class="ms">bolt</span>${pl(x.hard,'difficile')}</button>`:x.n?'<span class="ks3-ok" data-t3="Aucune question difficile"><span class="ms f">verified</span></span>':''}</span></div>`).join('')}</div>`:'<div class="ks3-empty"><span class="ms">folder_open</span>Cette matière n’a pas encore de cours.</div>'}</section>
  <section class="ks3-card"><div class="ks3-card-h"><div><h2>À retravailler</h2><p>Les questions de cette matière où tu te trompes le plus souvent</p></div>${weak.length?`<button class="btn btn-p ks3-sm" data-ks2="weak"><span class="ms">play_arrow</span>Réviser ces ${weak.length}</button>`:''}</div>
    ${weak.length?`<ol class="ks3-weak">${weak.map(x=>{const c=D.C.find(y=>y.id===x.q.courseId),ok=Math.round((1-x.r)*100);return `<li translate="no"><div><b>${esc(String(x.q.question||'').slice(0,120))}${String(x.q.question||'').length>120?'…':''}</b><small>${esc(c&&c.name||'')}</small></div><span class="ks3-rate z-${zone(ok)}">${Math.round((1-x.r)*x.a)}/${x.a}</span></li>`;}).join('')}</ol>`:'<div class="ks3-empty"><span class="ms">sentiment_satisfied</span>Rien à signaler : aucune question ratée plusieurs fois.</div>'}</section>`;
}
function render(){
  const root=$('ks2-root');if(!root)return;
  {const f=window._kcStFor&&(G('folders',[])||[]).find(x=>x.id===window._kcStFor);if(f){root.classList.add('ks3');renderSubj(root,f);return;}}
  root.classList.add('ks3');
  const D=data(),days=+range,P=periodStats(D,days,0),Q=periodStats(D,days,1),S=streaks(D);
  const R=RANGES.find(r=>r[0]===range),per=R[1],perL=R[2];
  const allQ=(window.kcStatQs||(x=>x))(D.qs.filter(q=>!D.boy(q.id)));
  const cnt={acquired:0,easy:0,medium:0,hard:0,new:0};allQ.forEach(q=>{const d=D.gd(q.id);cnt[d in cnt?d:'new']++;});
  const tot=allQ.length||1,mastPct=Math.round((cnt.acquired+cnt.easy+cnt.medium)/tot*100),seenPct=Math.round((tot-cnt.new)/tot*100);
  const parts=[
    {k:'acquired',l:'Acquises',d:'Réussies 2 fois de suite',n:cnt.acquired,c:'#22C55E'},
    {k:'easy',l:'Faciles',d:'Réussies du premier coup, à confirmer une 2e fois',n:cnt.easy,c:'#A3E635'},
    {k:'medium',l:'Moyennes',d:'Réussies la dernière fois, ratées juste avant',n:cnt.medium,c:'#F59E0B'},
    {k:'hard',l:'Difficiles',d:'Ratées la dernière fois',n:cnt.hard,c:'#EF4444'},
    {k:'new',l:'Jamais vues',d:'Pas encore rencontrées en QCM',n:cnt.new,c:'color-mix(in srgb,var(--kc-ink-2) 30%,transparent)'}];
  const arch=id=>!!id&&typeof isFolderArchived==='function'&&isFolderArchived(id);
  const subj=D.fs.filter(f=>f.type!=='annales'&&!arch(f.id)).map(f=>{
    const cids=new Set(D.cs.filter(c=>c.folderId===f.id).map(c=>c.id)),fq=allQ.filter(q=>cids.has(q.courseId));
    let at=0,er=0,seen=0,m=0,h=0;fq.forEach(q=>{const d=D.dd[q.id];if(d&&d.attempts){at+=d.attempts;er+=d.errors||0;seen++;}const g=D.gd(q.id);if(g==='acquired'||g==='easy'||g==='medium')m++;if(g==='hard')h++;});
    return {f,n:fq.length,seen,rate:at?Math.round((1-er/at)*100):null,mast:fq.length?Math.round(m/fq.length*100):0,hard:h};
  }).filter(x=>x.n>0).sort((a,b)=>a.mast-b.mast);
  const liveC=new Set(D.cs.filter(c=>!arch(c.folderId)&&!arch(c.subFolderId)).map(c=>c.id));
  const weak=allQ.filter(q=>liveC.has(q.courseId)).map(q=>{const d=D.dd[q.id];return d&&d.attempts>=2?{q,r:(d.errors||0)/d.attempts,a:d.attempts}:null;}).filter(x=>x&&x.r>0).sort((a,b)=>b.r-a.r||b.a-a.a).slice(0,8);
  window._ks2Weak=weak.map(x=>x.q);
  window._ks3Hard=allQ.filter(q=>liveC.has(q.courseId)&&D.gd(q.id)==='hard');
  const dks=Object.keys(D.dc).filter(k=>D.dc[k]>0);
  const bestDay=dks.reduce((b,k)=>!b||D.dc[k]>D.dc[b]?k:b,null);
  const allTime=dks.reduce((a,k)=>a+D.dc[k],0);
  const wd=[0,0,0,0,0,0,0],wn=[0,0,0,0,0,0,0];dks.forEach(k=>{const d=kd(k).getDay();wd[d]+=D.dc[k];wn[d]++;});
  const fav=wd.map((v,i)=>[i,wn[i]?v/wn[i]:0]).sort((a,b)=>b[1]-a[1])[0];
  const fmtK=k=>{const d=kd(k);return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();};
  const totalSess=D.sh.length,totalSecs=D.sh.reduce((a,s)=>a+(s.duration||s.secs||0),0);
  const SU=success(D,days);
  /* aujourd'hui + prévisions */
  const todayN=D.dcG[dk(new Date())]||0,gp=Math.min(100,Math.round(todayN/D.goal*100));
  let q14=0;const dcQ=kcDayMap(['q','a','v']);for(let i=0;i<14;i++)q14+=dcQ[dk(addD(new Date(),-i))]||0;const pace=q14/14;
  const when=n=>{if(!n)return 'c’est déjà fait 🎉';if(pace<.5)return 'révise un peu chaque jour pour le savoir';const d=Math.ceil(n/pace);const dt=addD(new Date(),d);return `≈ ${pl(d,'jour')} (vers le ${dt.getDate()} ${MON[dt.getMonth()]})`;};
  /* phrase de résumé */
  const avgDay=P.active?Math.round(P.qn/P.active):0;
  let lead;
  if(!P.qn)lead=VIEW&&VIEW!=='*'?`Rien en « ${esc(KDS.find(k=>k[0]===VIEW)[1])} » sur les ${esc(perL.toLowerCase())}.`:`Aucune question sur les ${esc(perL.toLowerCase())} : lance un QCM pour remplir ton tableau de bord.`;
  else{
    lead=`Sur les ${esc(perL.toLowerCase())}, tu as ${UNIT()==='question'?'répondu à':'travaillé'} <b>${pl(P.qn,UNIT())}</b>${VIEW&&VIEW!=='*'&&UNIT()==='question'?' ('+esc(kcKindsLabel(kinds())).replace('Ville','ville').replace('Annales','annales')+')':''} en <b>${pl(P.active,'jour')}</b> de révision`+(P.rate!=null?`, avec <b class="z-${zone(P.rate)}">${Math.round(P.rate)} % de bonnes réponses</b>`:'')+'.';
    if(SU.trend&&Math.abs(SU.trend.dt)>=3)lead+=SU.trend.dt>0?` Ta réussite <b class="z-good">monte</b> (+${SU.trend.dt} pts).`:` Ta réussite <b class="z-bad">baisse un peu</b> (${SU.trend.dt} pts) : revois les questions difficiles.`;
    else if(SU.trend)lead+=` Ta réussite est <b>stable</b>.`;
  }
  const mostSubj=subj.filter(x=>x.hard).sort((a,b)=>b.hard-a.hard)[0];
  const trendTxt=!SU.trend?'':SU.trend.dt>=3?`<span class="ks3-chip up"><span class="ms">trending_up</span>En progrès : ${Math.round(SU.trend.ra)} % → ${Math.round(SU.trend.rb)} %</span>`:SU.trend.dt<=-3?`<span class="ks3-chip down"><span class="ms">trending_down</span>En baisse : ${Math.round(SU.trend.ra)} % → ${Math.round(SU.trend.rb)} %</span>`:`<span class="ks3-chip"><span class="ms">trending_flat</span>Stable autour de ${Math.round(SU.trend.avg)} %</span>`;

  root.innerHTML=`
  <header class="ks3-head">
    <div class="ks3-hl"><button class="hub-back ks3-back" onclick="showScreen('profil-hub')" aria-label="Retour" data-t3="Retour"><span class="ms">arrow_back</span></button>
      <div><p class="ks3-kick">Mon espace</p><h1>Statistiques</h1></div></div>
    <button class="btn btn-g" onclick="kcAnnee()"><span class="ms">movie</span>Mon année en 60 s</button>
    <div class="ks3-seg" role="tablist" aria-label="Période">${RANGES.map(([v,l,t])=>`<button class="${v===range?'on':''}" data-ks2="range" data-v="${v}" role="tab" aria-selected="${v===range}" data-t3="${esc(t)}">${l}</button>`).join('')}</div>
  </header>
  <div class="k143-vw" role="tablist" aria-label="Ce que montrent les statistiques">${kTabs(P)}</div>
  <p class="ks3-lead"><span class="ms">insights</span><span>${lead}</span></p>

  <section class="ks3-kpis">
    <div class="ks3-kpi fire"><div class="ks3-kpi-h"><span class="ms f">local_fire_department</span>Série en cours</div><div class="ks3-kpi-v">${S.cur}<small> ${S.cur>1?'jours':'jour'}</small></div>
      <div class="ks3-kpi-f">${S.cur&&!S.today?'<span class="ks3-delta warn"><span class="ms">priority_high</span>révise aujourd’hui pour la garder</span>':S.cur&&S.cur>=S.best?'<span class="ks3-delta up"><span class="ms">emoji_events</span>ton record !</span>':`Record : ${pl(S.best,'jour')}`}</div></div>
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">quiz</span>${{carte:'Cartes',idée:'Idées'}[UNIT()]||'Questions'} · ${per}</div><div class="ks3-kpi-v">${nf(P.qn)}</div><div class="ks3-kpi-f">${delta(P.qn,Q.qn)}<span>${avgDay?'≈ '+nf(avgDay)+' par jour révisé':'vs période d’avant'}</span></div></div>
    <div class="ks3-kpi" data-t3="Bonnes réponses sur la période (${perL.toLowerCase()})"><div class="ks3-kpi-h"><span class="ms">check_circle</span>Bonnes réponses · ${per}</div><div class="ks3-kpi-v z-${zone(P.rate)}">${P.rate==null?'—':Math.round(P.rate)+'<small> %</small>'}</div><div class="ks3-kpi-f">${P.rate==null?'<span>aucun QCM sur la période</span>':delta(P.rate,Q.tot?Q.rate:null,'pt')+'<span>vs période d’avant</span>'}</div></div>
    <div class="ks3-kpi"><div class="ks3-kpi-h"><span class="ms">schedule</span>Temps de révision · ${per}</div><div class="ks3-kpi-v">${fmtDur(P.secs)}</div><div class="ks3-kpi-f"><span>${pl(P.sess,'session')}${P.active?' · ≈ '+fmtDur(P.secs/P.active)+' par jour révisé':''}</span></div></div>
  </section>

  <section class="ks3-row">
    <div class="ks3-card ks3-wide"><div class="ks3-card-h"><div><h2>Activité</h2><p>${{carte:'Cartes travaillées',idée:'Idées travaillées'}[UNIT()]||'Questions faites'} par ${days>90?'semaine':'jour'} · passe la souris sur une barre pour le détail</p></div><a class="ks3-link" onclick="kcGoalDialog&&kcGoalDialog()" data-t3="Changer mon objectif"><span class="ms">flag</span>Objectif : ${nf(D.goal)} / jour${kcKindsLabel()?' · '+esc(kcKindsLabel()):''}</a></div>
      ${activity(D,days)}
      <div class="ks3-foot">${D.same?'<span><i class="ks3-sw ok"></i>Objectif atteint</span><span><i class="ks3-sw"></i>En dessous</span>':''}<span class="ks3-foot-r">${P.goalDays} jour${P.goalDays>1?'s':''} sur ${days} à l’objectif${bestDay?` · meilleur jour : ${nf(D.dc[bestDay])} (${fmtD(bestDay)})`:''}</span></div></div>
    <div class="ks3-card ks3-mastc"><div class="ks3-card-h"><div><h2>Maîtrise</h2><p>Où en sont tes ${nf(allQ.length)} questions</p></div></div>
      <div class="ks3-big"><b>${mastPct}<small>%</small></b><span>maîtrisées<br><em>${seenPct} % déjà vues</em></span></div>
      <div class="ks3-stack">${parts.map(p=>p.n?`<i style="flex:${p.n};background:${p.c}" data-t3="${esc(p.l+' : '+nf(p.n)+' ('+Math.round(p.n/tot*100)+' %)')}"></i>`:'').join('')}</div>
      <ul class="ks3-legend">${parts.map(p=>`<li data-t3="${esc(p.d)}"><i style="background:${p.c}"></i><span><b>${p.l}</b><small>${p.d}</small></span><em>${nf(p.n)}</em></li>`).join('')}</ul>
      ${cnt.hard?`<button class="btn btn-p ks3-sm" data-ks2="allhard"><span class="ms">bolt</span>Réviser les difficiles (${Math.min(40,window._ks3Hard.length)})</button>`:''}</div>
  </section>

  <section class="ks3-row ks3-row-e">
    <div class="ks3-card ks3-wide"><div class="ks3-card-h"><div><h2>Réussite au fil du temps</h2><p>% de bonnes réponses ${SU.trend&&SU.trend.weekly?'chaque semaine':'chaque jour où tu as fait des QCM'} · plus la barre est haute, mieux c’est</p></div>${trendTxt}</div>${SU.html}</div>
    <div class="ks3-card ks3-mom"><div class="ks3-card-h"><div><h2>Quand révises-tu le mieux ?</h2><p>Selon l’heure de tes QCM, depuis le début</p></div></div>${moments(D)}</div>
  </section>

  <section class="ks3-row ks3-row3">
    <div class="ks3-card ks3-today"><div class="ks3-card-h"><div><h2>Aujourd’hui</h2><p>${todayN>=D.goal?'Objectif atteint, bravo !':'Encore '+nf(D.goal-todayN)+' pour ton objectif'}${kcKindsLabel()?' · '+esc(kcKindsLabel()):''}</p></div></div>
      <div class="ks3-tring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="t"/><circle cx="60" cy="60" r="50" class="f${todayN>=D.goal?' done':''}" stroke-dasharray="314.16" stroke-dashoffset="${(314.16*(1-gp/100)).toFixed(1)}"/></svg><div><b>${nf(todayN)}</b><small>sur ${nf(D.goal)}</small></div></div>
      <button class="btn btn-p ks3-sm" onclick="typeof startFlash==='function'?startFlash():showScreen('modes-hub')"><span class="ms">bolt</span>Réviser maintenant</button></div>
    <div class="ks3-card"><div class="ks3-card-h"><div><h2>Prévisions</h2><p>À ton rythme des 14 derniers jours : ${pl(Math.round(pace),'question')} / jour</p></div></div>
      <div class="ks3-fcl">
        <div><span class="ms">visibility</span><div><b>Tout avoir vu une fois</b><small>${pl(cnt.new,'question jamais vue','questions jamais vues')} · ${when(cnt.new)}</small></div></div>
        <div><span class="ms">workspace_premium</span><div><b>Tout maîtriser</b><small>${pl(cnt.hard+cnt.medium+cnt.new,'question')} à travailler · ${when((cnt.hard+cnt.medium+cnt.new)*2)}</small></div></div>
        ${mostSubj?`<div><span class="ms">target</span><div><b>Matière à travailler</b><small>${esc(mostSubj.f.name)} · ${pl(mostSubj.hard,'difficile')}</small></div></div>`:''}
      </div></div>
    <div class="ks3-card"><div class="ks3-card-h"><div><h2>Calendrier</h2><p>20 dernières semaines · couleur = par rapport à ton objectif</p></div></div>${heat(D)}</div>
  </section>

  <section class="ks3-card">
    <div class="ks3-card-h"><div><h2>Par matière</h2><p>Les moins maîtrisées en premier · clique pour ouvrir la matière</p></div><button class="btn btn-g ks3-sm" onclick="showScreen('heatmap')"><span class="ms">map</span>Carte de maîtrise</button></div>
    ${subj.length?`<div class="ks3-subj"><div class="ks3-subj-h"><span>Matière</span><span>Vues</span><span>Bonnes réponses</span><span>Maîtrise</span><span></span></div>
      ${subj.map(x=>`<div class="ks3-subj-r" data-ks2="open" data-v="${esc(x.f.id)}" role="button" tabindex="0">
        <span class="ks3-subj-n"><i style="background:${esc(x.f.color||'var(--kc-primary)')}"></i><span>${esc(x.f.name)}</span></span>
        <span class="ks3-num" data-t3="${esc(nf(x.seen)+' vues sur '+nf(x.n)+' questions')}">${nf(x.seen)}<small> / ${nf(x.n)}</small></span>
        <span class="ks3-num z-${zone(x.rate)}">${x.rate==null?'—':x.rate+' %'}</span>
        <span class="ks3-mbar2" data-t3="${esc(x.mast+' % des questions acquises ou faciles')}"><span><i style="width:${x.mast}%"></i></span><b>${x.mast} %</b></span>
        <span>${x.hard?`<button class="ks3-pill" data-ks2="hard" data-v="${esc(x.f.id)}" data-t3="Réviser les questions difficiles de cette matière"><span class="ms">bolt</span>${pl(x.hard,'difficile')}</button>`:'<span class="ks3-ok" data-t3="Aucune question difficile"><span class="ms f">verified</span></span>'}</span>
      </div>`).join('')}</div>`:'<div class="ks3-empty"><span class="ms">folder_open</span>Ajoute des matières et des QCM pour voir ta progression par matière.</div>'}
  </section>

  <section class="ks3-row">
    <div class="ks3-card ks3-wide"><div class="ks3-card-h"><div><h2>À retravailler</h2><p>Les questions où tu te trompes le plus souvent</p></div>${weak.length?`<button class="btn btn-p ks3-sm" data-ks2="weak"><span class="ms">play_arrow</span>Réviser ces ${weak.length}</button>`:''}</div>
      ${weak.length?`<ol class="ks3-weak">${weak.map(x=>{const c=D.cs.find(y=>y.id===x.q.courseId),f=c&&D.fs.find(y=>y.id===c.folderId),ok=Math.round((1-x.r)*100);return `<li><div><b>${esc(String(x.q.question||'').slice(0,120))}${String(x.q.question||'').length>120?'…':''}</b><small>${esc([f&&f.name,c&&c.name].filter(Boolean).join(' › '))}</small></div><span class="ks3-rate z-${zone(ok)}" data-t3="${esc('Réussie '+Math.round((1-x.r)*x.a)+' fois sur '+x.a)}">${Math.round((1-x.r)*x.a)}/${x.a}</span></li>`;}).join('')}</ol>`:'<div class="ks3-empty"><span class="ms">sentiment_satisfied</span>Rien à signaler : aucune question ratée plusieurs fois.</div>'}</div>
    <div class="ks3-card"><div class="ks3-card-h"><div><h2>Records</h2><p>Depuis le début</p></div></div>
      <div class="ks3-recs">
        <div><span class="ms">emoji_events</span><b>${bestDay?nf(D.dc[bestDay]):'—'}</b><small>meilleur jour${bestDay?' · '+fmtK(bestDay):''}</small></div>
        <div><span class="ms">local_fire_department</span><b>${pl(S.best,'jour')}</b><small>plus longue série</small></div>
        <div><span class="ms">calendar_today</span><b>${fav&&fav[1]?WDF[fav[0]]:'—'}</b><small>ton jour le plus productif</small></div>
        <div><span class="ms">functions</span><b>${nf(allTime)}</b><small>${{carte:'cartes',idée:'idées'}[UNIT()]||'questions'} en tout</small></div>
        <div><span class="ms">timer</span><b>${fmtDur(totalSecs)}</b><small>${pl(totalSess,'session')}</small></div>
        <div><span class="ms">hourglass_bottom</span><b>${(()=>{let q=0,t=0;D.sh.forEach(x=>{if(x.type!=='flashcards'&&(x.total||0)>0&&(x.duration||x.secs)){q+=x.total;t+=x.duration||x.secs;}});return q?Math.round(t/q)+' s':'—';})()}</b><small>en moyenne par question</small></div>
      </div></div>
  </section>`;
}

/* ── Bulle au survol (data-t3) ── */
let tipEl=null,tipOn=null;
function tip(){if(!tipEl){tipEl=document.createElement('div');tipEl.id='ks3-tip';document.body.appendChild(tipEl);}return tipEl;}
function place(el){
  const t=tip(),txt=el.getAttribute('data-t3');if(!txt){hideT();return;}
  if(tipOn!==el){t.textContent=txt;tipOn&&tipOn.classList.remove('t3on');tipOn=el;el.classList.add('t3on');}
  t.classList.add('on');
  const bar=el.querySelector(':scope>i'),r=(bar&&bar.offsetHeight>3?bar:el).getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
  let y=r.top-h-10;if(y<8)y=r.bottom+10;
  t.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)))+'px';t.style.top=Math.round(y)+'px';
}
function hideT(){if(tipEl)tipEl.classList.remove('on');if(tipOn){tipOn.classList.remove('t3on');tipOn=null;}}
document.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const el=e.target.closest&&e.target.closest('#ks2-root [data-t3]');
  if(el)place(el);else if(tipOn)hideT();
},{passive:true});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('#ks2-root [data-t3]');
  if(el&&!el.closest('button,[data-ks2]')&&(e.pointerType==='touch'||!matchMedia('(hover:hover)').matches)){place(el);return;}
});
document.addEventListener('scroll',hideT,true);
document.addEventListener('pointerleave',hideT);

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ks2]');if(!b||!b.closest('#ks2-root'))return;
  const a=b.dataset.ks2,v=b.dataset.v;hideT();
  if(a==='kind'){VIEW=v;render();return;}
  if(a==='back'){if(typeof navBack==='function')navBack();else showScreen('matieres-hub');return;}
  if(a==='global'){window._kcStFor=null;render();window.scrollTo(0,0);return;}
  if(a==='course'){if(typeof openCourse==='function')openCourse(v);return;}
  if(a==='range'){range=v;try{localStorage.setItem('kst_range',v);}catch(_){}render();return;}
  const go=(qs,title)=>{if(qs.length&&typeof launchS==='function'){try{rBack='profil';}catch(_){}launchS(qs,title,false,false,true,false,false);}};
  if(a==='hard'){e.stopPropagation();const D=data(),cids=new Set(D.cs.filter(c=>c.folderId===v).map(c=>c.id)),qs=D.qs.filter(q=>cids.has(q.courseId)&&!D.boy(q.id)&&D.gd(q.id)==='hard');go(typeof shuffle==='function'?shuffle(qs):qs,'Questions difficiles');return;}
  if(a==='chard'){e.stopPropagation();const D=data(),qs=D.qs.filter(q=>q.courseId===v&&!D.boy(q.id)&&D.gd(q.id)==='hard');go(typeof shuffle==='function'?shuffle(qs):qs,'Questions difficiles');return;}
  if(a==='allhard'){const qs=(window._ks3Hard||[]).slice();go((typeof shuffle==='function'?shuffle(qs):qs).slice(0,40),'Questions difficiles');return;}
  if(a==='open'){if(typeof openFolder==='function')openFolder(v);return;}
  if(a==='weak'){go((window._ks2Weak||[]).slice(),'À retravailler');}
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('#ks2-root .ks3-subj-r')){e.preventDefault();e.target.click();}});
const prev=window.renderProfil;
if(typeof prev==='function'){window.renderProfil=function(){let r;try{r=prev.apply(this,arguments);}catch(e){console.warn('[stats] ancien rendu',e);}try{render();}catch(e){console.warn('[stats]',e);}return r;};}
window.kcStatsRender=render;
})();
