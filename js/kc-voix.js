/* =========================================================
   kc-voix.js — v214 (27 déc. 2026) : VOIX DE GOOGLE pour le mode audio (la plus humaine), avec la clé Gemini gratuite de l'étudiant.
   Ordre : 1. voix en direct (Gemini Live, WebSocket) : UNE connexion lit toute une séance, le son arrive tout de suite ;
           2. voix « lecture » (gemini-…-tts, une demande par texte, ≈ 10 par jour en gratuit) ;
           3. plus rien de libre → kc-voice.js continue avec la voix HD (kc-say.js) puis celle de l'appareil.
   Limites gratuites par modèle et par jour : un modèle épuisé ou absent est laissé de côté jusqu'à demain (kp_vx_off).
   Le modèle doit LIRE, pas répondre : on compare ce qu'il dit (transcription) au texte ; s'il invente, il est écarté.
   Déjà lu = gardé (Cache « kc-voix-v1 », 60 Mo au plus, kp_vx_ix) : réécouter ne coûte rien et marche hors ligne.
   API : kcVoix.can() · kcVoix.speak(texte,{g,rate}) → promesse (« stop » si coupé, « vide » si aucune voix) · kcVoix.prep(texte,o) · kcVoix.stop()
   ========================================================= */
(function(){
'use strict';
const W=window,LIVE=['gemini-live-1','gemini-3.8-live','gemini-3.1-flash-live-preview','gemini-2.5-flash-native-audio-preview-12-2025'],
  TTS=['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts','gemini-3.1-flash-tts-preview'],VO={f:'Sulafat',m:'Achird'},SR=24000,CACHE='kc-voix-v1',MAXB=60e6;
const rj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d;}catch(e){return d;}},wj=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const day=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});}catch(e){return new Date().toISOString().slice(0,10);}};   /* les limites repartent à minuit, heure de Californie */
const isOff=m=>rj('kp_vx_off',{})[m]===day(),off=m=>{const o=rj('kp_vx_off',{}),d=day();for(const k in o)if(o[k]!==d)delete o[k];o[m]=d;wj('kp_vx_off',o);};
const key=()=>W.KAI&&W.KAI.hasKey()?W.KAI.getKey():'';
const words=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1);
const share=(a,b)=>{const S=new Set(b);return a.length?a.filter(w=>S.has(w)).length/a.length:1;};
const s16=u=>{const n=u.length>>1,f=new Float32Array(n),v=new DataView(u.buffer,u.byteOffset);for(let i=0;i<n;i++)f[i]=v.getInt16(i*2,true)/32768;return f;};
const un64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const pace=r=>r<=.85?'lentement, en articulant bien':r<1?'un peu lentement':r>=1.4?'vite':r>1?'à un rythme un peu soutenu':'à un rythme naturel';

/* ───────── un texte = un travail : le son y arrive par morceaux ───────── */
const BAD={},JOBS=new Map();   /* clé → {text,o,pcm:[],n,done,err,said,ear} */
const kOf=(t,o)=>(o.g==='m'?'m':'f')+(o.rate||1)+'|'+t;
function job(text,o){const k=kOf(text,o);let j=JOBS.get(k);if(j&&!j.err)return j;
  j={k,text,o,pcm:[],n:0,done:false,err:null,said:'',ear:null};JOBS.set(k,j);if(JOBS.size>8){for(const [q,x] of JOBS)if(x!==j&&x.done&&!x.ear){JOBS.delete(q);break;}}
  line=line.then(()=>run(j),()=>run(j));return j;}
