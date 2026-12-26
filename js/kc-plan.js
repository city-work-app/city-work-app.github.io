/* =========================================================
   kc-plan.js — v211 (26 déc. 2026) : PLANNING D'EXAMEN (page « Mon planning », écran planning). Calcul : kc-plan-algo.js (KPLAN.sim).
   - Examens = « Mes échéances » (getExamsV2 : {id,name,date,folderIds}) + « Mes partiels » (partielGroups, id « _pg_<groupe> »), réunis par exams().
   - Thèmes d'un examen (themesOf) : ceux de la matière dans « Mes partiels » (partiels), sinon les cours du site des matières de l'examen.
     Un thème de « Mes partiels » est relié au cours du site du même nom ou du même numéro.
   - kp_rp = réglages {n1,rev,qcm (par jour), mV,mR,mQ (minutes), off:[jours 0-6], offD:[dates], later:{thème:date}} ;
     kp_rp_log = {thème:[{d,k,r}]} séances faites (k : v découvrir, r revoir, q QCM, f révision générale ; r : 1 facile, 2 moyen, 3 difficile) ;
     kp_plans[examen] = {on, pace, goal, start (jours avant l'examen, 0 = tout de suite), t0 (date de création)}. Tout est synchronisé (kc-sync.js, OBJ).
   - v212 : une seule liste d'examens (kcExamSync : agenda ↔ « Mes partiels » ↔ planning, groupe « ag_<examen> » créé tout seul) ;
     un examen sans matière est relié par son nom (guess), jamais à toutes les matières ; kp_rp_st = {thème:{n:0 pas lu | 1 lu | 2 revu | 3 su, d, s}} (readDlg) ;
     rythme et mots selon la filière (FIL, mix) ; une couleur par matière (colorsOf, kp_plans[examen].col), filtre par matière (V.f).
   - Un QCM fait sur le site coche tout seul le thème (hook recordAnswer : 10 questions du cours dans la journée).
   - Autres fichiers : kcPlanToday, kcPlanLabel (accueil, cloche), kcDailySRS / kcLaunchDailySRS (questions du jour), kcRevisionWeek (Ma ville),
     kcPlanOpen(examen?) = ouvre la page, kcPlanDay(date) = séances prévues (agenda), kcPlanMini(groupe?) = petit planning de « Mes partiels ».
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const JS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const pad=n=>String(n).padStart(2,'0');
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const day0=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x;};
const parseD=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1);};
const WD=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],MO=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];

/* ───────── v212 : agenda, « Mes partiels » et planning = la même liste d'examens ───────── */
const nm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const STOP=new Set('examen examens exam partiel partiels partial parcial final finale controle concours epreuve test de du des la le les l d del el en et y the of'.split(' ')),ROM={i:'1',ii:'2',iii:'3',iv:'4',v:'5',vi:'6'};
function toks(s){const W=nm(s).replace(/([a-z])(\d)/g,'$1 $2').split(' ').filter(w=>w&&!STOP.has(w));return W.map((w,i)=>i&&ROM[w]?ROM[w]:w);}
const isN=w=>/^\d+$/.test(w);
/* matière du site qui porte le même nom que l'examen : {id, sure} ; « AMQ II » = « AMQ 2 », « METOD » = « Metodología » */
function guess(name){
  const A=toks(name);if(!A.length)return null;
  const F=(G('folders',[])||[]).filter(f=>f.type!=='annales'&&!f.isAnnale&&!(typeof isFolderArchived==='function'&&isFolderArchived(f.id))),S=(G('subFolders',[])||[]).filter(x=>F.some(f=>f.id===x.folderId));
  const near=(a,b)=>a===b||(!isN(a)&&!isN(b)&&Math.min(a.length,b.length)>=4&&(a.startsWith(b)||b.startsWith(a)));
  const L=F.concat(S).map(f=>{const B=toks(f.name);if(!B.length)return null;const na=A.filter(isN),nb=B.filter(isN);if(na.length&&nb.length&&!na.some(x=>nb.includes(x)))return null;
    const a=A.filter(x=>B.some(y=>near(x,y))).length,b=B.filter(y=>A.some(x=>near(x,y))).length;if(!a||!A.some(x=>!isN(x)&&B.some(y=>near(x,y))))return null;
    const full=a===A.length&&b===B.length;return {id:f.id,name:f.name,s:full?3:a===A.length||b===B.length?(na.length===nb.length?1.5:1.2):0};}).filter(x=>x&&x.s).sort((x,y)=>y.s-x.s);
  if(!L.length||L[1]&&L[1].s===L[0].s)return null;return {id:L[0].id,name:L[0].name,sure:L[0].s===3};
}
let XB=false;
/* from : 'exam' (l'agenda vient de changer : il gagne), 'group' (« Mes partiels » vient de changer), rien (vérification) */
window.kcExamSync=function(from){
  if(XB||typeof getExamsV2!=='function')return;const P=G('partielGroups',null);if(!Array.isArray(P))return;XB=true;
  try{
    const L=getExamsV2(),has=g=>(G('partiels',[])||[]).some(p=>p.groupId===g.id);let ce=false,cg=false;
    const linked=new Set();
    L.forEach(e=>{if(!e||!e.name)return;
      let g=(e.gid&&P.find(x=>x.id===e.gid))||P.find(x=>e.id==='_pg_'+x.id)||P.find(x=>x.id==='ag_'+e.id)||P.find(x=>nm(x.name)===nm(e.name)&&(!x.examDate||x.examDate===e.date)&&!L.some(o=>o!==e&&(o.gid===x.id||o.id==='_pg_'+x.id)));
      if(!g){if(!e.date)return;const z=(e.folderIds||[])[0]||(guess(e.name)||{}).id||null;g={id:'ag_'+e.id,name:e.name,examDate:e.date,feel:'medium',folderId:(G('folders',[])||[]).some(f=>f.id===z)?z:null,auto:1};P.push(g);cg=true;}
      if(e.gid!==g.id){e.gid=g.id;ce=true;}linked.add(g.id);
      if(from==='group'){if(!g.examDate){e._out=1;ce=true;}else if(g.examDate!==e.date||g.name!==e.name){e.date=g.examDate;e.name=g.name;ce=true;}}
      else if(e.date&&(g.examDate!==e.date||(from==='exam'&&g.name!==e.name))){if(from==='exam'||!g.examDate){g.examDate=e.date;g.name=e.name;cg=true;}else{e.date=g.examDate;ce=true;}}
    });
    P.forEach(g=>{if(!g.examDate||linked.has(g.id))return;
      if(g.auto){if(has(g)){g.examDate=null;}else g._out=1;cg=true;return;}   /* son examen a été supprimé de l'agenda */
      L.push({id:'_pg_'+g.id,gid:g.id,name:g.name,date:g.examDate,folderIds:g.folderId?[g.folderId]:[]});ce=true;});
    if(cg){for(let i=P.length-1;i>=0;i--)if(P[i]._out)P.splice(i,1);try{saveAll({quiet:true});}catch(e){}}
    if(ce)saveExamsV2(L.filter(e=>!e._out),true);
    if(ce||cg)drop();
  }catch(e){console.warn('[examens]',e);}finally{XB=false;}
};
/* examen supprimé dans l'agenda : la matière créée toute seule part aussi, une matière avec ses thèmes reste, sans date */
window.kcExamGone=function(ex){const P=G('partielGroups',null);if(!ex||!P)return;const g=P.find(x=>x.id===ex.gid||ex.id==='_pg_'+x.id||x.id==='ag_'+ex.id);if(!g)return;
  if(g.auto&&!(G('partiels',[])||[]).some(p=>p.groupId===g.id))P.splice(P.indexOf(g),1);else g.examDate=null;try{saveAll({quiet:true});}catch(e){}drop();};
window.kcExamDrop=function(gid){saveExamsV2(getExamsV2().filter(e=>e.gid!==gid&&e.id!=='_pg_'+gid&&'ag_'+e.id!==gid),true);drop();};

/* les deux listes d'examens du site, sans doublon */
function exams(){
  let L=[];try{L=(typeof getExamsV2==='function'?getExamsV2():[]).map(e=>Object.assign({},e));}catch(e){}
  (G('partielGroups',[])||[]).forEach(g=>{const e=L.find(x=>x.id==='_pg_'+g.id)||L.find(x=>x.gid===g.id);if(e){e.gid=g.id;if(g.examDate){e.date=g.examDate;e.name=g.name;}return;}
    if(g.examDate){const y=L.find(x=>x.name===g.name&&x.date===g.examDate);if(y)y.gid=g.id;else L.push({id:'_pg_'+g.id,gid:g.id,name:g.name,date:g.examDate,folderIds:[]});}});
  return L;
}
function daysTo(ex){return Math.round((parseD(ex.date)-day0(new Date()))/864e5);}
function plans(){return J('kp_plans',{});}
function cfg(id){const p=plans()[id]||{};return Object.assign({on:p.on!==false,pace:p.pace||'norm',goal:p.goal||'exam',start:+p.start||0,t0:p.t0||''},p.col?{col:p.col,colU:p.colU}:{});}
function setCfg(id,o){const p=plans();p[id]=Object.assign(cfg(id),o);JS('kp_plans',p);}
window.kcRevisionWeek=function(){
  const up=exams().filter(e=>e.date&&daysTo(e)>=0&&daysTo(e)<=7).sort((a,b)=>a.date<b.date?-1:1);
  return up.length?{exam:up[0],days:daysTo(up[0])}:null;
};

