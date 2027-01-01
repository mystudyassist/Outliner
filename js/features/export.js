/* 내보내기 */
// 만들 글 조각 수(진행바의 100%). mdGen, opmlGen이 내놓는 수와 같게 센다
const exCount = (ids, md, top) => {
  let k = 0;
  const go = (i, d, t) => {
    const r = N[i] && real(i);
    if (!r) return;
    k++;
    if (md ? !(N[i].m && d) : !(N[i].m && !t)) for (const c of r.c) go(c, d + 1, false);
  };
  for (const i of ids) go(i, 0, top);
  return md ? k : k * 2 + 2;
};
const EX_SHOW = 200000; // 글 상자에는 앞부분만 넣는다(긴 글을 통째로 넣으면 화면이 몇 초씩 멈춘다)
const exportPanel = id => {
  let f = 'md';
  panel(
    `내보내기: ${name(N[id || zoom])}`,
    `<div id="ex"><div><button class="pill on" data-f="md">마크다운</button><button class="pill" data-f="opml">OPML</button></div><div id="exP" role="progressbar" aria-label="내보낼 글 만드는 중" aria-valuemin="0" aria-valuemax="100" hidden><i><b></b></i><span></span></div><textarea id="exT" readonly aria-label="내보낼 내용"></textarea><p id="exM" hidden>글이 길어 앞부분만 보입니다. 복사와 파일로 저장은 전체를 씁니다.</p><div><button class="pill" id="exC">복사</button><button class="pill" id="exS">파일로 저장</button></div></div>`,
  );
  const box = $('ex'),
    T = $('exT'),
    P = $('exP'),
    ids = id ? [id] : N[zoom].c,
    alive = () => box.isConnected && $('panel').open,
    jobs = {}; // 형식마다 따로: { v: 0~1, out: 다 만든 글, t0 }
  $('exS').hidden = !dl;
  // 지금 고른 형식의 모양을 그린다: 만드는 중이면 진행바, 다 됐으면 글
  const draw = () => {
    const j = jobs[f],
      busy = j.out == null;
    T.disabled = $('exC').disabled = $('exS').disabled = busy;
    box.classList.toggle('busy', busy);
    if (busy) {
      if (T.$f !== null) ((T.value = ''), (T.$f = null));
      $('exM').hidden = true;
      P.hidden = performance.now() - j.t0 < 100; // 금방 끝나면 진행바를 보이지 않는다
      const p = Math.min(100, Math.floor(j.v * 100));
      P.querySelector('b').style.width = p + '%';
      P.querySelector('span').textContent = p + '%';
      P.setAttribute('aria-valuenow', p);
      return;
    }
    P.hidden = true;
    if (T.$f === f) return;
    const long = j.out.length > EX_SHOW;
    T.value = long ? j.out.slice(0, j.out.lastIndexOf('\n', EX_SHOW) + 1 || EX_SHOW) : j.out;
    T.$f = f;
    $('exM').hidden = !long;
  };
  // 노트가 많으면 오래 걸리므로 조금씩 만든다. 형식을 바꿔도 하던 것은 계속 만든다
  const make = async k => {
    const j = (jobs[k] = { v: 0, out: null, t0: performance.now() });
    let out;
    try {
      const total = exCount(ids, k === 'md', !!id) || 1,
        g = k === 'md' ? mdGen(ids) : opmlGen(id),
        parts = [];
      let t = performance.now();
      for (const s of g) {
        parts.push(s);
        if (performance.now() - t < 16) continue;
        j.v = parts.length / total;
        if (f === k) draw();
        await new Promise(r => setTimeout(r));
        if (!alive()) return; // 창을 닫음
        t = performance.now();
      }
      out = parts.join('');
    } catch {
      out = k === 'md' ? mdList(ids) : opml(id);
    }
    if (!alive()) return;
    j.v = 1;
    if (f === k && !P.hidden) {
      draw(); // 100%를 한 번 보인다
      await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
      if (!alive()) return;
    }
    j.out = out;
    if (f === k) draw();
  };
  const pick = k => {
    f = k;
    box.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x.dataset.f === k));
    if (!jobs[k]) make(k);
    draw();
  };
  pick('md');
  box.onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.f) pick(b.dataset.f);
    const all = jobs[f].out;
    if (b.id === 'exC') {
      try {
        await navigator.clipboard.writeText(all);
        toast('복사했습니다');
      } catch {
        if (all.length > EX_SHOW) return toast('복사하지 못했습니다. 파일로 저장을 쓰세요');
        T.select();
        toast('선택된 글을 직접 복사하세요');
      }
    }
    if (b.id === 'exS')
      try {
        await dl.save({ filename: `outliner.${f}`, data: all });
      } catch {
        toast('저장하지 않았습니다');
      }
  };
};

feature({
  id: 'export',
  name: '내보내기',
  commands: [
    {
      id: 'export',
      name: '내보내기',
      group: '보기와 그 밖',
      mac: 'MS-KeyE',
      win: 'OS-KeyE',
      after: 'palette',
      slash: { words: 'export', after: 'sort' },
      run: o => exportPanel(o?.r?.id),
    },
  ],
  nodeMenu: [{ id: 'export', name: '내보내기', after: 'copyLink' }],
  settings: [{ id: 'export', name: '내보내기' }],
});