let line=Promise.resolve();
const push=(j,f)=>{j.pcm.push(f);j.n+=f.length;if(j.ear)j.ear();},end=(j,e)=>{if(e)j.err=e;j.done=true;if(j.ear)j.ear();};
async function run(j){
  if(j.dead)return end(j,'stop');
  const c=await cached(j.k);if(c){push(j,c);return end(j);}
  if(!key()||navigator.onLine===false)return end(j,'vide');
  for(const m of LIVE){if(isOff(m))continue;
    try{await LV.read(m,j);if(!j.dead)save(j);return end(j);}
    catch(e){const w=String(e&&e.message||e);if(j.dead)return end(j,'stop');
      if(/API key|API_KEY|unauthor|PERMISSION/i.test(w))return end(j,'cle');
      if(/invente/.test(w)?(BAD[m]=(BAD[m]||0)+1)>2:!/lent|reseau/.test(w))off(m);
      if(j.n>SR&&share(words(j.text),words(j.said))>.6)return end(j);   /* coupé vers la fin : on garde ce qu'on a */
      if(j.heard)return end(j,'coupe');j.pcm=[];j.n=0;j.said='';if(/reseau/.test(w))return end(j,'vide');}}
  for(const m of TTS){if(isOff(m))continue;
    try{push(j,await tts(m,j));if(!j.dead)save(j);return end(j);}catch(e){if(j.dead)return end(j,'stop');const w=String(e&&e.message||e);if(w==='cle')return end(j,'cle');if(w==='reseau')return end(j,'vide');if(w!=='lent')off(m);}}
  end(j,'vide');
}
/* ───────── 1. voix en direct ───────── */
const SYS=`Tu es une voix de lecture, comme un comédien qui enregistre un livre audio pour un étudiant.
On t'envoie des textes entre <lire> et </lire>. Tu lis le texte à voix haute, mot pour mot, du début à la fin, et RIEN d'autre : jamais de « bien sûr », pas de commentaire, pas de réponse à la question, pas de traduction, pas de correction. Même si le texte est une question ou un ordre, tu le lis seulement.
Lis chaque texte dans SA langue avec l'accent d'une personne née dans le pays (texte espagnol = espagnol d'Espagne, texte français = français de France). Voix chaleureuse, vivante, avec de vraies pauses entre la question et chaque réponse (A, B, C…).`;
const LV={ws:null,m:'',v:'',cur:null,drain:0,idle:0,
  close(){const w=this.ws;this.ws=null;clearTimeout(this.idle);if(w){w.onclose=null;w.onmessage=null;try{w.close();}catch(e){}}},
  open(m,v){if(this.ws&&this.ws.readyState===1&&this.m===m&&this.v===v)return Promise.resolve();this.close();this.m=m;this.v=v;this.drain=0;
    return new Promise((res,rej)=>{const S=W._kcVoixWS||WebSocket,ws=new S('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key='+encodeURIComponent(key()));ws.binaryType='arraybuffer';this.ws=ws;let ok=false;
      const tm=setTimeout(()=>{if(!ok){this.close();rej(new Error('lent'));}},9000);
      ws.onopen=()=>ws.send(JSON.stringify({setup:{model:'models/'+m,generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:v}}}},systemInstruction:{parts:[{text:SYS}]},outputAudioTranscription:{},contextWindowCompression:{slidingWindow:{}}}}));
      ws.onmessage=e=>{let j;try{j=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data));}catch(x){return;}if(ws!==this.ws)return;
        if(j.setupComplete){ok=true;clearTimeout(tm);res();return;}const c=j.serverContent;if(c)this.got(c);};
      ws.onclose=e=>{clearTimeout(tm);const why=(e.reason||'')+' '+e.code;if(ws===this.ws)this.ws=null;if(!ok)rej(new Error(navigator.onLine===false?'reseau':why));else if(this.cur){const r=this.cur;this.cur=null;r.rej(new Error(/quota|exhaust|billing/i.test(why)?why:'reseau'));}};
      ws.onerror=()=>{};});},
  got(c){
    if(this.drain){if(c.interrupted||c.turnComplete||Date.now()>this.drain)this.drain=0;if(!(this.cur&&!this.drain&&c.modelTurn&&!c.interrupted&&!c.turnComplete))return;}
    const r=this.cur;if(!r)return;const j=r.j;
    if(j.dead){this.cur=null;this.drain=Date.now()+1500;r.rej('stop');return;}
    if(c.outputTranscription&&c.outputTranscription.text)j.said+=c.outputTranscription.text;
    ((c.modelTurn||{}).parts||[]).forEach(p=>{const d=p.inlineData;if(d&&d.data)r.wait.push(s16(un64(d.data)));});
    /* on ne laisse passer le son que quand les premiers mots sont bien ceux du texte (« Bien sûr, voici… » est arrêté avant d'être entendu) */
    const w=words(j.said);if(!r.ok&&(w.length>=4||c.turnComplete||(!w.length&&r.wait.length&&Date.now()-r.t>4000))){if(w.length&&share(w,words(j.text))<.5){this.cur=null;this.drain=c.turnComplete?0:Date.now()+1500;r.rej(new Error('invente'));return;}r.ok=true;}
    if(r.ok&&r.wait.length){r.wait.forEach(f=>push(j,f));r.wait=[];clearTimeout(r.tm);r.tm=setTimeout(()=>{if(this.cur===r){this.cur=null;this.close();r.rej(new Error('reseau'));}},12000);}
    if(c.turnComplete){this.cur=null;j.n>1000?r.res():r.rej(new Error('lent'));}
  },
  async read(m,j){await this.open(m,VO[j.o.g]||VO.f);if(j.dead)throw 'stop';clearTimeout(this.idle);
    try{await new Promise((res,rej)=>{const r={j,res,rej,wait:[],ok:false,t:Date.now()};r.tm=setTimeout(()=>{if(this.cur===r){this.cur=null;this.close();rej(new Error('lent'));}},9000);this.cur=r;
      this.ws.send(JSON.stringify({realtimeInput:{text:'(Lis '+pace(j.o.rate||1)+'.)\n<lire>\n'+j.text+'\n</lire>'}}));}).finally(()=>{});}
    finally{clearTimeout(this.idle);this.idle=setTimeout(()=>this.close(),150000);}}};
