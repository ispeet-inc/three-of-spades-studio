# Three of Spades

A card game for 4 players in two teams of two: one person against 3 bots. Built with
React, TypeScript, Redux Toolkit, Tailwind CSS, shadcn/ui and Vite.

- Game rules: [docs/rules.md](docs/rules.md)
- Design: [docs/design.md](docs/design.md)
- Decisions: [docs/decisions/](docs/decisions/README.md). Read the list first, then
  only the records that matter for your task.

## Commands

```bash
npm run dev          # dev server on port 8080
npm run type-check   # TypeScript check
npm run lint         # ESLint
npm test             # tests (vitest run)
npm run test:e2e     # plays a full series in Chromium (Playwright), not part of check
npm run build        # production build
npm run check        # all of the above, as CI runs it: run it before every push
```

## Code facts

- The rules are in `src/engine/`: never write a game rule anywhere else. Its
  [README](src/engine/README.md) has a map. The bots are in `src/bots/`, and the
  game loop, which runs the timers and pauses, is in `src/loop/`.
- `src/session/` starts and stops the loop, saves statistics and serves observers.
- Redux only holds the view on screen: `src/store/viewSlice.ts`. What the screen
  shows is worked out in `src/store/selectors.ts`.
- Screens get one seat's view, never the whole game or series.
- The human is seat 3 (`HUMAN_SEAT`), shown at the bottom.
- Observer mode: open `/:viewerIndex` (0 to 2) in a second tab of the same browser.
- localStorage keys:
  - `threeOfSpadesView-0` to `-2`: what each seat sees, written by the player tab
    for observers
  - `three-of-spades-stats`: statistics
  - `threeOfSpades_playerName`: the player's name

## How we work

The owner decides what to build and is the only one who merges.

| Agent (`.claude/agents/`) | Job                                              |
| ------------------------- | ------------------------------------------------ |
| `tech-lead`               | Plans, writes issues, hands out work, reviews    |
| `bob`                     | Builds game logic: rules, state, bots            |
| `ui-expert`               | Builds screens: components, layout, animation    |
| `tester`                  | Plays the app at phone size and reports problems |

- One issue, one PR. The agent that builds it tests it, pushes its own branch and
  opens the PR.
- The PR base is `stable`. A stacked PR uses the branch below it as its base.
- The PR title must follow Conventional Commits.
- The PR links its issue. CI checks this; the PR template says how to skip it.
- Each worker uses its own git worktree. No `git stash`: worktrees share it.
- Stage files by name, never `git add -A`.
- If an instruction looks wrong, say so before acting and show the file or output.
  If the owner repeats it, do it.
- Text says what is true now. No history in docs or code comments.
- The third time you check the same thing by hand, make it an automatic check or
  stop checking it.

Priorities, for issues and reviews:

- **P0:** breaks the game or loses data. Blocks the merge.
- **P1:** a real bug. Fix it in this PR or file an issue.
- **P2:** small, or can wait. Never blocks.

Every worker ends with the same report: files changed, checks run with their results,
what was not done or checked, and anything in the issue or brief that was wrong.
