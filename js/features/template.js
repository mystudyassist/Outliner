/* 템플릿: #template 태그가 있는 노드를 단추로 */
// 템플릿: #template(#템플릿) 태그가 있는 노드는 접혀 있을 때 단추로 보인다. 누르면 바로 아래에 새 노드를 만들고 {{today}} 같은 자리를 날짜로 채운다
const TPL = /(?<![^\s(])#(?:template|템플릿)(?![^\s#@,.;:!?()\[\]"'])/i,
  HOLE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const holeDate = s => {
  s = s.toLowerCase().replace(/\s+/g, '');
  const t = new Date(),
    B = { today: 0, tomorrow: 1, yesterday: -1, ...DAYW };
  let m = s.match(/^([a-z가-힣]+?)(?:([+-]\d{1,4})일?)?$/);
  if (m && m[1] in B) return iso(plus(t, B[m[1]] + +(m[2] || 0)));
  m = s.match(/^(이번주|다음주|지난주|다음|지난)?([일월화수목금토])요일$/);
  if (!m) return null;
  const d = DOW.indexOf(m[2]) - t.getDay();
  return iso(
    plus(
      t,
      m[1] === '이번주'
        ? d
        : m[1] === '다음주'
          ? d + 7
          : m[1] === '지난주'
            ? d - 7
            : m[1] === '다음'
              ? d > 0
                ? d
                : d + 7
              : m[1] === '지난'
                ? d < 0
                  ? d
                  : d - 7
                : (d + 7) % 7,
    ),
  );
};
const tplText = p => p.replace(TPL, '').replace(HOLE, (a, k) => holeDate(k) || a);
// 접혀 있는 템플릿 노드에 단추를 단다
const tplDecor = (e, o) => {
  const r = o.r;
  const tp = !Q && o.k !== '@' && !(o.has && o.open) && r.y !== 'code' && r.t.includes('#') && TPL.test(text(r).p);
  if (tp) {
    if (!e.$p) {
      e.$p = document.createElement('button');
      e.$p.className = 'tpb';
      e.$p.tabIndex = -1;
      e.$p.title = '템플릿으로 새 노드 만들기';
      e.$t.before(e.$p);
    }
    const l = '+ ' + tplText(text(r).p).trim();
    if (e.$p.textContent !== l) e.$p.textContent = l;
  }
  return tp ? ' tpl' : '';
};
const useTpl = o => {
  const src = o.r.id;
  run(() => {
    const id = clone(src, o.pid);
    const fill = i => {
      const n = N[i];
      if (n.m) return;
      let x = runsOf(n.t.replace(/\u200b/g, ''));
      const p = x.map(y => y.t).join('');
      for (const m of [...p.matchAll(HOLE)].reverse()) {
        const v = holeDate(m[1]);
        if (v) x = [...cut(x, 0, m.index), { t: v, m: cut(x, m.index, m.index + 1)[0].m }, ...cut(x, m.index + m[0].length)];
      }
      n.n = n.n.replace(HOLE, (a, k) => holeDate(k) || a);
      if (i === id) {
        const y = x.map(z => z.t).join(''),
          m = y.match(TPL);
        if (m) {
          let a = m.index;
          while (a && /\s/.test(y[a - 1])) a--;
          x = [...cut(x, 0, a), ...cut(x, m.index + m[0].length)];
        }
        if (len(x)) {
          let l = len(x);
          const z = x.map(k => k.t).join('');
          while (l && /\s/.test(z[l - 1])) l--;
          x = [...cut(x, 0, l), { t: ' ', m: {} }];
        }
      }
      n.t = ser(x);
      n.c.forEach(fill);
    };
    fill(id);
    delete N[id].d;
    delete N[id].x;
    give(id, o.pid, N[o.pid].c.indexOf(o.raw.id) + 1);
    keep.add(id);
    return { k: o.pk + '/' + id, s: len(runsOf(N[id].t)) };
  });
};
for (const y of ['mousedown', 'click'])
  area.addEventListener(
    y,
    e => {
      const b = e.target.closest('.tpb');
      if (!b || e.button) return;
      e.preventDefault();
      if (picking || sel) return;
      e.stopPropagation();
      if (y === 'click' && Date.now() - pressAt > 400 && Date.now() - swAt > 300) useTpl(b.closest('.row').$o);
    },
    true,
  );
area.addEventListener('focusout', e => {
  const r = e.target.closest('.row');
  if (r && r.$o && (r.classList.contains('tpl') || /#(template|템플릿)/i.test(r.$t.textContent)))
    setTimeout(() => {
      if (r.isConnected && !r.contains(document.activeElement)) paint(r, r.$o);
    }, 0);
});

feature({
  id: 'template',
  name: '템플릿',
  decor: [tplDecor],
});
