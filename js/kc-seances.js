/* =========================================================
   kc-seances.js — v213 (27 déc. 2026) : SÉANCES À SOI dans « Mon planning » (annales, pratique, oral, stage, colle, projet…). Chargé avant kc-plan.js, qui les affiche.
   - kp_rp_x  = {id:{id,ty,n,ic,min,ex (examen ou ''),rep:'once'|'week'|'auto',date,days:[0-6],ev (toutes les n semaines),from,to,cnt,h:'14:00',rem:'' | minutes | 'eve',
                     loc,who,note,li:[{t,ok}],light (allège les révisions du jour),done:{date:1},mv:{date:nouvelle date},no:{date:1},ts}}
   - kp_rp_xt = {type:{n,ic,own (créé par l'étudiant),d:{derniers réglages}}} : chaque type garde ses propres réglages.
   - rep 'auto' : cnt séances réparties toutes seules jusqu'à la veille de l'examen (ou `to`) ; une séance ratée → les suivantes sont réparties à nouveau.
   KSEA : all, on(date) → [{x,date,done}], load(date) = minutes qui allègent les révisions, next(x), tick, move, skip, dlg(id|null,{date,ex}), view(id,date), soon() (cloche).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},JS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const ic=(n,c)=>`<span class="ms${c?' '+c:''}" aria-hidden="true">${n}</span>`;
const pad=n=>String(n).padStart(2,'0'),dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1);};
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return dk(d);},today=()=>dk(new Date()),diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const WD=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],MO=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const dS=s=>{const d=pd(s);return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;},hm=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):''),hT=h=>h?h.replace(':',' h ').replace(' h 00',' h'):'';

/* ───────── Types proposés, selon la filière : [clé, nom, icône, minutes, répétition] ───────── */
const B={
  ann:['Annales','history_edu',60,'auto'],
  prat:['Pratique','front_hand',60,'auto'],oral:['Oral','record_voice_over',30,'auto'],groupe:['Travail de groupe','groups',90,'once'],td:['Cours ou TD','co_present',90,'week'],
  stage:['Stage','badge',240,'week'],blanc:['Examen blanc','timer',120,'once'],expose:['Exposé','slideshow',60,'auto'],projet:['Projet ou mémoire','assignment',90,'week'],
  tp:['Travaux pratiques','science',120,'week'],ecos:['ECOS','stethoscope',45,'auto'],garde:['Stage ou garde','local_hospital',300,'week'],colle:['Colle','record_voice_over',60,'week'],
  ds:['Devoir surveillé','timer',240,'once'],dissert:['Dissertation','edit_note',180,'auto'],plaid:['Plaidoirie','gavel',45,'auto'],cas:['Étude de cas','cases',60,'auto'],
  labo:['Reconnaissance (plantes, lames)','biotech',45,'auto'],clin:['Clinique','pets',180,'week'],exam:['Examen clinique','stethoscope',45,'auto'],goral:['Grand oral','record_voice_over',30,'auto'],
  bblanc:['Bac blanc','timer',180,'once'],sout:['Soutenance','slideshow',45,'auto'],code:['Projet de code','code',90,'week'],langue:['Expression orale','translate',30,'week'],sport:['Pause ou sport','fitness_center',60,'week']
};
const BF={kine:['prat','oral','stage','blanc','td','groupe'],med:['ecos','oral','garde','blanc','exam','groupe'],dent:['tp','oral','stage','blanc','td','groupe'],pharma:['labo','tp','oral','stage','blanc','groupe'],
  veto:['clin','tp','oral','stage','blanc','groupe'],inf:['prat','oral','stage','cas','td','groupe'],sf:['prat','oral','garde','cas','td','groupe'],psy:['expose','oral','projet','stage','td','groupe'],
  droit:['oral','plaid','blanc','projet','td','groupe'],prepa:['colle','ds','oral','projet','td','groupe'],eco:['cas','oral','expose','projet','td','groupe'],lettres:['dissert','oral','expose','langue','td','groupe'],
  sciences:['tp','oral','blanc','projet','td','groupe'],info:['code','tp','sout','oral','td','groupe'],lycee:['goral','bblanc','expose','tp','langue','groupe'],autre:['prat','oral','blanc','expose','projet','groupe']};
