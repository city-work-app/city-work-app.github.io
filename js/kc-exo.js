/* =========================================================
   kc-exo.js — v212 (26 déc. 2026) : S'EXERCER (page #screen-exo, entrée : Outils → Atelier IA). Groupe KLazy « exo ».
   window.kcExo(sorte, {topic, cid}) : ouvre un exercice ('' = la page de choix). Socle partagé window.KX :
     reg(id, {t, ic, c, d, fil, go})   déclarer un exercice (fil = filières où il est mis en avant, '*' = toutes)
     ai(o) / json(o)                   demander à l'IA : Gemini (clé), Groq (clé), sans clé, sinon « copier la demande » (KIA.relay)
     page, setup, chat, report, lv, end, dict, photo : écran, réglages, discussion, bilan, niveau, fin, dictée, photos
   Ici : L'exercice à l'infini · L'élève qui ne comprend rien · Le plan en 5 minutes · Le procès · Trouve la faille.
   Les jeux sans IA (méthode, entreprise, citation, code, labo, bac, journée) : kc-exo-jeux.js. Banques : kc-exo-bank.js.
   Niveau : kp_exo_lv {« sorte|filière|sujet » : 0 à 4}, monte et descend selon les résultats. Historique : kp_exo_h {id:{…}}.
   Voir docs/exercices.md
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=typeof ls==='function'?ls(k,d):JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);
const raw=k=>{try{return (localStorage.getItem(k)||'').replace(/^"|"$/g,'');}catch(e){return '';}};
const prof=()=>raw('kp_prof')||'autre',PF=()=>((W.KC_PROFS||{})[prof()]||{}).n||'études';
const year=()=>raw('kp_promo').trim();
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const n10=s=>(Math.round(s)/10).toLocaleString('fr-FR',{maximumFractionDigits:1});

/* ═════════ niveau ═════════ */
const LV=['Découverte','Facile','Normal','Difficile','Concours'];
const LVP=['première découverte : une seule difficulté à la fois, valeurs simples, phrases courtes, aides','facile : application directe du cours','normal : comme un exercice de TD ou de contrôle de cette année d’études','difficile : plusieurs étapes, il faut choisir la méthode soi-même','niveau concours ou examen exigeant : pièges, étapes enchaînées, rédaction attendue'];
const base=()=>{const y=year().toLowerCase(),p=prof();if(/concours|agr[ée]g/.test(y))return 3;if(/m1|m2|master|4|5|6|d\d/.test(y))return 2.4;if(/3|l3|term/.test(y))return 2;if(/2|l2|1re|premi/.test(y)&&p!=='lycee')return 1.8;return p==='prepa'?2:1.4;};
const key=(k,s)=>k+'|'+prof()+'|'+String(s||'').toLowerCase().trim().slice(0,60);
function lv(k,s){const o=LS('kp_exo_lv',{}),v=o[key(k,s)];if(v!=null)return Math.max(0,Math.min(4,v));const L=Object.keys(o).filter(x=>x.startsWith(k+'|'+prof()+'|')).map(x=>o[x]);return L.length?L.reduce((a,b)=>a+b,0)/L.length:base();}
function setLv(k,s,d){const o=LS('kp_exo_lv',{});o[key(k,s)]=+Math.max(0,Math.min(4,lv(k,s)+d)).toFixed(2);const K=Object.keys(o);if(K.length>300)delete o[K[0]];SS('kp_exo_lv',o);}
const forAI=l=>`Filière : ${PF()}.${year()?' Année : '+year()+'.':''} Niveau demandé : ${LV[Math.round(l)]} (${LVP[Math.round(l)]}).`;

/* ═════════ matière : cours, fiche, questions, PDF ═════════ */
const stripT=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/[ \t]+/g,' ').trim();
async function matter(src,max){
  max=max||(W.KAI&&W.KAI.hasKey()?60000:W.KFAST&&W.KFAST.hasKey()?14000:7000);
  if(!src||(!src.cid&&!src.fid))return '';
  const C=src.cid?courses.filter(c=>c.id===src.cid):courses.filter(c=>c.folderId===src.fid),P=[];const cap=Math.max(1200,max/Math.max(1,C.length));
  for(const c of C.slice(0,30)){let t='';
    try{const f=typeof getFiche==='function'&&getFiche(c.id);if(f&&f.content)t+=stripT(f.content).slice(0,cap*.6)+'\n';}catch(e){}
    try{const r=W.kcStudyRec&&await W.kcStudyRec(c.id);if(r&&r.segs){let s='';const st=Math.max(1,Math.ceil(r.segs.reduce((a,x)=>a+(x.t||'').length,0)/(cap*.7)));r.segs.forEach((x,i)=>{if(x.t&&i%st===0)s+=x.t+'\n';});t+=s.slice(0,cap*.7);}}catch(e){}
    if(t.length<cap*.7)questions.filter(q=>q.courseId===c.id).slice(0,80).forEach(q=>{const a=(q.answers||[])[q.correct];if(a&&t.length<cap)t+='- '+stripT(q.question)+' → '+stripT(typeof a==='object'?a.text:a)+(q.expl?' ('+stripT(q.expl).slice(0,200)+')':'')+'\n';});
    if(t.trim())P.push('## '+c.name+'\n'+t.trim());}
  return P.join('\n\n').slice(0,max);
}
const srcName=s=>s?(s.cid?((courses.find(c=>c.id===s.cid)||{}).name||''):s.fid?((folders.find(f=>f.id===s.fid)||{}).name||''):s.topic||''):'';

/* ═════════ IA ═════════ */
let CTL=null;
const stopAI=()=>{if(CTL){CTL.abort();CTL=null;}};
const engine=()=>W.KAI&&W.KAI.hasKey()?'gemini':W.KFAST&&W.KFAST.hasKey()?'groq':'free';
async function ai(o){
  const ctl=CTL=new AbortController(),signal=ctl.signal,M=o.msgs||[{role:'user',text:o.text||'Commence.',img:o.img}],E=[];let er;
  if(W.KAI&&W.KAI.hasKey())E.push(()=>W.KAI.stream({system:o.system,contents:M.map(m=>({role:m.role==='model'?'model':'user',parts:[].concat(m.img?[].concat(m.img).map(u=>({inlineData:{mimeType:(u.match(/^data:([^;]+)/)||[])[1]||'image/jpeg',data:u.split(',')[1]}})):[],[{text:m.text||'Voici.'}])})),fast:!o.slow,maxTokens:o.max||4000,signal,onText:o.onText}));
  const ms=M.map(m=>({role:m.role,text:m.text||'Voici.',img:Array.isArray(m.img)?m.img[0]:m.img}));
  if(W.KFAST&&W.KFAST.hasKey())E.push(()=>W.KFAST.groq({system:o.system,msgs:ms,maxTokens:Math.min(o.max||3000,6000),signal,onText:o.onText}));
  if(W.KFAST&&!(Array.isArray(M[0].img)&&M[0].img.length>1))E.push(async()=>{for(let k=0;;k++)try{return await W.KFAST.free({system:o.system,msgs:ms,signal,onText:o.onText,timeout:60000});}catch(e){if(e.kind!=='rate'||k>3)throw e;o.note&&o.note('L’IA gratuite fait une pause de quelques secondes…');await new Promise((r,j)=>{const t=setTimeout(r,5000);signal.addEventListener('abort',()=>{clearTimeout(t);const x=new Error('stop');x.name='AbortError';j(x);},{once:true});});}});
  for(const f of E)try{return await f();}catch(e){if(signal.aborted||e&&e.name==='AbortError'){const x=new Error('stop');x.name='AbortError';throw x;}er=e;console.warn('[exo] IA',e&&e.message);}
  throw er||new Error('Aucune IA disponible');
}
/* réponse en JSON. L'IA du site ne répond pas : l'étudiant peut activer une clé, réessayer, ou faire la demande dans Gemini / ChatGPT / Claude */
async function json(o){
  const read=t=>{const r=W.KIA&&W.KIA.parseJSON(t);const v=r&&r.v;if(!v||o.ok&&!o.ok(v))return null;return v;};
  if(o.hand)return new Promise((ok,ko)=>relayIt(o,read,ok,ko));   /* l'étudiant a choisi Claude, Gemini ou ChatGPT */
  let why='';
  for(let k=0;k<2;k++)try{const t=await ai(k?Object.assign({},o,{system:o.system+'\n\nIMPORTANT : ta réponse précédente était illisible. Réponds uniquement avec le JSON demandé, complet.'}):o),v=read(t);if(v)return v;why='sa réponse était incomplète';}catch(e){if(e.name==='AbortError')throw e;why=e.message;break;}
  if(o.quiet)throw new Error(why);
  return hand(o,read,why);
}
const stopErr=()=>{const x=new Error('stop');x.name='AbortError';return x;};
function hand(o,read,why){return new Promise((ok,ko)=>{let act=null;
  const dl=W.kcDlg({title:'L’IA du site ne répond pas',icon:'cloud_off',sub:why?'Raison : '+why:'',body:`<div class="kxo-hand"><button type="button" data-h="re">${ic('refresh')}<span><b>Réessayer</b><small>L’IA gratuite est parfois très demandée.</small></span></button>${engine()!=='gemini'?`<button type="button" data-h="key">${ic('key')}<span><b>Activer Gemini</b><small>Gratuit, une minute, une seule fois. Plus rapide et plus précis.</small></span></button>`:''}<button type="button" data-h="copy">${ic('content_copy')}<span><b>Le faire dans Gemini, ChatGPT ou Claude</b><small>La demande est copiée, tu recolles la réponse ici.</small></span></button></div>`,foot:false,
    onOpen(bg){bg.addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b){act=b.dataset.h;dl.close();}});CLEAN.push(()=>{if(bg.isConnected)dl.close();});},
    onClose(){setTimeout(async()=>{if(!act)return ko(stopErr());
      if(act==='key'){try{await W.KAI.openKeyDialog();}catch(e){}}
      if(act!=='copy'){json(o).then(ok,ko);return;}
      relayIt(o,read,ok,ko);},200);}});});}
