/* 공용 부품(Lib) 등록소. js/lib/ 아래 파일이 lib('이름', { ... })를 한 번 부른다.
   기능은 Lib.이름.함수로 쓰고, feature({ needs: ['이름'] })에 적는다. 부품이 없으면 그 기능만 빠진다.
   부품이 다른 부품을 쓰면 lib('이름', { ... }, ['다른 부품'])으로 적는다. 그 부품이 없으면 이 부품도 없는 것으로 친다.
   바탕(core, ui)은 부품이 없어도 돌아가야 하므로 Lib.이름?.함수로 쓴다. 자세한 설명은 dev/기능 만들기.md */
const Lib = {},
  LIB_OFF = []; // 쓸 부품이 없어 빠진 부품
const lib = (name, parts, needs = []) => {
  if (Lib[name]) throw new Error(`부품 이름이 겹칩니다: ${name}`);
  const miss = needs.filter(n => !Lib[n]);
  if (miss.length) return void LIB_OFF.push(`${name} 부품 (${miss.join(', ')} 없음)`);
  Lib[name] = parts;
};
