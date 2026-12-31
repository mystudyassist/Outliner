/* 스트롱 자료: 파일 읽기, 원어와 쓰인 곳 계산 */
// 자료 파일: { app:'my-outliner-strong', v:1, V:{절:'Let<G3049>{V-PNM-3S} a man<G444>…'}, E:{G5257:[원어, 음역, 정의, 영어 정의, 어원, [설명]]}, H:{G5257:{절:[강조한 낱말]}} }. 절 = 책*1e6+장*1000+절
let SI = null,
  SD = null,
  SDp = null,
  SU = null; // SI: 정보, SD: 본문(성구를 처음 찾을 때 읽는다), SU: 번호 -> 쓰인 절
const loadSI = async () => {
  if (idb) {
    const x = await Store.strong();
    SI = x && !x.i.none ? x.i : null;
    SD = SDp = SU = null;
  }
  tell('strong');
};
const loadSD = () =>
  (SDp ||= (async () => {
    const id = SI.id,
      x = await Store.strong(true);
    if (!x?.V || SI?.id !== id) return;
    SD = JSON.parse(x.V);
    tell('strong');
  })().catch(e => {
    SDp = null;
    console.warn(e);
  }));
const saveSD = async (i, t) => {
  const p = idb ? (await Store.strong())?.i : SI;
  i = { ...i, id: uid(), at: Math.max(Date.now(), (p?.at || 0) + 1) };
  if (idb) await Store.setStrong(i, t);
  SI = t ? i : null;
  SD = t ? JSON.parse(t) : null;
  SDp = SU = null;
  if (SD) SDp = Promise.resolve();
  chan?.postMessage('strong');
  DV?.strong?.();
  tell('strong');
};
const strongRead = async f => {
  let b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 31 && b[1] === 139)
    b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const o = JSON.parse(new TextDecoder().decode(b));
  if (o.app !== 'my-outliner-strong' || o.v !== 1 || !o.V || !o.E) throw new Error('form');
  const v = Object.keys(o.V).length,
    e = Object.keys(o.E).length;
  if (!v || !Object.values(o.V).every(x => typeof x === 'string') || !Object.values(o.E).every(Array.isArray))
    throw new Error('form');
  return { t: J({ V: o.V, E: o.E, H: o.H || {} }), v, e };
};
const strongPanel = () => {
  const num = x => x.toLocaleString(),
    i = SI;
  panel(
    '스트롱 자료',
    `<div id="ex"><p id="sxT"></p><div><label class="pill${i ? '' : ' on'}" tabindex="0">${i ? '다른 파일로 바꾸기' : '파일 고르기'}<input id="sxF" type="file" hidden></label>${i ? '<button class="pill" id="sxD">자료 지우기</button>' : ''}</div><div id="sxI" role="status"></div></div>`,
  );
  $('sxT').textContent = i
    ? `${i.name} · ${num(i.v)}절, 원어 ${num(i.e)}개`
    : '스트롱 자료 파일을 고르면, 성구를 검색할 때 그 절의 원어가 함께 나옵니다.';
  if (i)
    $('sxD').onclick = async () => {
      const b = $('sxD');
      if (!b.dataset.y) {
        b.dataset.y = 1;
        b.textContent = '정말 지우기';
        $('sxI').textContent = `노트는 그대로 있습니다.${DV && DV.state !== 'none' ? ' 연결된 다른 기기에서도 지워집니다.' : ''}`;
        return;
      }
      try {
        await saveSD({ none: 1 }, null);
        $('panel').close();
        toast('스트롱 자료를 지웠습니다');
      } catch {
        toast('지우지 못했습니다. 다시 눌러 주세요.');
      }
    };
  $('sxF').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    $('sxI').textContent = '읽는 중…';
    await new Promise(r => setTimeout(r, 30));
    let x;
    try {
      x = await strongRead(f);
    } catch {
      if ($('sxI')) $('sxI').textContent = '스트롱 자료 파일이 아닙니다.';
      return;
    }
    try {
      await saveSD({ name: f.name.normalize('NFC'), v: x.v, e: x.e }, x.t);
      $('panel').close();
      toast(`스트롱 자료 ${num(x.v)}절을 저장했습니다`);
    } catch {
      if ($('sxI')) $('sxI').textContent = '저장하지 못했습니다. 저장 공간을 확인해 주세요.';
    }
  };
};
const STOP = new Set(
  'a an the of to unto in into and or for from by with that which he she it they them his her their him my thy your our is are was were be shall will upon on at as i me we us our ours you ye thee thou thine him himself who whom whose this these those there have hath had has do did doth may might should would let o but because when if even behold not no yea neither nor then so shalt hast having wast were been being am art also therefore thus now out up away all'.split(
    ' ',
  ),
);
// KJV 한 절 -> [{ w: 영어 낱말, c: [번호] }]. 문법 표시({…})는 뺀다
const toks = t => {
  const o = [];
  for (const m of t.matchAll(/([^<>{}]*)((?:<[HG]\d+>(?:\{[^}]*\})?)+)/g))
    o.push({
      w: m[1].replace(/^[\s,.;:?!()'’-]+|[\s,;:.]+$/g, '').replace(/\s+/g, ' '),
      c: m[2].match(/[HG]\d+/g).filter(c => c[0] !== 'H' || +c.slice(1) < 8675),
    });
  return o;
};
const words = t => {
  const m = new Map();
  for (const { w, c } of toks(t))
    c.forEach((k, i) => {
      const x = i < c.length - 1 ? '' : w;
      if (!m.has(k)) m.set(k, x ? [x] : []);
      else if (x && !m.get(k).includes(x)) m.get(k).push(x);
    });
  return m;
};
const core = w => {
  const l = w
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z' -]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  let a = 0,
    z = l.length;
  while (a < z - 1 && STOP.has(l[a])) a++;
  while (z > a + 1 && STOP.has(l[z - 1])) z--;
  return l.slice(a, z).join(' ');
};
const usesOf = c => {
  if (!SU) {
    SU = new Map();
    for (const k in SD.V)
      for (const x of new Set(SD.V[k].match(/[HG]\d+(?=>)/g))) {
        const l = SU.get(x);
        l ? l.push(+k) : SU.set(x, [+k]);
      }
    for (const l of SU.values()) l.sort((a, b) => a - b);
  }
  const l = (SU.get(c) || []).map(k => ({
      k,
      g: [
        ...new Set(
          toks(SD.V[k])
            .filter(x => x.c[x.c.length - 1] === c)
            .map(x => core(x.w))
            .filter(Boolean),
        ),
      ],
    })),
    all = new Set(l.flatMap(x => x.g)),
    one = g => {
      for (const r of [/ies$/, /ied$/, /ieth$/, /s$/, /es$/, /d$/, /ed$/, /th$/, /eth$/, /st$/, /est$/, /ing$/])
        if (r.test(g)) {
          const b = g.replace(r, '');
          for (const s of /^ie/.test(r.source) ? [b + 'y'] : [b, b + 'e']) if (s.length > 2 && s !== g && all.has(s)) return s;
        }
      return g;
    },
    G = new Map();
  for (const x of l) {
    x.g = [...new Set(x.g.map(one))];
    for (const g of x.g) G.set(g, (G.get(g) || 0) + 1);
  }
  return { l, G: [...G].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)) };
};

// 다른 기기에서 자료가 왔을 때 drive.js가 부른다
if (window.__app)
  window.__app.strong = () => {
    chan?.postMessage('strong');
    return loadSI();
  };

feature({
  id: 'strong',
  name: '스트롱 자료',
  commands: [{ id: 'strong', run: () => strongPanel() }],
  library: [{ id: 'strong', name: '스트롱 자료', value: () => (SI ? SI.v.toLocaleString() + '절' : '없음') }],
  news: {
    strong: () => {
      loadSI().catch(() => 0);
    },
  },
  load: () => {
    loadSI().catch(() => 0);
  },
});
