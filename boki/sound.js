/* 音は全部その場で作る（ファイル無し）。祭りばやし風の曲が、コンボで厚くなる */
const SND = (() => {
  let C = null, out, mus, sfx, noiseBuf, on = true, step = 0, next = 0, timer = 0, bpm = 126, heat = 0, fever = false, playing = false, duck = 0;
  const init = () => {
    if (C) { if (C.state !== 'running') C.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { C = new A({ latencyHint: 'interactive' }); } catch (e) { return; }
    out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(C.destination);
    mus = C.createGain(); mus.gain.value = .5; mus.connect(out); sfx = C.createGain(); sfx.gain.value = .9; sfx.connect(out);
    noiseBuf = C.createBuffer(1, C.sampleRate * .6, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    C.resume().catch(() => { }); next = C.currentTime + .05; timer = setInterval(tick, 40);
  };
  const ok = () => C && on && C.state === 'running';
  const osc = (dst, type, f0, f1, t, dur, g, a = .003) => { const o = C.createOscillator(), v = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v); v.connect(dst); o.start(t); o.stop(t + dur + .02); };
  const noi = (dst, t, dur, g, type, f0, f1, q = 1) => { const s = C.createBufferSource(), f = C.createBiquadFilter(), v = C.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(v); v.connect(dst); s.start(t, Math.random() * .2, dur + .02); };
  /* よなぬき音階（レミソラド） */
  const SC = [0, 2, 4, 7, 9], nt = (n, base = 392) => base * Math.pow(2, (SC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  const LEAD = [4, -1, 5, 4, 3, -1, 2, -1, 3, 3, 4, 3, 2, 0, -1, -1, 4, -1, 5, 7, 6, -1, 5, -1, 4, 5, 4, 3, 2, -1, 3, -1, 2, -1, 3, 4, 5, -1, 4, -1, 3, 2, 3, 0, 2, -1, -1, -1, 7, -1, 6, 5, 6, -1, 4, -1, 5, 4, 3, 2, 3, -1, -1, 5];
  const BASS = [0, 0, 3, 3, 1, 1, 2, 2];
  const taiko = (t, g = .9, f = 150) => { osc(mus, 'sine', f, 48, t, .22, g); noi(mus, t, .03, g * .35, 'lowpass', 1400); };
  const kan = (t, g = .3) => { osc(mus, 'triangle', 1180, 1150, t, .07, g); osc(mus, 'triangle', 1790, 1760, t, .05, g * .5); };
  const tick = () => {
    if (!ok()) { if (C) next = Math.max(next, C.currentTime + .05); return; } if (next < C.currentTime - .3) next = C.currentTime + .05;
    while (next < C.currentTime + .14) {
      const s = step % 64, b = s % 16, t = next + (s % 2 ? .012 : 0), q = 60 / (fever ? bpm * 1.18 : bpm) / 4;
      if (playing) {
        if (b === 0 || b === 6 || b === 10 || (fever && b % 4 === 0)) taiko(t, b ? .55 : .8);
        if (b === 4 || b === 12) noi(mus, t, .09, heat > .15 || fever ? .34 : .16, 'highpass', 1800);
        if (heat > .1 && b % 2 === 0) noi(mus, t, .03, .12, 'highpass', 7000);
        if (heat > .55 || fever) { if (b % 4 === 2 || b === 15) kan(t, .2); if (b % 2) noi(mus, t, .02, .08, 'highpass', 9000); }
        if (b % 4 === 0 || (heat > .3 && b % 4 === 3)) { const r = BASS[Math.floor(s / 8)]; osc(mus, 'square', nt(r, 98), nt(r, 98), t, q * 1.7, .17); }
        const L = LEAD[s]; if (L >= 0 && (heat > .25 || fever || s % 32 < 16)) { osc(mus, 'triangle', nt(L), nt(L) * 1.004, t, q * 2.2, heat > .25 || fever ? .26 : .15); if (heat > .7 || fever) osc(mus, 'square', nt(L + (fever ? 5 : 2)), nt(L + (fever ? 5 : 2)), t, q * 1.2, .07); }
      }
      next += q; step++;
    }
  };
  const S = f => (...a) => { if (ok()) f(C.currentTime, ...a); };
  /* iPhoneのふるえ: スイッチ部品を押すと鳴る「コツ」を借りる。だめな端末では何も起きない */
  let hap = null; const buzz = p => { try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!hap) { hap = document.createElement('label'); hap.setAttribute('aria-hidden', 'true'); hap.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); } hap.click(); } catch (e) { } };
  return {
    init, buzz, get on() { return on; }, set(v) { on = v; if (!C) return; if (v) C.resume().catch(() => { }); else C.suspend().catch(() => { }); },
    sleep(v) { if (!C) return; if (v) C.suspend().catch(() => { }); else if (on) C.resume().catch(() => { }); },
    play(v) { playing = v; }, heat(v) { heat = v; }, fever(v) { fever = v; if (v && ok()) { step = 48; } }, speed(v) { bpm = v; },
    grab: S(t => { osc(sfx, 'sine', 520, 700, t, .05, .12); }),
    fling: S(t => { noi(sfx, t, .14, .22, 'bandpass', 600, 3200, 1.4); }),
    land: S((t, n) => { osc(sfx, 'sine', 170, 60, t, .16, .7); noi(sfx, t, .04, .4, 'lowpass', 2500); osc(sfx, 'triangle', nt(n, 523), nt(n, 523), t + .01, .2, .3); osc(sfx, 'sine', nt(n, 1046), nt(n, 1046), t + .01, .28, .14); }),
    boom: S((t, n) => { osc(sfx, 'sine', 220, 38, t, .42, 1); noi(sfx, t, .25, .5, 'lowpass', 3200, 200); osc(sfx, 'sawtooth', 200, 1500, t + .02, .3, .12); [0, 2, 4, 7].forEach((k, i) => osc(sfx, 'square', nt(n + k, 523), nt(n + k, 523), t + .03 + i * .045, .16, .11)); noi(sfx, t + .05, .5, .12, 'bandpass', 500, 5000, 2); }),
    coin: S((t, i) => { const k = t + i * .045; osc(sfx, 'square', 1318, 1318, k, .05, .07); osc(sfx, 'square', 1975, 1975, k + .04, .16, .07); }),
    pin: S(t => { for (const [f, d] of [[1318.5, 0], [1046.5, .13]]) { osc(sfx, 'sine', f, f, t + d, .34, .3); osc(sfx, 'triangle', f * 2, f * 2, t + d, .16, .07); } }),
    miss: S(t => { osc(sfx, 'sawtooth', 190, 70, t, .32, .4); osc(sfx, 'square', 143, 60, t, .3, .22); noi(sfx, t, .12, .5, 'lowpass', 900); }),
    pick: S(t => { [0, 3, 5].forEach((k, i) => osc(sfx, 'triangle', nt(k, 659), nt(k, 659), t + i * .06, .18, .28)); }),
    key: S(t => { osc(sfx, 'square', 880, 860, t, .03, .1); noi(sfx, t, .015, .14, 'highpass', 3000); }),
    fever0: S(t => { for (let i = 0; i < 14; i++) osc(sfx, 'square', nt(i, 330), nt(i, 330), t + i * .035, .1, .13); noi(sfx, t, .7, .3, 'bandpass', 300, 8000, 1.5); taiko(t + .5, 1); }),
    grow: S(t => { [0, 2, 4, 5, 7, 9, 10].forEach((k, i) => { osc(sfx, 'triangle', nt(k, 392), nt(k, 392), t + i * .08, .35, .3); osc(sfx, 'square', nt(k, 196), nt(k, 196), t + i * .08, .2, .08); }); taiko(t + .6, 1, 190); }),
    fall: S(t => { osc(sfx, 'sawtooth', 700, 60, t, 1.1, .3); noi(sfx, t + .9, .6, .7, 'lowpass', 1500, 100); osc(sfx, 'sine', 90, 30, t + .9, .6, .9); }),
    oni: S(t => { osc(sfx, 'sawtooth', 82, 74, t, .7, .35, .08); osc(sfx, 'sawtooth', 123, 110, t + .02, .7, .25, .08); taiko(t, 1, 110); taiko(t + .25, 1, 110); taiko(t + .5, 1, 110); }),
    luck: S(t => { for (let i = 0; i < 8; i++) osc(sfx, 'triangle', nt(i + 4, 784), nt(i + 4, 784), t + i * .05, .2, .2); }),
    tick: S(t => { osc(sfx, 'square', 1200, 1200, t, .03, .12); }),
    state: () => C && C.state
  };
})();