function relayIt(o,read,ok,ko){const M=o.msgs||[{role:'user',text:o.text||'',img:o.img}],img=M.some(m=>m.img&&m.img.length);let done=false;
  W.KIA.relay({title:o.title||'Exercice',icon:'exercise',color:'#2B5CFF',prompt:o.system+'\n\n'+M.map(m=>(M.length>1?(m.role==='model'?'TOI : ':'ÉTUDIANT : '):'')+(m.text||'')).join('\n\n')+(o.raw?'':'\n\nRéponds uniquement avec le JSON demandé, dans un bloc de code.'),pdfNote:img?'Ici : joins <b>'+(o.imgNote||'ta photo')+'</b>.':'',
    parse(t){const v=o.raw?(String(t).trim().length>60?String(t):null):read(t);return v?{state:'ok',msg:'Réponse lue',data:v}:{state:'err',msg:'Je ne trouve pas la réponse demandée : copie tout le message de l’IA.'};},saveLabel:'Continuer',onSave(v){done=true;ok(v);}});
  const t=setInterval(()=>{if(!$('kia-dlg')){clearInterval(t);if(!done)ko(stopErr());}},400);}
const LANG=()=>{const l=LS('kp_exo_lang','auto');return l==='auto'?'Écris dans la langue du cours fourni (français s’il n’y en a pas).':'Écris en '+l+'.';};
const JS='Réponds UNIQUEMENT avec un objet JSON valide (guillemets doubles, pas de commentaire, pas de texte autour). Les formules s’écrivent en LaTeX entre $…$, avec chaque barre oblique inversée doublée (\\\\frac).';

/* ═════════ écran ═════════ */
const R={};let CUR=null,CLEAN=[];
const root=()=>$('kxo-root');
const on=()=>{const s=$('screen-exo');return s&&s.classList.contains('active');};
function clean(){CLEAN.forEach(f=>{try{f();}catch(e){}});CLEAN=[];stopAI();dictStop();}
/* page d'exercice : t titre, k petit mot, body HTML, btns HTML ; renvoie l'élément du corps */
function page(o){
  if(!on()&&typeof showScreen==='function')showScreen('exo');
  const r=root();r.className='wrap kxo'+(o.cls?' '+o.cls:'');
  r.innerHTML=`<div class="hub-header kc-pagehead k176-h"><button class="hub-back" data-x-back aria-label="Retour">${ic('arrow_back')}</button><div class="k176-ht"><p class="hub-kicker">${esc(o.k||'S’exercer')}</p><h1 class="hub-title">${esc(o.t)}</h1></div>${o.btns||''}</div><div class="kxo-b">${o.body||''}</div>`;
  r.querySelector('[data-x-back]').onclick=async()=>{if(o.guard&&o.guard()&&!(await kcConfirm(o.ask||'Quitter cet exercice ?',{ok:'Quitter'})))return;clean();(o.back||hub)();};
  if(o.top!==false)W.scrollTo(0,0);
  const b=r.querySelector('.kxo-b');if(W.kcMath)W.kcMath(b);return b;
}
const math=e=>{if(W.kcMath)W.kcMath(e);return e;};
const wait=(t,s)=>`<div class="kxo-wait" role="status"><i></i><b>${t}</b><small>${s||''}</small><button type="button" class="btn btn-g btn-sm" data-stop>Arrêter</button></div>`;
function waiting(b,t,s){b.innerHTML=wait(t,s);b.querySelector('[data-stop]').onclick=()=>stopAI();return x=>{const e=b.querySelector('.kxo-wait small');if(e)e.textContent=x;};}

/* ── page de choix ── */
const WHO={'*':'Pour tout le monde'};
function order(){const p=prof(),A=Object.keys(R).map(id=>Object.assign({id},R[id]));return {all:A.filter(x=>x.fil==='*'),me:A.filter(x=>x.fil!=='*'&&x.fil.includes(p)),oth:A.filter(x=>x.fil!=='*'&&!x.fil.includes(p))};}
const card=x=>`<button type="button" class="kia-kind" data-exo="${x.id}" style="--c:${x.c}"><span class="kia-kind-ic">${ic(x.ic)}</span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></button>`;
const names=x=>x.fil.slice(0,3).map(f=>((W.KC_PROFS||{})[f]||{}).n).filter(Boolean).join(', ');
function secHTML(){const o=order();return `<section class="kxo-sec"><h2 class="k176-sec">S’exercer <small>${esc(PF())}</small></h2><div class="kia-kinds">${o.me.concat(o.all).map(card).join('')}</div>${o.oth.length?`<details class="kxo-oth"><summary>${ic('expand_more')}Les exercices des autres filières <em>${o.oth.length}</em></summary><div class="kia-kinds">${o.oth.map(x=>card(Object.assign({},x,{d:x.d+' ('+names(x)+')'}))).join('')}</div></details>`:''}</section>`;}
function histHTML(){const h=Object.values(LS('kp_exo_h',{})).filter(x=>x&&R[x.k]).sort((a,b)=>b.d-a.d).slice(0,8);if(!h.length)return '';
  return `<section class="kxo-sec"><h2 class="k176-sec">Mes derniers exercices</h2><div class="kxo-hist">${h.map(x=>`<button type="button" data-exo="${x.k}" data-t="${esc(x.t||'')}">${ic(R[x.k].ic)}<span><b>${esc(R[x.k].t)}</b><small translate="no">${esc(x.t||'')}</small></span><em>${x.s==null?'':n10(x.s)+'/10'}</em></button>`).join('')}</div></section>`;}
function hub(){clean();CUR=null;const b=page({t:'S’exercer',k:'Atelier IA',body:secHTML()+histHTML(),back:()=>showScreen('atelier')});b.onclick=e=>{const x=e.target.closest('[data-exo]');if(x)open(x.dataset.exo,{topic:x.dataset.t||''});};}
function open(k,o){clean();o=o||{};if(!k||!R[k]){if(o.topic||o.cid)return pickFor(o);hub();return;}CUR=k;R[k].go(o);}
/* depuis Mon planning : « S'exercer » sur un thème → on choisit l'exercice */
function pickFor(o){const b=page({t:o.topic||srcName(o)||'S’exercer',k:'S’exercer sur ce thème',body:secHTML(),back:()=>(W.kcPlanOpen?W.kcPlanOpen():hub())});b.onclick=e=>{const x=e.target.closest('[data-exo]');if(x)open(x.dataset.exo,o);};}

