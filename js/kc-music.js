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
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}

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
function embed(it,dark){
  if(it.kind==='likes'||it.kind==='liste')return {src:'',h:152,allow:'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'};
  if(it.svc==='spotify')return {src:`https://open.spotify.com/embed/${it.eid}?utm_source=generator${dark?'&theme=0':''}`,h:it.kind==='track'||it.kind==='episode'?152:352,allow:'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'};
  if(it.svc==='apple')return {src:'https://embed.music.apple.com/'+it.eid,h:it.kind==='song'?175:450,allow:'autoplay *; encrypted-media *; fullscreen *; clipboard-write',sandbox:'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation'};
  if(it.svc==='deezer')return {src:`https://widget.deezer.com/widget/${dark?'dark':'light'}/${it.eid}`,h:it.kind==='track'?150:300,allow:'encrypted-media; clipboard-write'};
  if(it.svc==='youtube'){let v=(it.eid.match(/v:([^|]+)/)||[])[1];if(v==='jfKfPfyJRdk')v='rFZHOHl-L8A';   /* le direct de Lofi Girl a changé d'adresse en août 2026 : les anciens favoris marchent encore */
    const l=(it.eid.match(/l:(.+)$/)||[])[1];
    const q='?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&controls=0&fs=0'+(l?'&list='+encodeURIComponent(l):'');
    return {src:'https://www.youtube.com/embed/'+(v?encodeURIComponent(v):'videoseries')+q,h:200,allow:'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen',yt:true};}
  if(it.svc==='soundcloud')return {src:'https://w.soundcloud.com/player/?url='+encodeURIComponent(it.eid)+'&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&show_user=true&visual='+(it.kind==='set'?'true':'false'),h:it.kind==='set'?300:166,allow:'autoplay'};
  return null;
}
const logo=(svc,sz)=>{const S=SVC[svc];return S?`<svg viewBox="0 0 24 24" width="${sz||18}" height="${sz||18}" fill="${S.c}" aria-hidden="true">${S.ic}</svg>`:'';};
/* titre : demande au service quand c'est possible (oEmbed), sinon « Playlist Spotify »… */
async function fetchTitle(it){
  const o={spotify:'https://open.spotify.com/oembed?url=',youtube:'https://www.youtube.com/oembed?format=json&url=',soundcloud:'https://soundcloud.com/oembed?format=json&url='}[it.svc];
  if(!o)return null;
  try{const ctl=new AbortController();setTimeout(()=>ctl.abort(),5000);
    const r=await fetch(o+encodeURIComponent(it.url),{signal:ctl.signal});if(!r.ok)return null;const j=await r.json();return j&&j.title?String(j.title).slice(0,90):null;}catch(e){return null;}
}

/* ───────── Dock du lecteur ─────────
   v86 (25 nov. 2026) : le lecteur se range dans la barre du haut, à côté de Spotify (#kmu-pill : logo, titre, lecture/pause,
   flèche) ; la flèche déroule le lecteur juste en dessous (comme le panneau Spotify). Pendant un QCM (barre du haut cachée),
   il se déroule sous le bouton Musique de l'en-tête du quiz. Spotify : API « IFrame » officielle → lecture/pause et barre de
   progression qu'on peut faire glisser (seek) ; YouTube : même chose par postMessage (enablejsapi) + suivant / précédent.
   Raccourcis clavier (kc-shortcuts.js) : kcMusicCanCtl() / kcMusicCtl('play'|'next'|'prev'|'fwd'|'back'). */
function dark(){return document.body.classList.contains('dark');}
const CT={kind:null,ctl:null,yt:null,paused:true,pos:0,dur:0,drag:false,it:null,ytTimer:0};
const fmtT=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,z=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+z:m+':'+z;};   /* v136 : 1:03:42 au lieu de 63:42 */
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
      <span class="kmu-btns"><button type="button" data-m="sh" class="k207-o k207-sh" title="Aléatoire"><span class="ms">shuffle</span></button><button type="button" data-m="prev" title="Précédent" class="kmu-yt"><span class="ms">skip_previous</span></button>
      <button type="button" data-m="pp" class="kmu-ppb" title="Lecture / pause"><span class="ms f">play_arrow</span></button>
      <button type="button" data-m="next" title="Suivant" class="kmu-yt"><span class="ms">skip_next</span></button><button type="button" data-m="rp" class="k207-o k207-rp" title="Répéter"><span class="ms">repeat</span></button></span>
      <span class="kmu-tc">0:00</span>
      <input type="range" class="kmu-seek" min="0" max="1000" value="0" step="1" aria-label="Position dans le morceau">
      <span class="kmu-td">0:00</span>
      <button type="button" data-m="vol" title="Volume" class="kmu-yt kmu-volb" aria-expanded="false"><span class="ms">volume_up</span></button>
    </div>
    <div class="kmu-vol" hidden>
      <button type="button" data-m="mute" title="Couper / remettre le son"><span class="ms">volume_up</span></button>
      <input type="range" class="kmu-vr" min="0" max="100" value="80" step="1" aria-label="Volume de la musique">
      <span class="kmu-vp">80 %</span>
    </div>`;
  d.addEventListener('click',e=>{const b=e.target.closest('[data-m]');
    if(!b)return;
    e.stopPropagation();const a=b.dataset.m;
    if(a==='min')setMin(true);else if(a==='stop')stop();else if(a==='list'){setMin(true);window.kcMusicOpen();}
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
  document.addEventListener('pointerdown',e=>{const dd=$('kmu-dock');if(!dd||dd.classList.contains('min')||!dd.classList.contains('on'))return;
    if(dd.contains(e.target)||e.target.closest('#kmu-pill,#kq-mus-btn,#kmu-panel,.kmu-pbg,#kc-dlg'))return;setMin(true);},true);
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
    <button type="button" class="kmu-pl-b" data-p="open" title="Afficher le lecteur"><span class="ms kmu-pl-chev">expand_more</span></button>`;
  p.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;e.stopPropagation();
    if(b.dataset.p==='pp')ctl('play');else if(b.dataset.p==='next')ctl('next');else{const d=$('kmu-dock');setMin(!(d&&d.classList.contains('min'))?true:false);}});
  sp.after(p);return p;
}
function anchorEl(){
  const q=$('kq-mus-btn');
  if(document.body.dataset.screen==='quiz'&&q&&q.getBoundingClientRect().width)return q;
  const p=$('kmu-pill');if(p&&p.getBoundingClientRect().width)return p;
  const b=$('kc-mus-btn');if(b&&b.getBoundingClientRect().width)return b;
  return null;
}
function place(){
  const d=$('kmu-dock');if(!d||!d.classList.contains('on'))return;
  if(innerWidth<=640){d.style.top='';d.style.left='8px';d.style.right='8px';d.style.bottom='76px';return;}
  const a=anchorEl();d.style.bottom='';
  const w=d.offsetWidth||380;
  if(a){const r=a.getBoundingClientRect();d.style.top=Math.round(r.bottom+8)+'px';d.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)))+'px';d.style.right='auto';}
  else{d.style.top='70px';d.style.right='16px';d.style.left='auto';}
}
addEventListener('resize',place);
function setMin(v){const d=$('kmu-dock');if(!d)return;
  if(!v)place();
  d.classList.toggle('min',v);const s=st();s.min=v;save(s);
  const ch=document.querySelector('#kmu-pill .kmu-pl-chev');if(ch)ch.textContent=v?'expand_more':'expand_less';
  const pp=$('kmu-pill');if(pp)pp.classList.toggle('open',!v);
  const qb=$('kq-mus-btn');if(qb)qb.classList.toggle('open',!v);
  if(!v)requestAnimationFrame(place);}
