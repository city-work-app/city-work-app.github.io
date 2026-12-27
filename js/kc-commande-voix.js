/* =========================================================
   kc-commande-voix.js — v217, v221 (27 déc. 2026) : TOUT LE SITE À LA VOIX
   Un clic sur le micro (barre du haut, page Aide, Paramètres › Accessibilité) ou la touche V, puis on parle librement.
   kcVoiceCmd.start() · .stop() · .toggle() · .help() · .run('phrase') (pour les tests) · .card() (réglages, kc-acces.js)
   1. L'oreille : kcMic (kc-oral.js, groupe « oral ») choisit comment écrire la voix :
        web = reconnaissance du navigateur · groq / gemini = clé de l'étudiant · local = Whisper, dans l'appareil (Opera, Firefox sans clé).
      Un autre outil prend le micro (oral, dictée des notes) → on se met en pause, puis on reprend.
   2. Comprendre : norm() (sans accents, chiffres en chiffres) puis la table des ordres run() ; en dernier, le texte des boutons à l'écran (find()).
      Sans verbe (« clique sur… »), il faut le nom presque exact : une conversation dans la pièce ne déclenche rien.
   2 bis. Un nom de matière, dossier, cours, annale, PDF : kc-voix-noms.js (KVN) compare le SON. Un seul nom proche → il s'ouvre ; plusieurs → liste
      « Lequel ? » (choose(), #kvc-l), le choix est retenu (kp_vc_nom) ; « l'autre » = rouvre la liste. Phrase pas comprise → got() réécoute une fois le même
      enregistrement avec les noms qui sonnent pareil soufflés à l'oreille.
   3. Les numéros (« montre les numéros ») : une pastille sur chaque bouton, on dit le chiffre. Sert aussi quand deux boutons ont le même nom.
   4. Écrire : « écris… » ou choisir un champ, puis parler ; « terminé » quitte le champ. Jamais dans un champ de mot de passe.
   Réglages : kp_vc_auto '1' = écoute dès l'ouverture · kp_vc_talk '1' = le site répond à voix haute · kp_vc_ok '1' = première explication vue.
   Nouvel ordre → une ligne dans run() ET une ligne dans HELP (fr, es, en). Styles : css/finitions.css « Commande à la voix ».
   ========================================================= */
(function(){
'use strict';
const D=document,W=window,$=id=>D.getElementById(id);
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const G=(n,d)=>{try{const v=(0,eval)(n);return v==null?d:v;}catch(e){return d;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const lg=()=>{const l=(D.documentElement.lang||'fr').slice(0,2);return /^(fr|es|en|pt|it|de|ca)$/.test(l)?l:'fr';};
const LOC={fr:'fr-FR',es:'es-ES',en:'en-US',pt:'pt-PT',it:'it-IT',de:'de-DE',ca:'ca-ES'};
const scr=()=>D.body.dataset.screen||'',inQuiz=()=>scr()==='quiz'&&!!G('session',null);
const top=()=>W._kcAcc?W._kcAcc.top():null;

/* ═════════════ Comprendre ═════════════ */
const U={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100};
const X1={uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,veinte:20,one:1,two:2,three:3,four:4,five:5,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,twenty:20};
/* « vingt et un » → 21, « quatre vingt dix sept » → 97 (seulement si toute la suite est un nombre) */
function nums(t){
  const w=t.split(' '),o=[];let i=0;const fr=lg()==='fr';
  while(i<w.length){let j=i,L=[];while(j<w.length&&(w[j] in U||(w[j]==='et'&&L.length&&w[j+1] in U))){if(w[j]!=='et')L.push(w[j]);j++;}
    if(L.length&&(fr||L.length===1&&L[0]==='six')){let n=0;for(let k=0;k<L.length;k++){const v=U[L[k]];if(v===100)n=(n||1)*100;else if(v===20&&n%100===4&&k&&L[k-1]==='quatre')n+=76;else n+=v;}
      o.push(L.length===1&&/^(un|une)$/.test(L[0])&&w.length>1&&!/^(numero|page|question|reponse)$/.test(w[i-1]||'')?L[0]:String(n));i=j;}
    else{o.push(!fr&&w[i] in X1&&(w.length===1||/^(numero|number|page|pagina|question|pregunta|respuesta|answer)$/.test(w[i-1]||''))?String(X1[w[i]]):w[i]);i++;}}
  return o.join(' ');
}
const flat=s=>String(s||'').toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9%+]+/g,' ').replace(/\s+/g,' ').trim();
const POLI=/^(?:(?:euh|heu|hum|ok|okay|alors|bon|donc|et|ensuite|maintenant|s il (?:te|vous) plait|stp|tu peux|peux tu|est ce que tu peux|je veux|je voudrais|j aimerais|vas y|city work|por favor|puedes|quiero|please|can you|i want to|now)\s+)+/,POLF=/\s+(?:s il (?:te|vous) plait|stp|por favor|please|merci)$/;
const norm=s=>nums(flat(s).replace(POLI,'').replace(POLF,''));
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let p=Array.from({length:n+1},(_,i)=>i);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
const near=(a,b)=>a===b||(a.length>3&&b.length>3&&(a.replace(/[sx]$/,'')===b.replace(/[sx]$/,'')||lev(a,b)<=(Math.min(a.length,b.length)>9?2:1)));
const STOPW=new Set('le la les l un une des de du d a au aux en sur dans et ou mon ma mes ce cette ces el los las una del al en mi mis y the to on in of my'.split(' '));
const words=t=>{const w=t.split(' ').filter(x=>x&&!STOPW.has(x));return w.length?w:t.split(' ').filter(Boolean);};
/* ressemblance entre ce qu'on a dit et un nom affiché : 1 = pareil */
function sim(q,l){
  if(!q||!l)return 0;if(q===l)return 1;const A=words(q),B=words(l);if(!A.length||!B.length)return 0;
  if(A.join(' ')===B.join(' '))return .98;if(A.join('')===B.join(''))return .97;
  let n=0;A.forEach(a=>{if(B.some(b=>near(a,b)))n++;});const c=n/A.length;if(c<.6)return 0;
  let s=c*(.62+.3*Math.min(1,A.length/B.length));if(c===1&&near(A[0],B[0]))s+=.06;return Math.min(.95,s);
}

/* mal entendu (« des sons » pour « descends », « mentre » pour « montre ») : on compare le son, seulement avec des ordres sans danger */
const son=t=>' '+t+' ';
const SONS=[[/ (?:l|d|j|s|m|t|n|c|qu) /g,' '],[/h/g,''],[/qu/g,'k'],[/ph/g,'f'],[/sc(?=[eiy])|c(?=[eiy])/g,'s'],[/[cq]/g,'k'],[/g(?=[eiy])/g,'j'],[/oi/g,'wa'],[/eau|au/g,'o'],[/ou/g,'u'],[/(?:ain|ein|in|im|un|um)(?![aeiouynm])/g,'I'],[/(?:en|em|an|am)(?![aeiouynm])/g,'A'],[/(?:on|om)(?![aeiouynm])/g,'O'],[/ai|ei|e[rz]\b/g,'e'],[/[stdpxz]+ /g,' '],[/([a-zA-Z]{2})e /g,'$1 '],[/ /g,''],[/(.)\1+/g,'$1']];
const ouie=t=>SONS.reduce((x,r)=>x.replace(r[0],r[1]),son(t));
const SAFE=['descends','monte','remonte','tout en haut','tout en bas','montre les numeros','cache les numeros','retour','ferme','suivante','precedente','lis la page','lis la question','affiche le cours','que puis je dire','fais defiler','arrete d ecouter','termine'];
function hear(t){if(lg()!=='fr'||t.split(' ').length>6)return '';const k=ouie(t);if(k.length<3)return '';
  const L=SAFE.map(c=>[c,lev(k,ouie(c)),ouie(c).length]).filter(x=>x[1]<=(x[2]>9?2:x[2]>3?1:0)).sort((a,b)=>a[1]-b[1]);return L.length&&(L.length===1||L[1][1]>L[0][1])?L[0][0]:'';}

/* ═════════════ Ce qui se clique à l'écran ═════════════ */
const SEL='button,a[href],input,select,textarea,summary,[contenteditable="true"],[contenteditable=""],[role=button],[role=tab],[role=menuitem],[role=option],[role=switch],[role=radio],[onclick],[data-nav],[tabindex="0"]';
const vis=e=>{const r=e.getBoundingClientRect();if(r.width<8||r.height<8)return null;const c=getComputedStyle(e);if(c.visibility==='hidden'||+c.opacity===0&&e.tagName!=='INPUT'||c.pointerEvents==='none')return null;return r;};
function txt(e){let t='';const w=D.createTreeWalker(e,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&n.parentElement.closest('.ms,script,style,[hidden]')?2:1});for(let n=w.nextNode();n&&t.length<200;n=w.nextNode())t+=' '+n.data;return t.replace(/\s+/g,' ').trim();}
function names(e){
  const o=[e.getAttribute('aria-label'),e.title,e.dataset.tooltip,e.placeholder];
  if(e.matches('input,select,textarea')){const l=e.labels&&e.labels[0]||e.closest('label');if(l)o.push(txt(l));if(/^(button|submit)$/.test(e.type))o.push(e.value);}
  else{const b=[...e.querySelectorAll('b,strong,h2,h3,h4')].slice(0,2);b.forEach(x=>o.push(txt(x)));o.push(txt(e));}
  return [...new Set(o.filter(Boolean).map(x=>flat(x)).filter(Boolean))];
}
function items(all){
  const root=top()||D.body;if(W._kcAcc)W._kcAcc.open(root===D.body?D.querySelector('.screen.active')||root:root);
  const L=[],H=innerHeight,Wd=innerWidth;
  root.querySelectorAll(SEL).forEach(e=>{
    if(e.closest('#kvc,#kvc-n,#kc-skip,[inert]')||e.disabled||e.type==='hidden'||e.type==='file')return;
    let r=vis(e);if(!r&&/^(checkbox|radio)$/.test(e.type||'')){const l=e.closest('label');if(!l||!(r=vis(l)))return;}if(!r)return;
    const inV=r.bottom>0&&r.top<H&&r.right>0&&r.left<Wd;if(!all&&!inV)return;
    if(inV){const x=Math.min(Wd-2,Math.max(1,r.left+Math.min(r.width/2,40))),y=Math.min(H-2,Math.max(1,r.top+r.height/2)),h=D.elementsFromPoint(x,y).find(z=>!z.closest('#kvc,#kvc-n'));
      if(h&&!e.contains(h)&&!h.contains(e)&&!(e.closest('label')&&e.closest('label').contains(h))){const h2=D.elementFromPoint(Math.min(Wd-2,Math.max(1,r.right-6)),y);if(!h2||!e.contains(h2)&&!h2.contains(e)){if(!all)return;L.push({e,r,in:false});return;}}}
    L.push({e,r,in:inV});
  });
  /* un bloc cliquable dont le seul contenu cliquable est lui-même répété : on garde le bouton du dedans */
  return L.filter(a=>!L.some(b=>b!==a&&a.e.contains(b.e)&&Math.abs(a.r.width-b.r.width)<6&&Math.abs(a.r.height-b.r.height)<6));
}
items.root=()=>top()||scr();
const isTxt=e=>e&&(e.tagName==='TEXTAREA'||e.isContentEditable||e.tagName==='INPUT'&&!/^(checkbox|radio|range|color|button|submit|reset|file|image)$/.test(e.type));
function press(e){
  const r0=e.getBoundingClientRect();if(r0.bottom<70||r0.top>innerHeight-90)e.scrollIntoView({block:'center',behavior:'instant'});
  const r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,composed:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,button:0,view:W};
  e.classList.add('kvc-hit');setTimeout(()=>e.classList.remove('kvc-hit'),700);
  if(isTxt(e)){e.focus();field(e);return;}
  const P=(t,b)=>e.dispatchEvent(new PointerEvent(t,{...o,buttons:b,pointerId:1,pointerType:'mouse',isPrimary:true})),M=(t,b)=>e.dispatchEvent(new MouseEvent(t,{...o,buttons:b,detail:1}));
  P('pointerdown',1);M('mousedown',1);if(e.focus)try{e.focus({preventScroll:true});}catch(x){}P('pointerup',0);M('mouseup',0);if(e.isConnected)e.click();
  if(NB)setTimeout(numDraw,450);
}
const short=e=>{const a=e.getAttribute('aria-label')||e.title||e.dataset.tooltip||(e.labels&&e.labels[0]&&txt(e.labels[0]))||e.placeholder||txt(e.querySelector&&e.querySelector('b,strong')||e)||'';return a.replace(/\s+/g,' ').trim().slice(0,46);};
/* cherche un nom à l'écran, puis plus bas dans la page */
function find(q,min){
  const go=all=>items(all).map(x=>({...x,s:Math.max(0,...names(x.e).map(n=>sim(q,n)))})).filter(x=>x.s>=min).sort((a,b)=>b.s-a.s);
  let L=go(false);if(!L.length||L[0].s<.9){const M=go(true);if(M.length&&(!L.length||M[0].s>L[0].s+.05))L=M;}
  /* v221 : rien d'écrit pareil : un bouton dont le nom SONNE pareil (« commençais » pour « Commencer ») */
  if(!L.length&&W.KVN&&q.length>3){L=items(false).filter(x=>x.in).map(x=>({...x,s:Math.max(0,...names(x.e).filter(n=>n.length<60).map(n=>W.KVN.near(q,n)))})).filter(x=>x.s>=Math.max(.74,min)).sort((a,b)=>b.s-a.s);}
  if(!L.length)return null;const b=L.filter(x=>x.s>=L[0].s-.02),S0=L[0].s;
  return b.length>1&&b.length<12&&b[0].s<1||b.length>1&&b.length<12&&new Set(b.map(x=>short(x.e))).size===1&&b.filter(x=>x.in).length>1?{s:S0,many:b.filter(x=>x.in).length>1?b.filter(x=>x.in):b}:{s:S0,one:(b.find(x=>x.in)||b[0]).e};
}