/* ── réglages communs ── o = {k, t, src:1, photo:1, opts:[[clé,label,[[v,l]…],défaut]], hint, start(cfg)} */
function setup(o){
  const pre=o.o||{},S={mode:pre.cid||pre.fid?'cours':pre.topic||o.free?'sujet':o.photo?'photo':courses.length?'cours':'sujet',cid:pre.cid||'',fid:'',topic:pre.topic||'',imgs:[],lv:'auto'},sv=LS('kp_exo_set',{})[o.k]||{};
  (o.opts||[]).forEach(x=>{S[x[0]]=x[2].some(y=>y[0]===sv[x[0]])?sv[x[0]]:x[3];});
  if(o.modes&&!o.modes.includes(S.mode))S.mode=o.modes[0];
  const MD={photo:['add_a_photo','Une photo'],texte:['edit_note','Je l’écris'],cours:['menu_book','Un de mes cours'],sujet:['topic','Un sujet']},modes=o.modes||['cours','sujet'];
  const b=page({t:o.t,k:o.kick||'S’exercer',back:o.back,body:`<div class="kxo-set"><p class="kxo-lead">${o.lead}</p><div class="kxo-card" data-src></div><div class="kxo-card" data-opt></div><button type="button" class="btn btn-p kxo-go" data-go>${ic('play_arrow')}${o.goT||'Commencer'}</button><p class="kxo-eng"></p></div>`});
  const seg=(k,L,v)=>`<div class="kxo-seg" role="group">${L.map(x=>`<button type="button" data-f="${k}" data-v="${esc(x[0])}" aria-pressed="${String(v)===String(x[0])}">${x[2]?ic(x[2]):''}${esc(x[1])}</button>`).join('')}</div>`;
  const draw=()=>{
    const s=b.querySelector('[data-src]'),F=folders.filter(f=>!f.isAnnale);
    s.hidden=!!o.nosrc;
    if(!o.nosrc)s.innerHTML=(modes.length>1?seg('mode',modes.map(m=>[m,MD[m][1],MD[m][0]]),S.mode):'')+
      (S.mode==='cours'?`<select class="fi" data-i="crs" aria-label="Cours"><option value="">Choisir un cours ou une matière…</option>${F.map(f=>{const C=courses.filter(c=>c.folderId===f.id);return C.length?`<optgroup label="${esc(f.name)}"><option value="f:${esc(f.id)}"${S.fid===f.id?' selected':''}>Toute la matière</option>${C.map(c=>`<option value="${esc(c.id)}"${S.cid===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</optgroup>`:'';}).join('')}</select>`
      :S.mode==='sujet'?`<input class="fi" data-i="topic" maxlength="160" placeholder="${esc(o.ph||'Ex. : la responsabilité civile, les dérivées, la respiration…')}" value="${esc(S.topic)}">`
      :S.mode==='texte'?`<textarea class="fi" data-i="txt" rows="5" placeholder="Colle ou écris ton exercice ici">${esc(S.txt||'')}</textarea>`
      :`<div class="kxo-ph">${S.imgs.map((u,i)=>`<span><img src="${u}" alt="Photo ${i+1}"><button type="button" data-rm="${i}" aria-label="Enlever">${ic('close')}</button></span>`).join('')}<button type="button" class="kxo-add" data-add>${ic('add_a_photo')}<b>${S.imgs.length?'Une autre photo':'Prendre ou choisir une photo'}</b><small>Tu peux aussi la coller ou la glisser ici</small></button></div>`);
    b.querySelector('[data-opt]').innerHTML=(o.nolv?'':`<div class="kxo-row"><b>Niveau</b>${seg('lv',[['auto','Auto · '+LV[Math.round(lv(o.k,name()))].toLowerCase()]].concat(LV.map((x,i)=>[i,x])),S.lv)}</div>`)+(o.opts||[]).map(x=>`<div class="kxo-row"><b>${x[1]}</b>${seg(x[0],x[2],S[x[0]])}</div>`).join('');
    b.querySelector('[data-opt]').hidden=o.nolv&&!(o.opts||[]).length;
    const e=engine();b.querySelector('.kxo-eng').innerHTML=o.noai?'':e==='gemini'?`${ic('check_circle')}Gemini est activé sur cet appareil.`:e==='groq'?`${ic('bolt')}L’IA rapide est activée sur cet appareil.`:`${ic('info')}Tu utilises l’IA gratuite sans clé, un peu lente. <button type="button" data-key>Activer Gemini, gratuit</button>`;
  };
  const name=()=>S.mode==='cours'?srcName({cid:S.cid,fid:S.fid}):S.mode==='sujet'?S.topic:'';
  const add=async F=>{for(const f of [...F].filter(f=>/^image\//.test(f.type||'')||/\.hei[cf]$/i.test(f.name||'')).slice(0,6-S.imgs.length))try{S.imgs.push(await shrink(f));}catch(e){say('Cette photo est illisible ici. Enregistre-la en JPG','err');}draw();};
  b.onclick=async e=>{const f=e.target.closest('[data-f]');
    if(f){S[f.dataset.f]=/^\d+$/.test(f.dataset.v)?+f.dataset.v:f.dataset.v;draw();return;}
    if(e.target.closest('[data-add]')){photo(add);return;}const rm=e.target.closest('[data-rm]');if(rm){S.imgs.splice(+rm.dataset.rm,1);draw();return;}
    if(e.target.closest('[data-key]')){try{await W.KAI.openKeyDialog();}catch(x){}draw();return;}
    if(e.target.closest('[data-go]')){
      if(!o.nosrc){if(S.mode==='cours'&&!S.cid&&!S.fid)return miss('[data-i=crs]','Choisis d’abord un cours');if(S.mode==='sujet'&&!S.topic.trim()&&!o.free)return miss('[data-i=topic]','Écris d’abord le sujet');if(S.mode==='texte'&&(S.txt||'').trim().length<8)return miss('[data-i=txt]','Écris d’abord l’exercice');if(S.mode==='photo'&&!S.imgs.length)return miss('.kxo-add','Ajoute d’abord une photo');}
      const a=LS('kp_exo_set',{});a[o.k]={};(o.opts||[]).forEach(x=>{a[o.k][x[0]]=S[x[0]];});SS('kp_exo_set',a);
      clean();o.start(Object.assign({},S,{name:name(),l:S.lv==='auto'?lv(o.k,name()):S.lv,auto:S.lv==='auto'}));}};
  const miss=(s,t)=>{say(t,'err');const x=b.querySelector(s);if(x)x.focus();};
  b.oninput=b.onchange=e=>{const i=e.target.dataset.i;if(!i)return;const v=e.target.value;if(i==='crs'){S.fid=v.startsWith('f:')?v.slice(2):'';S.cid=S.fid?'':v;if(e.type==='change')draw();}else S[i]=v;};
  if(modes.includes('photo')){const pst=e=>{const F=[...((e.clipboardData||{}).files||[])];if(F.length&&S.mode==='photo'){e.preventDefault();add(F);}};D.addEventListener('paste',pst);CLEAN.push(()=>D.removeEventListener('paste',pst));b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();S.mode='photo';add(e.dataTransfer.files);};}
  draw();
}
function photo(cb){const i=D.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.onchange=()=>cb(i.files);i.click();}
async function shrink(f,max){const b=await createImageBitmap(f),k=Math.min(1,(max||1600)/Math.max(b.width,b.height)),c=D.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85);}

/* ── dictée ── le texte dit s'ajoute dans la zone */
let DC=null;
function dictStop(){const X=DC;DC=null;if(!X)return;X.btn.classList.remove('on');X.btn.innerHTML=ic('mic');if(X.rec)try{X.rec.onend=null;X.rec.stop();}catch(e){}else{if(X.cut)X.cut();try{W.kcMic.off();}catch(e){}}}
async function dict(ta,btn,lang,done){
  if(DC){const s=DC.btn===btn;dictStop();if(s)return;}
  const X=DC={btn,ta},lg=(lang||D.documentElement.lang||'fr').slice(0,2),put=t=>{t=String(t||'').trim();if(!t)return;ta.value=(ta.value.trim()?ta.value.trim()+' ':'')+t;ta.dispatchEvent(new Event('input',{bubbles:true}));if(done)done(t);};
  btn.classList.add('on');btn.innerHTML=ic('stop_circle');
  try{if(!W.kcMic)await W.KNeed('oral');const M=W.kcMic;if(DC!==X)return;if(M.busy())throw new Error('Termine d’abord ton oral.');
    if(M.kind()==='web'){const RR=W.SpeechRecognition||W.webkitSpeechRecognition,r=X.rec=new RR();r.lang={fr:'fr-FR',es:'es-ES',en:'en-US',pt:'pt-PT',it:'it-IT',de:'de-DE',ca:'ca-ES'}[lg]||lg;r.continuous=true;r.interimResults=false;
      r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)put(e.results[i][0].transcript);};
      r.onerror=e=>{if(/network|service|language/.test(e.error)){M.noWeb();dictStop();dict(ta,btn,lang,done);}else if(/not-allowed|audio-capture/.test(e.error)){dictStop();say('Le micro est bloqué : autorise-le avec le cadenas, à gauche de l’adresse','err');}};
      r.onend=()=>{if(DC===X)setTimeout(()=>{try{if(DC===X)r.start();}catch(e){}},150);};r.start();return;}
    const V={on:false,b:[],pre:[],sil:0,voi:0,fl:.004};
    const cut=X.cut=()=>{const B=V.b;V.b=[];V.on=false;V.voi=0;if(B.length<8)return;const f=new Float32Array(B.reduce((s,x)=>s+x.length,0));let k=0;B.forEach(x=>{f.set(x,k);k+=x.length;});btn.classList.add('w');M.text(f,{lang:lg,hint:'réponse d’un étudiant'}).then(t=>{if(!M.bad(t))put(t);}).catch(()=>say('Je n’ai pas compris cette phrase','err')).then(()=>btn.classList.remove('w'));};
    await M.on((f,l)=>{if(!f||DC!==X)return;const th=Math.max(.008,V.fl*3);if(!V.on&&l<th)V.fl=V.fl*.97+l*.03;if(!V.on){V.pre.push(f);if(V.pre.length>12)V.pre.shift();V.voi=l>th?V.voi+1:Math.max(0,V.voi-1);if(V.voi>=3){V.on=true;V.b=V.pre;V.pre=[];V.sil=0;}return;}V.b.push(f);V.sil=l<th*.8?V.sil+40:0;if(V.sil>=900||V.b.length>625)cut();});
  }catch(e){dictStop();say(((e&&e.message)||'Le micro ne marche pas').slice(0,140),'err');}
}

/* ── discussion ── {who, ic, c, lang, ph, onSend(txt), quick:[…]} */
function chat(host,o){
  host.innerHTML=`<div class="kxo-chat"><div class="kxo-msgs" aria-live="polite" translate="no"></div>${o.quick?`<div class="kxo-quick">${o.quick.map(q=>`<button type="button">${esc(q)}</button>`).join('')}</div>`:''}<form class="kxo-in"><button type="button" class="kxo-mic" aria-label="Parler" title="Parler">${ic('mic')}</button><textarea rows="1" placeholder="${esc(o.ph||'Ta réponse…')}"></textarea><button class="btn btn-p" aria-label="Envoyer">${ic('arrow_upward')}</button></form></div>`;
  const M=host.querySelector('.kxo-msgs'),f=host.querySelector('form'),ta=f.querySelector('textarea');let busy=false;
  const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(180,ta.scrollHeight)+'px';};
  const add=(r,t,x)=>{const e=D.createElement('div');e.className='kxo-m '+r;e.innerHTML=(r==='ia'?`<span class="kxo-av" style="--c:${(x&&x.c)||o.c}">${ic((x&&x.ic)||o.ic)}</span>`:'')+`<div>${r==='ia'?`<small>${esc((x&&x.who)||o.who)}</small>`:''}<p></p></div>`;const p=e.querySelector('p');p.textContent=t;if(r==='ia'&&o.say){const s=D.createElement('button');s.type='button';s.className='kxo-say';s.title='Écouter';s.setAttribute('aria-label','Écouter');s.innerHTML=ic('volume_up');s.onclick=()=>W.kcSay&&W.kcSay(p.textContent,{lang:o.lang||'fr'});e.appendChild(s);}M.appendChild(e);math(p);M.scrollTop=M.scrollHeight;return p;};
  const send=async t=>{t=String(t||'').trim();if(!t||busy)return;dictStop();add('me',t);ta.value='';grow();lock(true);const w=add('ia','…');w.classList.add('dots');try{const r=await o.onSend(t,x=>{w.classList.remove('dots');w.textContent=x;M.scrollTop=M.scrollHeight;});w.parentElement.parentElement.remove();if(r){add('ia',r.t||r,r.x);if(o.say&&LS('kp_exo_voice',0)&&W.kcSay)W.kcSay(r.t||r,{lang:o.lang||'fr'});}}catch(e){w.parentElement.parentElement.remove();if(e.name!=='AbortError')say('L’IA ne répond pas : '+e.message,'err');}lock(false);if(!matchMedia('(pointer:coarse)').matches)ta.focus();};
  const lock=v=>{busy=v;f.classList.toggle('busy',v);f.querySelector('.btn').disabled=v;};
  f.onsubmit=e=>{e.preventDefault();send(ta.value);};ta.oninput=grow;ta.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(ta.value);}};
  f.querySelector('.kxo-mic').onclick=e=>dict(ta,e.currentTarget,o.lang);
  const q=host.querySelector('.kxo-quick');if(q)q.onclick=e=>{const b=e.target.closest('button');if(b)send(b.textContent);};
  return {add,send,lock,focus:()=>ta.focus(),end(){f.remove();if(q)q.remove();},busy:()=>busy};
}

/* ── fin : note /100, historique, niveau, XP ── o={k,t,s,l,auto,txt,groups:[[icône,titre,[lignes],classe]],again,body} */
function end(o){
  const s=o.s==null?null:Math.max(0,Math.min(100,Math.round(o.s)));let xp=0;
  if(s!=null){const h=LS('kp_exo_h',{}),id=Date.now().toString(36)+Math.random().toString(36).slice(2,5);h[id]={k:o.k,t:String(o.t||'').slice(0,80),s,l:Math.round(o.l||0),d:Date.now()};
    const K=Object.keys(h).sort((a,b)=>h[b].d-h[a].d);K.slice(150).forEach(x=>delete h[x]);SS('kp_exo_h',h);
    if(!o.kept)setLv(o.k,o.t,s>=85?.5:s>=70?.25:s<35?-.5:s<50?-.25:0);
    xp=gain(o.k,Math.round(4+s/10*1.6));}
  const L=lv(o.k,o.t);
  const g=(o.groups||[]).filter(x=>x[2]&&x[2].length).map(x=>`<section class="kxo-gr ${x[3]||''}"><h3>${ic(x[0])}${esc(x[1])}</h3><ul translate="no">${x[2].map(y=>`<li>${typeof y==='string'?esc(y):`<b>${esc(y[0])}</b>${y[1]?`<span>${esc(y[1])}</span>`:''}`}</li>`).join('')}</ul></section>`).join('');
  const b=page({t:o.title||R[o.k].t,k:'Bilan',back:hub,body:`<div class="kxo-end">${s!=null?`<div class="kxo-score ${s>=70?'hi':s>=45?'mi':'lo'}"><strong>${n10(s)}</strong><span>/10</span></div>`:''}<div><p translate="no">${esc(o.txt||'')}</p>${s!=null?`<small>${xp?'+'+xp+' XP · ':''}Prochain niveau : ${LV[Math.round(L)]}</small>`:''}</div></div>${g}${o.body||''}<div class="kxo-acts">${o.again?`<button type="button" class="btn btn-p" data-again>${ic('replay')}${o.againT||'Recommencer'}</button>`:''}${(o.acts||[]).map((a,i)=>`<button type="button" class="btn btn-g" data-act="${i}">${ic(a[0])}${esc(a[1])}</button>`).join('')}<button type="button" class="btn btn-g" data-hub>${ic('apps')}Autre exercice</button></div>`});
  b.onclick=e=>{const x=e.target.closest('button');if(!x)return;if(x.dataset.again!=null)o.again();else if(x.dataset.hub!=null)hub();else if(x.dataset.act)(o.acts[+x.dataset.act][2])(x);};
  if(s!=null&&s>=85&&typeof W.kcConfetti==='function')W.kcConfetti();
  return b;
}
/* 60 XP par exercice et par jour au plus */
function gain(k,x){try{const d=new Date().toDateString();let o=LS('kp_exo_xp',{});if(o.d!==d)o={d};const v=Math.min(x,60-(o[k]||0));if(v<=0||typeof gamAward!=='function')return 0;o[k]=(o[k]||0)+v;SS('kp_exo_xp',o);gamAward(v,'bonus',null,{silent:true});return v;}catch(e){return 0;}}
/* chrono : appelle tick(secondes restantes) puis fin() */
function timer(sec,tick,fin){let t0=Date.now(),lim=sec*1000,dead=false;const i=setInterval(()=>{const r=Math.max(0,Math.ceil((lim-(Date.now()-t0))/1000));tick(r);if(!r&&!dead){dead=true;clearInterval(i);fin();}},200);const T={stop(){clearInterval(i);dead=true;},left:()=>Math.max(0,(lim-(Date.now()-t0))/1000),more(s){lim+=s*1000;}};CLEAN.push(T.stop);tick(sec);return T;}
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

W.KX={reg:(id,o)=>{R[id]=o;},R,ai,json,relayIt,JS,LANG,page,setup,chat,end,lv,setLv,LV,forAI,matter,srcName,wait,waiting,stopAI,dict,dictStop,photo,shrink,timer,mmss,gain,shuf,esc,ic,pl,say,LS,SS,prof,PF,year,math,hub,open,clean,onClean:f=>CLEAN.push(f),engine,n10,secHTML,stopErr};
W.kcExo=open;

/* ═════════ 1. L'exercice à l'infini ═════════ */
const INF_SYS=c=>`Tu fabriques des exercices d'entraînement pour un étudiant. ${forAI(c.l)}
On te donne UN exercice modèle. Fabrique ${c.n} NOUVEAUX exercices du MÊME type : même compétence, même forme de question, mais d'autres nombres, d'autres phrases, un autre contexte. Jamais deux fois les mêmes données.${c.old.length?`\nDéjà donnés, à ne pas refaire : ${c.old.slice(-8).join(' | ')}`:''}
RÈGLES
- Choisis des données qui donnent un résultat propre. Refais le calcul avant d'écrire la réponse.
- « expr » : quand la réponse est un nombre, écris le calcul complet avec UNIQUEMENT les nombres de l'énoncé, en écriture simple (ex. "(5+sqrt(5^2-4*1*6))/(2*1)", "1500*(1+3/100)^4"). Le site le recalcule : si ça ne tombe pas sur « rep », l'exercice est jeté.
- « verif » : pour une équation, une primitive ou un résultat qu'on peut contrôler, une égalité à tester en remplaçant x par la réponse (ex. "x^2-5*x+6=0"). Sinon "".
- Plusieurs réponses attendues (deux solutions, un tableau) : « rep » = la liste séparée par « ; », « expr » = la liste des calculs dans le même ordre, séparés par « ; ».
- Réponse qui n'est pas un nombre (grammaire, conjugaison, écriture comptable, rédaction) : « expr » = "", et « autres » = les autres réponses acceptées.
- « etapes » : 3 à 6 étapes très courtes. « aide » = l'idée de l'étape sans la faire ; « fait » = l'étape faite. La dernière étape donne la réponse.
- « unite » : l'unité attendue ou "".
${LANG()} ${JS}
{"type":"nom court du type d'exercice","exos":[{"enonce":"…","rep":"…","expr":"…","verif":"…","autres":["…"],"unite":"…","etapes":[{"aide":"…","fait":"…"}]}]}`;
const listN=t=>String(t||'').split(/;|\bou\b|\bet\b/).map(x=>x.trim()).filter(Boolean);
/* le site refait le calcul : 'ok' vérifié, 'txt' pas un calcul, 'ko' faux */
function check(x){
  const K=W.KCalc;if(!x||!x.enonce||!x.rep||!Array.isArray(x.etapes)||!x.etapes.length)return 'ko';
  const A=listN(x.rep),B=listN(x.expr);if(!x.expr||!B.length)return x.verif&&ver(x.verif,A)===true?'ok':A.every(a=>isFinite(K.num(a))&&/\d/.test(a))?'nb':'txt';
  if(A.length!==B.length)return 'ko';
  for(let i=0;i<A.length;i++){const a=K.num(A[i]),b=K.val(B[i]);if(!isFinite(b)||!isFinite(a)||!K.same(a,b,.006))return 'ko';}
  if(x.verif&&ver(x.verif,A)===false)return 'ko';
  /* les nombres du calcul doivent venir de l'énoncé (ou être des constantes de méthode : 1, 2, 4, 100…) */
  const nums=t=>(String(t).replace(/(\d)[ \u202f\u00a0](?=\d{3}(?!\d))/g,'$1').replace(/\{,\}/g,'.').replace(/(\d),(\d)/g,'$1.$2').match(/\d+(?:\.\d+)?/g)||[]).map(Number),E=new Set(nums(x.enonce));
  const big=nums(x.expr).filter(n=>n>12&&![60,100,180,360,1000,3600,24,273,273.15].includes(n));if(big.length&&!big.some(n=>E.has(n)))return 'ko';
  return 'ok';
}
function ver(eq,A){const K=W.KCalc,p=String(eq).split('=');if(p.length!==2)return null;try{for(const a of A){const x=K.num(a),L=K.parse(p[0]),Rr=K.parse(p[1]),v=[...new Set(L.vars.concat(Rr.vars))];if(v.length>1)return null;const o={};if(v[0])o[v[0]]=x;const l=L.f(o),r=Rr.f(o);if(!isFinite(l)||!isFinite(r))return null;if(Math.abs(l-r)>Math.max(1e-6,.02*Math.max(1,Math.abs(l),Math.abs(r),Math.abs(x))))return false;}return true;}catch(e){return null;}}
/* réponses qu'on ne peut pas recalculer : une 2e résolution, sans voir la 1re, doit donner pareil */
async function twice(L){
  const T=L.filter(x=>x._v==='nb'||x._v==='txt');if(!T.length)return;
  try{const r=await json({quiet:1,system:`Tu résous des exercices, avec soin, sans rien expliquer. ${JS}\n{"rep":["réponse 1","réponse 2"]}`,text:T.map((x,i)=>(i+1)+'. '+x.enonce).join('\n\n'),ok:v=>Array.isArray(v.rep)});
    T.forEach((x,i)=>{const o=r.rep[i];x._v=o!=null&&eq(x,String(o))?'ok2':x._v==='nb'?'ko':'txt';});}catch(e){if(e.name==='AbortError')throw e;T.forEach(x=>{if(x._v==='nb')x._v='ko';});}
}
const flat=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[$«»"“”'’.,!?;:()\s-]+/g,' ').trim();
function eq(x,t){const K=W.KCalc,A=listN(x.rep),a=A.map(K.num);
  if(a.every(isFinite)&&A.every(z=>/\d/.test(z))){const B=listN(t).map(K.num).filter(isFinite);if(B.length!==a.length)return false;const u=B.slice();return a.every(v=>{const i=u.findIndex(w=>K.same(w,v,.012));if(i<0)return false;u.splice(i,1);return true;});}
  const f=flat(t);return !!f&&[x.rep].concat(x.autres||[]).some(r=>flat(r)===f);}
async function infGen(S,b){
  for(let k=0;k<3;k++){
    const c={l:S.l,n:3,old:S.done.map(x=>x.enonce.slice(0,60))};
    const v=await json({title:'L’exercice à l’infini',system:INF_SYS(c)+(S.mat&&!S.model?'\n\nCOURS\n'+S.mat:''),msgs:[{role:'user',text:S.model?'EXERCICE MODÈLE :\n'+S.model:S.imgs.length?'Voici la photo de l’exercice modèle.':'Choisis toi-même un type d’exercice d’application typique sur : '+S.name,img:S.imgs.length&&!S.model?S.imgs:undefined}],quiet:!b&&S.q.length>0,ok:x=>Array.isArray(x.exos)&&x.exos.length,note:b&&S.note});
    const L=v.exos.slice(0,6);L.forEach(x=>{x._v=check(x);});await twice(L.filter(x=>x._v!=='ko'));
    S.bad+=L.filter(x=>x._v==='ko').length;const G=L.filter(x=>x._v!=='ko');
    if(v.type&&!S.type)S.type=String(v.type).slice(0,80);
    if(G.length){if(!S.model&&S.imgs.length)S.model=G[0].enonce;S.q.push(...G);return;}
  }
  throw new Error('trois essais, et le site a trouvé des erreurs de calcul à chaque fois');
}
R.infini={t:'L’exercice à l’infini',ic:'all_inclusive',c:'#2B5CFF',fil:'*',d:'Donne un exercice, le site en fabrique d’autres du même type. Bloqué ? Seulement l’étape suivante.',go(o){
  setup({k:'infini',t:'L’exercice à l’infini',o,photo:!o.topic&&!o.cid,modes:['photo','texte','sujet','cours'],lead:'Montre un exercice de maths, de physique, de compta, de grammaire… Tu en reçois d’autres du même type, avec d’autres nombres ou d’autres phrases.',ph:'Ex. : équations du second degré, écritures d’amortissement, subjonctif…',goT:'Fabriquer des exercices',async start(c){
    const S={l:c.l,auto:c.auto,name:c.name,q:[],done:[],bad:0,imgs:c.mode==='photo'?c.imgs:[],model:c.mode==='texte'?c.txt.trim():'',type:'',run:0,ok:0,n:0,mat:''};
    const back=()=>R.infini.go({});
    const b=page({t:'L’exercice à l’infini',back,guard:()=>S.n>0&&!S.over,ask:'Arrêter la série ? Tu auras quand même ton bilan avec le bouton « Terminer ».'});
    S.note=waiting(b,'Je fabrique tes exercices…','Chaque résultat est recalculé par le site avant de t’être montré.');
    try{if(c.mode==='cours')S.mat=await matter({cid:c.cid,fid:c.fid});await infGen(S,1);}catch(e){fail(b,e,()=>R.infini.go({topic:c.topic}));return;}
    infShow(S);}});}};
function fail(b,e,re){if(!b.isConnected)return;if(e.name==='AbortError'){re();return;}b.innerHTML=`<div class="kxo-wait">${ic('error')}<b>Ça n’a pas marché</b><small>${esc(e.message||'')}</small><button type="button" class="btn btn-p btn-sm">Réessayer</button></div>`;b.querySelector('button').onclick=re;}
function infShow(S){
  const x=S.q.shift();if(!x){const b=page({t:'L’exercice à l’infini',back:()=>R.infini.go({})});S.note=waiting(b,'Je prépare la suite…','');(S.next||infGen(S,1)).then(()=>infShow(S),e=>fail(b,e,()=>infShow(S)));S.next=null;return;}
  if(S.q.length<2&&!S.next){S.next=infGen(S).catch(()=>{}).then(()=>{S.next=null;});}
  S.done.push(x);S.n++;let step=0,shown=[],half=false,tries=0,over=false;
  const V={ok:['verified','Résultat recalculé par le site'],ok2:['verified','Résolu deux fois, même réponse'],txt:['info','Réponse de l’IA, vérifie avec ton cours']}[x._v]||['info',''];
  const b=page({t:S.type||'L’exercice à l’infini',k:'Exercice '+S.n+' · '+LV[Math.round(S.l)],back:()=>R.infini.go({}),btns:`<button type="button" class="btn btn-g" data-fin>${ic('flag')}Terminer</button>`,
    body:`<div class="kxo-ex"><div class="kxo-card kxo-q" translate="no"><p>${esc(x.enonce)}</p></div><ol class="kxo-steps" translate="no"></ol>
    <form class="kxo-ans"><input class="fi" placeholder="Ta réponse${x.unite?' (en '+esc(x.unite)+')':''}" autocomplete="off" aria-label="Ta réponse"><button class="btn btn-p">Vérifier</button></form><div class="kxo-fb" role="status"></div>
    <div class="kxo-acts"><button type="button" class="btn btn-g" data-step>${ic('footprint')}Je bloque : l’étape suivante</button><button type="button" class="btn btn-g" data-lv="-1">${ic('trending_down')}Plus facile</button><button type="button" class="btn btn-g" data-lv="1">${ic('trending_up')}Plus dur</button></div>
    <p class="kxo-eng">${ic(V[0])}${V[1]}</p></div>`});
  const inp=b.querySelector('input'),fb=b.querySelector('.kxo-fb'),ol=b.querySelector('.kxo-steps'),sb=b.querySelector('[data-step]');
  root().querySelector('[data-fin]').onclick=()=>fin(S);
  const lab=()=>{const st=x.etapes[step];sb.disabled=!st;sb.innerHTML=ic('footprint')+(half?'Montre-moi cette étape':step?'L’étape suivante':'Je bloque : l’étape suivante');};
  const next=()=>{const st=x.etapes[step];if(!st)return;if(!half&&st.aide&&st.aide!==st.fait){ol.insertAdjacentHTML('beforeend',`<li class="hint"><p>${esc(st.aide)}</p></li>`);half=true;}else{const li=half?ol.lastElementChild:ol.appendChild(D.createElement('li'));li.className='';li.innerHTML=(st.aide&&st.aide!==st.fait?`<small>${esc(st.aide)}</small>`:'')+`<p>${esc(st.fait||st.aide)}</p>`;half=false;step++;}math(ol);lab();};
  const close=good=>{over=true;const help=step/x.etapes.length,pt=good?Math.max(.2,1-help*.7-(tries>1?.2:0)):0;S.ok+=pt;S.run=good&&!step?S.run+1:0;
    if(S.auto){if(S.run>=2){S.l=Math.min(4,S.l+.6);S.run=0;S.q=[];}else if(!good||help>.6)S.l=Math.max(0,S.l-.4);}
    b.querySelector('.kxo-ans').remove();b.querySelector('.kxo-acts').innerHTML=`<button type="button" class="btn btn-p" data-next>${ic('arrow_forward')}Exercice suivant</button><button type="button" class="btn btn-g" data-all>${ic('list_alt')}Voir toute la solution</button>`;b.querySelector('[data-next]').focus();};
  b.querySelector('form').onsubmit=async e=>{e.preventDefault();const t=inp.value.trim();if(!t||over)return;tries++;let ok=eq(x,t);
    if(!ok&&x._v!=='ok'&&!isFinite(W.KCalc.num(x.rep))){fb.className='kxo-fb';fb.textContent='Je compare avec la réponse attendue…';try{const r=await json({quiet:1,system:`Tu corriges une réponse d'étudiant. Elle est juste si elle dit la même chose que la réponse attendue, même écrite autrement. ${JS}\n{"juste":true,"mot":"une phrase courte qui dit ce qui va ou ne va pas, sans donner la réponse"}`,text:`Énoncé : ${x.enonce}\nRéponse attendue : ${x.rep}\nRéponse de l'étudiant : ${t}`});ok=!!r.juste;if(!ok)fb.dataset.m=r.mot||'';}catch(z){if(z.name==='AbortError')return;}}
    if(ok){fb.className='kxo-fb ok';fb.innerHTML=ic('check_circle')+'<b>Juste.</b> <span translate="no">'+esc(x.rep)+(x.unite?' '+esc(x.unite):'')+'</span>';math(fb);close(true);}
    else{fb.className='kxo-fb ko';fb.innerHTML=ic('close')+`<span>${esc(fb.dataset.m||(tries>1?'Toujours pas. Demande l’étape suivante, elle ne donne pas toute la solution.':'Pas encore. Relis tes données, ou demande l’étape suivante.'))}</span>`+(tries>1?'<button type="button" class="btn btn-g btn-sm" data-give>Voir la réponse</button>':'');inp.select();}};
  b.onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.step!=null)next();
    else if(t.dataset.give!=null){fb.innerHTML=`<span>La réponse était <b translate="no">${esc(x.rep)}${x.unite?' '+esc(x.unite):''}</b></span>`;math(fb);close(false);}
    else if(t.dataset.all!=null){while(x.etapes[step])next();t.remove();}
    else if(t.dataset.next!=null)infShow(S);
    else if(t.dataset.lv){S.l=Math.max(0,Math.min(4,Math.round(S.l)+ +t.dataset.lv));S.auto=false;S.q=[];S.next=null;S.n--;S.done.pop();say('Niveau : '+LV[Math.round(S.l)]);infShow(S);}};
  lab();if(!matchMedia('(pointer:coarse)').matches)inp.focus();
}
function fin(S){const n=S.done.length-(/* exercice affiché pas répondu */$('kxo-root').querySelector('.kxo-ans')?1:0);if(!n){R.infini.go({});return;}clean();
  end({k:'infini',t:S.name||S.type,s:S.ok/n*100,l:S.l,txt:`${pl(n,'exercice')} de type « ${S.type||S.name} ». Une étape demandée enlève un peu de points, jamais tout.`,again:()=>{S.done=S.done.slice(-8);S.ok=0;S.n=0;S.done=[];infShow(S);},againT:'Continuer la série',groups:S.bad?[['shield',`${pl(S.bad,'exercice écarté','exercices écartés')} par le site`,['Le calcul de l’IA ne tombait pas juste : tu ne les as pas vus.']]]:[]});}

/* ═════════ 2. L'élève qui ne comprend rien ═════════ */
const NAIF=[['Léo','12 ans, curieux, il prend tout au pied de la lettre'],['Mamie Jeanne','78 ans, aucune étude, beaucoup de bon sens, elle compare tout à la cuisine et au jardin'],['Sam','camarade de classe qui a séché tous les cours et confond les mots proches']];
R.naif={t:'L’élève qui ne comprend rien',ic:'psychology_alt',c:'#D97706',fil:'*',d:'Les rôles sont inversés : tu expliques, l’IA demande « mais pourquoi ? » et glisse parfois une erreur.',go(o){
  setup({k:'naif',t:'L’élève qui ne comprend rien',o,lead:'Explique ton cours à quelqu’un qui part de zéro. Il pose des questions, et parfois il répète de travers : à toi de le corriger. À la fin, tu vois ce que tu n’as pas su expliquer.',opts:[['who','À qui expliques-tu ?',NAIF.map((x,i)=>[i,x[0]]),0],['n','Durée',[[5,'Courte'],[9,'Normale'],[14,'Longue']],9]],async start(c){
    const P=NAIF[c.who],H=[],err=[];let turn=0,over=false;
    const b=page({t:P[0]+' ne comprend rien',k:c.name,back:()=>R.naif.go({}),guard:()=>H.length>2&&!over,btns:`<button type="button" class="btn btn-g" data-fin>${ic('flag')}Terminer</button>`});
    waiting(b,P[0]+' s’installe…','');let mat='';try{mat=await matter({cid:c.cid,fid:c.fid},W.KAI.hasKey()?30000:6000);}catch(e){}
    if(!b.isConnected)return;
    const sys=()=>`Tu joues un personnage : ${P[0]}, ${P[1]}. L'étudiant te fait cours sur « ${c.name} ». ${forAI(c.l)}
TU NE SAIS RIEN du sujet. Tu ne donnes jamais la bonne explication, tu ne félicites pas, tu ne corriges pas.
À chaque message : 1 à 3 phrases courtes, parlées, dans ton caractère, avec UNE seule question. Attrape le point le plus flou de ce qu'il vient de dire : un mot technique jamais défini, un « parce que » qui manque, un lien sauté. Varie : « mais pourquoi ? », « ça veut dire quoi, … ? », « et si … ? », « donc c'est comme … ? ».
${turn&&turn%3===2?'CETTE FOIS : reformule ce qu’il a dit avec UNE erreur précise et plausible (cause et effet inversés, deux notions confondues, mauvaise condition), l’air sûr de toi. Mets-la dans « erreur ».':'Cette fois, pas d’erreur volontaire.'}
${err.length&&!err[err.length-1].v?`Au tour d'avant tu avais glissé cette erreur : « ${err[err.length-1].mis} ». Dis dans « corrige » si l'étudiant l'a corrigée.`:''}
Le cours, pour choisir tes questions (n'en révèle rien) :\n${mat||'(pas de cours fourni)'}
${LANG()} ${JS}
{"dit":"ce que tu dis","erreur":{"mis":"l'affirmation fausse","juste":"la vérité en une phrase"} ou null,"corrige":true ou false ou null}`;
    b.innerHTML=`<div class="kxo-talk"><div class="kxo-meter"><i></i></div><div data-c></div></div>`;
    const ch=chat(b.querySelector('[data-c]'),{who:P[0],ic:c.who===1?'elderly_woman':c.who===2?'sentiment_confused':'child_care',c:'#D97706',ph:'Explique avec tes mots…',say:1,quick:['Je ne sais pas','Attends, je reprends depuis le début'],async onSend(t){
      H.push({role:'user',text:t});const v=await json({title:'L’élève qui ne comprend rien',system:sys(),msgs:H.slice(-14).map(h=>h.role==='model'?{role:'model',text:h.text}:h),max:500,ok:x=>!!x.dit});
      if(err.length&&!err[err.length-1].v)err[err.length-1].v=v.corrige===true?1:2;
      if(v.erreur&&v.erreur.mis)err.push({mis:String(v.erreur.mis),juste:String(v.erreur.juste||''),v:0});
      H.push({role:'model',text:v.dit});turn++;b.querySelector('.kxo-meter i').style.width=Math.min(100,turn/c.n*100)+'%';
      if(turn>=c.n)setTimeout(()=>bilan(),1600);return v.dit;}});
    const hi=[`Salut ! On m’a dit que tu connaissais « ${c.name} ». C’est quoi, au juste ? Fais simple, je n’y connais rien.`,`Bonjour mon petit. « ${c.name} », ça me dit quelque chose, mais je n’ai jamais compris. Tu m’expliques ?`,`J’ai raté tous les cours sur « ${c.name} ». Tu me le racontes depuis le début ?`][c.who];
    H.push({role:'user',text:'(L’étudiant s’assoit à côté de toi.)'},{role:'model',text:hi});ch.add('ia',hi);ch.focus();
    const bilan=async()=>{if(over||!b.isConnected)return;if(H.filter(h=>h.role==='user').length<2){R.naif.go({});return;}over=true;ch.end();const tr=H.slice(1).map(h=>(h.role==='model'?P[0]:'ÉTUDIANT')+' : '+h.text).join('\n');waiting(b,'Je relis ton explication…','');
      try{const v=await json({title:'Le bilan de ton explication',system:`Tu es professeur. Un étudiant vient d'expliquer « ${c.name} » à quelqu'un qui n'y connaît rien. ${forAI(c.l)} Compare ce qu'il a dit au cours. Sois juste et précis : cite ses mots, pas de compliments vagues.
« flou » = ce qu'il n'a pas su expliquer ou a dit faux (question restée sans vraie réponse, mot jamais défini, raisonnement sauté), avec l'explication attendue en une ou deux phrases. « oublis » = ce qui est important dans le cours et qu'il n'a jamais abordé. note sur 100.
COURS\n${mat||'(pas de cours : appuie-toi sur tes connaissances)'}
${LANG()} ${JS}
{"note":0,"resume":"2 phrases","solide":["…"],"flou":[{"point":"…","attendu":"…"}],"oublis":["…"],"a_revoir":"par quoi commencer"}`,text:tr,max:1800,ok:x=>x.resume});
        const E=err.filter(x=>x.v);
        end({k:'naif',t:c.name,s:v.note,l:c.l,txt:v.resume,groups:[['help','Ce que tu n’as pas su expliquer',(v.flou||[]).map(x=>typeof x==='string'?x:[x.point,x.attendu]),'ko'],['bug_report','Les erreurs que '+P[0]+' avait glissées',E.map(x=>[(x.v===1?'Corrigée : ':'Laissée passer : ')+x.mis,x.v===1?'':x.juste]),'mi'],['visibility_off','Jamais abordé',v.oublis||[]],['check_circle','Bien expliqué',v.solide||[],'ok'],['flag','Pour commencer',v.a_revoir?[v.a_revoir]:[]]],again:()=>R.naif.go({cid:c.cid,topic:c.topic})});
      }catch(e){over=false;fail(b,e,()=>{over=false;bilan();});}};
    root().querySelector('[data-fin]').onclick=bilan;}});}};

/* ═════════ 3. Le plan en 5 minutes ═════════ */
const FORM={
  diss:['Dissertation',[['acc','Accroche et problématique',2],['p1','I. Première partie',1,['A.','B.']],['p2','II. Deuxième partie',1,['A.','B.']],['p3','III. Troisième partie (si ton plan en a une)',1,['A.','B.']],['ccl','Conclusion',2]]],
  cas:['Cas pratique',[['faits','Les faits utiles, qualifiés',2],['pb','Le problème de droit',2],['regle','La règle applicable (textes, jurisprudence, conditions)',3],['app','L’application aux faits',3],['ccl','La solution',2]]],
  expo:['Exposé',[['acc','Accroche : pourquoi ce sujet ?',2],['p1','1. Ce que je montre d’abord',2],['p2','2. Ce que je montre ensuite',2],['p3','3. L’exemple ou le document qui frappe',2],['ccl','La phrase que le public retient',2]]],
  clin:['Cas clinique',[['pb','Le problème principal et les signes d’alerte',2],['bil','Le bilan : ce que je cherche, dans quel ordre',3],['hyp','Mes hypothèses, de la plus grave à la plus probable',2],['obj','Mes objectifs',2],['ttt','Ma prise en charge et comment je la réévalue',3]]]};
const FD={droit:'cas',lettres:'diss',eco:'diss',psy:'expo',prepa:'diss',lycee:'diss',sciences:'expo',info:'expo'};
R.plan5={t:'Le plan en 5 minutes',ic:'timer',c:'#059669',fil:'*',d:'Un sujet au hasard, un chrono, tu écris seulement le plan. L’IA dit ce qui manque, d’après ton cours.',go(o){
  const san=((W.KC_PROFS||{})[prof()]||{}).g==='sante';
  setup({k:'plan5',t:'Le plan en 5 minutes',o,free:1,lead:'Tu n’écris que le plan. À la fin, l’IA le compare à ton cours : ce qui est là, ce qui manque, ce qui est hors sujet.',ph:'Laisse vide pour un sujet surprise de ta filière',opts:[['f','Exercice',Object.keys(FORM).filter(k=>k!=='clin'||san).map(k=>[k,FORM[k][0]]),san?'clin':FD[prof()]||'diss'],['m','Chrono',[[3,'3 min'],[5,'5 min'],[10,'10 min'],[0,'Sans']],5]],goT:'Tirer un sujet',async start(c){
    const F=FORM[c.f],B=((W.KX_BANK||{}).plan||{})[prof()]||((W.KX_BANK||{}).plan||{}).autre||[],b=page({t:'Le plan en 5 minutes',back:()=>R.plan5.go({})});let mat='',suj=null;
    const bank=B.filter(x=>x[0]===c.f);
    if(c.mode==='sujet'&&!c.topic.trim()&&bank.length){const s=bank[Math.random()*bank.length|0];suj={sujet:s[1],contexte:s[2]||''};}
    else{waiting(b,'Je tire un sujet…','');try{mat=await matter({cid:c.cid,fid:c.fid},W.KAI.hasKey()?40000:6500);
      suj=await json({title:'Un sujet au hasard',system:`Donne UN sujet de ${F[0].toLowerCase()} comme à l'examen, sur : ${c.name||PF()}. ${forAI(c.l)} Tire-le au hasard (graine ${Math.random().toString(36).slice(2,7)}) : évite le sujet le plus évident.${c.f==='cas'||c.f==='clin'?' Donne une situation concrète de 6 à 10 lignes, avec des détails utiles et un ou deux détails inutiles.':''}${mat?' Il doit pouvoir se traiter avec ce cours :\n'+mat:''}\n${LANG()} ${JS}\n{"sujet":"…","contexte":"la situation ou une citation d'appui, sinon vide"}`,text:'Donne le sujet.',max:900,ok:x=>x.sujet});}catch(e){fail(b,e,()=>R.plan5.go({}));return;}}
    planWrite(c,F,suj,mat);}});}};
