/* 내보내기 */
const exportPanel = id => {
  let f = 'md';
  const get = () => (f === 'md' ? mdList(id ? [id] : N[zoom].c) : opml(id));
  panel(
    `내보내기: ${name(N[id || zoom])}`,
    `<div id="ex"><div><button class="pill on" data-f="md">마크다운</button><button class="pill" data-f="opml">OPML</button></div><textarea id="exT" readonly aria-label="내보낼 내용"></textarea><div><button class="pill" id="exC">복사</button><button class="pill" id="exS">파일로 저장</button></div></div>`,
  );
  $('exT').value = get();
  $('exS').hidden = !dl;
  $('ex').onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.f) {
      f = b.dataset.f;
      $('ex')
        .querySelectorAll('[data-f]')
        .forEach(x => x.classList.toggle('on', x === b));
      $('exT').value = get();
    }
    if (b.id === 'exC') {
      try {
        await navigator.clipboard.writeText($('exT').value);
        toast('복사했습니다');
      } catch {
        $('exT').select();
        toast('선택된 글을 직접 복사하세요');
      }
    }
    if (b.id === 'exS')
      try {
        await dl.save({ filename: `outliner.${f}`, data: $('exT').value });
      } catch {
        toast('저장하지 않았습니다');
      }
  };
};

feature({
  id: 'export',
  name: '내보내기',
  commands: [
    {
      id: 'export',
      name: '내보내기',
      group: '보기와 그 밖',
      mac: 'MS-KeyE',
      win: 'OS-KeyE',
      after: 'palette',
      slash: { words: 'export', after: 'sort' },
      run: o => exportPanel(o?.r?.id),
    },
  ],
  nodeMenu: [{ id: 'export', name: '내보내기', after: 'copyLink' }],
  settings: [{ id: 'export', name: '내보내기' }],
});
