/* =========================================================
   kc-music.js — v85 (21 nov. 2026) : MUSIQUE « COLLE TA PLAYLIST »
   Un seul bouton Musique (#kc-mus-btn, data-tb="mus", barre du haut) :
     1. on colle le lien d'une playlist / d'un album / d'un titre : Spotify, Apple Music, Deezer, YouTube (et YouTube Music)
        ou SoundCloud ;
     2. le service est reconnu tout seul (parse) et son lecteur officiel s'affiche (iframe « embed ») ;
     3. le lien est retenu ; plusieurs favoris (kp_music {v:1, list:[{id,svc,kind,eid,url,title}], cur}) + playlists de
        révision proposées (DEF) ;
     4. la vraie télécommande Spotify (spotify.js, comptes autorisés) reste en place : lien dans le panneau.
   Le lecteur vit dans un petit dock en bas à gauche (#kmu-dock) qui reste ouvert quand on change de page ;
   « Réduire » le cache sans couper la musique (l'iframe n'est jamais supprimée tant qu'on n'appuie pas sur ✕).
   ========================================================= */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const KEY='kp_music';
const SVC={
  spotify:{n:'Spotify',c:'#1DB954',ic:'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.62.62 0 0 1-.86.2c-2.35-1.43-5.3-1.76-8.79-.96a.62.62 0 1 1-.28-1.21c3.81-.87 7.09-.5 9.73 1.11.3.18.39.57.2.86Zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.17a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.57 11.24 1.33.37.22.48.7.25 1.07Zm.1-2.83C14.7 8.94 9.37 8.76 6.3 9.7a.94.94 0 1 1-.54-1.8c3.53-1.07 9.4-.86 13.1 1.34a.94.94 0 0 1-.96 1.61Z"/>'},
  apple:{n:'Apple Music',c:'#FA2D48',ic:'<path d="M16.5 3.2 9 4.9c-.6.13-1 .66-1 1.27v9.13a3.3 3.3 0 0 0-1.5-.3C4.9 15 3.6 16 3.6 17.4s1.3 2.4 2.9 2.4 2.9-1.1 2.9-2.5V9.6l6.6-1.5v5.6a3.3 3.3 0 0 0-1.5-.3c-1.6 0-2.9 1-2.9 2.4s1.3 2.4 2.9 2.4 2.9-1.1 2.9-2.5V4.4c0-.8-.7-1.4-1.5-1.2Z"/>'},
  deezer:{n:'Deezer',c:'#A238FF',ic:'<path d="M3 15h3.6v2H3zm0-3h3.6v2H3zm4.6 3h3.6v2H7.6zm0-3h3.6v2H7.6zm0-3h3.6v2H7.6zm4.6 6h3.6v2h-3.6zm0-3h3.6v2h-3.6zm4.6 3h3.6v2h-3.6zm0-3h3.6v2h-3.6zm0-3h3.6v2h-3.6zm0-3h3.6v2h-3.6z"/>'},
  youtube:{n:'YouTube',c:'#FF0000',ic:'<path d="M21.6 7.2a2.5 2.5 0 0 0-1.77-1.77C18.27 5 12 5 12 5s-6.27 0-7.83.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.77 1.77C5.73 19 12 19 12 19s6.27 0 7.83-.43a2.5 2.5 0 0 0 1.77-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3Z"/>'},
  soundcloud:{n:'SoundCloud',c:'#FF5500',ic:'<path d="M1 14.5c0 1 .7 1.8 1.6 1.8V12.7c-.9 0-1.6.8-1.6 1.8Zm2.4 1.8h.9v-5.1h-.9zm1.7 0H6v-6.4h-.9zm1.7 0H7.7V9.4h-.9zm1.8 0h.9v-7.6l-.9.4zM11 8.3v8h7.6a3.3 3.3 0 0 0 0-6.6c-.4 0-.8.1-1.2.2A5.2 5.2 0 0 0 11 8.3Z"/>'}
};
const KIND={playlist:'Playlist',album:'Album',track:'Titre',song:'Titre',episode:'Épisode',show:'Podcast',artist:'Artiste',video:'Vidéo',live:'Direct',set:'Playlist',station:'Radio',likes:'Titres aimés',liste:'Sélection'};
/* playlists de révision proposées par défaut */
const DEF=[
  {svc:'youtube',kind:'live',eid:'v:rFZHOHl-L8A',title:'Lofi Girl — radio lofi pour réviser',url:'https://www.youtube.com/watch?v=rFZHOHl-L8A'},
  {svc:'spotify',kind:'playlist',eid:'playlist/37i9dQZF1DWWQRwui0ExPn',title:'Lofi Beats',url:'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn'},
  {svc:'spotify',kind:'playlist',eid:'playlist/37i9dQZF1DWZeKCadgRdKQ',title:'Deep Focus',url:'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ'},
  {svc:'spotify',kind:'playlist',eid:'playlist/37i9dQZF1DX4sWSpwq3LiO',title:'Peaceful Piano',url:'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO'},
  {svc:'spotify',kind:'playlist',eid:'playlist/37i9dQZF1DWXLeA8Omikj7',title:'Brain Food',url:'https://open.spotify.com/playlist/37i9dQZF1DWXLeA8Omikj7'}
];
function st(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Array.isArray(s.list))return s;}catch(e){}return {v:1,list:[],cur:null,min:false};}
function save(s){const n=s.list.map(x=>x.id+x.title).join();try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}if(save.n!==n){save.n=n;document.dispatchEvent(new CustomEvent('kc-playlists'));}}

/* ───────── Reconnaître un lien ───────── */
function parse(raw){
  let t=String(raw||'').trim();
  const ifr=t.match(/src=["']([^"']+)["']/i);if(ifr)t=ifr[1];   /* code « Intégrer » collé tel quel */
  let m=t.match(/^spotify:(playlist|album|track|episode|show|artist):([A-Za-z0-9]{10,})/);
  if(m)return {svc:'spotify',kind:m[1],eid:m[1]+'/'+m[2],url:'https://open.spotify.com/'+m[1]+'/'+m[2]};
  if(!/^https?:\/\//i.test(t))t='https://'+t;
  let u;try{u=new URL(t);}catch(e){return null;}
  const h=u.hostname.replace(/^www\./,'').toLowerCase(),p=u.pathname.replace(/\/+$/,'');
  if(h==='open.spotify.com'||h==='play.spotify.com'){
    m=p.match(/(?:\/intl-[a-z-]+)?(?:\/embed)?\/(playlist|album|track|episode|show|artist)\/([A-Za-z0-9]{10,})/);
    if(m)return {svc:'spotify',kind:m[1],eid:m[1]+'/'+m[2],url:'https://open.spotify.com/'+m[1]+'/'+m[2]};
    return {err:'Lien Spotify incomplet : ouvre la playlist, puis Partager → Copier le lien.'};
  }
  if(h==='spotify.link'||h==='spoti.fi')return {err:'Ce lien Spotify raccourci ne peut pas être lu ici : ouvre-le, puis copie le lien complet (open.spotify.com/…).'};
  if(h==='music.apple.com'||h==='embed.music.apple.com'||h==='itunes.apple.com'){
    m=p.match(/^\/([a-z]{2})\/(playlist|album|song|station|music-video)\/(?:[^/]+\/)?([A-Za-z0-9.\-]+)$/);
    if(m)return {svc:'apple',kind:m[2]==='song'?'song':m[2],eid:p.slice(1)+(u.search||''),url:'https://music.apple.com'+p+(u.search||'')};
    return {err:'Lien Apple Music incomplet : dans Musique, ⋯ → Partager → Copier le lien.'};
  }
  if(/(^|\.)deezer\.com$/.test(h)){
    m=p.match(/(?:\/[a-z]{2})?\/(playlist|album|track|artist|show|episode)\/(\d+)/);
    if(m)return {svc:'deezer',kind:m[1],eid:m[1]+'/'+m[2],url:'https://www.deezer.com/'+m[1]+'/'+m[2]};
    return {err:'Lien Deezer incomplet.'};
  }
  if(h==='deezer.page.link'||h==='link.deezer.com')return {err:'Ce lien Deezer raccourci ne peut pas être lu ici : ouvre-le dans ton navigateur, puis copie l’adresse complète (deezer.com/…/playlist/…).'};
  if(/(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/.test(h)){
    const list=u.searchParams.get('list');let v=u.searchParams.get('v');
    if(h==='youtu.be')v=p.slice(1);
    m=p.match(/^\/(?:embed|live|shorts|v)\/([A-Za-z0-9_-]{6,})/);if(m&&m[1]!=='videoseries')v=m[1];
    if(v&&!/^[A-Za-z0-9_-]{6,}$/.test(v))v=null;
    if(!v&&!list)return {err:'Lien YouTube incomplet : copie l’adresse de la vidéo ou de la playlist.'};
    const live=/^\/live\//.test(p);
    return {svc:'youtube',kind:list&&!v?'playlist':live?'live':list?'playlist':'video',eid:(v?'v:'+v:'')+(list?(v?'|':'')+'l:'+list:''),url:t};
  }
  if(/(^|\.)soundcloud\.com$|^on\.soundcloud\.com$/.test(h)){
    if(h!=='on.soundcloud.com'&&p.split('/').filter(Boolean).length<1)return {err:'Lien SoundCloud incomplet.'};
    return {svc:'soundcloud',kind:/\/sets\//.test(p)?'set':'track',eid:'https://'+h+p,url:'https://'+h+p};
  }
  return null;
}
function embed(it,dark,go){   /* v224 : go = lancé d'un clic → la musique part toute seule */
  if(it.kind==='likes'||it.kind==='liste')return {src:'',h:152,allow:'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'};
  if(it.svc==='spotify')return {src:`https://open.spotify.com/embed/${it.eid}?utm_source=generator${dark?'&theme=0':''}`,h:it.kind==='track'||it.kind==='episode'?152:352,allow:'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'};
  if(it.svc==='apple')return {src:'https://embed.music.apple.com/'+it.eid,h:it.kind==='song'?175:450,allow:'autoplay *; encrypted-media *; fullscreen *; clipboard-write',sandbox:'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation'};
  if(it.svc==='deezer')return {src:`https://widget.deezer.com/widget/${dark?'dark':'light'}/${it.eid}${go?'?autoplay=true':''}`,h:it.kind==='track'?150:300,allow:'encrypted-media; clipboard-write'};
  if(it.svc==='youtube'){let v=(it.eid.match(/v:([^|]+)/)||[])[1];if(v==='jfKfPfyJRdk')v='rFZHOHl-L8A';   /* le direct de Lofi Girl a changé d'adresse en août 2026 : les anciens favoris marchent encore */
    const l=(it.eid.match(/l:(.+)$/)||[])[1];
    const q='?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&controls=0&fs=0'+(l?'&list='+encodeURIComponent(l):'');
    return {src:'https://www.youtube.com/embed/'+(v?encodeURIComponent(v):'videoseries')+q,h:200,allow:'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen',yt:true};}
  if(it.svc==='soundcloud')return {src:'https://w.soundcloud.com/player/?url='+encodeURIComponent(it.eid)+'&color=%23ff5500&auto_play='+!!go+'&hide_related=true&show_comments=false&show_user=true&visual='+(it.kind==='set'?'true':'false'),h:it.kind==='set'?300:166,allow:'autoplay'};
  return null;
}
const logo=(svc,sz)=>{const S=SVC[svc];return S?`<svg viewBox="0 0 24 24" width="${sz||18}" height="${sz||18}" fill="${S.c}" aria-hidden="true">${S.ic}</svg>`:'';};
/* v209 : pochettes des playlists (oEmbed officiel), gardées sur l'appareil */
const CV=new Map(Object.entries((()=>{try{return JSON.parse(localStorage.getItem('kp_music_cv')||'{}')||{};}catch(e){return {};}})()));
const vid=it=>(String(it.eid).match(/v:([A-Za-z0-9_-]{6,})/)||[])[1];
function coverOf(it){if(it.svc==='youtube'&&vid(it))return 'https://i.ytimg.com/vi/'+vid(it)+'/mqdefault.jpg';if(it.kind==='likes'||it.kind==='liste'){const L=listOf(it)||[];for(const i of L.slice(0,6)){const m=TM.get(i);if(m&&m.c)return m.c;}return '';}return CV.get(it.eid)||'';}
const cvAsk=new Set();
function askCover(it,then){if(coverOf(it)||cvAsk.has(it.eid))return;cvAsk.add(it.eid);
  if(it.kind==='likes'||it.kind==='liste'){const L=listOf(it)||[];if(L[0])meta(L[0]).then(()=>coverOf(it)&&then(coverOf(it)));return;}
  oe(it).then(j=>{const u=j&&/^https:/.test(j.thumbnail_url||'')?j.thumbnail_url:'';if(!u)return;CV.set(it.eid,u);try{localStorage.setItem('kp_music_cv',JSON.stringify(Object.fromEntries([...CV].slice(-80))));}catch(e){}then(u);});}
/* titre : demande au service quand c'est possible (oEmbed), sinon « Playlist Spotify »… */
async function oe(it){
  const o={spotify:'https://open.spotify.com/oembed?url=',youtube:'https://www.youtube.com/oembed?format=json&url=',soundcloud:'https://soundcloud.com/oembed?format=json&url='}[it.svc];
  if(!o||!it.url)return null;
  try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),5000);const r=await fetch(o+encodeURIComponent(it.url),{signal:ctl.signal});return r.ok?await r.json():null;}catch(e){return null;}
}
const fetchTitle=async it=>{const j=await oe(it);if(j&&/^https:/.test(j.thumbnail_url||''))CV.set(it.eid,j.thumbnail_url);return j&&j.title?String(j.title).slice(0,90):null;};

