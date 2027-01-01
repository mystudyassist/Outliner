/* EPUB 성경에서 절 읽기. 성경 원문 창(scripture.js)이 부른다 */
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
// 절은 <span id="chapter2_verse3">, 책 번호는 biblechapternav19 같은 링크로 안다. 책 이름은 보지 않는다
// 옛 모양(2013년 무렵): 절은 <a id="chapter2_verse3">, 책은 파일 이름(005_GE-split3.xhtml)의 약호로 안다
const EPUB_V = /^chapter(\d+)_verse(\d+)$/;
const EPUB_SKIP = 'header, .w_navigation, .groupFootnote, .pageNum, .w_ch, .ss, .sd, a[href*="#footnote"], script, style'; // ss: 히브리어 글자와 시편 권 제목, sd: 끝 안내문
const EPUB_OLD_SKIP = '.st, .w_ch, .w_biblebookname, script, style'; // st: 책 제목
const EPUB_BOOKS =
  'GE EX LE NU DE JOS JG RU 1SA 2SA 1KI 2KI 1CH 2CH EZR NE ES JOB PS PR EC CA ISA JER LA EZE DA HOS JOE AM OB JON MIC NAH HAB ZEP HAG ZEC MAL MT MR LU JO AC RO 1CO 2CO GA EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JO 2JO 3JO JUDE RE'.split(
    ' ',
  );
const epubPage = (html, V, name = '') => {
  if (!/id="chapter\d+_verse\d+"/.test(html)) return;
  let b = +html.match(/href="bible(?:chapter|verse)nav(\d+)(?:_\d+)?\.x?html"/)?.[1] - 1;
  const old = !(b >= 0 && b < 66);
  if (old) b = EPUB_BOOKS.indexOf(name.match(/(?:^|\/)\d+_([0-9A-Z]+)(?:-split\d+)?\.x?html$/i)?.[1].toUpperCase());
  if (!(b >= 0 && b < 66)) return;
  const body = new DOMParser().parseFromString(html, 'text/html').body,
    M = new Map(),
    isV = x => (x.localName === 'span' || (old && x.localName === 'a')) && x.id.match(EPUB_V);
  body.querySelectorAll(old ? EPUB_OLD_SKIP : EPUB_SKIP).forEach(x => x.remove());
  // 옛 모양: 절 사이의 제목(히브리어 글자, 마가 16장의 맺음말)부터 다음 절까지는 뺀다
  if (old)
    body
      .querySelectorAll('.ss, .sd')
      .forEach(x => x.replaceWith(Object.assign(body.ownerDocument.createElement('hr'), { className: 'cut' })));
  const first = [...body.querySelectorAll(old ? 'span[id], a[id]' : 'span[id]')].map(isV).find(Boolean),
    w = document.createTreeWalker(body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let k = b * 1e6 + first[1] * 1000, // 첫 절 앞의 글. 시편에서는 머리글(0절)이다
    cut = false,
    n;
  const add = t => cut || M.set(k, (M.get(k) || '') + t);
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) {
      if (old && /\*\s*$/.test(n.data)) {
        add(n.data.replace(/\*\s*$/, '')); // 요 7:52 끝의 *. 그 뒤 안내 글은 다음 절까지 뺀다
        cut = k % 1000 > 0;
      } else if (!(n.parentNode.localName === 'sup' && +n.data === k % 1000)) add(n.data);
      continue;
    }
    const m = isV(n);
    if (m) ((k = b * 1e6 + m[1] * 1000 + +m[2]), (cut = false));
    else if (n.className === 'cut') cut = k % 1000 > 0;
    else if (/^(p|div|br|li|h\d)$/.test(n.localName)) add(' ');
  }
  for (const [i, t] of M) {
    const s = t
      .replace(/\u200b/g, '')
      .replace(/[\s\u00a0]+/g, ' ')
      .trim();
    if (s && (i % 1000 || b === 18) && !(i in V)) V[i] = s;
  }
};
// EPUB 하나 -> { 책*1e6+장*1000+절: 본문 }. 절 표시가 없는 EPUB이면 빈 것
const epubBible = async buf => {
  const z = zipOpen(buf),
    V = {};
  let i = 0;
  for (const n of z.names) {
    if (!/\.x?html$/i.test(n) || /(^|\/)bible\w*nav/.test(n)) continue;
    epubPage(await z.read(n), V, n);
    if (++i % 100 === 0) await new Promise(r => setTimeout(r)); // 화면이 멈추지 않게 쉰다
  }
  return V;
};
