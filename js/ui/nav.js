/* 확대, 뒤로 가기, 검색, 여러 개 선택 */
const go = (id, f) => {
  id = real(id)?.id || 'root';
  const h = '#' + (id === 'root' ? 'home' : id);
  if (location.hash !== h) {
    nextF = f;
    location.hash = h;
  } else {
    zoom = id;
    render(f);
  }
};
let nextF;
// 검색어는 방문 기록에 함께 남겨서, 결과에서 들어갔다가 뒤로 오면 그 검색 결과를 그대로 보인다
const views = new Map();
let back = null;
const keepQ = () => {
  try {
    history.replaceState(q ? { q } : null, '');
  } catch {}
};
const onHash = () => {
  const id = location.hash.slice(1),
    pg = N[id] ? null : pageAt(id),
    z = N[id] ? real(id)?.id : 'root',
    f = nextF;
  nextF = undefined;
  if (!z || (z === zoom && !pg && !page)) return;
  if (pg && page && pg.key === page.key) return;
  let old = null;
  try {
    old = history.state?.q || null;
  } catch {}
  const from = zoom;
  if (shownQ) {
    views.set(from + '|' + shownQ, { y: lastY, limit, open: [...openS] });
    back = { id: from, q: shownQ };
  }
  zoom = z;
  page = pg;
  limit = 250;
  sel = null;
  keep.clear();
  openS.clear();
  lastF = null;
  document.activeElement?.blur?.();
  const to = f === 'q' ? q : old || '';
  let v = null;
  if (to) {
    v = views.get(z + '|' + to);
    if (v) {
      limit = v.limit;
      v.open.forEach(([k, z]) => openS.set(k, z));
    }
    back = null;
  }
  q = to;
  Q = query(to);
  $('q').value = to;
  document.body.classList.toggle('finding', !!to);
  keepQ();
  if (z === 'root') back = null;
  // 컴퓨터에서 노드에 들어가면 커서를 첫 하위 노드 맨 앞에 둔다. 하위가 없으면 커서를 두지 않는다
  if (!to && !pg && !touch && z !== 'root' && (f === undefined || f?.k === '@')) {
    render(null);
    const o = rows.find(x => !x.virt && x.k !== '@');
    if (o) focus({ k: o.k, s: 0 });
  } else render(to ? null : f || null);
  scrollTo(0, v ? v.y : 0);
  lastY = scrollY;
  if (innerWidth < 1000) document.body.classList.remove('side');
};
addEventListener('hashchange', onHash);
let lastY = 0,
  shownQ = '';
try {
  history.scrollRestoration = 'manual';
} catch {}
const here = () => {
  const i = location.hash.slice(1);
  return !page && (N[i] ? real(i)?.id : 'root') === zoom;
};
addEventListener(
  'scroll',
  () => {
    if (shownQ && here()) lastY = scrollY;
  },
  { passive: true },
);
const endFind = () => {
  $('q').value = '';
  document.body.classList.remove('finding');
  $('q').blur();
  search('');
};
const search = s => {
  if (s && page) {
    page = null;
    try {
      history.replaceState(null, '', '#home');
    } catch {}
  }
  q = s;
  Q = query(s);
  back = null;
  lastY = 0;
  keepQ();
  keep.clear();
  openS.clear();
  limit = 250;
  sel = null;
  render(null);
  if (s) scrollTo(0, 0);
};
const setSel = (a, b) => {
  const i = rows.findIndex(o => o.k === a),
    j = rows.findIndex(o => o.k === b);
  if (i < 0 || j < 0) return;
  const [x, y] = i < j ? [i, j] : [j, i];
  let s = rows.slice(x, y + 1);
  const d = Math.min(...s.map(o => o.d));
  if (s[0].d > d) {
    let k = x;
    while (rows[k].d > d) k--;
    s = rows.slice(k, y + 1);
  }
  sel = new Set(s.map(o => o.k));
  for (const o of rows) if (sel.has(o.pk)) sel.add(o.k);
  anc = [a, b];
  document.activeElement?.blur?.();
  getSelection().removeAllRanges();
  for (const e of els.values()) e.classList.toggle('on', sel.has(e.dataset.k));
  bar();
  els.get(b)?.scrollIntoView({ block: 'nearest' });
};
let anc = null;
const unsel = f => {
  sel = null;
  anc = null;
  render(f);
};
