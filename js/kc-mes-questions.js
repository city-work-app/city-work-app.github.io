/* =========================================================
   kc-mes-questions.js — retours du 12 décembre 2026
   Paramètres › « Mes questions » : ce qui est fini et ce qui ne l'est pas.
   Un élément « fini » (matière, dossier ou cours) = une entrée dans archivedFolders (data.js) : il n'est plus proposé dans les
   révisions du jour (isQActive) mais rien n'est effacé. kcFinish([ids], true|false, nom) sert aussi au menu ⋯ d'un cours (page QCM).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
const notif=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const pl=(n,a,b)=>`${n.toLocaleString('fr-FR')} ${n>1?(b||a+'s'):a}`;
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
const A=()=>G('archivedFolders',{})||{};
const fin=id=>!!A()[id];
window.kcFinish=function(ids,v,name){
  const ar=A();ids.forEach(id=>{if(v)ar[id]=new Date().toISOString();else delete ar[id];});
  if(v)try{const ef=JSON.parse(localStorage.getItem('kp_exam_folders')||'[]').filter(id=>!ids.includes(id));if(ef.length)localStorage.setItem('kp_exam_folders',JSON.stringify(ef));else localStorage.removeItem('kp_exam_folders');}catch(e){}
  if(typeof saveAll==='function')saveAll();
  const n=ids.length>1?ids.length+' éléments':name?`« ${name} »`:'C’est';
  notif(v?`${n} : fini. Plus proposé dans tes révisions du jour.`:`${n} : de nouveau à réviser.`,'ok');
};
/* onglet choisi : 'todo' | 'done' | 'all' */
let F=LS('kp_mg_fin','all');
function counts(qs){
  let ok=0,hard=0;const gd=typeof getDiff==='function'?getDiff:()=>'new';
  qs.forEach(q=>{const d=gd(q.id);if(d==='hard')hard++;if(d==='acquired'||d==='easy'||d==='medium')ok++;});
  return {n:qs.length,hard,p:qs.length?Math.round(ok/qs.length*100):0};
}
const ring=s=>`<span class="kx-ring k142-r" style="--p:${s.p};--rc:${s.p>=70?'#22c55e':s.p>=40?'#f59e0b':'#ef4444'}" title="${s.p} % acquis"><i>${s.n?s.p:0}</i></span>`;
const btnFin=(id,name,f,par)=>par?`<span class="k142-par" title="Fini avec sa matière ou son dossier"><span class="ms">check_circle</span>Fini</span>`
  :`<button type="button" class="k142-b${f?' on':''}" data-fin="${id}" data-n="${esc(name)}" title="${f?'Remettre dans « Pas fini »':'Marquer comme fini'}"><span class="ms">${f?'undo':'check'}</span><span>${f?'Remettre':'Fini'}</span></button>`;
const sub=(s,pre)=>`${pre?pre+' · ':''}${pl(s.n,'question')}${s.hard?` · <span style="color:var(--error)">${pl(s.hard,'difficile')}</span>`:''}`;
function tabs(items){
  const d=items.filter(x=>x.f).length,t=items.length-d;
  return `<div class="k142-tabs" role="tablist" aria-label="Fini ou pas fini">${[['all','Tout',items.length],['todo','Pas fini',t],['done','Fini',d]].map(x=>`<button type="button" role="tab" aria-selected="${F===x[0]}" class="${F===x[0]?'on':''}" data-ft="${x[0]}">${x[1]}<em>${x[2]}</em></button>`).join('')}</div>`;
}
const keep=x=>F==='all'||(F==='done')===!!x.f;
const none=()=>`<div class="k142-no"><span class="ms">${F==='done'?'task_alt':'celebration'}</span><b>${F==='done'?'Rien de fini pour l’instant':'Tout est fini ici'}</b><small>${F==='done'?'Touche « Fini » sur une matière ou un cours : il arrive ici et n’encombre plus tes révisions.':'Tu peux remettre un élément à réviser depuis l’onglet « Fini ».'}</small></div>`;
const del=(fn)=>`<button type="button" class="k142-x" ${fn} title="Supprimer" aria-label="Supprimer"><span class="ms">delete</span></button>`;
function byCid(){const m=new Map();(G('questions',[])||[]).forEach(q=>{let a=m.get(q.courseId);if(!a)m.set(q.courseId,a=[]);a.push(q);});return m;}

