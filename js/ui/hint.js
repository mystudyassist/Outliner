/* 커서 옆 제안: 날짜 통일 */
let dateNow = null,
  dTab = 0;
const hideDate = () => {
  if (dateNow) {
    dateNow = null;
    $('dchip').classList.remove('show', 'vs', 'peek');
  }
};
const chipAt = b => {
  const f = $('dchip');
  f.classList.add('show');
  f.style.left = '8px';
  f.style.left = Math.max(8, Math.min(b.left - 60, innerWidth - f.offsetWidth - 8)) + 'px';
  const low = floor(),
    hi = topY() + 4,
    h = f.offsetHeight;
  f.style.top = (b.bottom + 6 + h < low || b.top - h - 6 < hi ? b.bottom + 6 : b.top - h - 6) + 'px';
};
const offerDate = c => {
  const p = c && c.s === c.e ? c.el.textContent.slice(0, c.s).replace(/\u00a0/g, ' ') : '',
    h = p && (dateAt(p) || wordAt(p));
  if (!h) return false;
  dateNow = { k: c.o.k, part: c.part, a: h.a, b: c.s, iso: h.iso };
  const f = $('dchip'),
    g = getSelection().getRangeAt(0),
    b = g.getClientRects()[0] || c.el.getBoundingClientRect();
  f.classList.remove('vs', 'peek');
  f.innerHTML = `<b></b> (${h.dow})<kbd>${touch ? '바꾸기' : 'Tab'}</kbd>`;
  f.firstChild.textContent = h.iso;
  f.classList.add('show');
  f.style.left = Math.max(8, Math.min(b.left - 60, innerWidth - f.offsetWidth - 8)) + 'px';
  const low = floor();
  f.style.top = (b.bottom + 6 + f.offsetHeight < low ? b.bottom + 6 : b.top - f.offsetHeight - 6) + 'px';
  return true;
};
// 커서 앞의 글을 보고 바꿀 것을 권한다. 권했으면 true. 앞의 것이 먼저다
const OFFERS = [offerDate];
const offer = c => {
  for (const f of OFFERS) if (safe(() => f(c))) return;
  hideDate();
};
const putText = (o, part, a, b, t) =>
  run(() => {
    if (part === 'n') {
      const n = ed(o.r.id);
      n.n = n.n.slice(0, a) + t + n.n.slice(b);
    } else {
      const x = runsOf(o.r.t);
      setText(o, [...cut(x, 0, a), { t, m: (({ a, ...m }) => m)(cut(x, a, a + 1)[0]?.m || {}) }, ...cut(x, b)]);
    }
    return { k: o.k, part, s: a + t.length };
  });
const takeDate = () => {
  const d = dateNow,
    e = d && elOf(d.k);
  hideDate();
  if (!e || !d.iso) return;
  typed(e, d.part);
  const h = quiet;
  if (d.peek) quiet = touch && !ctx();
  d.put ? d.put(e.$o, d) : putText(e.$o, d.part, d.a, d.b, d.iso);
  quiet = h;
};
$('dchip').addEventListener('mousedown', e => e.preventDefault());
$('dchip').addEventListener('click', e => {
  if (dateNow?.peek && !e.target.closest('kbd')) return;
  takeDate();
});
document.addEventListener('selectionchange', () => {
  if (!dateNow || dateNow.peek) return;
  const c = ctx();
  if (!c || c.o.k !== dateNow.k || c.part !== dateNow.part || c.s !== (dateNow.at ?? dateNow.b) || c.e !== c.s) hideDate();
});
addEventListener(
  'scroll',
  () => {
    const c = dateNow && !dateNow.peek && ctx();
    if (c) offer(c);
    else hideDate();
  },
  { passive: true },
);
