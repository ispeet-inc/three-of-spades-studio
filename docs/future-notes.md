# Future notes

These are **ideas, not decisions**. They were collected from older documents.

## Phones

- Make everything you can tap at least 44px.

## Series

- Save a series and resume it later, including after a refresh or a crash.
- Offer a shorter series (2 or 3 games) and show how long it may take.

## Multiplayer

Room setup:

- Room codes made of a short word and 3 digits, for example `ant123`.
- The host creates the room and changes its settings. If the host leaves, another
  player becomes host.
- Everyone marks themselves ready, also between games. The host starts the game.
- Bots fill empty seats and are always ready.

Disconnects and resume:

- A bot takes over after 30 seconds, and the others can see that it did. Several
  bots can do this at once.
- A returning player uses a reconnect token, rejoins the current game and takes
  back the seat from the bot.
- The host can resume an interrupted series.
- No "abandon series" button and no time limit for a series.
- Show network problems as short pop-up messages.

What to measure: players dropping off, games getting stuck and errors. Also keep
series history and player statistics, such as win rate and average score.

Risks seen in the earlier server code:

- Nothing is cleaned up when a player disconnects.
- No rate limit.
- CORS is open to every origin.
- Changing your name creates a new profile and loses the old one.

Earlier code, none of it on `stable`, is on the branches `feat-lobby` (PR #76),
`feat-lobby-v2` and `wip/lobby-bots-2026-11`.

## Longer term

- Leaderboards, seasonal rankings, tournaments and achievements.
- Friends, invitations, spectators and game replays.
- Fixed team partnerships.

## Bots

- Difficulty levels, distinct personalities and learning from how people play.
- Finish the `startTrick()` section of the
  [greedy bot flow](../src/agents/greedy-bot-flow.md).