function syncUI(){
  syncBtn();
  const on=!!($('kmu-dock')&&$('kmu-dock').classList.contains('on'));
  const p=on?pill():$('kmu-pill');
  document.body.classList.toggle('kmu-on',on);
  if(p&&CT.it){const it=CT.it;p.querySelector('.kmu-pl-ic').innerHTML=logo(it.svc,16);
    p.querySelector('.kmu-pl-tx b').textContent=CT.vt?CT.vt:it.title||((KIND[it.kind]||'')+' '+SVC[it.svc].n);
    p.querySelector('.kmu-pl-tx small').textContent=CT.vt&&it.title?it.title:SVC[it.svc].n;{const n=p.querySelector('.k207-pn');if(n)n.hidden=!(CT.yt||SQ.on);}}
  /* pastille « musique » de la barre du haut (spotify.js, lecteur du site) : titre tout de suite */
  {const sp=$('sp-player');if(sp&&sp.classList.contains('sp-site')&&(CT.yt||CT.ctl)&&CT.vt){const t=$('sp-track'),a=$('sp-artist');if(t&&t.textContent!==CT.vt)t.textContent=CT.vt;if(a&&CT.it){const x=SVC[CT.it.svc].n+' · '+(CT.it.title||'clique pour changer');if(a.textContent!==x)a.textContent=x;}}}
  {const d=$('kmu-dock'),dt=d&&d.querySelector('.kmu-dt');if(dt&&CT.vt&&dt.textContent!==CT.vt)dt.textContent=CT.vt;
    /* v136 : 2e ligne = nom de la playlist · place du morceau ; vue vidéo / compacte */
    const ds=d&&d.querySelector('.kmu-ds');if(ds&&CT.it){const it=CT.it,L=CT.pl,i=CT.pidx;
      const x=SQ.on?[it.title||'Spotify',`${SQ.k+1} / ${SQ.ids.length}`].join(' · '):CT.ctl&&CT.vt&&it.title&&it.title!==CT.vt?it.title:CT.yt?[CT.vt&&it.title&&it.title!==CT.vt?it.title:'YouTube',Array.isArray(L)&&L.length>1&&typeof i==='number'?`${i+1} / ${L.length}`:''].filter(Boolean).join(' · '):(SVC[it.svc]||{}).n||'';
      if(ds.textContent!==x)ds.textContent=x;}
    if(d){const c=!!(CT.yt&&st().ytc);d.classList.toggle('ytc',c);const vb=d.querySelector('.kmu-viewb');if(vb){vb.querySelector('.ms').textContent=c?'smart_display':'compress';vb.title=c?'Afficher la vidéo en grand':'Lecteur compact (la vidéo devient une vignette)';}}}
  const can=!!(CT.ctl||CT.yt);
  {const d=$('kmu-dock'),id=curId();if(d){const l=d.querySelector('.k207-lk');l.hidden=!id;const on=!!id&&liked(id);l.classList.toggle('on',on);l.title=on?'Enlever de mes titres aimés':'J’aime';d.querySelector('.k207-sh').classList.toggle('on',SQ.sh);const r=d.querySelector('.k207-rp');r.classList.toggle('on',SQ.rp>0);r.querySelector('.ms').textContent=SQ.rp===2?'repeat_one':'repeat';r.title=['Répéter','Répéter la playlist','Répéter ce titre'][SQ.rp];}}
  document.querySelectorAll('.kmu-pl-pp,.kmu-ppb').forEach(b=>{b.hidden=!can;b.querySelector('.ms').textContent=CT.paused?'play_arrow':'pause';});
  if(p)p.classList.toggle('playing',can&&!CT.paused);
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
function ytCmd(func,args){try{CT.yt&&CT.yt.contentWindow.postMessage(JSON.stringify({event:'command',func,args:args||[]}),'*');}catch(e){}}
window.addEventListener('message',e=>{
  if(!CT.yt||!/youtube(-nocookie)?\.com$/.test((()=>{try{return new URL(e.origin).hostname;}catch(_){return '';}})()))return;
  let m;try{m=typeof e.data==='string'?JSON.parse(e.data):e.data;}catch(_){return;}
  if(!m)return;
  const i=m.info||{};
  if(m.event==='onReady'){ytCmd('addEventListener',['onStateChange']);ytCmd('addEventListener',['onError']);applyVol();}
  /* volume changé dans le lecteur YouTube lui-même → on suit */
  if(typeof i.volume==='number'&&!CT.volLock){const s=st();if(s.vol!==Math.round(i.volume)||!!s.muted!==!!i.muted){s.vol=Math.round(i.volume);s.muted=!!i.muted;save(s);volUI();}}
  if(typeof i.currentTime==='number'){CT.raw=i.currentTime;if(!(CT.resume&&i.currentTime<CT.resume-3))CT.pos=i.currentTime;}
  if(i.videoData&&i.videoData.video_id)CT.vid=i.videoData.video_id;
  /* v133 : vrai titre du morceau (avant : nom de la playlist) + titres suivant / précédent préparés à l'avance */
  if(i.videoData&&i.videoData.title){CT.vt=String(i.videoData.title);CT.va=String(i.videoData.author||'');if(CT.vid)TT.set(CT.vid,CT.vt);CT.wait=0;}
  if(Array.isArray(i.playlist))CT.pl=i.playlist;
  if(typeof i.playlistIndex==='number'){CT.pidx=i.playlistIndex;preTitles();}
  if(typeof i.duration==='number'&&i.duration>0)CT.dur=i.duration;
  const ps=typeof i.playerState==='number'?i.playerState:(m.event==='onStateChange'?m.info:null);
  if(typeof ps==='number'){CT.ps=ps;CT.paused=ps!==1&&ps!==3;if(ps===1){clearTimeout(CT.wT);ytHelp(false);}}
  if(m.event==='onError'){clearTimeout(CT.wT);CT.paused=true;ytHelp(true,+m.info===100);}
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
function ctl(a){
  if(CT.ctl){
    if(a==='play'){CT.ctl.togglePlay();SQ.want=null;return CT.paused;}
    if(SQ.on){if(a==='next'||a==='prev'){sqNext(a==='next'?1:-1);return true;}if(a==='shuffle'){SQ.sh=!SQ.sh;mix(true);sqRows();syncUI();return SQ.sh;}if(a==='repeat'){SQ.rp=(SQ.rp+1)%3;syncUI();return true;}}
    else if((a==='next'||a==='prev')&&CT.it&&/^(playlist|album|artist)$/.test(CT.it.kind)){setMin(false);const b=document.querySelector('#kmu-dock .k207-full');if(b){b.classList.remove('hey');void b.offsetWidth;b.classList.add('hey');}return 'liste';}
    if(a==='fwd'||a==='next'){seek(CT.pos+(a==='next'?30:10));return true;}
    if(a==='back'||a==='prev'){seek(Math.max(0,CT.pos-(a==='prev'?30:10)));return true;}
    return false;
  }
  if(CT.yt){
    if(a==='play'){const was=CT.paused;ytCmd(was?'playVideo':'pauseVideo');CT.paused=!was;if(was)ytWatch();else clearTimeout(CT.wT);syncUI();return was;}
    if(a==='next'||a==='prev'){ytCmd(a==='next'?'nextVideo':'previousVideo');guess(a==='next'?1:-1);return true;}
    if(a==='fwd'){seek(CT.pos+10);return true;}if(a==='back'){seek(CT.pos-10);return true;}
  }
  return false;
}
function seek(sec){
  sec=Math.max(0,Math.min(CT.dur||sec,sec));CT.pos=sec;
  if(CT.ctl)try{CT.ctl.seek(sec);}catch(e){}
  if(CT.yt)ytCmd('seekTo',[sec,true]);
  syncUI();
}
window.kcMusicCanCtl=()=>!!(CT.ctl||CT.yt);
window.kcMusicCtl=ctl;
window.kcMusicDock=function(){const d=$('kmu-dock');if(d&&d.classList.contains('on'))setMin(!d.classList.contains('min'));else window.kcMusicOpen();};
window.kcMusicState=()=>{const id=curId(),m=id&&TM.get(id);return {on:!!($('kmu-dock')&&$('kmu-dock').classList.contains('on')),it:CT.it,paused:CT.paused,can:!!(CT.ctl||CT.yt),vt:CT.yt||CT.ctl?CT.vt||'':'',id,cover:m&&m.c||'',liked:!!id&&liked(id),svc:CT.it?SVC[CT.it.svc].n:'',n:SQ.on?SQ.k+1+' / '+SQ.ids.length:''};};
window.kcMusicLike=likeSet;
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
const liked=id=>likes().some(x=>x.id==='sp:'+id);
function listOf(it){if(it.kind==='likes')return likes().map(x=>x.id.slice(3));const p=rj('kp_music_pl',{})[it.eid];return p&&Array.isArray(p.ids)&&p.ids.length?p.ids:null;}
function setList(eid,ids){const p=rj('kp_music_pl',{});p[eid]={ids:ids.slice(0,5000),at:Date.now()};const K=Object.keys(p);if(K.length>30)K.sort((a,b)=>p[a].at-p[b].at).slice(0,K.length-30).forEach(k=>delete p[k]);wj('kp_music_pl',p);}
const curId=()=>SQ.on?SQ.ids[SQ.ord[SQ.k]]||null:(CT.uri||'').startsWith('spotify:track:')?CT.uri.slice(14):null;
function mix(keep){const n=SQ.ids.length,c=SQ.ord[SQ.k]||0;SQ.ord=Array.from({length:n},(_,i)=>i);if(SQ.sh){for(let i=n-1;i>0;i--){const j=Math.random()*(i+1)|0;[SQ.ord[i],SQ.ord[j]]=[SQ.ord[j],SQ.ord[i]];}if(keep){const j=SQ.ord.indexOf(c);[SQ.ord[0],SQ.ord[j]]=[SQ.ord[j],SQ.ord[0]];}SQ.k=0;}else SQ.k=keep?c:0;}
function sqTitle(){const id=curId();if(!id)return;const c=TM.get(id);CT.vt=c&&c.t||'';if(!CT.vt)meta(id,true).then(m=>{if(m&&curId()===id){CT.vt=m.t;syncUI();sqMark();}});}
function sqLoad(k,go){const n=SQ.ord.length;if(!n)return;SQ.k=(k+n)%n;SQ.lp=null;SQ.t0=Date.now();CT.pos=0;CT.dur=0;CT.paused=!go;const id=curId();sqTitle();
  {const s=st();s.sq={e:CT.it&&CT.it.eid,id};save(s);}
  try{CT.ctl.loadUri('spotify:track:'+id);if(go){CT.ctl.play();[500,1300,2600].forEach(ms=>setTimeout(()=>{if(curId()===id&&CT.ctl&&SQ.want===id&&CT.paused)try{CT.ctl.play();}catch(e){}},ms));}}catch(e){}
  SQ.want=go?id:null;for(let j=1;j<4;j++){const q=SQ.ids[SQ.ord[(SQ.k+j)%n]];if(q)meta(q);}
  syncUI();sqMark(true);}
function sqNext(d,auto){const n=SQ.ord.length;if(auto&&SQ.rp===2)return sqLoad(SQ.k,true);if(d<0&&CT.pos>4){seek(0);return;}
  if(d>0&&SQ.k+1>=n){if(auto&&!SQ.rp){CT.paused=true;SQ.want=null;syncUI();return;}if(SQ.sh)mix();return sqLoad(0,true);}sqLoad(SQ.k+d,true);}
/* une nouvelle du lecteur officiel : titre en cours, fin du morceau */
function sqUpd(x){if(x.playingURI)CT.uri=x.playingURI;const pos=(x.position||0)/1000,dur=(x.duration||0)/1000,id=curId();
  if(SQ.on&&x.playingURI&&x.playingURI!=='spotify:track:'+id&&Date.now()-SQ.t0<4000)return true;   /* encore une nouvelle du morceau d'avant */
  if(SQ.on){const L=SQ.lp;if(!x.isPaused&&pos>.2)SQ.want=null;
    if(L&&!L.p&&L.id===id&&L.dur>5&&L.pos>L.dur-3.2&&x.isPaused&&(pos<.6||pos>=L.dur-1.2)&&Date.now()-SQ.t0>2500){SQ.lp=null;sqNext(1,true);return true;}
    SQ.lp={id,pos,dur,p:!!x.isPaused,at:Date.now()};}
  else if(id&&id!==SQ.sh1){SQ.sh1=id;sqTitle();}
  if(dur>0&&dur<31&&!x.isPaused&&!SQ.prev){SQ.prev=1;const h=$('k207-xt');if(h)h.hidden=false;}
  return false;}
/* certains morceaux (extraits) finissent sans prévenir : plus de nouvelles alors qu'on était à la dernière seconde → suivant */
setInterval(()=>{const L=SQ.lp;if(SQ.on&&CT.ctl&&L&&!L.p&&!CT.paused&&L.dur>5&&L.pos>L.dur-1.7&&Date.now()-L.at>1500&&L.id===curId()){SQ.lp=null;sqNext(1,true);}},600);
function likeSet(want){const id=curId();if(!id)return 'none';const l=likes(),i=l.findIndex(x=>x.id==='sp:'+id),has=i>=0;if(want==null)want=!has;if(has===want)return 'deja';
  if(want)l.unshift({id:'sp:'+id,t:(TM.get(id)||{}).t||'',at:Date.now()});else l.splice(i,1);wj('kp_music_l',l);try{if(window.spLikeId)window.spLikeId(id,want);}catch(e){}syncUI();sqMark();return want?'ok':'enl';}
/* ── le bas du lecteur : À suivre, ou « playlist entière » ── */
function sqBox(){const d=dock();let b=d.querySelector('.k207-sq');if(!b){b=document.createElement('div');b.className='k207-sq';d.appendChild(b);
    b.addEventListener('click',e=>{const t=e.target.closest('[data-q]');if(!t)return;e.stopPropagation();const q=t.dataset.q;
      if(q==='row')sqLoad(+t.dataset.k,true);else if(q==='open'){const f=b.querySelector('.k207-how');f.hidden=!f.hidden;requestAnimationFrame(place);const ta=b.querySelector('textarea');if(ta&&!f.hidden)ta.focus();}
      else if(q==='paste'){(navigator.clipboard&&navigator.clipboard.readText?navigator.clipboard.readText():Promise.reject()).then(sqPaste).catch(()=>{const ta=b.querySelector('textarea');if(ta)ta.focus();notify('Clique dans la case puis colle (Ctrl ou Cmd + V)','ok');});}
      else if(q==='login'){loginPop('https://accounts.spotify.com/login?continue='+encodeURIComponent('https://open.spotify.com/'),()=>{const h=$('k207-xt');if(h)h.hidden=true;SQ.prev=0;const it=CT.it,s=st();if(it){play(it,false);}});}
      else if(q==='edit'){SQ.on=false;const it=CT.it;SQ.edit=true;sqDraw();b.querySelector('.k207-how').hidden=false;SQ.on=true;SQ.edit=false;requestAnimationFrame(place);}
      else if(q==='send'){const u=likes().map(x=>'https://open.spotify.com/track/'+x.id.slice(3)).join('\n');navigator.clipboard.writeText(u).then(()=>notify('Copié. Dans l’appli Spotify, ouvre une playlist et colle (Ctrl ou Cmd + V)','ok')).catch(()=>notify('Copie refusée par le navigateur','err'));}});
    b.addEventListener('paste',e=>{if(e.target.tagName!=='TEXTAREA')return;setTimeout(()=>sqPaste(e.target.value),20);});
    d.addEventListener('dragover',e=>{if(CT.it&&CT.it.svc==='spotify'){e.preventDefault();d.classList.add('k207-drop');}});d.addEventListener('dragleave',()=>d.classList.remove('k207-drop'));
    d.addEventListener('drop',e=>{d.classList.remove('k207-drop');if(!CT.it||CT.it.svc!=='spotify')return;e.preventDefault();sqPaste(e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain'));});}
  return b;}
function sqPaste(t){const ids=parseTracks(t);if(!ids.length){notify('Je ne vois pas de titres Spotify là-dedans : dans l’appli, sélectionne tous les titres puis copie','err');return;}
  if(ids.length===1){notify('Un seul titre copié : sélectionne-les tous (Ctrl ou Cmd + A), puis copie','err');return;}
  const it=CT.it;setList(it.eid,ids);notify(ids.length+' titres : la playlist entière est prête','ok');play(it,true);}
const HOW=()=>`<div class="k207-how" hidden><ol><li>Dans l’appli Spotify (ordinateur), ouvre ta playlist et clique sur un titre.</li><li>Fais <kbd>${/Mac/.test(navigator.platform||'')?'⌘':'Ctrl'}</kbd> <kbd>A</kbd> puis <kbd>${/Mac/.test(navigator.platform||'')?'⌘':'Ctrl'}</kbd> <kbd>C</kbd> : tous les titres sont copiés.</li><li>Reviens ici et colle.</li></ol><div class="k207-pr"><textarea rows="1" placeholder="Colle ici…" spellcheck="false" aria-label="Titres copiés"></textarea><button type="button" class="btn btn-p btn-sm" data-q="paste">Coller</button></div></div>`;
let sqIO=null;
function sqDraw(){const b=sqBox(),it=CT.it;if(!it||it.svc!=='spotify'){b.innerHTML='';b.hidden=true;return;}b.hidden=false;if(sqIO){sqIO.disconnect();sqIO=null;}
  const hint=`<div class="k207-xt" id="k207-xt" ${SQ.prev===1?'':'hidden'}><span class="ms">info</span><span>Extrait de 30 s : connecte-toi à Spotify dans ce navigateur (compte gratuit) pour les titres entiers.</span><button type="button" data-q="login">Se connecter</button></div>`;
  if(!SQ.on){b.innerHTML=hint+(/^(track|episode|show)$/.test(it.kind)?'':`<button type="button" class="k207-full" data-q="open"><span class="ms">playlist_add_check</span><span><b>Playlist entière</b><small>Plus de 100 titres, suivant, aléatoire, à suivre</small></span><span class="ms">expand_more</span></button>`+HOW());return;}
  b.innerHTML=hint+`<div class="k207-qh"><b>À suivre</b><span>${SQ.ids.length} titres</span>${it.kind==='likes'?'<button type="button" data-q="send" title="Copier tous les titres pour les coller dans une playlist Spotify"><span class="ms">ios_share</span></button>':'<button type="button" data-q="edit" title="Mettre la liste à jour"><span class="ms">sync</span></button>'}</div>${it.kind==='likes'?'':HOW()}<div class="k207-ql" translate="no"></div>`;
  sqRows();}
function sqRows(){const l=$('kmu-dock').querySelector('.k207-ql');if(!l)return;
  l.innerHTML=SQ.ord.map((i,k)=>{const id=SQ.ids[i],m=TM.get(id)||{};return `<button type="button" class="k207-qr" data-q="row" data-k="${k}" data-i="${id}"><span class="k207-qn">${k+1}</span><span class="k207-qc">${m.c?`<img src="${esc(m.c)}" alt="" loading="lazy">`:'<span class="ms">music_note</span>'}</span><span class="k207-qt"><b>${esc(m.t||'')||'<i></i>'}</b>${m.a?`<small>${esc(m.a)}</small>`:''}</span><span class="ms k207-qg">play_arrow</span></button>`;}).join('');
  sqIO=new IntersectionObserver(E=>{for(const e of E){if(!e.isIntersecting)continue;const r=e.target,id=r.dataset.i;sqIO&&sqIO.unobserve(r);const c=TM.get(id);if(c&&c.t&&r.querySelector('b').textContent)continue;meta(id).then(m=>{if(!m||!r.isConnected)return;r.querySelector('b').textContent=m.t;if(m.c)r.querySelector('.k207-qc').innerHTML=`<img src="${esc(m.c)}" alt="">`;});}},{root:l,rootMargin:'160px'});
  l.querySelectorAll('.k207-qr').forEach(r=>sqIO.observe(r));sqMark(true);}
function sqMark(sc){const l=$('kmu-dock')&&$('kmu-dock').querySelector('.k207-ql');if(!l)return;const o=l.querySelector('.on'),r=l.children[SQ.k];if(o&&o!==r)o.classList.remove('on');if(r){r.classList.add('on');if(sc)l.scrollTop=Math.max(0,r.offsetTop-l.offsetTop-8);}}
/* fenêtre de connexion : quand on revient sur le site, on recharge le lecteur */
function loginPop(u,then){let w=null;try{w=window.open(u,'kcLogin','width=520,height=720');}catch(e){}if(!w){notify('Ton navigateur a bloqué la fenêtre : autorise-la pour ce site','err');return;}
  const t0=Date.now();let ok=false;const done=()=>{if(ok||Date.now()-t0<2500)return;ok=true;clearInterval(iv);removeEventListener('focus',done);setTimeout(then,300);},iv=setInterval(()=>{try{if(w.closed)done();}catch(e){}if(Date.now()-t0>600000){clearInterval(iv);}},700);addEventListener('focus',done);}
/* ── YouTube : « Connectez-vous pour confirmer que vous n'êtes pas un robot » ──
   Avant, le lecteur venait de youtube-nocookie.com : cette adresse ne lit jamais la connexion YouTube du navigateur, donc même connecté dans
   un autre onglet on restait un inconnu. Maintenant : www.youtube.com. Si YouTube ne démarre pas, on propose les vraies sorties. */
function ytWatch(){clearTimeout(CT.wT);const f=CT.yt,r0=CT.raw||0;CT.wT=setTimeout(()=>{if(CT.yt!==f||CT.paused||CT.ps===1||(CT.raw||0)>r0+.5)return;CT.paused=true;ytHelp(true);syncUI();},8000);}
function ytHelp(on,gone){const d=$('kmu-dock');if(!d)return;let h=d.querySelector('.k207-yt');if(!on){if(h)h.remove();return;}if(h)return;
  h=document.createElement('div');h.className='k207-yt';h.innerHTML=gone?`<b>Cette vidéo n’est plus disponible</b><span>Passe au titre suivant ou choisis une autre playlist.</span>`:`<b>YouTube ne démarre pas ?</b><span>S’il demande de confirmer que tu n’es pas un robot, connecte-toi une fois : la musique reprend ici, au même endroit.</span><div><button type="button" class="btn btn-p btn-sm" data-y="log">Se connecter</button><button type="button" class="btn btn-g btn-sm" data-y="re">Réessayer</button><button type="button" class="btn btn-g btn-sm" data-y="open">Ouvrir dans YouTube</button></div><small>Ça revient ? Autorise les cookies de youtube.com dans ton navigateur.</small>`;
  h.addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(!b)return;e.stopPropagation();const y=b.dataset.y;
    if(y==='open'){const l=((CT.it&&CT.it.eid||'').match(/l:(.+)$/)||[])[1],v=CT.vid||((CT.it&&CT.it.eid||'').match(/v:([^|]+)/)||[])[1];window.open(v?'https://www.youtube.com/watch?v='+encodeURIComponent(v)+(l?'&list='+encodeURIComponent(l):'')+'&t='+Math.floor(CT.pos||0):'https://www.youtube.com/playlist?list='+encodeURIComponent(l||''),'_blank','noopener');return;}
    const again=()=>{const it=CT.it;if(!it)return;ytHelp(false);play(it,false);setTimeout(()=>{if(CT.it===it&&CT.yt)ctl('play');},2500);};
    if(y==='re')again();else loginPop('https://accounts.google.com/ServiceLogin?service=youtube&continue='+encodeURIComponent('https://www.youtube.com/'),again);});
  d.querySelector('.kmu-ctl').before(h);requestAnimationFrame(place);}
function play(it,fromUser){
  const e=embed(it,dark());if(!e)return;
  const d=dock(),fr=d.querySelector('.kmu-fr');
  destroyCtl();ytHelp(false);CT.it=it;CT.vt="";CT.pl=null;CT.uri='';CT.ps=null;SQ.on=false;SQ.lp=null;SQ.sh1=null;SQ.want=null;
  d.querySelector('.kmu-dl').innerHTML=logo(it.svc,16);d.querySelector('.kmu-dt').textContent=it.title||((KIND[it.kind]||'')+' '+SVC[it.svc].n);
  if(it.svc==='spotify'){const L=listOf(it),q=st().sq;if(L&&L.length){SQ.on=true;SQ.ids=L;SQ.k=0;const i=q&&q.e===it.eid?L.indexOf(q.id):-1;mix();if(i>=0)SQ.k=SQ.ord.indexOf(i);e.h=152;sqTitle();}
    else if(it.kind==='playlist'||it.kind==='album'){if(window.spListTracks)window.spListTracks(it.kind,it.eid.split('/')[1]).then(T=>{if(!T||!T.length||CT.it!==it)return;for(const t of T)TM.set(t.id,{t:t.t,a:t.a,c:t.c});tmSave();setList(it.eid,T.map(t=>t.id));if(CT.paused&&!(CT.pos>1))play(it,false);else notify('Playlist entière prête : '+T.length+' titres (rouvre-la pour l’utiliser)','ok');}).catch(()=>{});}}
  d.classList.toggle('spq',SQ.on);sqDraw();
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
        c.addListener('playback_update',ev=>{const x=ev&&ev.data||{};if(CT.ctl!==c||sqUpd(x))return;CT.paused=!!x.isPaused&&!(SQ.want&&Date.now()-SQ.t0<3000);CT.pos=(x.position||0)/1000;CT.dur=(x.duration||0)/1000;syncUI();});
        if(SQ.on&&fromUser){const id=curId();SQ.want=id;SQ.t0=Date.now();[400,1200,2600].forEach(ms=>setTimeout(()=>{if(CT.ctl===c&&SQ.want===id)try{c.play();}catch(_){}},ms));}
        const ifr=fr.querySelector('iframe');if(ifr){ifr.setAttribute('allow',e.allow);ifr.style.height=e.h+'px';}
        syncUI();
      });
    }).catch(()=>{if(!done&&CT.it===it)plain();});
    setTimeout(()=>{if(!done&&CT.it===it&&!fr.querySelector('iframe'))plain();},9500);
  }else if(e.yt){
    const sep=e.src.includes('?')?'&':'?';
    const org=/^https?:/.test(location.protocol)?'&origin='+encodeURIComponent(location.origin):'';
    const at=st().at,rs=at&&at.key===keyOf(it)&&at.t>1?at:null;let src=e.src;
    if(rs){if(rs.v){const l=(it.eid.match(/l:(.+)$/)||[])[1];src='https://www.youtube.com/embed/'+encodeURIComponent(rs.v)+'?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&controls=0&fs=0'+(l?'&list='+encodeURIComponent(l)+(rs.i!=null&&rs.i>=0?'&index='+(rs.i+1):''):'');}
      src+=(src.includes('?')?'&':'?')+'start='+rs.t;CT.pos=rs.t;CT.vid=rs.v;CT.pidx=rs.i;CT.resume=rs.t;CT.raw=null;}
    const f=plain();
    /* v137 : les gros boutons de YouTube sont cachés (controls=0) : lecture / suivant sont sous la vidéo, ici seulement un petit bouton plein écran */
    {const ov=document.createElement('div');ov.className='kmu-ov';ov.innerHTML='<button type="button" data-m="fs" title="Vidéo en plein écran"><span class="ms">fullscreen</span></button>';fr.appendChild(ov);const cl=document.createElement('div');cl.className='kmu-cl';cl.dataset.m='pp';cl.title='Pause';fr.insertBefore(cl,ov);}
    f.src=src+(src.includes('?')?'&':'?')+'enablejsapi=1'+org;CT.yt=f;CT.kind='youtube';
    f.addEventListener('load',()=>{try{f.contentWindow.postMessage(JSON.stringify({event:'listening',id:'kmu',channel:'widget'}),'*');}catch(_){}ytCmd('addEventListener',['onStateChange']);applyVol();setTimeout(applyVol,1200);});
    let tk=0;CT.ytTimer=setInterval(()=>{if(CT.yt&&!CT.paused&&!CT.drag){CT.pos+=1;syncUI();if(++tk%3===0)savePos();}},1000);
  }else plain();
  const s=st();s.cur=it.id||it.eid;save(s);
  syncUI();volUI();setMin(false);
  if(fromUser&&e.yt&&location.protocol==='file:')notify('YouTube peut refuser de jouer quand le site est ouvert depuis un fichier : utilise l’adresse en ligne du site','ok');
}
function stop(){destroyCtl();CT.it=null;{const s0=st();delete s0.at;save(s0);}const d=$('kmu-dock');if(d){d.querySelector('.kmu-fr').innerHTML='';d.classList.remove('on');d.classList.add('min');}const s=st();s.cur=null;save(s);const p=$('kmu-pill');if(p)p.remove();syncUI();syncBtn();}
function syncBtn(){const b=$('kc-mus-btn');if(b)b.classList.toggle('kmu-live',!!($('kmu-dock')&&$('kmu-dock').classList.contains('on')));}
new MutationObserver(()=>{const d=$('kmu-dock');if(d&&!d.classList.contains('min'))place();syncUI();}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});

