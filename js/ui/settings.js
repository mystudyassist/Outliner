/* 설정 창 */
const SEGI = {
  m: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  mlight:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400l1.400-1.400M17 7l1.400-1.400"/></svg>',
  mdark: '<svg viewBox="0 0 24 24"><path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/></svg>',
};
// 설정 창의 줄: { id: 명령, name: 이름, value: 오른쪽에 보일 말, when: 보일 때, still: 누를 수 없는 줄에 적을 말 }. look: 보기, data: 자료, etc: 그 밖
const SETTINGS = { look: [{ id: 'keys', name: '단축키' }], data: [], etc: [] };
const settings = () => {
  const go1 = (k, n, v = '') =>
      `<button class="ln" data-s="${k}"><b>${n}</b><small data-v="${k}">${v}</small><i aria-hidden="true">›</i></button>`,
    seg = (k, n, a, now) =>
      `<div class="ln" role="group" aria-label="${n}"><b>${n}</b><span class="seg">${a.map(([t, v]) => `<button data-${k}="${v}" class="${v === now ? 'on' : ''}" aria-pressed="${v === now}" aria-label="${t}" title="${t}">${SEGI[k + v]}</button>`).join('')}</span></div>`;
  const rows1 = k =>
    SETTINGS[k]
      .filter(x => !x.when || x.when())
      .map(x =>
        x.still
          ? `<div class="ln"><b>${x.name}</b><small>${x.still}</small></div>`
          : go1(x.id, x.name, esc(String(x.value?.() ?? ''))),
      )
      .join('');
  fromSet = false;
  panel(
    '설정',
    `<div id="st"><section><button class="ln" id="stF" aria-haspopup="listbox" aria-expanded="false"><b>폰트</b><small>${FONTS.find(f => f[0] === look.f)[1]}</small><i class="dn" aria-hidden="true">›</i></button><div id="fo" role="listbox" aria-label="폰트" hidden>${FONTS.map(([k, n]) => `<button role="option" data-f="${k}" aria-selected="${k === look.f}" style="font-family:'o-${k} s',var(--font)"><span>${n}</span><i aria-hidden="true">✓</i></button>`).join('')}</div><div class="ln" role="group" aria-label="글자 크기"><b>글자 크기</b><span class="seg pxs"><button data-pz="-1" aria-label="작게" title="작게">−</button><output id="stPx" aria-live="polite">${look.px || pxDef()}</output><button data-pz="1" aria-label="크게" title="크게">+</button></span></div>${seg('m', '화면 모드', TONES, look.m)}<button class="ln" role="switch" aria-checked="${hide}" data-h="1"><b>완료 숨기기</b><u></u></button>${rows1('look')}</section><section>${rows1('data')}</section><section>${rows1('etc')}<div class="ln"><b>버전</b><small>${VER}</small></div></section></div>`,
  );
  const drop = on => {
    $('fo').hidden = !on;
    $('stF').setAttribute('aria-expanded', on);
    if (on) {
      const a = $('stF').getBoundingClientRect(),
        p = $('st').getBoundingClientRect();
      $('fo').style.top = a.bottom - p.top + $('st').scrollTop - 4 + 'px';
    }
  };
  $('st').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.id !== 'stF') if (!$('fo').hidden && !b?.dataset.f) return drop(false);
    if (!b) return;
    const d = b.dataset;
    if (b.id === 'stF') return drop($('fo').hidden);
    if (d.f) {
      setLook({ f: d.f });
      for (const x of $('fo').children) x.setAttribute('aria-selected', x === b);
      $('stF').querySelector('small').textContent = b.firstChild.textContent;
      return drop(false);
    }
    if (d.s) {
      $('panel').close();
      fromSet = true;
      try {
        A[d.s]();
      } finally {
        fromSet = false;
      }
      return;
    }
    if (d.h) {
      hide = !hide;
      keep.clear();
      save();
      render(null);
      return b.setAttribute('aria-checked', hide);
    }
    if (d.pz) {
      const v = Math.max(PX_MIN, Math.min(PX_MAX, (look.px || pxDef()) + +d.pz));
      setLook({ px: v === pxDef() ? 0 : v });
      $('stPx').textContent = v;
      return;
    }
    setLook({ m: d.m });
    for (const x of b.parentNode.children) {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', x === b);
    }
  };
};
