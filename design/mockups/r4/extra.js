
  // ---- new in round 4 ----
  steps() { const out = [165]; while (out[out.length - 1] < 250) out.push(this.step(out[out.length - 1], 1)); return out; }
  // Points run round the table edge from the bottom middle: 0 to 250 is one full lap
  edge(pts, inset) {
    const { x, y, w, h } = FELT; let d = (pts / 250) * 2 * (w + h);
    const l = x + inset, r = x + w - inset, t = y + inset, b = y + h - inset, fit = (v, a, z) => Math.max(a, Math.min(z, v));
    if (d <= w / 2) return { x: fit(x + w / 2 - d, l, r), y: b }; d -= w / 2;
    if (d <= h) return { x: l, y: fit(y + h - d, t, b) }; d -= h;
    if (d <= w) return { x: fit(x + d, l, r), y: t }; d -= w;
    if (d <= h) return { x: r, y: fit(y + d, t, b) }; d -= h;
    return { x: fit(x + w - d, l, r), y: b };
  }
  renderVals() {
    const v = this.baseVals(), g = this.g, st = this.state, T = THEME, calm = st.calm, ms = (s) => (calm ? 'none' : s);
    const live = v.set, known = live && g.revealed, all = g.won.reduce((a, b) => a + b, 0);
    const ours = known ? this.teamPoints() : live ? g.won[g.bidder] : 0, rest = all - ours, tip = (pts) => { const e = this.edge(pts, 30); return `translate(${e.x}px, ${e.y}px) translate(-50%, -50%)`; };
    const out = {
      railA: `${ours} 260`, railB: `${rest} 260`, railInk: known ? T.blue : 'rgba(242,236,223,.55)', railTr: ms('stroke-dasharray 1100ms cubic-bezier(.3,0,.2,1), stroke 700ms ease'),
      tipA: tip(Math.max(0, ours - 6)), tipB: tip(Math.min(250, 256 - rest)), tipAOp: ours ? 1 : 0, tipBOp: rest ? 1 : 0, ours, rest, tipTr: ms('transform 1100ms cubic-bezier(.3,0,.2,1), opacity 400ms ease, color 700ms ease'), restInk: known ? T.blue : T.soft,
      goal: tip(g.bid), goalOp: live ? 1 : 0, goalText: (ours && Math.abs(ours - 6 - g.bid) < 4) || (rest && Math.abs(256 - rest - g.bid) < 4) ? 0 : 1, goalAt: -(g.bid - 0.5), goalPush: this.edge(g.bid, 30).x > FELT.x + FELT.w - 40 ? 'translateX(-28px)' : 'translateY(14px)', never: false,
    };
    // bidding on a scale
    const all13 = this.steps(), yours = v.bidding && !v.idle, low = this.step(g.bid, 1), aim = Math.max(st.aim || 0, low), at = (n) => (all13.indexOf(n) / (all13.length - 1)) * 100;
    out.scale = all13.map((n) => { const can = yours && n > g.bid, on = yours && n === aim; return { n, x: `${at(n)}%`, off: !can, label: `Choose ${n}`, tap: () => this.setState({ aim: n }), dot: on ? 'scale(1)' : n <= g.bid ? 'scale(.42)' : 'scale(.34)', fill: on || n <= g.bid ? T.on : '#86a294', ink: on ? T.on : n === g.bid ? T.ink : n < g.bid ? T.mute : T.soft, wt: on || n === g.bid ? 600 : 500, cur: can ? 'pointer' : 'default' }; });
    out.taken = `scaleX(${Math.max(0, at(g.bid)) / 100})`; out.reach = `scaleX(${yours ? at(Math.min(aim, 250)) / 100 : Math.max(0, at(g.bid)) / 100})`; out.slide = ms('transform 300ms cubic-bezier(.2,.8,.2,1)');
    out.bidText = `Bid ${Math.min(250, aim)}`; out.sendAim = () => { if (yours) { this.setState({ aim: null }); this.myBid(aim); } };
    // cards that live on the table
    const holder = known ? [0, 1, 2, 3].find((p) => p !== g.bidder && this.team(p) === 1) : g.bidder, spot = SPOTS[live ? Math.max(0, holder ?? 0) : 0];
    out.mateTf = `translate(${spot.x}px, ${spot.y}px)`; out.mateTr = ms('transform 900ms cubic-bezier(.5,0,.2,1), opacity 400ms ease'); out.mateOp = live ? 1 : 0; out.mateSide = spot.side; out.mateTextX = spot.side === 'row' ? '0' : '0'; out.markInk = '#276550'; out.markOp = live ? 1 : 0; out.markTr = ms('opacity 900ms ease');
    out.mateCardInk = live && this.card(g.mateCard).s % 2 ? T.cardRed : T.cardBlack;
    const took = [0, 0, 0, 0]; for (const w of Object.values(g.owner)) if (w >= 0) took[w]++;
    out.piles = took.flatMap((c, p) => Array.from({ length: Math.floor(c / N) }, (_, i) => ({ tf: `translate(${PILES[p].x + i * 7}px, ${PILES[p].y}px)` })));
    // the lamp
    const lamp = (p) => { const c = LAYOUT.c, s = LAYOUT.plate[p]; return p < 0 || !s ? `translate(${c.x}px, ${c.y}px)` : `translate(${c.x + (s.x - c.x) * 0.72}px, ${c.y + (s.y - c.y) * 0.72}px)`; };
    const now = v.bidding ? g.turn : st.phase === 'play' && g.trick.length < N ? g.turn : st.phase === 'win' || st.phase === 'gather' ? this.best().p : -1;
    const pair = st.rev && live, mateP = [0, 1, 2, 3].find((p) => p !== g.bidder && this.team(p) === 1);
    out.lampA = lamp(pair ? g.bidder : now); out.lampB = lamp(pair ? mateP ?? -1 : now); out.lampTr = ms(`transform ${pair ? 1000 : 650}ms cubic-bezier(.4,0,.2,1), opacity 600ms ease`); out.nightOp = pair ? 0.55 : 0; out.nightTr = ms('opacity 700ms ease');
    // the plate of whoever plays is the one loud thing, and only when it is you
    const me = v['p' + ME], mine = me.pulse !== 'none' || (calm && now === ME);
    for (let p = 0; p < N; p++) { const s = v['p' + p]; s.bg = T.plate; s.crownInk = T.on; if (p === ME && now === ME && (this.myTurn() || yours)) { s.bg = T.on; s.ink = T.onInk; s.subInk = '#3d5145'; s.teamInk = '#3d5145'; s.crownInk = T.onInk; s.line = T.on; s.name = 'Your turn'; } }
    return { ...v, ...out };
  }
}
