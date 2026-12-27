/* =========================================================
   kc-bilan.js — v216 (27 déc. 2026) : LE BILAN DE LA SEMAINE (note « Bilan du dimanche »).
   - Le dimanche (et le lundi s'il n'a pas été vu) : un bloc sur l'accueil (#k216-bi), jamais bloquant. kp_bilan = lundi de la dernière semaine vue ou masquée.
   - kcBilan(lundi?) : la fenêtre, ouvrable n'importe quel jour (bouton « Bilan » de Mon planning). Flèches = semaines d'avant.
   - Chiffres : journal des réponses kcAnDays() (kc-an.js : n réponses, k justes, s secondes, c par cours), dailyCounts pour le total,
     séances cochées kp_rp_log + séances à soi (KSEA) ; la suite : kcPlanDay(date) (kc-plan.js).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document;
function G(n,d){try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`,pad=n=>String(n).padStart(2,'0');
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const add=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return dk(d);},today=()=>dk(new Date());
const mon=s=>add(s,-((pd(s).getDay()+6)%7)),nf=n=>Number(n||0).toLocaleString('fr-FR'),pl=(n,a,b)=>nf(n)+' '+(n>1?(b||a+'s'):a);
const hm=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'');
const span=(a,b)=>{const x=pd(a),y=pd(b),M=d=>d.toLocaleDateString('fr-FR',{month:'long'});return x.getMonth()===y.getMonth()?`${x.getDate()} au ${y.getDate()} ${M(y)}`:`${x.getDate()} ${M(x)} au ${y.getDate()} ${M(y)}`;};

/* tout ce qu'on sait d'une période [a, a+n jours[ */
function sum(a,n){
  const A=W.kcAnDays?W.kcAnDays():{},DC=G('dailyCounts',{})||{},cs=new Map((G('courses',[])||[]).map(c=>[c.id,c])),o={q:0,n:0,k:0,s:0,act:0,days:[],f:{},sea:0};
  const L=J('kp_rp_log',{}),W1=new Set();
  for(let i=0;i<n;i++){const d=add(a,i);W1.add(d);let x=0;
    Object.values(A[d]||{}).forEach(v=>{o.n+=v.n||0;o.k+=v.k||0;o.s+=v.s||0;x+=v.n||0;Object.keys(v.c||{}).forEach(c=>{const fid=(cs.get(c)||{}).folderId;if(!fid)return;const f=o.f[fid]||(o.f[fid]=[0,0]);f[0]+=v.c[c][0];f[1]+=v.c[c][1];});});
    const t=Math.max(x,DC[d]||0);o.q+=t;if(t)o.act++;o.days.push({d,n:t});}
  Object.values(L).forEach(h=>h.forEach(z=>{if(W1.has(z.d))o.sea++;}));
  if(W.KSEA)W1.forEach(d=>W.KSEA.on(d).forEach(z=>{if(z.done)o.sea++;}));
  o.pct=o.n?Math.round(o.k/o.n*100):null;return o;
}
/* matières : réussite de la semaine comparée aux 4 semaines d'avant (10 réponses au moins de chaque côté) */
function subjects(w,m){
  const B=sum(add(m,-28),28),F=G('folders',[])||[];
  return Object.keys(w.f).map(id=>{const f=F.find(x=>x.id===id),a=w.f[id],b=B.f[id];if(!f||a[0]<5)return null;const p=Math.round(a[1]/a[0]*100);return {id,name:f.name,n:a[0],p,dv:b&&b[0]>=10&&a[0]>=10?p-Math.round(b[1]/b[0]*100):null};}).filter(Boolean).sort((x,y)=>y.n-x.n);
}
const delta=(a,b,u)=>{if(a==null||b==null||!b&&!a)return '';if(!u&&!b)return '<em>première fois</em>';const d=u?a-b:Math.round((a-b)/b*100);if(Math.abs(d)<(u?2:5))return '<em>comme la semaine d’avant</em>';
  return `<em class="${d>0?'up':'dn'}">${ic(d>0?'trending_up':'trending_down')}${d>0?'+':'−'}${Math.abs(d)} ${u?`point${Math.abs(d)>1?'s':''}`:'%'}</em>`;};
