/* 폰 키보드와 화면 높이 */
// 버튼 줄 자리. 키보드가 가린 높이를 세 가지로 알아본다: 화면이 줄어듦, 보이는 화면(visualViewport), 바깥 틀에 잘린 만큼(seenB).
// 어느 것으로도 알 수 없는 화면(다른 앱 안에 끼워진 창)에서는 위쪽 머리줄 아래에 고정한다
const vv = window.visualViewport,
  FRAMED = self !== top;
let baseLo = {},
  seenB = Infinity,
  kbUp = false,
  kbSeen = false,
  focAt = 0,
  gone = 0,
  pin = false;
const lowY = () => Math.min(innerHeight, seenB, vv ? vv.offsetTop + vv.height : Infinity);
if (touch) {
  const w = document.createElement('i');
  w.id = 'eye';
  document.body.append(w);
  let io, t;
  const look = () => {
    io?.disconnect();
    io = new IntersectionObserver(
      x => {
        const q = x[x.length - 1],
          v = q.isIntersecting ? q.intersectionRect.bottom : Infinity;
        if (Math.abs(v - seenB) < 1 || v === seenB) return;
        seenB = v;
        place();
        clearTimeout(t);
        t = setTimeout(look, 180);
      },
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
    );
    io.observe(w);
  };
  if (FRAMED) {
    look();
    addEventListener('focusin', () => {
      setTimeout(look, 250);
      setTimeout(look, 700);
    });
    addEventListener('resize', () => setTimeout(look, 60));
  }
}
const topY = () => $('top').offsetHeight + (pin ? $('bar').offsetHeight : 0);
const place = () => {
  if ($('bar').classList.contains('fl')) return placeFl();
  const b = $('bar'),
    o = innerWidth > innerHeight ? 'l' : 'p',
    lo = lowY(),
    c = touch && b.$m === 1 ? ctx() : null,
    H = document.documentElement;
  if (!c) lastLo = 0;
  if (!c) baseLo[o] = Math.max(kbUp ? baseLo[o] || 0 : 0, lo);
  const up = !!c && (baseLo[o] || 0) - lo > 120;
  if (up) {
    kbUp = kbSeen = true;
    clearTimeout(gone);
    gone = 0;
  } else if (kbUp && !gone)
    gone = setTimeout(() => {
      gone = 0;
      const c = ctx();
      if ((baseLo[o] || 0) - lowY() > 120) return;
      kbUp = false;
      if (c && !$('panel').open) {
        hideFmt();
        c.el.blur();
      }
      place();
    }, 260); // 키보드를 내리면 편집도 끝낸다
  const wait = FRAMED && !up && !kbSeen && !kbUp,
    early = wait && c && performance.now() - focAt < 450;
  b.classList.toggle('early', !!early);
  if (early) setTimeout(place, 460);
  const was = pin;
  pin = !!c && wait && !early;
  b.classList.toggle('pin', pin);
  const room = !!c && wait ? 49 : 0;
  if (room !== lastPt) {
    // 위에 붙는 버튼 줄만큼 목록 위에 자리를 둬서 맨 위 노드도 가려지지 않게 한다. 화면은 움직이지 않는다
    H.style.setProperty('--pt', room + 'px');
    scrollBy(0, room - lastPt);
    lastPt = room;
  }
  H.style.setProperty('--bt', touch && wait ? '49px' : '0px');
  if (pin) {
    b.style.transform = '';
    b.style.top = $('top').offsetHeight + 'px';
    if (!was) see();
  } else {
    b.style.top = '';
    b.style.transform = `translateY(${-Math.max(0, Math.round(innerHeight - lo))}px)`;
  }
  H.style.setProperty('--sb', (wait ? Math.round(innerHeight * 0.44) + 64 : Math.round(innerHeight - lo) + 64) + 'px');
  if (up) requestAnimationFrame(() => reveal(lowY()));
};
let lastLo = 0,
  lastPt = 0;
const reveal = lo => {
  if (Math.abs(lo - lastLo) < 2) return;
  lastLo = lo;
  const c = ctx();
  if (!c || !kbUp) return;
  const g = getSelection(),
    k = g.rangeCount ? g.getRangeAt(0).getBoundingClientRect() : null,
    q = rowOf(c).getBoundingClientRect(),
    y = q.height < 160 ? q.bottom : k && k.height ? k.bottom + 8 : Math.min(q.bottom, q.top + 40),
    low = lo - 56,
    top = $('top').offsetHeight + 8;
  if (y > low) scrollBy(0, y - low);
  else if (q.height >= 160 && y - 34 < top) scrollBy(0, y - 34 - top);
}; // 쓰던 줄이 가려지지 않게
// 목록이나 칩이 넘지 말아야 할 아래쪽 선
const floor = () =>
  !touch
    ? innerHeight - 8
    : pin
      ? Math.round(innerHeight * 0.56)
      : $('bar').classList.contains('show')
        ? $('bar').getBoundingClientRect().top - 6
        : lowY() - 8;
if (vv) {
  vv.addEventListener('resize', place);
  vv.addEventListener('scroll', place);
}
addEventListener('resize', place);
if (touch)
  document.addEventListener('selectionchange', () => {
    const c = ctx();
    $('bar').classList.toggle(
      'hot',
      !!c &&
        c.part === 't' &&
        ['h', 'c'].some(k => cut(runsOf(c.o.r.t), c.s === c.e ? c.s - 1 : c.s, c.s === c.e ? c.s : c.s + 1)[0]?.m[k]),
    );
  });
