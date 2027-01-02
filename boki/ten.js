/* 予想点。「いま受けたら」と「このまま続けたら 試験の日に」の2つ。
   もとにする記録は、取引・帳簿・直しごとの段（自力で解けた時だけ上がる）と、さいごに解いた日、決算書の段、サンプル問題の1回目の正解。
   ・出る割合: サンプル問題10回分のならび（1〜5回は日商のサンプルと同じ種類）を8割、3級の範囲ぜんぶを2割
   ・まだ習っていない物は 0点。解ける割合は、少なめに見る（カンペキでも9割はこえない）
   ・時間をあけると、わすれた分だけ下がる
   ・試験の日の点は、本人のペースとまちがい方のまま、のこりの日を何通りも進めてみて出す */
const TEN = (() => {
  const DAY = 864e5, V2 = Date.UTC(2027, 0, 1, 2, 20), PT = w => w === 'new' ? [45, 25, 30] : [45, 20, 35];
  const E1 = [.08, .2, .37, .56, .73, .87], E2 = [.36, .5, .62, .73, .82, .9], KEEP = [3, 4, 7, 14, 30, 60], GP = [0, 10e3, 45e3, 24e4, 72e6, 2592e5];
  const old = (w, f) => !f || f === w, lim = (v, a, b) => Math.min(b, Math.max(a, v)), lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x));
  /* 出る物の割合。1回だけ作る */
  let D = null; const dem = w => {
    if (D && D.w === w) return D; const ok = e => old(w, e.when), J = [], B = [], ev = EV.filter(e => !e.close && ok(e)), bk = BK.filter(ok), nj = SETS.length * 15, nb = SETS.length * 2;
    for (const s of SETS) { for (const j of s.j) { const b = EVM[j] ? [j] : SQ[j].base; if (b.every(z => ok(EVM[z]))) J.push([b, .8 / nj]); } for (const z of s.b) { const b = BKM[z] ? ok(BKM[z]) ? ['b_' + z] : null : SBM[z].base; if (b) B.push([b, .8 / nb]); } }
    const fx = (L, rest) => { const t = L.reduce((a, z) => a + z[1], 0); for (const z of rest) L.push([[z], (1 - t) / rest.length]); return L; }; fx(J, ev.map(e => e.id)); fx(B, bk.map(b => 'b_' + b.id));
    /* 第3問の直し10個の出方（4万回ためした割合）: 毎回出る5つ、月割りの前払い、まだ書いていない取引、ほか */
    const C = Object.values(SC).filter(c => c.base.every(b => ok(EVM[b]))).map(c => [c.base, c.core ? .1 : c.late ? .0128 : c.cls === 'pre' ? .0357 : .0473]), n = C.reduce((a, z) => a + z[1], 0); return D = { w, J, B, C: C.map(([b, q]) => [b, q / n]) };
  };
  /* まちがいの少なさ（ぜんぶの記録から）。少ない記録では、ふつうに寄せる */
  const hab = m => { let n = 10, k = 7; for (const id in m) { n += m[id].n || 0; k += m[id].ok || 0; } return lg(lim(k / n, .2, .96)) - lg(.72); };
  const keep = (z, t, a = .5) => a + (1 - a) * Math.exp(-Math.max(0, t - (z.last || 0)) / DAY / KEEP[z.lv]);
  const one = (m, id, T, t, h, ls = 0) => { let z = m[id]; if (!z || !z.n) return 0; if (ls > z.last) z = { lv: z.lv, w: z.w, last: ls }; const p = sg(lg(T[lim(z.lv | 0, 0, 5)]) + h * .5) * keep(z, t, T === E2 ? .7 : .5) * (z.w > 0 && z.lv > 2 ? .85 : 1); return Math.min(p, .92); };
  const all = (m, b, T, t, h, ls) => Math.min(...b.map(id => one(m, id, T, t, h, ls))) * Math.pow(.94, b.length - 1);
  /* 決算書の紙: 本番の形は、直しを入れる段（4）から少しずつ */
  const form = s => s.fs < 4 ? 0 : s.fs < 8 ? [.2, .4, .5, .65][s.fs - 4] : s.fl && s.fl.f8 ? Math.min(.93, .74 + .035 * ((s.m._fs || {}).lv || 0)) : .74;
  const raw = (s, t) => { const d = dem(s.when), h = hab(s.m), m = s.m, ls = s.fl && s.fl.f8 && m._fs ? m._fs.last : 0, a = d.J.reduce((x, [b, w]) => x + w * all(m, b, E1, t, h), 0), b = d.B.reduce((x, [q, w]) => x + w * all(m, q, E2, t, h), 0), c = d.C.reduce((x, [q, w]) => x + w * all(m, q, E1, t, h, ls), 0), f = form(s) * ((m._fs && m._fs.last) ? .5 + .5 * keep({ lv: 4, last: m._fs.last }, t) : 1); return [a, b, f * (.85 * c + .15 * c * c * c * c), c, f]; };
  /* サンプル問題の1回目の正解と、見こみのずれ。[正解, 見こみ, 回数] */
  const K = [5, 1.2, .8], fac = (s, i) => { const r = s.sr && s.sr[i + 1]; return r ? lim((K[i] + r[0]) / (K[i] + r[1]), .5, 1.4) : 1; };
  const sec = (s, t) => { const r = raw(s, t), p = PT(s.when); return [0, 1, 2].map(i => { const f = fac(s, i), x = Math.min(.95, r[i]); return (f > 1 ? 1 - Math.pow(1 - x, f) : x * f) * p[i]; }); };
  const sum = a => a[0] + a[1] + a[2], cov = s => { const d = dem(s.when), f = L => L.reduce((a, [b, w]) => a + (b.every(z => s.m[z] && s.m[z].n) ? w : 0), 0); return [f(d.J) * 15, f(d.B), f(d.C) * 10]; };
  /* 紙を1つ出すたびに残す。ok=1回目に合ってた割合。まだ習っていない物は数えない。毎日の夜の帳簿と決算書は、1つずつ直せる分 やさしいので、半分の重さで1割引き */
  const note = (s, q, b, ok, t, wt = 1) => {
    const h = hab(s.m), r = s.sr = s.sr || {}, x = r[q] = r[q] || [0, 0, 0]; let e;
    if (q < 3) e = all(s.m, b, q === 1 ? E1 : E2, t, h); else { const ls = s.fl && s.fl.f8 && s.m._fs ? s.m._fs.last : 0, P = dem(s.when).C.map(z => [all(s.m, z[0], E1, t, h, ls), z[1]]), k = P.filter(z => z[0] > 0), w = k.reduce((a, z) => a + z[1], 0); e = form(s) * (w ? k.reduce((a, z) => a + z[0] * z[1], 0) / w : 0) * (b === 'now' ? 1 : w); }
    if (!(e > 0)) return; const g = Math.pow(q === 1 ? .97 : .85, wt); x[0] = +(x[0] * g + ok * (wt < 1 ? .9 : 1) * wt).toFixed(3); x[1] = +(x[1] * g + e * wt).toFixed(3); if (wt === 1) x[2]++;
  };
  /* ペース: 1日に何日分クリアしたか。さいごの14日で見る。はじめの数日は「1日1日分」に少し寄せる */
  const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, d0 = k => { const [y, m, d] = k.split('-').map(Number); return +new Date(y, m - 1, d); };
  const mark = (s, t, now) => { if (!s.t0) s.t0 = s.done.length || s.plays > 1 ? Math.min(V2, t) : t; s.dy = s.dy || {}; s.dy[dk(t)] = now == null ? [s.done.length] : [s.done.length, now]; const k = Object.keys(s.dy).sort(); while (k.length > 30) delete s.dy[k.shift()]; };
  const pace = (s, t) => { const t0 = s.t0 || (s.done.length ? Math.min(V2, t) : t), td = d0(dk(t)), w0 = Math.max(d0(dk(t0)), td - 13 * DAY), ks = Object.keys(s.dy || {}).sort(); let was = 0; for (const k of ks) if (d0(k) < w0) was = s.dy[k][0]; const y = ks.filter(k => d0(k) < td).pop(), today = (y ? s.done.length > s.dy[y][0] : Object.values(s.m).some(z => z.last >= td)) ? 1 : (t - td) / DAY, n = Math.round((td - w0) / DAY) + today, a = Math.max(0, 2.5 - n * .35), got = Math.max(0, s.done.length - was); return { got, n: Math.max(n, .05), v: lim((got + a) / (n + a), 0, 4), days: Math.max(1, Math.round((td - w0) / DAY) + 1), raw: got / Math.max(1, n) }; };
  const rnd0 = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* のこりの日を、ゲームと同じ出し方・同じ段の上がり方で進める */
  const Q = [.68, .76, .82, .87, .9, .93];
  const run = (s, t, tE, v, rnd) => {
    const m = {}, w = s.when, h = s.hh == null ? hab(s.m) : s.hh, done = new Set(s.done), ok = e => old(w, e.when), ev = EV.filter(ok), op = ev.filter(e => !e.close), cl = ev.filter(e => e.close), bk = BK.filter(ok); for (const k in s.m) { const z = s.m[k]; m[k] = { lv: z.lv | 0, n: z.n, ok: z.ok, miss: z.miss, last: z.last, due: z.due, w: z.w || 0 }; }
    const o = { m, when: w, fs: s.fs, fl: { f8: s.fl && s.fl.f8 }, sr: s.sr }, G = id => m[id] || (m[id] = { lv: 0, n: 0, ok: 0, miss: 0, last: 0, due: 0, w: 0 }), sn = id => m[id] && m[id].n; let c = t;
    const go = (id, pw = 1) => { const z = G(id), was = z.lv, p = Math.pow(sg(lg(Q[was]) + h) * (was > 2 ? .2 + .8 * keep(z, c) : 1), pw); z.n++; const y = rnd() < p; if (y) { z.ok++; if (was < 3 || c >= z.due - 3000) z.lv = Math.min(5, was + 1); z.w = Math.max(0, z.w - 1); } else { z.miss++; if (was >= 3) z.lv = was - 1; else if (was === 2 && rnd() < .5) z.lv = 1; z.w = 2; } z.last = c; z.due = y ? c + GP[z.lv] : c; c += 25e3; return y; };
    const wt = (L, f) => { let x = 0; const a = L.map(z => { const q = f(z); x += q; return q; }); x *= rnd(); for (let i = 0; i < L.length; i++) if ((x -= a[i]) <= 0) return L[i]; return L[L.length - 1]; }, N = Math.floor((tE - t) / DAY * v + rnd()); let day = s.done.length;
    for (let k = 0; k < N; k++) { c = Math.max(c, t + (k + .5) / v * DAY); day++; const p = PACKS.find(q => old(w, q.w) && !done.has(q.i)) || { i: 'x' + day, n: [], c: [], b: '', f: 1 }; done.add(p.i); const nw = p.n.filter(id => !sn(id)), cnt = lim(5 + 2 * p.n.length, 6, 13); let last = '', pool = op.filter(e => sn(e.id));
      for (let i = 0; i < cnt; i++) { let id; if (nw.length && (i % 3 === 0 || cnt - i <= nw.length || !pool.length)) { id = nw.shift(); pool.push(EVM[id]); } else { const P = pool.filter(e => e.id !== last); if (!P.length) continue; id = wt(P, e => { const z = m[e.id]; return (p.n.includes(e.id) && z.lv < 3 ? 9 : c >= z.due ? 5 : .5) * (6 - z.lv) * (1 + z.miss / Math.max(1, z.n) * 2); }).id; } if (!go(id)) go(id); last = id; }
      const bs = L => wt(L, b => (c >= G('b_' + b.id).due ? 5 : .5) * (6 - G('b_' + b.id).lv)), kb = bk.filter(b => sn('b_' + b.id)); if (p.b) { go('b_' + p.b, 3); if (day > 11 && kb.length && rnd() < .7) go('b_' + bs(kb).id, 3); } else if (p.f && day % 2 && kb.length) go('b_' + bs(kb).id, 3);
      if (!p.b || p.c.length) { for (const id of p.c) go(id); const sc = cl.filter(e => sn(e.id) && !p.c.includes(e.id)); for (let i = 0; i < 4 - Math.min(2, p.c.length) && sc.length; i++) { const e = wt(sc, e => (c >= m[e.id].due ? 5 : .5) * (6 - m[e.id].lv)); go(e.id); sc.splice(sc.indexOf(e), 1); } go('_fs', 4); if (o.fs === 8) o.fl.f8 = 1; else if (rnd() < sg(2.4 * h)) o.fs++; } }
    return o;
  };
  /* 幅: 問題の当たり外れ＋見立てのずれ。サンプル問題をやるほど せまくなる */
  const sure = s => s.sr ? Math.min(1, ((s.sr[1] || [0, 0, 0])[2] / 30 + (s.sr[2] || [0, 0, 0])[2] / 4 + (s.sr[3] || [0, 0, 0])[2] / 2) / 3) : 0;
  const band = (s, v, x = 0) => Math.round(lim(Math.sqrt(16 + v * (100 - v) / 100 * 1.2 + Math.pow(v * (.24 - .12 * sure(s)), 2) + x * x), 3, 25));
  const seed = s => s.done.length * 7919 + s.plays * 31 + s.fs;
  const now = (s, t) => { const a = sec(s, t).map(Math.round), v = sum(a); return { sec: a, v, w: band(s, v) }; };
  const plan = (s, t, tE, n = 14) => { const p = pace(s, t), r = rnd0(seed(s)), L = [], S = [0, 0, 0], each = (v, k) => { const q = []; for (let i = 0; i < k; i++) { const a = sec(run(s, t, tE, v, r), tE); q.push(a); } return q; }; for (const a of each(p.v, n)) { L.push(sum(a)); a.forEach((z, i) => S[i] += z / n); } const Z = S.map(Math.round), v = sum(Z), rel = lim(.5 - p.n * .03, .12, .5), lo = each(p.v * (1 - rel), 4).reduce((a, z) => a + sum(z), 0) / 4, hi = each(Math.min(4, p.v * (1 + rel)), 4).reduce((a, z) => a + sum(z), 0) / 4, b = band(s, v); return { sec: Z, v, lo: Math.round(lim(Math.min(v, lo) - b, 0, 100)), hi: Math.round(lim(Math.max(v, hi) + b * .8, 0, 97)), p }; };
  return { cov, now, plan, pace, mark, note, run, sec, raw, dem, PT, hab, all, E1, E2, dk };
})();
if (typeof module !== 'undefined') module.exports = TEN;
