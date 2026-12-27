// ── ui.js — renderHome, renderStats, renderProfil, dark mode, notifs

// Sécurité XSS : échappe les entrées utilisateur avant injection dans innerHTML
function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
// Dates : évite le décalage fuseau horaire de toISOString()
function getLocalDateString(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ════════════════════════════════════════════
// IDENTITY (prénom + promo + photo)
// ════════════════════════════════════════════
function _applyAvatarToEl(el, photo, initial){
  if(!el) return;
  if(photo){
    el.innerHTML=`<img src="${photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  } else {
    el.innerHTML='';
    el.textContent = initial || '?';
  }
}
function saveIdentity(){
  const fn=document.getElementById('id-firstname');
  const pr=document.getElementById('id-promo');
  if(fn)localStorage.setItem('kp_firstname',fn.value.trim());
  if(pr)localStorage.setItem('kp_promo',pr.value.trim());
  updateIdentityPreview();
}
function updateIdentityPreview(){
  const fn=document.getElementById('id-firstname');
  const v=(fn?fn.value.trim():localStorage.getItem('kp_firstname')||'');
  const initial = v ? v[0].toUpperCase() : '?';
  const photo = localStorage.getItem('kp_avatar_photo')||null;
  // Identity card avatar
  const av=document.getElementById('id-avatar');
  _applyAvatarToEl(av, photo, initial);
  // Sidebar avatar
  const dlAv=document.getElementById('dl-avatar');
  _applyAvatarToEl(dlAv, photo, initial);
  // Sidebar name
  const dlName=document.getElementById('dl-uname');
  if(dlName) dlName.textContent = v || 'Étudiant';
  // Show/hide remove photo btn
  const rmBtn=document.getElementById('id-remove-photo-btn');
  if(rmBtn) rmBtn.style.display = photo ? 'block' : 'none';
}
function uploadProfilePhoto(input){
  const file=input.files[0];if(!file||!file.type.startsWith('image/'))return;
  const reader=new FileReader();
  reader.onload=e=>{
    const img=new Image();
    img.onload=()=>{
      const SIZE=160;let w=img.width,h=img.height;
      const side=Math.min(w,h);
      const cv=document.createElement('canvas');cv.width=SIZE;cv.height=SIZE;
      const ctx=cv.getContext('2d');
      ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,SIZE,SIZE);
      const b64=cv.toDataURL('image/jpeg',.85);
      localStorage.setItem('kp_avatar_photo',b64);
      updateIdentityPreview();
      showNotif('Photo de profil mise à jour !','ok');
    };
    img.src=e.target.result;
  };
  reader.readAsDataURL(file);
}
function removeProfilePhoto(){
  localStorage.removeItem('kp_avatar_photo');
  const inp=document.getElementById('id-photo-input');if(inp)inp.value='';
  updateIdentityPreview();
  showNotif('Photo supprimée','ok');
}
function loadIdentity(){
  const fn=document.getElementById('id-firstname');
  const pr=document.getElementById('id-promo');
  if(fn)fn.value=localStorage.getItem('kp_firstname')||'';
  if(pr)pr.value=localStorage.getItem('kp_promo')||'';
  updateIdentityPreview();
}
document.addEventListener('DOMContentLoaded',loadIdentity);

// ════════════════════════════════════════════
// STATS
// ════════════════════════════════════════════
let _statsFolder=null; // null = toutes les matières
function setStatsFolder(fid){
  _statsFolder=fid;
  renderStats();
}
function renderStats(){
  const el=document.getElementById('stats-content');
  // Render folder pills
  const pillsEl=document.getElementById('stats-folder-pills');
  if(pillsEl){
    const activeFolders=(typeof folders!=='undefined'?folders:[]).filter(f=>f.type!=='annales'&&!(typeof isFolderArchived==='function'&&isFolderArchived(f.id)));
    pillsEl.innerHTML=`<button class="sf-pill${_statsFolder===null?' active':''}" onclick="setStatsFolder(null)">Toutes</button>`+
      activeFolders.map(f=>`<button class="sf-pill${_statsFolder===f.id?' active':''}" onclick="setStatsFolder('${f.id}')" style="--pill-dot:${f.color||'var(--primary)'}"><span class="sf-pill-dot"></span>${escapeHTML(f.name)}</button>`).join('');
  }
  // Use explicit filter or fall back to curF context
  const fid = _statsFolder || (typeof curF!=='undefined'&&curF ? curF : null);
  const folderCourseIds = fid ? new Set(courses.filter(c=>c.folderId===fid).map(c=>c.id)) : null;
  const baseQs = folderCourseIds ? questions.filter(q=>folderCourseIds.has(q.courseId)) : questions;
  // Update title
  const titleEl = document.getElementById('stats-title');
  if(titleEl){
    if(fid){const f=folders.find(x=>x.id===fid);titleEl.textContent=f?f.name:'Statistiques';}
    else{titleEl.textContent='Statistiques';}
  }
  const hard=baseQs.filter(q=>getDiff(q.id)==='hard');
  const medium=baseQs.filter(q=>getDiff(q.id)==='medium');
  const easy=baseQs.filter(q=>getDiff(q.id)==='easy');
  const acquired=baseQs.filter(q=>getDiff(q.id)==='acquired');
  const relevantDiff = folderCourseIds ? Object.entries(diffData).filter(([qid])=>baseQs.some(q=>q.id===qid)) : Object.entries(diffData);
  const totalAttempts=relevantDiff.reduce((s,[,d])=>s+(d.attempts||0),0);
  const totalErrors=relevantDiff.reduce((s,[,d])=>s+(d.errors||0),0);
  const globalRate=totalAttempts>0?Math.round((1-totalErrors/totalAttempts)*100):0;

  function qRows(qs){
    return qs.slice(0,12).map(q=>{
      const d=diffData[q.id];const c=courses.find(x=>x.id===q.courseId);const f=c?folders.find(x=>x.id===c.folderId):null;
      const pct=d&&d.attempts>0?Math.round((1-d.errors/d.attempts)*100):100;
      const btnId='stat-'+q.id;
      _aiCopyTexts[btnId]=`La question "${q.question}" est une question sur laquelle j'ai des difficultés. La bonne réponse est "${q.answers[q.correct]}". Explique moi en détail ce concept pour que je puisse mieux le retenir.`;
      return `<div class="diff-q-row"><div style="flex:1"><div style="font-size:13px;font-weight:600;line-height:1.4;margin-bottom:3px">${q.question.substring(0,75)}${q.question.length>75?'…':''}</div><div style="font-size:11px;color:var(--on-sv)">${f?f.name+' › ':''}${c?c.name:''} · ${d?d.attempts:0} essai${(d?.attempts||0)>1?'s':''} · ${pct}%</div></div><button class="btn-copy btn-sm" id="${btnId}" style="flex-shrink:0;margin-left:8px;padding:5px 8px;font-size:11px" onclick="copyAIStat('${btnId}')"><span class="ms" style="font-size:13px">content_copy</span></button></div>`;
    }).join('');
  }

  el.innerHTML=`
    <div class="sstrip" style="margin-bottom:14px">
      <div class="sbox"><div class="snum">${globalRate}%</div><div class="slbl">taux global</div></div>
      <div class="sbox"><div class="snum" style="color:var(--error)">${hard.length}</div><div class="slbl">difficiles</div></div>
      <div class="sbox"><div class="snum" style="color:var(--gold)">${medium.length}</div><div class="slbl">moyennes</div></div>
      <div class="sbox"><div class="snum" style="color:var(--tertiary)">${easy.length}</div><div class="slbl">faciles</div></div>
      <div class="sbox"><div class="snum" style="color:#3b82f6">${acquired.length}</div><div class="slbl">acquises</div></div>
    </div>
    ${hard.length>0?`<div class="diff-section"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><div><div class="hf" style="font-size:14px;font-weight:700;color:var(--error)"><svg width="10" height="10" style="margin-right:5px;vertical-align:middle" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="var(--error)"/></svg>Difficiles (${hard.length})</div><div style="font-size:11px;color:var(--on-sv);margin-top:2px">Dernière réponse incorrecte</div></div><button class="btn btn-sm btn-p" onclick="startHard()">Réviser →</button></div>${qRows(hard)}</div>`:''}
    ${medium.length>0?`<div class="diff-section"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div><div class="hf" style="font-size:14px;font-weight:700;color:var(--gold)"><svg width="10" height="10" style="margin-right:5px;vertical-align:middle" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="var(--gold)"/></svg>Moyennes (${medium.length})</div><div style="font-size:11px;color:var(--on-sv);margin-top:2px">Échouée puis récupérée</div></div><button class="btn btn-sm btn-p" onclick="startHard()">Réviser →</button></div>${qRows(medium)}</div>`:''}
    ${easy.length>0?`<div class="diff-section"><div class="hf" style="font-size:14px;font-weight:700;color:var(--tertiary);margin-bottom:10px"><svg width="10" height="10" style="margin-right:5px;vertical-align:middle" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="var(--tertiary)"/></svg>Faciles (${easy.length}) <span style="font-size:11px;font-weight:400;color:var(--on-sv)">— réussie avec réflexion</span></div>${qRows(easy)}</div>`:''}
    ${acquired.length>0?`<div class="diff-section"><div class="hf" style="font-size:14px;font-weight:700;color:#3b82f6;margin-bottom:10px"><svg width="10" height="10" style="margin-right:5px;vertical-align:middle" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#3b82f6"/></svg>Acquises (${acquired.length}) <span style="font-size:11px;font-weight:400;color:var(--on-sv)">— répondu rapidement</span></div>${qRows(acquired)}</div>`:''}
    ${totalAttempts===0?`<div class="empty"><div class="eico"><span class="ms" style="font-size:42px">trending_up</span></div><div class="ettl">Aucune donnée encore</div><p style="font-size:14px;line-height:1.7">Fais quelques sessions pour voir tes statistiques.</p></div>`:''}
  `;
  // Inject session history chart
  renderSessionHistoryChart(el);
}
function renderSessionHistoryChart(container){
  const hist=typeof sessionHistory!=='undefined'?sessionHistory:[];
  if(hist.length<2){return;}
  // Get last 30 sessions
  const recent=hist.slice(-30);
  const maxTotal=Math.max(...recent.map(s=>s.total),1);
  const W=360,H=120,padL=28,padB=24,padT=10,padR=8;
  const iW=W-padL-padR,iH=H-padT-padB;
  const n=recent.length;
  const pts=recent.map((s,i)=>{
    const x=padL+Math.round((i/(Math.max(n-1,1)))*iW);
    const y=padT+iH-Math.round((s.correct/Math.max(s.total,1))*iH);
    return {x,y,s};
  });
  const polyline=pts.map(p=>`${p.x},${p.y}`).join(' ');
  const areaBottom=padT+iH;
  const area=`${padL},${areaBottom} `+polyline+` ${pts[pts.length-1].x},${areaBottom}`;
  // Y axis labels
  const yLabels=[0,50,100].map(pct=>{
    const y=padT+iH-Math.round((pct/100)*iH);
    return `<text x="${padL-4}" y="${y+4}" font-size="9" fill="var(--on-sv)" text-anchor="end">${pct}%</text>`;
  }).join('');
  // X axis: first and last date
  const xLabels=`<text x="${padL}" y="${H-4}" font-size="9" fill="var(--on-sv)" text-anchor="middle">${recent[0].date||''}</text>
    <text x="${W-padR}" y="${H-4}" font-size="9" fill="var(--on-sv)" text-anchor="end">${recent[recent.length-1].date||''}</text>`;
  const svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-height:140px;overflow:visible">
    <defs><linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--primary)" stop-opacity=".25"/><stop offset="100%" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT+iH}" stroke="var(--border)" stroke-width="1"/>
    <line x1="${padL}" y1="${padT+iH}" x2="${W-padR}" y2="${padT+iH}" stroke="var(--border)" stroke-width="1"/>
    ${[25,50,75,100].map(pct=>{const y=padT+iH-Math.round((pct/100)*iH);return `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="var(--border)" stroke-width=".5" stroke-dasharray="3,3"/>`;}).join('')}
    ${yLabels}${xLabels}
    <polygon points="${area}" fill="url(#shg)"/>
    <polyline points="${polyline}" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="3" fill="var(--primary)"><title>${p.s.date} · ${p.s.correct}/${p.s.total} · ${Math.round((p.s.correct/Math.max(p.s.total,1))*100)}%</title></circle>`).join('')}
  </svg>`;
  const div=document.createElement('div');
  div.className='diff-section';
  div.innerHTML=`<div class="hf" style="font-size:14px;font-weight:700;margin-bottom:10px"><span class="ms" style="font-size:14px;vertical-align:middle">timeline</span> Progression (${recent.length} sessions)</div>${svg}`;
  container.appendChild(div);
}
function copyAIStat(btnId){
  const text=_aiCopyTexts[btnId];if(!text)return;
  const btn=document.getElementById(btnId);
  const ok=()=>{btn.innerHTML='<span class="ms" style="font-size:13px">check</span>';btn.classList.add('copied');setTimeout(()=>{btn.innerHTML='<span class="ms" style="font-size:13px">content_copy</span>';btn.classList.remove('copied');},2000);};
  try{navigator.clipboard.writeText(text).then(ok).catch(()=>{const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);ok();});}
  catch(e){const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);ok();}
}

// ════════════════════════════════════════════
// PROFIL
// ════════════════════════════════════════════
function renderProfil(){
  updStreak();
  document.getElementById('p-streak').textContent=stats.streak;
  document.getElementById('p-next').textContent=`Prochain objectif : ${Math.ceil(Math.max(stats.streak,1)/5)*5} jours`;
  const days=['L','M','M','J','V','S','D'];const daysFull=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];const todayMon=JS_TO_MON[new Date().getDay()];
  if(typeof window._weekOffset==='undefined')window._weekOffset=0;
  const isThisWeek=window._weekOffset===0;
  // ── Utilise dailyCounts (stockage robuste par date ISO) ──
  const wCur=(typeof getDailyWeek==='function')?getDailyWeek(window._weekOffset):[0,0,0,0,0,0,0];
  const mx=Math.max(...wCur,1);
  // Label semaine
  const mondayD=(typeof getMondayOfWeek==='function')?getMondayOfWeek(window._weekOffset):new Date();
  const sundayD=new Date(mondayD);sundayD.setDate(mondayD.getDate()+6);
  const fmtD=(d)=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  const wLabelTxt=isThisWeek?'Cette semaine':`${fmtD(mondayD)} – ${fmtD(sundayD)}`;
  const wLabelEl=document.getElementById('week-label-badge');if(wLabelEl)wLabelEl.textContent=wLabelTxt;
  const wNextBtn=document.getElementById('week-next-btn');if(wNextBtn){wNextBtn.style.opacity=isThisWeek?'0':'1';wNextBtn.style.pointerEvents=isThisWeek?'none':'auto';}
  const wQ=wCur.reduce((a,b)=>a+b,0);
  const wTotalEl=document.getElementById('week-total-label');if(wTotalEl)wTotalEl.textContent=wQ+' questions';
  // Stats sessions de la semaine
  const mondayStr=mondayD.toISOString().split('T')[0];
  const sundayStr=sundayD.toISOString().split('T')[0];
  const weekSessions=(typeof sessionHistory!=='undefined'?sessionHistory:[]).filter(s=>s.date>=mondayStr&&s.date<=sundayStr);
  const wSess=weekSessions.length;
  const wAvg=weekSessions.length>0?Math.round(weekSessions.reduce((s,e)=>s+(e.correct/Math.max(e.total,1)),0)/weekSessions.length*100):null;
  document.getElementById('p-total').textContent=wQ;
  document.getElementById('p-sess').textContent=wSess||0;
  document.getElementById('p-avg').textContent=wAvg!==null?wAvg+'%':'—';
  document.getElementById('wbars').innerHTML=wCur.map((v,i)=>{const isToday=isThisWeek&&i===todayMon;const lbl=(daysFull[i]+(isToday?" (aujourd'hui)":''));if(v===0){return `<div class="wbar inact" style="height:3px;opacity:${isToday?'.5':'.2'};background:${isToday?'var(--primary)':'var(--border-subtle)'}" onmouseenter="showWbarTip(this,0,'${lbl.replace(/'/g,"&#39;")}')" onmouseleave="hideWbarTip()"></div>`;}const h=Math.max(6,Math.round((v/mx)*100));const cls=isToday?'tod':'act';return `<div class="wbar ${cls}" style="height:${h}%" onmouseenter="showWbarTip(this,${v},'${lbl.replace(/'/g,"&#39;")}')" onmouseleave="hideWbarTip()"></div>`;}).join('');
  document.getElementById('dlbls').innerHTML=days.map((d,i)=>`<div class="dlbl" style="${isThisWeek&&i===todayMon?'color:var(--tertiary)':''}">${d}</div>`).join('');
  const el=document.getElementById('p-mastery');
  if(!folders.length){el.innerHTML='<div class="muted">Aucune matière.</div>';return;}
  el.innerHTML=folders.map(f=>{
    const fc=courses.filter(c=>c.folderId===f.id);const fq=questions.filter(q=>fc.some(c=>c.id===q.courseId));
    return `<div class="recap" style="margin-bottom:8px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><div style="width:10px;height:10px;border-radius:50%;background:${f.color}"></div><div class="hf" style="font-size:15px;font-weight:700">${f.name}</div><div style="margin-left:auto;font-size:12px;color:var(--on-sv)">${fq.length} questions</div></div>${fc.map(c=>{const cq=questions.filter(q=>q.courseId===c.id).length;const hardN=questions.filter(q=>q.courseId===c.id&&getDiff(q.id)==='hard').length;return `<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-top:1px solid var(--surf-high)"><span style="font-size:13px;color:var(--on-sv)">${c.name}</span><div style="display:flex;gap:6px;align-items:center">${hardN>0?`<span class="di-badge diff-hard">${hardN}<span class="ms" style="font-size:10px;vertical-align:middle;margin-left:2px">circle</span></span>`:''}<span class="cbadge">${cq}</span></div></div>`;}).join('')}</div>`;
  }).join('');

  // Goal input
  document.getElementById('goal-input').value=dailyGoal||10;
}

function showWbarTip(el,count,label){
  hideWbarTip();
  const tip=document.createElement('div');
  tip.id='wbar-tip-active';
  tip.className='wbar-tip';
  tip.innerHTML=`<div style="font-size:10px;font-weight:600;opacity:.7;margin-bottom:2px">${label||''}</div><div>${count===0?'Aucune question':count+' question'+(count>1?'s':'')}</div>`;
  document.body.appendChild(tip);
  const r=el.getBoundingClientRect();
  tip.style.left=Math.max(6,r.left+r.width/2-tip.offsetWidth/2)+'px';
  tip.style.top=(r.top-tip.offsetHeight-10)+'px';
}
function hideWbarTip(){
  const t=document.getElementById('wbar-tip-active');
  if(t)t.remove();
}
function saveGoal(){
  const v=parseInt(document.getElementById('goal-input').value)||10;
  dailyGoal=Math.max(1,Math.min(5000,v));
  saveAll();showNotif(`Objectif mis à jour : ${dailyGoal} questions/jour ✓`,'ok');renderHome();
}
function resetStats(){showConfirm('Réinitialiser les statistiques ?','Streak, sessions et progression quotidienne seront effacés.','Réinitialiser',()=>{stats={streak:0,lastDate:'',sessions:0,totalAnswered:0,totalCorrect:0,weekly:[0,0,0,0,0,0,0],todayQ:0,todayDate:'',todaySecs:0};saveAll();renderProfil();showNotif('Stats réinitialisées.','');},{icon:'restart_alt'});}

