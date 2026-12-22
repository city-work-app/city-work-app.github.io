/* ════════════════════════════════════════════════════════════════════════
   mindmap-review.js — réviser ses cartes mentales (v101, 3 déc. 2026)
   1. KM.review(id) : choix du mode — Quiz, De mémoire, Range les idées (plein écran .kmr), Idées cachées (sur la carte, mindmap.js)
   2. Les questions sont fabriquées avec la carte elle-même (aucune IA) : qui va avec quoi, quelle branche, l'intrus, la note
   3. Répétition espacée : meta.rv = {lv, due, at, b} (b = niveau au début du jour) ; KM.hubReview() = bloc « À réviser » de l'accueil
   4. XP : +2 par bonne réponse, +10 si ≥ 80 % sur au moins 5 (KM.mapXP : 60 XP par carte et par jour) ; l'argent de la ville = XP × 20
   window.kxGain(xp) : les deux pastilles « XP / argent » (cartes mentales, flashcards, examen blanc).
   ════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const KM = window.KM = window.KM || {};
const D = document, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Number(n || 0).toLocaleString('fr-FR');
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const plu = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

/* ───────── Récompenses ───────── */
window.kxGain = function (xp) {
  if (!(xp > 0)) return '';
  const m = xp * (typeof CITY_XP_MONEY !== 'undefined' ? CITY_XP_MONEY : 20);
  return '<div class="kx-gain"><div><span class="ms f">bolt</span><b>+' + nf(xp) + '</b><small>XP gagnée</small></div><button type="button" onclick="showScreen(\'city\')" title="Ouvrir Ma ville"><span class="ms f">toll</span><b>+' + nf(m) + ' §</b><small>pour Ma ville</small></button></div>';
};
KM.gainHTML = xp => window.kxGain(xp);

/* ───────── Répétition espacée ───────── */
const STEPS = [1, 3, 7, 15, 30, 60, 120];
const day = t => { const d = t == null ? new Date() : new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const plus = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return day(d); };
const diff = due => Math.round((new Date(due + 'T12:00') - new Date(day() + 'T12:00')) / 864e5);
KM.revDone = function (id, pct, n) {
  const m = KM.metaOf(id); if (!m) return '';
  const r = m.rv || { lv: 0 }, t = day();
  if (r.at !== t) { r.b = r.lv || 0; r.bp = -1; }
  if (pct >= r.bp) { r.bp = pct; r.lv = Math.max(0, Math.min(STEPS.length - 1, r.b + (pct >= 85 ? 1 : pct >= 60 ? 0 : -1))); if (pct >= 85 && !r.n) r.lv = 1; }
  r.at = t; r.n = (r.n || 0) + 1; r.due = plus(pct < 60 ? 1 : STEPS[r.lv]); m.rv = r; KM.saveIndex();
  return nextTxt(r.due);
};
const nextTxt = due => { const k = diff(due); return 'Prochaine révision ' + (k <= 1 ? 'demain' : 'dans ' + k + ' jours'); };
function dueMaps() {
  const a = KM.index().filter(m => (m.n || 0) >= 4 && !m.fin);
  const due = a.filter(m => m.rv && m.rv.due && diff(m.rv.due) <= 0).sort((x, y) => (x.rv.due < y.rv.due ? -1 : 1));
  const fresh = a.filter(m => !m.rv).sort((x, y) => (y.fav ? 1 : 0) - (x.fav ? 1 : 0) || (y.updated || 0) - (x.updated || 0));
  const next = a.filter(m => m.rv && m.rv.due && diff(m.rv.due) > 0).sort((x, y) => (x.rv.due < y.rv.due ? -1 : 1));
  return { a, due, fresh, next };
}
KM.dueMaps = dueMaps;
/* v178 : même bloc du jour que QCM, Annales et Flashcards */
KM.hubReview = function () {
  const K = window.k178, X = dueMaps(), M = KM.index();
  if (!M.length) return K.day({ t: 'Aucune carte pour l’instant', s: 'Organise un cours en idées reliées, puis révise en les retrouvant.', btn: '<button class="btn btn-p" data-hub="add"><span class="ms">add</span>Commencer</button>' });
  const st = KM.mapStat(M.filter(m => !m.fin)), L = X.due.concat(X.fresh), nd = X.due.length, nx = X.next[0];
  return K.day({
    ok: st.ok, mid: st.mid, nw: st.nw,
    t: nd ? K.pl(nd, 'carte mentale', 'cartes mentales') + ' à revoir aujourd’hui' : X.fresh.length ? K.pl(X.fresh.length, 'carte mentale', 'cartes mentales') + ' à découvrir' : X.a.length ? 'Tout est à jour' : 'Rien à réviser pour l’instant',
    s: L.length ? '2 XP par idée retrouvée, et de l’argent pour ta ville' : nx ? nextTxt(nx.rv.due) : 'Il faut au moins 4 idées dans une carte pour la réviser.',
    btn: L.length ? '<button class="btn btn-p" data-hub="rev" data-v="' + esc(L[0].id) + '"><span class="ms">play_arrow</span>Commencer</button>' : ''
  });
};
/* « Tout réviser » d'un dossier : une carte après l'autre, celles à revoir d'abord */
let QL = null;
KM.reviewAll = function (ids) {
  const X = dueMaps(), I = new Set(ids), L = X.due.concat(X.fresh, X.next).filter(m => I.has(m.id)).map(m => m.id);
  if (!L.length) { KM.toast('Il faut au moins 4 idées dans une carte pour la réviser.', 'error'); return; }
  QL = L.slice(1); ask(L[0]);
};

