/* 스트롱 자료 창. 자료와 계산은 공용 부품 Lib.strong(js/lib/strong.js) */
const strongPanel = () => {
  const num = x => x.toLocaleString(),
    i = Lib.strong.info;
  panel(
    '스트롱 자료',
    `<div id="ex"><p id="sxT"></p><div>${Lib.file.pick({ id: 'sxF', text: i ? '다른 파일로 바꾸기' : '파일 고르기', on: !i })}${i ? '<button class="pill" id="sxD">자료 지우기</button>' : ''}</div><div id="sxI" role="status"></div></div>`,
  );
  $('sxT').textContent = i
    ? `${i.name} · ${num(i.v)}절, 원어 ${num(i.e)}개`
    : '스트롱 자료 파일을 고르면, 성구를 검색할 때 그 절의 원어가 함께 나옵니다.';
  if (i)
    $('sxD').onclick = async () => {
      const b = $('sxD');
      if (!b.dataset.y) {
        b.dataset.y = 1;
        b.textContent = '정말 지우기';
        $('sxI').textContent = `노트는 그대로 있습니다.${DV && DV.state !== 'none' ? ' 연결된 다른 기기에서도 지워집니다.' : ''}`;
        return;
      }
      try {
        await Lib.strong.save({ none: 1 }, null);
        $('panel').close();
        toast('스트롱 자료를 지웠습니다');
      } catch {
        toast('지우지 못했습니다. 다시 눌러 주세요.');
      }
    };
  Lib.file.onPick('sxF', async ([f]) => {
    $('sxI').textContent = '읽는 중…';
    await new Promise(r => setTimeout(r, 30));
    let x;
    try {
      x = await Lib.strong.read(f);
    } catch {
      if ($('sxI')) $('sxI').textContent = '스트롱 자료 파일이 아닙니다.';
      return;
    }
    try {
      await Lib.strong.save({ name: f.name.normalize('NFC'), v: x.v, e: x.e }, x.t);
      $('panel').close();
      toast(`스트롱 자료 ${num(x.v)}절을 저장했습니다`);
    } catch {
      if ($('sxI')) $('sxI').textContent = '저장하지 못했습니다. 저장 공간을 확인해 주세요.';
    }
  });
};
feature({
  id: 'strong',
  needs: ['strong', 'file'],
  name: '스트롱 자료',
  commands: [{ id: 'strong', run: () => strongPanel() }],
  library: [
    { id: 'strong', name: '스트롱 자료', value: () => (Lib.strong.info ? Lib.strong.info.v.toLocaleString() + '절' : '없음') },
  ],
  // 다른 창·기기에서 자료가 바뀌면 자료 부품이 다시 읽고 tell('strong')한다
  load: () => {
    Lib.strong.load().catch(() => 0);
  },
});