// ════════════════════════════════════════════
// EXPORT / IMPORT
// ════════════════════════════════════════════
// 16 nov. 2026 (v5) : la sauvegarde contient ABSOLUMENT tout ce qui est sur cet appareil :
//  - toutes les clés de la mémoire (localStorage + grande mémoire IndexedDB de kstore.js, images des flashcards comprises) ;
//  - les bases IndexedDB de l'appli : cours reliés aux annales (avec leurs PDF), enregistrements audio.
// Seuls les jetons de connexion (Spotify `sp_*`, compte `sb-*`) restent sur l'appareil. Les amis / le classement sont dans le compte.
const _EXPORT_DBS=['kineplus-cours-annales','kineplus_audio'];
async function _idbNames(){
  const names=_EXPORT_DBS.slice();
  try{if(indexedDB.databases)(await indexedDB.databases()).forEach(d=>{if(d&&d.name&&/^(kine|city)/i.test(d.name)&&names.indexOf(d.name)<0)names.push(d.name);});}catch(e){}
  return names.filter(n=>n!=='citywork-store');
}
function _idbOpenExisting(name){return new Promise(res=>{
  let fresh=false,r;try{r=indexedDB.open(name);}catch(e){res(null);return;}
  r.onupgradeneeded=e=>{if(e.oldVersion===0){fresh=true;try{e.target.transaction.abort();}catch(_){}}};
  r.onsuccess=()=>{if(fresh){try{r.result.close();}catch(_){}res(null);}else res(r.result);};
  r.onerror=e=>{try{e.preventDefault();}catch(_){}res(null);};r.onblocked=()=>res(null);
});}
async function _idbDump(name){
  const d=await _idbOpenExisting(name);if(!d)return null;
  const out={version:d.version,stores:[]};
  try{
    for(const sn of Array.from(d.objectStoreNames)){
      out.stores.push(await new Promise((res,rej)=>{
        const t=d.transaction(sn,'readonly'),st=t.objectStore(sn);
        const meta={name:sn,keyPath:st.keyPath,autoIncrement:st.autoIncrement,indexes:Array.from(st.indexNames).map(n=>{const ix=st.index(n);return{name:n,keyPath:ix.keyPath,unique:ix.unique,multiEntry:ix.multiEntry};})};
        const rk=st.getAllKeys(),rv=st.getAll();
        t.oncomplete=()=>res({meta,keys:rk.result||[],vals:rv.result||[]});t.onerror=t.onabort=()=>rej(t.error);
      }));
    }
  }finally{try{d.close();}catch(_){}}
  return out;
}
function _b64(blob){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const x=fr.result;res(x.slice(x.indexOf(',')+1));};fr.onerror=()=>rej(fr.error);fr.readAsDataURL(blob);});}
function _binEnc(v,jobs){ // fichiers / octets → texte base64 (les tâches asynchrones vont dans `jobs`)
  if(v==null||typeof v!=='object')return v;
  let o=null;
  if(typeof Blob!=='undefined'&&v instanceof Blob){o={__kbin:'blob',type:v.type||'',name:v.name||'',d:''};jobs.push(_b64(v).then(x=>{o.d=x;}));return o;}
  if(v instanceof ArrayBuffer){o={__kbin:'ab',d:''};jobs.push(_b64(new Blob([v])).then(x=>{o.d=x;}));return o;}
  if(ArrayBuffer.isView(v)){o={__kbin:v.constructor.name,d:''};jobs.push(_b64(new Blob([v])).then(x=>{o.d=x;}));return o;}
  if(v instanceof Date)return{__kbin:'date',d:v.toISOString()};
  if(Array.isArray(v))return v.map(x=>_binEnc(x,jobs));
  o={};for(const k of Object.keys(v))o[k]=_binEnc(v[k],jobs);return o;
}
function _binDec(v){
  if(v==null||typeof v!=='object')return v;
  if(Array.isArray(v)){for(let i=0;i<v.length;i++)v[i]=_binDec(v[i]);return v;}
  if(typeof v.__kbin==='string'&&typeof v.d==='string'){
    if(v.__kbin==='date')return new Date(v.d);
    const bin=atob(v.d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    if(v.__kbin==='blob'){try{return v.name?new File([u],v.name,{type:v.type}):new Blob([u],{type:v.type});}catch(e){return new Blob([u],{type:v.type});}}
    if(v.__kbin==='ab')return u.buffer;
    const C=window[v.__kbin];try{return typeof C==='function'&&C!==Uint8Array?new C(u.buffer):u;}catch(e){return u;}
  }
  for(const k in v)v[k]=_binDec(v[k]);return v;
}
function _idbRestore(name,dump,noVersion){return new Promise(res=>{
  let r;try{r=noVersion?indexedDB.open(name):indexedDB.open(name,dump.version||1);}catch(e){res(0);return;}
  r.onupgradeneeded=()=>{const d=r.result;(dump.stores||[]).forEach(st=>{const m=st.meta||{};if(!m.name||d.objectStoreNames.contains(m.name))return;
    const opt={};if(m.keyPath!=null)opt.keyPath=m.keyPath;if(m.autoIncrement)opt.autoIncrement=true;
    const os=d.createObjectStore(m.name,opt);(m.indexes||[]).forEach(ix=>{try{os.createIndex(ix.name,ix.keyPath,{unique:!!ix.unique,multiEntry:!!ix.multiEntry});}catch(e){}});});};
  r.onblocked=()=>res(0);
  r.onerror=e=>{try{e.preventDefault();}catch(_){}if(!noVersion)_idbRestore(name,dump,true).then(res);else res(0);};
  r.onsuccess=()=>{const d=r.result;
    const sts=(dump.stores||[]).filter(st=>st.meta&&d.objectStoreNames.contains(st.meta.name));
    if(!sts.length){d.close();res(0);return;}
    let n=0;
    try{
      const t=d.transaction(sts.map(st=>st.meta.name),'readwrite');
      sts.forEach(st=>{const os=t.objectStore(st.meta.name);(st.rows||[]).forEach(row=>{try{const val=_binDec(row[1]);if(os.keyPath!=null)os.put(val);else os.put(val,row[0]);n++;}catch(e){}});});
      t.oncomplete=()=>{d.close();res(n);};t.onerror=t.onabort=()=>{d.close();res(0);};
    }catch(e){try{d.close();}catch(_){}res(0);}
  };
});}
async function exportData(){
  if(exportData._busy)return;exportData._busy=true;
  try{
    showNotif('Préparation de la sauvegarde complète…','');
    await new Promise(r=>setTimeout(r,30));
    const raw={};
    const keys=window.KStore?KStore.keys():Object.keys(localStorage);
    // lsRaw (data.js) : données décompressées → la sauvegarde reste du JSON lisible
    keys.forEach(k=>{if(/^sp_/.test(k)||/^sb-/.test(k)||/^kp_sync_/.test(k)||k==='kineplus-auth')return;   /* jetons de connexion : jamais dans un fichier */
      const v=typeof LZ_KEYS!=='undefined'&&LZ_KEYS.has(k)&&typeof lsRaw==='function'?lsRaw(k):localStorage.getItem(k);if(v!=null)raw[k]=v;});
    const parts=['{"_version":5,"_app":"City Work","_exportDate":'+JSON.stringify(new Date().toISOString())+',"_raw":',JSON.stringify(raw),',"_idb":{'];
    let nDb=0,nRows=0;
    for(const name of await _idbNames()){
      let dump=null;try{dump=await _idbDump(name);}catch(e){console.warn('[export]',name,e);}
      if(!dump)continue;
      parts.push((nDb++?',':'')+JSON.stringify(name)+':{"version":'+dump.version+',"stores":[');
      for(let i=0;i<dump.stores.length;i++){
        const st=dump.stores[i];
        parts.push((i?',':'')+'{"meta":'+JSON.stringify(st.meta)+',"rows":[');
        for(let j=0;j<st.keys.length;j++){
          const jobs=[],enc=_binEnc(st.vals[j],jobs);await Promise.all(jobs);
          parts.push((j?',':'')+JSON.stringify([st.keys[j],enc]));st.vals[j]=null;nRows++;
        }
        parts.push(']}');
      }
      parts.push(']}');
    }
    parts.push('}}');
    const blob=new Blob(parts,{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`citywork_sauvegarde_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(()=>URL.revokeObjectURL(url),60000);
    const mo=typeof kineFmtMo==='function'?' · '+kineFmtMo(blob.size):'';
    showNotif(`Sauvegarde complète exportée : ${Object.keys(raw).length} éléments${nRows?` + ${nRows} fichier${nRows>1?'s':''} (cours reliés aux annales, PDF, enregistrements)`:''}${mo}`,'ok');
  }catch(err){console.error(err);showNotif('Export impossible : '+(err&&err.message||err),'err');}
  finally{exportData._busy=false;}
}
function importData(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const data=JSON.parse(e.target.result);
      // Nouveau format v4 (sauvegarde complète)
      if(data._raw){
        const keys=Object.keys(data._raw);
        const dbs=data._idb&&typeof data._idb==='object'?Object.keys(data._idb):[];
        let nFiles=0;dbs.forEach(n=>(data._idb[n].stores||[]).forEach(st=>{nFiles+=(st.rows||[]).length;}));
        showConfirm('Importer toutes les données ?',`${keys.length} éléments${nFiles?` et ${nFiles} fichier${nFiles>1?'s':''} (cours reliés aux annales, PDF, enregistrements)`:''} — matières, annales, flashcards, cartes mentales, ville, statistiques, réglages… Tes données actuelles seront remplacées.`,'Importer',async()=>{
          window._kpImporting=true;   // plus aucun enregistrement automatique ne doit écraser ce qu'on importe
          showNotif('Import en cours…','');
          let fail=0;keys.forEach(k=>{try{if(typeof lsSet==='function'&&typeof LZ_KEYS!=='undefined'&&LZ_KEYS.has(k))lsSet(k,data._raw[k]);else localStorage.setItem(k,data._raw[k]);}catch(err){fail++;}});
          for(const n of dbs){try{await _idbRestore(n,data._idb[n]);}catch(err){fail++;}}
          try{if(window.KStore)await KStore.flush();}catch(err){}
          showNotif(fail?`Données importées, sauf ${fail} élément${fail>1?'s':''} (mémoire pleine). Rechargement…`:'Tout est importé ! Rechargement…','ok');
          setTimeout(()=>location.reload(),900);
        },{icon:'upload',danger:false});
      // Ancien format v1-v3 (rétrocompatibilité)
      } else if(data.folders&&data.questions){
        showConfirm('Importer ces données ?',`${data.questions.length} questions et ${data.folders.length} matières. Tes données actuelles seront remplacées.`,'Importer',()=>{
          folders=data.folders||[];subFolders=data.subFolders||[];courses=data.courses||[];questions=data.questions||[];
          stats=data.stats||stats;diffData=data.diffData||{};
          if(data.dailyGoal)dailyGoal=data.dailyGoal;
          saveAll();renderHome();
          showNotif(`Importé — ${questions.length} questions restaurées !`,'ok');
        },{icon:'upload',danger:false});
      // Format seed.json (clés kcu_* avec valeurs JSON en string)
      } else if(Object.keys(data).some(k=>k.startsWith('kcu_')||k.startsWith('kp_'))){
        const keys=Object.keys(data).filter(k=>k.startsWith('kcu_')||k.startsWith('kp_'));
        showConfirm('Importer toutes les données ?',`${keys.length} entrées détectées. Tes données actuelles seront remplacées.`,'Importer',()=>{
          window._kpImporting=true;keys.forEach(k=>{if(data[k]!=null)localStorage.setItem(k,data[k]);});
          showNotif('Données importées ! Rechargement…','ok');
          setTimeout(()=>{if(window.KStore)KStore.reload();else location.reload();},900);
        },{icon:'upload',danger:false});
      } else {
        throw new Error('Format de fichier non reconnu.');
      }
    }catch(err){showNotif('Fichier invalide : '+err.message,'err');}
  };
  reader.readAsText(file);input.value='';
}

// ════════════════════════════════════════════
// MANAGE — hiérarchie navigable
// ════════════════════════════════════════════
// _mgLevel: 'folders' | 'courses' | 'questions'
let _mgLevel='folders';
let _mgSelFolder=null;
let _mgSelCourse=null;

function renderManage(){
  document.getElementById('mg-txt').textContent=`${questions.length} questions · ${courses.length} cours · ${subFolders.length} dossiers · ${folders.length} matières`;
  _mgLevel='folders';_mgSelFolder=null;_mgSelCourse=null;
  _mgRenderLevel();
}

function _mgRenderLevel(){
  const el=document.getElementById('mglist');
  if(!el)return;
  if(_mgLevel==='folders') _mgRenderFolders(el);
  else if(_mgLevel==='courses') _mgRenderCourses(el);
  else if(_mgLevel==='questions') _mgRenderQuestions(el);
}

function _mgFolderQCount(fid){
  const cids=new Set(courses.filter(c=>c.folderId===fid).map(c=>c.id));
  return questions.filter(q=>cids.has(q.courseId)).length;
}
function _mgCourseQCount(cid){
  return questions.filter(q=>q.courseId===cid).length;
}

function _mgDeleteFolder(fid,fname){
  showConfirm(
    `Supprimer "${fname}" ?`,
    'Tous les cours et questions de cette matière seront supprimés définitivement.',
    'Supprimer',
    ()=>{
      const cids=new Set(courses.filter(c=>c.folderId===fid).map(c=>c.id));
      const sfids=new Set(subFolders.filter(sf=>sf.folderId===fid).map(sf=>sf.id));
      questions=questions.filter(q=>!cids.has(q.courseId));
      courses=courses.filter(c=>c.folderId!==fid);
      subFolders=subFolders.filter(sf=>sf.folderId!==fid);
      folders=folders.filter(f=>f.id!==fid);
      saveAll();
      renderManage();
      showNotif(`"${fname}" supprimée.`,'ok');
    },
    {icon:'warning'}
  );
}
function _mgRenderFolders(el){
  if(!folders.length){
    el.innerHTML='<div class="empty"><div class="eico"><span class="ms" style="font-size:42px">folder_open</span></div><div class="ettl">Aucune matière</div></div>';return;
  }
  el.innerHTML=`<div style="display:flex;flex-direction:column;gap:8px">`+
    folders.map(f=>{
      const qc=_mgFolderQCount(f.id);
      const cc=courses.filter(c=>c.folderId===f.id).length;
      const diff=questions.filter(q=>courses.filter(c=>c.folderId===f.id).some(c=>c.id===q.courseId)&&getDiff(q.id)==='hard').length;
      return `<div class="mg-row" style="cursor:default">
        <div style="width:10px;height:10px;border-radius:50%;background:${f.color||'var(--primary)'};flex-shrink:0"></div>
        <div style="flex:1;min-width:0;cursor:pointer" onclick="_mgSelFolder='${f.id}';_mgLevel='courses';_mgRenderLevel()">
          <div class="mg-row-title">${escapeHTML(f.name)}</div>
          <div class="mg-row-sub">${cc} cours · ${qc} questions${diff>0?` · <span style="color:var(--error)">${diff} difficiles</span>`:''}</div>
        </div>
        <button onclick="event.stopPropagation();_mgDeleteFolder('${f.id}','${f.name.replace(/'/g,"\\'")}')" style="background:none;border:none;padding:6px;cursor:pointer;color:var(--on-sv);opacity:.5;border-radius:8px;transition:opacity .15s,color .15s" onmouseenter="this.style.opacity='1';this.style.color='var(--error)'" onmouseleave="this.style.opacity='.5';this.style.color='var(--on-sv)'">
          <span class="ms" style="font-size:18px">delete</span>
        </button>
        <span class="ms" style="font-size:18px;color:var(--on-sv);cursor:pointer" onclick="_mgSelFolder='${f.id}';_mgLevel='courses';_mgRenderLevel()">chevron_right</span>
      </div>`;
    }).join('')+`</div>`;
}

function _mgRenderCourses(el){
  const f=folders.find(x=>x.id===_mgSelFolder);
  if(!f){_mgLevel='folders';_mgRenderLevel();return;}
  // Group by subfolder
  const direct=courses.filter(c=>c.folderId===_mgSelFolder&&!c.subFolderId);
  const sfs=subFolders.filter(sf=>sf.folderId===_mgSelFolder);
  const totalQ=_mgFolderQCount(_mgSelFolder);

  let html=`<button class="mg-back-btn" onclick="_mgLevel='folders';_mgRenderLevel()">
    <span class="ms" style="font-size:15px">arrow_back</span> Matières
  </button>
  <div class="mg-breadcrumb">
    <span style="width:9px;height:9px;border-radius:50%;background:${f.color||'var(--primary)'};display:inline-block;margin-right:5px"></span>
    ${escapeHTML(f.name)} <span style="color:var(--on-sv);font-weight:400">· ${totalQ} questions</span>
  </div>
  <div style="display:flex;flex-direction:column;gap:8px">`;

  // Sous-dossiers (fermés par défaut)
  sfs.forEach(sf=>{
    const sfCourses=courses.filter(c=>c.subFolderId===sf.id);
    const sfQ=sfCourses.reduce((s,c)=>s+_mgCourseQCount(c.id),0);
    const uid_sf='sfrows-'+sf.id;
    html+=`<div class="mg-row mg-row-sf" style="cursor:default">
      <span class="ms" style="font-size:16px;color:var(--primary);cursor:pointer" onclick="
        const r=document.getElementById('${uid_sf}');
        const ico=document.getElementById('sficon-${sf.id}');
        const open=r.style.display!=='none'&&r.style.display!=='';
        r.style.display=open?'none':'flex';
        if(ico)ico.style.transform=open?'':'rotate(180deg)';
      ">folder</span>
      <div style="flex:1;min-width:0;cursor:pointer" onclick="
        const r=document.getElementById('${uid_sf}');
        const ico=document.getElementById('sficon-${sf.id}');
        const open=r.style.display!=='none'&&r.style.display!=='';
        r.style.display=open?'none':'flex';
        if(ico)ico.style.transform=open?'':'rotate(180deg)';
      ">
        <div class="mg-row-title">${escapeHTML(sf.name)}</div>
        <div class="mg-row-sub">${sfCourses.length} cours · ${sfQ} questions</div>
      </div>
      <button onclick="event.stopPropagation();_mgDeleteSF('${sf.id}','${sf.name.replace(/'/g,"\\'")}')" style="background:none;border:none;padding:6px;cursor:pointer;color:var(--on-sv);opacity:.5;border-radius:8px;transition:opacity .15s,color .15s" onmouseenter="this.style.opacity='1';this.style.color='var(--error)'" onmouseleave="this.style.opacity='.5';this.style.color='var(--on-sv)'">
        <span class="ms" style="font-size:17px">delete</span>
      </button>
      <span class="ms" id="sficon-${sf.id}" style="font-size:18px;color:var(--on-sv);transition:transform .2s;cursor:pointer" onclick="
        const r=document.getElementById('${uid_sf}');
        const open=r.style.display!=='none'&&r.style.display!=='';
        r.style.display=open?'none':'flex';
        this.style.transform=open?'':'rotate(180deg)';
      ">expand_more</span>
    </div>
    <div id="${uid_sf}" style="display:none;flex-direction:column;gap:6px;margin-left:18px;margin-bottom:4px">
      ${sfCourses.map(c=>_mgCourseRow(c)).join('')}
    </div>`;
  });

  // Cours directs
  if(direct.length){
    if(sfs.length) html+=`<div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--on-sv);padding:4px 2px;margin-top:4px">Cours directs</div>`;
    html+=direct.map(c=>_mgCourseRow(c)).join('');
  }

  html+=`</div>`;
  el.innerHTML=html;
}

function _mgCourseRow(c){
  const qc=_mgCourseQCount(c.id);
  const hard=questions.filter(q=>q.courseId===c.id&&getDiff(q.id)==='hard').length;
  return `<div class="mg-row" onclick="_mgSelCourse='${c.id}';_mgLevel='questions';_mgRenderLevel()">
    <span class="ms" style="font-size:16px;color:var(--on-sv)">menu_book</span>
    <div style="flex:1;min-width:0">
      <div class="mg-row-title">${escapeHTML(c.name)}</div>
      <div class="mg-row-sub">${qc} questions${hard>0?` · <span style="color:var(--error)">${hard} difficiles</span>`:''}</div>
    </div>
    <span class="ms" style="font-size:18px;color:var(--on-sv)">chevron_right</span>
  </div>`;
}

let _mgSelectedQs=new Set();

