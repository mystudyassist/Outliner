/* 성경 가지: 워크플로위 달력처럼 홈 맨 위의 "성경" → 책 → 장 → 절.
   책·장·절은 라이브러리의 성경 원문으로 그때그때 그린다(노트에 저장하지 않음).
   절에 쓴 느낀 점은 홈의 "성경 느낀 점" › 책 › "(창 1:1)" 아래에 진짜 노드로 둔다.
   절마다 그 성구를 적은 다른 노드를 "n found"로 보인다 */
const BT_NAMES =
  '창세기|출애굽기|레위기|민수기|신명기|여호수아|사사기|룻기|사무엘 상|사무엘 하|열왕기 상|열왕기 하|역대기 상|역대기 하|에스라|느헤미야|에스더|욥기|시편|잠언|전도서|아가|이사야|예레미야|예레미야 애가|에스겔|다니엘|호세아|요엘|아모스|오바댜|요나|미가|나훔|하박국|스바냐|학개|스가랴|말라기|마태복음|마가복음|누가복음|요한복음|사도행전|로마서|고린도 전서|고린도 후서|갈라디아서|에베소서|빌립보서|골로새서|데살로니가 전서|데살로니가 후서|디모데 전서|디모데 후서|디도서|빌레몬서|히브리서|야고보서|베드로 전서|베드로 후서|요한 1서|요한 2서|요한 3서|유다서|요한 계시록'.split(
    '|',
  );
// 2027-01-01 (17) 전의 이름. "성경 느낀 점" 아래의 이 이름 가지는 앱을 열 때 새 이름으로 바꾼다
const BT_OLD = {
  사무엘상: 8,
  사무엘하: 9,
  열왕기상: 10,
  열왕기하: 11,
  역대상: 12,
  역대하: 13,
  예레미야애가: 24,
  고린도전서: 45,
  고린도후서: 46,
  데살로니가전서: 51,
  데살로니가후서: 52,
  디모데전서: 53,
  디모데후서: 54,
  베드로전서: 59,
  베드로후서: 60,
  요한1서: 61,
  요한2서: 62,
  요한3서: 63,
  요한계시록: 65,
};
const btBookOf = t => BT_OLD[t] ?? BT_NAMES.indexOf(t);
const BT_ROOT = '성경 느낀 점';
const btCh = b => (b === 18 ? '편' : '장');
const btRef = k => Lib.bible.ref(k);

// 성경 원문의 책 › 장 › 절 목록
let btB = null;
const btBooks = () => {
  if (!Lib.bible.text) return null;
  if (btB && btB.V === Lib.bible.text.V) return btB;
  const ch = new Map(),
    vs = new Map();
  for (const s in Lib.bible.text.V) {
    const k = +s,
      b = Math.floor(k / 1e6),
      c = Math.floor(k / 1000) % 1000,
      bc = b * 1000 + c;
    if (!vs.has(bc)) {
      vs.set(bc, []);
      (ch.get(b) || ch.set(b, []).get(b)).push(c);
    }
    vs.get(bc).push(k % 1000);
  }
  for (const l of ch.values()) l.sort((a, b) => a - b);
  for (const l of vs.values()) l.sort((a, b) => a - b);
  btB = { V: Lib.bible.text.V, ch, vs, books: [...ch.keys()].sort((a, b) => a - b) };
  return btB;
};
const btVs = (b, c) => btBooks()?.vs.get(b * 1000 + c) || [];