/* ───────── Dock du lecteur ─────────
   v86 (25 nov. 2026) : le lecteur se range dans la barre du haut, à côté de Spotify (#kmu-pill : logo, titre, lecture/pause,
   flèche) ; la flèche déroule le lecteur juste en dessous (comme le panneau Spotify). Pendant un QCM (barre du haut cachée),
   il se déroule sous le bouton Musique de l'en-tête du quiz. Spotify : API « IFrame » officielle → lecture/pause et barre de
   progression qu'on peut faire glisser (seek) ; YouTube : même chose par postMessage (enablejsapi) + suivant / précédent.
   Raccourcis clavier (kc-shortcuts.js) : kcMusicCanCtl() / kcMusicCtl('play'|'next'|'prev'|'fwd'|'back'). */
function dark(){return document.body.classList.contains('dark');}
const CT={kind:null,ctl:null,yt:null,paused:true,pos:0,dur:0,drag:false,it:null,ytTimer:0};
const fmtT=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,z=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+z:m+':'+z;};   /* v136 : 1:03:42 au lieu de 63:42 */
/* ═════════ v211 : SPOTIFY AU MILIEU, YOUTUBE À DROITE, JAMAIS D'ÉCHANGE ═════════
   Spotify (compte relié ou lecteur du site) s'affiche seulement dans la barre du haut (#sp-player) ; YouTube et les autres seulement dans la pastille
   à droite (#kmu-pill). Lancer l'un met l'autre en attente (en pause, à la même seconde) ; il reste visible jusqu'à ce qu'on le ferme.
   PK = le lecteur du site qui attend {it,vt,pos,dur,vid,pidx,id,cover,artist}. kcMusicState('sp') / kcMusicCtl(a,'sp') = côté Spotify seulement. */
let PK=null;
const isSp=it=>!!it&&it.svc==='spotify';
const pkSp=()=>!!PK&&isSp(PK.it),pkYt=()=>!!PK&&!isSp(PK.it);
function park(){if(!CT.it)return;const id=curId();savePos();PK={it:CT.it,vt:CT.vt,pos:CT.pos||0,dur:CT.dur||0,id,cover:id&&(TM.get(id)||{}).c||coverOf(CT.it),artist:artistOf(id)};}
function swap(){const w=PK;if(!w)return;
  if(isSp(w.it)&&w.id){const s=st();s.sq={e:w.it.eid,id:w.id};save(s);}
  play(w.it,true);setMin(true);
  if(isSp(w.it)){if(w.pos>2){let n=0;const t=setInterval(()=>{if(CT.it!==w.it||++n>60||(CT.pos>.2&&(!w.id||curId()===w.id))){clearInterval(t);if(CT.it===w.it&&n<=60)seek(w.pos);}},250);}}
  else{CT.go=Date.now();CT.vt=w.vt;syncUI();}}
/* YouTube démarre → Spotify (compte relié) se met en pause ; l'inverse : kcMusicYield, appelé par spotify.js */
function hushSp(){try{const g=window.spGetState&&window.spGetState();if(g&&g.on&&g.has&&!g.site&&g.playing)window.spotifyPlayPause();}catch(e){}}
window.kcMusicYield=()=>{if(CT.yt&&!CT.paused){ytCmd('pauseVideo');CT.paused=true;clearTimeout(CT.wT);savePos();syncUI();}};
function dock(){
  let d=$('kmu-dock');if(d)return d;
  d=document.createElement('div');d.id='kmu-dock';d.className='kmu-dock min';
  d.innerHTML=`<div class="kmu-dh"><span class="kmu-dl"></span><span class="kmu-dtx"><b class="kmu-dt"></b><small class="kmu-ds"></small></span>
      <button type="button" data-m="view" class="kmu-yt kmu-viewb" title="Lecteur compact (la vidéo devient une vignette)"><span class="ms">compress</span></button>
      <button type="button" data-m="like" class="k207-lk" title="J’aime"><span class="ms">favorite</span></button>
      <button type="button" data-m="list" title="Changer de playlist"><span class="ms">queue_music</span></button>
      <button type="button" data-m="min" title="Replier (la musique continue)"><span class="ms">expand_less</span></button>
      <button type="button" data-m="stop" title="Arrêter et fermer"><span class="ms">close</span></button></div>
    <div class="kmu-fr"></div>
    <div class="kmu-ctl" hidden>
      <span class="kmu-btns"><button type="button" data-m="sh" class="k207-o k207-sh" title="Aléatoire"><span class="ms">shuffle</span><span class="k209-l">Aléatoire</span></button><button type="button" data-m="prev" title="Précédent" class="kmu-yt"><span class="ms">skip_previous</span></button>
      <button type="button" data-m="pp" class="kmu-ppb" title="Lecture / pause"><span class="ms f">play_arrow</span></button>
      <button type="button" data-m="next" title="Suivant" class="kmu-yt"><span class="ms">skip_next</span></button><button type="button" data-m="rp" class="k207-o k207-rp" title="Répéter"><span class="ms">repeat</span><span class="k209-l">Répéter</span></button><span class="k209-dev"><span class="ms">laptop</span>Ce navigateur</span></span>
      <span class="kmu-tc">0:00</span>
      <input type="range" class="kmu-seek" min="0" max="1000" value="0" step="1" aria-label="Position dans le morceau">
      <span class="kmu-td">0:00</span>
      <button type="button" data-m="rp" class="kmu-yt kmu-loop" title="Mettre en boucle" aria-label="Mettre en boucle" aria-pressed="false"><span class="ms">repeat</span></button>
      <button type="button" data-m="vol" title="Volume" class="kmu-yt kmu-volb" aria-expanded="false"><span class="ms">volume_up</span></button>
    </div>
    <div class="kmu-vol" hidden>
      <button type="button" data-m="mute" title="Couper / remettre le son"><span class="ms">volume_up</span></button>
      <input type="range" class="kmu-vr" min="0" max="100" value="80" step="1" aria-label="Volume de la musique">
      <span class="kmu-vp">80 %</span>
    </div>
    <div class="k209-ft"><button type="button" data-m="list"><span class="ms">queue_music</span>Changer de playlist</button><button type="button" data-m="cfg"><span class="ms">tune</span>Personnaliser le lecteur</button></div>`;
  d.addEventListener('click',e=>{const b=e.target.closest('[data-m]');
    if(!b)return;
    e.stopPropagation();const a=b.dataset.m;
    if(a==='min')setMin(true);else if(a==='stop')stop();else if(a==='list'){setMin(true);window.kcMusicOpen();}else if(a==='cfg'){setMin(true);if(window.kcMusicUiOpen)window.kcMusicUiOpen();}
    else if(a==='pp')ctl('play');else if(a==='next')ctl('next');else if(a==='prev')ctl('prev');
    else if(a==='sh')ctl('shuffle');else if(a==='rp')ctl('repeat');else if(a==='like'){const r=likeSet();if(r==='ok')notify('Ajouté à « Mes titres aimés » (dans Ma musique)','ok');}
    else if(a==='vol'){const v=d.querySelector('.kmu-vol');v.hidden=!v.hidden;b.setAttribute('aria-expanded',String(!v.hidden));b.classList.toggle('on',!v.hidden);}
    else if(a==='mute'){const s=st();s.muted=!s.muted;save(s);applyVol();}
    else if(a==='fs'){const f=CT.yt;if(f){const r=f.requestFullscreen||f.webkitRequestFullscreen;if(r)try{const x=r.call(f);if(x&&x.catch)x.catch(()=>{});}catch(_){}}}
    else if(a==='view'){const s=st();s.ytc=!s.ytc;save(s);syncUI();requestAnimationFrame(place);}});
  /* v113 : volume du site (le curseur de YouTube disparaît dès qu'on bouge la souris) */
  const vr=d.querySelector('.kmu-vr');
  vr.addEventListener('input',()=>{const s=st();s.vol=+vr.value;if(s.vol>0)s.muted=false;save(s);applyVol();});
  d.querySelector('.kmu-volb').addEventListener('wheel',e=>{e.preventDefault();const s=st();s.vol=Math.max(0,Math.min(100,(s.vol==null?80:s.vol)+(e.deltaY<0?5:-5)));s.muted=false;save(s);applyVol();},{passive:false});
  const sk=d.querySelector('.kmu-seek');
  sk.addEventListener('input',()=>{CT.drag=true;d.querySelector('.kmu-tc').textContent=fmtT(sk.value/1000*CT.dur);paintSeek();});
  sk.addEventListener('change',()=>{seek(sk.value/1000*CT.dur);CT.drag=false;});
  sk.addEventListener('pointerup',()=>setTimeout(()=>{CT.drag=false;},300));
  document.body.appendChild(d);
  document.addEventListener('pointerdown',e=>{const dd=$('kmu-dock');if(!dd||isMin(dd)||!dd.classList.contains('on'))return;
    if(dd.contains(e.target)||e.target.closest('#kmu-pill,#sp-player.sp-site,#kq-mus-btn,#kmu-panel,.kmu-pbg,#kc-dlg'))return;setMin(true);},true);
  return d;
}
/* pastille dans la barre du haut, juste après Spotify */
function pill(){
  let p=$('kmu-pill');if(p)return p;
  const sp=$('sp-topbar');if(!sp)return null;
  p=document.createElement('div');p.id='kmu-pill';p.className='kmu-pill';
  p.innerHTML=`<button type="button" class="kmu-pl-main" data-p="open" title="Afficher le lecteur"><span class="kmu-pl-ic"></span><span class="kmu-pl-tx"><b></b><small></small></span></button>
    <button type="button" class="kmu-pl-b kmu-pl-pp" data-p="pp" title="Lecture / pause"><span class="ms f">play_arrow</span></button>
    <button type="button" class="kmu-pl-b k207-pn" data-p="next" title="Suivant"><span class="ms f">skip_next</span></button>
    <button type="button" class="kmu-pl-b k211-ch" data-p="open" title="Afficher le lecteur"><span class="ms kmu-pl-chev">expand_more</span></button><button type="button" class="kmu-pl-b k211-px" data-p="x" title="Fermer" aria-label="Fermer ce lecteur"><span class="ms">close</span></button>`;
  p.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;e.stopPropagation();
    if(b.dataset.p==='x'){if(pkYt()&&isSp(CT.it)){PK=null;const s=st();delete s.at;save(s);syncUI();}else stop();return;}
    if(pkYt()&&isSp(CT.it)){swap();return;}
    if(b.dataset.p==='pp')ctl('play');else if(b.dataset.p==='next')ctl('next');else if(hid())window.kcMusicOpen();else window.kcMusicShow('click');});
  /* v231 : la souris qui passe dessus ouvre le lecteur (comme Spotify) ; elle s'en va = il se referme ; un clic le garde ouvert */
  let ov=0;p.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('[data-p="open"]');clearTimeout(ov);if(!b||(pkYt()&&isSp(CT.it))||hid())return;
    ov=setTimeout(()=>{const d=$('kmu-dock');if(!p.isConnected||!d||!isMin(d)||document.body.classList.contains('kqe'))return;if(window.spCloseNow)window.spCloseNow();window.kcMusicShow('hover');},b.classList.contains('k211-ch')?60:300);});
  p.addEventListener('pointerleave',()=>clearTimeout(ov));
  sp.after(p);if(sp.classList.contains('kq-in'))document.dispatchEvent(new CustomEvent('kc-pill'));return p;
}
function anchorEl(){
  const q=$('kq-mus-btn'),qp=$('kmu-pill');if(document.body.dataset.screen==='quiz'&&qp&&!isSp(CT.it)&&qp.getBoundingClientRect().width)return qp;
  if(document.body.dataset.screen==='quiz'&&q&&q.getBoundingClientRect().width)return q;
  const p=$('kmu-pill');if(p&&!isSp(CT.it)&&p.getBoundingClientRect().width)return p;
  const t=$('sp-player');if(t&&t.classList.contains('sp-site')&&t.getBoundingClientRect().width)return t;
  const b=$('kc-mus-btn');if(b&&b.getBoundingClientRect().width)return b;
  return null;
}
function place(){
  const d=$('kmu-dock');if(!d||!d.classList.contains('on'))return;
  if(innerWidth<=640){d.classList.add('k209-ct');d.style.top='';d.style.left='8px';d.style.right='8px';d.style.bottom='76px';return;}
  const a=anchorEl();d.style.bottom='';d.classList.toggle('k209-ct',!a||!(a.id==='sp-player'||a.id==='kmu-pill'));
  const w=d.offsetWidth||380;
  if(a){const r=a.getBoundingClientRect();d.style.top=Math.round(r.bottom+8)+'px';d.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)))+'px';d.style.right='auto';}
  else{d.style.top='70px';d.style.right='16px';d.style.left='auto';}
}
addEventListener('resize',place);
/* v209 : le lecteur du haut (le même que pour un Spotify relié) ouvre ce panneau : au survol il se referme en sortant, au clic il reste */
let HOV=false,hovT=0;
window.kcMusicShow=how=>{const d=$('kmu-dock');if(!d||!d.classList.contains('on')){window.kcMusicOpen();return;}if(hid()&&window.spSiteOpen){window.spSiteOpen();return;}clearTimeout(hovT);
  if(how==='hover'){if(isMin(d)){setMin(false);HOV=true;}return;}
  if(isMin(d)){setMin(false);HOV=false;}else if(HOV)HOV=false;else setMin(true);};
