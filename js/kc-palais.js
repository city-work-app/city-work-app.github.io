/* =========================================================
   kc-palais.js — v212 (26 déc. 2026) : PALAIS DE MÉMOIRE dans « Ma ville » + habitants qui parlent la langue apprise.
   Groupe KLazy « palais » (s'appuie sur window.KX, groupe « exo »).
   window.kcPalais({cid, fid, id})  ouvre Ma ville et le panneau du palais   ·  window.kcCityWalk()  ouvre Ma ville en balade
   Un palais (kp_palais {id:{…}}) = éléments {i, q, a, k (sorte), im (image à retenir), s (réussites de suite)} posés dans des étapes
   {p (lieu de la ville), b (nom), k (sorte de bâtiment), e:[i]}. Le placement est proposé (PREF : dates → mairie, lois → tribunal,
   formules → métro…), l'étudiant change ce qu'il veut. Pendant la balade : repères, chemin de points, on récite à chaque arrêt.
   Côté moteur : KineCityReady.pal (city-game.js, PL). Ce que le moteur appelle ici : window.CityPalais (isDlg, key, at, tick, off, talk, hi).
   Styles : kc-v212.css §7. Voir docs/ville.md et docs/exercices.md
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,X=()=>W.KX;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=typeof ls==='function'?ls(k,d):JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const say=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const ic=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const strip=t=>String(t||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').trim();
const KEY='kp_palais',ALL=()=>LS(KEY,{}),get=id=>ALL()[id];
const put=p=>{const o=ALL();p.d=Date.now();o[p.id]=p;SS(KEY,o);return p;};
const touch=()=>matchMedia('(pointer:coarse)').matches;

/* ═════════ sortes d'éléments et bâtiments qui leur vont ═════════ */
const KIND={
 date:['Date','event',['mairie','musee','arc','gare','statue','biblio','observ']],
 loi:['Article de loi','gavel',['justice','barreau','notaire','police','mairie']],
 form:['Formule','function',['metro','gare','tramstop','bus','labo','fablab','observ']],
 val:['Chiffre','tag',['poste','banque','bourse','bus','bureau','epic']],
 pers:['Personne','person',['theatre','cinema','statue','duelstatue','libr','cafe','square']],
 anat:['Anatomie','accessibility_new',['anato','kine','reeduc','gym','sportk','hospital','sante','stadium']],
 med:['Maladie ou traitement','medication',['hospital','chu','sante','pharma','labomed','dispens','garde','soindom']],
 bio:['Nature','eco',['garden','serrebio','jardinmed','square','ferme','refuge','fleur']],
 meth:['Méthode','format_list_numbered',['gym','stadium','pool','piste','usine','port','souffl']],
 lang:['Vocabulaire','translate',['libr','cafe','resto','boul','theatre','cinema']],
 def:['Définition','menu_book',['biblio','fac','lycee','school','planeta','libr']]};
function kindOf(q,a){const t=(q+' '+a).toLowerCase(),Q=q.toLowerCase();
  if(/\bart(?:icle|[íi]culo|\.)?\s*(?:[lrd]\.?\s*)?\d|\bcode (?:civil|p[ée]nal|du |de )|\bjurisprudence|\bcass\.|\bd[ée]cret|\b(?:loi|ley|law) (?:du|de|n|\d|org)|directive|constitution/.test(t))return 'loi';
  if(/[=≈]|\\frac|\\sqrt|formule|f[óo]rmula|[ée]quation|th[ée]or[èe]me/.test(t)&&!/^qui\b/.test(Q))return 'form';
  if(/en quelle ann[ée]e|^quand|\bdate de|en qu[ée] a[ñn]o|cu[áa]ndo|si[èe]cle|siglo|\bav\. j|\bbataille|\btrait[ée] de/.test(Q)||/^\D{0,24}\b(?:1[0-9]{3}|20[0-3]\d)\b\D{0,16}$/.test(a))return 'date';
  if(/^(?:qui|qui[ée]n|who)\b|\bauteur|\bautor\b|philosophe|\bqui a (?:invent|[ée]crit|d[ée]couvert)/.test(Q))return 'pers';
  if(/\bmuscles?\b|m[úu]sculos?|\bnerfs?\b|nervios?|\bos\b|huesos?|art[èe]res?|arterias?|ligament|articulation|articulaci|tendon|vert[èe]br|v[ée]rtebra|insertion|inserci|innerv/.test(t))return 'anat';
  if(/syndrom|s[íi]ndrome|maladie|enfermedad|sympt[ôo]m|s[íi]ntoma|traitement|tratamiento|m[ée]dicament|f[áa]rmaco|indication|contre-indic|contraindic|l[ée]sion|patholog|diagnosti|test de /.test(t))return 'med';
  if(/[ée]tapes?|phases?|fases\b|m[ée]thode|m[ée]todo|technique|t[ée]cnica|comment (?:faire|r[ée]alis|proc)|dans quel ordre/.test(Q))return 'meth';
  if(/traduction|traduire|signifie en|vocabulaire|se dit /.test(Q))return 'lang';
  if(/\bplante|animal|esp[èe]ce|cellule|c[ée]lula|bact[ée]ri|[ée]cosyst/.test(t))return 'bio';
  if(/^\D{0,18}\d[\d\s.,-]*\s?(?:%|°|mm|cm|m|kg|g|mg|ml|l|min|s|h|hz|w|v|€|ans|jours|semaines|a[ñn]os|d[íi]as)?\b.{0,14}$/.test(a))return 'val';
  return 'def';}

/* ═════════ matière : cartes et QCM du cours, ou l'IA ═════════ */
function fromCourse(src,n){const ids=new Set(src.cid?[src.cid]:courses.filter(c=>c.folderId===src.fid).map(c=>c.id)),o=[],seen=new Set();
  const add=(q,a,w)=>{q=strip(q);a=strip(a);const k=q.toLowerCase().slice(0,60);if(q.length<3||a.length<1||q.length>170||a.length>170||seen.has(k)||/^(vrai|faux|verdadero|falso|toutes? les|ninguna|todas|aucune)/i.test(a))return;seen.add(k);o.push({q,a,w});};
  try{flashcards.filter(c=>ids.has(c.courseId)).forEach(c=>add(c.term,c.definition,0));}catch(e){}
  try{questions.filter(q=>ids.has(q.courseId)).forEach(q=>{const a=(q.answers||[])[q.correct];if(a&&!/(?:incorrect|incorrecta|falsa|fausse|except|salvo|\bne\b.*\bpas\b|\bno es\b|suivant|siguiente)/i.test(q.question||''))add(q.question,typeof a==='object'?a.text:a,1);});}catch(e){}
  o.forEach(x=>{x.k=kindOf(x.q,x.a);});
  /* un peu de chaque sorte (les cartes d'abord), pour un parcours varié */
  const G={};X().shuf(o).sort((a,b)=>a.w-b.w).forEach(x=>(G[x.k]=G[x.k]||[]).push(x));const r=[];while(r.length<n&&Object.values(G).some(g=>g.length))for(const k in G)if(G[k].length&&r.length<n)r.push(G[k].shift());
  return r.map(x=>({i:uid(),q:x.q,a:x.a,k:x.k,im:'',s:0}));}
