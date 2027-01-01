class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.timers = [];
    this.g = this.newGame(SEED);
    this.state = { phase: 'play', sel: null, hov: null, drag: null, shown: 0, note: '', calm: false, my: 0, rev: null, pickT: null, pickS: 0, pickC: null };
    if (START === 'bid') {
      this.g.turn = 0; this.call(165);
      while (this.g.turn !== ME) this.call(this.botBid(this.g.turn));
      this.state.phase = 'bid'; this.state.my = this.step(this.g.bid, 1);
    } else {
      // Open in the middle of a game, on your turn
      this.g.bid = BID; this.g.bidder = ME; this.g.turn = ME;
      this.contract(...this.pickContract(ME));
      let guard = 0;
      while (guard++ < 90 && !(this.g.count === 3 && this.g.turn === ME && this.g.trick.length >= 2 && this.g.trick.length < N)) {
        if (this.g.trick.length === N) this.collect(); else this.put(this.g.turn, this.botPick(this.g.turn));
      }
      this.state.shown = this.teamPoints();
    }
  }
  componentDidMount() {
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onMq = () => this.setState({ calm: this.mq.matches });
    this.mq.addEventListener('change', this.onMq);
    this.onMq();
  }
  componentWillUnmount() { this.stop(); this.mq.removeEventListener('change', this.onMq); }
  stop() { this.timers.forEach(clearTimeout); this.timers = []; clearTimeout(this.waiting); }
  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); }
  // Only one next step can wait at a time, so a quick tap never plays twice
  then(ms, fn) { clearTimeout(this.waiting); this.waiting = setTimeout(fn || (() => this.next()), ms); }

  // ---- rules ----
  card(id) {
    const k = id % 40, n = [3, 5, 7, 8, 9, 10, 11, 12, 13, 14][k % 10], s = Math.floor(k / 10);
    const pts = n === 3 && s === 0 ? 30 : n >= 10 ? 10 : n === 5 ? 5 : 0;
    return { n, s, pts, rank: { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[n] || String(n) };
  }
  suitLen(h) { return [0, 1, 2, 3].map((s) => h.filter((i) => this.card(i).s === s).length); }
  newGame(seed) {
    let x = seed || Math.floor(Math.random() * 1e9) + 1, hands, tries = 0;
    const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647, all = DECKS * 40;
    const strong = (h) => Math.max(...this.suitLen(h)) >= (N > 4 ? 5 : 4) && h.filter((i) => this.card(i).n >= 13).length >= 4;
    do {
      const d = Array.from({ length: all }, (_, i) => i);
      for (let i = all - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      hands = Array.from({ length: N }, (_, p) => d.slice(p * HAND, (p + 1) * HAND));
    } while (!strong(hands[ME]) && ++tries < 400);
    const seat = [0, 2, 1, 3];
    hands = hands.map((h) => h.sort((a, b) => seat[this.card(a).s] - seat[this.card(b).s] || this.card(b).n - this.card(a).n));
    return { hands, trump: null, mateCard: null, mate: -1, revealed: false, trick: [], turn: ME, count: 0, won: Array(N).fill(0), owner: {},
      bid: 0, bidder: -1, calls: Array(N).fill(''), out: Array(N).fill(false) };
  }
  step(b, d) { return d > 0 ? Math.min(TOP, b + (b < 200 ? 5 : 10)) : b - (b <= 200 ? 5 : 10); }
  call(amount) {
    const g = this.g, p = g.turn;
    if (amount) { g.bid = amount; g.bidder = p; g.calls[p] = 'Bid ' + amount; } else { g.out[p] = true; g.calls[p] = 'Passed'; }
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
    g.trump = trump; g.mateCard = card; g.turn = g.bidder;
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
  onTeam(p) { const g = this.g; return p === g.bidder || (g.revealed && p === g.mate); }
  teamPoints() { return this.g.won.reduce((sum, w, p) => sum + (this.onTeam(p) ? w : 0), 0); }

  // ---- bidding ----
  myBid(amount) {
    if (this.state.phase !== 'bid' || this.g.turn !== ME) return;
    this.call(amount); this.forceUpdate(); this.auction();
  }
  auction() {
    const g = this.g;
    if (g.turn === -1) {
      this.then(1000, () => {
        if (g.bidder === ME) { const [t] = this.pickContract(ME); return this.setState({ phase: 'trump', pickT: t, pickS: t, pickC: null }); }
        this.contract(...this.pickContract(g.bidder));
        this.begin();
      });
    } else if (g.turn === ME) this.setState({ my: this.step(g.bid, 1) });
    else this.then(850, () => { this.call(this.botBid(g.turn)); this.forceUpdate(); this.auction(); });
  }
  begin() { this.setState({ phase: 'play', shown: 0 }); this.then(1100); }
  confirm() {
    const { pickT, pickC, phase } = this.state;
    if (phase !== 'trump' || pickC === null) return;
    this.contract(pickT, pickC); this.begin();
  }

  // ---- play ----
  play(p, id) {
    const g = this.g, reveal = id % 40 === g.mateCard && !g.revealed;
    this.put(p, id);
    this.setState({ hov: null, sel: null, drag: null, rev: reveal ? id : null });
    if (reveal) {
      this.later(1700, () => { this.setState({ rev: null }); this.countUp(); });
      this.then(2500);
    } else this.then(660);
  }
  next() {
    const g = this.g;
    if (g.trick.length === N) {
      this.setState({ phase: 'win' });
      this.later(860, () => this.setState({ phase: 'gather' }));
      this.later(1220, () => { this.collect(); this.setState({ phase: 'play' }); this.countUp(); this.then(560); });
    } else if (!g.hands[g.turn].length) this.setState({ phase: 'over' });
    else if (g.turn !== ME) this.play(g.turn, this.botPick(g.turn));
    else this.forceUpdate();
  }
  countUp() {
    const to = this.teamPoints(), from = this.state.shown;
    if (this.state.calm || to <= from) return this.setState({ shown: to });
    for (let i = 1; i <= 12; i++) this.later(180 + i * 34, () => this.setState({ shown: Math.round(from + ((to - from) * i) / 12) }));
  }
  deal() {
    this.stop();
    this.setState({ phase: 'deck', hov: null, sel: null, drag: null, rev: null, shown: 0 });
    this.later(520, () => {
      this.g = this.newGame();
      this.setState({ phase: 'cut' });
      const last = this.dealWait(HAND - 1, N - 1);
      this.later(60, () => this.setState({ phase: 'deal' }));
      this.later(last + 560, () => this.setState({ phase: 'flip' }));
      this.later(last + 1400, () => { this.g.turn = 0; this.call(165); this.setState({ phase: 'bid' }); this.auction(); });
    });
  }
  // Dealt in packets, as at a real table: four each, four again, then the rest
  dealWait(i, p) { return Math.floor(i / 4) * N * 130 + p * 130 + (i % 4) * 28; }
  can(id) {
    const g = this.g;
    return this.state.phase === 'play' && !this.state.rev && g.turn === ME && g.trick.length < N && g.hands[ME].includes(id) && this.legal(ME).includes(id);
  }
  tap(id) {
    if (this.skip) { this.skip = false; return; }
    if (!this.can(id)) return;
    if (DESK || this.state.sel === id) this.play(ME, id); else this.setState({ sel: id });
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
    if (!cancel && d.dy < -56 && this.can(id)) this.play(ME, id); else this.setState({ drag: null });
  }

  // ---- where each card is ----
  place(id) {
    const g = this.g, { phase, sel, drag, rev } = this.state, L = LAYOUT, ease = 'cubic-bezier(.2,.85,.25,1)';
    const off = { x: L.deck.x, y: -H, r: 0, s: L.deck.s, z: 0, face: false, op: 0, ms: 0, ease };
    if (phase === 'deck' || phase === 'cut') return { x: L.deck.x + id * 0.12, y: L.deck.y - id * 0.14, r: 0, s: L.deck.s, z: id, face: false, op: 1, ms: phase === 'cut' ? 0 : 420, ease };
    const k = g.trick.findIndex((t) => t.id === id);
    if (k >= 0) {
      const t = g.trick[k], w = this.best(), ending = phase === 'win' || phase === 'gather';
      if (rev === id) return { x: L.c.x, y: L.c.y, r: 0, s: L.revS, z: 98, face: true, op: 1, ms: 620, ease, lead: true };
      let a = L.trick[t.p];
      if (phase === 'gather') a = { ...L.trick[w.p], r: (k - 1.5) * 3 };
      else if (ending && w.id === id) a = { ...a, y: a.y - 8, s: a.s * 1.08 };
      return { ...a, z: 60 + k + (ending && w.id === id ? 10 : 0), face: true, op: 1, dim: ending && w.id !== id ? 0.4 : 0, lead: w.id === id && phase !== 'gather', ms: phase === 'gather' ? 320 : 480, ease };
    }
    if (g.owner[id] !== undefined) {
      const w = g.owner[id], a = this.onTeam(w) ? L.score : L.plate[w];
      return { x: a.x, y: a.y, r: 0, s: 0.2, z: 58, face: true, op: 0, ms: 480, ease: 'cubic-bezier(.5,0,.3,1)' };
    }
    const p = g.hands.findIndex((h) => h.includes(id));
    if (p < 0) return off;
    const h = g.hands[p], i = h.indexOf(id), n = h.length, d = i - (n - 1) / 2;
    const wait = phase === 'deal' ? this.dealWait(i, p) : phase === 'flip' ? i * 45 : 0;
    if (p !== ME) {
      const b = L.backs[p] || L.plate[p];
      return { x: b.x + d * (b.gap || 0) * Math.min(1, 10 / n), y: b.y, r: 0, s: b.s || 0.4, z: i + 1, face: false, op: L.backs[p] || phase === 'deal' ? 1 : 0, ms: 480, wait, ease };
    }
    const q = L.hand, far = Math.max(1, (HAND - 1) / 2), gap = Math.min(q.gap, q.max / Math.max(1, n - 1));
    const a = { x: q.x + d * gap, y: q.y + d * d * Math.min(q.bow, (q.bow * 20) / (far * far)), r: d * Math.min(q.turn, (q.turn * 4.5) / far), s: 1 }, mine = this.can(id);
    if (drag && drag.id === id) return { x: a.x + drag.dx, y: a.y + drag.dy, r: a.r * 0.3, s: 1.04, z: 90, face: true, op: 1, ms: 0, ease };
    if (sel === id) { a.y -= q.lift; a.r *= 0.5; }
    const yourTurn = phase === 'play' && !rev && g.turn === ME && g.trick.length < N;
    return { ...a, z: 20 + i, face: phase !== 'deal', op: 1, dim: yourTurn && !mine ? 0.4 : 0, ms: phase === 'deal' || phase === 'flip' ? 480 : 280, wait, ease, mine: true };
  }

  renderVals() {
    const g = this.g, st = this.state, calm = st.calm, ph = st.phase, T = THEME;
    const cards = Array.from({ length: DECKS * 40 }, (_, id) => {
      const c = this.card(id), a = this.place(id), three = id % 40 === 0;
      const up = DESK && st.hov === id && this.can(id) && !st.drag;
      const move = calm || !a.ms ? 'none' : `transform ${a.ms}ms ${a.ease} ${a.wait || 0}ms, opacity ${a.ms}ms ease ${a.wait || 0}ms`;
      return {
        rank: c.rank, pip: PIPS[c.s],
        ink: three ? '#f7f0e4' : c.s % 2 ? '#a02f2b' : '#1c1e1b',
        paper: three ? '#1c1e1b' : '#fbf6ec',
        tf: `translate(${a.x - W / 2}px, ${a.y - H / 2}px) rotate(${a.r || 0}deg) scale(${a.s})`,
        flip: `translateY(${up ? -LAYOUT.hand.lift : 0}px) perspective(1400px) rotateY(${a.face ? 0 : 180}deg)`,
        tr: move, trf: calm ? 'none' : `transform ${a.mine && ph === 'play' ? 170 : 420}ms ease ${a.wait || 0}ms`, trd: calm ? 'none' : 'opacity 220ms ease',
        ring: a.lead ? 1 : 0,
        z: a.z, op: a.op, dim: a.dim || 0, off: !a.mine, no: !this.can(id),
        cur: this.can(id) ? 'pointer' : 'default',
        label: a.face && a.op ? `${c.rank} of ${SUITS[c.s]}${st.sel === id ? ', lifted, tap to play' : ''}` : 'Face-down card',
        enter: () => DESK && this.setState({ hov: id }), leave: () => { if (this.state.hov === id) this.setState({ hov: null }); },
        tap: () => this.tap(id), down: (e) => this.down(id, e), move: (e) => this.move(id, e), up: () => this.up(id), cancel: () => this.up(id, true),
      };
    });
    const bidding = ph === 'bid', live = ph === 'play' || bidding || ph === 'trump';
    const turn = !live || st.rev || (ph === 'play' && g.trick.length === N) ? -1 : ph === 'trump' ? g.bidder : g.turn;
    const ending = ph === 'win' || ph === 'gather', winner = ending ? this.best().p : -1, gain = ending ? g.trick.reduce((s, t) => s + this.card(t.id).pts, 0) : 0;
    const early = bidding || ph === 'trump' || ph === 'deck' || ph === 'cut' || ph === 'deal' || ph === 'flip';
    const seats = {};
    for (let p = 0; p < N; p++) {
      const quiet = bidding && g.out[p], on = turn === p, hi = on || winner === p;
      const role = early || !this.onTeam(p) ? '' : p === g.bidder ? (g.bidder === ME ? '' : 'Bidder') : 'Teammate';
      seats['p' + p] = {
        name: p === ME && on ? 'Your turn' : NAMES[p],
        sub: early ? (g.calls[p] || (bidding ? 'To bid' : `${HAND} cards`)) : winner === p ? `${g.won[p]} + ${gain} points` : role && !DESK ? `${role}, ${g.won[p]}` : `${g.won[p]} points`,
        mark: DESK ? role : '',
        bg: hi ? T.on : T.plate, fg: hi ? T.onInk : quiet ? T.mute : T.ink, soft: hi ? T.onInk : quiet ? T.mute : T.soft, tag: hi ? T.onInk : T.on, line: hi ? T.on : T.line,
      };
    }
    const pip = (s) => ({ trumpPip: PIPS[s], trumpInk: s % 2 ? T.red : T.black, trumpName: SUITS[s] });
    const set = g.trump !== null && !early, m = set ? this.card(g.mateCard) : { rank: '', s: 0 };
    const who = (p) => (p === ME ? 'You' : NAMES[p]), team = g.bidder === ME ? 'Your team' : `${NAMES[g.bidder] || ''}’s team`;
    const yours = bidding && g.turn === ME, low = this.step(g.bid, 1), total = this.teamPoints();
    const say = !st.rev ? '' : g.bidder === ME ? `${NAMES[g.mate]} is your teammate` : g.mate === ME ? `You are ${NAMES[g.bidder]}’s teammate` : `${NAMES[g.mate]} is ${NAMES[g.bidder]}’s teammate`;
    const held = (k) => g.hands[ME].some((i) => i % 40 === k);
    const opt = (on, off) => ({ bg: on ? T.on : 'transparent', fg: on ? T.onInk : T.ink, line: on ? T.on : T.line, op: off ? 0.3 : 1, off: !!off, on: !!on });
    return {
      cards, ...seats, ...pip(set ? g.trump : 0),
      set, notSet: !set, mateRank: m.rank, matePip: PIPS[m.s], mateInk: m.s % 2 ? T.red : T.black, mateLabel: `Teammate card: ${m.rank} of ${SUITS[m.s]}`,
      points: set ? st.shown : 2, goal: set ? `of ${g.bid}` : 'of 4', team: set ? team : 'Game',
      bar: `scaleX(${set ? Math.min(1, st.shown / g.bid) : 0.5})`, barTr: calm ? 'none' : 'transform 500ms ease',
      seriesHead: set ? 'Series, game 2 of 4' : 'Series scores',
      bidding, bid: g.bid, by: g.turn === -1 ? `${who(g.bidder)} ${g.bidder === ME ? 'win' : 'wins'} the bid` : `${who(g.bidder)} ${g.bidder === ME ? 'have' : 'has'} the bid`,
      yours, waiting: bidding && !yours && g.turn >= 0 ? `${NAMES[g.turn]} is thinking` : '', my: st.my, canBid: g.bid < TOP,
      atLow: st.my <= low, atTop: st.my >= TOP, lowOp: st.my <= low ? 0.3 : 1, topOp: st.my >= TOP ? 0.3 : 1,
      less: () => this.setState({ my: Math.max(low, this.step(st.my, -1)) }), more: () => this.setState({ my: this.step(st.my, 1) }),
      doBid: () => this.myBid(st.my), doPass: () => this.myBid(0),
      choosing: ph === 'trump',
      trumps: [0, 1, 2, 3].map((s) => ({ ...opt(st.pickT === s), pip: PIPS[s], ink: st.pickT === s ? T.onInk : s % 2 ? T.red : T.black, label: `Trump: ${SUITS[s]}`, tap: () => this.setState({ pickT: s }) })),
      suits: [0, 1, 2, 3].map((s) => ({ ...opt(st.pickS === s), pip: PIPS[s], ink: st.pickS === s ? T.onInk : s % 2 ? T.red : T.black, label: `Teammate card suit: ${SUITS[s]}`, tap: () => this.setState({ pickS: s, pickC: null }) })),
      ranks: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((r) => { const k = st.pickS * 10 + r, c = this.card(k); return { ...opt(st.pickC === k, held(k)), rank: c.rank, label: `${c.rank} of ${SUITS[c.s]}${held(k) ? ', in your hand' : ''}`, tap: () => this.setState({ pickC: k }) }; }),
      ready: st.pickC !== null, unready: st.pickC === null, readyOp: st.pickC === null ? 0.4 : 1, confirm: () => this.confirm(),
      veil: st.rev || ph === 'over' ? 0.8 : 0, veilTr: calm ? 'none' : 'opacity 380ms ease', say, sayOp: st.rev ? 1 : 0,
      over: ph === 'over', result: total >= g.bid ? 'Bid made' : 'Bid missed', detail: `${team} took ${total} of ${g.bid}`,
      deal: () => this.deal(),
    };
  }
}
