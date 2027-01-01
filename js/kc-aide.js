/* =========================================================
   kc-aide.js — v205 (26 déc. 2026) : page « Aide » (#screen-aide, menu de gauche, Paramètres › Aide, kcAide('avis')).
   1. À quoi sert le site, en trois étapes.
   2. Les fonctions utiles, rangées par besoin : un clic = l'explication + un bouton qui y va. Champ de recherche.
      Nouvelle fonction du site → une ligne dans F (nom, icône, ce que ça fait, étapes, bouton, action, mots en plus).
      Chaque fiche a sa vidéo muette (aide/<nom>-n.mp4 sombre, -j.mp4 clair, .jpg = affiche) : chargée à l'ouverture seulement,
      l'étape en cours s'allume, clic sur une étape = ce passage, clic sur la vidéo = en grand. Refaire une vidéo : outils/videos-aide/.
   3. « Donne ton avis » : idée, problème ou avis → report_content (kind « contact »), le responsable le lit dans « Signalements ».
   ========================================================= */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const go=id=>()=>showScreen(id),call=(f,...a)=>()=>{if(typeof window[f]==='function')window[f](...a);};
const F=[
['Situation de handicap','accessibility_new',[
  ['Utiliser tout le site à la voix','mic','Parle, le site fait le reste : ouvrir une page, répondre, descendre, écrire. Sans souris ni clavier.',['Clique une fois sur le micro en haut, ou appuie sur la touche V','Parle normalement : « Ouvre Annales », « Réponse B », « Descends »','Un bouton n’a pas de nom ? Dis « Montre les numéros », puis son numéro','Dis « Arrête d’écouter » quand tu as fini'],'Commander à la voix',()=>{const v=window.kcVoiceCmd;if(v&&!v.on())v.start();},'handicap oral parler micro commande vocale moteur paralysie malvoyant aveugle mains accessibilite'],
  ['Le site m’écoute tout seul','hearing','Le micro s’allume dès que tu ouvres le site : tu n’as plus rien à toucher.',['Demande à quelqu’un d’activer « Écouter dès l’ouverture du site », une seule fois','Active aussi « Me répondre à voix haute » si tu vois mal l’écran'],'Ouvrir le réglage',call('kcSettings','gen'),'handicap automatique micro ouverture voix haute aveugle malvoyant'],
  ['Lire et naviguer plus facilement','visibility','Police pour dyslexiques, contraste fort, et tout le site au clavier.',['Choisis la police ou le contraste','Au clavier : Tab pour avancer, Entrée pour cliquer'],'Accessibilité',call('kcSettings','gen'),'dyslexie dys contraste vue malvoyant handicap']]],
['Commencer','rocket_launch',[
  ['Ajouter mes cours et mes questions','note_add','Tes questions viennent d’un PDF, d’un texte copié ou d’une autre appli.',['Sur la page QCM, clique sur « Ajouter », puis « Importer des questions »','Colle tes questions, ou choisis un PDF','Clique sur « Importer » : elles sont dans ton cours'],'Importer',call('kcImportOpen'),'pdf anki quizlet knowt notion csv word','import'],
  ['Créer un cours avec l’IA','auto_awesome','Ton PDF devient des QCM, une fiche, des flashcards ou une carte mentale. C’est gratuit et sans clé.',['Choisis ce que tu veux créer','Copie la consigne, puis donne-la à ChatGPT, Gemini ou Claude avec ton PDF','Reviens, colle la réponse : le cours est prêt'],'Ouvrir l’Atelier IA',go('atelier'),'chatgpt gemini claude resume generer qcm','atelier'],
  ['Des prompts prêts pour ton IA','design_services','QCM, annales, flashcards, cartes mentales, fiches : choisis tes réglages, le prompt s’écrit tout seul.',['Dans le Studio, ouvre un modèle','Choisis tes réglages : tout le document, seulement le surligné, le nombre, la langue','Copie le prompt, puis donne-le à ton IA avec ton document'],'Ouvrir le Studio',go('prompts'),'prompt consigne chatgpt gemini claude surligne personnaliser','studio'],
  ['Importer une annale','history_edu','Le site lit le PDF, même scanné, et retrouve les questions et les bonnes réponses.',['Clique sur « Importer une annale »','Glisse ton PDF ou tes photos, et vérifie les réponses trouvées','Enregistre : tu peux la faire tout de suite'],'Ouvrir Annales',go('annales-hub'),'examen sujet corrige concours scan photo','annale'],
  ['Reconstituer l’examen avec ma promo','groups','Après un examen, chacun note trois questions. Le site rassemble tout et enlève les doublons.',['Il faut un compte, avec ton école et ta filière dans ton profil','Clique sur « Je viens de passer un examen » et note tes questions','Envoie le message à ta classe : ses questions s’ajoutent aux tiennes'],'Ouvrir l’annale de la promo',call('kcPromo'),'examen partiel souvenir classe doublon annale promo']]],
['Réviser','school',[
  ['Faire un QCM','quiz','Choisis les thèmes, le nombre de questions et le moment où tu veux être corrigé.',['Ouvre la page QCM','Clique sur un cours','Choisis tes réglages, commence et réponds'],'Ouvrir QCM',go('qcm-hub'),'questions test entrainement','qcm'],
  ['Réviser ce que j’oublie','psychology','La révision intelligente choisit les questions ratées ou pas revues depuis longtemps.',['Choisis le nombre de questions et commence','Réponds : tes erreurs reviennent plus souvent'],'Lancer',call('kcSmart'),'erreurs ratees espacee memoire','revision'],
  ['Écouter les questions','volume_up','Les questions, les réponses et la correction sont lues à voix haute.',['Pendant un QCM, ouvre « Plus d’outils » et clique sur « Lire à voix haute »','Un petit lecteur s’affiche à côté du minuteur : pause, relire, son','Le bouton à curseurs règle la vitesse et la voix','La croix l’éteint'],'Ouvrir QCM',go('qcm-hub'),'voix haute lecture audio son volume vitesse'],
  ['Passer un examen blanc','timer','Un temps limité, une note sur 10, et le barème +1 / −0,33 si tu veux.',['Choisis tes annales','Règle le nombre de questions et le temps','Réponds : la correction arrive à la fin'],'Ouvrir le Mode Annales',go('annales'),'concours note bareme','examen'],
  ['Le cours à côté des questions','menu_book','Relie ton cours PDF à une annale : les passages qui répondent sont surlignés.',['Ajoute ton cours et ton annale','Clique sur « Relier » : l’IA cherche les passages','Clique sur une question pour voir sa réponse dans le cours, ou sur une couleur du cours pour ne voir que ses questions','Pendant un QCM, une petite lettre (A, B, C, D) montre où le cours parle de chaque réponse'],'Relier un cours',call('coursAnnalesOpen'),'pdf surligner passage','relier'],
  ['Mes PDF','picture_as_pdf','Lis, surligne et modifie tes PDF, ou réunis-en plusieurs en un seul.',['Ajoute un PDF','Ouvre-le pour l’annoter, ou clique sur « Combiner des PDF »'],'Ouvrir Mes PDF',go('pdf-hub'),'combiner fusionner assembler annoter surligner pages'],
  ['Transformer un Word ou un PowerPoint en PDF','picture_as_pdf','Ton document garde sa mise en page, et rien ne quitte ton appareil.',['Dans Mes PDF, clique sur « Word, PowerPoint en PDF »','Choisis tes fichiers : ils sont transformés un par un','Télécharge le PDF, ou ouvre-le pour l’annoter'],'Ouvrir Mes PDF',go('pdf-hub'),'word docx powerpoint pptx diapo excel libreoffice convertir conversion'],
  ['Régler le minuteur d’un QCM','timer','Temps passé ou compte à rebours, et remise à zéro quand tu veux.',['Pendant un QCM, clique sur le minuteur en haut','Choisis « Compte à rebours » et une durée, ou « Remettre à 0 »','Pour le Pomodoro : « Modifier la barre du haut », puis +'],'Ouvrir QCM',go('qcm-hub'),'chrono temps rebours pomodoro zero'],
  ['Garder l’explication d’une autre IA','note_add','Colle un texte ou une image : l’explication reste avec la question.',['Sur la question, clique sur « Coller une explication » (feuille avec un +)','Colle le texte ou l’image, puis « Enregistrer »','Elle s’affiche après ta réponse, et aussi sur l’annale']],
  ['Surligner, traduire ou expliquer un mot d’une question','ink_highlighter','Pendant un QCM ou dans la liste des questions d’une annale.',['Glisse la souris sur les mots, ou double-clique sur un mot','Choisis une couleur, « Traduire » ou « Expliquer »','La même couleur une deuxième fois enlève le surlignage'],'Ouvrir QCM',go('qcm-hub'),'surligneur couleur traduction explication mot'],
  ['Flashcards','style','Des cartes question / réponse qui reviennent juste avant que tu les oublies.',['Écris tes cartes, ou importe-les','Clique sur « Enregistrer et réviser »','Retourne la carte et dis si c’était facile'],'Ouvrir Flashcards',go('all-flashcards'),'cartes memoriser anki','cartes'],
  ['Schémas à compléter','polyline','Cache les mots d’un schéma et retrouve-les.',['Ajoute une image avec ses légendes','« Tous les mots » ou l’IA les cache pour toi','Clique sur « Réviser » et retrouve-les'],'Ouvrir Schémas',call('kcSchemas'),'anatomie image legende','schemas'],
  ['S’exercer autrement','exercise','Exercices à l’infini, procès, cas d’entreprise, code à réparer, labo, langue vivante : les jeux de ta filière passent en premier.',['Dans l’Atelier IA, descends jusqu’à « S’exercer »','Choisis un exercice et un niveau, ou laisse « Auto »','Réponds : le niveau monte ou descend selon tes résultats'],'Voir les exercices',call('kcExo',''),'infini eleve plan dissertation proces faille methode citation code labo bac langue niveau'],
  ['Comprendre une formule','function','Chaque lettre est expliquée, et tu bouges les valeurs pour voir la courbe changer.',['Clique sur une formule du site, ou sur le bouton ƒ à côté d’une formule de ton PDF','Bouge un curseur : le résultat et la courbe suivent'],'Essayer',call('kcFormule',{txt:'v = d / t'}),'maths physique lettre curseur courbe'],
  ['Palais de mémoire','psychology','Range ton cours dans les bâtiments de ta ville, puis récite-le en marchant.',['Choisis un cours ou écris un sujet','Regarde où chaque idée est placée, et change ce que tu veux','Marche d’un bâtiment à l’autre et récite à chaque arrêt'],'Ouvrir mon palais',call('kcPalais'),'memoriser par coeur ville balade loci lieux'],
  ['Oral avec l’IA','mic','L’IA te pose des questions à voix haute et te donne une note.',['Choisis le cours, le type d’oral et la durée','Clique sur « Commencer » et autorise le micro','Réponds à voix haute, comme devant un jury'],'Commencer un oral',call('kcOralOpen'),'voix parler jury micro','oral'],
  ['Un QCM sur papier','print','Imprime tes questions, coche au stylo, prends la feuille en photo : le site corrige et compte le résultat.',['Clique sur un cours ou une annale : dans la fenêtre Réviser, choisis « Sur papier »','Coche au stylo, puis photographie la feuille bien à plat','Clique sur « Corriger une feuille » et vérifie ce qui a été lu'],'Corriger une feuille',call('kcPaperScan'),'imprimer papier stylo photo feuille cocher scanner'],
  ['Mon cours enregistré devient un cours écrit','graphic_eq','Le site écoute ton enregistrement, écrit le texte, puis fait un cours propre et des QCM.',['Ouvre Enregistrements et choisis ton cours','Clique sur « En faire un cours », puis laisse le site écouter','Relis, corrige et enregistre'],'Choisir un enregistrement',call('kcAudioCours'),'audio dictaphone transcription micro texte prof'],
  ['Mes notes à la main deviennent un cours','stylus_note','Prends tes feuilles en photo : le site les recopie au propre et prépare des QCM.',['Prends une photo par page, bien à plat','Vérifie le texte recopié','Enregistre le cours'],'Ajouter mes photos',call('kcNotesCours'),'manuscrit cahier photo ecriture'],
  ['Ma copie rendue','assignment_returned','Photographie ta copie corrigée : tu vois où partent tes points et quoi travailler.',['Prends en photo chaque page de ta copie','Vérifie les points relevés','Ouvre les exercices conseillés'],'Ouvrir Ma copie rendue',call('kcCopie'),'note points perdus erreurs prof correction']]],
['S’organiser','event',[
  ['Mon planning d’examen','event_upcoming','Dis combien de thèmes tu peux voir par jour : le site prévoit quand les découvrir et quand les revoir.',['Clique sur « Ajouter un examen »','Donne la date et tes thèmes : une matière du site, un nombre ou une liste','Coche ce que tu as fait, même en avance : la suite se recalcule toute seule'],'Ouvrir mon planning',go('planning'),'date partiel calendrier plan reviser espacer rythme','planning'],
  ['Le bilan de ma semaine','insights','Chaque dimanche : ce que tu as fait, ce qui progresse et ce qui t’attend.',['Le dimanche, il s’affiche sur l’accueil','Les autres jours, clique sur « Bilan » dans « Mon planning »','Les flèches montrent les semaines d’avant'],'Voir mon bilan',call('kcBilan'),'dimanche semaine resume progres'],
  ['Réviser sans internet','offline_pin','Télécharge un cours, un document ou tout un dossier : questions, fiche, PDF et images.',['Ouvre le menu « … » d’un dossier, d’un cours ou d’un PDF','Clique sur « Télécharger hors ligne » et attends la fin','Sans internet, ouvre le site comme d’habitude'],'Ouvrir mes cours',go('matieres-hub'),'hors ligne train avion reseau wifi telecharger'],
  ['Pratique, oral, stage dans mon planning','front_hand','Ajoute tes propres séances : le site les place entre tes révisions et te les rappelle.',['Dans « Mon planning », clique sur « Ajouter une séance »','Choisis le type, ou crée le tien, puis la durée, l’heure et le rappel','Laisse « Réparti tout seul » pour que le site choisisse les jours'],'Ouvrir mon planning',go('planning'),'seance pratique oral stage colle garde rappel tp'],
  ['Mes progrès','bar_chart','Ta réussite, ton temps et tes matières fragiles.',['Choisis la période','Descends pour voir tes matières fragiles'],'Voir mes statistiques',go('stats'),'stats note pourcentage maitrise','progres'],
  ['Mes données sur tous mes appareils','devices','Avec un compte, tes cours sont les mêmes sur ton ordinateur et ton téléphone.',['Crée un compte','Connecte-toi avec ce compte sur l’autre appareil : la copie se fait toute seule'],'Synchroniser',call('kcSyncOpen'),'compte telephone sauvegarde cloud','appareils'],
  ['Retrouver quelque chose qui a disparu','history','Le site garde des copies automatiques de tes cours, de tes cartes et de tes flashcards.',['Choisis la date d’une sauvegarde','Clique sur « Remettre » : ce qui manque revient'],'Voir les sauvegardes',call('kcSafeOpen'),'perdu supprime restaurer efface','copies']]],
['Avec les autres','group',[
  ['Amis, messages et classement','groups','Ajoute tes amis, écris-leur, envoie-leur un cours et compare tes XP.',['Clique sur « Ajouter des amis » et cherche un pseudo','Envoie-lui un cours avec « Partager un cours »'],'Ouvrir Amis',go('social'),'ami message chat envoyer partager','amis'],
  ['Duel de QCM','swords','Les mêmes questions, en même temps : le plus juste et le plus rapide gagne.',['Choisis un cours, le nombre de questions et le temps','Invite un ami, ou donne le code','Réponds vite et juste, puis demande une revanche'],'Lancer un duel',call('kcDuel'),'defi jeu ami direct code multijoueur'],
  ['Partager un cours par lien','link','Un lien suffit : la personne l’ouvre, même sans compte.',['Choisis ce que tu partages','Clique sur « Créer le lien », puis envoie-le'],'Créer un lien',call('kcLienShare'),'lien partage whatsapp','lien'],
  ['Ma ville','location_city','Tes révisions rapportent de quoi construire ta ville.',['Réponds à des questions pour gagner des pièces','Trace des routes et peins des zones : les habitants arrivent'],'Ouvrir Ma ville',go('city'),'jeu batiment pieces','ville']]],
['À mon goût','palette',[
  ['Ma musique, playlist entière','queue_music','Écoute ta playlist Spotify, YouTube, Deezer ou Apple Music pendant que tu révises.',['Ouvre « Ma musique » et colle le lien de ta playlist','Avec Spotify, clique sur « Playlist entière »','Copie tous les titres dans l’appli Spotify, puis colle-les ici'],'Ouvrir ma musique',call('kcMusicOpen'),'spotify youtube playlist deezer son chanson suivant 100','musique'],
  ['Mes boutons dans le lecteur','library_music','Ajoute au lecteur de musique les boutons que tu utilises : aléatoire, son, sons d’ambiance, une de tes playlists…',['Clique sur « Ajouter un bouton » et choisis','Fais pareil dans l’onglet « Pendant les QCM »','Plus bas, change les touches du clavier de la musique'],'Personnaliser le lecteur',call('kcMusicUiOpen'),'spotify lecteur bouton raccourci touche clavier volume aleatoire playlist','musique'],
  ['Personnaliser chaque mode de révision','brush','QCM, flashcards, PDF, oral… : chacun peut avoir son texte, ses couleurs et sa disposition.',['Ouvre un mode et clique sur le pinceau, en haut','Choisis un style prêt, ou règle le texte, les couleurs et les formes : la page change tout de suite','« Garder ce style » le retient, « Utiliser ailleurs » le met dans d’autres modes'],'Voir tous les modes',call('kcSettings','look'),'personnaliser interface police taille fond couleur style mode qcm flashcards pdf sepia dyslexie'],
  ['Couleurs et fond d’écran','palette','Clair ou sombre, la couleur du site, la police, la taille du texte et ta photo de fond.',['Choisis le mode clair ou sombre','Choisis la couleur du site : tout la prend d’un coup','Ajoute un fond d’écran'],'Affichage du site',call('kcSettings','look'),'theme sombre nuit clair police taille','couleurs'],
  ['Mon accueil et mes menus','dashboard_customize','Change ton accueil, ton menu et tes boutons, directement sur la page.',['Agrandis ou rétrécis un cadre','« − » enlève un bouton ou un onglet, « + » en ajoute un, glisse pour ranger','Clique sur « Terminé ». La flèche annule un changement'],'Personnaliser',()=>{showScreen('home');setTimeout(()=>window.kcHomeEdit&&window.kcHomeEdit(),300);},'mise en page raccourcis cadre barre','accueil'],
  ['Mode simple','filter_center_focus','Moins de boutons à l’écran. Les autres restent dans « Plus d’outils ». Il se change aussi avec le bouton « Mode simple » tout en haut à droite : Oui ou Non.',['Clique sur le petit « ? » à côté de ton prénom','Active ou coupe le mode simple'],'Changer',()=>{if(window.kcSimple)window.kcSimple.set(!window.kcSimple.on(),1);},'complet boutons caches essentiel','simple'],
  ['Mon personnage','pets','Son espèce, sa tenue, son chapeau et ses accessoires.',['Choisis un animal','Choisis sa tenue','Enregistre'],'Mon profil',go('profil-hub'),'avatar animal tenue','perso'],
  ['Raccourcis clavier','keyboard','Réponds et navigue sans la souris. Chaque touche se change.',['Regarde les touches','Clique sur une touche, puis appuie sur la nouvelle'],'Voir les touches',call('kcKeysOpen'),'touche clavier','clavier']]]
];
/* durées et débuts d'étape des vidéos : écrit par outils/videos-aide/publier.py */
const V={"accueil":{"j":[13.4,[0.94,5.33,10.02]],"n":[13.5,[0.93,5.33,10.11]]},"amis":{"j":[12.5,[0.93,6.82]],"n":[12.5,[0.94,6.82]]},"annale":{"j":[12.3,[0.93,2.63,7.9]],"n":[12.3,[0.95,2.64,7.91]]},"appareils":{"j":[7.8,[0.95,5.85]],"n":[7.8,[0.94,5.85]]},"atelier":{"j":[15.0,[0.92,4.31,8.21]],"n":[14.9,[0.93,4.3,8.16]]},"cartes":{"j":[16.3,[0.95,10.47,12.76]],"n":[16.4,[0.93,10.56,12.86]]},"clavier":{"j":[6.1,[0.94,2.18]],"n":[6.1,[0.95,2.2]]},"copies":{"j":[8.7,[0.95,4.14]],"n":[8.7,[0.95,4.14]]},"couleurs":{"j":[12.2,[0.93,4.22,8.6]],"n":[12.2,[0.94,4.23,8.61]]},"examen":{"j":[11.4,[0.94,2.19,7.88]],"n":[11.4,[0.94,2.18,7.89]]},"import":{"j":[12.5,[0.93,6.18,8.47]],"n":[12.5,[0.94,6.2,8.49]]},"lien":{"j":[9.1,[0.95,4.3]],"n":[9.1,[0.95,4.3]]},"oral":{"j":[9.3,[0.95,5.17,7.4]],"n":[9.3,[0.94,5.17,7.4]]},"perso":{"j":[11.8,[0.94,4.62,7.99]],"n":[11.8,[0.94,4.62,8.0]]},"planning":{"j":[15.8,[0.93,2.66,9.93]],"n":[15.8,[0.93,2.66,9.92]]},"progres":{"j":[9.8,[0.94,5.05]],"n":[9.8,[0.94,5.06]]},"qcm":{"j":[10.2,[0.94,2.54,4.12]],"n":[10.3,[0.95,2.58,4.17]]},"relier":{"j":[11.5,[0.93,4.93,8.2]],"n":[11.5,[0.93,4.9,8.19]]},"revision":{"j":[8.6,[0.95,5.18]],"n":[8.6,[0.94,5.21]]},"schemas":{"j":[13.2,[0.93,5.4,8.49]],"n":[13.2,[0.94,5.42,8.53]]},"simple":{"j":[7.2,[0.95,3.04]],"n":[7.2,[0.95,3.03]]},"ville":{"j":[18.2,[0.94,4.04]],"n":[18.4,[0.93,4.29]]},"studio":{"j":[12.4,[0.93,2.72,8.18]],"n":[12.4,[0.93,2.73,8.19]]}};
const KIND={idee:['Une idée','lightbulb','Qu’est-ce qui te serait utile ?','Par exemple : pouvoir imprimer mes flashcards.','other','Idée'],
  bug:['Un problème','bug_report','Que s’est-il passé ?','Par exemple : je clique sur « Réviser » et rien ne s’ouvre.','wrong','Problème'],
  avis:['Mon avis','star','Qu’est-ce que tu penses du site ?','Ce que tu aimes, ce que tu n’aimes pas.','other','Avis']};
