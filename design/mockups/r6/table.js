  // ---- round 6: round 2's club table, and the lamp ----
  quiet(v) {
    const g = this.g, live = v.set, known = live && g.revealed, out = {}, mine = known ? this.team(ME) : g.bidder === ME && live ? 1 : 0;
    const took = this.teamPoints(), all = g.won.reduce((a, b) => a + b, 0), pts = !live ? this.game : known ? (mine === 1 ? took : all - took) : g.won[ME];
    // The bidding team needs the bid. The others need enough to make that impossible
    const goal = !live ? 4 : mine === 1 ? g.bid : mine === 2 ? TOP - g.bid + 5 : 0;
    out.label = !live ? 'Game' : known ? 'Your team' : 'You'; out.big = pts; out.goal = goal ? `of ${goal}` : 'pts'; out.bar = `scaleX(${goal ? Math.min(1, pts / goal) : 0})`; out.barTr = this.state.calm ? 'none' : 'transform 700ms cubic-bezier(.2,.8,.2,1)';
    out.other = known ? `Other team ${mine === 1 ? all - took : took}` : ''; out.otherOp = known ? 1 : 0;
    // The lamp shows whose turn it is, so the plates stay still
    for (let p = 0; p < N; p++) v['p' + p].pulse = 'none';
    if (v.bidding && !v.idle && v['p' + ME].sub === '-') v['p' + ME].sub = 'To bid';
    return out;
  }
}
