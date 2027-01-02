/* 백업과 복원 */
const resetAll = () => {
  run(() => {
    const old = N;
    for (const i in old) tx.b.set(i, copy(old[i]));
    seed();
    for (const i in N) if (!old[i]) tx.b.set(i, null);
    return null;
  });
  go('root');
  toast('예시로 되돌렸습니다. 되돌리기로 취소할 수 있습니다.');
};
const backupPanel = () => {
  const n = Object.keys(N).length - 1;
  panel(
    '백업과 복원',
    `<div id="ex"><p>노트 ${n.toLocaleString()}개와 색, 태그 색, 미러, 즐겨찾기, 단축키를 파일 하나에 모두 담습니다.</p><p id="bkl"></p><div><button class="pill on" id="bkS">백업 파일 저장</button></div><hr><p>복원하면 지금 노트가 <b>백업 파일의 내용으로 모두 바뀝니다.</b></p><div>${Lib.file.pick({ id: 'bkF', text: '백업 파일 고르기', accept: '.json' })}</div><div id="bkI" role="status"></div></div>`,
  );
  $('bkl').textContent = bk ? `마지막 백업: ${bk}` : '아직 백업한 적이 없습니다.';
  const d = new Date(),
    hm = `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  $('bkS').onclick = async () => {
    const data = J(Lib.backup.make(`${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`));
    try {
      if (!dl) throw { code: 'none' };
      await dl.save({ filename: `outliner-backup-${iso(d)}-${hm}.json`, data });
      bk = `${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`;
      save();
      if ($('bkl')) $('bkl').textContent = `마지막 백업: ${bk}`;
      toast('백업 파일을 저장했습니다');
    } catch (e) {
      toast(
        { declined: '저장하지 않았습니다', rate_limited: '잠시 뒤에 다시 눌러 주세요' }[e?.code] ||
          '이 화면에서는 파일을 저장할 수 없습니다. 외부 브라우저에서 열어 주세요.',
        4000,
      );
    }
  };
  Lib.file.onPick('bkF', async ([f]) => {
    const box = $('bkI');
    box.textContent = '읽는 중…';
    let b;
    try {
      b = Lib.backup.check(JSON.parse(await f.text()));
    } catch {
      box.textContent = '이 앱의 백업 파일이 아니거나 내용이 깨졌습니다.';
      return;
    }
    box.replaceChildren();
    const p = document.createElement('p'),
      g = document.createElement('button');
    p.textContent = `${b.at || '날짜 모름'}에 백업한 노트 ${(Object.keys(b.N).length - 1).toLocaleString()}개입니다. 지금 노트 ${n.toLocaleString()}개를 대신합니다.`;
    g.className = 'pill on';
    g.id = 'bkR';
    g.textContent = '이 백업으로 바꾸기';
    box.append(p, g);
    g.onclick = () => Lib.backup.restore(b);
  });
};
feature({
  id: 'backup',
  needs: ['file', 'backup'],
  name: '백업과 복원',
  commands: [
    { id: 'backup', name: '백업과 복원', group: '보기와 그 밖', after: 'font', run: () => backupPanel() },
    { id: 'reset', run: () => resetAll() },
  ],
  settings: [
    { id: 'backup', name: '백업과 복원', value: () => (bk ? '마지막 ' + String(bk).slice(5, 10) : '') },
    { id: 'reset', name: '예시 노트로 되돌리기', section: 'etc', when: () => !DV },
  ],
});
