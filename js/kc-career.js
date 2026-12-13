'use strict';
/* =========================================================
   kc-career.js — v142 (13 déc. 2026) : la CARRIÈRE et « Mon cabinet » (remplace « Ma maison »).
   • 6 échelons, de stagiaire à chef ; chacun se gagne avec un examen blanc fait de TES questions (matières au choix).
   • Chaque échelon ouvre une salle, son matériel 3D et des cas plus difficiles. Tout change avec la filière (kc-career-data.js).
   • L'écran reste #screen-house (gamification.js + house.js) : kcWork.ctx() donne les salles, meubles et objets du lieu de travail.
   • Rangé dans kcu_career = { kine:{lv, h:[notes], ok, tot, items, furn, ts}, … } (fusionné entre appareils par kc-sync.js).
   L'ancienne maison n'est pas perdue : gam.house ne bouge pas, « Revoir mon ancienne maison » dans le panneau Carrière.
   ========================================================= */
(function(){
const $=id=>document.getElementById(id),W=window;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v==null?d:v;}catch(e){return d;}};
const notif=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const rnd=n=>(Math.random()*n)|0,shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const KEY='kcu_career',MAX=6;
/* n : questions · min : note sur 20 · pen : points perdus par erreur (fraction) */
const EX=[null,null,{n:10,min:10,pen:0},{n:20,min:12,pen:0},{n:25,min:13,pen:.25},{n:30,min:14,pen:.25},{n:40,min:15,pen:.25}];
const prof=()=>{let p='';try{p=(localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){}return KCW[p]?p:'kine';};
const P=p=>KCW[p||prof()]||KCW.kine;

/* ───────── Données ───────── */
let RAW=null,DB={};
function db(){let r=null;try{r=localStorage.getItem(KEY);}catch(e){}if(r!==RAW){RAW=r;try{DB=JSON.parse(r||'{}')||{};}catch(e){DB={};}}return DB;}
function me(p){const d=db();p=p||prof();const m=d[p]||(d[p]={});m.lv=Math.min(MAX,Math.max(1,m.lv|0||1));m.h=m.h||[];m.ok|=0;m.tot|=0;m.items=m.items||[];m.furn=m.furn||{};return m;}
function save(m){if(m)m.ts=Date.now();RAW=JSON.stringify(DB);try{localStorage.setItem(KEY,RAW);}catch(e){console.warn('[carrière]',e);notif('Sauvegarde impossible : mémoire pleine','err');}}

/* ───────── Les salles (mêmes murs pour tous, noms et matériel selon la filière) ───────── */
const PLAN=[['acc',0,0,7,5,1],['r0',7,0,7,5,1],['r1',0,5,5,6,2],['r2',5,5,9,6,3],['r3',14,0,6,5,4],['r4',14,5,6,6,5],['chef',0,11,9,5,6],['jar',9,11,11,5,6]];
const COM={acc:['accueil','chaises_att','fontaine_eau','plante'],chef:['bureau_direction','bibliotheque','vitrine_trophees','diplome','fauteuil','plante_haute'],jar:['arbre','banc','fleurs','fontaine','buisson','arbre']};
const _rooms={};
function rooms(p){p=p||prof();if(_rooms[p])return _rooms[p];const K=P(p);
  return _rooms[p]=PLAN.map(([id,x,z,w,d,lv])=>{const i=id[0]==='r'?+id[1]:-1,R=i>=0?K.r[i]:null;
    return {id,name:R?R[0]:id==='acc'?'Accueil':id==='chef'?'Bureau du chef':'Jardin',icon:R?R[1]:id==='acc'?'desk':id==='chef'?'workspace_premium':'yard',floor:R?R[2]:id==='acc'?'cuisine':id==='chef'?'bureau':'jardin',
      level:lv,lock:K.t[lv-1],x,z,w,d,indoor:id!=='jar',door:id==='acc',gear:R?R[3]:COM[id]};});}
/* meubles : ceux de City Work (niveau d'XP) + le matériel de la filière (échelon `cl`) */
const NOT=new Set(['lit','lit_double','chevet','armoire','peluche','baignoire','douche','lavabo','tapis_bain','lave_linge','porte_serviettes','frigo','four','plan_travail','ilot','transat','parasol','bouee','canard_geant','plongeoir','ping_pong','hamac','jacuzzi','barbecue','nain_jardin','tente','trampoline','balancoire','miroir']);
const _furn={};
function furn(p){p=p||prof();if(_furn[p])return _furn[p];const cl={},cat={};
  rooms(p).forEach(r=>r.gear.forEach(id=>{if(cl[id]==null||r.level<cl[id]){cl[id]=r.level;cat[id]=r.id;}}));
  const base=G('GAM_FURNITURE',[]),out=[];
  for(const id in cl){const b=base.find(f=>f.id===id),g=KCW_GEAR[id];if(!b&&!g){console.warn('[carrière] matériel inconnu',id);continue;}
    out.push(Object.assign({},b||{id,name:g[0],w:g[1],d:g[2],icon:g[3]},{cat:cat[id],cl:cl[id],level:0,nv:0}));}
  base.forEach(f=>{if(cl[f.id]==null&&!NOT.has(f.id))out.push(Object.assign({},f,{cat:'deco',nv:0}));});
  return _furn[p]=out;}
const ALLF=()=>{const s=new Map(G('GAM_FURNITURE',[]).map(f=>[f.id,f]));for(const id in KCW_GEAR)if(!s.has(id)){const g=KCW_GEAR[id];s.set(id,{id,name:g[0],w:g[1],d:g[2],icon:g[3],level:0});}return [...s.values()];};
const dim=(f,r)=>r%2?[f.d,f.w]:[f.w,f.d];
function fits(p,items,it,ign,lv){const F=ALLF_(),f=F.get(it.type);if(!f)return false;const [w,d]=dim(f,it.rot||0);
  const r=rooms(p).find(r=>it.x>=r.x&&it.z>=r.z&&it.x+w<=r.x+r.w&&it.z+d<=r.z+r.d);if(!r||r.level>lv)return false;
  return !items.some(o=>{if(o.uid===ign)return false;const g=F.get(o.type);if(!g||!!g.flat!==!!f.flat)return false;const [a,b]=dim(g,o.rot||0);return it.x<o.x+a&&it.x+w>o.x&&it.z<o.z+b&&it.z+d>o.z;});}
let _af=null;const ALLF_=()=>_af||(_af=new Map(ALLF().map(f=>[f.id,f])));
const uid=()=>Math.random().toString(36).slice(2,10);
const BACK=/^(armoire_pharma|rayonnage|classeurs|bibliotheque|cages|baie_serveur|tableau_|ecran_bourse|espalier|paillasse|hotte|coffre|distributeur|cheminee|etagere|aquarium|radio_pano|sterilisateur|affiche_|rack_|squelette|etabli|robot_pharma|etagere|imprimante|classeur|defibrillateur|dossiers|presse|telescope|machine_ecrire)/;
/* pose automatique : le grand matériel contre le mur du fond, le reste devant, avec un passage libre */
function furnish(p){const m=me(p);let ch=false;
  rooms(p).forEach(r=>{if(r.level>m.lv||m.furn[r.id])return;m.furn[r.id]=1;ch=true;
    const F=ALLF_(),L=r.gear.map(id=>F.get(id)).filter(Boolean);
    const put=(f,x,z,rot)=>{const it={uid:uid(),type:f.id,x,z,rot};if(!fits(p,m.items,it,null,m.lv))return false;m.items.push(it);return true;};
    if(r.id==='acc'){const A=L;put(A[0],r.x+3,r.z+1,0);put(A[1],r.x+1,r.z+4,2);put(A[2],r.x+6,r.z+4,0);put(A[3],r.x,r.z,0);put(F.get('diplome'),r.x+6,r.z,0);return;}
    if(r.id==='chef'){put(L[0],r.x+3,r.z+1,0);put(L[1],r.x,r.z,0);put(L[2],r.x+7,r.z,0);put(L[3],r.x+6,r.z,0);put(L[4],r.x+4,r.z+4,2);put(L[5],r.x+8,r.z+4,0);put(F.get('tapis_rect'),r.x+3,r.z+1,0);return;}
    if(r.id==='jar'){[[0,0],[4,0],[2,3],[7,2],[9,0],[0,3]].forEach(([a,b],i)=>L[i]&&put(L[i],r.x+a,r.z+b,0));return;}
    /* deux rangées bien réparties : les meubles hauts au mur, le reste au milieu de la salle */
    const wall=f=>BACK.test(f.id),A=L.filter(wall),B=L.filter(f=>!wall(f));
    const row=(X,z)=>{const left=[],T=X.slice();let sum=0;while(T.length&&T.reduce((a,f)=>a+f.w,0)>r.w)left.push(T.pop());sum=T.reduce((a,f)=>a+f.w,0);
      const free=r.w-sum;let x=r.x,acc=0;T.forEach((f,i)=>{const g=Math.round(free*(i+1)/(T.length+1));x+=g-acc;acc=g;if(!put(f,x,z(f),0))left.push(f);x+=f.w;});return left;};
    let rest=row(A,()=>r.z);const half=B.reduce((a,f)=>a+f.w,0)>r.w-1&&r.d>=6;
    rest=rest.concat(row(half?B.filter((_,i)=>i%2):B,f=>r.z+Math.min(r.d-f.d,f.d>2?2:3)));if(half)rest=rest.concat(row(B.filter((_,i)=>!(i%2)),f=>A.length?r.z+r.d-f.d:r.z+(f.d>2?0:0)));
    rest.forEach(f=>{for(let z=r.z;z<=r.z+r.d-f.d;z++)for(let x=r.x;x<=r.x+r.w-f.w;x++)if(put(f,x,z,0))return;});});
  if(ch)save(m);return ch;}

/* ───────── Contexte donné à l'écran (gamification.js) ───────── */
let OLD=false;
const xl=()=>{try{return gamLevelFromXP(gam.xp);}catch(e){return 1;}};
W.kcWork={
  on:()=>!OLD,
  ctx(){const p=prof(),m=me(p);furnish(p);return {work:true,p,rooms:rooms(p),pool:null,furn:furn(p),items:m.items,level:m.lv,roof:P(p).col,
    locked:f=>f.cl?f.cl>m.lv:f.level>xl(),lockTxt:f=>f.cl?P(p).t[f.cl-1]:'Niv. '+f.level,
    fits:(items,it,ign)=>fits(p,items,it,ign,m.lv),save(items){m.items=items;save(m);}};},
  visit(o){const p=KCW[o.p]?o.p:'kine';return {work:true,p,rooms:rooms(p),pool:null,furn:ALLF(),items:o.items,level:o.lv||1,roof:P(p).col,locked:()=>true,lockTxt:()=>'',fits:()=>false,save(){}};},
  place:p=>P(p).place,titleOf:(p,lv)=>P(p).t[lv-1],known:t=>ALLF_().has(t),
  /* envoyé aux amis avec le profil : une première ligne dit la filière et l'échelon */
  pack(){const p=prof(),m=me(p);furnish(p);return [{uid:'w',type:'_work',p,x:m.lv,z:0,rot:0}].concat(m.items.map(i=>({uid:i.uid,type:i.type,x:i.x,z:i.z,rot:i.rot||0})));},
  unpack(h){const w=Array.isArray(h)&&h.find(i=>i&&i.type==='_work');return w?{p:w.p,lv:Math.min(MAX,Math.max(1,w.x|0||1))}:null;},
  card(){const p=prof(),m=me(p),K=P(p),nx=m.lv<MAX;return `<button type="button" class="kca-card" data-kca="open" title="Ma carrière"><span class="kca-badge" style="--c:${K.col}"><span class="ms">${K.ic}</span><i>${m.lv}</i></span><span class="kca-ct"><b>${esc(K.t[m.lv-1])}</b><span class="kca-steps">${K.t.map((_,i)=>`<i class="${i<m.lv?'on':''}"></i>`).join('')}</span><small>${nx?'Prochain échelon : '+esc(K.t[m.lv]):'Tu es au sommet de ta carrière'}</small></span></button>`;},
  hud(visiting){
    const K=P(),t=$('house-hud-work');if(t){t.style.display=visiting||OLD?'none':'';t.innerHTML=`<button class="house-pill kca-go" data-kca="case"><span class="ms">${OLD?'':K.ic}</span><span class="lbl">${esc(K.act)}</span></button><button class="house-pill" data-kca="open"><span class="ms">trending_up</span><span class="lbl">Ma carrière</span></button>`;}
    names();}
};
/* le nom du lieu partout (menu, raccourcis, boutons) */
function names(){const n=OLD?'Mon ancienne maison':P().place;
  document.querySelectorAll('[data-nav="house"]').forEach(a=>{a.innerHTML=`<span class="ms">work</span>${esc(P().place)}`;});
  document.querySelectorAll('[data-kca-place]').forEach(a=>{a.textContent=P().place;});
  const b=$('house-old');if(b)b.style.display=OLD?'':'none';return n;}

/* ───────── Panneau « Ma carrière » ───────── */
const fr1=x=>String(x).replace('.',',');
function openCareer(){
  const p=prof(),m=me(p),K=P(p),R=rooms(p),next=m.lv<MAX?EX[m.lv+1]:null;
  const step=(t,i)=>{const lv=i+1,done=lv<=m.lv,now=lv===m.lv+1,rs=R.filter(r=>r.level===lv),e=EX[lv],best=m.h.filter(h=>h.lv===lv).reduce((a,h)=>Math.max(a,h.note),-1);
    const gear=[...new Set([].concat(...rs.filter(r=>r.id!=='jar').map(r=>r.gear)))].map(id=>(ALLF_().get(id)||{}).name).filter(Boolean).slice(0,4);
    return `<li class="${done?'done':now?'now':'lock'}"><span class="kca-n">${done?'<span class="ms">check</span>':lv}</span><div><b>${esc(t)}</b>
      <p><span class="ms">meeting_room</span>${rs.map(r=>esc(r.name)).join(' et ')}</p><p><span class="ms">construction</span>${esc(gear.join(', '))}</p>
      ${lv===3||lv===5?`<p><span class="ms">local_fire_department</span>${lv===3?'Cas difficiles':'Cas d’expert'}</p>`:''}
      ${e?`<small>Examen blanc : ${e.n} questions, ${e.min}/20 pour réussir${e.pen?', une erreur coûte 0,25 point':''}${best>=0?` · ta meilleure note : ${fr1(best)}/20`:''}</small>`:'<small>Le début de ta carrière</small>'}</div></li>`;};
  kcDlg({title:'Ma carrière',icon:'trending_up',sub:`${K.t[m.lv-1]} · ${K.place}`,
    body:`<div class="kca-top"><div><b>${m.ok}</b><small>cas réussi${m.ok>1?'s':''}</small></div><div><b>${m.tot?Math.round(m.ok/m.tot*100)+' %':'—'}</b><small>de bonnes réponses</small></div><div><b>${m.h.length}</b><small>examen${m.h.length>1?'s':''} passé${m.h.length>1?'s':''}</small></div></div>
      <ol class="kca-l">${K.t.map(step).join('')}</ol>
      <p class="kca-note"><span class="ms">info</span><span>Chaque filière a sa propre carrière. Tu peux en changer dans <button type="button" data-kca="prof">Paramètres</button>, ta progression est gardée.</span></p>
      <button type="button" class="kca-old" data-kca="old"><span class="ms">cottage</span>Revoir mon ancienne maison</button>`,
    foot:`<button class="btn btn-g" data-x>Fermer</button>${next?`<button class="btn btn-p" data-kca="exam"><span class="ms">history_edu</span>Passer l’examen : ${esc(K.t[m.lv])}</button>`:''}`,
    onOpen(bg){bg.classList.add('kca-dlg');const n=bg.querySelector('.now');if(n)setTimeout(()=>n.scrollIntoView({block:'center'}),60);}});
}

/* ───────── Examen de passage ───────── */
const usable=q=>q&&q.question&&Array.isArray(q.answers)&&q.answers.filter(a=>String(a||'').trim()).length>1&&q.correct>=0;
function subjects(){const cs=G('courses',[]),by={};(G('questions',[])||[]).forEach(q=>{if(usable(q))(by[q.courseId]=by[q.courseId]||[]).push(q);});
  return (G('folders',[])||[]).map(f=>({f,q:[].concat(...cs.filter(c=>c.folderId===f.id).map(c=>by[c.id]||[]))})).filter(x=>x.q.length);}
function openExam(){
  const p=prof(),m=me(p),K=P(p);if(m.lv>=MAX)return;const lv=m.lv+1,e=EX[lv],L=subjects();
  if(!L.length){kcDlg({title:'Examen de passage',icon:'history_edu',sub:K.t[lv-1],body:'<p class="kca-p">L’examen est fait avec tes propres questions. Ajoute ou importe d’abord un QCM dans une matière, puis reviens.</p>',foot:'<button class="btn btn-g" data-x>Fermer</button><button class="btn btn-p" data-ok>Voir mes matières</button>',onOk(){showScreen('matieres-hub');}});return;}
  let sel=[];try{sel=(JSON.parse(localStorage.getItem('kp_career_f')||'[]')||[]).filter(id=>L.some(x=>x.f.id===id));}catch(x){}if(!sel.length)sel=L.map(x=>x.f.id);
  const pool=()=>[].concat(...L.filter(x=>sel.includes(x.f.id)).map(x=>x.q));
  const draw=bg=>{const n=Math.min(e.n,pool().length);
    bg.querySelector('.kca-ex').innerHTML=`<div class="kca-lab">Sur quelles matières ?</div><div class="kca-chips">${L.map(x=>`<button type="button" data-f="${esc(x.f.id)}" class="${sel.includes(x.f.id)?'on':''}" aria-pressed="${sel.includes(x.f.id)}"><i style="background:${esc(x.f.color||'var(--kc-primary)')}"></i><span translate="no">${esc(x.f.name)}</span><small>${x.q.length}</small></button>`).join('')}</div>
      <div class="kca-rules"><div><b>${n}</b><small>questions</small></div><div><b>${n} min</b><small>de temps</small></div><div><b>${e.min}/20</b><small>pour réussir</small></div><div><b>${e.pen?'− 0,25':'0'}</b><small>par erreur</small></div></div>
      ${n<Math.min(e.n,10)?`<p class="kca-p warn"><span class="ms">info</span>Il faut au moins ${Math.min(e.n,10)} questions : choisis une matière de plus.</p>`:`<p class="kca-p">Comme un vrai examen : pas de correction pendant l’épreuve.${lv>=3?' Tes points faibles tombent plus souvent.':''} Si tu échoues, tu peux recommencer quand tu veux, avec d’autres questions.</p>`}`;
    bg.querySelector('[data-ok]').disabled=n<Math.min(e.n,10);};
  kcDlg({title:'Examen de passage',icon:'history_edu',sub:'Pour devenir : '+K.t[lv-1],body:'<div class="kca-ex"></div>',foot:'<button class="btn btn-g" data-x>Plus tard</button><button class="btn btn-p" data-ok><span class="ms">play_arrow</span>Commencer</button>',
    onOpen(bg){bg.classList.add('kca-dlg');draw(bg);bg.addEventListener('click',ev=>{const b=ev.target.closest('[data-f]');if(!b)return;const id=b.dataset.f;sel=sel.includes(id)?sel.filter(x=>x!==id):sel.concat(id);if(!sel.length)sel=[id];try{localStorage.setItem('kp_career_f',JSON.stringify(sel));}catch(x){}draw(bg);});},
    onOk(){const Q=pick(pool(),e.n,lv);setTimeout(()=>launch(Q,p,lv),190);}});
}
/* dès « diplômé », les questions ratées ou jamais vues sont tirées en priorité (sans être seules) */
function pick(pool,n,lv){const D=G('diffData',{})||{},k=lv>=5?1.6:lv>=3?1:.2;
  return pool.map(q=>{const d=D[q.id],er=d&&d.attempts?(d.errors||0)/d.attempts:.35;return{q,s:Math.random()+er*k+(d&&d.lastCorrect===false?.25*k:0)};}).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.q).sort(()=>Math.random()-.5);}
