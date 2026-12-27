/* ═══════════════════════════════════════════════════════════════════════════
   kc-duel.js — v216 (27 déc. 2026) : duel de QCM en direct, entre amis ou avec un code
   kcDuel({friend})        : préparer un duel (page Amis, Quiz et jeux). friend = l'ami défié tout de suite
   kcDuelJoin(code)        : entrer dans un duel avec son code (ou le lien ?duel=CODE)
   kcDuelInvite(message)   : reçu d'un ami par son canal privé (kc-chat.js : kcSignal, événement « duel »)
   En direct par Supabase Realtime (présence + diffusion), comme les salles d'étude : AUCUNE table, rien n'est enregistré sur le serveur.
   Celui qui crée le duel envoie les questions et donne le rythme : set → go → (ans…) → rev → next … → end.
   2 à 6 joueurs. Bonne réponse = 100 points + jusqu'à 50 selon la vitesse. Résultats gardés dans kp_duels.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const W=window,D=document,$=id=>D.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`,say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');},pl=(n,s)=>n+' '+s+(n>1?'s':'');
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const raw=k=>{try{return (localStorage.getItem(k)||'').replace(/^"|"$/g,'');}catch(e){return '';}},G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const LT='ABCDEFGH',AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MAX=6;
const me=()=>{const p=G('_sbProfile',null),u=W.kcSbUser&&W.kcSbUser();return {id:u&&u.id||raw('kp_rt_id')||(()=>{const v='u'+Math.random().toString(36).slice(2,10);try{localStorage.setItem('kp_rt_id',v);}catch(e){}return v;})(),n:String(p&&(p.display_name||p.username)||raw('kp_firstname')||'Étudiant').slice(0,30),a:(()=>{const c=Object.assign({},(G('gam',{})||{}).char||{});['_f','_e','_y','_v'].forEach(k=>delete c[k]);return c;})()};};
const av=(p,s)=>{try{return typeof gamAvatarSVG==='function'?gamAvatarSVG(p&&(p.a||p.avatar),s):'';}catch(e){return '';}};
const txt=a=>String(a&&typeof a==='object'?a.text:a==null?'':a).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
async function sbc(){if(typeof socialConfigured!=='function'||!socialConfigured())throw new Error('Le duel a besoin des comptes City Work');if(typeof socialInit==='function')await socialInit();const s=W.kcSb&&W.kcSb();if(!s)throw new Error('Pas de connexion internet');return s;}

/* ═════════ questions ═════════ */
const pool=v=>{const ar=typeof archivedFolders!=='undefined'?archivedFolders:{},F=new Set(folders.filter(f=>v==='all'?!f.isAnnale&&!ar[f.id]:v==='f:'+f.id).map(f=>f.id)),C=new Set(courses.filter(c=>v[0]==='c'?v==='c:'+c.id:F.has(c.folderId)).map(c=>c.id)),seen=new Set();
  return questions.filter(q=>{if(!C.has(q.courseId)||q.img||q.image||q.nic)return false;const A=(q.answers||[]).map(txt);if(A.length<2||A.length>8||!(q.correct>=0&&q.correct<A.length)||A.some(a=>!a)||new Set(A).size<A.length)return false;const t=txt(q.question);if(t.length<6||t.length>700||seen.has(t))return false;seen.add(t);return true;});};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const srcN=v=>v==='all'?'Tout mélangé':v[0]==='f'?(folders.find(f=>'f:'+f.id===v)||{}).name||'':(courses.find(c=>'c:'+c.id===v)||{}).name||'';
/* « Toutes les réponses sont vraies » reste à sa place */
const draw=(v,n)=>shuf(pool(v)).slice(0,n).map(q=>{const A=q.answers.map(txt),fix=A.some(a=>/\b(todas|ninguna|toutes|aucune|all of|none of|both|a y b|a et b|les deux)\b/i.test(a)),o=A.map((_,i)=>i);if(!fix)shuf(o);return {i:q.id,q:txt(q.question).replace(/^(?:Q\.?\s?)?(?:\[\d{1,4}\]|\d{1,4})\s*[.):-]+\s*(?=\S{2})/i,''),a:o.map(k=>A[k]),c:o.indexOf(q.correct),e:txt(q.expl||'').slice(0,400)};});

