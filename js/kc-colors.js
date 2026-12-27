/* =========================================================
   kc-colors.js — Couleurs par écran (v84, 21 nov. 2026)
   Demande : « changer la couleur de l'interface du QCM et pareil pour toutes les autres interfaces, parce que
   c'est que noir et blanc ». Chaque groupe d'écrans (QCM, Flashcards, Annales, Accueil…) peut avoir sa propre
   ambiance de couleur : fond, cartes, bordures et couleur d'accent teintés, en clair comme en sombre.
   - Stockage : kp_scol = {groupe: {c:'#rrggbb', k:0|1|2 (intensité douce / moyenne / forte)}} ; groupe « all » =
     tout le site (les écrans sans réglage propre le prennent).
   - Application : variables --kc-* posées sur <body> (style en ligne) selon body[data-screen], mises à jour à
     chaque changement d'écran (MutationObserver) et de mode clair / sombre.
   - Fenêtre : kcColorsOpen(groupe) — bouton palette dans l'en-tête du QCM, Paramètres > Apparence, menu Mise en page.
   ========================================================= */
(function(){
'use strict';
const KEY='kp_scol';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GROUPS=[
  {id:'all',n:'Tout le site',ic:'public',s:[]},
  {id:'quiz',n:'QCM et résultats',ic:'quiz',s:['quiz','results','qcm-hub']},
  {id:'flash',n:'Flashcards',ic:'style',s:['all-flashcards','concept-fc','fc-editor','concepts']},
  {id:'annales',n:'Annales',ic:'history_edu',s:['annales-hub','annales','pdf-hub']},
  {id:'home',n:'Accueil',ic:'home',s:['home','modes-hub']},
  {id:'mat',n:'Mes matières et cours',ic:'folder_open',s:['matieres-hub','matiere','matiere-options','subfolder','course','fiche','manage']},
  {id:'stats',n:'Profil et statistiques',ic:'monitoring',s:['profil','profil-hub','heatmap','stats']},
  {id:'mind',n:'Cartes mentales',ic:'account_tree',s:['mindmap','mindmap-editor','diagram','diagram-editor']},
  {id:'agenda',n:'Agenda et partiels',ic:'calendar_month',s:['agenda','partiels','plan','planning']},
  {id:'social',n:'Amis et classement',ic:'group',s:['social','friends','friend-profile']},
  {id:'tools',n:'Outils et Atelier IA',ic:'handyman',s:['outils','atelier','exo','ultra','imaging','imaging-session','prompts','audio','audio-folder','braindump','match']}
];
const PAL=[
  ['Océan','#0ea5e9'],['Lagon','#14b8a6'],['Forêt','#22c55e'],['Menthe','#10b981'],['Citron','#a3e635'],
  ['Ambre','#f59e0b'],['Coucher de soleil','#f97316'],['Corail','#fb7185'],['Framboise','#e11d48'],['Bordeaux','#9f1239'],
  ['Rose','#ec4899'],['Lavande','#a78bfa'],['Violet','#7c3aed'],['Indigo','#4f46e5'],['Bleu nuit','#1e3a8a'],['Ardoise','#64748b']
];
const KS=[[.6,'Douce'],[1,'Moyenne'],[1.6,'Forte']];
const VARS=['--kc-primary','--kc-primary-hover','--kc-primary-text','--kc-primary-soft','--kc-on-primary','--kc-bg','--kc-bg-side','--kc-surface','--kc-surface-2','--kc-border','--kc-mix-base'];
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function save(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
const okHex=c=>/^#[0-9a-f]{6}$/i.test(c||'');
function groupOf(scr){return GROUPS.find(g=>g.s.includes(scr));}
function cfgFor(scr){const o=load(),g=groupOf(scr);const c=(g&&o[g.id])||o.all;return c&&okHex(c.c)?c:null;}
function lum(hex){const n=parseInt(hex.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;return .2126*r+.7152*g+.0722*b;}
const mix=(c,p,base)=>`color-mix(in srgb,${c} ${Math.max(0,Math.min(100,p)).toFixed(1)}%,${base})`;
function varsFor(cfg,dark){
  const C=cfg.c,f=(KS[cfg.k]||KS[1])[0],V={};
  V['--kc-primary']=C;V['--kc-primary-hover']=mix(C,86,'#000');
  V['--kc-on-primary']=lum(C)>.62?'#111111':'#ffffff';
  if(dark){
    V['--kc-primary-text']=mix(C,68,'#fff');V['--kc-primary-soft']=mix(C,17,'transparent');
    V['--kc-bg']=mix(C,7*f,'#08080A');V['--kc-bg-side']=mix(C,8.5*f,'#0A0A0C');V['--kc-surface']=mix(C,10*f,'#0F0F12');
    V['--kc-surface-2']=mix(C,14*f,'#17171B');V['--kc-border']=mix(C,36*f,'#2B2B32');V['--kc-mix-base']=mix(C,7*f,'#08080A');
  }else{
    V['--kc-primary-text']=mix(C,lum(C)>.62?48:82,'#000');V['--kc-primary-soft']=mix(C,11,'#fff');
    V['--kc-bg']=mix(C,5*f,'#fff');V['--kc-bg-side']=mix(C,7*f,'#fff');V['--kc-surface']=mix(C,1.6*f,'#fff');
    V['--kc-surface-2']=mix(C,8*f,'#fff');V['--kc-border']=mix(C,34*f,'#DEDEE5');V['--kc-mix-base']=mix(C,5*f,'#fff');
  }
  return V;
}
let lastKey='';
function apply(force){
  const b=document.body;if(!b)return;
  const scr=b.dataset.screen||'home',dark=b.classList.contains('dark'),cfg=cfgFor(scr);
  const key=cfg?cfg.c+'|'+cfg.k+'|'+dark:'none';
  if(key===lastKey&&!force)return;lastKey=key;
  if(!cfg){VARS.forEach(v=>b.style.removeProperty(v));b.classList.remove('kc-scol');if(window.kcInkOn)kcInkOn();return;}
  const V=varsFor(cfg,dark);VARS.forEach(v=>{if(V[v])b.style.setProperty(v,V[v]);else b.style.removeProperty(v);});
  b.classList.add('kc-scol');if(window.kcInkOn)kcInkOn();
}
window.kcColorsApply=()=>apply(true);
/* v214 : UNE couleur du site (kp_accent) ; un onglet peut ensuite avoir la sienne (kp_scol, sans « all »). Choisir la couleur du site remet tous les onglets avec elle. */
window.kcColorsClear=()=>{const o=load(),n=Object.keys(o).length;if(!n)return 0;save({});apply(true);try{refreshInline();}catch(e){}return n;};
try{const o=load();if(o.all){if(okHex(o.all.c)){localStorage.setItem('kp_accent_custom',o.all.c);localStorage.setItem('kp_accent','custom');localStorage.setItem('kp_look_bg','teinte');if(typeof applyTheme==='function')setTimeout(()=>applyTheme(localStorage.getItem('kp_theme')||'cobalt'),0);}delete o.all;save(o);}}catch(e){}

/* v87 (26 nov. 2026) : fond d'écran (photo, dégradé…) écran par écran — kp_wall_scr {groupe:'on'|'off'} */
const WKEY='kp_wall_scr';
function wload(){try{const o=JSON.parse(localStorage.getItem(WKEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function wsave(o){try{localStorage.setItem(WKEY,JSON.stringify(o));}catch(e){}}
function wallFor(scr){const o=wload(),g=groupOf(scr),k=g&&o[g.id]?g.id:'all',v=o[k]||'on';
  return v==='img'&&!wimg(k)?'on':v;}   /* v142 : « photo » sans photo (supprimée, autre appareil) = le fond du site */
/* v142 (12 déc. 2026) : choisir un fond l'affiche vraiment. Un ancien « couleur unie » ou une photo supprimée le gardait caché
   partout sans le dire. Les onglets réglés exprès en couleur unie restent comme ils sont, et la carte les nomme. */
window.kcWallShow=everywhere=>{const o=wload();if(everywhere)Object.keys(o).forEach(k=>delete o[k]);else{delete o.all;delete o.mat;Object.keys(o).forEach(k=>{if(o[k]==='img'&&!wimg(k))delete o[k];});}wsave(o);applyWall();};
window.kcWallHidden=()=>{const o=wload();return GROUPS.filter(g=>o[g.id]==='off').map(g=>g.n);};
try{if(!localStorage.getItem('kp_k142_wall')){localStorage.setItem('kp_k142_wall','1');const o=wload();if(o.all==='off'&&hasWall()){delete o.all;wsave(o);}}}catch(e){}
/* v88 (27 nov. 2026) : une PHOTO propre à un groupe d'écrans (« Ma photo ») — kp_wall_img_<groupe> (grande mémoire) */
function wallGrp(scr){const o=wload(),g=groupOf(scr);return g&&o[g.id]?g.id:'all';}
const wimgKey=g=>'kp_wall_img_'+g;
function wimg(g){try{return localStorage.getItem(wimgKey(g))||'';}catch(e){return '';}}
function wcfg(){try{return Object.assign({veil:62,blur:0},JSON.parse(localStorage.getItem('kp_wall')||'{}'));}catch(e){return {veil:62,blur:0};}}
function pickScreenPhoto(g,done){
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{
    const k=Math.min(1,2000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    try{localStorage.setItem(wimgKey(g),c.toDataURL('image/jpeg',.84));}catch(e){if(typeof showNotif==='function')showNotif('Photo trop lourde pour la mémoire du navigateur','err');return;}
    const o=wload();o[g]='img';wsave(o);applyWall();done&&done();if(typeof showNotif==='function')showNotif('Photo ajoutée','ok');};im.src=fr.result;};fr.readAsDataURL(f);};
  inp.click();
}
function hasWall(){try{const w=JSON.parse(localStorage.getItem('kp_wall')||'{}');return !!(w&&w.t&&w.t!=='none');}catch(e){return false;}}
let wBusy=false;
function applyWall(){
  if(wBusy)return;wBusy=true;
  try{const h=document.documentElement,el=document.getElementById('kc-wall');
    const sc=document.body.dataset.screen||'home',mode=wallFor(sc),off=mode==='off';
    const own=mode==='img'?wimg(wallGrp(sc)):'';
    if(own){   /* photo propre à cet écran */
      let w=el;if(!w){w=document.createElement('div');w.id='kc-wall';w.setAttribute('aria-hidden','true');w.innerHTML='<div class="kcw-img"></div><div class="kcw-veil"></div>';document.body.insertBefore(w,document.body.firstChild);w.dataset.mine='1';}
      const im=w.querySelector('.kcw-img'),c=wcfg(),key=wallGrp(sc);
      if(w.dataset.own!==key){w.dataset.own=key;im.className='kcw-img photo';im.innerHTML='';im.style.cssText='';im.style.backgroundImage=`url("${own}")`;im.style.filter=c.blur?`blur(${c.blur}px)`:'';}
      w.style.setProperty('--veil',(Math.max(0,Math.min(95,c.veil))/100).toFixed(2));
      h.classList.remove('kc-nowall');h.classList.add('kc-wp');
    }else{
      if(el&&el.dataset.own){delete el.dataset.own;if(el.dataset.mine){el.remove();h.classList.remove('kc-wp');}else if(typeof window.kcLookWallApply==='function')window.kcLookWallApply();}
      const el2=document.getElementById('kc-wall');
      h.classList.toggle('kc-nowall',off&&!!el2);
      if(el2){if(off||mode==='img')h.classList.remove('kc-wp');else h.classList.add('kc-wp');}
    }
    if(typeof window.kcFxSync==='function')window.kcFxSync();
  }finally{wBusy=false;}
}
window.kcWallScrApply=applyWall;

/* ───────── Fenêtre de choix ───────── */
let cur='quiz',MODE='';   /* MODE : 'c' = couleur seulement, 'w' = fond seulement, '' = les deux */
function bodyHTML(){
  const o=load(),g=GROUPS.find(x=>x.id===cur)||GROUPS[0],c=o[g.id],inh=!c&&g.id!=='all';
  const dark=document.body.classList.contains('dark');
  const prev=cfg=>{const V=cfg?varsFor(cfg,dark):null;return V?`--pb:${V['--kc-bg']};--ps:${V['--kc-surface-2']};--pp:${V['--kc-primary']};--pd:${V['--kc-border']}`:'';};
  return `<div class="ksc">
    <div class="ksc-groups" role="tablist">${GROUPS.filter(x=>x.id!=='all').map(x=>{const cc=MODE==='w'?null:o[x.id];return `<button type="button" class="ksc-g${x.id===cur?' on':''}" data-sg="${x.id}"><span class="ms">${x.ic}</span>${esc(x.n)}${cc&&okHex(cc.c)?`<i style="background:${cc.c}"></i>`:''}</button>`;}).join('')}</div>
    <div class="ksc-main">
      <div class="ksc-ttl"><span class="ms">${g.ic}</span><b>${esc(g.n)}</b><small>${MODE==='w'?'':inh?'Prend la couleur du site':'A sa propre couleur'}</small></div>
      ${MODE==='w'?'':`<div class="ksc-sw">
        <button type="button" class="ksc-s ksc-none${!c?' on':''}" data-sc="" title="${g.id==='all'?'Couleurs normales du site':'Comme le reste du site'}"><span class="ms">${g.id==='all'?'format_color_reset':'link'}</span><small>${g.id==='all'?'Aucune':'Comme le site'}</small></button>
        ${PAL.map(([n,h])=>`<button type="button" class="ksc-s${c&&c.c===h?' on':''}" data-sc="${h}" title="${esc(n)}" style="--sw:${h}"><span class="ksc-dot"></span><small>${esc(n)}</small></button>`).join('')}
        <label class="ksc-s ksc-cust${c&&!PAL.some(p=>p[1]===c.c)?' on':''}" title="Ma couleur" style="${c&&!PAL.some(p=>p[1]===c.c)?'--sw:'+c.c:''}"><span class="ksc-dot"><span class="ms">colorize</span></span><small>Ma couleur</small><input type="color" value="${c?c.c:'#e11d48'}" data-scc></label>
      </div>
      <div class="ksc-row"><span>Intensité</span><div class="ksc-seg">${KS.map((k,i)=>`<button type="button" class="${(c?c.k:1)===i?'on':''}" data-sk="${i}"${c?'':' disabled'}>${k[1]}</button>`).join('')}</div></div>`}
      ${MODE==='c'?'':wallRow(g)}
    </div></div>`;
}
function wallRow(g){
  const o=wload(),v=o[g.id]||'',hw=hasWall(),ph=wimg(g.id);
  const opts=[];
  if(g.id!=='all')opts.push(['','link','Comme le site']);
  if(hw)opts.push(['on','wallpaper','Fond du site']);
  opts.push(['off','format_color_fill','Couleur unie']);
  const cur=g.id==='all'?(v||(hw?'on':'off')):v;
  return `<div class="ksc-row ksc-wrow"><span>Fond d’écran</span><div class="ksc-seg">${opts.map(([k,ic,n])=>`<button type="button" class="${cur===k?'on':''}" data-sw="${k}"><span class="ms">${ic}</span>${n}</button>`).join('')}</div></div>
    <div class="ksc-photo${cur==='img'?' on':''}">
      <button type="button" class="ksc-wph${ph?' has':''}" data-swp="1" style="${ph?`background-image:url('${ph}')`:''}"><span class="ms">${ph?'check_circle':'add_photo_alternate'}</span></button>
      <div class="ksc-pht"><b>${g.id==='all'?'Une photo pour tout le site':'Une photo pour « '+esc(g.n)+' »'}</b><small>${ph?(cur==='img'?'Affichée en fond de ces écrans':'Clique sur la photo pour la remettre'):'Ajoute une photo de ton ordinateur ou téléphone'}</small></div>
      <div class="ksc-phb">${ph?`<button type="button" class="btn btn-g btn-sm" data-swn="1"><span class="ms">add_photo_alternate</span>Changer</button><button type="button" class="btn btn-g btn-sm" data-swd="1" title="Retirer la photo" aria-label="Retirer la photo"><span class="ms">delete</span></button>`:`<button type="button" class="btn btn-p btn-sm" data-swn="1"><span class="ms">add_photo_alternate</span>Ajouter une photo</button>`}</div>
    </div>`;
}
/* v88 : grille des écrans directement dans Paramètres > Apparence */
function inlineHTML(m){
  const o=load(),w=wload();
  if(m==='c'){const L=GROUPS.filter(x=>x.id!=='all'&&o[x.id]&&okHex(o[x.id].c));
    return `<div class="ksc-inline k214-own" data-m="c">${L.map(x=>`<span class="k214-oc"><button type="button" data-sgo="${x.id}"><i style="background:${o[x.id].c}"></i>${esc(x.n)}</button><button type="button" class="x" data-sdel="${x.id}" title="Reprendre la couleur du site" aria-label="${esc(x.n)} : reprendre la couleur du site"><span class="ms">close</span></button></span>`).join('')}<button type="button" class="btn btn-g btn-sm" data-sgo=""><span class="ms">add</span>${L.length?'Un autre onglet':'Choisir un onglet'}</button></div>`;}
  if(m==='w')return `<div class="ksc-inline" data-m="w">${GROUPS.filter(x=>x.id!=='all').map(x=>{const ph=w[x.id]==='img'&&wimg(x.id),v=w[x.id];return `<button type="button" class="ksc-ig" data-sgo="${x.id}"><span class="ksc-igd${ph?' on ph':''}" style="${ph?`background-image:url('${ph}')`:''}"><span class="ms">${x.ic}</span></span><span class="ksc-ign">${esc(x.n)}</span><small>${ph?'Sa photo':v==='off'?'Couleur unie':v==='on'?'Fond du site':'Comme le site'}</small></button>`;}).join('')}</div>`;
  return `<div class="ksc-inline">${GROUPS.map(x=>{const c=o[x.id],ok=c&&okHex(c.c),ph=w[x.id]==='img'&&wimg(x.id);
    return `<button type="button" class="ksc-ig" data-sgo="${x.id}" style="${ok?'--sw:'+c.c:''}"><span class="ksc-igd${ok?' on':''}${ph?' ph':''}" style="${ph?`background-image:url('${ph}')`:''}"><span class="ms">${x.ic}</span></span><span class="ksc-ign">${esc(x.n)}</span><small>${ok?(PAL.find(p=>p[1]===c.c)||['Ma couleur'])[0]:x.id==='all'?'Normale':'Comme le site'}${ph?' · photo':''}</small></button>`;}).join('')}</div>`;
}
window.kcColorsInline=inlineHTML;
function refreshInline(){document.querySelectorAll('.ksc-inline').forEach(el=>{el.outerHTML=inlineHTML(el.dataset.m);});}
document.addEventListener('click',e=>{const d=e.target.closest('.ksc-inline [data-sdel]');if(d){const o=load();delete o[d.dataset.sdel];save(o);apply(true);refreshInline();return;}const b=e.target.closest('.ksc-inline [data-sgo]');if(b)window.kcColorsOpen(b.dataset.sgo||'quiz',b.closest('.ksc-inline').dataset.m);});
function redraw(bg){const b=bg.querySelector('.kc-dlg-b');if(b){const sc=b.querySelector('.ksc-groups')?.scrollLeft||0;b.innerHTML=bodyHTML();const gg=b.querySelector('.ksc-groups');if(gg)gg.scrollLeft=sc;}}
/* v223 : pendant qu'on fait glisser une couleur, plus aucune transition : chaque nouvelle couleur relançait celles des contours, qui restaient bloqués sur l'ancienne */
let NOW=0;window.kcColNow=()=>{const h=document.documentElement;h.classList.add('kc-colnow');clearTimeout(NOW);NOW=setTimeout(()=>h.classList.remove('kc-colnow'),260);};
/* « Ma couleur » : la fenêtre suit sans être redessinée (sinon la palette du navigateur se ferme) */
function live(bg,l,c){l.style.setProperty('--sw',c);bg.querySelectorAll('.ksc-sw .ksc-s').forEach(x=>x.classList.toggle('on',x===l));bg.querySelectorAll('[data-sk]').forEach(x=>{x.disabled=false;});
  const s=bg.querySelector('.ksc-ttl small');if(s)s.textContent='A sa propre couleur';const g=bg.querySelector('.ksc-g.on');if(g){let i=g.querySelector('i');if(!i){i=document.createElement('i');g.appendChild(i);}i.style.background=c;}}
function setCur(patch){window.kcColNow();const o=load();if(patch===null)delete o[cur];else o[cur]=Object.assign({k:1},o[cur]||{},patch);save(o);apply(true);try{refreshInline();}catch(e){}}
window.kcColorsOpen=function(g,m){
  MODE=m||'';if(g==='all')g='quiz';
  if(g&&GROUPS.some(x=>x.id===g))cur=g;else{const gg=groupOf(document.body.dataset.screen);cur=gg?gg.id:'quiz';}
  if(typeof window.kcDlg!=='function'){if(typeof showNotif==='function')showNotif('Fenêtre indisponible','err');return;}
  window.kcDlg({title:MODE==='w'?'Un fond pour chaque onglet':'Une autre couleur pour un onglet',sub:MODE==='w'?'Les autres gardent le fond du site':'Les autres gardent la couleur du site',icon:MODE==='w'?'wallpaper':'palette',body:bodyHTML(),
    foot:'<button class="btn btn-g" data-sreset>Tout remettre</button><span style="flex:1"></span><button class="btn btn-p" data-x>Terminé</button>',
    onOpen(bg){
      bg.classList.add('ksc-dlg');
      bg.addEventListener('click',e=>{
        const t=e.target;
        const gb=t.closest('[data-sg]');if(gb){cur=gb.dataset.sg;redraw(bg);return;}
        const sb=t.closest('[data-sc]');if(sb){const v=sb.dataset.sc;setCur(v?{c:v}:null);redraw(bg);return;}
        const wb=t.closest('[data-sw]');if(wb){const o=wload(),v=wb.dataset.sw;if(v)o[cur]=v;else delete o[cur];wsave(o);applyWall();redraw(bg);refreshInline();return;}
        if(t.closest('[data-swn]')||(t.closest('[data-swp]')&&!wimg(cur))){const g=cur;pickScreenPhoto(g,()=>{redraw(bg);refreshInline();});return;}
        if(t.closest('[data-swp]')){const o=wload();o[cur]='img';wsave(o);applyWall();redraw(bg);refreshInline();return;}
        if(t.closest('[data-swd]')){try{localStorage.removeItem(wimgKey(cur));}catch(_){}const o=wload();if(o[cur]==='img')delete o[cur];wsave(o);applyWall();redraw(bg);refreshInline();return;}
        const kb=t.closest('[data-sk]');if(kb&&!kb.disabled){setCur({k:+kb.dataset.sk});redraw(bg);return;}
        if(t.closest('[data-sreset]')){(typeof kcConfirm==='function'?kcConfirm(MODE==='w'?'Remettre le fond du site sur tous les onglets ?':'Remettre la couleur du site sur tous les onglets ?',{ok:'Remettre'}):Promise.resolve(true)).then(ok=>{if(!ok)return;if(MODE!=='w')save({});if(MODE!=='c')wsave({});apply(true);applyWall();redraw(bg);refreshInline();});}
      });
      let RQ=0;bg.addEventListener('input',e=>{const i=e.target.closest('[data-scc]');if(!i||!okHex(i.value)||RQ)return;RQ=requestAnimationFrame(()=>{RQ=0;if(!i.isConnected||!okHex(i.value))return;const c=i.value.toLowerCase();setCur({c});live(bg,i.closest('.ksc-cust'),c);});});
      bg.addEventListener('change',e=>{const i=e.target.closest('[data-scc]');if(!i)return;cancelAnimationFrame(RQ);RQ=0;if(okHex(i.value))setCur({c:i.value.toLowerCase()});redraw(bg);});
    }});
};
function start(){
  apply(true);applyWall();
  new MutationObserver(()=>{apply();applyWall();}).observe(document.body,{attributes:true,attributeFilter:['data-screen','class']});
  /* kc-look.js remet html.kc-wp quand on change le fond : on le retire tout de suite si l'écran est en « couleur unie » */
  new MutationObserver(()=>{const h=document.documentElement;if(h.classList.contains('kc-wp')&&wallFor(document.body.dataset.screen||'home')==='off')applyWall();}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