/* ───────── Panneau ───────── */
let PANEL=null;
function rowHTML(it,mine){
  const cur=st().cur===(it.id||it.eid)&&!!($('kmu-dock')&&$('kmu-dock').classList.contains('on'));
  return `<div class="kmu-row${cur?' on':''}" data-id="${esc(it.id||it.eid)}" data-def="${mine?'':'1'}">
    <span class="kmu-ic" style="--c:${SVC[it.svc].c}">${logo(it.svc,20)}</span>
    <span class="kmu-tx"><b>${esc(it.title||((KIND[it.kind]||'Lien')+' '+SVC[it.svc].n))}</b><small>${esc(SVC[it.svc].n)} · ${esc(KIND[it.kind]||'')}</small></span>
    <button type="button" class="kmu-play" data-k="play" title="${cur?'En cours':'Écouter'}"><span class="ms">${cur?'graphic_eq':'play_arrow'}</span></button>
    ${mine?`<button type="button" class="kmu-mini" data-k="ren" title="Renommer"><span class="ms">edit</span></button><button type="button" class="kmu-mini" data-k="del" title="Retirer"><span class="ms">delete</span></button>`
      :`<button type="button" class="kmu-mini" data-k="fav" title="Ajouter à mes playlists"><span class="ms">bookmark_add</span></button>`}
  </div>`;
}
function panelHTML(){
  const s=st();let spot='';
  try{const g=typeof window.spGetState==='function'?window.spGetState():null;
    spot=`<div class="kmu-spot"><span class="kmu-ic" style="--c:#1DB954">${logo('spotify',18)}</span><span><b>Télécommande Spotify</b><small>${g&&g.on?'Connectée : pilote ton Spotify depuis la barre du haut (S = pause, D = suivant)':'Pour les comptes autorisés : contrôle ton vrai Spotify (téléphone, ordinateur…)'}</small></span>${g&&g.on?'':'<button type="button" class="btn btn-g btn-sm" data-k="spot">Connecter</button>'}</div>`;}catch(e){}
  return `<div class="kmu-h"><span class="kmu-hic"><span class="ms">queue_music</span></span><div><b>Ta musique pour réviser</b><small>Colle le lien d’une playlist : elle joue ici, même quand tu changes de page.</small></div><button type="button" class="kmu-x" data-k="close" aria-label="Fermer"><span class="ms">close</span></button></div>
    <form class="kmu-add" data-k="add"><span class="ms">link</span><input id="kmu-in" type="text" inputmode="url" placeholder="Colle ici le lien de ta playlist…" autocomplete="off" spellcheck="false"><button type="submit" class="btn btn-p btn-sm">Ajouter</button></form>
    <div class="kmu-svcs">${Object.keys(SVC).map(k=>`<span title="${SVC[k].n}">${logo(k,16)}${SVC[k].n}</span>`).join('')}</div>
    <div class="kmu-msg" id="kmu-msg" hidden></div>
    <div class="kmu-sec">Mes playlists ${s.list.length?`<em>${s.list.length}</em>`:''}</div>
    ${likes().length?`<div class="kmu-list">${rowHTML({svc:'spotify',kind:'likes',eid:'likes',title:'Mes titres aimés'},false).replace(/<button[^>]*data-k="fav"[\s\S]*?<\/button>/,'')}</div>`:''}
    <div class="kmu-list">${s.list.length?s.list.map(it=>rowHTML(it,true)).join(''):'<div class="kmu-empty">Aucune pour l’instant : colle un lien au-dessus, ou ajoute une playlist de révision ci-dessous.</div>'}</div>
    <div class="kmu-sec">Playlists de révision</div>
    <div class="kmu-list">${DEF.map(it=>rowHTML(it,false)).join('')}</div>
    ${spot}
    <small class="kmu-note"><span class="ms">info</span>Chaque lecteur est le lecteur officiel du service : sans compte, Spotify et Apple Music ne jouent souvent que des extraits de 30 s ; connecte-toi dans le lecteur pour tout écouter.</small>`;
}
function msg(t,err){const m=$('kmu-msg');if(!m)return;m.hidden=!t;m.textContent=t||'';m.classList.toggle('err',!!err);}
function renderP(){if(PANEL){const sc=PANEL.querySelector('.kmu-p').scrollTop;PANEL.querySelector('.kmu-p').innerHTML=panelHTML();PANEL.querySelector('.kmu-p').scrollTop=sc;}}
function closeP(){if(!PANEL)return;const p=PANEL;PANEL=null;p.classList.remove('open');setTimeout(()=>p.remove(),180);document.removeEventListener('keydown',keyP,true);}
function keyP(e){if(e.key==='Escape'&&PANEL){e.stopPropagation();closeP();}}
async function add(raw){
  {const T=parseTracks(raw);if(T.length>1){const s=st(),it={id:'m'+Date.now().toString(36),svc:'spotify',kind:'liste',eid:'liste/'+Date.now().toString(36),title:'Ma sélection ('+T.length+' titres)',url:''};setList(it.eid,T);s.list.unshift(it);save(s);closeP();setTimeout(()=>play(it,true),60);return;}}
  const r=parse(raw);
  if(!r){msg('Je ne reconnais pas ce lien. Colle un lien Spotify, Apple Music, Deezer, YouTube ou SoundCloud.',true);return;}
  if(r.err){msg(r.err,true);return;}
  const s=st();let it=s.list.find(x=>x.svc===r.svc&&x.eid===r.eid);
  if(!it){it=Object.assign({id:'m'+Date.now().toString(36),title:''},r);s.list.unshift(it);if(s.list.length>40)s.list.length=40;save(s);}
  msg('');const inp=$('kmu-in');if(inp)inp.value='';
  closeP();setTimeout(()=>play(it,true),60);
  if(!it.title){const t=await fetchTitle(it);if(t){const s2=st(),x=s2.list.find(y=>y.id===it.id);if(x){x.title=t;save(s2);renderP();const dt=document.querySelector('#kmu-dock .kmu-dt');if(dt&&st().cur===x.id)dt.textContent=t;}}}
}
window.kcMusicOpen=function(ev){
  if(PANEL){closeP();return;}
  const p=document.createElement('div');p.className='kmu-pbg';p.id='kmu-panel';
  p.innerHTML='<div class="kmu-p" role="dialog" aria-label="Musique"></div>';
  document.body.appendChild(p);PANEL=p;renderP();
  const btn=(document.body.dataset.screen==='quiz'&&$('kq-mus-btn'))||($('kmu-pill')&&$('kmu-pill').getBoundingClientRect().width?$('kmu-pill'):$('kc-mus-btn')),box=p.querySelector('.kmu-p');
  if(btn&&btn.getBoundingClientRect().width&&innerWidth>640){const r=btn.getBoundingClientRect();box.style.top=Math.round(r.bottom+8)+'px';box.style.left=Math.round(Math.max(12,Math.min(innerWidth-432,r.left+r.width/2-210)))+'px';}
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
    const row=b.closest('.kmu-row');if(!row)return;
    const id=row.dataset.id,def=row.dataset.def==='1',s=st();
    const it=id==='likes'?{svc:'spotify',kind:'likes',eid:'likes',title:'Mes titres aimés',url:''}:def?DEF.find(x=>x.eid===id):s.list.find(x=>x.id===id);if(!it)return;
    if(k==='play'){closeP();setTimeout(()=>play(it,true),60);}
    else if(k==='fav'){if(!s.list.some(x=>x.eid===it.eid)){s.list.unshift(Object.assign({id:'m'+Date.now().toString(36)},it));save(s);}renderP();notify('Ajoutée à tes playlists','ok');}
    else if(k==='del'){s.list=s.list.filter(x=>x.id!==id);save(s);if(s.cur===id)stop();renderP();}
    else if(k==='ren'){(typeof kcPrompt==='function'?kcPrompt('Nom de la playlist',it.title||'',{icon:'edit'}):Promise.resolve(null)).then(v=>{if(v==null)return;const s2=st(),x=s2.list.find(y=>y.id===id);if(x){x.title=String(v).trim().slice(0,90);save(s2);renderP();}});}
  });
  setTimeout(()=>{const i=$('kmu-in');if(i&&matchMedia('(pointer:fine)').matches)i.focus();},60);
};
window.kcMusicParse=parse;
/* v115 : en revenant sur le site, la dernière vidéo YouTube écoutée revient (repliée, en pause) à l'endroit exact où on l'avait laissée ;
   il suffit d'appuyer sur lecture. (Fermer le lecteur avec ✕ = on oublie.) */
setTimeout(function back(){try{
  const s=st();if(!s.cur||!s.at||s.at.key!==s.cur||CT.it)return;
  if(!$('sp-topbar')){if((back.n=(back.n||0)+1)<20)setTimeout(back,500);return;}
  const it=s.list.find(x=>keyOf(x)===s.cur)||DEF.find(x=>keyOf(x)===s.cur);if(!it||it.svc!=='youtube')return;
  play(it,false);setMin(true);
}catch(e){console.warn('[musique] reprise',e);}},1200);
})();
