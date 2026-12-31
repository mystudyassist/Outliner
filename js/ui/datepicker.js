/* 달력과 날짜 검색 */
const SUG = ['오늘', '내일', '어제', '이번주', '다음주', '이번달', '다음달'],
  DTOK = /(^|\s)-?(?:날짜|date):(\S*)/;
$('sug').innerHTML = SUG.map(x => `<button data-d="${x}">${x}</button>`).join('');
const chips = () => {
  const v = q.match(DTOK)?.[2];
  for (const b of $('sug').children) b.classList.toggle('on', b.dataset.d === v);
  $('calB').style.color = v ? 'var(--acc)' : '';
};
const setDateQ = v => {
  const s = ($('q').value.replace(new RegExp(DTOK, 'g'), ' ').replace(/\s+/g, ' ').trim() + (v ? ` 날짜:${v}` : '')).trim();
  $('q').value = s;
  document.body.classList.add('finding');
  search(s);
  place();
};
$('sug').addEventListener('click', e => {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  DP = null;
  $('datep').close();
  setDateQ(b.classList.contains('on') ? '' : b.dataset.d);
});
$('calB').onclick = () => A.dateQ();
// 날짜 고르기 창
let DP = null;
const SPAN = /(\d{4}-\d{2}-\d{2}) ?~ ?(\d{4}-\d{2}-\d{2})/g;
const datePick = (o, part, a, b, day) => {
  const was = !!ctx();
  hideDate();
  let g = null;
  if (day)
    for (const m of (part === 'n' ? o.r.n : text(o.r).p).matchAll(SPAN))
      if (m.index <= a && a < m.index + m[0].length && realDay(m[1]) && realDay(m[2])) {
        g = m;
        a = m.index;
        b = a + m[0].length;
      }
  DP = { o, part, a, b, was, now: day && iso(day), day: day || plus(new Date(), 0), range: !!g, s: g && g[1], e: g && g[2] }; // 이미 있는 기간을 누르면 기간 전체를 고친다
  const row = elOf(o.k),
    el = row && (part === 'n' ? row.$n : row.$t),
    at =
      (el && (b > a ? span(el, a, b) : ctx() && getSelection().getRangeAt(0))?.getClientRects()[0]) ||
      el?.getBoundingClientRect(); // 창이 뜨면 선택이 풀리므로 자리를 먼저 잰다
  drawDate();
  $('datep').showModal();
  popAt($('datep'), at);
  $('datep')
    .querySelector(day ? '#dg [tabindex="0"]' : '[data-q="1"]')
    .focus();
};
const drawDate = foc => {
  const t = plus(new Date(), 0),
    d = DP.day,
    f = new Date(d.getFullYear(), d.getMonth(), 1),
    s = plus(f, -f.getDay()),
    n = Math.ceil((f.getDay() + new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) / 7) * 7;
  $('dq').hidden = !!DP.search;
  $('sug').hidden = !DP.search;
  {
    $('dsw').setAttribute('aria-checked', DP.range);
    $('dst').textContent = !DP.range
      ? DP.search
        ? '날짜를 누르면 그날을 찾습니다'
        : '날짜를 누르면 넣습니다'
      : !DP.s
        ? '시작일을 고르세요'
        : !DP.e
          ? `${DP.s} ~ 끝나는 날`
          : `${DP.s} ~ ${DP.e}`;
  }
  $('dq').innerHTML = [
    ['어제', -1],
    ['오늘', 0],
    ['내일', 1],
    ['다음 주', 7],
  ]
    .map(([x, i], j) => {
      const v = plus(t, i);
      return `<button data-q="${j}" data-v="${iso(v)}" title="${v.getMonth() + 1}월 ${v.getDate()}일 (${DOW[v.getDay()]})">${x}</button>`;
    })
    .join('');
  $('dm').textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  $('dg').innerHTML =
    [...DOW].map(x => `<span>${x}</span>`).join('') +
    Array.from({ length: n }, (_, i) => {
      const v = plus(s, i),
        k = iso(v);
      return `<button data-v="${k}" tabindex="${k === iso(d) ? 0 : -1}" class="${v.getMonth() !== d.getMonth() ? 'out' : ''}${k === iso(t) ? ' now' : ''}${k === DP.now || k === DP.s || (DP.s && k === DP.e) ? ' cur' : ''}${DP.range && DP.s && DP.e && k > DP.s && k < DP.e ? ' in' : ''}${DP.has?.has(k) ? ' has' : ''}" aria-label="${v.getMonth() + 1}월 ${v.getDate()}일">${v.getDate()}</button>`;
    }).join('');
  rePop($('datep'));
  if (foc) $('dg').querySelector('[tabindex="0"]').focus();
};
const monthBy = (n, foc) => {
  const d = DP.day,
    l = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  DP.day = new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), l));
  drawDate(foc);
};
$('datep').addEventListener('click', e => {
  if (e.target === $('datep') || e.target.closest('[data-close]')) return $('datep').close();
  const m = e.target.closest('[data-m]');
  if (m) return monthBy(+m.dataset.m);
  if (e.target.closest('#dsw')) {
    DP.range = !DP.range;
    DP.s = (DP.range && DP.now) || null;
    DP.e = null;
    return drawDate();
  }
  const b = e.target.closest('[data-v]');
  if (!b) return;
  const v = b.dataset.v,
    [y, m0, d] = v.split('-').map(Number);
  if (DP.range && (!DP.s || DP.e)) {
    DP.s = v;
    DP.e = null;
    DP.day = new Date(y, m0 - 1, d);
    return drawDate(true);
  }
  const k = DP.range && DP.s !== v ? [DP.s, v].sort().join('~') : v,
    p = DP;
  DP = null;
  $('datep').close();
  if (p.search) return setDateQ(k);
  quiet = touch && !p.was;
  putText(p.o, p.part, p.a, p.b, k);
  quiet = false;
});
$('datep').addEventListener('close', () => {
  if (DP) {
    const p = DP;
    DP = null;
    if (p.was) focus({ k: p.o.k, part: p.part, s: p.b });
  }
});
$('datep').addEventListener('keydown', e => {
  const q = e.target.closest('[data-q]'),
    g = e.target.closest('#dg [data-v]'),
    a = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (e.key === 'PageUp' || e.key === 'PageDown') {
    e.preventDefault();
    return monthBy(e.key === 'PageUp' ? -1 : 1, true);
  }
  if (!a) return;
  if (e.target === $('dsw')) {
    if (a === -7 && !DP.search) {
      e.preventDefault();
      $('dq').children[1].focus();
    }
    if (a === 7) {
      e.preventDefault();
      $('dg').querySelector('[tabindex="0"]').focus();
    }
  } else if (q) {
    e.preventDefault();
    if (a === 7) return $('dg').querySelector('[tabindex="0"]').focus();
    if (a === -7) return;
    $('dq').children[(+q.dataset.q + a + 4) % 4].focus();
  } else if (g) {
    e.preventDefault();
    const [y, m, d] = g.dataset.v.split('-').map(Number),
      v = plus(new Date(y, m - 1, d), a);
    if (a === -7 && v.getMonth() !== DP.day.getMonth() && g.dataset.v.slice(0, 7) === iso(DP.day).slice(0, 7))
      return $('dsw').focus();
    DP.day = v;
    drawDate(true);
  }
});
