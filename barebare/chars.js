// 人間（の変装）と宇宙人の絵。vb 0 0 120 160、カウンターの後ろに立つ形
(() => {
const INK = '#23303a';
window.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
window.hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
const pick = (r, a) => a[r() * a.length | 0];
const SK = ['#f6c9a0', '#eab488', '#c98a5b', '#9a6440', '#ffdcc0'], HC = ['#2b211d', '#5a3825', '#c9762b', '#e8c15a', '#8d8d93', '#b5432e'], CL = ['#2e86ab', '#e4572e', '#5b8e3e', '#f3b61f', '#39507c', '#8f4f9f', '#f28fb0', '#20a39e'];
const HM = [c => `<path d="M33 52 q-4 -36 28 -36 q32 0 27 36 q-5 -14 -10 -18 q-18 6 -36 0 q-6 5 -9 18z" fill="${c}"/>`,
 c => `<path d="M32 50 q0 -32 28 -33 q30 0 29 34 q-4 -12 -8 -14 q-4 -10 -22 -8 q-16 -1 -20 9 q-5 3 -7 12z" fill="${c}"/><path d="M44 20 q16 -14 38 2 q-16 -2 -38 -2z" fill="${c}"/>`,
 c => `<path d="M32 54 q-3 -14 2 -22 l6 20z M89 54 q3 -14 -2 -22 l-7 20z" fill="${c}"/>`,
 c => `<path d="M31 50 q-8 -8 0 -16 q-4 -12 10 -14 q6 -12 20 -6 q16 -6 20 8 q12 2 8 14 q6 8 -1 14 q-6 -14 -14 -18 q-14 6 -30 0 q-8 6 -13 18z" fill="${c}"/>`];
const HW = [c => `<path d="M30 92 q-6 -76 30 -76 q37 0 31 76 q-10 6 -14 -2 q6 -30 0 -52 q-18 4 -32 -4 q-6 22 -1 56 q-6 8 -14 2z" fill="${c}"/>`,
 c => `<path d="M31 62 q-6 -46 29 -46 q36 0 30 46 q-8 4 -10 -4 q0 -14 -4 -20 q-20 2 -30 -8 q-6 12 -6 28 q-4 6 -9 4z" fill="${c}"/>`,
 c => `<circle cx="61" cy="12" r="13" fill="${c}"/><path d="M33 52 q-5 -36 28 -36 q33 0 28 36 q-4 -18 -12 -22 q-16 6 -32 0 q-8 6 -12 22z" fill="${c}"/>`,
 c => `<path d="M33 54 q-5 -38 28 -38 q33 0 28 38 q-4 -16 -10 -22 q-10 8 -36 2 q-8 6 -10 20z" fill="${c}"/><path d="M32 46 q-16 10 -12 40 q10 0 14 -14z M90 46 q16 10 12 40 q-10 0 -14 -14z" fill="${c}"/>`];
// seed で決まる人。sex は声に合わせる
window.human = (seed, sex, o = {}) => {
  const r = rng(hash(seed)), k = pick(r, SK), hc = pick(r, HC), c = pick(r, CL), c2 = pick(r, CL.filter(x => x !== c)), w = (sex || (r() < .5 ? 'M' : 'W')) === 'W';
  const hair = pick(r, w ? HW : HM)(hc), ew = 3.2 + r() * 1.4, ey = 56 + r() * 3, ex = 11 + r() * 3, br = r() * 4 - 2, acc = r();
  const body = `<path d="M10 162 q0 -44 32 -50 q18 8 38 0 q31 6 31 50z" fill="${c}"/>` + pick(r, [
    `<path d="M46 110 l15 18 l15 -18 l-4 -6 h-22z" fill="#fff"/><path d="M57 126 h8 l4 34 h-16z" fill="${c2}"/>`,
    `<path d="M44 111 q17 20 34 0 l6 3 q-22 30 -46 0z" fill="${c2}"/>`,
    `<path d="M20 136 h82 M15 150 h92" stroke="${c2}" stroke-width="7"/>`,
    `<path d="M61 118 v44" stroke="${INK}" stroke-width="2"/><circle cx="61" cy="132" r="2.5" fill="#fff"/><circle cx="61" cy="146" r="2.5" fill="#fff"/>`]);
  return `<svg class="hu" viewBox="0 0 120 160" aria-hidden="true">${body}<rect x="50" y="88" width="22" height="26" rx="9" fill="${k}"/><path d="M50 98 q11 9 22 0 v5 q-11 8 -22 0z" fill="#0002"/>` +
   `<g class="face"><circle cx="31" cy="60" r="6.5" fill="${k}"/><circle cx="91" cy="60" r="6.5" fill="${k}"/><rect x="32" y="22" width="58" height="74" rx="28" fill="${k}"/><path d="M90 50 v18 a28 28 0 0 1 -28 28 q20 -8 20 -46z" fill="#0001"/>` +
   `<g class="eyes"><ellipse cx="${61 - ex}" cy="${ey}" rx="${ew}" ry="${ew * 1.25}" fill="${INK}"/><ellipse cx="${61 + ex}" cy="${ey}" rx="${ew}" ry="${ew * 1.25}" fill="${INK}"/><circle cx="${62 - ex}" cy="${ey - 1.6}" r="1.2" fill="#fff"/><circle cx="${62 + ex}" cy="${ey - 1.6}" r="1.2" fill="#fff"/></g>` +
   `<path d="M${54 - ex} ${ey - 10 + br} q6 -4 11 0 M${57 + ex} ${ey - 10} q6 -4 11 ${br}" stroke="${hc}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M61 62 q5 7 -1 8" stroke="#0004" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
   `<ellipse class="mo" cx="61" cy="80" rx="8" ry="3" fill="#8a2f2a"/>${w ? '<circle cx="42" cy="72" r="5" fill="#ff7a6a55"/><circle cx="80" cy="72" r="5" fill="#ff7a6a55"/>' : acc > .72 ? `<path d="M48 76 q13 -9 26 0 q-13 1 -26 0z" fill="${hc}"/>` : ''}</g>` +
   `<g class="wig">${hair}${!w && r() < .22 ? `<path d="M30 34 q4 -24 31 -24 q28 0 31 24z" fill="${c2}"/><path d="M28 34 h66 q2 6 -4 6 h-58 q-6 0 -4 -6z" fill="${c2}"/><path d="M30 34 h62" stroke="#0003" stroke-width="2"/>` : ''}</g>` +
   (acc < .34 ? `<g class="gl" fill="#ffffff55" stroke="${INK}" stroke-width="2.6"><circle cx="${60.5 - ex}" cy="${ey}" r="9.5"/><circle cx="${61.5 + ex}" cy="${ey}" r="9.5"/><path d="M${70 - ex} ${ey - 1} q${ex - 9} -3 ${ex * 2 - 18} 0" fill="none"/></g>` : '') + '</svg>';
};
const B = [`M14 162 q-6 -106 46 -108 q52 2 46 108z`, `M30 162 q-8 -140 30 -142 q38 2 30 142z`, `M6 162 q30 -30 40 -108 q14 -18 28 0 q10 78 40 108z`, `M16 162 v-64 q2 -44 44 -46 q42 2 44 46 v64 l-11 -11 l-11 11 l-11 -11 l-11 11 l-11 -11 l-11 11 l-11 -11z`, `M16 162 v-78 q0 -18 18 -18 h52 q18 0 18 18 v78z`, `M34 162 v-50 q-32 -4 -30 -28 q8 -34 56 -34 q48 0 56 34 q2 24 -30 28 v50z`];
const T = { ant: c => `<path d="M46 58 q-10 -26 -18 -30 M74 58 q10 -26 18 -30" stroke="${c}" stroke-width="5" fill="none"/><circle cx="27" cy="27" r="7" fill="#fff"/><circle cx="93" cy="27" r="7" fill="#fff"/>`, one: c => `<path d="M60 58 q-4 -24 4 -34" stroke="${c}" stroke-width="5" fill="none"/><circle cx="65" cy="20" r="9" fill="#ffd23f"/>`, horn: () => `<path d="M30 70 q-16 -12 -12 -34 q14 8 24 24z M90 70 q16 -12 12 -34 q-14 8 -24 24z" fill="#fff3d6"/>`, ear: c => `<ellipse cx="28" cy="48" rx="11" ry="25" fill="${c}" transform="rotate(-24 28 48)"/><ellipse cx="92" cy="48" rx="11" ry="25" fill="${c}" transform="rotate(24 92 48)"/>`, crest: () => `<path d="M34 62 l4 -26 l12 14 l10 -24 l10 24 l12 -14 l4 26z" fill="#ff5a4e"/>`, leaf: () => `<path d="M60 58 q-2 -14 0 -20 q-24 0 -26 -18 q22 -2 27 14 q4 -18 26 -16 q0 20 -26 22z" fill="#5bbf5a"/>` };
// 種族。型の名前、色、形、目、頭のかざり
window.SP = {
 oum: ['オウム星人', '#ff8a3c', 0, 2, 'crest', '聞こえた音をそのまま返す', '質問と似た音の語を言ってきたら、うたがおう。'],
 zure: ['ズレズレ星人', '#57c7c2', 1, 1, 'one', '聞かれた事とちがう事を答える', 'When に場所、Where に時間。最初の1語で見やぶれる。'],
 hai: ['ハイハイ星人', '#f7c52b', 4, 3, 'ant', '何でも Yes / No で返す', 'Who や When で始まる質問に Yes / No は来ない。'],
 ren: ['レンソウ星人', '#b98af0', 5, 2, 'leaf', '関係ありそうな語で ごまかす', '話題は近いのに、答えになっていない。'],
 mim: ['ミマチガイ星人', '#6fb6ff', 0, 4, 'ear', '写真とちがう動きを言う', '人は居ても、動詞の -ing が合っているかを聞く。'],
 nai: ['ナイモノ星人', '#9be36a', 3, 1, 'ant', '写真に無い物を言う', '写真に無い物の名前が聞こえたら、うそ。'],
 sare: ['サレテル星人', '#ff9fb6', 4, 2, 'horn', '「今されている最中」と言いはる', 'is being ＋ 過去分詞は、今だれかがやっている時だけ。'],
 hin: ['ヒンシ星人', '#4fd08a', 1, 2, 'leaf', '動詞・名詞・形容詞の形をまぜる', '-tion は名詞、-ful は形容詞、-ly は副詞。'],
 jis: ['ジセイ星人', '#7c9cff', 2, 1, 'ant', '時がめちゃくちゃ', 'last week、since、by next … の合図を見る。'],
 kaz: ['カズ星人', '#ffb13d', 5, 3, 'one', '1つか2つ以上か、わかっていない', '本当の主語を見つけて、1つか2つ以上か。'],
 uke: ['ウケミ星人', '#ef7fd0', 3, 2, 'horn', 'する側とされる側を逆にする', '主語は「する」側か「される」側か。'],
 dou: ['カタチ星人', '#38c0e8', 4, 1, 'crest', 'to や -ing のつけ方が変', '前の語が、うしろの形を決める。'],
 zen: ['ゼンチシ星人', '#a5d936', 2, 2, 'one', 'at on in をてきとうに使う', '動詞と組で覚える。'],
 tsu: ['ツナギ星人', '#ff6f61', 1, 3, 'ant', '文と文のつなぎ方が変', 'うしろが文か、名詞だけか。逆の話か、理由か。'],
 kan: ['カンケイ星人', '#58d6b0', 5, 1, 'ear', 'who や their をまちがえる', 'その語が、うしろで何の役をしているか。'],
 kur: ['クラベ星人', '#ffd95a', 0, 3, 'horn', 'くらべ方が変', 'than があれば「より」、the … in なら「いちばん」。'],
 nit: ['ニタモノ星人', '#c58bff', 3, 4, 'leaf', '形や意味の似た語を使う', 'となりの語と、いつも組になる語を選ぶ。'],
 han: ['ハンタイ星人', '#ff7b8e', 2, 2, 'crest', '反対の意味を持ちこむ', '意味が逆の語は、荷物の中でいちばん目立つ。'],
 nis: ['ニセイミ星人', '#62b8a8', 0, 1, 'leaf', '見た目だけ似た語を持ちこむ', 'つづりが似ていても、意味は別。'],
 sug: ['スリカエ星人', '#ff9c5b', 1, 4, 'horn', '数や人や場所をすりかえる', 'どの数が何の数かまで聞く。'],
 sak: ['サキヨミ星人', '#82a8ff', 5, 2, 'ant', 'つぎの行動や本音でうそをつく', '最後の一言と、I\'ll … に答えがある。'],
 kai: ['イイカエ星人', '#8fdc7a', 4, 2, 'leaf', '同じ語を見せて、だます', '正しい答えは、たいてい別の言い方になっている。'],
 tsg: ['ツギハギ星人', '#d99bff', 2, 3, 'ear', '話のつながりをこわす', '2つの情報を合わせる。this や these が何を受けるか。']
};
window.spKeys = Object.keys(SP);
window.alien = (sp, gold) => {
  const [, c0, sh, n, top] = SP[sp], c = gold ? '#ffe14d' : c0, y = [92, 62, 88, 88, 96, 84][sh], xs = { 1: [60], 2: [45, 75], 3: [38, 60, 82], 4: [36, 52, 68, 84] }[n], er = { 1: 17, 2: 11, 3: 9, 4: 7 }[n];
  return `<svg class="al" viewBox="0 0 120 160" aria-hidden="true">${T[top](c)}<path d="${B[sh]}" fill="${c}"/><path d="${B[sh]}" fill="url(#shd)"/>${[[34, 132, 7], [84, 124, 9], [70, 146, 6]].map(([x, yy, r]) => `<circle cx="${x}" cy="${yy}" r="${r}" fill="#0001"/>`).join('')}` +
   xs.map((x, i) => `<circle cx="${x}" cy="${y + (n === 3 && i === 1 ? -7 : 0)}" r="${er}" fill="#fff"/><circle class="pu" cx="${x}" cy="${y + (n === 3 && i === 1 ? -7 : 0)}" r="${er * .52}" fill="${INK}"/>`).join('') +
   `<path class="am" d="M${44} ${y + er + 8} q16 16 32 0 q-3 20 -16 20 q-13 0 -16 -20z" fill="${INK}"/><path d="M50 ${y + er + 11.5} l4 7 l4 -5 l4 5 l4 -5 l3 3" fill="none" stroke="#fff" stroke-width="2.5"/>${gold ? '<path d="M18 30 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z M104 14 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z" fill="#fff"/>' : ''}</svg>`;
};
})();
