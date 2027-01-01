/* 마크다운, OPML 만들기 */
const outText = (id, d = 0) => {
  const r = real(id);
  let s = '  '.repeat(d) + '- ' + (r.d ? '[x] ' : r.y === 'todo' ? '[ ] ' : '') + text(r).p + '\n';
  if (r.n)
    s += r.n
      .split('\n')
      .map(l => '  '.repeat(d + 1) + l + '\n')
      .join('');
  if (!N[id].m) for (const c of r.c) s += outText(c, d + 1);
  return s;
};
// 마크다운으로 바꾸기: 형식(H1, To-Do…)과 글자 모양, 색까지
const HEX = {
  c: ['#c62828', '#b45309', '#8a6d00', '#2e7d32', '#00796b', '#1d4ed8', '#7b1fa2', '#77717d', '#d01c78', '#7a4a24'],
  h: ['#ffd0cd', '#ffdcb5', '#fff19a', '#cbf0c8', '#bdeee8', '#cfe0ff', '#ecd2f7', '#e3e0e6', '#ffcbe6', '#e6d0bb'],
};
const WFC = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'gray', 'pink', 'brown'];
const mdRuns = h =>
  runsOf(h)
    .map(({ t, m }) => {
      t = t.replace(/\u200b/g, '');
      const [, a, x, z] = t.match(/^(\s*)([^]*?)(\s*)$/);
      if (!x) return t;
      let o = x;
      if (m.k) o = '`' + o + '`';
      if (m.s) o = `~~${o}~~`;
      if (m.i) o = `*${o}*`;
      if (m.b) o = `**${o}**`;
      if (m.u) o = `<u>${o}</u>`;
      if (m.c) o = `<span style="color:${HEX.c[m.c - 1]}">${o}</span>`;
      if (m.h) o = `<mark style="background:${HEX.h[m.h - 1]}">${o}</mark>`;
      if (m.a) o = m.a[0] === '#' ? `[[${x}]]` : `[${o}](${m.a})`;
      return a + o + z;
    })
    .join('');
const mdLine = (r, d, num) => {
  const y = r.y,
    pad = '    ';
  const t = y === 'code' ? (text(r).p ? '`' + text(r).p + '`' : '') : mdRuns(r.t);
  let s =
    pad.repeat(d) +
    (y === 'num' ? `${num || 1}. ` : '- ') +
    (r.d ? '[x] ' : y === 'todo' ? '[ ] ' : '') +
    ({ h1: '# ', h2: '## ', h3: '### ', quote: '> ' }[y] || '') +
    t +
    '\n';
  if (r.n)
    s += r.n
      .split('\n')
      .map(l => pad.repeat(d + 1) + l + '\n')
      .join('');
  return s;
};
const mdText = (id, d = 0, num = 0) => {
  const r = real(id),
    s = mdLine(r, d, num);
  return N[id].m && d ? s : s + mdList(r.c, d + 1);
};
const mdList = (ids, d = 0) => {
  let n = 0;
  return ids
    .map(i => {
      const r = real(i);
      if (!r) return '';
      n = r.y === 'num' ? n + 1 : 0;
      return mdText(i, d, n);
    })
    .join('');
};
// 조금씩 만들 때(내보내기 창): 노드 하나마다 글 조각 하나를 내놓는다. 결과는 mdList와 같다
function* mdGen(ids, d = 0) {
  let n = 0;
  for (const i of ids) {
    const r = real(i);
    if (!r) continue;
    n = r.y === 'num' ? n + 1 : 0;
    yield mdLine(r, d, n);
    if (!(N[i].m && d)) yield* mdGen(r.c, d + 1);
  }
}
// OPML 글자 모양은 워크플로위처럼 태그로 담는다
const wfHtml = h =>
  h
    .replace(/\u200b/g, '')
    .replace(
      /<span class="([^"]*)">/g,
      (_, k) =>
        `<span class="colored ${k
          .split(' ')
          .map(c => (c[0] === 'c' ? 'c-' : 'bc-') + WFC[c.slice(1) - 1])
          .join(' ')}">`,
    )
    .replace(/<a data-n="/g, '<a href="#');
const setClip = (os, mirror) => {
  const data = [],
    go = i => {
      data.push(copy(N[i]));
      N[i].c.forEach(go);
    };
  os.forEach(o => go(o.raw.id));
  clip = {
    ids: os.map(o => o.raw.id),
    mirror,
    data,
    text: mirror ? os.map(o => name(o.r)).join('\n') : os.map(o => outText(o.raw.id)).join(''),
  };
  return clip.text;
};
const opmlDoc = id => {
  const x = v => esc(v).replace(/\n/g, '&#10;'),
    need = new Set();
  for (const i in N) {
    if (N[i].m) need.add(N[i].m);
    for (const m of N[i].t.matchAll(/data-n="([^"]*)"/g)) need.add(m[1]);
  }
  // 여는 태그(하위 없이), 원본 노드, 미러인지
  const tag = (i, top) => {
    const n = N[i],
      r = real(i),
      mir = n.m && !top;
    return [
      `<outline text="${x(wfHtml(r.t))}"${r.n ? ` _note="${x(esc(r.n))}"` : ''}${r.d ? ' _complete="true"' : ''}${r.y ? ` _type="${r.y}"` : ''}${mir ? ` _mirror="${r.id}"` : need.has(r.id) ? ` _id="${r.id}"` : ''}>`,
      r,
      mir,
    ];
  };
  return {
    tag,
    ids: id ? [id] : N[zoom].c,
    top: !!id,
    head: `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>${x(name(N[id || zoom]))}</title></head><body>\n`,
    tail: '</body></opml>',
  };
};
const opml = id => {
  const o = opmlDoc(id),
    g = (i, top) => {
      const [a, r, mir] = o.tag(i, top);
      return `${a}${mir ? '' : r.c.map(c => g(c)).join('')}</outline>\n`;
    };
  return o.head + o.ids.map(c => g(c, o.top)).join('') + o.tail;
};
// 조금씩 만들 때: 노드마다 여는 태그와 닫는 태그를 따로 내놓는다. 결과는 opml과 같다
function* opmlGen(id) {
  const o = opmlDoc(id);
  function* g(i, top) {
    if (!N[i] || !real(i)) return;
    const [a, r, mir] = o.tag(i, top);
    yield a;
    if (!mir) for (const c of r.c) yield* g(c);
    yield '</outline>\n';
  }
  yield o.head;
  for (const c of o.ids) yield* g(c, o.top);
  yield o.tail;
}
// 보이지 않는 글자(단어 사이 0폭 칸 등)는 검색을 방해하므로 빼고, 특수한 칸은 보통 띄어쓰기로
const tidy = t => t.replace(/[\u200b\u2060\ufeff\u00ad]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ');
const readOutline = t => {
  const h = t
    .replace(/^\ufeff/, '')
    .trimStart()
    .slice(0, 600);
  if (/^<(!doctype html|html)/i.test(h)) throw new Error('html');
  return /^<(\?xml|opml)/i.test(h) ? Outline.opml(t, runsOf) : Outline.md(t, HEX);
};
