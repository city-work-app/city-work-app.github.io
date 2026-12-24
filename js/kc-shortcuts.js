/* =========================================================
   kc-shortcuts.js — v71 (17 nov. 2026)
   1. Raccourcis de l'accueil (cadre « modes ») : on choisit 0 à 8 tuiles parmi les modes de jeu, outils et pages.
      Stockage : kp_layout2.modes = [id] (même clé que kc-layout.js → suit la mise en page dans le compte).
      kcShortcutsPick() : fenêtre de choix (ajouter, enlever, glisser ou flèches pour l'ordre).
      Ouverte par : bouton ⚙ au survol du cadre, mode édition de l'accueil (bouton « tune »), panneau Mise en page, Paramètres.
   2. Raccourcis clavier personnalisés (Paramètres > Raccourcis clavier, #kp-keys-body).
      Stockage : kp_keys = {action: touche} (seulement les changements ; '' = aucune touche).
      Écouteur en capture sur window : passe avant ceux de content.js / quiz-cobalt.js ; une touche d'origine
      réattribuée ailleurs ne fait plus son ancienne action. Restent toujours valables : 1–5, Entrée, →.
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fn=(name,...a)=>{const f=window[name];if(typeof f==='function')return f.apply(window,a);console.warn('[raccourcis] fonction absente :',name);};
const g=name=>{try{return eval(name);}catch(e){return undefined;}};/* variables globales déclarées avec let (questions, concepts…) */
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};

/* ───────── 1. Raccourcis de l'accueil ───────── */
const MAX=8,DEF=['flash','annales','survie','fc'];
const CAT=[
  /* Modes de jeu */
  {id:'flash',grp:'Modes de jeu',n:'Flash rapide',ic:'bolt',f:1,t:'amber',d:'10 questions au hasard · 5 min',go:()=>fn('startFlash'),tag:'Conseillé'},
  {id:'annales',grp:'Modes de jeu',n:'Annales',ic:'history_edu',t:'sky',d:'Examens réels · note sur 10',go:()=>fn('showScreen','annales-hub')},
  {id:'survie',grp:'Modes de jeu',n:'Survie',ic:'favorite',f:1,t:'rose',d:()=>{const b=g('bestSurvivalStreak')|0;return b?`3 vies · ton record : ${b}`:'3 vies · bats ton record';},go:()=>fn('startSurvival')},
  {id:'fc',grp:'Modes de jeu',n:'Flashcards',ic:'style',t:'green',d:()=>{const due=typeof getDueCount==='function'?getDueCount():0;let tot=0;try{tot=(g('flashcards')||[]).length+(g('concepts')||[]).length;}catch(e){}return due?`${due} carte${due>1?'s':''} à revoir aujourd’hui`:tot?`${nf(tot)} cartes · rien à revoir aujourd’hui`:'Crée tes premières cartes';},go:()=>fn('khFlashcards')},
  {id:'all',grp:'Modes de jeu',n:'Tout mélangé',ic:'shuffle',t:'violet',d:'Toutes tes questions, dans le désordre',go:()=>fn('startAll')},
  {id:'hard',grp:'Modes de jeu',n:'Questions dures',ic:'whatshot',t:'orange',d:'Tes points faibles',go:()=>fn('startHard')},
  {id:'cible',grp:'Modes de jeu',n:'Révision ciblée',ic:'my_location',t:'rose',d:'Difficiles et moyennes à revoir',go:()=>fn('startCiblé')},
  {id:'smart',grp:'Modes de jeu',n:'Révision intelligente',ic:'psychology',t:'green',d:'Tes points faibles d’abord',go:()=>fn('startSmartReview')},
  {id:'qcm',grp:'Modes de jeu',n:'QCM',ic:'quiz',t:'sky',d:'Tous tes cours, un clic pour lancer',go:()=>fn('showScreen','qcm-hub')},
  {id:'examen',grp:'Modes de jeu',n:'Examen blanc',ic:'timer',t:'sky',d:'Chronomètre et note sur 10',go:()=>fn('showScreen','annales')},
  {id:'modes',grp:'Modes de jeu',n:'Tous les modes',ic:'sports_esports',t:'sky',d:'Quiz et jeux',go:()=>fn('showScreen','modes-hub')},
  /* Outils */
  {id:'mindmap',grp:'Outils',n:'Cartes mentales',ic:'account_tree',t:'violet',d:'Tes cartes et tableaux blancs',go:()=>fn('showScreen','mindmap')},
  {id:'ultra',grp:'Outils',n:'Apprentissage Ultra',ic:'psychology_alt',t:'violet',d:'Un cours expliqué par l’IA',go:()=>fn('showScreen','ultra')},
  {id:'atelier',grp:'Outils',n:'Atelier IA',ic:'auto_fix_high',t:'amber',d:'ChatGPT, Gemini, Claude en copier-coller',go:()=>fn('showScreen','atelier')},
  {id:'outils',grp:'Outils',n:'Tous les outils',ic:'handyman',t:'sky',d:'Imagerie, Studio, enregistrements…',go:()=>fn('showScreen','outils')},
  /* Pages */
  {id:'matieres',grp:'Pages',n:'Mes matières',ic:'folder_open',t:'sky',d:'Tes cours rangés par matière',go:()=>fn('showScreen','matieres-hub')},
  {id:'agenda',grp:'Pages',n:'Agenda',ic:'calendar_month',t:'amber',d:'Tes révisions et examens',go:()=>fn('showScreen','agenda')},
  {id:'partiels',grp:'Pages',n:'Mes partiels',ic:'school',t:'rose',d:'Compte à rebours des examens',go:()=>fn('showScreen','partiels')},
  {id:'stats',grp:'Pages',n:'Statistiques',ic:'monitoring',t:'green',d:'Ta maîtrise et ton activité',go:()=>fn('showScreen','stats')},
  {id:'social',grp:'Pages',n:'Amis & classement',ic:'group',t:'green',d:'Défie tes amis',go:()=>fn('showScreen','social')},
  {id:'city',grp:'Pages',n:'Ma ville',ic:'location_city',t:'sky',d:'Construis avec tes points',go:()=>fn('showScreen','city')},
  {id:'house',grp:'Pages',n:'Mon cabinet',ic:'work',t:'orange',d:'Ta carrière et ton lieu de travail',go:()=>fn('showScreen','house')}
];
const byId=id=>CAT.find(c=>c.id===id);
const L=()=>{try{const o=JSON.parse(localStorage.getItem('kp_layout2')||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}};
function cfg(){const m=L().modes;return Array.isArray(m)?m.filter(id=>byId(id)).slice(0,MAX):DEF.slice();}
function setCfg(list){
  const o=L();o.modes=list.slice(0,MAX);
  try{localStorage.setItem('kp_layout2',JSON.stringify(o));localStorage.setItem('kp_layout2_at',String(Date.now()));}catch(e){}
  try{if(window.kcLayoutPush)window.kcLayoutPush();}catch(e){}
  render();
}
function tile(c,i){
  const d=typeof c.d==='function'?c.d():c.d;
  return `<a class="kh-mode t-${c.t}" data-ksc="${c.id}" role="button" tabindex="0">
      <div class="kh-mode-top"><div class="kh-sq"><span class="ms${c.f?' f':''}">${c.ic}</span></div>${c.tag&&i===0?`<span class="kh-tag">${c.tag}</span>`:''}</div>
      <div><div class="kh-mode-title">${esc(c.n)}</div><div class="kh-mode-desc"${c.id==='survie'?' id="kh-surv-desc"':c.id==='fc'?' id="kh-fc-desc"':''}>${esc(d)}</div></div>
    </a>`;
}
function render(){
  const box=document.querySelector('#kh-grid .kh-modes, .kh-blk-modes .kh-modes');if(!box)return;
  const list=cfg();
  box.dataset.n=list.length;
  box.innerHTML=list.length?list.map((id,i)=>tile(byId(id),i)).join('')
    :`<button type="button" class="kh-mode kh-mode-add" data-ksc-add><span class="ms">add</span><span>Ajouter des raccourcis</span></button>`;
  /* v72 : plus de bouton ⚙ au survol (« je veux pas qu'il soit là ») : on choisit les raccourcis depuis le mode édition
     de l'accueil (bouton « Choisir » du cadre), le panneau Mise en page ou Paramètres */
  document.querySelectorAll('.kh-modes-edit').forEach(b=>b.remove());
}
document.addEventListener('click',e=>{
  const a=e.target.closest('.kh-modes [data-ksc]');
  if(a){if(document.body.classList.contains('kh-editing'))return;e.preventDefault();const c=byId(a.dataset.ksc);if(c)try{c.go();}catch(err){console.warn(err);}return;}
  if(e.target.closest('.kh-modes [data-ksc-add]')){e.preventDefault();pick();}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('.kh-modes [data-ksc]')){e.preventDefault();e.target.click();}});

