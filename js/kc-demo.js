/* =========================================================
   kc-demo.js — v183 (22 déc. 2026) : un petit cours d'exemple par filière (10 questions expliquées + une mini-fiche).
   Chargé seulement quand on en a besoin : KNeed('demo') (kstore.js), appelé par kcDemoFit (kc-onboard.js).
   window.KC_DEMO[filière] = {f: matière, n: cours, md: fiche (Markdown), q: [[question, [4 réponses], n° de la bonne (0 = A), explication], …]}
   « autre » (méthodes de révision) est dans data.js : c'est l'exemple de départ, avant le choix de la filière.
   « kine » = l'ancien cours SDRC I.
   ========================================================= */
window.KC_DEMO={
med:{f:'Cardiologie',n:'Insuffisance cardiaque',md:`# Insuffisance cardiaque

## L'idée
Le cœur n'arrive plus à fournir un débit suffisant, ou n'y arrive qu'au prix de pressions de remplissage élevées.

## Signes
- **Cœur gauche** : dyspnée d'effort, orthopnée, crépitants
- **Cœur droit** : œdèmes des membres inférieurs, turgescence jugulaire, hépatomégalie

## Classer
- **NYHA** I à IV selon la gêne
- **FEVG** : réduite (≤ 40 %), modérément réduite (41 à 49 %), préservée (≥ 50 %)

## Examens clés
BNP ou NT-proBNP, puis échographie cardiaque.`,q:[
['Quel signe évoque le plus une insuffisance cardiaque gauche ?',['Une orthopnée','Une hépatomégalie douloureuse','Une turgescence jugulaire','Une ascite isolée'],0,'La gêne respiratoire en position allongée traduit la congestion pulmonaire, en amont du cœur gauche. Les trois autres signes évoquent le cœur droit.'],
['Un patient est essoufflé au moindre effort (s’habiller) mais va bien au repos. Quel est son stade NYHA ?',['Stade I','Stade II','Stade III','Stade IV'],2,'Stade III : limitation marquée, gêne pour des efforts légers, sans symptôme au repos. Au stade IV, la gêne existe même au repos.'],
['Quel examen de référence confirme le diagnostic et mesure la fraction d’éjection ?',['L’épreuve d’effort','L’échocardiographie','La coronarographie','Le Holter ECG'],1,'L’échocardiographie transthoracique mesure la FEVG et oriente vers la cause.'],
['À quoi sert surtout un dosage de NT-proBNP normal chez un patient essoufflé non traité ?',['À confirmer une embolie pulmonaire','À choisir la dose de diurétique','À prouver une cause valvulaire','À rendre une insuffisance cardiaque peu probable'],3,'Sa force est d’exclure : un taux bas rend le diagnostic peu probable. Un taux élevé n’est pas spécifique.'],
['À partir de quelle FEVG parle-t-on de fraction d’éjection réduite ?',['60 % ou moins','55 % ou moins','40 % ou moins','20 % ou moins'],2,'FEVG ≤ 40 % : réduite ; 41 à 49 % : modérément réduite ; ≥ 50 % : préservée.'],
['Quelle classe de médicaments soulage la congestion sans avoir démontré une baisse de la mortalité ?',['Les diurétiques de l’anse','Les bêtabloquants','Les inhibiteurs de SGLT2','Les antagonistes des minéralocorticoïdes'],0,'Le furosémide améliore les symptômes. Les trois autres classes réduisent la mortalité dans l’insuffisance cardiaque à FEVG réduite.'],
['Quelle est la cause la plus fréquente d’insuffisance cardiaque à FEVG réduite dans les pays occidentaux ?',['L’hyperthyroïdie','La cardiopathie ischémique','L’amylose cardiaque','L’anémie chronique'],1,'La maladie coronarienne arrive en tête, d’où la recherche systématique d’une ischémie.'],
['Quel conseil donner en priorité pour repérer une décompensation à la maison ?',['Boire trois litres d’eau par jour','Arrêter toute activité physique','Doubler le bêtabloquant en cas de fatigue','Se peser régulièrement et signaler une prise de poids rapide'],3,'Une prise de 2 à 3 kg en quelques jours traduit une rétention d’eau. L’activité physique adaptée est au contraire conseillée.'],
['Quel bruit du cœur évoque une insuffisance cardiaque décompensée chez l’adulte ?',['Un claquement d’ouverture mitral','Un frottement péricardique','Un galop protodiastolique (B3)','Un dédoublement de B2 à l’inspiration'],2,'Le B3 traduit un remplissage rapide d’un ventricule défaillant. Le dédoublement inspiratoire de B2 est physiologique.'],
['Quel système hormonal, activé en réponse à la baisse du débit, aggrave la maladie à long terme ?',['L’axe thyréotrope','Le système rénine-angiotensine-aldostérone','Le système insuline-glucagon','L’axe somatotrope'],1,'Il retient l’eau et le sel et favorise le remodelage du cœur : c’est la cible de plusieurs traitements.']]},
dent:{f:'Parodontologie',n:'Les parodontites',md:`# Les parodontites

## L'idée
Maladie inflammatoire liée au biofilm qui **détruit les tissus de soutien** de la dent.

## Gingivite ou parodontite ?
- **Gingivite** : inflammation réversible, sans perte d'attache
- **Parodontite** : perte d'attache clinique et perte osseuse

## Classer (2017)
- **Stade** I à IV : sévérité et complexité
- **Grade** A à C : vitesse de progression

## Facteurs de risque majeurs
Tabac et diabète mal équilibré.`,q:[
['Qu’est-ce qui distingue une parodontite d’une gingivite ?',['La présence de plaque','Le saignement au sondage','La perte d’attache clinique','La rougeur de la gencive'],2,'La gingivite est réversible et sans destruction des tissus de soutien. La perte d’attache signe la parodontite.'],
['Dans la classification de 2017, que décrit le grade (A, B, C) ?',['La vitesse de progression','Le nombre de dents absentes','La profondeur des caries','Le type de bactérie en cause'],0,'Le stade décrit la sévérité et la complexité ; le grade décrit la progression et le risque.'],
['Quel facteur de risque modifiable aggrave le plus une parodontite ?',['Le café','Le tabac','Le bruxisme','Le port de lunettes'],1,'Le tabac augmente la destruction et diminue la réponse au traitement. Il masque aussi le saignement.'],
['Quel instrument mesure la profondeur d’une poche ?',['La sonde 6','La curette de Gracey','Le davier','La sonde parodontale graduée'],3,'La sonde parodontale est graduée en millimètres. La sonde 6 sert surtout à explorer les surfaces dentaires.'],
['Quelle est la première étape du traitement ?',['La chirurgie d’accès','La pose d’implants','La motivation et le contrôle de la plaque','L’antibiothérapie systématique'],2,'Sans contrôle du biofilm par le patient, aucun traitement ne tient. Les antibiotiques ne sont pas systématiques.'],
['Quelle maladie générale a un lien à double sens avec la parodontite ?',['L’hypothyroïdie','Le diabète','La myopie','L’asthme'],1,'Un diabète déséquilibré aggrave la parodontite, et l’inflammation parodontale gêne l’équilibre glycémique.'],
['Quelle bactérie fait partie du « complexe rouge » ?',['Porphyromonas gingivalis','Streptococcus mutans','Lactobacillus casei','Staphylococcus epidermidis'],0,'Le complexe rouge réunit P. gingivalis, T. forsythia et T. denticola. S. mutans est lié à la carie.'],
['En santé parodontale, quelle profondeur de sulcus est habituelle au sondage ?',['5 à 6 mm','7 mm','1 à 3 mm','Plus de 8 mm'],2,'Jusqu’à 3 mm sans saignement, le sulcus est considéré comme sain.'],
['Quel examen d’imagerie évalue le mieux le niveau osseux autour de toutes les dents ?',['Une téléradiographie de profil','Une échographie','Une IRM cérébrale','Un bilan rétroalvéolaire complet'],3,'Le bilan long cône montre le niveau osseux dent par dent avec peu de déformation.'],
['Qu’appelle-t-on atteinte de furcation ?',['Une fracture de la couronne','Une perte osseuse entre les racines d’une dent pluriradiculée','Une carie sous la gencive','Une inflammation de la pulpe'],1,'Elle complique le nettoyage et le pronostic des molaires.']]},
veto:{f:'Pathologie canine',n:'La parvovirose',md:`# La parvovirose canine

## L'idée
Gastro-entérite virale très contagieuse, grave chez le **chiot non vacciné**.

## Mécanisme
Le virus détruit les cellules qui se divisent vite : **cryptes intestinales** et **moelle osseuse**.

## Signes
Abattement, vomissements, diarrhée hémorragique, déshydratation, leucopénie.

## Conduite
Isolement, perfusion, antiémétiques, prévention des surinfections, alimentation précoce.

## Prévention
Vaccination et désinfection à l'**eau de Javel** : le virus résiste des mois.`,q:[
['Quel animal est le plus à risque de forme grave ?',['Le chien âgé vacciné','Le chiot non vacciné','Le chat adulte','La chienne stérilisée'],1,'Le chiot est exposé quand les anticorps maternels baissent et que la vaccination n’est pas complète.'],
['Quelles cellules le parvovirus détruit-il en priorité ?',['Les neurones','Les hépatocytes','Les cellules musculaires','Les cellules à division rapide'],3,'Il lui faut des cellules en phase S : cryptes intestinales, moelle osseuse, tissu lymphoïde.'],
['Quelle anomalie de la numération est typique ?',['Une leucopénie','Une polyglobulie','Une éosinophilie','Une thrombocytose majeure'],0,'L’atteinte de la moelle et la fuite digestive font chuter les globules blancs.'],
['Quelle est la principale voie de contamination ?',['La piqûre de tique','La voie aérienne à distance','La voie oro-fécale','La morsure'],2,'Le virus est excrété en masse dans les selles et persiste dans l’environnement.'],
['Quel désinfectant est efficace contre ce virus sans enveloppe ?',['L’alcool à 70°','L’eau de Javel diluée','Le savon doux','La chlorhexidine seule'],1,'Les virus nus résistent à beaucoup de désinfectants. L’hypochlorite de sodium est la référence.'],
['Quel test rapide utilise-t-on en clinique ?',['Un test ELISA sur les selles','Un frottis vaginal','Un calque cutané','Une bandelette urinaire'],0,'Il recherche les antigènes viraux dans les selles. Un faux négatif reste possible en début ou en fin d’évolution.'],
['Quel est le pilier du traitement ?',['Les corticoïdes à forte dose','La chirurgie digestive','La fluidothérapie','Le jeûne d’une semaine'],2,'Corriger la déshydratation et les troubles électrolytiques sauve l’animal. La reprise précoce de l’alimentation est favorable.'],
['Pourquoi répète-t-on les injections vaccinales chez le chiot ?',['Parce que le vaccin est trop faible','Pour éviter les vers','Pour stimuler la croissance','Parce que les anticorps maternels peuvent neutraliser le vaccin'],3,'La durée de cette interférence varie d’un chiot à l’autre : on répète jusqu’à 16 semaines ou plus.'],
['Quelle complication redoute-t-on à cause de la barrière intestinale abîmée ?',['Une cataracte','Un sepsis par translocation bactérienne','Une rupture ligamentaire','Une insuffisance thyroïdienne'],1,'Muqueuse détruite et leucopénie : les bactéries digestives passent dans le sang.'],
['Un chiot suspect arrive à la clinique. Que fait-on d’abord ?',['On le place en salle d’attente','On le vaccine aussitôt','On l’isole des autres animaux','On le rend sans examen'],2,'L’isolement protège les autres patients avant même la confirmation.']]},
inf:{f:'UE 2.11 Pharmacologie',n:'Les anticoagulants',md:`# Les anticoagulants

## Trois familles
- **Héparines** (injectables) : HNF, HBPM
- **AVK** (oraux) : warfarine, fluindione
- **AOD** (oraux) : apixaban, rivaroxaban, dabigatran

## Surveiller
- AVK → **INR** (cible habituelle 2 à 3)
- Héparines → **plaquettes** selon le risque (TIH)
- Tous → saignements et fonction rénale

## Antidotes
HNF : protamine. AVK : vitamine K, et PPSB en urgence.`,q:[
['Quel examen surveille un traitement par AVK ?',['L’INR','La glycémie','La CRP','La natrémie'],0,'L’INR mesure l’effet des AVK. Sa cible habituelle se situe entre 2 et 3.'],
['Quel est l’antidote de l’héparine non fractionnée ?',['La vitamine K','La naloxone','Le sulfate de protamine','Le flumazénil'],2,'La protamine neutralise l’HNF. La vitamine K agit contre les AVK.'],
['Quelle complication fait surveiller les plaquettes sous héparine ?',['L’hypokaliémie','La thrombopénie induite par l’héparine','L’hyperglycémie','L’anémie ferriprive'],1,'La TIH est rare mais grave : elle provoque paradoxalement des thromboses.'],
['Où injecte-t-on classiquement une HBPM préventive ?',['Dans le deltoïde','En intradermique','Dans une veine du pied','En sous-cutané dans l’abdomen, à distance de l’ombilic'],3,'On fait un pli cutané maintenu pendant l’injection, sans masser ensuite, en alternant les côtés.'],
['Quel médicament appartient aux anticoagulants oraux directs ?',['L’apixaban','La warfarine','L’énoxaparine','Le clopidogrel'],0,'L’apixaban inhibe directement le facteur Xa. Le clopidogrel est un antiagrégant plaquettaire.'],
['Un patient sous AVK a un INR à 6 sans saignement. Que fait l’infirmier ?',['Il donne une dose de plus','Il attend la prochaine consultation','Il prévient sans attendre le médecin','Il injecte de la protamine'],2,'Le risque hémorragique est élevé : la conduite (saut de prise, vitamine K) relève d’une prescription.'],
['Quel conseil alimentaire donner sous AVK ?',['Supprimer tous les légumes','Garder des apports réguliers en vitamine K','Manger des choux à volonté','Jeûner la veille de l’INR'],1,'Ce sont les variations qui déséquilibrent l’INR. Une alimentation variée et régulière convient.'],
['Quel antalgique est à éviter en automédication sous anticoagulant ?',['Le paracétamol à dose usuelle','Une poche de froid','Le phloroglucinol','L’ibuprofène'],3,'Les AINS augmentent le risque de saignement, surtout digestif.'],
['Quel signe doit faire consulter en urgence ?',['Des selles noires et malodorantes','Une légère soif','Un bâillement fréquent','Des ongles cassants'],0,'Le méléna traduit un saignement digestif haut.'],
['Quelle fonction faut-il évaluer avant un AOD ?',['La fonction auditive','La fonction rénale','La fonction thyroïdienne','La fonction olfactive'],1,'Les AOD sont éliminés en partie par le rein : la dose et l’indication en dépendent.']]},
pharma:{f:'Pharmacologie',n:'Les antibiotiques',md:`# Les antibiotiques

## Cibles
- **Paroi** : bêtalactamines, glycopeptides
- **Ribosome** : macrolides, aminosides, cyclines
- **ADN** : fluoroquinolones

## Vocabulaire
- **CMI** : plus petite concentration qui inhibe la croissance
- **Temps-dépendant** : bêtalactamines
- **Concentration-dépendant** : aminosides

## Résistances
Enzymes (bêtalactamases), cible modifiée (SARM), efflux, imperméabilité.`,q:[
['Quelle est la cible des bêtalactamines ?',['Le ribosome 30S','L’ADN gyrase','La synthèse de la paroi bactérienne','La membrane mitochondriale'],2,'Elles se fixent sur les PLP, des enzymes qui assemblent le peptidoglycane.'],
['Quel est le rôle de l’acide clavulanique ?',['Inhiber des bêtalactamases','Ralentir l’élimination rénale','Masquer le goût','Tuer les champignons'],0,'Il protège l’amoxicilline de certaines enzymes bactériennes. Son activité propre est très faible.'],
['Que signifie CMI ?',['Coefficient moyen d’ionisation','Concentration maximale injectable','Cycle métabolique intestinal','Concentration minimale inhibitrice'],3,'C’est la plus faible concentration qui empêche la croissance visible de la bactérie.'],
['Quelle famille est concentration-dépendante ?',['Les pénicillines','Les aminosides','Les céphalosporines','Les carbapénèmes'],1,'On vise un pic élevé, souvent en une injection par jour. Les bêtalactamines dépendent du temps passé au-dessus de la CMI.'],
['Quel effet indésirable est typique des aminosides ?',['Une toxicité rénale et auditive','Une rupture du tendon d’Achille','Une coloration des dents','Une gynécomastie'],0,'Néphrotoxicité et ototoxicité imposent des traitements courts et un suivi des taux.'],
['Quelle famille expose à des tendinopathies ?',['Les macrolides','Les glycopeptides','Les fluoroquinolones','Les pénicillines'],2,'Le risque augmente avec l’âge et les corticoïdes.'],
['Pourquoi les cyclines sont-elles évitées chez le jeune enfant ?',['Elles donnent de la fièvre','Elles colorent durablement les dents','Elles bloquent la croissance des cheveux','Elles provoquent une surdité'],1,'Elles se fixent au calcium des dents en formation. Le seuil habituel est de 8 ans.'],
['Quel mécanisme explique la résistance du SARM à la méticilline ?',['Une capsule plus épaisse','Une absence de ribosomes','Une PLP modifiée (PLP2a)','Une sporulation'],2,'Le gène mecA code une PLP2a peu affine pour les bêtalactamines.'],
['Quel antibiotique donne un effet antabuse avec l’alcool ?',['L’amoxicilline','L’azithromycine','La vancomycine','Le métronidazole'],3,'L’alcool est déconseillé pendant le traitement et juste après.'],
['Quelle interaction est fréquente avec la clarithromycine ?',['Une inhibition du CYP3A4','Une induction du CYP2D6','Une chélation du fer seulement','Aucune interaction connue'],0,'Elle augmente les taux de nombreux médicaments, comme certaines statines ou la colchicine.']]},
sf:{f:'Obstétrique',n:'La grossesse normale',md:`# La grossesse normale

## Repères
- Durée : **41 semaines d'aménorrhée** (SA) en France
- Terme atteint à partir de **37 SA**
- 3 échographies proposées : vers 12, 22 et 32 SA

## Changements maternels
Volume sanguin et débit cardiaque augmentent, hémodilution, tension qui baisse au 2e trimestre.

## À dépister
Prééclampsie, diabète gestationnel, infections, allo-immunisation Rhésus.`,q:[
['À partir de quel terme une naissance n’est-elle plus prématurée ?',['32 SA','35 SA','37 SA','41 SA'],2,'La prématurité concerne les naissances avant 37 semaines d’aménorrhée.'],
['Quelle hormone est dosée dans les tests de grossesse ?',['La progestérone','La bêta-hCG','La prolactine','L’ocytocine'],1,'Elle est produite par le trophoblaste dès l’implantation.'],
['Pourquoi conseille-t-on l’acide folique avant la conception ?',['Pour prévenir les anomalies de fermeture du tube neural','Pour éviter les nausées','Pour déclencher l’ovulation','Pour prévenir les vergetures'],0,'Le tube neural se ferme très tôt, souvent avant que la grossesse soit connue.'],
['Comment évolue normalement la tension au 2e trimestre ?',['Elle double','Elle reste au-dessus de 140/90','Elle devient imprévisible','Elle baisse légèrement'],3,'Les résistances vasculaires diminuent sous l’effet hormonal.'],
['À quel moment se fait l’échographie de datation ?',['Entre 4 et 6 SA','Entre 11 et 13 SA + 6 jours','Entre 20 et 25 SA','Après 32 SA'],1,'On mesure alors la longueur cranio-caudale, et la clarté nucale.'],
['Quelle association doit faire penser à une prééclampsie ?',['Fièvre et toux','Prurit et constipation','Hypertension et protéinurie après 20 SA','Nausées et fringales'],2,'Céphalées, troubles visuels et douleur en barre épigastrique sont des signes de gravité.'],
['À qui propose-t-on une prévention par immunoglobulines anti-D ?',['Aux femmes Rhésus négatif avec un fœtus Rhésus positif ou inconnu','À toutes les femmes Rhésus positif','Aux femmes de plus de 35 ans','Aux femmes allergiques'],0,'Elle évite la fabrication d’anticorps dangereux pour les grossesses suivantes.'],
['Pourquoi l’hémoglobine baisse-t-elle un peu pendant la grossesse ?',['Par perte de sang quotidienne','Par destruction des globules rouges','Par arrêt de la moelle','Par hémodilution'],3,'Le volume plasmatique augmente plus que la masse de globules rouges.'],
['Quel est le rythme cardiaque fœtal de base habituel ?',['60 à 80 battements par minute','110 à 160 battements par minute','170 à 200 battements par minute','40 à 60 battements par minute'],1,'En dessous de 110 on parle de bradycardie, au-dessus de 160 de tachycardie.'],
['Quel organe assure les échanges entre la mère et le fœtus ?',['Le col utérin','Le liquide amniotique','Le placenta','La vésicule ombilicale'],2,'Il assure les échanges gazeux et nutritifs, et une fonction hormonale.']]},
psy:{f:'Psychologie cognitive',n:'La mémoire de travail',md:`# La mémoire de travail

## Définition
Système qui **maintient et manipule** des informations pendant quelques secondes.

## Modèle de Baddeley
- **Administrateur central** : attention
- **Boucle phonologique** : sons, mots
- **Calepin visuo-spatial** : images, positions
- **Buffer épisodique** (ajouté en 2000)

## À retenir
Capacité limitée : 7 ± 2 pour Miller (1956), plutôt 4 pour Cowan (2001). Le **regroupement** (chunking) aide.`,q:[
['Qu’est-ce qui distingue la mémoire de travail d’un simple stockage à court terme ?',['Sa durée illimitée','La manipulation de l’information','Son caractère inconscient','Sa localisation dans la moelle épinière'],1,'Elle maintient et transforme l’information, par exemple pour un calcul mental.'],
['Qui a proposé le modèle à plusieurs composantes en 1974 ?',['Baddeley et Hitch','Freud et Breuer','Piaget et Inhelder','Watson et Rayner'],0,'Leur modèle remplace l’idée d’un magasin à court terme unique.'],
['Quelle composante retient un numéro de téléphone que l’on se répète ?',['Le calepin visuo-spatial','L’administrateur central','La boucle phonologique','La mémoire procédurale'],2,'Elle contient un stock phonologique et un mécanisme de répétition.'],
['Quel composant a été ajouté en 2000 ?',['Le registre sensoriel','La mémoire sémantique','Le filtre attentionnel','Le buffer épisodique'],3,'Il relie les informations de sources différentes et la mémoire à long terme.'],
['Quel empan Miller propose-t-il en 1956 ?',['7 ± 2 éléments','2 ± 1 éléments','15 ± 3 éléments','20 éléments'],0,'Des travaux plus récents, dont ceux de Cowan, l’estiment plutôt autour de 4.'],
['Retenir « 1789 » comme une date et non comme quatre chiffres, c’est…',['Un amorçage','Un conditionnement','Un regroupement (chunking)','Un oubli actif'],2,'Regrouper en unités qui ont du sens réduit la charge.'],
['Quelle tâche mesure classiquement la mémoire de travail ?',['Le test de Rorschach','L’empan de chiffres à l’envers','Le test des bâtonnets d’allumettes','L’épreuve d’acuité visuelle'],1,'Répéter à l’envers oblige à maintenir et à manipuler.'],
['Qu’est-ce que l’effet de longueur des mots ?',['Les mots longs sont mieux lus','Les mots courts sont plus rares','Les mots longs sont plus concrets','On retient moins de mots longs que de mots courts'],3,'Les mots longs prennent plus de temps à répéter mentalement.'],
['Quelle région cérébrale est particulièrement impliquée ?',['Le cortex préfrontal','Le bulbe rachidien','Le cervelet seul','La glande pinéale'],0,'Le cortex préfrontal dorsolatéral, en lien avec le cortex pariétal, soutient le maintien et le contrôle.'],
['Quelle situation surcharge le plus la mémoire de travail ?',['Écouter une chanson connue','Marcher sur un trottoir','Suivre une consigne en faisant un calcul mental','Regarder un paysage'],2,'Deux tâches contrôlées se disputent les mêmes ressources attentionnelles.']]},
droit:{f:'Droit des obligations',n:'La formation du contrat',md:`# La formation du contrat (droit français)

## Trois conditions (art. 1128 C. civ.)
1. Le **consentement** des parties
2. Leur **capacité** de contracter
3. Un **contenu licite et certain**

## La rencontre des volontés
- **Offre** : ferme et précise
- **Acceptation** : pure et simple
- Contrat conclu à la **réception** de l'acceptation (art. 1121)

## Vices du consentement
**Erreur, dol, violence** → nullité relative, action en 5 ans.`,q:[
['Quelles sont les conditions de validité du contrat selon l’article 1128 du Code civil ?',['Un écrit, un notaire et un prix','Consentement, capacité, contenu licite et certain','Une cause, un témoin et une signature','La bonne foi et l’enregistrement'],1,'Depuis la réforme de 2016, la cause ne figure plus parmi ces conditions.'],
['Quel élément fait d’une proposition une véritable offre ?',['Elle est publiée au Journal officiel','Elle est faite devant témoin','Elle est acceptée','Elle est ferme et précise'],3,'Elle comprend les éléments essentiels du contrat et la volonté d’être lié. À défaut, c’est une invitation à négocier.'],
['Quand le contrat est-il conclu entre personnes éloignées ?',['Quand l’acceptation parvient à l’offrant','Quand l’offre est rédigée','Quand le prix est payé','Un mois après l’offre'],0,'L’article 1121 retient la théorie de la réception.'],
['Paul accepte l’offre de vente, mais demande un prix plus bas. Que vaut sa réponse ?',['Une acceptation définitive','Une rétractation','Une contre-proposition','Un dol'],2,'L’acceptation doit être pure et simple. Une réponse non conforme à l’offre constitue une offre nouvelle (art. 1118).'],
['Lequel est un vice du consentement ?',['Le dol','La force majeure','La novation','L’exception d’inexécution'],0,'Les trois vices sont l’erreur, le dol et la violence (art. 1130).'],
['Le vendeur cache volontairement une information qu’il sait décisive. De quoi s’agit-il ?',['D’une violence','D’une réticence dolosive','D’une lésion','D’un cas fortuit'],1,'L’article 1137 assimile au dol la dissimulation intentionnelle d’une information déterminante.'],
['Quelle est la sanction d’un vice du consentement ?',['La caducité automatique','Une amende civile','La nullité absolue','La nullité relative'],3,'Elle protège un intérêt privé : seule la partie protégée peut l’invoquer.'],
['Quel est le délai de droit commun pour agir en nullité ?',['Six mois','Trente ans','Cinq ans','Deux mois'],2,'C’est le délai de l’article 2224. En cas de dol ou d’erreur, il court à partir de leur découverte.'],
['Quelle erreur n’est, en principe, pas une cause de nullité ?',['L’erreur sur une qualité essentielle de la chose','L’erreur sur la simple valeur','L’erreur provoquée par un dol','L’erreur sur la qualité essentielle du cocontractant dans un contrat conclu en considération de la personne'],1,'L’erreur sur la valeur n’est pas retenue seule (art. 1136).'],
['Comment doivent se dérouler les négociations précontractuelles ?',['Toujours par écrit','Devant un juge','De bonne foi','En moins de quinze jours'],2,'L’article 1112 consacre la liberté de négocier et la bonne foi. Une rupture fautive engage la responsabilité de son auteur.']]},
prepa:{f:'Physique',n:'Mécanique du point',md:`# Mécanique du point

## Lois de Newton
1. **Inertie** : force totale nulle → vitesse constante (référentiel galiléen)
2. **PFD** : $\\sum \\vec F = m\\vec a$
3. **Actions réciproques**

## Énergie
- $E_c = \\frac{1}{2}mv^2$
- Pesanteur : $E_p = mgz$
- Ressort : $E_p = \\frac{1}{2}k(\\ell-\\ell_0)^2$
- Théorème : $\\Delta E_c = \\sum W$

## Oscillateur
Masse-ressort : $\\omega_0 = \\sqrt{k/m}$`,q:[
['Dans quel référentiel la deuxième loi de Newton s’écrit-elle sans force d’inertie ?',['Dans un référentiel tournant','Dans un référentiel galiléen','Dans n’importe quel référentiel','Dans un référentiel accéléré'],1,'Ailleurs, il faut ajouter les forces d’inertie d’entraînement et de Coriolis.'],
['Un mobile décrit un cercle à vitesse de norme constante. Son accélération est…',['Nulle','Tangente à la trajectoire','Verticale','Dirigée vers le centre'],3,'Il reste l’accélération normale $v^2/R$, centripète.'],
['Quelle est la pulsation propre d’un système masse-ressort horizontal ?',['$\\sqrt{k/m}$','$\\sqrt{m/k}$','$k/m$','$mk$'],0,'L’équation $\\ddot x + (k/m)x = 0$ donne $\\omega_0^2 = k/m$.'],
['Une bille est lâchée sans vitesse de 5 m dans le vide ($g$ = 10 m/s²). Quelle est sa vitesse au sol ?',['5 m/s','50 m/s','10 m/s','7 m/s'],2,'$v = \\sqrt{2gh} = \\sqrt{100}$ = 10 m/s.'],
['On double la vitesse d’un point. Son énergie cinétique est…',['Multipliée par 4','Multipliée par 2','Inchangée','Divisée par 2'],0,'L’énergie cinétique dépend du carré de la vitesse.'],
['Quelle force ne travaille pas lors d’un glissement sur un support fixe ?',['Le poids','La réaction normale du support','Le frottement solide','La force de rappel d’un ressort'],1,'Elle reste perpendiculaire au déplacement.'],
['Quand l’énergie mécanique d’un point se conserve-t-elle ?',['Toujours','Quand il y a des frottements','Quand la masse est petite','Quand seules des forces conservatives travaillent'],3,'Le travail des forces non conservatives est égal à la variation d’énergie mécanique.'],
['Quelle est la période des petites oscillations d’un pendule simple de longueur $\\ell$ ?',['$2\\pi\\sqrt{g/\\ell}$','$2\\pi \\ell/g$','$2\\pi\\sqrt{\\ell/g}$','$\\pi\\sqrt{\\ell g}$'],2,'Elle ne dépend pas de la masse.'],
['Un tir est fait dans le vide depuis le sol, sur terrain plat. Quel angle donne la plus grande portée ?',['30°','45°','60°','90°'],1,'La portée $v_0^2\\sin(2\\alpha)/g$ est maximale quand $2\\alpha$ = 90°.'],
['Pour une force centrale, quelle grandeur se conserve ?',['Le moment cinétique par rapport au centre','La vitesse','La quantité de mouvement','L’altitude'],0,'Le moment de la force est nul : le mouvement est plan et suit la loi des aires.']]},
eco:{f:'Microéconomie',n:'L’offre et la demande',md:`# L'offre et la demande

## Les courbes
- **Demande** : baisse quand le prix monte
- **Offre** : monte avec le prix
- **Équilibre** : quantité offerte = quantité demandée

## Déplacement ou mouvement ?
- Le **prix du bien** change → on se déplace **le long** de la courbe
- Autre chose change (revenu, goûts, coûts) → **la courbe** se déplace

## Élasticité-prix
Variation de la quantité en % ÷ variation du prix en %.`,q:[
['Que se passe-t-il si le prix fixé est au-dessus du prix d’équilibre ?',['Une pénurie','Un excès d’offre','Une hausse de la demande','Rien du tout'],1,'À ce prix, les vendeurs offrent plus que ce que les acheteurs veulent.'],
['Le prix du café augmente. Que devient la demande de thé, un bien substituable ?',['Elle augmente','Elle baisse','Elle devient nulle','Elle ne peut pas changer'],0,'Les consommateurs se reportent vers le substitut : la courbe de demande de thé se déplace vers la droite.'],
['Le prix baisse de 10 % et la quantité demandée monte de 20 %. Quelle est l’élasticité-prix ?',['−0,5','−10','−2','+30'],2,'20 % ÷ (−10 %) = −2 : la demande est élastique.'],
['Si la demande est élastique, une hausse du prix…',['Augmente la recette','Ne change pas la quantité','Augmente la demande','Diminue la recette totale'],3,'La quantité baisse plus que le prix ne monte, en proportion.'],
['Qu’est-ce qui déplace la courbe d’offre vers la droite ?',['Une hausse du prix du bien','Un progrès technique qui baisse les coûts','Une hausse des salaires versés','Une baisse du revenu des clients'],1,'Une hausse du prix du bien fait seulement se déplacer le long de la courbe.'],
['Comment appelle-t-on un bien dont la demande baisse quand le revenu augmente ?',['Un bien inférieur','Un bien de luxe','Un bien public','Un bien complémentaire'],0,'Son élasticité-revenu est négative.'],
['Un prix plafond est fixé sous le prix d’équilibre. Quelle est la conséquence attendue ?',['Un excès d’offre','Une hausse de l’offre','Une pénurie','Un prix plus élevé sur ce marché'],2,'La quantité demandée dépasse la quantité offerte.'],
['Qu’est-ce que le surplus du consommateur ?',['Ses économies annuelles','Le bénéfice du vendeur','La TVA payée','L’écart entre ce qu’il était prêt à payer et ce qu’il paie'],3,'Sur le graphique, c’est l’aire entre la courbe de demande et le prix.'],
['Le prix de l’essence monte. Que devient la demande de grosses voitures, un bien complémentaire ?',['Elle augmente','Elle diminue','Elle double','Elle est fixée par l’État'],1,'Deux biens complémentaires se consomment ensemble : leur élasticité croisée est négative.'],
['Quelle condition caractérise la concurrence parfaite ?',['Un seul vendeur','Des produits tous différents','De nombreux acheteurs et vendeurs sans pouvoir sur le prix','Une entrée interdite sur le marché'],2,'Chacun prend le prix du marché comme donné.']]},
lettres:{f:'Littérature française',n:'Le roman au XIXe siècle',md:`# Le roman au XIXe siècle

## Romantisme
Le moi, la passion, l'histoire : **Hugo**, Chateaubriand.

## Réalisme
Montrer la société telle qu'elle est : **Balzac**, **Stendhal**, **Flaubert**.

## Naturalisme
Méthode inspirée des sciences, hérédité et milieu : **Zola**, Maupassant.

## Procédés à repérer
Focalisation, **discours indirect libre**, description, personnage type.`,q:[
['Quel ensemble romanesque est l’œuvre de Balzac ?',['Les Rougon-Macquart','À la recherche du temps perdu','La Comédie humaine','Les Misérables'],2,'Il y organise près de quatre-vingt-dix œuvres en un tableau de la société, avec des personnages qui reviennent.'],
['Quel auteur est le chef de file du naturalisme ?',['Émile Zola','Alfred de Musset','Victor Hugo','Gérard de Nerval'],0,'Il en expose la théorie dans « Le Roman expérimental » (1880).'],
['Dans quel roman suit-on Julien Sorel ?',['Germinal','Le Rouge et le Noir','Bel-Ami','Le Père Goriot'],1,'Le roman de Stendhal paraît en 1830.'],
['Quel procédé mêle la voix du narrateur et les pensées du personnage, sans verbe introducteur ?',['Le discours direct','Le monologue théâtral','La prétérition','Le discours indirect libre'],3,'Flaubert en fait un usage célèbre dans « Madame Bovary ».'],
['Pourquoi Flaubert est-il jugé en 1857 ?',['Pour outrage à la morale à cause de « Madame Bovary »','Pour plagiat','Pour dettes','Pour un pamphlet contre l’Empereur'],0,'Il est acquitté. La même année, Baudelaire est condamné pour « Les Fleurs du mal ».'],
['Quel sujet « Germinal » met-il en scène ?',['La vie de cour','Une grève de mineurs','Un voyage en mer','La guerre de Troie'],1,'Le roman de Zola (1885) se déroule dans un bassin minier du Nord.'],
['Qu’est-ce que la focalisation interne ?',['Le narrateur sait tout','Le récit est écrit au présent','L’histoire est vue à travers un personnage','Le narrateur s’adresse au lecteur'],2,'Le lecteur ne sait que ce que perçoit ou pense ce personnage.'],
['Quel auteur a écrit « Bel-Ami » ?',['Stendhal','George Sand','Honoré de Balzac','Guy de Maupassant'],3,'Paru en 1885, il raconte l’ascension de Georges Duroy dans la presse parisienne.'],
['Que veut montrer Zola avec les Rougon-Macquart ?',['L’influence de l’hérédité et du milieu sur une famille','La vie des rois de France','Un monde imaginaire','Ses souvenirs d’enfance'],0,'Le cycle de vingt romans porte en sous-titre l’histoire d’une famille sous le Second Empire.'],
['Quel roman de Hugo a pour héros Jean Valjean ?',['Notre-Dame de Paris','Quatrevingt-treize','Les Misérables','L’Homme qui rit'],2,'Le roman est publié en 1862, pendant l’exil de Hugo.']]},
sciences:{f:'Biologie cellulaire',n:'La mitose',md:`# La mitose

## L'idée
Une cellule mère donne **deux cellules filles génétiquement identiques**.

## Les étapes
1. **Prophase** : chromosomes condensés
2. **Prométaphase** : l'enveloppe nucléaire disparaît
3. **Métaphase** : plaque équatoriale
4. **Anaphase** : les chromatides sœurs se séparent
5. **Télophase** : les noyaux se reforment

Puis **cytocinèse**. L'ADN a été copié avant, en **phase S**.`,q:[
['À quel moment l’ADN est-il répliqué ?',['En prophase','En métaphase','En anaphase','En phase S de l’interphase'],3,'Quand la mitose commence, chaque chromosome a déjà deux chromatides sœurs.'],
['Pendant quelle étape les chromosomes s’alignent-ils au milieu de la cellule ?',['La métaphase','La prophase','La télophase','La phase G1'],0,'Ils forment la plaque équatoriale. C’est l’étape choisie pour réaliser un caryotype.'],
['Que se passe-t-il en anaphase ?',['L’ADN se réplique','Les chromatides sœurs se séparent','L’enveloppe nucléaire se reforme','Les chromosomes homologues s’apparient'],1,'La cohésine est coupée et les chromatides migrent vers les pôles.'],
['Une cellule humaine à 46 chromosomes fait une mitose. Combien en ont les cellules filles ?',['23','92','46','44'],2,'La mitose conserve le nombre de chromosomes. La méiose le divise par deux.'],
['De quoi est formé le fuseau mitotique ?',['De microtubules','De filaments d’actine','De collagène','De kératine'],0,'Ce sont des polymères de tubuline.'],
['Sur quelle structure du chromosome le fuseau s’attache-t-il ?',['Le télomère','Le kinétochore','Le nucléole','Le ribosome'],1,'Ce complexe protéique se forme au niveau du centromère.'],
['Quel médicament anticancéreux bloque la dépolymérisation des microtubules ?',['L’aspirine','La pénicilline','L’insuline','Le paclitaxel'],3,'Le fuseau devient figé et la cellule ne peut plus terminer sa mitose.'],
['Comment se fait la cytocinèse d’une cellule animale ?',['Par une plaque cellulaire','Par éclatement de la membrane','Par un anneau contractile d’actine et de myosine','Par une paroi de cellulose'],2,'L’anneau resserre la membrane. La plaque cellulaire concerne les cellules végétales.'],
['Quel point de contrôle empêche l’anaphase si un chromosome est mal attaché ?',['Le point de contrôle du fuseau','Le point de restriction G1','Le contrôle de la phase G0','Le contrôle de la traduction'],0,'Il retient le complexe APC/C tant que tous les kinétochores ne sont pas attachés.'],
['Dans quel but un organisme pluricellulaire utilise-t-il la mitose ?',['Pour fabriquer les gamètes humains','Pour grandir et renouveler ses tissus','Pour créer de la diversité génétique','Pour digérer les protéines'],1,'Les gamètes et le brassage génétique relèvent de la méiose.']]},
info:{f:'Algorithmique',n:'Les algorithmes de tri',md:`# Les algorithmes de tri

| Tri | Moyenne | Pire cas | Stable |
|---|---|---|---|
| Insertion | O(n²) | O(n²) | oui |
| Fusion | O(n log n) | O(n log n) | oui |
| Rapide | O(n log n) | O(n²) | non |
| Tas | O(n log n) | O(n log n) | non |

## Stable ?
Deux éléments égaux gardent leur ordre de départ.

## Limite
Un tri par comparaisons demande au moins de l'ordre de **n log n** comparaisons dans le pire cas.`,q:[
['Quelle est la complexité du tri fusion dans le pire cas ?',['O(n)','O(n²)','O(n log n)','O(log n)'],2,'On coupe log n fois, et chaque niveau de fusion coûte n.'],
['Quand le tri rapide atteint-il O(n²) ?',['Quand les partitions sont très déséquilibrées','Quand le tableau est petit','Quand le pivot est la médiane','Quand toutes les clés sont des entiers'],0,'Par exemple avec le premier élément pour pivot sur un tableau déjà trié. Un pivot aléatoire rend ce cas improbable.'],
['Que veut dire « tri stable » ?',['Il ne plante jamais','Il garde l’ordre de départ des éléments égaux','Il utilise peu de mémoire','Il a toujours la même durée'],1,'C’est utile pour trier par nom, puis par note, sans perdre le premier ordre.'],
['Quel tri est très efficace sur un tableau presque trié ?',['Le tri par sélection','Le tri par tas','Le tri rapide avec le premier élément pour pivot','Le tri par insertion'],3,'Peu de décalages sont nécessaires : on s’approche de O(n).'],
['Combien de mémoire supplémentaire demande un tri fusion classique sur un tableau ?',['O(n)','O(1)','O(n²)','Aucune'],0,'Il faut un tableau auxiliaire pour fusionner.'],
['Sur quelle structure repose le tri par tas ?',['Une table de hachage','Un tas binaire','Une liste doublement chaînée','Un graphe orienté'],1,'On extrait le maximum n fois, chaque extraction coûtant O(log n).'],
['Quelle condition faut-il pour utiliser une recherche dichotomique ?',['Un tableau de taille paire','Des valeurs toutes différentes','Un tableau trié','Un tableau d’entiers'],2,'On élimine la moitié des éléments à chaque étape, soit O(log n).'],
['Quel tri n’utilise pas de comparaisons entre éléments ?',['Le tri à bulles','Le tri fusion','Le tri rapide','Le tri par comptage'],3,'Il compte les occurrences : O(n + k) pour des entiers entre 0 et k.'],
['Quelle stratégie suit le tri fusion ?',['Diviser pour régner','La programmation dynamique','L’algorithme glouton','Le retour sur trace'],0,'On divise, on trie chaque moitié, puis on combine.'],
['Combien de comparaisons fait le tri par sélection sur n éléments ?',['n','n(n − 1)/2','n log n','2n'],1,'La somme (n − 1) + (n − 2) + … + 1 vaut n(n − 1)/2, quel que soit l’ordre de départ.']]},
lycee:{f:'Mathématiques',n:'Les suites',md:`# Les suites

## Arithmétique (raison r)
- $u_{n+1} = u_n + r$
- $u_n = u_0 + nr$

## Géométrique (raison q)
- $u_{n+1} = q \\times u_n$
- $u_n = u_0 \\times q^n$

## Sommes
- $1 + 2 + … + n = \\frac{n(n+1)}{2}$
- $1 + q + … + q^n = \\frac{1-q^{n+1}}{1-q}$ si $q \\neq 1$

## Limite de $q^n$
Si $-1 < q < 1$, la limite est 0. Si $q > 1$, elle est $+\\infty$.`,q:[
['La suite 3, 7, 11, 15… est…',['Géométrique de raison 4','Arithmétique de raison 4','Constante','Décroissante'],1,'On ajoute 4 à chaque étape.'],
['$(u_n)$ est arithmétique avec $u_0$ = 5 et $r$ = 3. Combien vaut $u_{10}$ ?',['30','53','35','15'],2,'$u_{10}$ = 5 + 10 × 3 = 35.'],
['$(v_n)$ est géométrique avec $v_0$ = 2 et $q$ = 3. Combien vaut $v_3$ ?',['54','18','11','24'],0,'$v_3$ = 2 × 3³ = 2 × 27 = 54.'],
['Un prix augmente de 5 % par an. Quelle est la raison de la suite géométrique ?',['0,05','5','1,5','1,05'],3,'Augmenter de 5 %, c’est multiplier par 1 + 5/100 = 1,05.'],
['Combien vaut 1 + 2 + 3 + … + 100 ?',['5 050','10 100','5 000','1 000'],0,'100 × 101 ÷ 2 = 5 050.'],
['Quelle est la limite de $0{,}8^n$ quand $n$ tend vers l’infini ?',['1','$+\\infty$','0','0,8'],2,'Quand la raison est strictement entre −1 et 1, la limite est 0.'],
['Comment étudier le sens de variation d’une suite ?',['On calcule $u_0$','On étudie le signe de $u_{n+1} - u_n$','On cherche si $n$ est pair','On trace un cercle'],1,'Si la différence est positive pour tout n, la suite est croissante.'],
['Que doit-on prouver dans l’étape d’hérédité d’une récurrence ?',['Que la propriété est vraie au rang 0','Que la propriété est fausse','Que la suite est positive','Que si elle est vraie au rang $n$, elle l’est au rang $n+1$'],3,'Il faut aussi l’initialisation, puis la conclusion.'],
['Une suite croissante et majorée est…',['Convergente','Divergente vers $+\\infty$','Toujours nulle','Géométrique'],0,'C’est le théorème de convergence monotone. Attention : le majorant n’est pas forcément la limite.'],
['$(u_n)$ est définie par $u_0$ = 1 et $u_{n+1} = 2u_n + 1$. Combien vaut $u_2$ ?',['5','7','3','9'],1,'$u_1$ = 3, puis $u_2$ = 2 × 3 + 1 = 7.']]},
kine:{f:'Kinésithérapie',n:'SDRC I',md:'',q:[
["Lequel de ces termes est un synonyme clinique du Syndrome Douloureux Régional Complexe de Type I (SDRC I) ?",["Syndrome de Sudeck","Neuropathie périphérique diabétique","Fibromyalgie généralisée","Arthrose précoce"],0,""],
["Concernant l'étiologie traumatique du SDRC I, quelle affirmation est exacte ?",["L'intensité du syndrome est proportionnelle à la gravité du traumatisme initial.","Il n'y a pas de parallélisme entre la cause et l'effet.","Le syndrome apparaît systématiquement dans les 24 h suivant l'accident.","Seules les fractures ouvertes déclenchent ce syndrome."],1,""],
["Selon la théorie de Leriche (1923), quel changement biochimique est induit par la stase circulatoire ?",["Une augmentation du pH local","Une diminution du PpCO₂","Une diminution du pH et de la PpO₂","Une vasoconstriction permanente et irréversible"],2,""],
["Quelle est la caractéristique principale de la douleur lors de la \"phase chaude\" du SDRC I ?",["Elle disparaît totalement au repos.","Elle a un début progressif et ne répond pas aux analgésiques communs.","Elle est purement mécanique et diurne.","Elle est localisée strictement à un seul point précis."],1,""],
["Lequel de ces signes cliniques est typique de la \"phase froide\" ?",["Peau rouge et luisante","Cyanose et hypothermie locale","Hyper-sudation abondante","Augmentation de la température cutanée"],1,""],
["Quel facteur psychologique favorise l'apparition du SDRC I ?",["L'extraversion excessive","Un état anxio-dépressif ou hyper-émotif","Une grande résistance au stress","L'absence totale d'émotions"],1,""],
["Quelle est la règle d'or absolue en kinésithérapie pour traiter un SDRC I ?",["La règle de la \"No douleur\"","Le renforcement musculaire intensif immédiat","L'immobilisation stricte prolongée","L'application de chaleur intense en phase chaude"],0,""],
["Selon les critères de Doury, à quoi correspond le \"Groupe B\" du diagnostic ?",["Aux signes cliniques identifiables par le kinésithérapeute","À la déminéralisation osseuse locale ou régionale","À l'examen histologique de l'os","À la réponse aux bétabloquants"],1,""],
["Quel outil est utilisé pour la rééducation sensitive via le système nerveux central ?",["Le dynamomètre","La Mirror Box (Boîte miroir)","Le goniomètre","Les poids et haltères"],1,""],
["Quel est l'objectif prioritaire de la kinésithérapie en phase chaude ?",["Récupérer la force maximale de préhension","Lutter contre la douleur et normaliser les troubles vasomoteurs","Forcer sur les articulations pour éviter la fibrose","Préparer le patient à une chirurgie correctrice"],1,""],
["Dans le mécanisme du SDRC, qu'est-ce qui déclenche initialement le cycle de la douleur ?",["Une infection bactérienne","Une lésion initiale (injury) envoyant un influx douloureux au SNC","Une carence en calcium","Une paralysie motrice soudaine"],1,""],
["Quelle technique est recommandée pour diminuer l'œdème en phase chaude ?",["Massage transversal profond","Massage superficiel et drainage","Cryothérapie par immersion prolongée dans la glace","Ultrasons à forte intensité"],1,""],
["Selon Harden et al. (2013), quel signe appartient à la catégorie \"Vasomotrice\" ?",["Allodynie au toucher léger","Asymétrie de température ou changement de couleur de la peau","Tremblements ou dystonie","Changements de croissance des ongles"],1,""],
["En phase froide, que peut-on observer au niveau radiologique ?",["Une condensation osseuse massive","Une ostéopénie péri-articulaire","La disparition totale des espaces articulaires","Une ossification des tendons"],1,""],
["Quel est le \"juste milieu\" pour le traitement kiné du SDRC ?",["Travailler uniquement un jour sur deux","Éviter un traitement trop intense (aggravation) et un traitement trop faible (raideur)","Mélanger kinésithérapie et ostéopathie systématiquement","Utiliser la même intensité pour tous les patients"],1,""],
["Les \"Bains de contraste\" sont utilisés pour quel objectif ?",["Augmenter la force musculaire","La désensibilisation et la rééducation vasomotrice","Nettoyer les plaies chirurgicales","Étendre les ligaments rétractés"],1,""],
["Quelle est la durée habituelle de la phase chaude ?",["2 à 3 jours","Plusieurs années","De quelques semaines à quelques mois","Exactement 12 mois pour tous les patients"],2,""],
["Dans l'étude RCT d'Oerlemans et al. (2000), quels groupes étaient comparés ?",["Kinésithérapie vs Ergothérapie vs Groupe contrôle (travail social)","Chirurgie vs Médicaments uniquement","Acupuncture vs Kinésithérapie","Repos complet vs Exercice intensif"],0,""],
["Quel est l'effet de l'ischémie locale selon le processus de Leriche ?",["Elle favorise la guérison rapide","Elle déclenche une vasodilatation secondaire et une perméabilité accrue","Elle renforce la structure osseuse","Elle n'a aucun impact sur la douleur"],1,""],
["L'impuissance fonctionnelle dans le SDRC est définie comme :",["Une envie de ne pas bouger par paresse","Une limitation majeure de la mobilité dans tous les sens due à la douleur","Une paralysie nerveuse totale et irréversible","Une augmentation de la souplesse articulaire"],1,""],
["En phase froide, quelle complication tissulaire redoute-t-on particulièrement ?",["Une hyper-élasticité cutanée","La fibrose avec rétractions tendineuses et capsulaires","La repousse excessive des poils","Une hypertrophie musculaire"],1,""],
["Quel signe appartient à la catégorie \"Sudomotrice/Œdème\" des critères diagnostiques ?",["Peau bleue","Changements de sudation ou asymétrie de sudation","Perte de force","Douleur au mouvement articulaire"],1,""],
["Quel est l'intérêt principal du TENS dans le SDRC ?",["Faire fondre les graisses locales","Le contrôle de la douleur via la théorie du Gate Control","Remplacer totalement les médicaments","Provoquer des contractions musculaires puissantes"],1,""],
["Quelle attitude du kinésithérapeute est un \"facteur nocif\" ?",["Éduquer le patient sur sa pathologie","Provoquer intentionnellement de la douleur pendant la séance","Utiliser la Mirror Box dès le début","Encourager une mobilisation active très douce"],1,""],
["Quel est le pronostic général du SDRC I si le traitement est adéquat ?",["Amputation systématique du membre","Pronostic bénin mais avec un risque de séquelles fonctionnelles","Dégénérescence en cancer des os","Guérison totale et instantanée en 48 heures"],1,""]]}
};
