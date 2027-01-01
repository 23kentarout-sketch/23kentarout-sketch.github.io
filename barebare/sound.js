// 声は先に録ったMP3（a/a日.js）。効果音はその場で作る
(() => {
window.A = window.A || {};
let ac, el, mode = 'el', cur = null, unlocked = false; const urls = {}, packs = {};
const VER = window.VER || '';
window.pack = d => packs[d] || (packs[d] = new Promise(ok => { const s = document.createElement('script'); s.src = `a/a${d}.js${VER}`; s.onload = () => ok(true); s.onerror = () => { delete packs[d]; ok(false); }; document.head.append(s); }));
const dayOf = id => id.startsWith('sys') ? 0 : +id.slice(1).split('_')[0];
const bytes = id => { const b = atob(A[id]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const url = id => urls[id] || (urls[id] = URL.createObjectURL(new Blob([bytes(id)], { type: 'audio/mpeg' })));
window.unlock = () => {
  if (!ac) { const X = window.AudioContext || window.webkitAudioContext; if (X) ac = new X(); try { navigator.audioSession.type = 'playback'; } catch (e) {} }
  if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); }
  if (!unlocked && !cur && A.sys2) { unlocked = true; el.src = url('sys2'); el.volume = 0; const p = el.play(); p && p.then(() => { if (!cur) { el.pause(); } el.volume = 1; }).catch(e => { if (!e || e.name !== 'AbortError') unlocked = false; el.volume = 1; }); }
};
window.hush = () => { if (cur) { const c = cur; cur = null; c(); } };
window.setVoiceMode = m => { mode = m; };
// 1本鳴らす。終わりまで待てる。鳴らなければ false
window.say = async id => {
  hush(); if (!await pack(dayOf(id)) || !A[id]) return false;
  if (window.FASTVOICE) return true;
  return new Promise(async ok => {
    let done = false, t, src; const end = v => { if (done) return; done = true; clearTimeout(t); if (cur === stop) cur = null; const dead = window._dead; try { mode === 'el' ? el.pause() : src && src.stop(); } catch (e) {} if (!dead) ok(v); };
    const stop = () => end(null); cur = stop; unlock();
    if (mode === 'ac') { try { const buf = await ac.decodeAudioData(bytes(id).buffer); if (done) return; src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.onended = () => end(true); src.start(); t = setTimeout(() => end(true), buf.duration * 1000 + 800); } catch (e) { end(false); } return; }
    el.onended = () => end(true); el.onerror = () => end(false); el.volume = 1; el.src = url(id); t = setTimeout(() => end(true), 30000);
    try { await el.play(); } catch (e) { if (e && e.name !== 'AbortError') end(false); }
  });
};
// 効果音
const vol = () => (window.S && S.set && S.set.sfx === 0 ? 0 : 1);
const tone = (f, d, o = {}) => { if (!ac || !vol()) return; const t = ac.currentTime + (o.at || 0), g = ac.createGain(), s = ac.createOscillator(); s.type = o.w || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .16, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(ac.destination); s.start(t); s.stop(t + d + .05); };
const noise = (d, o = {}) => { if (!ac || !vol()) return; const t = ac.currentTime + (o.at || 0), b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = o.q || 2; f.frequency.setValueAtTime(o.f || 400, t); f.frequency.exponentialRampToValueAtTime(o.to || 2400, t + d); g.gain.setValueAtTime(o.v || .2, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(ac.destination); s.start(t); };
const sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
window.sfx = {
  tap: () => tone(620, .06, { v: .07 }),
  stamp: () => { tone(150, .16, { w: 'square', v: .14, to: 60 }); noise(.08, { f: 900, to: 300, v: .22 }); },
  good: n => { const k = 440 * 2 ** (sc[Math.min(n || 0, 10)] / 12); tone(k, .12); tone(k * 1.5, .18, { at: .07 }); },
  pin: n => { const k = n ? 2 ** (sc[Math.min(n, 10)] / 24) : 1; tone(1319 * k, .16, { v: .17, w: 'sine' }); tone(1047 * k, .42, { at: .15, v: .17, w: 'sine' }); },
  bu: () => { tone(130, .17, { w: 'sawtooth', v: .13 }); tone(130, .42, { w: 'sawtooth', v: .13, at: .22 }); },
  bust: () => { noise(.12, { f: 2500, to: 500, v: .3 }); tone(900, .35, { w: 'sawtooth', to: 120, v: .12 }); tone(1300, .1, { at: .12, v: .1 }); },
  suck: () => { noise(.5, { f: 250, to: 4200, v: .22, q: 3 }); tone(180, .45, { to: 1500, v: .09, w: 'sine' }); tone(1700, .07, { at: .46, v: .14 }); },
  bad: () => { tone(210, .18, { w: 'square', v: .08, to: 150 }); tone(150, .28, { w: 'square', v: .08, at: .14, to: 100 }); },
  peel: () => { noise(.3, { f: 700, to: 3000, v: .26 }); tone(330, .2, { at: .1, to: 660 }); },
  boom: () => { noise(.7, { f: 180, to: 60, v: .5, q: .7 }); tone(110, .6, { w: 'sawtooth', to: 40, v: .2 }); [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), .3, { at: .25 + i * .07, v: .12 })); },
  slide: () => noise(.12, { f: 600, to: 1500, v: .1 }),
  fan: () => [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(523 * 2 ** (s / 12), i > 5 ? .6 : .16, { at: i * .1, v: .14 })),
  gold: () => [0, 7, 12, 16, 19, 24].forEach((s, i) => tone(784 * 2 ** (s / 12), .25, { at: i * .06, v: .1, w: 'sine' }))
};
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else if (ac && ac.state !== 'running') ac.resume().catch(() => {}); });
})();