let K='idee',Q='',STAR=0;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||!!(navigator.connection&&navigator.connection.saveData);
const steps=f=>`<ol class="kad-o">${f[3].map((x,n)=>`<li${V[f[7]]?` role="button" tabindex="0" data-st="${n}" title="Voir cette étape"`:''}><span>${x}</span></li>`).join('')}</ol>`;
function item(f,i,j){return `<details class="kad-i" data-k="${esc(norm(f[0]+' '+f[2]+' '+f[3].join(' ')+' '+f[6]))}"><summary><span class="kad-ic"><span class="ms">${f[1]}</span></span><span class="kad-n"><b>${f[0]}</b><small>${f[2]}</small></span><span class="ms kad-ch">expand_more</span></summary>
  <div class="kad-in"><div class="kad-tx">${steps(f)}<button type="button" class="btn btn-p btn-sm" data-go="${i}.${j}">${f[4]}<span class="ms">arrow_forward</span></button></div>${V[f[7]]?`<div class="kad-v" data-v="${f[7]}"></div>`:''}</div></details>`;}
/* une seule vidéo à la fois ; rien n'est téléchargé tant que la fiche est fermée */
function vid(box,t){
  const n=box.dataset.v,m=D.body.classList.contains('dark')?'n':'j',src=`aide/${n}-${m}`,S=V[n][m];
  box.innerHTML=`<video muted loop playsinline preload="auto" width="960" height="600" poster="${src}.jpg" src="${src}.mp4" aria-hidden="true"></video><button type="button" class="kad-pl" aria-label="Lire ou mettre en pause la vidéo"><span class="ms">play_arrow</span></button><button type="button" class="kad-zo" aria-label="Voir la vidéo en grand" title="En grand"><span class="ms">open_in_full</span></button><i class="kad-pg"></i>`;
  const v=box.querySelector('video'),L=[...box.closest('.kad-in,.kad-bx').querySelectorAll('.kad-o li')],pg=box.querySelector('.kad-pg');v.muted=true;
  const tick=()=>{if(!v.isConnected)return;const c=v.currentTime;let k=-1;S[1].forEach((s,i)=>{if(c>=s-.05)k=i;});L.forEach((l,i)=>{const on=i===k;if(l.classList.contains('on')!==on)l.classList.toggle('on',on);});pg.style.transform=`scaleX(${v.duration?c/v.duration:0})`;if(!v.paused)requestAnimationFrame(tick);};
  v.onplay=()=>{box.classList.add('on');tick();};v.onpause=()=>box.classList.remove('on');v.onseeked=tick;v.onerror=()=>{box.classList.add('ko');};
  if(t)v.currentTime=t;
  if(!calm()||t!=null)v.play().catch(()=>{});
}
const play=v=>v.paused?v.play().catch(()=>{}):v.pause();
function stopAll(){const w=D.querySelector('.kad-bg');if(w)w._end();D.querySelectorAll('#kad .kad-v video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();v.parentNode.innerHTML='';});}
function big(box){
  const n=box.dataset.v,f=F.flatMap(g=>g[2]).find(x=>x[7]===n),o=box.querySelector('video'),t=o?o.currentTime:0,back=D.activeElement;if(o)o.pause();
  const w=D.createElement('div');w.className='kad-bg';w.innerHTML=`<div class="kad-bx" role="dialog" aria-modal="true" aria-label="${esc(f[0])}"><div class="kad-bh"><b>${f[0]}</b><button type="button" class="kad-bc" aria-label="Fermer"><span class="ms">close</span></button></div><div class="kad-v" data-v="${n}"></div>${steps(f)}</div>`;
  const end=()=>{D.removeEventListener('keydown',key,true);w.remove();if(o&&o.isConnected&&!calm())o.play().catch(()=>{});if(back&&back.isConnected)back.focus({preventScroll:true});};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end();}else if(e.key==='Tab'){const B=[...w.querySelectorAll('button,li[tabindex]')],a=B[0],z=B[B.length-1];if(e.shiftKey&&D.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&D.activeElement===z){e.preventDefault();a.focus();}}};
  D.addEventListener('keydown',key,true);D.body.appendChild(w);w._end=end;vid(w.querySelector('.kad-v'),t);w.querySelector('.kad-bc').focus();
}
D.addEventListener('click',e=>{
  const T=e.target;if(!T.closest)return;const w=T.closest('.kad-bg');
  if(w&&(T===w||T.closest('.kad-bc'))){w._end();return;}
  const li=T.closest('.kad-o li[data-st]');
  if(li){const b=li.closest('.kad-in,.kad-bx').querySelector('.kad-v'),v=b.querySelector('video');if(v){v.currentTime=V[b.dataset.v][D.body.classList.contains('dark')?'n':'j'][1][+li.dataset.st];v.play().catch(()=>{});}return;}
  const b=T.closest('.kad-v');if(!b)return;const v=b.querySelector('video');
  if(T.closest('.kad-pl')||w)play(v);else big(b);
});
D.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.kad-o li')){e.preventDefault();e.target.click();}});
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
    <div class="kad-l">${F.map((g,i)=>`<section class="kad-g"><h2>${g[0]}</h2><div class="kad-gi">${g[2].map((f,j)=>f[1]==='function'&&window.kcMaths&&!window.kcMaths()?'':item(f,i,j)).join('')}</div></section>`).join('')}</div>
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
/* un seul panneau ouvert à la fois : la page reste courte */
D.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('.kad-i')&&d.isConnected){if(d.open){D.querySelectorAll('#kad .kad-i[open]').forEach(x=>{if(x!==d)x.open=false;});const b=d.querySelector('.kad-v');if(b&&!b.firstChild)vid(b);}else{const b=d.querySelector('.kad-v');if(b)b.innerHTML='';}}},true);
window.kcAide=function(to){showScreen('aide');if(to){if(KIND[to])K=to;const f=D.querySelector('.kad-form');if(f)f.innerHTML=form();setTimeout(()=>{const s=$('kad-av');if(s)s.scrollIntoView({block:'start',behavior:'smooth'});},120);}};
function hook(){const o=window.showScreen;if(typeof o!=='function'){setTimeout(hook,200);return;}if(o._kad)return;
  const w=function(id){if(id==='aide')draw();else stopAll();return o.apply(this,arguments);};Object.keys(o).forEach(k=>{try{w[k]=o[k];}catch(e){}});w._kad=true;window.showScreen=w;}
hook();
})();