const countOf=src=>{const ids=new Set(src.cid?[src.cid]:src.fid?courses.filter(c=>c.folderId===src.fid).map(c=>c.id):[]);if(!ids.size)return 0;try{return flashcards.filter(c=>ids.has(c.courseId)).length+questions.filter(q=>ids.has(q.courseId)).length;}catch(e){return 0;}};
const kinds=()=>{const m=new Map();places().forEach(p=>{if(p.cat!=='energie'&&!m.has(p.k))m.set(p.k,p.b);});return m;};
async function fromAI(src,n,note){const t=await X().matter(src),name=X().srcName(src)||src.topic||'',K=[...kinds()].slice(0,40);
  const v=await X().json({title:'Palais de mémoire',max:4500,ok:v=>Array.isArray(v.items)&&v.items.filter(x=>x&&x.q&&x.r).length>=Math.min(3,n),note,
   system:`Tu prépares un palais de mémoire (méthode des lieux) pour un étudiant. ${X().forAI(X().lv('palais',name))} ${X().LANG()}
Choisis les ${n} éléments les plus utiles à apprendre PAR CŒUR : dates, articles, formules, définitions courtes, valeurs, noms, listes de 3 à 5 mots. ${t?'Uniquement ce qui est écrit dans le cours fourni.':'Uniquement des faits dont tu es certain.'} Pas deux fois la même idée.
Pour chacun : « q » = ce qu’on demande (court), « r » = la réponse exacte à réciter (25 mots au plus), « sorte » = une de ${Object.keys(KIND).join(', ')} (date, loi, form = formule, val = chiffre, pers = personne, anat = anatomie, med = maladie ou traitement, bio = nature, meth = méthode, lang = vocabulaire, def = définition), « lieu » = le code du bâtiment de sa ville qui a le plus de rapport avec l’élément, « image » = une scène drôle et précise, en français, une seule phrase de 20 mots au plus, qui se passe DANS ce bâtiment et fait retrouver la réponse (jeu de mots sur les sons, objet géant, nombre transformé en objets).
Bâtiments de sa ville (code : nom) : ${K.map(x=>x[0]+' : '+x[1]).join(', ')}. Répartis : pas plus de 3 éléments par bâtiment.
${X().JS}\n{"items":[{"q":"…","r":"…","sorte":"date","lieu":"mairie","image":"…"}]}`,
   text:t?'Cours : '+name+'\n\n'+t:'Sujet : '+name});
  const H=new Set(K.map(x=>x[0]));return v.items.filter(x=>x&&x.q&&x.r).slice(0,n).map(x=>({i:uid(),q:strip(x.q).slice(0,240),a:strip(x.r).slice(0,320),k:KIND[x.sorte]?x.sorte:kindOf(String(x.q),String(x.r)),im:strip(x.image).slice(0,260),s:0,w:H.has(x.lieu)?x.lieu:''}));}
async function images(P,note){const L=[];P.st.forEach(s=>s.e.forEach(i=>{const e=P.els.find(x=>x.i===i);if(e&&!e.im)L.push([e,s]);}));   /* jamais une image déjà écrite par l'étudiant */
  const v=await X().json({title:'Images à retenir',max:3500,note,ok:v=>Array.isArray(v.images)&&v.images.length>=Math.ceil(L.length*.6),system:`Méthode des lieux. Pour chaque élément, invente une scène drôle et précise, en français, une seule phrase de 20 mots au plus, qui se passe dans le bâtiment indiqué et qui fait retrouver la RÉPONSE (sons qui se ressemblent, objet géant, nombre transformé en objets). Rien de choquant.
${X().JS}\n{"images":[{"n":1,"image":"…"}]}`,text:L.map((x,j)=>`${j+1}. Bâtiment : ${x[1].b}. Question : ${x[0].q} Réponse : ${x[0].a}`).join('\n')});
  v.images.forEach(x=>{const e=L[(x.n|0)-1];if(e&&x.image)e[0].im=strip(x.image).slice(0,260);});}

/* ═════════ placement automatique ═════════ */
let PLC=[];
const places=()=>PLC=C.pal.places();
function placeAll(els){const L=places().filter(p=>p.cat!=='energie');if(!L.length)return [];
  const per=els.length>14?3:2,used=new Map(),g={};els.forEach(e=>(g[e.k]=g[e.k]||[]).push(e));
  const order=Object.keys(g).sort((a,b)=>g[b].length-g[a].length);let cx=0,cz=0,cn=0;
  const best=(e)=>{const pf=KIND[e.k][2];let b=null,bv=1e9;for(const p of L){const u=used.get(p.id)||0;if(u>=per)continue;const r=e.w&&p.k===e.w?-1.5:pf.indexOf(p.k),pr=r===-1?(p.cat==='lot'?(/maison|bureau|usine/.test(p.k)?12:9):p.cat==='transports'?8.6:8):r*1.05,
      d=cn?Math.hypot(p.x-cx/cn,p.z-cz/cn):0,v=pr+Math.max(0,d-3)*.42-(u?1.3:0);if(v<bv){bv=v;b=p;}}return b;};
  for(const k of order)for(const e of g[k]){const p=best(e);if(!p)continue;if(!used.has(p.id)){cx+=p.x;cz+=p.z;cn++;}used.set(p.id,(used.get(p.id)||0)+1);e._p=p;}
  const st=[];els.forEach(e=>{if(!e._p)return;let s=st.find(q=>q.p===e._p.id);if(!s)st.push(s={p:e._p.id,b:e._p.n,k:e._p.k,ic:e._p.ic,x:e._p.x,z:e._p.z,e:[]});s.e.push(e.i);delete e._p;delete e.w;});
  return route(st);}
