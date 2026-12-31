/* / 명령 목록과 태그 자동 완성 */
// [명령, 이름, 아이콘, 찾는 말]
const SLASH = [
  ['h1', 'H1', 'h1', '제목1 heading'],
  ['h2', 'H2', 'h2', '제목2 heading'],
  ['h3', 'H3', 'h3', '제목3 heading'],
  ['todo', 'To-Do', 'todo', '할일 체크박스'],
  ['bullet', '불릿', 'bullet', '글머리 bullet 보통'],
  ['num', '번호', 'num', '숫자 number'],
  ['quote', '인용', 'quote', 'quote'],
  ['para', '문단', 'para', 'paragraph'],
  ['codeb', '코드', 'codeb', 'code'],
  ['now', '오늘 날짜', 'date', 'today'],
  ['date', '날짜 고르기', 'date', 'date 달력'],
  ['note', '메모', 'note', 'note'],
  ['mirrorFrom', '미러 넣기', 'mirrorFrom', 'mirror 가져오기'],
  ['link', '링크 넣기', 'link', 'link'],
  ['color', '색', 'color', 'color 하이라이트'],
  ['done', '완료', 'done', 'complete'],
  ['move', '이동', 'move', 'move 옮기기'],
  ['dup', '복제', 'dup', 'duplicate'],
  ['mirror', '미러 복사', 'mirrorFrom', 'mirror'],
  ['copyLink', '링크 복사', 'link', 'link'],
  ['sort', '하위 노드 정렬', 'sort', 'sort 가나다'],
  ['del', '삭제', 'del', 'delete 지우기'],
];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',
  JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',
  JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'],
  jamo = s =>
    [...s.toLowerCase().replace(/[\s-]/g, '')]
      .map(c => {
        const n = c.charCodeAt(0) - 0xac00;
        return n < 0 || n > 11171 ? c : CHO[Math.floor(n / 588)] + JUNG[Math.floor((n % 588) / 28)] + JONG[n % 28];
      })
      .join('');
let SL = null;
const slashOn = () => !!SL && SL.res.length > 0,
  slashHit = () => slashOn() && SL.i >= 0,
  hideSlash = off => {
    if (SL) {
      $('slash').classList.remove('show');
      SL = null;
      if (off) slashOff = tagOff = true;
    }
  };