/* ═════════════ Numéros ═════════════ */
let NB=null,NT=0;
function numDraw(only){
  let b=$('kvc-n');if(!b){b=D.createElement('div');b.id='kvc-n';b.setAttribute('aria-hidden','true');b.setAttribute('translate','no');D.body.appendChild(b);}
  const L=(only||items(false)).slice(0,199);NB={L,only:!!only,sig:'',root:items.root()};
  const z=parseFloat(D.documentElement.style.zoom)||1;   /* taille du texte du site */
  b.innerHTML=L.map((x,i)=>{const r=x.e.getBoundingClientRect(),big=r.width>90&&r.height>70;return `<i style="left:${Math.round(Math.max(2,Math.min(innerWidth-30,r.left+(big?8:-6)))/z)}px;top:${Math.round(Math.max(2,r.top+(big?8:-8))/z)}px">${i+1}</i>`;}).join('');
  NB.sig=sig();clearInterval(NT);NT=setInterval(()=>{if(!NB)return;if(NB.only&&!NB.L.every(x=>x.e.isConnected&&x.e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&items.root()===NB.root)){numOff();return;}if(sig()!==NB.sig)numDraw(NB.only?NB.L:null);},450);
}
const sig=()=>scr()+scrollY+'|'+NB.L.slice(0,40).map(x=>{const r=x.e.getBoundingClientRect();return (r.left|0)+','+(r.top|0);}).join(';')+(NB.only?'':D.querySelectorAll('button').length);
function numOff(){NB=null;clearInterval(NT);const b=$('kvc-n');if(b)b.remove();}

/* ═════════════ Écrire ═════════════ */
let FD=null;
const secret=e=>e.type==='password'||/cc-|one-time|password/.test(e.autocomplete||'')||/mot de passe|password|iban|carte bancaire/i.test((e.placeholder||'')+' '+(e.name||'')+' '+(e.getAttribute('aria-label')||''));
function field(e){
  if(secret(e)){FD=null;say('Écris-le au clavier : un mot de passe ne se dit pas à voix haute',1);return;}
  FD=e;e.classList.add('kvc-fd');say('Parle : ça s’écrit. Dis « terminé » à la fin',1);
}
function fieldOff(){if(FD){FD.classList.remove('kvc-fd');FD=null;}}
const curField=()=>{const a=D.activeElement;if(FD&&FD.isConnected)return FD;if(isTxt(a)&&!a.closest('#kvc')&&vis(a))return a;const L=items(false).filter(x=>x.in&&isTxt(x.e)&&x.r.width>60);return L.length?L[0].e:null;};
function put(e,t,how){   /* how : add (à la suite), set (remplace) */
  if(secret(e)){field(e);return;}
  if(e.isContentEditable){e.focus();if(how==='set')D.execCommand('selectAll');D.execCommand('insertText',false,t);return;}
  const v=how==='set'?'':String(e.value||''),nv=t===''&&how==='set'?'':v+(v&&!/\s$/.test(v)&&!/^[,.;:!?\n]/.test(t)?' ':'')+(!v||/[.!?\n]\s*$/.test(v)?t.charAt(0).toUpperCase()+t.slice(1):t);
  if(/^(number|date|time)$/.test(e.type)){const n=(norm(t).match(/\d+/)||[''])[0];if(e.type!=='number'||!n){say('Ce champ se remplit avec les flèches ou au clavier');return;}setV(e,n);}else setV(e,nv);
}
function setV(e,v){const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement:e.tagName==='SELECT'?HTMLSelectElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}
function dictate(raw,t){   /* on est dans un champ : tout ce qui est dit s'écrit, sauf ces mots-là */
  if(/^(termine|terminee?|fini|c est (?:bon|fini|tout)|fin(?: de la dictee)?|sors du champ|listo|terminado|hecho|done|finish(?:ed)?)$/.test(t)){fieldOff();say('Texte terminé');return true;}
  if(/^(efface|supprime|borra|delete)(?: (?:le |the )?(?:dernier mot|mot|word))?$/.test(t)){setV(FD,String(FD.value||'').replace(/\s*\S+\s*$/,''));say('Dernier mot effacé');return true;}
  if(/^(efface|supprime) tout|^tout effacer|^borra todo|^clear( all)?$/.test(t)){put(FD,'','set');say('Champ vidé');return true;}
  if(/^(a la ligne|nouvelle ligne|retour a la ligne|nueva linea|new line)$/.test(t)){setV(FD,(FD.value||'')+'\n');return true;}
  if(/^(entree|valide|envoie|envoyer|valider|enter|envia|send)$/.test(t)){const e=FD;fieldOff();submit(e);return true;}
  if(STOPL.test(t))return false;
  const s=raw.trim();put(FD,s,'add');say('« '+s+' »');return true;
}
function submit(e){const k=t=>e.dispatchEvent(new KeyboardEvent(t,{key:'Enter',code:'Enter',keyCode:13,bubbles:true,cancelable:true})),ok=k('keydown');k('keyup');if(ok&&e.form&&e.tagName!=='TEXTAREA')e.form.requestSubmit?e.form.requestSubmit():e.form.submit();say('Envoyé');}

