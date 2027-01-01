/* 어디서나 쓰는 작은 도구 */
// 파일이 하나라도 오지 않거나 읽다가 멈추면 여기에 적어 두고, app.js가 시작하기 전에 살핀다
const BROKEN = [];
const onBroken = e => {
  const u = e.target?.src || e.filename;
  if (u) BROKEN.push(u);
};
addEventListener('error', onBroken, true);
const $ = i => document.getElementById(i),
  esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mac = /Mac|iPhone|iPad/.test(navigator.platform),
  touch = matchMedia('(pointer:coarse)').matches;
const COL = ['빨강', '주황', '노랑', '초록', '청록', '파랑', '보라', '회색', '분홍', '갈색'],
  ORD = [1, 2, 3, 4, 5, 6, 7, 9, 10, 8]; // 화면 순서: 빨강 … 분홍, 갈색, 회색
const uid = () => 'n' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('');
const DV = typeof Drive === 'undefined' ? null : Drive;
const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x !== undefined) e.textContent = x;
  return e;
};
// 기능 하나가 고장 나도 나머지는 계속 움직이게 한다
const safe = f => {
  try {
    return f();
  } catch (e) {
    console.error(e);
    return null;
  }
};
// 기능이 끼어드는 자리. feature()로 채운다
const LOADS = []; // 노트를 읽은 뒤, 처음 그리기 전
const STARTS = []; // 처음 그린 뒤
const NEWS = {}; // 다른 창에서 온 알림: { 이름: 할 일 }
const DECOR = []; // 노드를 그릴 때: (행, 항목) => 더할 클래스(' 이름') 또는 ''
const TAPS = []; // 글을 눌렀을 때: (행, x, y) => 맡았으면 true
const RENDERS = []; // 화면을 다시 그린 뒤마다
// 노트에 저장하지 않고 그때그때 그리는 화면(예: 성경). 주소(#…)를 받아 화면 하나를 돌려준다
// 화면: { rows(), crumb:[[주소, 이름]…], title, home:새 노드를 넣을 진짜 노드 id 또는 null, up:한 단계 나갈 주소, add(), fold(펼침) }
// 그 화면의 행 가운데 노트에 없는 것은 virt: true이고, 고치거나 옮기거나 고를 수 없다
// 진짜 노드라도 위아래 줄과 형제가 아니면 loose: true이고, 들여쓰기·내어쓰기·위아래로 옮기기·끌기를 하지 않는다
const PAGES = [];
const TOPS = []; // 홈 맨 위에 붙는 행들: () => [행…]
const pageAt = h => {
  for (const f of PAGES) {
    const p = safe(() => f(h));
    if (p) return p;
  }
  return null;
};
const LIBRARY = []; // 라이브러리 창의 줄: { id: 명령, name: 이름, value: 오른쪽에 보일 말 }
// 기능끼리 알리기: 자료가 바뀌면 tell('이름'), 듣는 쪽은 hears: { 이름: 할 일 }
const HEARS = {};
const tell = k => {
  for (const f of HEARS[k] || []) safe(f);
};
