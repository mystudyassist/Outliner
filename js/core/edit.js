/* 노드 바꾸기와 되돌리기. 바꾸는 일은 모두 run() 안에서 한다 */
let undoS = [],
  redoS = [],
  tx = null;
const copy = n => (n ? { ...n, c: [...n.c] } : null);
const ed = id => {
  if (tx && !tx.b.has(id)) tx.b.set(id, copy(N[id]));
  return N[id];
};
const put = n => {
  if (tx && !tx.b.has(n.id)) tx.b.set(n.id, null);
  return (N[n.id] = n);
};
const run = (fn, kind) => {
  // fn이 {k,s,e,part} 초점을 돌려준다
  const f = where();
  tx = { b: new Map(), f, kind, at: Date.now() };
  let r;
  try {
    r = fn();
  } finally {
    const t = tx;
    tx = null;
    if (t.b.size) {
      for (const [id, b] of t.b) mark(id, b && cp(b));
      t.a = r || f;
      undoS.push(t);
      if (undoS.length > 300) undoS.shift();
      redoS = [];
      save();
    }
  }
  render(r === undefined ? f : r);
};
const swap = (from, to, back) => {
  const t = from.pop();
  if (!t) return toast(back ? '되돌릴 내용이 없습니다' : '다시 실행할 내용이 없습니다');
  const b = new Map();
  for (const [id, o] of t.b) {
    mark(id, cp(N[id]));
    b.set(id, copy(N[id]));
    if (o) N[id] = copy(o);
    else delete N[id];
  }
  to.push({ ...t, b, kind: null });
  save();
  if (!N[zoom]) zoom = 'root';
  document.activeElement?.blur?.();
  sel = null;
  render(back ? t.f : t.a);
};
const take = id => {
  const n = ed(id),
    p = ed(n.p);
  p.c.splice(p.c.indexOf(id), 1);
  return n;
};
const give = (id, pid, i) => {
  ed(id).p = pid;
  const p = ed(pid);
  p.c.splice(i < 0 ? p.c.length : i, 0, id);
};
const kill = id => {
  const inside = new Set(),
    go = i => {
      inside.add(i);
      N[i].c.forEach(go);
    };
  go(id);
  const mir = {};
  for (const i in N) {
    const n = N[i];
    if (n.m && inside.has(n.m) && !inside.has(i)) (mir[n.m] ||= []).push(i);
  }
  const rm = i => {
    if (mir[i]) {
      // 미러가 남아 있으면 원본을 그 자리로 옮겨 내용을 지킨다
      const m = N[mir[i][0]],
        pid = m.p,
        at = N[pid].c.indexOf(m.id);
      take(m.id);
      delete N[m.id];
      take(i);
      give(i, pid, at);
      return;
    }
    [...N[i].c].forEach(rm);
    take(i);
    delete N[i];
  };
  rm(id);
};
const clone = (id, pid) => {
  const o = N[id],
    n = put({ ...copy(o), id: uid(), p: pid, c: [] });
  n.c = o.c.map(c => clone(c, n.id));
  return n.id;
};
const mirrorOf = (rid, pid, i) => {
  const m = put(mk(pid, { m: rid }));
  give(m.id, pid, i);
  return m.id;
};
