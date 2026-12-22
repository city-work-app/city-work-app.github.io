/* ═════ v183 (22 déc. 2026) : compteur anonyme et alertes de bug ═════
   - Des additions seulement (« tel jour, telle chose, +1 ») : aucun identifiant, aucun cookie, aucun contenu de cours.
     Le navigateur retient lui-même ce qu'il a déjà compté (kp_mes : dates et étapes), ça n'est jamais envoyé ni synchronisé.
   - Étapes d'un nouveau visiteur : arrive → filiere → quiz → reponse → fin → cours → compte ; retour = revenu un autre jour.
   - Bugs : message nettoyé (jamais de texte entre guillemets, d'e-mail, d'adresse), fichier et ligne, écran, navigateur, version.
   - Ne compte pas : localhost, file://, robots, « Ne pas me pister » (DNT / GPC), interrupteur coupé, le responsable du site.
   - kcMes.on() / kcMes.set(bool) / kcMes.open() (chiffres, responsable seulement : js/kc-mesure-admin.js, groupe 'mesure').
   Serveur : supabase/mesure.sql (à lancer une fois). Sans lui : une tentative par jour, sans rien afficher. */
(function(){
'use strict';
const D=document,W=window,LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const C=W.KINE_CONFIG||{},TEST=LS('kp_mes_test','')==='1';
const host=location.hostname,local=location.protocol==='file:'||/^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(host)||!host;
const robot=navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit/i.test(navigator.userAgent);
const refus=navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true;
const on=()=>!!C.supabaseUrl&&(TEST||(!local&&!robot))&&!refus&&LS('kp_mes_off','0')!=='1'&&LS('kp_mes_adm','')!=='1';
const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const week=()=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d);};
let M={},T=0,ko=false;
const read=()=>{try{M=JSON.parse(LS('kp_mes','{}'))||{};}catch(e){M={};}M.st=M.st||{};M.e=M.e||[];M.q=M.q||[];M.b=M.b||[];};
const save=()=>SS('kp_mes',JSON.stringify(M));

