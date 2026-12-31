{
const $ = i => document.getElementById(i), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mac = /Mac|iPhone|iPad/.test(navigator.platform), touch = matchMedia('(pointer:coarse)').matches;
const COL = ['빨강', '주황', '노랑', '초록', '청록', '파랑', '보라', '회색', '분홍', '갈색'], ORD = [1, 2, 3, 4, 5, 6, 7, 9, 10, 8]; // 화면 순서: 빨강 … 분홍, 갈색, 회색
const uid = () => 'n' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('');

/* ---------- 글자 모양: [{t, m:{b,i,u,s,k,c,h,a}}] ---------- */
const parse = el => {
  const out = [];
  const go = (n, m) => {
    if (n.nodeType === 3) { if (n.data) out.push({ t: n.data.replace(/[\n\u00a0]/g, ' '), m }); return; }
    if (n.nodeType !== 1) return;
    const g = n.tagName, x = { ...m };
    if (g === 'B' || g === 'STRONG') x.b = 1; if (g === 'I' || g === 'EM') x.i = 1; if (g === 'U') x.u = 1;
    if (g === 'S' || g === 'STRIKE' || g === 'DEL') x.s = 1; if (g === 'CODE') x.k = 1;
    if (g === 'A') { const a = n.dataset.n ? '#' + n.dataset.n : n.getAttribute('href') || ''; if (/^(#n|https?:)/.test(a)) x.a = a; }
    for (const c of n.classList) { if (/^c([1-9]|10)$/.test(c)) x.c = +c.slice(1); if (/^h([1-9]|10)$/.test(c)) x.h = +c.slice(1); }
    n.childNodes.forEach(c => go(c, x));
  };
  el.childNodes.forEach(c => go(c, {}));
  return out;
};
const same = (a, b) => ['b', 'i', 'u', 's', 'k', 'c', 'h', 'a'].every(k => (a[k] || 0) === (b[k] || 0));
const ser = runs => {
  const r = [];
  for (const x of runs) if (x.t) { const l = r[r.length - 1]; l && same(l.m, x.m) ? l.t += x.t : r.push({ t: x.t, m: x.m }); }
  return r.map(({ t, m }) => {
    let h = esc(t);
    if (m.k) h = `<code>${h}</code>`; if (m.s) h = `<s>${h}</s>`; if (m.u) h = `<u>${h}</u>`; if (m.i) h = `<i>${h}</i>`; if (m.b) h = `<b>${h}</b>`;
    if (m.c || m.h) h = `<span class="${[m.c && 'c' + m.c, m.h && 'h' + m.h].filter(Boolean).join(' ')}">${h}</span>`;
    if (m.a) h = m.a[0] === '#' ? `<a data-n="${esc(m.a.slice(1))}">${h}</a>` : `<a href="${esc(m.a)}">${h}</a>`;
    return h;
  }).join('');
};
const box = document.implementation.createHTMLDocument('').createElement('div');
const runsOf = h => { box.innerHTML = h; return parse(box); };
const cut = (runs, a, b = 1e9) => { const o = []; let p = 0; for (const r of runs) { const s = Math.max(a - p, 0), e = Math.min(b - p, r.t.length); if (e > s) o.push({ t: r.t.slice(s, e), m: r.m }); p += r.t.length; } return o; };
const len = runs => runs.reduce((n, r) => n + r.t.length, 0);
const plain = h => h.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

/* ---------- 자료 ---------- */
// 항목: {id, p:부모, t:글, n:메모, c:[자식], d:완료, y:종류, x:접힘, m:미러 원본}
let N = {}, star = [], hide = false, last = { c: 1, h: 3 }, barH = {}, keymap = { m: {}, w: {} }, tagC = {}; // tagC: 태그마다 배경색 번호
const KEY = 'my-outliner-v1';
const mk = (p, o = {}) => ({ id: uid(), p, t: '', n: '', c: [], ...o });
const seed = () => {
  N = { root: { id: 'root', p: null, t: '홈', n: '', c: [] } };
  const add = (p, list) => list.forEach(([t, o, kids]) => { const n = mk(p, o || {}); if (o && o.m) n.t = ''; else n.t = t; N[n.id] = n; N[p].c.push(n.id); if (kids) add(n.id, kids); });
  const k = (m, w) => mac ? m : w;
  add('root', [
    ['여기서 써 보세요', { id: 'nguide', n: '시험판 안내입니다. 마음대로 고치고 지워도 됩니다.' }, [
      [touch ? '항목을 누르면 버튼 줄이 나오고, 키보드를 내리면 사라집니다.' : 'Enter로 새 항목, Tab과 Shift+Tab으로 단계 바꾸기'],
      [touch ? '편집 중이 아닌 항목을 길게 누르면 선택됩니다. 이어서 다른 항목을 눌러 더 고를 수 있습니다.' : `같은 단계에서 순서 바꾸기: ${k('⌘⇧↑ ↓', 'Alt+Shift+↑ ↓')}`],
      ['이 항목은 접혀 있습니다', { x: 1 }, [['점을 누르면 이 항목만 크게 볼 수 있습니다'], [touch ? '오른쪽으로 밀면 완료, 왼쪽으로 밀면 삭제, 연결 끊기, 메뉴가 나옵니다. 점을 길게 눌러 끌면 옮길 수 있습니다' : '점을 끌면 다른 곳으로 옮길 수 있습니다']]],
      ['글자 색은 <span class="c1">빨강</span> <span class="c2">주황</span> <span class="c3">노랑</span> <span class="c4">초록</span> <span class="c5">청록</span> <span class="c6">파랑</span> <span class="c7">보라</span> <span class="c9">분홍</span> <span class="c10">갈색</span> <span class="c8">회색</span>'],
      ['하이라이트는 <span class="h1">빨강</span> <span class="h2">주황</span> <span class="h3">노랑</span> <span class="h4">초록</span> <span class="h5">청록</span> <span class="h6">파랑</span> <span class="h7">보라</span> <span class="h9">분홍</span> <span class="h10">갈색</span> <span class="h8">회색</span>'],
      ['(( 를 치면 미러, [[ 를 치면 링크가 됩니다. 이 창에서 둘을 바꿀 수도 있습니다.'],
      ['검색창에 창 2:23을 넣어 보세요. 창 2:20-25라고 적은 항목도 나옵니다. #성구검색'],
    ]],
    ['오늘 할 일', { id: 'ntodo' }, [['노트 시험판 써 보기 #앱', { y: 'todo' }], ['워크플로위에서 자료 내보내기 #앱', { y: 'todo' }], ['화분에 물 주기', { y: 'todo', d: 1 }]]],
    ['성경 노트', { id: 'nbible' }, [
      ['창세기', {}, [['2장', { id: 'ngen2' }, [['에덴동산에서 사람에게 맡겨진 일 (창 2:15) #일'], ['첫 부부 이야기 전체 (창 2:20-25) #결혼', { n: '느낀점을 이런 메모로 적어 둘 수 있습니다.' }]]], ['12장', {}, [['아브람이 길을 떠남 (창세기 12장 1절, 4절) #믿음']]]]],
      ['히브리서', {}, [['아브라함의 순종을 다시 언급 (히 11:8) #믿음']]]]],
    ['연설 자료', { id: 'ntalk' }, [['가정에 관한 연설', {}, [['서론: 질문으로 시작하기'], ['본론에 쓸 노트는 미러로 가져오기', {}, [['', { m: 'ngen2' }]]], ['관련 성구: 엡 5:22-33; 골 3:18, 19']]]]],
    ['프로젝트', { id: 'nproj' }, [['나만의 아웃라이너', {}, [['1단계 편집 화면 시험판', { d: 1 }], ['2단계 자료 가져오기'], ['3단계 구글 드라이브 동기화']]]]],
  ]);
  star = ['nbible', 'ntodo'];
};
// 바뀐 노드만 모아 저장한다. dirty: 바뀐 노드 -> 마지막으로 맞춘 때의 모습
// 다른 창이 먼저 저장했으면 그 내용을 받아 합친 뒤 저장하므로 서로 덮어쓰지 않는다
let gen = 0, saveT = 0, storeOK = true, idb = false, rev = 0, dirty = new Map(), flying = null, lastMeta = {}, fresh = false, bk = '';
const JKEY = KEY + '-pending', TAB = uid(), cp = n => n ? { ...n, c: [...n.c] } : null, mark = (id, before) => { if (!dirty.has(id)) dirty.set(id, before); };
const meta = () => ({ star, hide, last, barH, keymap, tagC, bk }), setMeta = m => ({ star = [], hide = false, last = last, barH = {}, keymap = { m: {}, w: {} }, tagC = {}, bk = '' } = m), J = x => JSON.stringify(x), plainMeta = () => JSON.parse(J(meta()));
const failed = () => { if (storeOK) toast('이 브라우저에 저장하지 못했습니다. 내보내기로 복사해 두세요.', 5000); storeOK = false; };
let chan = null; try { chan = new BroadcastChannel(KEY); chan.onmessage = e => { if (e.data === 'bible') loadBX().catch(() => 0); else if (e.data > rev) poke(); }; } catch { }
let busy = null, again = false, want = false; const poke = () => { if (!idb) return; want = true; flush(); };
const flush = () => {
  clearTimeout(saveT); saveT = 0;
  if (!idb) { try { localStorage.setItem(KEY, J({ N, ...meta() })); storeOK = true; dirty.clear(); } catch { failed(); } return Promise.resolve(); }
  if (busy) { again = true; return busy; }
  return busy = (async () => { do { again = false; try { await syncOnce(); } catch { failed(); break; } } while (again); })().finally(() => { busy = null; });
};
const syncOnce = async () => {
  for (let k = 0; k < 9; k++) {
    if (want) { want = false; await pull(); }
    const m = plainMeta(); if (!dirty.size && J(m) === J(lastMeta)) return;
    const fly = flying = dirty; dirty = new Map(); const puts = [], dels = []; for (const id of fly.keys()) N[id] ? puts.push(cp(N[id])) : dels.push(id);
    const undo = () => { for (const [id, b] of fly) dirty.set(id, b); flying = null; }; let got; try { got = await Store.write(rev, puts, dels, m); } catch (e) { undo(); throw e; }
    if (got === null) { undo(); await pull(); continue; }
    flying = null; fresh = false; rev = got; lastMeta = m; storeOK = true; chan?.postMessage(rev); if (!dirty.size) try { localStorage.removeItem(JKEY + ':' + TAB); } catch { } return;
  }
  save();
};
const pull = async () => {
  const r = await Store.since(rev); if (!r) return; gen++; const ids = new Set(r.nodes.map(n => n.id));
  // 끄는 중이거나 바로 그 노드를 한글로 조합하는 중이면 잠깐 기다린다
  for (let i = 0; i < 60; i++) { const c = ctx(); if (!(D && D.on) && !SW && !(ime && c && ids.has(c.o.r.id))) break; await new Promise(z => setTimeout(z, 80)); }
  const f = where(), hit = new Set(); if (fresh) { fresh = false; for (const i in N) delete N[i]; dirty.clear(); r.all = true; }
  const set = (o, n) => { for (const k in o) if (!(k in n)) delete o[k]; Object.assign(o, n); };
  if (r.all) for (const i in N) if (!ids.has(i) && dirty.get(i) !== null) r.gone.push(i);
  for (const n of r.nodes) {
    const o = N[n.id], b = dirty.get(n.id); if (b === undefined) { if (!o) N[n.id] = n; else if (J(o) !== J(n)) set(o, n); else continue; hit.add(n.id); continue; }
    dirty.set(n.id, cp(n)); if (!o) continue; set(o, merge3(b, o, n)); hit.add(n.id);
  }
  for (const i of r.gone) if (i !== 'root' && N[i]) { delete N[i]; dirty.delete(i); hit.add(i); }
  repair(new Set([...hit, ...dirty.keys()])); rev = r.rev;
  if (r.meta) { const mine = plainMeta(), out = {}; for (const k in mine) out[k] = J(mine[k]) === J(lastMeta[k]) && k in r.meta ? r.meta[k] : mine[k]; const ch = J(out) !== J(mine); lastMeta = r.meta; if (ch) { setMeta(out); buildKeys(); } else if (!hit.size) return; }
  if (hit.size) { let k = -1; undoS.forEach((t, i) => { for (const id of t.b.keys()) if (hit.has(id)) { k = i; break; } }); if (k >= 0) undoS.splice(0, k + 1); redoS = []; if (sel) { sel = null; anc = null; } } // 다른 창이 고친 곳은 이 창에서 되돌리지 않는다
  render(f && f.k ? f : null); place();
};
// 합친 뒤 부모와 자식이 서로 맞는지 살핀다
const repair = ids => {
  const kids = new Map(), kid = p => { let s = kids.get(p); if (!s) kids.set(p, s = new Set(N[p].c)); return s; }, push = (p, i) => { if (kid(p).has(i)) return; mark(p, cp(N[p])); N[p].c.push(i); kid(p).add(i); };
  const root = i => { mark(i, cp(N[i])); N[i].p = 'root'; push('root', i); };
  for (const i of ids) { const n = N[i]; if (!n || i === 'root') continue; if (!N[n.p] || N[n.p].m) { root(i); continue; } const seen = new Set([i]); for (let x = N[n.p]; x && x.id !== 'root'; x = N[x.p]) { if (seen.has(x.id)) { root(i); break; } seen.add(x.id); } }
  for (const i of ids) { const n = N[i]; if (n && i !== 'root') push(n.p, i); }
  for (const i of new Set([...ids, 'root'])) { const n = N[i]; if (!n) continue; const s = new Set(), c = n.c.filter(x => N[x] && N[x].p === i && !s.has(x) && s.add(x)); if (c.length !== n.c.length) { mark(i, cp(n)); n.c = c; } }
};
const BIG = 2000, save = () => { gen++; clearTimeout(saveT); saveT = setTimeout(flush, dirty.size > BIG ? 0 : 250); };
addEventListener('beforeunload', e => { if ((saveT || busy) && dirty.size + (flying ? flying.size : 0) > BIG) { flush(); e.preventDefault(); } });
const leave = () => { if (!saveT && !busy) return; if (idb) try { const all = new Map([...dirty, ...(flying || [])]); if (all.size) localStorage.setItem(JKEY + ':' + TAB, J({ v: 2, i: [...all].map(([id, b]) => [id, b, N[id] || null]) })); } catch { } flush(); };
addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => document.hidden ? leave() : poke()); addEventListener('pageshow', () => poke()); addEventListener('focus', () => poke()); if (!chan) setInterval(() => document.hidden || poke(), 4000);
let ime = false; document.addEventListener('compositionstart', () => { ime = true; }); document.addEventListener('compositionend', () => { ime = false; });
N = { root: { id: 'root', p: null, t: '홈', n: '', c: [] } };
const boot = async () => {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch { }
  try {
    await Store.open(); const s = await Store.load(); idb = true; rev = s.rev;
    if (s.N && s.N.root) {
      N = s.N; setMeta(s.meta); lastMeta = plainMeta(); const ids = new Set();
      try { for (const k of Object.keys(localStorage).filter(k => k.startsWith(JKEY))) { // 갑자기 닫힌 창이 남긴 것 이어 붙이기
        const j = JSON.parse(localStorage.getItem(k)); if (j.p) j.i = [...j.p.map(n => [n.id, cp(N[n.id]), n]), ...j.d.map(x => [x, cp(N[x]), null])];
        for (const [id, b, n] of j.i) { const o = N[id]; if (!n) { if (o && id !== 'root') { mark(id, cp(o)); delete N[id]; ids.add(id); } continue; } if (!o) { if (b) continue; mark(id, null); N[id] = n; } else { const x = merge3(b, n, o); if (J(x) === J(o)) continue; mark(id, cp(o)); N[id] = x; } ids.add(id); }
        localStorage.removeItem(k); } } catch { }
      if (ids.size) { for (const i of [...ids]) if (N[i]) ids.add(N[i].p); ids.delete(null); repair(ids); save(); } return;
    }
  } catch { idb = false; }
  if (old && old.N && old.N.root) { N = old.N; setMeta(old); } else { seed(); fresh = true; } // 예전 저장분은 그대로 옮겨 온다
  if (idb) { for (const i in N) mark(i, null); save(); }
};

const real = id => { const n = N[id]; return n && n.m ? N[n.m] : n; };
const T = new WeakMap(), text = n => { let c = T.get(n); if (!c || c.h !== n.t || c.n !== n.n) { const p = plain(n.t).replace(/\u200b/g, ''); c = { h: n.t, n: n.n, p, s: (p + '\n' + n.n).toLowerCase(), r: null }; T.set(n, c); } return c; };
const refs = n => { const c = text(n); c.r ||= [...Bible.find(c.p), ...Bible.find(n.n)]; c.b ||= Bible.bare(c.p); if (!c.b.length) return c.r; const b = bookOf(n); return b === null ? c.r : [...c.r, ...inBook(c.b, b)]; };
// 상위 노드 가운데 가장 가까운 성경 책 이름
const bookOf = n => { for (let a = N[n.p]; a; a = N[a.p]) { const b = Bible.book(text(a).p); if (b !== null) return b; } return null; }, inBook = (l, b) => l.map(x => ({ ...x, b, x: `${Bible.short[b]} ${x.v}` }));
const name = n => n.id === 'root' ? '홈' : text(n).p.trim() || '제목 없음';
const above = (a, id) => { for (let n = N[id]; n; n = N[n.p]) if (n.id === a) return true; return false; };
const path = id => { const o = []; for (let n = N[N[id].p]; n && n.id !== 'root'; n = N[n.p]) o.unshift(name(n)); return o.join(' › '); };

/* ---------- 되돌리기 ---------- */
let undoS = [], redoS = [], tx = null;
const copy = n => n ? { ...n, c: [...n.c] } : null;
const ed = id => { if (tx && !tx.b.has(id)) tx.b.set(id, copy(N[id])); return N[id]; };
const put = n => { if (tx && !tx.b.has(n.id)) tx.b.set(n.id, null); return N[n.id] = n; };
const run = (fn, kind) => { // fn이 {k,s,e,part} 초점을 돌려준다
  const f = where(); tx = { b: new Map(), f, kind, at: Date.now() };
  let r; try { r = fn(); } finally { const t = tx; tx = null; if (t.b.size) { for (const [id, b] of t.b) mark(id, b && cp(b)); t.a = r || f; undoS.push(t); if (undoS.length > 300) undoS.shift(); redoS = []; save(); } }
  render(r === undefined ? f : r);
};
const swap = (from, to, back) => {
  const t = from.pop(); if (!t) return toast(back ? '되돌릴 내용이 없습니다' : '다시 실행할 내용이 없습니다');
  const b = new Map(); for (const [id, o] of t.b) { mark(id, cp(N[id])); b.set(id, copy(N[id])); if (o) N[id] = copy(o); else delete N[id]; }
  to.push({ ...t, b, kind: null }); save(); if (!N[zoom]) zoom = 'root';
  document.activeElement?.blur?.(); sel = null; render(back ? t.f : t.a);
};

/* ---------- 구조 바꾸기 ---------- */
const take = id => { const n = ed(id), p = ed(n.p); p.c.splice(p.c.indexOf(id), 1); return n; };
const give = (id, pid, i) => { ed(id).p = pid; const p = ed(pid); p.c.splice(i < 0 ? p.c.length : i, 0, id); };
const kill = id => {
  const inside = new Set(), go = i => { inside.add(i); N[i].c.forEach(go); }; go(id);
  const mir = {}; for (const i in N) { const n = N[i]; if (n.m && inside.has(n.m) && !inside.has(i)) (mir[n.m] ||= []).push(i); }
  const rm = i => {
    if (mir[i]) { // 미러가 남아 있으면 원본을 그 자리로 옮겨 내용을 지킨다
      const m = N[mir[i][0]], pid = m.p, at = N[pid].c.indexOf(m.id); take(m.id); delete N[m.id]; take(i); give(i, pid, at); return;
    }
    [...N[i].c].forEach(rm); take(i); delete N[i];
  }; rm(id);
};
// ---- 지울 때 그 노드로 걸린 링크 풀기 ----
const LK = /data-n="([^"]*)"/g, linksIn = t => t.includes('data-n="') ? [...t.matchAll(LK)].map(m => m[1]) : [];
// ids를 지우면 실제로 사라질 노드들 (밖에 미러가 있으면 원본이 그리로 옮겨 가 남는다)
const goneBy = ids => { const all = new Set(), sub = i => { if (N[i] && !all.has(i)) { all.add(i); N[i].c.forEach(sub); } }; ids.forEach(sub); const stay = new Set(); for (const i in N) if (N[i].m && !all.has(i)) stay.add(N[i].m); const out = new Set(), go = i => { if (!N[i] || stay.has(i)) return; out.add(i); N[i].c.forEach(go); }; ids.forEach(go); return out; };
const unlink = (i, bad) => ser(runsOf(N[i].t).map(q => { if (!q.m.a || q.m.a[0] !== '#' || !bad(q.m.a.slice(1))) return q; const m = { ...q.m }; delete m.a; return { t: q.t, m }; }));
const delNodes = (ids, fin, said) => {
  const gone = goneBy(ids), at = []; for (const i in N) if (!gone.has(i) && linksIn(N[i].t).some(x => gone.has(x))) at.push(i); const hush = quiet, f = where();
  const go = () => { sel = null; picking = false; quiet = hush; run(() => { ids.forEach(i => N[i] && kill(i)); for (const i in N) if (linksIn(N[i].t).some(x => !N[x])) ed(i).t = unlink(i, x => !N[x]); return fin(); }); quiet = false; if (said) toast(at.length ? `지우고 링크 ${at.length}곳을 풀었습니다. 되돌리기로 살릴 수 있습니다.` : '지웠습니다. 되돌리기로 살릴 수 있습니다.', 3500); };
  const many = gone.size >= 100, cnt = gone.size.toLocaleString(); if (!at.length && !many) return go();
  panel(many ? `노드 ${cnt}개를 지울까요?` : '링크된 노드를 지울까요?', '<div id="ex"><p id="lkT"></p><ul id="lkL"></ul><div id="lkB"><button class="pill" id="lkN">취소</button><button class="pill on" id="lkY">지우고 링크 풀기</button></div></div>');
  $('lkT').textContent = (many ? `하위 노드까지 모두 ${cnt}개가 지워집니다.` : '') + (!at.length ? '' : (many ? ' ' : '') + `이 노드로 걸린 링크가 ${at.length}곳에 있습니다. 지우면 아래 노드 안의 링크도 함께 없어집니다. 글자는 그대로 남습니다.`);
  $('lkY').textContent = at.length ? '지우고 링크 풀기' : `${cnt}개 지우기`; $('lkL').hidden = !at.length;
  $('lkL').replaceChildren(...at.slice(0, 6).map(i => { const e = document.createElement('li'), m = document.createElement('small'); e.textContent = name(N[i]); m.textContent = path(i); if (m.textContent) e.append(m); return e; })); if (at.length > 6) { const e = document.createElement('li'); e.textContent = `그 밖에 ${at.length - 6}곳`; $('lkL').append(e); }
  $('lkN').onclick = () => { $('panel').close(); if (f && f.k && !hush && !sel) focus(f); }; $('lkY').onclick = () => { $('panel').close(); if (many) DV?.okDel(gone.size); go(); }; $(many ? 'lkN' : 'lkY').focus();
};
const clone = (id, pid) => { const o = N[id], n = put({ ...copy(o), id: uid(), p: pid, c: [] }); n.c = o.c.map(c => clone(c, n.id)); return n.id; };
const mirrorOf = (rid, pid, i) => { const m = put(mk(pid, { m: rid })); give(m.id, pid, i); return m.id; };

/* ---------- 화면 ---------- */
let quiet = false, zoom = 'root', rows = [], els = new Map(), sel = null, limit = 250, q = '', Q = null, keep = new Set(), openS = new Map(); // 검색 중 접은 상태: 'shut' | 'all'
const list = $('list'), head = $('head');
const COLQ = /^(색|하이라이트):(\S+)$/;
const DQ = /^(?:날짜|date):(.*)$/;
// 날짜 검색어를 [시작, 끝]으로. 한 주는 일요일부터 토요일
const span2 = v => {
  const t = plus(new Date(), 0), y = t.getFullYear(), m = t.getMonth(), wk = n => [plus(t, n * 7 - t.getDay()), plus(t, n * 7 - t.getDay() + 6)], mo = (Y, M) => [new Date(Y, M, 1), new Date(Y, M + 1, 0)];
  const day = DAYW[v], w = { 지난주: -1, 이번주: 0, 다음주: 1 }[v], mm = { 지난달: -1, 이번달: 0, 다음달: 1 }[v], yy = { 작년: -1, 올해: 0, 내년: 1 }[v]; let x;
  const p = day !== undefined ? [plus(t, day), plus(t, day)] : w !== undefined ? wk(w) : mm !== undefined ? mo(y, m + mm) : yy !== undefined ? [new Date(y + yy, 0, 1), new Date(y + yy, 11, 31)] : null; if (p) return p.map(iso);
  if (x = v.match(/^(\d{4})$/)) return [x[1] + '-01-01', x[1] + '-12-31']; if (x = v.match(/^(\d{4})-(\d{1,2})$/)) return +x[2] >= 1 && +x[2] <= 12 ? mo(+x[1], x[2] - 1).map(iso) : null;
  const one = z => /^\d{4}-\d{2}-\d{2}$/.test(z) ? z : dateAt(z)?.iso; if (v.includes('~')) { const [a, b] = v.split('~'), A = a ? one(a) : '0000', B = b ? one(b) : '9999'; return A && B && (a || b) ? (A <= B ? [A, B] : [B, A]) : null; }
  const d = one(v); return d ? [d, d] : null;
};
const realDay = k => { const [y, m, d] = k.split('-').map(Number), t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d; };
const dates = n => { const c = text(n); return c.d || (c.d = [...(c.p + '\n' + n.n).matchAll(DATE)].map(m => m[0]).filter(realDay)); };
const spans = n => dates(n).length < 2 ? [] : [...(text(n).p + '\n' + n.n).matchAll(/(\d{4}-\d{2}-\d{2}) ?~ ?(\d{4}-\d{2}-\d{2})/g)].map(m => [m[1], m[2]].sort()); // 기간으로 적은 날짜는 그 사이 날로도 찾는다
const query = s => {
  if (!s.trim()) return null;
  const rf = Bible.find(s, true); let rest = s; for (const r of [...rf].reverse()) rest = rest.slice(0, r.s) + ' ' + rest.slice(r.e);
  const inc = [], exc = [], fl = [], dr = []; let half = false;
  for (const m of rest.matchAll(/(-?)(?:"([^"]+)"|(\S+))/g)) {
    const w = (m[2] || m[3]).toLowerCase(), c = w.match(COLQ), i = c ? COL.findIndex(x => x.startsWith(c[2])) + 1 : 0;
    if (w === 'or' || w === '-') continue; const dq = !m[2] && w.match(DQ); if (dq) { const g = span2(dq[1]); if (g) { if (!m[1]) dr.push(g); fl.push([m[1], n => dates(n).some(d => g[0] <= d && d <= g[1]) || spans(n).some(x => x[0] <= g[1] && g[0] <= x[1])]); } else half = true; continue; } // 덜 친 날짜는 건너뛴다
    if (i) fl.push([m[1], n => new RegExp(`class="[^"]*\\b${c[1] === '색' ? 'c' : 'h'}${i}\\b`).test(n.t)]);
    else if (w === 'is:complete' || w === '완료:예') fl.push([m[1], n => n.d]);
    else if (w === 'has:note') fl.push([m[1], n => n.n]);
    else if (w === 'is:mirror') fl.push([m[1], (n, raw) => raw.m || mirrored().has(n.id)]);
    else (m[1] ? exc : inc).push(w);
  }
  const ors = / or /i.test(rest); if (half && !rf.length && !inc.length && !exc.length && !fl.length) return null;
  return { rf, inc, dr, test: (n, raw) => { const x = text(n).s; return (!inc.length || (ors ? inc.some(w => x.includes(w)) : inc.every(w => x.includes(w)))) && exc.every(w => !x.includes(w)) && fl.every(([neg, f]) => !!f(n, raw) !== !!neg) && rf.every(k => refs(n).some(a => Bible.meet(a, k))); } };
};
let mirCache = null; const mirrored = () => { if (!mirCache) { mirCache = new Set(); for (const i in N) if (N[i].m) mirCache.add(N[i].m); } return mirCache; };
const walk = (rid, k, d, seen, out, full) => {
  let num = 0;
  for (const id of N[rid].c) {
    const raw = N[id], r = real(id); if (!r) continue; if (hide && r.d && !keep.has(id)) continue;
    num = r.y === 'num' ? num + 1 : 0;
    const key = k + '/' + id, o = { k: key, pk: k, pid: rid, raw, r, d, has: r.c.length > 0, open: false, num }, loop = seen.includes(r.id);
    if (Q && !full) {
      const sub = []; if (!raw.m && !loop) walk(r.id, key, d + 1, [...seen, r.id], sub);
      const hit = Q.test(r, raw) || keep.has(id); if (hit) hits++; if (!hit && !sub.length) continue;
      const st = openS.get(key);
      if (st === 'all' && !loop) { o.open = o.has; out.push(o); walk(r.id, key, d + 1, [...seen, r.id], out, true); }
      else if (st === 'shut' || !sub.length) out.push(o);
      else { o.open = true; o.part = sub.filter(x => x.pk === key).length < r.c.filter(i => { const z = real(i); return z && !(hide && z.d); }).length; out.push(o); for (const s of sub) out.push(s); }
    } else { o.open = o.has && !loop && (full && openS.has(key) ? openS.get(key) === 'all' : !raw.x); out.push(o); if (o.open) walk(r.id, key, d + 1, [...seen, r.id], out, full); }
  }
  return out;
};
let hits = 0;
const proto = document.createElement('div'); proto.className = 'row';
proto.innerHTML = `<button class="dots" tabindex="-1" title="메뉴"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/></svg></button><button class="tog" tabindex="-1" title="접기와 펼치기"><svg viewBox="0 0 24 24"><path d="m8 4 9 8-9 8z" fill="currentColor"/></svg></button><button class="dot" tabindex="-1" title="눌러서 확대, 끌어서 옮기기"><i></i></button><button class="chk" tabindex="-1" title="완료"></button><div class="b"><div class="t" contenteditable="true" role="textbox" aria-label="항목" autocapitalize="off" spellcheck="false"></div><div class="n" contenteditable="plaintext-only" role="textbox" aria-label="메모" spellcheck="false"></div></div>`;
const make = () => { const e = proto.cloneNode(true); e.$t = e.querySelector('.t'); e.$n = e.querySelector('.n'); e.$i = e.querySelector('i'); e.$g = e.querySelector('.tog'); return e; };
// 템플릿: #template(#템플릿) 태그가 있는 노드는 접혀 있을 때 단추로 보인다. 누르면 바로 아래에 새 노드를 만들고 {{today}} 같은 자리를 날짜로 채운다
const TPL = /(?<![^\s(])#(?:template|템플릿)(?![^\s#@,.;:!?()\[\]"'])/i, HOLE = /\{\{\s*([^{}]+?)\s*\}\}/g;
const holeDate = s => {
  s = s.toLowerCase().replace(/\s+/g, ''); const t = new Date(), B = { today: 0, tomorrow: 1, yesterday: -1, ...DAYW }; let m = s.match(/^([a-z가-힣]+?)(?:([+-]\d{1,4})일?)?$/); if (m && m[1] in B) return iso(plus(t, B[m[1]] + +(m[2] || 0)));
  m = s.match(/^(이번주|다음주|지난주|다음|지난)?([일월화수목금토])요일$/); if (!m) return null; const d = DOW.indexOf(m[2]) - t.getDay();
  return iso(plus(t, m[1] === '이번주' ? d : m[1] === '다음주' ? d + 7 : m[1] === '지난주' ? d - 7 : m[1] === '다음' ? (d > 0 ? d : d + 7) : m[1] === '지난' ? (d < 0 ? d : d - 7) : (d + 7) % 7)); };
const tplText = p => p.replace(TPL, '').replace(HOLE, (a, k) => holeDate(k) || a);
const useTpl = o => { const src = o.r.id; run(() => { const id = clone(src, o.pid);
  const fill = i => { const n = N[i]; if (n.m) return; let x = runsOf(n.t.replace(/\u200b/g, '')); const p = x.map(y => y.t).join(''); for (const m of [...p.matchAll(HOLE)].reverse()) { const v = holeDate(m[1]); if (v) x = [...cut(x, 0, m.index), { t: v, m: cut(x, m.index, m.index + 1)[0].m }, ...cut(x, m.index + m[0].length)]; } n.n = n.n.replace(HOLE, (a, k) => holeDate(k) || a);
    if (i === id) { const y = x.map(z => z.t).join(''), m = y.match(TPL); if (m) { let a = m.index; while (a && /\s/.test(y[a - 1])) a--; x = [...cut(x, 0, a), ...cut(x, m.index + m[0].length)]; } if (len(x)) { let l = len(x); const z = x.map(k => k.t).join(''); while (l && /\s/.test(z[l - 1])) l--; x = [...cut(x, 0, l), { t: ' ', m: {} }]; } }
    n.t = ser(x); n.c.forEach(fill); }; fill(id); delete N[id].d; delete N[id].x;
  give(id, o.pid, N[o.pid].c.indexOf(o.raw.id) + 1); keep.add(id); return { k: o.pk + '/' + id, s: len(runsOf(N[id].t)) }; }); };
const paint = (e, o) => {
  e.$o = o; e.dataset.k = o.k; const r = o.r;
  const tp = !Q && o.k !== '@' && !(o.has && o.open) && r.y !== 'code' && r.t.includes('#') && TPL.test(text(r).p); if (tp) { if (!e.$p) { e.$p = document.createElement('button'); e.$p.className = 'tpb'; e.$p.tabIndex = -1; e.$p.title = '템플릿으로 새 노드 만들기'; e.$t.before(e.$p); } const l = '+ ' + tplText(text(r).p).trim(); if (e.$p.textContent !== l) e.$p.textContent = l; }
  e.className = 'row' + (tp ? ' tpl' : '') + (o.has && !o.open ? ' shut' : '') + (o.part ? ' part' : '') + (o.raw.m || mirrored().has(r.id) ? ' mir' : '') + (r.d ? ' done' : '') + ({ todo: ' todo', h1: ' ty1', h2: ' ty2', h3: ' ty3', quote: ' quote', code: ' codeb', num: ' num', para: ' para' }[r.y] || '') + (sel && sel.has(o.k) ? ' on' : '') + (o.k === '@' ? ' cue' : '');
  e.style.setProperty('--d', o.d); e.$g.classList.toggle('has', o.has); e.$g.setAttribute('aria-expanded', !!o.open); if (o.num) e.$i.dataset.i = o.num;
  if (e.$h !== r.t) { e.$t.innerHTML = r.t; e.$h = r.t; }
  if (e.$m !== r.n) { e.$n.textContent = r.n; e.$m = r.n; }
  e.$n.classList.toggle('no', !r.n && document.activeElement !== e.$n && !e.$keep);
};
// 위치가 길면 가운데를 …로 접는다. 누르면 모두 보인다
const fitCrumb = () => { const c = $('crumb'), l = [...c.querySelectorAll('a')]; c.querySelector('button')?.remove(); for (const a of l) a.hidden = false; const over = () => c.scrollWidth > c.clientWidth + 1; if (l.length > 2 && over()) { const b = document.createElement('button'); b.textContent = '…'; b.title = '가운데 위치 보기'; b.onclick = () => { b.remove(); for (const a of l) a.hidden = false; c.scrollLeft = 1e5; }; l[0].after(b); for (let i = 1; i < l.length - 1 && over(); i++) l[i].hidden = true; } c.scrollLeft = 1e5; };
addEventListener('resize', () => fitCrumb());
const render = f => {
  shutSw();
  mirCache = null; if (!N[zoom] || N[zoom].m) zoom = 'root';
  hits = 0; rows = walk(zoom, '', 0, [zoom], []);
  // 초점 항목이 자리를 옮기면 같은 요소를 그대로 써서 키보드와 한글 조합이 끊기지 않게 한다
  const act = document.activeElement?.closest?.('.row');
  if (f && f.k && act && act.$o && act.dataset.k !== f.k && f.k !== '@' && act.dataset.k !== '@' && f.k.split('/').pop() === act.$o.raw.id) { els.delete(act.dataset.k); const old = els.get(f.k); if (old) old.remove(); els.set(f.k, act); }
  if (f && f.k) { const i = rows.findIndex(o => o.k === f.k); if (i >= limit) limit = i + 100; }
  const show = rows.slice(0, limit), want = new Set(show.map(o => o.k));
  const gone = [...els].filter(([k]) => !want.has(k)); if (gone.length > 200 && window.CSS && CSS.highlights) for (const h of CSS.highlights.values()) h.clear();
  for (const [k, e] of gone) { els.delete(k); e.remove(); }
  const keepEl = act && list.contains(act) ? act : null; let cur = list.firstChild;
  for (const o of show) {
    let e = els.get(o.k); if (!e) els.set(o.k, e = make()); paint(e, o);
    if (e === keepEl) { while (cur && cur !== e) { const x = cur.nextSibling; cur.remove(); cur = x; } }
    if (cur === e) cur = cur.nextSibling; else if (cur) list.insertBefore(e, cur); else list.appendChild(e);
  }
  while (cur) { const x = cur.nextSibling; cur.remove(); cur = x; }
  // 제목
  let h = head.firstChild; if (zoom === 'root') { if (h) h.remove(); } else { if (!h) { h = make(); head.append(h); } const z = N[zoom]; paint(h, { k: '@', pk: null, pid: z.p, raw: z, r: z, d: 0, has: z.c.length > 0, open: true, num: 0 }); }
  // 위치, 검색 안내
  const up = []; for (let n = N[zoom]; n; n = N[n.p]) up.unshift(n); const c = $('crumb');
  const sig = up.map(n => n.id + name(n)).join(); if (c.$s !== sig) { c.$s = sig; c.replaceChildren(...up.map(n => { const a = document.createElement('a'); a.href = '#' + (n.id === 'root' ? 'home' : n.id); a.textContent = name(n); return a; })); fitCrumb(); document.title = zoom === 'root' ? '내 아웃라이너' : name(N[zoom]) + (N[zoom].p === 'root' ? '' : ' · ' + name(N[N[zoom].p])); }
  $('q').placeholder = zoom === 'root' ? '전체에서 검색' : '이 항목 안에서 검색';
  shownQ = Q ? q : ''; $('info').hidden = !Q && !back; if (!Q && back) { $('info').innerHTML = '<button data-back></button>'; $('info').firstChild.textContent = `← ‘${back.q}’ 검색 결과로`; }
  if (!Q && !back && innerWidth <= 700 && document.body.classList.contains('finding')) { $('info').hidden = false; $('info').innerHTML = '<button data-clear>검색 끝내기</button>'; }
  if (Q) { $('info').innerHTML = `<span></span>${zoom === 'root' ? '' : ' <button data-all>전체에서 찾기</button>'} <button data-clear>검색 끝내기</button>`; $('info').firstChild.textContent = hits ? `${hits}개를 찾았습니다.` : '찾은 항목이 없습니다.'; }
  $('starB').firstChild.style.fill = star.includes(zoom) ? 'currentColor' : 'none'; $('starB').style.color = star.includes(zoom) ? 'var(--acc)' : ''; $('starB').style.display = zoom === 'root' ? 'none' : '';
  chips(); if (f && f.k && !quiet) focus(f); marks(); bar(); side(); backs();
};
const backs = () => {
  const b = $('back'); if (zoom === 'root' || Q) { b.hidden = true; return; }
  const l = [], m = []; for (const i in N) { if (N[i].m === zoom) m.push(N[N[i].p]); else if (N[i].t.includes(`data-n="${zoom}"`)) l.push(N[i]); }
  b.hidden = !l.length && !m.length; b.replaceChildren();
  for (const [t, a] of [['이 항목을 링크한 곳', l], ['미러가 있는 곳', m]]) if (a.length) { const h = document.createElement('h2'); h.textContent = t; b.append(h, ...a.map(n => { const e = document.createElement('a'); e.href = '#' + (n.id === 'root' ? 'home' : n.id); e.textContent = name(n); const s = document.createElement('small'); s.textContent = path(n.id); if (s.textContent) e.append(s); return e; })); }
};
const sOpen = new Set();
const side = () => {
  if (!document.body.classList.contains('side')) return; const s = $('side'), y = s.scrollTop; s.replaceChildren();
  const H = t => { const h = document.createElement('h2'); h.textContent = t; s.append(h); };
  let here = zoom; for (let i = N[zoom].p; i && i !== 'root'; i = N[i].p) if (!sOpen.has(i)) here = i; // 접힌 곳 안에 있으면 보이는 가장 가까운 윗노드
  const line = (n, d, tree) => { const e = document.createElement('div'); e.style.setProperty('--d', d); const b = document.createElement('button'), a = document.createElement('a'); if (tree && n.c.length) { b.textContent = sOpen.has(n.id) ? '▾' : '▸'; b.title = '펼치기'; b.onclick = () => { sOpen.has(n.id) ? sOpen.delete(n.id) : sOpen.add(n.id); side(); }; } else b.tabIndex = -1; a.href = '#' + (n.id === 'root' ? 'home' : n.id); a.textContent = name(n); if (n.id === (tree ? here : zoom)) a.setAttribute('aria-current', 'page'); e.append(b, a); s.append(e); };
  H('즐겨찾기'); const st = star.filter(i => N[i]); st.forEach(i => line(N[i], 0)); if (!st.length) { const p = document.createElement('p'); p.textContent = '항목을 확대한 뒤 별을 누르면 여기에 모입니다.'; s.append(p); }
  H('전체 목록'); line(N.root, 0); let n = 0; const go = (id, d) => { for (const c of N[id].c) { if (N[c].m || ++n > 600) continue; line(N[c], d, true); if (sOpen.has(c)) go(c, d + 1); } }; go('root', 0); s.scrollTop = y;
};
/* 태그, 주소, 성구, 검색어 표시 (글 자체는 건드리지 않음) */
const TAG = /(?<![^\s(])[#@][^\s#@,.;:!?()\[\]"']+(?:#[^\s#@,.;:!?()\[\]"']+)*/g, // #지역#한국은 하나의 태그
  tagCol = t => { for (t = t.toLowerCase(); t; t = t.slice(0, Math.max(0, t.lastIndexOf('#')))) if (tagC[t]) return tagC[t]; return 0; }, // 하위 태그는 따로 정한 색이 없으면 윗태그 색
  URLR = /https?:\/\/[^\s<>"']+/g;
const span = (el, s, e) => { const r = document.createRange(), w = document.createTreeWalker(el, 4); let p = 0, a = false, n; while (n = w.nextNode()) { const l = n.data.length; if (!a && s < p + l) { r.setStart(n, s - p); a = true; } if (a && e <= p + l) { r.setEnd(n, e - p); return r; } p += l; } return null; };
let mk1 = 0;
const marks = () => { if (!window.CSS || !CSS.highlights || mk1) return; mk1 = requestAnimationFrame(() => {
  mk1 = 0; const H = { tag: new Highlight(), url: new Highlight(), ref: new Highlight(), hit: new Highlight() }; H.date = new Highlight(); H.hit.priority = 2; for (const i of ORD) (H['tag' + i] = new Highlight()).priority = 1; const add = (k, el, s, e) => { const r = span(el, s, e); if (r) H[k].add(r); };
  for (const e of [...els.values(), ...head.children]) for (const el of [e.$t, e.$n]) {
    const s = el.textContent; if (!s) continue; if (/[#@]/.test(s)) for (const m of s.matchAll(TAG)) { add('tag', el, m.index, m.index + m[0].length); const c = tagCol(m[0]); if (c) add('tag' + c, el, m.index, m.index + m[0].length); } if (s.includes('://')) for (const m of s.matchAll(URLR)) add('url', el, m.index, m.index + m[0].length);
    if (/\d-\d/.test(s)) for (const m of s.matchAll(DATE)) if (realDay(m[0])) { add('date', el, m.index, m.index + 10); if (Q && Q.dr.some(g => g[0] <= m[0] && m[0] <= g[1])) add('hit', el, m.index, m.index + 10); }
    if (/\d/.test(s)) for (const r of [...Bible.find(s), ...(el === e.$t && s.includes('(') ? (l => { const b = l.length ? bookOf(e.$o.r) : null; return b === null ? [] : inBook(l, b); })(Bible.bare(s)) : [])]) { add('ref', el, r.s, r.e); if (Q && Q.rf.some(k => Bible.meet(r, k))) add('hit', el, r.s, r.e); }
    if (Q) { const l = s.toLowerCase(); for (const w of Q.inc) for (let i = l.indexOf(w); i >= 0; i = l.indexOf(w, i + w.length)) add('hit', el, i, i + w.length); }
  }
  for (const k in H) CSS.highlights.set(k, H[k]);
}); };
new IntersectionObserver(x => { if (x[0].isIntersecting && limit < rows.length) { limit += 300; render(null); } }, { rootMargin: '900px' }).observe($('add'));

/* ---------- 커서 ---------- */
const off = el => { const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return { s: 0, e: 0 }; const g = s.getRangeAt(0), r = document.createRange(); r.selectNodeContents(el); r.setEnd(g.startContainer, g.startOffset); const a = r.toString().length; return { s: a, e: a + g.toString().length }; };
const caret = (el, s, e = s) => { const L = el.textContent.length; s = Math.min(s, L); e = Math.min(e, L); if (document.activeElement !== el) el.focus({ preventScroll: true }); const g = getSelection(), r = document.createRange(); const at = p => { const w = document.createTreeWalker(el, 4); let n, q = p, l = null; while (n = w.nextNode()) { l = n; if (q <= n.data.length) return [n, q]; q -= n.data.length; } return l ? [l, l.data.length] : [el, 0]; }; r.setStart(...at(s)); r.setEnd(...at(e)); g.removeAllRanges(); g.addRange(r); };
const ctx = () => { const a = document.activeElement, e = a?.closest?.('.row'); return e && e.$o && (a === e.$t || a === e.$n) ? { e, o: e.$o, el: a, part: a === e.$n ? 'n' : 't', ...off(a) } : null; };
let lastF = null;
const where = () => { const c = ctx(); return c ? { k: c.o.k, part: c.part, s: c.s, e: c.e } : sel ? { k: null } : lastF; };
const elOf = k => k === '@' ? head.firstChild : els.get(k);
const focus = f => {
  let e = elOf(f.k); if (!e) { const id = f.k.split('/').pop(); const o = rows.find(o => o.raw.id === id); e = o && els.get(o.k); } if (!e) return;
  const el = f.part === 'n' ? e.$n : e.$t; if (f.part === 'n') e.$n.classList.remove('no');
  if (f.s !== undefined) { const c = ctx(); if (!(c && c.el === el && c.s === f.s && c.e === (f.e ?? f.s))) caret(el, f.s, f.e ?? f.s); } else if (document.activeElement !== el) caret(el, 1e9);
  e.scrollIntoView({ block: 'nearest' }); lastF = { k: e.dataset.k, part: f.part, s: f.s, e: f.e };
};
const target = () => { const c = ctx(); if (c) return c.o; if (lastF) { const e = elOf(lastF.k); if (e) return e.$o; } return null; };
const targets = () => { if (sel) return rows.filter(o => sel.has(o.k) && !sel.has(o.pk)); const o = target(); return o ? [o] : []; };
const sibs = o => rows.filter(x => x.pk === o.pk);

/* ---------- 글 고치기 ---------- */
const typed = (e, part) => {
  const o = e.$o, id = o.r.id, v = part === 't' ? ser(parse(e.$t)) : e.$n.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''); if (o.r[part] === v) return;
  const u = undoS[undoS.length - 1], now = Date.now();
  if (!(u && u.kind === 'type' + part + id && now - u.at < 1200)) { undoS.push({ b: new Map([[id, copy(o.r)]]), f: preF && preF.k === o.k ? preF : where(), a: null, kind: 'type' + part + id, at: now }); redoS = []; } else u.at = now;
  mark(id, { ...cp(o.r) }); o.r[part] = v; undoS[undoS.length - 1].a = where(); if (part === 't') e.$h = v; else e.$m = v;
  for (const x of [...els.values(), ...head.children]) if (x !== e && x.$o.r === o.r) paint(x, x.$o);
  save(); marks();
};
let preF = null;
const setText = (o, runs) => { ed(o.r.id).t = ser(runs); };
const insertText = (c, s, m) => { const r = runsOf(c.o.r.t); run(() => { setText(c.o, [...cut(r, 0, c.s), { t: s, m: m || cut(r, Math.max(0, c.s - 1), c.s)[0]?.m || {} }, ...cut(r, c.e)]); return { k: c.o.k, s: c.s + s.length }; }); };
const enter = c => {
  const o = c.o, r = runsOf(o.r.t), L = len(r), y = ['todo', 'num'].includes(o.r.y) ? o.r.y : undefined;
  if (o.k === '@') return run(() => { const n = put(mk(zoom)); n.t = ser(cut(r, c.e)); if (c.s < L) setText(o, cut(r, 0, c.s)); give(n.id, zoom, 0); keep.add(n.id); return { k: '/' + n.id, s: 0 }; });
  if (!L && !o.has && !o.r.n && o.d > 0 && !o.raw.m) { const s = sibs(o); if (s[s.length - 1] === o) return A.outdent(); }
  run(() => {
    const i = N[o.pid].c.indexOf(o.raw.id);
    if (o.open && c.s === L && c.e === L && !Q) { const n = put(mk(o.r.id)); give(n.id, o.r.id, 0); keep.add(n.id); return { k: o.k + '/' + n.id, s: 0 }; }
    const n = put(mk(o.pid, y ? { y } : {})); keep.add(n.id); const nk = o.pk + '/' + n.id;
    if (c.s === 0 && c.e === 0 && L) { give(n.id, o.pid, i); return { k: o.k, s: 0 }; }
    if (o.has && c.e < L) { n.t = ser(cut(r, 0, c.s)); setText(o, cut(r, c.e)); give(n.id, o.pid, i); return { k: o.k, s: 0 }; }
    n.t = ser(cut(r, c.e)); if (c.e < L || c.s < c.e) setText(o, cut(r, 0, c.s)); give(n.id, o.pid, i + 1); return { k: nk, s: 0 };
  });
};
const backspace = c => { // 맨 앞에서 지우기: 앞 항목과 합친다. 처리했으면 true
  if (c.part === 'n') { if (c.o.r.n) return false; run(() => ({ k: c.o.k })); return true; }
  const o = c.o; if (o.k === '@' || c.s || c.e) return false;
  const i = rows.indexOf(o), p = rows[i - 1], r = runsOf(o.r.t);
  if (o.r.y) { run(() => { delete ed(o.r.id).y; return { k: o.k, s: 0 }; }); return true; }
  if (!len(r) && !o.has && !o.r.n) { const nx = rows[1]; delNodes([o.raw.id], () => p ? { k: p.k } : nx ? { k: nx.k, s: 0 } : zoom === 'root' ? null : { k: '@' }); return true; }
  if (!p || p.pk !== o.pk || o.raw.m || p.raw.m || (o.has && p.has) || o.r.n) return true; // 바로 위가 같은 계층일 때만
  const pr = runsOf(p.r.t); run(() => { setText(p, [...pr, ...r]); for (const c of [...o.r.c]) { take(c); give(c, p.r.id, -1); } kill(o.raw.id); for (const i in N) if (linksIn(N[i].t).includes(o.raw.id)) ed(i).t = N[i].t.replaceAll(`data-n="${o.raw.id}"`, `data-n="${p.r.id}"`); return { k: p.k, s: len(pr) }; }); return true;
};
const style = (key, val) => { // 고른 글자, 없으면 항목 전체
  const c = ctx() || (selC && elOf(selC.k) && { ...selC, o: elOf(selC.k).$o }), g = !sel && c && c.part !== 'n' && c.e > c.s;
  const os = sel ? targets() : c ? [c.o] : targets(); if (!os.length) return toast('먼저 글자나 항목을 고르세요');
  run(() => { const all = os.map(o => [o, runsOf(o.r.t)]), a = g ? c.s : 0, b = g ? c.e : 1e9;
    const on = all.every(([, r]) => cut(r, a, b).every(x => x.m[key] === val));
    for (const [o, r] of all) setText(o, [...cut(r, 0, a), ...cut(r, a, b).map(x => { const m = { ...x.m }; if (!val || on) delete m[key]; else { m[key] = val; if (key === 'c') delete m.h; if (key === 'h') delete m.c; } // 글자 색과 하이라이트는 하나만
      return { t: x.t, m }; }), ...cut(r, b)]);
    return sel || !c ? { k: null } : { k: c.o.k, s: c.s, e: c.e }; });
};
// 1만 줄이 넘으면 묻고, 10만 줄이 넘으면 넣지 않는다
const MAXN = 100000; let okBig = null;
const tooBig = (txt, again) => {
  if (txt === okBig || txt.length < 10000) { okBig = null; return false; } let n = 1; for (let i = -1; (i = txt.indexOf('\n', i + 1)) >= 0;) n++; if (n <= 10000) return false;
  const no = n > MAXN, c = n.toLocaleString(); panel(no ? '너무 큰 자료입니다' : `${c}줄을 붙여 넣을까요?`, `<div id="ex"><p id="lkT"></p><div id="lkB"><button class="pill" id="lkN">${no ? '닫기' : '취소'}</button>${no ? '' : '<button class="pill on" id="lkY">붙여 넣기</button>'}</div></div>`);
  $('lkT').textContent = no ? `${c}줄은 한 번에 넣을 수 없습니다. 앱이 멈추지 않도록 10만 줄까지만 받습니다. 노트는 그대로입니다.` : '노트가 많아지면 여는 데 시간이 더 걸립니다. 되돌리기로 취소할 수 있습니다.';
  $('lkN').onclick = () => $('panel').close(); if (!no) $('lkY').onclick = () => { $('panel').close(); okBig = txt; again(); }; $('lkN').focus(); return true;
};
const paste = (txt, c) => {
  if (tooBig(txt, () => paste(txt, c))) return;
  txt = tidy(txt);
  if (clip && clip.text.trim() === txt.trim()) { const o = c.o, k = clip; return run(() => { const top = o.k === '@'; let pid = top ? zoom : o.pid, i = top ? 0 : N[pid].c.indexOf(o.raw.id) + 1, lastId, firstId; const by = new Map(k.data.map(d => [d.id, d])); for (const id of k.ids) { if (k.mirror) { const r = real(id); if (!r) continue; lastId = mirrorOf(r.id, pid, i++); } else { lastId = load(by.get(id), by, pid); give(lastId, pid, i++); } firstId ||= lastId; keep.add(lastId); } if (k.data.length > 200) lastId = firstId; if (!lastId) return { k: o.k }; if (!top && !o.r.t && !o.has && !o.raw.m) kill(o.raw.id); return { k: (top ? '' : o.pk) + '/' + lastId }; }); }
  const ls = txt.replace(/\r/g, '').split('\n').filter(l => l.trim()); if (!ls.length) return;
  if (ls.length === 1) { const u = ls[0].trim(); if (/^https?:\/\/\S+$/.test(u) && c.e > c.s) return style('a', u); return insertText(c, ls[0]); }
  run(() => { const o = c.o, top = o.k === '@', st = [{ w: -1, id: top ? zoom : o.pid }]; let i = top ? 0 : N[o.pid].c.indexOf(o.raw.id) + 1, f; const base = st[0].id;
    for (const l of ls) { const m = l.match(/^([\s]*)(?:[-*•]\s+)?(\[[ xX]\]\s)?(.*)$/), w = m[1].replace(/\t/g, '    ').length; while (st.length > 1 && st[st.length - 1].w >= w) st.pop(); const p = st[st.length - 1].id, hd = m[3].match(/^(#{1,3}|>) (.+)$/), n = put(mk(p, { t: esc(hd ? hd[2] : m[3]) })); if (hd) n.y = LEAD[hd[1]]; if (m[2]) { n.y = 'todo'; if (/x/i.test(m[2])) n.d = 1; } if (p === base && st.length === 1) { give(n.id, p, i++); if (!f || ls.length <= 200) f = n.id; keep.add(n.id); } else give(n.id, p, -1); st.push({ w, id: n.id }); }
    if (!top && !o.r.t && !o.has && !o.raw.m) kill(o.raw.id); return { k: (top ? '' : o.pk) + '/' + f }; });
};
let clip = null;
// 값만 붙여넣기: 단계만 남기고 색, 형식, 완료, 미러는 뺀다. 빈 노드면 그 자리에, 아니면 바로 아래에
const pasteV = (txt, o) => {
  if (tooBig(txt, () => pasteV(txt, o))) return;
  const ls = tidy(txt).replace(/\r/g, '').split('\n').filter(l => l.trim()), h = quiet; if (!ls.length) return toast('붙여 넣을 글이 없습니다'); let n = 0;
  quiet = touch && !ctx(); run(() => { const empty = !o.r.t && !o.r.n && !o.has && !o.raw.m, st = [{ w: -1, id: o.pid }]; let i = N[o.pid].c.indexOf(o.raw.id) + 1, f;
    for (const l of ls) { const m = l.match(/^(\s*)(?:[-*•]\s+(?:\[[ xX]\]\s)?)?(.*)$/), w = m[1].replace(/\t/g, '    ').length; while (st.length > 1 && st[st.length - 1].w >= w) st.pop(); const p = st[st.length - 1].id, x = put(mk(p, { t: esc(m[2]) })); if (st.length === 1) { give(x.id, p, i++); f ||= x.id; } else give(x.id, p, -1); keep.add(x.id); st.push({ w, id: x.id }); n++; }
    if (empty) kill(o.raw.id); return { k: o.pk + '/' + f }; }); quiet = h; toast(`${n > 1 ? n + '개 노드를 ' : ''}글자만 붙여 넣었습니다`); };
// 연결 끊기: 이 노드 하나의 링크를 풀고, 미러면 따로 된 노드로 바꾼다. 글자, 색, 형식은 그대로. 원본에서는 링크만 푼다
const cutLinks = (o, f = null) => {
  const mir = !!o.raw.m, ln = runsOf(o.r.t).some(q => q.m.a); if (!mir && !ln) return toast('이 노드에는 끊을 링크나 미러가 없습니다');
  run(() => { let id = o.r.id; if (mir) { const i = N[o.pid].c.indexOf(o.raw.id); id = clone(o.r.id, o.pid); if (o.raw.x) N[id].x = 1; else delete N[id].x; take(o.raw.id); delete N[o.raw.id]; give(id, o.pid, i); keep.add(id); }
    if (ln) ed(id).t = ser(runsOf(N[id].t).map(q => { const m = { ...q.m }; delete m.a; return { t: q.t, m }; })); return f && { k: o.k === '@' ? '@' : o.pk + '/' + id }; });
  toast(mir && ln ? '링크와 미러 연결을 끊었습니다' : mir ? '미러 연결을 끊었습니다' : '링크를 풀었습니다');
};
const load = (d, all, pid) => { const n = put({ ...d, id: uid(), p: pid, c: [] }); n.c = d.c.map(i => load(all.get(i), all, n.id)); return n.id; };
const outText = (id, d = 0) => { const r = real(id); let s = '  '.repeat(d) + '- ' + (r.d ? '[x] ' : r.y === 'todo' ? '[ ] ' : '') + text(r).p + '\n'; if (r.n) s += r.n.split('\n').map(l => '  '.repeat(d + 1) + l + '\n').join(''); if (!N[id].m) for (const c of r.c) s += outText(c, d + 1); return s; };
// 마크다운으로 바꾸기: 형식(H1, To-Do…)과 글자 모양, 색까지
const HEX = { c: ['#c62828', '#b45309', '#8a6d00', '#2e7d32', '#00796b', '#1d4ed8', '#7b1fa2', '#77717d', '#d01c78', '#7a4a24'], h: ['#ffd0cd', '#ffdcb5', '#fff19a', '#cbf0c8', '#bdeee8', '#cfe0ff', '#ecd2f7', '#e3e0e6', '#ffcbe6', '#e6d0bb'] };
const WFC = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'gray', 'pink', 'brown'];
const mdRuns = h => runsOf(h).map(({ t, m }) => {
  t = t.replace(/\u200b/g, ''); const [, a, x, z] = t.match(/^(\s*)([^]*?)(\s*)$/); if (!x) return t; let o = x;
  if (m.k) o = '`' + o + '`'; if (m.s) o = `~~${o}~~`; if (m.i) o = `*${o}*`; if (m.b) o = `**${o}**`; if (m.u) o = `<u>${o}</u>`;
  if (m.c) o = `<span style="color:${HEX.c[m.c - 1]}">${o}</span>`; if (m.h) o = `<mark style="background:${HEX.h[m.h - 1]}">${o}</mark>`;
  if (m.a) o = m.a[0] === '#' ? `[[${x}]]` : `[${o}](${m.a})`; return a + o + z; }).join('');
const mdText = (id, d = 0, num = 0) => {
  const r = real(id), y = r.y, pad = '    '; const t = y === 'code' ? (text(r).p ? '`' + text(r).p + '`' : '') : mdRuns(r.t);
  let s = pad.repeat(d) + (y === 'num' ? `${num || 1}. ` : '- ') + (r.d ? '[x] ' : y === 'todo' ? '[ ] ' : '') + ({ h1: '# ', h2: '## ', h3: '### ', quote: '> ' }[y] || '') + t + '\n';
  if (r.n) s += r.n.split('\n').map(l => pad.repeat(d + 1) + l + '\n').join(''); return N[id].m && d ? s : s + mdList(r.c, d + 1); };
const mdList = (ids, d = 0) => { let n = 0; return ids.map(i => { const r = real(i); if (!r) return ''; n = r.y === 'num' ? n + 1 : 0; return mdText(i, d, n); }).join(''); };
// OPML 글자 모양은 워크플로위처럼 태그로 담는다
const wfHtml = h => h.replace(/\u200b/g, '').replace(/<span class="([^"]*)">/g, (_, k) => `<span class="colored ${k.split(' ').map(c => (c[0] === 'c' ? 'c-' : 'bc-') + WFC[c.slice(1) - 1]).join(' ')}">`).replace(/<a data-n="/g, '<a href="#');
const setClip = (os, mirror) => { const data = [], go = i => { data.push(copy(N[i])); N[i].c.forEach(go); }; os.forEach(o => go(o.raw.id)); clip = { ids: os.map(o => o.raw.id), mirror, data, text: mirror ? os.map(o => name(o.r)).join('\n') : os.map(o => outText(o.raw.id)).join('') }; return clip.text; };

/* ---------- 이동 ---------- */
const go = (id, f) => { id = real(id)?.id || 'root'; const h = '#' + (id === 'root' ? 'home' : id); if (location.hash !== h) { nextF = f; location.hash = h; } else { zoom = id; render(f); } };
let nextF;
// 검색어는 방문 기록에 함께 남겨서, 결과에서 들어갔다가 뒤로 오면 그 검색 결과를 그대로 보인다
const views = new Map(); let back = null;
const keepQ = () => { try { history.replaceState(q ? { q } : null, ''); } catch { } };
const onHash = () => {
  const id = location.hash.slice(1), z = N[id] ? real(id)?.id : 'root', f = nextF; nextF = undefined; if (!z || z === zoom) return;
  let old = null; try { old = history.state?.q || null; } catch { }
  const from = zoom; if (shownQ) { views.set(from + '|' + shownQ, { y: lastY, limit, open: [...openS] }); back = { id: from, q: shownQ }; }
  zoom = z; limit = 250; sel = null; keep.clear(); openS.clear(); lastF = null; document.activeElement?.blur?.();
  const to = f === 'q' ? q : old || ''; let v = null;
  if (to) { v = views.get(z + '|' + to); if (v) { limit = v.limit; v.open.forEach(([k, z]) => openS.set(k, z)); } back = null; }
  q = to; Q = query(to); $('q').value = to; document.body.classList.toggle('finding', !!to); keepQ(); if (z === 'root') back = null;
  render(to ? null : f || null); scrollTo(0, v ? v.y : 0); lastY = scrollY; if (innerWidth < 1000) document.body.classList.remove('side');
};
addEventListener('hashchange', onHash);
let lastY = 0, shownQ = ''; try { history.scrollRestoration = 'manual'; } catch { }
const here = () => { const i = location.hash.slice(1); return (N[i] ? real(i)?.id : 'root') === zoom; }; addEventListener('scroll', () => { if (shownQ && here()) lastY = scrollY; }, { passive: true });
const endFind = () => { $('q').value = ''; document.body.classList.remove('finding'); $('q').blur(); search(''); };
const search = s => { q = s; Q = query(s); back = null; lastY = 0; keepQ(); keep.clear(); openS.clear(); limit = 250; sel = null; render(null); if (s) scrollTo(0, 0); };
const setSel = (a, b) => { const i = rows.findIndex(o => o.k === a), j = rows.findIndex(o => o.k === b); if (i < 0 || j < 0) return; const [x, y] = i < j ? [i, j] : [j, i]; let s = rows.slice(x, y + 1); const d = Math.min(...s.map(o => o.d)); if (s[0].d > d) { let k = x; while (rows[k].d > d) k--; s = rows.slice(k, y + 1); } sel = new Set(s.map(o => o.k)); for (const o of rows) if (sel.has(o.pk)) sel.add(o.k); anc = [a, b]; document.activeElement?.blur?.(); getSelection().removeAllRanges(); for (const e of els.values()) e.classList.toggle('on', sel.has(e.dataset.k)); bar(); els.get(b)?.scrollIntoView({ block: 'nearest' }); };
let anc = null;
const unsel = f => { sel = null; anc = null; render(f); };

/* ---------- 명령 ---------- */
const many = fn => () => { const os = targets().filter(o => o.k !== '@'); if (os.length) fn(os, sel); };
const reSel = (ids) => { sel = new Set(); const f = () => { for (const o of rows) if (ids.includes(o.raw.id) || sel.has(o.pk)) sel.add(o.k); anc = [...sel].length ? [[...sel][0], [...sel].pop()] : null; render(null); }; f(); };
const act = (os, s, fn) => { const ids = os.map(o => o.raw.id); run(() => { const f = fn(); return s ? null : f; }); if (s) reSel(ids); };
const type = y => many((os, s) => act(os, s, () => { const on = os.every(o => o.r.y === y); for (const o of os) { const n = ed(o.r.id); if (on || !y) delete n.y; else n.y = y; } }));
const sibling = d => () => { const p = N[zoom].p; if (!p) return; const c = N[p].c.filter(i => !N[i].m), n = c[c.indexOf(zoom) + d]; if (n) go(n); };
const A = {
  zoomIn: () => { const o = target(); if (o && o.k !== '@') go(o.r.id, { k: '@' }); },
  zoomOut: () => { if (zoom !== 'root') { const z = zoom; go(N[z].p, { k: '/' + z }); } },
  home: () => go('root'),
  today: () => { const d = new Date(), W = '일월화수목금토'[d.getDay()]; let p = 'root'; const need = []; run(() => { for (const t of ['달력', `${d.getFullYear()}년`, `${d.getMonth() + 1}월`, `${d.getMonth() + 1}월 ${d.getDate()}일 (${W})`]) { let f = N[p].c.find(i => !N[i].m && text(N[i]).p === t); if (!f) { const n = put(mk(p, { t })); give(n.id, p, -1); f = n.id; } p = f; } return null; }); go(p, { k: '@' }); },
  jump: () => { const c = ctx(); if (c && c.e > c.s && c.part === 't') return linkSel(c); picker('jump'); },
  prevPage: sibling(-1), nextPage: sibling(1),
  prevSib: () => { const o = target(); if (!o) return; const s = sibs(o), x = s[s.indexOf(o) - 1]; if (x) focus({ k: x.k }); }, nextSib: () => { const o = target(); if (!o) return; const s = sibs(o), x = s[s.indexOf(o) + 1]; if (x) focus({ k: x.k }); },
  search: () => { if (sel) return unsel(); if (document.activeElement === $('q') || Q) { $('q').value = ''; document.body.classList.remove('finding'); const f = lastF; search(''); if (f) focus(f); else $('q').blur(); } else { document.body.classList.add('finding'); $('q').focus(); $('q').select(); if (!Q) render(null); } },
  note: () => { const c = ctx(); if (c && c.part === 'n') return focus({ k: c.o.k }); const o = target(); if (!o) return; const e = elOf(o.k); e.$keep = 1; e.$n.classList.remove('no'); caret(e.$n, 1e9); e.$keep = 0; },
  done: () => { const os = targets(), s = sel; if (os.length) act(os, s, () => { const on = os.every(o => o.r.d); for (const o of os) { const n = ed(o.r.id); if (on) delete n.d; else n.d = 1; } if (hide && !on) { const l = os[os.length - 1], x = rows[rows.indexOf(l) + 1]; return x ? { k: x.k } : null; } }); },
  date: () => { const c = ctx(), o = target(); if (!o) return toast('먼저 넣을 자리를 누르세요'); const L = text(o.r).p.length; datePick(o, c?.part || 't', c ? c.s : L, c ? c.e : L); },
  dateQ: () => { const v = $('q').value.match(DTOK)?.[2], g = v && span2(v), ok = g && g[0] > '0001' && g[1] < '9998', D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }; hideDate();
    const has = new Set(); for (const i in N) if (!N[i].m) for (const d of dates(N[i])) has.add(d); DP = { search: true, has, range: !!ok && g[0] !== g[1], s: ok ? g[0] : null, e: ok ? g[1] : null, day: ok ? D(g[0]) : plus(new Date(), 0) }; drawDate(); $('datep').showModal(); popAt($('datep'), $('calB').getBoundingClientRect(), true); $('dg').querySelector('[tabindex="0"]').focus(); },
  dup: many((os, s) => { let L; run(() => { const l = os[os.length - 1]; let i = N[l.pid].c.indexOf(l.raw.id) + 1; for (const o of os) { const id = clone(o.raw.id, l.pid); give(id, l.pid, i++); L = l.pk + '/' + id; keep.add(id); } return s ? null : { k: L }; }); if (s) unsel({ k: L }); }),
  del: many(os => { const i = rows.indexOf(os[0]), p = rows[i - 1]; delNodes(os.map(o => o.raw.id), () => p ? { k: p.k } : null, true); }),
  mirror: many(os => { const t = setClip(os, true); navigator.clipboard?.writeText(t).catch(() => 0); toast('미러를 복사했습니다. 넣을 곳에 붙여 넣으세요.'); }),
  mirrorFrom: () => { const o = target(); if (!o) return toast('먼저 넣을 자리를 누르세요'); picker('mirror', { o }); },
  detach: () => { const o = target(); if (!o || !o.raw.m) return toast('미러 항목이 아닙니다'); run(() => { const i = N[o.pid].c.indexOf(o.raw.id), id = clone(o.r.id, o.pid); take(o.raw.id); delete N[o.raw.id]; give(id, o.pid, i); return { k: o.pk + '/' + id }; }); toast('따로 떼어 냈습니다'); },
  clean: () => { const o = target(); if (o) cutLinks(o, !quiet); },
  copyLink: many(os => { const h = os.map(o => `[[${name(o.r)}]]`).join('\n'); linkClip = { t: h, id: os[0].r.id, n: name(os[0].r) }; navigator.clipboard?.writeText(h).catch(() => 0); toast('링크를 복사했습니다'); }),
  move: many((os, s) => picker('move', { os, s })),
  indent: many((os, s) => act(os, s, () => { const o0 = os[0], b = sibs(o0), p = b[b.indexOf(o0) - 1]; if (!p || os.some(o => above(o.raw.id, p.r.id))) return; if (p.raw.x) delete ed(p.raw.id).x; let k; for (const o of os) { if (o.pk !== o0.pk) continue; take(o.raw.id); give(o.raw.id, p.r.id, -1); keep.add(o.raw.id); k = p.k + '/' + o.raw.id; } if (Q) openS.set(p.k, 'all'); const c = ctx(); return { k, part: c?.part, s: c?.s, e: c?.e }; })),
  outdent: many((os, s) => act(os, s, () => { const p = rows.find(x => x.k === os[0].pk); if (!p) return; let i = N[p.pid].c.indexOf(p.raw.id) + 1, k; for (const o of os) { if (o.pk !== p.k || above(o.raw.id, p.pid)) continue; take(o.raw.id); give(o.raw.id, p.pid, i++); keep.add(o.raw.id); k = p.pk + '/' + o.raw.id; } const c = ctx(); return { k, part: c?.part, s: c?.s, e: c?.e }; })),
  up: many((os, s) => act(os, s, () => { const b = sibs(os[0]), x = b[b.indexOf(os[0]) - 1]; if (!x) return; const c = ed(x.pid).c; c.splice(c.indexOf(x.raw.id), 1); c.splice(c.indexOf(os.filter(o => o.pk === x.pk).pop().raw.id) + 1, 0, x.raw.id); })),
  down: many((os, s) => act(os, s, () => { const l = os.filter(o => o.pk === os[0].pk).pop(), b = sibs(l), x = b[b.indexOf(l) + 1]; if (!x) return; const c = ed(x.pid).c; c.splice(c.indexOf(x.raw.id), 1); c.splice(c.indexOf(os[0].raw.id), 0, x.raw.id); })),
  open: many((os, s) => fold(os, s, 0)), shut: many((os, s) => fold(os, s, 1)), toggle: many((os, s) => fold(os, s, os[0].open ? 1 : 0)),
  openAll: () => run(() => { const g = id => { for (const c of N[id].c) { if (N[c].x) delete ed(c).x; g(c); } }; g(zoom); }), shutAll: () => run(() => { for (const c of N[zoom].c) if (real(c)?.c.length) ed(c).x = 1; return null; }),
  bold: () => style('b', 1), italic: () => style('i', 1), under: () => style('u', 1), strike: () => style('s', 1), code: () => style('k', 1), hl: () => { const c = ctx(); if (sel || c && c.part === 't' && c.e > c.s) style(lastK(), last[lastK()]); },
  copy: many(os => { navigator.clipboard?.writeText(setClip(os, false)).catch(() => 0); toast('복사했습니다. 넣을 곳에 붙여 넣으세요.'); }),
  link: () => { const c = ctx() || (selC && { ...selC, o: elOf(selC.k)?.$o }); if (c && c.o && c.e > c.s) linkSel(c); else { const o = target(); if (o) picker('link', { o, s: c?.s ?? 1e9 }); } },
  h1: type('h1'), h2: type('h2'), h3: type('h3'), para: type('para'), codeb: type('code'), quote: type('quote'), bullet: type(''), todo: type('todo'), num: type('num'),
  hideDone: () => { hide = !hide; keep.clear(); save(); render(where()); toast(hide ? '완료한 항목을 숨겼습니다' : '완료한 항목을 보입니다'); },
  star: () => { if (zoom === 'root') return toast('항목을 확대한 뒤 즐겨찾기에 넣으세요'); star.includes(zoom) ? star = star.filter(i => i !== zoom) : star.push(zoom); save(); render(null); toast(star.includes(zoom) ? '즐겨찾기에 넣었습니다' : '즐겨찾기에서 뺐습니다'); },
  sidebar: () => { document.body.classList.toggle('side'); side(); fitCrumb(); }, replace: () => replPanel(),
  keys: () => keysPanel(), palette: () => picker('cmd', { f: where() }), export: () => exportPanel(), import: () => importPanel(), font: () => fontPanel(), twin: () => twinPanel(), bible: () => biblePanel(), settings: () => settings(), drive: () => drivePanel(), backup: () => backupPanel(),
  save: () => flush().then(() => storeOK && toast('이 브라우저에 저장했습니다')), undo: () => swap(undoS, redoS, true), redo: () => swap(redoS, undoS, false),
  selAll: () => { const o = target(); if (o && o.k !== '@') { const s = sibs(o); setSel(s[0].k, s[s.length - 1].k); } },
  sort: () => { const o = target(); if (o) run(() => { const n = ed(o.r.id); n.c.sort((a, b) => name(real(a)).localeCompare(name(real(b)), 'ko', { numeric: true })); }); },
};
const fold = (os, s, x) => { if (Q) { for (const o of os) openS.set(o.k, x ? 'shut' : 'all'); return render(where()); } for (const o of os) if (o.has) { mark(o.raw.id, cp(o.raw)); if (x) N[o.raw.id].x = 1; else delete N[o.raw.id].x; } save(); const c = ctx(); render(s ? null : c ? where() : null); };
let linkClip = null;
const linkSel = c => picker('link', { o: c.o, s: c.s, e: c.e, label: 1 });
// [명령, 이름, Mac, Windows]  M=⌘ K=Ctrl O=⌥/Alt S=⇧
const CMDS = { '이동과 검색': [['jump', '전체에서 찾아가기', 'M-KeyK', 'K-KeyK'], ['search', '이 항목 안에서 검색, 끝내기', '-Escape', '-Escape'], ['replace', '찾기/바꾸기', 'MS-KeyF', 'KS-KeyF'], ['dateQ', '날짜 검색'], ['zoomIn', '확대', 'M-Period', 'O-Period'], ['zoomOut', '한 단계 나가기', 'M-Comma', 'O-Comma'], ['home', '홈으로', 'M-Quote', 'K-Quote'], ['today', '오늘 날짜로', 'K-KeyT', 'O-KeyT'], ['prevPage', '이전 형제 페이지', 'MS-Digit9', 'OS-Digit9'], ['nextPage', '다음 형제 페이지', 'MS-Digit0', 'OS-Digit0'], ['prevSib', '이전 형제 항목', 'MO-ArrowUp', 'KO-ArrowUp'], ['nextSib', '다음 형제 항목', 'MO-ArrowDown', 'KO-ArrowDown']],
  '항목 편집': [['note', '메모', 'S-Enter', 'S-Enter'], ['date', '날짜 넣기', '!!', '!!'], ['done', '완료', 'M-Enter', 'K-Enter'], ['indent', '들여쓰기', '-Tab', '-Tab'], ['outdent', '내어쓰기', 'S-Tab', 'S-Tab'], ['up', '위로 옮기기', 'MS-ArrowUp', 'OS-ArrowUp'], ['down', '아래로 옮기기', 'MS-ArrowDown', 'OS-ArrowDown'], ['move', '이동', 'MK-KeyM', 'KO-KeyM'], ['dup', '복제', 'MS-KeyD', 'OS-KeyD'], ['del', '삭제', 'MS-Backspace', 'KS-Backspace'], ['open', '펼치기', 'M-ArrowDown', 'K-ArrowDown'], ['shut', '접기', 'M-ArrowUp', 'K-ArrowUp'], ['toggle', '펼치기와 접기', 'K-Space', 'K-Space']],
  '미러와 링크': [['mirror', '미러 복사', 'MS-KeyM', 'OS-KeyM'], ['mirrorFrom', '미러 넣기', '((', '(('], ['detach', '미러 분리'], ['clean', '연결 끊기'], ['link', '링크 넣기', '[[', '[['], ['copyLink', '링크 복사', 'MS-KeyL', 'OS-KeyL']],
  '글자 모양': [['bold', '굵게', 'M-KeyB', 'K-KeyB'], ['italic', '기울임', 'M-KeyI', 'K-KeyI'], ['under', '밑줄', 'M-KeyU', 'K-KeyU'], ['strike', '취소선', 'MS-KeyX', 'KS-KeyX'], ['code', '인라인 코드', 'MS-KeyC', 'KS-KeyC'], ['hl', '최근에 쓴 색', 'MS-KeyH', 'KS-KeyH']],
  '형식': [['h1', 'H1', 'MO-Digit1', 'KO-Digit1'], ['h2', 'H2', 'MO-Digit2', 'KO-Digit2'], ['h3', 'H3', 'MO-Digit3', 'KO-Digit3'], ['para', '문단', 'MO-Digit4', 'KO-Digit4'], ['codeb', '코드', 'MO-Digit6', 'KO-Digit6'], ['quote', '인용', 'MO-Digit7', 'KO-Digit7'], ['bullet', '불릿', 'MO-Digit8', 'KO-Digit8'], ['todo', 'To-Do', 'MO-Digit9', 'KO-Digit9'], ['num', '번호', 'MO-Digit0', 'KO-Digit0']],
  '보기와 그 밖': [['hideDone', '완료 항목 숨기기', 'M-KeyO', 'K-KeyO'], ['star', '즐겨찾기', 'MS-Digit8', 'KS-Digit8'], ['sidebar', '왼쪽 목록', 'K-KeyL', 'O-KeyL'], ['keys', '단축키 보기', 'M-Slash', 'K-Slash'], ['palette', '명령 찾기', 'O-KeyW', 'O-KeyW'], ['export', '내보내기', 'MS-KeyE', 'OS-KeyE'], ['import', '가져오기'], ['settings', '설정'], ['bible', '성경 원문'], ['twin', '같은 노드 미러로 잇기'], ['font', '폰트'], ['backup', '백업과 복원'], ['save', '저장', 'M-KeyS', 'K-KeyS'], ['undo', '되돌리기', 'M-KeyZ', 'K-KeyZ'], ['redo', '다시 실행', 'MS-KeyZ', 'KS-KeyZ'], ['openAll', '모두 펼치기'], ['shutAll', '모두 접기'], ['sort', '하위 노드 정렬']] };
const ALIAS = { h1: '제목 1', h2: '제목 2', h3: '제목 3', todo: '할 일 할일 체크', bullet: '글머리 보통', quote: 'quote', codeb: 'code 코드 블록', num: '번호 목록', sort: '가나다순', detach: '떼어 내기', mirrorFrom: '가져오기' };
// 프리셋은 CMDS(워크플로위 기본), 바꾼 것만 keymap에 기기 종류별로 둔다
const KEYS = {}, ALLC = Object.values(CMDS).flat(), LOCK = ['search', 'note', 'indent', 'outdent', 'mirrorFrom', 'link', 'date'];
const preset = id => ALLC.find(c => c[0] === id)?.[mac ? 2 : 3] || '', mine = () => keymap[mac ? 'm' : 'w'], keyOf = id => mine()[id] ?? preset(id);
const buildKeys = () => { for (const k in KEYS) delete KEYS[k]; KEYS[mac ? 'M-KeyY' : 'K-KeyY'] = 'redo'; for (const c of ALLC) { const k = keyOf(c[0]); if (k.length > 2) KEYS[k] = c[0]; } };
const nice = s => { if (!s) return ''; if (s.length === 2 && !s.includes('-')) return s; const [m, k] = s.split(/-(.+)/), K = { Period: '.', Comma: ',', Quote: "'", Slash: '/', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Space: 'Space', Backspace: 'Backspace', Equal: '=', Minus: '-', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Backquote: '`', ArrowLeft: '←', ArrowRight: '→' }[k] || k.replace(/Key|Digit/, ''); const M = mac ? { M: '⌘', K: '⌃', O: '⌥', S: '⇧' } : { K: 'Ctrl+', O: 'Alt+', S: 'Shift+' }; return [...m].map(x => M[x]).join('') + K; };

/* ---------- 창 ---------- */
let P = null;
// 찾아가기 단축어: keymap.go = { 단축어: 노드 }. keymap에 두면 드라이브와 백업에 함께 실리고 예전 버전도 그대로 지킨다
const goKey = s => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(), goOf = id => Object.keys(keymap.go || {}).find(k => keymap.go[k] === id) || '', goTo = k => { const id = Object.hasOwn(keymap.go || {}, k) && keymap.go[k]; return id && N[id] && !N[id].m ? id : null; };
// 성경 책 노드는 약호로 바로 찾는다. 같은 이름이 여럿이면 하위 노드가 가장 많은 것
const bookNode = k => { const b = Bible.key(k); if (b === undefined) return null; const size = i => N[i].c.reduce((s, c) => s + size(c), 1); let best = null, z = 0; for (const i in N) { const n = N[i]; if (i === 'root' || n.m || !n.t || n.t.length > 200 || Bible.book(text(n).p) !== b) continue; const w = size(i); if (w > z) { z = w; best = i; } } return best; };
const setGo = id => { P.sc = id; P.was = $('pi').value; $('pi').value = goOf(id); $('pi').placeholder = '단축어 (예: 마)'; found(); $('pi').focus(); $('pi').select(); };
const endGo = ok => { const id = P.sc, k = goKey($('pi').value), old = goOf(id); P.sc = null; $('pi').placeholder = '찾아갈 항목이나 성구'; if (ok && k !== old) { const g = { ...keymap.go }; delete g[old]; if (k) g[k] = id; keymap.go = g; save(); } $('pi').value = ok && k || P.was; found(); $('pi').focus(); };
const picker = (mode, o = {}) => { P = { mode, o, i: 0, f: o.f || where(), res: [] }; $('pi').value = ''; $('pi').placeholder = { jump: '찾아갈 항목이나 성구', link: '링크할 항목이나 주소', mirror: '미러로 가져올 항목', move: '어디로 옮길까요?', cmd: '명령 이름' }[mode]; tabs(); found(); if (!$('pick').open) $('pick').showModal(); $('pi').focus(); };
const tabs = () => { const t = $('pt'); t.replaceChildren(); if (P.mode !== 'link' && P.mode !== 'mirror' || P.o.label) return; for (const [m, n] of [['mirror', '미러'], ['link', '링크']]) { const b = document.createElement('button'); b.className = 'pill' + (P.mode === m ? ' on' : ''); b.textContent = n; b.onclick = () => { P.mode = m; tabs(); found(); $('pi').focus(); }; t.append(b); } if (!touch) { const s = document.createElement('small'); s.textContent = 'Tab으로 전환'; s.style.cssText = 'align-self:center;color:var(--dim)'; t.append(s); } };
const found = () => {
  const s = $('pi').value.trim(), res = [];
  if (P.sc) { const k = goKey(s), old = goOf(P.sc), at = goTo(k); res.push({ t: name(N[P.sc]), sub: !k ? (old ? 'Enter를 누르면 단축어를 없앱니다' : '단축어를 쓰고 Enter를 누르세요') : at && at !== P.sc ? `‘${name(N[at])}’의 단축어입니다. Enter를 누르면 이 노드로 바꿉니다` : 'Enter를 누르면 저장합니다', save: 1 }); }
  else if (P.mode === 'cmd') { for (const g of Object.values(CMDS)) for (const c of g) if (!s || (c[1] + ' ' + (ALIAS[c[0]] || '')).toLowerCase().includes(s.toLowerCase())) res.push({ t: c[1], key: nice(keyOf(c[0])), cmd: c[0] }); }
  else {
    const Qx = query(s), bad = id => P.mode === 'move' && P.o.os.some(o => above(o.raw.id, id)) || P.mode === 'mirror' && above(id, P.o.o.pid);
    if (P.mode === 'move' && (!s || '홈'.includes(s))) res.push({ t: '홈', id: 'root' });
    if (P.mode === 'link' && /^https?:\/\/\S+$/.test(s)) res.push({ t: s, sub: '웹 주소로 링크', url: s });
    const low = s.toLowerCase(), src = s ? Object.keys(N) : [...star, ...N.root.c, zoom].filter((x, i, a) => a.indexOf(x) === i);
    const hit = []; for (const id of src) { const n = N[id]; if (!n || n.m || id === 'root' || !n.t && !n.n || Qx && !Qx.test(n, n) || bad(id)) continue; const p = text(n).p.toLowerCase(); hit.push([p === low ? 0 : p.startsWith(low) ? 1 : p.includes(low) ? 2 : 3, p.length, n]); if (hit.length > 3000) break; }
    const top = P.mode === 'jump' && s ? [goTo(goKey(s)), bookNode(goKey(s))].filter((x, i, a) => x && a.indexOf(x) === i) : []; for (const id of top) res.push({ t: name(N[id]), sub: path(id), id, go: goOf(id) || goKey(s) });
    if (s) hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const h of hit.slice(0, 60)) if (!top.includes(h[2].id)) res.push({ t: name(h[2]), sub: path(h[2].id), id: h[2].id });
    if (P.mode === 'link' && s && !/^https?:/.test(s)) res.push({ t: `“${s}” 새로 만들고 링크`, sub: '홈 맨 아래에 만듭니다', make: s });
  }
  P.res = res; P.i = 0; const l = $('pl'); l.replaceChildren(...res.map((r, i) => { const b = document.createElement('button'), a = document.createElement('span'); b.tabIndex = -1; a.innerHTML = '<b></b>'; { const w = $('pi').value.trim().toLowerCase(), at = w ? r.t.toLowerCase().indexOf(w) : -1; a.firstChild.textContent = at > 50 ? '…' + r.t.slice(at - 20) : r.t; } if (r.sub) { const m = document.createElement('small'); m.textContent = r.sub; a.append(m); } b.append(a); if (r.key) { const k = document.createElement('kbd'); k.textContent = r.key; b.append(k); } if (P.mode === 'jump' && r.id && !P.sc) { const k = document.createElement('kbd'), g = r.go || goOf(r.id); k.className = 'go' + (g ? ' has' : ''); k.textContent = g || '단축어'; k.title = g ? '단축어 바꾸기' : '단축어 정하기'; b.append(k); } if (!i) b.className = 'on'; b.onclick = e => e.target.closest('.go') ? setGo(r.id) : choose(i); return b; }));
  if (!res.length) { const p = document.createElement('p'); p.textContent = '맞는 항목이 없습니다.'; l.append(p); } l.scrollTop = 0;
};
const choose = i => {
  const r = P.res[i]; if (!r) return; if (P.sc) return endGo(true); const { mode, o, f } = P; P.picked = 1; $('pick').close();
  if (mode === 'cmd') { if (f) focus(f); return A[r.cmd](); }
  if (mode === 'jump') { if (q) { $('q').value = ''; q = ''; Q = null; } return go(r.id); }
  if (mode === 'move') { const ids = o.os.map(x => x.raw.id); sel = null; run(() => { for (const id of ids) { take(id); give(id, r.id, -1); } return null; }); return toast(`‘${r.t}’ 아래로 옮겼습니다`); }
  if (mode === 'mirror') { const t = o.o; return run(() => { let k, runs = runsOf(t.r.t); if (o.trig) { runs = [...cut(runs, 0, o.trig - 2), ...cut(runs, o.trig)]; setText(t, runs); } const top = t.k === '@', i = top ? 0 : N[t.pid].c.indexOf(t.raw.id), pid = top ? zoom : t.pid, empty = !top && !len(runs) && !t.has && !t.raw.m && !t.r.n; const id = mirrorOf(r.id, pid, top ? 0 : i + 1); keep.add(id); if (empty) kill(t.raw.id); return { k: (top ? '' : t.pk) + '/' + id }; }); }
  if (mode === 'link') run(() => {
    let a = r.url || '#' + r.id, nm = r.t; if (r.make) { const n = put(mk('root', { t: esc(r.make) })); give(n.id, 'root', -1); a = '#' + n.id; nm = r.make; }
    const runs = runsOf(o.o.r.t); if (o.label) { setText(o.o, [...cut(runs, 0, o.s), ...cut(runs, o.s, o.e).map(x => ({ t: x.t, m: { ...x.m, a } })), ...cut(runs, o.e)]); return { k: o.o.k, s: o.e }; }
    const at = o.trig ? o.trig - 2 : Math.min(o.s, len(runs)), end = o.trig || at; setText(o.o, [...cut(runs, 0, at), { t: nm, m: { a } }, { t: ' ', m: {} }, ...cut(runs, end)]); return { k: o.o.k, s: at + nm.length + 1 }; });
};
$('pi').addEventListener('input', found);
$('pick').addEventListener('close', () => { if (P && !P.picked && P.f && P.f.k) focus(P.f); });
$('pick').addEventListener('cancel', e => { if (P?.sc) { e.preventDefault(); endGo(false); } });
$('pick').addEventListener('keydown', e => { if (e.isComposing || e.keyCode === 229) return; if (P.sc && e.key === 'Escape') { e.preventDefault(); return endGo(false); } const mv = d => { e.preventDefault(); const b = $('pl').querySelectorAll('button'); if (!b.length) return; b[P.i]?.classList.remove('on'); P.i = (P.i + d + b.length) % b.length; b[P.i].classList.add('on'); b[P.i].scrollIntoView({ block: 'nearest' }); }; if (e.key === 'ArrowDown') mv(1); else if (e.key === 'ArrowUp') mv(-1); else if (e.key === 'Enter' && e.target === $('pi')) { e.preventDefault(); choose(P.i); } else if (e.key === 'Tab' && $('pt').children.length) { e.preventDefault(); P.mode = P.mode === 'link' ? 'mirror' : 'link'; tabs(); found(); } });
for (const d of ['pick', 'panel']) { $(d).addEventListener('click', e => { if (e.target === $(d) || e.target.closest('[data-close]')) $(d).close(); }); }
let fromSet = false; // 설정에서 들어간 창이면 뒤로 단추를 보인다
// 컴퓨터에서는 창을 누른 자리 옆에 띄운다. at: 기준 사각형, end: 오른쪽 끝을 맞출 때
const popAt = (d, at, end) => { const on = !!at && !touch && innerWidth > 700; d.$at = on ? [at, end] : null; d.classList.toggle('pop', on); if (!on) { d.style.left = d.style.top = ''; return; }
  const w = d.offsetWidth, h = d.offsetHeight, x = end ? at.right - w : at.left, y = at.bottom + 4; d.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; d.style.top = (y + h <= innerHeight - 8 ? y : at.top - h - 4 >= 8 ? at.top - h - 4 : Math.max(8, innerHeight - h - 8)) + 'px'; };
const rePop = d => { if (d.open && d.$at) popAt(d, ...d.$at); };
const panel = (t, html) => { popAt($('panel')); $('pbk').hidden = !fromSet; $('ph').textContent = t; $('pb').innerHTML = html; $('panel').showModal(); };
let rec = null; // 새 키를 기다리는 명령
const keysPanel = () => {
  const y = $('keys')?.scrollTop || 0, ch = Object.keys(mine()).length; rec = null;
  const row = c => { const k = nice(keyOf(c[0])), lock = LOCK.includes(c[0]), diff = c[0] in mine(); return `<p data-c="${c[0]}"><span>${c[1]}</span>${lock ? `<kbd>${esc(k)}</kbd>` : `${diff ? `<button class="undo" title="프리셋으로">↺</button>` : ''}<button class="key${diff ? ' diff' : ''}">${esc(k) || '없음'}</button>`}</p>`; };
  const html = `<div id="kh"><span>키를 눌러 바꿀 수 있습니다. 프리셋: 워크플로위 (${mac ? 'Mac' : '윈도우'})</span>${ch ? '<button class="pill" id="kr">모두 프리셋으로</button>' : ''}</div><div id="keys">${Object.entries(CMDS).map(([g, l]) => `<section><h3>${g}</h3>${l.map(row).join('')}</section>`).join('')}<section><h3>글자로 바꾸기</h3>${[['명령 목록', '/'], ['To-Do', '[] 띄어쓰기'], ['완료한 To-Do', '[x] 띄어쓰기'], ['H1, H2, H3', '# ## ### 띄어쓰기'], ['번호', '1. 띄어쓰기'], ['인용', '> 띄어쓰기'], ['코드', '``` 띄어쓰기'], ['불릿', '- 띄어쓰기'], ['굵게', '**글자**'], ['기울임', '*글자*'], ['취소선', '~~글자~~'], ['인라인 코드', '`글자`'], ['최근에 쓴 색', '==글자=='], ['날짜 고르기', '!!'], ['따옴표 짝', '"'], ['글자만 붙여넣기', (mac ? '⌘⇧' : 'Ctrl+Shift+') + 'V'], ['검색창: 하루', '날짜:오늘'], ['검색창: 기간', '날짜:2026-12-01~2026-12-31'], ['날짜를 YYYY-MM-DD로', '날짜 뒤에서 Tab']].map(([a, b]) => `<p><span>${a}</span><kbd>${esc(b)}</kbd></p>`).join('')}</section></div>`;
  if ($('panel').open && $('keys')) $('pb').innerHTML = html; else panel('단축키', html); $('keys').scrollTop = y;
  $('keys').onclick = e => { const p = e.target.closest('[data-c]'), b = e.target.closest('button'); if (!p || !b) return; const id = p.dataset.c; if (b.className === 'undo') { const k = preset(id), o = KEYS[k]; if (k.length > 2 && o && o !== id) return clash(id, k, o); return setKey(id, null); } if (b.dataset.y) return setKey(id, b.dataset.y, true); if (b.dataset.n) return keysPanel(); if (rec) { keysPanel(); return; } rec = { id, p }; p.innerHTML = `<span></span><button class="key rec">새 키를 누르세요</button>`; p.firstChild.textContent = 'Esc 취소, Backspace 없애기'; p.lastChild.focus(); };
  if ($('kr')) $('kr').onclick = () => { keymap[mac ? 'm' : 'w'] = {}; buildKeys(); save(); keysPanel(); toast('프리셋으로 되돌렸습니다'); };
};
const setKey = (id, k, steal) => { const m = mine(); if (k && steal) { const o = KEYS[k]; if (o && o !== id) m[o] = ''; } if (k === null || k === preset(id)) delete m[id]; else m[id] = k; buildKeys(); save(); keysPanel(); };
const clash = (id, k, o) => { rec = null; const p = $('keys').querySelector(`[data-c="${id}"]`); p.innerHTML = '<span></span><button class="key" data-n="1">취소</button>'; p.firstChild.textContent = LOCK.includes(o) ? `${nice(k)}: 바꿀 수 없는 기본 키입니다` : `${nice(k)}: ‘${ALLC.find(c => c[0] === o)[1]}’에서 쓰는 중`; if (!LOCK.includes(o)) { const b = document.createElement('button'); b.className = 'key diff'; b.dataset.y = k; b.textContent = '여기에 쓰기'; p.append(b); } };
addEventListener('keydown', e => {
  if (!rec || !$('panel').open) return; e.preventDefault(); e.stopImmediatePropagation(); if (/^(Meta|Control|Alt|Shift|OS)/.test(e.code) || e.repeat) return;
  const mod = (e.metaKey ? 'M' : '') + (e.ctrlKey ? 'K' : '') + (e.altKey ? 'O' : '') + (e.shiftKey ? 'S' : ''), k = mod + '-' + e.code.replace('NumpadEnter', 'Enter'), id = rec.id, say = t => { rec.p.firstChild.textContent = t; };
  if (k === '-Escape') return keysPanel(); if (k === '-Backspace' || k === '-Delete') return setKey(id, '');
  if (!/[MKO]/.test(mod) && !/^F\d+$/.test(e.code)) return say(mac ? '⌘, ⌃, ⌥ 중 하나와 함께 누르세요' : 'Ctrl이나 Alt와 함께 누르세요');
  if (/^[MK]-Key[ACVX]$/.test(k) && k[0] === (mac ? 'M' : 'K')) return say('복사와 붙여 넣기에 쓰는 키입니다');
  const o = KEYS[k]; if (o && o !== id) return clash(id, k, o); setKey(id, k);
}, true);
$('panel').addEventListener('cancel', e => { if (rec) { e.preventDefault(); keysPanel(); } }); $('panel').addEventListener('close', () => { rec = null; for (const x of list.querySelectorAll('.mo')) x.classList.remove('mo'); }); $('pbk').onclick = () => { $('panel').close(); settings(); };
let dl = null; const HOSTED = self === top && !window.claude; // 따로 올린 앱: 브라우저의 보통 내려받기를 쓴다
if (HOSTED) dl = { save: async ({ filename, data }) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data])); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); } };
else try { window.claude?.use?.('downloads').then(d => dl = d, () => 0); } catch { }
const opml = id => {
  const x = v => esc(v).replace(/\n/g, '&#10;'), need = new Set(); for (const i in N) { if (N[i].m) need.add(N[i].m); for (const m of N[i].t.matchAll(/data-n="([^"]*)"/g)) need.add(m[1]); }
  const g = (i, top) => { const n = N[i], r = real(i), mir = n.m && !top; return `<outline text="${x(wfHtml(r.t))}"${r.n ? ` _note="${x(esc(r.n))}"` : ''}${r.d ? ' _complete="true"' : ''}${r.y ? ` _type="${r.y}"` : ''}${mir ? ` _mirror="${r.id}"` : need.has(r.id) ? ` _id="${r.id}"` : ''}>${mir ? '' : r.c.map(c => g(c)).join('')}</outline>\n`; };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>${x(name(N[id || zoom]))}</title></head><body>\n${(id ? [id] : N[zoom].c).map(c => g(c, !!id)).join('')}</body></opml>`; };
/* ---------- 가져오기 ---------- */
// 보이지 않는 글자(단어 사이 0폭 칸 등)는 검색을 방해하므로 빼고, 특수한 칸은 보통 띄어쓰기로
const tidy = t => t.replace(/[\u200b\u2060\ufeff\u00ad]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ');
const importTrees = files => { // files: [{name, tree}] 지금 보는 노드 맨 아래에 넣는다
  let first, total = 0; const made = [], ids = {}, pid = zoom; const all = files.reduce((s, f) => s + Outline.count(f.tree), 0);
  if (all > MAXN) return toast(`${all.toLocaleString()}개는 너무 많아 넣지 않았습니다. 한 번에 10만 개까지 가져올 수 있습니다.`, 6000);
  run(() => {
    const add = (p, x, top) => { x.r.forEach(q => { q.t = tidy(q.t); }); const n = put(mk(p, { t: ser(x.r), n: tidy(x.n || '') })); if (x.y) n.y = x.y; if (x.d) n.d = 1; if (x.id) ids[x.id] = n.id; made.push([n, x]); total++; n.c = x.c.map(c => add(n.id, c)); if (n.c.length && all > 150 && !(top && files.length === 1)) n.x = 1; return n.id; };
    for (const f of files) { const tops = f.name && (f.tree.length > 1 || files.length > 1) ? [{ r: [{ t: f.name, m: {} }], c: f.tree }] : f.tree; for (const x of tops) { const i = add(pid, x, tops.length === 1); ed(pid).c.push(i); keep.add(i); first ||= i; } }
    let names = null; const byName = t => { if (!names) { names = new Map(); for (const i in N) if (!N[i].m && i !== 'root') { const k = text(N[i]).p.trim(); if (k && !names.has(k)) names.set(k, i); } for (const [n] of made) { const k = text(n).p.trim(); if (k) names.set(k, n.id); } } return names.get(t.split('#')[0].trim()); };
    for (const [n, x] of made) {
      const src = x.mir && (ids[x.mir] || (N[x.mir] && !N[x.mir].m && x.mir)); if (src && src !== n.id && !n.c.length) { n.m = src; n.t = ''; n.n = ''; delete n.y; delete n.d; continue; }
      if (x.r.some(q => q.m.a && !/^http/.test(q.m.a))) n.t = ser(x.r.map(q => { const a = q.m.a; if (!a || /^http/.test(a)) return q; const m = { ...q.m }; delete m.a; if (a.startsWith('[[')) { const to = byName(a.slice(2)); return to ? { t: q.t, m: { ...m, a: '#' + to } } : { t: `[[${q.t}]]`, m }; } const to = ids[a.slice(1)] || (N[a.slice(1)] && a.slice(1)); return { t: q.t, m: to ? { ...m, a: '#' + to } : m }; }));
    }
    // 워크플로위 안쪽 링크: 링크 글과 똑같은 노드가 있으면 그 노드로 잇는다. 전에 가져온 노트의 링크도 다시 살핀다
    const WL = /^https:\/\/(www\.)?workflowy\.com\/#\//; for (const i in N) if (N[i].t.includes('workflowy.com/#/')) {
      byName(''); let ch = false; const u = runsOf(N[i].t).map(q => { const to = WL.test(q.m.a || '') && names.get(q.t.trim()); if (!to || to === i) return q; ch = true; return { t: q.t, m: { ...q.m, a: '#' + to } }; }); if (ch) ed(i).t = ser(u); }
    return null;
  });
  const i = rows.findIndex(o => o.raw.id === first); if (i >= 0) { if (i >= limit) { limit = i + 100; render(null); } els.get(rows[i].k)?.scrollIntoView({ block: 'center' }); }
  toast(`${total.toLocaleString()}개 노드를 가져왔습니다. 되돌리기로 취소할 수 있습니다.`, 4000);
};
// ---- 설정. 폰트, 글자 크기, 화면 모드는 기기마다 따로 기억한다 ----
const VER = '2026-12-30 (4)', FONTS = [['pret', '프리텐다드', 'sans-serif'], ['dodum', '고운돋움', 'sans-serif'], ['batang', '고운바탕', 'serif'], ['serif', '본명조', 'serif']], SIZES = [['작게', .9], ['보통', 1], ['크게', 1.15]], TONES = [['자동', ''], ['밝게', 'light'], ['어둡게', 'dark']];
let look = { f: 'pret', z: 1, m: '' }; try { const l = JSON.parse(localStorage.getItem('my-outliner-look')); if (FONTS.some(f => f[0] === l?.f)) look.f = l.f; if (SIZES.some(z => z[1] === l?.z)) look.z = l.z; if (TONES.some(t => t[1] === l?.m)) look.m = l.m; } catch { }
const setLook = l => {
  Object.assign(look, l); const f = FONTS.find(x => x[0] === look.f), H = document.documentElement, e = H.style; e.setProperty('--font', `"o-${f[0]}","Apple SD Gothic Neo","Noto Sans KR",${f[2]}`); e.setProperty('--z', look.z);
  if (look.m) H.dataset.tone = look.m; else delete H.dataset.tone; for (const m of document.querySelectorAll('meta[name=theme-color]')) { m.$c ??= m.content; m.content = look.m ? { light: '#ffffff', dark: '#18171b' }[look.m] : m.$c; }
  if (l) try { localStorage.setItem('my-outliner-look', J(look)); } catch { }
};
setLook();
const fontPanel = () => { settings(); $('stF').click(); };
// ---- 같은 글을 가진 노드를 찾아 원본의 미러로 잇는다. 워크플로위에서 내보내면 미러가 따로 된 노드로 나오기 때문이다 ----
const twins = () => {
  const G = new Map(), S = new Map(), num = new Map(); let k = 0; const base = n => text(n).p.replace(/\s+/g, ' ').trim() + '\n' + n.n.trim();
  const sig = id => { let v = S.get(id); if (v) return v; const n = N[id]; v = n.m ? 'm' + n.m : [base(n), n.y || '', n.d ? 1 : 0, ...n.c.map(sig)].join('\u0001'); if (v.length > 200) { let x = num.get(v); if (!x) num.set(v, x = '#' + num.size); v = x; } S.set(id, v); return v; };
  const order = new Map(), walk = id => { order.set(id, k++); const n = N[id]; if (id !== 'root' && !n.m) { const b = base(n); if (b.replace(/\s/g, '').length >= 12) { const l = G.get(b); l ? l.push(id) : G.set(b, [id]); } } n.c.forEach(walk); }; walk('root');
  const V = new Set(); for (const l of verseIndex().m.values()) V.add(l[0]); const out = [], size = id => N[id].c.reduce((s, c) => s + size(c), 1);
  for (const l of G.values()) { if (l.length < 2) continue; const o = l.find(i => V.has(i)) || [...l].sort((a, b) => size(b) - size(a) || order.get(a) - order.get(b))[0], c = l.filter(i => i !== o && !V.has(i) && (N[i].y || '') === (N[o].y || '') && !N[i].d === !N[o].d && (!N[i].c.length || sig(i) === sig(o)) && !above(i, o) && !above(o, i)); if (c.length) out.push({ o, c, v: V.has(o), at: order.get(o) }); }
  // 통째로 이어질 노드의 안쪽은 따로 잇지 않는다
  const gone = new Set(out.flatMap(g => g.c)), inner = i => { for (let p = N[i].p; p && p !== 'root'; p = N[p].p) if (gone.has(p)) return true; return false; };
  for (const g of out) { g.c = g.c.filter(i => !inner(i)); if (inner(g.o)) g.c = []; } return out.filter(g => g.c.length).sort((a, b) => a.at - b.at);
};
const relink = L => {
  const map = new Map(); let n = 0, del = 0; run(() => {
    for (const g of L) for (const i of g.c) { if (!N[i] || !N[g.o]) continue; const pair = (a, b) => { map.set(a, b); N[a].c.forEach((c, j) => N[b]?.c[j] && pair(c, N[b].c[j])); }; pair(i, g.o); const rm = c => { [...N[c].c].forEach(rm); ed(c); delete N[c]; del++; }; [...N[i].c].forEach(rm); const e = ed(i); e.c = []; e.m = g.o; e.t = ''; e.n = ''; delete e.y; delete e.d; if (N[g.o].c.length) e.x = 1; else delete e.x; n++; }
    const end = i => { for (let k = 0; map.has(i) && k < 9; k++) i = map.get(i); return i; }; for (const i in N) { const x = N[i]; if (x.m && !L.some(g => g.o === x.m) && map.has(x.m)) ed(i).m = end(x.m); if (linksIn(x.t).some(z => map.has(z))) ed(i).t = x.t.replace(LK, (a, z) => map.has(z) ? `data-n="${end(z)}"` : a); } star = [...new Set(star.map(end))]; return null; });
  if (del) DV?.okDel(del); toast(`${n.toLocaleString()}곳을 미러로 이었습니다. 되돌리기로 취소할 수 있습니다.`, 6000);
};
/* ---------- 찾기/바꾸기 ---------- */
let FR = { f: '', r: '', re: false, cs: false, all: false };
const RULES = [['.', '아무 글자 하나'], ['\\d', '숫자 하나'], ['\\d{4}', '숫자 네 개'], ['[가-힣]+', '한글 낱말'], ['\\s', '빈칸'], ['[,;]', ', 또는 ;'], ['+', '앞의 것이 하나 이상'], ['*', '없거나 여러 개'], ['?', '있거나 없거나'], ['^', '글의 맨 앞'], ['$', '글의 맨 뒤'], ['가|나', '가 또는 나'], ['( )', '묶기'], ['\\.', '마침표 그대로'], ['$1', '바꿀 말에 첫째 묶음 넣기']];
// 정규식을 만들거나 { bad: 이유 }
const frExp = () => { if (!FR.re) return new RegExp(FR.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), FR.cs ? 'g' : 'gi'); if (/\((?:\?:)?[^()]*[+*]\)[+*{]/.test(FR.f)) return { bad: '+나 *로 끝나는 묶음에 다시 +나 *를 붙이면 앱이 멈출 수 있어 쓸 수 없습니다.' }; const fl = 'gm' + (FR.cs ? '' : 'i'); try { return new RegExp(FR.f, fl + 'u'); } catch { } try { return new RegExp(FR.f, fl); } catch { return { bad: '아직 맞는 정규식이 아닙니다. 괄호나 \\를 확인하세요.' }; } };
const frOut = m => !FR.re ? FR.r : FR.r.replace(/\$(\$|&|\d{1,2})/g, (a, k) => k === '$' ? '$' : k === '&' ? m[0] : +k && +k < m.length ? m[k] ?? '' : a);
// 지금 노드(또는 전체) 안에서 찾는다. 미러는 원본이 이 안에 있을 때만 찾는다
const frScan = x => {
  const out = [], empty = FR.re && /[\^$]|\\b|\(\?/.test(FR.f), t0 = performance.now(); let slow = false; const see = id => { const n = N[id]; if (!n || n.m || slow) return; if (id !== 'root') for (const part of ['t', 'n']) { const s = (part === 't' ? text(n).p : n.n).replace(/\u00a0/g, ' '), l = s || empty ? [...s.matchAll(x)].filter(m => m[0] || empty) : []; if (l.length && (s || !empty)) out.push({ id, part, s, l }); if (performance.now() - t0 > 6000) slow = true; } n.c.forEach(see); };
  see(FR.all ? 'root' : zoom); return { out, slow }; };
const frApply = off => {
  const x = frExp(); if (x.bad) return; const { out } = frScan(x); let k = 0; const go = out.filter(o => !off.has(o.id + o.part)); if (!go.length) return;
  run(() => { for (const o of go) { const n = ed(o.id); k += o.l.length; if (o.part === 'n') { let s = n.n; for (const m of [...o.l].reverse()) s = s.slice(0, m.index) + frOut(m) + s.slice(m.index + m[0].length); n.n = s; continue; } let v = runsOf(n.t.replace(/\u200b/g, '')); for (const m of [...o.l].reverse()) { const a = m.index, w = m[0].length, f = cut(v, w ? a : Math.max(0, a - 1), (w ? a : Math.max(0, a - 1)) + 1)[0]?.m || {}, t = frOut(m); let mm = f; if (!w) { const { a: _, ...z } = f; mm = z; } v = [...cut(v, 0, a), ...(t ? [{ t, m: mm }] : []), ...cut(v, a + w)]; } n.t = ser(v); } return null; });
  toast(`${k.toLocaleString()}곳을 바꿨습니다. 되돌리기로 취소할 수 있습니다.`, 6000); };
const replPanel = () => {
  const c = ctx(), pick = c && c.e > c.s ? getSelection().toString() : ''; if (pick && !/\n/.test(pick) && pick.length < 200) { FR.f = pick; FR.re = false; } if (zoom === 'root') FR.all = true; else FR.all = false;
  panel('찾기/바꾸기', `<div id="fr"><input type="text" id="frF" placeholder="찾을 말" aria-label="찾을 말" autocomplete="off" autocapitalize="off" spellcheck="false"><input type="text" id="frR" placeholder="바꿀 말" aria-label="바꿀 말" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="o">${zoom === 'root' ? '' : '<button class="pill" data-k="here"></button><button class="pill" data-k="all">전체</button>'}<button class="pill" data-k="re">정규식</button><button class="pill" data-k="cs">대소문자 구별</button></div><div id="frH" hidden><div>${RULES.map(([a, b]) => `<button data-i="${esc(a)}"><code>${esc(a)}</code><span>${b}</span></button>`).join('')}</div><p>예: <code>(\\d+)월 (\\d+)일</code> 을 <code>$1/$2</code> 로 바꾸면 12월 30일이 12/30이 됩니다.</p></div><div id="frS" role="status"></div><div id="frL"></div><div id="frB" hidden><button class="pill on" id="frY"></button></div></div>`);
  const F = $('frF'), R = $('frR'), off = new Set(); let tm = 0, res = [], sure = false; F.value = FR.f; R.value = FR.r; const here = $('fr').querySelector('[data-k=here]'); if (here) { const t = name(N[zoom]); here.textContent = `‘${t.length > 14 ? t.slice(0, 14) + '…' : t}’ 안`; }
  const num = x => x.toLocaleString(), live = () => res.filter(o => !off.has(o.id + o.part)), foot = () => { const l = live(), k = l.reduce((s, o) => s + o.l.length, 0), y = $('frY'), n = new Set(l.map(o => o.id)).size; $('frB').hidden = !res.length; y.disabled = !k; y.textContent = sure ? `노드 ${num(n)}개가 바뀝니다. 한 번 더 누르세요` : FR.r ? `${num(k)}곳 바꾸기` : `${num(k)}곳 지우기`; };
  const draw = () => {
    const S = $('frS'), L = $('frL'); if (!S) return; sure = false; for (const b of $('fr').querySelectorAll('[data-k]')) { const on = { here: !FR.all, all: FR.all, re: FR.re, cs: FR.cs }[b.dataset.k]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } $('frH').hidden = !FR.re; S.className = ''; L.replaceChildren(); res = []; if (!FR.f) { S.textContent = ''; return foot(); }
    const x = frExp(); if (x.bad) { S.textContent = x.bad; S.className = 'bad'; return foot(); } const z = frScan(x); if (z.slow) { S.textContent = '찾는 데 너무 오래 걸려 멈췄습니다. 찾을 말을 더 자세히 적어 주세요.'; S.className = 'bad'; return foot(); } res = z.out; const k = res.reduce((s, o) => s + o.l.length, 0);
    S.textContent = !k ? '찾은 곳이 없습니다.' : `${num(k)}곳을 찾았습니다.${res.length > 100 ? ` 아래에는 처음 100개만 보입니다.` : ''}`;
    for (const o of res.slice(0, 100)) { const e = document.createElement('label'), b = document.createElement('input'), s = document.createElement('span'), m = document.createElement('small'), key = o.id + o.part; b.type = 'checkbox'; b.checked = !off.has(key); b.onchange = () => { b.checked ? off.delete(key) : off.add(key); sure = false; foot(); }; const from = Math.max(0, o.l[0].index - 25), to = Math.min(o.s.length, from + 170); let p = from; if (from) s.append('…'); const tag = (t, v) => { if (!v) return; const y = document.createElement(t); y.textContent = v; s.append(y); };
      for (const w of o.l) { if (w.index > to) break; s.append(o.s.slice(p, w.index)); if (FR.r) { tag('del', w[0]); tag('ins', frOut(w)); } else tag('mark', w[0]); p = w.index + w[0].length; } if (p < to) s.append(o.s.slice(p, to)); if (to < o.s.length) s.append('…'); m.textContent = path(o.id) + (o.part === 'n' ? ' (메모)' : ''); s.append(m); e.append(b, s); L.append(e); } foot(); };
  const later = () => { FR.f = F.value; FR.r = R.value; off.clear(); clearTimeout(tm); tm = setTimeout(draw, 250); }; F.oninput = later; R.oninput = later;
  $('fr').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { const k = b.dataset.k; if (k === 'here') FR.all = false; else if (k === 'all') FR.all = true; else FR[k] = !FR[k]; off.clear(); return draw(); } if (b.dataset.i) { const v = b.dataset.i, x = v === '$1' ? R : F, a = x.selectionStart ?? x.value.length; x.setRangeText(v === '( )' ? '(' + x.value.slice(a, x.selectionEnd) + ')' : v, a, x.selectionEnd, 'end'); if (v === '( )') x.setSelectionRange(x.selectionStart - 1, x.selectionStart - 1); x.focus(); return later(); }
    if (b.id === 'frY') { clearTimeout(tm); if (F.value !== FR.f || R.value !== FR.r) return later(); if (!sure && new Set(live().map(o => o.id)).size >= 100) { sure = true; return foot(); } const o = new Set(off); $('panel').close(); frApply(o); } };
  for (const x of [F, R]) x.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (x === F) R.focus(); } }; draw(); if (!touch || !FR.f) { F.focus(); F.select(); } };
const twinPanel = () => {
  panel('같은 노드 미러로 잇기', '<div id="ex"><p id="twT">찾는 중…</p><div id="twL"></div><div id="twB" hidden><button class="pill" id="twA">모두 끄기</button><button class="pill on" id="twY"></button></div></div>');
  setTimeout(() => {
    if (!$('twL')) return; const L = twins(), num = x => x.toLocaleString(), V = L.filter(g => g.v), O = L.filter(g => !g.v), cnt = l => l.reduce((s, g) => s + g.c.length, 0); if (!L.length) { $('twT').textContent = '글이 똑같은 노드가 없습니다.'; return; }
    $('twT').textContent = '글과 하위 노드가 똑같은 노드를 찾았습니다. 켜 둔 것만 원본에 잇습니다. 원본은 그대로 두고, 나머지가 미러가 됩니다.'; const rowOfTwin = (t, n, on) => { const e = document.createElement('label'), b = document.createElement('input'), s = document.createElement('span'), m = document.createElement('small'); b.type = 'checkbox'; b.checked = on; s.textContent = t; m.textContent = `${num(n)}곳`; e.append(b, s, m); return [e, b]; };
    const items = []; if (V.length) { const [e, b] = rowOfTwin('성경 본문과 같은 노드 모두', cnt(V), true); $('twL').append(e); items.push([b, V]); } const add = (from, to) => { for (const g of O.slice(from, to)) { const [e, b] = rowOfTwin(name(N[g.o]).slice(0, 90), g.c.length, true); e.title = g.c.map(i => path(i)).slice(0, 5).join('\n'); $('twL').append(e); items.push([b, [g]]); } }; add(0, 200); let rest = null; if (O.length > 200) { const [e, b] = rowOfTwin(`그 밖에 ${num(O.length - 200)}가지`, cnt(O.slice(200)), true); $('twL').append(e); items.push([b, O.slice(200)]); }
    const say = () => { const c = items.reduce((s, [b, l]) => s + (b.checked ? cnt(l) : 0), 0); $('twY').textContent = `${num(c)}곳 잇기`; $('twY').disabled = !c; $('twA').textContent = items.some(([b]) => b.checked) ? '모두 끄기' : '모두 켜기'; }; $('twL').onchange = say; $('twA').onclick = () => { const v = !items.some(([b]) => b.checked); for (const [b] of items) b.checked = v; say(); }; $('twY').onclick = () => { const l = items.flatMap(([b, x]) => b.checked ? x : []); $('panel').close(); relink(l); }; $('twB').hidden = false; say();
  }, 60);
};
const resetAll = () => { run(() => { const old = N; for (const i in old) tx.b.set(i, copy(old[i])); seed(); for (const i in N) if (!old[i]) tx.b.set(i, null); return null; }); go('root'); toast('예시로 되돌렸습니다. 되돌리기로 취소할 수 있습니다.'); };
const SEGI = { 'z0.9': '<em style="font-size:13px">A</em>', z1: '<em style="font-size:17px">A</em>', 'z1.15': '<em style="font-size:22px">A</em>', m: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>', mlight: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400l1.400-1.400M17 7l1.400-1.400"/></svg>', mdark: '<svg viewBox="0 0 24 24"><path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/></svg>' };
const settings = () => {
  const go1 = (k, n, v = '') => `<button class="ln" data-s="${k}"><b>${n}</b><small>${v}</small><i aria-hidden="true">›</i></button>`, seg = (k, n, a, now) => `<div class="ln" role="group" aria-label="${n}"><b>${n}</b><span class="seg">${a.map(([t, v]) => `<button data-${k}="${v}" class="${v === now ? 'on' : ''}" aria-pressed="${v === now}" aria-label="${t}" title="${t}">${SEGI[k + v]}</button>`).join('')}</span></div>`;
  fromSet = false; panel('설정', `<div id="st"><section><button class="ln" id="stF" aria-haspopup="listbox" aria-expanded="false"><b>폰트</b><small>${FONTS.find(f => f[0] === look.f)[1]}</small><i class="dn" aria-hidden="true">›</i></button><div id="fo" role="listbox" aria-label="폰트" hidden>${FONTS.map(([k, n]) => `<button role="option" data-f="${k}" aria-selected="${k === look.f}" style="font-family:'o-${k} s',var(--font)"><span>${n}</span><i aria-hidden="true">✓</i></button>`).join('')}</div>${seg('z', '글자 크기', SIZES, look.z)}${seg('m', '화면 모드', TONES, look.m)}<button class="ln" role="switch" aria-checked="${hide}" data-h="1"><b>완료 숨기기</b><u></u></button>${go1('keys', '단축키')}</section><section>${DV ? go1('drive', '구글 드라이브', `<span id="stD">${DV.label()}</span>`) : '<div class="ln"><b>구글 드라이브</b><small>설치한 앱에서</small></div>'}${go1('import', '가져오기', 'OPML, 마크다운')}${go1('export', '내보내기')}${go1('bible', '성경 원문', BX ? (BX.i.v - (BX.i.h || 0)).toLocaleString() + '절' : '없음')}${go1('twin', '같은 노드 미러로 잇기')}${go1('backup', '백업과 복원', bk ? '마지막 ' + esc(String(bk).slice(5, 10)) : '')}</section><section>${DV ? '' : go1('reset', '예시 노트로 되돌리기')}<div class="ln"><b>버전</b><small>${VER}</small></div></section></div>`);
  const drop = on => { $('fo').hidden = !on; $('stF').setAttribute('aria-expanded', on); if (on) { const a = $('stF').getBoundingClientRect(), p = $('st').getBoundingClientRect(); $('fo').style.top = a.bottom - p.top + $('st').scrollTop - 4 + 'px'; } };
  $('st').onclick = e => { const b = e.target.closest('button'); if (!b || b.id !== 'stF') if (!$('fo').hidden && !b?.dataset.f) return drop(false); if (!b) return; const d = b.dataset;
    if (b.id === 'stF') return drop($('fo').hidden); if (d.f) { setLook({ f: d.f }); for (const x of $('fo').children) x.setAttribute('aria-selected', x === b); $('stF').querySelector('small').textContent = b.firstChild.textContent; return drop(false); }
    if (d.s) { $('panel').close(); if (d.s === 'reset') return resetAll(); fromSet = true; try { A[d.s](); } finally { fromSet = false; } return; }
    if (d.h) { hide = !hide; keep.clear(); save(); render(null); return b.setAttribute('aria-checked', hide); }
    setLook(d.z ? { z: +d.z } : { m: d.m }); for (const x of b.parentNode.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); } };
};
const DV = typeof Drive === 'undefined' ? null : Drive;
const restore = b => { DV?.okDel(1e9); $('panel').close(); run(() => { for (const i in N) tx.b.set(i, copy(N[i])); for (const i in b.N) if (!N[i]) tx.b.set(i, null); N = b.N; return null; }); setMeta({ ...meta(), ...b.meta, bk }); buildKeys(); save(); zoom = 'root'; location.hash = '#home'; render(null); scrollTo(0, 0); toast('복원했습니다. 되돌리기를 누르면 복원 전 노트로 돌아갑니다.', 5000); };
// ---- 구글 드라이브 창 ----
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return !t ? '아직 없음' : m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const drivePanel = () => {
  const s = DV.state, k = DV.ask, B = (id, t, on) => `<button class="pill${on ? ' on' : ''}" id="${id}">${t}</button>`, num = n => n.toLocaleString(); let h;
  if (s === 'none') h = `<p>노트를 회원님의 구글 드라이브에 저장하고, 다른 기기와 자동으로 맞춥니다.</p><p>드라이브에 <b>My Outliner</b> 폴더가 생깁니다. 이 앱은 자기가 만든 파일만 볼 수 있고, 드라이브의 다른 파일은 볼 수 없습니다.</p><div>${B('dvC', '구글 드라이브 연결', 1)}</div>`;
  else if (s === 'ask' && k?.first !== undefined) h = `<p>드라이브에 이미 노트 ${num(k.first)}개가 있습니다. 이 기기의 노트 ${num(k.mine)}개는 어떻게 할까요?</p><div>${B('dvR', '드라이브 노트만 쓰기', 1)}${B('dvB', '둘 다 남기기')}</div><p>"드라이브 노트만 쓰기"는 이 기기의 노트를 지웁니다. "둘 다 남기기"는 이 기기의 노트를 홈 맨 아래에 한 묶음으로 넣습니다.</p>`;
  else if (s === 'ask') h = `<p>이 기기에서 노드 <b>${num(k?.del || 0)}개</b>가 사라졌습니다. 직접 지운 것이 맞나요?</p><div>${B('dvN', '지운 것 되살리기', 1)}${B('dvY', '맞습니다. 드라이브에서도 지우기')}</div>`;
  else h = `<p>${esc({ ok: '연결되어 있습니다.', busy: '맞추는 중입니다.', idle: '확인하는 중입니다.', off: '인터넷에 연결되면 자동으로 맞춥니다. 그동안 쓴 것은 이 기기에 저장됩니다.', auth: '구글 로그인을 다시 확인해야 합니다. 그동안 쓴 것은 이 기기에 저장되어 있습니다.', full: '구글 드라이브의 저장 공간이 부족합니다.', gone: '드라이브에서 My Outliner 폴더를 찾을 수 없습니다. 휴지통에 있으면 복원해 주세요.' }[s] || '맞추지 못했습니다. 잠시 뒤 다시 시도합니다.')}</p>${DV.mail ? `<p>${esc(DV.mail)}</p>` : ''}<p>마지막으로 맞춘 때: ${ago(DV.last)}</p>${s === 'err' ? `<p><small>${esc(DV.msg)}</small></p>` : ''}<div>${s === 'auth' ? B('dvC', '다시 로그인', 1) : B('dvS', '지금 맞추기', 1)}${s === 'gone' ? B('dvM', '이 기기 노트로 새로 만들기') : ''}</div><hr><p>백업은 최근 7일, 4주, 12개월 것을 드라이브에 남깁니다.</p><div>${B('dvL', '날짜별 백업 보기')}${B('dvX', '연결 끊기')}</div><div id="dvI" role="status"></div>`;
  panel('구글 드라이브', `<div id="ex" class="dv">${h}</div>`); const on = (i, f) => { if ($(i)) $(i).onclick = f; }, say = t => { $('dvI').textContent = t; };
  on('dvC', () => DV.connect()); on('dvS', () => DV.run()); on('dvR', () => { DV.choose('remote'); }); on('dvB', () => { DV.choose('both'); }); on('dvY', () => DV.answer(true)); on('dvN', () => DV.answer(false)); on('dvM', () => DV.remake());
  on('dvX', () => { const b = $('dvX'); if (b.dataset.y) return DV.off(); b.dataset.y = 1; b.textContent = '정말 끊기'; say('연결을 끊어도 이 기기와 드라이브의 노트는 그대로 남습니다.'); });
  on('dvL', async () => { say('불러오는 중…'); try { const L = await DV.backups(); if (!$('dvI')) return; if (!L.length) return say('아직 백업이 없습니다.'); $('dvI').replaceChildren(...L.map(f => { const b = document.createElement('button'); b.className = 'pill'; b.textContent = f.appProperties.d; b.onclick = async () => { say('백업을 읽는 중…'); try { const b = checkBackup(await DV.fetch(f.id)), g = document.createElement('button'), p = document.createElement('p'); p.textContent = `${b.at} 백업, 노트 ${num(Object.keys(b.N).length - 1)}개입니다. 지금 노트 ${num(Object.keys(N).length - 1)}개를 대신합니다.`; g.className = 'pill on'; g.textContent = '이 백업으로 바꾸기'; g.onclick = () => restore(b); $('dvI').replaceChildren(p, g); } catch { say('백업을 읽지 못했습니다.'); } }; return b; })); } catch { say('불러오지 못했습니다. 인터넷 연결을 확인해 주세요.'); } });
};
if (DV) window.__app = { flush: () => flush(), toast: (t, n) => toast(t, n), md: () => mdList(N.root.c), bible: () => { chan?.postMessage('bible'); return loadBX(); }, sync: () => { $('syB').hidden = !DV.bad(); $('syB').title = DV.label(); if ($('stD')) $('stD').textContent = DV.label(); if ($('panel').open && $('ex')?.classList.contains('dv') && !$('dvI')?.childNodes.length && !$('dvX')?.dataset.y) { const f = fromSet, a = document.activeElement?.id; fromSet = !$('pbk').hidden; drivePanel(); fromSet = f; $(a)?.focus(); } } };
const backupPanel = () => {
  const n = Object.keys(N).length - 1; panel('백업과 복원', `<div id="ex"><p>노트 ${n.toLocaleString()}개와 색, 태그 색, 미러, 즐겨찾기, 단축키를 파일 하나에 모두 담습니다.</p><p id="bkl"></p><div><button class="pill on" id="bkS">백업 파일 저장</button></div><hr><p>복원하면 지금 노트가 <b>백업 파일의 내용으로 모두 바뀝니다.</b></p><div><label class="pill" tabindex="0">백업 파일 고르기<input id="bkF" type="file"${touch ? '' : ' accept=".json"'} hidden></label></div><div id="bkI" role="status"></div></div>`);
  $('bkl').textContent = bk ? `마지막 백업: ${bk}` : '아직 백업한 적이 없습니다.'; const d = new Date(), hm = `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  $('bkS').onclick = async () => { const data = J({ app: 'my-outliner', v: 1, at: `${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`, N, meta: meta() }); try { if (!dl) throw { code: 'none' }; await dl.save({ filename: `outliner-backup-${iso(d)}-${hm}.json`, data }); bk = `${iso(d)} ${hm.slice(0, 2)}:${hm.slice(2)}`; save(); if ($('bkl')) $('bkl').textContent = `마지막 백업: ${bk}`; toast('백업 파일을 저장했습니다'); } catch (e) { toast({ declined: '저장하지 않았습니다', rate_limited: '잠시 뒤에 다시 눌러 주세요' }[e?.code] || '이 화면에서는 파일을 저장할 수 없습니다. 외부 브라우저에서 열어 주세요.', 4000); } };
  $('bkF').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const box = $('bkI'); box.textContent = '읽는 중…'; let b; try { b = checkBackup(JSON.parse(await f.text())); } catch { box.textContent = '이 앱의 백업 파일이 아니거나 내용이 깨졌습니다.'; return; }
    box.replaceChildren(); const p = document.createElement('p'), g = document.createElement('button'); p.textContent = `${b.at || '날짜 모름'}에 백업한 노트 ${(Object.keys(b.N).length - 1).toLocaleString()}개입니다. 지금 노트 ${n.toLocaleString()}개를 대신합니다.`; g.className = 'pill on'; g.id = 'bkR'; g.textContent = '이 백업으로 바꾸기'; box.append(p, g);
    g.onclick = () => restore(b);
  };
};
// 백업 파일의 모양을 확인하고, 글은 허용한 모양만 남긴다
const checkBackup = b => {
  if (b.app !== 'my-outliner' || !b.N?.root) throw 0; const M = {}, Y = FMT.map(f => f[2]).filter(Boolean), ok = i => typeof i === 'string' && /^[\w-]{1,40}$/.test(i) && i !== '__proto__';
  for (const i of Object.keys(b.N)) { const x = b.N[i]; if (!ok(i)) continue; const t = String(x.t ?? ''), n = { id: i, p: null, t: /[<&]/.test(t) ? ser(runsOf(t)) : esc(t), n: String(x.n ?? ''), c: [] }; if (x.d) n.d = 1; if (x.x) n.x = 1; if (Y.includes(x.y)) n.y = x.y; if (ok(x.m)) n.m = x.m; M[i] = n; }
  const seen = new Set(['root']), go = i => { for (const c of Array.isArray(b.N[i].c) ? b.N[i].c : []) if (ok(c) && M[c] && !seen.has(c)) { seen.add(c); M[c].p = i; M[i].c.push(c); go(c); } }; go('root'); delete M.root.m; for (const i in M) if (!seen.has(i)) delete M[i]; for (const i in M) if (M[i].m && (!M[M[i].m] || M[M[i].m].m)) { delete M[i].m; }
  const m = b.meta || {}, out = {}; if (Array.isArray(m.star)) out.star = m.star.filter(i => M[i]); if (m.tagC && typeof m.tagC === 'object') out.tagC = Object.fromEntries(Object.entries(m.tagC).filter(([k, v]) => /^[#@]/.test(k) && v >= 1 && v <= 10)); if (m.keymap?.m && m.keymap?.w) out.keymap = m.keymap; if (typeof m.hide === 'boolean') out.hide = m.hide; if (m.last?.h) out.last = { c: +m.last.c || 1, h: +m.last.h || 3, k: m.last.k === 'c' ? 'c' : 'h' };
  return { at: String(b.at || ''), N: M, meta: out };
};
const readOutline = t => { const h = t.replace(/^\ufeff/, '').trimStart().slice(0, 600); if (/^<(!doctype html|html)/i.test(h)) throw new Error('html'); return /^<(\?xml|opml)/i.test(h) ? Outline.opml(t, runsOf) : Outline.md(t, HEX); };
const importPanel = () => {
  if (Q) { q = ''; $('q').value = ''; search(''); }
  panel(`가져오기: ${name(N[zoom])}`, `<div id="ex"><p>마크다운이나 OPML 파일을 고르세요. 여러 개도 됩니다. 지금 보고 있는 노드의 맨 아래에 들어갑니다.</p><div><label class="pill on" tabindex="0">파일 고르기<input id="imF" type="file" multiple${touch ? '' : ' accept=".md,.markdown,.txt,.opml,.xml"'} hidden></label></div><textarea id="imT" style="height:22vh" placeholder="또는 여기에 붙여 넣기" aria-label="가져올 내용"></textarea><div id="imL" role="status"></div><div><button class="pill" id="imGo" disabled>가져오기</button></div></div>`);
  let got = []; const say = () => { const n = got.reduce((s, f) => s + (f.tree ? Outline.count(f.tree) : 0), 0); $('imL').replaceChildren(...got.map(f => { const e = document.createElement('small'); e.style.width = '100%'; e.textContent = f.tree ? `${f.name || '붙여 넣은 글'}: ${Outline.count(f.tree).toLocaleString()}개 노드` : `${f.name || '붙여 넣은 글'}: ${f.err}`; if (!f.tree) e.style.color = 'var(--c1)'; return e; })); $('imGo').disabled = !n; $('imGo').classList.toggle('on', !!n); $('imGo').textContent = n ? `${n.toLocaleString()}개 노드 가져오기` : '가져오기'; };
  const read = (nm, t) => { try { const tree = readOutline(t); return tree.length ? { name: nm, tree } : { name: nm, err: '내용이 없습니다' }; } catch (e) { return { name: nm, err: e.message === 'html' ? 'HTML은 읽을 수 없습니다. OPML로 내보내 주세요' : '읽을 수 없는 파일입니다' }; } };
  $('imF').onchange = async e => { const fs = [...e.target.files]; $('imT').value = ''; got = []; $('imL').textContent = '읽는 중…'; fs.sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true })); for (const f of fs) { let t; try { t = await f.text(); } catch { got.push({ name: f.name, err: '파일을 열지 못했습니다' }); continue; } got.push(read(f.name.normalize('NFC').replace(/\.[^.]+$/, ''), t)); } say(); e.target.value = ''; };
  let tm; $('imT').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { got = e.target.value.trim() ? [read('', e.target.value)] : []; say(); }, 200); };
  $('imGo').onclick = () => { const f = got.filter(x => x.tree); $('panel').close(); importTrees(f); };
};
const exportPanel = id => { let f = 'md'; const get = () => f === 'md' ? mdList(id ? [id] : N[zoom].c) : opml(id); panel(`내보내기: ${name(N[id || zoom])}`, `<div id="ex"><div><button class="pill on" data-f="md">마크다운</button><button class="pill" data-f="opml">OPML</button></div><textarea id="exT" readonly aria-label="내보낼 내용"></textarea><div><button class="pill" id="exC">복사</button><button class="pill" id="exS">파일로 저장</button></div></div>`); $('exT').value = get(); $('exS').hidden = !dl;
  $('ex').onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { f = b.dataset.f; $('ex').querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); $('exT').value = get(); } if (b.id === 'exC') { try { await navigator.clipboard.writeText($('exT').value); toast('복사했습니다'); } catch { $('exT').select(); toast('선택된 글을 직접 복사하세요'); } } if (b.id === 'exS') try { await dl.save({ filename: `outliner.${f}`, data: $('exT').value }); } catch { toast('저장하지 않았습니다'); } }; };
