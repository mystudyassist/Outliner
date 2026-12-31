/* 노트 자료와 설정값. 노드: { id, p:부모, t:글, n:메모, c:[자식], d:완료, y:형식, x:접힘, m:미러 원본 } */
// 항목: {id, p:부모, t:글, n:메모, c:[자식], d:완료, y:종류, x:접힘, m:미러 원본}
let N = {},
  star = [],
  hide = false,
  last = { c: 1, h: 3 },
  barH = {},
  keymap = { m: {}, w: {} },
  tagC = {}; // tagC: 태그마다 배경색 번호
const KEY = 'my-outliner-v1';
const mk = (p, o = {}) => ({ id: uid(), p, t: '', n: '', c: [], ...o });