/* ═════════════ Se déplacer ═════════════ */
function scroller(){
  let e=D.elementsFromPoint(innerWidth*(top()?.5:.6),innerHeight*.5).find(x=>!x.closest('#kvc,#kvc-n'));
  for(;e&&e!==D.body&&e!==D.documentElement;e=e.parentElement){const o=getComputedStyle(e).overflowY;if(/auto|scroll/.test(o)&&e.scrollHeight>e.clientHeight+20)return e;}
  const t=top();if(t){const s=[t,...t.querySelectorAll('*')].find(x=>x.scrollHeight>x.clientHeight+30&&/auto|scroll/.test(getComputedStyle(x).overflowY)&&x.clientHeight>120);if(s)return s;}
  return D.scrollingElement;
}
let AS=0;
const autoOff=()=>{if(AS){cancelAnimationFrame(AS);AS=0;return true;}return false;};
function auto(d){autoOff();const s=scroller();let a=s.scrollTop,t0=performance.now();const f=t=>{a+=d*(t-t0)*.05;t0=t;s.scrollTop=a;if(a<0||a>s.scrollHeight-s.clientHeight){AS=0;return;}AS=requestAnimationFrame(f);};AS=requestAnimationFrame(f);}
const by=f=>{autoOff();const s=scroller();s.scrollBy({top:s.clientHeight*f,behavior:'smooth'});};
const S=(id)=>()=>W.showScreen(id),C=(f,...a)=>()=>{if(typeof W[f]==='function')W[f](...a);};
/* [comment on le dit, nom affiché, ce que ça ouvre] */
const NAV=[
  [/^(accueil|page d accueil|menu principal|maison|inicio|home|start page)$/,'Accueil',()=>W.switchTab?W.switchTab('home'):W.showScreen('home')],
  [/^(qcm|q c m|cuciem|kucm|qcms|questions|page qcm|preguntas)$/,'QCM',S('qcm-hub')],
  [/^(mode annales?|examen blanc|simulacro|mock exam)$/,'Mode Annales',S('annales')],
  [/^(annales?|anales?|annal|analyses?|anciens examens|examenes anteriores|past exams)$/,'Annales',S('annales-hub')],
  [/^(flash ?cards?|flash cartes?|cartes(?: memoire| de revision)?|tarjetas)$/,'Flashcards',()=>typeof W.openAllFlashcards==='function'?W.openAllFlashcards():W.showScreen('all-flashcards')],
  [/^(cartes? mentales?|mind ?maps?|mapas? mentales?|tableau blanc)$/,'Cartes mentales',S('mindmap')],
  [/^(matieres?|cours|asignaturas|materias|subjects|courses)$/,'Mes matières',S('matieres-hub')],
  [/^(agenda|calendrier|calendario|calendar)$/,'Agenda',S('agenda')],
  [/^(planning|plannings|emploi du temps|planificacion|plan|schedule)$/,'Mon planning',S('planning')],
  [/^(partiels?|examens?|examenes|exams)$/,'Mes partiels',S('partiels')],
  [/^(statistiques?|stats?|progres|estadisticas|statistics)$/,'Statistiques',S('stats')],
  [/^(profil|perfil|profile|compte)$/,'Mon profil',S('profil-hub')],
  [/^(parametres?|reglages?|ajustes|configuracion|settings)$/,'Paramètres',S('manage')],
  [/^(accessibilite|accesibilidad|accessibility)$/,'Accessibilité',()=>{W.kcSettings('gen');setTimeout(()=>{const c=$('kacc-card');if(c)c.scrollIntoView({block:'start'});},350);}],
  [/^(donnees|sauvegardes?|mis datos|data)$/,'Mes données',C('kcSettings','data')],
  [/^(amis?|classement|amis et classement|amigos|friends)$/,'Amis et classement',S('social')],
  [/^(messages?|messagerie|mensajes)$/,'Messages',C('kcChatOpen')],
  [/^(ville|ciudad|city)$/,'Ma ville',S('city')],[/^(cabinet|carriere|consulta)$/,'Mon cabinet',S('house')],
  [/^(atelier(?: i ?a)?|taller(?: ia)?)$/,'Atelier IA',S('atelier')],[/^(studio|prompts?)$/,'Studio',S('prompts')],[/^(ultra|apprentissage ultra)$/,'Apprentissage Ultra',S('ultra')],
  [/^(pdf|p d f|pdfs|documents?)$/,'Mes PDF',S('pdf-hub')],[/^(outils|plus d outils|herramientas|tools)$/,'Outils',S('outils')],[/^(aide|ayuda|help page|page d aide)$/,'Aide',S('aide')],
  [/^(quiz|quizz|quiz et jeux|jeux|modes|juegos|games)$/,'Quiz et jeux',S('modes-hub')],[/^(exercices?|s exercer|ejercicios)$/,'S’exercer',C('kcExo')],
  [/^(revision intelligente|repaso inteligente|smart review)$/,'Révision intelligente',C('kcSmart')],[/^(flash rapide|flash|quiz rapide|10 questions)$/,'Flash rapide',C('startFlash')],[/^(survie|mode survie|supervivencia|survival)$/,'Survie',C('startSurvival')],
  [/^(oral|oral avec l ia|examen oral)$/,'Oral avec l’IA',C('kcOralOpen')],[/^(schemas?|esquemas)$/,'Schémas',C('kcSchemas')],[/^(enregistrements?|audio|grabaciones)$/,'Enregistrements',S('audio')],
  [/^(musique|playlist|spotify|musica|music)$/,'Ma musique',C('kcMusicOpen')],[/^(raccourcis(?: clavier)?|atajos|shortcuts)$/,'Raccourcis clavier',C('kcKeysOpen')],
  [/^(recherche|buscador|search)$/,'Recherche',C('openSearch')]
];
const OPEN=/^(?:ouvre|ouvrir|ouvrez|ouvres|ouvrent|ouvert|ouverte?s?|ouvrait|ouvrira|ouvrera?|j ouvre|louvre|va|aller|vas|allez|affiche|afficher|montre|montrer|lance|lancer|demarre|commence|commencer|retourne|retourner|reviens|revenir|emmene|abre|abrir|ve|ir|muestra|empieza|open|go|show|launch|start)(?: moi)?(?: (?:a|au|aux|dans|sur|vers|en|to|al))?(?: (?:la page|l onglet|le menu|la pagina|the page))?(?: (?:de|des|du|d))?(?: (?:l|le|la|les|mes|mon|ma|un|une|el|los|las|mis|mi|the|my))? /;
const CLIC=/^(?:clique|cliquer|clic|click|appuie|appuyer|appuies|choisis|choisir|selectionne|selectionner|coche|cocher|decoche|active|activer|desactive|touche|pulsa|haz clic|clica|elige|selecciona|marca|press|tap|select|choose|check)(?: (?:sur|en|on|a|dans))?(?: (?:le|la|les|l|el|the))?(?: (?:bouton|onglet|champ|case|boton|button))?(?: )/;
const navOf=q=>{const k=q.replace(/^(?:l|le|la|les|mes|mon|ma|el|los|las|mis|mi|the|my) /,'');return NAV.find(n=>n[0].test(q)||n[0].test(k));};
/* v221 : une matière, un dossier, un cours, une annale, un PDF par son nom, même mal entendu (kc-voix-noms.js) */
const KIND={m:'Matière',d:'Dossier',c:'Cours',a:'Annale',g:'Dossier d’annales',l:'Cours relié',p:'PDF'},MIN=.62;
let CH=null;   /* plusieurs noms possibles : {q,L} affichés au-dessus de la barre, on dit « un », « deux »… ou on clique */
const lesson=q=>{try{return W.KVN?W.KVN.find(q):[];}catch(e){console.warn('[voix] noms',e);return [];}};
function openE(x,q,learn){chOff();if(learn&&q)W.KVN.learn(q,x.e.id);if(top())closeTop(top());LASTQ=q;x.e.go();say(x.e.n);return true;}
let LASTQ='';
/* le meilleur, sauf si un autre lui ressemble trop : alors on demande */
function openBest(L,q){const T=L.filter(x=>x.v>=L[0].v-.045&&x.v>=MIN);if(T.length<2)return openE(L[0],q);choose(T.slice(0,5),q);return true;}
function choose(L,q){CH={q,L,t:Date.now()};numOff();const b=ON?bar():null;if(!b){W.KVN&&openE(L[0],q);return;}
  let l=$('kvc-l');if(!l){l=D.createElement('div');l.id='kvc-l';l.setAttribute('role','group');l.setAttribute('aria-label','Lequel ?');b.appendChild(l);}
  l.innerHTML=L.map((x,i)=>`<button type="button" data-kvcl="${i}"><i>${i+1}</i><span><b translate="no">${esc(x.e.n)}</b><small>${KIND[x.e.k]}${x.e.c?' · <span translate="no">'+esc(x.e.c)+'</span>':''}</small></span></button>`).join('');
  say('Lequel ? Dis « un », « deux »…',1);clearTimeout(choose.t);choose.t=setTimeout(chOff,25000);}
function chOff(){CH=null;clearTimeout(choose.t);const l=$('kvc-l');if(l)l.remove();}
function back(){const t=top();if(t){closeTop(t);return;}if(typeof W.navBack==='function')W.navBack();else history.back();}
function closeTop(t){
  const so=$('search-overlay');if(so&&so.classList.contains('open')){W._searchClose&&W._searchClose();return true;}
  const b=t&&[...t.querySelectorAll('button,[role=button]')].filter(vis).find(x=>x.matches('[data-x]')||/^(fermer|annuler|close|cerrar|cancelar|cancel)$/.test(flat(x.getAttribute('aria-label')||x.title||txt(x))));
  if(b){press(b);return true;}
  D.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,bubbles:true,cancelable:true}));return !!t;
}

/* ═════════════ Lire à voix haute ═════════════ */
let TALK=0,TK=0;
const speaking=()=>TALK>0||!!(W.speechSynthesis&&speechSynthesis.speaking);
async function read(parts){if(!W.kcSpeak){say('La lecture n’est pas prête',0);return;}const my=++TK;TALK=1;draw();try{await W.kcSpeak(parts);}catch(e){}if(my===TK){TALK=0;draw();}}
function hush(){TK++;TALK=0;try{W.kcSpeakStop&&W.kcSpeakStop();speechSynthesis.cancel();}catch(e){}draw();}
const LT='ABCDEFGH';
const opts=()=>[...D.querySelectorAll('#qopts .ob')].filter(vis);
function readQ(){
  const L=[...D.querySelectorAll('#k137-L .k137-q')].filter(vis);   /* liste, grille, feuille d'examen */
  if(L.length){const c=L.find(x=>x.getBoundingClientRect().bottom>innerHeight*.3)||L[0];read([txt(c.querySelector('.k137-n')||c)+'. '+txt(c.querySelector('.k137-qt')||c)].concat([...c.querySelectorAll('.k137-o')].map((o,i)=>LT[i]+' : '+txt(o).replace(/^[A-H]\s/,''))));return;}
  const q=$('qq');if(!q)return;const s=G('session',null),n=s?`Question ${s.cur+1} sur ${s.qs.length}. `:'';read([n+q.textContent].concat(opts().map((o,i)=>LT[i]+' : '+((o.querySelector('.otxt')||o).textContent||'').trim())));}
