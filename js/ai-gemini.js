/* =========================================================
   ai-gemini.js — IA gratuite partagée (Gemini de Google), 15 nov. 2026
   Même clé que Cours ↔ Annales : localStorage.kcu_gemini_key (créée gratuitement sur aistudio.google.com).
   window.KAI :
     hasKey() / getKey() / setKey(k)
     ensureKey()               → Promise<bool> : ouvre la fenêtre d'activation si besoin
     openKeyDialog()           → fenêtre d'activation / gestion de la clé
     stream({system, contents, onText, signal, temperature, fast, maxTokens, think, gap}) → texte complet (réponse en direct)
                               fast:true (v130) = modèles 2.5 flash d'abord, sans « réflexion » → la réponse commence tout de suite
     ask({system, contents, json, schema, temperature})      → texte (ou objet si json)
     pdfPart(file)             → {inline_data} (≤ 14 Mo) sinon {text} extrait avec PDF.js
     md(text)                  → HTML (mini Markdown : titres, listes, gras, italique, code, tableaux, citations)
   ========================================================= */
(function(){
'use strict';
const KEY='kcu_gemini_key',BASE='https://generativelanguage.googleapis.com/v1beta/';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getKey=()=>{try{return localStorage.getItem(KEY)||'';}catch(e){return '';}};
const setKey=k=>{try{if(k)localStorage.setItem(KEY,k);else localStorage.removeItem(KEY);}catch(e){}try{sessionStorage.removeItem('kai_models2');}catch(e){}};
function Err(msg,kind,wait){const e=new Error(msg);e.kind=kind;e.wait=wait||0;return e;}
async function readErr(r){
  let j=null;try{j=await r.json();}catch(e){}
  const err=(j&&j.error)||{},msg=err.message||('erreur '+r.status),det=JSON.stringify(err.details||[]);
  if(/API_KEY_INVALID|API key not valid/i.test(msg+det)||r.status===401)return Err('Google refuse cette clé : vérifie que tu l’as copiée en entier.','key');
  if((r.status===403||r.status===404||r.status===400)&&/\bfile\b/i.test(msg)&&!/too large|exceeds/i.test(msg))return Err('Le cours envoyé n’est plus chez Google','file');   /* v213 : gardé 48 h */
  if(r.status===400&&/thinking/i.test(msg))return Err('Réglage refusé','think');
  if(r.status===403)return Err('Google refuse cette clé ('+msg+').','key');
  if(r.status===429){
    const daily=/PerDay|per day|daily/i.test(msg+det),m=det.match(/"retryDelay":"(\d+)/);
    return Err(daily?'Limite gratuite de Gemini atteinte pour aujourd’hui avec ce modèle':'Trop de demandes d’un coup : réessaie dans quelques secondes',daily?'daily':'rate',m?+m[1]:15);
  }
  if(r.status===404)return Err('Modèle introuvable','model');
  if(r.status===400&&/too large|exceeds|size/i.test(msg))return Err('Document trop gros pour l’IA : essaie un PDF plus léger.','size');
  /* v71 : 503 = modèle surchargé (fréquent avec les modèles récents / « preview ») ; 500 / 504 = erreur interne ou délai dépassé.
     Ce n'est plus affiché tout de suite : withModels réessaie puis passe au modèle suivant. */
  if(r.status===504)return Err('Google met trop de temps à répondre (document très long ?), réessaie','busy',4);
  if(r.status>=500)return Err('Google est surchargé en ce moment, réessaie dans un instant','busy',4);
  return Err('Gemini : '+msg,'other');
}
async function call(path,body,signal){
  let r;
  try{r=await fetch(BASE+path,{method:body?'POST':'GET',headers:Object.assign({'x-goog-api-key':getKey()},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined,signal});}
  catch(e){if(e&&e.name==='AbortError')throw e;throw Err('Impossible de joindre Google (internet coupé ?)','net');}
  if(!r.ok)throw await readErr(r);
  return r;
}
/* Meilleurs modèles « flash » disponibles pour cette clé (gratuits), du plus récent au plus ancien */
async function models(){
  try{const c=JSON.parse(sessionStorage.getItem('kai_models2')||'null');if(c&&c.length)return c;}catch(e){}
  const j=await (await call('models?pageSize=200')).json();
  /* v71 : les versions stables d'abord (les « preview » sont souvent surchargées), puis preview, puis « lite » */
  const score=n=>{const m=n.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?(-preview[\w-]*|-exp[\w-]*|-\d{3})?$/);if(!m)return -1;return 300+parseFloat(m[1])*10-(m[2]?200:0)-(m[3]&&!/^-\d{3}$/.test(m[3])?100:0);};
  let ms=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>String(m.name||'').replace(/^models\//,''))
    .filter(n=>score(n)>0&&!/image|tts|audio|live|thinking|8b/.test(n)).sort((a,b)=>score(b)-score(a));
  if(!ms.length)ms=FASTM.slice();
  try{sessionStorage.setItem('kai_models2',JSON.stringify(ms));}catch(e){}
  return ms;
}
/* v213 : temps de réflexion du modèle avant d'écrire. Sans ce réglage, les Gemini 3 réfléchissent « moyennement » à chaque demande : plusieurs secondes de silence.
   o.think = 'minimal' | 'low' | 'medium' | 'high' ; par défaut : minimal en mode rapide, low sinon. Niveau refusé par un modèle → le suivant, puis aucun. */
const NOLV={'gemini-3.8-flash':['minimal']};
function level(o,m){if(!m||!/^gemini-([3-9]|\d\d)/.test(m))return '';const no=NOLV[m]||[],L=['minimal','low','medium','high'];if(no.includes('*'))return '';
  for(let i=Math.max(0,L.indexOf(o.think||(o.fast?'minimal':'low')));i<L.length;i++)if(!no.includes(L[i]))return L[i];return '';}
async function gen(m,kind,o,signal){
  for(;;){const lv=level(o,m);try{return await call('models/'+m+':'+kind,body(o,m),signal);}catch(e){if(e.kind!=='think')throw e;if(!lv){e.kind='other';throw e;}(NOLV[m]=NOLV[m]||[]).push(lv);}}}
function body(o,m){
  /* v142 : les modèles 3 et plus n'acceptent plus « temperature » ni « thinkingBudget » (réglages de la famille 2.5) */
  const old=!m||/^gemini-[12]\b/.test(m);
  const b={contents:o.contents,generationConfig:old?{temperature:o.temperature==null?.6:o.temperature}:{}};
  if(o.fast&&m&&/^gemini-2\.5-flash-lite/.test(m))b.generationConfig.thinkingConfig={thinkingBudget:0};
  {const lv=level(o,m);if(lv)b.generationConfig.thinkingConfig={thinkingLevel:lv};}
  if(o.maxTokens)b.generationConfig.maxOutputTokens=o.maxTokens;
  if(o.system)b.systemInstruction={parts:[{text:o.system}]};
  if(o.json){b.generationConfig.responseMimeType='application/json';if(o.schema)b.generationConfig.responseSchema=o.schema;}
  return b;
}
const textOf=j=>((((j||{}).candidates||[])[0]||{}).content||{}).parts?j.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text||'').join(''):'';
/* Essaie les modèles dans l'ordre : modèle absent ou quota du jour épuisé → modèle suivant */
/* v71 : surcharge (busy) ou trop de demandes (rate) → modèle suivant, puis jusqu'à 3 tours avec une pause croissante
   (avant : « Google est surchargé » s'affichait dès la première réponse 503). o.onStatus(texte) prévient l'écran. */
const sleep=(ms,signal)=>new Promise((res,rej)=>{const t=setTimeout(res,ms);if(signal)signal.addEventListener('abort',()=>{clearTimeout(t);const e=new Error('aborted');e.name='AbortError';rej(e);},{once:true});});
/* v142 : les plus rapides (gratuits) aujourd'hui. gemini-2.5-flash n'existe plus (Google le renvoie vers 3.5 flash-lite) : c'est ce qui rendait la lecture des images si lente */
const FASTM=['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-2.5-flash-lite'];
let goodModel='',goodFast='';/* dernier modèle qui a répondu (demandes normales / rapides) : essayé en premier */
const good=(o,m)=>{if(o.fast)goodFast=m;else goodModel=m;};
async function withModels(fn,o){
  o=o||{};
  /* v132 : en mode rapide, on n'attend pas la liste des modèles (un aller-retour de moins) : flash-lite (le plus rapide) puis flash */
  let ms;
  if(o.fast){let c=null;try{c=JSON.parse(sessionStorage.getItem('kai_models2')||'null');}catch(e){}
    if(c&&c.length)ms=c;else{ms=FASTM.slice();models().catch(()=>{});}}
  else ms=await models();
  const gd=o.fast?goodFast:goodModel;if(gd&&ms.includes(gd))ms=[gd].concat(ms.filter(m=>m!==gd));
  if(o.fast){const f=n=>{const i=FASTM.indexOf(n);return i>=0?i:/flash-lite/.test(n)?FASTM.length:FASTM.length+1;};ms=ms.slice().sort((a,b)=>f(a)-f(b));}   /* v130 : modèles rapides d'abord */
  let last=null,dead=new Set();
  for(let round=0;round<3;round++){
    if(round){
      const wait=round===1?2500:6000;
      try{o.onStatus&&o.onStatus('Google est très demandé en ce moment, nouvel essai…');}catch(e){}
      await sleep(wait,o.signal);
    }
    let tried=0;
    for(const m of ms){
      if(dead.has(m))continue;tried++;
      try{const r=await fn(m);good(o,m);try{o.onStatus&&o.onStatus('');}catch(e){}return r;}
      catch(e){
        if(e&&e.name==='AbortError')throw e;
        last=e;
        if(e.kind==='model'||e.kind==='daily'){dead.add(m);continue;}
        if(e.kind==='busy'||e.kind==='rate'){if(e.kind==='rate'&&e.wait>20)dead.add(m);continue;}
        throw e;
      }
    }
    if(!tried)break;
  }
  if(last&&(last.kind==='busy'||last.kind==='rate'))last.message='Google est surchargé en ce moment (tous les modèles gratuits sont occupés). Réessaie dans une minute.';
  throw last||Err('Aucun modèle Gemini disponible','model');
}
async function ask(o){
  return withModels(async m=>{
    const j=await (await gen(m,'generateContent',o,o.signal)).json();
    const fb=j&&j.promptFeedback&&j.promptFeedback.blockReason;
    if(fb)throw Err('Gemini a refusé de répondre ('+fb+')','other');
    const t=textOf(j);
    if(!o.json)return t;
    try{return JSON.parse(t);}catch(e){const m2=t.match(/[\[{][\s\S]*[\]}]/);if(m2)return JSON.parse(m2[0]);throw Err('Réponse illisible, réessaie','other');}
  },o);
}
/* v133 : mode rapide = « course » entre modèles. Le 1er modèle part tout de suite ; s'il n'a rien écrit après 1,6 s
   (ou s'il échoue), le suivant part EN MÊME TEMPS ; le premier qui écrit gagne, l'autre est arrêté.
   Avant : on attendait la fin (ou l'échec) de l'un pour essayer l'autre, avec des pauses → jusqu'à 30 s. */
function readSSE(r,o,onFirst,isWin){
  return (async()=>{const rd=r.body.getReader(),dec=new TextDecoder();let buf='',full='';
    for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
      while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:'))continue;
        let j=null;try{j=JSON.parse(line.slice(5));}catch(e){continue;}
        if(j.error){const em=j.error.message||'erreur';if(!full)throw Err('Google est surchargé','busy',4);throw Err('Gemini : '+em,'other');}
        const t=textOf(j);if(t){if(!full)onFirst();if(!isWin())return full;full+=t;o.onText&&o.onText(full,t);}}}
    if(!full)throw Err('L’IA n’a rien répondu, réessaie','busy');return full;})();
}
function streamRace(o){
  let c=null;try{c=JSON.parse(sessionStorage.getItem('kai_models2')||'null');}catch(e){}
  const lite=c&&c.length?FASTM.filter(n=>c.includes(n)):FASTM,gd=o.fast?goodFast:goodModel;
  /* v213 : la course sert aussi aux demandes normales : les deux meilleurs modèles, puis un rapide si aucun n'a commencé à écrire */
  const pool=o.fast?lite.concat((c||[]).filter(n=>/flash/.test(n))):(c||[]).filter(n=>/flash/.test(n)&&!/lite|preview|exp/.test(n)).slice(0,2).concat(lite);
  let ms=[...new Set(pool.length?pool:FASTM)];if(gd&&(!o.fast||FASTM.includes(gd))&&ms.includes(gd))ms=[gd].concat(ms.filter(m=>m!==gd));ms=ms.slice(0,3);
  const gap=o.fast?1200:/^(medium|high)$/.test(o.think||'')?12000:o.gap||3500;
  return new Promise((resolve,reject)=>{
    let win=null,i=0,active=0,last=null,over=false,hedge=0;const ctls=[];
    const fin=(ok,v)=>{if(over)return;over=true;clearTimeout(hedge);ctls.forEach(x=>{if(x!==win)try{x.abort();}catch(e){}});ok?resolve(v):reject(v);};
    if(o.signal)o.signal.addEventListener('abort',()=>{ctls.forEach(x=>{try{x.abort();}catch(e){}});const e=new Error('aborted');e.name='AbortError';fin(false,e);},{once:true});
    const next=()=>{if(over||win)return;if(i>=ms.length){if(!active)fin(false,last||Err('Aucun modèle Gemini disponible','model'));return;}
      const m=ms[i++],ctl=new AbortController();ctls.push(ctl);active++;
      clearTimeout(hedge);hedge=setTimeout(next,gap);
      gen(m,'streamGenerateContent?alt=sse',o,ctl.signal)
        .then(r=>readSSE(r,o,()=>{if(!win){win=ctl;good(o,m);clearTimeout(hedge);ctls.forEach(x=>{if(x!==ctl)try{x.abort();}catch(e){}});}},()=>win===ctl))
        .then(full=>{active--;if(win===ctl)fin(true,full);},e=>{active--;if(e&&e.name==='AbortError'&&win!==ctl){if(!win&&!active)next();return;}
          if(win===ctl){fin(false,e);return;}last=e;if(e&&(e.kind==='key'||e.kind==='file')){fin(false,e);return;}next();if(!active&&i>=ms.length)fin(false,last);});
    };
    next();
  });
}
async function stream(o){
  if(!o.json){if(!o.fast)await models().catch(()=>{});   /* la liste est gardée pour la visite */
    let part=false;const o2=Object.assign({},o,{onText:(f,t)=>{part=true;o.onText&&o.onText(f,t);}});
    try{return await streamRace(o2);}catch(e){if((e&&e.name==='AbortError')||(e&&/^(key|file)$/.test(e.kind))||(part&&!o.fast))throw e;/* sinon : chemin normal (pauses + autres modèles) */}}
  return withModels(async m=>{
    const r=await gen(m,'streamGenerateContent?alt=sse',o,o.signal);
    const rd=r.body.getReader(),dec=new TextDecoder();let buf='',full='';
    for(;;){
      const {value,done}=await rd.read();if(done)break;
      buf+=dec.decode(value,{stream:true});
      let i;
      while((i=buf.indexOf('\n'))>=0){
        const line=buf.slice(0,i).trim();buf=buf.slice(i+1);
        if(!line.startsWith('data:'))continue;
        let j=null;try{j=JSON.parse(line.slice(5));}catch(e){continue;}
        if(j.error){const em=j.error.message||'erreur';if(!full&&(/overload|unavailable|internal|exhausted/i.test(em)||(j.error.code||0)>=429))throw Err('Google est surchargé','busy',4);throw Err('Gemini : '+em,'other');}
        const t=textOf(j);if(t){full+=t;o.onText&&o.onText(full,t);}
      }
    }
    if(!full)throw Err('L’IA n’a rien répondu, réessaie','busy');
    return full;
  },o);
}

/* PDF → partie de message : le PDF lui-même (l'IA voit aussi les schémas) si ≤ 14 Mo, sinon le texte extrait */
function b64(buf){let s='';const a=new Uint8Array(buf),n=0x8000;for(let i=0;i<a.length;i+=n)s+=String.fromCharCode.apply(null,a.subarray(i,i+n));return btoa(s);}
async function pdfText(buf,max){
  await KNeed('pdf').catch(()=>{});
  if(typeof pdfjsLib==='undefined')throw Err('Le lecteur PDF n’est pas chargé : recharge la page.','other');
  const pdf=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;let out='';
  for(let p=1;p<=pdf.numPages&&out.length<(max||900000);p++){
    const tc=await (await pdf.getPage(p)).getTextContent();
    out+='\n\n[Page '+p+']\n'+tc.items.map(it=>it.str+(it.hasEOL?'\n':' ')).join('');
  }
  return {text:out,pages:pdf.numPages};
}
async function pdfPart(file){
  const buf=await file.arrayBuffer();
  if(buf.byteLength<=14*1024*1024)return {part:{inline_data:{mime_type:'application/pdf',data:b64(buf)}},buf,mode:'pdf'};
  const t=await pdfText(buf);
  return {part:{text:'Document « '+file.name+' » ('+t.pages+' pages, texte extrait) :\n'+t.text},buf,mode:'text'};
}

/* v213 : un PDF envoyé UNE fois chez Google (gardé 48 h, lié à la clé), puis seulement cité dans chaque message.
   Avant : le PDF entier repartait à chaque question (jusqu'à 14 Mo). upload(buf,nom) → {file_data} */
const UPS=new Map();
async function upId(buf){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',buf));const k=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(getKey())));return [...h.slice(0,10),...k.slice(0,4)].map(x=>x.toString(16).padStart(2,'0')).join('');}
const upL=()=>{try{const L=JSON.parse(localStorage.getItem('kp_kai_up')||'[]').filter(x=>x&&x.u&&x.t>Date.now()-46*36e5);return L;}catch(e){return [];}};
const upS=L=>{try{localStorage.setItem('kp_kai_up',JSON.stringify(L.slice(-12)));}catch(e){}};
async function upload(buf,name,mime){   /* v216 : mime = un son (cours enregistré), sinon un PDF */
  mime=mime||'application/pdf';const id=await upId(buf)+(mime==='application/pdf'?'':mime);if(UPS.has(id))return UPS.get(id);const old=upL().find(x=>x.id===id);if(old)return {file_data:{mime_type:mime,file_uri:old.u}};
  const p=(async()=>{
    const B='kine'+Math.random().toString(36).slice(2),b=new Blob([`--${B}\r\nContent-Type: application/json; charset=utf-8\r\n\r\n${JSON.stringify({file:{display_name:'cours'}})}\r\n--${B}\r\nContent-Type: ${mime}\r\n\r\n`,buf,`\r\n--${B}--`]);
    let r;try{r=await fetch(BASE.replace('/v1beta/','/upload/v1beta/')+'files',{method:'POST',headers:{'x-goog-api-key':getKey(),'X-Goog-Upload-Protocol':'multipart','Content-Type':'multipart/related; boundary='+B},body:b});}catch(e){throw Err('Impossible de joindre Google (internet coupé ?)','net');}
    if(!r.ok)throw await readErr(r);let f=(await r.json()).file;
    for(let i=0;f&&f.state==='PROCESSING'&&i<(mime==='application/pdf'?30:200);i++){await sleep(700);f=await (await call(f.name)).json();}
    if(!f||!f.uri||f.state==='FAILED')throw Err('Envoi du cours refusé','other');
    upS(upL().filter(x=>x.id!==id).concat([{id,u:f.uri,t:Date.now()}]));return {file_data:{mime_type:mime,file_uri:f.uri}};})();
  UPS.set(id,p);p.catch(()=>{}).finally(()=>UPS.delete(id));return p;
}
const upForget=part=>{const u=part&&part.file_data&&part.file_data.file_uri;upS(upL().filter(x=>x.u!==u));};

/* Mini Markdown sûr (tout est échappé avant) */
function inline(s){
  return s.replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g,'$1<em>$2</em>')
    .replace(/(^|\W)_([^_\n]+)_(?=\W|$)/g,'$1<em>$2</em>')
    .replace(/==([^=]+)==/g,'<mark>$1</mark>');
}
function md(src){
  const lines=esc(String(src||'').replace(/\r/g,'')).split('\n');let html='',i=0;
  const isTable=l=>/^\s*\|.*\|\s*$/.test(l);
  while(i<lines.length){
    let l=lines[i];
    if(/^```/.test(l)){let code='';i++;while(i<lines.length&&!/^```/.test(lines[i])){code+=lines[i]+'\n';i++;}i++;html+='<pre><code>'+code+'</code></pre>';continue;}
    let m;
    if((m=l.match(/^(#{1,4})\s+(.*)$/))){const n=Math.min(4,m[1].length+1);html+=`<h${n}>${inline(m[2])}</h${n}>`;i++;continue;}
    if(/^\s*(-{3,}|\*{3,})\s*$/.test(l)){html+='<hr>';i++;continue;}
    if(/^&gt;\s?/.test(l)){let q='';while(i<lines.length&&/^&gt;\s?/.test(lines[i])){q+=lines[i].replace(/^&gt;\s?/,'')+' ';i++;}html+='<blockquote>'+inline(q.trim())+'</blockquote>';continue;}
    if(isTable(l)&&i+1<lines.length&&/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1])){
      const row=x=>x.trim().replace(/^\||\|$/g,'').split('|').map(c=>inline(c.trim()));
      const h=row(l);i+=2;let rows='';
      while(i<lines.length&&isTable(lines[i])){rows+='<tr>'+row(lines[i]).map(c=>'<td>'+c+'</td>').join('')+'</tr>';i++;}
      html+='<div class="kai-tbl"><table><thead><tr>'+h.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';continue;
    }
    if(/^\s*([-*•]|\d+[.)])\s+/.test(l)){
      const ord=/^\s*\d+[.)]\s+/.test(l);let items='';
      while(i<lines.length&&/^\s*([-*•]|\d+[.)])\s+/.test(lines[i])){
        const sub=/^\s{2,}/.test(lines[i]);items+=`<li${sub?' class="sub"':''}>`+inline(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/,''))+'</li>';i++;
      }
      html+=ord?'<ol>'+items+'</ol>':'<ul>'+items+'</ul>';continue;
    }
    if(!l.trim()){i++;continue;}
    let p=l;i++;
    while(i<lines.length&&lines[i].trim()&&!/^(#{1,4}\s|```|\s*([-*•]|\d+[.)])\s+|&gt;|\s*\|)/.test(lines[i])){p+='<br>'+lines[i];i++;}
    html+='<p>'+inline(p)+'</p>';
  }
  return html;
}

