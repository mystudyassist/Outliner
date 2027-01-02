/* 기능 등록: 새 기능은 js/features/ 아래 파일 하나로 만들고 feature({...})를 한 번 부른다.
   필요한 것만 적으면 된다. 자세한 설명은 dev/기능 만들기.md
   이 파일은 명령, 메뉴, 설정 같은 목록이 모두 만들어진 뒤에 불러온다 */
const FEATURES = [],
  SKIPPED = []; // 쓸 부품(needs)이 없어 빠진 기능
// 기능이 쓸 부품이 모두 있는지. 없으면 그 기능은 등록하지 않는다
const needsMet = f => {
  const miss = (f.needs || []).filter(n => !Lib[n]);
  if (miss.length) SKIPPED.push(`${f.id} (${miss.join(', ')} 없음)`);
  return !miss.length;
};
// list에서 id가 after인 줄 바로 뒤에 넣는다. 없으면 맨 끝
const putAfter = (list, item, after, idOf = x => x?.id) => {
  const i = after === undefined ? -1 : list.findIndex(x => idOf(x) === after);
  i < 0 ? list.push(item) : list.splice(i + 1, 0, item);
};
const feature = f => {
  if (!needsMet(f)) return;
  if (FEATURES.some(x => x.id === f.id)) throw new Error(`기능 이름이 겹칩니다: ${f.id}`);
  for (const c of f.commands || []) if (A[c.id]) throw new Error(`명령 이름이 겹칩니다: ${c.id}`);
  FEATURES.push(f);
  for (const c of f.commands || []) {
    A[c.id] = c.run;
    if (c.icon) I[c.id] = c.icon;
    if (c.alias) ALIAS[c.id] = c.alias;
    if (c.group) {
      const row = [c.id, c.name, c.mac, c.win];
      putAfter((CMDS[c.group] ||= []), row, c.after, x => x[0]);
      ALLC.push(row);
    }
    if (c.slash)
      putAfter(SLASH, [c.id, c.slash.name || c.name, c.slash.icon || c.id, c.slash.words || ''], c.slash.after, x => x[0]);
  }
  for (const x of f.nodeMenu || []) putAfter(NODE_MENU, x, x.after);
  for (const x of f.mainMenu || []) putAfter(MAIN_MENU, x, x.after);
  for (const x of f.settings || []) putAfter(SETTINGS[x.section || 'data'], x, x.after);
  Object.assign(HL, f.highlights);
  Object.assign(TRIGS, f.triggers);
  Object.assign(NEWS, f.news);
  FILTERS.push(...(f.filters || []));
  MARKS.push(...(f.marks || []));
  JUMPS.push(...(f.jumps || []));
  OFFERS.push(...(f.offers || []));
  DECOR.push(...(f.decor || []));
  TAPS.push(...(f.taps || []));
  RENDERS.push(...(f.renders || []));
  LIBRARY.push(...(f.library || []));
  for (const k in f.hears) (HEARS[k] ||= []).push(f.hears[k]);
  PAGES.push(...(f.pages || []));
  TOPS.push(...(f.tops || []));
  if (f.load) LOADS.push(f.load);
  if (f.start) STARTS.push(f.start);
  if (f.css) {
    const e = document.createElement('style');
    e.textContent = f.css;
    document.head.append(e);
  }
};
