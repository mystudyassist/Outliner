/* 노드 메뉴와 전체 메뉴 */
const FMT = [
  ['bullet', '불릿', ''],
  ['todo', 'To-Do', 'todo'],
  ['num', '번호', 'num'],
  ['h1', 'H1', 'h1'],
  ['h2', 'H2', 'h2'],
  ['h3', 'H3', 'h3'],
  ['para', '문단', 'para'],
  ['quote', '인용', 'quote'],
  ['codeb', '코드', 'code'],
];
// 메뉴 줄: { id: 명령, name: 이름 또는 (항목) => 이름, when: 보일 때, items: 여러 줄을 만들 때 }. '-'는 구분선
const NODE_MENU = [
  { id: 'fmt', name: '형식' },
  { id: 'color', name: '색' },
  { id: 'done', name: o => (o.r.d ? '완료 취소' : '완료') },
  { id: 'note', name: '메모' },
  '-',
  { id: 'move', name: '이동' },
  { id: 'dup', name: '복제' },
  { id: 'sort', name: '하위 노드 정렬' },
  '-',
  { id: 'mirror', name: '미러 복사' },
  { id: 'detach', name: '미러 분리', when: o => o.raw.m },
  { id: 'copyLink', name: '링크 복사' },
  '-',
  {
    id: 'ref',
    items: o => {
      const l = refs(o.r)
        .filter((r, i, a) => a.findIndex(x => x.x === r.x) === i)
        .slice(0, 5);
      return l.length ? [...l.map(r => ['ref', `${r.x} 찾기`, r.x]), '-'] : [];
    },
  },
  { id: 'del', name: '삭제' },
];
const MAIN_MENU = [
  { id: 'jump', name: '찾아가기' },
  { id: 'today', name: '오늘' },
  '-',
  { id: 'undo', name: '되돌리기' },
  { id: 'redo', name: '다시 실행' },
  '-',
  { id: 'openAll', name: '모두 펼치기' },
  { id: 'shutAll', name: '모두 접기' },
  '-',
  { id: 'settings', name: '설정' },
];
const menu = o => {
  // 노드 메뉴(o) 또는 전체 메뉴. '-'는 구분선
  const was = !!ctx();
  if (o) lastF = { k: o.k };
  const it = (o ? NODE_MENU : MAIN_MENU).flatMap(x =>
    x === '-'
      ? [x]
      : x.items
        ? x.items(o)
        : !x.when || x.when(o)
          ? [[x.id, typeof x.name === 'function' ? x.name(o) : x.name]]
          : [],
  );
  panel(o ? name(o.r) : '메뉴', '<div id="mn"></div>');
  const l = $('pb').firstChild;
  const doIt = (c, x) => {
    $('panel').close();
    if (c === 'ref') {
      $('q').value = x;
      document.body.classList.add('finding');
      if (zoom === 'root') search(x);
      else {
        nextF = 'q';
        q = x;
        Q = query(x);
        location.hash = '#home';
      }
    } else if (c === 'color') showFmt(o, true);
    else {
      quiet = touch && !was && c !== 'note';
      if (o && !quiet && !['del', 'move', 'mirrorFrom', 'export'].includes(c)) focus({ k: o.k });
      A[c](o);
      quiet = false;
    } // 폰에서는 메뉴를 써도 키보드가 튀어나오지 않게
  };
  const row = (c, t, side, x) => {
    const b = document.createElement('button');
    b.dataset.m = c;
    b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I[{ mirror: 'mirrorFrom', copyLink: 'link', ref: 'jump' }[c] || c] || ''}"/></svg><span></span>`;
    b.lastChild.textContent = t;
    if (side) {
      const k = document.createElement('kbd');
      k.textContent = side;
      b.append(k);
    }
    b.onclick = () => doIt(c, x);
    return b;
  };
  for (const x of it) {
    if (x === '-') {
      l.append(document.createElement('hr'));
      continue;
    }
    const [c, t, v] = x;
    if (c === 'fmt') {
      const now = FMT.find(f => f[2] === (o.r.y || '')),
        b = row(c, t, now[1]),
        g = document.createElement('div');
      g.className = 'fm';
      g.hidden = true;
      b.setAttribute('aria-expanded', false);
      b.onclick = () => {
        g.hidden = !g.hidden;
        b.setAttribute('aria-expanded', !g.hidden);
        rePop($('panel'));
      };
      g.append(
        ...FMT.map(f => {
          const e = document.createElement('button');
          e.className = 'pill' + (f === now ? ' on' : '');
          e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I[f[0]]}"/></svg><span>${f[1]}</span>`;
          e.dataset.m = f[0];
          e.onclick = () => (f === now ? $('panel').close() : doIt(f[0]));
          return e;
        }),
      );
      l.append(b, g);
      continue;
    }
    const k = Object.values(CMDS)
      .flat()
      .find(y => y[0] === c);
    l.append(row(c, t, k && !touch && !(o && c === 'export') ? nice(keyOf(c)) : '', v));
  }
  const e = o && elOf(o.k);
  if (o?.k !== '@') e?.classList.add('mo');
  popAt($('panel'), (o ? e?.querySelector('.dots') || e : $('moreB'))?.getBoundingClientRect(), !o);
};