function planWrite(c,F,suj,mat){
  let over=false;const go=F[1];
  const b=page({t:'Ton plan',k:F[0],back:()=>R.plan5.go({}),guard:()=>!over&&[...b.querySelectorAll('textarea')].some(x=>x.value.trim()),btns:c.m?`<div class="kxo-clock" role="timer"><b>${mmss(c.m*60)}</b></div>`:'',
    body:`<div class="kxo-card kxo-q" translate="no"><p><b>${esc(suj.sujet)}</b></p>${suj.contexte?`<p>${esc(suj.contexte)}</p>`:''}</div><div class="kxo-plan">${go.map(g=>`<div class="kxo-pp"><label for="kxp-${g[0]}">${esc(g[1])}</label><textarea id="kxp-${g[0]}" data-p="${g[0]}" rows="${g[2]}" placeholder="${g[3]?'Le titre de la partie':'En quelques mots'}"></textarea>${(g[3]||[]).map((s,i)=>`<div class="kxo-sub"><span>${s}</span><textarea rows="1" data-p="${g[0]}${'ab'[i]}" aria-label="${esc(g[1])} ${s}"></textarea></div>`).join('')}</div>`).join('')}</div>
    <div class="kxo-acts"><button type="button" class="btn btn-p" data-ok>${ic('check')}J’ai fini, corrige-moi</button><button type="button" class="btn btn-g" data-new>${ic('casino')}Un autre sujet</button></div>`});
  const ck=root().querySelector('.kxo-clock'),T=c.m?timer(c.m*60,r=>{if(ck){ck.firstChild.textContent=mmss(r);ck.classList.toggle('low',r<=30);}},()=>{b.querySelectorAll('textarea').forEach(x=>{x.readOnly=true;});say('Temps écoulé : ton plan est figé');b.querySelector('[data-new]').outerHTML=`<button type="button" class="btn btn-g" data-more>${ic('more_time')}Encore 1 minute</button>`;}):null;
  b.addEventListener('input',e=>{const t=e.target;if(t.tagName==='TEXTAREA'){t.style.height='auto';t.style.height=t.scrollHeight+2+'px';}});
  b.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA')e.stopPropagation();});
  if(!matchMedia('(pointer:coarse)').matches)b.querySelector('textarea').focus();
  const val=()=>go.map(g=>{const q=k=>(b.querySelector(`[data-p="${k}"]`)||{value:''}).value.trim();return g[1]+' : '+(q(g[0])||'(vide)')+(g[3]||[]).map((s,i)=>'\n   '+s+' '+(q(g[0]+'ab'[i])||'(vide)')).join('');}).join('\n');
  b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.new!=null){if(T)T.stop();R.plan5.go({cid:c.cid,topic:c.topic});return;}
    if(t.dataset.more!=null){b.querySelectorAll('textarea').forEach(x=>{x.readOnly=false;});t.remove();timer(60,r=>{ck.firstChild.textContent=mmss(r);},()=>b.querySelectorAll('textarea').forEach(x=>{x.readOnly=true;}));return;}
    if(t.dataset.ok==null)return;if([...b.querySelectorAll('textarea')].every(x=>!x.value.trim())){say('Écris au moins une partie','err');return;}
    const P=val(),used=T?Math.round(c.m*60-T.left()):0;if(T)T.stop();over=true;const keep=b.innerHTML,vals=[...b.querySelectorAll('textarea')].map(x=>x.value);
    waiting(b,'Je compare ton plan au cours…','');
    try{const v=await json({title:'Correction du plan',system:`Tu corriges un PLAN de ${F[0].toLowerCase()} écrit en ${c.m||10} minutes : tu ne juges ni la rédaction ni l'orthographe, seulement les idées, l'ordre et le lien avec le sujet. ${forAI(c.l)}
Règle : ce qui manque doit venir du cours fourni${mat?'':' (ici, pas de cours : de ce qu’un étudiant de ce niveau doit savoir)'}, avec la place exacte où l'ajouter. Ne dis pas qu'une idée manque si elle est là avec d'autres mots. Un plan différent du tien peut être très bon. note sur 100.${c.f==='cas'?' Vérifie surtout : qualification des faits, conditions de la règle toutes citées, application condition par condition.':''}
${mat?'COURS\n'+mat+'\n':''}${LANG()} ${JS}
{"note":0,"resume":"2 phrases directes","bien":["…"],"manque":[{"idee":"…","ou":"dans quelle partie, et pourquoi"}],"hors":["idée hors sujet ou mal placée, et où la mettre"],"modele":"un plan possible, court, avec I/II et A/B, une ligne par idée"}`,text:`SUJET : ${suj.sujet}\n${suj.contexte||''}\n\nPLAN DE L'ÉTUDIANT\n${P}`,max:2200,ok:x=>x.resume});
      end({k:'plan5',t:c.name||suj.sujet,s:v.note,l:c.l,txt:v.resume,groups:[['playlist_add','Ce qui manque',(v.manque||[]).map(x=>typeof x==='string'?x:[x.idee,x.ou]),'ko'],['wrong_location','Hors sujet ou mal placé',v.hors||[],'mi'],['check_circle','Bien vu',v.bien||[],'ok']],body:`<details class="kxo-det"><summary>${ic('expand_more')}Ton plan${used?' ('+mmss(used)+')':''}</summary><pre translate="no">${esc(P)}</pre></details>${v.modele?`<details class="kxo-det"><summary>${ic('expand_more')}Un plan possible</summary><pre translate="no">${esc(v.modele)}</pre></details>`:''}`,again:()=>R.plan5.go({cid:c.cid,topic:c.topic}),againT:'Un autre sujet'});
    }catch(x){over=false;if(!b.isConnected)return;b.innerHTML=keep;b.querySelectorAll('textarea').forEach((a,i)=>{a.value=vals[i];a.readOnly=false;});if(x.name!=='AbortError')say('L’IA ne répond pas : ton plan est gardé, réessaie','err');}};
}

