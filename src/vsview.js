// 対戦の画面: もうしこみ・はじまりの名のり・つなぎ直しの待ち・決着。進み方は versus.js
import { $, art, btn, el, sheet } from './ui.js';
import { sfx } from './audio.js';
import { EVEN } from './versus.js';
import { faceKey } from './youkai.js';
import { KEYS } from './data.js';

const page = (title, ...n) => { const c = el('div', 'choices duo'); c.append(el('p', '', title), ...n); sheet(c); }, note = (t) => el('small', 'dnote', t);
const rule = (even) => (even ? `みんなレベル${EVEN}に そろえる` : 'いまの レベルのまま');
export const ask = (name) => new Promise((r) => page(`${name}と 対戦する`, btn('レベルを そろえて勝負', () => { sfx('ok'); r(true); }, 'main'), btn('そのままの 強さで勝負', () => { sfx('ok'); r(false); }), btn('もどる', () => { sfx('back'); r(null); }), note(`いまの隊の6体で、輪を回して戦います。「そろえて」は、ふたりとも レベル${EVEN}で 戦います。勝っても負けても、お金・けいけん・体力は 変わりません。道具は使えません。`)));
export const asked = (name, even) => new Promise((r) => page(`${name}が、対戦を もうしこんできた！`, el('b', 'vsrule', rule(even)), btn('うけて立つ！', () => { sfx('ok'); r(true); }, 'main'), btn('いまは やめておく', () => { sfx('back'); r(false); }), note('いまの隊の6体で戦います。お金・けいけん・体力は 変わりません。')));
export const WHY = (n) => ({ busy: `${n}は、いま 手がはなせないようです`, no: `${n}は、いまは 対戦できないようです`, stop: `${n}が、対戦を とりやめました`, team: `${n}の隊に、まだ仲間がいません`, quiet: `${n}から 返事がありません。ふたりとも、新しい版を開いているか たしかめてください`, cut: '通信が切れたので、対戦を とりやめました' });

// はじまり: ふたりの顔と名前が、左右から ぶつかる
export function intro(me, you) {
  const b = el('div'), side = (q, c) => { const d = el('div', c), im = el('img'); im.src = q.face; im.alt = ''; d.append(im, el('b', '', q.name)); return d; }; $('vsin')?.remove(); b.id = 'vsin'; b.append(side(you, 'you'), el('strong', '', 'VS'), side(me, 'me')); $('bhud').append(b); setTimeout(() => b.remove(), 2100);
}
// つながるのを待つ間。戦いは止まっている
export function hold(left, name, quit) {
  let b = $('vswait'); if (!left) { b?.remove(); return; }
  if (!b) { b = el('div'); b.id = 'vswait'; b.append(el('b', '', `${name}と、つなぎなおしています…`), el('span'), el('small', '', '戦いは 止まっています。\nつながると、つづきから はじまります。'), btn('対戦を やめる', () => { sfx('back'); quit(); })); $('app').append(b); }
  const t = `あと ${left}秒`; if (b.children[1].textContent !== t) b.children[1].textContent = t;
}

const WORD = { win: 'しょうり！', lose: 'まけちゃった…', draw: 'ひきわけ！', void: 'しょうぶなし' }, SUB = { win: (n) => `${n}との勝負に 勝った！`, lose: (n) => `${n}の勝ち！　つぎこそは！`, draw: () => 'ふたりとも、同時に たおれた！', void: () => '通信が とぎれたので、勝ち負けは つけません' };
const CUT = '通信が切れているので、もう一回は できません';
// 決着。ふたりの6体を見せ合う。handlers: again(), close(), up()=つながっている
export function end(r, { me, you, b, score, up }, on) {
  const p = el('div', r), two = el('div', 'vtwo'), row = el('div', 'vbtn'), tip = el('p', 'vtip'), six = (q, list, c) => {
    const d = el('div', `vsix ${c}`), h = el('div', 'vname'), g = el('div', 'vfaces'), im = el('img'); im.src = q.face; im.alt = ''; h.append(im, el('b', '', q.name)); for (let k = 0; k < 6; k++) { const a = list[k], e = el('div', a ? `vone${a.hp > 0 ? '' : ' down'}` : 'vone none'); if (a) { const f = el('img'), i = el('i'), u = el('u'); f.src = art.faces[faceKey(a.id, a.form)]; f.alt = a.name; u.style.width = `${a.hp / a.max * 100}%`; i.append(u); e.style.setProperty('--key', KEYS[a.id].color); e.append(f, i); } g.append(e); } d.append(h, g); return d;
  }, mine = b.allies.map((a) => (a.empty ? null : { id: a.id, form: a.form, hp: a.hp, max: a.max, name: a.u.name })), theirs = Array(6).fill(null); for (const f of b.foes) theirs[f.at] = { id: f.id, form: f.look.form, hp: f.hp, max: f.max, name: f.name };
  const top = [...b.allies].filter((a) => !a.empty).sort((x, y) => (y.dealt || 0) + (y.cured || 0) - (x.dealt || 0) - (x.cured || 0))[0], star = el('p', 'vstar', 'だいかつやく　'); star.append(el('b', '', top.u.name));
  const count = el('div', 'vcount'); count.append(el('span', '', me.name), el('b', '', `${score.win} - ${score.lose}`), el('span', '', you.name));
  two.append(six(you, theirs, 'you'), six(me, mine, 'me')); const again = btn('もう一回 たいせん', () => { sfx('ok'); again.disabled = true; again.textContent = `${you.name}を まっています…`; on.again(); }, 'main'), close = btn('おわる', () => { sfx('back'); on.close(); }); again.disabled = !up; row.append(again, close);
  if (!up) tip.textContent = CUT; p.id = 'vsend'; p.append(el('div', 'rays'), el('h2', '', WORD[r]), el('p', 'vsub', SUB[r](you.name)), count, two, ...(r === 'void' ? [] : [star]), tip, row); $('vsend')?.remove(); $('app').append(p);
  return { remove: () => p.remove(), other(y) { if (y) { tip.textContent = `${you.name}が、もう一回を まっている！`; sfx('quest'); again.classList.add('call'); } else { tip.textContent = on.up() ? `${you.name}は、対戦を おえました` : CUT; again.disabled = true; again.textContent = 'もう一回 たいせん'; again.classList.remove('call'); } } };
}
