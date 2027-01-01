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

