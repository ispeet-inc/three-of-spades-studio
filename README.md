# Three of Spades

A trick-taking card game for 4 players in two teams of two. Players bid, the bid
winner picks the trump suit and a secret teammate, and the teams play 10 tricks.
In this app you play against 3 bots, as a single game or a series of 4 games.

- [Rules of the game](docs/rules.md)
- [Design](docs/design.md): colours and where they are defined
- [Future notes](docs/future-notes.md) (ideas, not decisions)
- [Decisions](docs/decisions/README.md)
- [Guide for contributors and agents](AGENTS.md)

Built with React, TypeScript, Redux Toolkit, redux-saga, Tailwind CSS,
shadcn/ui and Vite.

## Run it locally

You need Node.js and npm.

```bash
npm install
npm run dev
```

Then open <http://localhost:8080>.

## Commands

| Command                | What it does                      |
| ---------------------- | --------------------------------- |
| `npm run dev`          | Start the development server      |
| `npm run type-check`   | Check TypeScript types            |
| `npm run lint`         | Run ESLint                        |
| `npm run lint:fix`     | Run ESLint and fix what it can    |
| `npm run format`       | Format files with Prettier        |
| `npm run format:check` | Check formatting without changes  |
| `npm test`             | Run the tests                     |
| `npm run build`        | Build for production into `dist/` |
| `npm run preview`      | Serve the built app locally       |
| `npm run check`        | Run every check that CI runs      |

## Routes

| Route         | Page                                    |
| ------------- | --------------------------------------- |
| `/`           | The game                                |
| `/0` to `/2`  | Watch a game from that seat (see below) |
| `/3`          | Your own seat, the same as `/`          |
| `/tester`     | Hand tester, a developer page           |
| `/palettes`   | Colour palette page                     |
| `/stats-demo` | Statistics demo page                    |

To watch a game, start it at `/`, then open `/0`, `/1` or `/2` in a second tab of
the same browser.
