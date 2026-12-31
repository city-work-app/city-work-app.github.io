/* ═══════════════════════════════════════════════════════════════════════════
   kc-explication.js — v232 (31 déc. 2026) : l'explication d'une question
   1. « Expliquer » (IA) sur chaque question du QCM : liste, feuille d'examen (bouton data-xq dans kc-affichage-qcm.js) et une par une (#k232-ex).
      Pas encore corrigée → l'IA aide sans donner la réponse (o.hint, kc-explain.js).
   2. « Coller une explication » : un texte ou une image copiés d'une autre IA (ChatGPT, Claude, une capture…), gardés avec la question.
      Même bouton dans Cours ↔ Annales (kc-annq.js, data-aq="xp") et dans le QCM : c'est la même explication des deux côtés.
   Données : une clé par question, « kp_xp_<empreinte> » = {t:texte, img:[image JPEG/PNG en dataURL], q:début de la question, at}.
      empreinte = texte de la question + ses réponses ; q.xp la garde si la question est modifiée ensuite (keep()). Suit le compte comme le reste (kc-sync.js).
   window.kcMyExpl = {id, get, has, open(q), html(q), keep(q, autres), ask(q, el)}
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id),PRE='kp_xp_',MAX=6;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const plain=s=>String(s==null?'':s).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const qText=q=>plain(q.question||q.text),aText=a=>plain(a&&typeof a==='object'?a.text:a);
const L='ABCDEFGH';

/* ── données ── */
const IDS=new WeakMap();
function hash(s){let a=0x811c9dc5,b=0x1000193;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b+c,2654435761)^(b>>>13);}return (a>>>0).toString(36)+(b>>>0).toString(36);}
function id(q){
  if(q.xp)return q.xp;const s=(qText(q)+'|'+(q.answers||[]).map(aText).sort().join('|')).toLowerCase().normalize('NFD').replace(/[^a-z0-9|]+/g,''),m=IDS.get(q);
  if(m&&m.s===s)return m.k;const k=hash(s);IDS.set(q,{s,k});return k;
}
function get(q){if(!q)return null;try{const v=JSON.parse(localStorage.getItem(PRE+id(q))||'null');return v&&(v.t||(v.img||[]).length)?v:null;}catch(e){return null;}}
const has=q=>{try{return !!q&&!!localStorage.getItem(PRE+id(q));}catch(e){return false;}};
function put(q,v){
  const k=PRE+id(q);
  try{if(!v||!v.t&&!(v.img||[]).length)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify({t:v.t||'',img:v.img||[],q:qText(q).slice(0,80),at:Date.now()}));return true;}
  catch(e){notify('Mémoire pleine : l’explication n’a pas été gardée','err');return false;}
}
/* la question va être modifiée : elle garde son explication */
function keep(q,others){if(!has(q))return;const k=id(q);[q].concat(others||[]).forEach(x=>{x.xp=k;});}

/* ── affichage ── */
const md=t=>W.KAI&&W.KAI.md?W.KAI.md(t):esc(t).replace(/\n/g,'<br>');
const imgs=v=>(v.img||[]).map((s,i)=>`<img src="${esc(s)}" data-xi="${i}" alt="Image de mon explication" title="Voir en grand">`).join('');
function html(q){
  const v=get(q);if(!v)return '';
  return `<div class="k232-xp"><div class="k232-xh"><span class="ms">sticky_note_2</span><b>Mon explication</b><button type="button" data-xe title="Modifier mon explication" aria-label="Modifier mon explication"><span class="ms">edit</span></button></div>${v.t?`<div class="k232-xt" translate="no">${md(v.t)}</div>`:''}${v.img&&v.img.length?`<div class="k232-xi">${imgs(v)}</div>`:''}</div>`;
}
function zoom(src){const b=D.createElement('div');b.className='k232-zoom';b.innerHTML=`<img src="${esc(src)}" alt="Image de mon explication">`;const off=e=>{if(e.type==='keydown'){if(e.key!=='Escape')return;e.stopPropagation();e.preventDefault();}b.remove();D.removeEventListener('keydown',off,true);};b.addEventListener('click',off);D.addEventListener('keydown',off,true);D.body.appendChild(b);}
/* image réduite : 1 500 px au plus, le format le plus léger */
async function shrink(f){
  const u=URL.createObjectURL(f);
  try{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u;});const k=Math.min(1,1500/Math.max(im.naturalWidth,im.naturalHeight)),c=D.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const a=c.toDataURL('image/jpeg',.86),b=c.toDataURL('image/png');return b.length<a.length?b:a;}
  finally{URL.revokeObjectURL(u);}
}

