/* 1投の通信簿: 1投の動きを重ねた写真に、秒・体と石の数字・止まった場所をそえて、1枚の絵にする。
   教わる人に見せる、LINEで送る、前の月の自分とくらべる、のに使う。出ていない数字は書かない。
   使い方: AKCARD.tiles(数字の控え1投, 全部の控え) → くらべた札。AKCARD.image({ src, day, who, kind, sec, ok, tiles, land, say }) → 絵 */
window.AKCARD = (() => { 'use strict';
const FF = '"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif', NF = '"Big Shoulders Display","Arial Narrow",sans-serif', W = 1080;
// 札にする順。4つまで
const KS = ['h', 'dc', 'g', 'd', 'ff', 'v'];
const tiles = (e, L) => !window.AKFOC ? [] : KS.map(k => { let x = null; try { x = AKFOC.look(k, e, L); } catch { } return x && { n: AKFOC.F[k].n, t: x.t, s: x.s || '', ok: x.ok }; }).filter(Boolean).slice(0, 4);
// 止まった場所の小さい図。p = [右が+のcm, 手前が+のcm]。図の外なら、はしに置く
function house(g, x, y, r, p) { const k = r / 230; g.save(); g.beginPath(); g.rect(x - r, y - r, r * 2, r * 2); g.clip(); g.fillStyle = '#eef3f6'; g.fillRect(x - r, y - r, r * 2, r * 2);
  for (const [q, c] of [[182.9, '#3f8f5c'], [121.9, '#eef3f6'], [61, '#c8434a'], [15.2, '#eef3f6']]) { g.beginPath(); g.arc(x, y, q * k, 0, 7); g.fillStyle = c; g.fill(); }
  g.strokeStyle = '#5b6b78'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
  const m = 214, c = v => Math.max(-m, Math.min(m, v)), sx = x + c(p[0]) * k, sy = y + c(p[1]) * k; g.beginPath(); g.arc(sx, sy, 16 * k, 0, 7); g.fillStyle = '#ffc629'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#14181c'; g.stroke(); g.restore(); }
const fit = (g, s, w, size, wt) => { do { g.font = `${wt} ${size}px ${FF}`; } while (g.measureText(s).width > w && --size > 18); return size; };
async function image(o) {
  const i = new Image(); i.src = o.src; await i.decode(); if (document.fonts?.load) await Promise.race([Promise.all([document.fonts.load(`800 90px ${NF}`, '4.12'), document.fonts.load(`900 40px ${FF}`, o.who + '秒')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const ph = Math.round(W * i.naturalHeight / i.naturalWidth), T = o.tiles || [], land = o.land && o.land.p, side = land ? 330 : 0, rows = Math.ceil(T.length / 2), gH = Math.max(rows * 150, land || o.say ? 316 : 0), c = document.createElement('canvas'); c.width = W; c.height = ph + 206 + (gH ? gH + 20 : 0) + 56;
  const g = c.getContext('2d'); if (!g) return null; g.textBaseline = 'alphabetic'; g.fillStyle = '#12161a'; g.fillRect(0, 0, W, c.height); g.drawImage(i, 0, 0, W, ph);
  // 秒と名前
  let x = 40; const y = ph + 148; if (o.sec) { g.fillStyle = '#ffc629'; g.font = `800 132px ${NF}`; g.fillText(o.sec, x, y); x += g.measureText(o.sec).width + 10; g.font = `900 38px ${FF}`; g.fillText('秒', x, y); x += 72; }
  g.fillStyle = '#fff'; const w = W - x - (o.ok != null ? 250 : 40); fit(g, o.who, w, 44, 900); g.fillText(o.who, x, y - 46); g.fillStyle = '#b9c7d2'; const l = [o.day, o.kind].filter(Boolean).join('　'); fit(g, l, w, 30, 700); g.fillText(l, x, y);
  if (o.ok != null) { const t = o.ok === 1 ? '決まった' : 'ダメ'; g.font = `900 34px ${FF}`; const q = g.measureText(t).width + 44; g.fillStyle = o.ok === 1 ? '#35b277' : '#5b6b78'; g.beginPath(); g.roundRect ? g.roundRect(W - 40 - q, y - 70, q, 62, 31) : g.rect(W - 40 - q, y - 70, q, 62); g.fill(); g.fillStyle = '#fff'; g.fillText(t, W - 40 - q + 22, y - 27); }
  // 数字の札
  const y0 = ph + 206, wT = land ? W - 80 - side - 20 : W - 80, cw = (wT - 16) / 2; T.forEach((t, n) => { const tx = 40 + (n % 2) * (cw + 16), ty = y0 + Math.floor(n / 2) * 158; g.fillStyle = '#1e262d'; g.fillRect(tx, ty, cw, 146); g.fillStyle = '#a6b5c0'; fit(g, t.n, cw - 40, 26, 700); g.fillText(t.n, tx + 20, ty + 40); g.fillStyle = '#fff'; fit(g, t.t, cw - 40, 46, 900); g.fillText(t.t, tx + 20, ty + 92); if (t.s) { g.fillStyle = t.ok ? '#7fe0a8' : '#ffd98a'; fit(g, t.s, cw - 40, 24, 700); g.fillText(t.s, tx + 20, ty + 128); } });
  if (land) { const r = 130, hx = W - 40 - side / 2, hy = y0 + r; house(g, hx, hy, r, land); g.fillStyle = '#fff'; const s = '止まった場所'; g.textAlign = 'center'; g.font = `700 24px ${FF}`; g.fillStyle = '#a6b5c0'; g.fillText(s, hx, y0 + r * 2 + 28); g.fillStyle = '#fff'; fit(g, o.say, side, 26, 900); g.fillText(o.say, hx, y0 + r * 2 + 60); g.textAlign = 'left'; }
  g.fillStyle = '#7d8d99'; g.font = `500 22px ${FF}`; g.fillText('つぎの1投　数字は、自分の投球どうしをくらべるための目安', 40, c.height - 22);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .88)); }
return { tiles, image, KS }; })();
