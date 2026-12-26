/* ═════ v183 : fenêtre « Fréquentation et bugs » (responsable du site seulement) ═════
   Chargée à la demande (groupe 'mesure' de KLazy, index.html). Chiffres : admin_mesure() dans supabase/mesure.sql. */
(function(){
'use strict';
const D=document,K=window.kcLegalKit,esc=K.esc,nf=n=>Number(n||0).toLocaleString('fr-FR');
const st=D.createElement('style');st.textContent=`
.kfb{display:flex;flex-direction:column;gap:22px}.kfb h3{margin:0 0 10px;font-size:15.5px;font-weight:600}.kfb h3 small{margin-left:8px;font-weight:400;font-size:13px;color:var(--kc-ink-2)}
.kfb-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.kfb-k>div{padding:14px 16px;border-radius:14px;background:var(--kc-surface-2)}.kfb-k span{display:block;font-size:13px;color:var(--kc-ink-2)}.kfb-k b{display:block;margin:2px 0;font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:34px}.kfb-k small{font-size:12.5px;color:var(--kc-ink-2)}
.kfb-c{position:relative;padding:18px 0 22px 34px}.kfb-p{position:relative;display:flex;align-items:flex-end;height:150px;border-bottom:1px solid var(--kc-border)}.kfb-g{position:absolute;left:0;right:0;border-top:1px solid var(--kc-border)}.kfb-g em{position:absolute;right:100%;top:-9px;margin-right:8px;font-style:normal;font-size:12px;color:var(--kc-ink-2)}
.kfb-b{position:relative;flex:1;height:100%;display:flex;align-items:flex-end;justify-content:center;padding:0 1px;outline:0}.kfb-b i{display:block;width:100%;max-width:24px;min-height:0;border-radius:4px 4px 0 0;background:var(--kc-primary)}.kfb-b:is(:hover,:focus-visible) i{opacity:.72}
.kfb-b u{position:absolute;bottom:-20px;left:50%;transform:translateX(-50%);white-space:nowrap;text-decoration:none;font-size:12px;color:var(--kc-ink-2)}.kfb-b:first-of-type u{left:0;transform:none}.kfb-b:last-child u{left:auto;right:0;transform:none}
.kfb-t{position:absolute;z-index:3;bottom:100%;padding:8px 11px;border-radius:10px;background:var(--kc-ink);color:var(--kc-surface);font-size:13px;line-height:18px;white-space:nowrap;pointer-events:none;transform:translateX(-50%)}.kfb-t[hidden]{display:none}
.kfb-r{display:grid;grid-template-columns:minmax(120px,38%) 1fr 84px;align-items:center;gap:12px;min-height:30px;font-size:14px}.kfb-r>span:first-child{overflow-wrap:anywhere}.kfb-r>i{display:block;height:12px}.kfb-r>i>i{display:block;height:100%;min-width:2px;border-radius:0 4px 4px 0;background:var(--kc-primary)}.kfb-r>b{font-weight:600;text-align:right}.kfb-r>b small{font-weight:400;color:var(--kc-ink-2)}
.kfb-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:22px 32px}.kfb-n{margin:8px 0 0;font-size:13px;color:var(--kc-ink-2)}
.kfb-w{padding:12px 0;border-top:1px solid var(--kc-border)}.kfb-w.ok{opacity:.6}.kfb-w b{display:block;font-size:14px;font-weight:600;overflow-wrap:anywhere}.kfb-w small{display:block;margin:3px 0 0;font-size:13px;color:var(--kc-ink-2);overflow-wrap:anywhere}.kfb-w .klg-acts{margin-top:8px}
.kfb-tb{max-height:260px;overflow:auto;margin-top:10px}.kfb-tb table{width:100%;border-collapse:collapse;font-size:13px}.kfb-tb :is(td,th){padding:5px 8px;text-align:right;border-bottom:1px solid var(--kc-border)}.kfb-tb :is(td,th):first-child{text-align:left}.kfb summary{font-size:13px;color:var(--kc-ink-2);cursor:pointer}
@media(max-width:560px){.kfb-k{grid-template-columns:repeat(3,1fr)!important;gap:8px!important}.kfb-k>div{padding:12px!important}.kfb-k b{font-size:23px!important}#klg-mesw [data-kmcsv]{font-size:0;gap:0;padding:0 10px}.kfb-r{grid-template-columns:42% 1fr 70px;gap:8px}}`;D.head.appendChild(st);

const ET=[['arrive','Arrive sur le site'],['filiere','Choisit sa filière'],['quiz','Ouvre un QCM'],['reponse','Répond à une question'],['fin','Finit un QCM'],['cours','Ajoute un cours à lui'],['compte','Crée un compte'],['retour','Revient un autre jour']];
const NOM={appareil:{ordi:'Ordinateur',tel:'Téléphone',tablette:'Tablette'},source:{direct:'Direct ou lien privé',google:'Google',instagram:'Instagram',whatsapp:'WhatsApp',tiktok:'TikTok',snapchat:'Snapchat',facebook:'Facebook',youtube:'YouTube',discord:'Discord',reddit:'Reddit',x:'X',ia:'Une IA (ChatGPT…)',lien:'Lien suivi',autremoteur:'Autre moteur de recherche','autre-moteur':'Autre moteur de recherche','autre-site':'Autre site'},
  ecran:{home:'Accueil','modes-hub':'Réviser','matieres-hub':'Matières','matiere-options':'Matière',matiere:'Matière',course:'Cours',fiche:'Fiche','annales-hub':'Annales','pdf-hub':'Mes PDF',planning:'Mon planning',prompts:'Studio',annales:'Annales','qcm-hub':'QCM',quiz:'Un QCM',results:'Résultats',stats:'Statistiques',manage:'Paramètres et cours',city:'Ma ville',house:'Mon cabinet',agenda:'Agenda',social:'Amis',friends:'Amis',atelier:'Atelier IA',exo:'S’exercer','all-flashcards':'Flashcards',mindmap:'Cartes mentales','mindmap-editor':'Une carte mentale',profil:'Profil',outils:'Outils'},vitesse:{'0-1':'Moins de 1 s','1-2':'1 à 2 s','2-3':'2 à 3 s','3-5':'3 à 5 s','5+':'Plus de 5 s'}};
const LG={fr:'Français',es:'Espagnol',en:'Anglais',ca:'Catalan',pt:'Portugais',it:'Italien',de:'Allemand',nl:'Néerlandais',ro:'Roumain',pl:'Polonais',ar:'Arabe',tr:'Turc',uk:'Ukrainien',ru:'Russe',sv:'Suédois','zh-cn':'Chinois'};
const FI=()=>window.KC_PROFS||{};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d);};
const jj=s=>new Date(s+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const nice=m=>{if(m<=4)return 4;const p=Math.pow(10,Math.floor(Math.log10(m)));return [1,2,4,5,10].map(x=>x*p).find(x=>x>=m);};
let R=null,N=30;
const sum=(k,v,a,b)=>R.rows.reduce((s,r)=>s+(r[1]===k&&(v==null||r[2]===v)&&(!a||r[0]>=a)&&(!b||r[0]<=b)?r[3]:0),0);
function group(k,a){const m={};R.rows.forEach(r=>{if(r[1]===k&&r[0]>=a)m[r[2]]=(m[r[2]]||0)+r[3];});return Object.entries(m).sort((x,y)=>y[1]-x[1]);}
const bars=(L,max,pct)=>L.map(([n,v,t])=>`<div class="kfb-r"${t?` title="${esc(t)}"`:''}><span>${esc(n)}</span><i><i style="width:${max?v/max*100:0}%"></i></i><b>${nf(v)}${pct?` <small>${max?Math.round(v/max*100):0} %</small>`:''}</b></div>`).join('');
function days(){const L=[];for(let i=N-1;i>=0;i--){const d=add(R.today,-i);L.push([d,sum('visite','new',d,d),sum('visite','back',d,d)]);}return L;}
function chart(L){
  const top=nice(Math.max(1,...L.map(x=>x[1]+x[2]))),mid=[0,Math.floor(L.length/2),L.length-1];
  return `<div class="kfb-c"><div class="kfb-p"><div class="kfb-g" style="top:0"><em>${nf(top)}</em></div><div class="kfb-g" style="top:50%"><em>${nf(top/2)}</em></div>${L.map((x,i)=>`<div class="kfb-b" tabindex="0" data-t="${esc(jj(x[0]))}|${x[1]}|${x[2]}" aria-label="${esc(jj(x[0]))} : ${x[1]+x[2]} visiteurs"><i style="height:${(x[1]+x[2])/top*100}%"></i>${mid.includes(i)?`<u>${esc(jj(x[0]))}</u>`:''}</div>`).join('')}</div><div class="kfb-t" hidden></div></div>
  <details><summary>Voir en tableau</summary><div class="kfb-tb"><table><thead><tr><th>Jour</th><th>Nouveaux</th><th>Déjà venus</th><th>Total</th></tr></thead><tbody>${L.slice().reverse().map(x=>`<tr><td>${esc(jj(x[0]))}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[1]+x[2]}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function view(){
  const t=R.today,from=add(t,-N+1),wd=(new Date(t+'T12:00').getDay()+6)%7,mon=add(t,-wd),m1=t.slice(0,8)+'01',pm=add(m1,-1),pm1=pm.slice(0,8)+'01';
  if(!R.rows.length&&!R.bugs.length)return `<div class="klg-ok"><span class="ms">monitoring</span><b>Pas encore de chiffres</b><p>Le compteur est prêt. Les premières visites arrivent dès aujourd’hui. Tes propres visites ne sont pas comptées.</p></div>`;
  const L=days(),arr=ET.map(([k,n])=>[n,sum('etape',k,from)]),a0=arr[0][1],P=FI();
  let pire=null;for(let i=1;i<5;i++){const x=arr[i-1][1]-arr[i][1];if(a0>=10&&(!pire||x>pire[0]))pire=[x,arr[i-1][0],arr[i][0]];}
  const cat=(k,ti,f)=>{const g=group(k,from).slice(0,8);return g.length?`<section><h3>${ti}</h3>${bars(g.map(([v,n])=>[f(v),n]),g[0][1])}</section>`:'';};
  const bg=R.bugs.filter(b=>!b.done),old=R.bugs.filter(b=>b.done).slice(0,10);
  const bugH=b=>`<div class="kfb-w${b.done?' ok':''}"><b translate="no">${esc(b.msg)}</b><small>${nf(b.n)} fois · dernière fois le ${esc(new Date(b.last_at).toLocaleDateString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}${b.ecran?' · page « '+esc(NOM.ecran[b.ecran]||b.ecran)+' »':''} · ${esc(b.nav)}${b.version?' · version '+esc(b.version):''}</small><small translate="no">${esc(b.src)}</small>${b.done?'':`<div class="klg-acts"><button type="button" class="btn btn-g btn-sm" data-kmcp="${esc(b.id)}">Copier pour Claude</button><button type="button" class="btn btn-g btn-sm" data-kmok="${esc(b.id)}">C’est réparé</button></div>`}</div>`;
  return `<div class="kfb">
  <div class="kfb-k"><div><span>Aujourd’hui</span><b>${nf(sum('visite',null,t))}</b><small>${nf(sum('visite',null,add(t,-1),add(t,-1)))} hier</small></div>
  <div><span>Cette semaine</span><b>${nf(sum('sem',null,mon))}</b><small>${nf(sum('sem',null,add(mon,-7),add(mon,-1)))} la semaine dernière</small></div>
  <div><span>Ce mois-ci</span><b>${nf(sum('mois',null,m1))}</b><small>${nf(sum('mois',null,pm1,pm))} le mois dernier</small></div></div>
  <section><h3>Visiteurs par jour<small>nouveaux et déjà venus ensemble</small></h3>${chart(L)}</section>
  <section><h3>Où s’arrêtent les nouveaux<small>sur ${N} jours</small></h3>${bars(arr,a0,true)}${pire&&pire[0]>0?`<p class="kfb-n">Le plus grand décrochage : entre « ${esc(pire[1])} » et « ${esc(pire[2])} » (${nf(pire[0])} personnes).</p>`:''}</section>
  <section><h3>Bugs à regarder<small>${bg.length||'aucun'}</small></h3>${bg.map(bugH).join('')||'<p class="kfb-n">Rien n’a planté.</p>'}${old.length?`<details><summary>Réparés (${old.length})</summary>${old.map(bugH).join('')}</details>`:''}</section>
  <div class="kfb-2">${cat('filiere','Filières choisies',v=>(P[v]&&P[v].n)||v)}${cat('source','D’où viennent les nouveaux',v=>NOM.source[v]||v)}${cat('ecran','Pages ouvertes',v=>NOM.ecran[v]||v)}${cat('appareil','Appareils',v=>NOM.appareil[v]||v)}${cat('langue','Langues',v=>LG[v]||v)}${cat('vitesse','Temps avant l’affichage',v=>NOM.vitesse[v]||v)}</div>
  <p class="kfb-n">Un visiteur = un navigateur. Quelqu’un qui vient sur son téléphone et son ordinateur compte deux fois. Les personnes qui refusent le suivi ne sont pas comptées, toi non plus.${R.since?' Premiers chiffres : '+esc(jj(R.since))+'.':''}</p></div>`;
}
function csv(){const L=[['jour','nouveaux','deja_venus','total']].concat(days().map(x=>[x[0],x[1],x[2],x[1]+x[2]]));L.push([],['etape_nouveaux','nombre']);ET.forEach(([k,n])=>L.push([n,sum('etape',k,add(R.today,-N+1))]));
  const a=D.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+L.map(r=>r.join(';')).join('\n')],{type:'text/csv'}));a.download='city-work-frequentation-'+R.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
