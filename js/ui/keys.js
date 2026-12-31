/* 단축키 창 */
let rec = null; // 새 키를 기다리는 명령
const keysPanel = () => {
  const y = $('keys')?.scrollTop || 0,
    ch = Object.keys(mine()).length;
  rec = null;
  const row = c => {
    const k = nice(keyOf(c[0])),
      lock = LOCK.includes(c[0]),
      diff = c[0] in mine();
    return `<p data-c="${c[0]}"><span>${c[1]}</span>${lock ? `<kbd>${esc(k)}</kbd>` : `${diff ? `<button class="undo" title="프리셋으로">↺</button>` : ''}<button class="key${diff ? ' diff' : ''}">${esc(k) || '없음'}</button>`}</p>`;
  };
  const html = `<div id="kh"><span>키를 눌러 바꿀 수 있습니다. 프리셋: 워크플로위 (${mac ? 'Mac' : '윈도우'})</span>${ch ? '<button class="pill" id="kr">모두 프리셋으로</button>' : ''}</div><div id="keys">${Object.entries(
    CMDS,
  )
    .map(([g, l]) => `<section><h3>${g}</h3>${l.map(row).join('')}</section>`)
    .join('')}<section><h3>글자로 바꾸기</h3>${[
    ['명령 목록', '/'],
    ['To-Do', '[] 띄어쓰기'],
    ['완료한 To-Do', '[x] 띄어쓰기'],
    ['H1, H2, H3', '# ## ### 띄어쓰기'],
    ['번호', '1. 띄어쓰기'],
    ['인용', '> 띄어쓰기'],
    ['코드', '``` 띄어쓰기'],
    ['불릿', '- 띄어쓰기'],
    ['굵게', '**글자**'],
    ['기울임', '*글자*'],
    ['취소선', '~~글자~~'],
    ['인라인 코드', '`글자`'],
    ['최근에 쓴 색', '==글자=='],
    ['날짜 고르기', '!!'],
    ['따옴표 짝', '"'],
    ['글자만 붙여넣기', (mac ? '⌘⇧' : 'Ctrl+Shift+') + 'V'],
    ['검색창: 하루', '날짜:오늘'],
    ['검색창: 기간', '날짜:2026-12-01~2026-12-31'],
    ['날짜를 YYYY-MM-DD로', '날짜 뒤에서 Tab'],
  ]
    .map(([a, b]) => `<p><span>${a}</span><kbd>${esc(b)}</kbd></p>`)
    .join('')}</section></div>`;
  if ($('panel').open && $('keys')) $('pb').innerHTML = html;
  else panel('단축키', html);
  $('keys').scrollTop = y;
  $('keys').onclick = e => {
    const p = e.target.closest('[data-c]'),
      b = e.target.closest('button');
    if (!p || !b) return;
    const id = p.dataset.c;
    if (b.className === 'undo') {
      const k = preset(id),
        o = KEYS[k];
      if (k.length > 2 && o && o !== id) return clash(id, k, o);
      return setKey(id, null);
    }
    if (b.dataset.y) return setKey(id, b.dataset.y, true);
    if (b.dataset.n) return keysPanel();
    if (rec) {
      keysPanel();
      return;
    }
    rec = { id, p };
    p.innerHTML = `<span></span><button class="key rec">새 키를 누르세요</button>`;
    p.firstChild.textContent = 'Esc 취소, Backspace 없애기';
    p.lastChild.focus();
  };
  if ($('kr'))
    $('kr').onclick = () => {
      keymap[mac ? 'm' : 'w'] = {};
      buildKeys();
      save();
      keysPanel();
      toast('프리셋으로 되돌렸습니다');
    };
};
const setKey = (id, k, steal) => {
  const m = mine();
  if (k && steal) {
    const o = KEYS[k];
    if (o && o !== id) m[o] = '';
  }
  if (k === null || k === preset(id)) delete m[id];
  else m[id] = k;
  buildKeys();
  save();
  keysPanel();
};
const clash = (id, k, o) => {
  rec = null;
  const p = $('keys').querySelector(`[data-c="${id}"]`);
  p.innerHTML = '<span></span><button class="key" data-n="1">취소</button>';
  p.firstChild.textContent = LOCK.includes(o)
    ? `${nice(k)}: 바꿀 수 없는 기본 키입니다`
    : `${nice(k)}: ‘${ALLC.find(c => c[0] === o)[1]}’에서 쓰는 중`;
  if (!LOCK.includes(o)) {
    const b = document.createElement('button');
    b.className = 'key diff';
    b.dataset.y = k;
    b.textContent = '여기에 쓰기';
    p.append(b);
  }
};
addEventListener(
  'keydown',
  e => {
    if (!rec || !$('panel').open) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (/^(Meta|Control|Alt|Shift|OS)/.test(e.code) || e.repeat) return;
    const mod = (e.metaKey ? 'M' : '') + (e.ctrlKey ? 'K' : '') + (e.altKey ? 'O' : '') + (e.shiftKey ? 'S' : ''),
      k = mod + '-' + e.code.replace('NumpadEnter', 'Enter'),
      id = rec.id,
      say = t => {
        rec.p.firstChild.textContent = t;
      };
    if (k === '-Escape') return keysPanel();
    if (k === '-Backspace' || k === '-Delete') return setKey(id, '');
    if (!/[MKO]/.test(mod) && !/^F\d+$/.test(e.code))
      return say(mac ? '⌘, ⌃, ⌥ 중 하나와 함께 누르세요' : 'Ctrl이나 Alt와 함께 누르세요');
    if (/^[MK]-Key[ACVX]$/.test(k) && k[0] === (mac ? 'M' : 'K')) return say('복사와 붙여 넣기에 쓰는 키입니다');
    const o = KEYS[k];
    if (o && o !== id) return clash(id, k, o);
    setKey(id, k);
  },
  true,
);
$('panel').addEventListener('cancel', e => {
  if (rec) {
    e.preventDefault();
    keysPanel();
  }
});
$('panel').addEventListener('close', () => {
  rec = null;
  for (const x of list.querySelectorAll('.mo')) x.classList.remove('mo');
});
