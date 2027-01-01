/* 電波が無くても開けるようにする係を入れる。新しい版が来たら、はじめの画面にいる時に入れかえる */
(() => { 'use strict'; const S = navigator.serviceWorker; if (!S || !/^https?:$/.test(location.protocol)) return; const had = !!S.controller; let nw = false, done = false;
  const go = () => { const g = window.__g; if (!nw || done || !g || g.G || g.paused || /[#&]state=/.test(location.hash)) return; done = true; location.reload(); };
  S.addEventListener('controllerchange', () => { if (had) { nw = true; go(); } }); setInterval(go, 1500); S.register('sw.js', { updateViaCache: 'none' }).then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); }); }).catch(() => { }); })();
