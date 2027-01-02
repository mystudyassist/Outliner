// 구글 드라이브 동기화. 서버 없이, 이 앱이 드라이브에 만든 파일만 읽고 쓴다(drive.file 권한).
// 드라이브에는 '처음 상태(s) + 번호가 이어지는 바뀐 점(c)'을 쌓는다. 한 번 올린 파일은 고치지 않으므로 기기끼리 덮어쓰지 않는다.
// 같은 번호를 두 기기가 함께 올리면 먼저 만들어진 쪽만 인정하고, 나머지는 그 위에 다시 합쳐 올린다.
const Drive = (() => {
  const CLIENT = '283057410947-91l59o28a02h4pqabmps8jior6o3md3h.apps.googleusercontent.com', SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com/drive/v3/', UP = 'https://www.googleapis.com/upload/drive/v3/files', KEY = 'my-outliner-v1', LS = 'my-outliner-drive', FOLDER = 'My Outliner';
  const HOME = location.origin + location.pathname.replace(/index\.html$/, ''), J = JSON.stringify, sleep = t => new Promise(r => setTimeout(r, t)), rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('');
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(LS + ':' + k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(LS + ':' + k) : localStorage.setItem(LS + ':' + k, J(v)); } catch { } } };

  /* ---------- 로그인 ---------- */
  // 구글에서 돌아온 주소면 먼저 처리한다. 보이지 않는 틀 안이면 결과만 바깥에 넘기고 멈춘다
  const back = /[#&](access_token|error)=/.test(location.hash) && /[#&]state=/.test(location.hash) ? new URLSearchParams(location.hash.slice(1)) : null; let note = '';
  if (self !== top) { if (back) parent.postMessage({ outliner: 1, h: location.hash }, location.origin); window.stop(); document.documentElement.replaceChildren(); return null; }
  const take = p => { const w = ls.get('wait'); if (!w || p.get('state') !== w.s || Date.now() - w.t > 6e5) return 'state'; ls.set('wait', null); if (p.get('error')) return p.get('error'); if (!(p.get('scope') || '').split(' ').includes(SCOPE)) return 'scope'; ls.set('tok', { v: p.get('access_token'), x: Date.now() + (+p.get('expires_in') || 3600) * 1000 - 12e4 }); return ''; };
  if (back) { const w = ls.get('wait'); note = take(back); if (!note) ls.set('on', ls.get('on') || { t: Date.now() }); history.replaceState(null, '', HOME + (w?.h || '')); }
  const authURL = (prompt, h) => { const s = rid(), on = ls.get('on'); ls.set('wait', { s, t: Date.now(), h }); const q = new URLSearchParams({ client_id: CLIENT, redirect_uri: HOME, response_type: 'token', scope: SCOPE, state: s }); if (prompt) q.set('prompt', prompt); if (on?.mail) q.set('login_hint', on.mail); return 'https://accounts.google.com/o/oauth2/v2/auth?' + q; };
  const leaveFor = async prompt => { await app()?.flush(); location.href = authURL(prompt, location.hash); };
  const token = () => { const t = ls.get('tok'); return t && t.x > Date.now() ? t.v : null; };
  let renewing = null; const renew = () => renewing ||= new Promise(ok => {
    const f = document.createElement('iframe'); f.hidden = true; f.title = '구글 로그인 확인'; const end = r => { clearTimeout(t); removeEventListener('message', on); f.remove(); renewing = null; ok(r); };
    const on = e => { if (e.origin === location.origin && e.source === f.contentWindow && e.data?.outliner) end(!take(new URLSearchParams(e.data.h.slice(1)))); }, t = setTimeout(() => end(false), 9000); addEventListener('message', on); f.src = authURL('none', ''); document.body.append(f);
  });

  /* ---------- 드라이브 ---------- */
  class Stop extends Error { constructor(k, m) { super(m || k); this.k = k; } }
  const call = async (url, o = {}, n = 0) => {
    let t = token(); if (!t) { if (!navigator.onLine) throw new Stop('off'); if (!await renew()) throw new Stop('auth'); t = token(); }
    let r; try { r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + t } }); } catch { throw new Stop('off'); }
    if (r.ok) return r; if (r.status === 401 && !n) { ls.set('tok', null); return call(url, o, 1); } let e = ''; try { e = (await r.json()).error; e = e.errors?.[0]?.reason || e.status || ''; } catch { }
    if (r.status === 401) throw new Stop('auth'); if (r.status === 404) throw new Stop('gone'); if (/storageQuota/.test(e)) throw new Stop('full'); if (n < 5 && (r.status === 429 || r.status >= 500 || /[rR]ateLimit/.test(e))) { await sleep(700 * 2 ** n + Math.random() * 500); return call(url, o, n + 1); }
    throw new Stop('err', `${r.status} ${e}`);
  };
  const FLD = 'id,name,createdTime,size,trashed,appProperties';
  const list = async q => { const o = []; let p = ''; do { const r = await (await call(API + 'files?' + new URLSearchParams({ q: q + ' and trashed=false', fields: `nextPageToken,files(${FLD})`, orderBy: 'createdTime', pageSize: 1000, spaces: 'drive', ...(p && { pageToken: p }) }))).json(); o.push(...r.files); p = r.nextPageToken; } while (p); return o; };
  const pipe = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
  const zip = x => pipe(typeof x === 'string' ? x : J(x), new CompressionStream('gzip')), unzip = async a => { a = new Uint8Array(a); return new TextDecoder().decode(a[0] === 31 && a[1] === 139 ? await pipe(a, new DecompressionStream('gzip')) : a); };
  const read = async id => JSON.parse(await unzip(await (await call(`${API}files/${id}?alt=media`)).arrayBuffer()));
  const create = async (name, props, data, type) => {
    const meta = { name, parents: [st.folder], mimeType: type, appProperties: { app: 'my-outliner', ...props } }; let r;
    if (data.length > 4e6) { r = await call(`${UP}?uploadType=resumable&fields=${FLD}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type }, body: J(meta) }); const to = r.headers.get('Location'); if (!to) throw new Stop('err', 'upload'); r = await call(to, { method: 'PUT', body: data }); }
    else { const b = 'x' + rid(); r = await call(`${UP}?uploadType=multipart&fields=${FLD}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${J(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`, data, `\r\n--${b}--`]) }); }
    const f = await r.json(); if (f.size != null && +f.size !== data.length) { await trash(f.id); throw new Stop('err', 'size'); } return f;
  };
  const trash = id => call(`${API}files/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }).catch(() => 0);

  /* ---------- 마지막으로 드라이브와 맞춘 모습(base) ---------- */
  let db = null, st = null; const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); });
  const open = async () => { if (db) return; const r = indexedDB.open('my-outliner-drive', 1); r.onupgradeneeded = () => { r.result.createObjectStore('base', { keyPath: 'id' }); r.result.createObjectStore('st'); }; db = await rq(r); db.onversionchange = () => { db.close(); db = null; }; };
  const loadSt = async () => { st = await rq(db.transaction('st').objectStore('st').get('s')) || null; };
  const keepSt = (ch, all) => { const t = db.transaction(['base', 'st'], 'readwrite'), b = t.objectStore('base'); if (all) b.clear(); if (ch) for (const [i, n] of ch) n ? b.put({ id: i, n }) : b.delete(i); t.objectStore('st').put(st, 's'); return done(t); };
  const base = async ids => { const s = db.transaction('base').objectStore('base'), v = await Promise.all(ids.map(i => rq(s.get(i)))); return new Map(ids.map((i, k) => [i, v[k]?.n || null])); };
  const baseAll = async () => new Map((await rq(db.transaction('base').objectStore('base').getAll())).map(x => [x.id, x.n]));

  // 모양을 고르게 하고 지문을 만든다. 기기마다 같은 내용인지 지문으로 확인한다
  const norm = n => { if (!n) return null; const o = {}; for (const k of Object.keys(n).sort()) if (n[k] !== undefined && n[k] !== 0 && n[k] !== false) o[k] = n[k]; return o; }, same = (a, b) => J(norm(a)) === J(norm(b));
  const h53 = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return [a >>> 0, b >>> 0]; };
  const mix = (h, i, n) => { if (!n) return h; const x = h53(i + J(norm(n))); return [(h[0] ^ x[0]) >>> 0, (h[1] ^ x[1]) >>> 0]; }, hashAll = m => { let h = [0, 0]; for (const [i, n] of m) h = mix(h, i, n); return h; };
  // 즐겨찾기, 태그 색, 단축키도 노드처럼 다룬다
  const META = '$meta', KEYS = { star: [], tagC: {}, keymap: { m: {}, w: {} } }, metaNode = m => { const o = { id: META }; for (const k in KEYS) o[k] = m[k] ?? KEYS[k]; return o; };
  const m3 = (b, a, o) => { const r = { id: META }; for (const k in KEYS) r[k] = J(a?.[k]) === J(b?.[k]) ? o?.[k] ?? KEYS[k] : a[k]; return r; };

  /* ---------- 한 번 맞추기 ---------- */
  const app = () => window.__app, plain = h => h.replace(/<[^>]*>/g, ''), pad = n => String(n).padStart(9, '0'), day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const T = window.__driveFast ? 30 : 1500, chan = (() => { try { return new BroadcastChannel(KEY); } catch { return null; } })();
  let L = null; // 이번 차례에 본 이 기기의 바뀐 노드
  const local = async () => {
    const r = await Store.since(st.lrev), ids = new Set(st.pend); L = new Map(); const meta = r?.meta || await Store.meta();
    if (r) { for (const n of r.nodes) { L.set(n.id, n); ids.add(n.id); } for (const i of r.gone) { L.set(i, null); ids.add(i); } }
    let B; if (r?.all) { B = await baseAll(); for (const i of B.keys()) if (i !== META && !L.has(i)) { L.set(i, null); ids.add(i); } } const miss = [...ids].filter(i => i !== META && !L.has(i)); if (miss.length) for (const [i, n] of await Store.get(miss)) L.set(i, n);
    L.set(META, metaNode(meta)); ids.add(META); B ||= await base([...ids]); st.pend = [...ids].filter(i => !same(L.get(i), B.get(i) || null)); if (r) st.lrev = r.rev; const pd = new Set(st.pend); for (const i of [...L.keys()]) if (!pd.has(i) && L.size < 3000) L.delete(i); await keepSt(); return meta;
  };
  // 새로 올라온 것 가운데 번호가 이어지는 것만 차례로 고른다
  const chain = fs => { const out = []; let n = st.n, id = st.cid; for (;;) { const c = fs.filter(f => f.appProperties?.k === 'c' && +f.appProperties.n === n + 1 && f.appProperties.prev === id).sort((a, b) => a.createdTime < b.createdTime ? -1 : a.createdTime > b.createdTime ? 1 : a.id < b.id ? -1 : 1)[0]; if (!c) return out; out.push(c); n++; id = c.id; } };
  const inFolder = more => list(`'${st.folder}' in parents${more || ''}`), recent = () => inFolder(` and createdTime > '${new Date(Date.parse(st.at) - 6e5).toISOString().slice(0, 19)}'`);
  const pool = async (a, f) => { const o = []; for (let i = 0; i < a.length; i += 6) o.push(...await Promise.all(a.slice(i, i + 6).map(f))); return o; };
  const fresh = async () => { // 새 바뀐 점. 없으면 null
    let fs = await recent(); const top = Math.max(0, ...fs.map(f => +f.appProperties?.n || 0)); let c = chain(fs);
    if (c.length) { await sleep(T); fs = await recent(); c = chain(fs); } else if (top > st.n + 1 || (top > st.n && !fs.some(f => f.appProperties?.prev === st.cid))) { await sleep(T); fs = await inFolder(); c = chain(fs); if (!c.length && Math.max(0, ...fs.map(f => +f.appProperties?.n || 0)) > st.n) return whole(fs); }
    if (!c.length) return null; const R = new Map(), got = await pool(c, f => read(f.id)); for (const x of got) for (const i in x.ch) R.set(i, x.ch[i] || null);
    const B = await base([...R.keys()]); let h = st.h; for (const [i, n] of R) h = mix(mix(h, i, B.get(i)), i, n); const z = c[c.length - 1]; if (J(h) !== J(got[got.length - 1].h)) return whole();
    return { R, B, h, n: +z.appProperties.n, cid: z.id, at: z.createdTime };
  };
  // 드라이브의 전체 모습을 처음부터 다시 만든다
  const remote = async fs => {
    fs ||= await inFolder(); const s = fs.filter(f => f.appProperties?.k === 's').sort((a, b) => b.appProperties.n - a.appProperties.n || (a.createdTime < b.createdTime ? -1 : 1)); if (!s.length) return null; const gen = s.filter(f => f.appProperties.n === '0')[0];
    for (const f of s) { if (f.appProperties.n === '0' && f !== gen) continue; let x; try { x = await read(f.id); } catch (e) { if (e.k && e.k !== 'gone') throw e; continue; } if (!x.N?.root) continue;
      const M = new Map(Object.entries(x.N)); M.set(META, metaNode(x.meta || {})); if (J(hashAll(M)) !== J(x.h)) continue; const save = [st.n, st.cid]; st.n = x.n; st.cid = x.cid; const c = chain(fs); [st.n, st.cid] = save; const got = await pool(c, g => read(g.id)); let ok = true;
      for (const g of got) for (const i in g.ch) g.ch[i] ? M.set(i, g.ch[i]) : M.delete(i); const h = hashAll(M); if (got.length && J(h) !== J(got[got.length - 1].h)) ok = false; if (!ok) continue; const z = c[c.length - 1]; return { M, h, n: z ? +z.appProperties.n : x.n, cid: z ? z.id : x.cid, at: (z || f).createdTime }; }
    throw new Stop('err', '드라이브의 노트 파일을 읽을 수 없습니다');
  };
  const whole = async fs => { const r = await remote(fs); if (!r) throw new Stop('gone'); const B = await baseAll(), R = new Map(); for (const [i, n] of r.M) if (!same(n, B.get(i))) R.set(i, n); for (const i of B.keys()) if (!r.M.has(i)) R.set(i, null); return { ...r, R, B }; };
  const clash = (b, a, o, k) => a[k] !== b?.[k] && o[k] !== b?.[k] && a[k] !== o[k] && !!b;
  // 드라이브에서 온 것을 이 기기 노트에 합친다. 그 사이 이 기기 노트가 또 바뀌었으면 false
  const merge = async (r, meta) => {
    const P = new Set(st.pend), puts = [], dels = [], extra = [], pend = new Set(st.pend); let m = null, fix = 0;
    for (const [i, o] of r.R) {
      const b = r.B.get(i) || null; if (i === META) { const v = P.has(i) ? m3(b, L.get(i), o) : o || metaNode({}); if (!same(v, L.get(i) || metaNode(meta))) m = v; same(v, o) ? pend.delete(i) : pend.add(i); L.set(i, v); continue; }
      if (!P.has(i)) { o ? puts.push(o) : i !== 'root' && dels.push(i); continue; }
      const a = L.get(i); let v; const own = (x, y) => x && (!y || x.t !== y.t || x.n !== y.n);
      if (!a && !o) v = null; else if (!a) v = own(o, b) ? o : null; else if (!o) v = own(a, b) ? a : null;
      else { v = merge3(b, a, o); for (const k of ['t', 'n']) if (clash(b, a, o, k)) { const x = plain(a[k]), y = plain(o[k]); if (x.startsWith(y)) v[k] = a[k]; else if (y.startsWith(x)) v[k] = o[k]; else extra.push([v, k, o]); } }
      if (v) puts.push(v); else if (a) dels.push(i); same(v, o) ? pend.delete(i) : pend.add(i); L.set(i, v);
    }
    for (const [v, k, o] of extra) { // 두 기기에서 같은 글을 다르게 고쳤으면 둘 다 남긴다
      const id = 'n' + rid(), c = { id, p: v.id === 'root' ? 'root' : v.p, t: '<span class="h1">다른 기기에서 고친 글</span> ' + (k === 't' ? o.t : o.n.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]))), n: '', c: [] }; if (o.y && k === 't') c.y = o.y;
      let q = puts.find(x => x.id === c.p) || (L.get(c.p) ? { ...L.get(c.p) } : null); if (!q || dels.includes(c.p)) q = dels.includes(c.p) ? null : (await Store.get([c.p])).get(c.p); if (!q) { c.p = 'root'; q = puts.find(x => x.id === 'root') || L.get('root') || (await Store.get(['root'])).get('root'); } q = { ...q, c: [...q.c] }; const at = q.c.indexOf(v.id); q.c.splice(at < 0 ? q.c.length : at + 1, 0, id); const z = puts.findIndex(x => x.id === q.id); z < 0 ? puts.push(q) : puts[z] = q; puts.push(c); L.set(q.id, q); L.set(id, c); pend.add(q.id); pend.add(id); fix++;
    }
    if (puts.length || dels.length || m) { const w = { ...meta }; if (m) for (const k in KEYS) w[k] = m[k]; const got = await Store.write(st.lrev, puts, dels, w); if (got === null) return false; st.lrev = got; chan?.postMessage(got); }
    Object.assign(st, { h: r.h, n: r.n, cid: r.cid, at: r.at, pend: [...pend] }); await keepSt(r.R); if (fix) app()?.toast(`두 기기에서 다르게 고친 글이 ${fix}곳 있어 둘 다 남겼습니다. "다른 기기에서 고친 글"로 찾을 수 있습니다.`, 7000); return true;
  };
  const push = async () => {
    const ch = {}; let del = 0; for (const i of st.pend) { const n = L.get(i); ch[i] = norm(n) || 0; if (!n) del++; } if (del - (ls.get('okdel') || 0) >= 100) { ask = { del }; throw new Stop('ask'); }
    const B = await base(st.pend); let h = st.h; for (const i in ch) h = mix(mix(h, i, B.get(i)), i, ch[i] || null); const n = st.n + 1, f = await create(`c${pad(n)}-${st.dev}.json.gz`, { k: 'c', n: String(n), prev: st.cid, dev: st.dev }, await zip({ v: 1, n, prev: st.cid, dev: st.dev, at: new Date().toISOString(), del, h, ch }), 'application/gzip');
    await sleep(T); const c = chain(await recent())[0]; if (c && c.id !== f.id) { await trash(f.id); return false; }
    Object.assign(st, { h, n, cid: f.id, at: f.createdTime, pend: [], since: (st.since || 0) + 1 }); await keepSt(new Map(Object.entries(ch).map(([i, x]) => [i, x || null]))); ls.set('okdel', null); return true;
  };
  /* ---------- 날짜별 백업과 정리 ---------- */
  const snap = async () => { const M = await baseAll(), meta = M.get(META) || {}, N = {}; for (const [i, n] of M) if (i !== META) N[i] = n; const { id, ...mt } = meta; return create(`s${pad(st.n)} ${day()}.json.gz`, { k: 's', n: String(st.n), cid: st.cid, d: day() }, await zip({ app: 'my-outliner', v: 1, at: day(), n: st.n, cid: st.cid, h: st.h, N, meta: mt }), 'application/gzip'); };
  // 남길 백업 고르기: 최근 것 2개, 7일, 4주, 12개월
  const keepers = (s, now = new Date()) => { const a = [...s].sort((x, y) => x.createdTime < y.createdTime ? 1 : -1), k = new Set(a.slice(0, 2).map(f => f.id)), age = d => Math.round((new Date(day(now)) - new Date(d)) / 864e5), seen = new Set(); for (const f of a) { const d = f.appProperties.d; if (!d) { k.add(f.id); continue; } const g = age(d), t = []; if (g < 7) t.push('d' + d); if (g < 28) t.push('w' + Math.floor(g / 7)); if (g < 366) t.push('m' + d.slice(0, 7)); for (const x of t) if (!seen.has(x)) { seen.add(x); k.add(f.id); } } return k; };
  const tidy = async () => {
    if (!st.dirtyN && st.sn === st.n) return; const today = day(); if (st.sn === st.n || (st.sd === today && (st.since || 0) < 200)) return;
    const f = await snap(); st.sn = st.n; st.sd = today; st.since = 0; await keepSt(); const fs = await inFolder(), s = fs.filter(x => x.appProperties?.k === 's'), k = keepers(s), old = s.map(x => +x.appProperties.n).sort((a, b) => b - a)[1] ?? -1;
    for (const x of fs) { const p = x.appProperties || {}; if (x.id === f.id) continue; if (p.k === 's' && !k.has(x.id)) await trash(x.id); else if (p.k === 'c' && +p.n <= old && Date.now() - Date.parse(x.createdTime) > 6048e5) await trash(x.id); }
    const mon = today.slice(0, 7), md = fs.filter(x => x.appProperties?.k === 'm'); if (!md.some(x => x.appProperties.d === mon) && app()) { await create(`읽기용 ${mon}.md`, { k: 'm', d: mon }, new TextEncoder().encode(app().md()), 'text/markdown'); for (const x of md.sort((a, b) => a.appProperties.d < b.appProperties.d ? 1 : -1).slice(11)) await trash(x.id); }
  };

  /* ---------- 라이브러리(성경 원문, 스트롱 자료): 자료마다 파일 하나. 나중에 고른 쪽이 남는다 ---------- */
  const count = o => Object.keys(o || {}).length;
  // 자료 목록은 앱의 Lib.data(window.__app.kinds())에서 받는다. 앱이 없거나 부품이 빠져도 성경 원문과 스트롱 자료는 늘 맞춘다
  const KINDS = [
    { k: 'bible', drive: 'b', name: '성경 원문', ok: (i, V) => count(V) === i.v },
    { k: 'strong', drive: 'x', name: '스트롱 자료', ok: (i, V) => count(V.V) === i.v && count(V.E) === i.e },
  ];
  const LIB = {};
  const libOf = x => (LIB[x.k] ||= { k: x.drive, name: x.name, t: 0, ok: x.ok, get: f => Store.lib(x.k, f), set: (i, V) => Store.setLib(x.k, i, V), tell: () => (app()?.lib ? app().lib(x.k) : app()?.[x.k]?.()) });
  const kinds = () => { const m = new Map(KINDS.map(x => [x.k, x])); for (const x of app()?.kinds?.() || []) if (/^[a-z]$/.test(x.drive || '') && !'cmst'.includes(x.drive) && ![...m.values()].some(y => y.drive === x.drive && y.k !== x.k)) m.set(x.k, x); return [...m.values()].map(libOf); };
  const library = async B => {
    if (Date.now() - B.t < 3e5) return; const t0 = B.t = Date.now();
    try { const L = await B.get(), fs = (await inFolder(` and appProperties has { key='k' and value='${B.k}' }`)).sort((a, b) => b.appProperties.at - a.appProperties.at), top = fs[0], at = top ? +top.appProperties.at : 0, mine = L?.i.at || 0; let keep = top;
      if (mine > at) { const x = await B.get(true); keep = await create(`${B.name} ${day()}.json.gz`, { k: B.k, at: String(x.i.at) }, await zip({ app: 'my-outliner', v: 1, i: x.i, V: x.V || null }), 'application/gzip'); }
      else if (at > mine) { const x = await read(top.id); if (x.i?.at !== at || (!x.i.none && !(typeof x.V === 'string' && B.ok(x.i, JSON.parse(x.V))))) throw new Error(B.name); const now = (await B.get())?.i.at || 0; if (now === mine) { await B.set(x.i, x.V); await B.tell(); } else B.t = 0; }
      for (const f of fs) if (f.id !== keep?.id && +f.appProperties.at < Math.max(mine, at)) await trash(f.id);
    } catch (e) { if (B.t === t0) B.t = 0; if (['off', 'auth', 'full'].includes(e.k)) throw e; B.t = Date.now(); console.warn(e); } };
  const again = B => { B.t = 0; return ls.get('on') && !['ask', 'auth'].includes(state) ? run() : null; };

  /* ---------- 처음 연결 ---------- */
  const first = async () => {
    const q = "mimeType='application/vnd.google-apps.folder' and appProperties has { key='app' and value='my-outliner' }"; let d = await list(q); st = { dev: rid().slice(0, 8), lrev: 0, pend: [], n: 0, cid: '', h: [0, 0] };
    if (!d.length) { await call(API + 'files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder', appProperties: { app: 'my-outliner' } }) }); await sleep(T); d = await list(q); if (!d.length) { await sleep(T * 2); d = await list(q); } } if (!d.length) throw new Stop('err', '폴더');
    st.folder = d[0].id; const s = await Store.load(), all = new Map(Object.entries(s.N || {})), r = await remote();
    if (!r) { all.set(META, metaNode(s.meta)); st.cid = 'g' + rid(); st.h = hashAll(all); const N = {}; for (const [i, n] of all) if (i !== META) N[i] = n; const { id, ...mt } = all.get(META), g = await create(`s${pad(0)} ${day()}.json.gz`, { k: 's', n: '0', cid: st.cid, d: day() }, await zip({ app: 'my-outliner', v: 1, at: day(), n: 0, cid: st.cid, h: st.h, N, meta: mt }), 'application/gzip'); await sleep(T); const w = await remote(); if (w.cid !== st.cid && w.n === 0) { await trash(g.id); st = null; return first(); } Object.assign(st, { at: g.createdTime, lrev: s.rev, sn: 0, sd: day() }); await keepSt(all, true); return; }
    const how = pick; pick = null; if (!how) { st = null; ask = { first: r.M.size - 2, mine: all.size - 1 }; throw new Stop('ask'); }
    const puts = [], dels = [], pend = []; for (const [i, n] of r.M) if (i !== META) puts.push(n); for (const i of all.keys()) if (!r.M.has(i)) dels.push(i);
    if (how === 'both') { const map = new Map(), box = 'n' + rid(), root = { ...r.M.get('root') }; for (const i of all.keys()) map.set(i, i === 'root' ? box : 'n' + rid()); root.c = [...root.c, box]; puts[puts.findIndex(n => n.id === 'root')] = root; pend.push('root');
      for (const [i, n] of all) { const x = { ...n, id: map.get(i), p: i === 'root' ? 'root' : map.get(n.p), c: n.c.map(c => map.get(c)), t: i === 'root' ? `이 기기에 있던 노트 ${day()}` : n.t.replace(/data-n="([^"]+)"/g, (a, z) => map.has(z) ? `data-n="${map.get(z)}"` : a) }; if (n.m) x.m = map.get(n.m); puts.push(x); pend.push(x.id); } }
    const got = await Store.write(s.rev, puts, dels, { ...s.meta, ...(({ id, ...m }) => m)(r.M.get(META)) }); if (got === null) { pick = how; st = null; return first(); } chan?.postMessage(got);
    Object.assign(st, { n: r.n, cid: r.cid, h: r.h, at: r.at, lrev: got, pend, sn: -1 }); await keepSt(r.M, true);
  };

  /* ---------- 돌리기와 상태 ---------- */
  let state = 'idle', ask = null, pick = null, last = 0, msg = '', timer = 0, going = null, more = false, wait = 0;
  const show = (s, m = '') => { state = s; msg = m; app()?.sync(); };
  const cycle = async () => { await open(); await loadSt(); await app()?.flush(); if (!st) await first(); for (let k = 0; k < 8; k++) { const meta = await local(), r = await fresh(); if (r) { if (!await merge(r, meta)) { await app()?.flush(); } continue; } if (st.pend.length) { if (await push()) { const x = await Store.rev(); if (x !== st.lrev) continue; break; } continue; } break; } await tidy(); for (const B of kinds()) await library(B); };
  const run = () => {
    if (going) { more = true; return going; } clearTimeout(timer); if (!ls.get('on')) return Promise.resolve();
    return going = (async () => { const go = async () => { if (state !== 'ok') show('busy'); try { do { more = false; await cycle(); } while (more); last = Date.now(); wait = 0; ls.set('last', last); ask = null; show('ok'); } catch (e) { more = false; wait = Math.min(wait ? wait * 2 : 8000, 3e5); show(e.k || 'err', e.message); if (!e.k) console.error(e); } }; if (navigator.locks) await navigator.locks.request(LS, { ifAvailable: true }, l => l && go()); else await go(); })().finally(() => { going = null; plan(); });
  };
  const plan = t => { clearTimeout(timer); if (!ls.get('on') || document.hidden || state === 'ask' || state === 'auth') return; timer = setTimeout(run, t ?? (wait || 6000)); };
  if (chan) chan.onmessage = () => { if (!going && ls.get('on') && !['ask', 'auth'].includes(state)) plan(1500); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!going && ls.get('on') && token()) run(); } else if (state !== 'ask') { state === 'auth' && (state = 'busy'); plan(200); } }); addEventListener('online', () => plan(300));
  const NOTE = { access_denied: '구글에서 허용을 취소했습니다.', scope: '드라이브 권한에 체크해야 연결할 수 있습니다.', state: '로그인 확인에 실패했습니다. 다시 눌러 주세요.' };
  const start = async () => {
    if (note && !/interaction|login_required|immediate|consent/.test(note)) app()?.toast(NOTE[note] || '구글에 연결하지 못했습니다.', 6000); if (!ls.get('on')) return show('none');
    if (!token() && navigator.onLine && !note) { show('busy'); if (!await renew() && Date.now() - (ls.get('jump') || 0) > 3e6) { ls.set('jump', Date.now()); try { await fetch('https://www.googleapis.com/discovery/v1/apis?name=drive&fields=kind'); return leaveFor('none'); } catch { } } }
    const on = ls.get('on'); if (!on.mail && token()) try { on.mail = (await (await call(API + 'about?fields=user(emailAddress)')).json()).user.emailAddress; ls.set('on', on); } catch { } run();
  };
  const TXT = { none: '연결 안 됨', idle: '확인 중', busy: '맞추는 중', off: '인터넷 연결 없음', auth: '다시 로그인 필요', ask: '확인이 필요합니다', full: '드라이브 용량 부족', gone: '드라이브 폴더 없음', err: '문제가 생겼습니다' };
  return {
    start, run, connect: () => leaveFor(ls.get('on') ? '' : 'select_account'), get state() { return state; }, get ask() { return ask; }, get msg() { return msg; }, get mail() { return ls.get('on')?.mail || ''; }, get last() { return last || ls.get('last') || 0; },
    label: () => state === 'ok' ? '연결됨' : TXT[state] || '', bad: () => ['auth', 'ask', 'full', 'gone', 'err'].includes(state), okDel: n => ls.set('okdel', (ls.get('okdel') || 0) + n),
    lib: k => { const B = kinds().find(x => LIB[k] === x); return B ? again(B) : null; }, bible: () => again(libOf(KINDS[0])), strong: () => again(libOf(KINDS[1])),
    choose: h => { pick = h; ask = null; state = 'busy'; return run(); },
    answer: async yes => { ask = null; state = 'busy'; if (yes) ls.set('okdel', 1e9); else { await open(); await loadSt(); await app().flush(); const meta = await local(), d = st.pend.filter(i => !L.get(i)), B = await base(d), puts = [...B.values()].filter(Boolean), got = await Store.write(st.lrev, puts, [], meta); if (got) chan?.postMessage(got); } return run(); },
    off: async () => { const t = token(); for (const k of ['on', 'tok', 'last', 'okdel', 'jump']) ls.set(k, null); clearTimeout(timer); await going; try { await open(); st = null; const x = db.transaction(['base', 'st'], 'readwrite'); x.objectStore('base').clear(); x.objectStore('st').clear(); await done(x); } catch { } show('none'); },
    remake: async () => { await open(); st = null; const x = db.transaction(['base', 'st'], 'readwrite'); x.objectStore('base').clear(); x.objectStore('st').clear(); await done(x); state = 'busy'; return run(); },
    backups: async () => { await open(); await loadSt(); return (await inFolder(" and appProperties has { key='k' and value='s' }")).filter(f => f.appProperties.d).reverse(); }, fetch: read, _t: { keepers, hashAll, baseAll, get st() { return st; }, open, loadSt },
  };
})();