/* l'ordre de la promenade : le plus proche d'abord, puis on défait les croisements */
function route(st){if(st.length<3)return st;const d=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);let bst=null,bl=1e9;
  for(let s=0;s<Math.min(st.length,8);s++){const R=st.slice(),o=[R.splice(s,1)[0]];while(R.length){let j=0;for(let k=1;k<R.length;k++)if(d(R[k],o[o.length-1])<d(R[j],o[o.length-1]))j=k;o.push(R.splice(j,1)[0]);}
    for(let c=1,t=0;c&&t<40;t++){c=0;for(let i=0;i<o.length-1;i++)for(let j=i+1;j<o.length;j++){const a=i?d(o[i-1],o[i]):0,b=j<o.length-1?d(o[j],o[j+1]):0,a2=i?d(o[i-1],o[j]):0,b2=j<o.length-1?d(o[i],o[j+1]):0;if(a2+b2<a+b-.01){o.splice(i,j-i+1,...o.slice(i,j+1).reverse());c=1;}}}
    let l=0;for(let k=1;k<o.length;k++)l+=d(o[k-1],o[k]);if(l<bl){bl=l;bst=o;}}
  return bst;}
/* un bâtiment a été démoli ou la ville a changé : on lui trouve un remplaçant de la même sorte */
function repair(P){const L=places();let n=0;P.st.forEach(s=>{if(L.some(p=>p.id===s.p)&&C.pal.ok(s.p))return;const T=new Set(P.st.map(q=>q.p)),q=L.filter(p=>!T.has(p.id)&&p.cat!=='energie').map(p=>[p,(p.k===s.k?0:p.cat==='lot'?14:10)+Math.hypot(p.x-s.x,p.z-s.z)]).sort((a,b)=>a[1]-b[1])[0];if(q){Object.assign(s,{p:q[0].id,b:q[0].n,k:q[0].k,ic:q[0].ic,x:q[0].x,z:q[0].z});n++;}else s.x=null;});
  const k=P.st.length;P.st=P.st.filter(s=>s.x!=null&&s.e.length);if(n){put(P);say(n>1?n+' bâtiments ont changé : j’ai choisi des remplaçants':'Un bâtiment a changé : j’ai choisi un remplaçant');}else if(k!==P.st.length)put(P);return P;}

/* ═════════ ouvrir la ville ═════════ */
let C=null,BOX=null,TOUR=null,busy=false;
async function city(){if(W.KNeed)await W.KNeed('exo');
  if(D.body.dataset.screen!=='city'&&typeof showScreen==='function')showScreen('city');
  for(let k=0;k<160;k++){if(typeof _cityMounted!=='undefined'&&_cityMounted&&typeof _cityMod!=='undefined'&&_cityMod&&_cityMod.pal){C=_cityMod;return C;}if(k>12&&D.body.dataset.screen!=='city')throw new Error('stop');await new Promise(r=>setTimeout(r,250));}
  throw new Error('La ville met trop de temps à se charger');}
const boxEl=()=>{if(BOX&&BOX.isConnected)return BOX;BOX=D.createElement('div');BOX.className='kpz';BOX.setAttribute('role','dialog');BOX.setAttribute('aria-label','Palais de mémoire');C.pal.root().appendChild(BOX);C.pal.root().classList.add('kpz-on');return BOX;};
function closeBox(keep){try{X().stopAI();X().dictStop();}catch(e){}if(BOX){BOX.remove();BOX=null;}const r=C&&C.pal.root();if(r)r.classList.remove('kpz-on');if(!keep&&C&&!TOUR)C.pal.clear();}
const head=(t,back,sub)=>`<header>${back?`<button type="button" class="kpz-i" data-a="${back}" aria-label="Retour" title="Retour">${ic('arrow_back')}</button>`:''}<div><h2 translate="${back?'no':'yes'}">${esc(t)}</h2>${sub?`<p>${sub}</p>`:''}</div><button type="button" class="kpz-i" data-a="close" aria-label="Fermer" title="Fermer (Échap)">${ic('close')}</button></header>`;
const mark=(P,cur)=>C.pal.mark(P.st.map((s,j)=>({id:s.p,n:j+1,ok:TOUR&&TOUR.done.has(j)})),cur);

async function open(o){o=o||{};try{await city();}catch(e){if(e.message!=='stop')say(e.message,'err');return;}
  if(C.pal.visit()){say('Reviens dans ta ville pour ouvrir ton palais','err');return;}
  if(TOUR){if(!(await W.kcConfirm('Arrêter la promenade en cours ?',{ok:'Arrêter'})))return;TOUR=null;hud();C.pal.stop();}
  if(C.pal.on())C.pal.stop();C.pal.close();
  if(o.id&&get(o.id))return plan(o.id);
  if(o.cid||o.fid||o.topic)return make(o);home();}

/* ── accueil : mes palais ── */
const due=P=>{const l=P.log&&P.log[P.log.length-1];if(!l)return ['Pas encore parcouru',0];const g=[0,1,3,7,15,30][Math.min(5,P.lv||0)],d=Math.ceil((l.d+g*864e5-Date.now())/864e5);return d<=0?['À refaire aujourd’hui',1]:['À refaire '+(d===1?'demain':'dans '+d+' jours'),0];};
function home(){const b=boxEl(),L=Object.values(ALL()).filter(x=>x&&x.st&&!x.del).sort((a,c)=>c.d-a.d),n=places().length;C.pal.clear();
  b.innerHTML=head('Palais de mémoire')+`<div class="kpz-b">${n<3?`<div class="kpz-no">${ic('location_city')}<b>Ta ville est encore trop petite</b><p>Il faut au moins trois bâtiments au bord d’une route pour y ranger ton cours. Construis une mairie, une école ou quelques commerces, puis reviens ici.</p><button type="button" class="btn btn-p" data-a="close">Construire</button></div>`:
    `<p class="kpz-l">Chaque chose à apprendre est posée dans un bâtiment de ta ville. Tu te promènes, tu t’arrêtes, tu récites.</p><button type="button" class="btn btn-p kpz-w" data-a="new">${ic('add')}Nouveau palais</button>${L.length?`<h3>Mes palais</h3><div class="kpz-ls">${L.map(P=>{const u=due(P),l=P.log&&P.log[P.log.length-1];return `<div><button type="button" data-a="open" data-id="${P.id}"><b translate="no">${esc(P.t)}</b><small>${pl(P.st.length,'arrêt')} · ${pl(P.els.length,'élément')}${l?' · dernier : '+l.s+' sur '+l.n:''}</small><em${u[1]?' class="on"':''}>${u[0]}</em></button><button type="button" class="kpz-i" data-a="del" data-id="${P.id}" aria-label="Supprimer ce palais" title="Supprimer">${ic('delete')}</button></div>`;}).join('')}</div>`:''}`}</div>`;
  b.onclick=async e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;if(a==='close')closeBox();else if(a==='new')make({});else if(a==='open')plan(t.dataset.id);else if(a==='del'){if(await W.kcConfirm('Supprimer ce palais ? Tes cartes et ton cours ne bougent pas.',{ok:'Supprimer',danger:true})){const o=ALL(),q=o[t.dataset.id];if(q)o[t.dataset.id]={id:q.id,del:1,d:Date.now()};SS(KEY,o);home();}}};}

