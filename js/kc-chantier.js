/* =========================================================
   kc-chantier.js — v192 (24 déc. 2026) : LE GRAND CHANTIER DE LA PROMO
   Un monument commun qui monte avec les bonnes réponses de toute la promo (7 états, 16 filières).
   - Sans compte ou sans promo : chantier « solo » (paliers plus petits), compté depuis la première ouverture (kp_cht {base}).
   - Avec une promo : supabase/liens.sql (chantier_create / join / leave / get / peek) ; dernière réponse du serveur gardée dans kp_cht_m (propre à l'appareil).
   - Lien d'invitation : ?c=<code à 6 caractères>.
   window.kcChantier() ouvre la page ; .info() → {prof,stage,total,next,prev,pct,solo,name,members} ; .card() = bloc du panneau de la ville ; .strip() = bandeau d'Amis.
   Événement « kc-chantier » (detail.up = un palier passé). Dessin 3D : city-chantier.js. Images : img/chantier/<filière>-<état>.webp.
   Styles : kc-chantier.css (.kgc-*)
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}};
const SS=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const note=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const nb=n=>Math.round(n||0).toLocaleString('fr-FR');

const NAMES=['Le terrain','Les fondations','Les premiers murs','La silhouette','Les décors','La touche finale','Achevé'];
const PROMO=[0,50,300,1000,2500,5000,10000],SOLO=[0,30,150,500,1200,2500,5000];
const M={kine:['La Grande Colonne','Une colonne vertébrale qui grimpe jusqu’à un athlète doré.','#2f7de1'],med:['Le Bâton d’Asclépios','Un serpent géant enroulé autour de son bâton ailé.','#e0364f'],dent:['La Dent d’Or','Une molaire de six étages, sa brosse et sa couronne.','#19b5c9'],
  veto:['La Pyramide des amis','Un éléphant, un cheval, un chien, un chat et un oiseau d’or.','#f08a24'],inf:['Le Cœur dans les mains','Deux mains qui portent un cœur ailé et son battement.','#f2557f'],pharma:['Le Grand Mortier','Un mortier de marbre, ses plantes et un serpent d’or.','#17a862'],
  sf:['Le Berceau de lune','Un croissant de lune, un berceau et une cigogne.','#8a6cf0'],psy:['L’Arbre des pensées','Un visage d’où pousse un arbre en fleurs.','#c04fd6'],droit:['Le Palais de la Justice','Un temple, sa coupole et une balance géante.','#22418f'],
  prepa:['L’Ascension','Un escalier sans fin qui monte jusqu’à l’étoile.','#e8552b'],eco:['La Courbe d’Or','Des tours de verre et une flèche qui s’envole.','#1aa67d'],lettres:['La Tour des livres','Onze livres empilés, une page ouverte et une plume d’or.','#a4362c'],
  sciences:['L’Atome et l’Hélice','Une double hélice d’ADN couronnée d’un atome.','#4457e8'],info:['Le Grand Cube','Un cube de lumière posé sur son processeur.','#0fa3e0'],lycee:['La Fusée-crayon','Un crayon géant prêt à décoller, diplôme en tête.','#f2b01c'],autre:['Le Phare du savoir','Un phare qui éclaire toute la ville.','#e23c4c']};
const mon=p=>M[p]||M.autre,img=(p,s)=>`img/chantier/${M[p]?p:'autre'}-${s}.webp`;
const myProf=()=>{let p='';try{p=(localStorage.getItem('kp_prof')||'').replace(/"/g,'');}catch(e){}return M[p]?p:'kine';};
const okTot=()=>{try{return +stats.totalCorrect||0;}catch(e){return 0;}};

/* ───────── avancement ───────── */
let SV=LS('kp_cht_m',null);                      /* dernière réponse du serveur */
function base(){const o=LS('kp_cht',null);if(o&&typeof o.base==='number')return Math.min(o.base,okTot());return null;}
function calc(total,prof,solo,x){const T=solo?SOLO:PROMO;let s=0;for(let i=0;i<7;i++)if(total>=T[i])s=i;const top=T[6],star=s>5?Math.floor((total-top)/top):0,prev=s>5?top*(1+star):T[s],next=s>5?top*(2+star):T[s+1];
  return Object.assign({prof,stage:s,total,prev,next,star,pct:Math.max(0,Math.min(1,(total-prev)/(next-prev))),solo,T},x);}