/* ═════════ 4. Le procès ═════════ */
R.proces={t:'Le procès',ic:'gavel',c:'#7C3AED',fil:['droit'],d:'Tu reçois une affaire et tu plaides : les faits, la règle, la conclusion. L’IA joue l’avocat d’en face.',go(o){
  setup({k:'proces',t:'Le procès',o,free:1,lead:'Tu défends ton client. Plaidoirie, réponse de l’avocat adverse, réplique, puis le jugement et ce que tu aurais dû dire.',ph:'Ex. : rupture de contrat, vice caché… ou vide pour une affaire surprise',opts:[['side','Tu défends',[['dem','Celui qui attaque'],['def','Celui qui se défend'],['hz','Au hasard']],'hz'],['n','Répliques',[[1,'1'],[2,'2'],[3,'3']],2]],goT:'Prendre l’affaire',async start(c){
    const b=page({t:'Le procès',back:()=>R.proces.go({})});const side=c.side==='hz'?(Math.random()<.5?'dem':'def'):c.side;let mat='',A=null;
    const B=((W.KX_BANK||{}).proces||[]).filter(x=>Math.abs(x.l-c.l)<1.6);
    if(c.mode==='sujet'&&!c.topic.trim()&&B.length)A=B[Math.random()*B.length|0];
    else{waiting(b,'Le greffe prépare ton dossier…','');try{mat=await matter({cid:c.cid,fid:c.fid},W.KAI.hasKey()?40000:6000);
      A=await json({title:'Le procès',system:`Tu écris un dossier d'entraînement au plaidoyer pour un étudiant en droit. Sujet : ${c.name||'au choix'}. ${forAI(c.l)} Affaire fictive, réaliste, discutable des deux côtés (chacun a au moins deux vrais arguments). Faits datés et précis, un ou deux détails inutiles. N'indique pas la règle dans les faits. Droit français sauf si le cours dit autre chose. N'invente jamais un numéro d'article : si tu n'es pas sûr, décris la règle sans numéro.${mat?'\nCOURS\n'+mat:''}\n${LANG()} ${JS}\n{"titre":"X contre Y","juridiction":"…","faits":"8 à 14 lignes","dem":"nom et ce qu'il demande","def":"nom et ce qu'il veut","regles":["règle, avec son texte si tu en es sûr"],"pour":["argument du demandeur"],"contre":["argument du défendeur"]}`,text:'Donne le dossier.',max:2200,ok:x=>x.faits&&x.dem&&x.def});}catch(e){fail(b,e,()=>R.proces.go({}));return;}}
    trial(c,A,side,mat);}});}};