// 느낀 점 가지 찾기(만들지 않음)
const btKid = (pid, t) => {
  const p = N[pid];
  if (!p) return null;
  for (const i of p.c) if (!N[i].m && text(N[i]).p.trim() === t) return N[i];
  return null;
};
const btHome = () => btKid('root', BT_ROOT);
// "#느낀점" 태그가 있는 노드는 found가 아니라 느낀 점으로 보인다
const BT_TAG = /(?<![^\s(])#느낀점(?![^\s#@,.;:!?()\[\]"'])/;
const btVk = id => {
  const f = Lib.bible.find(text(N[id]).p)[0];
  return f && f.r.length ? f.b * 1e6 + f.r[0][0] : -1;
};
const btDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// run() 안에서 부른다: "성경 느낀 점 › 책"을 찾거나 만들어 그 id를 돌려준다
const btBookNode = b => {
  let h = btHome();
  if (!h) {
    h = put(mk('root', { t: esc(BT_ROOT) }));
    give(h.id, 'root', -1);
  }
  let bn = N[h.id].c.map(i => N[i]).find(n => !n.m && btBookOf(text(n).p.trim()) === b);
  if (!bn) {
    bn = put(mk(h.id, { t: esc(BT_NAMES[b]) }));
    const at = N[h.id].c.findIndex(i => btBookOf(text(N[i]).p.trim()) > b);
    give(bn.id, h.id, at);
  }
  return bn.id;
};

// 성구 → 그 성구를 적은 노드. 바뀐 노드만 다시 읽는다
const btIx = { gen: -1, at: new Map(), by: new Map() };
const btKeys = n => {
  const o = new Set();
  for (const f of refs(n)) {
    if (f.b === undefined || f.b < 0) continue;
    for (const [a, z] of f.r) {
      if (z % 1000 === 999 && a % 1000 <= 1) continue; // 장 전체는 절에 넣지 않는다
      let n0 = 0;
      for (let c = Math.floor(a / 1000); c <= Math.floor(z / 1000) && n0 < 300; c++) {
        const l = btVs(f.b, c),
          lo = c === Math.floor(a / 1000) ? a % 1000 : 0,
          hi = c === Math.floor(z / 1000) ? z % 1000 : 999;
        if (!l.length) for (let v = lo; v <= Math.min(hi, 200); v++, n0++) o.add(f.b * 1e6 + c * 1000 + v);
        else for (const v of l) if (v >= lo && v <= hi && n0++ < 300) o.add(f.b * 1e6 + c * 1000 + v);
      }
    }
  }
  return [...o];
};
const btIndex = () => {
  if (btIx.gen === gen && btIx.bx === Lib.bible.text) return btIx;
  const by = btIx.bx === Lib.bible.text ? btIx.by : ((btIx.at = new Map()), new Map()),
    at = btIx.at,
    out = (id, l) => {
      for (const k of l) {
        const a = by.get(k),
          x = a ? a.indexOf(id) : -1;
        if (x >= 0) a.length === 1 ? by.delete(k) : a.splice(x, 1);
      }
    };
  let cnt = 0;
  for (const id in N) {
    const n = N[id];
    if (n.m || id === 'root') continue;
    cnt++;
    const e = at.get(id);
    if (e && e.t === n.t && e.n === n.n && e.p === n.p) continue;
    if (e) out(id, e.k);
    const k = n.t.length || n.n ? btKeys(n) : [];
    at.set(id, { t: n.t, n: n.n, p: n.p, k, note: k.length > 0 && BT_TAG.test(text(n).p) });
    for (const x of k) {
      const l = by.get(x) || by.set(x, []).get(x);
      if (!l.includes(id)) l.push(id);
    }
  }
  if (at.size > cnt)
    for (const [id, e] of at)
      if (!N[id] || N[id].m) {
        out(id, e.k);
        at.delete(id);
      }
  Object.assign(btIx, { gen, bx: Lib.bible.text, by });
  return btIx;
};
// 날짜(글 맨 앞) 순서, 같으면 노트 순서
const btSort = l =>
  l.sort((a, b) =>
    text(N[a]).p.slice(0, 10) < text(N[b]).p.slice(0, 10) ? -1 : text(N[a]).p.slice(0, 10) > text(N[b]).p.slice(0, 10) ? 1 : 0,
  );
const btNotes = k => btSort((btIndex().by.get(k) || []).filter(i => N[i] && btIx.at.get(i)?.note));
const btFound = k => (btIndex().by.get(k) || []).filter(i => N[i] && !btIx.at.get(i)?.note);
// 장이나 책 안에 걸린 노드 수(느낀 점과 found)
const btCount = (b, c) => {
  const s = new Set(),
    by = btIndex().by,
    cs = c === undefined ? btBooks()?.ch.get(b) || [] : [c];
  for (const x of cs)
    for (const v of btVs(b, x)) {
      const k = b * 1e6 + x * 1000 + v;
      for (const i of by.get(k) || []) if (N[i]) s.add(i);
    }
  return s.size;
};

// 화면에 그리는 행(노트에 없음)
const btRow = (k, kind, t, o = {}) => ({
  k,
  pk: o.pk ?? '',
  pid: null,
  raw: null,
  r: { id: 'bt' + k, t, n: '', c: [] },
  d: o.d || 0,
  has: !!o.has,
  open: !!o.open,
  num: 0,
  virt: true,
  bt: kind,
  ...o,
});
const btV = (b, c, v) => {
  const k = b * 1e6 + c * 1000 + v;
  return Lib.bible.text && k in Lib.bible.text.V ? Lib.bible.trim(Lib.bible.text.V[k], v) : '';
};
// 성경 원문과 함께 둔 제목 글(히브리어 글자, 시편 권). EPUB에서 읽을 때 생긴다
const btHd = k => Lib.bible.text?.i?.hd?.[k] || [];
const BT_BOOK_HD = /^(제\s*\d+\s*권|BOOK (ONE|TWO|THREE|FOUR|FIVE)\b)/i; // 시편 권 제목(한국어, 영어)
// 절 글: 절 가운데 제목은 그 자리에서 줄을 바꿔 가운데에 보인다. 절 앞 제목은 따로 돌려준다
const btVerseHtml = (k, t) => {
  const pre = [],
    mid = [];
  for (const [h, a] of btHd(k)) {
    if (BT_BOOK_HD.test(h)) continue;
    const i = a ? t.indexOf(a) : -1;
    i > 0 ? mid.push([i, h]) : pre.push(h);
  }
  mid.sort((x, y) => x[0] - y[0]);
  let html = '',
    at = 0;
  for (const [i, h] of mid) {
    html += esc(t.slice(at, i).trimEnd()) + `<span class="bth">${esc(h)}</span>`;
    at = i;
  }
  return { pre, html: html + esc(t.slice(at)) };
};
// 느낀 점 하나를 행으로(하위 노드는 그대로 펼치고 접는다). 위아래 노드와 형제가 아니므로 loose
const btNoteRow = (id, key, d, k, out) => {
  const raw = N[id],
    o = {
      k: key + '/' + id,
      pk: key,
      pid: raw.p,
      raw,
      r: raw,
      d,
      has: raw.c.length > 0,
      open: false,
      num: 0,
      loose: true,
      vk: k,
    };
  o.open = o.has && !raw.x;
  out.push(o);
  if (o.open) walk(id, o.k, d + 1, [id], out);
};
// 펼친 절 안: 느낀 점(없으면 쓰기 칸), found
// 보고 있는 동안 고쳐도 느낀 점은 처음 보인 절에 그대로 둔다(화면을 떠나면 새로 정한다)
const btStuck = (pg, k) => {
  const st = pg.stick,
    ids = new Set();
  for (const i of btNotes(k)) if (!st.has(i) || st.get(i).has(k)) ids.add(i);
  for (const [i, ks] of st) if (ks.has(k) && N[i]) ids.add(i);
  for (const i of ids) if (!st.has(i)) st.set(i, new Set(btIx.at.get(i)?.k || [k]));
  // 다른 느낀 점의 하위 노드가 된 것은 그 안에서만 보인다
  const under = i => {
    for (let n = N[N[i].p]; n; n = N[n.p]) if (ids.has(n.id)) return true;
    return false;
  };
  return btSort([...ids].filter(i => !under(i)));
};
const btInside = (pg, k, key, d, out) => {
  const notes = btStuck(pg, k);
  for (const id of notes) btNoteRow(id, key, d, k, out);
  if (!notes.length) out.push(btRow(key + '#w', 'write', '느낀 점 쓰기', { d, pk: key + '#x', vk: k }));
  const f = btFound(k);
  if (f.length) {
    out.push(btRow(key + '#h', 'head', `${f.length} found scripture`, { d, pk: key + '#x' }));
    for (const id of f) {
      const n = N[id];
      out.push({ ...btRow(key + '#f/' + id, 'found', n.t, { d, pk: key + '#f', to: id, path: path(id) }), r: n, raw: n });
    }
  }
};
const btFix = r => {
  r.raw ||= r.r;
  return r;
};
const btPage = h => {
  const m = h.match(/^bible(?:-(\d+)(?:-(\d+)(?:-(\d+))?)?)?$/);
  if (!m) return null;
  const [b, c, v] = [m[1], m[2], m[3]].map(x => (x === undefined ? undefined : +x)),
    crumb = [['#bible', '성경']];
  if (b !== undefined) crumb.push([`#bible-${b}`, BT_NAMES[b] || '?']);
  if (c !== undefined) crumb.push([`#bible-${b}-${c}`, `${c}${btCh(b)}`]);
  if (v !== undefined) crumb.push([h ? '#' + h : '', `${v}절`]);
  const pg = {
    key: h,
    crumb,
    open: new Set(),
    stick: new Map(),
    up: crumb.length > 1 ? crumb[crumb.length - 2][0] : '#home',
    title: v !== undefined ? btRef(b * 1e6 + c * 1000 + v) : crumb[crumb.length - 1][1],
    home: null,
    fold: on => {
      if (c === undefined || v !== undefined) return;
      pg.open.clear();
      if (on) for (const x of btVs(b, c)) pg.open.add(b * 1e6 + c * 1000 + x);
      render(where());
    },
    // ⌘⇧←/→(이전·다음 형제 페이지): 책, 장, 절을 하나씩. 끝에 닿으면 다음 책·장으로 넘어간다
    step: d => {
      const B = btBooks();
      if (!B || b === undefined) return;
      const L = [];
      if (c === undefined) for (const x of B.books) L.push(`#bible-${x}`);
      else if (v === undefined) for (const x of B.books) for (const y of B.ch.get(x) || []) L.push(`#bible-${x}-${y}`);
      else
        for (const x of B.books) for (const y of B.ch.get(x) || []) for (const z of btVs(x, y)) L.push(`#bible-${x}-${y}-${z}`);
      const i = L.indexOf('#' + h),
        t = L[i + d];
      if (i >= 0 && t) location.hash = t;
    },
    rows: () => {
      const out = [],
        B = btBooks();
      pg.home = null;
      if (!B) return out;
      if (b === undefined) {
        for (const x of B.books) out.push(btRow('/b' + x, 'book', esc(BT_NAMES[x]), { to: `#bible-${x}`, cnt: btCount(x) }));
      } else if (c === undefined) {
        for (const x of B.ch.get(b) || []) {
          for (const v of btVs(b, x).slice(0, 2))
            for (const [h] of btHd(b * 1e6 + x * 1000 + v))
              if (BT_BOOK_HD.test(h)) out.push(btRow(`/h${x}`, 'bkhd', esc(h), { pk: '#hd' }));
          out.push(btRow(`/c${x}`, 'chap', esc(`${x}${btCh(b)}`), { to: `#bible-${b}-${x}`, cnt: btCount(b, x) }));
        }
      } else if (v === undefined) {
        for (const x of btVs(b, c)) {
          const k = b * 1e6 + c * 1000 + x,
            key = '/v' + k,
            has = btStuck(pg, k).length > 0 || btFound(k).length > 0,
            open = pg.open.has(k),
            vh = btVerseHtml(k, btV(b, c, x));
          vh.pre.forEach((h, i) => out.push(btRow(`/h${k}-${i}`, 'lethd', esc(h), { pk: '#hd' })));
          out.push(
            btRow(key, 'verse', (x ? `<span class="btn">${x}</span>` : '') + vh.html, {
              has,
              open: open && has,
              vk: k,
              cnt: btFound(k).length,
              to: `#bible-${b}-${c}-${x}`,
              sup: !x,
            }),
          );
          if (open) btInside(pg, k, key, 1, out);
        }
      } else {
        btInside(pg, b * 1e6 + c * 1000 + v, '', 0, out);
      }
      return out.map(btFix);
    },
  };
  return pg;
};
// 새 느낀 점: "성경 느낀 점 › 책" 아래에 "날짜 #느낀점 (출 6:9) "를 넣는다. 그대로 두고 떠나면 없앤다
let btFresh = null;
const btWrite = (k, key, after) => {
  if (page && page.open) page.open.add(k);
  const pre = `${btDay()} #느낀점 (${btRef(k)}) `;
  run(() => {
    const p = btBookNode(Math.floor(k / 1e6)),
      n = put(mk(p, { t: esc(pre) })),
      c = N[p].c;
    let at = after && c.includes(after) ? c.indexOf(after) + 1 : c.findIndex(i => btVk(i) > k);
    give(n.id, p, at);
    btFresh = { id: n.id, t: pre.trim() };
    return { k: key + '/' + n.id, s: pre.length };
  }, 'btnew');
};
document.addEventListener('focusout', e => {
  const r = e.target.closest?.('.row');
  if (!r || !btFresh || r.$o?.raw?.id !== btFresh.id) return;
  const { id, t: pre } = btFresh;
  setTimeout(() => {
    const n = N[id],
      t = undoS[undoS.length - 1];
    if (document.activeElement?.closest?.('.row')?.$o?.raw?.id === id) return;
    btFresh = null;
    if (!n || n.c.length || n.n || text(n).p.trim() !== pre || !t || t.kind !== 'btnew' || !t.b.has(id)) return;
    undoS.pop();
    for (const [i, o] of t.b) {
      mark(i, N[i] ? cp(N[i]) : null);
      if (o) N[i] = copy(o);
      else delete N[i];
    }
    save();
    render(where());
  }, 0);
});
// 막 만든 느낀 점에서 Tab: 바로 위 느낀 점의 하위 노드(긴 글)로 바꾼다
const btTab = e => {
  const c = ctx();
  if (!c || !c.o.loose || btFresh?.id !== c.o.raw.id || text(c.o.r).p.trim() !== btFresh.t) return;
  const o = c.o,
    i = rows.indexOf(o),
    p = rows.slice(0, i).findLast(x => x.pk === o.pk && x.loose);
  if (!p) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  btFresh = null;
  page.stick?.delete(o.raw.id);
  run(() => {
    take(o.raw.id);
    give(o.raw.id, p.raw.id, -1);
    ed(o.raw.id).t = '';
    if (N[p.raw.id].x) delete ed(p.raw.id).x;
    return { k: p.k + '/' + o.raw.id, s: 0 };
  });
};
// 느낀 점 줄 끝에서 Enter: 같은 절의 새 느낀 점(하위 노드가 펼쳐져 있으면 보통처럼 하위 노드)
addEventListener(
  'keydown',
  e => {
    if (page && e.key === 'Tab' && !e.shiftKey && !e.isComposing) return btTab(e);
    if (!page || e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.keyCode === 229)
      return;
    const c = ctx();
    if (!c || c.part !== 't' || !c.o.loose) return;
    const end = c.s === c.e && c.e >= text(c.o.r).p.length;
    if (end && c.o.open && c.o.has) return; // 보통처럼 맨 위 하위 노드
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!end) return toast('느낀 점 줄은 끝에서만 나눌 수 있습니다');
    btWrite(c.o.vk, c.o.pk, c.o.raw.id);
  },
  true,
);
// 그린 행 누르기
area.addEventListener('click', e => {
  const r = e.target.closest('.row'),
    o = r?.$o;
  if (!o?.virt || !o.bt) return;
  if (o.bt === 'book' || o.bt === 'chap' || o.bt === 'home') return (location.hash = o.to);
  if (o.bt === 'found') {
    const n = N[o.to];
    if (!n) return;
    return go(n.p || 'root', { k: '/' + o.to, s: 0 });
  }
  if (o.bt === 'write') return btWrite(o.vk, o.k.replace(/#w$/, ''));
  if (o.bt !== 'verse') return;
  if (e.target.closest('.dot')) return (location.hash = o.to);
  if (!page?.open) return;
  if (e.target.closest('.tog')) {
    if (!o.has) return;
    page.open.has(o.vk) ? page.open.delete(o.vk) : page.open.add(o.vk);
  } else if (!getSelection().isCollapsed)
    return; // 글을 끌어 고르는 중에는 그대로
  else if (!page.open.has(o.vk)) page.open.add(o.vk);
  else page.open.delete(o.vk); // 글을 다시 누르면 접는다(컴퓨터·폰)
  render(where());
});
// 행 꾸미기: 고칠 수 없게, 숫자
const btDecor = (e, o) => {
  if (!o.virt) {
    if (e.$bt) {
      e.$bt = 0;
      e.$t.contentEditable = 'true';
      e.$n.contentEditable = 'plaintext-only';
      delete e.dataset.c;
      delete e.querySelector('.b').dataset.p;
    }
    return '';
  }
  if (!o.bt) return '';
  if (!e.$bt) {
    e.$bt = 1;
    e.$t.contentEditable = 'false';
    e.$n.contentEditable = 'false';
  }
  if (o.cnt) e.dataset.c = o.cnt;
  else delete e.dataset.c;
  const b = e.querySelector('.b');
  if (o.path !== undefined) b.dataset.p = o.path || '홈';
  else delete b.dataset.p;
  return ` btv bt-${o.bt}${o.sup ? ' bt-sup' : ''}`;
};
const btTop = () => (btBooks() ? [btFix(btRow('/bible', 'home', '성경', { to: '#bible', has: true }))] : []);
// 장 › 절 제목
const btHead = () => {
  let h = $('bth');
  if (!h) {
    h = el('div');
    h.id = 'bth';
    $('list').before(h);
  }
  if (!page || !page.key.startsWith('bible')) {
    h.hidden = true;
    return;
  }
  h.hidden = false;
  const m = page.key.match(/^bible(?:-(\d+)(?:-(\d+)(?:-(\d+))?)?)?$/),
    [b, c, v] = [m[1], m[2], m[3]].map(x => (x === undefined ? undefined : +x)),
    t = el(
      'h1',
      '',
      v !== undefined
        ? `${BT_NAMES[b]} ${c}:${v}`
        : c !== undefined
          ? `${BT_NAMES[b]} ${c}${btCh(b)}`
          : b !== undefined
            ? BT_NAMES[b]
            : '성경',
    );
  h.replaceChildren(t);
  if (v !== undefined) h.append(el('p', '', btV(b, c, v)));
  if (!btBooks())
    h.append(
      el(
        'p',
        'none',
        Lib.bible.text === undefined ? '성경 원문을 읽는 중입니다.' : '설정 › 라이브러리에서 성경 원문을 먼저 올려 주세요.',
      ),
    );
};

feature({
  id: 'biblebranch',
  needs: ['bible'],
  name: '성경 가지',
  pages: [btPage],
  tops: [btTop],
  decor: [btDecor],
  renders: [btHead],
  // 옛 이름의 책 가지(역대상 등)를 새 이름(역대기 상)으로. 되돌리기에는 남기지 않는다
  load: () => {
    const h = btHome();
    for (const i of h?.c || []) {
      const b = BT_OLD[text(N[i]).p.trim()];
      if (b === undefined || N[i].m) continue;
      mark(i, cp(N[i]));
      N[i].t = esc(BT_NAMES[b]);
      save();
    }
  },
  hears: { bible: () => render(where()) },
  css: `
#add[hidden],#bth[hidden]{display:none}
#bth{margin:0 0 10px 22px}
#bth h1{font-size:calc(22px * var(--z,1));font-weight:600;margin:0 0 6px}
#bth p{color:var(--dim);margin:0 0 6px;line-height:1.6}
.btv .t{cursor:default}
.btv .dots{display:none}
.bt-verse .t,.bt-book .t,.bt-chap .t,.bt-home .t{cursor:pointer}
.bt-verse .t{color:var(--dim)}
.bt-verse .btn{color:var(--dim);font-size:.8em;margin-right:6px;opacity:.8}
.btv[data-c]::after{content:attr(data-c) ' found';flex:none;margin-left:10px;font-size:12px;color:var(--dim);line-height:calc(28px * var(--z,1))}
.bt-book[data-c]::after,.bt-chap[data-c]::after{content:attr(data-c)}
.bt-head .dot,.bt-write .dot{visibility:hidden}
.bt-head .t{font-size:13px;color:var(--dim)}
.bt-write .t{color:var(--dim);opacity:.7;cursor:text}
.bt-found .b::before{content:attr(data-p);display:block;font-size:11px;color:var(--dim);line-height:1.3;margin-top:4px}
.bt-found .t{cursor:pointer}
.bt-home .t{font-weight:600}
.bt-lethd .dot,.bt-lethd .tog,.bt-bkhd .dot,.bt-bkhd .tog{visibility:hidden}
.bt-lethd .t,.bt-bkhd .t{font-size:calc(13.5px * var(--z,1));color:var(--dim)}
.bt-lethd .t{text-align:center}
.bt-lethd .b,.bt-bkhd .b{padding-top:6px}
.bt-verse .bth{display:block;text-align:center;font-size:calc(13.5px * var(--z,1));line-height:1.4;margin:6px 0 2px}
.bt-sup .t{text-align:center;font-size:calc(14px * var(--z,1))}
`,
});
