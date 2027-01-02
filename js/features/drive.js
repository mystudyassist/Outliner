/* 구글 드라이브 창. 맞추는 일은 drive.js가 한다 */
const ago = t => {
  const m = Math.round((Date.now() - t) / 6e4);
  return !t
    ? '아직 없음'
    : m < 1
      ? '방금'
      : m < 60
        ? `${m}분 전`
        : m < 1440
          ? `${Math.floor(m / 60)}시간 전`
          : `${Math.floor(m / 1440)}일 전`;
};
const drivePanel = () => {
  const s = DV.state,
    k = DV.ask,
    B = (id, t, on) => `<button class="pill${on ? ' on' : ''}" id="${id}">${t}</button>`,
    num = n => n.toLocaleString();
  let h;
  if (s === 'none')
    h = `<p>노트를 회원님의 구글 드라이브에 저장하고, 다른 기기와 자동으로 맞춥니다.</p><p>드라이브에 <b>My Outliner</b> 폴더가 생깁니다. 이 앱은 자기가 만든 파일만 볼 수 있고, 드라이브의 다른 파일은 볼 수 없습니다.</p><div>${B('dvC', '구글 드라이브 연결', 1)}</div>`;
  else if (s === 'ask' && k?.first !== undefined)
    h = `<p>드라이브에 이미 노트 ${num(k.first)}개가 있습니다. 이 기기의 노트 ${num(k.mine)}개는 어떻게 할까요?</p><div>${B('dvR', '드라이브 노트만 쓰기', 1)}${B('dvB', '둘 다 남기기')}</div><p>"드라이브 노트만 쓰기"는 이 기기의 노트를 지웁니다. "둘 다 남기기"는 이 기기의 노트를 홈 맨 아래에 한 묶음으로 넣습니다.</p>`;
  else if (s === 'ask')
    h = `<p>이 기기에서 노드 <b>${num(k?.del || 0)}개</b>가 사라졌습니다. 직접 지운 것이 맞나요?</p><div>${B('dvN', '지운 것 되살리기', 1)}${B('dvY', '맞습니다. 드라이브에서도 지우기')}</div>`;
  else
    h = `<p>${esc({ ok: '연결되어 있습니다.', busy: '맞추는 중입니다.', idle: '확인하는 중입니다.', off: '인터넷에 연결되면 자동으로 맞춥니다. 그동안 쓴 것은 이 기기에 저장됩니다.', auth: '구글 로그인을 다시 확인해야 합니다. 그동안 쓴 것은 이 기기에 저장되어 있습니다.', full: '구글 드라이브의 저장 공간이 부족합니다.', gone: '드라이브에서 My Outliner 폴더를 찾을 수 없습니다. 휴지통에 있으면 복원해 주세요.' }[s] || '맞추지 못했습니다. 잠시 뒤 다시 시도합니다.')}</p>${DV.mail ? `<p>${esc(DV.mail)}</p>` : ''}<p>마지막으로 맞춘 때: ${ago(DV.last)}</p>${s === 'err' ? `<p><small>${esc(DV.msg)}</small></p>` : ''}<div>${s === 'auth' ? B('dvC', '다시 로그인', 1) : B('dvS', '지금 맞추기', 1)}${s === 'gone' ? B('dvM', '이 기기 노트로 새로 만들기') : ''}</div><hr><p>백업은 최근 7일, 4주, 12개월 것을 드라이브에 남깁니다.</p><div>${Lib.backup ? B('dvL', '날짜별 백업 보기') : ''}${B('dvX', '연결 끊기')}</div><div id="dvI" role="status"></div>`;
  panel('구글 드라이브', `<div id="ex" class="dv">${h}</div>`);
  const on = (i, f) => {
      if ($(i)) $(i).onclick = f;
    },
    say = t => {
      $('dvI').textContent = t;
    };
  on('dvC', () => DV.connect());
  on('dvS', () => DV.run());
  on('dvR', () => {
    DV.choose('remote');
  });
  on('dvB', () => {
    DV.choose('both');
  });
  on('dvY', () => DV.answer(true));
  on('dvN', () => DV.answer(false));
  on('dvM', () => DV.remake());
  on('dvX', () => {
    const b = $('dvX');
    if (b.dataset.y) return DV.off();
    b.dataset.y = 1;
    b.textContent = '정말 끊기';
    say('연결을 끊어도 이 기기와 드라이브의 노트는 그대로 남습니다.');
  });
  on('dvL', async () => {
    say('불러오는 중…');
    try {
      const L = await DV.backups();
      if (!$('dvI')) return;
      if (!L.length) return say('아직 백업이 없습니다.');
      $('dvI').replaceChildren(
        ...L.map(f => {
          const b = document.createElement('button');
          b.className = 'pill';
          b.textContent = f.appProperties.d;
          b.onclick = async () => {
            say('백업을 읽는 중…');
            try {
              const b = Lib.backup.check(await DV.fetch(f.id)),
                g = document.createElement('button'),
                p = document.createElement('p');
              p.textContent = `${b.at} 백업, 노트 ${num(Object.keys(b.N).length - 1)}개입니다. 지금 노트 ${num(Object.keys(N).length - 1)}개를 대신합니다.`;
              g.className = 'pill on';
              g.textContent = '이 백업으로 바꾸기';
              g.onclick = () => Lib.backup.restore(b);
              $('dvI').replaceChildren(p, g);
            } catch {
              say('백업을 읽지 못했습니다.');
            }
          };
          return b;
        }),
      );
    } catch {
      say('불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
    }
  });
};
if (DV)
  window.__app = {
    flush: () => flush(),
    toast: (t, n) => toast(t, n),
    md: () => mdList(N.root.c),
    // 라이브러리 자료 목록(Lib.data). drive.js가 자료마다 드라이브 파일 하나로 맞춘다
    kinds: () => Lib.data?.kinds() || [],
    // 다른 기기에서 자료 k가 왔을 때 drive.js가 부른다. 다른 창에도 알린다
    lib: k => {
      chan?.postMessage(k);
      return Lib.data?.has(k) ? Lib.data.load(k) : Promise.resolve(tell(k));
    },
    // 예전 drive.js가 부르는 이름
    bible: () => window.__app.lib('bible'),
    strong: () => window.__app.lib('strong'),
    sync: () => {
      $('syB').hidden = !DV.bad();
      $('syB').title = DV.label();
      const v = document.querySelector('#st [data-v=drive]');
      if (v) v.textContent = DV.label();
      if ($('panel').open && $('ex')?.classList.contains('dv') && !$('dvI')?.childNodes.length && !$('dvX')?.dataset.y) {
        const f = fromSet,
          a = document.activeElement?.id;
        fromSet = !$('pbk').hidden;
        drivePanel();
        fromSet = f;
        $(a)?.focus();
      }
    },
  };

$('syB').onclick = () => drivePanel();

feature({
  id: 'drive',
  name: '구글 드라이브',
  commands: [{ id: 'drive', run: () => drivePanel() }],
  settings: [
    { id: 'drive', name: '구글 드라이브', value: () => DV.label(), when: () => DV },
    { id: 'drive', name: '구글 드라이브', still: '설치한 앱에서', when: () => !DV },
  ],
  start: () => {
    if (DV && idb) DV.start();
  },
});
