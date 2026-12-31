/* 위 줄과 왼쪽 목록의 단추 */
$('q').addEventListener('input', e => search(e.target.value));
$('menuB').onclick = A.sidebar;
$('shade').onclick = A.sidebar;
$('starB').onclick = A.star;
$('moreB').onclick = () => menu(null);
$('sb').onclick = () => (document.body.classList.contains('finding') ? endFind() : A.search());
$('side').addEventListener('click', e => {
  if (e.target.closest('a') && innerWidth < 1000) document.body.classList.remove('side');
});
