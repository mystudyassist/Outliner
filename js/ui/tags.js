/* 태그 배경색 */
$('tagc').innerHTML =
  `<div>${ORD.map(i => `<button class="h${i}" data-i="${i}" title="배경 ${COL[i - 1]}">#</button>`).join('')}<button data-i="0" title="배경색 지우기" style="color:var(--dim)">✕</button></div>`;
let tagQuiet = false,
  tagHeld = false,
  tagNow = null;
const dateHit = (r, x, y) => {
  const h = tagAt(r, x, y, DATE);
  if (!h) return null;
  const [Y, M, D] = h.t.split('-').map(Number),
    d = new Date(Y, M - 1, D);
  return d.getMonth() === M - 1 && d.getDate() === D ? { ...h, d } : null;
};
const tagAt = (r, x, y, re = TAG) => {
  for (const el of [r.$t, r.$n])
    for (const m of el.textContent.matchAll(re)) {
      const g = span(el, m.index, m.index + m[0].length);
      if (g)
        for (const b of g.getClientRects())
          if (x >= b.left - 3 && x <= b.right + 3 && y >= b.top - 4 && y <= b.bottom + 4)
            return { t: m[0], b, i: m.index, part: el === r.$n ? 'n' : 't' };
    }
  return null;
};
const hideTag = () => {
  if (tagNow) {
    tagNow = null;
    $('tagc').classList.remove('show');
  }
};
const showTag = ({ t, b }) => {
  const f = $('tagc');
  hideFmt();
  tagNow = t.toLowerCase();
  f.classList.add('show');
  f.setAttribute('aria-label', `${t} 배경색`);
  for (const x of f.querySelectorAll('[data-i]')) x.classList.toggle('on', !!tagCol(tagNow) && +x.dataset.i === tagCol(tagNow));
  const low = floor(),
    h = f.offsetHeight,
    y = b.bottom + 10 + h < low ? b.bottom + 10 : b.top - h - 10;
  f.style.top = y + (touch ? 0 : scrollY) + 'px';
  f.style.left = Math.max(8, Math.min(b.left, innerWidth - f.offsetWidth - 8)) + 'px';
};
$('tagc').addEventListener('mousedown', e => e.preventDefault());
$('tagc').addEventListener('click', e => {
  const x = e.target.closest('button');
  if (!x || !tagNow) return;
  const i = +x.dataset.i;
  if (!i || tagC[tagNow] === i) delete tagC[tagNow];
  else tagC[tagNow] = i;
  save();
  marks();
  hideTag();
});
document.addEventListener(
  'pointerdown',
  e => {
    if (!e.target.closest('#tagc')) hideTag();
    if (!e.target.closest('#tagv')) hideTv();
  },
  true,
);
// 마우스를 태그에 올리면 오른쪽에 색 단추를 보인다
let tvAt = null,
  tvT = 0,
  tvE = null;
const hideTv = () => {
  clearTimeout(tvT);
  tvT = 0;
  tvAt = null;
  $('tagv').classList.remove('show');
  window.CSS?.highlights?.delete('tagh');
};
const lookTv = () => {
  const e = tvE;
  tvE = null;
  if (!e || e.target.closest?.('#tagv')) {
    clearTimeout(tvT);
    tvT = 0;
    return;
  }
  const r = !e.buttons && e.target.closest?.('#list .row, #head .row'),
    g = r && e.target.closest('.b') && /[#@]/.test(r.textContent) && tagAt(r, e.clientX, e.clientY);
  if (!g) {
    if (tvAt && !tvT) tvT = setTimeout(hideTv, 250);
    return;
  }
  clearTimeout(tvT);
  tvT = 0;
  tvAt = g;
  const u = window.CSS?.highlights && span(g.part === 'n' ? r.$n : r.$t, g.i, g.i + g.t.length);
  if (u) CSS.highlights.set('tagh', new Highlight(u));
  const f = $('tagv');
  f.style.left = Math.min(g.b.right, innerWidth - 22) + 'px';
  f.style.top = (g.b.top + g.b.bottom) / 2 + 'px';
  f.classList.add('show');
};
document.addEventListener(
  'pointermove',
  e => {
    if (e.pointerType !== 'mouse') return;
    if (!tvE) requestAnimationFrame(lookTv);
    tvE = e;
  },
  { passive: true },
);
$('tagv').addEventListener('mousedown', e => e.preventDefault());
$('tagv').onclick = () => {
  const g = tvAt;
  if (!g) return;
  hideTv();
  showTag(g);
};
addEventListener('scroll', hideTv, { passive: true });
document.addEventListener('input', hideTv);
addEventListener('scroll', hideTag, { passive: true });
addEventListener(
  'keydown',
  e => {
    if (tagNow && !rec) {
      const esc = e.key === 'Escape';
      hideTag();
      if (esc) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  },
  true,
);