const arch=id=>!!id&&typeof isFolderArchived==='function'&&isFolderArchived(id);
const boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
function qInfo(q){
  const d=(G('diffData',{})||{})[q.id]||{};
  const at=d.attempts||0,er=at?(d.errors||0)/at:0;
  const df=typeof getDiff==='function'?getDiff(q.id):'new';
  const last=d.lastDate?Date.parse(d.lastDate):0;
  const acq=at>=2&&er<.25&&d.lastCorrect!==false;
  /* priorité : difficile > moyenne > jamais vue > facile ; plus c'est vieux, plus ça remonte */
  const base=df==='hard'?100:df==='medium'?70:df==='new'?55:20;
  const age=last?Math.min(30,(Date.now()-last)/864e5):30;
  return {q,at,er,acq,df,s:base+er*30+age+(d.lastCorrect===false?15:0)};
}

/* ───────── Thèmes, réglages, séances faites ───────── */
const DEF={n1:4,rev:8,qcm:3,mV:45,mR:20,mQ:15,off:[],offD:[],later:{}};
/* v212 : à chaque filière sa façon de réviser. mix = ce qui suit la découverte (r = revoir, q = s'exercer) ; q = nom, icône, singulier, pluriel de l'exercice */
const FIL={
  kine:{n1:4,rev:8,qcm:3,mV:45,mR:20,mQ:15,mix:'rq',t:'Beaucoup de par cœur : revoir et QCM en alternance.'},
  med:{n1:4,rev:12,qcm:5,mV:50,mR:20,mQ:20,mix:'rq',t:'Gros volume : plus de rappels et plus de QCM chaque jour.'},
  inf:{n1:3,rev:7,qcm:3,mV:40,mR:15,mQ:15,mix:'rq',t:'Cours et stages : des journées plus légères.'},
  psy:{n1:3,rev:7,qcm:3,mV:50,mR:20,mQ:20,mix:'rrq',t:'Auteurs, expériences et méthode : deux rappels, puis un QCM.'},
  droit:{n1:2,rev:6,qcm:2,mV:75,mR:25,mQ:60,mix:'rrq',v:'Lire et ficher',q:['Cas pratique','gavel','cas pratique','cas pratiques'],t:'Lire et ficher, apprendre les arrêts, puis des cas pratiques.'},
  prepa:{n1:2,rev:5,qcm:4,mV:75,mR:20,mQ:50,mix:'qqr',q:['Exercices','calculate','série d’exercices','séries d’exercices'],t:'On s’exerce dès le lendemain, deux fois plus souvent qu’on relit.'},
  sciences:{n1:2,rev:5,qcm:4,mV:60,mR:20,mQ:45,mix:'qqr',q:['Exercices','calculate','série d’exercices','séries d’exercices'],t:'Exercices dès le lendemain, puis un rappel du cours.'},
  info:{n1:2,rev:4,qcm:4,mV:60,mR:15,mQ:50,mix:'qqr',q:['Exercices','code','série d’exercices','séries d’exercices'],t:'Du code dès le lendemain, le cours vient en appui.'},
  eco:{n1:3,rev:6,qcm:3,mV:50,mR:20,mQ:35,mix:'qr',q:['Exercices','calculate','série d’exercices','séries d’exercices'],t:'Exercices et rappels du cours en alternance.'},
  lettres:{n1:2,rev:6,qcm:1,mV:75,mR:25,mQ:45,mix:'rrq',v:'Lire et ficher',q:['Plan ou commentaire','edit_note','plan à faire','plans à faire'],t:'Lire et ficher, retenir les citations, puis s’entraîner aux plans.'},
  lycee:{n1:3,rev:6,qcm:3,mV:35,mR:15,mQ:25,mix:'rq',q:['Exercices','calculate','série d’exercices','séries d’exercices'],t:'Séances courtes : le cours, puis des exercices.'}
};
FIL.dent=FIL.pharma=FIL.kine;FIL.veto=FIL.med;FIL.sf=FIL.inf;
const prof=()=>{try{return (localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){return '';}};
const fil=()=>FIL[prof()]||FIL.kine;
const filD=()=>{const f=fil();return {n1:f.n1,rev:f.rev,qcm:f.qcm,mV:f.mV,mR:f.mR,mQ:f.mQ};};
const caps=()=>Object.assign({},DEF,filD(),J('kp_rp',{}));
const rpPut=o=>JS('kp_rp',Object.assign(J('kp_rp',{}),o));   /* sans figer les réglages de la filière */
const setCaps=o=>JS('kp_rp',Object.assign(caps(),o));
const LOG=()=>J('kp_rp_log',{});
const TODAY=()=>dk(new Date());
const idx=d=>Math.round((parseD(d)-day0(new Date()))/864e5);
const dateAt=k=>{const d=day0(new Date());d.setDate(d.getDate()+k);return d;};
const num=s=>{const m=/^(?:t|th|tema|theme|cours|chap|chapitre|capitulo|unidad|lecon)?\s*(\d{1,3})(?!\d)/.exec(nm(s));return m?+m[1]:0;};
const PAL=['#4F7BFF','#F2A51E','#22B07D','#E0558F','#8E62F2','#17A9C4','#E8603C','#8FA62B','#B0763F','#7687A3'];
const rgb=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h||'').trim());if(!m)return null;const n=parseInt(m[1],16);return [n>>16,n>>8&255,n&255];};
const far=(a,b)=>{const x=rgb(a),y=rgb(b);return !x||!y||Math.hypot((x[0]-y[0])*.8,x[1]-y[1],(x[2]-y[2])*.7)>95;};
/* une couleur bien à part pour chaque matière : celle choisie ici, sinon celle de la matière du site si elle est seule à l'avoir et assez claire, sinon la palette */
function colorsOf(L,P){
  const F=G('folders',[])||[],n={},o={},used=[];F.forEach(f=>{const c=String(f.color||'').toLowerCase();n[c]=(n[c]||0)+1;});let ch=false;
  const take=(id,c)=>{o[id]=c;used.push(c);};
  L.forEach(e=>{const c=(P[e.id]||{}).col;if(c&&(P[e.id].colU||used.every(u=>far(u,c))))take(e.id,c);});
  L.forEach(e=>{if(o[e.id]&&(P[e.id]||{}).colU)return;const id=srcOf(e)[0],f=F.find(x=>x.id===id),c=f&&String(f.color||'').toLowerCase(),r=rgb(c),old=o[e.id];
    if(r&&n[c]===1&&(r[0]*.3+r[1]*.59+r[2]*.11)>70&&used.every(u=>u===old||far(u,c))){if(old)used.splice(used.indexOf(old),1);take(e.id,c);return;}
    if(old)return;const k=PAL.find(p=>used.every(u=>far(u,p)))||PAL[used.length%PAL.length];take(e.id,k);P[e.id]=Object.assign({},P[e.id],{col:k});ch=true;});
  return {o,ch};
}
/* matières (ou sous-dossiers) d'un examen : choisies à la main, celles de « Mes partiels », sinon celle du même nom. Jamais « toutes ». */
function srcOf(ex){
  if(ex.folderIds&&ex.folderIds.length)return ex.folderIds;const g=groupOf(ex);if(g&&g.folderId)return [g.folderId];
  const z=guess(ex.name);return z?[z.id]:[];
}
function groupOf(ex){return ex.gid?(G('partielGroups',[])||[]).find(g=>g.id===ex.gid)||null:null;}
function themesOf(ex){
  const g=groupOf(ex),C=(G('courses',[])||[]).filter(c=>!arch(c.folderId)&&!arch(c.subFolderId)),F=G('folders',[])||[],an=new Set(F.filter(f=>f.type==='annales'||f.isAnnale).map(f=>f.id));
  if(g){const P=(G('partiels',[])||[]).filter(p=>p.groupId===g.id);
    if(P.length){const cs=g.folderId?C.filter(c=>c.folderId===g.folderId):[],by=new Map(cs.map(c=>[nm(c.name),c])),bn=new Map();cs.forEach(c=>{const n=num(c.name);if(n&&!bn.has(n))bn.set(n,c);});
      return P.map(p=>{const c=by.get(nm(p.name))||bn.get(num(p.name))||null;return {id:'p:'+p.id,name:p.name,c,p};});}}
  const S=new Set(srcOf(ex)),SF=G('subFolders',[])||[],T=C.filter(c=>(S.has(c.folderId)||S.has(c.subFolderId))&&!an.has(c.folderId)).map(c=>({id:'c:'+c.id,name:c.name,c})),n={};
  T.forEach(t=>{const k=nm(t.name);n[k]=(n[k]||0)+1;});
  T.forEach(t=>{if(n[nm(t.name)]>1){const s=SF.find(x=>x.id===t.c.subFolderId),f=S.size>1&&F.find(x=>x.id===t.c.folderId),w=[f&&f.name,s&&s.name].filter(Boolean).join(' › ');if(w)t.name=t.c.name+' · '+w;}});   /* deux « Tema 6 » : on dit lequel */
  if(T.filter(t=>num(t.name)).length>T.length*.7)T.forEach((t,i)=>{t.o=i;}),T.sort((a,b)=>(num(a.name)||999)-(num(b.name)||999)||a.o-b.o);   /* Tema 1, 2, 3… dans l'ordre */
  return T;
}
let QBY=null;const qBy=()=>{if(QBY)return QBY;const m={};(G('questions',[])||[]).forEach(q=>{if(!boy(q.id))(m[q.courseId]=m[q.courseId]||[]).push(q);});setTimeout(()=>{QBY=null;},3000);return QBY=m;};
/* où en est un thème : séances notées ici, sinon son état dans « Mes partiels », sinon les QCM déjà faits sur le site */
const stOf=t=>{const m=J('kp_rp_st',{})[t.id];return m&&(!t.p||!m.s||m.s===t.p.status)?m:null;};
function state(t,L,t0){
  const h=(L[t.id]||[]).slice().sort((a,b)=>a.d<b.d?-1:1),m=stOf(t);let pre=null;
  if(m)pre=m.n?{n:m.n,last:Math.min(-1,idx(m.d)-[0,1,3,5][m.n]),r:m.n>=3?1:2}:null;
  else if(t.p&&t.p.status==='done')pre={n:3,last:-5};else if(t.p&&t.p.status==='seen')pre={n:1,last:-2};
  else if(t.c){const Q=qBy()[t.c.id]||[],D=G('diffData',{})||{},S=Q.filter(q=>D[q.id]&&D[q.id].attempts);if(Q.length&&S.length>=Q.length*.5){let l=0,e=0,a=0;S.forEach(q=>{const x=D[q.id];l=Math.max(l,x.lastDate?Date.parse(x.lastDate)||0:0);a+=x.attempts;e+=x.errors||0;});
    if(l)pre={n:e/a<.25?3:2,last:Math.min(-1,Math.round((day0(new Date(l))-day0(new Date()))/864e5)),r:e/a>.45?3:e/a<.2?1:2};}}
  if(!h.length)return pre?Object.assign({at:pre.last,pre:1,r:2,h},pre):{n:0,last:0,h};
  const own=h[0].k==='v',n=h.length+(own?0:m&&m.n?m.n:1),z=h[h.length-1];
  return {n,last:idx(z.d),at:idx(h[0].d),r:z.r||2,pre:own&&idx(h[0].d)>=t0?0:1,h};
}

