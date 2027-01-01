/* 글 고치기: 치기, 줄 나누기, 합치기, 글자 모양 */
const typed = (e, part) => {
  const o = e.$o,
    id = o.r.id,
    v = part === 't' ? ser(parse(e.$t)) : e.$n.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, '');
  if (o.r[part] === v) return;
  const u = undoS[undoS.length - 1],
    now = Date.now();
  if (!(u && u.kind === 'type' + part + id && now - u.at < 1200)) {
    undoS.push({
      b: new Map([[id, copy(o.r)]]),
      f: preF && preF.k === o.k ? preF : where(),
      a: null,
      kind: 'type' + part + id,
      at: now,
    });
    redoS = [];
  } else u.at = now;
  mark(id, { ...cp(o.r) });
  o.r[part] = v;
  undoS[undoS.length - 1].a = where();
  if (part === 't') e.$h = v;
  else e.$m = v;
  for (const x of [...els.values(), ...head.children]) if (x !== e && x.$o.r === o.r) paint(x, x.$o);
  save();
  marks();
};
let preF = null;
const setText = (o, runs) => {
  ed(o.r.id).t = ser(runs);
};
const insertText = (c, s, m) => {
  const r = runsOf(c.o.r.t);
  run(() => {
    setText(c.o, [...cut(r, 0, c.s), { t: s, m: m || cut(r, Math.max(0, c.s - 1), c.s)[0]?.m || {} }, ...cut(r, c.e)]);
    return { k: c.o.k, s: c.s + s.length };
  });
};
const enter = c => {
  const o = c.o,
    r = runsOf(o.r.t),
    L = len(r),
    y = ['todo', 'num'].includes(o.r.y) ? o.r.y : undefined;
  if (o.k === '@')
    return run(() => {
      const n = put(mk(zoom));
      n.t = ser(cut(r, c.e));
      if (c.s < L) setText(o, cut(r, 0, c.s));
      give(n.id, zoom, 0);
      keep.add(n.id);
      return { k: '/' + n.id, s: 0 };
    });
  if (!L && !o.has && !o.r.n && o.d > 0 && !o.raw.m) {
    const s = sibs(o);
    if (s[s.length - 1] === o) return A.outdent();
  }
  run(() => {
    const i = N[o.pid].c.indexOf(o.raw.id);
    if (o.open && c.s === L && c.e === L && !Q) {
      const n = put(mk(o.r.id));
      give(n.id, o.r.id, 0);
      keep.add(n.id);
      return { k: o.k + '/' + n.id, s: 0 };
    }
    const n = put(mk(o.pid, y ? { y } : {}));
    keep.add(n.id);
    const nk = o.pk + '/' + n.id;
    if (c.s === 0 && c.e === 0 && L) {
      give(n.id, o.pid, i);
      return { k: o.k, s: 0 };
    }
    if (o.has && c.e < L) {
      n.t = ser(cut(r, 0, c.s));
      setText(o, cut(r, c.e));
      give(n.id, o.pid, i);
      return { k: o.k, s: 0 };
    }
    n.t = ser(cut(r, c.e));
    if (c.e < L || c.s < c.e) setText(o, cut(r, 0, c.s));
    give(n.id, o.pid, i + 1);
    return { k: nk, s: 0 };
  });
};
const backspace = c => {
  // 맨 앞에서 지우기: 앞 항목과 합친다. 처리했으면 true
  if (c.part === 'n') {
    if (c.o.r.n) return false;
    run(() => ({ k: c.o.k }));
    return true;
  }
  const o = c.o;
  if (o.k === '@' || c.s || c.e) return false;
  const i = rows.indexOf(o),
    p = rows[i - 1],
    r = runsOf(o.r.t);
  const gone = !len(r) && !o.has && !o.r.n;
  if (o.r.y && !(gone && /^h[123]$/.test(o.r.y))) {
    // 빈 제목(H1~H3)은 형식을 풀지 않고 바로 지운다
    run(() => {
      delete ed(o.r.id).y;
      return { k: o.k, s: 0 };
    });
    return true;
  }
  if (gone) {
    const nx = rows[1];
    delNodes([o.raw.id], () => (p ? { k: p.k } : nx ? { k: nx.k, s: 0 } : zoom === 'root' ? null : { k: '@' }));
    return true;
  }
  if (!p || p.pk !== o.pk || o.raw.m || p.raw.m || (o.has && p.has) || o.r.n) return true; // 바로 위가 같은 계층일 때만
  const pr = runsOf(p.r.t);
  run(() => {
    setText(p, [...pr, ...r]);
    for (const c of [...o.r.c]) {
      take(c);
      give(c, p.r.id, -1);
    }
    kill(o.raw.id);
    for (const i in N)
      if (linksIn(N[i].t).includes(o.raw.id)) ed(i).t = N[i].t.replaceAll(`data-n="${o.raw.id}"`, `data-n="${p.r.id}"`);
    return { k: p.k, s: len(pr) };
  });
  return true;
};
const style = (key, val) => {
  // 고른 글자, 없으면 항목 전체
  const c = ctx() || (selC && elOf(selC.k) && { ...selC, o: elOf(selC.k).$o }),
    g = !sel && c && c.part !== 'n' && c.e > c.s;
  const os = sel ? targets() : c ? [c.o] : targets();
  if (!os.length) return toast('먼저 글자나 항목을 고르세요');
  run(() => {
    const all = os.map(o => [o, runsOf(o.r.t)]),
      a = g ? c.s : 0,
      b = g ? c.e : 1e9;
    const on = all.every(([, r]) => cut(r, a, b).every(x => x.m[key] === val));
    for (const [o, r] of all)
      setText(o, [
        ...cut(r, 0, a),
        ...cut(r, a, b).map(x => {
          const m = { ...x.m };
          if (!val || on) delete m[key];
          else {
            m[key] = val;
            if (key === 'c') delete m.h;
            if (key === 'h') delete m.c;
          } // 글자 색과 하이라이트는 하나만
          return { t: x.t, m };
        }),
        ...cut(r, b),
      ]);
    return sel || !c ? { k: null } : { k: c.o.k, s: c.s, e: c.e };
  });
};
