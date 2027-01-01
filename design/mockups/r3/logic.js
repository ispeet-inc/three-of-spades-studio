class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.timers = [];
    this.totals = N === 4 ? [0, 0, 215, 195] : [0, 0, 190, 0, 0, 210];
    this.game = 2;
    this.g = this.newGame(SEED);
    this.state = { phase: 'play', hov: null, drag: null, calm: false, awake: false, left: 30, custom: false, amount: '', bad: false, board: false, pickT: null, pickS: 0, pickC: null, rev: false, pop: false };
    const g = this.g;
    this.call(165);
    if (START === 'bid') {
      while (g.turn !== ME) this.call(this.botBid(g.turn));
      this.state.phase = 'bid';
      return;
    }
    while (g.turn !== -1) this.call(g.turn === ME && START !== 'trump' ? 0 : g.turn === ME && g.bid < 190 ? this.step(g.bid, 1) : this.botBid(g.turn));
    if (START === 'trump') { this.state.phase = 'trump'; return; }
    this.contract(...this.pickContract(g.bidder));
    if (START === 'result') { this.state.phase = 'result'; return; }
    let guard = 0;
    while (guard++ < 120) {
      if (START === 'play' && g.revealed && g.count >= STOP && g.turn === ME && g.trick.length >= 2 && g.trick.length < N) break;
      if (g.trick.length === N) this.collect();
      else if (!g.hands[g.turn].length) break;
      else this.put(g.turn, this.botPick(g.turn));
    }
    if (START === 'summary') { this.finish(); this.state.phase = 'summary'; }
  }
  componentDidMount() {
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMq = () => this.setState({ calm: this.mq.matches });
    this.mq.addEventListener('change', this.onMq);
    this.onMq();
    // The clocks wait until someone touches the board
    this.clock = setInterval(() => this.tick(), 1000);
  }
  componentWillUnmount() { this.stop(); clearInterval(this.clock); this.mq.removeEventListener('change', this.onMq); }
  stop() { this.timers.forEach(clearTimeout); this.timers = []; clearTimeout(this.waiting); }
  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); }
  // Only one next step can wait at a time, so a quick tap never plays twice
  then(ms, fn) { clearTimeout(this.waiting); this.waiting = setTimeout(fn || (() => this.next()), ms); }
  wake() { if (!this.state.awake) this.setState({ awake: true }); }
  tick() {
    const { awake, phase, left } = this.state;
    if (!awake || !((phase === 'bid' && this.g.turn >= 0) || (phase === 'summary' && this.game < 4))) return;
    if (left > 1) return this.setState({ left: left - 1 });
    if (phase === 'bid') this.myBid(0); else this.nextGame();
  }

  // ---- rules ----
  card(id) {
    const k = id % 40, n = [3, 5, 7, 8, 9, 10, 11, 12, 13, 14][k % 10], s = Math.floor(k / 10);
    const pts = n === 3 && s === 0 ? 30 : n >= 10 ? 10 : n === 5 ? 5 : 0;
    return { n, s, pts, rank: { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[n] || String(n) };
  }
  suitLen(h) { return [0, 1, 2, 3].map((s) => h.filter((i) => this.card(i).s === s).length); }
  newGame(seed, opener = 0) {
    let x = seed || Math.floor(Math.random() * 1e9) + 1, hands, tries = 0;
    const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, all = DECKS * 40;
    const strong = (h) => Math.max(...this.suitLen(h)) >= (N > 4 ? 5 : 4) && h.filter((i) => this.card(i).n >= 13).length >= 4;
    do {
      const d = Array.from({ length: all }, (_, i) => i);
      for (let i = all - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      hands = Array.from({ length: N }, (_, p) => d.slice(p * HAND, (p + 1) * HAND));
    } while (!strong(hands[ME]) && ++tries < 400);
        hands = hands.map((h) => h.sort((a, b) => this.card(a).s - this.card(b).s || this.card(a).n - this.card(b).n));
    return { hands, trump: null, mateCard: null, mate: -1, revealed: false, trick: [], opener, turn: opener, count: 0, won: Array(N).fill(0), owner: {},
      bid: 0, bidder: -1, calls: Array(N).fill('-'), out: Array(N).fill(false) };
  }
  step(b, d) { return d > 0 ? Math.min(TOP, b + (b < 200 ? 5 : 10)) : b - (b <= 200 ? 5 : 10); }
  call(amount) {
    const g = this.g, p = g.turn;
    if (amount) { g.bid = amount; g.bidder = p; g.calls[p] = 'Bid: ' + amount; } else { g.out[p] = true; g.calls[p] = 'Pass'; }
    if (g.out.filter((o) => !o).length === 1) { g.turn = -1; return; }
    do g.turn = (g.turn + 1) % N; while (g.out[g.turn]);
  }
  botBid(p) {
    const h = this.g.hands[p], high = h.filter((i) => this.card(i).n >= 13).length;
    const limit = 150 + high * 7 + Math.max(...this.suitLen(h)) * 3, next = this.step(this.g.bid, 1);
    return next <= limit && next > this.g.bid ? next : 0;
  }
  pickContract(p) {
    const h = this.g.hands[p], len = this.suitLen(h), t = len.indexOf(Math.max(...len));
    const c = [t, 0, 1, 2, 3].flatMap((s) => [s * 10 + 9, s * 10 + 8]).find((k) => !h.some((i) => i % 40 === k));
    return [t, c];
  }
  contract(trump, card) {
    const g = this.g;
    g.trump = trump; g.mateCard = card; g.turn = g.opener;
    g.mate = g.hands.findIndex((h) => h.some((i) => i % 40 === card));
  }
  legal(p) {
    const h = this.g.hands[p], t = this.g.trick;
    if (!t.length) return h;
    const s = this.card(t[0].id).s, f = h.filter((i) => this.card(i).s === s);
    return f.length ? f : h;
  }
  power(id) {
    const c = this.card(id), led = this.g.trick.length ? this.card(this.g.trick[0].id).s : c.s;
    return c.s === this.g.trump ? 100 + c.n : c.s === led ? c.n : 0;
  }
  best() { return this.g.trick.reduce((a, b) => (this.power(b.id) > this.power(a.id) ? b : a)); }
  botPick(p) {
    const g = this.g, t = g.trick, o = this.legal(p).slice().sort((a, b) => this.power(a) - this.power(b));
    const cheap = o.slice().sort((a, b) => this.card(a).pts - this.card(b).pts || this.power(a) - this.power(b))[0];
    if (!t.length) return o[o.length - 1];
    const b = this.best(), side = (q) => q === g.bidder || q === g.mate;
    if (side(b.p) === side(p) && t.length > 1) return o.slice().sort((a, c) => this.card(c).pts - this.card(a).pts)[0];
    const win = o.filter((i) => this.power(i) > this.power(b.id));
    return win.length ? (t.length === N - 1 ? win[0] : win[win.length - 1]) : cheap;
  }
  put(p, id) {
    const g = this.g;
    g.hands[p] = g.hands[p].filter((i) => i !== id);
    g.trick.push({ p, id });
    g.turn = (p + 1) % N;
    if (id % 40 === g.mateCard && !g.revealed) { g.revealed = true; g.mate = p; }
  }
  collect() {
    const g = this.g, w = this.best().p;
    g.trick.forEach((t) => { g.won[w] += this.card(t.id).pts; g.owner[t.id] = w; });
    g.trick = []; g.turn = w; g.count++;
  }
  // The bidding team, as far as the table knows
  onTeam(p) { const g = this.g; return p === g.bidder || p === g.mate; }
  // Teams are secret until the teammate card is on the table
  team(p) { return !this.g.revealed ? 0 : this.onTeam(p) ? 1 : 2; }
  valid(b) { return Number.isInteger(b) && b >= this.step(this.g.bid, 1) && b <= TOP && b % (b <= 200 ? 5 : 10) === 0; }
  finish() {
    const g = this.g, took = this.teamPoints(), made = took >= g.bid;
    g.scores = g.won.map((_, p) => (made === this.onTeam(p) ? g.bid + (made && p === g.bidder ? 20 : 0) + (took === TOP ? 50 : 0) : 0));
    this.totals = this.totals.map((t, p) => t + g.scores[p]);
  }
  teamPoints() { const g = this.g; return g.won.reduce((sum, w, p) => sum + (p === g.bidder || p === g.mate ? w : 0), 0); }

  // ---- bidding ----
  myBid(amount) {
    if (this.state.phase !== 'bid' || this.g.turn !== ME) return;
    if (amount && !this.valid(amount)) return this.setState({ bad: true });
    this.call(amount); this.setState({ custom: false, bad: false, amount: '' }); this.auction();
  }
  auction() {
    const g = this.g;
    this.setState({ left: 30 });
    if (g.turn === -1) {
      this.setState({ phase: 'won' });
      this.then(3000, () => {
        this.setState({ phase: 'trump', pickT: null, pickS: 0, pickC: null });
        if (g.bidder !== ME) this.then(2000, () => { this.contract(...this.pickContract(g.bidder)); this.setState({ phase: 'result' }); });
      });
    } else if (g.turn !== ME) this.then(2000, () => { this.call(this.botBid(g.turn)); this.auction(); });
  }
  // Steps the custom bid by 5, or by 10 above 200, like the rules
  nudge(d) {
    const low = this.step(this.g.bid, 1), now = parseInt(this.state.amount, 10) || low;
    this.setState({ amount: String(Math.min(TOP, Math.max(low, this.step(now, d)))), bad: false });
  }
  submit() {
    const { pickT, pickC, phase } = this.state;
    if (phase !== 'trump' || pickT === null || pickC === null) return;
    this.contract(pickT, pickC); this.setState({ phase: 'result' });
  }
  begin() { this.setState({ phase: 'play' }); this.then(1000); }

  // ---- play ----
  play(p, id) {
    const g = this.g, reveal = id % 40 === g.mateCard && !g.revealed;
    this.put(p, id);
    this.setState({ hov: null, drag: null, rev: reveal || this.state.rev });
    if (reveal) this.later(2600, () => this.setState({ rev: false }));
    this.then(g.trick.length === N ? (reveal ? 1200 : 420) : reveal ? 1900 : 1000);
  }
  next() {
    const g = this.g;
    if (g.trick.length === N) {
      this.setState({ phase: 'win' });
      this.then(1500, () => {
        this.setState({ phase: 'gather' });
        this.then(1500, () => { this.collect(); this.setState({ phase: 'play', pop: true }); this.later(500, () => this.setState({ pop: false })); this.then(700); });
      });
    } else if (!g.hands[g.turn].length) { this.finish(); this.setState({ phase: 'summary', left: 30, board: false }); }
    else if (g.turn !== ME) this.play(g.turn, this.botPick(g.turn));
    else this.forceUpdate();
  }
  nextGame() {
    const over = this.game >= 4, opener = (this.g.opener + 1) % N;
    this.stop();
    if (over) { this.game = 1; this.totals = this.totals.map(() => 0); } else this.game++;
    this.setState({ phase: 'deck', hov: null, drag: null, rev: false, left: 30 });
    this.later(450, () => {
      this.g = this.newGame(0, opener);
      this.setState({ phase: 'cut' });
      this.later(60, () => this.setState({ phase: 'deal' }));
      const last = this.dealWait(HAND - 1, N - 1);
      this.later(last + 700, () => { this.call(165); this.setState({ phase: 'bid' }); this.auction(); });
    });
  }
  // Dealt four each, four again, then the rest, one card after the other
  dealWait(i, p) { return Math.floor(i / 4) * N * 120 + p * 120 + (i % 4) * 30; }
  myTurn() { const g = this.g; return this.state.phase === 'play' && g.turn === ME && g.trick.length < N && g.hands[ME].length > 0; }
  can(id) { return this.myTurn() && this.legal(ME).includes(id); }
  tap(id) {
    if (this.skip) { this.skip = false; return; }
    if (this.can(id)) this.play(ME, id);
  }
  down(id, e) {
    if (!this.can(id)) return;
    this.start = { id, x: e.clientX, y: e.clientY };
    this.skip = false;
    if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
  }
  move(id, e) {
    if (!this.start || this.start.id !== id) return;
    const dx = e.clientX - this.start.x, dy = e.clientY - this.start.y;
    if (this.state.drag || Math.hypot(dx, dy) > 7) this.setState({ drag: { id, dx, dy } });
  }
  up(id, cancel) {
    const d = this.state.drag;
    this.start = null;
    if (!d) return;
    this.skip = !cancel;
    if (this.skip) this.later(60, () => { this.skip = false; });
    if (!cancel && d.dy < -48 && this.can(id)) this.play(ME, id); else this.setState({ drag: null });
  }

  // ---- where each card is ----
  // A thrown card never lands quite straight, but always the same way for the same card
  toss(id) { return { r: ((id * 37) % 9) - 4, dx: ((id * 53) % 9) - 4, dy: ((id * 29) % 7) - 3 }; }
  place(id) {
    const g = this.g, { phase, drag } = this.state, L = LAYOUT, ease = 'cubic-bezier(.2,.8,.2,1)';
    const s0 = L.trick[0].s;
    if (phase === 'deck' || phase === 'cut') return { x: L.c.x + id * 0.1, y: L.c.y - id * 0.12, r: 0, s: s0 * 0.7, z: id, face: false, op: phase === 'deck' ? 0 : 1, ms: 0, ease };
    const k = g.trick.findIndex((t) => t.id === id);
    if (k >= 0) {
      const t = g.trick[k], a = L.trick[t.p], j = this.toss(id), w = this.best();
      if (phase === 'gather') { const h = L.plate[w.p]; return { x: h.x, y: h.y, r: j.r, s: s0 * 0.55, z: 60 + k, face: true, op: 0, ms: 1200, wait: 50 * k, ease: 'cubic-bezier(.5,0,.2,1)' }; }
      return { x: a.x + j.dx, y: a.y + j.dy, r: a.r + j.r, s: a.s, z: 60 + k, face: true, op: 1, won: phase === 'win' && w.id === id, ms: 460, ease };
    }
    const p = g.hands.findIndex((h) => h.includes(id));
    if (p < 0) { const w = g.owner[id], h = w === undefined ? L.c : L.plate[w]; return { x: h.x, y: h.y, r: 0, s: s0 * 0.5, z: 0, face: true, op: 0, ms: 0, ease }; }
    const h = g.hands[p], i = h.indexOf(id), n = h.length, d = i - (n - 1) / 2, wait = phase === 'deal' ? this.dealWait(i, p) : 0;
    if (p !== ME) { const b = L.backs[p]; return { x: b.x + d * b.gap, y: b.y, r: 0, s: b.s, z: i + 1, face: false, op: 1, ms: phase === 'deal' ? 600 : 400, wait, ease }; }
    const a = { x: L.hand.x + d * L.hand.gap, y: L.hand.y, r: 0, s: 1 };
    if (drag && drag.id === id) return { ...a, x: a.x + drag.dx, y: a.y + drag.dy, s: 1.04, z: 90, face: true, op: 1, ms: 0, ease };
    return { ...a, z: 20 + i, face: true, op: 1, dim: this.myTurn() && !this.can(id) ? DIM : 0, ms: phase === 'deal' ? 600 : 300, wait, ease, mine: true };
  }

  renderVals() {
    const g = this.g, st = this.state, calm = st.calm, ph = st.phase, T = THEME, mineTurn = this.myTurn();
    const who = (p) => NAMES[p] || '';
    const cards = Array.from({ length: DECKS * 40 }, (_, id) => {
      const c = this.card(id), a = this.place(id), up = DESK && mineTurn && st.hov === id && a.mine && !st.drag;
      return {
        rank: c.rank, pip: PIPS[c.s], ink: c.s % 2 ? T.cardRed : T.cardBlack,
        tf: `translate(${a.x - W / 2}px, ${a.y - H / 2}px) rotate(${a.r}deg) scale(${a.s})`,
        tr: calm || !a.ms ? 'none' : `transform ${a.ms}ms ${a.ease} ${a.wait || 0}ms, opacity ${a.op ? 200 : a.ms}ms ease ${a.op ? a.wait || 0 : (a.wait || 0) + a.ms * 0.35}ms`,
        // The same lift as the game today: up 8px and 10% bigger, over 300ms
        flip: `translateY(${up ? -8 : 0}px) scale(${up ? 1.1 : 1}) perspective(1400px) rotateY(${a.face ? 0 : 180}deg)`,
        trf: calm ? 'none' : `transform 300ms ease ${a.wait || 0}ms`,
        glow: up || a.won ? 1 : 0, three: id % 40 === 0 ? 1 : 0,
        z: a.z, op: a.op, dim: a.dim || 0, off: !a.mine, no: !this.can(id), cur: this.can(id) ? 'pointer' : 'default',
        label: a.face && a.op ? `${this.can(id) ? 'Play ' : ''}${c.rank} of ${SUITS[c.s]}` : 'Face-down card',
        enter: () => DESK && this.setState({ hov: id }), leave: () => { if (this.state.hov === id) this.setState({ hov: null }); },
        tap: () => this.tap(id), down: (e) => this.down(id, e), move: (e) => this.move(id, e), up: () => this.up(id), cancel: () => this.up(id, true),
      };
    });
    const open = ph === 'bid' && g.turn >= 0, early = ['bid', 'won', 'trump', 'deck', 'cut', 'deal'].includes(ph);
    const turn = open || (ph === 'play' && g.trick.length < N && g.hands[g.turn]?.length) ? g.turn : ph === 'trump' ? g.bidder : -1;
    const ending = ph === 'win' || ph === 'gather', winner = ending ? this.best().p : -1, gain = ending ? g.trick.reduce((s, t) => s + this.card(t.id).pts, 0) : 0;
    const seats = {}, bidEnded = ph === 'won' || ph === 'trump' || !early;
    for (let p = 0; p < N; p++) {
      const on = turn === p, out = open && g.out[p], team = this.team(p), hid = early || !team;
      seats['p' + p] = {
        name: who(p), crown: bidEnded && !['deck', 'cut', 'deal'].includes(ph) && p === g.bidder,
        team: hid ? '' : `Team ${team}`, teamInk: team === 1 ? T.on : T.blue,
        mate: !hid && p !== ME && team === this.team(ME),
        sub: open || ph === 'won' ? g.calls[p] : `${g.won[p]} pts`, subInk: out ? T.red : open && p === g.bidder ? T.on : T.soft,
        ink: on ? T.on : out ? T.mute : T.ink, line: on ? T.on : T.line, pulse: on && !calm ? 'turn 1.5s ease-in-out infinite' : 'none',
      };
    }
    const set = g.trump !== null && !early, m = set ? this.card(g.mateCard) : { rank: '', s: 0 }, t = set ? g.trump : 0;
    const tint = (s) => (s % 2 ? T.red : T.ink);
    const yours = open && g.turn === ME, low = this.step(g.bid, 1), took = this.teamPoints(), show = set && g.revealed;
    const held = (k) => g.hands[ME].some((i) => i % 40 === k), ready = st.pickT !== null && st.pickC !== null;
    const opt = (on) => ({ on, line: on ? T.on : T.line, fg: on ? T.on : T.ink });
    const order = this.totals.map((v, p) => p).sort((a, b) => this.totals[b] - this.totals[a]);
    const most = Math.max(1, ...this.totals), sum = ph === 'summary', last = this.game >= 4, top = this.totals[order[0]];
    const mineWon = sum && g.scores[ME] > 0, champ = this.totals[ME] === top, tie = this.totals.filter((v) => v === top).length > 1;
    const role = (p) => (g.scores.filter((v) => v > 0).every((v) => v === g.scores[p]) ? 'Winner' : p === g.bidder ? 'Bidder' : 'Teammate');
    return {
      cards, ...seats, wake: () => this.wake(),
      set, notSet: !set, trumpPip: PIPS[t], trumpInk: tint(t), trumpName: SUITS[t], mateRank: m.rank, matePip: PIPS[m.s], mateInk: tint(m.s), mateLabel: `${m.rank} of ${SUITS[m.s]}`, bid: g.bid,
      series: `${this.game} of 4`, done: `${sum ? this.game : this.game - 1} of 4 games completed`, along: `scaleX(${this.game / 4})`, opener: who(g.opener),
      show, team1: took, team2: g.won.reduce((a, b) => a + b, 0) - took, popped: st.pop && !calm ? 'pop 500ms ease-out' : 'none',
      open: st.board, toggle: () => this.setState({ board: !st.board }), boardTip: st.board ? 'Hide scoreboard' : 'Show series scoreboard', boardInk: st.board ? T.on : T.ink, boardLine: st.board ? T.on : T.line,
      boardOp: st.board ? 1 : 0, boardTf: st.board ? 'none' : 'translateY(-8px)', boardVis: st.board ? 'visible' : 'hidden', boardTr: calm ? 'none' : `opacity 220ms ease, transform 220ms ease, visibility 0s ${st.board ? 0 : 220}ms`,
      ranks: order.map((p) => ({ name: who(p), pts: `${this.totals[p]} pts`, lead: this.totals[p] === top && top > 0, ink: this.totals[p] === top && top > 0 ? T.on : T.ink })),
      bidding: ph === 'bid', holder: `with ${who(g.bidder)}`, left: `${st.left}s`, ring: 138.2 * (1 - st.left / 30), ringTr: calm || st.left === 30 ? 'none' : 'stroke-dashoffset 1s linear', ringInk: yours && st.left <= 10 ? T.red : T.on,
      idle: !yours, idleOp: yours ? 1 : 0.32, plus: `+${low - g.bid}`, full: g.bid >= TOP || !yours, raise: () => this.myBid(low), pass: () => this.myBid(0),
      simple: !st.custom, custom: st.custom, openCustom: () => this.setState({ custom: true, amount: String(low), bad: false }), closeCustom: () => this.setState({ custom: false, bad: false }),
      amount: st.amount, typed: (e) => this.setState({ amount: e.target.value.replace(/\D/g, '').slice(0, 3), bad: false }),
      keyed: (e) => { if (e.key === 'Enter') this.myBid(parseInt(st.amount, 10) || -1); if (e.key === 'Escape') this.setState({ custom: false, bad: false }); },
      less: () => this.nudge(-1), more: () => this.nudge(1), sendCustom: () => this.myBid(parseInt(st.amount, 10) || -1),
      hint: st.bad ? 'Please enter a valid bid amount that follows the increment rules.' : 'Enter your bid amount', hintInk: st.bad ? T.red : T.soft, boxLine: st.bad ? T.red : T.line,
      ended: ph === 'won' || (ph === 'trump' && g.bidder !== ME), setsTrump: `${who(g.bidder)} ${g.bidder === ME ? 'set' : 'sets'} trump!`,
      choosing: ph === 'trump' && g.bidder === ME, ready, unready: !ready, readyOp: ready ? 1 : 0.4, submit: () => this.submit(),
      trumps: SUITS.map((n, s) => ({ ...opt(st.pickT === s), pip: PIPS[s], ink: tint(s), label: n, tap: () => this.setState({ pickT: s }) })),
      suits: SUITS.map((n, s) => ({ ...opt(st.pickS === s), pip: PIPS[s], ink: tint(s), label: n, tap: () => this.setState({ pickS: s }) })),
      choices: Array.from({ length: 10 }, (_, r) => st.pickS * 10 + r).filter((k) => !held(k)).map((k) => { const c = this.card(k), on = st.pickC === k; return { rank: c.rank, pip: PIPS[c.s], ink: c.s % 2 ? T.cardRed : T.cardBlack, on, label: `${c.rank} of ${SUITS[c.s]}`, ring: on ? `0 0 0 3px ${T.on}` : 'none', tf: on ? 'translateY(-5px)' : 'none', tap: () => this.setState({ pickC: k }) }; }),
      result: ph === 'result', winnerName: who(g.bidder), begin: () => this.begin(),
      note: st.rev ? (g.bidder === ME ? `${who(g.mate)} is your teammate` : g.mate === ME ? `You are ${who(g.bidder)}’s teammate` : `${who(g.mate)} is ${who(g.bidder)}’s teammate`) : winner >= 0 ? who(winner) : '',
      gain: ph === 'gather' && gain ? `+${gain} points` : '', noteOp: st.rev || winner >= 0 ? 1 : 0, noteTr: calm ? 'none' : 'opacity 300ms ease',
      summary: sum, going: sum && !last, over: sum && last, sumTitle: last ? (tie && champ ? 'Series Tied!' : champ ? 'Series Won!' : 'Series Complete!') : `Game ${this.game} ${mineWon ? 'won!' : 'lost!'}`, sumHead: last ? 'Final Standings' : 'Series Leaderboard',
      rows: sum ? order.map((p) => { const s = g.scores[p]; return { name: who(p), ink: s ? T.on : T.ink, plus: s ? `+${s} (${role(p)})` : '', pts: `${this.totals[p]} pts`, was: `${((this.totals[p] - s) / most) * 100}%`, now: `${(s / most) * 100}%` }; }) : [],
      starts: `${who((g.opener + 1) % N)} ${(g.opener + 1) % N === ME ? 'start' : 'starts'} next round.`, nextGame: () => this.nextGame(),
      veil: ph === 'result' || sum || (ph === 'trump' && g.bidder === ME) ? VEIL : 0, veilTr: calm ? 'none' : 'opacity 300ms ease',
    };
  }
}
