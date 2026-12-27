/* =========================================================
   kc-formule.js — v212 (26 déc. 2026) : LA FORMULE VIVANTE. Groupe KLazy « exo » (utilise KCalc et KX).
   window.kcFormule({tex | txt, img, ctx, course, rect}) : fenêtre à côté de la formule → chaque lettre expliquée, un curseur par lettre, la courbe bouge.
   Ordre : banque de formules (noms, unités, valeurs réalistes, sans internet) → calcul du site sur la formule écrite → l'IA pour les noms ou pour lire une image.
   L'IA ne fait jamais les calculs : elle donne l'expression, le site la vérifie (check) et calcule tout lui-même.
   Entrées : une formule $…$ n'importe où (kc-math.js), le bouton ƒ dans le PDF (kc-pdf-lecteur.js : fxHover, barre de sélection, cadre, clic droit), Atelier IA → S'exercer.
   Styles : kc-v212.css §5 (.kfv-*). Voir docs/exercices.md
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,K=W.KCalc,X=W.KX,{esc,ic,LS,SS}=X;
const B=[];
/* f(domaine, nom, latex, « lettre|nom|unité », calcul, [« lettre|nom|unité|min|max|valeur » ou « lettre!|nom|unité|constante »], idée, autres écritures, lettre de l'axe) */
const f=(d,n,t,o,e,v,i,a,x)=>{const O=o.split('|');B.push({d,n,t,o:{s:O[0],n:O[1],u:O[2]||''},e,i,a:a||'',v:v.map(z=>{const p=z.split('|'),c=/!$/.test(p[0]);return c?{s:p[0].slice(0,-1),n:p[1],u:p[2],val:+p[3],c:1}:{s:p[0],n:p[1],u:p[2],min:+p[3],max:+p[4],val:+p[5],int:p[6]==='i'};}),x});};
const M='Maths',P='Physique et chimie',S='Santé',E='Économie, gestion, finance',T='Statistiques et probabilités',N='Numérique et ingénierie';
f(M,'Fonction affine','f(x)=ax+b','f(x)|Valeur de la fonction|','a*x+b',['a|Coefficient directeur (la pente)||-5|5|2','x|Variable||-10|10|3','b|Ordonnée à l’origine||-10|10|1'],'a fait pencher la droite, b la fait monter ou descendre.','y=ax+b;y=mx+p;f(x)=mx+p','x');
f(M,'Fonction du second degré','f(x)=ax^2+bx+c','f(x)|Valeur de la fonction|','a*x^2+b*x+c',['a|Ouverture de la parabole||-3|3|1','x|Variable||-6|6|2','b|Coefficient de x||-6|6|-2','c|Valeur en x = 0||-10|10|-3'],'Si a est positif la parabole sourit, s’il est négatif elle se retourne.','y=ax^2+bx+c','x');
f(M,'Discriminant','\\Delta=b^2-4ac','Δ|Discriminant|','b^2-4*a*c',['b|Coefficient de x||-10|10|5','a|Coefficient de x²||-5|5|1','c|Constante||-10|10|6'],'Positif : deux solutions réelles. Nul : une seule. Négatif : aucune.','','b');
f(M,'Théorème de Pythagore','c=\\sqrt{a^2+b^2}','c|Hypoténuse|cm','sqrt(a^2+b^2)',['a|Premier côté de l’angle droit|cm|0|20|3','b|Second côté de l’angle droit|cm|0|20|4'],'L’hypoténuse est toujours plus longue que chaque côté, mais plus courte que leur somme.','a^2+b^2=c^2;c^2=a^2+b^2');
f(M,'Aire d’un disque','A=\\pi r^2','A|Aire|cm²','pi*r^2',['r|Rayon|cm|0|20|5'],'Deux fois plus large, c’est quatre fois plus de surface.','s=pir^2');
f(M,'Volume d’une boule','V=\\frac{4}{3}\\pi r^3','V|Volume|cm³','4/3*pi*r^3',['r|Rayon|cm|0|15|5'],'Doubler le rayon multiplie le volume par 8.','');
f(M,'Volume d’un cylindre','V=\\pi r^2h','V|Volume|cm³','pi*r^2*h',['r|Rayon de la base|cm|0|15|4','h|Hauteur|cm|0|30|10'],'Le rayon compte au carré, la hauteur non.','');
f(M,'Suite arithmétique','u_n=u_0+nr','u_n|Terme de rang n|','u_0+n*r',['n|Rang||0|30|10|i','u_0|Premier terme||-20|50|5','r|Raison||-10|10|3'],'On ajoute toujours le même nombre : les points sont alignés.','');
f(M,'Suite géométrique','u_n=u_0\\times q^n','u_n|Terme de rang n|','u_0*q^n',['n|Rang||0|20|8|i','u_0|Premier terme||1|100|10','q|Raison||0.1|2|1.3'],'On multiplie toujours par le même nombre. q plus grand que 1 : ça s’envole. Plus petit : ça s’éteint.','');
f(M,'Signal sinusoïdal','y=A\\sin(\\omega x+\\varphi)','y|Valeur|','A*sin(w*x+p)',['x|Variable||0|12|2','A|Amplitude||0|5|2','w~ω|Pulsation|rad/s|0.2|5|1','p~φ|Phase à l’origine|rad|-3.14|3.14|0'],'A règle la hauteur des vagues, ω leur rapidité, φ les décale.','y=asin(ωx+φ);y=asin(ωt+φ)','x');
f(M,'Exponentielle','y=a\\,e^{kx}','y|Valeur|','a*exp(k*x)',['x|Variable||0|10|3','a|Valeur de départ||0.1|10|1','k|Vitesse de croissance||-1|1|0.4'],'La hausse est proportionnelle à ce qu’on a déjà.','y=ae^kx','x');
f(P,'Vitesse moyenne','v=\\frac{d}{t}','v|Vitesse|km/h','d/t',['d|Distance|km|0|500|120','t|Durée|h|0.2|10|2'],'Pour la même distance, deux fois moins de temps veut dire deux fois plus vite.','v=d/deltat;v=d/δt');
f(P,'Deuxième loi de Newton','F=m\\times a','F|Force|N','m*a',['m|Masse|kg|0|200|70','a|Accélération|m/s²|0|20|2'],'Plus c’est lourd, plus il faut pousser pour obtenir la même accélération.','f=ma');
f(P,'Poids','P=m\\times g','P|Poids|N','m*g',['m|Masse|kg|0|150|70','g|Pesanteur|N/kg|1.6|25|9.81'],'La masse ne change pas sur la Lune (g = 1,6), le poids si.','p=mg');
f(P,'Énergie cinétique','E_c=\\frac{1}{2}mv^2','E_c|Énergie cinétique|J','0.5*m*v^2',['m|Masse|kg|1|2000|1000','v|Vitesse|m/s|0|40|14'],'La vitesse compte au carré : rouler deux fois plus vite demande quatre fois plus d’énergie pour s’arrêter.','ec=1/2mv2;ec=0.5mv2;ek=1/2mv2','v');
f(P,'Énergie potentielle de pesanteur','E_p=mgh','E_p|Énergie potentielle|J','m*g*h',['m|Masse|kg|0|200|70','g|Pesanteur|N/kg|1.6|25|9.81','h|Hauteur|m|0|100|10'],'Monter deux fois plus haut stocke deux fois plus d’énergie.','ep=mgz;epp=mgz','h');
f(P,'Travail d’une force','W=F\\times d\\times\\cos(\\alpha)','W|Travail|J','F*d*cos(a*pi/180)',['a~α|Angle entre la force et le déplacement|°|0|180|30','F|Force|N|0|500|100','d|Déplacement|m|0|50|10'],'À 90°, la force ne travaille pas. Au-delà, elle freine.','');
f(P,'Loi d’Ohm','U=R\\times I','U|Tension|V','R*I',['I|Intensité|A|0|5|0.5','R|Résistance|Ω|1|500|100'],'La pente de la droite, c’est la résistance.','u=ri;v=ri');
f(P,'Puissance électrique','P=U\\times I','P|Puissance|W','U*I',['U|Tension|V|0|240|230','I|Intensité|A|0|16|5'],'Un même appareil branché sur une tension plus faible demande plus de courant.','p=ui;p=vi');
f(P,'Effet Joule','P=R\\times I^2','P|Puissance perdue en chaleur|W','R*I^2',['I|Intensité|A|0|20|5','R|Résistance|Ω|0.1|50|10'],'L’intensité compte au carré : c’est pour cela qu’on transporte l’électricité à haute tension.','p=ri2');
f(P,'Énergie consommée','E=P\\times t','E|Énergie|kWh','P*t',['P|Puissance|kW|0|9|2','t|Durée|h|0|24|3'],'','e=pt');
f(P,'Masse volumique','\\rho=\\frac{m}{V}','ρ|Masse volumique|kg/m³','m/V',['m|Masse|kg|0|50|10','V|Volume|m³|0.001|0.05|0.01'],'Au-dessus de 1 000 kg/m³, ça coule dans l’eau.','');
f(P,'Pression','p=\\frac{F}{S}','p|Pression|Pa','F/S',['F|Force|N|0|1000|700','S|Surface|m²|0.001|0.5|0.04'],'Même force sur une surface plus petite : la pression grimpe. C’est l’effet du talon aiguille.','','S');
f(P,'Pression dans un liquide','p=p_0+\\rho gh','p|Pression|Pa','p_0+r*g*h',['h|Profondeur|m|0|40|10','p_0|Pression à la surface|Pa|0|150000|101300','r~ρ|Masse volumique du liquide|kg/m³|700|1300|1000','g!|Pesanteur|N/kg|9.81'],'Tous les 10 mètres d’eau, on ajoute environ une atmosphère.','');
f(P,'Loi des gaz parfaits','p=\\frac{nRT}{V}','p|Pression|Pa','n*8.314*T/V',['V|Volume|m³|0.005|0.1|0.024','n|Quantité de matière|mol|0.1|5|1','T|Température|K|200|600|293','R!|Constante des gaz parfaits|J/(mol·K)|8.314'],'Comprimer le gaz dans deux fois moins de place double la pression.','pv=nrt','V');
f(P,'Période d’un pendule','T=2\\pi\\sqrt{\\frac{\\ell}{g}}','T|Période|s','2*pi*sqrt(l/g)',['l~ℓ|Longueur du fil|m|0.1|5|1','g|Pesanteur|N/kg|1.6|25|9.81'],'La masse n’apparaît pas : un pendule lourd bat au même rythme.','t=2π√(l/g);t=2pisqrt(l/g)');
f(P,'Longueur d’onde','\\lambda=\\frac{c}{f}','λ|Longueur d’onde|m','c/f',['f|Fréquence|Hz|20|2000|440','c|Vitesse de l’onde|m/s|100|1500|340'],'Plus le son est aigu, plus l’onde est courte.','λ=v/f','f');
f(P,'Énergie de masse','E=mc^2','E|Énergie|J','m*299792458^2',['m|Masse|kg|0|0.01|0.001','c!|Vitesse de la lumière|m/s|299792458'],'Un gramme de matière contient autant d’énergie qu’une ville en consomme en plusieurs semaines.','e=mc2');
f(P,'Gravitation universelle','F=G\\frac{m_1m_2}{d^2}','F|Force d’attraction|N','6.674e-11*m_1*m_2/d^2',['d|Distance entre les deux centres|m|5000000|60000000|6371000','m_1|Première masse|kg|1e24|1e25|5.97e24','m_2|Seconde masse|kg|1|2000|70','G!|Constante de gravitation|N·m²/kg²|6.674e-11'],'Deux fois plus loin : quatre fois moins d’attraction.','f=gmm\'/d2;f=gm1m2/r2','d');
f(P,'Loi de Coulomb','F=k\\frac{|q_1q_2|}{d^2}','F|Force électrique|N','8.988e9*abs(q_1*q_2)*1e-12/d^2',['d|Distance|m|0.05|1|0.3','q_1|Première charge|µC|0|10|2','q_2|Seconde charge|µC|0|10|3','k!|Constante de Coulomb|N·m²/C²|8988000000'],'Même forme que la gravitation : tout dépend du carré de la distance.','f=kqq\'/d2','d');
f(P,'Décroissance radioactive','N=N_0\\,e^{-\\lambda t}','N|Noyaux restants|','N_0*exp(-l*t)',['t|Temps|jours|0|50|10','N_0|Noyaux au départ||100|10000|1000','l~λ|Constante radioactive|par jour|0.01|0.5|0.0866'],'La demi-vie est toujours la même, quel que soit le nombre de noyaux.','n(t)=n0e^-λt;n=n0e-λt','t');
f(P,'Concentration','C=\\frac{n}{V}','C|Concentration|mol/L','n/V',['n|Quantité de matière|mol|0|2|0.5','V|Volume|L|0.05|5|1'],'Ajouter de l’eau augmente V : la solution est moins concentrée.','c=n/v','V');
f(P,'Concentration en masse','C_m=\\frac{m}{V}','C_m|Concentration en masse|g/L','m/V',['m|Masse dissoute|g|0|100|9','V|Volume|L|0.1|5|1'],'','cm=m/v;γ=m/v','V');
f(P,'Dilution','V_1=\\frac{C_2V_2}{C_1}','V_1|Volume à prélever|mL','C_2*V_2/C_1',['C_1|Concentration de départ|mol/L|0.1|5|1','C_2|Concentration voulue|mol/L|0.01|1|0.1','V_2|Volume voulu|mL|10|1000|100'],'La quantité de matière ne change pas : c’est la même avant et après.','c1v1=c2v2','C_2');
f(P,'pH','\\mathrm{pH}=-\\log(C)','pH|pH|','-log10(C)',['C|Concentration en ions H₃O⁺|mol/L|0.000001|0.1|0.01'],'Dix fois plus d’ions H₃O⁺ : le pH ne baisse que de 1.','ph=-log[h3o+];ph=-log([h3o+]);ph=-log[h+]');
f(P,'Loi de Beer-Lambert','A=\\varepsilon\\ell C','A|Absorbance|','e*l*C',['C|Concentration|mol/L|0|0.01|0.002','e~ε|Coefficient d’absorption|L/(mol·cm)|10|1000|300','l~ℓ|Largeur de la cuve|cm|0.5|5|1'],'L’absorbance suit la concentration : une droite, donc un dosage facile.','a=εlc;a=k.c','C');
f(P,'Chaleur reçue','Q=mc\\,\\Delta T','Q|Chaleur|J','m*c*D',['D~ΔT|Hausse de température|°C|0|100|20','m|Masse|kg|0|10|1','c|Capacité thermique|J/(kg·°C)|100|4500|4185'],'L’eau (4 185) demande bien plus d’énergie que les métaux pour chauffer.','q=mcδt;q=mcδθ','D');
f(P,'Chute libre','h=\\frac{1}{2}gt^2','h|Hauteur de chute|m','0.5*g*t^2',['t|Durée|s|0|10|2','g|Pesanteur|m/s²|1.6|25|9.81'],'La hauteur grandit de plus en plus vite avec le temps.','','t');
f(P,'Charge d’un condensateur','u=E\\left(1-e^{-t/\\tau}\\right)','u|Tension|V','E*(1-exp(-t/tau))',['t|Temps|s|0|20|3','E|Tension du générateur|V|1|12|5','tau~τ|Constante de temps RC|s|0.5|10|3'],'Après une durée τ, le condensateur est chargé à 63 %.','','t');
f(P,'Rendement','\\eta=\\frac{E_u}{E_a}','η|Rendement|','E_u/E_a',['E_u|Énergie utile|J|0|1000|350','E_a|Énergie absorbée|J|100|2000|1000'],'Un rendement réel reste toujours sous 1.','r=eu/ea');
f(S,'Indice de masse corporelle','IMC=\\frac{m}{t^2}','IMC|Indice de masse corporelle|kg/m²','m/t^2',['t|Taille|m|1.4|2.1|1.75','m|Masse|kg|40|150|70'],'La taille compte au carré. L’indice ne distingue pas le muscle de la graisse.','imc=poids/taille2;imc=peso/talla2;imc=p/t2;bmi=m/h2;imc=kg/m2');
f(S,'Débit cardiaque','Q_c=FC\\times VES','Q_c|Débit cardiaque|L/min','FC*VES/1000',['FC|Fréquence cardiaque|battements/min|40|200|70','VES|Volume d’éjection systolique|mL|40|160|70'],'À l’effort, le cœur bat plus vite et chasse plus de sang à chaque battement.','qc=fcxves;gc=fcxvs;gc=vsxfc;q=fcxvs;dc=fcxves');
f(S,'Équation de Fick','VO_2=Q_c\\times(CaO_2-CvO_2)','VO_2|Consommation d’oxygène|mL/min','Q_c*(Ca-Cv)*10',['Q_c|Débit cardiaque|L/min|3|35|5','Ca~C_aO_2|Contenu artériel en O₂|mL/100 mL|10|22|20','Cv~C_vO_2|Contenu veineux en O₂|mL/100 mL|2|18|15'],'On consomme plus d’oxygène en envoyant plus de sang ou en en extrayant davantage.','vo2=qc(cao2-cvo2);vo2=qcxdav');
f(S,'Pression artérielle moyenne','PAM=PAD+\\frac{PAS-PAD}{3}','PAM|Pression artérielle moyenne|mmHg','PAD+(PAS-PAD)/3',['PAS|Pression systolique|mmHg|80|220|120','PAD|Pression diastolique|mmHg|40|120|80'],'Elle est plus proche de la diastolique : le cœur passe plus de temps relâché.','pam=(pas+2pad)/3;pam=pad+1/3(pas-pad)');
f(S,'Fréquence cardiaque maximale','FC_{max}=220-\\text{âge}','FCmax|Fréquence cardiaque maximale|battements/min','220-a',['a~âge|Âge|ans|10|90|20'],'C’est une moyenne : l’écart réel d’une personne à l’autre peut dépasser 10 battements.','fcmax=220-age;fcmax=220-edad;fcm=220-age;fcm=220-edad');
f(S,'Fréquence cible (Karvonen)','FC_c=FC_r+I\\,(FC_m-FC_r)','FC_c|Fréquence cible|battements/min','FC_r+I/100*(FC_m-FC_r)',['I|Intensité voulue|%|30|100|60','FC_r|Fréquence de repos|battements/min|40|100|60','FC_m|Fréquence maximale|battements/min|140|210|190'],'On part du repos et on ajoute une part de la réserve.','');
f(S,'Moment d’une force','M=F\\times d','M|Moment|N·m','F*d',['d|Bras de levier|m|0|1|0.3','F|Force|N|0|500|100'],'Un poids tenu bras tendu charge bien plus l’épaule que le même poids près du corps.','m=fd;m=fxd;t=fxd');
f(S,'Loi de Laplace (vaisseau)','T=\\frac{P\\times r}{e}','T|Tension de la paroi|kPa','P*r/e_0',['r|Rayon|mm|1|30|12','P|Pression|kPa|1|30|13','e_0~e|Épaisseur de la paroi|mm|0.5|5|2'],'Plus un vaisseau se dilate, plus sa paroi est tendue : c’est le danger de l’anévrisme.','');
f(S,'Loi de Poiseuille','Q=\\frac{\\pi\\,\\Delta P\\,r^4}{8\\,\\eta\\,L}','Q|Débit|mL/s','pi*D*133.3*(r/1000)^4/(8*n*0.001*L/100)*1000000',['r|Rayon du vaisseau|mm|0.5|5|2','D~ΔP|Différence de pression|mmHg|1|50|10','n~η|Viscosité|mPa·s|1|10|4','L|Longueur|cm|1|50|10'],'Le rayon compte à la puissance 4 : un vaisseau deux fois plus étroit laisse passer 16 fois moins de sang.','r=8ηl/πr4','r');
f(S,'Clairance','Cl=\\frac{U\\times V}{P}','Cl|Clairance|mL/min','U*V/P',['U|Concentration dans l’urine|mg/L|0|2000|1200','V|Débit urinaire|mL/min|0.2|5|1','P|Concentration dans le plasma|mg/L|2|60|10'],'C’est le volume de plasma entièrement nettoyé en une minute.','c=uv/p','P');
f(S,'Charge maximale (Epley)','RM=w\\left(1+\\frac{r}{30}\\right)','RM|Charge maximale estimée|kg','w*(1+r/30)',['r|Répétitions réussies||1|15|8|i','w|Charge soulevée|kg|5|200|60'],'Estimation fiable surtout sous 10 répétitions.','');
f(S,'Élimination d’un médicament','C=C_0\\,e^{-0{,}693\\,t/t_{1/2}}','C|Concentration|mg/L','C_0*exp(-0.693147*t/d)',['t|Temps|h|0|48|8','C_0|Concentration de départ|mg/L|1|100|20','d~t_{1/2}|Demi-vie|h|0.5|24|6'],'Après cinq demi-vies, il ne reste presque plus rien.','','t');
f(E,'Intérêts simples','I=C\\times t\\times n','I|Intérêts|€','C*t/100*n',['n|Durée|ans|0|30|5','C|Capital placé|€|100|20000|1000','t|Taux annuel|%|0|15|3'],'Chaque année rapporte la même somme.','i=cxtxn','n');
f(E,'Intérêts composés','C_n=C_0(1+t)^n','C_n|Capital final|€','C_0*(1+t/100)^n',['n|Durée|ans|0|40|10','C_0|Capital de départ|€|100|20000|1000','t|Taux annuel|%|0|15|5'],'Les intérêts produisent des intérêts : la courbe s’envole avec le temps.','vf=va(1+i)^n;cn=c0(1+i)^n;fv=pv(1+r)^n','n');
f(E,'Valeur actuelle','VA=\\frac{F}{(1+t)^n}','VA|Valeur aujourd’hui|€','F/(1+t/100)^n',['n|Années à attendre|ans|0|40|10','F|Somme future|€|100|20000|1000','t|Taux d’actualisation|%|0|15|5'],'Mille euros dans dix ans valent moins que mille euros maintenant.','va=vf/(1+i)^n;pv=fv/(1+r)^n','n');
f(E,'Mensualité d’un prêt','M=\\frac{C\\,t}{1-(1+t)^{-n}}','M|Mensualité|€','C*(t/1200)/(1-(1+t/1200)^(-n))',['n|Durée|mois|12|360|240|i','C|Somme empruntée|€|1000|400000|200000','t|Taux annuel|%|0.1|10|3.5'],'Allonger le prêt baisse la mensualité, mais augmente le coût total.','','n');
f(E,'Taux de variation','t=\\frac{V_a-V_d}{V_d}\\times100','t|Taux de variation|%','(a-d)/d*100',['a~V_a|Valeur d’arrivée||0|300|120','d~V_d|Valeur de départ||10|300|100'],'Une baisse de 50 % ne se rattrape pas avec une hausse de 50 %.','');
f(E,'Prix TTC','TTC=HT\\times(1+t)','TTC|Prix toutes taxes|€','HT*(1+t/100)',['HT|Prix hors taxes|€|0|1000|100','t|Taux de TVA|%|0|25|20'],'','ttc=htx1.2;ttc=ht(1+tva)');
f(E,'Seuil de rentabilité','SR=\\frac{CF}{t_{MCV}}','SR|Seuil de rentabilité|€','CF/(t/100)',['t~t_{MCV}|Taux de marge sur coûts variables|%|5|90|40','CF|Charges fixes|€|1000|200000|50000'],'En dessous de ce chiffre d’affaires, l’entreprise perd de l’argent.','sr=cf/tmcv');
f(E,'PIB par la demande','PIB=C+I+G+X-M','PIB|Produit intérieur brut|Md€','C+I+G+X-M',['C|Consommation des ménages|Md€|0|2500|1450','I|Investissement|Md€|0|1000|620','G|Dépenses publiques|Md€|0|1200|650','X|Exportations|Md€|0|1500|900','M|Importations|Md€|0|1500|970'],'Les importations se retirent : elles sont produites ailleurs.','y=c+i+g+x-m;pib=c+i+g+(x-m)');
f(E,'Multiplicateur keynésien','k=\\frac{1}{1-c}','k|Multiplicateur|','1/(1-c)',['c|Part du revenu consommée||0|0.95|0.8'],'Plus on dépense ce qu’on gagne, plus un euro public en crée d’autres.','k=1/(1-pmc);k=1/(1-pmgc)');
f(E,'Élasticité-prix','e=\\frac{\\Delta Q/Q}{\\Delta P/P}','e|Élasticité|','q/p',['q~ΔQ/Q|Variation de la quantité|%|-60|60|-20','p~ΔP/P|Variation du prix|%|1|50|10'],'Au-delà de 1 (sans le signe), les acheteurs réagissent fortement au prix.','');
f(E,'Fonction de Cobb-Douglas','Y=A\\,K^{\\alpha}L^{1-\\alpha}','Y|Production|','A*K^a*L^(1-a)',['K|Capital||1|200|50','L|Travail||1|200|100','A|Progrès technique||0.5|3|1','a~α|Part du capital||0.05|0.95|0.33'],'Ajouter des machines sans personne pour les faire tourner rapporte de moins en moins.','y=k^αl^(1-α)','K');
f(E,'Effet de levier','R_{cp}=R_e+(R_e-i)\\frac{D}{CP}','R_cp|Rentabilité des capitaux propres (avant impôt)|%','R_e+(R_e-i)*d',['d~D/CP|Dettes ÷ capitaux propres||0|5|1','R_e|Rentabilité économique|%|-5|20|8','i|Coût de la dette|%|0|15|4'],'S’endetter enrichit tant que l’activité rapporte plus que la dette ne coûte. Sinon, l’effet s’inverse.','','d');
f(E,'MEDAF','E(R)=R_f+\\beta(R_m-R_f)','E(R)|Rentabilité attendue|%','R_f+b*(R_m-R_f)',['b~β|Bêta du titre||-0.5|2.5|1.2','R_f|Taux sans risque|%|0|8|3','R_m|Rentabilité du marché|%|0|15|8'],'Bêta de 1 : le titre bouge comme le marché.','');
f(E,'Modèle de Gordon-Shapiro','P=\\frac{D}{r-g}','P|Prix de l’action|€','D/((r-g)/100)',['r|Rentabilité exigée|%|5|20|8','D|Prochain dividende|€|0.1|20|3','g|Croissance du dividende|%|0|4.5|2'],'Si g se rapproche de r, le prix explose : le modèle ne tient plus.','p=d1/(r-g)','g');
f(T,'Score centré réduit','z=\\frac{x-\\mu}{\\sigma}','z|Score z|','(x-m)/s',['x|Valeur observée||0|30|14','m~μ|Moyenne||0|30|10','s~σ|Écart-type||0.5|10|2'],'z dit à combien d’écarts-types on se trouve de la moyenne.','z=(x-μ)/σ');
f(T,'Loi normale','f(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}','f(x)|Densité|','1/(s*sqrt(2*pi))*exp(-(x-m)^2/(2*s^2))',['x|Valeur||-10|10|1','m~μ|Moyenne||-5|5|0','s~σ|Écart-type||0.5|4|1.5'],'μ déplace la cloche, σ l’étale. Environ 95 % des valeurs sont à moins de deux écarts-types.','','x');
f(T,'Marge d’erreur (95 %)','e=1{,}96\\,\\frac{\\sigma}{\\sqrt{n}}','e|Marge d’erreur|','1.96*s/sqrt(n)',['n|Taille de l’échantillon||5|1000|100|i','s~σ|Écart-type||0.5|50|10'],'Pour diviser la marge par deux, il faut quatre fois plus de personnes.','ic=1.96σ/√n','n');
f(T,'Erreur standard','SEM=\\frac{\\sigma}{\\sqrt{n}}','SEM|Erreur standard|','s/sqrt(n)',['n|Taille de l’échantillon||2|500|30|i','s~σ|Écart-type||0.5|50|10'],'Elle mesure la précision de la moyenne, pas la dispersion des personnes.','sem=sd/√n;es=s/√n','n');
f(T,'Loi binomiale','P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k}','P(X=k)|Probabilité d’avoir k succès|','binom(n;k)*p^k*(1-p)^(n-k)',['k|Nombre de succès||0|20|4|i','n|Nombre d’essais||1|20|10|i','p|Probabilité d’un succès||0.01|0.99|0.4'],'Le sommet se trouve près de n × p.','','k');
f(T,'Loi de Poisson','P(X=k)=\\frac{\\lambda^k e^{-\\lambda}}{k!}','P(X=k)|Probabilité d’observer k événements|','l^k*exp(-l)/fact(k)',['k|Nombre d’événements||0|20|3|i','l~λ|Moyenne attendue||0.2|15|4'],'Faite pour les événements rares et indépendants.','','k');
f(T,'Valeur prédictive positive','VPP=\\frac{Se\\cdot p}{Se\\cdot p+(1-Sp)(1-p)}','VPP|Chance d’être malade si le test est positif|%','100*(Se/100*p/100)/(Se/100*p/100+(1-Sp/100)*(1-p/100))',['p|Part de malades dans la population|%|0.1|60|5','Se|Sensibilité|%|50|100|90','Sp|Spécificité|%|50|99.9|90'],'Si la maladie est rare, même un bon test se trompe souvent quand il est positif.','','p');
f(T,'Sensibilité','Se=\\frac{VP}{VP+FN}','Se|Sensibilité|%','100*VP/(VP+FN)',['VP|Vrais positifs||0|200|90','FN|Faux négatifs||1|200|10'],'Un test sensible laisse passer peu de malades.','sensibilidad=vp/(vp+fn);s=vp/(vp+fn)','FN');
f(T,'Spécificité','Sp=\\frac{VN}{VN+FP}','Sp|Spécificité|%','100*VN/(VN+FP)',['VN|Vrais négatifs||0|200|90','FP|Faux positifs||1|200|10'],'Un test spécifique inquiète peu de personnes en bonne santé.','especificidad=vn/(vn+fp);e=vn/(vn+fp)','FP');
f(T,'Taille d’un échantillon','n=\\frac{1{,}96^2\\,p(1-p)}{e^2}','n|Personnes à interroger|','1.96^2*p*(1-p)/(m/100)^2',['m~e|Marge d’erreur voulue|%|1|15|5','p|Proportion attendue||0.05|0.95|0.5'],'p = 0,5 est le cas le plus exigeant : on le prend quand on ne sait rien.','','m');
f(T,'Taille d’effet (d de Cohen)','d=\\frac{m_1-m_2}{\\sigma}','d|Taille d’effet|','(m_1-m_2)/s',['m_1|Moyenne du premier groupe||0|100|55','m_2|Moyenne du second groupe||0|100|50','s~σ|Écart-type commun||1|40|10'],'Autour de 0,2 l’effet est petit, 0,5 moyen, 0,8 grand.','');
f(N,'Poids d’une image','T=\\frac{L\\times H\\times b}{8}','T|Taille|Mo','L*H*b/8/1000000',['L|Largeur|pixels|100|8000|1920','H|Hauteur|pixels|100|6000|1080','b|Couleur|bits par pixel|1|48|24|i'],'Image non compressée. Doubler les deux côtés multiplie le poids par 4.','');
f(N,'Durée d’un téléchargement','t=\\frac{8\\,T}{D}','t|Durée|s','8*T/D',['D|Débit|Mbit/s|1|1000|100','T|Taille du fichier|Mo|1|10000|700'],'Attention : le débit est en bits, le fichier en octets, d’où le 8.','','D');
f(N,'Contrainte','\\sigma=\\frac{F}{S}','σ|Contrainte|MPa','F/S',['S|Section|mm²|5|500|100','F|Force|N|0|50000|10000'],'À force égale, une pièce plus fine souffre davantage.','','S');
f(N,'Loi de Hooke','F=k\\times x','F|Force|N','k*x',['x|Allongement|m|0|0.5|0.1','k|Raideur|N/m|10|2000|200'],'Tant que le ressort n’est pas abîmé, la force suit l’allongement.','f=kx');
f(N,'Gain en décibels','G=20\\log\\left(\\frac{U_s}{U_e}\\right)','G|Gain|dB','20*log10(U_s/U_e)',['U_s|Tension de sortie|V|0.01|20|10','U_e|Tension d’entrée|V|0.01|10|1'],'Multiplier la tension par 10 ajoute 20 dB.','');