/* ───────── Lecture de la carte ───────── */
function load(id) {
  const m = KM.metaOf(id), d = m && KM.readJSON('kcu_map_' + id, null); if (!d) return null;
  const N = (d.items || []).filter(i => i.k === 'node' && String(i.t || '').trim()), by = new Map(N.map(n => [n.id, n])), K = new Map();
  N.forEach(n => { if (n.p && by.has(n.p)) { if (!K.has(n.p)) K.set(n.p, []); K.get(n.p).push(n); } });
  K.forEach(a => a.sort((x, y) => (x.o || 0) - (y.o || 0)));
  const kids = x => K.get(x.id) || [], path = n => { const o = []; let p = n.p && by.get(n.p), g = 0; while (p && g++ < 12) { o.unshift(p.t); p = p.p && by.get(p.p); } return o; };
  const dep = n => path(n).length, under = (n, p) => { let g = 0; while (n && g++ < 12) { if (n.id === p.id) return true; n = n.p && by.get(n.p); } return false; };
  return { id, m, N, by, kids, path, dep, under, P: N.filter(n => kids(n).length) };
}
const cut = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function distract(T, ok, bad, n, like) {
  const no = new Set(bad.map(x => nrm(x.t))), seen = new Set(), dl = like ? T.dep(like) : 0;
  return shuf(T.N).filter(x => { const k = nrm(x.t); if (!k || no.has(k) || seen.has(k) || !ok(x)) return false; seen.add(k); return true; })
    .sort((a, b) => Math.abs(T.dep(a) - dl) - Math.abs(T.dep(b) - dl) + (Math.random() - .5) * .9).slice(0, n);
}
function quizOf(T, max) {
  const Q = [], add = (q, sub, good, bad, why) => { if (bad.length < 2) return; const o = shuf([good].concat(bad.slice(0, 3)).map((t, i) => ({ t: cut(t, 170), ok: i === 0 }))); Q.push({ q, sub, o, why }); };
  T.P.forEach(p => {
    const K = T.kids(p), pth = T.path(p).join(' › '), sib = p.p ? T.P.filter(x => x !== p && T.dep(x) === T.dep(p)) : [];
    const one = shuf(K)[0];
    add('Qu’est-ce qui va avec « ' + cut(p.t, 130) + ' » ?', pth, one.t, distract(T, x => !T.under(x, p) && !T.under(p, x), K, 3, one).map(x => x.t), K.map(k => k.t));
    if (p.p && sib.length >= 2) { const c = shuf(K)[0]; add('« ' + cut(c.t, 150) + ' » : dans quelle partie ?', T.path(p).slice(0, 1).join(''), p.t, distract(T, x => sib.includes(x) && !T.kids(x).some(k => nrm(k.t) === nrm(c.t)), [p], 3, p).map(x => x.t), [T.path(c).concat(c.t).join(' › ')]); }
    if (K.length >= 3) { const x = distract(T, y => !T.under(y, p) && !T.under(p, y), K, 1, one)[0]; if (x) add('Trouve l’intrus dans « ' + cut(p.t, 130) + ' »', pth, x.t, shuf(K).slice(0, 3).map(k => k.t), ['« ' + x.t + ' » va avec « ' + (T.path(x).slice(-1)[0] || '') + ' »']); }
  });
  T.N.forEach(n => { if (n.note && n.p && n.note.length > 25 && !nrm(n.note).includes(nrm(n.t))) add('À quelle idée correspond cette note ?', cut(n.note, 260), n.t, distract(T, x => x !== n && x.p, [n], 3, n).map(x => x.t), [n.t]); });
  return shuf(Q).slice(0, max);
}
const memoOf = T => shuf(T.P.filter(p => T.kids(p).length >= 2 && T.kids(p).length <= 10 && T.kids(p).every(k => k.t.length <= 160))).slice(0, 6);
function sortOf(T) {
  const G = T.P.filter(p => T.kids(p).filter(k => T.kids(k).length).length >= 2).sort((a, b) => T.dep(a) - T.dep(b))[0]; if (!G) return null;
  const B = shuf(T.kids(G).filter(k => T.kids(k).length)).slice(0, 5), L = [], seen = new Set();
  B.forEach((b, i) => T.kids(b).forEach(k => { const z = nrm(k.t); if (!seen.has(z)) { seen.add(z); L.push({ t: k.t, b: i }); } }));
  return L.length >= 4 ? { t: G.t, B: B.map(b => b.t), L: shuf(L).slice(0, 14) } : null;
}