const ICS=['front_hand','record_voice_over','groups','badge','science','assignment','edit_note','translate','fitness_center','code','timer','event'];
const prof=()=>{try{return (localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){return '';}};
const own=()=>J('kp_rp_xt',{});
function types(){
  const O=own(),L=['ann'].concat(BF[prof()]||BF.autre,['sport']).map(k=>{const b=B[k];return {k,n:b[0],ic:b[1],d:Object.assign({min:b[2],rep:b[3]},(O[k]||{}).d)};});
  Object.keys(O).forEach(k=>{const o=O[k];if(o.own&&!o.gone)L.push({k,n:o.n,ic:o.ic||'event',own:1,d:Object.assign({min:60,rep:'once'},o.d)});});return L;
}

/* ───────── Dates d'une séance ───────── */
const all=()=>Object.values(J('kp_rp_x',{})).filter(x=>x&&x.id&&!x.gone);
const get=id=>J('kp_rp_x',{})[id]||null;
const put=x=>{const o=J('kp_rp_x',{});x.ts=Date.now();o[x.id]=x;JS('kp_rp_x',o);K=null;};
/* branchés par kc-plan.js : les examens et les jours de repos */
let EX=()=>[],OFF=()=>false;
const exOf=x=>x.ex?EX().find(e=>e.id===x.ex||e.gid===x.ex)||null:null;
function endOf(x){if(x.to)return x.to;const e=exOf(x);return e&&e.date?add(e.date,-1):add(x.from||today(),x.rep==='auto'?30:120);}
const spread=(n,L)=>n>=L.length?L.slice():Array.from({length:n},(_,i)=>L[Math.max(0,Math.round((i+1)*L.length/n)-1)]);
function range(a,b,ok){const o=[];for(let d=a,i=0;d<=b&&i<500;d=add(d,1),i++)if(ok(d))o.push(d);return o;}
/* v216 : « 2 par semaine » (annales) : le nombre total suit la date de l'examen */
const cntOf=x=>x.pw?Math.max(1,Math.round((diff(x.from||today(),endOf(x))+1)/7*x.pw)):x.cnt||1;
/* « Réparti tout seul » : dates fixes tant que rien n'est raté ; une séance ratée → elle et les suivantes sont réparties à nouveau à partir du lendemain (celles déplacées à la main ne bougent pas) */
function autoL(x,t){
  const dn=x.done||{},no=x.no||{},mv=x.mv||{},b=endOf(x),D0=x.days&&x.days.length?new Set(x.days):null,ok=d=>(!D0||D0.has(pd(d).getDay()))&&!OFF(d),it=d=>({from:d,date:mv[d]||d,m:!!mv[d]});
  let I=spread(cntOf(x),range(x.from||t,b,ok)).map(it).filter(o=>!no[o.from]);const out=[];
  for(let k=0;k<80;k++){I.sort((p,q)=>p.date<q.date?-1:1);const i=I.findIndex(o=>o.date<t&&!dn[o.date]);if(i<0)break;
    const m=I[i],R=I.slice(i+1).filter(o=>!dn[o.date]),fix=R.filter(o=>o.m),bad=new Set(fix.map(o=>o.date).concat(Object.keys(dn),Object.keys(no)));
    out.push(...I.filter((o,z)=>z<i||dn[o.date]&&z>i));I=fix.concat(spread(1+R.length-fix.length,range(add(m.date,1),b,d=>ok(d)&&!bad.has(d))).map(d=>({from:d,date:d})));}
  return out.concat(I).filter(o=>!dn[o.date]);
}
/* dates prévues (hors séances déjà faites) + dates faites */
function dates(x){
  const t=today(),dn=x.done||{},no=x.no||{},mv=x.mv||{},o=new Map();let L=[];
  if(x.rep==='auto')L=autoL(x,t);
  else{if(x.rep==='once')L=x.date?[x.date]:[];
    else{const D0=new Set(x.days||[]),a=x.from||t,a1=range(a,add(a,6),d=>D0.has(pd(d).getDay()))[0]||a,m0=add(a1,-((pd(a1).getDay()+6)%7)),ev=x.ev||1;L=range(a,endOf(x),d=>D0.has(pd(d).getDay())&&Math.floor(diff(m0,d)/7)%ev===0);}
    L=L.filter(d=>!no[d]).map(d=>({from:d,date:mv[d]||d}));}
  L.forEach(z=>{if(!dn[z.date])o.set(z.date,{date:z.date,from:z.from,done:0});});Object.keys(dn).forEach(d=>o.set(d,{date:d,from:d,done:1}));
  return [...o.values()].sort((a,b)=>a.date<b.date?-1:1);
}
/* tout, rangé par jour (refait après chaque changement et chaque nuit) */
let K=null;
function map(){const t=today();if(K&&K.t===t&&Date.now()-K.at<20000)return K.m;const m={};all().forEach(x=>dates(x).forEach(o=>(m[o.date]=m[o.date]||[]).push(Object.assign({x},o))));
  Object.values(m).forEach(L=>L.sort((a,b)=>(a.x.h||'99')<(b.x.h||'99')?-1:1));K={t,m,at:Date.now()};return m;}
const on=d=>map()[d]||[];
const load=d=>on(d).reduce((a,o)=>a+(o.x.light===0?0:+o.x.min||0),0);
const next=x=>dates(x).find(o=>!o.done&&o.date>=today())||null;
function tick(id,d,v,an){const x=get(id);if(!x)return;if(x.ty==='ann'&&W.KANN){const D2=x.anD=x.anD||{};if(v===0)delete D2[d];else{const a=an||(W.KANN.at(x,d)||{}).id;if(a)D2[d]=a;}}x.done=x.done||{};if(v===0)delete x.done[d];else x.done[d]=1;put(x);}
/* ce qui s'affiche : pour une annale, son nom */
const title=o=>{const a=o.x.ty==='ann'&&W.KANN?W.KANN.at(o.x,o.date):null;return a?a.name:o.x.n;};
function move(id,d,to){const x=get(id);if(!x)return;if(x.rep==='once'){x.date=to;}else{const o=dates(x).find(z=>z.date===d&&!z.done);x.mv=x.mv||{};x.mv[o?o.from:d]=to;}put(x);}
function skip(id,d){const x=get(id);if(!x)return;const o=dates(x).find(z=>z.date===d);x.no=x.no||{};x.no[o?o.from:d]=1;put(x);}
function del(id){const x=get(id);if(!x)return;put({id,gone:1});}
const changed=()=>{K=null;if(W.kcPlanChanged)W.kcPlanChanged();};
/* « lun. et jeu. », « 6 séances avant l’examen »… */
function when(x){
  if(x.rep==='once')return x.date?dS(x.date):'';
  const dn=(x.days||[]).slice().sort((a,b)=>(a+6)%7-(b+6)%7).map(d=>WD[d]).join(' ');
  return x.rep==='week'?`${dn}${x.ev>1?` · 1 semaine sur ${x.ev}`:''}`:(n=>`${n} faite${n>1?'s':''} sur ${Math.max(n,cntOf(x)-Object.keys(x.no||{}).length)}${x.pw?` · ${x.pw} par semaine`:''}`)(Object.keys(x.done||{}).length);
}

/* ───────── Fenêtre : ajouter ou modifier ───────── */
const seg=(n,v,L)=>`<div class="kp-seg k213-sg" role="radiogroup">${L.map(([k,t])=>`<button type="button" class="kp-seg-b${v===k?' active':''}" role="radio" aria-checked="${v===k}" data-g="${n}" data-v="${k}">${t}</button>`).join('')}</div>`;
const stp=(k,l,t)=>`<div class="kp5-st"><span>${l}</span><div><button type="button" data-n="${k}" data-v="-1" aria-label="Moins">${ic('remove')}</button><b data-o="${k}">${t}</b><button type="button" data-n="${k}" data-v="1" aria-label="Plus">${ic('add')}</button></div></div>`;
const REM=[['','Pas de rappel'],['0','À l’heure'],['15','15 min avant'],['30','30 min avant'],['60','1 h avant'],['eve','La veille']];
function dlg(id,o){
  o=o||{};const old=id?get(id):null,ex=EX().filter(e=>e.date>=today()),T=types(),t0=T[0];
  const base=t=>({ty:t.k,n:t.n,ic:t.ic,min:t.d.min||60,rep:t.d.rep||'once',cnt:t.d.cnt||4,ev:t.d.ev||1,days:(t.d.days||[]).slice(),h:t.d.h||'',rem:t.d.rem==null?'':String(t.d.rem),light:t.d.light===0?0:1,loc:t.d.loc||'',who:'',note:'',li:[],an:[],pw:t.k==='ann'?(t.d.pw||1):0});
  const s=old?JSON.parse(JSON.stringify(old)):Object.assign(base(T.find(t=>t.k===(o.ty||''))||T[1]||t0),{ex:o.ex||(ex.length===1?ex[0].id:''),date:o.date||'',from:''});
  if(o.date&&!old)s.rep='once';s.rem=s.rem==null?'':String(s.rem);let nw=0,named=!!old;
  const ty=()=>T.map(t=>`<button type="button" class="k213-ty${!nw&&s.ty===t.k?' on':''}" data-ty="${esc(t.k)}" aria-pressed="${!nw&&s.ty===t.k}">${ic(t.ic)}<span${t.own?' translate="no"':''}>${esc(t.n)}</span></button>`).join('')+`<button type="button" class="k213-ty nw${nw?' on':''}" data-ty="+" aria-pressed="${!!nw}">${ic('add')}<span>Autre type</span></button>`;
  /* v216 : quelle annale ? rien de coché = le site prend celles de l'examen, les moins faites d'abord */
  const isA=()=>!nw&&s.ty==='ann'&&!!W.KANN,annH=()=>{const L=W.KANN.list(),e=ex.find(z=>z.id===s.ex),M=new Set(W.KANN.forExam(e).map(a=>a.id)),S=new Set(s.an||[]),Z=L.slice().sort((a,b)=>M.has(b.id)-M.has(a.id)||a.fin-b.fin||a.done-b.done||a.name.localeCompare(b.name,'fr',{numeric:true}));
    if(!L.length)return `<div class="k216-an0">${ic('info')}<span>Tu n’as pas encore d’annale sur le site. La séance sera quand même dans ton planning (annale papier), et tu pourras choisir l’annale plus tard.</span></div>`;
    return `<div class="kp5-l">Quelle annale ?</div><div class="k216-an" role="group" aria-label="Annales"><label><input type="checkbox" data-an=""${S.size?'':' checked'}><span><b>Choisir pour moi</b><small>${M.size?`${M.size} annale${M.size>1?'s':''} pour cet examen, les moins faites d’abord`:e?'Aucune ne porte le nom de cet examen : coche celles à faire':'Choisis un examen, ou coche une annale'}</small></span></label>${Z.map(a=>`<label><input type="checkbox" data-an="${esc(a.id)}"${S.has(a.id)?' checked':''}><span><b translate="no">${esc(a.name)}</b><small>${a.n} question${a.n>1?'s':''}${a.fin||a.done?` · ${a.done>1?`faite ${a.done} fois`:'déjà faite'}`:''}${M.has(a.id)?' · pour cet examen':''}</small></span></label>`).join('')}</div>`;};
  const body=()=>`<div class="k213-tys" role="group" aria-label="Type de séance">${ty()}</div>
    ${nw?`<div class="k213-nw"><label>Nom du nouveau type<input class="fi" data-f="tn" maxlength="40" placeholder="Ex : Dissection, anglais, karaté" value="${esc(s.tn||'')}"></label><div class="k213-ics" role="group" aria-label="Icône">${ICS.map(i=>`<button type="button" data-ic="${i}" aria-label="Icône" aria-pressed="${s.ic===i}">${ic(i)}</button>`).join('')}</div></div>`:''}
    <div class="kp5-2 k213-2"><label>Nom de la séance<input class="fi" data-f="n" maxlength="80" value="${esc(s.n)}" autocomplete="off"></label>
      <label>Pour<select class="fi" data-f="ex"><option value="">Aucun examen</option>${ex.concat(old&&s.ex&&!ex.some(e=>e.id===s.ex)?EX().filter(e=>e.id===s.ex):[]).map(e=>`<option value="${esc(e.id)}"${e.id===s.ex?' selected':''}>${esc(e.name)}</option>`).join('')}</select></label></div>
    ${isA()?annH():''}${stp('min','Durée',hm(s.min))}
    <div class="kp5-l">Quand ?</div>${seg('rep',s.rep,[['once','Une fois'],['week','Chaque semaine'],['auto','Réparti tout seul']])}
    <div class="k213-w">${s.rep==='once'?`<label class="k213-f">Date<input class="fi" type="date" data-f="date" value="${esc(s.date||'')}"></label>`
      :`${s.rep==='auto'?(isA()?stp('pw','Annales par semaine',s.pw||1):stp('cnt','Nombre de séances',s.cnt)):''}<div class="k213-dl">${s.rep==='week'?'Quels jours ?':'Seulement ces jours-là (facultatif)'}</div><div class="kp5-wk k213-wk">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" data-day="${d}"${s.days.includes(d)?' checked':''}><span>${['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'][d]}</span></label>`).join('')}</div>
        ${s.rep==='week'?stp('ev','Rythme',s.ev>1?`1 semaine sur ${s.ev}`:'Toutes les semaines'):''}<label class="k213-f">Jusqu’au<input class="fi" type="date" data-f="to" value="${esc(s.to||'')}"><small>${s.ex?'Vide = jusqu’à la veille de l’examen':s.rep==='auto'?'Vide = réparties sur 30 jours':'Vide = pendant 4 mois'}</small></label>`}</div>
    <div class="k213-2 k213-hr"><label class="k213-f">Heure (facultatif)<input class="fi" type="time" data-f="h" value="${esc(s.h||'')}"></label><label class="k213-f">Rappel<select class="fi" data-f="rem">${REM.map(([k,l])=>`<option value="${k}"${s.rem===k?' selected':''}>${l}</option>`).join('')}</select></label></div>
    <p class="k213-pv" aria-live="polite"></p>
    <details class="kp5-more"${s.loc||s.who||s.note||(s.li||[]).length?' open':''}><summary>Lieu, notes et choses à préparer${ic('expand_more')}</summary>
      <div class="k213-2"><label class="k213-f">Lieu<input class="fi" data-f="loc" maxlength="80" placeholder="Salle, adresse" value="${esc(s.loc||'')}"></label><label class="k213-f">Avec qui<input class="fi" data-f="who" maxlength="80" placeholder="Prof, binôme, groupe" value="${esc(s.who||'')}"></label></div>
      <label class="k213-f">À préparer, un par ligne<textarea class="fi" rows="4" data-f="li" placeholder="Bilan de l’épaule&#10;Test de Lachman&#10;Relire mes fiches">${esc((s.li||[]).map(l=>l.t).join('\n'))}</textarea></label>
      <label class="k213-f">Notes<textarea class="fi" rows="2" data-f="note" maxlength="1000">${esc(s.note||'')}</textarea></label></details>
    <label class="k141-sw k213-li"><span><b>Alléger mes révisions ces jours-là</b><small>Le temps de la séance est retiré des révisions du jour</small></span><span class="kp-switch"><input type="checkbox" data-f="light"${s.light===0?'':' checked'}><span></span></span></label>`;
  W.kcDlg({title:old?'Modifier la séance':'Ajouter une séance',sub:'Annales, pratique, oral, stage… avec tes propres réglages',icon:s.ic,body:`<div class="kp5-f k213-d">${body()}</div>`,
    foot:`${old?'<button type="button" class="btn btn-g k213-del" data-del>Supprimer</button>':''}<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>${old?'Enregistrer':'Ajouter au planning'}</button>`,
    onOpen(bg){bg.classList.add('kp5-dlg','k213-dlg');const R=bg.querySelector('.k213-d');
      const read=()=>{R.querySelectorAll('[data-f]').forEach(i=>{const f=i.dataset.f;if(f==='light')s.light=i.checked?1:0;else if(f==='li'){const was=new Map((s.li||[]).map(l=>[l.t,l.ok]));s.li=i.value.split('\n').map(x=>x.replace(/^\s*[-*•]\s*/,'').trim()).filter(Boolean).slice(0,40).map(t=>({t,ok:was.get(t)||0}));}else s[f]=i.value;});};
      const pv=()=>{read();const p=R.querySelector('.k213-pv'),x=Object.assign({},s,{from:s.from||today()},isA()&&s.rep==='auto'?{}:{pw:0}),L=!ready(x)?dates(x).filter(o=>!o.done):[];
        const late=s.h&&L.some(o=>o.date===today()&&s.h<new Date().toTimeString().slice(0,5));
        p.textContent=L.length?`${L.length>1?L.length+' séances : ':''}${L.slice(0,4).map(o=>dS(o.date)).join(', ')}${L.length>4?` … ${dS(L[L.length-1].date)}`:''}${s.h?` à ${hT(s.h)}`:''} · ${hm(L.length*s.min)} en tout${s.rep==='auto'&&L.length<cntOf(x)?` (pas assez de jours pour ${cntOf(x)})`:''}${late?' · l’heure d’aujourd’hui est déjà passée':''}`:'';};
      const re=f=>{const y=bg.querySelector('.kc-dlg-b').scrollTop;R.innerHTML=body();bg.querySelector('.kc-dlg-b').scrollTop=y;pv();const q=f&&R.querySelector(f);if(q)q.focus();};bg._s=s;bg._read=read;bg._nw=()=>nw;
      R.addEventListener('input',e=>{if(e.target.dataset.f==='n')named=true;pv();});
      R.addEventListener('change',e=>{const d=e.target.dataset.day,an=e.target.dataset.an;if(an!=null){if(!an)R.querySelectorAll('[data-an]').forEach(i=>{i.checked=!i.dataset.an;});s.an=[...R.querySelectorAll('[data-an]:checked')].map(i=>i.dataset.an).filter(Boolean);R.querySelector('[data-an=""]').checked=!s.an.length;return;}if(d!=null){s.days=[...R.querySelectorAll('[data-day]:checked')].map(i=>+i.dataset.day);pv();}else if(e.target.dataset.f==='ex'){read();re('[data-f="ex"]');}});
      R.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;read();
        if(b.dataset.ty){if(b.dataset.ty==='+'){nw=1;s.ic='event';if(!named)s.n='';re('[data-f="tn"]');return;}nw=0;const t=T.find(z=>z.k===b.dataset.ty),n=base(t);if(old){s.ty=t.k;s.ic=t.ic;}else Object.assign(s,n,{ex:s.ex,date:s.date,n:named?s.n:t.n,loc:s.loc||n.loc,who:s.who,note:s.note,li:s.li},o.date?{rep:'once'}:{});re(`[data-ty="${t.k}"]`);}
        else if(b.dataset.ic){s.ic=b.dataset.ic;re(`[data-ic="${s.ic}"]`);}
        else if(b.dataset.g){s[b.dataset.g]=b.dataset.v;re(`[data-v="${b.dataset.v}"]`);}
        else if(b.dataset.n){const k=b.dataset.n,v=+b.dataset.v;if(k==='min')s.min=Math.max(5,Math.min(720,s.min+v*(s.min>=(v>0?120:121)?30:s.min>=(v>0?60:61)?15:5)));else if(k==='cnt')s.cnt=Math.max(1,Math.min(60,s.cnt+v));else if(k==='pw')s.pw=Math.max(1,Math.min(7,(s.pw||1)+v));else s.ev=Math.max(1,Math.min(4,s.ev+v));
          R.querySelector(`[data-o="${k}"]`).textContent=k==='min'?hm(s.min):k==='cnt'?s.cnt:k==='pw'?s.pw:s.ev>1?`1 semaine sur ${s.ev}`:'Toutes les semaines';pv();}});
      bg.addEventListener('click',async e=>{if(e.target.closest('[data-del]')&&await W.kcConfirm(`Supprimer « ${old.n} » du planning ?`,{danger:true,ok:'Supprimer'})){del(old.id);bg.remove();changed();say('Séance supprimée');}});pv();},
    onOk(bg){bg._read();const nw=bg._nw(),tn=String(s.tn||'').trim();
      if(nw&&!tn){say('Donne un nom au nouveau type','err');return false;}s.n=String(s.n||'').trim()||(nw?tn:(T.find(t=>t.k===s.ty)||{}).n||'Séance');
      const er=ready(s);if(er){say(er,'err');return false;}
      const O=own();if(nw){s.ty='o'+Date.now().toString(36);O[s.ty]={n:tn,ic:s.ic,own:1};}
      if(s.ty!=='ann'){delete s.an;delete s.pw;}else if(s.rep!=='auto')s.pw=0;
      O[s.ty]=Object.assign({},O[s.ty],{d:Object.assign({min:s.min,rep:s.rep,cnt:s.cnt,ev:s.ev,days:s.days,h:s.h,rem:s.rem,light:s.light},s.pw?{pw:s.pw}:{})});JS('kp_rp_xt',O);
      delete s.tn;if(!old)s.id='x'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);if(!s.from||(old&&old.rep!==s.rep))s.from=today();
      if(old&&(old.rep!==s.rep||old.cnt!==s.cnt||(old.pw||0)!==(s.pw||0)||old.to!==s.to||String(old.days)!==String(s.days))){s.mv={};s.no={};}   /* nouveau rythme : les reports d'avant n'ont plus de sens */
      put(s);changed();say(old?'Séance modifiée':'Séance ajoutée au planning');}});
}
function ready(s){
  if(s.rep==='once'&&!s.date)return 'Choisis la date';
  if(s.rep==='week'&&!(s.days||[]).length)return 'Coche au moins un jour';
  if(s.rep!=='once'&&s.to&&s.to<today())return 'La date de fin est déjà passée';
  if(s.rep==='auto'&&endOf(s)<today())return 'L’examen est trop proche : choisis une date';
  if(s.rem&&s.rem!=='eve'&&!s.h)return 'Donne une heure pour avoir ce rappel';
  return '';
}
/* ───────── Fenêtre : voir une séance (liste à cocher, notes) ───────── */
function view(id,d){
  const x=get(id);if(!x)return;const o=dates(x).find(z=>z.date===d)||{date:d,done:0},a=x.ty==='ann'&&W.KANN?W.KANN.at(x,d):null,e=exOf(x),inf=(i,t,no)=>t?`<div>${ic(i)}<span${no?' translate="no"':''}>${esc(t)}</span></div>`:'';
  W.kcDlg({title:x.n,sub:[dS(o.date),x.h&&hT(x.h),hm(x.min)].filter(Boolean).join(' · '),icon:x.ic||'event',
    body:`<div class="k213-v">${inf('school',e&&e.name,1)}${a?inf('history_edu',a.name,1):''}${inf('location_on',x.loc,1)}${inf('person',x.who,1)}${x.rep!=='once'?inf('repeat',when(x)):''}${inf('notes',x.note,1)}</div>
      ${(x.li||[]).length?`<div class="kp5-l">À préparer</div><ul class="k213-ck">${x.li.map((l,i)=>`<li><label><input type="checkbox" data-l="${i}"${l.ok?' checked':''}><span translate="no">${esc(l.t)}</span></label></li>`).join('')}</ul>`:''}`,
    foot:`<button type="button" class="btn btn-g" data-ed>${ic('edit')}Modifier</button>${x.rep!=='once'&&!o.done?'<button type="button" class="btn btn-g" data-sk>Enlever cette séance</button>':''}<button type="button" class="btn btn-${x.ty==='ann'&&!o.done?'g':'p'}" data-dn>${o.done?'Pas encore faite':'C’est fait'}</button>${x.ty==='ann'&&!o.done?'<button type="button" class="btn btn-p" data-go>Faire l’annale</button>':''}`,
    onOpen(bg){bg.classList.add('kp5-dlg');const end=()=>bg.querySelector('[data-x]').click();
      bg.addEventListener('change',e=>{const i=e.target.dataset.l;if(i!=null){const y=get(id);y.li[+i].ok=e.target.checked?1:0;put(y);changed();}});
      bg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.go!=null){end();setTimeout(()=>W.KANN.go(get(id),o.date),120);}else if(b.dataset.ed!=null){end();setTimeout(()=>dlg(id),200);}else if(b.dataset.sk!=null){skip(id,o.date);end();changed();say('Séance enlevée');}else if(b.dataset.dn!=null){tick(id,o.date,o.done?0:1);end();changed();}});}});
}

