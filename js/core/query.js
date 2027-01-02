/* 검색어 풀이 */
const COLQ = /^(색|하이라이트):(\S+)$/;
// 검색어 하나를 받아 (노드, 원래 노드) => 참/거짓 을 돌려준다. 자기 검색어가 아니면 null
const FILTERS = [
  w => {
    const c = w.match(COLQ),
      i = c ? COL.findIndex(x => x.startsWith(c[2])) + 1 : 0;
    return i ? n => new RegExp(`class="[^"]*\\b${c[1] === '색' ? 'c' : 'h'}${i}\\b`).test(n.t) : null;
  },
  w => (w === 'is:complete' || w === '완료:예' ? n => n.d : null),
  w => (w === 'has:note' ? n => n.n : null),
  w => (w === 'is:mirror' ? (n, raw) => raw.m || mirrored().has(n.id) : null),
];
const query = s => {
  if (!s.trim()) return null;
  const rf = Lib.bible?.find(s, true) || [];
  let rest = s;
  for (const r of [...rf].reverse()) rest = rest.slice(0, r.s) + ' ' + rest.slice(r.e);
  const inc = [],
    exc = [],
    fl = [],
    dr = [];
  let half = false;
  for (const m of rest.matchAll(/(-?)(?:"([^"]+)"|(\S+))/g)) {
    const w = (m[2] || m[3]).toLowerCase();
    if (w === 'or' || w === '-') continue;
    const dq = !m[2] && w.match(DQ);
    if (dq) {
      const g = span2(dq[1]);
      if (g) {
        if (!m[1]) dr.push(g);
        fl.push([m[1], n => dates(n).some(d => g[0] <= d && d <= g[1]) || spans(n).some(x => x[0] <= g[1] && g[0] <= x[1])]);
      } else half = true;
      continue;
    } // 덜 친 날짜는 건너뛴다
    let f = null;
    for (const g of FILTERS) if ((f = g(w))) break;
    if (f) fl.push([m[1], f]);
    else (m[1] ? exc : inc).push(w);
  }
  const ors = / or /i.test(rest);
  if (half && !rf.length && !inc.length && !exc.length && !fl.length) return null;
  return {
    rf,
    inc,
    dr,
    test: (n, raw) => {
      const x = text(n).s;
      return (
        (!inc.length || (ors ? inc.some(w => x.includes(w)) : inc.every(w => x.includes(w)))) &&
        exc.every(w => !x.includes(w)) &&
        fl.every(([neg, f]) => !!f(n, raw) !== !!neg) &&
        rf.every(k => refs(n).some(a => Lib.bible.meet(a, k)))
      );
    },
  };
};
let mirCache = null;
const mirrored = () => {
  if (!mirCache) {
    mirCache = new Set();
    for (const i in N) if (N[i].m) mirCache.add(N[i].m);
  }
  return mirCache;
};
