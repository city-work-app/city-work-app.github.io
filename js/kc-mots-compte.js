/* kc-mots-compte.js — v213 (27 déc. 2026)
   1. kcMot() : comment l'étudiant appelle un « thème » → {s,p,S,P} (chapitre, chapitres, Chapitre, Chapitres). Ordre : son choix (kp_mot, « Mon rythme »),
      le mot déjà utilisé dans ses cours (« TEMA 1 », « Chapitre 2 »…), le pays de son école, sa filière (MOTF).
      Tout texte affiché qui parle d'un thème de cours doit passer par kcMot().
   2. kcGate(page) : pages réservées à ceux qui ont un compte (GATED) → fenêtre « Crée ton compte », rend true si bloqué. Appelé tout en haut de showScreen (content.js)
      et par le menu du niveau (gamification.js). Les paramètres restent ouverts. Sans Supabase configuré : rien n'est bloqué.
   3. Coches « ✔ » du corrigé restées dans des questions déjà enregistrées : enlevées à l'ouverture (l'import : noTick dans cours-annales.js). */
(function(){
'use strict';
const W=window,D=document;
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}};
function G(n,d){try{const v=(0,eval)(n);return v===undefined?d:v;}catch(e){return d;}}

/* ───────── 1. Le bon mot ───────── */
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const plu=s=>/[sxz]$/i.test(s)?s:/(eau|eu)$/i.test(s)?s+'x':s+'s';
const mk=(s,p)=>({s,p:p||plu(s),S:cap(s),P:cap(p||plu(s))});
const WORDS={chapitre:mk('chapitre'),cours:mk('cours'),theme:mk('thème'),item:mk('item'),tema:mk('tema'),module:mk('module'),capitulo:mk('capítulo'),capitolo:mk('capitolo','capitoli')};
/* le mot le plus courant dans chaque filière, en français */
const MOTF={kine:'cours',inf:'cours',sf:'cours',med:'item',dent:'cours',pharma:'cours',veto:'cours',psy:'chapitre',droit:'chapitre',prepa:'chapitre',eco:'chapitre',lettres:'chapitre',sciences:'chapitre',info:'chapitre',lycee:'chapitre',autre:'chapitre'};
const ESP=new Set('ES MX AR CO CL PE VE EC UY PY BO CR PA GT HN NI SV DO CU PR GQ'.split(' '));
const RXW=[[/^temas?\b/i,'tema'],[/^(?:chapitre|chap|ch)\b\.?/i,'chapitre'],[/^th[eè]me\b/i,'theme'],[/^item\b/i,'item'],[/^cours\b/i,'cours'],[/^module\b/i,'module'],[/^cap[ií]tulo\b/i,'capitulo'],[/^capitolo\b/i,'capitolo']];
let C=null,CT=0;
function used(){   /* le mot de ses propres cours : au moins 3, et plus que tous les autres */
  const n={};const see=s=>{s=String(s||'').trim();for(const [r,k] of RXW)if(r.test(s)&&/\d/.test(s)){n[k]=(n[k]||0)+1;return;}};
  const an=new Set((G('folders',[])||[]).filter(f=>f.isAnnale||f.type==='annales').map(f=>f.id));
  (G('courses',[])||[]).forEach(c=>{if(!an.has(c.folderId))see(c.name);});(G('partiels',[])||[]).forEach(p=>{if(!/^Th[èe]me \d+$/.test(p.name||''))see(p.name);});
  const L=Object.entries(n).sort((a,b)=>b[1]-a[1]);return L.length&&L[0][1]>=3?L[0][0]:'';
}
const prof=()=>LS('kp_prof','').replace(/"/g,'');
function auto(){
  const u=used();if(u)return WORDS[u];
  let c='';try{const o=JSON.parse(LS('kp_school_cc','null'));if(o&&LS('kp_school',''))c=o.c||'';}catch(e){}
  const l=LS('kp_lang','fr');
  if(ESP.has(c)||(!c&&l==='es'))return WORDS.tema;if(/^(PT|BR|AO|MZ)$/.test(c)||(!c&&l==='pt'))return WORDS.capitulo;if(c==='IT'||(!c&&l==='it'))return WORDS.capitolo;
  return WORDS[MOTF[prof()]||'chapitre'];
}
W.kcMot=function(){
  if(C&&Date.now()-CT<3000)return C;
  const v=LS('kp_mot','').trim();C=!v?auto():WORDS[v]||mk(v.toLowerCase()===v||v===v.toUpperCase()?v:v.charAt(0).toLowerCase()+v.slice(1));CT=Date.now();return C;
};
Object.assign(W.kcMot,{auto,words:WORDS,get:()=>LS('kp_mot',''),set(v){try{v?localStorage.setItem('kp_mot',String(v).trim().slice(0,20)):localStorage.removeItem('kp_mot');}catch(e){}C=null;W.kcMot.fill();},drop(){C=null;},
  /* textes fixes d'index.html : data-kcm="Un {s} par ligne", data-kcm-ph (exemple d'un champ), data-kcm-val (valeur de départ tant qu'elle n'a pas été changée) */
  fill(){const m=W.kcMot();if(F===m.s)return;F=m.s;const t=x=>x.replace(/\{([spSP])\}/g,(_,k)=>m[k]);
    D.querySelectorAll('[data-kcm]').forEach(e=>{e.textContent=t(e.dataset.kcm);});D.querySelectorAll('[data-kcm-ph]').forEach(e=>{e.placeholder=t(e.dataset.kcmPh);});
    D.querySelectorAll('[data-kcm-val]').forEach(e=>{if(!e.value||Object.values(WORDS).some(w=>w.S===e.value))e.value=m.S;});}});
let F='thème';setTimeout(()=>W.kcMot.fill(),900);
D.addEventListener('kc-prof',()=>{C=null;W.kcMot.fill();});

/* ───────── 2. Compte obligatoire pour le profil et les statistiques ───────── */
const GATED={'profil-hub':'ton profil',profil:'tes statistiques',stats:'tes statistiques',heatmap:'ta carte de maîtrise',niveau:'ton niveau'};
const signed=()=>{try{if(typeof W.socialIsLogged==='function'&&W.socialIsLogged())return true;const t=JSON.parse(localStorage.getItem('kineplus-auth')||'null');return !!(t&&(t.access_token||t.refresh_token||t.currentSession));}catch(e){return false;}};
const ready=()=>{const c=W.KINE_CONFIG||W.KC_CONFIG||G('KINE_CONFIG',null);return typeof W.socialOpenAuth==='function'&&!!(c&&c.supabaseUrl);};
let pend=null;
W.kcHasAccount=signed;
W.kcGate=function(page){
  if(!GATED[page]||signed()||!ready())return false;
  const from=D.body.dataset.screen||'home';
  setTimeout(()=>{   /* le menu ne doit pas montrer la page refusée comme ouverte */
    D.querySelectorAll('.dl-nav a[data-nav]').forEach(a=>a.classList.toggle('dl-active',a.dataset.nav===from));
    if(GATED[D.body.dataset.screen]&&typeof W.showScreen==='function')W.showScreen('home');
    ask(page);},0);
  return true;
};
function ask(page){
  if(D.querySelector('.k213-gate')||typeof W.kcDlg!=='function')return;
  const go=mode=>{pend={page,t:Date.now()};const x=D.querySelector('.k213-gate [data-x],.k213-gate .kc-dlg-x');if(x)x.click();setTimeout(()=>W.socialOpenAuth(mode),180);};
  const li=(i,t,s)=>`<li><span class="ms">${i}</span><span><b>${t}</b><small>${s}</small></span></li>`;
  W.kcDlg({title:'Crée ton compte gratuit',sub:'Il faut un compte pour voir '+GATED[page],icon:'person_add',
    body:`<ul class="k213-gl">${li('bar_chart','Tes statistiques et ton niveau','Ta réussite, ta série et ce qu’il faut retravailler')}${li('devices','Tes cours partout','Les mêmes sur ton ordinateur et ton téléphone')}${li('groups','Tes amis et ta promo','Classement, messages et cours partagés')}</ul><p class="k213-gp">Ce que tu as déjà fait sur cet appareil est gardé et rejoint ton compte.</p>`,
    foot:'<button type="button" class="btn btn-g" data-gate="login">J’ai déjà un compte</button><button type="button" class="btn btn-p" data-gate="signup">Créer mon compte</button>',
    onOpen(bg){bg.classList.add('k213-gate');bg.addEventListener('click',e=>{const b=e.target.closest('[data-gate]');if(b)go(b.dataset.gate);});}});
}
/* connecté : la page demandée s'ouvre */
D.addEventListener('kc-auth',e=>{const p=pend;if(!p||!e.detail||!e.detail.user||Date.now()-p.t>6e5)return;pend=null;
  setTimeout(()=>{if(D.querySelector('.kob-bg,.modal.open,.mdbg.open'))return;if(p.page==='niveau')return;W.showScreen(p.page);},700);});

/* ───────── 3. Coches restées dans les questions ───────── */
const TK=/[✓✔✅☑]/u,NO=/[✗✘❌☒☐]/u;
const clean=s=>{const t=String(s).replace(/^\s*[✓✔✅☑]\uFE0F?\s*|\s*[✓✔✅☑]\uFE0F?\s*$/gu,'').replace(/\s*[✓✔✅☑]\uFE0F?\s*/gu,' ').replace(/\s+([.,;:)])/g,'$1').trim();return t||s;};
W.kcTickFix=function(L){let n=0;(L||[]).forEach(q=>{if(!q)return;let c=0;const bad=s=>typeof s==='string'&&TK.test(s)&&!NO.test(s);
    if(Array.isArray(q.answers)&&q.answers.some(bad)){const T=q.answers.map((a,i)=>bad(a)?i:-1).filter(i=>i>=0);if(!(q.correct>=0)&&T.length===1)q.correct=T[0];const A=q.answers.map(a=>bad(a)?clean(a):a);if(A.some((a,i)=>a!==q.answers[i])){q.answers=A;c=1;}}
    if(bad(q.question)){const t=clean(q.question);if(t!==q.question){q.question=t;c=1;}}
    n+=c;});return n;};
setTimeout(()=>{const Q=G('questions',null);if(Q&&Q.length&&W.kcTickFix(Q)&&typeof W.saveAll==='function')W.saveAll({quiet:true});},1500);
})();
