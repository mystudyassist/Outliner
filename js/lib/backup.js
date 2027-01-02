/* 공용 부품 Lib.backup: 백업 파일 만들기, 확인하기, 복원하기.
   백업 창(backup 기능)과 드라이브 창의 날짜별 백업(drive 기능)이 함께 쓴다. 파일을 고르거나 저장하는 화면은 기능 쪽에 있다 */
// 지금 노트와 설정 전부를 백업 모양으로. at: '2027-01-02 08:30'
const backupMake = at => ({ app: 'my-outliner', v: 1, at, N, meta: meta() });
const backupRestore = b => {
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
// 백업 파일의 모양을 확인하고, 글은 허용한 모양만 남긴다
const backupCheck = b => {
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

if (typeof lib === 'function')
  lib('backup', {
    make: backupMake,
    // 백업 모양을 확인하고 허용한 모양만 남긴다. 이 앱 백업이 아니면 throw
    check: backupCheck,
    // 지금 노트를 백업 b(check를 거친 것)로 바꾼다. 되돌리기 한 번에 돌아온다
    restore: backupRestore,
  });
