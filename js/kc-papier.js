/* =========================================================
   kc-papier.js — v212 (26 déc. 2026) : LE PAPIER (écrans dans #screen-exo, avec le socle KX)
   1. kcPaper(questions, nom, {an}) : imprimer un QCM. Chaque page porte 4 carrés noirs et un numéro : la photo est lue par kc-omr.js, sans IA.
   2. kcPaperScan(fichiers) : « Corriger une feuille » → réponses lues, vérifiées par l'étudiant, puis comptées comme un QCM normal (statistiques comprises).
      kp_papiers = {numéro : {n nom, at, an, P:[ page → [[qid, [[x,y]…]]…] ], ok}} (synchronisé : on imprime sur l'ordinateur, on photographie avec le téléphone)
   3. kcPropre(images, nom) : photo d'un examen papier → annale propre, retapée, dans l'onglet Sujets.
   4. kcCopie() : « Ma copie rendue » → où partent les points, par type d'erreur ; kp_copies = {id:{…}}
   5. kcInedit(dossier) : « L'examen qui n'existe pas encore » : un sujet neuf dans le style des annales.
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,$=id=>D.getElementById(id),X=()=>W.KX;
const esc=s=>X().esc(s),ic=n=>`<span class="ms">${n}</span>`,pl=(n,a,b)=>n+' '+(n>1?b||a+'s':a),say=(t,k)=>{if(typeof showNotif==='function')showNotif(t,k||'ok');};
const J=(k,d)=>{const v=ls(k,d);return v==null?d:v;},put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const strip=t=>{const e=D.createElement('div');e.innerHTML=String(t&&typeof t==='object'?t.text:t==null?'':t).replace(/<br\s*\/?>/gi,'\n').replace(/<(script|style|img)[^>]*>/gi,'');return e.textContent.trim();};
const day=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
const sheets=()=>J('kp_papiers',{});
const L8='ABCDEFGH';

/* ═════════ 1. Imprimer un QCM ═════════ */
W.kcPaper=async function(qs,nom,o){
  o=o||{};qs=(qs||[]).filter(q=>q&&(q.answers||[]).length>1&&q.answers.length<=8&&strip(q.question));if(!qs.length){say('Aucune question à imprimer ici','err');return;}
  await KNeed('exo');if(o.dry)return sheet(qs,nom,Object.assign({z:'m',c:1},o.dry),o);const N=[10,20,40].filter(n=>n<qs.length).concat(qs.length),S={n:N[Math.min(1,N.length-1)],o:'ord',c:1,z:'m'};
  const seg=(k,L)=>`<div class="kxo-seg">${L.map(x=>`<button type="button" data-f="${k}" data-v="${x[0]}" aria-pressed="${String(S[k])===String(x[0])}">${x[1]}</button>`).join('')}</div>`;
  const body=()=>`<div class="kpr-set"><p class="kxo-lead">Coche au stylo directement sur la feuille. Puis « Corriger une feuille » : une photo par page, et tes statistiques se mettent à jour.</p><div class="kxo-row"><b>Questions</b>${seg('n',N.map(n=>[n,n===qs.length?'Toutes ('+n+')':n]))}</div><div class="kxo-row"><b>Ordre</b>${seg('o',[['ord','Le même qu’à l’écran'],['mix','Mélangées']])}</div><div class="kxo-row"><b>Texte</b>${seg('z',[['s','Petit'],['m','Normal'],['l','Grand']])}</div><div class="kxo-row"><b>Corrigé</b>${seg('c',[[1,'Sur une page à part'],[0,'Sans']])}</div></div>`;
  W.kcDlg({title:'Sur papier',sub:nom||'',icon:'print',body:`<div class="kpr-b">${body()}</div>`,foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Imprimer</button>',
    onOpen(bg){bg.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const v=b.dataset.v;S[b.dataset.f]=/^\d+$/.test(v)?+v:v;bg.querySelector('.kpr-b').innerHTML=body();});},
    onOk(){let L=S.o==='mix'?X().shuf(qs):qs.slice();L=L.slice(0,S.n);setTimeout(()=>sheet(L,nom||'QCM',S,o).catch(e=>{console.error('[papier]',e);say('Impression impossible : '+e.message,'err');}),260);}});
};
/* bouton « Sur papier » de la fenêtre Réviser */
W.kcPaperBlocks=function(){let qs=_getFilteredBlockQs();const r=_getBlockRange();qs=qs.slice(r.from,r.to);try{if(W.kcInOn&&W.kcInOn()&&W.kcIsOut)qs=qs.filter(q=>!W.kcIsOut(q));if(W.kcIsTwin)qs=qs.filter(q=>!W.kcIsTwin(q));}catch(e){}closeModal('modal-blocks');W.kcPaper(qs,W._blockTopic,{an:!!W._blockIsAnnales});};
function newId(){const K=sheets();for(;;){const id=1+Math.floor(Math.random()*1048574);if(!K[id])return id;}}
async function sheet(L,nom,S,o){
  const O=W.KOMR,id=newId(),cd=O.name(id),old=$('kpr-print');if(old)old.remove();
  const box=D.createElement('div');box.id='kpr-print';box.className='z-'+S.z;box.setAttribute('translate','no');D.body.appendChild(box);
  const P=[];let pg=null,y=0;const TOP=46,BOT=O.H-44;
  const page=()=>{const p=P.length,b=O.bits(id,p),e=D.createElement('section');e.className='kpr-p';
    e.innerHTML=`${[[0,0],[O.W-O.M,0],[0,O.H-O.M],[O.W-O.M,O.H-O.M]].map(c=>`<i class="kpr-m" style="left:${c[0]}px;top:${c[1]}px"></i>`).join('')}${b.map((v,i)=>v?`<i class="kpr-c" style="left:${O.BX+i*O.BW}px;top:${O.BY}px"></i>`:'').join('')}<div class="kpr-f"><span>${esc(nom).slice(0,70)}</span><b>${cd} · ${p+1}</b></div>`;
    box.appendChild(e);P.push({e,q:[]});pg=P[p];y=TOP;
    if(!p){const h=D.createElement('div');h.className='kpr-h';h.innerHTML=`<b>${esc(nom)}</b><span>${pl(L.length,'question')}. Fais une croix dans la case. Pour changer d’avis : noircis toute la case, puis coche l’autre.</span>`;h.style.top=y+'px';e.appendChild(h);y+=h.offsetHeight+14;}};
  if(D.fonts&&D.fonts.ready)await D.fonts.ready;page();
  const mk=(q,i)=>{const d=D.createElement('div');d.className='kpr-q';d.innerHTML=`<p><b>${i+1}.</b> ${esc(strip(q.question))}</p>${q.answers.map((a,k)=>`<div><i></i><span><b>${L8[k]}</b> ${esc(strip(a))}</span></div>`).join('')}`;return d;};
  /* les formules demandent un petit chargement : tout est mesuré après */
  const E=L.map(mk),tmp=D.createElement('section');tmp.className='kpr-p';E.forEach(e=>tmp.appendChild(e));box.appendChild(tmp);
  if(E.some(e=>/\$|\\\(/.test(e.textContent))&&W.kcMath){W.kcMath(tmp);for(let k=0;k<40&&!tmp.querySelector('.katex');k++)await new Promise(r=>setTimeout(r,100));}
  const H=E.map(e=>e.offsetHeight);
  E.forEach((e,i)=>{if(y+H[i]>BOT&&pg.q.length)page();e.style.position='absolute';e.style.top=y+'px';e.style.height=H[i]+'px';pg.e.appendChild(e);y+=H[i]+12;pg.q.push([L[i],e]);});tmp.remove();
  if(P.length>31){box.remove();throw new Error('trop de questions pour une seule impression : choisis-en moins');}
  /* place exacte de chaque case, puis cases posées en absolu : l'impression ne peut pas les décaler */
  const save=P.map(p=>{const r=p.e.getBoundingClientRect(),k=r.width/O.W||1;return p.q.map(([q,e])=>[q.id,[...e.querySelectorAll('div>i')].map(b=>{const z=b.getBoundingClientRect(),x=Math.round((z.left-r.left)/k),yy=Math.round((z.top-r.top)/k),n=D.createElement('i');n.className='kpr-k';n.style.left=x+'px';n.style.top=yy+'px';p.e.appendChild(n);b.style.visibility='hidden';return [x,yy];})]);});
  if(S.c){const e=D.createElement('section');e.className='kpr-p kpr-sol';e.innerHTML=`<h2>Corrigé · ${esc(nom)}</h2><p>${L.map((q,i)=>`<span><b>${i+1}</b> ${q.correct>=0?L8[q.correct]:'?'}</span>`).join('')}</p>`;box.appendChild(e);}
  const K=sheets();K[id]={n:nom,at:Date.now(),an:o.an?1:0,nq:L.length,P:save};const old2=Object.keys(K).sort((a,b)=>K[b].at-K[a].at);old2.slice(40).forEach(k=>delete K[k]);put('kp_papiers',K);
  W.kcPaper.last=id;if(o.dry)return id;
  await printBox(box);say('Feuille '+cd+' : prends-la en photo quand tu as fini');return id;
}
/* n'imprime que ce bloc ; marche aussi sur téléphone (pas de fenêtre à part) */
function printBox(box){return new Promise(ok=>{D.documentElement.classList.add('kpr-on');const ti=D.title;D.title=(box.dataset.t||'Feuille').slice(0,80);let done=0;const end=()=>{if(done)return;done=1;D.documentElement.classList.remove('kpr-on');D.title=ti;box.remove();removeEventListener('afterprint',end);ok();};addEventListener('afterprint',end);setTimeout(()=>{try{W.print();}catch(e){end();}setTimeout(()=>{addEventListener('focus',end,{once:true});addEventListener('pointerdown',end,{once:true});},1500);},120);});}
W.kcPrintBox=printBox;

/* ═════════ 2. Corriger une feuille ═════════ */
async function canvasOf(f,max){const b=await createImageBitmap(f,{imageOrientation:'from-image'}).catch(()=>createImageBitmap(f)),k=Math.min(1,(max||2600)/Math.max(b.width,b.height)),c=D.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);return c;}
W.kcPaperScan=async function(files){
  await KNeed('exo');const K=X(),back=()=>(typeof navBack==='function'?navBack():showScreen('qcm-hub'));let S=null;
  const home=()=>{const L=Object.entries(sheets()).filter(x=>x[1]&&x[1].P).sort((a,b)=>b[1].at-a[1].at);
    const b=K.page({t:'Corriger une feuille',k:'Sur papier',back,body:`<p class="kxo-lead">Pose la feuille à plat, avec de la lumière, et cadre bien les quatre carrés noirs. Une photo par page.</p><div class="kxo-ph"><button type="button" class="kxo-add" data-add>${ic('photo_camera')}<b>Photographier ma feuille</b><small>Plusieurs pages d’un coup, c’est possible</small></button></div><div data-w></div>${L.length?`<h2 class="k176-sec kpr-t">Mes feuilles imprimées</h2><div class="kxo-hist">${L.slice(0,12).map(([id,x])=>`<button type="button" data-m="${id}">${ic(x.ok?'task_alt':'description')}<span><b translate="no">${esc(x.n)}</b><small>${W.KOMR.name(+id)} · ${pl(x.nq,'question')} · ${x.ok?'corrigée le '+day(x.ok):'imprimée le '+day(x.at)}</small></span></button>`).join('')}</div><p class="kxo-eng">Photo impossible ? Clique sur une feuille pour entrer tes réponses à la main.</p>`:`<p class="kxo-eng">${ic('info')}Pour imprimer un QCM : bouton « Réviser », puis « Sur papier ».</p>`}`});
    b.onclick=e=>{if(e.target.closest('[data-add]'))K.photo(go);const m=e.target.closest('[data-m]');if(m){S=fresh(+m.dataset.m);review();}};
    b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();go(e.dataTransfer.files);};return b;};
  const fresh=id=>({id,sh:sheets()[id],A:{},pg:new Set(),pic:{}});
  const go=async F=>{F=[...F].filter(f=>/^image\//.test(f.type||'')||/\.hei[cf]$/i.test(f.name||''));if(!F.length)return;
    const b=S?null:home(),w=(b||$('kxo-root')).querySelector('[data-w]')||(b||$('kxo-root')),known=sheets(),bad=[];let n=0;
    for(const f of F){if(b)w.innerHTML=`<p class="kxo-eng" role="status">Je lis la photo ${++n} sur ${F.length}…</p>`;await new Promise(r=>setTimeout(r,30));
      let c=null;try{c=await canvasOf(f);}catch(e){bad.push('Cette photo est illisible ici : enregistre-la en JPG.');continue;}
      const R=W.KOMR.find(c,k=>known[k.id]&&known[k.id].P[k.page])||W.KOMR.find(c);
      if(!R){bad.push('Je ne vois pas les quatre carrés noirs : reprends la photo, feuille entière et bien éclairée.');continue;}
      if(!known[R.id]||!known[R.id].P[R.page]){bad.push(`La feuille ${W.KOMR.name(R.id)} n’est pas sur cet appareil. Connecte-toi au même compte que sur celui qui l’a imprimée.`);continue;}
      if(S&&S.id!==R.id){bad.push(`Une photo vient d’une autre feuille (${W.KOMR.name(R.id)}) : corrige-la ensuite.`);continue;}
      if(!S)S=fresh(R.id);S.pg.add(R.page);
      S.sh.P[R.page].forEach(([qid,P])=>{const V=W.KOMR.read(R,P,16),p=W.KOMR.pick(V);S.A[qid]={i:p.i,sure:p.sure,V};
        /* petite image des cases, pour vérifier d'un coup d'œil */
        const y0=P[0][1]-6,y1=P[P.length-1][1]+22,cv=D.createElement('canvas');cv.width=44*2;cv.height=Math.min(400,(y1-y0)*2);const g=cv.getContext('2d'),I=g.createImageData(cv.width,cv.height),src=S._d&&S._c===c?S._d:(S._c=c,S._d=c.getContext('2d').getImageData(0,0,c.width,c.height).data);
        for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const q=R.map(P[0][0]-14+x/2,y0+y/2),u=Math.round(q[0]),v=Math.round(q[1]),o=(y*cv.width+x)*4,s=(v*c.width+u)*4;if(u<0||v<0||u>=c.width||v>=c.height)I.data[o+3]=255;else{I.data[o]=src[s];I.data[o+1]=src[s+1];I.data[o+2]=src[s+2];I.data[o+3]=255;}}g.putImageData(I,0,0);S.pic[qid]=cv.toDataURL('image/jpeg',.8);});
      S._d=S._c=null;}
    if(S)review(bad);else{const e=home().querySelector('[data-w]');e.innerHTML=[...new Set(bad)].map(t=>`<div class="kxo-fb ko">${ic('error')}<span>${esc(t)}</span></div>`).join('');}};
  const review=bad=>{const sh=S.sh,by=new Map(questions.map(q=>[q.id,q])),Q=[];sh.P.forEach((p,pi)=>p.forEach(z=>Q.push({id:z[0],p:pi,q:by.get(z[0])})));const has=S.pg.size,miss=sh.P.map((_,i)=>i).filter(i=>has&&!S.pg.has(i)),dou=Q.filter(x=>S.A[x.id]&&!S.A[x.id].sure).length;
    const b=K.page({t:'Tes réponses',k:sh.n,back:()=>{S=null;home();},body:`${(bad||[]).map(t=>`<div class="kxo-fb mi">${ic('warning')}<span>${esc(t)}</span></div>`).join('')}${miss.length?`<div class="kxo-fb mi">${ic('add_a_photo')}<span>Il manque ${miss.length>1?'les pages':'la page'} ${miss.map(i=>i+1).join(', ')}. Sans photo, ces questions ne sont pas comptées.</span><button type="button" class="btn btn-g" data-more>Ajouter la photo</button></div>`:''}
      <p class="kxo-lead">${dou?`${pl(dou,'réponse')} à vérifier, en orange. Touche une lettre pour corriger la lecture.`:has?'Tout est lu. Touche une lettre si une réponse est fausse.':'Touche la réponse que tu as cochée sur la feuille.'}</p>
      <div class="kpr-l" translate="no">${Q.map((x,i)=>{const a=S.A[x.id];if(has&&!S.pg.has(x.p))return '';return `<div class="kpr-r${a&&!a.sure?' q':''}" data-q="${esc(x.id)}">${S.pic[x.id]?`<img src="${S.pic[x.id]}" alt="">`:''}<span><b>${i+1}.</b> ${x.q?esc(strip(x.q.question)):'Question supprimée depuis'}</span><div>${x.q?x.q.answers.map((_,k)=>`<button type="button" data-k="${k}" aria-pressed="${!!a&&a.i===k}">${L8[k]}</button>`).join('')+`<button type="button" data-k="-1" aria-pressed="${!a||a.i<0}" title="Sans réponse">${ic('remove')}</button>`:''}</div></div>`;}).join('')}</div>
      <div class="kxo-row kpr-ex"><b>Barème</b><div class="kxo-seg"><button type="button" data-ex="0" aria-pressed="${!S.ex}">+1 par bonne réponse</button><button type="button" data-ex="1" aria-pressed="${!!S.ex}">Examen : +1, −0,33 par erreur</button></div></div><button type="button" class="btn btn-p kxo-go" data-go>${ic('check')}Voir ma note</button>`});
    if(S.ex==null&&sh.an){S.ex=1;review(bad);return;}
    b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;
      if(t.dataset.more!=null)K.photo(go);
      else if(t.dataset.ex){S.ex=+t.dataset.ex;b.querySelectorAll('[data-ex]').forEach(z=>z.setAttribute('aria-pressed',+z.dataset.ex===S.ex));}
      else if(t.dataset.k){const r=t.closest('[data-q]');S.A[r.dataset.q]=Object.assign(S.A[r.dataset.q]||{},{i:+t.dataset.k,sure:true});r.classList.remove('q');r.querySelectorAll('[data-k]').forEach(z=>z.setAttribute('aria-pressed',z===t));}
      else if(t.dataset.go!=null){if(sh.ok&&!(await kcConfirm(`Cette feuille a déjà été comptée le ${day(sh.ok)}. La compter encore ?`,{ok:'Compter encore'})))return;mark(Q.filter(x=>x.q&&(!has||S.pg.has(x.p))));}};};
  const mark=Q=>{if(!Q.length)return;const qs=Q.map(x=>x.q);if(!Q.some(x=>S.A[x.id]&&S.A[x.id].i>=0)){say('Aucune réponse cochée','err');return;}
    session={qs,cur:qs.length-1,correct:0,answers:[],mode:S.sh.n+' (sur papier)',isFlash:false,isRetry:false,isHard:false,isSurvival:false,isAnnales:!!S.ex};
    Q.forEach(x=>{const i=S.A[x.id]?S.A[x.id].i:-1,ok=i>=0&&i===x.q.correct,a={q:x.q,chosenIdx:i,correct:ok,skipped:i<0,timeSpent:0,_shown:true};if(ok)session.correct++;session.answers.push(a);if(i>=0){try{kcCountAnswer(a);}catch(e){}try{recordAnswer(x.q.id,ok,0);}catch(e){}}});
    const nA=session.answers.filter(a=>!a.skipped).length;try{updStreak();}catch(e){}saveAll();try{calculateAndSaveStats(session);}catch(e){console.warn('[papier]',e);}
    try{pushSessionHistory({v:2,date:_dayKey(new Date()),correct:session.correct,total:nA,blank:qs.length-nA,mode:session.mode,duration:0,kind:S.sh.an?'a':'q'});}catch(e){}
    const Z=sheets();if(Z[S.id]){Z[S.id].ok=Date.now();put('kp_papiers',Z);}
    K.clean();rBack=S.sh.an?'annales-hub':'qcm-hub';try{setAnnalesMode(!!S.ex);}catch(e){}showResults(0);session=null;showScreen('results');};
  home();if(files&&files.length)go(files);
};

