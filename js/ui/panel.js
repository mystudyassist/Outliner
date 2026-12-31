/* 가운데 창과 누른 자리 옆에 뜨는 창 */
let fromSet = false; // 설정에서 들어간 창이면 뒤로 단추를 보인다
// 컴퓨터에서는 창을 누른 자리 옆에 띄운다. at: 기준 사각형, end: 오른쪽 끝을 맞출 때
const popAt = (d, at, end) => {
  const on = !!at && !touch && innerWidth > 700;
  d.$at = on ? [at, end] : null;
  d.classList.toggle('pop', on);
  if (!on) {
    d.style.left = d.style.top = '';
    return;
  }
  const w = d.offsetWidth,
    h = d.offsetHeight,
    x = end ? at.right - w : at.left,
    y = at.bottom + 4;
  d.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
  d.style.top = (y + h <= innerHeight - 8 ? y : at.top - h - 4 >= 8 ? at.top - h - 4 : Math.max(8, innerHeight - h - 8)) + 'px';
};
const rePop = d => {
  if (d.open && d.$at) popAt(d, ...d.$at);
};
const panel = (t, html) => {
  popAt($('panel'));
  $('pbk').hidden = !fromSet;
  $('ph').textContent = t;
  $('pb').innerHTML = html;
  $('panel').showModal();
};
$('pbk').onclick = () => {
  $('panel').close();
  settings();
};
