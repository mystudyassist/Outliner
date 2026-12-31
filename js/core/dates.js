/* 날짜 알아보기와 기간 */
const DQ = /^(?:날짜|date):(.*)$/;
// 날짜 검색어를 [시작, 끝]으로. 한 주는 일요일부터 토요일
const span2 = v => {
  const t = plus(new Date(), 0),
    y = t.getFullYear(),
    m = t.getMonth(),
    wk = n => [plus(t, n * 7 - t.getDay()), plus(t, n * 7 - t.getDay() + 6)],
    mo = (Y, M) => [new Date(Y, M, 1), new Date(Y, M + 1, 0)];
  const day = DAYW[v],
    w = { 지난주: -1, 이번주: 0, 다음주: 1 }[v],
    mm = { 지난달: -1, 이번달: 0, 다음달: 1 }[v],
    yy = { 작년: -1, 올해: 0, 내년: 1 }[v];
  let x;
  const p =
    day !== undefined
      ? [plus(t, day), plus(t, day)]
      : w !== undefined
        ? wk(w)
        : mm !== undefined
          ? mo(y, m + mm)
          : yy !== undefined
            ? [new Date(y + yy, 0, 1), new Date(y + yy, 11, 31)]
            : null;
  if (p) return p.map(iso);
  if ((x = v.match(/^(\d{4})$/))) return [x[1] + '-01-01', x[1] + '-12-31'];
  if ((x = v.match(/^(\d{4})-(\d{1,2})$/))) return +x[2] >= 1 && +x[2] <= 12 ? mo(+x[1], x[2] - 1).map(iso) : null;
  const one = z => (/^\d{4}-\d{2}-\d{2}$/.test(z) ? z : dateAt(z)?.iso);
  if (v.includes('~')) {
    const [a, b] = v.split('~'),
      A = a ? one(a) : '0000',
      B = b ? one(b) : '9999';
    return A && B && (a || b) ? (A <= B ? [A, B] : [B, A]) : null;
  }
  const d = one(v);
  return d ? [d, d] : null;
};
const realDay = k => {
  const [y, m, d] = k.split('-').map(Number),
    t = new Date(y, m - 1, d);
  return t.getMonth() === m - 1 && t.getDate() === d;
};
const dates = n => {
  const c = text(n);
  return c.d || (c.d = [...(c.p + '\n' + n.n).matchAll(DATE)].map(m => m[0]).filter(realDay));
};
const spans = n =>
  dates(n).length < 2
    ? []
    : [...(text(n).p + '\n' + n.n).matchAll(/(\d{4}-\d{2}-\d{2}) ?~ ?(\d{4}-\d{2}-\d{2})/g)].map(m => [m[1], m[2]].sort()); // 기간으로 적은 날짜는 그 사이 날로도 찾는다
const DATE = /(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)/g;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n),
  DOW = '일월화수목금토';
const DW = '(?:\\s*\\([일월화수목금토]\\))?$',
  D0 = '(?<![\\d.:/-])',
  DRX = [
    [`${D0}(?:(\\d{4}|\\d{2})\\s*년\\s*)?(\\d{1,2})\\s*월\\s*(\\d{1,2})\\s*일${DW}`, 1, 2, 3],
    [`${D0}(\\d{4})\\s*([./-])\\s*(\\d{1,2})\\s*\\2\\s*(\\d{1,2})\\.?${DW}`, 1, 3, 4],
    [`${D0}(\\d{2})([./-])(\\d{1,2})\\2(\\d{1,2})${DW}`, 1, 3, 4],
    [`${D0}((?:19|20)\\d{2})(\\d{2})(\\d{2})$`, 1, 2, 3],
    [`${D0}(\\d{1,2})/(\\d{1,2})${DW}`, 0, 1, 2],
  ].map(([x, ...g]) => [new RegExp(x), ...g]);
// 커서 바로 앞 글이 날짜면 {a, iso}. 해가 없으면 오늘과 가장 가까운 해로 본다
const dateAt = p => {
  for (const [re, y, m, d] of DRX) {
    const x = p.match(re);
    if (!x) continue;
    const M = +x[m],
      D = +x[d],
      Y = y && x[y],
      now = new Date(),
      ok = Y => {
        const t = new Date(Y, M - 1, D);
        return t.getMonth() === M - 1 && t.getDate() === D ? t : null;
      };
    const t = Y
      ? ok(Y.length === 2 ? (+Y < 70 ? 2000 : 1900) + +Y : +Y)
      : [-1, 0, 1]
          .map(i => ok(now.getFullYear() + i))
          .filter(Boolean)
          .sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
    if (t && t.getFullYear() > 1000 && iso(t) !== x[0]) return { a: x.index, iso: iso(t), dow: DOW[t.getDay()] };
  }
  return null;
};
const DAYW = { 그저께: -2, 어제: -1, 오늘: 0, 내일: 1, 모레: 2 };
const wordAt = p => {
  const x = p.match(/(?:^|[\s(])(그저께|어제|오늘|내일|모레)$/);
  if (!x) return null;
  const t = plus(new Date(), DAYW[x[1]]);
  return { a: p.length - x[1].length, iso: iso(t), dow: DOW[t.getDay()] };
};
