/* ═══════════════════════════════════════════════════════════════════════════
   kc-photos.js — v209 (26 déc. 2026)
   1. kcPhotosOpen(fichiers, {use:fn}) : photos d'une annale (appareil photo ou images) → ordre, rotation, effet scanner
      → « Garder en PDF » (onglet Mes PDF) ou « En faire des questions » (import d'annale, qui lit le texte des images).
      use = la fenêtre « Relier un cours aux annales » veut seulement le PDF.
   2. kcAnnPick(bouton) / kcCrsPick(bouton) : choisir une annale / un cours déjà sur le site → File.
      Annale faite seulement de questions (le PDF d'origine n'est pas gardé) : un PDF propre est fabriqué ;
      file.kcQ = les questions exactes, file.kcF = le dossier (relié après coup par kcAnnTie).
   Utilise window._k98 (kc-mes-pdf.js : shell, wait, make…), window._k96.pdfLib.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
const D=document,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const K=()=>window._k98,notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const isImg=f=>f&&(/^image\//.test(f.type||'')||/\.(heic|heif)$/i.test(f.name||''));
window.kcIsPhoto=isImg;
const pl=(n,w)=>n+' '+w+(n>1?'s':'');

/* ═════════ 1. Photos ═════════ */
function choose(cb){const i=D.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.onchange=()=>cb([...i.files].filter(isImg));i.click();}
/* photo tournée, réduite et, au choix, « scannée » : le fond gris de la feuille devient blanc, les couleurs du surligneur restent */
function paper(x,max,scan){
  const b=x.bm,k=Math.min(1,max/Math.max(b.width,b.height)),w=Math.round(b.width*k),h=Math.round(b.height*k),t=((x.rot%360)+360)%360,sw=t%180!==0;
  const c=D.createElement('canvas');c.width=sw?h:w;c.height=sw?w:h;const g=c.getContext('2d',{willReadFrequently:!!scan});
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.translate(c.width/2,c.height/2);g.rotate(t*Math.PI/180);g.drawImage(b,-w/2,-h/2,w,h);g.setTransform(1,0,0,1,0,0);
  if(scan){
    /* éclairage de la feuille : le plus clair de chaque petit carré, puis adouci */
    const n=48,W=n,H=Math.max(8,Math.round(n*c.height/c.width)),im=g.getImageData(0,0,c.width,c.height),d=im.data,L=new Float32Array(W*H);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const V=[];for(let a=0;a<8;a++)for(let e=0;e<8;e++){const px=Math.min(c.width-1,Math.floor((i+(e+.5)/8)*c.width/W)),py=Math.min(c.height-1,Math.floor((j+(a+.5)/8)*c.height/H)),o=(py*c.width+px)*4;V.push(Math.max(d[o],d[o+1],d[o+2]));}V.sort((a,b)=>a-b);L[j*W+i]=V[52];}
    const S=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){let s=0,m=0;for(let a=-2;a<3;a++)for(let e=-2;e<3;e++){const q=j+a,p=i+e;if(q<0||p<0||q>=H||p>=W)continue;s+=L[q*W+p];m++;}S[j*W+i]=Math.max(70,s/m);}
    for(let y=0;y<c.height;y++){const fy=Math.min(H-1.001,Math.max(0,(y+.5)*H/c.height-.5)),j=fy|0,v=fy-j;
      for(let X=0;X<c.width;X++){const fx=Math.min(W-1.001,Math.max(0,(X+.5)*W/c.width-.5)),i=fx|0,u=fx-i,a=(S[j*W+i]*(1-u)+S[j*W+i+1]*u)*(1-v)+(S[(j+1)*W+i]*(1-u)+S[(j+1)*W+i+1]*u)*v,o=(y*c.width+X)*4;
        for(let z=0;z<3;z++){const q=d[o+z]/(a*.94);d[o+z]=q>=1?255:255*Math.pow(q,1.25);}}}
    g.putImageData(im,0,0);
  }
  return c;
}
async function toPdf(L,scan,w){
  const P=await window._k96.pdfLib(),d=await P.PDFDocument.create();
  for(let i=0;i<L.length;i++){
    w.set(`Page ${i+1} sur ${L.length}…`,i/L.length*.8);await new Promise(r=>setTimeout(r,10));
    const c=paper(L[i],2400,scan),b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88)),im=await d.embedJpg(await b.arrayBuffer()),W=c.width>c.height?842:595,H=W*c.height/c.width;
    d.addPage([W,H]).drawImage(im,{x:0,y:0,width:W,height:H});c.width=0;
  }
  const by=await d.save();return by.buffer.slice(by.byteOffset,by.byteOffset+by.byteLength);
}
let N=0;
window.kcPhotosOpen=async function(files,o){
  o=o||{};await KNeed('pdf');
  const L=[];let scan=true,typed=false;
  const m=K().shell('kpd-ph',o.use?'Photos de l’annale':o.cours?'Photos de tes notes':'Photos d’annale ou de cours',
    `<div class="kph-bar"><button type="button" class="btn btn-g" data-k="add"><span class="ms">add_a_photo</span>Ajouter des photos</button><label class="kph-sc"><input type="checkbox" data-scan checked><i></i>Effet scanner</label></div><div class="kph-grid"></div>`,
    `<label>Nom<input type="text" class="fi" data-name maxlength="120" value="${esc(o.name||'Annale en photos')}"></label>`+(o.use?`<button type="button" class="btn btn-p" data-k="use" disabled>Utiliser cette annale</button>`
      :o.cours?`<button type="button" class="btn btn-g" data-k="pdf" disabled><span class="ms">picture_as_pdf</span>Garder en PDF</button><button type="button" class="btn btn-p" data-k="cours" disabled><span class="ms">auto_fix_high</span>En faire un cours propre</button>`
      :`<button type="button" class="btn btn-g" data-k="cours" disabled title="Des notes à la main deviennent un cours en ordre, avec des questions"><span class="ms">edit_note</span>Cours propre</button><button type="button" class="btn btn-g" data-k="prop" disabled title="Le sujet est retapé au propre, exercice par exercice"><span class="ms">auto_fix_high</span>Annale propre</button><button type="button" class="btn btn-g" data-k="pdf" disabled><span class="ms">picture_as_pdf</span>Garder en PDF</button><button type="button" class="btn btn-p" data-k="qcm" disabled><span class="ms">quiz</span>En faire des questions</button>`));
  const g=m.querySelector('.kph-grid'),nm=m.querySelector('[data-name]'),sub=m.querySelector('header small');
  const paint=(x,cv)=>requestAnimationFrame(()=>{const c=paper(x,520,scan);cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0);cv.classList.add('ok');});
  const ui=()=>{sub.textContent=L.length?pl(L.length,'page'):'';m.querySelectorAll('footer [data-k]').forEach(b=>b.disabled=!L.length);[...g.querySelectorAll('.kph-p')].forEach((e,i)=>{e.querySelector('em').textContent=i+1;});};
  const draw=()=>{
    g.classList.toggle('no',!L.length);
    if(!L.length){g.innerHTML='<button type="button" class="kph-e" data-k="add"><span class="ms">add_a_photo</span><b>Choisis ou prends tes photos</b><small>Une photo par page. Tu peux aussi les glisser ici ou les coller. Ensuite tu ranges les pages dans l’ordre.</small></button>';ui();return;}
    g.innerHTML='';L.forEach(x=>{const e=D.createElement('div');e.className='kph-p';e.dataset.id=x.id;e.innerHTML='<span class="kph-t"><canvas></canvas></span><div><em></em><button type="button" data-k="rot" title="Tourner" aria-label="Tourner"><span class="ms">rotate_right</span></button><button type="button" data-k="rm" title="Enlever" aria-label="Enlever"><span class="ms">close</span></button></div>';g.appendChild(e);paint(x,e.querySelector('canvas'));});ui();
  };
  const add=async F=>{
    F=[...F].filter(isImg);if(!F.length)return;m.classList.add('busy');let bad=0;
    /* photos prises à la suite : rangées par nom (IMG_2721, IMG_2722…) */
    F.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'fr',{numeric:true}));
    for(const f of F)try{L.push({id:'p'+(++N),bm:await createImageBitmap(f),rot:0});}catch(e){bad++;console.warn('[photos]',f.name,e);}
    m.classList.remove('busy');draw();if(bad)notify(`${pl(bad,'photo')} illisible${bad>1?'s':''} ici. Les photos HEIC d’iPhone s’ouvrent dans Safari, ou enregistre-les en JPG.`,'err');
  };
  g.addEventListener('pointerdown',e=>{const c=e.target.closest('.kph-p');if(!c||e.target.closest('button'))return;
    window.kcSortRow(c,e,{axis:'xy',done:A=>{const R=A.map(x=>L.find(y=>y.id===x.dataset.id));L.splice(0,L.length,...R);ui();}});});
  m.addEventListener('drop',e=>{const F=[...(e.dataTransfer.files||[])].filter(isImg);if(F.length)add(F);},true);
  const paste=e=>{if(!m.isConnected){D.removeEventListener('paste',paste,true);return;}const F=[...((e.clipboardData||{}).files||[])].filter(isImg);if(F.length){e.preventDefault();e.stopPropagation();add(F);}};D.addEventListener('paste',paste,true);
  m.addEventListener('change',e=>{if(e.target.matches('[data-scan]')){scan=e.target.checked;g.querySelectorAll('.kph-p').forEach(c=>paint(L.find(x=>x.id===c.dataset.id),c.querySelector('canvas')));}});
  nm.addEventListener('input',()=>{typed=true;});
  const quit=async()=>{if(L.length>1&&!(await kcConfirm(`Fermer sans garder ces ${L.length} photos ?`,{ok:'Fermer'})))return;m._close();};m._try=quit;
  m.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,c=b.closest('.kph-p'),x=c&&L.find(y=>y.id===c.dataset.id);
    if(k==='x')quit();else if(k==='add')choose(add);
    else if(k==='rot'&&x){x.rot+=90;paint(x,c.querySelector('canvas'));}
    else if(k==='rm'&&x){L.splice(L.indexOf(x),1);draw();}
    else if(k==='cours'){const nom=typed||o.cours?nm.value.trim():'',I=L.map(x=>paper(x,1700,scan).toDataURL('image/jpeg',.86));m._close();window.kcNotesCours(I,nom);}   /* v216 */
    else if(k==='prop'){const nom=nm.value.trim()||'Annale en photos',I=L.map(x=>paper(x,1700,scan).toDataURL('image/jpeg',.86));m._close();window.kcPropre(I,nom);}   /* v212 */
    else if(k==='pdf'||k==='qcm'||k==='use'){
      const nom=nm.value.trim()||'Annale en photos',w=K().wait('Je prépare le PDF…');
      try{const buf=await toPdf(L,scan,w),file=()=>new File([buf],nom+'.pdf',{type:'application/pdf'});
        if(k==='use'){w.end();m._close();o.use(file());return;}
        const P=await K().make(nom,buf.slice(0),null,(t,f)=>w.set('Enregistrement…',.8+f*.2));w.end();m._close();K().refresh();
        if(k==='pdf'){notify(`« ${P.name} » est dans Mes PDF : ${pl(L.length,'page')}`);window.coursAnnalesView(P.id);}
        else{notify('Le PDF est aussi gardé dans Mes PDF');window.annaleImportOpen(file());}
      }catch(err){console.error('[photos]',err);w.end();notify('Impossible : '+K().why(err),'err');}}
  });
  draw();if(files&&files.length)add(files);
  return m;
};