document.addEventListener('pointerover',e=>{if(!HOV||e.pointerType==='touch')return;const i=e.target.closest&&e.target.closest('#kmu-dock,#kmu-pill,#sp-player,#kc-dlg');clearTimeout(hovT);if(!i)hovT=setTimeout(()=>{if(HOV)setMin(true);},260);});
document.addEventListener('pointerdown',e=>{if(HOV&&e.target.closest&&e.target.closest('#kmu-dock'))HOV=false;},true);
/* v210 : Spotify → le lecteur officiel joue caché, tout s'affiche dans #sp-panel (spotify.js), le même que pour un compte relié.
   CT.vis = il doit se montrer (Spotify attend un clic chez lui, ou son API n'a pas répondu). */
const hid=()=>!!(CT.it&&CT.it.svc==='spotify'&&!CT.vis);
function showOff(on){const d=$('kmu-dock');if(!d)return;CT.vis=!!on;d.classList.toggle('k210-ask',!!on);let h=d.querySelector('.k210-tip');if(on&&!h){h=document.createElement('p');h.className='k210-tip';h.textContent='Spotify attend un clic : appuie une fois sur ▶ ici, le lecteur se cache ensuite.';d.querySelector('.kmu-fr').before(h);}if(h)h.hidden=!on;if(on)setMin(false);else setMin(true);}
let minT=0;const isMin=d=>d.classList.contains('min')||d.classList.contains('k232-out'),calm=()=>document.body.classList.contains('kc-calm')||matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ✕ : la musique s'arrête tout de suite, une copie de la fenêtre (sans la vidéo) s'en va en fondu */
function ghost(){const d=$('kmu-dock');if(!d||!d.classList.contains('on')||isMin(d)||calm())return;const r=d.getBoundingClientRect(),g=d.cloneNode(true);if(!r.height)return;
  g.removeAttribute('id');g.querySelectorAll('iframe').forEach(f=>f.remove());const f=g.querySelector('.kmu-fr'),c=CT.it&&CT.yt?coverOf(CT.it):'';if(f&&c)f.style.background='#000 center/cover url("'+c+'")';
  g.setAttribute('aria-hidden','true');g.classList.remove('k232-in');g.classList.add('k232-out');g.style.cssText+=';left:'+r.left+'px;top:'+r.top+'px;right:auto;bottom:auto;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none';document.body.appendChild(g);setTimeout(()=>g.remove(),230);}
function setMin(v){const d=$('kmu-dock');if(!d)return;
  if(!v&&hid()){d.classList.add('min');return;}
  if(!v)place();
  /* v232 : il s'ouvre et se ferme en douceur. En se fermant, la classe « min » (qui change sa taille) n'arrive qu'à la fin ; isMin() dit déjà « replié » */
  const seen=d.classList.contains('on')&&!isMin(d);clearTimeout(minT);
  if(v&&seen&&!calm()){d.classList.remove('k232-in');d.classList.add('k232-out');minT=setTimeout(()=>{d.classList.add('min');d.classList.remove('k232-out');},230);}
  else{const was=isMin(d);d.classList.remove('k232-out');d.classList.toggle('min',v);if(!v&&was&&!calm()){d.classList.add('k232-in');minT=setTimeout(()=>d.classList.remove('k232-in'),340);}else if(v)d.classList.remove('k232-in');}
  const s=st();s.min=v;save(s);
  const ch=document.querySelector('#kmu-pill .kmu-pl-chev');if(ch)ch.textContent=v?'expand_more':'expand_less';
  const pp=$('kmu-pill');if(pp)pp.classList.toggle('open',!v);
  const qb=$('kq-mus-btn');if(qb)qb.classList.toggle('open',!v);
  const xb=$('sp-expand-btn');if(xb&&document.body.classList.contains('sp-sm'))xb.classList.toggle('open',!v);if(v)HOV=false;
  if(!v)requestAnimationFrame(place);}
const spHas=()=>{try{const g=window.spGetState&&window.spGetState();return !!(g&&g.on&&g.has&&!g.site);}catch(e){return false;}};
document.addEventListener('kc-sp-change',()=>document.body.classList.toggle('kmu-1st',document.body.classList.contains('kmu-on')&&!!CT.it&&!isSp(CT.it)&&!spHas()));
function syncUI(){
  syncBtn();
  const on=!!($('kmu-dock')&&$('kmu-dock').classList.contains('on'));
  document.body.classList.toggle('kmu-on',on);
  /* v224 : Spotify n'a rien en lecture et une autre musique est là → elle passe devant, Spotify n'est plus que son logo derrière */
  document.body.classList.toggle('kmu-1st',on&&!!CT.it&&!isSp(CT.it)&&!spHas());
  const top=!!(window.spSiteUi&&window.spSiteUi())&&document.body.classList.contains('sp-sm');
  const wt=on&&isSp(CT.it)&&pkYt();let p=on&&(wt||!isSp(CT.it)||!top)?pill():$('kmu-pill');if(p&&(!on||isSp(CT.it)&&top&&!wt)){p.remove();p=null;}
  if(p){p.classList.toggle('k211-w',wt);if(wt)p.classList.remove('open');}
  if(p&&wt){const it=PK.it,t=PK.vt||it.title||SVC[it.svc].n;p.querySelector('.kmu-pl-ic').innerHTML=logo(it.svc,16);p.querySelector('.kmu-pl-tx b').textContent=t;p.querySelector('.kmu-pl-tx small').textContent='En attente';p.querySelector('.k207-pn').hidden=true;p.querySelector('.kmu-pl-main').title='Reprendre « '+t+' » (Spotify se met en pause)';}
  else if(p&&CT.it){const it=CT.it;p.querySelector('.kmu-pl-main').title='Afficher le lecteur';p.querySelector('.kmu-pl-ic').innerHTML=logo(it.svc,16);
    p.querySelector('.kmu-pl-tx b').textContent=CT.vt?CT.vt:it.title||((KIND[it.kind]||'')+' '+SVC[it.svc].n);
    p.querySelector('.kmu-pl-tx small').textContent=CT.vt&&it.title?it.title:SVC[it.svc].n;{const n=p.querySelector('.k207-pn');if(n)n.hidden=!(CT.yt||SQ.on);}}
  {const d=$('kmu-dock'),dt=d&&d.querySelector('.kmu-dt');if(dt&&CT.vt&&dt.textContent!==CT.vt)dt.textContent=CT.vt;
    /* v136 : 2e ligne = nom de la playlist · place du morceau ; vue vidéo / compacte */
    const ds=d&&d.querySelector('.kmu-ds');if(ds&&CT.it){const it=CT.it,L=CT.pl,i=CT.pidx;
      const x=it.svc==='spotify'?artistOf(curId())||(CT.vt&&it.title!==CT.vt?it.title:'')||'Spotify':CT.ctl&&CT.vt&&it.title&&it.title!==CT.vt?it.title:CT.yt?[CT.vt&&it.title&&it.title!==CT.vt?it.title:'YouTube',Array.isArray(L)&&L.length>1&&typeof i==='number'?`${i+1} / ${L.length}`:''].filter(Boolean).join(' · '):(SVC[it.svc]||{}).n||'';
      if(ds.textContent!==x)ds.textContent=x;}
    if(d){const c=!!(CT.yt&&st().ytc);d.classList.toggle('ytc',c);const vb=d.querySelector('.kmu-viewb');if(vb){vb.querySelector('.ms').textContent=c?'smart_display':'compress';vb.title=c?'Afficher la vidéo en grand':'Lecteur compact (la vidéo devient une vignette)';}}}
  if(CT.it&&CT.it.svc==='spotify'){const d=$('kmu-dock'),l=d&&d.querySelector('.kmu-dl'),c=(TM.get(curId())||{}).c||CV.get(CT.it.eid)||'';if(l&&l.dataset.c!==c+'|'){l.dataset.c=c+'|';l.innerHTML=c?`<img src="${esc(c)}" alt="">`:logo('spotify',26);}
    if(CT.dur>31)findArtist(curId(),CT.dur);}
  const can=!!(CT.ctl||CT.yt);
  {const d=$('kmu-dock'),id=curId();if(d){const l=d.querySelector('.k207-lk');l.hidden=!id;const on=!!id&&liked(id);l.classList.toggle('on',on);l.title=on?'Enlever de mes titres aimés':'J’aime';d.querySelector('.k207-sh').classList.toggle('on',SQ.sh);const r=d.querySelector('.k207-rp');r.classList.toggle('on',SQ.rp>0);r.querySelector('.ms').textContent=SQ.rp===2?'repeat_one':'repeat';r.querySelector('.k209-l').textContent=['Répéter','Playlist','Ce titre'][SQ.rp];r.title=['Répéter','Répéter la playlist','Répéter ce titre'][SQ.rp];}}
  if(CT.yt){const l=$('kmu-dock')&&$('kmu-dock').querySelector('.kmu-loop');if(l){const r=ytRp();l.classList.toggle('on',r>0);l.setAttribute('aria-pressed',r>0);l.querySelector('.ms').textContent=r===2?'repeat_one':'repeat';l.title=l.ariaLabel=['Mettre en boucle','La playlist tourne en boucle','Ce titre tourne en boucle'][r];}}
  document.querySelectorAll('.kmu-pl-pp,.kmu-ppb').forEach(b=>{const w=wt&&b.classList.contains('kmu-pl-pp');b.hidden=!can&&!w;b.querySelector('.ms').textContent=CT.paused||w?'play_arrow':'pause';});
  if(p)p.classList.toggle('playing',can&&!CT.paused&&!wt);
  {const dd=$('kmu-dock');if(dd)dd.classList.toggle('kmu-playing',!!CT.yt&&!CT.paused);}   /* v137 : pendant la lecture, YouTube ne réaffiche plus ses gros boutons au survol */
  const qb=$('kq-mus-btn');if(qb)qb.classList.toggle('kmu-live',on);
  const d=$('kmu-dock');if(d){const c=d.querySelector('.kmu-ctl');c.hidden=!can;d.classList.toggle('yt',!!CT.yt);
    if(!CT.drag){d.querySelector('.kmu-tc').textContent=fmtT(CT.pos);d.querySelector('.kmu-td').textContent=fmtT(CT.dur);const sk=d.querySelector('.kmu-seek');sk.value=CT.dur?Math.round(CT.pos/CT.dur*1000):0;sk.disabled=!CT.dur;paintSeek();}}
}
function paintSeek(){const sk=document.querySelector('#kmu-dock .kmu-seek');if(sk)sk.style.setProperty('--p',(sk.value/10)+'%');}
/* ── Spotify : API IFrame officielle ── */
let spApiP=null;
function spApi(){
  if(spApiP)return spApiP;
  spApiP=new Promise((res,rej)=>{
    if(window._kcSpApi){res(window._kcSpApi);return;}
    const prev=window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady=api=>{window._kcSpApi=api;try{if(typeof prev==='function')prev(api);}catch(e){}res(api);};
    const sc=document.createElement('script');sc.src='https://open.spotify.com/embed/iframe-api/v1';sc.async=true;
    sc.onerror=()=>{spApiP=null;rej(new Error('api'));};document.head.appendChild(sc);
    setTimeout(()=>rej(new Error('timeout')),9000);
  });
  return spApiP;
}
function destroyCtl(){
  savePos();try{if(CT.ctl&&CT.ctl.destroy)CT.ctl.destroy();}catch(e){}
  clearInterval(CT.ytTimer);clearTimeout(CT.wT);
  Object.assign(CT,{kind:null,ctl:null,yt:null,paused:true,pos:0,dur:0,vid:null,pidx:null,resume:0});
}
function volUI(){const d=$('kmu-dock');if(!d)return;const s=st(),v=s.vol==null?80:s.vol,m=!!s.muted||v===0;
  const vr=d.querySelector('.kmu-vr');if(vr&&document.activeElement!==vr)vr.value=v;if(vr)vr.style.setProperty('--p',v+'%');
  const ic=m?'volume_off':v<40?'volume_down':'volume_up';
  d.querySelectorAll('.kmu-volb .ms,[data-m="mute"] .ms').forEach(x=>{x.textContent=ic;});
  const vp=d.querySelector('.kmu-vp');if(vp)vp.textContent=m?'muet':v+' %';}
