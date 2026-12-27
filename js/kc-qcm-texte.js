/* =========================================================
   kc-qcm-texte.js — v87 (26 nov. 2026)
   1. Spotify dans l'en-tête du QCM (#kq-sp), juste à gauche du bouton volume (#kv-qbtn) : pochette, titre,
      précédent / lecture-pause / suivant (spotify.js : spGetState, spotifyPlayPause, spotifyNext, spotifyPrev).
   2. « Modifier les QCM » d'un cours en texte (kcEditCourseQCM(cid)) : tout le cours sous la forme
      « 1. … / A. … / Réponse correcte : B / Feedback : … » ; on peut tout effacer et coller une autre réponse d'IA.
      À l'enregistrement : questions identiques (ou presque) → gardées avec leurs statistiques, nouvelles → ajoutées,
      absentes → supprimées (confirmation). Bouton sur chaque ligne de cours (listes) et sur la page du cours.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
function G(n,d){try{const v=eval(n);return v===undefined?d:v;}catch(e){return d;}}
const inQuiz=()=>document.body.dataset.screen==='quiz';
function wrapFn(name,after){
  (function w(){const f=window[name];if(typeof f!=='function'){setTimeout(w,300);return;}if(f._k87)return;
    const g=function(){const r=f.apply(this,arguments);try{after.call(this,r,arguments);}catch(e){console.warn(name,e);}return r;};
    g._k87=true;Object.keys(f).forEach(k=>{g[k]=f[k];});window[name]=g;})();
}

/* ═════════ 1. Spotify dans l'en-tête du QCM ═════════ */
const SP_LOGO='<svg viewBox="0 0 24 24" width="14" height="14" fill="#1DB954" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>';
function spOn(){return document.body.classList.contains('sp-on');}
function spPill(){
  const t=document.querySelector('#screen-quiz .kq-tools');if(!t)return;
  let p=$('kq-sp');
  const st=typeof window.spGetState==='function'?window.spGetState():null;
  if(!spOn()||!st){if(p)p.remove();return;}
  if(!p){
    p=document.createElement('div');p.id='kq-sp';p.className='kq-sp';
    p.innerHTML=`<span class="kq-sp-cv"><img alt=""><span class="kq-sp-lg">${SP_LOGO}</span></span>
      <span class="kq-sp-t"><b></b><small></small></span>
      <button type="button" class="kq-sp-b" data-sp="prev" title="Morceau précédent" aria-label="Morceau précédent"><span class="ms">skip_previous</span></button>
      <button type="button" class="kq-sp-b kq-sp-pl" data-sp="play" title="Lecture / pause" aria-label="Lecture / pause"><span class="ms">play_arrow</span></button>
      <button type="button" class="kq-sp-b" data-sp="next" title="Morceau suivant" aria-label="Morceau suivant"><span class="ms">skip_next</span></button>
      <button type="button" class="kq-sp-cn" data-sp="login" title="Connecter Spotify">${SP_LOGO}<span>Connecter Spotify</span></button>`;
    p.addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(!b)return;e.stopPropagation();const a=b.dataset.sp;
      if(a==='play'&&window.spotifyPlayPause)window.spotifyPlayPause();
      else if(a==='next'&&window.spotifyNext)window.spotifyNext();
      else if(a==='prev'&&window.spotifyPrev)window.spotifyPrev();
      else if(a==='login'&&window.spotifyLogin)window.spotifyLogin();
      setTimeout(spPill,350);setTimeout(spPill,1200);});
  }
  /* juste à gauche du bouton volume (sinon avant le minuteur) */
  const vol=$('kv-qbtn'),ref=vol&&vol.parentNode===t?vol:t.querySelector('.kq-chip');
  if(ref&&p.nextElementSibling!==ref)t.insertBefore(p,ref);else if(!p.parentNode)t.insertBefore(p,t.firstChild);
  p.classList.toggle('off',!st.on);
  if(!st.on)return;
  p.classList.toggle('idle',!st.has);
  const img=p.querySelector('img');if(st.cover){if(img.getAttribute('src')!==st.cover)img.src=st.cover;img.hidden=false;}else img.hidden=true;
  p.querySelector('.kq-sp-t b').textContent=st.has?st.track:'Spotify';
  p.querySelector('.kq-sp-t small').textContent=st.has?st.artist:'Rien en lecture';
  p.title=st.has?`${st.track} · ${st.artist}`:'Spotify';
  p.querySelector('.kq-sp-pl .ms').textContent=st.playing?'pause':'play_arrow';
}
/* v88 : remplacé par le vrai lecteur de l'accueil déplacé dans l'en-tête du QCM (kc-qcm-confort.js §2) — plus de copie
   redessinée chaque seconde (la pochette « bougeait » à chaque tic du minuteur) */
