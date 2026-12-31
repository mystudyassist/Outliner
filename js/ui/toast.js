/* 아래에 잠깐 뜨는 알림 */
let tt;
function toast(s, ms = 2200) {
  const t = $('toast'),
    u = /\s*되돌리기(로|를) [^.]*\.$/;
  t.textContent = s.replace(u, '');
  if (u.test(s)) {
    const b = document.createElement('button');
    b.textContent = '되돌리기';
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => {
      t.classList.remove('show');
      A.undo();
    };
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('show'), ms);
}
