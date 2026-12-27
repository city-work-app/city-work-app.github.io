/* kc-mes-donnees.js — v217 (27 déc. 2026) : Paramètres › Mes données, refait en une seule page.
   En haut l'état (dans le compte ou seulement sur cet appareil), puis des rubriques : Sauvegarder, Réviser sans internet,
   Faire venir des cours, Confidentialité, Responsable (compte du responsable seulement), Effacer. Une ligne = une action.
   Les autres fichiers remplissent leur partie : #khl-card (kc-hors-ligne.js), #klg-acc et #klg-own (kc-legal.js, kcLegalKit.card()).
   window.kcDataPaint() : redessine l'état (appelé à l'ouverture de l'onglet et par kc-sync.js, événement « kc-sync »). */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id);
const G=n=>{try{return (0,eval)(n);}catch(e){return null;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=n=>Number(n||0).toLocaleString('fr-FR');
const size=b=>b>=1073741824?(b/1073741824).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Go':b>=1048576?Math.round(b/1048576).toLocaleString('fr-FR')+' Mo':Math.max(1,Math.round(b/1024))+' Ko';
const row=(ic,t,d,a,c)=>`<li class="kmd-r${c?' '+c:''}"><span class="ms" aria-hidden="true">${ic}</span><span class="kmd-t"><b>${t}</b><small>${d}</small></span>${a}</li>`;
const btn=(t,a,c)=>`<button type="button" class="btn ${c||'btn-g'} btn-sm" data-kmd="${a}">${t}</button>`;
const sec=(id,t,d,body)=>`<section class="kmd-s" id="${id}"><h3>${t}</h3><p>${d}</p>${body}</section>`;
const ACT={
  sync:()=>W.kcSyncOpen&&W.kcSyncOpen(),login:()=>W.socialOpenAuth&&W.socialOpenAuth('login'),
  safe:()=>W.kcSafeOpen&&W.kcSafeOpen(),exp:()=>W.exportData&&W.exportData(),imp:()=>{const i=$('kmd-file');i.value='';i.click();},
  app:()=>W.kcImportOpen&&W.kcImportOpen(),notion:()=>W.openModal&&W.openModal('modal-notion'),
  stats:()=>W.resetStats&&W.resetStats(),all:()=>W.clearAll&&W.clearAll(),del:()=>W.kcDeleteAccount&&W.kcDeleteAccount()
};
function build(){
  const p=$('mg-panel-settings');if(!p||$('kmd'))return;
  const c=D.createElement('div');c.className='settings-card';c.id='kmd';c.dataset.st='data';
  c.innerHTML=`<div class="kmd-top" id="kmd-top" aria-live="polite"></div>
    ${sec('kmd-save','Sauvegarder','Pour ne jamais perdre tes cours',`<ul>
      ${row('history','Copies automatiques','<span id="kmd-last">Une copie par jour, et avant chaque gros changement</span>',btn('Retrouver quelque chose','safe'))}
      ${row('download','Télécharger une copie complète','Tout dans un seul fichier : cours, PDF, flashcards, cartes mentales, ville, statistiques et réglages',btn('Télécharger','exp'))}
      ${row('settings_backup_restore','Remettre une copie','Choisis le fichier téléchargé avant. Il remplace ce qu’il y a sur cet appareil',btn('Choisir le fichier','imp'))}
    </ul><input type="file" id="kmd-file" accept=".json" hidden aria-label="Fichier de sauvegarde">`)}
    ${sec('khl-card','Réviser sans internet','Dans le train ou en amphi : les cours gardés ici s’ouvrent sans connexion, sur cet appareil','<div class="khl-body"></div>')}
    ${sec('kmd-in','Faire venir des cours','Depuis une autre appli',`<ul>
      ${row('upload_file','Importer d’une autre appli','Anki, Quizlet, Knowt, Notion, Excel, Kahoot, Moodle, Wooclap et d’autres',btn('Importer','app'))}
      ${row('sync','Relier Notion','Tes pages Notion arrivent dans tes cours',btn('Relier','notion'))}
    </ul>`)}
    ${sec('klg-acc','Confidentialité','Ce qui est enregistré sur toi, et tes droits','<div class="kmd-legal"></div>')}
    <section class="kmd-s" id="klg-own" hidden></section>
    ${sec('kmd-del','Effacer','On te demande toujours confirmation avant',`<ul>
      ${row('restart_alt','Remettre les statistiques à zéro','Efface la série de jours, les sessions et le compteur du jour. Tes cours restent',btn('Remettre à zéro','stats'),'kmd-w')}
      ${row('delete_sweep','Supprimer tous mes cours','Efface les matières, les cours, les questions et ta progression. Ton compte reste',btn('Tout supprimer','all','btn-g kmd-red'),'kmd-w')}
      ${row('person_remove','Supprimer mon compte','Efface ton compte et tout ce qu’il contient, sur tous tes appareils',btn('Supprimer','del','btn-g kmd-red'),'kmd-w')}
    </ul>`)}`;
  c.addEventListener('click',e=>{const b=e.target.closest('[data-kmd]');if(b&&ACT[b.dataset.kmd])ACT[b.dataset.kmd]();});
  $('mg-panel-settings').append(c);
  $('kmd-file').addEventListener('change',e=>{if(typeof importData==='function')importData(e.target);});
  if(W.kcLegalKit&&W.kcLegalKit.card)W.kcLegalKit.card();
  if(W._kcOff&&W._kcOff.build)W._kcOff.build();
  paint();
}
let U=null;   /* place utilisée, dernière mesure */
function paint(){
  const t=$('kmd-top');if(!t)return;
  const S=W._kcSync,me=W.kcSbUser&&W.kcSbUser(),st=S&&S.status?S.status().s:'off',late=S?Object.keys(S.DIRTY||{}).length:0;
  const bad=st==='err'||st==='setup',busy=st==='busy',ok=!!me&&!bad;
  const T=!me?['cloud_off','Tes données sont seulement sur cet appareil','Avec un compte, tu les retrouves sur ton téléphone et tes autres ordinateurs, et tu ne peux plus les perdre',btn('Me connecter','login','btn-p')]
    :bad?['sync_problem','Tes derniers changements ne sont pas encore dans ton compte',S&&S.label?S.label():'Réessaie quand ta connexion est revenue',btn('Réessayer','sync','btn-p')]
    :['cloud_done','Tes données sont en sécurité dans ton compte',busy?'Mise à jour en cours…':late?(S.label?S.label():'Envoi dans quelques secondes'):(S&&S.label?S.label():'À jour')+'. Les mêmes sur tous tes appareils',btn('Mes appareils','sync')];
  const nC=(G('courses')||[]).filter(c=>c&&!c.demo).length,nQ=(G('questions')||[]).length;
  const nF=(G('flashcards')||[]).length;
  const fig=(n,l)=>`<div><b>${n}</b><span>${l}</span></div>`;
  t.innerHTML=`<div class="kmd-st${ok?'':' kmd-no'}"><span class="ms${busy?' ksy-spin':''}" aria-hidden="true">${busy?'sync':T[0]}</span><span class="kmd-t"><b>${T[1]}</b><small>${esc(T[2])}</small></span>${T[3]}</div>
    <div class="kmd-f">${fig(nf(nC),'cours')}${fig(nf(nQ),nQ>1?'questions':'question')}${nF?fig(nf(nF),nF>1?'flashcards':'flashcard'):''}${U?fig(size(U.u),'sur cet appareil'+(U.f?', '+size(U.f)+' libres':'')):''}</div>`;
}
function measure(){
  if(W.KStore&&KStore.usage)KStore.usage().then(u=>{const own=(u.ls+u.big)*2;U={u:KStore.ok&&u.usage>own?u.usage:own,f:u.quota?Math.max(0,u.quota-u.usage):0};paint();}).catch(()=>{});
  if(W.kcSafe&&W.kcSafe.list)W.kcSafe.list().then(L=>{const e=$('kmd-last');if(!e)return;const n=L.length;
    e.textContent=n?`${n>1?n+' copies gardées':'1 copie gardée'}. Dernière : ${new Date(L[0].at).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}`:(G('courses')||[]).some(c=>c&&!c.demo)?'Une copie par jour, et avant chaque gros changement':'La première se fera quand tu auras un cours à toi';}).catch(()=>{});
}
W.kcDataPaint=()=>{build();paint();measure();};
W.kcStorageLine=()=>{if($('kmd')&&$('kmd').offsetParent)W.kcDataPaint();};   /* ancien nom, encore appelé par kc-polish.js */
D.addEventListener('kc-sync',()=>{if($('kmd')&&$('kmd').offsetParent)paint();});
D.addEventListener('kc-auth',()=>setTimeout(()=>{if($('kmd')&&$('kmd').offsetParent)paint();},50));
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',build);else build();
})();
