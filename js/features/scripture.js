/* 성구 넣기와 찾기, 성경 원문 */
// 성경 책 노드는 약호로 바로 찾는다. 같은 이름이 여럿이면 하위 노드가 가장 많은 것
const bookNode = k => {
  const b = Lib.bible.key(k);
  if (b === undefined) return null;
  const size = i => N[i].c.reduce((s, c) => s + size(c), 1);
  let best = null,
    z = 0;
  for (const i in N) {
    const n = N[i];
    if (i === 'root' || n.m || !n.t || n.t.length > 200 || Lib.bible.book(text(n).p) !== b) continue;
    const w = size(i);
    if (w > z) {
      z = w;
      best = i;
    }
  }
  return best;
};
const biblePanel = () => {
  const num = x => x.toLocaleString(),
    sum = s => `${s.b}권 ${num(s.c)}장 ${num(s.v - (s.h || 0))}절${s.h ? `, 시편 머리글 ${s.h}개` : ''}`,
    cut8 = l => l.slice(0, 12).join(' / ') + (l.length > 12 ? ` 등 ${l.length}곳` : ''),
    i = Lib.bible.text?.i;
  panel(
    '성경 원문',
    `<div id="ex" class="bx"><p id="bxT"></p><p id="bxN"></p><div>${Lib.file.pick({ id: 'bxF', text: i ? '다른 파일로 바꾸기' : '파일 고르기', on: !i, multiple: 1, accept: '.epub,.opml,.xml,.md,.markdown,.txt' })}${i ? '<button class="pill" id="bxD">원문 지우기</button>' : ''}</div><div id="bxI" role="status"></div></div>`,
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
        await Lib.bible.save({ none: 1 });
        $('panel').close();
        toast('성경 원문을 지웠습니다');
      } catch {
        toast('지우지 못했습니다. 다시 눌러 주세요.');
      }
    };
  Lib.file.onPick('bxF', async fs => {
    const I = $('bxI');
    I.textContent = '읽는 중…';
    await new Promise(r => setTimeout(r, 30));
    const got = [],
      bad = [],
      E = {},
      HD = {};
    for (const f of fs) {
      const nm = Lib.file.base(f);
      try {
        if (/\.epub$/i.test(f.name)) Object.assign(E, await Lib.epub.read(await f.arrayBuffer(), HD));
        else got.push({ name: nm, tree: readOutline(await f.text()) });
      } catch {
        bad.push(f.name);
      }
    }
    if (!$('bxI')) return;
    const { V, fix } = Lib.bible.parse(got);
    Object.assign(V, E);
    const s = Lib.bible.stat(V),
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
      `예: (${Lib.bible.short[Math.floor(k / 1e6)]} ${Math.floor(k / 1000) % 1000}:${k % 1000}) ${Lib.bible.trim(V[k], k % 1000).slice(0, 80)}`,
    );
    if (s.noB.length) P(`없는 책: ${cut8(s.noB)}`);
    if (s.noC.length) P(`없는 장: ${cut8(s.noC)}`);
    if (fix.length) {
      const m = new Map();
      for (const [c, v] of fix) m.set(c, [...(m.get(c) || []), v]);
      P(
        `장 번호가 다르게 적혀 있어 놓인 장에 맞춘 절: ${cut8([...m].map(([c, l]) => `${Lib.bible.short[Math.floor(c / 1000)]} ${c % 1000}:${Lib.bible.spans(l)}`))}`,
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
        await Lib.bible.save({ name: nm, b: s.b, c: s.c, v: s.v, h: s.h, ...(Object.keys(hd).length ? { hd } : {}) }, V);
        $('panel').close();
        toast(`성경 원문 ${num(s.v - s.h)}절을 저장했습니다`);
      } catch {
        y.disabled = false;
        toast('저장하지 못했습니다. 저장 공간을 확인해 주세요.', 4000);
      }
    };
    I.append(y);
  });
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
    f = Lib.bible.find(s).pop();
  return f && f.e === e ? { f, a: at + f.s, b: at + f.e } : null;
};
const fillVerse = (v, key) => {
  const f = $('dchip');
  f.classList.add('vs');
  f.innerHTML = `<span><b></b> <q></q></span>${key ? `<kbd>${key}</kbd>` : ''}`;
  f.querySelector('b').textContent = v.label;
  f.querySelector('q').textContent = v.miss
    ? `${Lib.bible.text ? '성경 원문' : '노트'}에서 ${v.miss.slice(0, 3).join(', ')}${v.miss.length > 3 ? ' 등' : ''} 본문을 찾지 못했습니다`
    : v.body;
};
const offerVerse = c => {
  const t = c && c.s === c.e ? c.el.textContent.replace(/\u00a0/g, ' ') : '',
    x = t && verseAt(t.slice(0, c.s)),
    v = x && !/^\s*\)?\s*["“]/.test(t.slice(c.s)) && Lib.bible.verses(x.f);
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
    l = Lib.bible.find(t);
  let f = l.find(z => z.s <= at && at <= z.e);
  if (!f) {
    const bk = bookOf(o.r),
      z = bk === null ? null : Lib.bible.bare(t).find(z => z.s <= at && at <= z.e);
    if (z) f = { ...z, b: bk };
  }
  if (!f) return false;
  const q = span(el, f.s, f.e),
    k = q && [...q.getClientRects()].find(z => x >= z.left - 3 && x <= z.right + 3 && y >= z.top - 3 && y <= z.bottom + 3),
    v = k && Lib.bible.verses(f);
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
  needs: ['bible', 'epub', 'file'],
  name: '성구와 성경 원문',
  commands: [{ id: 'bible', run: () => biblePanel() }],
  library: [
    {
      id: 'bible',
      name: '성경 원문',
      value: () => (Lib.bible.text ? (Lib.bible.text.i.v - (Lib.bible.text.i.h || 0)).toLocaleString() + '절' : '없음'),
    },
  ],
  jumps: [bookNode],
  offers: [offerVerse],
  taps: [peekVerse],
  // 다른 창·기기에서 원문이 바뀌면 자료 부품이 다시 읽고 tell('bible')한다
  load: () => {
    Lib.bible.load().catch(() => {
      Lib.bible.clear();
      tell('bible');
    });
  },
  start: () => {
    setTimeout(() => (window.requestIdleCallback || setTimeout)(() => Lib.bible.text || Lib.bible.vi || Lib.bible.index()), 2500);
  },
});
