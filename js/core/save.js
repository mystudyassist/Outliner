/* 저장, 여러 창 맞추기, 처음 읽기 */
// 바뀐 노드만 모아 저장한다. dirty: 바뀐 노드 -> 마지막으로 맞춘 때의 모습
// 다른 창이 먼저 저장했으면 그 내용을 받아 합친 뒤 저장하므로 서로 덮어쓰지 않는다
let gen = 0,
  saveT = 0,
  storeOK = true,
  idb = false,
  rev = 0,
  dirty = new Map(),
  flying = null,
  lastMeta = {},
  fresh = false,
  bk = '';
const JKEY = KEY + '-pending',
  TAB = uid(),
  cp = n => (n ? { ...n, c: [...n.c] } : null),
  mark = (id, before) => {
    if (!dirty.has(id)) dirty.set(id, before);
  };
const meta = () => ({ star, hide, last, barH, keymap, tagC, bk }),
  setMeta = m => ({ star = [], hide = false, last = last, barH = {}, keymap = { m: {}, w: {} }, tagC = {}, bk = '' } = m),
  J = x => JSON.stringify(x),
  plainMeta = () => JSON.parse(J(meta()));
const failed = () => {
  if (storeOK) toast('이 브라우저에 저장하지 못했습니다. 내보내기로 복사해 두세요.', 5000);
  storeOK = false;
};
let chan = null;
try {
  chan = new BroadcastChannel(KEY);
  chan.onmessage = e => {
    if (NEWS[e.data]) safe(NEWS[e.data]);
    else if (e.data > rev) poke();
  };
} catch {}
let busy = null,
  again = false,
  want = false;
const poke = () => {
  if (!idb) return;
  want = true;
  flush();
};
const flush = () => {
  clearTimeout(saveT);
  saveT = 0;
  if (!idb) {
    try {
      localStorage.setItem(KEY, J({ N, ...meta() }));
      storeOK = true;
      dirty.clear();
    } catch {
      failed();
    }
    return Promise.resolve();
  }
  if (busy) {
    again = true;
    return busy;
  }
  return (busy = (async () => {
    do {
      again = false;
      try {
        await syncOnce();
      } catch {
        failed();
        break;
      }
    } while (again);
  })().finally(() => {
    busy = null;
  }));
};
const syncOnce = async () => {
  for (let k = 0; k < 9; k++) {
    if (want) {
      want = false;
      await pull();
    }
    const m = plainMeta();
    if (!dirty.size && J(m) === J(lastMeta)) return;
    const fly = (flying = dirty);
    dirty = new Map();
    const puts = [],
      dels = [];
    for (const id of fly.keys()) N[id] ? puts.push(cp(N[id])) : dels.push(id);
    const undo = () => {
      for (const [id, b] of fly) dirty.set(id, b);
      flying = null;
    };
    let got;
    try {
      got = await Store.write(rev, puts, dels, m);
    } catch (e) {
      undo();
      throw e;
    }
    if (got === null) {
      undo();
      await pull();
      continue;
    }
    flying = null;
    fresh = false;
    rev = got;
    lastMeta = m;
    storeOK = true;
    chan?.postMessage(rev);
    if (!dirty.size)
      try {
        localStorage.removeItem(JKEY + ':' + TAB);
      } catch {}
    return;
  }
  save();
};
const pull = async () => {
  const r = await Store.since(rev);
  if (!r) return;
  gen++;
  const ids = new Set(r.nodes.map(n => n.id));
  // 끄는 중이거나 바로 그 노드를 한글로 조합하는 중이면 잠깐 기다린다
  for (let i = 0; i < 60; i++) {
    const c = ctx();
    if (!(D && D.on) && !SW && !(ime && c && ids.has(c.o.r.id))) break;
    await new Promise(z => setTimeout(z, 80));
  }
  const f = where(),
    hit = new Set();
  if (fresh) {
    fresh = false;
    for (const i in N) delete N[i];
    dirty.clear();
    r.all = true;
  }
  const set = (o, n) => {
    for (const k in o) if (!(k in n)) delete o[k];
    Object.assign(o, n);
  };
  if (r.all) for (const i in N) if (!ids.has(i) && dirty.get(i) !== null) r.gone.push(i);
  for (const n of r.nodes) {
    const o = N[n.id],
      b = dirty.get(n.id);
    if (b === undefined) {
      if (!o) N[n.id] = n;
      else if (J(o) !== J(n)) set(o, n);
      else continue;
      hit.add(n.id);
      continue;
    }
    dirty.set(n.id, cp(n));
    if (!o) continue;
    set(o, merge3(b, o, n));
    hit.add(n.id);
  }
  for (const i of r.gone)
    if (i !== 'root' && N[i]) {
      delete N[i];
      dirty.delete(i);
      hit.add(i);
    }
  repair(new Set([...hit, ...dirty.keys()]));
  rev = r.rev;
  if (r.meta) {
    const mine = plainMeta(),
      out = {};
    for (const k in mine) out[k] = J(mine[k]) === J(lastMeta[k]) && k in r.meta ? r.meta[k] : mine[k];
    const ch = J(out) !== J(mine);
    lastMeta = r.meta;
    if (ch) {
      setMeta(out);
      buildKeys();
    } else if (!hit.size) return;
  }
  if (hit.size) {
    let k = -1;
    undoS.forEach((t, i) => {
      for (const id of t.b.keys())
        if (hit.has(id)) {
          k = i;
          break;
        }
    });
    if (k >= 0) undoS.splice(0, k + 1);
    redoS = [];
    if (sel) {
      sel = null;
      anc = null;
    }
  } // 다른 창이 고친 곳은 이 창에서 되돌리지 않는다
  render(f && f.k ? f : null);
  place();
};
// 합친 뒤 부모와 자식이 서로 맞는지 살핀다
const repair = ids => {
  const kids = new Map(),
    kid = p => {
      let s = kids.get(p);
      if (!s) kids.set(p, (s = new Set(N[p].c)));
      return s;
    },
    push = (p, i) => {
      if (kid(p).has(i)) return;
      mark(p, cp(N[p]));
      N[p].c.push(i);
      kid(p).add(i);
    };
  const root = i => {
    mark(i, cp(N[i]));
    N[i].p = 'root';
    push('root', i);
  };
  for (const i of ids) {
    const n = N[i];
    if (!n || i === 'root') continue;
    if (!N[n.p] || N[n.p].m) {
      root(i);
      continue;
    }
    const seen = new Set([i]);
    for (let x = N[n.p]; x && x.id !== 'root'; x = N[x.p]) {
      if (seen.has(x.id)) {
        root(i);
        break;
      }
      seen.add(x.id);
    }
  }
  for (const i of ids) {
    const n = N[i];
    if (n && i !== 'root') push(n.p, i);
  }
  for (const i of new Set([...ids, 'root'])) {
    const n = N[i];
    if (!n) continue;
    const s = new Set(),
      c = n.c.filter(x => N[x] && N[x].p === i && !s.has(x) && s.add(x));
    if (c.length !== n.c.length) {
      mark(i, cp(n));
      n.c = c;
    }
  }
};
const BIG = 2000,
  save = () => {
    gen++;
    clearTimeout(saveT);
    saveT = setTimeout(flush, dirty.size > BIG ? 0 : 250);
  };