function trial(c,A,side,mat){
  let n=0,over=false;const H=[],me=side==='dem'?A.dem:A.def,him=side==='dem'?A.def:A.dem;
  const file=`<div class="kxo-card kxo-q" translate="no"><p><b>${esc(A.titre)}</b> <small>${esc(A.juridiction||'')}</small></p><p>${esc(A.faits)}</p><p class="kxo-side">${ic('balance')}<span>Tu défends : <b>${esc(me)}</b></span></p></div>`;
  const b=page({t:'Ta plaidoirie',k:A.titre,back:()=>R.proces.go({}),guard:()=>!over&&(H.length||[...b.querySelectorAll('textarea')].some(x=>x.value.trim())),body:file+`<div class="kxo-plan">${[['f','Les faits qui comptent',3,'Seulement ceux qui servent ton client, qualifiés'],['r','La règle',3,'Le texte ou la jurisprudence, et ses conditions'],['a','L’application et ta conclusion',4,'Condition par condition, puis ce que tu demandes au juge']].map(x=>`<div class="kxo-pp"><label for="kxt-${x[0]}">${x[1]}</label><div class="kxo-ta"><textarea id="kxt-${x[0]}" rows="${x[2]}" placeholder="${x[3]}"></textarea><button type="button" class="kxo-mic" data-mic aria-label="Parler" title="Parler">${ic('mic')}</button></div></div>`).join('')}</div><div class="kxo-acts"><button type="button" class="btn btn-p" data-ok>${ic('record_voice_over')}Plaider</button></div>`});
  b.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA')e.stopPropagation();});
  b.onclick=async e=>{const m=e.target.closest('[data-mic]');if(m){dict(m.previousElementSibling,m);return;}if(!e.target.closest('[data-ok]'))return;
    const v=['f','r','a'].map(k=>$('kxt-'+k).value.trim());if(!v[2]||!v[1]){say('Il faut au moins la règle et ta conclusion','err');return;}
    const t='FAITS : '+v[0]+'\nRÈGLE : '+v[1]+'\nAPPLICATION ET CONCLUSION : '+v[2];dictStop();
    b.innerHTML=file+'<div data-c></div>';
    const ch=chat(b.querySelector('[data-c]'),{who:'Avocat adverse',ic:'person',c:'#7C3AED',ph:'Ta réplique…',say:1,async onSend(x){H.push({role:'user',text:x});const r=await json({title:'L’avocat adverse',system:`Tu es l'avocat de : ${him}. Affaire :\n${A.faits}\nRègles en jeu : ${(A.regles||[]).join(' ; ')}\nTon confrère défend : ${me}. ${forAI(c.l)}
Réponds comme à l'audience, en 60 à 120 mots : attaque le point le plus faible de ce qu'il vient de dire (condition oubliée, fait mal qualifié, preuve absente), puis avance un argument pour ton client. Loyal : jamais de faux texte ni de faux fait. N'invente pas de numéro d'article. Finis par une question directe.${mat?'\nCOURS\n'+mat.slice(0,9000):''}\n${LANG()} ${JS}\n{"dit":"…"}`,msgs:H.slice(),max:700,ok:y=>y.dit});H.push({role:'model',text:r.dit});n++;if(n>c.n)setTimeout(judge,900);else if(n===c.n)setTimeout(()=>say('Dernière réplique avant le jugement'),500);return r.dit;}});
    ch.send(t);
    const judge=async()=>{if(over)return;over=true;ch.end();b.querySelector('[data-c]').insertAdjacentHTML('beforeend','<div data-w></div>');const w=b.querySelector('[data-w]');waiting(w,'Le tribunal délibère…','');
      try{const r=await json({title:'Le jugement',system:`Tu es juge et professeur de droit. Affaire :\n${A.faits}\nRègles : ${(A.regles||[]).join(' ; ')}\nArguments possibles du demandeur : ${(A.pour||[]).join(' ; ')}. Du défendeur : ${(A.contre||[]).join(' ; ')}.
L'étudiant défendait : ${me}. ${forAI(c.l)} Rends un jugement court et motivé, puis note SA plaidoirie sur 100 : faits qualifiés, règle exacte et complète, application condition par condition, réponse à l'adversaire, conclusion. Tu peux donner raison à son client et lui mettre une mauvaise note, et l'inverse. Signale toute règle fausse qu'il a citée.${mat?'\nCOURS\n'+mat.slice(0,12000):''}\n${LANG()} ${JS}
{"note":0,"jugement":"3 à 5 phrases","gagne":true,"bien":["…"],"manque":[{"point":"…","dire":"la phrase qu'il aurait fallu dire"}],"erreurs":["règle ou fait faux, et la vérité"]}`,text:H.map(h=>(h.role==='user'?'ÉTUDIANT':'ADVERSAIRE')+' : '+h.text).join('\n\n'),max:1800,ok:x=>x.jugement});
        end({k:'proces',t:c.name||A.titre,s:r.note,l:c.l,title:r.gagne?'Ton client gagne':'Ton client perd',txt:r.jugement,groups:[['report','À corriger',r.erreurs||[],'ko'],['playlist_add','Ce qu’il fallait dire',(r.manque||[]).map(x=>typeof x==='string'?x:[x.point,x.dire]),'mi'],['check_circle','Bien plaidé',r.bien||[],'ok'],['menu_book','Les règles de l’affaire',A.regles||[]]],again:()=>R.proces.go({cid:c.cid,topic:c.topic}),againT:'Une autre affaire'});
      }catch(e){over=false;fail(w,e,()=>{w.remove();judge();});}};};
}

