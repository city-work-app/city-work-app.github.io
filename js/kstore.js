/* kstore.js — « grande mémoire » (16 nov. 2026)
   localStorage est limité à ≈ 5 Mo par site. Ici, les grosses valeurs partent dans IndexedDB
   (place = le disque de l'ordinateur), en gardant l'écriture habituelle localStorage.getItem / setItem :
   - valeur ≥ LIMIT caractères, ou refusée par localStorage (plein) → IndexedDB + copie en mémoire (`big`) ;
     localStorage ne garde qu'un marqueur MARK sous la même clé (les boucles sur les clés continuent de marcher) ;
   - getItem rend la copie en mémoire, donc tout reste synchrone ;
   - KBoot(liste) charge les scripts de l'appli APRÈS la lecture d'IndexedDB (voir index.html).
   Voir docs/stockage.md. */
(function(){
'use strict';
var LS=null;try{LS=window.localStorage;}catch(e){}
var P=window.Storage&&Storage.prototype;
var MARK='\u0001IDB',LIMIT=16000,DBN='citywork-store',ST='kv';
var big=Object.create(null),loose=[],db=null,ok=false,pending=0,waiters=[],errAt=0,askedPersist=false;
var _get,_set,_rem,_clear,_key,_len;
document.documentElement.classList.add('kboot');
/* pas d'éclair blanc en mode sombre pendant la lecture des données */
var darkBoot=false;try{darkBoot=LS&&/dark/.test(LS.getItem('kp_theme')||'');}catch(e){}
if(darkBoot)document.documentElement.style.background='#0e0e10';
function unboot(){document.documentElement.classList.remove('kboot');if(darkBoot){document.documentElement.style.background='';darkBoot=false;}}
setTimeout(unboot,7000);

function isQuota(e){return !!e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);}
function dropLoose(k){var i=loose.indexOf(k);if(i>=0)loose.splice(i,1);}
function settle(){pending--;if(pending<=0){pending=0;var w=waiters;waiters=[];w.forEach(function(f){try{f();}catch(e){}});}}
function fail(err){
  window._kineSaveError=err||new Error('IndexedDB');
  console.error('[City Work] grande mémoire :',err);
  if(Date.now()-errAt>20000&&typeof window.showNotif==='function'){errAt=Date.now();
    window.showNotif(isQuota(err)?'Le disque de l’ordinateur est plein : tes dernières modifications ne sont pas enregistrées.':'Erreur d’enregistrement : '+((err&&err.message)||err),'err');}
}
/* v204 : deux onglets du site ouverts : chacun prévient l'autre, qui relit la valeur (avant, l'onglet resté ouvert réécrivait son ancienne liste) */
var bc=null;try{if(window.BroadcastChannel)bc=new BroadcastChannel('citywork-store');}catch(e){}
function heard(k){try{if(window.kcMemReload)window.kcMemReload(k);}catch(e){}try{document.dispatchEvent(new CustomEvent('kc-store',{detail:k}));}catch(e){}}
if(bc)bc.onmessage=function(e){
  var k=e.data&&e.data.k;if(!k||!db)return;
  try{var r=db.transaction(ST,'readonly').objectStore(ST).get(k);
    r.onsuccess=function(){var c=null;try{c=_get.call(LS,k);}catch(x){}
      if(r.result===undefined||(c!=null&&c!==MARK)){if(!(k in big))return;delete big[k];dropLoose(k);}
      else{if(big[k]===r.result)return;big[k]=String(r.result);if(c==null&&loose.indexOf(k)<0)loose.push(k);}
      heard(k);};}catch(x){}
};
window.addEventListener('storage',function(e){if(!e.key||e.storageArea!==LS||e.newValue===MARK)return;if(e.key in big)delete big[e.key];dropLoose(e.key);heard(e.key);});
function idb(fn,k){ // une écriture = une transaction, validée tout de suite
  if(!db)return;
  pending++;
  try{
    var t=db.transaction(ST,'readwrite');fn(t.objectStore(ST));
    t.oncomplete=function(){settle();if(bc&&k)try{bc.postMessage({k:k});}catch(e){}};
    t.onerror=t.onabort=function(){fail(t.error);settle();};
    if(t.commit)try{t.commit();}catch(e){}
  }catch(e){fail(e);settle();}
}
function persist(){
  if(askedPersist)return;askedPersist=true;
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});}catch(e){}
}
function putBig(k,v){
  if(big[k]===v){try{if(_get.call(LS,k)!==MARK)_set.call(LS,k,MARK);}catch(e){}return;}   /* inchangé : rien à réécrire sur le disque */
  big[k]=v;
  idb(function(s){s.put(v,k);},k);
  persist();
  try{if(_get.call(LS,k)!==MARK)_set.call(LS,k,MARK);dropLoose(k);}
  catch(e){try{_rem.call(LS,k);}catch(_){ }if(loose.indexOf(k)<0)loose.push(k);}
}