/* ───────── Le planning ───────── */
let CACHE=null;
const drop=()=>{CACHE=null;};
function build(force){
  const day=TODAY();if(!force&&CACHE&&CACHE.day===day&&CACHE.t>Date.now()-20000)return CACHE;
  const S=caps(),L=LOG(),all0=exams(),all=all0.filter(e=>e.date&&daysTo(e)>=0).sort((a,b)=>a.date<b.date?-1:1),P=plans();let ch=false;
  const CO=colorsOf(all0.slice().sort((a,b)=>(a.date||'')<(b.date||'')?-1:1),P),F=fil();if(CO.ch)ch=true;KD.v[0]=F.v||'Découvrir';KD.q=F.q||KQ;
  const X=all.map((ex,i)=>{let c=cfg(ex.id);if(!c.t0){c.t0=day;P[ex.id]=Object.assign({},P[ex.id],{t0:day});ch=true;}
    const g=groupOf(ex),T=themesOf(ex),D=daysTo(ex),t0=Math.min(0,idx(c.t0));
    const st=c.start?Math.max(0,D-c.start):0;
    return {ex,c,g,T,D,t0,st,col:CO.o[ex.id],S:new Map(T.map(t=>[t.id,state(t,L,t0)]))};});
  if(ch)JS('kp_plans',P);
  const off=k=>{const d=dateAt(k);return S.off.includes(d.getDay())||S.offD.includes(dk(d));};
  const done={v:0,r:0,q:0};Object.values(L).forEach(h=>h.forEach(x=>{if(x.d===day)done[x.k==='f'?'r':x.k]=(done[x.k==='f'?'r':x.k]||0)+1;}));
  const feel={bad:3,medium:2,good:1};
  const E=X.filter(x=>x.c.on&&x.T.length&&x.D>0).map(x=>({id:x.ex.id,D:x.D,start:x.st,t0:x.st?0:x.t0,pace:x.c.pace,goal:x.c.goal,mix:F.mix,T:x.T.map(t=>{const z=x.S.get(t.id),nb=S.later[t.id]?idx(S.later[t.id]):0;return {id:t.id,n:z.n,last:z.last,at:z.at,pre:z.pre,r:z.n?z.r:2,nb:nb>0?nb:0};})}));
  const O={n1:S.n1,rev:S.rev,qcm:S.qcm,off},R=E.length?window.KPLAN.sim(E,Object.assign({done},O)):{days:[],ex:{}};
  const by=new Map();X.forEach(x=>x.T.forEach(t=>{if(!by.has(t.id))by.set(t.id,{t,x});}));
  X.forEach(x=>{const r=R.ex[x.ex.id];x.r=r||null;x.need=0;if(r&&r.miss){const n=window.KPLAN.need(E,O);x.need=n;}
    const Z=[...x.S.values()];x.seen=Z.filter(z=>z.n).length;x.solid=Z.filter(z=>z.n>=3&&z.r!==3).length;x.pct=x.T.length?Math.round(Z.reduce((a,z)=>a+Math.min(1,z.n/4)*(z.r===3?.75:1),0)/x.T.length*100):0;});
  const days=R.days.map(d=>({k:d.k,date:dk(dateAt(d.k)),off:d.off,L:d.L.map(i=>Object.assign({},i,by.get(i.t)))}));
  return CACHE={t:Date.now(),day,S,X,E,days,by,L,off};
}
const minOf=(L,S)=>L.reduce((a,i)=>a+(i.k==='v'?S.mV:i.k==='q'?S.mQ:S.mR),0);
const hm=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'');
const KD={v:['Découvrir','menu_book','thème nouveau','thèmes nouveaux'],r:['Revoir','replay','thème à revoir','thèmes à revoir'],q:['QCM','quiz','QCM','QCM'],f:['Révision générale','military_tech','thème à réviser','thèmes à réviser']};
const KQ=KD.q;
const doneOn=(B,date)=>{const o=[];B.by.forEach(({t,x})=>{(B.L[t.id]||[]).forEach(h=>{if(h.d===date)o.push({t,x,k:h.k,r:h.r,done:1,h});});});return o;};
window.kcPlanDay=function(date){try{const B=build(),d=B.days.find(z=>z.date===date);return {done:doneOn(B,date),todo:d?d.L:[],min:d?minOf(d.L,B.S):0};}catch(e){return {done:[],todo:[],min:0};}};

/* ───────── Cocher ───────── */
function tick(tid,k,r){
  const L=LOG(),h=L[tid]||(L[tid]=[]),d=TODAY(),z=h.find(x=>x.d===d);if(z){z.r=r||z.r;if(k)z.k=k;}else{const p=tid[0]==='p'&&(G('partiels',[])||[]).find(x=>'p:'+x.id===tid);h.push(Object.assign({d,k,r:r||2},p?{s:p.status}:{}));}
  JS('kp_rp_log',L);const S=caps();if(S.later[tid]){delete S.later[tid];rpPut({later:S.later});}part(tid,h);drop();
}
window.kcPlanWeak=ids=>{ids.forEach(t=>tick(t,'r',3));};   /* v212 : thèmes ratés dans une copie rendue → reviennent plus tôt */
function untick(tid){const L=LOG();if(!L[tid])return;const old=L[tid].find(x=>x.d===TODAY());L[tid]=L[tid].filter(x=>x.d!==TODAY());if(!L[tid].length)delete L[tid];JS('kp_rp_log',L);part(tid,L[tid]||[],old&&old.s);drop();}
/* l'état du thème dans « Mes partiels » suit */
function part(tid,h,was){if(tid[0]!=='p')return;const p=(G('partiels',[])||[]).find(x=>'p:'+x.id===tid);if(!p)return;const s=was&&!h.length?was:!h.length?'todo':h.length>=3&&(h[h.length-1].r||2)<3?'done':'seen';if(p.status!==s){p.status=s;try{saveAll();}catch(e){}}}

