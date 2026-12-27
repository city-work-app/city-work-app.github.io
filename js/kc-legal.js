/* ═════ v176 (22 déc. 2026) : règles sur les données, conditions d'utilisation, « Signaler », « Supprimer mon compte » ═════
   - KC_LEGAL : textes (confidentialité, conditions, mentions légales). Un seul endroit : la fenêtre du site ET la page legal.html s'en servent.
   - kcLegal(onglet) : 'priv' | 'cgu' | 'ment'.   - kcReport({kind,target,title}) : kind = course | user | message | contact.
     N'importe quel bouton data-kcrep="kind|id|titre" l'ouvre (Drive, aperçu d'un cours, profil, messages).
   - kcDeleteAccount() : efface les fichiers du compte puis appelle delete_my_account().
   - Carte « Confidentialité et compte » dans Paramètres → Mes données ; liste des signalements pour le responsable.
   Serveur : supabase/confidentialite.sql (à lancer une fois). Sans lui, les boutons disent que ce n'est pas encore activé. */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAJ='26 décembre 2026';
const L=window.KC_LEGAL={maj:MAJ,docs:{
priv:{t:'Confidentialité',ic:'shield_person',h:`
<p class="klg-lead">En bref : pas de publicité, pas de pisteur, tes données ne sont jamais vendues. Sans compte, tes cours restent sur ton appareil. Avec un compte, ils sont aussi copiés dans ton espace privé pour que tu les retrouves partout. Tu peux tout effacer toi-même, quand tu veux.</p>
<h3>Qui s’occupe de tes données ?</h3>
<p>City Work est un site gratuit, tenu par une seule personne, sans société derrière. C’est elle qui est responsable de tes données. Pour lui écrire : bouton <a href="#" data-kl="contact">Nous contacter</a>.</p>
<h3>Ce qui est enregistré</h3>
<table><thead><tr><th>Quoi</th><th>Pourquoi</th><th>Qui le voit</th></tr></thead><tbody>
<tr><td><b>Sans compte</b> : cours, questions, PDF, réglages, résultats</td><td>Faire marcher le site</td><td>Toi seulement : tout reste dans ton navigateur</td></tr>
<tr><td><b>Compte</b> : e-mail, mot de passe (chiffré, illisible)</td><td>Te connecter, retrouver ton mot de passe</td><td>Personne d’autre</td></tr>
<tr><td><b>Profil</b> : pseudo, prénom, promo, école, filière, personnage</td><td>Amis et classement</td><td>Les autres utilisateurs connectés</td></tr>
<tr><td><b>Activité</b> : XP, niveau, nombre de questions, temps de révision de la semaine</td><td>Classement</td><td>Les autres utilisateurs connectés</td></tr>
<tr><td><b>Copie de tes données</b> : cours, questions, PDF, réglages, statistiques</td><td>Les mêmes données sur tous tes appareils</td><td>Toi seulement</td></tr>
<tr><td><b>Cours partagés</b></td><td>Tu as choisi de les partager</td><td>Tes amis, ou tout le monde si tu choisis « Public »</td></tr>
<tr><td><b>Liens partagés</b> : le contenu du lien, ton pseudo, le nombre d’ouvertures</td><td>Envoyer un QCM, un cours ou une carte à quelqu’un</td><td>Toute personne qui a le lien, jusqu’à sa date de fin ou jusqu’à ce que tu le coupes</td></tr>
<tr><td><b>Notes d’un lien</b> : pseudo choisi et résultat</td><td>Le classement du lien, si tu choisis d’y mettre ta note</td><td>Toute personne qui a le lien</td></tr>
<tr><td><b>Grand chantier</b> : pseudo et nombre de bonnes réponses</td><td>Construire le monument à plusieurs</td><td>Les membres du chantier</td></tr>
<tr><td><b>Annale de la promo</b> : les questions d’examen que tu notes et la réponse que tu penses juste</td><td>Reconstituer l’examen à plusieurs</td><td>Les comptes qui ont la même école et la même filière que toi, promos suivantes comprises. Ton nom n’est jamais montré</td></tr>
<tr><td><b>Messages privés</b></td><td>Discuter avec tes amis</td><td>Toi et ton ami. Le responsable du site ne lit un message que si la personne qui l’a reçu le signale</td></tr>
<tr><td><b>Compteur anonyme</b> : nombre de visites, pages ouvertes, pannes</td><td>Savoir si le site sert et le réparer</td><td>Le responsable du site, qui peut partager les totaux</td></tr>
<tr><td><b>Signalements</b></td><td>Retirer un contenu qui pose problème</td><td>Le responsable du site</td></tr></tbody></table>
<p>L’école, la promo et le prénom sont facultatifs. Tu peux les laisser vides.</p>
<h3>Pourquoi c’est permis</h3>
<p>Le compte, la synchronisation, les amis et les messages : c’est le service que tu as demandé (contrat). Les signalements, la sécurité et le compteur anonyme : c’est notre intérêt légitime à garder le site sain. Le reste (partager un cours, utiliser une IA, Spotify…) : c’est ton choix, à chaque fois.</p>
<h3>Où sont les données ?</h3>
<ul><li><b>Supabase</b> : comptes, amis, messages, cours partagés et copie de tes données. Les serveurs sont en Irlande (Union européenne).</li>
<li><b>GitHub Pages</b> (États-Unis) : affiche les pages du site. Comme tout hébergeur, il voit ton adresse IP.</li></ul>
<h3>Services extérieurs</h3>
<p>Certaines fonctions passent par un autre service. Il reçoit alors ton adresse IP et seulement ce qu’il faut pour te répondre :</p>
<ul><li><b>Affichage du site</b> : polices de Google Fonts, petits programmes de jsDelivr, cdnjs et Hugging Face.</li>
<li><b>Expliquer, cours et cartes créés par l’IA</b> : Google Gemini ou Groq (avec ta clé), Pollinations (sans clé). Ils reçoivent le passage ou l’image que tu envoies.</li>
<li><b>Vérifier les passages avec Gemini</b>, si tu l’actives à côté d’un QCM : le texte du cours et les questions sont envoyés à Google Gemini avec ta clé. Sans cette option, la recherche se fait dans ton navigateur.</li>
<li><b>Mode audio avec la voix Google</b>, si tu as mis ta clé gratuite : le texte lu (questions, cartes, fiches) est envoyé à Google Gemini pour être dit à voix haute. Avec la voix HD ou celle de l’appareil, rien n’est envoyé.</li>
<li><b>Commande à la voix</b>, si tu l’allumes : le site écoute tant que la barre du micro est affichée. Ta voix est écrite par ton navigateur (Chrome et Edge l’envoient à leur service), par Groq ou Google Gemini si tu as mis ta clé, sinon dans ton appareil. City Work ne garde aucun enregistrement.</li>
<li><b>Oral avec l’IA</b>, si tu le lances : ta voix est envoyée à Google Gemini (ou à Groq) pendant la séance, avec le cours choisi, pour te répondre. City Work ne garde aucun enregistrement : seulement la note et le bilan, dans tes données.</li>
<li><b>Schémas</b>, si tu demandes à l’IA : l’image du schéma est envoyée à Google Gemini. Sans clé, les mots sont lus dans ton navigateur.</li>
<li><b>Photos d’examen ou de copie, exercices de « S’exercer »</b>, si tu demandes à l’IA : la photo ou le texte est envoyé à Google Gemini ou à Groq. Cache ton nom sur la photo si tu ne veux pas l’envoyer. Un QCM imprimé par le site est corrigé dans ton navigateur, sans envoi.</li>
<li><b>Traduire</b> : Google Traduction, MyMemory. Ils reçoivent le texte à traduire. Quand tu as choisi une langue dans un QCM, les questions suivantes sont envoyées un peu à l’avance : la traduction s’affiche tout de suite.</li>
<li><b>Musique et vidéos</b>, si tu les ouvres : Spotify, YouTube, Deezer, Apple Music, SoundCloud. Ils peuvent poser leurs propres cookies.</li>
<li><b>Météo, définitions, Notion</b>, si tu t’en sers : Open-Meteo, Wikipédia, Notion.</li></ul>
<p>Certains de ces services sont hors de l’Union européenne, surtout aux États-Unis.</p>
<h3>Cookies</h3>
<p>Il n’y a ni publicité, ni cookie de suivi, ni pisteur. Le site garde seulement dans ton navigateur ce qu’il lui faut pour marcher (tes cours, tes réglages, ta connexion). C’est pour ça qu’il n’y a pas de bandeau de cookies.</p>
<h3 id="compteur">Compteur anonyme</h3>
<p>Pour savoir si le site sert et quand il tombe en panne, on additionne des nombres : combien de visites aujourd’hui, quelle filière, quel type d’appareil, d’où vient la visite (Google, Instagram…), quelles pages sont ouvertes, à quelle étape on s’arrête, en combien de temps le site s’affiche. Exemple : « le 22 décembre, 14 visites sur téléphone ». Rien ne permet de savoir qui a fait quoi : aucun identifiant, ni ton nom, ni ton adresse IP, ni tes cours ne sont enregistrés avec ces nombres.</p>
<p>Quand le site plante, il envoie le message d’erreur, l’endroit du programme, la page ouverte et le nom du navigateur. Les messages d’erreur sont effacés au bout de 90 jours. Ton navigateur garde une petite note (dates et étapes déjà comptées) pour ne pas te compter deux fois : elle ne quitte pas ton appareil.</p>
<p>Tu ne veux pas être compté ? Coupe-le dans Paramètres → Mes données → Confidentialité et compte. Si ton navigateur demande « Ne pas me pister », c’est déjà coupé.</p>
<h3>Combien de temps ?</h3>
<p>Tant que ton compte existe. Quand tu le supprimes, tout est effacé tout de suite de la base : profil, amis, messages, cours et liens partagés, participation au chantier, questions notées dans les annales de la promo, copie de tes données. Une copie technique de l’hébergeur peut rester quelques jours de plus. Un signalement traité est gardé un an au plus.</p>
<h3>Tes droits</h3>
<p>Tu peux voir, corriger, récupérer ou effacer tes données, et t’opposer à leur utilisation :</p>
<ul><li><b>Récupérer</b> : Paramètres → Mes données → Exporter.</li><li><b>Corriger</b> : Amis → modifier mon profil.</li>
<li><b>Effacer</b> : Paramètres → Mes données → <a href="#" data-kl="del">Supprimer mon compte</a>.</li><li><b>Autre demande</b> : <a href="#" data-kl="contact">Nous contacter</a>. Réponse en un mois au plus.</li></ul>
<p>Si la réponse ne te convient pas, tu peux écrire à la <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">CNIL</a> (en Espagne : <a href="https://www.aepd.es" target="_blank" rel="noopener">AEPD</a>).</p>
<h3>Âge</h3><p>Pour créer un compte, il faut avoir 15 ans ou plus, ou l’accord d’un parent.</p>`},
cgu:{t:'Conditions d’utilisation',ic:'gavel',h:`
<p class="klg-lead">En bref : partage seulement ce que tu as le droit de partager, respecte les autres, et ne mets jamais le nom d’un vrai patient.</p>
<h3>1. Le service</h3><p>City Work est un site gratuit pour réviser. Il est fourni tel quel : il peut avoir des erreurs ou être en panne. Garde une copie de tes cours importants (Paramètres → Mes données → Exporter).</p>
<h3>2. Ton compte</h3><p>Il faut avoir 15 ans ou plus, ou l’accord d’un parent. Garde ton mot de passe pour toi. Un seul compte par personne, sans se faire passer pour quelqu’un d’autre.</p>
<h3>3. Ce que tu partages</h3>
<p>Le cours d’un prof, un livre, un article ou une annale appartiennent à la personne qui les a écrits. Les avoir reçus ne donne pas le droit de les publier.</p>
<ul><li><b>Tu peux partager</b> : tes propres notes, tes questions, tes fiches et tes flashcards écrites avec tes mots, ou un document dont l’auteur est d’accord.</li>
<li><b>Tu ne peux pas partager</b> : le PDF ou le texte recopié d’un prof, d’un livre ou d’une école sans son accord.</li></ul>
<p><b>Annale de la promo</b> : note de mémoire, avec tes mots, les questions d’un examen déjà passé. N’y mets jamais la photo ou le texte recopié du sujet, ni une question d’un examen que d’autres n’ont pas encore passé.</p>
<p>Ce que tu partages reste à toi. Tu nous permets seulement de l’afficher aux personnes que tu as choisies, tant que tu le laisses en ligne. Tu es responsable de ce que tu publies.</p>
<h3>4. Patients</h3><p>N’écris jamais le nom, la photo ou un détail qui permet de reconnaître un vrai patient : ni dans un cours, ni dans un message, ni dans une question à l’IA. Le secret professionnel vaut aussi pour les étudiants.</p>
<h3>5. Interdit</h3><p>Insultes, harcèlement, haine, contenu sexuel, publicité, arnaque, données privées de quelqu’un, tentative de piratage, triche pour le classement.</p>
<h3>6. Signaler un contenu</h3>
<p>Chaque cours public, lien partagé, profil et message reçu a un bouton <span class="ms" style="font-size:16px;vertical-align:-3px">flag</span> « Signaler ». Tu es l’auteur d’un document publié ici sans ton accord ? Tu n’as pas besoin de compte : utilise ce bouton dans le Drive commun, ou <a href="#" data-kl="copy">écris-nous ici</a>.</p>
<p>Un cours signalé par trois comptes différents est caché tout de suite, le temps d’une vérification. Si le signalement est juste, il est retiré. Sinon il revient. Une annale de la promo est cachée dès que deux comptes demandent son retrait. Si ton cours a été retiré et que tu n’es pas d’accord, <a href="#" data-kl="contact">dis-le-nous</a>.</p>
<h3>7. Si les règles ne sont pas respectées</h3><p>Le contenu peut être retiré, et le compte fermé si c’est grave ou répété.</p>
<h3>8. Santé et IA</h3><p>Le site sert à réviser. Ce n’est pas un avis médical : ne t’en sers pas pour soigner quelqu’un. Les réponses des IA et les traductions peuvent être fausses. En cas de doute, ton cours et tes profs font foi.</p>
<h3>9. Changements</h3><p>Ces règles peuvent évoluer. La date en haut de la page change, et un changement important est annoncé sur le site. Le droit français s’applique, avec les protections du pays où tu habites.</p>`},
ment:{t:'Mentions légales',ic:'info',h:`
<h3>Éditeur</h3><p>City Work est édité à titre personnel et non commercial par un particulier. Comme la loi le permet aux particuliers (loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique), seul l’hébergeur est indiqué ici.</p>
<p>Pour écrire au responsable : <a href="#" data-kl="contact">Nous contacter</a>.</p>
<h3>Hébergement du site</h3><p>GitHub, Inc. (GitHub Pages)<br>88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis<br><a href="https://support.github.com" target="_blank" rel="noopener">support.github.com</a></p>
<h3>Hébergement des comptes et des données</h3><p>Supabase (<a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>), serveurs en Irlande, Union européenne.</p>
<h3>Listes d’écoles</h3><p>Écoles françaises : Onisep, licence ODbL. Lycées : ministère de l’Éducation nationale, Licence Ouverte. Universités du monde : Hipo « University Domains List », licence MIT, et Wikidata, licence CC0. Ces listes sont dans le site : ce que tu tapes dans le champ « École » n’est envoyé nulle part, sauf si tu demandes l’ajout d’une école.</p>
<h3>Droits d’auteur</h3><p>Les cours partagés appartiennent à leurs auteurs. Un document publié sans accord ? <a href="#" data-kl="copy">Demander son retrait</a>.</p>
<p>Spotify, YouTube, Deezer, Apple Music, Google, Groq, Notion, Knowt, Quizlet et Anki sont des marques de leurs propriétaires. City Work n’est pas lié à eux.</p>`}}};

