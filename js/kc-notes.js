/* kc-notes.js — v193 (24 déc. 2026) : « Mes notes », le carnet privé du responsable du site (ce qu'il veut changer, avec des photos).
   Chargé à la demande (groupe KLazy « notes »). Ouvert par Paramètres → Mes données → « Mes notes » ou la touche I (kc-shortcuts.js).
   Rien n'est public : base IndexedDB kine-notes sur l'appareil + son propre compte (kc-sync.js, table kp_sync lisible par lui seul).
   Une note = {id,t:texte,p:[{id,b:ArrayBuffer,mt,w,h}],at,up,done:0|date}. Le brouillon reste sur l'appareil (kine-notes-br, pas envoyé). */
(function(){
'use strict';
const D=document,W=window,K=W.kcLegalKit,esc=K.esc,$=id=>D.getElementById(id);
const said=(m,k)=>{if(W.showNotif)W.showNotif(m,k||'ok');};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ── mémoire ── */
const P={};
const db=n=>P[n]||(P[n]=new Promise((res,rej)=>{const r=indexedDB.open(n,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('notes'))r.result.createObjectStore('notes',{keyPath:'id'});};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();delete P[n];};res(r.result);};r.onerror=()=>{delete P[n];rej(r.error);};}));
const run=async(n,m,f)=>{const d=await db(n);return new Promise((res,rej)=>{const t=d.transaction('notes',m),q=f(t.objectStore('notes'));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error||new Error('mémoire'));});};
const BASE='kine-notes',BR='kine-notes-br';
const bad=e=>{console.error('[notes]',e);said('Ta note n’a pas pu être enregistrée : '+((e&&e.message)||e),'err');};
const put=n=>run(n.id==='br'?BR:BASE,'readwrite',s=>s.put(n)).catch(bad);
const WAIT=new Map();                              /* écriture en cours de frappe : enregistrée 0,4 s après */
function later(n){const w=WAIT.get(n.id);if(w)clearTimeout(w.t);WAIT.set(n.id,{n,t:setTimeout(()=>{WAIT.delete(n.id);put(n);},400)});}
function flush(){WAIT.forEach(w=>{clearTimeout(w.t);put(w.n);});WAIT.clear();}
function drop(id){const w=WAIT.get(id);if(w){clearTimeout(w.t);WAIT.delete(id);}}
W.addEventListener('pagehide',flush);D.addEventListener('visibilitychange',()=>{if(D.visibilityState==='hidden')flush();});

/* ── photos : réduites à 2200 px (une capture d'écran reste lisible) ── */
async function shrink(f){
  const bm=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2200/Math.max(bm.width,bm.height));
  if(k===1&&f.size<700000&&/^image\/(png|jpeg|webp|gif)$/.test(f.type))return {id:nid(),b:await f.arrayBuffer(),mt:f.type,w:bm.width,h:bm.height};
  const c=D.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);
  const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return {id:nid(),b:await bl.arrayBuffer(),mt:'image/jpeg',w:c.width,h:c.height};
}
const URLS=new Map();
const src=p=>{if(!URLS.has(p.id))URLS.set(p.id,URL.createObjectURL(new Blob([p.b],{type:p.mt})));return URLS.get(p.id);};

