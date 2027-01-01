/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  spotify.js — Kiné+ Spotify Integration                                ║
 * ║  Extrait de index.html — ne plus modifier le HTML pour cette logique   ║
 * ║                                                                         ║
 * ║  Auth   : PKCE (Authorization Code Flow)                               ║
 * ║  Poll   : /me/player toutes les 3 à 12 s                                ║
 * ║  Public : window.spotifyLogin, window.spotifyPlayPause,                ║
 * ║           window.spotifyPrev, window.spotifyNext,                      ║
 * ║           window.spShuffle, window.spRepeat,                           ║
 * ║           window.spSeekClick, window.spVolumeInput,                    ║
 * ║           window.spVolumeCommit, window.spTogglePanel                  ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

(function () {
  'use strict';

  /* ── Config ── */
  const CLIENT_ID   = '243290f32a424837a83de95b04c13a4a';
  // Adresse de retour après la connexion (13 nov. 2026) : avant, toujours http://127.0.0.1:8080/files/,
  // donc « ERR_CONNECTION_REFUSED » quand Kiné+ n'était pas ouvert à cette adresse. Maintenant : l'adresse
  // de la page elle-même (elle doit être ajoutée dans les « Redirect URIs » de l'appli Spotify Developer).
  const SP_HOME = 'http://127.0.0.1:8080/files/';   // adresse ouverte par le lanceur « Ouvrir Kiné+.command »
  const REDIRECT_URI = (function () {
    const L = window.location;
    if (L.protocol !== 'http:' && L.protocol !== 'https:') return SP_HOME;
    return L.origin + L.pathname.replace(/index\.html$/, '');
  })();
  // Spotify refuse de renvoyer vers un fichier (file://) et vers « localhost » (il faut 127.0.0.1)
  function spWhyNot() {
    const L = window.location;
    if (L.protocol !== 'http:' && L.protocol !== 'https:') return 'file';   // fichier ouvert depuis le disque (file://)
    if (L.hostname === 'localhost') return 'localhost';
    return '';
  }
  function spHelp(why) {
    const old = document.getElementById('sp-help');if (old) old.remove();
    const d = document.createElement('div');d.id = 'sp-help';
    d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,20,30,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif';
    const msg = why === 'localhost'
      ? `<p style="margin:0 0 10px">Spotify n’accepte pas l’adresse « localhost ». Ouvre plutôt City Work à l’adresse <b>http://127.0.0.1${window.location.port ? ':' + window.location.port : ''}${window.location.pathname}</b>, puis reconnecte-toi.</p>`
      : `<p style="margin:0 0 10px">Après la connexion, Spotify doit te renvoyer vers City Work. Il ne sait pas le faire quand City Work est ouvert comme un simple fichier (double-clic sur <b>index.html</b>).</p>
         <p style="margin:0 0 10px"><b>Pour utiliser Spotify :</b> ouvre City Work en double-cliquant sur <b>« Ouvrir Kiné+ »</b> dans le dossier <b>!Kine</b> (il lance City Work à l’adresse ${SP_HOME}).</p>
         <p style="margin:0 0 10px"><b>Attention, la première fois :</b> à cette nouvelle adresse, le navigateur range les données à part. Avant, fais <b>Profil → Données → Exporter</b> ici, puis <b>Importer</b> le fichier là-bas : tu retrouveras tes questions, ta ville et tes statistiques.</p>`;
    d.innerHTML = `<div style="background:#fff;color:#1d2a25;max-width:440px;border-radius:18px;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.3);font-size:14px;line-height:1.5">
      <div style="font:800 17px Manrope,Inter,sans-serif;margin-bottom:10px">🎵 Spotify ne peut pas se connecter ici</div>${msg}
      <button id="sp-help-ok" style="margin-top:6px;width:100%;border:none;border-radius:99px;padding:10px 16px;background:#1db954;color:#fff;font:800 14px Manrope,Inter,sans-serif;cursor:pointer">J’ai compris</button></div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.id === 'sp-help-ok') d.remove(); });
    document.body.appendChild(d);
  }
  window.spRedirectInfo = () => ({ redirect: REDIRECT_URI, blocked: spWhyNot() });
  const SCOPES      = 'user-read-playback-state user-modify-playback-state user-library-modify user-library-read';

  /* ── State ── */
  let spToken        = null;
  let spPollInterval = null;
  let _currentTrackId = null;
  let _progressMs    = 0;
  let _durationMs    = 0;
  let _isPlaying     = false;
  let _shuffleState  = false;
  let _repeatState   = 'off';
  let _spProgressTimer = null;
  let _spPanelOpen   = false;
  let _spVolume      = 50;
  let _seekFreezeUntil  = 0;
  let _trackFreezeUntil = 0;
  let _volDragging   = false;
  let _volFreezeUntil = 0;
  let _volAbort      = null;
  let _trackUrl = '', _albumUrl = '', _artistUrl = '', _ctxUri = '';   /* _ctxUri = la playlist ou l'album en cours */
  /* v88 (27 nov. 2026) : moins de latence — morceau suivant préparé à l'avance (_nextUp),
     et les réponses « en retard » de Spotify juste après un clic sont ignorées (_expect…) */
  let _nextUp = null, _nextUpFor = null, _nextQ = [], _leftIds = [], _nextUpAt = 0;   /* v232 : _nextQ = les titres d'après (10), pas seulement deux */
  /* v232 : pochettes des 4 prochains titres chargées d'avance, dans la bonne taille → plus d'attente ni d'ancienne pochette */
  const _cvPre = new Map();
  function spPreCovers(L) { for (const t of L) { const u = t && t.cover; if (!u || _cvPre.has(u)) continue; const i = new Image(); i.src = u; _cvPre.set(u, i); if (_cvPre.size > 24) _cvPre.delete(_cvPre.keys().next().value); } }
  /* v134 : morceaux déjà passés (pour « précédent » affiché tout de suite) + morceau en cours */
  let _hist = [], _curInfo = null, _fastRun = 0, _acceptAt = 0;
  let _expectNotId = null, _expectTrackUntil = 0;
  let _expectPlay = null, _expectPlayUntil = 0;
  let _nextAsk = null;
  /* v233 : _nextUpFor n'est écrit qu'avec la réponse (avant : tout de suite → « suivant » cliqué à ce moment montrait l'ancien titre).
     Juste après un changement, Spotify donne parfois encore l'ancienne file (son premier titre = celui qui joue) → on redemande. */
  function spPrefetchNext(forId, again) {
    if (!spToken || !forId || _nextAsk === forId || (_nextUpFor === forId && Date.now() - _nextUpAt < 30000)) return;   /* v134 : file relue toutes les 30 s (on a pu ajouter un titre) */
    _nextAsk = forId;
    spFetch('/me/player/queue').then(d => {
      if (_nextAsk === forId) _nextAsk = null;
      if (_currentTrackId !== forId) return;
      if (!d) { if (_nextUpFor === forId) _nextUpAt = Date.now() - 26000; return; }   /* Spotify n'a pas répondu : on garde ce qu'on savait, on redemande dans 4 s */
      const mk = t => t ? { id: t.id, name: t.name || '—', artist: (t.artists || []).map(a => a.name).join(', ') || (t.show && t.show.name) || '',
                      cover: (t.album && t.album.images && (t.album.images[1] || t.album.images[0]) || (t.images && t.images[0]) || {}).url || '' } : null;
      const cp = d.currently_playing && d.currently_playing.id, n = again || 0;
      if (n < 3 && cp && cp !== forId && _leftIds.concat(_hist.slice(-1).map(h => h.id)).includes(cp)) { setTimeout(() => { if (_currentTrackId === forId) spPrefetchNext(forId, n + 1); }, 700); return; }
      _nextUp = mk(d.queue && d.queue[0]); _nextQ = (d.queue || []).slice(1, 10).map(mk); _nextUpFor = forId; _nextUpAt = Date.now(); spPreCovers([_nextUp].concat(_nextQ.slice(0, 3)));
    }).catch(() => { if (_nextAsk === forId) _nextAsk = null; });
  }
  /* v91b : rien en lecture (Spotify fermé ou en pause depuis longtemps) → message clair, pas d'image cassée */
  /* v100 : le texte dit pourquoi ; si c'est le lecteur du site (« colle ta playlist ») qui joue, on affiche son titre */
  let _siteMus = false, _wasRemote = null;
  /* v209 : rien en lecture → il ne reste que le logo Spotify (clic = relancer la musique) */
  function spZero(on) {
    const pl = document.getElementById('sp-player'); if (!pl || pl.classList.contains('sp-zero') === on) return;
    pl.classList.toggle('sp-zero', on); pl.title = on ? 'Rien en lecture · clique pour relancer Spotify' : '';
    if (on) { pl.setAttribute('role', 'button'); pl.setAttribute('aria-label', 'Relancer Spotify'); pl.tabIndex = 0; } else { pl.removeAttribute('role'); pl.removeAttribute('aria-label'); pl.removeAttribute('tabindex'); }
  }
  document.addEventListener('click', e => { const z = e.target.closest && e.target.closest('#sp-player.sp-zero'); if (z) { e.stopPropagation(); e.preventDefault(); spWake(); } }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'sp-player' && e.target.classList.contains('sp-zero')) { e.preventDefault(); spWake(); } });
  /* v209 : la musique du site (compte Spotify relié ou non) s'affiche dans CE lecteur, exactement comme un Spotify relié.
     Rend true si c'est lui qui la montre (kc-music.js n'a alors pas besoin de sa petite pastille). */
  window.spSiteUi = function () {
    let M = null; try { M = window.kcMusicState && window.kcMusicState('sp'); } catch (e) {}
    const on = !!(M && M.on && M.it), pl = document.getElementById('sp-player'), cb = document.getElementById('sp-connect-btn'); if (!pl) return false;
    if (!spToken) { pl.style.display = on ? 'flex' : 'none'; if (cb) cb.style.display = on ? 'none' : 'flex'; }
    const mine = on && !(spToken && _currentTrackId && _isPlaying && !_siteMus);
    document.body.classList.toggle('sp-sm', mine);
    pl.classList.toggle('sp-nonx', mine && !M.nx && !/^(playlist|album|artist)$/.test(M.it && M.svc === 'Spotify' && M.it.kind || ''));   /* v210 : playlist sans sa liste → les boutons restent, et montrent comment l'ajouter */   /* pas de « suivant » possible (liste gérée par le lecteur officiel) */
    if (mine) { if (_spPanelOpen && !M.hid) spClosePanel(); pl.classList.add('sp-idle'); spShowIdle(); spSiteSync(M); }
    else if (_siteMus) spShowIdle();
    return mine;
  };
  /* v210 : la musique Spotify du site passe par CE panneau (#sp-panel), le même que pour un compte relié : position, aléatoire, répéter, « À suivre ».
     Le petit lecteur officiel (kc-music.js) joue le son, caché. Volume : Spotify ne le permet pas pour ce lecteur-là, la ligne est cachée. */
  const spSiteM = () => { try { const M = _siteMus && window.kcMusicState && window.kcMusicState('sp'); return M && M.hid ? M : null; } catch (e) { return null; } };
  function spSiteSync(M) {
    const p = document.getElementById('sp-panel'); if (!p) return;
    if (!M || !M.hid) { p.classList.remove('sp-sitep'); return; }
    p.classList.add('sp-sitep');
    if (!_seekDragging && Date.now() > _seekFreezeUntil) _progressMs = M.pos * 1000;
    _durationMs = M.dur * 1000; _shuffleState = M.sh; _repeatState = ['off', 'context', 'track'][M.rp] || 'off';
    if (_durationMs) spUpdateSeekUI(); else { spResetProgressUI(); document.getElementById('sp-time-total').textContent = '0:00'; }
    spUpdateToggleUI();
    const di = document.getElementById('sp-device-icon'), dn = document.getElementById('sp-device-name');
    if (di.textContent !== 'laptop') di.textContent = 'laptop'; if (dn.textContent !== 'Ce navigateur') dn.textContent = 'Ce navigateur';
    if (_spPanelOpen && _qLastKey !== M.qk) spLoadQueue();
  }
  window.spSiteOpen = btn => { const x = document.getElementById('sp-expand-btn'), a = btn || (x && x.getBoundingClientRect().height ? null : document.getElementById('sp-player'));
    if (btn && _spPanelOpen && _spAnchor === btn) spClosePanel(); else spOpenPanel(a); };
  function spShowIdle(kind) {
    _currentTrackId = null;
    spLikeUi();
    const tEl = document.getElementById('sp-track'), aEl = document.getElementById('sp-artist');
    const img = document.getElementById('sp-cover'), ph = document.querySelector('.sp-cover-placeholder');
    let M = null; try { M = window.kcMusicState && window.kcMusicState('sp'); } catch (e) {}
    _siteMus = !!(M && M.on && M.it && !kind);
    const T = _siteMus ? [M.vt || M.it.title || 'Ma playlist', M.artist || (M.vt && M.it.title ? M.it.title : M.svc)]
      : kind === 'ad' ? ['Publicité Spotify', 'La musique revient juste après']
      : kind === 'on' ? ['Lecture en cours', 'Titre non communiqué par Spotify']
      : kind === 'deny' ? ['Accès refusé par Spotify', 'Ce compte n’est pas autorisé']
      : kind === 'net' ? ['Spotify ne répond pas', 'Nouvel essai dans un instant…']
      : ['Rien en lecture', 'Appuie sur ▶ pour reprendre'];
    const tip = T[0] === 'Rien en lecture' ? 'Ta musique joue quand même ? Vérifie que l’appli Spotify utilise le même compte que celui connecté ici.' : T[0];
    const play = _siteMus ? !M.paused : kind === 'on' || kind === 'ad';
    spZero(!_siteMus && !kind);
    if (tEl && tEl.textContent === T[0] && aEl && aEl.textContent === T[1] && _isPlaying === play && img && (_siteMus && M.cover ? img.src === M.cover : img.style.display === 'none')) return;
    /* v132 : la musique du site (YouTube) n'est pas Spotify → logo YouTube, et un clic ouvre « Ma musique » pour changer de morceau / playlist */
    const pl = document.getElementById('sp-player'); if (pl) pl.classList.toggle('sp-site', _siteMus);
    const goMus = _siteMus ? (e => { if (e) e.stopPropagation(); if (spSiteM()) window.spSiteOpen(); else if (window.kcMusicShow) window.kcMusicShow(); }) : null;
    if (tEl) { tEl.textContent = T[0]; tEl.title = _siteMus ? 'Ouvrir le lecteur' : tip; tEl.onclick = goMus; tEl.style.cursor = _siteMus ? 'pointer' : ''; }
    if (aEl) { aEl.textContent = T[1]; aEl.title = _siteMus ? 'Ouvrir le lecteur' : tip; aEl.onclick = goMus; aEl.style.cursor = _siteMus ? 'pointer' : ''; }
    if (ph) { ph.innerHTML = _siteMus && M.svc !== 'YouTube' ? '<span class="ms" style="font-size:15px">music_note</span>' : _siteMus ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-label="YouTube"><rect x="1.5" y="5" width="21" height="14" rx="4.2" fill="#ff0033"/><path d="M10 9.2v5.6l4.8-2.8z" fill="#fff"/></svg>' : '<span class="ms" style="font-size:15px">music_note</span>'; ph.onclick = goMus; ph.style.cursor = _siteMus ? 'pointer' : ''; }
    if (img && _siteMus && M.cover) { if (img.src !== M.cover) img.src = M.cover; img.style.cssText = 'display:block!important;width:34px;height:34px;object-fit:cover;border-radius:7px;'; if (ph) ph.style.display = 'none'; }
    else { if (img) { img.style.cssText = ''; img.style.display = 'none'; }
    if (ph) ph.style.display = 'flex'; }
    _isPlaying = play; spSetPlayIcon(play); clearInterval(_spProgressTimer);
    try { document.dispatchEvent(new CustomEvent('kc-sp-change')); } catch (e) {}
  }
  /* pochette qui ne se charge pas → la petite note de musique à la place */
  (function coverGuard() {
    const img = document.getElementById('sp-cover');
    if (!img) { setTimeout(coverGuard, 800); return; }
    img.addEventListener('error', () => { img.style.display = 'none'; const ph = document.querySelector('.sp-cover-placeholder'); if (ph) ph.style.display = 'flex'; });
    img.addEventListener('load', () => { if (img.naturalWidth) { const ph = document.querySelector('.sp-cover-placeholder'); if (ph && img.style.display !== 'none') ph.style.display = 'none'; } });
  })();
  /* aucun appareil actif → on relance la lecture sur un appareil Spotify ouvert (téléphone, ordi…)
     v231 : l'appli peut être ouverte et ne pas être dans la liste (elle s'endort après quelques minutes sans musique) → on la réveille (lien spotify:), on attend qu'elle
     réponde, on lance, puis on VÉRIFIE que ça joue ; rien à reprendre = dernier titre écouté ici (sp_last), sinon tes Titres likés. */
  const spDevs = async () => { const d = await spFetch('/me/player/devices'); return ((d && d.devices) || []).filter(x => x.id && !x.is_restricted); };
  const spPick = L => { const me = matchMedia('(pointer:coarse)').matches ? /smartphone|tablet/i : /computer/i; return L.find(x => x.is_active) || L.find(x => me.test(x.type || '')) || L.find(x => /computer|smartphone/i.test(x.type || '')) || L[0]; };
  const spWaitMs = ms => new Promise(ok => setTimeout(ok, ms));
  const spPlays = async L => { for (const ms of L) { await spWaitMs(ms); const p = await spFetch('/me/player'); if (p && p.is_playing) return true; } return false; };
  const spLast = () => { try { return JSON.parse(localStorage.getItem('sp_last') || 'null') || {}; } catch (e) { return {}; } };
  const spPrem = () => _spErr === 403 && /PREMIUM/i.test(_spWhy);
  async function spStartOn(dev) {
    const u = '/me/player/play?device_id=' + encodeURIComponent(dev.id), go = b => spFetch(u, 'PUT', b);
    let ok = await go(null); if (spPrem()) return 'premium';
    if (ok === null) ok = await spFetch('/me/player', 'PUT', { device_ids: [dev.id], play: true });
    if (ok !== null && await spPlays([350, 600, 900])) return 'ok';
    const l = spLast(), T = [];
    if (l.ctx && l.uri) T.push({ context_uri: l.ctx, offset: { uri: l.uri } }); if (l.uri) T.push({ uris: [l.uri] });
    for (const b of T) { ok = await go(b); if (spPrem()) return 'premium'; if (ok !== null) return (await spPlays([400, 800, 1200])) ? 'ok' : 'muet'; }
    const k = await spFetch('/me/tracks?limit=50'), U = ((k && k.items) || []).map(x => x.track && x.track.uri).filter(Boolean);
    if (!U.length) return 'vide'; ok = await go({ uris: U }); if (spPrem()) return 'premium';
    return ok !== null && await spPlays([400, 800, 1200]) ? 'ok' : 'muet';
  }
  window.spOpenApp = u => { location.href = u; };
  let _waking = false, _lastS = '';
  async function spWake() {
    if (_waking || !spToken) return false; _waking = true;
    const say = (t, k) => { if (typeof showNotif === 'function') showNotif(t, k || 'ok'); }, pl = document.getElementById('sp-player'); if (pl) pl.classList.add('sp-wake');
    try {
      let p = await spFetch('/me/player?additional_types=track,episode'); if (p && p.is_playing) { _spErr = 0; return true; }   /* ça jouait déjà : on l'affiche */
      if (!spToken) return false;
      let dev = spPick(await spDevs());
      if (!dev) {
        if (_spErr === -1) { say('Pas de connexion internet', 'err'); return false; }
        say('J’ouvre Spotify, la musique part dès qu’il répond'); window.spOpenApp(spLast().uri || 'spotify:');
        for (let i = 0; i < 15 && !dev && spToken; i++) { await spWaitMs(1000); dev = spPick(await spDevs()); }
      }
      if (!dev) { say('Spotify ne répond pas. Lance un titre dans l’appli (avec le même compte qu’ici), il s’affichera tout seul', 'err'); return false; }
      const how = await spStartOn(dev);
      if (how === 'ok') { say('Lecture sur « ' + dev.name + ' »'); return true; }
      say(how === 'premium' ? 'Spotify réserve la commande à distance aux comptes Premium. Lance la musique dans l’appli, elle s’affichera ici'
        : how === 'vide' ? 'Rien à reprendre : choisis un titre dans Spotify, il s’affichera ici'
        : '« ' + dev.name + ' » ne démarre pas. Lance un titre dans l’appli Spotify, il s’affichera ici', 'err');
      return false;
    } finally { _waking = false; if (pl) pl.classList.remove('sp-wake'); _pollSuspendUntil = 0; _expectPlayUntil = 0; if (spToken) spLoop(0); }
  }
  window.spWake = spWake;
  /* v225 : une playlist choisie sur le site part dans le compte Spotify relié (appelé par start() de kc-music.js).
     eid = « playlist/xxx », « track/xxx »… ; ids = titres d'une liste du site (titres aimés, sélection copiée).
     → 'ok' = Spotify la joue · 'dev' = aucun appareil Spotify ouvert · '' = pas possible ici (pas de compte relié, compte gratuit, refus) */
  window.spPlayItem = async function (eid, ids) {
    if (!spToken) return '';
    const m = /^(playlist|album|artist|show|track|episode)\/([A-Za-z0-9]+)$/.exec(eid || '');
    let body = null, ctx = '';
    if (ids && ids.length) body = { uris: ids.slice(0, 100).map(i => 'spotify:track:' + i) };
    else if (m) { ctx = 'spotify:' + m[1] + ':' + m[2]; body = /^(track|episode)$/.test(m[1]) ? { uris: [ctx] } : { context_uri: ctx }; }
    if (!body) return '';
    const was = _currentTrackId; let ok = await spFetch('/me/player/play', 'PUT', body);
    if (ok === null && _spErr === 404) {   /* rien d'actif : on réveille un appareil déjà ouvert */
      const dev = spPick(await spDevs());
      if (!dev) return 'dev';
      ok = await spFetch('/me/player/play?device_id=' + encodeURIComponent(dev.id), 'PUT', body);
    }
    if (ok === null) return '';
    _isPlaying = true; _expectPlay = true; _expectPlayUntil = Date.now() + 3000; _leftIds = []; _expectNotId = was; _expectTrackUntil = Date.now() + 1300; _nextUpFor = null;
    if (/^spotify:(playlist|album|show):/.test(ctx)) _ctxUri = ctx;
    _currentTrackId = '…';   /* même titre qu'avant ? son nom est quand même réécrit */
    spZero(false); spSetTrackLoading(); spSetPlayIcon(true); spResetProgressUI(); spFastResync();
    return 'ok';
  };
  window.spCtxIs = eid => !!spToken && !!_currentTrackId && _isPlaying && !!_ctxUri && _ctxUri === 'spotify:' + String(eid || '').replace('/', ':');
  function spShowTrackNow(t) {
    const tEl = document.getElementById('sp-track'), aEl = document.getElementById('sp-artist');
    const img = document.getElementById('sp-cover'), ph = document.querySelector('.sp-cover-placeholder');
    if (tEl) tEl.textContent = t.name; if (aEl) aEl.textContent = t.artist;
    if (img && t.cover) { img.src = t.cover; img.style.cssText = 'display:block!important;width:34px;height:34px;object-fit:cover;border-radius:7px;opacity:1;transition:opacity .2s;'; if (ph) ph.style.display = 'none'; }
    else if (img) { img.style.display = 'none'; if (ph) ph.style.display = 'flex'; }
    try { document.dispatchEvent(new CustomEvent('kc-sp-change')); } catch (e) {}
    /* v140 : artistes écoutés récemment (pour l'habitant aux écouteurs de « Ma ville ») — reste sur l'appareil */
    try { if (t.artist && t.name) { const L = JSON.parse(localStorage.getItem('kp_mus_seen') || '[]').filter(q => q[1] !== t.name); L.unshift([t.artist, t.name]); localStorage.setItem('kp_mus_seen', JSON.stringify(L.slice(0, 60))); } } catch (e) {}
  }
  /* v140 : goûts = file d'attente (la playlist en cours) + titres aimés ; puis ajout d'un titre à la file */
  window.spTaste = async function () {
    if (!spToken) return null;
    const q = await spFetch('/me/player/queue'), l = await spFetch('/me/tracks?limit=50');
    const T = [].concat((q && q.currently_playing) || [], (q && q.queue) || [], ((l && l.items) || []).map(i => i.track)).filter(t => t && t.artists);
    return { artists: T.map(t => t.artists[0] && t.artists[0].name).filter(Boolean), tracks: T.map(t => t.name) };
  };
  /* v142 : ouvrir le morceau, l'artiste ou l'album en cours (onglet ville, panneau) ; retrouver un titre ; l'aimer en un clic */
  /* v207 : liste complète d'une playlist / d'un album avec le compte relié (pour le lecteur du site) ; aimer un titre par son id */
  window.spListTracks = async function (kind, id) {
    if (!spToken || !id) return null;
    const out = [], base = kind === 'album' ? ['/albums/' + id + '/tracks'] : ['/playlists/' + id + '/items', '/playlists/' + id + '/tracks'], lim = kind === 'album' ? 50 : 100;
    for (const b of base) {
      for (let off = 0; off < 5000; off += lim) {
        const r = await spFetch(b + '?limit=' + lim + '&offset=' + off); if (!r || !Array.isArray(r.items)) break;
        for (const x of r.items) { const t = x && (x.track || x.item || x); if (!t || !t.id || (t.type && t.type !== 'track')) continue;
          const im = t.album && t.album.images; out.push({ id: t.id, t: t.name || '', a: (t.artists || []).map(q => q.name).join(', '), c: im && im.length ? im[im.length - 1].url : '' }); }
        if (!r.next) break;
      }
      if (out.length) break;
    }
    return out;
  };
  window.spLikeId = async (id, want) => {   /* v233 : vérifié ; refusé → la coche revient comme avant */
    if (!spToken && !(localStorage.getItem('sp_refresh') && await refreshToken())) return null;
    const was = _liked[id]; _liked[id] = { v: want, at: Date.now() + 8000 }; spLikeUi();
    const ok = await spPutLike({ id }, want); if (ok) { _liked[id] = { v: want, at: Date.now() }; if (ok === 'later' && typeof showNotif === 'function') showNotif(LATER); return true; }
    _liked[id] = { v: was ? was.v : !want, at: Date.now() }; spLikeNo(); spLikeUi(); try { document.dispatchEvent(new CustomEvent('kc-sp-liked', { detail: id })); } catch (e) {} return false;
  };
  window.spOpenItem = function (k) {
    { const M = spSiteM(); if (M && M.id) { location.href = 'spotify:track:' + M.id; return true; } }
    const u = k === 'artist' ? _artistUrl : k === 'album' ? _albumUrl : _trackUrl;
    if (!u || !_currentTrackId) return false; location.href = u; return true;
  };
  window.spFindTrack = async function (name, artist) {
    if (!spToken) return null;
    const q = async s => { const r = await spFetch('/search?type=track&limit=1&q=' + encodeURIComponent(s)); return r && r.tracks && r.tracks.items[0]; };
    const t = await q(`track:${name} artist:${artist}`) || await q(`${name} ${artist}`);
    return t ? { id: t.id, uri: t.uri, url: 'https://open.spotify.com/track/' + t.id } : null;
  };
  window.spLikeTrack = async function (name, artist) {
    const t = await window.spFindTrack(name, artist); if (!t) return false;
    return !!(await spLib([t.id], 'PUT'));
  };
  /* v170 (21 déc. 2026) : touche Y = ajouter le morceau en cours aux « Titres likés ».
     v171 : touche U = l'enlever ; coche dans le lecteur (#sp-like-btn) = vert si déjà liké, clic = ajouter / enlever.
     Réponses : 'ok' | 'deja' (déjà dans l'état voulu) | 'off' (pas connecté) | 'none' (rien / podcast) | 'err' */
  const _liked = {};   /* id → { v: true/false, at: date } */
  let _likeAsk = null;
  function spLikeTarget() {
    const id = _currentTrackId;   /* l'id suit tout de suite « suivant » ; _trackUrl attend la relecture */
    if (!id || _siteMus || _trackUrl === 'spotify:episode:' + id) return null;
    return { id, uri: 'spotify:track:' + id };
  }
  const spHas = async ids => { const h = await spFetch('/me/library/contains?uris=' + encodeURIComponent(ids.map(i => 'spotify:track:' + i).join(','))); return Array.isArray(h) ? h : null; };   /* v233 : /me/tracks/contains n'existe plus (février 2026) */
  /* v233 : vert = CE titre est dans tes Titres likés, exactement comme dans l'appli.
     Un même morceau a plusieurs numéros, et l'appli montre le « j'aime » du numéro écrit dans la playlist ou l'album. Spotify peut en jouer un autre (selon le pays) sans le dire :
     si le titre en cours n'est pas dans la liste écoutée, on y cherche le même (nom, artiste, durée) et c'est LUI qu'on aime. _orig[id joué] = numéro de la liste. */
  const _orig = {}, _ctxT = new Map(), nm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  async function spCtxTracks(uri) {
    const m = /^spotify:(playlist|album):([A-Za-z0-9]+)$/.exec(uri || '') || (/:collection$/.test(uri || '') ? [uri, 'likes', ''] : null); if (!m) return null;
    if (!_ctxT.has(uri)) {
      if (_ctxT.size > 8) _ctxT.delete(_ctxT.keys().next().value);
      _ctxT.set(uri, (async () => {
        const out = [], al = m[1] !== 'playlist', lim = al ? 50 : 100, b = m[1] === 'likes' ? '/me/tracks' : al ? '/albums/' + m[2] + '/tracks' : '/playlists/' + m[2] + '/items';
        for (let off = 0; off < 600; off += lim) {
          const r = await spFetch(b + '?limit=' + lim + '&offset=' + off); if (!r || !Array.isArray(r.items)) break;
          r.items.forEach(x => { const t = x && (x.track || x.item || x); if (t && t.id) out.push({ id: t.id, n: nm(t.name), a: nm(t.artists && t.artists[0] && t.artists[0].name), d: t.duration_ms || 0 }); });
          if (!r.next) break;
        }
        if (!out.length) _ctxT.delete(uri);   /* pas de réponse : on redemandera, rien de vide n'est gardé */
        return out;
      })());
    }
    return _ctxT.get(uri);
  }
  async function spRealId(t) {   /* numéro que l'appli montre pour le titre en cours */
    if (_orig[t.id]) return _orig[t.id];
    const I = _curInfo && _curInfo.id === t.id ? _curInfo : null, d = _durationMs; if (!I) return t.id;
    const L = await spCtxTracks(_ctxUri); if (!L || !L.length) return t.id;
    const a = nm(String(I.artist).split(',')[0]), h = L.some(x => x.id === t.id) ? null : L.find(x => x.n === nm(I.name) && x.a === a && (!d || !x.d || Math.abs(x.d - d) < 2500));
    return _orig[t.id] = h ? h.id : t.id;
  }
  async function spIsLiked(t) { if (LKQ[t.id]) return LKQ[t.id].want; const id = await spRealId(t), h = await spHas([id]); return h ? !!h[0] : null; }
  const spLib = (ids, m) => spFetch('/me/library?uris=' + encodeURIComponent(ids.map(i => 'spotify:track:' + i).join(',')), m);
  /* v235 : aimer / enlever → true (fait) | 'later' (noté, part tout seul) | false (vrai refus).
     Spotify limite le nombre de demandes (429) et sa réponse met parfois quelques secondes à apparaître : avant, tout cela donnait « Spotify a refusé ».
     Maintenant : le « j'aime » est gardé (kp_sp_likes) et renvoyé dès que Spotify répond, même après un rechargement ; seul un vrai refus (401 / 403) est annoncé. */
  const LKQ = (() => { try { return JSON.parse(localStorage.getItem('kp_sp_likes')) || {}; } catch (e) { return {}; } })(); let _lkT = null, _lkRun = false;
  const lkKeep = () => { const k = Object.keys(LKQ); k.slice(0, Math.max(0, k.length - 40)).forEach(x => delete LKQ[x]); try { if (k.length) localStorage.setItem('kp_sp_likes', JSON.stringify(LKQ)); else localStorage.removeItem('kp_sp_likes'); } catch (e) {} };
  const lkSoon = ms => { clearTimeout(_lkT); _lkT = setTimeout(lkFlush, Math.max(ms || 0, _spWait - Date.now() + 400, 600)); };
  const lkPut = (t, want, ids) => { LKQ[t.id] = { want, ids, at: Date.now() }; _liked[t.id] = { v: want, at: Date.now() }; lkKeep(); lkSoon(_spErr === -1 ? 8000 : 2500); return 'later'; };
  const lkTell = id => { spLikeUi(); try { document.dispatchEvent(new CustomEvent('kc-sp-liked', { detail: id })); } catch (e) {} };
  async function lkFlush() {
    if (_lkRun || !spToken) return; _lkRun = true; let stop = 0;
    try { for (const id of Object.keys(LKQ)) { const o = LKQ[id]; if (!o) continue; if (Date.now() - o.at > 6e8) { delete LKQ[id]; continue; }
      const ok = await spLib(o.ids || [id], o.want ? 'PUT' : 'DELETE'); if (LKQ[id] !== o) continue;
      if (ok !== null) { delete LKQ[id]; _liked[id] = { v: o.want, at: Date.now() }; lkTell(id); lkCheck({ id }, o.want, o.ids || [id]); }
      else if (_spErr === 401 || _spErr === 403 || _spErr >= 400 && _spErr < 429) { delete LKQ[id]; _likeErr = _spErr; _liked[id] = { v: !o.want, at: Date.now() }; lkTell(id); spLikeNo(); }
      else { stop = 1; break; } } } finally { _lkRun = false; lkKeep(); }
    if (stop && Object.keys(LKQ).length) lkSoon(_spErr === -1 ? 15000 : 5000);
  }
  /* relu un peu plus tard, sans déranger : si Spotify avait dit « d'accord » sans le faire, c'est renvoyé une fois */
  function lkCheck(t, want, ids) { [6000, 18000].forEach((ms, k) => setTimeout(async () => { const c = _liked[t.id]; if (!spToken || !c || c.v !== want || LKQ[t.id] || Date.now() < _spWait) return; const h = await spHas([ids[0]]); if (h && !!h[0] !== want && _liked[t.id] && _liked[t.id].v === want) { if (!k) await spLib(ids, want ? 'PUT' : 'DELETE'); else { _liked[t.id] = { v: !want, at: Date.now() }; lkTell(t.id); } } }, ms)); }
  async function spPutLike(t, want) {
    _likeErr = 0; delete LKQ[t.id];
    const sc = localStorage.getItem('sp_scope'); if (sc && !/user-library-modify/.test(sc)) { _likeErr = 403; return false; }
    if (Date.now() < _spWait) { _spErr = 429; return lkPut(t, want, _orig[t.id] && _orig[t.id] !== t.id ? (want ? [_orig[t.id]] : [_orig[t.id], t.id]) : [t.id]); }
    const id = await spRealId(t), ids = want || id === t.id ? [id] : [id, t.id], ok = await spLib(ids, want ? 'PUT' : 'DELETE');
    if (ok !== null) { lkKeep(); lkCheck(t, want, ids); return true; }
    _likeErr = _spErr; if (_likeErr === 401 || _likeErr === 403 || _likeErr >= 400 && _likeErr < 429) { lkKeep(); return false; }
    return lkPut(t, want, ids);
  }
  addEventListener('online', () => lkSoon(1500)); setTimeout(() => { if (Object.keys(LKQ).length) lkSoon(4000); }, 3000);
  let _likeErr = 0;
  const LATER = 'Spotify est occupé : ton « j’aime » est noté, il part tout seul dans un instant';
  window.spLikeWhy = () => _likeErr;
  /* vrai refus : on dit pourquoi, et un bouton reconnecte */
  let _noAt = 0;
  const spLikeNo = () => { if (Date.now() - _noAt < 4000) return; _noAt = Date.now();
    if (_likeErr === 403 || _likeErr === 401) { const say = _likeErr === 401 ? 'La connexion à Spotify a expiré. Reconnecte ton compte : ça prend dix secondes, et tes réglages restent.' : 'Spotify n’a pas encore donné au site le droit d’ajouter à tes Titres likés. Reconnecte ton compte et accepte la demande.';
      if (window.kcConfirm) window.kcConfirm('Reconnecter Spotify ? ' + say, { ok: 'Reconnecter', icon: 'favorite' }).then(y => { if (y) spotifyLogin(); }); else if (typeof showNotif === 'function') showNotif(say, 'err'); }
    else if (typeof showNotif === 'function') showNotif('Spotify ne connaît pas ce titre : impossible de l’aimer d’ici', 'err'); };
  const LIKE_AGE = 45000;   /* on redemande (on a pu liker depuis l'appli) ; au retour sur le site : tout de suite. v235 : 45 s au lieu de 20, pour ne pas épuiser les demandes permises */
  /* « Ce navigateur » avec un compte relié : l'état vient de Spotify, pas seulement de la liste du site (null = pas encore su) */
  const _askS = new Set();
  window.spLikedOf = (id, name, artist, dur) => {
    if (!spToken) return undefined; if (!id) return null; const c = _liked[id];   /* undefined = pas de compte relié, null = pas encore su */
    if ((!c || Date.now() - c.at > LIKE_AGE) && !_askS.has(id)) { _askS.add(id);
      spIsLiked({ id, uri: 'spotify:track:' + id, name, artist, dur }).then(v => { _askS.delete(id); if (v !== null) _liked[id] = { v, at: Date.now() }; else if (c) c.at = Date.now(); else setTimeout(() => _askS.delete(id), 15000), _askS.add(id);
        if (v !== null && (!c || c.v !== v)) try { document.dispatchEvent(new CustomEvent('kc-sp-liked', { detail: id })); } catch (e) {} spLikeUi(); }); }
    return c ? c.v : null;
  };
  function spLikeUi() {
    const b = document.getElementById('sp-like-btn'); if (!b) return;
    const t = spToken && spLikeTarget(), pl = document.getElementById('sp-player');
    if (_siteMus) { const M = window.kcMusicState && window.kcMusicState('sp'); b.hidden = !(M && M.id); if (!b.hidden) { b.classList.toggle('on', M.liked); b.classList.toggle('loc', !spToken); b.classList.remove('unk'); b.querySelector('.ms').textContent = spToken ? (M.liked ? 'check_circle' : 'add_circle') : 'favorite'; b.title = M.liked ? (spToken ? 'Dans tes Titres likés · clic pour l’enlever' : 'Dans « Mes titres aimés » du site (pas dans ton compte Spotify) · clic pour l’enlever') : spToken ? 'Ajouter à tes Titres likés' : 'Ajouter à « Mes titres aimés » du site'; b.setAttribute('aria-label', b.title); } return; }
    b.classList.remove('loc');
    if (!t || (pl && pl.classList.contains('sp-idle'))) { b.hidden = true; return; }
    b.hidden = false;
    const c = _liked[t.id], on = !!(c && c.v);
    b.classList.toggle('on', on); b.classList.toggle('unk', !c);
    b.querySelector('.ms').textContent = on ? 'check_circle' : 'add_circle';
    b.title = on ? 'Dans tes Titres likés · clic pour l’enlever' : 'Ajouter à tes Titres likés';
    b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    /* état inconnu ou vieux de 20 s (on a pu liker depuis l'appli Spotify) → on redemande */
    if ((!c || Date.now() - c.at > LIKE_AGE) && _likeAsk !== t.id) {
      _likeAsk = t.id;
      spIsLiked(t).then(v => { if (_likeAsk === t.id) _likeAsk = null; if (_liked[t.id] !== c) return;   /* cliqué entre-temps : c'est le clic qui compte */
        if (v !== null) { _liked[t.id] = { v, at: Date.now() }; } else if (_liked[t.id]) _liked[t.id].at = Date.now(); if (_currentTrackId === t.id && v !== null) spLikeUi(); });
    }
  }
  document.addEventListener('kc-sp-change', () => setTimeout(spLikeUi, 0));
  /* retour sur le site (on vient peut-être de liker dans l'appli) : on redemande tout de suite */
  const spLikeOld = () => { if (document.hidden) return; const c = _liked[_currentTrackId]; if (c && Date.now() - c.at > 1500) c.at = 0; spLikeUi(); };
  window.addEventListener('focus', spLikeOld); document.addEventListener('visibilitychange', spLikeOld);
  window.spLikeUi = spLikeUi;
  async function spLikeSet(want) {
    if (!spToken) return 'off';
    const t = spLikeTarget(); if (!t) return 'none';
    const has = await spIsLiked(t);
    if (has === want) { _liked[t.id] = { v: want, at: Date.now() }; spLikeUi(); return 'deja'; }
    const ok = await spPutLike(t, want);
    if (ok) { _liked[t.id] = { v: want, at: Date.now() }; spLikeUi(); } else spLikeNo();
    return ok === 'later' ? 'later' : ok ? 'ok' : 'err';
  }
  window.spLikeNow = () => spLikeSet(true);
  window.spUnlikeNow = () => spLikeSet(false);
  /* clic sur la coche : change tout de suite, puis Spotify confirme (sinon on remet comme avant) */
  window.spLikeToggle = async function (ev) {
    if (ev) ev.stopPropagation();
    if (_siteMus && window.kcMusicLike) { window.kcMusicLike(); spLikeUi(); return; }
    const t = spLikeTarget(); if (!t) return;
    const c = _liked[t.id], want = !(c && c.v);
    const mark = _liked[t.id] = { v: want, at: Date.now() + 8000 }; spLikeUi();   /* + 8 s : pas de relecture pendant l'envoi */
    const b = document.getElementById('sp-like-btn'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    const ok = await spPutLike(t, want); if (_liked[t.id] !== mark) return;   /* recliqué entre-temps */
    _liked[t.id] = { v: ok ? want : !want, at: Date.now() }; if (ok === 'later' && typeof showNotif === 'function') showNotif(LATER); if (!ok) { spLikeUi(); spLikeNo(); }
  };
  window.spAddTrack = async function (name, artist) {
    const t = await window.spFindTrack(name, artist);
    return t ? !!(await spFetch('/me/player/queue?uri=' + encodeURIComponent(t.uri), 'POST')) : false;
  };

  /* ═══════════════════════════════════════════════════════════════
     CRYPTO — PKCE helpers
  ═══════════════════════════════════════════════════════════════ */

  async function sha256(plain) {
    const enc  = new TextEncoder().encode(plain);
    const hash = await crypto.subtle.digest('SHA-256', enc);
    return btoa(String.fromCharCode(...new Uint8Array(hash)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function randomStr(len) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from(crypto.getRandomValues(new Uint8Array(len)))
      .map(b => chars[b % chars.length]).join('');
  }

  /* ═══════════════════════════════════════════════════════════════
     AUTH — login / callback / refresh / token cache
  ═══════════════════════════════════════════════════════════════ */

  async function spotifyLogin() {
    const why = spWhyNot();
    if (why) { spHelp(why); return; }   // au lieu d'envoyer vers une page d'erreur
    const verifier   = randomStr(64);
    const challenge  = await sha256(verifier);
    const state      = randomStr(16);
    localStorage.setItem('sp_verifier', verifier);
    localStorage.setItem('sp_state', state);
    const url = `https://accounts.spotify.com/authorize`
      + `?client_id=${CLIENT_ID}`
      + `&response_type=code`
      + `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`
      + `&scope=${encodeURIComponent(SCOPES)}`
      + `&state=${state}`
      + `&code_challenge_method=S256`
      + `&code_challenge=${challenge}`
      + `&show_dialog=true`;
    window.location.href = url;
  }
  window.spotifyLogin = spotifyLogin;

  async function handleCallback() {
    const params   = new URLSearchParams(window.location.search);
    const code     = params.get('code');
    const state    = params.get('state');
    if (!code || state !== localStorage.getItem('sp_state')) return;

    const verifier = localStorage.getItem('sp_verifier');
    window.history.replaceState({}, '', window.location.pathname);

    const body = new URLSearchParams({
      client_id:     CLIENT_ID,
      grant_type:    'authorization_code',
      code,
      redirect_uri:  REDIRECT_URI,
      code_verifier: verifier,
    });
    const r    = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = await r.json();
    console.log('🎵 Spotify token response:', JSON.stringify({
      scope: data.scope, error: data.error, has_token: !!data.access_token,
    }));

    if (data.access_token) {
      spToken = data.access_token;
      localStorage.setItem('sp_token',     data.access_token);
      localStorage.setItem('sp_token_exp', Date.now() + data.expires_in * 1000);
      if (data.refresh_token) localStorage.setItem('sp_refresh', data.refresh_token);
      if (data.scope) localStorage.setItem('sp_scope', data.scope);
      lkSoon(2500);
      showPlayer();
      spLoop(1200);
    } else {
      console.error('🎵 Token exchange failed:', data);
      showConnectBtn();
    }
  }

  /* v100 : un seul renouvellement à la fois ; une coupure Internet ne déconnecte plus (true = ok, false = refusé, null = réessayer) */
  let _refreshing = null;
  function refreshToken() {
    if (!_refreshing) _refreshing = doRefresh().finally(() => { _refreshing = null; });
    return _refreshing;
  }
  async function doRefresh() {
    const refresh = localStorage.getItem('sp_refresh');
    if (!refresh) return false;
    let r, data;
    try {
      r = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: CLIENT_ID, grant_type: 'refresh_token', refresh_token: refresh }),
      });
      data = await r.json();
    } catch (e) { return null; }
    if (data.access_token) {
      spToken = data.access_token;
      localStorage.setItem('sp_token',     data.access_token);
      localStorage.setItem('sp_token_exp', Date.now() + data.expires_in * 1000);
      if (data.refresh_token) localStorage.setItem('sp_refresh', data.refresh_token);
      if (data.scope) localStorage.setItem('sp_scope', data.scope);
      return true;
    }
    if (r.status >= 500 || r.status === 429) return null;
    /* un autre onglet a peut-être déjà renouvelé la connexion */
    if (localStorage.getItem('sp_refresh') !== refresh) return loadToken() ? true : null;
    if (data.error === 'invalid_grant') localStorage.removeItem('sp_refresh');
    return false;
  }

  function loadToken() {
    const t   = localStorage.getItem('sp_token');
    const exp = parseInt(localStorage.getItem('sp_token_exp') || 0);
    if (t && Date.now() < exp) { spToken = t; return true; }
    return false;
  }

  /* ═══════════════════════════════════════════════════════════════
     API WRAPPER
  ═══════════════════════════════════════════════════════════════ */

  let _spWhy = '', _spErr = 0, _spWait = 0, _spSlow = 0;   /* dernier code d'erreur, pause demandée par Spotify (429) */
  async function spFetch(path, method = 'GET', body = null, again) {
    if (!spToken) return null;
    if (method === 'GET' && Date.now() < _spWait) { _spErr = 429; return null; }
    if (!again && Date.now() > parseInt(localStorage.getItem('sp_token_exp') || 0) - 60000) await refreshToken();
    const opts = { method, headers: { Authorization: `Bearer ${spToken}` } };
    if (body) {
      opts.body = JSON.stringify(body);
      opts.headers['Content-Type'] = 'application/json';
    }
    let r;
    try { r = await fetch(`https://api.spotify.com/v1${path}`, opts); }
    catch (e) { _spErr = -1; return null; }
    if (r.status === 401) {
      /* v100 : la connexion dure 1 h → on la renouvelle et on recommence (avant : « Connecter Spotify » réapparaissait) */
      const ok = again ? false : await refreshToken();
      if (ok) return spFetch(path, method, body, true);
      if (ok === null) { _spErr = -1; return null; }
      _spErr = 401; spToken = null;
      localStorage.removeItem('sp_token');
      showConnectBtn();
      return null;
    }
    if (r.status === 429) {
      _spSlow = Math.min(60, (_spSlow || 3) * 2); _gap = Math.min(6000, _gap + 1500);
      _spWait = Date.now() + Math.min(120, parseInt(r.headers.get('Retry-After') || 0) || _spSlow) * 1000; _spErr = 429; return null;
    }
    _spErr = r.ok ? 0 : r.status; if (r.ok) _spSlow = 0;
    if (r.status === 204 || r.status === 202) return {};
    if (!r.ok) { _spWhy = ''; try { _spWhy = ((await r.json()).error || {}).reason || ''; } catch (e) {} return null; }
    return r.json().catch(() => ({}));
  }

  /* v100 : suivi espacé (avant : toutes les secondes → Spotify bloquait les demandes et tout passait à « Rien en lecture ») */
  let _loopT = null;
  function spLoop(ms) {
    clearTimeout(_loopT); spPollInterval = 1;
    _loopT = setTimeout(async () => {
      try { await pollNowPlaying(); } catch (e) { console.warn('[spotify]', e); }
      if (!spToken) { spPollInterval = null; return; }
      spLoop(document.hidden ? 12000 : _currentTrackId ? (_isPlaying ? _gap : Math.max(3000, _gap)) : 5000);
    }, ms == null ? 0 : ms);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && spToken && spPollInterval) spLoop(150); });
  /* v232 : retour sur la fenêtre (on vient de changer de titre dans l'appli Spotify) → on regarde tout de suite */
  let _foc = 0; window.addEventListener('focus', () => { if (spToken && spPollInterval && Date.now() - _foc > 1500) { _foc = Date.now(); spLoop(0); } });

  /* ═══════════════════════════════════════════════════════════════
     POLLING — /me/player
  ═══════════════════════════════════════════════════════════════ */

  let _bad = 0, _idleN = 0, _gap = 1500;   /* v233 : _gap = temps entre deux demandes ; s'allonge tout seul si Spotify dit « trop de demandes » */
  async function pollNowPlaying() {
    // Respect suspension window set by user actions
    if (typeof _pollSuspendUntil !== 'undefined' && Date.now() < _pollSuspendUntil) return;
    let data   = await spFetch('/me/player?additional_types=track,episode');   /* v233 : plus de « market » : depuis février 2026 Spotify y remplace le numéro du titre sans dire l'ancien (linked_from supprimé) → on aimait un autre numéro que celui de l'appli */
    const player = document.getElementById('sp-player');
    if (!player) return;
    if (!data) {   /* erreur passagère → on garde le morceau affiché */
      if (!spToken) return;
      _bad++;
      if (_spErr === 403) { player.classList.add('sp-idle'); spShowIdle('deny'); }
      else if (_bad >= 4 && !_currentTrackId && _spErr !== 429) { player.classList.add('sp-idle'); spShowIdle('net'); }
      return;
    }
    _bad = 0;
    /* v209 : la musique du site joue et Spotify est en pause → c'est elle qu'on montre */
    if (data.item && !data.is_playing) { let M = null; try { M = window.kcMusicState && window.kcMusicState('sp'); } catch (e) {} if (M && M.on && M.it && !M.paused) { player.classList.add('sp-idle'); spShowIdle(); return; } }
    if (!data.item && !data.currently_playing_type && _idleN++ % 3 === 0) {   /* réponse vide : 2e façon de demander */
      const d2 = await spFetch('/me/player/currently-playing?additional_types=track,episode');
      if (d2 && (d2.item || d2.currently_playing_type)) data = d2;
    }
    if (!data.item) {
      player.classList.add('sp-idle');
      spShowIdle(data.is_playing ? (data.currently_playing_type === 'ad' ? 'ad' : 'on') : undefined);
      return;
    }
    _idleN = 0;
    if (_siteMus) { const ph = document.querySelector('.sp-cover-placeholder'); if (ph) { ph.innerHTML = '<span class="ms" style="font-size:15px">music_note</span>'; ph.onclick = null; } ['sp-track', 'sp-artist'].forEach(i => { const x = document.getElementById(i); if (x) { x.onclick = null; x.style.cursor = ''; } }); }
    _siteMus = false; spZero(false); player.classList.remove('sp-site');
    player.classList.remove('sp-idle');

    const track = data.item;
    const lk = track.linked_from && track.linked_from.id, newId = lk || track.id;   /* le numéro d'origine : celui de ta playlist, de tes likes et de la file d'attente */
    /* v88 : réponse encore « d'avant le clic » → on garde l'affichage immédiat */
    if (Date.now() < _expectTrackUntil && newId !== _currentTrackId && (newId === _expectNotId || _leftIds.includes(newId))) return;   /* v232 : plusieurs « suivant » de suite → aucun des titres déjà passés ne revient */
    if (Date.now() < _expectPlayUntil && _expectPlay !== null && !!data.is_playing !== _expectPlay) return;
    _expectTrackUntil = 0; _expectPlayUntil = 0; _leftIds = []; _acceptAt = Date.now();
    _trackUrl = track.uri  || ''; _ctxUri = data.context?.uri || '';
    _albumUrl = track.album?.uri || track.show?.uri || '';
    _artistUrl = track.artists?.[0]?.uri || '';

    if (Date.now() > _trackFreezeUntil) {
      const tEl = document.getElementById('sp-track');
      const aEl = document.getElementById('sp-artist');
      tEl.textContent = track.name; tEl.title = track.name; aEl.title = '';
      tEl.style.cursor = _albumUrl ? 'pointer' : '';
      tEl.onclick = _albumUrl ? () => { location.href = _albumUrl; } : null;
      aEl.textContent = (track.artists || []).map(a => a.name).join(', ') || (track.show && track.show.name) || 'Podcast';
      aEl.style.cursor = _artistUrl ? 'pointer' : '';
      aEl.onclick = _artistUrl ? () => { location.href = _artistUrl; } : null;
    }

    const img  = document.getElementById('sp-cover');
    const ph   = document.querySelector('.sp-cover-placeholder');
    const imgs = track.album?.images || track.images || track.show?.images || [];
    const coverUrl = imgs[1]?.url || imgs[0]?.url || '';
    if (coverUrl) {
      if (img.src !== coverUrl) img.src = coverUrl;
      img.style.cssText = 'display:block!important;width:34px;height:34px;object-fit:cover;border-radius:7px;opacity:1;transition:opacity .2s;';
      ph.style.display = 'none';
    } else {
      img.style.display = 'none';
      ph.style.display  = 'flex';
    }

    if (data.is_playing && _wasRemote === false && window.kcMusicYield) window.kcMusicYield();   /* v211 : Spotify démarre → YouTube attend, à droite */
    _wasRemote = !!data.is_playing;
    _isPlaying = data.is_playing;
    document.getElementById('sp-play-icon').textContent = _isPlaying ? 'pause_circle' : 'play_circle';

    if (Date.now() > _seekFreezeUntil) _progressMs = data.progress_ms || 0;
    _durationMs   = track.duration_ms || 0;
    _shuffleState = data.shuffle_state || false;
    _repeatState  = data.repeat_state  || 'off';

    if (data.device) {
      if (!_volDragging && Date.now() > _volFreezeUntil) {
        _spVolume = data.device.volume_percent ?? 50;
        spUpdateVolUI(_spVolume);
      }
      const dtype = data.device.type?.toLowerCase() || '';
      const dicon = dtype.includes('phone')    ? 'smartphone'
                  : dtype.includes('computer') ? 'laptop'
                  : dtype.includes('tv')       ? 'tv'
                  :                              'devices';
      document.getElementById('sp-device-icon').textContent = dicon;
      document.getElementById('sp-device-name').textContent = data.device.name || '—';
    }

    spUpdateSeekUI();
    spUpdateToggleUI();
    spStartProgressTimer();

    if (newId !== _currentTrackId) {
      if (_curInfo && _curInfo.id === _currentTrackId && _curInfo.id) { _hist.push(_curInfo); if (_hist.length > 20) _hist.shift(); }
      _currentTrackId = newId;
      if (_spPanelOpen) spLoadQueue();
    }
    try { const l = JSON.stringify({ uri: track.uri || '', ctx: _ctxUri }); if (track.uri && l !== _lastS) { _lastS = l; localStorage.setItem('sp_last', l); } } catch (e) {}   /* v231 : pour relancer plus tard */
    _curInfo = { id: newId, name: track.name, artist: (track.artists || []).map(a => a.name).join(', ') || (track.show && track.show.name) || 'Podcast', cover: coverUrl };
    spPrefetchNext(newId);
    try { document.dispatchEvent(new CustomEvent('kc-sp-change')); } catch (e) {}
  }

  /* v134 : après « suivant » / « précédent », on redemande à Spotify toutes les 0,3 s jusqu'au nouveau morceau
     (avant : 3 essais seulement, puis le suivi normal toutes les 3 s → « ça prend beaucoup trop de temps ») */
  function spFastResync() {
    const run = ++_fastRun, t0 = Date.now(); let n = 0;
    const tick = async () => {
      if (run !== _fastRun) return;
      _pollSuspendUntil = 0;
      try { await _pollNowPlayingOriginal(); } catch (e) {}
      if (run !== _fastRun || _acceptAt >= t0) return;   /* Spotify a donné le nouveau morceau */
      if (++n < 12) setTimeout(tick, n < 6 ? 300 : 700);
    };
    tick();
  }

  /* ═══════════════════════════════════════════════════════════════
     UI HELPERS
  ═══════════════════════════════════════════════════════════════ */

  function spFmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function spUpdateSeekUI() {
    if (!_durationMs) return;
    const pct = Math.min(100, (_progressMs / _durationMs) * 100);
    document.getElementById('sp-seek-fill').style.width  = pct + '%';
    document.getElementById('sp-seek-thumb').style.left  = pct + '%';
    document.getElementById('sp-time-cur').textContent   = spFmtTime(_progressMs);
    document.getElementById('sp-time-total').textContent = spFmtTime(_durationMs);
  }

  function spUpdateVolUI(vol) {
    const slider = document.getElementById('sp-vol-slider');
    if (slider) { slider.value = vol; slider.style.setProperty('--val', vol + '%'); }
    const icon = document.getElementById('sp-vol-icon');
    if (icon) icon.textContent = vol === 0 ? 'volume_off' : vol < 40 ? 'volume_down' : 'volume_up';
  }

  function spUpdateToggleUI() {
    const sb = document.getElementById('sp-shuffle-btn');
    const rb = document.getElementById('sp-repeat-btn');
    const ri = document.getElementById('sp-repeat-icon');
    const rl = document.getElementById('sp-repeat-label');
    if (sb) sb.classList.toggle('active', _shuffleState);
    if (rb) rb.classList.toggle('active', _repeatState !== 'off');
    if (ri) ri.textContent = _repeatState === 'track' ? 'repeat_one' : 'repeat';
    if (rl) rl.textContent = _repeatState === 'track'   ? 'Une fois'
                           : _repeatState === 'context' ? 'Playlist'
                           :                              'Répéter';
  }

  function spStartProgressTimer() {
    clearInterval(_spProgressTimer);
    if (!_isPlaying) return;
    let at = Date.now();   /* v232 : temps réel (un onglet en arrière-plan ralentit les minuteurs), et la fin tombe juste */
    const step = () => {
      const n = Date.now(); _progressMs += n - at; at = n;
      if (_progressMs >= _durationMs) { if (_durationMs && spPollInterval && !spEndNext()) spLoop(250); return; }
      spUpdateSeekUI(); wait();
    };
    const wait = () => { const left = _durationMs - _progressMs; _spProgressTimer = setTimeout(step, left > 0 ? Math.min(500, left + 20) : 500); };
    wait();
  }
  /* v232 : le morceau est fini → le suivant (déjà connu) s'affiche tout de suite, Spotify confirme juste après.
     Avant : on attendait la prochaine demande, jusqu'à 3 s avec l'ancien titre. */
  function spEndNext() {
    if (!spToken || _siteMus || !_isPlaying || !_nextUp || _nextUpFor !== _currentTrackId || _repeatState === 'track' || _durationMs < 5000) return false;
    _expectNotId = _currentTrackId; _expectTrackUntil = Date.now() + 2500;
    spShowTrackNow(_nextUp);
    if (_curInfo) { _hist.push(_curInfo); if (_hist.length > 20) _hist.shift(); }
    _curInfo = _nextUp; _currentTrackId = _nextUp.id;
    _nextUp = _nextQ.shift() || null; _nextUpFor = _nextUp ? _currentTrackId : null; _nextUpAt = Date.now() - 25000; spPreCovers([_nextUp].concat(_nextQ.slice(0, 3)));
    _durationMs = 0; spResetProgressUI(); spQueueShift(); spFastResync();
    return true;
  }
  /* la liste « À suivre » ouverte avance d'un titre en même temps */
  function spQueueShift() { if (!_spPanelOpen || !_qLast || !_qLast.length || _qLast[0].id !== _currentTrackId) return; _qLast = _qLast.slice(1); _qLastKey = _qLast.map(x => x.id).join('|'); if (_qLast.length) spQueueDraw(); }

  function showConnectBtn() {
    document.getElementById('sp-connect-btn').style.display = 'flex';
    document.getElementById('sp-player').style.display      = 'none';
  }

  function showPlayer() {
    document.getElementById('sp-connect-btn').style.display = 'none';
    document.getElementById('sp-player').style.display      = 'flex';
  }

  /* ═══════════════════════════════════════════════════════════════
     PANEL (hover expand)
  ═══════════════════════════════════════════════════════════════ */

  /* v141 : un seul panneau pour tout le site. La ville (et tout autre lecteur) l'ouvre sous SON bouton avec spOpenAt(bouton). */
  let _spAnchor = null, _spLeaveT = null;
  const spBtn = () => (_spAnchor && _spAnchor.isConnected ? _spAnchor : document.getElementById('sp-expand-btn'));
  function spPlacePanel() {
    const btn = spBtn(), panel = document.getElementById('sp-panel'); if (!btn || !panel) return;
    const r = btn.getBoundingClientRect(); if (!r.height) return;
    const w = 320, left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)), top = Math.round(r.bottom + 8) + 'px';
    if (panel.style.left !== left + 'px') panel.style.left = left + 'px';
    if (panel.style.top !== top) panel.style.top = top;
  }
  function spNowUI() {
    const g = id => document.getElementById(id), t = g('sp-now-t'); if (!t) return;
    const st = window.spGetState(), im = g('sp-now-img');
    t.textContent = st.track || '—'; t.title = st.track || ''; g('sp-now-a').textContent = st.artist || '';
    if (st.cover) { if (im.src !== st.cover) im.src = st.cover; im.style.display = ''; } else im.style.display = 'none';
  }
  /* v142 : dans le panneau aussi, titre → morceau, artiste → artiste, pochette → album */
  document.addEventListener('click', e => {
    const x = e.target.closest && e.target.closest('#sp-now-t,#sp-now-a,.sp-now-cv'); if (!x) return;
    window.spOpenItem(x.id === 'sp-now-t' ? 'track' : x.id === 'sp-now-a' ? 'artist' : 'album');
  });
  function spOpenPanel(anchor) {
    const a = anchor && anchor.nodeType === 1 ? anchor : null;
    clearTimeout(_spLeaveT);
    if (_spPanelOpen && (a || null) === (_spAnchor || null)) return;
    if (_spPanelOpen) spBtn().classList.remove('open');
    _spAnchor = a; _spPanelOpen = true;
    const panel = document.getElementById('sp-panel');
    /* en plein écran (la ville), seul ce qui est dans l'élément agrandi est visible */
    const host = document.fullscreenElement && document.fullscreenElement !== document.documentElement ? document.fullscreenElement : document.body;
    if (panel.parentNode !== host) host.appendChild(panel);
    const sm = spSiteM(); spSiteSync(sm);
    panel.classList.toggle('sp-full', !!sm && !!a && a.id !== 'sp-player' && !a.closest('.cty-sp'));
    panel.classList.toggle('sp-any', !!a || !!sm); panel.classList.toggle('sp-tiny', !!(a && a.closest('.tiny')));
    spNowUI(); spPlacePanel();
    panel.style.display = 'block';
    /* v84 : petite animation d'ouverture (le panneau se déroule, puis « À suivre » défile titre par titre) */
    panel.classList.remove('sp-closing'); void panel.offsetWidth; panel.classList.add('sp-opening');
    spBtn().classList.add('open');
    if (sm && window.kcMusicBox) window.kcMusicBox();
    spLoadQueue();
  }

  function spClosePanel() {
    clearTimeout(_spLeaveT); _spPanelOpen = false;
    const panel = document.getElementById('sp-panel'), b = spBtn();
    if (b) b.classList.remove('open');
    if (!panel || panel.style.display === 'none') return;
    panel.classList.remove('sp-opening'); panel.classList.add('sp-closing');
    setTimeout(() => { if (!_spPanelOpen) { panel.style.display = 'none'; panel.classList.remove('sp-closing'); } }, 190);
  }
  const spLeaveSoon = () => { clearTimeout(_spLeaveT); _spLeaveT = setTimeout(() => { if (_seekDragging || _volDragging) { spLeaveSoon(); return; } spClosePanel(); }, 180); };
  window.spOpenAt = el => { if (_siteMus && !_currentTrackId && !spSiteM() && window.kcMusicShow) { window.kcMusicShow('click'); return; } spOpenPanel(el); };   /* YouTube : sa vidéo doit rester visible → son propre lecteur */
  window.spCloseSoon = spLeaveSoon;
  window.spCloseNow = () => { if (!_spPanelOpen) return false; spClosePanel(); return true; };
  window.spIsOpen = () => _spPanelOpen;
  document.addEventListener('kc-sp-change', () => { if (_spPanelOpen) setTimeout(spNowUI, 0); });
  document.addEventListener('pointerdown', e => {   /* au doigt : toucher à côté ferme */
    if (!_spPanelOpen) return; const p = document.getElementById('sp-panel'), b = spBtn();
    if (!(p && p.contains(e.target)) && !(b && b.contains(e.target)) && !(_siteMus && e.target.closest && e.target.closest('#sp-player,#kc-dlg'))) spClosePanel();
  }, true);

  window.spTogglePanel = spOpenPanel;

  /* ═══════════════════════════════════════════════════════════════
     SEEK — click + drag
  ═══════════════════════════════════════════════════════════════ */

  let _seekDragging = false;
  let _seekAbort    = null;

  let _seekPct = 0;
  function spSeekFromEvent(e, trackEl) {
    const rect = trackEl.getBoundingClientRect();
    const pct  = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    _seekPct = pct; _progressMs = Math.round(pct * _durationMs);
    _seekFreezeUntil = Date.now() + 4000;
    spUpdateSeekUI();
  }

  function spSendSeek() {
    if (_seekAbort) _seekAbort.abort();
    if (spSiteM()) { if (_durationMs) window.kcMusicSeek(_progressMs / 1000); else if (window.kcMusicSeekF) window.kcMusicSeekF(_seekPct); return; }   /* v225 : durée pas encore connue → on garde la part visée */
    _seekAbort = new AbortController();
    if (!spToken) return;
    fetch(`https://api.spotify.com/v1/me/player/seek?position_ms=${_progressMs}`, {
      method:  'PUT',
      headers: { Authorization: `Bearer ${spToken}` },
      signal:  _seekAbort.signal,
    }).catch(() => {});
  }

  window.spSeekClick = function (e) {
    spSeekFromEvent(e, e.currentTarget);
    spStartProgressTimer();
    spSendSeek();
  };

  /* ═══════════════════════════════════════════════════════════════
     VOLUME
  ═══════════════════════════════════════════════════════════════ */

  window.spVolumeInput = function (val) {
    _spVolume       = parseInt(val);
    _volDragging    = true;
    _volFreezeUntil = Date.now() + 4000;
    spUpdateVolUI(_spVolume);
    if (_volAbort) _volAbort.abort();
    _volAbort = new AbortController();
    if (!spToken) return;
    fetch(`https://api.spotify.com/v1/me/player/volume?volume_percent=${_spVolume}`, {
      method:  'PUT',
      headers: { Authorization: `Bearer ${spToken}` },
      signal:  _volAbort.signal,
    }).catch(() => {});
  };

  window.spVolumeCommit = function (val) {
    _volDragging    = false;
    _volFreezeUntil = Date.now() + 3000;
    if (_volAbort) _volAbort.abort();
    spFetch(`/me/player/volume?volume_percent=${val}`, 'PUT');
  };

  /* ═══════════════════════════════════════════════════════════════
     PLAYBACK CONTROLS — exposés globalement
  ═══════════════════════════════════════════════════════════════ */

  window.spShuffle = async function () {
    if (spSiteM()) { window.kcMusicCtl('shuffle','sp'); return; }
    _shuffleState = !_shuffleState;
    spUpdateToggleUI();
    await spFetch(`/me/player/shuffle?state=${_shuffleState}`, 'PUT');
    _nextUp = null; _nextQ = []; _nextUpFor = null; setTimeout(() => { if (_currentTrackId) spPrefetchNext(_currentTrackId); if (_spPanelOpen) spLoadQueue(); }, 500);   /* v232 : la suite n'est plus la même */
  };

  window.spRepeat = async function () {
    if (spSiteM()) { window.kcMusicCtl('repeat','sp'); return; }
    const states = ['off', 'context', 'track'];
    _repeatState = states[(states.indexOf(_repeatState) + 1) % 3];
    spUpdateToggleUI();
    await spFetch(`/me/player/repeat?state=${_repeatState}`, 'PUT');
  };

  /* ── Polling grace period — suspend polling after user action ── */
  let _pollSuspendUntil = 0;

  function spSuspendPoll(ms) {
    _pollSuspendUntil = Date.now() + ms;
  }

  // Wrap pollNowPlaying to respect the suspend window
  const _pollNowPlayingOriginal = pollNowPlaying;
  pollNowPlaying = function() {
    if (Date.now() < _pollSuspendUntil) return;
    return _pollNowPlayingOriginal();
  };

  /* ── Instant UI helpers ── */
  function spSetPlayIcon(playing) {
    const icon = document.getElementById('sp-play-icon');
    if (icon) icon.textContent = playing ? 'pause_circle' : 'play_circle';
    const i2 = document.getElementById('sp-now-pp'); if (i2 && icon) i2.textContent = icon.textContent;
  }

  function spResetProgressUI() {
    _progressMs = 0;
    const fill  = document.getElementById('sp-seek-fill');
    const thumb = document.getElementById('sp-seek-thumb');
    const cur   = document.getElementById('sp-time-cur');
    if (fill)  { fill.style.width = '0%'; fill.style.transition = 'none'; }
    if (thumb) { thumb.style.left = '0%'; thumb.style.transition = 'none'; }
    if (cur)   cur.textContent = '0:00';
    // Re-enable transition after reset
    requestAnimationFrame(() => {
      if (fill)  fill.style.transition  = '';
      if (thumb) thumb.style.transition = '';
    });
  }

  function spSetTrackLoading() {
    const tEl = document.getElementById('sp-track');
    const aEl = document.getElementById('sp-artist');
    const img = document.getElementById('sp-cover');
    const ph  = document.querySelector('.sp-cover-placeholder');
    if (tEl) tEl.textContent = 'Chargement…';
    if (aEl) aEl.textContent = '—';
    // Fade cover
    if (img) { img.style.opacity = '0.3'; }
    if (ph)  { ph.style.display  = 'none'; }
  }

  /* ── Schedule aggressive re-polls AFTER suspend window ── */
  function spScheduleResync(suspendMs) {
    // Poll right after the suspend window ends
    setTimeout(() => {
      _pollSuspendUntil = 0;
      pollNowPlaying();
    }, suspendMs + 50);
    setTimeout(() => pollNowPlaying(), suspendMs + 600);
    setTimeout(() => pollNowPlaying(), suspendMs + 1500);
  }

  /* ── PLAY / PAUSE ── */
  window.spotifyPlayPause = function () {
    /* v100 : c'est le lecteur du site qui joue → le bouton le commande lui */
    if (_siteMus && !_currentTrackId && window.kcMusicCtl && window.kcMusicCanCtl && window.kcMusicCanCtl('sp')) { window.kcMusicCtl('play','sp'); setTimeout(() => spShowIdle(), 250); return; }
    // 1. Snapshot for rollback
    const wasPlaying = _isPlaying;

    // 2. Instant UI update (< 1ms)
    _isPlaying = !wasPlaying;
    if (_isPlaying && window.kcMusicYield) window.kcMusicYield();
    spSetPlayIcon(_isPlaying);
    if (_isPlaying) spStartProgressTimer();
    else            clearInterval(_spProgressTimer);

    // 3. v88 : courte pause du suivi ; les réponses contraires sont ignorées 3 s (_expectPlay)
    _expectPlay = _isPlaying; _expectPlayUntil = Date.now() + 3000;
    try { document.dispatchEvent(new CustomEvent('kc-sp-change')); } catch (e) {}
    spSuspendPoll(250);

    // 4. Fire API in background — no await
    spFetch(_isPlaying ? '/me/player/play' : '/me/player/pause', 'PUT')
      .then(res => {
        if (res === null) {
          // API error → rollback
          _isPlaying = wasPlaying; _expectPlayUntil = 0;
          spSetPlayIcon(_isPlaying);
          try { document.dispatchEvent(new CustomEvent('kc-sp-change')); } catch (e) {}
          if (_isPlaying) spStartProgressTimer();
          else            clearInterval(_spProgressTimer);
          /* v91b : « aucun appareil actif » → on réveille un appareil Spotify */
          if (!wasPlaying) spWake();
        }
      });

    spScheduleResync(250);
  };

  /* ── NEXT ── */
  window.spotifyNext = function () {
    if (_siteMus && !_currentTrackId && window.kcMusicCtl && window.kcMusicCanCtl && window.kcMusicCanCtl('sp')) { window.kcMusicCtl('next','sp'); return; }
    // 1. Instant UI (v88 : le morceau suivant est déjà connu → affiché tout de suite)
    _isPlaying = true;
    spSetPlayIcon(true);
    if (Date.now() > _expectTrackUntil) _leftIds = [];
    _leftIds.push(_currentTrackId);
    _expectNotId = _currentTrackId; _expectTrackUntil = Date.now() + 4000;
    /* v134 : 2e appui rapide → le titre d'après est aussi connu (_nextQ) */
    if (_nextUp && _nextUpFor === _currentTrackId) {
      spShowTrackNow(_nextUp);
      if (_curInfo) { _hist.push(_curInfo); if (_hist.length > 20) _hist.shift(); }
      _curInfo = _nextUp; _currentTrackId = _nextUp.id;   /* le suivi compare avec ce nouveau morceau */
      _nextUp = _nextQ.shift() || null; _nextUpFor = _nextUp ? _currentTrackId : null; _nextUpAt = Date.now() - 25000; spPreCovers([_nextUp].concat(_nextQ.slice(0, 3)));
      spQueueShift();
    } else { spSetTrackLoading(); _nextUpFor = null; _nextUp = null; }
    spResetProgressUI();
    clearInterval(_spProgressTimer);
    spStartProgressTimer();

    // 2. Courte pause du suivi (les réponses « d'avant » sont ignorées)
    spSuspendPoll(250);

    // 3. Background API — dès que Spotify a répondu, on redemande vite le morceau en cours
    spFetch('/me/player/next', 'POST').then(res => {
      if (res === null) {
        // On error, force immediate resync
        _pollSuspendUntil = 0; _expectTrackUntil = 0;
        pollNowPlaying();
      } else spFastResync();
    });
  };

  /* ── PREV ── */
  window.spotifyPrev = function () {
    if (_siteMus && !_currentTrackId && window.kcMusicCtl && window.kcMusicCanCtl && window.kcMusicCanCtl('sp')) { window.kcMusicCtl('prev','sp'); return; }
    // 1. Instant UI (v88 : après 3 s de lecture, Spotify recommence le même morceau)
    const restart = _progressMs > 3500;
    _isPlaying = true;
    spSetPlayIcon(true);
    if (!restart) {
      _leftIds = []; _expectNotId = _currentTrackId; _expectTrackUntil = Date.now() + 4000; _nextUpFor = null;
      const h = _hist.pop();   /* v134 : le morceau d'avant est connu → affiché tout de suite */
      if (h) spShowTrackNow(h); else spSetTrackLoading();
    }
    spResetProgressUI();
    clearInterval(_spProgressTimer);
    spStartProgressTimer();

    // 2. Courte pause du suivi
    spSuspendPoll(250);

    // 3. Background API
    spFetch('/me/player/previous', 'POST').then(res => {
      if (res === null) {
        _pollSuspendUntil = 0; _expectTrackUntil = 0;
        pollNowPlaying();
      } else if (restart) spScheduleResync(0);
      else spFastResync();
    });
  };

  /* ═══════════════════════════════════════════════════════════════
     QUEUE
  ═══════════════════════════════════════════════════════════════ */

  /* v89 : « À suivre » apparaît titre par titre (1, 2, 3, 4) — la dernière liste connue s'affiche tout de suite,
     4 lignes fantômes pendant le chargement (le panneau ne change plus de taille), pas de nouveau rendu si la file n'a pas changé */
  let _qLast = null, _qLastKey = '';
  const QN = 10;   /* v214 : 5 titres visibles, les autres en descendant (10 en tout) */
  const qMap = q => (q || []).slice(0, QN).map(t => ({ id: t.id, uri: t.uri, name: t.name || '—', artist: (t.artists || []).map(a => a.name).join(', ') || (t.show && t.show.name) || '',
    cover: ((t.album && t.album.images) || t.images || []).slice(-1).map(i => i.url)[0] || '' }));
  function spQueueHTML(items) {
    const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return items.map((t, i) => `<button type="button" class="sp-queue-item" data-qi="${i}" style="--i:${Math.min(i, 6)}" title="Passer à ce titre">
        <span class="sp-queue-cv">${t.cover ? `<img src="${e(t.cover)}" alt="" loading="lazy">` : '<span class="ms">music_note</span>'}</span>
        <span class="sp-queue-info">
          <span class="sp-queue-name">${e(t.name)}</span>
          <span class="sp-queue-artist">${e(t.artist)}</span>
        </span>
        <span class="ms sp-queue-go">play_arrow</span>
      </button>`).join('');
  }
  let _qIO = null;
  function spSiteFill(list) {
    if (_qIO) _qIO.disconnect();
    const Q = _qLast; _qIO = new IntersectionObserver(E => { for (const e of E) { if (!e.isIntersecting) continue; const b = e.target, t = Q[+b.dataset.qi]; _qIO.unobserve(b); if (!t || (t.name !== '…' && t.cover)) continue;
      window.kcMusicMeta(t.id).then(m => { if (!m || !b.isConnected) return; t.name = m.t || t.name; t.cover = m.c || t.cover; t.artist = m.a || t.artist;
        b.querySelector('.sp-queue-name').textContent = t.name; b.querySelector('.sp-queue-artist').textContent = t.artist; if (t.cover) { const i = new Image(); i.alt = ''; i.src = t.cover; b.querySelector('.sp-queue-cv').replaceChildren(i); } }); } }, { root: list, rootMargin: '160px' });
    Q.forEach((t, i) => { if (t.name === '…' || !t.cover) _qIO.observe(list.children[i]); });
  }
  /* v141 : cliquer un titre de la file → on y va directement.
     v223 : UN SEUL ordre à Spotify (« joue ce titre »). Avant : « suivant » répété autant de fois que de lignes → on entendait un bout de chaque morceau, le son sautait.
       1. le titre fait partie de la playlist / de l'album en cours → on le lance dedans : la suite, l'aléatoire et « répéter » restent ;
       2. sinon (titre ajouté à la main, artiste, radio) → on lance ce titre puis le reste de la file affichée ;
       3. refusé par l'appareil → l'ancienne façon, son coupé pendant qu'on saute. */
  let _jump = 0;
  async function spJump(i) {
    const t = _qLast && _qLast[i]; if (!t) return;
    if (t.site != null) { window.kcMusicJump(t.site); return; }
    const me = ++_jump, L = _qLast.slice(i), was = _currentTrackId, vol = _spVolume;
    if (_curInfo && _curInfo.id) { _hist.push(_curInfo); if (_hist.length > 20) _hist.shift(); }
    _leftIds = []; _expectNotId = was; _expectTrackUntil = Date.now() + 5000; _nextUpFor = null; _isPlaying = true; spSetPlayIcon(true);
    _curInfo = { id: t.id, name: t.name, artist: t.artist, cover: t.cover }; _currentTrackId = t.id;
    spShowTrackNow(_curInfo); spResetProgressUI(); clearInterval(_spProgressTimer); spStartProgressTimer(); spSuspendPoll(1500);
    if (L.length > 1) { _qLast = L.slice(1); _qLastKey = _qLast.map(x => x.id).join('|'); spQueueDraw(); }   /* la liste avance tout de suite */
    const uri = t.uri || 'spotify:track:' + t.id, cx = /^spotify:(playlist|album|show):/.test(_ctxUri) ? _ctxUri : '';
    let ok = cx ? await spFetch('/me/player/play', 'PUT', { context_uri: cx, offset: { uri }, position_ms: 0 }) : null;
    if (me !== _jump) return;
    if (ok === null) ok = await spFetch('/me/player/play', 'PUT', { uris: L.map(x => x.uri || 'spotify:track:' + x.id), position_ms: 0 });
    if (me !== _jump) return;
    if (ok === null && _spErr !== 404) {
      const cut = await spFetch('/me/player/volume?volume_percent=0', 'PUT');
      for (let k = 0; k <= i && me === _jump; k++) if (await spFetch('/me/player/next', 'POST') === null) break;
      if (cut !== null) await spFetch('/me/player/volume?volume_percent=' + vol, 'PUT');
    } else if (ok === null) { _expectTrackUntil = 0; spWake(); return; }
    if (me !== _jump) return;
    spFastResync(); setTimeout(() => { if (me === _jump && _spPanelOpen) spLoadQueue(); }, 1400);
  }
  /* v223 : la liste déjà affichée est remplacée sans refaire son animation d'arrivée ni remonter en haut pour rien */
  function spQueueDraw() {
    const list = document.getElementById('sp-queue-list'); if (!list) return;
    list.classList.toggle('sp-still', !!list.querySelector('.sp-queue-item')); list.innerHTML = spQueueHTML(_qLast); list.scrollTop = 0;
  }
  async function spLoadQueue() {
    const list = document.getElementById('sp-queue-list');
    if (!list) return;
    const sm = spSiteM();
    if (sm) {   /* v210 : la liste vient du site ; titres et pochettes lus au fur et à mesure qu'on descend */
      _qLast = window.kcMusicQueue().slice(0, QN); _qLastKey = sm.qk;
      list.parentNode.hidden = !_qLast.length;
      spQueueDraw(); spSiteFill(list); return;
    }
    list.parentNode.hidden = false; if (_qLast && _qLast[0] && _qLast[0].site != null) { _qLast = null; _qLastKey = ''; }
    if (_qLast && _qLast.length) { if (!list.querySelector('.sp-queue-item')) spQueueDraw(); }
    else list.innerHTML = '<div class="sp-queue-skel"><i></i><i></i><i></i><i></i></div>';
    const data = await spFetch('/me/player/queue');
    if (!data || !data.queue || !data.queue.length) {
      _qLast = null; _qLastKey = '';
      list.innerHTML = '<div class="sp-queue-loading">File vide</div>';
      return;
    }
    const items = qMap(data.queue);
    const key = items.map(t => t.id).join('|');
    if (key === _qLastKey && list.querySelector('.sp-queue-item')) return;
    _qLast = items; _qLastKey = key;
    spQueueDraw();
  }

  /* ═══════════════════════════════════════════════════════════════
     EVENT WIRING (panel hover, seek drag) — après DOMContentLoaded
  ═══════════════════════════════════════════════════════════════ */

  function wireSpotifyEvents() {
    /* Panel hover */
    const expandBtn = document.getElementById('sp-expand-btn');
    const panel     = document.getElementById('sp-panel');

    if (expandBtn && panel) {
      const zero = () => document.getElementById('sp-player').classList.contains('sp-zero');
      const openTop = e => { if (_siteMus && !spSiteM()) { if (window.kcMusicShow) window.kcMusicShow(e && e.type === 'click' ? 'click' : 'hover'); return; } if (!zero()) spOpenPanel(null); };
      expandBtn.addEventListener('mouseenter', openTop); expandBtn.addEventListener('click', openTop);
      /* v84 : survoler la pochette ou le titre ouvre aussi le panneau (après un court instant) */
      let _spHoverT = null;
      document.querySelectorAll('#sp-player .sp-cover-wrap, #sp-player .sp-info, #sp-player .sp-track-info').forEach(el => {
        el.addEventListener('mouseenter', () => { clearTimeout(_spHoverT); _spHoverT = setTimeout(openTop, 350); });
        el.addEventListener('mouseleave', () => { clearTimeout(_spHoverT); if (_spPanelOpen) spLeaveSoon(); });
      });
      expandBtn.addEventListener('mouseleave', spLeaveSoon);
      panel.addEventListener('mouseenter', () => clearTimeout(_spLeaveT));
      panel.addEventListener('mouseleave', spLeaveSoon);
      const ql = document.getElementById('sp-queue-list');
      if (ql) ql.addEventListener('click', e => { const b = e.target.closest('[data-qi]'); if (b) spJump(+b.dataset.qi); });
      window.addEventListener('resize', () => { if (_spPanelOpen) spPlacePanel(); });
    }

    /* Seek drag */
    const seekTrack = document.getElementById('sp-seek-track');
    if (seekTrack) {
      /* v138 : toute la bande autour de la barre (≈ 26 px de haut) sert à la saisir ; temps visé affiché au survol */
      const tip = document.createElement('span'); tip.className = 'k138-seek-tip'; seekTrack.appendChild(tip);
      const ft = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
      const showTip = ev => { const r = seekTrack.getBoundingClientRect(), p = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); tip.style.left = p * 100 + '%'; tip.textContent = ft(p * _durationMs); };
      seekTrack.addEventListener('mousemove', showTip);
      document.addEventListener('mousemove', ev => { if (_seekDragging) showTip(ev); });
      seekTrack.addEventListener('mousedown', function (e) {
        _seekDragging = true; seekTrack.classList.add('drag'); e.preventDefault();
        clearInterval(_spProgressTimer);
        spSeekFromEvent(e, this);
        const onMove = ev => {
          if (!_seekDragging) return;
          spSeekFromEvent(ev, document.getElementById('sp-seek-track'));   // v138 : l'ordre part au relâchement (moins d'appels à Spotify)
        };
        const onUp = () => {
          _seekDragging = false; seekTrack.classList.remove('drag');
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup',   onUp);
          spSendSeek();
          spStartProgressTimer();
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup',   onUp);
      });
    }
  }

  /* ═══════════════════════════════════════════════════════════════
     ACCÈS POUR LE JEU « MA VILLE » (12 nov. 2026) : lecteur dans la ville
     window.spGetState() = état en lecture seule · window.spSeekTo(0..1) = aller à une position
  ═══════════════════════════════════════════════════════════════ */
  window.spGetState = function () {
    const t = document.getElementById('sp-track'), a = document.getElementById('sp-artist'), img = document.getElementById('sp-cover');
    return { on: !!spToken, site: _siteMus, has: !!_currentTrackId, track: t ? t.textContent : '', artist: a ? a.textContent : '',
             cover: img && img.style.display !== 'none' && img.src && !/\/$/.test(img.src) ? img.src : '',
             playing: _isPlaying, pos: _progressMs, dur: _durationMs, vol: _spVolume,
             shuffle: _shuffleState, repeat: _repeatState,
             dev: (document.getElementById('sp-device-name') || {}).textContent || '',
             devIc: (document.getElementById('sp-device-icon') || {}).textContent || 'devices' };
  };
  // 14 nov. 2026 : file « À suivre » pour le panneau du lecteur de la ville
  window.spGetQueue = async function () {
    if (!spToken) return [];
    const data = await spFetch('/me/player/queue');
    return qMap(data && data.queue);
  };
  window.spSeekTo = function (frac) {
    if ((!spToken && !spSiteM()) || !_durationMs) return;
    _progressMs = Math.round(Math.max(0, Math.min(1, frac)) * _durationMs);
    _seekFreezeUntil = Date.now() + 2500;
    spUpdateSeekUI(); spStartProgressTimer(); spSendSeek();
  };

  /* ═══════════════════════════════════════════════════════════════
     BOOT
  ═══════════════════════════════════════════════════════════════ */

  async function init() {
    wireSpotifyEvents();

    if (new URLSearchParams(window.location.search).has('code')) {
      await handleCallback();
    } else if (loadToken()) {
      showPlayer();
      spLoop();
    } else if (localStorage.getItem('sp_refresh')) {
      const go = async n => {
        const ok = await refreshToken();
        if (ok) { showPlayer(); spLoop(); }
        else { showConnectBtn(); if (ok === null && n < 8) setTimeout(() => { if (!spToken) go(n + 1); }, 15000); }   /* pas d'Internet au démarrage → on réessaie */
      };
      await go(0);
    } else {
      showConnectBtn();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
