// 성구 인식: 글에서 "창 2:25", "창세기 2장 25절", "창 2:20-25, 28; 3:1" 같은 표기를 찾는다.
const Bible = (() => {
  // 책마다: 표시용 줄임말 | 다른 표기들
  const src = `창|창세기|창세;출|출애굽기|탈출기|탈출;레|레위기;민|민수기;신|신명기;수|여호수아;삿|사사기|재판관기|판;룻|룻기;삼상|사무엘상|사무엘 상|사무엘 첫째|삼첫;삼하|사무엘하|사무엘 하|사무엘 둘째|삼둘;왕상|열왕기상|열왕상|열왕기 상|열왕 상|열왕 첫째|왕첫;왕하|열왕기하|열왕하|열왕기 하|열왕 하|열왕 둘째|왕둘;대상|역대상|역대기상|역대기 상|역대 상|역대 첫째|역상|대첫;대하|역대하|역대기하|역대기 하|역대 하|역대 둘째|역하|대둘;라|에스라|스;느|느헤미야;더|에스더;욥|욥기;시|시편;잠|잠언;전|전도서;아|아가|솔로몬의 노래|솔로몬의노래|노;사|이사야;렘|예레미야;애|예레미야애가|예레미야 애가|애가;겔|에스겔;단|다니엘;호|호세아;욜|요엘;암|아모스;옵|오바댜|오바디야;욘|요나;미|미가;나|나훔|훔;합|하박국;습|스바냐;학|학개;슥|스가랴;말|말라기;마|마태복음|마태;막|마가복음|마가;눅|누가복음|누가|누;요|요한복음|요한;행|사도행전|사도;롬|로마서|로마|로;고전|고린도전서|고린도 전서|고린도 첫째|고린도전|고첫;고후|고린도후서|고린도 후서|고린도 둘째|고둘;갈|갈라디아서|갈라디아;엡|에베소서|에베소;빌|빌립보서|빌립보;골|골로새서|골로새;살전|데살로니가전서|데살로니가 전서|데살로니가 첫째|데첫;살후|데살로니가후서|데살로니가 후서|데살로니가 둘째|데둘;딤전|디모데전서|디모데 전서|디모데 첫째|디첫;딤후|디모데후서|디모데 후서|디모데 둘째|디둘;딛|디도서|디도;몬|빌레몬서|빌레몬;히|히브리서|히브리;약|야고보서|야고보|야;벧전|베드로전서|베드로 전서|베드로 첫째|베첫;벧후|베드로후서|베드로 후서|베드로 둘째|베둘;요1|요일|요한1서|요한 1서|요한일서|요한 일서|요한 첫째|요첫;요2|요이|요한2서|요한 2서|요한이서|요한 이서|요한 둘째|요둘;요3|요삼|요한3서|요한 3서|요한삼서|요한 삼서|요한 셋째|요셋;유|유다서|유다;계|요한계시록|요한 계시록|계시록|계시`;
  const id = {}, full = new Set(), one = new Set();
  src.split(';').forEach((l, i) => l.split('|').forEach((n, j) => { id[n] = i; if (j && n.length > 2) full.add(n); }));
  for (const n of ['옵', '몬', '요2', '요3', '유']) one.add(id[n]);
  const names = Object.keys(id).sort((a, b) => b.length - a.length).join('|');
  const R = '\\s*[-–—~∼～]\\s*', J = '[ㄱ-ㅎ]?', V = `\\d{1,3}${J}(?:${R}\\d{1,3}(?:\\s*:\\s*\\d{1,3})?${J})?`;
  const VL = `${V}(?:\\s*,\\s*${V}(?!\\s*[:\\d장편]))*`;
  const CV = `\\d{1,3}\\s*(?::\\s*${VL}|[장편](?:\\s*${V}\\s*절(?:\\s*,\\s*${V}\\s*절)*)?)`;
  const make = loose => new RegExp(`(?<![가-힣A-Za-z0-9])(${names})(\\s*)(${CV}(?:\\s*[;,]\\s*\\d{1,3}\\s*:\\s*${VL})*${loose ? '|\\d{1,3}' : '|\\d{1,3}(?![\\d,.:]|\\s*[가-힣])'})`, 'g');
  const strict = make(false), loose = make(true);
  const body = (b, s) => {
    const out = [];
    let ch = 0;
    if (!/[:장편]/.test(s)) { const n = +s; return one.has(b) ? [[1000 + n, 1000 + n]] : [[n * 1000, n * 1000 + 999]]; }
    for (let p of s.replace(/[\sㄱ-ㅎ]/g, '').replace(/절/g, '').split(/[;,]/)) {
      let m = p.match(/^(\d+)(?::|[장편])(.*)$/);
      if (m) { ch = +m[1]; p = m[2]; if (!p) { out.push([ch * 1000, ch * 1000 + 999]); continue; } }
      m = p.match(/^(\d+)(?:[-–—~∼～](\d+)(?::(\d+))?)?$/);
      if (!m) continue;
      const a = ch * 1000 + +m[1], z = m[3] ? +m[2] * 1000 + +m[3] : m[2] ? ch * 1000 + +m[2] : a;
      out.push([a, Math.max(a, z)]);
    }
    return out;
  };
  // 결과: [{s, e, b, r:[[from,to]...], x:원문}]
  const find = (text, isQuery) => {
    const out = [];
    for (const m of text.matchAll(isQuery ? loose : strict)) {
      // 장 번호만 있을 때, 글 안에서는 책 이름을 다 쓴 경우만 인정한다 ("시 23" 같은 우연을 피함)
      if (!isQuery && /^\d+$/.test(m[3]) && !full.has(m[1])) continue;
      const r = body(id[m[1]], m[3]);
      if (r.length) out.push({ s: m.index, e: m.index + m[0].length, b: id[m[1]], r, x: m[0] });
    }
    return out;
  };
  // 책 이름 없이 괄호에 적은 "(1:18-25)". 책은 노트의 상위 노드로 정한다
  const BR = new RegExp(`\\(\\s*(\\d{1,3}\\s*:\\s*${VL}(?:\\s*[;,]\\s*\\d{1,3}\\s*:\\s*${VL})*)\\s*[-–—]?\\s*\\)`, 'g');
  const short = src.split(';').map(l => l.split('|')[0]);
  const bare = text => { const o = []; if (/\(\s*\d+\s*:/.test(text)) for (const m of text.matchAll(BR)) { const r = body(-1, m[1]); if (r.length) o.push({ s: m.index + 1, e: m.index + m[0].length - 1, r, v: m[1] }); } return o; };
  const book = name => { const n = name.trim(); return n.length > 1 && id[n] !== undefined ? id[n] : null; };
  const meet = (a, q) => a.b === q.b && a.r.some(x => q.r.some(y => x[0] <= y[1] && y[0] <= x[1]));
  const key = n => id[n.replace(/\s+/g, ' ')];
  return { find, meet, bare, book, short, key };
})();
if (typeof module !== 'undefined') module.exports = Bible;
