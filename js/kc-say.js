/* =========================================================
   kc-say.js — v101 (3 déc. 2026) : VOIX HD pour écouter les traductions
   Modèle Supertonic 2 (Supertone, licence OpenRAIL, code MIT) exécuté dans le navigateur avec onnxruntime-web (WebAssembly) :
     · français, espagnol, anglais, portugais, coréen ; 10 voix (5 femmes, 5 hommes) ; 44 kHz ; aucun compte, aucune clé ;
     · ≈ 265 Mo téléchargés UNE fois (Cache API « kc-tts-v1 », gardée par service-worker.js), ensuite tout est local ;
     · une phrase de 5 s se calcule en ≈ 1,2 s : la suite est préparée pendant la lecture.
   Pas téléchargée, autre langue ou erreur → la meilleure voix du navigateur (Natural / Premium / Siri d'abord).
   API : kcSay(texte,{lang,onEnd}) · kcSay.stop() · kcSay.on() · kcSay.ready() · kcSay.has() · kcSay.menu(bouton,lang,exemple) · kcSay.offer()
   Réglages : kp_say {v:'F1'…'M5'|'sys', rate, ask}
   ========================================================= */
(function(){
'use strict';
const D=document,ORT='https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/',HF='https://huggingface.co/Supertone/supertonic-2/resolve/main/',CACHE='kc-tts-v1';
const HDL=['fr','es','en','pt','ko'],MB=265,STEPS=6,RATES=[.75,1,1.25,1.5,1.75];
const MOD=[['duration_predictor',1.6],['text_encoder',27.4],['vector_estimator',132.5],['vocoder',101.4]];
const VN={F1:'Femme 1',F2:'Femme 2',F3:'Femme 3',F4:'Femme 4',F5:'Femme 5',M1:'Homme 1',M2:'Homme 2',M3:'Homme 3',M4:'Homme 4',M5:'Homme 5'};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const cfg=()=>{let c={};try{c=JSON.parse(localStorage.getItem('kp_say')||'{}')||{};}catch(e){}return Object.assign({v:'F1',rate:1},c);};
const setCfg=o=>{try{localStorage.setItem('kp_say',JSON.stringify(Object.assign(cfg(),o)));}catch(e){}};
const L2=l=>String(l||'fr').slice(0,2).toLowerCase();

/* ───────── téléchargement ───────── */
const MEM={};
const canC=()=>{try{return 'caches' in window&&window.isSecureContext;}catch(e){return false;}};
async function hit(u){if(MEM[u])return MEM[u];if(!canC())return null;try{const r=await (await caches.open(CACHE)).match(u);return r?r.arrayBuffer():null;}catch(e){return null;}}
async function get(u,prog){
  const h=await hit(u);if(h)return h;
  const r=await fetch(u);if(!r.ok)throw new Error('serveur de la voix : '+r.status);
  let buf;
  if(r.body&&prog){const rd=r.body.getReader(),parts=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;prog(n);}
    const a=new Uint8Array(n);let o=0;parts.forEach(p=>{a.set(p,o);o+=p.length;});buf=a.buffer;}
  else buf=await r.arrayBuffer();
  if(canC()){try{await (await caches.open(CACHE)).put(u,new Response(buf.slice(0),{headers:{'content-type':'application/octet-stream'}}));return buf;}catch(e){}}
  MEM[u]=buf;return buf;
}
const json=async u=>JSON.parse(new TextDecoder().decode(await get(u)));
let HAS=null;
async function has(){
  if(HAS)return true;
  for(const [n] of MOD){const u=HF+'onnx/'+n+'.onnx';if(MEM[u])continue;if(!canC())return false;try{if(!await (await caches.open(CACHE)).match(u))return false;}catch(e){return false;}}
  return HAS=true;
}
/* ───────── moteur ───────── */
let ortP=null,ENG=null,ENGP=null;const STY={};
function ortLoad(){
  if(window.ort)return Promise.resolve(window.ort);
  if(!ortP)ortP=new Promise((res,rej)=>{const s=D.createElement('script');s.src=ORT+'ort.min.js';s.onload=()=>window.ort?res(window.ort):rej(new Error('moteur'));s.onerror=()=>{ortP=null;rej(new Error('pas de connexion'));};D.head.appendChild(s);});
  return ortP;
}
function engine(prog){
  if(ENG)return Promise.resolve(ENG);
  if(ENGP)return ENGP;
  return ENGP=(async()=>{try{
    const ort=await ortLoad();ort.env.wasm.wasmPaths=ORT;ort.env.wasm.numThreads=window.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;try{ort.env.wasm.proxy=true;}catch(e){}   /* v231 : le calcul de la voix se fait à côté de la page (avant : la page se figeait pendant chaque phrase) */
    const S={},tot=MOD.reduce((a,m)=>a+m[1],0);let base=0;
    for(const [n,mb] of MOD){const b=await get(HF+'onnx/'+n+'.onnx',prog?k=>prog(Math.min(.995,(base+Math.min(mb,k/1e6))/tot)):null);base+=mb;S[n]=await ort.InferenceSession.create(MEM[HF+'onnx/'+n+'.onnx']?b.slice(0):b,{executionProviders:['wasm']});}
    const [c,ix]=await Promise.all([json(HF+'onnx/tts.json'),json(HF+'onnx/unicode_indexer.json')]);
    HAS=true;return ENG={S,c,ix};
  }finally{ENGP=null;}})();
}
async function style(v){
  if(STY[v])return STY[v];const o=await json(HF+'voice_styles/'+v+'.json'),T=x=>new ort.Tensor('float32',Float32Array.from(x.data.flat(Infinity)),x.dims);
  return STY[v]={ttl:T(o.style_ttl),dp:T(o.style_dp)};
}
function prep(t,lang){
  t=String(t).normalize('NFKD').replace(/\p{Extended_Pictographic}/gu,'').replace(/[–‑—]/g,'-').replace(/[“”«»]/g,'"').replace(/[‘’´`]/g,"'").replace(/[_\[\]|\/#→←•▪●◦*]/g,' ').replace(/[♥☆♡©\\]/g,'')
    .replace(/\s+([,.!?;:'])/g,'$1').replace(/"{2,}/g,'"').replace(/\s+/g,' ').trim();
  if(!/[.!?;:,'")}…]$/.test(t))t+='.';
  return `<${lang}>${t}</${lang}>`;
}
async function synth(text,lang,v,rate){
  const E=await engine(),{S,c,ix}=E,st=await style(v),ort=window.ort,F=(a,d)=>new ort.Tensor('float32',a,d),K=t=>new ort.Tensor(t.type,t.data.slice(),t.dims);rate=Math.min(1.6,rate||1);   /* K : copie, le calcul à côté de la page garde ce qu'on lui donne */
  const ids=[...prep(text,lang)].map(ch=>{const k=ch.codePointAt(0);return k<ix.length?ix[k]:-1;}),n=ids.length;
  const ti=new ort.Tensor('int64',BigInt64Array.from(ids,x=>BigInt(x)),[1,n]),tm=F(new Float32Array(n).fill(1),[1,1,n]);
  const sec=(await S.duration_predictor.run({text_ids:K(ti),style_dp:K(st.dp),text_mask:K(tm)})).duration.data[0]/(1.02*(rate||1));
  const te=(await S.text_encoder.run({text_ids:K(ti),style_ttl:K(st.ttl),text_mask:K(tm)})).text_emb;
  const sr=c.ae.sample_rate,cs=c.ae.base_chunk_size*c.ttl.chunk_compress_factor,dim=c.ttl.latent_dim*c.ttl.chunk_compress_factor,L=Math.max(1,Math.floor((Math.floor(sec*sr)+cs-1)/cs));
  let x=new Float32Array(dim*L);for(let i=0;i<x.length;i++)x[i]=Math.sqrt(-2*Math.log(Math.max(1e-4,Math.random())))*Math.cos(2*Math.PI*Math.random());
  const lm=F(new Float32Array(L).fill(1),[1,1,L]),ts=F(Float32Array.of(STEPS),[1]);
  for(let s=0;s<STEPS;s++)x=(await S.vector_estimator.run({noisy_latent:F(x,[1,dim,L]),text_emb:K(te),style_ttl:K(st.ttl),latent_mask:K(lm),text_mask:K(tm),current_step:F(Float32Array.of(s),[1]),total_step:K(ts)})).denoised_latent.data;
  const w=(await S.vocoder.run({latent:F(x,[1,dim,L])})).wav_tts.data;
  return {pcm:w.subarray(0,Math.min(w.length,Math.floor(sec*sr))),sr};
}
/* ───────── lecture ───────── */
let AC=null,SRC=null,TOK=0,ON=false,NOW=null;
function ac(){if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended'&&!(window.kcVo&&window.kcVo.paused))AC.resume().catch(()=>{});return AC;}
function play(a,tok){return new Promise((res,rej)=>{
  if(tok!==TOK){rej('stop');return;}
  const C=ac(),p=a.pcm;let mx=0,s=0,e=p.length-1;for(let i=0;i<p.length;i++){const v=Math.abs(p[i]);if(v>mx)mx=v;}
  const th=Math.max(.0015,mx*.012),keep=Math.round(a.sr*.05);while(s<e&&Math.abs(p[s])<th)s++;while(e>s&&Math.abs(p[e])<th)e--;s=Math.max(0,s-keep);e=Math.min(p.length-1,e+keep);
  const n=Math.max(1,e-s+1),b=C.createBuffer(1,n,a.sr),d=b.getChannelData(0);d.set(p.subarray(s,e+1));const f=Math.min(Math.round(a.sr*.008),n>>1);for(let i=0;i<f;i++){d[i]*=i/f;d[n-1-i]*=i/f;}
  const src=C.createBufferSource(),g=C.createGain();src.buffer=b;g.gain.value=mx>.01?Math.min(6,.8/mx):1;src.connect(g);g.connect(window.kcVo?window.kcVo.out(C):C.destination);
  SRC=src;src.onended=()=>{if(SRC===src)SRC=null;tok===TOK?res():rej('stop');};src.start();});}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* v231 : une phrase coupée par la fin de ligne du PDF est lue d'un trait (avant : une pause à chaque ligne) */
const flow=t=>String(t||'').replace(/\r/g,'').replace(/(\p{L})-\n(\p{Ll})/gu,'$1$2').replace(/([^\n.!?…:;])[ \t]*\n[ \t]*(?=[\p{Ll}\d(«"'’,;])/gu,'$1 ').replace(/[ \t]+/g,' ');
/* première phrase courte : le son part tout de suite, la suite se calcule pendant ce temps */
function quick(P){const s=P[0]||'';if(s.length<96)return P;let k=-1;for(const c of [', ','; ',': ',' ('])  {const i=s.lastIndexOf(c,84);if(i>28&&i>k)k=i+(c===' ('?0:1);}if(k<0)k=s.lastIndexOf(' ',70);return k>20?[s.slice(0,k).trim(),s.slice(k).trim(),...P.slice(1)]:P;}
function cut(text,max){
  const out=[];String(text).split(/\n+/).forEach(par=>{par=par.trim();if(!par)return;
    let cur='';par.split(/(?<=[.!?…])\s+(?=\S)/).forEach(s=>{
      while(s.length>max){let k=s.lastIndexOf(', ',max);if(k<max*.35)k=s.lastIndexOf('; ',max);if(k<max*.35)k=s.lastIndexOf(' ',max);if(k<20)k=max;if(cur){out.push(cur);cur='';}out.push(s.slice(0,k+1).trim());s=s.slice(k+1).trim();}
      if(!s)return;if(cur&&cur.length+s.length<max*.7)cur+=' '+s;else{if(cur)out.push(cur);cur=s;}});
    if(cur)out.push(cur);});
  return out.filter(s=>/[\p{L}\p{N}]/u.test(s));
}
async function hd(text,lang,o,tok){
  ac();const v=VN[o.v]?o.v:(VN[cfg().v]?cfg().v:'F1'),rate=o.rate||cfg().rate,P=quick(cut(text,190)),J=[];if(!P.length)return;NOW={P,i:0,o,lang,tok};
  const job=i=>J[i]||(J[i]=synth(P[i],lang,v,rate).catch(e=>{console.warn('[kc-say]',e);return null;}));
  for(let i=0;i<P.length;i++){const a=await job(i);if(tok!==TOK)throw 'stop';if(i+1<P.length)setTimeout(()=>{if(tok===TOK)job(i+1).then(()=>{if(i+2<P.length&&tok===TOK)job(i+2);});},0);NOW.i=i;if(a){if(o.onStart&&!i)o.onStart();await play(a,tok);}else if(!i)throw new Error('calcul impossible');if(i+1<P.length)await wait(/[.!?…]$/.test(P[i])?170:/[,;:]$/.test(P[i])?70:0);}
}
/* la meilleure voix du navigateur : Natural (Edge), Premium / Améliorée / Siri (Mac), Google (Chrome) */
const BAD=/albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|fred|good news|jester|organ|superstar|trinoids|whisper|zarvox|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|junior|ralph|kathy|compact/i;
function sysVoice(lang){try{const L=L2(lang),vs=speechSynthesis.getVoices().filter(v=>v.lang&&L2(v.lang)===L&&!BAD.test(v.name));
  const sc=v=>(/natural|neural/i.test(v.name)?9:/premium/i.test(v.name+v.voiceURI)?8:/siri/i.test(v.name+v.voiceURI)?7:/enhanced|am[ée]lior|mejorada/i.test(v.name+v.voiceURI)?6:/google/i.test(v.name)?4:/audrey|thomas|am[ée]lie|aurelie|m[óo]nica|marisol|paulina|samantha|daniel|luciana|alice|anna/i.test(v.name)?2:1)+(/^(fr-FR|es-ES|en-US|pt-PT)$/i.test(v.lang)?.5:0);
  return vs.sort((a,b)=>sc(b)-sc(a))[0]||speechSynthesis.getVoices().find(v=>v.lang&&L2(v.lang)===L)||null;}catch(e){return null;}}
/* v231 : la liste des voix arrive parfois après coup ; une phrase lancée juste après un arrêt est parfois avalée ; une voix en ligne peut rester muette ou ne jamais dire « fini » : tout est surveillé, la lecture ne reste plus bloquée. */
const voices=()=>new Promise(r=>{const S=window.speechSynthesis;if(!S||S.getVoices().length)return r();let k=0;const f=()=>{if(k)return;k=1;S.removeEventListener('voiceschanged',f);r();};S.addEventListener('voiceschanged',f);setTimeout(f,450);});
let UT=null;
async function sys(text,lang,o,tok){
  const S=window.speechSynthesis;if(!S)throw new Error('pas de voix');await voices();if(tok!==TOK)throw 'stop';
  const P=cut(text,170);let v=sysVoice(lang),mute=0;NOW={P,i:0,o,lang,tok};
  if(S.speaking||S.pending||S.paused){S.cancel();try{S.resume();}catch(e){}await wait(70);}
  const one=t=>new Promise((res,rej)=>{
    if(tok!==TOK){rej('stop');return;}const u=UT=new SpeechSynthesisUtterance(t),r=(o.rate||cfg().rate)*.98;u.lang=v?v.lang:lang;if(v)u.voice=v;u.rate=r;
    let live=0,done=0;const t0=performance.now(),fin=x=>{if(done)return;done=1;clearTimeout(w1);clearTimeout(w2);if(tok!==TOK)rej('stop');else res(x);};
    u.onstart=()=>{live=1;clearTimeout(w1);if(o.onStart&&!NOW._s){NOW._s=1;o.onStart();}};u.onend=()=>fin(live||performance.now()-t0>300?1:0);u.onerror=e=>{if(tok!==TOK)rej('stop');else fin(/interrupt|cancel/.test(e.error||'')?1:0);};
    const w1=setTimeout(()=>{if(!live&&!S.paused&&!(window.kcVo&&window.kcVo.paused))fin(0);},v&&v.localService===false?1500:2600);
    let w2=0;const watch=()=>{w2=setTimeout(()=>{if(done)return;if(S.paused||window.kcVo&&window.kcVo.paused){watch();return;}fin(1);S.cancel();},(t.length/11/r+5)*1000);};watch();
    S.speak(u);});
  for(let i=0;i<P.length;i++){NOW.i=i;const ok=await one(P[i]);if(tok!==TOK)throw 'stop';
    if(!ok){if(mute++>1)throw new Error('voix muette');S.cancel();await wait(80);/* cette voix ne répond pas : une autre, sur l'ordinateur */const L=L2(lang);v=S.getVoices().find(x=>x!==v&&x.localService&&L2(x.lang)===L&&!BAD.test(x.name))||null;i--;}}
}
function say(text,o){
  o=o||{};stop();const tok=++TOK;text=flow(text).trim();if(!text)return Promise.resolve();
  ON=true;const lang=o.lang||'fr',l=L2(lang);
  const end=()=>{if(tok===TOK){ON=false;if(o.onEnd)o.onEnd();}};
  const useHd=HDL.includes(l)&&(o.v?!!VN[o.v]:cfg().v!=='sys');if(useHd)ac();
  const p=(async()=>{
    /* voix HD pas encore chargée (≈ 3 s la première fois) : la voix de l'ordinateur lit tout de suite, la HD sera prête pour la suite */
    let hdOk=useHd&&await has();if(hdOk&&!ENG){const p=engine().then(()=>1,()=>0);hdOk=await Promise.race([p,wait(sysVoice(lang)?900:20000).then(()=>0)]);}
    if(hdOk){if(tok!==TOK)throw 'stop';try{await hd(text,l,o,tok);return;}catch(e){if(e==='stop'||tok!==TOK)throw 'stop';console.warn('[kc-say]',e);}}
    if(tok!==TOK)throw 'stop';await sys(text,lang,o,tok);
  })();
  return p.then(end,e=>{if(e!=='stop'){console.warn('[kc-say]',e);notify('Lecture impossible avec ce navigateur','err');}end();});
}
function stop(){TOK++;ON=false;NOW=null;try{if(SRC){SRC.onended=null;SRC.stop();}}catch(e){}SRC=null;try{speechSynthesis.cancel();}catch(e){}}

/* v231 : vitesse changée pendant la lecture : elle reprend à la phrase en cours */
function rate(r){if(r==null)return cfg().rate;setCfg({rate:r});const n=NOW;if(ON&&n&&n.tok===TOK){const t=n.P.slice(n.i).join('\n');say(t,Object.assign({lang:n.lang},n.o,{rate:0}));}}
/* préparée d'avance dès qu'une traduction s'ouvre : le clic sur « Écouter » ne fait plus attendre */
let WM=0;function warm(lang){if(WM||!HDL.includes(L2(lang))||cfg().v==='sys')return;WM=1;has().then(h=>{if(!h){WM=0;return;}const go=()=>engine().then(()=>style(VN[cfg().v]?cfg().v:'F1')).then(()=>synth('Oui.',L2(lang),VN[cfg().v]?cfg().v:'F1',1)).catch(()=>{WM=0;});window.requestIdleCallback?requestIdleCallback(go,{timeout:1500}):setTimeout(go,400);});}
/* ───────── installer la voix HD ───────── */
let DL=null;
function download(){
  if(DL)return DL;
  const p=D.createElement('div');p.className='ksy-dl';p.innerHTML='<span class="ms">graphic_eq</span><div><b>Voix HD : téléchargement…</b><i><u></u></i></div><em>0 %</em>';D.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'));
  const set=x=>{p.querySelector('u').style.width=Math.round(x*100)+'%';p.querySelector('em').textContent=Math.round(x*100)+' %';};
  DL=(async()=>{try{
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    await engine(set);await style(VN[cfg().v]?cfg().v:'F1');if(!VN[cfg().v])setCfg({v:'F1'});set(1);
    p.querySelector('b').textContent='Voix HD prête';p.classList.add('ok');setTimeout(()=>{p.classList.remove('on');setTimeout(()=>p.remove(),300);},1800);window.dispatchEvent(new CustomEvent('ksy-ready'));return true;
  }catch(e){console.warn('[kc-say]',e);p.remove();notify('La voix HD n’a pas pu être téléchargée ('+(e&&e.message||e)+'). Réessaie avec une bonne connexion.','err');return false;}
  finally{DL=null;}})();
  return DL;
}
/* proposée une seule fois toute seule ; ensuite elle reste dans le menu des voix */
async function offer(lang){
  if(!HDL.includes(L2(lang))||DL||cfg().ask||cfg().v==='sys'||await has())return false;setCfg({ask:1});
  const ok=await kcConfirm(`Installer la voix HD ? Elle parle comme une vraie personne (français, espagnol, anglais, portugais). Téléchargement de ${MB} Mo, une seule fois : mieux vaut être en Wi-Fi. En attendant, la voix de ton ordinateur lit.`,{ok:'Installer la voix HD',cancel:'Plus tard'});
  if(ok)download();return ok;
}
/* ───────── menu des voix ───────── */
const DEMO={fr:'Bonjour ! Voici comment je lis tes traductions.',es:'¡Hola! Así leo tus traducciones.',en:'Hello! This is how I read your translations.',pt:'Olá! É assim que leio as tuas traduções.',ko:'안녕하세요! 번역을 이렇게 읽어 드려요.'};
async function menu(btn,lang){
  const old=D.querySelector('.ksy-m');if(old){old.remove();if(old._b===btn)return;}
  const m=D.createElement('div');m.className='ksy-m k91-pop';m._b=btn;m.setAttribute('role','dialog');m.setAttribute('aria-label','Choisir la voix');D.body.appendChild(m);
  const draw=async()=>{const ok=await has(),c=cfg(),l=L2(lang),can=HDL.includes(l);
    m.innerHTML=`<h4>Voix HD${can?'':' <small>pas encore dans cette langue</small>'}</h4>`
      +(ok?`<div class="ksy-v">${Object.entries(VN).map(([k,n])=>`<button type="button" data-v="${k}" class="${c.v===k?'on':''}">${n}</button>`).join('')}</div>`
        :`<p>Elle parle comme une vraie personne. ${MB} Mo à télécharger une seule fois.</p><button type="button" class="ksy-go" data-y="dl"${DL?' disabled':''}><span class="ms">download</span>${DL?'Téléchargement en cours…':'Installer la voix HD'}</button>`)
      +`<h4>Voix de l’ordinateur</h4><button type="button" data-v="sys" class="ksy-s${c.v==='sys'||!ok?' on':''}"><span class="ms">computer</span>${esc((sysVoice(lang)||{}).name||'Aucune voix trouvée')}</button>
      <h4>Vitesse</h4><div class="ksy-r">${RATES.map(v=>`<button type="button" data-r="${v}" class="${Math.abs(c.rate-v)<.06?'on':''}">${String(v).replace('.',',')}×</button>`).join('')}</div>`;place();};
  const place=()=>{const r=btn.getBoundingClientRect();m.style.left=Math.round(Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth)))+'px';let y=r.bottom+8;if(y+m.offsetHeight>innerHeight-8)y=Math.max(8,r.top-m.offsetHeight-8);m.style.top=Math.round(y)+'px';};
  await draw();
  const out=e=>{if(!m.isConnected){D.removeEventListener('pointerdown',out,true);return;}if(m.contains(e.target)||btn.contains(e.target))return;m.remove();D.removeEventListener('pointerdown',out,true);};
  D.addEventListener('pointerdown',out,true);m.addEventListener('pointerdown',e=>e.stopPropagation());
  m.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.y==='dl'){download().then(()=>{if(m.isConnected)draw();});draw();return;}
    if(b.dataset.r)setCfg({rate:+b.dataset.r});else if(b.dataset.v)setCfg({v:b.dataset.v});
    draw();const l=HDL.includes(L2(lang))?L2(lang):lang;say(DEMO[l]||DEMO.en,{lang:DEMO[l]?l:'en'});});
}
window.kcSay=Object.assign(say,{stop,on:()=>ON,has,ready:l=>!!ENG&&(!l||HDL.includes(L2(l))),langs:HDL,cfg,menu,offer,download,synth,rate,warm,RATES,busy:()=>!!DL});
})();
