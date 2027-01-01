/* 지금 화면의 상태 */
let quiet = false,
  page = null, // 노트에 없는 화면을 보는 중이면 그 화면
  zoom = 'root',
  rows = [],
  els = new Map(),
  sel = null,
  limit = 250,
  q = '',
  Q = null,
  keep = new Set(),
  openS = new Map(); // 검색 중 접은 상태: 'shut' | 'all'
const list = $('list'),
  head = $('head');
let lastF = null;
const where = () => {
  const c = ctx();
  return c ? { k: c.o.k, part: c.part, s: c.s, e: c.e } : sel ? { k: null } : lastF;
};
const elOf = k => (k === '@' ? head.firstChild : els.get(k));
const focus = f => {
  let e = elOf(f.k);
  if (!e) {
    const id = f.k.split('/').pop();
    const o = rows.find(o => o.raw.id === id);
    e = o && els.get(o.k);
  }
  if (!e) return;
  const el = f.part === 'n' ? e.$n : e.$t;
  if (f.part === 'n') e.$n.classList.remove('no');
  if (f.s !== undefined) {
    const c = ctx();
    if (!(c && c.el === el && c.s === f.s && c.e === (f.e ?? f.s))) caret(el, f.s, f.e ?? f.s);
  } else if (document.activeElement !== el) caret(el, 1e9);
  e.scrollIntoView({ block: 'nearest' });
  lastF = { k: e.dataset.k, part: f.part, s: f.s, e: f.e };
};
const target = () => {
  const c = ctx();
  if (c) return c.o;
  if (lastF) {
    const e = elOf(lastF.k);
    if (e && !e.$o.virt) return e.$o;
  }
  return null;
};
const targets = () => {
  if (sel) return rows.filter(o => sel.has(o.k) && !sel.has(o.pk) && !o.virt);
  const o = target();
  return o ? [o] : [];
};
const sibs = o => rows.filter(x => x.pk === o.pk);