/* ═════ reconnaître ═════ */
const nk=s=>String(s||'').toLowerCase().replace(/á/g,'a').replace(/í/g,'i').replace(/½/g,'1/2').replace(/¼/g,'1/4').replace(/²/g,'2').replace(/³/g,'3').replace(/⁴/g,'4').replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[−–]/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/ϕ|φ/g,'φ').replace(/[\s·×*⋅∙_^.()]|\\[,;! ]/g,'').replace(/,/g,'');
const kx=s=>nk(s).replace(/([a-z])x(?=[a-z])/g,'$1');   /* « FC x VES » écrit avec un x */
B.forEach((b,i)=>{b.id=i;b.k=[K.tex(b.t)].concat(b.a.split(';')).filter(Boolean).flatMap(x=>[nk(x),kx(x)]);b.p=K.parse(b.e,{multi:1});});
const base=s=>String(s).replace(/[_\d'].*$/,'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')||s;
const sym=v=>v.s.includes('~')?v.s.split('~'):[v.s,v.s];
function find(plain){
  const a=nk(plain),b=kx(plain);let r=B.find(x=>x.k.includes(a)||x.k.includes(b));if(r)return r;
  let p;try{p=K.parse(plain);}catch(e){return null;}if(!p.eq||p.vars.length<2)return null;
  /* même calcul, lettres rangées autrement : on compare les valeurs */
  const left=base(p.eq);
  for(const x of B){const T=K.tex(x.t),q=(()=>{try{return K.parse(T);}catch(e){return null;}})();if(!q||q.vars.length!==p.vars.length||base(x.o.s)!==left)continue;
    const m={},used=new Set();let ok=true;for(const v of p.vars){const c=q.vars.find(u=>!used.has(u)&&u.replace(/_/g,'').toLowerCase()===v.replace(/_/g,'').toLowerCase())||q.vars.find(u=>!used.has(u)&&base(u)===base(v));if(!c){ok=false;break;}used.add(c);m[v]=c;}
    if(!ok)continue;
    for(let i=0;i<4&&ok;i++){const A={},Q={};p.vars.forEach((v,j)=>{A[v]=Q[m[v]]=1.3+i*.7+j*.41;});let u,w;try{u=p.f(A);w=q.f(Q);}catch(e){ok=false;break;}if(!isFinite(u)||Math.abs(u-w)>1e-6*Math.max(1,Math.abs(w)))ok=false;}
    if(ok)return x;}
  return null;
}
const model=b=>({n:b.n,t:b.t,o:b.o,i:b.i,f:b.p.f,x:b.x||sym(b.v[0])[0],v:b.v.map(v=>({...v,s:sym(v)[0],l:sym(v)[1]})),src:'banque'});
/* formule quelconque → lettres à régler, sans nom ; aucune lettre sauf x : les nombres deviennent réglables */
const step=r=>{const p=Math.pow(10,Math.floor(Math.log10(r/100||1)));return p>0?p:.01;};
function own(plain,tex){
  let p;try{p=K.parse(plain);}catch(e){return null;}
  let V=p.vars.slice(),src=p.src;if(!V.length)return null;
  const M={n:'',t:tex||'',o:{s:p.eq||'y',n:'',u:''},i:'',src:'site',v:[]};
  if(V.length===1){let k=0;const L='abcdghkmnpq'.split('').filter(c=>c!==V[0]);const add=[];
    const s2=src.replace(/\^\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?|[A-Za-zα-ω]\w*|\d+(?:\.\d+)?/g,m=>{if(!/^\d/.test(m)||k>4)return m;const l=L[k++];add.push({s:l,l,n:'Le nombre '+m.replace('.',',')+' de la formule',u:'',val:+m,min:-Math.max(2,Math.abs(m)*2),max:Math.max(2,Math.abs(m)*2)});return '('+l+')';});
    if(add.length)try{const q=K.parse(s2);const o={};add.forEach(a=>o[a.s]=a.val);o[V[0]]=1.7;const z={};z[V[0]]=1.7;if(Math.abs(q.f(o)-p.f(z))<1e-9*Math.max(1,Math.abs(p.f(z)))){p=q;M.v=add;}}catch(e){}
    M.v.unshift({s:V[0],l:V[0],n:'Variable',u:'',min:-10,max:10,val:2});}
  else M.v=V.map(s=>{const g=/^[ghGcRk]$/.test(s)&&{g:[1.6,25,9.81]}[s];const e=/^(p|α|β|t|i|r|q)$/.test(s)&&/\(1\s*[+-]/.test(src);return {s,l:s,n:'',u:'',min:e?0:g?g[0]:0,max:e?1:g?g[1]:10,val:e?.3:g?g[2]:2+M.v.length};});
  M.f=p.f;M.x=M.v.some(v=>v.s==='x')?'x':M.v.some(v=>v.s==='t')?'t':M.v[0].s;
  return bad(M)?null:M;
}
const vals=M=>{const o={};M.v.forEach(v=>o[v.s]=v.val);return o;};
const calc=(M,o)=>{try{const r=M.f(o);return typeof r==='number'?r:NaN;}catch(e){return NaN;}};
function bad(M){const o=vals(M),x=M.v.find(v=>v.s===M.x);let n=0;for(let i=0;i<=20;i++)if(isFinite(calc(M,{...o,[x.s]:x.min+(x.max-x.min)*i/20})))n++;return n<8;}

/* ═════ l'IA : lire une image ou nommer les lettres ═════ */
const SYS=`Tu aides un étudiant à comprendre UNE formule. On te donne la formule (texte ou image) et le passage du cours.
- « latex » : la formule recopiée exactement, sans les $. « expr » : le membre de droite, calculable : opérateurs * / ^ + - écrits, fonctions sqrt exp ln log10 sin cos abs, nombres avec un point. Les constantes connues sont écrites en chiffres.
- « vars » : toutes les lettres de « expr », et seulement elles. « s » = le nom utilisé dans expr (sans espace), « latex » = la lettre du cours, « nom » = ce qu'elle veut dire en 2 à 6 mots, « unite » = unité ou "", « min », « max », « val » = valeurs réalistes, dans cette unité.
- « expr » doit donner le résultat dans l'unité de « sortie » avec les unités de « vars » : ajoute la conversion si besoin.
- « idee » : une phrase simple qui dit ce que la formule fait comprendre.
- Si ce n'est pas une formule qu'on peut calculer, réponds {"expr":""}.
Écris les noms et l'idée en français. `;
async function askAI(o,quiet){
  await KNeed('exo');
  const r=await X.json({system:SYS+X.JS+'\n{"nom":"…","latex":"…","sortie":{"s":"…","latex":"…","nom":"…","unite":"…"},"expr":"…","vars":[{"s":"…","latex":"…","nom":"…","unite":"…","min":0,"max":10,"val":2}],"idee":"…"}',
    text:(o.tex||o.txt?'FORMULE : '+(o.tex||o.txt):'La formule est sur l’image.')+(o.ctx?'\n\nPASSAGE DU COURS\n'+String(o.ctx).slice(0,1500):'')+(o.course?'\n\nCOURS : '+o.course:''),img:o.img?[o.img]:undefined,imgNote:'l’image de la formule',title:'Comprendre une formule',max:1500,quiet,ok:v=>typeof v.expr==='string'});
  if(!r.expr)return null;
  let p;try{p=K.parse(r.expr,{multi:1});}catch(e){return null;}
  const V=(r.vars||[]).filter(v=>v&&p.vars.includes(v.s)).map(v=>{let a=+v.min,b=+v.max,c=+v.val;if(!isFinite(c))c=1;if(!isFinite(a))a=Math.min(0,c*2);if(!isFinite(b)||b<=a)b=Math.max(c*2,a+1);return {s:v.s,l:String(v.latex||v.s).replace(/^\$|\$$/g,''),n:String(v.nom||''),u:String(v.unite||''),min:Math.min(a,c),max:Math.max(b,c),val:c};});
  if(!V.length||p.vars.some(v=>!V.some(x=>x.s===v)))return null;
  const M={n:String(r.nom||''),t:String(r.latex||'').replace(/^\$+|\$+$/g,''),o:{s:(r.sortie&&(r.sortie.latex||r.sortie.s))||'y',n:(r.sortie&&r.sortie.nom)||'',u:(r.sortie&&r.sortie.unite)||''},i:String(r.idee||''),f:p.f,v:V,x:V[0].s,src:'ia',ai:1};
  return bad(M)?null:M;
}
/* l'expression de l'IA doit donner la même chose que la formule lue par le site (à un facteur d'unité près) */
function agree(ai,mine){
  const m={},used=new Set();for(const v of mine.v){const c=ai.v.find(u=>!used.has(u)&&nk(u.l)===nk(v.l))||ai.v.find(u=>!used.has(u)&&base(u.l)===base(v.l));if(!c)return false;used.add(c);m[v.s]=c.s;}
  if(ai.v.length!==mine.v.length)return false;
  const R=[];for(let i=0;i<4;i++){const A={},Q={};mine.v.forEach((v,j)=>{A[v.s]=Q[m[v.s]]=1.2+i*.6+j*.37;});const a=calc(mine,A),b=calc(ai,Q);if(!isFinite(a)||!isFinite(b)||!b)return false;R.push(a/b);}
  return R.every(r=>Math.abs(r/R[0]-1)<1e-4);
}

/* ═════ fenêtre ═════ */
let W1=null;
const close=()=>{if(W1){W1.remove();W1=null;}};
const TX=s=>'$'+s+'$';
const num=n=>Math.abs(n)<1e-12?'0':K.fmt(+(+n).toPrecision(4));
async function kcFormule(o){
  o=o||{};close();
  let plain=o.tex?K.tex(o.tex):String(o.txt||'');const tex=o.tex||'';
  let M=null;const hit=(plain&&find(plain))||(o.id!=null&&B[o.id]);if(hit)M=model(hit);else if(plain)M=own(plain,tex);
  const w=W1=D.createElement('div');w.className='kfv';w.setAttribute('role','dialog');w.setAttribute('aria-label','Formule vivante');w.setAttribute('translate','no');
  w.innerHTML=`<header><b></b><button type="button" data-a="ed" aria-label="Écrire la formule" title="Écrire ou corriger la formule">${ic('edit')}</button><button type="button" data-a="x" aria-label="Fermer">${ic('close')}</button></header><form class="kfv-ed" hidden><input class="fi" aria-label="Formule" placeholder="Ex. : Ec = 1/2 m v^2"><button class="btn btn-p">OK</button></form><div class="kfv-b"></div>`;
  D.body.appendChild(w);place(w,o.rect);drag(w);
  w.addEventListener('pointerdown',e=>e.stopPropagation());
  w.querySelector('[data-a=x]').onclick=close;
  const ed=w.querySelector('form'),inp=ed.querySelector('input');inp.value=plain||'';
  w.querySelector('[data-a=ed]').onclick=()=>{ed.hidden=!ed.hidden;if(!ed.hidden)inp.focus();};
  ed.onsubmit=e=>{e.preventDefault();const t=inp.value.trim();if(t)kcFormule({txt:/=/.test(t)?t:'y='+t,ctx:o.ctx,course:o.course,rect:w.getBoundingClientRect(),keep:1});};
  const wait=t=>{w.querySelector('.kfv-b').innerHTML=`<p class="kfv-w"><span class="kex-dots"><i></i><i></i><i></i></span>${t}</p>`;};
  const none=()=>{w.querySelector('.kfv-b').innerHTML=`<p class="kfv-w">Je n’arrive pas à calculer cette formule. Tu peux l’écrire toi-même.</p>`;ed.hidden=false;inp.focus();};
  if(M&&M.src==='banque'){show(w,M,o);return;}
  if(M){show(w,M,o);
    if(M.v.length>1&&!/^Le nombre/.test((M.v[1]||{}).n||'')){const nt=w.querySelector('.kfv-i');nt.textContent='L’IA cherche ce que veut dire chaque lettre…';
      let r=null;try{r=await askAI({tex,txt:plain,ctx:o.ctx,course:o.course},1);}catch(e){}
      if(W1!==w)return;if(r&&agree(r,M)){r.t=r.t||M.t;show(w,r,o);}else nt.textContent='Le sens des lettres dépend de ton cours. Les calculs, eux, sont exacts.';}
    return;}
  if(!o.img&&!plain&&!tex){none();return;}
  wait(o.img?'Je lis la formule…':'Je cherche comment la calculer…');
  let r=null;try{r=await askAI(o);}catch(e){if(e.name==='AbortError'){if(W1===w)none();return;}}
  if(W1!==w)return;if(!r){none();return;}
  const h2=r.t&&find(K.tex(r.t));show(w,h2?model(h2):r,o);
}
function place(w,r){const W0=Math.min(560,innerWidth-16),H=Math.min(640,innerHeight-16);w.style.width=W0+'px';
  if(innerWidth<700||!r){w.style.left=(innerWidth-W0)/2+'px';w.style.top=Math.max(8,(innerHeight-H)/2)+'px';return;}
  let x=r.right+14;if(x+W0>innerWidth-8)x=r.left-W0-14;if(x<8)x=innerWidth-W0-8;w.style.left=x+'px';w.style.top=Math.max(8,Math.min(r.top-40,innerHeight-H-8))+'px';}
function drag(w){const h=w.querySelector('header');h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const b=w.getBoundingClientRect(),dx=e.clientX-b.left,dy=e.clientY-b.top;h.setPointerCapture(e.pointerId);w._mv=1;
  const mv=ev=>{w.style.left=Math.max(60-b.width,Math.min(innerWidth-60,ev.clientX-dx))+'px';w.style.top=Math.max(0,Math.min(innerHeight-50,ev.clientY-dy))+'px';};h.addEventListener('pointermove',mv);h.addEventListener('pointerup',()=>h.removeEventListener('pointermove',mv),{once:true});});}

const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const low=s=>s&&!/^[A-ZÉÈ]{2}/.test(s)?s[0].toLowerCase()+s.slice(1):s;
const nameOf=v=>v.n?'« '+low(v.n)+' »':v.l;
/* que devient le résultat quand cette lettre double ? (rapport constant = vraie règle) */
function rule(M,v){
  const o=vals(M),R=[];let up=0,dn=0,prev=null,top=null;
  for(let i=1;i<=24;i++){const x=v.min+(v.max-v.min)*i/24,y=calc(M,{...o,[v.s]:x});if(!isFinite(y))continue;if(x&&y){const z=calc(M,{...o,[v.s]:x*2});if(isFinite(z))R.push(z/y);}
    if(prev!=null){if(y>prev+Math.abs(prev)*1e-9)up++;else if(y<prev-Math.abs(prev)*1e-9)dn++;}if(top==null||y>top[1])top=[x,y];prev=y;}
  const k=R.length>6&&R.every(r=>Math.abs(r-R[0])<=Math.abs(R[0])*1e-6)?R[0]:null;
  return {k:v.int&&k==null?null:k,up,dn,top};
}
const fold=k=>{const r=n=>Math.abs(n-Math.round(n))<1e-6?String(Math.round(n)):num(n);return Math.abs(k-1)<1e-9?'ne change pas':k>1?'est multiplié par '+r(k):k>0?'est divisé par '+r(1/k):'change de signe';};
function show(w,M,o){
  const b=w.querySelector('.kfv-b'),res=M.o.n||M.o.s;w.querySelector('header b').textContent=M.n||'Formule vivante';
  const S0=vals(M),A=M.v.filter(v=>!v.c),C=M.v.filter(v=>v.c);let xs=M.x,G=null,Y=null,ghost='',held=false;
  b.innerHTML=`<div class="kfv-t">${M.t?'$$'+M.t+'$$':esc((o.txt||''))}</div><p class="kfv-i">${esc(M.i||'')}</p>
    <div class="kfv-r"><span>${esc(cap(M.o.n)||'Résultat')}</span><b></b></div>
    <figure class="kfv-g"></figure>
    <p class="kfv-s"></p>
    <div class="kfv-v">${A.map(v=>`<div data-s="${esc(v.s)}"><button type="button" class="kfv-l" aria-label="Mettre ${esc(v.n||v.l)} sur l’axe" title="Le mettre sur l’axe de la courbe">${TX(v.l)}</button><label><span>${esc(v.n||'À régler')}</span><input type="range" min="${v.min}" max="${v.max}" step="${v.int?1:step(v.max-v.min)}" value="${v.val}" aria-label="${esc(v.n||v.l)}"></label><output></output></div>`).join('')}</div>
    ${C.length?`<p class="kfv-c">${C.map(c=>TX(c.s)+' : '+esc(low(c.n))+', '+esc(num(c.val)+' '+c.u)).join(' · ')}</p>`:''}
    <footer><button type="button" data-re>${ic('restart_alt')}Valeurs de départ</button><button type="button" data-q>${ic('quiz')}Me tester</button>${W.kcExplain?`<button type="button" data-ex>${ic('psychology_alt')}Expliquer</button>`:''}</footer>
    ${M.ai?'<small class="kfv-n">Lettres et valeurs proposées par l’IA : compare avec ton cours. Les calculs sont faits par le site.</small>':''}`;
  if(W.kcMath)W.kcMath(b);
  const g=b.querySelector('.kfv-g'),rb=b.querySelector('.kfv-r b'),st=b.querySelector('.kfv-s');
  const XV=()=>A.find(v=>v.s===xs)||A[0];
  const pts=()=>{const v=XV(),o=vals(M),L=[],n=v.int?Math.min(60,v.max-v.min):120;for(let i=0;i<=n;i++){const x=v.int?v.min+Math.round((v.max-v.min)*i/n):v.min+(v.max-v.min)*i/n;L.push([x,calc(M,{...o,[v.s]:x})]);}return L;};
  const range=L=>{let F=L.map(p=>p[1]).filter(isFinite).sort((a,b)=>a-b);if(!F.length)return [0,1];let a=F[0],z=F[F.length-1];const q=F[Math.floor(F.length*.93)];if(z>0&&q>0&&z>q*12)z=q*2.2;if(a>0&&a<z*.5)a=0;if(z<0&&z>a*.5)z=0;if(z-a<1e-12){a-=Math.abs(a)*.5||1;z+=Math.abs(z)*.5||1;}return [a,z+(z-a)*.35];};
  const nice=(a,z)=>{const r=(z-a)/4,p=Math.pow(10,Math.floor(Math.log10(r))),m=[1,2,2.5,5,10].map(k=>k*p).find(k=>k>=r)||10*p,L=[];for(let v=Math.ceil(a/m-1e-9)*m;v<=z+m*1e-6;v+=m)L.push(Math.abs(v)<m*1e-6?0:v);return L;};
  function draw(){
    const v=XV(),W0=520,H=230,l=62,r=14,t=12,d=42,L=pts();if(!Y)Y=range(L);
    const F=L.map(p=>p[1]).filter(isFinite),hi=Math.max(...F),lo=Math.min(...F);if(!held&&((hi>Y[1]||lo<Y[0])||(hi-lo)<(Y[1]-Y[0])*.12)){const n=range(L);if(n[1]!==Y[1]||n[0]!==Y[0]){Y=n;ghost='';}}
    const px=x=>l+(x-v.min)/(v.max-v.min)*(W0-l-r),py=y=>t+(1-(y-Y[0])/(Y[1]-Y[0]))*(H-t-d),cl=y=>Math.max(-400,Math.min(H+400,py(y)));
    let p='',on=false;L.forEach(([x,y])=>{if(!isFinite(y)){on=false;return;}p+=(on?'L':'M')+px(x).toFixed(1)+' '+cl(y).toFixed(1);on=true;});
    const y0=calc(M,vals(M)),X0=px(v.val),Y0=py(y0);
    g.innerHTML=`<svg viewBox="0 0 ${W0} ${H}" role="img" aria-label="${esc(cap(res)+' selon '+(v.n||v.l))}"><defs><clipPath id="kfvc"><rect x="${l}" y="${t-4}" width="${W0-l-r}" height="${H-t-d+8}"/></clipPath></defs>
      ${nice(Y[0],Y[1]).map(y=>`<path class="g" d="M${l} ${py(y).toFixed(1)}H${W0-r}"/><text x="${l-8}" y="${(py(y)+4).toFixed(1)}" text-anchor="end">${num(y)}</text>`).join('')}
      ${nice(v.min,v.max).map(x=>`<text x="${px(x).toFixed(1)}" y="${H-d+18}" text-anchor="middle">${num(x)}</text>`).join('')}
      ${Y[0]<0&&Y[1]>0?`<path class="z" d="M${l} ${py(0).toFixed(1)}H${W0-r}"/>`:''}
      <text class="x" x="${(l+W0-r)/2}" y="${H-4}" text-anchor="middle">${esc(cap(v.n||v.l)+(v.u?' ('+v.u+')':''))}</text>
      <g clip-path="url(#kfvc)"><path class="h" d="${ghost}"/><path class="c" d="${p}"/>${v.int?L.map(q=>isFinite(q[1])?`<circle class="k" cx="${px(q[0]).toFixed(1)}" cy="${cl(q[1]).toFixed(1)}" r="2.6"/>`:'').join(''):''}
      ${isFinite(y0)?`<path class="p" d="M${X0.toFixed(1)} ${(H-d)}V${Math.max(-10,Y0).toFixed(1)}H${l}"/><circle class="o" cx="${X0.toFixed(1)}" cy="${cl(y0).toFixed(1)}" r="6"/>`:''}</g></svg>`;
    G=p;
    rb.textContent=isFinite(y0)?num(y0)+(M.o.u?' '+M.o.u:''):'Impossible avec ces valeurs';
    A.forEach(q=>{const e=b.querySelector(`[data-s="${CSS.escape(q.s)}"]`);e.querySelector('output').textContent=num(q.val)+(q.u?' '+q.u:'');e.classList.toggle('on',q.s===xs);e.querySelector('.kfv-l').setAttribute('aria-pressed',q.s===xs);const i=e.querySelector('input');i.style.setProperty('--p',(q.val-q.min)/(q.max-q.min)*100+'%');});
  }
  function tell(){const v=XV(),r=rule(M,v),N=M.o.n?'le résultat':M.o.s;
    st.innerHTML=r.k!=null&&Math.abs(r.k-1)>1e-9?`${esc(cap(nameOf(v)))} × 2 : ${esc(N)} <b>${esc(fold(r.k))}</b>.`:r.k!=null?`${esc(cap(nameOf(v)))} ne change rien ici.`:r.up&&!r.dn?`Quand ${esc(nameOf(v))} augmente, ${esc(N)} <b>augmente</b>.`:r.dn&&!r.up?`Quand ${esc(nameOf(v))} augmente, ${esc(N)} <b>diminue</b>.`:r.up&&r.dn&&r.top?`Le résultat monte et descend. Le plus haut : quand ${esc(nameOf(v))} vaut environ ${num(r.top[0])}.`:'';}
  draw();tell();
  if(!w._mv){const r=w.getBoundingClientRect();if(r.bottom>innerHeight-8)w.style.top=Math.max(8,innerHeight-8-r.height)+'px';}
  b.addEventListener('input',e=>{const i=e.target;if(i.type!=='range')return;const v=A.find(q=>q.s===i.closest('[data-s]').dataset.s);if(!held&&v.s!==xs)ghost=G;held=true;v.val=+i.value;if(M.v.some(q=>q.s==='k'&&q.int)&&v.s==='n'&&v.int)A.forEach(q=>{if(q.s==='k'&&q.val>v.val)q.val=v.val;});draw();});
  b.addEventListener('change',e=>{if(e.target.type==='range'){held=false;draw();tell();}});
  b.onclick=e=>{const l=e.target.closest('.kfv-l');if(l){xs=l.closest('[data-s]').dataset.s;Y=null;ghost='';draw();tell();return;}
    if(e.target.closest('[data-re]')){A.forEach(v=>{v.val=S0[v.s];b.querySelector(`[data-s="${CSS.escape(v.s)}"] input`).value=v.val;});Y=null;ghost='';draw();tell();return;}
    if(e.target.closest('[data-ex]')){const r=w.getBoundingClientRect();W.kcExplain({term:M.t?M.t:(o.txt||M.n),ctx:(M.n?M.n+'. ':'')+(o.ctx||''),course:o.course||'',rect:{left:r.left,right:r.right,top:r.top,bottom:r.top+60}});return;}
    if(e.target.closest('[data-q]'))quiz();};
  function quiz(){
    const L=A.map(v=>[v,rule(M,v)]).filter(x=>x[1].k!=null&&Math.abs(x[1].k-1)>1e-9||!!x[1].up!==!!x[1].dn);if(!L.length){st.textContent='Pas de question simple sur cette formule : fais bouger les curseurs.';return;}
    const [v,r]=L[Math.random()*L.length|0],k=r.k;let R,ok;
    if(k!=null){ok=fold(k);R=[...new Set([ok].concat(X.shuf([2,.5,4,.25,8,1].map(fold))))].slice(0,4);}else{ok=r.up?'augmente':'diminue';R=['augmente','diminue','ne change pas'];}
    const q=D.createElement('div');q.className='kfv-q';q.innerHTML=`<b>${esc(k!=null?cap(nameOf(v))+' double. Le résultat…':cap(nameOf(v))+' augmente. Le résultat…')}</b><div>${X.shuf(R).map(t=>`<button type="button">${esc(t)}</button>`).join('')}</div>`;
    b.querySelector('.kfv-q')?.remove();st.hidden=true;g.classList.add('hide');st.after(q);
    q.onclick=e=>{e.stopPropagation();const x=e.target.closest('button');if(!x||q.dataset.d)return;q.dataset.d=1;[...q.querySelectorAll('button')].forEach(z=>{if(z.textContent===ok)z.classList.add('ok');else if(z===x)z.classList.add('no');});g.classList.remove('hide');xs=v.s;Y=null;ghost='';draw();tell();st.hidden=false;};}
}
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&W1&&!e.defaultPrevented&&!D.querySelector('.kc-dlg-bg,#kia-dlg')){e.stopPropagation();close();}},true);
W.kcFormule=kcFormule;W.KFORM={B,find,own,model,calc,vals,agree,rule};

