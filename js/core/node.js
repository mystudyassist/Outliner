/* 노드 읽기: 글, 이름, 위치 */
const real = id => {
  const n = N[id];
  return n && n.m ? N[n.m] : n;
};
const T = new WeakMap(),
  text = n => {
    let c = T.get(n);
    if (!c || c.h !== n.t || c.n !== n.n) {
      const p = plain(n.t).replace(/\u200b/g, '');
      c = { h: n.t, n: n.n, p, s: (p + '\n' + n.n).toLowerCase(), r: null };
      T.set(n, c);
    }
    return c;
  };
const refs = n => {
  const c = text(n);
  c.r ||= [...Bible.find(c.p), ...Bible.find(n.n)];
  c.b ||= Bible.bare(c.p);
  if (!c.b.length) return c.r;
  const b = bookOf(n);
  return b === null ? c.r : [...c.r, ...inBook(c.b, b)];
};
// 상위 노드 가운데 가장 가까운 성경 책 이름
const bookOf = n => {
    for (let a = N[n.p]; a; a = N[a.p]) {
      const b = Bible.book(text(a).p);
      if (b !== null) return b;
    }
    return null;
  },
  inBook = (l, b) => l.map(x => ({ ...x, b, x: `${Bible.short[b]} ${x.v}` }));
const name = n => (n.id === 'root' ? '홈' : text(n).p.trim() || '제목 없음');
const above = (a, id) => {
  for (let n = N[id]; n; n = N[n.p]) if (n.id === a) return true;
  return false;
};
const path = id => {
  const o = [];
  for (let n = N[N[id].p]; n && n.id !== 'root'; n = N[n.p]) o.unshift(name(n));
  return o.join(' › ');
};
