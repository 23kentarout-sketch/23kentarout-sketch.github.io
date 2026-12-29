// フォームを見る部品。タイムを計った時に分かったカメラの位置(cam)と石の通り道(pt)を使い、体の骨組みを取って、実際の長さ(cm)に直す
// 映像は端末の中だけで処理する。骨組みの検出は MediaPipe Pose（Apache-2.0）をこのサイトのファイルとして置いたもの
window.FORM = (() => {
'use strict';
const W = 1280, HOG = 640, R = 14.5, PTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32], IX = Object.fromEntries(PTS.map((p, i) => [p, i]));
const BONES = [[11, 12], [23, 24], [11, 23], [12, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [27, 31], [24, 26], [26, 28], [28, 32]];
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; }, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;
// 石の場所（ms, cm）を、その時刻の前後3つでならして読む
const at = (pt, ms) => { let i = pt.findIndex(a => a[0] >= ms); if (i < 0) i = pt.length - 1; if (!i) return [pt[0][1], pt[0][2]]; const a = pt[i - 1], b = pt[i], f = clamp((ms - a[0]) / Math.max(1, b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
const smooth = pt => pt.map((p, i) => { const w = pt.slice(Math.max(0, i - 2), i + 3); return [p[0], p[1], Math.round(w.reduce((s, a) => s + a[2], 0) / w.length)]; });
function fitN(xs, ys, n) { const A = Array.from({ length: n + 1 }, (_, r) => [...Array.from({ length: n + 1 }, (_, c) => xs.reduce((s, x) => s + x ** (r + c), 0)), xs.reduce((s, x, i) => s + ys[i] * x ** r, 0)]); for (let i = 0; i <= n; i++) { let k = i; for (let j = i; j <= n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; for (let j = 0; j <= n; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c <= n + 1; c++) A[j][c] -= f * A[i][c]; } } return A.map((r, i) => r[n + 1] / r[i]); }
// 石だけから分かること: 向き・ぶれ・速さの減り方
function stone(pt, xr = HOG) { const s = pt.filter(a => a[1] > -170 && a[1] < HOG); if (s.length < 12) return null; const s2 = s.filter(a => a[1] < xr + 6), [b2, a2] = fitN(s2.map(p => p[1] / 100), s2.map(p => p[2]), 1), [b, a] = fitN(s.map(p => p[1] / 100), s.map(p => p[2]), 1), dev = Math.max(...smooth(s2).map(p => Math.abs(p[2] - b2 - a2 * p[1] / 100))), c = fitN(s.map(p => p[0] / 1000), s.map(p => p[1] / 100), 2), t0 = s[0][0] / 1000; return { off: Math.round(b + a * 6.4), dir: Math.round(a * 10) / 10, dev: Math.round(dev), v0: +(c[1] + 2 * c[2] * t0).toFixed(2), v1: +c[1].toFixed(2) }; }

// 速さの変わり方（m/s）: 蹴り出したあと v0・いちばん遅い所 vm・手を離したあと ve。離す時に腕で押すと、ve が vm より速くなる
function speeds(pt, xr) { const X = clamp(xr ?? 600, 400, 632), sl = P => { if (P.length < 5) return null; const n = P.length, a = P.reduce((s, p) => s + p[0], 0) / n, b = P.reduce((s, p) => s + p[1], 0) / n; let u = 0, w = 0; for (const p of P) { u += (p[0] - a) * (p[1] - b); w += (p[0] - a) ** 2; } return w ? u / w * 10 : null; }, S = (a, b) => sl(pt.filter(p => p[1] >= a && p[1] <= b)), v0 = S(-175, 30); let vm = null; for (let c = 120; c <= X - 60; c += 15) { const v = S(c - 75, c + 75); if (v != null && (vm == null || v < vm)) vm = v; } const E = pt.filter(p => p[1] >= clamp(X, 540, 585) && p[1] < 700), r = v => v == null ? null : +v.toFixed(2); return { v0: r(v0), vm: r(vm), ve: r(sl(E.length >= 5 ? E : pt.filter(p => p[1] > 500 && p[1] < 700).slice(-6))) }; }

/* 骨組みの検出。はじめて使う時だけ読み込む */
let P = null, res = null, noGL = 0;
// 骨組みの部品は、WebGL が使えない時に英語の警告の窓を出す。窓は出さず、骨組みなしで進める
const al0 = window.alert; window.alert = m => { if (/WebGL/i.test(m)) { noGL = 1; return; } return al0.call(window, m); };
const pose = () => P = P || (async () => { if (!window.Pose) await new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'pose/pose.js'; s.onload = ok; s.onerror = ng; document.head.append(s); }); const p = new Pose({ locateFile: f => 'pose/' + f }); p.setOptions({ modelComplexity: 1, smoothLandmarks: false, staticImageMode: true, minDetectionConfidence: .3, minTrackingConfidence: .3 }); p.onResults(r => res = r); await Promise.race([p.initialize(), new Promise((_, ng) => setTimeout(ng, 90000))]); return p; })().catch(e => { P = null; throw e; });

const PH = [['set', '構える'], ['kick', '蹴り出す'], ['go', '滑り出す'], ['tee', '円の真ん中'], ['rel', '手を離す'], ['hog', 'ホグライン']];
// rec = { th, cam, pt, k, tee }（秒は動画の頭から）。戻りは { fm, pics: [絵], strobe }
async function run(url, rec, { onP, alive = () => true, sk = true, gate } = {}) {
  const { th, cam } = rec, pt = rec.pt, A = AKI, v = await A.open(url), used = []; try {
    const H = Math.round(W * v.videoHeight / v.videoWidth), M = A.camM(cam, H), k = rec.k ?? null, T0 = Math.max(.05, (k ?? th - 4.9) - 1.1), T1 = Math.min((v.duration || 99) - .06, th + .12), full = document.createElement('canvas'); full.width = W; full.height = H; used.push(full); const g = full.getContext('2d', { willReadFrequently: true });
    const bg = await A.bgOf(v, Math.max(0, th - 8), Math.min(th + 1.1, (v.duration || 99) - .1), H, g, p => onP?.(.18 * p)); if (!alive()) return null;
    const ts = []; for (let t = T0; t < th - 1.1; t += .1) ts.push(t); for (let t = th - 1.1; t <= T1; t += .05) ts.push(t);
    // 体が入る四角: 石の少し後ろを中心に、実際の約2.2m分
    const box = t => { const [X, Y] = at(pt, (t - th) * 1000), q = A.proj(M, X / 100 - .55, Y / 100, .55), r = 1.12 * cam[0] / q[2]; return [q[0] - r, q[1] - r, 2 * r, X, Y]; };
    const xs = [k != null ? -300 : -160, -50, 190, 400, 612], stT = xs.map((x, i) => { if (!i && k != null) return k; const p = pt.find(a => a[1] >= x); return p ? th + p[0] / 1000 : null; }).filter(x => x != null), out = new Uint8ClampedArray(W * H * 4); for (let i = 0, j = 0; i < out.length; i += 4, j += 3) { out[i] = bg[j]; out[i + 1] = bg[j + 1]; out[i + 2] = bg[j + 2]; out[i + 3] = 255; }
    const fr = []; let i = 0, s = 0; await A.run(v, T0 - .02, T1, 2, t => {
      if (s < stT.length && t >= stT[s] - .017) { s++; g.drawImage(A.el(v), 0, 0, W, H); const [x, y, n] = box(t), bx = Math.round(clamp(x - n * .04, 0, W - 2)), by = Math.round(clamp(y - n * .02, 0, H - 2)), bw = Math.round(clamp(n * 1.12, 2, W - bx)), bh = Math.round(clamp(n * 1.06, 2, H - by)), d = g.getImageData(bx, by, bw, bh).data, m = new Float32Array(bw * bh); for (let q = 0, yy = 0; yy < bh; yy++) for (let xx = 0, j = ((yy + by) * W + bx) * 3; xx < bw; xx++, q++, j += 3) { const e = Math.abs(d[q * 4] - bg[j]) + Math.abs(d[q * 4 + 1] - bg[j + 1]) + Math.abs(d[q * 4 + 2] - bg[j + 2]); m[q] = e > 95 ? 1 : e > 45 ? (e - 45) / 50 : 0; }
        // 小さなちりを消し、ふちをなめらかに
        const f = new Float32Array(m.length); for (let yy = 1; yy < bh - 1; yy++) for (let xx = 1; xx < bw - 1; xx++) { const q = yy * bw + xx; f[q] = (m[q] * 4 + (m[q - 1] + m[q + 1] + m[q - bw] + m[q + bw]) * 2 + m[q - bw - 1] + m[q - bw + 1] + m[q + bw - 1] + m[q + bw + 1]) / 16; } for (let q = 0, yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++, q++) { const a = clamp((f[q] - .3) * 2.2, 0, 1); if (!a) continue; const o = ((yy + by) * W + xx + bx) * 4; for (let c = 0; c < 3; c++) out[o + c] = out[o + c] * (1 - a) + d[q * 4 + c] * a; } }
      if (i < ts.length && t >= ts[i] - .012) { while (i < ts.length && ts[i] <= t + .012) i++; const [x, y, n, X, Y] = box(t), c = document.createElement('canvas'); c.width = c.height = 320; used.push(c); const z = c.getContext('2d'); z.fillStyle = '#8a8f96'; z.fillRect(0, 0, 320, 320); z.drawImage(A.el(v), x * v.videoWidth / W, y * v.videoHeight / H, n * v.videoWidth / W, n * v.videoHeight / H, 0, 0, 320, 320); fr.push({ t, x, y, n, X, Y, c }); }
      onP?.(.18 + .3 * (t - T0) / (T1 - T0)); }, alive);
    if (!alive()) return null; if (fr.length < 12) return { why: '動画のコマが読めない' };
    const st = stone(pt), fm = { v: 1, k: k == null ? null : Math.round((k - th) * 1000), ...st, H };
    // 石の回転（イン・アウト）
    const gp = { cam, pt, th, fm }; try { await grip(v, gp, alive); } catch (e) { console.warn('[turn]', e); } if (!alive()) return null;
    let S = null; if (sk) try { const p = await pose(); S = []; for (let j = 0; j < fr.length; j++) { if (!alive()) return null; res = null; await p.send({ image: fr[j].c }); if (noGL) { noGL = 0; P = null; throw Error('WebGL が使えない'); } const l = res?.poseLandmarks, f = fr[j]; if (l) S.push({ f, ms: Math.round((f.t - th) * 1000), l: l.map(a => [f.x + a.x * f.n, f.y + a.y * f.n, a.visibility]) }); onP?.(.48 + .5 * j / fr.length); if (gate) await gate(); else if (j % 4 === 3) await new Promise(r => setTimeout(r)); } } catch (e) { console.warn('[form]', e); fm.no = 1; }
    if (S && S.length > 20) body(fm, S, M, cam, A.proj); else fm.no = 1;
    if (fm.rl != null) fm.dev = stone(pt, clamp(at(pt, fm.rl)[0], 330, HOG))?.dev ?? fm.dev; // 石のぶれは、手を離すまで
    window.WOB?.clean({ cam, pt, fm });
    // 大事な場面の絵
    const tk = k ?? th - 4.9, he = rec.he ?? th - .055, tm = { set: tk - .8, kick: tk, go: tk + .8, tee: he - (rec.tee || 3.3), rel: th + (fm.rl != null ? fm.rl : -300) / 1000, hog: he + .045 }, pics = PH.map(([n]) => { const f = fr.reduce((p, c) => Math.abs(c.t - tm[n]) < Math.abs(p.t - tm[n]) ? c : p), c = document.createElement('canvas'), big = n === 'rel'; c.width = c.height = big ? 320 : 260; used.push(c); if (big) { c.getContext('2d').drawImage(f.c, 0, 0); fm.pm = Math.round((f.t - th) * 1000); fm.bx = [f.x, f.y, f.n].map(x => +x.toFixed(1)); } else c.getContext('2d').drawImage(f.c, 20, 6, 300, 300, 0, 0, 260, 260); return c.toDataURL('image/jpeg', big ? .85 : .72); }); fm.ph = PH.map(([n]) => Math.round((tm[n] - th) * 1000));
    g.putImageData(new ImageData(out, W, H), 0, 0); const strobe = full.toDataURL('image/jpeg', .8); onP?.(1); return { fm, pics, strobe, top: gp.top };
  } finally { A.shut(v); A.free(...used); } }

const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], w = [c[0] - b[0], c[1] - b[1]]; return Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / (hyp(...u) * hyp(...w) || 1), -1, 1)) * 180 / Math.PI; };
/* 撮る場所と体の数字（12/29 本人「動画分析は撮る位置によって数値が変わっちゃないかな、左からとるか右からとるかで変わっちゃうんかな」）
   体の点は、石の通り道の上に立てた面へ写して計る。体は石の真上に無いので、カメラの場所が変わると、同じ形でも数字が動く（頭は左右で約5cm、肩のかたむきは約20cm）。
   そこで、体の点ごとの「石の道からの横のずれ」のふつうの値 OFF（cm。投げる腕と反対の方が＋。12/25の本物の2投を立体に直して出した）を使い、いつもの場所 STD（ホグラインの1.54m先、投げる腕の側へ2.37m、高さ1.33m）から撮った時の数字に直す。STD から撮った投球の数字は、1つも変わらない */
