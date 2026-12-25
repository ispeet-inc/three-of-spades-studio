# 0003: Game rules live only in the engine

**Status:** proposed

**Context:** The rules are spread over the app's state, sagas and screens. Online play
would need the same rules on a server.

**Decision:** Every game rule lives in `src/engine/`, which has no screen, clock,
storage or `Math.random`. The app asks the engine and does not work out rules itself.

**Why:** One copy of the rules can run in the browser now and on a server later.

**Rejected:** Rules in both the app and a server, because the two copies would drift.

**Enforces:** No one writes a game rule outside `src/engine/`.