const FMT = [['bullet', '불릿', ''], ['todo', 'To-Do', 'todo'], ['num', '번호', 'num'], ['h1', 'H1', 'h1'], ['h2', 'H2', 'h2'], ['h3', 'H3', 'h3'], ['para', '문단', 'para'], ['quote', '인용', 'quote'], ['codeb', '코드', 'code']];
const menu = o => { // 노드 메뉴(o) 또는 전체 메뉴. '-'는 구분선
  const was = !!ctx(); let it; if (o) {
    lastF = { k: o.k }; const rf = refs(o.r).filter((r, i, a) => a.findIndex(x => x.x === r.x) === i).slice(0, 5);
    it = [['fmt', '형식'], ['color', '색'], ['done', o.r.d ? '완료 취소' : '완료'], ['note', '메모'], '-',
      ['move', '이동'], ['dup', '복제'], ['sort', '하위 노드 정렬'], '-', ['mirror', '미러 복사'], ...(o.raw.m ? [['detach', '미러 분리']] : []), ['copyLink', '링크 복사'], ['export', '내보내기'], '-',
      ...rf.map(r => ['ref', `${r.x} 찾기`, r.x]), ...(rf.length ? ['-'] : []), ['del', '삭제']];
  } else it = [['jump', '찾아가기'], ['replace', '찾기/바꾸기'], ['today', '오늘'], '-', ['undo', '되돌리기'], ['redo', '다시 실행'], '-', ['openAll', '모두 펼치기'], ['shutAll', '모두 접기'], '-', ['settings', '설정']];
  panel(o ? name(o.r) : '메뉴', '<div id="mn"></div>'); const l = $('pb').firstChild;
  const doIt = (c, x) => {
    $('panel').close();
    if (c === 'ref') { $('q').value = x; document.body.classList.add('finding'); if (zoom === 'root') search(x); else { nextF = 'q'; q = x; Q = query(x); location.hash = '#home'; } }
    else if (c === 'color') showFmt(o, true); else if (c === 'export') exportPanel(o && o.r.id);
    else { quiet = touch && !was && c !== 'note'; if (o && !quiet && !['del', 'move', 'mirrorFrom'].includes(c)) focus({ k: o.k }); A[c](); quiet = false; } // 폰에서는 메뉴를 써도 키보드가 튀어나오지 않게
  };
  const row = (c, t, side, x) => { const b = document.createElement('button'); b.dataset.m = c; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I[{ mirror: 'mirrorFrom', copyLink: 'link', ref: 'jump' }[c] || c] || ''}"/></svg><span></span>`; b.lastChild.textContent = t; if (side) { const k = document.createElement('kbd'); k.textContent = side; b.append(k); } b.onclick = () => doIt(c, x); return b; };
  for (const x of it) {
    if (x === '-') { l.append(document.createElement('hr')); continue; } const [c, t, v] = x;
    if (c === 'fmt') { const now = FMT.find(f => f[2] === (o.r.y || '')), b = row(c, t, now[1]), g = document.createElement('div'); g.className = 'fm'; g.hidden = true; b.setAttribute('aria-expanded', false); b.onclick = () => { g.hidden = !g.hidden; b.setAttribute('aria-expanded', !g.hidden); rePop($('panel')); };
      g.append(...FMT.map(f => { const e = document.createElement('button'); e.className = 'pill' + (f === now ? ' on' : ''); e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${I[f[0]]}"/></svg><span>${f[1]}</span>`; e.dataset.m = f[0]; e.onclick = () => f === now ? $('panel').close() : doIt(f[0]); return e; })); l.append(b, g); continue; }
    const k = Object.values(CMDS).flat().find(y => y[0] === c); l.append(row(c, t, k && !touch && !(o && c === 'export') ? nice(keyOf(c)) : '', v));
  }
  const e = o && elOf(o.k); if (o?.k !== '@') e?.classList.add('mo'); popAt($('panel'), (o ? e?.querySelector('.dots') || e : $('moreB'))?.getBoundingClientRect(), !o);
};
let tt; function toast(s, ms = 2200) { const t = $('toast'), u = /\s*되돌리기(로|를) [^.]*\.$/; t.textContent = s.replace(u, ''); if (u.test(s)) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.onmousedown = e => e.preventDefault(); b.onclick = () => { t.classList.remove('show'); A.undo(); }; t.append(b); } t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), ms); }

/* ---------- 색과 모양 창 ---------- */
$('fmt').innerHTML = `<div class="r1"><button data-a="bold" title="굵게"><b>B</b></button><button data-a="italic" title="기울임"><i>I</i></button><button data-a="under" title="밑줄"><u>U</u></button><button data-a="strike" title="취소선"><s>S</s></button><button data-a="link" title="링크 넣기"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg></button><button data-x="1" title="색" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M8 15l4-10 4 10M9.4 11.500h5.200"/><path d="M5 20h14" stroke="var(--acc)" stroke-width="3"/></svg></button></div>${['c', 'h'].map(t => `<div class="cr">${ORD.map(i => `<button class="${t}${i}" data-${t}="${i}" title="${t === 'c' ? '글자' : '하이라이트'} ${COL[i - 1]}">가</button>`).join('')}<button data-${t}="0" title="${t === 'c' ? '글자 색' : '하이라이트'} 지우기" style="color:var(--dim)">✕</button></div>`).join('')}`;
let selC = null;
const placeFmt = () => {
  const f = $('fmt'), o = f.$o, c = ctx(), g = !o && c && c.e > c.s ? getSelection().getRangeAt(0).getBoundingClientRect() : null, e = o ? elOf(o.k) : c ? rowOf(c) : null, low = floor(), h = f.offsetHeight;
  if (touch) { const x = g || e?.$t.getBoundingClientRect(); f.style.left = Math.max(8, Math.min(sel || !x ? 8 : x.left, innerWidth - f.offsetWidth - 8)) + 'px'; // 고른 글자 아래(안드로이드 메뉴는 위에 뜬다), 자리가 없으면 위
    if (!e || sel) { f.style.top = low - h + 'px'; return; } const r = g || e.getBoundingClientRect(), t = topY() + 6, y = r.bottom + (g ? 34 : 6); f.style.top = (y + h < low ? y : r.top - h - (g ? 60 : 6) > t ? r.top - h - (g ? 60 : 6) : Math.max(t, low - h)) + 'px'; return; }
  const r = g || (e && e.$t.getBoundingClientRect()); if (!r) return; f.style.top = (r.top > h + 70 ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px'; f.style.left = Math.max(8, Math.min(r.left, innerWidth - f.offsetWidth - 8)) + 'px'; };
const fmtOpen = on => { $('fmt').classList.toggle('open', on); $('fmt').querySelector('[data-x]').setAttribute('aria-expanded', on); placeFmt(); };
// o: 노드 전체에 칠할 때. open: 색 줄까지 펼친다
const showFmt = (o, open) => { const f = $('fmt'), was = f.classList.contains('show'); hideSlash(); f.$o = o || null; if (o) selC = { k: o.k, part: 't', s: 0, e: 0 }; f.classList.add('show'); fmtOpen(open || (was && f.classList.contains('open'))); };
const hideFmt = () => { $('fmt').classList.remove('show', 'open'); $('fmt').$man = false; };
$('fmt').addEventListener('mousedown', e => e.preventDefault());
$('fmt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return fmtOpen(!$('fmt').classList.contains('open')); for (const k of ['c', 'h']) if (b.dataset[k] !== undefined) { const v = +b.dataset[k]; if (v) { last[k] = v; last.k = k; } paintLast(); quiet = touch && !ctx(); style(k, v); quiet = false; } if (b.dataset.a) { if (b.dataset.a === 'link') hideFmt(); A[b.dataset.a](); } if ($('fmt').$o) hideFmt(); });
let sT; document.addEventListener('selectionchange', () => { const c = ctx(); if (c) { selC = { k: c.o.k, part: c.part, s: c.s, e: c.e }; lastF = { ...selC }; } if ($('pick').open) return; clearTimeout(sT); sT = setTimeout(() => { const c = ctx(); if (c && c.part === 't' && c.e > c.s && !down) { $('fmt').$man = false; showFmt(); } else if (!$('fmt').$o && !$('fmt').$man) hideFmt(); }, 120); });

/* ---------- 태그 배경색: 같은 태그는 어디서나 같은 색 ---------- */
$('tagc').innerHTML = `<div>${ORD.map(i => `<button class="h${i}" data-i="${i}" title="배경 ${COL[i - 1]}">#</button>`).join('')}<button data-i="0" title="배경색 지우기" style="color:var(--dim)">✕</button></div>`;
let tagQuiet = false, tagHeld = false, tagNow = null;
const DATE = /(?<!\d)\d{4}-\d{2}-\d{2}(?!\d)/g, dateHit = (r, x, y) => { const h = tagAt(r, x, y, DATE); if (!h) return null; const [Y, M, D] = h.t.split('-').map(Number), d = new Date(Y, M - 1, D); return d.getMonth() === M - 1 && d.getDate() === D ? { ...h, d } : null; };
const tagAt = (r, x, y, re = TAG) => { for (const el of [r.$t, r.$n]) for (const m of el.textContent.matchAll(re)) { const g = span(el, m.index, m.index + m[0].length); if (g) for (const b of g.getClientRects()) if (x >= b.left - 3 && x <= b.right + 3 && y >= b.top - 4 && y <= b.bottom + 4) return { t: m[0], b, i: m.index, part: el === r.$n ? 'n' : 't' }; } return null; };
const hideTag = () => { if (tagNow) { tagNow = null; $('tagc').classList.remove('show'); } };
const showTag = ({ t, b }) => {
  const f = $('tagc'); hideFmt(); tagNow = t.toLowerCase(); f.classList.add('show'); f.setAttribute('aria-label', `${t} 배경색`); for (const x of f.querySelectorAll('[data-i]')) x.classList.toggle('on', !!tagCol(tagNow) && +x.dataset.i === tagCol(tagNow));
  const low = floor(), h = f.offsetHeight, y = b.bottom + 10 + h < low ? b.bottom + 10 : b.top - h - 10;
  f.style.top = y + (touch ? 0 : scrollY) + 'px'; f.style.left = Math.max(8, Math.min(b.left, innerWidth - f.offsetWidth - 8)) + 'px';
};
$('tagc').addEventListener('mousedown', e => e.preventDefault());
$('tagc').addEventListener('click', e => { const x = e.target.closest('button'); if (!x || !tagNow) return; const i = +x.dataset.i; if (!i || tagC[tagNow] === i) delete tagC[tagNow]; else tagC[tagNow] = i; save(); marks(); hideTag(); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#tagc')) hideTag(); if (!e.target.closest('#tagv')) hideTv(); }, true);
// 마우스를 태그에 올리면 오른쪽에 색 단추를 보인다
let tvAt = null, tvT = 0, tvE = null; const hideTv = () => { clearTimeout(tvT); tvT = 0; tvAt = null; $('tagv').classList.remove('show'); window.CSS?.highlights?.delete('tagh'); };
const lookTv = () => { const e = tvE; tvE = null; if (!e || e.target.closest?.('#tagv')) { clearTimeout(tvT); tvT = 0; return; } const r = !e.buttons && e.target.closest?.('#list .row, #head .row'), g = r && e.target.closest('.b') && /[#@]/.test(r.textContent) && tagAt(r, e.clientX, e.clientY);
  if (!g) { if (tvAt && !tvT) tvT = setTimeout(hideTv, 250); return; } clearTimeout(tvT); tvT = 0; tvAt = g; const u = window.CSS?.highlights && span(g.part === 'n' ? r.$n : r.$t, g.i, g.i + g.t.length); if (u) CSS.highlights.set('tagh', new Highlight(u)); const f = $('tagv'); f.style.left = Math.min(g.b.right, innerWidth - 22) + 'px'; f.style.top = (g.b.top + g.b.bottom) / 2 + 'px'; f.classList.add('show'); };
document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (!tvE) requestAnimationFrame(lookTv); tvE = e; }, { passive: true });
$('tagv').addEventListener('mousedown', e => e.preventDefault()); $('tagv').onclick = () => { const g = tvAt; if (!g) return; hideTv(); showTag(g); }; addEventListener('scroll', hideTv, { passive: true }); document.addEventListener('input', hideTv); addEventListener('scroll', hideTag, { passive: true });
addEventListener('keydown', e => { if (tagNow && !rec) { const esc = e.key === 'Escape'; hideTag(); if (esc) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);

/* ---------- 검색 제안 줄 ---------- */
const SUG = ['오늘', '내일', '어제', '이번주', '다음주', '이번달', '다음달'], DTOK = /(^|\s)-?(?:날짜|date):(\S*)/;
$('sug').innerHTML = SUG.map(x => `<button data-d="${x}">${x}</button>`).join('');
const chips = () => { const v = q.match(DTOK)?.[2]; for (const b of $('sug').children) b.classList.toggle('on', b.dataset.d === v); $('calB').style.color = v ? 'var(--acc)' : ''; };
const setDateQ = v => { const s = ($('q').value.replace(new RegExp(DTOK, 'g'), ' ').replace(/\s+/g, ' ').trim() + (v ? ` 날짜:${v}` : '')).trim(); $('q').value = s; document.body.classList.add('finding'); search(s); place(); };
$('sug').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; DP = null; $('datep').close(); setDateQ(b.classList.contains('on') ? '' : b.dataset.d); });
$('calB').onclick = () => A.dateQ();

/* ---------- 날짜 ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), DOW = '일월화수목금토';
const DW = '(?:\\s*\\([일월화수목금토]\\))?$', D0 = '(?<![\\d.:/-])', DRX = [[`${D0}(?:(\\d{4}|\\d{2})\\s*년\\s*)?(\\d{1,2})\\s*월\\s*(\\d{1,2})\\s*일${DW}`, 1, 2, 3], [`${D0}(\\d{4})\\s*([./-])\\s*(\\d{1,2})\\s*\\2\\s*(\\d{1,2})\\.?${DW}`, 1, 3, 4], [`${D0}(\\d{2})([./-])(\\d{1,2})\\2(\\d{1,2})${DW}`, 1, 3, 4], [`${D0}((?:19|20)\\d{2})(\\d{2})(\\d{2})$`, 1, 2, 3], [`${D0}(\\d{1,2})/(\\d{1,2})${DW}`, 0, 1, 2]].map(([x, ...g]) => [new RegExp(x), ...g]);
// 커서 바로 앞 글이 날짜면 {a, iso}. 해가 없으면 오늘과 가장 가까운 해로 본다
const dateAt = p => {
  for (const [re, y, m, d] of DRX) {
    const x = p.match(re); if (!x) continue; const M = +x[m], D = +x[d], Y = y && x[y], now = new Date(), ok = Y => { const t = new Date(Y, M - 1, D); return t.getMonth() === M - 1 && t.getDate() === D ? t : null; };
    const t = Y ? ok(Y.length === 2 ? (+Y < 70 ? 2000 : 1900) + +Y : +Y) : [-1, 0, 1].map(i => ok(now.getFullYear() + i)).filter(Boolean).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
    if (t && t.getFullYear() > 1000 && iso(t) !== x[0]) return { a: x.index, iso: iso(t), dow: DOW[t.getDay()] };
  } return null; };
/* ---------- 성구 넣기: 내 노트의 성경 본문에서 구절을 찾아온다 ---------- */
// 성경 노트의 모양: 책 › N장(편) › (소제목) › "본문 (창 14:1)" 또는 "13 본문". 책 노드 아래에 있는 것만 본문으로 본다
const VEND = /\s*\(\s*([가-힣][가-힣0-9 ]*?)\s*(\d{1,3})\s*:\s*(\d{1,3})\s*\)\s*$/; let VI = null;
const verseOf = (n, bk, ch) => { const p = text(n).p.replace(/\u00a0/g, ' ').trim(), z = p.match(VEND); if (z && Bible.key(z[1]) === bk && (ch === null || +z[2] === ch)) return [+z[2], +z[3]]; const a = !z && ch !== null && p.match(/^(\d{1,3})\s+\S/); return a && +a[1] ? [ch, +a[1]] : null; };
const verseIndex = () => {
  const m = new Map(), names = {}, near = new Map(), seat = id => { const p = N[id].p, k = near.get(p); return k ? k : 0; };
  const go = (id, bk, ch) => { const n = N[id]; if (!n || n.m) return; const p = text(n).p.trim(); if (id !== 'root') { const x = Bible.book(p); if (x !== null) { bk = x; ch = null; names[bk] ||= p; } else if (bk !== null) { const c = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/); if (c) ch = +c[1]; else { const v = verseOf(n, bk, ch); if (v) { const k = bk * 1e6 + v[0] * 1000 + v[1], o = m.get(k); near.set(n.p, (near.get(n.p) || 0) + 1); if (o) o.push(id); else m.set(k, [id]); return; } } } } for (const c of n.c) go(c, bk, ch); };
  go('root', null, null); for (const l of m.values()) if (l.length > 1) l.sort((a, b) => seat(b) - seat(a)); VI = { m, names, gen, at: Date.now() }; return VI;
};
const trimVerse = (p, v) => { p = p.replace(/[\u00a0\u200b]/g, m => m === '\u200b' ? '' : ' ').replace(VEND, ''); if (p.match(/^\d+/)?.[0] === String(v)) p = p.replace(/^\d+\s+/, ''); for (let i = 0, o; i < 4 && o !== p; i++) { o = p; p = p.replace(/\s?\[(?!\.\.\.\])[^\[\]]*\]/g, ''); } return p.replace(/\s+\]\s*$/, '').replace(/ {2,}/g, ' ').replace(/ +([,.?!])/g, '$1').trim(); };
/* ---------- 성경 원문: 올린 파일에서 절만 골라 따로 둔다. 있으면 성구는 여기서만 가져온다 ---------- */
let BX; // undefined: 읽는 중, null: 없음, { i, V }: V[책*1e6+장*1000+절] = 본문
const loadBX = async () => { const x = idb ? await Store.bible(true) : null; BX = x && !x.i.none && x.V ? { i: x.i, V: JSON.parse(x.V) } : idb ? null : BX || null; };
const saveBX = async (i, V) => { const p = idb ? (await Store.bible())?.i : BX?.i; i = { ...i, id: uid(), at: Math.max(Date.now(), (p?.at || 0) + 1) }; if (idb) await Store.setBible(i, V && J(V)); BX = V ? { i, V } : null; chan?.postMessage('bible'); DV?.bible(); };
const CHS = [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22];
// 책 › N장 › "본문 (창 1:1)", "1 본문", 번호 목록, 또는 절 번호만 있는 제목 아래의 본문. 파일 이름이 "창 1"이나 "창세기"여도 된다
const bibleParse = files => {
  const C = new Map(), seat = new Map(), fix = [], txt = x => x.r.map(y => y.t).join('').replace(/[\u00a0\u200b]/g, m => m === '\u200b' ? '' : ' ').trim(), key = s => { const k = Bible.key(s.trim()); return k === undefined ? null : k; };
  const put = (b, c, v, t, par) => { if (c < 1 || c > CHS[b] || v < (b === 18 ? 0 : 1) || v > 176 || !t) return; const k = b * 1e6 + c * 1000 + v; seat.set(par, (seat.get(par) || 0) + 1); C.has(k) ? C.get(k).push([t, par]) : C.set(k, [[t, par]]); };
  const walk = (l, b, c, par) => { let num = 0; if (b !== null && c === null && CHS[b] === 1) c = 1; for (const x of l) {
    const p = txt(x); num = x.y === 'num' ? num + 1 : 0; const B = Bible.book(p); if (B !== null) { walk(x.c, B, null, x); continue; } let m = p.match(/^(.*?)\s*(\d{1,3})\s*[장편]$/); if (m && m[1] && key(m[1]) !== null) { walk(x.c, key(m[1]), +m[2], x); continue; } if (b !== null && (m = p.match(/^(\d{1,3})\s*[장편](?![가-힣])/))) { walk(x.c, b, +m[1], x); continue; }
    const z = p.match(VEND), zk = z ? key(z[1]) : null; if (zk !== null && (b === null || zk === b && (c === null || +z[2] === c))) { put(zk, +z[2], +z[3], p, par); continue; }
    if (zk !== null && zk === b && p.match(/^\d+/)?.[0] === z[3]) { put(b, c, +z[3], p, par); fix.push([c, b * 1000 + c, +z[3]]); continue; } // 앞의 절 번호는 맞는데 장 번호만 다르게 적힌 절은 놓인 장을 따른다
    if (b !== null && c !== null && !z) { if (/^\d{1,3}$/.test(p) && x.c.length) { const k = x.c.map(txt), e = k.findIndex(t => VEND.test(t)); put(b, c, +p, k.slice(0, e < 0 ? 1 : e + 1).join(' '), par); continue; } if (m = p.match(/^(\d{1,3})(?:\s+|\.\s+)(\S.*)$/s)) { put(b, c, +m[1], m[2], par); continue; } if (num) { put(b, c, num, p, par); continue; } }
    walk(x.c, b, c, x); } };
  for (const f of files) { const n = f.name.trim(), m = n.match(/^(.*?)\s*(\d{1,3})\s*[장편]?$/), w = key(n); walk(f.tree, w !== null ? w : m && key(m[1]) !== null ? key(m[1]) : null, w === null && m && key(m[1]) !== null ? +m[2] : null, f); }
  const V = {}; for (const [k, l] of C) V[k] = l.length > 1 ? l.reduce((a, x) => seat.get(x[1]) > seat.get(a[1]) ? x : a)[0] : l[0][0]; return { V, fix: fix.map(([, c, v]) => [c, v]) };
};
const spans1 = l => { const o = []; for (const v of l) { const z = o[o.length - 1]; z && z[1] === v - 1 ? z[1] = v : o.push([v, v]); } return o.map(([a, b]) => a === b ? a : `${a}-${b}`).join(', '); };
// 시편 머리글은 0절로 둔다. v는 머리글(h)까지 센 수
const bibleStat = V => {
  const ch = new Map(); for (const k in V) { const c = Math.floor(k / 1000), v = k % 1000; ch.has(c) ? ch.get(c).push(v) : ch.set(c, [v]); } const bs = new Set([...ch.keys()].map(c => Math.floor(c / 1000))), noB = [], noC = [], gap = [];
  CHS.forEach((n, b) => { if (!bs.has(b)) return noB.push(Bible.short[b]); const l = []; for (let c = 1; c <= n; c++) { const v = ch.get(b * 1000 + c); if (!v) { l.push(c); continue; } const s = new Set(v), g = []; for (let i = 1; i < Math.max(...v); i++) if (!s.has(i)) g.push(i); if (g.length) gap.push(`${Bible.short[b]} ${c}:${spans1(g)}`); } if (l.length) noC.push(`${Bible.short[b]} ${spans1(l)}장`); });
  const h = Object.keys(V).filter(k => k % 1000 === 0).length; return { b: bs.size, c: ch.size, v: Object.keys(V).length, h, noB, noC, gap }; };
const biblePanel = () => {
  const num = x => x.toLocaleString(), sum = s => `${s.b}권 ${num(s.c)}장 ${num(s.v - (s.h || 0))}절${s.h ? `, 시편 머리글 ${s.h}개` : ''}`, cut8 = l => l.slice(0, 12).join(' / ') + (l.length > 12 ? ` 등 ${l.length}곳` : ''), i = BX?.i;
  panel('성경 원문', `<div id="ex" class="bx"><p id="bxT"></p><p id="bxN"></p><div><label class="pill${i ? '' : ' on'}" tabindex="0">${i ? '다른 파일로 바꾸기' : '파일 고르기'}<input id="bxF" type="file" multiple${touch ? '' : ' accept=".opml,.xml,.md,.markdown,.txt"'} hidden></label>${i ? '<button class="pill" id="bxD">원문 지우기</button>' : ''}</div><div id="bxI" role="status"></div></div>`);
  $('bxT').textContent = i ? `${i.name} · ${sum(i)}` : 'OPML이나 마크다운 성경 파일을 고르면 절만 골라 따로 보관합니다. 여러 개를 함께 골라도 됩니다.'; $('bxN').textContent = i ? '성구를 넣거나 볼 때 이 본문만 씁니다. 노트를 고쳐도 바뀌지 않습니다.' : '올리기 전에는 노트의 성경 노드에서 본문을 가져옵니다.';
  if (i) $('bxD').onclick = async () => { const b = $('bxD'); if (!b.dataset.y) { b.dataset.y = 1; b.textContent = '정말 지우기'; $('bxI').textContent = `노트는 그대로 있고, 성구는 다시 노트에서 가져옵니다.${DV && DV.state !== 'none' ? ' 연결된 다른 기기에서도 지워집니다.' : ''}`; return; } try { await saveBX({ none: 1 }); $('panel').close(); toast('성경 원문을 지웠습니다'); } catch { toast('지우지 못했습니다. 다시 눌러 주세요.'); } };
  $('bxF').onchange = async e => {
    const fs = [...e.target.files], I = $('bxI'); e.target.value = ''; if (!fs.length) return; I.textContent = '읽는 중…'; await new Promise(r => setTimeout(r, 30)); const got = [], bad = []; for (const f of fs) { const nm = f.name.normalize('NFC').replace(/\.[^.]+$/, ''); try { got.push({ name: nm, tree: readOutline(await f.text()) }); } catch { bad.push(f.name); } }
    if (!$('bxI')) return; const { V, fix } = bibleParse(got), s = bibleStat(V), P = t => { const p = document.createElement('p'); p.textContent = t; I.append(p); return p; }; I.replaceChildren(); if (bad.length) P(`읽을 수 없는 파일: ${bad.slice(0, 5).join(', ')}`); if (!s.v) return P('성경 본문을 찾지 못했습니다. 책 이름, 장, 절 번호가 있는 파일이어야 합니다.');
    P(`찾은 본문: ${sum(s)}`).style.fontWeight = 600; const k = Object.keys(V).map(Number).filter(k => k % 1000).sort((a, b) => a - b)[0] ?? +Object.keys(V)[0]; P(`예: (${Bible.short[Math.floor(k / 1e6)]} ${Math.floor(k / 1000) % 1000}:${k % 1000}) ${trimVerse(V[k], k % 1000).slice(0, 80)}`); if (s.noB.length) P(`없는 책: ${cut8(s.noB)}`); if (s.noC.length) P(`없는 장: ${cut8(s.noC)}`); if (fix.length) { const m = new Map(); for (const [c, v] of fix) m.set(c, [...(m.get(c) || []), v]); P(`장 번호가 다르게 적혀 있어 놓인 장에 맞춘 절: ${cut8([...m].map(([c, l]) => `${Bible.short[Math.floor(c / 1000)]} ${c % 1000}:${spans1(l)}`))}`); } if (s.gap.length) P(`중간에 없는 절: ${cut8(s.gap)}`);
    const y = document.createElement('button'); y.className = 'pill on'; y.id = 'bxY'; y.textContent = i ? '이 원문으로 바꾸기' : '이 원문 쓰기'; y.onclick = async () => { y.disabled = true; const nm = fs.length > 1 ? `${fs[0].name.normalize('NFC')} 외 ${fs.length - 1}개` : fs[0].name.normalize('NFC'); try { await saveBX({ name: nm, b: s.b, c: s.c, v: s.v, h: s.h }, V); $('panel').close(); toast(`성경 원문 ${num(s.v - s.h)}절을 저장했습니다`); } catch { y.disabled = false; toast('저장하지 못했습니다. 저장 공간을 확인해 주세요.', 4000); } }; I.append(y); };
};
// 성구 하나 -> { label, body } 또는 { label, miss }. 여러 절이면 절마다 앞에 절 번호를 붙이고, 장이 바뀌면 6:9처럼 장도 쓴다(시편 머리글 0절은 번호 없음). 번역본에 없어 '——'로 적힌 절은 여러 절을 넣을 때 건너뛴다
const verses = (f, again) => {
  if (BX === undefined) return null; const I = BX ? null : VI && !again ? VI : verseIndex(), has = k => BX ? k in BX.V : I.m.has(k), out = [], miss = [], lab = [], one = f.r.length === 1 && f.r[0][0] === f.r[0][1], ch = x => { const o = x !== cc; cc = x; return o ? x + ':' : ''; }; let lc = -1, bad = false, cc = Math.floor(f.r[0][0] / 1000); const get = k => { if (BX) return has(k) ? trimVerse(BX.V[k], k % 1000) : null; const l = I.m.get(k); if (!l) return null; const id = l[0], n = N[id]; if (!n || n.m) { bad = true; return null; } return trimVerse(text(n).p, k % 1000); };
  for (const [a, z] of f.r) { const c = Math.floor(a / 1000), d = Math.floor(z / 1000); if (a % 1000 === 0 && (z % 1000 === 999 || f.b !== 18)) return null; lab.push(`${c === lc ? ', ' : lc < 0 ? '' : '; '}${c === lc ? '' : c + ':'}${a % 1000}${z === a ? '' : '-' + (d === c ? '' : d + ':') + z % 1000}`); lc = d;
    for (let x = c; x <= d; x++) { const from = x === c ? a % 1000 : 1; let to = x === d ? z % 1000 : -1; if (to < 0) for (let v = 176; v; v--) if (has(f.b * 1e6 + x * 1000 + v)) { to = v; break; } if (to < 0) miss.push(x + '장'); for (let v = from; v <= to; v++) { if (out.length > 80) return null; const t = get(f.b * 1e6 + x * 1000 + v); !t || /^[—–-]+$/.test(t) && a === z ? miss.push(`${x}:${v}`) : /^[—–-]+$/.test(t) || out.push((v && !one ? ch(x) + v + ' ' : '') + t); } } }
  if (I) { if ((bad || miss.length) && !again && (I.gen !== gen || bad)) return verses(f, true); if (!Object.keys(I.names).length) return null; }
  const label = Bible.short[f.b] + ' ' + lab.join(''); return miss.length ? { label, miss } : { label, body: out.join(' ') };
};
// 글의 a~b에 있는 성구. 앞뒤 괄호까지 함께 바꾼다
const wide = (t, a, b) => { const l = t.slice(0, a).match(/\(\s*$/), z = t.slice(b).match(/^\s*\)/); return l ? [a - l[0].length, z ? b + z[0].length : b] : [a, b]; };
const verseAt = t => { const at = Math.max(0, t.length - 70), s = t.slice(at); if (!/\d\s*절?\s*\)?$/.test(s) || !/[:장편]/.test(s)) return null; const e = s.replace(/\s*\)$/, '').length, f = Bible.find(s).pop(); return f && f.e === e ? { f, a: at + f.s, b: at + f.e } : null; };
let dateNow = null, dTab = 0;
const hideDate = () => { if (dateNow) { dateNow = null; $('dchip').classList.remove('show', 'vs', 'peek'); } };
const chipAt = b => { const f = $('dchip'); f.classList.add('show'); f.style.left = '8px'; f.style.left = Math.max(8, Math.min(b.left - 60, innerWidth - f.offsetWidth - 8)) + 'px'; const low = floor(), hi = topY() + 4, h = f.offsetHeight; f.style.top = (b.bottom + 6 + h < low || b.top - h - 6 < hi ? b.bottom + 6 : b.top - h - 6) + 'px'; };
const fillVerse = (v, key) => { const f = $('dchip'); f.classList.add('vs'); f.innerHTML = `<span><b></b> <q></q></span>${key ? `<kbd>${key}</kbd>` : ''}`; f.querySelector('b').textContent = v.label; f.querySelector('q').textContent = v.miss ? `${BX ? '성경 원문' : '노트'}에서 ${v.miss.slice(0, 3).join(', ')}${v.miss.length > 3 ? ' 등' : ''} 본문을 찾지 못했습니다` : v.body; };
const offerVerse = c => {
  const t = c && c.s === c.e ? c.el.textContent.replace(/\u00a0/g, ' ') : '', x = t && verseAt(t.slice(0, c.s)), v = x && !/^\s*\)?\s*["“]/.test(t.slice(c.s)) && verses(x.f); if (!v) return hideDate();
  const [a, b] = wide(t, x.a, x.b); dateNow = { k: c.o.k, part: c.part, a, b: Math.max(b, c.s), at: c.s, verse: true, iso: v.miss ? null : `(${v.label}) "${v.body}"` }; fillVerse(v, v.miss ? '' : touch ? '넣기' : 'Tab'); const g = getSelection().getRangeAt(0); chipAt(g.getClientRects()[0] || c.el.getBoundingClientRect());
};
// 이미 적힌 성구를 누르면 본문을 보여 준다
const peekVerse = (r, x, y) => {
  const p = document.caretPositionFromPoint?.(x, y) || (g => g && { offsetNode: g.startContainer, offset: g.startOffset })(document.caretRangeFromPoint?.(x, y)), el = p?.offsetNode?.parentElement?.closest('.t,.n'); if (!el || !r.contains(el)) return false;
  const w = document.createRange(); w.selectNodeContents(el); w.setEnd(p.offsetNode, p.offset); const at = w.toString().length, t = el.textContent.replace(/\u00a0/g, ' '), o = r.$o, l = Bible.find(t); let f = l.find(z => z.s <= at && at <= z.e); if (!f) { const bk = bookOf(o.r), z = bk === null ? null : Bible.bare(t).find(z => z.s <= at && at <= z.e); if (z) f = { ...z, b: bk }; } if (!f) return false;
  const q = span(el, f.s, f.e), k = q && [...q.getClientRects()].find(z => x >= z.left - 3 && x <= z.right + 3 && y >= z.top - 3 && y <= z.bottom + 3), v = k && verses(f); if (!v) return false; const [a, b] = wide(t, f.s, f.e), used = /^\s*\)?\s*["“]/.test(t.slice(f.e)), part = el.classList.contains('n') ? 'n' : 't';
  dateNow = { k: o.k, part, a, b, peek: true, verse: true, iso: v.miss || used ? null : `(${v.label}) "${v.body}"` }; fillVerse(v, dateNow.iso ? '본문 넣기' : ''); $('dchip').classList.add('peek'); chipAt(k); return true;
};
const DAYW = { 그저께: -2, 어제: -1, 오늘: 0, 내일: 1, 모레: 2 };
const wordAt = p => { const x = p.match(/(?:^|[\s(])(그저께|어제|오늘|내일|모레)$/); if (!x) return null; const t = plus(new Date(), DAYW[x[1]]); return { a: p.length - x[1].length, iso: iso(t), dow: DOW[t.getDay()] }; };
const offerDate = c => {
  const p = c && c.s === c.e ? c.el.textContent.slice(0, c.s).replace(/\u00a0/g, ' ') : '', h = p && (dateAt(p) || wordAt(p)); if (!h) return offerVerse(c); dateNow = { k: c.o.k, part: c.part, a: h.a, b: c.s, iso: h.iso };
  const f = $('dchip'), g = getSelection().getRangeAt(0), b = g.getClientRects()[0] || c.el.getBoundingClientRect(); f.classList.remove('vs', 'peek'); f.innerHTML = `<b></b> (${h.dow})<kbd>${touch ? '바꾸기' : 'Tab'}</kbd>`; f.firstChild.textContent = h.iso; f.classList.add('show');
  f.style.left = Math.max(8, Math.min(b.left - 60, innerWidth - f.offsetWidth - 8)) + 'px'; const low = floor(); f.style.top = (b.bottom + 6 + f.offsetHeight < low ? b.bottom + 6 : b.top - f.offsetHeight - 6) + 'px';
};
// 성구는 굵게 넣고, 뒤에 보통 글씨로 한 칸을 띄워 이어 쓰는 글은 굵지 않게 한다
const putVerse = (o, { part, a, b, iso: t }) => { const all = part === 'n' ? o.r.n : text(o.r).p, gap = /^[ \u00a0]/.test(all.slice(b)); if (part === 'n') return putText(o, part, a, b + (gap ? 1 : 0), t + ' ');
  return run(() => { const x = runsOf(o.r.t), { a: _, b: _b, ...m } = cut(x, a, a + 1)[0]?.m || {}; setText(o, [...cut(x, 0, a), { t, m: { ...m, b: 1 } }, { t: ' ', m }, ...cut(x, b + (gap ? 1 : 0))]); return { k: o.k, part, s: a + t.length + 1 }; }); };
const putText = (o, part, a, b, t) => run(() => { if (part === 'n') { const n = ed(o.r.id); n.n = n.n.slice(0, a) + t + n.n.slice(b); } else { const x = runsOf(o.r.t); setText(o, [...cut(x, 0, a), { t, m: (({ a, ...m }) => m)(cut(x, a, a + 1)[0]?.m || {}) }, ...cut(x, b)]); } return { k: o.k, part, s: a + t.length }; });
const takeDate = () => { const d = dateNow, e = d && elOf(d.k); hideDate(); if (!e || !d.iso) return; typed(e, d.part); const h = quiet; if (d.peek) quiet = touch && !ctx(); d.verse ? putVerse(e.$o, d) : putText(e.$o, d.part, d.a, d.b, d.iso); quiet = h; };
$('dchip').addEventListener('mousedown', e => e.preventDefault()); $('dchip').addEventListener('click', e => { if (dateNow?.peek && !e.target.closest('kbd')) return; takeDate(); });
document.addEventListener('selectionchange', () => { if (!dateNow || dateNow.peek) return; const c = ctx(); if (!c || c.o.k !== dateNow.k || c.part !== dateNow.part || c.s !== (dateNow.at ?? dateNow.b) || c.e !== c.s) hideDate(); }); addEventListener('scroll', () => { const c = dateNow && !dateNow.peek && ctx(); if (c) offerDate(c); else hideDate(); }, { passive: true });
// 날짜 고르기 창
let DP = null; const SPAN = /(\d{4}-\d{2}-\d{2}) ?~ ?(\d{4}-\d{2}-\d{2})/g;
const datePick = (o, part, a, b, day) => { const was = !!ctx(); hideDate(); let g = null; if (day) for (const m of (part === 'n' ? o.r.n : text(o.r).p).matchAll(SPAN)) if (m.index <= a && a < m.index + m[0].length && realDay(m[1]) && realDay(m[2])) { g = m; a = m.index; b = a + m[0].length; } DP = { o, part, a, b, was, now: day && iso(day), day: day || plus(new Date(), 0), range: !!g, s: g && g[1], e: g && g[2] }; // 이미 있는 기간을 누르면 기간 전체를 고친다
  const row = elOf(o.k), el = row && (part === 'n' ? row.$n : row.$t), at = el && (b > a ? span(el, a, b) : ctx() && getSelection().getRangeAt(0))?.getClientRects()[0] || el?.getBoundingClientRect(); // 창이 뜨면 선택이 풀리므로 자리를 먼저 잰다
  drawDate(); $('datep').showModal(); popAt($('datep'), at); $('datep').querySelector(day ? '#dg [tabindex="0"]' : '[data-q="1"]').focus(); };
const drawDate = foc => {
  const t = plus(new Date(), 0), d = DP.day, f = new Date(d.getFullYear(), d.getMonth(), 1), s = plus(f, -f.getDay()), n = Math.ceil((f.getDay() + new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) / 7) * 7;
  $('dq').hidden = !!DP.search; $('sug').hidden = !DP.search; { $('dsw').setAttribute('aria-checked', DP.range); $('dst').textContent = !DP.range ? (DP.search ? '날짜를 누르면 그날을 찾습니다' : '날짜를 누르면 넣습니다') : !DP.s ? '시작일을 고르세요' : !DP.e ? `${DP.s} ~ 끝나는 날` : `${DP.s} ~ ${DP.e}`; }
  $('dq').innerHTML = [['어제', -1], ['오늘', 0], ['내일', 1], ['다음 주', 7]].map(([x, i], j) => { const v = plus(t, i); return `<button data-q="${j}" data-v="${iso(v)}" title="${v.getMonth() + 1}월 ${v.getDate()}일 (${DOW[v.getDay()]})">${x}</button>`; }).join('');
  $('dm').textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  $('dg').innerHTML = [...DOW].map(x => `<span>${x}</span>`).join('') + Array.from({ length: n }, (_, i) => { const v = plus(s, i), k = iso(v); return `<button data-v="${k}" tabindex="${k === iso(d) ? 0 : -1}" class="${v.getMonth() !== d.getMonth() ? 'out' : ''}${k === iso(t) ? ' now' : ''}${k === DP.now || k === DP.s || (DP.s && k === DP.e) ? ' cur' : ''}${DP.range && DP.s && DP.e && k > DP.s && k < DP.e ? ' in' : ''}${DP.has?.has(k) ? ' has' : ''}" aria-label="${v.getMonth() + 1}월 ${v.getDate()}일">${v.getDate()}</button>`; }).join('');
  rePop($('datep')); if (foc) $('dg').querySelector('[tabindex="0"]').focus();
};
const monthBy = (n, foc) => { const d = DP.day, l = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); DP.day = new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), l)); drawDate(foc); };
$('datep').addEventListener('click', e => { if (e.target === $('datep') || e.target.closest('[data-close]')) return $('datep').close(); const m = e.target.closest('[data-m]'); if (m) return monthBy(+m.dataset.m); if (e.target.closest('#dsw')) { DP.range = !DP.range; DP.s = DP.range && DP.now || null; DP.e = null; return drawDate(); } const b = e.target.closest('[data-v]'); if (!b) return;
  const v = b.dataset.v, [y, m0, d] = v.split('-').map(Number); if (DP.range && (!DP.s || DP.e)) { DP.s = v; DP.e = null; DP.day = new Date(y, m0 - 1, d); return drawDate(true); }
  const k = DP.range && DP.s !== v ? [DP.s, v].sort().join('~') : v, p = DP; DP = null; $('datep').close(); if (p.search) return setDateQ(k);
  quiet = touch && !p.was; putText(p.o, p.part, p.a, p.b, k); quiet = false; });