if(LS&&P){
  _get=P.getItem;_set=P.setItem;_rem=P.removeItem;_clear=P.clear;_key=P.key;
  _len=Object.getOwnPropertyDescriptor(P,'length');
  P.getItem=function(k){
    if(this!==LS)return _get.call(this,k);
    k=String(k);if(k in big)return big[k];
    var v=_get.call(LS,k);return v===MARK?null:v;
  };
  P.setItem=function(k,v){
    if(this!==LS||!ok)return _set.call(this,k,v);
    k=String(k);v=String(v);
    if(v.length>=LIMIT){putBig(k,v);return;}
    try{
      _set.call(LS,k,v);
      if(k in big){delete big[k];idb(function(s){s.delete(k);},k);}
      dropLoose(k);
    }catch(e){if(!isQuota(e))throw e;putBig(k,v);}
  };
  P.removeItem=function(k){
    if(this!==LS)return _rem.call(this,k);
    k=String(k);
    if(k in big){delete big[k];idb(function(s){s.delete(k);},k);}
    dropLoose(k);
    return _rem.call(LS,k);
  };
  P.clear=function(){
    if(this!==LS)return _clear.call(this);
    big=Object.create(null);loose=[];idb(function(s){s.clear();});
    return _clear.call(LS);
  };
  P.key=function(i){
    if(this!==LS)return _key.call(this,i);
    var n=_len.get.call(LS);return i<n?_key.call(LS,i):(loose[i-n]||null);
  };
  try{Object.defineProperty(P,'length',{configurable:true,enumerable:true,get:function(){var n=_len.get.call(this);return this===LS?n+loose.length:n;}});}catch(e){}
}

function hasMarkers(){
  if(!LS||!_get)return false;
  try{for(var i=0,n=_len.get.call(LS);i<n;i++){if(_get.call(LS,_key.call(LS,i))===MARK)return true;}}catch(e){}
  return false;
}
function open(){
  return new Promise(function(res){
    if(!LS||!P||!window.indexedDB){res(false);return;}
    var done=false,to=setTimeout(function(){if(!done){done=true;res(false);}},6000),r;
    try{r=indexedDB.open(DBN,1);}catch(e){clearTimeout(to);res(false);return;}
    r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains(ST))r.result.createObjectStore(ST);};
    r.onerror=r.onblocked=function(){if(!done){done=true;clearTimeout(to);res(false);}};
    r.onsuccess=function(){
      var d=r.result;
      if(done){try{d.close();}catch(e){}return;}
      try{
        var t=d.transaction(ST,'readonly'),s=t.objectStore(ST),keys=null,vals=null;
        var rk=s.getAllKeys(),rv=s.getAll();
        rk.onsuccess=function(){keys=rk.result;};rv.onsuccess=function(){vals=rv.result;};
        t.oncomplete=function(){
          if(done)return;done=true;clearTimeout(to);
          db=d;ok=true;var stale=[];
          for(var i=0;i<keys.length;i++){
            var k=String(keys[i]),cur=null;try{cur=_get.call(LS,k);}catch(e){}
            if(cur!=null&&cur!==MARK){stale.push(k);continue;}   // localStorage a une valeur plus récente
            big[k]=String(vals[i]);if(cur==null)loose.push(k);
          }
          stale.forEach(function(k){idb(function(s2){s2.delete(k);});});
          d.onversionchange=function(){try{d.close();}catch(e){}};
          res(true);
        };
        t.onerror=t.onabort=function(){if(!done){done=true;clearTimeout(to);res(false);}};
      }catch(e){if(!done){done=true;clearTimeout(to);res(false);}}
    };
  });
}
var ready=open();

