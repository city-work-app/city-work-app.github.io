/* =========================================================
   kc-personnaliser.js — « Personnaliser » chaque mode de révision (v235, 1er janv. 2027)
   Un seul panneau, le même bouton (icône tune) dans chaque mode : on règle, la page change tout de suite à côté.
   Onglets : Styles (prêts + « Mes styles ») · Texte · Couleurs · Formes · À l'écran.
   - Un mode = une entrée de M : n nom, ic icône, r racine, host où va le bouton, T textes, Q question / titre, C cadres, B boutons,
     G espacements, W [sélecteur, largeur normale], sz taille du texte (fonctions ou 'zoom'), H éléments à cacher, X réglages propres.
     Ajouter un mode = une ligne ici (rien d'autre à écrire : le panneau ne montre que ce que le mode sait faire).
   - Stockage : kp_ui = {mode: {clé: valeur}} (fusionné entre appareils, kc-sync.js), téléphone à part : kp_ui_m ; kp_ui_st = mes styles [{id,n,s}].
     Une clé absente = comme le site. « exam » et « surv » (examen blanc, Survie) suivent « quiz » tant qu'ils n'ont rien à eux.
   - Application : body[data-kpsn=mode] + une seule feuille <style id="kpsn-css"> ; aucune règle hors du mode ouvert.
     Un fond clair dans un site sombre (ou l'inverse) change aussi le côté clair / sombre, seulement le temps du mode (side).
   ========================================================= */