let volT=0;
function applyVol(){const s=st(),v=s.vol==null?80:s.vol;CT.volLock=true;clearTimeout(volT);volT=setTimeout(()=>{CT.volLock=false;},1500);if(CT.yt){ytCmd('setVolume',[v]);ytCmd(s.muted?'mute':'unMute');}volUI();}
/* v224 : boucle de YouTube — 0 rien, 1 toute la playlist, 2 ce titre (choix gardé : kp_music.yrp ; une vidéo seule n'a que 0 et 2) */
const ytPl=()=>!!CT.it&&/l:/.test(CT.it.eid);
const ytRp=()=>{const r=+st().yrp||0;return r&&!ytPl()?2:r;};
function ytLoop(){ytCmd('setLoop',[ytPl()&&ytRp()===1]);}
/* la vidéo vient de finir et « ce titre » est en boucle → on la relance */
function ytAgain(){if(ytRp()!==2)return;CT.pos=0;if(ytPl()&&typeof CT.li==='number')ytCmd('playVideoAt',[CT.li]);else{ytCmd('seekTo',[0,true]);ytCmd('playVideo');}}
function ytCmd(func,args){try{CT.yt&&CT.yt.contentWindow.postMessage(JSON.stringify({event:'command',func,args:args||[]}),'*');}catch(e){}}
window.addEventListener('message',e=>{
  if(!CT.yt||!/youtube(-nocookie)?\.com$/.test((()=>{try{return new URL(e.origin).hostname;}catch(_){return '';}})()))return;
  let m;try{m=typeof e.data==='string'?JSON.parse(e.data):e.data;}catch(_){return;}
  if(!m)return;
  const i=m.info||{};
  if(m.event==='onReady'||m.event==='initialDelivery'){if(CT.go&&Date.now()-CT.go<20000)[60,900,2200].forEach(ms=>setTimeout(()=>{if(CT.go)ytCmd('playVideo');},ms));}
  if(m.event==='onReady'){ytCmd('addEventListener',['onStateChange']);ytCmd('addEventListener',['onError']);applyVol();ytLoop();}
  /* volume changé dans le lecteur YouTube lui-même → on suit */
  if(typeof i.volume==='number'&&!CT.volLock){const s=st();if(s.vol!==Math.round(i.volume)||!!s.muted!==!!i.muted){s.vol=Math.round(i.volume);s.muted=!!i.muted;save(s);volUI();}}
  if(typeof i.currentTime==='number'){if(CT.raw!==i.currentTime)CT.mv=Date.now();CT.raw=i.currentTime;if(!(CT.resume&&i.currentTime<CT.resume-3))CT.pos=i.currentTime;if(CT.dur>5&&i.currentTime>CT.dur-3)CT.near=Date.now();}
  if(i.videoData&&i.videoData.video_id)CT.vid=i.videoData.video_id;
  /* v133 : vrai titre du morceau (avant : nom de la playlist) + titres suivant / précédent préparés à l'avance */
  if(i.videoData&&i.videoData.title){CT.vt=String(i.videoData.title);CT.va=String(i.videoData.author||'');if(CT.vid)TT.set(CT.vid,CT.vt);CT.wait=0;}
  if(Array.isArray(i.playlist))CT.pl=i.playlist;
  if(typeof i.playlistIndex==='number'){CT.pidx=i.playlistIndex;preTitles();}
  if(typeof i.duration==='number'&&i.duration>0)CT.dur=i.duration;
  const ps=typeof i.playerState==='number'?i.playerState:(m.event==='onStateChange'?m.info:null);
  if(typeof ps==='number'){const was=CT.ps;if(ps===1&&was!==1)hushSp();if(ps===1){CT.go=0;
    /* « ce titre en boucle » dans une playlist : YouTube est parfois déjà passé au suivant tout seul → on revient au titre */
    if(ytRp()===2&&ytPl()&&typeof CT.li==='number'&&typeof CT.pidx==='number'&&CT.pidx!==CT.li&&Date.now()-(CT.near||0)<8000&&Date.now()-(CT.usr||0)>8000){CT.near=0;ytCmd('playVideoAt',[CT.li]);}else CT.li=CT.pidx;
    if(was!==1)ytLoop();}if(ps!==was)CT.ps0=Date.now();CT.ps=ps;if(ps===0&&was!==0)ytAgain();CT.paused=ps!==1&&ps!==3;if(ps===1){clearTimeout(CT.wT);ytHelp(false);}}
  if(m.event==='onError'){clearTimeout(CT.wT);CT.paused=true;ytHelp(true,+m.info===100);if(CT.go){CT.go=0;setMin(false);}}
  /* v116 : YouTube ignore parfois « start= » (vidéo d'une playlist…) : au 1er lancement on va nous-mêmes à la bonne seconde, d'après le VRAI temps de YouTube (CT.raw) */
  if(CT.resume&&ps===1){const r=CT.resume;CT.resume=0;if(!(CT.raw>=r-3))ytCmd('seekTo',[r,true]);
    [900,2200,4000].forEach(ms=>setTimeout(()=>{if(CT.yt&&typeof CT.raw==='number'&&CT.raw<r-3){ytCmd('seekTo',[r,true]);CT.pos=r;syncUI();}},ms));}
  syncUI();
});
/* v115 : on retient où on en était (vidéo, place dans la playlist, seconde) pour reprendre au même endroit en revenant sur le site */
function keyOf(it){return it?(it.id||it.eid):null;}
function savePos(){if(!CT.yt||!CT.it||!(CT.pos>1))return;const s=st();s.at={key:keyOf(CT.it),t:Math.floor(CT.pos),v:CT.vid||null,i:typeof CT.pidx==='number'?CT.pidx:null,ts:Date.now()};save(s);}
addEventListener('pagehide',savePos);addEventListener('beforeunload',savePos);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePos();});
const TT=new Map();   /* id YouTube → titre */
function ytTitle(id){if(!id||TT.has(id))return;TT.set(id,'');
  fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id)).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.title)TT.set(id,String(j.title));else TT.delete(id);}).catch(()=>TT.delete(id));}
function preTitles(){const L=CT.pl,i=CT.pidx;if(!Array.isArray(L)||typeof i!=='number')return;[i+1,i-1,i+2].forEach(k=>{if(k>=0&&k<L.length)ytTitle(L[k]);});}
/* clic sur Suivant / Précédent : le titre change TOUT DE SUITE (préparé à l'avance), YouTube confirme ensuite */
function guess(d){const L=CT.pl,i=CT.pidx;let t='';if(Array.isArray(L)&&typeof i==='number'){const id=L[i+d];if(id)t=TT.get(id)||'';}
  CT.vt=t||(d>0?'Morceau suivant…':'Morceau précédent…');CT.wait=Date.now();CT.pos=0;syncUI();}
function ctl(a,side){
  if(side==='sp'&&!isSp(CT.it)){if(pkSp()&&(a==='play'||a==='next'||a==='prev')){swap();return true;}return false;}
  if(CT.ctl){
    if(a==='play'){CT.ctl.togglePlay();SQ.want=null;return CT.paused;}
    if(SQ.on){if(a==='next'||a==='prev'){sqNext(a==='next'?1:-1);return true;}if(a==='shuffle'){SQ.sh=!SQ.sh;mix(true);syncUI();return SQ.sh;}if(a==='repeat'){SQ.rp=(SQ.rp+1)%3;syncUI();return true;}}
    else if((a==='next'||a==='prev')&&CT.it&&/^(playlist|album|artist)$/.test(CT.it.kind)){window.kcMusicShow();const b=document.querySelector('.k207-sq .k207-full');if(b){b.classList.remove('hey');void b.offsetWidth;b.classList.add('hey');}return 'liste';}
    if(a==='fwd'||a==='next'){seek(CT.pos+(a==='next'?30:10));return true;}
    if(a==='back'||a==='prev'){seek(Math.max(0,CT.pos-(a==='prev'?30:10)));return true;}
    return false;
  }
  if(CT.yt){
    if(a==='play'){const was=CT.paused;ytCmd(was?'playVideo':'pauseVideo');CT.paused=!was;if(was)ytWatch();else clearTimeout(CT.wT);syncUI();return was;}
    if(a==='next'||a==='prev'){CT.usr=Date.now();ytCmd(a==='next'?'nextVideo':'previousVideo');guess(a==='next'?1:-1);return true;}
    if(a==='fwd'){seek(CT.pos+10);return true;}if(a==='back'){seek(CT.pos-10);return true;}
    if(a==='repeat'){const s=st(),r=ytRp();s.yrp=ytPl()?(r+1)%3:r?0:2;save(s);ytLoop();syncUI();return true;}
  }
  return false;
}
function seek(sec){
  sec=Math.max(0,Math.min(CT.dur||sec,sec));CT.pos=sec;if(CT.ctl)CT.sk={id:curId()||CT.uri,t:sec,at:Date.now(),l:Date.now(),n:0};
  if(CT.ctl)try{CT.ctl.seek(Math.max(1,Math.round(sec)));}catch(e){}   /* v210 : Spotify ignore « 0 » et les fractions de seconde */
  if(CT.yt)ytCmd('seekTo',[sec,true]);
  syncUI();
}
/* v225 : la position choisie reste, même juste après un changement de titre. Le lecteur officiel repart parfois à 0:00 (titre pas encore chargé) :
   tant qu'il ne joue pas à l'endroit voulu, on le lui redemande (8 s au plus) et le temps affiché ne saute pas. f = part du morceau, quand sa durée n'est pas encore connue. */