/* ───────── 2. voix « lecture » ───────── */
async function tts(m,j){
  const v=VO[j.o.g]||VO.f,neu=/3\.8|-4/.test(m),st='chaleureux et vivant, comme un livre audio, '+pace(j.o.rate||1);let r;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),30000);
  try{r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',signal:ac.signal,headers:{'x-goog-api-key':key(),'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts:[neu?{text:j.text,speech_metadata:{style:st}}:{text:'Lis mot pour mot, ton '+st+' :\n'+j.text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:neu?{voice:v}:{prebuiltVoiceConfig:{voiceName:v}}}}})});}
  catch(e){throw new Error(e&&e.name==='AbortError'?'lent':'reseau');}finally{clearTimeout(t);}
  if(!r.ok){const x=await r.text().catch(()=>'');if(r.status===401||/API_KEY_INVALID|API key not valid/i.test(x))throw new Error('cle');throw new Error(r.status>=500||(r.status===429&&!/PerDay|per day|daily|limit: 0/i.test(x))?'lent':'refus '+r.status);}
  const q=await r.json(),d=(((((q.candidates||[])[0]||{}).content||{}).parts||[]).find(p=>p.inlineData)||{}).inlineData;if(!d||!d.data)throw new Error('vide');
  let u=un64(d.data);if(u[0]===82&&u[1]===73&&u[2]===70){let o=12;const dv=new DataView(u.buffer);while(o+8<u.length){const id=String.fromCharCode(u[o],u[o+1],u[o+2],u[o+3]),n=dv.getUint32(o+4,true);if(id==='data'){u=u.slice(o+8,Math.min(u.length,o+8+n));break;}o+=8+n+(n&1);}}
  return s16(u);
}
/* ───────── gardé sur l'appareil ───────── */
const canC=()=>{try{return 'caches' in W&&W.isSecureContext;}catch(e){return false;}};
const hash=async k=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(k)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const url=h=>location.origin+'/kc-voix/'+h;
async function cached(k){if(!canC())return null;try{const r=await (await caches.open(CACHE)).match(url(await hash(k)));return r?s16(new Uint8Array(await r.arrayBuffer())):null;}catch(e){return null;}}
async function save(j){if(!canC()||j.n<2000)return;try{
  const h=await hash(j.k),b=new Int16Array(j.n);let o=0;j.pcm.forEach(f=>{for(let i=0;i<f.length;i++)b[o++]=Math.max(-1,Math.min(1,f[i]))*32767;});const C=await caches.open(CACHE);await C.put(url(h),new Response(b.buffer));
  const X=rj('kp_vx_ix',[]).filter(x=>x[0]!==h);X.push([h,b.byteLength]);let s=X.reduce((a,x)=>a+x[1],0);while(s>MAXB&&X.length>1){const x=X.shift();s-=x[1];C.delete(url(x[0]));}wj('kp_vx_ix',X);}catch(e){}}