/* Déménagement : les grosses valeurs déjà dans localStorage partent dans IndexedDB (une fois, en douceur). */
function migrate(){
  if(!ok)return;
  var todo=[];
  try{for(var i=0,n=_len.get.call(LS);i<n;i++){var k=_key.call(LS,i),v=_get.call(LS,k);if(v&&v!==MARK&&v.length>=LIMIT&&!/^sb-/.test(k))todo.push(k);}}catch(e){}
  (function next(){
    var k=todo.shift();if(k==null)return;
    var v=null;try{v=_get.call(LS,k);}catch(e){}
    if(!v||v===MARK||v.length<LIMIT){next();return;}
    try{
      var t=db.transaction(ST,'readwrite');t.objectStore(ST).put(v,k);
      t.oncomplete=function(){
        try{if(_get.call(LS,k)===v){big[k]=v;_set.call(LS,k,MARK);}else if(!(k in big)){var t2=db.transaction(ST,'readwrite');t2.objectStore(ST).delete(k);}}catch(e){}
        setTimeout(next,30);
      };
      t.onerror=t.onabort=function(){};
    }catch(e){}
  })();
}

function allKeys(){
  var out=[],i,n;
  if(!LS)return out;
  try{for(i=0,n=_len?_len.get.call(LS):LS.length;i<n;i++)out.push(_key?_key.call(LS,i):LS.key(i));}catch(e){}
  loose.forEach(function(k){if(out.indexOf(k)<0)out.push(k);});
  return out;
}
function flush(){return new Promise(function(res){if(pending<=0)res();else{waiters.push(res);setTimeout(res,15000);}});}

window.KStore={
  ready:ready,
  get ok(){return ok;},
  keys:allKeys,
  flush:flush,
  reload:function(){flush().then(function(){location.reload();});},
  persist:persist,   /* v203 : demander au navigateur de ne pas effacer les données tout seul */
  isBig:function(k){return k in big;},
  /* {ls: caractères dans localStorage, big: caractères dans IndexedDB, quota/usage: octets (estimation du navigateur)} */
  usage:function(){
    var a=0,b=0,k;
    try{for(var i=0,n=_len.get.call(LS);i<n;i++){k=_key.call(LS,i);a+=k.length+(_get.call(LS,k)||'').length;}}catch(e){}
    for(k in big)b+=k.length+big[k].length;
    var est=(navigator.storage&&navigator.storage.estimate)?navigator.storage.estimate().catch(function(){return {};}):Promise.resolve({});
    return est.then(function(e){return {ls:a,big:b,quota:e.quota||0,usage:e.usage||0};});
  }
};

/* ── Démarrage de l'appli : KBoot([... scripts ...]) ──
   Les scripts sont chargés une fois IndexedDB lue. Pour eux rien ne change : la page est annoncée « en cours de
   chargement », et leurs écouteurs DOMContentLoaded / load sont appelés à la fin, dans l'ordre. */
/* v182 : KPre(liste) dans le <head> : les scripts se téléchargent pendant que la page se lit, KBoot les lance ensuite */
window.KPre=function(list){list.forEach(function(src){if(/^https?:/.test(src))return;var l=document.createElement('link');l.rel='preload';l.as='script';l.href=src;document.head.appendChild(l);});};

/* v182 : groupes de scripts chargés seulement quand on en a besoin (PDF, sujets, cartes mentales).
   KLazy({nom:{files:[…],stubs:['fonctionPublique',…],each:{'js/x.js':fn}}}) dans index.html, AVANT KBoot.
   KNeed('pdf') → promesse (immédiate si déjà là). Les « stubs » : la vraie fonction n'est pas encore là → on charge puis on l'appelle.
   Quelqu'un qui revient : tout se charge juste après l'affichage. Un nouveau : quand il quitte l'accueil (ou après 25 s).
   Évènement document 'kc-lazy' (detail = nom) quand un groupe est prêt. */
