/* ═══════════ kc-schema-cours.js — v233 (1er janv. 2027) : les schémas et tableaux d'un cours se voient à côté de ce cours ═══════════
   1. Petit logo avec le nombre de schémas sur les lignes et tuiles des cours (kcSchTag(cid) → emplacement, rempli par paint()), et sur la tuile « Schémas » de la page d'un cours.
   2. Dans le PDF (Cours ↔ Annales, Mes PDF, cours à côté du QCM) : bouton « Réviser » posé sur le tableau ou le schéma d'où il vient (s.src = {k: document, p: page, r: cadre}).
   3. kcSchema.srcOf(page), courseAt(page) : d'où vient une zone entourée ; moved(k,to) : les pages ont bougé (« Organiser les pages ») ; toCourse(s) : relier à un cours.
   Les écrans sont dans kc-schema.js, la mémoire dans kc-schema-db.js.
   ═══════════ */
(function(){
'use strict';
const W=window,D=document,X=W.kcSchema;if(!X)return;const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=(n,d)=>{try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}};
/* liste légère : sans les images */
let L=[],by=new Map(),T=0;
async function read(){try{L=(await X.all()).map(s=>({id:s.id,name:s.name,c:s.courseId,src:s.src||null,n:X.asks(s).length}));}catch(e){L=[];}by=new Map();L.forEach(s=>{if(!s.n)return;const c=s.c&&(G('courses',[])||[]).find(x=>x.id===s.c),pid=s.src&&/^ca:/.test(s.src.k)?s.src.k.split(':')[1]:c&&c.caId;
  /* par cours, par annale (f:dossier) et par PDF / cours relié (p:projet) */
  [s.c,c&&'f:'+c.folderId,pid&&'p:'+pid].forEach(k=>{if(!k)return;const a=by.get(k)||[];a.push(s);by.set(k,a);});});paint();D.querySelectorAll('#ca-viewer .ca-page[data-doc],#kst .kst-pg[data-doc]').forEach(page);}
const soon=()=>{clearTimeout(T);T=setTimeout(read,120);};
const inner=cid=>{const a=by.get(cid);if(!a)return '';const t=a.length>1?`${a.length} schémas à réviser`:`Réviser « ${a[0].name} »`;return `<button type="button" class="k233-sch" data-sch="${esc(cid)}" title="${esc(t)}" aria-label="${esc(t)}"><span class="ms">image_search</span>${a.length>1?a.length+' schémas':'Schéma'}</button>`;};
W.kcSchTag=cid=>`<span class="k233-sw" data-sw="${esc(cid)}">${inner(cid)}</span>`;
function paint(){
  D.querySelectorAll('[data-sw]').forEach(e=>{const h=inner(e.dataset.sw);if(e.innerHTML!==h)e.innerHTML=h;});
  const t=D.getElementById('kc-tile-sch');if(t){const n=(by.get(G('curC',null))||[]).length,b=t.querySelector('small');b.textContent=n?`${n} à réviser`:'Retrouver les légendes';t.classList.toggle('k233-has',!!n);}
}
new MutationObserver(paint).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
D.addEventListener('kc-schema',soon);
if(W.KBoot&&W.KBoot.then)W.KBoot.then(soon,soon);else setTimeout(soon,900);
const open=(a,cid)=>a.length===1?X.play(a[0].id,{out:1}):W.kcSchemas(/^[fp]:/.test(cid)?{ids:a.map(s=>s.id)}:{course:cid});
/* le clic ouvre le schéma, jamais le cours ou la question dessous */
['pointerdown','mousedown','pointerup','click','dblclick'].forEach(n=>W.addEventListener(n,e=>{const b=e.target.closest&&e.target.closest('[data-sch],[data-schp]');if(!b)return;e.stopImmediatePropagation();if(n!=='click')return;e.preventDefault();
  if(b.dataset.schp)X.play(b.dataset.schp,{out:1});else open(by.get(b.dataset.sch)||[],b.dataset.sch);},true));
W.addEventListener('keydown',e=>{const b=(e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-sch],[data-schp]');if(b){e.stopImmediatePropagation();e.preventDefault();b.click();}},true);

/* ───────── sur la page du PDF ───────── */
const keyOf=doc=>{if(doc==='study'){const S=W._kstDebug&&W._kstDebug.ST,r=S&&S.rec;return r?r.virt?'ca:'+r.ca+':course':'st:'+S.cid:null;}const V=W._caView&&W._caView();return V&&V.P?'ca:'+V.P.id+':'+doc:null;};
X.srcOf=el=>{const k=keyOf(el.dataset.doc);return k?{k,p:+el.dataset.p}:null;};
/* le cours du site qui contient cette page */
X.courseAt=el=>{const doc=el.dataset.doc,p=+el.dataset.p,cs=G('courses',[])||[];
  if(doc==='study'){const S=W._kstDebug.ST,s=G('session',null),q=s&&s.qs&&s.qs[s.cur],M=S.own&&S.own.map||{},cur=(q&&q.courseId)||S.cid,ok=id=>M[id]&&p>=M[id].a&&p<=M[id].b;return ok(cur)?cur:Object.keys(M).find(ok)||cur;}
  const V=W._caView&&W._caView();if(V&&V.P){const A=cs.filter(c=>c.caId===V.P.id);if(A.length===1)return A[0].id;if(A.length&&doc==='course'&&W.kcThemePages&&W._k90){const R=W.kcThemePages(W._k90.CA.T,A.map(c=>({id:c.id,name:c.name}))),f=Object.keys(R).find(i=>p>=R[i].a&&p<=R[i].b);if(f)return f;}if(A.length)return null;}
  const c=G('curC',null);return cs.some(x=>x.id===c)?c:null;};
function page(el){
  if(!el||!el.dataset||!el.dataset.doc)return;el.querySelectorAll('.k233-pgs').forEach(x=>x.remove());const k=keyOf(el.dataset.doc);if(!k)return;const p=+el.dataset.p;
  L.forEach(s=>{if(!s.src||s.src.k!==k||s.src.p!==p||!s.src.r||!s.n)return;const r=s.src.r,b=D.createElement('button');b.type='button';b.className='k233-pgs';b.dataset.schp=s.id;b.title=`Réviser « ${s.name} »`;b.setAttribute('aria-label',b.title);b.innerHTML='<span class="ms">image_search</span><span>Réviser</span>';
    b.style.cssText=`left:${Math.min(99,r[2]*100)}%;top:${Math.max(0,r[1]*100)}%`;el.appendChild(b);});
}
['ca-rendered','kst-rendered'].forEach(n=>D.addEventListener(n,e=>page(e.target)));
X.moved=async(k,to)=>{for(const s of await X.all())if(s.src&&s.src.k===k){const n=to[s.src.p];if(n)s.src.p=n.n;else s.src=null;await X.put(s);}};

/* ───────── relier un schéma à un cours ───────── */
X.toCourse=(s,done)=>{const fs=G('folders',[])||[],cs=G('courses',[])||[];if(!cs.length){if(W.showNotif)W.showNotif('Crée d’abord un cours','info');return;}
  W.kcDlg({title:'Relier à un cours',icon:'menu_book',sub:s.name,body:`<label class="kx-lab">Son logo sera à côté de ce cours<select id="k233-c" class="fcx-sel" style="width:100%;max-width:none"><option value="">Aucun cours</option>${fs.map(f=>{const A=cs.filter(c=>c.folderId===f.id);return A.length?`<optgroup label="${esc(f.name)}">${A.map(c=>`<option value="${esc(c.id)}"${c.id===s.courseId?' selected':''}>${esc(c.name)}</option>`).join('')}</optgroup>`:'';}).join('')}</select></label>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Relier</button>',onOk(b){const v=b.querySelector('#k233-c').value||null;X.get(s.id).then(async q=>{if(!q)return;q.courseId=v;q.up=Date.now();await X.put(q);if(done)done();});}});};
W._kcSchC={read,keyOf,get L(){return L;}};
})();
