/* 공용 부품 Lib.data: 라이브러리 자료(성경 원문, 스트롱 자료 등)를 저장하고 알린다.
   자료마다 부품이 Lib.data.kind(이름, { ... })를 한 번 부른다. 저장 자리는 IndexedDB meta의 이름+'I'(정보)와 이름(본문 JSON 글).
   저장하면 이 창(tell), 다른 창(chan), 드라이브(DV)에 알린다. 다른 창이나 기기에서 바뀌면 그 자료의 load를 다시 부르고 tell한다.
   드라이브 동기화(drive.js)는 window.__app.kinds()로 자료 목록을 받아 자료마다 파일 하나로 맞춘다 */
const DATA = new Map();
// 이름 k, o: { name: 보이는 이름, drive: 드라이브 파일 표시(한 글자, 바꾸지 않는다), ok(i, V): 받은 본문이 온전한지,
//   load(): 저장한 것을 읽어 메모리에 둔다(tell은 이 부품이 한다), info(): 지금 메모리의 정보(저장소가 없을 때 씀) }
const dataKind = (k, o) => {
  if (DATA.has(k)) throw new Error(`자료 이름이 겹칩니다: ${k}`);
  DATA.set(k, { k, ...o });
  NEWS[k] ||= () => dataLoad(k).catch(() => 0); // 다른 창에서 바뀜
};
const dataLoad = async k => {
  await DATA.get(k).load();
  tell(k);
};
// 저장하고 알린다. i: 정보({ none: 1 }이면 지움), V: 본문 글(없으면 null), put(i): 새 정보를 받아 메모리를 바꾼다
const dataSave = async (k, i, V, put) => {
  const d = DATA.get(k),
    p = idb ? (await Store.lib(k))?.i : d.info?.();
  i = { ...i, id: uid(), at: Math.max(Date.now(), (p?.at || 0) + 1) };
  if (idb) await Store.setLib(k, i, V || null);
  put?.(i);
  tell(k);
  chan?.postMessage(k);
  if (DV) DV.lib ? DV.lib(k) : DV[k]?.();
  return i;
};

if (typeof lib === 'function')
  lib('data', {
    kind: dataKind,
    has: k => DATA.has(k),
    // 드라이브가 쓰는 목록: [{ k, name, drive, ok }]
    kinds: () => [...DATA.values()].map(({ k, name, drive, ok }) => ({ k, name, drive, ok })),
    get: (k, full) => (idb ? Store.lib(k, full) : Promise.resolve(null)),
    load: dataLoad,
    save: dataSave,
  });
