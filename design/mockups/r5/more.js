  // ---- new in round 5: the table itself tells you what is going on ----
  more(v, now) {
    const g = this.g, st = this.state, calm = st.calm, ms = (s) => (calm ? 'none' : s), live = v.set, known = live && g.revealed, out = {};
    // Threads: every pair of seats has one. Loose ones only reach out, and the one towards whoever is playing reaches furthest
    const mateP = known ? [0, 1, 2, 3].find((p) => p !== g.bidder && this.team(p) === 1) : -1;
    PAIRS.forEach(([a, b], i) => {
      let from = a, len = 0, blue = false;
      if (known) { const same = this.team(a) === this.team(b); len = same ? 100 : 0; blue = same && this.team(a) === 2; from = a === g.bidder || (blue && a < b) ? a : b === g.bidder ? b : a; }
      else if (live && (a === g.bidder || b === g.bidder)) { from = g.bidder; const o = from === a ? b : a; len = o === now ? 46 : 20; }
      // Drawn from either end, so that a loose thread always starts at the bid winner
      out['th' + i] = from === a ? `${len} 300` : `0 ${100 - len} ${len} 300`;
      out['thInk' + i] = blue ? '#9cc3e6' : '#e0c68c'; out['thOp' + i] = known ? (len ? 1 : 0) : live ? 0.75 : 0;
    });
    out.thTr = ms(`stroke-dasharray ${known ? 1300 : 800}ms cubic-bezier(.4,0,.2,1), opacity 600ms ease, stroke 500ms ease`);
    // Points as light: the more a player has won, the bigger and brighter the pool in front of them
    for (let p = 0; p < N; p++) {
      const pts = live ? g.won[p] : 0, k = Math.min(1, pts / 110), team = this.team(p);
      out['glowTf' + p] = `scale(${pts ? 0.34 + 0.66 * Math.sqrt(k) : 0.1})`; const o = pts ? 0.5 + 0.5 * k : 0;
      out['glowN' + p] = live && known ? 0 : o; out['glowA' + p] = known && team === 1 ? o : 0; out['glowB' + p] = known && team === 2 ? o : 0;
    }
    out.glowTr = ms('transform 1400ms cubic-bezier(.3,0,.2,1), opacity 1400ms ease');
    // The evening: afternoon at the first trick, dusk half way, night at the last
    const e = live ? Math.min(1, g.count / 9) : 0;
    out.day = Math.max(0, 1 - e * 2); out.dusk = 1 - Math.abs(e - 0.5) * 2; out.night = Math.max(0, e * 2 - 1); out.sunOp = Math.max(0, Math.min(1, 1.5 - e * 2));
    out.sunTf = `translate(${40 + e * 560}px, 0) skewX(${-18 - e * 34}deg)`; out.moonTf = `translate(${620 - e * 480}px, 0) skewX(24deg)`; out.skyTr = ms('opacity 2600ms ease, transform 2600ms ease');
    // Ripples: one ring for any card, two for 10 points, three for the 3 of Spades. Gold when the card takes the lead
    let lead = null; out.rings = [];
    g.trick.forEach((t) => {
      const c = this.card(t.id), at = LAYOUT.trick[t.p], takes = lead === null || this.power(t.id) > this.power(lead); if (takes) lead = t.id;
      const big = c.pts === 30, n = big ? 3 : c.pts ? 2 : 1, size = big ? 1500 : c.pts === 10 ? 760 : c.pts ? 560 : 330;
      for (let i = 0; i < n; i++) out.rings.push({ x: `${at.x - size / 2}px`, y: `${at.y - size / 2}px`, d: `${size}px`, ink: takes ? 'rgba(224,198,140,.95)' : 'rgba(242,236,223,.5)', w: big ? '5px' : c.pts ? '3px' : '2px', an: calm ? 'none' : `ripple ${big ? 2400 : c.pts ? 1700 : 1100}ms cubic-bezier(.15,.6,.3,1) ${300 + i * 260}ms both` });
    });
    return out;
  }
}
