/* 커서와 선택한 항목 */
const off = el => {
  const s = getSelection();
  if (!s.rangeCount || !el.contains(s.anchorNode)) return { s: 0, e: 0 };
  const g = s.getRangeAt(0),
    r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(g.startContainer, g.startOffset);
  const a = r.toString().length;
  return { s: a, e: a + g.toString().length };
};
const caret = (el, s, e = s) => {
  const L = el.textContent.length;
  s = Math.min(s, L);
  e = Math.min(e, L);
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  const g = getSelection(),
    r = document.createRange();
  const at = p => {
    const w = document.createTreeWalker(el, 4);
    let n,
      q = p,
      l = null;
    while ((n = w.nextNode())) {
      l = n;
      if (q <= n.data.length) return [n, q];
      q -= n.data.length;
    }
    return l ? [l, l.data.length] : [el, 0];
  };
  r.setStart(...at(s));
  r.setEnd(...at(e));
  g.removeAllRanges();
  g.addRange(r);
};
const ctx = () => {
  const a = document.activeElement,
    e = a?.closest?.('.row');
  return e && e.$o && !e.$o.virt && (a === e.$t || a === e.$n)
    ? { e, o: e.$o, el: a, part: a === e.$n ? 'n' : 't', ...off(a) }
    : null;
};
