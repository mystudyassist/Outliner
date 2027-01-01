/* 명령(A)과 단축키 표(CMDS) */
const many = fn => () => {
  const os = targets().filter(o => o.k !== '@');
  if (os.length) fn(os, sel);
};
const reSel = ids => {
  sel = new Set();
  const f = () => {
    for (const o of rows) if (ids.includes(o.raw.id) || sel.has(o.pk)) sel.add(o.k);
    anc = [...sel].length ? [[...sel][0], [...sel].pop()] : null;
    render(null);
  };
  f();
};
const act = (os, s, fn) => {
  const ids = os.map(o => o.raw.id);
  run(() => {
    const f = fn();
    return s ? null : f;
  });
  if (s) reSel(ids);
};
const type = y =>
  many((os, s) =>
    act(os, s, () => {
      const on = os.every(o => o.r.y === y);
      for (const o of os) {
        const n = ed(o.r.id);
        if (on || !y) delete n.y;
        else n.y = y;
      }
    }),
  );
const sibling = d => () => {
  const p = N[zoom].p;
  if (!p) return;
  const c = N[p].c.filter(i => !N[i].m),
    n = c[c.indexOf(zoom) + d];
  if (n) go(n);
};
const A = {
  zoomIn: () => {
    const o = target();
    if (o && o.k !== '@') go(o.r.id, { k: '@' });
  },
  zoomOut: () => {
    if (page) location.hash = page.up || '#home';
    else if (zoom !== 'root') {
      const z = zoom;
      go(N[z].p, { k: '/' + z });
    }
  },
  home: () => go('root'),
  today: () => {
    const d = new Date(),
      W = '일월화수목금토'[d.getDay()];
    let p = 'root';
    const need = [];
    run(() => {
      for (const t of [
        '달력',
        `${d.getFullYear()}년`,
        `${d.getMonth() + 1}월`,
        `${d.getMonth() + 1}월 ${d.getDate()}일 (${W})`,
      ]) {
        let f = N[p].c.find(i => !N[i].m && text(N[i]).p === t);
        if (!f) {
          const n = put(mk(p, { t }));
          give(n.id, p, -1);
          f = n.id;
        }
        p = f;
      }
      return null;
    });
    go(p, { k: '@' });
  },
  jump: () => {
    const c = ctx();
    if (c && c.e > c.s && c.part === 't') return linkSel(c);
    picker('jump');
  },
  prevPage: () => (page ? page.step?.(-1) : sibling(-1)()), // 노트에 없는 화면(성경)은 그 화면이 정한 이전·다음
  nextPage: () => (page ? page.step?.(1) : sibling(1)()),
  prevSib: () => {
    const o = target();
    if (!o) return;
    const s = sibs(o),
      x = s[s.indexOf(o) - 1];
    if (x) focus({ k: x.k });
  },
  nextSib: () => {
    const o = target();
    if (!o) return;
    const s = sibs(o),
      x = s[s.indexOf(o) + 1];
    if (x) focus({ k: x.k });
  },
  search: () => {
    if (sel) return unsel();
    if (document.activeElement === $('q') || Q) {
      $('q').value = '';
      document.body.classList.remove('finding');
      const f = lastF;
      search('');
      if (f) focus(f);
      else $('q').blur();
    } else {
      document.body.classList.add('finding');
      $('q').focus();
      $('q').select();
      if (!Q) render(null);
    }
  },
  note: () => {
    const c = ctx();
    if (c && c.part === 'n') return focus({ k: c.o.k });
    const o = target();
    if (!o) return;
    const e = elOf(o.k);
    e.$keep = 1;
    e.$n.classList.remove('no');
    caret(e.$n, 1e9);
    e.$keep = 0;
  },
  done: () => {
    const os = targets(),
      s = sel;
    if (os.length)
      act(os, s, () => {
        const on = os.every(o => o.r.d);
        for (const o of os) {
          const n = ed(o.r.id);
          if (on) delete n.d;
          else n.d = 1;
        }
        if (hide && !on) {
          const l = os[os.length - 1],
            x = rows[rows.indexOf(l) + 1];
          return x ? { k: x.k } : null;
        }
      });
  },
  date: () => {
    const c = ctx(),
      o = target();
    if (!o) return toast('먼저 넣을 자리를 누르세요');
    const L = text(o.r).p.length;
    datePick(o, c?.part || 't', c ? c.s : L, c ? c.e : L);
  },
  dateQ: () => {
    const v = $('q').value.match(DTOK)?.[2],
      g = v && span2(v),
      ok = g && g[0] > '0001' && g[1] < '9998',
      D = k => {
        const [y, m, d] = k.split('-').map(Number);
        return new Date(y, m - 1, d);
      };
    hideDate();
    const has = new Set();
    for (const i in N) if (!N[i].m) for (const d of dates(N[i])) has.add(d);
    DP = {
      search: true,
      has,
      range: !!ok && g[0] !== g[1],
      s: ok ? g[0] : null,
      e: ok ? g[1] : null,
      day: ok ? D(g[0]) : plus(new Date(), 0),
    };
    drawDate();
    $('datep').showModal();
    popAt($('datep'), $('calB').getBoundingClientRect(), true);
    $('dg').querySelector('[tabindex="0"]').focus();
  },
  dup: many((os, s) => {
    let L;
    run(() => {
      const l = os[os.length - 1];
      let i = N[l.pid].c.indexOf(l.raw.id) + 1;
      for (const o of os) {
        const id = clone(o.raw.id, l.pid);
        give(id, l.pid, i++);
        L = l.pk + '/' + id;
        keep.add(id);
      }
      return s ? null : { k: L };
    });
    if (s) unsel({ k: L });
  }),
  del: many(os => {
    const i = rows.indexOf(os[0]),
      p = rows[i - 1];
    delNodes(
      os.map(o => o.raw.id),
      () => (p ? { k: p.k } : null),
      true,
    );
  }),
  mirror: many(os => {
    const t = setClip(os, true);
    navigator.clipboard?.writeText(t).catch(() => 0);
    toast('미러를 복사했습니다. 넣을 곳에 붙여 넣으세요.');
  }),
  mirrorFrom: () => {
    const o = target();
    if (!o) return toast('먼저 넣을 자리를 누르세요');
    picker('mirror', { o });
  },
  detach: () => {
    const o = target();
    if (!o || !o.raw.m) return toast('미러 항목이 아닙니다');
    run(() => {
      const i = N[o.pid].c.indexOf(o.raw.id),
        id = clone(o.r.id, o.pid);
      take(o.raw.id);
      delete N[o.raw.id];
      give(id, o.pid, i);
      return { k: o.pk + '/' + id };
    });
    toast('따로 떼어 냈습니다');
  },
  clean: () => {
    const o = target();
    if (o) cutLinks(o, !quiet);
  },
  copyLink: many(os => {
    const h = os.map(o => `[[${name(o.r)}]]`).join('\n');
    linkClip = { t: h, id: os[0].r.id, n: name(os[0].r) };
    navigator.clipboard?.writeText(h).catch(() => 0);
    toast('링크를 복사했습니다');
  }),
  move: many((os, s) => picker('move', { os, s })),
  indent: many((os, s) =>
    act(os, s, () => {
      if (os.some(o => o.loose)) return; // 노트에 없는 화면에서 형제가 아닌 노드끼리 나란히 놓인 줄
      const o0 = os[0],
        b = sibs(o0),
        p = b[b.indexOf(o0) - 1];
      if (!p || os.some(o => above(o.raw.id, p.r.id))) return;
      if (p.raw.x) delete ed(p.raw.id).x;
      let k;
      for (const o of os) {
        if (o.pk !== o0.pk) continue;
        take(o.raw.id);
        give(o.raw.id, p.r.id, -1);
        keep.add(o.raw.id);
        k = p.k + '/' + o.raw.id;
      }
      if (Q) openS.set(p.k, 'all');
      const c = ctx();
      return { k, part: c?.part, s: c?.s, e: c?.e };
    }),
  ),
  outdent: many((os, s) =>
    act(os, s, () => {
      if (os.some(o => o.loose)) return; // 노트에 없는 화면에서 형제가 아닌 노드끼리 나란히 놓인 줄
      const p = rows.find(x => x.k === os[0].pk);
      if (!p || p.virt || p.loose) return;
      let i = N[p.pid].c.indexOf(p.raw.id) + 1,
        k;
      for (const o of os) {
        if (o.pk !== p.k || above(o.raw.id, p.pid)) continue;
        take(o.raw.id);
        give(o.raw.id, p.pid, i++);
        keep.add(o.raw.id);
        k = p.pk + '/' + o.raw.id;
      }
      const c = ctx();
      return { k, part: c?.part, s: c?.s, e: c?.e };
    }),
  ),
  up: many((os, s) =>
    act(os, s, () => {
      if (os.some(o => o.loose)) return; // 노트에 없는 화면에서 형제가 아닌 노드끼리 나란히 놓인 줄
      const b = sibs(os[0]),
        x = b[b.indexOf(os[0]) - 1];
      if (!x) return;
      const c = ed(x.pid).c;
      c.splice(c.indexOf(x.raw.id), 1);
      c.splice(c.indexOf(os.filter(o => o.pk === x.pk).pop().raw.id) + 1, 0, x.raw.id);
    }),
  ),
  down: many((os, s) =>
    act(os, s, () => {
      if (os.some(o => o.loose)) return; // 노트에 없는 화면에서 형제가 아닌 노드끼리 나란히 놓인 줄
      const l = os.filter(o => o.pk === os[0].pk).pop(),
        b = sibs(l),
        x = b[b.indexOf(l) + 1];
      if (!x) return;
      const c = ed(x.pid).c;
      c.splice(c.indexOf(x.raw.id), 1);
      c.splice(c.indexOf(os[0].raw.id), 0, x.raw.id);
    }),
  ),
  open: () => (!sel && target()?.k === '@' ? stepOpen(true) : many((os, s) => fold(os, s, 0))()),
  shut: () => (!sel && target()?.k === '@' ? stepOpen(false) : many((os, s) => fold(os, s, 1))()),
  toggle: many((os, s) => fold(os, s, os[0].open ? 1 : 0)),
  openAll: () =>
    page
      ? page.fold?.(true)
      : run(() => {
          const g = id => {
            for (const c of N[id].c) {
              if (N[c].x) delete ed(c).x;
              g(c);
            }
          };
          g(zoom);
        }),
  shutAll: () =>
    page
      ? page.fold?.(false)
      : run(() => {
          for (const c of N[zoom].c) if (real(c)?.c.length) ed(c).x = 1;
          return null;
        }),
  bold: () => style('b', 1),
  italic: () => style('i', 1),
  under: () => style('u', 1),
  strike: () => style('s', 1),
  code: () => style('k', 1),
  hl: () => {
    const c = ctx();
    if (sel || (c && c.part === 't' && c.e > c.s)) style(lastK(), last[lastK()]);
  },
  copy: many(os => {
    navigator.clipboard?.writeText(setClip(os, false)).catch(() => 0);
    toast('복사했습니다. 넣을 곳에 붙여 넣으세요.');
  }),
  link: () => {
    const c = ctx() || (selC && { ...selC, o: elOf(selC.k)?.$o });
    if (c && c.o && c.e > c.s) linkSel(c);
    else {
      const o = target();
      if (o) picker('link', { o, s: c?.s ?? 1e9 });
    }
  },
  h1: type('h1'),
  h2: type('h2'),
  h3: type('h3'),
  para: type('para'),
  codeb: type('code'),
  quote: type('quote'),
  bullet: type(''),
  todo: type('todo'),
  num: type('num'),
  hideDone: () => {
    hide = !hide;
    keep.clear();
    save();
    render(where());
    toast(hide ? '완료한 항목을 숨겼습니다' : '완료한 항목을 보입니다');
  },
  star: () => {
    if (zoom === 'root') return toast('항목을 확대한 뒤 즐겨찾기에 넣으세요');
    star.includes(zoom) ? (star = star.filter(i => i !== zoom)) : star.push(zoom);
    save();
    render(null);
    toast(star.includes(zoom) ? '즐겨찾기에 넣었습니다' : '즐겨찾기에서 뺐습니다');
  },
  sidebar: () => {
    document.body.classList.toggle('side');
    side();
    fitCrumb();
  },
  keys: () => keysPanel(),
  palette: () => picker('cmd', { f: where() }),
  font: () => fontPanel(),
  settings: () => settings(),
  save: () => flush().then(() => storeOK && toast('이 브라우저에 저장했습니다')),
  undo: () => swap(undoS, redoS, true),
  redo: () => swap(redoS, undoS, false),
  selAll: () => {
    const o = target();
    if (o && o.k !== '@') {
      const s = sibs(o);
      setSel(s[0].k, s[s.length - 1].k);
    }
  },
  sort: () => {
    const o = target();
    if (o)
      run(() => {
        const n = ed(o.r.id);
        n.c.sort((a, b) => name(real(a)).localeCompare(name(real(b)), 'ko', { numeric: true }));
      });
  },
};
// 접기 상태 바꾸기(화살표 누르기와 같이 되돌리기에는 안 남긴다)
const setX = (id, x) => {
  if (!!N[id].x === !!x) return;
  mark(id, cp(N[id]));
  if (x) N[id].x = 1;
  else delete N[id].x;
};
const kidsOf = id => (real(id)?.c || []).filter(c => real(c) && !(hide && real(c).d && !keep.has(c)));
// 많이 펼칠 때는 먼저 묻는다
const OPEN_MAX = 2000;
const askOpen = (n, yes) => {
  if (n <= OPEN_MAX) return yes();
  panel(
    `노드 ${n.toLocaleString()}개를 펼칠까요?`,
    '<div id="ex"><p>한꺼번에 많이 펼치면 화면이 잠시 멈출 수 있습니다.</p><div id="lkB"><button class="pill" id="opN">취소</button><button class="pill on" id="opY">펼치기</button></div></div>',
  );
  $('opN').onclick = () => $('panel').close();
  $('opY').onclick = () => {
    $('panel').close();
    yes();
  };
  $('opN').focus();
};
// 더블 클릭: 그 노드와 하위를 모두 펼치거나 모두 접는다
const deep = id => {
  const out = [],
    seen = new Set([real(id)?.id]),
    g = p => {
      for (const c of kidsOf(p)) {
        const r = real(c);
        if (!r.c.length || seen.has(r.id)) continue;
        seen.add(r.id);
        out.push(c);
        g(c);
      }
    };
  g(id);
  return out;
};
const countUnder = id => {
  let n = 0;
  const seen = new Set([real(id)?.id]),
    g = p => {
      for (const c of kidsOf(p)) {
        n++;
        const r = real(c);
        if (r.c.length && !seen.has(r.id)) {
          seen.add(r.id);
          g(c);
        }
      }
    };
  g(id);
  return n;
};
const foldAll = (o, wasOpen) => {
  const id = o.raw.id,
    d = deep(id),
    full = wasOpen && d.every(c => !N[c].x);
  const f = ctx() ? where() : null;
  if (full) {
    for (const c of d) setX(c, 1);
    setX(id, 1);
    save();
    return render(f);
  }
  askOpen(countUnder(id), () => {
    for (const c of d) setX(c, 0);
    setX(id, 0);
    save();
    render(f);
  });
};
// 확대한 제목에서 ⌘↓/⌘↑: 한 단계씩 펼치고 접는다
const levels = () => {
  const L = [],
    seen = new Set([zoom]),
    g = (p, d) => {
      for (const c of kidsOf(p)) {
        const r = real(c);
        if (!r.c.length || seen.has(r.id)) continue;
        seen.add(r.id);
        (L[d] ||= []).push(c);
        if (!N[c].x) g(c, d + 1);
      }
    };
  g(zoom, 0);
  return L;
};
const stepOpen = dn => {
  if (page || Q) return;
  const L = levels();
  if (dn) {
    const d = L.findIndex(l => l.some(c => N[c].x));
    if (d < 0) return;
    const to = L[d].filter(c => N[c].x),
      next = to.flatMap(c => kidsOf(c).filter(k => real(k).c.length));
    const n = to.reduce((a, c) => a + kidsOf(c).length, 0);
    askOpen(n, () => {
      for (const c of to) setX(c, 0);
      for (const c of next) setX(c, 1); // 한 단계만 보이도록 그 아래는 접어 둔다
      save();
      render({ k: '@' });
    });
  } else {
    for (let d = L.length - 1; d >= 0; d--) {
      const on = L[d].filter(c => !N[c].x);
      if (!on.length) continue;
      for (const c of on) setX(c, 1);
      save();
      return render({ k: '@' });
    }
  }
};
const fold = (os, s, x) => {
  if (Q) {
    for (const o of os) openS.set(o.k, x ? 'shut' : 'all');
    return render(where());
  }
  for (const o of os)
    if (o.has) {
      mark(o.raw.id, cp(o.raw));
      if (x) N[o.raw.id].x = 1;
      else delete N[o.raw.id].x;
    }
  save();
  const c = ctx();
  render(s ? null : c ? where() : null);
};
let linkClip = null;
const linkSel = c => picker('link', { o: c.o, s: c.s, e: c.e, label: 1 });
// [명령, 이름, Mac, Windows]  M=⌘ K=Ctrl O=⌥/Alt S=⇧
const CMDS = {
  '이동과 검색': [
    ['jump', '전체에서 찾아가기', 'M-KeyK', 'K-KeyK'],
    ['search', '이 항목 안에서 검색, 끝내기', '-Escape', '-Escape'],
    ['dateQ', '날짜 검색'],
    ['zoomIn', '확대', 'M-Period', 'O-Period'],
    ['zoomOut', '한 단계 나가기', 'M-Comma', 'O-Comma'],
    ['home', '홈으로', 'M-Quote', 'K-Quote'],
    ['today', '오늘 날짜로', 'K-KeyT', 'O-KeyT'],
    ['prevPage', '이전 형제 페이지', 'MS-Digit9', 'OS-Digit9'],
    ['nextPage', '다음 형제 페이지', 'MS-Digit0', 'OS-Digit0'],
    ['prevSib', '이전 형제 항목', 'MO-ArrowUp', 'KO-ArrowUp'],
    ['nextSib', '다음 형제 항목', 'MO-ArrowDown', 'KO-ArrowDown'],
  ],
  '항목 편집': [
    ['note', '메모', 'S-Enter', 'S-Enter'],
    ['date', '날짜 넣기', '!!', '!!'],
    ['done', '완료', 'M-Enter', 'K-Enter'],
    ['indent', '들여쓰기', '-Tab', '-Tab'],
    ['outdent', '내어쓰기', 'S-Tab', 'S-Tab'],
    ['up', '위로 옮기기', 'MS-ArrowUp', 'OS-ArrowUp'],
    ['down', '아래로 옮기기', 'MS-ArrowDown', 'OS-ArrowDown'],
    ['move', '이동', 'MK-KeyM', 'KO-KeyM'],
    ['dup', '복제', 'MS-KeyD', 'OS-KeyD'],
    ['del', '삭제', 'MS-Backspace', 'KS-Backspace'],
    ['open', '펼치기', 'M-ArrowDown', 'K-ArrowDown'],
    ['shut', '접기', 'M-ArrowUp', 'K-ArrowUp'],
    ['toggle', '펼치기와 접기', 'K-Space', 'K-Space'],
  ],
  '미러와 링크': [
    ['mirror', '미러 복사', 'MS-KeyM', 'OS-KeyM'],
    ['mirrorFrom', '미러 넣기', '((', '(('],
    ['detach', '미러 분리'],
    ['clean', '연결 끊기'],
    ['link', '링크 넣기', '[[', '[['],
    ['copyLink', '링크 복사', 'MS-KeyL', 'OS-KeyL'],
  ],
  '글자 모양': [
    ['bold', '굵게', 'M-KeyB', 'K-KeyB'],
    ['italic', '기울임', 'M-KeyI', 'K-KeyI'],
    ['under', '밑줄', 'M-KeyU', 'K-KeyU'],
    ['strike', '취소선', 'MS-KeyX', 'KS-KeyX'],
    ['code', '인라인 코드', 'MS-KeyC', 'KS-KeyC'],
    ['hl', '최근에 쓴 색', 'MS-KeyH', 'KS-KeyH'],
  ],
  형식: [
    ['h1', 'H1', 'MO-Digit1', 'KO-Digit1'],
    ['h2', 'H2', 'MO-Digit2', 'KO-Digit2'],
    ['h3', 'H3', 'MO-Digit3', 'KO-Digit3'],
    ['para', '문단', 'MO-Digit4', 'KO-Digit4'],
    ['codeb', '코드', 'MO-Digit6', 'KO-Digit6'],
    ['quote', '인용', 'MO-Digit7', 'KO-Digit7'],
    ['bullet', '불릿', 'MO-Digit8', 'KO-Digit8'],
    ['todo', 'To-Do', 'MO-Digit9', 'KO-Digit9'],
    ['num', '번호', 'MO-Digit0', 'KO-Digit0'],
  ],
  '보기와 그 밖': [
    ['hideDone', '완료 항목 숨기기', 'M-KeyO', 'K-KeyO'],
    ['star', '즐겨찾기', 'MS-Digit8', 'KS-Digit8'],
    ['sidebar', '왼쪽 목록', 'K-KeyL', 'O-KeyL'],
    ['keys', '단축키 보기', 'M-Slash', 'K-Slash'],
    ['palette', '명령 찾기', 'O-KeyW', 'O-KeyW'],
    ['settings', '설정'],
    ['font', '폰트'],
    ['save', '저장', 'M-KeyS', 'K-KeyS'],
    ['undo', '되돌리기', 'M-KeyZ', 'K-KeyZ'],
    ['redo', '다시 실행', 'MS-KeyZ', 'KS-KeyZ'],
    ['openAll', '모두 펼치기'],
    ['shutAll', '모두 접기'],
    ['sort', '하위 노드 정렬'],
  ],
};
const ALIAS = {
  h1: '제목 1',
  h2: '제목 2',
  h3: '제목 3',
  todo: '할 일 할일 체크',
  bullet: '글머리 보통',
  quote: 'quote',
  codeb: 'code 코드 블록',
  num: '번호 목록',
  sort: '가나다순',
  detach: '떼어 내기',
  mirrorFrom: '가져오기',
};
// 프리셋은 CMDS(워크플로위 기본), 바꾼 것만 keymap에 기기 종류별로 둔다
const KEYS = {},
  ALLC = Object.values(CMDS).flat(),
  LOCK = ['search', 'note', 'indent', 'outdent', 'mirrorFrom', 'link', 'date'];