function launch(Q,p,lv){
  const e=EX[lv],K=P(p),name='Examen : '+K.t[lv-1],lim=Q.length*60;
  launchS(Q,name,false,false,false,false,true);const s=G('session',null);if(!s)return;
  s.exam={limit:lim,name};s.pen=e.pen;s.career={p,lv};
  try{localStorage.setItem('kp_exam_cur',JSON.stringify({k:Q.map(q=>q.id).join().slice(0,400),limit:lim,pen:e.pen,name,career:s.career}));}catch(x){}
  if(typeof renderQ==='function')renderQ();
}
function wrap(n,after,before){const o=W[n];if(typeof o!=='function')return;const f=function(){let b;try{if(before)b=before.apply(this,arguments);}catch(e){console.warn('[carrière]',n,e);}const r=o.apply(this,arguments);try{if(after)after(b,arguments);}catch(e){console.warn('[carrière]',n,e);}return r;};Object.keys(o).forEach(k=>{f[k]=o[k];});W[n]=f;}
wrap('resumeSession',c=>{const s=G('session',null);if(c&&s&&s.isAnnales&&!s.career&&s.qs.map(q=>q.id).join().slice(0,400)===c.k)s.career=c.career;},()=>{try{const x=JSON.parse(localStorage.getItem('kp_exam_cur')||'null');return x&&x.career?x:null;}catch(e){return null;}});
let REW=null;
wrap('showResults',()=>{
  const s=G('session',null);if(!s||!s.career||s.career.done)return;s.career.done=true;const {p,lv}=s.career,e=EX[lv],m=me(p),K=P(p);
  const n=s.qs.length,bad=(s.answers||[]).filter(x=>!x.correct&&!x.skipped).length,note=Math.max(0,Math.round((s.correct-bad*e.pen)/n*20*2)/2),win=note>=e.min;
  m.h.push({at:Date.now(),lv,note,n,ok:s.correct});m.h=m.h.slice(-40);
  if(win&&m.lv<lv)m.lv=lv;if(win)furnish(p);save(m);
  if(win&&typeof gamGrantBonus==='function')try{gamGrantBonus(40*lv);}catch(x){}
  if(typeof socialPushProfile==='function')try{socialPushProfile();}catch(x){}
  REW={p,lv,note,win};setTimeout(result,700);
});
function result(){const r=REW;REW=null;if(!r)return;const K=P(r.p),e=EX[r.lv],R=rooms(r.p).filter(x=>x.level===r.lv);
  if(r.win&&typeof gamConfetti==='function')try{gamConfetti();}catch(x){}
  const gear=[...new Set([].concat(...R.map(x=>x.gear)))].map(id=>ALLF_().get(id)).filter(Boolean).slice(0,6);
  kcDlg({title:r.win?'Promotion !':'Pas encore…',icon:r.win?'military_tech':'history_edu',sub:`Note : ${fr1(r.note)}/20 (il fallait ${e.min}/20)`,
    body:r.win?`<div class="kca-win" style="--c:${K.col}"><span class="kca-medal"><span class="ms">${K.ic}</span></span><h3>${esc(K.t[r.lv-1])}</h3><p>${r.lv===MAX?'Bravo, c’est toi le chef maintenant.':'Bravo, tu montes d’un échelon.'}</p>
        <div class="kca-un"><b>Ouvert dans « ${esc(K.place)} »</b>${R.map(x=>`<span><span class="ms">${x.icon}</span>${esc(x.name)}</span>`).join('')}${gear.map(g=>`<span class="g"><span class="ms">${g.icon}</span>${esc(g.name)}</span>`).join('')}${r.lv===3?'<span><span class="ms">local_fire_department</span>Cas difficiles</span>':r.lv===5?'<span><span class="ms">local_fire_department</span>Cas d’expert</span>':''}</div></div>`
      :`<p class="kca-p">Il te manque ${fr1(Math.max(.5,e.min-r.note))} point${e.min-r.note>=2?'s':''}. Relis les questions ratées dans les résultats, puis retente : l’examen change à chaque fois.</p>`,
    foot:r.win?'<button class="btn btn-g" data-x>Voir mes réponses</button><button class="btn btn-p" data-ok><span class="ms">meeting_room</span>Voir la nouvelle salle</button>':'<button class="btn btn-p" data-x>Voir mes réponses</button>',
    onOpen(bg){bg.classList.add('kca-dlg');},onOk(){if(r.win)goWork(R[0]);}});
}
function goWork(room){OLD=false;showScreen('house');if(room)setTimeout(()=>{const M=G('_houseMod',null);if(M&&M.focus)M.focus(room.x+room.w/2,room.z+room.d/2);},900);}

