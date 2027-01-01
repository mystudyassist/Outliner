/* 폰트, 글자 크기, 화면 모드. 기기마다 따로 기억한다 */
const VER = '2027-01-01 (27)',
  FONTS = [
    ['pret', '프리텐다드', 'sans-serif'],
    ['dodum', '고운돋움', 'sans-serif'],
    ['batang', '고운바탕', 'serif'],
    ['serif', '본명조', 'serif'],
    ['plex', 'IBM Plex Sans KR', 'sans-serif'],
  ],
  SIZES = [
    ['작게', 0.9],
    ['보통', 1],
    ['크게', 1.15],
  ],
  TONES = [
    ['자동', ''],
    ['밝게', 'light'],
    ['어둡게', 'dark'],
  ];
let look = { f: 'pret', z: 1, m: '' };
try {
  const l = JSON.parse(localStorage.getItem('my-outliner-look'));
  if (FONTS.some(f => f[0] === l?.f)) look.f = l.f;
  if (SIZES.some(z => z[1] === l?.z)) look.z = l.z;
  if (TONES.some(t => t[1] === l?.m)) look.m = l.m;
} catch {}
const setLook = l => {
  Object.assign(look, l);
  const f = FONTS.find(x => x[0] === look.f),
    H = document.documentElement,
    e = H.style;
  e.setProperty('--font', `"o-${f[0]}","Apple SD Gothic Neo","Noto Sans KR",${f[2]}`);
  e.setProperty('--z', look.z);
  if (look.m) H.dataset.tone = look.m;
  else delete H.dataset.tone;
  for (const m of document.querySelectorAll('meta[name=theme-color]')) {
    m.$c ??= m.content;
    m.content = look.m ? { light: '#ffffff', dark: '#18171b' }[look.m] : m.$c;
  }
  if (l)
    try {
      localStorage.setItem('my-outliner-look', J(look));
    } catch {}
};
setLook();
const fontPanel = () => {
  settings();
  $('stF').click();
};