addEventListener('beforeunload', e => {
  if ((saveT || busy) && dirty.size + (flying ? flying.size : 0) > BIG) {
    flush();
    e.preventDefault();
  }
});
const leave = () => {
  if (!saveT && !busy) return;
  if (idb)
    try {
      const all = new Map([...dirty, ...(flying || [])]);
      if (all.size) localStorage.setItem(JKEY + ':' + TAB, J({ v: 2, i: [...all].map(([id, b]) => [id, b, N[id] || null]) }));
    } catch {}
  flush();
};
addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => (document.hidden ? leave() : poke()));
addEventListener('pageshow', () => poke());
addEventListener('focus', () => poke());
if (!chan) setInterval(() => document.hidden || poke(), 4000);
let ime = false;
document.addEventListener('compositionstart', () => {
  ime = true;
});
document.addEventListener('compositionend', () => {
  ime = false;
});
N = { root: { id: 'root', p: null, t: '홈', n: '', c: [] } };
const boot = async () => {
  let old = null;
  try {
    old = JSON.parse(localStorage.getItem(KEY));
  } catch {}
  try {
    await Store.open();
    const s = await Store.load();
    idb = true;
    rev = s.rev;
    if (s.N && s.N.root) {
      N = s.N;
      setMeta(s.meta);
      lastMeta = plainMeta();
      const ids = new Set();
      try {
        for (const k of Object.keys(localStorage).filter(k => k.startsWith(JKEY))) {
          // 갑자기 닫힌 창이 남긴 것 이어 붙이기
          const j = JSON.parse(localStorage.getItem(k));
          if (j.p) j.i = [...j.p.map(n => [n.id, cp(N[n.id]), n]), ...j.d.map(x => [x, cp(N[x]), null])];
          for (const [id, b, n] of j.i) {
            const o = N[id];
            if (!n) {
              if (o && id !== 'root') {
                mark(id, cp(o));
                delete N[id];
                ids.add(id);
              }
              continue;
            }
            if (!o) {
              if (b) continue;
              mark(id, null);
              N[id] = n;
            } else {
              const x = merge3(b, n, o);
              if (J(x) === J(o)) continue;
              mark(id, cp(o));
              N[id] = x;
            }
            ids.add(id);
          }
          localStorage.removeItem(k);
        }
      } catch {}
      if (ids.size) {
        for (const i of [...ids]) if (N[i]) ids.add(N[i].p);
        ids.delete(null);
        repair(ids);
        save();
      }
      return;
    }
  } catch {
    idb = false;
  }
  if (old && old.N && old.N.root) {
    N = old.N;
    setMeta(old);
  } else {
    seed();
    fresh = true;
  } // 예전 저장분은 그대로 옮겨 온다
  if (idb) {
    for (const i in N) mark(i, null);
    save();
  }
};