/* ── la fenêtre ── */
function box(id,cls,html){let b=$(id);if(b)b.remove();b=D.createElement('div');b.id=id;b.className='klg-bg';b.innerHTML=`<div class="klg-w ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  D.body.appendChild(b);b.addEventListener('pointerdown',e=>{if(e.target===b)b._dn=1;else b._dn=0;});b.addEventListener('click',e=>{if((e.target===b&&b._dn)||e.target.closest('[data-klx]'))shut(b);});
  requestAnimationFrame(()=>b.classList.add('on'));const f=b.querySelector('[autofocus]');if(f&&matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus(),60);return b;}
function shut(b){if(!b)return;b.classList.remove('on');setTimeout(()=>b.remove(),160);}
D.addEventListener('keydown',e=>{if(e.key!=='Escape'||D.querySelector('.kai-dlg-bg'))return;const A=D.querySelectorAll('.klg-bg');if(!A.length)return;e.preventDefault();e.stopImmediatePropagation();shut(A[A.length-1]);},true);
const X='<button type="button" class="klg-x" data-klx aria-label="Fermer"><span class="ms">close</span></button>';
const tabs=t=>Object.entries(L.docs).map(([k,d])=>`<button type="button" role="tab" class="${k===t?'on':''}" data-klt="${k}" aria-selected="${k===t}">${d.t}</button>`).join('');
const docHTML=t=>`<p class="klg-maj">Mis à jour le ${MAJ}</p>${L.docs[t].h}`;
window.kcLegal=function(t){
  t=L.docs[t]?t:'priv';
  const b=box('klg-doc','klg-docw',`<div class="klg-h"><div class="klg-tabs" role="tablist">${tabs(t)}</div>${X}</div><div class="klg-body klg-text">${docHTML(t)}</div>`);
  b.addEventListener('click',e=>{const k=e.target.closest('[data-klt]');if(!k)return;b.querySelector('.klg-tabs').innerHTML=tabs(k.dataset.klt);const y=b.querySelector('.klg-body');y.innerHTML=docHTML(k.dataset.klt);y.scrollTop=0;});
};
/* liens dans les textes (fenêtre et page legal.html) */
D.addEventListener('click',e=>{const a=e.target.closest('[data-kl]');if(!a)return;e.preventDefault();const k=a.dataset.kl;
  if(k==='contact')kcReport({kind:'contact'});else if(k==='copy')kcReport({kind:'contact',reason:'copyright'});else if(k==='del'){if(window.kcSettings)window.kcDeleteAccount();else location.href='./#compte';}else window.kcLegal(k);});
D.addEventListener('click',e=>{const a=e.target.closest('[data-kcrep]');if(!a)return;e.preventDefault();e.stopPropagation();const [kind,target,...t]=a.dataset.kcrep.split('|');kcReport({kind,target,title:t.join('|')});},true);

/* ── serveur ── */
const said=(m,k)=>{if(typeof showNotif==='function')showNotif(m,k||'ok');};
async function client(){
  if(window.kcSb&&kcSb())return kcSb();
  if(typeof socialInit==='function'){await socialInit();if(kcSb())return kcSb();}
  const c=window.KINE_CONFIG;if(!c||!c.supabaseUrl)throw new Error('Pas de connexion au serveur.');
  return {rpc:async(fn,args)=>{const r=await fetch(c.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json',apikey:c.supabaseAnonKey},body:JSON.stringify(args||{})});const j=await r.json().catch(()=>null);return r.ok?{data:j}:{error:j||{message:'Erreur '+r.status}};}};   /* page legal.html : sans la bibliothèque */
}
const ERR={not_authenticated:'Connecte-toi d’abord.',too_many_reports:'Trop de signalements pour le moment. Réessaie plus tard.',not_found:'Ce contenu n’existe plus.',missing_details:'Écris ton message.',course_blocked:'Ce cours a été retiré après un signalement.'};
async function rpc(fn,args){
  const sb=await client(),{data,error}=await sb.rpc(fn,args);
  if(error){const m=String(error.message||'');const k=Object.keys(ERR).find(x=>m.includes(x));if(k)throw new Error(ERR[k]);
    if(error.code==='PGRST202'||/schema cache|Could not find the function/i.test(m)){const e=new Error('Cette fonction n’est pas encore activée sur le serveur. Réessaie dans quelques jours.');e.missing=1;throw e;}
    throw new Error(/fetch|network|load failed/i.test(m)?'Pas de connexion Internet.':m||'Erreur du serveur');}
  return data;
}
const logged=()=>!!(window.kcSbUser&&kcSbUser());

/* ── Signaler / Nous contacter ── */
const WHY={copyright:'Publié sans l’accord de l’auteur',personal:'Données d’un patient ou d’une personne',offensive:'Insulte, harcèlement ou contenu choquant',spam:'Publicité ou arnaque',wrong:'Contenu faux ou dangereux',data:'Mes données personnelles',other:'Autre raison'};
const KN={course:['Signaler ce cours',['copyright','personal','offensive','spam','wrong','other']],user:['Signaler cette personne',['offensive','spam','personal','other']],link:['Signaler ce lien',['copyright','personal','offensive','spam','wrong','other']],message:['Signaler ce message',['offensive','spam','personal','other']],contact:['Nous contacter',['other','data','copyright','wrong']]};
const CW={other:'Une question ou une idée',data:'Mes données personnelles',copyright:'Mon document est publié sans mon accord',wrong:'Une erreur sur le site'};
function kcReport(o){
  o=o||{};const kind=KN[o.kind]?o.kind:'contact',K=KN[kind],ct=kind==='contact',lg=logged();
  if((kind==='user'||kind==='message')&&!lg){said('Connecte-toi pour signaler','err');return;}
  const def=o.reason||(ct?'other':'');
  const b=box('klg-rep','klg-rw',`<div class="klg-h"><span class="klg-ic"><span class="ms">${ct?'mail':'flag'}</span></span><div class="klg-ht"><b>${K[0]}</b>${o.title?`<small translate="no">${esc(o.title)}</small>`:ct?'<small>Le responsable du site te lit.</small>':''}</div>${X}</div>
    <form class="klg-body"><fieldset class="klg-why"><legend>${ct?'C’est à propos de quoi ?':'Pourquoi ?'}</legend>${K[1].map(k=>`<label><input type="radio" name="why" value="${k}"${k===def?' checked':''} required><span>${ct?CW[k]:WHY[k]}</span></label>`).join('')}</fieldset>
    <label class="klg-f"><span>${ct?'Ton message':'Précise si tu veux'}</span><textarea name="det" rows="${ct?5:3}" maxlength="2000"${ct?' required':''} placeholder="${ct?'Écris ici. Pour un document : son titre, l’auteur et où tu l’as vu.':'Par exemple : c’est le cours de mon prof, il n’est pas d’accord.'}"></textarea></label>
    ${ct||!lg?`<label class="klg-f"><span>Ton e-mail ${ct?'pour la réponse':'si tu veux une réponse'} <small>(facultatif)</small></span><input name="mail" type="email" maxlength="200" autocomplete="email" placeholder="toi@exemple.fr"></label>`:''}
    <p class="klg-err" role="alert" hidden></p>
    <div class="klg-acts"><button type="button" class="btn btn-g" data-klx>Annuler</button><button type="submit" class="btn btn-p">${ct?'Envoyer':'Signaler'}</button></div>
    ${ct?'':'<p class="klg-note">La personne ne saura pas que c’est toi.</p>'}</form>`);
  b.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,go=f.querySelector('[type=submit]'),er=f.querySelector('.klg-err');er.hidden=true;go.disabled=true;
    try{const r=await rpc('report_content',{p_kind:kind,p_target:ct?null:o.target,p_reason:f.why.value,p_details:f.det.value.trim(),p_contact:f.mail?f.mail.value.trim():''});
      b.querySelector('.klg-w').innerHTML=`<div class="klg-ok"><span class="ms">check_circle</span><b>${ct?'Message envoyé':r&&r.already?'Déjà signalé':'Merci, c’est signalé'}</b><p>${ct?'Réponse sur l’e-mail que tu as donné.':r&&r.hidden?'Ce cours est caché le temps d’une vérification.':'On vérifie, et on retire ce contenu si besoin.'}</p><button type="button" class="btn btn-p" data-klx>Fermer</button></div>`;
      if(kind==='user'||kind==='message')D.dispatchEvent(new CustomEvent('kc-reported',{detail:o}));
    }catch(x){er.textContent=x.message;er.hidden=false;go.disabled=false;}});
}
window.kcReport=kcReport;

/* ── Supprimer mon compte ── */
async function wipeFiles(sb,uid){
  if(window.kcLienWipe)await window.kcLienWipe().catch(()=>{});   /* v192 : liens partagés */
  const B=sb.storage.from('kp-sync');
  for(const d of ['b','k','r']){
    for(let n=0;n<200;n++){   /* toujours relu depuis le début : les fichiers effacés disparaissent de la liste */
      const {data,error}=await B.list(uid+'/'+d,{limit:100});if(error){if(/not found/i.test(error.message||''))break;throw error;}if(!data||!data.length)break;
      const F=[];for(const x of data){if(x.id)F.push(uid+'/'+d+'/'+x.name);else{const s=await B.list(uid+'/'+d+'/'+x.name,{limit:1000});(s.data||[]).forEach(y=>F.push(uid+'/'+d+'/'+x.name+'/'+y.name));}}
      if(!F.length)break;const r=await B.remove(F);if(r.error)throw r.error;if(!r.data||!r.data.length)break;
    }}
}
async function wipeLocal(){
  try{if(window.indexedDB){const L=indexedDB.databases?(await indexedDB.databases()).map(x=>x.name):['kineplus-cours-annales','kineplus-study','kineplus_audio','kine-sujets','kine-schemas','kine-notes','kine-notes-br','kc-coffre'];L.forEach(n=>{try{n&&indexedDB.deleteDatabase(n);}catch(e){}});}}catch(e){}
  try{localStorage.clear();sessionStorage.clear();}catch(e){}
}
window.kcDeleteAccount=async function(){
  if(typeof socialInit==='function'){try{await socialInit();}catch(e){}}
  if(!logged()){
    if(typeof kcConfirm==='function'&&await kcConfirm('Tu n’es pas connecté.\nConnecte-toi au compte que tu veux supprimer.',{ok:'Me connecter',danger:false,icon:'login'})&&typeof socialOpenAuth==='function')socialOpenAuth('login');return;}
  const P=(typeof socialProfile==='function'&&socialProfile())||{},w=P.username||'SUPPRIMER';
  const b=box('klg-del','klg-rw',`<div class="klg-h"><span class="klg-ic red"><span class="ms">person_remove</span></span><div class="klg-ht"><b>Supprimer mon compte</b><small translate="no">${P.username?'@'+esc(P.username):''}</small></div>${X}</div>
    <form class="klg-body"><p class="klg-p"><b>C’est définitif.</b> Sont effacés tout de suite : ton profil, tes amis, tes messages, tes cours partagés, ta ville publiée et la copie de tes données sur le serveur.</p>
    <button type="button" class="btn btn-g klg-exp"><span class="ms">download</span>Télécharger mes données avant</button>
    <label class="klg-ck"><input type="checkbox" name="loc"><span><b>Vider aussi cet appareil</b><small>Sinon, tes cours restent ici et tu peux continuer sans compte.</small></span></label>
    <label class="klg-f"><span>Écris <b translate="no">${esc(w)}</b> pour confirmer</span><input name="ok" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <p class="klg-err" role="alert" hidden></p>
    <div class="klg-acts"><button type="button" class="btn btn-g" data-klx>Annuler</button><button type="submit" class="btn klg-red" disabled>Supprimer mon compte</button></div></form>`);
  const f=b.querySelector('form'),go=f.querySelector('[type=submit]'),er=f.querySelector('.klg-err');
  f.ok.addEventListener('input',()=>{go.disabled=f.ok.value.trim().replace(/^@/,'').toLowerCase()!==w.toLowerCase();});
  f.querySelector('.klg-exp').addEventListener('click',()=>{if(typeof exportData==='function')exportData();});
  f.addEventListener('submit',async e=>{e.preventDefault();if(go.disabled)return;go.disabled=true;er.hidden=true;go.textContent='Suppression…';
    try{
      const sb=await client(),uid=kcSbUser().id,loc=f.loc.checked;
      await rpc('is_app_admin');            /* le serveur est-il prêt ? sinon on s'arrête AVANT d'effacer quoi que ce soit */
      await wipeFiles(sb,uid);
      await rpc('delete_my_account');
      try{await wipeFiles(sb,uid);}catch(x){}   /* un envoi en cours a pu remettre un fichier */
      try{await sb.auth.signOut({scope:'local'});}catch(x){}
      if(loc)await wipeLocal();else ['kp_sync_meta','kp_sync_dirty','kp_sync_bins'].forEach(k=>{try{localStorage.removeItem(k);}catch(x){}});
      b.querySelector('.klg-w').innerHTML='<div class="klg-ok"><span class="ms">check_circle</span><b>Ton compte est supprimé</b><p>Merci d’avoir révisé avec City Work.</p></div>';
      setTimeout(()=>{if(loc){try{localStorage.clear();}catch(x){}location.replace(location.pathname);}else if(window.KStore&&KStore.reload)KStore.reload();else location.reload();},1800);
    }catch(x){er.textContent=(x&&x.message)||'Erreur du serveur';er.hidden=false;go.textContent='Supprimer mon compte';go.disabled=false;}});
};

/* ── Signalements reçus (responsable du site) ── */
async function adminOpen(open){
  open=open!==false;const b=$('klg-adm')||box('klg-adm','klg-docw',`<div class="klg-h"><div class="klg-tabs"></div>${X}</div><div class="klg-body klg-list"></div>`);
  b.querySelector('.klg-tabs').innerHTML=[['1','À traiter'],['0','Traités']].map(([k,n])=>`<button type="button" data-kla="${k}" class="${(k==='1')===open?'on':''}">${n}</button>`).join('');
  const y=b.querySelector('.klg-list');y.innerHTML='<div class="lb-loading"><div class="house-spinner"></div></div>';
  b.onclick=async e=>{const t=e.target.closest('[data-kla]');if(t){adminOpen(t.dataset.kla==='1');return;}
    const s=e.target.closest('[data-klsee]');if(s&&typeof socialOpenCourse==='function'){shut(b);socialOpenCourse(s.dataset.klsee,null,true);return;}
    const a=e.target.closest('[data-klact]');if(!a)return;a.disabled=true;try{await rpc('admin_report_act',{p_id:a.dataset.id,p_act:a.dataset.klact});adminOpen(open);badge();}catch(x){said(x.message,'err');a.disabled=false;}};
  try{const R=await rpc('admin_reports',{p_open:open});
    const KI={course:['menu_book','Cours'],user:['person','Personne'],message:['chat','Message'],link:['link','Lien partagé'],contact:['mail','Message reçu']};
    y.innerHTML=R.length?R.map(r=>`<article class="klg-r"><header><span class="ms">${KI[r.kind][0]}</span><b>${KI[r.kind][1]}</b><em>${r.kind==='contact'?CW[r.reason]||WHY[r.reason]:WHY[r.reason]}</em><time>${new Date(r.created_at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}</time></header>
      ${r.snapshot&&(r.snapshot.title||r.snapshot.text||r.snapshot.username)?`<p class="klg-q" translate="no">${esc(r.snapshot.title||r.snapshot.text||'@'+r.snapshot.username)}</p>`:''}${r.details?`<p translate="no">${esc(r.details)}</p>`:''}
      <small>${r.owner?'Publié par <b translate="no">@'+esc(r.owner)+'</b> · ':''}${r.reporter?'signalé par <b translate="no">@'+esc(r.reporter)+'</b>':'sans compte'}${r.contact?' · <a href="mailto:'+esc(r.contact)+'" translate="no">'+esc(r.contact)+'</a>':''}${r.blocked?' · <b class="klg-off">caché</b>':''}</small>
      <div class="klg-acts">${r.kind==='course'&&!r.blocked?`<button type="button" class="btn btn-g btn-sm" data-klsee="${esc(r.target)}">Voir</button>`:''}${open?`<button type="button" class="btn btn-g btn-sm" data-klact="keep" data-id="${esc(r.id)}">${r.kind==='contact'?'C’est lu':'Rien à retirer'}</button>${r.kind==='course'||r.kind==='message'||r.kind==='link'?`<button type="button" class="btn btn-sm klg-red" data-klact="remove" data-id="${esc(r.id)}">Retirer</button>`:''}`:`<small>${r.status==='removed'?'Retiré':'Gardé'}</small>${r.kind==='course'&&r.blocked?`<button type="button" class="btn btn-g btn-sm" data-klact="keep" data-id="${esc(r.id)}">Remettre</button>`:''}`}</div></article>`).join(''):`<div class="klg-ok"><span class="ms">inbox</span><b>${open?'Rien à traiter':'Aucun signalement traité'}</b></div>`;
  }catch(x){y.innerHTML=`<p class="klg-err">${esc(x.message)}</p>`;}
}
window.kcReports=adminOpen;window.kcLegalKit={box,shut,rpc,esc,X};
let ADM=null,ADU=null;
/* v193 : « Mes notes » (kc-notes.js) : seulement le compte du responsable, retenu par compte (kp_mes_* n'est jamais synchronisé) */
window.kcNotesOk=()=>{const u=window.kcSbUser&&window.kcSbUser();try{return !!u&&localStorage.getItem('kp_mes_nt')===u.id;}catch(e){return false;}};
function mine(){const u=window.kcSbUser&&window.kcSbUser();try{if(u&&localStorage.getItem('kp_mes_adm')==='1'&&!window.kcNotesOk())badge();}catch(e){}nbtn();}
function nbtn(){const n=$('klg-ntb');if(n)n.hidden=!window.kcNotesOk();}
D.addEventListener('kc-auth',()=>setTimeout(mine,0));D.addEventListener('kc-mes',mine);
function mbadge(){const m=$('klg-mesb');if(!m)return;m.hidden=!ADM||!window.kcMes;const n=window.kcMes?kcMes.bugs:0,e=m.querySelector('em');e.textContent=n||'';e.hidden=!n;}
async function badge(){
  const b=$('klg-admb');if(!b)return;if(!logged()){b.hidden=true;ADM=null;mbadge();nbtn();return;}
  const me=(window.kcSbUser&&window.kcSbUser()||{}).id;if(ADU!==me){ADU=me;ADM=null;}
  try{if(ADM==null){ADM=!!(await rpc('is_app_admin'));try{if(ADM)localStorage.setItem('kp_mes_nt',me);else if(localStorage.getItem('kp_mes_nt')===me)localStorage.removeItem('kp_mes_nt');}catch(e){}if(window.kcKeysDraw)window.kcKeysDraw();}nbtn();b.hidden=!ADM;mbadge();if(ADM){try{localStorage.setItem('kp_mes_adm','1');}catch(e){}const n=(await rpc('admin_reports',{p_open:true})).length;b.querySelector('em').textContent=n||'';b.querySelector('em').hidden=!n;}}catch(e){b.hidden=true;}
}
/* ── carte dans Paramètres → Mes données ── */
function card(){   /* v217 : dans la page « Mes données » (kc-mes-donnees.js) */
  const h=D.querySelector('#klg-acc .kmd-legal'),o=$('klg-own');if(!h||h._on)return;h._on=1;
  h.innerHTML=`<ul>${window.kcMes?`<li class="kmd-r"><span class="ms" aria-hidden="true">bar_chart</span><label class="kmd-t" for="klg-mes"><b>Compteur anonyme</b><small>${kcMes.refus?'Coupé : ton navigateur demande de ne pas te suivre':'Aide à savoir si le site sert et quand il plante. Ni nom, ni cours, ni cookie'}</small></label><span class="kp-switch"><input type="checkbox" id="klg-mes"${kcMes.on()?' checked':''}${kcMes.refus?' disabled':''}><span></span></span></li>`:''}</ul>
    <nav class="kmd-l" aria-label="Textes et contact"><a href="#" data-kl="priv">Ce qui est enregistré</a><a href="#" data-kl="cgu">Conditions d’utilisation</a><a href="#" data-kl="ment">Mentions légales</a><a href="#" data-kl="contact">Nous contacter</a></nav>`;
  o.innerHTML=`<h3>Responsable du site</h3><p>Visible seulement avec ton compte</p><div class="k141-bt"><button type="button" class="btn btn-g btn-sm" id="klg-ntb" hidden><span class="ms">edit_note</span>Mes notes</button><button type="button" class="btn btn-g btn-sm" id="klg-admb" hidden><span class="ms">flag</span>Signalements<em hidden></em></button><button type="button" class="btn btn-g btn-sm" id="klg-mesb" hidden><span class="ms">monitoring</span>Fréquentation et bugs<em hidden></em></button></div>`;
  const vis=()=>{const h=!o.querySelector('button:not([hidden])');if(o.hidden!==h)o.hidden=h;};   /* jamais réécrire la même valeur : l'observateur se relancerait sans fin */new MutationObserver(vis).observe(o,{attributes:true,subtree:true,attributeFilter:['hidden']});
  $('klg-admb').addEventListener('click',()=>adminOpen(true));$('klg-mesb').addEventListener('click',()=>window.kcMes.open());$('klg-ntb').addEventListener('click',()=>window.kcNotesOpen());if($('klg-mes'))$('klg-mes').addEventListener('change',e=>window.kcMes.set(e.target.checked));D.addEventListener('kc-mes',mbadge);badge();vis();
}
window.kcLegalKit.card=card;
if($('mg-panel-settings')){card();new MutationObserver(()=>{if(D.body.dataset.screen==='manage'){card();badge();}}).observe(D.body,{attributes:true,attributeFilter:['data-screen']});}
if(location.hash==='#compte')setTimeout(()=>{if(window.kcSettings)window.kcSettings('data');},900);
})();