/* ── nouveau palais ── */
function make(o){const S=Object.assign({cid:'',fid:'',topic:'',n:10,from:''},LS('kp_palais_set',{}),{cid:o.cid||'',fid:o.fid||'',topic:o.topic||''});
  const draw=()=>{const b=boxEl(),F=folders.filter(f=>!f.isAnnale),n=countOf(S),has=S.cid||S.fid;if(!S.from||(S.from==='cards'&&has&&n<3))S.from=has&&n<3?'ai':'cards';if(!has)S.from=S.topic?'ai':S.from;
    const seg=(k,L)=>`<div class="kxo-seg" role="group">${L.map(x=>`<button type="button" data-f="${k}" data-v="${x[0]}" aria-pressed="${String(S[k])===String(x[0])}"${x[2]?' disabled':''}>${x[1]}</button>`).join('')}</div>`;
    b.innerHTML=head('Nouveau palais','home')+`<div class="kpz-b kpz-f"><label>Que veux-tu apprendre ?<select class="fi" data-i="crs"><option value="">Choisir un cours ou une matière…</option>${F.map(f=>{const Q=courses.filter(c=>c.folderId===f.id);return Q.length?`<optgroup label="${esc(f.name)}"><option value="f:${esc(f.id)}"${S.fid===f.id?' selected':''}>Toute la matière</option>${Q.map(c=>`<option value="${esc(c.id)}"${S.cid===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</optgroup>`:'';}).join('')}</select></label>
      ${has?'':`<label>Ou un sujet<input class="fi" data-i="topic" maxlength="140" placeholder="Ex. : les dates de la Révolution française" value="${esc(S.topic)}"></label>`}
      ${has?`<div class="kpz-r"><b>À partir de</b>${seg('from',[['cards','Mes cartes et QCM',n<3],['ai','L’IA lit le cours']])}<small>${S.from==='cards'?(n<3?'Ce cours n’a pas encore de cartes.':'Tes propres questions, tout de suite, sans IA.'):'L’IA choisit ce qui s’apprend par cœur et invente une image pour chaque élément.'}</small></div>`:''}
      <div class="kpz-r"><b>Combien d’éléments</b>${seg('n',[[6,'6'],[10,'10'],[16,'16'],[24,'24']])}</div>
      <button type="button" class="btn btn-p kpz-w" data-a="go">${ic('auto_awesome')}Placer dans ma ville</button></div>`;
    b.onclick=async e=>{const f=e.target.closest('[data-f]'),t=e.target.closest('[data-a]');if(f){S[f.dataset.f]=/^\d+$/.test(f.dataset.v)?+f.dataset.v:f.dataset.v;draw();return;}if(!t)return;
      if(t.dataset.a==='close')closeBox();else if(t.dataset.a==='home')home();else if(t.dataset.a==='go')go();};
    b.oninput=e=>{if(e.target.dataset.i==='topic'){S.topic=e.target.value;S.from='ai';}};b.onchange=e=>{if(e.target.dataset.i==='crs'){const v=e.target.value;S.fid=v.startsWith('f:')?v.slice(2):'';S.cid=S.fid?'':v;S.topic='';S.from='';draw();}};};
  const go=async()=>{if(!S.cid&&!S.fid&&!S.topic.trim()){say('Choisis d’abord un cours, ou écris un sujet','err');return;}SS('kp_palais_set',{n:S.n});const b=boxEl();
    const src={cid:S.cid,fid:S.fid,topic:S.topic.trim()},name=X().srcName(src)||src.topic;let els;
    try{if(S.from==='cards'&&(S.cid||S.fid))els=fromCourse(src,S.n);else{b.innerHTML=head('Nouveau palais','home')+'<div class="kpz-b"></div>';const note=X().waiting(b.querySelector('.kpz-b'),'L’IA choisit quoi apprendre et où le poser','Une dizaine de secondes');els=await fromAI(src,S.n,note);}}
    catch(e){if(e.name!=='AbortError')say(e.message,'err');if(BOX)draw();return;}
    if(!BOX)return;if(els.length<2){say('Pas assez d’éléments courts dans ce cours : choisis « L’IA lit le cours »','err');S.from='ai';draw();return;}
    const st=placeAll(els),ok=new Set(st.flatMap(s=>s.e));const P=put({id:uid(),t:name,src,els:els.filter(e=>ok.has(e.i)),st,log:[],lv:0});plan(P.id,1);};
  draw();}

/* ── le plan : arrêts, éléments, changer de bâtiment ── */
function plan(id,fresh){const P=get(id);if(!P||P.del)return home();repair(P);if(!P.st.length)return home();
  const b=boxEl(),y=b.querySelector('.kpz-b'),top=y&&b.dataset.id===id?y.scrollTop:0;b.dataset.id=id;const noim=P.els.filter(e=>!e.im).length;
  b.innerHTML=head(P.t,'home',pl(P.st.length,'arrêt')+', '+pl(P.els.length,'élément'))+`<div class="kpz-b">${fresh?`<p class="kpz-l">Voici ma proposition. Change ce que tu veux : plus un endroit te parle, mieux tu retiens.</p>`:''}
    <ol class="kpz-p">${P.st.map((s,j)=>`<li data-j="${j}"><div class="kpz-s"><button type="button" class="kpz-n" data-a="see" title="Voir ce bâtiment" aria-label="Voir ${esc(s.b)} sur la ville">${j+1}</button>${ic(s.ic||'location_on')}<b>${esc(s.b)}</b><button type="button" class="kpz-t" data-a="chg">Changer</button></div>${s.e.map(i=>{const e=P.els.find(x=>x.i===i);return e?`<button type="button" class="kpz-e" data-a="el" data-e="${e.i}" translate="no"><b>${esc(e.q)}</b><span>${esc(e.a)}</span>${e.im?`<small>${ic('image')}${esc(e.im)}</small>`:''}</button>`:'';}).join('')}</li>`).join('')}</ol>
    <div class="kpz-x">${noim?`<button type="button" class="kpz-t" data-a="im">${ic('auto_awesome')}Trouver des images à retenir</button>`:''}<button type="button" class="kpz-t" data-a="add">${ic('add')}Ajouter un élément</button><button type="button" class="kpz-t" data-a="re">${ic('shuffle')}Tout replacer</button></div></div>
    <footer><button type="button" class="btn btn-g" data-a="learn">${ic('visibility')}Apprendre</button><button type="button" class="btn btn-p" data-a="walk">${ic('directions_walk')}Réciter en marchant</button></footer>`;
  if(W.kcMath)W.kcMath(b);const y2=b.querySelector('.kpz-b');y2.scrollTop=top;mark(P);if(!top)C.pal.frame(P.st.map(s=>s.p));
  b.onclick=async e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,li=t.closest('li'),s=li&&P.st[+li.dataset.j];
    if(a==='close')closeBox();else if(a==='home')home();
    else if(a==='see')C.pal.frame([s.p]);
    else if(a==='chg')change(P,s);
    else if(a==='el')edit(P,P.els.find(x=>x.i===t.dataset.e));
    else if(a==='add')edit(P,null);
    else if(a==='re'){P.st=placeAll(P.els);put(P);plan(id);say('Tout est replacé');}
    else if(a==='im'){const L=y2.innerHTML;const n=X().waiting(y2,'L’IA invente des images','Une par élément, dans le bon bâtiment');try{await images(P,n);put(P);}catch(x){if(x.name!=='AbortError')say(x.message,'err');}if(BOX&&BOX.dataset.id===id)plan(id);}
    else if(a==='walk')start(P,'say');else if(a==='learn')start(P,'learn');};}

/* changer de bâtiment : dans la liste (les plus logiques d'abord) ou en cliquant dans la ville */
function change(P,s,one){const e0=one||P.els.find(x=>x.i===s.e[0])||{k:'def'},pf=KIND[e0.k]?KIND[e0.k][2]:[],L=places().filter(p=>p.cat!=='energie'),T=new Map(P.st.map((q,j)=>[q.p,j+1]));
  const seen={},sc=p=>{const r=pf.indexOf(p.k);return(r<0?40:r)+(p.cat==='lot'?20:0)+Math.hypot(p.x-(s?s.x:p.x),p.z-(s?s.z:p.z))*.12;};const A=L.slice().sort((a,b)=>sc(a)-sc(b)).filter(p=>{seen[p.b]=(seen[p.b]|0)+1;return seen[p.b]<=3;}).slice(0,60);
  const b=boxEl();b.innerHTML=head(one?'Où poser cet élément ?':'Remplacer « '+s.b+' »','plan')+`<div class="kpz-b"><button type="button" class="btn btn-p kpz-w" data-a="pick">${ic('touch_app')}Le montrer dans la ville</button><input class="fi" data-q placeholder="Chercher un bâtiment" aria-label="Chercher un bâtiment"><div class="kpz-pl">${A.map(p=>`<button type="button" data-a="to" data-id="${p.id}" data-n="${esc(p.n.toLowerCase())}">${ic(p.ic)}<span>${esc(p.n)}</span>${T.has(p.id)?`<em>arrêt ${T.get(p.id)}</em>`:pf.includes(p.k)?'<em>conseillé</em>':''}</button>`).join('')}</div></div>`;
  const to=pid=>{const p=places().find(q=>q.id===pid);if(!p)return;const ex=P.st.find(q=>q.p===pid);
    if(one){P.st.forEach(q=>{q.e=q.e.filter(i=>i!==one.i);});const st=P.st.find(q=>q.p===pid);if(st)st.e.push(one.i);else P.st.push({p:p.id,b:p.n,k:p.k,ic:p.ic,x:p.x,z:p.z,e:[one.i]});P.st=route(P.st.filter(q=>q.e.length));}
    else if(ex&&ex!==s){ex.e.push(...s.e);P.st=P.st.filter(q=>q!==s);}else{Object.assign(s,{p:p.id,b:p.n,k:p.k,ic:p.ic,x:p.x,z:p.z});P.st=route(P.st);}
    put(P);plan(P.id);say('Posé : '+p.n);};
  b.querySelector('[data-q]').oninput=e=>{const v=e.target.value.trim().toLowerCase();b.querySelectorAll('.kpz-pl button').forEach(x=>{x.hidden=!!v&&!x.dataset.n.includes(v);});};
  b.onclick=e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;if(a==='close')closeBox();else if(a==='plan')plan(P.id);else if(a==='to')to(t.dataset.id);
    else if(a==='pick'){closeBox(true);mark(P);C.pal.root().classList.add('kpz-on');const u=D.createElement('div');u.className='kpz-tip';u.innerHTML=`${ic('touch_app')}<span>Clique sur le bâtiment de ton choix</span><button type="button">Annuler</button>`;C.pal.root().appendChild(u);const done=id=>{u.remove();C.pal.root().classList.remove('kpz-on');C.pal.unpick();if(id)to(id);else plan(P.id);};u.querySelector('button').onclick=()=>done(null);C.pal.pick(done);}};}

/* écrire ou corriger un élément */
function edit(P,e){const nw=!e;e=e||{i:uid(),q:'',a:'',k:'def',im:'',s:0};const b=boxEl();
  b.innerHTML=head(nw?'Nouvel élément':'Modifier','plan')+`<div class="kpz-b kpz-f"><label>Ce qu’on te demande<textarea class="fi" data-i="q" rows="2" maxlength="300" translate="no">${esc(e.q)}</textarea></label><label>Ce que tu dois réciter<textarea class="fi" data-i="a" rows="3" maxlength="400" translate="no">${esc(e.a)}</textarea></label><label>L’image pour t’en souvenir<textarea class="fi" data-i="im" rows="2" maxlength="300" translate="no" placeholder="Ex. : le maire en perruque danse avec 14 juillets géants">${esc(e.im||'')}</textarea><small>Plus elle est absurde, mieux elle reste.</small></label>
    <button type="button" class="btn btn-p kpz-w" data-a="ok">${nw?'Choisir le bâtiment':'Enregistrer'}</button>${nw?'':`<div class="kpz-x"><button type="button" class="kpz-t" data-a="mv">${ic('location_on')}Le poser ailleurs</button><button type="button" class="kpz-t no" data-a="rm">${ic('delete')}L’enlever du palais</button></div>`}</div>`;
  const save=()=>{b.querySelectorAll('[data-i]').forEach(x=>{e[x.dataset.i]=x.value.trim();});if(!e.q||!e.a){say('Il manque la question ou la réponse','err');return false;}if(nw)e.k=kindOf(e.q,e.a);if(!P.els.includes(e))P.els.push(e);return true;};
  b.onclick=t0=>{const t=t0.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;if(a==='close')closeBox();else if(a==='plan')plan(P.id);
    else if(a==='ok'){if(save()){if(nw)change(P,null,e);else{put(P);plan(P.id);}}}else if(a==='mv'){if(save())change(P,P.st.find(s=>s.e.includes(e.i)),e);}
    else if(a==='rm'){if(P.els.length<3){say('Garde au moins deux éléments','err');return;}P.els=P.els.filter(x=>x!==e);P.st.forEach(s=>{s.e=s.e.filter(i=>i!==e.i);});P.st=P.st.filter(s=>s.e.length);put(P);plan(P.id);}};
  if(nw)b.querySelector('textarea').focus();}

/* ═════════ la promenade ═════════ */
/* TOUR = {P, m:'say'|'learn', st:[arrêts], i, res:{élément: 2 su, 1 à moitié, 0 raté}, done} */
function start(P,m,only){const st=(only?P.st.map(s=>Object.assign({},s,{e:s.e.filter(i=>only.has(i))})).filter(s=>s.e.length):P.st.map(s=>Object.assign({},s)));if(!st.length)return;
  closeBox(true);C.pal.close();if(!C.pal.walk()){C.pal.clear();return;}
  TOUR={P,m,st,i:0,res:{},done:new Set(),only:!!only};C.pal.mark(st.map((s,j)=>({id:s.p,n:j+1})),0);hud();C.pal.tp(st[0].p);setTimeout(()=>{if(TOUR&&TOUR.i===0&&!CARD)card();},900);}
function next(){const T=TOUR;if(!T)return;T.done.add(T.i);if(T.i>=T.st.length-1)return finish();T.i++;C.pal.mark(T.st.map((s,j)=>({id:s.p,n:j+1,ok:T.done.has(j)})),T.i);T.here=false;hud();C.pal.say(T.m==='learn'?'Et maintenant : '+T.st[T.i].b:'Prochain arrêt : '+T.st[T.i].b);}
let HUD=null;
function hud(){const T=TOUR;if(!T){if(HUD){HUD.remove();HUD=null;}const r=C&&C.pal.root();if(r)r.classList.remove('kpz-t1');return;}
  const r=C.pal.root();r.classList.add('kpz-t1');if(!HUD||!HUD.isConnected){HUD=D.createElement('div');HUD.className='kpz-hud';r.appendChild(HUD);}
  const s=T.st[T.i];HUD.innerHTML=`<i class="kpz-n">${T.i+1}</i><div><b>${esc(s.b)}</b><small>Arrêt ${T.i+1} sur ${T.st.length}<span data-d></span></small></div><span class="ms kpz-ar" aria-hidden="true">navigation</span><button type="button" data-h="go">J’y vais</button><button type="button" data-h="tp" title="Y être tout de suite" aria-label="Y être tout de suite">${ic('bolt')}</button><button type="button" data-h="x" title="Arrêter la promenade" aria-label="Arrêter la promenade">${ic('close')}</button>`;
  HUD.onclick=async e=>{const t=e.target.closest('[data-h]');if(!t)return;t.blur();const a=t.dataset.h;
    if(a==='go'){if(T.here)card();else if(!C.pal.go())C.pal.tp(s.p);}else if(a==='tp'){C.pal.tp(s.p);}
    else if(a==='x'){if(Object.keys(T.res).length&&!(await W.kcConfirm('Arrêter la promenade ? Tes réponses déjà données sont gardées.',{ok:'Arrêter'})))return;if(Object.keys(T.res).length)finish();else{const id=T.P.id;quit();plan(id);}}};}
function quit(){TOUR=null;hud();uncard();C.pal.clear();C.pal.stop();}
let CARD=null;
function uncard(){if(CARD){try{X().dictStop();W.kcSay&&W.kcSay.stop();}catch(e){}CARD.remove();CARD=null;const r=C&&C.pal.root();if(r)r.classList.remove('kpz-c1');}}
/* à l'arrêt : une carte par élément */
function card(k){const T=TOUR;if(!T)return;k=k||0;const s=T.st[T.i],L=s.e.map(i=>T.P.els.find(x=>x.i===i)).filter(Boolean),e=L[k];if(!e){uncard();next();return;}
  uncard();const c=CARD=D.createElement('div');c.className='kpz-card';c.setAttribute('role','dialog');c.setAttribute('aria-label',s.b);const learn=T.m==='learn',kb=n=>touch()?'':`<kbd>${n}</kbd>`;C.pal.root().appendChild(c);C.pal.root().classList.add('kpz-c1');let shown=learn;
  const draw=()=>{c.innerHTML=`<div class="kpz-ch">${ic(s.ic||'location_on')}<b>${esc(s.b)}</b><small>${L.length>1?`${k+1} sur ${L.length}`:''}</small><button type="button" class="kpz-i" data-c="x" aria-label="Fermer" title="Continuer à marcher">${ic('close')}</button></div><p class="kpz-q" translate="no">${esc(e.q)}</p>
     ${shown?`${c._t?`<p class="kpz-me" translate="no"><small>Toi</small>${esc(c._t)}</p>`:''}<p class="kpz-a" translate="no">${esc(e.a)}</p>${e.im?`<p class="kpz-im" translate="no">${ic('image')}${esc(e.im)}</p>`:''}`:`<div class="kpz-in"><textarea class="fi" rows="2" placeholder="Récite à voix haute, au micro ou au clavier" aria-label="Ta réponse"></textarea><button type="button" class="kxo-mic" data-c="mic" title="Dicter" aria-label="Dicter">${ic('mic')}</button></div>${e.im?`<button type="button" class="kpz-t" data-c="hint">${ic('lightbulb')}Mon image</button><p class="kpz-im" hidden translate="no">${ic('image')}${esc(e.im)}</p>`:''}`}
     <div class="kpz-cb">${learn?`<button type="button" class="btn btn-p" data-c="ok">C’est dans ma tête${kb('Entrée')}</button>`:shown?`<button type="button" data-c="0" class="lo">Raté${kb(1)}</button><button type="button" data-c="1" class="mi">À moitié${kb(2)}</button><button type="button" data-c="2" class="hi">Je savais${kb(3)}</button>`:`<button type="button" class="btn btn-p" data-c="see">Voir la réponse${kb('Entrée')}</button>`}</div>`;
    if(W.kcMath)W.kcMath(c);const ta=c.querySelector('textarea');if(ta){if(!touch())ta.focus({preventScroll:true});ta.onkeydown=x=>{x.stopPropagation();if(x.key==='Enter'&&!x.shiftKey&&!x.isComposing){x.preventDefault();act('see');}else if(x.key==='Escape'){x.preventDefault();act('x');}};}};
  const act=a=>{if(a==='x'){uncard();T.skip=1;return;}
    if(a==='see'&&!shown){const ta=c.querySelector('textarea');try{X().dictStop();}catch(x){}c._t=ta?ta.value.trim():'';shown=true;draw();return;}
    if(a==='hint'){const p=c.querySelector('.kpz-im');p.hidden=!p.hidden;T.hint=1;return;}
    if(a==='mic'){X().dict(c.querySelector('textarea'),c.querySelector('[data-c=mic]'));return;}
    if(a==='ok'&&learn)return card(k+1);
    if(/^[012]$/.test(a)&&shown&&!learn){T.res[e.i]=+a;const r=T.P.els.find(x=>x.i===e.i);if(r)r.s=+a===2?(r.s||0)+1:0;if(a==='2')C.pal.cheer();card(k+1);}};
  c._act=a=>a==='Enter'?act(learn?'ok':shown?'':'see'):a==='Escape'?act('x'):/^[123]$/.test(a)?act(String(a-1)):null;
  c.onclick=x=>{const t=x.target.closest('[data-c]');if(t)act(t.dataset.c);};draw();}
function finish(){const T=TOUR,P=get(T.P.id)||T.P,R=T.res;P.els=T.P.els;uncard();TOUR=null;hud();C.pal.clear();C.pal.stop();
  if(T.m==='learn'){put(P);const b=boxEl();b.innerHTML=head(P.t,'plan')+`<div class="kpz-b"><div class="kpz-no">${ic('psychology')}<b>Le parcours est posé</b><p>Refais le chemin tout de suite, cette fois sans voir les réponses. Ferme les yeux deux secondes à chaque arrêt pour revoir l’image.</p><button type="button" class="btn btn-p" data-a="walk">${ic('directions_walk')}Réciter en marchant</button></div></div>`;mark(P);C.pal.frame(P.st.map(s=>s.p));b.onclick=e=>{const a=(e.target.closest('[data-a]')||{dataset:{}}).dataset.a;if(a==='close')closeBox();else if(a==='plan')plan(P.id);else if(a==='walk')start(P,'say');};return;}
  const I=Object.keys(R),n=I.length,s=I.reduce((a,i)=>a+R[i]/2,0),bad=P.els.filter(e=>R[e.i]!=null&&R[e.i]<2),pc=n?s/n*100:0;
  if(!T.only){P.log=(P.log||[]).concat({d:Date.now(),s:Math.round(s*2)/2,n}).slice(-30);P.lv=pc>=80?Math.min(5,(P.lv||0)+1):pc<50?0:P.lv||0;}put(P);
  const xp=X().gain('palais',Math.round(n*1.2+s*1.2));try{X().setLv('palais',P.t,pc>=85?.25:pc<40?-.25:0);const h=LS('kp_exo_h',{});h[uid()]={k:'palais',t:P.t.slice(0,80),s:Math.round(pc),l:1,d:Date.now()};SS('kp_exo_h',h);}catch(e){}
  const b=boxEl();b.innerHTML=head(P.t,'plan')+`<div class="kpz-b"><div class="kxo-score ${pc>=70?'hi':pc>=45?'mi':'lo'}"><strong>${String(Math.round(s*2)/2).replace('.',',')}</strong><span>/${n}</span></div><p class="kpz-l">${bad.length?'Refais d’abord les ratés, tout de suite : c’est là que tu gagnes le plus.':'Tout est su. Laisse passer du temps avant de refaire le chemin.'} ${due(P)[0]}.${xp?' +'+xp+' XP.':''}</p>${bad.length?`<h3>À revoir</h3><ol class="kpz-p">${bad.map(e=>`<li><div class="kpz-e" translate="no"><b>${esc(e.q)}</b><span>${esc(e.a)}</span>${e.im?`<small>${ic('image')}${esc(e.im)}</small>`:''}</div></li>`).join('')}</ol>`:''}</div>
    <footer>${bad.length?`<button type="button" class="btn btn-g" data-a="bad">Seulement les ratés</button>`:''}<button type="button" class="btn btn-p" data-a="walk">${ic('replay')}Refaire le chemin</button></footer>`;
  if(W.kcMath)W.kcMath(b);mark(P);if(pc>=85&&typeof W.kcConfetti==='function')W.kcConfetti();
  b.onclick=e=>{const a=(e.target.closest('[data-a]')||{dataset:{}}).dataset.a;if(a==='close')closeBox();else if(a==='plan')plan(P.id);else if(a==='walk')start(P,'say');else if(a==='bad')start(P,'say',new Set(bad.map(x=>x.i)));};}

/* ═════════ les habitants parlent la langue que tu apprends ═════════ réglage : kp_city_lg {lg, l, v, on} */
const LG=()=>{const v=LS('kp_city_lg',null);return v&&v.on&&v.lg?v:null;};
const HI={es:['¡Hola! ¿Qué tal?','¡Buenos días!','¡Qué buen tiempo hace!','¿Me puedes ayudar?','¡Hola, vecino!'],en:['Hi there!','Good morning!','Lovely day, isn’t it?','Excuse me, do you live here?','Hello, neighbour!'],it:['Ciao! Come va?','Buongiorno!','Che bella giornata!','Scusi, sa l’ora?'],de:['Hallo! Wie geht’s?','Guten Tag!','Schönes Wetter heute!','Entschuldigung, wohnst du hier?'],pt:['Olá! Tudo bem?','Bom dia!','Que dia bonito!','Desculpe, sabe as horas?'],ca:['Hola! Com va?','Bon dia!','Quin dia més bonic!','Perdona, vius aquí?'],fr:['Bonjour ! Ça va ?','Quelle belle journée !','Vous habitez ici ?']};
const WHO={boul:['Lucía, la boulangère','acheter du pain et demander s’il y a des allergènes'],metro:['un agent du métro','demander ton chemin, avec un changement'],gare:['l’agente du guichet','acheter un billet pour demain matin'],bus:['une dame qui attend le bus','savoir quel bus va au centre'],fac:['la secrétaire de la faculté','récupérer ta carte étudiante, il te manque un papier'],lycee:['une professeure','demander où est ta salle de cours'],school:['le directeur de l’école','proposer de faire du soutien scolaire'],hospital:['la médecin','dire où tu as mal, depuis quand, et comprendre le traitement'],sante:['la médecin','dire où tu as mal et comprendre le traitement'],kine:['le kiné','expliquer ta douleur et prendre rendez-vous'],pharma:['la pharmacienne','demander quelque chose contre la toux'],epic:['le vendeur','trouver de quoi faire un dîner pas cher'],cafe:['Marco, le serveur','commander et parler de tes études'],resto:['la serveuse','commander et dire que tu es allergique aux noix'],libr:['le libraire','demander un conseil de lecture'],biblio:['la bibliothécaire','t’inscrire et emprunter un livre'],mairie:['l’employé de la mairie','demander un justificatif de domicile'],poste:['le facteur','envoyer un colis dans ton pays'],police:['une policière','déclarer la perte de ton téléphone'],musee:['le guide du musée','savoir ce qu’il faut voir en une heure'],cinema:['l’ouvreuse','choisir un film et deux places'],coiff:['le coiffeur','expliquer la coupe que tu veux'],fleur:['la fleuriste','choisir un bouquet pour une amie'],gym:['le coach','demander un abonnement étudiant']};
const NAMES={es:['Carmen','Pablo','Elena','Javier'],en:['Emma','Jack','Olivia','Harry'],it:['Giulia','Marco','Sofia','Luca'],de:['Anna','Lukas','Lena','Jonas'],pt:['Beatriz','João','Mariana','Tiago'],ca:['Laia','Marc','Núria','Jordi'],fr:['Camille','Louis','Inès','Hugo']};
let TALK=null;
function talk(w,o){const g=LG();if(!g||TOUR)return false;o.hold(9999);o.wave();const p=o.where(),r=p&&WHO[p.k],nm=NAMES[g.lg]||NAMES.fr,who=r?r[0]:nm[Math.random()*nm.length|0]+', qui habite le quartier',place=p?p.n:'dans la rue';
  (async()=>{try{if(W.KNeed)await W.KNeed('exo');await city();}catch(e){o.hold(1);return;}if(TALK)return;
    const c=TALK=D.createElement('div');c.className='kpz-card kpz-talk';c.setAttribute('role','dialog');c.setAttribute('aria-label','Conversation');C.pal.root().appendChild(c);C.pal.root().classList.add('kpz-c1');
    c.innerHTML=`<div class="kpz-ch">${ic(p?p.ic:'forum')}<b>${esc(place.replace(/^./,x=>x.toUpperCase()))}</b><small>${esc((X().LGS||{})[g.lg]||'')}</small><button type="button" class="kpz-t" data-c="off">Reparler français</button><button type="button" class="kpz-i" data-c="x" aria-label="Dire au revoir" title="Dire au revoir (Échap)">${ic('close')}</button></div>${r?`<p class="kpz-go">${ic('flag')}${esc('Ton but : '+r[1])}</p>`:''}<div data-t></div>`;
    let T=null;const bye=()=>{if(T)T.stop();c.remove();TALK=null;o.hold(1.2);C.pal.root().classList.remove('kpz-c1');};c._act=a=>{if(a==='Escape')bye();};
    c.onclick=e=>{const t=e.target.closest('[data-c]');if(!t)return;if(t.dataset.c==='off'){SS('kp_city_lg',Object.assign(g,{on:0}));say('Les habitants reparlent français');}bye();};
    T=X().habitant({host:c.querySelector('[data-t]'),who,place,goal:r?r[1]:'',lang:g.lg,l:g.l==null?1:g.l,voice:g.v,turns:8,onFail:()=>{},onEnd(x){const xp=X().gain('journee',Math.min(12,4+x.n));c.querySelector('[data-t]').insertAdjacentHTML('beforeend',`<div class="kpz-cb"><p>${pl(x.n,'réponse')}, ${x.fix.length?pl(x.fix.length,'phrase')+' à mieux dire':'aucune faute'}${xp?' · +'+xp+' XP':''}</p><button type="button" class="btn btn-p" data-c="x">Continuer la promenade</button></div>`);}});
  })();return true;}

/* ═════════ appelé par le moteur (city-game.js) ═════════ */
W.CityPalais={
  isDlg:()=>!!(BOX&&BOX.isConnected||CARD||TALK),
  key(k){if(CARD){CARD._act(k);return true;}if(TALK){TALK._act(k);return true;}if(BOX){if(k==='Escape'){const b=BOX.querySelector('header [data-a]');if(b)b.click();}return k==='Escape';}return false;},
  at(){if(TOUR&&!CARD){TOUR.skip=0;card();}},
  tick(o){const T=TOUR;if(!T||!HUD)return;const d=HUD.querySelector('[data-d]'),a=HUD.querySelector('.kpz-ar'),g=HUD.querySelector('[data-h=go]');T.here=o.here;d.textContent=o.here?'':' · '+Math.max(5,Math.round(o.d/5)*5)+' m';a.style.visibility=o.here?'hidden':'';a.style.transform='rotate('+o.rot+'deg)';const l=o.here?'Réciter':o.go?'En route…':'J’y vais';if(g.textContent!==l)g.textContent=l;HUD.querySelector('[data-h=tp]').hidden=o.here;
    if(!o.here)T.skip=0;else if(!CARD&&!T.skip&&T.auto!==T.i){T.auto=T.i;card();}},
  off(){if(TALK){try{TALK._act('Escape');}catch(e){}}if(TOUR){const T=TOUR;uncard();TOUR=null;hud();if(Object.keys(T.res).length){const P=T.P;P.log=(P.log||[]).concat({d:Date.now(),s:Object.values(T.res).reduce((a,b)=>a+b/2,0),n:Object.keys(T.res).length}).slice(-30);put(P);}}},
  talk,hi(){const g=LG();if(!g)return '';const L=HI[g.lg]||HI.fr;return L[Math.random()*L.length|0];}};
W.kcPalais=o=>open(typeof o==='string'?{id:o}:o);
W.kcCityWalk=async()=>{try{await city();}catch(e){return;}if(C.pal.visit())C.pal.home();closeBox();C.pal.close();if(!C.pal.walk())return;const g=LG();if(g)setTimeout(()=>say('Approche-toi d’un habitant et '+(touch()?'touche-le':'appuie sur Entrée')+' pour lui parler'),900);};
W.addEventListener('beforeunload',()=>{TOUR=null;});
W.KPAL={kindOf,placeAll,route,fromCourse,KIND,get tour(){return TOUR;}};
})();