/* ── affichage ── */
const st=D.createElement('style');st.textContent=`
.knt{display:flex;flex-direction:column;gap:12px}
.knt-e{display:flex;flex-direction:column;gap:12px;padding:14px;border:1px solid var(--kc-border);border-radius:14px;background:var(--kc-bg)}.knt-e:focus-within{border-color:var(--kc-primary)}.knt-e.over{border-style:dashed;border-color:var(--kc-primary)}
.knt-e textarea{width:100%;min-height:76px;max-height:44vh;box-sizing:border-box;padding:0;border:0;outline:0!important;box-shadow:none!important;background:none!important;color:var(--kc-ink);font:400 16px/1.5 inherit;font-family:inherit;resize:none;overflow-y:auto}.knt-e textarea::placeholder{color:var(--kc-ink-2)}
.knt-b{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.knt-b .btn:last-child{margin-left:auto}.knt-b .btn:disabled{opacity:.45;cursor:default}
.knt-p{display:flex;flex-wrap:wrap;gap:8px}.knt-ph{position:relative}.knt-ph>button:first-child{display:block;padding:0;border:1px solid var(--kc-border);border-radius:10px;overflow:hidden;background:var(--kc-surface-2);cursor:zoom-in}.knt-ph img{display:block;height:92px;width:auto;max-width:220px;object-fit:cover}
.knt-rm{position:absolute;top:5px;right:5px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:rgba(10,10,14,.78);color:#fff;cursor:pointer}.knt-rm .ms{font-size:17px}
.knt-n{display:flex;gap:10px;padding:12px 0;border-top:1px solid var(--kc-border)}.knt-n:first-child{border-top:0}
.knt-ck{display:grid;place-items:center;width:36px;height:36px;flex:none;margin:-6px 0 0 -6px;padding:0;border:0;border-radius:50%;background:none;color:var(--kc-ink-2);cursor:pointer}.knt-ck:hover{background:var(--kc-surface-2);color:var(--kc-ink)}.knt-ck .ms{font-size:23px}.knt-n.done .knt-ck{color:#2fa36b}
.knt-m{display:flex;flex-direction:column;gap:10px;flex:1;min-width:0}.knt-t{margin:0;font-size:15.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.knt-n.done .knt-t{color:var(--kc-ink-2)}
.knt-f{display:flex;align-items:center;gap:2px;margin:-4px 0 -4px;font-size:13px;color:var(--kc-ink-2)}.knt-f time{margin-right:auto}
.knt-f button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;padding:0 8px;border:0;border-radius:9px;background:none;color:var(--kc-ink-2);font:500 13px inherit;font-family:inherit;cursor:pointer}.knt-f button:hover{background:var(--kc-surface-2);color:var(--kc-ink)}.knt-f .ms{font-size:19px}.knt-f button.sure{background:#d6383d;color:#fff}
.knt-pv{display:flex;align-items:center;gap:7px;margin:0;font-size:13px;color:var(--kc-ink-2)}.knt-pv .ms{font-size:17px}
#knt-v .klg-w{width:auto;max-width:calc(100vw - 40px)}#knt-v .klg-body{padding:0;overflow:auto;background:var(--kc-surface-2)}#knt-v img{display:block;max-width:100%;max-height:calc(100dvh - 110px);margin:auto}
@media(max-width:640px){.knt-f button,.knt-ck{min-width:42px;height:42px}.knt-rm{width:34px;height:34px}#knt-v .klg-w{max-width:none;width:100%}}`;D.head.appendChild(st);

let L=[],DR={id:'br',t:'',p:[]},TAB='0',ED=null;
const byId=id=>id==='br'?DR:L.find(n=>n.id===id);
const phs=(n,ed)=>n.p.length?`<div class="knt-p">${n.p.map(p=>`<span class="knt-ph"><button type="button" data-nv="${p.id}" aria-label="Agrandir la photo"><img src="${src(p)}" alt=""></button>${ed?`<button type="button" class="knt-rm" data-nr="${p.id}" aria-label="Enlever la photo"><span class="ms">close</span></button>`:''}</span>`).join('')}</div>`:'';
const editor=n=>{const br=n.id==='br';return `<div class="knt-e" data-nid="${n.id}"><textarea aria-label="${br?'Nouvelle note':'Modifier la note'}" placeholder="Ce que j’aimerais changer sur le site…" translate="no">${esc(n.t)}</textarea><div data-nph>${phs(n,true)}</div>
  <div class="knt-b"><button type="button" class="btn btn-g btn-sm" data-na="photo"><span class="ms">add_photo_alternate</span>Ajouter des photos</button><button type="button" class="btn btn-p btn-sm" data-na="${br?'add':'ok'}"${br&&!n.t.trim()&&!n.p.length?' disabled':''}>${br?'Ajouter la note':'Terminé'}</button></div></div>`;};
