/* 누르기, 끌기 */
let down = null,
  tapLink = null;
area.addEventListener('click', e => {
  if (e.target.closest('#add')) {
    if (page) return page.add?.();
    return run(() => {
      const n = put(mk(zoom));
      give(n.id, zoom, -1);
      keep.add(n.id);
      return { k: '/' + n.id, s: 0 };
    });
  }
  if (e.target.closest('[data-back]')) {
    const b = back;
    q = b.q;
    nextF = 'q';
    location.hash = '#' + (b.id === 'root' || !N[b.id] ? 'home' : b.id);
    return;
  }
  if (e.target.closest('[data-all]')) {
    nextF = 'q';
    location.hash = '#home';
    return;
  }
  if (e.target.closest('[data-clear]')) return endFind();
  const r = e.target.closest('.row');
  if (!r || r.$o?.virt) return;
  const o = r.$o;
  if (e.target.closest('.dots')) return menu(o);
  if (e.target.closest('.tog')) {
    if (e.detail > 1) return; // 더블 클릭의 둘째 누르기
    togAt = { k: o.k, open: !!o.open };
    return fold([o], null, o.open ? 1 : 0);
  }
  if (e.target.closest('.chk')) {
    lastF = { k: o.k };
    const s = sel;
    sel = null;
    act([o], null, () => {
      const n = ed(o.r.id);
      if (n.d) delete n.d;
      else n.d = 1;
      return ctx() ? undefined : null;
    });
    return;
  }
  if (picking || Date.now() - Math.max(pressAt, swAt + 300) < 600) return;
  if (e.target.closest('.dot') && o.k !== '@') {
    if (Date.now() - dragEnd < 300) return;
    return go(o.r.id);
  }
  const dh = e.target.closest('.b') && getSelection().isCollapsed && dateHit(r, e.clientX, e.clientY);
  if (dh) return datePick(o, dh.part, dh.i, dh.i + 10, dh.d);
  hideDate();
  if (e.target.closest('.b') && getSelection().isCollapsed && !sel && !picking)
    for (const f of TAPS) if (safe(() => f(r, e.clientX, e.clientY))) break;
  const l = e.target.closest('a');
  if (l && r.contains(l)) {
    e.preventDefault();
    if (l.dataset.n) return N[l.dataset.n] ? go(l.dataset.n) : toast('링크한 항목이 지워졌습니다');
    return ext(l.getAttribute('href'));
  }
  const c = ctx();
  if (c && c.s === c.e) {
    const s = c.el.textContent;
    for (const m of s.matchAll(TAG))
      if (c.s > m.index && c.s < m.index + m[0].length) {
        $('q').value = m[0];
        document.body.classList.add('finding');
        return search(m[0]);
      }
    for (const m of s.matchAll(URLR)) if (c.s > m.index && c.s < m.index + m[0].length) return ext(m[0]);
  }
});
// 컴퓨터에서 화살표 더블 클릭: 모두 펼치기, 다시 더블 클릭하면 모두 접기
let togAt = null;
area.addEventListener('dblclick', e => {
  if (touch || !e.target.closest('.tog')) return;
  const r = e.target.closest('.row');
  if (!r || !r.$o || r.$o.virt || !r.$o.has || Q) return;
  e.preventDefault();
  getSelection().removeAllRanges();
  foldAll(r.$o, togAt && togAt.k === r.$o.k ? togAt.open : !!r.$o.open);
});
const ext = u => {
  if (!/^https?:/.test(u)) return;
  const a = document.createElement('a');
  a.href = u;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
};
area.addEventListener('contextmenu', e => {
  if (e.target.closest('.row')?.$o?.virt) return;
  const w = !touch && e.target.closest('.row'),
    g = w && e.target.closest('.b') && tagAt(w, e.clientX, e.clientY);
  if (g) {
    e.preventDefault();
    return showTag(g);
  }
  const d = e.target.closest('.dot');
  if (d) {
    e.preventDefault();
    if (!touch) menu(d.closest('.row').$o);
  }
});
// 노트에 없는 화면의 맨 위 칸: 같은 부모 아래가 아니면 옮기지 않는다
const D_aft = (aft, pid) => !!aft && aft.pid !== pid;
let D = null,
  dragEnd = 0,
  press = null,
  pressAt = 0;
