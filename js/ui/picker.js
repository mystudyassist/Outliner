/* 찾아가기 창(⌘K)과 링크, 미러, 이동, 명령 고르기 */
let P = null;
// 찾아가기 단축어: keymap.go = { 단축어: 노드 }. keymap에 두면 드라이브와 백업에 함께 실리고 예전 버전도 그대로 지킨다
const goKey = s => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(),
  goOf = id => Object.keys(keymap.go || {}).find(k => keymap.go[k] === id) || '',
  goTo = k => {
    const id = Object.hasOwn(keymap.go || {}, k) && keymap.go[k];
    return id && N[id] && !N[id].m ? id : null;
  };
// 친 말(소문자)과 꼭 맞는 노드가 있으면 id를 돌려준다. 앞의 것이 먼저 나온다
const JUMPS = [k => goTo(k)];
const setGo = id => {
  P.sc = id;
  P.was = $('pi').value;
  $('pi').value = goOf(id);
  $('pi').placeholder = '단축어 (예: 마)';
  found();
  $('pi').focus();
  $('pi').select();
};
const endGo = ok => {
  const id = P.sc,
    k = goKey($('pi').value),
    old = goOf(id);
  P.sc = null;
  $('pi').placeholder = '찾아갈 항목이나 성구';
  if (ok && k !== old) {
    const g = { ...keymap.go };
    delete g[old];
    if (k) g[k] = id;
    keymap.go = g;
    save();
  }
  $('pi').value = (ok && k) || P.was;
  found();
  $('pi').focus();
};
const picker = (mode, o = {}) => {
  P = { mode, o, i: 0, f: o.f || where(), res: [] };
  $('pi').value = '';
  $('pi').placeholder = {
    jump: '찾아갈 항목이나 성구',
    link: '링크할 항목이나 주소',
    mirror: '미러로 가져올 항목',
    move: '어디로 옮길까요?',
    cmd: '명령 이름',
  }[mode];
  tabs();
  found();
  if (!$('pick').open) $('pick').showModal();
  $('pi').focus();
};
const tabs = () => {
  const t = $('pt');
  t.replaceChildren();
  if ((P.mode !== 'link' && P.mode !== 'mirror') || P.o.label) return;
  for (const [m, n] of [
    ['mirror', '미러'],
    ['link', '링크'],
  ]) {
    const b = document.createElement('button');
    b.className = 'pill' + (P.mode === m ? ' on' : '');
    b.textContent = n;
    b.onclick = () => {
      P.mode = m;
      tabs();
      found();
      $('pi').focus();
    };
    t.append(b);
  }
  if (!touch) {
    const s = document.createElement('small');
    s.textContent = 'Tab으로 전환';
    s.style.cssText = 'align-self:center;color:var(--dim)';
    t.append(s);
  }
};
const found = () => {
  const s = $('pi').value.trim(),
    res = [];
  if (P.sc) {
    const k = goKey(s),
      old = goOf(P.sc),
      at = goTo(k);
    res.push({
      t: name(N[P.sc]),
      sub: !k
        ? old
          ? 'Enter를 누르면 단축어를 없앱니다'
          : '단축어를 쓰고 Enter를 누르세요'
        : at && at !== P.sc
          ? `‘${name(N[at])}’의 단축어입니다. Enter를 누르면 이 노드로 바꿉니다`
          : 'Enter를 누르면 저장합니다',
      save: 1,
    });
  } else if (P.mode === 'cmd') {
    for (const g of Object.values(CMDS))
      for (const c of g)
        if (!s || (c[1] + ' ' + (ALIAS[c[0]] || '')).toLowerCase().includes(s.toLowerCase()))
          res.push({ t: c[1], key: nice(keyOf(c[0])), cmd: c[0] });
  } else {
    const Qx = query(s),
      bad = id => (P.mode === 'move' && P.o.os.some(o => above(o.raw.id, id))) || (P.mode === 'mirror' && above(id, P.o.o.pid));
    if (P.mode === 'move' && (!s || '홈'.includes(s))) res.push({ t: '홈', id: 'root' });
    if (P.mode === 'link' && /^https?:\/\/\S+$/.test(s)) res.push({ t: s, sub: '웹 주소로 링크', url: s });
    const low = s.toLowerCase(),
      src = s ? Object.keys(N) : [...star, ...N.root.c, zoom].filter((x, i, a) => a.indexOf(x) === i);
    const hit = [];
    for (const id of src) {
      const n = N[id];
      if (!n || n.m || id === 'root' || (!n.t && !n.n) || (Qx && !Qx.test(n, n)) || bad(id)) continue;
      const p = text(n).p.toLowerCase();
      hit.push([p === low ? 0 : p.startsWith(low) ? 1 : p.includes(low) ? 2 : 3, p.length, n]);
      if (hit.length > 3000) break;
    }
    const top =
      P.mode === 'jump' && s ? JUMPS.map(f => safe(() => f(goKey(s)))).filter((x, i, a) => x && a.indexOf(x) === i) : [];
    for (const id of top) res.push({ t: name(N[id]), sub: path(id), id, go: goOf(id) || goKey(s) });
    if (s) hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    for (const h of hit.slice(0, 60)) if (!top.includes(h[2].id)) res.push({ t: name(h[2]), sub: path(h[2].id), id: h[2].id });
    if (P.mode === 'link' && s && !/^https?:/.test(s))
      res.push({ t: `“${s}” 새로 만들고 링크`, sub: '홈 맨 아래에 만듭니다', make: s });
  }
  P.res = res;
  P.i = 0;
  const l = $('pl');
  l.replaceChildren(
    ...res.map((r, i) => {
      const b = document.createElement('button'),
        a = document.createElement('span');
      b.tabIndex = -1;
      a.innerHTML = '<b></b>';
      {
        const w = $('pi').value.trim().toLowerCase(),
          at = w ? r.t.toLowerCase().indexOf(w) : -1;
        a.firstChild.textContent = at > 50 ? '…' + r.t.slice(at - 20) : r.t;
      }
      if (r.sub) {
        const m = document.createElement('small');
        m.textContent = r.sub;
        a.append(m);
      }
      b.append(a);
      if (r.key) {
        const k = document.createElement('kbd');
        k.textContent = r.key;
        b.append(k);
      }
      if (P.mode === 'jump' && r.id && !P.sc) {
        const k = document.createElement('kbd'),
          g = r.go || goOf(r.id);
        k.className = 'go' + (g ? ' has' : '');
        k.textContent = g || '단축어';
        k.title = g ? '단축어 바꾸기' : '단축어 정하기';
        b.append(k);
      }
      if (!i) b.className = 'on';
      b.onclick = e => (e.target.closest('.go') ? setGo(r.id) : choose(i));
      return b;
    }),
  );
  if (!res.length) {
    const p = document.createElement('p');
    p.textContent = '맞는 항목이 없습니다.';
    l.append(p);
  }
  l.scrollTop = 0;
};
const choose = i => {
  const r = P.res[i];
  if (!r) return;
  if (P.sc) return endGo(true);
  const { mode, o, f } = P;
  P.picked = 1;
  $('pick').close();
  if (mode === 'cmd') {
    if (f) focus(f);
    return A[r.cmd]();
  }
  if (mode === 'jump') {
    if (q) {
      $('q').value = '';
      q = '';
      Q = null;
    }
    return go(r.id);
  }
  if (mode === 'move') {
    const ids = o.os.map(x => x.raw.id);
    sel = null;
    run(() => {
      for (const id of ids) {
        take(id);
        give(id, r.id, -1);
      }
      return null;
    });
    return toast(`‘${r.t}’ 아래로 옮겼습니다`);
  }
  if (mode === 'mirror') {
    const t = o.o;
    return run(() => {
      let k,
        runs = runsOf(t.r.t);
      if (o.trig) {
        runs = [...cut(runs, 0, o.trig - 2), ...cut(runs, o.trig)];
        setText(t, runs);
      }
      const top = t.k === '@',
        i = top ? 0 : N[t.pid].c.indexOf(t.raw.id),
        pid = top ? zoom : t.pid,
        empty = !top && !len(runs) && !t.has && !t.raw.m && !t.r.n;
      const id = mirrorOf(r.id, pid, top ? 0 : i + 1);
      keep.add(id);
      if (empty) kill(t.raw.id);
      return { k: (top ? '' : t.pk) + '/' + id };
    });
  }
  if (mode === 'link')
    run(() => {
      let a = r.url || '#' + r.id,
        nm = r.t;
      if (r.make) {
        const n = put(mk('root', { t: esc(r.make) }));
        give(n.id, 'root', -1);
        a = '#' + n.id;
        nm = r.make;
      }
      const runs = runsOf(o.o.r.t);
      if (o.label) {
        setText(o.o, [...cut(runs, 0, o.s), ...cut(runs, o.s, o.e).map(x => ({ t: x.t, m: { ...x.m, a } })), ...cut(runs, o.e)]);
        return { k: o.o.k, s: o.e };
      }
      const at = o.trig ? o.trig - 2 : Math.min(o.s, len(runs)),
        end = o.trig || at;
      setText(o.o, [...cut(runs, 0, at), { t: nm, m: { a } }, { t: ' ', m: {} }, ...cut(runs, end)]);
      return { k: o.o.k, s: at + nm.length + 1 };
    });
};
$('pi').addEventListener('input', found);
$('pick').addEventListener('close', () => {
  if (P && !P.picked && P.f && P.f.k) focus(P.f);
});
$('pick').addEventListener('cancel', e => {
  if (P?.sc) {
    e.preventDefault();
    endGo(false);
  }
});
$('pick').addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229) return;
  if (P.sc && e.key === 'Escape') {
    e.preventDefault();
    return endGo(false);
  }
  const mv = d => {
    e.preventDefault();
    const b = $('pl').querySelectorAll('button');
    if (!b.length) return;
    b[P.i]?.classList.remove('on');
    P.i = (P.i + d + b.length) % b.length;
    b[P.i].classList.add('on');
    b[P.i].scrollIntoView({ block: 'nearest' });
  };
  if (e.key === 'ArrowDown') mv(1);
  else if (e.key === 'ArrowUp') mv(-1);
  else if (e.key === 'Enter' && e.target === $('pi')) {
    e.preventDefault();
    choose(P.i);
  } else if (e.key === 'Tab' && $('pt').children.length) {
    e.preventDefault();
    P.mode = P.mode === 'link' ? 'mirror' : 'link';
    tabs();
    found();
  }
});
for (const d of ['pick', 'panel']) {
  $(d).addEventListener('click', e => {
    if (e.target === $(d) || e.target.closest('[data-close]')) $(d).close();
  });
}