function readPage(){
  if(inQuiz()&&!top()){readQ();return;}
  const r=top()||D.querySelector('.screen.active')||D.body,P=[];let n=0;
  r.querySelectorAll('h1,h2,h3,p,li,b,small,label,.kst-tx,textarea').forEach(e=>{if(n>2600||e.closest('#kvc,[hidden],.ms')||!vis(e)||e.parentElement&&e.parentElement.closest('p,li,label')&&r.contains(e.parentElement.closest('p,li,label')))return;const t=e.tagName==='TEXTAREA'?e.value:txt(e);if(t&&t.length>1&&P[P.length-1]!==t){P.push(t);n+=t.length;}});
  if(P.length)read(P);else say('Il n’y a pas de texte à lire ici');
}
/* réponses courtes du site : voix de l'appareil, tout de suite */
function talk(t){if(LS('kp_vc_talk','0')!=='1'||!W.speechSynthesis)return;const L=lg(),u=new SpeechSynthesisUtterance(t.replace(/[«»]/g,''));const v=speechSynthesis.getVoices().filter(x=>x.lang.slice(0,2)===L).sort((a,b)=>/natural|premium|enhanced|google/i.test(b.name)-/natural|premium|enhanced|google/i.test(a.name))[0];if(v)u.voice=v;u.lang=v?v.lang:LOC[L];u.rate=1.08;speechSynthesis.cancel();speechSynthesis.speak(u);}

/* ═════════════ Les ordres ═════════════ */
const STOPL=/^(?:arrete(?: toi)?|arreter|stop|coupe|eteins|ferme)(?: (?:de m|de|d|la|le|l|the))* ?(?:ecouter|ecoute|micro|microphone|commande(?:s)?(?: vocale| a la voix)?)$|^(?:deja de escuchar|para de escuchar|apaga el micro|stop listening|mic off|ne m ecoute plus)$/;
const HOM={a:0,ah:0,ha:0,b:1,be:1,bee:1,bes:1,c:2,ce:2,se:2,si:2,ses:2,ces:2,sea:2,see:2,d:3,de:3,des:3,dee:3,te:3,e:4,eux:4,euh:4,heu:4,oeufs:4,f:5,effe:5,1:0,2:1,3:2,4:3,5:4,6:5,premiere:0,premier:0,deuxieme:1,seconde:1,troisieme:2,quatrieme:3,cinquieme:4,derniere:-1};
const BARE={a:0,b:1,be:1,c:2,ce:2,d:3,de:3,e:4,f:5,1:0,2:1,3:2,4:3,5:4,6:5};
const key=id=>W.kcKeysRun?W.kcKeysRun(id):false;
let LAST='';
function answer(i){const n=opts().length||8;if(i<0)i=n-1;if(i>=n){say('Il n’y a que '+n+' réponses');return true;}const s0=G('session',null),n0=s0?s0.answers.length:0;if(i<5)key('ans'+i);else if(opts()[i])press(opts()[i]);say('Réponse '+LT[i]);
  setTimeout(()=>{const s=G('session',null),a=s&&s.answers.length>n0&&s.answers[s.answers.length-1],q=a&&a.q;if(q&&!(W.kcHold&&W.kcHold(s)))say(a.correct?'Réponse '+LT[i]+' : juste':'Réponse '+LT[i]+' : faux. C’était '+LT[q.correct]);},260);return true;}
