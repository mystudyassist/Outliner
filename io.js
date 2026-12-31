// 저장소: 노드를 하나씩 IndexedDB에 저장한다
const Store = (() => {
  let db = null;
  const LOG = n => 'log:' + String(n).padStart(10, '0');
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  return {
    async open() {
      const r = indexedDB.open('my-outliner', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('nodes', { keyPath: 'id' }); r.result.createObjectStore('meta'); };
      db = await Promise.race([req(r), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 5000))]);
      db.onversionchange = () => db.close();
    },
    async load() {
      const t = db.transaction(['nodes', 'meta']), m = t.objectStore('meta'), [nodes, meta, rev] = await Promise.all([req(t.objectStore('nodes').getAll()), req(m.get('s')), req(m.get('rev'))]);
      if (!nodes.length) return { N: null, meta: {}, rev: rev || 0 }; const N = {}; for (const n of nodes) N[n.id] = n; return { N, meta: meta || {}, rev: rev || 0 };
    },
    // 내가 아는 판(mine)이 최신일 때만 쓴다. 다른 창이 먼저 썼으면 쓰지 않고 null을 돌려준다
    write(mine, puts, dels, meta) {
      return new Promise((ok, no) => {
        const t = db.transaction(['nodes', 'meta'], 'readwrite'), s = t.objectStore('nodes'), m = t.objectStore('meta'), g = m.get('rev'); let out = null;
        g.onsuccess = () => { if ((g.result || 0) !== mine) return; out = mine + 1; for (const n of puts) s.put(n); for (const id of dels) s.delete(id); m.put(meta, 's'); m.put(out, 'rev'); m.put([...puts.map(n => n.id), ...dels], LOG(out)); m.delete(LOG(out - 400)); };
        t.oncomplete = () => ok(out); t.onabort = t.onerror = () => no(t.error);
      });
    },
    rev: () => req(db.transaction('meta').objectStore('meta').get('rev')).then(x => x || 0), meta: () => req(db.transaction('meta').objectStore('meta').get('s')).then(x => x || {}),
    async get(ids) { const s = db.transaction('nodes').objectStore('nodes'), v = await Promise.all(ids.map(i => req(s.get(i)))); return new Map(ids.map((i, k) => [i, v[k] || null])); },
    // 성경 원문. 노트와 따로 두며, 노트를 고치는 일은 이것을 건드리지 않는다. i: 정보, V: 본문(JSON 글)
    async bible(full) { const m = db.transaction('meta').objectStore('meta'), [i, V] = await Promise.all([req(m.get('bibleI')), full ? req(m.get('bible')) : null]); return i ? { i, V } : null; },
    setBible(i, V) { return new Promise((ok, no) => { const t = db.transaction('meta', 'readwrite'), m = t.objectStore('meta'); m.put(i, 'bibleI'); V ? m.put(V, 'bible') : m.delete('bible'); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); }); },
    // 스트롱 자료. 성경 원문과 같은 방식으로 따로 둔다
    async strong(full) { const m = db.transaction('meta').objectStore('meta'), [i, V] = await Promise.all([req(m.get('strongI')), full ? req(m.get('strong')) : null]); return i ? { i, V } : null; },
    setStrong(i, V) { return new Promise((ok, no) => { const t = db.transaction('meta', 'readwrite'), m = t.objectStore('meta'); m.put(i, 'strongI'); V ? m.put(V, 'strong') : m.delete('strong'); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); }); },
    // mine 뒤에 바뀐 것. 없으면 null
    async since(mine) {
      const t = db.transaction(['nodes', 'meta']), s = t.objectStore('nodes'), m = t.objectStore('meta'), rev = await req(m.get('rev')) || 0; if (rev === mine) return null;
      const meta = await req(m.get('s')), logs = rev > mine ? await req(m.getAll(IDBKeyRange.bound(LOG(mine + 1), LOG(rev)))) : [];
      if (rev < mine || logs.length !== rev - mine) return { rev, meta, all: true, nodes: await req(s.getAll()), gone: [] };
      const ids = [...new Set(logs.flat())], got = await Promise.all(ids.map(i => req(s.get(i)))); return { rev, meta, nodes: got.filter(Boolean), gone: ids.filter((_, k) => !got[k]) };
    },
  };
})();