function _mgToggleSelectQ(qid){
  if(_mgSelectedQs.has(qid)){_mgSelectedQs.delete(qid);}else{_mgSelectedQs.add(qid);}
  _mgUpdateSelBar();
  // toggle visual
  const row=document.getElementById('mgq-'+qid);
  if(row)row.style.background=_mgSelectedQs.has(qid)?'color-mix(in srgb,var(--error) 8%,var(--surface))':'';
  const cb=document.getElementById('mgcb-'+qid);
  if(cb)cb.style.background=_mgSelectedQs.has(qid)?'var(--error)':'';
}
function _mgToggleSelectAll(){
  const qs=questions.filter(q=>q.courseId===_mgSelCourse);
  const allSelected=_mgSelectedQs.size===qs.length&&qs.length>0;
  if(allSelected){_mgSelectedQs.clear();}
  else{qs.forEach(q=>_mgSelectedQs.add(q.id));}
  // Mise à jour visuelle sans re-rendre
  qs.forEach(q=>{
    const row=document.getElementById('mgq-'+q.id);
    const cb=document.getElementById('mgcb-'+q.id);
    const sel=_mgSelectedQs.has(q.id);
    if(row)row.style.background=sel?'color-mix(in srgb,var(--error) 8%,var(--surface))':'';
    if(cb)cb.style.background=sel?'var(--error)':'';
  });
  _mgUpdateSelBar();
}
function _mgUpdateSelBar(){
  const n=_mgSelectedQs.size;
  const total=questions.filter(q=>q.courseId===_mgSelCourse).length;
  const allSel=n===total&&total>0;
  const countEl=document.getElementById('mg-sel-count');
  if(countEl)countEl.textContent=n===0?`Tout sélectionner (${total})`:`${n} sélectionnée${n>1?'s':''} / ${total}`;
  const delBtn=document.getElementById('mg-sel-del');
  if(delBtn)delBtn.style.display=n>0?'flex':'none';
  const allCb=document.getElementById('mg-sel-all-cb');
  if(allCb){
    allCb.style.background=allSel?'var(--error)':'';
    allCb.style.borderColor=allSel?'var(--error)':'var(--border-subtle)';
    const chk=allCb.querySelector('.ms');
    if(chk)chk.style.opacity=allSel?'1':'0';
  }
}
function _mgDeleteSelected(){
  const n=_mgSelectedQs.size;
  if(!n)return;
  showConfirm(`Supprimer ${n} question${n>1?'s':''} ?`,'Ces questions seront supprimées définitivement.',`Supprimer ${n}`,()=>{
    questions=questions.filter(q=>!_mgSelectedQs.has(q.id));
    _mgSelectedQs.clear();
    saveAll();
    _mgRenderLevel();
    showNotif(`${n} question${n>1?'s':''} supprimée${n>1?'s':''}.`,'ok');
  },{icon:'delete'});
}
function _mgDeleteSF(sfid, sfname){
  const sfCourses=courses.filter(c=>c.subFolderId===sfid);
  const nq=questions.filter(q=>sfCourses.some(c=>c.id===q.courseId)).length;
  showConfirm(`Supprimer "${sfname}" ?`,`${sfCourses.length} cours et ${nq} questions seront supprimés définitivement.`,'Supprimer',()=>{
    const cids=new Set(sfCourses.map(c=>c.id));
    questions=questions.filter(q=>!cids.has(q.courseId));
    courses=courses.filter(c=>c.subFolderId!==sfid);
    subFolders=subFolders.filter(sf=>sf.id!==sfid);
    saveAll();_mgRenderLevel();showNotif(`"${sfname}" supprimé.`,'ok');
  },{icon:'warning'});
}
function _mgRenderQuestions(el){
  const c=courses.find(x=>x.id===_mgSelCourse);
  const f=c?folders.find(x=>x.id===c.folderId):null;
  const sf=c&&c.subFolderId?subFolders.find(x=>x.id===c.subFolderId):null;
  const qs=questions.filter(q=>q.courseId===_mgSelCourse);
  _mgSelectedQs=new Set(); // reset selection on re-render

  let html=`<button class="mg-back-btn" onclick="_mgLevel='courses';_mgRenderLevel()">
    <span class="ms" style="font-size:15px">arrow_back</span> ${escapeHTML(f?f.name:'')}${sf?' › '+escapeHTML(sf.name):''}
  </button>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
    <div class="mg-breadcrumb" style="margin-bottom:0">${escapeHTML(c?c.name:'?')} <span style="color:var(--on-sv);font-weight:400">· ${qs.length} questions</span></div>
  </div>`;

  if(!qs.length){
    html+=`<div class="empty" style="padding:32px 0"><div class="ettl">Aucune question dans ce cours</div></div>`;
    el.innerHTML=html;return;
  }

  // Barre de sélection
  html+=`<div id="mg-sel-bar" style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--surf-low);border-radius:12px;margin-bottom:10px;cursor:pointer" onclick="_mgToggleSelectAll()">
    <div id="mg-sel-all-cb" style="width:18px;height:18px;border-radius:5px;border:2px solid var(--border-subtle);flex-shrink:0;transition:background .15s;display:flex;align-items:center;justify-content:center">
      <span class="ms" style="font-size:12px;color:#fff">check</span>
    </div>
    <span id="mg-sel-count" style="font-size:13px;font-weight:600;color:var(--on-sv);flex:1">Tout sélectionner (${qs.length})</span>
    <button id="mg-sel-del" onclick="event.stopPropagation();_mgDeleteSelected()" style="display:none;align-items:center;gap:5px;padding:5px 12px;background:var(--error);color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">
      <span class="ms" style="font-size:14px">delete</span> Supprimer
    </button>
  </div>
  <div style="display:flex;flex-direction:column;gap:6px">`;

  html+=qs.map(q=>{
    const diff=getDiff(q.id);
    const diffColors={hard:'var(--error)',medium:'var(--gold)',easy:'var(--tertiary)',acquired:'#3b82f6',new:'var(--on-sv)'};
    const diffDots={hard:'<i class="kh-dot" style="--d:var(--error)"></i>',medium:'<i class="kh-dot" style="--d:var(--gold)"></i>',easy:'<i class="kh-dot" style="--d:#12A35E"></i>',acquired:'<i class="kh-dot" style="--d:var(--primary)"></i>',new:'<i class="kh-dot" style="--d:var(--outline-v)"></i>'};
    const isSel=_mgSelectedQs.has(q.id);
    return `<div class="qi" id="mgq-${q.id}" style="${isSel?'background:color-mix(in srgb,var(--error) 8%,var(--surface))':''}">
      <div id="mgcb-${q.id}" onclick="_mgToggleSelectQ('${q.id}')" style="width:16px;height:16px;border-radius:4px;border:2px solid var(--border-subtle);flex-shrink:0;cursor:pointer;margin-right:4px;transition:background .15s;${isSel?'background:var(--error)':''}"></div>
      <div style="flex:1;min-width:0;cursor:pointer" onclick="_mgToggleSelectQ('${q.id}')">
        <div class="qtxt">${q.question.substring(0,90)}${q.question.length>90?'…':''}</div>
        <div class="qmeta" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span>✓ ${q.answers[q.correct].substring(0,50)}${q.answers[q.correct].length>50?'…':''}</span>
          ${q.expl?`<span class="ms" style="font-size:11px;color:var(--gold)">lightbulb</span>`:''}
          <span style="font-size:10px;color:${diffColors[diff]||'var(--on-sv)'}">${diffDots[diff]||''} ${diff==='new'?'Nouveau':diff==='hard'?'Difficile':diff==='medium'?'Moyen':diff==='easy'?'Facile':'Acquise'}</span>
        </div>
      </div>
      <div class="qbtns">
        <button class="bico" onclick="openEQ('${q.id}')"><span class="ms" style="font-size:16px">edit</span></button>
        <button class="bico del" onclick="event.stopPropagation();delQ('${q.id}');_mgRenderLevel()"><span class="ms" style="font-size:16px">delete</span></button>
      </div>
    </div>`;
  }).join('');

  html+=`</div>`;
  el.innerHTML=html;
}

function clearAll(){showConfirm('Supprimer TOUTES les données ?','Matières, cours, questions et statistiques seront effacés définitivement.','Tout supprimer',()=>{folders=[];subFolders=[];courses=[];questions=[];diffData={};saveAll();renderManage();showNotif('Tout supprimé.','');},{icon:'warning'});}

function mgSwitchTab(tab){
  if(tab==='settings'){const saved=parseInt(localStorage.getItem('kp_brightness')||'100');const sl=document.getElementById('brightness-slider');const lb=document.getElementById('brightness-val');if(sl)sl.value=saved;if(lb)lb.textContent=saved+'%';}
  const isSettings=tab==='settings';
  document.getElementById('mg-panel-settings').style.display=isSettings?'':'none';
  document.getElementById('mg-panel-questions').style.display=isSettings?'none':'';
  document.getElementById('mg-tab-settings').style.cssText=isSettings?
    'flex:1;padding:8px 12px;border:none;background:var(--surface);border-radius:9px;font-size:13px;font-weight:700;color:var(--on-surface);cursor:pointer;transition:all .2s;box-shadow:0 1px 4px rgba(0,0,0,.1)':
    'flex:1;padding:8px 12px;border:none;background:transparent;border-radius:9px;font-size:13px;font-weight:600;color:var(--on-sv);cursor:pointer;transition:all .2s';
  document.getElementById('mg-tab-questions').style.cssText=isSettings?
    'flex:1;padding:8px 12px;border:none;background:transparent;border-radius:9px;font-size:13px;font-weight:600;color:var(--on-sv);cursor:pointer;transition:all .2s':
    'flex:1;padding:8px 12px;border:none;background:var(--surface);border-radius:9px;font-size:13px;font-weight:700;color:var(--on-surface);cursor:pointer;transition:all .2s;box-shadow:0 1px 4px rgba(0,0,0,.1)';
  if(!isSettings){_mgLevel='folders';_mgRenderLevel();}
}
function _renderMgThemeGrid(){
  const grid=document.getElementById('mg-theme-grid');
  if(!grid)return;
  grid.style.cssText='';
  grid.innerHTML=_themePickerHTML(true);
  _syncThemePickers();
}
function _initMgSettings(){
  // Pre-fill identity
  const fn=document.getElementById('mg-firstname');
  const pr=document.getElementById('mg-promo');
  if(fn)fn.value=localStorage.getItem('kp_firstname')||'';
  if(pr)pr.value=localStorage.getItem('kp_promo')||'';
  // Pre-fill goal
  const gi=document.getElementById('goal-input-mg');
  if(gi)gi.value=dailyGoal||10;
  // Render theme grid
  _renderMgThemeGrid();
  const spt=document.getElementById('kp-spotify-toggle');if(spt)spt.checked=spotifyEnabled();
}
function saveGoalMg(){
  const v=parseInt(document.getElementById('goal-input-mg').value)||10;
  dailyGoal=Math.max(1,Math.min(5000,v));
  saveAll();showNotif(`Objectif mis à jour : ${dailyGoal} questions/jour ✓`,'ok');renderHome();
}
function saveMgIdentity(){
  const fn=document.getElementById('mg-firstname');
  const pr=document.getElementById('mg-promo');
  if(fn)localStorage.setItem('kp_firstname',fn.value.trim());
  if(pr)localStorage.setItem('kp_promo',pr.value.trim());
  updateIdentityPreview();
  showNotif('Profil mis à jour ✓','ok');
}

// ════════════════════════════════════════════
// NOTIF
// ════════════════════════════════════════════
let nt;
function showNotif(msg,type){const el=document.getElementById('notif');el.textContent=msg;el.className='notif show'+(type?' '+type:'');clearTimeout(nt);nt=setTimeout(()=>el.classList.remove('show'),3500);}

// ════════════════════════════════════════════
// THEME SYSTEM — classic · midnight · crimson · ivory · rose · bordeaux
// ════════════════════════════════════════════
// Depuis le 15 nov. 2026 : UN seul design (« Cobalt »). Le thème = mode clair/sombre ; la couleur d'accent est à part (kp_accent).
const THEMES = ['cobalt','cobalt-dark'];
/* v205 : en sombre, ambre, olive, sarcelle, cyan et ciel étaient trop clairs pour le texte blanc des boutons */
const ACCENTS = [
  {id:'bleu',name:'Bleu cobalt',c:'#2B5CFF'},{id:'indigo',name:'Indigo',c:'#4F46E5',d:'#6366F1'},{id:'violet',name:'Violet',c:'#7C3AED'},
  {id:'fuchsia',name:'Fuchsia',c:'#C026D3',d:'#D946EF'},{id:'rose',name:'Rose',c:'#DB2777'},{id:'rouge',name:'Framboise',c:'#E11D48'},
  {id:'corail',name:'Corail',c:'#E5484D',d:'#F2555A'},{id:'orange',name:'Orange',c:'#EA580C'},{id:'ambre',name:'Ambre',c:'#BF7206',d:'#C97A06'},
  {id:'olive',name:'Olive',c:'#4D7C0F',d:'#5F8A14'},{id:'vert',name:'Émeraude',c:'#059669'},{id:'teal',name:'Sarcelle',c:'#0D9488'},
  {id:'cyan',name:'Cyan',c:'#0891B2'},{id:'ciel',name:'Ciel',c:'#0284C7'},{id:'ardoise',name:'Ardoise',c:'#475569',d:'#64748B'}
];
// Couleurs d'accent avec leurs propres règles dans cobalt.css ; les autres (et la couleur perso) passent par --kc-acc
const ACCENTS_CSS = ['bleu','rose','rouge','violet','vert','orange'];
// Anciens thèmes → [couleur d'accent, mode] (conversion automatique, une seule fois)
const OLD_THEMES = {classic:['bleu',0],midnight:['violet',1],crimson:['rouge',1],ivory:['orange',0],rose:['rose',0],bordeaux:['rose',1],
  poudre:['rose',0],cerise:['rouge',1],lilas:['violet',0],prune:['violet',1],saumon:['orange',0],grenat:['orange',1],peche:['orange',0]};
const THEME_ICONS = {cobalt:'light_mode','cobalt-dark':'dark_mode'};
const THEME_TOOLTIPS = {cobalt:'Apparence','cobalt-dark':'Apparence'};

const LAYOUTS = ['a','b','c','d','e'];
const LAYOUT_NAMES = {a:'Équilibré',b:'Éditorial',c:'Dense',d:'Minimal',e:'Zen'};
const LAYOUT_DESCS = {
  a:'Nav + panneau activité',
  b:'Héros typographique côté gauche',
  c:'Deux côtés remplis de widgets',
  d:'Rail d\'icônes + colonne slim',
  e:'Sans sidebar gauche, méta discrète'
};

const QUOTES = [
  {text:"La répétition espacée, c'est la mémoire qui choisit ce qui reste.", cite:"Conseil du jour"},
  {text:"La constance fait le thérapeute.", cite:"City Work"},
  {text:"Un kiné ne soigne pas, il réapprend au corps à fonctionner.", cite:"Conseil du jour"},
  {text:"La douleur est une alerte, pas une sentence.", cite:"Physiologie"},
  {text:"Comprendre avant d'agir : la clé de la thérapie manuelle.", cite:"Conseil du jour"},
  {text:"Chaque session compte. La progression est dans la régularité.", cite:"City Work"},
  {text:"La mémoire se consolide pendant le sommeil. Révisez le soir.", cite:"Neurosciences"},
  {text:"Tester sa mémoire vaut mieux que la relire. Active recall.", cite:"Conseil du jour"},
  {text:"Le corps garde la mémoire de ce que l'esprit oublie.", cite:"Psychosomatique"},
  {text:"Réviser peu mais souvent : la loi de la mémoire à long terme.", cite:"City Work"},
  {text:"Soigner avec ses mains commence par comprendre avec sa tête.", cite:"Conseil du jour"},
  {text:"Réapprendre à bouger, c'est réapprendre à vivre.", cite:"Kinésithérapie"},
  {text:"Une question difficile aujourd'hui, une réponse certaine demain.", cite:"Conseil du jour"},
  {text:"La maîtrise est la somme de toutes les petites habitudes.", cite:"City Work"},
];

function getTodayQuote(){
  const d=new Date();
  const day=Math.floor((d-new Date(d.getFullYear(),0,0))/(864e5));
  return QUOTES[day%QUOTES.length];
}

function buildHeatmapCells(){
  const counts={};
  Object.values(diffData).forEach(d=>{
    if(d.lastDate) counts[d.lastDate]=(counts[d.lastDate]||0)+1;
  });
  const today=new Date();
  const wk=getDailyWeek(0);
  wk.forEach((n,monIdx)=>{
    if(!n)return;
    const d=new Date(today);
    const todayMon=JS_TO_MON[today.getDay()];
    d.setDate(today.getDate()-(todayMon-monIdx));
    const key=d.toISOString().slice(0,10);
    counts[key]=Math.max(counts[key]||0,n);
  });
  const todayKey=today.toISOString().slice(0,10);
  // Build exam date map
  const examDates={};
  getExamsV2().forEach(ex=>{
    if(ex.date) examDates[ex.date]=(examDates[ex.date]?examDates[ex.date]+', ':'')+ex.name;
  });
  const cells=[];
  for(let i=90;i>=0;i--){
    const d=new Date(today);
    d.setDate(today.getDate()-i);
    const key=d.toISOString().slice(0,10);
    const n=counts[key]||0;
    const level=n===0?0:n<3?1:n<8?2:n<20?3:4;
    cells.push({level,isToday:key===todayKey,isExam:!!examDates[key],examName:examDates[key]||'',isFuture:i<0||key>todayKey});
  }
  return cells;
}