/* renvoie true si l'ordre a été compris */
function run(raw){
  raw=String(raw||'').trim();const t=norm(raw);if(!t)return true;let m,x;
  if(STOPL.test(t)){off();return true;}
  if(speaking()){if(/^(stop|arrete|arrete toi|tais toi|silence|chut|pause|ca suffit|para|callate|quiet|be quiet)$/.test(t)){hush();say('D’accord');return true;}if(TALK&&t.split(' ').length>5)return true;}
  if(FD&&(!FD.isConnected||!vis(FD)))fieldOff();
  if(FD)return dictate(raw,t);
  if(/^(stop|arrete|arrete toi|pause|para)$/.test(t)){if(autoOff()){say('Arrêté');return true;}hush();say('D’accord');return true;}
  if(/^(que puis je dire|qu est ce que je peux dire|quoi dire|aide(?: vocale| moi| a la voix)?|commandes?(?: vocales?)?|liste des commandes|que puedo decir|ayuda|what can i say|help)$/.test(t)){help();return true;}
  /* v221 : on vient de demander « lequel ? » */
  if(CH){if((m=t.match(/^(?:(?:le|la|numero|numeros|number|el|ouvre|ouvre le|c est|c est le) )*(\d|un|une|de|premiere?|deuxieme|seconde?|troisieme|quatrieme|cinquieme|uno|dos|tres|cuatro|one|two|three|four|dernier)$/))){const k={un:1,une:1,uno:1,one:1,premier:1,premiere:1,de:2,dos:2,two:2,deuxieme:2,second:2,seconde:2,tres:3,three:3,troisieme:3,cuatro:4,four:4,quatrieme:4,cinquieme:5,dernier:CH.L.length}[m[1]]||+m[1],y=CH.L[k-1];if(y)return openE(y,CH.q,1);say('Il y a '+CH.L.length+' choix');return true;}
    if(/^(?:non|aucun|aucune|annule|annuler|ferme|rien|ninguno|cancela|none|cancel)$/.test(t)){chOff();say('D’accord');return true;}
    const z=W.KVN.find(t.replace(OPEN,''),CH.L.map(y=>y.e));if(z[0]&&z[0].v>=MIN&&(!z[1]||z[0].v-z[1].v>.03))return openE(z[0],CH.q,1);chOff();}
  if(LASTQ&&/^(?:non |pas (?:celui|celle) (?:la|ci) )?(?:l autre|une autre|un autre|pas (?:celui|celle) (?:la|ci)|el otro|the other one)$/.test(t)){const q=LASTQ;W.KVN.forget(q);const L=lesson(q).filter(y=>y.v>.45).slice(0,5);if(L.length>1){choose(L,q);return true;}}
  /* numéros */
  if(/^(?:montre|affiche|mets|voir|muestra|show)?(?: moi)?(?: les| los| the)? ?(?:numeros?|numbers?|chiffres)$/.test(t)&&!/^numero$/.test(t)){numDraw();say(NB.L.length+' boutons. Dis un numéro',1);return true;}
  if(/^(?:cache|enleve|retire|masque|quita|oculta|hide)(?: les| los| the)? (?:numeros?|numbers?|chiffres)$/.test(t)){numOff();say('Numéros cachés');return true;}
  /* « montre » est souvent mal entendu (« mode sur les numéros », « mentre les numéros ») */
  if(/^(?:m\w+)(?: \w{1,4})? les numeros$/.test(t)&&!/^masque/.test(t)){numDraw();say(NB.L.length+' boutons. Dis un numéro',1);return true;}
  if((m=t.match(/^(?:(?:clique|appuie|choisis|va|pulsa|elige|click|press|choose)(?: sur| en| on| a)? )?(?:(?:le |el |the )?(?:numero|number) )?(\d{1,3})$/))&&NB){x=NB.L[+m[1]-1];if(!x||!x.e.isConnected){say('Il n’y a pas de numéro '+m[1]);return true;}const n=short(x.e),o=NB.only;if(o)numOff();press(x.e);if(!isTxt(x.e))say(n||'Fait');return true;}
  /* pendant un QCM */
  if(inQuiz()&&!top()){
    if((m=t.match(/^(?:(?:je (?:dis|choisis|reponds|prends|mets)|c est|ma reponse est|reponds|mets|choisis|coche|respuesta|respondo|answer|elijo|marca) )?(?:la |le |l |the )?(?:(?:reponse|lettre|proposition|option|opcion|respuesta|answer|letter) )?([a-z]{1,9}|\d)$/))){const w=m[1],strict=t===w;const k=strict?BARE[w]:HOM[w];if(k!=null&&(!strict||BARE[w]!=null))return answer(k);}
    if(/^(?:question )?(?:suivante?|apres|la suite|continue|passe(?: la question)?|siguiente|next)(?: question)?$/.test(t)){key('next');say('Question suivante');return true;}
    if(/^(?:question )?(?:precedente?|avant|d avant|anterior|previous)(?: question)?$/.test(t)){key('prev');say('Question précédente');return true;}
    if(/^(?:lis|lire|repete|relis|lee|repite|read|repeat)(?: moi)?(?: (?:la|le|les|the))? ?(?:question|pregunta|reponses|tout)?$|^la question$/.test(t)){readQ();return true;}
    if(/^(?:mets? (?:la )?en favoris?|(?:les? )?favoris?|ajoute aux favoris|favorito|favou?rite)$/.test(t)){key('fav');say('Favori');return true;}
    if(/^(?:affiche|montre|ouvre|cache|ferme|voir|muestra|show|hide)? ?(?:le |el |the )?(?:cours|curso|course)$/.test(t)){key('crs');say('Cours à côté');return true;}
    if(/^(?:quitte(?:r)?|sors|sortir|salir|quit)(?: (?:le|du|el|the) (?:quiz|qcm))?$/.test(t)){say('Je quitte');W.navBack?W.navBack():W.showScreen('home');return true;}
  }
  /* oui / non dans une fenêtre */
  if(top()&&(m=t.match(/^(oui|ok|d accord|confirme|valide|valider|si|vale|yes)$|^(non|annule|annuler|no|cancel|cancela)$/))){const w=top();if(m[2]){closeTop(w);say('Annulé');return true;}
    const b=[...w.querySelectorAll('[data-ok],.btn-p,.btn-danger,button[type=submit]')].filter(z=>vis(z)&&!z.disabled).pop();if(b){const n=short(b);press(b);say(n||'D’accord');return true;}}
  /* bouger dans la page */
  if(/^(?:montre|montres|mode|mont|montent|monde)$/.test(t)){by(-.75);say('Plus haut');return true;}   /* « monte », mal écrit */
  if(/^(?:descends?|descendre|plus bas|en bas|page suivante|vers le bas|baja|abajo|mas abajo|scroll down|down)(?: (?:un peu|encore|la page|dans la page|a bit))?$/.test(t)){by(/un peu|a bit/.test(t)?.3:.75);say('Plus bas');return true;}
  if(/^(?:monte|monter|remonte|plus haut|en haut|page precedente|vers le haut|sube|arriba|mas arriba|scroll up|up)(?: (?:un peu|encore|la page|dans la page|a bit))?$/.test(t)){by(/un peu|a bit/.test(t)?-.3:-.75);say('Plus haut');return true;}
  if(/^(?:va |descends |aller )?(?:tout en bas|a la fin|jusqu en bas|al final|bottom)$/.test(t)){autoOff();const s=scroller();s.scrollTo({top:s.scrollHeight,behavior:'smooth'});say('Tout en bas');return true;}
  if(/^(?:va |remonte |monte |aller )?(?:tout en haut|au debut|jusqu en haut|al principio|top)$/.test(t)){autoOff();scroller().scrollTo({top:0,behavior:'smooth'});say('Tout en haut');return true;}
  if(/^(?:fais defiler|defile|fais descendre|desplaza|keep scrolling)(?: (?:la page|doucement|lentement))*$/.test(t)){auto(1);say('Je fais défiler. Dis « stop »');return true;}
  if((m=t.match(/^(?:va a |ouvre |aller a |ve a |go to )?(?:la )?(?:page|pagina) (\d{1,4})$/))){const L=[...D.querySelectorAll(`.kst-pg[data-p="${m[1]}"],.ca-page[data-p="${m[1]}"]`)].filter(e=>e.offsetParent);if(L.length){L.forEach(e=>e.scrollIntoView({block:'start'}));say('Page '+m[1]);return true;}}
  if(/^(?:retour|en arriere|reviens(?: en arriere)?|page d avant|precedent|revenir|volver|atras|vuelve|back|go back)$/.test(t)){back();say('Retour');return true;}
  if(/^(?:ferme(?:r|z)?|quitte|echap|cerrar|cierra|close|escape)(?: (?:la|cette|le|ca|the|la ventana|this))? ?(?:fenetre|menu|ventana|window|it)?$/.test(t)){if(closeTop(top())||closeTop(null))say('Fermé');else say('Fermé');return true;}
  /* lire, écrire, chercher */
  if(/^(?:lis|lire|lee|read)(?: moi)?(?: (?:la|le|cette|ce|the|this))? ?(?:page|texte|fenetre|tout|pagina|texto|text)?$/.test(t)){readPage();return true;}
  if((m=raw.match(/^\W*(?:[eé]cri[st]|[eé]crire|tape|saisi[st]|escribe|escribir|write|type)\s*[:,]?\s+(.+)$/i))){const e=curField();if(!e){say('Il n’y a pas de champ à remplir ici');return true;}e.focus();put(e,m[1].replace(/^["«\s]+|["»\s]+$/g,''),'add');if(!secret(e)){FD=e;e.classList.add('kvc-fd');say('Écrit. Continue, ou dis « terminé »');}return true;}
  if(/^(?:ecris|dicte|dictee|je dicte|escribe|dictar|dictate)$/.test(t)){const e=curField();if(e){e.focus();field(e);}else say('Il n’y a pas de champ à remplir ici');return true;}
  if((m=raw.match(/^\W*(?:cherche[rz]?|recherche[rz]?|trouve[rz]?|busca|search(?: for)?|find)(?:\s+moi)?\s+(.+)$/i))&&!/^(?:un ami|des amis)$/.test(flat(m[1]))){const q=m[1].replace(/[.!?]+$/,'');W.openSearch&&W.openSearch();const i=$('search-input');if(i)setV(i,q);say('Je cherche « '+q+' »');setTimeout(()=>{if(D.querySelector('.sr-item'))numDraw(items(false).filter(z=>z.e.closest('.sr-item')&&z.e.matches('.sr-item')||z.e.classList.contains('sr-item')));},420);return true;}
  if(/^(?:efface|supprime|vide|borra|clear|delete)(?: (?:tout|le champ|le texte|la recherche|todo|all))$/.test(t)){const e=curField();if(e){e.focus();put(e,'','set');say('Champ vidé');return true;}}
  /* affichage et musique */
  if(/^(?:agrandis|agrandir|grossis|plus grand|plus gros|aumenta|bigger|zoom)(?: (?:le|el|the))? ?(?:texte?|texto|text|ecriture)?$/.test(t)||/^(?:reduis|reduire|plus petit|smaller|reduce|zoom arriere)(?: (?:le|el|the))? ?(?:texte?|texto|text|ecriture)?$/.test(t)){const up=!/^(reduis|reduire|plus petit|smaller|reduce|zoom arriere)/.test(t);
    if(inQuiz())key(up?'zin':'zout');else{const z=Math.max(80,Math.min(150,(parseInt(W.getLook?W.getLook('size'):100)||100)+(up?10:-10)));W.setLook&&W.setLook('size',String(z));}say(up?'Texte plus grand':'Texte plus petit');return true;}
  if((m=t.match(/^(?:mets? (?:le |en )?|active (?:le )?|passe en |pon (?:el )?)?mode (sombre|nuit|noir|oscuro|dark|clair|jour|claro|light)$/))){const dk=/sombre|nuit|noir|oscuro|dark/.test(m[1]);if(typeof W.selectTheme==='function'&&D.body.classList.contains('dark')!==dk)W.selectTheme(dk?'cobalt-dark':'cobalt');say(dk?'Mode sombre':'Mode clair');return true;}
  if((m=t.match(/^(?:mets? )?(?:la )?(?:musique|musica|music) (.+)$/)||t.match(/^(morceau suivant|musique suivante|chanson suivante|next song|siguiente cancion|mets de la musique|coupe la musique|pause la musique|arrete la musique|mets la musique en pause|baisse le son|monte le son|plus fort|moins fort)$/))){const c=m[1];
    const a=/suivant|next|siguiente/.test(c)?['sp_next','Morceau suivant']:/precedent|previous/.test(c)?['sp_prev','Morceau précédent']:/plus fort|monte le son/.test(c)?['sp_up','Plus fort']:/moins fort|baisse/.test(c)?['sp_down','Moins fort']:['sp_play','Musique'];if(key(a[0])===false)W.kcMusicOpen&&W.kcMusicOpen();say(a[1]);return true;}
  /* curseurs et nombres */
  if((m=t.match(/^(augmente|plus|diminue|moins|baisse|aumenta|disminuye|increase|decrease)(?: de (\d+))?$/)||t.match(/^(?:mets? (?:a )?|regle (?:a|sur) |pon )(\d+)$/))){const a=D.activeElement,L=items(false).map(z=>z.e).filter(z=>/^(range|number)$/.test(z.type||'')),e=a&&/^(range|number)$/.test(a.type||'')?a:L.length===1?L[0]:null;
    if(e){if(/^\d+$/.test(m[1]))setV(e,m[1]);else{const up=/^(augmente|plus|aumenta|increase)/.test(m[1]);for(let i=0;i<(+m[2]||1);i++)up?e.stepUp():e.stepDown();setV(e,e.value);}say('Réglé sur '+e.value);return true;}}
  /* cartes */
  if(/^(?:retourne|tourne|montre la reponse|voir la reponse|la reponse|dale la vuelta|flip)(?: (?:la carte|la tarjeta|the card))?$/.test(t)){const c=[...D.querySelectorAll('.fc-card,[aria-label*="etourner"],[data-flip]')].find(vis);if(c){press(c);say('Carte retournée');return true;}}
  /* un bouton de l'écran, une page, une matière */
  /* « ouvrure logi » = « ouvre urologie » : le verbe et le nom ont été collés */
  const clic=t.match(CLIC),op=t.match(OPEN)||t.match(/^l?ouvr(?=[aeiou]\w)/),q=(clic?t.slice(clic[0].length):op?t.slice(op[0].length):t).trim();
  if(!q)return miss(raw);
  const hit=r=>{if(!r)return false;if(r.many){numDraw(r.many);say(r.many.length+' boutons portent ce nom. Dis un numéro',1);return true;}const n=short(r.one);press(r.one);if(!isTxt(r.one))say(n||'Fait');return true;};
  if(top()&&hit(find(q,clic?.6:.85)))return true;
  if(!clic||!op){const n=navOf(q);if(n&&!clic){if(top())closeTop(top());n[2]();say(n[1]);return true;}}
  const r=find(q,clic||op?.6:.9);
  const E=q.length>1?lesson(q):[];
  if(op&&!clic&&E[0]&&E[0].v>=MIN&&(!r||r.many||E[0].v>=(r.s||0)-.05))return openBest(E,q);
  if(hit(r))return true;
  if(clic){const n=navOf(q);if(n){n[2]();say(n[1]);return true;}}
  if(clic&&E[0]&&E[0].v>=.75)return openBest(E,q);
  /* sans verbe : il faut le nom presque exact, et pas une longue phrase */
  if(!clic&&!op&&E[0]&&E[0].v>=.9&&q.length>3&&q.split(' ').length<7){const X=E.filter(x=>{const n=' '+flat(x.e.n+' '+x.e.c)+' ';return q.split(' ').every(z=>n.includes(' '+z+' '));});if(X.length||q.split(' ').length>1)return openBest(X.length?X:E,q);}   /* un seul mot : écrit pareil (« salut » n'ouvre pas SALUD PUBLICA) */
  /* rien trouvé : peut-être mal entendu */
  if(!run.re){const h=hear(t);if(h&&h!==t){run.re=1;try{return run(h);}finally{run.re=0;}}
    if(op){const k=ouie(q),n=NAV.map(z=>[z,lev(k,ouie(flat(z[1]).replace(/^(mes|mon|ma) /,'')))]).sort((a,b)=>a[1]-b[1]);if(k.length>3&&n[0][1]<=1&&n[1][1]>n[0][1]){n[0][0][2]();say(n[0][0][1]);return true;}}}
  return miss(raw,clic||op?q:'');
}
const REDIS='Je n’ai pas bien entendu la lettre. Dis « réponse B »';
function miss(raw,q){if(miss.off||miss.wait)return false;if(miss.let){say(REDIS,0,1);return false;}say(q?'Je ne trouve pas « '+q+' ». Dis « montre les numéros »':'« '+raw.slice(0,60)+' » : je n’ai pas compris',0,1);return false;}