$('datep').addEventListener('close', () => { if (DP) { const p = DP; DP = null; if (p.was) focus({ k: p.o.k, part: p.part, s: p.b }); } });
$('datep').addEventListener('keydown', e => {
  const q = e.target.closest('[data-q]'), g = e.target.closest('#dg [data-v]'), a = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); return monthBy(e.key === 'PageUp' ? -1 : 1, true); } if (!a) return;
  if (e.target === $('dsw')) { if (a === -7 && !DP.search) { e.preventDefault(); $('dq').children[1].focus(); } if (a === 7) { e.preventDefault(); $('dg').querySelector('[tabindex="0"]').focus(); } }
  else if (q) { e.preventDefault(); if (a === 7) return $('dg').querySelector('[tabindex="0"]').focus(); if (a === -7) return; $('dq').children[(+q.dataset.q + a + 4) % 4].focus(); }
  else if (g) { e.preventDefault(); const [y, m, d] = g.dataset.v.split('-').map(Number), v = plus(new Date(y, m - 1, d), a); if (a === -7 && v.getMonth() !== DP.day.getMonth() && g.dataset.v.slice(0, 7) === iso(DP.day).slice(0, 7)) return $('dsw').focus(); DP.day = v; drawDate(true); }
});

/* ---------- 슬래시 명령 ---------- */
// [명령, 이름, 아이콘, 찾는 말]
const SLASH = [['h1', 'H1', 'h1', '제목1 heading'], ['h2', 'H2', 'h2', '제목2 heading'], ['h3', 'H3', 'h3', '제목3 heading'], ['todo', 'To-Do', 'todo', '할일 체크박스'], ['bullet', '불릿', 'bullet', '글머리 bullet 보통'], ['num', '번호', 'num', '숫자 number'], ['quote', '인용', 'quote', 'quote'], ['para', '문단', 'para', 'paragraph'], ['codeb', '코드', 'codeb', 'code'],
  ['now', '오늘 날짜', 'date', 'today'], ['date', '날짜 고르기', 'date', 'date 달력'], ['note', '메모', 'note', 'note'], ['mirrorFrom', '미러 넣기', 'mirrorFrom', 'mirror 가져오기'], ['link', '링크 넣기', 'link', 'link'], ['color', '색', 'color', 'color 하이라이트'], ['done', '완료', 'done', 'complete'], ['move', '이동', 'move', 'move 옮기기'], ['dup', '복제', 'dup', 'duplicate'], ['mirror', '미러 복사', 'mirrorFrom', 'mirror'], ['copyLink', '링크 복사', 'link', 'link'], ['sort', '하위 노드 정렬', 'sort', 'sort 가나다'], ['export', '내보내기', 'export', 'export'], ['del', '삭제', 'del', 'delete 지우기']];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'], jamo = s => [...s.toLowerCase().replace(/[\s-]/g, '')].map(c => { const n = c.charCodeAt(0) - 0xac00; return n < 0 || n > 11171 ? c : CHO[Math.floor(n / 588)] + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28]; }).join('');