const day=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric'});
const card=n=>ED===n.id?editor(n):`<article class="knt-n${n.done?' done':''}" data-nid="${n.id}"><button type="button" class="knt-ck" data-na="done" title="${n.done?'Remettre à faire':'C’est fait'}" aria-label="${n.done?'Remettre à faire':'C’est fait'}"><span class="ms">${n.done?'check_circle':'radio_button_unchecked'}</span></button>
  <div class="knt-m">${n.t.trim()?`<p class="knt-t" translate="no">${esc(n.t.trim())}</p>`:''}${phs(n)}<div class="knt-f"><time>${n.done?'Fait le '+day(n.done):day(n.at)}</time><button type="button" data-na="edit" title="Modifier" aria-label="Modifier"><span class="ms">edit</span></button>${n.t.trim()?'<button type="button" data-na="copy" title="Copier le texte" aria-label="Copier le texte"><span class="ms">content_copy</span></button>':''}<button type="button" data-na="del" title="Supprimer" aria-label="Supprimer"><span class="ms">delete</span></button></div></div></article>`;
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px';};
function draw(){
  const b=$('knt-w');if(!b)return;const A=L.filter(n=>!n.done).sort((x,y)=>y.at-x.at),F=L.filter(n=>n.done).sort((x,y)=>y.done-x.done),R=TAB==='1'?F:A;
  b.querySelector('.klg-tabs').innerHTML=[['0','À faire',A],['1','Fait',F]].map(([k,n,x])=>`<button type="button" role="tab" data-nt="${k}" class="${k===TAB?'on':''}" aria-selected="${k===TAB}">${n}${x.length?' ('+x.length+')':''}</button>`).join('');
  b.querySelector('.klg-body').innerHTML=`<div class="knt">${TAB==='0'?editor(DR):''}<div>${R.map(card).join('')||(TAB==='1'?'<div class="klg-ok"><span class="ms">check_circle</span><b>Rien de terminé pour l’instant</b></div>':'')}</div><p class="knt-pv"><span class="ms">lock</span>Toi seul peux voir ces notes.</p></div>`;
  b.querySelectorAll('textarea').forEach(grow);
}
/* seulement les photos et le bouton d'un éditeur : le curseur reste dans le texte */
function part(n){const e=D.querySelector(`#knt-w .knt-e[data-nid="${n.id}"]`);if(!e)return;e.querySelector('[data-nph]').innerHTML=phs(n,true);able(n,e);}
function able(n,e){const a=e.querySelector('[data-na="add"]');if(a)a.disabled=!n.t.trim()&&!n.p.length;}
async function addPhotos(n,F){
  let ko=0;for(const f of F){try{n.p.push(await shrink(f));}catch(e){ko++;}}
  if(n.id!=='br')n.up=Date.now();drop(n.id);await put(n);part(n);
  if(ko)said(ko>1?ko+' photos ne peuvent pas être lues par ton navigateur':'Cette photo ne peut pas être lue par ton navigateur (essaie en JPG ou PNG)','err');
}
function pick(n){const i=D.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.style.display='none';D.body.appendChild(i);i.onchange=()=>{addPhotos(n,[...i.files]);i.remove();};i.oncancel=()=>i.remove();i.click();}
const cur=()=>{const e=D.activeElement&&D.activeElement.closest&&D.activeElement.closest('#knt-w .knt-e');return (e&&byId(e.dataset.nid))||(ED&&byId(ED))||(TAB==='0'?DR:null);};
function see(n,id){
  const p=n.p.find(x=>x.id===id);if(!p)return;
  const v=K.box('knt-v','',`<div class="klg-h"><button type="button" class="btn btn-g btn-sm" data-cp><span class="ms">content_copy</span>Copier la photo</button><span style="flex:1"></span>${K.X}</div><div class="klg-body"><img src="${src(p)}" alt=""></div>`);
  v.querySelector('[data-cp]').onclick=async e=>{const b=e.currentTarget;try{
    const png=(async()=>{if(p.mt==='image/png')return new Blob([p.b],{type:p.mt});const bm=await createImageBitmap(new Blob([p.b],{type:p.mt})),c=D.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);return new Promise(r=>c.toBlob(r,'image/png'));})();
    await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);b.lastChild.textContent='Copiée';}catch(x){said('Le navigateur a refusé : fais un clic droit sur la photo, puis « Copier l’image »','err');}};
}
async function act(a,n,btn){
  if(a==='photo'){pick(n);return;}
  if(a==='add'){if(!n.t.trim()&&!n.p.length)return;const now=Date.now(),x={id:nid(),t:n.t.trim(),p:n.p,at:now,up:now,done:0};
    try{await run(BASE,'readwrite',s=>s.put(x));}catch(e){bad(e);return;}      /* le brouillon n'est vidé que si la note est bien rangée */
    L.push(x);DR={id:'br',t:'',p:[]};drop('br');put(DR);draw();focus();return;}
  if(a==='ok'){drop(n.id);n.t=n.t.trim();ED=null;if(!n.t&&!n.p.length)del(n);else{put(n);draw();}return;}
  if(a==='edit'){ED=n.id;draw();const t=D.querySelector(`#knt-w [data-nid="${n.id}"] textarea`);if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}return;}
  if(a==='done'){n.done=n.done?0:Date.now();n.up=Date.now();put(n);draw();return;}
  if(a==='copy'){try{await navigator.clipboard.writeText(n.t.trim());btn.innerHTML='<span class="ms">check</span>Copié';}catch(e){said('Le navigateur a refusé la copie','err');}return;}
  if(a==='del'){if(!btn.classList.contains('sure')){btn.classList.add('sure');btn.textContent='Supprimer ?';setTimeout(()=>{if(btn.isConnected){btn.classList.remove('sure');btn.innerHTML='<span class="ms">delete</span>';}},3500);return;}del(n);}
}
function del(n){L=L.filter(x=>x!==n);drop(n.id);run(BASE,'readwrite',s=>s.delete(n.id)).catch(bad);draw();}
function focus(){const t=D.querySelector('#knt-w [data-nid="br"] textarea');if(t&&matchMedia('(pointer:fine)').matches)t.focus();}

