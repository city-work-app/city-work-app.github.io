/* =========================================================
   kc-plan-annales.js — v216 (27 déc. 2026) : LES ANNALES DANS « MON PLANNING ». Chargé après kc-seances.js et avant kc-plan.js.
   Une séance d'annale = une séance à soi (kp_rp_x, kc-seances.js) de type « ann » :
     {ty:'ann', ex, rep:'auto', pw (combien par semaine, le nombre total suit la date de l'examen), an:[id d'annale] ([] = le site choisit), anD:{date:id} (faites)}
   Id d'annale : « f:<dossier> » (annale importée) ou « ca:<projet> » (annale reliée à un cours, Cours ↔ Annales).
   KANN.list() ; KANN.forExam(examen) = celles de cet examen (cours relié, même nom, même dossier) ; KANN.pool(x) ; KANN.at(x,date) = l'annale de ce jour-là ;
   KANN.go(x,date) = ouvre l'examen blanc sur cette annale ; quand elle est finie, la séance du jour se coche toute seule.
   ========================================================= */
(function(){
'use strict';
const W=window,D=document;
function G(n,d){try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}}
const boy=id=>typeof W.isBoycotted==='function'&&W.isBoycotted(id);
const isAn=f=>!!f&&(f.isAnnale||f.type==='annales');
let C=null;
function list(){
  if(C&&Date.now()-C.t<4000)return C.L;
  const F=(G('folders',[])||[]).filter(isAn),cs=G('courses',[])||[],by={},gr=G('annaleGroups',[])||[];
  const own={};cs.forEach(c=>{own[c.id]=c.folderId;});const ids=new Set(F.map(f=>f.id));
  (G('questions',[])||[]).forEach(q=>{const f=own[q.courseId];if(!ids.has(f)||boy(q.id)||!Array.isArray(q.answers)||!(q.correct>=0))return;(by[f]=by[f]||[]).push(q);});
  const L=F.filter(f=>by[f.id]).map(f=>{const g=gr.find(x=>x.id===f.annaleGroup),l=W.kcAnnCourse?W.kcAnnCourse(f):null;
    return {id:f.caId?'ca:'+f.caId:'f:'+f.id,fid:f.id,name:f.name,grp:g?g.name:'',cours:l?l.name:'',n:by[f.id].length,done:W.kcPasses?W.kcPasses(by[f.id]):0,fin:!!(W.kcAnnFin&&W.kcAnnFin.is(f.id))};});
  try{(W.kcAnnLinked?W.kcAnnLinked():[]).forEach(x=>{if(!L.some(y=>y.id==='ca:'+x.id))L.push({id:'ca:'+x.id,ca:x.id,name:x.name,grp:'',cours:x.cours||'',n:x.nq,done:0,fin:false});});}catch(e){}
  C={t:Date.now(),L};return L;
}
/* l'annale parle-t-elle de cet examen ? son nom, son dossier ou son cours relié portent le nom de l'examen ou d'une de ses matières */
function forExam(ex){
  if(!ex)return [];const M=W.kcPlanMatch;if(!M)return [];
  const N=[ex.name].concat((W.kcPlanSrc?W.kcPlanSrc(ex):[]));
  return list().filter(a=>[a.name,a.grp].concat(a.cours?a.cours.split(', '):[]).some(t=>t&&N.some(n=>M(n,t))));
}
const exOf=x=>x&&x.ex&&W.kcPlanExams?W.kcPlanExams().find(e=>e.id===x.ex||e.gid===x.ex)||null:null;
/* dans l'ordre où les faire : jamais faites, puis les moins refaites ; « Déjà fait » en dernier */
function pool(x){
  const L=x.an&&x.an.length?list().filter(a=>x.an.includes(a.id)):forExam(exOf(x));
  return L.slice().sort((a,b)=>a.fin-b.fin||a.done-b.done||a.name.localeCompare(b.name,'fr',{numeric:true}));
}
function at(x,d){
  const all=list();if(x.anD&&x.anD[d])return all.find(a=>a.id===x.anD[d])||null;
  const L=pool(x);if(!L.length)return null;
  const P=W.KSEA.dates(x).filter(o=>!o.done),i=P.findIndex(o=>o.date===d);return L[(i<0?0:i)%L.length];
}
function go(x,d){
  const a=at(x,d);
  if(!a){W.showScreen('annales-hub');if(W.showNotif)W.showNotif('Importe une annale, puis choisis-la dans la séance','ok');return;}
  RUN={x:x.id,d,a:a.id};
  if(a.fid){W.kcExamFor(a.fid);return;}
  Promise.resolve(W.kcAnnConvert(a.ca)).then(f=>{C=null;if(f)W.kcExamFor(f.id);});
}
let RUN=null;
/* une annale terminée : la séance d'annale du jour est cochée (celle qu'on a lancée d'ici, sinon la première prévue aujourd'hui avec cette annale) */
function fini(S){
  if(!S||!S.qs||S.qs.length<5||!W.KSEA)return;
  const rep=(S.answers||[]).filter(a=>a&&!a.skipped).length;if(rep<Math.min(5,S.qs.length)||rep<S.qs.length*.5)return;
  const cs=G('courses',[])||[],n={};S.qs.forEach(q=>{const c=cs.find(y=>y.id===q.courseId);if(c)n[c.folderId]=(n[c.folderId]||0)+1;});
  const fid=Object.keys(n).sort((a,b)=>n[b]-n[a])[0],f=(G('folders',[])||[]).find(y=>y.id===fid);if(!isAn(f)||n[fid]<S.qs.length*.5)return;
  C=null;const id=f.caId?'ca:'+f.caId:'f:'+f.id,K=W.KSEA,t=G('kcPlanTodayKey()','')||new Date().toLocaleDateString('sv');
  const Z=K.on(t).filter(o=>!o.done&&o.x.ty==='ann'),o=Z.find(z=>RUN&&RUN.x===z.x.id&&RUN.d===z.date)||Z.find(z=>(at(z.x,z.date)||{}).id===id)||Z.find(z=>pool(z.x).some(a=>a.id===id));if(!o)return;
  RUN=null;K.tick(o.x.id,o.date,1,id);if(W.kcPlanChanged)W.kcPlanChanged();if(W.showNotif)W.showNotif(`Planning : « ${f.name} » cochée`,'ok');
}
(function hook(){const o=W.showResults;if(typeof o!=='function'){setTimeout(hook,400);return;}if(o._kann)return;
  const w=function(){const S=G('session',null),r=o.apply(this,arguments);try{fini(S);}catch(e){console.warn('[annales du planning]',e);}return r;};Object.keys(o).forEach(k=>{w[k]=o[k];});w._kann=true;W.showResults=w;})();
D.addEventListener('kc-lazy',()=>{C=null;});
W.KANN={list,forExam,pool,at,go,fini,drop(){C=null;}};
})();
