/* 写真から石を読む（アキノブ・つぎの1投 で同じ部品） */
if (!window.AKSTONE) {
/* 石の配置を読む（12/27 本人「19日の最後で試した試合の映像でも遠くて、石の置き場所自動で読み込めへんかな」「読み込めるならこれを活かせるシステムを全部追加しよう」）。
   ハウスの輪（半径 1.829・1.219・0.610m）の見え方からカメラの位置を計算し、石の本物の形（直径29cm・高さ11cm）を氷の上に1つずつ当てて、いちばん合う所を石とみなす。
   単位は m。原点はハウスの真ん中、x は右、y は投げる方（ホグライン 6.40m）が＋ */
window.STN = (() => { 'use strict';
const R12 = 1.829, R8 = 1.219, R4 = .610, SR = .1455, PI = Math.PI;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
/* カメラ p = [焦点距離px, 下向き, 横向き, かたむき, レンズのゆがみ, 高さ, 横, 奥, となりのハウスまで, 画面の中心のずれ, ハウスの向き] */
function cam(p, W, H) {
  const f = p[0], k1 = p[4], cp = Math.cos(p[1]), sp = Math.sin(p[1]), cy = Math.cos(p[2]), sy = Math.sin(p[2]), cr = Math.cos(p[3]), sr = Math.sin(p[3]), h = p[5], X0 = p[6], Y0 = p[7], u0 = W / 2, v0 = H / 2 + p[9], ca = Math.cos(p[10] || 0), sa = Math.sin(p[10] || 0);
  return {
    g(u, v, z, o) { let x = (u - u0) / f, y = (v - v0) / f, s = 1 + k1 * (x * x + y * y); x *= s; y *= s; const a = cr * x - sr * y, b = sr * x + cr * y, fw = cp - b * sp, dn = b * cp + sp, t = (h - z) / (dn > 1e-4 ? dn : 1e-4), X = X0 + (a * cy + fw * sy) * t, Y = Y0 + (-a * sy + fw * cy) * t; o[0] = ca * X - sa * Y; o[1] = sa * X + ca * Y; o[2] = dn; return o; },
    q(X, Y, z, o) { const x0 = ca * X + sa * Y - X0, y0 = -sa * X + ca * Y - Y0, d = h - z, a = x0 * cy - y0 * sy, fw = x0 * sy + y0 * cy, zc = fw * cp + d * sp, yc = d * cp - fw * sp; if (zc < .05) { o[0] = o[1] = NaN; return o; } let x = a / zc, y = yc / zc; const x1 = cr * x + sr * y, y1 = cr * y - sr * x; let xd = x1, yd = y1; for (let i = 0; i < 6; i++) { const s = 1 + k1 * (xd * xd + yd * yd); xd = x1 / s; yd = y1 / s; } o[0] = xd * f + u0; o[1] = yd * f + v0; return o; },
    dist(X, Y) { const x = ca * X + sa * Y - X0, y = -sa * X + ca * Y - Y0; return Math.hypot(x, y, h); }
  };
}
/* 色 → [色あい0-180, あざやかさ0-255, 明るさ0-255]（OpenCV と同じ目盛り） */
function hsv(d, n) { const H = new Uint8Array(n), S = new Uint8Array(n), V = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2], v = r > g ? r > b ? r : b : g > b ? g : b, m = r < g ? r < b ? r : b : g < b ? g : b, c = v - m; let h = 0; if (c) { h = v === r ? (g - b) / c * 30 : v === g ? 60 + (b - r) / c * 30 : 120 + (r - g) / c * 30; if (h < 0) h += 180; } H[i] = h + .5; S[i] = v ? c / v * 255 + .5 : 0; V[i] = v; } return { H, S, V }; }
/* 明るさ・色あいのくせを、氷の色でそろえる */
function level(im) { const d = im.data, n = im.width * im.height, a = [[], [], []]; for (let i = 0; i < n; i += 37) { const j = i * 4, r = d[j], g = d[j + 1], b = d[j + 2], v = Math.max(r, g, b), m = Math.min(r, g, b); if (v > 120 && v - m < v * .22 && v < 252) { a[0].push(r); a[1].push(g); a[2].push(b); } } if (a[0].length < 60) return; const top = k => { const s = a[k].sort((x, y) => x - y); return s[Math.floor(s.length * .62)]; }, t = [0, 1, 2].map(top), G = t.map(x => cl(208 / x, .7, 1.9)); if (G.every(g => Math.abs(g - 1) < .04)) return; const L = G.map(g => { const o = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) o[i] = i * g; return o; }); for (let i = 0, e = n * 4; i < e; i += 4) { d[i] = L[0][d[i]]; d[i + 1] = L[1][d[i + 1]]; d[i + 2] = L[2][d[i + 2]]; } }
const integral = (m, w, h) => { const I = new Int32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += m[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } } return I; };
const sum = (I, w, x0, y0, x1, y1) => I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
/* 四角の窓で広げる(1)・けずる(0) */
function box(m, w, h, a, b, grow) { const I = integral(m, w, h), o = new Uint8Array(w * h), ra = a >> 1, rb = b >> 1; for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - rb), y1 = Math.min(h, y + rb + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - ra), x1 = Math.min(w, x + ra + 1), s = sum(I, w, x0, y0, x1, y1); o[y * w + x] = grow ? s > 0 : s === (x1 - x0) * (y1 - y0); } } return o; }
const open3 = (m, w, h) => box(box(m, w, h, 3, 3, 0), w, h, 3, 3, 1);
function blobs(m, w, h) { const seen = new Uint8Array(w * h), out = [], q = new Int32Array(w * h); for (let i = 0; i < w * h; i++) { if (!m[i] || seen[i]) continue; let a = 0, b = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; q[b++] = i; seen[i] = 1; while (a < b) { const k = q[a++], x = k % w, y = (k - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x > 0 && m[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; q[b++] = k - 1; } if (x < w - 1 && m[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; q[b++] = k + 1; } if (y > 0 && m[k - w] && !seen[k - w]) { seen[k - w] = 1; q[b++] = k - w; } if (y < h - 1 && m[k + w] && !seen[k + w]) { seen[k + w] = 1; q[b++] = k + w; } } if (b > 200) out.push({ n: b, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }); } return out; }
/* 色で分ける: 1 外の輪(緑、無ければ青) 2 真ん中の赤い輪 3 氷 */
function classes(im) {
  const w = im.width, h = im.height, n = w * h, { H, S, V } = hsv(im.data, n), mk = f => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = f(H[i], S[i], V[i]) ? 1 : 0; return open3(m, w, h); };
  const red = mk((a, s, v) => (a <= 8 || a >= 168) && s >= 60 && v >= 118), ice = mk((a, s, v) => s < 38 && v > 146);
  let ring = null, col = '', B = []; const G = mk((a, s, v) => a >= 50 && a <= 92 && s >= 42 && v > 50); let U = null;
  for (const q of [.045, .1, .17]) { B = rings(G, w, h, red, q); ring = G; col = 'green'; if (B.length) break; U = U || mk((a, s, v) => a >= 96 && a <= 124 && s >= 80 && v > 60); B = rings(U, w, h, red, q); ring = U; col = 'blue'; if (B.length) break; }
  return { w, h, ring, red, ice, B, col };
}
/* 輪らしいかたまり。間に人が立って切れていても、1つにまとめる */
function rings(m, w, h, red, q) { const k = Math.round(w * q) | 1, c = box(box(m, w, h, k, 9, 1), w, h, k, 9, 0), I = integral(red, w, h), L = blobs(c, w, h).filter(b => b.w > w * .075 && b.h > 14 && b.n > w * .9 && b.w > 1.15 * b.h); L.forEach(b => { b.r = sum(I, w, b.x, b.y, b.x + b.w, b.y + b.h) / (b.w * b.h); }); return L.filter(b => b.r > .012).map(b => { b.close = c; return b; }); }
function solve(A, b, n) { for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; if (Math.abs(A[p][i]) < 1e-14) return null; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; if (!f) continue; for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } } const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x; }
/* 外れた点に引っぱられない最小二乗（レーベンバーグ・マルカート） */
function lm(fn, x, lo, hi, st, fs, it, m) {
  const n = x.length, cost = r => { let s = 0; for (let i = 0; i < m; i++) s += Math.log1p(r[i] * r[i] / fs / fs); return s; };
  let r = fn(x, new Float64Array(m)), c = cost(r), mu = 1e-2; const J = Array.from({ length: n }, () => new Float64Array(m));
  for (let k = 0; k < it; k++) {
    for (let j = 0; j < n; j++) { const y = x.slice(), e = y[j] + st[j] * .01 > hi[j] ? -st[j] * .01 : st[j] * .01; y[j] += e; fn(y, J[j]); for (let i = 0; i < m; i++) J[j][i] = (J[j][i] - r[i]) / e; }
    const A = Array.from({ length: n }, () => new Float64Array(n)), g = new Float64Array(n);
    for (let i = 0; i < m; i++) { const w = 1 / (1 + r[i] * r[i] / fs / fs); if (w < 1e-4) continue; for (let a = 0; a < n; a++) { const ja = J[a][i] * w; if (!ja) continue; g[a] -= ja * r[i]; for (let b = a; b < n; b++) A[a][b] += ja * J[b][i]; } }
    for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) A[a][b] = A[b][a];
    let ok = false;
    for (let t = 0; t < 7; t++) { const B = A.map((q, a) => { const z = q.slice(); z[a] += mu * (q[a] + 1 / st[a] / st[a] * 1e-2); return z; }), d = solve(B, g.slice(), n); if (!d) { mu *= 10; continue; } const y = x.map((v, i) => cl(v + d[i], lo[i], hi[i])), r2 = fn(y, new Float64Array(m)), c2 = cost(r2); if (c2 < c) { const gain = (c - c2) / (c + 1e-9); x = y; r = r2; c = c2; mu = Math.max(1e-7, mu * .25); ok = gain > 1e-5; break; } mu *= 6; }
    if (!ok) break;
  }
  return { x, c, r };
}
/* カメラの位置を求める。tap = 見たいハウスの場所 [u,v]（無ければ画面の真ん中に近いハウス） */
function fit(im, tap) {
  const C = classes(im), { w, h } = C; if (!C.B.length) return null;
  const tx = tap ? tap[0] : w / 2, ty = tap ? tap[1] : null, b0 = C.B.slice().sort((a, b) => { const d = q => Math.abs(q.x + q.w / 2 - tx) + (ty == null ? 0 : Math.abs(q.y + q.h / 2 - ty)) - .3 * Math.min(q.w, q.h * 5); return d(a) - d(b); })[0]; /* 遠くのハウスの列が、平たい1本につながった物は選ばない */
  const near = C.B.filter(b => b.w > b0.w * .45 && b.w < b0.w * 2.2 && Math.abs(b.y + b.h / 2 - b0.y - b0.h / 2) < b0.h * 1.3), y0 = Math.max(0, Math.min(...near.map(b => b.y)) - 24), y1 = Math.min(h, Math.max(...near.map(b => b.y + b.h)) + 24);
  const cls = b0.close, er = box(cls, w, h, 3, 3, 0), eg = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) eg[i] = cls[i] && !er[i] ? 1 : 0;
  const sx = Math.max(9, Math.round(b0.w * .1)) | 1, sy = Math.max(7, Math.round(b0.h * .16)) | 1, D = box(eg, w, h, sx, sy, 1), D2 = box(C.red, w, h, sx >> 1 | 1, sy >> 1 | 1, 1);
  let U = [], K = []; for (let y = y0; y < y1; y += 2) for (let x = 2 + y % 4; x < w - 2; x += 3) { const i = y * w + x, c = C.ring[i] ? 1 : C.red[i] ? 2 : C.ice[i] ? 3 : 0; if (c && (D[i] || D2[i])) { U.push([x, y]); K.push(c); } }
  const M = 3600; if (U.length > M) { const s = U.length / M, a = [], b = []; for (let i = 0; i < M; i++) { const k = Math.floor((i + .5) * s); a.push(U[k]); b.push(K[k]); } U = a; K = b; } const m = U.length; if (m < 200) return null;
  const o = [0, 0, 0], res = (p, r) => { const g = cam(p, w, h), s = p[8]; for (let i = 0; i < m; i++) { g.g(U[i][0], U[i][1], 0, o); const kx = cl(Math.round(o[0] / s), -3, 3), x = o[0] - kx * s, d = Math.hypot(x, o[1]), L = Math.hypot(o[0] - p[6], o[1] - p[7], p[5]), cy = d > 1e-6 ? Math.abs(o[1]) / d : 0, px = p[0] / L * Math.sqrt(1 - cy * cy + (cy * p[5] / L) ** 2); let e = 0; if (K[i] === 1) e = Math.max(0, R8 - d, d - R12); else if (K[i] === 2) e = Math.max(0, d - R4); else e = Math.max(0, Math.min(d - R8, R12 - d), R4 - d); r[i] = Math.min(e * px, 40); } return r; };
  const uu = b0.x + b0.w / 2, vv = b0.y + b0.h / 2, el = Math.asin(Math.min(.96, b0.h / b0.w)), lo = [w * .3, -.6, -1, -.35, -.35, .5, -25, -40, 4.2, -h * .7], hi = [w * 2.2, 1.5, 1, .35, .35, 14, 25, -.3, 6.2, h * .7], st = [100, .05, .05, .02, .05, .5, .5, 1, .2, 60]; let best = null;
  /* はじめの値をたくさん試す（12/29）: 横から・かたむいた・高いカメラでは、前の3〜9通りだと、まちがった谷に落ちて「輪が合わない」になっていた */
  const start = (f, yw, ro, el2) => { const L = f * 2 * R12 / b0.w, dz = L * Math.cos(el2), H = L * Math.sin(el2), xx = (uu - w / 2) / f, th = Math.atan(xx) + yw; return [f, el2 - Math.atan((vv - h / 2) / f), yw, ro, 0, H, -dz * Math.sin(th) / 1, -dz * Math.cos(th), 5.1, 0].map((v, i) => cl(v, lo[i] + 1e-3, hi[i] - 1e-3)); };
  const Us = U, Ks = K, step = Math.max(1, Math.floor(m / 420)), few = []; for (let i = 0; i < m; i += step) few.push(i);
  const res2 = (p, r) => { const g = cam(p, w, h), s = p[8]; for (let j = 0; j < few.length; j++) { const i = few[j]; g.g(Us[i][0], Us[i][1], 0, o); const kx = cl(Math.round(o[0] / s), -3, 3), x = o[0] - kx * s, d = Math.hypot(x, o[1]), L = Math.hypot(o[0] - p[6], o[1] - p[7], p[5]), cy = d > 1e-6 ? Math.abs(o[1]) / d : 0, px = p[0] / L * Math.sqrt(1 - cy * cy + (cy * p[5] / L) ** 2); let e = 0; if (Ks[i] === 1) e = Math.max(0, R8 - d, d - R12); else if (Ks[i] === 2) e = Math.max(0, d - R4); else e = Math.max(0, Math.min(d - R8, R12 - d), R4 - d); r[j] = Math.min(e * px, 40); } return r; };
  const ST = []; for (const f of [w * .5, w * .75, w * 1.1]) for (const yw of near.length > 1 ? [-.6, -.35, -.13, 0, .13, .35, .6] : [0]) for (const ro of [-.07, 0, .07]) { const x = start(f, yw, ro, el), a = lm(res2, x, lo, hi, st, 4, 7, few.length); ST.push(a); }
  ST.sort((a, b) => a.c - b.c); for (const q of ST.slice(0, 5)) { const a = lm(res, q.x, lo, hi, st, 4, 14, m); if (!best || a.c < best.c0 * 1.02) { const b = lm(res, a.x, lo, hi, st, 1, 40, m); b.c0 = a.c; if (!best || b.c < best.c) best = b; } }
  const p = best.x.concat(0); let bad = 0; best.r.forEach(v => { if (v > 2) bad++; });
  const side = [0, 0, 0]; { const g = cam(p, w, h); for (let i = 0; i < m; i++) if (K[i] === 1) { g.g(U[i][0], U[i][1], 0, o); const k = Math.round(o[0] / p[8]); if (k === -1) side[0]++; else if (k === 0) side[1]++; else if (k === 1) side[2]++; } }
  const many = side[0] > side[1] * .12 || side[2] > side[1] * .12; let turn = 1; if (!many) turn = aim(im, p);
  return { p, bad: bad / m, many, turn, w, h, col: C.col };
}
/* ハウスが1つしか写っていない時は、センターラインとティーラインの細い線で向きを決める */
function aim(im, p) {
  const { width: w, height: h, data: d } = im, L = (u, v) => { u = Math.round(u); v = Math.round(v); if (u < 1 || v < 1 || u >= w - 1 || v >= h - 1) return -1; let s = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const j = ((v + y) * w + u + x) * 4; s += d[j] + d[j + 1] + d[j + 2]; } return s / 27; };
  const g = cam(p, w, h), a = [0, 0], T = [], X = Math.atan2(-p[6], -p[7]); // カメラから見て、まっすぐ奥の向き
  for (let k = -44; k <= 45; k++) { const t = X + k * PI / 180; let s = 0, n = 0; for (const [dx, dy, r1] of [[Math.sin(t), Math.cos(t), 4.6], [Math.cos(t), -Math.sin(t), 2.1]]) for (const q of [-1, 1]) for (let r = .3; r < r1; r += .05) { if (Math.abs(r - R4) < .06 || Math.abs(r - R8) < .06 || Math.abs(r - R12) < .06) continue; const x = dx * r * q, y = dy * r * q, v = [-.075, 0, .075].map(e => { g.q(x + dy * e, y - dx * e, 0, a); return a[0] === a[0] ? L(a[0], a[1]) : -1; }); if (v.some(z => z < 60) || Math.abs(v[0] - v[2]) > 14) continue; s += cl((v[0] + v[2]) / 2 - v[1], -4, 9); n++; } T.push(n > 40 ? s / n : -9); }
  let b = 0; T.forEach((v, i) => { if (v > T[b]) b = i; }); const md = T.slice().sort((x, y) => x - y)[T.length >> 1]; const t = X + (b - 44) * PI / 180; p[10] = T[b] - md > .35 ? t : X; return T[b] - md > .35 ? 1 : 0;
}
/* 石の見える形（氷・ふくらんだ胴・上の面のふち）を、行ごとの左右の端で持つ */
const TA = 20, CS = Array.from({ length: TA }, (_, i) => [Math.cos(i / TA * 2 * PI), Math.sin(i / TA * 2 * PI)]);
function shape(g, X, Y, k, top) { const P = [], o = [0, 0], r = SR * k; for (const [q, z] of [[r * .8, 0], [r, .06], [r * .85, top]]) for (const [c, s] of CS) { g.q(X + q * c, Y + q * s, z, o); if (o[0] !== o[0]) return null; P.push([o[0], o[1]]); } P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), h1 = [], h2 = []; for (const q of P) { while (h1.length > 1 && cr(h1[h1.length - 2], h1[h1.length - 1], q) <= 0) h1.pop(); h1.push(q); } for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; while (h2.length > 1 && cr(h2[h2.length - 2], h2[h2.length - 1], q) <= 0) h2.pop(); h2.push(q); } h1.pop(); h2.pop(); return h1.concat(h2); }
function rows(H) { if (!H) return null; let a = 1e9, b = -1e9; for (const q of H) { if (q[1] < a) a = q[1]; if (q[1] > b) b = q[1]; } const y0 = Math.ceil(a - .5), y1 = Math.floor(b + .5), L = new Float32Array(Math.max(0, y1 - y0 + 1)).fill(1e9), R = new Float32Array(L.length).fill(-1e9); for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length], s = p[1] < q[1] ? p : q, e = p[1] < q[1] ? q : p; for (let y = Math.max(y0, Math.ceil(s[1])); y <= Math.min(y1, Math.floor(e[1])); y++) { const x = e[1] === s[1] ? s[0] : s[0] + (e[0] - s[0]) * (y - s[1]) / (e[1] - s[1]); if (x < L[y - y0]) L[y - y0] = x; if (x > R[y - y0]) R[y - y0] = x; } } return { y0, L, R, x0: Math.min(...H.map(q => q[0])), x1: Math.max(...H.map(q => q[0])) }; }
const inR = (r, x, y) => { const i = y - r.y0; return i >= 0 && i < r.L.length && x >= r.L[i] - .5 && x <= r.R[i] + .5; };
/* 色の層: 黄の持ち手・赤の持ち手・石の体 */
function layer(im, p) {
  const w = im.width, h = im.height, n = w * h, { H, S, V } = hsv(im.data, n), ye = new Uint8Array(n), re = new Uint8Array(n), gr = new Uint8Array(n), body = new Uint8Array(n), g = cam(p, w, h), o = [0, 0, 0], s = p[8];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = H[i], b = S[i], v = V[i], red = a <= 9 || a >= 168, green = a > 55 && a < 95 && b > 62 && v > 55; let inr = false; if (red && b > 55) { g.g(x, y, 0, o); if (o[2] > .01) { const k = Math.round(o[0] / s); inr = Math.hypot(o[0] - k * s, o[1]) < .72; } }
    const Y = a >= 17 && a <= 40 && b > 105 && v > 90, Q = red && (inr ? b > 146 && v > 45 && v < 175 : b > 95 && v > 45 && (v < 128 || b > 175) || b > 62 && v < 118 && v > 40), G = v < 135 && !green && !Y && !(red && b > 60 && v >= (inr ? 84 : 108)); ye[i] = Y; re[i] = Q; gr[i] = G; body[i] = Y || Q || G; }
  return { w, h, ye, re, gr, body, V, used: new Uint8Array(n) };
}
function scorer(g, D) {
  const { w, h, ye, re, gr, body, used } = D;
  return (X, Y, full) => {
    const a = rows(shape(g, X, Y, 1, .114)), b = rows(shape(g, X, Y, 1.32, .114)), c = rows(shape(g, X, Y, .8, .2)); if (!a || !b || !c) return full ? null : -1;
    const x0 = Math.floor(Math.min(b.x0, c.x0)), x1 = Math.ceil(Math.max(b.x1, c.x1)), y0 = Math.min(b.y0, c.y0), y1 = Math.max(b.y0 + b.L.length, c.y0 + c.L.length); if (x0 < 0 || y0 < 0 || x1 >= w || y1 >= h) return full ? null : -1;
    let ni = 0, na = 0, si = 0, no = 0, so = 0, nh = 0, sy = 0, sr = 0, sg = 0;
    for (let y = y0; y <= y1; y++) { const r = y * w; for (let x = x0; x <= x1; x++) { const A = inR(a, x, y), B = inR(b, x, y), Q = inR(c, x, y); if (!A && !B && !Q) continue; if (A) na++; const i = r + x; if (used[i]) continue; if (A) { ni++; si += body[i]; sg += gr[i]; } else if (B && !Q) { no++; so += body[i]; } if (A || Q) { nh++; sy += ye[i]; sr += re[i]; } } }
    if (ni < .45 * na || no < 5) return full ? null : -1; const v = si / ni - so / no * .75; return full ? { v, y: sy / nh, r: sr / nh, g: sg / ni, i: si / ni, o: so / no, seen: ni / na } : v;
  };
}
/* 置き場所の直し: 石の下のふち（暗い石 → 明るい氷 に変わる行）に、本物の石の丸みの下のふちを合わせる。
   12/27 の映像で、直す前は手前へ平均5cm・最大9cm ずれていて、いちばん近い石が入れかわっていた */
