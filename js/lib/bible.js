/* 공용 부품 Lib.bible: 성구 알아보기, 성경 원문(읽기·저장), 노트에서 찾은 성구 색인, 성구 본문 꺼내기.
   기능은 Lib.bible.이름으로 쓰고 feature({ needs: ['bible'] })에 적는다. 바탕(core, ui)은 Lib.bible?.로 쓴다.
   이 파일 맨 바깥 이름(Bible, BX 등)은 이 파일 안에서만 쓴다(시험 스크립트는 그대로 읽는다). dev/check.js가 살핀다 */
// 성구 알아보기: 글에서 "창 2:25", "창세기 2장 25절", "창 2:20-25, 28; 3:1" 같은 표기를 찾는다.
const Bible = (() => {
  // 책마다: 표시용 줄임말 | 다른 표기들
  const src = `창|창세기|창세;출|출애굽기|탈출기|탈출;레|레위기;민|민수기;신|신명기;수|여호수아;삿|사사기|재판관기|판;룻|룻기;삼상|사무엘상|사무엘 상|사무엘 첫째|삼첫;삼하|사무엘하|사무엘 하|사무엘 둘째|삼둘;왕상|열왕기상|열왕상|열왕기 상|열왕 상|열왕 첫째|왕첫;왕하|열왕기하|열왕하|열왕기 하|열왕 하|열왕 둘째|왕둘;대상|역대상|역대기상|역대기 상|역대 상|역대 첫째|역상|대첫;대하|역대하|역대기하|역대기 하|역대 하|역대 둘째|역하|대둘;라|에스라|스;느|느헤미야;더|에스더;욥|욥기;시|시편;잠|잠언;전|전도서;아|아가|솔로몬의 노래|솔로몬의노래|노;사|이사야;렘|예레미야;애|예레미야애가|예레미야 애가|애가;겔|에스겔;단|다니엘;호|호세아;욜|요엘;암|아모스;옵|오바댜|오바디야;욘|요나;미|미가;나|나훔|훔;합|하박국;습|스바냐;학|학개;슥|스가랴;말|말라기;마|마태복음|마태;막|마가복음|마가;눅|누가복음|누가|누;요|요한복음|요한;행|사도행전|사도;롬|로마서|로마|로;고전|고린도전서|고린도 전서|고린도 첫째|고린도전|고첫;고후|고린도후서|고린도 후서|고린도 둘째|고둘;갈|갈라디아서|갈라디아;엡|에베소서|에베소;빌|빌립보서|빌립보;골|골로새서|골로새;살전|데살로니가전서|데살로니가 전서|데살로니가 첫째|데첫;살후|데살로니가후서|데살로니가 후서|데살로니가 둘째|데둘;딤전|디모데전서|디모데 전서|디모데 첫째|디첫;딤후|디모데후서|디모데 후서|디모데 둘째|디둘;딛|디도서|디도;몬|빌레몬서|빌레몬;히|히브리서|히브리;약|야고보서|야고보|야;벧전|베드로전서|베드로 전서|베드로 첫째|베첫;벧후|베드로후서|베드로 후서|베드로 둘째|베둘;요1|요일|요한1서|요한 1서|요한일서|요한 일서|요한 첫째|요첫;요2|요이|요한2서|요한 2서|요한이서|요한 이서|요한 둘째|요둘;요3|요삼|요한3서|요한 3서|요한삼서|요한 삼서|요한 셋째|요셋;유|유다서|유다;계|요한계시록|요한 계시록|계시록|계시`;
  const id = {},
    full = new Set(),
    one = new Set();
  src.split(';').forEach((l, i) =>
    l.split('|').forEach((n, j) => {
      id[n] = i;
      if (j && n.length > 2) full.add(n);
    }),
  );
  for (const n of ['옵', '몬', '요2', '요3', '유']) one.add(id[n]);
  const names = Object.keys(id)
    .sort((a, b) => b.length - a.length)
    .join('|');
  const R = '\\s*[-–—~∼～]\\s*',
    J = '[ㄱ-ㅎ]?',
    V = `\\d{1,3}${J}(?:${R}\\d{1,3}(?:\\s*:\\s*\\d{1,3})?${J})?`;
  const VL = `${V}(?:\\s*,\\s*${V}(?!\\s*[:\\d장편]))*`;
  const CV = `\\d{1,3}\\s*(?::\\s*${VL}|[장편](?:\\s*${V}\\s*절(?:\\s*,\\s*${V}\\s*절)*)?)`;
  const make = loose =>
    new RegExp(
      `(?<![가-힣A-Za-z0-9])(${names})(\\s*)(${CV}(?:\\s*[;,]\\s*\\d{1,3}\\s*:\\s*${VL})*${loose ? '|\\d{1,3}' : '|\\d{1,3}(?![\\d,.:]|\\s*[가-힣])'})`,
      'g',
    );
  const strict = make(false),
    loose = make(true);
  const body = (b, s) => {
    const out = [];
    let ch = 0;
    if (!/[:장편]/.test(s)) {
      const n = +s;
      return one.has(b) ? [[1000 + n, 1000 + n]] : [[n * 1000, n * 1000 + 999]];
    }
    for (let p of s
      .replace(/[\sㄱ-ㅎ]/g, '')
      .replace(/절/g, '')
      .split(/[;,]/)) {
      let m = p.match(/^(\d+)(?::|[장편])(.*)$/);
      if (m) {
        ch = +m[1];
        p = m[2];
        if (!p) {
          out.push([ch * 1000, ch * 1000 + 999]);
          continue;
        }
      }
      m = p.match(/^(\d+)(?:[-–—~∼～](\d+)(?::(\d+))?)?$/);
      if (!m) continue;
      const a = ch * 1000 + +m[1],
        z = m[3] ? +m[2] * 1000 + +m[3] : m[2] ? ch * 1000 + +m[2] : a;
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
  const bare = text => {
    const o = [];
    if (/\(\s*\d+\s*:/.test(text))
      for (const m of text.matchAll(BR)) {
        const r = body(-1, m[1]);
        if (r.length) o.push({ s: m.index + 1, e: m.index + m[0].length - 1, r, v: m[1] });
      }
    return o;
  };
  const book = name => {
    const n = name.trim();
    return n.length > 1 && id[n] !== undefined ? id[n] : null;
  };
  const meet = (a, q) => a.b === q.b && a.r.some(x => q.r.some(y => x[0] <= y[1] && y[0] <= x[1]));
  const key = n => id[n.replace(/\s+/g, ' ')];
  return { find, meet, bare, book, short, key };
})();

// 성경 노트의 모양: 책 › N장(편) › (소제목) › "본문 (창 14:1)" 또는 "13 본문". 책 노드 아래에 있는 것만 본문으로 본다
const VEND = /\s*\(\s*([가-힣][가-힣0-9 ]*?)\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\)\s*$/;
let VI = null;
const verseOf = (n, bk, ch) => {
  const p = text(n)
      .p.replace(/\u00a0/g, ' ')
      .trim(),
    z = p.match(VEND);
  if (z && Bible.key(z[1]) === bk && (ch === null || +z[2] === ch)) return [+z[2], +z[3]];
  const a = !z && ch !== null && p.match(/^(\d{1,3})\s+\S/);
  return a && +a[1] ? [ch, +a[1]] : null;
};
const verseIndex = () => {
  const m = new Map(),
    names = {},
    near = new Map(),
    seat = id => {
      const p = N[id].p,
        k = near.get(p);
      return k ? k : 0;
    };
  const go = (id, bk, ch) => {
    const n = N[id];
    if (!n || n.m) return;
    const p = text(n).p.trim();
    if (id !== 'root') {
      const x = Bible.book(p);
      if (x !== null) {
        bk = x;
        ch = null;
        names[bk] ||= p;
      } else if (bk !== null) {
        const c = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/);
        if (c) ch = +c[1];
        else {
          const v = verseOf(n, bk, ch);
          if (v) {
            const k = bk * 1e6 + v[0] * 1000 + v[1],
              o = m.get(k);
            near.set(n.p, (near.get(n.p) || 0) + 1);
            if (o) o.push(id);
            else m.set(k, [id]);
            return;
          }
        }
      }
    }
    for (const c of n.c) go(c, bk, ch);
  };
  go('root', null, null);
  for (const l of m.values()) if (l.length > 1) l.sort((a, b) => seat(b) - seat(a));
  VI = { m, names, gen, at: Date.now() };
  return VI;
};
const trimVerse = (p, v) => {
  p = p.replace(/[\u00a0\u200b]/g, m => (m === '\u200b' ? '' : ' ')).replace(VEND, '');
  if (p.match(/^\d+/)?.[0] === String(v)) p = p.replace(/^\d+\s+/, '');
  for (let i = 0, o; i < 4 && o !== p; i++) {
    o = p;
    p = p.replace(/\s?\[(?!\.\.\.\])[^\[\]]*\]/g, '');
  }
  return p
    .replace(/\s+\]\s*$/, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ +([,.?!])/g, '$1')
    .trim();
};
let BX; // undefined: 읽는 중, null: 없음, { i, V }: V[책*1e6+장*1000+절] = 본문
const loadBX = async () => {
  const x = idb ? await Store.lib('bible', true) : null;
  BX = x && !x.i.none && x.V ? { i: x.i, V: JSON.parse(x.V) } : idb ? null : BX || null;
};
const saveBX = (i, V) =>
  Lib.data.save('bible', i, V && J(V), i => {
    BX = V ? { i, V } : null;
  });