const preset = id => ALLC.find(c => c[0] === id)?.[mac ? 2 : 3] || '',
  mine = () => keymap[mac ? 'm' : 'w'],
  keyOf = id => mine()[id] ?? preset(id);
const buildKeys = () => {
  for (const k in KEYS) delete KEYS[k];
  KEYS[mac ? 'M-KeyY' : 'K-KeyY'] = 'redo';
  for (const c of ALLC) {
    const k = keyOf(c[0]);
    if (k.length > 2) KEYS[k] = c[0];
  }
};
const nice = s => {
  if (!s) return '';
  if (s.length === 2 && !s.includes('-')) return s;
  const [m, k] = s.split(/-(.+)/),
    K =
      {
        Period: '.',
        Comma: ',',
        Quote: "'",
        Slash: '/',
        ArrowUp: '↑',
        ArrowDown: '↓',
        Escape: 'Esc',
        Space: 'Space',
        Backspace: 'Backspace',
        Equal: '=',
        Minus: '-',
        BracketLeft: '[',
        BracketRight: ']',
        Backslash: '\\',
        Semicolon: ';',
        Backquote: '`',
        ArrowLeft: '←',
        ArrowRight: '→',
      }[k] || k.replace(/Key|Digit/, '');
  const M = mac ? { M: '⌘', K: '⌃', O: '⌥', S: '⇧' } : { K: 'Ctrl+', O: 'Alt+', S: 'Shift+' };
  return [...m].map(x => M[x]).join('') + K;
};