const PRO = [[.0635, 0], [.09, .007], [.11, .015], [.13, .03], [.1455, .055]];
function foot(D, g, L) {
  const { w, h, V } = D, o = [0, 0], at = (X, Y) => { let m = -1e9; for (const [r, z] of PRO) { g.q(X, Y - r, z, o); if (o[1] > m) m = o[1]; } return m; };
  L.forEach(s => { const yb = at(s.X, s.y); g.q(s.X - .06, s.y, .05, o); const xa = o[0]; g.q(s.X + .06, s.y, .05, o); const xb = o[0], W = (xb - xa) / .12 * SR, up = Math.max(3, W * .42), dn = Math.max(2, W * .22), E = []; if (!(xb > xa)) return;
    for (let i = 0; i <= 8; i++) { const x = Math.round(xa + (xb - xa) * i / 8); if (x < 1 || x >= w - 1) continue; let bg = 22, by = null; for (let y = Math.ceil(yb - up); y <= yb + dn; y++) { if (y < 3 || y + 3 >= h) continue; const f = q => (V[q * w + x - 1] + V[q * w + x] + V[q * w + x + 1]) / 3, d = (f(y + 1) + f(y + 2) - f(y) - f(y - 1)) / 2; if (d > bg && f(y) < 150) { bg = d; by = y; } } if (by != null) E.push(by + .5); }
    if (E.length < 5) return; E.sort((a, b) => a - b); if (E[E.length - 2] - E[1] > W * .3) return; const e = E[E.length >> 1], k = (at(s.X, s.y - .05) - at(s.X, s.y + .05)) / .1, dy = cl(-(e - yb) / k, -.12, .16); s.y += dy; s.dy = dy; });
}
/* 1枚から石を探す。k = どのハウスか（0 が合わせたハウス、-1 左どなり…） */
function find(im, p, ks) {
  const w = im.width, h = im.height, D = layer(im, p), g = cam(p, w, h), I = integral(D.body, w, h), sc = scorer(g, D), s = p[8], o = [0, 0], C = [];
  for (const k of ks) for (let y = -2.0; y < 6.25; y += .05) for (let x = -2.2; x < 2.21; x += .05) { const X = x + k * s; g.q(X, y, .06, o); if (o[0] !== o[0]) continue; const W = SR * p[0] / g.dist(X, y), a = Math.floor(o[0] - W * .7), b = Math.floor(o[0] + W * .7), c = Math.floor(o[1] - W * .3), e = Math.floor(o[1] + W * .3); if (a < 0 || b >= w || c < 0 || e >= h || b <= a || e <= c) continue; if (sum(I, w, a, c, b, e) / ((b - a) * (e - c)) < .72) continue; const v = sc(X, y); if (v > .42) C.push([v, X, y, k]); }
  const got = []; let guard = 0;
  while (guard++ < 4000) { let m = -1, mv = .42; for (let i = 0; i < C.length; i++) if (C[i][0] > mv) { mv = C[i][0]; m = i; } if (m < 0) break; let [v, x, y, k] = C[m];
    for (const st of [.03, .01]) { let b = [v, x, y]; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { const q = sc(x + i * st, y + j * st); if (q > b[0]) b = [q, x + i * st, y + j * st]; } [v, x, y] = b; }
    const f = sc(x, y, true), near = (q, r) => Math.hypot(q[1] - x, q[2] - y) < r;
    if (f && f.v > .44 && f.g > .42 && f.o < .62 && f.i > .56 && Math.max(f.y, f.r) > .015 && got.every(q => Math.hypot(q.X - x, q.y - y) > .25)) { got.push({ X: x, x: x - k * s, y, k, c: f.y > f.r ? 'y' : 'r', cy: f.y, cr: f.r, v: f.v, seen: f.seen });
      for (const q of [rows(shape(g, x, y, 1, .114)), rows(shape(g, x, y, .75, .19))]) for (let i = 0; i < q.L.length; i++) for (let u = Math.max(0, Math.round(q.L[i])); u <= Math.min(w - 1, Math.round(q.R[i])); u++) D.used[(q.y0 + i) * w + u] = 1;
      C.forEach(q => { if (near(q, .24)) q[0] = -9; else if (q[0] > -9 && near(q, .9)) q[0] = sc(q[1], q[2]); }); } else { C.forEach(q => { if (near(q, .05)) q[0] = -9; }); C[m][0] = -9; } }
  D.used.fill(0); foot(D, g, got); return { st: got, sc, D };
}
/* 氷が見えている所の地図（15cm ごと。1 = 氷か輪が見えている、0 = 何かある・人に隠れている） */
const GX = 30, GY = 55; function seen(D, p, w, h, k) { const g = cam(p, w, h), I = integral(D.body, w, h), o = [0, 0], M = new Uint8Array(GX * GY); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const X = -2.175 + i * .15 + k * p[8], Y = -2.0 + j * .15; g.q(X, Y, .05, o); if (o[0] !== o[0]) continue; const W = SR * p[0] / g.dist(X, Y), a = Math.floor(o[0] - W), b = Math.ceil(o[0] + W), c = Math.floor(o[1] - W * .45), e = Math.ceil(o[1] + W * .4); if (a < 0 || b >= w || c < 0 || e >= h) continue; if (sum(I, w, a, c, b, e) / ((b - a) * (e - c)) < .3) M[j * GX + i] = 1; } return M; }
const clean = L => { const k = []; L.sort((a, b) => (b.n || 1) - (a.n || 1) || b.v - a.v).forEach(o => { if (Math.abs(o.x) < 2.21 && k.every(q => q.k !== o.k || Math.hypot(q.x - o.x, q.y - o.y) > .26)) k.push(o); }); return k; };
/* 何枚か（同じカメラ・少しずつちがう時刻）を合わせる: 動いている人の足は、ほかの1枚で氷が見えるので外れる */
function merge(F) {
  if (F.length === 1) return clean(F[0].st.map(o => ({ ...o, n: 1 }))); const out = [];
  F.forEach((A, a) => A.st.forEach(o => { if (out.some(q => Math.hypot(q.X - o.X, q.y - o.y) < .17)) return; const see = [o]; let ice = 0; F.forEach((B, b) => { if (b === a) return; const m = B.st.find(q => Math.hypot(q.X - o.X, q.y - o.y) < .17); if (m) return see.push(m); const f = B.sc(o.X, o.y, true); if (f && f.i < .45) ice++; }); if (ice > see.length - 1 || see.length < 2 && o.v < .6) return; const av = k => see.reduce((s, q) => s + q[k], 0) / see.length; out.push({ ...o, X: av('X'), x: av('x'), y: av('y'), c: av('cy') > av('cr') ? 'y' : 'r', n: see.length }); }));
  return clean(out);
}
/* 人の足もと。動かないカメラなので、何枚かの真ん中の値を背景にして、ちがう所を人とみなす。半分の大きさで見る */
const half = im => { const w = im.width >> 1, h = im.height >> 1, o = new Uint8Array(w * h * 3), d = im.data, W = im.width; for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * 2 * W + x * 2) * 4, j = i + W * 4; for (let c = 0; c < 3; c++) o[k++] = (d[i + c] + d[i + 4 + c] + d[j + c] + d[j + 4 + c]) >> 2; } return { w, h, d: o }; };
const median = L => { const n = L[0].d.length, o = new Uint8Array(n), a = new Uint8Array(L.length); for (let i = 0; i < n; i++) { for (let k = 0; k < L.length; k++) a[k] = L[k].d[i]; a.sort(); o[i] = a[L.length >> 1]; } return { w: L[0].w, h: L[0].h, d: o }; };
function feet(q, bg, p, k) { const { w, h } = q, n = w * h, m = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 3) m[i] = Math.max(Math.abs(q.d[j] - bg.d[j]), Math.abs(q.d[j + 1] - bg.d[j + 1]), Math.abs(q.d[j + 2] - bg.d[j + 2])) > 40 ? 1 : 0; const c = box(box(box(box(m, w, h, 5, 5, 1), w, h, 5, 5, 0), w, h, 7, 7, 0), w, h, 7, 7, 1), S = new Uint8Array(n), Z = [], g = cam(p, w * 2, h * 2), o = [0, 0, 0], O = [];
  for (let s = 0; s < n; s++) { if (!c[s] || S[s]) continue; const P = [s]; S[s] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let i = 0; i < P.length; i++) { const v = P[i], x = v % w, y = (v - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x > 0 && c[v - 1] && !S[v - 1]) { S[v - 1] = 1; P.push(v - 1); } if (x < w - 1 && c[v + 1] && !S[v + 1]) { S[v + 1] = 1; P.push(v + 1); } if (y > 0 && c[v - w] && !S[v - w]) { S[v - w] = 1; P.push(v - w); } if (y < h - 1 && c[v + w] && !S[v + w]) { S[v + w] = 1; P.push(v + w); } }
    if (P.length < w * h * .00072 || y1 - y0 < h * .058) continue; const yb = y0 + (y1 - y0) * .9; let a = w, b = 0; for (const v of P) { const x = v % w; if ((v - x) / w >= yb) { if (x < a) a = x; if (x > b) b = x; } } g.g(a + b, 2 * (y1 - 2), 0, o); if (o[2] > .002) O.push([o[0] - k * p[8], o[1]]); } return O; }
