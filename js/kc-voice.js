/* =========================================================
   kc-voice.js — v85 (21 nov. 2026) : MODE AUDIO (le site lit à voix haute)
   Voix du navigateur (speechSynthesis), en français de préférence. Réglages kp_voice {voice, rate, wait, auto}.
   1. Quiz : bouton haut-parleur dans l'en-tête (#kv-qbtn) → lit chaque question et ses réponses (A, B, C…),
      puis la correction après ta réponse (pas pendant les annales).
   2. Mode écoute « mains libres » kcListen(source) : lit la question, laisse un temps pour réfléchir, donne la réponse
      et l'explication, puis passe à la suivante toute seule — pour réviser dans les transports ou en marchant.
      Sources : révision du jour / planning, questions difficiles, une matière, flashcards du jour (recto → verso).
      Lecteur #kv-pl (pause, précédent, suivant, vitesse, temps de réflexion). Touches de l'écran verrouillé (Media Session).
   3. Fiches : bouton « Écouter » sur la fiche d'un cours (#screen-fiche) → lit paragraphe par paragraphe (surligné).
   Entrées : carte « Mode audio » dans Outils (kcVoiceHub), bouton du quiz, bouton de la fiche.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const SY=window.speechSynthesis;
const L=['A','B','C','D','E','F','G','H'];
/* v214 : engine 'google' (kc-voix.js, la plus humaine) par défaut ; g14 = le choix a été fait depuis (avant : tout le monde passe une fois sur Google) */
function cfg(){const d={voice:'',rate:1,wait:6,auto:false,engine:'google',g:'f'};try{const c=JSON.parse(localStorage.getItem('kp_voice')||'{}');if(!c.g14)delete c.engine;return Object.assign(d,c);}catch(e){return d;}}
function setCfg(o){try{localStorage.setItem('kp_voice',JSON.stringify(Object.assign(cfg(),o)));}catch(e){}}
/* v223 : volume, couper et pause, les mêmes pour toutes les voix. Chaque moteur (kc-voix, kc-say, kc-tts) sort par kcVo.out(contexte) ;
   le volume ne vaut que pour ce que ce fichier fait lire (use) : « Expliquer » et le reste du site gardent leur niveau. « Couper » n'est pas enregistré. */
const OUTS=new Map(),VO=window.kcVo={paused:false,mute:false,use:false,
  level(){if(!VO.use)return 1;if(VO.mute)return 0;const v=+cfg().vol;return v>=0&&v<=1?v:1;},
  out(C){let g=OUTS.get(C);if(!g){g=C.createGain();g.connect(C.destination);OUTS.set(C,g);}g.gain.value=VO.level();return g;},
  apply(){OUTS.forEach((g,C)=>{try{g.gain.setTargetAtTime(VO.level(),C.currentTime,.02);}catch(e){g.gain.value=VO.level();}});}};
