/* ═══════════════════════════════════════════════════════════════════════════
   kc-document-pdf.js — v231 (30 déc. 2026) : Word, PowerPoint, LibreOffice, Excel, texte → PDF, partout où le site attend un PDF.
     kcDoc.pdf(fichiers)   → promesse de [File PDF] dans le même ordre (les PDF passent tels quels, les autres sont convertis avec une petite fenêtre d'attente)
     kcDoc.is(f)           → un document à convertir ?      kcDoc.ok(f) → PDF ou document à convertir ?
     kcDoc.accept          → pour l'attribut accept d'un <input type=file>
     kcDoc.quiet(f)        → même chose sans fenêtre (aperçus)
     kcDocTool(fichiers?)  → l'outil « Word, PowerPoint en PDF » de la page Mes PDF : convertir, télécharger, ouvrir
   Le convertisseur lui-même (groupe KLazy « conv ») n'est chargé qu'à la première conversion : kc-convertir*.js.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){'use strict';
const W=window,D=document,esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const EXT=['docx','docm','dotx','pptx','pptm','ppsx','potx','odt','odp','xlsx','xlsm','rtf','txt','md','csv','html','htm'],OLD=['doc','ppt','pps','xls','ods','pages','key','numbers'];
const x=f=>((f&&f.name||'').match(/\.([a-z0-9]+)$/i)||[0,''])[1].toLowerCase(),isP=f=>x(f)==='pdf'||f&&f.type==='application/pdf',is=f=>!isP(f)&&(EXT.includes(x(f))||OLD.includes(x(f))||/wordprocessingml|presentationml|spreadsheetml|opendocument|msword|ms-powerpoint|ms-excel/.test(f&&f.type||''));
const DONE=new WeakMap();
async function one(f,prog){if(DONE.has(f))return DONE.get(f);await W.KNeed('conv');const o=await W._kcv.convert(f,prog);DONE.set(f,o);return o;}
const why=e=>{const m=String(e&&e.message||e);return /^(c’est|ce |les |cette |connexion)/i.test(m)?m:'je n’arrive pas à lire ce fichier. Dans Word ou PowerPoint, fais Fichier puis « Enregistrer au format PDF »';};
const icon=f=>{const e=x(f);return /^(ppt|pps|pot|odp|key)/.test(e)?['P','#c2410c']:/^(xls|csv|ods|num)/.test(e)?['X','#15803d']:/^(doc|dot|odt|rtf|pages)/.test(e)?['W','#1d4ed8']:['T','#475569'];};
/* ce qui n'a pas pu être repris, en clair */
const left=o=>{const k=o._kc||{},a=[];if(k.bad)a.push(k.bad+' image'+(k.bad>1?'s':'')+' illisible'+(k.bad>1?'s':''));if(k.miss&&k.miss.n)a.push(k.miss.n+' caractère'+(k.miss.n>1?'s':'')+' introuvable'+(k.miss.n>1?'s':''));return a.join(', ');};

