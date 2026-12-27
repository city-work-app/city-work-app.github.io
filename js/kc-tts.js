/* =========================================================
   kc-tts.js — v86 (25 nov. 2026) : VOIX NATURELLE (IA dans le navigateur)
   Les voix du système (« Thomas »…) sont robotiques. Ici : modèles Piper (VITS, licence libre) exécutés dans le navigateur
   avec onnxruntime-web (WebAssembly) — voix bien plus humaine, et hors ligne une fois téléchargée.
     · modèles : huggingface.co/diffusionstudio/piper-voices (≈ 63 Mo par voix, une seule fois, Cache API « kc-tts-v1 ») ;
     · phonèmes : piper_phonemize (espeak-ng compilé en wasm, paquet @diffusionstudio/piper-wasm) ;
     · une session ONNX par voix gardée en mémoire ; la phrase suivante est calculée pendant que la précédente est lue.
   API : window.KTTS = {VOICES, voiceFor(lang,g), isReady(id), cached(id), download(id,onProg), speak(chunks,{lang,g,rate}), stop()}
   ========================================================= */
(function(){
'use strict';
const ORT='https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/';
const PIPER_JS='https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js';
const PIPER_WASM='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const HF='https://huggingface.co/diffusionstudio/piper-voices/resolve/main/';
const CACHE='kc-tts-v1';
const VOICES={
  'fr-f':{p:'fr/fr_FR/siwis/medium/fr_FR-siwis-medium',lang:'fr',g:'f',n:'Française · femme'},
  'fr-m':{p:'fr/fr_FR/tom/medium/fr_FR-tom-medium',lang:'fr',g:'m',n:'Française · homme'},
  'es-f':{p:'es/es_ES/sharvard/medium/es_ES-sharvard-medium',sid:1,lang:'es',g:'f',n:'Espagnole · femme'},
  'es-m':{p:'es/es_ES/sharvard/medium/es_ES-sharvard-medium',sid:0,lang:'es',g:'m',n:'Espagnole · homme'},
  'en-f':{p:'en/en_US/hfc_female/medium/en_US-hfc_female-medium',lang:'en',g:'f',n:'Anglaise · femme'},
  'en-m':{p:'en/en_US/hfc_male/medium/en_US-hfc_male-medium',lang:'en',g:'m',n:'Anglaise · homme'}
};
const MB=63;
const voiceFor=(lang,g)=>VOICES[(lang||'fr')+'-'+(g==='m'?'m':'f')]?(lang||'fr')+'-'+(g==='m'?'m':'f'):'fr-f';
const canCache=()=>{try{return 'caches' in window&&window.isSecureContext;}catch(e){return false;}};

/* ───────── téléchargement / cache ───────── */
const MEM={};          /* chemin → ArrayBuffer (si pas de Cache API) */
const KNOWN={};        /* chemin → true quand on sait qu'il est en cache */
async function cachedResp(url){if(!canCache())return null;try{const c=await caches.open(CACHE);return await c.match(url)||null;}catch(e){return null;}}
async function fetchBuf(url,onProg){
  const hit=await cachedResp(url);if(hit){KNOWN[url]=true;return hit.arrayBuffer();}
  if(MEM[url])return MEM[url];
  const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);
  const tot=+r.headers.get('content-length')||0;
  let buf;
  if(r.body&&onProg&&tot){
    const rd=r.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProg(got,tot);}
    const u=new Uint8Array(got);let o=0;for(const p of parts){u.set(p,o);o+=p.length;}buf=u.buffer;
  }else buf=await r.arrayBuffer();
  if(canCache()){try{const c=await caches.open(CACHE);await c.put(url,new Response(buf.slice(0),{headers:{'content-type':'application/octet-stream'}}));KNOWN[url]=true;}catch(e){MEM[url]=buf;}}
  else MEM[url]=buf;
  return buf;
}
async function cached(id){const v=VOICES[id];if(!v)return false;const u=HF+v.p+'.onnx';if(KNOWN[u]||MEM[u]||SESS[v.p])return true;return !!(await cachedResp(u));}