function info(){if(SV&&SV.id)return calc(SV.total||0,SV.prof,false,{name:SV.name,code:SV.code,members:SV.members||[]});const b=base();return calc(b==null?0:Math.max(0,okTot()-b),myProf(),true,{name:'',members:[]});}
let last=null;
function ping(){const I=info(),k=(I.solo?'s':SV.id)+I.prof,seen=LS('kp_cht_seen_m',{})||{},was=seen[k],up=was!=null&&I.stage>was;
  if(was!==I.stage){seen[k]=I.stage;SS('kp_cht_seen_m',seen);}
  const key=k+I.stage;if(last!==key){last=key;D.dispatchEvent(new CustomEvent('kc-chantier',{detail:{up}}));}
  if(up)note(`Le Grand chantier passe à l’étape « ${NAMES[I.stage]} » !`);
  const s=$('kgc-soc');if(s)s.innerHTML=strip();if(O&&!O._land)paint();}
const canSrv=()=>!!(W.kcLienLogged&&W.kcLienLogged());
let tP=0,busy=null;
function pull(force){if(!canSrv())return Promise.resolve();if(busy)return busy;if(!force&&Date.now()-tP<240000)return Promise.resolve();tP=Date.now();
  return busy=W.kcLienRpc('chantier_get').then(j=>{SV=j&&j.id?j:null;SS('kp_cht_m',SV);ping();}).catch(()=>{}).finally(()=>{busy=null;});}

/* ───────── blocs repris ailleurs ───────── */
const bar=I=>`<div class="kgc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(I.pct*100)}"><i style="width:${Math.max(2,I.pct*100)}%"></i></div>`;
const left=I=>I.stage>5?`Encore ${nb(I.next-I.total)} pour la ${I.star+1}<sup>${I.star?'e':'re'}</sup> étoile`:`Encore ${nb(I.next-I.total)} pour « ${NAMES[I.stage+1]} »`;
function strip(){const I=info(),m=mon(I.prof);return `<button class="kgc-strip" style="--kg:${m[2]}" onclick="kcChantier()"><span class="kgc-sky"><img src="${img(I.prof,I.stage)}" alt="" width="104" height="104"></span><span class="kgc-st"><b>${I.solo?'Le Grand chantier de ta promo':`<span translate="no">${esc(I.name)}</span>`}</b><small>${I.solo&&!I.total?'Construisez un monument à plusieurs : chaque bonne réponse compte.':`${nb(I.total)} bonnes réponses, étape « ${NAMES[I.stage]} »`}</small>${bar(I)}</span><span class="ms">chevron_right</span></button>`;}
function card(){const I=info(),m=mon(I.prof);return `<div class="kgc-city" style="--kg:${m[2]}"><p>${I.solo?'Ton chantier':`<b translate="no">${esc(I.name)}</b>, ${I.members.length} membre${I.members.length>1?'s':''}`} · étape « ${NAMES[I.stage]} »</p>${bar(I)}<p>${nb(I.total)} bonnes réponses. ${left(I)}.</p></div><button class="cty-btn" onclick="kcChantier()"><span class="ms">groups</span>${I.solo?'Inviter ma promo':'Voir la promo'}</button>`;}