const CHS = [
  50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3,
  3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22,
];
// 책 › N장 › "본문 (창 1:1)", "1 본문", 번호 목록, 또는 절 번호만 있는 제목 아래의 본문. 파일 이름이 "창 1"이나 "창세기"여도 된다
const bibleParse = files => {
  const C = new Map(),
    seat = new Map(),
    fix = [],
    txt = x =>
      x.r
        .map(y => y.t)
        .join('')
        .replace(/[\u00a0\u200b]/g, m => (m === '\u200b' ? '' : ' '))
        .trim(),
    key = s => {
      const k = Bible.key(s.trim());
      return k === undefined ? null : k;
    };
  const put = (b, c, v, t, par) => {
    if (c < 1 || c > CHS[b] || v < (b === 18 ? 0 : 1) || v > 176 || !t) return;
    const k = b * 1e6 + c * 1000 + v;
    seat.set(par, (seat.get(par) || 0) + 1);
    C.has(k) ? C.get(k).push([t, par]) : C.set(k, [[t, par]]);
  };
  const walk = (l, b, c, par) => {
    let num = 0;
    if (b !== null && c === null && CHS[b] === 1) c = 1;
    for (const x of l) {
      const p = txt(x);
      num = x.y === 'num' ? num + 1 : 0;
      const B = Bible.book(p);
      if (B !== null) {
        walk(x.c, B, null, x);
        continue;
      }
      let m = p.match(/^(.*?)\s*(\d{1,3})\s*[장편]$/);
      if (m && m[1] && key(m[1]) !== null) {
        walk(x.c, key(m[1]), +m[2], x);
        continue;
      }
      if (b !== null && (m = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/))) {
        walk(x.c, b, +m[1], x);
        continue;
      }
      const z = p.match(VEND),
        zk = z ? key(z[1]) : null;
      if (zk !== null && (b === null || (zk === b && (c === null || +z[2] === c)))) {
        put(zk, +z[2], +z[3], p, par);
        continue;
      }
      if (zk !== null && zk === b && p.match(/^\d+/)?.[0] === z[3]) {
        put(b, c, +z[3], p, par);
        fix.push([c, b * 1000 + c, +z[3]]);
        continue;
      } // 앞의 절 번호는 맞는데 장 번호만 다르게 적힌 절은 놓인 장을 따른다
      if (b !== null && c !== null && !z) {
        if (/^\d{1,3}$/.test(p) && x.c.length) {
          const k = x.c.map(txt),
            e = k.findIndex(t => VEND.test(t));
          put(b, c, +p, k.slice(0, e < 0 ? 1 : e + 1).join(' '), par);
          continue;
        }
        if ((m = p.match(/^(\d{1,3})(?:\s+|\.\s+)(\S.*)$/s))) {
          put(b, c, +m[1], m[2], par);
          continue;
        }
        if (num) {
          put(b, c, num, p, par);
          continue;
        }
      }
      walk(x.c, b, c, x);
    }
  };
  for (const f of files) {
    const n = f.name.trim(),
      m = n.match(/^(.*?)\s*(\d{1,3})\s*[장편]?$/),
      w = key(n);
    walk(
      f.tree,
      w !== null ? w : m && key(m[1]) !== null ? key(m[1]) : null,
      w === null && m && key(m[1]) !== null ? +m[2] : null,
      f,
    );
  }
  const V = {};
  for (const [k, l] of C) V[k] = l.length > 1 ? l.reduce((a, x) => (seat.get(x[1]) > seat.get(a[1]) ? x : a))[0] : l[0][0];
  return { V, fix: fix.map(([, c, v]) => [c, v]) };
};
const spans1 = l => {
  const o = [];
  for (const v of l) {
    const z = o[o.length - 1];
    z && z[1] === v - 1 ? (z[1] = v) : o.push([v, v]);
  }
  return o.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(', ');
};
// 시편 머리글은 0절로 둔다. v는 머리글(h)까지 센 수
const bibleStat = V => {
  const ch = new Map();
  for (const k in V) {
    const c = Math.floor(k / 1000),
      v = k % 1000;
    ch.has(c) ? ch.get(c).push(v) : ch.set(c, [v]);
  }
  const bs = new Set([...ch.keys()].map(c => Math.floor(c / 1000))),
    noB = [],
    noC = [],
    gap = [];
  CHS.forEach((n, b) => {
    if (!bs.has(b)) return noB.push(Bible.short[b]);
    const l = [];
    for (let c = 1; c <= n; c++) {
      const v = ch.get(b * 1000 + c);
      if (!v) {
        l.push(c);
        continue;
      }
      const s = new Set(v),
        g = [];
      for (let i = 1; i < Math.max(...v); i++) if (!s.has(i)) g.push(i);
      if (g.length) gap.push(`${Bible.short[b]} ${c}:${spans1(g)}`);
    }
    if (l.length) noC.push(`${Bible.short[b]} ${spans1(l)}장`);
  });
  const h = Object.keys(V).filter(k => k % 1000 === 0).length;
  return { b: bs.size, c: ch.size, v: Object.keys(V).length, h, noB, noC, gap };
};
// 성구 하나 -> { label, body } 또는 { label, miss }. 여러 절이면 절마다 앞에 절 번호를 붙이고, 장이 바뀌면 6:9처럼 장도 쓴다(시편 머리글 0절은 번호 없음). 번역본에 없어 '——'로 적힌 절은 여러 절을 넣을 때 건너뛴다
const verses = (f, again) => {
  if (BX === undefined) return null;
  const I = BX ? null : VI && !again ? VI : verseIndex(),
    has = k => (BX ? k in BX.V : I.m.has(k)),
    out = [],
    miss = [],
    lab = [],
    one = f.r.length === 1 && f.r[0][0] === f.r[0][1],
    ch = x => {
      const o = x !== cc;
      cc = x;
      return o ? x + ':' : '';
    };
  let lc = -1,
    bad = false,
    cc = Math.floor(f.r[0][0] / 1000);
  const get = k => {
    if (BX) return has(k) ? trimVerse(BX.V[k], k % 1000) : null;
    const l = I.m.get(k);
    if (!l) return null;
    const id = l[0],
      n = N[id];
    if (!n || n.m) {
      bad = true;
      return null;
    }
    return trimVerse(text(n).p, k % 1000);
  };
  for (const [a, z] of f.r) {
    const c = Math.floor(a / 1000),
      d = Math.floor(z / 1000);
    if (a % 1000 === 0 && (z % 1000 === 999 || f.b !== 18)) return null;
    lab.push(
      `${c === lc ? ', ' : lc < 0 ? '' : '; '}${c === lc ? '' : c + ':'}${a % 1000}${z === a ? '' : '-' + (d === c ? '' : d + ':') + (z % 1000)}`,
    );
    lc = d;
    for (let x = c; x <= d; x++) {
      const from = x === c ? a % 1000 : 1;
      let to = x === d ? z % 1000 : -1;
      if (to < 0)
        for (let v = 176; v; v--)
          if (has(f.b * 1e6 + x * 1000 + v)) {
            to = v;
            break;
          }
      if (to < 0) miss.push(x + '장');
      for (let v = from; v <= to; v++) {
        if (out.length > 80) return null;
        const t = get(f.b * 1e6 + x * 1000 + v);
        !t || (/^[—–-]+$/.test(t) && a === z)
          ? miss.push(`${x}:${v}`)
          : /^[—–-]+$/.test(t) || out.push((v && !one ? ch(x) + v + ' ' : '') + t);
      }
    }
  }
  if (I) {
    if ((bad || miss.length) && !again && (I.gen !== gen || bad)) return verses(f, true);
    if (!Object.keys(I.names).length) return null;
  }
  const label = Bible.short[f.b] + ' ' + lab.join('');
  return miss.length ? { label, miss } : { label, body: out.join(' ') };
};
// 성구 번호(책*1e6+장*1000+절) -> "창 1:1"
const bibleRef = k => `${Bible.short[Math.floor(k / 1e6)]} ${Math.floor(k / 1000) % 1000}:${k % 1000}`;

if (typeof lib === 'function')
  lib(
    'bible',
    {
      // 성구 알아보기
      find: Bible.find,
      meet: Bible.meet,
      bare: Bible.bare,
      book: Bible.book,
      key: Bible.key,
      short: Bible.short,
      ref: bibleRef,
      CHS,
      // 성경 원문. text: undefined 읽는 중, null 없음, { i, V }
      get text() {
        return BX;
      },
      load: () => Lib.data.load('bible'), // 읽고 tell('bible')
      clear: () => {
        BX = null;
      },
      save: saveBX,
      parse: bibleParse,
      stat: bibleStat,
      spans: spans1,
      trim: trimVerse,
      // 노트의 성경 노드에서 찾은 성구 색인
      get vi() {
        return VI;
      },
      index: verseIndex,
      verses,
    },
    ['data'],
  );
if (typeof lib === 'function' && Lib.bible)
  Lib.data.kind('bible', {
    name: '성경 원문',
    drive: 'b',
    ok: (i, V) => Object.keys(V || {}).length === i.v,
    load: loadBX,
    info: () => BX?.i,
  });
if (typeof module !== 'undefined') module.exports = Bible;
