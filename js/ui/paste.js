/* 복사와 붙여넣기 */
// 1만 줄이 넘으면 묻고, 10만 줄이 넘으면 넣지 않는다
const MAXN = 100000;
let okBig = null;
const tooBig = (txt, again) => {
  if (txt === okBig || txt.length < 10000) {
    okBig = null;
    return false;
  }
  let n = 1;
  for (let i = -1; (i = txt.indexOf('\n', i + 1)) >= 0;) n++;
  if (n <= 10000) return false;
  const no = n > MAXN,
    c = n.toLocaleString();
  panel(
    no ? '너무 큰 자료입니다' : `${c}줄을 붙여 넣을까요?`,
    `<div id="ex"><p id="lkT"></p><div id="lkB"><button class="pill" id="lkN">${no ? '닫기' : '취소'}</button>${no ? '' : '<button class="pill on" id="lkY">붙여 넣기</button>'}</div></div>`,
  );
  $('lkT').textContent = no
    ? `${c}줄은 한 번에 넣을 수 없습니다. 앱이 멈추지 않도록 10만 줄까지만 받습니다. 노트는 그대로입니다.`
    : '노트가 많아지면 여는 데 시간이 더 걸립니다. 되돌리기로 취소할 수 있습니다.';
  $('lkN').onclick = () => $('panel').close();
  if (!no)
    $('lkY').onclick = () => {
      $('panel').close();
      okBig = txt;
      again();
    };
  $('lkN').focus();
  return true;
};
const paste = (txt, c) => {
  if (tooBig(txt, () => paste(txt, c))) return;
  txt = tidy(txt);
  if (clip && clip.text.trim() === txt.trim()) {
    const o = c.o,
      k = clip;
    return run(() => {
      const top = o.k === '@';
      let pid = top ? zoom : o.pid,
        i = top ? 0 : N[pid].c.indexOf(o.raw.id) + 1,
        lastId,
        firstId;
      const by = new Map(k.data.map(d => [d.id, d]));
      for (const id of k.ids) {
        if (k.mirror) {
          const r = real(id);
          if (!r) continue;
          lastId = mirrorOf(r.id, pid, i++);
        } else {
          lastId = load(by.get(id), by, pid);
          give(lastId, pid, i++);
        }
        firstId ||= lastId;
        keep.add(lastId);
      }
      if (k.data.length > 200) lastId = firstId;
      if (!lastId) return { k: o.k };
      if (!top && !o.r.t && !o.has && !o.raw.m) kill(o.raw.id);
      return { k: (top ? '' : o.pk) + '/' + lastId };
    });
  }
  const ls = txt
    .replace(/\r/g, '')
    .split('\n')
    .filter(l => l.trim());
  if (!ls.length) return;
  if (ls.length === 1) {
    const u = ls[0].trim();
    if (/^https?:\/\/\S+$/.test(u) && c.e > c.s) return style('a', u);
    return insertText(c, ls[0]);
  }
  run(() => {
    const o = c.o,
      top = o.k === '@',
      st = [{ w: -1, id: top ? zoom : o.pid }];
    let i = top ? 0 : N[o.pid].c.indexOf(o.raw.id) + 1,
      f;
    const base = st[0].id;
    for (const l of ls) {
      const m = l.match(/^([\s]*)(?:[-*•]\s+)?(\[[ xX]\]\s)?(.*)$/),
        w = m[1].replace(/\t/g, '    ').length;
      while (st.length > 1 && st[st.length - 1].w >= w) st.pop();
      const p = st[st.length - 1].id,
        hd = m[3].match(/^(#{1,3}|>) (.+)$/),
        n = put(mk(p, { t: esc(hd ? hd[2] : m[3]) }));
      if (hd) n.y = LEAD[hd[1]];
      if (m[2]) {
        n.y = 'todo';
        if (/x/i.test(m[2])) n.d = 1;
      }
      if (p === base && st.length === 1) {
        give(n.id, p, i++);
        if (!f || ls.length <= 200) f = n.id;
        keep.add(n.id);
      } else give(n.id, p, -1);
      st.push({ w, id: n.id });
    }
    if (!top && !o.r.t && !o.has && !o.raw.m) kill(o.raw.id);
    return { k: (top ? '' : o.pk) + '/' + f };
  });
};
let clip = null;
// 값만 붙여넣기: 단계만 남기고 색, 형식, 완료, 미러는 뺀다. 빈 노드면 그 자리에, 아니면 바로 아래에
const pasteV = (txt, o) => {
  if (tooBig(txt, () => pasteV(txt, o))) return;
  const ls = tidy(txt)
      .replace(/\r/g, '')
      .split('\n')
      .filter(l => l.trim()),
    h = quiet;
  if (!ls.length) return toast('붙여 넣을 글이 없습니다');
  let n = 0;
  quiet = touch && !ctx();
  run(() => {
    const empty = !o.r.t && !o.r.n && !o.has && !o.raw.m,
      st = [{ w: -1, id: o.pid }];
    let i = N[o.pid].c.indexOf(o.raw.id) + 1,
      f;
    for (const l of ls) {
      const m = l.match(/^(\s*)(?:[-*•]\s+(?:\[[ xX]\]\s)?)?(.*)$/),
        w = m[1].replace(/\t/g, '    ').length;
      while (st.length > 1 && st[st.length - 1].w >= w) st.pop();
      const p = st[st.length - 1].id,
        x = put(mk(p, { t: esc(m[2]) }));
      if (st.length === 1) {
        give(x.id, p, i++);
        f ||= x.id;
      } else give(x.id, p, -1);
      keep.add(x.id);
      st.push({ w, id: x.id });
      n++;
    }
    if (empty) kill(o.raw.id);
    return { k: o.pk + '/' + f };
  });
  quiet = h;
  toast(`${n > 1 ? n + '개 노드를 ' : ''}글자만 붙여 넣었습니다`);
};