/* ───────── Questions du jour, accueil, cloche ───────── */
const _daily=window.kcDailySRS,_launch=window.kcLaunchDailySRS;
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function pickQs(C,n){const m=qBy(),I=[];C.forEach(c=>(m[c.id]||[]).forEach(q=>I.push(qInfo(q))));I.sort((a,b)=>b.s-a.s);return I.slice(0,n).map(i=>i.q);}
const act=()=>{const B=build();return B.E.length?B:null;};
window.kcPlanToday=function(){
  const B=act();if(!B)return null;const D=doneOn(B,B.day),T=B.days[0]?B.days[0].L:[],x=B.X.find(z=>z.c.on&&z.T.length)||B.X[0];
  return {exam:x.ex,days:x.D,done:D.length,left:T.length,per:D.length+T.length,fin:T.some(i=>i.k==='f'),focus:T.map(i=>i.t.name),min:minOf(T,B.S)};
};
window.kcPlanLabel=function(){
  const B=act();if(!B)return null;const t=window.kcPlanToday(),T=B.days[0]?B.days[0].L:[],n=k=>T.filter(i=>i.k===k).length;
  const j=t.days===0?'aujourd’hui':t.days===1?'demain':'J-'+t.days,say=['v','r','q','f'].map(k=>n(k)?`${n(k)} ${KD[k][n(k)>1?3:2]}`:'').filter(Boolean).join(', ');
  if(!T.length&&!t.done)return {title:`Planning · ${t.exam.name} (${j})`,sub:B.days[0]&&B.days[0].off?'Jour de repos':'Rien de prévu aujourd’hui',n:0,done:true};
  return {title:`Planning · ${t.exam.name} (${j})`,sub:t.left?`${say} · ≈ ${hm(t.min)}`:`Journée terminée : ${t.done} sur ${t.per}`,n:t.left,done:!t.left};
};
window.kcDailySRS=function(n){
  const B=act();if(B){const T=(B.days[0]?B.days[0].L:[]).filter(i=>i.k!=='v'&&i.t.c),Q=T.filter(i=>i.k==='q'),C=(Q.length?Q:T).map(i=>i.t.c);if(C.length){const q=pickQs(C,n||20);if(q.length)return q;}}
  return typeof _daily==='function'?_daily(n):[];
};
window.kcPlanLaunch=function(){window.kcPlanOpen();};
window.kcLaunchDailySRS=function(){
  const B=act();if(B){const qs=window.kcDailySRS(30);if(qs.length&&typeof launchS==='function'){launchS(shuf(qs.slice()),'Planning · QCM du jour',false,false,false,false,false);return;}}
  return typeof _launch==='function'?_launch():undefined;
};
function runQcm(t){
  const qs=pickQs([t.c],30);if(!qs.length){notify('Ce cours n’a pas encore de QCM','err');return;}
  try{rBack='planning';}catch(e){}launchS(shuf(qs),'Planning · '+t.name,false,false,false,false,false);
}
/* 10 réponses (ou toutes) à un cours prévu en QCM aujourd'hui → coché tout seul, noté d'après les bonnes réponses */
const CNT={};
(function hook(){
  const orig=window.recordAnswer;if(typeof orig!=='function'){setTimeout(hook,400);return;}if(orig._kcPlan)return;
  const w=function(qid,ok){const r=orig.apply(this,arguments);
    try{const q=(G('questions',[])||[]).find(x=>x.id===qid);if(q){const k=TODAY()+q.courseId,c=CNT[k]||(CNT[k]={s:new Set(),ok:0});if(!c.s.has(qid)){c.s.add(qid);if(ok)c.ok++;}
      const tot=(qBy()[q.courseId]||[]).length;if(!c.f&&c.s.size>=Math.min(10,tot||10)){const B=act();if(B){const i=(B.days[0]?B.days[0].L:[]).find(z=>z.t.c&&z.t.c.id===q.courseId&&z.k!=='v');if(i){c.f=1;tick(i.t.id,i.k,c.ok/c.s.size>=.8?1:c.ok/c.s.size<.5?3:2);notify(`Planning : « ${i.t.name} » coché`);}}}}}catch(e){}
    return r;};
  w._kcPlan=true;window.recordAnswer=w;
})();

/* ───────── La page ───────── */
const V={mode:'',at:0,sel:'',x:'',f:''};
const fx=L=>V.f?L.filter(i=>i.x.ex.id===V.f):L;
const ic=(n,c)=>`<span class="ms${c?' '+c:''}" aria-hidden="true">${n}</span>`;
const pl=(n,a,b)=>n+' '+(n>1?(b||a+'s'):a);
const small=()=>innerWidth<=760;
const dLong=d=>d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const jx=n=>n===0?'aujourd’hui':n===1?'demain':'dans '+n+' jours';
function row(i,B,today){
  const t=i.t,done=i.done,n=done?0:i.n,sub=i.k==='v'?'Première fois':i.k==='f'?'Révision générale':i.k==='q'?(t.c&&(qBy()[t.c.id]||[]).length?pl((qBy()[t.c.id]||[]).length,'question')+' de QCM':KD.q===KQ?'Teste-toi sans regarder le cours':'Sans regarder le cours'):`${n+1}e fois que tu le vois`;
  return `<li class="kp5-i${done?' ok':''}" style="--c:${esc(i.x.col)}"><button type="button" class="kp5-ck" ${today?`data-p5="${done?'un':'ck'}" data-t="${esc(t.id)}" data-k="${i.k}"`:'disabled'} role="checkbox" aria-checked="${!!done}" aria-label="${esc(t.name)}">${done?ic('check'):''}</button>
    <span class="kp5-n"><b translate="no">${esc(t.name)}</b><small><em class="k212-m" translate="no">${esc(i.x.ex.name)}</em>${done?KD[i.k][0]:sub}${!done&&today&&i.k!=='v'?` <button type="button" class="k212-nl" data-p5="unread" data-t="${esc(t.id)}">Pas encore lu ?</button>`:''}</small></span>
    ${done&&today?`<span class="kp5-r" role="group" aria-label="C’était comment ?">${[[1,'Facile'],[2,'Moyen'],[3,'Difficile']].map(([v,l])=>`<button type="button" data-p5="rate" data-t="${esc(t.id)}" data-v="${v}" aria-pressed="${(i.r||2)===v}">${l}</button>`).join('')}</span>`
      :!done&&today?`${i.k==='q'&&!(t.c&&(qBy()[t.c.id]||[]).length)?`<button type="button" class="btn btn-g btn-sm" data-p5="exo" data-t="${esc(t.id)}">S’exercer</button>`:t.c?`<button type="button" class="btn btn-g btn-sm" data-p5="${i.k==='q'?'qcm':'open'}" data-t="${esc(t.id)}">${i.k==='q'?'Faire le QCM':'Ouvrir'}</button>`:''}<button type="button" class="k178-m" data-p5="late" data-t="${esc(t.id)}" title="Reporter à demain" aria-label="Reporter à demain">${ic('event_repeat')}</button>`:''}</li>`;
}
function todayHTML(B){
  const T=fx(B.days[0]?B.days[0].L:[]),D=fx(doneOn(B,B.day)),n=T.length+D.length,xi=i=>B.X.indexOf(i.x),all=D.concat(T).sort((a,b)=>xi(a)-xi(b)),off=B.days[0]&&B.days[0].off;
  const nx=B.days.find(d=>d.k>0&&d.L.length);
  const head=`<div class="kp5-th"><div><h2>${dLong(new Date()).replace(/^./,c=>c.toUpperCase())}</h2><p>${T.length?`${pl(T.length,'séance')} · ≈ ${hm(minOf(T,B.S))}`:n?'Tout est fait pour aujourd’hui, bravo !':off?'Jour de repos. Profite !':'Rien de prévu aujourd’hui.'}${!T.length&&nx?` Prochaine séance ${jx(nx.k)}.`:''}</p></div>${n?`<span class="kp5-pc" style="--p:${Math.round(D.length/n*100)}"><b>${D.length}/${n}</b></span>`:''}</div>`;
  return `<section class="kp5-today">${head}${['v','r','q','f'].map(k=>{const L=all.filter(i=>i.k===k);return L.length?`<div class="kp5-g"><h3>${ic(KD[k][1])}${KD[k][0]}<small>${L.filter(i=>i.done).length}/${L.length}</small></h3><ul>${L.map(i=>row(i,B,1)).join('')}</ul></div>`:'';}).join('')}</section>`;
}
/* de quelle matière viennent les thèmes (cliquable : la changer) */
function srcName(x){if(!x.T.length||x.T[0].p)return '';const S=srcOf(x.ex),A=(G('folders',[])||[]).concat(G('subFolders',[])||[]),n=S.map(i=>(A.find(f=>f.id===i)||{}).name).filter(Boolean).join(', ');
  return n?`<br>Matière : <button type="button" class="k212-nl" data-p5="themes" data-x="${esc(x.ex.id)}" title="Changer de matière" translate="no">${esc(n)}</button>`:'';}