W.kcNotesOpen=async function(){
  if(!W.kcNotesOk||!W.kcNotesOk())return;
  const old=$('knt-w');if(old){K.shut(old);return;}                              /* I une 2e fois = fermer */
  flush();URLS.forEach(u=>URL.revokeObjectURL(u));URLS.clear();TAB='0';ED=null;
  const b=K.box('knt-w','klg-docw',`<div class="klg-h"><div class="klg-tabs" role="tablist"></div>${K.X}</div><div class="klg-body"><div class="lb-loading"><div class="house-spinner"></div></div></div>`);
  b.firstElementChild.setAttribute('aria-label','Mes notes');
  b.addEventListener('click',e=>{
    const t=e.target.closest('[data-nt]');if(t){TAB=t.dataset.nt;ED=null;draw();return;}
    const h=e.target.closest('[data-nid]'),n=h&&byId(h.dataset.nid);if(!n)return;
    const v=e.target.closest('[data-nv]');if(v){see(n,v.dataset.nv);return;}
    const r=e.target.closest('[data-nr]');if(r){n.p=n.p.filter(p=>p.id!==r.dataset.nr);if(n.id!=='br')n.up=Date.now();later(n);part(n);return;}
    const a=e.target.closest('[data-na]');if(a)act(a.dataset.na,n,a);});
  b.addEventListener('input',e=>{const h=e.target.closest('.knt-e');if(!h)return;const n=byId(h.dataset.nid);n.t=e.target.value;if(n.id!=='br')n.up=Date.now();grow(e.target);able(n,h);later(n);});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){const h=e.target.closest('.knt-e');if(h){e.preventDefault();e.stopPropagation();act(h.dataset.nid==='br'?'add':'ok',byId(h.dataset.nid));}}});
  const over=e=>{const h=e.target.closest&&e.target.closest('.knt-e');b.querySelectorAll('.knt-e.over').forEach(x=>{if(x!==h)x.classList.remove('over');});return h;};
  b.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();const h=over(e);if(h)h.classList.add('over');});
  b.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();const h=over(e);if(h)h.classList.remove('over');const F=[...(e.dataTransfer.files||[])].filter(f=>/^image\//.test(f.type)),n=h?byId(h.dataset.nid):cur();if(F.length&&n)addPhotos(n,F);});
  try{const [a,d]=await Promise.all([run(BASE,'readonly',s=>s.getAll()),run(BR,'readonly',s=>s.get('br'))]);L=(a||[]).filter(n=>n&&n.id);if(d)DR=d;draw();focus();}
  catch(e){b.querySelector('.klg-body').innerHTML=`<p class="klg-err">Impossible de lire tes notes : ${esc((e&&e.message)||e)}</p>`;}
};
/* Cmd / Ctrl + V : une capture d'écran copiée va dans la note en cours */
W.addEventListener('paste',e=>{if(!$('knt-w'))return;const F=[...((e.clipboardData||{}).items||[])].filter(x=>/^image\//.test(x.type)).map(x=>x.getAsFile()).filter(Boolean);
  if(!F.length||(e.clipboardData.getData('text/plain')||'').trim())return;const n=cur();e.preventDefault();e.stopImmediatePropagation();if(n)addPhotos(n,F);},true);
})();
