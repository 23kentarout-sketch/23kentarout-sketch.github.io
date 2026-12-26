// つぎの1投: グループLINEのボットの中身。サイトの見本トークと、本物のLINE（Apps Script）の両方で、このまま使う
// S = { n: 人数, p: {LINEのID: [番号, 名前]}, ev: [{i, d, a, b, w, s, m, v: {番号: y/m/n}}], t: 今日の投球, off: お知らせを止める, c: 通し番号 }
var BOT = (function () {
  var BL = '#0a4fc4', RD = '#cf2030', GR = '#5b6b7d', V = { y: '参加', m: '未定', n: '不参加' };
  var z = function (n) { return ('0' + n).slice(-2); }, ymd = function (d) { return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  var day = function (s, long) { var d = new Date(s + 'T12:00:00'), w = '日月火水木金土'[d.getDay()]; return long ? (d.getMonth() + 1) + '月' + d.getDate() + '日（' + w + '）' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + w + '）'; };
  var add = function (now, n) { return new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 12); }, when = function (e) { return e.a ? e.a + (e.b ? 'から' + e.b : 'から') : ''; }, place = function (e) { return [e.w, e.s && e.s + 'シート'].filter(Boolean).join('　'); };
  var T = function (text, o) { return Object.assign({ type: 'text', text: String(text), wrap: true }, o); }, flex = function (alt, body, foot, size) { var b = { type: 'bubble', size: size || 'kilo', body: { type: 'box', layout: 'vertical', spacing: 'sm', contents: body } }; if (foot) b.footer = { type: 'box', layout: 'vertical', spacing: 'sm', contents: foot }; return { type: 'flex', altText: alt.slice(0, 390), contents: b }; };
  var btn = function (label, data, main) { return { type: 'button', style: main ? 'primary' : 'secondary', color: main ? BL : undefined, height: 'sm', action: { type: 'postback', label: label, data: data } }; }, clean = function (o) { return JSON.parse(JSON.stringify(o)); };

  // 「1/10 19時〜21時 どうぎん C 1人1000円」を読む。1行に1つずつ、何日分でも
  function parse(text, now) {
    var out = [], cur = null; text.normalize('NFKC').replace(/^【?予定】?/, '').split(/\n/).forEach(function (l) {
      l = l.trim(); if (!l) return; var lab = l.match(/^(場所|メモ|シート)\s*:\s*(.*)$/); if (lab && cur) { if (lab[1] === 'メモ') cur.m = lab[2].slice(0, 80); else rest(cur, lab[2], lab[1] === '場所'); return; }
      var d = null, m = l.match(/(?:(\d{4})[\/年-])?(\d{1,2})[\/月](\d{1,2})日?\s*(?:\([日月火水木金土・祝]+\))?/), r = l.match(/今日|明日|あした|明後日|あさって/);
      if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) { var y = m[1] ? +m[1] : now.getFullYear(), q = new Date(y, m[2] - 1, +m[3], 12); if (q.getMonth() !== m[2] - 1) return; if (!m[1] && q < add(now, -1)) q = new Date(y + 1, m[2] - 1, +m[3], 12); d = ymd(q); l = l.replace(m[0], ' '); }
      else if (r) { d = ymd(add(now, r[0] === '今日' ? 0 : /明日|あした/.test(r[0]) ? 1 : 2)); l = l.replace(r[0], ' '); }
      if (!d) { if (cur) cur.m = (cur.m ? cur.m + ' ' : '') + l.slice(0, 80); return; }
      cur = { d: d, a: '', b: '', w: '', s: '', m: '' }; out.push(cur);
      var H = '(\\d{1,2})(?::(\\d{2})|時(半|(\\d{1,2})分)?)?', t = l.match(new RegExp(H + '\\s*(?:-|~|〜|ー|–|から)\\s*' + H + '(?:まで)?')) || l.match(/(\d{1,2})(?::(\d{2})|時(半|(\d{1,2})分)?)(?:から|~|〜)?/);
      if (t) { var hm = function (k) { return t[k] == null || +t[k] > 24 ? '' : z(+t[k]) + ':' + (t[k + 1] || (t[k + 2] === '半' ? '30' : z(+(t[k + 3] || 0)))); }; cur.a = hm(1); cur.b = t.length > 6 ? hm(5) : ''; l = l.replace(t[0], ' '); }
      rest(cur, l, false);
    }); return out;
  }
  function rest(e, l, only) { var s = l.match(/([A-Za-z])\s*シート/) || l.match(/(?:^|\s)([A-Ha-h])(?=\s|$)/); if (s) { e.s = s[1].toUpperCase(); l = l.replace(s[0], ' '); } var w = l.trim().split(/\s+/).filter(Boolean); if (!w.length) return; if (only) { e.w = w.join(' ').slice(0, 40); return; } e.w = w.shift().slice(0, 40); if (w.length) e.m = w.join(' ').slice(0, 80); }

  var names = function (S, e, k) { return Object.keys(S.p).map(function (u) { return S.p[u]; }).filter(function (p) { return e.v[p[0]] === k; }).map(function (p) { return p[1]; }); };
  var tally = function (S, e) { return ['y', 'm', 'n'].map(function (k) { var a = names(S, e, k); return a.length ? V[k] + a.length + '人：' + a.join('、') : ''; }).filter(Boolean); };
  var gcal = function (e) { var f = function (h) { return e.d.replace(/-/g, '') + 'T' + (h || '00:00').replace(':', '') + '00'; }; return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('カーリング練習') + '&dates=' + f(e.a) + '/' + f(e.b || e.a) + '&ctz=Asia/Tokyo&location=' + encodeURIComponent(place(e)) + '&details=' + encodeURIComponent(e.m || ''); };
  function card(S, e, head) {
    var a = tally(S, e), left = S.n ? S.n - Object.keys(e.v).length : 0, b = []; if (head) b.push(T(head, { size: 'sm', weight: 'bold', color: RD }));
    b.push(T(day(e.d, 1), { size: 'xl', weight: 'bold' })); if (when(e)) b.push(T(when(e), { size: 'lg', weight: 'bold', color: BL })); if (place(e)) b.push(T(place(e), { size: 'md' })); if (e.m) b.push(T(e.m, { size: 'sm', color: GR }));
    b.push({ type: 'separator', margin: 'md' }); (a.length ? a : ['まだ返事はありません']).forEach(function (x, i) { b.push(T(x, { size: 'sm', margin: i ? 'sm' : 'md' })); }); if (a.length && left > 0) b.push(T('返事がまだの人 ' + left + '人', { size: 'sm', color: GR }));
    var foot = [btn('参加', 'v=y&e=' + e.i, 1), { type: 'box', layout: 'horizontal', spacing: 'sm', contents: [btn('未定', 'v=m&e=' + e.i), btn('不参加', 'v=n&e=' + e.i)] }];
    if (e.a) foot.push({ type: 'button', style: 'link', height: 'sm', action: { type: 'uri', label: 'カレンダーに入れる', uri: gcal(e) } }); foot.push({ type: 'button', style: 'link', height: 'sm', color: GR, action: { type: 'postback', label: 'この予定を消す', data: 'd=1&e=' + e.i } });
    return clean(flex(day(e.d) + (when(e) ? ' ' + when(e) : '') + ' ' + place(e) + '　来られるか押してください', b, foot));
  }
  var cards = function (S, l, head) { var c = l.slice(0, 10).map(function (e) { return card(S, e, head); }); return c.length === 1 ? c : [{ type: 'flex', altText: l.map(function (e) { return day(e.d); }).join('、') + ' の予定', contents: { type: 'carousel', contents: c.map(function (x) { return x.contents; }) } }]; };
  var txt = function (s) { return [{ type: 'text', text: s }]; }, yen = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ',') + '円'; };
  // サイトの各画面へのリンク。LINE の中ではなく、いつものブラウザで開く
  var link = function (h) { return api.site + h; }, open = function (label, h, main) { return { type: 'button', style: main ? 'primary' : 'secondary', color: main ? BL : undefined, height: 'sm', action: { type: 'uri', label: label, uri: link(h) } }; };
  var menu = function () { return clean(flex('つぎの1投のメニュー', [T('つぎの1投', { size: 'xl', weight: 'bold' }), T('押すと、その画面が開きます。', { size: 'sm', color: GR })], [open('撮る（動画とタイムが残る）', 'during', 1), open('自分の動画とフォーム', 'mypage', 1), btn('見てもらう（添削）', 'c=ask', 1), btn('グループの動画', 'c=mov'), open('2投をくらべる', 'compare'), open('ふり返り', 'after'), btn('予定と出欠', 'c=list'), btn('使い方', 'c=help')])); };
  // 「名前：中身」の行を読む。最後の「番号：」は、開く画面
  var rows = function (s) { var o = { r: [], h: '' }; s.split('\n').slice(1).forEach(function (l) { var m = l.trim().match(/^([^：:]{1,14})[：:]\s*(.+)$/); if (!m) { if (l.trim() && o.r.length) o.r[o.r.length - 1][1] = (o.r[o.r.length - 1][1] + '\n' + l.trim()).slice(0, 300); return; } if (m[1] === '番号') { if (/^[\w-]{1,120}$/.test(m[2].trim())) o.h = m[2].trim(); } else if (o.r.length < 8) o.r.push([m[1], m[2].slice(0, 300)]); }); return o; };
  var sn = function (n) { return n === '自分' ? n : n + 'さん'; };
  // 撮った人のスマホにだけある動画（見本と、グループに送られた動画は、だれでも開ける）
  var mine = function (h) { return /^(clip-T|K-)/.test(h || ''); };
  var throwCard = function (t) { var tm = t.r.filter(function (x) { return x[0] === 'タイム'; })[0]; return clean(flex(t.n + (tm ? '　' + tm[1] : ''), [T(t.n, { size: 'md', weight: 'bold' })].concat(tm ? [T(tm[1], { size: 'xxl', weight: 'bold', color: BL })] : [], [{ type: 'separator', margin: 'md' }], t.r.filter(function (x) { return x !== tm; }).map(function (x) { return { type: 'box', layout: 'horizontal', margin: 'sm', contents: [T(x[0], { size: 'sm', color: GR, flex: 4 }), T(x[1], { size: 'sm', weight: 'bold', align: 'end', flex: 5 })] }; }), mine(t.h) ? [T('動画もこのグループに送ると、みんなで見られます。', { size: 'xs', color: GR, margin: 'md' })] : []), mine(t.h) ? [open('動画を開く（本人だけ）', t.h)] : t.h ? [open('動画とフォームを見る', t.h, 1), /^video-/.test(t.h) ? open('返事を書く（添削）', t.h.replace('video', 'reply')) : open('選手に見てもらう', 'ask')] : null)); };
  var talk = function (alt, title, color, l, foot) { return clean(flex(alt, [T(title, { size: 'lg', weight: 'bold', color: color })].concat(l.reduce(function (a, x) { return a.concat([T(x[0], { size: 'sm', weight: 'bold', color: BL, margin: 'lg' }), T(x[1], { size: 'sm' })]); }, [])), foot, 'mega')); };
  var help = function (one) { return clean(flex('つぎの1投の使い方', [T('つぎの1投の使い方', { size: 'lg', weight: 'bold' }), T('この' + (one ? 'トーク' : 'グループ') + 'に、こう書くだけです。', { size: 'sm', color: GR })].concat([['メニュー', '撮る、動画、フォーム、添削の入口'], ['（投球の動画を送る）', '動画を見て、フォームを調べ、返事を書けるカードが出ます'], ['動画', 'グループに送られた投球'], ['動画カード オフ', '動画を送っても、カードを出しません'], ['見てもらう', '見てほしい動画の送り方'], ['予定 1/10 19時〜21時 どうぎん C', '出欠を押せるカードが出ます'], ['予定', 'これからの予定と、来る人'], ['割り勘 8000', '来る人の数で割ります'], ['チーム分け', '来る人を2つに分けます'], ['タイム', '今日の投球の秒数'], ['お知らせ オフ', '前の日のお知らせを止めます']].reduce(function (a, x) { return a.concat([T(x[0], { size: 'sm', weight: 'bold', color: BL, margin: 'lg' }), T(x[1], { size: 'sm' })]); }, [])), null, 'mega')); };
  var list = function (S, now) { return S.ev.filter(function (e) { return e.d >= ymd(now); }).sort(function (a, b) { return (a.d + a.a).localeCompare(b.d + b.a); }); };
  // 割り勘やチーム分けで使う練習: 今日のもの、なければ次のもの、なければ昨日のもの
  var near = function (S, now) { var y = ymd(add(now, -1)); return list(S, now).filter(function (e) { return names(S, e, 'y').length; })[0] || S.ev.filter(function (e) { return e.d === y && names(S, e, 'y').length; })[0]; };
  var mid = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
  function times(t) { return clean(flex(day(t.d) + ' の投球', [T(day(t.d, 1) + 'の投球', { size: 'lg', weight: 'bold' }), T('バックラインからホグラインまで', { size: 'xs', color: GR })].concat(t.r.slice(0, 12).reduce(function (a, x) { var s = x[1]; return a.concat([{ type: 'separator', margin: 'md' }, { type: 'box', layout: 'horizontal', margin: 'md', contents: [T(x[0], { size: 'md', weight: 'bold', flex: 3 }), T(mid(s).toFixed(2) + '秒', { size: 'lg', weight: 'bold', color: BL, align: 'end', flex: 3 })] }, T(s.length + '投' + (s.length > 1 ? '　ばらつき ' + (Math.max.apply(0, s) - Math.min.apply(0, s)).toFixed(2) + '秒' : ''), { size: 'xs', color: GR })]); }, [])), null, 'kilo')); }

  // 1つの出来事を受けて、返すメッセージを決める。何も返さない時は空。quiet は通知を鳴らさない
  function handle(S, x, now, nameOf) {
    S.p = S.p || {}; S.ev = (S.ev || []).filter(function (e) { return e.d >= ymd(add(now, -2)); }); var no = function (m, q) { return { msgs: m || [], quiet: !!q }; };
    var me = function () { if (!S.p[x.uid]) S.p[x.uid] = [Object.keys(S.p).length + 1, '']; if (!S.p[x.uid][1]) S.p[x.uid][1] = (nameOf && nameOf(x.uid) || '名前なし').slice(0, 20); return S.p[x.uid]; };
    if (x.type === 'join' || x.type === 'follow') return no([{ type: 'text', text: '追加ありがとうございます。\n投球の動画とタイム、フォーム、選手の添削、練習の予定を、ここにまとめます。\n\n投球の動画をここに送ると、みんなで見て、返事を書けるカードが出ます。\n「メニュー」と送ると、いつでもこの入口が出ます。' }, menu()]);
    if (x.type === 'postback') {
      var q = {}; String(x.data).split('&').forEach(function (s) { var a = s.split('='); q[a[0]] = a[1]; }); if (q.c === 'help') return no([help(x.one)]); if (q.c === 'ask' || q.c === 'mov') return handle(S, { type: 'text', text: q.c === 'ask' ? '見てもらう' : '動画', uid: x.uid, one: x.one }, now, nameOf); if (q.c === 'list') { x = { type: 'text', text: '予定', uid: x.uid, one: x.one }; return handle(S, x, now, nameOf); } var e = S.ev.filter(function (a) { return a.i === q.e; })[0]; if (!e) return no(txt('この予定は、もう終わったか消してあります。'), 1);
      if (V[q.v]) { var p = me(), same = e.v[p[0]] === q.v; e.v[p[0]] = q.v; return same ? no() : no(txt(p[1] + 'さん「' + V[q.v] + '」\n' + day(e.d) + ' ' + when(e) + '\n' + tally(S, e).join('\n')), 1); }
      if (q.d === '1') return no([clean(flex('予定を消しますか', [T(day(e.d, 1) + ' ' + when(e), { weight: 'bold' }), T('この予定を消しますか。返事も消えます。', { size: 'sm' })], [btn('消す', 'd=2&e=' + e.i, 1)]))], 1);
      if (q.d === '2') { S.ev = S.ev.filter(function (a) { return a !== e; }); return no(txt(day(e.d) + ' ' + when(e) + ' の予定を消しました。')); } return no();
    }
    // 動画が送られた: その動画を開くカードを返す（動画そのものは、押した人のスマホがLINEから受け取る）
    if (x.type === 'video') { if (S.nv) return no(); var vh = 'video-' + x.id + (x.sig ? '-' + x.sig : ''), vn = x.uid ? sn(me()[1]) + 'の動画' : '送られた動画', vs = Math.round((x.dur || 0) / 1000), vc = { n: vn + '　' + day(ymd(now)), r: vs ? [['長さ', vs >= 60 ? Math.floor(vs / 60) + '分' + (vs % 60) + '秒' : vs + '秒']] : [], h: vh }; S.k = (S.k || []).concat([vc]).slice(-5); return no([throwCard(vc)], 1); }
    if (x.type !== 'text') return no(); var s = String(x.text || '').trim(), k = s.normalize('NFKC');
    if (/^(使い方|ヘルプ)$/.test(k)) return no([help(x.one)]); if (/^(メニュー|つぎの1投)$/.test(k)) return no([menu()]);
    if (/^(動画|フォーム|投球)$/.test(k)) { var K = (S.k || []).slice().reverse(); return no(K.length ? [{ type: 'flex', altText: 'グループに送られた投球', contents: { type: 'carousel', contents: K.map(function (t) { return throwCard(t).contents; }) } }] : [clean(flex('動画とフォーム', [T('まだ、このグループに送られた投球はありません。', { size: 'sm' }), T('投球の動画をこのグループに送ると、ここに並びます。', { size: 'sm', color: GR })], [open('動画のページを開く', 'mypage', 1), open('撮る', 'during')]))]); }
    if (/^(見てもらう|添削|選手)$/.test(k)) return no([clean(flex('選手に見てもらう', [T('1投、見てもらう', { size: 'lg', weight: 'bold' }), T('1. 投球の動画を、このグループに送る', { size: 'sm', margin: 'md' }), T('2. 出てきたカードを押して、見てほしいことを書く', { size: 'sm' }), T('3. みんなが「返事を書く」から、「よかったところ」「直すところ」「次にやる練習」を返す', { size: 'sm' })], [open('カーリング選手に頼む（試作品）', 'ask')]))]);
    if (/^(撮る|撮影|カメラ)$/.test(k)) return no([clean(flex('撮る', [T('スマホを置いて、投げるだけ', { size: 'lg', weight: 'bold' }), T('1投ごとに、動画とタイムが残ります。', { size: 'sm' })], [open('撮る画面を開く', 'during', 1), open('スマホの置き方', 'guide')]))]);
    var hd = s.match(/^【(1投|見てもらう|選手から|返事)】(.*)/); if (hd) { var o1 = rows(s), nm = hd[2].trim().slice(0, 40); if (!o1.r.length) return no();
      if (hd[1] === '1投') { var tc = { n: nm.replace(/自分$/, me()[1]) || '投球', r: o1.r.map(function (a) { return [a[0], a[1].slice(0, 40)]; }), h: o1.h }; S.k = (S.k || []).filter(function (a) { return !tc.h || a.h !== tc.h; }).concat([tc]).slice(-5); return no([throwCard(tc)]); }
      var vm = o1.h.match(/^video-([a-z]*\d+)(?:-([0-9a-f]{16})(?:-([0-9a-z]+))?)?$/); if (vm) { var ak = hd[1] === '見てもらう', w0 = me()[1], rp = o1.h.replace('video', 'reply'), z0 = no([talk(sn(w0) + (ak ? 'が見てほしい1投' : 'の返事'), sn(w0) + (ak ? 'が見てほしい1投' : 'の返事'), RD, o1.r, ak ? [open('動画を見て、返事を書く', rp, 1)] : [open('動画と一緒に読む', o1.h, 1)])]); z0.keep = { id: vm[1], sig: vm[2] || '', dr: vm[3] || '', ask: ak, n: w0, r: o1.r }; return z0; }
      if (hd[1] === '返事') return no();
      if (hd[1] === '見てもらう' && mine(o1.h)) return no([talk('選手に1投を送りました', '選手に1投を送りました', RD, o1.r, [open('動画を開く（本人だけ）', 'case-' + o1.h)])]);
      if (hd[1] === '見てもらう') return no([talk('選手に1投を送りました', '選手に1投を送りました', RD, o1.r, o1.h ? [open('送った動画を見る', 'case-' + o1.h, 1), open('選手の画面で返事を書く', 'review-' + o1.h)] : null)]);
      return no([talk('選手から返事が届きました', '選手から届きました', RD, o1.r, o1.h ? [open('動画と一緒に読む', 'case-' + o1.h, 1)] : null)]); }
    if (/^(予定|予定表|予定一覧|出欠|一覧)$/.test(k)) { var l = list(S, now); return no(l.length ? cards(S, l) : txt('これからの予定はありません。\n入れるときは、こう書いてください。\n予定 1/10 19時〜21時 どうぎん C')); }
    if (/^【?予定】?[\s\d今明あ]/.test(k)) {
      var ps = parse(s, now); if (!ps.length) return no(); if (ps.some(function (a) { return !a.a; })) return no(txt('始まりの時間も書いてください。\n例：予定 1/10 19時〜21時 どうぎん C')); var td = ymd(now); if (ps.some(function (a) { return a.d < td; })) return no(txt('今日からあとの日付を書いてください。'));
      return no(cards(S, ps.slice(0, 10).map(function (a) { var o = S.ev.filter(function (b) { return b.d === a.d && b.a === a.a && b.w === a.w && b.s === a.s; })[0]; if (o) { o.b = a.b || o.b; o.m = a.m || o.m; return o; } S.c = (S.c || 0) + 1; a.i = S.c.toString(36); a.v = {}; S.ev.push(a); S.ev = S.ev.slice(-20); return a; })));
    }
    var y = k.match(/^割り?勘\s*([\d,]+)\s*円?$/); if (y) { var n = near(S, now), t = +y[1].replace(/,/g, ''); if (!n || !t) return no(txt('参加の人がいる予定がありません。先にカードの「参加」を押してください。')); var a = names(S, n, 'y'), c = Math.ceil(t / a.length / 10) * 10, r = c * a.length - t; return no(txt(day(n.d) + ' の割り勘\n' + yen(t) + ' ÷ ' + a.length + '人 ＝ 1人 ' + yen(c) + (r ? '\n（' + yen(r) + 'あまります）' : '') + '\n' + a.join('、'))); }
    if (/^(チーム分け|組分け)$/.test(k)) { var g = near(S, now), m = g ? names(S, g, 'y') : []; if (m.length < 2) return no(txt('参加の人が2人以上いるときに使えます。')); for (var i = m.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), h = m[i]; m[i] = m[j]; m[j] = h; } var u = Math.ceil(m.length / 2); return no(txt(day(g.d) + ' のチーム分け\n赤：' + m.slice(0, u).join('、') + '\n黄：' + m.slice(u).join('、') + '\n\nやり直すときは、もう一度「チーム分け」。')); }
    if (/^【今日の投球】/.test(s)) { var R = [], dd = k.match(/(\d{1,2})\/(\d{1,2})/), d0 = dd ? new Date(now.getFullYear(), dd[1] - 1, +dd[2], 12) : now; if (d0 > add(now, 1)) d0.setFullYear(d0.getFullYear() - 1); k.split('\n').slice(1).forEach(function (l) { var f = l.match(/^(.{1,20}?)\s*:\s*([\d.,、\s秒]+)$/), v = f && f[2].split(/[^\d.]+/).map(Number).filter(function (n) { return n > 1 && n < 30; }); if (v && v.length) R.push([f[1] === '自分' ? me()[1] : f[1], v.slice(0, 40)]); }); if (!R.length) return no(); S.t = { d: ymd(d0), r: R }; return no([times(S.t)]); }
    if (/^タイム$/.test(k)) return no(S.t ? [times(S.t)] : txt('まだ投球のタイムがありません。サイトの「動画」から送ると出ます。'));
    var nv = k.match(/^動画カード\s*(オン|オフ)$/); if (nv) { S.nv = nv[1] === 'オフ' ? 1 : 0; return no(txt('動画を送ったときのカードを' + (S.nv ? '止めました。' : '出します。'))); }
    var f = k.match(/^お知らせ\s*(オン|オフ)$/); if (f) { S.off = f[1] === 'オフ' ? 1 : 0; return no(txt('前の日のお知らせを' + (S.off ? '止めました。' : '出します。'))); }
    return no();
  }
  // 前の日の夜に流す分。何も無い日は空
  function remind(S, now) { if (S.off) return []; var d = ymd(add(now, 1)), l = (S.ev || []).filter(function (e) { return e.d === d; }); return l.length ? cards(S, l, '明日です') : []; }
  var api = { handle: handle, remind: remind, parse: parse, ymd: ymd, site: 'https://23kentarout-sketch.github.io/tsugi/?openExternalBrowser=1#' }; return api;
})();
if (typeof module !== 'undefined') module.exports = BOT;
