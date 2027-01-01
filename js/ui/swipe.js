/* 폰: 노드를 옆으로 밀기 */
// 오른쪽: 완료, 왼쪽: 삭제·연결 끊기·메뉴 (워크플로위와 같음)
let SW = null,
  swAt = 0;
const swBox = document.createElement('div');
swBox.id = 'sw';
area.append(swBox);
const SWW = 210,
  ic = a => `<svg viewBox="0 0 24 24"><path d="${I[a]}"/></svg>`;
function shutSw(anim) {
  const w = SW;
  SW = null;
  if (!w) return;
  if (w.open && anim) swAt = Date.now();
  w.e.style.transition = anim ? 'transform .16s' : '';
  w.e.style.transform = '';
  const done = () => {
    if (!SW || SW.e !== w.e) {
      w.e.classList.remove('sw');
      w.e.style.transition = '';
    }
    if (!SW) swBox.className = '';
  };
  anim ? setTimeout(done, 170) : done();
}
const swMove = dx => {
  const act = dx < 0,
    x = act ? Math.sign(dx) * Math.min(Math.abs(dx), SWW + (Math.abs(dx) - SWW > 0 ? (Math.abs(dx) - SWW) * 0.2 : 0)) : dx,
    kind = act ? 'acts' : 'fin';
  SW.act = act;
  SW.x = x;
  SW.e.style.transform = `translateX(${x}px)`;
  const full = !act && Math.abs(dx) > SW.lim;
  swBox.className = `on ${kind} ${x > 0 ? 'lf' : 'rt'}${full ? ' full' : ''}`;
  if (SW.kind !== kind) {
    SW.kind = kind;
    swBox.innerHTML = act
      ? [
          ['del', '삭제'],
          ['clean', '연결 끊기'],
          ['menu', '메뉴'],
        ]
          .map(([a, n]) => `<button data-s="${a}">${ic(a)}<small>${n}</small></button>`)
          .join('')
      : `<span>${ic('done')}<small>${SW.o.r.d ? '완료 취소' : '완료'}</small></span>`;
  }
};
if (touch) {
  area.addEventListener('pointerdown', e => {
    if (SW) {
      const inBox = !!e.target.closest('#sw'),
        open = SW.open && (inBox || e.target.closest('.row') === SW.e);
      if (!open) shutSw(true);
      else {
        SW.x0 = e.clientX;
        SW.y0 = e.clientY;
        SW.base = SW.x;
        SW.go = false;
        SW.held = true;
        SW.inBox = inBox;
        return;
      }
    }
    const r = e.target.closest('#list .row');
    if (
      !r ||
      r.$o?.virt ||
      SW ||
      picking ||
      sel ||
      e.pointerType === 'mouse' ||
      !e.isPrimary ||
      e.target.closest('.dot,.tog,.chk') ||
      !getSelection().isCollapsed
    )
      return;
    const w = {
      e: r,
      o: r.$o,
      x0: e.clientX,
      y0: e.clientY,
      base: 0,
      go: false,
      held: true,
      x: 0,
      lim: r.offsetWidth * 0.5, // 반 넘게 밀어야 완료
    };
    pend = w;
  });
  addEventListener('pointermove', e => {
    const w = SW && SW.held ? SW : pend;
    if (!w || !w.held) return;
    const dx = e.clientX - w.x0,
      dy = e.clientY - w.y0;
    if (!w.go) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        pend = null;
        return;
      }
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.4 || picking) return;
      w.go = true;
      pend = null;
      noPress();
      hideFmt();
      if (SW !== w) {
        SW = w;
        w.e.classList.add('sw');
        w.e.style.transition = '';
        const rb = w.e.getBoundingClientRect();
        swBox.style.top = rb.top - area.getBoundingClientRect().top + 'px';
        swBox.style.height = rb.height + 'px';
      }
    }
    swMove(w.base + dx);
  });
  addEventListener('pointerup', e => {
    pend = null;
    const w = SW;
    if (!w || !w.held) return;
    w.held = false;
    if (!w.go) {
      if (!w.inBox) return shutSw(true);
      const b = e.target.closest?.('button');
      return setTimeout(() => {
        if (SW === w) swDo(b);
      }, 90);
    } // 누름이 무시돼도 실행
    if (w.act) {
      if (Math.abs(w.x) > 60 && !(w.open && Math.abs(w.x) < SWW - 30)) {
        w.open = true;
        w.e.style.transition = 'transform .16s';
        swMove(-SWW);
      } else shutSw(true);
    } else if (Math.abs(w.x) > w.lim && !w.open) {
      const o = w.o;
      try {
        navigator.vibrate?.(10);
      } catch {}
      shutSw(true); // 완료 안 할 때와 같이 제자리로 미끄러져 돌아온 뒤 완료한다
      setTimeout(() => {
        run(() => {
          const n = ed(o.r.id);
          if (n.d) delete n.d;
          else n.d = 1;
          return null;
        });
        toast(o.r.d ? '완료했습니다' : '완료를 취소했습니다');
      }, 170);
    } else shutSw(true);
  });
  addEventListener('pointercancel', () => {
    pend = null;
    if (SW && SW.held) shutSw(true);
  });
  addEventListener(
    'scroll',
    () => {
      if (SW && SW.open) shutSw();
    },
    { passive: true },
  );
}
let pend = null;
const swDo = b => {
  const w = SW;
  if (!b || !w || !w.open) return;
  const o = w.o,
    a = b.dataset.s;
  shutSw();
  if (a === 'del') {
    document.activeElement?.blur?.();
    lastF = null;
    delNodes([o.raw.id], () => null, true);
  } else if (a === 'clean') cutLinks(o);
  else {
    document.activeElement?.blur?.();
    menu(o);
  }
};
swBox.addEventListener('click', e => {
  e.stopPropagation();
  swDo(e.target.closest('button'));
});
