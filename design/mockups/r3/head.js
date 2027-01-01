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

