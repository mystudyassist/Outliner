/* 글자 모양과 색 창 */
$('fmt').innerHTML =
  `<div class="r1"><button data-a="bold" title="굵게"><b>B</b></button><button data-a="italic" title="기울임"><i>I</i></button><button data-a="under" title="밑줄"><u>U</u></button><button data-a="strike" title="취소선"><s>S</s></button><button data-a="link" title="링크 넣기"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg></button><button data-x="1" title="색" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M8 15l4-10 4 10M9.4 11.500h5.200"/><path d="M5 20h14" stroke="var(--acc)" stroke-width="3"/></svg></button></div>${['c', 'h'].map(t => `<div class="cr">${ORD.map(i => `<button class="${t}${i}" data-${t}="${i}" title="${t === 'c' ? '글자' : '하이라이트'} ${COL[i - 1]}">가</button>`).join('')}<button data-${t}="0" title="${t === 'c' ? '글자 색' : '하이라이트'} 지우기" style="color:var(--dim)">✕</button></div>`).join('')}`;
let selC = null;
const placeFmt = () => {
  const f = $('fmt'),
    o = f.$o,
    c = ctx(),
    g = !o && c && c.e > c.s ? getSelection().getRangeAt(0).getBoundingClientRect() : null,
    e = o ? elOf(o.k) : c ? rowOf(c) : null,
    low = floor(),
    h = f.offsetHeight;
  if (touch) {
    const x = g || e?.$t.getBoundingClientRect();
    f.style.left = Math.max(8, Math.min(sel || !x || (g && IOS) ? 8 : x.left, innerWidth - f.offsetWidth - 8)) + 'px'; // 고른 글자 아래(안드로이드 메뉴는 위에 뜬다), 자리가 없으면 위
    // 아이폰에서 색 메뉴를 열면 제 메뉴와 겹치지 않게 아래 버튼 줄 바로 위에 둔다
    if (!e || sel || (g && IOS)) {
      f.style.top = low - h + 'px';
      return;
    }
    const r = g || e.getBoundingClientRect(),
      t = topY() + 6,
      y = r.bottom + (g ? 34 : 6);
    f.style.top = (y + h < low ? y : r.top - h - (g ? 60 : 6) > t ? r.top - h - (g ? 60 : 6) : Math.max(t, low - h)) + 'px';
    return;
  }
  const r = g || (e && e.$t.getBoundingClientRect());
  if (!r) return;
  f.style.top = (r.top > h + 70 ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px';
  f.style.left = Math.max(8, Math.min(r.left, innerWidth - f.offsetWidth - 8)) + 'px';
};
const fmtOpen = on => {
  $('fmt').classList.toggle('open', on);
  $('fmt').querySelector('[data-x]').setAttribute('aria-expanded', on);
  placeFmt();
};
// o: 노드 전체에 칠할 때. open: 색 줄까지 펼친다
const showFmt = (o, open) => {
  const f = $('fmt'),
    was = f.classList.contains('show');
  hideSlash();
  f.$o = o || null;
  f.classList.remove('co');
  if (o) selC = { k: o.k, part: 't', s: 0, e: 0 };
  f.classList.add('show');
  fmtOpen(open || (was && f.classList.contains('open')));
};
const hideFmt = () => {
  $('fmt').classList.remove('show', 'open', 'co');
  $('fmt').$man = false;
};
$('fmt').addEventListener('mousedown', e => e.preventDefault());
$('fmt').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.x) return fmtOpen(!$('fmt').classList.contains('open'));
  for (const k of ['c', 'h'])
    if (b.dataset[k] !== undefined) {
      const v = +b.dataset[k];
      if (v) {
        last[k] = v;
        last.k = k;
      }
      paintLast();
      quiet = touch && !ctx();
      style(k, v);
      quiet = false;
    }
  if (b.dataset.a) {
    if (b.dataset.a === 'link') hideFmt();
    A[b.dataset.a]();
  }
  if ($('fmt').$o) hideFmt();
});
let sT;
document.addEventListener('selectionchange', () => {
  const c = ctx();
  if (c) {
    selC = { k: c.o.k, part: c.part, s: c.s, e: c.e };
    lastF = { ...selC };
  }
  if ($('pick').open) return;
  clearTimeout(sT);
  sT = setTimeout(() => {
    const c = ctx();
    // 아이폰은 제 메뉴에 굵게·기울임·밑줄(포맷)이 있어 글자를 골라도 앱 메뉴를 띄우지 않는다. 색은 버튼 줄의 색 단추로
    if (c && c.part === 't' && c.e > c.s && !down && !IOS) {
      $('fmt').$man = false;
      showFmt();
    } else if (!$('fmt').$o && !$('fmt').$man) hideFmt();
  }, 120);
});
// 색 단추: 마지막에 쓴 글자 색이나 하이라이트. 고른 글자가 있으면 칠하고, 없으면 지금부터 쓰는 글자에 칠한다. 한 번 더 누르면 보통 글자로 돌아온다
const lastK = () => (last.k === 'c' ? 'c' : 'h'),
  paintLast = () => {
    const e = $('bar').style,
      k = lastK();
    e.setProperty('--lh', k === 'h' ? `var(--h${last.h})` : 'transparent');
    e.setProperty('--lc', k === 'c' ? `var(--c${last.c})` : 'var(--ink)');
  };
const hiTap = () => {
  const k = lastK(),
    c = ctx();
  if (!c || c.part !== 't') return toast('메모에는 색을 넣을 수 없습니다');
  if (c.e > c.s) return style(k, last[k]);
  const x = runsOf(c.o.r.t),
    p = c.s ? cut(x, c.s - 1, c.s)[0]?.m : null,
    on = !(p && (p.h || p.c)),
    h = quiet;
  quiet = false;
  run(() => {
    setText(c.o, [...cut(x, 0, c.s), { t: '\u200b', m: on ? { [k]: last[k] } : {} }, ...cut(x, c.s)]);
    return { k: c.o.k, s: c.s + 1 };
  });
  quiet = h;
};
