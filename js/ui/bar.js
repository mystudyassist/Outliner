/* 아래 버튼 줄 */
const B1 = [
    ['outdent', '내어쓰기'],
    ['indent', '들여쓰기'],
    ['undo', '되돌리기'],
    ['redo', '다시 실행'],
    ['hiA', '최근에 쓴 색'],
    ['color', '글자 모양과 색'],
    ['done', '완료'],
    ['mirrorFrom', '미러 넣기'],
    ['link', '링크'],
    ['note', '메모'],
    ['date', '날짜 넣기'],
    ['move', '이동'],
    ['menu', '메뉴'],
    ['hidekb', '편집 끝내기'],
  ],
  B2 = [
    ['x', '선택 끝내기'],
    ['outdent', '내어쓰기'],
    ['indent', '들여쓰기'],
    ['up', '위로'],
    ['down', '아래로'],
    ['done', '완료'],
    ['color', '색'],
    ['move', '이동'],
    ['copy', '복사'],
    ['mirror', '미러'],
    ['dup', '복제'],
    ['del', '삭제'],
  ];
let picking = false;
const bar = () => {
  const b = $('bar'),
    c = ctx(),
    m = sel || picking ? 2 : touch ? 1 : 0;
  b.classList.toggle('show', m === 2 || (m === 1 && !!c));
  paintLast();
  b.classList.toggle('pk', m === 2);
  document.body.classList.toggle('picking', picking);
  setTimeout(place);
  if (m === b.$m && !(m === 2)) return;
  const sx = b.querySelector('.mid')?.scrollLeft || 0;
  b.$m = m;
  if (touch && (m !== 1 || !c)) hideFmt();
  const H = (m === 2 ? B2 : m ? B1 : []).map(([a, n]) =>
    a === 'x'
      ? `<button class="ib tx" data-a="x">${sel ? targets().length : 0}개 선택 ✕</button>`
      : `<button class="ib${m === 1 && a === 'color' ? ' ar' : ''}" data-a="${a}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24"><path d="${m === 1 && a === 'color' ? 'M7 10l5 5 5-5' : I[a] || I.mirrorFrom}"/></svg>${m === 2 ? `<small>${n}</small>` : ''}</button>`,
  );
  b.innerHTML = m
    ? (m === 2 ? H[0] : '') +
      `<div class="mid">${H.slice(m - 1, m === 1 ? -1 : undefined).join('')}</div>` +
      (m === 1 ? H[H.length - 1] : '')
    : '';
  if (m) b.querySelector('.mid').scrollLeft = sx;
};
$('bar').addEventListener('mousedown', e => e.preventDefault());
$('bar').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'x') {
    picking = false;
    hideFmt();
    return unsel();
  }
  if (a === 'hiA') return hiTap();
  if (a === 'color') {
    if ($('fmt').classList.contains('open')) return hideFmt();
    showFmt(null, true);
    $('fmt').$man = true;
    return;
  }
  if (a === 'hidekb') {
    hideFmt();
    document.activeElement?.blur?.();
    return bar();
  }
  if (a === 'menu') return menu(target());
  A[a]();
  if (a === 'del' || a === 'move') picking = false;
  bar();
});