window.kcMesOpen=async function(){
  const b=K.box('klg-mesw','klg-docw',`<div class="klg-h"><div class="klg-tabs" role="tablist">${[[7,'7 jours'],[30,'30 jours'],[90,'3 mois'],[365,'1 an']].map(([n,t])=>`<button type="button" data-kmn="${n}">${t}</button>`).join('')}</div><button type="button" class="btn btn-g btn-sm" data-kmcsv hidden><span class="ms">download</span>Tableau</button>${K.X}</div><div class="klg-body"></div>`),y=b.querySelector('.klg-body');
  const load=async()=>{b.querySelectorAll('[data-kmn]').forEach(x=>x.classList.toggle('on',+x.dataset.kmn===N));y.innerHTML='<div class="lb-loading"><div class="house-spinner"></div></div>';
    try{R=await K.rpc('admin_mesure',{p_days:N});y.innerHTML=view();b.querySelector('[data-kmcsv]').hidden=!R.rows.length;}
    catch(e){y.innerHTML=`<div class="klg-ok"><span class="ms">monitoring</span><b>${e.missing?'Le compteur n’est pas encore branché':'Impossible de lire les chiffres'}</b><p>${e.missing?'Il faut lancer une fois le fichier supabase/mesure.sql dans Supabase (SQL Editor).':esc(e.message)}</p></div>`;}};
  const tip=e=>{const x=e.target.closest&&e.target.closest('.kfb-b'),t=y.querySelector('.kfb-t');if(!t)return;if(!x){t.hidden=true;return;}const [d,n,o]=x.dataset.t.split('|');t.innerHTML=`<b>${esc(d)} : ${nf(+n+ +o)}</b><br>${nf(n)} nouveaux, ${nf(o)} déjà venus`;t.hidden=false;
    const c=t.parentNode.getBoundingClientRect(),r=x.getBoundingClientRect(),w=t.offsetWidth/2;t.style.left=Math.max(w,Math.min(c.width-w,r.left+r.width/2-c.left))+'px';t.style.bottom='auto';t.style.top=-t.offsetHeight+12+'px';};
  y.addEventListener('mouseover',tip);y.addEventListener('focusin',tip);y.addEventListener('mouseleave',()=>{const t=y.querySelector('.kfb-t');if(t)t.hidden=true;});
  b.addEventListener('click',async e=>{const n=e.target.closest('[data-kmn]');if(n){N=+n.dataset.kmn;load();return;}if(e.target.closest('[data-kmcsv]')){csv();return;}
    const c=e.target.closest('[data-kmcp]');if(c){const g=R.bugs.find(x=>x.id===c.dataset.kmcp);try{await navigator.clipboard.writeText(`Bug sur City Work : ${g.msg}\nEndroit : ${g.src}\nPage : ${g.ecran} · ${g.nav} · version ${g.version} · ${g.n} fois`);c.textContent='Copié';}catch(x){}return;}
    const o=e.target.closest('[data-kmok]');if(o){o.disabled=true;try{await K.rpc('admin_bug_done',{p_id:o.dataset.kmok});if(window.kcMes){kcMes.bugs=Math.max(0,kcMes.bugs-1);D.dispatchEvent(new CustomEvent('kc-mes'));}load();}catch(x){o.disabled=false;if(window.showNotif)showNotif(x.message,'err');}}});
  load();
};
})();