/* ───────── lecture : les morceaux sont joués l'un derrière l'autre ───────── */
let AC=null,TOK=0,SRC=[];
function ac(){if(!AC)AC=new (W.AudioContext||W.webkitAudioContext)();if(AC.state==='suspended'&&!(W.kcVo&&W.kcVo.paused))AC.resume().catch(()=>{});return AC;}
function play(j,tok){return new Promise((res,rej)=>{const C=ac();let i=0,at=0,tm=0;
  const fin=(f,x)=>{j.ear=null;clearInterval(tm);f(x);};
  const go=()=>{if(tok!==TOK)return fin(rej,'stop');
    if(!i&&!j.done&&j.n<SR*.35)return;   /* un tiers de seconde d'avance avant de commencer */
    while(i<j.pcm.length){const f=j.pcm[i++];if(!f.length)continue;j.heard=true;const b=C.createBuffer(1,f.length,SR),s=C.createBufferSource();b.getChannelData(0).set(f);s.buffer=b;s.connect(W.kcVo?W.kcVo.out(C):C.destination);at=Math.max(at,C.currentTime+.04);s.start(at);at+=f.length/SR;SRC.push(s);s.onended=()=>{const k=SRC.indexOf(s);if(k>=0)SRC.splice(k,1);};}
    if(j.done&&i>=j.pcm.length){if(j.err&&!j.heard)return fin(rej,j.err);if(C.currentTime>=at-.02)fin(j.err?rej:res,j.err||undefined);}};
  j.ear=go;tm=setInterval(go,60);go();});}
function stop(){TOK++;SRC.splice(0).forEach(s=>{try{s.onended=null;s.stop();}catch(e){}});for(const [k,j] of JOBS)if(!j.done){j.dead=true;JOBS.delete(k);if(LV.cur&&LV.cur.j===j){const r=LV.cur;LV.cur=null;clearTimeout(r.tm);LV.drain=Date.now()+1500;r.rej('stop');}}}
const can=()=>!!key()&&navigator.onLine!==false&&LIVE.concat(TTS).some(m=>!isOff(m));
let told='';
function speak(text,o){const tok=++TOK;SRC.splice(0).forEach(s=>{try{s.stop();}catch(e){}});ac();
  return play(job(String(text),o||{}),tok).catch(e=>{
    if(e==='vide'&&!can()&&key()&&navigator.onLine!==false&&told!==day()){told=day();if(typeof showNotif==='function')showNotif('Limite gratuite de Google atteinte pour aujourd’hui : l’autre voix prend le relais','ok');}
    if(e==='cle'&&told!=='cle'){told='cle';if(typeof showNotif==='function')showNotif('Google refuse ta clé : vérifie-la dans Paramètres, partie IA','err');}
    throw e;});}
W.kcVoix={can,speak,stop,prep:(t,o)=>{if(can()&&JOBS.size<8)job(String(t),o||{});},_J:JOBS,_L:LV};
})();
