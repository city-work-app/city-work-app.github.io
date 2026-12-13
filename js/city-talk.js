'use strict';
/* =========================================================
   city-talk.js — v142 (13 déc. 2026) : ce que disent les habitants dans la rue (balade de « Ma ville »).
   Chargé à la demande par city-game.js (inLoad). CityTalk.line(sorte, C) → une phrase jamais répétée tant que les autres n'ont pas
   été dites (sac mélangé par sorte). CityTalk.talk(w, C) → discussion suivie : bonjour, puis une petite histoire en plusieurs répliques.
   C = contexte donné par le jeu : {h, we, rain, snow, hot, hap, pop, city, st (études), pros, pat, rev, has(type)}.
   ========================================================= */
window.CityTalk=(()=>{
const BAG={};
function bag(k,L){let b=BAG[k];if(!b||!b.length||b.n!==L.length){b=L.map((_,i)=>i);b.n=L.length;for(let i=b.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[b[i],b[j]]=[b[j],b[i]];}BAG[k]=b;}return L[b.pop()];}
const L={
hi:['Bonjour !','Oh, salut !','Coucou, ça va ?','Tiens, te revoilà !','Belle rencontre !','Salut ! Tu vas où comme ça ?','Hé, bonjour ! Je te voyais venir de loin.','Bien le bonjour !','Salut voisin !','On s’est déjà croisés, non ?','Oui, bonjour ?','Ah, une tête connue !','Bonjour, bonjour !','Salut, je file mais ça fait plaisir.','Hello ! Tu as deux minutes ?'],
morn:['Bonjour ! Le café n’a pas encore fait effet.','Déjà debout ? Respect.','Je vais chercher du pain chaud, tu viens ?','Le matin, c’est là que je retiens le mieux.','J’ai raté mon réveil de vingt minutes…','Petit déjeuner sauté, je regrette déjà.','Il fait bon tôt le matin, il n’y a personne.'],
noon:['Bon appétit !','Tu manges où, toi, le midi ?','Je cherche un banc au soleil pour mon sandwich.','Pause de midi, enfin !','J’ai une heure. Je mange, et dix questions au dessert.'],
aft:['L’après-midi passe trop vite.','J’ai un coup de barre, je marche pour me réveiller.','Encore deux heures et je rentre.','Je sors prendre l’air entre deux chapitres.','On dirait que tout le monde est dehors !'],
eve:['Bonsoir !','Journée terminée, ouf !','Je rentre cuisiner. Enfin, réchauffer.','Regarde cette lumière, c’est beau, non ?','Ce soir, révision légère et gros dodo.','La ville est plus douce le soir.'],
night:['Bonsoir… ou bonne nuit ?','Tu ne dors pas non plus ?','Il est tard, rentre bien.','Je promène mes idées, elles ne voulaient pas dormir.','Tu as vu toutes ces étoiles ?'],
rain:['Quel temps ! Tu n’as pas de parapluie ?','J’aime bien l’odeur de la pluie.','Je suis trempé jusqu’aux chaussettes.','On se met à l’abri ?','Au moins, les plantes sont contentes.','Temps parfait pour rester réviser !'],
snow:['Brr, il fait froid !','J’adore la neige. Tu fais un bonhomme avec moi ?','Attention, ça glisse ici.','Mes doigts sont gelés.','La ville est toute silencieuse sous la neige.'],
hot:['Quelle chaleur ! Pense à boire.','Je marche du côté de l’ombre.','Une glace, et tout ira mieux.','Il fait bon près de la fontaine.'],
we:['Vive le week-end !','Pas de réveil ce matin, le bonheur.','On va au marché, tu viens ?','Le week-end, je révise une heure et après je file.','Grasse matinée, puis balade. Le programme parfait.'],
rev:['Toute la ville révise cette semaine !','Même mon voisin de 70 ans fait des QCM !','Semaine de révision : je mets mes fiches partout, jusque sur le frigo.','On se motive tous ensemble !'],
kid:['Bonjour ! J’ai sept ans et demi.','Tu veux voir comment je saute loin ?','Maman dit que je parle trop.','Moi plus tard, je serai maire !','C’est toi le maire ? T’es tout rond !','J’ai perdu une dent, regarde !','Je compte les voitures rouges. J’en suis à douze.','Pourquoi le ciel il est bleu ?','J’ai appris à faire du vélo sans les petites roues !'],
old:['Bonjour, mon enfant.','Doucement, je marche à mon rythme.','De mon temps, ici, c’était un champ.','Mes genoux annoncent la pluie. Ils ne se trompent jamais.','Je marche une heure par jour, c’est mon secret.','Assieds-toi donc un moment, la jeunesse court trop.','J’ai connu cette rue sans un seul feu rouge.'],
stud:['Salut ! Tu révises quoi en ce moment ?','Mon sac pèse une tonne de polycopiés.','J’ai partiel dans trois jours, je suis presque zen.','Je récite mes cours en marchant, les gens me regardent bizarrement.','Tu me prêtes tes fiches ? Je te fais un café.','J’ai compris un chapitre entier aujourd’hui !','Le prof a dit « c’est simple ». Ce n’était pas simple.','Encore un QCM et je fais une pause. Promis.'],
suit:['Bonjour, pardon, j’ai une réunion.','Encore un dossier à rendre ce soir…','Je marche pour éviter l’ascenseur en panne.','On me dit que cette ville grandit vite, c’est bon pour les affaires.','J’ai échangé la voiture contre mes chaussures, aucun regret.'],
work:['Attention, chantier pas loin !','On a coulé le béton ce matin, du beau travail.','Casque obligatoire, même pour toi !','Je construis la ville, littéralement.','Le plus dur, c’est de porter avec les jambes et pas avec le dos.'],
tour:['Excusez-moi, le musée, c’est par où ?','Je prends tout en photo, même les passages piétons !','Votre ville est magnifique !','Vous êtes d’ici ? Où mange-t-on bien ?','J’ai marché vingt mille pas aujourd’hui.'],
jog:['Pas… le temps… je cours !','Cinq kilomètres, j’y suis presque !','Pense à t’étirer après, hein !','Je cours pour vider ma tête.','Allez, viens, un petit tour !'],
fam:['Bonjour ! On profite, tout le monde est de sortie.','Il s’est enfin endormi, chut…','On cherche le parc, les enfants ont de l’énergie à revendre.','Dis bonjour, mon cœur !','On a oublié le doudou. Demi-tour.'],
city:[C=>`${C.city} change vite, j’adore.`,C=>`On est déjà ${C.pop} habitants, tu te rends compte ?`,()=>'J’adore ce quartier.',()=>'Il paraît que le maire révise beaucoup…',()=>'Tu connais un bon café par ici ?',()=>'Attention en traversant !',()=>'Les bus sont à l’heure maintenant, c’est beau.',()=>'Il manque juste quelques arbres dans ma rue.'],
good:['On vit vraiment bien ici.','Franchement, bravo au maire !','Je ne déménagerais pour rien au monde.','Mes cousins veulent venir habiter ici.'],
bad:['Le maire devrait penser un peu plus à nous…','C’est un peu tristounet ces temps-ci.','Un parc de plus, et je retrouve le sourire.','Entre nous, ça pourrait aller mieux.'],
/* fleur offerte */
fl:['Oh, merci ! C’est adorable.','Pour moi ? Quelle belle attention !','Tu illumines ma journée.','Personne ne m’avait offert de fleur depuis des années.','Elle sent bon ! Je la mets dans un vase en rentrant.','Tu es sûr ? Elle est si jolie…','Je vais la faire sécher dans mon cahier de cours.','Ça alors ! J’avais passé une sale matinée, merci.','Mon copain va être jaloux, tant pis pour lui.','C’est ma couleur préférée, comment tu as deviné ?','Je la donnerai à ma grand-mère, elle va fondre.','Hé, c’est trop gentil ! Je te dois un café.','Waouh. Bon, là, je rougis.','Je vais la garder sur mon bureau pendant mes révisions.','Un inconnu qui offre des fleurs… la ville a du bon !','Merci ! Tu l’as cueillie où, dis-moi ?','Oh… ça tombe bien, c’est mon anniversaire !','Elle est parfaite. Comme quoi, il suffit de peu.','Je l’accroche à ma veste, regarde, quelle classe !','Atchoum ! Pardon, le pollen. Mais merci !'],
flkid:['Une fleur ! Je vais la donner à ma maîtresse !','Elle est trop belle ! Je peux souffler dessus ?','Maman, regarde, j’ai une fleur !','Je vais la planter et elle deviendra un arbre !'],
flold:['Mon mari m’en offrait une chaque dimanche. Merci.','Une pâquerette à mon âge ! Vous me rajeunissez.','Vous êtes bien élevé, vous.','Je vais la montrer à toutes mes amies du club de cartes.'],
/* chiens */
dog:['Ouaf !','Il t’adore !','Il s’appelle Biscuit.','Elle s’appelle Réglisse, elle a trois ans.','Il remue la queue, tu es adopté !','Gratte-le derrière l’oreille, il fond.','Attention, il lèche !','Waf ! (traduction : encore !)','Il mange mieux que moi, celui-là.','Elle a peur des pigeons, mais pas de toi.','Il a déjà mangé une de mes fiches, une vraie.'],
/* quand on recroise quelqu'un */
bye:['À bientôt !','Allez, je file. Bon courage !','Bonne journée à toi !','C’était sympa, à la prochaine !','Prends soin de toi !','On se recroise, c’est sûr.','Je te laisse, mon bus arrive !','Salut, et révise bien !']};
/* histoires : [ce que dit l'habitant, ce que tu réponds, la suite…] */
const ST=[
['Tu ne devineras jamais ce qui m’est arrivé ce matin.','Raconte !','J’ai mis mes clés au frigo et le beurre dans mon sac.','Et tu t’en es rendu compte quand ?','En essayant d’ouvrir la porte… avec le beurre.'],
['Je me suis mis au sport. Enfin, j’ai acheté les baskets.','C’est un début !','Elles sont sur l’étagère, elles me regardent.','Commence par dix minutes de marche.','Tu as raison. D’ailleurs, là, je marche !'],
['J’ai un examen dans une semaine et je panique.','Tu te testes ou tu relis ?','Euh… je surligne surtout.','Ferme le cours et récite, c’est bien plus efficace.','Je tente ça ce soir. Merci, vraiment.'],
['Mon chat a décidé que mon clavier était son lit.','Tu révises comment alors ?','Sur papier. Il s’est couché sur le papier.','Il veut t’aider !','À ce rythme, c’est lui qui aura le diplôme.'],
['Je cherche un cadeau pour ma sœur, une idée ?','Elle aime quoi ?','Les plantes, les livres et critiquer mes cadeaux.','Une plante avec un livre dessus !','Et elle critiquera le pot. C’est parfait.'],
['J’ai goûté la nouvelle boulangerie.','Alors ?','Le pain au chocolat m’a fait oublier mon prénom.','À ce point ?','J’y retourne demain. Et après-demain. Pour vérifier.'],
['Tu savais que l’on oublie la moitié d’un cours en deux jours ?','Sérieux ?','Sauf si on le revoit un peu le lendemain.','Donc dix minutes par jour, c’est mieux que trois heures le dimanche.','Exactement. J’ai mis des années à le comprendre.'],
['J’ai mal au dos depuis que je travaille assis.','Tu te lèves de temps en temps ?','Pour aller au frigo, oui.','Lève-toi toutes les demi-heures et bouge un peu.','Plus de frigo, donc. J’adore ce conseil.'],
['Hier, j’ai aidé une dame à porter ses courses.','C’est gentil !','Elle m’a donné un pot de confiture maison.','Bonne affaire.','À la figue ! Je guette toutes les dames avec des sacs, maintenant.'],
['J’apprends la guitare.','Ça avance ?','Mes voisins ont déménagé.','Ah.','Je préfère croire que c’est une coïncidence.'],
['Je viens d’emménager, je ne connais personne.','Maintenant, tu me connais, moi.','C’est vrai ! Tu me conseilles quoi dans le coin ?','Le parc le matin, et la bibliothèque quand il pleut.','Note prise. La ville me plaît déjà.'],
['Mon fils veut devenir astronaute.','C’est un beau projet !','Il a peur du noir et du manège.','Il a le temps de changer.','C’est ce que je dis. En attendant, il dort avec un casque.'],
['Tu as bonne mémoire ?','Ça dépend des jours.','J’associe chaque mot à une image ridicule. Ça reste collé.','Un exemple ?','Pour retenir « clavicule », j’imagine une clé qui chatouille une épaule.'],
['J’ai couru après le bus ce matin.','Tu l’as eu ?','Oui. Ce n’était pas le bon.','Et alors ?','J’ai découvert un quartier superbe. Comme quoi !'],
['Mon réveil et moi, on ne se parle plus.','Que s’est-il passé ?','Il a sonné à six heures un dimanche.','Impardonnable.','Il dort dans le tiroir jusqu’à nouvel ordre.'],
['J’ai planté des tomates sur mon balcon.','Tu en as récolté ?','Une. Elle était magnifique.','Et le goût ?','On l’a partagée à quatre, avec du cérémonial.'],
['Je me demande si je ne vais pas reprendre mes études.','Pour faire quoi ?','Comme toi, dans ta branche. Ça m’a toujours attiré.','Il n’est jamais trop tard.','Tu viens de me décider. J’imprime le dossier ce soir.'],
['J’ai un secret pour rester concentré.','Je t’écoute.','Je laisse mon téléphone dans une autre pièce.','C’est tout ?','Essaie vingt-cinq minutes, et on en reparle.'],
['Hier soir, panne de courant chez moi.','Tu as fait quoi ?','J’ai joué aux cartes avec mes voisins, à la bougie.','Sympa !','Quand la lumière est revenue, tout le monde a râlé.'],
['Mon rêve, c’est d’ouvrir un petit café.','Avec quoi à la carte ?','Du café, des gâteaux, et le silence pour ceux qui révisent.','J’y serais tous les jours !','Alors il me manque juste l’argent, le local et le courage.'],
['J’ai retrouvé une vieille photo de cette rue.','Elle était comment ?','Deux maisons, un vélo et une poule.','Et la poule ?','Je crois que c’est elle qui dirigeait le quartier.'],
['Je ne sais jamais quoi faire à manger.','Tu as quoi dans ton placard ?','Des pâtes. Beaucoup de pâtes.','Alors la question est réglée.','Tu es très fort. Pâtes, ce soir encore.'],
['Je fais une collection de tickets de métro.','Tu en as combien ?','Trois cent douze. Dont un de Tokyo.','Tu es allé à Tokyo ?','Non, on me l’a offert. Mais il me fait voyager.'],
['Ma grand-mère bat tout le monde aux QCM.','Quel âge a-t-elle ?','Quatre-vingt-quatre ans. Elle dit qu’il faut lire toutes les réponses avant de choisir.','Sage conseil.','Et que la réponse la plus longue n’est pas toujours la bonne !']];
const STK=[
['Tu sais faire la roue ?','Pas vraiment…','Moi oui ! Enfin presque ! Regarde !','Attention à la tête !','Aïe. J’ai presque réussi.'],
['J’ai une cabane secrète.','Elle est où ?','C’est secret ! … Derrière le parc.','Je ne dirai rien.','Le mot de passe, c’est « banane ». Oups.'],
['Mon dinosaure préféré, c’est le tricératops.','Pourquoi ?','Parce qu’il a trois cornes et qu’il mange de la salade.','Et toi, tu manges ta salade ?','Je ne suis pas un tricératops.'],
['Aujourd’hui à l’école, on a appris les os !','Tu en connais combien ?','Il y en a deux cent six ! Et un qui s’appelle comme une rotule !','C’est la rotule.','Oui ! Celui-là !']];
const STO=[
['Vous savez, j’ai été facteur pendant quarante ans.','Vous connaissiez tout le monde !','Même les chiens. Surtout les chiens.','Ils étaient gentils ?','Un sur deux. Je courais vite, à l’époque.'],
['Je danse tous les jeudis.','Quelle danse ?','La valse. C’est excellent pour l’équilibre.','Je devrais essayer.','Venez jeudi ! On manque de cavaliers.'],
['Ma petite-fille fait les mêmes études que vous.','Ça se passe bien ?','Elle m’explique ses cours au téléphone. Moi, je tricote et j’apprends.','Expliquer, c’est la meilleure façon de retenir.','C’est ce que je lui dis. Et elle a eu seize !']];
const val=(x,C)=>typeof x==='function'?x(C):x;
function line(k,C){return val(bag(k,L[k]||L.hi),C||{});}
function who(w){const K=w.L||{};return w.kind==='jog'?'jog':w.kind==='fam'?'fam':K.kid?'kid':K.old||K.v===4?'old':K.v===3?'stud':K.v===6?'suit':K.v===7?'work':K.v===5?'tour':'';}
/* bonjour : selon la personne (une fois sur deux), l'heure, le temps qu'il fait, la ville */
function hello(w,C){const me=who(w),r=Math.random();if(me&&r<.5)return line(me,C);const K=[];K.push(C.h<5||C.h>=22?'night':C.h<11?'morn':C.h<14?'noon':C.h<18?'aft':'eve','hi','city');if(C.rain)K.push('rain','rain');if(C.snow)K.push('snow','snow');else if(C.hot)K.push('hot');if(C.we)K.push('we');if(C.rev)K.push('rev','rev');if(C.hap>=70)K.push('good');else if(C.hap<40)K.push('bad');return line(K[(Math.random()*K.length)|0],C);}
/* discussion : appels successifs sur le même habitant → {w:phrase de l'habitant, me:ta réplique d'abord, more:il reste à dire} */
function talk(w,C){if(!w.tk){w.tk={k:-1};return{w:hello(w,C),more:true};}const t=w.tk,me=who(w);if(!t.s)t.s=me==='kid'?bag('STK',STK):me==='old'?bag('STO',STO):bag('ST',ST);
  t.k++;const a=t.s[t.k*2],q=t.k?t.s[t.k*2-1]:null;if(a==null){w.tk=null;w.talked=1;return{w:line('bye',C),more:false};}return{me:q,w:a,more:true,end:t.k*2>=t.s.length-1};}
const flower=w=>{const k=who(w);return line(k==='kid'&&Math.random()<.7?'flkid':k==='old'&&Math.random()<.7?'flold':'fl');};
return{line,hello,talk,flower,n:()=>Object.values(L).reduce((s,x)=>s+x.length,0)+[...ST,...STK,...STO].reduce((s,x)=>s+x.length,0)};
})();
