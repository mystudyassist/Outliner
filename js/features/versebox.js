/* 성구 검색: 본문과 원어를 결과 맨 위에, 책 › 장 › 절 고르기 */
const refOf = k => Lib.bible.ref(k);
const bodyOf = k => {
    try {
      const v = Lib.bible.verses({ b: Math.floor(k / 1e6), r: [[k % 1e6, k % 1e6]] });
      return (v && v.body) || '';
    } catch {
      return '';
    }
  },
  kjv = k =>
    Lib.strong?.body?.V[k]
      ?.replace(/<[^>]*>|\{[^}]*\}/g, '')
      .replace(/\s+/g, ' ')
      .trim() || '';
const lastV = (b, c) => {
  const at = b * 1e6 + c * 1000;
  for (let v = 176; v; v--)
    if (
      (Lib.strong?.body && at + v in Lib.strong?.body.V) ||
      (Lib.bible.text && at + v in Lib.bible.text.V) ||
      (!Lib.bible.text && Lib.bible.vi?.m.has(at + v))
    )
      return v;
  return 0;
};
let vNow = '',
  vGen = -1,
  vOpen = new Map();
// 검색어가 성구 하나뿐일 때만 보인다. 여러 절이면 접어 둔다
const vKeys = () => {
  if (!Q || Q.rf.length !== 1 || Lib.bible.find(q, true).length !== 1) return null;
  const f = Lib.bible.find(q, true)[0];
  if ((q.slice(0, f.s) + q.slice(f.e)).replace(/[\s()]/g, '')) return null;
  const o = [];
  for (const [a, z] of f.r) {
    const c0 = Math.floor(a / 1000),
      c1 = Math.floor(z / 1000);
    for (let c = c0; c <= c1 && o.length < 400; c++) {
      const to = Math.min(c === c1 ? z % 1000 : 999, lastV(f.b, c));
      for (let v = c === c0 ? a % 1000 || 1 : 1; v <= to; v++) o.push(f.b * 1e6 + c * 1000 + v);
    }
  }
  return o.length ? o : null;
};
// 스트롱 번호(G5257, h430, #G26)면 G5257 꼴로. 한글 자판에서 친 ㅎ5257, ㅗ430도 알아본다
const codeOf = s => {
  const m = s.trim().match(/^#?([hgㅎㅗ])0*([1-9]\d{0,3})$/i);
  return m ? ({ ㅎ: 'G', ㅗ: 'H' }[m[1]] || m[1].toUpperCase()) + m[2] : '';
};
// 다르게 친 번호(#G26, ㅎ26)로도 G26이라고 적은 노드를 찾는다
const codeFilter = w => {
  const c = Lib.strong?.info && codeOf(w).toLowerCase();
  if (!c || c === w) return null;
  const re = new RegExp(`(?<![a-z0-9])${c}(?!\\d)`);
  return n => re.test(text(n).s);
};
const vbox = again => {
  const X = $('vx'),
    sig = Q && (Q.rf.length === 1 || (Lib.strong?.info && codeOf(q))) ? q : '';
  if (!sig) {
    if (vNow) {
      vNow = '';
      X.hidden = true;
      X.replaceChildren();
    }
    return;
  }
  if (!again && vNow === sig && (Lib.bible.text || vGen === gen)) return;
  if (vNow !== sig) vOpen = new Map();
  vNow = sig;
  vGen = gen;
  if (Lib.strong?.info && !Lib.strong?.body) Lib.strong?.loadBody();
  const K = vKeys(),
    code = codeOf(q);
  X.hidden = true;
  X.replaceChildren();
  if (!K && !(code && Lib.strong?.body?.E[code])) return;
  const flip = (b, id, def, make) => {
    let box = null;
    const set = on => {
      vOpen.set(id, on);
      b.setAttribute('aria-expanded', on);
      if (on && !box) {
        box = make();
        b.after(box);
      }
      if (box) box.hidden = !on;
    };
    b.onclick = () => set(b.getAttribute('aria-expanded') !== 'true');
    set(vOpen.get(id) ?? def);
  };
  const word = (k, c, ws) => {
    const E = Lib.strong?.body.E[c] || [],
      b = el('button', 'w');
    b.append(
      el('span', '', ws.map(w => w.replace(/^(?:of the|of|the|unto|to the|in the) (?=\S)/i, '')).join(' … ')),
      Object.assign(el('span', '', E[0] || ''), { lang: c[0] === 'H' ? 'he' : 'el' }),
      el('small', '', c),
      el('i', '', E[2] || E[3] || ''),
    );
    return [b, () => detail(c)];
  };
  const detail = (c, page) => {
    const E = Lib.strong?.body.E[c] || [],
      o = el('div', page ? 'pg' : 'o'),
      U = Lib.strong?.uses(c),
      L = el('div');
    let g = '',
      n = page ? 5 : 20;
    if (page) {
      const h = el('p', 'hw');
      h.append(
        Object.assign(el('b', '', E[0] || ''), { lang: c[0] === 'H' ? 'he' : 'el' }),
        el('span', '', E[1] || ''),
        el('small', '', c),
      );
      o.append(h);
    }
    o.append(el('p', '', E[2] || E[3] || '정의가 없습니다.'));
    if (!page) o.append(el('p', 'd', [c, E[1] && `음역 ${E[1]}`, E[4] && `어원 ${E[4]}`].filter(Boolean).join(' · ')));
    else if (E[4]) {
      const p = el('p', 'd', '어원 ');
      let i = 0;
      for (const m of E[4].matchAll(/\b[HG]\d+\b/g)) {
        const k = codeOf(m[0]);
        if (!Lib.strong?.body.E[k]) continue;
        const b = el('button', 'lk', m[0]);
        b.onclick = () => goVerse(k);
        p.append(E[4].slice(i, m.index), b);
        i = m.index + m[0].length;
      }
      p.append(E[4].slice(i));
      o.append(p);
    }
    if (E[2] && E[3]) o.append(el('p', 'd', E[3]));
    for (const x of E[5] || []) {
      const p = el('p', 'n');
      let i = 0;
      for (const m of x.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
        p.append(
          x.slice(i, m.index),
          Object.assign(el('a', '', m[1]), { href: m[2], target: '_blank', rel: 'noopener noreferrer' }),
        );
        i = m.index + m[0].length;
      }
      p.append(x.slice(i));
      o.append(p);
    }
    const G = el('div', 'g'),
      top = U.G.slice(0, 8),
      draw = () => {
        for (const b of G.children) {
          b.classList.toggle('on', b.dataset.g === g);
          b.setAttribute('aria-pressed', b.dataset.g === g);
        }
        const l = U.l.filter(x => !g || x.g.includes(g));
        L.replaceChildren(
          ...l.slice(0, n).map(({ k }) => {
            const u = el('button', 'u'),
              t = bodyOf(k) || kjv(k),
              hi = Lib.strong?.body.H[c]?.[k] || [];
            u.append(el('b', '', refOf(k)));
            let s = t;
            for (const w of hi) {
              const j = s.indexOf(w);
              if (j < 0) continue;
              u.append(s.slice(0, j), el('mark', '', w));
              s = s.slice(j + w.length);
            }
            u.append(s);
            u.onclick = () => goVerse(refOf(k));
            return u;
          }),
        );
        if (l.length > n) {
          const m = el('button', 'f', `${(l.length - n).toLocaleString()}곳 더 보기`);
          m.onclick = () => {
            n += 50;
            draw();
          };
          L.append(m);
        }
      };
    for (const [w, x] of [['', U.l.length], ...top]) {
      const b = el('button', 'pill', `${w || '전체'} ${x.toLocaleString()}`);
      b.dataset.g = w;
      b.onclick = () => {
        g = w;
        n = page ? 5 : 20;
        draw();
      };
      G.append(b);
    }
    o.append(G, L);
    draw();
    return o;
  };
  const verse = (k, one) => {
    const f = document.createDocumentFragment(),
      t = bodyOf(k) || kjv(k),
      p = el('p', 'v'),
      W = Lib.strong?.body?.V[k] ? Lib.strong?.words(Lib.strong?.body.V[k]) : null;
    p.append(el('b', '', refOf(k)), t);
    if (t || W) f.append(p);
    const list = () => {
      const d = el('div');
      for (const [c, ws] of W) {
        const [b, m] = word(k, c, ws);
        d.append(b);
        flip(b, k + c, false, m);
      }
      return d;
    };
    if (W?.size) {
      const b = el('button', 'f', `원어 ${W.size}개`);
      f.append(b);
      flip(b, k, one && innerWidth > 700, list);
    }
    return f;
  };
  if (!K) X.append(detail(code, true));
  else if (K.length === 1) X.append(verse(K[0], true));
  else {
    const b = el('button', 'f', `본문${Lib.strong?.body ? '과 원어' : ''} · ${K.length}절`);
    X.append(b);
    flip(b, 'all', false, () => {
      const d = el('div');
      for (const k of K) d.append(verse(k, false));
      return d;
    });
  }
  X.hidden = !X.childNodes.length;
};
const goVerse = s => {
  $('q').value = s;
  document.body.classList.add('finding');
  search(s);
};
// 책 → 장 → 절 고르기
const versePick = () => {
  const D = $('versep'),
    f = Lib.bible.find($('q').value, true)[0];
  let b = null,
    c = 0;
  const grid = (n, on, f) => {
      const g = el('div', 'vg');
      for (let i = 1; i <= n; i++) {
        const x = el('button', i === on ? 'on' : '', i);
        x.onclick = () => f(i);
        g.append(x);
      }
      return g;
    },
    done = s => {
      D.close();
      goVerse(s);
    },
    now = f ? [f.b, Math.floor(f.r[0][0] / 1000), f.r[0][0] % 1000] : [];
  const toC = i => {
      b = i;
      c = 0;
      if (Lib.bible.CHS[b] === 1) return toV(1);
      draw();
    },
    toV = i => {
      c = i;
      if (!lastV(b, c)) return done(`${Lib.bible.short[b]} ${Lib.bible.CHS[b] === 1 ? c : c + '장'}`);
      draw();
    };
  const draw = () => {
    D.replaceChildren();
    if (b === null) {
      for (const [t, x, y] of [
        ['히브리어 성경', 0, 39],
        ['그리스어 성경', 39, 66],
      ]) {
        const g = el('div', 'vg');
        Lib.bible.short.slice(x, y).forEach((n, i) => {
          const e = el('button', x + i === now[0] ? 'on' : '', n);
          e.onclick = () => toC(x + i);
          g.append(e);
        });
        D.append(el('h3', '', t), g);
      }
    } else {
      const H = el('div', 'vh'),
        k = el('button', '', '‹');
      k.title = '뒤로';
      k.onclick = () => {
        if (c && Lib.bible.CHS[b] > 1) c = 0;
        else ((b = null), (c = 0));
        draw();
      };
      H.append(k, el('span', '', Lib.bible.short[b] + (c ? ` ${c}장` : '')));
      if (c) {
        const a = el('button', 'pill', '장 전체');
        a.onclick = () => done(`${Lib.bible.short[b]} ${c}장`);
        H.append(a);
      }
      D.append(
        H,
        c
          ? grid(lastV(b, c), b === now[0] && c === now[1] ? now[2] : 0, v => done(`${Lib.bible.short[b]} ${c}:${v}`))
          : grid(Lib.bible.CHS[b], b === now[0] ? now[1] : 0, toV),
      );
    }
    rePop(D);
    (D.querySelector('.on') || D.querySelector('.vg button'))?.focus();
  };
  if (Lib.strong?.info && !Lib.strong?.body) Lib.strong?.loadBody();
  if (Lib.bible.text === null && !Lib.bible.vi) Lib.bible.index();
  hideDate();
  D.showModal();
  popAt(D, $('vsB').getBoundingClientRect(), true);
  draw();
};
$('versep').addEventListener('click', e => {
  if (e.target === $('versep')) $('versep').close();
});
$('vsB').onclick = () => A.verseQ();

feature({
  id: 'versebox',
  needs: ['bible'], // 스트롱(Lib.strong)은 있으면 쓴다
  name: '성구 검색',
  commands: [{ id: 'verseQ', name: '성구 검색', group: '이동과 검색', after: 'dateQ', run: () => versePick() }],
  filters: [codeFilter],
  renders: [() => vbox()],
  hears: { bible: () => vbox(true), strong: () => vbox(true) },
});