W._kcPrint=printBox;   /* v216 : aussi pour kc-cours-ia.js */

/* ═════════ 3. Annale propre ═════════ */
const MD=`Tu recopies un sujet d'examen photographié, pour en faire un document propre. Recopie TOUT le texte imprimé, mot pour mot, dans sa langue, sans rien résoudre, sans rien ajouter. Ignore l'écriture au stylo, les ratures, les coches, le nom de l'étudiant.
Format Markdown simple :
- « # » pour le titre du sujet (première page seulement), « ## Exercice 1 (5 points) » pour chaque exercice ou partie ;
- chaque question sur sa ligne, avec son numéro d'origine : « 1. … », « 2. … » ;
- QCM : chaque réponse sur sa ligne : « a) … », « b) … » ;
- formules en LaTeX entre $…$ ; tableaux en Markdown ;
- un schéma ou une image : écris [Schéma : ce qu'il montre en une phrase] ;
- un mot illisible : [illisible].
Réponds uniquement avec le texte recopié.`;
W.kcPropre=async function(imgs,nom){
  await Promise.all([KNeed('exo'),KNeed('pdf')]);const K=X(),back=()=>{showScreen('annales-hub');},b=K.page({t:'Annale propre',k:'Je retape ton sujet',back});const set=K.waiting(b,'Je recopie le sujet…',pl(imgs.length,'page'));let T=[];
  try{for(let i=0;i<imgs.length;i++){set(`Page ${i+1} sur ${imgs.length}`);T.push(await K.ai({system:MD+(T.length?'\n\nFin de la page précédente, pour garder la suite :\n'+T[T.length-1].slice(-400):''),text:`Page ${i+1} sur ${imgs.length}.`,img:imgs[i],slow:1,max:7000,note:set}));}}
  catch(e){if(!b.isConnected)return;if(e.name==='AbortError')return back();
    try{T=[await new Promise((ok,ko)=>K.relayIt({title:'Annale propre',system:MD,text:'Voici les photos du sujet, dans l’ordre.',img:imgs,imgNote:'tes photos, dans l’ordre',raw:1},null,ok,ko))];}catch(x){return back();}}
  const txt=T.join('\n\n').replace(/^```\w*\n?|```\s*$/gm,'').trim();if(!b.isConnected)return;
  if(txt.length<40){say('Le texte n’a pas pu être lu sur ces photos','err');return back();}
  proofread(txt,nom,back);
};
/* relire avant de ranger : l'IA peut se tromper en recopiant */
function proofread(txt,nom,back,o){o=o||{};const K=X(),b=K.page({t:o.t||'Relis avant de ranger',k:nom,back,guard:()=>!ok,ask:'Quitter sans garder ce sujet ?',body:`<p class="kxo-lead">${o.lead||'Compare avec tes photos : un chiffre ou un mot a pu être mal recopié. Tu peux tout corriger ici.'}</p><div class="kpr-ed"><textarea class="fi" spellcheck="false" translate="no" aria-label="Texte du sujet"></textarea><div class="kxo-card" translate="no" data-v></div></div><div class="kxo-acts"><button type="button" class="btn btn-p" data-ok>${ic('check')}Ranger dans « Sujets »</button><button type="button" class="btn btn-g" data-pr>${ic('print')}Imprimer ou enregistrer en PDF</button></div>`});let ok=false,t=0;
  const ta=b.querySelector('textarea'),v=b.querySelector('[data-v]');ta.value=txt;const draw=()=>{v.innerHTML=mdHTML(ta.value);K.math(v);};draw();ta.oninput=()=>{clearTimeout(t);t=setTimeout(draw,350);};
  b.onclick=async e=>{if(e.target.closest('[data-ok]')){ok=true;try{await KNeed('pdf');const doc=await W.KSR.load([new File([ta.value],(nom||'Sujet')+'.md',{type:'text/markdown'})],()=>{}),id=await W.KSUJ.create([doc],nom);if(o.dir&&W.kcAhDirs)try{o.dir(id);}catch(x){}W.KSUJ.open(id);}catch(x){ok=false;console.error('[papier]',x);say('Impossible : '+(x.message||x),'err');}}
    if(e.target.closest('[data-pr]')){const p=D.createElement('div');p.id='kpr-print';p.className='doc';p.dataset.t=nom;p.innerHTML='<article>'+v.innerHTML+'</article>';D.body.appendChild(p);printBox(p);}};}