/* une phrase, d'après les vrais chiffres */
function line(w,p,cur,left){
  if(!w.q&&!w.sea)return cur&&left?'Rien de noté pour l’instant. Une petite séance suffit pour lancer la semaine.':'Une semaine sans révision, ça arrive. Regarde la suite et reprends par une séance courte.';
  if(!p.q)return `C’est reparti : ${pl(w.q,'question')} après une semaine calme.`;
  const d=(w.q-p.q)/p.q,g=w.pct!=null&&p.pct!=null?w.pct-p.pct:0;
  if(d>=.05&&g>=2)return 'Plus de questions et plus de bonnes réponses : belle semaine.';
  if(g>=2)return 'Moins de quantité, mais tu te trompes moins : tu retiens mieux.';
  if(d>=.05)return g<=-3?'Tu as beaucoup travaillé. Les bonnes réponses baissent un peu : revois tes erreurs avant d’avancer.':'Tu as fait plus que la semaine d’avant, continue.';
  if(w.act>=5)return `${w.act} jours actifs : la régularité, c’est ce qui paie le plus.`;
  return cur&&left?'La semaine n’est pas finie : il reste de quoi rattraper.':'Semaine plus légère. Un peu chaque jour vaut mieux qu’un gros bloc.';
}
function nextHTML(a){
  let any=0;const X=(W.kcPlanExams?W.kcPlanExams():[]).filter(e=>e.date),R=[];
  for(let i=0;i<7;i++){const d=add(a,i),p=W.kcPlanDay?W.kcPlanDay(d):{todo:[],min:0,sea:[]},ex=X.filter(e=>e.date===d),by=new Map();
    p.todo.forEach(t=>{const k=t.x.ex.id,o=by.get(k)||{n:t.x.ex.name,c:t.x.col,q:0};o.q++;by.set(k,o);});
    const m=p.min+p.sea.reduce((s,o)=>s+(+o.x.min||0),0),n=p.todo.length+p.sea.length;if(n||ex.length)any=1;
    R.push(`<li><b>${pd(d).toLocaleDateString('fr-FR',{weekday:'long'}).replace(/^./,c=>c.toUpperCase())} ${pd(d).getDate()}</b><span>${ex.map(e=>`<strong>${ic('school')}Examen : <span translate="no">${esc(e.name)}</span></strong>`).join('')}${[...by.values()].map(o=>`<i style="--c:${esc(o.c)}"><span translate="no">${esc(o.n)}</span> ${o.q}</i>`).join('')}${p.sea.map(o=>`<i>${ic(o.x.ic||'event')}<span translate="no">${esc(W.KSEA.title(o))}</span></i>`).join('')}${n||ex.length?'':'<small>Libre</small>'}</span><em>${m?hm(m):''}</em></li>`);}
  return any?`<ul class="k216-nx">${R.join('')}</ul>`:`<p class="k216-no">Rien de prévu. Donne la date de ton prochain examen : le site répartit tout seul ce qu’il faut voir chaque jour.</p>`;
}
function body(m){
  const t=today(),end=add(m,6),cur=t<=end,len=cur?Math.round((pd(t)-pd(m))/864e5)+1:7,w=sum(m,7),p=sum(add(m,-7),len),S=subjects(w,m),g=G('dailyGoal',10)||10;
  const mx=Math.max(g*1.15,...w.days.map(x=>x.n),1),up=S.filter(x=>x.dv>=3).sort((a,b)=>b.dv-a.dv)[0],lo=S.filter(x=>x.p<70).sort((a,b)=>a.p-b.p)[0],na=cur?(pd(t).getDay()===0?add(t,1):add(t,1)):add(end,1)>t?add(end,1):t;
  const sun=cur&&pd(t).getDay()===0,fig=(v,l,d)=>`<div><b>${v}</b><span>${l}</span>${d||''}</div>`;
  return `<div class="k216-b"><p class="k216-ln">${line(w,p,cur,!sun)}</p>
    <div class="k216-fg">${fig(nf(w.q),w.q>1?'questions':'question',delta(w.q,p.q))}${fig(w.pct==null?'–':w.pct+' %','bonnes réponses',delta(w.pct,p.pct,1))}${fig(w.s>=60?hm(Math.round(w.s/60)):'–','de révision',w.s>=60&&p.s>=60?delta(w.s,p.s):'')}${fig(w.act+' / '+(cur?len:7),w.act>1?'jours actifs':'jour actif',w.sea?`<em>${pl(w.sea,'séance')} du planning</em>`:'')}</div>
    <div class="k216-br" role="img" aria-label="Questions par jour : ${w.days.map(x=>x.n).join(', ')}"><i class="g" style="bottom:calc(22px + (100% - 44px)*${(g/mx).toFixed(3)})"><span>objectif ${nf(g)}</span></i>${w.days.map((x,i)=>`<div class="${x.d===t?'now':x.d>t?'ft':''}${x.n>=g?' ok':''}"><small>${x.n?nf(x.n):''}</small><b style="height:${x.n?Math.max(3,x.n/mx*100).toFixed(1):0}%"></b><span>${['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'][i]}</span></div>`).join('')}</div>
    ${S.length?`<h3>Par matière</h3><ul class="k216-sb">${S.slice(0,6).map(x=>`<li><b translate="no">${esc(x.name)}</b><span class="k216-tk"><i style="width:${x.p}%;background:var(${x.p<50?'--c-rose':x.p<70?'--c-amber':'--c-green'})"></i></span><strong>${x.p} %</strong><small>${pl(x.n,'réponse')}${x.dv==null||Math.abs(x.dv)<2?'':` · ${x.dv>0?'+':'−'}${Math.abs(x.dv)} point${Math.abs(x.dv)>1?'s':''} par rapport au mois d’avant`}</small></li>`).join('')}</ul>`:''}
    ${up||lo?`<div class="k216-tp">${up?`<p>${ic('trending_up')}<span>Plus gros progrès : <b translate="no">${esc(up.name)}</b>.</span></p>`:''}${lo?`<p>${ic('my_location')}<span>À reprendre en premier : <b translate="no">${esc(lo.name)}</b>, ${lo.p} % de bonnes réponses.</span><button type="button" class="btn btn-g btn-sm" data-rv="${esc(lo.id)}">Réviser</button></p>`:''}</div>`:''}
    ${cur||add(end,1)===mon(t)?`<h3>${sun||!cur?(cur?'La semaine prochaine':'Cette semaine'):'Les 7 prochains jours'}</h3>${nextHTML(na)}`:''}</div>`;
}
W.kcBilan=function(m0){
  const t=today(),M=mon(t);let m=m0||M;try{localStorage.setItem('kp_bilan',JSON.stringify(m));}catch(e){}
  const sub=()=>`Semaine du ${span(m,add(m,6))}`;
  W.kcDlg({title:'Bilan de la semaine',sub:sub(),icon:'insights',
    body:`<div class="k216-bw">${body(m)}</div>`,foot:`<div class="k216-nv"><button type="button" class="k178-ib" data-wk="-1" aria-label="Semaine d’avant">${ic('chevron_left')}</button><button type="button" class="k178-ib" data-wk="1" aria-label="Semaine d’après">${ic('chevron_right')}</button></div><button class="btn btn-g" data-x>Fermer</button><button type="button" class="btn btn-p" data-pln>Mon planning</button>`,
    onOpen(bg){bg.classList.add('kp5-dlg','k216-dlg');const R=bg.querySelector('.k216-bw'),nx=bg.querySelector('[data-wk="1"]'),pv=bg.querySelector('[data-wk="-1"]'),st=()=>{nx.disabled=m>=M;pv.disabled=m<=add(M,-7*52);};st();
      bg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const end=()=>bg.querySelector('[data-x]').click();
        if(b.dataset.wk){m=add(m,7*b.dataset.wk);R.innerHTML=body(m);const s=[...bg.querySelectorAll('.kc-dlg small,.kc-dlg p')].find(x=>/^Semaine du/.test(x.textContent));if(s)s.textContent=sub();st();}
        else if(b.dataset.pln!=null){end();setTimeout(()=>{if(D.body.dataset.screen!=='planning')W.kcPlanOpen();},120);}
        else if(b.dataset.rv){end();setTimeout(()=>{if(typeof W.startMById==='function')W.startMById(b.dataset.rv);},120);}});},
    onClose(){card();}});
};
/* ───────── bloc de l'accueil ───────── */
function card(){
  const g=D.getElementById('kh-grid');if(!g)return;const t=today(),wd=pd(t).getDay(),m=wd===1?add(t,-7):mon(t),seen=J('kp_bilan','');let el=D.getElementById('k216-bi');
  const off=()=>{if(el)el.remove();};if(wd!==0&&wd!==1||J('kp_bilan_no','')===m||wd===1&&seen===m)return off();
  const w=sum(m,7),p=sum(add(m,-7),7),nx=wd===0?add(t,1):t;let min=0,n=0;for(let i=0;i<7;i++){const d=W.kcPlanDay?W.kcPlanDay(add(nx,i)):null;if(d){min+=d.min+d.sea.reduce((s,o)=>s+(+o.x.min||0),0);n+=d.todo.length+d.sea.length;}}
  if(!w.q&&!w.sea&&!n)return off();
  const h=`<span class="k216-is">${ic('insights')}</span><div><h2>Ton bilan de la semaine</h2><p>${w.q?`${pl(w.q,'question')}${w.pct==null?'':`, ${w.pct} % de bonnes réponses`}${p.q&&w.q>p.q*1.05?`, ${Math.round((w.q-p.q)/p.q*100)} % de plus que la semaine d’avant`:''}.`:'Une semaine calme.'}${n?` ${wd===0?'La semaine prochaine':'Cette semaine'} : ${pl(n,'séance')}, ≈ ${hm(min)}.`:''}</p></div><button type="button" class="btn btn-p" data-go>Voir mon bilan</button><button type="button" class="k216-bx" data-no aria-label="Masquer le bilan" title="Masquer">${ic('close')}</button>`;
  if(!el){el=D.createElement('section');el.id='k216-bi';el.className='k216-bi';g.parentNode.insertBefore(el,g);el.addEventListener('click',e=>{if(e.target.closest('[data-no]')){try{localStorage.setItem('kp_bilan_no',JSON.stringify(el.dataset.m));}catch(x){}el.remove();}else if(e.target.closest('[data-go]'))W.kcBilan(el.dataset.m);});}
  el.dataset.m=m;if(el._h!==h){el._h=h;el.innerHTML=h;}
}
const r0=W.renderHome;if(typeof r0==='function')W.renderHome=function(){const r=r0.apply(this,arguments);try{card();}catch(e){console.warn('[bilan]',e);}return r;};
setTimeout(()=>{try{card();}catch(e){}},2600);
})();