window.kcMusicSeekF=f=>{if(CT.dur){seek(f*CT.dur);return;}if(CT.ctl)CT.sk={id:curId()||CT.uri,f,at:Date.now(),l:0,n:0};};
function skKeep(pos,dur){const k=CT.sk;if(!k)return pos;const now=Date.now();if(k.id!==(curId()||CT.uri)||now-k.at>8000){CT.sk=null;return pos;}
  if(k.t==null){if(!dur)return 0;k.t=k.f*dur;}const go=k.ok?(now-k.ok)/1000:0;
  if(pos>=k.t-3&&pos<=k.t+12){if(!k.ok)k.ok=now;return pos;}   /* on continue de vérifier : le retour à zéro arrive parfois une seconde après */
  if(dur&&now-k.l>600&&k.n<7){k.l=now;k.n++;try{CT.ctl.seek(Math.max(1,Math.round(k.t+go)));}catch(e){}}return k.t+go;}
/* relancer un titre arrêté : « play » le reprend à 0:00, « resume » le laisse où il est */
function kick(){const c=CT.ctl;if(!c)return;try{if((CT.sk||CT.pos>.3)&&typeof c.resume==='function')c.resume();else if(CT.sk||CT.pos>.3)c.togglePlay();else c.play();}catch(e){}}
window.kcMusicCanCtl=side=>side==='sp'&&!isSp(CT.it)?pkSp():!!(CT.ctl||CT.yt);
window.kcMusicCtl=ctl;
window.kcMusicDock=function(btn){const d=$('kmu-dock');if(d&&d.classList.contains('on')&&hid()){const x=$('sp-expand-btn');if(btn&&window.spSiteOpen&&document.body.classList.contains('sp-sm')&&!(x&&x.getBoundingClientRect().height))window.spSiteOpen(btn);else window.kcMusicOpen();return;}if(d&&d.classList.contains('on'))setMin(!isMin(d));else window.kcMusicOpen();};
window.kcMusicState=side=>{if(side==='sp'&&!isSp(CT.it)){if(!pkSp())return {on:false,it:null};const w=PK;return {hid:true,wait:true,pos:w.pos,dur:w.dur,sh:SQ.sh,rp:SQ.rp,qk:'attente',on:true,it:w.it,paused:true,can:true,nx:false,vt:w.vt||'',id:w.id,cover:w.cover||'',artist:w.artist||'',liked:!!w.id&&liked(w.id),svc:'Spotify',n:''};}
  const id=curId(),m=id&&TM.get(id);return {hid:hid(),pos:CT.pos||0,dur:CT.dur||0,yt:!!CT.yt,sh:SQ.sh,rp:CT.yt?ytRp():SQ.rp,qk:[CT.it&&CT.it.eid,SQ.on?id:'',SQ.sh,SQ.rp>0,SQ.ids.length].join('|'),on:!!($('kmu-dock')&&$('kmu-dock').classList.contains('on')),it:CT.it,paused:CT.paused,can:!!(CT.ctl||CT.yt),nx:!!(CT.yt||SQ.on),vt:CT.yt||CT.ctl?CT.vt||'':'',id,cover:m&&m.c||(CT.it?coverOf(CT.it):''),artist:artistOf(id),liked:!!id&&liked(id),svc:CT.it?SVC[CT.it.svc].n:'',n:SQ.on?SQ.k+1+' / '+SQ.ids.length:''};};
window.kcMusicLike=likeSet;
window.kcMusicSeek=seek;window.kcMusicJump=k=>sqLoad(k,true);window.kcMusicMeta=id=>meta(id);window.kcMusicBox=()=>sqDraw();
/* « À suivre » : les titres d'après, dans l'ordre où ils vont passer (toute la playlist) */
window.kcMusicQueue=()=>{if(!SQ.on)return [];const n=SQ.ord.length,o=[];for(let j=1;j<n;j++){const k=SQ.k+j;if(k>=n&&!SQ.rp)break;const id=SQ.ids[SQ.ord[k%n]],m=TM.get(id)||{};o.push({id,site:k%n,name:m.t||'…',artist:m.a||'',cover:m.c||''});}return o;};
window.kcMusicVol=d=>{if(!CT.yt)return null;const s=st();s.vol=Math.max(0,Math.min(100,(s.vol==null?80:s.vol)+d));s.muted=false;save(s);applyVol();return s.vol;};

/* ═════════ v207 (26 déc. 2026) : SPOTIFY SANS COMPTE RELIÉ, PLAYLIST ENTIÈRE ═════════
   Le lecteur officiel n'affiche que 100 titres et n'a ni « suivant », ni volume, ni liste (doc « iFrame API »). Alors c'est le site qui tient
   la liste : il charge les titres un par un dans le lecteur officiel (152 px, toujours visible) et passe tout seul au suivant.
   La liste vient : 1. du compte Spotify relié s'il y en a un (spListTracks) ; 2. d'un copier-coller depuis l'appli Spotify
   (tout sélectionner → copier donne un lien par titre) ; 3. d'un glisser-déposer. Titres et pochettes : oEmbed officiel.
   Clés : kp_music_pl {eid:{ids,at}} · kp_music_l [{id:'sp:…',t,at}] = titres aimés sur le site · kp_music_tt = titres déjà lus (pas synchronisé). */
const SQ={on:false,ids:[],ord:[],k:0,sh:false,rp:0,lp:null,t0:0};
const rj=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v;}catch(e){return d;}},wj=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const TM=new Map(Object.entries(rj('kp_music_tt',{})));let tmT=0,mRun=0;const mWait=[],mFly=new Map();
function tmSave(){clearTimeout(tmT);tmT=setTimeout(()=>wj('kp_music_tt',Object.fromEntries([...TM].filter(x=>x[1].t).slice(-1500))),1500);}
/* titre + pochette d'un morceau, 4 demandes à la fois au plus */
function meta(id,first){const c=TM.get(id);if(c&&c.t)return Promise.resolve(c);if(mFly.has(id))return mFly.get(id);const o=mWait.find(x=>x.id===id);if(o){if(first){mWait.splice(mWait.indexOf(o),1);mWait.unshift(o);}return o.p;}
  const w={id};w.p=new Promise(r=>w.r=r);first?mWait.unshift(w):mWait.push(w);mPump();return w.p;}
function mPump(){while(mRun<4&&mWait.length){const w=mWait.shift();mRun++;mFly.set(w.id,w.p);const ac=new AbortController(),to=setTimeout(()=>ac.abort(),7000);
  fetch('https://open.spotify.com/oembed?url=spotify:track:'+w.id,{signal:ac.signal}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.title){const v=Object.assign(TM.get(w.id)||{},{t:String(j.title).slice(0,140),c:j.thumbnail_url||''});TM.set(w.id,v);tmSave();w.r(v);if(curId()===w.id&&!CT.vt){CT.vt=v.t;syncUI();}}else w.r(null);}).catch(()=>w.r(null)).finally(()=>{clearTimeout(to);mFly.delete(w.id);mRun--;mPump();});}}
const parseTracks=t=>{const o=[],S=new Set();for(const m of String(t||'').matchAll(/track[\/:]([A-Za-z0-9]{22})/g))if(!S.has(m[1])){S.add(m[1]);o.push(m[1]);}return o;};
const likes=()=>{const l=rj('kp_music_l',[]);return Array.isArray(l)?l:[];};
/* v214 : compte Spotify relié → c'est Spotify qui dit si le titre est aimé (spLikedOf), sinon la liste du site */
const liked=id=>{const m=TM.get(id)||{},v=window.spLikedOf?window.spLikedOf(id,m.t,m.a,id===curId()&&CT.dur?CT.dur*1000:0):null;return v===undefined?likes().some(x=>x.id==='sp:'+id):!!v;};
document.addEventListener('kc-sp-liked',()=>{try{syncUI();}catch(e){}});
function listOf(it){if(it.kind==='likes')return likes().map(x=>x.id.slice(3));const p=rj('kp_music_pl',{})[it.eid];return p&&Array.isArray(p.ids)&&p.ids.length?p.ids:null;}
function setList(eid,ids){const p=rj('kp_music_pl',{});p[eid]={ids:ids.slice(0,5000),at:Date.now()};const K=Object.keys(p);if(K.length>30)K.sort((a,b)=>p[a].at-p[b].at).slice(0,K.length-30).forEach(k=>delete p[k]);wj('kp_music_pl',p);}
const artistOf=id=>((id&&TM.get(id))||{}).a||'';
/* v209 : sans compte relié, Spotify ne donne pas le nom de l'artiste → Deezer (public, sans clé) : même titre ET même durée à 1 s près, sinon rien */
const AF=new Set(),pure=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s*[([].*?[)\]]|\s+-\s.*$/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function findArtist(id,dur){const m=id&&TM.get(id);if(!m||!m.t||m.a||AF.has(id)||!pure(m.t))return;AF.add(id);
  const cb='kcDz'+Date.now().toString(36)+Math.floor(Math.random()*1e4),s=document.createElement('script'),end=()=>{delete window[cb];s.remove();};
  window[cb]=j=>{end();const h=((j&&j.data)||[]).find(x=>pure(x.title)===pure(m.t)&&Math.abs(x.duration-dur)<=1.6);if(!h||!h.artist)return;m.a=String(h.artist.name).slice(0,90);tmSave();syncUI();
  };
  s.src='https://api.deezer.com/search?limit=40&output=jsonp&callback='+cb+'&q='+encodeURIComponent('track:"'+pure(m.t)+'"');s.onerror=end;document.head.appendChild(s);setTimeout(()=>{if(window[cb])end();},8000);}
const curId=()=>SQ.on?SQ.ids[SQ.ord[SQ.k]]||null:(CT.uri||'').startsWith('spotify:track:')?CT.uri.slice(14):null;
function mix(keep){const n=SQ.ids.length,c=SQ.ord[SQ.k]||0;SQ.ord=Array.from({length:n},(_,i)=>i);if(SQ.sh){for(let i=n-1;i>0;i--){const j=Math.random()*(i+1)|0;[SQ.ord[i],SQ.ord[j]]=[SQ.ord[j],SQ.ord[i]];}if(keep){const j=SQ.ord.indexOf(c);[SQ.ord[0],SQ.ord[j]]=[SQ.ord[j],SQ.ord[0]];}SQ.k=0;}else SQ.k=keep?c:0;}
function sqTitle(){const id=curId();if(!id)return;const c=TM.get(id);CT.vt=c&&c.t||'';if(!CT.vt)meta(id,true).then(m=>{if(m&&curId()===id){CT.vt=m.t;syncUI();}});}
function sqLoad(k,go){const n=SQ.ord.length;if(!n)return;SQ.k=(k+n)%n;SQ.lp=null;SQ.pz=true;SQ.t0=Date.now();CT.pos=0;CT.dur=0;CT.paused=!go;CT.sk=null;const id=curId();SQ.want=go?id:null;sqTitle();
  {const s=st();s.sq={e:CT.it&&CT.it.eid,id};save(s);}
  try{CT.ctl.loadUri('spotify:track:'+id);if(go){CT.ctl.play();const me=SQ.t0,no=()=>SQ.t0===me&&curId()===id&&CT.ctl&&SQ.want===id;[700,1500,2800].forEach(ms=>setTimeout(()=>{if(no()&&SQ.pz!==false)kick();},ms));
    /* v225 : titre jamais parti (0:00 / 0:00 alors que le bouton dit « pause ») : rechargé une fois, puis on montre le lecteur officiel */
    setTimeout(()=>{if(no()&&!CT.dur)try{CT.ctl.loadUri('spotify:track:'+id);CT.ctl.play();[900,2200,3800].forEach(ms=>setTimeout(()=>{if(no()&&SQ.pz!==false)kick();},ms));}catch(e){}},5000);setTimeout(()=>{if(no()&&!(CT.pos>.05)){CT.paused=true;syncUI();if(!document.hidden)showOff(true);}},11000);}}catch(e){}
  for(let j=1;j<4;j++){const q=SQ.ids[SQ.ord[(SQ.k+j)%n]];if(q)meta(q);}
  syncUI();}
function sqNext(d,auto){const n=SQ.ord.length;if(auto&&SQ.rp===2)return sqLoad(SQ.k,true);if(d<0&&CT.pos>4){seek(0);return;}
  if(d>0&&SQ.k+1>=n){if(auto&&!SQ.rp){CT.paused=true;SQ.want=null;syncUI();return;}if(SQ.sh)mix();return sqLoad(0,true);}sqLoad(SQ.k+d,true);}
