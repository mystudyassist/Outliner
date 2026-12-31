/* 가져오기: 마크다운, OPML */
const importTrees = files => {
  // files: [{name, tree}] 지금 보는 노드 맨 아래에 넣는다
  let first,
    total = 0;
  const made = [],
    ids = {},
    pid = zoom;
  const all = files.reduce((s, f) => s + Outline.count(f.tree), 0);
  if (all > MAXN)
    return toast(`${all.toLocaleString()}개는 너무 많아 넣지 않았습니다. 한 번에 10만 개까지 가져올 수 있습니다.`, 6000);
  run(() => {
    const add = (p, x, top) => {
      x.r.forEach(q => {
        q.t = tidy(q.t);
      });
      const n = put(mk(p, { t: ser(x.r), n: tidy(x.n || '') }));
      if (x.y) n.y = x.y;
      if (x.d) n.d = 1;
      if (x.id) ids[x.id] = n.id;
      made.push([n, x]);
      total++;
      n.c = x.c.map(c => add(n.id, c));
      if (n.c.length && all > 150 && !(top && files.length === 1)) n.x = 1;
      return n.id;
    };
    for (const f of files) {
      const tops = f.name && (f.tree.length > 1 || files.length > 1) ? [{ r: [{ t: f.name, m: {} }], c: f.tree }] : f.tree;
      for (const x of tops) {
        const i = add(pid, x, tops.length === 1);
        ed(pid).c.push(i);
        keep.add(i);
        first ||= i;
      }
    }
    let names = null;
    const byName = t => {
      if (!names) {
        names = new Map();
        for (const i in N)
          if (!N[i].m && i !== 'root') {
            const k = text(N[i]).p.trim();
            if (k && !names.has(k)) names.set(k, i);
          }
        for (const [n] of made) {
          const k = text(n).p.trim();
          if (k) names.set(k, n.id);
        }
      }
      return names.get(t.split('#')[0].trim());
    };
    for (const [n, x] of made) {
      const src = x.mir && (ids[x.mir] || (N[x.mir] && !N[x.mir].m && x.mir));
      if (src && src !== n.id && !n.c.length) {
        n.m = src;
        n.t = '';
        n.n = '';
        delete n.y;
        delete n.d;
        continue;
      }
      if (x.r.some(q => q.m.a && !/^http/.test(q.m.a)))
        n.t = ser(
          x.r.map(q => {
            const a = q.m.a;
            if (!a || /^http/.test(a)) return q;
            const m = { ...q.m };
            delete m.a;
            if (a.startsWith('[[')) {
              const to = byName(a.slice(2));
              return to ? { t: q.t, m: { ...m, a: '#' + to } } : { t: `[[${q.t}]]`, m };
            }
            const to = ids[a.slice(1)] || (N[a.slice(1)] && a.slice(1));
            return { t: q.t, m: to ? { ...m, a: '#' + to } : m };
          }),
        );
    }
    // 워크플로위 안쪽 링크: 링크 글과 똑같은 노드가 있으면 그 노드로 잇는다. 전에 가져온 노트의 링크도 다시 살핀다
    const WL = /^https:\/\/(www\.)?workflowy\.com\/#\//;
    for (const i in N)
      if (N[i].t.includes('workflowy.com/#/')) {
        byName('');
        let ch = false;
        const u = runsOf(N[i].t).map(q => {
          const to = WL.test(q.m.a || '') && names.get(q.t.trim());
          if (!to || to === i) return q;
          ch = true;
          return { t: q.t, m: { ...q.m, a: '#' + to } };
        });
        if (ch) ed(i).t = ser(u);
      }
    return null;
  });
  const i = rows.findIndex(o => o.raw.id === first);
  if (i >= 0) {
    if (i >= limit) {
      limit = i + 100;
      render(null);
    }
    els.get(rows[i].k)?.scrollIntoView({ block: 'center' });
  }
  toast(`${total.toLocaleString()}개 노드를 가져왔습니다. 되돌리기로 취소할 수 있습니다.`, 4000);
};
const importPanel = () => {
  if (Q) {
    q = '';
    $('q').value = '';
    search('');
  }
  panel(
    `가져오기: ${name(N[zoom])}`,
    `<div id="ex"><p>마크다운이나 OPML 파일을 고르세요. 여러 개도 됩니다. 지금 보고 있는 노드의 맨 아래에 들어갑니다.</p><div><label class="pill on" tabindex="0">파일 고르기<input id="imF" type="file" multiple${touch ? '' : ' accept=".md,.markdown,.txt,.opml,.xml"'} hidden></label></div><textarea id="imT" style="height:22vh" placeholder="또는 여기에 붙여 넣기" aria-label="가져올 내용"></textarea><div id="imL" role="status"></div><div><button class="pill" id="imGo" disabled>가져오기</button></div></div>`,
  );
  let got = [];
  const say = () => {
    const n = got.reduce((s, f) => s + (f.tree ? Outline.count(f.tree) : 0), 0);
    $('imL').replaceChildren(
      ...got.map(f => {
        const e = document.createElement('small');
        e.style.width = '100%';
        e.textContent = f.tree
          ? `${f.name || '붙여 넣은 글'}: ${Outline.count(f.tree).toLocaleString()}개 노드`
          : `${f.name || '붙여 넣은 글'}: ${f.err}`;
        if (!f.tree) e.style.color = 'var(--c1)';
        return e;
      }),
    );
    $('imGo').disabled = !n;
    $('imGo').classList.toggle('on', !!n);
    $('imGo').textContent = n ? `${n.toLocaleString()}개 노드 가져오기` : '가져오기';
  };
  const read = (nm, t) => {
    try {
      const tree = readOutline(t);
      return tree.length ? { name: nm, tree } : { name: nm, err: '내용이 없습니다' };
    } catch (e) {
      return {
        name: nm,
        err: e.message === 'html' ? 'HTML은 읽을 수 없습니다. OPML로 내보내 주세요' : '읽을 수 없는 파일입니다',
      };
    }
  };
  $('imF').onchange = async e => {
    const fs = [...e.target.files];
    $('imT').value = '';
    got = [];
    $('imL').textContent = '읽는 중…';
    fs.sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
    for (const f of fs) {
      let t;
      try {
        t = await f.text();
      } catch {
        got.push({ name: f.name, err: '파일을 열지 못했습니다' });
        continue;
      }
      got.push(read(f.name.normalize('NFC').replace(/\.[^.]+$/, ''), t));
    }
    say();
    e.target.value = '';
  };
  let tm;
  $('imT').oninput = e => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      got = e.target.value.trim() ? [read('', e.target.value)] : [];
      say();
    }, 200);
  };
  $('imGo').onclick = () => {
    const f = got.filter(x => x.tree);
    $('panel').close();
    importTrees(f);
  };
};

feature({
  id: 'import',
  name: '가져오기',
  commands: [{ id: 'import', name: '가져오기', group: '보기와 그 밖', after: 'palette', run: () => importPanel() }],
  settings: [{ id: 'import', name: '가져오기', value: () => 'OPML, 마크다운' }],
});
