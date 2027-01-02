/* 같은 노드 미러로 잇기 */
const twins = () => {
  const G = new Map(),
    S = new Map(),
    num = new Map();
  let k = 0;
  const base = n => text(n).p.replace(/\s+/g, ' ').trim() + '\n' + n.n.trim();
  const sig = id => {
    let v = S.get(id);
    if (v) return v;
    const n = N[id];
    v = n.m ? 'm' + n.m : [base(n), n.y || '', n.d ? 1 : 0, ...n.c.map(sig)].join('\u0001');
    if (v.length > 200) {
      let x = num.get(v);
      if (!x) num.set(v, (x = '#' + num.size));
      v = x;
    }
    S.set(id, v);
    return v;
  };
  const order = new Map(),
    walk = id => {
      order.set(id, k++);
      const n = N[id];
      if (id !== 'root' && !n.m) {
        const b = base(n);
        if (b.replace(/\s/g, '').length >= 12) {
          const l = G.get(b);
          l ? l.push(id) : G.set(b, [id]);
        }
      }
      n.c.forEach(walk);
    };
  walk('root');
  const V = new Set();
  if (Lib.bible) for (const l of Lib.bible.index().m.values()) V.add(l[0]);
  const out = [],
    size = id => N[id].c.reduce((s, c) => s + size(c), 1);
  for (const l of G.values()) {
    if (l.length < 2) continue;
    const o = l.find(i => V.has(i)) || [...l].sort((a, b) => size(b) - size(a) || order.get(a) - order.get(b))[0],
      c = l.filter(
        i =>
          i !== o &&
          !V.has(i) &&
          (N[i].y || '') === (N[o].y || '') &&
          !N[i].d === !N[o].d &&
          (!N[i].c.length || sig(i) === sig(o)) &&
          !above(i, o) &&
          !above(o, i),
      );
    if (c.length) out.push({ o, c, v: V.has(o), at: order.get(o) });
  }
  // 통째로 이어질 노드의 안쪽은 따로 잇지 않는다
  const gone = new Set(out.flatMap(g => g.c)),
    inner = i => {
      for (let p = N[i].p; p && p !== 'root'; p = N[p].p) if (gone.has(p)) return true;
      return false;
    };
  for (const g of out) {
    g.c = g.c.filter(i => !inner(i));
    if (inner(g.o)) g.c = [];
  }
  return out.filter(g => g.c.length).sort((a, b) => a.at - b.at);
};
const relink = L => {
  const map = new Map();
  let n = 0,
    del = 0;
  run(() => {
    for (const g of L)
      for (const i of g.c) {
        if (!N[i] || !N[g.o]) continue;
        const pair = (a, b) => {
          map.set(a, b);
          N[a].c.forEach((c, j) => N[b]?.c[j] && pair(c, N[b].c[j]));
        };
        pair(i, g.o);
        const rm = c => {
          [...N[c].c].forEach(rm);
          ed(c);
          delete N[c];
          del++;
        };
        [...N[i].c].forEach(rm);
        const e = ed(i);
        e.c = [];
        e.m = g.o;
        e.t = '';
        e.n = '';
        delete e.y;
        delete e.d;
        if (N[g.o].c.length) e.x = 1;
        else delete e.x;
        n++;
      }
    const end = i => {
      for (let k = 0; map.has(i) && k < 9; k++) i = map.get(i);
      return i;
    };
    for (const i in N) {
      const x = N[i];
      if (x.m && !L.some(g => g.o === x.m) && map.has(x.m)) ed(i).m = end(x.m);
      if (linksIn(x.t).some(z => map.has(z))) ed(i).t = x.t.replace(LK, (a, z) => (map.has(z) ? `data-n="${end(z)}"` : a));
    }
    star = [...new Set(star.map(end))];
    return null;
  });
  if (del) DV?.okDel(del);
  toast(`${n.toLocaleString()}곳을 미러로 이었습니다. 되돌리기로 취소할 수 있습니다.`, 6000);
};
const twinPanel = () => {
  panel(
    '같은 노드 미러로 잇기',
    '<div id="ex"><p id="twT">찾는 중…</p><div id="twL"></div><div id="twB" hidden><button class="pill" id="twA">모두 끄기</button><button class="pill on" id="twY"></button></div></div>',
  );
  setTimeout(() => {
    if (!$('twL')) return;
    const L = twins(),
      num = x => x.toLocaleString(),
      V = L.filter(g => g.v),
      O = L.filter(g => !g.v),
      cnt = l => l.reduce((s, g) => s + g.c.length, 0);
    if (!L.length) {
      $('twT').textContent = '글이 똑같은 노드가 없습니다.';
      return;
    }
    $('twT').textContent =
      '글과 하위 노드가 똑같은 노드를 찾았습니다. 켜 둔 것만 원본에 잇습니다. 원본은 그대로 두고, 나머지가 미러가 됩니다.';
    const rowOfTwin = (t, n, on) => {
      const e = document.createElement('label'),
        b = document.createElement('input'),
        s = document.createElement('span'),
        m = document.createElement('small');
      b.type = 'checkbox';
      b.checked = on;
      s.textContent = t;
      m.textContent = `${num(n)}곳`;
      e.append(b, s, m);
      return [e, b];
    };
    const items = [];
    if (V.length) {
      const [e, b] = rowOfTwin('성경 본문과 같은 노드 모두', cnt(V), true);
      $('twL').append(e);
      items.push([b, V]);
    }
    const add = (from, to) => {
      for (const g of O.slice(from, to)) {
        const [e, b] = rowOfTwin(name(N[g.o]).slice(0, 90), g.c.length, true);
        e.title = g.c
          .map(i => path(i))
          .slice(0, 5)
          .join('\n');
        $('twL').append(e);
        items.push([b, [g]]);
      }
    };
    add(0, 200);
    let rest = null;
    if (O.length > 200) {
      const [e, b] = rowOfTwin(`그 밖에 ${num(O.length - 200)}가지`, cnt(O.slice(200)), true);
      $('twL').append(e);
      items.push([b, O.slice(200)]);
    }
    const say = () => {
      const c = items.reduce((s, [b, l]) => s + (b.checked ? cnt(l) : 0), 0);
      $('twY').textContent = `${num(c)}곳 잇기`;
      $('twY').disabled = !c;
      $('twA').textContent = items.some(([b]) => b.checked) ? '모두 끄기' : '모두 켜기';
    };
    $('twL').onchange = say;
    $('twA').onclick = () => {
      const v = !items.some(([b]) => b.checked);
      for (const [b] of items) b.checked = v;
      say();
    };
    $('twY').onclick = () => {
      const l = items.flatMap(([b, x]) => (b.checked ? x : []));
      $('panel').close();
      relink(l);
    };
    $('twB').hidden = false;
    say();
  }, 60);
};

feature({
  id: 'twins',
  name: '같은 노드 미러로 잇기',
  commands: [{ id: 'twin', name: '같은 노드 미러로 잇기', group: '보기와 그 밖', after: 'library', run: () => twinPanel() }],
  settings: [{ id: 'twin', name: '같은 노드 미러로 잇기' }],
});
