// ふたりのスマホを、部屋コードで直接つなぐ（WebRTC）。相手を見つける所だけ、PeerJSの無料の中継所を使う。
// ゲームの中身は知らない。届いた物は on.message へそのまま渡し、たしかめるのは coop.js
export const PROTO = 1, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', SIZE = 6;      // まぎらわしい I O 0 1 は使わない
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(SIZE))].map((v) => ABC[v % ABC.length]).join('');
export const cleanCode = (v) => [...String(v).normalize('NFKC').toUpperCase()].filter((c) => ABC.includes(c)).slice(0, SIZE).join('');
const ID = (code) => `kagiking-sato-${PROTO}-${code}`, QUIET = 8000, GIVE = 120000;
const WHY = { 'peer-unavailable': '部屋が見つかりません。コードと、相手が部屋を開いているかを たしかめてください', 'browser-incompatible': 'このブラウザでは、ふたりプレイを使えません', network: '中継所につながりません。電波をたしかめてください', 'server-error': '中継所がこみあっています。すこし待って、もう一度ためしてください', 'socket-error': '中継所につながりません。電波をたしかめてください' };

export class Link {
  // on: { state(st, why), knock(name), message(m) }。st: open=部屋で待っている on=つながった wait=つなぎ直し中 off=おわり
  constructor(on, name, look = 'boy') { this.on = on; this.name = name; this.look = look; this.state = 'new'; this.host = false; this.code = ''; this.conn = null; this.key = newCode() + newCode(); this.mate = null; this.at = 0; this.lostAt = 0; this.tries = 0; }
  set(st, why) { if (this.state === st || this.state === 'off') return; this.state = st; if (st === 'wait') this.lostAt = Date.now(); this.on.state(st, why); }
  async peer(id) {
    const { Peer } = await import('peerjs'), o = globalThis.__peer || {}, p = id ? new Peer(id, o) : new Peer(o);     // __peer は確認用（手元の中継所）
    p.on('disconnected', () => { if (this.state !== 'off' && !p.destroyed) setTimeout(() => { if (this.state !== 'off' && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    return p;
  }
  async open() {                                               // 部屋をつくる
    this.host = true; this.code = newCode(); this.pc = await this.peer(ID(this.code));
    this.pc.on('open', () => this.state === 'new' && this.set('open')); this.pc.on('connection', (c) => this.meet(c));
    this.pc.on('error', (e) => { if (this.state === 'new') this.end(WHY[e.type] || '部屋をつくれませんでした。もう一度ためしてください'); }); this.beat();
    setTimeout(() => this.state === 'new' && this.end(WHY.network), 20000);
  }
  async join(code) {                                           // 部屋にはいる
    this.code = code; this.pc = await this.peer(); this.pc.on('open', () => this.state === 'new' && !this.conn && this.call());
    this.pc.on('error', (e) => { if (this.state === 'new') this.end(WHY[e.type] || 'つながりませんでした。もう一度ためしてください'); }); this.beat();
    setTimeout(() => this.state === 'new' && !this.heard && this.end('つながりませんでした。Wi-Fiと携帯の電波を切りかえて、もう一度ためしてください'), 30000);
  }
  call() { if (this.pc.destroyed || this.pc.disconnected) return; const c = this.pc.connect(ID(this.code), { reliable: true, serialization: 'json' }); if (!c) return; this.trying = c; c.on('open', () => { if (this.trying !== c || this.state === 'off') return c.close(); this.use(c); c.send({ k: 'hi', v: PROTO, name: this.name, look: this.look, key: this.key }); }); }
  // 部屋の主: だれかが来た。はじめての相手は、主がうなずくまで入れない
  meet(c) {
    let known = false; c.on('data', (m) => {
      if (known || m?.k !== 'hi') return; known = true; const no = (why) => { c.send({ k: 'no', why }); setTimeout(() => c.close(), 600); };
      if (m.v !== PROTO) return no('ゲームの版がちがいます。ふたりとも、新しい版を開いてください');
      const key = String(m.key).slice(0, 20); if (this.mate) { if (this.mate.key !== key) return no('この部屋には、もう ふたりいます'); this.use(c); c.send({ k: 'ok', name: this.name, look: this.look }); this.at = Date.now(); this.set('on'); return; }
      if (this.guest?.c.open && this.guest.key !== key) return no('いま、べつの人が はいろうとしています'); this.guest = { c, key, name: tidyName(m.name), look: m.look === 'girl' ? 'girl' : 'boy' }; this.on.knock(this.guest.name);
    });
  }
  answer(yes) { const g = this.guest; this.guest = null; if (!g?.c.open) return false; if (!yes) { g.c.send({ k: 'no', why: 'いまは、いっしょに遊べないようです' }); setTimeout(() => g.c.close(), 600); return false; } this.mate = { name: g.name, look: g.look, key: g.key }; this.use(g.c); g.c.send({ k: 'ok', name: this.name, look: this.look }); this.at = Date.now(); this.set('on'); return true; }
  use(c) {
    const old = this.conn; this.conn = c; if (old && old !== c) old.close(); this.at = Date.now();
    c.on('data', (m) => { if (this.conn !== c || !m || typeof m !== 'object') return; this.at = Date.now(); this.heard = true;
      if (m.k === 'ok' && !this.host) { this.mate = { name: tidyName(m.name), look: m.look === 'girl' ? 'girl' : 'boy' }; this.set('on'); } else if (m.k === 'no' && !this.host) this.end(String(m.why).slice(0, 60)); else if (m.k === 'bye') this.end(`${this.mate?.name || '相手'}が、部屋を出ました`); else if (m.k !== 'hi' && m.k !== '.' && this.state === 'on') this.on.message(m); });
    c.on('close', () => this.conn === c && this.lost()); c.on('error', () => this.conn === c && this.lost());
  }
  lost() { const c = this.conn; this.conn = null; c?.close(); if (this.state === 'on') this.set('wait'); else if (!this.host && this.state === 'new') this.end('つながりませんでした。もう一度ためしてください'); }
  // 1秒ごと: 生きている合図と、つなぎ直し
  beat() { this.timer = setInterval(() => {
    const now = Date.now(); if (this.conn?.open) this.send({ k: '.' });
    if (this.state === 'on' && now - this.at > QUIET) this.lost();
    if (this.state !== 'wait') return; if (now - this.lostAt > GIVE) return this.end('通信が切れたままなので、ひとりにもどりました');
    if (this.host || this.conn || ++this.tries % 3) return;
    if (this.pc.destroyed) this.peer().then((p) => { this.pc = p; p.on('error', () => {}); }); else this.call();
  }, 1000); }
  send(m) { if (!this.conn?.open) return false; try { this.conn.send(m); return true; } catch { return false; } }
  get busy() { return (this.conn?.dataChannel?.bufferedAmount || 0) > 20000; }      // つまっている間は、位置を送るのを休む
  bye() { this.send({ k: 'bye' }); this.end(); }
  end(why) { if (this.state === 'off') return; clearInterval(this.timer); const p = this.pc; this.set('off', why); setTimeout(() => p?.destroy(), 400); }
}
export const tidyName = (v) => [...String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 6).join('') || 'ともだち';
