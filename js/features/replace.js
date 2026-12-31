/* 찾기/바꾸기 */
let FR = { f: '', r: '', re: false, cs: false, all: false };
const RULES = [
  ['.', '아무 글자 하나'],
  ['\\d', '숫자 하나'],
  ['\\d{4}', '숫자 네 개'],
  ['[가-힣]+', '한글 낱말'],
  ['\\s', '빈칸'],
  ['[,;]', ', 또는 ;'],
  ['+', '앞의 것이 하나 이상'],
  ['*', '없거나 여러 개'],
  ['?', '있거나 없거나'],
  ['^', '글의 맨 앞'],
  ['$', '글의 맨 뒤'],
  ['가|나', '가 또는 나'],
  ['( )', '묶기'],
  ['\\.', '마침표 그대로'],
  ['$1', '바꿀 말에 첫째 묶음 넣기'],
];
// 정규식을 만들거나 { bad: 이유 }
const frExp = () => {
  if (!FR.re) return new RegExp(FR.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), FR.cs ? 'g' : 'gi');
  if (/\((?:\?:)?[^()]*[+*]\)[+*{]/.test(FR.f))
    return { bad: '+나 *로 끝나는 묶음에 다시 +나 *를 붙이면 앱이 멈출 수 있어 쓸 수 없습니다.' };
  const fl = 'gm' + (FR.cs ? '' : 'i');
  try {
    return new RegExp(FR.f, fl + 'u');
  } catch {}
  try {
    return new RegExp(FR.f, fl);
  } catch {
    return { bad: '아직 맞는 정규식이 아닙니다. 괄호나 \\를 확인하세요.' };
  }
};
const frOut = m =>
  !FR.re
    ? FR.r
    : FR.r.replace(/\$(\$|&|\d{1,2})/g, (a, k) => (k === '$' ? '$' : k === '&' ? m[0] : +k && +k < m.length ? (m[k] ?? '') : a));
