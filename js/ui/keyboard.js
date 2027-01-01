/* 키를 누를 때 */
const edge = (el, dn) => {
  const s = getSelection();
  if (!s.rangeCount || !el.textContent) return true;
  const r = s.getRangeAt(0).cloneRange();
  r.collapse(!dn);
  let b = r.getClientRects()[0];
  if (!b) {
    const o = off(el);
    return dn ? o.e >= el.textContent.length : !o.s;
  }
  const x = el.getBoundingClientRect(),
    h = parseFloat(getComputedStyle(el).lineHeight) * 0.8;
  return dn ? x.bottom - b.bottom < h : b.top - x.top < h;
};
// 위아래 방향키: ↓는 노드 맨 끝에서 한 번 멈춘 뒤 다음 노드 맨 앞으로, ↑는 멈추지 않고 윗노드 맨 앞으로 간다. 메모는 건너뛴다
const see = () => {
  const el = document.activeElement,
    b = (getSelection().rangeCount && getSelection().getRangeAt(0).getClientRects()[0]) || el.getBoundingClientRect(),
    lo = topY() + 8,
    hi = floor() - 8;
  if (b.top < lo) scrollBy(0, b.top - lo);
  else if (b.bottom > hi) scrollBy(0, b.bottom - hi);
};
const step = (c, dn) => {
  const all = [...area.querySelectorAll('.t')].filter(t => !t.closest('.row')?.$o?.virt),
    i = all.indexOf(c.el.closest('.row').$t),
    n = all[c.part === 'n' && !dn ? i : i + (dn ? 1 : -1)];
  if (!n) return false;
  caret(n, 0);
  see();
  return true;
};
document.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if ((mac ? e.metaKey : e.ctrlKey) && e.shiftKey && e.code === 'KeyV') plainAt = Date.now();
  const combo =
      (e.metaKey ? 'M' : '') +
      (e.ctrlKey ? 'K' : '') +
      (e.altKey ? 'O' : '') +
      (e.shiftKey ? 'S' : '') +
      '-' +
      e.code.replace('NumpadEnter', 'Enter'),
    a = KEYS[combo],
    composing = e.isComposing || e.keyCode === 229;
  if (slashOn() && !/^[MKO]/.test(combo)) {
    // 명령 목록이 떠 있을 때
    if (/^S?-Arrow(Up|Down)$/.test(combo)) {
      e.preventDefault();
      if (!(SL.at && !composing && Date.now() - SL.at < 40)) {
        SL.at = composing ? Date.now() : 0;
        moveSlash(e.code === 'ArrowUp' ? -1 : 1);
      }
      return;
    }
    if (combo === '-Escape' && !composing) {
      e.preventDefault();
      return hideSlash(true);
    }
    if (slashHit()) {
      if ((combo === '-Enter' || combo === '-Tab') && !composing) {
        e.preventDefault();
        return takeSlash();
      }
      if (combo === '-Tab') {
        e.preventDefault();
        return void setTimeout(() => slashHit() && takeSlash(), 60);
      }
    }
  }
  if (dateNow && e.key !== 'Shift') {
    // 날짜를 알아본 상태에서 Tab: 형식 통일, Esc: 그대로 두기
    if (combo === '-Tab') {
      e.preventDefault();
      clearTimeout(dTab);
      if (composing) dTab = setTimeout(takeDate, 60);
      else takeDate();
      return;
    }
    if (combo === '-Escape' && !composing) {
      e.preventDefault();
      return hideDate();
    }
  }
  if (e.target === $('q')) {
    if (e.key === 'Escape' && !composing) {
      e.preventDefault();
      A.search();
    } else if ((e.key === 'Enter' || e.key === 'ArrowDown') && !composing) {
      e.preventDefault();
      if (rows.find(o => !o.virt)) focus({ k: rows.find(o => !o.virt).k });
    } else if (a && /M|K|O/.test(combo.split('-')[0]) && !['bold', 'italic', 'under', 'undo', 'redo'].includes(a)) {
      e.preventDefault();
      A[a]();
    }
    return;
  }
  // 한글 조합 중에 누른 단축키는 조합이 끝난 뒤 한 번만 실행한다
  if (a && composing) {
    if (combo === 'S-Enter' || combo === '-Escape') return;
    e.preventDefault();
    if (e.repeat) return;
    clearTimeout(comp?.t);
    comp = {
      c: combo,
      t: setTimeout(() => {
        comp = null;
        doKey(a);
      }, 60),
    };
    return;
  }
  if (comp) {
    const same = comp.c === combo;
    clearTimeout(comp.t);
    comp = null;
    if (!same && !a) return;
  }
  if (a && combo !== 'S-Enter') {
    if (['open', 'shut', 'prevSib', 'nextSib'].includes(a) && !target() && !sel) return;
    e.preventDefault();
    return doKey(a);
  }
  if (composing) return;
  const c = ctx();
  if (sel) {
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      return A.del();
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const d = e.key === 'ArrowUp' ? -1 : 1,
        i = rows.findIndex(o => o.k === anc[1]),
        n = rows[i + d];
      if (e.shiftKey) {
        if (n) setSel(anc[0], n.k);
      } else unsel({ k: (n || rows[i]).k });
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      return unsel({ k: anc[1] });
    }
    return;
  }
  if (!c) return;
  if ((mac ? e.metaKey : e.ctrlKey) && e.code === 'KeyA' && c.part === 't' && c.e - c.s >= c.el.textContent.length) {
    e.preventDefault();
    return A.selAll();
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const dn = e.key === 'ArrowDown';
    if (edge(c.el, dn)) {
      if (e.shiftKey) {
        if (c.o.k === '@') return;
        e.preventDefault();
        return setSel(c.o.k, c.o.k);
      }
      const L = c.el.textContent.length;
      if (dn && c.e < L) {
        e.preventDefault();
        caret(c.el, L);
        see();
      } else if (step(c, dn)) e.preventDefault();
      else if (!dn && c.s > 0) {
        e.preventDefault();
        caret(c.el, 0);
        see();
      }
    }
  } else if (e.key === 'ArrowLeft' && !e.shiftKey && !c.s && !c.e) {
    const all = [...area.querySelectorAll('.t,.n:not(.no)')],
      n = all[all.indexOf(c.el) - 1];
    if (n) {
      e.preventDefault();
      caret(n, 1e9);
    }
  } else if (e.key === 'ArrowRight' && !e.shiftKey && c.s === c.e && c.s >= c.el.textContent.length) {
    const all = [...area.querySelectorAll('.t,.n:not(.no)')],
      n = all[all.indexOf(c.el) + 1];
    if (n) {
      e.preventDefault();
      caret(n, 0);
    }
  } else if (e.key === 'Backspace' && !c.s && c.s === c.e) {
    if (backspace(ctxOf(c))) e.preventDefault();
  }
});
const doKey = a => {
  const c = ctx();
  if (c) typed(rowOf(c), c.part);
  A[a]();
};