/* ───────── Rappels : cloche + message à l'écran (le site doit être ouvert ; sinon, le fichier .ics de l'agenda) ───────── */
const at=(o)=>{const [h,m]=(o.x.h||'0:0').split(':').map(Number),d=pd(o.date);d.setHours(h||0,m||0,0,0);return d;};
/* séances dont le rappel est passé et qui ne sont pas finies */
function soon(){
  const n=Date.now(),t=today(),o=[];
  [t,add(t,1)].forEach(d=>on(d).forEach(z=>{const r=z.x.rem;if(z.done||r===''||r==null)return;const eve=r==='eve',s=at(z).getTime();
    if(eve?(d!==t||(z.x.h&&n>s+z.x.min*6e4)):n<s-(+r)*6e4||n>s+z.x.min*6e4)return;
    o.push({id:`sea:${z.x.id}:${z.date}`,x:z.x,date:z.date,ic:z.x.ic||'event',t:`${title(z)}${z.x.h?' à '+hT(z.x.h):''}`,s:[d===t?'Aujourd’hui':'Demain',hm(z.x.min),z.x.loc].filter(Boolean).join(' · ')});}));
  return o;
}
function remind(){const S=J('kp_rp_xn',{}),t=today();let c=0;soon().forEach(z=>{if(S[z.id])return;S[z.id]=t;c=1;say(`Rappel : ${z.t} · ${z.s}`);try{if('Notification' in W&&Notification.permission==='granted'&&D.hidden)new Notification(z.t,{body:z.s});}catch(e){}});
  if(c){for(const k in S)if(S[k]<add(t,-3))delete S[k];JS('kp_rp_xn',S);}}
setTimeout(remind,6000);setInterval(remind,30000);

W.KSEA={title,all,get,on,load,next,tick,move,skip,del,dlg,view,when,types,soon,dates,hm,hT,dS,
  dropType(k){const O=own();if(O[k]){O[k]={n:O[k].n,own:1,gone:1};JS('kp_rp_xt',O);}},
  minutes:d=>on(d).filter(o=>!o.done).reduce((a,o)=>a+(+o.x.min||0),0),
  wire(ex,off){EX=ex;OFF=off;},drop(){K=null;}};
})();