// ── Multi-exam system (v2) ─────────────────────────────────
function getExamsV2(){
  let raw=localStorage.getItem('kp_exams_v2');
  if(raw){try{return JSON.parse(raw);}catch(e){}}
  // Migrate from old single-exam system
  const exams=[];
  const d=localStorage.getItem('kp_exam_date');
  if(d){
    exams.push({id:'_main',name:localStorage.getItem('kp_exam_name')||'Concours',date:d,folderIds:JSON.parse(localStorage.getItem('kp_exam_folders')||'[]')});
  }
  // Also import partielGroups with examDate
  (typeof partielGroups!=='undefined'?partielGroups:[]).forEach(g=>{
    if(g.examDate && !exams.find(e=>e.name===g.name&&e.date===g.examDate)){
      exams.push({id:'_pg_'+g.id,name:g.name,date:g.examDate,folderIds:g.folderIds||[]});
    }
  });
  if(exams.length) saveExamsV2(exams);
  return exams;
}
function saveExamsV2(exams,noSync){
  localStorage.setItem('kp_exams_v2',JSON.stringify(exams));
  if(!noSync&&typeof window.kcExamSync==='function')try{window.kcExamSync('exam');}catch(e){console.warn('[examens]',e);}   /* v212 : agenda → « Mes partiels » */
}
function deleteExamV2(id){
  if(window.kcExamGone)window.kcExamGone(getExamsV2().find(e=>e.id===id));   /* v212 */
  const exams=getExamsV2().filter(e=>e.id!==id);
  saveExamsV2(exams,true);
  renderDesktopSidebar();
  if(typeof renderHome==='function')renderHome();
}
function openExamManager(){
  _renderExamManagerModal();
  openModal('modal-exam-manager');
}
let _examEditingId=null;
function _renderExamManagerModal(){
  const exams=getExamsV2();
  const today=new Date();today.setHours(0,0,0,0);
  const activeFolders=(typeof folders!=='undefined'?folders:[]).filter(f=>f.type!=='annales'&&(typeof isFolderArchived!=='function'||!isFolderArchived(f.id)));
  const listHTML=exams.length?exams.map(ex=>{
    const d=new Date(ex.date);d.setHours(0,0,0,0);
    const days=Math.round((d-today)/864e5);
    const urgColor=days<=0?'var(--error)':days<=7?'var(--error)':days<=30?'var(--gold)':'var(--primary)';
    const label=days<0?'Passé':days===0?'Aujourd\'hui':days===1?'Demain':`J−${days}`;
    const fNames=(ex.folderIds||[]).map(fid=>{const f=activeFolders.find(x=>x.id===fid);return f?`<span style="display:inline-flex;align-items:center;gap:3px;background:var(--surf-mid);border-radius:20px;padding:1px 6px;font-size:9px;font-weight:600"><span style="width:5px;height:5px;border-radius:50%;background:${f.color||'var(--primary)'};flex-shrink:0"></span>${f.name}</span>`:''}).filter(Boolean).join(' ');
    return `<div style="border:1.5px solid var(--border-subtle);border-radius:12px;padding:12px;margin-bottom:8px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="flex:1;min-width:0">
          <div style="font-weight:800;font-size:13px;color:var(--on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ex.name}</div>
          <div style="font-size:11px;color:${urgColor};font-weight:700;margin-top:2px">${label} · ${new Date(ex.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})}</div>
          ${fNames?`<div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:6px">${fNames}</div>`:''}
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button onclick="_startEditExam('${ex.id}')" style="background:var(--surf-mid);border:none;border-radius:8px;padding:5px 8px;cursor:pointer;color:var(--on-sv);font-size:12px;font-family:inherit;font-weight:600">✏️ Modifier</button>
          <button onclick="deleteExamV2('${ex.id}');_renderExamManagerModal()" style="background:none;border:1.5px solid var(--error);border-radius:8px;padding:5px 8px;cursor:pointer;color:var(--error);font-size:12px;font-family:inherit;font-weight:600">✕</button>
        </div>
      </div>
    </div>`;
  }).join(''):`<div style="text-align:center;padding:20px;color:var(--on-sv);font-size:13px">Aucun examen planifié</div>`;

  const folderPickerHTML=activeFolders.length?`
    <div style="margin-top:12px">
      <label style="font-size:11px;color:var(--on-sv);font-weight:600;margin-bottom:6px;display:block">Matières concernées (optionnel)</label>
      <div id="em-folder-picker" style="display:flex;flex-direction:column;gap:4px">
        ${activeFolders.map(f=>`<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--on-surface);background:var(--surf-low)">
          <input type="checkbox" class="em-folder-check" value="${f.id}" style="accent-color:var(--primary);width:15px;height:15px">
          <span style="width:9px;height:9px;border-radius:50%;flex-shrink:0;background:${f.color||'var(--primary)'}"></span>
          ${f.name}
        </label>`).join('')}
      </div>
    </div>`:'';

  const modal=document.getElementById('modal-exam-manager');
  if(!modal)return;
  modal.querySelector('.md').innerHTML=`
    <div style="background:var(--primary-fixed);border-bottom:1.5px solid var(--outline-v);padding:20px 20px 16px;position:relative">
      <div style="font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--primary);font-weight:700;margin-bottom:4px">Gestion des examens</div>
      <div style="font-size:19px;font-weight:800;color:var(--on-surface);font-family:Manrope,sans-serif">Mes échéances</div>
      <button onclick="closeModal('modal-exam-manager')" style="position:absolute;top:14px;right:14px;background:var(--surf-mid);border:none;border-radius:50%;width:32px;height:32px;cursor:pointer;color:var(--on-sv);font-size:18px;display:flex;align-items:center;justify-content:center">×</button>
    </div>
    <div style="padding:20px;background:var(--surface);max-height:70vh;overflow-y:auto">
      <div id="em-list">${listHTML}</div>
      <div id="em-form" style="border:1.5px solid var(--primary);border-radius:14px;padding:16px;margin-top:4px">
        <div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:12px" id="em-form-title">+ Ajouter un examen</div>
        <input class="fi" id="em-name" type="text" placeholder="Nom de l'examen (ex: Partiel Nutri)" style="margin-bottom:10px">
        <input class="fi" id="em-date" type="date" style="margin-bottom:0">
        ${folderPickerHTML}
        <div style="display:flex;gap:8px;margin-top:14px">
          <button class="btn btn-p" onclick="_saveExamForm()" style="flex:1;justify-content:center">Enregistrer</button>
          <button class="btn btn-g" onclick="_cancelExamEdit()" style="padding:0 14px">Annuler</button>
        </div>
      </div>
    </div>
  `;
  _examEditingId=null;
}
function _startEditExam(id){
  _examEditingId=id;
  const ex=getExamsV2().find(e=>e.id===id);
  if(!ex)return;
  const nm=document.getElementById('em-name');
  const dt=document.getElementById('em-date');
  const title=document.getElementById('em-form-title');
  if(nm)nm.value=ex.name;
  if(dt)dt.value=ex.date;
  if(title)title.textContent='Modifier l\'examen';
  document.querySelectorAll('.em-folder-check').forEach(cb=>{
    cb.checked=(ex.folderIds||[]).includes(cb.value);
  });
  document.getElementById('em-form')?.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function _cancelExamEdit(){
  _examEditingId=null;
  const nm=document.getElementById('em-name');
  const dt=document.getElementById('em-date');
  const title=document.getElementById('em-form-title');
  if(nm)nm.value='';
  if(dt)dt.value='';
  if(title)title.textContent='+ Ajouter un examen';
  document.querySelectorAll('.em-folder-check').forEach(cb=>cb.checked=false);
}
function _saveExamForm(){
  const name=(document.getElementById('em-name')?.value||'').trim();
  const date=document.getElementById('em-date')?.value;
  if(!name){showNotif('Donne un nom à l\'examen.','err');return;}
  if(!date){showNotif('Sélectionne une date.','err');return;}
  const folderIds=Array.from(document.querySelectorAll('.em-folder-check:checked')).map(c=>c.value);
  const exams=getExamsV2();
  if(_examEditingId){
    const idx=exams.findIndex(e=>e.id===_examEditingId);
    if(idx>=0) exams[idx]={...exams[idx],name,date,folderIds};
  } else {
    exams.push({id:'ex_'+Date.now(),name,date,folderIds});
  }
  saveExamsV2(exams);
  _cancelExamEdit();
  _renderExamManagerModal();
  renderDesktopSidebar();
  if(typeof renderHome==='function')renderHome();
  showNotif(_examEditingId?'Examen mis à jour.':'Examen ajouté.','ok');
  _examEditingId=null;
}
// Keep old functions for backward compat
function openExamEditModal(){ openExamManager(); }

function getExamDaysLeft(){
  const d=localStorage.getItem('kp_exam_date');
  if(!d)return null;
  const today=new Date(); today.setHours(0,0,0,0);
  const exam=new Date(d); exam.setHours(0,0,0,0);
  return Math.round((exam-today)/864e5);
}
function saveExamDate(){
  const name=(document.getElementById('exam-name-input')?.value||'').trim()||'Concours';
  const date=document.getElementById('exam-date-input')?.value;
  if(!date){showNotif('Sélectionne une date.','');return;}
  localStorage.setItem('kp_exam_date',date);
  localStorage.setItem('kp_exam_name',name);
  // Save selected folders
  const checks=document.querySelectorAll('.exam-folder-check:checked');
  const fids=Array.from(checks).map(c=>c.value);
  if(fids.length)localStorage.setItem('kp_exam_folders',JSON.stringify(fids));
  else localStorage.removeItem('kp_exam_folders');
  renderDesktopSidebar();
  showNotif('Examen enregistré.','ok');
  const p=document.getElementById('theme-picker');
  if(p)p.style.display='none';
}
function clearExamDate(){
  localStorage.removeItem('kp_exam_date');
  localStorage.removeItem('kp_exam_name');
  localStorage.removeItem('kp_exam_folders');
  renderDesktopSidebar();
  showNotif('Compte à rebours supprimé.','');
}
function openExamEditModal(){
  const name=localStorage.getItem('kp_exam_name')||'';
  const date=localStorage.getItem('kp_exam_date')||'';
  const saved=JSON.parse(localStorage.getItem('kp_exam_folders')||'[]');
  document.getElementById('exam-edit-name').value=name;
  document.getElementById('exam-edit-date').value=date;
  // Render folder picker inside modal
  const wrap=document.getElementById('exam-edit-folder-picker');
  const active=(typeof folders!=='undefined'?folders:[]).filter(f=>f.type!=='annales'&&(typeof isFolderArchived!=='function'||!isFolderArchived(f.id)));
  if(active.length){
    wrap.style.display='block';
    wrap.innerHTML=`<div style="font-size:11px;color:var(--on-sv);font-weight:600;margin-bottom:5px">Matières concernées (optionnel)</div>`+
      active.map(f=>`<label style="display:flex;align-items:center;gap:6px;padding:3px 2px;cursor:pointer;font-size:12px;color:var(--on-surface)">
        <input type="checkbox" class="exam-edit-folder-check" value="${f.id}"${saved.includes(f.id)?' checked':''} style="accent-color:var(--primary);width:13px;height:13px">
        <span style="width:8px;height:8px;border-radius:50%;flex-shrink:0;background:${f.color||'var(--primary)'}"></span>
        ${f.name}
      </label>`).join('');
  } else {
    wrap.style.display='none';
  }
  openModal('modal-exam-edit');
}
function saveExamEdit(){
  const name=(document.getElementById('exam-edit-name')?.value||'').trim()||'Concours';
  const date=document.getElementById('exam-edit-date')?.value;
  if(!date){showNotif('Sélectionne une date.','');return;}
  localStorage.setItem('kp_exam_date',date);
  localStorage.setItem('kp_exam_name',name);
  const checks=document.querySelectorAll('.exam-edit-folder-check:checked');
  const fids=Array.from(checks).map(c=>c.value);
  if(fids.length)localStorage.setItem('kp_exam_folders',JSON.stringify(fids));
  else localStorage.removeItem('kp_exam_folders');
  renderDesktopSidebar();
  closeModal('modal-exam-edit');
  if(typeof renderHome==='function')renderHome();
  if(typeof renderPlan==='function')renderPlan();
  showNotif('Examen mis à jour.','ok');
}
function clearExamDateAndClose(){
  clearExamDate();
  closeModal('modal-exam-edit');
  if(typeof renderHome==='function')renderHome();
  if(typeof renderPlan==='function')renderPlan();
}
function _renderExamFolderPicker(){
  const wrap=document.getElementById('exam-folder-picker');
  if(!wrap)return;
  const saved=JSON.parse(localStorage.getItem('kp_exam_folders')||'[]');
  const active=(typeof folders!=='undefined'?folders:[]).filter(f=>f.type!=='annales'&&(typeof isFolderArchived!=='function'||!isFolderArchived(f.id)));
  if(!active.length){wrap.style.display='none';return;}
  wrap.style.display='block';
  wrap.innerHTML=`<div style="font-size:11px;color:var(--on-sv);font-weight:600;margin-bottom:5px;padding:0 2px">Matières concernées (optionnel)</div>`+
    active.map(f=>`<label style="display:flex;align-items:center;gap:6px;padding:3px 2px;cursor:pointer;font-size:12px;color:var(--on-surface)">
      <input type="checkbox" class="exam-folder-check" value="${f.id}"${saved.includes(f.id)?' checked':''} style="accent-color:var(--primary);width:13px;height:13px">
      <span style="width:8px;height:8px;border-radius:50%;flex-shrink:0;background:${f.color||'var(--primary)'}"></span>
      ${f.name}
    </label>`).join('');
}

function getAccent(){const a=localStorage.getItem('kp_accent');return a==='custom'||ACCENTS.some(x=>x.id===a)?a:'bleu';}
// ── Personnalisation (15 nov. 2026) : fond, police, taille, cartes, animations, mode auto ──
const LOOK_DEFAULTS={bg:'neutre',font:'geist',size:'100',cards:'filet',motion:'normal',glow:'petite'};
const LOOK_FONTS={geist:['Geist',''],inter:['Inter',''],manrope:['Manrope',''],bricolage:['Bricolage Grotesque',''],
  lexend:['Lexend','Lexend:wght@400;500;600;700'],atkinson:['Atkinson Hyperlegible','Atkinson+Hyperlegible:wght@400;700'],
  serif:['Source Serif 4','Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700'],system:['','']};
function getLook(k){const v=localStorage.getItem('kp_look_'+k);return v||LOOK_DEFAULTS[k];}
function _themeIsAuto(){return localStorage.getItem('kp_theme_auto')==='1';}
function _sysDark(){return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}
function applyLook(){
  const b=document.body;if(!b)return;
  b.dataset.bg=getLook('bg');b.dataset.cards=getLook('cards');
  b.dataset.glow=getLook('glow'); /* v71 : lumière sous la souris non / petite / moyenne */
  const f=getLook('font'),fd=LOOK_FONTS[f]||LOOK_FONTS.geist;
  b.dataset.font=f;
  if(fd[1]&&!document.getElementById('kp-font-'+f)){const l=document.createElement('link');l.id='kp-font-'+f;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+fd[1]+'&display=swap';document.head.appendChild(l);}
  b.classList.toggle('kc-calm',getLook('motion')==='reduit');
  b.classList.toggle('sp-on',spotifyEnabled());
  const z=parseInt(getLook('size'))||100;
  document.documentElement.style.zoom=z===100?'':String(z/100);
}
function spotifyEnabled(){try{return localStorage.getItem('kp_spotify')==='1';}catch(e){return false;}}
function setSpotifyEnabled(on){
  try{localStorage.setItem('kp_spotify',on?'1':'0');}catch(e){}
  document.body.classList.toggle('sp-on',!!on);
  showNotif(on?'Spotify affiché dans la barre du haut':'Spotify masqué','ok');
}
function setLook(k,v){
  try{localStorage.setItem('kp_look_'+k,v);}catch(e){}
  applyLook();_syncThemePickers();
}
function resetLook(){
  Object.keys(LOOK_DEFAULTS).forEach(k=>{try{localStorage.removeItem('kp_look_'+k);}catch(e){}});
  try{localStorage.removeItem('kp_theme_auto');localStorage.setItem('kp_accent','bleu');}catch(e){}
  applyLook();applyTheme(localStorage.getItem('kp_theme')||'cobalt');
}
if(window.matchMedia){try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(_themeIsAuto())applyTheme(_sysDark()?'cobalt-dark':'cobalt');});}catch(e){}}
/* v205 : couleur choisie très claire (jaune, rose pâle…) → texte noir dessus au lieu du blanc (body.k205-dk, kc-v205.css §2) */
function kcInkOn(){
  const m=/^#([0-9a-f]{6})$/i.exec(getComputedStyle(document.body).getPropertyValue('--kc-primary').trim());let on=false;
  if(m){const n=parseInt(m[1],16),f=[n>>16,n>>8&255,n&255].map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});on=1.05/(.2126*f[0]+.7152*f[1]+.0722*f[2]+.05)<2.9;}
  document.body.classList.toggle('k205-dk',on);
}
function applyTheme(theme){
  if(OLD_THEMES[theme]){
    const [acc,dark]=OLD_THEMES[theme];
    if(!localStorage.getItem('kp_accent'))localStorage.setItem('kp_accent',acc);
    theme=dark?'cobalt-dark':'cobalt';
    localStorage.setItem('kp_theme',theme);
  }
  if(!THEMES.includes(theme))theme='cobalt';
  document.body.classList.remove('dark','midnight','ivory','rose','bordeaux','poudre','cerise','lilas','prune','saumon','grenat','peche');
  document.body.classList.add('cobalt');
  document.body.classList.toggle('dark',theme==='cobalt-dark');
  const acc=getAccent();
  document.body.dataset.accent=acc;
  if(ACCENTS_CSS.includes(acc)){delete document.body.dataset.accentCustom;document.body.style.removeProperty('--kc-acc');}
  else{
    const ad=ACCENTS.find(x=>x.id===acc);
    const col=acc==='custom'?(localStorage.getItem('kp_accent_custom')||'#2B5CFF'):(theme==='cobalt-dark'&&ad.d?ad.d:ad.c);
    document.body.dataset.accentCustom='1';document.body.style.setProperty('--kc-acc',col);
  }
  applyLook();kcInkOn();
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content=theme==='cobalt-dark'?'#09090B':'#FFFFFF';
  _syncThemePickers();
  const icon=document.getElementById('dark-icon');
  const btn=document.getElementById('dark-toggle');
  if(icon) icon.textContent=THEME_ICONS[theme]||'dark_mode';
  if(btn){
    btn.classList.toggle('dark-active', theme==='cobalt-dark');
    btn.setAttribute('data-tooltip', THEME_TOOLTIPS[theme]||'Thème');
  }
  // Ring SVG strokes
  const isDark=(theme==='cobalt-dark'||theme==='crimson'||theme==='midnight'||theme==='bordeaux'||theme==='cerise'||theme==='prune'||theme==='grenat');
  const ringStroke='var(--primary)';
  const rring=document.getElementById('rring');
  if(rring)rring.style.stroke=ringStroke;
  const garc=document.getElementById('goal-arc');
  if(garc)garc.style.stroke=ringStroke;
  // Logo swap (dark vs light)
  const logoEl=document.getElementById('topbar-logo');
  if(logoEl&&window._logoLight&&window._logoDark){
    if(getComputedStyle(logoEl).display!=='none')logoEl.src=isDark?window._logoDark:window._logoLight;
  }
  // Update desktop left sidebar active link color via CSS class already on body
  renderDesktopSidebar();
}
function toggleDark(){
  selectTheme(document.body.classList.contains('dark')?'cobalt':'cobalt-dark');
}
function toggleThemePicker(e){
  e && e.stopPropagation();
  const p=document.getElementById('theme-picker');
  if(!p)return;
  const isOpen=p.style.display!=='none';
  p.style.display=isOpen?'none':'block';
  if(!isOpen){
    const ap=document.getElementById('tp-appearance');if(ap)ap.innerHTML=_themePickerHTML();
    _syncThemePickers();
    // Pré-remplir les champs examen
    const savedDate=localStorage.getItem('kp_exam_date')||'';
    const savedName=localStorage.getItem('kp_exam_name')||'';
    const nameIn=document.getElementById('exam-name-input');
    const dateIn=document.getElementById('exam-date-input');
    if(nameIn)nameIn.value=savedName;
    if(dateIn)dateIn.value=savedDate;
    _renderExamFolderPicker();
    // Chip jours restants
    const chip=document.getElementById('exam-days-chip');
    if(chip){const d=getExamDaysLeft();chip.textContent=d!==null&&d>=0?`J−${d}`:(d!==null?'passé':'');}
  }
}
function selectTheme(t){
  if(t==='auto'){localStorage.setItem('kp_theme_auto','1');t=_sysDark()?'cobalt-dark':'cobalt';}
  else localStorage.removeItem('kp_theme_auto');
  localStorage.setItem('kp_theme',t);
  /* v214 : un seul fondu pour toute la page (kc-v214.js) */
  if(window.kcFade&&document.body.classList.contains('dark')!==(t==='cobalt-dark'))window.kcFade(()=>applyTheme(localStorage.getItem('kp_theme')||t));else applyTheme(t);   /* deux clics rapides : le dernier choix gagne */
}
function selectAccent(a,live){
  /* v214 : la couleur du site s'applique partout tout de suite, même aux onglets qui avaient la leur (kc-colors.js) */
  const go=()=>{localStorage.setItem('kp_accent',a);const n=window.kcColorsClear?window.kcColorsClear():0;applyTheme(localStorage.getItem('kp_theme')||'cobalt');if(n)showNotif('Tout le site prend cette couleur','ok');};
  if(!live&&window.kcFade)window.kcFade(go);else go();
}
// Met à jour l'état actif des choix « Clair / Sombre » et des pastilles de couleur (menu du haut + Paramètres)
function selectAccentCustom(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))return;
  localStorage.setItem('kp_accent_custom',hex);selectAccent('custom',1);
}
function _syncThemePickers(){
  const t=_themeIsAuto()?'auto':(document.body.classList.contains('dark')?'cobalt-dark':'cobalt'),a=getAccent();
  document.querySelectorAll('[data-kp-mode]').forEach(b=>b.classList.toggle('active',b.dataset.kpMode===t));
  document.querySelectorAll('[data-kp-accent]').forEach(b=>b.classList.toggle('active',b.dataset.kpAccent===a));
  document.querySelectorAll('[data-kp-look]').forEach(b=>{const [k,v]=b.dataset.kpLook.split(':');b.classList.toggle('active',getLook(k)===v);});
  const cc=localStorage.getItem('kp_accent_custom')||'#2B5CFF';
  document.querySelectorAll('.kp-accent-custom').forEach(el=>{el.style.setProperty('--sw',cc);const i=el.querySelector('input');if(i&&i.value!==cc)i.value=cc;});
}
// full=false : version courte (menu du haut) ; full=true : tous les réglages (Paramètres)
function _themePickerHTML(full){
  const seg=(k,opts)=>`<div class="kp-seg" role="radiogroup">${opts.map(([v,lbl,ic])=>`<button type="button" class="kp-seg-b" data-kp-look="${k}:${v}" onclick="setLook('${k}','${v}')">${ic?`<span class="ms">${ic}</span>`:''}${lbl}</button>`).join('')}</div>`;
  const modes=`<div class="kp-modes${full?' kp-modes3':''}" role="radiogroup" aria-label="Mode">
      <button type="button" class="kp-mode" data-kp-mode="cobalt" onclick="selectTheme('cobalt')"><span class="ms">light_mode</span>Clair</button>
      <button type="button" class="kp-mode" data-kp-mode="cobalt-dark" onclick="selectTheme('cobalt-dark')"><span class="ms">dark_mode</span>Sombre</button>
      ${full?`<button type="button" class="kp-mode" data-kp-mode="auto" onclick="selectTheme('auto')"><span class="ms">contrast</span>Auto</button>`:''}
    </div>`;
  const accents=`<div class="kp-accents" role="radiogroup" aria-label="Couleur du site">${ACCENTS.map(x=>`<button type="button" class="kp-accent" data-kp-accent="${x.id}" onclick="selectAccent('${x.id}')" title="${x.name}" aria-label="${x.name}" style="--sw:${x.c}"><span class="ms">check</span></button>`).join('')}<label class="kp-accent kp-accent-custom" data-kp-accent="custom" title="Couleur perso" aria-label="Choisir ma couleur"><span class="ms">colorize</span><input type="color" oninput="selectAccentCustom(this.value)"></label></div>`;
  if(!full)return modes+accents+`<button type="button" class="kp-more" onclick="document.getElementById('theme-picker').style.display='none';openAppearanceSettings()"><span class="ms">tune</span>Plus de réglages</button>`;
  const fonts=[['geist','Geist'],['inter','Inter'],['manrope','Manrope'],['bricolage','Bricolage'],['lexend','Lexend'],['atkinson','Atkinson'],['serif','Serif'],['system','Système']];
  return `<div class="kp-row"><div class="kp-lbl">Mode</div>${modes}</div>
    <div class="kp-row"><div class="kp-lbl">Couleur du site<small>Boutons, liens et onglets, partout d’un coup</small></div>${accents}</div>
    <div class="kp-row kp-row-own"><div class="kp-lbl">Un onglet d’une autre couleur<small>Facultatif, le reste garde la couleur du site</small></div>${window.kcColorsInline?window.kcColorsInline('c'):''}</div>
    <div class="kp-row kp-row-scol"><div class="kp-lbl">Un autre fond pour un onglet</div>${window.kcColorsInline?window.kcColorsInline('w'):''}</div>
    <div class="kp-row"><div class="kp-lbl">Teinte du fond</div>${seg('bg',[['neutre','Neutre'],['chaud','Chaud'],['froid','Froid'],['teinte','Teinté'],['noir','Noir pur']])}</div>
    <div class="kp-row"><div class="kp-lbl">Police</div><div class="kp-fonts">${fonts.map(([v,n])=>`<button type="button" class="kp-font" data-kp-look="font:${v}" onclick="setLook('font','${v}')" style="font-family:${LOOK_FONTS[v][0]?`'${LOOK_FONTS[v][0]}',`:''}system-ui,sans-serif"><b>Aa</b><span>${n}</span></button>`).join('')}</div></div>
    <div class="kp-row"><div class="kp-lbl">Taille de l'interface</div>${seg('size',[['90','90 %'],['100','100 %'],['110','110 %'],['120','120 %']])}</div>
    <div class="kp-row"><div class="kp-lbl">Cartes</div>${seg('cards',[['filet','Filet fin','crop_square'],['ombre','Ombre douce','layers'],['plat','Plates','rectangle']])}</div>
    <div class="kp-row"><div class="kp-lbl">Animations</div>${seg('motion',[['normal','Normales','animation'],['reduit','Réduites','motion_photos_off']])}</div>
    <div class="kp-row"><div class="kp-lbl">Lumière sous la souris</div>${seg('glow',[['non','Aucune','light_off'],['petite','Petite','flashlight_on'],['moyenne','Moyenne','light_mode']])}</div>
    <button type="button" class="kp-reset" onclick="resetLook()"><span class="ms">restart_alt</span>Revenir au style d'origine</button>`;
}
function openAppearanceSettings(){
  if(typeof showScreen==='function')showScreen('manage');
  setTimeout(()=>{try{mgSwitchTab('settings');}catch(e){}const g=document.getElementById('mg-theme-grid');if(g){_renderMgThemeGrid();g.closest('.settings-card').scrollIntoView({behavior:'smooth',block:'start'});}},80);
}
function applyLayout(id){
  if(!LAYOUTS.includes(id))id='a';
  document.body.dataset.layout=id;
  /* v69 : on n'écrit plus « kp_layout » ici (option retirée ; cette écriture effaçait la mise en page de kc-layout.js) */
  document.querySelectorAll('.lp-btn').forEach(b=>b.classList.toggle('active',b.dataset.l===id));
  if(typeof renderDesktopSidebar==='function')renderDesktopSidebar();
}
function selectLayout(l){
  applyLayout(l);
  const p=document.getElementById('theme-picker');
  if(p)p.style.display='none';
}
function showLayoutDesc(l){
  const el=document.getElementById('layout-desc');
  if(el)el.textContent=LAYOUT_DESCS[l]||'';
}
// Close picker when clicking elsewhere
document.addEventListener('click',function(e){
  const p=document.getElementById('theme-picker');
  if(p&&p.style.display!=='none'&&!p.contains(e.target)&&e.target.id!=='dark-toggle'){
    p.style.display='none';
  }
});

// Legacy: treat kp_dark=1 as crimson on first load
(function initTheme(){
  let saved=localStorage.getItem('kp_theme');
  if(!saved){
    const legacyDark=localStorage.getItem('kp_dark');
    const prefersDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
    saved=(legacyDark==='1'||(legacyDark===null&&prefersDark))?'cobalt-dark':'cobalt';
    localStorage.setItem('kp_theme',saved);
  }
  if(_themeIsAuto())saved=_sysDark()?'cobalt-dark':'cobalt';
  applyTheme(saved); // convertit aussi les anciens thèmes (Bordeaux → Rose sombre…)
})();

// Une seule disposition depuis le 15 nov. 2026 (l'option « Layout » a été retirée)
(function initLayout(){ applyLayout('a'); })();

// Keep legacy applyDark shim so any existing code calling it still works
function applyDark(dark){ applyTheme(dark?'cobalt-dark':'cobalt'); }

// ════════════════════════════════════════════
// DESKTOP SIDEBAR RENDERER
// ════════════════════════════════════════════
function renderDesktopSidebar(){
  const el=document.getElementById('desktop-right');
  if(!el)return;

  const layout=document.body.dataset.layout||'a';

  // ── Variante B : panneau éditorial dans la sidebar gauche ──
  const leftEl=document.getElementById('desktop-left');
  if(leftEl){
    let hero=leftEl.querySelector('.edit-hero');
    if(layout==='b'){
      if(!hero){
        hero=document.createElement('div');
        hero.className='edit-hero';
        leftEl.insertBefore(hero,leftEl.firstChild);
      }
      const totalQ=stats.totalAnswered||0;
      const goal=dailyGoal||10;
      const logoSrc=window._logoLight||'';
      hero.innerHTML=`
        <img class="eh-watermark" src="${logoSrc}" alt="">
        <div>
          <div class="eh-kicker">City Work · Révisions 2026</div>
          <div class="eh-title">La constance<br><em>fait</em> le<br>thérapeute.</div>
          <div class="eh-sub">${totalQ} question${totalQ!==1?'s':''} répondues. Continue à avancer chaque jour.</div>
        </div>
        <div class="eh-streak">
          <div class="eh-num">${stats.streak||0}</div>
          <div class="eh-lbl">jours<br>de série</div>
        </div>`;
    } else {
      if(hero) hero.remove();
      // Mise à jour pill utilisateur (layouts A/C/D/E)
      const dlStreak=document.getElementById('dl-streak');
      if(dlStreak) dlStreak.textContent=`${stats.streak||0} jour${(stats.streak||0)!==1?'s':''} de série`;
    }
    // Sync active nav link
    document.querySelectorAll('.dl-nav a[data-nav]').forEach(a=>{
      a.classList.toggle('dl-active',a.dataset.nav===(document.body.dataset.screen||'home'));
    });
  }

  // ── Stats communes ──
  const todayQ=getTodayQ();
  const goal=dailyGoal||10;
  const pct=Math.min(100,Math.round((todayQ/goal)*100));
  const secs=stats.todaySecs||0;
  const timeStr=secs>60?`${Math.floor(secs/60)}min`:(secs>0?`${secs}s`:'—');
  const totalAttempts=Object.values(diffData).reduce((s,d)=>s+(d.attempts||0),0);
  const totalErrors=Object.values(diffData).reduce((s,d)=>s+(d.errors||0),0);
  const avgRate=totalAttempts>0?Math.round((1-totalErrors/totalAttempts)*100):null;

  // ── Variante E : Zen meta column ──
  if(layout==='e'){
    const examDays=getExamDaysLeft();
    el.innerHTML=`
      <div class="zen-meta">
        <div class="zm-block">
          <div class="zm-label">Série</div>
          <div class="zm-val">${stats.streak||0}<small>j</small></div>
          <div class="zm-sub">Continuez chaque jour</div>
        </div>
        <div class="zm-block">
          <div class="zm-label">Aujourd'hui</div>
          <div class="zm-val">${todayQ}<small>Q</small></div>
          <div class="zm-sub">Objectif : ${goal} questions</div>
        </div>
        <div class="zm-block">
          <div class="zm-label">Temps</div>
          <div class="zm-val">${timeStr}</div>
          <div class="zm-sub">Séance d'aujourd'hui</div>
        </div>
        ${avgRate!==null?`<div class="zm-block"><div class="zm-label">Moyenne</div><div class="zm-val">${avgRate}<small>%</small></div><div class="zm-sub">Taux de réussite global</div></div>`:''}
        ${examDays!==null&&examDays>=0?`<div class="zm-block"><div class="zm-label">Concours</div><div class="zm-val">J−${examDays}</div><div class="zm-sub">${localStorage.getItem('kp_exam_name')||'Examen'}</div></div>`:''}
      </div>`;
    return;
  }

  // ── Semaine (barres) — lundi=0, nav semaines précédentes ──
  if(typeof _weekOffset==='undefined')window._weekOffset=0;
  const wKey=getWeekKey(new Date(),window._weekOffset);
  const w=getDailyWeek(window._weekOffset); // lundi…dimanche (v148 : même compteur que partout)
  const mx=Math.max(...w,1);
  const todayMonIdx=JS_TO_MON[new Date().getDay()];
  const days=['L','M','M','J','V','S','D'];
  const isCurrentWeek=window._weekOffset===0;
  const wbarsHTML=w.map((v,i)=>{const isToday=isCurrentWeek&&i===todayMonIdx;const h=v>0?Math.max(6,Math.round((v/mx)*100)):2;return `<div class="dr-wbar${isToday?' today':''}" style="height:${h}%;${v===0?'opacity:.2':''}"></div>`;}).join('');
  const wlblsHTML=days.map((d,i)=>`<span style="${isCurrentWeek&&i===todayMonIdx?'color:var(--primary);font-weight:800':''}">${d}</span>`).join('');
  const wTotal=w.reduce((a,b)=>a+b,0);
  // Compute readable week label
  const mondayDate=new Date(wKey+'T12:00:00');
  const sundayDate=new Date(mondayDate);sundayDate.setDate(mondayDate.getDate()+6);
  const fmt=(d)=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  const weekLabel=isCurrentWeek?'Cette semaine':`${fmt(mondayDate)} – ${fmt(sundayDate)}`;

  // ── Heatmap 91 jours ──
  const hmCells=buildHeatmapCells();
  const hmColors=['var(--surf-mid)','#d6ecf3','#8fc8d9','#3d93b0','var(--primary)'];
  const hmHTML=hmCells.map(c=>{
    let bg=hmColors[c.level];
    let extra='';
    if(c.isExam){
      bg='var(--error)';
      extra='border:2px solid #ff6b6b;opacity:1;';
    } else if(c.isToday){
      extra='box-shadow:0 0 0 2px var(--primary);z-index:1;';
    } else if(c.isFuture&&c.level===0){
      bg='color-mix(in srgb,var(--surf-mid) 60%,transparent)';
    }
    return `<div style="width:9px;height:9px;border-radius:2.5px;background:${bg};${extra}flex-shrink:0;transition:opacity .2s" title="${c.isExam?''+c.examName:c.isToday?'Aujourd\'hui':''}"></div>`;
  }).join('');

  // ── Compte à rebours examens (tous les partiels + examen principal) ──
  const _today=new Date();_today.setHours(0,0,0,0);
  const _allExams=[];
  getExamsV2().forEach(ex=>{
    const _ed=new Date(ex.date);_ed.setHours(0,0,0,0);
    const _days=Math.round((_ed-_today)/864e5);
    if(_days>=0)_allExams.push({name:ex.name,days:_days,id:ex.id,folderIds:ex.folderIds||[]});
  });
  _allExams.sort((a,b)=>a.days-b.days);
  const examCardHTML=_allExams.length?`
    <div style="background:var(--primary-fixed);border:1.5px solid var(--outline-v);border-radius:16px;padding:12px 14px;margin-bottom:12px;position:relative;overflow:hidden">
      <div style="position:absolute;top:0;right:0;width:100px;height:100px;background:var(--primary);opacity:.06;border-radius:50%;transform:translate(30%,-30%);pointer-events:none"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:9px">
        <div style="font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--primary);font-weight:700;font-family:Inter,sans-serif">Échéances</div>
        <div style="display:flex;gap:4px">
          <button onclick="openExamManager()" style="background:var(--surf-mid);border:none;border-radius:7px;padding:3px 6px;cursor:pointer;color:var(--on-sv);display:flex;align-items:center;font-family:inherit"><span class="ms" style="font-size:13px">edit</span></button>
          <button onclick="openExamManager()" style="background:var(--primary);border:none;border-radius:7px;padding:3px 8px;cursor:pointer;color:#fff;font-size:10px;font-weight:700;font-family:inherit">+</button>
        </div>
      </div>
      ${_allExams.map((ex,i)=>{
        const isFirst=i===0;
        const urgColor=ex.days===0?'var(--error)':ex.days<=3?'var(--error)':ex.days<=7?'var(--gold)':'var(--on-sv)';
        return `<div style="display:flex;align-items:center;gap:10px;${i>0?'margin-top:8px;padding-top:8px;border-top:1px solid var(--border-subtle)':''}">
          <div style="min-width:36px;text-align:center;flex-shrink:0">
            <div style="font-family:'DM Serif Display',serif;font-size:${isFirst?'32px':'21px'};line-height:.88;color:${isFirst?'var(--primary)':urgColor}">${ex.days}</div>
            <div style="font-size:8px;color:var(--on-sv);margin-top:2px;opacity:.7">jours</div>
          </div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:${isFirst?'13px':'11px'};color:var(--on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ex.name}</div>
            <div style="font-size:9px;color:${urgColor};margin-top:2px;font-weight:600">${ex.days===0?'Aujourd\'hui':ex.days===1?'Demain':ex.days<=7?`Dans ${ex.days} jours`:`J−${ex.days}`}</div>
          </div>
          ${isFirst?`<div style="width:3px;height:32px;background:var(--primary);border-radius:4px;flex-shrink:0;opacity:.5"></div>`:''}
        </div>`;
      }).join('')}
    </div>`:'';

  // ── Markers examen pour la heatmap (90 jours futurs) ──
  const _hmExamMarkers=(()=>{
    const future=_allExams.filter(ex=>ex.days>0&&ex.days<=90);
    if(!future.length)return '';
    return `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:5px">
      ${future.map(ex=>{
        const urgColor=ex.days<=7?'var(--error)':ex.days<=30?'var(--gold)':'var(--primary)';
        return `<div style="display:flex;align-items:center;gap:4px;background:var(--surf-mid);border:1px solid var(--outline-v);border-radius:20px;padding:3px 8px">
          <div style="width:6px;height:6px;border-radius:50%;background:${urgColor};flex-shrink:0"></div>
          <span style="font-size:10px;font-weight:700;color:${urgColor}">J−${ex.days}</span>
          <span style="font-size:10px;color:var(--on-sv);max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ex.name}</span>
        </div>`;
      }).join('')}
    </div>`;
  })();

  // ── Heatmap stats + grid ──
  let _hmTotalQ=0,_hmBest=0,_hmCur=0;
  for(const c of hmCells){_hmTotalQ+=c.level;if(c.level>0){_hmCur++;_hmBest=Math.max(_hmBest,_hmCur);}else{_hmCur=0;}}
  const _hmStats={totalQuestions:_hmTotalQ,bestStreak:_hmBest};

  // Start date = today - 90 days
  const _hmSD=new Date();_hmSD.setHours(0,0,0,0);_hmSD.setDate(_hmSD.getDate()-90);

  // Month labels: one per column (each column = 7 days)
  const _HM_MONTHS=['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Aoû','Sep','Oct','Nov','Déc'];
  const _mlArr=Array(13).fill('');
  let _lastHmMonth=-1;
  for(let col=0;col<13;col++){
    const d=new Date(_hmSD);d.setDate(d.getDate()+col*7);
    const mo=d.getMonth();
    if(mo!==_lastHmMonth){_mlArr[col]=_HM_MONTHS[mo];_lastHmMonth=mo;}
  }
  const _hmMonthLabels=_mlArr.map(lbl=>`<div style="flex:1;font-size:9px;color:var(--on-sv);font-weight:700;white-space:nowrap;overflow:hidden">${lbl}</div>`).join('');

  // Grid HTML — 13 cols × 7 rows, row-major emission
  const _hmColors=['var(--surf-mid)','color-mix(in srgb,var(--primary) 20%,var(--surf-mid))','color-mix(in srgb,var(--primary) 45%,var(--surf-mid))','color-mix(in srgb,var(--primary) 70%,var(--surf-mid))','var(--primary)'];
  const _gridParts=[];
  for(let row=0;row<7;row++){
    for(let col=0;col<13;col++){
      const idx=col*7+row;
      if(idx>=91){_gridParts.push('<div></div>');continue;}
      const c=hmCells[idx];
      let bg=_hmColors[Math.min(c.level,4)];
      let extra='';
      if(c.isExam){bg='var(--error)';extra='outline:1.5px solid color-mix(in srgb,var(--error) 60%,transparent);';}
      else if(c.isToday){extra='outline:2px solid var(--primary);z-index:1;';}
      else if(c.isFuture&&c.level===0){bg='color-mix(in srgb,var(--surf-mid) 50%,transparent)';}
      const title=c.isExam?`${c.examName}`:c.isToday?`Aujourd'hui`:'';
      _gridParts.push(`<div style="border-radius:2.5px;background:${bg};${extra}position:relative" title="${title}"></div>`);
    }
  }
  const _hmGridHTML=_gridParts.join('');

  // ── Citation du jour ──
  const q=getTodayQuote();
  const quoteHTML=`
    <div class="quote-card">
      <p>${q.text}</p>
      <cite>— ${q.cite}</cite>
    </div>`;

  // ── À retravailler ──
  const hardQs=questions.filter(q=>getDiff(q.id)==='hard').slice(0,4);
  const medQs=questions.filter(q=>getDiff(q.id)==='medium').slice(0,3);
  const toReview=[...hardQs,...medQs].slice(0,5);
  const reviewHTML=toReview.length?`
    <div class="dr-panel">
      <div class="dr-panel-head">
        <div class="dr-panel-title">À retravailler</div>
        <span class="dr-panel-act" onclick="startHard()">Réviser →</span>
      </div>
      ${toReview.map(q=>{
        const isHard=getDiff(q.id)==='hard';
        return `<div class="dr-qrow" onclick="startHard()">
          <div class="dr-qdot" style="background:${isHard?'var(--error)':'var(--gold)'}"></div>
          <div class="dr-qtext">${q.question.substring(0,70)}${q.question.length>70?'…':''}</div>
        </div>`;
      }).join('')}
    </div>`:'';

  el.innerHTML=`
    ${examCardHTML}
    ${document.getElementById('kd-avg')?'':`<div class="dr-panel"><div class="dr-panel-head"><div class="dr-panel-title">Aujourd'hui</div></div><div class="dr-row"><span class="dr-row-k">Temps</span><span class="dr-row-v">${timeStr}</span></div>${avgRate!==null?`<div class="dr-row"><span class="dr-row-k">Moyenne</span><span class="dr-row-v">${avgRate}%</span></div>`:''}</div>`}
    <div class="dr-panel" onclick="switchTab('profil')" style="cursor:pointer" title="Voir l'activité hebdomadaire">
      <div class="dr-panel-head" style="align-items:center">
        <div style="display:flex;align-items:center;gap:0;flex-shrink:0">
          <button onclick="event.stopPropagation();window._weekOffset--;renderDesktopSidebar();if(document.body.dataset.screen==='profil')renderProfil();" style="background:none;border:none;cursor:pointer;width:24px;font-size:16px;color:var(--on-sv);line-height:1;flex-shrink:0">‹</button>
          <div style="width:100px;text-align:center">
            <div class="dr-panel-title" style="margin-bottom:1px">Semaine</div>
            <div style="font-size:10px;color:var(--on-sv);white-space:nowrap">${weekLabel}</div>
          </div>
          <button onclick="event.stopPropagation();window._weekOffset++;renderDesktopSidebar();if(document.body.dataset.screen==='profil')renderProfil();" style="background:none;border:none;cursor:pointer;width:24px;font-size:16px;color:var(--on-sv);line-height:1;flex-shrink:0;opacity:${isCurrentWeek?0:1};pointer-events:${isCurrentWeek?'none':'auto'}">›</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <span style="font-size:11px;color:var(--primary);font-weight:700">${wTotal} Q</span>
          <span class="ms" style="font-size:14px;color:var(--on-sv)">chevron_right</span>
        </div>
      </div>
      <div class="dr-wbars">${wbarsHTML}</div>
      <div class="dr-wlbls">${wlblsHTML}</div>
    </div>
    <div class="dr-panel" style="padding:14px 14px 12px">
      <!-- Header -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div class="dr-panel-title">Activité · 13 semaines</div>
        <div style="font-size:10px;color:var(--on-sv);font-weight:600">${_hmStats.totalQuestions} questions</div>
      </div>
      <!-- Day labels on left + grid -->
      <div style="display:flex;gap:5px">
        <!-- Day labels -->
        <div style="display:flex;flex-direction:column;gap:2px;padding-top:18px">
          ${['L','','M','','V','','D'].map(d=>`<div style="height:11px;font-size:8px;color:var(--on-sv);line-height:11px;width:10px;text-align:right;opacity:.7">${d}</div>`).join('')}
        </div>
        <!-- Grid: columns = weeks (oldest left), rows = days Mon-Sun -->
        <div style="flex:1;overflow:hidden">
          <!-- Month labels row -->
          <div style="display:flex;gap:2px;margin-bottom:3px;height:14px">
            ${_hmMonthLabels}
          </div>
          <!-- Cells grid -->
          <div style="display:grid;grid-template-columns:repeat(13,1fr);grid-template-rows:repeat(7,11px);gap:2px">
            ${_hmGridHTML}
          </div>
        </div>
      </div>
      <!-- Legend + stats -->
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px">
        <div style="display:flex;align-items:center;gap:4px">
          <span style="font-size:9px;color:var(--on-sv)">Moins</span>
          ${[0,1,2,3,4].map(l=>`<div style="width:9px;height:9px;border-radius:2px;background:${l===0?'var(--surf-mid)':l===4?'var(--primary)':'color-mix(in srgb,var(--primary) '+[0,25,50,75,100][l]+'%,var(--surf-mid))'};opacity:1"></div>`).join('')}
          <span style="font-size:9px;color:var(--on-sv)">Plus</span>
          <span style="margin:0 4px;width:1px;height:10px;background:var(--border-subtle)"></span>
          <div style="width:9px;height:9px;border-radius:2px;background:var(--error)"></div>
          <span style="font-size:9px;color:var(--on-sv)">Exam</span>
        </div>
        <div style="font-size:10px;color:var(--on-sv)">Série max : <span style="color:var(--primary);font-weight:700">${_hmStats.bestStreak}j</span></div>
      </div>
      ${_hmExamMarkers}
    </div>
    ${quoteHTML}
    ${reviewHTML}
  `;
}

// Déclarations partiels (avant renderHome pour éviter TDZ)
let _partielEditId = null;
let _partielStatus = 'todo';
let _partielConf = 1;
let _partielGroupCtx = null;
let _partielGroupEditId = null;
let _pgFeel = 'medium';
let _pgDetailId = null;

// Caps par type de phase (déclarés ici pour éviter TDZ lors de renderHome())
const _CAP_VOIR     = 5;
const _CAP_REVISER  = 5;
const _CAP_REREVISER = 8;

updStreak();renderHome();renderDesktopSidebar();

// ── Surnom hero (séparé du prénom profil) ───────────────────────────
(function(){
  function _getHeroName(){ return localStorage.getItem('kp_hero_name')||''; }
  function _updateHeroName(){
    const el=document.getElementById('dash-name');
    if(el) el.textContent=_getHeroName()||'Étudiant';
  }
  _updateHeroName();

  const el=document.getElementById('dash-name');
  if(!el)return;
  el.style.cursor='pointer';
  el.title='Cliquer pour modifier ton surnom';

  el.addEventListener('click',function(e){
    e.stopPropagation();
    if(document.getElementById('_hero-popup'))return;
    const cur=_getHeroName();
    const rect=el.getBoundingClientRect();

    const popup=document.createElement('div');
    popup.id='_hero-popup';
    popup.style.cssText=`position:fixed;top:${rect.bottom+10}px;left:${rect.left}px;z-index:9999;background:var(--surface);border:1px solid var(--outline-v);border-radius:14px;padding:14px 16px;box-shadow:0 8px 32px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:10px;min-width:240px`;

    const label=document.createElement('div');
    label.textContent='Ton surnom sur le tableau de bord';
    label.style.cssText='font-size:11px;font-weight:700;color:var(--on-sv);letter-spacing:.5px;text-transform:uppercase';

    const inp=document.createElement('input');
    inp.value=cur;
    inp.placeholder='Ex : Ayaat, Champion…';
    inp.style.cssText='background:var(--surf-low);border:1.5px solid var(--outline-v);border-radius:8px;padding:8px 12px;font-size:15px;font-family:inherit;color:var(--on-surface);outline:none;width:100%;box-sizing:border-box;transition:border-color .15s';
    inp.addEventListener('focus',()=>inp.style.borderColor='var(--primary)');
    inp.addEventListener('blur',()=>inp.style.borderColor='var(--outline-v)');

    const btn=document.createElement('button');
    btn.textContent='Enregistrer';
    btn.style.cssText='background:var(--primary);color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit;width:100%';

    popup.appendChild(label);popup.appendChild(inp);popup.appendChild(btn);
    document.body.appendChild(popup);
    inp.focus();inp.select();

    function _save(){
      const v=inp.value.trim();
      localStorage.setItem('kp_hero_name',v);
      el.textContent=v||'Étudiant';
      popup.remove();
    }
    function _close(){popup.remove();}
    btn.addEventListener('click',_save);
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')_save();if(e.key==='Escape')_close();});
    setTimeout(()=>document.addEventListener('click',function h(e){if(!popup.contains(e.target)){_close();document.removeEventListener('click',h);}},true),50);
  });
})();
// Set logo
(function(){
  const LOGO_LIGHT='img/logo-light.webp';
  const LOGO_DARK='img/logo-dark.webp';
  window._logoLight=LOGO_LIGHT;
  window._logoDark=LOGO_DARK;
  const isDark=document.body.classList.contains('dark')||document.body.classList.contains('midnight');
  const el=document.getElementById('topbar-logo');if(el&&getComputedStyle(el).display!=='none')el.src=isDark?LOGO_DARK:LOGO_LIGHT;   /* v183 : caché par l'habillage Cobalt → pas téléchargé */
})();


// ════════════════════════════════════════════
// PARTIELS
// ════════════════════════════════════════════

function selectPGFeel(val) {
  _pgFeel = val;
  document.querySelectorAll('.pg-feel-btn').forEach(b => {
    const active = b.dataset.val === val;
    b.style.border = active ? '2px solid currentColor' : '2px solid transparent';
    b.style.background = active ? (val==='good'?'rgba(34,197,94,.12)':val==='medium'?'rgba(245,158,11,.12)':'rgba(239,68,68,.12)') : 'var(--surf-low)';
  });
}

// Rétrocompat (plus utilisé mais gardé pour éviter les erreurs)
function _switchPartielTab(tab) {}


/* v213 : thème mis en « Pas besoin » dans le planning → ne compte plus */
function _pNeed(p) { return !(window.kcPlanSkip && window.kcPlanSkip(p.id)); }   /* function : l'accueil est dessiné avant la fin de ce fichier */
function _groupScore(gid) {
  const qs = partiels.filter(p => p.groupId === gid && _pNeed(p));
  if (!qs.length) return 0;
  const pts = qs.reduce((s, p) => s + (p.status === 'done' ? 2 : p.status === 'seen' ? 1 : 0), 0);
  return Math.round(pts / (qs.length * 2) * 100);
}
function partielScore() {
  const P = partiels.filter(_pNeed);
  if (!P.length) return 0;
  const pts = P.reduce((s, p) => s + (p.status === 'done' ? 2 : p.status === 'seen' ? 1 : 0), 0);
  return Math.round(pts / (P.length * 2) * 100);
}
function _pgDaysLeft(g) {
  if (!g || !g.examDate) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const ed = new Date(g.examDate); ed.setHours(0,0,0,0);
  return Math.ceil((ed - today) / 86400000);
}

function renderPartielsHomeCard() {
  try { _renderPartielsHomeCardInner(); } catch(e) { console.error('HomeCard:', e); }
}
function _renderPartielsHomeCardInner() {
  const card = document.getElementById('partiel-home-card');
  if (!card) return;
  if (!partiels.length && !partielGroups.length) { card.style.display = 'none'; return; }
  const pct = partielScore();
  const done = partiels.filter(p => p.status === 'done').length;
  const seen = partiels.filter(p => p.status === 'seen').length;
  const todo = partiels.filter(p => p.status === 'todo').length;
  // Prochain exam parmi les groupes
  const today = new Date(); today.setHours(0,0,0,0);
  const nextExam = partielGroups.filter(g=>g.examDate).map(g=>({g,d:_pgDaysLeft(g)})).filter(x=>x.d>0).sort((a,b)=>a.d-b.d)[0];
  const parts = [];
  if (done) parts.push(`<span style="color:var(--tertiary);font-weight:700">${done} maîtrisé${done>1?'s':''}</span>`);
  if (seen) parts.push(`<span style="color:var(--gold);font-weight:700">${seen} en cours</span>`);
  if (todo) parts.push(`<span style="color:var(--on-sv)">${todo} à faire</span>`);
  // ── Générer l'aperçu planning pour les 5 prochains jours ──
  const feelMap = { good: 'Bien', medium: 'Moyen', bad: 'Pas bien' };
  const todayStr = getLocalDateString(new Date());
  const matieresPourCal = partielGroups
    .filter(g => g.examDate && _pgDaysLeft(g) > 0 && partiels.filter(p => p.groupId === g.id).length > 0)
    .map(g => ({
      id: g.id,
      nom_matiere: g.name,
      date_examen: g.examDate,
      nombre_themes: partiels.filter(p => p.groupId === g.id).length,
      niveau_confiance: feelMap[g.feel] || 'Moyen',
    }));

  const palette = ['#6366f1','#f59e0b','#22c55e','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];
  const matColor = {};
  matieresPourCal.forEach((m, i) => { matColor[m.nom_matiere] = palette[i % palette.length]; });

  let planningHTML = '';
  if (matieresPourCal.length > 0) {
    const cal = genererCalendrier(todayStr, matieresPourCal);
    const PREVIEW_DAYS = 5;
    const dayRows = [];
    for (let i = 0; i < PREVIEW_DAYS; i++) {
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() + i);
      const dateStr = getLocalDateString(d);
      const taches = cal[dateStr] || [];
      const isToday = i === 0;
      const examsJ = matieresPourCal.filter(m => m.date_examen === dateStr);
      const dayLabel = isToday ? 'Auj.' : d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'});

      let pills = '';
      if (examsJ.length) {
        pills = examsJ.map(m => `<span style="background:#ef444418;color:#ef4444;border-radius:99px;padding:1px 7px;font-size:10px;font-weight:800">${escapeHTML(m.nom_matiere)}</span>`).join(' ');
      } else if (!taches.length) {
        pills = `<span style="font-size:10px;color:var(--on-sv);font-style:italic">Repos</span>`;
      } else {
        const byMat = {};
        taches.forEach(t => { if (!byMat[t.matiere]) byMat[t.matiere] = 0; byMat[t.matiere]++; });
        pills = Object.entries(byMat).map(([mat, n]) => {
          const col = matColor[mat] || '#6366f1';
          return `<span style="background:${col}18;color:${col};border-radius:99px;padding:1px 7px;font-size:10px;font-weight:700">${escapeHTML(mat.length>12?mat.slice(0,11)+'…':mat)} ×${n}</span>`;
        }).join(' ');
      }

      dayRows.push(`<div style="display:flex;align-items:flex-start;gap:8px;padding:5px 0;${i<PREVIEW_DAYS-1?'border-bottom:1px solid var(--border-subtle)':''}">
        <div style="min-width:36px;font-size:10px;font-weight:${isToday?'800':'600'};color:${isToday?'var(--primary)':'var(--on-sv)'};padding-top:1px;text-align:center">${dayLabel}</div>
        <div style="display:flex;flex-wrap:wrap;gap:3px">${pills}</div>
      </div>`);
    }
    planningHTML = dayRows.join('');
  }

  card.style.display = 'block';
  card.innerHTML = `<div onclick="showScreen('partiels')" style="background:var(--surface);border-radius:var(--r-xl);padding:14px 16px;cursor:pointer;border:1px solid var(--border-subtle);box-shadow:var(--sh);margin-bottom:10px">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <span style="font-size:13px;font-weight:800;color:var(--on-surface)">Planning partiels</span>
      ${nextExam?`<span style="font-size:11px;font-weight:800;color:${nextExam.d<=3?'var(--error)':nextExam.d<=7?'var(--primary)':'var(--primary)'};background:color-mix(in srgb,var(--primary) 12%,transparent);border-radius:99px;padding:2px 8px">J−${nextExam.d} · ${escapeHTML(nextExam.g.name)}</span>`:`<span style="font-size:13px;font-weight:800;color:var(--primary)">${pct}%</span>`}
    </div>
    <div style="height:4px;background:var(--surf-highest);border-radius:99px;overflow:hidden;margin-bottom:10px">
      <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--primary),var(--primary-c));border-radius:99px;transition:width .8s var(--ease)"></div>
    </div>
    ${planningHTML || `<div style="font-size:12px;color:var(--on-sv)">${parts.join(' · ') || 'Ajoute une date d\'examen pour voir ton planning'}</div>`}
    <div style="font-size:10px;color:var(--on-sv);margin-top:8px;text-align:right">Voir tout →</div>
  </div>`;
}

// ── Vue liste : grille de cartes matières ──
function renderPartiels() {
  try { _renderPartielsInner(); } catch(e) { console.error('renderPartiels CRASH:', e); document.getElementById('pg-matieres-grid').innerHTML = `<div style="padding:20px;color:red;font-size:12px">Erreur: ${e.message}</div>`; }
}
function _renderPartielsInner() {
  if (window.kcExamSync) window.kcExamSync();   /* v212 : les examens de l'agenda */
  // Toujours montrer la vue liste
  const listView = document.getElementById('pg-list-view');
  const detailView = document.getElementById('pg-detail-view');
  if (listView) listView.style.display = '';
  if (detailView) detailView.style.display = 'none';
  _pgDetailId = null;

  // Stats globales
  const statsEl = document.getElementById('partiels-stats');
  const PN = partiels.filter(_pNeed), total = PN.length;
  const done = PN.filter(p => p.status === 'done').length;
  const seen = PN.filter(p => p.status === 'seen').length;
  const todo = PN.filter(p => p.status === 'todo').length;
  const pct = partielScore();
  if (statsEl && total > 0 && partielGroups.length) {
    statsEl.style.display = '';
    const next = partielGroups.map(g => [_pgDaysLeft(g), g]).filter(x => x[0] !== null && x[0] >= 0).sort((a, b) => a[0] - b[0])[0];
    statsEl.className = 'fcx-today';
    statsEl.innerHTML = `<div class="fcx-today-t"><b>${pct} % prêt</b><small>${done+seen} ${done+seen>1?_pMot().p:_pMot().s} vu${done+seen>1?'s':''} sur ${total}${next ? ` · prochain examen : <span translate="no">${escapeHTML(next[1].name)}</span> ${next[0] === 0 ? 'aujourd’hui' : 'dans ' + next[0] + ' jour' + (next[0] > 1 ? 's' : '')}` : ''}</small></div>
      <div class="fcx-prog"><i class="m" style="flex:${done}"></i><i class="l" style="flex:${seen}"></i><i class="n" style="flex:${todo}"></i></div>
      <div class="fcx-leg"><span><i class="m"></i>${done} maîtrisé${done>1?'s':''}</span><span><i class="l"></i>${seen} en cours</span><span><i class="n"></i>${todo} à faire</span></div>`;
  } else if (statsEl) statsEl.style.display = 'none';

  // Grille des matières
  const grid = document.getElementById('pg-matieres-grid');
  if (!grid) return;

  if (!partielGroups.length) {
    grid.innerHTML = `<div class="k176-empty"><span class="ms">school</span><b>Aucune matière</b><p>Crée ta première matière et ajoute les ${_pMot().p} à réviser avant l’examen.</p><button class="btn btn-p" onclick="openPartielGroupModal(null)"><span class="ms">add</span> Nouvelle matière</button></div>`;
    const rc = document.getElementById('pg-right-col'); if (rc) rc.style.display = 'none';
    return;
  }

  // ── Grille des matières (toujours affichée en premier) ──
  const _past = g => { const d = _pgDaysLeft(g); return d !== null && d < 0; };
  const _tiles = L => L.map(g => {
    const own = partiels.filter(p => p.groupId === g.id), themes = own.filter(_pNeed), px = !own.length && window.kcPlanExam ? window.kcPlanExam(g.id) : null;   /* v212 */
    const gpct = px ? px.pct : _groupScore(g.id), gn = px ? px.N : themes.length;
    const gdone = px ? px.solid : themes.filter(p => p.status === 'done').length;
    const gseen = px ? px.seen - px.solid : themes.filter(p => p.status === 'seen').length;
    const gtodo = px ? px.N - px.seen : themes.filter(p => p.status === 'todo').length;
    const daysLeft = _pgDaysLeft(g), gcol = window.kcPlanColor ? window.kcPlanColor(g.id) : '';
    const barColor = gpct >= 75 ? '#22c55e' : gpct >= 40 ? '#f59e0b' : gpct > 0 ? '#ef4444' : 'var(--surf-highest)';
    const dColor = daysLeft === null ? 'var(--on-sv)' : daysLeft <= 3 ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : '#22c55e';
    const feelEmoji = g.feel === 'good' ? '<span class="ms" style="font-size:18px;color:#12A35E;vertical-align:-3px">sentiment_satisfied</span>' : g.feel === 'bad' ? '<span class="ms" style="font-size:18px;color:var(--error);vertical-align:-3px">sentiment_stressed</span>' : g.feel === 'medium' ? '<span class="ms" style="font-size:18px;color:var(--gold);vertical-align:-3px">sentiment_neutral</span>' : '';
    const examStr = g.examDate ? new Date(g.examDate).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}) : null;
    const past = daysLeft !== null && daysLeft < 0;
    const rem = gtodo + Math.round(gseen * .5), perDay = daysLeft > 0 && rem > 0 ? Math.ceil(rem / daysLeft) : 0;
    return `<div class="k176-tile k176-pt${past ? ' past' : ''}" onclick="openPGDetail('${g.id}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'&&event.target===this)openPGDetail('${g.id}')">
      <div class="k176-tt">${gcol ? `<i class="k212-dot" style="--c:${escapeHTML(gcol)}"></i>` : ''}<b translate="no">${escapeHTML(g.name)}</b>${feelEmoji}<button type="button" class="k176-mini" onclick="event.stopPropagation();partielGroupMenu(this,'${g.id}')" aria-label="Options" title="Options"><span class="ms">more_horiz</span></button></div>
      <small>${gn ? `${gn} ${gn>1?_pMot().p:_pMot().s} · ${gdone} maîtrisé${gdone>1?'s':''} · ${gseen} en cours` : `Choisis la matière ou les ${_pMot().p} à réviser`}</small>
      <div class="k176-bar"><i style="width:${gpct}%;background:${barColor}"></i></div>
      <div class="k176-ft"><span>${gpct} %</span><span${past || daysLeft === null ? '' : ` style="color:${dColor}"`}>${daysLeft === null ? 'Pas de date' : (past ? 'Passé · ' : daysLeft === 0 ? 'Aujourd’hui · ' : 'J−' + daysLeft + ' · ') + examStr}</span></div>
    </div>`;
  }).join('');
  const _nx = partielGroups.filter(g => !_past(g)).sort((a, b) => (a.examDate || '9') < (b.examDate || '9') ? -1 : 1), _old = partielGroups.filter(_past).sort((a, b) => a.examDate < b.examDate ? 1 : -1);
  grid.innerHTML = `<div class="k176-sec">Matières <small>${_nx.length}</small></div>${_nx.length ? `<div class="k176-grid">${_tiles(_nx)}</div>` : '<p class="k212-no">Aucun examen à venir. Ajoute-en un ici ou dans l’agenda (type « Examen ») : il apparaît aux deux endroits.</p>'}${_old.length ? `<details class="k212-old"><summary><span class="ms">history</span>Examens passés <small>${_old.length}</small><span class="ms">expand_more</span></summary><div class="k176-grid">${_tiles(_old)}</div></details>` : ''}`;

  /* v211 : le vrai planning (kc-plan.js) à la place de l'ancien emploi du temps, qui donnait d'autres dates */
  if (window.kcPlanMini) {
    const rc = document.getElementById('pg-right-col'), h = window.kcPlanMini();
    if (rc) { rc.style.display = h ? '' : 'none'; document.getElementById('pg-intensif-preview').innerHTML = h; }
    return;
  }
  // ── Emploi du temps global (colonne droite) ──
  const rightCol = document.getElementById('pg-right-col');
  const intensifEl = document.getElementById('pg-intensif-preview');
  if (!intensifEl) return;
  try {
    const todayStr = getLocalDateString(new Date());
    const feelMap = { good: 'Bien', medium: 'Moyen', bad: 'Pas bien' };
    const matieresPourAlgo = partielGroups
      .filter(g => g.examDate && _pgDaysLeft(g) > 0 && partiels.filter(p => p.groupId === g.id).length > 0)
      .map(g => ({
        id: g.id, nom_matiere: g.name, date_examen: g.examDate,
        nombre_themes: partiels.filter(p => p.groupId === g.id).length,
        niveau_confiance: feelMap[g.feel] || 'Moyen',
      }));

    if (!matieresPourAlgo.length) { if (rightCol) rightCol.style.display = 'none'; intensifEl.innerHTML = ''; return; }

    const cal = genererCalendrier(todayStr, matieresPourAlgo);
    const maxDaysGlobal = Math.max(...matieresPourAlgo.map(m => _cgDiffJours(todayStr, m.date_examen)));
    const totalTachesGlobal = Object.values(cal).flat().length;
    const palette = ['#6366f1','#f59e0b','#22c55e','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];
    const matiereColor = {};
    matieresPourAlgo.forEach((m, i) => { matiereColor[m.nom_matiere] = palette[i % palette.length]; });

    const phaseShort = p => p.startsWith('Voir + ') ? 'V+R' : p.startsWith('Voir') ? 'V' : p.startsWith('Rév') ? 'R' : '✓';

    const rows = [];
    for (let i = 0; i < maxDaysGlobal; i++) {
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() + i);
      const dateStr = getLocalDateString(d);
      const taches = cal[dateStr] || [];
      const isToday = i === 0;
      const examsJ = matieresPourAlgo.filter(m => m.date_examen === dateStr);
      let content = '';
      if (examsJ.length) {
        content = examsJ.map(m => `<span style="background:#ef444420;color:#ef4444;border-radius:99px;padding:2px 8px;font-size:11px;font-weight:800">${escapeHTML(m.nom_matiere)}</span>`).join(' ');
      } else if (!taches.length) {
        content = `<span style="font-size:11px;color:var(--on-sv);font-style:italic">Repos</span>`;
      } else {
        const byMat = {};
        taches.forEach(t => { if (!byMat[t.matiere]) byMat[t.matiere] = []; byMat[t.matiere].push(t); });
        content = Object.entries(byMat).map(([mat, ts]) => {
          const col = matiereColor[mat] || '#6366f1';
          const chips = ts.map(t => {
            const num = (t.theme.match(/\d+/) || ['?'])[0];
            return `<span style="background:${col}18;color:${col};border-radius:4px;padding:1px 5px;font-size:10px;font-weight:700">${phaseShort(t.phase)}${num}</span>`;
          }).join(' ');
          return `<div style="display:flex;align-items:center;gap:5px;margin-bottom:2px">
            <span style="font-size:11px;font-weight:700;color:${col};min-width:55px;max-width:75px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(mat)}</span>
            <div style="display:flex;flex-wrap:wrap;gap:3px">${chips}</div>
          </div>`;
        }).join('');
      }
      rows.push(`<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--border-subtle);${isToday?'background:var(--primary)08;margin:0 -4px;padding:7px 4px;border-radius:6px':''}">
        <div style="min-width:40px;text-align:center;flex-shrink:0">
          <div style="font-size:15px;font-weight:900;color:${isToday?'var(--primary)':'var(--on-surface)'}">${d.getDate()}</div>
          <div style="font-size:9px;color:var(--on-sv);text-transform:uppercase;font-weight:700">${d.toLocaleDateString('fr-FR',{weekday:'short'})}</div>
          ${isToday?`<div style="font-size:8px;color:var(--primary);font-weight:800">Auj.</div>`:''}
        </div>
        <div style="flex:1;min-width:0">${content}</div>
      </div>`);
    }

    const legende = matieresPourAlgo.map(m =>
      `<span style="background:${matiereColor[m.nom_matiere]}18;color:${matiereColor[m.nom_matiere]};border-radius:99px;padding:2px 8px;font-size:10px;font-weight:700">${escapeHTML(m.nom_matiere)}</span>`
    ).join('');

    if (rightCol) rightCol.style.display = '';
    intensifEl.innerHTML = `<div style="background:var(--surface);border-radius:var(--r-xl);padding:16px;border:1px solid var(--border-subtle);box-shadow:var(--sh);position:sticky;top:12px">
      <div style="font-size:14px;font-weight:800;color:var(--on-surface);margin-bottom:2px">Emploi du temps</div>
      <div style="font-size:11px;color:var(--on-sv);margin-bottom:8px">${totalTachesGlobal} tâches · V=Voir R=Réviser ✓=Re-rév.</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">${legende}</div>
      <div style="max-height:70vh;overflow-y:auto;padding-right:2px">${rows.join('')}</div>
    </div>`;
  } catch(e) {
    console.error('Calendrier erreur:', e);
    if (rightCol) {
      rightCol.style.display = '';
      intensifEl.innerHTML = `<div style="background:var(--surface);border-radius:var(--r-xl);padding:16px;border:1px solid var(--border-subtle)"><div style="color:var(--error);font-size:12px">Erreur calendrier: ${e.message}</div></div>`;
    }
  }
}

function partielGroupMenu(b, id) {
  window.kcAhMenu(b, [['edit', 'Modifier', () => openPartielGroupModal(id)], ['delete', 'Supprimer', () => _deletePartielGroup(id), 'bad']]);
}
function _deletePartielGroup(gid) {
  const g = partielGroups.find(x => x.id === gid);
  if (!g) return;
  showConfirm(`Supprimer "${g.name}" ?`, g.examDate ? 'Ses ' + _pMot().p + ' et son examen (agenda, planning) seront supprimés définitivement.' : 'Les ' + _pMot().p + ' seront supprimés définitivement.', 'Supprimer', () => {
    if (window.kcExamDrop) window.kcExamDrop(gid);
    partiels = partiels.filter(p => p.groupId !== gid);
    partielGroups = partielGroups.filter(x => x.id !== gid);
    saveAll(); renderPartiels(); renderPartielsHomeCard();
    if(typeof renderPlanHomeCard==='function')renderPlanHomeCard();
    showNotif('Matière supprimée','ok');
  });
}

// ── Vue détail d'une matière ──
function openPGDetail(gid) {
  _pgDetailId = gid;
  document.getElementById('pg-list-view').style.display = 'none';
  document.getElementById('pg-detail-view').style.display = '';
  renderPGDetail();
}

// ══════════════════════════════════════════════════
// ALGORITHME DE CALENDRIER — Gemini v2
// Load-balancing + scoring dynamique + dépendances
// entre phases. Clés = dates YYYY-MM-DD.
// ══════════════════════════════════════════════════

function _cgDiffJours(date1, date2) {
  return Math.ceil((new Date(date2) - new Date(date1)) / (1000 * 60 * 60 * 24));
}
function _cgAjouterJours(date, jours) {
  const d = new Date(date);
  d.setDate(d.getDate() + jours);
  return getLocalDateString(d);
}
function _cgCalculerScore(tache, jourActuel) {
  let score = 0;
  if (tache.confiance === 'Pas bien') score += 10;
  if (tache.confiance === 'Moyen')    score += 5;
  if (tache.phase.includes('Voir'))   score += 8;
  score += (100 / Math.max(1, tache.joursAvantExamen - jourActuel));
  return score;
}

/**
 * @param {string} dateAujourdhui  'YYYY-MM-DD'
 * @param {Array}  matieres  [{id, nom_matiere, date_examen, nombre_themes, niveau_confiance}]
 *   niveau_confiance : 'Pas bien' | 'Moyen' | 'Bien'
 * @returns {Object} { [dateStr]: [{matiere, theme:'Thème N', phase}] }
 */
function _cgCapPhase(phase) {
  if (phase.startsWith('Voir')) return _CAP_VOIR;
  if (phase.startsWith('Réviser')) return _CAP_REVISER;
  return _CAP_REREVISER;
}
function _cgPhaseKey(phase) {
  if (phase.startsWith('Voir')) return 'voir';
  if (phase.startsWith('Réviser')) return 'reviser';
  return 'rereviser';
}

function genererCalendrier(dateAujourdhui, matieres) {
  const maxJours = Math.max(...matieres.map(m => _cgDiffJours(dateAujourdhui, m.date_examen)).filter(j => j > 0));
  if (!maxJours) return {};

  const calendrier = {};
  for (let j = 0; j < maxJours; j++) calendrier[_cgAjouterJours(dateAujourdhui, j)] = [];

  const sprintDays = maxJours <= 7 ? 1
    : maxJours <= 20 ? Math.max(2, Math.round(maxJours * 0.15))
    : Math.min(10, Math.max(3, Math.round(maxJours * 0.12)));
  const mainDays = maxJours - sprintDays;

  const taches = [];

  matieres.forEach(matiere => {
    const jr = _cgDiffJours(dateAujourdhui, matiere.date_examen);
    if (jr <= 0) return;
    const mMain = Math.min(mainDays, jr - sprintDays);
    const N = matiere.nombre_themes;

    // Espacements fixes par phase (méthode SRS) :
    // Voir → +2j Réviser → +9j Re-réviser → +20j Re-réviser 2
    let phases, spacings;
    if (matiere.niveau_confiance === 'Pas bien') {
      phases   = ['Voir', 'Réviser', 'Re-réviser 1', 'Re-réviser 2'];
      spacings = [0, 2, 9, 20];
    } else if (matiere.niveau_confiance === 'Moyen') {
      phases   = ['Voir', 'Réviser', 'Re-réviser'];
      spacings = [0, 2, 9];
    } else {
      phases   = ['Voir + Réviser', 'Re-réviser'];
      spacings = [0, 7];
    }

    // Étaler les Voir sur les 55% premiers jours de mMain
    // (laisse de la place pour les Réviser et Re-réviser après le dernier Voir)
    const voirZone = Math.max(1, Math.floor(mMain * 0.55));
    for (let t = 0; t < N; t++) {
      const jourVoir = Math.floor((t / Math.max(1, N)) * voirZone);
      phases.forEach((phase, idx) => {
        const jourIdeal = jourVoir + spacings[idx];
        taches.push({ matiere: matiere.nom_matiere, theme: `Thème ${t + 1}`, phase, jourIdeal, dateExamen: matiere.date_examen });
      });
    }
  });

  // Trier chronologiquement puis placer (jour idéal ou 1er slot dispo, jamais après l'exam)
  taches.sort((a, b) => a.jourIdeal - b.jourIdeal);

  taches.forEach(tache => {
    const key = _cgPhaseKey(tache.phase);
    const cap = key === 'voir' ? _CAP_VOIR : key === 'reviser' ? _CAP_REVISER : _CAP_REREVISER;
    for (let delta = 0; delta < mainDays; delta++) {
      const dateKey = _cgAjouterJours(dateAujourdhui, tache.jourIdeal + delta);
      if (dateKey >= tache.dateExamen) break; // ne pas placer après (ou le jour de) l'examen
      const jour = calendrier[dateKey];
      if (!jour) continue;
      if (jour.filter(t => _cgPhaseKey(t.phase) === key).length >= cap) continue;
      if (jour.some(t => t.theme === tache.theme && t.matiere === tache.matiere)) continue;
      jour.push({ matiere: tache.matiere, theme: tache.theme, phase: tache.phase });
      break;
    }
  });

  // ── Sprint final ──
  const sprintThemes = [];
  matieres.forEach(m => {
    for (let t = 1; t <= m.nombre_themes; t++)
      sprintThemes.push({ matiere: m.nom_matiere, theme: `Thème ${t}`, phase: 'Re-réviser', dateExamen: m.date_examen });
  });
  let si = 0;
  for (let pass = 0; pass < 4 && si < sprintThemes.length; pass++) {
    for (let j = maxJours - sprintDays; j < maxJours && si < sprintThemes.length; j++) {
      const dateKey = _cgAjouterJours(dateAujourdhui, j);
      if (dateKey >= sprintThemes[si].dateExamen) { si++; continue; } // skip si après exam
      const jour = calendrier[dateKey] || [];
      const places = Math.max(0, _CAP_REREVISER - jour.filter(t => _cgPhaseKey(t.phase) === 'rereviser').length);
      for (let k = 0; k < places && si < sprintThemes.length; k++, si++) jour.push(sprintThemes[si]);
    }
  }

  return calendrier;
}

function renderPGDetail() {
  const el = document.getElementById('pg-detail-content');
  if (!el || !_pgDetailId) return;
  const g = partielGroups.find(x => x.id === _pgDetailId);
  if (!g) { renderPartiels(); return; }

  const themes = partiels.filter(p => p.groupId === _pgDetailId);
  const need  = themes.filter(_pNeed);
  const done  = need.filter(p => p.status === 'done');
  const seen  = need.filter(p => p.status === 'seen');
  const todo  = need.filter(p => p.status === 'todo');
  const px = !themes.length && window.kcPlanExam ? window.kcPlanExam(_pgDetailId) : null;   /* v212 : thèmes de la matière du site */
  const gpct  = px ? px.pct : _groupScore(_pgDetailId), gn = px ? px.N : need.length, gd = px ? px.solid : done.length, gs = px ? px.seen - px.solid : seen.length, gt = px ? px.N - px.seen : todo.length;
  const daysLeft   = _pgDaysLeft(g);
  const barColor   = gpct >= 75 ? '#22c55e' : gpct >= 40 ? '#f59e0b' : gpct > 0 ? '#ef4444' : 'var(--surf-highest)';
  const dColor     = daysLeft === null ? 'var(--on-sv)' : daysLeft <= 3 ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : '#22c55e';
  const feelEmoji  = g.feel === 'good' ? '<span class="ms" style="font-size:18px;color:#12A35E;vertical-align:-3px">sentiment_satisfied</span>' : g.feel === 'bad' ? '<span class="ms" style="font-size:18px;color:var(--error);vertical-align:-3px">sentiment_stressed</span>' : '<span class="ms" style="font-size:18px;color:var(--gold);vertical-align:-3px">sentiment_neutral</span>';

  // ── Couleurs des phases (nouvel algo) ──
  function _phaseInfo(phase) {
    if (phase.startsWith('Voir + Réviser')) return { label: 'Voir + Réviser', color: '#8b5cf6', bg: '#8b5cf615' };
    if (phase.startsWith('Voir'))           return { label: 'Voir',           color: '#6366f1', bg: '#6366f115' };
    if (phase.startsWith('Réviser'))        return { label: 'Réviser',        color: '#f59e0b', bg: '#f59e0b15' };
    return                                         { label: 'Re-réviser',      color: '#22c55e', bg: '#22c55e15' };
  }

  // ── Générer le calendrier (nouvel algo) ──
  const feelMap = { good: 'Bien', medium: 'Moyen', bad: 'Pas bien' };
  const todayStr = getLocalDateString(new Date());
  const matieresPourAlgo = [{
    id: g.id,
    nom_matiere: g.name,
    date_examen: g.examDate,
    nombre_themes: themes.length,
    niveau_confiance: feelMap[g.feel] || 'Moyen',
  }];
  const calendrier = (daysLeft !== null && daysLeft > 0 && themes.length > 0 && g.examDate)
    ? genererCalendrier(todayStr, matieresPourAlgo)
    : {};

  // Compter le total de tâches planifiées
  const totalTaches = Object.values(calendrier).flat().length;

  // ── Construire l'agenda HTML ──
  let agendaHTML = '';
  if (daysLeft !== null && daysLeft > 0) {
    const today = new Date(); today.setHours(0,0,0,0);
    const ed = g.examDate ? new Date(g.examDate + 'T00:00:00') : null;

    const rows = [];
    for (let i = 0; i < daysLeft; i++) {
      const d = new Date(today); d.setDate(today.getDate() + i);
      const dateStr = getLocalDateString(d);
      const isToday = i === 0;
      const taches = calendrier[dateStr] || [];

      // Regrouper par phase normalisée → numéros de thèmes
      const byPhase = {};
      taches.forEach(t => {
        const pi = _phaseInfo(t.phase);
        const key = pi.label;
        if (!byPhase[key]) byPhase[key] = { pi, nums: [] };
        const m = t.theme.match(/\d+/);
        if (m) byPhase[key].nums.push(parseInt(m[0]));
      });

      let content = '';
      if (!taches.length) {
        content = `<span style="font-size:11px;color:var(--on-sv);font-style:italic">Repos</span>`;
      } else {
        content = Object.values(byPhase).map(({ pi, nums }) => {
          nums.sort((a, b) => a - b);
          // Grouper les numéros en plages lisibles : [1,2,3,5] → "1-3, 5"
          const ranges = [];
          let start = nums[0], end = nums[0];
          for (let k = 1; k < nums.length; k++) {
            if (nums[k] === end + 1) { end = nums[k]; }
            else { ranges.push(start === end ? `${start}` : `${start}-${end}`); start = end = nums[k]; }
          }
          ranges.push(start === end ? `${start}` : `${start}-${end}`);
          return `<div style="background:${pi.bg};border-left:2px solid ${pi.color};border-radius:0 6px 6px 0;padding:3px 7px;margin-bottom:2px">
            <div style="font-size:10px;font-weight:700;color:${pi.color}">${pi.label}</div>
            <div style="font-size:12px;font-weight:600;color:var(--on-surface)">${nums.length>1?_pMot().P:_pMot().S} ${ranges.join(', ')} <span style="color:var(--on-sv);font-weight:400">(${nums.length})</span></div>
          </div>`;
        }).join('');
      }

      rows.push(`<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--border-subtle);${isToday?'background:var(--primary)08;margin:0 -4px;padding:7px 4px;border-radius:6px':''}">
        <div style="min-width:42px;text-align:center;flex-shrink:0">
          <div style="font-size:15px;font-weight:900;color:${isToday?'var(--primary)':'var(--on-surface)'}">${d.getDate()}</div>
          <div style="font-size:9px;color:var(--on-sv);text-transform:uppercase;font-weight:700">${d.toLocaleDateString('fr-FR',{weekday:'short'})}</div>
          ${isToday?`<div style="font-size:8px;color:var(--primary);font-weight:800">Auj.</div>`:''}
        </div>
        <div style="flex:1;min-width:0">${content}</div>
      </div>`);
    }

    // Ligne exam
    if (ed) rows.push(`<div style="display:flex;gap:10px;padding:10px 4px;background:#ef444418;border-radius:8px;margin-top:4px">
      <div style="min-width:42px;text-align:center;flex-shrink:0">
        <div style="font-size:15px;font-weight:900;color:#ef4444">${ed.getDate()}</div>
        <div style="font-size:9px;color:#ef4444;text-transform:uppercase;font-weight:700">${ed.toLocaleDateString('fr-FR',{weekday:'short'})}</div>
      </div>
      <div style="font-size:13px;font-weight:800;color:#ef4444;line-height:1.8">Examen<br>
        <span style="font-size:11px;font-weight:400;color:var(--on-sv)">${ed.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}</span>
      </div>
    </div>`);

    agendaHTML = `<div class="pg-detail-agenda">
      <div style="font-size:13px;font-weight:800;color:var(--on-surface);margin-bottom:2px">Calendrier de révision</div>
      <div style="font-size:11px;color:var(--on-sv);margin-bottom:10px">${daysLeft<0?'Passé':'J−'+daysLeft} · ${totalTaches} tâches planifiées · ${themes.length} ${themes.length>1?_pMot().p:_pMot().s}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        ${['Voir','Réviser','Re-réviser','Voir + Réviser'].map(p=>{ const pi=_phaseInfo(p); return `<span style="font-size:10px;font-weight:700;color:${pi.color};background:${pi.bg};padding:2px 7px;border-radius:99px">${pi.label}</span>`; }).join('')}
      </div>
      ${rows.join('')}
    </div>`;
  } else if (daysLeft === null) {
    agendaHTML = `<div class="pg-detail-agenda" style="text-align:center;padding:24px 16px">
      <div style="margin-bottom:10px"><span class="ms" style="font-size:32px;color:var(--on-sv)">calendar_month</span></div>
      <div style="font-size:14px;font-weight:700;margin-bottom:6px">Pas de date d'exam</div>
      <div style="font-size:12px;color:var(--on-sv);margin-bottom:14px">Ajoute une date pour générer ton calendrier automatiquement</div>
      <button class="btn btn-p btn-sm" onclick="openPartielGroupModal('${g.id}')">Ajouter une date</button>
    </div>`;
  } else {
    agendaHTML = `<div class="pg-detail-agenda" style="text-align:center;padding:24px 16px;color:var(--on-sv)">Examen passé.</div>`;
  }

  // ── Carte thème (liste gauche) ──
  const siMap = {
    todo: { label: 'Non commencé', color: 'var(--error)',    icon: 'radio_button_unchecked' },
    seen: { label: 'En cours',     color: 'var(--gold)',     icon: 'timelapse' },
    done: { label: 'Maîtrisé',     color: 'var(--kc-success)', icon: 'check_circle' },
  };

  function themeCard(p, idx) {
    const si = _pNeed(p) ? siMap[p.status] || siMap.todo : { label: 'Pas besoin', color: 'var(--on-sv)' };
    // Trouver la date à laquelle ce thème est "à voir" dans le calendrier
    const themeLabel = `Thème ${idx + 1}`;
    let dateVoir = null;
    for (const [dateStr, taches] of Object.entries(calendrier)) {
      if (taches.some(t => t.theme === themeLabel && t.phase.startsWith('Voir'))) { dateVoir = dateStr; break; }
    }
    let dateLabel = '';
    if (dateVoir !== null) {
      const isToday2 = dateVoir === todayStr;
      const d = new Date(dateVoir + 'T00:00:00');
      dateLabel = isToday2
        ? `<span style="background:#ef444415;color:#ef4444;font-size:10px;font-weight:700;padding:1px 6px;border-radius:99px;margin-left:6px">Aujourd'hui</span>`
        : `<span style="color:var(--on-sv);font-size:10px;margin-left:6px">${d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</span>`;
    }
    return `<div class="pg-theme-card" onclick="openPartielModal('${p.id}','${_pgDetailId}')">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="min-width:28px;height:28px;border-radius:50%;background:var(--surf-low);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:var(--on-sv);flex-shrink:0">${idx+1}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:700;color:var(--on-surface)" translate="no">${escapeHTML(p.name)}${dateLabel}</div>
          <div style="font-size:11px;color:${si.color};font-weight:600">${si.label}</div>
        </div>
        <span class="ms" style="font-size:16px;color:var(--on-sv)">chevron_right</span>
      </div>
    </div>`;
  }

  if (window.kcPlanMini) agendaHTML = window.kcPlanMini(g.id);

  el.innerHTML = `<div class="wrap">
    <div class="hub-header kc-pagehead k176-h">
      <button class="hub-back" onclick="renderPartiels()" aria-label="Retour aux partiels"><span class="ms">arrow_back</span></button>
      <div class="k176-ht"><p class="hub-kicker">Mes partiels</p><h1 class="hub-title" translate="no">${escapeHTML(g.name)}</h1></div>
      <button class="btn btn-sm btn-g" onclick="openPartielGroupModal('${g.id}')"><span class="ms">edit</span> Modifier</button>
      <button class="btn btn-sm btn-p" onclick="openPartielModal(null,'${g.id}')"><span class="ms">add</span> Ajouter un ${_pMot().s}</button>
    </div>

    <section class="fcx-today"><div class="fcx-today-t"><b>${gpct} % prêt${daysLeft === null ? '' : daysLeft < 0 ? ' · examen passé' : daysLeft === 0 ? ' · examen aujourd’hui' : ` · examen dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}`}</b><small>${gn} ${gn>1?_pMot().p:_pMot().s}</small></div>
      <div class="fcx-prog"><i class="m" style="flex:${gd}"></i><i class="l" style="flex:${gs}"></i><i class="n" style="flex:${gt}"></i></div>
      <div class="fcx-leg"><span><i class="m"></i>${gd} maîtrisé${gd>1?'s':''}</span><span><i class="l"></i>${gs} en cours</span><span><i class="n"></i>${gt} à faire</span></div></section>

    <div class="pg-detail-grid">
      <div class="pg-detail-left">
        <div class="k176-sec">${_pMot().P} <small>${gn}</small>${gn && window.kcPlanRead ? `<button type="button" class="btn btn-g btn-sm k212-rd" onclick="kcPlanRead('${g.id}')"><span class="ms">checklist</span> Ce que j’ai déjà lu</button>` : ''}</div>
        ${themes.length ? themes.map((p, i) => themeCard(p, i)).join('') : window.kcPlanList && window.kcPlanList(g.id) || `<div style="text-align:center;padding:32px;color:var(--on-sv)">
          <div style="margin-bottom:10px"><span class="ms" style="font-size:32px;color:var(--on-sv)">edit_note</span></div>
          <div style="font-size:14px;font-weight:600;margin-bottom:6px">Aucun ${_pMot().s}</div>
          <button class="btn btn-p btn-sm" onclick="openPartielModal(null,'${g.id}')">+ Ajouter un ${_pMot().s}</button>${window.kcPlanPick ? ` <button class="btn btn-g btn-sm" onclick="kcPlanPick('${g.id}')">Choisir une matière du site</button>` : ''}
        </div>`}
      </div>
      <div class="pg-detail-right">
        ${agendaHTML}
      </div>
    </div>
    <div style="height:80px"></div>
  </div>`;
}

