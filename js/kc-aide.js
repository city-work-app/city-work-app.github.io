/* =========================================================
   kc-aide.js — v205 (26 déc. 2026) : page « Aide » (#screen-aide, menu de gauche, Paramètres › Aide, kcAide('avis')).
   1. À quoi sert le site, en trois étapes.
   2. Les fonctions utiles, rangées par besoin : un clic = l'explication + un bouton qui y va. Champ de recherche.
      Nouvelle fonction du site → une ligne dans F (nom, icône, ce que ça fait, étapes, bouton, action, mots en plus).
   3. « Donne ton avis » : idée, problème ou avis → report_content (kind « contact »), le responsable le lit dans « Signalements ».
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const go=id=>()=>showScreen(id),call=(f,...a)=>()=>{if(typeof window[f]==='function')window[f](...a);};
const F=[
['Commencer','rocket_launch',[
  ['Ajouter mes cours et mes questions','note_add','Tes questions viennent d’un PDF, d’un texte copié ou d’une autre appli.',['Ouvre « Importer »','Choisis ton fichier, ou colle ton texte','Vérifie les questions trouvées, puis enregistre'],'Importer',call('kcImportOpen'),'pdf anki quizlet knowt notion csv word'],
  ['Créer un cours avec l’IA','auto_awesome','Ton PDF devient des QCM, une fiche, des flashcards ou une carte mentale. C’est gratuit et sans clé.',['Choisis ce que tu veux créer','Copie la consigne dans ChatGPT, Gemini ou Claude, avec ton PDF','Colle ici la réponse : le cours est prêt'],'Ouvrir l’Atelier IA',go('atelier'),'chatgpt gemini claude resume generer qcm'],
  ['Importer une annale','history_edu','Le site lit le PDF, même scanné, et retrouve les questions et les bonnes réponses.',['Va dans Annales','Ajoute ton PDF','Lance-la comme un vrai examen'],'Ouvrir Annales',go('annales-hub'),'examen sujet corrige concours scan photo']]],
['Réviser','school',[
  ['Faire un QCM','quiz','Choisis les thèmes, le nombre de questions et le moment où tu veux être corrigé.',['Ouvre la page QCM','Clique sur un cours','Coche tes thèmes, puis « Réviser »'],'Ouvrir QCM',go('qcm-hub'),'questions test entrainement'],
  ['Réviser ce que j’oublie','psychology','La révision intelligente choisit les questions ratées ou pas revues depuis longtemps.',['Lance la révision','Réponds : tes erreurs reviennent plus souvent'],'Lancer',call('kcSmart'),'erreurs ratees espacee memoire'],
  ['Passer un examen blanc','timer','Un temps limité, une note sur 10, et le barème +1 / −0,33 si tu veux.',['Choisis tes annales ou tes matières','Règle le temps et le nombre de questions','La correction arrive à la fin'],'Ouvrir le Mode Annales',go('annales'),'concours note bareme'],
  ['Le cours à côté des questions','menu_book','Relie ton cours PDF à une annale : les passages qui répondent sont surlignés.',['Ajoute ton cours et ton annale','Le site cherche les passages','Pendant le QCM, le cours s’ouvre au bon endroit'],'Relier un cours',call('coursAnnalesOpen'),'pdf surligner passage'],
  ['Flashcards','style','Des cartes question / réponse qui reviennent juste avant que tu les oublies.',['Crée tes cartes ou importe-les','Révise un peu chaque jour'],'Ouvrir Flashcards',go('all-flashcards'),'cartes memoriser anki'],
  ['Schémas à compléter','polyline','Cache les mots d’un schéma et retrouve-les.',['Ajoute une image','Les légendes deviennent des cases à remplir'],'Ouvrir Schémas',call('kcSchemas'),'anatomie image legende'],
  ['Oral avec l’IA','mic','L’IA te pose des questions à voix haute et te donne une note.',['Choisis un cours','Autorise le micro','Réponds comme devant un jury'],'Commencer un oral',call('kcOralOpen'),'voix parler jury micro']]],
['S’organiser','event',[
  ['Planning jusqu’à l’examen','event_upcoming','Donne la date de ton partiel : le site répartit tes révisions jour par jour.',['Ajoute ton partiel et sa date','Choisis les cours à revoir','Suis le programme du jour'],'Mes partiels',go('partiels'),'date partiel calendrier plan'],
  ['Mes progrès','bar_chart','Ta réussite, ton temps et tes matières fragiles.',[],'Voir mes statistiques',go('stats'),'stats note pourcentage maitrise'],
  ['Mes données sur tous mes appareils','devices','Avec un compte, tes cours sont les mêmes sur ton ordinateur et ton téléphone.',['Crée un compte ou connecte-toi','La copie se fait toute seule'],'Synchroniser',call('kcSyncOpen'),'compte telephone sauvegarde cloud'],
  ['Retrouver quelque chose qui a disparu','history','Le site garde des copies automatiques de tes cours, de tes cartes et de tes flashcards.',['Ouvre les sauvegardes','Choisis une date','Récupère ce qui manque'],'Voir les sauvegardes',call('kcSafeOpen'),'perdu supprime restaurer efface']]],
['Avec les autres','group',[
  ['Amis, messages et classement','groups','Ajoute tes amis, écris-leur, envoie-leur un cours et compare tes XP.',['Crée ton profil','Cherche le pseudo d’un ami','Clique sur « Écrire » ou « Envoyer »'],'Ouvrir Amis',go('social'),'ami message chat envoyer partager'],
  ['Partager un cours par lien','link','Un lien suffit : la personne l’ouvre, même sans compte.',['Choisis ce que tu partages','Copie le lien et envoie-le'],'Créer un lien',call('kcLienShare'),'lien partage whatsapp'],
  ['Ma ville','location_city','Tes révisions rapportent de quoi construire ta ville.',['Réponds à des questions pour gagner des pièces','Construis, puis promène-toi avec la touche J'],'Ouvrir Ma ville',go('city'),'jeu batiment pieces']]],
['À mon goût','palette',[
  ['Couleurs et fond d’écran','palette','Le thème, la couleur, la police, la taille du texte et ta photo de fond.',[],'Affichage du site',call('kcSettings','look'),'theme sombre nuit clair police taille'],
  ['Mon accueil et mes menus','dashboard_customize','Choisis un modèle tout prêt, puis montre ou cache ce que tu veux.',[],'Personnaliser',call('kcLayoutOpen','easy'),'mise en page raccourcis cadre barre'],
  ['Mode simple','filter_center_focus','Moins de boutons à l’écran. Les autres restent dans « Plus d’outils ».',['Sur ordinateur : l’interrupteur en bas du menu de gauche','Sur téléphone : dans « Plus d’outils », en haut'],'Changer',()=>{if(window.kcSimple)window.kcSimple.set(!window.kcSimple.on(),1);},'complet boutons caches essentiel'],
  ['Mon personnage','pets','Son espèce, sa tenue, son chapeau et ses accessoires.',[],'Mon profil',go('profil-hub'),'avatar animal tenue'],
  ['Raccourcis clavier','keyboard','Réponds et navigue sans la souris. Chaque touche se change.',[],'Voir les touches',call('kcKeysOpen'),'touche clavier']]]
];
const KIND={idee:['Une idée','lightbulb','Qu’est-ce qui te serait utile ?','Par exemple : pouvoir imprimer mes flashcards.','other','Idée'],
  bug:['Un problème','bug_report','Que s’est-il passé ?','Par exemple : je clique sur « Réviser » et rien ne s’ouvre.','wrong','Problème'],
  avis:['Mon avis','star','Qu’est-ce que tu penses du site ?','Ce que tu aimes, ce que tu n’aimes pas.','other','Avis']};
let K='idee',Q='',STAR=0;
function item(f,i,j){return `<details class="kad-i" data-k="${esc(norm(f[0]+' '+f[2]+' '+f[3].join(' ')+' '+f[6]))}"><summary><span class="kad-ic"><span class="ms">${f[1]}</span></span><span class="kad-n"><b>${f[0]}</b><small>${f[2]}</small></span><span class="ms kad-ch">expand_more</span></summary>
  <div class="kad-in"><div>${f[3].length?`<ol>${f[3].map(x=>`<li>${x}</li>`).join('')}</ol>`:''}<button type="button" class="btn btn-p btn-sm" data-go="${i}.${j}">${f[4]}<span class="ms">arrow_forward</span></button></div></div></details>`;}
function form(){
  return `<div class="kad-seg" role="radiogroup" aria-label="Type de message">${Object.keys(KIND).map(x=>`<button type="button" role="radio" aria-checked="${x===K}" class="${x===K?'on':''}" data-kind="${x}"><span class="ms">${KIND[x][1]}</span>${KIND[x][0]}</button>`).join('')}</div><div class="kad-fb">${body()}</div>`;
}
function body(){
  const k=KIND[K];
  return `${K==='avis'?`<div class="kad-st" role="group" aria-label="Note">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" class="${n<=STAR?'on':''}" aria-label="${n} sur 5" aria-pressed="${n===STAR}"><span class="ms">star</span></button>`).join('')}</div>`:''}
    <label class="kad-f"><span>${k[2]}</span><textarea name="t" rows="4" maxlength="1600" placeholder="${k[3]}" ${K==='avis'?'':'required'}></textarea></label>
    ${K==='bug'?'<label class="kad-ck"><input type="checkbox" name="dev" checked><span>Joindre le nom de mon navigateur et la taille de mon écran, pour comprendre le problème</span></label>':''}
    <label class="kad-f"><span>Ton e-mail, si tu veux une réponse <small>(facultatif)</small></span><input name="mail" type="email" maxlength="200" autocomplete="email" placeholder="toi@exemple.fr"></label>
    <p class="kad-er" role="alert" hidden></p><button type="submit" class="btn btn-p"><span class="ms">send</span>Envoyer</button>`;
}
function draw(){
  const w=$('kad');if(!w)return;Q='';
  w.innerHTML=`<div class="hub-header kc-pagehead k176-h"><button class="hub-back" type="button" data-back aria-label="Retour"><span class="ms">arrow_back</span></button>
      <div class="k176-ht"><p class="hub-kicker">Aide</p><h1 class="hub-title">Comment ça marche ?</h1></div>
      <button type="button" class="btn btn-g" data-tour><span class="ms">explore</span>Visite guidée</button></div>
    <section class="kad-what"><p>City Work t’aide à réviser tes cours, quelles que soient tes études. Tu mets tes cours et tes annales, le site en fait des questions, et il te fait revoir ce que tu oublies. C’est gratuit.</p>
      <ol><li><span class="ms">note_add</span><b>Ajoute</b><small>Un PDF, une annale ou tes notes</small></li><li><span class="ms">quiz</span><b>Révise</b><small>QCM, flashcards, examen blanc, oral</small></li><li><span class="ms">trending_up</span><b>Progresse</b><small>Le site te dit quoi revoir, et quand</small></li></ol></section>
    <label class="kad-s"><span class="ms">search</span><input type="search" placeholder="Que veux-tu faire ?" aria-label="Chercher dans l’aide" autocomplete="off"></label>
    <div class="kad-l">${F.map((g,i)=>`<section class="kad-g"><h2>${g[0]}</h2><div class="kad-gi">${g[2].map((f,j)=>item(f,i,j)).join('')}</div></section>`).join('')}</div>
    <p class="kad-0" hidden>Rien trouvé avec ce mot. Pose ta question juste en dessous.</p>
    <section class="kad-av" id="kad-av"><div class="kad-avh"><h2>Donne ton avis sur le site</h2><p>Une idée, un problème, ce que tu en penses : le responsable du site lit chaque message.</p></div><form class="kad-form">${form()}</form></section>`;
}
function find(){
  const W=norm(Q).split(' ').filter(Boolean);let n=0;
  D.querySelectorAll('#kad .kad-g').forEach(g=>{let m=0;g.querySelectorAll('.kad-i').forEach(d=>{const ok=W.every(w=>d.dataset.k.includes(w));d.hidden=!ok;if(ok)m++;else d.open=false;});g.hidden=!m;n+=m;});
  D.querySelector('#kad .kad-0').hidden=n>0;
}
async function send(f){
  const b=f.querySelector('[type=submit]'),er=f.querySelector('.kad-er'),k=KIND[K],t=f.t.value.trim();er.hidden=true;
  if(!t&&!(K==='avis'&&STAR)){er.textContent=K==='avis'?'Choisis une note ou écris un mot.':'Écris ton message.';er.hidden=false;f.t.focus();return;}
  b.disabled=true;
  try{
    if(!window.kcLegalKit)throw new Error('Pas de connexion au serveur.');
    const dev=K==='bug'&&f.dev&&f.dev.checked?`\n— ${innerWidth} × ${innerHeight} · ${navigator.userAgent}`.slice(0,300):'';
    await window.kcLegalKit.rpc('report_content',{p_kind:'contact',p_target:null,p_reason:k[4],p_details:(`[${k[5]}${K==='avis'&&STAR?' '+STAR+'/5':''}] `+t+dev).slice(0,2000),p_contact:f.mail.value.trim()});
    const m=f.mail.value.trim();STAR=0;
    f.innerHTML=`<div class="kad-ok"><span class="ms">check_circle</span><b>Merci, c’est envoyé</b><p>${m?'Tu auras une réponse sur ton e-mail.':'Ton message aide à améliorer le site.'}</p><button type="button" class="btn btn-g" data-again>Écrire un autre message</button></div>`;
  }catch(x){er.textContent=x.message||'Le message n’est pas parti. Réessaie.';er.hidden=false;b.disabled=false;}
}
D.addEventListener('click',e=>{
  if(!e.target.closest||!e.target.closest('#kad'))return;const t=s=>e.target.closest(s);let b;
  if(t('[data-back]')){if(typeof navBack==='function')navBack();else showScreen('home');}
  else if(t('[data-tour]')){if(window.kcTour)window.kcTour();}
  else if(b=t('[data-go]')){const [i,j]=b.dataset.go.split('.');F[i][2][j][5]();}
  else if(b=t('[data-kind]')){const f=b.closest('form'),v=f.t.value,m=f.mail.value;K=b.dataset.kind;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b);});f.querySelector('.kad-fb').innerHTML=body();f.t.value=v;f.mail.value=m;}
  else if(b=t('[data-star]')){STAR=+b.dataset.star;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',+x.dataset.star<=STAR);x.setAttribute('aria-pressed',+x.dataset.star===STAR);});}
  else if(t('[data-again]'))t('form').innerHTML=form();
});
D.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('.kad-s')){Q=e.target.value;find();}});
D.addEventListener('submit',e=>{if(e.target.matches&&e.target.matches('.kad-form')){e.preventDefault();send(e.target);}});
/* un seul panneau ouvert par groupe : la page reste courte */
D.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('.kad-i')&&d.open)d.parentNode.querySelectorAll('.kad-i[open]').forEach(x=>{if(x!==d)x.open=false;});},true);
window.kcAide=function(to){showScreen('aide');if(to){if(KIND[to])K=to;const f=D.querySelector('.kad-form');if(f)f.innerHTML=form();setTimeout(()=>{const s=$('kad-av');if(s)s.scrollIntoView({block:'start',behavior:'smooth'});},120);}};
function hook(){const o=window.showScreen;if(typeof o!=='function'){setTimeout(hook,200);return;}if(o._kad)return;
  const w=function(id){if(id==='aide')draw();return o.apply(this,arguments);};Object.keys(o).forEach(k=>{try{w[k]=o[k];}catch(e){}});w._kad=true;window.showScreen=w;}
hook();
})();