/* ═════════════ La barre ═════════════ */
let ON=false,ST='',ERR=0,MT=0;
function bar(){
  let b=$('kvc');if(b)return b;b=D.createElement('div');b.id='kvc';b.setAttribute('role','region');b.setAttribute('aria-label','Commande à la voix');
  b.innerHTML='<span class="kvc-m" aria-hidden="true"><i></i><span class="ms">mic</span></span><span class="kvc-t" role="status" aria-live="polite"><b></b><small></small></span><button type="button" class="kvc-b" data-kvc="num" aria-label="Montrer les numéros" title="Montrer les numéros"><span class="ms">pin</span></button><button type="button" class="kvc-b" data-kvc="help" aria-label="Que puis-je dire ?" title="Que puis-je dire ?"><span class="ms">help</span></button><button type="button" class="kvc-b x" data-kvc="off">Arrêter</button>';
  D.body.appendChild(b);return b;
}
function draw(){
  const b=$('kvc');if(b&&!ON){b.remove();return;}if(!ON)return;const B=bar(),t=B.querySelector('.kvc-t b');
  const s=ST||(TALK?'Je lis… Dis « stop »':PAUSED?'Micro pris par un autre outil':FD?'Parle, ça s’écrit':'J’écoute…');if(t.textContent!==s)t.textContent=s;B.classList.toggle('er',!!ERR);
  const h=B.querySelector('.kvc-t small'),k=HEARD||(FD?'Dis « terminé » à la fin':'« Que puis-je dire ? »');if(h.textContent!==k)h.textContent=k;
}
let HEARD='',PAUSED=false;
/* une barre de la page est déjà en bas (liste de QCM, ville, téléphone) : on se pose au-dessus */
setInterval(()=>{const b=ON&&$('kvc');if(!b)return;let y=0;for(const x of [.5,.35,.65]){const e=D.elementsFromPoint(innerWidth*x,innerHeight-26).find(z=>!z.closest('#kvc,#kvc-n'));for(let p=e;p&&p!==D.body;p=p.parentElement){const c=getComputedStyle(p).position;if(c==='fixed'||c==='sticky'||c==='absolute'){const r=p.getBoundingClientRect();if(r.height<170&&r.bottom>innerHeight-70)y=Math.max(y,innerHeight-r.top);}}}
  const v=y?Math.round(y/(parseFloat(D.documentElement.style.zoom)||1)+10)+'px':'';if(b.style.bottom!==v)b.style.bottom=v;},700);
/* loud = le dire aussi à voix haute (toujours court) */
function say(t,loud,err){LAST=t;ST=t;ERR=err||0;draw();if(!err||LS('kp_vc_talk','0')==='1')talk(t);clearTimeout(MT);MT=setTimeout(()=>{ST='';ERR=0;HEARD='';draw();},err?5200:3600);if(!ON&&typeof W.showNotif==='function')W.showNotif(t,'ok');}
const heard=(t,fin)=>{HEARD=t?'« '+t.trim().slice(0,90)+' »':'';if(!fin){ST='';ERR=0;}draw();};
/* alt : autres écritures possibles de la même phrase (reconnaissance du navigateur). again : réécoute, avec les noms qui sonnent pareil soufflés à l'oreille */
const bare=x=>norm(x).replace(OPEN,'').replace(CLIC,'');
async function got(t,alt,again){t=String(t||'').replace(/^\(rien\)\.?$/i,'').trim();if(!t)return;heard(t,1);
  try{const O=FD?[]:(alt||[]).map(x=>String(x||'').trim()).filter(x=>x&&x!==t).slice(0,4);
    if(FD||!O.length&&!again){run(t);return;}
    const go=x=>{miss.wait=1;try{return run(x);}finally{miss.wait=0;}};
    if(go(t))return;for(const x of O)if(go(x)){heard(x,1);return;}
    if(again){const x=await again(t);if(!ON)return;if(x&&x!==t&&W.KVN&&W.KVN.like(bare(t),bare(x))>=.61){if(go(x)){heard(x,1);return;}}}
    run(t);}catch(e){console.warn('[voix]',e);say('Cet ordre n’a pas marché',0,1);}}

/* ═════════════ L'oreille ═════════════ */
let R=null,SEG=null,OTHER=0;
const SR=W.SpeechRecognition||W.webkitSpeechRecognition;
/* un autre outil du site lance sa propre dictée du navigateur : on lui laisse le micro */
if(SR&&SR.prototype&&SR.prototype.start)try{const s0=SR.prototype.start;SR.prototype.start=function(){if(!this._kvc){OTHER=1;pause(true);this.addEventListener('end',()=>{const me=OTHER=Date.now();setTimeout(()=>{if(OTHER===me){OTHER=0;pause(false);}},900);});}return s0.apply(this,arguments);};}catch(e){}
function pause(p){if(!ON||p===PAUSED)return;PAUSED=p;if(p){if(R){const r=R;R=null;try{r.abort();}catch(e){}}}else ear();draw();}
let WS=null;const wsOff=()=>{if(WS)try{WS.getTracks().forEach(t=>t.stop());}catch(e){}WS=null;};
function web(){
  const r=R=new SR();r._kvc=1;r.lang=LOC[lg()];r.continuous=true;r.interimResults=true;r.maxAlternatives=5;let done=-1,tm=0,bad=0;
  r.onstart=()=>{done=-1;};
  r.onresult=e=>{if(R!==r)return;const i=e.results.length-1,x=e.results[i],t=x[0].transcript;if(i<=done)return;clearTimeout(tm);bad=0;
    if(x.isFinal){done=i;got(t,[...x].slice(1).map(a=>a.transcript));return;}
    if(!speaking())heard(t);
    /* un ordre court ne change plus depuis un moment : on n'attend pas que le navigateur décide que la phrase est finie */
    if(!FD)tm=setTimeout(()=>{if(R===r&&i>done){done=i;got(t);}},t.trim().split(/\s+/).length<4?650:1100);};
  const go=()=>{const t=WS&&WS.getAudioTracks()[0];if(t&&t.readyState==='live')try{r.start(t);return;}catch(e){if(e&&e.name==='InvalidStateError'&&/already/i.test(e.message))return;wsOff();}r.start();};
  r.onerror=e=>{if(WS&&/audio-capture|service|language/.test(e.error)){wsOff();return;}if(/network|service|language/.test(e.error)){R=null;W.kcMic.noWeb();ear();}else if(/not-allowed|audio-capture/.test(e.error)){R=null;fail('Le micro est bloqué. Clique sur le cadenas à gauche de l’adresse du site, autorise le micro, puis réessaie');}};
  r.onend=()=>{if(R===r&&ON)setTimeout(()=>{if(R!==r||!ON)return;try{go();}catch(e){if(++bad<4)setTimeout(()=>{try{go();}catch(z){}},600);}},120);};
  go();
}
/* Opera, Firefox… : on écoute nous-mêmes, chaque phrase est écrite dès la pause.
   v220 : la parole est repérée par un modèle (kcMic.vad) et plus par le volume ; les ordres possibles sont donnés à l'oreille (ordres()) ; une phrase ratée est réessayée. */
const ORD={fr:'Page 12. Douze. Lis la question. Lis la page. Cherche. Écris. Terminé. Oui. Non. Ferme. Monte. Tout en haut. Stop. Mode sombre. Ouvre QCM. Ouvre Annales. Ouvre Flashcards. Va dans Mes matières. Va dans Mon planning. Ouvre Agenda. Ouvre Paramètres. Clique sur Commencer. Montre les numéros. Descends. Affiche le cours. Retour. Suivante. Précédente. Question suivante. Réponse A. Réponse B. Réponse C. Réponse D.',
  es:'Página 12. Lee la pregunta. Busca. Escribe. Listo. Sí. No. Cierra. Sube. Al principio. Para. Modo oscuro. Abre QCM. Abre Annales. Abre Flashcards. Abre Planning. Pulsa Empezar. Muestra los números. Baja. Muestra el curso. Volver. Siguiente. Anterior. Respuesta A. Respuesta B. Respuesta C. Respuesta D.',
  en:'Page 12. Read the question. Search. Write. Done. Yes. No. Close. Scroll up. Top. Stop. Dark mode. Open QCM. Open Annales. Open Flashcards. Open Planning. Click Start. Show numbers. Scroll down. Show the course. Go back. Next. Previous. Answer A. Answer B. Answer C. Answer D.'};
/* Noms donnés à l'oreille : ceux de tes matières, dossiers, cours et annales (KVN.vocab) partout ; ceux des boutons affichés (un nom d'ami peut s'y trouver)
   seulement si l'oreille est sur l'appareil : ils ne partent jamais ailleurs. Les noms sont mis AVANT les ordres : s'il n'y a pas la place, c'est le début qui est coupé. */