/* ───────── Recevoir un patient, un client, un élève… ───────── */
const FN=['Léa','Chloé','Inès','Camille','Sarah','Louise','Nadia','Yasmine','Lucas','Hugo','Adam','Karim','Théo','Yanis','Paul','Omar','Mehdi','Samuel','Moussa','Julien'],LN=['Martin','Bernard','Dubois','Petit','Durand','Leroy','Moreau','Simon','Garcia','Roux','Morel','Benali','Nguyen','Diallo','Rousseau','Haddad'];
const PET=['Rex','Nala','Simba','Luna','Oscar','Maya','Filou','Cannelle','Pixel','Olive'];
const SP_=['ours','chat','renard','lapin','panda','koala'];
let CQ=null;const easyLoad=()=>W.CityQuiz?Promise.resolve():CQ||(CQ=new Promise(r=>{const s=document.createElement('script');s.src='js/city-quiz.js?v=1';s.onload=s.onerror=()=>r();document.head.appendChild(s);}));
const SEEN=[];
function easy(p){try{const Z=W.CityQuiz&&W.CityQuiz.get(p),L=Z&&(Z.Q||Z.q||Z.quiz);return (L||[]).map(x=>Array.isArray(x)?{p:'',q:x[0],a:x.slice(1,-1),ex:x[x.length-1]}:{p:'',q:x.q,a:x.a||[x.ok].concat(x.ko||[]),ex:x.ex||x.x||''}).filter(x=>x.q&&x.a&&x.a.length>2);}catch(e){return [];}}
function own(){const L=[].concat(...subjects().map(s=>s.q));if(!L.length)return null;const q=pick(L,1,4)[0],c=G('courses',[]).find(c=>c.id===q.courseId);
  const w=q.answers.map((_,j)=>j).filter(j=>j!==q.correct&&String(q.answers[j]||'').trim());return {own:q.id,p:`a une question sur « ${String(c&&c.name||'ton cours').slice(0,60)} ».`,q:q.question,a:[q.correct].concat(shuf(w).slice(0,3)).map(j=>String(q.answers[j])),ex:q.expl||'',niv:0};}