let SPK=false,SYSR=null;
const tell=()=>window.dispatchEvent(new CustomEvent('kc-voice'));
function setVol(v){v=Math.max(0,Math.min(1,v));VO.mute=v<.03;if(!VO.mute)setCfg({vol:v});VO.apply();if(SYSR)SYSR('vol');tell();}
function setMute(on){VO.mute=!!on;VO.apply();if(SYSR)SYSR('vol');tell();}
function setPause(on){if(VO.paused===!!on)return;VO.paused=!!on;OUTS.forEach((g,C)=>{try{on?C.suspend():C.resume();}catch(e){}});if(SYSR)SYSR(on?'hold':'go');tell();}
let VOICES=[];
function loadVoices(){if(!SY)return;VOICES=SY.getVoices()||[];}
if(SY){loadVoices();try{SY.addEventListener('voiceschanged',loadVoices);}catch(e){SY.onvoiceschanged=loadVoices;}}
/* v86 : les voix du système classées de la plus humaine à la plus robotique */
function vScore(v){
  const n=v.name||'';let s=0;
  if(/natural|neural|online/i.test(n))s+=60;
  if(/premium|enhanced|améliorée|mejorada|siri/i.test(n))s+=45;
  if(/google/i.test(n))s+=35;
  if(/(Amélie|Audrey|Aurélie|Marie|Denise|Henri|Julie|Vivienne|Eloise|Mónica|Monica|Paulina|Jorge|Marisol|Elvira|Alvaro|Samantha|Ava|Zoe|Jenny|Aria)/i.test(n))s+=12;
  if(/(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Zarvox|Trinoids|Whisper|Jester|Organ|Superstar|Ralph|Fred|Albert|Bad News|Good News|Junior|Kathy)/i.test(n))s-=60;
  if(/compact/i.test(n))s-=20;
  return s;
}
function byLang(lg){return VOICES.filter(x=>x.lang&&x.lang.toLowerCase().startsWith(lg)).sort((a,b)=>vScore(b)-vScore(a));}
function frVoices(){const v=byLang('fr');return v.length?v:VOICES;}
function pickVoice(){
  const c=cfg(),all=frVoices();
  return all.find(v=>v.name===c.voice)||all[0]||null;
}
/* langue d'un texte (fr / es / en) : les cours peuvent être en espagnol ou en anglais → voix adaptée */
function langOf(t){
  t=' '+String(t||'').toLowerCase()+' ';
  const n=re=>(t.match(re)||[]).length;
  const es=n(/[¿¡ñ]/g)*3+n(/\s(el|los|las|del|que|una|por|para|con|es|cuál|qué|según|son|como|más)\s/g);
  const en=n(/\s(the|and|of|is|which|what|with|for|are|this|that|from)\s/g);
  const fr=n(/\s(le|les|des|est|une|du|quelle|quel|pour|avec|dans|sont|qui|au|aux)\s/g)+n(/[àâçèêëîïôœùû]/g)*.5;
  return es>fr&&es>=en?'es':en>fr&&en>es?'en':'fr';
}
function voiceFor(lang){
  if(lang==='fr')return pickVoice();
  return byLang(lang)[0]||pickVoice();
}
/* texte propre à lire : sans HTML ni Markdown, flèches et symboles en mots */
function clean(t){
  const d=document.createElement('div');d.innerHTML=String(t||'');
  let s=(d.textContent||'').replace(/[#*_`>|~]+/g,' ').replace(/→|=>|->/g,' donne ').replace(/←/g,' vient de ').replace(/≥/g,' supérieur ou égal à ').replace(/≤/g,' inférieur ou égal à ')
    .replace(/\be\.g\./gi,'par exemple').replace(/\bcf\.\s*/gi,'voir ').replace(/\s+/g,' ').trim();
  return s;
}
/* lit une suite de morceaux ; renvoie une promesse (rejetée si on coupe) */
let TOKEN=0;
function chunkList(parts){
  const list=(Array.isArray(parts)?parts:[parts]).map(clean).filter(Boolean);
  /* Chrome coupe les phrases trop longues : découpe vers 220 caractères */
  const chunks=[];list.forEach(p=>{let r=p;while(r.length>220){let k=r.lastIndexOf('. ',220);if(k<80)k=r.lastIndexOf(', ',220);if(k<80)k=r.lastIndexOf(' ',220);chunks.push(r.slice(0,k+1));r=r.slice(k+1);}if(r.trim())chunks.push(r);});
  return chunks;
}
/* v86 : voix naturelle (kc-tts.js) si choisie et téléchargée ; sinon la meilleure voix du système */
let NAT_ASKED=false,NAT_DL=null;
function natId(lang){return window.KTTS?window.KTTS.voiceFor(lang,cfg().g):null;}
async function natDownload(id,silent){
  if(NAT_DL)return NAT_DL;
  const K=window.KTTS;if(!K)return false;
  let last=0;
  NAT_DL=K.download(id,(got,tot)=>{const p=Math.round(got*100/tot);if(p>=last+10){last=p;if(!silent)notify('Voix naturelle : téléchargement '+p+' %','ok');}window.dispatchEvent(new CustomEvent('kv-dl',{detail:{id,p}}));})
    .then(()=>{NAT_DL=null;if(!silent)notify('Voix naturelle prête : elle sera utilisée dès la prochaine phrase','ok');window.dispatchEvent(new CustomEvent('kv-dl',{detail:{id,p:100}}));return true;})
    .catch(e=>{NAT_DL=null;notify('La voix naturelle n’a pas pu être téléchargée ('+(e&&e.message||e)+') : voix du système utilisée','err');return false;});
  return NAT_DL;
}
async function natAsk(id){
  if(NAT_ASKED||NAT_DL||window.kcVoiceCmd&&window.kcVoiceCmd.on())return;NAT_ASKED=true;   /* v217 : pas de fenêtre au milieu d'une commande à la voix */
  if(window.kcSay){window.kcSay.offer('fr');return;}   /* v101 : on propose la voix HD */
  const ok=typeof kcConfirm==='function'?await kcConfirm('Pour une voix beaucoup plus humaine, City Work peut télécharger une voix naturelle ('+(window.KTTS.MB)+' Mo, une seule fois ; ensuite elle marche même hors ligne). En attendant, la voix de ton appareil lit.',{ok:'Télécharger la voix',icon:'record_voice_over'}):true;
  if(ok)natDownload(id);
}
function speak(parts,o){
  if(VO.paused)setPause(false);VO.use=true;VO.apply();SPK=true;const p=speak0(parts,o),my=TOKEN,end=()=>{if(my===TOKEN){SPK=false;VO.use=false;tell();}};
  tell();p.then(end,end);return p;
}
function speak0(parts,o){
  o=o||{};
  const my=++TOKEN;SYSR=null;if(SY)SY.cancel();if(window.KTTS)window.KTTS.stop();if(window.kcSay)window.kcSay.stop();if(window.kcVoix&&!o.keep)window.kcVoix.stop();
  const chunks=chunkList(parts);
  const lang=o.lang||langOf(chunks.join(' '));
  const c=cfg(),rate=o.rate||c.rate;
  if(!chunks.length)return Promise.resolve();
  if(c.engine==='google'&&window.kcVoix&&window.kcVoix.can())return window.kcVoix.speak(vxText(parts),{g:c.g,rate}).then(()=>{if(my!==TOKEN)throw 'stop';},e=>{if(e==='stop'||my!==TOKEN)throw 'stop';return nextBest(chunks,lang,rate,my);});
  return nextBest(chunks,lang,rate,my);
}
const vxText=p=>(Array.isArray(p)?p:[p]).map(clean).filter(Boolean).join('\n');
/* prépare la suite pendant qu'on lit (ou pendant le temps de réflexion) : elle part sans attente */
function prep(parts){const c=cfg();if(c.engine==='google'&&window.kcVoix)window.kcVoix.prep(vxText(parts),{g:c.g,rate:c.rate});}
function nextBest(chunks,lang,rate,my){
  const c=cfg();
  /* v101 : la voix HD (kc-say.js), si elle est installée, lit aussi les quiz */
  const HD=window.kcSay;
  if(c.engine!=='system'&&HD&&HD.langs.includes(lang))return HD.has().then(h=>{
    if(my!==TOKEN)throw 'stop';if(!h)return natSpeak(chunks,lang,rate,my);
    const w=c.g==='m'?'M':'F',cv=HD.cfg().v;return HD(chunks.join('\n'),{lang,rate,v:String(cv)[0]===w?cv:w+'1'}).then(()=>{if(my!==TOKEN)throw 'stop';});});
  if(c.engine!=='system'&&window.KTTS)return natSpeak(chunks,lang,rate,my);
  return sysSpeak(chunks,lang,rate,my);
}
function natSpeak(chunks,lang,rate,my){
  if(window.KTTS){
    const id=natId(lang);
    return window.KTTS.cached(id).then(has=>{
      if(my!==TOKEN)throw 'stop';
      if(has)return window.KTTS.speak(chunks,{id,rate}).catch(e=>{if(e==='stop'||my!==TOKEN)throw 'stop';console.warn('KTTS',e);return sysSpeak(chunks,lang,rate,my);});
      if(!NAT_DL)natAsk(id);
      return sysSpeak(chunks,lang,rate,my);
    });
  }
  return sysSpeak(chunks,lang,rate,my);
}
function sysSpeak(chunks,lang,rate,my){
  if(!SY){notify('La lecture à voix haute n’est pas disponible dans ce navigateur','err');return Promise.reject('nosy');}
  return new Promise((res,rej)=>{
    let i=0,re='',held=false;const vv=voiceFor(lang);
    const next=()=>{
      if(my!==TOKEN){rej('stop');return;}
      if(held)return;
      if(i>=chunks.length){SYSR=null;res();return;}
      const txt=chunks[i++];
      const u=new SpeechSynthesisUtterance(txt);u.lang=vv?vv.lang:(lang==='es'?'es-ES':lang==='en'?'en-US':'fr-FR');if(vv)u.voice=vv;u.rate=rate*.97;u.pitch=1;u.volume=VO.level();
      /* v223 : volume, couper ou pause pendant une phrase → elle est reprise (le navigateur ne sait pas changer une phrase déjà commencée) */
      const again=()=>{if(!re||my!==TOKEN)return false;const k=re;re='';i--;if(k==='vol')setTimeout(next,40);return true;};
      u.onend=()=>{if(!again())setTimeout(next,140);};u.onerror=e=>{if(again())return;if(my!==TOKEN||e.error==='interrupted'||e.error==='canceled')rej('stop');else setTimeout(next,60);};
      SY.speak(u);
    };
    let tv=0;
    SYSR=k=>{if(my!==TOKEN)return;if(k==='go'){if(held){held=false;setTimeout(next,re?90:30);}return;}
      if(k==='hold'){held=true;clearTimeout(tv);if(SY.speaking){re='hold';SY.cancel();}return;}
      clearTimeout(tv);tv=setTimeout(()=>{if(!held&&SY.speaking&&my===TOKEN){re='vol';SY.cancel();}},180);};
    next();
  });
}
const WORDS={fr:['Question','Réponse','Exact !','Non. La bonne réponse était'],es:['Pregunta','Respuesta','¡Correcto!','No. La respuesta correcta era'],en:['Question','Answer','Correct!','No. The right answer was']};
function stopSpeak(){TOKEN++;SPK=false;SYSR=null;VO.use=false;if(VO.paused)setPause(false);setTimeout(tell,0);if(window.kcVoix)window.kcVoix.stop();if(window.kcSay)window.kcSay.stop();if(SY)SY.cancel();if(window.KTTS)window.KTTS.stop();}
window.kcSpeak=speak;window.kcSpeakStop=stopSpeak;

/* ───────── 1. Quiz lu à voix haute ───────── */
function quizBtn(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t||$('kv-qbtn'))return;
  const b=document.createElement('button');b.id='kv-qbtn';b.type='button';b.className='kq-ib';b.title='Lire les questions à voix haute';b.setAttribute('aria-label','Lecture à voix haute');
  b.innerHTML='<span class="ms">volume_off</span>';
  b.onclick=()=>setAuto(!cfg().auto);
  t.insertBefore(b,t.firstChild.nextSibling);syncQ();
}
function setAuto(on){setCfg({auto:!!on});VO.mute=false;syncQ();if(on)readQ();else stopSpeak();tell();}
function syncQ(){const b=$('kv-qbtn');if(!b)return;const on=cfg().auto;b.classList.toggle('on',on);b.querySelector('.ms').textContent=on?'volume_up':'volume_off';}
/* v223 : en liste / feuille d'examen, on lit la question touchée (ou la première sans réponse), telle qu'elle est écrite (traduite ou non) */
function qRead(i){
  let q,opts,num='';
  const V=window.kcQView;
  if(V&&V.S.on){if(i==null){const f=V.focus();i=f?V.S.order.indexOf(f):V.S.order.findIndex(x=>!((G('session',null)||{}).answers||[]).some(a=>a&&a.q===x));}
    const c=$('k137-q-'+i);if(!c)return null;q=c.querySelector(".k137-qt span")||c.querySelector(".k137-qt");opts=[...c.querySelectorAll('.k137-o>span:not(.ms)')];}
  else{q=$('qq');opts=[...document.querySelectorAll('#qopts .ob')].map(o=>o.querySelector('.otxt')||o);}
  return q?{q:q.textContent,parts:[q.textContent].concat(opts.map((o,k)=>L[k]+' : '+o.textContent))}:null;
}
let LASTR=null;
function readQ(i){
  if(!cfg().auto||document.body.dataset.screen!=='quiz')return Promise.resolve();
  const r=qRead(typeof i==='number'?i:null);if(!r)return Promise.resolve();LASTR=typeof i==='number'?i:null;
  return speak(r.parts,{lang:langOf(r.q)}).catch(()=>{});
}
const fixText=(q,ok,l)=>{const lg=langOf(q.question),W=WORDS[lg];return [[ok?W[2]:W[3]+' '+(l?l+' : ':'')+q.answers[q.correct]+'.',cfg().noex?'':q.expl||''],{lang:lg}];};
let FK='';
window.addEventListener('kc-qfocus',e=>{if(!cfg().auto)return;const q=e.detail&&e.detail.q,V=window.kcQView;
  setTimeout(()=>{if(!V||!V.S.on||!q||!cfg().auto)return;const i=V.S.order.indexOf(q),c=$('k137-q-'+i);if(!c)return;
    const done=!!c.querySelector('.k137-o.ok,.k137-o.rev,.k137-o.bad'),nx=V.S.nx&&Date.now()-V.S.nx.t<1500?V.S.nx.i:null,k=q.id+(done?'!':'');
    if(k===FK&&SPK)return;FK=k;
    if(done){const t=TOKEN;const s=(G('session',null)||{}).answers||[],a=s.find(x=>x&&x.q===q),[p,o]=fixText(q,!!(a&&a.correct),L[q.correct]);speak(p,o).then(()=>{if(nx!=null&&cfg().auto)setTimeout(()=>{if(!SPK){FK='';readQ(nx);}},350);}).catch(()=>{});}
    else if(V.S.pick&&V.S.pick[q.id]!=null){if(nx!=null)readQ(nx);}
    else readQ(i);},60);});
window.kcVoice={cfg,set:setCfg,auto:setAuto,read:()=>readQ(LASTR==null?undefined:LASTR),vol:setVol,mute:setMute,pause:setPause,speaking:()=>SPK,options:voiceOptions,choose:setVoiceChoice};
(function hookQ(){
  const R=window.renderQ,S=window.selAns;
  if(typeof R!=='function'||typeof S!=='function'){setTimeout(hookQ,400);return;}
  if(R._kv)return;
  const r=function(){const x=R.apply(this,arguments);quizBtn();setTimeout(readQ,350);return x;};r._kv=true;window.renderQ=r;
  const s=function(j,oi){
    const x=S.apply(this,arguments);
    try{const ses=G('session',null);
      if(cfg().auto&&ses&&!ses.isAnnales&&!(window.kcHold&&window.kcHold(ses))){const q=ses.qs[ses.cur],ok=oi===q.correct;
        const map=($('qopts')||{})._map||[],di=map.indexOf(q.correct);
        const [p,o]=fixText(q,ok,di>=0?L[di]:'');speak(p,o).catch(()=>{});}}catch(e){}
    return x;};s._kv=true;window.selAns=s;
})();
new MutationObserver(()=>{if(document.body.dataset.screen!=='quiz'&&!LST.on&&!FI.on)stopSpeak();else if(document.body.dataset.screen==='quiz')quizBtn();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ───────── 2. Mode écoute mains libres ───────── */
const LST={on:false,items:[],i:0,paused:false,phase:'',title:'',timer:0,cd:0};
function srcItems(k){
  const Q=(G('questions',[])||[]).filter(q=>typeof isQActive!=='function'||isQActive(q)),boy=id=>typeof isBoycotted==='function'&&isBoycotted(id);
  const toQ=qs=>qs.filter(q=>q&&!boy(q.id)&&Array.isArray(q.answers)).map(q=>({kind:'q',q}));
  if(k==='daily'){const qs=typeof window.kcDailySRS==='function'?window.kcDailySRS(20):[];return toQ(qs.length?qs:shuf(Q.slice()).slice(0,20));}
  if(k==='hard'){const gd=typeof getDiff==='function'?getDiff:()=>'new';return toQ(shuf(Q.filter(q=>gd(q.id)==='hard'||gd(q.id)==='medium')).slice(0,40));}
  if(k.startsWith('f:')){const fid=k.slice(2),cs=new Set((G('courses',[])||[]).filter(c=>c.folderId===fid).map(c=>c.id));return toQ(shuf(Q.filter(q=>cs.has(q.courseId))).slice(0,60));}
  if(k==='fc'){const C=(G('concepts',[])||[]).filter(c=>c.term&&c.definition);
    const due=C.filter(c=>!c.nextReview||Date.parse(c.nextReview)<=Date.now());return shuf((due.length?due:C).slice()).slice(0,30).map(c=>({kind:'fc',c}));}
  return [];
}
function shuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function plHTML(){
  const it=LST.items[LST.i],c=cfg();
  let main='';
  if(it&&it.kind==='q'){const q=it.q,rev=LST.phase==='ans'||LST.phase==='done';
    main=`<div class="kv-q">${esc(clean(q.question))}</div><ol class="kv-a">${q.answers.map((a,i)=>`<li class="${rev&&i===q.correct?'ok':''}"><b>${L[i]}</b>${esc(clean(a))}</li>`).join('')}</ol>${rev&&q.expl?`<div class="kv-ex"><span class="ms">lightbulb</span>${esc(clean(q.expl))}</div>`:''}`;}
  else if(it){const k=it.c,rev=LST.phase==='ans'||LST.phase==='done';main=`<div class="kv-q">${esc(clean(k.termHtml||k.term))}</div>${rev?`<div class="kv-ex fc">${esc(clean(k.defHtml||k.definition))}</div>`:''}`;}
  return `<div class="kv-h"><span class="kv-hic"><span class="ms">headphones</span></span><div><b>${esc(LST.title)}</b><small>${LST.items.length?`${LST.i+1} / ${LST.items.length}`:''} · ${LST.phase==='think'?'À toi de réfléchir… '+LST.cd+' s':LST.phase==='ans'?'Réponse':LST.paused?'En pause':'Lecture'}</small></div><button type="button" data-v="close" aria-label="Fermer"><span class="ms">close</span></button></div>
    <div class="kv-prog"><i style="width:${LST.items.length?((LST.i+(LST.phase==='ans'?1:.5))/LST.items.length*100):0}%"></i></div>
    <div class="kv-body">${main}</div>
    <div class="kv-ctl">
      <button type="button" data-v="prev" title="Précédente"><span class="ms">skip_previous</span></button>
      <button type="button" class="kv-big" data-v="pp" title="Pause / lecture (Espace)"><span class="ms f">${LST.paused?'play_arrow':'pause'}</span></button>
      <button type="button" data-v="next" title="Suivante"><span class="ms">skip_next</span></button>
    </div>
    <div class="kv-set">
      <label><span class="ms">speed</span><select data-s="rate">${[.8,.9,1,1.1,1.25,1.5].map(r=>`<option value="${r}"${+c.rate===r?' selected':''}>×${String(r).replace('.',',')}</option>`).join('')}</select></label>
      <label><span class="ms">hourglass_top</span><select data-s="wait">${[3,6,10,15].map(w=>`<option value="${w}"${+c.wait===w?' selected':''}>${w} s pour réfléchir</option>`).join('')}</select></label>
      <label class="kv-vc"><span class="ms">record_voice_over</span><select data-s="voice">${voiceOptions()}</select></label>
      <label title="Volume de la voix"><span class="ms">volume_up</span><input type="range" class="kvp-vol" data-vol min="5" max="100" value="${Math.round((c.vol>=0?c.vol:1)*100)}" aria-label="Volume de la voix"></label>
    </div>${voiceTip()}${dlLine()}`;
}
function voiceOptions(){
  const c=cfg(),nat=!!window.KTTS,cur=c.engine==='google'?'goo:'+c.g:c.engine==='natural'&&nat?'nat:'+c.g:c.voice||'';
  let h=`<optgroup label="Voix de Google (presque humaine)"><option value="goo:f"${cur==='goo:f'?' selected':''}>Google · femme</option><option value="goo:m"${cur==='goo:m'?' selected':''}>Google · homme</option></optgroup>`;
  if(nat)h+=`<optgroup label="Voix HD (marche sans internet)"><option value="nat:f"${cur==='nat:f'?' selected':''}>HD · femme</option><option value="nat:m"${cur==='nat:m'?' selected':''}>HD · homme</option></optgroup>`;
  const sys=frVoices();const pv=pickVoice();
  if(sys.length)h+=`<optgroup label="Voix de l’appareil">${sys.map(v=>`<option value="${esc(v.name)}"${!/^(nat|goo):/.test(cur)&&pv&&pv.name===v.name?' selected':''}>${esc(v.name.replace(/\s*\(.*\)/,''))}${vScore(v)>=35?' ★':''}</option>`).join('')}</optgroup>`;
  return h||'<option>Voix du système</option>';
}
function setVoiceChoice(val){
  if(val.startsWith('goo:')){setCfg({engine:'google',g:val.slice(4),g14:1});if(window.KAI&&!window.KAI.hasKey()&&window.KAI.ensureKey)Promise.resolve(window.KAI.ensureKey()).then(plRender);}
  else if(val.startsWith('nat:')){setCfg({g14:1,engine:'natural',g:val.slice(4)});const id=natId('fr');if(window.KTTS)window.KTTS.cached(id).then(async h=>{if(h)return;if(window.kcSay){if(!(await window.kcSay.has()))window.kcSay.download();}else natDownload(id);});}
  else setCfg({g14:1,engine:'system',voice:val});
}
let DLP=null;
window.addEventListener('kv-dl',e=>{DLP=e.detail.p>=100?null:e.detail.p;const d=document.getElementById('kv-dlline');if(d)d.outerHTML=dlLine();});
function dlLine(){return DLP!=null?`<div class="kv-dl" id="kv-dlline"><span class="ms">downloading</span>Voix naturelle : ${DLP} %<i style="width:${DLP}%"></i></div>`:'<span id="kv-dlline"></span>';}
window.kcVoiceOptions=voiceOptions;window.kcVoiceSet=setVoiceChoice;
function plRender(){const p=$('kv-pl');if(p)p.querySelector('.kv-in').innerHTML=plHTML();}
const qParts=(it,i)=>{const lg=langOf(it.kind==='q'?it.q.question:it.c.term),W=WORDS[lg];return it.kind==='q'?[W[0]+' '+(i+1)+'.',it.q.question].concat(it.q.answers.map((a,k)=>L[k]+' : '+a)):[it.c.termHtml||it.c.term];};
const aParts=it=>{if(it.kind!=='q')return [it.c.defHtml||it.c.definition];const W=WORDS[langOf(it.q.question)];return [W[1]+' '+L[it.q.correct]+' : '+it.q.answers[it.q.correct]+'.',it.q.expl||''];};
/* v214 : pas de clé Google → on dit une fois comment avoir la voix presque humaine */
function voiceTip(){const c=cfg();if(c.engine!=='google'||c.tip||!window.KAI||window.KAI.hasKey())return '';
  return `<div class="k214-vtip"><span class="ms">record_voice_over</span><p><b>Une voix presque humaine</b>Avec la clé gratuite de Google, la lecture ressemble à une vraie personne.</p><button type="button" data-v="gkey">Activer</button><button type="button" data-v="gno" aria-label="Plus tard"><span class="ms">close</span></button></div>`;}
async function plRun(){
  const my=++LST.run;
  while(LST.on&&LST.i<LST.items.length){
    if(LST.paused){plRender();return;}
    const it=LST.items[LST.i];
    try{
      LST.phase='read';plRender();
      const lg=it.kind==='q'?langOf(it.q.question):langOf(it.c.term),sp=speak(qParts(it,LST.i),{lang:lg,keep:1});prep(aParts(it));await sp;
      if(my!==LST.run)return;
      LST.phase='think';
      for(LST.cd=cfg().wait;LST.cd>0;LST.cd--){plRender();await new Promise(r=>LST.timer=setTimeout(r,1000));if(my!==LST.run||LST.paused)return plRender();}
      LST.phase='ans';plRender();
      const sa=speak(aParts(it),{lang:it.kind==='q'?lg:langOf(it.c.definition),keep:1});if(LST.items[LST.i+1])prep(qParts(LST.items[LST.i+1],LST.i+1));await sa;
      if(my!==LST.run)return;
      await new Promise(r=>LST.timer=setTimeout(r,900));
      if(my!==LST.run)return;
      LST.i++;
    }catch(e){return;}
  }
  if(LST.on&&LST.i>=LST.items.length){LST.phase='done';LST.i=LST.items.length-1;plRender();speak(['C’est fini, bravo !']).catch(()=>{});LST.paused=true;plRender();}
}
LST.run=0;
function plGo(d){clearTimeout(LST.timer);stopSpeak();LST.run++;LST.i=Math.max(0,Math.min(LST.items.length-1,LST.i+d));LST.paused=false;LST.phase='';plRun();}
function plClose(){LST.on=false;LST.run++;clearTimeout(LST.timer);stopSpeak();const p=$('kv-pl');if(p){p.classList.remove('open');setTimeout(()=>p.remove(),200);}document.removeEventListener('keydown',plKey,true);
  try{if(navigator.mediaSession)navigator.mediaSession.metadata=null;}catch(e){}}
function plKey(e){
  if(!LST.on||e.target.closest&&e.target.closest('select,input,textarea'))return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();plClose();}
  else if(e.key===' '){e.preventDefault();e.stopPropagation();toggle();}
  else if(e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();plGo(1);}
  else if(e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();plGo(-1);}
}
function toggle(){if(LST.paused){LST.paused=false;if(LST.phase==='done'){LST.i=0;}LST.phase='';plRun();}else{LST.paused=true;LST.run++;clearTimeout(LST.timer);stopSpeak();plRender();}}
window.kcListen=function(k,title){
  const items=Array.isArray(k)?k:srcItems(k);
  if(!items.length){notify(k==='fc'?'Aucune flashcard à écouter':'Aucune question à écouter ici','err');return;}
  if(!SY){notify('La lecture à voix haute n’est pas disponible dans ce navigateur','err');return;}
  try{const d=$('kc-dlg');if(d)d.remove();}catch(e){}
  Object.assign(LST,{on:true,items,i:0,paused:false,phase:'',title:title||'Mode écoute'});
  let p=$('kv-pl');if(p)p.remove();
  p=document.createElement('div');p.id='kv-pl';p.className='kv-pl';p.innerHTML='<div class="kv-in" role="dialog" aria-label="Mode écoute"></div>';
  document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('open'));
  p.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;
    if(v==='gkey'){setVoiceChoice('goo:'+cfg().g);return;}if(v==='gno'){setCfg({tip:1});plRender();return;}
    if(v==='close')plClose();else if(v==='pp')toggle();else if(v==='next')plGo(1);else if(v==='prev')plGo(-1);});
  p.addEventListener('change',e=>{const s=e.target.dataset.s;if(!s)return;if(s==='voice'){setVoiceChoice(e.target.value);plRender();return;}setCfg({[s]:+e.target.value});});
  p.addEventListener('input',e=>{if(e.target.matches('[data-vol]'))setVol(e.target.value/100);});
  document.addEventListener('keydown',plKey,true);
  try{if(navigator.mediaSession){navigator.mediaSession.metadata=new MediaMetadata({title:LST.title,artist:'City Work · mode écoute'});
    navigator.mediaSession.setActionHandler('play',()=>{if(LST.paused)toggle();});navigator.mediaSession.setActionHandler('pause',()=>{if(!LST.paused)toggle();});
    navigator.mediaSession.setActionHandler('nexttrack',()=>plGo(1));navigator.mediaSession.setActionHandler('previoustrack',()=>plGo(-1));}}catch(e){}
  plRun();
};
/* Choix de la source */
window.kcVoiceHub=function(){
  if(typeof window.kcDlg!=='function')return;
  const F=(G('folders',[])||[]).filter(f=>f.type!=='annales'&&!(typeof isFolderArchived==='function'&&isFolderArchived(f.id)));
  const pl=typeof window.kcPlanLabel==='function'?window.kcPlanLabel():null;
  window.kcDlg({title:'Mode audio',sub:'Le site te lit tes questions et tes fiches : idéal dans les transports ou en marchant',icon:'headphones',foot:false,
    body:`<div class="kv-hub">
      <button data-src="daily"><span class="ms">${pl?'event_upcoming':'my_location'}</span><b>${pl?'Mon planning du jour':'Ma révision du jour'}</b><small>Question, temps pour réfléchir, puis la réponse et l’explication</small></button>
      <button data-src="hard"><span class="ms">local_fire_department</span><b>Mes questions difficiles</b><small>Celles où tu te trompes le plus</small></button>
      <button data-src="fc"><span class="ms">style</span><b>Flashcards du jour</b><small>Le recto, une pause, puis le verso</small></button>
      <button data-src="fiche"><span class="ms">description</span><b>Écouter une fiche</b><small>Ouvre la fiche d’un cours puis « Écouter »</small></button>
    </div>
    ${F.length?`<div class="kv-hub-l">Une matière</div><div class="kv-hub-f">${F.map(f=>`<button data-src="f:${esc(f.id)}"><i style="background:${esc(f.color||'var(--kc-primary)')}"></i>${esc(f.name)}</button>`).join('')}</div>`:''}
    <div class="kv-hub-l">Pendant un quiz</div><p class="kv-hub-p"><span class="ms">volume_up</span>Le bouton haut-parleur en haut du quiz lit chaque question et ses réponses, puis la correction.</p>`,
    onOpen:bg=>bg.addEventListener('click',e=>{const b=e.target.closest('[data-src]');if(!b)return;const s=b.dataset.src;
      if(s==='fiche'){bg.remove();if(typeof showScreen==='function')showScreen('matieres-hub');notify('Ouvre un cours, puis sa fiche : le bouton « Écouter » est en haut','ok');return;}
      const f=s.startsWith('f:')?F.find(x=>x.id===s.slice(2)):null;
      window.kcListen(s,s==='daily'?(pl?'Planning du jour':'Révision du jour'):s==='hard'?'Questions difficiles':s==='fc'?'Flashcards du jour':f?f.name:'Mode écoute');})});
};