/* ── envoi ── */
function push(k,v){if(M.q.length<40)M.q.push([k,String(v==null?'':v).toLowerCase().replace(/[^a-z0-9+-]/g,'').slice(0,24)]);save();plan();}
function plan(ms){clearTimeout(T);T=setTimeout(flush,ms||2500);}
let busy=false;
async function flush(){
  if(!on()||busy||ko)return;read();if(!M.q.length&&!M.b.length)return;
  if(M.ko===day())return;                         /* serveur pas prêt : on réessaie demain */
  const k=M.q.slice(0,40),b=M.b.slice(0,5);busy=true;
  try{
    const r=await fetch(C.supabaseUrl+'/rest/v1/rpc/mesure',{method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',apikey:C.supabaseAnonKey},body:JSON.stringify({p:{k,b}})});
    read();
    if(r.ok){M.q=M.q.slice(k.length);M.b=M.b.slice(b.length);delete M.ko;save();}
    else{ko=true;M.ko=day();M.q=M.q.filter(x=>x[0]==='etape'||x[0]==='filiere'||x[0]==='source');save();}
  }catch(e){}                                     /* hors ligne : gardé pour la prochaine fois */
  busy=false;
}
D.addEventListener('visibilitychange',()=>{if(D.visibilityState==='hidden'){clearTimeout(T);flush();}});

/* ── visite du jour ── */
const tel=()=>{const s=Math.min(screen.width,screen.height);return !matchMedia('(pointer:coarse)').matches?'ordi':s<600?'tel':'tablette';};
function source(){let h='';try{h=new URL(D.referrer).hostname;}catch(e){}if(!h||h===host)return /[?&]utm_source=/.test(location.search)?'lien':'direct';
  for(const [k,r] of [['google',/google\./],['bing',/bing\.|duckduckgo|ecosia|qwant|yahoo/],['instagram',/instagram/],['whatsapp',/whatsapp|wa\.me/],['tiktok',/tiktok/],['snapchat',/snapchat/],['facebook',/facebook|fb\./],['youtube',/youtube/],['discord',/discord/],['reddit',/reddit/],['x',/twitter|t\.co$|x\.com/],['ia',/chatgpt|openai|claude|gemini|perplexity/]])if(r.test(h))return k==='bing'?'autre-moteur':k;
  return 'autre-site';}
function visit(){
  if(!on())return;read();const t=day();
  if(!M.d0){M.d0=t;M.old=D.documentElement.classList.contains('kp-user')?1:0;if(!M.old){M.neuf=1;push('source',source());}save();}
  if(M.day!==t){
    M.q=M.q.filter(x=>x[0]==='etape'||x[0]==='filiere'||x[0]==='source');   /* pas envoyé hier : une visite d'hier ne compte pas aujourd'hui */
    push('visite',M.day||M.old?'back':'new');push('appareil',tel());push('langue',(LS('kp_lang','fr')||'fr'));
    const w=week(),m=t.slice(0,7);if(M.sem!==w){M.sem=w;push('sem');}if(M.mois!==m){M.mois=m;push('mois');}
    const f=W._kBooted&&performance.timeOrigin?(W._kBooted-performance.timeOrigin)/1000:0;if(f>0)push('vitesse',f<1?'0-1':f<2?'1-2':f<3?'2-3':f<5?'3-5':'5+');
    M.day=t;M.e=[];save();
  }
  if(M.neuf)step('arrive');
  if(M.neuf&&M.d0!==t)step('retour');
  look();
}
/* une étape = une seule fois par appareil, et seulement pour ceux qu'on a vus arriver */
function step(n){if(!M.neuf||M.st[n])return;M.st[n]=1;push('etape',n);}
function look(){
  if(!on())return;read();const s=D.body.dataset.screen||'home';
  if(!M.e.includes(s)&&M.e.length<45){M.e.push(s);push('ecran',s);}
  if(!M.neuf)return;
  try{
    if(s==='quiz')step('quiz');if(s==='results'){step('reponse');step('fin');}
    if((typeof courses!=='undefined'&&courses.some(c=>!c.demo))||(typeof flashcards!=='undefined'&&Array.isArray(flashcards)&&flashcards.length))step('cours');
    if(W.kcSbUser&&W.kcSbUser())step('compte');
  }catch(e){}
}
function hooks(){
  new MutationObserver(()=>setTimeout(look,400)).observe(D.body,{attributes:true,attributeFilter:['data-screen']});
  D.addEventListener('kc-prof',e=>{if(!on())return;read();if(M.neuf&&!M.st.filiere&&e.detail){step('filiere');push('filiere',e.detail);}});
  const f=W.selAns;if(typeof f==='function')W.selAns=function(){const r=f.apply(this,arguments);if(M.neuf&&!(M.st||{}).reponse&&on()){read();step('reponse');}return r;};
}

/* ── bugs ── */
const SANS=/^Script error|ResizeObserver loop|extension|AbortError|aborted|NotAllowedError|play\(\)|Failed to fetch|NetworkError|Load failed|network|ServiceWorker|The Internet connection|timeout|QuotaExceeded.*_test/i;
function clean(m){return String(m||'').replace(/https?:\/\/[^\s)]+\/([\w.-]+\.js)/g,'$1').replace(/(?:https?|blob|data|file):\S+/g,'[adresse]').replace(/\S+@\S+/g,'[e-mail]')
  .replace(/(reading|setting|property|variable:?|attribute) ?(['"“])([\w$.-]{1,40})['"”]/g,'$1 $3').replace(/"[^"]*("|$)|“[^”]*(”|$)|«[^»]*(»|$)|`[^`]*(`|$)/g,'…').replace(/(^|[\s(:,])'[^']*('|$)/g,'$1…').replace(/\d{4,}/g,'#').replace(/\s+/g,' ').trim().slice(0,200);}
function where(st,f,l){const R=[];String(st||'').split('\n').forEach(x=>{const m=x.match(/([\w.-]+\.(?:js|html))(?:\?[^\s:)]*)?:(\d+)/);if(m&&R.length<3)R.push(m[1]+':'+m[2]);});
  if(!R.length&&f){const m=String(f).match(/([\w.-]+\.(?:js|html))/);R.push((m?m[1]:'page')+':'+(l||0));}return R.join(' < ').slice(0,160);}
function nav(){const u=navigator.userAgent;return (/OPR|OPX/.test(u)?'Opera':/Edg/.test(u)?'Edge':/Firefox|FxiOS/.test(u)?'Firefox':/Chrome|CriOS/.test(u)?'Chrome':/Safari/.test(u)?'Safari':'Autre')+' '+(/iPhone|iPad/.test(u)?'iOS':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'autre');}
let V='',nb=0;const vu={};
if(W.caches&&caches.keys)caches.keys().then(K=>{V=((K.find(x=>/kineplus-v/.test(x))||'').match(/v(\d+)/)||[])[1]||'';}).catch(()=>{});
function bug(m,st,f,l){
  if(!on()||nb>=5)return;m=String(m||'');if(!m||SANS.test(m)||/(?:chrome|moz|safari-web|safari)-extension:/.test(String(st)+f))return;
  const c=clean(m),s=where(st,f,l),k=c+s;if(!c||vu[k])return;vu[k]=1;nb++;
  read();const t=day();if(M.bd!==t){M.bd=t;M.bk=[];}if(M.bk.includes(k)||M.bk.length>=10)return;M.bk.push(k);   /* le même bug : une fois par jour et par appareil */
  M.b.push({m:c,s,e:D.body?D.body.dataset.screen||'':'',n:nav(),v:V});M.b=M.b.slice(-5);save();plan(1500);
}
W.addEventListener('error',e=>{if(e.message)bug(e.message,e.error&&e.error.stack,e.filename,e.lineno);});
W.addEventListener('unhandledrejection',e=>{const r=e.reason;if(!r||typeof r!=='object'||!(r instanceof Error)&&!r.stack)return;bug((r.name||'Error')+': '+r.message,r.stack);});
/* page qui ne s'affiche jamais, ou fichier du site introuvable */
setTimeout(()=>{if(!W._kBooted&&D.visibilityState==='visible')bug('Démarrage bloqué : rien ne s’affiche après 25 s','','index.html',0);},25000);

/* ── le responsable du site : jamais compté, prévenu des bugs nouveaux ── */
async function admin(){
  if(!(W.kcSbUser&&W.kcSbUser())||!W.kcSb||!W.kcSb())return;
  try{
    if(!LS('kp_mes_adm','')){const {data,error}=await W.kcSb().rpc('is_app_admin');if(!error)SS('kp_mes_adm',data?'1':'0');}
    if(LS('kp_mes_adm','')!=='1')return;
    const {data,error}=await W.kcSb().rpc('admin_bug_count');if(error)return;
    W.kcMes.bugs=data||0;if(data>(+LS('kp_mes_bugs','0'))&&typeof showNotif==='function')showNotif((data>1?data+' bugs à regarder':'1 bug à regarder')+' : Paramètres → Mes données → Fréquentation','ok');
    SS('kp_mes_bugs',String(data||0));D.dispatchEvent(new CustomEvent('kc-mes'));
  }catch(e){}
}
W.kcMes={on:()=>!refus&&LS('kp_mes_off','0')!=='1',refus,set(v){SS('kp_mes_off',v?'0':'1');if(!v){try{localStorage.removeItem('kp_mes');}catch(e){}M={st:{},e:[],q:[],b:[]};}else{if(!LS('kp_mes','')){M={st:{},e:[],q:[],b:[],d0:day(),old:1};save();}setTimeout(visit,200);}},bugs:0,
  open(){return KNeed('mesure').then(()=>W.kcMesOpen());},_t:{clean,where,source,visit,look,flush,bug,get M(){read();return M;}}};
read();
W.addEventListener('load',()=>{hooks();setTimeout(visit,1500);setTimeout(admin,7000);
  (W._kErr||[]).forEach(x=>bug(x,'','index.html',0));setInterval(()=>{if(D.visibilityState==='visible'){if(M.day&&M.day!==day())visit();else look();}},60000);});
})();