/* Fenêtre de choix */
function pickBody(){
  const list=cfg(),full=list.length>=MAX;
  const grps=[...new Set(CAT.map(c=>c.grp))];
  return `<div class="ksc-h"><b>Sur l’accueil</b><small>${list.length} / ${MAX}</small></div>
    <div class="ksc-sel" data-ksc-sel>${list.length?list.map((id,i)=>{const c=byId(id);return `<div class="ksc-chip t-${c.t}" data-id="${id}">
        <span class="ms ksc-grip">drag_indicator</span><span class="ksc-ic"><span class="ms${c.f?' f':''}">${c.ic}</span></span><b>${esc(c.n)}</b>
        <span class="ksc-mv"><button type="button" data-k="left" ${i?'':'disabled'} title="Plus tôt" aria-label="Déplacer avant"><span class="ms">chevron_left</span></button><button type="button" data-k="right" ${i<list.length-1?'':'disabled'} title="Plus tard" aria-label="Déplacer après"><span class="ms">chevron_right</span></button></span>
        <button type="button" class="ksc-x" data-k="rm" title="Enlever" aria-label="Enlever ${esc(c.n)}"><span class="ms">close</span></button></div>`;}).join('')
      :'<p class="ksc-empty">Aucun raccourci : le cadre affichera seulement un bouton « Ajouter ». Pour enlever tout le cadre, utilise l’œil en mode édition de l’accueil.</p>'}</div>
    ${grps.map(gr=>`<div class="ksc-h ksc-h2"><b>${gr}</b></div><div class="ksc-grid">${CAT.filter(c=>c.grp===gr).map(c=>{const on=list.includes(c.id);return `<button type="button" class="ksc-opt t-${c.t}${on?' on':''}" data-k="tog" data-id="${c.id}" title="${esc(typeof c.d==='function'?c.d():c.d)}" ${!on&&full?'disabled':''}>
        <span class="ksc-ic"><span class="ms${c.f?' f':''}">${c.ic}</span></span><span class="ksc-t"><b>${esc(c.n)}</b><small>${esc(typeof c.d==='function'?c.d():c.d)}</small></span><span class="ms ksc-ck">${on?'check_circle':'add_circle'}</span></button>`;}).join('')}</div>`).join('')}
    ${full?'<p class="ksc-full">8 raccourcis au maximum : enlèves-en un pour en ajouter un autre.</p>':''}`;
}
function pick(){
  if(typeof window.kcDlg!=='function')return;
  let dragId=null;
  window.kcDlg({title:'Mes raccourcis',sub:'Jusqu’à 8 sur la même ligne de l’accueil',icon:'bolt',
    body:`<div class="ksc" id="ksc-body">${pickBody()}</div>`,
    foot:'<button class="btn btn-g" data-ksc-reset type="button">Par défaut</button><button class="btn btn-p" data-x type="button">Terminé</button>',
    onOpen(bg){
      bg.classList.add('ksc-dlg');
      const redraw=()=>{const b=bg.querySelector('#ksc-body');if(b)b.innerHTML=pickBody();};
      bg.addEventListener('click',e=>{
        if(e.target.closest('[data-ksc-reset]')){setCfg(DEF.slice());redraw();return;}
        const b=e.target.closest('[data-k]');if(!b||b.disabled)return;
        const list=cfg(),k=b.dataset.k,id=b.dataset.id||(b.closest('[data-id]')||{}).dataset&&b.closest('[data-id]').dataset.id,i=list.indexOf(id);
        if(k==='tog'){if(i>-1)list.splice(i,1);else if(list.length<MAX)list.push(id);else return;}
        else if(k==='rm'&&i>-1)list.splice(i,1);
        else if(k==='left'&&i>0)[list[i-1],list[i]]=[list[i],list[i-1]];
        else if(k==='right'&&i>-1&&i<list.length-1)[list[i+1],list[i]]=[list[i],list[i+1]];
        else return;
        setCfg(list);redraw();
      });
      /* v90 (1er déc. 2026) : glisser-déposer refait (« ça fait un bug, je veux que ça soit fluide »).
         Avant : les positions étaient mesurées pendant l'animation (transform en cours) → la pastille sautait d'avant en
         arrière ; la liste était redessinée au lâcher (clignement) ; la copie qui suit la souris n'avait pas la bonne taille.
         Maintenant : positions mesurées SANS les animations (offsetLeft/Top), on n'échange qu'en entrant sur une autre
         pastille (pas de va-et-vient), départ après 4 px (un clic reste un clic), la copie revient se poser en douceur. */
      let D=null;
      const chips=()=>[...bg.querySelectorAll('[data-ksc-sel] .ksc-chip')];
      const slotRect=(x,box,br)=>({l:br.left+x.offsetLeft-box.clientLeft,t:br.top+x.offsetTop-box.clientTop,w:x.offsetWidth,h:x.offsetHeight});
      const syncBtns=()=>{const cs=chips();cs.forEach((x,i)=>{const L=x.querySelector('[data-k="left"]'),R=x.querySelector('[data-k="right"]');if(L)L.disabled=!i;if(R)R.disabled=i>=cs.length-1;});};
      const flip=(box,fn)=>{
        const cs=chips(),before=new Map(cs.map(x=>[x,x.getBoundingClientRect()]));
        fn();
        cs.forEach(x=>{x.style.transition='none';x.style.transform='';});
        cs.forEach(x=>{const a=before.get(x),b=x.getBoundingClientRect();const dx=a.left-b.left,dy=a.top-b.top;if(!dx&&!dy)return;
          x.style.transform=`translate(${dx}px,${dy}px)`;});
        box.offsetWidth;
        cs.forEach(x=>{if(!x.style.transform)return;x.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';x.style.transform='';});
      };
      bg.addEventListener('pointerdown',e=>{
        const c=e.target.closest('.ksc-chip');if(!c||e.button>0||e.target.closest('button'))return;
        e.preventDefault();
        const r=c.getBoundingClientRect();
        D={c,box:c.parentElement,sx:e.clientX,sy:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,id:e.pointerId,moved:false,last:null,gh:null};
      });
      const start=()=>{
        const c=D.c,r=c.getBoundingClientRect(),cs=getComputedStyle(c);
        if(getComputedStyle(D.box).position==='static')D.box.style.position='relative';
        const gh=c.cloneNode(true);gh.classList.add('ksc-ghost');
        Object.assign(gh.style,{width:r.width+'px',height:r.height+'px',left:r.left+'px',top:r.top+'px',fontSize:cs.fontSize,padding:cs.padding,boxSizing:'border-box'});
        document.body.appendChild(gh);D.gh=gh;c.classList.add('ksc-ph');document.body.classList.add('ksc-dragging');D.moved=true;
      };
      bg.addEventListener('pointermove',e=>{
        if(!D||e.pointerId!==D.id)return;
        if(!D.moved){if(Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;start();}
        e.preventDefault();
        D.gh.style.left=(e.clientX-D.ox)+'px';D.gh.style.top=(e.clientY-D.oy)+'px';
        const box=D.box,br=box.getBoundingClientRect(),cs=chips();
        let tgt=null;
        for(const x of cs){const q=slotRect(x,box,br);if(e.clientX>=q.l-3&&e.clientX<=q.l+q.w+3&&e.clientY>=q.t-3&&e.clientY<=q.t+q.h+3){tgt=x;break;}}
        if(!tgt){
          /* sous / après la dernière pastille → à la fin */
          const lastC=cs[cs.length-1];
          if(lastC&&lastC!==D.c){const q=slotRect(lastC,box,br);if(e.clientY>q.t+q.h||(e.clientY>=q.t&&e.clientX>q.l+q.w))tgt='end';}
        }
        if(tgt===D.last)return;
        D.last=tgt;
        if(!tgt||tgt===D.c)return;
        flip(box,()=>{
          if(tgt==='end'){box.appendChild(D.c);return;}
          const ia=cs.indexOf(D.c),ib=cs.indexOf(tgt);
          box.insertBefore(D.c,ia<ib?tgt.nextElementSibling:tgt);
        });
      });
      const drop=e=>{
        if(!D||e.pointerId!==D.id)return;
        const d=D;D=null;document.body.classList.remove('ksc-dragging');
        if(!d.moved)return;
        const r=d.c.getBoundingClientRect();
        d.gh.style.transition='left .18s ease,top .18s ease,transform .18s ease,box-shadow .18s ease';
        d.gh.style.left=(r.left)+'px';d.gh.style.top=(r.top)+'px';d.gh.style.transform='none';d.gh.style.boxShadow='none';
        setTimeout(()=>{d.gh.remove();d.c.classList.remove('ksc-ph');},190);
        const order=chips().map(x=>x.dataset.id);
        syncBtns();
        if(order.join()!==cfg().join())setCfg(order);
      };
      bg.addEventListener('pointerup',drop);bg.addEventListener('pointercancel',drop);
      bg.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('.ksc-chip'))e.preventDefault();});
    }});
}
window.kcShortcutsPick=pick;
window.kcShortcutsRender=render;