function mdHTML(t){const o=[];let tb=null;const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|\s)\*([^*\s][^*]*)\*(?=\s|$|[.,;])/g,'$1<i>$2</i>');
  String(t).split('\n').forEach(l=>{if(/^\s*\|.*\|\s*$/.test(l)){if(/^[\s|:-]+$/.test(l))return;(tb=tb||[]).push(l.trim().slice(1,-1).split('|').map(c=>inl(c.trim())));return;}if(tb){o.push('<table>'+tb.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>');tb=null;}
    let m;if(!l.trim())return;if(m=l.match(/^(#{1,4})\s+(.*)/))o.push(`<h${m[1].length+1}>${inl(m[2])}</h${m[1].length+1}>`);else if(m=l.match(/^\s*([a-hA-H])[).]\s+(.*)/))o.push(`<p class="a"><b>${m[1]})</b> ${inl(m[2])}</p>`);else o.push(`<p>${inl(l)}</p>`);});
  if(tb)o.push('<table>'+tb.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>');return o.join('');}

/* ═════════ 4. Ma copie rendue ═════════ */
const TY={cours:['menu_book','Cours pas su','#E5484D'],consigne:['rule','Consigne mal lue','#D98A1F'],calcul:['calculate','Calcul','#2B5CFF'],methode:['route','Méthode','#8B5CF6'],redaction:['edit_note','Rédaction','#0D9488'],temps:['timer','Pas eu le temps','#64748B']};
const copies=()=>Object.values(J('kp_copies',{})).filter(x=>x&&x.id).sort((a,b)=>b.at-a.at);
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)?n:null;},f1=n=>(Math.round(n*100)/100).toLocaleString('fr-FR');
const lostBy=L=>{const o={};L.forEach(c=>c.p.forEach(x=>{o[x.k]=(o[x.k]||0)+(x.pts||.5);}));return Object.entries(o).sort((a,b)=>b[1]-a[1]);};
const bars=L=>{const T=L.reduce((s,x)=>s+x[1],0)||1;return `<div class="kpr-bar" aria-hidden="true">${L.map(x=>`<i style="flex:${x[1]};background:${TY[x[0]][2]}"></i>`).join('')}</div><ul class="kpr-ty">${L.map(x=>`<li><i style="background:${TY[x[0]][2]}"></i>${TY[x[0]][1]}<b>${Math.round(x[1]/T*100)} %</b></li>`).join('')}</ul>`;};
W.kcCopie=async function(){
  await KNeed('exo');const K=X(),back=()=>showScreen('annales-hub'),F=folders.filter(f=>!f.isAnnale&&!(typeof archivedFolders!=='undefined'&&archivedFolders[f.id]));
  let HAND=0,VAL={f:'',n:''};
  const start=()=>{VAL={f:'',n:''};K.setup({k:'copie',t:'Ma copie rendue',kick:'Annales',back,photo:1,modes:['photo'],nolv:1,goT:'Trouver où partent mes points',lead:'Photographie ta copie corrigée, notes et remarques du prof visibles. Tu verras à quoi tu perds tes points, et quoi revoir avant le prochain examen.',start:c=>run(Object.assign(c,{_f:VAL.f,_n:VAL.n}))});
    const b=$('kxo-root').querySelector('.kxo-set'),L=copies();
    b.querySelector('[data-src]').insertAdjacentHTML('afterend',`<div class="kxo-card kpr-inf"><label>Matière<select class="fi" data-c="fid"><option value="">À deviner</option>${F.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}</select></label><label>Ma note, si elle n’est pas sur la photo<input class="fi" data-c="note" placeholder="Ex. : 11,5/20"></label></div>`);
    b.querySelector('.kxo-go').insertAdjacentHTML('afterend',`<button type="button" class="btn btn-g kxo-go kpr-alt" data-hand>${ic('content_copy')}Avec Claude, Gemini ou ChatGPT</button>`);
    b.querySelector('.kpr-inf').oninput=e=>{e.stopPropagation();if(e.target.dataset.c==='fid')VAL.f=e.target.value;else VAL.n=e.target.value.trim();};
    b.querySelector('[data-hand]').onclick=()=>{HAND=1;b.querySelector('[data-go]').click();HAND=0;};
    if(L.length){const T=lostBy(L.slice(0,6));$('kxo-root').querySelector('.kxo-b').insertAdjacentHTML('beforeend',`<section class="kxo-sec kpr-t"><h2 class="k176-sec">Mes copies</h2>${L.length>1&&T.length?`<div class="kxo-card"><h3>Sur tes ${Math.min(6,L.length)} dernières copies</h3>${bars(T)}</div>`:''}<div class="kxo-hist">${L.map(x=>`<button type="button" data-cp="${x.id}">${ic('assignment_turned_in')}<span><b translate="no">${esc(x.t)}</b><small>${day(x.at)}${x.p.length?' · '+TY[(lostBy([x])[0]||['cours'])[0]][1].toLowerCase():''}</small></span><em>${x.n!=null?f1(x.n)+'/'+x.sur:''}</em></button>`).join('')}</div></section>`);
      $('kxo-root').querySelectorAll('[data-cp]').forEach(z=>z.onclick=()=>show(J('kp_copies',{})[z.dataset.cp]));}};
  const run=async c=>{const hand=HAND,fid=c._f,nt=c._n;const b=K.page({t:'Ma copie rendue',k:'Annales',back:()=>W.kcCopie()});if(!hand)K.waiting(b,'Je lis ta copie…','Les remarques du prof d’abord.');else b.innerHTML=K.wait('J’attends ta réponse collée…','').replace(/<button.*?<\/button>/,'');
    const C=courses.filter(x=>fid?x.folderId===fid:F.some(f=>f.id===x.folderId)).slice(0,150),names=C.map((x,i)=>i+':'+((folders.find(f=>f.id===x.folderId)||{}).name||'')+' / '+x.name+(x.name.length<16?(z=>z?' (ex. : '+strip(z.question).slice(0,70)+')':'')(questions.find(q=>q.courseId===x.id)):'')).join('\n');
    const sys=`Tu analyses la copie CORRIGÉE d'un étudiant (${K.PF()}). Lis les annotations du professeur, les points par question et les ratures. Pour CHAQUE perte de points, dis de quel type elle vient :
cours = notion pas sue · consigne = question mal lue, partie oubliée, hors sujet · calcul = erreur de calcul, d'unité, d'inattention · methode = bonne connaissance, mauvaise démarche · redaction = réponse trop vague, mal justifiée, mal présentée · temps = fin de copie vide ou bâclée.
N'invente pas : si une annotation est illisible ou si tu ne sais pas pourquoi les points sont perdus, écris-le dans "doute". "pts" = points perdus (nombre), 0 si la copie ne le dit pas.
"th" = numéro du thème de la liste qui correspond le mieux, ou -1.
"carte" : seulement si type = cours : une question et sa réponse, courte et exacte, pour ne plus rater ce point.
THÈMES DE L'ÉTUDIANT\n${names||'(aucun)'}
${K.JS}\n{"titre":"matière ou nom du devoir","note":11.5,"sur":20,"pertes":[{"q":"Q3 ou exercice 2","pts":1.5,"type":"cours","quoi":"ce qui n'allait pas","faire":"quoi faire la prochaine fois, une phrase concrète","th":4,"carte":{"r":"…","v":"…"}}],"bien":["…"],"priorite":"la seule chose à changer avant le prochain examen","doute":["…"]}`;
    try{const v=await K.json({title:'Ma copie rendue',system:sys,text:'Voici ma copie corrigée.'+(nt?' Ma note : '+nt+'.':''),img:c.imgs,imgNote:'les photos de ta copie',slow:1,max:5000,hand,ok:x=>Array.isArray(x.pertes)});
      const m=String(nt||'').match(/([\d.,]+)\s*(?:\/\s*(\d+))?/),n=m?num(m[1]):num(v.note),id='cp'+Date.now().toString(36),P=v.pertes.slice(0,40).map(x=>{const co=C[+x.th];return {q:String(x.q||'').slice(0,60),pts:Math.max(0,Math.min(20,num(x.pts)||0)),k:TY[x.type]?x.type:'cours',w:String(x.quoi||'').slice(0,300),f:String(x.faire||'').slice(0,300),c:co?co.id:'',r:x.carte&&x.carte.r&&x.carte.v?{r:String(x.carte.r).slice(0,300),v:String(x.carte.v).slice(0,600)}:null};});
      const cf=P.map(x=>x.c&&(C.find(y=>y.id===x.c)||{}).folderId).filter(Boolean),fg=fid||cf.sort((a,b)=>cf.filter(z=>z===b).length-cf.filter(z=>z===a).length)[0]||'';
      const x={id,at:Date.now(),updated:Date.now(),t:String(v.titre||(folders.find(f=>f.id===fg)||{}).name||'Copie').slice(0,80),fid:fg,n,sur:m&&m[2]?+m[2]:num(v.sur)||20,p:P,ok:(v.bien||[]).slice(0,6).map(String),pr:String(v.priorite||''),d:(v.doute||[]).slice(0,5).map(String)};
      const o=J('kp_copies',{});o[id]=x;put('kp_copies',o);show(x,1);
    }catch(e){if(!b.isConnected)return;if(e.name!=='AbortError')say('Lecture impossible : '+e.message,'err');W.kcCopie();}};
  const show=(x,fr)=>{const T=lostBy([x]),Cs=[...new Set(x.p.map(y=>y.c).filter(id=>id&&courses.some(c=>c.id===id)))],cards=x.p.filter(y=>y.r),nx=typeof partielGroups!=='undefined'&&x.fid?partielGroups.filter(g=>(g.folderIds||[]).includes(x.fid)&&g.date&&g.date>=_dayKey(new Date())).sort((a,b)=>a.date<b.date?-1:1)[0]:null;
    const ln=y=>{const co=courses.find(c=>c.id===y.c);return `<li><span class="kpr-k2" style="--c:${TY[y.k][2]}">${ic(TY[y.k][0])}${TY[y.k][1]}</span><div><b>${esc(y.q)}${y.pts?` · ${f1(y.pts)} point${y.pts>=2?'s':''} perdu${y.pts>=2?'s':''}`:''}</b><p>${esc(y.w)}</p>${y.f?`<p class="f">${esc(y.f)}</p>`:''}${co?`<small>${ic('menu_book')}${esc(co.name)}</small>`:''}</div></li>`;};
    const b=K.page({t:x.t,k:'Ma copie rendue',back:()=>W.kcCopie(),btns:`<button type="button" class="btn btn-g" data-rm aria-label="Supprimer cette copie">${ic('delete')}</button>`,body:`<div class="kxo-end">${x.n!=null?`<div class="kxo-score ${x.n/x.sur>=.6?'hi':x.n/x.sur>=.45?'mi':'lo'}"><strong>${f1(x.n)}</strong><span>/${x.sur}</span></div>`:''}<div><p translate="no">${esc(x.pr||'')}</p></div></div>
      ${T.length?`<div class="kxo-card"><h3>Où partent tes points</h3>${bars(T)}</div>`:''}
      ${Cs.length||cards.length?`<div class="kxo-card kpr-nx"><h3>${ic('event_upcoming')}Pour ${nx?'l’examen du '+day(nx.date+'T12:00'):'le prochain examen'}</h3><div class="kxo-acts">${Cs.length?`<button type="button" class="btn btn-p" data-a="qcm">${ic('play_arrow')}QCM sur ${Cs.length>1?'ces '+Cs.length+' thèmes':'ce thème'}</button><button type="button" class="btn btn-g" data-a="plan">${ic('event_repeat')}Les revoir plus tôt dans mon planning</button>`:''}${cards.length?`<button type="button" class="btn btn-g" data-a="fc">${ic('style')}${pl(cards.length,'flashcard')} sur mes erreurs</button>`:''}<button type="button" class="btn btn-g" data-a="exo">${ic('exercise')}M’exercer dessus</button></div></div>`:''}
      ${x.p.length?`<h2 class="k176-sec kpr-t">Point par point</h2><ul class="kpr-pt" translate="no">${x.p.slice().sort((a,b)=>b.pts-a.pts).map(ln).join('')}</ul>`:''}
      ${x.ok.length?`<section class="kxo-gr ok"><h3>${ic('check_circle')}À garder</h3><ul translate="no">${x.ok.map(z=>`<li>${esc(z)}</li>`).join('')}</ul></section>`:''}${x.d.length?`<section class="kxo-gr mi"><h3>${ic('help')}Pas sûr d’avoir bien lu</h3><ul translate="no">${x.d.map(z=>`<li>${esc(z)}</li>`).join('')}</ul></section>`:''}`});
    $('kxo-root').querySelector('[data-rm]').onclick=async()=>{if(!(await kcConfirm('Supprimer l’analyse de cette copie ?',{ok:'Supprimer',danger:true})))return;const o=J('kp_copies',{});delete o[x.id];put('kp_copies',o);W.kcCopie();};
    b.onclick=e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;
      if(a==='qcm'){const qs=questions.filter(q=>Cs.includes(q.courseId)&&!(typeof isBoycotted==='function'&&isBoycotted(q.id)));if(!qs.length){say('Ces thèmes n’ont pas encore de questions','err');return;}W._blockQs=qs;W._blockTopic='Ma copie : '+x.t;W._blockMode='matiere';W._blockIsAnnales=false;$('blocks-topic').textContent=x.t;_initBlocksModal(qs.length);openModal('modal-blocks');}
      else if(a==='plan'){W.kcPlanWeak(Cs);t.disabled=true;say(`${pl(Cs.length,'thème')} : à revoir plus tôt`);}
      else if(a==='fc'){try{W.KIA.addCards(cards.map(y=>y.r),'__new','Erreurs : '+x.t);t.disabled=true;say(pl(cards.length,'flashcard')+' ajoutée'+(cards.length>1?'s':''));}catch(z){say(z.message,'err');}}
      else W.kcExo('',{topic:(x.p.find(y=>y.k==='cours')||x.p[0]||{w:x.t}).w.slice(0,120),cid:Cs[0]||''});};};
  start();
};

/* ═════════ 5. L'examen qui n'existe pas encore ═════════ */
const NEG=/\b(sauf|except[eé]|incorrecte?|fausse?|inexacte?|ne\s+\S+\s+pas|no es|falsa|incorrecta|excepto|not|except|false)\b/i,ALL=/\b(toutes? les|aucune|ninguna|todas|son (?:ciertas|correctas)|both|none|all of|a et b|a y b)\b/i;
function study(Q){const n=Q.length,by={};Q.forEach(q=>{const c=courses.find(x=>x.id===q.courseId);const k=c?c.name:'';by[k]=(by[k]||0)+1;});
  const no={};Q.forEach(q=>{no[q.answers.length]=(no[q.answers.length]||0)+1;});const len=Math.round(Q.reduce((s,q)=>s+strip(q.question).length,0)/n);
  return {n,th:Object.entries(by).sort((a,b)=>b[1]-a[1]),opt:+Object.entries(no).sort((a,b)=>b[1]-a[1])[0][0],neg:Math.round(Q.filter(q=>NEG.test(strip(q.question))).length/n*100),all:Math.round(Q.filter(q=>q.answers.some(a=>ALL.test(strip(a)))).length/n*100),cas:Math.round(Q.filter(q=>/\b(patiente?|ans\b|años|paciente|year-old|présente)/i.test(strip(q.question))).length/n*100),len};}
const toks=t=>new Set(strip(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>3));
const simi=(a,b)=>{let i=0;a.forEach(w=>{if(b.has(w))i++;});return i/(a.size+b.size-i||1);};
W.kcInedit=async function(fid){
  await Promise.all([KNeed('exo'),KNeed('pdf')]);const K=X(),back=()=>showScreen('annales-hub');
  const A=folders.filter(f=>f.isAnnale&&!f.inedit).map(f=>({f,q:questions.filter(q=>{const c=courses.find(x=>x.id===q.courseId);return c&&c.folderId===f.id&&(q.answers||[]).length>1&&q.correct>=0;})})).filter(x=>x.q.length>4),SJ=(W.KSUJ?W.KSUJ.items():[]);
  if(!A.length&&!SJ.length){const b=K.page({t:'L’examen qui n’existe pas encore',k:'Annales',back,body:`<div class="kxo-card"><h3>${ic('history_edu')}Il faut au moins une annale</h3><p class="kxo-lead">Le nouveau sujet copie la façon de poser les questions de tes vrais examens. Importe d’abord une annale ou un sujet.</p><button type="button" class="btn btn-p" data-i>Importer une annale</button></div>`});b.querySelector('[data-i]').onclick=()=>annaleImportOpen();return;}
  const S={on:new Set(fid?[fid]:A.length?[A[0].f.id]:[]),sj:new Set(A.length?[]:[SJ[0].id]),n:20,d:'same',t:A.length?'qcm':'suj'};
  const seg=(k,L)=>`<div class="kxo-seg">${L.map(x=>`<button type="button" data-f="${k}" data-v="${x[0]}" aria-pressed="${String(S[k])===String(x[0])}">${x[1]}</button>`).join('')}</div>`;
  const pool=()=>[].concat(...A.filter(x=>S.on.has(x.f.id)).map(x=>x.q));
  const draw=()=>{const Q=pool(),s=Q.length?study(Q):null,b=K.page({top:false,t:'L’examen qui n’existe pas encore',k:'Annales',back,body:`<div class="kxo-set"><p class="kxo-lead">Un sujet tout neuf, dans le style de tes profs. C’est un entraînement, pas une prédiction.</p>
    <div class="kxo-card">${A.length&&SJ.length?seg('t',[['qcm','Un QCM'],['suj','Un sujet à rédiger']]):''}<div class="kpr-ch" translate="no">${(S.t==='qcm'?A.map(x=>[x.f.id,x.f.name,pl(x.q.length,'question'),S.on.has(x.f.id)]):SJ.map(x=>[x.id,x.name,pl(x.n,'question'),S.sj.has(x.id)])).map(x=>`<button type="button" data-on="${esc(x[0])}" aria-pressed="${x[3]}">${ic(x[3]?'check_box':'check_box_outline_blank')}<span><b>${esc(x[1])}</b><small>${x[2]}</small></span></button>`).join('')}</div></div>
    ${S.t==='qcm'&&s?`<div class="kxo-card"><h3>${ic('query_stats')}Ce que tes annales montrent</h3><ul class="kpr-st"><li><b>${s.opt}</b> réponses par question</li><li><b>${s.neg} %</b> de questions « laquelle est fausse »</li><li><b>${s.cas} %</b> de cas concrets</li><li><b>${s.all} %</b> avec « toutes » ou « aucune »</li></ul>${s.th.length>1?`<p class="kxo-lead" translate="no">Le plus souvent : ${s.th.slice(0,4).map(x=>esc(x[0])+' ('+Math.round(x[1]/s.n*100)+' %)').join(', ')}.</p>`:''}</div>`:''}
    <div class="kxo-card">${S.t==='qcm'?`<div class="kxo-row"><b>Questions</b>${seg('n',[[10,'10'],[20,'20'],[30,'30'],[50,'50']])}</div>`:''}<div class="kxo-row"><b>Difficulté</b>${seg('d',[['same','Comme mes annales'],['up','Un peu plus dur']])}</div></div>
    <button type="button" class="btn btn-p kxo-go" data-hand>${ic('content_copy')}Le créer avec Claude ou Gemini</button><button type="button" class="btn btn-g kxo-go kpr-alt" data-ia>Avec l’IA du site</button><p class="kxo-eng">La demande est prête : le site l’écrit, ouvre l’IA que tu choisis, et tu colles la réponse ici.</p></div>`});
    b.onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.f){S[t.dataset.f]=/^\d+$/.test(t.dataset.v)?+t.dataset.v:t.dataset.v;draw();}
      else if(t.dataset.on){const s2=S.t==='qcm'?S.on:S.sj;s2.has(t.dataset.on)?s2.delete(t.dataset.on):s2.add(t.dataset.on);draw();}
      else if(t.dataset.hand!=null)run(1);else if(t.dataset.ia!=null)run(0);};};
  const run=async hand=>{if(!(S.t==='qcm'?S.on:S.sj).size){say('Choisis au moins une annale','err');return;}
    const gem=K.engine()==='gemini',cap=hand?48000:gem?60000:5500;
    if(S.t==='suj')return runSuj(hand,cap);
    const Q=pool(),s=study(Q),nm=[...S.on].map(id=>(folders.find(f=>f.id===id)||{}).name).join(', ').slice(0,80);let ex='';for(const q of K.shuf(Q)){const c=courses.find(x=>x.id===q.courseId),t=`[${c?c.name:''}] ${strip(q.question)}\n${q.answers.map((a,i)=>(i===q.correct?'*':'')+L8[i]+') '+strip(a)).join('\n')}\n\n`;if(ex.length+t.length>cap)break;ex+=t;}
    const n=hand||gem?S.n:Math.min(S.n,10),sys=`Tu es le professeur qui écrit cet examen. Étudie les annales ci-dessous, puis écris un examen ENTIÈREMENT NOUVEAU de ${n} questions, comme si c'était la prochaine session.
CE QUE LES ANNALES MONTRENT (${s.n} questions)
- Thèmes, avec leur poids à respecter : ${s.th.slice(0,30).map(x=>`${x[0]||'général'} ${Math.round(x[1]/s.n*100)} %`).join(' ; ')}
- ${s.opt} réponses par question, une seule juste. Questions négatives (« laquelle est fausse », « sauf ») : ${s.neg} %. Cas concrets : ${s.cas} %. Réponses du type « toutes » ou « aucune » : ${s.all} %. Énoncé moyen : ${s.len} signes.
RÈGLES
- Même langue, même vocabulaire, même façon de tendre des pièges : regarde comment les mauvaises réponses sont construites et fais pareil.
- Aucune question copiée ou seulement reformulée : prends un autre angle, une autre valeur, un autre cas du même thème.
- Reste dans ce que ces annales supposent connu. Vérifie chaque bonne réponse ; si tu n'es pas sûr, change de question.
- Mets la bonne réponse à des places variées.${S.d==='up'?'\n- Un peu plus difficile que les annales : mauvaises réponses plus proches, plus de cas à raisonner.':''}
${K.JS}
{"q":[{"th":"nom exact du thème","q":"énoncé","a":["réponse A","réponse B"],"c":0,"e":"pourquoi, une ou deux phrases"}]}
« c » = place de la bonne réponse, 0 pour la première. Dans les annales, elle est marquée *.

ANNALES
${ex}`;
    const b=K.page({t:'L’examen qui n’existe pas encore',k:'Annales',back:draw});if(hand)b.innerHTML=K.wait('J’attends la réponse collée…','').replace(/<button.*?<\/button>/,'');else K.waiting(b,'J’écris le sujet…',n<S.n?`${n} questions à la fois avec l’IA sans clé.`:'');
    try{const v=await K.json({title:'L’examen qui n’existe pas encore',system:sys,text:`Écris les ${n} questions.`,slow:1,max:hand?0:9000,hand,ok:x=>Array.isArray(x.q)&&x.q.length});
      const old=Q.map(q=>toks(q.question+' '+strip(q.answers[q.correct]))),seen=[];let cp=0,ko=0;const G=[];v.q.forEach(x=>{const a=(x.a||[]).map(z=>strip(z).replace(/^\s*[A-Ha-h][).]\s+/,'')).filter(Boolean);if(!x.q||a.length<2||a.length>8||!(x.c>=0&&x.c<a.length)||new Set(a).size<a.length){ko++;return;}const t=toks(x.q+' '+a[x.c]);if(old.some(z=>simi(t,z)>.8)||seen.some(z=>simi(t,z)>.8)){cp++;return;}seen.push(t);G.push({th:String(x.th||'').trim(),q:String(x.q).trim(),a,c:+x.c,e:String(x.e||'')});});
      if(!G.length)throw new Error('toutes les questions étaient copiées de tes annales ou incomplètes');
      const f={id:newId2(),name:`Inédit · ${nm} · ${day(Date.now())}`.slice(0,110),color:'#8B5CF6',icon:'📄',isAnnale:true,inedit:1};folders.push(f);const M=new Map(),mk=[];G.forEach(x=>{const k=x.th||'Sujet inédit';if(!M.has(k)){const c={id:newId2(),folderId:f.id,subFolderId:null,name:k.slice(0,100)};courses.push(c);M.set(k,c);}mk.push({id:newId2(),courseId:M.get(k).id,question:x.q,answers:x.a,correct:x.c,expl:x.e});});questions.push(...mk);saveAll();
      const e=K.page({t:'Ton sujet inédit est prêt',k:'Annales',back,body:`<div class="kxo-card"><p class="kxo-lead">${pl(G.length,'question neuve','questions neuves')}, rangées dans Annales sous « <span translate="no">${esc(f.name)}</span> ». Écrites par une IA : si une réponse te semble fausse, vérifie-la dans ton cours.</p>${cp||ko?`<p class="kxo-eng">${ic('filter_alt')}${[cp?pl(cp,'question')+' trop proche'+(cp>1?'s':'')+' de tes annales':'',ko?pl(ko,'question incomplète','questions incomplètes'):''].filter(Boolean).join(' et ')} : écartée${cp+ko>1?'s':''}.</p>`:''}<div class="kxo-acts"><button type="button" class="btn btn-p" data-g="ex">${ic('timer')}Le passer en conditions d’examen</button><button type="button" class="btn btn-g" data-g="tr">Entraînement</button><button type="button" class="btn btn-g" data-g="pa">${ic('print')}Sur papier</button></div></div>`});
      e.onclick=z=>{const g=z.target.closest('[data-g]');if(!g)return;if(g.dataset.g==='pa'){W.kcPaper(mk,f.name,{an:1});return;}rBack='annales-hub';launchS(mk.slice(),f.name,false,false,false,false,g.dataset.g==='ex');};
    }catch(e){if(!b.isConnected)return;if(e.name!=='AbortError')say('Impossible : '+e.message,'err');draw();}};
  const runSuj=async(hand,cap)=>{let T='';const N=[];for(const id of S.sj)try{const r=await W.KSUJ.rec(id);N.push(r.name);T+=`\n=== ${r.name} ===\n`+r.docs.map(d=>(d.lines||[]).map(l=>l.t).join('\n')).join('\n');}catch(e){say(e.message,'err');}
    if(T.length<200){say('Ces sujets n’ont pas de texte lisible','err');return;}const nm=N.join(', ').slice(0,70);
    const o={title:'L’examen qui n’existe pas encore',raw:1,system:`Tu es le professeur qui écrit cet examen. Étudie les sujets ci-dessous : plan, longueur, barème, façon de poser les questions, enchaînement, pièges. Puis écris un sujet ENTIÈREMENT NOUVEAU dans le même style : autres données, autres textes, autres situations, mêmes compétences. Ne copie aucune question.${S.d==='up'?' Rends-le un peu plus difficile.':''}
Vérifie que chaque question a une réponse et que les nombres donnent un résultat propre.
Format Markdown : « # » le titre, « ## Exercice 1 (5 points) » pour chaque exercice, chaque question sur sa ligne avec son numéro (« 1. … »), formules en LaTeX entre $…$. Puis une dernière partie « # Corrigé » avec « ## Exercice 1 », et la réponse complète à chaque question, numérotée pareil. Même langue que les sujets. Aucun texte avant ni après.

SUJETS
${T.slice(0,cap)}`,text:'Écris le nouveau sujet.',slow:1,max:9000};
    const b=K.page({t:'L’examen qui n’existe pas encore',k:'Annales',back:draw});if(hand)b.innerHTML=K.wait('J’attends la réponse collée…','').replace(/<button.*?<\/button>/,'');else K.waiting(b,'J’écris le sujet…','');
    try{const t=hand?await new Promise((ok,ko)=>K.relayIt(o,null,ok,ko)):await K.ai(o);if(!b.isConnected)return;proofread(String(t).replace(/^```\w*\n?|```\s*$/gm,'').trim(),`Inédit · ${nm}`,draw,{t:'Ton sujet inédit',lead:'Écrit par une IA dans le style de tes sujets. Une fois rangé, le corrigé reste caché jusqu’à ce que tu aies répondu.'});}catch(e){if(!b.isConnected)return;if(e.name!=='AbortError')say('Impossible : '+e.message,'err');draw();}};
  draw();
};
const newId2=()=>typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,8);
})();
