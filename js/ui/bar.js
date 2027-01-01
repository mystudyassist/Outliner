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
  ],
  // 컴퓨터에서 끌어서 여러 개 골랐을 때 노드 오른쪽에 뜨는 메뉴. 내어쓰기·들여쓰기·위로·아래로는 단축키와 끌기로 한다
  B3 = [
    ['x', '선택 끝내기'],
    ['done', '완료'],
    ['color', '색'],
    ['bold', '굵게'],
    ['italic', '기울임'],
    ['under', '밑줄'],
    ['strike', '취소선'],
    ['move', '이동'],
    ['copy', '복사'],
    ['mirror', '미러'],
    ['dup', '복제'],
    ['del', '삭제'],
  ],
  GL = { bold: '<b>B</b>', italic: '<i>I</i>', under: '<u>U</u>', strike: '<s>S</s>' };
// 떠 있는 메뉴 자리: 고른 첫 노드 높이, 목록 오른쪽(창이 좁으면 창 안쪽)
const placeFl = () => {
  const b = $('bar');
  if (!b.classList.contains('fl') || !sel) return;
  const o = rows.find(x => sel.has(x.k)),
    e = o && els.get(o.k);
  if (!e) return;
  const r = e.getBoundingClientRect(),
    L = $('list').getBoundingClientRect();
  b.style.transform = '';
  b.style.left = Math.max(8, Math.min(L.right + 12, innerWidth - b.offsetWidth - 8)) + 'px';
  b.style.top = Math.max(r.top, topY() + 8) + scrollY + 'px';
};
addEventListener('resize', () => placeFl());
let picking = false;
const bar = () => {
  const b = $('bar'),
    c = ctx(),
    m = sel || picking ? 2 : touch ? 1 : 0;
  b.classList.toggle('show', m === 2 || (m === 1 && !!c));
  paintLast();
  b.classList.toggle('pk', m === 2);
  const fl = m === 2 && !touch && !!sel && !picking;
  if (b.classList.contains('fl') !== fl) {
    b.classList.toggle('fl', fl);
    b.style.left = b.style.top = '';
    b.$m = null;
  }
  document.body.classList.toggle('picking', picking);
  setTimeout(place);
  if (m === b.$m && !(m === 2)) return;
  const sx = b.querySelector('.mid')?.scrollLeft || 0;
  b.$m = m;
  if (touch && (m !== 1 || !c)) hideFmt();
  const H = (fl ? B3 : m === 2 ? B2 : m ? B1 : []).map(([a, n]) =>
    a === 'x'
      ? `<button class="ib tx" data-a="x">${sel ? targets().length : 0}개 선택 ✕</button>`
      : GL[a]
        ? `<button class="ib" data-a="${a}" title="${n}" aria-label="${n}"><span class="gl">${GL[a]}</span><small>${n}</small></button>`
        : `<button class="ib${m === 1 && a === 'color' ? ' ar' : ''}" data-a="${a}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24"><path d="${m === 1 && a === 'color' ? 'M7 10l5 5 5-5' : I[a] || I.mirrorFrom}"/></svg>${m === 2 ? `<small>${n}</small>` : ''}</button>`,
  );
  b.innerHTML = m
    ? (m === 2 ? H[0] : '') +
      `<div class="mid">${H.slice(m - 1, m === 1 ? -1 : undefined).join('')}</div>` +
      (m === 1 ? H[H.length - 1] : '')
    : '';
  if (m) b.querySelector('.mid').scrollLeft = sx;
  if (fl) placeFl();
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
    if ($('bar').classList.contains('fl')) {
      // 떠 있는 메뉴의 색 단추 옆(왼쪽)에 글자 색과 하이라이트만 보이는 색 고르기를 띄운다
      const f = $('fmt'),
        r = b.getBoundingClientRect();
      f.classList.add('co');
      f.style.top = r.top + scrollY + 'px';
      f.style.left = Math.max(8, r.left - f.offsetWidth - 8) + 'px';
    }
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
