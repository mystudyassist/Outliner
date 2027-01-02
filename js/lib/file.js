/* 공용 부품 Lib.file: 파일 다루기. zip과 gzip 풀기, 파일 고르기 단추, 진행바.
   파일로 저장은 바탕의 dl(core/download.js)이 한다 */

// zip 안의 파일 이름과, 이름으로 글을 꺼내는 함수
const zipOpen = buf => {
  const d = new DataView(buf),
    u = new Uint8Array(buf),
    at = new Map(),
    dec = new TextDecoder();
  let e = u.length - 22;
  while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('zip이 아님');
  let p = d.getUint32(e + 16, true);
  for (let n = d.getUint16(e + 10, true); n--;) {
    if (d.getUint32(p, true) !== 0x02014b50) throw Error('zip이 깨짐');
    const l = d.getUint16(p + 28, true);
    at.set(dec.decode(u.subarray(p + 46, p + 46 + l)), [
      d.getUint16(p + 10, true),
      d.getUint32(p + 20, true),
      d.getUint32(p + 42, true),
    ]);
    p += 46 + l + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  const read = async name => {
    const [way, size, o] = at.get(name),
      s = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true),
      b = u.subarray(s, s + size);
    if (!way) return dec.decode(b);
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  return { names: [...at.keys()], read };
};
// gzip 바이트 -> 푼 바이트
const gunzipBytes = async b =>
  new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const isGzip = b => b[0] === 31 && b[1] === 139;
// 고른 파일 -> 바이트. gzip이면 풀어서
const fileBytes = async f => {
  const b = new Uint8Array(await f.arrayBuffer());
  return isGzip(b) ? gunzipBytes(b) : b;
};
// 파일 이름에서 확장자를 뺀다(맥의 한글 이름은 NFC로)
const fileBase = f => f.name.normalize('NFC').replace(/\.[^.]+$/, '');

// 파일 고르기 단추(알약 모양 label 안에 숨은 input). 폰은 accept를 두지 않는다(파일이 흐리게 보여 못 고르는 일이 있음)
const pickHtml = ({ id, text, on, multiple, accept }) =>
  `<label class="pill${on ? ' on' : ''}" tabindex="0">${text}<input id="${id}" type="file"${multiple ? ' multiple' : ''}${
    accept && !touch ? ` accept="${accept}"` : ''
  } hidden></label>`;
// 고르면 fn(파일들). 같은 파일을 다시 고를 수 있게 input을 비운다. 아무것도 안 골랐으면 부르지 않는다
const onPick = (id, fn) => {
  $(id).onchange = e => {
    const fs = [...e.target.files];
    e.target.value = '';
    if (fs.length) return fn(fs);
  };
};

// 진행바: 얇은 막대와 %. 처음에는 숨겨 둔다
const barHtml = (id, label) =>
  `<div id="${id}" class="pbar" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" hidden><i><b></b></i><span></span></div>`;
// v는 0~1
const barSet = (el, v) => {
  const p = Math.max(0, Math.min(100, Math.floor(v * 100)));
  el.querySelector('b').style.width = p + '%';
  el.querySelector('span').textContent = p + '%';
  el.setAttribute('aria-valuenow', p);
};

lib('file', {
  zip: zipOpen,
  gunzip: gunzipBytes,
  isGzip,
  bytes: fileBytes,
  base: fileBase,
  pick: pickHtml,
  onPick,
  bar: barHtml,
  setBar: barSet,
});