void spPill;

/* ═════════ 2. Modifier les QCM d'un cours en texte ═════════ */
const L='ABCDEFGH';
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function toText(qs){
  return qs.map((q,i)=>{const a=[`${i+1}. ${String(q.question||'').replace(/\s*\n+\s*/g,' ')}`];
    (q.answers||[]).forEach((x,j)=>a.push(`${L[j]}. ${String(x).replace(/\s*\n+\s*/g,' ')}`));
    if(q.correct!=null&&q.answers&&q.answers[q.correct]!=null)a.push(`Réponse correcte : ${L[q.correct]}`);
    if(q.expl)a.push(`Feedback : ${String(q.expl).replace(/\s*\n+\s*/g,' ')}`);
    return a.join('\n');}).join('\n\n');
}
function sim(a,b){const A=new Set(norm(a).split(' ').filter(w=>w.length>2)),B=new Set(norm(b).split(' ').filter(w=>w.length>2));if(!A.size||!B.size)return 0;let n=0;A.forEach(w=>{if(B.has(w))n++;});return n/Math.max(A.size,B.size);}
/* qui est gardé / ajouté / supprimé */
function plan(old,parsed){
  const used=new Set(),map=new Array(parsed.length).fill(null);
  const byText=new Map();old.forEach(q=>{const k=norm(q.question);if(!byText.has(k))byText.set(k,[]);byText.get(k).push(q);});
  parsed.forEach((p,i)=>{const l=byText.get(norm(p.question));const q=l&&l.find(x=>!used.has(x.id));if(q){used.add(q.id);map[i]=q;}});
  /* question un peu retouchée : même place ou très ressemblante */
  parsed.forEach((p,i)=>{if(map[i])return;let best=null,bs=.55;
    old.forEach((q,j)=>{if(used.has(q.id))return;const s=sim(p.question,q.question)+(j===i?.08:0);if(s>bs){bs=s;best=q;}});
    if(best){used.add(best.id);map[i]=best;}});
  const removed=old.filter(q=>!used.has(q.id));
  return {map,removed,kept:map.filter(Boolean).length,added:map.filter(x=>!x).length};
}
window.kcEditCourseQCM=function(cid){
  cid=cid||G('curC',null);
  const c=(G('courses',[])||[]).find(x=>x.id===cid);if(!c){notify('Cours introuvable','err');return;}
  if(typeof window.kcDlg!=='function')return;
  const old=(G('questions',[])||[]).filter(q=>q.courseId===cid);
  const txt=toText(old);
  window.kcDlg({title:'Modifier les QCM',sub:'« '+c.name+' » · tout le texte importé, modifiable',icon:'edit_note',
    body:`<div class="kqe">
      <div class="kqe-bar">
        <button type="button" class="btn btn-g btn-sm" data-qe="clear"><span class="ms">delete_sweep</span>Tout effacer</button>
        <button type="button" class="btn btn-g btn-sm" data-qe="paste"><span class="ms">content_paste</span>Remplacer par le presse-papiers</button>
        <button type="button" class="btn btn-g btn-sm" data-qe="copy"><span class="ms">content_copy</span>Copier</button>
        <button type="button" class="btn btn-g btn-sm" data-qe="undo" hidden><span class="ms">undo</span>Revenir au texte de départ</button>
      </div>
      <textarea id="kqe-t" class="fi kqe-t" spellcheck="false" placeholder="Colle ici tes questions (ou la réponse de l’IA), par exemple :&#10;&#10;1. Question ?&#10;A. …&#10;B. …&#10;C. …&#10;D. …&#10;Réponse correcte : B&#10;Feedback : explication">${esc(txt)}</textarea>
      <div class="kqe-sum" id="kqe-sum"></div>
      <small class="kqe-n"><span class="ms">info</span>Les questions qui ne changent pas gardent leurs statistiques (difficulté, favoris…). Une ligne vide entre deux questions.</small>
    </div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok><span class="ms">save</span>Enregistrer</button>',
    onOpen(bg){
      bg.classList.add('kqe-dlg');
      const ta=bg.querySelector('#kqe-t'),sum=bg.querySelector('#kqe-sum'),undo=bg.querySelector('[data-qe="undo"]');
      const upd=()=>{const t=ta.value;undo.hidden=t===txt;
        if(!t.trim()){sum.innerHTML=old.length?`<span class="kqe-tag bad"><span class="ms">delete</span>Les ${old.length} questions du cours seront supprimées</span>`:'<span class="kqe-tag">Vide</span>';return;}
        const p=typeof parseQCM==='function'?parseQCM(t):[];
        if(!p.length){sum.innerHTML='<span class="kqe-tag bad"><span class="ms">warning</span>Aucune question reconnue (« 1. » devant chaque question, « A. » devant chaque réponse)</span>';return;}
        const P=plan(old,p),noOk=p.filter(q=>q.correct==null||q.correct<0||!q.answers[q.correct]).length;
        sum.innerHTML=`<span class="kqe-tag big"><b>${p.length}</b> question${p.length>1?'s':''}</span>`+
          (P.kept?`<span class="kqe-tag ok"><span class="ms">check</span>${P.kept} gardée${P.kept>1?'s':''}</span>`:'')+
          (P.added?`<span class="kqe-tag new"><span class="ms">add</span>${P.added} nouvelle${P.added>1?'s':''}</span>`:'')+
          (P.removed.length?`<span class="kqe-tag bad"><span class="ms">remove</span>${P.removed.length} supprimée${P.removed.length>1?'s':''}</span>`:'')+
          (noOk?`<span class="kqe-tag bad"><span class="ms">error</span>${noOk} sans bonne réponse</span>`:'');};
      let tm=0;ta.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(upd,160);});
      ta.addEventListener('keydown',e=>e.stopPropagation());
      bg.addEventListener('click',async e=>{const b=e.target.closest('[data-qe]');if(!b)return;const a=b.dataset.qe;
        if(a==='clear'){ta.value='';ta.focus();upd();}
        else if(a==='undo'){ta.value=txt;upd();}
        else if(a==='copy'){try{await navigator.clipboard.writeText(ta.value);notify('Texte copié','ok');}catch(_){ta.select();document.execCommand('copy');notify('Texte copié','ok');}}
        else if(a==='paste'){try{const t=await navigator.clipboard.readText();if(!t.trim()){notify('Le presse-papiers est vide','err');return;}ta.value=t;upd();}catch(_){notify('Colle avec Cmd+V (ou Ctrl+V) dans la zone de texte','err');ta.focus();ta.select();}}
      });
      upd();setTimeout(()=>{ta.focus();ta.setSelectionRange(0,0);ta.scrollTop=0;},60);
    },
    onOk(bg){
      const t=bg.querySelector('#kqe-t').value;
      const p=t.trim()?(typeof parseQCM==='function'?parseQCM(t):[]):[];
      if(t.trim()&&!p.length){notify('Aucune question reconnue : vérifie le texte','err');return false;}
      const P=plan(old,p);
      const go=()=>{
        const keepIds=new Set(),list=p.map((x,i)=>{const q=P.map[i];
          if(q){keepIds.add(q.id);q.question=x.question;q.answers=x.answers;q.correct=x.correct;q.expl=x.expl||'';return q;}
          return {id:typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,7),courseId:cid,question:x.question,answers:x.answers,correct:x.correct,expl:x.expl||''};});
        try{
          const all=G('questions',[]);const first=all.findIndex(q=>q.courseId===cid);
          const rest=all.filter(q=>q.courseId!==cid);
          const at=first<0?rest.length:all.slice(0,first).filter(q=>q.courseId!==cid).length;
          rest.splice(at,0,...list);
          all.length=0;rest.forEach(q=>all.push(q));     /* même tableau (questions est un « let » de data.js) */
        }catch(e){notify('Erreur : '+e.message,'err');return;}
        if(typeof saveAll==='function'&&saveAll({quiet:true})===false){notify('Mémoire pleine : modifications non enregistrées','err');return;}
        try{if(document.body.dataset.screen==='course'&&typeof renderCourse==='function')renderCourse();
          else if(document.body.dataset.screen==='subfolder'&&typeof renderSubFolder==='function')renderSubFolder();
          else if(document.body.dataset.screen==='matiere'&&typeof renderMatiere==='function')renderMatiere();}catch(e){}
        notify(`QCM enregistrés : ${list.length} question${list.length>1?'s':''}`+(P.removed.length?` (${P.removed.length} supprimée${P.removed.length>1?'s':''})`:''),'ok');
      };
      if(P.removed.length&&typeof kcConfirm==='function'){
        kcConfirm(`${P.removed.length} question${P.removed.length>1?'s':''} du cours ${P.removed.length>1?'vont être supprimées':'va être supprimée'} (avec ${P.removed.length>1?'leurs':'ses'} statistiques). Continuer ?`,{danger:true,ok:'Enregistrer'}).then(ok=>{if(ok){go();const d=$('kc-dlg');if(d){d.classList.remove('open');setTimeout(()=>d.remove(),180);}}});
        return false;
      }
      go();
    }});
};
/* bouton sur chaque ligne de cours (dossier / matière) */
function rowButtons(){
  document.querySelectorAll('#subfolder-list .ci .cacts, #courses-list .ci .cacts').forEach(a=>{
    if(a.querySelector('.kqe-rb'))return;
    const ci=a.closest('.ci'),m=/openCourse\('([^']+)'\)|toggleCourseSelect\('([^']+)'\)/.exec(ci&&ci.getAttribute('onclick')||'');if(!m)return;
    const id=m[1]||m[2];
    const b=document.createElement('button');b.className='bico kqe-rb';b.type='button';b.title='Modifier les QCM (texte)';b.setAttribute('aria-label','Modifier les QCM');
    b.innerHTML='<span class="ms" style="font-size:16px">edit_note</span>';
    b.addEventListener('click',e=>{e.stopPropagation();window.kcEditCourseQCM(id);});
    a.insertBefore(b,a.firstChild);
  });
}
wrapFn('renderSubFolder',rowButtons);
wrapFn('renderMatiere',rowButtons);
/* page du cours */
function courseButton(){
  const act=document.querySelector('#screen-course .kf-actions');if(!act||$('kc-course-qe'))return;
  const cid=G('curC',null);if(!cid||!(G('questions',[])||[]).some(q=>q.courseId===cid))return;
  const b=document.createElement('button');b.id='kc-course-qe';b.className='btn btn-g';b.innerHTML='<span class="ms">edit_note</span>Modifier les QCM';
  b.title='Voir et modifier tout le texte des questions de ce cours';b.onclick=()=>window.kcEditCourseQCM(G('curC',null));act.appendChild(b);
}
wrapFn('renderCourse',()=>setTimeout(courseButton,0));
})();