// 세 갈래 합치기: base에서 내가 바꾼 것(mine)과 다른 쪽이 바꾼 것(other)을 모두 살린다. 같은 칸을 둘 다 바꿨으면 mine
const merge3 = (base, mine, other) => {
  const b = base || {}, o = {}, eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const k of new Set([...Object.keys(mine), ...Object.keys(other)])) { if (k === 'c') continue; const v = eq(mine[k], b[k]) ? other[k] : mine[k]; if (v !== undefined) o[k] = v; }
  const B = b.c || [], M = mine.c || [], O = other.c || []; if (eq(M, B)) o.c = [...O]; else if (eq(O, B)) o.c = [...M]; else {
    const inB = new Set(B), inO = new Set(O), c = M.filter(x => !inB.has(x) || inO.has(x)), has = new Set(c), inM = new Set(M);
    O.forEach((x, i) => { if (has.has(x) || (inB.has(x) && !inM.has(x))) return; let at = 0; for (let j = i - 1; j >= 0; j--) { const k = c.indexOf(O[j]); if (k >= 0) { at = k + 1; break; } } c.splice(at, 0, x); has.add(x); }); o.c = c; }
  return o;
};

// 가져오기: 글을 나무 모양으로 읽는다. 결과 [{r:[{t,m}], n, y, d, c, id, mir}]
const Outline = (() => {
  const node = (r, o = {}) => ({ r, n: '', c: [], ...o });
  const near = (hex, list) => { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = v(hex); let b = 0, m = 1e9; list.forEach((h, i) => { const d = v(h).reduce((s, x, j) => s + (x - a[j]) ** 2, 0); if (d < m) { m = d; b = i; } }); return b + 1; };
  const RX = [
    ['esc', /\\([\\`*_{}\[\]()#+\-.!>~=|])/], ['k', /`([^`]+)`/], ['wiki', /\[\[([^\[\]\n]+)\]\]/], ['url', /\[([^\[\]]*)\]\((https?:[^)\s]+)[^)]*\)/],
    ['mark', /<mark([^>]*)>(.*?)<\/mark>/i], ['col', /<span style="color:\s*(#[0-9a-f]{6})[^"]*">(.*?)<\/span>/i], ['tag', /<(b|strong|i|em|u|s|del)>(.*?)<\/\1>/i],
    ['b', /\*\*(\S(?:.*?\S)?)\*\*(?!\*)/], ['b', /(?<![\w가-힣_])__(\S(?:.*?\S)?)__(?![\w가-힣_])/], ['s', /~~(\S(?:.*?\S)?)~~/], ['h', /==(\S(?:.*?\S)?)==/],
    ['i', /(?<![\w*])\*(?![\s*])([^*]*?[^\s*])\*(?!\*)/], ['i', /(?<![\w가-힣_])_(?![\s_])([^_]*?[^\s_])_(?![\w가-힣_])/]];
  const inl = (s, m, X) => {
    const out = [];
    while (s) {
      let hit = null, kind; for (const [k, re] of RX) { const x = s.match(re); if (x && (!hit || x.index < hit.index)) { hit = x; kind = k; } }
      if (!hit) { out.push({ t: s, m }); break; } if (hit.index) out.push({ t: s.slice(0, hit.index), m });
      const [all, a, b] = hit;
      if (kind === 'esc') out.push({ t: a, m });
      else if (kind === 'k') out.push({ t: a, m: { ...m, k: 1 } });
      else if (kind === 'wiki') { const [to, as] = a.split('|'); out.push({ t: as || to, m: { ...m, a: '[[' + to } }); }
      else if (kind === 'url') out.push(...inl(a || b, { ...m, a: b }, X));
      else if (kind === 'mark') { const h = a.match(/#[0-9a-f]{6}/i); const z = { ...m, h: h ? near(h[0], X.h) : 3 }; delete z.c; out.push(...inl(b, z, X)); }
      else if (kind === 'col') out.push(...inl(b, m.h ? m : { ...m, c: near(a, X.c) }, X));
      else if (kind === 'tag') out.push(...inl(b, { ...m, [{ strong: 'b', em: 'i', del: 's' }[a.toLowerCase()] || a.toLowerCase()]: 1 }, X));
      else if (kind === 'h') { const z = { ...m, h: 3 }; delete z.c; out.push(...inl(a, z, X)); }
      else out.push(...inl(a, { ...m, [kind]: 1 }, X));
      s = s.slice(hit.index + all.length);
    }
    return out;
  };
  const md = (text, X) => {
    const root = node([]), st = [{ w: -1000, n: root }]; let last = null, lastW = 0, fence = null; // last: 바로 앞 목록 항목
    const lines = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n');
    let i = 0; if (lines[0] === '---') { const e = lines.indexOf('---', 1); if (e > 0 && e < 60) { const p = node([{ t: '속성', m: {} }], { n: lines.slice(1, e).join('\n') }); if (e > 1) root.c.push(p); i = e + 1; } }
    const add = (w, n) => { while (st.length > 1 && st[st.length - 1].w >= w) st.pop(); st[st.length - 1].n.c.push(n); st.push({ w, n }); return n; };
    for (; i < lines.length; i++) {
      const l = lines[i].replace(/\t/g, '    ').trimEnd(), w = l.search(/\S/);
      if (fence) { if (l.trim().startsWith(fence.q) && !l.trim().slice(fence.q.length).trim()) fence = null; else add(fence.w, node([{ t: l.slice(Math.min(fence.w, Math.max(w, 0))), m: {} }], { y: 'code' })); continue; }
      if (w < 0) continue; const s = l.trim(); let x;
      if (x = s.match(/^(`{3,}|~{3,})[^`]*$/)) { fence = { q: x[1], w }; last = null; continue; }
      if (w < 4 && /^([-*_])(\s*\1){2,}$/.test(s)) { last = null; continue; }
      if (w < 4 && (x = s.match(/^(#{1,6})\s+(.*?)\s*#*$/))) { const L = x[1].length; add(-100 + L, node(inl(x[2], {}, X), L < 4 ? { y: 'h' + L } : {})); last = null; continue; }
      if (x = s.match(/^([-*+•]|\d{1,4}[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/)) {
        const o = {}; let b = x[3], h; while (st.length > 1 && st[st.length - 1].w >= w) st.pop();
        if (/\d/.test(x[1])) { const k = st[st.length - 1].n.c; let c = 0; for (let j = k.length - 1; j >= 0 && k[j].y === 'num'; j--) c++; if (parseInt(x[1]) === c + 1) o.y = 'num'; else b = x[1] + ' ' + b; }
        if (x[2]) { o.y = 'todo'; if (x[2] !== ' ') o.d = 1; }
        if (h = b.match(/^(#{1,3})\s+(.*)$/)) { o.y = 'h' + h[1].length; b = h[2]; } else if (h = b.match(/^>\s+(.*)$/)) { o.y = 'quote'; b = h[1]; }
        last = add(w, node(inl(b, {}, X), o)); lastW = w; continue;
      }
      if (last && w > lastW) { last.n += (last.n ? '\n' : '') + l.slice(Math.min(w, lastW + (lastW % 4 === 0 && w >= lastW + 4 ? 4 : 2))); continue; }
      last = null; const q = s.match(/^>\s?(.*)$/); if (q) { if (q[1].trim()) add(w, node(inl(q[1].trim(), {}, X), { y: 'quote' })); } else add(w, node(inl(s, {}, X)));
    }
    return root.c;
  };
  const WF = { red: 1, orange: 2, yellow: 3, green: 4, teal: 5, blue: 6, sky: 6, purple: 7, gray: 8, grey: 8, pink: 9, brown: 10 };
  // 워크플로위 날짜 <time>을 YYYY-MM-DD로
  const day = h => h.replace(/<time([^>]*)>([^<]*)<\/time>/gi, (_, a, t) => { const g = k => a.match(new RegExp(`\\b${k}="(\\d+)"`, 'i'))?.[1], one = k => g(k + 'Year') && g(k + 'Month') && g(k + 'Day') ? `${g(k + 'Year')}-${g(k + 'Month').padStart(2, '0')}-${g(k + 'Day').padStart(2, '0')}` + (g(k + 'Hour') ? ` ${g(k + 'Hour').padStart(2, '0')}:${(g(k + 'Minute') || '0').padStart(2, '0')}` : '') : ''; const s = one('start'), e = one('end'); return s ? (e && e !== s ? `${s}~${e}` : s) : t; });
  const wf = h => day(h).replace(/class="([^"]*)"/g, (_, c) => { const o = c.split(/\s+/).map(k => { const x = k.match(/^(b?c)-(\w+)$/); return x && WF[x[2]] ? (x[1] === 'c' ? 'c' : 'h') + WF[x[2]] : ''; }).filter(Boolean); const h = o.find(k => k[0] === 'h'); return `class="${h || o[0] || ''}"`; });
  const opml = (text, runsOf) => {
    const d = new DOMParser().parseFromString(text.replace(/^\ufeff/, '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''), 'text/xml'), body = d.querySelector('body');
    if (d.querySelector('parsererror') || !body) throw new Error('opml');
    const tmp = document.implementation.createHTMLDocument('').createElement('div'), Y = ['todo', 'num', 'h1', 'h2', 'h3', 'para', 'quote', 'code'];
    const go = el => [...el.children].filter(e => e.tagName === 'outline').map(e => {
      const g = k => e.getAttribute(k); tmp.innerHTML = day(g('_note') || ''); const o = { n: tmp.textContent.trim(), id: g('_id'), mir: g('_mirror') }; if (Y.includes(g('_type'))) o.y = g('_type'); if (g('_complete') === 'true') o.d = 1;
      const r = runsOf(wf(g('text') ?? g('title') ?? '')), u = g('xmlUrl') || g('htmlUrl') || g('url'); if (u && /^https?:/.test(u) && r.length && !r.some(x => x.m.a)) r.forEach(x => x.m.a = u);
      return { ...node(r), ...o, c: go(e) }; });
    return go(body);
  };
  const count = t => t.reduce((s, x) => s + 1 + count(x.c), 0);
  return { md, opml, count };
})();