window._mgRenderFolders=function(el){
  const fs=G('folders',[])||[],cs=G('courses',[])||[],B=byCid();
  if(!fs.length){el.innerHTML='<div class="empty"><div class="eico"><span class="ms" style="font-size:42px">folder_open</span></div><div class="ettl">Aucune matière</div></div>';return;}
  const it=fs.map(f=>{const C=cs.filter(c=>c.folderId===f.id),fd=C.filter(c=>fin(c.id)||fin(c.subFolderId)).length;return {x:f,f:fin(f.id),C,fd,s:counts([].concat(...C.map(c=>B.get(c.id)||[])))};});
  const L=it.filter(keep).sort((a,b)=>a.f-b.f);
  el.innerHTML=tabs(it)+`<div class="k142-list">`+(L.map(o=>`<div class="mg-row k142-row${o.f?' fin':''}" data-mgf="${o.x.id}" role="button" tabindex="0">
      ${ring(o.s)}<div class="k142-t"><div class="mg-row-title"><i style="background:${esc(o.x.color||'var(--primary)')}"></i><span translate="no">${esc(o.x.name)}</span></div>
      <div class="mg-row-sub">${sub(o.s,`${o.C.length} cours`)}${!o.f&&o.fd?` · <span class="k142-g">${o.fd} / ${o.C.length} cours finis</span>`:''}</div></div>
      ${btnFin(o.x.id,o.x.name,o.f)}${del(`data-mgd="${o.x.id}"`)}<span class="ms k142-go">chevron_right</span></div>`).join('')||none())+`</div>`;
};
const row=(c,s,f,par)=>`<div class="mg-row k142-row${f||par?' fin':''}" data-mgc="${c.id}" role="button" tabindex="0">${ring(s)}<div class="k142-t"><div class="mg-row-title"><span translate="no">${esc(c.name)}</span></div><div class="mg-row-sub">${sub(s)}</div></div>${btnFin(c.id,c.name,f,par)}<span class="ms k142-go">chevron_right</span></div>`;
const SHUT=new Set();
window._mgRenderCourses=function(el){
  const fid=G('_mgSelFolder',null),f=(G('folders',[])||[]).find(x=>x.id===fid);
  if(!f){(0,eval)("_mgLevel='folders';_mgRenderLevel()");return;}
  const B=byCid(),cs=(G('courses',[])||[]).filter(c=>c.folderId===fid),sfs=(G('subFolders',[])||[]).filter(s=>s.folderId===fid),pf=fin(fid);
  const it=cs.map(c=>({c,f:fin(c.id)||fin(c.subFolderId)||pf,own:fin(c.id),par:pf||fin(c.subFolderId),s:counts(B.get(c.id)||[])}));
  const L=it.filter(keep),tot=counts([].concat(...cs.map(c=>B.get(c.id)||[])));
  const rows=A=>A.map(o=>row(o.c,o.s,o.own,o.par&&!o.own)).join('');
  const grp=sf=>{const A=L.filter(o=>o.c.subFolderId===sf.id),all=it.filter(o=>o.c.subFolderId===sf.id);if(!A.length&&F!=='all')return '';const sh=SHUT.has(sf.id),s=counts([].concat(...all.map(o=>B.get(o.c.id)||[])));
    return `<div class="mg-row mg-row-sf k142-row${fin(sf.id)||pf?' fin':''}" data-mgs="${sf.id}" role="button" tabindex="0" aria-expanded="${!sh}"><span class="ms k142-fo">folder${sh?'':'_open'}</span><div class="k142-t"><div class="mg-row-title"><span translate="no">${esc(sf.name)}</span></div><div class="mg-row-sub">${sub(s,`${all.length} cours`)}</div></div>${btnFin(sf.id,sf.name,fin(sf.id),pf)}${del(`data-mgsd="${sf.id}"`)}<span class="ms k142-go${sh?'':' dn'}">chevron_right</span></div>${sh?'':`<div class="k142-in">${rows(A)}</div>`}`;};
  const ids=new Set(sfs.map(s=>s.id)),direct=L.filter(o=>!ids.has(o.c.subFolderId));
  el.innerHTML=`<button class="mg-back-btn" type="button" data-mgback="1"><span class="ms" style="font-size:15px">arrow_back</span> Matières</button>
    <div class="k142-hd"><div class="mg-breadcrumb" style="margin:0"><span style="width:9px;height:9px;border-radius:50%;background:${esc(f.color||'var(--primary)')};display:inline-block;margin-right:5px"></span><span translate="no">${esc(f.name)}</span> <span style="color:var(--on-sv);font-weight:400">· ${pl(tot.n,'question')}</span></div>${btnFin(f.id,f.name,pf)}</div>
    ${tabs(it)}<div class="k142-list">${sfs.map(grp).join('')}${direct.length&&sfs.length?'<div class="k142-lb">Sans dossier</div>':''}${rows(direct)}${L.length?'':none()}</div>`;
};
function rerender(){const y=window.scrollY;if(typeof _mgRenderLevel==='function')_mgRenderLevel();window.scrollTo(0,y);}
document.addEventListener('click',e=>{
  const h=$('mglist');if(!h||!h.contains(e.target))return;const q=s=>e.target.closest(s);let b;
  if((b=q('[data-ft]'))){F=b.dataset.ft;try{localStorage.setItem('kp_mg_fin',F);}catch(_){}rerender();return;}
  if((b=q('[data-fin]'))){e.stopPropagation();window.kcFinish([b.dataset.fin],!fin(b.dataset.fin),b.dataset.n);rerender();return;}
  if((b=q('[data-mgd]'))){const f=(G('folders',[])||[]).find(x=>x.id===b.dataset.mgd);if(f)_mgDeleteFolder(f.id,f.name);return;}
  if((b=q('[data-mgsd]'))){const f=(G('subFolders',[])||[]).find(x=>x.id===b.dataset.mgsd);if(f)_mgDeleteSF(f.id,f.name);return;}
  if(q('[data-mgback]')){(0,eval)("_mgLevel='folders'");rerender();return;}
  if((b=q('[data-mgs]'))){const i=b.dataset.mgs;SHUT.has(i)?SHUT.delete(i):SHUT.add(i);rerender();return;}
  if((b=q('[data-mgf]'))){(0,eval)(`_mgSelFolder=${JSON.stringify(b.dataset.mgf)};_mgLevel='courses';_mgRenderLevel()`);return;}
  if((b=q('[data-mgc]'))){(0,eval)(`_mgSelCourse=${JSON.stringify(b.dataset.mgc)};_mgLevel='questions';_mgRenderLevel()`);}
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('#mglist .k142-row')){e.preventDefault();e.target.click();}});
if(document.body.dataset.screen==='manage'&&$('mglist')&&typeof _mgRenderLevel==='function')_mgRenderLevel();
})();