(function(){
'use strict';
const D=document,$=i=>D.getElementById(i),LS=window.localStorage,EX=x=>{try{return x();}catch(e){return null;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phone=()=>!!(window.kcPhone&&window.kcPhone()),J=(k,d)=>{try{return JSON.parse(LS.getItem(k))||d;}catch(e){return d;}};
const KEY=()=>phone()?'kp_ui_m':'kp_ui',ses=()=>EX(()=>session);
const OB=':not(.correct):not(.reveal):not(.wrong):not(.annales-selected)',KO=':not(.ok):not(.rev):not(.bad):not(.on)';
const qf=()=>window.kcQf;

/* ═════════ les modes ═════════ */
const M={
  quiz:{n:'QCM',d:'Questions, annales, liste',ic:'quiz',r:'#screen-quiz',host:'#kq-bar .kq-tools',cls:'kq-ib',
    T:'#screen-quiz :is(.kq-question,.otxt,.expl-card,.k137-qt,.k137-o>span,.k137-ex)',Q:'#screen-quiz :is(.kq-question,.k137-qt)',
    C:`#screen-quiz .kq-answers .ob${OB},#screen-quiz .k137-o${KO}`,C2:'#screen-quiz :is(.ob,.k137-o)',P:'#screen-quiz :is(.kq-rail>*,.k137-q)',B:'#screen-quiz :is(.btn,.kq-ib,.kq-chip,.kq-ts,.kq-badge)',
    G:['#screen-quiz :is(.kq-answers,.k137-os)','#screen-quiz :is(.ob,.k137-o)'],W:['#screen-quiz :is(.kq-main,.kq-progress)',1360],
    sz:{get:()=>Math.round((EX(()=>_qfs)||1)*100),set:v=>{if(typeof setQuizFontScale==='function')setQuizFontScale(v/100);},min:60,max:200,step:10},
    ok:1,quiz:1,pdf:'#kst',
    links:[['crop_portrait','Affichage des questions','Une par une, grille, liste ou feuille d’examen',()=>{const b=$('k137-vb');if(b)b.click();},()=>!!$('k137-vb')],['open_with','Modifier la barre du haut','Enlever, ajouter et ranger les boutons',()=>{shut();if(window.kcQbarEdit)window.kcQbarEdit(true);}]]},
  fc:{n:'Flashcards',d:'Cartes recto et verso',ic:'style',r:'#screen-concept-fc',host:'.fcx-top-r',cls:'kpsn-ib',
    T:'#screen-concept-fc .fc-face-content',Q:'#cfterm',C:'#screen-concept-fc .fc-face',B:'#screen-concept-fc :is(.fcx-reveal,.fcx-g,.fc-end-btn,.fcx-dir,.fcx-fz,.fc-arrow-btn)',
    sz:'zoom',Z:'#screen-concept-fc .fc-face-content',card:1,
    H:[['bar','Barre de progression','linear_scale','#screen-concept-fc .fc-pbar'],['cnt','Numéro de la carte','tag','#screen-concept-fc .fc-counter'],['meta','Étiquette (Nouvelle, À revoir…)','label','#cfmeta'],['arr','Flèches sur les côtés','chevron_right','#screen-concept-fc .fc-arrow-btn'],['dir','Sens des cartes','swap_horiz','#fcx-dir'],['lab','« Recto » et « Verso »','title','#screen-concept-fc .fc-face-label'],['zo','Taille de la carte','zoom_in','#fcx-fz'],['kbd','Touches du clavier','keyboard','#screen-concept-fc kbd']]},
  match:{n:'Match',d:'Associer les paires',ic:'join_inner',r:'#screen-match',host:'#screen-match .wrap>div>div:last-child',cls:'kpsn-ib',T:'#screen-match .match-card',C:'#screen-match .match-card:not(.sel):not(.selected):not(.matched):not(.wrong)',C2:'#screen-match .match-card',B:'#screen-match .btn',
    G:['#screen-match .match-grid','#screen-match .match-card'],W:['#screen-match .wrap',760],sz:'zoom',Z:'#screen-match .match-grid',H:[['tim','Chronomètre','timer','#match-timer'],['cnt','Nombre de paires','tag','#match-status']],site:1},
  ultra:{n:'Apprentissage Ultra',d:'Ton prof IA',ic:'auto_awesome',r:'#screen-ultra',host:'#ua-root .ua-bar,#ua-root .k176-h',cls:'kpsn-ib',T:'#screen-ultra :is(.ua-bub,.ua-quiz-q,.ua-quiz-o)',Q:'#screen-ultra .ua-quiz-q',C:'#screen-ultra :is(.ua-card,.ua-quiz,.ua-flash,.ua-bub)',B:'#screen-ultra :is(.btn,.ua-chip,.ua-sugg button,.ua-quiz-o,.ua-mode,.ua-composer)',
    G:['#screen-ultra .ua-thread'],W:['#screen-ultra :is(.ua-thread,.ua-composer)',780],sz:'zoom',Z:'#screen-ultra .ua-thread',H:[['sug','Réponses proposées','chat','#screen-ultra .ua-sugg'],['plan','Plan de la séance','format_list_bulleted','#screen-ultra .ul-plan'],['qk','Boutons rapides','bolt','#screen-ultra .ua-quick'],['av','Icône du prof','smart_toy','#screen-ultra .ua-av']],site:1},
  exo:{n:'S’exercer',d:'Les 12 exercices',ic:'fitness_center',r:'#screen-exo',host:'#kxo-root .k176-h',cls:'kpsn-ib',T:'#screen-exo :is(.kxo-b p,.kxo-m,.kxo-q,.kxo-opts button,.kxo-card,textarea)',Q:'#screen-exo .kxo-q',C:'#screen-exo :is(.kxo-card,.kia-kind,.kxo-m>div)',B:'#screen-exo :is(.btn,.kxo-seg,.kxo-seg button,.kxo-opts button)',
    G:['#screen-exo :is(.kxo-set,.kxo-msgs,.kxo-opts)'],W:['#screen-exo .wrap',1080],sz:'zoom',Z:'#screen-exo .kxo-b',ok:1,H:[['clk','Chronomètre','timer','#screen-exo .kxo-clock'],['pg','Avancement','linear_scale','#screen-exo .kxo-prog'],['qk','Boutons rapides','bolt','#screen-exo .kxo-quick'],['ai','Ligne « IA utilisée »','info','#screen-exo .kxo-eng']],site:1},
  oral:{n:'Oral avec l’IA',d:'Parler et être corrigé',ic:'mic',r:'#kor',host:'#kor header',cls:'kor-ib',T:'#kor :is(.kor-c,.kor-q,.kor-rep,.kor-tx,.kor-m span:not(.ms))',C:'#kor :is(.kor-m button,.kor-up,.kor-hi)',B:'#kor :is(.kor-go,.kor-sg,.kor-sg button,.kor-b,.fi)',W:['#kor .kor-s,#kor main',720],sz:'zoom',Z:'#kor :is(.kor-s,.kor-c)',dark:1,
    H:[['txt','Texte de ce qui est dit','subtitles','#kor .kor-c'],['dots','Points des réponses','more_horiz','#kor .kor-dots'],['time','Chronomètre','timer','#kor time'],['orb','Boule animée','blur_on','#kor .kor-o']]},
  sujet:{n:'Sujets d’examen',d:'Exercices et questions d’un sujet',ic:'description',r:'#screen-sujet',host:'#ksj .k178-acts',cls:'kpsn-ib',T:'#screen-sujet :is(.ksj-fl,.ksj-op,.ksj-tip,.ksj-sol,textarea)',C:`#screen-sujet :is(.ksj-card,.ksj-op${KO})`,C2:'#screen-sujet :is(.ksj-card,.ksj-op)',B:'#screen-sujet :is(.btn,.ksj-nav button,.ksj-tab)',
    G:['#screen-sujet .ksj-ops'],W:['#screen-sujet .wrap',1080],sz:'zoom',Z:'#screen-sujet :is(.ksj-fl,.ksj-ops,.ksj-sol,.ksj-hint)',ok:1,H:[['nav','Liste des questions','grid_view','#screen-sujet .ksj-nav'],['time','Chronomètre','timer','#screen-sujet .ksj-time'],['tip','Petits conseils','lightbulb','#screen-sujet .ksj-tip'],['ai','Aide de l’IA','auto_awesome','#screen-sujet .ksj-aib']],site:1},
  pdf:{n:'Lecture des PDF',d:'Cours reliés, annales, Mes PDF',ic:'picture_as_pdf',r:'#ca-viewer,.k146',host:'#ca-viewer .ca-top,.k146 .k146-ac',cls:'ca-ib kpsn-ca',B:':is(#ca-viewer,.k146) :is(.btn,.ca-ib,.k146-b)',pdf:':is(#ca-viewer,.k146)',
    H:[['clock','Minuteur de lecture','timer','#k91-clock'],['mus','Musique','queue_music','#k91-mus'],['amb','Sons d’ambiance','graphic_eq','#k91-amb'],['pn','Numéro sous chaque page','tag','#ca-viewer .ca-pn'],['th','Barres des thèmes','linear_scale','#ca-viewer .ca-secs']],
    links:[['tune','Barres et disposition','Cours à gauche ou à droite, barres, surlignages : menu ⋮',()=>{const b=D.querySelector('#ca-viewer [data-a="menu"]');shut();if(b)setTimeout(()=>b.click(),60);},()=>!!$('ca-viewer')]]},
  sch:{n:'Schémas',d:'Légendes à retrouver',ic:'image_search',r:'#kzs',host:'#kzs .kzs-h',cls:'kzs-ib',T:'#kzs :is(.kzs-p,.kzs-l,.kzs-k)',C:'#kzs .kzs-src button',B:'#kzs :is(.btn,.kzs-ib,.kzs-sg)',ok:1,H:[['tip','Petits conseils','lightbulb','#kzs .kzs-tip'],['bar','Barre d’avancement','linear_scale','#kzs .kzs-bar']]},
  map:{n:'Cartes mentales',d:'Carte et révision',ic:'account_tree',r:'#screen-mindmap-editor,.kmr',host:'.kmr>header,#screen-mindmap-editor .km-top-r',cls:'kpsn-ib',T:'.kmr :is(h2,.kmr-o button,.kmr-sub,.kmr-hint)',Q:'.kmr h2',C:'.kmr :is(.kmr-o button,.kmr-card):not(.ok):not(.ko):not(.bad)',C2:'.kmr :is(.kmr-o button,.kmr-card)',B:':is(.kmr,#screen-mindmap-editor) .btn',G:['.kmr .kmr-o'],W:['.kmr .kmr-c',680],sz:'zoom',Z:'.kmr .kmr-c',ok:1,
    H:[['xp','XP gagnée','bolt','.kmr .kmr-xp'],['pg','Barre de progression','linear_scale','.kmr .kmr-bar'],['hint','Petits conseils','lightbulb','.kmr .kmr-hint']]},
  fiche:{n:'Fiches',d:'Lire tes fiches de cours',ic:'menu_book',r:'#screen-fiche',host:'#screen-fiche .fr',cls:'kpsn-ib',T:'#screen-fiche .fiche-view,#screen-fiche .fiche-view :is(p,li,td)',Q:'#screen-fiche .fiche-view :is(h1,h2,h3)',C:'#screen-fiche .fiche-view',B:'#screen-fiche .btn',W:['#screen-fiche .wrap',760],sz:'zoom',Z:'#screen-fiche .fiche-view',H:[],site:1},
  img:{n:'Imagerie',d:'Radios et images',ic:'radiology',r:'#screen-imaging-session',host:'#screen-imaging-session .fr',cls:'kpsn-ib',T:'#img-area',C:'#img-area :is(.ob,.card)',B:'#screen-imaging-session .btn',W:['#screen-imaging-session .qwrap',720],sz:'zoom',Z:'#img-area',ok:1,H:[['cnt','Numéro de l’image','tag','#img-scounter'],['bar','Barre de progression','linear_scale','#screen-imaging-session .pbar'],['ctx','Titre','title','#img-sctx']],site:1}
};
const VAR={exam:['quiz','Examen blanc','history_edu'],surv:['quiz','Survie','local_fire_department']};
const SCR={quiz:'quiz','concept-fc':'fc',match:'match',ultra:'ultra',exo:'exo',sujet:'sujet',fiche:'fiche','imaging-session':'img','mindmap-editor':'map'};
const base=k=>VAR[k]?VAR[k][0]:k,def=k=>M[base(k)];
/* mode à l'écran (les pages posées par-dessus d'abord) */
function now(){
  if($('kor'))return 'oral';if($('kzs'))return 'sch';if(D.querySelector('body>.kmr'))return 'map';if(D.querySelector('body>.k146')||$('ca-viewer'))return 'pdf';
  const k=SCR[D.body.dataset.screen]||'';if(k==='quiz'){const s=ses();if(s&&s.isSurvival)return 'surv';if(s&&(s.isAnnales||window.kcExamOn&&window.kcExamOn()))return 'exam';}return k;
}

/* ═════════ réglages ═════════ */
let UI=J(KEY(),{}),uk=KEY();
const all=()=>{if(uk!==KEY()){uk=KEY();UI=J(uk,{});}return UI;};
const eff=k=>all()[k]||VAR[k]&&all()[VAR[k][0]]||{};
const put=()=>{try{if(Object.keys(UI).length)LS.setItem(uk,JSON.stringify(UI));else LS.removeItem(uk);}catch(e){}};
const FT=[['','Du site'],['geist','Geist'],['lexend','Lexend'],['atkinson','Atkinson'],['serif','Livre'],['manrope','Ronde'],['dys','Dyslexie']];
const BG=[['noir','Noir','#000000'],['ardoise','Ardoise','#14181f'],['nuit','Bleu nuit','#0b1026'],['foret','Forêt','#0c1713'],['cafe','Café','#1b1411'],['prune','Prune','#1a1020'],['blanc','Blanc','#ffffff'],['creme','Crème','#faf5ea'],['sepia','Sépia','#f2e6cf'],['ciel','Ciel','#eef4fb'],['menthe','Menthe','#edf6f0'],['rose','Rose','#fbeff3']];
const AC=['#6366f1','#2b5cff','#0ea5e9','#14b8a6','#22a35e','#e8930c','#f97316','#e11d48','#ec4899','#8b5cf6'];
const OKC=[['','Vert / rouge','#12a35e','#e5394f'],['bo','Bleu / orange','#2f7de1','#e07a10'],['vj','Turquoise / violet','#0f9d8a','#9b4ddb']];
const PT=[['','Comme le PDF'],['creme','Crème','sepia(.22) brightness(.985)'],['sepia','Sépia','sepia(.5) brightness(.95)'],['gris','Gris doux','brightness(.88) contrast(.96)'],['vif','Contraste','contrast(1.18)']];
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||''),lum=h=>{const n=parseInt(h.slice(1),16),f=[n>>16,n>>8&255,n&255].map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
const bgc=s=>{if(!s.bg)return '';const b=BG.find(x=>x[0]===s.bg);return b?b[2]:hex(s.bg)?s.bg:'';},mix=(a,p,b)=>`color-mix(in srgb,${a} ${p}%,${b})`;
const PRE=[
  ['Comme le site',{}],['Épuré',{cs:'plein',w:'s',sp:'l',rl:'non',hide:['badges','meta','lab','kbd','tip','ai','qk','av']}],
  ['Concentré',{fs:110,w:'s',sp:'l',foc:1,rl:'non',calm:1,hide:['title','badges','score','mtr','mboy','cnt','meta','lab','kbd','tip','ai','qk','time','tim','clk','clock','mus','amb','xp']}],
  ['Grand texte',{fs:130,lh:'l',sp:'l',wt:'700',w:'l'}],['Papier',{bg:'creme',ft:'serif',cs:'ligne',ac:'#9a5b13',pt:'creme',lh:'l'}],
  ['Nuit douce',{bg:'nuit',ac:'#8b9cff',cs:'plein',rd:'l',pt:'gris'}],['Compact',{fs:90,sp:'s',w:'l',lh:'s',rd:'s'}],['Tout en rondeur',{rd:'xl',cs:'ombre',sp:'l',lt:'rond',ft:'manrope'}],['Contrasté',{bg:'noir',ac:'#e8930c',bd:'2',wt:'700',rd:'s',ok:'bo'}]
];
const RD={z:3,s:8,l:20,xl:28},LH={s:1.2,l:1.6,xl:1.85},SP={s:[6,.7],l:[18,1.18],xl:[26,1.4]};
const WD={s:.72,l:1.28};

/* ═════════ la feuille de style du mode ouvert ═════════ */
function css(k){
  const m=def(k),s=eff(k);if(!m||!Object.keys(s).length)return '';
  const b=`html body.cobalt[data-kpsn="${k}"]`,sel=x=>splitSel(x).map(y=>b+' '+y).join(','),R=[],add=(x,d)=>{if(x&&d)R.push(sel(x)+'{'+d+'}');};
  const V=[],bg=bgc(s),dk=bg?lum(bg)<.3:D.body.classList.contains('dark'),ink=dk?'#f4f4f5':'#0b0b0f';
  if(bg&&(!m.dark||dk)){V.push(['bg',bg],['bg-side',mix(bg,97,ink)],['surface',mix(bg,dk?94:98,dk?ink:'#fff')],['surface-2',mix(bg,dk?88:95,ink)],['border',mix(bg,dk?78:86,ink)],['ink',ink],['ink-2',mix(ink,66,bg)],['mix-base',bg]);
    R.push(`${b}{background:${bg}!important}`);if(base(k)==='map')R.push(`${b} .km-app:not(.km-force-dark):not(.km-force-light){--km-bg:${bg};--km-dot:${mix(bg,82,ink)}}`);if(m.dark)add(m.r,`background:radial-gradient(120% 90% at 50% 0,${mix(bg,86,'#8fa2ff')},${bg} 70%)!important`);}
  if(hex(s.ac)){const c=s.ac,on=lum(c)>.36?'#111111':'#ffffff';V.push(['primary',c],['primary-hover',mix(c,86,'#000')],['primary-text',dk?mix(c,66,'#fff'):mix(c,lum(c)>.36?50:82,'#000')],['primary-soft',dk?mix(c,18,'transparent'):mix(c,12,'#fff')],['on-primary',on]);if(m.dark)add(m.r,`--b:${mix(c,80,'#fff')}`);if(m.quiz)R.push(`${b}.annales-mode{--primary:${c}!important;--primary-c:${c}!important}`);}
  const oc=m.ok&&s.ok&&OKC.find(x=>x[0]===s.ok);if(oc)[['success',oc[2]],['danger',oc[3]]].forEach(([n,c])=>V.push([n,c],[n+'-soft',mix(c,dk?20:13,dk?'transparent':'#fff')],[n+'-text',dk?mix(c,60,'#fff'):mix(c,78,'#000')],['on-'+n,'#ffffff']));
  if(s.ft){const f=EX(()=>LOOK_FONTS[s.ft]);if(f){font(s.ft,f);V.push(['font',`'${f[0]}',${s.ft==='serif'?'Georgia,serif':'system-ui,sans-serif'}`]);if(m.T)add(m.T,`font-family:var(--kc-font)!important`);if(m.Q)add(m.Q,`font-family:var(--kc-font)!important`);}}
  if(V.length)R.push(b+'{'+V.map(v=>`--kc-${v[0]}:${v[1]}!important`).join(';')+'}');
  /* texte */
  if(m.sz==='zoom'&&s.fs&&s.fs!==100)add(m.Z,`zoom:${s.fs/100}`);
  if(m.T){if(LH[s.lh])add(m.T,`line-height:${LH[s.lh]}!important`);if(s.ls)add(m.T,`letter-spacing:${s.ls==='l'?'.02em':'.05em'}!important;word-spacing:${s.ls==='l'?'.06em':'.14em'}!important`);}
  if(m.Q){if(s.wt)add(m.Q,`font-weight:${+s.wt}!important`);if(s.al)add(m.Q,`text-align:${s.al==='c'?'center':'justify'}!important`);}
  /* formes */
  const C2=m.C2||m.C;
  if(RD[s.rd]){const r=RD[s.rd];add(C2,`border-radius:${r}px!important`);add(m.P,`border-radius:${Math.min(r,22)}px!important`);add(m.B,`border-radius:${r>20?999:Math.min(r,14)}px!important`);}
  if(s.cs==='plein')add(m.C,'background:var(--kc-surface-2)!important;border-color:transparent!important;box-shadow:none!important');
  if(s.cs==='ombre')add(m.C,`background:var(--kc-surface)!important;border-color:transparent!important;box-shadow:0 1px 2px rgba(0,0,0,${dk?.5:.08}),0 8px 24px rgba(0,0,0,${dk?.42:.09})!important`);
  if(s.cs==='ligne')add(m.C,'background:transparent!important;border-color:transparent transparent var(--kc-border)!important;box-shadow:none!important;border-radius:0!important');
  if(s.bd==='2'){add(C2,'border-width:2px!important');if(!s.cs)add(m.C,'border-color:color-mix(in srgb,var(--kc-ink) 42%,var(--kc-border))!important');}
  if(s.bd==='0'&&!s.cs)add(m.C,'border-color:transparent!important');
  const sp=SP[s.sp];if(sp&&m.G){add(m.G[0],`gap:${sp[0]}px!important`);if(m.G[1])add(m.G[1],m.quiz?`min-height:calc(${Math.round(64*sp[1])}px * var(--qs,1))!important;padding-block:calc(${Math.round(13*sp[1])}px * var(--qs,1))!important`:`padding-block:${Math.round(14*sp[1])}px!important`);}
  if(m.W&&s.w){const w=s.w==='xl'?'none':Math.round(m.W[1]*WD[s.w])+'px';add(m.W[0],`max-width:${w}!important`);}
  if(m.card&&s.w){const w={s:640,l:1180,xl:1800}[s.w];add('#screen-concept-fc .fc-card-area',`max-width:min(calc(100vw - 150px),${w}px)!important`);}
  /* QCM */
  if(m.quiz){
    if(s.co==='2')R.push(`@media (min-width:760px){${sel('#screen-quiz :is(.kq-answers,.k137-os)')}{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}`);
    if(s.lt==='rond')add('#screen-quiz :is(.oltr,.k137-o>b)','border-radius:50%!important');if(s.lt==='carre')add('#screen-quiz :is(.oltr,.k137-o>b)','border-radius:4px!important');
    if(s.lt==='non')add('#screen-quiz .kq-answers .ob'+OB+' .oltr,#screen-quiz .k137-o'+KO+'>b','display:none!important');
    if(s.rl==='non'){add('#screen-quiz .kq-rail','display:none!important');add('#screen-quiz .kq-main','grid-template-columns:minmax(0,1fr)!important');}
    if(s.rl==='g')R.push(`@media (min-width:1024px){${sel('#screen-quiz .kq-main')}{grid-template-columns:288px minmax(0,1fr)}${sel('#screen-quiz .kq-rail')}{order:-1}}`);
    if(s.st)add('#screen-quiz .kq-actions','position:sticky!important;bottom:0;z-index:6;padding:12px 0 calc(12px + env(safe-area-inset-bottom));background:var(--kc-bg)');
  }
  if(m.pdf){const p=PT.find(x=>x[0]===s.pt);if(p&&p[2])add(splitSel(m.pdf).map(x=>x+':not(.night):not(.k91-nt) :is(.ca-page,.k146-pg,.kst-pg)>canvas').join(','),`filter:${p[2]}`);
    if(s.pg)add(splitSel(m.pdf).map(x=>x+' :is(.ca-page,.k146-pg,.kst-pg)').join(','),s.pg==='plat'?'box-shadow:none!important;border-radius:0!important':'box-shadow:0 10px 40px rgba(0,0,0,.35)!important;border-radius:10px!important;overflow:hidden');}
  /* à l'écran */
  (s.hide||[]).forEach(h=>{const x=(m.H||[]).find(y=>y[0]===h);if(x)add(x[3],'display:none!important');});
  if(s.foc&&m.site){add('header.topbar,#desktop-left,.bnav,#topbar-reveal-strip,#desktop-right','display:none!important');R.push(`${b}{padding-left:0!important;padding-right:0!important;padding-top:0!important}`);}
  if(s.calm)add(splitSel(m.r).map(x=>x+','+x+' *').join(','),'animation-duration:.01ms!important;animation-delay:0s!important;transition-duration:.01ms!important');
  return R.join('\n');
}
/* coupe « a,b » hors des parenthèses */
function splitSel(s){const o=[];let d=0,c='';for(const x of String(s||'')){if(x==='(')d++;if(x===')')d--;if(x===','&&!d){o.push(c.trim());c='';}else c+=x;}if(c.trim())o.push(c.trim());return o;}
function font(f,d){if(d[1]&&!$('kp-font-'+f)){const l=D.createElement('link');l.id='kp-font-'+f;l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+d[1]+'&display=swap';D.head.appendChild(l);}}

let CUR='',FORCED=null,LAST='';
/* clair / sombre du mode : seulement la classe, le choix du site (kp_theme) ne bouge pas */
function side(k){
  const s=k?eff(k):{},bg=k&&!def(k).dark?bgc(s):'',B=D.body,site=EX(()=>LS.getItem('kp_theme'))==='cobalt-dark'||EX(()=>_themeIsAuto()&&_sysDark());
  const want=bg?lum(bg)<.3:FORCED!=null?!!site:null;if(want==null)return;
  FORCED=bg?want:null;if(B.classList.contains('dark')!==want){B.classList.toggle('dark',want);if(B.dataset.screen==='mindmap-editor'&&window.KM&&window.KM.applyBg)EX(()=>window.KM.applyBg());}   /* la carte mentale peint ses idées elle-même, selon clair ou sombre */
}
function apply(){
  const k=now(),B=D.body;side(k);
  if(k){if(B.dataset.kpsn!==k)B.dataset.kpsn=k;}else if(B.dataset.kpsn)delete B.dataset.kpsn;
  const c=k?css(k):'';let st=$('kpsn-css');if(c!==LAST||!st){if(!st){st=D.createElement('style');st.id='kpsn-css';D.head.appendChild(st);}st.textContent=c;LAST=c;if(window.kcInkOn)window.kcInkOn();}
  if(k!==CUR){CUR=k;if(P&&P.live&&k!==P.k){if(k)openP(k);else shut();}}
  btn(k);
}
/* le bouton, au même endroit dans chaque mode : à la fin de la barre du haut */
function btn(k){
  const m=k&&def(k);if(!m)return;let h=null;
  {const q=base(k)==='pdf'&&D.querySelector('#ca-viewer [data-a="menu"]');if(q){const o=D.querySelector('#ca-viewer .kpsn-open');if(o){if(o.nextElementSibling!==q)q.before(o);return;}h=q.parentElement;}}   /* à gauche du menu ⋮, qui change de côté avec la disposition */
  if(!h)for(const x of splitSel(m.host)){h=D.querySelector(x);if(h&&h.getClientRects().length)break;h=null;}
  if(!h||h.querySelector(':scope>.kpsn-open'))return;
  const b=D.createElement('button');b.type='button';b.className='kpsn-open '+m.cls;b.title='Personnaliser ce mode';b.setAttribute('aria-label','Personnaliser ce mode');b.innerHTML='<span class="ms">brush</span>';
  if(base(k)==='quiz'){const q=h.querySelector('.kq-quit')||h.lastElementChild;b.style.order=q&&q.style.order||'59';h.insertBefore(b,q);}
  else{const q=h.querySelector(':scope>[data-a="menu"]');if(q)q.before(b);else h.appendChild(b);}
}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.kpsn-open');if(!b)return;e.preventDefault();e.stopPropagation();if(P)shut();else openP(now());},true);

/* ═════════ le panneau ═════════ */
let P=null,TAB='st';
const has=(m,k)=>{switch(k){case 'bg':case 'ac':case 'calm':return true;case 'fs':return !!m.sz;case 'ft':return !!(m.T||m.Q);case 'lh':case 'ls':return !!m.T;case 'wt':case 'al':return !!m.Q;case 'w':return !!(m.W||m.card);case 'sp':return !!m.G;
  case 'cs':case 'bd':return !!m.C;case 'rd':return !!(m.C||m.B);case 'ok':return !!m.ok;case 'co':case 'lt':case 'st':case 'rl':return !!m.quiz;case 'pt':case 'pg':return !!m.pdf;case 'foc':return !!m.site;case 'hide':return !!(m.quiz||(m.H||[]).length);}return false;};
/* ne garde que ce que ce mode sait faire */
function fit(k,s){const m=def(k),o={};Object.keys(s).forEach(x=>{if(!has(m,x)||s[x]===''||s[x]==null||s[x]===0)return;if(x==='hide'){const L=s.hide.filter(h=>m.quiz?qf()&&qf().list.some(q=>q[0]===h):(m.H||[]).some(y=>y[0]===h));if(L.length)o.hide=L;}else if(x==='bg'&&m.dark&&lum(bgc(s)||'#000000')>=.3)return;else o[x]=s[x];});return o;}
const sizeOf=(k,s)=>{const m=def(k);return m.sz==='zoom'?s.fs||100:m.sz.get();};
/* écrire : taille et éléments du QCM vont dans leurs réglages d'avant (A− / A+, « Autour de la question »), le reste dans kp_ui */
function write(k,s,quiet){
  const m=def(k),o=fit(k,s);P&&!quiet&&P.un.push(snap(k));if(P&&P.un.length>40)P.un.shift();
  if(m.quiz){if(s.fs&&m.sz.get()!==s.fs)m.sz.set(s.fs);delete o.fs;if(s.hide&&qf())qf().set(s.hide);delete o.hide;}
  all();if(Object.keys(o).length||VAR[k]&&UI[VAR[k][0]])UI[k]=o;else delete UI[k];put();apply();
}
const snap=k=>{const m=def(k),s=Object.assign({},eff(k));if(m.quiz){s.fs=m.sz.get();if(qf())s.hide=qf().off();}return JSON.stringify({own:!!all()[k],s});};
const cur=()=>Object.assign({},eff(P.k));
function set(x,v){const s=cur();if(v===''||v==null)delete s[x];else s[x]=v;if(def(P.k).quiz){if(x!=='fs')delete s.fs;if(x!=='hide')delete s.hide;}write(P.k,s);draw();}
const seg=(x,L,v)=>`<div class="kpsn-sg" role="group">${L.map(o=>`<button type="button" data-s="${x}" data-v="${esc(o[0])}" aria-pressed="${String(v||'')===String(o[0])}">${o[2]?`<span class="ms">${o[2]}</span>`:''}${esc(o[1])}</button>`).join('')}</div>`;
const row=(t,h,d)=>`<div class="kpsn-r"><div class="kpsn-l"><b>${t}</b>${d?`<small>${d}</small>`:''}</div>${h}</div>`;
const sw=(x,on,t,d,ic)=>`<label class="kpsn-w">${ic?`<span class="ms">${ic}</span>`:''}<span><b>${t}</b>${d?`<small>${d}</small>`:''}</span><span class="kp-switch"><input type="checkbox" data-t="${x}"${on?' checked':''}><span></span></span></label>`;
/* petit dessin d'un style : une question et trois réponses, avec ses vraies couleurs */
function thumb(s){
  const dk0=D.body.classList.contains('dark'),bg=bgc(s)||(dk0?'#111114':'#ffffff'),dk=lum(bg)<.3,ink=dk?'#f4f4f5':'#15151a',ac=hex(s.ac)?s.ac:'var(--kc-primary)',r=s.rd?Math.min(7,RD[s.rd]/3):3.5,big=(s.fs||100)/100,g=s.sp==='l'?4:s.sp==='s'?1.6:2.8,w=s.w==='s'?64:s.w==='l'?92:80;
  const line=mix(bg,dk?70:80,ink),fill=s.cs==='plein'?mix(bg,86,ink):'transparent',bd=s.cs==='ligne'?`border-bottom:1px solid ${line}`:s.cs==='plein'||s.cs==='ombre'?'':`border:${s.bd==='2'?1.6:1}px solid ${line}`;
  return `<span class="kpsn-th" style="background:${bg}"><span style="width:${w}%;gap:${g}px"><i style="height:${Math.round(4*big+1)}px;width:78%;background:${ink};border-radius:2px"></i>${[1,0,0].map(a=>`<i style="height:${Math.round(8*big)}px;border-radius:${s.cs==='ligne'?0:r}px;${a?`background:${ac}`:`background:${fill};${bd}${s.cs==='ombre'?`;box-shadow:0 1px 4px rgba(0,0,0,.28)`:''}`}"></i>`).join('')}</span></span>`;
}
const same=(a,b)=>{const f=o=>JSON.stringify(Object.keys(o).filter(x=>x!=='hide'&&x!=='fs').sort().map(x=>[x,String(o[x])]));return f(a)===f(b);};
const mine=()=>{const a=J('kp_ui_st',[]);return Array.isArray(a)?a:[];};
function tabs(m){return [['st','Styles','auto_awesome_mosaic'],...(has(m,'fs')||has(m,'ft')?[['tx','Texte','text_fields']]:[]),['co','Couleurs','palette'],['fo','Formes','rounded_corner'],['ec','À l’écran','visibility']];}
function body(){
  const k=P.k,m=def(k),s=eff(k),ph=phone();
  if(TAB==='st'){const L=mine();return `<div class="kpsn-g">${PRE.map((p,i)=>{const f=fit(k,p[1]);return `<button type="button" class="kpsn-st" data-p="${i}" aria-pressed="${same(f,fit(k,s))}">${thumb(f)}<b>${p[0]}</b></button>`;}).join('')}</div>
    <h3>Mes styles</h3>${L.length?`<div class="kpsn-g">${L.map((x,i)=>`<div class="kpsn-my"><button type="button" class="kpsn-st" data-m="${i}" aria-pressed="${same(fit(k,x.s||{}),fit(k,s))}">${thumb(fit(k,x.s||{}))}<b translate="no">${esc(x.n)}</b></button><button type="button" class="kpsn-x" data-md="${i}" aria-label="Supprimer ce style" title="Supprimer ce style"><span class="ms">close</span></button></div>`).join('')}</div>`:'<p class="kpsn-p">Règle la page comme tu veux, puis garde le résultat pour le remettre en un clic.</p>'}<button type="button" class="btn btn-g kpsn-full" data-a="keep"><span class="ms">bookmark_add</span>Garder ce style</button>`;}
  if(TAB==='tx'){const v=sizeOf(k,s),z=m.sz==='zoom'?{min:70,max:180,step:10}:m.sz;
    return (m.sz?row('Taille',`<div class="kpsn-rg"><button type="button" data-a="fs-" aria-label="Plus petit">A</button><input type="range" data-r="fs" min="${z.min}" max="${z.max}" step="${z.step}" value="${v}" aria-label="Taille du texte"><button type="button" data-a="fs+" aria-label="Plus grand">A</button><output>${v} %</output></div>`):'')
    +(has(m,'ft')?row('Écriture',`<div class="kpsn-ft">${FT.map(f=>{const d=f[0]&&EX(()=>LOOK_FONTS[f[0]]);if(d&&f[0]!=='dys')font(f[0],d);return `<button type="button" data-s="ft" data-v="${f[0]}" aria-pressed="${(s.ft||'')===f[0]}" style="${d?`font-family:'${d[0]}',sans-serif`:''}"><i>Aa</i>${f[1]}</button>`;}).join('')}</div>`):'')
    +(has(m,'lh')?row('Espace entre les lignes',seg('lh',[['s','Serré'],['','Normal'],['l','Aéré'],['xl','Très aéré']],s.lh)):'')
    +(has(m,'ls')?row('Espace entre les lettres',seg('ls',[['','Normal'],['l','Un peu'],['xl','Beaucoup']],s.ls)):'')
    +(has(m,'wt')?row(m.quiz?'Question':'Titre',seg('wt',[['400','Fin'],['','Normal'],['700','Gras']],s.wt)+seg('al',[['','À gauche','format_align_left'],['c','Au centre','format_align_center']],s.al)):'');}
  if(TAB==='co')return row('Fond',`<div class="kpsn-sw"><button type="button" data-s="bg" data-v="" aria-pressed="${!s.bg}" title="Comme le site" class="no"><span class="ms">block</span></button>${BG.filter(b=>!m.dark||lum(b[2])<.3).map(b=>`<button type="button" data-s="bg" data-v="${b[0]}" aria-pressed="${s.bg===b[0]}" title="${b[1]}" aria-label="${b[1]}" style="background:${b[2]}"></button>`).join('')}<label title="Ma couleur" class="my${hex(s.bg)?' on':''}"${hex(s.bg)?` style="background:${s.bg}"`:''}><span class="ms">colorize</span><input type="color" data-c="bg" value="${bgc(s)||'#14181f'}" aria-label="Ma couleur de fond"></label></div>`,m.dark?'':'Un fond clair rend ce mode clair, le reste du site ne change pas')
    +row('Couleur principale',`<div class="kpsn-sw rd"><button type="button" data-s="ac" data-v="" aria-pressed="${!s.ac}" title="Comme le site" class="no"><span class="ms">block</span></button>${AC.map(c=>`<button type="button" data-s="ac" data-v="${c}" aria-pressed="${s.ac===c}" aria-label="Couleur ${c}" style="background:${c}"></button>`).join('')}<label title="Ma couleur" class="my${hex(s.ac)&&!AC.includes(s.ac)?' on':''}"${hex(s.ac)&&!AC.includes(s.ac)?` style="background:${s.ac}"`:''}><span class="ms">colorize</span><input type="color" data-c="ac" value="${s.ac||'#6366f1'}" aria-label="Ma couleur principale"></label></div>`)
    +(has(m,'ok')?row('Juste et faux',`<div class="kpsn-sg">${OKC.map(o=>`<button type="button" data-s="ok" data-v="${o[0]}" aria-pressed="${(s.ok||'')===o[0]}"><i style="background:${o[2]}"></i><i style="background:${o[3]}"></i>${o[1]}</button>`).join('')}</div>`,'Bleu / orange se distingue mieux si tu confonds le rouge et le vert'):'')
    +(has(m,'pt')&&(!m.quiz||D.querySelector(m.pdf))?row('Pages du PDF',seg('pt',PT.map(p=>[p[0],p[1]]),s.pt),'Change seulement ce que tu vois, jamais le fichier'):'');
  if(TAB==='fo')return (has(m,'w')&&!ph?row(m.card?'Largeur de la carte':'Largeur de la page',seg('w',[['s','Étroite'],['','Normale'],['l','Large'],['xl','Tout l’écran']],s.w)):'')
    +(has(m,'sp')?row('Espacement',seg('sp',[['s','Serré'],['','Normal'],['l','Aéré'],['xl','Très aéré']],s.sp)):'')
    +(has(m,'cs')?row(m.quiz?'Cadre des réponses':'Style des cadres',seg('cs',[['','Contour'],['plein','Plein'],['ombre','Ombre'],['ligne','Ligne']],s.cs)):'')
    +(has(m,'rd')?row('Coins',seg('rd',[['z','Droits'],['s','Légers'],['','Normaux'],['l','Ronds'],['xl','Très ronds']],s.rd)):'')
    +(has(m,'bd')?row('Bordures',seg('bd',[['0','Aucune'],['','Fines'],['2','Marquées']],s.bd)):'')
    +(m.quiz?row('Lettres A, B, C, D',seg('lt',[['','Comme le site'],['rond','Rondes'],['carre','Carrées'],['non','Sans']],s.lt))+(ph?'':row('Réponses',seg('co',[['','En colonne','view_agenda'],['2','Deux par ligne','grid_view']],s.co))+row('Panneau Questions et score',seg('rl',[['','À droite'],['g','À gauche'],['non','Caché']],s.rl))):'')
    +(has(m,'pg')&&!m.quiz?row('Bord des pages',seg('pg',[['','Normal'],['plat','Sans ombre'],['rond','Arrondi']],s.pg)):'');
  const hid=m.quiz?qf()?qf().off():[]:s.hide||[],L=m.quiz?qf()?qf().list:[]:m.H||[];
  return (L.length?`<h3>Ce que je vois</h3>`+L.map(h=>sw('h:'+h[0],!hid.includes(h[0]),h[m.quiz?2:1],'',h[m.quiz?1:2])).join(''):'')
    +`<h3>Confort</h3>`+(has(m,'foc')?sw('foc',s.foc,'Seulement la révision','Cache le menu et la barre du site pendant ce mode','center_focus_strong'):'')+(m.quiz?sw('st',s.st,'Boutons toujours visibles','« Précédente » et « Suivante » restent en bas','vertical_align_bottom'):'')+sw('calm',s.calm,'Sans animation','Tout change d’un coup','motion_photos_off')
    +((m.links||[]).filter(l=>P.live&&(!l[4]||l[4]())).map((l,i)=>`<button type="button" class="kpsn-lk" data-l="${m.links.indexOf(l)}"><span class="ms">${l[0]}</span><span><b>${l[1]}</b><small>${l[2]}</small></span><span class="ms">chevron_right</span></button>`).join(''));
}
/* aperçu quand le mode n'est pas à l'écran (ouvert depuis les Paramètres) */
function demo(){
  const m=def(P.k),s=eff(P.k),dk0=D.body.classList.contains('dark'),bg=bgc(s)||(dk0?'#09090b':'#ffffff'),dk=lum(bg)<.3,ink=dk?'#f4f4f5':'#0b0b0f',ac=hex(s.ac)?s.ac:'var(--kc-primary)',f=s.ft&&EX(()=>LOOK_FONTS[s.ft][0]),r=s.rd?RD[s.rd]:12,z=Math.min(1.5,sizeOf(P.k,s)/100),bd=mix(bg,dk?78:86,ink),ok=OKC.find(o=>o[0]===(s.ok||''))||OKC[0];
  const cs=s.cs==='plein'?`background:${mix(bg,88,ink)};border:1px solid transparent`:s.cs==='ombre'?`border:1px solid transparent;box-shadow:0 4px 16px rgba(0,0,0,.25)`:s.cs==='ligne'?`border:0;border-bottom:1px solid ${bd}`:`border:${s.bd==='2'?2:1}px solid ${s.bd==='0'?'transparent':bd}`;
  return `<div class="kpsn-demo" style="background:${bg};color:${ink};${f?`font-family:'${f}',sans-serif;`:''}line-height:${LH[s.lh]||1.4}"><p style="font-size:${15*z}px;font-weight:${s.wt||600};text-align:${s.al==='c'?'center':'left'}">Quel os forme le talon ?</p><div style="display:grid;gap:${s.sp==='s'?5:s.sp==='l'?12:s.sp==='xl'?16:8}px;${s.co==='2'?'grid-template-columns:1fr 1fr':''}">${[['A','Le calcanéus',1],['B','Le talus',0]].map(x=>`<span style="border-radius:${s.cs==='ligne'?0:r}px;${cs};font-size:${13*z}px;${x[2]&&m.ok?`border-color:${ok[2]};background:${mix(ok[2],16,bg)}`:''}">${s.lt==='non'?'':`<i style="border-radius:${s.lt==='rond'?'50%':s.lt==='carre'?'3px':'7px'};background:${x[2]?ac:mix(bg,86,ink)};color:${x[2]?'#fff':ink}">${x[0]}</i>`}${x[1]}</span>`).join('')}</div></div>`;
}
function draw(){
  if(!P)return;const m=def(P.k),T=tabs(m);if(!T.some(t=>t[0]===TAB))TAB='st';const el=P.el,b=el.querySelector('.kpsn-b'),top=P.tab===TAB?b.scrollTop:0,fo=D.activeElement&&el.contains(D.activeElement)?D.activeElement:null,key=fo&&['s','v','t','p','m','a','r','tab'].map(x=>fo.dataset[x]!=null?`[data-${x}="${CSS.escape(fo.dataset[x])}"]`:'').join('');
  const v=VAR[P.k0]&&P.live;
  el.querySelector('.kpsn-h b').textContent=v&&P.k===P.k0?VAR[P.k0][1]:m.n;el.querySelector('.kpsn-v').innerHTML=v?seg('__v',[['quiz','Tous les QCM'],[P.k0,VAR[P.k0][1]+' seulement']],P.k):'';
  el.querySelector('.kpsn-dm').innerHTML=P.live?'':demo();
  el.querySelector('.kpsn-tb').innerHTML=T.map(t=>`<button type="button" role="tab" data-tab="${t[0]}" aria-selected="${t[0]===TAB}"><span class="ms">${t[2]}</span>${t[1]}</button>`).join('');
  b.innerHTML=body();b.scrollTop=top;P.tab=TAB;el.querySelector('[data-a="undo"]').disabled=!P.un.length;
  if(key){const f=el.querySelector(key);if(f)f.focus({preventScroll:true});}
}
function openP(k){
  if(!k)return;if(P)shut(true);const live=now()===k,el=D.createElement('aside');el.className='kpsn';el.setAttribute('role','dialog');el.setAttribute('aria-label','Personnaliser');
  el.innerHTML=`<header class="kpsn-h"><div><small>Personnaliser</small><b></b></div><button type="button" class="kpsn-ib" data-a="undo" title="Annuler le dernier changement" aria-label="Annuler le dernier changement"><span class="ms">undo</span></button><button type="button" class="kpsn-ib" data-a="x" title="Fermer" aria-label="Fermer"><span class="ms">close</span></button></header><div class="kpsn-v"></div><div class="kpsn-dm"></div><div class="kpsn-tb" role="tablist"></div><div class="kpsn-b"></div><footer class="kpsn-f"><button type="button" class="btn btn-g" data-a="reset"><span class="ms">restart_alt</span>Comme le site</button><button type="button" class="btn btn-p" data-a="copy"><span class="ms">content_copy</span>Utiliser ailleurs</button></footer>`;
  D.body.appendChild(el);P={el,k:VAR[k]&&!all()[k]?VAR[k][0]:k,k0:k,live,un:[],back:D.activeElement};
  el.addEventListener('click',click);el.addEventListener('input',input);el.addEventListener('change',e=>{const c=e.target.closest('[data-c]');if(c){P.hold=0;draw();}});
  ['keydown','keyup','keypress','wheel','pointerdown','mousedown'].forEach(t=>el.addEventListener(t,e=>e.stopPropagation()));
  draw();if(live&&innerWidth>=1100)D.documentElement.classList.add('kpsn-on');requestAnimationFrame(()=>{el.classList.add('in');setTimeout(()=>dispatchEvent(new Event('resize')),60);});el.querySelector('[data-a="x"]').focus({preventScroll:true});
}
function shut(now){if(!P)return;const p=P;P=null;p.el.classList.remove('in');if(D.documentElement.classList.contains('kpsn-on')){D.documentElement.classList.remove('kpsn-on');setTimeout(()=>dispatchEvent(new Event('resize')),60);}if(now===true)p.el.remove();else setTimeout(()=>p.el.remove(),240);if(p.back&&p.back.isConnected&&p.back.focus)p.back.focus({preventScroll:true});}
addEventListener('keydown',e=>{if(P&&e.key==='Escape'&&!D.querySelector('.kc-dlg-bg')){e.preventDefault();e.stopImmediatePropagation();shut();}},true);
function input(e){
  const r=e.target.closest('[data-r]');if(r){const v=+r.value;r.parentElement.querySelector('output').textContent=v+' %';const s=cur();s.fs=v;const q=P.hold;P.hold=1;write(P.k,s,q);P.el.querySelector('[data-a="undo"]').disabled=false;clearTimeout(P.ht);P.ht=setTimeout(()=>{if(P)P.hold=0;},500);return;}
  const c=e.target.closest('[data-c]');if(c&&hex(c.value)){if(window.kcColNow)window.kcColNow();const s=cur();s[c.dataset.c]=c.value;if(def(P.k).quiz){delete s.fs;delete s.hide;}const q=P.hold;P.hold=1;write(P.k,s,q);c.parentElement.style.background=c.value;c.parentElement.classList.add('on');return;}
  const t=e.target.closest('[data-t]');if(t){const x=t.dataset.t,on=t.checked;if(x[0]==='h'&&x[1]===':'){const m=def(P.k),h=x.slice(2),L=(m.quiz?qf().off():eff(P.k).hide||[]).filter(y=>y!==h);if(!on)L.push(h);const s=cur();s.hide=L;if(m.quiz)delete s.fs;write(P.k,s);draw();}else set(x,on?1:'');}
}
async function click(e){
  const t=e.target.closest('button');if(!t||!P)return;const k=P.k,m=def(k),d=t.dataset;
  if(d.tab){TAB=d.tab;draw();return;}
  if(d.s==='__v'){P.k=d.v;P.un=[];draw();return;}
  if(d.s!=null){set(d.s,d.v);return;}
  if(d.p!=null||d.m!=null){const s=Object.assign({},d.p!=null?PRE[+d.p][1]:mine()[+d.m].s);if(m.quiz){s.fs=s.fs||100;s.hide=(s.hide||[]).filter(h=>qf()&&qf().list.some(q=>q[0]===h));}write(k,s);draw();return;}
  if(d.md!=null){const L=mine(),x=L[+d.md];L.splice(+d.md,1);try{LS.setItem('kp_ui_st',JSON.stringify(L));}catch(e){}draw();if(typeof showNotif==='function')showNotif('Style « '+x.n+' » supprimé','ok');return;}
  if(d.l!=null){m.links[+d.l][3]();return;}
  if(d.a==='x')shut();
  else if(d.a==='undo'){const o=P.un.pop();if(o){const u=JSON.parse(o);write(k,u.s,true);if(!u.own&&VAR[k]){delete UI[k];put();apply();}draw();}}
  else if(d.a==='fs-'||d.a==='fs+'){const s=cur(),z=m.sz==='zoom'?{min:70,max:180,step:10}:m.sz;s.fs=Math.max(z.min,Math.min(z.max,sizeOf(k,s)+(d.a==='fs+'?10:-10)));if(m.quiz)delete s.hide;write(k,s);draw();}
  else if(d.a==='reset'){const s=m.quiz?{fs:100,hide:qf()?qf().def:[]}:{};write(k,s);if(VAR[k]){delete UI[k];put();apply();}draw();if(typeof showNotif==='function')showNotif('Comme le site. La flèche en haut du panneau annule','ok');}
  else if(d.a==='keep'){const n=await window.kcPrompt('Nom de ce style','Mon style '+(mine().length+1),{icon:'bookmark_add',max:40});if(!n||!P)return;const s=JSON.parse(snap(k)).s,L=mine();L.push({id:'u'+Date.now().toString(36),n:String(n).slice(0,40),s});try{LS.setItem('kp_ui_st',JSON.stringify(L.slice(-24)));}catch(e){}TAB='st';draw();}
  else if(d.a==='copy')copy();
}
function copy(){
  const k=P.k,s=JSON.parse(snap(k)).s,L=Object.keys(M).filter(x=>x!==base(k));
  window.kcDlg({title:'Utiliser ce style ailleurs',sub:'Chaque mode prend ce qu’il sait faire',icon:'content_copy',body:`<div class="kpsn-cp"><label class="kpsn-w"><span class="ms">done_all</span><span><b>Tous les modes</b></span><input type="checkbox" data-all></label>${L.map(x=>`<label class="kpsn-w"><span class="ms">${M[x].ic}</span><span><b>${M[x].n}</b><small>${M[x].d}</small></span><input type="checkbox" value="${x}"></label>`).join('')}</div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok>Appliquer</button>',
    onOpen(bg){bg.addEventListener('change',e=>{const a=bg.querySelector('[data-all]'),C=[...bg.querySelectorAll('input[value]')];if(e.target===a)C.forEach(c=>{c.checked=a.checked;});else a.checked=C.every(c=>c.checked);});this._bg=bg;},
    onOk(){const C=[...D.querySelectorAll('.kpsn-cp input[value]:checked')].map(c=>c.value);C.forEach(x=>{const o=Object.assign({},s);if(x==='quiz'&&!o.fs)o.fs=100;if(x==='quiz')delete o.hide;write(x,o,true);});if(C.length&&typeof showNotif==='function')showNotif(`Style appliqué à ${C.length} mode${C.length>1?'s':''}`,'ok');if(P)draw();}});
}

/* ═════════ Paramètres → Apparence : tous les modes ═════════ */
function card(){
  const p=$('mg-panel-settings');if(!p||$('kpsn-card'))return;const c=D.createElement('div');c.className='settings-card';c.id='kpsn-card';
  c.innerHTML=`<div class="settings-card-header"><span class="ms" style="font-size:18px;color:var(--primary)">brush</span><div><div class="settings-card-title">Modes de révision</div><div class="settings-card-desc">Texte, couleurs, formes et éléments visibles, mode par mode</div></div></div><div class="kpsn-ls">${Object.keys(M).map(k=>`<button type="button" data-kz="${k}"><span class="ms">${M[k].ic}</span><span><b>${M[k].n}</b><small>${M[k].d}</small></span><span class="ms">chevron_right</span></button>`).join('')}</div>`;
  c.addEventListener('click',e=>{const b=e.target.closest('[data-kz]');if(b)openP(b.dataset.kz);});p.append(c);
}

/* ═════════ suivi ═════════ */
let RQ=0;const soon=()=>{if(!RQ)RQ=requestAnimationFrame(()=>{RQ=0;apply();});};
function start(){
  card();apply();new MutationObserver(soon).observe(D.body,{attributes:true,attributeFilter:['data-screen'],childList:true});
  /* barres redessinées par leur mode (Ultra, S'exercer, oral, schémas, sujets) : le bouton revient */
  ['ua-root','kxo-root','screen-mindmap-editor'].forEach(i=>{const e=$(i);if(e)new MutationObserver(soon).observe(e,{childList:true});});
  D.addEventListener('click',()=>{if(CUR)setTimeout(soon,120);},true);addEventListener('resize',soon);addEventListener('storage',e=>{if(e.key===uk){UI=J(uk,{});soon();}});
  /* on change clair / sombre à la main pendant un mode qui a son fond : ce choix gagne, le fond du mode s'efface */
  if(typeof window.applyTheme==='function'){const f=window.applyTheme;window.applyTheme=function(t){const r=f.apply(this,arguments),k=CUR,s=k&&eff(k),b=s&&bgc(s);if(b&&!def(k).dark&&D.body.classList.contains('dark')!==(lum(b)<.3)&&FORCED!=null&&LAST0!==LS.getItem('kp_theme')){const o=Object.assign({},s);delete o.bg;FORCED=null;UI[UI[k]?k:base(k)]=o;put();}LAST0=LS.getItem('kp_theme');soon();return r;};}
}
let LAST0=LS.getItem('kp_theme');
window.kcPerso={open:k=>openP(k||now()),close:shut,modes:M,now,_css:css};
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start);else start();
})();
