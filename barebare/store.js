// 記録。この端末に残し、claude.ai の中では本人だけの置き場にも残す。
// 外のページへ移す時は window.CLOUD = { get: async () => state|null, put: async state => {} } を先に置けば、そのまま使える。
(() => {
const K = 'barebare1';
const fresh = () => ({ v: 1, at: 0, day: 1, cur: null, it: {}, sp: {}, log: {}, later: [], set: { sfx: 1, mute: 0, voice: 'el' }, seen: {}, gold: {}, wpm: [], deco: 0, combo: 0, best: 0 });
window.S = fresh();
try { const t = localStorage.getItem(K); if (t) S = Object.assign(fresh(), JSON.parse(t)); } catch (e) {}
let cloud = null, tm = null, busy = false, ready = false;
const put = async () => { if (!cloud || !ready || busy) return; busy = true; const at = S.at; try { await cloud.put(JSON.parse(JSON.stringify(S))); } catch (e) {} busy = false; if (S.at !== at) later(); };
const later = () => { clearTimeout(tm); tm = setTimeout(put, 2500); };
window.save = () => { S.at = Date.now(); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} later(); };
window.wipe = () => { const set = S.set; S = Object.assign(fresh(), { set }); save(); };
window.cloudState = () => (cloud ? 'on' : 'off');
const claudeCloud = async () => {
  if (!window.claude || !claude.use) return null; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return null;
  const id = await user.id(); if (!id) return null; const ref = db.doc(`data/users/${id}/save`);
  return { get: async () => { const s = await ref.get(); if (s.metadata && s.metadata.fromCache && !s.exists) throw 0; return s.exists ? JSON.parse(s.data().json) : null; }, put: st => ref.set({ json: JSON.stringify(st), at: st.at }) };
};
(async () => { try { cloud = window.CLOUD || await claudeCloud(); if (!cloud) return; const r = await cloud.get(); ready = true; if (r && r.at > S.at && !window.PLAYING) { S = Object.assign(fresh(), r); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} window.onLoaded && onLoaded(); } else if (S.at) later(); } catch (e) { cloud = null; } })();
})();
