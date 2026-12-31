/* 링크 찾기, 지울 때 링크 풀기 */
const LK = /data-n="([^"]*)"/g,
  linksIn = t => (t.includes('data-n="') ? [...t.matchAll(LK)].map(m => m[1]) : []);
// ids를 지우면 실제로 사라질 노드들 (밖에 미러가 있으면 원본이 그리로 옮겨 가 남는다)
const goneBy = ids => {
  const all = new Set(),
    sub = i => {
      if (N[i] && !all.has(i)) {
        all.add(i);
        N[i].c.forEach(sub);
      }
    };
  ids.forEach(sub);
  const stay = new Set();
  for (const i in N) if (N[i].m && !all.has(i)) stay.add(N[i].m);
  const out = new Set(),
    go = i => {
      if (!N[i] || stay.has(i)) return;
      out.add(i);
      N[i].c.forEach(go);
    };
  ids.forEach(go);
  return out;
};
const unlink = (i, bad) =>
  ser(
    runsOf(N[i].t).map(q => {
      if (!q.m.a || q.m.a[0] !== '#' || !bad(q.m.a.slice(1))) return q;
      const m = { ...q.m };
      delete m.a;
      return { t: q.t, m };
    }),
  );
const delNodes = (ids, fin, said) => {
  const gone = goneBy(ids),
    at = [];
  for (const i in N) if (!gone.has(i) && linksIn(N[i].t).some(x => gone.has(x))) at.push(i);
  const hush = quiet,
    f = where();
  const go = () => {
    sel = null;
    picking = false;
    quiet = hush;
    run(() => {
      ids.forEach(i => N[i] && kill(i));
      for (const i in N) if (linksIn(N[i].t).some(x => !N[x])) ed(i).t = unlink(i, x => !N[x]);
      return fin();
    });
    quiet = false;
    if (said)
      toast(
        at.length
          ? `지우고 링크 ${at.length}곳을 풀었습니다. 되돌리기로 살릴 수 있습니다.`
          : '지웠습니다. 되돌리기로 살릴 수 있습니다.',
        3500,
      );
  };
  const many = gone.size >= 100,
    cnt = gone.size.toLocaleString();
  if (!at.length && !many) return go();
  panel(
    many ? `노드 ${cnt}개를 지울까요?` : '링크된 노드를 지울까요?',
    '<div id="ex"><p id="lkT"></p><ul id="lkL"></ul><div id="lkB"><button class="pill" id="lkN">취소</button><button class="pill on" id="lkY">지우고 링크 풀기</button></div></div>',
  );
  $('lkT').textContent =
    (many ? `하위 노드까지 모두 ${cnt}개가 지워집니다.` : '') +
    (!at.length
      ? ''
      : (many ? ' ' : '') +
        `이 노드로 걸린 링크가 ${at.length}곳에 있습니다. 지우면 아래 노드 안의 링크도 함께 없어집니다. 글자는 그대로 남습니다.`);
  $('lkY').textContent = at.length ? '지우고 링크 풀기' : `${cnt}개 지우기`;
  $('lkL').hidden = !at.length;
  $('lkL').replaceChildren(
    ...at.slice(0, 6).map(i => {
      const e = document.createElement('li'),
        m = document.createElement('small');
      e.textContent = name(N[i]);
      m.textContent = path(i);
      if (m.textContent) e.append(m);
      return e;
    }),
  );
  if (at.length > 6) {
    const e = document.createElement('li');
    e.textContent = `그 밖에 ${at.length - 6}곳`;
    $('lkL').append(e);
  }
  $('lkN').onclick = () => {
    $('panel').close();
    if (f && f.k && !hush && !sel) focus(f);
  };
  $('lkY').onclick = () => {
    $('panel').close();
    if (many) DV?.okDel(gone.size);
    go();
  };
  $(many ? 'lkN' : 'lkY').focus();
};
// 연결 끊기: 이 노드 하나의 링크를 풀고, 미러면 따로 된 노드로 바꾼다. 글자, 색, 형식은 그대로. 원본에서는 링크만 푼다
const cutLinks = (o, f = null) => {
  const mir = !!o.raw.m,
    ln = runsOf(o.r.t).some(q => q.m.a);
  if (!mir && !ln) return toast('이 노드에는 끊을 링크나 미러가 없습니다');
  run(() => {
    let id = o.r.id;
    if (mir) {
      const i = N[o.pid].c.indexOf(o.raw.id);
      id = clone(o.r.id, o.pid);
      if (o.raw.x) N[id].x = 1;
      else delete N[id].x;
      take(o.raw.id);
      delete N[o.raw.id];
      give(id, o.pid, i);
      keep.add(id);
    }
    if (ln)
      ed(id).t = ser(
        runsOf(N[id].t).map(q => {
          const m = { ...q.m };
          delete m.a;
          return { t: q.t, m };
        }),
      );
    return f && { k: o.k === '@' ? '@' : o.pk + '/' + id };
  });
  toast(mir && ln ? '링크와 미러 연결을 끊었습니다' : mir ? '미러 연결을 끊었습니다' : '링크를 풀었습니다');
};
const load = (d, all, pid) => {
  const n = put({ ...d, id: uid(), p: pid, c: [] });
  n.c = d.c.map(i => load(all.get(i), all, n.id));
  return n.id;
};
