/* 글자를 칠 때 */
const area = document.querySelector('main');
area.addEventListener('focusin', e => {
  const r = e.target.closest('.row');
  if (r && (tagQuiet || (picking && sel))) return e.target.blur();
  if (r) {
    focAt = performance.now();
    if (touch) {
      place();
      r.scrollIntoView({ block: 'nearest' });
    }
    lastF = { k: r.dataset.k, part: e.target === r.$n ? 'n' : 't' };
    if (sel) {
      sel = null;
      picking = false;
      for (const x of els.values()) x.classList.remove('on');
    }
    bar();
  }
});
area.addEventListener('focusout', e => {
  const r = e.target.closest('.row');
  if (r && r.$o) {
    if (e.target === r.$t && r.$o.r.t.includes('\u200b')) {
      const n = r.$o.r;
      mark(n.id, cp(n));
      n.t = ser(runsOf(n.t.replace(/\u200b/g, '')));
      r.$h = n.t;
      r.$t.innerHTML = n.t;
      save();
      for (const x of [...els.values(), ...head.children]) if (x !== r && x.$o.r === n) paint(x, x.$o);
    }
    if (e.target === r.$t && r.$t.innerHTML !== r.$h) r.$t.innerHTML = r.$h;
    if (e.target === r.$n && !r.$o.r.n) r.$n.classList.add('no');
  }
  setTimeout(() => {
    if (!ctx()) bar();
  }, 80);
});
let late = null,
  comp = null,
  plainAt = 0;
