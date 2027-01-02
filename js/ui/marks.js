/* 태그, 주소, 날짜, 성구, 검색어 표시. 글 자체는 건드리지 않는다 */
/* 태그, 주소, 성구, 검색어 표시 (글 자체는 건드리지 않음) */
const TAG = /(?<![^\s(])[#@][^\s#@,.;:!?()\[\]"']+(?:#[^\s#@,.;:!?()\[\]"']+)*/g, // #지역#한국은 하나의 태그
  tagCol = t => {
    for (t = t.toLowerCase(); t; t = t.slice(0, Math.max(0, t.lastIndexOf('#')))) if (tagC[t]) return tagC[t];
    return 0;
  }, // 하위 태그는 따로 정한 색이 없으면 윗태그 색
  URLR = /https?:\/\/[^\s<>"']+/g;
const span = (el, s, e) => {
  const r = document.createRange(),
    w = document.createTreeWalker(el, 4);
  let p = 0,
    a = false,
    n;
  while ((n = w.nextNode())) {
    const l = n.data.length;
    if (!a && s < p + l) {
      r.setStart(n, s - p);
      a = true;
    }
    if (a && e <= p + l) {
      r.setEnd(n, e - p);
      return r;
    }
    p += l;
  }
  return null;
};
// 표시 이름: 겹칠 때의 차례. 같으면 뒤에 적힌 것이 위에 온다
const HL = { tag: 0, url: 0, ref: 0, hit: 2, date: 0, ...Object.fromEntries(ORD.map(i => ['tag' + i, 1])) };
// 글 하나를 받아 add(이름, 시작, 끝)으로 표시한다: (글, add, 글 칸, 행)
const MARKS = [
  (s, add) => {
    if (/[#@]/.test(s))
      for (const m of s.matchAll(TAG)) {
        add('tag', m.index, m.index + m[0].length);
        const c = tagCol(m[0]);
        if (c) add('tag' + c, m.index, m.index + m[0].length);
      }
  },
  (s, add) => {
    if (s.includes('://')) for (const m of s.matchAll(URLR)) add('url', m.index, m.index + m[0].length);
  },
  (s, add) => {
    if (/\d-\d/.test(s))
      for (const m of s.matchAll(DATE))
        if (realDay(m[0])) {
          add('date', m.index, m.index + 10);
          if (Q && Q.dr.some(g => g[0] <= m[0] && m[0] <= g[1])) add('hit', m.index, m.index + 10);
        }
  },
  (s, add, el, e) => {
    if (/\d/.test(s) && Lib.bible)
      for (const r of [
        ...Lib.bible.find(s),
        ...(el === e.$t && s.includes('(')
          ? (l => {
              const b = l.length ? bookOf(e.$o.r) : null;
              return b === null ? [] : inBook(l, b);
            })(Lib.bible.bare(s))
          : []),
      ]) {
        add('ref', r.s, r.e);
        if (Q && Q.rf.some(k => Lib.bible.meet(r, k))) add('hit', r.s, r.e);
      }
  },
  (s, add) => {
    if (Q) {
      const l = s.toLowerCase();
      for (const w of Q.inc) for (let i = l.indexOf(w); i >= 0; i = l.indexOf(w, i + w.length)) add('hit', i, i + w.length);
    }
  },
];
let mk1 = 0;
const marks = () => {
  if (!window.CSS || !CSS.highlights || mk1) return;
  mk1 = requestAnimationFrame(() => {
    mk1 = 0;
    const H = {};
    for (const k in HL) (H[k] = new Highlight()).priority = HL[k];
    for (const e of [...els.values(), ...head.children])
      for (const el of [e.$t, e.$n]) {
        const s = el.textContent;
        if (!s) continue;
        const add = (k, a, b) => {
          const r = span(el, a, b);
          if (r) H[k].add(r);
        };
        for (const f of MARKS) safe(() => f(s, add, el, e));
      }
    for (const k in H) CSS.highlights.set(k, H[k]);
  });
};
new IntersectionObserver(
  x => {
    if (x[0].isIntersecting && limit < rows.length) {
      limit += 300;
      render(null);
    }
  },
  { rootMargin: '900px' },
).observe($('add'));