/* ═════════ 5. Trouve la faille ═════════ */
R.faille={t:'Trouve la faille',ic:'troubleshoot',c:'#DB2777',fil:['psy','med','kine','inf','pharma','sciences','sf','veto','dent'],d:'Une étude qui a l’air sérieuse, avec un défaut caché. À toi de le trouver avant la correction.',go(o){
  setup({k:'faille',t:'Trouve la faille',o,free:1,noai:0,lead:'Lis l’étude comme un relecteur. Au début on te propose des défauts possibles, ensuite tu écris la faille toi-même.',ph:'Ex. : mémoire, sommeil, douleur… ou vide pour une étude surprise',opts:[['n','Études',[[3,'3'],[5,'5'],[8,'8']],3]],async start(c){
    const S={i:0,ok:0,L:[],R:[]},B=shuf(((W.KX_BANK||{}).faille||[]).filter(x=>Math.abs(x.l-c.l)<1.7)),seen=new Set(LS('kp_exo_seen',[]));let mat=null;
    const surprise=c.mode==='sujet'&&!c.topic.trim();
    if(surprise)S.L=B.sort((a,b)=>seen.has(a.id)-seen.has(b.id)).slice(0,c.n);
    const next=async()=>{
      const b=page({t:'Trouve la faille',k:'Étude '+(S.i+1)+' sur '+c.n,back:()=>R.faille.go({}),guard:()=>S.i>0});let x=S.L[S.i];
      if(!x){waiting(b,'J’écris une étude…','');try{if(mat==null)mat=await matter({cid:c.cid,fid:c.fid},W.KAI.hasKey()?25000:5000);
        x=await json({title:'Trouve la faille',system:`Écris le résumé d'une étude FICTIVE en ${PF()} sur « ${c.name||'un thème au choix'} », crédible, chiffrée, avec UNE faille de méthode principale (parmi : pas de groupe témoin, groupes non comparables, pas de tirage au sort, variable confondue, corrélation prise pour une cause, échantillon trop petit ou biaisé, mesure non valide, pas d'aveugle, effet placebo, perdus de vue, comparaisons multiples, conclusion trop large, régression vers la moyenne, conflit d'intérêts qui oriente la mesure). ${forAI(c.l)} Plus le niveau est haut, plus la faille est discrète et plus il y a de détails rassurants. Le reste de l'étude doit être correct. Ne nomme aucune vraie personne ni vraie revue. Déjà utilisées : ${S.R.map(r=>r[0]).join(', ')||'aucune'}.${mat?'\nCOURS\n'+mat:''}\n${LANG()} ${JS}\n{"titre":"…","txt":"110 à 180 mots","faille":"nom court de la faille","pq":"pourquoi c'est un problème ici, 2 phrases","fix":"ce qu'il aurait fallu faire","faux":["3 autres défauts, plausibles mais absents de cette étude"]}`,text:'Donne une étude.',max:1300,ok:y=>y.txt&&y.faille&&(y.faux||[]).length>=2});}catch(e){fail(b,e,()=>R.faille.go({}));return;}S.L[S.i]=x;}
      if(!b.isConnected)return;if(x.id){seen.add(x.id);SS('kp_exo_seen',[...seen].slice(-60));}
      const qcm=c.l<2.2,opt=shuf([x.faille].concat(x.faux.slice(0,3)));
      b.innerHTML=`<article class="kxo-card kxo-study" translate="no"><h2>${esc(x.titre)}</h2><p>${esc(x.txt)}</p></article><h3 class="kxo-h">Quelle est la faille ?</h3>${qcm?`<div class="kxo-opts">${opt.map((t,i)=>`<button type="button" data-o="${i}"><span translate="no">${esc(t)}</span></button>`).join('')}</div>`:`<form class="kxo-ans"><textarea class="fi" rows="3" placeholder="Le défaut, et pourquoi il fausse la conclusion" aria-label="La faille"></textarea><button class="btn btn-p">Vérifier</button></form>`}<div class="kxo-fb" role="status"></div>`;
      const fb=b.querySelector('.kxo-fb');
      const done=(s,mot)=>{S.ok+=s;S.R.push([x.faille,s]);fb.className='kxo-fb '+(s>=.7?'ok':s>.2?'mi':'ko');fb.innerHTML=`<div translate="no"><p><b>${s>=.7?'Trouvé':s>.2?'Presque':'Pas celle-là'} : ${esc(x.faille)}</b></p>${mot?`<p>${esc(mot)}</p>`:''}<p>${esc(x.pq)}</p>${x.fix?`<p><b>Il aurait fallu :</b> ${esc(x.fix)}</p>`:''}</div><button type="button" class="btn btn-p">${S.i+1<c.n?'Étude suivante':'Voir le bilan'}</button>`;const nx=fb.querySelector('button');nx.focus();nx.onclick=()=>{S.i++;if(S.i<c.n)next();else end({k:'faille',t:c.name||'Études surprises',s:S.ok/c.n*100,l:c.l,txt:`${S.R.filter(r=>r[1]>=.7).length} faille${S.R.filter(r=>r[1]>=.7).length>1?'s':''} trouvée${S.R.filter(r=>r[1]>=.7).length>1?'s':''} sur ${c.n}.`,groups:[['search_off','À reconnaître la prochaine fois',S.R.map((r,i)=>[r,S.L[i]]).filter(r=>r[0][1]<.7).map(r=>[r[0][0],r[1].pq]),'ko'],['check_circle','Repérées',S.R.filter(r=>r[1]>=.7).map(r=>r[0]),'ok']],again:()=>R.faille.go({cid:c.cid,topic:c.topic})});};};
      if(qcm)b.querySelector('.kxo-opts').onclick=e=>{const t=e.target.closest('[data-o]');if(!t||t.parentElement.classList.contains('end'))return;t.parentElement.classList.add('end');b.querySelectorAll('[data-o]').forEach((y,i)=>{if(opt[i]===x.faille)y.classList.add('ok');else if(y===t)y.classList.add('ko');});done(opt[+t.dataset.o]===x.faille?1:0);};
      else{const f=b.querySelector('form');f.querySelector('textarea').addEventListener('keydown',e=>e.stopPropagation());f.onsubmit=async e=>{e.preventDefault();const t=f.querySelector('textarea').value.trim();if(!t)return;f.querySelector('button').disabled=true;fb.textContent='Je lis ta réponse…';let s=0,mot='';
        try{const r=await json({quiet:1,system:`Tu corriges : l'étudiant devait trouver la faille d'une étude. note de 0 à 100 : 100 = la bonne faille avec sa conséquence ; 60 = la bonne faille sans explication ; 30 = un autre vrai défaut de cette étude ; 0 = faux. ${LANG()} ${JS}\n{"note":0,"mot":"une phrase"}`,text:`Étude : ${x.txt}\nFaille attendue : ${x.faille} (${x.pq})\nRéponse : ${t}`,ok:y=>y.note!=null});s=r.note/100;mot=r.mot;}
        catch(z){if(z.name==='AbortError'){f.querySelector('button').disabled=false;return;}const K=flat(x.faille).split(' ').filter(w=>w.length>4);s=K.length&&K.filter(w=>flat(t).includes(w.slice(0,6))).length/K.length>=.5?.8:0;mot='L’IA ne répond pas : j’ai seulement comparé les mots.';}
        f.remove();done(s,mot);};}
    };next();}});}};
})();
