/* =========================================================
   kc-promo.js — v212 (26 déc. 2026) : L'ANNALE DE LA PROMO (écrans dans #screen-exo, socle KX). Groupe KLazy « promo ».
   kcPromo()      liste des annales reconstituées par mon école et ma filière + « Je viens de passer un examen »
   kcPromo(id)    une annale : les questions de chacun, regroupées (group) ; page ouverte par un lien ?promo=<id> (kc-lien.js)
   Doublons : regroupés ici (same), jamais effacés sur le serveur. Bonne réponse = celle que le plus de monde pense juste (vote).
   Serveur : supabase/promo.sql (à lancer une fois). Même école + même filière = lues dans le profil (avatar._e, avatar._f). Aucun nom envoyé.
   Copie personnelle : dossier d'annale avec f.promo = id ; « Mettre à jour » n'ajoute que les nouvelles questions (q.pi).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,X=()=>W.KX,esc=s=>X().esc(s),ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`,pl=(n,a,b)=>n+' '+(n>1?b||a+'s':a),say=(t,k)=>{if(typeof showNotif==='function')showNotif(t,k||'ok');};
const LS=k=>{try{return (localStorage.getItem(k)||'').replace(/^"|"$/g,'').trim();}catch(e){return '';}};
const day=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const iso=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const ERR={not_authenticated:'Connecte-toi pour voir les annales de ta promo.',promo_no_school:'Indique d’abord ton école.',promo_other_school:'Cette annale appartient à une autre école ou à une autre filière. Vérifie ton école et ta filière dans les paramètres.',promo_blocked:'Cette annale a été retirée à la demande d’étudiants ou de l’école.',promo_gone:'Cette annale n’existe plus.',promo_subject:'Écris le nom de la matière.',promo_date:'La date de l’examen n’est pas possible.',promo_too_many:'Tu as déjà ajouté beaucoup de choses aujourd’hui. Réessaie demain.',too_many_reports:'Trop de demandes pour aujourd’hui.'};
async function rpc(f,a){
  if(!W.kcLienLogged||!W.kcLienLogged()){const x=new Error(ERR.not_authenticated);x.code='not_authenticated';throw x;}
  const {data,error}=await W.kcSb().rpc(f,a||{});if(!error)return data;
  const m=String(error.message||''),k=Object.keys(ERR).find(x=>m.includes(x)),x=new Error(k?ERR[k]:error.code==='PGRST202'||/schema cache|Could not find the function/i.test(m)?'L’annale de la promo n’est pas encore activée sur le serveur.':/fetch|network|load failed/i.test(m)?'Pas de connexion Internet.':'Le serveur n’a pas répondu.');x.code=k||'';throw x;}
const linkOf=id=>(/^https?:$/.test(location.protocol)&&!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?location.origin+location.pathname.replace(/index\.html$/,''):'https://city-work-app.github.io/')+'?promo='+id;

/* ═════ même question ? ═════ */
const STOP=new Set('combien nombre nom cuantos cuantas numero many how number les des une est que qui quoi dans pour par sur avec aux ces cette son ses leur quel quelle quels quelles parmi suivantes suivants suivante proposition propositions reponse reponses del los las una con para como cual cuales que por sus siguientes siguiente respuesta respuestas the and which following are what'.split(' '));
const toks=t=>new Set(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9α-ω]+/g,' ').split(' ').filter(w=>(w.length>2||/\d/.test(w))&&!STOP.has(w)).map(w=>w.length>6?w.slice(0,6):w));
const NEG=t=>/\b(faux|fausse|incorrecte?|sauf|excepto|except|falsa|falso|incorrecta|no es|n['’]est pas|ne [a-zé]+ pas|not)\b/i.test(t);
const meet=(a,b)=>{let n=0;a.forEach(x=>{if(b.has(x))n++;});return n;};
function same(a,b){if(NEG(a.q)!==NEG(b.q))return false;const A=a._t||(a._t=toks(a.q)),B=b._t||(b._t=toks(b.q));if(!A.size||!B.size)return a.q.trim().toLowerCase()===b.q.trim().toLowerCase();
  const n=meet(A,B),j=n/(A.size+B.size-n),m=n/Math.min(A.size,B.size);const nb=s=>[...s].filter(x=>/^\d+$/.test(x)).sort().join();if(nb(A)!==nb(B)&&nb(A)&&nb(B))return false;
  if(j>=(A.size+B.size-n<5?.75:.55)||m>=.85&&Math.min(A.size,B.size)>=4)return true;
  if(a.a.length>1&&b.a.length>1&&j>=.25){const k=a.a.filter(x=>b.a.some(y=>sa(x,y))).length;return k>=Math.min(a.a.length,b.a.length)-1&&k>=2;}return false;}
const sa=(x,y)=>{const A=toks(x),B=toks(y);if(!A.size||!B.size)return x.trim().toLowerCase()===y.trim().toLowerCase();if(NEG(x)!==NEG(y))return false;const n=meet(A,B);return n/(A.size+B.size-n)>=.7;};
function group(L){
  const G=[];L.forEach(i=>{const g=G.find(g=>g.L.some(x=>same(x,i)));if(g)g.L.push(i);else G.push({L:[i]});});
  return G.map(g=>{const best=g.L.slice().sort((a,b)=>b.a.length-a.a.length||b.q.length-a.q.length)[0],A=best.a.slice(),V={};
    g.L.forEach(i=>{i.a.forEach(x=>{if(!A.some(y=>sa(x,y))&&A.length<8&&i.a.length>1)A.push(x);});});
    const add=t=>{if(!t)return;const k=A.findIndex(y=>sa(t,y));if(k>=0)V[k]=(V[k]||0)+1;};
    g.L.forEach(i=>{if(i.c!=null)add(i.a[i.c]);i.same.forEach(add);});
    const R=Object.entries(V).sort((a,b)=>b[1]-a[1]),n=new Set(g.L.map(i=>i.who)).size+g.L.reduce((s,i)=>s+i.same.length,0);
    return {id:g.L[0].id,ids:g.L.map(i=>i.id),L:g.L,q:g.L.slice().sort((a,b)=>b.q.length-a.q.length)[0].q,a:A,V,c:R.length&&(!R[1]||R[0][1]>R[1][1])?+R[0][0]:null,split:R.length>1,n,mine:g.L.filter(i=>i.mine),too:g.L.some(i=>i.me_too)};}).sort((a,b)=>b.n-a.n);
}

/* ═════ écrans ═════ */
const back0=()=>showScreen('annales-hub');
const page=(t,body,back,k)=>X().page({t,k:k||'Annale de la promo',body,back:back||back0});
const load=(t,back)=>{const b=page(t,'<div class="kpa"><p class="kxo-lead">Chargement…</p></div>',back);return b;};
function gate(e,again){
  const c=e&&e.code;
  if(c==='not_authenticated'){const b=page('Annale de la promo',`<div class="kpa"><div class="kxo-card"><h3>${ic('groups')}Reconstituez l’examen ensemble</h3><p class="kxo-lead">Après un partiel, chacun note les 3 ou 4 questions dont il se souvient. Le site les rassemble, enlève les doublons, et l’annale sert à ta promo et à la suivante.</p><p class="kxo-lead">Il faut un compte gratuit : c’est lui qui dit dans quelle école tu es. Ton nom n’est jamais montré.</p><div class="kpa-b"><button class="btn btn-p" data-a="up">Créer un compte</button><button class="btn btn-g" data-a="in">J’ai déjà un compte</button></div></div></div>`);
    b.onclick=x=>{const a=x.target.closest('[data-a]');if(a&&typeof socialOpenAuth==='function')socialOpenAuth(a.dataset.a==='up'?'signup':'login');};wait(again);return;}
  if(c==='promo_no_school'){const b=page('Annale de la promo',`<div class="kpa"><div class="kxo-card"><h3>${ic('apartment')}Dans quelle école es-tu ?</h3><p class="kxo-lead">Les annales sont rangées par école et par filière.</p><button class="btn btn-p" data-a>Choisir mon école</button></div></div>`);
    b.querySelector('[data-a]').onclick=()=>W.kcSchoolPick().then(v=>{if(!v)return;localStorage.setItem('kp_school',v.trim());push().then(again);});return;}
  const b=page('Annale de la promo',`<div class="kpa"><div class="kxo-card"><h3>${ic('info')}${esc(e.message)}</h3><div class="kpa-b"><button class="btn btn-g" data-a="re">Réessayer</button><button class="btn btn-g" data-a="ls">Toutes les annales de ma promo</button></div></div></div>`);
  b.onclick=x=>{const a=x.target.closest('[data-a]');if(a)a.dataset.a==='re'?again():list();};
}
/* le compte vient d'être créé ou ouvert → on continue tout seul */
let WT=0;function wait(f){clearInterval(WT);WT=setInterval(()=>{if(document.body.dataset.screen!=='exo'){clearInterval(WT);return;}if(W.kcLienLogged&&W.kcLienLogged()){clearInterval(WT);push().then(f);}},1200);}
/* l'école et la filière de cet appareil partent dans le profil avant de demander la liste */
async function push(){try{socialPushProfile(true);}catch(e){}await new Promise(r=>setTimeout(r,900));}
let PUSHED=false;
async function call(f,a){if(!PUSHED&&W.kcLienLogged&&W.kcLienLogged()){PUSHED=true;await push();}return rpc(f,a);}

W.kcPromo=async function(id){await KNeed('exo');clearInterval(WT);if(id&&typeof id==='string')return open(id);return list();};

async function list(){
  load('Annale de la promo');let r;try{r=await call('promo_list');}catch(e){gate(e,list);return;}
  const now=Date.now(),mine=(typeof partielGroups!=='undefined'?partielGroups:[]).filter(g=>{if(!g.examDate)return false;const d=(now-new Date(g.examDate+'T12:00'))/864e5;return d>-.6&&d<30&&!r.exams.some(e=>e.mine&&X().shuf&&same({q:e.subject,a:[]},{q:g.name,a:[]}));}).slice(0,3);
  const P=(W.KC_PROFS||{})[r.cat];
  const card=e=>`<button type="button" class="kpa-e" data-e="${e.id}"><b translate="no">${esc(e.subject)}</b><small>${esc(day(e.on))}${e.year?' · <span translate="no">'+esc(e.year)+'</span>':''}</small><span>${e.n?pl(e.n,'question')+' de '+pl(e.people,'étudiant'):'Aucune question pour l’instant'}</span>${e.mine?`<em>${ic('check')}Tu as participé</em>`:''}</button>`;
  const b=page('Annale de la promo',`<div class="kpa"><p class="kxo-lead">Chacun note les questions dont il se souvient. Le site rassemble et enlève les doublons.</p>
    <p class="kpa-w">${ic('apartment')}<span translate="no">${esc(r.school)}</span>${P?' · '+esc(P.n):''}</p>
    ${mine.map(g=>`<div class="kpa-n"><span class="ms">event_available</span><div><b>Tu as passé « <span translate="no">${esc(g.name)}</span> » ?</b><small>Note tes questions tant que c’est frais.</small></div><button class="btn btn-p" data-new="${esc(g.name)}" data-d="${esc(g.examDate)}">Noter mes questions</button></div>`).join('')}
    <button type="button" class="btn ${mine.length?'btn-g':'btn-p'} kpa-new" data-new="">${ic('add')}Je viens de passer un examen</button>
    ${r.exams.length?`<h2 class="k176-sec">Les annales de ta promo <small>${r.exams.length}</small></h2><div class="kpa-g">${r.exams.map(card).join('')}</div>`:`<div class="kxo-card"><h3>${ic('groups')}Tu es le premier de ton école</h3><p class="kxo-lead">Note 3 questions de ton dernier examen, puis envoie le lien à ta classe : c’est là que l’annale se remplit.</p></div>`}
    ${r.admin&&r.blocked.length?`<h2 class="k176-sec">Retirées, à vérifier <small>${r.blocked.length}</small></h2><div class="kpa-g">${r.blocked.map(card).join('')}</div>`:''}</div>`);
  b.onclick=e=>{const n=e.target.closest('[data-new]'),x=e.target.closest('[data-e]');if(n)create(n.dataset.new,n.dataset.d);else if(x)open(x.dataset.e);};
}
function create(name,d){
  let v={};const F=folders.filter(f=>!f.isAnnale).map(f=>f.name);
  W.kcDlg({title:'Quel examen ?',icon:'history_edu',body:`<div class="kpa-f"><label><span>Matière</span><input class="fi" id="kpa-s" maxlength="80" list="kpa-l" value="${esc(name||'')}" placeholder="Ex. : Anatomie"></label><datalist id="kpa-l">${F.map(x=>`<option value="${esc(x)}">`).join('')}</datalist><label><span>Date de l’examen</span><input class="fi" type="date" id="kpa-d" max="${iso()}" value="${esc(d||iso())}"></label></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Continuer</button>',onOpen(bg){if(!name)setTimeout(()=>bg.querySelector('#kpa-s').focus(),80);},
    onOk(bg){v={s:bg.querySelector('#kpa-s').value.trim(),d:bg.querySelector('#kpa-d').value};if(v.s.length<2||!v.d){say('Écris la matière et la date','err');return false;}
      (async()=>{try{const id=await call('promo_new',{p_subject:v.s,p_year:LS('kp_promo').slice(0,40),p_date:v.d});await open(id,1);}catch(e){say(e.message,'err');}})();}});
}
async function open(id,add){
  load('Annale de la promo',list);let r;try{r=await call('promo_get',{p_exam:id});}catch(e){gate(e,()=>open(id,add));return;}
  if(add){write(r);return;}show(r);
}
function show(r){
  const G=group(r.items.map(i=>({...i,a:i.a||[],same:i.same||[]}))),full=G.filter(g=>g.a.length>1&&g.c!=null),old=folders.find(f=>f.promo===r.id),nw=old?full.filter(g=>!questions.some(q=>q.pi&&g.ids.includes(q.pi))).length:0,open0=G.filter(g=>g.a.length<2).length;
  const dup=r.items.length-G.length;
  const b=page(r.subject,`<div class="kpa"><p class="kxo-lead">${esc(day(r.on))}. ${G.length?`${pl(G.length,'question')} retrouvée${G.length>1?'s':''} par ${pl(r.people,'étudiant')}${dup?`, ${pl(dup,'doublon')} regroupé${dup>1?'s':''}`:''}.`:'Personne n’a encore noté de question.'}</p>
    ${r.blocked?`<p class="kpa-al">${ic('visibility_off')}Annale retirée : seul le responsable du site la voit.</p>`:''}
    <div class="kpa-b"><button class="btn btn-p" data-a="add">${ic('add')}Ajouter mes questions</button><button class="btn btn-g" data-a="inv">${ic('send')}Inviter ma classe</button>${full.length?`<button class="btn btn-g" data-a="get">${ic(old?'sync':'quiz')}${old?(nw?`Ajouter ${pl(nw,'nouvelle question','nouvelles questions')}`:'Réviser cette annale'):`M’entraîner sur ${pl(full.length,'question')}`}</button>`:''}</div>
    ${G.length?`<ol class="kpa-q">${G.map((g,i)=>`<li data-g="${i}"><div class="kpa-t"><b translate="no">${esc(g.q)}</b>${g.n>1?`<em>${ic('group')}Vue par ${g.n}</em>`:''}</div>
      ${g.a.length?`<ul translate="no">${g.a.map((x,k)=>`<li class="${g.c===k?'ok':''}">${ic(g.c===k?'check_circle':'radio_button_unchecked')}<span>${esc(x)}</span>${g.split&&g.V[k]?`<small>${pl(g.V[k],'voix','voix')}</small>`:''}</li>`).join('')}</ul>`:'<p class="kpa-o">Question ouverte, ou réponses pas encore retrouvées.</p>'}
      ${g.split?`<p class="kpa-o">La promo hésite sur la réponse. Vérifie dans ton cours.</p>`:g.a.length>1&&g.c==null?'<p class="kpa-o">Bonne réponse pas encore indiquée.</p>':''}
      <div class="kpa-m">${g.mine.length?`<button type="button" data-a="ed">${ic('edit')}Modifier</button><button type="button" data-a="rm">${ic('delete')}Enlever</button>`:`<button type="button" data-a="too" aria-pressed="${g.too}">${ic(g.too?'check':'pan_tool')}${g.too?'Tu l’as eue aussi':'Je l’ai eue aussi'}</button><button type="button" data-a="fl">${ic('flag')}Signaler</button>`}</div></li>`).join('')}</ol>`:''}
    ${open0&&G.length?`<div class="kxo-card kpa-ai"><p class="kxo-lead">${pl(open0,'question')} sans réponses proposées. L’IA peut en écrire, seulement dans ta copie : à vérifier dans ton cours.</p><button class="btn btn-g" data-a="ai">${ic('auto_awesome')}Compléter dans ma copie</button></div>`:''}
    <div class="kpa-law"><p>${ic('gavel')}<span>Certaines écoles interdisent de diffuser leurs sujets. Ici, on écrit de mémoire, avec ses mots, jamais une photo ni une copie du sujet.</span></p><button type="button" data-a="out">Demander le retrait de cette annale</button>${r.admin?`<button type="button" data-a="${r.blocked?'back':'block'}">${r.blocked?'La remettre':'La retirer (responsable)'}</button><button type="button" data-a="kill">L’effacer (responsable)</button>`:''}</div></div>`,list);
  const again=()=>open(r.id);
  b.onclick=async e=>{const x=e.target.closest('[data-a]');if(!x)return;const a=x.dataset.a,li=x.closest('[data-g]'),g=li&&G[+li.dataset.g];
    try{
      if(a==='add')write(r,G);else if(a==='inv')invite(r);else if(a==='get')get(r,full,old,nw);else if(a==='ai')fill(r,G,full,old);
      else if(a==='ed')edit(g.mine[0],again);
      else if(a==='rm'){if(await W.kcConfirm('Enlever ta question de l’annale ? Les autres étudiants ne la verront plus.')){for(const i of g.mine)await rpc('promo_del',{p_item:i.id});say('Question enlevée');again();}}
      else if(a==='too'){if(g.too){for(const i of g.L)if(i.me_too)await rpc('promo_too',{p_item:i.id,p_on:false});again();return;}
        if(g.a.length>1){pick(g,async t=>{try{await rpc('promo_too',{p_item:g.id,p_on:true,p_ans:t});again();}catch(z){say(z.message,'err');}});}else{await rpc('promo_too',{p_item:g.id,p_on:true});again();}}
      else if(a==='fl'||a==='out')flag(r,a==='fl'?g:null);
      else if(a==='block'||a==='back'){await rpc('promo_admin',{p_exam:r.id,p_what:a});again();}
      else if(a==='kill'){if(await W.kcConfirm('Effacer cette annale pour toute la promo ? C’est définitif.')){await rpc('promo_admin',{p_exam:r.id,p_what:'delete'});list();}}
    }catch(z){say(z.message,'err');}};
}
function pick(g,cb){const dl=W.kcDlg({title:'La bonne réponse, selon toi ?',sub:g.q.slice(0,120),icon:'pan_tool',body:`<div class="kpa-p" translate="no">${g.a.map((x,i)=>`<button type="button" data-k="${i}">${esc(x)}</button>`).join('')}<button type="button" data-k="-1" translate="yes">Je ne sais pas</button></div>`,onOpen(bg){bg.addEventListener('click',e=>{const x=e.target.closest('[data-k]');if(x){const k=+x.dataset.k;dl.close();cb(k<0?'':g.a[k]);}});}});}
function flag(r,g){const L=[['copyright','L’école interdit de diffuser ce sujet'],['personal','On y voit le nom de quelqu’un'],['offensive','C’est insultant ou choquant'],['wrong','Ce n’est pas cet examen']];
  const dl=W.kcDlg({title:g?'Signaler cette question':'Demander le retrait',icon:'flag',sub:g?g.q.slice(0,120):r.subject,body:`<div class="kpa-p">${L.map(x=>`<button type="button" data-k="${x[0]}">${x[1]}</button>`).join('')}</div><p class="kxo-eng">Dès que deux étudiants le demandent, ${g?'la question est cachée':'l’annale est cachée'} tout de suite. Le responsable du site vérifie ensuite.</p>`,
    onOpen(bg){bg.addEventListener('click',async e=>{const x=e.target.closest('[data-k]');if(!x)return;dl.close();try{const off=await rpc('promo_flag',{p_exam:r.id,p_item:g?g.id:null,p_reason:x.dataset.k});say(off?'C’est retiré. Merci.':'Demande envoyée. Merci.');off&&!g?list():open(r.id);}catch(z){say(z.message,'err');}});}});}
function invite(r){const u=linkOf(r.id),t=`On reconstitue l’examen « ${r.subject} » du ${day(r.on)}. Note les 3 questions dont tu te souviens, ça prend 2 minutes : ${u}`;
  W.kcDlg({title:'Inviter ma classe',icon:'send',body:`<div class="kpa-f"><p class="kxo-lead">Colle ce message dans le groupe de ta promo.</p><textarea class="fi" rows="4" id="kpa-m" translate="no">${esc(t)}</textarea></div>`,foot:`${navigator.share?'<button class="btn btn-g" data-sh>Partager…</button>':''}<button class="btn btn-p" data-ok>Copier le message</button>`,
    onOpen(bg){const s=bg.querySelector('[data-sh]');if(s)s.onclick=()=>navigator.share({text:bg.querySelector('#kpa-m').value}).catch(()=>{});},
    onOk(bg){navigator.clipboard.writeText(bg.querySelector('#kpa-m').value).then(()=>say('Message copié')).catch(()=>say('Copie impossible : sélectionne le texte','err'));}});}

/* ── écrire mes questions ── */
const LT='ABCDEFGH';
const blk=(v,i)=>`<div class="kpa-i" data-i="${i}"><label><span>Question ${i+1}</span><textarea class="fi" rows="2" data-q maxlength="800" placeholder="Ce dont tu te souviens, avec tes mots">${esc(v.q||'')}</textarea></label><div class="kpa-h" hidden></div>
  ${v.a.length?`<div class="kpa-as">${v.a.map((x,k)=>`<div><button type="button" class="${v.c===k?'on':''}" data-c="${k}" aria-pressed="${v.c===k}" title="Bonne réponse">${LT[k]}</button><input class="fi" data-k="${k}" maxlength="400" value="${esc(x)}" placeholder="Réponse ${LT[k]}${k>1?' (si tu t’en souviens)':''}"></div>`).join('')}${v.a.length<8?`<button type="button" class="kpa-l" data-more>${ic('add')}Une réponse de plus</button>`:''}<small>Touche la lettre de la bonne réponse, si tu la connais.</small></div>`:`<button type="button" class="kpa-l" data-ans>${ic('format_list_bulleted_add')}C’était un QCM : ajouter les réponses</button>`}</div>`;
function write(r,G){
  G=G||group(r.items.map(i=>({...i,a:i.a||[],same:i.same||[]})));const Q=[0,1,2].map(()=>({q:'',a:[],c:null})),ok1=LS('kp_promo_ok')==='1';
  const b=page('Ce dont tu te souviens',`<div class="kpa"><p class="kxo-lead">Trois ou quatre questions suffisent. Même incomplètes : les autres les compléteront. Ton nom n’apparaît pas.</p><div class="kpa-ls"></div><button type="button" class="kpa-l" data-plus>${ic('add')}Une question de plus</button>
    <label class="kpa-ck"><input type="checkbox" ${ok1?'checked':''}><span>J’écris de mémoire, avec mes mots, et mon école n’interdit pas d’échanger sur ses sujets.</span></label>
    <div class="kpa-b"><button class="btn btn-p" data-send>Envoyer à ma promo</button></div></div>`,()=>open(r.id),r.subject);
  const ls=b.querySelector('.kpa-ls'),draw=()=>{ls.innerHTML=Q.map(blk).join('');};draw();
  b.oninput=e=>{const i=e.target.closest('[data-i]');if(!i)return;const v=Q[+i.dataset.i];if(e.target.dataset.k!=null)v.a[+e.target.dataset.k]=e.target.value;else if(e.target.hasAttribute('data-q')){v.q=e.target.value;const h=i.querySelector('.kpa-h'),g=toks(v.q).size>=2&&G.find(g=>g.L.some(x=>same(x,{q:v.q,a:[]})));h.hidden=!g;if(g){h.innerHTML=`${ic('group')}<span>Déjà notée : « <span translate="no">${esc(g.q.slice(0,160))}</span> »</span>${g.mine.length?'':`<button type="button" data-too="${G.indexOf(g)}">C’est la même</button>`}`;}}};
  b.onclick=async e=>{const i=e.target.closest('[data-i]'),v=i&&Q[+i.dataset.i];
    const t=e.target.closest('[data-too]');if(t){const g=G[+t.dataset.too];const go=async a=>{try{await rpc('promo_too',{p_item:g.id,p_on:true,p_ans:a||''});g.mine=[1];Q.splice(+i.dataset.i,1,{q:'',a:[],c:null});draw();say('Comptée : vous êtes un de plus à l’avoir eue');}catch(z){say(z.message,'err');}};if(g.a.length>1)pick(g,go);else go('');return;}
    if(e.target.closest('[data-ans]')){v.a=['','','',''];draw();ls.children[+i.dataset.i].querySelector('[data-k]').focus();return;}
    if(e.target.closest('[data-more]')){v.a.push('');draw();return;}
    const c=e.target.closest('[data-c]');if(c){v.c=v.c===+c.dataset.c?null:+c.dataset.c;draw();return;}
    if(e.target.closest('[data-plus]')){Q.push({q:'',a:[],c:null});draw();ls.lastElementChild.querySelector('textarea').focus();return;}
    const s=e.target.closest('[data-send]');if(!s)return;
    const L=Q.filter(q=>q.q.trim().length>=4).map(pack);if(!L.length){say('Écris au moins une question','err');return;}
    if(!b.querySelector('.kpa-ck input').checked){say('Coche la phrase juste au-dessus du bouton','err');b.querySelector('.kpa-ck').classList.add('no');return;}
    localStorage.setItem('kp_promo_ok','1');s.disabled=true;s.textContent='Envoi…';
    try{const n=await rpc('promo_add',{p_exam:r.id,p_items:L});try{X().gain(5*n);}catch(z){}done(r,n);}catch(z){say(z.message,'err');s.disabled=false;s.textContent='Envoyer à ma promo';}};
}
/* cases vides enlevées, la bonne réponse suit */
const pack=v=>{const c=v.c!=null&&v.a[v.c]&&v.a[v.c].trim()?v.a[v.c].trim():null,a=[...new Set(v.a.map(x=>x.trim()).filter(Boolean))];return {q:v.q.trim(),a,c:c==null?null:a.indexOf(c)};};
function done(r,n){const b=page('Merci !',`<div class="kpa"><div class="kxo-card"><h3>${ic('celebration')}${pl(n,'question ajoutée','questions ajoutées')}</h3><p class="kxo-lead">À trente, vous retrouvez presque tout l’examen. Envoie le lien à ta classe pendant que c’est frais.</p><div class="kpa-b"><button class="btn btn-p" data-a="i">${ic('send')}Inviter ma classe</button><button class="btn btn-g" data-a="v">Voir l’annale</button></div></div></div>`,()=>open(r.id),r.subject);
  b.onclick=e=>{const a=e.target.closest('[data-a]');if(a)a.dataset.a==='i'?invite(r):open(r.id);};}
function edit(i,cb){const v={q:i.q,a:i.a.length?i.a.slice():[],c:i.c};
  W.kcDlg({title:'Modifier ma question',icon:'edit',body:'<div class="kpa-x"></div>',foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Enregistrer</button>',
    onOpen(bg){const x=bg.querySelector('.kpa-x'),d=()=>{x.innerHTML=blk(v,0);};d();x.oninput=e=>{if(e.target.dataset.k!=null)v.a[+e.target.dataset.k]=e.target.value;else v.q=e.target.value;};x.onclick=e=>{const c=e.target.closest('[data-c]');if(c){v.c=v.c===+c.dataset.c?null:+c.dataset.c;d();}else if(e.target.closest('[data-more]')){v.a.push('');d();}else if(e.target.closest('[data-ans]')){v.a=['','','',''];d();}};},
    onOk(){const p=pack(v);if(p.q.length<4){say('La question est vide','err');return false;}rpc('promo_edit',{p_item:i.id,p_q:p.q,p_a:p.a,p_c:p.c}).then(()=>{say('Question modifiée');cb();}).catch(z=>say(z.message,'err'));}});}

/* ── ma copie dans Annales ── */
function keep(r,L,note){
  let f=folders.find(f=>f.promo===r.id);if(!f){f={id:uid(),name:`${r.subject} · promo ${day(r.on)}`.slice(0,110),color:'#0E9F8E',icon:'👥',isAnnale:true,promo:r.id};folders.push(f);}
  let c=courses.find(c=>c.folderId===f.id);if(!c){c={id:uid(),folderId:f.id,subFolderId:null,name:r.subject.slice(0,100)};courses.push(c);}
  const N=L.filter(g=>!questions.some(q=>q.pi&&g.ids.includes(q.pi))).map(g=>({id:uid(),courseId:c.id,question:g.q,answers:g.a.slice(),correct:g.c,expl:g.e||note(g),pi:g.id}));questions.push(...N);saveAll();return {f,c,N};
}
const NOTE=g=>`Question reconstituée de mémoire par ${pl(g.n,'étudiant')}. ${g.split?'Tout le monde n’est pas d’accord sur la réponse : vérifie dans ton cours.':'Réponse donnée par les étudiants, pas par le professeur.'}`;
function get(r,full,old,nw){const k=keep(r,full,NOTE);if(!old||nw)say(`${pl(k.N.length,'question')} dans Annales`);const L=questions.filter(q=>q.courseId===k.c.id);rBack='annales-hub';if(W.kcAhRunQs)W.kcAhRunQs(L,k.f.name);else launchS(L,k.f.name,false,false,false,false,false);}
async function fill(r,G,full){
  const L=G.filter(g=>g.a.length<2).slice(0,20),K=X(),b=page('Compléter ma copie','<div></div>',()=>show(r),r.subject);K.waiting(b,'L’IA écrit les réponses…','');
  try{const v=await K.json({title:'Compléter l’annale',max:6000,system:`Des étudiants (${K.PF()}) ont noté de mémoire des questions d'un examen de « ${r.subject} », sans les réponses. Pour chaque question, écris 4 réponses de QCM plausibles, une seule juste, et une phrase d'explication. Si la question est trop vague pour avoir UNE réponse certaine, mets "a":[]. Même langue que la question. Bonne réponse à des places variées.\n${K.JS}\n{"q":[{"i":0,"a":["…","…","…","…"],"c":0,"e":"…"}]}`,text:L.map((g,i)=>i+'. '+g.q).join('\n'),ok:v=>Array.isArray(v.q)});
    const N=v.q.map(x=>{const g=L[x.i];if(!g||!Array.isArray(x.a)||x.a.length<2||!(x.c>=0&&x.c<x.a.length)||new Set(x.a).size<x.a.length)return null;return {...g,a:x.a.map(String),c:+x.c,e:`Réponses écrites par une IA, à vérifier dans ton cours. ${x.e||''}`.trim()};}).filter(Boolean);
    if(!N.length)throw new Error('ces questions sont trop vagues pour l’IA');keep(r,full,NOTE);const k=keep(r,N,NOTE);say(`${pl(k.N.length,'question complétée','questions complétées')} dans Annales`);show(r);
  }catch(e){if(e.name!=='AbortError')say('Impossible : '+e.message,'err');if(b.isConnected)show(r);}
}
W._kcPromoT={group,same,pack};
})();