/* ═════════ état ═════════ */
let S=null;   /* {code, host, ch, me, P:{id:{n,a}}, set, i, my, A:{i:{id:{k,ok,ms,p}}}, sc:{id:pts}, phase:'prep'|'hall'|'count'|'q'|'rev'|'end'} */
const box=()=>{let b=$('kdl');if(!b){b=D.createElement('div');b.id='kdl';b.className='kdl';b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label','Duel de QCM');b.innerHTML='<div class="kdl-w"></div>';D.body.appendChild(b);b.addEventListener('click',click);b.addEventListener('change',change);D.addEventListener('keydown',keys,true);D.documentElement.classList.add('kdl-on');requestAnimationFrame(()=>b.classList.add('open'));}return b;};
const show=h=>{const b=box().firstChild,p=b.scrollTop;b.innerHTML=h;b.scrollTop=p;if(W.kcMath)W.kcMath(b);};
const head=(t,s)=>`<header class="kdl-h"><span><b>${t}</b>${s?`<small translate="no">${s}</small>`:''}</span><button type="button" class="kdl-x" data-k="quit" aria-label="Fermer">${ic('close')}</button></header>`;
function shut(){const b=$('kdl');if(b){b.removeAttribute('id');b.classList.remove('open');setTimeout(()=>b.remove(),180);}D.removeEventListener('keydown',keys,true);D.documentElement.classList.remove('kdl-on');bye();S=null;}
function bye(){if(!S)return;clearTimeout(S.t);clearInterval(S.tk);clearTimeout(S.lost);clearTimeout(S.inv);if(S.ch){try{S.ch.send({type:'broadcast',event:'m',payload:{t:'bye',id:S.me.id}}).catch(()=>{});}catch(e){}const c=S.ch;S.ch=null;setTimeout(()=>{try{W.kcSb().removeChannel(c);}catch(e){}},300);}}
async function quit(){if(S&&/count|q|rev/.test(S.phase)&&Object.keys(S.P).length>1&&!(await kcConfirm('Quitter le duel ? Tu perds cette partie.',{ok:'Quitter'})))return;shut();}

/* ═════════ préparer ═════════ */
const CFG=()=>Object.assign({v:'all',n:10,s:20},get('kp_duel_cfg',{}));
W.kcDuel=function(o){
  o=o||{};if(!questions.length&&!o.join){say('Ajoute d’abord des questions, ou rejoins un duel avec un code','err');}
  if(S)return box();S={phase:'prep',me:me(),P:{},c:CFG(),friend:o.friend||'',fr:G('_soc',{}).friends||null};if(S.c.v!=='all'&&!pool(S.c.v).length)S.c.v='all';prep();
  if(!S.fr&&typeof _rpc==='function'&&typeof socialIsLogged==='function'&&socialIsLogged())_rpc('list_friends').then(f=>{if(S&&S.phase==='prep'){S.fr=f;try{_soc.friends=f;}catch(e){}prep();}}).catch(()=>{});
};
const seg=(k,L,v)=>`<div class="kxo-seg" role="group">${L.map(x=>`<button type="button" data-k="set" data-f="${k}" data-v="${x[0]}" aria-pressed="${v===x[0]}">${x[1]}</button>`).join('')}</div>`;
function tally(id){const H=get('kp_duels',[]).filter(x=>x.o===id);return H.length?[H.filter(x=>x.r>0).length,H.filter(x=>x.r<0).length]:null;}
function prep(){
  const c=S.c,ar=typeof archivedFolders!=='undefined'?archivedFolders:{},F=folders.filter(f=>!ar[f.id]&&courses.some(x=>x.folderId===f.id)),N=pool(c.v).length,fr=(S.fr&&S.fr.friends)||[],H=get('kp_duels',[]).slice(0,5);
  const op=L=>L.map(f=>`<optgroup label="${esc(f.name)}"><option value="f:${esc(f.id)}"${c.v==='f:'+f.id?' selected':''}>${f.isAnnale?'Toute l’annale':'Toute la matière'} : ${esc(f.name)}</option>${courses.filter(x=>x.folderId===f.id).map(x=>`<option value="c:${esc(x.id)}"${c.v==='c:'+x.id?' selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('');
  show(head('Duel en direct','Les mêmes questions, en même temps')+`<div class="kdl-b">
    <div class="kdl-join"><label for="kdl-code">On t’a donné un code ?</label><input id="kdl-code" class="fi" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ex. K7M2QP"><button type="button" class="btn btn-g" data-k="join">Rejoindre</button></div>
    <section><h3>Les questions</h3><select class="fi" data-i="v" aria-label="Questions du duel" translate="no"><option value="all">Tout mélangé</option>${op(F.filter(f=>!f.isAnnale))}${op(F.filter(f=>f.isAnnale))}</select><p class="kdl-n">${N?pl(N,'question')+' possible'+(N>1?'s':''):'Aucune question utilisable ici'}</p>
      <div class="kdl-r"><b>Nombre</b>${seg('n',[[5,'5'],[10,'10'],[15,'15'],[20,'20']],c.n)}</div><div class="kdl-r"><b>Temps par question</b>${seg('s',[[10,'10 s'],[20,'20 s'],[30,'30 s'],[60,'1 min']],c.s)}</div></section>
    <section><h3>Contre qui ?</h3><div class="kdl-f">${fr.map(p=>{const t=tally(p.id);return `<button type="button" data-k="friend" data-id="${esc(p.id)}"${N?'':' disabled'} class="${S.friend===p.id?'on':''}"><i>${av(p,40)}</i><span><b translate="no">${esc(p.display_name||p.username)}</b><small>${t?`Toi ${t[0]}, lui ou elle ${t[1]}`:'Jamais affronté'}</small></span><em>Défier</em></button>`;}).join('')}<button type="button" data-k="code"${N?'':' disabled'}><i class="ic">${ic('key')}</i><span><b>Avec un code</b><small>${fr.length?'Quelqu’un qui n’est pas dans tes amis, ou plusieurs joueurs (6 au plus)':'Envoie-le à qui tu veux, 6 joueurs au plus'}</small></span><em>Créer</em></button></div></section>
    ${H.length?`<section><h3>Mes derniers duels</h3><ul class="kdl-hs" translate="no">${H.map(x=>`<li class="${x.r>0?'w':x.r<0?'l':''}"><b>${x.r>0?'Gagné':x.r<0?'Perdu':'Égalité'}</b><span>contre ${esc(x.n)}<small>${esc(x.s||'')}</small></span><em>${x.me} à ${x.him}</em></li>`).join('')}</ul></section>`:''}</div>`);
}

/* ═════════ salle ═════════ */
const newCode=()=>{const a=new Uint8Array(6);crypto.getRandomValues(a);return [...a].map(x=>AB[x%AB.length]).join('');};
async function open(code,host){
  S.code=code;S.host=host;S.phase='hall';S.P={[S.me.id]:S.me};S.A={};S.sc={};S.err='';hall();
  try{const s=await sbc();if(!S||S.code!==code)return;S.me=me();S.P={[S.me.id]:S.me};
    const dup=s.getChannels().find(c=>c.topic==='realtime:kc-duel-'+code);if(dup){await s.removeChannel(dup);if(!S||S.code!==code)return;}
    const ch=S.ch=s.channel('kc-duel-'+code,{config:{presence:{key:S.me.id},broadcast:{self:false}}});
    ch.on('presence',{event:'sync'},()=>{if(!S||S.ch!==ch)return;const st=ch.presenceState(),P={};Object.keys(st).slice(0,MAX+2).forEach(k=>{const p=st[k][st[k].length-1];P[k]={id:k,n:String(p.n||'?').slice(0,30),a:p.a,h:p.h,t:p.t||0};});P[S.me.id]=Object.assign({},S.me,{h:S.host,t:S.t0});
      const L=Object.values(P).sort((a,b)=>(b.h?1:0)-(a.h?1:0)||a.t-b.t).slice(0,MAX),old=S.P;if(!L.some(p=>p.id===S.me.id)){S.err='Ce duel est complet';hall();bye();return;}
      S.P={};L.forEach(p=>{S.P[p.id]=p;});roster(old);});
    ch.on('broadcast',{event:'m'},({payload})=>{if(S&&S.ch===ch&&payload)got(payload);});
    S.t0=Date.now();
    ch.subscribe(st=>{if(!S||S.ch!==ch)return;if(st==='SUBSCRIBED'){S.on=1;ch.track({n:S.me.n,a:S.me.a,h:S.host?1:0,t:S.t0}).catch(()=>{});if(!S.host)setTimeout(()=>{if(S&&S.ch===ch&&!S.set&&!Object.values(S.P).some(p=>p.h)){S.err='Aucun duel avec ce code. Vérifie-le, ou demande à ton ami de garder sa page ouverte';hall();}},6000);hall();}
      else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){if(S.phase==='hall'){S.err='Connexion en direct impossible pour l’instant';hall();}}});
  }catch(e){if(S){S.err=e.message;hall();}}
}
const tx=o=>{if(S&&S.ch)S.ch.send({type:'broadcast',event:'m',payload:Object.assign({id:S.me.id},o)}).catch(()=>{});};
const all=o=>{tx(o);got(Object.assign({id:S.me.id},o));};   /* l'hôte se l'applique aussi */
function roster(old){
  if(S.phase==='hall'){if(S.host&&S.set)tx({t:'set',d:meta()});hall();if(S.host&&S.friend&&S.P[S.friend]&&!S.auto){S.auto=1;setTimeout(()=>{if(S&&S.phase==='hall'&&S.host&&S.P[S.friend])start();},900);}return;}
  const gone=Object.keys(old||{}).filter(k=>!S.P[k]&&k!==S.me.id&&!(S.out||{})[k]);if(!gone.length)return;
  /* quelques secondes pour revenir (coupure du réseau) avant de le sortir de la partie */
  gone.forEach(k=>{S.ghost=S.ghost||{};S.ghost[k]=old[k];S.P[k]=old[k];setTimeout(()=>{if(!S||!S.ch)return;if(S.ch.presenceState()[k])return;left(k);},7000);});
}
function left(k){if(!S||!S.P[k]||S.phase==='end')return;const p=S.P[k];S.out=S.out||{};S.out[k]=p;delete S.P[k];
  if(S.phase==='hall')return hall();
  if(p.h||Object.keys(S.P).length<2){say(p.n+' a quitté le duel','err');finish(true);return;}
  if(S.host)maybe();}
const meta=()=>({s:S.set.s,n:S.set.Q.length,src:S.set.src});
function hall(){
  const L=Object.values(S.P),url=location.origin+location.pathname+'?duel='+S.code,h=S.host,d=S.set?meta():S.info;
  if(S.err){show(head('Duel')+`<div class="kdl-b"><div class="kxo-wait">${ic('link_off')}<b>${esc(S.err)}.</b><button type="button" class="btn btn-p" data-k="back">Revenir</button></div></div>`);return;}
  const f=S.friend&&((S.fr&&S.fr.friends)||[]).find(p=>p.id===S.friend),fn=f&&(f.display_name||f.username);
  show(head(h?'Ton duel':'Duel',d?esc(d.src)+' · '+pl(d.n,'question')+' · '+(d.s<60?d.s+' s':'1 min')+' chacune':'')+`<div class="kdl-b kdl-hall"><div class="kdl-ps">${L.map(p=>`<div><i>${av(p,84)}</i><b translate="no">${esc(p.n)}</b><small>${p.id===S.me.id?'Toi':p.h?'A créé le duel':'Prêt'}</small></div>`).join('<span>VS</span>')}${L.length<2?`<span>VS</span><div class="q"><i>${f?av(f,84):'?'}</i><b translate="no">${f?esc(fn):'En attente'}</b><small>${f?(S.ack?'A reçu ton défi':'Défi envoyé…'):'Donne-lui le code'}</small></div>`:''}</div>
    ${!S.on?'<p class="kdl-st">Connexion…</p>':h?(L.length>1?`<button type="button" class="btn btn-p kdl-go" data-k="start">${ic('play_arrow')}Commencer${L.length>2?` à ${L.length}`:''}</button>`:f&&S.no?`<p class="kdl-st">${S.no==='non'?esc(fn)+' ne peut pas jouer maintenant.':esc(fn)+' n’est pas sur le site en ce moment. Envoie-lui le lien.'}</p>`:'<p class="kdl-st">Le duel démarre dès que l’autre joueur arrive.</p>'):`<p class="kdl-st">${L.length>1?'Le duel va commencer…':'Je cherche le duel…'}</p>`}
    ${h?`<div class="kdl-c"><span>Code du duel<b translate="no">${S.code}</b></span><button type="button" class="btn btn-g" data-k="copy" data-u="${esc(url)}">${ic('content_copy')}Copier le lien</button>${navigator.share?`<button type="button" class="btn btn-g" data-k="share" data-u="${esc(url)}">${ic('ios_share')}Envoyer</button>`:''}${f&&S.no&&W.kcChatOpen?`<button type="button" class="btn btn-g" data-k="msg" data-u="${esc(url)}">${ic('chat')}Lui écrire</button>`:''}</div>`:''}</div>`);
}
/* défier un ami : signal sur son canal privé ; son site répond « reçu » ou « non » */
function invite(id){S.friend=id;S.ack=0;S.no='';if(!W.kcSignal)return;const go=()=>W.kcSignal(id,'duel',{from:S.me.id,n:S.me.n,code:S.code,src:meta().src,q:meta().n,s:meta().s});go();
  clearTimeout(S.inv);S.inv=setTimeout(()=>{if(S&&S.phase==='hall'&&!S.ack&&Object.keys(S.P).length<2){go();S.inv=setTimeout(()=>{if(S&&S.phase==='hall'&&!S.ack&&Object.keys(S.P).length<2){S.no='abs';hall();}},4000);}},4000);}
function make(){S.c=Object.assign(CFG(),S.c);put('kp_duel_cfg',S.c);const Q=draw(S.c.v,S.c.n);if(!Q.length){say('Aucune question utilisable ici','err');return false;}S.set={Q,s:S.c.s,src:srcN(S.c.v)};return true;}

/* ═════════ partie ═════════ */
function start(){if(!S.host||S.phase!=='hall'||Object.keys(S.P).length<2)return;all({t:'go',set:S.set,p:Object.values(S.P)});}
function got(m){
  const from=m.id,hostOk=()=>S.host?from===S.me.id:(S.P[from]||{}).h;
  if(m.t==='bye'){if(from!==S.me.id)left(from);return;}
  if(m.t==='set'&&hostOk()){S.info=m.d;if(S.phase==='hall')hall();return;}
  if(m.t==='go'&&(hostOk()||!S.set)&&m.set&&Array.isArray(m.set.Q)){
    const Q=m.set.Q.slice(0,30).filter(q=>q&&Array.isArray(q.a)&&q.c>=0&&q.c<q.a.length);if(!Q.length)return;S.set={Q,s:Math.max(5,Math.min(90,+m.set.s||20)),src:String(m.set.src||'').slice(0,120)};
    (m.p||[]).slice(0,MAX).forEach(p=>{if(p&&p.id&&!S.P[p.id])S.P[p.id]={id:String(p.id),n:String(p.n||'?').slice(0,30),a:p.a,h:p.h};});
    S.A={};S.sc={};S.i=-1;S.my=[];S.out={};S.saved=0;S.want={};count();return;}
  if(m.t==='ans'&&S.set&&S.P[from]&&m.i===S.i&&S.phase==='q'){const A=S.A[m.i]=S.A[m.i]||{};if(A[from])return;const q=S.set.Q[m.i],ok=m.k===q.c,ms=Math.max(0,Math.min(S.set.s*1000,+m.ms||0));A[from]={k:+m.k,ok,ms,p:ok?100+Math.round(50*(1-ms/(S.set.s*1000))):0};dots();if(S.host)maybe();return;}
  if(m.t==='rev'&&hostOk()&&m.i===S.i){S.A[m.i]=m.a||S.A[m.i]||{};S.sc=m.sc||S.sc;reveal();return;}
  if(m.t==='next'&&hostOk()&&m.i>S.i){ask(m.i);return;}
  if(m.t==='end'&&hostOk()){S.sc=m.sc||S.sc;finish();return;}
  if(m.t==='again'){S.want=S.want||{};S.want[from]=1;if(S.host&&Object.keys(S.P).every(k=>S.want[k])){if(make()){S.phase='hall';start();}}else if(S.phase==='end'){finish.d&&finish.d();if(from!==S.me.id)say((S.P[from]||{}).n+' veut une revanche');}return;}
}
function count(){S.phase='count';clearTimeout(S.t);clearInterval(S.tk);let n=3;const d=()=>show(head('Duel',esc(S.set.src))+`<div class="kdl-b kdl-cnt"><b>${n}</b><p>${pl(S.set.Q.length,'question')}. Une bonne réponse rapide rapporte plus.</p></div>`);d();
  S.tk=setInterval(()=>{if(!S)return;n--;if(n>0)return d();clearInterval(S.tk);ask(0);},1000);}
const rank=()=>Object.values(S.P).concat(Object.values(S.out||{})).map(p=>Object.assign({},p,{s:S.sc[p.id]||0,off:!S.P[p.id]})).sort((a,b)=>b.s-a.s);
function board(){const L=rank().sort((a,b)=>(b.id===S.me.id)-(a.id===S.me.id)||b.s-a.s),mx=Math.max(1,S.set.Q.length*150),A=S.A[S.i]||{};
  return `<div class="kdl-bd n${Math.min(3,L.length)}">${L.map(p=>`<div class="${p.id===S.me.id?'me':''}${p.off?' off':''}" data-p="${esc(p.id)}"><i>${av(p,38)}</i><span><b translate="no">${p.id===S.me.id?'Toi':esc(p.n)}</b><u><s style="width:${Math.round(p.s/mx*100)}%"></s></u></span><em>${p.s}</em><q class="${A[p.id]?'on':''}">${ic('check')}</q></div>`).join('')}</div>`;}
function dots(){if(!S||S.phase!=='q')return;const A=S.A[S.i]||{};const b=$('kdl');if(b)b.querySelectorAll('.kdl-bd [data-p]').forEach(e=>e.querySelector('q').classList.toggle('on',!!A[e.dataset.p]));}
function ask(i){
  if(!S||!S.set.Q[i])return;S.phase='q';S.i=i;S.k=null;S.t1=performance.now();const q=S.set.Q[i],T=S.set.s*1000;clearTimeout(S.t);clearTimeout(S.lost);clearInterval(S.tk);
  show(`<header class="kdl-h"><span><b>Question ${i+1} sur ${S.set.Q.length}</b><small translate="no">${esc(S.set.src)}</small></span><time class="kdl-tm" role="timer">${S.set.s}</time><button type="button" class="kdl-x" data-k="quit" aria-label="Quitter le duel">${ic('close')}</button></header><div class="kdl-b">${board()}<div class="kdl-t"><i></i></div><h2 class="kdl-q" translate="no">${esc(q.q)}</h2><div class="kdl-a" translate="no">${q.a.map((a,k)=>`<button type="button" data-k="ans" data-v="${k}"><kbd>${LT[k]}</kbd><span>${esc(a)}</span></button>`).join('')}</div><div class="kdl-e" aria-live="polite"></div></div>`);
  const b=$('kdl'),bar=b.querySelector('.kdl-t i'),tm=b.querySelector('.kdl-tm');b.firstChild.scrollTop=0;
  bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:T,fill:'forwards'});
  S.tk=setInterval(()=>{if(!S||S.phase!=='q')return;const r=Math.max(0,Math.ceil((T-(performance.now()-S.t1))/1000));tm.textContent=r;tm.classList.toggle('low',r<=5);if(!r&&S.k==null)pickA(-1);},200);
  if(S.host)S.t=setTimeout(rev,T+1500);
  else S.lost=setTimeout(function w(){if(S&&S.phase==='q'){say('La connexion avec '+((Object.values(S.P).find(p=>p.h)||{}).n||'l’autre joueur')+' est lente…');S.lost=setTimeout(()=>{if(S&&S.phase==='q')finish(true);},15000);}},T+9000);
}
function pickA(k){if(!S||S.phase!=='q'||S.k!=null)return;S.k=k;const ms=Math.round(performance.now()-S.t1);S.my[S.i]={k,ms};const b=$('kdl');b.querySelectorAll('.kdl-a button').forEach(x=>{x.disabled=true;x.classList.toggle('pick',+x.dataset.v===k);});
  const e=b.querySelector('.kdl-e');if(Object.keys(S.P).some(p=>p!==S.me.id&&!(S.A[S.i]||{})[p]))e.innerHTML=`<p class="kdl-st">${k<0?'Temps écoulé.':'Réponse envoyée.'} On attend ${Object.keys(S.P).length>2?'les autres':'l’autre joueur'}…</p>`;
  all({t:'ans',i:S.i,k,ms});}
function maybe(){if(S.phase!=='q')return;const A=S.A[S.i]||{};if(Object.keys(S.P).every(k=>A[k])){clearTimeout(S.t);S.t=setTimeout(rev,350);}}
function rev(){if(!S||!S.host||S.phase!=='q')return;clearTimeout(S.t);const A=S.A[S.i]=S.A[S.i]||{};Object.keys(S.P).forEach(k=>{if(!A[k])A[k]={k:-1,ok:false,ms:0,p:0};S.sc[k]=(S.sc[k]||0)+A[k].p;});all({t:'rev',i:S.i,a:A,sc:S.sc});
  const last=S.i>=S.set.Q.length-1,i=S.i;S.t=setTimeout(()=>{if(!S||S.i!==i)return;all(last?{t:'end',sc:S.sc}:{t:'next',i:i+1});},S.set.Q[i].e?5200:3600);}
function reveal(){
  S.phase='rev';clearTimeout(S.lost);clearInterval(S.tk);const q=S.set.Q[S.i],A=S.A[S.i]||{},mine=A[S.me.id]||{k:-1,p:0},b=$('kdl');if(!b)return;
  b.querySelectorAll('.kdl-a button').forEach(x=>{const k=+x.dataset.v;x.disabled=true;x.classList.toggle('ok',k===q.c);x.classList.toggle('ko',k===mine.k&&k!==q.c);const w=Object.values(S.P).filter(p=>p.id!==S.me.id&&A[p.id]&&A[p.id].k===k);if(w.length)x.insertAdjacentHTML('beforeend',`<em>${w.map(p=>`<i title="${esc(p.n)}">${av(p,26)}</i>`).join('')}</em>`);});
  b.querySelectorAll('.kdl-t i').forEach(x=>x.getAnimations().forEach(a=>a.pause()));const bd=b.querySelector('.kdl-bd');if(bd)bd.outerHTML=board();
  b.querySelector('.kdl-e').innerHTML=`<p class="kdl-g ${mine.ok?'ok':'ko'}"><b>${mine.ok?'+'+mine.p+' points':mine.k<0?'Pas de réponse':'Raté'}</b></p>${q.e?`<p translate="no">${esc(q.e)}</p>`:''}`;if(W.kcMath)W.kcMath(b);
  if(!S.host)S.lost=setTimeout(()=>{if(S&&S.phase==='rev')finish(true);},22000);
}
/* fin : résultat, erreurs, revanche */
function finish(cut){
  if(!S||S.phase==='end'||!S.set)return;S.phase='end';clearTimeout(S.t);clearTimeout(S.lost);clearInterval(S.tk);
  const L=rank(),m=L.find(p=>p.id===S.me.id),o=L.find(p=>p.id!==S.me.id),alone=cut&&Object.keys(S.P).length<2,r=alone?1:!o?0:m.s>o.s?1:m.s<o.s?-1:0,Q=S.set.Q.slice(0,S.i+1),nA=S.my.filter(x=>x&&x.k>=0).length,good=Q.filter((q,i)=>S.my[i]&&S.my[i].k===q.c).length;let xp=0;
  if(!S.saved){S.saved=1;if(o&&nA&&(!alone||S.i>1)){const H=get('kp_duels',[]);H.unshift({d:Date.now(),o:o.id,n:L.length>2?`${o.n} et ${pl(L.length-2,'autre')}`:o.n,me:m.s,him:o.s,r,s:S.set.src});put('kp_duels',H.slice(0,60));}
    /* l'activité du jour compte pour tous ; les statistiques des questions, seulement quand ce sont les siennes */
    Q.forEach((q,i)=>{const x=S.my[i],own=x&&x.k>=0&&questions.find(z=>z.id===q.i);if(own){const a={q:own,chosenIdx:x.k,correct:x.k===q.c,skipped:false,timeSpent:Math.round(x.ms/1000)};try{kcCountAnswer(a);}catch(e){}try{recordAnswer(own.id,a.correct,a.timeSpent);}catch(e){}}});
    try{const k='kp_duel_xp_'+new Date().toLocaleDateString('sv'),had=+get(k,0)||0;xp=Math.max(0,Math.min(120-had,good*2+(r>0&&!alone?15:0)));if(xp&&typeof gamAward==='function'){gamAward(xp,'bonus');put(k,had+xp);}Object.keys(localStorage).filter(z=>z.startsWith('kp_duel_xp_')&&z!==k).forEach(z=>localStorage.removeItem(z));}catch(e){}
    try{updStreak();saveAll();}catch(e){}
    S.res={r,L,good,xp};if(r>0&&!alone&&!matchMedia('(prefers-reduced-motion:reduce)').matches)S.party=1;}
  const miss=Q.map((q,i)=>({q,i})).filter(x=>!S.my[x.i]||S.my[x.i].k!==x.q.c),mine=x=>questions.some(z=>z.id===x.q.i);
  const d=finish.d=()=>{if(!S||S.phase!=='end')return;const w=S.want||{},n=Object.keys(S.P).length,R=S.res;show(head(alone?'Duel interrompu':R.r>0?'Tu as gagné':R.r<0?'Tu as perdu':'Égalité',esc(S.set.src))+`<div class="kdl-b"><ol class="kdl-po">${R.L.map((p,i)=>`<li class="${p.id===S.me.id?'me':''}"><em>${i+1}</em><i>${av(p,54)}</i><b translate="no">${p.id===S.me.id?'Toi':esc(p.n)}</b><strong>${p.s}</strong></li>`).join('')}</ol>
    <p class="kdl-st">${good} bonne${good>1?'s':''} réponse${good>1?'s':''} sur ${Q.length}${R.xp?` · +${R.xp} XP`:''}</p>
    <div class="kdl-ac">${n>1?`<button type="button" class="btn btn-p" data-k="again"${w[S.me.id]?' disabled':''}>${ic('replay')}${w[S.me.id]?'On attend la réponse…':Object.keys(w).length?'Accepter la revanche':'Revanche'}</button>`:''}${miss.some(x=>!mine(x))?`<button type="button" class="btn btn-g" data-k="keep"${S.kept?' disabled':''}>${ic('playlist_add')}${S.kept?'Questions gardées':'Garder les questions ratées'}</button>`:''}<button type="button" class="btn btn-g" data-k="quit">Fermer</button></div>
    ${miss.length?`<section><h3>À revoir</h3><ul class="kdl-ms" translate="no">${miss.map(x=>`<li><b>${esc(x.q.q)}</b><span>${ic('check')}${esc(x.q.a[x.q.c])}</span>${x.q.e?`<small>${esc(x.q.e)}</small>`:''}</li>`).join('')}</ul></section>`:''}</div>`);};
  finish.miss=miss.filter(x=>!mine(x)).map(x=>x.q);d();if(S.party){S.party=0;try{if(typeof gamConfetti==='function')gamConfetti();}catch(e){}}
}
/* questions d'un autre étudiant : rangées dans la matière « Duels » */
function keep(){const Q=finish.miss||[];if(!Q.length||S.kept)return;let f=folders.find(x=>x.duel);if(!f){f={id:uid(),name:'Duels',color:'#E5484D',duel:1};folders.push(f);}const n=S.set.src||'Duel';let c=courses.find(x=>x.folderId===f.id&&x.name===n);if(!c){c={id:uid(),folderId:f.id,subFolderId:null,name:n};courses.push(c);}
  const H=new Set(questions.filter(q=>q.courseId===c.id).map(q=>txt(q.question)));Q.forEach(q=>{if(!H.has(q.q))questions.push({id:uid(),courseId:c.id,question:q.q,answers:q.a.slice(),correct:q.c,expl:q.e||''});});saveAll();S.kept=1;finish.d();say(`${pl(Q.length,'question')} dans la matière « Duels »`);}

/* ═════════ souris, clavier ═════════ */
function change(e){if(e.target.dataset.i==='v'){S.c.v=e.target.value;prep();}}
async function click(e){const b=e.target.closest('[data-k]');if(!b||!S)return;const k=b.dataset.k;
  if(k==='quit')quit();else if(k==='ans')pickA(+b.dataset.v);
  else if(k==='set'){S.c[b.dataset.f]=+b.dataset.v;prep();}
  else if(k==='friend'){if(make()){const id=b.dataset.id;open(newCode(),true);invite(id);hall();}}
  else if(k==='code'){S.friend='';if(make())open(newCode(),true);}
  else if(k==='join')join($('kdl-code').value);
  else if(k==='start')start();else if(k==='back'){const c=S.c;bye();S=null;W.kcDuel({join:1});if(S&&c)S.c=c;}
  else if(k==='copy'){try{await navigator.clipboard.writeText(b.dataset.u);say('Lien copié : envoie-le à l’autre joueur');}catch(x){say('Code du duel : '+S.code);}}
  else if(k==='share')navigator.share({title:'Duel City Work',text:'Je te défie sur City Work, code '+S.code,url:b.dataset.u}).catch(()=>{});
  else if(k==='msg'){const u=b.dataset.u;try{await navigator.clipboard.writeText('Je te défie en QCM : '+u);}catch(x){}W.kcChatOpen(S.friend);say('Message copié : colle-le dans la discussion');}
  else if(k==='again'){S.want=S.want||{};all({t:'again'});if(S&&S.phase==='end')finish.d();}
  else if(k==='keep')keep();
}
function keys(e){if(!S||D.querySelector('.kc-dlg-bg')||$('kch'))return;const t=e.target;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();quit();return;}
  if(t.id==='kdl-code'){if(e.key==='Enter'){e.preventDefault();join(t.value);}e.stopPropagation();return;}
  if(S.phase==='q'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){let k=-1;if(/^[1-8]$/.test(e.key))k=+e.key-1;else if(/^[a-h]$/i.test(e.key))k=LT.indexOf(e.key.toUpperCase());if(k>=0&&k<S.set.Q[S.i].a.length){e.preventDefault();e.stopPropagation();pickA(k);return;}}
  if(e.key==='Tab'){const L=[...$('kdl').querySelectorAll('button:not([disabled]),select,input')];if(!L.length)return;const i=L.indexOf(D.activeElement),n=e.shiftKey?i<=0?L.length-1:-1:i===L.length-1||i<0?0:-1;if(n>=0){e.preventDefault();L[n].focus();}}
  if(!e.metaKey&&!e.ctrlKey)e.stopPropagation();   /* les raccourcis du site dorment pendant un duel */
}
function join(c){c=String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==6){say('Le code a 6 lettres ou chiffres','err');const i=$('kdl-code');if(i)i.focus();return;}if(!S)S={phase:'prep',me:me(),P:{},c:CFG()};S.friend='';S.set=null;open(c,false);}
W.kcDuelJoin=c=>{if(S)shut();setTimeout(()=>join(c),S?250:0);};