/* ── la fenêtre ── */
function refresh(q){
  if(W.kcQView&&W.kcQView.card)W.kcQView.card(q);one();
  const A=W._caApi;if(A&&A.V&&A.renderAll)A.renderAll();
}
function open(q,o){
  if(!q||!W.kcDlg)return;const v=get(q),S={t:v?v.t:'',img:v?(v.img||[]).slice():[],read:!!v&&!(o&&o.edit)};let pst=null;
  const lab=q.label||(q.num?'Q'+q.num:'');
  const X=W.kcDlg({icon:'sticky_note_2',title:'Mon explication'+(lab?' · '+lab:''),sub:qText(q).slice(0,150),body:'<div id="k232-b"></div>',foot:'<span id="k232-f" style="display:contents"></span>',onClose(){D.removeEventListener('paste',pst,true);}});
  X.el.classList.add('k232-d');const B=X.el.querySelector('#k232-b'),F=X.el.querySelector('#k232-f'),ta=()=>B.querySelector('textarea');
  const sync=()=>{const t=ta();if(t)S.t=t.value;};
  const draw=()=>{
    if(S.read){const z=get(q);B.innerHTML=z?`${z.t?`<div class="k232-xt" translate="no">${md(z.t)}</div>`:''}${(z.img||[]).length?`<div class="k232-xi">${imgs(z)}</div>`:''}`:'';F.innerHTML='<button class="btn btn-g" data-z="del"><span class="ms">delete</span>Supprimer</button><button class="btn btn-g" data-z="edit"><span class="ms">edit</span>Modifier</button><button class="btn btn-p" data-x>Fermer</button>';return;}
    B.innerHTML=`<textarea rows="7" class="k232-ta" translate="no" placeholder="Colle ici l’explication de ton IA : un texte ou une image (⌘ V ou Ctrl V)" aria-label="Mon explication">${esc(S.t)}</textarea>
      ${S.img.length?`<div class="k232-xi">${S.img.map((s,i)=>`<span><img src="${esc(s)}" data-xi="${i}" alt="Image ${i+1}"><button type="button" data-rm="${i}" title="Enlever cette image" aria-label="Enlever cette image"><span class="ms">close</span></button></span>`).join('')}</div>`:''}
      <div class="k232-tl"><button type="button" data-z="paste"><span class="ms">content_paste</span>Coller</button><button type="button" data-z="img"><span class="ms">add_photo_alternate</span>Choisir une image</button><input type="file" accept="image/*" multiple hidden></div>`;
    F.innerHTML='<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-z="ok"><span class="ms">check</span>Enregistrer</button>';
  };
  const add=async fs=>{sync();for(const f of fs){if(S.img.length>=MAX){notify(`${MAX} images au maximum`,'warn');break;}try{S.img.push(await shrink(f));}catch(e){notify('Cette image ne s’ouvre pas','err');}}if(X.el.isConnected)draw();};
  const text=t=>{const a=ta();if(!a||!t)return;const s=a.selectionStart,e=a.selectionEnd;a.value=a.value.slice(0,s)+t+a.value.slice(e);a.selectionStart=a.selectionEnd=s+t.length;S.t=a.value;a.focus();};
  /* collé n'importe où dans la fenêtre : image d'abord ; texte dans la case */
  pst=e=>{if(!X.el.isConnected||S.read)return;const C=e.clipboardData;if(!C)return;const f=[...(C.items||[])].filter(i=>/^image\//.test(i.type)).map(i=>i.getAsFile()).filter(Boolean),t=C.getData('text/plain');e.stopImmediatePropagation();
    if(f.length&&!t.trim()){e.preventDefault();add(f);}else if(t&&e.target!==ta()){e.preventDefault();text(t);}};
  D.addEventListener('paste',pst,true);
  const clip=async()=>{   /* bouton « Coller » : texte ou image du presse-papiers */
    try{
      if(navigator.clipboard.read){let n=0;for(const it of await navigator.clipboard.read()){const ty=it.types.find(t=>/^image\//.test(t));if(it.types.includes('text/plain')){const t=await (await it.getType('text/plain')).text();if(t.trim()){text(t);n++;continue;}}if(ty){await add([await it.getType(ty)]);n++;}}if(!n)notify('Rien à coller : copie d’abord un texte ou une image','warn');return;}
      const t=await navigator.clipboard.readText();if(t.trim())text(t);else notify('Rien à coller : copie d’abord un texte ou une image','warn');
    }catch(e){const a=ta();if(a)a.focus();notify('Ton navigateur bloque ce bouton : fais ⌘ V (ou Ctrl V) dans la case','warn');}};
  X.el.addEventListener('change',e=>{if(e.target.type==='file'){add([...e.target.files]);}});
  X.el.addEventListener('dragover',e=>{if(!S.read)e.preventDefault();});
  X.el.addEventListener('drop',e=>{const f=[...((e.dataTransfer||{}).files||[])].filter(f=>/^image\//.test(f.type));if(f.length&&!S.read){e.preventDefault();e.stopPropagation();add(f);}});
  X.el.addEventListener('click',async e=>{
    const rm=e.target.closest('[data-rm]');if(rm){sync();S.img.splice(+rm.dataset.rm,1);draw();return;}
    const im=e.target.closest('img[data-xi]');if(im){zoom(im.src);return;}
    const b=e.target.closest('[data-z]');if(!b)return;const z=b.dataset.z;
    if(z==='paste')clip();else if(z==='img')B.querySelector('input[type=file]').click();
    else if(z==='edit'){S.read=false;draw();ta().focus();}
    else if(z==='del'){X.close();if(W.kcConfirm&&!(await W.kcConfirm('Supprimer cette explication ?',{ok:'Supprimer',danger:true,icon:'delete'})))return;put(q,null);refresh(q);notify('Explication supprimée');}
    else if(z==='ok'){sync();const t=S.t.trim();if(!t&&!S.img.length){notify('Colle d’abord un texte ou une image','warn');return;}if(put(q,{t,img:S.img})){X.close();refresh(q);notify('Explication gardée avec la question');}}
  });
  draw();if(!S.read)setTimeout(()=>{const t=ta();if(t)t.focus();},80);
}

/* ── « Expliquer » dans le QCM ── */
function ask(q,el){
  if(!q||typeof W.kcExplain!=='function'||!el)return;
  const s=G('session',null),a=s&&s.answers&&s.answers.find(x=>x&&x.q===q),V=W.kcQView,ok=!!a&&!(W.kcHold&&W.kcHold(s)&&!a._shown),ord=W.kcAnsOrder?W.kcAnsOrder(q,0,a?a.chosenIdx:null):(q.answers||[]).map((x,i)=>i),c=(G('courses',[])||[]).find(c=>c.id===q.courseId),b=el.getBoundingClientRect();
  const term=qText(q)+'\n'+ord.map((k,j)=>`${L[j]||j+1}. ${aText(q.answers[k])}${ok&&k===q.correct?'  ✓':''}`).join('\n');
  const n=V&&V.S&&V.S.on&&V.S.order?V.S.order.indexOf(q):s&&s.qs?s.qs.indexOf(q):-1;
  W.kcExplain({mode:'q',hint:!ok,term,show:qText(q),label:n>=0?'la question '+(n+1):'',ctx:W.kcStudyCtx?W.kcStudyCtx(q):'',course:c?plain(c.name):'',near:1,rect:{left:b.left,right:b.right,top:b.top,bottom:b.bottom}});
}

/* ── QCM « une par une » : les deux boutons, et l'explication sous la correction ── */
const cur=()=>{const s=G('session',null);return s&&s.qs&&s.qs[s.cur]||null;};
function one(){
  const m=D.querySelector('#screen-quiz .kq-mini');if(!m)return;
  if(!$('k232-ex')){const mk=(id,ic,t,f)=>{const b=D.createElement('button');b.id=id;b.type='button';b.className='kq-ib';b.title=t;b.setAttribute('aria-label',t);b.innerHTML=`<span class="ms">${ic}</span>`;b.addEventListener('click',e=>{e.stopPropagation();f(b);});return b;};
    const ex=mk('k232-ex','psychology_alt','Expliquer la question avec l’IA',()=>ask(cur(),$('qq'))),no=mk('k232-no','note_add','Coller une explication',()=>open(cur())),at=$('kq-crs-btn')||m.querySelector('.k138-trw');if(at&&at.parentNode===m)at.after(ex,no);else m.prepend(ex,no);}
  const q=cur(),h=q&&has(q),b=$('k232-no'),t=h?'Voir mon explication':'Coller une explication';b.classList.toggle('on',!!h);b.title=t;b.setAttribute('aria-label',t);b.firstChild.textContent=h?'sticky_note_2':'note_add';
  const e=$('qexpl');if(!e)return;let x=$('k232-one');const show=h&&!!D.querySelector('#qopts .ob:is(.correct,.reveal)');
  if(!show){if(x)x.remove();return;}if(!x){x=D.createElement('div');x.id='k232-one';}const z=html(q);if(x._h!==z){x._h=z;x.innerHTML=z;}if(x.previousElementSibling!==e)e.after(x);
}
D.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  const im=t.closest('.k232-xp img[data-xi]');if(im){e.preventDefault();e.stopPropagation();zoom(im.src);return;}
  const b=t.closest('.k232-xp [data-xe]');if(b){e.preventDefault();e.stopPropagation();const c=b.closest('.k137-q'),V=W.kcQView;open(c&&V&&V.S?V.S.order[+c.dataset.i]:cur(),{edit:1});}},true);
const wrap=n=>{const f=W[n];if(typeof f!=='function'||f._k232)return;const g=function(){const r=f.apply(this,arguments);try{one();}catch(e){console.warn('[explication]',e);}return r;};g._k232=1;Object.assign(g,f);g._k232=1;W[n]=g;};
const boot=()=>{['renderQ','selAns'].forEach(wrap);};
if(D.readyState==='complete')boot();else W.addEventListener('load',boot);
W.kcMyExpl={id,get,has,open,html,keep,ask,paint:one};
})();
