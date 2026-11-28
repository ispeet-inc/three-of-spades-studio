# Multiplayer Implementation Plan

## Goal
Local network multiplayer where one person hosts and others can join via a room code. Host-authoritative model: the host's Redux store runs the full game; other clients are display terminals that send player actions.

## What to Cherry-pick from `feat-lobby`

Pull these files over before starting. They are correct and need minimal changes:

| File | Notes |
|------|-------|
| `src/types/multiplayer.ts` | `RoomConfig`, `Player`, `BotPlayer`, `GameRoom` types |
| `src/utils/playerProfile.ts` | Player name/profile from localStorage |
| `src/utils/multiplayer.ts` | WebSocket client wrapper (singleton) |
| `src/hooks/useMultiplayer.ts` | Room state management hook |
| `src/hooks/usePlayerProfile.ts` | Player profile hook |
| `server/roomManager.js` | Room lifecycle, host queue, reconnection tokens |
| `server/local-server.js` | Keep room events only — game events get rewritten |
| `src/components/multiplayer/RoomConfigurationPanel.tsx` | Strip WebSocket save, use local state |
| `src/components/multiplayer/PlayerList.tsx` | Minimal changes |
| `src/components/multiplayer/ReadySystem.tsx` | Strip WebSocket calls |

**Do NOT bring over:** `websocketMiddleware.ts`, `useGameSync.ts`, `gameStateManager.js`, `MultiplayerPage.tsx` — all get rewritten from scratch.

---

## M1 — Lobby-configured local game (no networking)

**Delivers:** A lobby screen (no server needed) to configure series length, min bid, turn timer, and bot names. Hit Start → plays as a normal local series with those settings.

### New Work

#### 1. Make game config dynamic in Redux
Add `gameSettings` to `gameSlice` state:
```ts
gameSettings: {
  seriesLength: number;   // default 4
  minStartingBid: number; // default 165
  turnTimer: number;      // default 30
}
```
Update `gameInitialize` action to accept and store these values. Replace all hardcoded references:

| Location | Hardcoded value | Replace with |
|----------|----------------|--------------|
| `gameSlice.ts` (3 places) | `SERIES_TOTAL_GAMES`, `BID_TIMER_DURATION` | `state.gameSettings.*` |
| `gameSetupUtils.ts:initialBiddingState` | `165`, `BID_TIMER_DURATION` | parameters passed in |

#### 2. New lobby page (local-only)
`src/pages/LobbyPage.tsx` — no WebSocket dependency. Composes `RoomConfigurationPanel` and `PlayerList` (3 bots + 1 human). On "Start Game", dispatches `gameInitialize` with the config and navigates to the game.

#### 3. Route wiring
- Add `/lobby` route in `App.tsx`
- Add a "Play with Bots" button on `StartScreen` that navigates to `/lobby`

### Files Changed
| File | Change |
|------|--------|
| `src/store/gameSlice.ts` | Add `gameSettings` to state + `gameInitialize` payload |
| `src/utils/gameSetupUtils.ts` | `initialBiddingState(minBid, timer)` — parameterize |
| `src/pages/LobbyPage.tsx` | New |
| `src/App.tsx` | Add `/lobby` route |
| `src/components/StartScreen.tsx` | Add lobby entry button |
| `src/components/multiplayer/RoomConfigurationPanel.tsx` | From feat-lobby, strip WebSocket |
| `src/components/multiplayer/PlayerList.tsx` | From feat-lobby, minimal changes |

### Hardest Part
Threading `minStartingBid` through — hardcoded as `165` in `gameSetupUtils.ts:initialBiddingState` and referenced in several reducer cases in `gameSlice.ts`.

---

## M2 — Two humans, two browser tabs (proves sync layer)

**Delivers:** Tab A creates a room, gets a 6-char code. Tab B joins via that code. Both tabs play the same game. Two bots fill the remaining seats (run on host).

### Architecture

```
Host tab                               Non-host tab
─────────────────────────────          ──────────────────────────────
Redux store (full game)                Redux store (display only)
All sagas run normally         ──►     Receives full state snapshot
Bot AI + timers on host        ◄──     Sends: playCard / placeBid /
                                              passBid / setBidAndTrump
```

### New Work

#### 1. Rewrite `websocketMiddleware.ts`
Two modes controlled by `gameSettings.isMultiplayerHost`:

- **Host mode:** after every dispatched game action, broadcast full Redux state to server via `game:stateUpdate`
- **Non-host mode:** intercept human player actions (`playCard`, `placeBid`, `passBid`, `setBidAndTrump`) → send to server as `game:playerAction` instead of applying locally; all other actions pass through normally

#### 2. Rewrite `useGameSync.ts`
- **Non-host:** listen for `game:stateUpdate` → `dispatch(setGameState(snapshot))`
- **Host:** listen for `game:playerAction` from non-host players → dispatch to local Redux