/* ═════════ défi reçu ═════════ */
let IV=null;
W.kcDuelInvite=async function(m){
  if(!m||m.from===me().id)return;
  if(m.re){if(S&&S.host&&S.code===m.code&&m.from===S.friend){if(m.re==='ok')S.ack=1;else{S.no='non';}if(S.phase==='hall')hall();}return;}
  if(!/^[A-Z0-9]{6}$/.test(m.code||''))return;
  /* seulement de vrais amis */
  let f=(G('_soc',{}).friends||{}).friends;if(!f)try{const r=await _rpc('list_friends');_soc.friends=r;f=r.friends;}catch(e){return;}
  const p=(f||[]).find(x=>x.id===m.from);if(!p)return;const re=v=>W.kcSignal&&W.kcSignal(m.from,'duel',{from:me().id,code:m.code,re:v});
  if(S&&S.phase!=='prep'&&S.phase!=='end'){re('non');return;}if(IV&&IV.code===m.code){re('ok');return;}
  re('ok');if(IV)IV.el.remove();const el=D.createElement('div');el.className='kdl-in';el.setAttribute('role','alertdialog');el.setAttribute('aria-label','Défi reçu');
  el.innerHTML=`<i>${av(p,44)}</i><span><b><span translate="no">${esc(p.display_name||p.username)}</span> te défie</b><small translate="no">${esc(String(m.src||'').slice(0,60))} · ${pl(+m.q||10,'question')}</small></span><button type="button" class="btn btn-g btn-sm" data-no>Pas maintenant</button><button type="button" class="btn btn-p btn-sm" data-yes>Jouer</button>`;D.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('open'));
  const end=v=>{if(!IV||IV.el!==el)return;clearTimeout(IV.t);IV=null;el.classList.remove('open');setTimeout(()=>el.remove(),200);if(v)re(v);};IV={code:m.code,el,t:setTimeout(()=>end('non'),45000)};
  el.onclick=e=>{if(e.target.closest('[data-no]'))end('non');else if(e.target.closest('[data-yes]')){end();if(S)shut();setTimeout(()=>join(m.code),260);}};
};
W._kcDuel={get S(){return S;},pool,draw,got};
})();