const STD = [7.94, 2.37, 1.33], OFF = { 0: 9, 11: 29, 12: -5, 13: 47, 14: -11, 15: 64, 16: -2, 23: 21, 24: 0, 25: 14, 26: 2, 27: 10, 28: 6, 31: 7, 32: 8 }, SW = { 0: 0, 11: 12, 12: 11, 13: 14, 14: 13, 15: 16, 16: 15, 23: 24, 24: 23, 25: 26, 26: 25, 27: 28, 28: 27, 31: 32, 32: 31 };
const nside = (M, u, v, X, Y, k, R) => { const cy = R ? -STD[1] : STD[1], o = (R ? OFF[k] : -OFF[SW[k]]) / 100, [dx, h] = side(M, u, v, X, Y + o), t = (Y - cy) / (Y + o - cy); return [(STD[0] + t * (X + dx / 100 - STD[0]) - X) * 100, (STD[2] + t * (h / 100 - STD[2])) * 100]; };
// 撮った場所: x ホグラインから先へcm、y センターラインから横へcm（投げる人の左が＋）、h 高さcm。c は 0 投げる腕の側（全部出せる）・1 反対の側（ひざ・ひじ・肩・前足は出さない）・2 真ん中に近すぎる、または低すぎる（体の数字は出さない）
const kind3 = (y, h, L) => Math.abs(y) < 140 || h < 75 ? 2 : (y < 0) !== !!L ? 0 : 1, spot = (cam, L) => { if (!cam) return null; const x = Math.round((cam[1] - 6.401) * 100), y = Math.round(cam[2] * 100), h = Math.round(cam[3] * 100); return { x, y, h, c: kind3(y, h, L) }; };
// 出せない数字を消す（まちがった数字を出すより、何も出さない）
const hush = (fm, cam) => { const s = spot(cam, fm.hand === 'L'); if (!s || !fm.hand || !s.c) return s; fm.knee = fm.elb = null; if (s.c === 2) fm.head = fm.back = fm.sink = null; return s; };
// 画面の点を、石の通り道の上に立てた面へ写す（横から見た形になる）。戻りは 石からの前後 cm, 高さ cm
function side(M, u, v, X, Y) { const a = M[0][0] - u * M[2][0], b = M[0][2] - u * M[2][2], c = M[1][0] - v * M[2][0], d = M[1][2] - v * M[2][2], e = -((M[0][1] - u * M[2][1]) * Y + M[0][3] - u * M[2][3]), f = -((M[1][1] - v * M[2][1]) * Y + M[1][3] - v * M[2][3]), D = a * d - b * c; return [((e * d - b * f) / D - X) * 100, (a * f - e * c) / D * 100]; }
function body(fm, S, M, cam, proj) {
  // 投げる手: 取っ手に近いほう
  const near = S.filter(s => s.ms > -2600 && s.ms < -500), dist = (s, w) => { const q = proj(M, s.f.X / 100, s.f.Y / 100, .2), n = w === 16 ? [16, 18, 20, 22] : [15, 17, 19, 21], h = [0, 1].map(c => n.reduce((a, k) => a + s.l[k][c], 0) / 4), z = cam[0] / q[2]; return [(h[0] - q[0]) / z, (h[1] - q[1]) / z]; }; if (near.length < 8) { fm.no = 1; return; }
  const r = med(near.map(s => hyp(...dist(s, 16)))), l = med(near.map(s => hyp(...dist(s, 15)))), hand = r <= l ? 16 : 15; if (Math.min(r, l) > .3) { fm.no = 1; return; } fm.hand = hand === 16 ? 'R' : 'L'; if (Math.max(r, l) < .2) fm.mix = 1; /* ほかの人の体が混じっている */ const rt = hand === 16, sh = rt ? 12 : 11, el = rt ? 14 : 13, hp = rt ? 24 : 23, kn = rt ? 26 : 25, an = rt ? 28 : 27;
  // 前後3つの真ん中の値で、飛びを消す
  const Q = S.map((s, i) => { const w = S.slice(Math.max(0, i - 1), i + 2); return { ms: s.ms, X: s.f.X, Y: s.f.Y, p: PTS.map(k => [0, 1].map(c => med(w.map(a => a.l[k][c] - (a.f.x - s.f.x) - (a.f.n - s.f.n) / 2)))) }; }), one = S.map(s => ({ ms: s.ms, z: PTS.map(k => nside(M, s.l[k][0], s.l[k][1], s.f.X / 100, s.f.Y / 100, k, rt)) })); fm.nv = 1;
  // 手を離した時刻: 手と取っ手の間が、握っている時より5cm開いたままになる所
  const D = S.filter(s => s.ms > -1150 && s.ms <= 40).map(s => [s.ms, ...dist(s, hand)]), b = [1, 2].map(c => med(D.filter(d => d[0] < -600).map(d => d[c]))), gp = D.map(d => hyp(d[1] - b[0], d[2] - b[1])), gs = gp.map((_, i) => med(gp.slice(Math.max(0, i - 1), i + 2))); let i = gs.length - 1; if (gs[i] > .06) { while (i > 0 && gs[i - 1] > .05) i--; if (i > 0) { const f = clamp((.05 - gs[i - 1]) / Math.max(.001, gs[i] - gs[i - 1]), 0, 1); fm.rl = Math.round(D[i - 1][0] + (D[i][0] - D[i - 1][0]) * f); } }
  if (fm.rl != null && st1(fm, S)) fm.gap = Math.round(HOG - R - at(S.map(s => [s.ms, s.f.X, s.f.Y]), fm.rl)[0]);
  const win = one.filter(o => o.ms > -1050 && o.ms < Math.min(-300, (fm.rl ?? -300) + 40)), zs = k => win.map(o => o.z[IX[k]]); if (win.length > 4) {
    fm.head = Math.round(med(zs(0).map(z => z[1]))); fm.knee = Math.round(med(win.map(o => ang(o.z[IX[hp]], o.z[IX[kn]], o.z[IX[an]])))); fm.elb = Math.round(med(win.map(o => ang(o.z[IX[sh]], o.z[IX[el]], o.z[IX[hand]])))); fm.back = Math.round(med(win.map(o => { const s = [0, 1].map(c => (o.z[IX[11]][c] + o.z[IX[12]][c] - o.z[IX[23]][c] - o.z[IX[24]][c]) / 2); return Math.atan2(s[1], s[0]) * 180 / Math.PI; })));
    const hs = one.filter(o => o.ms > -3000 && o.ms < -300).map(o => o.z[0][1]), hm = hs.map((_, i) => med(hs.slice(Math.max(0, i - 2), i + 3))); if (hm.length > 8) fm.sink = Math.round(hm[0] - hm.at(-1));
    fm.sd = PTS.map((_, k) => [0, 1].map(c => Math.round(med(win.slice(-7).map(o => o.z[k][c]))))); }
  hush(fm, cam);
  // 骨組みを動画に重ねる分（1000分のいくつかで残す）
  fm.sk = Q.filter((_, i) => S[i].ms < -1100 || i % 2 === 0).map(q => [q.ms, q.p.flatMap(p => [Math.round(p[0] / W * 1000), Math.round(p[1] / fm.H * 1000)])]); }