const noPress = () => {
  if (press) clearTimeout(press.t);
  press = null;
};
area.addEventListener('contextmenu', e => {
  if (picking || Date.now() - pressAt < 1000) e.preventDefault();
});
area.addEventListener('pointerdown', e => {
  const r = e.target.closest('.row');
  if (!r || e.button || r.$o?.virt) return;
  const o = r.$o;
  if (picking && o.k !== '@' && !e.target.closest('.tog')) {
    e.preventDefault();
    const tx0 = e.clientY;
    const up = ev => {
      removeEventListener('pointerup', up);
      if (Math.abs(ev.clientY - tx0) > 8 || Date.now() - dragEnd < 60) return;
      if (!sel) return setSel(o.k, o.k);
      if (sel.has(o.k)) {
        sel.delete(o.k);
        for (const x of rows) if (x.k.startsWith(o.k + '/')) sel.delete(x.k);
        if (!sel.size) {
          sel = null;
          picking = false;
        }
      } else {
        sel.add(o.k);
        for (const x of rows) if (x.k.startsWith(o.k + '/')) sel.add(x.k);
        anc = [o.k, o.k];
      }
      for (const x of els.values()) x.classList.toggle('on', !!sel && sel.has(x.dataset.k));
      bar();
    };
    addEventListener('pointerup', up);
    const dt = e.target.closest('.dot');
    if (dt && sel) D = { o, x: e.clientX, y: e.clientY, t: 0, on: false, id: e.pointerId, el: dt, pick: true };
    return;
  }
  const tg = e.target.closest('.b') && tagAt(r, e.clientX, e.clientY);
  if (tg) {
    noPress();
    press = {
      x: e.clientX,
      y: e.clientY,
      t: setTimeout(() => {
        press = null;
        pend = null;
        down = null;
        pressAt = Date.now();
        tagHeld = true;
        tagQuiet = touch && !r.contains(document.activeElement);
        document.body.classList.add('tagging');
        showTag(tg);
        try {
          navigator.vibrate?.(15);
        } catch {}
      }, 380),
    };
  } else if (e.pointerType !== 'mouse' && o.k !== '@' && e.target.closest('.b') && !r.contains(document.activeElement)) {
    noPress();
    press = {
      x: e.clientX,
      y: e.clientY,
      t: setTimeout(() => {
        press = null;
        pressAt = Date.now();
        pend = null;
        picking = true;
        document.body.classList.add('picking');
        try {
          getSelection().removeAllRanges(); // 아이폰이 길게 누른 글자를 골라 오려두기·복사하기 메뉴를 띄우지 않게
        } catch {}
        setSel(o.k, o.k);
        try {
          navigator.vibrate?.(15);
        } catch {}
      }, 380),
    };
  }
  if (e.target.closest('.dots')) return;
  if (e.target.closest('.dot') && o.k !== '@') {
    D = { o, x: e.clientX, y: e.clientY, t: Date.now(), on: false, id: e.pointerId, el: e.target.closest('.dot') };
    if (e.pointerType === 'mouse') e.preventDefault();
    return;
  }
  if (e.pointerType === 'mouse' && e.target.closest('.b') && o.k !== '@') {
    if (e.shiftKey && lastF && lastF.k !== '@' && lastF.k !== o.k && els.has(lastF.k)) {
      e.preventDefault();
      return setSel(lastF.k, o.k);
    }
    down = { k: o.k, m: false };
  }
});
area.addEventListener('mousedown', e => {
  const dr = touch && e.target.closest('.row');
  if (dr && e.target.closest('.b') && dateHit(dr, e.clientX, e.clientY)) return e.preventDefault();
  if (picking || tagQuiet || Date.now() - swAt < 300 || e.target.closest('.dot,.tog,.chk,.dots')) e.preventDefault();
});
addEventListener('pointermove', e => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) noPress();
  if (down && e.buttons & 1) {
    const r = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#list .row');
    if (r && (r.dataset.k !== down.k || down.m)) {
      down.m = true;
      e.preventDefault();
      setSel(down.k, r.dataset.k);
    }
    return;
  }
  if (!D) return;
  if (!D.on) {
    if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return;
    if (e.pointerType !== 'mouse' && Date.now() - D.t < 220) {
      D = null;
      return;
    }
    D.on = true;
    try {
      D.el.setPointerCapture(D.id);
    } catch {}
    if (D.pick && !sel.has(D.o.k)) {
      for (const x of rows)
        if (x.k === D.o.k || x.k.startsWith(D.o.k + '/')) {
          sel.add(x.k);
          els.get(x.k)?.classList.add('on');
        }
      bar();
    }
    if (!sel || !sel.has(D.o.k)) sel = null;
    D.os = sel ? targets() : [D.o];
    $('drop').dataset.n = D.os.length > 1 ? D.os.length + '개 옮기기' : '';
    document.body.style.userSelect = 'none';
  }
  const bad = o => D.os.some(x => o.k === x.k || o.k.startsWith(x.k + '/')),
    vis = rows.slice(0, limit);
  let i = vis.findIndex(o => {
    const b = els.get(o.k).getBoundingClientRect();
    return e.clientY < b.top + b.height / 2;
  });
  if (i < 0) i = vis.length;
  let p = i - 1;
  while (p >= 0 && bad(vis[p])) p--;
  let n = i;
  while (n < vis.length && bad(vis[n])) n++;
  const W = touch ? 20 : 32,
    L = list.getBoundingClientRect().left + (touch ? 14 : 36),
    P0 = vis[p],
    lo = vis[n] ? vis[n].d : 0,
    hi = P0 ? P0.d + 1 : 0,
    d = Math.max(Math.min(lo, hi), Math.min(hi, Math.round((e.clientX - L) / W)));
  let a = p;
  while (a >= 0 && vis[a].d > d) a--;
  const par = d ? vis.slice(0, p + 1).findLast(o => o.d === d - 1) : null,
    aft = a >= 0 && vis[a].d === d ? vis[a] : null;
  D.to = { par, aft };
  const el = P0 ? els.get(P0.k).getBoundingClientRect().bottom : list.getBoundingClientRect().top,
    s = $('drop').style;
  s.display = 'block';
  s.top = el + scrollY - 1 + 'px';
  s.left = L + d * W - 6 + 'px';
  s.width = Math.max(60, list.getBoundingClientRect().right - L - d * W) + 'px';
  if (e.clientY < 110) scrollBy(0, -12);
  else if (e.clientY > innerHeight - 60) scrollBy(0, 12);
});
const tagUp = () => {
  if (tagHeld) {
    tagHeld = false;
    pressAt = Date.now();
    setTimeout(() => {
      tagQuiet = false;
      document.body.classList.remove('tagging');
    }, 300);
  }
};
addEventListener('pointerup', () => {
  noPress();
  tagUp();
  if (down) {
    const m = down.m;
    down = null;
    if (m) return;
    document.dispatchEvent(new Event('selectionchange'));
  }
  if (D && D.on) {
    dragEnd = Date.now();
    const { par } = D.to,
      aft = D.to.aft?.virt ? null : D.to.aft,
      os = D.os,
      pid = par ? par.r.id : page ? page.home : zoom;
    $('drop').style.display = 'none';
    document.body.style.userSelect = '';
    D = null;
    if (par?.virt || os.some(o => o.loose) || !pid || !N[pid] || (!par && page && D_aft(aft, pid)))
      return toast('여기로는 옮길 수 없습니다');
    if (os.some(o => above(o.raw.id, pid))) return toast('자기 자신 아래로는 옮길 수 없습니다');
    const was = picking;
    picking = false;
    sel = null;
    run(() => {
      if (par && par.raw.x) delete ed(par.raw.id).x;
      let k;
      for (const o of os) take(o.raw.id);
      let i = aft ? N[pid].c.indexOf(aft.raw.id) + 1 : 0;
      for (const o of os) {
        give(o.raw.id, pid, i++);
        k = (par ? par.k : '') + '/' + o.raw.id;
        keep.add(o.raw.id);
      }
      return touch ? null : { k };
    });
    if (was) {
      bar();
      if (os.length > 1) toast(`${os.length}개를 옮겼습니다. 되돌리기로 취소할 수 있습니다.`, 3500);
    }
  }
  D = null;
});
addEventListener('pointercancel', () => {
  noPress();
  tagUp();
  D = null;
  down = null;
  $('drop').style.display = 'none';
});
document.addEventListener('pointerdown', e => {
  if (sel && !picking && !e.target.closest('.bar,.row,#fmt,dialog,header')) unsel();
  if (!e.target.closest('#fmt,.bar,dialog')) {
    $('fmt').$o = null;
    hideFmt();
  }
});
area.addEventListener(
  'pointerdown',
  e => {
    if (sel && !picking && !e.shiftKey && !e.target.closest('.dot,.dots,.tog')) {
      sel = null;
      for (const x of els.values()) x.classList.remove('on');
      bar();
    }
  },
  true,
);
// 폰에서 여러 개 고르는 동안 아이폰이 글자를 골라 제 메뉴를 띄우면 바로 지운다
if (touch)
  document.addEventListener('selectionchange', () => {
    if (!picking) return;
    const g = getSelection();
    if (g.rangeCount && !g.isCollapsed) g.removeAllRanges();
  });