/* Fenêtre d'activation */
function openKeyDialog(){
  return new Promise(res=>{
    document.querySelectorAll('.kai-dlg-bg').forEach(x=>x.remove());
    const has=!!getKey();
    const bg=document.createElement('div');bg.className='kai-dlg-bg';
    bg.innerHTML=`<div class="kai-dlg" role="dialog" aria-modal="true" aria-label="Activer l'IA gratuite">
      <button class="kai-x" aria-label="Fermer"><span class="ms">close</span></button>
      <div class="kai-dlg-ic"><span class="ms">auto_awesome</span></div>
      <h2>Active l’IA gratuite</h2>
      <p class="kai-lead">City Work utilise <b>Gemini</b>, l’IA de Google : très puissante, elle lit tes PDF (schémas compris) et parle toutes les langues. C’est <b>gratuit</b> avec ton compte Google, il faut juste une « clé » (2 minutes, une seule fois).</p>
      ${has?`<div class="kai-ok"><span class="ms">check_circle</span>L’IA est activée sur cet appareil.</div>`:''}
      <ol class="kai-steps">
        <li><span>1</span><div><b>Ouvre Google AI Studio</b> et connecte-toi avec ton compte Google.<a class="btn btn-g btn-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener"><span class="ms">open_in_new</span>Ouvrir AI Studio</a></div></li>
        <li><span>2</span><div>Clique sur <b>« Create API key »</b> (Créer une clé API), puis <b>copie</b> la clé (elle commence par « AQ. » ou « AIza »).</div></li>
        <li><span>3</span><div><b>Colle-la ici :</b><input class="fi kai-in" type="password" autocomplete="off" spellcheck="false" placeholder="${has?'Nouvelle clé (laisse vide pour garder l’actuelle)':'AIza…'}"></div></li>
      </ol>
      <div class="kai-msg" role="status"></div>
      <div class="kai-row">
        <button class="btn btn-p kai-save"><span class="ms">bolt</span>${has?'Remplacer la clé':'Activer l’IA'}</button>
        ${has?'<button class="btn btn-g kai-del"><span class="ms">key_off</span>Retirer la clé</button>':''}
        <button class="btn btn-g kai-cancel">${has?'Fermer':'Plus tard'}</button>
      </div>
      <p class="kai-note"><span class="ms">lock</span>La clé reste sur ton appareil et n’est envoyée qu’à Google. Limite gratuite : plusieurs centaines de messages par jour.</p>
    </div>`;
    document.body.appendChild(bg);
    const inp=bg.querySelector('.kai-in'),msg=bg.querySelector('.kai-msg'),save=bg.querySelector('.kai-save');
    const close=v=>{bg.remove();res(v);};
    bg.addEventListener('click',e=>{if(e.target===bg)close(!!getKey());});
    bg.querySelector('.kai-x').onclick=()=>close(!!getKey());
    bg.querySelector('.kai-cancel').onclick=()=>close(!!getKey());
    const del=bg.querySelector('.kai-del');if(del)del.onclick=()=>{setKey('');showNotif&&showNotif('Clé retirée','ok');close(false);};
    const go=async()=>{
      const k=inp.value.trim().replace(/\s+/g,'');
      if(!k){if(has)close(true);else{msg.className='kai-msg err';msg.textContent='Colle d’abord ta clé.';inp.focus();}return;}
      if(!/^(AIza[\w-]{20,}|AQ\.[\w.-]{20,})$/.test(k)){msg.className='kai-msg err';msg.textContent='Ça ne ressemble pas à une clé Gemini (elle commence par « AIza » ou « AQ. »).';return;}
      const prev=getKey();setKey(k);save.disabled=true;msg.className='kai-msg';msg.textContent='Vérification auprès de Google…';
      try{await models();msg.className='kai-msg ok';msg.textContent='C’est bon, l’IA est activée !';if(typeof showNotif==='function')showNotif('IA gratuite activée','ok');setTimeout(()=>close(true),600);}
      catch(e){setKey(prev);save.disabled=false;msg.className='kai-msg err';msg.textContent=e.message||'Clé refusée';}
    };
    save.onclick=go;
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')go();if(e.key==='Escape')close(!!getKey());});
    setTimeout(()=>inp.focus(),60);
  });
}
async function ensureKey(){if(getKey())return true;return openKeyDialog();}

/* v132 : « réchauffer » la connexion à Google (DNS + TLS) dès qu'une explication devient possible → la réponse arrive plus vite */
let warmT=0;
function warm(){if(!getKey()||Date.now()-warmT<45000)return;warmT=Date.now();
  try{fetch(BASE+'models?pageSize=1',{headers:{'x-goog-api-key':getKey()},cache:'no-store'}).then(r=>{if(r.ok)return r.json();}).catch(()=>{});}catch(e){}
  try{if(!sessionStorage.getItem('kai_models2'))models().catch(()=>{});}catch(e){}}
window.KAI={hasKey:()=>!!getKey(),getKey,setKey,models,ask,stream,upload,upForget,pdfPart,pdfText,md,esc,ensureKey,openKeyDialog,warm};
})();
