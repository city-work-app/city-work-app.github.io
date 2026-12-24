/* kc-site-plan.js — v195 (24 déc. 2026) : PLAN DU SITE pour l'IA de « Mes notes » (kc-notes.js, groupe KLazy « notes »).
   À METTRE À JOUR à chaque changement du site : page, bouton, réglage ajouté / renommé / retiré.
   Les noms entre « » sont vérifiés dans le code par outils/plan-site.py (lancé à chaque mise en ligne).
   Une partie = {n:nom, s:[écrans data-screen], k:mots de la note (sans accents), r:résumé d'une ligne, d:détail}.
   Gemini reçoit tout ; les petites IA reçoivent tous les résumés + le détail des parties qui concernent la note (kcSitePlan). */
(function(){
'use strict';
const P=[
{n:'Menus et barre du haut',s:[],k:/menu|barre|navig|onglet|icone|bouton du haut|outils|mode simple|raccourci|clavier|touche|clic droit|recherch|plein ecran|notif/,
r:'menu de gauche sur ordinateur, menu du bas sur téléphone, barre du haut, recherche, raccourcis clavier',
d:`Ordinateur : menu à gauche (Accueil, QCM, Annales, Flashcards, Cartes mentales, « Quiz et jeux », « Mes matières », Agenda, « Mes partiels », Outils, Amis et classement, Ma ville, Mon cabinet, Profil), qu'on cache avec « Masquer le menu ». Téléphone : menu en bas avec Accueil, Réviser, Agenda, Amis, Ville.
Barre du haut : niveau et personnage, « Rechercher », « Mon profil », « Paramètres », « Plus d’outils » (Pomodoro, Musique, « Sons d’ambiance », Apparence, Statistiques, « Raccourcis clavier »).
Déjà là : mode simple allumé d'office (il cache les boutons secondaires, retrouvés dans « Plus d’outils » ; on peut les épingler) ; barre du haut et menu personnalisables (Paramètres › Accueil et menus) ; toutes les touches modifiables (touche ? ou Paramètres › Clavier) ; clic droit avec un menu partout ; touche F = plein écran ; re-cliquer un bouton du haut ferme sa fenêtre ; bandeau quand une nouvelle version du site est prête.`},
{n:'Accueil',s:['home'],k:/accueil|objectif|serie|citation|meteo|tableau de bord|page principale|widget|cadre/,
r:'objectif du jour, progression, raccourcis vers les modes, activité, matières à renforcer, prochaines révisions, ma ville, citation',
d:`Cadres : « Objectif du jour » (questions faites, temps, réussite, XP, boutons « Commencer » et « Révision ciblée »), Progression (niveau, série, record, semaine), 1 à 8 raccourcis (« Flash rapide », Annales, Survie, Flashcards d'origine), « Activité » (7 jours, 30 jours, 3 mois), « À renforcer » (matières fragiles), « Prochaines révisions » (agenda), carte de Ma ville avec sa météo, citation du jour.
Déjà là : « Personnaliser l’accueil » pour déplacer, agrandir ou cacher les cadres ; choix des raccourcis ; objectif réglable et par type (QCM, annales, flashcards, cartes, ville) ; proposition de reprendre un QCM en pause ; notifications (cloche) ; fond d'écran de l'accueil.`},
{n:'Réviser (Quiz et jeux)',s:['modes-hub','outils'],k:/reviser|quiz|jeu|survie|flash rapide|oral|schema|outil|audio|enregistrement|imagerie|concept|studio|diagramme|brain/,
r:'tous les modes de révision et la page Outils',
d:`Page « Quiz et jeux » : « Flash rapide » (10 questions, 5 min), « Tout mélangé », « Questions dures », Mode Survie (3 vies), « Mode Annales » (examen blanc chronométré, note sur 10), « Révision intelligente », « Schémas à compléter » (image dont on cache les légendes), « À l’oral » (l'IA interroge à la voix, corrige et réexplique).
Page « Outils » : Atelier IA, « Apprentissage Ultra », Studio (consignes toutes prêtes pour une IA), « Mes PDF », Imagerie (radios, IRM), Enregistrements (enregistrer un cours et le réécouter), « Mode audio » (le site lit questions, flashcards et fiches). Aussi : Mes concepts, Diagrammes, « Brain Dump » (tout écrire de mémoire).`},
{n:'Fenêtre Réviser (avant un QCM)',s:['qcm-hub','course','matiere'],k:/lancer|avant|nombre de question|theme|difficult|facile|moyenne|acquis|ordre|melang|corrig|entrainement|examen/,
r:'choix des thèmes, du niveau, de l’ordre, de l’affichage et du moment de la correction avant de commencer',
d:`S'ouvre avec « Réviser » ou « Tout réviser ». On y choisit : les thèmes (Tous, un nombre, une liste, au hasard), le niveau (Nouvelles, Difficiles = ratées la dernière fois, Moyennes, Faciles, Acquises = réussies 2 fois de suite), le nombre de questions, « Entraînement » ou « Examen » (+1 juste, −0,33 faux), l'ordre du PDF ou mélangé, l'affichage (« Une par une », « Réponses en grille », « Liste à faire défiler », « Feuille d’examen »), le cours à côté (« Sans », « Seulement ces thèmes » ou « Tout le cours », avec « Ajouter le PDF du cours » pour tous les thèmes d'un coup), quand être corrigé (« À chaque réponse », « À la fin de chaque thème », « À la fin de tout »). Aussi : ne prendre que les favoris, sauter les questions hors cours, revoir les questions enlevées.`},
{n:'Pendant un QCM',s:['quiz'],k:/qcm|question|reponse|suivant|precedent|minuteur|chrono|explication|boycott|favori|corrig|zoom|taille du texte|surlign|cours a cote|traduc|voix/,
r:'la question, les réponses, « Précédente » / « Suivante », et une barre d’outils en haut',
d:`En haut : titre, minuteur (se met en pause), avancement, bonnes réponses, bouton « Quitter ». Barre : taille du texte A− / A+, Spotify, musique, « Sons d’ambiance », lecture à voix haute, « Réviser avec le cours à côté » (panneau du cours PDF ouvert à la bonne page, passage surligné, touche C), affichage, « Couleurs du QCM », plein écran, « Modifier la barre du haut » (tout se montre, se cache, se range).
Sur la question : « Traduire la question » (avec choix de la langue), « Voir où c’est dans le cours », « Ajouter aux favoris », enlever la question (boycotter, elle ne compte plus). En bas : « Précédente », « Suivante ». Explication après la réponse.
Déjà là : touches Q S D F G ou 1 à 5 pour répondre, Entrée ou Espace pour la suivante ; texte copiable ; correction en cours de route avec note ; QCM en pause repris sans perdre de réponse ; personnage qui réagit ; taille du texte réglée à part sur téléphone.`},
{n:'Résultats d’un QCM',s:['results'],k:/resultat|fini|fin d|note|score|erreur|termin|recommenc/,
r:'note sur 10, bonnes et mauvaises réponses, XP, liste des questions',
d:`Montre la note sur 10, correctes / fausses / passées, l'XP et l'argent gagnés pour Ma ville, puis la liste des questions. Boutons : « Revoir mes erreurs », « Recommencer », « Terminer », « Bloc suivant » (s'il y a une suite), copier une question pour une IA. En examen, la note détaille chaque thème.`},
{n:'Page QCM (liste des cours)',s:['qcm-hub'],k:/qcm|liste des cours|dossier|tuile|carte|deja fait|termin|classer|ranger|ordre|supprimer/,
r:'tous les cours à réviser, rangés par matière',
d:`En-tête : « Ajouter » (importer des questions, « QCM de plusieurs documents (IA) », nouveau cours, nouvelle matière, annale). Bloc du jour (questions à revoir, « Commencer »). Filtres par matière et recherche. Chaque matière est un dossier avec « Tout réviser » et un menu … ; chaque cours est une tuile avec son % acquis (rouge, orange, vert). Un cours tout juste créé est montré tout de suite ; les anciens cours vides sont repliés derrière une ligne « cours sans question », en bas de la matière. « Déjà fait » en bas.
Menu … d'un cours : réviser, favori, « Marquer comme terminé », « Passer à l’oral », ajouter des questions, « Partager par lien », renommer, « Sélectionner plusieurs cours », « Ne pas compter dans les stats », supprimer. Menu … d'un dossier : « Ranger les cours de A à Z », « Choisir l’ordre à la main », couleur, renommer, terminer, partager.`},
{n:'Mes matières et page d’un cours',s:['matieres-hub','matiere','subfolder','course','fiche','matiere-options'],k:/matiere|cours|dossier|fiche|importer|import|question|drive|partag/,
r:'les matières, leurs cours, et tout ce qu’on peut faire avec un cours',
d:`« Mes matières » : cartes de matières (couleur, favori, terminée, renommer, partager, supprimer, déplacer à la souris), « Nouvelle matière », « Drive commun » (cours publiés par les autres étudiants, par filière et par école).
Page d'un cours : « Réviser les QCM », « Autres façons de réviser », PDF du cours, « Importer des QCM » (texte, IA ou PDF ; un texte qui contient plusieurs thèmes peut être rangé thème par thème), Atelier IA, Flashcards, Carte mentale, « À l’oral », Schémas, « Brain Dump », puis la liste des questions (recherche, filtres Toutes / Difficiles / Faciles, favori, modifier, supprimer, sélectionner). Un cours peut avoir une fiche de révision.`},
{n:'Annales et PDF',s:['annales-hub','annales','sujet'],k:/annale|examen|sujet|partiel|exercice|corrige|scan|importer|relier/,
r:'quatre onglets : Annales, Sujets, Cours reliés, Mes PDF',
d:`Onglet Annales : annales importées en PDF, même scannées (« Importer une annale »), dossiers, faire l'annale, lire son PDF thème par thème, examen blanc, annales presque pareilles signalées. Onglet Sujets : sujets d'examen de toute matière découpés en exercices et questions, réponse par cases, écrit ou photo de sa copie, corrigé, IA, minuteur. Onglet « Cours reliés » : un cours PDF relié à une annale, les passages déjà tombés sont colorés (« Relier un cours »). Pendant la recherche, le temps restant s'affiche et la croix arrête tout sans rien enregistrer. Onglet « Mes PDF » : lire et modifier n'importe quel PDF, « Combiner des PDF ». Partout : dossiers en couleur, « Tout réviser », terminés rangés en bas, « Partager par lien ».
« Mode Annales » : examen blanc avec minuteur, choix des thèmes, −0,33 par erreur.`},
{n:'Lecteur de PDF (cours relié, Mes PDF, cours à côté du QCM)',s:['annales-hub'],k:/pdf|surlign|page|expliqu|tradui|tradu|annot|passage|zoom|nuit|souris|selection|image|photo|texte/,
r:'lire, surligner, modifier, traduire et se faire expliquer un PDF',
d:`Barre du haut : retour / avancer, minuteur de lecture, musique, sons, lecture de nuit, page X / Y, chercher un mot (Ctrl+F), expliquer une zone, cacher les surlignages, zoom, télécharger, personnaliser la barre. Thèmes du cours en boutons.
« Télécharger / extraire » : le document modifié, un ou plusieurs thèmes, ou des pages. « Faire faire les QCM par une IA » : choix de la consigne, nombre de questions de chaque thème coché calculé selon ses pages (questions par page, au moins, au plus, ou à la main), « Copier la consigne », puis « J’ai la réponse : ranger par thème » trie la réponse collée ; avant l’import, choix « Un cours par thème » ou « Tout dans un seul cours ».
Sélectionner des mots ouvre une petite barre : expliquer (IA), traduire, surligner. Entourer une zone à la souris : expliquer ou traduire un tableau, un schéma. Clic sur un passage relié : ouvre la question d'annale ; clic sur une question : montre le passage. Sur chaque question : favori, traduire, expliquer, modifier, supprimer.
Modifier le PDF : surligner (couleurs au choix), gras, souligner, écrire, notes, images, effacer, corriger un texte, annuler / rétablir. « Organiser les pages » : insérer, déplacer, tourner, extraire, supprimer, ordre des thèmes. Traduction du document entier avec la même police. Les modifications sont les mêmes partout où ce cours apparaît.
À côté d’un QCM, la ligne du cours qui répond à la question est surlignée toute seule après la réponse (« Dans le cours », avec le numéro de page ; « à vérifier » s’il y a un doute ; « Corriger » pour choisir soi-même). « Vérifier avec Gemini » (aussi dans le menu ⋮) : l’IA relit le cours avec la clé Gemini de l’étudiant et choisit la ligne.`},
{n:'Flashcards',s:['all-flashcards','fc-editor'],k:/flash|carte|paquet|recto|verso|anki|quizlet|knowt/,
r:'paquets de cartes recto / verso, éditeur, révision espacée',
d:`Page : « Importer avec une IA », « Nouveau dossier », « Créer » (« Écrire mes cartes », avec une IA, « Ajout rapide », « Depuis mes QCM », « Avec des images », importer d'Anki, Quizlet, Knowt, Notion, Excel). Filtres « À revoir », « Jamais vues », recherche, dossiers et sous-dossiers, couleurs, partage, terminer.
Éditeur : gras, italique, souligné, surligné, indice, exposant, image (à annoter ou recadrer), « Inverser terme et définition », « Enregistrer et réviser ». Révision : je savais / à revoir, les cartes reviennent au bon moment, XP gagnée.`},
{n:'Cartes mentales',s:['mindmap','mindmap-editor','diagram','diagram-editor'],k:/mental|mindmap|tableau blanc|idee|branche|post-it|carte|diagramme/,
r:'cartes mentales et tableaux blancs, avec révision',
d:`Page : « Nouvelle carte » (vide, depuis un cours, avec l'IA, en collant un plan, tableau blanc), filtres Toutes / Favorites / Liées à un cours, tri, recherche, grille ou liste, dossiers, « Anciennes cartes » (récupérer une carte supprimée).
Éditeur plein écran : idées, post-it, texte, formes, connecteurs, stylo, surligneur, images, mots en couleur, « Fond et couleurs », « Mini-carte », « Mode zen », Présenter, Réviser (idées cachées, quiz, de mémoire), Télécharger (image ou PDF), annuler / rétablir, touches propres à l'éditeur modifiables.`},
{n:'Agenda, partiels et planning',s:['agenda','partiels','plan'],k:/agenda|calendrier|partiel|examen|planning|date|evenement|rappel|emploi du temps/,
r:'calendrier du mois, examens à venir, planning de révision',
d:`Agenda : mois affiché avec les révisions faites, les examens et ses évènements (Cours / TP, Examen, Stage / garde, « Révision prévue », Perso, Autre, avec l'heure), « Aujourd’hui », mois précédent / suivant, ajouter, modifier, supprimer.
« Mes partiels » : examens avec thèmes maîtrisés / en cours, compte à rebours, « Planning auto » (répartit les révisions jusqu'à l'examen), importer.`},
{n:'Statistiques et profil',s:['profil','profil-hub','stats','heatmap'],k:/stat|graphique|courbe|profil|prenom|progres|maitrise|activite|record|annee|badge|personnage|avatar/,
r:'activité, réussite, maîtrise par matière, records, film de l’année, profil et personnage',
d:`Statistiques : période (7 jours, 30 jours, 3 mois, 1 an), filtre par type (Tout, QCM, Annales, Flashcards, Cartes et schémas, Ville et cabinet, Oral), Activité, Maîtrise, « Réussite au fil du temps », « Quand révises-tu le mieux ? », Prévisions, Calendrier, « Par matière » (tableau de toutes les matières), « Carte de maîtrise », « À retravailler », Records, exporter, « Mon année en 60 s » (film à partager). Il n'y a pas de filtre par matière sur les graphiques du haut.
Profil : photo, prénom, promo. Personnage : animaux, couleurs, chapeaux, tenues, expressions, gagnés avec les niveaux. « Ma vitrine » : ce que voient les amis.`},
{n:'Amis, messages et classement',s:['social','friends','friend-profile'],k:/amis?\b|classement|message|chat|social|salle|partag|lien|invit|compte|connexion/,
r:'il faut un compte : amis, classement, messages privés, salles d’étude, partage',
d:`Classement de la semaine (tous, ma filière, mon école), ajouter un ami, « Mon lien d’invitation », fiche d'un ami (niveau, vitrine, sa ville, son cabinet), signaler. Messages privés, avec envoi d'un cours, d'une matière, d'une annale, de flashcards ou d'une carte mentale. « Salles d’étude en direct » : réviser ensemble avec un minuteur commun. « Drive commun » : cours publics.
« Partager par lien » : envoyer un cours, une matière, une annale, un PDF, des flashcards, une carte ou un schéma à quelqu'un sans compte ; voir ouvertures et notes, couper le lien. Les données sont les mêmes sur tous les appareils avec le compte.`},
{n:'Ma ville',s:['city'],k:/ville|batiment|route|voiture|habitant|maire|chantier|balade|promenade|metro|construire/,
r:'jeu de construction 3D où l’argent vient des révisions',
d:`Construire : Routes, Zones, Réseaux, Services, Transports, Parcs, Loisirs, Économie, Monuments, Décor, Outils, Démolir. « Défi du maire » (QCM qui rapportent de l'argent), patients à soigner, réparer en révisant, marathon, crise sanitaire, « Grand chantier » de la promo (monument construit à plusieurs).
Promenade dans la rue (touche J) : à pied ou à vélo, entrer dans les bâtiments, métro, cinéma, parler aux habitants. Météo, saisons, jour et nuit, concerts, mode photo, plein écran, vitesse et pause, budget, arrêtés, journal, succès, sauvegardes, visite des villes d'amis.
« Réglages de la ville » : écran, version des bâtiments (détaillée ou légère), son, rythme du temps, saisons, « Organiser l’écran » (déplacer les barres), touches propres à la ville. Vue simplifiée sur téléphone.`},
{n:'Mon cabinet et carrière',s:['house'],k:/cabinet|carriere|maison|patient|echelon|decorer|meuble|salle/,
r:'lieu de travail 3D selon la filière, qui s’agrandit en réussissant des examens',
d:`Boutons : « Recevoir un patient » (cas avec questions), « Ma carrière » (6 échelons, un examen de passage pour monter), Décorer (placer les meubles), Personnage, Récompenses, tourner, zoomer, « Vue d’ensemble ». Le nom et les salles changent selon la filière.`},
{n:'IA : Atelier, Apprentissage Ultra, Expliquer',s:['atelier','ultra','prompts'],k:/ia\b|gemini|chatgpt|claude|groq|prompt|expliqu|genere|cours interactif|cas clinique/,
r:'créer des contenus avec une IA et se faire expliquer un cours',
d:`Atelier IA : « Cours interactif », Flashcards, « Fiche de révision », Carte mentale, « Cas cliniques », Cours ↔ Annales : le site prépare la consigne, on la colle dans Gemini, ChatGPT ou Claude, puis on rapporte la réponse. « Apprentissage Ultra » : une IA enseigne le cours PDF (Interactif, « Très éducatif », « Explication guidée », Socratique, « Résumé + quiz », « Questions libres »), niveau et langue au choix.
« Expliquer » : dans un PDF ou un QCM, une IA explique un mot ou un passage, réponse réglable (résumé, exemples, longueur, langue). Les clés Gemini et Groq sont gratuites et gardées sur l'appareil ; sans clé, une IA plus simple répond.`},
{n:'Musique et sons',s:[],k:/musique|spotify|youtube|sons?\b|playlist|ambiance|pomodoro|volume|deezer/,
r:'Spotify, playlists YouTube / Deezer / Apple Music / SoundCloud, sons d’ambiance, Pomodoro',
d:`Musique : coller le lien d'une playlist (Spotify, Apple Music, Deezer, YouTube, SoundCloud), lecteur qui continue de page en page, compact ou replié. Spotify connecté : lecture, suivant, volume, file d'attente, liker (Y) ou enlever (U), apparence du lecteur réglable ; touches S = lecture / pause, D = suivant.
« Sons d’ambiance » : pluie, orage, mer, feu, forêt, café, bibliothèque, train…, mélanges personnels. Pomodoro. Sons des clics au choix dans Paramètres › Sons et musique.`},
{n:'Paramètres',s:['manage'],k:/parametre|reglage|theme|couleur|sombre|clair|nuit|police|fond d|langue|filiere|sauvegard|export|import|compte|supprimer mon|notion|synchro/,
r:'neuf onglets, avec une recherche « Chercher un réglage »',
d:`Général : mode simple, « Langue du site » (16 langues), « Objectif quotidien », « Ma filière » (16 filières, école, année), prénom, « Ma vitrine », « Mes examens », « Revoir la visite guidée ». Apparence : mode clair, mode sombre (nuit) ou automatique, couleur principale (17 couleurs + la sienne), police, taille, luminosité. Fond d'écran : photo, dégradés, saisons, différent page par page. Accueil et menus : cadres, raccourcis, menu, barre du haut, plein écran. QCM : affichage, quand être corrigé, barre, « Le cours suit mes réponses », « Mon personnage réagit ». Sons et musique. Clavier. Mes données : « Tout exporter », importer, réinitialiser les statistiques, Notion, « Mes appareils » (synchronisation), confidentialité, « Mes notes », supprimer le compte. Mes questions : modifier ou supprimer ses cours et ses questions, à réviser ou fini.`}
];
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,"'");
const head='PLAN DU SITE (ce qui existe aujourd’hui). Chemin des réglages : Paramètres › onglet.\n';
/* tout=true : le plan entier. Sinon : tous les résumés + le détail des 4 parties les plus proches de la note */
window.kcSitePlan=function(note,screen,tout){
  if(tout)return head+P.map(p=>'\n## '+p.n+'\n'+p.d).join('\n');
  const t=norm(note),S=P.map((p,i)=>({p,i,v:(t.match(new RegExp('\\b(?:'+p.k.source+')','g'))||[]).length*2+(p.s.includes(screen)?3:0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,4).map(x=>x.p);
  return head+P.map(p=>'- '+p.n+' : '+p.r).join('\n')+(S.length?'\n\nDétail des pages concernées :\n'+S.map(p=>'\n## '+p.n+'\n'+p.d).join('\n'):'');
};
window.kcSitePlan.P=P;
})();
