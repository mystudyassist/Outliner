/* 성구 넣기와 찾기, 성경 원문 */
// 성경 책 노드는 약호로 바로 찾는다. 같은 이름이 여럿이면 하위 노드가 가장 많은 것
const bookNode = k => {
  const b = Bible.key(k);
  if (b === undefined) return null;
  const size = i => N[i].c.reduce((s, c) => s + size(c), 1);
  let best = null,
    z = 0;
  for (const i in N) {
    const n = N[i];
    if (i === 'root' || n.m || !n.t || n.t.length > 200 || Bible.book(text(n).p) !== b) continue;
    const w = size(i);
    if (w > z) {
      z = w;
      best = i;
    }
  }
  return best;
};
// 성경 노트의 모양: 책 › N장(편) › (소제목) › "본문 (창 14:1)" 또는 "13 본문". 책 노드 아래에 있는 것만 본문으로 본다
const VEND = /\s*\(\s*([가-힣][가-힣0-9 ]*?)\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\)\s*$/;
let VI = null;
const verseOf = (n, bk, ch) => {
  const p = text(n)
      .p.replace(/\u00a0/g, ' ')
      .trim(),
    z = p.match(VEND);
  if (z && Bible.key(z[1]) === bk && (ch === null || +z[2] === ch)) return [+z[2], +z[3]];
  const a = !z && ch !== null && p.match(/^(\d{1,3})\s+\S/);
  return a && +a[1] ? [ch, +a[1]] : null;
};
const verseIndex = () => {
  const m = new Map(),
    names = {},
    near = new Map(),
    seat = id => {
      const p = N[id].p,
        k = near.get(p);
      return k ? k : 0;
    };
  const go = (id, bk, ch) => {
    const n = N[id];
    if (!n || n.m) return;
    const p = text(n).p.trim();
    if (id !== 'root') {
      const x = Bible.book(p);
      if (x !== null) {
        bk = x;
        ch = null;
        names[bk] ||= p;
      } else if (bk !== null) {
        const c = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/);
        if (c) ch = +c[1];
        else {
          const v = verseOf(n, bk, ch);
          if (v) {
            const k = bk * 1e6 + v[0] * 1000 + v[1],
              o = m.get(k);
            near.set(n.p, (near.get(n.p) || 0) + 1);
            if (o) o.push(id);
            else m.set(k, [id]);
            return;
          }
        }
      }
    }
    for (const c of n.c) go(c, bk, ch);
  };
  go('root', null, null);
  for (const l of m.values()) if (l.length > 1) l.sort((a, b) => seat(b) - seat(a));
  VI = { m, names, gen, at: Date.now() };
  return VI;
};
const trimVerse = (p, v) => {
  p = p.replace(/[\u00a0\u200b]/g, m => (m === '\u200b' ? '' : ' ')).replace(VEND, '');
  if (p.match(/^\d+/)?.[0] === String(v)) p = p.replace(/^\d+\s+/, '');
  for (let i = 0, o; i < 4 && o !== p; i++) {
    o = p;
    p = p.replace(/\s?\[(?!\.\.\.\])[^\[\]]*\]/g, '');
  }
  return p
    .replace(/\s+\]\s*$/, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ +([,.?!])/g, '$1')
    .trim();
};
let BX; // undefined: 읽는 중, null: 없음, { i, V }: V[책*1e6+장*1000+절] = 본문
const loadBX = async () => {
  const x = idb ? await Store.bible(true) : null;
  BX = x && !x.i.none && x.V ? { i: x.i, V: JSON.parse(x.V) } : idb ? null : BX || null;
};
const saveBX = async (i, V) => {
  const p = idb ? (await Store.bible())?.i : BX?.i;
  i = { ...i, id: uid(), at: Math.max(Date.now(), (p?.at || 0) + 1) };
  if (idb) await Store.setBible(i, V && J(V));
  BX = V ? { i, V } : null;
  tell('bible');
  chan?.postMessage('bible');
  DV?.bible();
};
const CHS = [
  50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3,
  3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22,
];
// 책 › N장 › "본문 (창 1:1)", "1 본문", 번호 목록, 또는 절 번호만 있는 제목 아래의 본문. 파일 이름이 "창 1"이나 "창세기"여도 된다
const bibleParse = files => {
  const C = new Map(),
    seat = new Map(),
    fix = [],
    txt = x =>
      x.r
        .map(y => y.t)
        .join('')
        .replace(/[\u00a0\u200b]/g, m => (m === '\u200b' ? '' : ' '))
        .trim(),
    key = s => {
      const k = Bible.key(s.trim());
      return k === undefined ? null : k;
    };
  const put = (b, c, v, t, par) => {
    if (c < 1 || c > CHS[b] || v < (b === 18 ? 0 : 1) || v > 176 || !t) return;
    const k = b * 1e6 + c * 1000 + v;
    seat.set(par, (seat.get(par) || 0) + 1);
    C.has(k) ? C.get(k).push([t, par]) : C.set(k, [[t, par]]);
  };
  const walk = (l, b, c, par) => {
    let num = 0;
    if (b !== null && c === null && CHS[b] === 1) c = 1;
    for (const x of l) {
      const p = txt(x);
      num = x.y === 'num' ? num + 1 : 0;
      const B = Bible.book(p);
      if (B !== null) {
        walk(x.c, B, null, x);
        continue;
      }
      let m = p.match(/^(.*?)\s*(\d{1,3})\s*[장편]$/);
      if (m && m[1] && key(m[1]) !== null) {
        walk(x.c, key(m[1]), +m[2], x);
        continue;
      }
      if (b !== null && (m = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/))) {
        walk(x.c, b, +m[1], x);
        continue;
      }
      const z = p.match(VEND),
        zk = z ? key(z[1]) : null;
      if (zk !== null && (b === null || (zk === b && (c === null || +z[2] === c)))) {
        put(zk, +z[2], +z[3], p, par);
        continue;
      }
      if (zk !== null && zk === b && p.match(/^\d+/)?.[0] === z[3]) {
        put(b, c, +z[3], p, par);
        fix.push([c, b * 1000 + c, +z[3]]);
        continue;
      } // 앞의 절 번호는 맞는데 장 번호만 다르게 적힌 절은 놓인 장을 따른다
      if (b !== null && c !== null && !z) {
        if (/^\d{1,3}$/.test(p) && x.c.length) {
          const k = x.c.map(txt),
            e = k.findIndex(t => VEND.test(t));
          put(b, c, +p, k.slice(0, e < 0 ? 1 : e + 1).join(' '), par);
          continue;
        }
        if ((m = p.match(/^(\d{1,3})(?:\s+|\.\s+)(\S.*)$/s))) {
          put(b, c, +m[1], m[2], par);
          continue;
        }
        if (num) {
          put(b, c, num, p, par);
          continue;
        }
      }
      walk(x.c, b, c, x);
    }
  };
  for (const f of files) {
    const n = f.name.trim(),
      m = n.match(/^(.*?)\s*(\d{1,3})\s*[장편]?$/),
      w = key(n);
    walk(
      f.tree,
      w !== null ? w : m && key(m[1]) !== null ? key(m[1]) : null,
      w === null && m && key(m[1]) !== null ? +m[2] : null,
      f,
    );
  }
  const V = {};
  for (const [k, l] of C) V[k] = l.length > 1 ? l.reduce((a, x) => (seat.get(x[1]) > seat.get(a[1]) ? x : a))[0] : l[0][0];
  return { V, fix: fix.map(([, c, v]) => [c, v]) };
};
const spans1 = l => {
  const o = [];
  for (const v of l) {
    const z = o[o.length - 1];
    z && z[1] === v - 1 ? (z[1] = v) : o.push([v, v]);
  }
  return o.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ');
};
// 시편 머리글은 0절로 둔다. v는 머리글(h)까지 센 수
const bibleStat = V => {
  const ch = new Map();
  for (const k in V) {
    const c = Math.floor(k / 1000),
      v = k % 1000;
    ch.has(c) ? ch.get(c).push(v) : ch.set(c, [v]);
  }
  const bs = new Set([...ch.keys()].map(c => Math.floor(c / 1000))),
    noB = [],
    noC = [],
    gap = [];
  CHS.forEach((n, b) => {
    if (!bs.has(b)) return noB.push(Bible.short[b]);
    const l = [];
    for (let c = 1; c <= n; c++) {
      const v = ch.get(b * 1000 + c);
      if (!v) {
        l.push(c);
        continue;
      }
      const s = new Set(v),
        g = [];
      for (let i = 1; i < Math.max(...v); i++) if (!s.has(i)) g.push(i);
      if (g.length) gap.push(`${Bible.short[b]} ${c}:${spans1(g)}`);
    }
    if (l.length) noC.push(`${Bible.short[b]} ${spans1(l)}장`);
  });
  const h = Object.keys(V).filter(k => k % 1000 === 0).length;
  return { b: bs.size, c: ch.size, v: Object.keys(V).length, h, noB, noC, gap };
};
const biblePanel = () => {
  const num = x => x.toLocaleString(),
    sum = s => `${s.b}권 ${num(s.c)}장 ${num(s.v - (s.h || 0))}절${s.h ? `, 시편 머리글 ${s.h}개` : ''}`,
    cut8 = l => l.slice(0, 12).join(' / ') + (l.length > 12 ? ` 등 ${l.length}곳` : ''),
    i = BX?.i;
  panel(
    '성경 원문',
    `<div id="ex" class="bx"><p id="bxT"></p><p id="bxN"></p><div><label class="pill${i ? '' : ' on'}" tabindex="0">${i ? '다른 파일로 바꾸기' : '파일 고르기'}<input id="bxF" type="file" multiple${touch ? '' : ' accept=".epub,.opml,.xml,.md,.markdown,.txt"'} hidden></label>${i ? '<button class="pill" id="bxD">원문 지우기</button>' : ''}</div><div id="bxI" role="status"></div></div>`,
  );
  $('bxT').textContent = i
    ? `${i.name} · ${sum(i)}`
    : 'EPUB, OPML, 마크다운 성경 파일을 고르면 절만 골라 따로 보관합니다. 여러 개를 함께 골라도 됩니다.';
  $('bxN').textContent = i
    ? '성구를 넣거나 볼 때 이 본문만 씁니다. 노트를 고쳐도 바뀌지 않습니다.'
    : '올리기 전에는 노트의 성경 노드에서 본문을 가져옵니다.';
  if (i)
    $('bxD').onclick = async () => {
      const b = $('bxD');
      if (!b.dataset.y) {
        b.dataset.y = 1;
        b.textContent = '정말 지우기';
        $('bxI').textContent =
          `노트는 그대로 있고, 성구는 다시 노트에서 가져옵니다.${DV && DV.state !== 'none' ? ' 연결된 다른 기기에서도 지워집니다.' : ''}`;
        return;
      }
      try {
        await saveBX({ none: 1 });
        $('panel').close();
        toast('성경 원문을 지웠습니다');
      } catch {
        toast('지우지 못했습니다. 다시 눌러 주세요.');
      }
    };
  $('bxF').onchange = async e => {
    const fs = [...e.target.files],
      I = $('bxI');
    e.target.value = '';
    if (!fs.length) return;
    I.textContent = '읽는 중…';
    await new Promise(r => setTimeout(r, 30));
    const got = [],
      bad = [],
      E = {},
      HD = {};
    for (const f of fs) {
      const nm = f.name.normalize('NFC').replace(/\.[^.]+$/, '');
      try {
        if (/\.epub$/i.test(f.name)) Object.assign(E, await epubBible(await f.arrayBuffer(), HD));
        else got.push({ name: nm, tree: readOutline(await f.text()) });
      } catch {
        bad.push(f.name);
      }
    }
    if (!$('bxI')) return;
    const { V, fix } = bibleParse(got);
    Object.assign(V, E);
    const s = bibleStat(V),
      P = t => {
        const p = document.createElement('p');
        p.textContent = t;
        I.append(p);
        return p;
      };
    I.replaceChildren();
    if (bad.length) P(`읽을 수 없는 파일: ${bad.slice(0, 5).join(', ')}`);
    if (!s.v) return P('성경 본문을 찾지 못했습니다. 책 이름, 장, 절 번호가 있는 파일이어야 합니다.');
    P(`찾은 본문: ${sum(s)}`).style.fontWeight = 600;
    const k =
      Object.keys(V)
        .map(Number)
        .filter(k => k % 1000)
        .sort((a, b) => a - b)[0] ?? +Object.keys(V)[0];
    P(
      `예: (${Bible.short[Math.floor(k / 1e6)]} ${Math.floor(k / 1000) % 1000}:${k % 1000}) ${trimVerse(V[k], k % 1000).slice(0, 80)}`,
    );
    if (s.noB.length) P(`없는 책: ${cut8(s.noB)}`);
    if (s.noC.length) P(`없는 장: ${cut8(s.noC)}`);
    if (fix.length) {
      const m = new Map();
      for (const [c, v] of fix) m.set(c, [...(m.get(c) || []), v]);
      P(
        `장 번호가 다르게 적혀 있어 놓인 장에 맞춘 절: ${cut8([...m].map(([c, l]) => `${Bible.short[Math.floor(c / 1000)]} ${c % 1000}:${spans1(l)}`))}`,
      );
    }
    if (s.gap.length) P(`중간에 없는 절: ${cut8(s.gap)}`);
    const y = document.createElement('button');
    y.className = 'pill on';
    y.id = 'bxY';
    y.textContent = i ? '이 원문으로 바꾸기' : '이 원문 쓰기';
    y.onclick = async () => {
      y.disabled = true;
      const nm = fs.length > 1 ? `${fs[0].name.normalize('NFC')} 외 ${fs.length - 1}개` : fs[0].name.normalize('NFC');
      try {
        const hd = {};
        for (const k in HD) if (k in V) hd[k] = HD[k]; // 제목 글(성경 가지에서 보임). 옛 버전은 모르는 칸이라 그냥 둔다
        await saveBX({ name: nm, b: s.b, c: s.c, v: s.v, h: s.h, ...(Object.keys(hd).length ? { hd } : {}) }, V);
        $('panel').close();
        toast(`성경 원문 ${num(s.v - s.h)}절을 저장했습니다`);
      } catch {
        y.disabled = false;
        toast('저장하지 못했습니다. 저장 공간을 확인해 주세요.', 4000);
      }
    };
    I.append(y);
  };
};
// 성구 하나 -> { label, body } 또는 { label, miss }. 여러 절이면 절마다 앞에 절 번호를 붙이고, 장이 바뀌면 6:9처럼 장도 쓴다(시편 머리글 0절은 번호 없음). 번역본에 없어 '——'로 적힌 절은 여러 절을 넣을 때 건너뛴다
const verses = (f, again) => {
  if (BX === undefined) return null;
  const I = BX ? null : VI && !again ? VI : verseIndex(),
    has = k => (BX ? k in BX.V : I.m.has(k)),
    out = [],
    miss = [],
    lab = [],
    one = f.r.length === 1 && f.r[0][0] === f.r[0][1],
    ch = x => {
      const o = x !== cc;
      cc = x;
      return o ? x + ':' : '';
    };
  let lc = -1,
    bad = false,
    cc = Math.floor(f.r[0][0] / 1000);
  const get = k => {
    if (BX) return has(k) ? trimVerse(BX.V[k], k % 1000) : null;
    const l = I.m.get(k);
    if (!l) return null;
    const id = l[0],
      n = N[id];
    if (!n || n.m) {
      bad = true;
      return null;
    }
    return trimVerse(text(n).p, k % 1000);
  };
  for (const [a, z] of f.r) {
    const c = Math.floor(a / 1000),
      d = Math.floor(z / 1000);
    if (a % 1000 === 0 && (z % 1000 === 999 || f.b !== 18)) return null;
    lab.push(
      `${c === lc ? ', ' : lc < 0 ? '' : '; '}${c === lc ? '' : c + ':'}${a % 1000}${z === a ? '' : '-' + (d === c ? '' : d + ':') + (z % 1000)}`,
    );
    lc = d;
    for (let x = c; x <= d; x++) {
      const from = x === c ? a % 1000 : 1;
      let to = x === d ? z % 1000 : -1;
      if (to < 0)
        for (let v = 176; v; v--)
          if (has(f.b * 1e6 + x * 1000 + v)) {
            to = v;
            break;
          }
      if (to < 0) miss.push(x + '장');
      for (let v = from; v <= to; v++) {
        if (out.length > 80) return null;
        const t = get(f.b * 1e6 + x * 1000 + v);
        !t || (/^[—–-]+$/.test(t) && a === z)
          ? miss.push(`${x}:${v}`)
          : /^[—–-]+$/.test(t) || out.push((v && !one ? ch(x) + v + ' ' : '') + t);
      }
    }
  }
  if (I) {
    if ((bad || miss.length) && !again && (I.gen !== gen || bad)) return verses(f, true);
    if (!Object.keys(I.names).length) return null;
  }
  const label = Bible.short[f.b] + ' ' + lab.join('');
  return miss.length ? { label, miss } : { label, body: out.join(' ') };
};
// 글의 a~b에 있는 성구. 앞뒤 괄호까지 함께 바꾼다
const wide = (t, a, b) => {
  const l = t.slice(0, a).match(/\(\s*$/),
    z = t.slice(b).match(/^\s*\)/);
  return l ? [a - l[0].length, z ? b + z[0].length : b] : [a, b];
};
const verseAt = t => {
  const at = Math.max(0, t.length - 70),
    s = t.slice(at);
  if (!/\d\s*절?\s*\)?$/.test(s) || !/[:장편]/.test(s)) return null;
  const e = s.replace(/\s*\)$/, '').length,
    f = Bible.find(s).pop();
  return f && f.e === e ? { f, a: at + f.s, b: at + f.e } : null;
};
const fillVerse = (v, key) => {
  const f = $('dchip');
  f.classList.add('vs');
  f.innerHTML = `<span><b></b> <q></q></span>${key ? `<kbd>${key}</kbd>` : ''}`;
  f.querySelector('b').textContent = v.label;
  f.querySelector('q').textContent = v.miss
    ? `${BX ? '성경 원문' : '노트'}에서 ${v.miss.slice(0, 3).join(', ')}${v.miss.length > 3 ? ' 등' : ''} 본문을 찾지 못했습니다`
    : v.body;
};
const offerVerse = c => {
  const t = c && c.s === c.e ? c.el.textContent.replace(/\u00a0/g, ' ') : '',
    x = t && verseAt(t.slice(0, c.s)),
    v = x && !/^\s*\)?\s*["“]/.test(t.slice(c.s)) && verses(x.f);
  if (!v) return false;
  const [a, b] = wide(t, x.a, x.b);
  dateNow = {
    k: c.o.k,
    part: c.part,
    a,
    b: Math.max(b, c.s),
    at: c.s,
    put: putVerse,
    iso: v.miss ? null : `(${v.label}) "${v.body}"`,
  };
  fillVerse(v, v.miss ? '' : touch ? '넣기' : 'Tab');
  const g = getSelection().getRangeAt(0);
  chipAt(g.getClientRects()[0] || c.el.getBoundingClientRect());
  return true;
};
// 이미 적힌 성구를 누르면 본문을 보여 준다
const peekVerse = (r, x, y) => {
  const p =
      document.caretPositionFromPoint?.(x, y) ||
      (g => g && { offsetNode: g.startContainer, offset: g.startOffset })(document.caretRangeFromPoint?.(x, y)),
    el = p?.offsetNode?.parentElement?.closest('.t,.n');
  if (!el || !r.contains(el)) return false;
  const w = document.createRange();
  w.selectNodeContents(el);
  w.setEnd(p.offsetNode, p.offset);
  const at = w.toString().length,
    t = el.textContent.replace(/\u00a0/g, ' '),
    o = r.$o,
    l = Bible.find(t);
  let f = l.find(z => z.s <= at && at <= z.e);
  if (!f) {
    const bk = bookOf(o.r),
      z = bk === null ? null : Bible.bare(t).find(z => z.s <= at && at <= z.e);
    if (z) f = { ...z, b: bk };
  }
  if (!f) return false;
  const q = span(el, f.s, f.e),
    k = q && [...q.getClientRects()].find(z => x >= z.left - 3 && x <= z.right + 3 && y >= z.top - 3 && y <= z.bottom + 3),
    v = k && verses(f);
  if (!v) return false;
  const [a, b] = wide(t, f.s, f.e),
    used = /^\s*\)?\s*["“]/.test(t.slice(f.e)),
    part = el.classList.contains('n') ? 'n' : 't';
  dateNow = { k: o.k, part, a, b, peek: true, put: putVerse, iso: v.miss || used ? null : `(${v.label}) "${v.body}"` };
  fillVerse(v, dateNow.iso ? '본문 넣기' : '');
  $('dchip').classList.add('peek');
  chipAt(k);
  return true;
};
// 성구는 굵게 넣고, 뒤에 보통 글씨로 한 칸을 띄워 이어 쓰는 글은 굵지 않게 한다
const putVerse = (o, { part, a, b, iso: t }) => {
  const all = part === 'n' ? o.r.n : text(o.r).p,
    gap = /^[ \u00a0]/.test(all.slice(b));
  if (part === 'n') return putText(o, part, a, b + (gap ? 1 : 0), t + ' ');
  return run(() => {
    const x = runsOf(o.r.t),
      { a: _, b: _b, ...m } = cut(x, a, a + 1)[0]?.m || {};
    setText(o, [...cut(x, 0, a), { t, m: { ...m, b: 1 } }, { t: ' ', m }, ...cut(x, b + (gap ? 1 : 0))]);
    return { k: o.k, part, s: a + t.length + 1 };
  });
};

feature({
  id: 'scripture',
  name: '성구와 성경 원문',
  commands: [{ id: 'bible', run: () => biblePanel() }],
  library: [{ id: 'bible', name: '성경 원문', value: () => (BX ? (BX.i.v - (BX.i.h || 0)).toLocaleString() + '절' : '없음') }],
  jumps: [bookNode],
  offers: [offerVerse],
  taps: [peekVerse],
  news: {
    bible: () => {
      loadBX()
        .then(() => tell('bible'))
        .catch(() => 0);
    },
  },
  load: () => {
    loadBX()
      .catch(() => {
        BX = null;
      })
      .then(() => tell('bible'));
  },
  start: () => {
    setTimeout(() => (window.requestIdleCallback || setTimeout)(() => BX || VI || verseIndex()), 2500);
  },
});