/* ───────── 2. Raccourcis clavier ───────── */
const KEYS='kp_keys';
const ACT=[
  {id:'ans0',grp:'Pendant un quiz',n:'Réponse A',def:'q',quiz:1},
  {id:'ans1',grp:'Pendant un quiz',n:'Réponse B',def:'s',quiz:1},
  {id:'ans2',grp:'Pendant un quiz',n:'Réponse C',def:'d',quiz:1},
  {id:'ans3',grp:'Pendant un quiz',n:'Réponse D',def:'f',quiz:1},
  {id:'ans4',grp:'Pendant un quiz',n:'Réponse E',def:'g',quiz:1},
  {id:'next',grp:'Pendant un quiz',n:'Question suivante',def:'Space',quiz:1},
  {id:'prev',grp:'Pendant un quiz',n:'Question précédente',def:'ArrowLeft',quiz:1},
  {id:'fav',grp:'Pendant un quiz',n:'Mettre en favori',def:'',quiz:1},
  {id:'boy',grp:'Pendant un quiz',n:'Boycotter la question',def:'',quiz:1},
  {id:'zin',grp:'Pendant un quiz',n:'Agrandir le texte',def:'+',quiz:1},
  {id:'zout',grp:'Pendant un quiz',n:'Réduire le texte',def:'-',quiz:1},
  {id:'crs',grp:'Pendant un quiz',n:'Afficher / cacher le cours à droite',def:'c',quiz:1},
  {id:'search',grp:'Partout',n:'Rechercher',def:'/'},
  {id:'g_home',grp:'Partout',n:'Aller à l’accueil',def:''},
  {id:'g_flash',grp:'Partout',n:'Lancer un Flash rapide',def:''},
  {id:'g_modes',grp:'Partout',n:'Quiz & modes',def:''},
  {id:'g_fc',grp:'Partout',n:'Flashcards',def:''},
  {id:'g_mat',grp:'Partout',n:'Mes matières',def:''},
  {id:'g_annales',grp:'Partout',n:'Annales',def:''},
  {id:'g_mindmap',grp:'Partout',n:'Cartes mentales',def:''},
  {id:'g_agenda',grp:'Partout',n:'Agenda',def:''},
  {id:'g_city',grp:'Partout',n:'Ma ville',def:''},
  {id:'g_set',grp:'Partout',n:'Paramètres',def:''},
  /* v133 (10 déc. 2026) */
  {id:'keys',grp:'Partout',n:'Ouvrir mes raccourcis clavier',def:'?'},
  {id:'g_qcm',grp:'Partout',n:'Page QCM',def:''},
  {id:'g_stats',grp:'Partout',n:'Statistiques',def:''},
  {id:'g_social',grp:'Partout',n:'Amis et messages',def:''},
  {id:'zone',grp:'Partout',n:'PDF : demander à l’IA sur une zone (tableau, schéma…)',def:''},
  /* v72 : Spotify au clavier. « soft » = peut partager sa touche avec une touche du quiz (pendant un quiz, la
     touche du quiz gagne). Ne fait rien si Spotify n'est pas connecté (la touche garde son effet normal). */
  {id:'sp_play',grp:'Musique',n:'Musique : lecture / pause',def:'s',soft:1,sp:1},
  {id:'sp_next',grp:'Musique',n:'Musique : morceau suivant',def:'d',soft:1,sp:1},
  {id:'sp_prev',grp:'Musique',n:'Musique : morceau précédent',def:'',soft:1,sp:1},
  {id:'sp_up',grp:'Musique',n:'Spotify : monter le son',def:'',soft:1,sp:1},
  {id:'sp_down',grp:'Musique',n:'Spotify : baisser le son',def:'',soft:1,sp:1},
  /* v170 (21 déc. 2026) : Y = « J'aime » sur Spotify (ajoute le morceau en cours aux Titres likés) ; spr = Spotify seulement */
  {id:'sp_like',grp:'Musique',n:'Spotify : ajouter le titre à mes Titres likés',def:'y',soft:1,sp:1,spr:1},
  /* v171 : U = enlever le morceau en cours des Titres likés */
  {id:'sp_unlike',grp:'Musique',n:'Spotify : enlever le titre de mes Titres likés',def:'u',soft:1,sp:1,spr:1},
  {id:'amb',grp:'Musique',n:'Sons d’ambiance : lecture / pause',def:''},
  /* v76 (20 nov. 2026) : F = plein écran partout (pendant un quiz, F reste « Réponse D » ; Ma ville a déjà son propre F) */
  {id:'fs',grp:'Partout',n:'Plein écran',def:'f',soft:1,also:'Pendant un quiz'},   /* v134 : visible aussi dans l'onglet du quiz */
  /* v193 : I = « Mes notes » (kc-notes.js) ; adm = seulement pour le responsable du site, invisible pour les autres */
  {id:'notes',grp:'Partout',n:'Mes notes (ce que je veux changer sur le site)',def:'i',adm:1}
];
const LST=()=>{const ok=!!(window.kcNotesOk&&window.kcNotesOk());return ok?ACT:ACT.filter(a=>!a.adm);};
function fsToggle(){
  const d=document,el=d.documentElement,on=d.fullscreenElement||d.webkitFullscreenElement;
  try{
    if(on){const ex=d.exitFullscreen||d.webkitExitFullscreen;const p=ex&&ex.call(d);if(p&&p.catch)p.catch(()=>{});spToast('fullscreen_exit','Plein écran désactivé');}
    else if(window.kcFsSoft&&window.kcFsSoft()){
      /* v134 : sans message = les menus du site se cachent / reviennent, partout (avant : hors quiz, seulement un message) */
      if(typeof toggleFocusMode==='function'&&!document.getElementById('ca-viewer'))toggleFocusMode();   /* sans argument = sans le message d'aide */
      else if(window.kcFsSoftTip)window.kcFsSoftTip();}
    /* v135 : pendant un quiz, F = vrai plein écran + menus cachés (comme le bouton plein écran du quiz) */
    else if(document.body.dataset.screen==='quiz'&&typeof toggleFocusMode==='function'&&!document.body.classList.contains('focus-mode')){toggleFocusMode({key:'f'});spToast('fullscreen','Plein écran · F ou Échap pour sortir');}
    else{const rq=el.requestFullscreen||el.webkitRequestFullscreen;if(!rq){notify('Ton navigateur ne permet pas le plein écran','err');return;}
      const p=rq.call(el);if(p&&p.catch)p.catch(()=>notify('Le navigateur a refusé le plein écran','err'));spToast('fullscreen','Plein écran · F ou Échap pour sortir');}
  }catch(e){notify('Plein écran impossible ici','err');}
}
window.kcFullscreen=fsToggle;
function remoteOn(){try{return !!(window.spGetState&&window.spGetState().on);}catch(e){return false;}}
/* v86 : les touches Musique marchent aussi avec le lecteur « colle ta playlist » (kc-music.js) */
function spOn(){try{return remoteOn()||!!(window.kcMusicCanCtl&&window.kcMusicCanCtl());}catch(e){return false;}}
function mus(a,ic,t){if(remoteOn()||!window.kcMusicCtl)return false;const r=window.kcMusicCtl(a);if(a==='play'){spToast(r?'play_arrow':'pause',r?'Lecture':'Pause');}else spToast(ic,t);return true;}
function spToast(ic,t){
  let el=$('ksp-toast');if(!el){el=document.createElement('div');el.id='ksp-toast';el.className='ksp-toast';document.body.appendChild(el);}
  el.innerHTML=`<span class="ms">${ic}</span><span>${esc(t)}</span>`;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
  clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),1600);
}
function spVol(d){const st=window.spGetState?window.spGetState():{};const v=Math.max(0,Math.min(100,Math.round((+st.vol||50)+d)));try{window.spVolumeInput&&window.spVolumeInput(v);window.spVolumeCommit&&window.spVolumeCommit(v);}catch(e){}spToast(v?'volume_up':'volume_off','Volume '+v+' %');}
/* touches natives de content.js qui doivent être « coupées » si on les a réattribuées */
const NATIVE_ALIAS={'+':['+','='],'Space':['Space']};
const RUN={
  ans0:()=>ans(0),ans1:()=>ans(1),ans2:()=>ans(2),ans3:()=>ans(3),ans4:()=>ans(4),
  next:()=>{const b=$('kq-next');if(b&&!b.disabled){fn('nextQ');return;}const nr=$('qnrow'),nb=$('qnbtn');if(nr&&nr.style.display!=='none'&&nb)nb.click();},
  prev:()=>fn('prevQ'),fav:()=>fn('khQuizFav'),boy:()=>fn('doBoycott'),
  crs:()=>{const b=$('kq-study-btn');if(!b)return;const was=document.body.classList.contains('kst-on');b.click();spToast(was?'right_panel_close':'menu_book',was?'Cours caché':'Cours affiché');},
  zin:()=>fn('changeQuizZoom',0.1),zout:()=>fn('changeQuizZoom',-0.1),
  search:()=>{const ov=$('search-overlay');if(ov&&ov.classList.contains('open'))return;fn('openSearch');},
  g_home:()=>fn('switchTab','home'),g_flash:()=>fn('startFlash'),g_modes:()=>fn('showScreen','modes-hub'),g_fc:()=>fn('openAllFlashcards'),
  g_mat:()=>fn('showScreen','matieres-hub'),g_annales:()=>fn('showScreen','annales-hub'),g_mindmap:()=>fn('showScreen','mindmap'),
  keys:()=>keysOpen(),g_qcm:()=>fn('showScreen','qcm-hub'),g_stats:()=>fn('_tbToggle','stats','profil'),g_social:()=>fn('showScreen','social'),zone:()=>{if(window.kcZoneAsk)window.kcZoneAsk();},
  g_agenda:()=>fn('showScreen','agenda'),g_city:()=>fn('showScreen','city'),g_set:()=>fn('showScreen','manage'),
  sp_play:()=>{if(mus('play'))return;const was=window.spGetState().playing;fn('spotifyPlayPause');spToast(was?'pause':'play_arrow',was?'Pause':'Lecture');},
  sp_next:()=>{if(mus('next','skip_next','Suivant'))return;fn('spotifyNext');spToast('skip_next','Morceau suivant');},
  sp_prev:()=>{if(mus('prev','skip_previous','Précédent'))return;fn('spotifyPrev');spToast('skip_previous','Morceau précédent');},
  sp_up:()=>spVol(10),sp_down:()=>spVol(-10),
  sp_like:()=>{if(!window.spLikeNow)return;spToast('favorite','J’aime…');window.spLikeNow().then(r=>{
    const st=window.spGetState?window.spGetState():{},t=st.track?' « '+st.track+' »':'';
    if(r==='ok')spToast('favorite','Ajouté à tes Titres likés'+t);
    else if(r==='deja')spToast('favorite','Déjà dans tes Titres likés'+t);
    else if(r==='none')spToast('music_off','Aucun morceau à liker');
    else spToast('error','Spotify a refusé · reconnecte Spotify si ça continue');}).catch(()=>spToast('error','Spotify ne répond pas'));},
  sp_unlike:()=>{if(!window.spUnlikeNow)return;spToast('heart_minus','J’enlève…');window.spUnlikeNow().then(r=>{
    const st=window.spGetState?window.spGetState():{},t=st.track?' « '+st.track+' »':'';
    if(r==='ok')spToast('heart_minus','Enlevé de tes Titres likés'+t);
    else if(r==='deja')spToast('heart_minus','Pas dans tes Titres likés'+t);
    else if(r==='none')spToast('music_off','Aucun morceau en cours');
    else spToast('error','Spotify a refusé · reconnecte Spotify si ça continue');}).catch(()=>spToast('error','Spotify ne répond pas'));},
  fs:()=>fsToggle(),
  notes:()=>fn('kcNotesOpen'),
  amb:()=>{if(typeof window.kcAmbToggle!=='function')return;const on=window.kcAmbToggle();spToast(on?'graphic_eq':'pause',on?'Sons d’ambiance':'Sons d’ambiance en pause');}
};
function ans(n){const o=[...document.querySelectorAll('#qopts .ob:not(.ob-off)')][n];if(o){o.focus();o.click();}}
const custom=()=>{try{const o=JSON.parse(localStorage.getItem(KEYS)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}};
const keyOf=a=>{const c=custom();return Object.prototype.hasOwnProperty.call(c,a.id)?c[a.id]:a.def;};
function combo(e){
  let k=e.key;if(!k||k==='Unidentified'||k==='Dead')return '';
  if(['Control','Shift','Alt','Meta','AltGraph','CapsLock'].includes(k))return '';
  if(k===' ')k='Space';
  /* Alt (⌥ sur Mac) change la lettre (⌥K = « ˚ ») : on prend la touche physique */
  if(e.altKey&&/^(Key[A-Z]|Digit\d)$/.test(e.code||''))k=e.code.slice(e.code[0]==='K'?3:5);
  const single=k.length===1;if(single)k=k.toLowerCase();
  const mods=[];if(e.ctrlKey||e.metaKey)mods.push('Ctrl');if(e.altKey)mods.push('Alt');if(e.shiftKey&&!single)mods.push('Shift');
  return mods.concat(k).join('+');
}
const NAMES={Space:'Espace',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Entrée',Escape:'Échap',Backspace:'Retour',Tab:'Tab',Delete:'Suppr',Ctrl:navigator.platform&&/Mac/.test(navigator.platform)?'⌘':'Ctrl',Alt:navigator.platform&&/Mac/.test(navigator.platform)?'⌥':'Alt',Shift:'Maj','-':'−'};
/* « Ctrl+Alt+k », « + », « Ctrl++ » → morceaux (le « + » peut aussi être la touche elle-même) */
function parts(k){const out=[];let r=String(k||'');let m;while((m=r.match(/^(Ctrl|Alt|Shift)\+(?=.)/))){out.push(m[1]);r=r.slice(m[0].length);}if(r)out.push(r);return out;}
const pretty=k=>k?parts(k).map(p=>NAMES[p]||(p.length===1?p.toUpperCase():p)):[];
const kbd=(k,cls)=>k?pretty(k).map(p=>`<span class="${cls}">${esc(p)}</span>`).join(''):'';
const inField=t=>t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);
let REC=null;/* action en cours d'enregistrement dans Paramètres */
window.addEventListener('keydown',e=>{
  if(REC){recKey(e);return;}
  if(inField(e.target)||$('kc-dlg')||$('kiv')||$('k133-keys')||document.querySelector('.mdbg.open'))return;
  const scr=document.body.dataset.screen,inQuiz=scr==='quiz'&&!!g('session');
  if(['mindmap-editor','city','diagram-editor'].includes(scr))return;/* ces écrans ont leurs propres raccourcis */
  const ov=$('search-overlay');if(ov&&ov.classList.contains('open'))return;
  const c=combo(e);if(!c)return;
  /* « Mes notes » ouvertes par-dessus la page : I les ferme, les autres touches ne font rien derrière */
  if($('knt-w')){if(e.key==='Escape')return;if(c===keyOf(ACT.find(a=>a.id==='notes'))&&!$('knt-v')&&!$('knt-ai')){e.preventDefault();RUN.notes();}e.stopImmediatePropagation();return;}
  const sp=spOn();
  const hit=LST().find(a=>(!a.quiz||inQuiz)&&(!a.sp||sp)&&(!a.spr||remoteOn())&&keyOf(a)===c);
  if(hit){e.preventDefault();e.stopImmediatePropagation();try{RUN[hit.id]();}catch(err){console.warn(err);}return;}
  /* touche d'origine qui ne sert plus (réattribuée) : on l'empêche de faire son ancienne action */
  const cu=custom();
  const stale=ACT.find(a=>(!a.quiz||inQuiz)&&!a.sp&&a.def&&Object.prototype.hasOwnProperty.call(cu,a.id)&&cu[a.id]!==a.def&&(NATIVE_ALIAS[a.def]||[a.def]).includes(c==='='?'=':c));
  if(stale&&!(e.ctrlKey||e.metaKey)){e.preventDefault();e.stopImmediatePropagation();}
},true);

function recKey(e){
  e.preventDefault();e.stopImmediatePropagation();
  const id=REC;
  if(e.key==='Escape'){REC=null;drawKeys();return;}
  if(e.key==='Backspace'||e.key==='Delete'){setKey(id,'');REC=null;drawKeys();return;}
  const c=combo(e);if(!c)return;/* touche de modification seule : on attend la suite */
  if(/^[1-5]$/.test(c)||c==='Enter'||c==='ArrowRight'){notify('Cette touche est déjà réservée (1–5, Entrée et → servent toujours au quiz)','err');return;}
  const me=ACT.find(x=>x.id===id)||{};
  const other=LST().find(x=>x.id!==id&&keyOf(x)===c&&!((me.soft&&x.quiz)||(me.quiz&&x.soft)));
  if(other){setKey(other.id,'');notify(`« ${pretty(c).join(' + ')} » est retirée de « ${other.n} »`,'ok');}
  setKey(id,c);REC=null;drawKeys();
}
function setKey(id,k){
  const a=ACT.find(x=>x.id===id);if(!a)return;
  const c=custom();if(k===a.def)delete c[id];else c[id]=k;
  try{if(Object.keys(c).length)localStorage.setItem(KEYS,JSON.stringify(c));else localStorage.removeItem(KEYS);}catch(e){}
  railKeys();
}
/* v73 : réglages compacts — un onglet par groupe (avant : toutes les touches l'une sous l'autre, « ça prend tout l'écran ») */
const KTAB='kp_keys_tab';
function drawKeys(){
  const box=$('kp-keys-body');if(!box)return;
  const AL=LST(),grps=[...new Set(AL.map(a=>a.grp))],cu=custom();
  let tab=(()=>{try{return localStorage.getItem(KTAB)||grps[0];}catch(e){return grps[0];}})();
  if(REC){const ra=ACT.find(a=>a.id===REC);if(ra&&ra.grp!==tab&&ra.also!==tab)tab=ra.grp;}
  if(!grps.includes(tab))tab=grps[0];
  const nChg=g=>AL.filter(a=>a.grp===g&&Object.prototype.hasOwnProperty.call(cu,a.id)).length;
  const inTab=(a,g)=>a.grp===g||a.also===g;
  const soft=(()=>{try{return (localStorage.getItem('kp_fs_soft')||'0')==='1';}catch(e){return false;}})();
  /* v134 : sous « Plein écran », le choix sans message / vrai plein écran */
  const fsMode=()=>`<div class="k134-fsm"><span class="ms">fit_screen</span><span class="k134-fsl">Plein écran avec la touche</span>
      <span class="k134-fst"><button type="button" data-kfs="1" class="${soft?'on':''}" title="Le site cache ses menus. Aucun message.">Sans message<small>menus cachés</small></button><button type="button" data-kfs="0" class="${soft?'':'on'}" title="Cache aussi la barre du navigateur, mais le navigateur affiche « Échap pour quitter » 2 à 3 secondes (impossible à enlever pour un site)">Vrai plein écran<small>message du navigateur 2-3 s</small></button></span></div>`;
  box.innerHTML=`<div class="kpk-top"><div class="kpk-tabs" role="tablist">${grps.map(g=>`<button type="button" role="tab" class="${g===tab?'on':''}" data-ktab="${esc(g)}">${esc(g)}<small>${AL.filter(a=>inTab(a,g)).length}</small>${nChg(g)?'<i title="Touches modifiées"></i>':''}</button>`).join('')}</div>
      <button type="button" class="kpk-reset" data-kall title="Remettre toutes les touches d’origine"><span class="ms">restart_alt</span><span>Touches d’origine</span></button></div>
    <div class="kpk-rows">${AL.filter(a=>inTab(a,tab)).map(a=>{const k=keyOf(a),rec=REC===a.id,chg=Object.prototype.hasOwnProperty.call(cu,a.id);
      return `<div class="kpk-row${rec?' rec':''}"><span class="kpk-n" title="${esc(a.n)}">${esc(a.n)}</span>
        <button type="button" class="kpk-key${k?'':' none'}" data-kk="${a.id}" title="Clique puis appuie sur la touche voulue">${rec?'<span class="kpk-wait">Appuie…</span>':k?kbd(k,'kq-kbd'):'Aucune'}</button>
        ${chg?`<button type="button" class="kpk-undo" data-kr="${a.id}" title="Touche d’origine${a.def?' : '+esc(pretty(a.def).join(' + ')):' : aucune'}"><span class="ms">undo</span></button>`:'<span class="kpk-undo-ph"></span>'}</div>`;}).join('')}</div>
    ${ACT.some(a=>a.id==='fs'&&inTab(a,tab))?fsMode():''}
    <p class="kpk-hint"><span class="ms">info</span><span>Clique sur une touche puis appuie sur la nouvelle (Ctrl, Alt, Maj possibles) · <b>Retour</b> = aucune · <b>Échap</b> = annuler. 1–5, Entrée et → marchent toujours pendant un quiz.${tab==='Musique'?' Spotify : seulement s’il est connecté ; pendant un quiz, une réponse sur la même touche gagne.':''}</span></p>`;
}
document.addEventListener('click',e=>{
  const f=e.target.closest('#kp-keys-body [data-kfs]');if(!f)return;
  const on=f.dataset.kfs==='1';try{localStorage.setItem('kp_fs_soft',on?'1':'0');}catch(err){}
  const sw=document.getElementById('k129-fs-sw');if(sw)sw.checked=on;
  drawKeys();notify(on?'Plein écran sans message : la touche cache les menus du site':'Vrai plein écran : le navigateur affichera son message 2-3 s (il ne peut pas être enlevé)','ok');
});
document.addEventListener('click',e=>{
  const t=e.target.closest('#kp-keys-body [data-ktab]');if(!t)return;
  try{localStorage.setItem(KTAB,t.dataset.ktab);}catch(err){}REC=null;drawKeys();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('#kp-keys-body [data-kk]');
  if(b){REC=REC===b.dataset.kk?null:b.dataset.kk;drawKeys();return;}
  const r=e.target.closest('#kp-keys-body [data-kr]');
  if(r){const a=ACT.find(x=>x.id===r.dataset.kr);REC=null;if(a)setKey(a.id,a.def);drawKeys();return;}
  if(e.target.closest('#kp-keys-body [data-kall]')){try{localStorage.removeItem(KEYS);}catch(err){}REC=null;drawKeys();railKeys();notify('Touches d’origine remises','ok');return;}
  if(REC&&!e.target.closest('#kp-keys-body')){REC=null;drawKeys();}
});
/* colonne « Raccourcis » du quiz : montre les vraies touches */
function railKeys(){
  const box=document.querySelector('#screen-quiz .kq-keys');if(!box)return;
  const k=id=>keyOf(ACT.find(a=>a.id===id)),K=id=>kbd(k(id),'kq-kbd');
  const ansK=['ans0','ans1','ans2','ans3'].map(K).join('');
  const row=(l,v)=>v?`<div><span>${l}</span><span>${v}</span></div>`:'';
  box.innerHTML=row('Répondre',`<span class="kq-kbd">1</span>–<span class="kq-kbd">5</span>${ansK?' ou '+ansK:''}`)
    +row('Suivante',`<span class="kq-kbd">Entrée</span> ${K('next')}`)
    +row('Précédente',K('prev'))
    +row('Taille du texte',(K('zout')+' '+K('zin')).trim())
    +row('Cours à droite',K('crs'))+row('Favori',K('fav'))+row('Boycotter',K('boy'));
}
window.kcKeysDraw=drawKeys;
/* v133 : « Raccourcis clavier » en un clic (bouton clavier en haut, clic droit, touche ?) — la même liste que dans Paramètres,
   déplacée le temps de la fenêtre puis remise à sa place */
function keysOpen(){
  if($('k133-keys'))return;const box=$('kp-keys-body');if(!box)return;
  const home=box.parentNode,next=box.nextSibling;
  const bg=document.createElement('div');bg.id='k133-keys';bg.className='k133-kbg';
  bg.innerHTML=`<div class="k133-kd" role="dialog" aria-label="Raccourcis clavier"><div class="k133-kh"><span class="ms">keyboard</span><div><b>Raccourcis clavier</b><small>Clique sur une touche, puis appuie sur celle que tu veux</small></div><button type="button" class="k133-kx" aria-label="Fermer"><span class="ms">close</span></button></div><div class="k133-kb"></div></div>`;
  document.body.appendChild(bg);bg.querySelector('.k133-kb').appendChild(box);REC=null;drawKeys();
  const close=()=>{REC=null;if(next&&next.parentNode===home)home.insertBefore(box,next);else home.appendChild(box);drawKeys();bg.remove();document.removeEventListener('keydown',esc2,true);};
  const esc2=e=>{if(e.key==='Escape'&&!REC){e.preventDefault();close();}};
  document.addEventListener('keydown',esc2,true);
  bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('.k133-kx'))close();});
}
window.kcKeysOpen=keysOpen;

/* ───────── Démarrage ───────── */
function start(){
  render();drawKeys();railKeys();
  const orig=window.showScreen;
  if(typeof orig==='function'&&!orig._ksc){
    const w=function(id){const r=orig.apply(this,arguments);try{if(id==='home')render();if(id==='manage')drawKeys();}catch(e){}return r;};
    w._ksc=true;Object.keys(orig).forEach(k=>{try{w[k]=orig[k];}catch(e){}});window.showScreen=w;
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
