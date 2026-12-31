/* 백업과 복원 */
const resetAll = () => {
  run(() => {
    const old = N;
    for (const i in old) tx.b.set(i, copy(old[i]));
    seed();
    for (const i in N) if (!old[i]) tx.b.set(i, null);
    return null;
  });
  go('root');
  toast('예시로 되돌렸습니다. 되돌리기로 취소할 수 있습니다.');
};
const restore = b => {
  DV?.okDel(1e9);
  $('panel').close();
  run(() => {
    for (const i in N) tx.b.set(i, copy(N[i]));
    for (const i in b.N) if (!N[i]) tx.b.set(i, null);
    N = b.N;
    return null;
  });
  setMeta({ ...meta(), ...b.meta, bk });
  buildKeys();
  save();
  zoom = 'root';
  location.hash = '#home';
  render(null);
  scrollTo(0, 0);
  toast('복원했습니다. 되돌리기를 누르면 복원 전 노트로 돌아갑니다.', 5000);
};
const backupPanel = () => {
  const n = Object.keys(N).length - 1;
  panel(
    '백업과 복원',
    `<div id="ex"><p>노트 ${n.toLocaleString()}개와 색, 태그 색, 미러, 즐겨찾기, 단축키를 파일 하나에 모두 담습니다.</p><p id="bkl"></p><div><button class="pill on" id="bkS">백업 파일 저장</button></div><hr><p>복원하면 지금 노트가 <b>백업 파일의 내용으로 모두 바뀝니다.</b></p><div><label class="pill" tabindex="0">백업 파일 고르기<input id="bkF" type="file"${touch ? '' : ' accept=".json"'} hidden></label></div><div id="bkI" role="status"></div></div>`,
  );
  $('bkl').textContent = bk ? `마지막 백업: ${bk}` : '아직 백업한 적이 없습니다.';
  const d = new Date(),
    hm = `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  $('bkS').onclick = async () => {
    const data = J({ app: 'my-outliner', v: 1, at: `${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`, N, meta: meta() });
    try {
      if (!dl) throw { code: 'none' };
      await dl.save({ filename: `outliner-backup-${iso(d)}-${hm}.json`, data });
      bk = `${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`;
      save();
      if ($('bkl')) $('bkl').textContent = `마지막 백업: ${bk}`;
      toast('백업 파일을 저장했습니다');
    } catch (e) {
      toast(
        { declined: '저장하지 않았습니다', rate_limited: '잠시 뒤에 다시 눌러 주세요' }[e?.code] ||
          '이 화면에서는 파일을 저장할 수 없습니다. 외부 브라우저에서 열어 주세요.',
        4000,
      );
    }
  };
  $('bkF').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const box = $('bkI');
    box.textContent = '읽는 중…';
    let b;
    try {
      b = checkBackup(JSON.parse(await f.text()));
    } catch {
      box.textContent = '이 앱의 백업 파일이 아니거나 내용이 깨졌습니다.';
      return;
    }
    box.replaceChildren();
    const p = document.createElement('p'),
      g = document.createElement('button');
    p.textContent = `${b.at || '날짜 모름'}에 백업한 노트 ${(Object.keys(b.N).length - 1).toLocaleString()}개입니다. 지금 노트 ${n.toLocaleString()}개를 대신합니다.`;
    g.className = 'pill on';
    g.id = 'bkR';
    g.textContent = '이 백업으로 바꾸기';
    box.append(p, g);
    g.onclick = () => restore(b);
  };
};
// 백업 파일의 모양을 확인하고, 글은 허용한 모양만 남긴다
const checkBackup = b => {
  if (b.app !== 'my-outliner' || !b.N?.root) throw 0;
  const M = {},
    Y = FMT.map(f => f[2]).filter(Boolean),
    ok = i => typeof i === 'string' && /^[\w-]{1,40}$/.test(i) && i !== '__proto__';
  for (const i of Object.keys(b.N)) {
    const x = b.N[i];
    if (!ok(i)) continue;
    const t = String(x.t ?? ''),
      n = { id: i, p: null, t: /[<&]/.test(t) ? ser(runsOf(t)) : esc(t), n: String(x.n ?? ''), c: [] };
    if (x.d) n.d = 1;
    if (x.x) n.x = 1;
    if (Y.includes(x.y)) n.y = x.y;
    if (ok(x.m)) n.m = x.m;
    M[i] = n;
  }
  const seen = new Set(['root']),
    go = i => {
      for (const c of Array.isArray(b.N[i].c) ? b.N[i].c : [])
        if (ok(c) && M[c] && !seen.has(c)) {
          seen.add(c);
          M[c].p = i;
          M[i].c.push(c);
          go(c);
        }
    };
  go('root');
  delete M.root.m;
  for (const i in M) if (!seen.has(i)) delete M[i];
  for (const i in M)
    if (M[i].m && (!M[M[i].m] || M[M[i].m].m)) {
      delete M[i].m;
    }
  const m = b.meta || {},
    out = {};
  if (Array.isArray(m.star)) out.star = m.star.filter(i => M[i]);
  if (m.tagC && typeof m.tagC === 'object')
    out.tagC = Object.fromEntries(Object.entries(m.tagC).filter(([k, v]) => /^[#@]/.test(k) && v >= 1 && v <= 10));
  if (m.keymap?.m && m.keymap?.w) out.keymap = m.keymap;
  if (typeof m.hide === 'boolean') out.hide = m.hide;
  if (m.last?.h) out.last = { c: +m.last.c || 1, h: +m.last.h || 3, k: m.last.k === 'c' ? 'c' : 'h' };
  return { at: String(b.at || ''), N: M, meta: out };
};

feature({
  id: 'backup',
  name: '백업과 복원',
  commands: [
    { id: 'backup', name: '백업과 복원', group: '보기와 그 밖', after: 'font', run: () => backupPanel() },
    { id: 'reset', run: () => resetAll() },
  ],
  settings: [
    { id: 'backup', name: '백업과 복원', value: () => (bk ? '마지막 ' + String(bk).slice(5, 10) : '') },
    { id: 'reset', name: '예시 노트로 되돌리기', section: 'etc', when: () => !DV },
  ],
});