/* une nouvelle du lecteur officiel : titre en cours, fin du morceau */
function sqUpd(x){SQ.pz=!!x.isPaused&&!x.isBuffering;if(x.playingURI)CT.uri=x.playingURI;const pos=(x.position||0)/1000,dur=(x.duration||0)/1000,id=curId();
  if(SQ.on&&x.playingURI&&x.playingURI!=='spotify:track:'+id&&Date.now()-SQ.t0<4000)return true;   /* encore une nouvelle du morceau d'avant */
  if(SQ.on){const L=SQ.lp;if(!x.isPaused&&pos>.2)SQ.want=null;
    if(L&&!L.p&&L.id===id&&L.dur>5&&L.pos>L.dur-3.2&&x.isPaused&&(pos<.6||pos>=L.dur-1.2)&&Date.now()-SQ.t0>2500){SQ.lp=null;sqNext(1,true);return true;}
    SQ.lp={id,pos,dur,p:!!x.isPaused,at:Date.now()};}
  else if(id&&id!==SQ.sh1){SQ.sh1=id;sqTitle();}
  if(dur>0&&dur<31&&!x.isPaused&&!SQ.prev){SQ.prev=1;const h=$('k207-xt');if(h)h.hidden=false;}
  return false;}
/* certains morceaux (extraits) finissent sans prévenir : plus de nouvelles alors qu'on était à la dernière seconde → suivant */
setInterval(()=>{const L=SQ.lp;if(SQ.on&&CT.ctl&&L&&!L.p&&!CT.paused&&L.dur>5&&L.pos>L.dur-1.7&&Date.now()-L.at>1500&&L.id===curId()){SQ.lp=null;sqNext(1,true);}},600);
function likeSet(want){const id=curId();if(!id)return 'none';const l=likes(),i=l.findIndex(x=>x.id==='sp:'+id),has=liked(id);if(want==null)want=!has;if(has===want)return 'deja';
  if(want){const s=st();if(s.nolk&&!(window.spGetState&&window.spGetState().on)){delete s.nolk;save(s);}if(i<0)l.unshift({id:'sp:'+id,t:(TM.get(id)||{}).t||'',at:Date.now()});}else if(i>=0)l.splice(i,1);wj('kp_music_l',l);try{if(window.spLikeId)window.spLikeId(id,want);}catch(e){}syncUI();return want?'ok':'enl';}
