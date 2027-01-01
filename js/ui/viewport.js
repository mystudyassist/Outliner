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
// 고정 요소의 실제 바닥. 아이폰(특히 iOS 26)은 innerHeight가 고정 요소 바닥과 어긋나 버튼 줄이 키보드와 떨어지므로 직접 잰다
const fixB = () => (touch && !FRAMED && $('eye')?.getBoundingClientRect().bottom) || innerHeight;
// 아이폰은 키보드를 띄운 채 스크롤하면 고정 요소가 화면과 함께 밀리고 알림(vv scroll)이 늦게 온다.
// 그래서 키보드가 떠 있는 동안 매 화면마다 보이는 화면 자리를 보고 바로 따라가며, 스크롤로 움직일 때는 미끄러지는 효과를 끈다
const IOS = /iPhone|iPad|iPod/.test(navigator.platform) || (navigator.platform === 'MacIntel' && touch);
let lastVT = 0,
  lastVH = 0,
  loop = 0;
const follow = () => {
  if (!kbUp || !vv) return (loop = 0);
  loop = requestAnimationFrame(follow);
  if (vv.offsetTop !== lastVT || vv.height !== lastVH) place();
};
// 키보드가 가린 높이. 아이폰은 스크롤하면 보이는 화면이 밀려(offsetTop) 바닥 위치로는 잴 수 없으므로 보이는 높이로 잰다
let baseH = {};
const kbGap = o => (IOS && vv && !FRAMED ? (baseH[o] || 0) - vv.height : (baseLo[o] || 0) - lowY());
const lowY = () => Math.min(fixB(), seenB, vv ? vv.offsetTop + vv.height : Infinity);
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
  if (!c && vv) baseH[o] = Math.max(kbUp ? baseH[o] || 0 : 0, vv.height);
  const up = !!c && kbGap(o) > 120;
  if (up) {
    kbUp = kbSeen = true;
    clearTimeout(gone);
    gone = 0;
  } else if (kbUp && !gone)
    gone = setTimeout(() => {
      gone = 0;
      const c = ctx();
      if (kbGap(o) > 120) return;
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
    const vt = vv ? vv.offsetTop : 0,
      vh = vv ? vv.height : 0;
    b.style.transition = up && Math.abs(vh - lastVH) < 1 && vt !== lastVT ? 'none' : '';
    lastVT = vt;
    lastVH = vh;
    if (up && IOS && !FRAMED && !loop) loop = requestAnimationFrame(follow);
    b.style.transform = `translateY(${-Math.max(0, Math.round(fixB() - lo))}px)`;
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