function togglePartielGroup(gid) {} // rétrocompat


// ── Groupe modal ──
function openPartielGroupModal(id) {
  _partielGroupEditId = id;
  _pgFeel = 'medium';

  // Remplir le sélecteur de dossiers liés
  const folderSel = document.getElementById('pg-folder-sel');
  const activeFolders = folders.filter(f => !isFolderArchived(f.id) && f.type !== 'annales');
  folderSel.innerHTML = '<option value="">— Aucun dossier —</option>' +
    activeFolders.map(f => `<option value="${f.id}">${f.name}</option>`).join('');

  if (id) {
    const g = partielGroups.find(x => x.id === id);
    if (!g) return;
    document.getElementById('pg-modal-title').textContent = 'Modifier la matière';
    document.getElementById('pg-name').value = g.name;
    document.getElementById('pg-exam-date').value = g.examDate || '';
    _pgFeel = g.feel || 'medium';
    folderSel.value = g.folderId || '';
    document.getElementById('pg-delete-btn').style.display = '';
  } else {
    document.getElementById('pg-modal-title').textContent = 'Nouvelle matière';
    document.getElementById('pg-name').value = '';
    document.getElementById('pg-exam-date').value = '';
    folderSel.value = '';
    document.getElementById('pg-delete-btn').style.display = 'none';
  }
  selectPGFeel(_pgFeel);
  openModal('modal-partiel-group');
  setTimeout(() => document.getElementById('pg-name').focus(), 120);
}