let slashOff = false;
// 노트에 있는 태그를 많이 쓴 순서로. 지금 치고 있는 태그는 세지 않는다
const TAGP = /(?:^|[\s(])([#@](?:[^\s#@,.;:!?()\[\]"']+#)*[^\s#@,.;:!?()\[\]"']*)$/;
let tagOff = false;
const tagList = (id, part, at) => {
  const m = new Map();
  for (const i in N) {
    const n = N[i];
    if (n.m) continue;
    const p = text(n).p;
    for (const [w, x] of [
      ['t', p],
      ['n', n.n],
    ])
      if (x && /[#@]/.test(x))
        for (const z of x.matchAll(TAG)) {
          if (i === id && w === part && z.index === at) continue;
          for (let v = z[0]; v; v = v.slice(0, Math.max(0, v.lastIndexOf('#')))) {
            const k = v.toLowerCase(),
              g = m.get(k);
            if (g) g.c++;
            else m.set(k, { t: v, c: 1 });
          }
        } // 윗태그도 있는 것으로 친다
  }
  return [...m.entries()].sort((a, b) => b[1].c - a[1].c || a[0].localeCompare(b[0], 'ko'));
};
const tagHint = (r, part, p, e) => {
  const o = r.$o,
    m = o.r.y !== 'code' && p.match(TAGP),
    w = m && m[1].toLowerCase(),
    ins = /^insert/.test(e.inputType);
  if (!m) {
    tagOff = false;
    if (SL?.tag) hideSlash();
    return false;
  }
  if (tagOff) return true;
  if (!SL?.tag && !ins) return false;
  const a = p.length - m[1].length,
    all = SL?.tag && SL.a === a && SL.k === o.k ? SL.all : tagList(o.r.id, part, a),
    j = jamo(w),
    res = all
      .map(([k, v]) => [
        k === w ? 9 : jamo(k).startsWith(j) ? 0 : w.length > 1 && k[0] === w[0] && jamo(k).includes(j) ? 1 : 9,
        v.t,
      ])
      .filter(x => x[0] < 9)
      .sort((x, y) => x[0] - y[0])
      .slice(0, 8)
      .map(x => x[1]);
  hideFmt();
  hideDate();
  SL = {
    tag: true,
    all,
    part,
    k: o.k,
    a,
    b: p.length,
    i: w.length > 1 && res[0] && jamo(res[0].toLowerCase()).startsWith(j) && !all.some(x => x[0] === w) ? 0 : -1,
    res,
    at: 0,
  }; // '#'만 쳤거나, 이미 있는 태그를 다 쳤거나, 중간 낱말만 맞으면 아무것도 골라 두지 않는다
  const f = $('slash');
  f.classList.toggle('show', res.length > 0);
  f.innerHTML = res
    .map(
      (x, i) =>
        `<button role="option" data-i="${i}" class="${i === SL.i ? 'on' : ''}"><span><b class="${tagCol(x) ? 'h' + tagCol(x) : ''}">${esc(x)}</b></span></button>`,
    )
    .join('');
  f.scrollTop = 0;
  if (res.length) placeSlash();
  return true;
};
const takeTag = (s, x, e) => {
  typed(e, s.part);
  const o = e.$o,
    p = s.part === 'n' ? o.r.n : text(o.r).p,
    c = ctx(),
    b = c ? c.s : s.b,
    z = b + p.slice(b).match(/^[^\s#@,.;:!?()\[\]"']*/)[0].length;
  putText(o, s.part, s.a, z, z >= p.length ? x + ' ' : x);
};
const slash = (r, p, e) => {
  const o = r.$o,
    m = o.r.y !== 'code' && p.match(/(?:^|\s)\/([^\s/]*)$/);
  if (!m) {
    slashOff = false;
    return hideSlash();
  }
  if (!SL) {
    if (m[1] || (slashOff && !m[1] && !/^insert/.test(e.inputType)) || !/^insert/.test(e.inputType)) return;
  }
  hideFmt();
  hideDate();
  const w = jamo(m[1]),
    res = SLASH.map(x => {
      const n = [x[1], ...x[3].split(' ')].map(jamo),
        i = Math.min(...n.map(t => (t.startsWith(w) ? 0 : t.includes(w) ? 1 : 9)));
      return [i, x];
    })
      .filter(x => x[0] < 9)
      .sort((a, b) => a[0] - b[0])
      .map(x => x[1]);
  SL = { k: o.k, a: p.length - m[1].length - 1, b: p.length, i: 0, res, at: 0 };
  const f = $('slash');
  f.classList.toggle('show', res.length > 0);
  if (!res.length) return;
  f.innerHTML = res
    .map(
      (x, i) =>
        `<button role="option" data-i="${i}" class="${i ? '' : 'on'}"><svg viewBox="0 0 24 24"><path d="${I[x[2]]}"/></svg><span>${x[1]}</span>${touch ? '' : `<kbd>${esc(nice(keyOf(x[0])))}</kbd>`}</button>`,
    )
    .join('');
  f.scrollTop = 0;
  placeSlash();
};
const placeSlash = () => {
  const e = SL && elOf(SL.k);
  if (!e) return hideSlash();
  const f = $('slash'),
    t = SL.part === 'n' ? e.$n : e.$t,
    g = span(t, SL.a, SL.a + 1),
    r = (g || t).getBoundingClientRect(),
    low = floor(),
    up = topY() + 4;
  f.style.maxHeight = '';
  const under = low - r.bottom - 6,
    over = r.top - up - 6,
    h = f.offsetHeight,
    dn = under >= h || under >= over;
  f.style.maxHeight = Math.min(h, dn ? under : over) + 'px';
  f.style.top = (dn ? r.bottom + 6 : r.top - 6 - Math.min(h, over)) + 'px';
  f.style.left = Math.max(8, Math.min(r.left - 8, innerWidth - f.offsetWidth - 8)) + 'px';
};
const moveSlash = d => {
  const b = $('slash').children;
  b[SL.i]?.classList.remove('on');
  SL.i = (SL.i < 0 && d < 0 ? b.length - 1 : SL.i + d + b.length) % b.length;
  b[SL.i].classList.add('on');
  b[SL.i].scrollIntoView({ block: 'nearest' });
};
const takeSlash = i => {
  const s = SL,
    x = s && s.res[i ?? s.i],
    e = s && elOf(s.k);
  hideSlash();
  if (!x || !e) return;
  if (s.tag) return takeTag(s, x, e);
  typed(e, 't');
  const o = e.$o,
    id = x[0];
  const c = ctx(),
    b = c ? c.s : s.b;
  run(() => {
    const t = runsOf(o.r.t);
    setText(o, [...cut(t, 0, s.a), ...cut(t, b)]);
    return { k: o.k, s: s.a };
  });
  const n = elOf(s.k)?.$o;
  if (!n) return;
  if (id === 'now') return insertText({ o: n, s: s.a, e: s.a }, iso(new Date()));
  if (id === 'color') {
    showFmt(n, true);
    return;
  }
  const f = FMT.find(q => q[0] === id);
  if (f && (n.r.y || '') === f[2]) return;
  A[id](n);
};
$('slash').addEventListener('mousedown', e => e.preventDefault());
$('slash').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) takeSlash(+b.dataset.i);
});
document.addEventListener('selectionchange', () => {
  if (!SL) return;
  const c = ctx();
  if (!c || c.o.k !== SL.k || c.part !== (SL.part || 't') || c.s <= SL.a || c.s > SL.b + 1) hideSlash();
});
addEventListener('scroll', () => SL && placeSlash(), { passive: true });
document.addEventListener(
  'pointerdown',
  e => {
    if (SL && !e.target.closest('#slash')) hideSlash();
  },
  true,
);
