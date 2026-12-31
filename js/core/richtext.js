/* 글자 모양: html ↔ [{ t: 글, m: { b,i,u,s,k,c,h,a } }] */
const parse = el => {
  const out = [];
  const go = (n, m) => {
    if (n.nodeType === 3) {
      if (n.data) out.push({ t: n.data.replace(/[\n\u00a0]/g, ' '), m });
      return;
    }
    if (n.nodeType !== 1) return;
    const g = n.tagName,
      x = { ...m };
    if (g === 'B' || g === 'STRONG') x.b = 1;
    if (g === 'I' || g === 'EM') x.i = 1;
    if (g === 'U') x.u = 1;
    if (g === 'S' || g === 'STRIKE' || g === 'DEL') x.s = 1;
    if (g === 'CODE') x.k = 1;
    if (g === 'A') {
      const a = n.dataset.n ? '#' + n.dataset.n : n.getAttribute('href') || '';
      if (/^(#n|https?:)/.test(a)) x.a = a;
    }
    for (const c of n.classList) {
      if (/^c([1-9]|10)$/.test(c)) x.c = +c.slice(1);
      if (/^h([1-9]|10)$/.test(c)) x.h = +c.slice(1);
    }
    n.childNodes.forEach(c => go(c, x));
  };
  el.childNodes.forEach(c => go(c, {}));
  return out;
};
const same = (a, b) => ['b', 'i', 'u', 's', 'k', 'c', 'h', 'a'].every(k => (a[k] || 0) === (b[k] || 0));
const ser = runs => {
  const r = [];
  for (const x of runs)
    if (x.t) {
      const l = r[r.length - 1];
      l && same(l.m, x.m) ? (l.t += x.t) : r.push({ t: x.t, m: x.m });
    }
  return r
    .map(({ t, m }) => {
      let h = esc(t);
      if (m.k) h = `<code>${h}</code>`;
      if (m.s) h = `<s>${h}</s>`;
      if (m.u) h = `<u>${h}</u>`;
      if (m.i) h = `<i>${h}</i>`;
      if (m.b) h = `<b>${h}</b>`;
      if (m.c || m.h) h = `<span class="${[m.c && 'c' + m.c, m.h && 'h' + m.h].filter(Boolean).join(' ')}">${h}</span>`;
      if (m.a) h = m.a[0] === '#' ? `<a data-n="${esc(m.a.slice(1))}">${h}</a>` : `<a href="${esc(m.a)}">${h}</a>`;
      return h;
    })
    .join('');
};
const box = document.implementation.createHTMLDocument('').createElement('div');
const runsOf = h => {
  box.innerHTML = h;
  return parse(box);
};
const cut = (runs, a, b = 1e9) => {
  const o = [];
  let p = 0;
  for (const r of runs) {
    const s = Math.max(a - p, 0),
      e = Math.min(b - p, r.t.length);
    if (e > s) o.push({ t: r.t.slice(s, e), m: r.m });
    p += r.t.length;
  }
  return o;
};
const len = runs => runs.reduce((n, r) => n + r.t.length, 0);
const plain = h =>
  h
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