/* ═════════ 2. Choisir sur le site ═════════ */
const LET='ABCDEFGH',txt=a=>String(a&&typeof a==='object'?a.text:a==null?'':a).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
/* la police du PDF ne connaît que l'alphabet européen : signes remplacés (les vraies questions restent dans file.kcQ) */
const SG={'≥':'>=','≤':'<=','→':'->','←':'<-','↑':'+','↓':'-','α':'alpha','β':'bêta','γ':'gamma','δ':'delta','Δ':'delta','µ':'µ','μ':'µ','λ':'lambda','π':'pi','σ':'sigma','ω':'oméga','Ω':'ohm','≠':'différent de','≈':'~','−':'-','‐':'-','‑':'-','₂':'2','₃':'3','₁':'1','₀':'0','⁺':'+','⁻':'-','√':'racine ','∞':'infini','\u202f':' ','\u00a0':' ','\u2009':' ','ʼ':'’'};
function win(s){return Array.from(txt(s).normalize('NFC')).map(c=>SG[c]||(/[\x20-\x7e\u00a1-\u00ffŒœŠšŽžŸƒ–—‘’‚“”„†‡•…‰‹›€™]/.test(c)?c:'')).join('');}
async function qPdf(name,Q){
  const P=await window._k96.pdfLib(),d=await P.PDFDocument.create(),R=await d.embedFont(P.StandardFonts.Helvetica),B=await d.embedFont(P.StandardFonts.HelveticaBold),W=595,H=842,X=54,MW=W-108;let pg=null,y=0;
  const ink=P.rgb(.1,.11,.14),gr=P.rgb(.05,.45,.25),np=()=>{pg=d.addPage([W,H]);y=H-56;};
  const wrap=(s,f,z,w)=>{const o=[];let l='';for(const t of win(s).split(' ')){let u=l?l+' '+t:t;if(f.widthOfTextAtSize(u,z)<=w){l=u;continue;}if(l)o.push(l);l=t;while(f.widthOfTextAtSize(l,z)>w){let n=l.length-1;while(n>1&&f.widthOfTextAtSize(l.slice(0,n),z)>w)n--;o.push(l.slice(0,n));l=l.slice(n);}}if(l)o.push(l);return o;};
  const put=(L,x,f,z,c,lh)=>L.forEach(t=>{y-=lh;pg.drawText(t,{x,y,size:z,font:f,color:c||ink});});
  np();put(wrap(name,B,12,MW),X,B,12,P.rgb(.35,.36,.42),16);y-=10;let sec=null;
  Q.forEach((q,i)=>{
    const T=wrap(`Q${String(i+1).padStart(3,'0')} ${q.text}`,B,10.5,MW),A=q.answers.map((a,k)=>wrap(`${LET[k]}) ${a}`,R,10.5,MW-14)),h=(T.length+A.reduce((s,a)=>s+a.length,0)+1)*14+26,nw=q.sec!==sec;
    if(y-h-(nw?50:0)<50&&y<H-90)np();
    if(nw){sec=q.sec;if(sec){y-=8;put(wrap(sec,B,17,MW).slice(0,2),X,B,17,P.rgb(.2,.22,.75),21);y-=8;}}
    put(T,X,B,10.5,ink,14);y-=2;A.forEach(a=>put(a,X+14,R,10.5,ink,14));y-=2;put([`Bonne réponse : ${LET[q.correct]}`],X+14,B,9.5,gr,14);y-=14;
  });
  const by=await d.save();return by.buffer.slice(by.byteOffset,by.byteOffset+by.byteLength);
}
function folderQs(f){
  const cs=(G('courses',[])||[]).filter(c=>c.folderId===f.id),qs=G('questions',[])||[],out=[],many=cs.length>1;let n=0;
  const by=new Map();qs.forEach(q=>{if(!by.has(q.courseId))by.set(q.courseId,[]);by.get(q.courseId).push(q);});
  cs.forEach(c=>{const S=by.get(c.id)||[];if(!S.length)return;n++;const nm=txt(c.name),sec=many?(/^(tema|th[eè]me|chapitre|cap|unidad|bloque|m[oó]dul|partie|parte)/i.test(nm)?nm:`Tema ${n} · ${nm}`).slice(0,100):'';
    S.forEach(q=>{const A=(q.answers||[]).map(txt);if(!(q.correct>=0)||A.filter(Boolean).length<2||A.length>8||!A[q.correct]||!txt(q.question))return;out.push({id:q.id,text:txt(q.question),answers:A,correct:q.correct,sec,expl:q.expl||''});});});
  return out;
}
async function pick(btn,title,L){
  return new Promise(res=>{
    const m=K().shell('kpd-pk',title,`${L.length>6?'<input type="search" class="fi" placeholder="Rechercher">':''}<div class="kph-l"></div>`,'');m.querySelector('footer').remove();const box=m.querySelector('.kph-l');let ok=false;
    const draw=v=>{let g='';box.innerHTML=L.map((x,i)=>v&&!(x.n+' '+x.m).toLowerCase().includes(v)?'':(x.g!==g?`<h4>${g=x.g}</h4>`:'')+`<button type="button" data-i="${i}"><span class="ms">${x.ic}</span><span translate="no"><b>${esc(x.n)}</b><small>${esc(x.m)}</small></span></button>`).join('')||'<p>Rien trouvé.</p>';};
    draw('');const s=m.querySelector('input');if(s){s.addEventListener('input',()=>draw(s.value.trim().toLowerCase()));if(!matchMedia('(pointer:coarse)').matches)s.focus();}
    const cl=m._close;m._close=()=>{cl();if(!ok)res(null);};
    m.addEventListener('click',async e=>{if(e.target===m||e.target.closest('[data-k="x"]')){m._close();return;}const b=e.target.closest('[data-i]');if(!b||m.classList.contains('busy'))return;m.classList.add('busy');b.classList.add('busy');
      try{const f=await L[+b.dataset.i].get();if(!f)throw new Error('document introuvable');ok=true;m._close();res(f);}catch(x){console.error('[choisir]',x);m.classList.remove('busy');b.classList.remove('busy');notify('Ouverture impossible : '+K().why(x),'err');}});
  });
}
const file=(b,n)=>new File([b],String(n||'Document').replace(/\.pdf$/i,'')+'.pdf',{type:'application/pdf'});
const fromP=(id,k)=>async()=>{const P=await window._caEngine.dbGet(id);return P&&P[k]?file(P[k],k==='annale'?P.annaleName||P.name:P.name):null;};
window.kcAnnPick=async function(btn){
  await KNeed('pdf');const R=await K().readAll(),L=[],seen=new Set(),qs=G('questions',[])||[],cs=G('courses',[])||[];
  const lk=R.filter(x=>!x.solo&&x.ann).sort((a,b)=>b.at-a.at);
  (G('folders',[])||[]).filter(f=>f.isAnnale).forEach(f=>{const C=new Set(cs.filter(c=>c.folderId===f.id).map(c=>c.id)),n=qs.reduce((a,q)=>a+(C.has(q.courseId)?1:0),0);if(!n)return;
    const x=f.caId&&lk.find(p=>p.id===f.caId||f.caKey&&p.ak===f.caKey);if(x)seen.add(x.ak);
    L.push({g:'Mes annales',ic:'history_edu',n:f.name,m:pl(n,'question')+(x?' · PDF d’origine':''),get:x?fromP(x.id,'annale'):async()=>{const Q=folderQs(f);if(!Q.length)throw new Error('aucune question avec sa bonne réponse');const o=file(await qPdf(f.name,Q),f.name);o.kcQ=Q;o.kcF=f.id;return o;}});});
  lk.forEach(x=>{if(seen.has(x.ak))return;seen.add(x.ak);L.push({g:'Annales reliées à un cours',ic:'link',n:x.an,m:'Reliée à '+x.name,get:fromP(x.id,'annale')});});
  R.filter(x=>x.solo).sort((a,b)=>b.at-a.at).forEach(x=>L.push({g:'Mes PDF',ic:'picture_as_pdf',n:x.name,m:pl(x.n,'page'),get:fromP(x.id,'course')}));
  if(!L.length){notify('Aucune annale sur le site pour l’instant : importe un PDF','err');return null;}
  return pick(btn,'Choisir une annale',L);
};
window.kcCrsPick=async function(btn){
  await KNeed('pdf');const L=(await K().library()).filter(x=>!/ \(annale\)$/.test(x.n)||x.m!=='annale').map(x=>({g:x.g,ic:x.g==='Mes PDF'?'picture_as_pdf':'menu_book',n:x.n,m:x.m,get:async()=>{const s=await x.get();return s?file(s.buf,s.name):null;}}));
  if(!L.length){notify('Aucun cours en PDF sur le site pour l’instant : importe-le','err');return null;}
  return pick(btn,'Choisir un cours',L);
};
/* questions relues dans le PDF fabriqué : on remet le texte exact (signes, majuscules) */
window.kcAnnBack=function(f,qs){if(!f||!f.kcQ)return;qs.forEach(q=>{const o=f.kcQ[q.num-1];if(!o)return;q.text=o.text;q.answers=o.answers.slice();q.correct=o.correct;if(o.expl)q.expl=o.expl;q.kq=o.id;});};
/* l'annale (ses questions) est reliée au nouveau projet : pas de deuxième carte dans « Annales » */
window.kcAnnTie=function(P){
  const f=(G('folders',[])||[]).find(f=>f.id===P.kcF);if(!f)return;f.caId=P.id;f.caKey=(P.annaleName||'')+'|'+P.annale.byteLength;const by=new Map(P.qs.filter(q=>q.kq).map(q=>[q.kq,q.id])),C=new Set();
  (G('courses',[])||[]).forEach(c=>{if(c.folderId===f.id){c.caId=P.id;C.add(c.id);}});(G('questions',[])||[]).forEach(q=>{if(C.has(q.courseId)&&by.has(q.id))q.ca=by.get(q.id);});
  if(typeof saveAll==='function')saveAll();
};
window._kcPhotos={paper,toPdf,qPdf,folderQs,win};
})();