/* ───────── moteur ───────── */
let ortP=null;
function loadOrt(){
  if(window.ort)return Promise.resolve(window.ort);
  if(!ortP)ortP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=ORT+'ort.min.js';s.onload=()=>window.ort?res(window.ort):rej(new Error('ort'));s.onerror=()=>{ortP=null;rej(new Error('Impossible de charger le moteur de voix (connexion ?)'));};document.head.appendChild(s);});
  return ortP;
}
let piperP=null;
const piperMod=()=>piperP||(piperP=import(PIPER_JS).catch(e=>{piperP=null;throw e;}));
const SESS={};   /* p → {s, cfg} */
const LOADING={};
async function session(id,onProg){
  const v=VOICES[id];if(SESS[v.p])return SESS[v.p];
  if(LOADING[v.p])return LOADING[v.p];
  return LOADING[v.p]=(async()=>{
    try{
      const ort=await loadOrt();
      ort.env.wasm.wasmPaths=ORT;
      ort.env.wasm.numThreads=window.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
      const [cj,mb]=await Promise.all([fetchBuf(HF+v.p+'.onnx.json'),fetchBuf(HF+v.p+'.onnx',onProg)]);
      const cfg=JSON.parse(new TextDecoder().decode(cj));
      const s=await ort.InferenceSession.create(mb,{executionProviders:['wasm']});
      return SESS[v.p]={s,cfg};
    }finally{delete LOADING[v.p];}
  })();
}
/* textes → listes de phonèmes (une seule instance wasm pour toutes les phrases) */
async function phonemize(texts,voice){
  const mod=await piperMod();
  const out=[];
  const m=await mod.createPiperPhonemize({
    print:l=>{try{const j=JSON.parse(l);if(j&&j.phoneme_ids)out.push(j.phoneme_ids);}catch(e){}},
    printErr:()=>{},
    locateFile:f=>f.endsWith('.wasm')?PIPER_WASM+'.wasm':f.endsWith('.data')?PIPER_WASM+'.data':f
  });
  for(const t of texts){
    const before=out.length;
    try{m.callMain(['-l',voice,'--input',JSON.stringify([{text:t}]),'--espeak_data','/espeak-ng-data']);}catch(e){}
    if(out.length===before)out.push(null);
  }
  return out;
}
async function synth(S,ids,sid,rate){
  const ort=window.ort,c=S.cfg,inf=c.inference||{};
  const feeds={
    input:new ort.Tensor('int64',BigInt64Array.from(ids,x=>BigInt(x)),[1,ids.length]),
    input_lengths:new ort.Tensor('int64',BigInt64Array.from([BigInt(ids.length)]),[1]),
    scales:new ort.Tensor('float32',Float32Array.from([inf.noise_scale??.667,(inf.length_scale??1)/(rate||1),inf.noise_w??.8]),[3])
  };
  if(c.speaker_id_map&&Object.keys(c.speaker_id_map).length)feeds.sid=new ort.Tensor('int64',BigInt64Array.from([BigInt(sid||0)]),[1]);
  const r=await S.s.run(feeds);
  return {pcm:r.output.data,sr:(c.audio&&c.audio.sample_rate)||22050};
}

/* ───────── lecture ───────── */
let AC=null,SRC=null,TOK=0;
function ac(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;AC=new C();}if(AC.state==='suspended'&&!(window.kcVo&&window.kcVo.paused))AC.resume().catch(()=>{});return AC;}
function playPCM(a,tok){
  return new Promise((res,rej)=>{
    if(tok!==TOK){rej('stop');return;}
    const C=ac(),pcm=a.pcm;
    /* coupe le silence du début / de la fin (garde 40 ms) */
    let s=0,e=pcm.length-1;const th=.004,keep=Math.round(a.sr*.04);
    while(s<e&&Math.abs(pcm[s])<th)s++;while(e>s&&Math.abs(pcm[e])<th)e--;
    s=Math.max(0,s-keep);e=Math.min(pcm.length-1,e+keep);
    const n=Math.max(1,e-s+1),b=C.createBuffer(1,n,a.sr);b.getChannelData(0).set(pcm.subarray(s,e+1));
    const src=C.createBufferSource();src.buffer=b;
    const g=C.createGain();g.gain.value=.95;src.connect(g);g.connect(window.kcVo?window.kcVo.out(C):C.destination);
    SRC=src;src.onended=()=>{if(SRC===src)SRC=null;tok===TOK?res():rej('stop');};
    src.start();
  });
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* chunks : phrases déjà nettoyées ; renvoie une promesse (rejetée « stop » si on coupe) */
async function speak(chunks,o){
  o=o||{};const tok=++TOK;stopSrc();
  const id=o.id&&VOICES[o.id]?o.id:voiceFor(o.lang,o.g),v=VOICES[id];
  ac();   /* débloque l'audio pendant le geste de l'utilisateur */
  const S=await session(id);
  if(tok!==TOK)throw 'stop';
  /* découpe en phrases courtes : plus naturel et la 1re phrase part vite */
  const sent=[];
  chunks.forEach(c=>{String(c).split(/(?<=[.!?;:¿¡])\s+(?=\S)/).forEach(p=>{p=p.trim();if(!p)return;
    while(p.length>260){let k=p.lastIndexOf(', ',260);if(k<80)k=p.lastIndexOf(' ',260);if(k<40)k=260;sent.push(p.slice(0,k+1).trim());p=p.slice(k+1).trim();}
    if(p)sent.push(p);});
    sent.push(null);   /* fin d'un morceau = petite pause */
  });
  const texts=sent.filter(Boolean);
  if(!texts.length)return;
  const espeak=(S.cfg.espeak&&S.cfg.espeak.voice)||v.lang;
  const ph=await phonemize(texts,espeak);
  if(tok!==TOK)throw 'stop';
  let ti=0;const jobs=[];
  const job=k=>jobs[k]||(jobs[k]=(ph[k]&&ph[k].length?synth(S,ph[k],v.sid,o.rate||1):Promise.resolve(null)));
  for(const s of sent){
    if(tok!==TOK)throw 'stop';
    if(s===null){await wait(260);continue;}
    const k=ti++;const a=await job(k);
    if(k+1<texts.length)job(k+1);   /* calcule la suivante pendant la lecture */
    if(tok!==TOK)throw 'stop';
    if(a)await playPCM(a,tok);
    await wait(/[,;:]$/.test(s)?80:140);
  }
}
function stopSrc(){try{if(SRC){SRC.onended=null;SRC.stop();}}catch(e){}SRC=null;}
function stop(){TOK++;stopSrc();}
async function download(id,onProg){
  await loadOrt();await piperMod();
  await session(id,onProg);
  /* précharge aussi le wasm d'espeak */
  try{await phonemize(['ok'],VOICES[id].lang);}catch(e){}
  return true;
}
window.KTTS={VOICES,MB,voiceFor,cached,isReady:id=>!!(VOICES[id]&&SESS[VOICES[id].p]),loading:id=>!!(VOICES[id]&&LOADING[VOICES[id].p]),download,speak,stop};
})();