function savePartielGroup() {
  const name = document.getElementById('pg-name').value.trim();
  if (!name) { showNotif('Donne un nom à la matière', 'error'); return; }
  const examDate = document.getElementById('pg-exam-date').value || null;
  const feel = _pgFeel;
  const folderId = document.getElementById('pg-folder-sel').value || null;
  if (_partielGroupEditId) {
    const idx = partielGroups.findIndex(x => x.id === _partielGroupEditId);
    if (idx >= 0) partielGroups[idx] = { ...partielGroups[idx], name, examDate, feel, folderId };
  } else {
    partielGroups.push({ id: uid(), name, examDate, feel, folderId });
  }
  saveAll();
  if (window.kcExamSync) window.kcExamSync('group');   /* v212 : la date part aussi dans l'agenda */
  closeModal('modal-partiel-group');
  if (_pgDetailId) { renderPGDetail(); } else { renderPartiels(); }
  renderPartielsHomeCard();
  showNotif(_partielGroupEditId ? 'Matière mise à jour' : 'Matière créée !', 'ok');
}

function deletePartielGroup() {
  if (!_partielGroupEditId) return;
  showConfirm(
    'Supprimer cette matière ?',
    'Les ' + _pMot().p + ' de cette matière seront déplacés dans "Sans matière". Son examen disparaît aussi de l’agenda et du planning.',
    'Supprimer',
    () => {
      if (window.kcExamDrop) window.kcExamDrop(_partielGroupEditId);
      partiels = partiels.map(p => p.groupId === _partielGroupEditId ? { ...p, groupId: null } : p);
      partielGroups = partielGroups.filter(x => x.id !== _partielGroupEditId);
      saveAll();
      closeModal('modal-partiel-group');
      renderPartiels();
      renderPartielsHomeCard();
      if(typeof renderPlanHomeCard==='function')renderPlanHomeCard();
      showNotif('Matière supprimée', 'ok');
    }
  );
}