var LZ={};
window.KLazy=function(g){
  Object.keys(g).forEach(function(n){LZ[n]={def:g[n],p:null,ok:false};
    (g[n].stubs||[]).forEach(function(f){var s=function(){var a=arguments,t=this;return window.KNeed(n).then(function(){if(window[f]&&window[f]!==s)return window[f].apply(t,a);},function(){});};s._stub=n;window[f]=s;});});
};
function lazyScript(src,k){return new Promise(function(res,rej){
  var s=document.createElement('script');s.src=k?src+(src.indexOf('?')<0?'?':'&')+'r='+k:src;s.async=false;
  s.onload=res;s.onerror=function(){s.remove();if(k>=2)rej(new Error(src));else setTimeout(function(){lazyScript(src,(k||0)+1).then(res,rej);},700);};
  document.body.appendChild(s);});}
window.KNeed=function(n,quiet){
  var g=LZ[n];if(!g||g.ok)return Promise.resolve();
  if(!quiet&&!g.said){g.said=1;setTimeout(function(){if(!g.ok&&g.p&&window.showNotif)window.showNotif('Ouverture…');},600);}
  if(!g.p){
    /* téléchargés ensemble, lancés dans l'ordre */
    window.KPre(g.def.files);
    g.p=g.def.files.reduce(function(p,src){return p.then(function(){return lazyScript(src);}).then(function(){var f=(g.def.each||{})[src.split('?')[0]];if(f)f();});},Promise.resolve())
      .then(function(){g.ok=true;document.dispatchEvent(new CustomEvent('kc-lazy',{detail:n}));})
      .catch(function(e){g.p=null;g.said=0;console.error('[City Work] chargement :',e);if(!quiet&&window.showNotif)window.showNotif('Impossible de charger cet outil : vérifie ta connexion puis réessaie.','err');throw e;});
  }
  return g.p;
};
window.KFiles=function(){var o={};Object.keys(LZ).forEach(function(n){o[n]=LZ[n].def.files.slice();});return o;};   /* v216 : fichiers de chaque groupe (kc-hors-ligne.js) */
window.KHas=function(n){return !LZ[n]||LZ[n].ok;};
var lzT=0;
function lazyAll(){Object.keys(LZ).filter(function(n){return !LZ[n].def.only;}).reduce(function(p,n){return p.then(function(){return window.KNeed(n,true);});},Promise.resolve()).catch(function(){});}
function lazyIdle(ms){
  if(!Object.keys(LZ).length)return;
  var old=document.documentElement.classList.contains('kp-user');
  clearTimeout(lzT);lzT=setTimeout(function(){(window.requestIdleCallback||setTimeout)(lazyAll,window.requestIdleCallback?{timeout:3000}:1);},ms||(old?1200:25000));
}
/* appelé par showScreen (content.js) */
window.KScreen=function(id){
  var need={'annales-hub':['pdf'],'pdf-hub':['pdf'],mindmap:['map'],'mindmap-editor':['map'],diagram:['map'],atelier:['map']}[id];
  if(need)need.forEach(function(n){window.KNeed(n).catch(function(){});});
  else if(id!=='home'&&window._kBooted)lazyIdle(2500);
};