/* ───────── Choix du mode ───────── */
KM.review = function (id) { QL = null; ask(id); };
function ask(id) {
  const T = load(id); if (!T) { KM.toast('Carte introuvable.', 'error'); return; }
  if (T.N.length < 4 || !T.P.length) { KM.toast('Ajoute au moins 4 idées reliées à ta carte pour pouvoir la réviser.', 'error'); return; }
  const q = quizOf(T, 12).length, me = memoOf(T).length, so = sortOf(T);
  const row = (k, ic, t, d, on) => '<button class="kmr-m" data-k="' + k + '"' + (on ? '' : ' disabled') + '><span class="ms">' + ic + '</span><span><b>' + t + '</b><small>' + (on ? d : 'Il faut une carte un peu plus remplie') + '</small></span><span class="ms">chevron_right</span></button>';
  KM.dialog({
    title: 'Réviser cette carte',
    html: '<p class="km-dlg-sub" translate="no">' + esc(T.m.name) + '</p><div class="kmr-ms">' + row('quiz', 'quiz', 'Quiz', plu(q, 'question') + ' à choix, créées avec ta carte', q >= 3) + row('memo', 'psychology', 'De mémoire', 'Retrouve toutes les idées d’une branche', me) + row('sort', 'category', 'Range les idées', 'Chaque idée dans la bonne branche', so) + row('hide', 'visibility_off', 'Idées cachées', 'Sur la carte : clique pour révéler', true) + '</div>',
    onMount(w, close) { w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; close(); if (b.dataset.k === 'hide') { const S = KM.state(); if (!S.B || S.B.id !== id || D.body.dataset.screen !== 'mindmap-editor') KM.openBoard(id); setTimeout(() => KM.hidden(), 60); } else start(T, b.dataset.k); }); }
  });
}