const st1 = (fm, S) => S.length > 0;

// 取っ手の回り方を調べて fm に入れる。fm.bt が undefined ならまだ調べていない、null なら調べたがはっきりしない。u は動画のアドレスか、開いてある動画
async function grip(u, f, alive = () => true) { const A = AKI, own = typeof u === 'string' || Array.isArray(u), v = own ? await A.open(u) : u; try { const q = await A.turnOf(v, f.pt.map(a => [f.th + a[0] / 1000, 1, a[1] / 100, a[2] / 100]), A.camM(f.cam, f.fm.H || 720), f.cam[0], f.th, alive); if (!alive()) return false; const b0 = q?.bt, b = b0 && b0.w ? b0 : null; if (own && b?.dt) for (const k of ['th', 'he', 'tb', 'k']) if (f[k] != null) f[k] = +(f[k] - b.dt).toFixed(3); // 石の時刻を、この動画に合わせ直す
  if (q && q.r) f.fm.tn = [q.r, Math.round(q.z * 1000), q.a, q.w]; f.fm.bt = b ? [b.t0, b.t1, b.a, b.w, Math.round(b.z * 100), Math.round(b.s * 100)] : null; f.fm.cc = b0?.cc?.length > 14 ? b0.cc.flat() : null; f.fm.ft = q?.foot?.ft || null; f.fm.fp = q?.foot?.fp || null; if (q?.foot?.top) f.top = q.foot.top; return true; } finally { if (own) A.shut(v); } }

return { run, grip, stone, speeds, at, smooth, side, nside, spot, kind3, hush, PH, PTS, IX, BONES, HOG };
})();