function box(F,tool){
  const m=D.createElement('div');m.className='k231-dp';m.innerHTML=`<div role="dialog" aria-modal="true" aria-label="Conversion en PDF"><header><b>${F.length>1?'Conversion en PDF':'Conversion en PDF…'}</b><button type="button" data-c="x" aria-label="Fermer"><span class="ms">close</span></button></header><ul>${F.map((f,i)=>{const [l,c]=icon(f);return `<li data-i="${i}"><i style="--c:${c}">${l}</i><span><b translate="no">${esc(f.name)}</b><small>En attente</small><u><s></s></u></span><em></em></li>`;}).join('')}</ul><footer hidden></footer></div>`;
  D.body.appendChild(m);requestAnimationFrame(()=>m.classList.add('on'));
  const A={m,stop:false,row:i=>m.querySelector(`li[data-i="${i}"]`),set(i,t,p,k){const r=A.row(i);if(!r)return;if(t!=null)r.querySelector('small').textContent=t;if(p!=null)r.querySelector('s').style.transform=`scaleX(${p})`;if(k!=null)r.className=k;},
    end(){D.removeEventListener('keydown',key,true);m.classList.remove('on');setTimeout(()=>m.remove(),180);}};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();m.querySelector('[data-c=x]').click();}else if(e.key!=='Tab'&&e.key!=='Enter'&&e.key!==' ')e.stopPropagation();};
  D.addEventListener('keydown',key,true);return A;
}
const save=o=>{const u=URL.createObjectURL(o),a=D.createElement('a');a.href=u;a.download=o.name;D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);};
/* convertit la liste ; résultat[i] = File PDF ou null. L'attente n'apparaît que si c'est un peu long. */
async function run(F,tool){
  const T=F.filter(is),out=F.map(f=>is(f)?null:f);if(!T.length)return out;
  return new Promise(async res=>{
    const A=box(T,tool),ER=[];let closed=false;const fin=v=>{if(closed)return;closed=true;A.end();res(v);};
    A.m.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c;if(k==='x'){A.stop=true;fin(tool?[]:F.map(()=>null));}else if(k==='go')fin(out);else if(k==='dl'){const o=out[F.indexOf(T[+b.closest('li').dataset.i])];if(o)save(o);}else if(k==='all')out.filter((o,i)=>o&&is(F[i])).forEach((o,i)=>setTimeout(()=>save(o),i*350));});
    for(let i=0;i<T.length&&!A.stop;i++){A.set(i,'Je recopie la mise en page…',.04,'on');A.row(i).scrollIntoView({block:'nearest'});
      try{if(T[i].size>400e6)throw new Error('ce fichier est trop lourd (400 Mo au plus)');const o=await one(T[i],p=>A.set(i,null,.04+.96*p)),l=left(o),n=o._kc.pages;out[F.indexOf(T[i])]=o;A.set(i,`${n} page${n>1?'s':''} · ${l?'à vérifier : '+l:'tout y est'}`,1,l?'ok warn':'ok');if(l)ER.push(i);if(tool)A.row(i).querySelector('em').innerHTML='<button type="button" data-c="dl" title="Télécharger le PDF" aria-label="Télécharger le PDF"><span class="ms">download</span></button>';}
      catch(e){console.warn('[conversion]',T[i].name,e);A.set(i,why(e),1,'er');ER.push(i);}}
    if(closed)return;const ok=out.filter(Boolean).length,f=A.m.querySelector('footer');
    if(!tool&&!ER.length){setTimeout(()=>fin(out),220);return;}
    A.m.querySelector('header b').textContent=!ok?'Conversion impossible':ER.length?'Conversion terminée, à vérifier':'C’est en PDF';f.hidden=false;
    f.innerHTML=ok?(tool?`${ok>1?'<button type="button" class="btn btn-g" data-c="all"><span class="ms">download</span>Tout télécharger</button>':''}<button type="button" class="btn btn-p" data-c="go">${ok>1?'Ajouter à Mes PDF':'Ouvrir dans Mes PDF'}</button>`:`<button type="button" class="btn btn-p" data-c="go">Continuer</button>`):'<button type="button" class="btn btn-p" data-c="x">Fermer</button>';
    const g=f.querySelector('.btn-p');if(g)g.focus();
  });
}
W.kcDoc={EXT,accept:['application/pdf','.pdf',...EXT.map(e=>'.'+e),...OLD.map(e=>'.'+e)].join(','),only:[...EXT,...OLD].map(e=>'.'+e).join(','),is,ok:f=>!!f&&(isP(f)||is(f)),
  async pdf(files){const F=[...(files||[])].filter(Boolean);return F.some(is)?(await run(F)).filter(Boolean):F;},
  quiet:f=>is(f)&&!OLD.includes(x(f))?one(f).catch(()=>null):Promise.resolve(isP(f)?f:null)};
W.kcDocTool=function(files){
  const go=async F=>{F=[...F].filter(is);if(!F.length){if(typeof showNotif==='function')showNotif('Choisis un Word, un PowerPoint, un LibreOffice, un Excel ou un texte','err');return;}const o=(await run(F,true)).filter(Boolean);if(o.length)W.kcPdfAdd(o);};
  if(files)return go(files);const i=D.createElement('input');i.type='file';i.multiple=true;i.accept=W.kcDoc.only;i.onchange=()=>go(i.files);i.click();
};
/* le convertisseur se prépare quand on arrive sur la page Mes PDF avec la souris sur l'outil */
D.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest('[onclick*="kcDocTool"]');if(t&&W.KNeed)W.KNeed('conv',true).catch(()=>{});},{passive:true});
})();