const VERB={fr:['Ouvre ','Clique sur ','Un. Deux. Trois. '],es:['Abre ','Pulsa ','Uno. Dos. Tres. '],en:['Open ','Click ','One. Two. Three. ']};
/* Groq et Gemini n'acceptent qu'un texte court : les ordres les plus dits seulement, pour garder la place des noms */
const ORDC={fr:'Montre les numéros. Descends. Retour. Suivante. Réponse A. Réponse B.',es:'Muestra los números. Baja. Volver. Siguiente. Respuesta A.',en:'Show numbers. Scroll down. Go back. Next. Answer A.'};
function ordres(local,q){if(FD)return '';const k=ORD[lg()]?lg():'',V=VERB[k]||VERB.fr;let N=[],n=[];
  try{if(W.KVN)N=CH?CH.L.map(x=>x.e.n):W.KVN.vocab(q,q?8:24);}catch(e){}
  if(q)return N.length?N.map(x=>V[0]+x+'. ').join(''):'';
  if(local&&!CH)try{n=[...new Set(items().map(x=>short(x.e)).filter(t=>/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ’' -]{3,24}$/.test(t)))].slice(0,6);}catch(e){}
  return n.map(t=>V[1]+t+'. ').join('')+(N.length?V[0]+N.join(', ')+'. ':'')+(k?(local?ORD:ORDC)[k]:'')+(CH?' '+V[2]:'');}
/* v222 : LES ORDRES COURTS. « Suivante », « B », « retour » : trop court pour être bien écrit (« bé » → « Bien », « monte » → « Mode »).
   Une phrase courte est d'abord comparée aux SEULS ordres possibles ici (kcMic.pick) ; prise seulement si l'oreille en est sûre, sinon on écoute normalement.
   Une réponse fausse compte dans la note : une lettre est réécoutée SANS souffler d'ordres (l'oreille invente « Réponse B » quand on les lui souffle) et part
   seulement si elle est confirmée ; sinon le site demande de la redire (REDIS), jamais de réponse au hasard. Seuils mesurés : docs/cobalt.md « v222 ». */
const BREF={fr:{q:'Suivante. Question suivante. Précédente. Question précédente. Lis la question. Affiche le cours. Favori. Descends. Monte. Retour. Stop.',p:'Retour. Ferme. Descends. Monte. Tout en haut. Tout en bas. Montre les numéros. Cache les numéros. Lis la page. Stop.',d:'Oui. Non. Annule.',l:['Réponse ','La réponse ','La ','Je dis ',''],c:'Le premier. Le deuxième. Le troisième. L’autre. Annule.'},
  es:{q:'Siguiente. Anterior. Lee la pregunta. Muestra el curso. Favorito. Baja. Sube. Volver. Para.',p:'Volver. Cierra. Baja. Sube. Al principio. Al final. Muestra los números. Quita los números. Lee la página. Para.',d:'Sí. No. Cancela.',l:['Respuesta ',''],c:'Cancela.'},
  en:{q:'Next. Previous. Read the question. Show the course. Favourite. Scroll down. Scroll up. Go back. Stop.',p:'Go back. Close. Scroll down. Scroll up. Top. Bottom. Show numbers. Hide numbers. Read the page. Stop.',d:'Yes. No. Cancel.',l:['Answer ',''],c:'Cancel.'}};
function brefs(){const B=BREF[lg()];if(!B)return null;const cut=s=>s.match(/[^.]+\./g).map(x=>x.trim()),num=n=>Array.from({length:Math.min(n,99)},(_,i)=>(i+1)+'.');
  if(CH)return {w:B.c+' 1. 2. 3.',L:cut(B.c).concat(num(CH.L.length))};
  let w=B.p,L=cut(B.p);if(top()){w+=' '+B.d;L=L.concat(cut(B.d));}
  else if(inQuiz()){const n=Math.min(opts().length||4,8),A=LT.slice(0,n).split('');w=B.q+' '+A.map(a=>B.l[0]+a+'.').join(' ');L=cut(B.q).concat(...B.l.map(p=>A.map(a=>p+a+'.')));}
  if(NB){w+=' 1. 12. 25.';L=L.concat(num(NB.L.length));}return {w,L};}
const lettre=t=>{const m=/(?:^|\s)([A-H])\.?$/.exec(t||'');return m&&inQuiz()?m[1]:'';};
const nue=t=>/^(?:r[ée]ponse |respuesta |answer )?[a-h]\W*$/i.test(t.trim());
/* → {t, sur} : sur = à faire tout de suite ; sinon t = ce que ça pourrait être */
let DL={l:'',t:0};   /* la lettre pas confirmée d'avant : redite et entendue pareil, elle est bonne */
async function bref(f){if(FD||f.length>16000*3||!W.kcMic.pick)return null;const b=brefs();if(!b)return null;
  try{const o=await W.kcMic.pick(f,{lang:lg(),words:b.w,list:b.L});if(!o||!o.t)return null;const l=lettre(o.t);let sur=o.reg<2&&o.mar>=.6,n=null;const A=/^A\.$/.test(o.t);   /* « A » tout seul = souvent « ah » */
    if(l||sur&&o.mar<3.4){n=await W.kcMic.pick(f,{lang:lg(),words:'',list:b.L});
      if(l)sur=!!n&&lettre(n.t)===l&&n.mar>=2&&n.reg<(A?3:6.4)||!A&&o.reg<.5&&o.mar>=2.8||/ /.test(o.t)&&o.reg<4.5&&o.mar>=4||o.reg<2&&DL.l===l&&Date.now()-DL.t<12000;
      else sur=!!n&&n.t===o.t&&n.reg<8;}
    DL=l&&!sur&&o.reg<2?{l,t:Date.now()}:{l:'',t:0};return {t:o.t,l,reg:o.reg,mar:o.mar,sur,n};}catch(e){console.warn('[voix] ordre court',e);return null;}}
let NOP=0,VIDE=0;
async function seg(){
  const M=W.kcMic,Q=[];let busy=false,mx=0,t0=Date.now(),seen=false,told=false;
  const txt1=async(f,q)=>{const w=ordres(M.kind()==='local',q);if(q&&!w)return '';const o={lang:lg(),hint:'ordres à un site de révision',words:w,best:1,note:t=>{if(ON&&t){ST=t;draw();}}};
    try{return await M.text(f,o);}catch(e){console.warn('[voix] 2e essai',e);await new Promise(r=>setTimeout(r,500));return M.text(f,o);}};
  const work=async()=>{if(busy)return;busy=true;
    while(Q.length&&ON&&SEG===cb){const f=Q.shift();if(!speaking()&&!ST){ST='Je réfléchis…';draw();}
      try{const b=await bref(f);if(!ON||SEG!==cb)break;const t=b&&b.sur?b.t:String(await txt1(f)||'').trim();NOP=0;if(ST==='Je réfléchis…'||/oreille/.test(ST))ST='';if(!ON||SEG!==cb)break;
        if(M.bad(t)||/^\(rien\)\.?$/i.test(t)){if(++VIDE===3)say('J’entends du bruit, mais pas de mots. Rapproche-toi du micro',0,1);else draw();}
        /* une lettre pas confirmée : on ne répond pas au hasard (« la réponse B » n'est jamais soufflé : écrit ainsi, il a été dit) */
        else if(b&&!b.sur&&lettre(t)&&nue(t)){VIDE=0;heard(t,1);say(REDIS,0,1);}
        else{VIDE=0;miss.let=!!(b&&!b.sur&&b.l&&b.reg<2);/* paroles d'une chanson : une longue phrase qui n'est pas un ordre ne déclenche pas de message */miss.off=!FD&&t.split(/\s+/).length>8;try{await got(t,null,miss.off||t.split(/\s+/).length<2?null:async q=>{const c=norm(q),z=c.replace(OPEN,'').replace(CLIC,'');return OPEN.test(c)||CLIC.test(c)||z.split(' ').length<6?txt1(f,z):'';});}finally{miss.off=miss.let=false;}}}
      catch(e){console.warn('[voix]',e);if(!ON)break;ST='';NOP++;say(navigator.onLine===false?'Pas d’internet : je ne peux pas comprendre ta voix':NOP>2?'Je n’arrive pas à comprendre ta voix ici. Recharge la page':/fetch|network|import|load/i.test(e&&e.message)?'Internet a coupé pendant que tu parlais. Répète':'Je n’ai pas compris cette fois. Répète',0,1);}}
    busy=false;};
  /* trop de phrases en attente : on oublie la plus ancienne, jamais celle qu'on vient de dire */
  const V=M.vad(f=>{seen=true;Q.push(f);if(Q.length>2)Q.shift();work();},{end:()=>FD?900:480,max:()=>FD?14000:7000});
  const cb=(f,lv)=>{if(!f||SEG!==cb)return;const b=$('kvc');if(b)b.style.setProperty('--lv',Math.min(1,lv*9).toFixed(2));mx=Math.max(mx,lv);V(f,lv);
    if(!told&&!seen&&mx<.0012&&Date.now()-t0>9000){told=true;const n=M.name();say('Je n’entends rien'+(n?' avec « '+n.replace(/ \(.*$/,'').replace(/^(Default|Par défaut) - /i,'')+' »':'')+'. Choisis un autre micro dans Paramètres',0,1);}};
  SEG=cb;await M.on(cb);if(SEG!==cb||!ON)return;if(M.swap())setTimeout(()=>{if(ON&&!HEARD)say('J’écoute avec le micro de l’ordinateur : il t’entend mieux que tes écouteurs');},1800);
  if(W.KNeed)W.KNeed('pdf').catch(()=>{});   /* les noms des PDF et des cours reliés */
  M.warm(x=>{if(ON&&SEG===cb&&x<1){ST='Installation de l’oreille, une seule fois… '+Math.round(x*100)+' %';draw();}}).then(()=>{if(/^Installation/.test(ST)){ST='';draw();}});
  /* un autre outil a pris le micro, ou l'a rendu ; écouteurs débranchés = micro coupé → on le rouvre */
  clearInterval(seg.iv);seg.iv=setInterval(()=>{if(!ON||SEG!==cb){clearInterval(seg.iv);return;}const u=M.cb?M.cb():cb;if(u===cb){if(!M.alive()){clearInterval(seg.iv);M.off();ear();return;}if(PAUSED){PAUSED=false;draw();}return;}if(u||M.busy()){if(!PAUSED){PAUSED=true;draw();}return;}clearInterval(seg.iv);PAUSED=false;ear();},900);
}
async function ear(){
  if(!ON||PAUSED)return;
  try{if(!W.kcMic)await W.KNeed('oral');const M=W.kcMic;if(!ON)return;if(M.busy()){PAUSED=true;draw();const iv=setInterval(()=>{if(!ON){clearInterval(iv);return;}if(!M.busy()){clearInterval(iv);PAUSED=false;ear();}},1200);return;}
    if(M.kind()==='web'&&SR){wsOff();WS=await M.stream();if(!ON||PAUSED){wsOff();return;}web();}else await seg();draw();
  }catch(e){fail(String(e&&e.message||'Le micro ne marche pas').replace(/ (Tu peux|En attendant, tu peux) répondre au clavier\.?/,''));}
}
function fail(t){off(1);if(typeof W.kcAlert==='function')W.kcAlert(t);else if(W.showNotif)W.showNotif(t,'err');}
async function on(){
  if(ON)return;
  if(LS('kp_vc_ok','0')!=='1'){const ok=await intro();if(!ok)return;SS('kp_vc_ok','1');}
  ON=true;PAUSED=false;ST='J’ouvre le micro…';D.body.classList.add('kvc-on');draw();btn();await ear();if(ON){ST='';say('Je t’écoute');}
}
function off(quiet){
  if(!ON)return;ON=false;PAUSED=false;autoOff();hush();fieldOff();numOff();if(R){const r=R;R=null;try{r.abort();}catch(e){}}
  if(SEG){const u=W.kcMic&&W.kcMic.cb?W.kcMic.cb():SEG;if(u===SEG)try{W.kcMic.off();}catch(e){}SEG=null;}wsOff();
  D.body.classList.remove('kvc-on');draw();btn();if(!quiet&&W.showNotif)W.showNotif('Je n’écoute plus','ok');
}
function btn(){D.querySelectorAll('[data-tb="voice"]').forEach(b=>{b.classList.toggle('kvc-act',ON);b.setAttribute('aria-pressed',ON);});D.querySelectorAll('[data-kvc="go"]').forEach(b=>{b.querySelector('.ms').textContent=ON?'mic_off':'mic';b.querySelector(':scope>span:not(.ms):not(.kc-rip)').textContent=ON?'Arrêter d’écouter':'Commander à la voix';});}

/* ═════════════ Première fois, aide ═════════════ */
const WHERE={web:'Ton navigateur écrit ce que tu dis : Chrome et Edge l’envoient à leur service de reconnaissance vocale.',groq:'Ta voix est envoyée à Groq, avec ta clé, pour être écrite. Les noms de tes matières, dossiers et cours partent avec elle, pour être bien reconnus.',gemini:'Ta voix est envoyée à Google Gemini, avec ta clé, pour être écrite. Les noms de tes matières, dossiers et cours partent avec elle, pour être bien reconnus.',local:'Ta voix reste dans ton appareil. La première fois, le site télécharge de quoi la comprendre (300 Mo sur ordinateur, 80 Mo sur téléphone).'};
async function where(){try{if(!W.kcMic)await W.KNeed('oral');return WHERE[W.kcMic.kind()==='web'&&!SR?'local':W.kcMic.kind()]||'';}catch(e){return '';}}
function intro(){return new Promise(async res=>{const w=await where();let r=false;
  W.kcDlg({title:'Commander à la voix',icon:'mic',sub:'Tout le site, sans souris ni clavier',body:`<div class="kvc-in"><p>Clique sur « Commencer », autorise le micro, puis parle normalement.</p><ul><li><b>« Ouvre Annales »</b> pour changer de page</li><li><b>« Réponse B »</b>, <b>« suivante »</b> pendant un QCM</li><li><b>« Clique sur Commencer »</b> pour n’importe quel bouton</li><li><b>« Montre les numéros »</b> si un bouton n’a pas de nom</li><li><b>« Arrête d’écouter »</b> pour finir</li></ul><p class="kvc-w"><span class="ms">shield_lock</span><span>${esc(w)} City Work ne garde aucun enregistrement.</span></p></div>`,
    foot:'<button class="btn btn-g" data-x>Annuler</button><button class="btn btn-p" data-ok><span class="ms">mic</span>Commencer</button>',onOk(){r=true;res(true);},onClose(){if(!r)res(false);}});});}
const HELP=[
  ['Me déplacer','explore',{fr:['Ouvre Annales','Va dans Mon planning','Ouvre (le nom d’un dossier, d’un cours ou d’une annale)','L’autre (si ce n’était pas le bon)','Retour','Ferme'],es:['Abre Annales','Abre Planning','Abre (el nombre de una asignatura o de un curso)','El otro','Volver','Cierra'],en:['Open Annales','Open Planning','Open (the name of a subject or a course)','The other one','Go back','Close']}],
  ['Dans la page','swap_vert',{fr:['Descends','Monte','Tout en haut','Fais défiler','Stop','Page 12 (dans un PDF)'],es:['Baja','Sube','Al principio','Desplaza','Para','Página 12'],en:['Scroll down','Scroll up','Top','Keep scrolling','Stop','Page 12']}],
  ['Cliquer','ads_click',{fr:['Clique sur Commencer','Montre les numéros','Douze','Cache les numéros','Oui','Non'],es:['Pulsa Empezar','Muestra los números','Doce','Quita los números','Sí','No'],en:['Click Start','Show numbers','Twelve','Hide numbers','Yes','No']}],
  ['Pendant un QCM','quiz',{fr:['Réponse B','Suivante','Précédente','Lis la question','Affiche le cours','Favori'],es:['Respuesta B','Siguiente','Anterior','Lee la pregunta','Muestra el curso','Favorito'],en:['Answer B','Next','Previous','Read the question','Show the course','Favourite']}],
  ['Écrire et chercher','edit',{fr:['Cherche fémur','Écris bonjour','À la ligne','Efface','Efface tout','Terminé'],es:['Busca fémur','Escribe hola','Nueva línea','Borra','Borra todo','Listo'],en:['Search femur','Write hello','New line','Delete','Clear all','Done']}],
  ['Écouter et régler','volume_up',{fr:['Lis la page','Stop','Agrandis le texte','Mode sombre','Musique pause','Arrête d’écouter'],es:['Lee la página','Para','Aumenta el texto','Modo oscuro','Música pausa','Deja de escuchar'],en:['Read the page','Stop','Bigger text','Dark mode','Music pause','Stop listening']}]
];
async function help(){
  const L=lg(),k=L==='fr'||L==='ca'?'fr':L==='es'?'es':L==='en'?'en':'fr',w=await where(),H=inQuiz()?[HELP[3],...HELP.filter((x,i)=>i!==3)]:HELP;
  say('Voici ce que tu peux dire');
  W.kcDlg({title:'Que puis-je dire ?',icon:'mic',sub:'Dis-le avec tes mots : ces phrases sont des exemples',body:`<div class="kvc-h">${H.map(g=>`<section><h3><span class="ms">${g[1]}</span>${g[0]}</h3><div translate="no">${g[2][k].map(x=>`<span>${esc(x)}</span>`).join('')}</div></section>`).join('')}</div><p class="kvc-w"><span class="ms">shield_lock</span><span>${esc(w)} City Work ne garde aucun enregistrement.</span></p>`,
    foot:`<button class="btn btn-g" data-x>Fermer</button>${ON?'':'<button class="btn btn-p" data-ok><span class="ms">mic</span>Commencer</button>'}`,onOk(){setTimeout(on,250);}});
}
/* réglages (Paramètres › Général › Accessibilité, dessinés par kc-acces.js) */
const sw=(k,o,t,d)=>`<label class="k141-sw"><span><b>${t}</b><small>${d}</small></span><span class="kp-switch"><input type="checkbox" data-kvcs="${k}"${o?' checked':''}><span></span></span></label>`;
const card=()=>(setTimeout(mics,60),'')+`<div class="kvc-card"><div class="kvc-ct"><span class="kvc-ic"><span class="ms">mic</span></span><span><b>Commander à la voix</b><small>Ouvre les pages, réponds aux QCM, clique et écris en parlant. Touche V au clavier.</small></span></div>
  <div class="kvc-ca"><button type="button" class="btn btn-p btn-sm" data-kvc="go"><span class="ms">${ON?'mic_off':'mic'}</span><span>${ON?'Arrêter d’écouter':'Commander à la voix'}</span></button><button type="button" class="btn btn-g btn-sm" data-kvc="help"><span class="ms">help</span><span>Que puis-je dire ?</span></button></div></div>`
  +`<label class="k141-sw kvc-mi"><span><b>Micro</b><small id="kvc-mn">Automatique : celui de l’ordinateur si tu as des écouteurs sans fil</small></span><select id="kvc-ms" translate="no" aria-label="Micro"><option value="">Automatique</option></select></label>`
  +sw('auto',LS('kp_vc_auto','0')==='1','Écouter dès l’ouverture du site','Pour ne jamais avoir à toucher la souris. Le micro doit déjà être autorisé')
  +sw('talk',LS('kp_vc_talk','0')==='1','Me répondre à voix haute','Le site dit ce qu’il vient de faire');
/* le choix du micro : les noms ne sont connus qu'une fois le micro autorisé */
async function mics(){const s=$('kvc-ms');if(!s||!navigator.mediaDevices)return;try{if(!W.kcMic)await W.KNeed('oral');const L=(await W.kcMic.list()).filter(d=>!/^(default|communications)$/.test(d.deviceId)),P=W.kcMic.pref();
  const h='<option value="">Automatique</option>'+L.map(d=>`<option value="${esc(d.deviceId)}"${d.deviceId===P.id||d.label===P.n?' selected':''}>${esc(d.label.replace(/ \((Built-in|[0-9a-f]{4}:[0-9a-f]{4})\)$/i,''))}</option>`).join('');if(s._h!==h){s._h=h;s.innerHTML=h;}s.disabled=!L.length;
  const mn=$('kvc-mn'),tx=L.length?'Automatique : celui de l’ordinateur si tu as des écouteurs sans fil':'Clique d’abord sur « Commander à la voix » : la liste des micros apparaît une fois le micro autorisé';if(mn.textContent!==tx)mn.textContent=tx;}catch(e){}}
setInterval(()=>{const s=$('kvc-ms');if(s&&s.offsetParent&&!D.hidden&&!s.classList.contains('k212-op'))mics();},2500);
if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener)navigator.mediaDevices.addEventListener('devicechange',()=>mics());
D.addEventListener('change',async e=>{if(e.target.id!=='kvc-ms')return;if(!W.kcMic)await W.KNeed('oral');const d=(await W.kcMic.list()).find(x=>x.deviceId===e.target.value);W.kcMic.setPref(d||null);if(ON){off(1);await on();}else if(W.showNotif)W.showNotif(d?'Micro choisi':'Micro automatique','ok');});
D.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.kvcs;if(!k)return;SS('kp_vc_'+k,e.target.checked?'1':'0');if(k==='auto'&&e.target.checked&&!ON)on();if(k==='talk'&&e.target.checked)talk('Je te réponds à voix haute');});
D.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-kvcl]');if(c&&CH){const y=CH.L[+c.dataset.kvcl];if(y)openE(y,CH.q,1);return;}const b=e.target.closest&&e.target.closest('[data-kvc]');if(!b)return;const a=b.dataset.kvc;
  if(a==='go')ON?off():on();else if(a==='off')off();else if(a==='help')help();else if(a==='num'){if(NB)numOff();else{numDraw();say(NB.L.length+' boutons. Dis un numéro',1);}}});
W.kcVoiceCmd={start:on,stop:off,toggle:()=>ON?off():on(),help,run:t=>{HEARD='« '+t+' »';return run(t);},card,on:()=>ON,last:()=>LAST,_t:{ouie,hear,norm,sim,find,items,ordres,brefs,bref,nue}};
/* écouter dès l'ouverture : seulement si le micro est déjà autorisé (sinon le navigateur poserait la question à chaque visite) */
if(LS('kp_vc_auto','0')==='1'&&LS('kp_vc_ok','0')==='1')setTimeout(async()=>{let p='prompt';try{p=(await navigator.permissions.query({name:'microphone'})).state;}catch(e){}if(p==='granted')on();else if(W.showNotif)W.showNotif('Pour que j’écoute dès l’ouverture, clique une fois sur le micro en haut','ok');},1500);
})();