return { half, median, feet, layer, foot, seen, GX, GY, cam, fit, find, merge, level, aim, shape, R12, R8, R4, SR };
})();

/* 写真・動画から石を読んで、盤に出す画面（アキノブ と つぎの1投 で同じ） */
window.AKSTONE = (() => { 'use strict';
const N = window.STN, CSS = `.stn{position:fixed;inset:0;z-index:99990;background:#0d0e11;color:#f4efe4;overflow:auto;-webkit-overflow-scrolling:touch;font:15px/1.7 "Hiragino Sans","Noto Sans JP",sans-serif;padding:calc(env(safe-area-inset-top) + 10px) 14px calc(env(safe-area-inset-bottom) + 24px);box-sizing:border-box;overscroll-behavior:contain}
.stn *{box-sizing:border-box}.stn .stq-in{max-width:640px;margin:0 auto}.stn .stq-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}.stn .stq-hd b{font-size:18px}
.stn button,.stn label.stq-pk,.stn label.stq-ps{font:inherit;font-weight:700;min-height:48px;padding:10px 16px;border-radius:10px;border:1px solid #5d553f;background:#1a1b20;color:#f4efe4;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.stn .stq-go,.stn label.stq-pk{background:#d3ad62;border-color:#d3ad62;color:#17130a;width:100%;font-size:16px}.stn input[type=file]{position:absolute;opacity:0;width:1px;height:1px}
.stn ul{margin:14px 0 0;padding:0 0 0 1.2em}.stn li{margin:4px 0}.stn .stq-sm{font-size:13px;color:#c3bba9;margin:8px 0}.stn canvas,.stn video{display:block;width:100%;border-radius:10px;background:#000;margin:0 0 10px}.stn canvas{touch-action:pan-y;cursor:pointer}
.stn .stq-rw{display:flex;gap:8px;margin:0 0 10px}.stn .stq-rw>*{flex:1;min-width:0;padding:8px 6px}.stn .stq-cn{font-size:17px;font-weight:700;margin:0 0 6px}.stn .stq-wt{padding:60px 0;text-align:center;font-weight:700}.stn .stq-er{background:#2a1d1b;border:1px solid #8c4a3c;border-radius:10px;padding:12px;margin:0 0 12px}
.stn .stq-wt i{display:block;width:34px;height:34px;margin:0 auto 14px;border-radius:50%;border:4px solid #463f2f;border-top-color:#d3ad62;animation:stnr 1s linear infinite}@keyframes stnr{to{transform:rotate(360deg)}}`;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, nap = ms => new Promise(r => setTimeout(r, ms));
/* 絵を読める大きさにする */
const shrink = (src, w, h) => { const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height); return c; };
const data = c => { const i = c.getContext('2d').getImageData(0, 0, c.width, c.height); N.level(i); return i; };
const seek = (v, t) => new Promise(ok => { let d = 0; const f = () => { if (!d) { d = 1; v.removeEventListener('seeked', f); setTimeout(ok, 60); } }; v.addEventListener('seeked', f); setTimeout(f, 4000); v.currentTime = t; });
/* 石の真上（高さ42〜100cm）に暗い物が続いていたら、人の足や体。12/19 の試合の画面で、石は 0〜0.3、人は 0.4〜1.0 */
const above = (D, p, s, k) => { const g = N.cam(p, D.w, D.h), q = [0, 0]; let n = 0, a = 0; for (let z = .42; z < 1; z += .07) for (let u = -.12; u < .13; u += .06) { g.q(s.x + u + k * p[8], s.y, z, q); const x = Math.round(q[0]), y = Math.round(q[1]); if (!(x >= 0 && y >= 0 && x < D.w && y < D.h)) continue; a++; n += D.body[y * D.w + x]; } return a ? n / a : 0; };
const sure = s => s.v > .8 || s.v > .64 && s.up < .3;
function open(done) {
  let bx, body, url = '', C = null, P = null, k = 0, L = [], view = null, rot = 0, vid = null; const st = el('style'); st.textContent = CSS;
  bx = el('div', 'stn'); bx.setAttribute('role', 'dialog'); bx.setAttribute('aria-label', '写真から石を並べる'); const inn = el('div', 'stq-in'), hd = el('div', 'stq-hd'), x = el('button', '', '閉じる'); hd.append(el('b', '', '写真から石を並べる'), x); body = el('div'); inn.append(hd, body); bx.append(st, inn);
  const ov = document.documentElement.style.overflow, close = () => { if (url) URL.revokeObjectURL(url); bx.remove(); document.documentElement.style.overflow = ov; }; x.onclick = close; document.documentElement.style.overflow = 'hidden'; document.body.append(bx); first();
  function pick(txt, cls) { const l = el('label', cls || 'stq-pk', txt), i = el('input'); i.type = 'file'; i.accept = 'image/*,video/*'; i.onchange = () => i.files[0] && take(i.files[0]); l.append(i); return l; }
  function first(err) { body.textContent = ''; if (err) body.append(el('div', 'stq-er', err)); body.append(pick('写真か動画を選ぶ')); const u = el('ul'); ['ハウスの後ろの高い所から、輪がぜんぶ入るように撮った写真が、いちばん正確です。', '試合の動画は、読みたい場面で止めて使えます。', 'YouTubeの試合は、横画面で止めてスクリーンショットを撮ると使えます。'].forEach(t => u.append(el('li', '', t))); body.append(u, el('p', 'stq-sm', '写真はこのスマホの中だけで調べます。どこにも送りません。')); }
  const wait = t => { body.textContent = ''; const w = el('div', 'stq-wt'); w.append(el('i'), document.createTextNode(t)); body.append(w); };
  async function take(f) {
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); vid = null; k = rot = 0;
    if (/^video/.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name || '')) return film();
    wait('石を探しています'); try { const im = new Image(); im.src = url; await im.decode(); await read([shrink(im, im.naturalWidth, im.naturalHeight)]); } catch (e) { first('この写真は開けませんでした。ほかの写真でためしてください。'); }
  }
  function film() { body.textContent = ''; const v = vid || el('video'); if (!vid) { v.playsInline = true; v.muted = true; v.controls = true; v.preload = 'auto'; v.src = url; v.onerror = () => first('この動画は開けませんでした。場面のスクリーンショットでためしてください。'); } vid = v; const g = el('button', 'stq-go', 'この場面を読む'); body.append(v, el('p', 'stq-sm', '石が止まっていて、人が石の前にいない場面で止めてください。'), g);
    g.onclick = async () => { if (!v.videoWidth) return; v.pause(); const t = v.currentTime, F = []; g.disabled = true; g.textContent = '石を探しています'; for (const d of [0, 1.2, 2.4, -1.5]) { if (d && (t + d > v.duration - .2 || t + d < 0)) continue; if (d) await seek(v, t + d); F.push(shrink(v, v.videoWidth, v.videoHeight)); } v.currentTime = t; wait('石を探しています'); await read(F); }; }
  async function read(F) {
    await nap(60); let D = F.map(data), b = null; const go = (i, t) => { const q = N.fit(i, t); if (q && (!b || q.bad < b.bad)) b = q; }; for (const i of D) { go(i); await nap(0); }
    if (!b || b.bad > .05) for (const u of [.15, .85, .32, .68]) { go(D[0], [D[0].width * u, D[0].height * .5]); await nap(0); if (b && b.bad < .04) break; } // 真ん中のハウスが人に隠れている時は、となりのハウスで合わせる
    if (!b || b.bad > .06) return first('ハウスの輪が見つかりませんでした。緑や青の輪と、赤い丸が、ぜんぶ入っている写真でためしてください。'); C = F[0]; P = b; P.D = D; if (P.many) { const g = N.cam(P.p, C.width, C.height), q = [0, 0]; let m = 1e9; for (let i = -3; i < 4; i++) { g.q(i * P.p[8], 0, 0, q); const d = Math.abs(q[0] - C.width / 2); if (d < m) { m = d; k = i; } } } await house();
  }
  async function house() {
    const R = []; for (const i of P.D) { const f = N.find(i, P.p, [k]); f.st.forEach(o => { o.up = above(f.D, P.p, o, k); }); R.push(f); await nap(0); }
    const M = N.merge(R).map(s => { R.forEach(f => f.st.forEach(o => { if (o.v > s.v && Math.hypot(o.x - s.x, o.y - s.y) < .17) s = { ...s, v: o.v, up: o.up }; })); return s; }).filter(s => s.y > -1.98 && s.y < 6.4), A = M.filter(sure);
    L = A.map(s => ({ x: s.x, y: s.y, c: s.c, g: s.c })).concat(M.filter(s => !sure(s) && s.v > .57 && s.up < .12 && A.every(q => Math.hypot(q.x - s.x, q.y - s.y) > .3)).map(s => ({ x: s.x, y: s.y, c: '', g: s.c }))); show(); }
  function show() {
    body.textContent = ''; const cv = el('canvas'), cn = el('p', 'stq-cn'), go = el('button', 'stq-go', 'この並びを作戦ボードに出す'); body.append(cv, cn, el('p', 'stq-sm', '石を押すと、赤 → 黄 → なし と変わります。足りない石は、その場所の氷を押すと出ます。'));
    if (P.many) { const r = el('div', 'stq-rw'); [['◀ 左のハウス', -1], ['右のハウス ▶', 1]].forEach(([t, d]) => { const b = el('button', '', t); b.onclick = async () => { const o = k; k += d; if (!fits()) { k = o; b.disabled = true; b.textContent = 'ここまで'; return; } wait('石を探しています'); await nap(40); await house(); }; r.append(b); }); body.append(r); }
    const r2 = el('div', 'stq-rw'), bt = el('button', '', '盤の向きを90°回す'); bt.onclick = () => { rot = (rot + 1) % 4; bt.textContent = rot ? `盤の向き: ${rot * 90}°回した` : '盤の向きを90°回す'; }; if (vid) { const b = el('button', '', 'ほかの場面'); b.onclick = film; r2.append(b); } r2.append(pick('ほかの写真', 'stq-ps')); if (!P.many) r2.append(bt); const pr = el('button', '', '練習の止まった場所を見る'); pr.style.width = '100%'; pr.onclick = () => spots(); body.append(go, el('div', 'stq-sm'), pr, el('div', 'stq-sm'), r2);
    go.onclick = () => { const o = L.filter(s => s.c).map(s => { let { x, y } = s; for (let i = 0; i < rot; i++) [x, y] = [y, -x]; return { t: s.c === 'y' ? 1 : 0, x: Math.round(x * 100), y: Math.round(y * 100), d: Math.hypot(x, y) }; }).sort((a, b) => a.d - b.d), n = [0, 0], out = o.filter(s => ++n[s.t] <= 8).map((s, i, a) => ({ t: s.t, x: s.x, y: s.y, n: a.slice(0, i + 1).filter(q => q.t === s.t).length })); close(); done(out); };
    const paint = () => { draw(cv); const c = t => L.filter(s => s.c === t).length; cn.textContent = `赤 ${c('r')}個　黄 ${c('y')}個` + (L.some(s => !s.c && !s.off) ? '　？は石か人か分からない物' : ''); }; paint();
    cv.onclick = e => { const b = cv.getBoundingClientRect(), X = view.x + (e.clientX - b.left) / b.width * view.w, Y = view.y + (e.clientY - b.top) / b.height * view.h, g = N.cam(P.p, C.width, C.height), o = [0, 0, 0], q = [0, 0], z = view.w / b.width; let m = null, md = 26 * z; L.forEach(s => { g.q(s.x + k * P.p[8], s.y, .06, q); const d = Math.hypot(q[0] - X, q[1] - Y); if (d < md) { md = d; m = s; } });
      if (m) { if (!m.c) { if (m.off) { L.splice(L.indexOf(m), 1); } else m.c = m.g; } else if (m.c === 'r') m.c = 'y'; else L.splice(L.indexOf(m), 1); } else { g.g(X, Y, .06, o); const x = o[0] - k * P.p[8], y = o[1]; if (!(o[2] > .002) || Math.abs(x) > 2.3 || y < -2.1 || y > 6.4) return; L.push({ x, y, c: 'r', g: 'r' }); } paint(); };
  }
  /* 練習で止まった場所: 円の真ん中をねらった時の、左右・前後のずれとばらつき（m → cm） */
  function spots() {
    const T = L.filter(s => s.c).map(s => { let { x, y } = s; for (let i = 0; i < rot; i++) [x, y] = [y, -x]; return { x: x * 100, y: y * 100, c: s.c }; }); body.textContent = ''; const bk = el('button', '', '写真に戻る'); bk.onclick = () => show(); if (!T.length) { body.append(el('div', 'stq-er', '石がありません。写真に戻って、石を足してください。'), bk); return; }
    const av = (l, k) => l.reduce((s, q) => s + q[k], 0) / l.length, sd = (l, k) => { const m = av(l, k); return l.length > 1 ? Math.sqrt(l.reduce((s, q) => s + (q[k] - m) ** 2, 0) / (l.length - 1)) : null; }, G = [['r', '赤'], ['y', '黄']].map(([c, n]) => [c, n, T.filter(s => s.c === c)]).filter(g => g[2].length), top = Math.min(660, Math.max(230, ...T.map(s => s.y + 45))), low = Math.max(205, ...T.map(s => 30 - s.y)), S = [];
    S.push(`<rect x="-237.5" y="${-top}" width="475" height="${top + low}" fill="#f6fafc"/><circle r="182.9" fill="#2f6fd6"/><circle r="121.9" fill="#fff"/><circle r="61" fill="#e25555"/><circle r="15.2" fill="#fff"/><path d="M0 ${-top}V${low}M-237 0H237" stroke="#8fa0ae" stroke-width="1.6"/><path d="M-237 -640H237" stroke="#c0392b" stroke-width="7"/>`); T.forEach(s => S.push(`<circle cx="${s.x}" cy="${-s.y}" r="13" fill="${s.c === 'y' ? '#f6cf3c' : '#c62f22'}" stroke="#2b3138" stroke-width="3"/><text x="${s.x}" y="${-s.y + 5.6}" text-anchor="middle" font-size="16" font-weight="700" fill="${s.c === 'y' ? '#2a2100' : '#fff'}">${s.c === 'y' ? '黄' : '赤'}</text>`));
    G.forEach(([c, n, l]) => { if (l.length < 2) return; const x = av(l, 'x'), y = -av(l, 'y'); S.push(`<ellipse cx="${x}" cy="${y}" rx="${Math.max(12, sd(l, 'x'))}" ry="${Math.max(12, sd(l, 'y'))}" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="${c === 'y' ? '12 8' : 'none'}"/><path d="M${x - 14} ${y}h28M${x} ${y - 14}v28" stroke="#111" stroke-width="5"/><text x="${x + 18}" y="${y - 14}" font-size="22" font-weight="700" fill="#111" stroke="#fff" stroke-width="5" paint-order="stroke">${n}の平均</text>`); });
    const d = el('div'); d.innerHTML = `<svg viewBox="-237.5 ${-top} 475 ${top + low}" style="display:block;width:100%;border-radius:10px" role="img" aria-label="止まった場所">${S.join('')}</svg>`; body.append(d); const cm = v => `${Math.round(Math.abs(v))}cm`;
    G.forEach(([c, n, l]) => { const x = av(l, 'x'), y = av(l, 'y'), a = sd(l, 'x'), b = sd(l, 'y'), w = r => l.filter(s => Math.hypot(s.x, s.y) < r + 14.5).length; body.append(el('p', 'stq-cn', `${n}　${l.length}投`), el('p', '', `平均は、真ん中から${Math.abs(x) < 5 ? '左右のずれなし' : `${x > 0 ? '右' : '左'}へ${cm(x)}`}、${Math.abs(y) < 5 ? '前後のずれなし' : `${cm(y)}${y > 0 ? '短い' : '長い'}`}。${a == null ? '' : `ばらつきは左右${cm(a)}、前後${cm(b)}。`}4フットに${w(61)}投、8フットに${w(121.9)}投、ハウスに${w(182.9)}投。`)); });
    body.append(el('p', 'stq-sm', '円の真ん中をねらった時の見方です。輪は石のばらつき、十字は平均です。インとアウトで石の色を分けて投げると、ターンごとに出ます。'), bk);
  }
  function box() { const g = N.cam(P.p, C.width, C.height), q = [0, 0]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { g.q(-2.3 + i * .575 + k * P.p[8], -2.05 + j * 1.06, 0, q); if (q[0] !== q[0]) continue; a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } return [a, c, b, d]; }
  function fits() { const g = N.cam(P.p, C.width, C.height), q = [0, 0]; let n = 0; for (let i = 0; i < 24; i++) { g.q(1.83 * Math.cos(i / 24 * 6.283) + k * P.p[8], 1.83 * Math.sin(i / 24 * 6.283), 0, q); if (q[0] > 0 && q[0] < C.width && q[1] > 0 && q[1] < C.height) n++; } return n > 13; }
  function draw(cv) {
    const [a, c, b, d] = box(), m = (b - a) * .03, X0 = Math.max(0, a - m), X1 = Math.min(C.width, b + m), Y0 = Math.max(0, c - (d - c) * .08 - 14), Y1 = Math.min(C.height, d + 8); view = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 }; const W = Math.min(1280, Math.round((body.clientWidth || 360) * Math.min(3, devicePixelRatio || 1))), z = W / view.w; cv.width = W; cv.height = Math.round(view.h * z);
    const x = cv.getContext('2d'), u = W / (body.clientWidth || 360), g = N.cam(P.p, C.width, C.height), q = [0, 0], at = (X, Y, Z) => { g.q(X + k * P.p[8], Y, Z, q); return [(q[0] - X0) * z, (q[1] - Y0) * z]; }; x.imageSmoothingQuality = 'high'; x.drawImage(C, X0, Y0, view.w, view.h, 0, 0, W, cv.height);
    x.lineWidth = 1.5 * u; x.strokeStyle = 'rgba(255,255,255,.85)'; x.setLineDash([5 * u, 4 * u]); [1.829, .61].forEach(r => { x.beginPath(); for (let i = 0; i <= 60; i++) { const p = at(r * Math.cos(i / 30 * Math.PI), r * Math.sin(i / 30 * Math.PI), 0); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); }); x.setLineDash([]);
    L.slice().sort((p, r) => r.y - p.y).forEach(s => { const H = N.shape(g, s.x + k * P.p[8], s.y, 1.12, .15), c = at(s.x, s.y, .08); if (H) { x.beginPath(); H.forEach((p, i) => { const e = [(p[0] - X0) * z, (p[1] - Y0) * z]; i ? x.lineTo(...e) : x.moveTo(...e); }); x.closePath(); x.lineWidth = 5 * u; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 2.5 * u; x.strokeStyle = s.c === 'y' ? '#ffd83d' : s.c ? '#ff5a4a' : '#fff'; x.setLineDash(s.c ? [] : [3 * u, 3 * u]); x.stroke(); x.setLineDash([]); }
      const t = s.c === 'y' ? '黄' : s.c ? '赤' : '？', f = 12 * u, top = H ? (Math.min(...H.map(p => p[1])) - Y0) * z : c[1]; x.font = `700 ${f}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const y = Math.max(9 * u, top - 10 * u); x.fillStyle = s.c === 'y' ? '#ffd83d' : s.c ? '#c62f22' : '#fff'; x.beginPath(); x.arc(c[0], y, 9 * u, 0, 7); x.fill(); x.lineWidth = u; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = s.c === 'r' ? '#fff' : '#17130a'; x.fillText(t, c[0], y + .5 * u); });
  }
  return { close, _: { take, get L() { return L; }, get P() { return P; } } };
}
return { open };
})();

}