// 지금 노드(또는 전체) 안에서 찾는다. 미러는 원본이 이 안에 있을 때만 찾는다
const frScan = x => {
  const out = [],
    empty = FR.re && /[\^$]|\\b|\(\?/.test(FR.f),
    t0 = performance.now();
  let slow = false;
  const see = id => {
    const n = N[id];
    if (!n || n.m || slow) return;
    if (id !== 'root')
      for (const part of ['t', 'n']) {
        const s = (part === 't' ? text(n).p : n.n).replace(/\u00a0/g, ' '),
          l = s || empty ? [...s.matchAll(x)].filter(m => m[0] || empty) : [];
        if (l.length && (s || !empty)) out.push({ id, part, s, l });
        if (performance.now() - t0 > 6000) slow = true;
      }
    n.c.forEach(see);
  };
  see(FR.all ? 'root' : zoom);
  return { out, slow };
};
const frApply = off => {
  const x = frExp();
  if (x.bad) return;
  const { out } = frScan(x);
  let k = 0;
  const go = out.filter(o => !off.has(o.id + o.part));
  if (!go.length) return;
  run(() => {
    for (const o of go) {
      const n = ed(o.id);
      k += o.l.length;
      if (o.part === 'n') {
        let s = n.n;
        for (const m of [...o.l].reverse()) s = s.slice(0, m.index) + frOut(m) + s.slice(m.index + m[0].length);
        n.n = s;
        continue;
      }
      let v = runsOf(n.t.replace(/\u200b/g, ''));
      for (const m of [...o.l].reverse()) {
        const a = m.index,
          w = m[0].length,
          f = cut(v, w ? a : Math.max(0, a - 1), (w ? a : Math.max(0, a - 1)) + 1)[0]?.m || {},
          t = frOut(m);
        let mm = f;
        if (!w) {
          const { a: _, ...z } = f;
          mm = z;
        }
        v = [...cut(v, 0, a), ...(t ? [{ t, m: mm }] : []), ...cut(v, a + w)];
      }
      n.t = ser(v);
    }
    return null;
  });
  toast(`${k.toLocaleString()}곳을 바꿨습니다. 되돌리기로 취소할 수 있습니다.`, 6000);
};
const replPanel = () => {
  const c = ctx(),
    pick = c && c.e > c.s ? getSelection().toString() : '';
  if (pick && !/\n/.test(pick) && pick.length < 200) {
    FR.f = pick;
    FR.re = false;
  }
  if (zoom === 'root') FR.all = true;
  else FR.all = false;
  panel(
    '찾기/바꾸기',
    `<div id="fr"><input type="text" id="frF" placeholder="찾을 말" aria-label="찾을 말" autocomplete="off" autocapitalize="off" spellcheck="false"><input type="text" id="frR" placeholder="바꿀 말" aria-label="바꿀 말" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="o">${zoom === 'root' ? '' : '<button class="pill" data-k="here"></button><button class="pill" data-k="all">전체</button>'}<button class="pill" data-k="re">정규식</button><button class="pill" data-k="cs">대소문자 구별</button></div><div id="frH" hidden><div>${RULES.map(([a, b]) => `<button data-i="${esc(a)}"><code>${esc(a)}</code><span>${b}</span></button>`).join('')}</div><p>예: <code>(\\d+)월 (\\d+)일</code> 을 <code>$1/$2</code> 로 바꾸면 12월 30일이 12/30이 됩니다.</p></div><div id="frS" role="status"></div><div id="frL"></div><div id="frB" hidden><button class="pill on" id="frY"></button></div></div>`,
  );
  const F = $('frF'),
    R = $('frR'),
    off = new Set();
  let tm = 0,
    res = [],
    sure = false;
  F.value = FR.f;
  R.value = FR.r;
  const here = $('fr').querySelector('[data-k=here]');
  if (here) {
    const t = name(N[zoom]);
    here.textContent = `‘${t.length > 14 ? t.slice(0, 14) + '…' : t}’ 안`;
  }
  const num = x => x.toLocaleString(),
    live = () => res.filter(o => !off.has(o.id + o.part)),
    foot = () => {
      const l = live(),
        k = l.reduce((s, o) => s + o.l.length, 0),
        y = $('frY'),
        n = new Set(l.map(o => o.id)).size;
      $('frB').hidden = !res.length;
      y.disabled = !k;
      y.textContent = sure
        ? `노드 ${num(n)}개가 바뀝니다. 한 번 더 누르세요`
        : FR.r
          ? `${num(k)}곳 바꾸기`
          : `${num(k)}곳 지우기`;
    };
  const draw = () => {
    const S = $('frS'),
      L = $('frL');
    if (!S) return;
    sure = false;
    for (const b of $('fr').querySelectorAll('[data-k]')) {
      const on = { here: !FR.all, all: FR.all, re: FR.re, cs: FR.cs }[b.dataset.k];
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    }
    $('frH').hidden = !FR.re;
    S.className = '';
    L.replaceChildren();
    res = [];
    if (!FR.f) {
      S.textContent = '';
      return foot();
    }
    const x = frExp();
    if (x.bad) {
      S.textContent = x.bad;
      S.className = 'bad';
      return foot();
    }
    const z = frScan(x);
    if (z.slow) {
      S.textContent = '찾는 데 너무 오래 걸려 멈췄습니다. 찾을 말을 더 자세히 적어 주세요.';
      S.className = 'bad';
      return foot();
    }
    res = z.out;
    const k = res.reduce((s, o) => s + o.l.length, 0);
    S.textContent = !k
      ? '찾은 곳이 없습니다.'
      : `${num(k)}곳을 찾았습니다.${res.length > 100 ? ` 아래에는 처음 100개만 보입니다.` : ''}`;
    for (const o of res.slice(0, 100)) {
      const e = document.createElement('label'),
        b = document.createElement('input'),
        s = document.createElement('span'),
        m = document.createElement('small'),
        key = o.id + o.part;
      b.type = 'checkbox';
      b.checked = !off.has(key);
      b.onchange = () => {
        b.checked ? off.delete(key) : off.add(key);
        sure = false;
        foot();
      };
      const from = Math.max(0, o.l[0].index - 25),
        to = Math.min(o.s.length, from + 170);
      let p = from;
      if (from) s.append('…');
      const tag = (t, v) => {
        if (!v) return;
        const y = document.createElement(t);
        y.textContent = v;
        s.append(y);
      };
      for (const w of o.l) {
        if (w.index > to) break;
        s.append(o.s.slice(p, w.index));
        if (FR.r) {
          tag('del', w[0]);
          tag('ins', frOut(w));
        } else tag('mark', w[0]);
        p = w.index + w[0].length;
      }
      if (p < to) s.append(o.s.slice(p, to));
      if (to < o.s.length) s.append('…');
      m.textContent = path(o.id) + (o.part === 'n' ? ' (메모)' : '');
      s.append(m);
      e.append(b, s);
      L.append(e);
    }
    foot();
  };
  const later = () => {
    FR.f = F.value;
    FR.r = R.value;
    off.clear();
    clearTimeout(tm);
    tm = setTimeout(draw, 250);
  };
  F.oninput = later;
  R.oninput = later;
  $('fr').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.k) {
      const k = b.dataset.k;
      if (k === 'here') FR.all = false;
      else if (k === 'all') FR.all = true;
      else FR[k] = !FR[k];
      off.clear();
      return draw();
    }
    if (b.dataset.i) {
      const v = b.dataset.i,
        x = v === '$1' ? R : F,
        a = x.selectionStart ?? x.value.length;
      x.setRangeText(v === '( )' ? '(' + x.value.slice(a, x.selectionEnd) + ')' : v, a, x.selectionEnd, 'end');
      if (v === '( )') x.setSelectionRange(x.selectionStart - 1, x.selectionStart - 1);
      x.focus();
      return later();
    }
    if (b.id === 'frY') {
      clearTimeout(tm);
      if (F.value !== FR.f || R.value !== FR.r) return later();
      if (!sure && new Set(live().map(o => o.id)).size >= 100) {
        sure = true;
        return foot();
      }
      const o = new Set(off);
      $('panel').close();
      frApply(o);
    }
  };
  for (const x of [F, R])
    x.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        if (x === F) R.focus();
      }
    };
  draw();
  if (!touch || !FR.f) {
    F.focus();
    F.select();
  }
};

feature({
  id: 'replace',
  name: '찾기/바꾸기',
  commands: [
    {
      id: 'replace',
      name: '찾기/바꾸기',
      group: '이동과 검색',
      mac: 'MS-KeyF',
      win: 'KS-KeyF',
      after: 'search',
      run: () => replPanel(),
    },
  ],
  mainMenu: [{ id: 'replace', name: '찾기/바꾸기', after: 'jump' }],
});