/* ═════ page : toutes les formules ═════ */
X.reg('formule',{t:'La formule vivante',ic:'function',c:'#2C7BE5',d:'Bouge chaque lettre d’une formule et regarde la courbe changer.',fil:['kine','med','dent','veto','inf','pharma','sf','psy','prepa','eco','sciences','info','lycee'],go(){
  const b=X.page({t:'La formule vivante',k:'S’exercer',body:`<div class="kfv-p"><p class="kxo-lead">Choisis une formule ou écris la tienne. Dans tes PDF, passe la souris sur une formule et clique sur ${ic('function')}.</p>
    <form class="kfv-f"><input class="fi" placeholder="Chercher, ou écrire : y = 2x^2 - 3x + 1" aria-label="Chercher ou écrire une formule"><button class="btn btn-p">Faire vivre</button></form><div class="kfv-ls"></div></div>`,back:()=>X.hub()});
  const i=b.querySelector('input'),ls=b.querySelector('.kfv-ls'),n=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const draw=()=>{const q=n(i.value.trim()),eq=/=/.test(q);const L=B.filter(x=>!q||eq?true:n(x.n+' '+x.d+' '+x.v.map(v=>v.n).join(' ')).includes(q));
    ls.innerHTML=(/^(kine|med|dent|veto|inf|pharma|sf|psy)$/.test(X.prof())?[S,P,T,M,E,N]:X.prof()==='eco'?[E,T,M,P,N,S]:X.prof()==='info'?[N,M,T,P,E,S]:[M,P,T,E,N,S]).map(d=>{const G=L.filter(x=>x.d===d);return G.length?`<h2 class="k176-sec">${d}</h2><div class="kfv-gr">${G.map(x=>`<button type="button" data-f="${x.id}"><span translate="no">$${x.t}$</span><small>${esc(x.n)}</small></button>`).join('')}</div>`:'';}).join('')||'<p class="kxo-lead">Aucune formule de ce nom. Tu peux l’écrire : F = m*a</p>';X.math(ls);};
  draw();i.oninput=draw;b.querySelector('form').onsubmit=e=>{e.preventDefault();const t=i.value.trim();if(!t)return;if(/[=^*/+]/.test(t))kcFormule({txt:/=/.test(t)?t:'y='+t});else{const f0=ls.querySelector('[data-f]');if(f0)f0.click();}};
  ls.onclick=e=>{const x=e.target.closest('[data-f]');if(x)kcFormule({id:+x.dataset.f});};X.onClean(close);
}});
})();
