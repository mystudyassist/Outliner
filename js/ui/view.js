/* 노드 그리기 */
const walk = (rid, k, d, seen, out, full) => {
  let num = 0;
  for (const id of N[rid].c) {
    const raw = N[id],
      r = real(id);
    if (!r) continue;
    if (hide && r.d && !keep.has(id)) continue;
    num = r.y === 'num' ? num + 1 : 0;
    const key = k + '/' + id,
      o = { k: key, pk: k, pid: rid, raw, r, d, has: r.c.length > 0, open: false, num },
      loop = seen.includes(r.id);
    if (Q && !full) {
      const sub = [];
      if (!raw.m && !loop) walk(r.id, key, d + 1, [...seen, r.id], sub);
      const hit = Q.test(r, raw) || keep.has(id);
      if (hit) hits++;
      if (!hit && !sub.length) continue;
      const st = openS.get(key);
      if (st === 'all' && !loop) {
        o.open = o.has;
        out.push(o);
        walk(r.id, key, d + 1, [...seen, r.id], out, true);
      } else if (st === 'shut' || !sub.length) out.push(o);
      else {
        o.open = true;
        o.part =
          sub.filter(x => x.pk === key).length <
          r.c.filter(i => {
            const z = real(i);
            return z && !(hide && z.d);
          }).length;
        out.push(o);
        for (const s of sub) out.push(s);
      }
    } else {
      o.open = o.has && !loop && (full && openS.has(key) ? openS.get(key) === 'all' : !raw.x);
      out.push(o);
      if (o.open) walk(r.id, key, d + 1, [...seen, r.id], out, full);
    }
  }
  return out;
};
let hits = 0;
const proto = document.createElement('div');
proto.className = 'row';
proto.innerHTML = `<button class="dots" tabindex="-1" title="메뉴"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/></svg></button><button class="tog" tabindex="-1" title="접기와 펼치기"><svg viewBox="0 0 24 24"><path d="m8 4 9 8-9 8z" fill="currentColor"/></svg></button><button class="dot" tabindex="-1" title="눌러서 확대, 끌어서 옮기기"><i></i></button><button class="chk" tabindex="-1" title="완료"></button><div class="b"><div class="t" contenteditable="true" role="textbox" aria-label="항목" autocapitalize="off" spellcheck="false"></div><div class="n" contenteditable="plaintext-only" role="textbox" aria-label="메모" spellcheck="false"></div></div>`;
const make = () => {
  const e = proto.cloneNode(true);
  e.$t = e.querySelector('.t');
  e.$n = e.querySelector('.n');
  e.$i = e.querySelector('i');
  e.$g = e.querySelector('.tog');
  return e;
};
const paint = (e, o) => {
  e.$o = o;
  e.dataset.k = o.k;
  const r = o.r;
  e.className =
    'row' +
    DECOR.map(f => safe(() => f(e, o)) || '').join('') +
    (o.has && !o.open ? ' shut' : '') +
    (o.part ? ' part' : '') +
    (o.raw.m || mirrored().has(r.id) ? ' mir' : '') +
    (r.d ? ' done' : '') +
    ({ todo: ' todo', h1: ' ty1', h2: ' ty2', h3: ' ty3', quote: ' quote', code: ' codeb', num: ' num', para: ' para' }[r.y] ||
      '') +
    (sel && sel.has(o.k) ? ' on' : '') +
    (o.k === '@' ? ' cue' : '');
  e.style.setProperty('--d', o.d);
  e.$g.classList.toggle('has', o.has);
  e.$g.setAttribute('aria-expanded', !!o.open);
  if (o.num) e.$i.dataset.i = o.num;
  if (e.$h !== r.t) {
    e.$t.innerHTML = r.t;
    e.$h = r.t;
  }
  if (e.$m !== r.n) {
    e.$n.textContent = r.n;
    e.$m = r.n;
  }
  e.$n.classList.toggle('no', !r.n && document.activeElement !== e.$n && !e.$keep);
};
// 위치가 길면 가운데를 …로 접는다. 누르면 모두 보인다
const fitCrumb = () => {
  const c = $('crumb'),
    l = [...c.querySelectorAll('a')];
  c.querySelector('button')?.remove();
  for (const a of l) a.hidden = false;
  const over = () => c.scrollWidth > c.clientWidth + 1;
  if (l.length > 2 && over()) {
    const b = document.createElement('button');
    b.textContent = '…';
    b.title = '가운데 위치 보기';
    b.onclick = () => {
      b.remove();
      for (const a of l) a.hidden = false;
      c.scrollLeft = 1e5;
    };
    l[0].after(b);
    for (let i = 1; i < l.length - 1 && over(); i++) l[i].hidden = true;
  }
  c.scrollLeft = 1e5;
};
addEventListener('resize', () => fitCrumb());
const render = f => {
  shutSw();
  mirCache = null;
  if (!N[zoom] || N[zoom].m) zoom = 'root';
  if (page) zoom = 'root';
  hits = 0;
  document.body.classList.toggle('pg', !!page);
  rows = page
    ? safe(() => page.rows()) || []
    : [...(zoom === 'root' && !Q ? TOPS.flatMap(f => safe(f) || []) : []), ...walk(zoom, '', 0, [zoom], [])];
  // 초점 항목이 자리를 옮기면 같은 요소를 그대로 써서 키보드와 한글 조합이 끊기지 않게 한다
  const act = document.activeElement?.closest?.('.row');
  if (
    f &&
    f.k &&
    act &&
    act.$o &&
    act.dataset.k !== f.k &&
    f.k !== '@' &&
    act.dataset.k !== '@' &&
    f.k.split('/').pop() === act.$o.raw.id
  ) {
    els.delete(act.dataset.k);
    const old = els.get(f.k);
    if (old) old.remove();
    els.set(f.k, act);
  }
  if (f && f.k) {
    const i = rows.findIndex(o => o.k === f.k);
    if (i >= limit) limit = i + 100;
  }
  const show = rows.slice(0, limit),
    want = new Set(show.map(o => o.k));
  const gone = [...els].filter(([k]) => !want.has(k));
  if (gone.length > 200 && window.CSS && CSS.highlights) for (const h of CSS.highlights.values()) h.clear();
  for (const [k, e] of gone) {
    els.delete(k);
    e.remove();
  }
  const keepEl = act && list.contains(act) ? act : null;
  let cur = list.firstChild;
  for (const o of show) {
    let e = els.get(o.k);
    if (!e) els.set(o.k, (e = make()));
    paint(e, o);
    if (e === keepEl) {
      while (cur && cur !== e) {
        const x = cur.nextSibling;
        cur.remove();
        cur = x;
      }
    }
    if (cur === e) cur = cur.nextSibling;
    else if (cur) list.insertBefore(e, cur);
    else list.appendChild(e);
  }
  while (cur) {
    const x = cur.nextSibling;
    cur.remove();
    cur = x;
  }
  // 제목
  let h = head.firstChild;
  if (zoom === 'root' || page) {
    if (h) h.remove();
  } else {
    if (!h) {
      h = make();
      head.append(h);
    }
    const z = N[zoom];
    paint(h, { k: '@', pk: null, pid: z.p, raw: z, r: z, d: 0, has: z.c.length > 0, open: true, num: 0 });
  }
  // 위치, 검색 안내
  const up = [];
  for (let n = N[zoom]; n; n = N[n.p]) up.unshift(['#' + (n.id === 'root' ? 'home' : n.id), name(n)]);
  if (page) up.push(...page.crumb);
  const c = $('crumb');
  const sig = up.join();
  if (c.$s !== sig) {
    c.$s = sig;
    c.replaceChildren(
      ...up.map(([h, t]) => {
        const a = document.createElement('a');
        a.href = h;
        a.textContent = t;
        return a;
      }),
    );
    fitCrumb();
    document.title = page
      ? page.title
      : zoom === 'root'
        ? '내 아웃라이너'
        : name(N[zoom]) + (N[zoom].p === 'root' ? '' : ' · ' + name(N[N[zoom].p]));
  }
  $('q').placeholder = zoom === 'root' ? '전체에서 검색' : '이 항목 안에서 검색';
  shownQ = Q ? q : '';
  $('info').hidden = !Q && !back;
  if (!Q && back) {
    $('info').innerHTML = '<button data-back></button>';
    $('info').firstChild.textContent = `← ‘${back.q}’ 검색 결과로`;
  }
  if (!Q && !back && innerWidth <= 700 && document.body.classList.contains('finding')) {
    $('info').hidden = false;
    $('info').innerHTML = '<button data-clear>검색 끝내기</button>';
  }
  if (Q) {
    $('info').innerHTML =
      `<span></span>${zoom === 'root' ? '' : ' <button data-all>전체에서 찾기</button>'} <button data-clear>검색 끝내기</button>`;
    $('info').firstChild.textContent = hits ? `${hits}개를 찾았습니다.` : '찾은 항목이 없습니다.';
  }
  $('starB').firstChild.style.fill = star.includes(zoom) ? 'currentColor' : 'none';
  $('starB').style.color = star.includes(zoom) ? 'var(--acc)' : '';
  $('starB').style.display = zoom === 'root' ? 'none' : '';
  $('add').hidden = !!page && !page.add;
  chips();
  if (f && f.k && !quiet) focus(f);
  marks();
  bar();
  side();
  backs();
  for (const f of RENDERS) safe(f);
};
const backs = () => {
  const b = $('back');
  if (zoom === 'root' || Q || page) {
    b.hidden = true;
    return;
  }
  const l = [],
    m = [];
  for (const i in N) {
    if (N[i].m === zoom) m.push(N[N[i].p]);
    else if (N[i].t.includes(`data-n="${zoom}"`)) l.push(N[i]);
  }
  b.hidden = !l.length && !m.length;
  b.replaceChildren();
  for (const [t, a] of [
    ['이 항목을 링크한 곳', l],
    ['미러가 있는 곳', m],
  ])
    if (a.length) {
      const h = document.createElement('h2');
      h.textContent = t;
      b.append(
        h,
        ...a.map(n => {
          const e = document.createElement('a');
          e.href = '#' + (n.id === 'root' ? 'home' : n.id);
          e.textContent = name(n);
          const s = document.createElement('small');
          s.textContent = path(n.id);
          if (s.textContent) e.append(s);
          return e;
        }),
      );
    }
};
const sOpen = new Set();
const side = () => {
  if (!document.body.classList.contains('side')) return;
  const s = $('side'),
    y = s.scrollTop;
  s.replaceChildren();
  const H = t => {
    const h = document.createElement('h2');
    h.textContent = t;
    s.append(h);
  };
  let here = zoom;
  for (let i = N[zoom].p; i && i !== 'root'; i = N[i].p) if (!sOpen.has(i)) here = i; // 접힌 곳 안에 있으면 보이는 가장 가까운 윗노드
  const line = (n, d, tree) => {
    const e = document.createElement('div');
    e.style.setProperty('--d', d);
    const b = document.createElement('button'),
      a = document.createElement('a');
    if (tree && n.c.length) {
      b.textContent = sOpen.has(n.id) ? '▾' : '▸';
      b.title = '펼치기';
      b.onclick = () => {
        sOpen.has(n.id) ? sOpen.delete(n.id) : sOpen.add(n.id);
        side();
      };
    } else b.tabIndex = -1;
    a.href = '#' + (n.id === 'root' ? 'home' : n.id);
    a.textContent = name(n);
    if (n.id === (tree ? here : zoom)) a.setAttribute('aria-current', 'page');
    e.append(b, a);
    s.append(e);
  };
  H('즐겨찾기');
  const st = star.filter(i => N[i]);
  st.forEach(i => line(N[i], 0));
  if (!st.length) {
    const p = document.createElement('p');
    p.textContent = '항목을 확대한 뒤 별을 누르면 여기에 모입니다.';
    s.append(p);
  }
  H('전체 목록');
  line(N.root, 0);
  let n = 0;
  const go = (id, d) => {
    for (const c of N[id].c) {
      if (N[c].m || ++n > 600) continue;
      line(N[c], d, true);
      if (sOpen.has(c)) go(c, d + 1);
    }
  };
  go('root', 0);
  s.scrollTop = y;
};
