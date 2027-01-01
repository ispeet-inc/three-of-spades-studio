class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.timers = [];
    this.g = this.newGame(SEED);
    // Open in the middle of a game, on your turn
    let guard = 0;
    while (guard++ < 60 && !(this.g.count === 3 && this.g.turn === 3 && this.g.trick.length >= 2 && this.g.trick.length < 4)) {
      if (this.g.trick.length === 4) this.collect();
      else this.put(this.g.turn, this.botPick(this.g.turn));
    }
    this.state = { phase: 'play', sel: null, drag: null, shown: this.teamPoints(), note: '', calm: false };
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
  then(ms) { clearTimeout(this.waiting); this.waiting = setTimeout(() => this.next(), ms); }

  // ---- rules ----
  card(id) {
    const n = [3, 5, 7, 8, 9, 10, 11, 12, 13, 14][id % 10], s = Math.floor(id / 10);
    const pts = n === 3 && s === 0 ? 30 : n >= 10 ? 10 : n === 5 ? 5 : 0;
    return { n, s, pts, rank: { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[n] || String(n) };
  }
  newGame(seed) {
    let x = seed || Math.floor(Math.random() * 1e9) + 1, hands, tries = 0, rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
    const strong = (h) => {
      const c = h.map((i) => this.card(i)), by = [0, 1, 2, 3].map((s) => c.filter((k) => k.s === s).length);
      return Math.max(...by) >= 4 && c.filter((k) => k.n >= 13).length >= 4;
    };
    do {
      const d = Array.from({ length: 40 }, (_, i) => i);
      for (let i = 39; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      hands = [0, 1, 2, 3].map((p) => d.filter((_, i) => i % 4 === p));
    } while (!strong(hands[3]) && ++tries < 400);
    const seat = [0, 2, 1, 3];
    hands = hands.map((h) => h.sort((a, b) => seat[this.card(a).s] - seat[this.card(b).s] || b - a));
    const len = [0, 1, 2, 3].map((s) => hands[3].filter((i) => this.card(i).s === s).length);
    const trump = len.indexOf(Math.max(...len));
    const mateCard = [trump, 0, 1, 2, 3].flatMap((s) => [s * 10 + 9, s * 10 + 8]).find((i) => !hands[3].includes(i));
    return { hands, trump, mateCard, mate: hands.findIndex((h) => h.includes(mateCard)), dealt: hands.map((h) => h.slice()),
      revealed: false, trick: [], turn: 3, count: 0, won: [0, 0, 0, 0], owner: {}, lead: 3 };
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
    const o = this.legal(p).slice().sort((a, b) => this.power(a) - this.power(b)), t = this.g.trick;
    const cheap = o.slice().sort((a, b) => this.card(a).pts - this.card(b).pts || this.power(a) - this.power(b))[0];
    if (!t.length) return o[o.length - 1];
    const b = this.best(), ours = (q) => q === 3 || q === this.g.mate;
    if (ours(b.p) === ours(p) && t.length > 1) return o.slice().sort((a, c) => this.card(c).pts - this.card(a).pts)[0];
    const win = o.filter((i) => this.power(i) > this.power(b.id));
    return win.length ? (t.length === 3 ? win[0] : win[win.length - 1]) : cheap;
  }
  put(p, id) {
    const g = this.g;
    g.hands[p] = g.hands[p].filter((i) => i !== id);
    g.trick.push({ p, id });
    g.turn = (p + 1) % 4;
    if (id === g.mateCard) g.revealed = true;
  }
  collect() {
    const g = this.g, w = this.best().p;
    g.trick.forEach((t) => { g.won[w] += this.card(t.id).pts; g.owner[t.id] = w; });
    g.trick = []; g.turn = w; g.lead = w; g.count++;
  }
  teamPoints() { const g = this.g; return g.won[3] + (g.revealed && g.mate !== 3 ? g.won[g.mate] : 0); }

  // ---- flow ----
  play(p, id) {
    const reveal = id === this.g.mateCard;
    this.put(p, id);
    this.setState({ sel: null, drag: null, note: reveal ? NAMES[p] + ' is your teammate' : '' });
    if (reveal) this.countUp();
    this.then(reveal ? 1500 : 620);
  }
  next() {
    const g = this.g;
    if (g.trick.length === 4) {
      this.setState({ phase: 'win', note: '' });
      this.later(720, () => this.setState({ phase: 'gather' }));
      this.later(1060, () => {
        this.collect();
        this.setState({ phase: 'play' });
        this.countUp();
        this.then(520);
      });
    } else if (!g.hands[g.turn].length) {
      const total = g.won[3] + g.won[g.mate];
      this.setState({ phase: 'over', note: total >= BID ? 'Bid made' : 'Bid missed' });
    } else if (g.turn !== 3) this.play(g.turn, this.botPick(g.turn));
    else this.forceUpdate();
  }
  countUp() {
    const to = this.teamPoints(), from = this.state.shown;
    if (this.state.calm || to <= from) return this.setState({ shown: to });
    for (let i = 1; i <= 12; i++) this.later(180 + i * 34, () => this.setState({ shown: Math.round(from + ((to - from) * i) / 12) }));
  }
  deal() {
    this.stop();
    this.setState({ phase: 'deck', sel: null, drag: null, note: '', shown: 0 });
    this.later(480, () => {
      this.g = this.newGame();
      this.setState({ phase: 'cut' });
      this.later(60, () => this.setState({ phase: 'deal' }));
      this.later(1800, () => this.setState({ phase: 'flip' }));
      this.later(2700, () => this.setState({ phase: 'play' }));
    });
  }
  tap(id) {
    if (this.skip) { this.skip = false; return; }
    if (!this.can(id)) return;
    if (this.state.sel === id) this.play(3, id); else this.setState({ sel: id });
  }
  can(id) {
    const g = this.g;
    return this.state.phase === 'play' && g.turn === 3 && g.trick.length < 4 && g.hands[3].includes(id) && this.legal(3).includes(id);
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
    if (!cancel && d.dy < -56 && this.can(id)) this.play(3, id); else this.setState({ drag: null });
  }

  // ---- where each card is ----
  place(id) {
    const g = this.g, { phase, sel, drag } = this.state, L = LAYOUT;
    const ease = 'cubic-bezier(.2,.85,.25,1)';
    if (phase === 'deck' || phase === 'cut') return { ...L.deck(id), z: id, face: false, op: 1, ms: phase === 'cut' ? 0 : 380, ease };
    const k = g.trick.findIndex((t) => t.id === id);
    if (k >= 0) {
      const t = g.trick[k], w = phase === 'win' || phase === 'gather' ? this.best() : null;
      let a = L.trick(t.p);
      if (phase === 'gather') a = { ...L.trick(w.p), r: (k - 1.5) * 3 };
      else if (w && w.id === id) a = { ...a, y: a.y - 7, s: a.s * 1.07 };
      return { ...a, z: 60 + k + (w && w.id === id ? 10 : 0), face: true, op: 1, dim: w && w.id !== id ? 0.32 : 0, ms: phase === 'gather' ? 300 : 460, ease };
    }
    if (g.owner[id] !== undefined) {
      const w = g.owner[id], ours = w === 3 || (g.revealed && w === g.mate);
      const a = ours ? L.score : L.seat(w, 0, 1);
      return { x: a.x, y: a.y, r: 0, s: 0.22, z: 58, face: true, op: 0, ms: 460, ease: 'cubic-bezier(.5,0,.3,1)' };
    }
    const dealing = phase === 'deal' || phase === 'flip';
    const p = g.hands.findIndex((h) => h.includes(id)), h = g.hands[p], i = h.indexOf(id);
    const wait = phase === 'deal' ? (i * 4 + p) * 30 : phase === 'flip' ? i * 45 : 0;
    if (p !== 3) {
      const a = L.seat(p, i, h.length);
      return { r: 0, ...a, z: i + 1, face: false, op: L.showBacks || phase === 'deal' ? 1 : 0, ms: 460, wait, ease };
    }
    const a = L.hand(i, h.length), mine = this.can(id);
    if (drag && drag.id === id) return { x: a.x + drag.dx, y: a.y + drag.dy, r: a.r * 0.3, s: 1.04, z: 90, face: true, op: 1, ms: 0, ease };
    if (sel === id) { a.y -= L.lift; a.r *= 0.5; }
    const yourTurn = phase === 'play' && g.turn === 3 && g.trick.length < 4;
    return { ...a, z: 20 + i, face: phase !== 'deal', op: 1, dim: yourTurn && !mine ? 0.42 : 0, ms: dealing ? 460 : 260, wait, ease, mine: true };
  }

  renderVals() {
    const g = this.g, st = this.state, calm = st.calm;
    const cards = Array.from({ length: 40 }, (_, id) => {
      const c = this.card(id), a = this.place(id), three = id === 0;
      const t = calm || !a.ms ? 'none' : `transform ${a.ms}ms ${a.ease} ${a.wait || 0}ms, opacity ${a.ms}ms ease ${a.wait || 0}ms`;
      return {
        rank: c.rank, pip: PIPS[c.s],
        ink: three ? '#f7f0e4' : c.s % 2 ? '#a02f2b' : '#1c1e1b',
        paper: three ? '#1c1e1b' : '#fbf6ec',
        tf: `translate(${a.x - W / 2}px, ${a.y - H / 2}px) rotate(${a.r || 0}deg) scale(${a.s === undefined ? 1 : a.s})`,
        flip: `perspective(900px) rotateY(${a.face ? 0 : 180}deg)`,
        tr: t, trf: calm ? 'none' : `transform 420ms ease ${a.wait || 0}ms`, trd: calm ? 'none' : 'opacity 220ms ease',
        z: a.z, op: a.op, dim: a.dim || 0, off: !a.mine, no: !this.can(id),
        cur: this.can(id) ? 'grab' : 'default',
        label: a.face && a.op ? `${c.rank} of ${SUITS[c.s]}${st.sel === id ? ', lifted, tap to play' : ''}` : 'Face-down card',
        tap: () => this.tap(id), down: (e) => this.down(id, e), move: (e) => this.move(id, e), up: () => this.up(id), cancel: () => this.up(id, true),
      };
    });
    const busy = st.phase !== 'play', turn = busy || g.trick.length === 4 ? -1 : g.turn;
    const seat = (p) => ({ name: NAMES[p], pts: g.won[p], on: turn === p ? 1 : 0, mate: g.revealed && g.mate === p ? 1 : 0 });
    const m = this.card(g.mateCard);
    const note = st.note || (st.phase === 'over' || busy ? '' : g.turn === 3 && g.trick.length < 4 ? (st.sel !== null ? 'Tap again to play' : 'Your turn') : '');
    return {
      cards, p0: seat(0), p1: seat(1), p2: seat(2), p3: seat(3),
      points: st.shown, bar: `scaleX(${Math.min(1, st.shown / BID)})`, barTr: calm ? 'none' : 'transform 500ms ease',
      trumpPip: PIPS[g.trump], trumpName: SUITS[g.trump], trumpInk: g.trump % 2 ? RED : BLACK,
      mateRank: m.rank, matePip: PIPS[m.s], mateInk: m.s % 2 ? RED : BLACK, mateLabel: `Teammate card: ${m.rank} of ${SUITS[m.s]}`,
      trickNo: Math.min(10, g.count + 1), note, deal: () => this.deal(),
    };
  }
}
