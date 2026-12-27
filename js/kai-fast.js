/* =========================================================
   kai-fast.js — Kiné+ v135 (11 déc. 2026) : IA ultra-rapides et gratuites pour « Expliquer »
   window.KFAST :
     hasKey() / getKey() / setKey(k)      clé Groq gratuite (console.groq.com/keys), localStorage kcu_groq_key
     openKeyDialog()                      → Promise<bool> : fenêtre d'activation
     groq({system, msgs:[{role,text}], onText, signal, maxTokens}) → texte (réponse en direct)
         Groq = puces spécialisées, ~1000 mots/s (openai/gpt-oss-20b), la réponse arrive presque instantanément.
     free({system, msgs, onText, signal})  → texte : Pollinations (sans clé, sans compte), plus lent (~5 s),
         sert quand aucune clé n'est activée. Limite : ~1 demande / 15 s.
   ========================================================= */
(function(){
'use strict';
const KEY='kcu_groq_key',GM='kp_groq_model',URL_G='https://api.groq.com/openai/v1/';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getKey=()=>{try{return localStorage.getItem(KEY)||'';}catch(e){return '';}};
const setKey=k=>{try{if(k)localStorage.setItem(KEY,k);else localStorage.removeItem(KEY);}catch(e){}};
function Err(msg,kind){const e=new Error(msg);e.kind=kind;return e;}
const aborted=()=>{const e=new Error('aborted');e.name='AbortError';return e;};
/* du plus rapide au plus fort ; ceux qui n'existent plus sont sautés (404 / décommissionné) */
/* v142 : modèles Groq qui VOIENT les images (gratuits avec la même clé, ~450 mots/s) */
const VMODELS=['qwen/qwen3.8-27b','qwen/qwen3.6-27b','meta-llama/llama-4-maverick-17b-128e-instruct','meta-llama/llama-4-scout-17b-16e-instruct'],GV='kp_groq_vmodel';
const noThink=t=>String(t).replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/^\s+/,'');
const MODELS=['openai/gpt-oss-20b','llama-3.1-8b-instant','openai/gpt-oss-120b','llama-3.3-70b-versatile'];
let noReasonParams=false;
function msgs(o){return [{role:'system',content:o.system||''}].concat((o.msgs||[]).map(m=>({role:m.role==='model'?'assistant':'user',content:m.img?[{type:'text',text:m.text},{type:'image_url',image_url:{url:m.img}}]:m.text})));}
async function sse(r,o){
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',full='';
  for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:'))continue;
      const d=line.slice(5).trim();if(d==='[DONE]')continue;let j=null;try{j=JSON.parse(d);}catch(e){continue;}
      if(j.error)throw Err(j.error.message||'erreur','busy');
      const t=(((j.choices||[])[0]||{}).delta||{}).content;if(t){full+=t;const v=noThink(full);if(v&&o.onText)o.onText(v,t);}}}
  return noThink(full);
}
async function groq(o){
  const k=getKey();if(!k)throw Err('Pas de clé Groq','nokey');
  const vis=(o.msgs||[]).some(m=>m.img),ML=vis?VMODELS:MODELS,SK=vis?GV:GM;
  let saved='';try{saved=localStorage.getItem(SK)||'';}catch(e){}
  const best=['openai/gpt-oss-120b','llama-3.3-70b-versatile'],list=o.strong&&!vis?best.concat(ML.filter(m=>!best.includes(m))):saved&&ML.includes(saved)?[saved].concat(ML.filter(m=>m!==saved)):ML.slice();   /* v218 : strong = le plus juste avant le plus rapide */
  let last=null;
  for(const m of list){
    const b={model:m,messages:msgs(o),stream:true,temperature:o.temperature==null?.4:o.temperature,max_completion_tokens:o.maxTokens||900};
    const oss=/gpt-oss/.test(m),qw=/^qwen/.test(m);
    if(oss&&!noReasonParams){b.reasoning_effort=o.strong?'medium':'low';b.include_reasoning=false;}
    if(qw&&!noReasonParams)b.reasoning_effort='none';   /* réponse tout de suite, sans « réflexion » */
    let r;
    try{r=await fetch(URL_G+'chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify(b),signal:o.signal});}
    catch(e){if(e&&e.name==='AbortError')throw e;throw Err('Impossible de joindre Groq (internet coupé ?)','net');}
    if(!r.ok){
      let j=null;try{j=await r.json();}catch(e){}const msg=((j&&j.error&&j.error.message)||'')+' '+((j&&j.error&&j.error.code)||'');
      if(r.status===401)throw Err('Groq refuse cette clé : vérifie que tu l’as copiée en entier.','key');
      if(r.status===400&&(oss||qw)&&!noReasonParams&&/reasoning/i.test(msg)){noReasonParams=true;return groq(o);}
      if(r.status===404||/decommission|not found|does not exist|model_not_found/i.test(msg)){last=Err('Modèle Groq introuvable','model');continue;}
      if(r.status===429){last=Err('Limite gratuite de Groq atteinte pour le moment','rate');continue;}
      last=Err('Groq : '+(msg.trim()||('erreur '+r.status)),'busy');continue;
    }
    const full=await sse(r,o);
    if(!full.trim()){last=Err('L’IA n’a rien répondu','busy');continue;}
    if(!o.strong)try{localStorage.setItem(SK,m);}catch(e){}
    return full;
  }
  throw last||Err('Groq indisponible','busy');
}
/* Pollinations : gratuit sans clé. Une demande à la fois, ~1 / 15 s ; le service fait patienter de 2 à 45 s selon l'affluence.
   v213 : réponse écrite en direct (avant : rien à l'écran jusqu'au dernier mot, et abandon après 25 s alors que la réponse allait arriver) */
let lastFree=0;
async function free(o){
  const wait=lastFree+15500-Date.now();if(wait>0)throw Err('IA sans clé : attends quelques secondes entre deux questions','rate');
  lastFree=Date.now();
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),o.timeout||55000);
  if(o.signal)o.signal.addEventListener('abort',()=>ctl.abort(),{once:true});
  try{
    const r=await fetch('https://text.pollinations.ai/openai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'openai-fast',stream:true,messages:msgs(o),temperature:.4}),signal:ctl.signal});
    if(!r.ok)throw Err(r.status===429?'IA sans clé très demandée : réessaie dans 15 secondes':'IA sans clé indisponible ('+r.status+')',r.status===429?'rate':'busy');
    if(/event-stream/.test(r.headers.get('content-type')||'')){const t=(await sse(r,o)).trim();if(!t)throw Err('L’IA n’a rien répondu','busy');return t;}
    const j=await r.json();const t=String(((((j||{}).choices||[])[0]||{}).message||{}).content||'').trim();
    if(!t)throw Err('L’IA n’a rien répondu','busy');
    o.onText&&o.onText(t,t);return t;
  }catch(e){if(o.signal&&o.signal.aborted)throw aborted();if(e&&e.name==='AbortError')throw Err('IA sans clé trop lente, réessaie','busy');throw e;}
  finally{clearTimeout(tm);}
}
/* connexion préparée (DNS + TLS) dès qu'on sélectionne du texte */
let warmT=0;
function warm(){if(!getKey()||Date.now()-warmT<45000)return;warmT=Date.now();fetch(URL_G+'models',{headers:{'Authorization':'Bearer '+getKey()}}).catch(()=>{});}

function openKeyDialog(){
  return new Promise(res=>{
    document.querySelectorAll('.kai-dlg-bg').forEach(x=>x.remove());
    const has=!!getKey();
    const bg=document.createElement('div');bg.className='kai-dlg-bg';
    bg.innerHTML=`<div class="kai-dlg" role="dialog" aria-modal="true" aria-label="IA ultra-rapide">
      <button class="kai-x" aria-label="Fermer"><span class="ms">close</span></button>
      <div class="kai-dlg-ic"><span class="ms">bolt</span></div>
      <h2>IA ultra-rapide (gratuite)</h2>
      <p class="kai-lead"><b>Groq</b> répond presque instantanément (jusqu’à 1000 mots par seconde) pour <b>Expliquer</b> et traduire. C’est <b>gratuit</b>, sans carte bancaire : il faut juste une « clé » (1 minute, une seule fois). Elle travaille <b>en même temps</b> que Gemini : la plus rapide répond.</p>
      ${has?`<div class="kai-ok"><span class="ms">check_circle</span>L’IA ultra-rapide est activée sur cet appareil.</div>`:''}
      <ol class="kai-steps">
        <li><span>1</span><div><b>Ouvre Groq</b> et connecte-toi (avec Google, c’est le plus simple).<a class="btn btn-g btn-sm" href="https://console.groq.com/keys" target="_blank" rel="noopener"><span class="ms">open_in_new</span>Ouvrir Groq</a></div></li>
        <li><span>2</span><div>Clique sur <b>« Create API Key »</b>, donne-lui un nom (ex. Kiné), puis <b>copie</b> la clé (elle commence par « gsk_ »).</div></li>
        <li><span>3</span><div><b>Colle-la ici :</b><input class="fi kai-in" type="password" autocomplete="off" spellcheck="false" placeholder="${has?'Nouvelle clé (laisse vide pour garder l’actuelle)':'gsk_…'}"></div></li>
      </ol>
      <div class="kai-msg" role="status"></div>
      <div class="kai-row">
        <button class="btn btn-p kai-save"><span class="ms">bolt</span>${has?'Remplacer la clé':'Activer'}</button>
        ${has?'<button class="btn btn-g kai-del"><span class="ms">key_off</span>Retirer la clé</button>':''}
        <button class="btn btn-g kai-cancel">${has?'Fermer':'Plus tard'}</button>
      </div>
      <p class="kai-note"><span class="ms">lock</span>La clé reste sur ton appareil et n’est envoyée qu’à Groq. Elle lit aussi les images, les schémas et les tableaux.</p>
    </div>`;
    document.body.appendChild(bg);
    const inp=bg.querySelector('.kai-in'),msg=bg.querySelector('.kai-msg'),save=bg.querySelector('.kai-save');
    const close=v=>{bg.remove();res(v);};
    bg.addEventListener('click',e=>{if(e.target===bg)close(!!getKey());});
    bg.querySelector('.kai-x').onclick=()=>close(!!getKey());
    bg.querySelector('.kai-cancel').onclick=()=>close(!!getKey());
    const del=bg.querySelector('.kai-del');if(del)del.onclick=()=>{setKey('');if(typeof showNotif==='function')showNotif('Clé Groq retirée','ok');close(false);};
    const go=async()=>{
      const k=inp.value.trim().replace(/\s+/g,'');
      if(!k){if(has)close(true);else{msg.className='kai-msg err';msg.textContent='Colle d’abord ta clé.';inp.focus();}return;}
      if(!/^gsk_[\w-]{20,}$/.test(k)){msg.className='kai-msg err';msg.textContent='Ça ne ressemble pas à une clé Groq (elle commence par « gsk_ »).';return;}
      save.disabled=true;msg.className='kai-msg';msg.textContent='Vérification auprès de Groq…';
      try{const r=await fetch(URL_G+'models',{headers:{'Authorization':'Bearer '+k}});
        if(r.status===401)throw Err('Groq refuse cette clé : vérifie que tu l’as copiée en entier.','key');
        if(!r.ok)throw Err('Groq ne répond pas ('+r.status+'), réessaie','busy');
        setKey(k);msg.className='kai-msg ok';msg.textContent='C’est bon, l’IA ultra-rapide est activée !';
        if(typeof showNotif==='function')showNotif('IA ultra-rapide activée','ok');setTimeout(()=>close(true),600);}
      catch(e){save.disabled=false;msg.className='kai-msg err';msg.textContent=(e&&e.message)||'Clé refusée';}
    };
    save.onclick=go;
    inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go();if(e.key==='Escape')close(!!getKey());});
    setTimeout(()=>inp.focus(),50);
  });
}
window.KFAST={hasKey:()=>!!getKey(),getKey,setKey,groq,free,warm,openKeyDialog};
})();