/* ───────── 3. Fiches ───────── */
const FI={on:false,els:[],i:0};
function ficheBtn(){
  const bar=document.querySelector('#screen-fiche .fr');if(!bar||$('kv-fbtn'))return;
  const b=document.createElement('button');b.id='kv-fbtn';b.className='btn btn-sm btn-g';b.type='button';
  b.innerHTML='<span class="ms" style="font-size:15px">headphones</span> Écouter';b.onclick=()=>FI.on?ficheStop():ficheRead();
  bar.insertBefore(b,bar.firstChild);
}
function ficheStop(){FI.on=false;stopSpeak();document.querySelectorAll('#fiche-view .kv-reading').forEach(x=>x.classList.remove('kv-reading'));
  const b=$('kv-fbtn');if(b)b.innerHTML='<span class="ms" style="font-size:15px">headphones</span> Écouter';}
async function ficheRead(){
  const v=$('fiche-view');if(!v||!v.textContent.trim()){notify('Cette fiche est vide','err');return;}
  FI.els=[...v.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,td')].filter(e=>e.textContent.trim()&&!e.querySelector('p,li'));
  if(!FI.els.length)FI.els=[v];
  FI.on=true;const b=$('kv-fbtn');if(b)b.innerHTML='<span class="ms" style="font-size:15px">stop_circle</span> Arrêter';
  for(FI.i=0;FI.i<FI.els.length&&FI.on;FI.i++){
    const e=FI.els[FI.i];document.querySelectorAll('#fiche-view .kv-reading').forEach(x=>x.classList.remove('kv-reading'));
    e.classList.add('kv-reading');e.scrollIntoView({block:'center',behavior:'smooth'});
    try{const sp=speak([e.textContent],{keep:1});if(FI.els[FI.i+1])prep([FI.els[FI.i+1].textContent]);await sp;}catch(err){break;}
  }
  ficheStop();
}
new MutationObserver(()=>{if(document.body.dataset.screen==='fiche')ficheBtn();else if(FI.on)ficheStop();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* Carte dans Outils */
function hubCard(){
  const g=document.querySelector('#screen-outils .hub-grid');if(!g||$('kv-hubcard'))return;
  const b=document.createElement('button');b.className='hub-card';b.id='kv-hubcard';b.setAttribute('aria-label','Mode audio');b.onclick=()=>window.kcVoiceHub();
  b.innerHTML='<div class="hub-card-icon" style="background:linear-gradient(135deg,#0ea5e9,#6366f1)"><span class="ms">headphones</span></div><div class="hub-card-body"><div class="hub-card-name">Mode audio </div><div class="hub-card-desc">Tes questions, tes cartes et tes fiches lues à voix haute</div></div>';
  g.appendChild(b);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hubCard);else hubCard();
})();