/* ───────── Partie ───────── */
let R = null;
function start(T, mode) {
  end0();
  const L = mode === 'quiz' ? quizOf(T, 12) : mode === 'memo' ? memoOf(T) : [1];
  R = { T, mode, L, i: 0, ok: 0, n: 0, xp: 0, miss: [], el: D.createElement('div'), lock: false, so: mode === 'sort' ? sortOf(T) : null };
  R.el.className = 'kmr'; R.el.setAttribute('role', 'dialog'); R.el.setAttribute('aria-modal', 'true'); R.el.setAttribute('translate', 'no');
  R.el.innerHTML = '<header><button data-k="x" aria-label="Fermer"><span class="ms">close</span></button><div class="kmr-bar"><i></i></div><span class="kmr-xp"><span class="ms f">bolt</span><b>0</b> XP</span></header><main></main>';
  D.body.appendChild(R.el); D.addEventListener('keydown', key, true); R.el.addEventListener('click', click);
  requestAnimationFrame(() => R && R.el.classList.add('on')); draw();
}
function end0() { if (!R) return; D.removeEventListener('keydown', key, true); R.el.remove(); R = null; }
const count = n => { if (typeof kcCountKind === 'function') kcCountKind('m', n); };   /* v143 : objectif du jour */
function gain(k, n) { R.n += n; R.ok += k; count(n); if (k) { const x = KM.mapXP(R.T.id, k * 2); R.xp += x; const b = R.el.querySelector('.kmr-xp b'); b.textContent = R.xp; if (x) { b.parentElement.classList.remove('up'); void b.offsetWidth; b.parentElement.classList.add('up'); } } }
const main = () => R.el.querySelector('main');
function prog() { const t = R.mode === 'sort' ? R.so.L.length : R.L.length, d = R.mode === 'sort' ? R.so.L.length - (R.q ? R.q.length : R.so.L.length) : R.i; R.el.querySelector('.kmr-bar i').style.width = Math.min(100, Math.max(0, d / t * 100)) + '%'; }
function draw() {
  R.lock = false;
  if (R.mode === 'sort') return drawSort();
  if (R.i >= R.L.length) return finish();
  prog(); const q = R.L[R.i];
  if (R.mode === 'quiz') {
    main().innerHTML = '<div class="kmr-c">' + (q.sub ? '<p class="kmr-sub">' + esc(q.sub) + '</p>' : '') + '<h2>' + esc(q.q) + '</h2><div class="kmr-o">' + q.o.map((o, i) => '<button data-k="o" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o.t) + '</span></button>').join('') + '</div><div class="kmr-f"></div></div>';
    return;
  }
  const K = R.T.kids(q); R.f = new Set();
  main().innerHTML = '<div class="kmr-c"><p class="kmr-sub">' + esc(R.T.path(q).join(' › ')) + '</p><h2>' + esc(q.t) + '</h2><p class="kmr-hint">Retrouve les ' + K.length + ' idées de cette branche. Quelques mots suffisent.</p><form class="kmr-in"><input type="text" autocomplete="off" spellcheck="false" placeholder="Écris une idée"><button type="submit" class="btn btn-p">Valider</button></form><div class="kmr-s">' + K.map((k, i) => '<div data-s="' + i + '"><em>' + (i + 1) + '</em><span></span></div>').join('') + '</div><div class="kmr-f"><button class="btn btn-g" data-k="give">Je ne sais plus, montre-moi</button></div></div>';
  const f = main().querySelector('form'), inp = f.querySelector('input'); setTimeout(() => inp.focus(), 60);
  f.addEventListener('submit', e => {
    e.preventDefault(); if (R.lock) return; const v = inp.value.trim(); if (!v) return;
    const i = best(v, K, R.f);
    if (i < 0) { f.classList.remove('no'); void f.offsetWidth; f.classList.add('no'); inp.select(); return; }
    R.f.add(i); const s = main().querySelector('[data-s="' + i + '"]'); s.className = 'ok'; s.querySelector('span').textContent = K[i].t; inp.value = ''; gain(1, 0);
    if (R.f.size === K.length) memoEnd(K);
  });
}
/* la réponse écrite ressemble-t-elle à une des idées ? (accents, fautes et mots oubliés tolérés) */
function lev(a, b) { if (Math.abs(a.length - b.length) > 4) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
const STOP = new Set('le la les un une des de du d l et ou en a au aux par pour avec dans sur est sont el los las una unos del y o con por para que the of and to in on is are'.split(' '));
const words = s => { const w = nrm(s).split(' ').filter(Boolean), k = w.filter(x => !STOP.has(x)); return k.length ? k : w; };
function best(v, K, done) {
  const a = words(v); let bi = -1, bs = 0;
  K.forEach((k, i) => {
    if (done.has(i)) return; const b = words(k.t); if (!b.length) return;
    const same = (x, y) => x === y || (x.length > 3 && y.length > 3 && (lev(x, y) <= (Math.max(x.length, y.length) > 7 ? 2 : 1) || (x.length > 4 && (y.startsWith(x) || x.startsWith(y)))));
    const hit = b.filter(y => a.some(x => same(x, y))).length, mine = a.filter(x => b.some(y => same(x, y))).length;
    const s = nrm(v) === nrm(k.t) ? 2 : (hit / b.length) * .6 + (mine / a.length) * .4, need = b.length <= 2 ? .75 : .52;
    if (mine / a.length >= .5 && s >= need && s > bs) { bs = s; bi = i; }
  });
  return bi;
}
function memoEnd(K) {
  R.lock = true; const miss = K.length - R.f.size; R.n += K.length; count(K.length);
  K.forEach((k, i) => { if (!R.f.has(i)) { const s = main().querySelector('[data-s="' + i + '"]'); s.className = 'ko'; s.querySelector('span').textContent = k.t; } });
  if (miss) R.miss.push([R.L[R.i].t, K.filter((k, i) => !R.f.has(i)).map(k => k.t)]);
  main().querySelector('form').hidden = true;
  foot(!miss, miss ? R.f.size + ' sur ' + K.length : 'Tout est là !');
}
function foot(ok, t, why) { const f = main().querySelector('.kmr-f'); f.className = 'kmr-f ' + (ok ? 'ok' : 'ko'); f.innerHTML = '<div><b>' + t + '</b>' + (why ? '<small>' + esc(why) + '</small>' : '') + '</div><button class="btn btn-p" data-k="next">Continuer</button>'; const b = f.querySelector('button'); b.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); }
function pickO(i) {
  if (R.lock) return; const q = R.L[R.i], o = q.o[i]; if (!o) return; R.lock = true; const B = main().querySelectorAll('[data-k="o"]');
  B.forEach((b, j) => { b.disabled = true; if (q.o[j].ok) b.classList.add('ok'); else if (j === i) b.classList.add('ko'); else b.classList.add('off'); });
  gain(o.ok ? 1 : 0, 1); if (!o.ok) { R.miss.push([q.q, [q.o.find(x => x.ok).t]]); if (!q.again) R.L.push(Object.assign({}, q, { o: shuf(q.o), again: 1 })); }
  foot(o.ok, o.ok ? 'Exact' : 'Pas tout à fait', q.why && q.why.length ? cut(q.why.join(' · '), 260) : '');
}
function drawSort() {
  const S = R.so; if (!R.q) { R.q = S.L.slice(); R.cols = S.B.map(() => []); }
  prog(); if (!R.q.length) return finish();
  const x = R.q[0];
  main().innerHTML = '<div class="kmr-c wide"><p class="kmr-sub">' + esc(S.t) + '</p><h2 class="kmr-card">' + esc(x.t) + '</h2><p class="kmr-hint">Où va cette idée ?</p><div class="kmr-cols" style="--n:' + S.B.length + '">' + S.B.map((b, i) => '<button data-k="col" data-i="' + i + '"><b><kbd>' + (i + 1) + '</kbd>' + esc(b) + '</b>' + R.cols[i].map(c => '<span class="' + (c[1] ? 'ok' : 'ko') + '">' + esc(cut(c[0], 60)) + '</span>').join('') + '</button>').join('') + '</div></div>';
}
function pickCol(i) {
  if (R.lock || !R.q.length || i >= R.so.B.length) return; R.lock = true; const x = R.q.shift(), ok = x.b === i, C = main().querySelectorAll('[data-k="col"]');
  C[x.b].classList.add('ok'); if (!ok) { C[i].classList.add('ko'); R.miss.push([x.t, [R.so.B[x.b]]]); }
  R.cols[x.b].push([x.t, ok]); gain(ok ? 1 : 0, 1); setTimeout(() => { if (R && R.mode === 'sort') { R.lock = false; drawSort(); } }, ok ? 420 : 1300);
}
function finish() {
  const pct = R.n ? Math.round(R.ok / R.n * 100) : 0, T = R.T;
  if (R.n >= 5 && pct >= 80) R.xp += KM.mapXP(T.id, 10);
  const nx = R.n >= 3 ? KM.revDone(T.id, pct, R.n) : '', X = dueMaps(), o = QL ? KM.metaOf(QL[0]) : X.due.concat(X.fresh).find(m => m.id !== T.id), seen = new Set();
  const miss = R.miss.filter(m => { const k = m[0] + m[1]; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  R.over = true; R.el.querySelector('.kmr-bar i').style.width = '100%';
  main().innerHTML = '<div class="kmr-c kmr-end"><div class="kmr-ring" style="--p:' + pct + '"><b>' + pct + '%</b></div><h2>' + (pct >= 85 ? 'Très bien !' : pct >= 60 ? 'Bien, continue' : 'À revoir demain') + '</h2><p class="kmr-hint">' + R.ok + ' sur ' + R.n + (nx ? ' · ' + nx : '') + '</p>' +
    (R.xp ? window.kxGain(R.xp) : '<p class="kmr-hint">Tu as déjà gagné le maximum d’XP du jour sur cette carte.</p>') +
    (miss.length ? '<div class="kmr-miss"><h3>À revoir</h3>' + miss.map(m => '<div><b>' + esc(cut(m[0], 140)) + '</b><span>' + esc(cut(m[1].join(' · '), 220)) + '</span></div>').join('') + '</div>' : '') +
    '<div class="kmr-a"><button class="btn btn-g" data-k="again">Recommencer</button><button class="btn btn-g" data-k="open">Voir la carte</button>' + (o ? '<button class="btn btn-p" data-k="other" data-v="' + esc(o.id) + '">Carte suivante</button>' : '<button class="btn btn-p" data-k="x">Terminer</button>') + '</div></div>';
  if (typeof gamConfetti === 'function' && pct >= 85) try { gamConfetti(); } catch (e) { /* rien */ }
}
function quit() { const id = R && R.T.id; end0(); if (D.body.dataset.screen === 'mindmap' && window.renderMindMapHub) window.renderMindMapHub(); return id; }
function click(e) {
  const b = e.target.closest('[data-k]'); if (!b || !R) return; const k = b.dataset.k;
  if (k === 'x') { if (!R.over && R.n && typeof kcConfirm === 'function') kcConfirm('Arrêter la révision ? Ton XP est gardée.', { ok: 'Arrêter' }).then(y => { if (y) quit(); }); else quit(); }
  else if (k === 'o') pickO(+b.dataset.i); else if (k === 'col') pickCol(+b.dataset.i);
  else if (k === 'give') { if (!R.lock) memoEnd(R.T.kids(R.L[R.i])); }
  else if (k === 'next') { R.i++; draw(); }
  else if (k === 'again') { const T = load(R.T.id), m = R.mode; start(T, m); }
  else if (k === 'open') { const id = quit(); const S = KM.state(); if (!S.B || S.B.id !== id || D.body.dataset.screen !== 'mindmap-editor') KM.openBoard(id); }
  else if (k === 'other') { const v = b.dataset.v, q = QL; quit(); if (q && q[0] === v) { QL = q.slice(1); ask(v); } else KM.review(v); }
}
function key(e) {
  if (!R || D.querySelector('.kc-dlg-bg,.km-dlg')) return; const k = e.key, inp = /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '');
  if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); R.el.querySelector('[data-k="x"]').click(); return; }
  e.stopPropagation(); if (inp) return;
  if (/^[1-9]$/.test(k)) { e.preventDefault(); if (R.mode === 'quiz') pickO(+k - 1); else if (R.mode === 'sort') pickCol(+k - 1); }
  else if (k === 'Enter' && e.target.tagName !== 'BUTTON') { const n = R.el.querySelector('[data-k="next"]'); if (n) { e.preventDefault(); n.click(); } }
}
})();