/* ── le bas du lecteur : À suivre, ou « playlist entière » ── */
function sqBox(){const d=document.querySelector('#sp-panel .sp-panel-inner')||dock();let b=document.querySelector('.k207-sq');if(!b){b=document.createElement('div');b.className='k207-sq';const qs=d.querySelector('.sp-queue-section');if(qs)qs.after(b);else d.appendChild(b);
    b.addEventListener('click',e=>{const t=e.target.closest('[data-q]');if(!t)return;e.stopPropagation();const q=t.dataset.q;
      if(q==='open'){const f=b.querySelector('.k207-how');f.hidden=!f.hidden;const ta=b.querySelector('textarea');if(ta&&!f.hidden)ta.focus();}
      else if(q==='paste'){(navigator.clipboard&&navigator.clipboard.readText?navigator.clipboard.readText():Promise.reject()).then(sqPaste).catch(()=>{const ta=b.querySelector('textarea');if(ta)ta.focus();notify('Clique dans la case puis colle (Ctrl ou Cmd + V)','ok');});}
      else if(q==='login'){loginPop('https://accounts.spotify.com/login?continue='+encodeURIComponent('https://open.spotify.com/'),()=>{const h=$('k207-xt');if(h)h.hidden=true;SQ.prev=0;const it=CT.it,s=st();if(it){play(it,false);}});}
    });
    b.addEventListener('paste',e=>{if(e.target.tagName!=='TEXTAREA')return;setTimeout(()=>sqPaste(e.target.value),20);});
    d.addEventListener('dragover',e=>{if(CT.it&&CT.it.svc==='spotify'){e.preventDefault();d.classList.add('k207-drop');}});d.addEventListener('dragleave',()=>d.classList.remove('k207-drop'));
    d.addEventListener('drop',e=>{d.classList.remove('k207-drop');if(!CT.it||CT.it.svc!=='spotify')return;e.preventDefault();sqPaste(e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain'));});}
  return b;}
function sqPaste(t){const ids=parseTracks(t);if(!ids.length){notify('Je ne vois pas de titres Spotify là-dedans : dans l’appli, sélectionne tous les titres puis copie','err');return;}
  if(ids.length===1){notify('Un seul titre copié : sélectionne-les tous (Ctrl ou Cmd + A), puis copie','err');return;}
  const it=CT.it;SQ.edit=false;setList(it.eid,ids);notify(ids.length+' titres : la playlist entière est prête','ok');play(it,true);}
const HOW=()=>`<div class="k207-how" hidden><ol><li>Dans l’appli Spotify (ordinateur), ouvre ta playlist et clique sur un titre.</li><li>Fais <kbd>${/Mac/.test(navigator.platform||'')?'⌘':'Ctrl'}</kbd> <kbd>A</kbd> puis <kbd>${/Mac/.test(navigator.platform||'')?'⌘':'Ctrl'}</kbd> <kbd>C</kbd> : tous les titres sont copiés.</li><li>Reviens ici et colle.</li></ol><div class="k207-pr"><textarea rows="1" placeholder="Colle ici…" spellcheck="false" aria-label="Titres copiés"></textarea><button type="button" class="btn btn-p btn-sm" data-q="paste">Coller</button></div></div>`;
function sqDraw(){const b=sqBox(),it=CT.it;if(!it||it.svc!=='spotify'){b.innerHTML='';b.hidden=true;return;}b.hidden=false;
  const hint=`<div class="k207-xt" id="k207-xt" ${SQ.prev===1?'':'hidden'}><span class="ms">info</span><span>Extrait de 30 s : connecte-toi à Spotify dans ce navigateur (compte gratuit) pour les titres entiers.</span><button type="button" data-q="login">Se connecter</button></div>`;
  if(!SQ.on||SQ.edit){b.innerHTML=hint+(/^(track|episode|show)$/.test(it.kind)?'':`<button type="button" class="k207-full" data-q="open"><span class="ms">playlist_add_check</span><span><b>Playlist entière</b><small>Suivant, aléatoire et liste « À suivre »</small></span><span class="ms">expand_more</span></button>`+HOW());if(SQ.edit){const h=b.querySelector('.k207-how');if(h)h.hidden=false;}return;}
  b.innerHTML=hint;}
/* fenêtre de connexion : quand on revient sur le site, on recharge le lecteur */
function loginPop(u,then){let w=null;try{w=window.open(u,'kcLogin','width=520,height=720');}catch(e){}if(!w){notify('Ton navigateur a bloqué la fenêtre : autorise-la pour ce site','err');return;}
  const t0=Date.now();let ok=false;const done=()=>{if(ok||Date.now()-t0<2500)return;ok=true;clearInterval(iv);removeEventListener('focus',done);setTimeout(then,300);},iv=setInterval(()=>{try{if(w.closed)done();}catch(e){}if(Date.now()-t0>600000){clearInterval(iv);}},700);addEventListener('focus',done);}
/* ── YouTube : « Connectez-vous pour confirmer que vous n'êtes pas un robot » ──
   Avant, le lecteur venait de youtube-nocookie.com : cette adresse ne lit jamais la connexion YouTube du navigateur, donc même connecté dans
   un autre onglet on restait un inconnu. Maintenant : www.youtube.com. Si YouTube ne démarre pas, on propose les vraies sorties. */
function ytWatch(){clearTimeout(CT.wT);const f=CT.yt,r0=CT.raw||0;CT.wT=setTimeout(()=>{if(CT.yt!==f||CT.paused||CT.ps===1||(CT.raw||0)>r0+.5)return;CT.paused=true;ytHelp(true);syncUI();},8000);}
/* v225 : la roue de chargement ne tourne plus sans fin. YouTube dit « je charge » (état 3) et rien n'avance :
   4 s → on le relance au même endroit · 11 s → lecteur rechargé à la même seconde (une fois par titre) · 24 s → on propose les vraies sorties. */
const YS={id:'',n:0,t:0};
function ytStall(){
  const d=$('kmu-dock'),now=Date.now(),busy=!!CT.yt&&!CT.paused&&CT.ps===3;if(d)d.classList.toggle('k225-ld',busy);const pl=$('kmu-pill');if(pl)pl.classList.toggle('k225-ld',busy);
  if(!busy||CT.drag){if(CT.ps===1&&now-(CT.ps0||0)>6000)YS.n=0;return;}
  const id=CT.vid||'',w=now-Math.max(CT.ps0||0,CT.mv||0);if(YS.id!==id){YS.id=id;YS.n=0;}
  if(navigator.onLine===false){if(w>4000&&now-YS.t>30000){YS.t=now;notify('Connexion coupée : la musique repart dès qu’Internet revient','err');}return;}
  if(YS.n===0&&w>4000){YS.n=1;if(CT.raw>.5)ytCmd('seekTo',[CT.raw,true]);ytCmd('playVideo');}
  else if(YS.n===1&&w>11000){YS.n=2;ytReload();}
  else if(YS.n===2&&now-(CT.ps0||now)>13000){YS.n=3;ytHelp(true);if(!hid())setMin(false);}
}
/* le même titre, à la même seconde, dans un lecteur tout neuf ; la fenêtre reste ouverte ou repliée comme elle était */
function ytReload(){const it=CT.it,d=$('kmu-dock');if(!it||!CT.yt)return;const mn=!d||d.classList.contains('min'),t=Math.max(CT.raw||0,1.2),v=CT.vid,i=CT.pidx,vt=CT.vt;
  CT.pos=t;savePos();const s=st();s.at={key:keyOf(it),t:t>2?Math.floor(t):1.2,v:v||null,i:typeof i==='number'?i:null,ts:Date.now()};save(s);
  clearInterval(CT.ytTimer);CT.yt=null;play(it,true);CT.vt=vt;CT.ps0=Date.now();if(mn)setMin(true);syncUI();}
addEventListener('online',()=>{if(CT.yt&&!CT.paused&&CT.ps===3){YS.n=1;ytReload();}});
/* la liste s'ouvre → la connexion à YouTube se prépare, le premier titre part plus vite */
let PRE=false;function ytPre(){if(PRE)return;PRE=true;['https://www.youtube.com','https://i.ytimg.com','https://www.google.com'].forEach(h=>{const l=document.createElement('link');l.rel='preconnect';l.href=h;document.head.appendChild(l);});}
function ytHelp(on,gone){const d=$('kmu-dock');if(!d)return;let h=d.querySelector('.k207-yt');if(!on){if(h)h.remove();return;}if(h)return;
  h=document.createElement('div');h.className='k207-yt';h.innerHTML=gone?`<b>Cette vidéo n’est plus disponible</b><span>Passe au titre suivant ou choisis une autre playlist.</span>`:`<b>YouTube ne démarre pas ?</b><span>S’il demande de confirmer que tu n’es pas un robot, connecte-toi une fois : la musique reprend ici, au même endroit.</span><div><button type="button" class="btn btn-p btn-sm" data-y="log">Se connecter</button><button type="button" class="btn btn-g btn-sm" data-y="re">Réessayer</button><button type="button" class="btn btn-g btn-sm" data-y="open">Ouvrir dans YouTube</button></div><small>Ça revient ? Autorise les cookies de youtube.com dans ton navigateur.</small>`;
  h.addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(!b)return;e.stopPropagation();const y=b.dataset.y;
    if(y==='open'){const l=((CT.it&&CT.it.eid||'').match(/l:(.+)$/)||[])[1],v=CT.vid||((CT.it&&CT.it.eid||'').match(/v:([^|]+)/)||[])[1];window.open(v?'https://www.youtube.com/watch?v='+encodeURIComponent(v)+(l?'&list='+encodeURIComponent(l):'')+'&t='+Math.floor(CT.pos||0):'https://www.youtube.com/playlist?list='+encodeURIComponent(l||''),'_blank','noopener');return;}
    const again=()=>{const it=CT.it;if(!it)return;ytHelp(false);play(it,false);setTimeout(()=>{if(CT.it===it&&CT.yt)ctl('play');},2500);};
    if(y==='re')again();else loginPop('https://accounts.google.com/ServiceLogin?service=youtube&continue='+encodeURIComponent('https://www.youtube.com/'),again);});
  d.querySelector('.kmu-ctl').before(h);requestAnimationFrame(place);}
function play(it,fromUser){
  const e=embed(it,dark(),fromUser);if(!e)return;
  const d=dock(),fr=d.querySelector('.kmu-fr');
  if(CT.it&&isSp(CT.it)!==isSp(it))park();if(PK&&isSp(PK.it)===isSp(it))PK=null;
  destroyCtl();ytHelp(false);CT.go=0;CT.it=it;CT.vt="";CT.pl=null;CT.uri='';CT.ps=null;CT.li=null;CT.vis=false;SQ.on=false;SQ.edit=false;SQ.lp=null;SQ.sh1=null;SQ.want=null;
  d.querySelector('.kmu-dl').innerHTML=logo(it.svc,16);d.querySelector('.kmu-dt').textContent=it.title||((KIND[it.kind]||'')+' '+SVC[it.svc].n);
  if(it.svc==='spotify'){const L=listOf(it),q=st().sq;if(L&&L.length){SQ.on=true;SQ.ids=L;SQ.k=0;const i=q&&q.e===it.eid?L.indexOf(q.id):-1;mix();if(i>=0)SQ.k=SQ.ord.indexOf(i);sqTitle();}
    else if(it.kind==='playlist'||it.kind==='album'){if(window.spListTracks)window.spListTracks(it.kind,it.eid.split('/')[1]).then(T=>{if(!T||!T.length||CT.it!==it)return;for(const t of T)TM.set(t.id,{t:t.t,a:t.a,c:t.c});tmSave();setList(it.eid,T.map(t=>t.id));if(CT.paused&&!(CT.pos>1))play(it,false);else{const id=(CT.uri||'').slice(14),i=T.findIndex(t=>t.id===id);if(/^spotify:track:/.test(CT.uri)&&i>=0){SQ.on=true;SQ.ids=T.map(t=>t.id);mix();SQ.k=SQ.ord.indexOf(i);SQ.t0=Date.now();sqTitle();sqDraw();syncUI();}else notify('Playlist entière prête : '+T.length+' titres (rouvre-la pour l’utiliser)','ok');}}).catch(()=>{});}
    /* liste déjà connue : avec un compte relié, on la remet à jour en silence (titres ajoutés ou enlevés dans Spotify) */
    if(L&&L.length&&/^(playlist|album)$/.test(it.kind)&&window.spListTracks&&Date.now()-((rj('kp_music_pl',{})[it.eid]||{}).at||0)>36e5)window.spListTracks(it.kind,it.eid.split('/')[1]).then(T=>{if(!T||!T.length||CT.it!==it||!SQ.on)return;for(const t of T)TM.set(t.id,{t:t.t,a:t.a,c:t.c});tmSave();setList(it.eid,T.map(t=>t.id));const add=T.map(t=>t.id).filter(x=>!SQ.ids.includes(x));for(const x of add){SQ.ids.push(x);SQ.ord.push(SQ.ids.length-1);}syncUI();}).catch(()=>{});}
  d.classList.toggle('spq',SQ.on);d.classList.toggle('k209',it.svc==='spotify');if(it.svc!=='spotify')d.querySelector('.kmu-dl').removeAttribute('data-c');if(it.svc==='spotify')e.h=SQ.on?80:152;sqDraw();
  fr.style.setProperty('--h',e.h+'px');
  d.classList.add('on');d.dataset.svc=it.svc;
  const plain=()=>{fr.innerHTML=`<iframe title="${esc(SVC[it.svc].n)}" src="${esc(e.src)}" height="${e.h}" allow="${e.allow}" ${e.sandbox?`sandbox="${e.sandbox}"`:''} loading="eager" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;return fr.firstChild;};
  if(it.svc==='spotify'){
    fr.innerHTML='<div class="kmu-sp"></div>';const host=fr.firstChild;let done=false;
    spApi().then(api=>{
      if(CT.it!==it)return;
      api.createController(host,{uri:SQ.on?'spotify:track:'+curId():'spotify:'+it.eid.replace('/',':'),width:'100%',height:e.h},c=>{
        done=true;if(CT.it!==it){try{c.destroy();}catch(_){}return;}
        CT.ctl=c;CT.kind='spotify';
        c.addListener('playback_update',ev=>{const x=ev&&ev.data||{};if(CT.ctl!==c||sqUpd(x))return;CT.paused=!!x.isPaused&&!(SQ.want&&Date.now()-SQ.t0<3000);CT.dur=(x.duration||0)/1000;CT.pos=skKeep((x.position||0)/1000,CT.dur);if(CT.vis&&!x.isPaused&&CT.pos>.2)showOff(false);syncUI();});
        if(fromUser){const id=SQ.on?curId():null;SQ.want=id;SQ.t0=Date.now();const no=()=>CT.ctl===c&&!(CT.pos>.05)&&(SQ.on?SQ.want===id&&curId()===id:CT.paused);
          [400,1200,2600].forEach(ms=>setTimeout(()=>{if(no())kick();},ms));
          setTimeout(()=>{if(no()&&!document.hidden)showOff(true);},7500);}
        const ifr=fr.querySelector('iframe');if(ifr){ifr.setAttribute('allow',e.allow);ifr.style.height=e.h+'px';}
        syncUI();
      });
    }).catch(()=>{if(!done&&CT.it===it){plain();CT.vis=true;setMin(false);}});
    setTimeout(()=>{if(!done&&CT.it===it&&!fr.querySelector('iframe')){plain();CT.vis=true;setMin(false);}},9500);
  }else if(e.yt){
    const sep=e.src.includes('?')?'&':'?';
    const org=/^https?:/.test(location.protocol)?'&origin='+encodeURIComponent(location.origin):'';
    const at=st().at,rs=at&&at.key===keyOf(it)&&at.t>1?at:null;let src=e.src;
    if(rs){if(rs.v){const l=(it.eid.match(/l:(.+)$/)||[])[1];src='https://www.youtube.com/embed/'+encodeURIComponent(rs.v)+'?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&controls=0&fs=0'+(l?'&list='+encodeURIComponent(l)+(rs.i!=null&&rs.i>=0?'&index='+(rs.i+1):''):'');}
      src+=(src.includes('?')?'&':'?')+'start='+Math.floor(rs.t);CT.pos=rs.t;CT.vid=rs.v;CT.pidx=rs.i;CT.resume=rs.t;CT.raw=null;}
    const f=plain();
    /* v137 : les gros boutons de YouTube sont cachés (controls=0) : lecture / suivant sont sous la vidéo, ici seulement un petit bouton plein écran */
    {const ov=document.createElement('div');ov.className='kmu-ov';ov.innerHTML='<button type="button" data-m="fs" title="Vidéo en plein écran"><span class="ms">fullscreen</span></button>';fr.appendChild(ov);const cl=document.createElement('div');cl.className='kmu-cl';cl.dataset.m='pp';cl.title='Pause';fr.insertBefore(cl,ov);}
    f.src=src+(src.includes('?')?'&':'?')+'enablejsapi=1'+(fromUser?'&autoplay=1':'')+org;CT.yt=f;CT.kind='youtube';
    /* v224 : un clic dans la liste = la musique part (avant : la vidéo s'affichait et il fallait encore appuyer sur ▶). Si le navigateur bloque, on le dit au lieu d'attendre */
    if(fromUser){CT.go=Date.now();setTimeout(()=>{if(CT.yt===f&&CT.go&&CT.ps!==1&&CT.ps!==3){CT.go=0;ytHelp(true);setMin(false);}},11000);}
    f.addEventListener('load',()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'kmu',channel:'widget'}),'*');}catch(_){}ytCmd('addEventListener',['onStateChange']);applyVol();setTimeout(applyVol,1200);});
    let tk=0;CT.ytTimer=setInterval(()=>{ytStall();if(CT.yt&&!CT.paused&&!CT.drag){if(CT.ps===1)CT.pos+=1;syncUI();if(++tk%3===0&&CT.ps===1)savePos();}},1000);   /* v225 : le compteur n'avance que si la musique avance vraiment */
  }else plain();
  const s=st();s.cur=it.id||it.eid;save(s);
  syncUI();volUI();setMin(false);if(fromUser&&hid()&&!SQ.on&&/^(playlist|album|artist)$/.test(it.kind)&&!(window.spGetState&&window.spGetState().on))setTimeout(()=>{if(CT.it===it&&!SQ.on)window.kcMusicShow();},900);
  if(fromUser&&e.yt&&location.protocol==='file:')notify('YouTube peut refuser de jouer quand le site est ouvert depuis un fichier : utilise l’adresse en ligne du site','ok');
}
/* v225 : UN SEUL Spotify. Avec un compte relié, une playlist choisie ici part dans TON Spotify (appli, téléphone…) : le même titre partout, et tous les boutons commandent le même lecteur.
   Avant : elle jouait dans un 2e lecteur caché dans la page → le site et l'appli Spotify n'avaient pas le même titre.
   Pas de compte relié, aucun appareil Spotify ouvert, ou compte gratuit → le lecteur du site, comme avant. */
async function start(it){
  if(isSp(it)&&window.spPlayItem){const L=/^(likes|liste)$/.test(it.kind)?listOf(it):null,m=await window.spPlayItem(it.eid,L);
    if(m==='ok'){if(CT.it&&isSp(CT.it))stop();else if(PK&&isSp(PK.it))PK=null;if(window.kcMusicYield)window.kcMusicYield();syncUI();return;}
    if(m==='dev')notify('Spotify n’est ouvert sur aucun appareil : la musique joue dans ce navigateur. Ouvre l’appli Spotify pour avoir le même titre partout.','ok');}
  play(it,true);
}
function stop(){ghost();if(window.spCloseNow&&hid())window.spCloseNow();const sp=isSp(CT.it),w=PK;destroyCtl();CT.it=null;PK=null;if(!sp){const s0=st();delete s0.at;save(s0);}const d=$('kmu-dock');if(d){d.querySelector('.kmu-fr').innerHTML='';clearTimeout(minT);d.classList.remove('on','k232-in','k232-out');d.classList.add('min');}const s=st();s.cur=null;save(s);const p=$('kmu-pill');if(p)p.remove();syncUI();syncBtn();
  if(w){play(w.it,false);setMin(true);if(CT.yt&&w.vt){CT.vt=w.vt;syncUI();}}}   /* v211 : l'autre lecteur, qui attendait, reste là (en pause) */
function syncBtn(){const b=$('kc-mus-btn');if(b)b.classList.toggle('kmu-live',!!($('kmu-dock')&&$('kmu-dock').classList.contains('on')));}
new MutationObserver(()=>{const d=$('kmu-dock');if(d&&!isMin(d))place();syncUI();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ───────── Panneau ───────── */
let PANEL=null;
/* v209 : une ligne = la pochette, le nom, une étoile ; toute la ligne lance la musique. Favoris en haut. */
function rowHTML(it,mine){
  const rem=isSp(it)&&window.spCtxIs&&window.spCtxIs(it.eid),cur=rem||st().cur===(it.id||it.eid)&&!!($('kmu-dock')&&$('kmu-dock').classList.contains('on')),c=coverOf(it),lk=it.kind==='likes',nm=it.title||((KIND[it.kind]||'Lien')+' '+SVC[it.svc].n),n=(it.svc==='spotify'&&listOf(it)||[]).length;
  return `<div class="k209-r${cur?' on':''}" data-id="${esc(it.id||it.eid)}" data-def="${mine?'':'1'}" data-e="${esc(it.eid)}">
    <button type="button" class="k209-go" data-k="play" aria-label="${cur?'En cours':'Écouter'} ${esc(nm)}"><span class="k209-cv${lk?' lk':''}">${lk?'<span class="ms f">favorite</span>':c?`<img src="${esc(c)}" alt="" loading="lazy">`:logo(it.svc,24)}<i class="k209-pl"><span class="ms f">${cur?'graphic_eq':'play_arrow'}</span></i></span>
    <span class="k209-tx"><b translate="no">${esc(nm)}</b><small>${logo(it.svc,13)}<span>${cur?'En cours · ':''}${esc(lk?'Ta sélection':KIND[it.kind]||SVC[it.svc].n)}${n?' · '+n+(n>1?' titres':' titre'):''}</span></small></span></button>
    ${cur?'<button type="button" class="k209-m" data-k="stop" title="Arrêter la musique" aria-label="Arrêter la musique"><span class="ms">stop_circle</span></button>':''}${lk?'<button type="button" class="k209-m k209-h" data-k="send" title="Copier tous les titres pour les coller dans une playlist Spotify" aria-label="Copier tous les titres"><span class="ms">ios_share</span></button><button type="button" class="k209-m k209-h" data-k="dellk" title="Supprimer « Mes titres aimés »" aria-label="Supprimer « Mes titres aimés »"><span class="ms">delete</span></button>':`${mine?`<button type="button" class="k209-m k209-h" data-k="ren" title="Renommer" aria-label="Renommer"><span class="ms">edit</span></button><button type="button" class="k209-m k209-h" data-k="del" title="Retirer de la liste" aria-label="Retirer de la liste"><span class="ms">delete</span></button>`:''}${it.svc==='spotify'&&/^(playlist|album)$/.test(it.kind)&&n&&!(window.spGetState&&window.spGetState().on)?'<button type="button" class="k209-m k209-h" data-k="maj" title="Mettre la liste des titres à jour" aria-label="Mettre la liste des titres à jour"><span class="ms">sync</span></button>':''}<button type="button" class="k209-m k209-st${it.fav?' on':''}" data-k="fav" title="${it.fav?'Enlever des favoris':'Mettre en favori'}" aria-label="${it.fav?'Enlever des favoris':'Mettre en favori'}" aria-pressed="${!!it.fav}"><span class="ms">star</span></button>`}
  </div>`;
}
let IDEAS=null;
function panelHTML(){
  const s=st(),F=s.list.filter(x=>x.fav).sort((a,b)=>b.fav-a.fav),M=s.list.filter(x=>!x.fav),I=DEF.filter(d=>!s.list.some(x=>x.eid===d.eid)),lk=s.nolk?0:likes().length;let g=null;try{g=typeof window.spGetState==='function'?window.spGetState():null;}catch(e){}
  const sec=(t,n)=>`<h3 class="k209-s">${t}${n?`<em>${n}</em>`:''}</h3>`,open=IDEAS==null?s.list.length<3:IDEAS;
  return `<div class="k209-hd"><b>Ta musique</b><button type="button" class="k209-m" data-k="close" aria-label="Fermer"><span class="ms">close</span></button></div>
    <form class="kmu-add" data-k="add"><span class="ms">link</span><input id="kmu-in" type="text" inputmode="url" placeholder="Colle le lien d’une playlist" aria-label="Lien d’une playlist" autocomplete="off" spellcheck="false"><button type="submit" class="btn btn-p btn-sm">Ajouter</button></form>
    <p class="k209-sv">${Object.keys(SVC).map(k=>`<span>${logo(k,14)}${SVC[k].n}</span>`).join('')}</p>
    <div class="kmu-msg" id="kmu-msg" hidden></div>
    ${F.length||lk?sec('Favoris',F.length+(lk?1:0))+(lk?rowHTML({svc:'spotify',kind:'likes',eid:'likes',title:'Mes titres aimés'},false):'')+F.map(x=>rowHTML(x,true)).join(''):''}
    ${sec('Mes playlists',M.length)}${M.length?M.map(x=>rowHTML(x,true)).join(''):`<p class="k209-e">${F.length?'Toutes tes playlists sont dans tes favoris.':'Colle un lien au-dessus, ou choisis une idée ci-dessous.'}</p>`}
    ${I.length?`<details class="k209-i"${open?' open':''}><summary><h3 class="k209-s">Idées pour réviser<em>${I.length}</em></h3><span class="ms">expand_more</span></summary>${I.map(x=>rowHTML(x,false)).join('')}</details>`:''}
    ${g&&g.on?'':`<p class="k209-n">Sans compte connecté dans ce navigateur, Spotify et Apple Music ne jouent que 30 secondes par titre. ${g?'<button type="button" data-k="spot">Relier mon Spotify</button>':''}</p>`}`;
}
function covers(){if(!PANEL)return;const s=st();[{svc:'spotify',kind:'likes',eid:'likes'}].concat(s.list,DEF).forEach(it=>{if(it.kind!=='likes')askCover(it,u=>{document.querySelectorAll('#kmu-panel .k209-r').forEach(r=>{if(r.dataset.e!==it.eid)return;const c=r.querySelector('.k209-cv'),v=c.querySelector('svg,img');if(v){const i=document.createElement('img');i.src=u;i.alt='';v.replaceWith(i);}});});});}
function msg(t,err){const m=$('kmu-msg');if(!m)return;m.hidden=!t;m.textContent=t||'';m.classList.toggle('err',!!err);}
function renderP(){if(PANEL){const sc=PANEL.querySelector('.kmu-p').scrollTop;PANEL.querySelector('.kmu-p').innerHTML=panelHTML();covers();PANEL.querySelector('.kmu-p').scrollTop=sc;}}
function closeP(){if(!PANEL)return;const p=PANEL;PANEL=null;p.classList.remove('open');setTimeout(()=>p.remove(),180);document.removeEventListener('keydown',keyP,true);}
function keyP(e){if(e.key==='Escape'&&PANEL){e.stopPropagation();closeP();}}
async function add(raw){
  {const T=parseTracks(raw);if(T.length>1){const s=st(),it={id:'m'+Date.now().toString(36),svc:'spotify',kind:'liste',eid:'liste/'+Date.now().toString(36),title:'Ma sélection ('+T.length+' titres)',url:''};setList(it.eid,T);s.list.unshift(it);save(s);closeP();setTimeout(()=>start(it),60);return;}}
  const r=parse(raw);
  if(!r){msg('Je ne reconnais pas ce lien. Colle un lien Spotify, Apple Music, Deezer, YouTube ou SoundCloud.',true);return;}
  if(r.err){msg(r.err,true);return;}
  const s=st();let it=s.list.find(x=>x.svc===r.svc&&x.eid===r.eid);
  if(!it){it=Object.assign({id:'m'+Date.now().toString(36),title:''},r);s.list.unshift(it);if(s.list.length>40)s.list.length=40;save(s);}
  msg('');const inp=$('kmu-in');if(inp)inp.value='';
  closeP();setTimeout(()=>start(it),60);
  if(!it.title){const t=await fetchTitle(it);if(t){const s2=st(),x=s2.list.find(y=>y.id===it.id);if(x){x.title=t;save(s2);renderP();const dt=document.querySelector('#kmu-dock .kmu-dt');if(dt&&st().cur===x.id)dt.textContent=t;}}}
}
window.kcMusicOpen=function(ev){
  if(PANEL){closeP();return;}ytPre();
  const p=document.createElement('div');p.className='kmu-pbg';p.id='kmu-panel';
  p.innerHTML='<div class="kmu-p" role="dialog" aria-label="Musique"></div>';
  document.body.appendChild(p);PANEL=p;renderP();
  p.addEventListener('toggle',e=>{if(e.target.classList.contains('k209-i'))IDEAS=e.target.open;},true);
  const btn=(document.body.dataset.screen==='quiz'&&$('kq-mus-btn'))||anchorEl(),box=p.querySelector('.kmu-p');
  if(btn&&btn.getBoundingClientRect().width&&innerWidth>640){const r=btn.getBoundingClientRect();box.style.top=Math.round(r.bottom+8)+'px';box.style.left=Math.round(Math.max(12,Math.min(innerWidth-452,r.left+r.width/2-220)))+'px';}
  else p.classList.add('center');
  requestAnimationFrame(()=>p.classList.add('open'));
  document.addEventListener('keydown',keyP,true);
  p.addEventListener('mousedown',e=>{if(e.target===p)closeP();});
  p.addEventListener('submit',e=>{e.preventDefault();add($('kmu-in').value);});
  p.addEventListener('paste',e=>{if(e.target.id!=='kmu-in')return;setTimeout(()=>{const v=$('kmu-in').value;if(parseTracks(v).length>1||(parse(v)&&!parse(v).err))add(v);},30);});
  p.addEventListener('click',e=>{
    const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
    if(k==='close'){closeP();return;}
    if(k==='spot'){closeP();if(typeof window.spotifyLogin==='function')window.spotifyLogin();return;}
    if(k==='stop'){const rw=b.closest('.k209-r');if(rw&&window.spCtxIs&&window.spCtxIs(rw.dataset.e)){window.spotifyPlayPause();setTimeout(renderP,60);return;}stop();renderP();return;}
    if(k==='send'){const u=likes().map(x=>'https://open.spotify.com/track/'+x.id.slice(3)).join('\n');navigator.clipboard.writeText(u).then(()=>notify('Copié. Dans l’appli Spotify, ouvre une playlist et colle (Ctrl ou Cmd + V)','ok')).catch(()=>notify('Copie refusée par le navigateur','err'));return;}
    /* v224 : supprimer « Mes titres aimés » (la liste du site ; le compte Spotify n'est pas touché). nolk = avec un compte relié, elle ne revient pas au prochain J'aime */
    if(k==='dellk'){kcConfirm('Supprimer « Mes titres aimés » ? La liste disparaît du site. Dans ton compte Spotify, rien ne change.',{ok:'Supprimer',danger:true}).then(y=>{if(!y)return;const s2=st();s2.nolk=1;save(s2);wj('kp_music_l',[]);if(CT.it&&CT.it.kind==='likes')stop();renderP();syncUI();notify('« Mes titres aimés » supprimé','ok');});return;}
    const row=b.closest('.k209-r');if(!row)return;
    const id=row.dataset.id,def=row.dataset.def==='1',s=st();
    const it=id==='likes'?{svc:'spotify',kind:'likes',eid:'likes',title:'Mes titres aimés',url:''}:def?DEF.find(x=>x.eid===id):s.list.find(x=>x.id===id);if(!it)return;
    if(k==='play'){closeP();setTimeout(()=>start(it),60);}
    else if(k==='maj'){closeP();if(!CT.it||CT.it.eid!==it.eid)play(it,false);SQ.edit=true;setTimeout(()=>window.kcMusicShow(),80);}
    else if(k==='fav'){let x=s.list.find(y=>y.eid===it.eid);if(!x){x=Object.assign({id:'m'+Date.now().toString(36)},it);if(s.cur===it.eid)s.cur=x.id;s.list.unshift(x);}if(x.fav)delete x.fav;else x.fav=Date.now();save(s);renderP();}
    else if(k==='del'){s.list=s.list.filter(x=>x.id!==id);save(s);if(s.cur===id)stop();renderP();}
    else if(k==='ren'){(typeof kcPrompt==='function'?kcPrompt('Nom de la playlist',it.title||'',{icon:'edit'}):Promise.resolve(null)).then(v=>{if(v==null)return;const s2=st(),x=s2.list.find(y=>y.id===id);if(x){x.title=String(v).trim().slice(0,90);save(s2);renderP();}});}
  });
  setTimeout(()=>{const i=$('kmu-in');if(i&&matchMedia('(pointer:fine)').matches)i.focus();},60);
};
window.kcMusicParse=parse;
/* v220 : mes playlists comme boutons du lecteur (kc-lecteur-raccourcis.js) */
window.kcMusicLists=()=>st().list.map(x=>({id:x.id,title:x.title||((KIND[x.kind]||'Lien')+' '+SVC[x.svc].n)}));
window.kcMusicPlayId=id=>{const it=st().list.find(x=>x.id===id);if(it)start(it);};
/* v115 : en revenant sur le site, la dernière vidéo YouTube écoutée revient (repliée, en pause) à l'endroit exact où on l'avait laissée ;
   il suffit d'appuyer sur lecture. (Fermer le lecteur avec ✕ = on oublie.) */
setTimeout(function back(){try{
  const s=st();if(!s.at||CT.it)return;const key=s.at.key;
  if(!$('sp-topbar')){if((back.n=(back.n||0)+1)<20)setTimeout(back,500);return;}
  const it=s.list.find(x=>keyOf(x)===key)||DEF.find(x=>keyOf(x)===key);if(!it||it.svc!=='youtube')return;
  play(it,false);setMin(true);
}catch(e){console.warn('[musique] reprise',e);}},1200);
})();
