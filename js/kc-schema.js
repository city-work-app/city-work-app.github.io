/* kc-schema.js — v192 (24 déc. 2026) : SCHÉMAS À COMPLÉTER (groupe KLazy « schema », mémoire dans kc-schema-db.js)
   kcSchemas({course})            « Mes schémas »
   kcSchemaNew({course,canvas,words,name})  image (page du cours, photo, fichier, collée) → cadrage → « L'IA » ou « Moi » → éditeur
   kcSchemaEdit(id) / kcSchemaPlay(id,{mode,only})
   Placement automatique (auto) : 1. mots du PDF (positions exactes)  2. Gemini s'il y a une clé (choisit les vraies légendes, propose des points
   quand rien n'est écrit)  3. sinon Tesseract dans le navigateur + tri simple.   Bancs : W._kcSc.   Voir docs/schemas.md. */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id),DBX=W.kcSchema;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`,say=(m,t)=>W.showNotif&&W.showNotif(m,t||'ok');
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s),nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),cName=id=>{const c=courses.find(x=>x.id===id);return c?c.name:'';};
const URLS=new Map(),urlOf=s=>{if(!URLS.has(s.id))URLS.set(s.id,URL.createObjectURL(new Blob([s.img],{type:s.mt||'image/jpeg'})));return URLS.get(s.id);};
const gKey=()=>!!(W.KAI&&W.KAI.hasKey());
let FROM=null,IDS=null,OFF=null;   /* IDS : liste montrée depuis une annale ou un PDF */

/* ───────── cadre commun ───────── */
function box(cls){let o=$('kzs');if(!o){o=D.createElement('div');o.id='kzs';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');D.body.appendChild(o);D.documentElement.classList.add('kzs-on');D.addEventListener('keydown',key,true);}
  if(OFF){const f=OFF;OFF=null;f();}o.className='kzs '+cls;o.onclick=null;o.onpaste=o.ondrop=o.ondragover=null;o._key=null;o._back=null;return o;}
function shut(){if(OFF){const f=OFF;OFF=null;f();}const o=$('kzs');if(o)o.remove();D.documentElement.classList.remove('kzs-on');D.removeEventListener('keydown',key,true);URLS.forEach(u=>URL.revokeObjectURL(u));URLS.clear();}
function key(e){const o=$('kzs');if(!o||D.querySelector('#kc-dlg,.kai-dlg-bg,#kor,#kln'))return;if(o._key&&o._key(e)){e.preventDefault();e.stopPropagation();return;}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();(o._back||shut)();}else if(!(e.target.matches&&e.target.matches('input,textarea,select'))&&!e.metaKey&&!e.ctrlKey)e.stopPropagation();}
const head=(t,x,sub)=>`<header class="kzs-h"><button type="button" class="kzs-ib" data-k="back" aria-label="Retour">${ic('arrow_back')}</button><div class="kzs-t"><h1 translate="no">${esc(t)}</h1>${sub?`<small translate="no">${esc(sub)}</small>`:''}</div>${x||''}</header>`;

/* ───────── mes schémas ───────── */
W.kcSchemas=async function(o){
  o=o||{};FROM=o.course||null;IDS=o.ids?new Set(o.ids):null;let A=[];try{A=await DBX.all();}catch(e){say('Impossible d’ouvrir tes schémas','err');return;}
  if(IDS)A=A.filter(s=>IDS.has(s.id));if(FROM)A=A.filter(s=>s.courseId===FROM);if(!A.length)return W.kcSchemaNew({course:FROM});
  const el=box('kzs-list');el._back=shut;
  el.innerHTML=head('Schémas à compléter',`<button type="button" class="kzs-b" data-k="new">${ic('add')}Nouveau</button>`,FROM?cName(FROM):'')+
    `<div class="kzs-g">${A.map(s=>{const n=DBX.asks(s).length,b=s.stat&&s.stat.best;return `<article><button type="button" class="kzs-im" data-p="${s.id}" aria-label="Réviser ${esc(s.name)}"><img src="${urlOf(s)}" alt="" loading="lazy"></button><div><b translate="no">${esc(s.name)}</b><small>${n?pl(n,'légende'):'À terminer'}${b!=null?` · record ${String(b).replace('.',',')}/10`:''}${!FROM&&s.courseId?` · <span translate="no">${esc(cName(s.courseId))}</span>`:''}</small></div><button type="button" class="kzs-ib" data-m="${s.id}" aria-label="Plus d’actions">${ic('more_horiz')}</button></article>`;}).join('')}</div>`;
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p)W.kcSchemaPlay(b.dataset.p);else if(b.dataset.m)menu(b,A.find(s=>s.id===b.dataset.m));else if(b.dataset.k==='new')W.kcSchemaNew({course:FROM});else if(b.dataset.k==='back')shut();};
};
const relist=()=>W.kcSchemas(IDS?{ids:[...IDS]}:{course:FROM});
function menu(b,s){
  const L=[['play_arrow','Réviser',()=>W.kcSchemaPlay(s.id)],['edit','Modifier les légendes',()=>W.kcSchemaEdit(s.id)],['drive_file_rename_outline','Renommer',async()=>{const n=await kcPrompt('Nom du schéma',s.name);if(n&&n.trim()){s.name=n.trim().slice(0,120);s.up=Date.now();await DBX.put(s);relist();}}],['menu_book',s.courseId?'Changer de cours…':'Relier à un cours…',()=>W.kcSchema.toCourse(s,relist)],['link','Partager par lien',()=>W.kcLienShare({kind:'schema',id:s.id})],['delete','Supprimer',async()=>{if(await kcConfirm(`Supprimer « ${s.name} » ?`)){await DBX.del(s.id);say('Schéma supprimé');relist();}}]];
  const m=D.createElement('div');m.className='kzs-mn';m.setAttribute('role','menu');m.innerHTML=L.map((x,i)=>`<button type="button" role="menuitem" data-i="${i}">${ic(x[0])}${x[1]}</button>`).join('');$('kzs').appendChild(m);
  const r=b.getBoundingClientRect();m.style.left=cl(r.right-m.offsetWidth,8,innerWidth-m.offsetWidth-8)+'px';m.style.top=(r.bottom+m.offsetHeight+8>innerHeight?r.top-m.offsetHeight-6:r.bottom+6)+'px';
  const off=e=>{if(m.contains(e.target))return;m.remove();D.removeEventListener('pointerdown',off,true);};D.addEventListener('pointerdown',off,true);
  m.onclick=e=>{const x=e.target.closest('[data-i]');if(x){e.stopPropagation();m.remove();D.removeEventListener('pointerdown',off,true);L[+x.dataset.i][2]();}};
}

/* ───────── nouveau : d'où vient l'image ? ───────── */
W.kcSchemaNew=async function(o){
  o=o||{};const N={course:o.course||null,name:o.name||'',words:o.words||null,src:o.src||null};if(o.canvas){N.cv=o.canvas;return who(N);}
  const pdfs=o.course?(await W.kcStudyHas(o.course).catch(()=>false)?[o.course]:[]):[];
  const el=box('kzs-new');el._back=()=>{FROM=N.course;DBX.all().then(A=>A.some(s=>!FROM||s.courseId===FROM)?relist():shut());};
  el.innerHTML=head('Nouveau schéma','',N.course?cName(N.course):'')+`<div class="kzs-w"><p class="kzs-p">Prends une image avec des légendes : le site les cache, et tu les retrouves de mémoire.</p>
    <div class="kzs-src">${pdfs.length?`<button type="button" data-k="pdf" class="big">${ic('picture_as_pdf')}<span><b>Une page de mon cours</b><small>Choisis la page, le reste est automatique</small></span></button>`:''}
    <button type="button" data-k="file">${ic('add_photo_alternate')}<span><b>Une image ou une photo</b><small>Tu peux aussi la glisser ou la coller ici</small></span></button>
    ${pdfs.length?'':`<button type="button" data-k="pdff">${ic('picture_as_pdf')}<span><b>Un document</b><small>PDF, Word ou PowerPoint : tu choisiras la page</small></span></button>`}</div><input type="file" hidden accept="image/*,${W.kcDoc?kcDoc.accept:'application/pdf'}"><div class="kzs-pg" hidden></div></div>`;
  const f=el.querySelector('input[type=file]'),take=async x=>{if(x&&W.kcDoc&&kcDoc.is(x))x=(await kcDoc.pdf([x]))[0];if(!x)return;if(/pdf/i.test(x.type)||/\.pdf$/i.test(x.name||''))return pages(N,await x.arrayBuffer(),(x.name||'').replace(/\.pdf$/i,''),el);
    try{const bm=await createImageBitmap(x),k=Math.min(1,2000/Math.max(bm.width,bm.height)),c=D.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bm,0,0,c.width,c.height);N.cv=c;N.name=N.name||(/^(image|img|photo|capture|screenshot)?[\W_\d]*\./i.test(x.name||'.')?'':(x.name||'').replace(/\.\w+$/,''));crop(N,null);}catch(e){say('Cette image ne s’ouvre pas. Essaie en JPG ou PNG.','err');}};
  f.onchange=()=>take(f.files[0]);el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();take(e.dataTransfer.files[0]);};
  const pst=e=>{const i=[...(e.clipboardData||{}).items||[]].find(x=>/^image\//.test(x.type));if(i){e.preventDefault();e.stopPropagation();take(i.getAsFile());}};D.addEventListener('paste',pst,true);OFF=()=>D.removeEventListener('paste',pst,true);
  el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(k==='back')el._back();else if(k==='file'){f.accept='image/*';f.click();}else if(k==='pdff'){f.accept=W.kcDoc?kcDoc.accept:'application/pdf';f.click();}else if(k==='pdf'){const r=await W.kcStudyRec(N.course);pages(N,r.buf,'',el);}};
};
/* choisir la page */
async function pages(N,buf,name,el){
  await W.KNeed('pdf');let pdf;try{pdf=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;}catch(e){say('Ce PDF ne s’ouvre pas','err');return;}
  if(!$('kzs'))return;const g=el.querySelector('.kzs-pg');el.querySelector('.kzs-src').hidden=true;el.querySelector('.kzs-p').innerHTML=`Clique sur la page du schéma. <label class="kzs-go">Aller à la page <input class="fi" type="text" maxlength="4" inputmode="numeric" placeholder="${pdf.numPages}"></label>`;g.hidden=false;
  const p1=(await pdf.getPage(1)).getViewport({scale:1}),ar=p1.width/p1.height;g.innerHTML=Array.from({length:pdf.numPages},(_,i)=>`<button type="button" data-p="${i+1}" style="aspect-ratio:${ar}"><small>${i+1}</small></button>`).join('');
  const Q=[];let on=0;const pump=async()=>{if(on>1||!Q.length)return;on++;const vi=Q.findIndex(b=>{const r=b.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}),b=Q.splice(Math.max(0,vi),1)[0];try{if(b.isConnected&&!b.dataset.d){b.dataset.d=1;const p=await pdf.getPage(+b.dataset.p),v=p.getViewport({scale:1}),c=D.createElement('canvas'),k=330/v.width;c.width=330;c.height=Math.round(v.height*k);await p.render({canvasContext:c.getContext('2d'),viewport:p.getViewport({scale:k})}).promise;b.prepend(c);p.cleanup();}}catch(e){}on--;pump();};
  const io=new IntersectionObserver(L=>L.forEach(x=>{if(x.isIntersecting){Q.push(x.target);pump();pump();}}),{root:el,rootMargin:'300px'});[...g.children].forEach(b=>io.observe(b));const of0=OFF;OFF=()=>{of0&&of0();io.disconnect();};
  el.querySelector('.kzs-go input').oninput=e=>{const b=g.children[+e.target.value-1];if(b){b.scrollIntoView({block:'center'});g.querySelectorAll('.hit').forEach(x=>x.classList.remove('hit'));b.classList.add('hit');}};
  el.querySelector('.kzs-go input').onkeydown=e=>{if(e.key==='Enter'){const b=g.querySelector('.hit');if(b)b.click();}};
  let busy=0;g.onclick=async e=>{const b=e.target.closest('[data-p]');if(!b||busy)return;e.stopPropagation();busy=1;b.classList.add('wait');
    const p=await pdf.getPage(+b.dataset.p),v0=p.getViewport({scale:1}),k=Math.min(3,1900/Math.max(v0.width,v0.height)),v=p.getViewport({scale:k}),c=D.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
    await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;N.cv=c;N.words=await pdfWords(p,v);N.name=N.name||name;crop(N,await figure(p,v));pdf.destroy();};
}
async function pdfWords(p,v){const T=await p.getTextContent(),o=[];T.items.forEach(i=>{const s=i.str;if(!s||!s.trim())return;const m=pdfjsLib.Util.transform(v.transform,i.transform),h=Math.hypot(m[2],m[3])||8,w=i.width*v.scale;if(Math.abs(m[1])>Math.abs(m[0])*.3)return;
    /* un morceau peut contenir plusieurs mots très espacés : on coupe aux grands blancs */
    const cw=w/s.length;let q=0;s.split(/(\s{3,})/).forEach(t=>{if(t.trim()){const a=t.length-t.trimStart().length;o.push({t:t.trim(),x:(m[4]+(q+a)*cw)/v.width,y:(m[5]-h*.86)/v.height,w:t.trim().length*cw/v.width,h:h*1.1/v.height});}q+=t.length;});});return o;}
/* la figure de la page : la plus grande image dessinée */
async function figure(p,v){try{const ol=await p.getOperatorList(),O=pdfjsLib.OPS,U=pdfjsLib.Util;let m=v.transform.slice(),st=[],best=null,A=0;ol.fnArray.forEach((f,i)=>{const a=ol.argsArray[i];if(f===O.save)st.push(m.slice());else if(f===O.restore)m=st.pop()||m;else if(f===O.transform)m=U.transform(m,a);else if(f===O.paintFormXObjectBegin){st.push(m.slice());if(a&&a[0])m=U.transform(m,a[0]);}else if(f===O.paintFormXObjectEnd)m=st.pop()||m;
    else if(f===O.paintImageXObject||f===O.paintJpegXObject||f===O.paintInlineImageXObject){const c=[[0,0],[1,0],[0,1],[1,1]].map(q=>U.applyTransform(q,m)),X=c.map(q=>q[0]),Y=c.map(q=>q[1]),r=[Math.max(0,Math.min(...X)/v.width),Math.max(0,Math.min(...Y)/v.height),Math.min(1,Math.max(...X)/v.width),Math.min(1,Math.max(...Y)/v.height)],s=(r[2]-r[0])*(r[3]-r[1]);if(s>A){A=s;best=r;}}});
    if(!best||A<.06||A>.85)return null;return [cl(best[0]-.015,0,1),cl(best[1]-.012,0,1),cl(best[2]+.015,0,1),cl(best[3]+.012,0,1)];}catch(e){return null;}}

/* ───────── cadrer ───────── */
function crop(N,r0){
  let r=r0||[0,0,1,1];const el=box('kzs-crop');el._back=()=>W.kcSchemaNew({course:N.course});
  el.innerHTML=head('Garde seulement le schéma',`<button type="button" class="kzs-b" data-k="ok">Continuer</button>`)+`<div class="kzs-st"><div class="kzs-cv"><div class="kzs-cr">${['nw','ne','sw','se','n','s','w','e'].map(h=>`<i data-h="${h}"></i>`).join('')}</div></div></div>`;
  const st=el.querySelector('.kzs-st'),bx=el.querySelector('.kzs-cv'),cr=el.querySelector('.kzs-cr');bx.prepend(N.cv);
  const fit=()=>{const a=N.cv.width/N.cv.height,w=Math.min(st.clientWidth-40,(st.clientHeight-36)*a);bx.style.width=w+'px';bx.style.height=w/a+'px';},draw=()=>{cr.style.cssText=`left:${r[0]*100}%;top:${r[1]*100}%;width:${(r[2]-r[0])*100}%;height:${(r[3]-r[1])*100}%`;};fit();draw();const ro=new ResizeObserver(fit);ro.observe(st);OFF=()=>ro.disconnect();
  bx.onpointerdown=e=>{e.preventDefault();const b=bx.getBoundingClientRect(),P=q=>[cl((q.clientX-b.left)/b.width,0,1),cl((q.clientY-b.top)/b.height,0,1)],s=P(e),q=r.slice(),h=e.target.dataset.h,mv=!h&&e.target===cr&&(q[2]-q[0]<.98||q[3]-q[1]<.98);bx.setPointerCapture(e.pointerId);
    bx.onpointermove=v=>{const p=P(v),dx=p[0]-s[0],dy=p[1]-s[1];if(h){r=q.slice();if(/w/.test(h))r[0]=Math.min(q[2]-.04,p[0]);if(/e/.test(h))r[2]=Math.max(q[0]+.04,p[0]);if(/n/.test(h))r[1]=Math.min(q[3]-.04,p[1]);if(/s/.test(h))r[3]=Math.max(q[1]+.04,p[1]);}else if(mv){const x=cl(dx,-q[0],1-q[2]),y=cl(dy,-q[1],1-q[3]);r=[q[0]+x,q[1]+y,q[2]+x,q[3]+y];}else if(Math.hypot(dx,dy)>.02)r=[Math.min(s[0],p[0]),Math.min(s[1],p[1]),Math.max(s[0],p[0])+.001,Math.max(s[1],p[1])+.001];draw();};
    bx.onpointerup=bx.onpointercancel=()=>{bx.onpointermove=null;if(r[2]-r[0]<.04||r[3]-r[1]<.04){r=q;draw();}};};
  const ok=()=>{const c=N.cv,x=Math.round(r[0]*c.width),y=Math.round(r[1]*c.height),w=Math.round((r[2]-r[0])*c.width),h=Math.round((r[3]-r[1])*c.height),o=D.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(c,x,y,w,h,0,0,w,h);
    if(N.words)N.words=N.words.map(q=>({t:q.t,x:(q.x-r[0])/(r[2]-r[0]),y:(q.y-r[1])/(r[3]-r[1]),w:q.w/(r[2]-r[0]),h:q.h/(r[3]-r[1])})).filter(q=>q.x>-.01&&q.y>-.01&&q.x+q.w<1.02&&q.y+q.h<1.02);N.cv=o;who(N);};
  el._key=e=>e.key==='Enter'&&(ok(),true);el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k==='back')el._back();else ok();};
}

/* ───────── « L'IA » ou « Moi » ───────── */
function who(N){
  const el=box('kzs-who');el._back=()=>W.kcSchemaNew({course:N.course});
  el.innerHTML=head('Qui place les légendes ?')+`<div class="kzs-w"><div class="kzs-pv"></div><div class="kzs-2 k233-3"><button type="button" data-k="tout">${ic('select_all')}<b>Tous les mots</b><small>Chaque mot du schéma, ou chaque case du tableau, est caché. Sans IA.</small></button><button type="button" data-k="ia">${ic('auto_awesome')}<b>L’IA</b><small>Elle trouve les mots et les cache. Tu vérifies et tu corriges ensuite.</small></button><button type="button" data-k="moi">${ic('edit')}<b>Moi</b><small>Tu entoures chaque mot à cacher et tu l’écris.</small></button></div><p class="kzs-ld" role="status"></p></div>`;
  el.querySelector('.kzs-pv').appendChild(N.cv);
  el.onclick=async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset.k;if(k==='back')return el._back();
    if(k==='gk'){if(!await W.KAI.openKeyDialog())return;}
    const L=el.querySelector('.kzs-ld');el.querySelectorAll('.kzs-2 button').forEach(x=>{x.disabled=true;});let R={L:[]},msg='';
    if(k!=='moi'){L.innerHTML='<i></i><span>Je regarde le schéma…</span>';try{R=await (k==='tout'?every:auto)(N.cv,N.words,t=>{const s=L.querySelector('span');if(s)s.textContent=t;});}catch(x){msg=x.message;}
      if(!$('kzs')||!L.isConnected)return;if(!R.L.length&&!gKey()){el.querySelectorAll('.kzs-2 button').forEach(x=>{x.disabled=false;});L.innerHTML='Je ne trouve pas de mots dans cette image. L’IA de Google sait reconnaître les structures : <button type="button" class="kzs-lk" data-k="gk">l’activer gratuitement</button>.';return;}}
    const bl=await new Promise(r=>N.cv.toBlob(r,'image/jpeg',.9)),s={id:nid(),name:(N.name||R.name||(N.course?cName(N.course):'')||'Mon schéma').slice(0,120),courseId:N.course,img:await bl.arrayBuffer(),mt:'image/jpeg',w:N.cv.width,h:N.cv.height,L:R.L,by:k==='moi'?'main':'ia',wd:pack(R.wd||N.words),src:N.src||null,dv:234,at:Date.now(),up:Date.now(),stat:null};
    await DBX.put(s);W.kcSchemaEdit(s.id,{neuf:1,msg:k==='moi'?'':R.L.length?`J’ai placé ${pl(R.L.length,'légende')}. Vérifie : clique sur un cache pour corriger le mot, le déplacer ou l’enlever.`:(msg||'Je n’ai rien trouvé de sûr.')+' Entoure les mots à la main.'});};
}

/* mots lus (PDF ou image), gardés avec le schéma : le mot d'un nouveau cadre est alors exact et immédiat */
const pack=w=>w&&w.length?w.slice(0,1500).map(q=>({t:q.t,x:+q.x.toFixed(4),y:+q.y.toFixed(4),w:+q.w.toFixed(4),h:+q.h.toFixed(4)})):null;
/* ───────── placement automatique ───────── */
const isLab=g=>{const t=g.t,n=t.split(/\s+/).length;return t.length>1&&t.length<=52&&n<=7&&g.k<=3&&/\p{L}{2}/u.test(t)&&!/^(fig(ure|ura)?|img|image|tabl(e|eau|a)|source|fuente|page|p[áa]gina|sch[ée]ma|©)\b/i.test(t)&&!/https?:|www\.|\.(com|fr|es|org)\b/i.test(t)&&!/[.!?]\s+\p{Lu}/u.test(t)&&norm(t).split(' ').some(w=>w.length>2&&!/^(from|and|with|for|this|that|are|was|report|avec|dans|pour|par|sur|est|que|qui|con|para|por|como|entre)$/.test(w));};
const ripe=(g,ai)=>{const px=.004,py=.005;return {id:nid(),x:cl(g.x-px,0,.99),y:cl(g.y-py,0,.99),w:Math.min(g.w+px*2,1-Math.max(0,g.x-px)),h:Math.min(g.h+py*2,1-Math.max(0,g.y-py)),t:g.t.replace(/^[•·\-–—:\s]+|[:;,\s]+$/g,''),ai:ai?1:0};};
/* v233 : une seule lecture à la fois ; en espagnol, seulement l'espagnol (avant : « Parâlisis », « Vibraciôn », accents français) */
let TW=null,TQ=Promise.resolve(),ESP=null;
const esp=()=>{if(ESP==null){let n=0,t=0;try{for(let i=0;i<questions.length;i+=Math.ceil(questions.length/150)){t++;if(/[¿¡ñ]|ci[oó]n\b/i.test(questions[i].question||''))n++;}}catch(e){}ESP=t>5&&n/t>.25;}return ESP;};
const fixA=t=>esp()?t.replace(/[âêîôûàèìòù]/gi,c=>({â:'á',ê:'é',î:'í',ô:'ó',û:'ú',à:'á',è:'é',ì:'í',ò:'ó',ù:'ú',Â:'Á',Ê:'É',Î:'Í',Ô:'Ó',Û:'Ú',À:'Á',È:'É',Ì:'Í',Ò:'Ó',Ù:'Ú'}[c])):t;
const tess=(c,psm)=>{const p=TQ.catch(()=>{}).then(async()=>{const w=await worker();await w.setParameters({tessedit_pageseg_mode:String(psm)});return (await w.recognize(c,{},{blocks:true,text:true})).data;});TQ=p;return p;};
const linesOf=d=>d.lines||(d.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
function worker(){if(!TW)TW=(async()=>{if(!W.Tesseract)await new Promise((ok,ko)=>{const s=D.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>ko(new Error('Il faut Internet pour lire l’image.'));D.head.appendChild(s);});const w=await W.Tesseract.createWorker(esp()?['spa','eng']:['fra','spa','eng'],1);return w;})().catch(e=>{TW=null;throw e;});return TW;}
/* z = morceau à lire, en fractions (agrandi) ; min = seulement ce qui est sûr : une ligne est gardée en entier dès qu'un de ses mots est net (jamais une étiquette à moitié) */
async function ocr(cv,note,min,z){
  note('Je lis les mots de l’image…');z=z||{x:0,y:0,w:1,h:1};const sw=cv.width*z.w,sh=cv.height*z.h,k=min?Math.min(4,Math.max(1,2600/sw)):Math.min(2.5,Math.max(1,2000/sw)),c=D.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(cv,z.x*cv.width,z.y*cv.height,sw,sh,0,0,c.width,c.height);const data=await tess(c,11);
  return linesOf(data).flatMap(l=>{const H=l.bbox.y1-l.bbox.y0,ok=l.words.some(o=>o.confidence>=(min||66)&&/\p{L}{3}/u.test(o.text));if(min&&!ok)return [];
    const hs=l.words.map(o=>o.bbox.y1-o.bbox.y0).sort((a,b)=>a-b),tilt=H>hs[hs.length>>1]*1.5;   /* ligne penchée : la hauteur de chaque mot */
    return l.words.filter(o=>o.confidence>(ok?24:52)&&/[\p{L}\d]/u.test(o.text)).map(o=>({t:spell(fixA(o.text),o.confidence),x:z.x+o.bbox.x0/c.width*z.w,y:z.y+(tilt?o.bbox.y0:l.bbox.y0)/c.height*z.h,w:(o.bbox.x1-o.bbox.x0)/c.width*z.w,h:(tilt?o.bbox.y1-o.bbox.y0:H)/c.height*z.h,cf:o.confidence,o:l}));});}
/* v234 : vocabulaire de l'étudiant (ses questions) : un mot d'image mal lu (« Dreccion », « Musculer ») prend l'écriture juste */
let LEX=null;const flat=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function lex(){if(LEX)return LEX;const M=new Map();try{for(const q of questions)for(const t of [q.question].concat(q.options||[]))for(const w of String(t||'').match(/\p{L}{4,}/gu)||[]){const k=flat(w),o=M.get(k);if(o)o.n++;else M.set(k,{w:w.toLowerCase(),n:1});}}catch(e){}
  const B=new Map();M.forEach((o,k)=>{const L=k.length;if(!B.has(L))B.set(L,[]);B.get(L).push([k,o]);});return LEX={M,B};}
function near1(a,b,max){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];let m=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<m)m=c[j];}if(m>max)return 9;p=c;}return p[b.length];}
function spell(t,cf){const m=/^([^\p{L}]*)(\p{L}[\p{L}!1|]*)([^\p{L}]*)$/u.exec(t);if(!m||m[2].length<4||cf>88)return t;const w=m[2],k=flat(w),{M,B}=lex();if(!M.size)return t;let hit=M.get(k);
  if(!hit){if(k.length<4||k.length<5&&cf>80)return t;const mx=k.length>=8?2:1;let bd=mx+1,bn=0;for(let L=k.length-1;L<=k.length+1;L++)for(const [q,o] of B.get(L)||[]){if(q[0]!==k[0])continue;if(L<5&&(o.n<3||L!==k.length))continue;const d=near1(k,q,mx);if(d<bd||d===bd&&o.n>bn){bd=d;bn=o.n;hit=o;}}if(!hit||bd>mx)return t;}
  let r=hit.w;if(/^\p{Lu}+$/u.test(w))r=r.toUpperCase();else if(/^\p{Lu}/u.test(w))r=r[0].toUpperCase()+r.slice(1);return m[1]+r+m[3];}
/* v234 : lignes de texte d'un dessin, cherchées par leur forme (même hauteur que les mots déjà lus), puis relues une par une, de près.
   Avant : « Contracción » caché et « Muscular » resté visible. K = mots déjà lus, z = zone ; rend la liste complète */
async function strokes(cv,K,z,note){
  const big=K.filter(w=>/\p{L}{3}/u.test(w.t));if(big.length<2)return K;const h0=big.map(w=>w.h).sort((a,b)=>a-b)[big.length>>1]*cv.height;if(h0<5)return K;
  const X=z.x*cv.width,Y=z.y*cv.height,sw=z.w*cv.width,sh=z.h*cv.height,k=Math.min(26/h0,2600/sw,2600/sh),H=h0*k;if(H<9)return K;const c=D.createElement('canvas'),w=c.width=Math.round(sw*k),h=c.height=Math.round(sh*k),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(cv,X,Y,sw,sh,0,0,w,h);
  /* plus foncé (ou plus clair) que le fond tout autour : marche aussi sur une image floue */
  const d=g.getImageData(0,0,w,h).data,N=w*h,V=new Float32Array(N),I=new Float64Array((w+1)*(h+1));for(let i=0;i<N;i++)V[i]=d[i*4]*.45+d[i*4+1]*.35+d[i*4+2]*.2;for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=V[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+r;}}
  const R=Math.round(H*.9),C=[],lg=H*2.2;
  for(const sg of [-1,1]){const M=new Uint8Array(N);for(let y=0;y<h;y++){const y0=Math.max(0,y-R),y1=Math.min(h,y+R+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-R),x1=Math.min(w,x+R+1),m=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/((x1-x0)*(y1-y0));if((V[y*w+x]-m)*sg>17)M[y*w+x]=1;}}
    /* un trait collé à une lettre est coupé */
    for(let y=0;y<h;y++)for(let x=0,r=0;x<=w;x++){if(x<w&&M[y*w+x])r++;else{if(r>lg)for(let i=x-r;i<x;i++)M[y*w+i]=0;r=0;}}for(let x=0;x<w;x++)for(let y=0,r=0;y<=h;y++){if(y<h&&M[y*w+x])r++;else{if(r>lg)for(let i=y-r;i<y;i++)M[i*w+x]=0;r=0;}}
    /* lettres (ou mots flous d'un bloc) : ni trop hautes ni trop plates ; flèches et contours, plus grands, sont écartés */
    const S=[],Q=[];for(let i=0;i<N;i++)if(M[i]===1){let x0=w,x1=0,y0=h,y1=0,n=0;S.push(i);M[i]=2;while(S.length){const q=S.pop(),x=q%w,y=q/w|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const a=x+u,b=y+v;if(a>=0&&b>=0&&a<w&&b<h&&M[b*w+a]===1){M[b*w+a]=2;S.push(b*w+a);}}}
      const W=x1-x0+1,T=y1-y0+1,f=n/(W*T);if(T>H*.09&&T<H*1.7&&W<H*9&&W>1&&f>.14&&(T>H*.3||W<H*3)&&(W<H*1.6||T<H*.3||f<.9))Q.push({x0,x1,y0,y1,n});}
    Q.sort((p,q)=>p.x0-q.x0);const E=[];Q.forEach(q=>{const c=(q.y0+q.y1)/2;let b=null,bd=1e9;for(const e of E){const g=q.x0-e.x1,dy=Math.abs(c-e.c);if(g<H*.95&&g>-H*.6&&dy<H*.42&&Math.max(e.y1,q.y1)-Math.min(e.y0,q.y0)<H*1.8&&Math.max(0,g)+dy*2<bd){bd=Math.max(0,g)+dy*2;b=e;}}
      if(!b){E.push({x0:q.x0,x1:q.x1,y0:q.y0,y1:q.y1,c,n:q.n,k:1});return;}b.x1=Math.max(b.x1,q.x1);b.y0=Math.min(b.y0,q.y0);b.y1=Math.max(b.y1,q.y1);b.n+=q.n;b.k++;b.c=(b.c*(b.k-1)+c)/b.k;});
    E.forEach(e=>{const W=e.x1-e.x0+1,T=e.y1-e.y0+1,f=e.n/(W*T);if(T>H*.6&&W>H*1.3&&f>.12&&f<.8&&(e.k>2||W>H*1.9))C.push({x:z.x+e.x0/k/cv.width,y:z.y+e.y0/k/cv.height,w:W/k/cv.width,h:T/k/cv.height,f:Math.min(1,W/H/8)});});}
  const a=cv.width/cv.height,hit=(p,q)=>Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x)>0&&Math.min(p.y+p.h*.85,q.y+q.h*.85)-Math.max(p.y+p.h*.15,q.y+q.h*.15)>0;
  /* deux lectures du même endroit : la meilleure forme seulement */
  const has=c=>K.some(q=>hit(c,q)),L=[],sc=c=>(has(c)?1:0)+c.f-Math.abs(c.h*cv.height/h0-.95);C.sort((p,q)=>sc(q)-sc(p)).forEach(c=>{if(L.length<60&&!L.some(q=>hit(c,q)&&Math.min(c.x+c.w,q.x+q.w)-Math.max(c.x,q.x)>c.w*.3))L.push(c);});
  let O=K.slice(),n=0;const lo=h0/cv.height/a,ty=t=>t.replace(/^[^\p{L}\d(]+|[^\p{L}\d)%°?!.]+$/gu,'');
  for(const c of L){n++;note(`Je relis de près : ${n} sur ${L.length}…`);const m=h0/cv.height*.28,b={x:c.x-m/a,y:c.y-m,w:c.w+2*m/a,h:c.h+2*m},q=clean(cv,b,cl(44/(c.h*cv.height),1,7));if(!q||q.ink>.5)continue;
    const d=await tess(q.c,7),U=linesOf(d).flatMap(l=>l.words).filter(o=>/[\p{L}\d]/u.test(o.text));if(!U.length)continue;const t=U.map(o=>o.text).join(' '),cf=U.reduce((s,o)=>s+o.confidence*o.text.length,0)/U.reduce((s,o)=>s+o.text.length,0),old=O.filter(q=>hit(c,q)).sort((p,q)=>p.x-q.x);
    const known=U.some(o=>/\p{L}{4}/u.test(o.text)&&lex().M.has(flat(ty(spell(ty(o.text),0))))),by=O.some(q=>Math.min(c.x+c.w,q.x+q.w)>Math.max(c.x,q.x)&&Math.abs(q.y+q.h/2-c.y-c.h/2)<h0/cv.height*1.7);
    if(!/\p{L}{3}/u.test(t)||cf<(known?by?0:50:old.length?45:c.f>.45&&/\p{L}{5}/u.test(t)?60:72)||/[^\p{L}\d\s.,;:()\-–/'’!?"+%°]/u.test(t)&&cf<70&&!known)continue;
    /* déjà lu aussi bien : on garde les mots, le cadre va jusqu'au bout de la ligne (jamais une étiquette à moitié) */
    const ow=old.reduce((s,q)=>s+q.w,0),oc=old.length?old.reduce((s,q)=>s+(q.cf||0)*q.t.length,0)/old.reduce((s,q)=>s+q.t.length,0):0;
    if(old.length&&ow>c.w*.72&&oc>=cf-4){const f=old[0],e=old[old.length-1];if(f.x>c.x&&f.x-c.x<lo*6){f.w+=f.x-c.x;f.x=c.x;}if(c.x+c.w>e.x+e.w&&c.x+c.w-e.x-e.w<lo*6)e.w=c.x+c.w-e.x;continue;}
    const Z=U.map(o=>({t:spell(ty(fixA(o.text)),o.confidence),x:(q.x+(o.bbox.x0-q.p)/q.k)/cv.width,y:c.y,w:(o.bbox.x1-o.bbox.x0)/q.k/cv.width,h:Math.min(c.h,h0/cv.height*1.25),cf:o.confidence,o:c})).filter(o=>o.t);if(!Z.length)continue;
    const e=Z[Z.length-1];e.w=Math.max(.002,c.x+c.w-e.x);Z[0].w=Math.max(.002,Z[0].x+Z[0].w-c.x);Z[0].x=c.x;O=O.filter(q=>!old.includes(q)).concat(Z);}
  return O;}
/* ───────── v233 : lire un cadre, trouver les cases d'un tableau, « Tous les mots » ───────── */
const cvOf=s=>{const c=D.createElement('canvas');c.width=s.w;c.height=s.h;return new Promise((ok,ko)=>{const i=new Image();i.onload=()=>{c.getContext('2d').drawImage(i,0,0,s.w,s.h);ok(c);};i.onerror=ko;i.src=urlOf(s);});};
const inB=(w,b)=>{const x=w.x+w.w/2,y=w.y+w.h/2;return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;};
/* mots → lignes, dans l'ordre de lecture */
function rowsOf(Wd){const L=[];[...Wd].sort((a,b)=>a.y+a.h/2-b.y-b.h/2).forEach(w=>{const l=L.find(l=>Math.abs(l.c-w.y-w.h/2)<Math.max(l.h,w.h)*.5);if(l){l.p.push(w);}else L.push({c:w.y+w.h/2,h:w.h,p:[w]});});
  return L.map(l=>{l.p.sort((a,b)=>a.x-b.x);return {t:l.p.map(w=>w.t).join(' '),x:Math.min(...l.p.map(w=>w.x)),y:Math.min(...l.p.map(w=>w.y)),r:Math.max(...l.p.map(w=>w.x+w.w)),b:Math.max(...l.p.map(w=>w.y+w.h))};});}
const say1=R=>R.map(r=>r.t).join(' ').replace(/(\p{L})- (?=\p{Ll})/gu,'$1').replace(/(\p{L}) ?- ?(?=\p{Lu}\p{Ll})/gu,'$1-').replace(/\s+/g,' ').replace(/ ([,.)])/g,'$1').replace(/^[•·\-–—|_\s]+|[|_\s]+$/g,'').trim();
const real=t=>/\p{L}{2}|\d|\p{L}.*\p{L}/u.test(t);
/* un morceau d'image remis en noir sur blanc (texte blanc sur une couleur aussi), agrandi ; null = rien d'écrit */
function clean(cv,b,k){const x=Math.max(0,Math.round(b.x*cv.width)),y=Math.max(0,Math.round(b.y*cv.height)),w=Math.min(cv.width-x,Math.round(b.w*cv.width)),h=Math.min(cv.height-y,Math.round(b.h*cv.height));if(w<6||h<6)return null;
  k=k||cl(1100/w,1,4);const p=14,c=D.createElement('canvas');c.width=Math.round(w*k)+p*2;c.height=Math.round(h*k)+p*2;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,x,y,w,h,p,p,w*k,h*k);
  const I=g.getImageData(p,p,c.width-p*2,c.height-p*2),d=I.data,H=new Array(256).fill(0),n=d.length/4;for(let i=0;i<d.length;i+=4)H[d[i]=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)|0]++;
  let s=0,sb=0,wb=0,best=-1,t=128;for(let i=0;i<256;i++)s+=i*H[i];for(let i=0;i<256;i++){wb+=H[i];if(!wb||wb===n)continue;sb+=i*H[i];const v=wb*(n-wb)*((sb/wb)-((s-sb)/(n-wb)))**2;if(v>best){best=v;t=i;}}
  let a=0,na=0,z=0,nz=0;for(let i=0;i<256;i++)if(i<=t){a+=i*H[i];na+=H[i];}else{z+=i*H[i];nz+=H[i];}a/=na||1;z/=nz||1;if(Math.abs(a-z)<34)return null;const bg=na>nz?a:z,fg=na>nz?z:a,ink=Math.min(na,nz)/n;
  for(let i=0;i<d.length;i+=4){const v=cl((d[i]-fg)/(bg-fg)*255,0,255);d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.putImageData(I,p,p);return {c,k,p,x,y,ink};}
/* lit un cadre ; sûr = lecture automatique (on ne garde que ce qui est net) → {t, mots} */
async function readBox(cv,b,sure){const q=clean(cv,b);if(!q)return {t:'',w:[]};let best={t:'',w:[],s:0};
  for(const m of [6,7,11]){const d=await tess(q.c,m),O=linesOf(d).flatMap(l=>l.words.map(o=>({o,l}))).filter(({o})=>/[\p{L}\d]/u.test(o.text)),K=O.filter(({o})=>o.confidence>=(sure?58:38)),U=K.length||sure?K:O.filter(({o})=>/\p{L}{2}/u.test(o.text));
    const w=U.map(({o,l})=>({t:fixA(o.text.replace(/^[|_[\]{}]+|[|_[\]{}]+$/g,'')),x:(q.x+(o.bbox.x0-q.p)/q.k)/cv.width,y:(q.y+(l.bbox.y0-q.p)/q.k)/cv.height,w:(o.bbox.x1-o.bbox.x0)/q.k/cv.width,h:(l.bbox.y1-l.bbox.y0)/q.k/cv.height})).filter(z=>z.t),s=U.reduce((a,{o})=>a+o.confidence*o.text.length,0);
    if(s>best.s)best={t:say1(rowsOf(w)),w,s,cf:U.length?U.reduce((a,{o})=>a+o.confidence,0)/U.length:0};if(U.length&&U.reduce((a,{o})=>a+o.confidence,0)/U.length>78)break;}
  return best;}
/* cases d'un tableau : grands traits droits (ou changements de couleur) qui se croisent ; un bord qui n'est pas dessiné réunit les deux cases. null = pas un tableau */
/* v234 : d'abord avec les traits très pâles (gris clair sur blanc), à condition qu'ils restent du même côté (plus clair / plus foncé) sur toute leur longueur ; sinon seulement les traits nets */
function grid(cv){const P=pix(cv);return gridAt(P,14)||gridAt(P,48);}
function pix(cv){
  const k=Math.min(1,1500/Math.max(cv.width,cv.height)),w=Math.round(cv.width*k),h=Math.round(cv.height*k),c=D.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(cv,0,0,w,h);
  return {d:g.getImageData(0,0,w,h).data,w,h};}
/* changements de couleur entre deux points voisins : 1 = plus foncé, 2 = plus clair (A de haut en bas, B de gauche à droite) */
function edges(P,th){if(P[th])return P[th];const {d,w,h}=P,N=w*h,A=new Uint8Array(N),B=new Uint8Array(N);
  const df=(i,j)=>{const r=d[i*4]-d[j*4],v=d[i*4+1]-d[j*4+1],b=d[i*4+2]-d[j*4+2];if(Math.abs(r)+Math.abs(v)+Math.abs(b)<=th)return 0;return r+v+b>0?2:1;};
  for(let y=1;y<h;y++)for(let x=1;x<w;x++){const i=y*w+x;A[i]=df(i,i-w);B[i]=df(i,i-1);}
  return P[th]={A,B};}
function gridAt(P,th){const {w,h}=P,{A,B}=edges(P,th);
  const scan=(M,n,len,min,ix)=>{const P=[];for(let a=1;a<n;a++){let run=0,gap=0,top=0;let sg=0;for(let b=0;b<len;b++){const m=M[ix(a,b)];if(m&&m!==sg){sg=m;run=0;gap=0;}if(m){run+=gap+1;gap=0;if(run>top)top=run;}else if(run&&++gap>4){run=0;gap=0;}}if(top>=min){const l=P[P.length-1];if(l&&a-l.b<=5)l.b=a;else P.push({a,b:a});}}return P;};
  const hx=(y,x)=>y*w+x,vx=(x,y)=>y*w+x;let R=scan(A,h,w,Math.max(60,w*.2),hx),C=scan(B,w,h,Math.max(34,h*.14),vx);if(R.length<2||C.length<2||R.length>70||C.length>40)return null;
  /* seulement les traits qui se croisent */
  const has=(M,l,t,ix)=>{for(let a=l.a-1;a<=l.b+1;a++)if(M[ix(a,t)])return 1;return 0;},cov=(M,l,s,e,ix)=>{let n=0,t=0;for(let b=s;b<=e;b++){t++;n+=has(M,l,b,ix);}return t?n/t:0;};
  const X0=C[0].a,X1=C[C.length-1].b,Y0=R[0].a,Y1=R[R.length-1].b;R=R.filter(l=>cov(A,l,X0,X1,hx)>.18);C=C.filter((l,i)=>cov(B,l,Math.max(0,Y0),Y1,vx)>(!i||i===C.length-1?.18:.4));if(R.length<2||C.length<2)return null;   /* un trait vertical court au milieu = le bord d'un surlignage, pas une colonne */
  /* le bord d'une case va d'un côté à l'autre ; le bord d'un surlignage s'arrête avant */
  const edge=(M,l,s,e,ix)=>cov(M,l,s,e,ix)>.55&&(e-s<24||cov(M,l,s,s+5,ix)>.3&&cov(M,l,e-5,e,ix)>.3);
  /* faux trait vertical (fin d'un surlignage) : il ne traverse pas tout le tableau et, d'un côté, il n'y a rien d'écrit */
  const void0=(x0,x1,y0,y1)=>{let n=0;for(let y=y0+5;y<y1-4;y++)for(let x=x0+6;x<x1-6;x++)if(A[hx(y,x)]||B[hx(y,x)])n++;return n<3;};
  for(let q=1;q<C.length-1;q++){if(cov(B,C[q],Math.max(0,Y0),Y1,vx)>.85)continue;let n=0,l=1,r=1;for(let i=0;i<R.length-1;i++){const y0=R[i].b,y1=R[i+1].a;if(y1-y0<9||!edge(B,C[q],y0+3,y1-3,vx))continue;n++;if(!void0(C[q-1].b,C[q].a,y0,y1))l=0;if(!void0(C[q].b,C[q+1].a,y0,y1))r=0;}if(!n||l||r){C.splice(q,1);q--;}}
  const nr=R.length-1,nc=C.length-1;if(nr*nc<4)return null;const U=Array.from({length:nr*nc},(_,i)=>i),f=i=>U[i]===i?i:U[i]=f(U[i]);let bo=0,tot=0;
  for(let r=0;r<nr;r++)for(let q=0;q<nc;q++){const i=r*nc+q;if(q){tot++;if(edge(B,C[q],R[r].b+3,R[r+1].a-3,vx))bo++;else U[f(i)]=f(i-1);}if(r){tot++;if(edge(A,R[r],C[q].b+3,C[q+1].a-3,hx))bo++;else U[f(i)]=f(i-nc);}}
  if(bo<tot*.4)return null;const G=new Map();
  for(let r=0;r<nr;r++)for(let q=0;q<nc;q++){const i=f(r*nc+q),b=G.get(i)||{x0:1e9,y0:1e9,x1:0,y1:0,s:0};b.s+=(C[q+1].a-C[q].b)*(R[r+1].a-R[r].b);b.x0=Math.min(b.x0,C[q].b);b.y0=Math.min(b.y0,R[r].b);b.x1=Math.max(b.x1,C[q+1].a);b.y1=Math.max(b.y1,R[r+1].a);G.set(i,b);}
  /* le blanc autour du tableau n'est pas une case (son contour n'est pas un rectangle) */
  const L=[...G.values()].filter(b=>b.x1-b.x0>12&&b.y1-b.y0>9&&(b.x1-b.x0)*(b.y1-b.y0)<b.s*1.35).map(b=>({x:(b.x0+2)/w,y:(b.y0+2)/h,w:(b.x1-b.x0-3)/w,h:(b.y1-b.y0-3)/h}));return L.length>=4&&L.length<=240?L:null;
}
/* petits traits droits du dessin (bord d'une case, d'un cadre, séparation) : V = verticaux {x,a,b}, H = horizontaux {y,a,b}, en fractions */
function rules(P){const {w,h}=P,{A,B}=edges(P,14),V=[],H=[];
  for(let x=1;x<w;x++){let s=0,g=0,a=0;const end=y=>{if(s&&y-g-a>=14)V.push({x:x/w,a:a/h,b:(y-g)/h});s=0;g=0;};for(let y=0;y<h;y++){const m=B[y*w+x];if(m&&m===s)g=0;else if(m){end(y);s=m;a=y;g=0;}else if(s&&++g>2)end(y+1);}end(h);}
  for(let y=1;y<h;y++){let s=0,g=0,a=0;const end=x=>{if(s&&x-g-a>=26)H.push({y:y/h,a:a/w,b:(x-g)/w});s=0;g=0;};for(let x=0;x<w;x++){const m=A[y*w+x];if(m&&m===s)g=0;else if(m){end(x);s=m;a=x;g=0;}else if(s&&++g>2)end(x+1);}end(w);}
  return {V,H};}
/* v234 : mots → textes entiers, un par case ou par étiquette. Jamais deux colonnes ensemble : ni à travers un trait, ni par-dessus un grand blanc,
   ni quand le mot commence au même endroit que ceux des lignes voisines. Les lignes d'une même case restent ensemble. a = largeur / hauteur ; T = cases (grid) ; U = traits (rules) */
const LINK=/(?:[-–—,;(/+&=]|(?:^|\s)(?:de|del|d|la|el|los|las|le|les|l|des|du|y|e|et|o|u|ou|en|au|aux|al|con|avec|por|para|pour|par|sin|sans|a|à|un|una|une|sur|sobre|of|the|and|or|in|to|with|for))$/i;
function blocks(Wd,a,T,U){
  U=U||{V:[],H:[]};const bx=new Map(),cell=w=>{if(!T)return -1;if(!bx.has(w))bx.set(w,T.findIndex(b=>inB(w,b)));return bx.get(w);};
  const wallV=(x0,x1,y0,y1,lo)=>U.V.some(v=>v.x>x0&&v.x<x1&&v.a<=y0&&v.b>=y1&&v.b-v.a>=lo),wallH=(y0,y1,x0,x1,o)=>U.H.some(l=>l.y>y0&&l.y<y1&&l.a<=x0+.004&&l.b>=x1-.004&&(x0-l.a)+(l.b-x1)>o);
  /* 1. lignes */
  const R=[];[...Wd].sort((p,q)=>p.y+p.h/2-q.y-q.h/2||p.x-q.x).forEach(w=>{const c=w.y+w.h/2,l=R.find(l=>Math.abs(l.c-c)<Math.min(l.h,w.h)*.45&&Math.max(l.h,w.h)/Math.min(l.h,w.h)<1.9);if(l)l.p.push(w);else R.push({c,h:w.h,p:[w]});});
  /* débuts de colonne : même bord gauche sur plusieurs lignes, avec un blanc devant */
  const S=[];R.forEach((l,i)=>{l.p.sort((p,q)=>p.x-q.x);l.p.forEach((w,j)=>{const z=l.p[j-1],g=z?(w.x-z.x-z.w)*a:9;if(g>w.h*.5)S.push({x:w.x*a,i,y:l.c,h:w.h});});});
  const col=(w,i,c)=>S.filter(q=>q.i!==i&&Math.abs(q.x-w.x*a)<w.h*.16&&Math.abs(q.y-c)<w.h*14).length>1;
  /* 2. morceaux d'une ligne */
  const M=[];R.forEach((l,i)=>{let q=null;l.p.forEach(w=>{const h=q?Math.min(q.h,w.h):w.h,g=q?(w.x-q.x-q.w)*a:0;
      const same=q&&w.o&&w.o===q.p[q.p.length-1].o;
      const cut=!q||g>h*1.15||!same&&(g>h*.5&&col(w,i,l.c)||g>h*.05&&cell(w)!==q.c&&cell(w)>=0&&q.c>=0||g>h*.05&&wallV(q.x+q.w-.1*h/a,w.x+.1*h/a,l.c-h*.3,l.c+h*.3,h*(g<h*.4?2.2:1.25)));
      if(cut){q={p:[w],x:w.x,y:w.y,w:w.w,h:w.h,c:cell(w)};M.push(q);return;}
      q.p.push(w);const x2=Math.max(q.x+q.w,w.x+w.w),y2=Math.max(q.y+q.h,w.y+w.h);q.y=Math.min(q.y,w.y);q.w=x2-q.x;q.h=y2-q.y;});});
  M.forEach(m=>{m.t=m.p.map((w,i)=>(i&&(w.o||(w.x-m.p[i-1].x-m.p[i-1].w)*a>w.h*.1)?' ':'')+w.t).join('');});
  /* 3. lignes empilées */
  /* un texte étroit coupé à chaque ligne : la ligne d'avant est pleine (le mot suivant n'y tenait pas) et la pile contient bien une phrase */
  const pile=m=>{if(m.s)return m.s;let L=[m],go=true;while(go){go=false;M.forEach(q=>{if(!L.includes(q)&&L.some(z=>Math.abs(z.x-q.x)*a<z.h*.3&&Math.abs(z.h-q.h)<z.h*.15&&Math.abs(Math.abs(z.y-q.y)-z.h*1.15)<z.h*.45)){L.push(q);go=true;}});}
    const s={w:Math.max(...L.map(q=>q.w)),ok:L.length>3&&L.filter(q=>/^[^\p{L}]*\p{Ll}/u.test(q.t)||/[,;:&(]$|\b(?:de|del|la|el|y|et|le|les|des|du|of|and)$/i.test(q.t)).length>=L.length*.3&&!L.some(q=>/^[•▪·➢✓►*]/.test(q.t))};L.forEach(q=>{q.s=s;});return s;};
  const wrap=(g,m)=>{const s=pile(m);return s.ok&&g.l[g.l.length-1].w+m.w*(m.t.split(' ')[0].length+1)/m.t.length>s.w*.97;};
  const caps=t=>!/\p{Ll}/u.test(t)&&/\p{Lu}{2}/u.test(t),G=[];
  M.sort((p,q)=>p.y-q.y||p.x-q.x).forEach(m=>{const h=m.h;let best=null,bd=9;
    G.forEach(g=>{const gap=m.y-(g.y+g.h),in1=m.c>=0&&g.c===m.c;if(m.c!==g.c&&m.c>=0&&g.c>=0)return;if(gap<-h*.45||gap>h*(in1?.95:m.p[0].o?.8:.5)||Math.max(g.lh,h)/Math.min(g.lh,h)>(m.p[0].o?1.75:in1?1.45:1.3))return;
      const ov=Math.min(g.x+g.w,m.x+m.w)-Math.max(g.x,m.x),al=Math.min(Math.abs(g.x-m.x),Math.abs(g.x+g.w/2-m.x-m.w/2),Math.abs(g.x+g.w-m.x-m.w))*a;if(ov<=0||al>h*(in1?1.6:.75))return;
      if(/^([•▪·➢✓►◦*]|[-–—]\s|\d{1,2}[.)]\s|[a-h]\)\s)/.test(m.t))return;
      /* un trait entre les deux, plus long que les deux lignes (le bord d'un surlignage ou un souligné ne dépasse pas) */
      if(!in1&&wallH(g.y+g.h-h*.3,m.y+h*.3,Math.min(g.x,m.x),Math.max(g.x+g.w,m.x+m.w),h*.9/a))return;
      /* hors d'une case : une ligne qui commence par une majuscule est un nouveau mot, sauf si la phrase continue */
      if(!in1&&/^[¿¡"«]*\p{Lu}/u.test(m.t)&&!LINK.test(g.last.trim())&&!(caps(m.t)&&caps(g.last))&&!(m.w<g.w&&g.w*a>h*14)&&!wrap(g,m)&&!(gap<h*.4&&Math.abs(g.x+g.w/2-m.x-m.w/2)*a<h*.45&&Math.abs(g.x-m.x)*a>h*.45))return;   /* deux lignes centrées l'une sous l'autre = une seule étiquette */
      const d=Math.abs(gap)+al*.3;if(d<bd){bd=d;best=g;}});
    if(!best){G.push({x:m.x,y:m.y,w:m.w,h:m.h,lh:h,c:m.c,last:m.t,l:[m]});return;}
    const g=best,x2=Math.max(g.x+g.w,m.x+m.w),y2=Math.max(g.y+g.h,m.y+m.h);g.x=Math.min(g.x,m.x);g.y=Math.min(g.y,m.y);g.w=x2-g.x;g.h=y2-g.y;g.last=m.t;g.l.push(m);});
  return G.map(g=>({t:say1(g.l),x:g.x,y:g.y,w:g.w,h:g.h,k:g.l.length,c:g.c,l:g.l}));
}
/* un texte → un seul cadre ; seulement un vrai paragraphe est coupé en plusieurs, entre deux lignes */
function frames(g){const max=280,cut=200;if(g.t.length<=max||g.l.length<2)return real(g.t)?[ripe(g)]:[];
  const O=[];let q=[];const put=()=>{if(!q.length)return;const t=say1(q),x=Math.min(...q.map(r=>r.x)),y=Math.min(...q.map(r=>r.y));if(real(t))O.push(ripe({t,x,y,w:Math.max(...q.map(r=>r.x+r.w))-x,h:Math.max(...q.map(r=>r.y+r.h))-y}));q=[];};
  g.l.forEach(r=>{if(q.length&&say1(q.concat(r)).length>cut)put();q.push(r);});put();return O;}
/* plus jamais deux cadres l'un sur l'autre : la marge est partagée au milieu ; un cadre entièrement dans un autre est enlevé */
function apart(L,T){const O=[];[...L].sort((p,q)=>q.w*q.h-p.w*p.h).forEach(r=>{if(r.w&&O.some(o=>o.w&&Math.max(0,Math.min(o.x+o.w,r.x+r.w)-Math.max(o.x,r.x))*Math.max(0,Math.min(o.y+o.h,r.y+r.h)-Math.max(o.y,r.y))>.55*r.w*r.h))return;O.push(r);});
  const e=.0012;for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++){const p=O[i],q=O[j];if(!p.w||!q.w)continue;const ox=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x),oy=Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y);if(ox<=0||oy<=0)continue;
    if(oy/Math.min(p.h,q.h)<=ox/Math.min(p.w,q.w)){const [u,d]=p.y+p.h/2<q.y+q.h/2?[p,q]:[q,p],m=(u.y+u.h+d.y)/2,b=d.y+d.h;u.h=Math.max(.004,m-e-u.y);d.y=m+e;d.h=Math.max(.004,b-d.y);}
    else{const [l,r]=p.x+p.w/2<q.x+q.w/2?[p,q]:[q,p],m=(l.x+l.w+r.x)/2,b=r.x+r.w;l.w=Math.max(.004,m-e-l.x);r.x=m+e;r.w=Math.max(.004,b-r.x);}}
  return T?rowOrd(O,T):order(O);}
/* un tableau se lit ligne par ligne */
function rowOrd(L,T){const K=new Map(L.map(l=>{const b=T.find(b=>inB(l,b))||l;return [l,b];}));
  return L.sort((p,q)=>{const a=K.get(p),b=K.get(q);return Math.abs(a.y-b.y)>.006?a.y-b.y:Math.abs(a.x-b.x)>.006?a.x-b.x:p.y-q.y||p.x-q.x;});}
/* une image sans mots connus : lecture, puis lignes oubliées (un long texte scanné est déjà lu en entier) */
async function photo(cv,note){let K=await ocr(cv,note);const H=K.filter(w=>/\p{L}{3}/u.test(w.t)).map(w=>w.h).sort((a,b)=>a-b),m=H[H.length>>1]||0;if(m)K=K.filter(w=>w.h<m*2.6||/\p{L}{4}/u.test(w.t));return K.length<140?strokes(cv,K,{x:0,y:0,w:1,h:1},note).catch(()=>K):K;}
const lap=(w,o)=>Math.min(w.x+w.w,o.x+o.w)>Math.max(w.x,o.x)&&Math.min(w.y+w.h*.9,o.y+o.h*.9)>Math.max(w.y+w.h*.1,o.y+o.h*.1);
/* mots que le PDF contient encore mais qu'on ne voit plus (effacés, recouverts) : pas de cadre sur du vide */
function seen(cv,wd){const P=pix(cv),{A,B}=edges(P,14);return wd.filter(w=>{const x0=Math.max(0,w.x*P.w|0),x1=Math.min(P.w,Math.ceil((w.x+w.w)*P.w)),y0=Math.max(0,(w.y+w.h*.1)*P.h|0),y1=Math.min(P.h,Math.ceil((w.y+w.h*.9)*P.h));let n=0;const K=new Set(),l=Math.max(1,(x1-x0)/8);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(A[y*P.w+x]||B[y*P.w+x]){n++;K.add((x-x0)/l|0);}return n>=Math.max(3,(x1-x0)*(y1-y0)*.03)&&K.size>=Math.min(5,x1-x0);});}
/* ce qui est lu dans une case en image est-il un vrai texte ? (des cheveux ou des hachures donnent « W », « il ») */
const word=r=>r.cf>=72&&(/\p{L}{3}/u.test(r.t)||/^[\d\s.,%+\-–<>=/()\p{L}]{1,12}$/u.test(r.t)&&/\d|\p{Lu}{2}/u.test(r.t)&&r.cf>=84);
/* mots écrits dans une image de la page (le PDF ne les donne pas) : lus seulement s'il reste du dessin hors des mots déjà connus */
async function more(cv,wd,T,note,force){const P=pix(cv),{A,B}=edges(P,48),z=22,nx=Math.floor(P.w/z),ny=Math.floor(P.h/z),K=new Uint8Array(nx*ny),Z=[];
  const near=(w,x,y)=>x>w.x-.006&&x<w.x+w.w+.006&&y>w.y-.008&&y<w.y+w.h+.008;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let n=0;for(let y=j*z;y<j*z+z;y++)for(let x=i*z;x<i*z+z;x++){const k=y*P.w+x;if(A[k]||B[k])n++;}if(n>z*z*.13&&!wd.some(w=>near(w,(i+.5)*z/P.w,(j+.5)*z/P.h)))K[j*nx+i]=1;}
  /* paquets de dessin (un petit logo ne compte pas) */
  for(let i=0;i<K.length;i++)if(K[i]===1){const q=[i],b=[nx,ny,0,0];let n=0;K[i]=2;while(q.length){const k=q.pop(),x=k%nx,y=k/nx|0;n++;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x+1);b[3]=Math.max(b[3],y+1);for(let v=Math.max(0,y-3);v<=Math.min(ny-1,y+3);v++)for(let u=Math.max(0,x-3);u<=Math.min(nx-1,x+3);u++)if(K[v*nx+u]===1){K[v*nx+u]=2;q.push(v*nx+u);}}
    if(n>=12&&((b[2]-b[0])*z/P.w>.1||(b[3]-b[1])*z/P.h>.1))Z.push([Math.max(0,b[0]*z/P.w-.04),Math.max(0,b[1]*z/P.h-.04),Math.min(1,b[2]*z/P.w+.04),Math.min(1,b[3]*z/P.h+.04),n]);}
  if(force)Z.splice(0,99,[0,0,1,1]);const O=[],hh=wd.map(w=>w.h).sort((p,q)=>p-q),hm=(hh[hh.length>>1]||0)*.5;   /* bien plus petit que le texte de la page = un logo */
  for(const q of Z.sort((p,q)=>q[4]-p[4]).slice(0,4))try{const b={x:q[0],y:q[1],w:q[2]-q[0],h:q[3]-q[1]},R=await ocr(cv,note,68,b);if(!force){const g=R.filter(o=>/\p{L}{3}/u.test(o.t)&&o.cf>=68),ok=o=>/\p{L}{4}/u.test(o.t)&&(o.cf>=88||lex().M.has(flat(o.t)));if(g.length<2&&!g.some(ok)||g.length<4&&!g.some(ok))continue;}let Y=force?R:await strokes(cv,R,b,note);
    /* un dessin sans vrai texte donne « MON », « 74 » : on ne garde que les vrais mots */
    if(!force){const sure=o=>/\p{L}{4}/u.test(o.t)&&((o.cf||0)>=80||lex().M.has(flat(o.t))),n=Y.filter(sure).length;if(n<4)Y=Y.filter(o=>sure(o)||Y.some(q=>q!==o&&q.o&&q.o===o.o&&sure(q)));}
    Y.forEach(o=>{if(o.w>0&&o.h>hm&&!/alam[yu]|shutter|dreamstime|istock|getty/i.test(o.t)&&!wd.concat(O).some(w=>lap(w,o)))O.push(o);});}catch(e){break;}
  return O;}
/* tous les mots : chaque case d'un tableau, ou chaque texte du dessin */
async function every(cv,words,note){
  let wd=seen(cv,(words||[]).filter(w=>/\S/.test(w.t))),im=0;const a=cv.width/cv.height,T=grid(cv);
  if(T){note('Je regarde chaque case du tableau…');let n=0,got=wd.length;const E=T.filter(b=>!wd.some(w=>inB(w,b)));
    for(const b of E){n++;const q=clean(cv,{x:b.x+b.w*.02,y:b.y+b.h*.03,w:b.w*.96,h:b.h*.94});if(!q||q.ink<.004)continue;note(`Je lis la case ${n} sur ${E.length}…`);const r=await readBox(cv,b,true).catch(e=>{if(!got)throw e;return {w:[]};});r.w=r.w.filter(o=>!wd.some(w=>lap(w,o)));if(r.w.length&&word(r)){got+=r.w.length;im++;wd=wd.concat(r.w);}}}
  else if(!wd.length)wd=await photo(cv,note);
  if(words&&words.length||im)wd=wd.concat(await more(cv,wd,T,note,im));
  return {L:apart(blocks(wd,a,T,rules(pix(cv))).filter(g=>real(g.t)).flatMap(frames),T),name:'',wd,table:!!T};
}
/* v234 : schémas faits avec l'ancienne détection : les cadres posés sur plusieurs cases, ou les bouts d'une même case, sont remplacés par les bons.
   Un cadre tracé ou écrit à la main (l.v) n'est jamais touché ; rien n'est changé si tout était bon. → la nouvelle liste, ou null */
function fixOld(L,N){const cut=(l,n)=>Math.max(0,Math.min(l.x+l.w,n.x+n.w)-Math.max(l.x,n.x))*Math.max(0,Math.min(l.y+l.h,n.y+n.h)-Math.max(l.y,n.y)),old=L.filter(l=>l.w&&!l.v),bad=new Set(),add=new Set();
  old.forEach(l=>{const q=N.filter(n=>cut(l,n)>.45*n.w*n.h);if(q.length>1)bad.add(l);});N.forEach(n=>{const q=old.filter(l=>cut(l,n)>.6*l.w*l.h);if(q.length>1)q.forEach(l=>bad.add(l));});
  for(let i=0;i<old.length;i++)for(let j=i+1;j<old.length;j++)if(cut(old[i],old[j])>.2*Math.min(old[i].w*old[i].h,old[j].w*old[j].h)){bad.add(old[i]);bad.add(old[j]);}
  if(!bad.size)return null;N.forEach(n=>{if([...bad].some(l=>cut(l,n)>.3*Math.min(n.w*n.h,l.w*l.h)))add.add(n);});if(!add.size)return null;
  const K=L.filter(l=>!bad.has(l)).map(l=>{const n=l.w&&!l.v&&N.find(n=>n.t===l.t&&cut(l,n)>.5*l.w*l.h);return n?Object.assign({},l,{x:n.x,y:n.y,w:n.w,h:n.h}):l;});return K.concat([...add].filter(n=>!K.some(l=>l.w&&cut(l,n)>.35*Math.min(n.w*n.h,l.w*l.h))));}
async function mend(s){if(s.dv)return false;let R=null;try{if(s.by!=='main'&&s.wd&&s.wd.length&&s.L.length){const cv=await cvOf(s),T=grid(cv);R=fixOld(s.L,apart(blocks(seen(cv,s.wd),cv.width/cv.height,T,rules(pix(cv))).filter(g=>real(g.t)).flatMap(frames),T));if(R){s.L=T?rowOrd(R,T):order(R);s.up=Date.now();}}}catch(e){console.warn('[schéma] relecture',e&&e.message);return false;}
  s.dv=234;try{await DBX.put(s);}catch(e){}return !!R;}
const GS={type:'OBJECT',properties:{titre:{type:'STRING'},legendes:{type:'ARRAY',items:{type:'OBJECT',properties:{texte:{type:'STRING'},n:{type:'ARRAY',items:{type:'INTEGER'}},box_2d:{type:'ARRAY',items:{type:'INTEGER'}},ecrit:{type:'BOOLEAN'}},required:['texte','ecrit','box_2d']}}},required:['titre','legendes']};
async function auto(cv,words,note){
  /* v233 : un tableau : ses cases sont connues exactement, pas besoin d'IA */
  if(grid(cv)){const r=await every(cv,words,note).catch(()=>null);if(r&&r.L.length>2)return r;}
  const a=cv.width/cv.height,grp=w=>blocks(w,a,null,rules(pix(cv)));if(words)words=seen(cv,words);let G=words&&words.length?grp(words):[];const vec=G.filter(isLab).length>=2;
  if(words&&words.length&&!gKey()){const x=await more(cv,words,null,note);if(x.length){const wd=words.concat(x);return {L:apart(grp(wd).filter(isLab).map(g=>ripe(g,1))),name:'',wd};}}
  if(gKey()){
    note('L’IA cherche les légendes…');const k=Math.min(1,1500/Math.max(cv.width,cv.height)),c=D.createElement('canvas');c.width=Math.round(cv.width*k);c.height=Math.round(cv.height*k);c.getContext('2d').drawImage(cv,0,0,c.width,c.height);
    const J=await W.KAI.ask({temperature:0,json:true,schema:GS,system:'Tu prépares un schéma muet pour un étudiant. Trouve toutes les légendes du schéma : les mots écrits qui nomment une partie du dessin. Ignore le titre, le numéro de figure, la source, le numéro de page et les paragraphes de cours. Une légende sur deux lignes = une seule légende. texte = le mot exactement comme il est écrit, dans sa langue, sans abréger. box_2d = [haut, gauche, bas, droite] de 0 à 1000, au plus près du mot écrit. ecrit = true. '+(vec?'Des mots déjà repérés te sont donnés avec leur numéro : mets dans n les numéros qui forment la légende.':'')+' Seulement si AUCUNE légende n’est écrite sur le dessin : nomme les structures dont tu es certain, ecrit = false et box_2d = un petit cadre au centre de la structure. titre = un titre court pour ce schéma, dans la langue des légendes.',
      contents:[{role:'user',parts:[{inlineData:{mimeType:'image/jpeg',data:c.toDataURL('image/jpeg',.88).split(',')[1]}},{text:vec?'Mots repérés :\n'+G.map((g,i)=>i+' : '+g.t.slice(0,90)).join('\n').slice(0,6000):'Trouve les légendes.'}]}]}).catch(e=>{if(vec)return null;throw e;});
    const Z=J&&Array.isArray(J.legendes)?J.legendes:[],R=[],used=new Set();
    Z.forEach(z=>{const t=String(z.texte||'').trim();if(!t||t.length>90)return;const N=(z.n||[]).filter(i=>G[i]&&!used.has(i));
      if(vec&&z.ecrit!==false&&N.length&&N.length<4){N.forEach(i=>used.add(i));const P=N.map(i=>G[i]),x=Math.min(...P.map(p=>p.x)),y=Math.min(...P.map(p=>p.y));R.push(ripe({t,x,y,w:Math.max(...P.map(p=>p.x+p.w))-x,h:Math.max(...P.map(p=>p.y+p.h))-y},1));return;}
      const b=z.box_2d;if(!Array.isArray(b)||b.length!==4)return;const y=cl(b[0]/1000,0,1),x=cl(b[1]/1000,0,1),h=cl(b[2]/1000,0,1)-y,w=cl(b[3]/1000,0,1)-x;if(w<=0||h<=0)return;R.push(z.ecrit===false?{id:nid(),x:x+w/2,y:y+h/2,w:0,h:0,t,ai:1}:ripe({t,x,y,w,h},1));});
    if(R.length)return {L:apart(R),name:String(J.titre||'').trim().slice(0,90)};if(!vec)return {L:[],name:''};
  }
  let wd=null;if(!vec)G=grp(wd=await photo(cv,note));
  return {L:apart(G.filter(isLab).map(g=>ripe(g,1))),name:'',wd};
}
/* numéros dans l'ordre de lecture : colonne de gauche puis de droite si les légendes sont sur les côtés, sinon lignes */
function order(L){const c=l=>l.x+l.w/2,le=L.filter(l=>c(l)<.36).length,ri=L.filter(l=>c(l)>.64).length;if(L.length>3&&le+ri>=L.length*.75&&le&&ri)return L.sort((a,b)=>(c(a)>.5)-(c(b)>.5)||a.y-b.y);return L.sort((a,b)=>Math.round(a.y*14)-Math.round(b.y*14)||a.x-b.x);}

/* ───────── image + caches (éditeur et jeu) ───────── */
function stage(host,s){
  host.innerHTML=`<div class="kzs-sc"><div class="kzs-cv"><img alt="" src="${urlOf(s)}" draggable="false"></div></div><div class="kzs-z"><button type="button" class="kzs-ib" data-z="-1" aria-label="Réduire">${ic('remove')}</button><button type="button" class="kzs-ib" data-z="1" aria-label="Agrandir">${ic('add')}</button></div>`;
  const sc=host.querySelector('.kzs-sc'),bx=host.querySelector('.kzs-cv');let z=1;
  const fit=()=>{const a=s.w/s.h,w=Math.max(120,Math.min(sc.clientWidth-28,(sc.clientHeight-28)*a))*z;bx.style.width=w+'px';bx.style.height=w/a+'px';bx.style.setProperty('--px',w/1000+'px');};
  const zoom=(n,cx,cy)=>{const b=bx.getBoundingClientRect(),r=sc.getBoundingClientRect(),X=cx==null?r.left+r.width/2:cx,Y=cy==null?r.top+r.height/2:cy,fx=(X-b.left)/b.width,fy=(Y-b.top)/b.height;z=cl(n,1,5);fit();const q=bx.getBoundingClientRect();sc.scrollLeft+=q.left+fx*q.width-X;sc.scrollTop+=q.top+fy*q.height-Y;};
  host.querySelector('.kzs-z').onclick=e=>{const b=e.target.closest('[data-z]');if(b)zoom(z*(+b.dataset.z>0?1.35:1/1.35));};
  sc.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(z*Math.exp(-e.deltaY*.01),e.clientX,e.clientY);}},{passive:false});
  /* deux doigts sur téléphone */
  const T=new Map();let d0=0,z0=1;sc.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){T.set(e.pointerId,e);if(T.size===2){const [a,b]=[...T.values()];d0=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);z0=z;}}});sc.addEventListener('pointermove',e=>{if(T.has(e.pointerId)){T.set(e.pointerId,e);if(T.size===2&&d0){const [a,b]=[...T.values()];zoom(z0*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/d0,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);}}});['pointerup','pointercancel'].forEach(n=>sc.addEventListener(n,e=>{T.delete(e.pointerId);d0=0;}));
  const ro=new ResizeObserver(fit);ro.observe(sc);fit();return {bx,sc,two:()=>T.size>1,off:()=>ro.disconnect(),see:n=>{if(z>1.02)n.scrollIntoView({block:'center',inline:'center',behavior:'smooth'});}};
}
const at=l=>l.w?`left:${l.x*100}%;top:${l.y*100}%;width:${l.w*100}%;height:${l.h*100}%`:`left:${l.x*100}%;top:${l.y*100}%`;

/* ───────── éditeur ───────── */
W.kcSchemaEdit=async function(id,o){
  o=o||{};const s=await DBX.get(id);if(!s)return say('Ce schéma n’existe plus','err');s.stat=s.stat||null;if(await mend(s)&&!o.msg)o.msg='Les cadres mal placés ont été refaits : un par case, sans chevauchement.';
  let sel=null,H=[],tm=0,dirty=false,peek=false;const el=box('kzs-ed');
  const save=()=>{dirty=true;clearTimeout(tm);tm=setTimeout(flush,500);},flush=async()=>{clearTimeout(tm);if(!dirty)return;dirty=false;s.up=Date.now();await DBX.put(s);},snap=()=>{H.push(JSON.stringify(s.L));if(H.length>60)H.shift();};
  el._back=async()=>{await flush();if(!s.L.length&&o.neuf){await DBX.del(s.id);}FROM=FROM||null;const A=await DBX.all();A.some(x=>!FROM||x.courseId===FROM)?relist():shut();};
  el.innerHTML=`<header class="kzs-h"><button type="button" class="kzs-ib" data-k="back" aria-label="Retour">${ic('arrow_back')}</button><input class="fi kzs-nm" maxlength="120" aria-label="Nom du schéma" translate="no" value="${esc(s.name)}"><button type="button" class="kzs-ib" data-k="undo" aria-label="Annuler" title="Annuler">${ic('undo')}</button><button type="button" class="kzs-ib" data-k="peek" aria-label="Voir les mots dessous" title="Voir les mots dessous">${ic('visibility')}</button><button type="button" class="kzs-b g" data-k="tout" title="Cacher tous les mots du schéma, ou toutes les cases du tableau">${ic('select_all')}<span>Tout cacher</span></button><button type="button" class="kzs-b g" data-k="ia">${ic('auto_awesome')}<span>Demander à l’IA</span></button><button type="button" class="kzs-b" data-k="play">${ic('play_arrow')}Réviser</button></header>
    <div class="kzs-m"><div class="kzs-st"></div><aside class="kzs-a"><p class="kzs-tip"></p><div class="kzs-l"></div></aside></div>`;
  const S=stage(el.querySelector('.kzs-st'),s),bx=S.bx,li=el.querySelector('.kzs-l'),tip=el.querySelector('.kzs-tip');OFF=()=>{S.off();flush();};
  const DEF='Trace un cadre sur un mot pour le cacher, ou clique sur le dessin pour poser un point. Deux réponses possibles : sépare-les avec « / ».';tip.textContent=o.msg||DEF;tip.classList.toggle('ia',!!o.msg);
  function draw(focus){bx.querySelectorAll('.kzs-k').forEach(n=>n.remove());let n=0;bx.insertAdjacentHTML('beforeend',s.L.map(l=>{const q=(l.t||'').trim();if(q)n++;return `<div class="kzs-k${l.w?'':' pt'}${l.id===sel?' on':''}${q?'':' mute'}" data-i="${l.id}" style="${at(l)}"><span translate="no">${q?n:'?'}</span>${l.id===sel&&l.w?'<i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i>':''}</div>`;}).join(''));bx.classList.toggle('peek',peek);
    n=0;li.innerHTML=s.L.map(l=>{const q=(l.t||'').trim();if(q)n++;return `<div class="${l.id===sel?'on':''}" data-r="${l.id}"><b>${q?n:'–'}</b><input class="fi" value="${esc(l.t)}" placeholder="${l.v?'Mot pas lu : écris-le':'Je lis le mot…'}" aria-label="Légende" translate="no" autocomplete="off"><button type="button" class="kzs-ib" data-x="${l.id}" aria-label="Enlever">${ic('delete')}</button></div>`;}).join('')||'<p class="kzs-e">Aucune légende pour l’instant.</p>';
    el.querySelector('[data-k=undo]').disabled=!H.length;if(sel){const r=li.querySelector(`[data-r="${sel}"]`);if(r){r.scrollIntoView({block:'nearest'});if(focus){const i=r.querySelector('input');i.focus({preventScroll:true});i.select();}}}}
  const mark=()=>{bx.querySelectorAll('.kzs-k').forEach(n=>n.classList.toggle('on',n.dataset.i===sel));li.querySelectorAll('[data-r]').forEach(n=>n.classList.toggle('on',n.dataset.r===sel));};
  draw();
  bx.onpointerdown=e=>{if(e.button||S.two())return;const k=e.target.closest('.kzs-k'),h=e.target.dataset.h,b=bx.getBoundingClientRect(),P=v=>[cl((v.clientX-b.left)/b.width,0,1),cl((v.clientY-b.top)/b.height,0,1)],p0=P(e);e.preventDefault();if(D.activeElement&&D.activeElement!==D.body)D.activeElement.blur();
    const l=k&&s.L.find(x=>x.id===k.dataset.i),q=l&&Object.assign({},l),bef=JSON.stringify(s.L);let mv=false,g=null;bx.setPointerCapture(e.pointerId);if(l&&sel!==l.id){sel=l.id;mark();}
    bx.onpointermove=v=>{if(S.two()){if(g)g.remove();g=null;return;}const p=P(v),dx=p[0]-p0[0],dy=p[1]-p0[1];if(!mv&&Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<4)return;mv=true;
      if(l){const n=bx.querySelector(`.kzs-k[data-i="${l.id}"]`);if(h){const x2=q.x+q.w,y2=q.y+q.h;if(/w/.test(h)){l.x=Math.min(x2-.008,p[0]);l.w=x2-l.x;}else l.w=Math.max(.008,p[0]-q.x);if(/n/.test(h)){l.y=Math.min(y2-.008,p[1]);l.h=y2-l.y;}else l.h=Math.max(.008,p[1]-q.y);}else{l.x=cl(q.x+dx,0,1-q.w);l.y=cl(q.y+dy,0,1-q.h);}n.style.cssText=at(l);}
      else{if(!g){g=D.createElement('div');g.className='kzs-gh';bx.appendChild(g);}g.style.cssText=at({x:Math.min(p[0],p0[0]),y:Math.min(p[1],p0[1]),w:Math.abs(dx),h:Math.abs(dy)});}};
    bx.onpointerup=bx.onpointercancel=v=>{bx.onpointermove=bx.onpointerup=bx.onpointercancel=null;const p=P(v);if(g)g.remove();
      if(l){if(mv){H.push(bef);save();}draw(!mv);return;}if(v.type==='pointercancel')return;
      if(!mv&&sel){sel=null;draw();return;}
      const w=Math.abs(p[0]-p0[0]),hh=Math.abs(p[1]-p0[1]);H.push(bef);const N=mv&&w*b.width>7&&hh*b.height>7?{id:nid(),x:Math.min(p[0],p0[0]),y:Math.min(p[1],p0[1]),w,h:hh,t:''}:{id:nid(),x:p0[0],y:p0[1],w:0,h:0,t:''};if(!N.w)N.v=1;s.L.push(N);sel=N.id;save();draw(true);if(N.w)guessIn(N);};};
  /* le mot sous le cadre est lu tout seul */
  /* v233 : d'abord les mots du PDF (exacts), sinon l'image lue de près (agrandie, remise en noir sur blanc) */
  let CV=null;const cvs=()=>CV||(CV=cvOf(s));
  async function guessIn(N){let t='';try{const q=(s.wd||[]).filter(w=>inB(w,N));t=say1(rowsOf(q));if(!real(t))t=(await readBox(await cvs(),N)).t;}catch(e){}
    if(!s.L.includes(N))return;N.v=1;if(t&&!N.t)N.t=t.slice(0,200);save();const i=li.querySelector(`[data-r="${N.id}"] input`);if(i){if(!i.value)i.value=N.t;i.placeholder='Mot pas lu : écris-le';if(D.activeElement===i&&N.t)i.select();}num();}
  /* cadres sans mot d'un schéma déjà fait : relus tout seuls à l'ouverture */
  (async()=>{const E=s.L.filter(l=>l.w&&!(l.t||'').trim()&&!l.v);if(!E.length)return;const n0=E.length;for(const l of E){if(!el.isConnected)return;if(s.L.includes(l)&&!l.t)await guessIn(l);}const n=E.filter(l=>l.t).length;if(n&&el.isConnected){tip.className='kzs-tip ia';tip.textContent=`J’ai relu ${pl(n0,'cadre')} sans mot : ${n===n0?'tous ont leur mot':pl(n,'mot trouvé','mots trouvés')}. Vérifie-les.`;}})();
  /* ajoute des cadres sans toucher à ceux d'avant ; un cadre sans mot prend le mot trouvé dessous */
  function merge(R){const over=(l,n)=>l.w&&n.w&&(Math.max(0,Math.min(l.x+l.w,n.x+n.w)-Math.max(l.x,n.x))*Math.max(0,Math.min(l.y+l.h,n.y+n.h)-Math.max(l.y,n.y)))>.35*Math.min(l.w*l.h,n.w*n.h);
    const bef=JSON.stringify(s.L);let f=0;const N=R.filter(n=>{const o=s.L.find(l=>over(l,n)||(!l.w&&inB({x:l.x,y:l.y,w:0,h:0},n)));if(o&&!(o.t||'').trim()&&n.t){o.t=n.t;o.v=1;f++;}return !o;});if(N.length||f){H.push(bef);s.L=order(s.L.concat(N));save();draw();}return {n:N.length,f};}
  const num=()=>{let n=0;s.L.forEach(l=>{const q=(l.t||'').trim();if(q)n++;const k=bx.querySelector(`.kzs-k[data-i="${l.id}"]`),r=li.querySelector(`[data-r="${l.id}"] b`);if(k){k.firstChild.textContent=q?n:'?';k.classList.toggle('mute',!q);}if(r)r.textContent=q?n:'–';});};
  let ty=0;li.oninput=e=>{const r=e.target.closest('[data-r]'),l=s.L.find(x=>x.id===r.dataset.r);if(ty!==l.id){snap();ty=l.id;el.querySelector('[data-k=undo]').disabled=false;}l.t=e.target.value;l.v=1;delete l.ai;num();save();};
  li.addEventListener('focusin',e=>{const r=e.target.closest('[data-r]');ty=0;if(r&&sel!==r.dataset.r&&e.target.matches('input')){sel=r.dataset.r;mark();const n=bx.querySelector('.kzs-k.on');if(n)S.see(n);}});
  el.querySelector('.kzs-nm').oninput=e=>{s.name=e.target.value.trim()||'Mon schéma';save();};
  const undo=()=>{if(H.length){s.L=JSON.parse(H.pop());ty=0;save();draw();}},rm=i=>{snap();s.L=s.L.filter(l=>l.id!==i);if(sel===i)sel=null;save();draw();};
  el._key=e=>{const inp=e.target.matches&&e.target.matches('input');if((e.metaKey||e.ctrlKey)&&e.key==='z'&&!inp){undo();return true;}if(!inp&&sel&&(e.key==='Delete'||e.key==='Backspace')){rm(sel);return true;}if(e.key==='Escape'&&sel){if(inp)e.target.blur();sel=null;mark();return true;}if(inp&&e.key==='Enter'&&li.contains(e.target)){const n=e.target.closest('[data-r]').nextElementSibling;if(n)n.querySelector('input').focus();else e.target.blur();return true;}return false;};
  el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(b.dataset.x)return rm(b.dataset.x);if(k==='back')el._back();else if(k==='undo')undo();else if(k==='peek'){peek=!peek;b.classList.toggle('on',peek);bx.classList.toggle('peek',peek);}
    else if(k==='play'){if(!DBX.asks(s).length){say('Écris au moins une légende','info');return;}await flush();W.kcSchemaPlay(s.id);}
    else if(k==='ia'||k==='tout'){if(k==='ia'&&!gKey())await W.KAI.openKeyDialog();if(!el.isConnected)return;b.disabled=true;tip.className='kzs-tip ia';tip.textContent='Je regarde le schéma…';try{const nt=t=>{tip.textContent=t;},R=await (k==='tout'?every:auto)(await cvs(),s.wd,nt);if(!el.isConnected)return;if(R.wd&&!s.wd)s.wd=pack(R.wd);
      if(k==='tout'){const F=fixOld(s.L,R.L);if(F){snap();s.L=F;save();draw();}}
      const m=merge(k==='tout'?R.L:R.L.filter(n=>!s.L.some(l=>(l.t||'').trim()&&norm(l.t)===norm(n.t)&&Math.abs(l.x-n.x)<.05&&Math.abs(l.y-n.y)<.05)));
      tip.textContent=m.n||m.f?`${m.n?`J’ai ajouté ${pl(m.n,'légende')}, sans toucher aux tiennes.`:''}${m.f?` ${pl(m.f,'mot')} complété${m.f>1?'s':''}.`:''} Vérifie-les.`.trim():'Je ne vois rien à ajouter.';}catch(x){tip.textContent=x.message;}b.disabled=false;}};
};

/* ───────── réviser ───────── */
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/œ/g,'oe').replace(/\b(le|la|les|l|un|une|des|du|de|d|el|los|las|del|the|of|o|a|os|as|il|lo|gli|der|die|das)\b['’]?/g,' ').replace(/[^\p{L}\p{N}+\-²³]+/gu,' ').replace(/\s+/g,' ').trim();
function lev(a,b){const n=b.length;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
/* 2 juste, 1 presque (faute d'orthographe), 0 faux */
function judge(v,t){const a=norm(v);if(!a)return 0;let m=0;for(const x of [t,...t.split(/\s*[\/;]\s*/),t.replace(/\s*\([^)]*\)/g,''),...(t.match(/\(([^)]+)\)/)||[]).slice(1)]){const b=norm(x);if(!b)continue;if(a===b||a.replace(/s\b/g,'')===b.replace(/s\b/g,'')||a.replace(/[ -]/g,'')===b.replace(/[ -]/g,''))return 2;
  /* un chiffre différent (C5 / C6) n'est jamais une faute de frappe */
  if((a.match(/\d+/g)||[]).join()===(b.match(/\d+/g)||[]).join()&&b.length>3&&lev(a,b)<=Math.max(1,Math.floor(b.length/6)))m=1;}return m;}
const MD={ecrire:['Écrire','keyboard'],choisir:['Placer les mots','touch_app'],deviner:['Deviner','visibility']};
W.kcSchemaPlay=async function(id,o){
  o=o||{};const s=await DBX.get(id);if(!s)return say('Ce schéma n’existe plus','err');if(!o.only)await mend(s);const all=DBX.asks(s);if(!all.length)return W.kcSchemaEdit(id);
  let mode=o.mode;try{mode=mode||localStorage.getItem('kp_schema_mode')||(innerWidth<700?'choisir':'ecrire');}catch(e){}if(!MD[mode])mode='ecrire';
  const Q=o.only?all.filter(l=>o.only.has(l.id)):all,R=new Map(),t0=Date.now();let cur=Q[0].id,done=false;const num=new Map(Q.map((l,i)=>[l.id,i+1]));
  const el=box('kzs-pl');el._back=()=>{if(R.size&&!done)finish(true);(o.back||(o.out?shut:()=>relist()))();};
  el.innerHTML=head(s.name,`<div class="kzs-sg" role="radiogroup" aria-label="Façon de réviser">${Object.keys(MD).map(k=>`<button type="button" role="radio" aria-checked="${k===mode}" class="${k===mode?'on':''}" data-md="${k}">${ic(MD[k][1])}<span>${MD[k][0]}</span></button>`).join('')}</div><button type="button" class="kzs-ib k233-eye" data-k="eye" aria-pressed="false" title="Montrer tous les noms" aria-label="Montrer tous les noms">${ic('visibility')}</button>`)+`<div class="kzs-bar"><i></i></div><div class="kzs-m"><div class="kzs-st"></div><aside class="kzs-a"></aside></div>`;
  const S=stage(el.querySelector('.kzs-st'),s),bx=S.bx,as=el.querySelector('.kzs-a');OFF=()=>S.off();
  const K=i=>bx.querySelector(`.kzs-k[data-i="${i}"]`);
  bx.insertAdjacentHTML('beforeend',s.L.map(l=>{const n=num.get(l.id),q=(l.t||'').trim();return n?`<button type="button" class="kzs-k${l.w?'':' pt'}" data-i="${l.id}" style="${at(l)}"><span>${n}</span></button>`:q?'':`<div class="kzs-k mute" data-i="${l.id}" style="${at(l)}"></div>`;}).join(''));
  const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;},chips=sh(Q.map(l=>l.id)),L=i=>Q.find(l=>l.id===i);
  const bar=()=>{el.querySelector('.kzs-bar i').style.width=R.size/Q.length*100+'%';};
  function go(i,quiet){cur=i;bx.querySelectorAll('.kzs-k').forEach(n=>n.classList.toggle('on',n.dataset.i===i));const k=K(i);if(k)S.see(k);if(mode==='ecrire'){as.querySelectorAll('[data-r]').forEach(n=>n.classList.toggle('on',n.dataset.r===i));const x=as.querySelector(`[data-r="${i}"] input`);if(x&&!x.readOnly&&!quiet){x.focus({preventScroll:true});x.closest('[data-r]').scrollIntoView({block:'nearest'});}}else if(mode==='deviner')guess();}
  const next=()=>{const i=Q.findIndex(l=>l.id===cur),n=[...Q.slice(i+1),...Q.slice(0,i+1)].find(l=>!R.has(l.id));if(n)go(n.id);else finish();};
  function set(i,v,txt){R.set(i,{v,txt});const k=K(i),l=L(i);k.classList.remove('ok','ko','mi');k.classList.add(v===1?'ok':v?'mi':'ko');k.classList.remove('on');k.innerHTML=`<span translate="no">${esc(l.t)}</span>`;k.style.setProperty('--n',Math.max(4,l.t.length));bar();}
  function side(){
    if(mode==='ecrire'){as.innerHTML=`<div class="kzs-l">${Q.map(l=>`<div data-r="${l.id}"><b>${num.get(l.id)}</b><input class="fi" aria-label="Légende ${num.get(l.id)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"><button type="button" class="kzs-ib" data-hint="${l.id}" aria-label="Un indice" title="Un indice">${ic('tips_and_updates')}</button></div>`).join('')}</div><button type="button" class="kzs-b g w" data-k="give">Voir les réponses qui manquent</button>`;R.forEach((r,i)=>row(i));}
    else if(mode==='choisir')as.innerHTML=`<p class="kzs-tip">Clique sur le mot qui va sur le cache bleu, ou fais-le glisser à sa place.</p><div class="kzs-ch" translate="no">${chips.filter(i=>!R.has(i)).map(i=>`<button type="button" data-c="${i}">${esc(L(i).t)}</button>`).join('')}</div>`;
    else as.innerHTML='<div class="kzs-gs"></div>';}
  function row(i){const r=R.get(i),d=as.querySelector(`[data-r="${i}"]`);if(!d||!r)return;d.className=r.v===1?'ok':r.v?'mi':'ko';const x=d.querySelector('input');x.readOnly=true;if(r.txt!=null)x.value=r.txt;const h=d.querySelector('[data-hint]');if(h)h.remove();d.querySelectorAll('small').forEach(n=>n.remove());
    if(r.v!==1||norm(r.txt)!==norm(L(i).t))d.insertAdjacentHTML('beforeend',`<small><span translate="no">${esc(L(i).t)}</span>${r.v!==1&&!r.g?`<button type="button" class="kzs-lk" data-just="${i}">Compter juste</button>`:''}</small>`);}
  function guess(){const g=as.querySelector('.kzs-gs'),r=R.get(cur);if(!g)return;const k=K(cur);g.innerHTML=k.dataset.s&&!r?`<strong translate="no">${esc(L(cur).t)}</strong><p>Tu l’avais ?</p><div class="kzs-yn"><button type="button" class="kzs-b ko" data-y="0">${ic('close')}Non</button><button type="button" class="kzs-b ok" data-y="1">${ic('check')}Oui</button></div>`:r?`<strong translate="no">${esc(L(cur).t)}</strong>`:`<strong>N° ${num.get(cur)}</strong><p>Dis le mot dans ta tête, puis vérifie.</p><button type="button" class="kzs-b w" data-k="show">${ic('visibility')}Voir la réponse</button>`;}
  const show=()=>{const k=K(cur);if(R.has(cur))return;k.dataset.s=1;k.innerHTML=`<span translate="no">${esc(L(cur).t)}</span>`;k.classList.add('mi');k.style.setProperty('--n',Math.max(4,L(cur).t.length));guess();};
  const yes=y=>{if(!K(cur).dataset.s||R.has(cur))return;set(cur,y?1:0);setTimeout(next,220);};
  const hints={};const check=i=>{if(R.has(i))return;const x=as.querySelector(`[data-r="${i}"] input`);if(!x.value.trim())return next();const j=judge(x.value,L(i).t);set(i,j===2||j===1?(hints[i]?.5:1):0,x.value);row(i);setTimeout(next,j?160:520);};
  /* « Placer les mots » : clic ou glisser */
  const put=(c,i)=>{if(R.has(i)||done)return;const same=norm(L(c).t)===norm(L(i).t),b=as.querySelector(`[data-c="${same?c:i}"]`);if(same){const m=(hints[i]||0);set(i,m?0:1);const x=as.querySelector(`[data-c="${c}"]`);if(x)x.remove();if(c!==i){chips.splice(chips.indexOf(i),1,c);const y=as.querySelector(`[data-c="${i}"]`);if(y)y.dataset.c=c;}setTimeout(next,160);}
    else{hints[i]=(hints[i]||0)+1;const k=K(i);k.classList.add('no');setTimeout(()=>k.classList.remove('no'),450);if(hints[i]>1){set(i,0,L(c).t);if(b)b.remove();setTimeout(next,500);}}};
  let dg=null;as.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-c]');if(!c||e.button)return;dg={c,x:e.clientX,y:e.clientY,g:null};});
  const mv=e=>{if(!dg)return;if(!dg.g&&Math.hypot(e.clientX-dg.x,e.clientY-dg.y)>8){dg.g=dg.c.cloneNode(true);dg.g.className='kzs-fly';el.appendChild(dg.g);dg.c.classList.add('go');}if(dg.g){e.preventDefault();dg.g.style.transform=`translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`;dg.g.hidden=true;const k=D.elementsFromPoint(e.clientX,e.clientY).find(n=>n.classList&&n.classList.contains('kzs-k'));dg.g.hidden=false;if(dg.o&&dg.o!==k)dg.o.classList.remove('ov');dg.o=k&&!R.has(k.dataset.i)?k:null;if(dg.o)dg.o.classList.add('ov');}},
    up=()=>{if(!dg)return;const d=dg;dg=null;d.c.classList.remove('go');if(d.g){d.g.remove();if(d.o){d.o.classList.remove('ov');go(d.o.dataset.i);put(d.c.dataset.c,d.o.dataset.i);}d.c.dataset.no=1;setTimeout(()=>delete d.c.dataset.no,50);}};
  D.addEventListener('pointermove',mv);D.addEventListener('pointerup',up);D.addEventListener('pointercancel',up);OFF=()=>{S.off();D.removeEventListener('pointermove',mv);D.removeEventListener('pointerup',up);D.removeEventListener('pointercancel',up);};
  async function finish(quiet){if(done)return;done=true;const ok=[...R.values()].filter(r=>r.v===1).length,mi=[...R.values()].filter(r=>r.v===.5).length,n10=Math.round((ok+mi*.5)/Q.length*100)/10,dur=Math.min(3600,Math.round((Date.now()-t0)/1000));let xp=0;
    try{kcCountKind('m',R.size);xp=gamAward(ok*3+(R.size-ok),'activity',{q:R.size,c:ok,s:dur},{silent:true});stats.todaySecs=(stats.todaySecs||0)+dur;saveAll();}catch(e){}
    try{const f=await DBX.get(s.id);if(f){const st=f.stat||{n:0,L:{}};st.L=st.L||{};R.forEach((r,i)=>{const a=st.L[i]||[0,0,0];a[r.v===1?0:1]++;a[2]=r.v===1?1:0;st.L[i]=a;});if(!quiet||R.size===Q.length){st.n++;st.last=Date.now();if(Q.length===all.length)st.best=Math.max(st.best||0,n10);}f.stat=st;await DBX.put(f);}}catch(e){}
    if(quiet||!el.isConnected)return;const bad=Q.filter(l=>(R.get(l.id)||{}).v!==1);el._key=null;bx.querySelectorAll('.on').forEach(n=>n.classList.remove('on'));
    as.innerHTML=`<div class="kzs-fin"><div class="kzs-n"><strong>${String(n10).replace('.',',')}</strong>/10</div><p>${bad.length?`${ok} sur ${Q.length}. ${pl(bad.length,'mot')} à revoir :`:'Tout est juste, bravo !'}${xp?` <small>+${xp} XP</small>`:''}</p>${bad.length?`<ul translate="no">${bad.map(l=>`<li><b>${num.get(l.id)}</b>${esc(l.t)}</li>`).join('')}</ul><button type="button" class="kzs-b w" data-k="bad">${ic('replay')}Refaire les ratés</button>`:''}<button type="button" class="kzs-b w${bad.length?' g':''}" data-k="again">Tout refaire</button><button type="button" class="kzs-b g w" data-k="edit">${ic('edit')}Modifier le schéma</button></div>`;
    as.querySelector('[data-k=bad],[data-k=again]').focus({preventScroll:true});as._bad=bad;}
  side();bar();go(cur);
  el._key=e=>{const inp=e.target.matches&&e.target.matches('input');if(inp&&e.key==='Enter'){check(e.target.closest('[data-r]').dataset.r);return true;}if(mode==='deviner'&&!inp){if(e.code==='Space'||e.key==='Enter'){K(cur).dataset.s?yes(1):show();return true;}if(e.key==='ArrowRight'||e.key==='o'){yes(1);return true;}if(e.key==='ArrowLeft'||e.key==='n'){yes(0);return true;}}return false;};
  as.addEventListener('focusin',e=>{const r=e.target.closest('[data-r]');if(r&&e.target.matches('input')&&cur!==r.dataset.r&&!done)go(r.dataset.r);});
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,d=b.dataset;
    if(k==='eye'){const on=bx.classList.toggle('k233-see'),t=on?'Cacher tous les noms':'Montrer tous les noms';b.setAttribute('aria-pressed',on);b.title=t;b.setAttribute('aria-label',t);b.classList.toggle('on',on);b.innerHTML=ic(on?'visibility_off':'visibility');
      bx.querySelectorAll('.kzs-k.pt').forEach(n=>{const q=n.querySelector('.k233-nm');if(q)q.remove();if(on){const l=s.L.find(x=>x.id===n.dataset.i);if(l&&l.t)n.insertAdjacentHTML('beforeend',`<em class="k233-nm" translate="no">${esc(l.t)}</em>`);}});return;}
    if(k==='back')el._back();else if(d.md){if(d.md===mode)return;try{localStorage.setItem('kp_schema_mode',d.md);}catch(x){}if(R.size&&!done)finish(true);W.kcSchemaPlay(s.id,Object.assign({},o,{mode:d.md}));}
    else if(d.i){if(done)return;if(mode==='deviner'&&d.i===cur&&!R.has(cur)&&!b.dataset.s){show();return;}if(!R.has(d.i))go(d.i);}
    else if(d.c){if(!d.no)put(d.c,cur);}else if(k==='show')show();else if(d.y)yes(+d.y);
    else if(d.hint){hints[d.hint]=1;const x=as.querySelector(`[data-r="${d.hint}"] input`),t=L(d.hint).t;x.placeholder=t.split(' ').map(w=>w[0]+'·'.repeat(Math.max(0,w.length-1))).join(' ');b.remove();x.focus();}
    else if(d.just){const r=R.get(d.just);set(d.just,1,r.txt);r.v=1;R.set(d.just,{v:1,txt:L(d.just).t});row(d.just);}
    else if(k==='give'){Q.forEach(l=>{if(!R.has(l.id)){const x=as.querySelector(`[data-r="${l.id}"] input`),j=x.value.trim()?judge(x.value,l.t):0;set(l.id,j?1:0,x.value);R.get(l.id).g=!x.value.trim();row(l.id);}});b.textContent='Voir ma note';b.dataset.k='fin';}
    else if(k==='fin')finish();else if(k==='bad')W.kcSchemaPlay(s.id,Object.assign({},o,{only:new Set(as._bad.map(l=>l.id))}));else if(k==='again')W.kcSchemaPlay(s.id,Object.assign({},o,{only:null}));else if(k==='edit')W.kcSchemaEdit(s.id);};
};
/* une zone entourée dans le lecteur PDF → schéma (kc-pdf-lecteur.js, bouton « Schéma ») ; r = [x0,y0,x1,y1] */
W.kcSchemaZone=async function(pg,r){let cv=pg.querySelector('canvas:not(.k91-bdc)');if(!cv||!cv.width)return say('Trace le cadre sur une page du PDF','err');let w=(r[2]-r[0])*cv.width,h=(r[3]-r[1])*cv.height,c=D.createElement('canvas');
  /* v233 : image redessinée nette depuis le PDF (avant : celle de l'écran, floue quand le panneau est petit) */
  if(w<1500)try{const d=pg.dataset.doc,V=W._caView&&W._caView(),pdf=d==='study'?W._kstDebug.ST.pdf:V.pdf[d],q=await pdf.getPage(+pg.dataset.p),v0=q.getViewport({scale:1}),k=Math.min(4.5,1700/((r[2]-r[0])*v0.width),1700/((r[3]-r[1])*v0.height)),v=q.getViewport({scale:k}),z=D.createElement('canvas');z.width=Math.round(v.width);z.height=Math.round(v.height);if(z.width*z.height<3e7&&Math.abs(z.width/z.height-cv.width/cv.height)<.03){await q.render({canvasContext:z.getContext('2d'),viewport:v}).promise;cv=z;w=(r[2]-r[0])*cv.width;h=(r[3]-r[1])*cv.height;}}catch(e){console.warn('[schéma] image nette',e&&e.message);}
  c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(cv,r[0]*cv.width,r[1]*cv.height,w,h,0,0,c.width,c.height);let words=null,course=null;
  try{const T=await W._k91.pageText(pg.dataset.doc,+pg.dataset.p);words=T.words.map(q=>({t:q.t,x:(q.x0-r[0])/(r[2]-r[0]),y:(q.y0-r[1])/(r[3]-r[1]),w:(q.x1-q.x0)/(r[2]-r[0]),h:(q.y1-q.y0)/(r[3]-r[1])})).filter(q=>q.x>-.01&&q.y>-.01&&q.x+q.w<1.01&&q.y+q.h<1.01);}catch(e){}
  const src=W.kcSchema.srcOf(pg);if(src)src.r=r.map(v=>+v.toFixed(4));try{course=W.kcSchema.courseAt(pg);}catch(e){}FROM=course;IDS=null;W.kcSchemaNew({course,canvas:c,words,src});};
W._kcSc={fixOld,mend,every,grid,readBox,frames,auto,blocks,rules,pix,apart,isLab,judge,ocr,figure,pdfWords,order};
})();
