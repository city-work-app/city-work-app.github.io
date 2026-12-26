/* =========================================================
   kc-annees.js — v206 (26 déc. 2026) : l'année d'études proposée dépend du PAYS et du TYPE de l'école choisie.
   Une fac espagnole n'a ni PASS ni L.AS ni K1, un IFMK n'a pas de PASS, un IUT a des BUT, etc.
   kcYears(filière, {c:pays, t:type}) → {a:[[valeur, explication]] (ma filière), b:[…] (autres)}   (utilisé par kc-ecole.js)
   kcYearFit(année, liste) → la même année écrite comme dans ce pays (« P3 » → « 3º »), ou ''.
   Types français (ecoles-fr.js) : k IFMK, n IFSI, u fac, t IUT, i ingénieurs, c commerce, v véto, p Sciences Po, s santé, l lycée, a autre.
   ========================================================= */
(function(){
'use strict';
const nth=i=>i===1?'1re année':i+'e année',R=['I','II','III','IV','V','VI','VII'];
const HEALTH=/^(kine|med|dent|pharma|sf|inf|veto)$/;

/* ───────── France ───────── */
const LIC=[['L1','Licence 1'],['L2','Licence 2'],['L3','Licence 3'],['M1','Master 1'],['M2','Master 2']];
const PAS=[['PASS','Parcours santé'],['L.AS','Licence accès santé']];
const ING=[['ING1','École d’ingénieurs'],['ING2',''],['ING3','']],BUT=[['BUT 1',''],['BUT 2',''],['BUT 3','']],BTS=[['BTS 1',''],['BTS 2','']];
const PREPA=[['Maths sup','1re année'],['Maths spé','2e année'],['5/2','3e année'],['BCPST 1',''],['BCPST 2',''],['ECG 1',''],['ECG 2',''],['Hypokhâgne',''],['Khâgne','']];
const LYC=[['Seconde',''],['Première',''],['Terminale',''],['CAP 1',''],['CAP 2','']];
const VET=[['A1','1re année'],['A2','2e année'],['A3','3e année'],['A4','4e année'],['A5','5e année'],['A6','6e année']];
const FR={
  kine:[...PAS,['K1','1re année de kiné'],['K2','2e année de kiné'],['K3','3e année de kiné'],['K4','4e année de kiné']],
  med:[...PAS,['P2','2e année'],['P3','3e année'],['D1','4e année'],['D2','5e année'],['D3','6e année'],['Interne','']],
  dent:[...PAS,['P2','2e année'],['P3','3e année'],['D1','4e année'],['D2','5e année'],['T1','6e année'],['Interne','']],
  pharma:[...PAS,['P2','2e année'],['P3','3e année'],['P4','4e année'],['P5','5e année'],['P6','6e année'],['Interne','']],
  sf:[...PAS,['Ma2','2e année'],['Ma3','3e année'],['Ma4','4e année'],['Ma5','5e année'],['Ma6','6e année']],
  inf:[['IFSI 1','1re année'],['IFSI 2','2e année'],['IFSI 3','3e année'],['Spécialisation','IBODE, IADE, puériculture']],
  veto:[['Prépa BCPST',''],...VET],prepa:PREPA,info:[...BUT,...LIC,...ING],sciences:[...LIC,...ING],lycee:LYC
};
const END=[['Doctorat',''],['Année de césure',''],['Reprise d’études',''],['Diplômé·e','']];
const YR=[1,2,3,4,5,6].map(i=>[nth(i),'']);
function france(p,t){
  let a=FR[p]||LIC,b=[...YR,...LIC,...BTS,...BUT,...END];
  if(HEALTH.test(p)&&t&&t!=='u')a=a.filter(x=>x[0]!=='PASS'&&x[0]!=='L.AS');   /* PASS et L.AS n'existent qu'à la fac */
  if(t==='k'){if(p==='kine'){b=END;}}
  else if(t==='n'){if(p==='inf')b=END;}
  else if(t==='v'){if(p==='veto'){a=VET;b=END;}}
  else if(t==='t'){a=[...BUT,['Licence pro','']];b=END;}
  else if(t==='i'){a=[['Prépa intégrée 1','1re année'],['Prépa intégrée 2','2e année'],...ING];b=[['M1','Master 1'],['M2','Master 2'],...END];}
  else if(t==='c'){a=[['Bachelor 1','1re année'],['Bachelor 2','2e année'],['Bachelor 3','3e année'],['PGE 1','Programme Grande École'],['PGE 2',''],['PGE 3',''],['M1','Master 1'],['M2','Master 2']];b=[['MBA',''],...BTS,...END];}
  else if(t==='p'){a=[...YR.slice(0,3),['M1','Master 1'],['M2','Master 2']];b=END;}
  else if(t==='l'){a=p==='prepa'?PREPA:p==='lycee'?LYC:[...LYC,...PREPA,...BTS];b=p==='lycee'||p==='prepa'?BTS:[];}
  else if(t==='u')b=b.filter(x=>x[0].slice(0,3)!=='BTS');
  if(HEALTH.test(p)&&t==='u')b=b.filter(x=>!/^(\d|L\d|BUT)/.test(x[0]));
  return {a,b};
}

/* ───────── Ailleurs : comment on écrit l'année, combien il y en a, ce qui suit ─────────
   y : l'année n   ·   d : durées par filière (g = les autres)   ·   m : [années de master, « Master »]   ·   i : l'internat par filière   ·   x : le reste */
const EU={med:6,dent:5,pharma:5,veto:6,kine:4,inf:3,sf:4,psy:5,g:3};
const C={
  ES:{y:i=>i+'º',d:{med:6,dent:5,pharma:5,veto:5,kine:4,inf:4,sf:4,psy:4,droit:4,prepa:4,g:4},m:['Máster',1],i:{med:['MIR','Médico interno residente'],pharma:['FIR','Farmacéutico interno residente'],inf:['EIR','Enfermero interno residente'],sf:['EIR','Matrona'],psy:['PIR','Psicólogo interno residente']},x:[['Doble grado',''],['Doctorado',''],['Año Erasmus',''],['Titulado/a','']],ly:['1º ESO','2º ESO','3º ESO','4º ESO','1º Bachillerato','2º Bachillerato','FP Grado Medio','FP Grado Superior']},
  PT:{y:i=>i+'º ano',d:{med:6,dent:5,pharma:5,veto:6,kine:4,inf:4,sf:4,g:3},m:['Mestrado',2],i:{med:['Internato','']},x:[['Doutoramento',''],['Licenciado/a','']],ly:['10º ano','11º ano','12º ano']},
  IT:{y:i=>i+'º anno',d:{med:6,dent:6,pharma:5,veto:5,kine:3,inf:3,sf:3,droit:5,g:3},m:['Magistrale',2],i:{med:['Specializzando/a',''],veto:['Specializzando/a',''],pharma:['Specializzando/a','']},x:[['Fuori corso',''],['Dottorato',''],['Laureato/a','']],ly:['1ª superiore','2ª superiore','3ª superiore','4ª superiore','5ª superiore']},
  DE:{sem:1,y:i=>i+'. Semester',d:{med:12,dent:10,pharma:8,veto:11,kine:8,inf:7,sf:7,droit:9,g:7},m:['Master',2],i:{med:['Praktisches Jahr',''],pharma:['Praktisches Jahr','']},x:[['1. Ausbildungsjahr',''],['2. Ausbildungsjahr',''],['3. Ausbildungsjahr',''],['Referendariat',''],['Promotion',''],['Abgeschlossen','']],ly:['10. Klasse','11. Klasse','12. Klasse','13. Klasse']},
  BE:{y:i=>'BAC '+i,d:{med:3,dent:3,pharma:3,veto:3,kine:3,inf:4,sf:4,g:3},m:['MA',2],mm:{med:3,veto:3,kine:2},i:{med:['Assistant·e','Médecin en spécialisation']},x:[['Master de spécialisation',''],['Doctorat',''],['Diplômé·e','']],ly:['4e secondaire','5e secondaire','6e secondaire']},
  CH:{y:i=>'Bachelor '+i,d:{med:3,dent:3,pharma:3,veto:3,kine:3,inf:3,sf:3,psy:3,g:3},m:['Master',2],mm:{med:3},i:{med:['Médecin-assistant·e','']},x:[['Année préparatoire','HES'],['Doctorat',''],['Diplômé·e','']],ly:['Gymnase 1','Gymnase 2','Gymnase 3','Maturité']},
  LU:{y:i=>'Bachelor '+i,d:{med:3,dent:3,pharma:3,veto:3,kine:3,inf:3,sf:3,psy:3,g:3},m:['Master',2],x:[['Doctorat',''],['Diplômé·e','']],ly:['3e','2e','1re']},
  NL:{y:i=>'Jaar '+i,d:{med:3,dent:3,pharma:3,veto:3,kine:4,inf:4,sf:4,g:4},m:['Master',2],mm:{med:3,dent:3,veto:3},x:[['Coschappen',''],['PhD',''],['Afgestudeerd','']],ly:['4 vwo','5 vwo','6 vwo','4 havo','5 havo']},
  GB:{y:i=>'Year '+i,d:{med:6,dent:5,pharma:4,veto:6,kine:4,inf:4,sf:3,g:4},m:['Master’s',1],i:{med:['Foundation doctor','']},x:[['Foundation year',''],['PhD',''],['Graduated','']],ly:['Year 10','Year 11','Year 12','Year 13']},
  PL:{y:i=>R[i-1]+' rok',d:{med:6,dent:5,pharma:6,veto:6,kine:5,psy:5,droit:5,g:3},m:['Magisterka',2],i:{med:['Staż','']},x:[['Doktorat','']]},
  RO:{y:i=>'Anul '+i,d:{med:6,dent:6,pharma:5,veto:6,kine:3,inf:4,sf:4,droit:4,prepa:4,g:3},m:['Master',2],i:{med:['Rezident',''],dent:['Rezident',''],pharma:['Rezident','']},x:[['Doctorat','']]},
  GR:{y:i=>i+'ο έτος',d:{med:6,dent:5,pharma:5,veto:5,prepa:5,g:4},m:['Μεταπτυχιακό',1],x:[['Διδακτορικό','']]},
  CZ:{y:i=>i+'. ročník',d:{pharma:5,g:3},m:['Magistr',2],x:[['Doktorát','']]},SK:{y:i=>i+'. ročník',d:{pharma:5,g:3},m:['Magister',2],x:[['Doktorát','']]},
  HU:{y:i=>i+'. évfolyam',d:{},m:['Mesterképzés',2],x:[['PhD','']]},SI:{y:i=>i+'. letnik',d:{kine:3,dent:6},m:['Magisterij',2],x:[['Doktorat','']]},
  HR:{y:i=>i+'. godina',d:{dent:6,kine:3},m:['Diplomski',2],x:[['Doktorat','']]},
  BG:{y:i=>i+' курс',d:{dent:6,g:4},m:['Магистър',1],x:[['Докторант','']]},UA:{y:i=>i+' курс',d:{g:4},m:['Магістр',2],x:[['Аспірантура','']]},RU:{y:i=>i+' курс',d:{g:4},m:['Магистр',2],i:{med:['Ординатура','']},x:[['Аспирантура','']]},
  MK:{y:i=>i+' година',d:{dent:6},m:['Магистер',1],x:[['Докторат','']]},
  TR:{y:i=>i+'. sınıf',d:{med:6,dent:5,pharma:5,veto:5,g:4},m:['Yüksek lisans',1],i:{med:['Asistan','']},x:[['Hazırlık',''],['Doktora','']],ly:['9. sınıf','10. sınıf','11. sınıf','12. sınıf']},
  SE:{sem:1,y:i=>'Termin '+i,d:{med:11,dent:10,pharma:10,veto:11,kine:6,inf:6,sf:9,psy:10,droit:9,g:6},m:['Master',2],x:[['Forskarutbildning','']],ly:['Gymnasiet 1','Gymnasiet 2','Gymnasiet 3']},
  NO:{y:i=>i+'. år',d:{g:3},m:['Master',2],x:[['Ph.d.','']]},DK:{y:i=>i+'. år',d:{g:3,kine:4,inf:4},m:['Kandidat',2],x:[['Ph.d.','']]},IS:{y:i=>i+'. ár',d:{g:3},m:['Meistaranám',2],x:[['Doktorsnám','']]},
  FI:{y:i=>i+'. vuosi',d:{g:4},m:['Maisteri',2],x:[['Tohtori','']]},EE:{y:i=>i+'. kursus',d:{g:3},m:['Magister',2],x:[['Doktor','']]},LV:{y:i=>i+'. kurss',d:{g:4},m:['Maģistrs',2],x:[['Doktorantūra','']]},LT:{y:i=>i+' kursas',d:{g:4},m:['Magistras',2],x:[['Doktorantūra','']]},
  AL:{y:i=>'Viti '+i,d:{g:3},m:['Master',2],x:[['Doktoraturë','']]},
  US:{y:i=>i<5?['Freshman','Sophomore','Junior','Senior'][i-1]:'Year '+i,d:{g:4},m:['Master’s',2],prof:1,x:[['Residency',''],['PhD',''],['Graduated','']],ly:['9th grade','10th grade','11th grade','12th grade']},
  CA:{y:i=>'Bac '+i,d:{med:5,kine:3,g:4},m:['Maîtrise',2],i:{med:['Résidence','']},x:[['Cégep 1',''],['Cégep 2',''],['Doctorat',''],['Diplômé·e','']],ly:['Secondaire 4','Secondaire 5']},
  /* pays francophones en licence-master-doctorat : mêmes L et M qu'en France, mais les études de santé se comptent en années (ni PASS ni L.AS) */
  LMD:{lmd:1,y:nth,d:{med:7,dent:6,pharma:6,veto:6,kine:4,inf:3,sf:5,g:5},i:{med:['Interne',''],dent:['Interne',''],pharma:['Interne','']},x:[['Doctorat',''],['Diplômé·e','']],ly:['Seconde','Première','Terminale']},
  X:{y:nth,d:{g:4},m:['Master',2],x:[['Doctorat',''],['Diplômé·e','']]}
};
const SAME={AD:'ES',AR:'ES',MX:'ES',CO:'ES',CL:'ES',PE:'ES',EC:'ES',UY:'ES',VE:'ES',CR:'ES',BO:'ES',PY:'ES',GT:'ES',DO:'ES',PA:'ES',CU:'ES',BR:'PT',SM:'IT',VA:'IT',AT:'DE',LI:'DE',IE:'GB',MT:'GB',AU:'GB',NZ:'GB',MD:'RO',CY:'GR',BA:'HR',RS:'HR',ME:'HR',XK:'AL',BY:'RU'};
const LMD=/^(MC|MA|DZ|TN|SN|CI|CM|BJ|TG|ML|BF|NE|GA|CG|CD|MG|LB|DJ|MR|GN|TD|CF|KM|HT|MU|VN|KH|LA|RW|BI)$/;
function abroad(p,c){
  const k=C[c]?c:SAME[c]||(LMD.test(c)?'LMD':'X'),K=C[k],d=(k==='ES'&&c!=='ES'?C.X.d:K.d);
  if(p==='lycee'&&K.ly)return {a:K.ly.map(x=>[x,'']),b:[]};
  if(K.lmd&&!HEALTH.test(p))return {a:p==='prepa'?[['Prépa 1','1re année'],['Prépa 2','2e année'],...ING]:LIC,b:[...YR,...K.x]};
  const n=d[p]||(d.g&&!HEALTH.test(p)?d.g:0)||(K.d.g&&!EU[p]?K.d.g:0)||EU[p]||d.g||EU.g,a=[];
  for(let i=1;i<=n;i++)a.push([K.y(i),K.sem?nth(Math.ceil(i/2)):k==='X'||k==='LMD'?'':nth(i)]);
  if(K.m&&(n*(K.sem?.5:1)<5||(K.mm||{})[p])){const mn=(K.mm||{})[p]||K.m[1];if(mn===1)a.push([K.m[0],'']);else for(let i=1;i<=mn;i++)a.push([K.m[0]+' '+i,'']);}
  if(K.i&&K.i[p])a.push(k==='ES'&&c!=='ES'?['Residencia','']:K.i[p]);
  return {a,b:K.x||[]};
}
window.kcYears=(p,s)=>{const c=s&&s.c||'FR';return c==='FR'?france(p,s&&s.t||''):abroad(p,c);};

/* même année, écrite comme dans la nouvelle école */
const num=(v,d)=>{const m=/(\d)(?:re|e) année/.exec(d||'')||/(\d)(?:re|e) année/.exec(v)||/^(?:L|Licence |BUT |BAC |Bachelor |Anul |Year |Jaar |IFSI |K|A)(\d)$/.exec(v)||/^(\d)\s?(?:º|\.|ª|ο)/.exec(v);return m?+m[1]:/^(PASS|L\.AS)$/.test(v)?1:0;};
const MA=/^(M[12]$|M[aá]ster|Magist|Mestr|Mag|MA |Μετα|Kandid|Yüksek|Maîtrise|Маг)/;
window.kcYearFit=(v,L)=>{
  if(!v)return '';const all=[...L.a,...L.b],n=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const same=all.find(x=>n(x[0])===n(v));if(same)return same[0];
  const F=[...Object.values(FR).flat(),...LIC,...YR].find(x=>n(x[0])===n(v)),i=num(v,F&&F[1]);
  if(MA.test(v)){const m=L.a.filter(x=>MA.test(x[0]));return m.length?(m[/2$/.test(v)?m.length-1:0])[0]:'';}
  if(/^(Doct|Dott|Dout|PhD|Promotion|Dokt)/i.test(v)){const m=all.find(x=>/^(Doct|Dott|Dout|PhD|Promotion|Dokt|Ph)/i.test(x[0]));return m?m[0]:'';}
  if(!i)return '';const r=L.a.find(x=>num(x[0],x[1])===i&&!MA.test(x[0]));return r?r[0]:'';
};
})();
