/* 라이브러리 창: 성경 원문, 스트롱 자료를 한곳에서 관리한다 */
const libPanel = () => {
  const ln = (k, n, v) => `<button class="ln" data-s="${k}"><b>${n}</b><small>${v}</small><i aria-hidden="true">›</i></button>`;
  panel('라이브러리', `<div id="st"><section>${LIBRARY.map(x => ln(x.id, x.name, esc(x.value()))).join('')}</section></div>`);
  $('st').onclick = e => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const f = fromSet;
    $('panel').close();
    fromSet = true;
    try {
      A[b.dataset.s]();
    } finally {
      fromSet = f;
    }
  };
};

feature({
  id: 'library',
  name: '라이브러리',
  commands: [{ id: 'library', name: '라이브러리', group: '보기와 그 밖', after: 'settings', run: () => libPanel() }],
  settings: [{ id: 'library', name: '라이브러리', value: () => '성경, 원어' }],
});