window.KBoot=function(list){
  var dcl=[],ld=[],done=false,dAdd=document.addEventListener,wAdd=window.addEventListener;
  document.addEventListener=function(t,fn,o){if(!done&&t==='DOMContentLoaded'){dcl.push(fn);return;}return dAdd.call(document,t,fn,o);};
  window.addEventListener=function(t,fn,o){if(!done&&(t==='load'||t==='DOMContentLoaded')){(t==='load'?ld:dcl).push(fn);return;}return wAdd.call(window,t,fn,o);};
  try{Object.defineProperty(document,'readyState',{configurable:true,get:function(){return 'loading';}});}catch(e){}
  function run(arr,target,type){arr.forEach(function(fn){try{var ev=new Event(type);if(typeof fn==='function')fn.call(target,ev);else if(fn&&fn.handleEvent)fn.handleEvent(ev);}catch(e){console.error(e);}});}
  function finish(){
    if(done)return;done=true;
    try{delete document.readyState;}catch(e){}
    document.addEventListener=dAdd;window.addEventListener=wAdd;
    run(dcl,document,'DOMContentLoaded');
    /* v182 : la page se montre dès que l'accueil est prêt (avant : elle attendait la dernière image) */
    setTimeout(function(){unboot();window._kBooted=Date.now();lazyIdle();},90);
    var fire=function(){setTimeout(function(){run(ld,window,'load');},0);};
    if(document.readyState==='complete')fire();else wAdd.call(window,'load',fire);
    setTimeout(migrate,2500);
  }
  function fatal(t,m){
    unboot();
    var d=document.createElement('div');
    d.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#111;color:#fff;font:16px/1.5 system-ui,sans-serif;padding:24px;text-align:center';
    d.innerHTML='<div style="max-width:420px"><b style="font-size:20px">'+(t||'Impossible de lire tes données')+'</b><p style="opacity:.8">'+(m||'La mémoire du navigateur ne répond pas. Tes données ne sont pas perdues : ferme les autres onglets du site puis recharge la page.')+'</p><button onclick="location.reload()" style="margin-top:8px;padding:10px 22px;border-radius:10px;border:0;font:inherit;font-weight:600;cursor:pointer">Recharger</button></div>';
    document.body.appendChild(d);
  }
  /* v220 : un fichier du site qui ne se télécharge pas (connexion coupée une seconde) est redemandé 3 fois. Avant : le site démarrait sans lui
     (sans kc-layout.js, tous les cadres de l'accueil s'écrasaient en colonnes). Les 14 premiers (BASE) portent les données : sans eux, on attend qu'ils répondent puis on recharge ; sinon on le dit. */
  var BASE=14,stop=false;
  function lost(src){(window._kErr=window._kErr||[]).push('Fichier du site introuvable : '+src.split('?')[0].split('/').pop());}
  function missBar(){
    var d=document.createElement('div');d.id='kvn';d.className='kvn';d.setAttribute('role','status');
    d.innerHTML='<span class="ms">wifi_off</span><span>Une partie du site n’a pas pu se charger</span><button type="button" class="btn btn-p btn-sm">Recharger</button>';
    d.querySelector('button').onclick=function(){if(window.KStore&&window.KStore.reload)window.KStore.reload();else location.reload();};
    document.body.appendChild(d);setTimeout(function(){d.classList.add('on');},50);
  }
  function load(){
    if(!ok&&hasMarkers()){fatal();return;}
    var left=list.length,miss=0;
    if(!left){finish();return;}
    function end(){if(--left<=0&&!stop){finish();if(miss)setTimeout(missBar,600);}}
    function add(src,i,k){
      var s=document.createElement('script');s.src=k?src+(src.indexOf('?')<0?'?':'&')+'r='+k:src;s.async=false;
      s.onload=end;
      s.onerror=function(){
        if(stop)return;
        if(i<BASE&&/^https?:$/.test(location.protocol)){
          stop=true;lost(src);
          var n=[];try{n=JSON.parse(sessionStorage.getItem('kp_reboot')||'[]').filter(function(t){return Date.now()-t<60000;});sessionStorage.setItem('kp_reboot',JSON.stringify(n.concat(Date.now())));}catch(e){n=[0,0,0];}
          var no=function(){fatal('Le site n’a pas pu se charger','Vérifie ta connexion, puis recharge la page. Tes données ne sont pas perdues.');};
          if(n.length>2){no();return;}
          /* on attend que le fichier réponde de nouveau, puis on recharge */
          (function again(j){fetch(src,{cache:'reload'}).then(function(r){if(!r.ok)throw 0;location.reload();}).catch(function(){if(j>=4)no();else setTimeout(function(){again(j+1);},700*(j+1));});})(0);
          return;}
        if(k<3){setTimeout(function(){add(src,i,k+1);},400*Math.pow(2,k));return;}
        lost(src);miss++;end();};
      document.body.appendChild(s);
    }
    list.forEach(function(src,i){add(src,i,0);});
  }
  ready.then(load,load);
};
})();
