# 0005: Players see only their own view

**Status:** accepted

**Context:** A game holds every hand, the random state and, before the reveal, who the
teammate is.

**Decision:** Screens and bots get the view for their seat from `src/engine/core/view.ts`,
never the Game or Series. The view names each field it shows.

**Why:** A screen or bot cannot show or use a secret it was never given, and online
play needs this. It does not hide what a player can work out by remembering cards.

**Rejected:** Giving out the whole game and hiding secrets on screen.

**Enforces:** No screen or bot reads a Game or Series.