function nextCase(p,lv){
  const K=P(p),H=K.c.filter(c=>c.niv<=lv),E=easy(p),r=Math.random();let c=null;
  if(r<.3)c=own();
  if(!c&&H.length&&(r<.75||!E.length)){const A=H.filter(x=>!SEEN.includes(x.q+x.p)),T=lv>=5?A.filter(x=>x.niv===5):[],B=T.length?T:A;c=B.length?B[rnd(B.length)]:null;}   /* tous vus : on passe aux autres sources plutôt que de répéter */
  if(!c&&E.length){const A=E.filter(x=>!SEEN.includes(x.q));c=A.length?A[rnd(A.length)]:E[rnd(E.length)];}
  if(!c)c=own();if(!c)return null;SEEN.push(c.q+(c.p||''));if(SEEN.length>30)SEEN.shift();return c;}
function openCase(){
  const p=prof(),m=me(p),K=P(p);
  easyLoad().then(()=>{
    const c=nextCase(p,m.lv);if(!c){notif('Aucun cas pour le moment : ajoute des QCM à tes matières','err');return;}
    const vet=p==='veto'&&!c.own,nm=vet?PET[rnd(PET.length)]:FN[rnd(FN.length)]+' '+LN[rnd(LN.length)],ch={species:SP_[rnd(SP_.length)],color:['#f2a65a','#8ecae6','#b8e0a0','#e5b8f4','#f7c59f'][rnd(5)],hat:null,face:null,outfit:null,mood:null};
    const M=G('_houseMod',null);if(M&&M.visitor&&document.body.dataset.screen==='house')try{M.visitor(Object.assign({},ch,gamNormChar(ch)),10.5,3.5);}catch(e){}
    const O=shuf(c.a.map((_,j)=>j)),LT='ABCD',star=c.niv>=5?3:c.niv>=3?2:1;let done=false;
    const D=kcDlg({title:nm,icon:K.ic,sub:c.own?'Question tirée de tes cours':star===3?'Cas d’expert':star===2?'Cas difficile':'Cas courant',
      body:`<div class="kca-case"><span class="kca-lvl l${star}">${'<span class="ms">star</span>'.repeat(star)}</span>${c.p?`<p translate="${c.own?'no':'yes'}"><b>${esc(nm.split(' ')[0])}</b> ${esc(c.p)}</p>`:`<p><b>${esc(nm.split(' ')[0])}</b> ${vet?'attend ton avis.':'te demande :'}</p>`}<h4${c.own?' translate="no"':''}>${esc(c.q)}</h4></div>
        <div class="kca-ans">${O.map((j,k)=>`<button type="button" data-a="${j}"><b>${LT[k]}</b><span${c.own?' translate="no"':''}>${esc(c.a[j])}</span></button>`).join('')}</div><div class="kca-fb" aria-live="polite"></div>`,
      foot:'<button class="btn btn-g" data-x>Terminer</button><button class="btn btn-p" data-nx style="display:none"><span class="ms">arrow_forward</span>Suivant</button>',
      onClose(){if(!NXT&&M&&M.visitor)try{M.visitor(null);}catch(e){}NXT=false;},
      onOpen(bg){bg.classList.add('kca-dlg');bg.addEventListener('click',e=>{
        if(e.target.closest('[data-nx]')){NXT=true;D.close();setTimeout(openCase,200);return;}
        const b=e.target.closest('[data-a]');if(!b||done)return;done=true;const ok=+b.dataset.a===0;
        bg.querySelectorAll('[data-a]').forEach(x=>{x.disabled=true;if(+x.dataset.a===0)x.classList.add('ok');else if(x===b)x.classList.add('ko');});
        const mm=me(p);mm.tot++;if(ok)mm.ok++;save(mm);
        if(c.own){try{recordAnswer(c.own,ok,5);saveAll();}catch(x){}}
        bg.querySelector('.kca-fb').innerHTML=`<div class="${ok?'ok':'ko'}"><b>${ok?['Bien vu !','Exact.','Très bon réflexe.'][rnd(3)]:'Pas cette fois.'}</b>${c.ex?' <span'+(c.own?' translate="no"':'')+'>'+esc(c.ex)+'</span>':''}</div>`;
        const n=bg.querySelector('[data-nx]');n.style.display='';n.focus();if(M&&M.say&&document.body.dataset.screen==='house')M.say(ok?'Bien joué !':'On le retiendra.');});}});
  });
}
let NXT=false;
/* pour « Ma ville » : les cas difficiles débloqués s'ajoutent à ceux des habitants (city-game.js, patCases) */
W.kcCareerCases=p=>{if(!KCW[p])return [];const lv=me(p).lv;return KCW[p].c.filter(c=>c.niv<=lv).map(c=>({age:[22,78],p:c.p,q:c.q,a:c.a,ex:c.ex,niv:c.niv,sp:c.sp||(p==='veto'?'chien':undefined),f:p==='sf'?1:undefined}));};
W.kcCareer={open:openCareer,exam:openExam,case:openCase,level:p=>me(p).lv,title:p=>P(p).t[me(p).lv-1],place:p=>P(p).place,go:goWork,_result(r){REW=r;result();},_launch:launch,_pick:pick};

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-kca]');if(!b)return;const k=b.dataset.kca,d=$('kc-dlg');
  const shut=()=>{const x=d&&d.querySelector('[data-x]');if(x)x.click();};
  if(k==='open')openCareer();else if(k==='case')openCase();
  else if(k==='exam'){shut();setTimeout(openExam,200);}
  else if(k==='prof'){shut();showScreen('manage');}
  else if(k==='old'){shut();OLD=true;renderHouse();}
  else if(k==='back'){OLD=false;renderHouse();}});
document.addEventListener('kc-prof',()=>{names();if(document.body.dataset.screen==='house'&&typeof renderHouse==='function')renderHouse();});
new MutationObserver(()=>{if(document.body.dataset.screen!=='house'&&OLD)OLD=false;}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
names();
})();
