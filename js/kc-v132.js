/* ═══════════ Kiné+ v132 (10 déc. 2026) ═══════════
   1. Rangées de filières (Drive commun, planning) : plus de barre de défilement ; la molette fait défiler de côté,
      fondu sur le bord tant qu'il reste des filières à voir (classes k132-start / k132-end).
   2. Lecture de nuit : une image collée claire (capture d'écran, texte sur fond blanc) passe aussi en sombre (k132-light).
*/
(function () {
'use strict';
const D = document;
const ROWS = '.kdr-cats,.kpl-tabs';

/* 1. rangées qui défilent de côté */
function edge(r) {
  if (!r) return;
  const max = r.scrollWidth - r.clientWidth;
  r.classList.toggle('k132-start', r.scrollLeft <= 2);
  r.classList.toggle('k132-end', r.scrollLeft >= max - 2);
}
D.addEventListener('wheel', e => {
  const r = e.target.closest && e.target.closest(ROWS);
  if (!r || e.ctrlKey || r.scrollWidth <= r.clientWidth + 2) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   /* pavé tactile : déjà de côté */
  const max = r.scrollWidth - r.clientWidth;
  if ((e.deltaY < 0 && r.scrollLeft <= 0) || (e.deltaY > 0 && r.scrollLeft >= max)) return;
  e.preventDefault();
  r.scrollBy({ left: e.deltaY, behavior: 'auto' });
}, { passive: false });
D.addEventListener('scroll', e => { const r = e.target; if (r && r.matches && r.matches(ROWS)) edge(r); }, true);
/* glisser à la souris (comme sur téléphone) */
let drag = null;
D.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const r = e.target.closest && e.target.closest(ROWS);
  if (!r || r.scrollWidth <= r.clientWidth + 2) return;
  drag = { r, x: e.clientX, s: r.scrollLeft, moved: false };
});
D.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  drag.moved = true; drag.r.scrollLeft = drag.s - dx;
});
D.addEventListener('pointerup', () => { if (drag && drag.moved) { const r = drag.r; const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; r.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => r.removeEventListener('click', stop, true), 50); } drag = null; });
let edT = 0;
new MutationObserver(() => { if (edT) return; edT = setTimeout(() => { edT = 0; D.querySelectorAll(ROWS).forEach(edge); }, 250); })
  .observe(D.body, { childList: true, subtree: true });
addEventListener('resize', () => D.querySelectorAll(ROWS).forEach(edge));

/* 2. images collées claires → sombres en lecture de nuit */
function lightImg(img) {
  try {
    if (!img.naturalWidth) return;
    const c = D.createElement('canvas'), n = 32; c.width = n; c.height = n;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n).data; let light = 0, sat = 0;
    for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mn > 205 && d[i + 3] > 200) light++; sat += mx - mn; }
    const N = d.length / 4;
    const box = img.closest('.k91-img'); if (box) box.classList.toggle('k132-light', light / N > .5 && sat / N < 40);
  } catch (e) { /* image d'un autre site : on la laisse */ }
}
D.addEventListener('load', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest && t.closest('.k91-img')) lightImg(t); }, true);
new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; (n.matches && n.matches('.k91-img img') ? [n] : n.querySelectorAll ? [...n.querySelectorAll('.k91-img img')] : []).forEach(i => { if (i.complete) lightImg(i); }); })); })
  .observe(D.body, { childList: true, subtree: true });
})();