function examHTML(B){
  return `<div class="k176-sec">Mes examens <small>${B.X.length}</small></div><div class="kp5-ex">${B.X.map(x=>{const N=x.T.length,r=x.r;
    const st=!N?['warn','help','À quelle matière du site correspond cet examen ?']:!x.c.on?['','pause','En pause']:x.D===0?['','school','C’est aujourd’hui. Bonne chance !']:r&&r.miss?['bad','warning',`${pl(r.miss,'thème')} ne ${r.miss>1?'rentrent':'rentre'} pas avant l’examen`]:r&&r.min<2&&x.D>4?['warn','bolt','Serré : certains thèmes ne seront vus qu’une fois']:['good','check_circle',`Dans les temps · chaque thème vu ${r?Math.max(1,Math.round(r.avg)):0} fois`];
    return `<article class="kp5-x" style="--c:${esc(x.col)}"><header><b translate="no">${esc(x.ex.name)}</b><button type="button" class="k178-m" data-p5="menu" data-x="${esc(x.ex.id)}" aria-label="Options" title="Options">${ic('more_horiz')}</button></header>
      <p>${dLong(parseD(x.ex.date))} · <strong>${jx(x.D)}</strong>${srcName(x)}</p>
      ${N?`<div class="kp5-b" role="img" aria-label="${x.solid} solides, ${x.seen-x.solid} en cours, ${N-x.seen} pas vus">${[['m',x.solid],['l',x.seen-x.solid],['n',N-x.seen]].map(([c,n])=>n?`<i class="${c}" style="flex:${n}"></i>`:'').join('')}</div><small>${x.seen} thème${x.seen>1?'s':''} vu${x.seen>1?'s':''} sur ${N}, ${x.solid} solide${x.solid>1?'s':''}</small><div class="k212-xa"><button type="button" class="btn btn-g btn-sm" data-p5="read" data-x="${esc(x.ex.id)}">${ic('checklist')}Ce que j’ai déjà lu</button></div>`:''}
      <div class="kp5-s ${st[0]}">${ic(st[1])}<span>${st[2]}</span></div>
      ${!N?`<button type="button" class="btn btn-g btn-sm" data-p5="themes" data-x="${esc(x.ex.id)}">Choisir la matière ou les thèmes</button>`:x.need&&x.need>B.S.n1?`<button type="button" class="btn btn-p btn-sm" data-p5="cap" data-v="${x.need}">Passer à ${x.need} nouveaux thèmes par jour</button>`:r&&r.miss?'<small>Trop court pour tout voir : garde les thèmes les plus importants.</small>':''}</article>`;}).join('')}</div>`;
}
/* une case de jour */
function cellL(B,date){const d=B.days.find(z=>z.date===date);return {done:fx(doneOn(B,date)),todo:d?fx(d.L):[],off:d?d.off:B.off(idx(date)),ex:B.X.filter(x=>x.ex.date===date)};}
function chip(i){return `<span class="kp5-c k-${i.k}${i.done?' ok':''}" style="--c:${esc(i.x.col)}" title="${esc(KD[i.k][0]+' · '+i.t.name+' · '+i.x.ex.name)}">${ic(i.done?'check':KD[i.k][1])}<b translate="no">${esc(i.t.name)}</b></span>`;}
/* les séances d'un jour, rangées par matière */
function byX(B,L){return B.X.map(x=>{const l=L.filter(i=>i.x===x);return l.length?`<div class="k212-gx" style="--c:${esc(x.col)}"><em translate="no">${esc(x.ex.name)}</em>${l.map(chip).join('')}</div>`:'';}).join('');}
/* « Toutes » + une pastille par matière : clic = ne voir qu'elle */
function matHTML(B){const X=B.X.filter(x=>x.T.length);return X.length>1?`<div class="k212-ms" role="group" aria-label="Matières"><button type="button" data-p5="flt" data-v="" aria-pressed="${!V.f}">Toutes</button>${X.map(x=>`<button type="button" data-p5="flt" data-v="${esc(x.ex.id)}" style="--c:${esc(x.col)}" aria-pressed="${V.f===x.ex.id}"><i></i><span translate="no">${esc(x.ex.name)}</span></button>`).join('')}</div>`:'';}
function calHTML(B){
  const mode=V.mode||(small()?'list':'week'),t=B.day;let h='',ttl='';
  const mon=d=>{const x=day0(d);x.setDate(x.getDate()-(x.getDay()+6)%7);return x;};
  if(mode==='month'){const now=new Date(),f=new Date(now.getFullYear(),now.getMonth()+V.at,1),s=mon(f);ttl=f.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
    h='<div class="kp5-m"><div class="kp5-wd">'+['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(x=>`<span>${x}</span>`).join('')+'</div><div class="kp5-mg">';
    for(let i=0;i<42;i++){const d=new Date(s);d.setDate(s.getDate()+i);if(i===35&&d.getMonth()!==f.getMonth())break;const k=dk(d),c=cellL(B,k),L=c.done.concat(c.todo),n=z=>L.filter(x=>x.k===z).length;
      h+=`<button type="button" class="kp5-d${d.getMonth()!==f.getMonth()?' out':''}${k===t?' now':''}${c.off&&!L.length?' off':''}${V.sel===k?' sel':''}" data-p5="day" data-d="${k}" aria-label="${esc(dLong(d))}, ${pl(L.length,'séance')}"><b>${d.getDate()}</b>${c.ex.map(x=>`<em style="--c:${esc(x.col)}" translate="no">${esc(x.ex.name)}</em>`).join('')}<span class="k212-dm">${B.X.map(x=>{const q=L.filter(i=>i.x===x).length;return q?`<i style="--c:${esc(x.col)}" title="${esc(x.ex.name)} : ${pl(q,'séance')}">${q}</i>`:'';}).join('')}</span></button>`;}
    h+='</div></div>';if(V.sel)h+=dayHTML(B,V.sel);}
  else{const s=day0(new Date());s.setDate(s.getDate()+7*V.at);const e=new Date(s);e.setDate(s.getDate()+6);ttl=!V.at?'7 prochains jours':`${s.getDate()} ${s.getMonth()!==e.getMonth()?MO[s.getMonth()]+' ':''}au ${e.getDate()} ${MO[e.getMonth()]}`;
    h=`<div class="kp5-w${mode==='list'?' li':''}">`;for(let i=0;i<7;i++){const d=new Date(s);d.setDate(s.getDate()+i);const k=dk(d),c=cellL(B,k),L=c.done.concat(c.todo),past=k<t;
      h+=`<div class="kp5-dd${k===t?' now':''}${past?' past':''}"><header><span>${WD[d.getDay()]}</span><b>${d.getDate()}</b>${c.todo.length?`<small>${hm(minOf(c.todo,B.S))}</small>`:''}</header>${c.ex.map(x=>`<span class="kp5-e" style="--c:${esc(x.col)}">${ic('school')}<b translate="no">${esc(x.ex.name)}</b></span>`).join('')}${byX(B,L)||(c.ex.length?'':`<span class="kp5-no">${c.off?'Repos':past?'':'Libre'}</span>`)}</div>`;}
    h+='</div>';}
  return `<section class="kp5-cal"><div class="kp5-ch"><h2>Calendrier</h2><div class="kp-seg" role="group" aria-label="Affichage">${[[small()?'list':'week','Semaine'],['month','Mois']].map(([k,l])=>`<button type="button" class="kp-seg-b${mode===k||mode!=='month'&&k!=='month'?' active':''}" data-p5="mode" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="kp5-nv"><button type="button" class="k178-ib" data-p5="nav" data-v="-1" aria-label="Avant">${ic('chevron_left')}</button><button type="button" class="kp5-now" data-p5="nav" data-v="0">${esc(ttl)}</button><button type="button" class="k178-ib" data-p5="nav" data-v="1" aria-label="Après">${ic('chevron_right')}</button></div></div>${h}
    <div class="kp5-lg">${['v','r','q','f'].map(k=>`<span class="k-${k}">${ic(KD[k][1])}${KD[k][0]}</span>`).join('')}</div></section>`;
}
function dayHTML(B,k){const c=cellL(B,k),L=c.done.concat(c.todo),i=idx(k);
  return `<div class="kp5-one"><header><b>${dLong(parseD(k)).replace(/^./,x=>x.toUpperCase())}</b>${i>0?`<button type="button" class="btn btn-g btn-sm" data-p5="rest" data-d="${k}">${ic(B.S.offD.includes(k)?'work_history':'event_busy')}${B.S.offD.includes(k)?'Je travaille ce jour-là':'Je ne peux pas ce jour-là'}</button>`:''}</header>${L.length?`<ul>${L.map(z=>row(z,B,0)).join('')}</ul>`:`<p>${c.off?'Jour de repos.':'Rien de prévu.'}</p>`}</div>`;}
function whyHTML(B){
  const x=B.X.find(z=>z.r&&z.T.length);if(!x)return '';const d=B.days,seq=[];const t=x.T.find(z=>x.S.get(z.id).n===0)||x.T[0];d.forEach(z=>z.L.forEach(i=>{if(i.t.id===t.id&&i.x===x)seq.push([z.date,i.k]);}));
  return `<details class="kp5-why"><summary>${ic('science')}Pourquoi ce rythme ?${ic('expand_more','kp5-cv')}</summary><div>
    <p>On oublie vite après une première lecture. Revoir juste avant d’oublier, avec des écarts de plus en plus grands, retient beaucoup plus longtemps que tout relire la veille.</p>
    ${seq.length>1?`<p>Exemple avec <b translate="no">${esc(t.name)}</b> :</p><ol class="kp5-seq">${seq.map(([k,z],i)=>`<li class="k-${z}">${ic(KD[z][1])}<b>${KD[z][0]}</b><small>${WD[parseD(k).getDay()]} ${parseD(k).getDate()} ${MO[parseD(k).getMonth()]}${i?` (+${Math.round((parseD(k)-parseD(seq[i-1][0]))/864e5)} j)`:''}</small></li>`).join('')}</ol>`:''}
    <ul><li>L’écart entre deux séances dépend du temps qui reste avant l’examen (Cepeda et ses collègues, 2008).</li><li>Se tester fait plus retenir que relire : une séance sur deux est un QCM.</li><li>Au moins trois rappels par thème quand le temps le permet (Rawson et Dunlosky).</li><li>Un thème noté « Difficile » revient deux fois plus vite, un thème « Facile » plus tard.</li><li>Les derniers jours : plus rien de nouveau, une révision générale, les thèmes fragiles d’abord.</li><li>Un jour raté ? Le reste se répartit tout seul le lendemain.</li></ul>
    <p class="kp5-src"><a href="https://pubmed.ncbi.nlm.nih.gov/19076480/" target="_blank" rel="noopener">Étude sur les écarts entre les révisions</a> · <a href="https://journals.sagepub.com/doi/full/10.1177/09637214221100484" target="_blank" rel="noopener">Étude sur les rappels successifs</a></p></div></details>`;
}
function draw(){
  const R=$('kp5-root');if(!R)return;window.kcExamSync();let B;try{B=build(1);if(V.f&&!B.X.some(x=>x.ex.id===V.f))V.f='';}catch(e){console.error('[planning]',e);R.innerHTML='<p>Planning indisponible : recharge la page.</p>';return;}
  const S=B.S,y=scrollY;
  R.innerHTML=`<header class="hub-header kc-pagehead k176-h k178-head"><button class="hub-back" onclick="typeof navBack==='function'?navBack():switchTab('home')" aria-label="Retour">${ic('arrow_back')}</button><div class="k176-ht"><p class="hub-kicker">Organiser</p><h1 class="hub-title">Mon planning</h1></div>
    <div class="k178-acts">${B.X.length?`<button type="button" class="btn btn-g" data-p5="set">${ic('tune')}Mon rythme</button>`:''}<button type="button" class="btn btn-p" data-p5="add">${ic('add')}Ajouter un examen</button></div></header>
  ${!B.X.length?`<div class="kp5-0"><span class="k178-sq">${ic('event_upcoming')}</span><h2>Ton planning jusqu’à l’examen</h2><p>Donne la date de ton examen et tes thèmes. Le site calcule, jour par jour, quoi découvrir, quoi revoir et quand faire un QCM, selon ce que tu peux faire dans une journée.</p><button type="button" class="btn btn-p" data-p5="add">${ic('add')}Ajouter mon premier examen</button></div>`
   :`<button type="button" class="kp5-rh" data-p5="set"><span>${ic('menu_book')}<b>${S.n1}</b> nouveau${S.n1>1?'x':''}</span><span>${ic('replay')}<b>${S.rev}</b> à revoir</span><span>${ic(KD.q[1])}<b>${S.qcm}</b> ${KD.q===KQ?'QCM':KD.q[S.qcm>1?3:2]}</span><small>au maximum par jour${S.off.length?` · repos : ${S.off.map(d=>WD[d]).join(' ')}`:''}</small><em>Changer</em></button>
    ${matHTML(B)}<div class="kp5-top">${todayHTML(B)}<div>${examHTML(B)}</div></div>${calHTML(B)}${whyHTML(B)}`}`;
  scrollTo(0,y);
}
window.kcPlanRender=draw;
window.kcPlanOpen=function(id){V.x=id||'';showScreen('planning');if(!exams().some(e=>e.date&&daysTo(e)>=0)&&(G('folders',[])||[]).length+(G('partielGroups',[])||[]).length>=0&&!window._kobOn)setTimeout(()=>{if(document.body.dataset.screen==='planning'&&!$('kc-dlg'))addDlg();},250);return true;};

/* ───────── Fenêtres ───────── */
const step=(k,l,v,min,max,u)=>`<div class="kp5-st"><span>${l}</span><div><button type="button" data-s="${k}" data-v="-1" aria-label="Moins">${ic('remove')}</button><b data-o="${k}" data-min="${min}" data-max="${max}" data-u="${u||''}">${v}${u?' '+u:''}</b><button type="button" data-s="${k}" data-v="1" aria-label="Plus">${ic('add')}</button></div></div>`;
function steps(bg,o,stp){bg.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const k=b.dataset.s,x=bg.querySelector(`[data-o="${k}"]`);o[k]=Math.max(+x.dataset.min,Math.min(+x.dataset.max,o[k]+(+b.dataset.v)*(stp&&stp[k]||1)));x.textContent=o[k]+(x.dataset.u?' '+x.dataset.u:'');bg.dispatchEvent(new Event('kp5'));});}
const segs=(n,v,L)=>`<div class="kp5-sg" role="radiogroup">${L.map(([k,t,d])=>`<label><input type="radio" name="${n}" value="${k}"${String(v)===String(k)?' checked':''}><span><b>${t}</b>${d?`<small>${d}</small>`:''}</span></label>`).join('')}</div>`;
function setDlg(){
  const S=caps(),o={n1:S.n1,rev:S.rev,qcm:S.qcm,mV:S.mV,mR:S.mR,mQ:S.mQ};
  const F=fil(),P=(window.KC_PROFS||{})[prof()],fd=filD(),same=Object.keys(fd).every(k=>o[k]===fd[k]),Q=F.q?F.q[0]:'QCM';
  window.kcDlg({title:'Mon rythme',icon:'tune',body:`<div class="kp5-f"><div class="k212-fl">${ic(P?P.ic:'school')}<span><b>${P?esc(P.n):'Ma filière'}</b><small>${esc(F.t)}</small></span>${same?`<em>${ic('check')}Réglages conseillés</em>`:'<button type="button" class="btn btn-g btn-sm" data-fil>Réglages conseillés</button>'}${P?'':'<button type="button" class="btn btn-g btn-sm" data-pick>Choisir ma filière</button>'}</div><h4>Ce que je peux faire au maximum dans une journée</h4>${step('n1','Thèmes que je vois pour la première fois',o.n1,1,20)}${step('rev','Thèmes que je revois (plus facile)',o.rev,1,40)}${step('qcm',Q,o.qcm,1,30)}
    <h4>Temps qu’il me faut</h4>${step('mV','Un nouveau thème',o.mV,5,240,'min')}${step('mR','Un thème à revoir',o.mR,5,120,'min')}${step('mQ',F.q?'Une séance : '+Q.toLowerCase():'Un QCM',o.mQ,5,120,'min')}<p class="kp5-tot"></p>
    <h4>Jours de repos</h4><div class="kp5-wk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" value="${d}"${S.off.includes(d)?' checked':''}><span>${['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'][d]}</span></label>`).join('')}</div></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Recalculer</button>',
    onOpen(bg){steps(bg,o,{mV:5,mR:5,mQ:5});bg.addEventListener('click',e=>{if(e.target.closest('[data-fil]')){Object.assign(o,fd);Object.keys(fd).forEach(k=>{const x=bg.querySelector(`[data-o="${k}"]`);if(x)x.textContent=fd[k]+(x.dataset.u?' '+x.dataset.u:'');});bg.dispatchEvent(new Event('kp5'));e.target.closest('[data-fil]').outerHTML=`<em>${ic('check')}Réglages conseillés</em>`;}else if(e.target.closest('[data-pick]')){bg.querySelector('[data-x]').click();if(typeof kcPickProf==='function')setTimeout(kcPickProf,250);}});const t=()=>{bg.querySelector('.kp5-tot').textContent=`Journée la plus chargée : ≈ ${hm(o.n1*o.mV+o.rev*o.mR+o.qcm*o.mQ)}`;};bg.addEventListener('kp5',t);t();},
    onOk(bg){const off=[...bg.querySelectorAll('.kp5-wk input:checked')].map(x=>+x.value);if(off.length>6){notify('Garde au moins un jour de travail','err');return false;}setCaps(Object.assign(o,{off}));drop();draw();home();}});
}
const PACE=[['calm','Tranquille','Les thèmes nouveaux sont étalés jusqu’au bout'],['norm','Équilibré','Conseillé : tout est vu aux deux tiers du temps'],['fast','Rapide','Je vois tout dès le début, puis je révise']],
  GOAL=[['exam','Réussir cet examen','Les révisions sont calées sur la date'],['long','Retenir longtemps','Des écarts plus grands, pour s’en souvenir des mois après']],
  START=[[0,'Dès aujourd’hui','Conseillé : plus c’est long, mieux on retient'],[30,'30 jours avant',''],[14,'14 jours avant',''],[7,'7 jours avant','Très court']];
const extra=(c,D)=>`<div class="kp5-l">Je commence</div>${segs('kp5s',c.start,START.filter(s=>!s[0]||D==null||D>s[0]||c.start===s[0]))}<div class="kp5-l">Répartition</div>${segs('kp5p',c.pace,PACE)}<div class="kp5-l">But</div>${segs('kp5g',c.goal,GOAL)}`;
const val=(bg,n)=>{const x=bg.querySelector(`input[name="${n}"]:checked`);return x?x.value:'';};
const readX=bg=>({start:+val(bg,'kp5s')||0,pace:val(bg,'kp5p')||'norm',goal:val(bg,'kp5g')||'exam',on:true});
/* thèmes : une matière du site, une liste collée, ou juste un nombre */
function srcHTML(on){
  on=on||[];const SF=G('subFolders',[])||[];
  const F=(G('folders',[])||[]).filter(f=>f.type!=='annales'&&!f.isAnnale&&!arch(f.id)),C=G('courses',[])||[],n=id=>C.filter(c=>c.folderId===id||c.subFolderId===id).length,L=F.filter(f=>n(f.id)).flatMap(f=>[f].concat(SF.filter(s=>s.folderId===f.id&&n(s.id)).map(s=>({id:s.id,name:s.name,color:f.color,sub:1}))));
  return `<div class="kp5-l">Mes thèmes</div><div class="kp-seg kp5-src3">${(L.length?[['f','Une matière du site']]:[]).concat([['n','Un nombre'],['l','Une liste']]).map(([k,t],i)=>`<button type="button" class="kp-seg-b${i?'':' active'}" data-src="${k}">${t}</button>`).join('')}</div>
    <div data-pan="f"${L.length?'':' hidden'}><div class="kpl-fs">${L.map(f=>`<label class="kpl-f${f.sub?' k212-sf':''}"><input type="checkbox" value="${esc(f.id)}"${on.includes(f.id)?' checked':''}><i style="background:${esc(f.color||'var(--kc-primary)')}"></i><span translate="no">${esc(f.name)}</span><small>${n(f.id)}</small></label>`).join('')}</div></div>
    <div data-pan="n"${L.length?' hidden':''}><label class="kp5-nb">Combien de thèmes ?<input class="fi" type="number" min="1" max="200" value="20" id="kp5-nb"></label></div>
    <div data-pan="l" hidden><textarea class="fi" id="kp5-li" rows="5" placeholder="Un thème par ligne" aria-label="Un thème par ligne"></textarea></div>`;
}
function wireSrc(bg){bg.addEventListener('click',e=>{const b=e.target.closest('[data-src]');if(!b)return;bg.querySelectorAll('[data-src]').forEach(x=>x.classList.toggle('active',x===b));bg.querySelectorAll('[data-pan]').forEach(p=>{p.hidden=p.dataset.pan!==b.dataset.src;});});}
/* → {f:[matières]} ou {names:[…]} ou null */
function readSrc(bg){const k=bg.querySelector('[data-src].active').dataset.src;
  if(k==='f'){const f=[...bg.querySelectorAll('.kpl-f input:checked')].map(x=>x.value);if(!f.length){notify('Coche au moins une matière','err');return null;}return {f};}
  if(k==='n'){const n=Math.round(+bg.querySelector('#kp5-nb').value);if(!(n>0&&n<=200)){notify('Donne le nombre de thèmes (1 à 200)','err');return null;}return {names:Array.from({length:n},(_,i)=>'Thème '+(i+1))};}
  const L=bg.querySelector('#kp5-li').value.split('\n').map(x=>x.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).slice(0,200);if(!L.length){notify('Écris un thème par ligne','err');return null;}return {names:L};}
const nid=()=>typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function addThemes(gid,names){const P=G('partiels',null);names.forEach(n=>P.push({id:nid(),name:n,status:'todo',confidence:1,groupId:gid}));}
function addDlg(){
  const S=caps(),o={n1:S.n1,rev:S.rev,qcm:S.qcm},first=!exams().some(e=>daysTo(e)>=0),c={start:0,pace:'norm',goal:'exam'},m=new Date();m.setDate(m.getDate()+1);
  window.kcDlg({title:'Ajouter un examen',icon:'event_upcoming',body:`<div class="kp5-f"><div class="kp5-2"><label>Nom<input class="fi" id="kp5-nm" maxlength="60" placeholder="Partiel d’anatomie" autocomplete="off"></label><label>Date<input class="fi" id="kp5-dt" type="date" min="${dk(m)}"></label></div>
    ${srcHTML()}${first?`<div class="kp5-l">Par jour, je peux faire au maximum</div>${step('n1','Thèmes que je vois pour la première fois',o.n1,1,20)}${step('rev','Thèmes que je revois (plus facile)',o.rev,1,40)}${step('qcm',fil().q?fil().q[0]:'QCM',o.qcm,1,30)}`:''}
    <details class="kp5-more"><summary>Plus de réglages${ic('expand_more')}</summary>${extra(c,null)}</details></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Créer mon planning</button>',
    onOpen(bg){bg.classList.add('kp5-dlg');wireSrc(bg);steps(bg,o);setTimeout(()=>{const i=bg.querySelector('#kp5-nm');if(i)i.focus();},60);},
    onOk(bg){
      const n=bg.querySelector('#kp5-nm').value.trim(),d=bg.querySelector('#kp5-dt').value;if(!n){notify('Donne un nom à l’examen','err');return false;}if(!d||idx(d)<1){notify('Choisis une date à venir','err');return false;}
      const s=readSrc(bg);if(!s)return false;let id;
      if(s.names){const g=nid(),L=getExamsV2();id='_pg_'+g;   /* la liste est lue avant d'ajouter le groupe : sinon la toute première lecture l'ajoute aussi */
        G('partielGroups',null).push({id:g,name:n,examDate:d,feel:'medium',folderId:null});addThemes(g,s.names);try{saveAll();}catch(e){}saveExamsV2(L.concat([{id,gid:g,name:n,date:d,folderIds:[]}]));}
      else{id='ex'+Date.now().toString(36);saveExamsV2(getExamsV2().concat([{id,name:n,date:d,folderIds:s.f}]));}
      if(first&&['n1','rev','qcm'].some(k=>o[k]!==S[k]))setCaps(o);setCfg(id,Object.assign(readX(bg),{t0:TODAY()}));V.at=0;after();notify('Planning créé');setTimeout(()=>readDlg(id),260);}});
}
function themesDlg(id){
  const ex=exams().find(e=>e.id===id);if(!ex)return;
  window.kcDlg({title:'Thèmes de « '+ex.name+' »',icon:'playlist_add',sub:'Une matière du site, un nombre de thèmes ou ta liste',body:`<div class="kp5-f">${srcHTML(srcOf(ex))}</div>`,foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',onOpen(bg){bg.classList.add('kp5-dlg');wireSrc(bg);},
    onOk(bg){const s=readSrc(bg);if(!s)return false;let g=groupOf(ex);
      if(s.names){if(!g){g={id:nid(),name:ex.name,examDate:ex.date,feel:'medium',folderId:(ex.folderIds||[])[0]||null};G('partielGroups',null).push(g);saveExamsV2(getExamsV2().map(e=>e.id===id?Object.assign(e,{gid:g.id}):e));}addThemes(g.id,s.names);try{saveAll();}catch(e){}}
      else{const L=getExamsV2();if(!L.some(e=>e.id===id))L.push({id,gid:ex.gid,name:ex.name,date:ex.date});saveExamsV2(L.map(e=>e.id===id?Object.assign(e,{folderIds:s.f}):e));const g2=groupOf(ex);if(g2){g2.folderId=(G('folders',[])||[]).some(f=>f.id===s.f[0])?s.f[0]:null;try{saveAll();}catch(e){}}}
      after();setTimeout(()=>readDlg(id),260);}});
}
const after=()=>{drop();draw();home();if(document.body.dataset.screen==='partiels'){const d=$('pg-detail-view');if(d&&d.style.display!=='none'&&typeof renderPGDetail==='function')renderPGDetail();else if(typeof renderPartiels==='function')renderPartiels();}};
/* ───────── v212 : « Ce que j'ai déjà lu » : combien de thèmes, et lesquels ───────── */
const LV=[['Pas lu','radio_button_unchecked'],['Lu','menu_book'],['Revu','replay'],['Su','check_circle']];
const lvOf=z=>Math.min(3,z.n||0);
function setSt(t,n){
  const M=J('kp_rp_st',{}),L=LOG();if(L[t.id]){delete L[t.id];JS('kp_rp_log',L);}
  M[t.id]={n,d:TODAY()};
  if(t.p){const p=(G('partiels',[])||[]).find(x=>x.id===t.p.id);if(p){p.status=M[t.id].s=n>=3?'done':n?'seen':'todo';}}
  JS('kp_rp_st',M);
  const S=caps();if(S.later[t.id]){delete S.later[t.id];rpPut({later:S.later});}
}
function readDlg(id){
  const B=build(1),x=B.X.find(z=>z.ex.id===id||z.g&&z.g.id===id);if(!x||!x.T.length)return;
  const st=x.T.map(t=>lvOf(x.S.get(t.id))),was=st.slice(),N=st.length,cnt=()=>st.filter(Boolean).length;
  window.kcDlg({title:'Ce que j’ai déjà lu',sub:x.ex.name+' · le planning se recalcule avec tes réponses',icon:'checklist',
    body:`<div class="kp5-f k212-r"><div class="k212-rt"><label for="k212-n">J’ai déjà lu</label><div class="k212-rs"><button type="button" data-r="-1" aria-label="Un de moins">${ic('remove')}</button><input id="k212-n" class="fi" type="text" inputmode="numeric" autocomplete="off" data-no-step><button type="button" data-r="1" aria-label="Un de plus">${ic('add')}</button></div><span>thème${N>1?'s':''} sur ${N}</span>
      <div class="k212-ra"><button type="button" class="btn btn-g btn-sm" data-all="0">Rien lu</button><button type="button" class="btn btn-g btn-sm" data-all="1">Tout lu</button></div></div>
      <input type="range" class="kc-range" min="0" max="${N}" step="1" aria-label="Nombre de thèmes lus" data-no-step>
      <p class="k212-rh">Le nombre coche les premiers thèmes. Si tu les as lus dans un autre ordre, change-les un par un.</p><ol class="k212-rl"></ol></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',
    onOpen(bg){bg.classList.add('kp5-dlg');const L=bg.querySelector('.k212-rl'),I=bg.querySelector('#k212-n'),R=bg.querySelector('input[type=range]');
      L.innerHTML=x.T.map((t,i)=>`<li data-i="${i}"><b translate="no">${esc(t.name)}</b><span role="radiogroup" aria-label="${esc(t.name)}">${LV.map(([l,c],v)=>`<button type="button" role="radio" data-v="${v}">${l}</button>`).join('')}</span></li>`).join('');
      const paint=()=>{[...L.children].forEach((li,i)=>{li.dataset.l=st[i];li.querySelectorAll('button').forEach((b,v)=>b.setAttribute('aria-checked',v===st[i]));});if(document.activeElement!==I)I.value=cnt();R.value=cnt();};
      const setN=n=>{n=Math.max(0,Math.min(N,n));let c=cnt();for(let i=0;i<N&&c<n;i++)if(!st[i]){st[i]=was[i]||1;c++;}for(let i=N-1;i>=0&&c>n;i--)if(st[i]){st[i]=0;c--;}paint();};
      bg.addEventListener('click',e=>{const b=e.target.closest('[data-r],[data-all],.k212-rl button');if(!b)return;if(b.dataset.r)setN(cnt()+(+b.dataset.r));else if(b.dataset.all)setN(b.dataset.all==='1'?N:0);else{st[+b.closest('li').dataset.i]=+b.dataset.v;paint();}I.value=cnt();});
      R.addEventListener('input',()=>{setN(+R.value);I.value=cnt();});I.addEventListener('input',()=>{const n=parseInt(I.value,10);if(!isNaN(n))setN(n);});I.addEventListener('blur',()=>{I.value=cnt();});paint();I.value=cnt();},
    onOk(){let c=0;x.T.forEach((t,i)=>{if(st[i]!==was[i]){setSt(t,st[i]);c++;}});if(c){if(x.T.some(t=>t.p))try{saveAll();}catch(e){}after();notify('Planning recalculé');}}});
}
window.kcPlanRead=function(g){readDlg(g);};
window.kcPlanPick=function(g){const e=exams().find(x=>x.gid===g);if(e)themesDlg(e.id);else notify('Donne d’abord une date à cet examen','err');};
/* pour « Mes partiels » : thèmes venus d'une matière du site */
const Xof=g=>{try{return build().X.find(x=>x.g&&x.g.id===g)||null;}catch(e){return null;}};
window.kcPlanExam=function(g){let x=Xof(g);if(!x){const e=exams().find(z=>z.gid===g);if(!e)return null;const T=themesOf(e),L=LOG(),Z=T.map(t=>state(t,L,0));x={T,seen:Z.filter(z=>z.n).length,solid:Z.filter(z=>z.n>=3&&z.r!==3).length,pct:T.length?Math.round(Z.reduce((a,z)=>a+Math.min(1,z.n/4),0)/T.length*100):0};}
  return x.T.length?{N:x.T.length,seen:x.seen,solid:x.solid,pct:x.pct}:null;};
window.kcPlanColor=function(g){const x=Xof(g);return x?x.col:'';};
window.kcPlanList=function(g){const x=Xof(g);if(!x||!x.T.length)return '';
  return `<ol class="k212-rl ro">${x.T.map(t=>{const v=lvOf(x.S.get(t.id));return `<li data-l="${v}"><b translate="no">${esc(t.name)}</b><em>${ic(LV[v][1])}${LV[v][0]}</em></li>`;}).join('')}</ol>`;};
document.addEventListener('kc-prof',()=>{drop();if(document.body.dataset.screen==='planning')draw();});
setTimeout(()=>window.kcExamSync(),1500);
function editDlg(id){
  const ex=exams().find(e=>e.id===id),c=cfg(id);if(!ex)return;
  window.kcDlg({title:'Modifier l’examen',icon:'edit_calendar',body:`<div class="kp5-f"><div class="kp5-2"><label>Nom<input class="fi" id="kp5-nm" maxlength="60" value="${esc(ex.name)}"></label><label>Date<input class="fi" id="kp5-dt" type="date" value="${esc(ex.date)}"></label></div>${extra(c,daysTo(ex))}</div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',onOpen(bg){bg.classList.add('kp5-dlg');},
    onOk(bg){const n=bg.querySelector('#kp5-nm').value.trim(),d=bg.querySelector('#kp5-dt').value;if(!n||!d){notify('Il faut un nom et une date','err');return false;}
      saveExamsV2(getExamsV2().map(e=>e.id===id?Object.assign(e,{name:n,date:d}):e));const g=groupOf(ex);if(g){g.name=n;g.examDate=d;try{saveAll();}catch(e){}}
      setCfg(id,Object.assign(readX(bg),{on:c.on}));drop();draw();home();}});
}
/* fichier .ics pour Google Agenda, Apple, Outlook */
function ics(){
  const B=build(1),z=s=>String(s).replace(/([,;\\])/g,'\\$1').replace(/\n/g,'\\n'),o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//City Work//Planning//FR'],f=k=>k.replace(/-/g,''),nx=k=>{const d=parseD(k);d.setDate(d.getDate()+1);return f(dk(d));};
  const ev=(id,k,t,d)=>o.push('BEGIN:VEVENT','UID:'+id+'@city-work','DTSTAMP:'+f(B.day)+'T000000Z','DTSTART;VALUE=DATE:'+f(k),'DTEND;VALUE=DATE:'+nx(k),'SUMMARY:'+z(t),'DESCRIPTION:'+z(d||''),'END:VEVENT');
  B.days.forEach(d=>{if(d.L.length)ev('p'+d.date,d.date,`Révisions : ${pl(d.L.length,'séance')} (${hm(minOf(d.L,B.S))})`,d.L.map(i=>`${KD[i.k][0]} : ${i.t.name} (${i.x.ex.name})`).join('\n'));});
  B.X.forEach(x=>ev('e'+x.ex.id,x.ex.date,'Examen : '+x.ex.name));o.push('END:VCALENDAR');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o.join('\r\n')],{type:'text/calendar'}));a.download='planning-city-work.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function menu(b,id){
  const c=cfg(id);if(typeof window.kcAhMenu!=='function')return;
  window.kcAhMenu(b,[['edit','Modifier',()=>editDlg(id)],['checklist','Ce que j’ai déjà lu',()=>readDlg(id)],['playlist_add','Changer la matière ou les thèmes',()=>themesDlg(id)],['palette','Changer la couleur',()=>{if(typeof window.kcDirColor==='function')window.kcDirColor((build().X.find(z=>z.ex.id===id)||{}).col||'',b,v=>{setCfg(id,v?{col:v,colU:1}:{col:'',colU:0});after();},'Couleur de la matière');}],[c.on?'pause':'play_arrow',c.on?'Mettre en pause':'Reprendre',()=>{setCfg(id,{on:!c.on});drop();draw();home();}],['event','Envoyer vers mon agenda (.ics)',ics],
    ['delete','Supprimer du planning',async()=>{const ex=exams().find(e=>e.id===id);if(!ex||!(await kcConfirm(`Supprimer l’examen « ${ex.name} » ?\nIl disparaît du planning, de l’agenda et de « Mes partiels ». Tes cours et tes QCM restent.`,{danger:true,ok:'Supprimer'})))return;
      window.kcExamGone(ex);saveExamsV2(getExamsV2().filter(e=>e.id!==id),true);after();},'bad']]);
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#kp5-root [data-p5],.kp5-mini [data-p5]');if(!b)return;const a=b.dataset.p5,t=b.dataset.t,v=b.dataset.v;
  if(a==='add')addDlg();else if(a==='set')setDlg();else if(a==='menu')menu(b,b.dataset.x);else if(a==='read')readDlg(b.dataset.x);else if(a==='flt'){V.f=v;draw();}else if(a==='unread'){const z=build().by.get(t);if(z){setSt(z.t,0);if(z.t.p)try{saveAll();}catch(e){}drop();draw();home();notify('Noté : il revient dans « '+KD.v[0]+' »');}}
  else if(a==='exo'){const z=build().by.get(t);if(z&&typeof window.kcExo==='function')window.kcExo('',{topic:z.t.name+' ('+z.x.ex.name+')',cid:z.t.c?z.t.c.id:''});}else if(a==='themes')themesDlg(b.dataset.x);
  else if(a==='ck'){tick(t,b.dataset.k);draw();home();}else if(a==='un'){untick(t);draw();home();}else if(a==='rate'){tick(t,'',+v);draw();}
  else if(a==='late'){const S=caps();S.later[t]=dk(dateAt(1));rpPut({later:S.later});drop();draw();notify('Reporté à demain');}
  else if(a==='qcm'||a==='open'){const x=build().by.get(t);if(x&&x.t.c){if(a==='qcm')runQcm(x.t);else openCourse(x.t.c.id);}}
  else if(a==='cap'){const S=caps();rpPut({n1:+v,rev:Math.max(S.rev,+v*2)});drop();draw();notify('Rythme changé');}
  else if(a==='mode'){V.mode=v;V.at=0;V.sel='';draw();}else if(a==='nav'){V.at=+v?V.at+(+v):0;V.sel='';draw();}
  else if(a==='day'){V.sel=V.sel===b.dataset.d?'':b.dataset.d;draw();}
  else if(a==='rest'){const S=caps(),d=b.dataset.d;S.offD=S.offD.includes(d)?S.offD.filter(x=>x!==d):S.offD.filter(x=>x>=TODAY()).concat([d]);rpPut({offD:S.offD});drop();draw();}
  else if(a==='go')window.kcPlanOpen();
});
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(document.body.dataset.screen==='planning'&&!$('kc-dlg'))draw();},200);});
function home(){drop();try{if(typeof renderHome==='function'&&document.body.dataset.screen==='home')renderHome();}catch(e){}}

/* ───────── « Mes partiels » : la semaine à venir (gid = une seule matière) ───────── */
window.kcPlanMini=function(gid){
  let B;try{B=build();}catch(e){return '';}const X=B.X.filter(x=>x.r&&(!gid||x.g&&x.g.id===gid));if(!X.length)return '';
  const D=B.days.slice(0,gid?21:10).map(d=>({d,L:d.L.filter(i=>X.includes(i.x))})).filter(z=>z.L.length);
  return `<section class="kp5-mini"><header><b>Les prochains jours</b><button type="button" class="ul-link" data-p5="go">Ouvrir mon planning</button></header>${D.length?D.map(({d,L})=>`<div><span><b>${d.k===0?'Auj.':WD[parseD(d.date).getDay()]}</b>${parseD(d.date).getDate()} ${MO[parseD(d.date).getMonth()]}</span><p>${byX(B,L)}</p></div>`).join(''):'<p class="kp5-no">Rien de prévu.</p>'}</section>`;
};
})();
