/* 시작. 모든 파일이 온 뒤 노트를 읽고 화면을 그린다 */
try {
  document.execCommand('defaultParagraphSeparator', false, 'div');
} catch {}
const start = async () => {
  await boot();
  for (const f of LOADS) safe(f);
  buildKeys();
  // 끊긴 채 남은 링크 정리
  for (const i in N)
    if (linksIn(N[i].t).some(x => !N[x])) {
      mark(i, cp(N[i]));
      N[i].t = unlink(i, x => !N[x]);
      save();
    }
  if (N[location.hash.slice(1)]) zoom = real(location.hash.slice(1)).id;
  else page = pageAt(location.hash.slice(1));
  render(null);
  place();
  for (const f of STARTS) safe(f);
};
removeEventListener('error', onBroken, true);
// 바탕 파일이 빠졌으면 노트를 건드리지 않고 멈춘다. 기능이나 부품(lib) 파일만 빠졌으면 그것 없이 연다
const lost = BROKEN.map(u => u.split('/').slice(-2).join('/')),
  libSkip = [...LIB_OFF, ...SKIPPED],
  feat = [...lost.filter(u => u.startsWith('features/') || u.startsWith('lib/')), ...libSkip];
if (lost.length > feat.length - libSkip.length) {
  const p = document.createElement('p');
  p.textContent = '앱 파일을 다 불러오지 못했습니다. 잠시 뒤 새로 고침해 주세요. 노트는 그대로 있습니다.';
  $('list').replaceChildren(p);
} else start().then(() => feat.length && toast(`불러오지 못한 기능이 있습니다: ${feat.join(', ')}`, 6000));
window.outlinerToast = toast;
window.__o = {
  get rev() {
    return rev;
  },
  get dirty() {
    return dirty.size;
  },
  get N() {
    return N;
  },
  get rows() {
    return rows;
  },
  out: () => N.root.c.map(i => outText(i)).join(''),
};