// ── Onglet Intensif ──
function renderPartielsIntensif() {
  const el = document.getElementById('partiels-intensif');
  if (!el) return;
  const today = new Date(); today.setHours(0,0,0,0);

  const rows = partielGroups.map(g => {
    const themes = partiels.filter(p => p.groupId === g.id);
    const total = themes.length;
    const done = themes.filter(p => p.status === 'done').length;
    const seen = themes.filter(p => p.status === 'seen').length;
    const todo = themes.filter(p => p.status === 'todo').length;
    const gpct = _groupScore(g.id);
    const remaining = todo + Math.round(seen * 0.5);
    let daysLeft = null, examStr = null;
    if (g.examDate) {
      const ed = new Date(g.examDate); ed.setHours(0,0,0,0);
      daysLeft = Math.ceil((ed - today) / 86400000);
      examStr = ed.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    }
    const dailyTarget = (daysLeft !== null && daysLeft > 0 && remaining > 0) ? Math.ceil(remaining / daysLeft) : null;
    const urgency = daysLeft !== null ? daysLeft : 9999;
    let statusColor, statusLabel;
    if (!g.examDate) { statusColor = 'var(--on-sv)'; statusLabel = 'Sans date d\'examen'; }
    else if (daysLeft <= 0) { statusColor = 'var(--on-sv)'; statusLabel = 'Examen passé'; }
    else if (g.feel === 'bad' || (daysLeft <= 3 && gpct < 60)) { statusColor = 'var(--error)'; statusLabel = 'Critique'; }
    else if (g.feel === 'medium' || (daysLeft <= 7 && gpct < 80)) { statusColor = 'var(--gold)'; statusLabel = 'À surveiller'; }
    else { statusColor = 'var(--tertiary)'; statusLabel = 'Dans les temps'; }
    const expired = daysLeft !== null && daysLeft <= 0;
    return { g, total, done, seen, todo, gpct, remaining, daysLeft, examStr, dailyTarget, urgency, statusColor, statusLabel, expired };
  }).sort((a, b) => a.urgency - b.urgency);

  const withDate = rows.filter(r => r.g.examDate && !r.expired);
  const noDate = rows.filter(r => !r.g.examDate);
  const expired = rows.filter(r => r.expired);

  let html = '';

  // Matières sans date — section de setup rapide
  if (noDate.length) {
    html += `<div style="background:var(--surf-low);border-radius:var(--r-xl);padding:14px;margin-bottom:14px;border:1px solid var(--border-subtle)">
      <div style="font-size:12px;font-weight:700;color:var(--on-sv);margin-bottom:10px;text-transform:uppercase;letter-spacing:.6px">Ajouter une date d'exam</div>
      ${noDate.map(r => `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 4px;border-bottom:1px solid var(--border-subtle)">
        <span style="font-size:14px;font-weight:600;color:var(--on-surface)">${escapeHTML(r.g.name)}</span>
        <button class="btn btn-sm btn-p" style="font-size:12px;padding:5px 12px" onclick="openPartielGroupModal('${r.g.id}')">
          <span class="ms" style="font-size:13px;vertical-align:middle">add</span> Ajouter date
        </button>
      </div>`).join('')}
    </div>`;
  }

  // Matières avec date — affichage principal
  if (withDate.length) {
    html += withDate.map(r => {
      const {g, total, done, seen, todo, gpct, remaining, daysLeft, examStr, dailyTarget, statusColor, statusLabel} = r;
      const barColor = gpct >= 75 ? 'var(--tertiary)' : gpct >= 40 ? 'var(--gold)' : 'var(--error)';
      const dColor = daysLeft <= 3 ? 'var(--error)' : daysLeft <= 7 ? 'var(--gold)' : 'var(--tertiary)';
      const feelEmoji = g.feel === 'good' ? '<span class="ms" style="font-size:18px;color:#12A35E;vertical-align:-3px">sentiment_satisfied</span>' : g.feel === 'bad' ? '<span class="ms" style="font-size:18px;color:var(--error);vertical-align:-3px">sentiment_stressed</span>' : g.feel === 'medium' ? '<span class="ms" style="font-size:18px;color:var(--gold);vertical-align:-3px">sentiment_neutral</span>' : '';
      const dailyHTML = dailyTarget ? `
        <div style="background:${statusColor}15;border-radius:10px;padding:10px 12px;margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-size:22px;font-weight:900;color:${statusColor};font-family:'Manrope',sans-serif;line-height:1">${dailyTarget}</div>
            <div style="font-size:11px;color:var(--on-sv)">${dailyTarget>1?_pMot().p:_pMot().s}/jour · ${remaining} restant${remaining>1?'s':''} sur ${daysLeft}j</div>
          </div>
          <button onclick="event.stopPropagation();openPartielGroupModal('${g.id}')" style="background:none;border:1px solid var(--border-subtle);border-radius:8px;padding:5px 10px;font-size:12px;color:var(--on-sv);cursor:pointer">Modifier</button>
        </div>` : '';
      return `<div style="background:var(--surface);border-radius:var(--r-xl);padding:16px;margin-bottom:12px;border:1px solid var(--border-subtle);box-shadow:var(--sh)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:10px">
          <div>
            <div style="font-size:16px;font-weight:800;color:var(--on-surface);margin-bottom:3px">${feelEmoji?feelEmoji+' ':''}${escapeHTML(g.name)}</div>
            <div style="font-size:12px;color:${statusColor};font-weight:700">${statusLabel}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;margin-left:8px">
            <div style="font-size:18px;font-weight:900;color:${dColor};font-family:'Manrope',sans-serif">${daysLeft<0?'Passé':'J−'+daysLeft}</div>
            <div style="font-size:11px;color:var(--on-sv)">${examStr}</div>
          </div>
        </div>
        <div style="height:7px;background:var(--surf-highest);border-radius:99px;overflow:hidden;margin-bottom:5px">
          <div style="height:100%;width:${gpct}%;background:${barColor};border-radius:99px;transition:width .8s var(--ease)"></div>
        </div>
        <div style="font-size:11px;color:var(--on-sv);display:flex;gap:10px;flex-wrap:wrap">
          <span style="font-weight:700;color:${barColor}">${gpct}%</span>
          <span>✓${done} maîtrisé${done>1?'s':''}</span><span>◑${seen} en cours</span><span>○${todo} à faire</span>
        </div>
        ${dailyHTML}
      </div>`;
    }).join('');
  } else if (!noDate.length) {
    html = `<div style="text-align:center;padding:40px 20px;color:var(--on-sv)">
      <div style="margin-bottom:12px"><span class="ms" style="font-size:40px;color:var(--on-sv)">calendar_month</span></div>
      <div style="font-weight:700;font-size:15px;margin-bottom:6px">Aucun examen à venir</div>
      <div style="font-size:13px">Ajoute une date d'examen à tes matières pour voir ici leur urgence.</div>
      <button class="btn btn-p" style="margin-top:16px" onclick="openPartielGroupModal(null)"><span class="ms" style="font-size:15px">add</span> Nouvelle matière</button>
    </div>`;
  }

  // Passés en bas
  if (expired.length) {
    html += `<details style="margin-top:8px"><summary style="font-size:12px;color:var(--on-sv);cursor:pointer;padding:6px 0;user-select:none">Examens passés (${expired.length})</summary>
      ${expired.map(r => `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:var(--surf-low);border-radius:10px;margin-top:6px;opacity:.6">
        <span style="font-size:14px;font-weight:600">${escapeHTML(r.g.name)}</span>
        <span style="font-size:12px;color:var(--on-sv)">${r.examStr}</span>
        <button onclick="openPartielGroupModal('${r.g.id}')" style="background:none;border:1px solid var(--border-subtle);border-radius:7px;padding:4px 8px;font-size:11px;color:var(--on-sv);cursor:pointer">Modifier</button>
      </div>`).join('')}
    </details>`;
  }

  el.innerHTML = html;
}

