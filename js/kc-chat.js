/* ═══════════ Kiné+ v132 — messages privés entre amis (10 déc. 2026) ═══════════
   kcChatOpen(id?, {course:1}?) : fenêtre #kch (liste des conversations ↔ une conversation).
   Serveur : supabase/messages.sql (send_message, list_conversations, list_messages, mark_messages_read,
   count_unread_messages, delete_message). Un cours envoyé ici est publié en « Privé » (ou garde sa visibilité
   s'il était déjà partagé) et arrive aussi dans « Cours reçus ».
   Temps réel : petit signal Realtime « kc-dm-<id> » (sans le texte) → l'autre recharge ; sinon toutes les 10 s.
   Utilise les fonctions de social.js : _rpc, socialInit, socialIsLogged, _socialCoursePayload, socialOpenCourse… */
(function () {
'use strict';
const D = document, $ = id => D.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const C = { view: 'list', other: null, friend: null, msgs: [], convs: null, friends: null, unread: 0, err: null, missing: false, poll: 0, ch: null, out: {}, busy: false };
const me = () => { try { const u = window.kcSbUser && window.kcSbUser(); return u ? u.id : null; } catch (e) { return null; } };
const rpc = (f, a) => (typeof _rpc === 'function' ? _rpc(f, a) : Promise.reject(new Error('Comptes non disponibles')));
const nameOf = p => (p && (p.display_name || p.username)) || '?';
const av = (p, s) => { try { return typeof gamAvatarSVG === 'function' ? gamAvatarSVG(p && p.avatar, s) : ''; } catch (e) { return ''; } };
const isMissing = e => /could not find the function|PGRST202|does not exist|schema cache/i.test((e && e.message) || '');
const errTxt = e => {
  const m = (e && e.message) || '';
  if (/not_friends/.test(m)) return 'Vous n’êtes plus amis : impossible d’écrire.';
  if (/too_fast/.test(m)) return 'Doucement : trop de messages d’un coup, attends un peu.';
  if (/empty/.test(m)) return 'Message vide.';
  return m || 'Erreur inconnue';
};
function when(t) {
  const d = new Date(t), n = new Date();
  const hm = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === n.toDateString()) return hm;
  const y = new Date(n); y.setDate(n.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'hier ' + hm;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
function dayLabel(t) {
  const d = new Date(t), n = new Date(), y = new Date(n); y.setDate(n.getDate() - 1);
  if (d.toDateString() === n.toDateString()) return 'Aujourd’hui';
  if (d.toDateString() === y.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/* ───────── fenêtre ───────── */
function panel() {
  let p = $('kch');
  if (p) return p;
  p = D.createElement('div'); p.id = 'kch'; p.className = 'kch'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Messages'); p.setAttribute('translate', 'no');
  D.body.appendChild(p);
  p.addEventListener('click', onClick);
  p.addEventListener('keydown', onKey);
  p.addEventListener('input', e => { if (e.target.matches('.kch-in')) grow(e.target); if (e.target.matches('.kch-pk-q')) drawPicker(e.target.value); });
  requestAnimationFrame(() => p.classList.add('open'));
  return p;
}
function close() {
  const p = $('kch'); if (!p) return;
  p.classList.remove('open'); setTimeout(() => p.remove(), 180);
  clearInterval(C.poll); C.poll = 0; C.view = 'list'; C.other = null;
}
function grow(t) { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }

window.kcChatOpen = async function (id, o) {
  o = o || {};
  if (typeof _socialDemo !== 'undefined' && _socialDemo) { if (typeof showNotif === 'function') showNotif('Les messages marchent avec un vrai compte (pas dans l’aperçu).', 'info'); return; }
  try { if (typeof socialInit === 'function') await socialInit(); } catch (e) { /* rien */ }
  if (!(typeof socialIsLogged === 'function' && socialIsLogged())) {
    if (typeof socialOpenAuth === 'function') socialOpenAuth('login');
    if (typeof showNotif === 'function') showNotif('Connecte-toi pour écrire à tes amis', 'info');
    return;
  }
  panel();
  listenMine();
  if (id) await openThread(id, o.course); else await openList();
};
window.kcChatClose = close;
window.kcChatUnread = () => C.unread;

/* ───────── liste des conversations ───────── */
async function openList() {
  C.view = 'list'; C.other = null; clearInterval(C.poll); C.poll = 0;
  drawList();
  try {
    const [cv, fr] = await Promise.all([rpc('list_conversations'), C.friends ? Promise.resolve(null) : rpc('list_friends')]);
    C.convs = cv || []; if (fr) C.friends = fr.friends || []; C.missing = false; C.err = null;
  } catch (e) { C.missing = isMissing(e); C.err = errTxt(e); }
  setUnread((C.convs || []).reduce((a, x) => a + (+x.unread || 0), 0));
  if (C.view === 'list') drawList();
}
function head(t, back) {
  return `<div class="kch-h">${back ? '<button class="kch-ib" data-k="back" title="Retour" aria-label="Retour"><span class="ms">arrow_back</span></button>' : '<span class="kch-hic"><span class="ms">chat</span></span>'}${t}<button class="kch-ib" data-k="close" title="Fermer" aria-label="Fermer"><span class="ms">close</span></button></div>`;
}
function missingHtml() {
  return `<div class="kch-empty"><span class="ms">build</span><b>La messagerie n’est pas encore activée</b><p>Il faut lancer une seule fois le fichier <code>supabase/messages.sql</code> dans Supabase (SQL Editor → Run), comme pour le Drive commun.</p></div>`;
}
function drawList() {
  const p = $('kch'); if (!p) return;
  let body;
  if (C.missing) body = missingHtml();
  else if (C.convs == null) body = '<div class="kch-load"><span class="kch-dots"><i></i><i></i><i></i></span></div>';
  else {
    const withConv = new Set(C.convs.map(x => x.friend && x.friend.id));
    const others = (C.friends || []).filter(f => !withConv.has(f.id));
    body = (C.convs.length ? C.convs.map(x => {
      const l = x.last || {}, mine = l.from === me(), txt = l.body ? l.body : l.has_course ? '📘 Cours envoyé' : '';
      return `<button class="kch-cv${x.unread ? ' new' : ''}" data-k="open" data-id="${esc(x.friend.id)}"><span class="kch-av">${av(x.friend, 40)}</span><span class="kch-cvt"><b>${esc(nameOf(x.friend))}</b><small>${mine ? 'Toi : ' : ''}${esc(txt)}</small></span><span class="kch-cvr"><time>${esc(when(l.created_at))}</time>${x.unread ? `<i>${x.unread}</i>` : ''}</span></button>`;
    }).join('') : '<div class="kch-empty sm"><span class="ms">forum</span><b>Aucune conversation</b><p>Choisis un ami ci-dessous pour lui écrire ou lui envoyer un cours en privé.</p></div>')
      + (others.length ? `<div class="kch-sec">Écrire à…</div>${others.map(f => `<button class="kch-cv" data-k="open" data-id="${esc(f.id)}"><span class="kch-av">${av(f, 34)}</span><span class="kch-cvt"><b>${esc(nameOf(f))}</b><small>@${esc(f.username || '')}</small></span><span class="ms kch-go">edit</span></button>`).join('')}` : '')
      + (!C.convs.length && !(C.friends || []).length ? '<p class="kch-p">Ajoute d’abord des amis (Amis &amp; classement → Ajouter des amis).</p>' : '');
    if (C.err && !C.missing) body = `<div class="kch-empty sm"><span class="ms">wifi_off</span><b>Impossible de charger</b><p>${esc(C.err)}</p><button class="kch-btn" data-k="reload">Réessayer</button></div>`;
  }
  p.innerHTML = head('<b class="kch-t">Messages</b>') + `<div class="kch-list">${body}</div>`;
}

/* ───────── une conversation ───────── */
async function openThread(id, wantCourse) {
  C.view = 'thread'; C.other = id; C.msgs = []; C.friend = null;
  const f = (C.friends || []).find(x => x.id === id) || ((C.convs || []).find(x => x.friend && x.friend.id === id) || {}).friend;
  C.friend = f || null;
  drawThread(true);
  if (!C.friend) { try { C.friend = await rpc('get_user_profile', { p_user: id }); } catch (e) { /* rien */ } drawHead(); }
  await loadMsgs(true);
  clearInterval(C.poll); C.poll = setInterval(() => { if (C.view === 'thread' && !D.hidden) loadMsgs(); }, 10000);
  if (wantCourse) openPicker();
}
async function loadMsgs(first) {
  const id = C.other; if (!id) return;
  try {
    const a = await rpc('list_messages', { p_other: id, p_before: null, p_limit: 80 });
    if (C.other !== id) return;
    const sig = m => m.map(x => x.id + (x.read_at ? 'r' : '')).join(',');
    const changed = sig(a || []) !== sig(C.msgs);
    C.msgs = a || []; C.missing = false; C.err = null;
    if (changed || first) drawMsgs(first);
    if (C.msgs.some(m => m.from === id && !m.read_at)) {
      rpc('mark_messages_read', { p_other: id }).then(() => { const cv = (C.convs || []).find(x => x.friend && x.friend.id === id); if (cv) cv.unread = 0; refreshUnread(); }).catch(() => {});
    }
  } catch (e) { C.missing = isMissing(e); C.err = errTxt(e); if (first || C.missing) drawMsgs(true); }
}
function drawHead() {
  const h = D.querySelector('#kch .kch-who'); if (!h) return;
  h.innerHTML = C.friend ? `<span class="kch-av">${av(C.friend, 30)}</span><span><b>${esc(nameOf(C.friend))}</b><small>@${esc(C.friend.username || '')}</small></span>` : '<span><b>…</b></span>';
}
function drawThread() {
  const p = $('kch'); if (!p) return;
  p.innerHTML = head('<button class="kch-who" data-k="prof" title="Voir son profil"></button>', true)
    + '<div class="kch-msgs" aria-live="polite"><div class="kch-load"><span class="kch-dots"><i></i><i></i><i></i></span></div></div>'
    + `<div class="kch-comp"><button class="kch-ib kch-att" data-k="att" title="Envoyer un de mes cours en privé" aria-label="Envoyer un cours"><span class="ms">library_add</span></button><textarea class="kch-in" rows="1" maxlength="2000" placeholder="Écris un message…" aria-label="Message"></textarea><button class="kch-send" data-k="send" title="Envoyer (Entrée)" aria-label="Envoyer"><span class="ms">send</span></button></div>`;
  drawHead();
  setTimeout(() => { const t = p.querySelector('.kch-in'); if (t && matchMedia('(pointer:fine)').matches) t.focus(); }, 60);
}
function courseCard(c, mine) {
  if (!c) return '<div class="kch-cc gone"><span class="ms">block</span><span>Ce cours n’est plus partagé.</span></div>';
  const sp = /^(Cartes mentales|Carte mentale)$/.test(c.subject || '') ? 'map' : /^Flashcards$/.test(c.subject || '') ? 'fc' : '';
  return `<div class="kch-cc"><span class="kch-cci"><span class="ms">${sp === 'map' ? 'account_tree' : sp === 'fc' ? 'style' : 'menu_book'}</span></span><span class="kch-cct"><b>${esc(c.title)}</b><small>${c.subject ? esc(c.subject) : ''}${sp ? '' : (c.subject ? ' · ' : '') + (c.question_count || 0) + ' question' + ((c.question_count || 0) > 1 ? 's' : '')}${c.has_fiche ? ' · fiche' : ''}</small></span>${mine ? '' : `<button class="kch-btn pri" data-k="course" data-id="${esc(c.id)}">Ouvrir</button>`}</div>`;
}
function drawMsgs(toBottom) {
  const box = D.querySelector('#kch .kch-msgs'); if (!box) return;
  if (C.missing) { box.innerHTML = missingHtml(); return; }
  if (C.err && !C.msgs.length) { box.innerHTML = `<div class="kch-empty sm"><span class="ms">wifi_off</span><b>Impossible de charger</b><p>${esc(C.err)}</p><button class="kch-btn" data-k="retry">Réessayer</button></div>`; return; }
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  const my = me(); let day = '', h = '';
  const pend = C.out[C.other] || [];
  if (!C.msgs.length && !pend.length) h = `<div class="kch-empty sm"><span class="ms">waving_hand</span><b>Dis bonjour à ${esc(nameOf(C.friend))} !</b><p>Tu peux aussi lui envoyer un cours en privé avec <span class="ms" style="font-size:16px;vertical-align:-3px">library_add</span>.</p></div>`;
  C.msgs.concat(pend).forEach((m, i, A) => {
    const dl = dayLabel(m.created_at); if (dl !== day) { day = dl; h += `<div class="kch-day">${esc(dl)}</div>`; }
    const mine = m.from === my, nx = A[i + 1], last = !nx || nx.from !== m.from || new Date(nx.created_at) - new Date(m.created_at) > 300000;
    h += `<div class="kch-m${mine ? ' me' : ''}${last ? ' last' : ''}${m._pend ? ' pend' : ''}${m._fail ? ' fail' : ''}" data-id="${esc(m.id)}">
      <div class="kch-b">${m.course ? courseCard(m.course, mine) : ''}${m._course ? courseCard(m._course, true) : ''}${m.body ? `<div class="kch-tx">${esc(m.body).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>')}</div>` : ''}</div>
      ${last ? `<div class="kch-meta">${m._fail ? '<span class="kch-fail">Pas envoyé · <button data-k="resend" data-id="' + esc(m.id) + '">réessayer</button></span>' : m._pend ? 'Envoi…' : esc(when(m.created_at)) + (mine && m.read_at ? ' · Lu' : '')}</div>` : ''}
      ${mine && !m._pend ? `<button class="kch-del" data-k="del" data-id="${esc(m.id)}" title="Supprimer ce message" aria-label="Supprimer ce message"><span class="ms">delete</span></button>` : !mine && !m._pend ? `<button class="kch-del" data-kcrep="message|${esc(m.id)}|${esc(String(m.body || 'Cours envoyé').slice(0, 80))}" title="Signaler ce message" aria-label="Signaler ce message"><span class="ms">flag</span></button>` : ''}
    </div>`;
  });
  box.innerHTML = h;
  if (toBottom || atBottom) box.scrollTop = box.scrollHeight;
}

/* ───────── envoyer ───────── */
async function send(text, courseObj, pendId) {
  const to = C.other; if (!to) return;
  text = String(text || '').trim();
  if (!text && !courseObj) return;
  const id = pendId || 'p' + Date.now().toString(36);
  const list = C.out[to] = C.out[to] || [];
  let pm = list.find(x => x.id === id);
  if (!pm) { pm = { id, from: me(), body: text, created_at: new Date().toISOString(), _pend: 1, _course: courseObj ? { title: courseObj.name, subject: ({ subject: 'Matière', annale: 'Annale', fc: 'Flashcards', map: 'Carte mentale' }[courseObj.kind] || ''), question_count: courseObj.kind === 'fc' || courseObj.kind === 'map' ? 0 : courseObj.n } : null, _src: courseObj }; list.push(pm); }
  pm._pend = 1; pm._fail = 0; drawMsgs(true);
  try {
    let cid = null;
    if (courseObj) cid = await publishPrivate(courseObj);
    const m = await rpc('send_message', { p_to: to, p_body: text, p_course_id: cid });
    C.out[to] = (C.out[to] || []).filter(x => x !== pm);
    if (m) C.msgs.push(m);
    if (C.other === to) drawMsgs(true);
    ping(to);
    if (courseObj && typeof showNotif === 'function') showNotif(({ subject: 'Matière', annale: 'Annale', fc: 'Flashcards', map: 'Carte mentale' }[courseObj.kind] || 'Cours') + ' envoyé' + (courseObj.kind === 'fc' || courseObj.kind === 'subject' || courseObj.kind === 'annale' || courseObj.kind === 'map' ? (courseObj.kind === 'fc' ? 'es' : 'e') : '') + ' en privé à ' + nameOf(C.friend), 'ok');
  } catch (e) {
    pm._pend = 0; pm._fail = 1; if (C.other === to) drawMsgs(true);
    if (isMissing(e)) { C.missing = true; drawMsgs(true); }
    else if (typeof showNotif === 'function') showNotif(errTxt(e), 'err');
  }
}
/* publie ce qu'on envoie : « Privé », sauf si c'est déjà partagé (on garde alors sa visibilité).
   v133 : un cours, une annale, une matière entière, un paquet de flashcards ou une carte mentale */
function payloadOf(o) {
  const K = o.kind || 'course', fs = typeof folders !== 'undefined' ? folders : [];
  if (K === 'subject') { const p = typeof _socialSubjectPayload === 'function' ? _socialSubjectPayload(o.id) : null; return p && { cid: 'mt_' + o.id, title: o.name, subject: o.name, p }; }
  if (K === 'fc') {
    const cs = (typeof concepts !== 'undefined' ? concepts : []).filter(c => o.id === '__none__' ? !c.folderId : c.folderId === o.id).filter(c => c.term);
    return { cid: 'fc_' + o.id, title: o.name, subject: 'Flashcards', p: { v: 4, kind: 'fcdeck', deck: { name: o.name }, course: { name: o.name }, subject: { name: 'Flashcards' }, questions: [], fiche: '', flashcards: [], cards: cs.map(c => ({ term: c.term, definition: c.definition || '', keywords: c.keywords || [] })) } };
  }
  if (K === 'map') {
    let d = null; try { d = typeof ls === 'function' ? ls('kcu_map_' + o.id, null) : JSON.parse(localStorage.getItem('kcu_map_' + o.id) || 'null'); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.items)) return null;
    return { cid: 'map_' + o.id, title: o.name, subject: 'Cartes mentales', p: { v: 4, kind: 'map', map: { name: o.name, items: d.items }, course: { name: o.name }, subject: { name: 'Cartes mentales' }, questions: [], fiche: '', flashcards: [] } };
  }
  const c = (typeof courses !== 'undefined' ? courses : []).find(x => x.id === o.id);
  const p = typeof _socialCoursePayload === 'function' ? _socialCoursePayload(o.id) : null;
  if (!c || !p) return null;
  if (K === 'annale') { const f = fs.find(x => x.id === c.folderId); p.annale = { name: f ? f.name : '' }; }
  return { cid: c.id, title: c.name, subject: p.subject.name, p };
}
async function publishPrivate(o) {
  if (typeof o === 'string') o = { kind: 'course', id: o };
  const x = payloadOf(o);
  if (!x) throw new Error('Introuvable (supprimé ?)');
  const p = x.p;
  const empty = o.kind === 'map' ? !(p.map.items || []).length : o.kind === 'fc' ? !(p.cards || []).length : (!p.questions.length && !p.fiche && !(p.flashcards || []).length && !(p.courses || []).length);
  if (empty) throw new Error('C’est vide : rien à envoyer.');
  if (JSON.stringify(p).length > 1900000) throw new Error('Trop gros pour être envoyé (beaucoup d’images ?).');
  let vis = 'private';
  try { const mine = await rpc('list_my_shared_courses'); const ex = (mine || []).find(y => y.client_id === x.cid); if (ex && ex.visibility) vis = ex.visibility; } catch (e) { /* rien */ }
  const card = await rpc('publish_course', { p_client_id: x.cid, p_title: x.title, p_subject: x.subject, p_visibility: vis, p_payload: p });
  try { if (typeof _soc !== 'undefined') _soc.mine = null; } catch (e) { /* rien */ }
  return card.id;
}

/* ───────── choisir quoi envoyer (v133 : onglets bien visibles) ───────── */
let PK = null, PKT = 'course';
const PTABS = [['course', 'menu_book', 'Un cours (QCM)'], ['subject', 'folder', 'Une matière entière'], ['annale', 'history_edu', 'Une annale'], ['fc', 'style', 'Des flashcards'], ['map', 'account_tree', 'Une carte mentale']];
const PNOTE = { course: 'ses questions, sa fiche et ses flashcards', subject: 'tous les cours de la matière, rangés dans leurs dossiers', annale: 'les questions de l’annale (elle arrive dans ses Annales)', fc: 'toutes les cartes du dossier', map: 'la carte mentale entière' };
function openPicker() {
  const p = $('kch'); if (!p) return;
  const old = p.querySelector('.kch-pk'); if (old) { old.remove(); PK = null; return; }
  const k = D.createElement('div'); k.className = 'kch-pk k133-pk';
  k.innerHTML = `<div class="kch-pkh"><b>Envoyer à ${esc(nameOf(C.friend))}</b><button class="kch-ib" data-k="pkx" aria-label="Fermer"><span class="ms">close</span></button></div>
    <div class="k133-pkt" role="tablist">${PTABS.map(t => `<button type="button" role="tab" data-k="pkt" data-t="${t[0]}"><span class="ms">${t[1]}</span>${t[2]}</button>`).join('')}</div>
    <label class="kch-pks"><span class="ms">search</span><input class="kch-pk-q" placeholder="Chercher…" autocomplete="off"></label>
    <div class="kch-pkl"></div><p class="kch-pkn"></p>`;
  p.appendChild(k); PK = k; drawPicker('');
  setTimeout(() => { const q = k.querySelector('.kch-pk-q'); if (q) q.focus(); }, 50);
}
function pkItems(q) {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const has = t => !q || norm(t).includes(norm(q));
  const qs = typeof questions !== 'undefined' ? questions : [], fs = typeof folders !== 'undefined' ? folders : [], cs = typeof courses !== 'undefined' ? courses : [];
  const isA = f => !!f && (f.type === 'annales' || f.isAnnale);
  const cnt = {}; qs.forEach(x => { cnt[x.courseId] = (cnt[x.courseId] || 0) + 1; });
  const pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
  if (PKT === 'course' || PKT === 'annale') {
    return cs.filter(c => { const f = fs.find(x => x.id === c.folderId); return (PKT === 'annale') === isA(f) && has(c.name + ' ' + (f ? f.name : '')); })
      .sort((a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0)).slice(0, 120)
      .map(c => { const f = fs.find(x => x.id === c.folderId); return { id: c.id, name: c.name, n: cnt[c.id] || 0, ic: PKT === 'annale' ? 'history_edu' : 'menu_book', sub: (f ? f.name + ' · ' : '') + pl(cnt[c.id] || 0, 'question') }; });
  }
  if (PKT === 'subject') {
    return fs.filter(f => !isA(f) && has(f.name)).map(f => { const L = cs.filter(c => c.folderId === f.id), n = L.reduce((t, c) => t + (cnt[c.id] || 0), 0); return { id: f.id, name: f.name, n, ic: 'folder', sub: pl(L.length, 'cours').replace('courss', 'cours') + ' · ' + pl(n, 'question') }; }).filter(x => x.n > 0 || true);
  }
  if (PKT === 'fc') {
    const cf = typeof conceptFolders !== 'undefined' ? conceptFolders : [], cc = typeof concepts !== 'undefined' ? concepts : [];
    const L = cf.map(f => ({ id: f.id, name: f.name || 'Dossier', n: cc.filter(c => c.folderId === f.id).length }));
    const none = cc.filter(c => !c.folderId || !cf.some(f => f.id === c.folderId)).length; if (none) L.push({ id: '__none__', name: 'Sans dossier', n: none });
    return L.filter(x => x.n && has(x.name)).map(x => Object.assign(x, { ic: 'style', sub: pl(x.n, 'carte') }));
  }
  let idx = []; try { idx = typeof ls === 'function' ? ls('kcu_maps', []) : JSON.parse(localStorage.getItem('kcu_maps') || '[]'); } catch (e) { idx = []; }
  return (idx || []).filter(m => m && has(m.name)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).map(m => ({ id: m.id, name: m.name || 'Carte', n: m.n || 0, ic: 'account_tree', sub: pl(m.n || 0, 'idée') }));
}
function drawPicker(q) {
  if (!PK) return;
  PK.querySelectorAll('[data-k="pkt"]').forEach(b => b.classList.toggle('on', b.dataset.t === PKT));
  const list = pkItems(q);
  PK.querySelector('.kch-pkl').innerHTML = list.length ? list.map(c => `<button class="kch-pki" data-k="pick" data-id="${esc(c.id)}" data-n="${c.n}" data-nm="${esc(c.name)}"><span class="ms">${c.ic}</span><span><b translate="no">${esc(c.name)}</b><small>${esc(c.sub)}</small></span><span class="ms">send</span></button>`).join('') : '<p class="kch-pkn">Rien à envoyer ici.</p>';
  PK.querySelector('.kch-pkn:last-child').textContent = `Seul ${nameOf(C.friend)} le reçoit : ${PNOTE[PKT]}. Il peut l’ajouter chez lui en un clic. Ton éventuel petit mot part avec.`;
}

/* ───────── clics / clavier ───────── */
function onClick(e) {
  const b = e.target.closest('[data-k]'); if (!b) return;
  const k = b.dataset.k;
  if (k === 'close') close();
  else if (k === 'back') openList();
  else if (k === 'reload') openList();
  else if (k === 'retry') loadMsgs(true);
  else if (k === 'open') openThread(b.dataset.id);
  else if (k === 'prof') { if (C.other && typeof socialOpenFriend === 'function') socialOpenFriend(C.other); }
  else if (k === 'send') { const t = D.querySelector('#kch .kch-in'); if (!t) return; const v = t.value; t.value = ''; grow(t); send(v); t.focus(); }
  else if (k === 'att') openPicker();
  else if (k === 'pkx') { if (PK) PK.remove(); PK = null; }
  else if (k === 'pkt') { PKT = b.dataset.t; const q = PK && PK.querySelector('.kch-pk-q'); drawPicker(q ? q.value : ''); }
  else if (k === 'pick') {
    const o = { kind: PKT, id: b.dataset.id, name: b.dataset.nm, n: +b.dataset.n || 0 };
    const t = D.querySelector('#kch .kch-in'), v = t ? t.value : ''; if (t) { t.value = ''; grow(t); }
    if (PK) PK.remove(); PK = null;
    send(v, o);
  }
  else if (k === 'course') { if (typeof socialOpenCourse === 'function') socialOpenCourse(b.dataset.id); }
  else if (k === 'resend') { const pm = (C.out[C.other] || []).find(x => x.id === b.dataset.id); if (pm) send(pm.body, pm._src, pm.id); }
  else if (k === 'del') {
    const id = b.dataset.id;
    const ask = typeof kcConfirm === 'function' ? kcConfirm('Supprimer ce message ? Il disparaît aussi chez ton ami.', { ok: 'Supprimer', danger: true }) : Promise.resolve(true);
    ask.then(ok => { if (!ok) return; rpc('delete_message', { p_id: id }).then(() => { C.msgs = C.msgs.filter(m => m.id !== id); drawMsgs(); ping(C.other); }).catch(er => { if (typeof showNotif === 'function') showNotif(errTxt(er), 'err'); }); });
  }
}
function onKey(e) {
  if (e.key === 'Escape') { e.stopPropagation(); if (PK) { PK.remove(); PK = null; return; } close(); return; }
  if (e.target.matches && e.target.matches('.kch-in') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault(); const t = e.target, v = t.value; t.value = ''; grow(t); send(v);
  }
  e.stopPropagation();   /* les raccourcis du site ne se déclenchent pas pendant qu'on écrit */
}

/* ───────── temps réel (un simple signal, jamais le texte) + pastilles ───────── */
function sb() { try { return window.kcSb && window.kcSb(); } catch (e) { return null; } }
function listenMine() {
  const s = sb(), id = me(); if (!s || !id || (C.ch && C.chFor === id)) return;
  try {
    if (C.ch) { s.removeChannel(C.ch); C.ch = null; }
    C.chFor = id;
    C.ch = s.channel('kc-dm-' + id, { config: { broadcast: { self: false } } });
    C.ch.on('broadcast', { event: 'new' }, ({ payload }) => {
      const from = payload && payload.from;
      if ($('kch') && C.view === 'thread' && from === C.other) loadMsgs();
      else if ($('kch') && C.view === 'list') openList();
      else refreshUnread(true);
    });
    /* v216 : défi en direct (kc-duel.js) reçu d'un ami */
    C.ch.on('broadcast', { event: 'duel' }, ({ payload }) => { if (payload && window.kcDuelInvite) window.kcDuelInvite(payload); });
    C.ch.subscribe();
  } catch (e) { /* le site marche sans */ }
}
const OUTCH = {};
const ping = to => window.kcSignal(to, 'new', {});
window.kcSignal = function (to, event, data) {
  const s = sb(), id = me(); if (!s || !to || !id) return;
  try {
    let ch = OUTCH[to];
    const go = () => ch.send({ type: 'broadcast', event, payload: Object.assign({}, data, { from: id }) }).catch(() => {});
    if (!ch) { ch = OUTCH[to] = s.channel('kc-dm-' + to); ch.subscribe(st => { if (st === 'SUBSCRIBED') go(); }); }
    else go();
  } catch (e) { /* rien */ }
}
/* v205 (26 déc. 2026) : le nombre de messages non lus se voit partout — à côté de chaque ami ([data-kcu]), menu de gauche, barre du bas,
   barre du haut (#kcu-top, seulement quand il y en a) et cloche de l'accueil. */
const BY = {};
window.kcChatUnreadOf = id => BY[id] || 0;
window.kcChatBadge = id => `<i class="kcu-n" data-kcu="${esc(id)}"${BY[id] ? '' : ' hidden'}>${cap(BY[id])}</i>`;
function cap(n) { return n > 99 ? '99+' : n || ''; }
function fillBy() { Object.keys(BY).forEach(k => delete BY[k]); (C.convs || []).forEach(x => { if (x.friend && +x.unread > 0) BY[x.friend.id] = +x.unread; }); }
function paint() {
  const n = C.unread;
  const put = (b, v) => { const t = String(cap(v)); if (b.hidden === !v && b.textContent === t) return; const pop = v && b.textContent !== t; b.hidden = !v; b.textContent = t; if (pop) { b.classList.remove('kcu-pop'); void b.offsetWidth; b.classList.add('kcu-pop'); } };
  D.querySelectorAll('.kch-badge').forEach(b => put(b, n));
  D.querySelectorAll('[data-kcu]').forEach(b => put(b, BY[b.dataset.kcu] || 0));
  const nav = $('nav-social');
  if (nav) { let b = nav.querySelector('.kcu-n'); if (!b) { b = D.createElement('i'); b.className = 'kcu-n kcu-nav'; b.hidden = true; nav.appendChild(b); } put(b, n); }
  const bar = D.querySelector('header.topbar .fr');
  if (bar) {
    let t = $('kcu-top');
    if (n && !t) { t = D.createElement('button'); t.type = 'button'; t.id = 'kcu-top'; t.className = 'ib'; t.innerHTML = '<span class="ms">chat</span><i class="kcu-n" hidden></i>'; t.onclick = () => window.kcChatOpen(); bar.insertBefore(t, bar.firstChild); }
    if (t) { t.style.display = n ? '' : 'none'; const l = n + ' message' + (n > 1 ? 's' : '') + ' non lu' + (n > 1 ? 's' : ''); t.title = l; t.setAttribute('aria-label', l); put(t.querySelector('.kcu-n'), n); }
  }
}
function setUnread(n) {
  C.unread = Math.max(0, n | 0);
  fillBy(); paint();
  try { if (typeof _socialUpdateBadges === 'function') _socialUpdateBadges(); } catch (e) { /* rien */ }
  try { if (window.kcBell) window.kcBell(); } catch (e) { /* rien */ }
}
let lastN = -1;
async function refreshUnread(notify) {
  if (!(typeof socialIsLogged === 'function' && socialIsLogged())) { if (C.unread) { C.convs = null; setUnread(0); } return; }
  try {
    const n = await rpc('count_unread_messages');
    /* de qui viennent-ils ? seulement quand le nombre a changé */
    if (n !== C.unread || (n && !Object.keys(BY).length)) { try { if (n) C.convs = (await rpc('list_conversations')) || []; else (C.convs || []).forEach(x => { x.unread = 0; }); } catch (e) { /* le total suffit */ } }
    if (notify && n > C.unread && typeof showNotif === 'function' && !$('kch')) {
      const w = (C.convs || []).find(x => x.unread); showNotif(w ? 'Nouveau message de ' + nameOf(w.friend) : 'Nouveau message d’un ami', 'info');
    }
    setUnread(n); lastN = n;
  } catch (e) { /* SQL pas encore lancé : pas de pastille */ }
}
/* au démarrage (une fois connecté), toutes les minutes et au retour sur l'onglet */
let boot = 0;
function tick() {
  if (typeof socialIsLogged === 'function' && socialIsLogged()) { listenMine(); refreshUnread(lastN >= 0); }
}
setTimeout(function first() { if (++boot > 20) return; if (typeof socialIsLogged === 'function' && socialIsLogged()) tick(); else setTimeout(first, 3000); }, 4000);
setInterval(() => { if (!D.hidden) tick(); }, 60000);
let back = 0; D.addEventListener('visibilitychange', () => { if (!D.hidden && Date.now() - back > 15000) { back = Date.now(); tick(); } });
window._kchDbg = C; window._kchSet = setUnread;
})();