/* ───────── la page ───────── */
let O=null,V=null;                               /* O = fenêtre, V = état regardé */
function close(){if(!O)return;D.removeEventListener('keydown',key,true);D.documentElement.classList.remove('kgc-on');O.remove();O=null;if(back&&back.focus)try{back.focus();}catch(e){}}
function key(e){if(!O||$('kc-dlg')||D.querySelector('.modal.open'))return;if(e.key==='Escape'){e.stopPropagation();close();}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){V=Math.max(0,Math.min(6,(V==null?info().stage:V)+(e.key==='ArrowRight'?1:-1)));paint();e.preventDefault();}}
let back=null;
function shell(){if(O)return;back=D.activeElement;O=D.createElement('div');O.id='kgc';O.className='kgc';O.setAttribute('role','dialog');O.setAttribute('aria-modal','true');O.setAttribute('aria-label','Le Grand chantier');O.addEventListener('click',click);D.body.appendChild(O);D.documentElement.classList.add('kgc-on');D.addEventListener('keydown',key,true);}
function open(){shell();V=null;paint();pull(true);}
function gal(p,cur,T){return `<ol class="kgc-g" aria-label="Les sept visages du monument">${NAMES.map((n,i)=>`<li><button data-g="${i}" class="${i===(V==null?cur:V)?'on ':''}${i>cur?'no':''}" aria-pressed="${i===(V==null?cur:V)}"><img src="${img(p,i)}" alt="" width="120" height="120" loading="lazy"><b>${n}</b><small>${i>cur?nb(T[i]):i===cur?'Vous y êtes':'Fait'}</small></button></li>`).join('')}</ol>`;}
const av=m=>{try{return gamAvatarSVG(m.avatar||{},40);}catch(e){return '<span class="ms">person</span>';}};
function paint(){if(!O)return;O._land=0;const I=info(),m=mon(I.prof),v=V==null?I.stage:V,b0=O.querySelector('.kgc-b'),sc=b0?b0.scrollTop:0,gs=O.querySelector('.kgc-g'),gx=gs?gs.scrollLeft:null;
  O.style.setProperty('--kg',m[2]);const who=I.solo?'':`<section class="kgc-m"><h2>La promo <span>${I.members.length}</span></h2><ol translate="no">${I.members.slice(0,80).map((q,i)=>`<li class="${q.me?'me':''}"><em>${i+1}</em><span class="kgc-av">${av(q)}</span><b>${esc(q.name)}${q.me?' (toi)':''}</b><small>${q.week?`+${nb(q.week)} cette semaine`:''}</small><strong>${nb(q.n)}</strong></li>`).join('')}</ol></section>`;
  O.innerHTML=`<div class="kgc-c"><header><div><h1>${m[0]}</h1><p>${I.solo?m[1]:`<b translate="no">${esc(I.name)}</b>`}</p></div><button class="kgc-x" data-a="x" aria-label="Fermer"><span class="ms">close</span></button></header>
  <div class="kgc-b"><div class="kgc-top"><figure class="kgc-h s${v}"><img src="${img(I.prof,v)}" alt="${esc(m[0])}, étape ${v} : ${NAMES[v]}" width="560" height="560"><figcaption><b>${NAMES[v]}</b>${v===I.stage?(I.star?` · ${'★'.repeat(Math.min(5,I.star))}`:''):v>I.stage?` · à partir de ${nb(I.T[v])}`:' · déjà fait'}</figcaption></figure>
    <div class="kgc-i"><p class="kgc-n"><strong>${nb(I.total)}</strong> bonne${I.total>1?'s':''} réponse${I.total>1?'s':''} posée${I.total>1?'s':''} ${I.solo?'par toi':'ensemble'}</p>${bar(I)}<p class="kgc-l">${left(I)}</p>
    ${I.solo?`<div class="kgc-p"><h2>Construisez-le à plusieurs</h2><p>Un seul chantier pour toute la promo : chaque QCM juste de chacun pose une pierre.</p><div><button class="btn btn-p" data-a="new"><span class="ms">add</span>Créer le chantier</button><button class="btn btn-g" data-a="code">J’ai un code</button></div></div>`
      :`<div class="kgc-p"><h2>Inviter</h2><p>Le code du chantier : <b class="kgc-code" translate="no">${esc(I.code)}</b></p><div><button class="btn btn-p" data-a="inv"><span class="ms">person_add</span>Inviter ma promo</button><button class="btn btn-g" data-a="cp"><span class="ms">link</span>Copier le lien</button></div></div>`}
    <button class="kgc-ct" data-a="city"><span class="ms">location_city</span>Voir le monument dans ma ville</button></div></div>
  ${gal(I.prof,I.stage,I.T)}${who}${I.solo?'':'<p class="kgc-q"><button data-a="bye">Quitter ce chantier</button></p>'}</div></div>`;
  O.querySelector('.kgc-b').scrollTop=sc;const g=O.querySelector('.kgc-g'),on=g.querySelector('.on');if(gx!=null)g.scrollLeft=gx;else if(on)g.scrollLeft=on.parentNode.offsetLeft-g.clientWidth/2+60;}
