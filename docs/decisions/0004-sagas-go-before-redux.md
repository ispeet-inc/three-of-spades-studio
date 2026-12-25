# 0004: Sagas are removed in M1 and Redux in M3

**Status:** proposed

**Context:** The app runs the game with a Redux slice and redux-saga, and both are due
to go.

**Decision:** M1 replaces the sagas with a game loop around the engine. Redux stays
until M3.

**Why:** Removing both at once makes the switch riskier, and M3 rebuilds the screens
that read from Redux anyway.

**Rejected:** Removing both in M1.

**Enforces:** No new saga is added, and removing Redux is not made part of M1.