// 맨 앞에 치면 형식이 바뀌는 규칙. 되돌리기를 누르면 친 글자로 돌아간다
const LEAD = {
  '[]': 'todo',
  '[ ]': 'todo',
  '[x]': 'todo',
  '#': 'h1',
  '##': 'h2',
  '###': 'h3',
  '>': 'quote',
  '1.': 'num',
  '```': 'code',
  '-': '',
  '*': '',
};
// 치면 바로 열리는 것: (항목, 커서 자리)
const TRIGS = { '((': (o, s) => picker('mirror', { o, trig: s, s }), '[[': (o, s) => picker('link', { o, trig: s, s }) };
const WRAP = [
  [/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, 'b', 2],
  [/~~([^~\s](?:[^~]*[^~\s])?)~~$/, 's', 2],
  [/==([^=\s](?:[^=]*[^=\s])?)==$/, 'h', 2],
  [/`([^`]+)`$/, 'k', 1],
  [/(?:^|[\s(])\*([^*\s](?:[^*]*[^*\s])?)\*$/, 'i', 1],
];
// 여는 큰따옴표를 치면 닫는 따옴표를 붙이고, 닫는 따옴표를 치면 이미 있는 것을 지나간다
const QP = { '"': '"', '“': '”' },
  splice = (o, part, a, b, t, at) =>
    run(() => {
      if (part === 'n') {
        const n = ed(o.r.id);
        n.n = n.n.slice(0, a) + t + n.n.slice(b);
      } else {
        const x = runsOf(o.r.t);
        setText(o, [...cut(x, 0, a), { t, m: cut(x, Math.max(0, a - 1), a)[0]?.m || {} }, ...cut(x, b)]);
      }
      return { k: o.k, part, s: at };
    });
const quotes = (r, part, e) => {
  const q = e.data && e.data.slice(-1);
  if (!/^insert/.test(e.inputType) || !'"“”'.includes(q || 'x') || r.$o.r.y === 'code') return false;
  const c = ctx();
  if (!c || c.s !== c.e) return false;
  const s = c.el.textContent,
    L = s.slice(0, c.s - 1),
    nx = s[c.s] || '';
  if (s[c.s - 1] !== q) return false;
  const open = q === '"' ? (L.match(/"/g) || []).length % 2 === 0 : q === '“';
  if (!open) {
    if (nx !== q) return false;
    splice(r.$o, part, c.s, c.s + 1, '', c.s);
    return true;
  }
  if (/\d$/.test(L) || (nx && !/[\s.,!?;:)\]}’'」』]/.test(nx))) return false;
  splice(r.$o, part, c.s, c.s, QP[q], c.s);
  return true;
};
const rule = (o, p) => {
  const k = p.slice(0, -1).toLowerCase();
  if (p.endsWith(' ') && k in LEAD && o.k !== '@') {
    const y = LEAD[k];
    if (!y && !o.r.y) return false;
    run(() => {
      setText(o, cut(runsOf(o.r.t), p.length));
      const n = ed(o.r.id);
      if (y) n.y = y;
      else delete n.y;
      if (k === '[x]') n.d = 1;
      return { k: o.k, s: 0 };
    });
    return true;
  }
  if (o.r.y === 'code') return false;
  for (const [re, m, w] of WRAP) {
    const x = p.match(re);
    if (!x) continue;
    const L = x[1].length,
      a = p.length - L - 2 * w,
      runs = runsOf(o.r.t); // 뒤에 이어 치는 글자는 보통 글자가 되도록 안 보이는 칸을 두고, 편집이 끝나면 지운다
    run(() => {
      setText(o, [
        ...cut(runs, 0, a),
        ...cut(runs, a + w, a + w + L).map(q => {
          const z = { ...q.m };
          if (m === 'h') {
            delete z.c;
            delete z.h;
            z[lastK()] = last[lastK()];
          } else z[m] = 1;
          return { t: q.t, m: z };
        }),
        { t: '\u200b', m: {} },
        ...cut(runs, p.length),
      ]);
      return { k: o.k, s: a + L + 1 };
    });
    return true;
  }
  return false;
};
area.addEventListener('beforeinput', e => {
  const c = ctx();
  if (!c) return;
  if (e.cancelable && c.o.r.y !== 'code') {
    const s = c.el.textContent,
      o = c.o; // 고른 글을 따옴표로 감싸기, 빈 짝은 한 번에 지우기
    if (e.inputType === 'insertText' && QP[e.data] && c.e > c.s) {
      e.preventDefault();
      typed(rowOf(c), c.part);
      run(() => {
        const a = c.s,
          b = c.e;
        if (c.part === 'n') {
          const n = ed(o.r.id);
          n.n = n.n.slice(0, a) + e.data + n.n.slice(a, b) + QP[e.data] + n.n.slice(b);
        } else {
          const x = runsOf(o.r.t);
          setText(o, [...cut(x, 0, a), { t: e.data, m: {} }, ...cut(x, a, b), { t: QP[e.data], m: {} }, ...cut(x, b)]);
        }
        return { k: o.k, part: c.part, s: a + 1, e: b + 1 };
      });
      return;
    }
    if (
      e.inputType === 'deleteContentBackward' &&
      c.s === c.e &&
      c.s &&
      QP[s[c.s - 1]] === s[c.s] &&
      (s[c.s - 1] !== '"' || (s.slice(0, c.s - 1).match(/"/g) || []).length % 2 === 0)
    ) {
      e.preventDefault();
      typed(rowOf(c), c.part);
      splice(o, c.part, c.s - 1, c.s + 1, '', c.s - 1);
      return;
    }
  }
  preF = { k: c.o.k, part: c.part, s: c.s, e: c.e };
  const y = e.inputType;
  if (y === 'historyUndo' || y === 'historyRedo') {
    e.preventDefault();
    return A[y === 'historyUndo' ? 'undo' : 'redo']();
  }
  if (y.startsWith('format')) {
    // 아이폰 메뉴의 포맷(굵게·기울임·밑줄)은 앱 명령으로 바꿔 저장한다
    e.preventDefault();
    const f = { formatBold: 'bold', formatItalic: 'italic', formatUnderline: 'under', formatStrikeThrough: 'strike' }[y];
    if (f && c.part === 't') A[f]();
    return;
  }
  if (c.part === 'n') {
    if (y === 'insertLineBreak') {
      e.preventDefault();
      A.note();
    }
    return;
  }
  if (y === 'insertParagraph' || y === 'insertLineBreak') {
    if (e.cancelable) {
      e.preventDefault();
      typed(rowOf(c), 't');
      if (y === 'insertParagraph' && slashHit()) return takeSlash();
      y === 'insertParagraph' ? enter(ctxOf(c)) : A.note();
    } else late = y;
  } else if (y === 'deleteContentBackward' && !c.s && !c.e && e.cancelable && backspace(ctxOf(c))) e.preventDefault();
});
// ctx()의 e(선택 끝)와 행 요소를 함께 쓰기 위한 도우미
const rowOf = c => c.el.closest('.row'),
  ctxOf = c => ({ o: rowOf(c).$o, part: c.part, el: c.el, s: c.s, e: c.e });
area.addEventListener('input', e => {
  const r = e.target.closest('.row');
  if (!r || !r.$o) return;
  const part = e.target === r.$n ? 'n' : 't';
  typed(r, part);
  const dc = ctx();
  if (/^insert/.test(e.inputType) && dc && !late) {
    if (dc.s === dc.e && /(^|\s)!!$/.test(dc.el.textContent.slice(0, dc.s))) return datePick(r.$o, part, dc.s - 2, dc.s);
    offer(dc);
  } else hideDate();
  if (part === 'n') {
    const c = ctx();
    if (!quotes(r, part, e) && c && c.s === c.e) tagHint(r, 'n', r.$n.textContent.slice(0, c.s).replace(/\u00a0/g, ' '), e);
    return;
  }
  if (late && slashHit()) {
    late = null;
    r.$t.innerHTML = r.$h;
    return takeSlash();
  }
  if (late) {
    const y = late,
      c = ctx();
    late = null;
    r.$t.innerHTML = r.$h;
    if (c && y === 'insertParagraph') enter({ o: r.$o, part, el: r.$t, s: c.s, e: c.s });
    return;
  }
  const c = ctx();
  if (!c || c.s !== c.e) return;
  const p = r.$t.textContent.slice(0, c.s).replace(/\u00a0/g, ' ');
  if (quotes(r, part, e)) return;
  if (!tagHint(r, 't', p, e)) slash(r, p, e);
  if (/^insert/.test(e.inputType) && rule(r.$o, p)) return;
  for (const t in TRIGS) if (p.endsWith(t)) return TRIGS[t](r.$o, c.s);
});
area.addEventListener('paste', e => {
  const c = ctx();
  if (!c) return;
  const t = e.clipboardData.getData('text/plain');
  e.preventDefault();
  if (c.part === 'n') {
    if (t.length < 5000) return document.execCommand('insertText', false, t);
    const s = t.replace(/\r/g, ''),
      o = c.o;
    return run(() => {
      const n = ed(o.r.id);
      n.n = n.n.slice(0, c.s) + s + n.n.slice(c.e);
      const at = c.s + s.length;
      return { k: o.k, part: 'n', s: at, e: at };
    });
  }
  const x = ctxOf(c);
  if (Date.now() - plainAt < 800 && x.o.k !== '@') {
    plainAt = 0;
    if (/\n/.test(t.trim())) return pasteV(t, x.o);
    return insertText(x, tidy(t.trim()).replace(/^[-*•]\s+(\[[ xX]\]\s)?/, ''), {});
  }
  if (linkClip && linkClip.t === t) return insertText(x, linkClip.n, { a: '#' + linkClip.id });
  paste(t, x);
});
const copyEv = cutIt => e => {
  if (sel) {
    e.preventDefault();
    e.clipboardData.setData('text/plain', setClip(targets(), false));
    if (cutIt) A.del();
    else toast('복사했습니다');
  } else {
    const c = ctx();
    if (!c || c.part === 'n') return;
    if (c.s === c.e) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', getSelection().toString());
    if (cutIt) {
      const x = ctxOf(c),
        r = runsOf(x.o.r.t);
      run(() => {
        setText(x.o, [...cut(r, 0, x.s), ...cut(r, x.e)]);
        return { k: x.o.k, s: x.s };
      });
    }
  }
};
document.addEventListener('copy', copyEv(false));
document.addEventListener('paste', e => {
  if (sel) {
    e.preventDefault();
    const o = targets().pop();
    paste(e.clipboardData.getData('text/plain') + '', { o: { ...o, r: { ...o.r, t: o.r.t || 'x' } }, s: 0, e: 0 });
    sel = null;
    render(null);
  }
});