const link=c=>(/^https?:$/.test(location.protocol)&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?location.origin+location.pathname.replace(/index\.html$/,''):'https://city-work-app.github.io/')+'?c='+c;
const MSG={not_found:'Ce code ne correspond à aucun chantier.',chantier_full:'Ce chantier est complet : 80 personnes au maximum.',not_authenticated:'Connecte-toi d’abord.'};
const bad=e=>{const t=String(e&&e.message||e);for(const k in MSG)if(t.includes(k))return MSG[k];return e&&e.missing?'Le Grand chantier à plusieurs n’est pas encore activé sur le serveur.':t;};
async function acc(why,then){if(canSrv())return true;if(await kcConfirm(why+' Il est gratuit.',{title:'Il faut un compte',ok:'Me connecter ou créer un compte',icon:'groups',danger:false})){if(then)SS('kp_cht_pend_m',Object.assign({t:Date.now()},then));if(typeof socialOpenAuth==='function')socialOpenAuth('signup');}return false;}
function taken(j){SV=j;tP=Date.now();SS('kp_cht_m',j);const s=LS('kp_cht_seen_m',{})||{};s[j.id+j.prof]=calc(j.total||0,j.prof,false).stage;SS('kp_cht_seen_m',s);V=null;shell();O._land=0;ping();}
function make(){acc('Un compte permet d’additionner les réponses de chacun.',{a:'new'}).then(ok=>{if(!ok)return;const P=W.KC_PROFS||{},p=myProf();let sch='';try{sch=[localStorage.getItem('kp_promo'),localStorage.getItem('kp_school')].map(x=>(x||'').replace(/"/g,'')).filter(Boolean).join(' ');}catch(e){}
  kcDlg({title:'Le chantier de ta promo',sub:'Tu pourras inviter tout le monde avec un lien.',icon:'flag',body:`<label class="kgc-f"><span>Nom</span><input class="fi" id="kgc-nm" maxlength="40" placeholder="Kiné L3 Bordeaux" value="${esc(sch)}" translate="no"></label><label class="kgc-f"><span>Monument</span><select class="fi" id="kgc-pf">${Object.keys(M).map(k=>`<option value="${k}"${k===p?' selected':''}>${esc(M[k][0])} (${esc((P[k]||{}).n||k)})</option>`).join('')}</select></label><div class="kgc-pv"><img id="kgc-pi" src="${img(p,6)}" alt="" width="220" height="220"></div>${SV&&SV.id?'<p>Tu quitteras ton chantier actuel. Tes réponses y restent.</p>':''}`,foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Créer</button>',
    onOpen:b=>{b.classList.add('kgc-dlg');b.querySelector('#kgc-pf').onchange=e=>{b.querySelector('#kgc-pi').src=img(e.target.value,6);};setTimeout(()=>b.querySelector('#kgc-nm').focus(),60);},
    onOk:b=>{const n=b.querySelector('#kgc-nm').value.trim(),f=b.querySelector('#kgc-pf').value;if(!n){note('Donne un nom à ton chantier.','err');b.querySelector('#kgc-nm').focus();return false;}W.kcLienRpc('chantier_create',{p_name:n,p_prof:f}).then(j=>{taken(j);note('Le chantier est ouvert. Invite ta promo !');}).catch(e=>note(bad(e),'err'));}});});}
async function code(){const c=await kcPrompt('Écris le code à 6 caractères donné par ta promo.','',{title:'Rejoindre un chantier',ok:'Rejoindre',placeholder:'ABC234'});if(c)land(c.trim().toUpperCase().replace(/^.*[?&]C=/,'').replace(/[^A-Z0-9]/g,'').slice(0,6));}
async function join(c){if(!await acc('Un compte permet de compter tes réponses dans le chantier.',{a:'join',c}))return;if(SV&&SV.id&&SV.code!==c&&!await kcConfirm(`Tu quitteras « ${SV.name} ». Tes réponses y restent, et tu recommences à zéro dans le nouveau chantier.`,{title:'Changer de chantier ?',ok:'Changer',icon:'flag',danger:false}))return;
  try{const j=await W.kcLienRpc('chantier_join',{p_code:c});taken(j);note(`Bienvenue sur le chantier « ${j.name} » !`);}catch(e){note(bad(e),'err');}}
/* page d'invitation (?c=CODE) */
async function land(c){if(!c)return;shell();O._land=1;O.innerHTML='<div class="kgc-c kgc-la"><p class="kgc-w"><span class="ms">hourglass_empty</span>Le chantier arrive…</p></div>';let j;
  try{j=await W.kcLienRpc('chantier_peek',{p_code:c});if(!j||!j.id)throw new Error('not_found');}catch(e){if(!O)return;O.innerHTML=`<div class="kgc-c kgc-la"><button class="kgc-x" data-a="x" aria-label="Fermer"><span class="ms">close</span></button><h1>Chantier introuvable</h1><p>${esc(bad(e))}</p><button class="btn btn-p" data-a="home">Voir le Grand chantier</button></div>`;return;}
  if(SV&&SV.id===j.id){V=null;paint();pull(true);return;}if(!O)return;const I=calc(j.total||0,j.prof,false),m=mon(j.prof),n=j.count||0;O.style.setProperty('--kg',m[2]);
  O.innerHTML=`<div class="kgc-c kgc-la"><button class="kgc-x" data-a="x" aria-label="Fermer"><span class="ms">close</span></button><figure class="kgc-h"><img src="${img(j.prof,I.stage)}" alt="${esc(m[0])}, étape ${NAMES[I.stage]}" width="560" height="560"></figure><h1><span translate="no">${esc(j.name)}</span> construit ${m[0].replace(/^La /,'la ').replace(/^Le /,'le ').replace(/^L’/,'l’')}</h1><p>${n} étudiant${n>1?'s':''}, ${nb(j.total)} bonnes réponses. ${left(I)}. Chaque question que tu réussis en révisant pose une pierre de plus.</p>${bar(I)}<button class="btn btn-p kgc-go" data-j="${esc(j.code)}"><span class="ms">flag</span>Rejoindre le chantier</button><p class="kgc-s">City Work est un site de révision gratuit : QCM, flashcards, cours, annales, et une ville à construire.</p></div>`;}
async function click(e){if(e.target===O){close();return;}const g=e.target.closest('[data-g]');if(g){V=+g.dataset.g;paint();const h=O.querySelector('.kgc-b');h.scrollTo({top:0,behavior:'smooth'});return;}const j=e.target.closest('[data-j]');if(j){join(j.dataset.j);return;}const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='x')close();else if(a==='home'){V=null;paint();pull(true);}else if(a==='new')make();else if(a==='code')code();
  else if(a==='cp'){try{await navigator.clipboard.writeText(link(SV.code));note('Lien copié.');}catch(x){kcPrompt('Copie ce lien :',link(SV.code),{title:'Lien d’invitation'});}}
  else if(a==='inv'){const t=`On construit « ${SV.name} » ensemble sur City Work : chaque bonne réponse fait monter le monument de la promo. Rejoins-nous :`;if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({title:'Le Grand chantier',text:t,url:link(SV.code)}).catch(()=>{});return;}
    const u=link(SV.code),q=encodeURIComponent;kcDlg({title:'Inviter ma promo',sub:'Le lien marche aussi pour ceux qui n’ont pas encore de compte.',icon:'person_add',foot:false,body:`<div class="kln-u"><input class="fi" readonly value="${esc(u)}" aria-label="Lien d’invitation" translate="no"><button class="btn btn-p" data-c><span class="ms">content_copy</span>Copier</button></div><div class="kln-sh"><a class="btn btn-g" target="_blank" rel="noopener" href="https://wa.me/?text=${q(t+' '+u)}">WhatsApp</a><a class="btn btn-g" href="mailto:?subject=${q('Le chantier de la promo')}&body=${q(t+'\n'+u)}">E-mail</a></div><p>Code à donner à l’oral : <b class="kgc-code" translate="no">${esc(SV.code)}</b></p>`,onOpen:d=>{d.classList.add('kgc-dlg');d.querySelector('input').onfocus=x=>x.target.select();d.querySelector('[data-c]').onclick=()=>navigator.clipboard.writeText(u).then(()=>note('Lien copié.'),()=>d.querySelector('input').select());}});}
  else if(a==='bye'){if(await kcConfirm('Les pierres que tu as posées restent. Si tu reviens, ton compteur repart de zéro.',{title:`Quitter « ${SV.name} » ?`,ok:'Quitter',icon:'logout'}))try{await W.kcLienRpc('chantier_leave');SV=null;SS('kp_cht_m',null);V=null;last=null;ping();note('Tu as quitté le chantier.');}catch(x){note(bad(x),'err');}}
  else if(a==='city'){close();if(typeof showScreen==='function')showScreen('city');for(let i=0;i<80;i++){if(W.KineCityReady){try{(await W.KineCityReady).chantier();}catch(x){}break;}await new Promise(r=>setTimeout(r,150));}}}

W.kcChantier=open;Object.assign(open,{info,card,strip,land,close,pull,names:NAMES,title:p=>mon(p)[0],img,mon,isOpen:()=>!!O,_set:j=>{SV=j;ping();}});

/* ───────── démarrage ───────── */
D.addEventListener('kc-prof',()=>{last=null;ping();});
D.addEventListener('kc-auth',e=>{const u=e.detail&&e.detail.user;if(!u){if(SV){SV=null;SS('kp_cht_m',null);last=null;ping();}return;}
  const p=LS('kp_cht_pend_m',null);SS('kp_cht_pend_m',null);const m=$('modal-soc-auth');pull(true).then(()=>{if(p&&Date.now()-p.t<7*864e5){if(m&&m.classList.contains('open')&&typeof closeModal==='function')closeModal('modal-soc-auth');if(p.a==='join')join(p.c);else if(p.a==='new'){open();make();}}});});
function hook(){const f=W.endSession;if(typeof f!=='function'||f._kgc)return;const g=W.endSession=function(){const r=f.apply(this,arguments);setTimeout(()=>{if(!SV)ping();},600);if(SV)setTimeout(()=>{tP=0;pull();},9000);return r;};Object.assign(g,f);g._kgc=1;}
hook();setTimeout(hook,2000);
setTimeout(()=>{if(base()==null)SS('kp_cht',{base:okTot(),t:Date.now()});ping();pull();},LS('kcu_c','')?6000:1500);
const Q=new URLSearchParams(location.search).get('c');
if(Q&&/^[A-Za-z0-9]{6}$/.test(Q)){land(Q.toUpperCase());try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}}
})();