#### 3. Disable sagas on non-host
Add `isMultiplayerHost: boolean` to `gameSettings` (default `true` for single-player). Bot sagas and the bidding timer saga check this flag and exit early if false. Non-host clients are pure display; all game logic runs on the host.

#### 4. Simplify server game events in `local-server.js`
Keep all room events as-is. Replace feat-lobby's `game:action` relay with:
- `game:stateUpdate` — host → server → all non-hosts in room
- `game:playerAction` — non-host → server → host only

Delete `gameStateManager.js` entirely — no server-side game logic needed.

#### 5. Player index assignment
Each client gets a `playerIndex` (0–3) from the server on join (already tracked in `roomManager.js` as `position`). Non-host stores this and renders the game using their `playerIndex` as `viewerIndex`. Existing observer mode infra in `positionUtils.ts` handles the display rotation.

### Files Changed
| File | Change |
|------|--------|
| `src/store/gameSlice.ts` | Add `isMultiplayerHost` + `multiplayerPlayerIndex` to `gameSettings` |
| `src/store/websocketMiddleware.ts` | Rewrite (new host-authoritative design) |
| `src/hooks/useGameSync.ts` | Rewrite (state snapshot receiver + action sender) |
| `src/store/sagas/botAISaga.ts` | Guard: skip if `!isMultiplayerHost` |
| `src/store/sagas/gameSaga.ts` | Guard: timer saga skips if `!isMultiplayerHost` |
| `server/local-server.js` | Add `game:stateUpdate` + `game:playerAction` events |
| `server/gameStateManager.js` | Delete |
| `src/pages/LobbyPage.tsx` | Enable WebSocket mode when in network lobby |
| `src/pages/GameRedux.tsx` | Mount `useGameSync` when in multiplayer mode |

### Hardest Part
Non-host saga isolation — ensuring bots and timers only fire on the host without restructuring the saga system. The `isMultiplayerHost` flag approach is the minimal-touch solution.

---

## M3 — LAN play, 2–4 humans + bot fill

**Delivers:** Real separate-device play over WiFi. Host runs `node server/local-server.js`. Others connect to host's LAN IP. Empty seats auto-fill with bots (run on host).

### Delta from M2

#### 1. Server IP entry in lobby
Lobby join screen gets a server address field (default `localhost:8080`). Joiners type the host's LAN IP (e.g., `192.168.1.5:8080`).

#### 2. Bot fill at game start
When the host starts the game with fewer than 4 humans, remaining positions get `GreedyBot` agents. `roomManager.js` already tracks bot slots; wire those positions to bot agent creation in `gameInitialize`.

#### 3. viewerIndex per device
Already handled by M2 — each client uses their assigned `playerIndex` as `viewerIndex`.

### Files Changed
| File | Change |
|------|--------|
| `src/components/multiplayer/RoomLobby.tsx` | Add server address input |
| `src/utils/multiplayer.ts` | Accept configurable server URL |
| `server/local-server.js` | Confirm `origin: "*"` CORS (already set) |

### Hardest Part
UX for IP discovery — either manual entry (simple, always works) or mDNS/Bonjour broadcast (automatic, more complex). Start with manual.

---

## M4 — Robustness

**Delivers:** Graceful handling of real-world failures: drops, host leaving, reconnects.

### Work Items

| Feature | Where |
|---------|-------|
| Disconnect UI | Show "Player X disconnected" banner + countdown to bot takeover |
| Bot takeover | `roomManager.js` already has 30s timer + reconnection token — wire to host: replace disconnected player's `agentType` with `GreedyBot` in Redux |
| Host migration | `roomManager.js` has `hostQueue` — new host's tab switches to host mode (enable broadcasting middleware, enable sagas) |
| Reconnection | Rejoin with token → receive full state snapshot from current host |
| Connection status UI | Show connected/disconnected indicator per player in `PlayerList` |

---

## Key Architectural Decisions

### Why host-authoritative (not action relay)?
The action relay approach (used in feat-lobby) fails because:
- **Bot duplication:** every client runs `botAISaga` → 4 clients each play the same bot card
- **Timer drift:** `bidTimerSaga` runs independently on each client, expires at different times
- **No recovery:** a missed action causes permanent state divergence with no reconciliation path

Host-authoritative eliminates all three: bots run once (on host), timers run once (on host), one source of truth.

### Why not server-authoritative?
Would require reimplementing all game logic in Node.js. Unnecessary for a local network game where one device is always present as host.

### State broadcast strategy
After each Redux action the host broadcasts the **full state**, not a diff. Full state is simpler to reason about, eliminates ordering issues, and the state object is small enough (~5–10 KB) that bandwidth is not a concern on LAN.
