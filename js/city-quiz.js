'use strict';
/* =========================================================
   city-quiz.js — v141 (12 déc. 2026) : la banque de défis des intérieurs de « Ma ville », une par filière.
   Q = question | bonne | fausse | fausse | explication        V = vrai ou faux : V/F | phrase | explication
   P = terme = définition (associer, ou question « que veut dire… »)      O = remettre dans l'ordre : titre | étape | étape…
   D = ce que disent les gens de la ville. Chargé avec city-in.js.
   ========================================================= */
window.CityQuiz=(()=>{
const B={
kine:`Q|Quel muscle est le principal abducteur de l’épaule après 15° ?|Le deltoïde moyen|Le grand pectoral|Le biceps brachial|Le supra-épineux lance le mouvement, le deltoïde moyen prend le relais.
Q|Quel test recherche une rupture du ligament croisé antérieur ?|Le test de Lachman|Le test de Phalen|Le test de Jobe|Lachman : genou à 20-30° de flexion, on cherche un tiroir antérieur à arrêt mou.
Q|Quel ligament est le plus souvent touché dans l’entorse de cheville ?|Le ligament talo-fibulaire antérieur|Le ligament deltoïde|Le ligament calcanéo-cuboïdien|Le mécanisme habituel est l’inversion du pied, cheville en flexion plantaire.
Q|Quel nerf est comprimé dans le canal carpien ?|Le nerf médian|Le nerf ulnaire|Le nerf radial|D’où les fourmillements du pouce, de l’index et du majeur, surtout la nuit.
Q|Que mesure l’échelle de Borg ?|L’effort ressenti|La force musculaire|L’équilibre|Elle permet de doser l’entraînement, par exemple chez le patient respiratoire.
Q|Une force cotée 3 au testing veut dire…|Mouvement complet contre la pesanteur|Aucune contraction|Force normale|À 2, le mouvement n’est complet que sans la pesanteur ; à 5, la force est normale.
Q|Quel mouvement est interdit au début après une prothèse de hanche par voie postérieure ?|Flexion forte avec adduction et rotation interne|Extension du genou|Flexion dorsale de cheville|C’est le mouvement qui risque de luxer la prothèse.
Q|Combien de temps tenir un étirement statique classique ?|Environ 30 secondes|2 secondes|10 minutes|Entre 15 et 60 secondes suffisent, sans douleur.
V|V|Le quadriceps étend le genou.|Et le droit fémoral, l’un de ses quatre chefs, fléchit aussi la hanche.
V|F|Le repos strict au lit est conseillé pour un mal de dos commun.|Rester actif accélère la guérison.
V|V|Le diaphragme est le principal muscle de l’inspiration.|Il descend en se contractant et gonfle les poumons.
V|F|L’ulna est du côté du pouce.|Du côté du pouce, c’est le radius.
V|V|Une contraction excentrique freine un mouvement.|Le muscle se contracte en s’allongeant.
V|F|La rotule est un os long.|C’est le plus grand os sésamoïde du corps.
V|V|La coiffe des rotateurs compte quatre muscles.|Supra-épineux, infra-épineux, petit rond et subscapulaire.
V|F|Le nerf sciatique passe devant la hanche.|Il passe derrière, dans la région fessière.
P|Proprioception = Sens de la position du corps
P|Goniomètre = Mesure l’amplitude d’une articulation
P|Spasticité = Raideur musculaire liée à la vitesse
P|Isométrique = Contraction sans mouvement
P|Cyphose = Courbure du dos vers l’arrière
P|Bursite = Inflammation d’une bourse séreuse
P|Arthrodèse = Blocage chirurgical d’une articulation
P|Hémiplégie = Paralysie d’une moitié du corps
P|Valgus = Déviation vers l’extérieur
P|Amyotrophie = Fonte du muscle
O|La reprise du sport après une entorse|Calmer la douleur et le gonflement|Retrouver les amplitudes|Renforcer les muscles|Travailler l’équilibre|Sauter et changer de direction
O|Un bilan bien mené|Écouter le patient|Observer sa posture|Mesurer mobilité et force|Faire les tests spécifiques|Fixer les objectifs ensemble
D|Mon entorse va bien mieux depuis les exercices.|Je prépare ma P1, je connais presque tous les os !|Le secret, c’est de bouger un peu chaque jour.|Le partiel d’anatomie, c’est dans deux semaines…`,
veto:`Q|Quelle est la température normale d’un chien ?|38 à 39 °C|35 à 36 °C|41 à 42 °C|Au-delà de 39,5 °C, on parle de fièvre.
Q|Quel aliment est toxique pour le chien ?|Le chocolat|La carotte|Le riz|La théobromine du chocolat noir peut provoquer des troubles cardiaques et nerveux.
Q|Combien d’estomacs (compartiments) a une vache ?|Quatre|Un|Deux|Rumen, réseau, feuillet et caillette.
Q|Un chat mâle qui force pour uriner sans y arriver, c’est…|Une urgence|Un simple stress|Normal au printemps|L’obstruction de l’urètre peut être mortelle en un à deux jours.
Q|Quel vaccin est obligatoire pour faire voyager un chien en Europe ?|La rage|La toux du chenil|La leptospirose|Avec une puce électronique et un passeport européen.
Q|Que transmet surtout la tique au chien en France ?|La piroplasmose|La grippe|La teigne|Elle détruit les globules rouges : urines foncées, abattement, fièvre.
Q|Quel gros danger menace un chien de grande race après un repas copieux ?|La torsion de l’estomac|La cataracte|La gale|Ventre gonflé et efforts pour vomir : c’est une urgence chirurgicale.
Q|De quoi a absolument besoin le lapin pour user ses dents ?|Du foin à volonté|De la viande|Du pain sec|Ses dents poussent toute la vie.
V|V|Le paracétamol est mortel pour le chat.|Son foie ne sait pas l’éliminer.
V|F|Le chien transpire par tout le corps.|Surtout par les coussinets ; il se rafraîchit en haletant.
V|V|Le cheval ne peut presque pas vomir.|D’où la gravité des coliques.
V|F|Un chat a besoin de boire du lait de vache.|Adulte, il digère mal le lactose.
V|V|La gestation de la chienne dure environ deux mois.|63 jours en moyenne.
V|F|Le lapin est un rongeur.|C’est un lagomorphe : il a quatre incisives supérieures.
V|V|La puce électronique contient un numéro unique.|Elle permet de retrouver le propriétaire.
V|F|Le coryza touche surtout les chiens.|C’est une maladie des chats.
P|Polydipsie = Boire beaucoup trop
P|Mise bas = Naissance des petits
P|Zoonose = Maladie transmise de l’animal à l’humain
P|Boiterie = Démarche irrégulière
P|Ovariectomie = Retrait des ovaires
P|Ectoparasite = Parasite de la peau ou du pelage
P|Garrot = Point le plus haut du dos, à l’épaule
P|Anorexie = Refus de manger
P|Caillette = Le « vrai » estomac du ruminant
P|Collerette = Empêche l’animal de se lécher
O|Une consultation de chiot|Vérifier l’identité et la puce|Peser le chiot|Écouter le cœur et les poumons|Vacciner|Donner les conseils et le prochain rendez-vous
O|Un chien a avalé du chocolat|Noter la quantité et l’heure|Appeler le vétérinaire|Aller à la clinique|Faire vomir si c’est possible|Surveiller le cœur
D|Mon chat adore le nouveau refuge.|Je révise l’anatomie du cheval… il y a du travail !|Filou a été très courageux chez le véto.|Tu savais que la vache rumine huit heures par jour ?`,
med:`Q|Quel est le premier geste devant un arrêt cardiaque ?|Appeler le 15 et masser|Donner à boire|Attendre les secours sans bouger|Appeler, masser, défibriller : chaque minute compte.
Q|Quel signe évoque une méningite bactérienne ?|Fièvre, raideur de la nuque et taches rouges|Nez qui coule|Douleur au genou|Un purpura fébrile impose un antibiotique en urgence.
Q|Quelle valeur définit l’hypertension au cabinet ?|140/90 mmHg ou plus|110/70 mmHg|125/75 mmHg|À confirmer par des mesures répétées, idéalement à la maison.
Q|Où se projette la douleur typique de l’infarctus ?|Le bras gauche et la mâchoire|Le talon droit|L’oreille droite|C’est une douleur qui serre la poitrine, souvent plus de 20 minutes.
Q|Quel dosage suit l’équilibre du diabète sur trois mois ?|L’HbA1c|La CRP|La TSH|L’hémoglobine glyquée reflète la glycémie moyenne.
Q|Une douleur en fosse iliaque droite avec fièvre fait penser à…|Une appendicite|Une migraine|Une otite|On cherche aussi une défense à la palpation.
Q|Quel germe cause le plus souvent la cystite ?|Escherichia coli|Le pneumocoque|Le virus de la grippe|Il est présent dans environ 80 % des cas.
Q|Que veut dire VITE pour l’AVC ?|Visage, Inertie d’un membre, Trouble de la parole, En urgence le 15|Vertige, Insomnie, Toux, Écoulement|Vomissement, Infection, Tension, Eczéma|Le cerveau perd des millions de neurones chaque minute.
V|V|Les antibiotiques n’agissent pas sur les virus.|Ils sont donc inutiles pour un rhume ou une grippe.
V|F|Le foie se trouve à gauche.|Il est sous les côtes, à droite.
V|V|La TSH sert à explorer la thyroïde.|Elle monte quand la thyroïde travaille trop peu.
V|F|Une fracture se voit toujours à l’œil nu.|Certaines ne se voient qu’à l’imagerie.
V|V|Le pouls d’un adulte au repos est entre 60 et 100.|Les sportifs sont souvent en dessous.
V|F|L’aspirine est conseillée chez l’enfant qui a une varicelle.|Elle expose au syndrome de Reye.
V|V|Le paracétamol en excès abîme le foie.|Maximum 4 g par jour chez l’adulte, souvent 3 g.
V|F|Le vaccin contre la grippe donne la grippe.|Il contient des virus inactivés.
P|Dyspnée = Difficulté à respirer
P|Tachycardie = Cœur trop rapide
P|Ictère = Peau et yeux jaunes
P|Hémoptysie = Cracher du sang
P|Anamnèse = Histoire de la maladie
P|Œdème = Gonflement dû à l’eau
P|Syncope = Perte de connaissance brève
P|Céphalée = Mal de tête
P|Oligurie = Uriner trop peu
P|Auscultation = Écouter avec un stéthoscope
O|L’examen clinique|Interroger|Inspecter|Palper|Percuter|Ausculter
O|Devant une personne inconsciente|Protéger les lieux|Vérifier si elle répond|Vérifier sa respiration|Appeler le 15|Masser si elle ne respire pas
D|J’ai enfin un médecin traitant !|L’externat commence lundi, je stresse un peu.|On m’a expliqué ma tension, c’est beaucoup plus clair.|Tu connais les douze nerfs crâniens ?`,
dent:`Q|Combien de dents a un adulte, dents de sagesse comprises ?|32|28|36|8 incisives, 4 canines, 8 prémolaires et 12 molaires.
Q|Quelle est la couche la plus dure de la dent ?|L’émail|La dentine|La pulpe|C’est même le tissu le plus dur du corps.
Q|Que faire d’une dent définitive expulsée ?|La garder dans du lait et consulter vite|La frotter au savon|La jeter|Réimplantée dans l’heure, elle a de bonnes chances de tenir.
Q|Quel signe montre une gingivite ?|Des gencives qui saignent au brossage|Des dents très blanches|Une langue rose|Elle est réversible avec un bon brossage et un détartrage.
Q|Quel anesthésique local est courant chez le dentiste ?|L’articaïne|La morphine|Le propofol|Souvent associée à un peu d’adrénaline pour durer plus longtemps.
Q|À quel âge sortent les premières molaires définitives ?|Vers 6 ans|Vers 2 ans|Vers 15 ans|On les appelle les dents de 6 ans.
Q|Dans la numérotation, la dent 11 est…|L’incisive centrale en haut à droite|Une molaire du bas|Une canine de lait|Le premier chiffre est le quadrant, le second la position.
Q|Une douleur au froid qui s’arrête tout de suite évoque…|Une pulpite réversible|Un abcès|Une nécrose|Si la douleur dure et pulse, la pulpe est plus gravement atteinte.
V|V|La carie est due à des acides produits par des bactéries.|Elles transforment les sucres en acide.
V|F|Une dent de lait cariée n’a pas besoin de soin.|Elle guide la dent définitive et peut s’infecter.
V|V|Le fluor renforce l’émail.|Il aide à le reminéraliser.
V|F|Il faut rincer longuement après le brossage.|On recrache seulement, pour garder le fluor.
V|V|Le diabète augmente le risque de parodontite.|Et une parodontite déséquilibre le diabète.
V|F|La pulpe ne contient aucun nerf.|Elle contient nerfs et vaisseaux.
V|V|Les molaires de lait sont au nombre de huit.|Pour 20 dents de lait au total.
V|F|Le tartre s’enlève avec une brosse à dents.|Il faut un détartrage.
P|Occlusion = Contact entre dents du haut et du bas
P|Bruxisme = Grincer des dents
P|Parodonte = Tissus qui tiennent la dent
P|Couronne = Coiffe posée sur une dent abîmée
P|Halitose = Mauvaise haleine
P|Édenté = Qui n’a plus de dents
P|Apex = Pointe de la racine
P|Digue = Feuille qui isole la dent
P|Avulsion = Extraction d’une dent
P|Amélogenèse = Formation de l’émail
O|Soigner une carie|Anesthésier|Poser la digue|Retirer la dentine cariée|Placer le composite|Régler l’occlusion
O|De l’extérieur vers l’intérieur|Émail|Dentine|Pulpe
D|Plus aucune carie cette année !|Je taille des dents en plâtre tous les soirs.|Mon fils n’a même plus peur du fauteuil.|Deux minutes de brossage, matin et soir.`,
inf:`Q|Quelle est la règle des 5 B ?|Bon patient, médicament, dose, voie, moment|Bon lit, bas, bras, bain, bol|Bilan, brancard, bloc, bassin, bandage|On la vérifie avant chaque administration.
Q|Où fait-on une injection intramusculaire d’un vaccin chez l’adulte ?|Dans le deltoïde|Dans le mollet|Dans l’avant-bras|À distance du nerf axillaire.
Q|Quelle position pour une personne inconsciente qui respire ?|La position latérale de sécurité|Assise|Sur le ventre|Elle garde les voies aériennes libres.
Q|Quelle saturation en oxygène est normale ?|95 % ou plus|80 %|70 %|Chez certains insuffisants respiratoires, la cible est plus basse.
Q|Quel est le premier signe d’une escarre ?|Une rougeur qui ne s’efface pas à la pression|Une cicatrice|Un bleu jaune|Il faut alors supprimer l’appui tout de suite.
Q|Combien de temps dure une friction hydro-alcoolique ?|Environ 30 secondes|5 secondes|5 minutes|Jusqu’au séchage complet des mains.
Q|Quel angle pour une injection sous-cutanée avec pli ?|90° ou 45° selon l’aiguille|0°|180°|Avec une aiguille courte, on pique perpendiculairement.
Q|Que surveiller sous morphine ?|La respiration et la somnolence|La couleur des ongles seulement|L’ouïe|La somnolence précède souvent la dépression respiratoire.
V|V|On élimine une aiguille dans un collecteur jaune.|Sans jamais la recapuchonner.
V|F|On peut masser après une injection d’héparine.|Cela favorise l’hématome.
V|V|Le pouls radial se prend au poignet.|Du côté du pouce.
V|F|Les gants remplacent le lavage des mains.|On se désinfecte les mains avant et après.
V|V|Une glycémie à 0,50 g/L est une hypoglycémie.|On donne 15 g de sucre si la personne est consciente.
V|F|La diurèse est la mesure de la température.|C’est la quantité d’urine.
V|V|Un pansement se fait du plus propre vers le plus sale.|Pour ne pas amener de germes dans la plaie.
V|F|Une perfusion doit couler le plus vite possible.|Le débit est prescrit et calculé.
P|Asepsie = Absence de microbes
P|Per os = Par la bouche
P|Hyperthermie = Température trop élevée
P|Transmission ciblée = Donnée, action, résultat
P|Cathéter = Petit tuyau placé dans une veine
P|Apyrétique = Sans fièvre
P|Nycthémère = Période de 24 heures
P|Tubulure = Tuyau de la perfusion
P|Anurie = Absence d’urine
P|Garrot = Bande qui gonfle la veine
O|Faire une prise de sang|Vérifier l’identité|Se désinfecter les mains|Poser le garrot|Piquer et remplir les tubes|Étiqueter au lit du patient
O|Une chute dans la chambre|Vérifier l’état de la personne|Appeler de l’aide|Prendre les constantes|Relever en sécurité|Noter dans le dossier
D|L’infirmier passe chez ma mère tous les matins.|J’apprends les calculs de dose, ça rentre !|Premier stage en chirurgie lundi.|Un sourire, ça soigne aussi.`,
pharma:`Q|Quel organe transforme la plupart des médicaments ?|Le foie|La rate|Le poumon|Grâce notamment aux cytochromes P450.
Q|Quel est l’antidote du paracétamol ?|La N-acétylcystéine|La vitamine K|La naloxone|À donner le plus tôt possible après le surdosage.
Q|Quel jus de fruit perturbe beaucoup de médicaments ?|Le jus de pamplemousse|Le jus de pomme|Le jus de raisin|Il bloque le CYP3A4 de l’intestin.
Q|Que veut dire DCI ?|Dénomination commune internationale|Dose curative intense|Délai de conservation initial|C’est le nom de la molécule, le même partout.
Q|Un médicament générique contient…|Le même principe actif|Une dose plus faible|Aucune molécule active|Seuls les excipients peuvent changer.
Q|De quelle plante vient la digoxine ?|La digitale|La menthe|La lavande|Le cœur a une marge très étroite avec elle : on dose dans le sang.
Q|Quelle classe risque une rupture du tendon d’Achille ?|Les fluoroquinolones|Les pénicillines|Les vitamines|Surtout après 60 ans ou avec des corticoïdes.
Q|Que faut-il éviter avec les AVK ?|Changer brusquement sa consommation de choux|Boire de l’eau|Marcher|La vitamine K des légumes verts diminue leur effet.
V|V|La biodisponibilité par voie intraveineuse est de 100 %.|Tout le médicament arrive dans le sang.
V|F|On peut écraser tous les comprimés.|Pas les formes gastro-résistantes ni à libération prolongée.
V|V|La demi-vie est le temps pour éliminer la moitié du médicament.|Après cinq demi-vies, il n’en reste presque plus.
V|F|Un placebo contient le principe actif.|Il n’en contient pas.
V|V|L’ibuprofène est contre-indiqué en fin de grossesse.|Dès le début du sixième mois.
V|F|L’insuline en cours se garde au congélateur.|La réserve va au réfrigérateur, le stylo entamé à température ambiante.
V|V|Une ordonnance de stupéfiants est sécurisée.|Et la quantité s’écrit en toutes lettres.
V|F|Le sirop pour la toux convient au nourrisson.|Plusieurs sont interdits avant 2 ans.
P|Excipient = Ingrédient sans effet thérapeutique
P|Posologie = Dose et rythme de prise
P|Galénique = Mise en forme du médicament
P|Agoniste = Active le récepteur
P|Antagoniste = Bloque le récepteur
P|Iatrogène = Causé par un traitement
P|Titration = Ajuster la dose pas à pas
P|Pharmacovigilance = Surveillance des effets indésirables
P|Officine = Pharmacie de ville
P|Lyophilisat = Poudre séchée par le froid
O|Le trajet d’un comprimé|Libération|Absorption|Distribution|Métabolisme|Élimination
O|Délivrer une ordonnance|Vérifier le patient et la date|Analyser les interactions|Préparer les boîtes|Expliquer les prises|Vérifier que c’est compris
D|La pharmacienne m’a tout expliqué.|Je connais mes classes de médicaments par cœur.|Toujours lire la notice !|J’ai cueilli de la camomille au jardin.`,
sf:`Q|Combien de temps dure une grossesse en semaines d’aménorrhée ?|41 SA|30 SA|50 SA|Soit 39 semaines après la conception.
Q|Combien d’échographies sont recommandées ?|Trois|Une|Neuf|Une par trimestre.
Q|Que mesure le score d’Apgar ?|L’adaptation du nouveau-né|La taille du bassin|La fièvre|À 1, 5 et 10 minutes : cœur, respiration, tonus, réactivité, couleur.
Q|Quelle vitamine prévient le spina bifida ?|L’acide folique (B9)|La vitamine C|La vitamine K|À prendre avant la conception et au premier trimestre.
Q|Quel dépistage se fait vers 24-28 SA ?|Le diabète gestationnel|La myopie|La scoliose|Par une hyperglycémie provoquée, si facteurs de risque.
Q|Que mange-t-on avec prudence si l’on n’est pas immunisée contre la toxoplasmose ?|La viande peu cuite et les crudités mal lavées|Le pain|Les pâtes|Et on évite de changer la litière du chat.
Q|Quel signe évoque une prééclampsie ?|Tension élevée et protéines dans les urines|Envie de fraises|Somnolence après le repas|Maux de tête et mouches devant les yeux doivent alerter.
Q|À quelle dilatation commence la phase d’expulsion ?|10 cm|3 cm|5 cm|C’est la dilatation complète.
V|V|Le colostrum est le premier lait.|Il est riche en anticorps.
V|F|Le bébé respire avec ses poumons dans l’utérus.|L’oxygène passe par le placenta.
V|V|Le nouveau-né reçoit de la vitamine K.|Pour prévenir la maladie hémorragique.
V|F|Il faut coucher bébé sur le ventre.|Toujours sur le dos, sans oreiller.
V|V|L’ocytocine fait contracter l’utérus.|Et éjecter le lait.
V|F|La fontanelle est un os.|C’est un espace souple entre les os du crâne.
V|V|Le cordon contient deux artères et une veine.|La veine apporte le sang oxygéné.
V|F|La délivrance, c’est la sortie du bébé.|C’est la sortie du placenta.
P|Primipare = Accouche pour la première fois
P|Placenta = Organe d’échange mère-enfant
P|Méconium = Premières selles du bébé
P|Lochies = Écoulements après l’accouchement
P|Siège = Bébé qui se présente par les fesses
P|Liquide amniotique = Liquide où baigne le bébé
P|Monitoring = Suivi du cœur du bébé
P|Péridurale = Anesthésie du bas du corps
P|Vernix = Enduit blanc sur la peau
P|Post-partum = Période après la naissance
O|Les étapes de la naissance|Contractions régulières|Dilatation du col|Expulsion|Délivrance du placenta|Peau à peau
O|Les premiers gestes pour bébé|Le sécher|Le poser peau à peau|Coter l’Apgar|Couper le cordon|Proposer la première tétée
D|Ma sœur vient d’avoir des jumeaux !|La cigogne est passée trois fois cette semaine.|Je révise le mécanisme de l’accouchement.|La préparation à la naissance m’a rassurée.`,
psy:`Q|Qui a décrit le conditionnement classique avec des chiens ?|Pavlov|Freud|Piaget|La cloche, associée à la nourriture, finit par faire saliver.
Q|Que montre l’expérience de Milgram ?|La soumission à l’autorité|La mémoire des images|Le sommeil paradoxal|Beaucoup de participants obéissaient malgré leur malaise.
Q|Qu’étudie Piaget ?|Le développement de l’intelligence chez l’enfant|Les rêves|Les phobies|Sensori-moteur, préopératoire, opératoire concret, formel.
Q|Que veut dire TCC ?|Thérapie cognitive et comportementale|Test de calcul cérébral|Trouble du cycle circadien|Elle agit sur les pensées et les comportements.
Q|Combien d’éléments tient la mémoire de travail ?|Environ 4 à 7|Environ 50|Un seul|Le « 7 ± 2 » de Miller, plutôt 4 selon des travaux plus récents.
Q|Chercher surtout ce qui confirme nos idées, c’est…|Le biais de confirmation|L’effet placebo|L’effet Stroop|Un bon scientifique cherche aussi ce qui le contredirait.
Q|Qui a décrit l’attachement de l’enfant ?|Bowlby|Skinner|Broca|Ainsworth l’a étudié avec la « situation étrange ».
Q|Quelle structure joue un rôle clé dans la peur ?|L’amygdale|Le cervelet|La rétine|Elle détecte les menaces très vite.
V|V|Le renforcement négatif augmente un comportement.|On retire quelque chose de désagréable.
V|F|Nous n’utilisons que 10 % du cerveau.|Nous l’utilisons en entier, pas tout en même temps.
V|V|L’hippocampe aide à former les souvenirs.|Sans lui, difficile de retenir du nouveau.
V|F|Une corrélation prouve une cause.|Un troisième facteur peut tout expliquer.
V|V|L’effet placebo est mesurable.|Surtout sur la douleur.
V|F|Psychologue et psychiatre, c’est le même métier.|Le psychiatre est médecin et peut prescrire.
V|V|Réviser en plusieurs fois vaut mieux qu’en une seule.|C’est l’effet d’espacement.
V|F|Le QI mesure la valeur d’une personne.|Il compare des performances à un moment donné.
P|Empathie = Comprendre ce que ressent l’autre
P|Résilience = Se reconstruire après une épreuve
P|Phobie = Peur intense et irraisonnée
P|Introspection = Observer ses propres pensées
P|Anhédonie = Perte du plaisir
P|Métacognition = Réfléchir à sa façon de penser
P|Habituation = Réagir de moins en moins
P|Alliance = Lien de confiance avec le thérapeute
P|Somatisation = Le corps exprime le mal-être
P|Catharsis = Libération des émotions
O|La pyramide de Maslow, de bas en haut|Besoins physiologiques|Sécurité|Appartenance|Estime|Accomplissement
O|Une expérience en psychologie|Poser une hypothèse|Choisir les participants|Faire passer le test|Analyser les résultats|Conclure
D|Parler m’a vraiment fait du bien.|Je lis un livre sur les biais, on en a tous !|Le jardin zen, c’est ma pause du midi.|Respire quatre secondes, souffle six secondes.`,
droit:`Q|Quelle est la norme la plus haute en France ?|La Constitution|Le décret|L’arrêté|C’est le sommet de la hiérarchie des normes.
Q|À quel âge est-on majeur ?|18 ans|16 ans|21 ans|Depuis la loi de 1974.
Q|Quel tribunal juge les crimes ?|La cour d’assises|Le tribunal de police|Le conseil de prud’hommes|Ou la cour criminelle départementale pour certains crimes.
Q|Qui vote la loi ?|Le Parlement|Le Conseil d’État|Le préfet|L’Assemblée nationale et le Sénat.
Q|Que faut-il pour qu’un contrat soit valable ?|Consentement, capacité, contenu licite et certain|Un notaire et deux témoins|Un timbre fiscal|Article 1128 du Code civil.
Q|Que tranche le conseil de prud’hommes ?|Les litiges entre salarié et employeur|Les divorces|Les crimes|Il est composé de juges élus ou désignés par les partenaires sociaux.
Q|Quelle responsabilité oblige à réparer un dommage causé à autrui ?|La responsabilité civile|La responsabilité morale|La responsabilité politique|Article 1240 du Code civil.
Q|Quelle juridiction contrôle la conformité des lois à la Constitution ?|Le Conseil constitutionnel|La Cour des comptes|Le tribunal judiciaire|Notamment par la QPC depuis 2010.
V|V|Nul n’est censé ignorer la loi.|C’est une fiction nécessaire à son application.
V|F|Un suspect est coupable jusqu’à preuve du contraire.|C’est la présomption d’innocence.
V|V|Une loi pénale plus sévère n’est pas rétroactive.|Principe posé par la Déclaration de 1789.
V|F|La Cour de cassation rejuge les faits.|Elle vérifie seulement l’application du droit.
V|V|Le droit administratif a ses propres tribunaux.|Avec le Conseil d’État au sommet.
V|F|Un contrat oral n’a jamais de valeur.|Il est en principe valable, mais difficile à prouver.
V|V|On peut faire appel d’un jugement.|Le plus souvent en un mois au civil.
V|F|La jurisprudence est votée par le Parlement.|Ce sont les décisions des juges.
P|Plaignant = Celui qui porte plainte
P|Jurisprudence = Ensemble des décisions de justice
P|Prescription = Délai après lequel on ne peut plus agir
P|Usufruit = Droit d’utiliser et de percevoir les revenus
P|Mandat = Pouvoir d’agir au nom de quelqu’un
P|Vice caché = Défaut invisible à l’achat
P|Référé = Procédure d’urgence
P|Quorum = Nombre minimum de votants
P|Abroger = Supprimer une loi
P|Préjudice = Dommage subi
O|Naissance d’une loi|Projet ou proposition|Vote au Parlement|Contrôle éventuel du Conseil constitutionnel|Promulgation|Publication au Journal officiel
O|La hiérarchie des normes, de haut en bas|Constitution|Traités|Lois|Décrets|Arrêtés
D|Mon avocate a plaidé comme une reine.|Commentaire d’arrêt pour demain… souhaite-moi bonne chance.|Toujours lire avant de signer !|Le notaire m’a tout expliqué.`,
prepa:`Q|Quelle est la dérivée de sin(x) ?|cos(x)|−cos(x)|−sin(x)|Et la dérivée de cos(x) est −sin(x).
Q|Que dit la deuxième loi de Newton ?|La somme des forces vaut m × a|L’énergie vaut m × g|La vitesse est toujours constante|Dans un référentiel galiléen.
Q|Quelle est l’unité de la résistance électrique ?|L’ohm|Le volt|Le farad|U = R × I.
Q|Que vaut e⁰ ?|1|0|e|Tout nombre non nul puissance 0 vaut 1.
Q|Un rendement de 1 (100 %) serait…|Impossible en pratique pour un moteur|Courant|Le minimum légal|Une partie de l’énergie est toujours perdue en chaleur.
Q|Que donne l’intégrale de 1/x ?|ln|x| + constante|x² + constante|−1/x² + constante|C’est la primitive du logarithme.
Q|Quel phénomène fait voler un avion ?|La portance|La condensation|La réfraction|Créée par l’écoulement de l’air autour de l’aile.
Q|Combien vaut la vitesse de la lumière ?|Environ 300 000 km/s|Environ 340 m/s|Environ 30 000 km/h|340 m/s, c’est le son dans l’air.
V|V|Une matrice carrée de déterminant non nul est inversible.|C’est une équivalence.
V|F|Le poids et la masse ont la même unité.|Le newton pour le poids, le kilogramme pour la masse.
V|V|Une fonction dérivable est continue.|La réciproque est fausse.
V|F|L’acier est un corps pur.|C’est un alliage de fer et de carbone.
V|V|En série, les résistances s’additionnent.|En parallèle, ce sont les inverses.
V|F|Toute suite bornée converge.|(−1)ⁿ est bornée et ne converge pas.
V|V|La pression augmente avec la profondeur de l’eau.|D’environ 1 bar tous les 10 mètres.
V|F|Un nombre premier a trois diviseurs.|Exactement deux : 1 et lui-même.
P|Vecteur = Grandeur avec direction, sens et norme
P|Couple = Effet de rotation d’une force
P|Inertie = Résistance au changement de mouvement
P|Asymptote = Droite dont la courbe s’approche
P|Fatigue = Rupture après des efforts répétés
P|Fréquence = Nombre d’oscillations par seconde
P|Diode = Laisse passer le courant dans un sens
P|Viscosité = Résistance d’un fluide à couler
P|Barycentre = Point moyen pondéré
P|Capteur = Transforme une grandeur en signal
O|Concevoir un objet|Écrire le cahier des charges|Dessiner des solutions|Fabriquer un prototype|Tester|Améliorer
O|Une démonstration par récurrence|Énoncer la propriété|Vérifier l’initialisation|Supposer vrai au rang n|Démontrer au rang n + 1|Conclure
D|Ma khôlle de maths s’est bien passée !|Le robot a encore perdu un bras…|La soufflerie tourne à 300 km/h ce matin.|Un schéma propre, c’est la moitié du travail.`,
eco:`Q|Que mesure le PIB ?|La richesse produite dans un pays en un an|La dette de l’État|Le prix moyen du pain|C’est la somme des valeurs ajoutées.
Q|Quand la demande monte et l’offre ne bouge pas…|Les prix montent|Les prix baissent|Rien ne change|C’est la loi de l’offre et de la demande.
Q|Que montre un bilan comptable ?|Ce que l’entreprise possède et ce qu’elle doit|Ses ventes du mois|Le nombre de salariés|Actif à gauche, passif à droite, toujours égaux.
Q|Quel taux pilote la Banque centrale ?|Le taux directeur|Le taux de natalité|Le taux d’alcool|Il influence le coût du crédit.
Q|Que sont les charges fixes ?|Des coûts qui ne dépendent pas des ventes|Des coûts proportionnels aux ventes|Les impôts des clients|Le loyer, par exemple.
Q|Que veut dire SWOT ?|Forces, faiblesses, opportunités, menaces|Stock, vente, offre, taxe|Salaires, workflow, objectifs, temps|Un outil pour analyser une situation.
Q|Une entreprise seule sur son marché est en…|Monopole|Concurrence parfaite|Faillite|Avec quelques grandes entreprises, on parle d’oligopole.
Q|Le chiffre d’affaires, c’est…|Le total des ventes hors taxes|Le bénéfice|La trésorerie|Le bénéfice est ce qui reste après toutes les charges.
V|V|L’inflation, c’est la hausse générale des prix.|Elle réduit le pouvoir d’achat si les salaires ne suivent pas.
V|F|Bénéfice et trésorerie, c’est pareil.|On peut être rentable et manquer d’argent en caisse.
V|V|La TVA est payée par le consommateur final.|L’entreprise la collecte pour l’État.
V|F|Une action est un prêt à l’entreprise.|C’est une part de propriété ; le prêt, c’est l’obligation.
V|V|Diversifier réduit le risque.|On ne met pas tous ses œufs dans le même panier.
V|F|Le seuil de rentabilité est le bénéfice maximum.|C’est le point où l’on ne perd ni ne gagne.
V|V|Un amortissement répartit le coût d’un bien sur plusieurs années.|Comme une machine utilisée cinq ans.
V|F|Keynes refusait toute intervention de l’État.|Il la jugeait utile en cas de crise.
P|Marge = Prix de vente moins coût
P|Actif = Ce que possède l’entreprise
P|Dividende = Part du bénéfice versée aux actionnaires
P|Récession = Baisse prolongée de l’activité
P|Externalité = Effet sur d’autres, sans paiement
P|Élasticité = Réaction de la demande au prix
P|Subvention = Aide versée par l’État
P|Liquidité = Facilité à transformer en argent
P|Benchmark = Comparaison avec les meilleurs
P|Segmentation = Découper le marché en groupes
O|Lancer son entreprise|Étudier le marché|Écrire le plan d’affaires|Trouver le financement|Créer la société|Vendre
O|Le compte de résultat, de haut en bas|Chiffre d’affaires|Charges d’exploitation|Résultat d’exploitation|Résultat financier|Résultat net
D|La bourse est dans le vert aujourd’hui !|Mon étude de marché a pris trois semaines.|Le café a augmenté, encore l’inflation…|Je monte ma boîte après le master.`,
lettres:`Q|Qui a écrit « Les Misérables » ?|Victor Hugo|Émile Zola|Gustave Flaubert|Publié en 1862.
Q|Combien de syllabes a un alexandrin ?|12|10|8|Avec souvent une césure au milieu.
Q|« Cette faucille d’or dans le champ des étoiles » est…|Une métaphore|Une comparaison|Une litote|Pas d’outil de comparaison : c’est une métaphore.
Q|Quel siècle est celui des Lumières ?|Le XVIIIe|Le XVIIe|Le XIXe|Voltaire, Rousseau, Diderot, Montesquieu.
Q|Qui est le valet rusé du « Mariage de Figaro » ?|Figaro|Sganarelle|Scapin|Une pièce de Beaumarchais.
Q|Que respecte le théâtre classique ?|L’unité de temps, de lieu et d’action|L’absence de dialogue|Le mélange des genres|Vingt-quatre heures, un lieu, une intrigue.
Q|Qui a écrit « Les Fleurs du mal » ?|Baudelaire|Rimbaud|Verlaine|Le recueil fut condamné en 1857.
Q|Le narrateur omniscient…|Sait tout des personnages|Ne dit que « je »|N’existe qu’au théâtre|On parle aussi de focalisation zéro.
V|V|Molière écrivait des comédies.|Et il les jouait lui-même.
V|F|Un sonnet compte seize vers.|Quatorze : deux quatrains et deux tercets.
V|V|L’oxymore réunit deux mots opposés.|« Cette obscure clarté ».
V|F|Zola est un auteur du Moyen Âge.|Il est le chef de file du naturalisme, au XIXe.
V|V|Une didascalie est une indication de mise en scène.|Elle n’est pas prononcée par les acteurs.
V|F|La fable se finit toujours par une morale écrite.|Elle peut rester sous-entendue.
V|V|Simone de Beauvoir a écrit « Le Deuxième Sexe ».|En 1949.
V|F|Le roman épistolaire est en vers.|Il est fait de lettres.
P|Anaphore = Répétition en début de phrase
P|Euphémisme = Adoucir une idée pénible
P|Incipit = Début d’un roman
P|Protagoniste = Personnage principal
P|Litote = Dire moins pour suggérer plus
P|Monologue = Un personnage parle seul
P|Allitération = Répétition de consonnes
P|Épilogue = Conclusion du récit
P|Pastiche = Imitation d’un style
P|Élégie = Poème de la plainte
O|Le schéma narratif|Situation initiale|Élément perturbateur|Péripéties|Dénouement|Situation finale
O|Du plus ancien au plus récent|La Pléiade|Le classicisme|Les Lumières|Le romantisme|Le surréalisme
D|J’ai pleuré à la fin de « Germinal ».|On joue Molière au théâtre samedi.|Ma dissertation a enfin un plan !|Un bon livre, un café, et la journée est belle.`,
sciences:`Q|Quel organite produit l’énergie de la cellule ?|La mitochondrie|Le ribosome|Le noyau|Elle fabrique l’ATP.
Q|Quelle base remplace la thymine dans l’ARN ?|L’uracile|La guanine|L’adénine|Dans l’ARN, A s’apparie donc avec U.
Q|Quel est le pH d’une solution neutre à 25 °C ?|7|0|14|En dessous, c’est acide ; au-dessus, basique.
Q|Que dégage la photosynthèse ?|Du dioxygène|De l’azote|Du méthane|Elle consomme du CO₂ et de l’eau.
Q|Combien de chromosomes a une cellule humaine ?|46|23|92|23 paires ; les gamètes en ont 23.
Q|Quel est le symbole du sodium ?|Na|So|S|Du latin natrium.
Q|Que sépare une chromatographie ?|Les constituants d’un mélange|Les protons d’un atome|La lumière et le son|Selon leur affinité pour la phase mobile.
Q|Quelle particule est négative ?|L’électron|Le proton|Le neutron|Le proton est positif, le neutron n’a pas de charge.
V|V|L’eau bout à plus basse température en altitude.|Car la pression est plus faible.
V|F|Les bactéries ont un noyau.|Ce sont des procaryotes.
V|V|La mitose donne deux cellules identiques.|La méiose en donne quatre, différentes.
V|F|Un acide a un pH supérieur à 7.|Il est inférieur à 7.
V|V|Une enzyme accélère une réaction sans être consommée.|C’est un catalyseur.
V|F|Le diamant et le graphite n’ont pas les mêmes atomes.|Tous deux sont faits de carbone.
V|V|Un témoin sert à comparer.|Sans lui, on ne peut rien conclure.
V|F|Le Soleil est une planète.|C’est une étoile.
P|Osmose = Passage de l’eau à travers une membrane
P|Isotope = Même élément, nombre de neutrons différent
P|Mole = 6,02 × 10²³ entités
P|Catalyseur = Accélère une réaction
P|Allèle = Version d’un gène
P|Oxydation = Perte d’électrons
P|Pipette = Prélève un volume précis
P|Biotope = Milieu de vie
P|Exothermique = Dégage de la chaleur
P|Phénotype = Caractères observables
O|La démarche scientifique|Observer|Poser une question|Émettre une hypothèse|Expérimenter|Interpréter et conclure
O|Du plus petit au plus grand|Atome|Molécule|Cellule|Tissu|Organe
D|Ma solution est devenue bleue, c’est bon signe !|J’ai vu Saturne au planétarium.|Toujours ses lunettes au labo.|Mon rapport de TP est presque fini.`,
info:`Q|Que veut dire CPU ?|L’unité centrale de calcul|La carte son|Le câble réseau|Le processeur exécute les instructions.
Q|Combien de valeurs peut coder un octet ?|256|8|1 024|2⁸ = 256.
Q|Quelle structure suit la règle « dernier entré, premier sorti » ?|La pile|La file|Le graphe|La file, elle, est « premier entré, premier sorti ».
Q|Quelle est la complexité d’une recherche dichotomique ?|O(log n)|O(n²)|O(1)|On divise la zone de recherche par deux à chaque étape.
Q|À quoi sert Git ?|À suivre les versions du code|À dessiner des logos|À refroidir le processeur|Chacun travaille sur sa branche puis on fusionne.
Q|Que fait un « SELECT » en SQL ?|Il lit des données|Il supprime la table|Il chiffre le disque|Avec WHERE pour filtrer.
Q|Que protège HTTPS en plus de HTTP ?|Les échanges, en les chiffrant|La batterie|L’écran|Grâce au protocole TLS.
Q|Que vaut 1010 en binaire ?|10|12|5|8 + 2 = 10.
V|V|Un algorithme est une suite finie d’étapes.|Comme une recette.
V|F|HTML est un langage de programmation.|C’est un langage de balisage.
V|V|Une fonction récursive s’appelle elle-même.|Avec un cas d’arrêt, sinon elle boucle.
V|F|La mémoire vive garde les données sans courant.|Elle s’efface à l’extinction.
V|V|Un mot de passe doit être haché avant d’être stocké.|Avec un sel, par exemple bcrypt.
V|F|Le Wi-Fi et Internet, c’est la même chose.|Le Wi-Fi n’est que le lien sans fil local.
V|V|Un tableau commence à l’indice 0 en Python.|Comme en C ou en JavaScript.
V|F|Un bug est toujours un virus.|C’est une erreur dans le programme.
P|Variable = Boîte qui garde une valeur
P|Boucle = Répète des instructions
P|API = Porte d’entrée entre deux programmes
P|Phishing = Faux message pour voler des données
P|Cache = Mémoire rapide temporaire
P|Compilateur = Traduit le code en langage machine
P|Pare-feu = Filtre les connexions
P|Adresse IP = Identifiant sur le réseau
P|Cookie = Petit fichier laissé par un site
P|Open source = Code ouvert à tous
O|Livrer une fonctionnalité|Comprendre le besoin|Écrire le code|Tester|Faire relire|Mettre en production
O|Du plus petit au plus grand|Bit|Octet|Kilo-octet|Mégaoctet|Gigaoctet
D|Ça marche sur ma machine, pourtant…|Le data center est tout neuf !|J’ai trouvé le bug : une virgule.|Hackathon ce week-end, tu viens ?`,
lycee:`Q|Quelle est la capitale de l’Australie ?|Canberra|Sydney|Melbourne|Sydney est la plus grande ville.
Q|En quelle année commence la Révolution française ?|1789|1515|1914|Prise de la Bastille le 14 juillet.
Q|Que vaut x si 3x + 6 = 21 ?|5|9|7|3x = 15, donc x = 5.
Q|Quel est le passé simple de « ils prennent » ?|Ils prirent|Ils prenèrent|Ils prendaient|Verbe du troisième groupe en -irent.
Q|Quel théorème concerne le triangle rectangle ?|Pythagore|Thalès|Fermat|Le carré de l’hypoténuse égale la somme des deux autres carrés.
Q|Comment dit-on « je suis allé » en anglais ?|I went|I goed|I have go|Go est un verbe irrégulier : go, went, gone.
Q|Quelle planète est la plus proche du Soleil ?|Mercure|Vénus|Mars|Puis Vénus, la Terre, Mars…
Q|Combien font 25 % de 80 ?|20|25|40|Un quart de 80.
V|V|La Terre tourne autour du Soleil en un an.|Environ 365,25 jours.
V|F|Le Nil coule en Amérique.|Il est en Afrique.
V|V|Dans un triangle, la somme des angles fait 180°.|Toujours.
V|F|« Malgré que » est toujours conseillé à l’écrit.|On préfère « bien que » ou « malgré » + nom.
V|V|La Seconde Guerre mondiale finit en 1945.|Le 8 mai en Europe.
V|F|0,5 est plus petit que 0,45.|0,50 est plus grand que 0,45.
V|V|Un adverbe est invariable.|Sauf « tout » dans certains cas.
V|F|La baleine est un poisson.|C’est un mammifère.
P|Synonyme = Mot de même sens
P|Périmètre = Longueur du contour
P|Démocratie = Le peuple choisit ses dirigeants
P|Équateur = Ligne qui partage la Terre en deux
P|Médiane = Valeur qui partage la série en deux
P|Antonyme = Mot de sens contraire
P|Fraction = Nombre écrit a/b
P|Volcan = Montagne d’où sort la lave
P|Hypothèse = Idée à vérifier
P|Siècle = Cent ans
O|Les grandes périodes|Préhistoire|Antiquité|Moyen Âge|Temps modernes|Époque contemporaine
O|Réussir un devoir|Lire toute la consigne|Faire un brouillon|Construire le plan|Rédiger|Relire
D|Le bac approche, on révise ensemble ?|J’ai eu 17 en histoire !|Le skatepark, c’est après les devoirs.|Relis toujours ta copie.`
};
const C={};
function get(p){p=B[p]?p:'kine';if(C[p])return C[p];const o={q:[],v:[],p:[],o:[],d:[]};
  for(const l of B[p].split('\n')){const k=l[0],a=l.slice(2).split('|');
    if(k==='Q'){if(a.length>5&&/ln$/.test(a[1])){a.splice(1,3,'ln|x| + constante');}o.q.push({q:a[0],a:[a[1],a[2],a[3]],c:0,ex:a[4]});}
    else if(k==='V')o.v.push({ok:a[0]==='V',t:a[1],ex:a[2]});
    else if(k==='P'){const i=a[0].indexOf(' = ');o.p.push([a[0].slice(0,i),a[0].slice(i+3)]);}
    else if(k==='O')o.o.push({t:a[0],s:a.slice(1)});else if(k==='D')o.d=a;}
  return C[p]=o;}
return{get,all:()=>Object.keys(B)};
})();