let SL = null; const slashOn = () => !!SL && SL.res.length > 0, slashHit = () => slashOn() && SL.i >= 0, hideSlash = off => { if (SL) { $('slash').classList.remove('show'); SL = null; if (off) slashOff = tagOff = true; } }; let slashOff = false;
// 노트에 있는 태그를 많이 쓴 순서로. 지금 치고 있는 태그는 세지 않는다
const TAGP = /(?:^|[\s(])([#@](?:[^\s#@,.;:!?()\[\]"']+#)*[^\s#@,.;:!?()\[\]"']*)$/; let tagOff = false;
const tagList = (id, part, at) => { const m = new Map(); for (const i in N) { const n = N[i]; if (n.m) continue; const p = text(n).p; for (const [w, x] of [['t', p], ['n', n.n]]) if (x && /[#@]/.test(x)) for (const z of x.matchAll(TAG)) { if (i === id && w === part && z.index === at) continue; for (let v = z[0]; v; v = v.slice(0, Math.max(0, v.lastIndexOf('#')))) { const k = v.toLowerCase(), g = m.get(k); if (g) g.c++; else m.set(k, { t: v, c: 1 }); } } // 윗태그도 있는 것으로 친다
   } return [...m.entries()].sort((a, b) => b[1].c - a[1].c || a[0].localeCompare(b[0], 'ko')); };
const tagHint = (r, part, p, e) => {
  const o = r.$o, m = o.r.y !== 'code' && p.match(TAGP), w = m && m[1].toLowerCase(), ins = /^insert/.test(e.inputType); if (!m) { tagOff = false; if (SL?.tag) hideSlash(); return false; } if (tagOff) return true; if (!SL?.tag && !ins) return false;
  const a = p.length - m[1].length, all = SL?.tag && SL.a === a && SL.k === o.k ? SL.all : tagList(o.r.id, part, a), j = jamo(w), res = all.map(([k, v]) => [k === w ? 9 : jamo(k).startsWith(j) ? 0 : w.length > 1 && k[0] === w[0] && jamo(k).includes(j) ? 1 : 9, v.t]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0]).slice(0, 8).map(x => x[1]);
  hideFmt(); hideDate(); SL = { tag: true, all, part, k: o.k, a, b: p.length, i: w.length > 1 && res[0] && jamo(res[0].toLowerCase()).startsWith(j) && !all.some(x => x[0] === w) ? 0 : -1, res, at: 0 }; // '#'만 쳤거나, 이미 있는 태그를 다 쳤거나, 중간 낱말만 맞으면 아무것도 골라 두지 않는다
  const f = $('slash'); f.classList.toggle('show', res.length > 0); f.innerHTML = res.map((x, i) => `<button role="option" data-i="${i}" class="${i === SL.i ? 'on' : ''}"><span><b class="${tagCol(x) ? 'h' + tagCol(x) : ''}">${esc(x)}</b></span></button>`).join(''); f.scrollTop = 0; if (res.length) placeSlash(); return true; };
const takeTag = (s, x, e) => { typed(e, s.part); const o = e.$o, p = s.part === 'n' ? o.r.n : text(o.r).p, c = ctx(), b = (c ? c.s : s.b), z = b + p.slice(b).match(/^[^\s#@,.;:!?()\[\]"']*/)[0].length; putText(o, s.part, s.a, z, z >= p.length ? x + ' ' : x); };
const slash = (r, p, e) => {
  const o = r.$o, m = o.r.y !== 'code' && p.match(/(?:^|\s)\/([^\s/]*)$/); if (!m) { slashOff = false; return hideSlash(); }
  if (!SL) { if (m[1] || slashOff && !m[1] && !/^insert/.test(e.inputType) || !/^insert/.test(e.inputType)) return; } hideFmt(); hideDate();
  const w = jamo(m[1]), res = SLASH.map(x => { const n = [x[1], ...x[3].split(' ')].map(jamo), i = Math.min(...n.map(t => t.startsWith(w) ? 0 : t.includes(w) ? 1 : 9)); return [i, x]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  SL = { k: o.k, a: p.length - m[1].length - 1, b: p.length, i: 0, res, at: 0 }; const f = $('slash'); f.classList.toggle('show', res.length > 0); if (!res.length) return;
  f.innerHTML = res.map((x, i) => `<button role="option" data-i="${i}" class="${i ? '' : 'on'}"><svg viewBox="0 0 24 24"><path d="${I[x[2]]}"/></svg><span>${x[1]}</span>${touch ? '' : `<kbd>${esc(nice(keyOf(x[0])))}</kbd>`}</button>`).join(''); f.scrollTop = 0; placeSlash();
};
const placeSlash = () => { const e = SL && elOf(SL.k); if (!e) return hideSlash(); const f = $('slash'), t = SL.part === 'n' ? e.$n : e.$t, g = span(t, SL.a, SL.a + 1), r = (g || t).getBoundingClientRect(), low = floor(), up = topY() + 4; f.style.maxHeight = ''; const under = low - r.bottom - 6, over = r.top - up - 6, h = f.offsetHeight, dn = under >= h || under >= over; f.style.maxHeight = Math.min(h, dn ? under : over) + 'px'; f.style.top = (dn ? r.bottom + 6 : r.top - 6 - Math.min(h, over)) + 'px'; f.style.left = Math.max(8, Math.min(r.left - 8, innerWidth - f.offsetWidth - 8)) + 'px'; };
const moveSlash = d => { const b = $('slash').children; b[SL.i]?.classList.remove('on'); SL.i = (SL.i < 0 && d < 0 ? b.length - 1 : SL.i + d + b.length) % b.length; b[SL.i].classList.add('on'); b[SL.i].scrollIntoView({ block: 'nearest' }); };
const takeSlash = i => {
  const s = SL, x = s && s.res[i ?? s.i], e = s && elOf(s.k); hideSlash(); if (!x || !e) return; if (s.tag) return takeTag(s, x, e); typed(e, 't'); const o = e.$o, id = x[0]; const c = ctx(), b = c ? c.s : s.b;
  run(() => { const t = runsOf(o.r.t); setText(o, [...cut(t, 0, s.a), ...cut(t, b)]); return { k: o.k, s: s.a }; });
  const n = elOf(s.k)?.$o; if (!n) return; if (id === 'now') return insertText({ o: n, s: s.a, e: s.a }, iso(new Date())); if (id === 'color') { showFmt(n, true); return; } if (id === 'export') return exportPanel(n.r.id);
  const f = FMT.find(q => q[0] === id); if (f && (n.r.y || '') === f[2]) return; A[id]();
};
$('slash').addEventListener('mousedown', e => e.preventDefault()); $('slash').addEventListener('click', e => { const b = e.target.closest('button'); if (b) takeSlash(+b.dataset.i); });
document.addEventListener('selectionchange', () => { if (!SL) return; const c = ctx(); if (!c || c.o.k !== SL.k || c.part !== (SL.part || 't') || c.s <= SL.a || c.s > SL.b + 1) hideSlash(); }); addEventListener('scroll', () => SL && placeSlash(), { passive: true }); document.addEventListener('pointerdown', e => { if (SL && !e.target.closest('#slash')) hideSlash(); }, true);

/* ---------- 버튼 줄 ---------- */
const I = { replace: 'M4 8h14M14.500 4.500 18 8l-3.500 3.500M20 16H6M9.500 12.500 6 16l3.500 3.500', h1: 'M4 6v12M12 6v12M4 12h8M16.500 11l2.500-1.700V18', h2: 'M4 6v12M12 6v12M4 12h8M16 11.300a2.300 2.300 0 1 1 4.200 1.300L16 18h5', h3: 'M4 6v12M12 6v12M4 12h8M16.300 9.300h4.200l-2.300 3.300a2.700 2.700 0 1 1-2.500 4.200', todo: 'M5 5h14v14H5zM8.500 12l2.500 2.500 4.500-5', bullet: 'M9.500 6H20M9.500 12H20M9.500 18H20M4.800 6h.01M4.800 12h.01M4.800 18h.01', num: 'M10.500 6H20M10.500 12H20M10.500 18H20M4 5l1.500-1V9M3.800 15.200a1.500 1.500 0 1 1 2.700.9L3.800 19.500h3', para: 'M4 6h16M4 10.500h16M4 15h16M4 19.500h9', quote: 'M4.500 5v14M9.500 7H20M9.500 12H20M9.500 17h6', codeb: 'M8.500 7l-5 5 5 5M15.500 7l5 5-5 5', settings: 'M9.6 5.7L9.9 2.7L14.1 2.7L14.4 5.7L16.3 6.8L19.0 5.6L21.1 9.2L18.6 10.9L18.6 13.1L21.1 14.8L19.0 18.4L16.3 17.2L14.4 18.3L14.1 21.3L9.9 21.3L9.6 18.3L7.7 17.2L5.0 18.4L2.9 14.8L5.4 13.1L5.4 10.9L2.9 9.2L5.0 5.6L7.7 6.8zM12 12m-2.800 0a2.800 2.800 0 1 0 5.600 0 2.800 2.800 0 1 0-5.600 0', hiA: 'M6 19l6-14 6 14M8.200 14h7.600', clean: 'M9.500 14.500l-2 2a3.500 3.500 0 0 1-5-5l3-3M14.500 9.500l2-2a3.500 3.500 0 0 1 5 5l-3 3M4 4l16 16', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01', font: 'M3 19l6-14 6 14M5.200 14h7.600M17 19l2.500-6 2.500 6M17.900 17h3.200', backup: 'M4 5h16v5H4zM6 10v9h12v-9M10 14h4', date: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15h.01M13 15h.01', fmt: 'M5 6h14M9 6v13M15 11h5M17.500 11v8', sort: 'M4 7h9M4 12h6M4 17h3M17 6v12M14 15l3 3 3-3', detach: 'M8 5l5 5-5 5-5-5zM15 13l6 6M21 13l-6 6', jump: 'M11 11m-6.500 0a6.500 6.500 0 1 0 13 0 6.500 6.500 0 1 0-13 0M16 16l4.500 4.500', today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', hideDone: 'M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM12 12h.01', openAll: 'M7 9l5-5 5 5M7 15l5 5 5-5', shutAll: 'M7 4l5 5 5-5M7 20l5-5 5 5', export: 'M12 15V4M8 8l4-4 4 4M5 14v6h14v-6', keys: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8', import: 'M12 4v11M8 11l4 4 4-4M5 14v6h14v-6', reset: 'M5 12a7 7 0 1 0 2-5M4 4v5h5', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', dup: 'M4 6h16M4 11h16M12 15v6M9 18h6', hidekb: 'M4 5h16v10H4zM8 9h.01M12 9h.01M16 9h.01M9 12h6M9 18.500l3 2.500 3-2.500', outdent: 'M15 5l-7 7 7 7', indent: 'M9 5l7 7-7 7', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', done: 'm5 12.5 4.5 4.5L19 7.5', color: 'M5 20h14M8 16l4-11 4 11M9.4 12h5.2', mirrorFrom: 'M12 4l8 8-8 8-8-8z', note: 'M5 9h14M5 15h9', undo: 'M9 5L4.500 9.500 9 14M4.500 9.500H14a5 5 0 0 1 0 10', redo: 'M15 5l4.500 4.500L15 14M19.500 9.500H10a5 5 0 0 0 0 10', move: 'M4 7h7l2 2h7v10H4zM10 14h6M13.500 11.500l2.500 2.500-2.500 2.500', select: 'M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8', menu: 'M5 12h.01M12 12h.01M19 12h.01', link: 'M9 12h6M10 8H8a4 4 0 0 0 0 8h2M14 8h2a4 4 0 0 1 0 8h-2', del: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', zoomIn: 'M10 10m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M15 15l5 5M7.500 10h5M10 7.500v5' };
const B1 = [['outdent', '내어쓰기'], ['indent', '들여쓰기'], ['undo', '되돌리기'], ['redo', '다시 실행'], ['hiA', '최근에 쓴 색'], ['color', '글자 모양과 색'], ['done', '완료'], ['mirrorFrom', '미러 넣기'], ['link', '링크'], ['note', '메모'], ['date', '날짜 넣기'], ['move', '이동'], ['menu', '메뉴'], ['hidekb', '편집 끝내기']], B2 = [['x', '선택 끝내기'], ['outdent', '내어쓰기'], ['indent', '들여쓰기'], ['up', '위로'], ['down', '아래로'], ['done', '완료'], ['color', '색'], ['move', '이동'], ['copy', '복사'], ['mirror', '미러'], ['dup', '복제'], ['del', '삭제']];
let picking = false;
const bar = () => { const b = $('bar'), c = ctx(), m = sel || picking ? 2 : touch ? 1 : 0; b.classList.toggle('show', m === 2 || m === 1 && !!c); paintLast(); b.classList.toggle('pk', m === 2); document.body.classList.toggle('picking', picking); setTimeout(place); if (m === b.$m && !(m === 2)) return; const sx = b.querySelector('.mid')?.scrollLeft || 0; b.$m = m; if (touch && (m !== 1 || !c)) hideFmt(); const H = (m === 2 ? B2 : m ? B1 : []).map(([a, n]) => a === 'x' ? `<button class="ib tx" data-a="x">${sel ? targets().length : 0}개 선택 ✕</button>` : `<button class="ib${m === 1 && a === 'color' ? ' ar' : ''}" data-a="${a}" title="${n}" aria-label="${n}"><svg viewBox="0 0 24 24"><path d="${m === 1 && a === 'color' ? 'M7 10l5 5 5-5' : I[a] || I.mirrorFrom}"/></svg>${m === 2 ? `<small>${n}</small>` : ''}</button>`); b.innerHTML = m ? (m === 2 ? H[0] : '') + `<div class="mid">${H.slice(m - 1, m === 1 ? -1 : undefined).join('')}</div>` + (m === 1 ? H[H.length - 1] : '') : ''; if (m) b.querySelector('.mid').scrollLeft = sx;  };
// 색 단추: 마지막에 쓴 글자 색이나 하이라이트. 고른 글자가 있으면 칠하고, 없으면 지금부터 쓰는 글자에 칠한다. 한 번 더 누르면 보통 글자로 돌아온다
const lastK = () => last.k === 'c' ? 'c' : 'h', paintLast = () => { const e = $('bar').style, k = lastK(); e.setProperty('--lh', k === 'h' ? `var(--h${last.h})` : 'transparent'); e.setProperty('--lc', k === 'c' ? `var(--c${last.c})` : 'var(--ink)'); };
const hiTap = () => {
  const k = lastK(), c = ctx(); if (!c || c.part !== 't') return toast('메모에는 색을 넣을 수 없습니다'); if (c.e > c.s) return style(k, last[k]);
  const x = runsOf(c.o.r.t), p = c.s ? cut(x, c.s - 1, c.s)[0]?.m : null, on = !(p && (p.h || p.c)), h = quiet; quiet = false;
  run(() => { setText(c.o, [...cut(x, 0, c.s), { t: '\u200b', m: on ? { [k]: last[k] } : {} }, ...cut(x, c.s)]); return { k: c.o.k, s: c.s + 1 }; }); quiet = h;
};
$('bar').addEventListener('mousedown', e => e.preventDefault());
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (a === 'x') { picking = false; hideFmt(); return unsel(); } if (a === 'hiA') return hiTap(); if (a === 'color') { if ($('fmt').classList.contains('open')) return hideFmt(); showFmt(null, true); $('fmt').$man = true; return; } if (a === 'hidekb') { hideFmt(); document.activeElement?.blur?.(); return bar(); } if (a === 'menu') return menu(target()); A[a](); if (a === 'del' || a === 'move') picking = false; bar(); });
// 버튼 줄 자리. 키보드가 가린 높이를 세 가지로 알아본다: 화면이 줄어듦, 보이는 화면(visualViewport), 바깥 틀에 잘린 만큼(seenB).
// 어느 것으로도 알 수 없는 화면(다른 앱 안에 끼워진 창)에서는 위쪽 머리줄 아래에 고정한다
const vv = window.visualViewport, FRAMED = self !== top; let baseLo = {}, seenB = Infinity, kbUp = false, kbSeen = false, focAt = 0, gone = 0, pin = false;
const lowY = () => Math.min(innerHeight, seenB, vv ? vv.offsetTop + vv.height : Infinity);
if (touch) {
  const w = document.createElement('i'); w.id = 'eye'; document.body.append(w); let io, t;
  const look = () => { io?.disconnect(); io = new IntersectionObserver(x => { const q = x[x.length - 1], v = q.isIntersecting ? q.intersectionRect.bottom : Infinity; if (Math.abs(v - seenB) < 1 || v === seenB) return; seenB = v; place(); clearTimeout(t); t = setTimeout(look, 180); }, { threshold: Array.from({ length: 101 }, (_, i) => i / 100) }); io.observe(w); };
  if (FRAMED) { look(); addEventListener('focusin', () => { setTimeout(look, 250); setTimeout(look, 700); }); addEventListener('resize', () => setTimeout(look, 60)); }
}
const topY = () => $('top').offsetHeight + (pin ? $('bar').offsetHeight : 0);
const place = () => {
  const b = $('bar'), o = innerWidth > innerHeight ? 'l' : 'p', lo = lowY(), c = touch && b.$m === 1 ? ctx() : null, H = document.documentElement;
  if (!c) lastLo = 0; if (!c) baseLo[o] = Math.max(kbUp ? baseLo[o] || 0 : 0, lo); const up = !!c && (baseLo[o] || 0) - lo > 120;
  if (up) { kbUp = kbSeen = true; clearTimeout(gone); gone = 0; }
  else if (kbUp && !gone) gone = setTimeout(() => { gone = 0; const c = ctx(); if ((baseLo[o] || 0) - lowY() > 120) return; kbUp = false; if (c && !$('panel').open) { hideFmt(); c.el.blur(); } place(); }, 260); // 키보드를 내리면 편집도 끝낸다
  const wait = FRAMED && !up && !kbSeen && !kbUp, early = wait && c && performance.now() - focAt < 450; b.classList.toggle('early', !!early); if (early) setTimeout(place, 460);
  pin = !!c && wait && !early; b.classList.toggle('pin', pin); H.style.setProperty('--bt', touch && wait ? '49px' : '0px');
  if (pin) { b.style.transform = ''; b.style.top = $('top').offsetHeight + 'px'; }
  else { b.style.top = ''; b.style.transform = `translateY(${-Math.max(0, Math.round(innerHeight - lo))}px)`; }
  H.style.setProperty('--sb', (wait ? Math.round(innerHeight * .44) + 64 : Math.round(innerHeight - lo) + 64) + 'px'); if (up) requestAnimationFrame(() => reveal(lowY()));
};
let lastLo = 0;
const reveal = lo => { if (Math.abs(lo - lastLo) < 2) return; lastLo = lo; const c = ctx(); if (!c || !kbUp) return; const g = getSelection(), k = g.rangeCount ? g.getRangeAt(0).getBoundingClientRect() : null, q = rowOf(c).getBoundingClientRect(), y = q.height < 160 ? q.bottom : k && k.height ? k.bottom + 8 : Math.min(q.bottom, q.top + 40), low = lo - 56, top = $('top').offsetHeight + 8; if (y > low) scrollBy(0, y - low); else if (q.height >= 160 && y - 34 < top) scrollBy(0, y - 34 - top); }; // 쓰던 줄이 가려지지 않게
// 목록이나 칩이 넘지 말아야 할 아래쪽 선
const floor = () => !touch ? innerHeight - 8 : pin ? Math.round(innerHeight * .56) : $('bar').classList.contains('show') ? $('bar').getBoundingClientRect().top - 6 : lowY() - 8;
if (vv) { vv.addEventListener('resize', place); vv.addEventListener('scroll', place); } addEventListener('resize', place);
if (touch) document.addEventListener('selectionchange', () => { const c = ctx(); $('bar').classList.toggle('hot', !!c && c.part === 't' && ['h', 'c'].some(k => cut(runsOf(c.o.r.t), c.s === c.e ? c.s - 1 : c.s, c.s === c.e ? c.s : c.s + 1)[0]?.m[k])); });

/* ---------- 입력 ---------- */
const area = document.querySelector('main');
area.addEventListener('focusin', e => { const r = e.target.closest('.row'); if (r && (tagQuiet || picking && sel)) return e.target.blur(); if (r) { focAt = performance.now(); if (touch) { place(); r.scrollIntoView({ block: 'nearest' }); } lastF = { k: r.dataset.k, part: e.target === r.$n ? 'n' : 't' }; if (sel) { sel = null; picking = false; for (const x of els.values()) x.classList.remove('on'); } bar(); } });
area.addEventListener('focusout', e => { const r = e.target.closest('.row'); if (r && r.$o) { if (e.target === r.$t && r.$o.r.t.includes('\u200b')) { const n = r.$o.r; mark(n.id, cp(n)); n.t = ser(runsOf(n.t.replace(/\u200b/g, ''))); r.$h = n.t; r.$t.innerHTML = n.t; save(); for (const x of [...els.values(), ...head.children]) if (x !== r && x.$o.r === n) paint(x, x.$o); } if (e.target === r.$t && r.$t.innerHTML !== r.$h) r.$t.innerHTML = r.$h; if (e.target === r.$n && !r.$o.r.n) r.$n.classList.add('no'); } setTimeout(() => { if (!ctx()) bar(); }, 80); });
let late = null, comp = null, plainAt = 0;
// 맨 앞에 치면 형식이 바뀌는 규칙. 되돌리기를 누르면 친 글자로 돌아간다
const LEAD = { '[]': 'todo', '[ ]': 'todo', '[x]': 'todo', '#': 'h1', '##': 'h2', '###': 'h3', '>': 'quote', '1.': 'num', '```': 'code', '-': '', '*': '' };
const WRAP = [[/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, 'b', 2], [/~~([^~\s](?:[^~]*[^~\s])?)~~$/, 's', 2], [/==([^=\s](?:[^=]*[^=\s])?)==$/, 'h', 2], [/`([^`]+)`$/, 'k', 1], [/(?:^|[\s(])\*([^*\s](?:[^*]*[^*\s])?)\*$/, 'i', 1]];
// 여는 큰따옴표를 치면 닫는 따옴표를 붙이고, 닫는 따옴표를 치면 이미 있는 것을 지나간다
const QP = { '"': '"', '“': '”' }, splice = (o, part, a, b, t, at) => run(() => { if (part === 'n') { const n = ed(o.r.id); n.n = n.n.slice(0, a) + t + n.n.slice(b); } else { const x = runsOf(o.r.t); setText(o, [...cut(x, 0, a), { t, m: cut(x, Math.max(0, a - 1), a)[0]?.m || {} }, ...cut(x, b)]); } return { k: o.k, part, s: at }; });
const quotes = (r, part, e) => {
  const q = e.data && e.data.slice(-1); if (!/^insert/.test(e.inputType) || !'"“”'.includes(q || 'x') || r.$o.r.y === 'code') return false; const c = ctx(); if (!c || c.s !== c.e) return false;
  const s = c.el.textContent, L = s.slice(0, c.s - 1), nx = s[c.s] || ''; if (s[c.s - 1] !== q) return false; const open = q === '"' ? (L.match(/"/g) || []).length % 2 === 0 : q === '“';
  if (!open) { if (nx !== q) return false; splice(r.$o, part, c.s, c.s + 1, '', c.s); return true; }
  if (/\d$/.test(L) || (nx && !/[\s.,!?;:)\]}’'」』]/.test(nx))) return false; splice(r.$o, part, c.s, c.s, QP[q], c.s); return true;
};
const rule = (o, p) => {
  const k = p.slice(0, -1).toLowerCase();
  if (p.endsWith(' ') && k in LEAD && o.k !== '@') { const y = LEAD[k]; if (!y && !o.r.y) return false; run(() => { setText(o, cut(runsOf(o.r.t), p.length)); const n = ed(o.r.id); if (y) n.y = y; else delete n.y; if (k === '[x]') n.d = 1; return { k: o.k, s: 0 }; }); return true; }
  if (o.r.y === 'code') return false;
  for (const [re, m, w] of WRAP) { const x = p.match(re); if (!x) continue; const L = x[1].length, a = p.length - L - 2 * w, runs = runsOf(o.r.t); // 뒤에 이어 치는 글자는 보통 글자가 되도록 안 보이는 칸을 두고, 편집이 끝나면 지운다
    run(() => { setText(o, [...cut(runs, 0, a), ...cut(runs, a + w, a + w + L).map(q => { const z = { ...q.m }; if (m === 'h') { delete z.c; delete z.h; z[lastK()] = last[lastK()]; } else z[m] = 1; return { t: q.t, m: z }; }), { t: '\u200b', m: {} }, ...cut(runs, p.length)]); return { k: o.k, s: a + L + 1 }; }); return true; }
  return false;
};
area.addEventListener('beforeinput', e => {
  const c = ctx(); if (!c) return; if (e.cancelable && c.o.r.y !== 'code') { const s = c.el.textContent, o = c.o; // 고른 글을 따옴표로 감싸기, 빈 짝은 한 번에 지우기
    if (e.inputType === 'insertText' && QP[e.data] && c.e > c.s) { e.preventDefault(); typed(rowOf(c), c.part); run(() => { const a = c.s, b = c.e; if (c.part === 'n') { const n = ed(o.r.id); n.n = n.n.slice(0, a) + e.data + n.n.slice(a, b) + QP[e.data] + n.n.slice(b); } else { const x = runsOf(o.r.t); setText(o, [...cut(x, 0, a), { t: e.data, m: {} }, ...cut(x, a, b), { t: QP[e.data], m: {} }, ...cut(x, b)]); } return { k: o.k, part: c.part, s: a + 1, e: b + 1 }; }); return; }
    if (e.inputType === 'deleteContentBackward' && c.s === c.e && c.s && QP[s[c.s - 1]] === s[c.s] && (s[c.s - 1] !== '"' || (s.slice(0, c.s - 1).match(/"/g) || []).length % 2 === 0)) { e.preventDefault(); typed(rowOf(c), c.part); splice(o, c.part, c.s - 1, c.s + 1, '', c.s - 1); return; } } preF = { k: c.o.k, part: c.part, s: c.s, e: c.e }; const y = e.inputType;
  if (y === 'historyUndo' || y === 'historyRedo') { e.preventDefault(); return A[y === 'historyUndo' ? 'undo' : 'redo'](); }
  if (y.startsWith('format')) return e.preventDefault();
  if (c.part === 'n') { if (y === 'insertLineBreak') { e.preventDefault(); A.note(); } return; }
  if (y === 'insertParagraph' || y === 'insertLineBreak') { if (e.cancelable) { e.preventDefault(); typed(rowOf(c), 't'); if (y === 'insertParagraph' && slashHit()) return takeSlash(); y === 'insertParagraph' ? enter(ctxOf(c)) : A.note(); } else late = y; }
  else if (y === 'deleteContentBackward' && !c.s && !c.e && e.cancelable && backspace(ctxOf(c))) e.preventDefault();
});
// ctx()의 e(선택 끝)와 행 요소를 함께 쓰기 위한 도우미
const rowOf = c => c.el.closest('.row'), ctxOf = c => ({ o: rowOf(c).$o, part: c.part, el: c.el, s: c.s, e: c.e });
area.addEventListener('input', e => {
  const r = e.target.closest('.row'); if (!r || !r.$o) return; const part = e.target === r.$n ? 'n' : 't'; typed(r, part);
  const dc = ctx(); if (/^insert/.test(e.inputType) && dc && !late) { if (dc.s === dc.e && /(^|\s)!!$/.test(dc.el.textContent.slice(0, dc.s))) return datePick(r.$o, part, dc.s - 2, dc.s); offerDate(dc); } else hideDate();
  if (part === 'n') { const c = ctx(); if (!quotes(r, part, e) && c && c.s === c.e) tagHint(r, 'n', r.$n.textContent.slice(0, c.s).replace(/\u00a0/g, ' '), e); return; }
  if (late && slashHit()) { late = null; r.$t.innerHTML = r.$h; return takeSlash(); }
  if (late) { const y = late, c = ctx(); late = null; r.$t.innerHTML = r.$h; if (c && y === 'insertParagraph') enter({ o: r.$o, part, el: r.$t, s: c.s, e: c.s }); return; }
  const c = ctx(); if (!c || c.s !== c.e) return; const p = r.$t.textContent.slice(0, c.s).replace(/\u00a0/g, ' ');
  if (quotes(r, part, e)) return; if (!tagHint(r, 't', p, e)) slash(r, p, e); if (/^insert/.test(e.inputType) && rule(r.$o, p)) return;
  if (p.endsWith('((') || p.endsWith('[[')) picker(p.endsWith('((') ? 'mirror' : 'link', { o: r.$o, trig: c.s, s: c.s });
});
area.addEventListener('paste', e => { const c = ctx(); if (!c) return; const t = e.clipboardData.getData('text/plain'); e.preventDefault(); if (c.part === 'n') { if (t.length < 5000) return document.execCommand('insertText', false, t); const s = t.replace(/\r/g, ''), o = c.o; return run(() => { const n = ed(o.r.id); n.n = n.n.slice(0, c.s) + s + n.n.slice(c.e); const at = c.s + s.length; return { k: o.k, part: 'n', s: at, e: at }; }); } const x = ctxOf(c); if (Date.now() - plainAt < 800 && x.o.k !== '@') { plainAt = 0; if (/\n/.test(t.trim())) return pasteV(t, x.o); return insertText(x, tidy(t.trim()).replace(/^[-*•]\s+(\[[ xX]\]\s)?/, ''), {}); } if (linkClip && linkClip.t === t) return insertText(x, linkClip.n, { a: '#' + linkClip.id }); paste(t, x); });
for (const y of ['mousedown', 'click']) area.addEventListener(y, e => { const b = e.target.closest('.tpb'); if (!b || e.button) return; e.preventDefault(); if (picking || sel) return; e.stopPropagation(); if (y === 'click' && Date.now() - pressAt > 400 && Date.now() - swAt > 300) useTpl(b.closest('.row').$o); }, true);
area.addEventListener('focusout', e => { const r = e.target.closest('.row'); if (r && r.$o && (r.classList.contains('tpl') || /#(template|템플릿)/i.test(r.$t.textContent))) setTimeout(() => { if (r.isConnected && !r.contains(document.activeElement)) paint(r, r.$o); }, 0); });
const copyEv = cutIt => e => { if (sel) { e.preventDefault(); e.clipboardData.setData('text/plain', setClip(targets(), false)); if (cutIt) A.del(); else toast('복사했습니다'); } else { const c = ctx(); if (!c || c.part === 'n') return; if (c.s === c.e) return; e.preventDefault(); e.clipboardData.setData('text/plain', getSelection().toString()); if (cutIt) { const x = ctxOf(c), r = runsOf(x.o.r.t); run(() => { setText(x.o, [...cut(r, 0, x.s), ...cut(r, x.e)]); return { k: x.o.k, s: x.s }; }); } } };
document.addEventListener('copy', copyEv(false));
document.addEventListener('paste', e => { if (sel) { e.preventDefault(); const o = targets().pop(); paste(e.clipboardData.getData('text/plain') + '', { o: { ...o, r: { ...o.r, t: o.r.t || 'x' } }, s: 0, e: 0 }); sel = null; render(null); } });

const edge = (el, dn) => { const s = getSelection(); if (!s.rangeCount || !el.textContent) return true; const r = s.getRangeAt(0).cloneRange(); r.collapse(!dn); let b = r.getClientRects()[0]; if (!b) { const o = off(el); return dn ? o.e >= el.textContent.length : !o.s; } const x = el.getBoundingClientRect(), h = parseFloat(getComputedStyle(el).lineHeight) * .8; return dn ? x.bottom - b.bottom < h : b.top - x.top < h; };
// 위아래 방향키: 노드의 맨 끝(맨 앞)에서 한 번 멈춘 뒤 다음 노드 맨 앞(윗노드 맨 끝)으로 간다
const see = () => { const el = document.activeElement, b = getSelection().rangeCount && getSelection().getRangeAt(0).getClientRects()[0] || el.getBoundingClientRect(), lo = topY() + 8, hi = floor() - 8; if (b.top < lo) scrollBy(0, b.top - lo); else if (b.bottom > hi) scrollBy(0, b.bottom - hi); };
const step = (c, dn) => { const all = [...area.querySelectorAll('.t,.n:not(.no)')], n = all[all.indexOf(c.el) + (dn ? 1 : -1)]; if (!n) return false; caret(n, dn ? 0 : 1e9); see(); return true; };
document.addEventListener('keydown', e => {
  if ($('pick').open || $('panel').open || $('datep').open) return;
  if ((mac ? e.metaKey : e.ctrlKey) && e.shiftKey && e.code === 'KeyV') plainAt = Date.now();
  const combo = (e.metaKey ? 'M' : '') + (e.ctrlKey ? 'K' : '') + (e.altKey ? 'O' : '') + (e.shiftKey ? 'S' : '') + '-' + e.code.replace('NumpadEnter', 'Enter'), a = KEYS[combo], composing = e.isComposing || e.keyCode === 229;
  if (slashOn() && !/^[MKO]/.test(combo)) { // 명령 목록이 떠 있을 때
    if (/^S?-Arrow(Up|Down)$/.test(combo)) { e.preventDefault(); if (!(SL.at && !composing && Date.now() - SL.at < 40)) { SL.at = composing ? Date.now() : 0; moveSlash(e.code === 'ArrowUp' ? -1 : 1); } return; }
    if (combo === '-Escape' && !composing) { e.preventDefault(); return hideSlash(true); }
    if (slashHit()) { if ((combo === '-Enter' || combo === '-Tab') && !composing) { e.preventDefault(); return takeSlash(); } if (combo === '-Tab') { e.preventDefault(); return void setTimeout(() => slashHit() && takeSlash(), 60); } } }
  if (dateNow && e.key !== 'Shift') { // 날짜를 알아본 상태에서 Tab: 형식 통일, Esc: 그대로 두기
    if (combo === '-Tab') { e.preventDefault(); clearTimeout(dTab); if (composing) dTab = setTimeout(takeDate, 60); else takeDate(); return; } if (combo === '-Escape' && !composing) { e.preventDefault(); return hideDate(); } }
  if (e.target === $('q')) { if (e.key === 'Escape' && !composing) { e.preventDefault(); A.search(); } else if ((e.key === 'Enter' || e.key === 'ArrowDown') && !composing) { e.preventDefault(); if (rows[0]) focus({ k: rows[0].k }); } else if (a && /M|K|O/.test(combo.split('-')[0]) && !['bold', 'italic', 'under', 'undo', 'redo'].includes(a)) { e.preventDefault(); A[a](); } return; }
  // 한글 조합 중에 누른 단축키는 조합이 끝난 뒤 한 번만 실행한다
  if (a && composing) { if (combo === 'S-Enter' || combo === '-Escape') return; e.preventDefault(); if (e.repeat) return; clearTimeout(comp?.t); comp = { c: combo, t: setTimeout(() => { comp = null; doKey(a); }, 60) }; return; }
  if (comp) { const same = comp.c === combo; clearTimeout(comp.t); comp = null; if (!same && !a) return; }
  if (a && combo !== 'S-Enter') { if (['open', 'shut', 'prevSib', 'nextSib'].includes(a) && !target() && !sel) return; e.preventDefault(); return doKey(a); }
  if (composing) return; const c = ctx();
  if (sel) {
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); return A.del(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const d = e.key === 'ArrowUp' ? -1 : 1, i = rows.findIndex(o => o.k === anc[1]), n = rows[i + d]; if (e.shiftKey) { if (n) setSel(anc[0], n.k); } else unsel({ k: (n || rows[i]).k }); return; }
    if (e.key === 'Enter') { e.preventDefault(); return unsel({ k: anc[1] }); } return;
  }
  if (!c) return;
  if ((mac ? e.metaKey : e.ctrlKey) && e.code === 'KeyA' && c.part === 't' && c.e - c.s >= c.el.textContent.length) { e.preventDefault(); return A.selAll(); }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const dn = e.key === 'ArrowDown'; if (edge(c.el, dn)) { if (e.shiftKey) { if (c.o.k === '@') return; e.preventDefault(); return setSel(c.o.k, c.o.k); } const L = c.el.textContent.length; if (dn ? c.e < L : c.s > 0) { e.preventDefault(); caret(c.el, dn ? L : 0); see(); } else if (step(c, dn)) e.preventDefault(); } }
  else if (e.key === 'ArrowLeft' && !e.shiftKey && !c.s && !c.e) { const all = [...area.querySelectorAll('.t,.n:not(.no)')], n = all[all.indexOf(c.el) - 1]; if (n) { e.preventDefault(); caret(n, 1e9); } }
  else if (e.key === 'ArrowRight' && !e.shiftKey && c.s === c.e && c.s >= c.el.textContent.length) { const all = [...area.querySelectorAll('.t,.n:not(.no)')], n = all[all.indexOf(c.el) + 1]; if (n) { e.preventDefault(); caret(n, 0); } }
  else if (e.key === 'Backspace' && !c.s && c.s === c.e) { if (backspace(ctxOf(c))) e.preventDefault(); }
});
const doKey = a => { const c = ctx(); if (c) typed(rowOf(c), c.part); A[a](); };

/* ---------- 폰: 노드를 옆으로 밀기 ---------- */
// 오른쪽: 완료, 왼쪽: 삭제·연결 끊기·메뉴 (워크플로위와 같음)
let SW = null, swAt = 0; const swBox = document.createElement('div'); swBox.id = 'sw'; area.append(swBox);
const SWW = 210, ic = a => `<svg viewBox="0 0 24 24"><path d="${I[a]}"/></svg>`;
function shutSw(anim) { const w = SW; SW = null; if (!w) return; if (w.open && anim) swAt = Date.now(); w.e.style.transition = anim ? 'transform .16s' : ''; w.e.style.transform = ''; const done = () => { if (!SW || SW.e !== w.e) { w.e.classList.remove('sw'); w.e.style.transition = ''; } if (!SW) swBox.className = ''; }; anim ? setTimeout(done, 170) : done(); }
const swMove = dx => {
  const act = dx < 0, x = act ? Math.sign(dx) * Math.min(Math.abs(dx), SWW + (Math.abs(dx) - SWW > 0 ? (Math.abs(dx) - SWW) * .2 : 0)) : dx, kind = act ? 'acts' : 'fin'; SW.act = act; SW.x = x; SW.e.style.transform = `translateX(${x}px)`;
  const full = !act && Math.abs(dx) > SW.lim; swBox.className = `on ${kind} ${x > 0 ? 'lf' : 'rt'}${full ? ' full' : ''}`;
  if (SW.kind !== kind) { SW.kind = kind; swBox.innerHTML = act ? [['del', '삭제'], ['clean', '연결 끊기'], ['menu', '메뉴']].map(([a, n]) => `<button data-s="${a}">${ic(a)}<small>${n}</small></button>`).join('') : `<span>${ic('done')}<small>${SW.o.r.d ? '완료 취소' : '완료'}</small></span>`; }
};
if (touch) {
  area.addEventListener('pointerdown', e => {
    if (SW) { const inBox = !!e.target.closest('#sw'), open = SW.open && (inBox || e.target.closest('.row') === SW.e); if (!open) shutSw(true); else { SW.x0 = e.clientX; SW.y0 = e.clientY; SW.base = SW.x; SW.go = false; SW.held = true; SW.inBox = inBox; return; } }
    const r = e.target.closest('#list .row'); if (!r || SW || picking || sel || e.pointerType === 'mouse' || !e.isPrimary || e.target.closest('.dot,.tog,.chk') || !getSelection().isCollapsed) return;
    const w = { e: r, o: r.$o, x0: e.clientX, y0: e.clientY, base: 0, go: false, held: true, x: 0, lim: Math.min(110, r.offsetWidth * .3) }; pend = w;
  });
  addEventListener('pointermove', e => {
    const w = SW && SW.held ? SW : pend; if (!w || !w.held) return; const dx = e.clientX - w.x0, dy = e.clientY - w.y0;
    if (!w.go) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { pend = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.4 || picking) return; w.go = true; pend = null; noPress(); hideFmt(); if (SW !== w) { SW = w; w.e.classList.add('sw'); w.e.style.transition = ''; const rb = w.e.getBoundingClientRect(); swBox.style.top = rb.top - area.getBoundingClientRect().top + 'px'; swBox.style.height = rb.height + 'px'; } }
    swMove(w.base + dx);
  });
  addEventListener('pointerup', e => {
    pend = null; const w = SW; if (!w || !w.held) return; w.held = false; if (!w.go) { if (!w.inBox) return shutSw(true); const b = e.target.closest?.('button'); return setTimeout(() => { if (SW === w) swDo(b); }, 90); } // 누름이 무시돼도 실행
    if (w.act) { if (Math.abs(w.x) > 60 && !(w.open && Math.abs(w.x) < SWW - 30)) { w.open = true; w.e.style.transition = 'transform .16s'; swMove(-SWW); } else shutSw(true); }
    else if (Math.abs(w.x) > w.lim && !w.open) { const o = w.o; try { navigator.vibrate?.(10); } catch { } run(() => { const n = ed(o.r.id); if (n.d) delete n.d; else n.d = 1; return null; }); toast(o.r.d ? '완료했습니다' : '완료를 취소했습니다'); } else shutSw(true);
  });
  addEventListener('pointercancel', () => { pend = null; if (SW && SW.held) shutSw(true); });
  addEventListener('scroll', () => { if (SW && SW.open) shutSw(); }, { passive: true });
}
let pend = null;
const swDo = b => {
  const w = SW; if (!b || !w || !w.open) return; const o = w.o, a = b.dataset.s; shutSw();
  if (a === 'del') { document.activeElement?.blur?.(); lastF = null; delNodes([o.raw.id], () => null, true); }
  else if (a === 'clean') cutLinks(o);
  else { document.activeElement?.blur?.(); menu(o); }
};
swBox.addEventListener('click', e => { e.stopPropagation(); swDo(e.target.closest('button')); });

/* ---------- 누르기, 끌기 ---------- */
let down = null, tapLink = null;
area.addEventListener('click', e => {
  if (e.target.closest('#add')) { return run(() => { const n = put(mk(zoom)); give(n.id, zoom, -1); keep.add(n.id); return { k: '/' + n.id, s: 0 }; }); }
  if (e.target.closest('[data-back]')) { const b = back; q = b.q; nextF = 'q'; location.hash = '#' + (b.id === 'root' || !N[b.id] ? 'home' : b.id); return; }
  if (e.target.closest('[data-all]')) { nextF = 'q'; location.hash = '#home'; return; } if (e.target.closest('[data-clear]')) return endFind();
  const r = e.target.closest('.row'); if (!r) return; const o = r.$o;
  if (e.target.closest('.dots')) return menu(o);
  if (e.target.closest('.tog')) { return fold([o], null, o.open ? 1 : 0); }
  if (e.target.closest('.chk')) { lastF = { k: o.k }; const s = sel; sel = null; act([o], null, () => { const n = ed(o.r.id); if (n.d) delete n.d; else n.d = 1; return ctx() ? undefined : null; }); return; }
  if (picking || Date.now() - Math.max(pressAt, swAt + 300) < 600) return;
  if (e.target.closest('.dot') && o.k !== '@') { if (Date.now() - dragEnd < 300) return; return go(o.r.id); }
  const dh = e.target.closest('.b') && getSelection().isCollapsed && dateHit(r, e.clientX, e.clientY); if (dh) return datePick(o, dh.part, dh.i, dh.i + 10, dh.d); hideDate(); if (e.target.closest('.b') && getSelection().isCollapsed && !sel && !picking) peekVerse(r, e.clientX, e.clientY);
  const l = e.target.closest('a'); if (l && r.contains(l)) { e.preventDefault(); if (l.dataset.n) return N[l.dataset.n] ? go(l.dataset.n) : toast('링크한 항목이 지워졌습니다'); return ext(l.getAttribute('href')); }
  const c = ctx(); if (c && c.s === c.e) { const s = c.el.textContent; for (const m of s.matchAll(TAG)) if (c.s > m.index && c.s < m.index + m[0].length) { $('q').value = m[0]; document.body.classList.add('finding'); return search(m[0]); } for (const m of s.matchAll(URLR)) if (c.s > m.index && c.s < m.index + m[0].length) return ext(m[0]); }
});
const ext = u => { if (!/^https?:/.test(u)) return; const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
area.addEventListener('contextmenu', e => { const w = !touch && e.target.closest('.row'), g = w && e.target.closest('.b') && tagAt(w, e.clientX, e.clientY); if (g) { e.preventDefault(); return showTag(g); } const d = e.target.closest('.dot'); if (d) { e.preventDefault(); if (!touch) menu(d.closest('.row').$o); } });
let D = null, dragEnd = 0, press = null, pressAt = 0;
const noPress = () => { if (press) clearTimeout(press.t); press = null; };
area.addEventListener('contextmenu', e => { if (picking || Date.now() - pressAt < 1000) e.preventDefault(); });
area.addEventListener('pointerdown', e => {
  const r = e.target.closest('.row'); if (!r || e.button) return; const o = r.$o;
  if (picking && o.k !== '@' && !e.target.closest('.tog')) { e.preventDefault(); const tx0 = e.clientY; const up = ev => { removeEventListener('pointerup', up); if (Math.abs(ev.clientY - tx0) > 8 || Date.now() - dragEnd < 60) return; if (!sel) return setSel(o.k, o.k); if (sel.has(o.k)) { sel.delete(o.k); for (const x of rows) if (x.k.startsWith(o.k + '/')) sel.delete(x.k); if (!sel.size) { sel = null; picking = false; } } else { sel.add(o.k); for (const x of rows) if (x.k.startsWith(o.k + '/')) sel.add(x.k); anc = [o.k, o.k]; } for (const x of els.values()) x.classList.toggle('on', !!sel && sel.has(x.dataset.k)); bar(); }; addEventListener('pointerup', up); const dt = e.target.closest('.dot'); if (dt && sel) D = { o, x: e.clientX, y: e.clientY, t: 0, on: false, id: e.pointerId, el: dt, pick: true }; return; }
  const tg = e.target.closest('.b') && tagAt(r, e.clientX, e.clientY);
  if (tg) { noPress(); press = { x: e.clientX, y: e.clientY, t: setTimeout(() => { press = null; pend = null; down = null; pressAt = Date.now(); tagHeld = true; tagQuiet = touch && !r.contains(document.activeElement); document.body.classList.add('tagging'); showTag(tg); try { navigator.vibrate?.(15); } catch { } }, 380) }; }
  else if (e.pointerType !== 'mouse' && o.k !== '@' && e.target.closest('.b') && !r.contains(document.activeElement)) { noPress(); press = { x: e.clientX, y: e.clientY, t: setTimeout(() => { press = null; pressAt = Date.now(); pend = null; picking = true; document.body.classList.add('picking'); setSel(o.k, o.k); try { navigator.vibrate?.(15); } catch { } }, 380) }; }
  if (e.target.closest('.dots')) return; if (e.target.closest('.dot') && o.k !== '@') { D = { o, x: e.clientX, y: e.clientY, t: Date.now(), on: false, id: e.pointerId, el: e.target.closest('.dot') }; if (e.pointerType === 'mouse') e.preventDefault(); return; }
  if (e.pointerType === 'mouse' && e.target.closest('.b') && o.k !== '@') { if (e.shiftKey && lastF && lastF.k !== '@' && lastF.k !== o.k && els.has(lastF.k)) { e.preventDefault(); return setSel(lastF.k, o.k); } down = { k: o.k, m: false }; }
});
area.addEventListener('mousedown', e => { const dr = touch && e.target.closest('.row'); if (dr && e.target.closest('.b') && dateHit(dr, e.clientX, e.clientY)) return e.preventDefault(); if (picking || tagQuiet || Date.now() - swAt < 300 || e.target.closest('.dot,.tog,.chk,.dots')) e.preventDefault(); });
addEventListener('pointermove', e => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) noPress();
  if (down && e.buttons & 1) { const r = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#list .row'); if (r && (r.dataset.k !== down.k || down.m)) { down.m = true; e.preventDefault(); setSel(down.k, r.dataset.k); } return; }
  if (!D) return; if (!D.on) { if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return; if (e.pointerType !== 'mouse' && Date.now() - D.t < 220) { D = null; return; } D.on = true; try { D.el.setPointerCapture(D.id); } catch { } if (D.pick && !sel.has(D.o.k)) { for (const x of rows) if (x.k === D.o.k || x.k.startsWith(D.o.k + '/')) { sel.add(x.k); els.get(x.k)?.classList.add('on'); } bar(); } if (!sel || !sel.has(D.o.k)) sel = null; D.os = sel ? targets() : [D.o]; $('drop').dataset.n = D.os.length > 1 ? D.os.length + '개 옮기기' : ''; document.body.style.userSelect = 'none'; }
  const bad = o => D.os.some(x => o.k === x.k || o.k.startsWith(x.k + '/')), vis = rows.slice(0, limit); let i = vis.findIndex(o => { const b = els.get(o.k).getBoundingClientRect(); return e.clientY < b.top + b.height / 2; }); if (i < 0) i = vis.length;
  let p = i - 1; while (p >= 0 && bad(vis[p])) p--; let n = i; while (n < vis.length && bad(vis[n])) n++;
  const W = touch ? 20 : 32, L = list.getBoundingClientRect().left + (touch ? 14 : 36), P0 = vis[p], lo = vis[n] ? vis[n].d : 0, hi = P0 ? P0.d + 1 : 0, d = Math.max(Math.min(lo, hi), Math.min(hi, Math.round((e.clientX - L) / W)));
  let a = p; while (a >= 0 && vis[a].d > d) a--; const par = d ? vis.slice(0, p + 1).findLast(o => o.d === d - 1) : null, aft = a >= 0 && vis[a].d === d ? vis[a] : null; D.to = { par, aft };
  const el = P0 ? els.get(P0.k).getBoundingClientRect().bottom : list.getBoundingClientRect().top, s = $('drop').style; s.display = 'block'; s.top = el + scrollY - 1 + 'px'; s.left = L + d * W - 6 + 'px'; s.width = Math.max(60, list.getBoundingClientRect().right - L - d * W) + 'px';
  if (e.clientY < 110) scrollBy(0, -12); else if (e.clientY > innerHeight - 60) scrollBy(0, 12);
});
const tagUp = () => { if (tagHeld) { tagHeld = false; pressAt = Date.now(); setTimeout(() => { tagQuiet = false; document.body.classList.remove('tagging'); }, 300); } };
addEventListener('pointerup', () => { noPress(); tagUp(); if (down) { const m = down.m; down = null; if (m) return; document.dispatchEvent(new Event('selectionchange')); } if (D && D.on) { dragEnd = Date.now(); const { par, aft } = D.to, os = D.os, pid = par ? par.r.id : zoom; $('drop').style.display = 'none'; document.body.style.userSelect = ''; D = null; if (os.some(o => above(o.raw.id, pid))) return toast('자기 자신 아래로는 옮길 수 없습니다'); const was = picking; picking = false; sel = null; run(() => { if (par && par.raw.x) delete ed(par.raw.id).x; let k; for (const o of os) take(o.raw.id); let i = aft ? N[pid].c.indexOf(aft.raw.id) + 1 : 0; for (const o of os) { give(o.raw.id, pid, i++); k = (par ? par.k : '') + '/' + o.raw.id; keep.add(o.raw.id); } return touch ? null : { k }; }); if (was) { bar(); if (os.length > 1) toast(`${os.length}개를 옮겼습니다. 되돌리기로 취소할 수 있습니다.`, 3500); } } D = null; });
addEventListener('pointercancel', () => { noPress(); tagUp(); D = null; down = null; $('drop').style.display = 'none'; });
document.addEventListener('pointerdown', e => { if (sel && !picking && !e.target.closest('.bar,.row,#fmt,dialog,header')) unsel(); if (!e.target.closest('#fmt,.bar,dialog')) { $('fmt').$o = null; hideFmt(); } });
area.addEventListener('pointerdown', e => { if (sel && !picking && !e.shiftKey && !e.target.closest('.dot,.dots,.tog')) { sel = null; for (const x of els.values()) x.classList.remove('on'); bar(); } }, true);

$('q').addEventListener('input', e => search(e.target.value));
$('menuB').onclick = A.sidebar; $('shade').onclick = A.sidebar; $('starB').onclick = A.star; $('moreB').onclick = () => menu(null); $('sb').onclick = () => document.body.classList.contains('finding') ? endFind() : A.search();
$('side').addEventListener('click', e => { if (e.target.closest('a') && innerWidth < 1000) document.body.classList.remove('side'); });
try { document.execCommand('defaultParagraphSeparator', false, 'div'); } catch { }
boot().then(() => { loadBX().catch(() => { BX = null; }); buildKeys(); for (const i in N) if (linksIn(N[i].t).some(x => !N[x])) { mark(i, cp(N[i])); N[i].t = unlink(i, x => !N[x]); save(); } // 끊긴 채 남은 링크 정리
  if (N[location.hash.slice(1)]) zoom = real(location.hash.slice(1)).id; render(null); place(); if (DV && idb) DV.start(); setTimeout(() => (window.requestIdleCallback || setTimeout)(() => BX || VI || verseIndex()), 2500); });
if ($('syB')) $('syB').onclick = () => drivePanel();
window.outlinerToast = toast; window.__o = { get rev() { return rev; }, get dirty() { return dirty.size; }, get N() { return N; }, get rows() { return rows; }, out: () => N.root.c.map(i => outText(i)).join('') };
}