// ── Thème modal ──
function openPartielModal(id, groupId) {
  _partielEditId = id;
  _partielGroupCtx = groupId || null;
  _partielStatus = 'todo';
  _partielConf = 1;

  // Toujours reset en mode "single" à l'ouverture
  _partielMode = 'single';
  switchPartielMode('single');
  // Cacher le toggle si on est en mode édition
  document.getElementById('partiel-mode-toggle').style.display = id ? 'none' : '';

  const sel = document.getElementById('partiel-group-sel');
  sel.innerHTML = '<option value="">— Sans matière —</option>' +
    partielGroups.map(g => `<option value="${g.id}">${g.name}</option>`).join('');

  // Écoute changement de sélection matière → rafraîchir "also course" row
  sel.onchange = () => _updateAlsoCourseRow();

  // Écoute live sur les champs plage
  ['partiel-range-prefix','partiel-range-from','partiel-range-to'].forEach(id2 => {
    const el = document.getElementById(id2);
    if (el) el.oninput = _updateRangePreview;
  });

  if (id) {
    const p = partiels.find(x => x.id === id);
    if (!p) return;
    document.getElementById('modal-partiel-title').textContent = 'Modifier le ' + _pMot().s;
    document.getElementById('partiel-name').value = p.name;
    document.getElementById('partiel-delete-btn').style.display = '';
    _partielStatus = p.status;
    _partielConf = p.confidence || 1;
    sel.value = p.groupId || '';
  } else {
    document.getElementById('modal-partiel-title').textContent = 'Nouveau ' + _pMot().s;
    document.getElementById('partiel-name').value = '';
    document.getElementById('partiel-range-prefix').value = _pMot().S;
    document.getElementById('partiel-range-from').value = '1';
    document.getElementById('partiel-range-to').value = '';
    document.getElementById('partiel-delete-btn').style.display = 'none';
    if (_partielGroupCtx) sel.value = _partielGroupCtx;
  }
  _updatePartielStatusBtns();
  _updatePartielConfBtns();
  _updateRangePreview();
  openModal('modal-partiel');
  setTimeout(() => document.getElementById('partiel-name').focus(), 120);
}

function selectPartielStatus(val) {
  _partielStatus = val;
  _updatePartielStatusBtns();
  _updatePartielConfBtns();
}

function selectPartielConf(val) {
  _partielConf = val;
  _updatePartielConfBtns();
}

function _updatePartielStatusBtns() {
  document.querySelectorAll('.partiel-status-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.val === _partielStatus);
  });
  document.getElementById('partiel-confidence-row').style.display =
    _partielStatus === 'todo' ? 'none' : '';
}

function _updatePartielConfBtns() {
  document.querySelectorAll('.partiel-conf-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.val) === _partielConf);
  });
}

let _partielMode = 'single'; // 'single' | 'range'

function switchPartielMode(mode) {
  _partielMode = mode;
  document.querySelectorAll('.partiel-mode-btn').forEach(b => {
    const active = b.dataset.mode === mode;
    b.style.background = active ? 'var(--primary)' : 'transparent';
    b.style.color = active ? '#fff' : 'var(--primary)';
  });
  document.getElementById('partiel-single-row').style.display = mode === 'single' ? '' : 'none';
  document.getElementById('partiel-range-row').style.display = mode === 'range' ? '' : 'none';
  document.getElementById('partiel-delete-btn').style.display = mode === 'range' ? 'none' : (window._partielEditId ? '' : 'none');
  document.getElementById('partiel-save-btn').textContent = mode === 'range' ? 'Créer' : 'Enregistrer';
  // show "also create courses" only in range mode
  const gid = document.getElementById('partiel-group-sel').value;
  _updateAlsoCourseRow();
  _updateRangePreview();
}

/* v213 : l'aperçu et le bouton lisent la même chose (avant : « 1 » grisé n'était pas une vraie valeur → « Vérifie la plage de numéros ») */
function _pMot() { return window.kcMot ? window.kcMot() : { S: 'Thème', P: 'Thèmes', s: 'thème', p: 'thèmes' }; }
function _partielRange() {
  const v = id => parseInt(document.getElementById(id).value, 10);
  const prefix = document.getElementById('partiel-range-prefix').value.trim() || _pMot().S;
  let from = v('partiel-range-from'), to = v('partiel-range-to');
  if (isNaN(from)) from = 1;
  if (isNaN(to)) return { prefix, from, to: from, n: 0, err: 'Écris le dernier numéro' };
  if (from < 0 || to < from) return { prefix, from, to, n: 0, err: `Le dernier numéro doit être au moins ${from}` };
  const n = to - from + 1;
  return n > 200 ? { prefix, from, to, n: 0, err: 'Maximum 200 à la fois' } : { prefix, from, to, n, err: '' };
}
function _updateRangePreview() {
  const pre = document.getElementById('partiel-range-preview');
  if (!pre) return;
  const r = _partielRange(), M = _pMot(), a = i => `${r.prefix} ${i}`, b = document.getElementById('partiel-save-btn');
  pre.textContent = r.err ? r.err : `→ ${r.n} ${r.n > 1 ? M.p : M.s} : ${r.n <= 3 ? Array.from({ length: r.n }, (_, i) => a(r.from + i)).join(', ') : `${a(r.from)}, ${a(r.from + 1)} … ${a(r.to)}`}`;
  if (b && _partielMode === 'range') b.textContent = r.n ? `Créer ${r.n > 1 ? 'les ' + r.n + ' ' + M.p : '1 ' + M.s}` : `Créer les ${M.p}`;
}

function _updateAlsoCourseRow() {
  const row = document.getElementById('partiel-also-course-row');
  if (!row) return;
  const gid = document.getElementById('partiel-group-sel').value;
  const g = gid ? partielGroups.find(x => x.id === gid) : null;
  // show only in range mode AND when selected group has a linked folder
  const linkedFid = g && g.folderId ? g.folderId : null;
  row.style.display = (_partielMode === 'range' && linkedFid) ? '' : 'none';
  if (linkedFid) {
    const f = folders.find(x => x.id === linkedFid);
    const lbl = row.querySelector('label');
    if (lbl && f) lbl.childNodes[lbl.childNodes.length - 1].textContent = ` Créer aussi les cours dans "${f.name}"`;
  }
}

function savePartiel() {
  const groupId = document.getElementById('partiel-group-sel').value || null;

  if (_partielMode === 'range' && !_partielEditId) {
    // ── MODE PLAGE ──
    const { prefix, from, to, n: total, err } = _partielRange();
    if (err || !total) { showNotif(err || 'Vérifie les numéros', 'error'); document.getElementById('partiel-range-to').focus(); return; }
    const alsoCourse = document.getElementById('partiel-also-course').checked;
    const g = groupId ? partielGroups.find(x => x.id === groupId) : null;
    const linkedFid = g && g.folderId ? g.folderId : null;
    for (let n = from; n <= to; n++) {
      const name = `${prefix} ${n}`;
      partiels.push({ id: uid(), name, status: _partielStatus, confidence: _partielConf, groupId });
      if (alsoCourse && linkedFid) {
        courses.push({ id: uid(), folderId: linkedFid, name });
      }
    }
    saveAll();
    closeModal('modal-partiel');
    if (_pgDetailId) renderPGDetail(); else renderPartiels();
    renderPartielsHomeCard();
    if (alsoCourse && linkedFid) renderMatiere && renderMatiere();
    const M = _pMot();
    showNotif(`${total} ${total > 1 ? M.p : M.s} créé${total > 1 ? 's' : ''} !`, 'ok');
    return;
  }

  // ── MODE UNITAIRE ──
  const name = document.getElementById('partiel-name').value.trim();
  if (!name) { showNotif('Donne un nom au ' + _pMot().s, 'error'); return; }
  if (_partielEditId) {
    const idx = partiels.findIndex(x => x.id === _partielEditId);
    if (idx >= 0 && partiels[idx].status !== _partielStatus && window.kcPlanUnskip) window.kcPlanUnskip(_partielEditId);
    if (idx >= 0) partiels[idx] = { ...partiels[idx], name, status: _partielStatus, confidence: _partielConf, groupId };
  } else {
    partiels.push({ id: uid(), name, status: _partielStatus, confidence: _partielConf, groupId });
  }
  saveAll();
  closeModal('modal-partiel');
  if (_pgDetailId) renderPGDetail(); else renderPartiels();
  renderPartielsHomeCard();
  showNotif(_partielEditId ? _pMot().S + ' mis à jour' : _pMot().S + ' ajouté !', 'ok');
}

function deletePartiel() {
  if (!_partielEditId) return;
  partiels = partiels.filter(x => x.id !== _partielEditId);
  saveAll();
  closeModal('modal-partiel');
  if (_pgDetailId) renderPGDetail(); else renderPartiels();
  renderPartielsHomeCard();
  showNotif(_pMot().S + ' supprimé', 'ok');
}

// ── Import (supporte # Matière headers) ──
function importPartiels() {
  const raw = document.getElementById('partiel-import-txt').value;
  const lines = raw.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (!lines.length) { showNotif('Aucun ' + _pMot().s + ' détecté', 'error'); return; }

  let currentGroupId = null;
  let added = 0;

  lines.forEach(line => {
    if (line.startsWith('#')) {
      const gname = line.replace(/^#+\s*/, '').trim();
      if (!gname) return;
      let g = partielGroups.find(x => x.name.toLowerCase() === gname.toLowerCase());
      if (!g) { g = { id: uid(), name: gname }; partielGroups.push(g); }
      currentGroupId = g.id;
    } else {
      if (!partiels.find(p => p.name.toLowerCase() === line.toLowerCase())) {
        partiels.push({ id: uid(), name: line, status: 'todo', confidence: 1, groupId: currentGroupId });
        added++;
      }
    }
  });

  saveAll();
  closeModal('modal-partiel-import');
  document.getElementById('partiel-import-txt').value = '';
  renderPartiels();
  renderPartielsHomeCard();
  showNotif(added + ' ' + (added > 1 ? _pMot().p : _pMot().s) + ' importé' + (added > 1 ? 's' : '') + ' !', 'ok');
}

// ── Luminosité ──
window.applyBrightness = function(val){
  val = Math.min(100, Math.max(50, parseInt(val) || 100)); // Max 100% — pas de surbrillance
  localStorage.setItem('kp_brightness', String(val));
  document.documentElement.style.filter = val === 100 ? '' : 'brightness('+val+'%)';
  document.body.style.filter = ''; // s'assurer que body n'a pas de filtre parasite
  const label = document.getElementById('brightness-val');
  if(label) label.textContent = val + '%';
  const slider = document.getElementById('brightness-slider');
  if(slider) slider.value = val;
};
