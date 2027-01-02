/* 폰트, 글자 크기, 화면 모드. 기기마다 따로 기억한다 */
const VER = '2027-01-02 (34)',
  FONTS = [
    ['pret', '프리텐다드', 'sans-serif'],
    ['dodum', '고운돋움', 'sans-serif'],
    ['batang', '고운바탕', 'serif'],
    ['serif', '본명조', 'serif'],
    ['plex', 'IBM Plex Sans KR', 'sans-serif'],
  ],
  // 글자 크기(px). 기본은 폰 17, 컴퓨터 16. 설정에서 1px씩 바꾼다
  PX_MIN = 13,
  PX_MAX = 24,
  pxDef = () => (touch ? 17 : 16),
  TONES = [
    ['자동', ''],
    ['밝게', 'light'],
    ['어둡게', 'dark'],
  ];
let look = { f: 'pret', px: 0, m: '' };
try {
  const l = JSON.parse(localStorage.getItem('my-outliner-look'));
  if (FONTS.some(f => f[0] === l?.f)) look.f = l.f;
  if (Number.isInteger(l?.px) && l.px >= PX_MIN && l.px <= PX_MAX) look.px = l.px;
  else if (l?.z && l.z !== 1) look.px = Math.round(16 * l.z); // 예전 작게·크게
  if (TONES.some(t => t[1] === l?.m)) look.m = l.m;
} catch {}
const setLook = l => {
  Object.assign(look, l);
  const f = FONTS.find(x => x[0] === look.f),
    H = document.documentElement,
    e = H.style;
  e.setProperty('--font', `"o-${f[0]}","Apple SD Gothic Neo","Noto Sans KR",${f[2]}`);
  e.setProperty('--z', (look.px || pxDef()) / 16);
  if (look.m) H.dataset.tone = look.m;
  else delete H.dataset.tone;
  for (const m of document.querySelectorAll('meta[name=theme-color]')) {
    m.$c ??= m.content;
    m.content = look.m ? { light: '#ffffff', dark: '#18171b' }[look.m] : m.$c;
  }
  if (l)
    try {
      const { z, ...k } = look;
      localStorage.setItem('my-outliner-look', J(k));
    } catch {}
};
setLook();
const fontPanel = () => {
  settings();
  $('stF').click();
};
